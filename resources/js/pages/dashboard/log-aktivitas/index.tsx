import { useCallback, useEffect, useState } from 'react';
import DashboardLayout from '../../../components/layouts/DashboardLayout';
import DataViewToggle from '../../../components/dashboard/DataViewToggle';
import AssetManagementBanner from '../../../components/dashboard/AssetManagementBanner';
import DashboardMetricGrid from '../../../components/dashboard/DashboardMetricGrid';
import ConfirmDeleteDialog from '../../../components/dashboard/ConfirmDeleteDialog';
import Icon from '../../../components/Icon';
import Pagination from '../../../components/Pagination';
import {
    managementErrorMessage,
    managementRequest,
} from '../../../lib/management-client';

type ActivityLog = {
    id: string;
    actorId: string | null;
    actorName: string;
    actorRole: string;
    method: string;
    path: string;
    statusCode: number;
    severity: 'info' | 'success' | 'warning' | 'error';
    description: string;
    detailActivity: string;
    createdAt: string;
};

type ActivityResponse = {
    logs: ActivityLog[];
    total: number;
    page: number;
    limit: number;
};

type Retention = {
    amount: number;
    unit: 'weeks' | 'months' | 'years';
};

const pageSize = 25;

const severityStyles: Record<ActivityLog['severity'], string> = {
    info: 'bg-blue-50 text-blue-700 ring-blue-200',
    success: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    warning: 'bg-amber-50 text-amber-800 ring-amber-200',
    error: 'bg-red-50 text-red-700 ring-red-200',
};

const roleLabels: Record<string, string> = {
    admin: 'Administrator',
    pengelola: 'Pengelola',
    peminjam: 'Peminjam',
    guest: 'Pengunjung',
};

function formatTime(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    });
}

export default function ActivityLogs() {
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [severity, setSeverity] = useState('');
    const [method, setMethod] = useState('');
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    const [logs, setLogs] = useState<ActivityLog[]>([]);
    const [total, setTotal] = useState(0);
    const [retention, setRetention] = useState<Retention>({
        amount: 1,
        unit: 'months',
    });
    const [loading, setLoading] = useState(true);
    const [savingRetention, setSavingRetention] = useState(false);
    const [selected, setSelected] = useState<ActivityLog | null>(null);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [confirmClear, setConfirmClear] = useState(false);
    const [clearingLogs, setClearingLogs] = useState(false);
    const [showRetentionSettings, setShowRetentionSettings] = useState(false);
    const [viewMode, setViewMode] = useState<'table' | 'card'>('card');

    const loadLogs = useCallback(async () => {
        setLoading(true);
        setError('');
        const query = new URLSearchParams({
            page: String(page),
            limit: String(pageSize),
        });
        if (search.trim()) query.set('search', search.trim());
        if (severity) query.set('severity', severity);
        if (method) query.set('method', method);
        if (from) query.set('from', from);
        if (to) query.set('to', to);
        try {
            const result = await managementRequest<ActivityResponse>(
                `/api/activity-logs?${query.toString()}`,
            );
            setLogs(result.logs);
            setTotal(result.total);
        } catch (requestError) {
            setError(managementErrorMessage(requestError));
        } finally {
            setLoading(false);
        }
    }, [from, method, page, search, severity, to]);

    useEffect(() => {
        void loadLogs();
    }, [loadLogs]);

    useEffect(() => {
        managementRequest<{ retention: Retention }>(
            '/api/activity-logs/retention',
        )
            .then((response) => setRetention(response.retention))
            .catch((requestError: unknown) =>
                setError(managementErrorMessage(requestError)),
            );
    }, []);

    async function saveRetention() {
        setSavingRetention(true);
        setError('');
        setNotice('');
        try {
            const response = await managementRequest<{ retention: Retention }>(
                '/api/activity-logs/retention',
                {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(retention),
                },
            );
            setRetention(response.retention);
            setNotice(
                'Masa simpan diperbarui; masa kedaluwarsa log lama juga disesuaikan.',
            );
            await loadLogs();
        } catch (requestError) {
            setError(managementErrorMessage(requestError));
        } finally {
            setSavingRetention(false);
        }
    }

    async function clearAllLogs() {
        setClearingLogs(true);
        setError('');
        setNotice('');
        try {
            const result = await managementRequest<{ deletedCount: number }>(
                '/api/activity-logs',
                { method: 'DELETE' },
            );
            setConfirmClear(false);
            setSelected(null);
            setPage(1);
            setNotice(
                `${result.deletedCount.toLocaleString('id-ID')} log dihapus. Permintaan penghapusan tetap tercatat untuk audit.`,
            );
            if (page === 1) await loadLogs();
        } catch (requestError: unknown) {
            setError(managementErrorMessage(requestError));
        } finally {
            setClearingLogs(false);
        }
    }

    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const metrics = [
        {
            label: 'Total sesuai filter',
            value: total,
            icon: 'history' as const,
            description: 'Log yang cocok dengan filter',
        },
        {
            label: 'Halaman ini',
            value: logs.length,
            icon: 'file-text' as const,
            description: 'Log yang sedang ditampilkan',
        },
        {
            label: 'Peringatan',
            value: logs.filter((log) => log.severity === 'warning').length,
            icon: 'alert-circle' as const,
            description: 'Pada halaman ini',
        },
        {
            label: 'Aktivitas gagal',
            value: logs.filter((log) => log.severity === 'error').length,
            icon: 'x-circle' as const,
            description: 'Pada halaman ini',
        },
    ];

    return (
        <DashboardLayout>
            <div className="w-full min-w-0 space-y-6">
                <AssetManagementBanner
                    title="Log Aktivitas."
                    description="Audit aktivitas dan permintaan data sistem. Pencatatan mencakup baca, cari, tambah, ubah, dan hapus."
                    contextLabel="Administrasi sistem"
                    icon="history"
                    statusLabel={`${total.toLocaleString('id-ID')} aktivitas ditemukan`}
                    metrics={[]}
                />
                <DashboardMetricGrid
                    metrics={metrics}
                    alignActionsOnMobile
                    actions={
                        <div className="dashboard-mobile-filter-tools">
                            <label
                                className="activity-log-filter-control"
                                title="Filter berdasarkan tingkat status"
                            >
                                <span className="sr-only">
                                    Filter tingkat status
                                </span>
                                <Icon
                                    name="alert-circle"
                                    size={17}
                                    className={`activity-log-filter-icon ${severity ? 'text-primary-600' : 'text-neutral-500'}`}
                                />
                                <select
                                    aria-label="Filter tingkat status"
                                    value={severity}
                                    onChange={(event) => {
                                        setSeverity(event.target.value);
                                        setPage(1);
                                    }}
                                    className="activity-log-filter-input rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-neutral-500"
                                >
                                    <option value="">Semua tingkat</option>
                                    <option value="info">Informasi</option>
                                    <option value="success">Berhasil</option>
                                    <option value="warning">Peringatan</option>
                                    <option value="error">Kesalahan</option>
                                </select>
                            </label>
                            <label
                                className="activity-log-filter-control"
                                title="Filter berdasarkan metode aksi"
                            >
                                <span className="sr-only">
                                    Filter metode permintaan
                                </span>
                                <Icon
                                    name="activity"
                                    size={17}
                                    className={`activity-log-filter-icon ${method ? 'text-primary-600' : 'text-neutral-500'}`}
                                />
                                <select
                                    aria-label="Filter metode permintaan"
                                    value={method}
                                    onChange={(event) => {
                                        setMethod(event.target.value);
                                        setPage(1);
                                    }}
                                    className="activity-log-filter-input rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-neutral-500"
                                >
                                    <option value="">Semua aksi</option>
                                    {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map(
                                        (value) => (
                                            <option key={value} value={value}>
                                                {value}
                                            </option>
                                        ),
                                    )}
                                </select>
                            </label>
                            <label
                                className="activity-log-filter-control"
                                title="Pilih tanggal mulai aktivitas"
                            >
                                <span className="sr-only">
                                    Tanggal mulai aktivitas
                                </span>
                                <Icon
                                    name="calendar-days"
                                    size={17}
                                    className={`activity-log-filter-icon ${from ? 'text-primary-600' : 'text-neutral-500'}`}
                                />
                                <input
                                    type="date"
                                    value={from}
                                    max={to || undefined}
                                    aria-label="Tanggal mulai aktivitas"
                                    onChange={(event) => {
                                        setFrom(event.target.value);
                                        setPage(1);
                                    }}
                                    className="activity-log-filter-input rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-neutral-500"
                                />
                            </label>
                            <label
                                className="activity-log-filter-control"
                                title="Pilih tanggal akhir aktivitas"
                            >
                                <span className="sr-only">
                                    Tanggal akhir aktivitas
                                </span>
                                <Icon
                                    name="calendar-days"
                                    size={17}
                                    className={`activity-log-filter-icon ${to ? 'text-primary-600' : 'text-neutral-500'}`}
                                />
                                <input
                                    type="date"
                                    value={to}
                                    min={from || undefined}
                                    aria-label="Tanggal akhir aktivitas"
                                    onChange={(event) => {
                                        setTo(event.target.value);
                                        setPage(1);
                                    }}
                                    className="activity-log-filter-input rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-neutral-500"
                                />
                            </label>
                            <button
                                type="button"
                                aria-label="Pengaturan retensi log aktivitas"
                                aria-controls="activity-retention-mobile-panel"
                                aria-expanded={showRetentionSettings}
                                title="Pengaturan retensi log aktivitas"
                                onClick={() =>
                                    setShowRetentionSettings((isOpen) => !isOpen)
                                }
                                className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-600 transition hover:bg-neutral-50"
                            >
                                <Icon name="settings" size={17} />
                            </button>
                            <button
                                type="button"
                                aria-label="Hapus semua aktivitas"
                                title="Hapus semua aktivitas"
                                onClick={() => setConfirmClear(true)}
                                disabled={clearingLogs}
                                className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-red-200 bg-white text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <Icon name="trash-2" size={17} />
                            </button>
                        </div>
                    }
                />

                <section
                    id="activity-retention-desktop-panel"
                    className="activity-log-retention-panel rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-5"
                >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-sm font-bold text-neutral-900">
                                Retensi log aktivitas
                            </h2>
                            <p className="mt-1 text-xs leading-5 text-neutral-500">
                                Saat diubah, masa kedaluwarsa log lama juga diperbarui.
                            </p>
                        </div>
                        <div className="flex flex-col gap-2 sm:flex-row">
                            <label className="sr-only" htmlFor="retention-amount">
                                Jumlah masa simpan
                            </label>
                            <input
                                id="retention-amount"
                                type="number"
                                min={1}
                                max={9999}
                                step={1}
                                value={retention.amount}
                                onChange={(event) =>
                                    setRetention((value) => ({
                                        ...value,
                                        amount: Number(event.target.value),
                                    }))
                                }
                                className="w-full rounded-xl border border-neutral-200 px-3 py-2.5 text-sm outline-none focus:border-neutral-500 sm:w-28"
                            />
                            <label className="sr-only" htmlFor="retention-unit">
                                Satuan masa simpan
                            </label>
                            <select
                                id="retention-unit"
                                value={retention.unit}
                                onChange={(event) =>
                                    setRetention((value) => ({
                                        ...value,
                                        unit: event.target.value as Retention['unit'],
                                    }))
                                }
                                className="rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-neutral-500"
                            >
                                <option value="weeks">Minggu</option>
                                <option value="months">Bulan</option>
                                <option value="years">Tahun</option>
                            </select>
                            <button
                                type="button"
                                onClick={saveRetention}
                                disabled={savingRetention}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-neutral-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-neutral-700 disabled:opacity-50"
                            >
                                <Icon name="check" size={15} />
                                {savingRetention ? 'Menyimpan...' : 'Simpan'}
                            </button>
                        </div>
                    </div>
                    {notice && (
                        <p
                            role="status"
                            className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800"
                        >
                            {notice}
                        </p>
                    )}
                </section>

                <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
                    <div className="border-b border-neutral-100 p-4 sm:p-5">
                        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div>
                            <h2 className="text-sm font-bold text-neutral-900">
                                Riwayat aktivitas
                            </h2>
                            <p className="mt-1 text-xs text-neutral-500">
                                Log disaring berdasarkan pengguna, alamat API, aksi, tingkat status, dan waktu.
                            </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setConfirmClear(true)}
                                disabled={clearingLogs}
                                className="hidden shrink-0 items-center justify-center gap-2 rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 md:inline-flex"
                            >
                                <Icon name="trash-2" size={15} />
                                Hapus semua aktivitas
                            </button>
                        </div>
                        <div className="activity-log-filters grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                            <label className="activity-log-search relative sm:col-span-2 xl:col-span-1">
                                <span className="sr-only">Cari log aktivitas</span>
                                <Icon
                                    name="search"
                                    size={15}
                                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-neutral-400"
                                />
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(event) => {
                                        setSearch(event.target.value);
                                        setPage(1);
                                    }}
                                    placeholder="Cari pengguna atau aktivitas"
                                    className="w-full rounded-xl border border-neutral-200 py-2.5 pr-3 pl-9 text-xs outline-none focus:border-neutral-500"
                                />
                            </label>
                            <label
                                className="activity-log-filter-control activity-log-filter-in-search"
                                title="Filter berdasarkan tingkat status"
                            >
                                <span className="sr-only">
                                    Filter tingkat status
                                </span>
                                <Icon
                                    name="alert-circle"
                                    size={17}
                                    className={`activity-log-filter-icon ${severity ? 'text-primary-600' : 'text-neutral-500'}`}
                                />
                                <select
                                    aria-label="Filter tingkat status"
                                    value={severity}
                                    onChange={(event) => {
                                        setSeverity(event.target.value);
                                        setPage(1);
                                    }}
                                    className="activity-log-filter-input rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-neutral-500"
                                >
                                    <option value="">Semua tingkat</option>
                                    <option value="info">Informasi</option>
                                    <option value="success">Berhasil</option>
                                    <option value="warning">Peringatan</option>
                                    <option value="error">Kesalahan</option>
                                </select>
                            </label>
                            <label
                                className="activity-log-filter-control activity-log-filter-in-search"
                                title="Filter berdasarkan metode aksi"
                            >
                                <span className="sr-only">
                                    Filter metode permintaan
                                </span>
                                <Icon
                                    name="activity"
                                    size={17}
                                    className={`activity-log-filter-icon ${method ? 'text-primary-600' : 'text-neutral-500'}`}
                                />
                                <select
                                    aria-label="Filter metode permintaan"
                                    value={method}
                                    onChange={(event) => {
                                        setMethod(event.target.value);
                                        setPage(1);
                                    }}
                                    className="activity-log-filter-input rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-neutral-500"
                                >
                                    <option value="">Semua aksi</option>
                                    {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map(
                                        (value) => (
                                            <option key={value} value={value}>
                                                {value}
                                            </option>
                                        ),
                                    )}
                                </select>
                            </label>
                            <label
                                className="activity-log-filter-control activity-log-filter-in-search"
                                title="Pilih tanggal mulai aktivitas"
                            >
                                <span className="sr-only">
                                    Tanggal mulai aktivitas
                                </span>
                                <Icon
                                    name="calendar-days"
                                    size={17}
                                    className={`activity-log-filter-icon ${from ? 'text-primary-600' : 'text-neutral-500'}`}
                                />
                                <input
                                    type="date"
                                    value={from}
                                    max={to || undefined}
                                    aria-label="Tanggal mulai aktivitas"
                                    onChange={(event) => {
                                        setFrom(event.target.value);
                                        setPage(1);
                                    }}
                                    className="activity-log-filter-input rounded-xl border border-neutral-200 px-3 py-2.5 text-xs outline-none focus:border-neutral-500"
                                />
                            </label>
                            <label
                                className="activity-log-filter-control activity-log-filter-in-search"
                                title="Pilih tanggal akhir aktivitas"
                            >
                                <span className="sr-only">
                                    Tanggal akhir aktivitas
                                </span>
                                <Icon
                                    name="calendar-days"
                                    size={17}
                                    className={`activity-log-filter-icon ${to ? 'text-primary-600' : 'text-neutral-500'}`}
                                />
                                <input
                                    type="date"
                                    value={to}
                                    min={from || undefined}
                                    aria-label="Tanggal akhir aktivitas"
                                    onChange={(event) => {
                                        setTo(event.target.value);
                                        setPage(1);
                                    }}
                                    className="activity-log-filter-input rounded-xl border border-neutral-200 px-3 py-2.5 text-xs outline-none focus:border-neutral-500"
                                />
                            </label>
                        </div>
                        <div
                            id="activity-retention-mobile-panel"
                            className={`mt-3 grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 p-3 md:hidden ${
                                showRetentionSettings ? '' : 'hidden'
                            }`}
                        >
                                <input
                                    type="number"
                                    min={1}
                                    max={9999}
                                    step={1}
                                    value={retention.amount}
                                    aria-label="Jumlah masa simpan"
                                    onChange={(event) =>
                                        setRetention((value) => ({
                                            ...value,
                                            amount: Number(event.target.value),
                                        }))
                                    }
                                    className="min-w-0 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-500"
                                />
                                <select
                                    value={retention.unit}
                                    aria-label="Satuan masa simpan"
                                    onChange={(event) =>
                                        setRetention((value) => ({
                                            ...value,
                                            unit: event.target.value as Retention['unit'],
                                        }))
                                    }
                                    className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-500"
                                >
                                    <option value="weeks">Minggu</option>
                                    <option value="months">Bulan</option>
                                    <option value="years">Tahun</option>
                                </select>
                                <button
                                    type="button"
                                    onClick={saveRetention}
                                    disabled={savingRetention}
                                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-neutral-900 px-3 py-2 text-xs font-semibold text-white hover:bg-neutral-700 disabled:opacity-50"
                                >
                                    <Icon name="check" size={15} />
                                    {savingRetention ? 'Menyimpan...' : 'Simpan'}
                                </button>
                                {notice && (
                                    <p
                                        role="status"
                                        className="col-span-full rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800"
                                    >
                                        {notice}
                                    </p>
                                )}
                        </div>
                    </div>

                    {error && (
                        <p
                            role="alert"
                            className="border-b border-red-100 bg-red-50 px-5 py-3 text-sm text-red-700"
                        >
                            {error}
                        </p>
                    )}

                    <DataViewToggle
                        value={viewMode}
                        onChange={setViewMode}
                    />
                    {viewMode === 'table' ? (
                    <div className="overflow-x-auto">
                        <table className="dashboard-table-sticky-actions w-full min-w-[1080px] text-left text-xs">
                            <thead className="bg-neutral-50 text-[10px] font-semibold tracking-wide text-neutral-500 uppercase">
                                <tr>
                                    <th className="px-5 py-3">Waktu</th>
                                    <th className="px-5 py-3">Pengguna</th>
                                    <th className="px-5 py-3">Aksi</th>
                                    <th className="px-5 py-3">Rute</th>
                                    <th className="px-5 py-3">Status</th>
                                    <th className="px-5 py-3">Detail Aktivitas</th>
                                    <th className="dashboard-table-action-cell dashboard-table-action-header px-5 py-3">Detail</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-100">
                                {logs.map((log) => (
                                    <tr key={log.id} className="hover:bg-neutral-50">
                                        <td className="whitespace-nowrap px-5 py-3 text-neutral-600">
                                            {formatTime(log.createdAt)}
                                        </td>
                                        <td className="px-5 py-3">
                                            <p className="font-semibold text-neutral-800">
                                                {log.actorName}
                                            </p>
                                            <p className="mt-0.5 text-[10px] text-neutral-400">
                                                {roleLabels[log.actorRole] ??
                                                    log.actorRole}
                                            </p>
                                        </td>
                                        <td className="px-5 py-3 font-sans font-semibold text-neutral-700">
                                            {log.method}
                                        </td>
                                        <td className="max-w-[280px] truncate px-5 py-3 font-sans text-[10px] text-neutral-500">
                                            {log.path}
                                        </td>
                                        <td className="px-5 py-3">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ring-1 ${
                                                    severityStyles[log.severity]
                                                }`}
                                            >
                                                HTTP {log.statusCode}
                                            </span>
                                        </td>
                                        <td className="max-w-[360px] px-5 py-3 leading-5 text-neutral-600">
                                            {log.detailActivity}
                                        </td>
                                        <td className="dashboard-table-action-cell px-5 py-3">
                                            <button
                                                type="button"
                                                onClick={() => setSelected(log)}
                                                className="rounded-lg border border-neutral-200 px-3 py-1.5 font-semibold text-neutral-700 hover:bg-neutral-100"
                                            >
                                                Lihat
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {!loading && logs.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={7}
                                            className="px-5 py-14 text-center text-sm text-neutral-500"
                                        >
                                            Tidak ada log yang cocok dengan filter.
                                        </td>
                                    </tr>
                                )}
                                {loading && (
                                    <tr>
                                        <td
                                            colSpan={7}
                                            className="px-5 py-10 text-center text-sm text-neutral-500"
                                        >
                                            Memuat log aktivitas...
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    ) : (
                        <div className="grid gap-3 p-5 sm:grid-cols-2 xl:grid-cols-3">
                            {loading ? (
                                <p className="col-span-full py-10 text-center text-sm text-neutral-500">
                                    Memuat log aktivitas...
                                </p>
                            ) : logs.length ? (
                                logs.map((log) => (
                                    <article
                                        key={log.id}
                                        className="space-y-3 rounded-xl border border-neutral-200 p-4"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <p className="font-semibold text-neutral-900">
                                                    {log.actorName}
                                                </p>
                                                <p className="text-xs text-neutral-500">
                                                    {roleLabels[log.actorRole] ?? log.actorRole}
                                                </p>
                                            </div>
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ring-1 ${
                                                    severityStyles[log.severity]
                                                }`}
                                            >
                                                HTTP {log.statusCode}
                                            </span>
                                        </div>
                                        <div className="space-y-2 border-t border-neutral-100 pt-3 text-xs">
                                            <div className="flex flex-wrap justify-between gap-2">
                                                <span className="font-semibold text-neutral-800">
                                                    {log.method}
                                                </span>
                                                <span className="text-neutral-500">
                                                    {formatTime(log.createdAt)}
                                                </span>
                                            </div>
                                            <p className="break-all font-sans text-neutral-500">
                                                {log.path}
                                            </p>
                                            <p className="leading-5 text-neutral-600">
                                                {log.detailActivity}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setSelected(log)}
                                            className="inline-flex items-center gap-2 border-t border-neutral-100 pt-3 text-xs font-semibold text-neutral-700 hover:text-neutral-950"
                                        >
                                            <Icon name="eye" size={14} />
                                            Lihat detail
                                        </button>
                                    </article>
                                ))
                            ) : (
                                <p className="col-span-full py-10 text-center text-sm text-neutral-500">
                                    Tidak ada log yang cocok dengan filter.
                                </p>
                            )}
                        </div>
                    )}

                    <div className="flex items-center justify-between gap-3 border-t border-neutral-100 px-4 py-4 sm:px-5">
                        <p className="text-xs text-neutral-500">
                            {total.toLocaleString('id-ID')} log · Halaman {page} dari {totalPages}
                        </p>
                        <Pagination
                            page={page}
                            totalPages={totalPages}
                            onChange={setPage}
                        />
                    </div>
                </section>
            </div>

            {selected && (
                <div
                    className="fixed inset-0 z-[120] flex items-center justify-center bg-neutral-950/45 p-4"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setSelected(null);
                        }
                    }}
                >
                    <section
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="activity-detail-title"
                        className="mobile-standard-detail-dialog w-full max-w-xl rounded-2xl border border-neutral-200 bg-white p-5 shadow-2xl"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <span
                                    className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize ring-1 ${
                                        severityStyles[selected.severity]
                                    }`}
                                >
                                    {selected.severity}
                                </span>
                                <h2
                                    id="activity-detail-title"
                                    className="mt-3 text-lg font-bold text-neutral-900"
                                >
                                    Detail aktivitas
                                </h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelected(null)}
                                aria-label="Tutup detail"
                                className="flex size-9 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100"
                            >
                                <Icon name="close" size={18} />
                            </button>
                        </div>
                        <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-4">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                                Detail aktivitas
                            </p>
                            <p className="mt-2 text-sm leading-6 text-blue-950">
                                {selected.detailActivity}
                            </p>
                        </div>
                        <details className="mt-3 rounded-xl border border-neutral-200 p-4">
                            <summary className="cursor-pointer text-xs font-semibold text-neutral-700">
                                Informasi teknis permintaan
                            </summary>
                            <p className="mt-3 font-sans text-xs leading-6 break-all text-neutral-700">
                                {selected.description}
                            </p>
                        </details>
                        <dl className="mt-4 grid grid-cols-[110px_1fr] gap-x-3 gap-y-3 text-xs">
                            <dt className="text-neutral-400">Pengguna</dt>
                            <dd className="text-neutral-800">
                                {selected.actorName} ·{' '}
                                {roleLabels[selected.actorRole] ??
                                    selected.actorRole}
                            </dd>
                            <dt className="text-neutral-400">Waktu</dt>
                            <dd className="text-neutral-800">
                                {formatTime(selected.createdAt)}
                            </dd>
                            <dt className="text-neutral-400">Permintaan</dt>
                            <dd className="break-all font-sans text-neutral-800">
                                {selected.method} {selected.path}
                            </dd>
                            <dt className="text-neutral-400">Kode HTTP</dt>
                            <dd className="text-neutral-800">
                                {selected.statusCode}
                            </dd>
                            <dt className="text-neutral-400">Status</dt>
                            <dd className="capitalize text-neutral-800">
                                {selected.severity}
                            </dd>
                        </dl>
                    </section>
                </div>
            )}
            <ConfirmDeleteDialog
                open={confirmClear}
                title="Hapus semua log aktivitas?"
                description="Seluruh log akan dihapus, termasuk data di luar filter yang sedang dipilih. Tindakan ini tidak dapat dibatalkan. Permintaan penghapusan tetap dicatat sebagai jejak audit baru."
                onCancel={() => setConfirmClear(false)}
                onConfirm={() => void clearAllLogs()}
                loading={clearingLogs}
            />
        </DashboardLayout>
    );
}
