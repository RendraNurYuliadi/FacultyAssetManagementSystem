import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { router } from '@/lib/next-compat';
import Icon from '../Icon';
import FallbackImage from '../FallbackImage';

type LogoutUser = {
    name: string;
    role: string;
    avatar?: string;
};

type LogoutActionProps = {
    user: LogoutUser | null;
    redirectTo?: '/' | '/login' | '/splash-login';
    children: (requestLogout: () => void) => ReactNode;
};

export default function LogoutAction({
    user,
    redirectTo = '/splash-login',
    children,
}: LogoutActionProps) {
    const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState('');
    const roleLabel =
        user?.role === 'peminjam'
            ? 'Peminjam'
            : user?.role === 'pengelola'
              ? 'Pengelola'
              : 'Administrator';

    useEffect(() => {
        if (!logoutConfirmOpen) return;

        const previousOverflow = document.body.style.overflow;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && !loggingOut) {
                setLogoutConfirmOpen(false);
            }
        };

        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [logoutConfirmOpen, loggingOut]);

    function requestLogout() {
        if (!user) return;
        setLogoutError('');
        setLogoutConfirmOpen(true);
    }

    async function confirmLogout() {
        setLoggingOut(true);
        setLogoutError('');

        try {
            await router.post(
                `/logout?redirectTo=${encodeURIComponent(redirectTo)}`,
            );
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
        <>
            {children(requestLogout)}

            {logoutConfirmOpen &&
                user &&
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
                                <div className="mx-auto flex size-[96px] items-center justify-center overflow-hidden rounded-full border-4 border-white bg-primary-50 shadow-[0_0_0_1px_rgba(234,88,12,0.22)]">
                                    <FallbackImage
                                        src={user.avatar}
                                        fallback="profile"
                                        alt={user.name}
                                        className="h-full w-full object-cover"
                                    />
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
                                            {user.name}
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

                            <div className="relative flex flex-col-reverse gap-2 border-t border-orange-100 bg-white px-6 py-4 sm:flex-row sm:justify-end sm:px-8">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setLogoutConfirmOpen(false)
                                    }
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
                                    {loggingOut
                                        ? 'Sedang keluar...'
                                        : 'Ya, keluar'}
                                </button>
                            </div>
                        </section>
                    </div>,
                    document.body,
                )}
        </>
    );
}
