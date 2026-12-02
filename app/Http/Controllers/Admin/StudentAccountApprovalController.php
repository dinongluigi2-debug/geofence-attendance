<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use RuntimeException;
use Throwable;

class StudentAccountApprovalController extends Controller
{
    public function index()
    {
        $students = User::query()->where('role', 'student')
            ->where(function ($query): void {
                $query->whereRaw('LOWER(status) = ?', ['pending'])
                    ->orWhereNotNull('registration_rejection_reason')
                    ->orWhere(function ($approved): void {
                        $approved->whereRaw('LOWER(status) = ?', ['active'])
                            ->whereNotNull('registration_reviewed_at');
                    });
            })
            ->with('registrationReviewer:id,name')
            ->latest()->paginate(25)->through(fn (User $student): array => [
                'id' => $student->id,
                'name' => $student->name,
                'email' => $student->email,
                'status' => $student->registration_rejection_reason ? 'Rejected'
                    : (strtolower((string) $student->status) === 'active' ? 'Approved' : 'Pending'),
                'submittedAt' => $student->created_at?->toIso8601String(),
                'reviewedAt' => $student->registration_reviewed_at?->toIso8601String(),
                'reviewer' => $student->registrationReviewer?->name,
                'rejectionReason' => $student->registration_rejection_reason,
                'reviewNotes' => $student->registration_review_notes,
                'hasCor' => (bool) $student->cor_document_path && $this->corDisk()->exists($student->cor_document_path),
                'corMissing' => ! $student->cor_document_path || ! $this->corDisk()->exists($student->cor_document_path),
            ]);

        return Inertia::render('admin/AccountApprovals', ['students' => $students]);
    }

    public function cor(User $student)
    {
        abort_unless($student->role === 'student' && $student->cor_document_path
            && Str::startsWith($student->cor_document_path, 'student-cor/'), 404);
        abort_unless($this->corDisk()->exists($student->cor_document_path), 404);

        return $this->corDisk()->download($student->cor_document_path, 'student-cor-'.$student->id.'.'.pathinfo($student->cor_document_path, PATHINFO_EXTENSION), [
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function approve(Request $request, User $student)
    {
        abort_unless($student->role === 'student', 404);
        $validated = $request->validate([
            'cor_reviewed' => ['sometimes', 'accepted'],
            'manual_verification_details' => ['nullable', 'string', 'min:5', 'max:1000'],
        ]);
        if (strtolower((string) $student->status) !== 'pending') {
            throw ValidationException::withMessages(['student' => 'Only pending student accounts can be approved.']);
        }
        $hasCor = $student->cor_document_path && $this->corDisk()->exists($student->cor_document_path);
        $notes = $hasCor
            ? (! empty($validated['cor_reviewed']) ? 'COR document reviewed by administrator.' : null)
            : (filled($validated['manual_verification_details'] ?? null)
                ? 'Manual verification using institutional records: '.trim($validated['manual_verification_details'])
                : null);
        if (! $notes) {
            throw ValidationException::withMessages(['student' => $hasCor
                ? 'Confirm that you reviewed the COR before approving this student.'
                : 'Record how you verified this student using authorized institutional records.']);
        }

        $student->getConnection()->transaction(function () use ($request, $student, $notes): void {
            $locked = User::query()->whereKey($student->id)->lockForUpdate()->firstOrFail();
            if (strtolower((string) $locked->status) !== 'pending') {
                throw ValidationException::withMessages(['student' => 'This account is no longer awaiting review.']);
            }
            $locked->forceFill([
                'status' => 'Active',
                'registration_reviewed_by' => $request->user()->id,
                'registration_reviewed_at' => now(),
                'registration_rejection_reason' => null,
                'registration_review_notes' => $notes,
            ])->save();
        });

        try {
            $this->sendAccessLink($student->fresh());
        } catch (Throwable $exception) {
            Log::warning('Student approval email delivery failed.', [
                'student_id' => $student->id,
                'exception' => $exception::class,
            ]);

            return back()->with('error', 'Account approved, but the access email could not be sent. Check the mail configuration and use Resend access email.');
        }

        return back()->with('success', 'Student approved. An expiring password setup link was emailed to the student.');
    }

    public function reject(Request $request, User $student)
    {
        abort_unless($student->role === 'student', 404);
        $validated = $request->validate(['reason' => ['required', 'string', 'min:5', 'max:1000']]);
        if (strtolower((string) $student->status) !== 'pending') {
            throw ValidationException::withMessages(['student' => 'Only pending student accounts can be rejected.']);
        }

        $student->forceFill([
            'status' => 'Inactive',
            'registration_reviewed_by' => $request->user()->id,
            'registration_reviewed_at' => now(),
            'registration_rejection_reason' => trim($validated['reason']),
        ])->save();

        try {
            $this->assertMailDeliveryConfigured();
            Mail::raw('Your CampusTrack student registration was not approved. Reason: '.trim($validated['reason'])."\n\nContact a CampusTrack administrator if you need help submitting a corrected COR.", function ($message) use ($student): void {
                $message->to($student->email)->subject('CampusTrack student registration decision');
            });
        } catch (Throwable $exception) {
            Log::warning('Student rejection email delivery failed.', [
                'student_id' => $student->id,
                'exception' => $exception::class,
            ]);

            return back()->with('error', 'The rejection and reason were recorded, but the notification email could not be sent. Check the mail configuration.');
        }

        return back()->with('success', 'Student registration rejected and the decision was recorded.');
    }

    public function resend(User $student)
    {
        abort_unless($student->role === 'student' && strtolower((string) $student->status) === 'active'
            && $student->registration_reviewed_at, 404);
        try {
            $this->sendAccessLink($student);
        } catch (Throwable $exception) {
            Log::warning('Student password setup email resend failed.', [
                'student_id' => $student->id,
                'exception' => $exception::class,
            ]);

            return back()->with('error', 'The email could not be sent. Check the mail configuration and try again.');
        }

        return back()->with('success', 'A fresh expiring password setup link was emailed to the student.');
    }

    private function sendAccessLink(User $student): void
    {
        $this->assertMailDeliveryConfigured();
        $token = Password::broker()->createToken($student);
        $student->sendPasswordResetNotification($token);
    }

    private function corDisk(): Filesystem
    {
        return Storage::disk(config('campustrack.cor_disk', 'local'));
    }

    private function assertMailDeliveryConfigured(): void
    {
        $mailer = config('mail.default');
        if ($this->containsNonDeliveryMailer($mailer)) {
            throw new RuntimeException('Email delivery is disabled while a non-delivery mailer is configured.');
        }
    }

    private function containsNonDeliveryMailer(string $mailer): bool
    {
        if (in_array($mailer, ['log', 'array'], true)) {
            return true;
        }

        foreach ((array) config('mail.mailers.'.$mailer.'.mailers', []) as $fallback) {
            if ($this->containsNonDeliveryMailer($fallback)) {
                return true;
            }
        }

        return false;
    }
}
