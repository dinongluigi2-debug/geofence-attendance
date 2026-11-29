<?php

namespace App\Actions\Fortify;

use App\Concerns\PasswordValidationRules;
use App\Concerns\ProfileValidationRules;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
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

        $user = User::create([

            'name' => $input['name'],

            'email' => $input['email'],

            'password' => Hash::make(
                $input['password']
            ),

            'role' => 'student',
            'status' => 'Pending',

        ]);

        // The default local disk is rooted in storage/app/private. COR files
        // are never written to the public storage disk.
        $path = Storage::disk('local')->putFileAs(
            'student-cor/'.$user->id,
            $input['cor'],
            bin2hex(random_bytes(24)).'.'.$input['cor']->extension()
        );
        if (! $path) {
            $user->delete();
            throw ValidationException::withMessages(['cor' => 'We could not securely save your COR. Please try again.']);
        }
        $user->forceFill(['cor_document_path' => $path])->save();

        return $user;

    }
}
