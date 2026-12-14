import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from '../Icon';

const statusDefinitions = [
    {
        status: 'Tersedia',
        definition:
            'Aset siap digunakan dan dapat diajukan untuk peminjaman.',
    },
    {
        status: 'Pengajuan Peminjaman',
        definition:
            'Aset sedang dalam proses pengajuan dan menunggu persetujuan atau serah terima.',
    },
    {
        status: 'Dipinjam',
        definition: 'Aset sudah diserahkan kepada peminjam.',
    },
    {
        status: 'Pengajuan Pengembalian',
        definition:
            'Pengembalian aset sudah diajukan dan menunggu pemeriksaan pengelola.',
    },
    {
        status: 'Pengajuan Pemeliharaan',
        definition:
            'Aset telah diajukan untuk pemeliharaan dan menunggu tindak lanjut.',
    },
    {
        status: 'Dalam Pemeliharaan',
        definition: 'Aset sedang menjalani pemeriksaan atau perbaikan.',
    },
    {
        status: 'Tidak Aktif',
        definition:
            'Aset tidak tersedia untuk digunakan atau dipinjam.',
    },
];

export default function AssetStatusHelp({
    compact = false,
}: {
    compact?: boolean;
}) {
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        if (!isOpen) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') setIsOpen(false);
        }

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen]);

    return (
        <>
            <button
                type="button"
                aria-label="Informasi status ketersediaan aset"
                title="Informasi status ketersediaan aset"
                onClick={() => setIsOpen(true)}
                className={`inline-flex shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-600 transition hover:border-neutral-400 hover:bg-neutral-50 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-500 ${
                    compact ? 'h-10 w-10 md:h-12 md:w-12' : 'h-12 w-12'
                }`}
            >
                <Icon name="help-circle" size={18} />
            </button>

            {isOpen &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
                        <button
                            type="button"
                            aria-label="Tutup modal informasi status"
                            onClick={() => setIsOpen(false)}
                            className="absolute inset-0 size-full cursor-default"
                        />
                        <section
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="asset-status-help-title"
                            className="mobile-popup-dialog relative flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white p-5 shadow-2xl sm:p-7"
                        >
                            <div className="flex shrink-0 items-start justify-between gap-4">
                                <div>
                                    <h2
                                        id="asset-status-help-title"
                                        className="text-lg font-bold text-neutral-900"
                                    >
                                        Informasi Status Ketersediaan Aset
                                    </h2>
                                    <p className="mt-1 text-sm text-neutral-500">
                                        Supaya tidak ambigu, berikut definisi
                                        yang bisa digunakan:
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    aria-label="Tutup informasi status"
                                    onClick={() => setIsOpen(false)}
                                    className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-primary-400 bg-primary-500 text-white transition hover:border-primary-500 hover:bg-primary-600"
                                >
                                    <Icon name="x" size={18} />
                                </button>
                            </div>
                            <dl className="mt-5 min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain">
                                {statusDefinitions.map(({ status, definition }) => (
                                    <div
                                        key={status}
                                        className="rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3"
                                    >
                                        <dt className="text-sm font-semibold text-neutral-900">
                                            {status}
                                        </dt>
                                        <dd className="mt-1 text-sm leading-6 text-neutral-600">
                                            {definition}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        </section>
                    </div>,
                    document.body,
                )}
        </>
    );
}
