import { Head, Link } from '@inertiajs/react';
import { LogOut, ShieldCheck } from 'lucide-react';

export default function AccountStatus({ status }: { status: string }) {
    const approved = status.toLowerCase() === 'active';

    return (
        <>
            <Head title="Account approval" />
            <main className="mx-auto flex min-h-[70vh] max-w-2xl items-center px-5 py-10">
                <section className="w-full rounded-2xl border border-amber-200 bg-white p-6 shadow-sm sm:p-8">
                    <ShieldCheck className="h-10 w-10 text-[#970027]" />
                    <h1 className="mt-4 text-2xl font-bold text-[#850027]">
                        {approved
                            ? 'Student account approved'
                            : 'Student account pending approval'}
                    </h1>
                    <p className="mt-3 leading-7 text-gray-700">
                        {approved
                            ? 'Your account is approved. You can continue to the student portal.'
                            : 'Your account has been created, but student access is not enabled yet. Please contact the CampusTrack administrator and provide your PSU Lubao student details for review. You can sign in again after the administrator approves your account.'}
                    </p>
                    {approved ? (
                        <Link
                            href="/student/dashboard"
                            className="mt-6 inline-flex rounded-xl bg-[#970027] px-5 py-3 font-semibold text-white"
                        >
                            Open student portal
                        </Link>
                    ) : (
                        <Link
                            href="/logout"
                            method="post"
                            as="button"
                            className="mt-6 inline-flex items-center gap-2 rounded-xl border border-gray-300 px-5 py-3 font-semibold text-gray-800"
                        >
                            <LogOut size={17} /> Sign out
                        </Link>
                    )}
                </section>
            </main>
        </>
    );
}
