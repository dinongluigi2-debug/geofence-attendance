<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureActiveAccount
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user && strtolower((string) $user->status) === 'pending'
            && $user->role === 'student'
            && ! $request->routeIs('student.account-status', 'logout')) {
            return redirect()->route('student.account-status');
        }

        abort_if($user && strtolower((string) $user->status) === 'inactive'
            && ! $request->routeIs('logout'), 403, 'This account is inactive.');

        return $next($request);
    }
}
