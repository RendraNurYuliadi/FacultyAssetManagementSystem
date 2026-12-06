'use client';

import { useEffect, useState } from 'react';
import { usePage } from '@/lib/next-compat';
import Icon from '../Icon';

const WELCOME_DURATION_SECONDS = 7;

export default function DashboardWelcomePopup() {
    const { auth } = usePage<{
        auth: {
            user: {
                id: string;
                name: string;
                role: string;
            } | null;
        };
    }>().props;
    const user = auth.user;
    const [open, setOpen] = useState(false);
    const [countdown, setCountdown] = useState(WELCOME_DURATION_SECONDS);

    useEffect(() => {
        if (!user) return;

        const url = new URL(window.location.href);
        if (url.searchParams.get('welcome') !== '1') return;

        url.searchParams.delete('welcome');
        window.history.replaceState(
            window.history.state,
            '',
            `${url.pathname}${url.search}${url.hash}`,
        );
        setOpen(true);
    }, [user?.id]);

    useEffect(() => {
        if (!open) return;

        const timeout = window.setTimeout(() => {
            if (countdown === 1) {
                setOpen(false);
            } else {
                setCountdown((remaining) => remaining - 1);
            }
        }, 1000);

        return () => window.clearTimeout(timeout);
    }, [countdown, open]);

    useEffect(() => {
        if (!open) return;

        const previousOverflow = document.body.style.overflow;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setOpen(false);
        };

        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [open]);

    if (!open || !user) return null;

    const displayName = user.name.trim() || 'Pengguna';
    const roleLabel =
        user.role === 'admin'
            ? 'Administrator'
            : user.role === 'pengelola'
              ? 'Pengelola'
              : 'Peminjam';

    return (
        <div
            className="fixed inset-0 z-[150] flex items-center justify-center bg-neutral-950/50 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) setOpen(false);
            }}
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="dashboard-welcome-title"
                aria-describedby="dashboard-welcome-description"
                className="relative w-full max-w-md overflow-hidden rounded-[28px] border border-orange-100 bg-white shadow-[0_30px_90px_rgba(15,23,42,0.24)]"
            >
                <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-primary-400 via-primary-500 to-emerald-400" />
                <div className="pointer-events-none absolute -right-16 -top-20 size-48 rounded-full bg-primary-100/70 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-24 -left-20 size-48 rounded-full bg-emerald-100/70 blur-3xl" />

                <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Tutup popup selamat datang"
                    className="absolute right-4 top-4 z-10 flex size-9 items-center justify-center rounded-xl border border-neutral-200 bg-white/90 text-neutral-500 transition hover:border-neutral-300 hover:bg-neutral-100 hover:text-neutral-900"
                >
                    <Icon name="close" size={17} />
                </button>

                <div className="relative px-6 pb-6 pt-9 text-center sm:px-8 sm:pb-7">
                    <div className="relative mx-auto flex size-[76px] items-center justify-center rounded-[24px] bg-gradient-to-br from-primary-500 to-orange-400 text-white shadow-lg shadow-primary-500/25">
                        <Icon name="shield-check" size={34} />
                        <span className="absolute -bottom-1 -right-1 flex size-7 items-center justify-center rounded-full border-[3px] border-white bg-emerald-500 text-white">
                            <Icon name="check" size={13} />
                        </span>
                    </div>

                    <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-primary-200 bg-primary-soft px-3 py-1.5 text-[10px] font-semibold tracking-[0.14em] text-primary-700">
                        <span className="size-1.5 rounded-full bg-emerald-500" />
                        AKSES BERHASIL
                    </span>

                    <h2
                        id="dashboard-welcome-title"
                        className="mt-4 text-2xl font-bold tracking-tight text-neutral-950 sm:text-[28px]"
                    >
                        Selamat datang, {displayName}!
                    </h2>
                    <p
                        id="dashboard-welcome-description"
                        className="mx-auto mt-2 max-w-sm text-sm leading-6 text-neutral-500"
                    >
                        Senang melihat Anda kembali di FAMS. Akun Anda siap
                        digunakan untuk melanjutkan aktivitas.
                    </p>

                    <div className="mt-6 flex items-center gap-3 rounded-2xl border border-neutral-100 bg-surface-warm/70 p-3 text-left">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-primary-600 shadow-sm">
                            <Icon name="user-round" size={19} />
                        </span>
                        <span className="min-w-0 flex-1">
                            <span className="block text-[10px] font-medium uppercase tracking-wide text-neutral-400">
                                Masuk sebagai
                            </span>
                            <span className="mt-0.5 block truncate text-sm font-semibold text-neutral-800">
                                {roleLabel}
                            </span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
                            <span className="size-1.5 rounded-full bg-emerald-500" />
                            Aktif
                        </span>
                    </div>
                </div>

                <div className="relative border-t border-neutral-100 bg-neutral-50/80 px-6 py-4 sm:px-8">
                    <div className="flex items-center justify-between gap-3 text-xs">
                        <span className="inline-flex items-center gap-2 text-neutral-500">
                            <Icon name="clock" size={15} />
                            Popup tertutup otomatis dalam
                        </span>
                        <span
                            role="status"
                            aria-live="polite"
                            className="rounded-full bg-white px-2.5 py-1 font-semibold text-neutral-700 shadow-sm"
                        >
                            {countdown} detik
                        </span>
                    </div>
                    <div
                        aria-hidden="true"
                        className="mt-3 h-1.5 overflow-hidden rounded-full bg-neutral-200"
                    >
                        <div
                            className="h-full rounded-full bg-gradient-to-r from-primary-500 to-emerald-500 transition-[width] duration-1000 ease-linear"
                            style={{
                                width: `${(countdown / WELCOME_DURATION_SECONDS) * 100}%`,
                            }}
                        />
                    </div>
                </div>
            </section>
        </div>
    );
}
