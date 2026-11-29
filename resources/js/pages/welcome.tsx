import { Head, Link, usePage } from '@inertiajs/react';

import {
    ArrowRight,
    CalendarCheck,
    MapPin,
    ShieldCheck,
    UserCheck,
} from 'lucide-react';

import SchoolLogos from '@/components/school-logos';
import { login, register } from '@/routes';

interface AuthUser {
    id: number;
    name: string;
    role: string;
}

interface PageProps {
    auth?: {
        user?: AuthUser;
    };
    [key: string]: unknown;
}

interface WelcomeProps {
    canRegister?: boolean;
}

const systemFeatures = [
    {
        title: 'GPS Attendance Check-In',
        icon: MapPin,
    },
    {
        title: 'GPS Class Check-In',
        icon: UserCheck,
    },
    {
        title: 'Secure Authentication',
        icon: ShieldCheck,
    },
];

export default function Welcome({ canRegister = true }: WelcomeProps) {
    const { auth } = usePage<PageProps>().props;
    const user = auth?.user;

    const dashboardUrl =
        user?.role === 'admin'
            ? '/admin/dashboard'
            : user?.role === 'student'
              ? '/student/dashboard'
              : user?.role === 'instructor'
                ? '/dashboard'
                : '/';

    return (
        <>
            <Head title="CampusTrack" />

            <div className="min-h-screen bg-[#970027] text-white [color-scheme:light]">
                {/* Decorative background */}
                <div className="pointer-events-none fixed inset-0 overflow-hidden">
                    <div className="absolute -top-40 -right-40 h-[500px] w-[500px] rounded-full bg-white/[0.04]" />
                    <div className="absolute -bottom-64 -left-40 h-[550px] w-[550px] rounded-full bg-[#ffd600]/[0.06]" />
                </div>

                <main className="relative mx-auto flex min-h-screen max-w-[1500px] items-center px-5 py-8 sm:px-8 lg:px-12 lg:py-10">
                    <div className="grid w-full items-center gap-10 lg:grid-cols-[0.9fr_1.1fr] xl:gap-16">
                        {/* LEFT SECTION */}
                        <section>
                            {/* Logo */}
                            <Link
                                href="/"
                                className="mb-12 inline-flex flex-wrap items-center gap-4"
                            >
                                <SchoolLogos />

                                <span>
                                    <span className="block text-xl leading-tight font-bold text-white">
                                        CampusTrack
                                    </span>

                                    <span className="mt-1 block text-xs font-semibold tracking-[0.16em] text-[#f5a8ba] uppercase">
                                        GPS and QR Class Attendance
                                    </span>
                                </span>
                            </Link>

                            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm font-medium text-[#ffd7e1]">
                                <span className="h-2 w-2 rounded-full bg-[#ffd600]" />
                                Pampanga State University – Lubao Campus
                            </div>

                            <h1 className="max-w-3xl text-4xl leading-[1.12] font-bold text-white sm:text-5xl xl:text-6xl">
                                CampusTrack
                            </h1>

                            <p className="mt-7 max-w-2xl text-base leading-8 text-[#f5c2cf] sm:text-lg">
                                CampusTrack: A GPS-Based Class Attendance System
                                with QR Code Verification for Information
                                Technology Students at Pampanga State University
                                – Lubao Campus
                            </p>

                            {/* Features */}
                            <div className="mt-8 grid gap-3 sm:grid-cols-3">
                                {systemFeatures.map((feature) => {
                                    const Icon = feature.icon;

                                    return (
                                        <div
                                            key={feature.title}
                                            className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.07] px-4 py-3"
                                        >
                                            <Icon
                                                className="h-5 w-5 shrink-0 text-[#ffd600]"
                                                strokeWidth={2}
                                            />

                                            <span className="text-sm font-medium text-white">
                                                {feature.title}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* LOGIN / REGISTER / DASHBOARD BUTTONS */}
                            <div className="mt-9 flex flex-wrap gap-4">
                                {!user ? (
                                    <>
                                        <Link
                                            href={login()}
                                            className="inline-flex min-h-13 items-center justify-center gap-3 rounded-2xl bg-white px-8 py-4 text-base font-bold text-[#970027] shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:bg-gray-100"
                                        >
                                            Log in
                                            <ArrowRight className="h-5 w-5" />
                                        </Link>

                                        {canRegister && (
                                            <Link
                                                href={register()}
                                                className="inline-flex min-h-13 items-center justify-center rounded-2xl border border-white/30 bg-transparent px-8 py-4 text-base font-bold text-white transition hover:bg-white/10"
                                            >
                                                Create student account
                                            </Link>
                                        )}
                                    </>
                                ) : (
                                    <Link
                                        href={dashboardUrl}
                                        className="inline-flex min-h-13 items-center justify-center gap-3 rounded-2xl bg-white px-7 py-4 text-base font-bold text-[#970027] shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:bg-gray-100"
                                    >
                                        Go to Dashboard
                                        <ArrowRight className="h-5 w-5" />
                                    </Link>
                                )}
                            </div>
                        </section>

                        {/* GENERAL FEATURE OVERVIEW */}
                        <section className="rounded-[32px] bg-white p-5 text-slate-900 shadow-2xl shadow-black/20 sm:p-7 xl:p-9">
                            <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                                <div>
                                    <div className="flex items-center gap-3">
                                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#ffd600] text-[#970027]">
                                            <MapPin
                                                className="h-6 w-6"
                                                strokeWidth={2.5}
                                            />
                                        </span>

                                        <div>
                                            <h2 className="text-2xl font-bold text-[#970027]">
                                                Attendance workflow
                                            </h2>

                                            <p className="mt-1 text-sm text-slate-500">
                                                GPS check-in with instructor QR
                                                verification when needed
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="inline-flex w-fit items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                                    <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                                    Location requested only when a student
                                    checks in
                                </div>
                            </div>

                            <div className="mt-5 grid gap-4 sm:grid-cols-2">
                                <article className="rounded-2xl border border-slate-200 bg-[#f8f9fb] p-5">
                                    <MapPin className="mb-3 h-6 w-6 text-[#970027]" />
                                    <h3 className="font-bold text-slate-900">
                                        GPS attendance
                                    </h3>
                                    <p className="mt-2 text-sm leading-6 text-slate-600">
                                        Students request a location fix when
                                        they submit attendance for an eligible
                                        class.
                                    </p>
                                </article>
                                <article className="rounded-2xl border border-slate-200 bg-[#f8f9fb] p-5">
                                    <CalendarCheck className="mb-3 h-6 w-6 text-[#970027]" />
                                    <h3 className="font-bold text-slate-900">
                                        Class schedules
                                    </h3>
                                    <p className="mt-2 text-sm leading-6 text-slate-600">
                                        Students see their enrolled classes,
                                        while instructors manage attendance for
                                        their authorized classes.
                                    </p>
                                </article>
                                <article className="rounded-2xl border border-slate-200 bg-[#f8f9fb] p-5 sm:col-span-2">
                                    <ShieldCheck className="mb-3 h-6 w-6 text-[#970027]" />
                                    <h3 className="font-bold text-slate-900">
                                        Instructor QR verification
                                    </h3>
                                    <p className="mt-2 text-sm leading-6 text-slate-600">
                                        When GPS is unavailable or uncertain, an
                                        authorized instructor can verify the
                                        student in person and record attendance
                                        with a reason.
                                    </p>
                                </article>
                            </div>

                            <p className="mt-5 text-center text-xs text-slate-400">
                                CampusTrack
                            </p>
                        </section>
                    </div>
                </main>
            </div>
        </>
    );
}
