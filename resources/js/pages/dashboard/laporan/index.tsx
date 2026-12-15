import { useEffect, useMemo, useState } from 'react';
import DashboardLayout from '../../../components/layouts/DashboardLayout';
import DataViewToggle from '../../../components/dashboard/DataViewToggle';
import AssetManagementBanner from '../../../components/dashboard/AssetManagementBanner';
import DashboardMetricCard from '../../../components/dashboard/DashboardMetricCard';
import DashboardMetricVisibility from '../../../components/dashboard/DashboardMetricVisibility';
import AccountScopeSelect from '../../../components/dashboard/AccountScopeSelect';
import Pagination from '../../../components/Pagination';
import Icon from '../../../components/Icon';
import type { IconName } from '../../../components/Icon';
import StatusBadge from '../../../components/dashboard/StatusBadge';
import {
    managementErrorMessage,
    managementRequest,
} from '../../../lib/management-client';
import { usePage } from '../../../lib/next-compat';

export type ReportTab =
    | 'overview'
    | 'assets'
    | 'borrowings'
    | 'returns'
    | 'damages'
    | 'maintenance'
    | 'users'
    | 'organizations'
    | 'locations'
    | 'activity';

type ReportAsset = {
    id: string;
    code: string;
    name: string;
    category: string;
    quantity: number;
    condition: string;
    status: string;
    acquisitionDate: string;
    price: number;
    fundingSource: string;
    description: string;
    createdAt: string;
    source?: {
        code?: string;
        name?: string;
        type?: string;
        brand?: string;
        model?: string;
        specification?: string;
        unit?: string;
        floor?: string;
        roomNumber?: string;
        capacity?: number;
        area?: number;
        responsiblePerson?: string;
        facilities?: string[];
        status?: string;
        description?: string;
    } | null;
    location?: {
        code?: string;
        name?: string;
        type?: string;
        address?: string;
        area?: string;
        responsible?: string;
        phone?: string;
        description?: string;
    } | null;
};

type ReportBorrowing = {
    id: string;
    code: string;
    borrower: string;
    borrowerType: string;
    faculty: string;
    studyProgram: string;
    organization: string;
    borrowingCategory: string;
    asset: string;
    assets?: { name: string; quantity: number; type: string }[];
    assetType: string;
    quantity: number;
    purpose: string;
    usageLocation: string;
    participantCount: string;
    borrowDate: string;
    startTime: string;
    endDate: string;
    endTime: string;
    returnDate: string;
    approvalStatus: string;
    submittedAt: string;
    reviewedAt: string;
    notes: string;
    activityName: string;
    responsiblePerson: string;
};

type ReportReturnAsset = {
    name: string;
    quantity: number;
    inspectionCondition?: string;
    inspectionNotes?: string;
    inspectedAt?: string;
};

type ReportReturn = {
    id: string;
    code: string;
    borrowingCode: string;
    borrower: string;
    assets: ReportReturnAsset[];
    returnDate: string;
    notes: string;
    submittedAt: string;
};

type ReportComplaint = {
    id: string;
    code: string;
    reporter: string;
    assetId: string;
    assetCode: string;
    assetName: string;
    category: string;
    location: string;
    conditionAtReport: string;
    priority: string;
    status: string;
    title: string;
    description: string;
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
};

type ReportUser = {
    id: string;
    name: string;
    email: string;
    role: string;
    faculty: string;
    studyProgram: string;
    unitName: string;
    organizationName: string;
    createdAt: string;
};

type ReportOrganization = {
    id: string;
    code: string;
    name: string;
    type: string;
    faculty: string;
    leader: string;
    memberCount: number;
    status: string;
    createdAt: string;
};

type ReportLocation = {
    id: string;
    code: string;
    name: string;
    type: string;
    address: string;
    area: string;
    responsible: string;
    phone: string;
    description: string;
    createdAt: string;
};

type ReportActivity = {
    id: string;
    actorName: string;
    actorRole: string;
    method: string;
    path: string;
    statusCode: number;
    severity: 'info' | 'success' | 'warning' | 'error';
    description: string;
    createdAt: string;
};

type ActivityCount = { _id: string; count: number };
type ActivityReport = {
    total: number;
    failures: number;
    byMethod: ActivityCount[];
    bySeverity: ActivityCount[];
    byPath: ActivityCount[];
    byMonth: ActivityCount[];
    logs: ReportActivity[];
};

type ReportData = {
    assets: ReportAsset[];
    borrowings: ReportBorrowing[];
    returns: ReportReturn[];
    complaints: ReportComplaint[];
    users: ReportUser[];
    organizations: ReportOrganization[];
    locations: ReportLocation[];
};

type SourceKey = keyof ReportData;
type SourceIssue = { message: string; restricted: boolean };
type SourceResult<T> = { data: T[]; issue?: SourceIssue };
type ReportColumn = { key: string; label: string };
type ReportRow = { id: string; date: string; cells: Record<string, string> };
type ReportSection = {
    label: string;
    description: string;
    columns: ReportColumn[];
    rows: ReportRow[];
};

const pageSize = 10;

const tabs: { key: ReportTab; label: string; icon: IconName }[] = [
    { key: 'overview', label: 'Ringkasan', icon: 'chart' },
    { key: 'assets', label: 'Aset', icon: 'package' },
    { key: 'borrowings', label: 'Peminjaman', icon: 'clipboard-list' },
    { key: 'returns', label: 'Pengembalian', icon: 'file-check' },
    { key: 'damages', label: 'Kerusakan', icon: 'alert-circle' },
    { key: 'maintenance', label: 'Pemeliharaan', icon: 'wrench' },
    { key: 'users', label: 'Pengguna', icon: 'users' },
    { key: 'organizations', label: 'Organisasi', icon: 'building' },
    { key: 'locations', label: 'Lokasi', icon: 'map-pin' },
    { key: 'activity', label: 'Log Aktivitas', icon: 'history' },
];

const sectionCharts: Partial<
    Record<
        ReportTab,
        { key: string; title: string; description: string }[]
    >
> = {
    assets: [
        {
            key: 'status',
            title: 'Status Aset',
            description: 'Ketersediaan aset yang masuk dalam filter.',
        },
        {
            key: 'condition',
            title: 'Kondisi Aset',
            description: 'Kondisi terakhir setiap aset.',
        },
    ],
    borrowings: [
        {
            key: 'approvalStatus',
            title: 'Status Persetujuan',
            description: 'Distribusi keputusan pengajuan peminjaman.',
        },
        {
            key: 'borrowerType',
            title: 'Jenis Peminjam',
            description: 'Jumlah pengajuan per jenis peminjam.',
        },
    ],
    returns: [
        {
            key: 'inspectionStatus',
            title: 'Progres Pemeriksaan',
            description: 'Status pemeriksaan aset pada pengembalian.',
        },
        {
            key: 'inspectionCondition',
            title: 'Kondisi Hasil Pemeriksaan',
            description: 'Kondisi aset yang dicatat saat pemeriksaan.',
        },
    ],
    damages: [
        {
            key: 'status',
            title: 'Status Pengaduan',
            description: 'Progres penanganan laporan kerusakan.',
        },
        {
            key: 'priority',
            title: 'Prioritas Kerusakan',
            description: 'Tingkat prioritas laporan kerusakan.',
        },
    ],
    maintenance: [
        {
            key: 'priority',
            title: 'Prioritas Pemeliharaan',
            description: 'Prioritas pada pengajuan yang sedang diproses.',
        },
        {
            key: 'technician',
            title: 'Teknisi Penanganan',
            description: 'Pengajuan aktif menurut teknisi yang ditugaskan.',
        },
    ],
    users: [
        {
            key: 'role',
            title: 'Distribusi Role',
            description: 'Jumlah akun berdasarkan hak akses.',
        },
        {
            key: 'faculty',
            title: 'Pengguna per Fakultas',
            description: 'Afiliasi fakultas pada data akun.',
        },
    ],
    organizations: [
        {
            key: 'type',
            title: 'Jenis Organisasi',
            description: 'Jumlah organisasi menurut jenisnya.',
        },
        {
            key: 'status',
            title: 'Status Organisasi',
            description: 'Distribusi status organisasi.',
        },
    ],
    locations: [
        {
            key: 'type',
            title: 'Jenis Lokasi',
            description: 'Jumlah lokasi menurut jenisnya.',
        },
        {
            key: 'area',
            title: 'Persebaran Area',
            description: 'Jumlah lokasi berdasarkan area yang terdaftar.',
        },
    ],
    activity: [
        {
            key: 'method',
            title: 'Aktivitas berdasarkan aksi',
            description: 'Jumlah permintaan baca, tambah, ubah, dan hapus.',
        },
        {
            key: 'severity',
            title: 'Status aktivitas',
            description: 'Distribusi keberhasilan dan peringatan permintaan.',
        },
        {
            key: 'path',
            title: 'Modul paling aktif',
            description: 'Rute API dengan aktivitas terbanyak.',
        },
        {
            key: 'month',
            title: 'Aktivitas per bulan',
            description: 'Tren jumlah aktivitas pada periode retensi.',
        },
    ],
};

const sourceForTab: Partial<Record<ReportTab, SourceKey>> = {
    assets: 'assets',
    borrowings: 'borrowings',
    returns: 'returns',
    damages: 'complaints',
    maintenance: 'complaints',
    users: 'users',
    organizations: 'organizations',
    locations: 'locations',
};

const emptyData: ReportData = {
    assets: [],
    borrowings: [],
    returns: [],
    complaints: [],
    users: [],
    organizations: [],
    locations: [],
};

const emptyActivityReport: ActivityReport = {
    total: 0,
    failures: 0,
    byMethod: [],
    bySeverity: [],
    byPath: [],
    byMonth: [],
    logs: [],
};

function formatValue(value: string | number | undefined | null) {
    return value === undefined || value === null || value === ''
        ? '-'
        : String(value);
}

function dateKey(value: string) {
    if (!value) return '';
    const isoDate = value.match(/^\d{4}-\d{2}-\d{2}/)?.[0];
    if (isoDate) return isoDate;
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime())
        ? ''
        : parsed.toISOString().slice(0, 10);
}

function formatDate(value: string) {
    const key = dateKey(value);
    if (!key) return '-';
    return new Date(`${key}T00:00:00`).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

function formatDateTime(value: string) {
    if (!value) return '-';
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return formatDate(value);
    return parsed.toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function formatCurrency(value: number) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(value || 0);
}

function inRange(value: string, startDate: string, endDate: string) {
    if (!startDate && !endDate) return true;
    const date = dateKey(value);
    if (!date) return false;
    return (!startDate || date >= startDate) && (!endDate || date <= endDate);
}

function makeRow(
    id: string,
    date: string,
    cells: Record<string, string | number | undefined | null>,
): ReportRow {
    return {
        id,
        date,
        cells: Object.fromEntries(
            Object.entries(cells).map(([key, value]) => [
                key,
                formatValue(value),
            ]),
        ),
    };
}

function joinAssets(
    assets: { name: string; quantity: number }[] | undefined,
    fallback: string,
) {
    if (!assets?.length) return fallback || '-';
    return assets
        .map((asset) => `${asset.name} (${asset.quantity})`)
        .join(', ');
}

function section(
    label: string,
    description: string,
    columns: ReportColumn[],
    rows: ReportRow[],
): ReportSection {
    return { label, description, columns, rows };
}

function columns(...items: [string, string][]): ReportColumn[] {
    return items.map(([key, label]) => ({ key, label }));
}

function distributionForRows(rows: ReportRow[], key: string) {
    const counts = new Map<string, number>();
    for (const row of rows) {
        const value = row.cells[key]?.trim() || 'Belum diisi';
        const label = value === '-' ? 'Belum diisi' : value;
        counts.set(label, (counts.get(label) ?? 0) + 1);
    }

    const sorted = Array.from(counts, ([label, value]) => ({ label, value }))
        .sort((left, right) => right.value - left.value);
    if (sorted.length <= 8) return sorted;
    const visible = sorted.slice(0, 7);
    const others = sorted.slice(7).reduce((sum, item) => sum + item.value, 0);
    return [...visible, { label: 'Lainnya', value: others }];
}

function noAccess<T>(message: string): Promise<SourceResult<T>> {
    return Promise.resolve({
        data: [],
        issue: { message, restricted: true },
    });
}

async function loadSource<TResponse, TItem>(
    request: Promise<TResponse>,
    select: (response: TResponse) => TItem[],
    invalidMessage: string,
): Promise<SourceResult<TItem>> {
    try {
        const response = await request;
        const data = select(response);
        if (!Array.isArray(data)) throw new Error(invalidMessage);
        return { data };
    } catch (error) {
        return {
            data: [],
            issue: {
                message: managementErrorMessage(error),
                restricted: false,
            },
        };
    }
}

function downloadFile(filename: string, content: BlobPart, mimeType: string) {
    const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function spreadsheetSafe(value: string) {
    return /^[\t\r ]*[=+\-@]/.test(value) ? `'${value}` : value;
}

function csvCell(value: string) {
    return `"${spreadsheetSafe(value).replace(/"/g, '""')}"`;
}

function escapeHtml(value: string) {
    return spreadsheetSafe(value).replace(/[&<>"']/g, (character) => {
        const entities: Record<string, string> = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;',
        };
        return entities[character];
    });
}

function ReportBarChart({
    title,
    description,
    items,
}: {
    title: string;
    description: string;
    items: { label: string; value: number }[];
}) {
    const maximum = Math.max(...items.map((item) => item.value), 1);
    const palette = [
        'bg-primary-500',
        'bg-charcoal-900',
        'bg-primary-300',
        'bg-primary-700',
        'bg-success-500',
        'bg-error-500',
        'bg-primary-200',
    ];

    return (
        <section className="w-full min-w-0 rounded-2xl border border-primary-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-text-primary">{title}</h3>
            <p className="mt-1 text-xs text-text-secondary">{description}</p>
            {items.length ? (
                <div className="mt-5 space-y-4">
                    {items.map((item, index) => (
                        <div key={item.label}>
                            <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                                <span className="truncate text-text-secondary">
                                    {item.label}
                                </span>
                                <span className="shrink-0 font-semibold text-text-primary">
                                    {item.value.toLocaleString('id-ID')}
                                </span>
                            </div>
                            <div
                                className="h-2.5 overflow-hidden rounded-full bg-primary-50"
                                role="img"
                                aria-label={`${item.label}: ${item.value}`}
                            >
                                <div
                                    className={`h-full rounded-full ${palette[index % palette.length]}`}
                                    style={{
                                        width: `${(item.value / maximum) * 100}%`,
                                    }}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="mt-6 text-sm text-text-secondary">
                    Belum ada data untuk ditampilkan.
                </p>
            )}
        </section>
    );
}

function MonthlyActivityChart({
    months,
}: {
    months: {
        label: string;
        borrowings: number;
        returns: number;
        complaints: number;
    }[];
}) {
    const maximum = Math.max(
        ...months.map(
            (month) =>
                month.borrowings +
                month.returns +
                month.complaints,
        ),
        1,
    );
    const series: {
        key: 'borrowings' | 'returns' | 'complaints';
        label: string;
        color: string;
    }[] = [
        { key: 'borrowings', label: 'Peminjaman', color: 'bg-primary-500' },
        { key: 'returns', label: 'Pengembalian', color: 'bg-charcoal-900' },
        { key: 'complaints', label: 'Kerusakan', color: 'bg-primary-300' },
    ];

    return (
        <section className="w-full min-w-0 rounded-2xl border border-primary-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-text-primary">
                Aktivitas 6 Bulan Terakhir
            </h3>
            <p className="mt-1 text-xs text-text-secondary">
                Jumlah transaksi dan penanganan berdasarkan tanggal data.
            </p>
            <div className="mt-5 grid min-w-0 grid-cols-6 items-end gap-2 sm:gap-3" role="img">
                {months.map((month) => {
                    const total =
                        month.borrowings +
                        month.returns +
                        month.complaints;
                    return (
                        <div
                            key={month.label}
                            className="flex min-w-0 flex-col items-center gap-2"
                        >
                            <span className="text-[10px] font-semibold text-text-secondary">
                                {total}
                            </span>
                            <div className="flex h-32 w-full items-end justify-center">
                                <div
                                    className="flex w-full max-w-10 flex-col-reverse overflow-hidden rounded-t-md bg-primary-50"
                                    style={{
                                        height: `${total ? Math.max((total / maximum) * 100, 5) : 0}%`,
                                    }}
                                    title={`${month.label}: ${total} aktivitas`}
                                >
                                    {series.map((item) => {
                                        const value = month[item.key];
                                        if (!value || !total) return null;
                                        return (
                                            <div
                                                key={item.key}
                                                className={item.color}
                                                style={{
                                                    height: `${(value / total) * 100}%`,
                                                }}
                                            />
                                        );
                                    })}
                                </div>
                            </div>
                            <span className="text-[10px] text-text-secondary">
                                {month.label}
                            </span>
                        </div>
                    );
                })}
            </div>
            <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-primary-100 pt-4">
                {series.map((item) => (
                    <span
                        key={item.key}
                        className="inline-flex items-center gap-1.5 text-[10px] text-text-secondary"
                    >
                        <span className={`size-2 rounded-full ${item.color}`} />
                        {item.label}
                    </span>
                ))}
            </div>
        </section>
    );
}

function EmptyReport({
    loading,
    error,
    noRows,
}: {
    loading: boolean;
    error?: SourceIssue;
    noRows: boolean;
}) {
    if (loading) {
        return (
            <p className="px-5 py-12 text-center text-sm text-neutral-500">
                Memuat data laporan...
            </p>
        );
    }
    if (error) {
        return (
            <div
                role={error.restricted ? 'status' : 'alert'}
                className={`m-5 rounded-xl border p-4 text-sm ${
                    error.restricted
                        ? 'border-amber-200 bg-amber-50 text-amber-800'
                        : 'border-red-200 bg-red-50 text-red-700'
                }`}
            >
                {error.message}
            </div>
        );
    }
    if (noRows) {
        return (
            <p className="px-5 py-12 text-center text-sm text-neutral-500">
                Tidak ada data yang cocok dengan pencarian atau periode ini.
            </p>
        );
    }
    return null;
}

export default function ReportDashboard({
    initialTab = 'overview',
}: {
    initialTab?: ReportTab;
}) {
    const { props } = usePage<{
        auth: { user: { role: string } | null };
    }>();
    const role = props.auth.user?.role ?? '';
    const isManager = role === 'admin' || role === 'pengelola';
    const isAdmin = role === 'admin';
    const [activeTab, setActiveTab] = useState<ReportTab>(initialTab);
    const [reportData, setReportData] = useState<ReportData>(emptyData);
    const [activityReport, setActivityReport] =
        useState<ActivityReport>(emptyActivityReport);
    const [activityIssue, setActivityIssue] = useState<SourceIssue>();
    const [activityLoading, setActivityLoading] = useState(false);
    const [sourceIssues, setSourceIssues] = useState<
        Partial<Record<SourceKey, SourceIssue>>
    >({});
    const [loading, setLoading] = useState(true);
    const [reloadKey, setReloadKey] = useState(0);
    const [dataScope, setDataScope] = useState<'mine' | 'all'>(
        isManager ? 'all' : 'mine',
    );
    const [search, setSearch] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [page, setPage] = useState(1);
    const [viewMode, setViewMode] = useState<'table' | 'card'>('card');

    useEffect(() => {
        setActiveTab(initialTab);
        setPage(1);
    }, [initialTab]);

    useEffect(() => {
        let active = true;
        setLoading(true);
        setSourceIssues({});

        const scope = isManager && dataScope === 'all' ? '?scope=all' : '';
        const usersRequest = isAdmin
            ? loadSource(
                  managementRequest<{ users: ReportUser[] }>(
                      '/api/admin/users',
                  ),
                  (response) => response.users,
                  'Data pengguna tidak valid.',
              )
            : noAccess<ReportUser>(
                  'Laporan pengguna hanya tersedia untuk admin.',
              );
        const organizationsRequest = isAdmin
            ? loadSource(
                  managementRequest<{
                      organizations: ReportOrganization[];
                  }>('/api/admin/organizations'),
                  (response) => response.organizations,
                  'Data organisasi tidak valid.',
              )
            : noAccess<ReportOrganization>(
                  'Laporan organisasi hanya tersedia untuk admin.',
              );
        const locationsRequest = isAdmin
            ? loadSource(
                  managementRequest<{ locations: ReportLocation[] }>(
                      '/api/admin/locations',
                  ),
                  (response) => response.locations,
                  'Data lokasi tidak valid.',
              )
            : noAccess<ReportLocation>(
                  'Laporan lokasi terperinci hanya tersedia untuk admin.',
              );
        Promise.all([
            loadSource(
                managementRequest<{ assets: ReportAsset[] }>(
                    '/api/catalog/assets',
                ),
                (response) => response.assets,
                'Data aset tidak valid.',
            ),
            loadSource(
                managementRequest<{ borrowings: ReportBorrowing[] }>(
                    `/api/borrowings${scope}`,
                ),
                (response) => response.borrowings,
                'Data peminjaman tidak valid.',
            ),
            loadSource(
                managementRequest<{ returns: ReportReturn[] }>(
                    `/api/returns${scope}`,
                ),
                (response) => response.returns,
                'Data pengembalian tidak valid.',
            ),
            loadSource(
                managementRequest<{ complaints: ReportComplaint[] }>(
                    '/api/complaints',
                ),
                (response) => response.complaints,
                'Data pengaduan pemeliharaan tidak valid.',
            ),
            usersRequest,
            organizationsRequest,
            locationsRequest,
        ]).then(
            ([
                assets,
                borrowings,
                returns,
                complaints,
                users,
                organizations,
                locations,
            ]) => {
                if (!active) return;
                setReportData({
                    assets: assets.data,
                    borrowings: borrowings.data,
                    returns: returns.data,
                    complaints: complaints.data,
                    users: users.data,
                    organizations: organizations.data,
                    locations: locations.data,
                });
                setSourceIssues({
                    ...(assets.issue ? { assets: assets.issue } : {}),
                    ...(borrowings.issue
                        ? { borrowings: borrowings.issue }
                        : {}),
                    ...(returns.issue ? { returns: returns.issue } : {}),
                    ...(complaints.issue
                        ? { complaints: complaints.issue }
                        : {}),
                    ...(users.issue ? { users: users.issue } : {}),
                    ...(organizations.issue
                        ? { organizations: organizations.issue }
                        : {}),
                    ...(locations.issue
                        ? { locations: locations.issue }
                        : {}),
                });
            },
        ).finally(() => {
            if (active) setLoading(false);
        });

        return () => {
            active = false;
        };
    }, [dataScope, isAdmin, isManager, reloadKey]);

    useEffect(() => {
        let active = true;
        if (!isAdmin) {
            setActivityReport(emptyActivityReport);
            setActivityIssue(undefined);
            setActivityLoading(false);
            return () => {
                active = false;
            };
        }

        const query = new URLSearchParams();
        if (startDate) query.set('from', startDate);
        if (endDate) query.set('to', endDate);
        setActivityLoading(true);
        setActivityIssue(undefined);
        managementRequest<ActivityReport>(
            `/api/activity-logs/report?${query.toString()}`,
        )
            .then((report) => {
                if (active) setActivityReport(report);
            })
            .catch((error: unknown) => {
                if (!active) return;
                setActivityReport(emptyActivityReport);
                setActivityIssue({
                    message: managementErrorMessage(error),
                    restricted: false,
                });
            })
            .finally(() => {
                if (active) setActivityLoading(false);
            });

        return () => {
            active = false;
        };
    }, [endDate, isAdmin, reloadKey, startDate]);

    const scopedData = useMemo<ReportData>(
        () => ({
            ...reportData,
            assets: reportData.assets.filter((item) =>
                inRange(
                    item.acquisitionDate || item.createdAt,
                    startDate,
                    endDate,
                ),
            ),
            borrowings: reportData.borrowings.filter((item) =>
                inRange(
                    item.borrowDate || item.submittedAt,
                    startDate,
                    endDate,
                ),
            ),
            returns: reportData.returns.filter((item) =>
                inRange(
                    item.returnDate || item.submittedAt,
                    startDate,
                    endDate,
                ),
            ),
            complaints: reportData.complaints.filter((item) =>
                inRange(item.reportedAt, startDate, endDate),
            ),
            users: reportData.users.filter((item) =>
                inRange(item.createdAt, startDate, endDate),
            ),
            organizations: reportData.organizations.filter((item) =>
                inRange(item.createdAt, startDate, endDate),
            ),
            locations: reportData.locations.filter((item) =>
                inRange(item.createdAt, startDate, endDate),
            ),
        }),
        [reportData, startDate, endDate],
    );

    const reportSections = useMemo<Record<ReportTab, ReportSection>>(() => {
        const assetColumns = columns(
            ['code', 'Kode aset'],
            ['name', 'Nama aset'],
            ['category', 'Kategori'],
            ['sourceCode', 'Kode barang/ruangan'],
            ['sourceName', 'Nama barang/ruangan'],
            ['sourceType', 'Jenis'],
            ['brand', 'Merek'],
            ['model', 'Model'],
            ['specification', 'Spesifikasi'],
            ['unit', 'Satuan'],
            ['roomNumber', 'Nomor ruangan'],
            ['floor', 'Lantai'],
            ['capacity', 'Kapasitas'],
            ['area', 'Luas'],
            ['facilities', 'Fasilitas'],
            ['condition', 'Kondisi'],
            ['status', 'Status aset'],
            ['quantity', 'Jumlah'],
            ['locationCode', 'Kode lokasi'],
            ['locationName', 'Lokasi'],
            ['locationType', 'Jenis lokasi'],
            ['address', 'Alamat lokasi'],
            ['locationArea', 'Area lokasi'],
            ['responsible', 'Penanggung jawab lokasi'],
            ['acquisitionDate', 'Tanggal perolehan'],
            ['price', 'Nilai perolehan'],
            ['fundingSource', 'Sumber dana'],
            ['description', 'Deskripsi aset'],
        );
        const assetRows = scopedData.assets.map((item) =>
            makeRow(item.id, item.acquisitionDate || item.createdAt, {
                code: item.code,
                name: item.name,
                category: item.category,
                sourceCode: item.source?.code,
                sourceName: item.source?.name,
                sourceType: item.source?.type,
                brand: item.source?.brand,
                model: item.source?.model,
                specification: item.source?.specification,
                unit: item.source?.unit,
                roomNumber: item.source?.roomNumber,
                floor: item.source?.floor,
                capacity: item.source?.capacity,
                area: item.source?.area,
                facilities: item.source?.facilities?.join(', '),
                condition: item.condition,
                status: item.status,
                quantity: item.quantity,
                locationCode: item.location?.code,
                locationName: item.location?.name,
                locationType: item.location?.type,
                address: item.location?.address,
                locationArea: item.location?.area,
                responsible: item.location?.responsible,
                acquisitionDate: formatDate(item.acquisitionDate),
                price: formatCurrency(item.price),
                fundingSource: item.fundingSource,
                description: item.description,
            }),
        );

        const borrowingColumns = columns(
            ['code', 'Nomor peminjaman'],
            ['borrower', 'Peminjam'],
            ['borrowerType', 'Jenis peminjam'],
            ['faculty', 'Fakultas'],
            ['studyProgram', 'Program studi'],
            ['organization', 'Organisasi'],
            ['assets', 'Aset dipinjam'],
            ['assetType', 'Jenis aset'],
            ['quantity', 'Jumlah'],
            ['borrowDate', 'Tanggal pinjam'],
            ['startTime', 'Jam mulai'],
            ['endDate', 'Tanggal selesai'],
            ['endTime', 'Jam selesai'],
            ['returnDate', 'Tanggal kembali'],
            ['approvalStatus', 'Status persetujuan'],
            ['purpose', 'Tujuan peminjaman'],
            ['usageLocation', 'Lokasi penggunaan'],
            ['participantCount', 'Jumlah peserta'],
            ['activityName', 'Nama kegiatan'],
            ['responsiblePerson', 'Penanggung jawab'],
            ['notes', 'Catatan'],
            ['date', 'Tanggal pengajuan'],
        );
        const borrowingRows = scopedData.borrowings.map((item) =>
            makeRow(item.id, item.submittedAt, {
                code: item.code,
                borrower: item.borrower,
                borrowerType: item.borrowerType,
                faculty: item.faculty,
                studyProgram: item.studyProgram,
                organization: item.organization,
                assets: joinAssets(item.assets, item.asset),
                assetType: item.assetType,
                quantity: item.quantity,
                borrowDate: formatDate(item.borrowDate),
                startTime: item.startTime,
                endDate: formatDate(item.endDate),
                endTime: item.endTime,
                returnDate: formatDate(item.returnDate),
                approvalStatus: item.approvalStatus,
                purpose: item.purpose,
                usageLocation: item.usageLocation,
                participantCount: item.participantCount,
                activityName: item.activityName,
                responsiblePerson: item.responsiblePerson,
                notes: item.notes,
                date: formatDate(item.submittedAt),
            }),
        );

        const returnColumns = columns(
            ['code', 'Nomor pengembalian'],
            ['borrowingCode', 'Nomor peminjaman'],
            ['borrower', 'Peminjam'],
            ['assets', 'Aset dikembalikan'],
            ['inspection', 'Hasil pemeriksaan'],
            ['inspectionNotes', 'Catatan pemeriksaan'],
            ['returnDate', 'Tanggal pengembalian'],
            ['submittedAt', 'Tanggal diajukan'],
            ['notes', 'Catatan pengembalian'],
        );
        const returnRows = scopedData.returns.map((item) =>
            makeRow(item.id, item.returnDate || item.submittedAt, {
                code: item.code,
                borrowingCode: item.borrowingCode,
                borrower: item.borrower,
                assets: joinAssets(item.assets, ''),
                inspection:
                    item.assets
                        .map(
                            (asset) =>
                                `${asset.name}: ${
                                    asset.inspectionCondition ||
                                    (asset.inspectedAt
                                        ? 'Sudah diperiksa'
                                        : 'Menunggu pemeriksaan')
                                }`,
                        )
                        .join('; ') || '-',
                inspectionStatus:
                    item.assets.length === 0
                        ? 'Belum ada data'
                        : item.assets.some(
                                (asset) =>
                                    !asset.inspectionCondition &&
                                    !asset.inspectedAt,
                            )
                          ? 'Menunggu pemeriksaan'
                          : 'Sudah diperiksa',
                inspectionCondition:
                    item.assets.find((asset) => asset.inspectionCondition)
                        ?.inspectionCondition ?? 'Belum dicatat',
                inspectionNotes: item.assets
                    .map(
                        (asset) =>
                            asset.inspectionNotes &&
                            `${asset.name}: ${asset.inspectionNotes}`,
                    )
                    .filter(Boolean)
                    .join('; '),
                returnDate: formatDate(item.returnDate),
                submittedAt: formatDate(item.submittedAt),
                notes: item.notes,
            }),
        );

        const damageColumns = columns(
            ['code', 'Nomor laporan'],
            ['assetCode', 'Kode aset'],
            ['assetName', 'Nama aset'],
            ['category', 'Kategori'],
            ['location', 'Lokasi'],
            ['title', 'Judul kerusakan'],
            ['description', 'Deskripsi kerusakan'],
            ['reporter', 'Pelapor'],
            ['condition', 'Kondisi saat dilaporkan'],
            ['priority', 'Prioritas'],
            ['status', 'Status'],
            ['handler', 'Penanggung jawab'],
            ['followUp', 'Tindak lanjut'],
            ['reportedAt', 'Tanggal laporan'],
            ['updatedAt', 'Terakhir diperbarui'],
        );
        const damageRows = scopedData.complaints.map((item) =>
            makeRow(item.id, item.reportedAt, {
                code: item.code,
                assetCode: item.assetCode,
                assetName: item.assetName,
                category: item.category,
                location: item.location,
                title: item.title,
                description: item.description,
                reporter: item.reporter,
                condition: item.conditionAtReport,
                priority: item.priority,
                status: item.status,
                handler: item.handler,
                followUp: item.followUp,
                reportedAt: formatDateTime(item.reportedAt),
                updatedAt: formatDateTime(item.updatedAt),
            }),
        );

        const activeMaintenance = scopedData.complaints.filter(
            (item) => item.status === 'Diproses',
        );
        const maintenanceColumns = columns(
            ['code', 'Nomor laporan'],
            ['assetCode', 'Kode aset'],
            ['assetName', 'Nama aset'],
            ['title', 'Laporan kerusakan'],
            ['description', 'Detail kerusakan'],
            ['priority', 'Prioritas'],
            ['reporter', 'Pelapor'],
            ['reportedAt', 'Tanggal laporan'],
            ['startDate', 'Tanggal mulai'],
            ['startTime', 'Jam mulai'],
            ['endDate', 'Tanggal akhir'],
            ['endTime', 'Jam akhir'],
            ['technician', 'Teknisi'],
            ['scheduleNotes', 'Catatan jadwal'],
            ['handler', 'Penanggung jawab'],
            ['followUp', 'Progres/tindak lanjut'],
            ['status', 'Status'],
        );
        const maintenanceRows = activeMaintenance.map((item) =>
            makeRow(
                item.id,
                item.maintenanceSchedule?.startDate || item.updatedAt,
                {
                    code: item.code,
                    assetCode: item.assetCode,
                    assetName: item.assetName,
                    title: item.title,
                    description: item.description,
                    priority: item.priority,
                    reporter: item.reporter,
                    reportedAt: formatDateTime(item.reportedAt),
                    startDate: formatDate(
                        item.maintenanceSchedule?.startDate ?? '',
                    ),
                    startTime: item.maintenanceSchedule?.startTime,
                    endDate: formatDate(
                        item.maintenanceSchedule?.endDate ?? '',
                    ),
                    endTime: item.maintenanceSchedule?.endTime,
                    technician: item.maintenanceSchedule?.technician,
                    scheduleNotes: item.maintenanceSchedule?.notes,
                    handler: item.handler,
                    followUp: item.followUp,
                    status: item.status,
                },
            ),
        );

        const userColumns = columns(
            ['name', 'Nama pengguna'],
            ['email', 'Email'],
            ['role', 'Role'],
            ['faculty', 'Fakultas'],
            ['studyProgram', 'Program studi'],
            ['unitName', 'Unit'],
            ['organization', 'Organisasi'],
            ['createdAt', 'Tanggal terdaftar'],
        );
        const userRows = scopedData.users.map((item) =>
            makeRow(item.id, item.createdAt, {
                name: item.name,
                email: item.email,
                role: item.role,
                faculty: item.faculty,
                studyProgram: item.studyProgram,
                unitName: item.unitName,
                organization: item.organizationName,
                createdAt: formatDate(item.createdAt),
            }),
        );

        const organizationColumns = columns(
            ['code', 'Kode organisasi'],
            ['name', 'Nama organisasi'],
            ['type', 'Jenis'],
            ['faculty', 'Fakultas/unit'],
            ['leader', 'Ketua'],
            ['memberCount', 'Jumlah anggota'],
            ['status', 'Status'],
            ['createdAt', 'Tanggal dibuat'],
        );
        const organizationRows = scopedData.organizations.map((item) =>
            makeRow(item.id, item.createdAt, {
                code: item.code,
                name: item.name,
                type: item.type,
                faculty: item.faculty,
                leader: item.leader,
                memberCount: item.memberCount,
                status: item.status,
                createdAt: formatDate(item.createdAt),
            }),
        );

        const locationColumns = columns(
            ['code', 'Kode lokasi'],
            ['name', 'Nama lokasi'],
            ['type', 'Jenis lokasi'],
            ['address', 'Alamat'],
            ['area', 'Area'],
            ['responsible', 'Penanggung jawab'],
            ['phone', 'Nomor telepon'],
            ['description', 'Deskripsi'],
            ['createdAt', 'Tanggal dibuat'],
        );
        const locationRows = scopedData.locations.map((item) =>
            makeRow(item.id, item.createdAt, {
                code: item.code,
                name: item.name,
                type: item.type,
                address: item.address,
                area: item.area,
                responsible: item.responsible,
                phone: item.phone,
                description: item.description,
                createdAt: formatDate(item.createdAt),
            }),
        );

        const recordCount = (key: SourceKey, value: number) =>
            sourceIssues[key]?.restricted
                ? 'Terbatas'
                : sourceIssues[key]
                  ? 'Gagal dimuat'
                  : value;
        const summaryRows = [
            makeRow('assets', '', {
                module: 'Aset',
                records: scopedData.assets.length,
                highlight: `${scopedData.assets.filter((item) => item.status === 'Tersedia').length} tersedia · ${scopedData.assets.filter((item) => item.status === 'Maintenance').length} maintenance`,
            }),
            makeRow('borrowings', '', {
                module: 'Peminjaman',
                records: scopedData.borrowings.length,
                highlight: `${scopedData.borrowings.filter((item) => item.approvalStatus === 'Menunggu Persetujuan').length} menunggu persetujuan`,
            }),
            makeRow('returns', '', {
                module: 'Pengembalian',
                records: scopedData.returns.length,
                highlight: `${scopedData.returns.filter((item) => item.assets.some((asset) => !asset.inspectedAt)).length} menunggu pemeriksaan`,
            }),
            makeRow('damages', '', {
                module: 'Laporan kerusakan',
                records: scopedData.complaints.length,
                highlight: `${scopedData.complaints.filter((item) => item.status === 'Menunggu').length} menunggu tindak lanjut`,
            }),
            makeRow('maintenance', '', {
                module: 'Pemeliharaan',
                records: scopedData.complaints.filter(
                    (item) => item.status === 'Diproses',
                ).length,
                highlight: 'Pengajuan dengan status Diproses',
            }),
            makeRow('users', '', {
                module: 'Pengguna',
                records: recordCount('users', userRows.length),
                highlight: `${scopedData.users.filter((item) => item.role === 'peminjam').length} peminjam`,
            }),
            makeRow('organizations', '', {
                module: 'Organisasi',
                records: recordCount('organizations', organizationRows.length),
                highlight: `${scopedData.organizations.filter((item) => item.status === 'Aktif').length} aktif`,
            }),
            makeRow('locations', '', {
                module: 'Lokasi',
                records: recordCount('locations', locationRows.length),
                highlight: 'Lokasi aset terdaftar',
            }),
        ];

        return {
            overview: section(
                'Ringkasan Laporan',
                'Statistik lintas menu untuk aset, transaksi, pemeliharaan, dan administrasi.',
                columns(
                    ['module', 'Menu'],
                    ['records', 'Jumlah data'],
                    ['highlight', 'Ringkasan status'],
                ),
                summaryRows,
            ),
            assets: section(
                'Laporan Aset',
                'Data katalog aset barang dan ruangan berikut sumber data, kondisi, status, lokasi, dan pengadaan.',
                assetColumns,
                assetRows,
            ),
            borrowings: section(
                'Laporan Peminjaman',
                `Riwayat peminjaman ${
                    dataScope === 'all' && isManager
                        ? 'seluruh pengguna'
                        : 'akun saya'
                } beserta status persetujuan dan rincian penggunaan.`,
                borrowingColumns,
                borrowingRows,
            ),
            returns: section(
                'Laporan Pengembalian',
                'Permintaan pengembalian aset beserta hasil dan progres pemeriksaan.',
                returnColumns,
                returnRows,
            ),
            damages: section(
                'Laporan Kerusakan',
                'Semua pengajuan kerusakan beserta status tindak lanjut dan informasi aset.',
                damageColumns,
                damageRows,
            ),
            maintenance: section(
                'Laporan Pemeliharaan',
                'Pengajuan aktif, jadwal mulai dan akhir, teknisi, catatan jadwal, dan tindak lanjut.',
                maintenanceColumns,
                maintenanceRows,
            ),
            users: section(
                'Laporan Pengguna',
                'Rekap akun, role, unit, dan tanggal pendaftaran.',
                userColumns,
                userRows,
            ),
            organizations: section(
                'Laporan Organisasi',
                'Rekap organisasi, unit, ketua, jumlah anggota, dan status.',
                organizationColumns,
                organizationRows,
            ),
            locations: section(
                'Laporan Lokasi',
                'Data lokasi penyimpanan dan penanggung jawab aset.',
                locationColumns,
                locationRows,
            ),
            activity: section(
                'Laporan Log Aktivitas',
                'Statistik mencakup seluruh log yang masih tersimpan. Tabel merinci 100 aktivitas terbaru.',
                columns(
                    ['actor', 'Pengguna'],
                    ['role', 'Role'],
                    ['action', 'Aksi'],
                    ['path', 'Rute'],
                    ['status', 'Kode HTTP'],
                    ['severity', 'Status'],
                    ['description', 'Detail'],
                    ['date', 'Waktu'],
                ),
                activityReport.logs.map((item) =>
                    makeRow(item.id, item.createdAt, {
                        actor: item.actorName,
                        role: item.actorRole,
                        action: item.method,
                        path: item.path,
                        status: item.statusCode,
                        severity: item.severity,
                        description: item.description,
                        date: formatDateTime(item.createdAt),
                    }),
                ),
            ),
        };
    }, [scopedData, dataScope, isManager, sourceIssues, activityReport]);

    const currentSection = reportSections[activeTab];
    const matchingRows = useMemo(() => {
        const keyword = search.trim().toLowerCase();
        if (!keyword) return currentSection.rows;
        return currentSection.rows.filter((row) =>
            Object.values(row.cells)
                .join(' ')
                .toLowerCase()
                .includes(keyword),
        );
    }, [currentSection, search]);
    const exportDisabled =
        loading ||
        (activeTab === 'activity' && activityLoading) ||
        matchingRows.length === 0;
    const totalPages = Math.max(1, Math.ceil(matchingRows.length / pageSize));
    const currentPage = Math.min(page, totalPages);
    const visibleRows = matchingRows.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize,
    );
    const selectedSource = sourceForTab[activeTab];
    const activeIssue =
        activeTab === 'activity'
            ? activityIssue
            : selectedSource
              ? sourceIssues[selectedSource]
              : undefined;
    const failedSources = Object.values(sourceIssues).filter(
        (issue) => issue && !issue.restricted,
    );
    if (activityIssue && !activityIssue.restricted && isAdmin) {
        failedSources.push(activityIssue);
    }
    const visibleTabs = isAdmin
        ? tabs
        : tabs.filter((tab) => tab.key !== 'activity');

    const months = useMemo(() => {
        const now = new Date();
        return Array.from({ length: 6 }, (_, index) => {
            const date = new Date(
                now.getFullYear(),
                now.getMonth() - (5 - index),
                1,
            );
            const monthKey = `${date.getFullYear()}-${String(
                date.getMonth() + 1,
            ).padStart(2, '0')}`;
            const matchesMonth = (value: string) =>
                dateKey(value).slice(0, 7) === monthKey;

            return {
                label: date.toLocaleDateString('id-ID', { month: 'short' }),
                borrowings: scopedData.borrowings.filter((item) =>
                    matchesMonth(item.submittedAt),
                ).length,
                returns: scopedData.returns.filter((item) =>
                    matchesMonth(item.submittedAt),
                ).length,
                complaints: scopedData.complaints.filter((item) =>
                    matchesMonth(item.reportedAt),
                ).length,
            };
        });
    }, [scopedData]);

    const countBy = (values: string[]) => {
        const counts = new Map<string, number>();
        values.forEach((value) =>
            counts.set(value, (counts.get(value) ?? 0) + 1),
        );
        return Array.from(counts, ([label, value]) => ({ label, value }));
    };
    const activityChartItems = (key: string) => {
        const values =
            key === 'method'
                ? activityReport.byMethod
                : key === 'severity'
                  ? activityReport.bySeverity
                  : key === 'path'
                    ? activityReport.byPath
                    : activityReport.byMonth;
        return values.map((item) => ({
            label:
                key === 'month' && /^\d{4}-\d{2}$/.test(item._id)
                    ? new Date(`${item._id}-01T00:00:00.000Z`).toLocaleDateString(
                          'id-ID',
                          { month: 'short', year: 'numeric' },
                      )
                    : item._id,
            value: item.count,
        }));
    };
    const assetStatuses = countBy(
        scopedData.assets.map((item) => item.status),
    );
    const borrowingStatuses = countBy(
        scopedData.borrowings.map((item) => item.approvalStatus),
    );
    const complaintStatuses = countBy(
        scopedData.complaints.map((item) => item.status),
    );

    const maintenanceCases = scopedData.complaints.filter(
        (item) => item.status === 'Diproses',
    );
    const stat = (label: string, value: number, icon: IconName) => ({
        label,
        value,
        icon,
    });
    const countSeverity = (value: string) =>
        activityReport.bySeverity.find((item) => item._id === value)?.count ??
        0;
    const statsByTab: Record<
        ReportTab,
        { label: string; value: number; icon: IconName }[]
    > = {
        overview: [
            stat('Total aset', scopedData.assets.length, 'package'),
            stat('Peminjaman', scopedData.borrowings.length, 'clipboard-list'),
            stat('Pengembalian', scopedData.returns.length, 'file-check'),
            stat('Laporan kerusakan', scopedData.complaints.length, 'alert-circle'),
        ],
        assets: [
            stat('Total aset', scopedData.assets.length, 'package'),
            stat(
                'Tersedia',
                scopedData.assets.filter((item) => item.status === 'Tersedia')
                    .length,
                'check-circle',
            ),
            stat(
                'Maintenance',
                scopedData.assets.filter((item) => item.status === 'Maintenance')
                    .length,
                'wrench',
            ),
            stat(
                'Rusak',
                scopedData.assets.filter((item) =>
                    item.condition.toLowerCase().includes('rusak'),
                ).length,
                'alert-circle',
            ),
        ],
        borrowings: [
            stat('Total pengajuan', scopedData.borrowings.length, 'clipboard-list'),
            stat(
                'Menunggu',
                scopedData.borrowings.filter(
                    (item) => item.approvalStatus === 'Menunggu Persetujuan',
                ).length,
                'clock',
            ),
            stat(
                'Disetujui',
                scopedData.borrowings.filter(
                    (item) => item.approvalStatus === 'Disetujui',
                ).length,
                'check-circle',
            ),
            stat(
                'Tidak disetujui',
                scopedData.borrowings.filter(
                    (item) =>
                        item.approvalStatus === 'Tidak Disetujui' ||
                        item.approvalStatus === 'Ditolak',
                ).length,
                'close',
            ),
        ],
        returns: [
            stat('Total pengembalian', scopedData.returns.length, 'file-check'),
            stat(
                'Menunggu pemeriksaan',
                scopedData.returns.filter((item) =>
                    item.assets.some((asset) => !asset.inspectedAt),
                ).length,
                'clock',
            ),
            stat(
                'Sudah diperiksa',
                scopedData.returns.filter(
                    (item) =>
                        item.assets.length > 0 &&
                        item.assets.every((asset) => Boolean(asset.inspectedAt)),
                ).length,
                'check-circle',
            ),
            stat(
                'Aset rusak',
                scopedData.returns.reduce(
                    (total, item) =>
                        total +
                        item.assets.filter((asset) =>
                            asset.inspectionCondition
                                ?.toLowerCase()
                                .includes('rusak'),
                        ).length,
                    0,
                ),
                'alert-circle',
            ),
        ],
        damages: [
            stat('Total laporan', scopedData.complaints.length, 'alert-circle'),
            stat(
                'Menunggu',
                scopedData.complaints.filter((item) => item.status === 'Menunggu')
                    .length,
                'clock',
            ),
            stat(
                'Diproses',
                maintenanceCases.length,
                'wrench',
            ),
            stat(
                'Selesai',
                scopedData.complaints.filter((item) => item.status === 'Selesai')
                    .length,
                'check-circle',
            ),
        ],
        maintenance: [
            stat(
                'Aset maintenance',
                scopedData.assets.filter((item) => item.status === 'Maintenance')
                    .length,
                'wrench',
            ),
            stat('Penanganan aktif', maintenanceCases.length, 'activity'),
            stat(
                'Terjadwal',
                maintenanceCases.filter((item) => item.maintenanceSchedule)
                    .length,
                'calendar',
            ),
            stat(
                'Selesai',
                scopedData.complaints.filter((item) => item.status === 'Selesai')
                    .length,
                'check-circle',
            ),
        ],
        users: [
            stat('Total pengguna', scopedData.users.length, 'users'),
            stat(
                'Administrator',
                scopedData.users.filter((item) => item.role === 'admin').length,
                'shield',
            ),
            stat(
                'Pengelola',
                scopedData.users.filter((item) => item.role === 'pengelola')
                    .length,
                'users',
            ),
            stat(
                'Peminjam',
                scopedData.users.filter((item) => item.role === 'peminjam')
                    .length,
                'user',
            ),
        ],
        organizations: [
            stat('Total organisasi', scopedData.organizations.length, 'building'),
            stat(
                'Aktif',
                scopedData.organizations.filter((item) => item.status === 'Aktif')
                    .length,
                'check-circle',
            ),
            stat(
                'Nonaktif',
                scopedData.organizations.filter((item) => item.status !== 'Aktif')
                    .length,
                'close',
            ),
            stat(
                'Total anggota',
                scopedData.organizations.reduce(
                    (total, item) => total + item.memberCount,
                    0,
                ),
                'users',
            ),
        ],
        locations: [
            stat('Total lokasi', scopedData.locations.length, 'map-pin'),
            stat(
                'Jenis lokasi',
                new Set(scopedData.locations.map((item) => item.type)).size,
                'building',
            ),
            stat(
                'Ada penanggung jawab',
                scopedData.locations.filter((item) => Boolean(item.responsible))
                    .length,
                'users',
            ),
            stat(
                'Area terdaftar',
                new Set(
                    scopedData.locations
                        .map((item) => item.area)
                        .filter(Boolean),
                ).size,
                'map-pin',
            ),
        ],
        activity: [
            stat('Total aktivitas', activityReport.total, 'history'),
            stat(
                'Berhasil',
                activityReport.total - activityReport.failures,
                'check-circle',
            ),
            stat('Permintaan gagal', activityReport.failures, 'alert-circle'),
            stat('Peringatan', countSeverity('warning'), 'alert-circle'),
        ],
    };
    const stats = statsByTab[activeTab];

    function exportReport(format: 'csv' | 'xls') {
        const rows = [
            currentSection.columns.map((column) => column.label),
            ...matchingRows.map((row) =>
                currentSection.columns.map(
                    (column) => row.cells[column.key] ?? '-',
                ),
            ),
        ];
        const filename = `laporan-${activeTab}-${dateKey(
            new Date().toISOString(),
        )}`;

        if (format === 'csv') {
            const csv = `\uFEFF${rows
                .map((row) => row.map(csvCell).join(','))
                .join('\r\n')}`;
            downloadFile(
                `${filename}.csv`,
                csv,
                'text/csv;charset=utf-8',
            );
            return;
        }

        const html = `<!doctype html><html><head><meta charset="utf-8"></head><body><table border="1"><thead><tr>${rows[0]
            .map((cell) => `<th>${escapeHtml(cell)}</th>`)
            .join('')}</tr></thead><tbody>${rows
            .slice(1)
            .map(
                (row) =>
                    `<tr>${row
                        .map((cell) => `<td>${escapeHtml(cell)}</td>`)
                        .join('')}</tr>`,
            )
            .join('')}</tbody></table></body></html>`;
        downloadFile(
            `${filename}.xls`,
            `\uFEFF${html}`,
            'application/vnd.ms-excel;charset=utf-8',
        );
    }

    const selectedTab = tabs.find((tab) => tab.key === activeTab) ?? tabs[0];

    return (
        <DashboardLayout>
            <style>{`
                @media print {
                    body * { visibility: hidden !important; }
                    #report-print-area,
                    #report-print-area * { visibility: visible !important; }
                    #report-print-area {
                        position: absolute !important;
                        left: 0 !important;
                        top: 0 !important;
                        width: 100% !important;
                        padding: 0 !important;
                    }
                    #report-print-area .report-print-hide { display: none !important; }
                    #report-print-area section,
                    #report-print-area article {
                        break-inside: avoid;
                        box-shadow: none !important;
                    }
                    #report-print-area table {
                        width: 100%;
                        border-collapse: collapse;
                        font-size: 9pt;
                    }
                    #report-print-area th,
                    #report-print-area td {
                        border: 1px solid #d4d4d4;
                        padding: 5px;
                    }
                }
            `}</style>
            <div id="report-print-area" className="w-full min-w-0 space-y-6">
                <AssetManagementBanner
                    title="Laporan Operasional."
                    description="Pantau dan unduh rekap aset, peminjaman, pengembalian, pengaduan, pemeliharaan, pengguna, organisasi, dan lokasi."
                    contextLabel="Pusat laporan"
                    icon="chart"
                    statusLabel={`${currentSection.rows.length.toLocaleString('id-ID')} data pada ${currentSection.label}`}
                    metrics={[
                        { label: 'Total aset', value: scopedData.assets.length },
                        {
                            label: 'Total transaksi',
                            value:
                                scopedData.borrowings.length +
                                scopedData.returns.length,
                        },
                    ]}
                />

                <DashboardMetricVisibility
                    alignActionsOnMobile
                    actions={
                        <div className="dashboard-mobile-filter-tools report-print-hide">
                            <label
                                className="activity-log-filter-control"
                                title="Tanggal mulai laporan"
                            >
                                <span className="sr-only">
                                    Tanggal mulai laporan
                                </span>
                                <Icon
                                    name="calendar-days"
                                    size={17}
                                    className={`activity-log-filter-icon ${startDate ? 'text-primary-600' : 'text-neutral-500'}`}
                                />
                                <input
                                    type="date"
                                    value={startDate}
                                    max={endDate || undefined}
                                    onChange={(event) => {
                                        setStartDate(event.target.value);
                                        setPage(1);
                                    }}
                                    aria-label="Tanggal mulai laporan"
                                    className="activity-log-filter-input rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-neutral-500"
                                />
                            </label>
                            <label
                                className="activity-log-filter-control"
                                title="Tanggal akhir laporan"
                            >
                                <span className="sr-only">
                                    Tanggal akhir laporan
                                </span>
                                <Icon
                                    name="calendar-days"
                                    size={17}
                                    className={`activity-log-filter-icon ${endDate ? 'text-primary-600' : 'text-neutral-500'}`}
                                />
                                <input
                                    type="date"
                                    value={endDate}
                                    min={startDate || undefined}
                                    onChange={(event) => {
                                        setEndDate(event.target.value);
                                        setPage(1);
                                    }}
                                    aria-label="Tanggal akhir laporan"
                                    className="activity-log-filter-input rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-neutral-500"
                                />
                            </label>
                            {isManager && (
                                <AccountScopeSelect
                                    value={dataScope}
                                    mobileOnly
                                    onChange={(value) => {
                                        setDataScope(value);
                                        setPage(1);
                                    }}
                                />
                            )}
                            <button
                                type="button"
                                aria-label="Ekspor CSV"
                                title="Ekspor CSV"
                                onClick={() => exportReport('csv')}
                                disabled={exportDisabled}
                                className="report-print-hide inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Icon name="file" size={16} />
                            </button>
                            <button
                                type="button"
                                aria-label="Ekspor Excel"
                                title="Ekspor Excel (.xls)"
                                onClick={() => exportReport('xls')}
                                disabled={exportDisabled}
                                className="report-print-hide inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Icon name="file-check" size={16} />
                            </button>
                            <button
                                type="button"
                                aria-label="Cetak atau simpan sebagai PDF"
                                title="Cetak / PDF"
                                onClick={() => window.print()}
                                disabled={loading}
                                className="report-print-hide inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-neutral-900 text-white transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Icon name="file-text" size={16} />
                            </button>
                            {(startDate || endDate) && (
                                <button
                                    type="button"
                                    aria-label="Hapus filter tanggal"
                                    title="Hapus filter tanggal"
                                    onClick={() => {
                                        setStartDate('');
                                        setEndDate('');
                                        setPage(1);
                                    }}
                                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-600 transition hover:bg-neutral-50"
                                >
                                    <Icon name="refresh-cw" size={16} />
                                </button>
                            )}
                        </div>
                    }
                >
                    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                        {stats.map((item, index) => (
                            <DashboardMetricCard
                                key={item.label}
                                label={item.label}
                                value={item.value}
                                icon={item.icon}
                                index={index}
                            />
                        ))}
                    </div>
                </DashboardMetricVisibility>

                {failedSources.length > 0 && (
                    <div
                        role="alert"
                        className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
                    >
                        <p>
                            Sebagian sumber laporan gagal dimuat. Buka tab
                            terkait untuk melihat detail.
                        </p>
                        <button
                            type="button"
                            onClick={() => setReloadKey((value) => value + 1)}
                            className="shrink-0 font-semibold underline underline-offset-2"
                        >
                            Muat ulang semua
                        </button>
                    </div>
                )}

                <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
                    <div
                        role="tablist"
                        aria-label="Kategori laporan"
                        className="report-print-hide flex gap-1 overflow-x-auto border-b border-neutral-200 p-2"
                    >
                        {visibleTabs.map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                role="tab"
                                aria-selected={activeTab === tab.key}
                                onClick={() => {
                                    setActiveTab(tab.key);
                                    setPage(1);
                                    setSearch('');
                                }}
                                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                                    activeTab === tab.key
                                        ? 'bg-neutral-900 text-white'
                                        : 'text-neutral-600 hover:bg-neutral-100'
                                }`}
                            >
                                <Icon name={tab.icon} size={15} />
                                {tab.label}
                                <span
                                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                                        activeTab === tab.key
                                            ? 'bg-white/15 text-white'
                                            : 'bg-neutral-100 text-neutral-600'
                                    }`}
                                >
                                    {reportSections[tab.key].rows.length}
                                </span>
                            </button>
                        ))}
                    </div>

                    <div className="border-b border-neutral-100 p-5">
                        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                            <div>
                                <h2 className="text-base font-bold text-neutral-900">
                                    {currentSection.label}
                                </h2>
                                <p className="mt-1 max-w-3xl text-sm leading-6 text-neutral-500">
                                    {currentSection.description}
                                </p>
                                <p className="mt-2 text-xs text-neutral-500">
                                    {matchingRows.length.toLocaleString('id-ID')}{' '}
                                    data sesuai filter
                                </p>
                            </div>
                            <div className="report-print-hide hidden flex-wrap gap-2 md:flex">
                                <button
                                    type="button"
                                    onClick={() => exportReport('csv')}
                                    disabled={exportDisabled}
                                    className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 px-3.5 py-2.5 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <Icon name="file" size={15} />
                                    Ekspor CSV
                                </button>
                                <button
                                    type="button"
                                    onClick={() => exportReport('xls')}
                                    disabled={exportDisabled}
                                    className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 px-3.5 py-2.5 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <Icon name="file-check" size={15} />
                                    Excel (.xls)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => window.print()}
                                    disabled={loading}
                                    className="inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <Icon name="file-text" size={15} />
                                    Cetak / PDF
                                </button>
                            </div>
                        </div>

                        <div className="report-print-hide activity-log-filters mt-5 grid gap-3 lg:grid-cols-[minmax(220px,1fr)_180px_180px_auto]">
                            <label className="activity-log-search relative block">
                                <span className="sr-only">
                                    Cari dalam laporan
                                </span>
                                <Icon
                                    name="search"
                                    size={16}
                                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
                                />
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(event) => {
                                        setSearch(event.target.value);
                                        setPage(1);
                                    }}
                                    placeholder="Cari data laporan..."
                                    className="w-full rounded-xl border border-neutral-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none focus:border-neutral-500"
                                />
                            </label>
                            <label
                                className="activity-log-filter-control activity-log-filter-in-search"
                                title="Tanggal mulai laporan"
                            >
                                <span className="sr-only">
                                    Tanggal mulai laporan
                                </span>
                                <Icon
                                    name="calendar-days"
                                    size={17}
                                    className={`activity-log-filter-icon ${startDate ? 'text-primary-600' : 'text-neutral-500'}`}
                                />
                                <input
                                    type="date"
                                    value={startDate}
                                    max={endDate || undefined}
                                    onChange={(event) => {
                                        setStartDate(event.target.value);
                                        setPage(1);
                                    }}
                                    aria-label="Tanggal mulai laporan"
                                    className="activity-log-filter-input rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-neutral-500"
                                />
                            </label>
                            <label
                                className="activity-log-filter-control activity-log-filter-in-search"
                                title="Tanggal akhir laporan"
                            >
                                <span className="sr-only">
                                    Tanggal akhir laporan
                                </span>
                                <Icon
                                    name="calendar-days"
                                    size={17}
                                    className={`activity-log-filter-icon ${endDate ? 'text-primary-600' : 'text-neutral-500'}`}
                                />
                                <input
                                    type="date"
                                    value={endDate}
                                    min={startDate || undefined}
                                    onChange={(event) => {
                                        setEndDate(event.target.value);
                                        setPage(1);
                                    }}
                                    aria-label="Tanggal akhir laporan"
                                    className="activity-log-filter-input rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-neutral-500"
                                />
                            </label>
                            {isManager && (
                                <div className="report-filter-in-search">
                                    <AccountScopeSelect
                                        value={dataScope}
                                        onChange={(value) => {
                                            setDataScope(value);
                                            setPage(1);
                                        }}
                                    />
                                </div>
                            )}
                        </div>

                        {(startDate || endDate) && (
                            <button
                                type="button"
                                onClick={() => {
                                    setStartDate('');
                                    setEndDate('');
                                    setPage(1);
                                }}
                                className="report-print-hide report-date-reset-in-search mt-3 text-xs font-semibold text-neutral-600 underline underline-offset-2"
                            >
                                Hapus filter tanggal
                            </button>
                        )}
                    </div>

                    {activeTab === 'overview' ? (
                        <div className="grid grid-cols-1 gap-5 p-5 xl:grid-cols-2">
                            <ReportBarChart
                                title="Status Aset"
                                description="Jumlah aset per status ketersediaan."
                                items={assetStatuses}
                            />
                            <ReportBarChart
                                title="Status Peminjaman"
                                description="Distribusi keputusan dan status pengajuan."
                                items={borrowingStatuses}
                            />
                            <ReportBarChart
                                title="Status Pengaduan"
                                description="Status pengajuan kerusakan dan pemeliharaan."
                                items={complaintStatuses}
                            />
                            <MonthlyActivityChart months={months} />
                            <div className="xl:col-span-2">
                                {loading ? (
                                    <EmptyReport loading noRows={false} />
                                ) : (
                                    <>
                                        <DataViewToggle
                                            value={viewMode}
                                            onChange={setViewMode}
                                        />
                                        <ReportTable
                                            section={currentSection}
                                            rows={visibleRows}
                                            page={currentPage}
                                            totalPages={totalPages}
                                            totalRows={matchingRows.length}
                                            viewMode={viewMode}
                                            onPageChange={setPage}
                                        />
                                    </>
                                )}
                            </div>
                        </div>
                    ) : activeIssue ? (
                        <div className="p-5">
                            <EmptyReport
                                loading={false}
                                error={activeIssue}
                                noRows
                            />
                            {!activeIssue.restricted && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        setReloadKey((value) => value + 1)
                                    }
                                    className="ml-5 mt-2 text-xs font-semibold text-neutral-700 underline underline-offset-2"
                                >
                                    Coba lagi
                                </button>
                            )}
                        </div>
                    ) : loading ||
                      (activeTab === 'activity' && activityLoading) ? (
                        <EmptyReport loading noRows={false} />
                    ) : (
                        <div className="space-y-5 p-5">
                            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                                {(activeTab === 'activity'
                                    ? sectionCharts.activity ?? []
                                    : sectionCharts[activeTab] ?? []
                                ).map((chart) => (
                                        <ReportBarChart
                                            key={chart.key}
                                            title={chart.title}
                                            description={chart.description}
                                            items={
                                                activeTab === 'activity'
                                                    ? activityChartItems(
                                                          chart.key,
                                                      )
                                                    : distributionForRows(
                                                          matchingRows,
                                                          chart.key,
                                                      )
                                            }
                                        />
                                    ))}
                            </div>
                            {visibleRows.length === 0 ? (
                                <EmptyReport loading={false} noRows />
                            ) : (
                                <>
                                    <DataViewToggle
                                        value={viewMode}
                                        onChange={setViewMode}
                                    />
                                    <ReportTable
                                        section={currentSection}
                                        rows={visibleRows}
                                        page={currentPage}
                                        totalPages={totalPages}
                                        totalRows={matchingRows.length}
                                        viewMode={viewMode}
                                        onPageChange={setPage}
                                    />
                                </>
                            )}
                        </div>
                    )}
                </section>
            </div>
        </DashboardLayout>
    );
}

function ReportTable({
    section: report,
    rows,
    page,
    totalPages,
    totalRows,
    viewMode,
    onPageChange,
}: {
    section: ReportSection;
    rows: ReportRow[];
    page: number;
    totalPages: number;
    totalRows: number;
    viewMode: 'table' | 'card';
    onPageChange: (page: number) => void;
}) {
    return (
        <div className="space-y-4">
            {viewMode === 'table' ? (
            <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left text-xs">
                <thead className="bg-neutral-50 text-[10px] uppercase tracking-wide text-neutral-500">
                    <tr>
                        {report.columns.map((column) => (
                            <th
                                key={column.key}
                                className="px-4 py-3 font-semibold"
                            >
                                {column.label}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                    {rows.map((row) => (
                        <tr
                            key={row.id}
                            className="align-top hover:bg-neutral-50/70"
                        >
                            {report.columns.map((column) => (
                                <td
                                    key={column.key}
                                    className="max-w-sm whitespace-pre-wrap px-4 py-3 leading-5 text-neutral-700"
                                >
                                    {column.key === 'condition' &&
                                    row.cells[column.key] ? (
                                        <StatusBadge
                                            status={String(
                                                row.cells[column.key],
                                            )}
                                        />
                                    ) : (
                                        row.cells[column.key] ?? '-'
                                    )}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
                </table>
            </div>
            ) : (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {rows.map((row) => (
                        <article
                            key={row.id}
                            className="space-y-3 rounded-xl border border-neutral-200 p-4"
                        >
                            <h3 className="font-semibold text-neutral-900">
                                {row.cells[report.columns[0].key] ?? '-'}
                            </h3>
                            <dl className="space-y-3 border-t border-neutral-100 pt-3">
                                {report.columns.slice(1).map((column) => (
                                    <div
                                        key={column.key}
                                        className="flex items-start justify-between gap-3 text-xs"
                                    >
                                        <dt className="text-neutral-500">
                                            {column.label}
                                        </dt>
                                        <dd className="max-w-[65%] whitespace-pre-wrap text-right font-medium leading-5 text-neutral-800">
                                            {column.key === 'condition' &&
                                            row.cells[column.key] ? (
                                                <StatusBadge
                                                    status={String(
                                                        row.cells[column.key],
                                                    )}
                                                />
                                            ) : (
                                                row.cells[column.key] ?? '-'
                                            )}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        </article>
                    ))}
                </div>
            )}
            <div className="report-print-hide flex flex-col gap-3 border-t border-neutral-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-neutral-500">
                    Menampilkan {(page - 1) * pageSize + 1}–
                    {Math.min(page * pageSize, totalRows)} dari {totalRows}{' '}
                    data.
                </p>
                <Pagination
                    page={page}
                    totalPages={totalPages}
                    onChange={onPageChange}
                />
            </div>
        </div>
    );
}