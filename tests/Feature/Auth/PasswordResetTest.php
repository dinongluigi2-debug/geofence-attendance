<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Laravel\Fortify\Features;
use Tests\TestCase;

class PasswordResetTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->skipUnlessFortifyHas(Features::resetPasswords());
    }

    public function test_reset_password_link_screen_can_be_rendered()
    {
        $response = $this->get(route('password.request'));

        $response->assertOk();
    }

    public function test_reset_password_link_can_be_requested()
    {
        Notification::fake();

        $user = User::factory()->create();

        $this->post(route('password.email'), ['email' => $user->email]);

        Notification::assertSentTo($user, ResetPassword::class);
    }

    public function test_password_reset_delivery_exception_returns_the_same_privacy_safe_response(): void
    {
        User::factory()->create(['email' => 'person@example.com']);
        Password::shouldReceive('broker')->once()->andThrow(new \RuntimeException('private transport detail'));

        $response = $this->from('/forgot-password')->post(route('password.email'), [
            'email' => 'person@example.com',
        ]);

        $response->assertRedirect('/forgot-password')
            ->assertSessionHas('status', 'If an account matches that email, a password reset link will be sent shortly. Check your inbox and spam folder.')
            ->assertSessionHasNoErrors();
    }

    public function test_reset_password_screen_can_be_rendered()
    {
        Notification::fake();

        $user = User::factory()->create();

        $this->post(route('password.email'), ['email' => $user->email]);

        Notification::assertSentTo($user, ResetPassword::class, function ($notification) {
            $response = $this->get(route('password.reset', $notification->token));

            $response->assertOk();

            return true;
        });
    }

    public function test_password_can_be_reset_with_valid_token()
    {
        Notification::fake();

        $user = User::factory()->create();

        $this->post(route('password.email'), ['email' => $user->email]);

        Notification::assertSentTo($user, ResetPassword::class, function ($notification) use ($user) {
            $response = $this->post(route('password.update'), [
                'token' => $notification->token,
                'email' => $user->email,
                'password' => 'new-password',
                'password_confirmation' => 'new-password',
            ]);

            $response
                ->assertSessionHasNoErrors()
                ->assertRedirect(route('login'));

            $this->assertTrue(Hash::check('new-password', $user->fresh()->password));
            $this->assertFalse(Hash::check('password', $user->fresh()->password));

            return true;
        });
    }

    public function test_recovery_works_for_every_role_and_does_not_change_student_approval(): void
    {
        Notification::fake();

        foreach (['student', 'instructor', 'admin', 'guard'] as $role) {
            $status = $role === 'student' ? 'Pending' : 'Active';
            $user = User::factory()->create([
                'role' => $role,
                'status' => $status,
                'email' => $role.'@example.com',
            ]);

            $this->post(route('password.email'), ['email' => strtoupper($user->email)])
                ->assertSessionHas('status');

            Notification::assertSentTo($user, ResetPassword::class, function ($notification) use ($user, $status) {
                $this->post(route('password.update'), [
                    'token' => $notification->token,
                    'email' => strtoupper($user->email),
                    'password' => 'new-secret-password',
                    'password_confirmation' => 'new-secret-password',
                ])->assertRedirect(route('login'))->assertSessionHasNoErrors();

                $freshUser = $user->fresh();
                $this->assertSame($status, $freshUser->status);
                $this->assertTrue(Hash::check('new-secret-password', $freshUser->password));
                $this->assertFalse(Hash::check('password', $freshUser->password));

                if ($user->role === 'student') {
                    $this->post(route('password.update'), [
                        'token' => $notification->token,
                        'email' => $user->email,
                        'password' => 'another-secret-password',
                        'password_confirmation' => 'another-secret-password',
                    ])->assertSessionHasErrors('email');
                }

                return true;
            });
        }
    }

    public function test_expired_password_reset_token_is_rejected(): void
    {
        Notification::fake();
        $user = User::factory()->create();

        $this->post(route('password.email'), ['email' => $user->email]);

        Notification::assertSentTo($user, ResetPassword::class, function ($notification) use ($user) {
            $this->travel(61)->minutes();

            try {
                $this->post(route('password.update'), [
                    'token' => $notification->token,
                    'email' => $user->email,
                    'password' => 'new-secret-password',
                    'password_confirmation' => 'new-secret-password',
                ])->assertSessionHasErrors('email');
            } finally {
                $this->travelBack();
            }

            return true;
        });
    }

    public function test_password_cannot_be_reset_with_invalid_token(): void
    {
        $user = User::factory()->create();

        $response = $this->post(route('password.update'), [
            'token' => 'invalid-token',
            'email' => $user->email,
            'password' => 'newpassword123',
            'password_confirmation' => 'newpassword123',
        ]);

        $response->assertSessionHasErrors('email');
    }
}
