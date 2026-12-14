import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import DashboardLayout from '../../../components/layouts/DashboardLayout';
import AssetManagementBanner from '../../../components/dashboard/AssetManagementBanner';
import Icon from '../../../components/Icon';
import {
    BookingCalendar,
    buildBookings,
    type Asset,
    type Borrowing,
} from '../index';
import { Head, usePage } from '../../../lib/next-compat';
import {
    managementErrorMessage,
    managementRequest,
} from '../../../lib/management-client';

type DashboardUser = {
    role: 'admin' | 'pengelola' | 'peminjam';
};

export default function BorrowingCalendarPage() {
    const { auth } = usePage<{
        auth: { user: DashboardUser | null };
    }>().props;
    const role = auth.user?.role ?? 'peminjam';
    const [assets, setAssets] = useState<Asset[]>([]);
    const [borrowings, setBorrowings] = useState<Borrowing[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [refreshKey, setRefreshKey] = useState(0);
    const refreshInProgress = useRef(false);

    const refresh = useCallback(async (background = false) => {
        if (refreshInProgress.current) return;
        refreshInProgress.current = true;
        if (!background) setLoading(true);
        setError('');
        try {
            const [assetResult, borrowingResult] = await Promise.all([
                managementRequest<{ assets: Asset[] }>(
                    role === 'peminjam'
                        ? '/api/catalog/assets'
                        : '/api/admin/assets',
                    { cacheDurationMs: 0 },
                ),
                managementRequest<{ borrowings: Borrowing[] }>(
                    '/api/borrowings/calendar',
                    { cacheDurationMs: 0 },
                ),
            ]);
            setAssets(assetResult.assets);
            setBorrowings(borrowingResult.borrowings);
        } catch (requestError) {
            setError(managementErrorMessage(requestError));
        } finally {
            refreshInProgress.current = false;
            if (!background) setLoading(false);
        }
    }, [role]);

    useEffect(() => {
        void refresh();
    }, [refresh, refreshKey]);

    useEffect(() => {
        function reloadWhenVisible() {
            if (document.visibilityState === 'visible') {
                void refresh(true);
            }
        }

        const interval = window.setInterval(reloadWhenVisible, 30_000);
        window.addEventListener('focus', reloadWhenVisible);
        window.addEventListener('fams:data-changed', reloadWhenVisible);
        document.addEventListener('visibilitychange', reloadWhenVisible);

        return () => {
            window.clearInterval(interval);
            window.removeEventListener('focus', reloadWhenVisible);
            window.removeEventListener('fams:data-changed', reloadWhenVisible);
            document.removeEventListener(
                'visibilitychange',
                reloadWhenVisible,
            );
        };
    }, [refresh]);

    const bookings = useMemo(
        () => buildBookings(borrowings, assets),
        [borrowings, assets],
    );

    return (
        <DashboardLayout>
            <Head title="Kalender Peminjaman — FAMS" />
            <div className="w-full min-w-0 space-y-6">
                <AssetManagementBanner
                    title="Kalender Peminjaman."
                    description="Pantau jadwal dan status peminjaman aset yang sama di semua role."
                    contextLabel="Kalender Peminjaman"
                    icon="calendar-days"
                    statusLabel={loading ? 'Memuat jadwal' : 'Jadwal terkini'}
                    actions={
                        <button
                            type="button"
                            onClick={() => setRefreshKey((key) => key + 1)}
                            disabled={loading}
                            className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-[9px] font-medium text-white/90 transition hover:bg-white/15 disabled:opacity-50"
                        >
                            <Icon
                                name="refresh-cw"
                                size={13}
                                className={loading ? 'animate-spin' : ''}
                            />
                            {loading ? 'Memuat jadwal' : 'Perbarui jadwal'}
                        </button>
                    }
                />

                {error && (
                    <div
                        role="alert"
                        className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center"
                    >
                        <Icon name="alert-circle" size={18} />
                        <p className="flex-1">{error}</p>
                        <button
                            type="button"
                            onClick={() => setRefreshKey((key) => key + 1)}
                            className="font-semibold underline"
                        >
                            Coba lagi
                        </button>
                    </div>
                )}

                {loading ? (
                    <div className="rounded-2xl border border-orange-200 bg-white p-8 text-center text-sm text-neutral-500">
                        Memuat kalender peminjaman...
                    </div>
                ) : (
                    <BookingCalendar bookings={bookings} />
                )}
            </div>
        </DashboardLayout>
    );
}
