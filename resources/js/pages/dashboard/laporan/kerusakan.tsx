import { useEffect, useMemo, useState } from 'react';
import DashboardLayout from '../../../components/layouts/DashboardLayout';
import DataViewToggle from '../../../components/dashboard/DataViewToggle';
import AssetManagementBanner from '../../../components/dashboard/AssetManagementBanner';
import DashboardMetricGrid from '../../../components/dashboard/DashboardMetricGrid';
import StatusBadge from '../../../components/dashboard/StatusBadge';
import Icon from '../../../components/Icon';
import Pagination from '../../../components/Pagination';
import {
    managementErrorMessage,
    managementRequest,
} from '../../../lib/management-client';

type ComplaintStatus = 'Menunggu' | 'Diproses' | 'Selesai' | 'Ditolak';
type ComplaintPriority = 'Rendah' | 'Sedang' | 'Darurat';

const PAGE_SIZE = 10;

type DamageReportItem = {
    id: string;
    code: string;
    reporter: string;
    assetCode: string;
    assetName: string;
    category: string;
    conditionAtReport: string;
    priority: ComplaintPriority;
    status: ComplaintStatus;
    title: string;
    description: string;
    reportedAt: string;
};

type ComplaintResponse = {
    complaints: DamageReportItem[];
};

const inputClass =
    'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-500 focus:ring-2 focus:ring-neutral-100';

function formatDate(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value || '-';
    return date.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

function csvCell(value: string) {
    const safeValue = /^[\t\r ]*[=+\-@]/.test(value) ? `'${value}` : value;
    return `"${safeValue.replace(/"/g, '""')}"`;
}

function downloadCsv(reports: DamageReportItem[]) {
    const rows = [
        [
            'Nomor Laporan',
            'Tanggal',
            'Kode Aset',
            'Nama Aset',
            'Kategori',
            'Judul Kerusakan',
            'Deskripsi',
            'Pelapor',
            'Kondisi Saat Dilaporkan',
            'Prioritas',
            'Status',
        ],
        ...reports.map((report) => [
            report.code,
            formatDate(report.reportedAt),
            report.assetCode,
            report.assetName,
            report.category,
            report.title,
            report.description,
            report.reporter,
            report.conditionAtReport,
            report.priority,
            report.status,
        ]),
    ];
    const csv = `\uFEFF${rows
        .map((row) => row.map(csvCell).join(','))
        .join('\r\n')}`;
    const url = URL.createObjectURL(
        new Blob([csv], { type: 'text/csv;charset=utf-8' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = `laporan-kerusakan-${new Date()
        .toISOString()
        .slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export default function DamageReport() {
    const [reports, setReports] = useState<DamageReportItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('Semua');
    const [priorityFilter, setPriorityFilter] = useState('Semua');
    const [periodFilter, setPeriodFilter] = useState('Semua');
    const [page, setPage] = useState(1);
    const [viewMode, setViewMode] = useState<'table' | 'card'>('card');

    useEffect(() => {
        let active = true;
        setLoading(true);
        setLoadError('');

        managementRequest<ComplaintResponse>('/api/complaints')
            .then((result) => {
                if (!active) return;
                if (!Array.isArray(result.complaints)) {
                    throw new Error('Data laporan kerusakan tidak valid.');
                }
                setReports(result.complaints);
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

    const filteredReports = useMemo(() => {
        const keyword = search.trim().toLowerCase();
        const now = Date.now();
        return reports.filter((report) => {
            const matchesSearch = [
                report.code,
                report.reporter,
                report.assetCode,
                report.assetName,
                report.category,
                report.title,
                report.description,
            ]
                .join(' ')
                .toLowerCase()
                .includes(keyword);
            const reportedAt = new Date(report.reportedAt);
            const ageInDays =
                (now - reportedAt.getTime()) / (1000 * 60 * 60 * 24);
            const matchesPeriod =
                periodFilter === 'Semua' ||
                (periodFilter === '7 Hari' &&
                    ageInDays >= 0 &&
                    ageInDays <= 7) ||
                (periodFilter === '30 Hari' &&
                    ageInDays >= 0 &&
                    ageInDays <= 30) ||
                (periodFilter === 'Tahun Ini' &&
                    reportedAt.getFullYear() === new Date().getFullYear());

            return (
                matchesSearch &&
                matchesPeriod &&
                (statusFilter === 'Semua' ||
                    report.status === statusFilter) &&
                (priorityFilter === 'Semua' ||
                    report.priority === priorityFilter)
            );
        });
    }, [reports, search, statusFilter, priorityFilter, periodFilter]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredReports.length / PAGE_SIZE),
    );
    const currentPage = Math.min(page, totalPages);
    const paginatedReports = filteredReports.slice(
        (currentPage - 1) * PAGE_SIZE,
        currentPage * PAGE_SIZE,
    );

    const metrics = [
        {
            label: 'Total laporan',
            value: reports.length,
            icon: 'file' as const,
        },
        {
            label: 'Menunggu',
            value: reports.filter((report) => report.status === 'Menunggu')
                .length,
            icon: 'clock' as const,
        },
        {
            label: 'Dalam pemeliharaan',
            value: reports.filter((report) => report.status === 'Diproses')
                .length,
            icon: 'wrench' as const,
        },
        {
            label: 'Selesai',
            value: reports.filter((report) => report.status === 'Selesai')
                .length,
            icon: 'check-circle' as const,
        },
    ];

    return (
        <DashboardLayout>
            <div className="w-full min-w-0 space-y-6">
                <AssetManagementBanner
                    title="Rekap Kerusakan."
                    description="Rekap laporan kerusakan aset beserta status tindak lanjut, prioritas, dan tanggal pelaporan."
                    contextLabel="Rekap kerusakan aset"
                    icon="file"
                    statusLabel={`${filteredReports.length} laporan ditemukan`}
                />
                <DashboardMetricGrid metrics={metrics} />

                <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
                    <div className="flex flex-col gap-4 border-b border-neutral-100 p-5">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <h2 className="text-base font-semibold text-neutral-900">
                                    Rekap laporan kerusakan
                                </h2>
                                <p className="mt-1 text-sm text-neutral-500">
                                    Cari dan saring laporan, lalu unduh semua
                                    hasil filter sebagai CSV.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => downloadCsv(filteredReports)}
                                disabled={loading || filteredReports.length === 0}
                                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-neutral-900 px-4 py-3 text-sm font-semibold text-white hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Icon name="file" size={16} />
                                Ekspor CSV
                            </button>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                            <input
                                type="search"
                                value={search}
                                onChange={(event) => {
                                    setSearch(event.target.value);
                                    setPage(1);
                                }}
                                placeholder="Cari laporan, aset, pelapor"
                                aria-label="Cari laporan kerusakan"
                                className={inputClass}
                            />
                            <select
                                value={statusFilter}
                                onChange={(event) => {
                                    setStatusFilter(event.target.value);
                                    setPage(1);
                                }}
                                aria-label="Filter status"
                                className={inputClass}
                            >
                                <option>Semua</option>
                                <option>Menunggu</option>
                                <option>Diproses</option>
                                <option>Selesai</option>
                                <option>Ditolak</option>
                            </select>
                            <select
                                value={priorityFilter}
                                onChange={(event) => {
                                    setPriorityFilter(event.target.value);
                                    setPage(1);
                                }}
                                aria-label="Filter prioritas"
                                className={inputClass}
                            >
                                <option>Semua</option>
                                <option>Rendah</option>
                                <option>Sedang</option>
                                <option>Darurat</option>
                            </select>
                            <select
                                value={periodFilter}
                                onChange={(event) => {
                                    setPeriodFilter(event.target.value);
                                    setPage(1);
                                }}
                                aria-label="Filter periode"
                                className={inputClass}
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
                                onClick={() =>
                                    setReloadKey((value) => value + 1)
                                }
                                className="mt-2 font-semibold underline"
                            >
                                Coba lagi
                            </button>
                        </div>
                    )}

                    {loading ? (
                        <p className="px-5 py-12 text-center text-sm text-neutral-500">
                            Memuat laporan kerusakan...
                        </p>
                    ) : filteredReports.length ? (
                        <>
                        <DataViewToggle
                            value={viewMode}
                            onChange={setViewMode}
                        />
                        {viewMode === 'table' ? (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[900px] text-left text-sm">
                                <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
                                    <tr>
                                        <th className="px-5 py-3 font-semibold">
                                            Laporan
                                        </th>
                                        <th className="px-5 py-3 font-semibold">
                                            Aset
                                        </th>
                                        <th className="px-5 py-3 font-semibold">
                                            Pelapor / Tanggal
                                        </th>
                                        <th className="px-5 py-3 font-semibold">
                                            Prioritas
                                        </th>
                                        <th className="px-5 py-3 font-semibold">
                                            Status
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-neutral-100">
                                    {paginatedReports.map((report) => (
                                        <tr
                                            key={report.id}
                                            className="align-top hover:bg-neutral-50/70"
                                        >
                                            <td className="max-w-sm px-5 py-4">
                                                <p className="font-semibold text-neutral-900">
                                                    {report.title}
                                                </p>
                                                <p className="mt-1 line-clamp-2 text-xs leading-5 text-neutral-500">
                                                    {report.description}
                                                </p>
                                                <p className="mt-2 text-xs text-neutral-400">
                                                    {report.code}
                                                </p>
                                                <StatusBadge
                                                    status={report.conditionAtReport}
                                                    className="mt-2"
                                                />
                                            </td>
                                            <td className="px-5 py-4">
                                                <p className="font-medium text-neutral-800">
                                                    {report.assetName}
                                                </p>
                                                <p className="mt-1 text-xs text-neutral-500">
                                                    {report.assetCode}
                                                    {report.category
                                                        ? ` · ${report.category}`
                                                        : ''}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4">
                                                <p className="text-neutral-800">
                                                    {report.reporter}
                                                </p>
                                                <p className="mt-1 text-xs text-neutral-500">
                                                    {formatDate(
                                                        report.reportedAt,
                                                    )}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4">
                                                <StatusBadge
                                                    status={report.priority}
                                                />
                                            </td>
                                            <td className="px-5 py-4">
                                                <StatusBadge
                                                    status={report.status}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            <p className="border-t border-neutral-100 px-5 py-3 text-xs text-neutral-500">
                                Menampilkan{' '}
                                {filteredReports.length === 0
                                    ? 0
                                    : (currentPage - 1) * PAGE_SIZE + 1}
                                –
                                {Math.min(
                                    currentPage * PAGE_SIZE,
                                    filteredReports.length,
                                )}{' '}
                                dari {filteredReports.length} laporan hasil filter.
                            </p>
                        </div>
                        ) : (
                            <div className="grid gap-3 p-5 sm:grid-cols-2 xl:grid-cols-3">
                                {paginatedReports.map((report) => (
                                    <article
                                        key={report.id}
                                        className="space-y-4 rounded-xl border border-neutral-200 p-4"
                                    >
                                        <div>
                                            <div className="flex items-start justify-between gap-3">
                                                <h3 className="font-semibold text-neutral-900">
                                                    {report.title}
                                                </h3>
                                                <StatusBadge status={report.priority} />
                                            </div>
                                            <p className="mt-1 text-xs text-neutral-500">
                                                {report.code}
                                            </p>
                                        </div>
                                        <p className="text-sm leading-5 text-neutral-600">
                                            {report.description}
                                        </p>
                                        <div className="space-y-3 border-t border-neutral-100 pt-3 text-sm">
                                            <div>
                                                <p className="text-xs text-neutral-500">Aset</p>
                                                <p className="font-medium text-neutral-900">
                                                    {report.assetName}
                                                </p>
                                                <p className="text-xs text-neutral-500">
                                                    {report.assetCode}
                                                    {report.category
                                                        ? ` · ${report.category}`
                                                        : ''}
                                                </p>
                                            </div>
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <span className="text-neutral-700">
                                                    {report.reporter}
                                                </span>
                                                <span className="text-xs text-neutral-500">
                                                    {formatDate(report.reportedAt)}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap gap-2 border-t border-neutral-100 pt-3">
                                            <StatusBadge status={report.conditionAtReport} />
                                            <StatusBadge status={report.status} />
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}
                        </>
                    ) : (
                        <div className="px-5 py-14 text-center">
                            <Icon
                                name="file"
                                size={28}
                                className="mx-auto text-neutral-400"
                            />
                            <p className="mt-3 text-sm font-semibold text-neutral-800">
                                {reports.length
                                    ? 'Tidak ada laporan yang sesuai filter'
                                    : 'Belum ada laporan kerusakan'}
                            </p>
                            <p className="mt-1 text-sm text-neutral-500">
                                {reports.length
                                    ? 'Ubah pencarian atau filter untuk melihat laporan lainnya.'
                                    : 'Laporan yang dikirim akan muncul di sini.'}
                            </p>
                        </div>
                    )}
                </section>
                <Pagination
                    page={currentPage}
                    totalPages={totalPages}
                    onChange={setPage}
                />
            </div>
        </DashboardLayout>
    );
}