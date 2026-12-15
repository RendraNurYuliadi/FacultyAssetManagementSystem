import { useEffect, useMemo, useState, type FormEvent } from 'react';
import DashboardLayout from '@/components/layouts/DashboardLayout';
import FallbackImage from '@/components/FallbackImage';
import Icon from '@/components/Icon';
import AssetManagementBanner from '@/components/dashboard/AssetManagementBanner';
import DashboardMetricCard from '@/components/dashboard/DashboardMetricCard';
import DashboardMetricVisibility from '@/components/dashboard/DashboardMetricVisibility';
import CrudActionButton from '@/components/dashboard/CrudActionButton';
import DataViewToggle from '@/components/dashboard/DataViewToggle';
import StatusBadge from '@/components/dashboard/StatusBadge';
import Pagination from '@/components/Pagination';
import StatusFilterSelect from '@/components/dashboard/StatusFilterSelect';
import {
    managementErrorMessage,
    managementRequest,
} from '@/lib/management-client';

type ApprovalDecision = 'Disetujui' | 'Tidak Disetujui';
type ApprovalStatus =
    | ApprovalDecision
    | 'Menunggu Persetujuan'
    | 'Dibatalkan';
type BorrowingAsset = {
    id: string;
    code: string;
    name: string;
    type: 'Barang' | 'Ruangan';
    image: string;
    location: string;
    condition: string;
    availableQuantity: number;
    summary: string;
    quantity: number;
};

type LoanRequest = {
    id: string;
    code: string;
    borrower: string;
    identity: string;
    borrowerType: string;
    phone: string;
    email: string;
    faculty: string;
    studyProgram: string;
    position: string;
    address: string;
    organization: string;
    borrowingCategory: string;
    assets: BorrowingAsset[];
    asset: string;
    assetType: 'Barang' | 'Ruangan' | 'Campuran';
    quantity: number;
    purpose: string;
    usageLocation: string;
    participantCount: string;
    borrowDate: string;
    startTime: string;
    endDate: string;
    endTime: string;
    returnDate: string;
    submittedAt: string;
    reviewedAt?: string;
    approvalStatus: ApprovalStatus;
    activityName: string;
    activityPosition: string;
    responsiblePerson: string;
    responsiblePhone: string;
    notes: string;
    documents: Record<string, string>;
};

const PER_PAGE = 5;
const inputClass =
    'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-500 focus:ring-2 focus:ring-neutral-100';

const formatDate = (value: string) =>
    value
        ? new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
          })
        : '-';

function LoanStatusBadge({ status }: { status: LoanRequest['approvalStatus'] }) {
    return <StatusBadge status={status} />;
}

function Field({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) {
    return (
        <div className="space-y-1.5">
            <p className="text-xs font-semibold text-neutral-500">{label}</p>
            <div className="text-sm font-medium text-neutral-900">
                {children || '-'}
            </div>
        </div>
    );
}

function assetDescription(request: LoanRequest) {
    return (
        request.assets
            ?.map(
                (asset) =>
                    `${asset.name} (${asset.quantity} ${
                        asset.type === 'Barang' ? 'unit' : 'ruangan'
                    })`,
            )
            .join(', ') || request.asset
    );
}

export default function PersetujuanPeminjaman() {
    const [requests, setRequests] = useState<LoanRequest[]>([]);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('Semua Status');
    const [currentPage, setCurrentPage] = useState(1);
    const [viewMode, setViewMode] = useState<'table' | 'card'>('card');
    const [selectedRequest, setSelectedRequest] =
        useState<LoanRequest | null>(null);
    const [actionType, setActionType] = useState<ApprovalDecision | null>(
        null,
    );
    const [dataLoading, setDataLoading] = useState(true);
    const [savingDecision, setSavingDecision] = useState(false);
    const [error, setError] = useState('');
    const [actionError, setActionError] = useState('');
    const [notice, setNotice] = useState('');
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let active = true;
        managementRequest<{ borrowings: LoanRequest[] }>(
            '/api/borrowings/approval',
        )
            .then((response) => {
                if (!Array.isArray(response.borrowings)) {
                    throw new Error('Data persetujuan peminjaman tidak valid.');
                }
                if (active) {
                    setRequests(response.borrowings);
                    setError('');
                }
            })
            .catch((requestError: unknown) => {
                if (active) setError(managementErrorMessage(requestError));
            })
            .finally(() => {
                if (active) setDataLoading(false);
            });

        return () => {
            active = false;
        };
    }, [reloadKey]);

    const filteredRequests = useMemo(() => {
        const keyword = search.toLowerCase().trim();
        return requests.filter(
            (request) =>
                (statusFilter === 'Semua Status' ||
                    request.approvalStatus === statusFilter) &&
                (request.code.toLowerCase().includes(keyword) ||
                    request.borrower.toLowerCase().includes(keyword) ||
                    request.identity.toLowerCase().includes(keyword) ||
                    assetDescription(request).toLowerCase().includes(keyword)),
        );
    }, [requests, search, statusFilter]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredRequests.length / PER_PAGE),
    );
    const safeCurrentPage = Math.min(currentPage, totalPages);
    const paginatedRequests = filteredRequests.slice(
        (safeCurrentPage - 1) * PER_PAGE,
        safeCurrentPage * PER_PAGE,
    );
    const pendingRequests = requests.filter(
        (request) => request.approvalStatus === 'Menunggu Persetujuan',
    );
    const pendingAssetQuantity = pendingRequests.reduce(
        (total, request) => total + request.quantity,
        0,
    );

    function openAction(
        request: LoanRequest,
        action: ApprovalDecision,
    ) {
        setSelectedRequest(request);
        setActionType(action);
        setActionError('');
    }

    function closeDetail() {
        setSelectedRequest(null);
        setActionType(null);
        setActionError('');
    }

    async function submitAction(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!selectedRequest || !actionType) return;

        setSavingDecision(true);
        setActionError('');
        try {
            await managementRequest<{ borrowing: LoanRequest }>(
                `/api/borrowings/${encodeURIComponent(selectedRequest.id)}`,
                {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ approvalStatus: actionType }),
                },
            );
            setRequests((previous) =>
                previous.map((item) =>
                    item.id === selectedRequest.id
                        ? { ...item, approvalStatus: actionType }
                        : item,
                ),
            );
            setDataLoading(true);
            setReloadKey((key) => key + 1);
            setNotice(
                actionType === 'Disetujui'
                    ? 'Pengajuan berhasil disetujui.'
                    : 'Pengajuan berhasil ditolak.',
            );
            setSelectedRequest(null);
            setActionType(null);
        } catch (requestError: unknown) {
            setActionError(managementErrorMessage(requestError));
        } finally {
            setSavingDecision(false);
        }
    }

    const metrics = [
        {
            label: 'Menunggu Persetujuan',
            value: pendingRequests.length,
            icon: 'clock' as const,
        },
        {
            label: 'Jumlah Aset Menunggu',
            value: pendingAssetQuantity,
            icon: 'package' as const,
        },
    ];

    return (
        <DashboardLayout>
            <div className="w-full min-w-0 space-y-6">
                <AssetManagementBanner
                    title="Persetujuan Peminjaman."
                    description="Tinjau pengajuan dari peminjam, lalu setujui atau tolak permohonan."
                    contextLabel="Administrasi peminjaman"
                    icon="clipboard-check"
                    statusLabel="Data seluruh pengguna terpantau"
                    metrics={[
                        {
                            label: 'Menunggu keputusan',
                            value: pendingRequests.length,
                        },
                        {
                            label: 'Aset menunggu persetujuan',
                            value: pendingAssetQuantity,
                        },
                    ]}
                />

                <DashboardMetricVisibility
                    alignActionsOnMobile
                    actions={
                        <div className="dashboard-mobile-filter-tools">
                            <StatusFilterSelect
                                value={statusFilter}
                                onChange={(value) => {
                                    setStatusFilter(value);
                                    setCurrentPage(1);
                                }}
                                className={inputClass}
                                allValue="Semua Status"
                                mobileOnly
                            >
                                <option>Semua Status</option>
                                <option>Menunggu Persetujuan</option>
                                <option>Disetujui</option>
                                <option>Tidak Disetujui</option>
                                <option>Dibatalkan</option>
                            </StatusFilterSelect>
                        </div>
                    }
                >
                    <div className="grid grid-cols-2 gap-3">
                        {metrics.map((metric, index) => (
                            <DashboardMetricCard
                                key={metric.label}
                                label={metric.label}
                                value={metric.value}
                                icon={metric.icon}
                                index={index}
                            />
                        ))}
                    </div>
                </DashboardMetricVisibility>

                {notice && (
                    <div
                        role="status"
                        className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
                    >
                        {notice}
                        <button
                            type="button"
                            onClick={() => setNotice('')}
                            aria-label="Tutup notifikasi"
                        >
                            <Icon name="x" size={16} />
                        </button>
                    </div>
                )}

                {error && (
                    <div
                        role="alert"
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-white p-4 text-sm text-neutral-700"
                    >
                        <span>Daftar pengajuan gagal dimuat: {error}</span>
                        <button
                            type="button"
                            onClick={() => {
                                setDataLoading(true);
                                setError('');
                                setReloadKey((key) => key + 1);
                            }}
                            className="rounded-lg border border-neutral-200 px-3 py-2 text-xs font-medium hover:bg-neutral-50"
                        >
                            Coba lagi
                        </button>
                    </div>
                )}

                <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
                    <div className="flex flex-col gap-4 border-b border-neutral-100 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <h2 className="font-bold text-neutral-900">
                                Data Peminjaman
                            </h2>
                            <p className="mt-1 text-xs text-neutral-500">
                                {requests.length} data peminjaman,{' '}
                                {pendingRequests.length} menunggu keputusan.
                            </p>
                        </div>
                        <div className="flex flex-col gap-3 sm:flex-row">
                            <div className="relative">
                                <span className="absolute top-1/2 left-3 -translate-y-1/2 text-neutral-400">
                                    <Icon name="search" size={16} />
                                </span>
                                <input
                                    value={search}
                                    onChange={(event) => {
                                        setSearch(event.target.value);
                                        setCurrentPage(1);
                                    }}
                                    placeholder="Cari peminjam, kode, aset..."
                                    className={`${inputClass} pl-9 sm:w-80`}
                                />
                            </div>
                            <div className="dashboard-mobile-filter-in-search">
                                <StatusFilterSelect
                                    value={statusFilter}
                                    onChange={(value) => {
                                        setStatusFilter(value);
                                        setCurrentPage(1);
                                    }}
                                    className={`${inputClass} sm:w-56`}
                                    allValue="Semua Status"
                                >
                                    <option>Semua Status</option>
                                    <option>Menunggu Persetujuan</option>
                                    <option>Disetujui</option>
                                    <option>Tidak Disetujui</option>
                                    <option>Dibatalkan</option>
                                </StatusFilterSelect>
                            </div>
                        </div>
                    </div>

                    <DataViewToggle
                        value={viewMode}
                        onChange={setViewMode}
                    />
                    {viewMode === 'table' ? (
                    <div className="overflow-x-auto">
                        <table className="dashboard-table-sticky-actions w-full min-w-[1000px] text-left text-sm">
                            <thead className="bg-neutral-50 text-xs text-neutral-500">
                                <tr>
                                    <th className="px-5 py-4 font-semibold">
                                        Kode Pengajuan
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Peminjam
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Aset
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Tanggal Peminjaman
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Tanggal Pengembalian
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Status Persetujuan
                                    </th>
                                    <th className="dashboard-table-action-cell dashboard-table-action-header px-5 py-4 text-right font-semibold">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-100">
                                {paginatedRequests.map((request) => (
                                    <tr
                                        key={request.id}
                                        className="transition hover:bg-neutral-50/70"
                                    >
                                        <td className="px-5 py-4">
                                            <p className="font-semibold text-neutral-900">
                                                {request.code}
                                            </p>
                                            <p className="mt-1 text-xs text-neutral-400">
                                                Diajukan{' '}
                                                {formatDate(request.submittedAt)}
                                            </p>
                                        </td>
                                        <td className="px-5 py-4">
                                            <p className="font-semibold text-neutral-900">
                                                {request.borrower}
                                            </p>
                                            <p className="mt-1 text-xs text-neutral-400">
                                                {request.identity}
                                            </p>
                                        </td>
                                        <td className="max-w-72 px-5 py-4">
                                            <p className="font-medium text-neutral-800">
                                                {assetDescription(request)}
                                            </p>
                                            <p className="mt-1 text-xs text-neutral-400">
                                                {request.quantity} aset
                                            </p>
                                        </td>
                                        <td className="px-5 py-4 text-xs text-neutral-600">
                                            {formatDate(request.borrowDate)}
                                        </td>
                                        <td className="px-5 py-4 text-xs text-neutral-600">
                                            {formatDate(request.returnDate)}
                                        </td>
                                        <td className="px-5 py-4">
                                            <LoanStatusBadge
                                                status={request.approvalStatus}
                                            />
                                        </td>
                                        <td className="dashboard-table-action-cell px-5 py-4">
                                            <div className="flex flex-wrap justify-end gap-2">
                                                <CrudActionButton
                                                    label="Detail"
                                                    icon="eye"
                                                    tone="info"
                                                    onClick={() =>
                                                        setSelectedRequest(
                                                            request,
                                                        )
                                                    }
                                                />
                                                <CrudActionButton
                                                    label="Setujui"
                                                    icon="check"
                                                    tone="success"
                                                    onClick={() =>
                                                        openAction(
                                                            request,
                                                            'Disetujui',
                                                        )
                                                    }
                                                    disabled={
                                                        request.approvalStatus !==
                                                            'Menunggu Persetujuan' ||
                                                        savingDecision
                                                    }
                                                />
                                                <CrudActionButton
                                                    label="Tolak"
                                                    icon="x"
                                                    tone="danger"
                                                    onClick={() =>
                                                        openAction(
                                                            request,
                                                            'Tidak Disetujui',
                                                        )
                                                    }
                                                    disabled={
                                                        request.approvalStatus !==
                                                            'Menunggu Persetujuan' ||
                                                        savingDecision
                                                    }
                                                />
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {dataLoading && (
                                    <tr>
                                        <td
                                            colSpan={7}
                                            className="px-5 py-14 text-center text-sm text-neutral-500"
                                        >
                                            Memuat pengajuan...
                                        </td>
                                    </tr>
                                )}
                                {!dataLoading &&
                                    !error &&
                                    paginatedRequests.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={7}
                                                className="px-5 py-14 text-center"
                                            >
                                                <Icon
                                                    name="clipboard-list"
                                                    size={30}
                                                    className="mx-auto mb-3 text-neutral-300"
                                                />
                                                <p className="font-semibold text-neutral-700">
                                                    {requests.length
                                                        ? 'Pengajuan tidak ditemukan'
                                                        : 'Belum ada data peminjaman'}
                                                </p>
                                                <p className="mt-1 text-xs text-neutral-400">
                                                    {requests.length
                                                        ? 'Coba ubah kata kunci pencarian.'
                                                        : 'Pengajuan peminjaman dari semua pengguna akan muncul di sini.'}
                                                </p>
                                            </td>
                                        </tr>
                                    )}
                            </tbody>
                        </table>
                    </div>
                    ) : (
                        <div className="grid gap-3 p-5 sm:grid-cols-2">
                            {dataLoading ? (
                                <p className="col-span-full py-10 text-center text-sm text-neutral-500">
                                    Memuat pengajuan...
                                </p>
                            ) : paginatedRequests.length ? (
                                paginatedRequests.map((request) => (
                                    <article
                                        key={request.id}
                                        className="space-y-4 rounded-xl border border-neutral-200 p-4"
                                    >
                                        <div className="relative h-32 overflow-hidden rounded-lg bg-neutral-100 sm:h-40">
                                            <FallbackImage
                                                src={
                                                    request.assets[0]?.image ??
                                                    ''
                                                }
                                                fallback="asset"
                                                alt={
                                                    request.assets[0]?.name ??
                                                    request.asset
                                                }
                                                className="h-full w-full object-cover"
                                            />
                                            {request.assets.length > 1 && (
                                                <span className="absolute bottom-2 right-2 rounded-lg bg-black/60 px-2 py-1 text-[11px] font-medium text-white backdrop-blur">
                                                    {request.assets.length}{' '}
                                                    aset
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <p className="font-semibold text-neutral-900">
                                                    {request.code}
                                                </p>
                                                <p className="mt-1 text-xs text-neutral-500">
                                                    Diajukan {formatDate(request.submittedAt)}
                                                </p>
                                            </div>
                                            <LoanStatusBadge
                                                status={request.approvalStatus}
                                            />
                                        </div>
                                        <div className="grid gap-3 text-sm sm:grid-cols-2">
                                            <Field label="Peminjam">
                                                {request.borrower}
                                                <span className="block text-xs font-normal text-neutral-500">
                                                    {request.identity}
                                                </span>
                                            </Field>
                                            <Field label="Aset">
                                                {assetDescription(request)}
                                                <span className="block text-xs font-normal text-neutral-500">
                                                    {request.quantity} aset
                                                </span>
                                            </Field>
                                            <Field label="Tanggal peminjaman">
                                                {formatDate(request.borrowDate)}
                                            </Field>
                                            <Field label="Tanggal pengembalian">
                                                {formatDate(request.returnDate)}
                                            </Field>
                                        </div>
                                        <div className="flex flex-wrap justify-end gap-2 border-t border-neutral-100 pt-3">
                                            <CrudActionButton
                                                label="Detail"
                                                icon="eye"
                                                tone="info"
                                                onClick={() => setSelectedRequest(request)}
                                            />
                                            <CrudActionButton
                                                label="Setujui"
                                                icon="check"
                                                tone="success"
                                                onClick={() => openAction(request, 'Disetujui')}
                                                disabled={
                                                    request.approvalStatus !==
                                                        'Menunggu Persetujuan' ||
                                                    savingDecision
                                                }
                                            />
                                            <CrudActionButton
                                                label="Tolak"
                                                icon="x"
                                                tone="danger"
                                                onClick={() => openAction(request, 'Tidak Disetujui')}
                                                disabled={
                                                    request.approvalStatus !==
                                                        'Menunggu Persetujuan' ||
                                                    savingDecision
                                                }
                                            />
                                        </div>
                                    </article>
                                ))
                            ) : (
                                <p className="col-span-full py-10 text-center text-sm text-neutral-500">
                                    {requests.length
                                        ? 'Pengajuan tidak ditemukan.'
                                        : 'Belum ada data peminjaman.'}
                                </p>
                            )}
                        </div>
                    )}

                    <div className="flex flex-col gap-3 border-t border-neutral-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs text-neutral-500">
                            Menampilkan{' '}
                            {filteredRequests.length
                                ? (safeCurrentPage - 1) * PER_PAGE + 1
                                : 0}{' '}
                            -{' '}
                            {Math.min(
                                safeCurrentPage * PER_PAGE,
                                filteredRequests.length,
                            )}{' '}
                            dari {filteredRequests.length} pengajuan
                        </p>
                        <Pagination
                            page={safeCurrentPage}
                            totalPages={totalPages}
                            onChange={setCurrentPage}
                        />
                    </div>
                </section>

            </div>

            {selectedRequest && !actionType && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-6"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) closeDetail();
                    }}
                >
                    <div className="mobile-standard-detail-dialog flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                        <div className="sticky top-0 z-10 flex shrink-0 items-center justify-between border-b border-neutral-100 bg-white px-5 py-4 sm:px-7">
                            <div>
                                <h2 className="text-lg font-bold text-neutral-950">
                                    Detail Peminjaman
                                </h2>
                                <p className="mt-1 text-xs text-neutral-500">
                                    {selectedRequest.code}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={closeDetail}
                                className="rounded-xl p-2 text-neutral-500 hover:bg-neutral-100"
                                aria-label="Tutup detail"
                            >
                                <Icon name="x" size={20} />
                            </button>
                        </div>
                        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5 sm:p-7">
                            <div className="grid grid-cols-1 gap-4 rounded-xl bg-neutral-50 p-4 sm:grid-cols-2">
                                <div>
                                    <p className="text-xs text-neutral-400">
                                        Status Persetujuan
                                    </p>
                                    <div className="mt-2">
                                        <LoanStatusBadge
                                            status={selectedRequest.approvalStatus}
                                        />
                                    </div>
                                </div>
                                <div className="sm:text-right">
                                    <p className="text-xs text-neutral-400">
                                        Tanggal Pengajuan
                                    </p>
                                    <p className="mt-1 text-sm font-medium text-neutral-700">
                                        {formatDate(selectedRequest.submittedAt)}
                                    </p>
                                </div>
                                {selectedRequest.reviewedAt && (
                                    <div className="border-t border-neutral-200 pt-3 sm:col-span-2">
                                        <p className="text-xs text-neutral-400">
                                            Tanggal Keputusan
                                        </p>
                                        <p className="mt-1 text-sm font-medium text-neutral-700">
                                            {formatDate(selectedRequest.reviewedAt)}
                                        </p>
                                    </div>
                                )}
                            </div>

                            <details className="group rounded-xl border border-neutral-200">
                                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-neutral-800 [&::-webkit-details-marker]:hidden">
                                    <span>Lihat data peminjam</span>
                                    <Icon
                                        name="chevron-down"
                                        size={17}
                                        className="transition-transform group-open:rotate-180"
                                    />
                                </summary>
                                <section className="min-w-0 space-y-4 border-t border-neutral-100 p-4">
                                <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
                                    <Field label="Nama">
                                        {selectedRequest.borrower}
                                    </Field>
                                    <Field label="NIM / NIP">
                                        {selectedRequest.identity}
                                    </Field>
                                    <Field label="Jenis peminjam">
                                        {selectedRequest.borrowerType}
                                    </Field>
                                    <Field label="Organisasi">
                                        {selectedRequest.organization}
                                    </Field>
                                    <Field label="Nomor HP">
                                        {selectedRequest.phone}
                                    </Field>
                                    <Field label="Email">
                                        {selectedRequest.email}
                                    </Field>
                                    <Field label="Fakultas / Instansi">
                                        {selectedRequest.faculty}
                                    </Field>
                                    <Field label="Program Studi">
                                        {selectedRequest.studyProgram}
                                    </Field>
                                    <Field label="Jabatan">
                                        {selectedRequest.position}
                                    </Field>
                                    <Field label="Alamat">
                                        {selectedRequest.address}
                                    </Field>
                                </div>
                                </section>
                            </details>

                            <section className="min-w-0 space-y-4">
                                <h3 className="border-b border-neutral-100 pb-2 text-sm font-bold text-neutral-900">
                                    Aset yang Diajukan
                                </h3>
                                <div className="space-y-3">
                                    {selectedRequest.assets.map((asset) => (
                                        <div
                                            key={asset.id}
                                            className="flex min-w-0 flex-col gap-3 rounded-xl border border-neutral-100 p-3 sm:flex-row sm:items-start"
                                        >
                                            <FallbackImage
                                                src={asset.image}
                                                fallback="asset"
                                                alt={asset.name}
                                                className="h-28 w-full shrink-0 rounded-lg bg-neutral-100 object-cover sm:h-24 sm:w-28"
                                            />
                                            <div className="min-w-0 flex-1">
                                                <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                                                    <p className="min-w-0 break-words text-sm font-semibold text-neutral-900">
                                                        {asset.name}
                                                    </p>
                                                    <span className="shrink-0 rounded-full bg-neutral-50 px-2.5 py-1 text-xs font-semibold text-neutral-700">
                                                        {asset.quantity}{' '}
                                                        {asset.type === 'Barang'
                                                            ? 'unit'
                                                            : 'ruangan'}
                                                    </span>
                                                </div>
                                                <details className="group mt-2 rounded-lg border border-neutral-100">
                                                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-xs font-medium text-neutral-600 [&::-webkit-details-marker]:hidden">
                                                        <span>Lihat detail aset</span>
                                                        <Icon
                                                            name="chevron-down"
                                                            size={14}
                                                            className="transition-transform group-open:rotate-180"
                                                        />
                                                    </summary>
                                                    <div className="space-y-2 border-t border-neutral-100 p-3">
                                                        <p className="break-all text-xs text-neutral-500">
                                                            {asset.code} · {asset.type}
                                                        </p>
                                                        <p className="break-words text-xs text-neutral-600">
                                                            Lokasi:{' '}
                                                            {asset.location ||
                                                                'Lokasi tidak tersedia'}
                                                        </p>
                                                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                                                            <StatusBadge
                                                                status={asset.condition}
                                                            />
                                                            <span className="text-xs text-neutral-500">
                                                                Tersedia saat pengajuan:{' '}
                                                                {asset.availableQuantity}
                                                            </span>
                                                        </div>
                                                        {asset.summary && (
                                                            <p className="break-words text-xs leading-5 text-neutral-500">
                                                                {asset.summary}
                                                            </p>
                                                        )}
                                                    </div>
                                                </details>
                                            </div>
                                        </div>
                                    ))}
                                    {!selectedRequest.assets.length && (
                                        <p className="text-sm text-neutral-700">
                                            {selectedRequest.asset}
                                        </p>
                                    )}
                                </div>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Field label="Tipe aset">
                                        {selectedRequest.assetType}
                                    </Field>
                                    <Field label="Jumlah total">
                                        {selectedRequest.quantity}
                                    </Field>
                                </div>
                            </section>

                            <details className="group rounded-xl border border-neutral-200">
                                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-neutral-800 [&::-webkit-details-marker]:hidden">
                                    <span>Lihat kegiatan dan jadwal</span>
                                    <Icon
                                        name="chevron-down"
                                        size={17}
                                        className="transition-transform group-open:rotate-180"
                                    />
                                </summary>
                                <section className="space-y-4 border-t border-neutral-100 p-4">
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Field label="Nama kegiatan">
                                        {selectedRequest.activityName}
                                    </Field>
                                    <Field label="Kategori peminjaman">
                                        {selectedRequest.borrowingCategory}
                                    </Field>
                                    <Field label="Jabatan dalam kegiatan">
                                        {selectedRequest.activityPosition}
                                    </Field>
                                    <Field label="Penanggung jawab">
                                        {selectedRequest.responsiblePerson}
                                    </Field>
                                    <Field label="Nomor penanggung jawab">
                                        {selectedRequest.responsiblePhone}
                                    </Field>
                                    <Field label="Tanggal mulai">
                                        {formatDate(
                                            selectedRequest.borrowDate,
                                        )}{' '}
                                        {selectedRequest.startTime}
                                    </Field>
                                    <Field label="Tanggal selesai">
                                        {formatDate(selectedRequest.endDate)}{' '}
                                        {selectedRequest.endTime}
                                    </Field>
                                    <Field label="Jumlah peserta">
                                        {selectedRequest.participantCount}
                                    </Field>
                                    <Field label="Lokasi penggunaan">
                                        {selectedRequest.usageLocation}
                                    </Field>
                                </div>
                                <Field label="Tujuan peminjaman">
                                    <p className="leading-6 font-normal text-neutral-700">
                                        {selectedRequest.purpose}
                                    </p>
                                </Field>
                                <Field label="Catatan tambahan">
                                    <p className="leading-6 font-normal text-neutral-700">
                                        {selectedRequest.notes}
                                    </p>
                                </Field>
                                </section>
                            </details>

                            {Object.entries(selectedRequest.documents).some(
                                ([name]) => name !== 'photo',
                            ) && (
                                <details className="group rounded-xl border border-neutral-200">
                                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-neutral-800 [&::-webkit-details-marker]:hidden">
                                    <span>Lihat dokumen pendukung</span>
                                    <Icon
                                        name="chevron-down"
                                        size={17}
                                        className="transition-transform group-open:rotate-180"
                                    />
                                </summary>
                                <section className="space-y-3 border-t border-neutral-100 p-4">
                                    <h3 className="border-b border-neutral-100 pb-2 text-sm font-bold text-neutral-900">
                                        Dokumen Pendukung
                                    </h3>
                                    <div className="flex flex-wrap gap-2">
                                        {Object.entries(
                                            selectedRequest.documents,
                                        )
                                            .filter(([name]) => name !== 'photo')
                                            .map(([name, path]) => (
                                                <a
                                                    key={name}
                                                    href={path}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                                                >
                                                    <Icon
                                                        name="file-text"
                                                        size={14}
                                                    />
                                                    {name}
                                                </a>
                                            ))}
                                    </div>
                                </section>
                                </details>
                            )}
                        </div>
                        {selectedRequest.approvalStatus ===
                            'Menunggu Persetujuan' && (
                            <div className="flex flex-col gap-2 border-t border-neutral-100 p-5 sm:flex-row sm:justify-end sm:px-7">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            openAction(
                                                selectedRequest,
                                                'Tidak Disetujui',
                                            )
                                        }
                                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-700 transition hover:bg-red-50"
                                    >
                                        <Icon name="x-circle" size={16} />
                                        Tolak
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            openAction(
                                                selectedRequest,
                                                'Disetujui',
                                            )
                                        }
                                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-neutral-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800"
                                    >
                                        <Icon name="check-circle" size={16} />
                                        Setujui Pengajuan
                                    </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {selectedRequest && actionType && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm">
                    <form
                        onSubmit={submitAction}
                        className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
                    >
                        <div className="border-b border-neutral-100 px-5 py-4 sm:px-6">
                            <h2 className="text-lg font-bold text-neutral-950">
                                {actionType === 'Disetujui'
                                    ? 'Setujui Pengajuan?'
                                    : 'Tolak Pengajuan?'}
                            </h2>
                            <p className="mt-1 text-xs text-neutral-500">
                                {selectedRequest.code} ·{' '}
                                {selectedRequest.borrower}
                            </p>
                        </div>
                        <div className="space-y-3 p-5 sm:p-6">
                            <div className="rounded-xl bg-neutral-50 p-4">
                                <p className="text-xs text-neutral-500">
                                    Aset yang diajukan
                                </p>
                                <p className="mt-1 text-sm font-semibold text-neutral-900">
                                    {assetDescription(selectedRequest)}
                                </p>
                                <p className="mt-1 text-xs text-neutral-500">
                                    {formatDate(selectedRequest.borrowDate)}{' '}
                                    sampai{' '}
                                    {formatDate(selectedRequest.returnDate)}
                                </p>
                            </div>
                            <p className="text-sm leading-6 text-neutral-600">
                                {actionType === 'Disetujui'
                                    ? 'Status pengajuan akan diubah menjadi Disetujui dan peminjam dapat melihat keputusan ini.'
                                    : 'Status persetujuan akan diubah menjadi Tidak Disetujui.'}
                            </p>
                            {actionError && (
                                <p
                                    role="alert"
                                    className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                                >
                                    {actionError}
                                </p>
                            )}
                        </div>
                        <div className="flex flex-col-reverse gap-2 border-t border-neutral-100 p-5 sm:flex-row sm:justify-end sm:px-6">
                            <button
                                type="button"
                                disabled={savingDecision}
                                onClick={() => setActionType(null)}
                                className="rounded-xl border border-neutral-200 px-4 py-3 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
                            >
                                Batal
                            </button>
                            <button
                                type="submit"
                                disabled={savingDecision}
                                className="rounded-xl bg-neutral-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-50"
                            >
                                {savingDecision
                                    ? 'Memproses...'
                                    : actionType === 'Disetujui'
                                      ? 'Ya, Setujui'
                                      : 'Ya, Tolak'}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </DashboardLayout>
    );
}
