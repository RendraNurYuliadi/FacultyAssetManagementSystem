import Icon from '../components/Icon';

const DEFAULT_DOWNLOAD_URL =
    'https://raw.githubusercontent.com/RendraNurYuliadi/FacultyAssetManagementSystemDesktopInstaler/refs/heads/main/FAMS%20Setup%201.0.1.exe';

function getDownloadUrl(): { url: string; invalid: boolean } {
    const configuredUrl =
        process.env.NEXT_PUBLIC_FAMS_DESKTOP_DOWNLOAD_URL?.trim() ||
        DEFAULT_DOWNLOAD_URL;

    try {
        const url = new URL(configuredUrl);
        if (url.protocol === 'https:') {
            return { url: url.href, invalid: false };
        }
    } catch {
        return { url: '', invalid: true };
    }

    return { url: '', invalid: true };
}

export default function DesktopDownloadSection() {
    const { url, invalid } = getDownloadUrl();

    return (
        <section
            id="aplikasi-desktop"
            className="landing-section relative overflow-hidden bg-surface-warm px-space-lg py-space-section sm:py-space-section-lg lg:px-space-2xl"
        >
            <div className="pointer-events-none absolute -top-32 -right-32 size-96 rounded-full bg-orange-200/50 blur-3xl" />

            <div className="relative mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
                <div className="relative mx-auto w-full max-w-2xl rounded-[2rem] border border-orange-100 bg-white p-3 shadow-[0_28px_70px_rgba(36,36,36,0.16)] sm:rounded-[2.5rem] sm:p-4">
                    <div className="relative">
                        <img
                            src="/images/fams-desktop-preview.png"
                            alt="Tampilan aplikasi FAMS Desktop pada Windows"
                            width={1366}
                            height={768}
                            className="block h-auto w-full rounded-[1.4rem] border border-gray-100 shadow-[0_14px_36px_rgba(36,36,36,0.2)] sm:rounded-[1.9rem]"
                        />
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-4">
                        {url ? (
                            <a
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary-500 px-6 py-3 text-body font-semibold text-white transition hover:bg-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                            >
                                <Icon name="arrow-down" size={18} />
                                Unduh Installer Windows
                            </a>
                        ) : (
                            <button
                                type="button"
                                disabled
                                className="inline-flex min-h-12 cursor-not-allowed items-center justify-center gap-2 rounded-full bg-primary-500/60 px-6 py-3 text-body font-semibold text-white"
                                aria-describedby="desktop-download-status"
                            >
                                <Icon name="arrow-down" size={18} />
                                Unduh Installer Windows
                            </button>
                        )}
                        <span className="text-caption text-gray-500">
                            Installer .EXE · Windows 64-bit
                        </span>
                    </div>

                    {!url && (
                        <p
                            id="desktop-download-status"
                            role="status"
                            className={`mt-3 text-caption ${invalid ? 'text-red-700' : 'text-gray-500'}`}
                        >
                            {invalid
                                ? 'Tautan unduhan belum valid. Gunakan URL HTTPS langsung.'
                                : 'Tautan unduhan akan tersedia segera.'}
                        </p>
                    )}
                </div>

                <div>
                    <span className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/80 px-4 py-2 text-micro font-semibold tracking-[0.18em] text-orange-700">
                        <Icon name="hard-drive" size={15} />
                        FAMS DESKTOP · WINDOWS
                    </span>

                    <h2 className="mt-6 max-w-2xl text-display-sm leading-tight font-semibold tracking-tight text-[#171717] sm:text-display-md lg:text-display-lg">
                        Akses FAMS lebih praktis dari komputer Anda.
                    </h2>

                    <p className="mt-5 max-w-xl text-body leading-8 text-gray-600">
                        Gunakan aplikasi desktop untuk membuka FAMS dalam
                        jendela khusus. Aplikasi tetap terhubung ke website
                        yang sama—tanpa server atau database tambahan di
                        komputer Anda.
                    </p>

                    <div className="mt-8 grid gap-3 sm:grid-cols-2">
                        <div className="flex items-center gap-3 rounded-xl border border-orange-100 bg-white/80 p-4">
                            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                                <Icon name="shield-check" size={19} />
                            </span>
                            <span className="text-caption font-medium leading-5 text-gray-700">
                                Sesi login tersimpan
                            </span>
                        </div>
                        <div className="flex items-center gap-3 rounded-xl border border-orange-100 bg-white/80 p-4">
                            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                                <Icon name="arrow-up-right" size={19} />
                            </span>
                            <span className="text-caption font-medium leading-5 text-gray-700">
                                Akses cepat dari desktop
                            </span>
                        </div>
                    </div>

                </div>
            </div>
        </section>
    );
}
