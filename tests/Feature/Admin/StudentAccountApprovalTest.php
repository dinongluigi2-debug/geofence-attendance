<?php

namespace Tests\Feature\Admin;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class StudentAccountApprovalTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_approve_a_pending_student_and_send_password_setup_notification(): void
    {
        config(['mail.default' => 'smtp']);
        Notification::fake();
        $admin = User::factory()->create(['role' => 'admin', 'status' => 'Active']);
        $student = User::factory()->create(['role' => 'student', 'status' => 'Pending']);

        $this->actingAs($admin)->post('/admin/account-approvals/'.$student->id.'/approve', [
            'manual_verification_details' => 'Verified against the registrar records.',
        ])->assertRedirect()->assertSessionHas('success');

        $this->assertSame('Active', $student->fresh()->status);
        $this->assertSame($admin->id, $student->fresh()->registration_reviewed_by);
        $this->assertNotNull($student->fresh()->registration_reviewed_at);
        $this->assertStringContainsString('Verified against', $student->fresh()->registration_review_notes);
        Notification::assertSentTo($student, ResetPassword::class);
    }

    public function test_approval_validation_errors_are_returned_as_actionable_field_errors(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'status' => 'Active']);
        $student = User::factory()->create(['role' => 'student', 'status' => 'Pending']);

        $this->actingAs($admin)->post('/admin/account-approvals/'.$student->id.'/approve', [])
            ->assertRedirect()
            ->assertSessionHasErrors('student');
        $this->assertSame('Pending', $student->fresh()->status);
    }

    public function test_cor_approval_requires_and_accepts_the_review_confirmation(): void
    {
        config(['mail.default' => 'smtp']);
        Storage::fake('local');
        Notification::fake();
        $admin = User::factory()->create(['role' => 'admin', 'status' => 'Active']);
        $student = User::factory()->create([
            'role' => 'student', 'status' => 'Pending', 'cor_document_path' => 'student-cor/student.pdf',
        ]);
        Storage::disk('local')->put('student-cor/student.pdf', 'private COR');

        $this->actingAs($admin)->post('/admin/account-approvals/'.$student->id.'/approve', [
            'cor_reviewed' => false,
        ])->assertRedirect()->assertSessionHasErrors('cor_reviewed');
        $this->assertSame('Pending', $student->fresh()->status);

        $this->post('/admin/account-approvals/'.$student->id.'/approve', ['cor_reviewed' => true])
            ->assertRedirect()->assertSessionHas('success');
        $this->assertSame('Active', $student->fresh()->status);
        $this->assertSame('COR document reviewed by administrator.', $student->fresh()->registration_review_notes);
        Notification::assertSentTo($student, ResetPassword::class);
    }

    public function test_resend_accepts_an_approved_student_with_normalized_active_status(): void
    {
        config(['mail.default' => 'smtp']);
        Notification::fake();
        $admin = User::factory()->create(['role' => 'admin', 'status' => 'Active']);
        $student = User::factory()->create([
            'role' => 'student', 'status' => 'Active', 'registration_reviewed_at' => now(),
        ]);

        $this->actingAs($admin)->post('/admin/account-approvals/'.$student->id.'/resend')
            ->assertRedirect()->assertSessionHas('success');
        Notification::assertSentTo($student, ResetPassword::class);
    }

    public function test_non_delivery_mailers_report_failure_instead_of_success(): void
    {
        config(['mail.default' => 'failover', 'mail.mailers.failover.mailers' => ['smtp', 'log']]);
        Notification::fake();
        $admin = User::factory()->create(['role' => 'admin', 'status' => 'Active']);
        $student = User::factory()->create([
            'role' => 'student', 'status' => 'Active', 'registration_reviewed_at' => now(),
        ]);

        $this->actingAs($admin)->post('/admin/account-approvals/'.$student->id.'/resend')
            ->assertRedirect()->assertSessionHas('error');
        Notification::assertNothingSent();
    }
}
