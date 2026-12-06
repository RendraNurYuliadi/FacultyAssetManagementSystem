import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { router, usePage } from '@/lib/next-compat';
import Icon from '../Icon';
import FallbackImage from '../FallbackImage';

export default function UserDropdown() {
    const [open, setOpen] = useState(false);
    const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState('');
    const { auth } = usePage<{
        auth: {
            user: {
                name: string;
                email: string;
                role: string;
                avatar?: string;
            } | null;
        };
    }>().props;
    const user = auth.user;
    const [account, setAccount] = useState(user);

    const name = account?.name ?? 'Admin FAMS';
    const email = account?.email ?? 'admin@fams.ac.id';
    const role = account?.role ?? 'admin';
    const roleLabel =
        role === 'peminjam'
            ? 'Peminjam'
            : role === 'pengelola'
              ? 'Pengelola'
              : 'Administrator';


    useEffect(() => {
        setAccount(user);
    }, [user]);

    useEffect(() => {
        const handleProfileUpdate = (event: Event) => {
            const detail = (
                event as CustomEvent<{
                    name?: string;
                    email?: string;
                    role?: string;
                    avatar?: string;
                }>
            ).detail;
            if (!detail) return;
            setAccount((current) =>
                current
                    ? {
                          ...current,
                          name: detail.name ?? current.name,
                          email: detail.email ?? current.email,
                          role: detail.role ?? current.role,
                          avatar: detail.avatar,
                      }
                    : current,
            );
        };
        window.addEventListener('fams:profile-updated', handleProfileUpdate);
        return () =>
            window.removeEventListener(
                'fams:profile-updated',
                handleProfileUpdate,
            );
    }, []);

    useEffect(() => {
        if (!open && !logoutConfirmOpen) return;

        const previousOverflow = document.body.style.overflow;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false);
                setLogoutConfirmOpen(false);
            }
        };

        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [open, logoutConfirmOpen]);

    function requestLogout() {
        setOpen(false);
        setLogoutError('');
        setLogoutConfirmOpen(true);
    }

    async function confirmLogout() {
        setLoggingOut(true);
        setLogoutError('');

        try {
            await router.post('/logout');
        } catch (error: unknown) {
            setLogoutError(
                error instanceof Error
                    ? error.message
                    : 'Gagal keluar dari akun. Silakan coba lagi.',
            );
        } finally {
            setLoggingOut(false);
        }
    }

    return (
        <div className="relative">
            <button
                type="button"
                onClick={() => setOpen(!open)}
                className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-white/5 p-1 text-white transition hover:bg-white/10 sm:h-auto sm:w-auto sm:justify-start sm:gap-2 sm:p-1.5"
                aria-expanded={open}
                aria-haspopup="dialog"
                aria-label="Menu pengguna"
            >
                <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-primary-500 text-xs font-semibold text-white sm:h-9 sm:w-9">
                    <FallbackImage
                        src={account?.avatar}
                        fallback="profile"
                        alt={name}
                        className="h-full w-full object-cover"
                    />
                </div>

                <div className="hidden text-left sm:block">
                    <p className="max-w-[120px] truncate text-xs font-semibold text-white">
                        {name}
                    </p>
                    <p className="text-[10px] text-white/60">{roleLabel}</p>
                </div>

                <Icon
                    name="arrow-right"
                    size={13}
                    className="hidden rotate-90 text-white/60 sm:block"
                />
            </button>

            {open &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[100] flex items-start justify-end bg-neutral-950/45 p-3 pt-[72px] backdrop-blur-sm sm:p-6 sm:pt-[88px]"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setOpen(false);
                            }
                        }}
                    >
                        <section
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="account-modal-title"
                            className="w-full max-w-md overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl"
                        >
                            <div className="flex items-start justify-between gap-3 border-b border-neutral-100 p-5">
                                <div className="min-w-0">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-500 text-sm font-semibold text-white">
                                            <FallbackImage
                                                src={account?.avatar}
                                                fallback="profile"
                                                alt={name}
                                                className="h-full w-full object-cover"
                                            />
                                        </div>
                                        <div className="min-w-0">
                                            <h2
                                                id="account-modal-title"
                                                className="truncate text-sm font-semibold text-neutral-900"
                                            >
                                                {name}
                                            </h2>
                                            <p className="truncate text-xs text-neutral-400">
                                                {email}
                                            </p>
                                        </div>
                                    </div>
                                    <span className="mt-3 inline-flex rounded-full bg-neutral-100 px-2.5 py-1 text-[10px] font-medium text-neutral-600">
                                        {roleLabel}
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    aria-label="Tutup profil akun"
                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-950"
                                >
                                    <Icon name="close" size={18} />
                                </button>
                            </div>

                            <div className="border-b border-neutral-100 p-2">
                                <a
                                    href="/dashboard/pengaturan/profil"
                                    onClick={() => setOpen(false)}
                                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs text-neutral-600 transition hover:bg-neutral-50 hover:text-neutral-950"
                                >
                                    <Icon name="users" size={16} />
                                    Profil Saya
                                </a>
                                {role !== 'peminjam' && (
                                    <a
                                        href="/dashboard/pengaturan"
                                        onClick={() => setOpen(false)}
                                        className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs text-neutral-600 transition hover:bg-neutral-50 hover:text-neutral-950"
                                    >
                                        <Icon name="shield" size={16} />
                                        Pengaturan
                                    </a>
                                )}
                            </div>

                            <div className="p-2">
                                <button
                                    type="button"
                                    onClick={requestLogout}
                                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950"
                                >
                                    <Icon name="arrow-right" size={16} />
                                    Keluar dari akun
                                </button>
                            </div>
                        </section>
                    </div>,
                    document.body,
                )}

            {logoutConfirmOpen &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[150] flex items-center justify-center bg-neutral-950/50 p-4 backdrop-blur-sm"
                        onMouseDown={(event) => {
                            if (
                                event.target === event.currentTarget &&
                                !loggingOut
                            ) {
                                setLogoutConfirmOpen(false);
                            }
                        }}
                    >
                        <section
                            role="alertdialog"
                            aria-modal="true"
                            aria-labelledby="logout-confirm-title"
                            aria-describedby="logout-confirm-description"
                            className="relative w-full max-w-md overflow-hidden rounded-[28px] border border-orange-100 bg-white shadow-[0_30px_90px_rgba(15,23,42,0.24)]"
                        >
                            <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-primary-400 via-primary-500 to-emerald-400" />
                            <div className="pointer-events-none absolute -right-16 -top-20 size-48 rounded-full bg-primary-100/70 blur-3xl" />
                            <div className="pointer-events-none absolute -bottom-24 -left-20 size-48 rounded-full bg-emerald-100/70 blur-3xl" />

                            <button
                                type="button"
                                onClick={() => setLogoutConfirmOpen(false)}
                                disabled={loggingOut}
                                aria-label="Tutup konfirmasi logout"
                                className="absolute right-4 top-4 z-10 flex size-9 items-center justify-center rounded-xl border border-neutral-200 bg-white/90 text-neutral-500 transition hover:border-neutral-300 hover:bg-neutral-100 hover:text-neutral-900 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Icon name="close" size={17} />
                            </button>

                            <div className="relative px-6 pb-6 pt-9 text-center sm:px-8 sm:pb-7">
                                <div className="mx-auto flex size-[76px] items-center justify-center rounded-[24px] bg-gradient-to-br from-primary-500 to-orange-400 text-white shadow-lg shadow-primary-500/25">
                                    <Icon name="arrow-right" size={32} />
                                </div>

                                <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-primary-200 bg-primary-soft px-3 py-1.5 text-[10px] font-semibold tracking-[0.14em] text-primary-700">
                                    <span className="size-1.5 rounded-full bg-primary-500" />
                                    KONFIRMASI KELUAR
                                </span>

                                <h2
                                    id="logout-confirm-title"
                                    className="mt-4 text-2xl font-bold tracking-tight text-neutral-950 sm:text-[28px]"
                                >
                                    Yakin ingin keluar?
                                </h2>
                                <p
                                    id="logout-confirm-description"
                                    className="mx-auto mt-2 max-w-sm text-sm leading-6 text-neutral-500"
                                >
                                    Anda akan keluar dari akun FAMS. Anda perlu
                                    masuk kembali untuk melanjutkan aktivitas.
                                </p>

                                <div className="mt-6 flex items-center gap-3 rounded-2xl border border-neutral-100 bg-surface-warm/70 p-3 text-left">
                                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-primary-600 shadow-sm">
                                        <Icon name="user-round" size={19} />
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block text-[10px] font-medium uppercase tracking-wide text-neutral-400">
                                            Akun yang akan keluar
                                        </span>
                                        <span className="mt-0.5 block truncate text-sm font-semibold text-neutral-800">
                                            {name}
                                        </span>
                                    </span>
                                    <span className="rounded-full bg-primary-soft px-2.5 py-1 text-[10px] font-semibold text-primary-700">
                                        {roleLabel}
                                    </span>
                                </div>

                                {logoutError && (
                                    <p
                                        role="alert"
                                        className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-left text-xs text-red-700"
                                    >
                                        {logoutError}
                                    </p>
                                )}
                            </div>

                            <div className="relative flex flex-col-reverse gap-2 border-t border-neutral-100 bg-neutral-50/80 px-6 py-4 sm:flex-row sm:justify-end sm:px-8">
                                <button
                                    type="button"
                                    onClick={() => setLogoutConfirmOpen(false)}
                                    disabled={loggingOut}
                                    className="inline-flex items-center justify-center rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    Batal
                                </button>
                                <button
                                    type="button"
                                    onClick={() => void confirmLogout()}
                                    disabled={loggingOut}
                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    <Icon name="arrow-right" size={15} />
                                    {loggingOut ? 'Sedang keluar...' : 'Ya, keluar'}
                                </button>
                            </div>
                        </section>
                    </div>,
                    document.body,
                )}
        </div>
    );
}
