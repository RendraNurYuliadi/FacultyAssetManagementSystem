import { useCallback, useEffect, useMemo, useState } from 'react';
import { Head } from '@/lib/next-compat';
import DashboardLayout from '../../../components/layouts/DashboardLayout';
import DashboardMetricGrid from '../../../components/dashboard/DashboardMetricGrid';
import Icon from '../../../components/Icon';
import {
    managementErrorMessage,
    managementRequest,
} from '../../../lib/management-client';
import { showMutationFeedback } from '../../../lib/mutation-feedback';
import type { EmailSubscription } from '../../../types/landing-content';

type SubscriberResponse = {
    subscribers: EmailSubscription[];
    total: number;
};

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
                <section className="relative isolate overflow-hidden rounded-2xl bg-charcoal-900 p-6 text-white sm:p-8">
                    <div className="absolute -right-10 -top-20 -z-10 size-64 rounded-full border border-white/10" />
                    <div className="absolute right-24 -bottom-28 -z-10 size-64 rounded-full bg-primary-500/20 blur-3xl" />
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-300">
                        Panduan & Pengaturan
                    </p>
                    <h1 className="mt-3 text-2xl font-bold sm:text-3xl">
                        Email Subscriber
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-white/70">
                        Lihat alamat email yang mendaftar untuk menerima
                        informasi FAMS dari formulir di landing page.
                    </p>
                </section>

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
                                Menampilkan {subscribers.length} dari {total}{' '}
                                pendaftar terbaru.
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
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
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
                        <div className="divide-y divide-neutral-100">
                            {filteredSubscribers.map((subscriber) => (
                                <article
                                    key={subscriber.id}
                                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-700">
                                            <Icon name="mail" size={18} />
                                        </span>
                                        <div className="min-w-0">
                                            <p className="break-all font-semibold text-neutral-900">
                                                {subscriber.email}
                                            </p>
                                            <p className="mt-1 text-xs text-neutral-500">
                                                Terdaftar{' '}
                                                {formatDate(
                                                    subscriber.subscribedAt,
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setDeleteTarget(subscriber)
                                        }
                                        aria-label={`Hapus ${subscriber.email}`}
                                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-neutral-200 px-3 text-sm font-medium text-neutral-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                                    >
                                        <Icon name="trash-2" size={15} />
                                        Hapus
                                    </button>
                                </article>
                            ))}
                        </div>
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

            {deleteTarget && (
                <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/50 p-4">
                    <section
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="delete-subscriber-title"
                        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
                    >
                        <h2
                            id="delete-subscriber-title"
                            className="text-lg font-bold text-neutral-900"
                        >
                            Hapus alamat email?
                        </h2>
                        <p className="mt-2 break-all text-sm leading-6 text-neutral-600">
                            {deleteTarget.email} akan dihapus dari daftar
                            subscriber.
                        </p>
                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                type="button"
                                disabled={saving}
                                onClick={() => setDeleteTarget(null)}
                                className="rounded-xl border border-neutral-200 px-4 py-2.5 text-sm font-semibold text-neutral-700"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                disabled={saving}
                                onClick={() => void deleteSubscriber()}
                                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                            >
                                {saving ? 'Menghapus...' : 'Ya, hapus'}
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </DashboardLayout>
    );
}
