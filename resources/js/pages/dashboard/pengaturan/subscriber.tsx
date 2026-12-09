import { useCallback, useEffect, useMemo, useState } from 'react';
import { Head } from '@/lib/next-compat';
import DashboardLayout from '../../../components/layouts/DashboardLayout';
import DashboardPageBanner from '../../../components/dashboard/DashboardPageBanner';
import DashboardMetricGrid from '../../../components/dashboard/DashboardMetricGrid';
import ConfirmDeleteDialog from '../../../components/dashboard/ConfirmDeleteDialog';
import CrudDetailDialog from '../../../components/dashboard/CrudDetailDialog';
import CrudActionButton from '../../../components/dashboard/CrudActionButton';
import Icon from '../../../components/Icon';
import {
    managementErrorMessage,
    managementRequest,
} from '../../../lib/management-client';
import { showMutationFeedback } from '../../../lib/mutation-feedback';
import type { EmailSubscription } from '../../../types/landing-content';
import {
    CARD_GRID_PAGE_SIZE,
    getAdaptiveAssetCardClass,
} from '../../../lib/asset-grid';

type SubscriberResponse = {
    subscribers: EmailSubscription[];
    total: number;
};

const PAGE_SIZE = CARD_GRID_PAGE_SIZE;

function formatDate(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Tanggal tidak tersedia';
    return new Intl.DateTimeFormat('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(date);
}

export default function EmailSubscribers() {
    const [subscribers, setSubscribers] = useState<EmailSubscription[]>([]);
    const [total, setTotal] = useState(0);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [deleteTarget, setDeleteTarget] =
        useState<EmailSubscription | null>(null);
    const [detailTarget, setDetailTarget] =
        useState<EmailSubscription | null>(null);
    const [page, setPage] = useState(1);
    const [viewMode, setViewMode] = useState<'table' | 'card'>('table');

    const loadSubscribers = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const result = await managementRequest<SubscriberResponse>(
                '/api/admin/landing/subscribers',
            );
            setSubscribers(result.subscribers);
            setTotal(result.total);
        } catch (requestError: unknown) {
            const message = managementErrorMessage(requestError);
            setError(message);
            showMutationFeedback('error', message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadSubscribers();
    }, [loadSubscribers]);

    const filteredSubscribers = useMemo(() => {
        const query = search.trim().toLocaleLowerCase('id-ID');
        return query
            ? subscribers.filter((subscriber) =>
                  subscriber.email.toLocaleLowerCase('id-ID').includes(query),
              )
            : subscribers;
    }, [search, subscribers]);
    const totalPages = Math.max(
        1,
        Math.ceil(filteredSubscribers.length / PAGE_SIZE),
    );
    const safePage = Math.min(page, totalPages);
    const paginatedSubscribers = filteredSubscribers.slice(
        (safePage - 1) * PAGE_SIZE,
        safePage * PAGE_SIZE,
    );

    useEffect(() => {
        if (page > totalPages) setPage(totalPages);
    }, [page, totalPages]);

    async function deleteSubscriber() {
        if (!deleteTarget) return;
        setSaving(true);
        setError('');
        try {
            await managementRequest(
                `/api/admin/landing/subscribers/${deleteTarget.id}`,
                { method: 'DELETE' },
            );
            const message = 'Email subscriber berhasil dihapus.';
            setDeleteTarget(null);
            showMutationFeedback('success', message);
            await loadSubscribers();
        } catch (requestError: unknown) {
            const message = managementErrorMessage(requestError);
            setError(message);
            showMutationFeedback('error', message);
        } finally {
            setSaving(false);
        }
    }

    return (
        <DashboardLayout>
            <Head title="Email Subscriber | FAMS" />
            <div className="space-y-6 pb-8">
                <DashboardPageBanner
                    eyebrow="Panduan & Pengaturan"
                    title="Email Subscriber"
                    description="Lihat alamat email yang mendaftar untuk menerima informasi FAMS dari formulir di landing page."
                />

                <DashboardMetricGrid
                    metrics={[
                        {
                            label: 'Total Subscriber',
                            value: total,
                            icon: 'mail',
                            description: 'Alamat email terdaftar',
                        },
                        {
                            label: 'Terbaru',
                            value: subscribers.length
                                ? formatDate(subscribers[0].subscribedAt)
                                : '—',
                            icon: 'clock',
                            description: 'Pendaftaran terakhir',
                        },
                    ]}
                />

                {error && (
                    <p
                        role="alert"
                        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                    >
                        {error}
                    </p>
                )}

                <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
                    <div className="flex flex-col gap-4 border-b border-neutral-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-lg font-bold text-neutral-900">
                                Daftar Email
                            </h2>
                            <p className="mt-1 text-sm text-neutral-500">
                                {subscribers.length} pendaftar terbaru dimuat
                                dari {total} subscriber.
                            </p>
                        </div>
                        <label className="relative block w-full sm:max-w-xs">
                            <span className="sr-only">Cari email subscriber</span>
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
                                placeholder="Cari alamat email"
                                className="w-full rounded-xl border border-neutral-200 py-2.5 pr-3 pl-10 text-sm outline-none focus:border-primary-500"
                            />
                        </label>
                    </div>
                    {loading ? (
                        <p className="p-8 text-center text-sm text-neutral-500">
                            Memuat email subscriber...
                        </p>
                    ) : filteredSubscribers.length ? (
                        <>
                            <div className="flex justify-end gap-1 border-b border-neutral-100 px-4 py-3">
                                {(['table', 'card'] as const).map((mode) => (
                                    <button
                                        key={mode}
                                        type="button"
                                        aria-pressed={viewMode === mode}
                                        onClick={() => setViewMode(mode)}
                                        className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                                            viewMode === mode
                                                ? 'bg-neutral-950 text-white'
                                                : 'text-neutral-500 hover:bg-neutral-100'
                                        }`}
                                    >
                                        {mode === 'table'
                                            ? 'Tampilan Tabel'
                                            : 'Tampilan Kartu'}
                                    </button>
                                ))}
                            </div>
                            {viewMode === 'card' ? (
                                <div
                                    className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
                                >
                                    {paginatedSubscribers.map((subscriber) => (
                                        <button
                                            key={subscriber.id}
                                            type="button"
                                            aria-label={`Buka detail subscriber: ${subscriber.email}`}
                                            onClick={() => setDetailTarget(subscriber)}
                                            className={`flex min-h-20 min-w-0 items-center gap-3 rounded-xl border border-neutral-200 bg-white p-4 text-left transition hover:border-neutral-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 ${getAdaptiveAssetCardClass(paginatedSubscribers.length)}`}
                                        >
                                            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-700">
                                                <Icon name="mail" size={18} />
                                            </span>
                                            <span className="min-w-0 break-all font-semibold text-neutral-900">
                                                {subscriber.email}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[700px] text-left text-sm">
                                        <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
                                            <tr>
                                                <th className="px-5 py-3">Email</th>
                                                <th className="px-5 py-3">Terdaftar</th>
                                                <th className="px-5 py-3 text-right">Aksi</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-neutral-100">
                                            {paginatedSubscribers.map((subscriber) => (
                                                <tr key={subscriber.id}>
                                                    <td className="break-all px-5 py-4 font-semibold text-neutral-900">{subscriber.email}</td>
                                                    <td className="px-5 py-4 text-neutral-600">{formatDate(subscriber.subscribedAt)}</td>
                                                    <td className="px-5 py-4">
                                                        <div className="flex justify-end">
                                                            <CrudActionButton label="Hapus" icon="trash-2" tone="danger" onClick={() => setDeleteTarget(subscriber)} />
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                            <div className="flex flex-col gap-3 border-t border-neutral-100 px-5 py-4 text-sm text-neutral-500 sm:flex-row sm:items-center sm:justify-between">
                                <p>
                                    Menampilkan {(safePage - 1) * PAGE_SIZE + 1}–
                                    {Math.min(safePage * PAGE_SIZE, filteredSubscribers.length)} dari {filteredSubscribers.length} hasil
                                </p>
                                <div className="flex gap-2">
                                    <button type="button" aria-label="Halaman sebelumnya" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={safePage <= 1} className="rounded-lg border border-neutral-200 px-3 py-2 font-semibold text-neutral-700 disabled:opacity-40">Sebelumnya</button>
                                    <span className="self-center" aria-live="polite">Halaman {safePage} dari {totalPages}</span>
                                    <button type="button" aria-label="Halaman berikutnya" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={safePage >= totalPages} className="rounded-lg border border-neutral-200 px-3 py-2 font-semibold text-neutral-700 disabled:opacity-40">Berikutnya</button>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="p-10 text-center">
                            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-500">
                                <Icon name="inbox" size={22} />
                            </span>
                            <h3 className="mt-4 font-semibold text-neutral-900">
                                {search
                                    ? 'Email tidak ditemukan'
                                    : 'Belum ada subscriber'}
                            </h3>
                            <p className="mt-1 text-sm text-neutral-500">
                                {search
                                    ? 'Periksa kembali kata kunci pencarian.'
                                    : 'Pendaftar dari formulir email landing page akan muncul di sini.'}
                            </p>
                        </div>
                    )}
                </section>
            </div>

            <CrudDetailDialog
                open={detailTarget !== null}
                title="Detail Subscriber"
                subtitle={detailTarget?.email}
                onClose={() => setDetailTarget(null)}
                fields={
                    detailTarget
                        ? [
                              {
                                  label: 'Alamat email',
                                  value: detailTarget.email,
                              },
                              {
                                  label: 'Terdaftar',
                                  value: formatDate(detailTarget.subscribedAt),
                              },
                          ]
                        : []
                }
            >
                {detailTarget && (
                    <div className="border-t border-neutral-100 pt-5">
                        <CrudActionButton
                            label="Hapus"
                            icon="trash-2"
                            tone="danger"
                            onClick={() => {
                                setDeleteTarget(detailTarget);
                                setDetailTarget(null);
                            }}
                        />
                    </div>
                )}
            </CrudDetailDialog>
            <ConfirmDeleteDialog
                open={deleteTarget !== null}
                title="Hapus alamat email?"
                description={`${deleteTarget?.email ?? ''} akan dihapus dari daftar subscriber.`}
                onCancel={() => setDeleteTarget(null)}
                onConfirm={() => void deleteSubscriber()}
                loading={saving}
            />
        </DashboardLayout>
    );
}
