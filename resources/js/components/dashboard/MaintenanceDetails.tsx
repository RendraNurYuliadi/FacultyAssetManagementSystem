import type { ReactNode } from 'react';
import Icon from '../Icon';
import FallbackImage from '../FallbackImage';
import StatusBadge from './StatusBadge';
import ModalImageGallery from '../ModalImageGallery';

export type MaintenanceComplaint = {
    assetId: string;
    code: string;
    reporter: string;
    reporterImage?: string;
    reporterIdentity?: string;
    assetCode: string;
    assetName: string;
    assetImage?: string;
    category: string;
    location: string;
    conditionAtReport: string;
    priority: string;
    status: string;
    title: string;
    description: string;
    quantity?: number;
    photos?: string[];
    reportedAt: string;
    updatedAt: string;
    handler: string;
    followUp: string;
    maintenanceSchedule?: {
        startDate: string;
        endDate: string;
        startTime: string;
        endTime: string;
        technician: string;
        notes: string;
        updatedAt: string;
    } | null;
    history?: {
        status: string;
        action: string;
        note: string;
        actor: string;
        date: string;
    }[];
};

function formatDateTime(value: string) {
    if (!value) return '-';

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleString('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function formatDate(value: string) {
    if (!value) return '-';

    const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
    });
}

export default function MaintenanceDetails({
    complaint,
    isLoading = false,
    error,
    onRetry,
}: {
    complaint?: MaintenanceComplaint;
    isLoading?: boolean;
    error?: string;
    onRetry?: () => void;
}) {
    return (
        <section className="space-y-4 rounded-2xl border border-amber-200 bg-amber-50/60 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">
                        Detail pemeliharaan
                    </p>
                    <h4 className="mt-1 text-sm font-bold text-neutral-900">
                        Laporan kerusakan dan jadwal maintenance
                    </h4>
                </div>
                {complaint && <StatusBadge status={complaint.status} />}
            </div>

            {isLoading ? (
                <p className="text-sm text-neutral-600">
                    Memuat detail laporan dan jadwal pemeliharaan...
                </p>
            ) : error ? (
                <div role="alert" className="text-sm text-red-700">
                    <p>Detail pemeliharaan gagal dimuat: {error}</p>
                    {onRetry && (
                        <button
                            type="button"
                            onClick={onRetry}
                            className="mt-2 font-semibold underline underline-offset-2"
                        >
                            Coba lagi
                        </button>
                    )}
                </div>
            ) : !complaint ? (
                <p className="text-sm leading-6 text-neutral-600">
                    Data laporan kerusakan dan jadwal untuk aset ini belum
                    ditemukan. Muat ulang halaman atau hubungi pengelola aset.
                </p>
            ) : (
                <>
                    <div className="rounded-xl border border-amber-200/80 bg-white p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h5 className="text-xs font-bold uppercase tracking-wide text-neutral-800">
                                Laporan Kerusakan
                            </h5>
                            <span className="text-xs font-semibold text-neutral-500">
                                {complaint.code}
                            </span>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                            <StatusBadge status={complaint.priority} />
                            <StatusBadge
                                status={complaint.conditionAtReport}
                            />
                        </div>
                        <h6 className="mt-3 text-sm font-semibold text-neutral-900">
                            {complaint.title}
                        </h6>
                        <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-neutral-600">
                            {complaint.description}
                        </p>
                        {complaint.photos && complaint.photos.length > 0 && (
                            <div className="mt-4">
                                <ModalImageGallery
                                    images={complaint.photos}
                                    label="Foto bukti kerusakan"
                                    altText={`Foto kerusakan ${complaint.assetName}`}
                                />
                            </div>
                        )}
                        <div className="mt-4 grid gap-3 border-t border-neutral-100 pt-3 sm:grid-cols-2">
                            <div className="flex items-center gap-3">
                                <FallbackImage
                                    src={complaint.reporterImage}
                                    fallback="profile"
                                    alt={`Foto ${complaint.reporter}`}
                                    className="size-10 rounded-full object-cover"
                                />
                                <div className="min-w-0">
                                    <p className="text-[11px] text-neutral-500">
                                        Pelapor
                                    </p>
                                    <p className="truncate text-sm font-semibold text-neutral-900">
                                        {complaint.reporter}
                                    </p>
                                    {complaint.reporterIdentity && (
                                        <p className="mt-0.5 text-xs text-neutral-500">
                                            Identitas:{' '}
                                            {complaint.reporterIdentity}
                                        </p>
                                    )}
                                </div>
                            </div>
                            <InfoRow
                                label="Tanggal laporan"
                                value={formatDateTime(complaint.reportedAt)}
                            />
                            <InfoRow
                                label="Kategori aset"
                                value={complaint.category || '-'}
                            />
                            <InfoRow
                                label="Lokasi aset"
                                value={complaint.location || '-'}
                            />
                            <InfoRow
                                label="Jumlah unit maintenance"
                                value={
                                    complaint.quantity
                                        ? `${complaint.quantity} unit`
                                        : 'Seluruh unit (data lama)'
                                }
                            />
                        </div>
                    </div>

                    <MaintenanceProgress complaint={complaint} />

                    <div className="rounded-xl border border-amber-200/80 bg-white p-4">
                        <h5 className="text-xs font-bold uppercase tracking-wide text-neutral-800">
                            Jadwal Pemeliharaan
                        </h5>
                        {complaint.maintenanceSchedule ? (
                            <>
                                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                                    <InfoRow
                                        label="Tanggal mulai"
                                        value={formatDate(
                                            complaint.maintenanceSchedule
                                                .startDate,
                                        )}
                                    />
                                    <InfoRow
                                        label="Jam mulai"
                                        value={
                                            complaint.maintenanceSchedule
                                                .startTime || '-'
                                        }
                                    />
                                    <InfoRow
                                        label="Tanggal akhir"
                                        value={formatDate(
                                            complaint.maintenanceSchedule
                                                .endDate,
                                        )}
                                    />
                                    <InfoRow
                                        label="Jam akhir"
                                        value={
                                            complaint.maintenanceSchedule
                                                .endTime || '-'
                                        }
                                    />
                                    <InfoRow
                                        label="Teknisi"
                                        value={
                                            complaint.maintenanceSchedule
                                                .technician || '-'
                                        }
                                    />
                                    <InfoRow
                                        label="Penanggung jawab"
                                        value={complaint.handler || '-'}
                                    />
                                    <InfoRow
                                        label="Jadwal diperbarui"
                                        value={formatDateTime(
                                            complaint.maintenanceSchedule
                                                .updatedAt,
                                        )}
                                    />
                                </div>
                                <p className="mt-3 whitespace-pre-wrap rounded-lg bg-neutral-50 p-3 text-sm leading-6 text-neutral-600">
                                    <span className="font-semibold text-neutral-700">
                                        Catatan jadwal:{' '}
                                    </span>
                                    {complaint.maintenanceSchedule.notes ||
                                        'Tidak ada catatan jadwal.'}
                                </p>
                            </>
                        ) : (
                            <p className="mt-3 text-sm text-neutral-600">
                                Jadwal pemeliharaan belum tercatat pada
                                pengajuan ini.
                            </p>
                        )}
                    </div>

                    <div className="rounded-xl border border-amber-200/80 bg-white p-4">
                        <h5 className="text-xs font-bold uppercase tracking-wide text-neutral-800">
                            Tindak Lanjut
                        </h5>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-neutral-600">
                            {complaint.followUp ||
                                'Belum ada catatan tindak lanjut.'}
                        </p>
                    </div>

                    {complaint.history && complaint.history.length > 0 && (
                        <div className="rounded-xl border border-amber-200/80 bg-white p-4">
                            <h5 className="text-xs font-bold uppercase tracking-wide text-neutral-800">
                                Riwayat Penanganan
                            </h5>
                            <ol className="mt-3 space-y-4 border-l border-neutral-200 pl-4">
                                {complaint.history.map((event, index) => (
                                    <li
                                        key={`${event.date}-${index}`}
                                        className="relative"
                                    >
                                        <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-neutral-500 ring-1 ring-neutral-300" />
                                        <div className="flex flex-wrap items-center gap-2">
                                            <StatusBadge status={event.status}>
                                                {event.action}
                                            </StatusBadge>
                                            <span className="text-xs text-neutral-500">
                                                {formatDateTime(event.date)}
                                            </span>
                                        </div>
                                        <p className="mt-1 text-xs text-neutral-500">
                                            Oleh {event.actor || '-'}
                                        </p>
                                        <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-neutral-600">
                                            {event.note ||
                                                'Tidak ada catatan.'}
                                        </p>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    )}
                </>
            )}
        </section>
    );
}

function MaintenanceProgress({
    complaint,
}: {
    complaint: MaintenanceComplaint;
}) {
    const steps = ['Pengajuan', 'Penanganan', 'Selesai'];
    const isRejected = complaint.status === 'Ditolak';
    const activeStep =
        complaint.status === 'Selesai'
            ? 2
            : complaint.status === 'Diproses'
              ? 1
              : 0;

    return (
        <section className="rounded-xl border border-amber-200/80 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h5 className="text-xs font-bold uppercase tracking-wide text-neutral-800">
                    Progres pemeliharaan
                </h5>
                <span className="text-[11px] text-neutral-500">
                    Diperbarui {formatDateTime(complaint.updatedAt)}
                </span>
            </div>
            {isRejected && (
                <p className="mt-2 text-xs font-semibold text-red-700">
                    Pengajuan dihentikan
                </p>
            )}
            <ol className="mt-4 grid grid-cols-3 gap-2">
                {steps.map((step, index) => {
                    const completed = index < activeStep;
                    const active = index === activeStep && !isRejected;
                    const emphasized = completed || active;

                    return (
                        <li
                            key={step}
                            className="relative min-w-0 text-center"
                        >
                            {index < steps.length - 1 && (
                                <span
                                    className={`absolute left-[62%] top-2.5 h-0.5 w-[76%] ${
                                        index < activeStep
                                            ? 'bg-orange-400'
                                            : 'bg-neutral-200'
                                    }`}
                                />
                            )}
                            <span
                                className={`relative z-10 mx-auto flex size-5 items-center justify-center rounded-full text-[9px] font-bold text-white ${
                                    emphasized
                                        ? 'bg-orange-600'
                                        : 'bg-neutral-300'
                                }`}
                            >
                                {completed ? (
                                    <Icon name="check" size={12} />
                                ) : (
                                    index + 1
                                )}
                            </span>
                            <p
                                className={`mt-2 text-[10px] font-bold ${
                                    emphasized
                                        ? 'text-neutral-900'
                                        : 'text-neutral-500'
                                }`}
                            >
                                {step}
                            </p>
                        </li>
                    );
                })}
            </ol>
        </section>
    );
}

function InfoRow({ label, value }: { label: string; value: ReactNode }) {
    return (
        <div className="flex items-start justify-between gap-4 text-xs">
            <span className="shrink-0 text-neutral-400">{label}</span>
            <span className="max-w-[65%] text-right font-medium leading-5 text-neutral-800">
                {value}
            </span>
        </div>
    );
}
