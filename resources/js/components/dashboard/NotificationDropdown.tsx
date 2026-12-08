import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from '../Icon';
import {
    managementErrorMessage,
    managementRequest,
} from '../../lib/management-client';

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
};

const severityStyles: Record<NotificationItem['severity'], string> = {
    info: 'bg-blue-50 text-blue-700 ring-blue-200',
    success: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    warning: 'bg-amber-50 text-amber-800 ring-amber-200',
    error: 'bg-red-50 text-red-700 ring-red-200',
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
    });
}

export default function NotificationDropdown() {
    const [open, setOpen] = useState(false);
    const [notifications, setNotifications] = useState<NotificationItem[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [selected, setSelected] = useState<NotificationItem | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const loadNotifications = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const result = await managementRequest<NotificationResponse>(
                '/api/notifications?limit=5',
                { cacheDurationMs: 0 },
            );
            setNotifications(result.notifications);
            setUnreadCount(result.unreadCount);
        } catch (requestError) {
            setError(managementErrorMessage(requestError));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadNotifications();
    }, [loadNotifications]);

    useEffect(() => {
        if (!open) return;
        void loadNotifications();
        const timer = window.setInterval(() => {
            void loadNotifications();
        }, 60_000);
        const previousOverflow = document.body.style.overflow;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setSelected(null);
                setOpen(false);
            }
        };
        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            window.clearInterval(timer);
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [open, loadNotifications]);

    async function markAsRead(notification: NotificationItem) {
        if (notification.status === 'unread') {
            try {
                await managementRequest(`/api/notifications/${notification.id}`, {
                    method: 'PATCH',
                });
                await loadNotifications();
                setSelected({ ...notification, status: 'read' });
            } catch (requestError) {
                setError(managementErrorMessage(requestError));
            }
        }
        setSelected(notification);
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

    return (
        <div className="relative">
            <button
                type="button"
                onClick={() => setOpen(!open)}
                aria-label={`Notifikasi${unreadCount ? `, ${unreadCount} belum dibaca` : ''}`}
                aria-expanded={open}
                aria-haspopup="dialog"
                className="relative flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white/85 transition hover:bg-white/10 hover:text-white"
            >
                <Icon name="bell" size={20} />
                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex min-w-5 items-center justify-center rounded-full border-2 border-charcoal-900 bg-emerald-500 px-1 text-[9px] font-bold text-white">
                        {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                )}
            </button>

            {open &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[100] flex items-start justify-end bg-neutral-950/45 p-3 pt-[72px] backdrop-blur-sm sm:p-6 sm:pt-[88px]"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setSelected(null);
                                setOpen(false);
                            }
                        }}
                    >
                        <section
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="notification-modal-title"
                            className="w-full max-w-lg overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl"
                        >
                            <div className="flex items-center justify-between gap-2 border-b border-neutral-100 px-4 py-4 sm:px-5">
                                <div>
                                    <h2
                                        id="notification-modal-title"
                                        className="text-sm font-semibold text-neutral-900"
                                    >
                                        Notifikasi
                                    </h2>
                                    <p className="mt-0.5 text-[10px] leading-4 text-neutral-400">
                                        {unreadCount} belum dibaca · 5 terbaru
                                    </p>
                                </div>
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={markAllAsRead}
                                        disabled={!unreadCount}
                                        title="Tandai semua sudah dibaca"
                                        aria-label="Tandai semua sudah dibaca"
                                        className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-950 disabled:opacity-40"
                                    >
                                        <Icon name="check" size={16} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setOpen(false)}
                                        aria-label="Tutup notifikasi"
                                        className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-950"
                                    >
                                        <Icon name="close" size={18} />
                                    </button>
                                </div>
                            </div>

                            {error && (
                                <p
                                    role="alert"
                                    className="border-b border-red-100 bg-red-50 px-5 py-3 text-xs text-red-700"
                                >
                                    {error}
                                </p>
                            )}

                            <div className="max-h-[min(60dvh,420px)] overflow-y-auto">
                                {loading && notifications.length === 0 ? (
                                    <p className="px-5 py-10 text-center text-xs text-neutral-500">
                                        Memuat notifikasi...
                                    </p>
                                ) : notifications.length ? (
                                    notifications.map((item) => (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => void markAsRead(item)}
                                            className={`flex w-full gap-3 border-b border-neutral-100 px-4 py-4 text-left transition hover:bg-neutral-50 sm:px-5 ${
                                                item.status === 'unread'
                                                    ? 'bg-neutral-50/80'
                                                    : ''
                                            }`}
                                        >
                                            <span
                                                className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl ring-1 ${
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
                                                    size={16}
                                                />
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className="flex items-start justify-between gap-2">
                                                    <span className="text-xs font-semibold break-words text-neutral-800">
                                                        {item.title}
                                                    </span>
                                                    {item.status === 'unread' && (
                                                        <span className="mt-1 size-1.5 shrink-0 rounded-full bg-primary-600" />
                                                    )}
                                                </span>
                                                <span className="mt-1 block line-clamp-2 text-[11px] leading-5 break-words text-neutral-500">
                                                    {item.description}
                                                </span>
                                                <span className="mt-2 block text-[10px] text-neutral-400">
                                                    {formatTime(item.createdAt)}
                                                </span>
                                            </span>
                                        </button>
                                    ))
                                ) : (
                                    <p className="px-5 py-10 text-center text-xs text-neutral-500">
                                        Belum ada notifikasi.
                                    </p>
                                )}
                            </div>

                            <div className="border-t border-neutral-100 p-3 text-center">
                                <a
                                    href="/dashboard/notifikasi"
                                    onClick={() => setOpen(false)}
                                    className="text-xs font-semibold text-neutral-700 hover:text-neutral-950"
                                >
                                    Lihat semua notifikasi
                                </a>
                            </div>
                        </section>

                        {selected && (
                            <div
                                className="fixed inset-0 z-[110] flex items-center justify-center bg-neutral-950/45 p-4"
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
                                    className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-5 shadow-2xl"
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
                                            <h3
                                                id="notification-detail-title"
                                                className="mt-3 text-base font-bold text-neutral-900"
                                            >
                                                {selected.title}
                                            </h3>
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
                                    <dl className="mt-4 grid grid-cols-[90px_1fr] gap-x-3 gap-y-2 border-t border-neutral-100 pt-4 text-xs">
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
                                                <dt className="text-neutral-400">
                                                    Aktivitas
                                                </dt>
                                                <dd className="break-all text-neutral-700">
                                                    {selected.method}{' '}
                                                    {selected.path}
                                                </dd>
                                            </>
                                        )}
                                        <dt className="text-neutral-400">Status</dt>
                                        <dd className="capitalize text-neutral-700">
                                            {selected.status === 'read'
                                                ? 'Sudah dibaca'
                                                : 'Belum dibaca'}
                                        </dd>
                                    </dl>
                                    <a
                                        href={selected.href}
                                        onClick={() => setOpen(false)}
                                        className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-neutral-900 px-4 py-3 text-xs font-semibold text-white hover:bg-neutral-700"
                                    >
                                        Buka halaman terkait
                                    </a>
                                </section>
                            </div>
                        )}
                    </div>,
                    document.body,
                )}
        </div>
    );
}
