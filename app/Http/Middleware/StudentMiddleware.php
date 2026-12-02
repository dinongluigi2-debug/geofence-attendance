<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class StudentMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user) {
            return redirect()->route('login');
        }

        $status = strtolower((string) $user->status);
        abort_if($status === 'inactive' && ! $request->routeIs('student.account-status', 'logout'), 403, 'This account is inactive.');
        if ($request->expectsJson()) {
            abort_unless($user->role === 'student', 403);
        }
        $role = strtolower(trim((string) $user->role));

        if ($role !== 'student') {

            return match ($role) {
                'admin' => redirect()->route('admin.dashboard'),
                'guard' => redirect()->route('guard.dashboard'),
                'instructor' => redirect()->route('dashboard'),
                default => redirect()->route('home'),
            };
        }

        if ($status === 'pending' && $request->expectsJson()) {
            abort(403, 'Student account approval is pending.');
        }

        if ($status === 'pending' && ! $request->routeIs('student.account-status', 'student.cor.resubmit')) {
            return redirect()->route('student.account-status');
        }

        return $next($request);
    }
}
