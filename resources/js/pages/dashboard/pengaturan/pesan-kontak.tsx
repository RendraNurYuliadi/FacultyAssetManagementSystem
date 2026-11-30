import { useCallback, useEffect, useMemo, useState } from 'react';
import { Head } from '@/lib/next-compat';
import DashboardLayout from '../../../components/layouts/DashboardLayout';
import DashboardMetricGrid from '../../../components/dashboard/DashboardMetricGrid';
import Icon from '../../../components/Icon';
import {
    managementErrorMessage,
    managementRequest,
} from '../../../lib/management-client';
import type {
    ContactSubmission,
    ContactSubmissionStatus,
} from '../../../types/landing-content';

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
    if (status === 'Baru') return 'bg-orange-100 text-orange-800';
    if (status === 'Dibaca') return 'bg-sky-100 text-sky-800';
    return 'bg-emerald-100 text-emerald-800';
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
    const [pageSize, setPageSize] = useState(20);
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
                <section className="relative isolate overflow-hidden rounded-2xl bg-charcoal-900 p-6 text-white sm:p-8">
                    <div className="absolute -right-10 -top-20 -z-10 size-64 rounded-full border border-white/10" />
                    <div className="absolute right-24 -bottom-28 -z-10 size-64 rounded-full bg-primary-500/20 blur-3xl" />
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-300">
                        Panduan & Pengaturan
                    </p>
                    <h1 className="mt-3 text-2xl font-bold sm:text-3xl">
                        Pesan Kontak
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-white/70">
                        Semua pertanyaan yang dikirim dari formulir kontak di
                        landing page masuk ke kotak ini.
                    </p>
                </section>

                <DashboardMetricGrid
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
                            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-neutral-200 px-4 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-50"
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
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Cari pada halaman ini"
                                className={`${inputClass} pl-10`}
                            />
                        </label>
                        <label className="block">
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

                    <div className="divide-y divide-neutral-100">
                        {loading ? (
                            <p className="p-8 text-center text-sm text-neutral-500">
                                Memuat pesan kontak...
                            </p>
                        ) : filteredSubmissions.length ? (
                            filteredSubmissions.map((submission) => (
                                <article
                                    key={submission.id}
                                    className="flex flex-col gap-4 p-5 transition hover:bg-neutral-50/70 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <button
                                        type="button"
                                        onClick={() => setSelected(submission)}
                                        className="min-w-0 flex-1 text-left"
                                    >
                                        <span className="flex flex-wrap items-center gap-2">
                                            <span
                                                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusStyle(submission.status)}`}
                                            >
                                                {submission.status}
                                            </span>
                                            <span className="text-xs text-neutral-500">
                                                {submission.category}
                                            </span>
                                        </span>
                                        <h3 className="mt-2 truncate font-semibold text-neutral-900">
                                            {submission.subject}
                                        </h3>
                                        <p className="mt-1 truncate text-sm text-neutral-600">
                                            {submission.name} · {submission.email}
                                        </p>
                                        <p className="mt-1 line-clamp-2 text-sm leading-5 text-neutral-500">
                                            {submission.message}
                                        </p>
                                    </button>
                                    <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end">
                                        <time className="text-xs text-neutral-500">
                                            {formatDate(submission.createdAt)}
                                        </time>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setDeleteTarget(submission)
                                            }
                                            aria-label={`Hapus pesan dari ${submission.name}`}
                                            className="inline-flex size-9 items-center justify-center rounded-lg border border-neutral-200 text-neutral-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                                        >
                                            <Icon name="trash-2" size={16} />
                                        </button>
                                    </div>
                                </article>
                            ))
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
                    </div>

                    <div className="flex flex-col gap-3 border-t border-neutral-100 px-5 py-4 text-sm text-neutral-500 sm:flex-row sm:items-center sm:justify-between">
                        <p>
                            Halaman {page} dari {totalPages} · {total} pesan
                        </p>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={() =>
                                    setPage((current) => Math.max(1, current - 1))
                                }
                                disabled={page <= 1 || loading}
                                className="rounded-lg border border-neutral-200 px-3 py-2 font-semibold text-neutral-700 disabled:opacity-40"
                            >
                                Sebelumnya
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    setPage((current) =>
                                        Math.min(totalPages, current + 1),
                                    )
                                }
                                disabled={page >= totalPages || loading}
                                className="rounded-lg border border-neutral-200 px-3 py-2 font-semibold text-neutral-700 disabled:opacity-40"
                            >
                                Berikutnya
                            </button>
                        </div>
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
                        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
                    >
                        <div className="flex items-start justify-between gap-4 border-b border-neutral-100 p-5 sm:p-7">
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
                        <div className="space-y-5 p-5 sm:p-7">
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
                            <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setDeleteTarget(selected)
                                    }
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
                        </div>
                    </section>
                </div>
            )}

            {deleteTarget && (
                <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/50 p-4">
                    <section
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="delete-contact-title"
                        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
                    >
                        <h2
                            id="delete-contact-title"
                            className="text-lg font-bold text-neutral-900"
                        >
                            Hapus pesan kontak?
                        </h2>
                        <p className="mt-2 text-sm leading-6 text-neutral-600">
                            Pesan dari {deleteTarget.name} akan dihapus
                            permanen.
                        </p>
                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setDeleteTarget(null)}
                                disabled={saving}
                                className="rounded-xl border border-neutral-200 px-4 py-2.5 text-sm font-semibold text-neutral-700"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={() => void deleteSubmission()}
                                disabled={saving}
                                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                            >
                                {saving ? 'Menghapus...' : 'Hapus'}
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </DashboardLayout>
    );
}
