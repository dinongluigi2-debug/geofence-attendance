import { Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import FlashFeedback from '@/components/flash-feedback';

type Student = {
    id: number;
    name: string;
    email: string;
    status: 'Pending' | 'Rejected' | 'Approved';
    submittedAt: string | null;
    reviewedAt: string | null;
    reviewer: string | null;
    rejectionReason: string | null;
    reviewNotes: string | null;
    hasCor: boolean;
    corMissing: boolean;
};

export default function AccountApprovals() {
    const { students, errors } = usePage<{
        students: {
            data: Student[];
            links: { url: string | null; label: string; active: boolean }[];
        };
        errors?: Record<string, string>;
    }>().props;
    const validationMessages = Object.values(errors ?? {}).map((message) =>
        String(message),
    );
    const [reasons, setReasons] = useState<Record<number, string>>({});
    const [manualVerification, setManualVerification] = useState<
        Record<number, string>
    >({});
    const [corReviewed, setCorReviewed] = useState<Record<number, boolean>>({});
    const [busyId, setBusyId] = useState<number | null>(null);

    function post(url: string, id: number) {
        setBusyId(id);
        router.post(
            url,
            {},
            { preserveScroll: true, onFinish: () => setBusyId(null) },
        );
    }

    return (
        <>
            <Head title="Student account approvals" />
            <main className="mx-auto w-full max-w-6xl space-y-5 p-5 sm:p-8">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">
                        Student account approvals
                    </h1>
                    <p className="mt-2 text-sm leading-6 text-slate-600">
                        Review the private COR submission before enabling
                        student portal access. Approval sends a time-limited
                        password setup link.
                    </p>
                </div>
                <FlashFeedback />
                {validationMessages.length > 0 && (
                    <p
                        role="alert"
                        className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm leading-6 font-medium text-red-900"
                    >
                        {validationMessages.join(' ')}
                    </p>
                )}
                <div className="space-y-4">
                    {students.data.length === 0 ? (
                        <p className="rounded-xl border bg-white p-6 text-slate-600">
                            No student accounts need review.
                        </p>
                    ) : (
                        students.data.map((student) => (
                            <article
                                key={student.id}
                                className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
                            >
                                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                                    <div>
                                        <h2 className="font-bold text-slate-900">
                                            {student.name}
                                        </h2>
                                        <p className="text-sm break-all text-slate-700">
                                            {student.email}
                                        </p>
                                        <p className="mt-1 text-sm">
                                            Status:{' '}
                                            <strong>{student.status}</strong>
                                        </p>
                                        {student.submittedAt && (
                                            <p className="mt-1 text-xs text-slate-500">
                                                Submitted{' '}
                                                {new Date(
                                                    student.submittedAt,
                                                ).toLocaleString()}
                                            </p>
                                        )}
                                        {student.reviewedAt && (
                                            <p className="mt-1 text-xs text-slate-500">
                                                Reviewed{' '}
                                                {new Date(
                                                    student.reviewedAt,
                                                ).toLocaleString()}{' '}
                                                by{' '}
                                                {student.reviewer ??
                                                    'Administrator'}
                                            </p>
                                        )}
                                    </div>
                                    {student.hasCor ? (
                                        <a
                                            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 px-4 text-sm font-semibold text-[#850027]"
                                            href={`/admin/account-approvals/${student.id}/cor`}
                                        >
                                            Download private COR
                                        </a>
                                    ) : (
                                        <span className="text-sm text-amber-800">
                                            {student.corMissing
                                                ? 'No COR file is available. Ask the student to open Account Status and submit it again.'
                                                : 'No COR file is available for review.'}
                                        </span>
                                    )}
                                </div>
                                {student.status === 'Pending' && (
                                    <div className="mt-5 grid gap-3 border-t pt-4 md:grid-cols-[1fr_auto_auto] md:items-end">
                                        {student.hasCor ? (
                                            <label className="flex items-start gap-2 text-sm font-medium text-slate-700 md:col-span-3">
                                                <input
                                                    type="checkbox"
                                                    checked={
                                                        corReviewed[
                                                            student.id
                                                        ] ?? false
                                                    }
                                                    onChange={(event) =>
                                                        setCorReviewed(
                                                            (current) => ({
                                                                ...current,
                                                                [student.id]:
                                                                    event.target
                                                                        .checked,
                                                            }),
                                                        )
                                                    }
                                                    className="mt-1"
                                                />
                                                I reviewed this student&apos;s
                                                COR.
                                            </label>
                                        ) : (
                                            <label className="grid gap-1 text-sm font-medium text-slate-700 md:col-span-3">
                                                Identity verification note
                                                <textarea
                                                    value={
                                                        manualVerification[
                                                            student.id
                                                        ] ?? ''
                                                    }
                                                    onChange={(event) =>
                                                        setManualVerification(
                                                            (current) => ({
                                                                ...current,
                                                                [student.id]:
                                                                    event.target
                                                                        .value,
                                                            }),
                                                        )
                                                    }
                                                    minLength={5}
                                                    maxLength={1000}
                                                    className="min-h-20 rounded-lg border border-slate-300 p-3"
                                                    placeholder="Record the authorized institutional records you used to verify this student"
                                                />
                                            </label>
                                        )}
                                        <label className="grid gap-1 text-sm font-medium text-slate-700">
                                            Reason if rejecting
                                            <textarea
                                                value={
                                                    reasons[student.id] ?? ''
                                                }
                                                onChange={(event) =>
                                                    setReasons((current) => ({
                                                        ...current,
                                                        [student.id]:
                                                            event.target.value,
                                                    }))
                                                }
                                                minLength={5}
                                                maxLength={1000}
                                                className="min-h-20 rounded-lg border border-slate-300 p-3"
                                                placeholder="Explain what needs correction"
                                            />
                                        </label>
                                        <button
                                            type="button"
                                            disabled={
                                                busyId === student.id ||
                                                (student.hasCor &&
                                                    !corReviewed[student.id]) ||
                                                (!student.hasCor &&
                                                    (
                                                        manualVerification[
                                                            student.id
                                                        ] ?? ''
                                                    ).trim().length < 5)
                                            }
                                            onClick={() => {
                                                setBusyId(student.id);
                                                router.post(
                                                    `/admin/account-approvals/${student.id}/approve`,
                                                    student.hasCor
                                                        ? {
                                                              cor_reviewed:
                                                                  corReviewed[
                                                                      student.id
                                                                  ],
                                                          }
                                                        : {
                                                              manual_verification_details:
                                                                  manualVerification[
                                                                      student.id
                                                                  ],
                                                          },
                                                    {
                                                        preserveScroll: true,
                                                        onFinish: () =>
                                                            setBusyId(null),
                                                    },
                                                );
                                            }}
                                            className="min-h-11 rounded-lg bg-emerald-700 px-5 font-semibold text-white disabled:opacity-50"
                                        >
                                            Approve and email link
                                        </button>
                                        <button
                                            type="button"
                                            disabled={
                                                busyId === student.id ||
                                                (
                                                    reasons[student.id] ?? ''
                                                ).trim().length < 5
                                            }
                                            onClick={() => {
                                                setBusyId(student.id);
                                                router.post(
                                                    `/admin/account-approvals/${student.id}/reject`,
                                                    {
                                                        reason: reasons[
                                                            student.id
                                                        ],
                                                    },
                                                    {
                                                        preserveScroll: true,
                                                        onFinish: () =>
                                                            setBusyId(null),
                                                    },
                                                );
                                            }}
                                            className="min-h-11 rounded-lg border border-red-300 px-5 font-semibold text-red-800 disabled:opacity-50"
                                        >
                                            Reject
                                        </button>
                                    </div>
                                )}
                                {student.status === 'Rejected' && (
                                    <div className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-900">
                                        Reason: {student.rejectionReason}
                                    </div>
                                )}
                                {student.status === 'Approved' &&
                                    student.reviewNotes && (
                                        <p className="mt-2 text-sm text-slate-600">
                                            Verification recorded:{' '}
                                            {student.reviewNotes}
                                        </p>
                                    )}
                                {student.status === 'Approved' && (
                                    <button
                                        type="button"
                                        disabled={busyId === student.id}
                                        onClick={() =>
                                            post(
                                                `/admin/account-approvals/${student.id}/resend`,
                                                student.id,
                                            )
                                        }
                                        className="mt-4 min-h-11 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-[#850027] disabled:opacity-50"
                                    >
                                        Resend password setup email
                                    </button>
                                )}
                            </article>
                        ))
                    )}
                </div>
                {students.links.length > 3 && (
                    <nav
                        className="flex flex-wrap gap-2"
                        aria-label="Approval pages"
                    >
                        {students.links.map((link) => (
                            <button
                                key={link.label}
                                disabled={!link.url}
                                onClick={() =>
                                    link.url && router.visit(link.url)
                                }
                                className={`rounded border px-3 py-2 text-sm ${link.active ? 'bg-[#970027] text-white' : 'bg-white'} disabled:opacity-50`}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                            />
                        ))}
                    </nav>
                )}
            </main>
        </>
    );
}
