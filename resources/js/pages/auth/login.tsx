import { Head, Link, useForm } from '@/lib/next-compat';
import AuthInput from '../../components/auth/AuthInput';
import PasswordInput from '../../components/auth/PasswordInput';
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
                        {/* Brand */}
                        <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-500 text-lg font-bold text-white shadow-sm">
                                F
                            </div>

                            <div>
                                <span className="block text-xl font-semibold tracking-tight text-text-primary">
                                    FAMS
                                    <span className="text-primary-500">.</span>
                                </span>

                                <span className="block text-[9px] font-medium tracking-[0.16em] text-gray-500">
                                    FACULTY ASSET MANAGEMENT SYSTEM
                                </span>
                            </div>
                        </div>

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

                        {/* Footer */}
                        <div className="auth-form-mobile-footer mt-5 flex flex-col items-center gap-2">
                            <div className="flex items-center gap-2 text-[10px] text-gray-400">
                                <Icon name="shield" size={13} />
                                <span>Secure Access</span>
                                <span className="text-orange-200">•</span>
                                <span>FAMS</span>
                            </div>

                            <p className="text-center text-[10px] text-gray-400">
                                © {new Date().getFullYear()} Faculty Asset
                                Management System
                            </p>
                        </div>
                        </div>

                        <div className="auth-form-actions px-4 py-3 sm:px-12 sm:py-4 lg:px-14">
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
                    </div>

                    {/* RIGHT: Visual Panel */}
                    <AuthVisualPanel />
                </section>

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
