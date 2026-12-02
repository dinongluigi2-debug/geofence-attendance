<?php

namespace App\Actions\Fortify;

use App\Concerns\PasswordValidationRules;
use App\Concerns\ProfileValidationRules;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Laravel\Fortify\Contracts\CreatesNewUsers;

class CreateNewUser implements CreatesNewUsers
{
    use PasswordValidationRules, ProfileValidationRules;

    public function create(array $input): User
    {

        Validator::make($input, [

            ...$this->profileRules(),

            'role' => [
                'sometimes',
                'in:student',
            ],

            'password' => array_values(array_filter(
                $this->passwordRules(),
                fn ($rule) => $rule !== 'confirmed'
            )),
            'password_confirmation' => ['required', 'same:password'],
            'cor' => ['required', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:5120'],
        ], [
            'password_confirmation.same' => 'The password confirmation does not match.',
        ])->validate();

        $disk = null;
        $path = null;

        try {
            $disk = Storage::disk(config('campustrack.cor_disk', 'local'));

            return User::query()->getConnection()->transaction(function () use ($input, $disk, &$path): User {
                $user = User::create([
                    'name' => $input['name'],
                    'email' => Str::lower(trim($input['email'])),
                    'password' => Hash::make($input['password']),
                    'role' => 'student',
                    'status' => 'Pending',
                ]);

                $path = $disk->putFileAs(
                    'student-cor/'.$user->id,
                    $input['cor'],
                    bin2hex(random_bytes(24)).'.'.$input['cor']->extension()
                );

                if (! $path) {
                    throw ValidationException::withMessages(['cor' => 'We could not securely save your COR. Please try again.']);
                }

                $user->forceFill(['cor_document_path' => $path])->save();

                return $user;
            });
        } catch (ValidationException $exception) {
            if ($path && $disk) {
                $disk->delete($path);
            }

            throw $exception;
        } catch (\Throwable $exception) {
            if ($path && $disk) {
                $disk->delete($path);
            }

            report($exception);
            throw ValidationException::withMessages(['cor' => 'We could not securely save your COR. Please try again.']);
        }

    }
}
