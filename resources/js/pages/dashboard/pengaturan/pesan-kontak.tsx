import { useCallback, useEffect, useMemo, useState } from 'react';
import { Head } from '@/lib/next-compat';
import DashboardLayout from '../../../components/layouts/DashboardLayout';
import DashboardPageBanner from '../../../components/dashboard/DashboardPageBanner';
import DashboardMetricGrid from '../../../components/dashboard/DashboardMetricGrid';
import ConfirmDeleteDialog from '../../../components/dashboard/ConfirmDeleteDialog';
import CrudActionButton from '../../../components/dashboard/CrudActionButton';
import StatusFilterSelect from '../../../components/dashboard/StatusFilterSelect';
import Icon from '../../../components/Icon';
import Pagination from '../../../components/Pagination';
import {
    managementErrorMessage,
    managementRequest,
} from '../../../lib/management-client';
import type {
    ContactSubmission,
    ContactSubmissionStatus,
} from '../../../types/landing-content';
import {
    CARD_GRID_PAGE_SIZE,
    getAdaptiveAssetCardClass,
} from '../../../lib/asset-grid';

type SubmissionsResponse = {
    submissions: ContactSubmission[];
    total: number;
    newCount: number;
    readCount: number;
    followUpCount: number;
    page: number;
    pageSize: number;
};

const statuses: ContactSubmissionStatus[] = [
    'Baru',
    'Dibaca',
    'Ditindaklanjuti',
];

const PAGE_SIZE = CARD_GRID_PAGE_SIZE;

const inputClass =
    'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition focus:border-neutral-500 focus:ring-2 focus:ring-neutral-100';

function formatDate(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Tanggal tidak tersedia';
    return new Intl.DateTimeFormat('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(date);
}

function statusStyle(status: ContactSubmissionStatus) {
    if (status === 'Baru') {
        return 'border border-amber-200 bg-amber-50 text-amber-800';
    }
    if (status === 'Dibaca') {
        return 'border border-sky-200 bg-sky-50 text-sky-800';
    }
    return 'border border-emerald-200 bg-emerald-50 text-emerald-800';
}

export default function ContactSubmissions() {
    const [submissions, setSubmissions] = useState<ContactSubmission[]>([]);
    const [selected, setSelected] = useState<ContactSubmission | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('Semua');
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [pageSize, setPageSize] = useState(PAGE_SIZE);
    const [viewMode, setViewMode] = useState<'table' | 'card'>('card');
    const [counts, setCounts] = useState({
        newCount: 0,
        readCount: 0,
        followUpCount: 0,
    });
    const [deleteTarget, setDeleteTarget] =
        useState<ContactSubmission | null>(null);

    const loadSubmissions = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const query = new URLSearchParams({
                page: String(page),
                status: statusFilter,
            });
            const result = await managementRequest<SubmissionsResponse>(
                `/api/admin/contact-submissions?${query}`,
            );
            setSubmissions(result.submissions);
            setTotal(result.total);
            setPageSize(result.pageSize);
            setCounts({
                newCount: result.newCount,
                readCount: result.readCount,
                followUpCount: result.followUpCount,
            });
            setSelected((current) =>
                current
                    ? (result.submissions.find(
                          (submission) => submission.id === current.id,
                      ) ?? null)
                    : null,
            );
        } catch (requestError: unknown) {
            setError(managementErrorMessage(requestError));
        } finally {
            setLoading(false);
        }
    }, [page, statusFilter]);

    useEffect(() => {
        void loadSubmissions();
    }, [loadSubmissions]);

    const filteredSubmissions = useMemo(() => {
        const query = search.trim().toLocaleLowerCase('id-ID');
        if (!query) return submissions;
        return submissions.filter((submission) =>
            [
                submission.name,
                submission.email,
                submission.category,
                submission.subject,
                submission.message,
            ].some((value) => value.toLocaleLowerCase('id-ID').includes(query)),
        );
    }, [search, submissions]);

    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    async function updateStatus(status: ContactSubmissionStatus) {
        if (!selected) return;
        setSaving(true);
        setError('');
        try {
            await managementRequest(
                `/api/admin/contact-submissions/${selected.id}`,
                {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ status }),
                },
            );
            await loadSubmissions();
        } catch (requestError: unknown) {
            setError(managementErrorMessage(requestError));
        } finally {
            setSaving(false);
        }
    }

    async function deleteSubmission() {
        if (!deleteTarget) return;
        setSaving(true);
        setError('');
        try {
            await managementRequest(
                `/api/admin/contact-submissions/${deleteTarget.id}`,
                { method: 'DELETE' },
            );
            if (selected?.id === deleteTarget.id) setSelected(null);
            setDeleteTarget(null);
            if (submissions.length === 1 && page > 1) {
                setPage((current) => current - 1);
            } else {
                await loadSubmissions();
            }
        } catch (requestError: unknown) {
            setError(managementErrorMessage(requestError));
        } finally {
            setSaving(false);
        }
    }

    return (
        <DashboardLayout>
            <Head title="Pesan Kontak | FAMS" />
            <div className="space-y-6 pb-8">
                <DashboardPageBanner
                    eyebrow="Panduan & Pengaturan"
                    title="Pesan Kontak"
                    description="Semua pertanyaan yang dikirim dari formulir kontak di landing page masuk ke kotak ini."
                />

                <DashboardMetricGrid
                    alignActionsOnMobile
                    mobileToolbarRows
                    actions={
                        <div className="dashboard-mobile-filter-tools">
                            <button
                                type="button"
                                aria-label="Muat ulang pesan"
                                title="Muat ulang pesan"
                                onClick={() => void loadSubmissions()}
                                disabled={loading}
                                className="dashboard-mobile-icon-action inline-flex items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-50"
                            >
                                <Icon name="refresh-cw" size={16} />
                            </button>
                        </div>
                    }
                    mobileSecondaryActions={
                        <div className="dashboard-mobile-filter-tools">
                            <StatusFilterSelect
                                value={statusFilter}
                                onChange={(value) => {
                                    setStatusFilter(value);
                                    setPage(1);
                                }}
                                className={`${inputClass} asset-catalog-filter-control`}
                                ariaLabel="Filter status pesan"
                                mobileOnly
                            >
                                <option value="Semua">Semua status</option>
                                {statuses.map((status) => (
                                    <option key={status} value={status}>
                                        {status}
                                    </option>
                                ))}
                            </StatusFilterSelect>
                        </div>
                    }
                    metrics={[
                        {
                            label: 'Pesan Masuk',
                            value: total,
                            icon: 'inbox',
                            description: 'Sesuai filter saat ini',
                        },
                        {
                            label: 'Baru',
                            value: counts.newCount,
                            icon: 'mail',
                            description: 'Belum ditinjau',
                        },
                        {
                            label: 'Dibaca',
                            value: counts.readCount,
                            icon: 'eye',
                            description: 'Sudah dibuka pengelola',
                        },
                        {
                            label: 'Ditindaklanjuti',
                            value: counts.followUpCount,
                            icon: 'check-check',
                            description: 'Sudah ditangani',
                        },
                    ]}
                />

                <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
                    <div className="flex flex-col gap-4 border-b border-neutral-100 p-5 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <h2 className="text-lg font-bold text-neutral-900">
                                Kotak Masuk Landing Page
                            </h2>
                            <p className="mt-1 text-sm text-neutral-500">
                                Buka pesan untuk membaca isi lengkap dan
                                memperbarui status tindak lanjut.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => void loadSubmissions()}
                            disabled={loading}
                            className="hidden min-h-10 items-center justify-center gap-2 rounded-xl border border-neutral-200 px-4 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-50 md:inline-flex"
                        >
                            <Icon name="refresh-cw" size={16} />
                            Muat ulang
                        </button>
                    </div>

                    <div className="grid gap-3 border-b border-neutral-100 p-5 sm:grid-cols-[1fr_220px]">
                        <label className="relative block">
                            <span className="sr-only">Cari pesan</span>
                            <Icon
                                name="search"
                                size={17}
                                className="absolute top-1/2 left-3 -translate-y-1/2 text-neutral-400"
                            />
                            <input
                                type="search"
                                value={search}
                                onChange={(event) => {
                                    setSearch(event.target.value);
                                    setPage(1);
                                }}
                                placeholder="Cari pada halaman ini"
                                className={`${inputClass} pl-10`}
                            />
                        </label>
                        <label className="hidden md:block">
                            <span className="sr-only">Filter status</span>
                            <select
                                value={statusFilter}
                                onChange={(event) => {
                                    setStatusFilter(event.target.value);
                                    setPage(1);
                                }}
                                className={inputClass}
                            >
                                <option value="Semua">Semua status</option>
                                {statuses.map((status) => (
                                    <option key={status} value={status}>
                                        {status}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>

                    {error && (
                        <p
                            role="alert"
                            className="mx-5 mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                        >
                            {error}
                        </p>
                    )}

                    <div className="flex justify-end gap-1 border-b border-neutral-100 px-4 py-3">
                        {(['table', 'card'] as const).map((mode) => (
                            <button
                                key={mode}
                                type="button"
                                aria-pressed={viewMode === mode}
                                onClick={() => setViewMode(mode)}
                                className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                                    viewMode === mode
                                        ? 'bg-neutral-950 text-white'
                                        : 'text-neutral-500 hover:bg-neutral-100'
                                }`}
                            >
                                <Icon
                                    name={mode === 'table' ? 'list-checks' : 'layers'}
                                    size={14}
                                />
                                {mode === 'table'
                                    ? 'Tampilan Tabel'
                                    : 'Tampilan Kartu'}
                            </button>
                        ))}
                    </div>

                    {loading ? (
                        <div className="divide-y divide-neutral-100">
                            <p className="p-8 text-center text-sm text-neutral-500">
                                Memuat pesan kontak...
                            </p>
                        </div>
                    ) : filteredSubmissions.length ? (
                        viewMode === 'card' ? (
                            <div className="grid min-w-0 grid-cols-2 gap-2 p-3 sm:gap-4 sm:p-5 2xl:grid-cols-3">
                                {filteredSubmissions.map((submission) => (
                                    <button
                                        key={submission.id}
                                        type="button"
                                        onClick={() => setSelected(submission)}
                                        aria-label={`Buka pesan dari ${submission.name}: ${submission.subject}`}
                                        className={`flex min-h-44 min-w-0 flex-col rounded-xl border border-neutral-200 bg-white p-3 text-left transition hover:border-neutral-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 sm:p-5 ${getAdaptiveAssetCardClass(filteredSubmissions.length)}`}
                                    >
                                        <span className="flex min-w-0 w-full flex-wrap items-center justify-between gap-x-2 gap-y-1">
                                            <span
                                                title={submission.status}
                                                aria-label={submission.status}
                                                className={`mobile-card-status inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusStyle(submission.status)}`}
                                            >
                                                <Icon
                                                    name={
                                                        submission.status === 'Baru'
                                                            ? 'mail'
                                                            : submission.status === 'Dibaca'
                                                              ? 'eye'
                                                              : 'check-circle'
                                                    }
                                                    size={13}
                                                    className="mobile-card-status-icon"
                                                />
                                                <span className="mobile-card-status-label">
                                                    {submission.status}
                                                </span>
                                            </span>
                                            <time className="min-w-0 text-right text-[10px] leading-4 text-neutral-500 sm:text-xs">
                                                {formatDate(submission.createdAt)}
                                            </time>
                                        </span>
                                        <span className="mt-3 text-xs font-medium text-neutral-500">
                                            {submission.category}
                                        </span>
                                        <span className="mt-1 line-clamp-2 font-semibold leading-5 text-neutral-900">
                                            {submission.subject}
                                        </span>
                                        <span className="mt-1 truncate text-sm text-neutral-600">
                                            {submission.name} · {submission.email}
                                        </span>
                                        <span className="mt-2 line-clamp-2 text-sm leading-5 text-neutral-500">
                                            {submission.message}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[1400px] text-left text-sm">
                                    <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
                                        <tr>
                                            <th className="px-5 py-3">Subjek</th>
                                            <th className="px-5 py-3">Nama Pengirim</th>
                                            <th className="px-5 py-3">Email</th>
                                            <th className="px-5 py-3">Isi Pesan</th>
                                            <th className="px-5 py-3">Status</th>
                                            <th className="px-5 py-3">Kategori</th>
                                            <th className="px-5 py-3">Dikirim</th>
                                            <th className="px-5 py-3 text-right">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-neutral-100">
                                        {filteredSubmissions.map((submission) => (
                                            <tr key={submission.id}>
                                                <td className="w-[200px] px-5 py-4">
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelected(submission)}
                                                        aria-label={`Buka pesan: ${submission.subject}`}
                                                        className="block w-full text-left font-semibold text-neutral-900"
                                                    >
                                                        {submission.subject}
                                                    </button>
                                                </td>
                                                <td className="w-[160px] px-5 py-4">
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelected(submission)}
                                                        aria-label={`Buka pesan dari ${submission.name}`}
                                                        className="block w-full text-left text-neutral-700"
                                                    >
                                                        {submission.name}
                                                    </button>
                                                </td>
                                                <td className="w-[220px] px-5 py-4">
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelected(submission)}
                                                        aria-label={`Buka pesan dari ${submission.email}`}
                                                        className="block w-full break-all text-left text-xs text-neutral-600"
                                                    >
                                                        {submission.email}
                                                    </button>
                                                </td>
                                                <td className="w-[320px] px-5 py-4">
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelected(submission)}
                                                        aria-label={`Buka isi pesan dari ${submission.name}`}
                                                        className="block w-full text-left"
                                                    >
                                                        <span className="line-clamp-3 text-xs leading-5 text-neutral-500">
                                                            {submission.message}
                                                        </span>
                                                    </button>
                                                </td>
                                                <td className="px-5 py-4">
                                                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusStyle(submission.status)}`}>
                                                        {submission.status}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-4 text-neutral-600">{submission.category}</td>
                                                <td className="px-5 py-4 text-neutral-600">{formatDate(submission.createdAt)}</td>
                                                <td className="px-5 py-4">
                                                    <div className="flex justify-end">
                                                        <CrudActionButton label="Hapus" icon="trash-2" tone="danger" onClick={() => setDeleteTarget(submission)} />
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )
                    ) : (
                        <div className="p-10 text-center">
                                <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-500">
                                    <Icon name="inbox" size={22} />
                                </span>
                                <h3 className="mt-4 font-semibold text-neutral-900">
                                    {total
                                        ? 'Pesan tidak ditemukan'
                                        : 'Belum ada pesan masuk'}
                                </h3>
                                <p className="mt-1 text-sm text-neutral-500">
                                    Pesan dari formulir kontak landing page akan
                                    tampil di sini.
                                </p>
                        </div>
                    )}

                    <div className="flex flex-col gap-3 border-t border-neutral-100 px-5 py-4 text-sm text-neutral-500 sm:flex-row sm:items-center sm:justify-between">
                        <p>
                            Halaman {page} dari {totalPages} ·{' '}
                            {filteredSubmissions.length} cocok di halaman ini ·{' '}
                            {total} pesan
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
                    className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setSelected(null);
                        }
                    }}
                >
                    <section
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="contact-message-title"
                        className="mobile-standard-detail-dialog flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
                    >
                        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-neutral-100 p-5 sm:p-7">
                            <div className="min-w-0">
                                <p className="text-xs font-semibold uppercase tracking-wider text-primary-700">
                                    {selected.category}
                                </p>
                                <h2
                                    id="contact-message-title"
                                    className="mt-2 text-xl font-bold text-neutral-900"
                                >
                                    {selected.subject}
                                </h2>
                                <p className="mt-1 text-sm text-neutral-500">
                                    Dikirim {formatDate(selected.createdAt)}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelected(null)}
                                aria-label="Tutup detail pesan"
                                className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100"
                            >
                                <Icon name="x" size={18} />
                            </button>
                        </div>
                        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-5 sm:p-7">
                            <dl className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <dt className="text-xs text-neutral-500">
                                        Nama pengirim
                                    </dt>
                                    <dd className="mt-1 font-semibold text-neutral-900">
                                        {selected.name}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-xs text-neutral-500">
                                        Alamat email
                                    </dt>
                                    <dd className="mt-1 break-all font-semibold text-neutral-900">
                                        <a
                                            href={`mailto:${selected.email}`}
                                            className="text-primary-700 hover:underline"
                                        >
                                            {selected.email}
                                        </a>
                                    </dd>
                                </div>
                            </dl>
                            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                                <p className="whitespace-pre-wrap text-sm leading-6 text-neutral-700">
                                    {selected.message}
                                </p>
                            </div>
                            <label className="block space-y-2">
                                <span className="text-sm font-semibold text-neutral-700">
                                    Status tindak lanjut
                                </span>
                                <select
                                    value={selected.status}
                                    onChange={(event) =>
                                        setSelected({
                                            ...selected,
                                            status: event.target
                                                .value as ContactSubmissionStatus,
                                        })
                                    }
                                    className={inputClass}
                                >
                                    {statuses.map((status) => (
                                        <option key={status} value={status}>
                                            {status}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        </div>
                        <div className="flex shrink-0 flex-col-reverse justify-end gap-3 border-t border-neutral-100 p-5 sm:flex-row sm:p-7">
                            <button
                                type="button"
                                onClick={() => setDeleteTarget(selected)}
                                className="rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-50"
                            >
                                Hapus pesan
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    void updateStatus(selected.status)
                                }
                                disabled={saving}
                                className="rounded-xl bg-charcoal-900 px-5 py-3 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50"
                            >
                                {saving ? 'Menyimpan...' : 'Simpan status'}
                            </button>
                        </div>
                    </section>
                </div>
            )}

            <ConfirmDeleteDialog
                open={deleteTarget !== null}
                title="Hapus pesan kontak?"
                description={`Pesan dari ${deleteTarget?.name ?? ''} akan dihapus permanen.`}
                onCancel={() => setDeleteTarget(null)}
                onConfirm={() => void deleteSubmission()}
                loading={saving}
            />
        </DashboardLayout>
    );
}
