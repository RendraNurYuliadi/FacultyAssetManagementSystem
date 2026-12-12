import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from '../Icon';
import ModalImageGallery from '../ModalImageGallery';
import FallbackImage from '../FallbackImage';
import StatusBadge from './StatusBadge';
import BorrowingRoadmap from './BorrowingRoadmap';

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
    activityPosition?: string;
    participantCount?: string;
    borrowingCategory?: string;
    hideBorrowerDetails?: boolean;
    submittedAt?: string;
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

function InfoGrid({ rows }: { rows: [string, string | undefined][] }) {
    const visibleRows = rows.filter(
        (row): row is [string, string] =>
            typeof row[1] === 'string' && row[1].trim().length > 0,
    );
    if (!visibleRows.length) return null;

    return (
        <dl className="grid gap-x-4 gap-y-3 md:grid-cols-2">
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
    const [showAssetDetails, setShowAssetDetails] = useState(false);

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
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-neutral-950/65 p-3 backdrop-blur-sm md:p-6"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <article
                role="dialog"
                aria-modal="true"
                aria-labelledby="booking-detail-title"
                className="mobile-standard-detail-dialog max-h-[92vh] w-full max-w-7xl overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-2xl"
            >
                <header className="flex items-start justify-between gap-4 border-b border-orange-100 bg-[#FFFAF5] p-4 md:p-6">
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
                        <StatusBadge
                            status={booking.status}
                            className="rounded-full px-3 py-1.5"
                        >
                            {booking.status}
                        </StatusBadge>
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

                <div className="max-h-[calc(92vh-86px)] overflow-y-auto p-4 md:p-6">
                    <div className="grid gap-5 lg:grid-cols-[minmax(280px,0.42fr)_minmax(0,0.58fr)]">
                        <section className="space-y-4 rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                            {booking.assets.map((asset, index) => {
                                const sourceImages = asset.images ?? [];
                                const locationImages = asset.locationImages ?? [];
                                return (
                                    <article key={asset.id ?? `${asset.name}-${index}`}>
                                        <ModalImageGallery
                                            key={`${asset.id ?? asset.name}-asset`}
                                            images={sourceImages}
                                            label={`Foto ${asset.type?.toLowerCase() || 'aset'}`}
                                            altText={asset.name}
                                        />
                                        <div className="mt-3">
                                            <ModalImageGallery
                                                key={`${asset.id ?? asset.name}-location`}
                                                images={locationImages}
                                                label="Foto lokasi"
                                                altText={`Lokasi ${asset.location || asset.name}`}
                                            />
                                        </div>
                                    </article>
                                );
                            })}
                        </section>

                        <div className="space-y-4">
                            <section className="rounded-xl border border-neutral-200 p-4">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <p className="text-[10px] font-bold uppercase tracking-wide text-orange-700">
                                            {booking.assetType}
                                        </p>
                                        <h3 className="mt-1 text-lg font-bold text-neutral-900">
                                            {booking.asset}
                                        </h3>
                                        <p className="mt-1 text-xs text-neutral-500">
                                            {booking.code} · {booking.assets.length} aset
                                        </p>
                                    </div>
                                    <StatusBadge
                                        status={booking.status}
                                        className="rounded-full px-3 py-1.5"
                                    >
                                        {booking.status}
                                    </StatusBadge>
                                </div>

                                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                                    {booking.assets.map((asset, index) => (
                                        <div key={asset.id ?? `${asset.name}-${index}`} className="rounded-lg bg-neutral-50 p-3">
                                            <p className="text-[10px] font-semibold uppercase tracking-wide text-neutral-400">
                                                {asset.type || booking.assetType}
                                            </p>
                                            <p className="mt-1 text-sm font-bold text-neutral-900">{asset.name}</p>
                                            <p className="mt-1 text-xs text-neutral-500">
                                                {asset.code || '-'} · {asset.quantity ?? 1} unit
                                            </p>
                                            <p className="mt-2 text-xs text-neutral-600">
                                                {asset.location || 'Lokasi belum diatur'}
                                            </p>
                                            {asset.condition && (
                                                <div className="mt-2">
                                                    <StatusBadge
                                                        status={asset.condition}
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </section>

                            <BorrowingRoadmap
                                status={booking.status}
                                submittedAt={booking.submittedAt}
                                start={booking.start}
                                startTime={booking.startTime}
                                returnDate={booking.returnDate}
                                end={booking.end}
                                endTime={booking.endTime}
                            />

                            <section className="rounded-xl border border-neutral-200 p-4">
                                <InfoGrid
                                    rows={[
                                        ['Tanggal mulai', formatDate(booking.start)],
                                        ['Tanggal selesai', formatDate(booking.end)],
                                        ['Batas pengembalian', formatDate(booking.returnDate || booking.end)],
                                        ['Lokasi penggunaan', booking.usageLocation],
                                        ['Nama kegiatan', booking.activityName],
                                        ['Jabatan dalam kegiatan', booking.activityPosition],
                                        ['Kategori', booking.borrowingCategory],
                                        ['Jumlah peserta', booking.participantCount],
                                    ]}
                                />
                                {booking.purpose && (
                                    <div className="mt-4 border-t border-neutral-100 pt-4">
                                        <p className="text-[11px] text-neutral-500">Tujuan peminjaman</p>
                                        <p className="mt-1 text-sm leading-6 text-neutral-800">{booking.purpose}</p>
                                    </div>
                                )}
                            </section>

                            <section className="rounded-xl border border-neutral-200 p-4">
                                <div className="flex items-center gap-3">
                                    <FallbackImage
                                        src={booking.borrowerImage}
                                        fallback="profile"
                                        alt={`Foto ${booking.borrower}`}
                                        className="size-12 rounded-full object-cover"
                                    />
                                    <div>
                                        <p className="text-[10px] text-neutral-400">Peminjam</p>
                                        <h3 className="text-sm font-bold text-neutral-900">{booking.borrower}</h3>
                                        <p className="mt-0.5 text-xs text-neutral-500">
                                            {[booking.borrowerType, booking.organization].filter(Boolean).join(' · ') || 'Pengguna terdaftar'}
                                        </p>
                                    </div>
                                </div>
                                {!booking.hideBorrowerDetails && (
                                    <div className="mt-4 border-t border-neutral-100 pt-4">
                                        <InfoGrid
                                            rows={[
                                                ['NIM / NIP / NIK', booking.identity],
                                                ['Telepon', booking.phone],
                                                ['Email', booking.email],
                                                ['Fakultas', booking.faculty],
                                                ['Program studi', booking.studyProgram],
                                                ['Jabatan', booking.position],
                                                ['Organisasi', booking.organization],
                                                ['Alamat', booking.address],
                                            ]}
                                        />
                                    </div>
                                )}
                            </section>

                            <section className="overflow-hidden rounded-xl border border-neutral-200">
                                <button
                                    type="button"
                                    onClick={() => setShowAssetDetails((current) => !current)}
                                    className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-bold text-neutral-900"
                                >
                                    Detail aset, lokasi, dan barang/ruangan
                                    <Icon name={showAssetDetails ? 'arrow-up' : 'arrow-down'} size={16} />
                                </button>
                                {showAssetDetails && (
                                    <div className="grid grid-cols-1 gap-4 border-t border-neutral-100 p-4">
                                        {booking.assets.map((asset, index) => (
                                            <article key={asset.id ?? `${asset.name}-${index}`} className="rounded-lg bg-neutral-50 p-3">
                                                <h4 className="text-sm font-bold text-neutral-900">{asset.name}</h4>
                                                {asset.summary && <p className="mt-2 text-xs leading-5 text-neutral-600">{asset.summary}</p>}
                                                {asset.details && asset.details.length > 0 && (
                                                    <dl className="mt-3 grid gap-x-4 gap-y-3 md:grid-cols-2">
                                                        {asset.details.map(([label, value]) => (
                                                            <div key={label}>
                                                                <dt className="text-[10px] text-neutral-400">{label}</dt>
                                                                <dd className="mt-1 text-xs font-medium text-neutral-800">{value}</dd>
                                                            </div>
                                                        ))}
                                                    </dl>
                                                )}
                                            </article>
                                        ))}
                                    </div>
                                )}
                            </section>
                        </div>
                    </div>
                </div>
            </article>
        </div>,
        document.body,
    );
}
