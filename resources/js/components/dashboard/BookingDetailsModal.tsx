import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from '../Icon';
import ModalImageGallery from '../ModalImageGallery';

export type BookingDetailAsset = {
    id?: string;
    name: string;
    type?: string;
    code?: string;
    quantity?: number;
    image?: string;
    location?: string;
    condition?: string;
    summary?: string;
    images?: string[];
    locationImages?: string[];
    details?: [string, string][];
};

export type BookingDetails = {
    id: string;
    code: string;
    asset: string;
    assetType: string;
    status: string;
    borrower: string;
    borrowerType: string;
    borrowerImage?: string;
    identity?: string;
    phone?: string;
    email?: string;
    faculty?: string;
    studyProgram?: string;
    position?: string;
    address?: string;
    organization?: string;
    responsiblePerson?: string;
    responsiblePhone?: string;
    purpose?: string;
    start: string;
    startTime?: string;
    end: string;
    endTime?: string;
    returnDate?: string;
    usageLocation?: string;
    activityName?: string;
    participantCount?: string;
    borrowingCategory?: string;
    hideBorrowerDetails?: boolean;
    assets: BookingDetailAsset[];
};

function formatDate(value: string) {
    const datePart = value.slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return 'Belum diatur';
    const date = new Date(`${datePart}T00:00:00`);
    if (Number.isNaN(date.getTime())) return 'Belum diatur';
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(date);
}

function statusStyle(status: string) {
    if (status === 'Disetujui' || status === 'Berlangsung') {
        return 'bg-emerald-50 text-emerald-800';
    }
    return 'bg-amber-50 text-amber-800';
}

function InfoGrid({ rows }: { rows: [string, string | undefined][] }) {
    const visibleRows = rows.filter(
        (row): row is [string, string] =>
            typeof row[1] === 'string' && row[1].trim().length > 0,
    );
    if (!visibleRows.length) return null;

    return (
        <dl className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
            {visibleRows.map(([label, value]) => (
                <div key={label} className="min-w-0">
                    <dt className="text-[11px] text-neutral-500">{label}</dt>
                    <dd className="mt-1 break-words text-sm font-medium text-neutral-900">
                        {value}
                    </dd>
                </div>
            ))}
        </dl>
    );
}

export default function BookingDetailsModal({
    booking,
    onClose,
}: {
    booking: BookingDetails | null;
    onClose: () => void;
}) {
    const [ready, setReady] = useState(false);

    useEffect(() => setReady(true), []);

    useEffect(() => {
        if (!booking || !ready) return;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [booking, onClose, ready]);

    if (!booking || !ready) return null;

    return createPortal(
        <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-neutral-950/65 p-3 backdrop-blur-sm sm:p-6"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <article
                role="dialog"
                aria-modal="true"
                aria-labelledby="booking-detail-title"
                className="max-h-[92vh] w-full max-w-7xl overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-2xl"
            >
                <header className="flex items-start justify-between gap-4 border-b border-orange-100 bg-[#FFFAF5] p-4 sm:p-6">
                    <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-orange-800">
                            Detail peminjaman
                        </p>
                        <h2
                            id="booking-detail-title"
                            className="mt-1 text-lg font-bold text-neutral-950 sm:text-xl"
                        >
                            {booking.asset}
                        </h2>
                        <p className="mt-1 text-xs text-neutral-500">
                            {booking.code} · {formatDate(booking.start)}
                        </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        <span
                            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyle(booking.status)}`}
                        >
                            {booking.status}
                        </span>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Tutup detail peminjaman"
                            className="flex size-9 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 transition hover:bg-neutral-100"
                        >
                            <Icon name="close" size={17} />
                        </button>
                    </div>
                </header>

                <div className="max-h-[calc(92vh-86px)] overflow-y-auto p-4 sm:p-6">
                    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
                    <section className="rounded-xl border border-neutral-200 p-4">
                        <div className="mb-4 flex items-center justify-between gap-3">
                            <h3 className="text-sm font-bold text-neutral-900">
                                Aset yang dipinjam
                            </h3>
                            <span className="text-xs text-neutral-500">
                                {booking.assets.length} aset
                            </span>
                        </div>
                        <div className="space-y-4">
                            {booking.assets.map((asset, index) => (
                                <article
                                    key={asset.id ?? `${asset.name}-${index}`}
                                    className="rounded-xl border border-orange-100 bg-[#FFFCF8] p-3 sm:p-4"
                                >
                                    <div className="flex items-start gap-3">
                                        {asset.image ? (
                                            <img
                                                src={asset.image}
                                                alt={`Foto ${asset.name}`}
                                                className="size-16 shrink-0 rounded-lg bg-neutral-100 object-cover sm:size-20"
                                            />
                                        ) : (
                                            <span className="flex size-16 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-700 sm:size-20">
                                                <Icon name="image" size={23} />
                                            </span>
                                        )}
                                        <div className="min-w-0 flex-1">
                                            <p className="text-[10px] font-semibold uppercase tracking-wide text-orange-800">
                                                {asset.type || booking.assetType}
                                            </p>
                                            <h4 className="mt-1 break-words font-bold text-neutral-900">
                                                {asset.name}
                                            </h4>
                                            <p className="mt-1 text-xs text-neutral-500">
                                                {asset.code
                                                    ? `${asset.code} · `
                                                    : ''}
                                                {asset.quantity ?? 1} unit
                                            </p>
                                            <p className="mt-2 text-xs text-neutral-600">
                                                Lokasi aset:{' '}
                                                {asset.location || 'Belum diatur'}
                                                {asset.condition
                                                    ? ` · Kondisi ${asset.condition}`
                                                    : ''}
                                            </p>
                                        </div>
                                    </div>
                                    {asset.summary && (
                                        <p className="mt-3 border-t border-orange-100 pt-3 text-sm leading-6 text-neutral-600">
                                            {asset.summary}
                                        </p>
                                    )}
                                    {asset.details && asset.details.length > 0 && (
                                        <dl className="mt-3 grid gap-x-4 gap-y-3 border-t border-orange-100 pt-3 sm:grid-cols-2">
                                            {asset.details.map(([label, value]) => (
                                                <div
                                                    key={label}
                                                    className="min-w-0"
                                                >
                                                    <dt className="text-[11px] text-neutral-500">
                                                        {label}
                                                    </dt>
                                                    <dd className="mt-1 break-words text-xs font-medium text-neutral-800">
                                                        {value}
                                                    </dd>
                                                </div>
                                            ))}
                                        </dl>
                                    )}
                                    {((asset.images?.length ?? 0) > 0 ||
                                        (asset.locationImages?.length ?? 0) >
                                            0) && (
                                        <div className="mt-4 grid gap-4 border-t border-orange-100 pt-3 sm:grid-cols-2">
                                            {[
                                                {
                                                    label: 'Foto barang / ruangan',
                                                    images: asset.images ?? [],
                                                },
                                                {
                                                    label: 'Foto lokasi',
                                                    images:
                                                        asset.locationImages ??
                                                        [],
                                                },
                                            ]
                                                .filter(
                                                    (group) =>
                                                        group.images.length > 0,
                                                )
                                                .map((group) => (
                                                    <ModalImageGallery
                                                        key={`${asset.id ?? asset.name}-${group.label}`}
                                                        images={group.images}
                                                        label={group.label}
                                                        altText={asset.name}
                                                    />
                                                ))}
                                        </div>
                                    )}
                                </article>
                            ))}
                        </div>
                    </section>

                    <div className="space-y-4">
                        <div className="rounded-xl border border-neutral-200 p-4">
                            <h3 className="mb-4 text-sm font-bold text-neutral-900">
                                Jadwal dan penggunaan
                            </h3>
                            <InfoGrid
                                rows={[
                                    ['Jenis aset', booking.assetType],
                                    ['Kategori peminjaman', booking.borrowingCategory],
                                    [
                                        'Tanggal dan jam mulai',
                                        `${formatDate(booking.start)} · ${booking.startTime || '--:--'}`,
                                    ],
                                    [
                                        'Tanggal dan jam selesai',
                                        `${formatDate(booking.end)} · ${booking.endTime || '--:--'}`,
                                    ],
                                    [
                                        'Batas pengembalian',
                                        formatDate(
                                            booking.returnDate || booking.end,
                                        ),
                                    ],
                                    ['Lokasi penggunaan', booking.usageLocation],
                                    ['Nama kegiatan', booking.activityName],
                                    ['Jumlah peserta', booking.participantCount],
                                ]}
                            />
                            {booking.purpose && (
                                <div className="mt-4 border-t border-neutral-100 pt-4">
                                    <p className="text-[11px] text-neutral-500">
                                        Tujuan peminjaman
                                    </p>
                                    <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-neutral-800">
                                        {booking.purpose}
                                    </p>
                                </div>
                            )}
                        </div>

                        {booking.hideBorrowerDetails ? (
                            <p className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-sm leading-6 text-neutral-600">
                                Identitas peminjam hanya dapat dilihat oleh
                                pengelola pada dashboard.
                            </p>
                        ) : (
                            <div className="rounded-xl border border-neutral-200 p-4">
                            <div className="mb-4 flex items-center gap-3">
                                {booking.borrowerImage ? (
                                    <img
                                        src={booking.borrowerImage}
                                        alt={`Foto ${booking.borrower}`}
                                        className="size-12 rounded-full object-cover"
                                    />
                                ) : (
                                    <span className="flex size-12 items-center justify-center rounded-full bg-orange-50 text-sm font-bold text-orange-800">
                                        {booking.borrower
                                            .split(/\s+/)
                                            .slice(0, 2)
                                            .map((part) => part[0])
                                            .join('')
                                            .toUpperCase()}
                                    </span>
                                )}
                                <div>
                                    <h3 className="text-sm font-bold text-neutral-900">
                                        {booking.borrower}
                                    </h3>
                                    <p className="mt-1 text-xs text-neutral-500">
                                        {booking.borrowerType}
                                    </p>
                                </div>
                            </div>
                            <InfoGrid
                                rows={[
                                    ['NIM / NIP / NIK', booking.identity],
                                    ['Nomor telepon', booking.phone],
                                    ['Email', booking.email],
                                    ['Fakultas / instansi', booking.faculty],
                                    ['Program studi', booking.studyProgram],
                                    ['Jabatan', booking.position],
                                    ['Organisasi', booking.organization],
                                    ['Penanggung jawab', booking.responsiblePerson],
                                    [
                                        'Telepon penanggung jawab',
                                        booking.responsiblePhone,
                                    ],
                                    ['Alamat', booking.address],
                                ]}
                            />
                            </div>
                        )}
                    </div>
                    </div>
                </div>
            </article>
        </div>,
        document.body,
    );
}
