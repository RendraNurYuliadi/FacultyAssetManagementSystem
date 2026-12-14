'use client';

import { useEffect, useState } from 'react';
import { usePage } from '@/lib/next-compat';
import Icon from '../Icon';
import FallbackImage from '../FallbackImage';

const WELCOME_DURATION_SECONDS = 7;

type PopupUser = {
    id: string;
    name: string;
    role: string;
    avatar?: string;
};

type Props = {
    userOverride?: PopupUser | null;
    variant?: 'welcome' | 'password-reset';
    redirectTo?: string;
};

export default function DashboardWelcomePopup({
    userOverride,
    variant = 'welcome',
    redirectTo,
}: Props) {
    const { auth } = usePage<{
        auth: {
            user: {
                id: string;
                name: string;
                role: string;
                avatar?: string;
            } | null;
        };
    }>().props;
    const user = userOverride ?? auth.user;
    const [open, setOpen] = useState(false);
    const [countdown, setCountdown] = useState(WELCOME_DURATION_SECONDS);

    useEffect(() => {
        if (!user) return;
        if (userOverride) {
            setCountdown(WELCOME_DURATION_SECONDS);
            setOpen(true);
            return;
        }

        const url = new URL(window.location.href);
        if (url.searchParams.get('welcome') !== '1') return;

        url.searchParams.delete('welcome');
        window.history.replaceState(
            window.history.state,
            '',
            `${url.pathname}${url.search}${url.hash}`,
        );
        setOpen(true);
    }, [user?.id, userOverride]);

    useEffect(() => {
        if (!open) return;

        const timeout = window.setTimeout(() => {
            if (countdown === 1) {
                setOpen(false);
                if (redirectTo) window.location.assign(redirectTo);
            } else {
                setCountdown((remaining) => remaining - 1);
            }
        }, 1000);

        return () => window.clearTimeout(timeout);
    }, [countdown, open, redirectTo]);

    useEffect(() => {
        if (!open) return;

        const previousOverflow = document.body.style.overflow;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false);
                if (redirectTo) window.location.assign(redirectTo);
            }
        };

        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [open, redirectTo]);

    if (!open || !user) return null;

    const displayName = user.name.trim() || 'Pengguna';
    const roleLabel =
        user.role === 'admin'
            ? 'Administrator'
            : user.role === 'pengelola'
              ? 'Pengelola'
              : 'Peminjam';
    const closePopup = () => {
        setOpen(false);
        if (redirectTo) window.location.assign(redirectTo);
    };
    const title =
        variant === 'password-reset'
            ? `Kata sandi berhasil diperbarui, ${displayName}!`
            : `Selamat datang, ${displayName}!`;
    const description =
        variant === 'password-reset'
            ? 'Kata sandi akun Anda sudah diperbarui. Silakan masuk kembali menggunakan kata sandi baru.'
            : 'Senang melihat Anda kembali di FAMS. Akun Anda siap digunakan untuk melanjutkan aktivitas.';

    return (
        <div
            className="fixed inset-0 z-[150] flex items-center justify-center bg-neutral-950/50 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) closePopup();
            }}
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="dashboard-welcome-title"
                aria-describedby="dashboard-welcome-description"
                className="relative w-full max-w-md overflow-hidden rounded-2xl border border-primary-200 bg-white shadow-[0_24px_70px_rgba(23,23,23,0.18)]"
            >
                <button
                    type="button"
                    onClick={closePopup}
                    aria-label="Tutup popup selamat datang"
                    className="absolute right-4 top-4 z-10 flex size-9 items-center justify-center rounded-xl border border-neutral-200 bg-white/90 text-neutral-500 transition hover:border-neutral-300 hover:bg-neutral-100 hover:text-neutral-900"
                >
                    <Icon name="close" size={17} />
                </button>

                <div className="relative px-6 pb-6 pt-10 text-center sm:px-8 sm:pb-7">
                    <div className="relative mx-auto flex size-[96px] items-center justify-center overflow-hidden rounded-full border-4 border-white bg-primary-50 shadow-[0_0_0_1px_rgba(234,88,12,0.22)]">
                        <FallbackImage
                            src={user.avatar}
                            fallback="profile"
                            alt={displayName}
                            className="h-full w-full object-cover"
                        />
                    </div>

                    <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-primary-200 bg-primary-50 px-3 py-1.5 text-[10px] font-semibold tracking-[0.14em] text-primary-700">
                        <span className="size-1.5 rounded-full bg-emerald-500" />
                        {variant === 'password-reset'
                            ? 'KATA SANDI DIPERBARUI'
                            : 'AKSES BERHASIL'}
                    </span>

                    <h2
                        id="dashboard-welcome-title"
                        className="mt-4 text-2xl font-bold tracking-tight text-neutral-950 sm:text-[28px]"
                    >
                        {title}
                    </h2>
                    <p
                        id="dashboard-welcome-description"
                        className="mx-auto mt-2 max-w-sm text-sm leading-6 text-neutral-500"
                    >
                        {description}
                    </p>

                    <div className="mt-6 flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-left">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary-200 bg-white text-primary-600">
                            <Icon name="user-round" size={19} />
                        </span>
                        <span className="min-w-0 flex-1">
                            <span className="block text-[10px] font-medium uppercase tracking-wide text-neutral-400">
                                {variant === 'password-reset'
                                    ? 'Profil akun'
                                    : 'Masuk sebagai'}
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

                <div className="relative border-t border-neutral-200 bg-white px-6 py-4 sm:px-8">
                    <div className="flex items-center justify-between gap-3 text-xs">
                        <span className="inline-flex items-center gap-2 text-neutral-500">
                            <Icon name="clock" size={15} />
                            Popup tertutup otomatis dalam
                        </span>
                        <span
                            role="status"
                            aria-live="polite"
                            className="rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1 font-semibold text-neutral-700"
                        >
                            {countdown} detik
                        </span>
                    </div>
                    <div
                        aria-hidden="true"
                        className="mt-3 h-1.5 overflow-hidden rounded-full bg-primary-100"
                    >
                        <div
                            className="h-full rounded-full bg-primary-500 transition-[width] duration-1000 ease-linear"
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
