<?php

namespace App\Http\Controllers\Auth;

use App\Actions\Fortify\ResetUserPassword;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;

class NewPasswordController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $request->merge(['email' => Str::lower(trim((string) $request->input('email')))]);
        $validated = $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', 'string'],
            'password_confirmation' => ['required', 'string'],
        ]);

        $user = User::query()->whereRaw('LOWER(email) = ?', [$validated['email']])->first();

        if (! $user) {
            return back()->withErrors(['email' => 'This reset link is invalid or expired. Request a new password reset link.']);
        }

        $status = Password::broker(config('fortify.passwords'))->reset([
            'email' => $user->email,
            'password' => $validated['password'],
            'password_confirmation' => $validated['password_confirmation'],
            'token' => $validated['token'],
        ], function (User $user) use ($validated): void {
            app(ResetUserPassword::class)->reset($user, $validated);
        });

        if ($status === Password::PASSWORD_RESET) {
            return redirect()->route('login')->with('status', 'Your password has been reset. You can now sign in with your new password.');
        }

        return back()->withErrors([
            'email' => 'This reset link is invalid, expired, or already used. Request a new password reset link.',
        ]);
    }
}
