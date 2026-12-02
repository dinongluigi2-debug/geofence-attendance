import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { LogOut, ShieldCheck } from 'lucide-react';
import type { ChangeEvent, FormEvent } from 'react';

export default function AccountStatus({
    status,
    rejectionReason,
    corAvailable,
    corMissing,
}: {
    status: string;
    rejectionReason?: string | null;
    corAvailable: boolean;
    corMissing: boolean;
}) {
    const approved = status.toLowerCase() === 'active';
    const canResubmit = approved || status.toLowerCase() === 'pending';
    const form = useForm<{ cor: File | null }>({ cor: null });
    const { flash } = usePage<{
        flash?: { success?: string; error?: string };
    }>().props;

    function submitCor(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.post('/student/cor', {
            forceFormData: true,
            preserveScroll: true,
        });
    }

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
                            : rejectionReason
                              ? `Your registration was not approved. Reason: ${rejectionReason}. Contact the CampusTrack administrator if you need help.`
                              : 'Your account and Certificate of Registration are awaiting administrator review. You cannot sign in to the student portal until your account is approved. After approval, check your email for a secure, expiring password setup link.'}
                    </p>
                    {flash?.success && (
                        <p
                            role="status"
                            aria-live="polite"
                            className="mt-4 rounded-lg bg-green-50 p-3 text-sm font-medium text-green-800"
                        >
                            {flash.success}
                        </p>
                    )}
                    {flash?.error && (
                        <p
                            role="alert"
                            className="mt-4 rounded-lg bg-red-50 p-3 text-sm font-medium text-red-800"
                        >
                            {flash.error}
                        </p>
                    )}
                    {corMissing && (
                        <div className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4">
                            <p className="font-semibold text-amber-950">
                                No COR file is currently available for
                                administrator review.
                            </p>
                            {canResubmit && (
                                <form
                                    onSubmit={submitCor}
                                    className="mt-3 space-y-3"
                                >
                                    <label
                                        htmlFor="cor-resubmit"
                                        className="block text-sm font-medium text-gray-800"
                                    >
                                        Submit your COR again (PDF, JPG, or PNG;
                                        maximum 5 MB)
                                    </label>
                                    <input
                                        id="cor-resubmit"
                                        type="file"
                                        accept=".pdf,.jpg,.jpeg,.png"
                                        required
                                        onChange={(
                                            event: ChangeEvent<HTMLInputElement>,
                                        ) =>
                                            form.setData(
                                                'cor',
                                                event.target.files?.[0] ?? null,
                                            )
                                        }
                                        className="block min-h-11 w-full rounded-lg border border-gray-300 bg-white p-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#850027]"
                                    />
                                    {form.errors.cor && (
                                        <p
                                            role="alert"
                                            className="text-sm text-red-700"
                                        >
                                            {form.errors.cor}
                                        </p>
                                    )}
                                    <button
                                        type="submit"
                                        disabled={
                                            form.processing || !form.data.cor
                                        }
                                        className="min-h-11 rounded-xl bg-[#970027] px-5 py-2 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#850027] disabled:opacity-50"
                                    >
                                        {form.processing
                                            ? 'Uploading COR…'
                                            : 'Upload COR for review'}
                                    </button>
                                </form>
                            )}
                            {!canResubmit && (
                                <p className="mt-2 text-sm text-amber-950">
                                    Contact a CampusTrack administrator to
                                    reopen your registration before submitting a
                                    replacement COR.
                                </p>
                            )}
                        </div>
                    )}
                    {!approved && corAvailable && (
                        <p className="mt-4 text-sm font-medium text-green-800">
                            Your COR is securely saved and awaiting
                            administrator review.
                        </p>
                    )}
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
