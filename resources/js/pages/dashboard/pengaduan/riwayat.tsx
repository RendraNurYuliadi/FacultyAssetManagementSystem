import { useEffect, useMemo, useState } from 'react';
import DashboardLayout from '../../../components/layouts/DashboardLayout';
import AssetManagementBanner from '../../../components/dashboard/AssetManagementBanner';
import DashboardMetricGrid from '../../../components/dashboard/DashboardMetricGrid';
import ResponsiveIconSelect from '../../../components/dashboard/ResponsiveIconSelect';
import MaintenanceDetails, {
    type MaintenanceComplaint,
} from '../../../components/dashboard/MaintenanceDetails';
import StatusBadge from '../../../components/dashboard/StatusBadge';
import Icon from '../../../components/Icon';
import { Link, usePage } from '../../../lib/next-compat';
import {
    managementErrorMessage,
    managementRequest,
} from '../../../lib/management-client';

type ComplaintHistory = MaintenanceComplaint & {
    id: string;
    priority: 'Rendah' | 'Sedang' | 'Darurat';
    reporterId?: string;
};

type ComplaintResponse = {
    complaints: ComplaintHistory[];
    canManage: boolean;
};

function formatDate(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value || '-';
    return date.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

function formatDateTime(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value || '-';
    return date.toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export default function PengaduanRiwayat() {
    const { auth } = usePage<{
        auth: { user: { role: string } | null };
    }>().props;
    const isAdmin = auth.user?.role.trim().toLowerCase() === 'admin';
    const [complaints, setComplaints] = useState<ComplaintHistory[]>([]);
    const [canManage, setCanManage] = useState(false);
    const [selectedComplaint, setSelectedComplaint] =
        useState<ComplaintHistory | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('Semua');
    const [periodFilter, setPeriodFilter] = useState('Semua');

    useEffect(() => {
        let active = true;
        setLoading(true);
        setLoadError('');

        managementRequest<ComplaintResponse>('/api/complaints')
            .then((result) => {
                if (!active) return;
                if (!Array.isArray(result.complaints)) {
                    throw new Error('Data riwayat pengaduan tidak valid.');
                }
                setComplaints(result.complaints);
                setCanManage(result.canManage);
            })
            .catch((cause: unknown) => {
                if (active) setLoadError(managementErrorMessage(cause));
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [reloadKey]);

    useEffect(() => {
        if (!selectedComplaint) return;

        const previousOverflow = document.body.style.overflow;
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setSelectedComplaint(null);
        };

        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', closeOnEscape);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', closeOnEscape);
        };
    }, [selectedComplaint]);

    const filteredComplaints = useMemo(() => {
        const keyword = search.trim().toLowerCase();
        const now = Date.now();
        return complaints.filter((complaint) => {
            const matchesSearch = [
                complaint.code,
                complaint.title,
                complaint.reporter,
                complaint.handler,
                complaint.assetName,
                complaint.assetCode,
                complaint.location,
                complaint.description,
                complaint.followUp,
                ...(complaint.history ?? []).map(
                    (event) => `${event.action} ${event.note} ${event.actor}`,
                ),
            ]
                .join(' ')
                .toLowerCase()
                .includes(keyword);
            const reportedAt = new Date(complaint.reportedAt).getTime();
            const ageInDays = (now - reportedAt) / (1000 * 60 * 60 * 24);
            const matchesPeriod =
                periodFilter === 'Semua' ||
                (periodFilter === '7 Hari' &&
                    ageInDays >= 0 &&
                    ageInDays <= 7) ||
                (periodFilter === '30 Hari' &&
                    ageInDays >= 0 &&
                    ageInDays <= 30) ||
                (periodFilter === 'Tahun Ini' &&
                    new Date(complaint.reportedAt).getFullYear() ===
                        new Date().getFullYear());
            return (
                matchesSearch &&
                matchesPeriod &&
                (statusFilter === 'Semua' ||
                    complaint.status === statusFilter)
            );
        });
    }, [complaints, search, periodFilter, statusFilter]);

    const metrics = [
        {
            label: 'Total Riwayat',
            value: complaints.length,
            icon: 'history' as const,
            description: 'Semua laporan kerusakan',
        },
        {
            label: 'Menunggu',
            value: complaints.filter((item) => item.status === 'Menunggu')
                .length,
            icon: 'clock' as const,
            description: 'Menunggu persetujuan',
        },
        {
            label: 'Maintenance',
            value: complaints.filter((item) => item.status === 'Diproses')
                .length,
            icon: 'wrench' as const,
            description: 'Sedang ditangani',
        },
        {
            label: 'Selesai',
            value: complaints.filter((item) => item.status === 'Selesai')
                .length,
            icon: 'check-circle' as const,
            description: 'Pemeliharaan selesai',
        },
    ];

    return (
        <DashboardLayout>
            <div className="w-full min-w-0 space-y-6">
                <AssetManagementBanner
                    title="Riwayat Pengajuan."
                    description="Lihat semua pengajuan kerusakan dan catatan tindak lanjutnya secara berurutan."
                    contextLabel="Riwayat pengajuan"
                    icon="history"
                    statusLabel="Riwayat tersimpan"
                    metrics={[]}
                />
                <DashboardMetricGrid
                    metrics={metrics}
                    alignActionsOnMobile
                    actions={
                        <div className="dashboard-mobile-filter-tools">
                            <ResponsiveIconSelect
                                icon="filter"
                                value={statusFilter}
                                onChange={setStatusFilter}
                                ariaLabel="Filter status pengajuan"
                                active={statusFilter !== 'Semua'}
                                className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-neutral-500"
                                mobileOnly
                            >
                                <option>Semua</option>
                                <option>Menunggu</option>
                                <option>Diproses</option>
                                <option>Selesai</option>
                                <option>Ditolak</option>
                            </ResponsiveIconSelect>
                            <ResponsiveIconSelect
                                icon="calendar-days"
                                value={periodFilter}
                                onChange={setPeriodFilter}
                                ariaLabel="Filter periode pengajuan"
                                active={periodFilter !== 'Semua'}
                                className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-neutral-500"
                                mobileOnly
                            >
                                <option>Semua</option>
                                <option>7 Hari</option>
                                <option>30 Hari</option>
                                <option>Tahun Ini</option>
                            </ResponsiveIconSelect>
                        </div>
                    }
                />

                <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
                    <div className="flex flex-col gap-3 border-b border-neutral-100 p-5 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <h2 className="text-base font-semibold text-neutral-900">
                                Riwayat pengajuan
                            </h2>
                            <p className="mt-1 text-sm text-neutral-500">
                                Pilih kartu untuk melihat progres dan riwayat
                                pemeliharaan.
                            </p>
                        </div>
                        <div className="complaint-history-filter-grid grid gap-3 sm:grid-cols-3">
                            <input
                                type="search"
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Cari laporan atau aset"
                                className="w-full rounded-xl border border-neutral-200 px-3.5 py-3 text-sm outline-none focus:border-neutral-500 sm:w-64"
                            />
                            <div className="dashboard-mobile-filter-in-search">
                                <select
                                    value={statusFilter}
                                    onChange={(event) =>
                                        setStatusFilter(event.target.value)
                                    }
                                    className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-neutral-500"
                                >
                                    <option>Semua</option>
                                    <option>Menunggu</option>
                                    <option>Diproses</option>
                                    <option>Selesai</option>
                                    <option>Ditolak</option>
                                </select>
                                <select
                                    value={periodFilter}
                                    onChange={(event) =>
                                        setPeriodFilter(event.target.value)
                                    }
                                    className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-neutral-500"
                                >
                                    <option>Semua</option>
                                    <option>7 Hari</option>
                                    <option>30 Hari</option>
                                    <option>Tahun Ini</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {loadError && (
                        <div
                            role="alert"
                            className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                        >
                            <p>{loadError}</p>
                            <button
                                type="button"
                                onClick={() => setReloadKey((value) => value + 1)}
                                className="mt-2 font-semibold underline"
                            >
                                Coba lagi
                            </button>
                        </div>
                    )}

                    {loading ? (
                        <p className="px-5 py-12 text-center text-sm text-neutral-500">
                            Memuat riwayat pengaduan...
                        </p>
                    ) : filteredComplaints.length ? (
                        <div className="grid grid-cols-1 items-start gap-4 p-4 sm:p-5 xl:grid-cols-2">
                            {filteredComplaints.map((complaint) => (
                                <article
                                    key={complaint.id}
                                    className="mobile-icon-only-badges overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-sm transition hover:border-orange-300 hover:shadow-md"
                                >
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSelectedComplaint(complaint)
                                        }
                                        aria-label={`Lihat detail pemeliharaan aset ${complaint.assetName}`}
                                        className="w-full p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-orange-500 sm:p-5"
                                    >
                                        <div className="flex flex-wrap items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <h3 className="truncate text-base font-bold text-neutral-950">
                                                    {complaint.assetName}
                                                </h3>
                                                <p className="mt-1 text-xs text-neutral-500">
                                                    {complaint.assetCode} ·{' '}
                                                    {complaint.code}
                                                </p>
                                            </div>
                                            <StatusBadge
                                                status={complaint.status}
                                            />
                                        </div>

                                        <div className="mt-4 grid gap-3 border-t border-neutral-100 pt-4 sm:grid-cols-2">
                                            <div>
                                                <p className="text-[10px] font-semibold uppercase tracking-wide text-neutral-400">
                                                    Pelapor
                                                </p>
                                                <p className="mt-1 truncate text-sm font-semibold text-neutral-800">
                                                    {complaint.reporter}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-semibold uppercase tracking-wide text-neutral-400">
                                                    Penanggung jawab
                                                </p>
                                                <p className="mt-1 truncate text-sm font-semibold text-neutral-800">
                                                    {complaint.handler ||
                                                        'Belum ditentukan'}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <StatusBadge
                                                    status={complaint.priority}
                                                />
                                                <span className="text-xs text-neutral-500">
                                                    {complaint.location || '-'}{' '}
                                                    ·{' '}
                                                    {formatDate(
                                                        complaint.reportedAt,
                                                    )}
                                                </span>
                                            </div>
                                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-orange-700">
                                                Lihat detail
                                                <Icon
                                                    name="arrow-right"
                                                    size={14}
                                                />
                                            </span>
                                        </div>
                                    </button>
                                </article>
                            ))}
                        </div>
                    ) : (
                        <div className="px-5 py-14 text-center">
                            <Icon
                                name="history"
                                size={28}
                                className="mx-auto text-neutral-400"
                            />
                            <p className="mt-3 text-sm font-semibold text-neutral-800">
                                Riwayat pengajuan belum tersedia
                            </p>
                            <p className="mt-1 text-sm text-neutral-500">
                                Pengajuan dan tindak lanjut akan muncul di sini.
                            </p>
                        </div>
                    )}
                </section>
            </div>

            {selectedComplaint && (
                <div
                    className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setSelectedComplaint(null);
                        }
                    }}
                >
                    <section
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="maintenance-detail-title"
                        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
                    >
                        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-orange-100 bg-orange-50 px-5 py-4 sm:px-7">
                            <div className="min-w-0">
                                <p className="text-[10px] font-semibold uppercase tracking-wider text-orange-700">
                                    Detail riwayat pemeliharaan
                                </p>
                                <h2
                                    id="maintenance-detail-title"
                                    className="mt-1 truncate text-lg font-bold text-neutral-950"
                                >
                                    {selectedComplaint.assetName}
                                </h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedComplaint(null)}
                                aria-label="Tutup detail pemeliharaan"
                                className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 transition hover:bg-neutral-100"
                            >
                                <Icon name="x" size={18} />
                            </button>
                        </header>
                        <div className="min-h-0 overflow-y-auto p-4 sm:p-6">
                            <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                                <StatusBadge status={selectedComplaint.status} />
                                <span className="text-sm text-neutral-600">
                                    {selectedComplaint.quantity
                                        ? `${selectedComplaint.quantity} unit`
                                        : 'Jumlah unit tidak tercatat'}
                                </span>
                            </div>
                            <details className="group rounded-xl border border-neutral-200 bg-white">
                                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-neutral-800 [&::-webkit-details-marker]:hidden">
                                    <span>
                                        <span className="group-open:hidden">
                                            Lihat detail riwayat pemeliharaan
                                        </span>
                                        <span className="hidden group-open:inline">
                                            Sembunyikan detail riwayat pemeliharaan
                                        </span>
                                    </span>
                                    <Icon
                                        name="chevron-down"
                                        size={17}
                                        className="transition-transform group-open:rotate-180"
                                    />
                                </summary>
                                <div className="border-t border-neutral-100 p-4 sm:p-5">
                                    <MaintenanceDetails
                                        complaint={selectedComplaint}
                                    />
                                </div>
                            </details>
                        </div>
                        {canManage &&
                            !isAdmin &&
                            selectedComplaint.status === 'Diproses' && (
                                <footer className="flex shrink-0 justify-end border-t border-orange-100 bg-orange-50/50 px-4 py-3 sm:px-7">
                                    <Link
                                        href={`/dashboard/pemeliharaan?complaintId=${encodeURIComponent(selectedComplaint.id)}`}
                                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-green-300 bg-green-50 px-5 py-2.5 text-sm font-semibold text-green-800 transition hover:border-green-400 hover:bg-green-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600"
                                    >
                                        <Icon name="refresh-cw" size={16} />
                                        Perbarui progres
                                    </Link>
                                </footer>
                            )}
                    </section>
                </div>
            )}
        </DashboardLayout>
    );
}
