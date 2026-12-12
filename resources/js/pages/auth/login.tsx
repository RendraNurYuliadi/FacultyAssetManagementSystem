import { Head, Link, useForm } from '@/lib/next-compat';
import AuthInput from '../../components/auth/AuthInput';
import PasswordInput from '../../components/auth/PasswordInput';
import AuthBrand from '../../components/auth/AuthBrand';
import AuthFooter from '../../components/auth/AuthFooter';
import Icon from '../../components/Icon';
import AuthVisualPanel from '../../components/auth/AuthVisualPanel';

type Props = {
    status?: string;
};

function initialNextUrl() {
    if (typeof window === 'undefined') return '/dashboard';

    return new URLSearchParams(window.location.search).get('next_url') ===
        '/dashboard/peminjaman?openForm=1'
        ? '/dashboard/peminjaman?openForm=1'
        : '/dashboard';
}

export default function Login({ status }: Props) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
        next_url: initialNextUrl(),
    });

    function submit(e: React.FormEvent) {
        e.preventDefault();

        post('/login', {
            onFinish: () => reset('password'),
        });
    }

    return (
        <>
            <Head title="Masuk — FAMS" />

            <main className="auth-page-shell auth-page-enter relative bg-surface-warm font-sans text-text-primary">
                {/* Background */}
                <div className="pointer-events-none absolute inset-0 overflow-hidden">
                    <div className="absolute top-10 -left-32 h-[420px] w-[420px] rounded-full bg-orange-200/40 blur-[110px]" />
                    <div className="absolute right-0 -bottom-32 h-[460px] w-[460px] rounded-full bg-orange-100/70 blur-[120px]" />

                    <div
                        className="absolute inset-0 opacity-40"
                        style={{
                            backgroundImage:
                                'radial-gradient(#FDBA74 0.8px, transparent 0.8px)',
                            backgroundSize: '24px 24px',
                        }}
                    />
                </div>

                {/* Main Container */}
                <section className="auth-form-card auth-form-card-login relative z-10 animate-[fadeIn_0.6s_ease-out] overflow-hidden rounded-[28px] border border-orange-200/80 bg-white shadow-[0_20px_70px_rgba(23,23,23,0.09)]">
                    {/* LEFT: Login Form */}
                    <div className="auth-form-panel flex flex-col">
                        <div className="auth-form-header px-4 pt-4 sm:px-12 sm:pt-8 lg:px-14 lg:pt-12">
                        <AuthBrand />

                        {/* Heading */}
                        <div className="mt-5 mb-0">
                            <span className="inline-flex rounded-full border border-primary-200 bg-primary-soft px-3 py-1.5 text-[9px] font-semibold tracking-[0.18em] text-primary-600">
                                FACULTY ACCESS
                            </span>

                            <h1 className="mt-3 text-2xl font-semibold tracking-tight text-text-primary sm:text-[32px]">
                                Selamat datang kembali
                            </h1>

                            <p className="mt-2 max-w-[350px] text-[13px] leading-6 text-gray-500">
                                Masuk ke akun Anda untuk melanjutkan pengelolaan
                                dan peminjaman aset fakultas.
                            </p>
                        </div>
                        </div>

                        <div className="auth-form-inputs px-4 py-3 sm:px-12 sm:py-4 lg:px-14">
                        {/* Status */}
                        {status && (
                            <div
                                role="status"
                                className="mb-5 rounded-xl border border-primary-200 bg-primary-soft p-4 text-xs leading-5 text-primary-800"
                            >
                                {status}
                            </div>
                        )}

                        {/* Login Form */}
                        <form
                            id="login-form"
                            onSubmit={submit}
                            className="space-y-4 sm:space-y-5"
                        >
                            <AuthInput
                                label="EMAIL"
                                name="email"
                                type="email"
                                placeholder="nama@email.com"
                                autoComplete="username"
                                value={data.email}
                                onChange={(e) =>
                                    setData('email', e.target.value)
                                }
                                error={errors.email}
                                required
                            />

                            <PasswordInput
                                label="PASSWORD"
                                name="password"
                                placeholder="Masukkan password"
                                autoComplete="current-password"
                                value={data.password}
                                onChange={(e) =>
                                    setData('password', e.target.value)
                                }
                                error={errors.password}
                                required
                            />

                            {/* Remember & Forgot */}
                            <div className="flex items-center justify-between gap-3 pt-1">
                                <label className="flex cursor-pointer items-center gap-2 text-xs text-gray-500 transition hover:text-text-primary">
                                    <input
                                        type="checkbox"
                                        checked={data.remember}
                                        onChange={(e) =>
                                            setData(
                                                'remember',
                                                e.target.checked,
                                            )
                                        }
                                        className="h-4 w-4 cursor-pointer rounded border-primary-200 accent-primary-500"
                                    />
                                    Ingat saya
                                </label>

                                <Link
                                    href="/forgot-password"
                                    className="text-xs font-medium text-primary-600 transition hover:text-primary-700 hover:underline"
                                >
                                    Lupa password?
                                </Link>
                            </div>
                        </form>

                        <div className="auth-form-actions mt-4">
                            <button
                                type="submit"
                                form="login-form"
                                disabled={processing}
                                className="group flex h-[50px] w-full items-center justify-between rounded-input bg-primary-500 px-5 text-sm font-semibold text-white transition-all duration-300 hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <span>
                                    {processing ? 'Memproses...' : 'Masuk'}
                                </span>

                                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 transition-all duration-300 group-hover:translate-x-1 group-hover:bg-white/20">
                                    {processing ? (
                                        <Icon name="clock" size={16} />
                                    ) : (
                                        <Icon name="arrow-right" size={16} />
                                    )}
                                </span>
                            </button>
                        </div>

                        {/* Register */}
                        <div className="auth-form-login-register mt-6 border-t border-orange-100 pt-4">
                            <p className="text-center text-[13px] text-gray-500">
                                Belum memiliki akun?
                            </p>

                            <Link
                                href="/register"
                                className="group mx-auto mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-input border border-primary-200 bg-white text-sm font-semibold text-gray-800 transition-all duration-300 hover:border-primary-500 hover:bg-surface-warm hover:text-primary-600"
                            >
                                <span>Daftar sekarang</span>

                                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary-soft text-primary-600 transition-all duration-300 group-hover:translate-x-0.5 group-hover:bg-primary-100">
                                    <Icon name="arrow-up-right" size={14} />
                                </span>
                            </Link>
                        </div>

                        <AuthFooter />
                        </div>
                    </div>

                    {/* RIGHT: Visual Panel */}
                    <AuthVisualPanel />
                </section>

                {processing && (
                    <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-neutral-950/55 p-4 backdrop-blur-sm">
                        <section
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="login-loading-title"
                            aria-describedby="login-loading-description"
                            className="w-full max-w-sm animate-[fadeIn_0.25s_ease-out] rounded-3xl border border-orange-100 bg-white p-8 text-center shadow-[0_24px_80px_rgba(23,23,23,0.22)]"
                        >
                            <div className="relative mx-auto flex size-20 items-center justify-center">
                                <span className="absolute inset-0 animate-[spin_2.4s_linear_infinite] rounded-[1.7rem] border-2 border-dashed border-orange-300 motion-reduce:animate-none" />
                                <span className="absolute -top-1 -right-1 size-3 animate-pulse rounded-full bg-primary-500" />
                                <span className="flex size-14 items-center justify-center rounded-2xl bg-charcoal-900 text-primary-500 shadow-lg shadow-orange-900/15">
                                    <Icon name="box" size={30} />
                                </span>
                            </div>
                            <h2
                                id="login-loading-title"
                                className="mt-6 text-lg font-bold text-text-primary"
                            >
                                Memvalidasi akun
                            </h2>
                            <p
                                id="login-loading-description"
                                className="mt-2 text-sm leading-6 text-gray-500"
                            >
                                Sedang memeriksa email dan kata sandi Anda.
                                Mohon tunggu sebentar.
                            </p>
                            <div
                                role="status"
                                aria-label="Login sedang diproses"
                                className="mt-6 flex items-center justify-center gap-2"
                            >
                                <span className="size-2 animate-bounce rounded-full bg-primary-700 motion-reduce:animate-none" />
                                <span className="size-2 animate-bounce rounded-full bg-primary-500 [animation-delay:150ms] motion-reduce:animate-none" />
                                <span className="size-2 animate-bounce rounded-full bg-orange-300 [animation-delay:300ms] motion-reduce:animate-none" />
                            </div>
                        </section>
                    </div>
                )}

                {/* Animation */}
                <style>{`
                    @keyframes fadeIn {
                        from {
                            opacity: 0;
                            transform: translateY(14px);
                        }
                        to {
                            opacity: 1;
                            transform: translateY(0);
                        }
                    }

                    @media (prefers-reduced-motion: reduce) {
                        section {
                            animation: none !important;
                        }
                    }
                `}</style>
            </main>
        </>
    );
}
