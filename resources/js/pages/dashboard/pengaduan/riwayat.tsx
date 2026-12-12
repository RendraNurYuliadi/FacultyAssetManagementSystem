import { useEffect, useMemo, useState } from 'react';
import DashboardLayout from '../../../components/layouts/DashboardLayout';
import AssetManagementBanner from '../../../components/dashboard/AssetManagementBanner';
import DashboardMetricGrid from '../../../components/dashboard/DashboardMetricGrid';
import StatusBadge from '../../../components/dashboard/StatusBadge';
import Icon from '../../../components/Icon';
import {
    managementErrorMessage,
    managementRequest,
} from '../../../lib/management-client';

type ComplaintStatus = 'Menunggu' | 'Diproses' | 'Selesai' | 'Ditolak';

type ComplaintEvent = {
    status: ComplaintStatus;
    action: string;
    note: string;
    actor: string;
    date: string;
};

type ComplaintHistory = {
    id: string;
    code: string;
    title: string;
    priority: 'Rendah' | 'Sedang' | 'Darurat';
    reporter: string;
    assetCode: string;
    assetName: string;
    location: string;
    conditionAtReport: string;
    status: ComplaintStatus;
    reportedAt: string;
    history: ComplaintEvent[];
};

type ComplaintResponse = {
    complaints: ComplaintHistory[];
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
    const [complaints, setComplaints] = useState<ComplaintHistory[]>([]);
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

    const filteredComplaints = useMemo(() => {
        const keyword = search.trim().toLowerCase();
        const now = Date.now();
        return complaints.filter((complaint) => {
            const matchesSearch = [
                complaint.code,
                complaint.title,
                complaint.reporter,
                complaint.assetName,
                complaint.assetCode,
                complaint.location,
                ...complaint.history.map(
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
                <DashboardMetricGrid metrics={metrics} />

                <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
                    <div className="flex flex-col gap-3 border-b border-neutral-100 p-5 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <h2 className="text-base font-semibold text-neutral-900">
                                Riwayat pengajuan
                            </h2>
                            <p className="mt-1 text-sm text-neutral-500">
                                Setiap perubahan status disertai pelaku, waktu,
                                dan catatan.
                            </p>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-3">
                            <input
                                type="search"
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Cari laporan atau aset"
                                className="w-full rounded-xl border border-neutral-200 px-3.5 py-3 text-sm outline-none focus:border-neutral-500 sm:w-64"
                            />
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
                        <div className="divide-y divide-neutral-100">
                            {filteredComplaints.map((complaint) => (
                                <article
                                    key={complaint.id}
                                    className="p-5"
                                >
                                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                        <div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="font-semibold text-neutral-900">
                                                    {complaint.title}
                                                </h3>
                                                <StatusBadge
                                                    status={complaint.status}
                                                />
                                                <StatusBadge
                                                    status={complaint.priority}
                                                />
                                            </div>
                                            <p className="mt-1 text-xs text-neutral-500">
                                                {complaint.code} ·{' '}
                                                {complaint.assetName} (
                                                {complaint.assetCode})
                                            </p>
                                            <p className="mt-1 text-xs text-neutral-500">
                                                {complaint.reporter} ·{' '}
                                                {formatDate(
                                                    complaint.reportedAt,
                                                )}
                                                {complaint.location
                                                    ? ` · ${complaint.location}`
                                                    : ''}
                                            </p>
                                        </div>
                                        <StatusBadge
                                            status={complaint.conditionAtReport}
                                            className="self-start"
                                        />
                                    </div>

                                    <ol className="mt-5 space-y-4 border-l border-neutral-200 pl-4">
                                        {complaint.history.map(
                                            (event, index) => (
                                                <li
                                                    key={`${event.date}-${index}`}
                                                    className="relative"
                                                >
                                                    <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-neutral-500 ring-1 ring-neutral-300" />
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <StatusBadge
                                                            status={
                                                                event.status
                                                            }
                                                            className="py-1"
                                                        >
                                                            {event.action}
                                                        </StatusBadge>
                                                        <span className="text-xs text-neutral-500">
                                                            {formatDateTime(
                                                                event.date,
                                                            )}
                                                        </span>
                                                    </div>
                                                    <p className="mt-1 text-xs text-neutral-500">
                                                        Oleh {event.actor}
                                                    </p>
                                                    <p className="mt-1 whitespace-pre-wrap text-sm leading-5 text-neutral-700">
                                                        {event.note}
                                                    </p>
                                                </li>
                                            ),
                                        )}
                                    </ol>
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
        </DashboardLayout>
    );
}
