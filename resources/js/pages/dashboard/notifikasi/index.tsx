import { useCallback, useEffect, useRef, useState } from 'react';
import DashboardLayout from '../../../components/layouts/DashboardLayout';
import AssetManagementBanner from '../../../components/dashboard/AssetManagementBanner';
import ConfirmDeleteDialog from '../../../components/dashboard/ConfirmDeleteDialog';
import DashboardMetricGrid from '../../../components/dashboard/DashboardMetricGrid';
import Icon from '../../../components/Icon';
import {
    managementErrorMessage,
    managementRequest,
} from '../../../lib/management-client';

type NotificationItem = {
    id: string;
    title: string;
    description: string;
    severity: 'info' | 'success' | 'warning' | 'error';
    href: string;
    actorName: string;
    method: string;
    path: string;
    status: 'unread' | 'read';
    createdAt: string;
};

type NotificationResponse = {
    notifications: NotificationItem[];
    unreadCount: number;
    total: number;
    page: number;
    limit: number;
};

const pageSize = 20;

const severityStyles: Record<NotificationItem['severity'], string> = {
    info: 'border border-blue-200 bg-blue-50 text-blue-700 ring-blue-200',
    success:
        'border border-emerald-200 bg-emerald-50 text-emerald-700 ring-emerald-200',
    warning:
        'border border-amber-200 bg-amber-50 text-amber-800 ring-amber-200',
    error: 'border border-red-200 bg-red-50 text-red-700 ring-red-200',
};

function readStatusStyles(status: NotificationItem['status']) {
    return status === 'unread'
        ? 'border-blue-200 bg-blue-50 text-blue-700'
        : 'border-neutral-200 bg-neutral-50 text-neutral-600';
}

function formatTime(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleString('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export default function Notifications() {
    const [page, setPage] = useState(1);
    const [notifications, setNotifications] = useState<NotificationItem[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [total, setTotal] = useState(0);
    const [selected, setSelected] = useState<NotificationItem | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const skipNextLoad = useRef(false);

    const loadNotifications = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const result = await managementRequest<NotificationResponse>(
                `/api/notifications?page=${page}&limit=${pageSize}`,
                { cacheDurationMs: 0 },
            );
            setNotifications(result.notifications);
            setUnreadCount(result.unreadCount);
            setTotal(result.total);
        } catch (requestError) {
            setError(managementErrorMessage(requestError));
        } finally {
            setLoading(false);
        }
    }, [page]);

    useEffect(() => {
        if (skipNextLoad.current) {
            skipNextLoad.current = false;
            return;
        }
        void loadNotifications();
    }, [loadNotifications]);

    async function openNotification(notification: NotificationItem) {
        if (notification.status === 'unread') {
            try {
                await managementRequest(`/api/notifications/${notification.id}`, {
                    method: 'PATCH',
                });
                setSelected({ ...notification, status: 'read' });
                await loadNotifications();
            } catch (requestError) {
                setError(managementErrorMessage(requestError));
                return;
            }
        } else {
            setSelected(notification);
        }
    }

    async function markAllAsRead() {
        try {
            await managementRequest('/api/notifications/read-all', {
                method: 'PATCH',
            });
            await loadNotifications();
        } catch (requestError) {
            setError(managementErrorMessage(requestError));
        }
    }

    async function deleteAllNotifications() {
        if (deleting) return;
        setDeleting(true);
        setError('');
        setNotice('');
        try {
            const result = await managementRequest<{
                deletedCount: number;
            }>('/api/notifications', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ confirmation: 'HAPUS' }),
            });
            setNotifications([]);
            setUnreadCount(0);
            setTotal(0);
            if (page !== 1) {
                skipNextLoad.current = true;
                setPage(1);
            }
            setSelected(null);
            setConfirmDeleteOpen(false);
            setNotice(
                result.deletedCount > 0
                    ? `${result.deletedCount} notifikasi berhasil dihapus.`
                    : 'Tidak ada notifikasi untuk dihapus.',
            );
        } catch (requestError) {
            setError(managementErrorMessage(requestError));
        } finally {
            setDeleting(false);
        }
    }

    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const metrics = [
        {
            label: 'Total notifikasi',
            value: total,
            icon: 'bell' as const,
            description: 'Seluruh pemberitahuan',
        },
        {
            label: 'Belum dibaca',
            value: unreadCount,
            icon: 'clock' as const,
            description: 'Perlu ditinjau',
        },
        {
            label: 'Sudah dibaca',
            value: Math.max(0, total - unreadCount),
            icon: 'check-circle' as const,
            description: 'Telah dibuka',
        },
        {
            label: 'Halaman ini',
            value: notifications.length,
            icon: 'file-text' as const,
            description: 'Notifikasi ditampilkan',
        },
    ];

    return (
        <DashboardLayout>
            <div className="w-full min-w-0 space-y-6">
                <AssetManagementBanner
                    title="Notifikasi."
                    description="Semua pemberitahuan aktivitas sistem untuk akun Anda."
                    contextLabel="Pusat notifikasi"
                    icon="bell"
                    statusLabel={`${unreadCount.toLocaleString('id-ID')} belum dibaca`}
                    metrics={[]}
                />
                <DashboardMetricGrid
                    metrics={metrics}
                    actions={
                        <button
                            type="button"
                            onClick={() => setConfirmDeleteOpen(true)}
                            disabled={total === 0 || loading || deleting}
                            className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <Icon name="trash-2" size={15} />
                            Hapus semua notifikasi
                        </button>
                    }
                />

                <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
                    <div className="flex flex-col gap-3 border-b border-neutral-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                        <div>
                            <h2 className="text-sm font-bold text-neutral-900">
                                Semua notifikasi
                            </h2>
                            <p className="mt-1 text-xs text-neutral-500">
                                Klik notifikasi untuk melihat detail dan statusnya.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={markAllAsRead}
                            disabled={!unreadCount || loading}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-200 px-3.5 py-2.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <Icon name="check" size={15} />
                            Tandai semua dibaca
                        </button>
                    </div>

                    {notice && (
                        <p
                            role="status"
                            className="border-b border-emerald-100 bg-emerald-50 px-5 py-3 text-sm text-emerald-700"
                        >
                            {notice}
                        </p>
                    )}
                    {error && (
                        <p
                            role="alert"
                            className="border-b border-red-100 bg-red-50 px-5 py-3 text-sm text-red-700"
                        >
                            {error}
                        </p>
                    )}

                    {loading && notifications.length === 0 ? (
                        <p className="px-5 py-14 text-center text-sm text-neutral-500">
                            Memuat notifikasi...
                        </p>
                    ) : notifications.length ? (
                        <div className="divide-y divide-neutral-100">
                            {notifications.map((item) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => void openNotification(item)}
                                    className={`flex w-full items-start gap-4 px-4 py-4 text-left transition hover:bg-neutral-50 sm:px-5 ${
                                        item.status === 'unread'
                                            ? 'bg-primary-50/40'
                                            : ''
                                    }`}
                                >
                                    <span
                                        className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 ${
                                            severityStyles[item.severity]
                                        }`}
                                    >
                                        <Icon
                                            name={
                                                item.severity === 'error' ||
                                                item.severity === 'warning'
                                                    ? 'alert-circle'
                                                    : 'bell'
                                            }
                                            size={17}
                                        />
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="flex flex-wrap items-center gap-2">
                                            <span className="text-sm font-semibold text-neutral-900">
                                                {item.title}
                                            </span>
                                            <span
                                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ring-1 ${
                                                    severityStyles[item.severity]
                                                }`}
                                            >
                                                {item.severity}
                                            </span>
                                        </span>
                                        <span className="mt-1 block text-xs leading-5 text-neutral-600">
                                            {item.description}
                                        </span>
                                        <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-neutral-400">
                                            <span>{formatTime(item.createdAt)}</span>
                                            <span>Oleh {item.actorName}</span>
                                            <span
                                                className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${readStatusStyles(item.status)}`}
                                            >
                                                {item.status === 'read'
                                                    ? 'Sudah dibaca'
                                                    : 'Belum dibaca'}
                                            </span>
                                        </span>
                                    </span>
                                    <Icon
                                        name="chevron-right"
                                        size={16}
                                        className="mt-2 shrink-0 text-neutral-400"
                                    />
                                </button>
                            ))}
                        </div>
                    ) : (
                        <p className="px-5 py-14 text-center text-sm text-neutral-500">
                            Belum ada notifikasi.
                        </p>
                    )}

                    <div className="flex items-center justify-between gap-3 border-t border-neutral-100 px-4 py-4 sm:px-5">
                        <p className="text-xs text-neutral-500">
                            Halaman {page} dari {totalPages}
                        </p>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                disabled={page <= 1 || loading}
                                onClick={() => setPage((value) => value - 1)}
                                className="rounded-lg border border-neutral-200 px-3 py-2 text-xs font-semibold text-neutral-700 disabled:opacity-40"
                            >
                                Sebelumnya
                            </button>
                            <button
                                type="button"
                                disabled={page >= totalPages || loading}
                                onClick={() => setPage((value) => value + 1)}
                                className="rounded-lg border border-neutral-200 px-3 py-2 text-xs font-semibold text-neutral-700 disabled:opacity-40"
                            >
                                Berikutnya
                            </button>
                        </div>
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
                        aria-labelledby="notification-detail-title"
                        className="w-full max-w-lg rounded-2xl border border-neutral-200 bg-white p-5 shadow-2xl"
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
                                    id="notification-detail-title"
                                    className="mt-3 text-lg font-bold text-neutral-900"
                                >
                                    {selected.title}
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
                        <p className="mt-3 text-sm leading-6 text-neutral-600">
                            {selected.description}
                        </p>
                        <dl className="mt-5 grid grid-cols-[100px_1fr] gap-x-3 gap-y-3 border-t border-neutral-100 pt-4 text-xs">
                            <dt className="text-neutral-400">Pengguna</dt>
                            <dd className="font-medium text-neutral-700">
                                {selected.actorName}
                            </dd>
                            <dt className="text-neutral-400">Waktu</dt>
                            <dd className="text-neutral-700">
                                {formatTime(selected.createdAt)}
                            </dd>
                            {selected.method && selected.path && (
                                <>
                                    <dt className="text-neutral-400">Aksi</dt>
                                    <dd className="break-all text-neutral-700">
                                        {selected.method} {selected.path}
                                    </dd>
                                </>
                            )}
                            <dt className="text-neutral-400">Status baca</dt>
                            <dd>
                                <span
                                    className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold capitalize ${readStatusStyles(selected.status)}`}
                                >
                                {selected.status === 'read'
                                    ? 'Sudah dibaca'
                                    : 'Belum dibaca'}
                                </span>
                            </dd>
                        </dl>
                        <a
                            href={selected.href}
                            className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-neutral-900 px-4 py-3 text-xs font-semibold text-white hover:bg-neutral-700"
                        >
                            Buka halaman terkait
                        </a>
                    </section>
                </div>
            )}
            <ConfirmDeleteDialog
                open={confirmDeleteOpen}
                title="Hapus semua notifikasi?"
                description="Semua notifikasi pada akun Anda, termasuk yang belum dibaca, akan dihapus permanen. Tindakan ini tidak dapat dibatalkan."
                onCancel={() => setConfirmDeleteOpen(false)}
                onConfirm={() => void deleteAllNotifications()}
                loading={deleting}
            />
        </DashboardLayout>
    );
}
