<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Fortify\Features;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->skipUnlessFortifyHas(Features::registration());
        Storage::fake('local');
    }

    public function test_registration_screen_can_be_rendered()
    {
        $response = $this->get(route('register'));

        $response->assertOk();
    }

    public function test_new_users_can_register()
    {
        $response = $this->post(route('register.store'), [
            'name' => 'Test User',
            'email' => 'Test.User@Example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'cor' => UploadedFile::fake()->create('registration.pdf', 150, 'application/pdf'),
        ]);

        $this->assertAuthenticated();
        $response->assertRedirect(route('student.dashboard', absolute: false));
        $this->assertDatabaseHas('users', [
            'email' => 'test.user@example.com',
            'role' => 'student',
            'status' => 'Pending',
        ]);
        $student = User::query()->where('email', 'test.user@example.com')->firstOrFail();
        $this->assertNotNull($student->cor_document_path);
        Storage::disk('local')->assertExists($student->cor_document_path);
    }

    public function test_password_mismatch_is_reported_on_confirmation_field(): void
    {
        $response = $this->from('/register')->post(route('register.store'), [
            'name' => 'Test User',
            'email' => 'mismatch@example.com',
            'password' => 'password',
            'password_confirmation' => 'different-password',
            'cor' => UploadedFile::fake()->create('registration.pdf', 150, 'application/pdf'),
        ]);

        $response->assertRedirect('/register')
            ->assertSessionHasErrors([
                'password_confirmation' => 'The password confirmation does not match.',
            ]);
        $this->assertDatabaseMissing('users', ['email' => 'mismatch@example.com']);
    }

    public function test_pending_student_accounts_are_limited_to_the_account_status_page(): void
    {
        $this->post(route('register.store'), [
            'name' => 'Pending Student',
            'email' => 'pending@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'cor' => UploadedFile::fake()->create('registration.pdf', 150, 'application/pdf'),
        ]);

        $this->get(route('student.dashboard'))
            ->assertRedirect(route('student.account-status'));

        $this->get(route('student.account-status'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('student/AccountStatus')
                ->where('status', 'pending'));
    }
}
