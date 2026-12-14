'use client';

import { useEffect, useState } from 'react';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import DashboardPageBanner from '../../components/dashboard/DashboardPageBanner';
import Icon from '../../components/Icon';
import { usePage } from '../../lib/next-compat';
import {
    managementErrorMessage,
    managementRequest,
} from '../../lib/management-client';

type ResetCounts = {
    borrowings: number;
    returns: number;
    complaints: number;
    notifications: number;
    activityLogs: number;
    assetsToRelease: number;
};

type DeletedCounts = {
    borrowings: number;
    returns: number;
    complaints: number;
    notifications: number;
    activityLogs: number;
    assetsReleased: number;
};

const emptyCounts: ResetCounts = {
    borrowings: 0,
    returns: 0,
    complaints: 0,
    notifications: 0,
    activityLogs: 0,
    assetsToRelease: 0,
};

const resetItems: { key: keyof ResetCounts; label: string }[] = [
    { key: 'borrowings', label: 'Peminjaman dan persetujuan' },
    { key: 'returns', label: 'Pengembalian, pemeriksaan, dan data QR' },
    { key: 'complaints', label: 'Laporan kerusakan dan riwayat pemeliharaan' },
    { key: 'notifications', label: 'Notifikasi seluruh role' },
    { key: 'activityLogs', label: 'Log aktivitas seluruh akun' },
    { key: 'assetsToRelease', label: 'Status aset operasional yang dikembalikan ke Tersedia' },
];

const inputClass =
    'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-500 focus:ring-2 focus:ring-neutral-100 disabled:cursor-not-allowed disabled:bg-neutral-50 disabled:text-neutral-400';

export default function AssetDataSettings() {
    const { props } = usePage<{
        auth: { user: { role: string } | null };
    }>();
    const isAdmin = props.auth.user?.role === 'admin';
    const [counts, setCounts] = useState<ResetCounts | null>(null);
    const [confirmation, setConfirmation] = useState('');
    const [loading, setLoading] = useState(true);
    const [resetting, setResetting] = useState(false);
    const [loadError, setLoadError] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState<DeletedCounts | null>(null);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let active = true;
        if (!isAdmin) {
            setLoading(false);
            return () => {
                active = false;
            };
        }

        setLoading(true);
        managementRequest<{ counts: ResetCounts }>(
            '/api/admin/asset-data-reset',
            { cacheDurationMs: 0 },
        )
            .then((result) => {
                if (!result.counts) {
                    throw new Error('Pratinjau reset data tidak valid.');
                }
                if (active) {
                    setCounts(result.counts);
                    setLoadError('');
                }
            })
            .catch((cause: unknown) => {
                if (active) setLoadError(managementErrorMessage(cause));
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [isAdmin, reloadKey]);

    async function resetAssetData() {
        if (confirmation !== 'HAPUS' || !counts || resetting) return;

        setResetting(true);
        setError('');
        setSuccess(null);
        try {
            const result = await managementRequest<{
                deletedCounts: DeletedCounts;
            }>('/api/admin/asset-data-reset', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ confirmation }),
            });
            setSuccess(result.deletedCounts);
            setCounts(emptyCounts);
            setConfirmation('');
            setReloadKey((current) => current + 1);
        } catch (cause) {
            setError(managementErrorMessage(cause));
        } finally {
            setResetting(false);
        }
    }

    if (!isAdmin) {
        return (
            <DashboardLayout>
                <section className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm font-medium text-red-800">
                    Halaman Setting hanya dapat diakses oleh admin.
                </section>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="w-full min-w-0 space-y-6">
                <DashboardPageBanner
                    eyebrow="Administrasi"
                    title="Setting."
                    description="Reset data operasional aset secara menyeluruh. Data master aset dan akun tidak akan dihapus."
                    icon="settings"
                />

                <section className="overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-sm">
                    <header className="flex items-start gap-3 border-b border-amber-100 bg-amber-50 p-5 sm:p-6">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                            <Icon name="alert-circle" size={20} />
                        </span>
                        <div>
                            <h2 className="text-lg font-bold text-neutral-900">
                                Reset seluruh data operasional aset
                            </h2>
                            <p className="mt-1 text-sm leading-6 text-neutral-600">
                                Tindakan ini menghapus data semua akun dan tidak
                                dapat dibatalkan.
                            </p>
                        </div>
                    </header>

                    <div className="space-y-5 p-5 sm:p-6">
                        <div className="rounded-xl border border-neutral-200">
                            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-b border-neutral-200 bg-neutral-50 px-4 py-3 text-xs font-bold uppercase tracking-wide text-neutral-500">
                                <span>Data yang terdampak</span>
                                <span>Jumlah</span>
                            </div>
                            {resetItems.map((item) => (
                                <div
                                    key={item.key}
                                    className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-b border-neutral-100 px-4 py-3 text-sm last:border-b-0"
                                >
                                    <span className="text-neutral-700">
                                        {item.label}
                                    </span>
                                    <span className="font-semibold tabular-nums text-neutral-900">
                                        {loading
                                            ? '…'
                                            : (counts?.[item.key] ?? 0).toLocaleString(
                                                  'id-ID',
                                              )}
                                    </span>
                                </div>
                            ))}
                        </div>

                        <div className="space-y-2 text-sm leading-6 text-neutral-600">
                            <p>
                                Data QR, pemeriksaan aset, dan persetujuan
                                tersimpan bersama data pengembalian atau
                                peminjaman, sehingga ikut terhapus. Riwayat
                                pengajuan, laporan kerusakan, dan pemeliharaan
                                berada di data pengaduan.
                            </p>
                            <p>
                                Status aset yang sedang diproses atau dalam
                                Maintenance akan dikembalikan ke Tersedia.
                                Kondisi aset, aset master, barang, ruangan,
                                lokasi, akun, dan pengaturan lain tetap
                                dipertahankan. Status Tidak Aktif juga tidak
                                diubah.
                            </p>
                            <p>
                                Tidak ada koleksi laporan atau scan QR terpisah
                                yang perlu dihapus. Data laporan dihitung dari
                                koleksi operasional di atas.
                            </p>
                        </div>

                        {loadError && (
                            <p
                                role="alert"
                                className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                            >
                                {loadError}
                            </p>
                        )}
                        {error && (
                            <p
                                role="alert"
                                className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                            >
                                {error}
                            </p>
                        )}
                        {success && (
                            <div
                                role="status"
                                className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
                            >
                                <p className="font-semibold">
                                    Reset data operasional berhasil.
                                </p>
                                <p className="mt-1 leading-6">
                                    Data terhapus: {success.borrowings}{' '}
                                    peminjaman, {success.returns} pengembalian,{' '}
                                    {success.complaints} pengaduan,{' '}
                                    {success.notifications} notifikasi, dan{' '}
                                    {success.activityLogs} log aktivitas.
                                    Status {success.assetsReleased} aset
                                    diperbarui ke Tersedia.
                                </p>
                            </div>
                        )}

                        <div className="grid gap-3 border-t border-neutral-100 pt-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                            <label className="space-y-2 text-sm font-semibold text-neutral-700">
                                Ketik HAPUS untuk mengaktifkan reset
                                <input
                                    value={confirmation}
                                    onChange={(event) => {
                                        setConfirmation(event.target.value);
                                        setError('');
                                    }}
                                    placeholder="HAPUS"
                                    autoComplete="off"
                                    disabled={loading || resetting || !counts}
                                    className={inputClass}
                                />
                            </label>
                            <button
                                type="button"
                                onClick={() => void resetAssetData()}
                                disabled={
                                    loading ||
                                    resetting ||
                                    !counts ||
                                    confirmation !== 'HAPUS'
                                }
                                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-red-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Icon name="trash-2" size={17} />
                                {resetting
                                    ? 'Mereset data...'
                                    : 'Reset data operasional'}
                            </button>
                        </div>
                    </div>
                </section>
            </div>
        </DashboardLayout>
    );
}
