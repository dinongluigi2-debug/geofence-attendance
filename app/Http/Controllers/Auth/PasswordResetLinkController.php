<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;

class PasswordResetLinkController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $request->merge(['email' => Str::lower(trim((string) $request->input('email')))]);
        $validated = $request->validate(['email' => ['required', 'email', 'max:255']]);

        try {
            $user = User::query()
                ->whereRaw('LOWER(email) = ?', [$validated['email']])
                ->first();

            if ($user) {
                $mailer = (string) config('mail.default');
                if (app()->environment('testing') || ! $this->usesNonDeliveryMailer($mailer)) {
                    Password::broker(config('fortify.passwords'))
                        ->sendResetLink(['email' => $user->email]);
                } else {
                    Log::warning('Password reset email was skipped because the configured mailer does not deliver email.', [
                        'mailer' => $mailer,
                    ]);
                }
            }
        } catch (\Throwable $exception) {
            Log::warning('Password reset request could not be processed.', [
                'exception' => $exception::class,
            ]);
        }

        // Keep the response identical for known and unknown email addresses,
        // and when mail delivery is unavailable.
        return back()->with('status', 'If an account matches that email, a password reset link will be sent shortly. Check your inbox and spam folder.');
    }

    private function usesNonDeliveryMailer(string $mailer): bool
    {
        if (in_array($mailer, ['log', 'array'], true)) {
            return true;
        }

        foreach ((array) config('mail.mailers.'.$mailer.'.mailers', []) as $fallback) {
            if ($this->usesNonDeliveryMailer($fallback)) {
                return true;
            }
        }

        return false;
    }
}
