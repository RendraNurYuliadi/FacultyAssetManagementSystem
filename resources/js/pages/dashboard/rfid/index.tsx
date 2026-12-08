import { useEffect, useMemo, useState, type FormEvent } from 'react';
import DashboardLayout from '@/components/layouts/DashboardLayout';
import AssetManagementBanner from '@/components/dashboard/AssetManagementBanner';
import DashboardMetricGrid from '@/components/dashboard/DashboardMetricGrid';
import StatusBadge from '@/components/dashboard/StatusBadge';
import Icon from '@/components/Icon';
import {
    managementErrorMessage,
    managementRequest,
} from '@/lib/management-client';

type RfidAsset = {
    id: string;
    code: string;
    name: string;
    category: 'Barang' | 'Ruangan';
    rfidCode: string;
    location: { name: string } | null;
    status: string;
};

type RfidDeviceState =
    | 'offline'
    | 'ready'
    | 'processing'
    | 'success'
    | 'failed';

type RfidDeviceEvent = {
    id: string;
    state: Exclude<RfidDeviceState, 'offline'>;
    message: string;
    occurredAt: string;
};

type RfidDeviceStatus = {
    online: boolean;
    state: RfidDeviceState;
    message: string;
    lastSeenAt: string | null;
    events: RfidDeviceEvent[];
};

type ReturnAsset = {
    id: string;
    inspectedAt?: string;
    inspectionCondition?: string;
    availableAt?: string;
};

type ReturnRequest = {
    id: string;
    assets: ReturnAsset[];
};

type ManualAsset = RfidAsset & {
    returnRequestId?: string;
    returnAsset?: ReturnAsset;
};

const inputClass =
    'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-500 focus:ring-2 focus:ring-neutral-100';

const deviceStateLabels: Record<RfidDeviceState, string> = {
    offline: 'Perangkat offline',
    ready: 'Menunggu kartu',
    processing: 'Sedang memproses scan',
    success: 'Scan berhasil',
    failed: 'Scan gagal',
};

const deviceStateStyles: Record<RfidDeviceState, string> = {
    offline: 'border-neutral-200 bg-neutral-50 text-neutral-700',
    ready: 'border-orange-200 bg-orange-50 text-orange-800',
    processing: 'border-blue-200 bg-blue-50 text-blue-800',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    failed: 'border-red-200 bg-red-50 text-red-800',
};

function normalizeRfid(value: string) {
    return value.trim().replace(/\s/g, '').toUpperCase();
}

export default function RfidManagementPage() {
    const [assets, setAssets] = useState<RfidAsset[]>([]);
    const [returns, setReturns] = useState<ReturnRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);
    const [mode, setMode] = useState<'rfid' | 'manual' | 'device'>('rfid');
    const [rfidCode, setRfidCode] = useState('');
    const [search, setSearch] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [resettingDevice, setResettingDevice] = useState(false);
    const [deviceStatus, setDeviceStatus] = useState<RfidDeviceStatus>({
        online: false,
        state: 'offline',
        message: 'Belum ada sinyal dari ESP.',
        lastSeenAt: null,
        events: [],
    });
    const [deviceStatusError, setDeviceStatusError] = useState('');
    const [updatingAssetId, setUpdatingAssetId] = useState('');
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    useEffect(() => {
        let active = true;
        setLoading(true);
        setLoadError('');

        Promise.all([
            managementRequest<{ assets: RfidAsset[] }>('/api/rfid/assets'),
            managementRequest<{ returns: ReturnRequest[] }>(
                '/api/returns/inspection',
            ),
        ])
            .then(([assetResult, returnResult]) => {
                if (!active) return;
                setAssets(assetResult.assets);
                setReturns(returnResult.returns);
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
    }, [reloadKey]);

    useEffect(() => {
        if (mode !== 'device') return;

        let active = true;
        let checking = false;
        const checkStatus = async () => {
            if (checking) return;
            checking = true;
            try {
                const status = await managementRequest<RfidDeviceStatus>(
                    '/api/rfid/device/status',
                );
                if (active) {
                    setDeviceStatus(status);
                    setDeviceStatusError('');
                }
            } catch (cause) {
                if (active) {
                    setDeviceStatusError(managementErrorMessage(cause));
                }
            } finally {
                checking = false;
            }
        };

        void checkStatus();
        const interval = window.setInterval(() => {
            void checkStatus();
        }, 2000);

        return () => {
            active = false;
            window.clearInterval(interval);
        };
    }, [mode]);

    const manualAssets = useMemo(() => {
        const query = search.trim().toLowerCase();
        return assets
            .filter(
                (asset) =>
                    asset.status === 'Diproses Peminjam' ||
                    asset.status === 'Dipinjam' ||
                    asset.status === 'Diproses Pengembalian',
            )
            .map((asset): ManualAsset => {
                if (asset.status !== 'Diproses Pengembalian') return asset;
                const returnRequest = returns.find((item) =>
                    item.assets.some(
                        (returnAsset) =>
                            returnAsset.id === asset.id &&
                            !returnAsset.availableAt,
                    ),
                );
                return {
                    ...asset,
                    returnRequestId: returnRequest?.id,
                    returnAsset: returnRequest?.assets.find(
                        (returnAsset) => returnAsset.id === asset.id,
                    ),
                };
            })
            .filter(
                (asset) =>
                    !query ||
                    `${asset.code} ${asset.name} ${asset.location?.name ?? ''}`
                        .toLowerCase()
                        .includes(query),
            );
    }, [assets, returns, search]);

    const metrics = [
        {
            label: 'Total aset',
            value: assets.length,
            icon: 'package' as const,
            description: 'Terdaftar di RFID & IoT',
        },
        {
            label: 'Menunggu diambil',
            value: assets.filter(
                (asset) => asset.status === 'Diproses Peminjam',
            ).length,
            icon: 'clock' as const,
            description: 'Perlu dipindai saat penyerahan',
        },
        {
            label: 'Menunggu dipindai',
            value: assets.filter(
                (asset) => asset.status === 'Diproses Pengembalian',
            ).length,
            icon: 'rfid' as const,
            description: 'Pengembalian belum dirilis',
        },
        {
            label: 'Kode RFID terpasang',
            value: assets.filter((asset) => Boolean(asset.rfidCode)).length,
            icon: 'tag' as const,
            description: 'Aset dengan kode terdaftar',
        },
    ];

    async function scanRfid(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError('');
        setNotice('');
        const scannedCode = rfidCode.trim();
        if (!scannedCode) {
            setError('Pindai atau masukkan kode RFID terlebih dahulu.');
            return;
        }

        const asset = assets.find(
            (item) => normalizeRfid(item.rfidCode) === normalizeRfid(scannedCode),
        );
        if (!asset) {
            setError('Kode RFID tidak cocok dengan aset mana pun.');
            return;
        }

        if (
            asset.status !== 'Diproses Peminjam' &&
            asset.status !== 'Diproses Pengembalian'
        ) {
            setError(
                asset.status === 'Dipinjam'
                    ? 'Ajukan pengembalian terlebih dahulu. Setelah aset berstatus Diproses Pengembalian dan pemeriksaannya selesai, pindai RFID untuk mengubahnya menjadi Tersedia.'
                    : `RFID hanya dapat mengubah Diproses Peminjam menjadi Dipinjam atau Diproses Pengembalian menjadi Tersedia. Status aset saat ini: ${asset.status}.`,
            );
            return;
        }

        setSubmitting(true);
        try {
            const result = await managementRequest<{
                asset: { status: string };
            }>('/api/rfid/assets', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    method: 'rfid',
                    rfidCode: scannedCode,
                }),
            });
            setNotice(
                `${asset.name}: status berubah dari ${asset.status} menjadi ${result.asset.status}.`,
            );

            setRfidCode('');
            setReloadKey((value) => value + 1);
        } catch (cause) {
            setError(managementErrorMessage(cause));
        } finally {
            setSubmitting(false);
        }
    }

    async function updateManually(asset: ManualAsset) {
        let returnRequestId: string | undefined;
        if (asset.status === 'Diproses Pengembalian') {
            if (!asset.returnRequestId || !asset.returnAsset) {
                setError(
                    'Data pengajuan pengembalian untuk aset ini tidak ditemukan.',
                );
                return;
            }
            returnRequestId = asset.returnRequestId;
            if (!asset.returnAsset.inspectedAt) {
                setError(
                    'Periksa kondisi aset terlebih dahulu sebelum menandainya tersedia.',
                );
                return;
            }
            if (asset.returnAsset.inspectionCondition !== 'Baik') {
                setError(
                    'Aset yang kondisinya rusak tidak dapat ditandai tersedia.',
                );
                return;
            }
        }

        const nextStatus =
            asset.status === 'Diproses Peminjam'
                ? 'Dipinjam'
                : asset.status === 'Dipinjam'
                  ? 'Diproses Peminjam'
                  : 'Tersedia';
        setError('');
        setNotice('');
        setUpdatingAssetId(asset.id);
        try {
            if (asset.status === 'Diproses Pengembalian') {
                if (!returnRequestId) {
                    throw new Error(
                        'Data pengajuan pengembalian untuk aset ini tidak ditemukan.',
                    );
                }
                await managementRequest(
                    `/api/returns/${encodeURIComponent(returnRequestId)}/release`,
                    {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            assetId: asset.id,
                            method: 'manual',
                        }),
                    },
                );
            } else {
                await managementRequest('/api/rfid/assets', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        method: 'manual',
                        assetId: asset.id,
                    }),
                });
            }
            setNotice(
                `${asset.name}: status berhasil diubah menjadi ${nextStatus}.`,
            );
            setReloadKey((value) => value + 1);
        } catch (cause) {
            setError(managementErrorMessage(cause));
        } finally {
            setUpdatingAssetId('');
        }
    }

    async function resetDevice() {
        if (
            !window.confirm(
                'Kirim perintah restart ke ESP-12F RFID? Perangkat harus menyala dan tersambung ke Wi-Fi.',
            )
        ) {
            return;
        }

        setError('');
        setNotice('');
        setResettingDevice(true);
        try {
            const result = await managementRequest<{ message: string }>(
                '/api/rfid/device/reset',
                { method: 'POST' },
            );
            setNotice(result.message);
        } catch (cause) {
            setError(managementErrorMessage(cause));
        } finally {
            setResettingDevice(false);
        }
    }

    return (
        <DashboardLayout>
            <div className="w-full min-w-0 space-y-6">
                <AssetManagementBanner
                    title="RFID & IoT."
                    description="Kelola perubahan status aset melalui RFID atau aksi manual, serta kirim perintah restart ke ESP-12F yang tersambung ke Wi-Fi."
                    contextLabel="Kontrol status aset"
                    icon="rfid"
                    statusLabel="Kontrol RFID & ESP-12F"
                    metrics={[]}
                />
                <DashboardMetricGrid metrics={metrics} />

                {loadError && (
                    <div
                        role="alert"
                        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                    >
                        {loadError}
                        <button
                            type="button"
                            onClick={() => setReloadKey((value) => value + 1)}
                            className="ml-3 font-semibold underline"
                        >
                            Coba lagi
                        </button>
                    </div>
                )}
                {error && (
                    <p
                        role="alert"
                        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                    >
                        {error}
                    </p>
                )}
                {notice && (
                    <p
                        role="status"
                        className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
                    >
                        {notice}
                    </p>
                )}

                <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
                    <div className="flex flex-wrap gap-2 border-b border-neutral-100 p-5">
                        <button
                            type="button"
                            onClick={() => setMode('rfid')}
                            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                                mode === 'rfid'
                                    ? 'bg-neutral-900 text-white'
                                    : 'border border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                            }`}
                        >
                            <Icon name="rfid" size={16} />
                            Pindai RFID
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode('manual')}
                            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                                mode === 'manual'
                                    ? 'bg-neutral-900 text-white'
                                    : 'border border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                            }`}
                        >
                            <Icon name="mouse-pointer-click" size={16} />
                            Ubah manual
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode('device')}
                            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                                mode === 'device'
                                    ? 'bg-neutral-900 text-white'
                                    : 'border border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                            }`}
                        >
                            <Icon name="refresh-cw" size={16} />
                            Perangkat RFID
                        </button>
                    </div>

                    {mode === 'rfid' ? (
                        <form
                            onSubmit={scanRfid}
                            className="w-full space-y-5 p-5 sm:p-8"
                        >
                            <div className="text-center">
                                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-800">
                                    <Icon name="rfid" size={28} />
                                </span>
                                <h2 className="mt-4 text-lg font-semibold text-neutral-900">
                                    Pindai kode RFID aset
                                </h2>
                                <p className="mt-2 text-sm leading-6 text-neutral-500">
                                    Hubungkan RFID reader yang berfungsi sebagai
                                    keyboard, lalu pindai kode. Untuk pengambilan
                                    yang disetujui status berubah menjadi
                                    Dipinjam. Untuk pengembalian, simpan
                                    pemeriksaan kondisi lalu ubah status menjadi
                                    Tersedia melalui tab Ubah manual.
                                </p>
                            </div>
                            <label className="block space-y-2">
                                <span className="text-sm font-medium text-neutral-700">
                                    Kode RFID
                                </span>
                                <input
                                    autoFocus
                                    value={rfidCode}
                                    onChange={(event) =>
                                        setRfidCode(event.target.value)
                                    }
                                    maxLength={200}
                                    placeholder="Pindai atau ketik kode RFID"
                                    className={inputClass}
                                />
                            </label>
                            <button
                                type="submit"
                                disabled={submitting || loading}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-neutral-900 px-4 py-3 text-sm font-semibold text-white hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Icon name="search" size={16} />
                                {submitting ? 'Memproses...' : 'Pindai RFID'}
                            </button>
                        </form>
                    ) : mode === 'device' ? (
                        <div className="space-y-5 p-5 sm:p-8">
                            <div>
                                <h2 className="text-base font-semibold text-neutral-900">
                                    Perangkat RFID ESP-12F
                                </h2>
                                <p className="mt-1 max-w-2xl text-sm leading-6 text-neutral-500">
                                    Restart jarak jauh hanya bekerja saat ESP
                                    menyala dan tersambung ke internet. Perangkat
                                    memeriksa perintah setiap 10 detik. Ini
                                    melakukan restart perangkat lunak, bukan
                                    memutus daya.
                                </p>
                            </div>
                            <div
                                aria-live="polite"
                                className={`rounded-2xl border p-4 ${deviceStateStyles[deviceStatus.state]}`}
                            >
                                <div className="flex items-start gap-3">
                                    <span
                                        className={`mt-1 inline-flex size-3 shrink-0 rounded-full ${
                                            deviceStatus.state === 'processing'
                                                ? 'animate-ping bg-blue-500'
                                                : deviceStatus.state ===
                                                    'success'
                                                  ? 'animate-pulse bg-emerald-500'
                                                  : deviceStatus.state ===
                                                      'failed'
                                                    ? 'animate-pulse bg-red-500'
                                                    : deviceStatus.online
                                                      ? 'bg-emerald-500'
                                                      : 'bg-neutral-400'
                                        }`}
                                    />
                                    <div className="min-w-0 flex-1">
                                        <p className="font-semibold">
                                            {deviceStateLabels[
                                                deviceStatus.state
                                            ]}
                                        </p>
                                        <p className="mt-1 text-sm opacity-80">
                                            {deviceStatusError ||
                                                deviceStatus.message}
                                        </p>
                                        <p className="mt-2 text-xs opacity-70">
                                            Sinyal terakhir:{' '}
                                            {deviceStatus.lastSeenAt
                                                ? new Date(
                                                      deviceStatus.lastSeenAt,
                                                  ).toLocaleTimeString(
                                                      'id-ID',
                                                  )
                                                : 'belum diterima'}
                                        </p>
                                    </div>
                                    {deviceStatus.state === 'processing' && (
                                        <Icon
                                            name="refresh-cw"
                                            size={17}
                                            className="shrink-0 animate-spin"
                                        />
                                    )}
                                </div>
                            </div>
                            <div className="rounded-2xl border border-neutral-200 bg-white p-4">
                                <h3 className="text-sm font-semibold text-neutral-900">
                                    Aktivitas sensor terbaru
                                </h3>
                                {deviceStatus.events.length ? (
                                    <ul className="mt-3 space-y-3">
                                        {deviceStatus.events.map((event) => (
                                            <li
                                                key={event.id}
                                                className="flex items-start gap-3 text-sm"
                                            >
                                                <span
                                                    className={`mt-1.5 size-2 shrink-0 rounded-full ${
                                                        event.state ===
                                                        'success'
                                                            ? 'bg-emerald-500'
                                                            : event.state ===
                                                                'failed'
                                                              ? 'bg-red-500'
                                                              : event.state ===
                                                                  'processing'
                                                                ? 'animate-pulse bg-blue-500'
                                                                : 'bg-orange-500'
                                                    }`}
                                                />
                                                <span className="min-w-0 flex-1 text-neutral-700">
                                                    <span className="font-medium">
                                                        {
                                                            deviceStateLabels[
                                                                event.state
                                                            ]
                                                        }
                                                    </span>
                                                    <span className="block text-xs text-neutral-500">
                                                        {event.message}
                                                    </span>
                                                </span>
                                                <time className="shrink-0 text-xs text-neutral-400">
                                                    {new Date(
                                                        event.occurredAt,
                                                    ).toLocaleTimeString(
                                                        'id-ID',
                                                    )}
                                                </time>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="mt-2 text-sm text-neutral-500">
                                        Belum ada scan dari sensor.
                                    </p>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => void resetDevice()}
                                disabled={resettingDevice}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 transition hover:border-red-300 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Icon
                                    name="refresh-cw"
                                    size={16}
                                    className={
                                        resettingDevice ? 'animate-spin' : ''
                                    }
                                />
                                {resettingDevice
                                    ? 'Mengirim perintah...'
                                    : 'Restart ESP-12F'}
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-4 p-5">
                            <div>
                                <h2 className="text-base font-semibold text-neutral-900">
                                    Perubahan status manual
                                </h2>
                                <p className="mt-1 text-sm text-neutral-500">
                                    Ubah Diproses Peminjam menjadi Dipinjam,
                                    kembalikan Dipinjam ke Diproses Peminjam,
                                    atau tandai Diproses Pengembalian menjadi
                                    Tersedia setelah pemeriksaan kondisi.
                                </p>
                            </div>
                            <input
                                type="search"
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Cari nama, kode, atau lokasi aset"
                                className={inputClass}
                            />
                            {loading ? (
                                <p className="py-8 text-center text-sm text-neutral-500">
                                    Memuat aset...
                                </p>
                            ) : manualAssets.length ? (
                                <div className="overflow-x-auto">
                                    <table className="dashboard-table-sticky-actions w-full min-w-[700px] text-left">
                                        <thead className="bg-neutral-50 text-xs font-semibold uppercase tracking-wide text-neutral-500">
                                            <tr>
                                                <th className="px-4 py-3">Aset</th>
                                                <th className="px-4 py-3">Lokasi</th>
                                                <th className="px-4 py-3">Status</th>
                                                <th className="dashboard-table-action-cell dashboard-table-action-header px-4 py-3 text-right">Aksi</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-neutral-100">
                                            {manualAssets.map((asset) => (
                                                <tr key={asset.id}>
                                                    <td className="px-4 py-4">
                                                        <p className="text-sm font-semibold text-neutral-900">
                                                            {asset.name}
                                                        </p>
                                                        <p className="mt-1 text-xs text-neutral-500">
                                                            {asset.code} ·{' '}
                                                            {asset.category}
                                                        </p>
                                                    </td>
                                                    <td className="px-4 py-4 text-sm text-neutral-600">
                                                        {asset.location?.name || '—'}
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <StatusBadge status={asset.status} />
                                                    </td>
                                                    <td className="dashboard-table-action-cell px-4 py-4 text-right">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                void updateManually(
                                                                    asset,
                                                                )
                                                            }
                                                            disabled={
                                                                updatingAssetId ===
                                                                    asset.id ||
                                                                (asset.status ===
                                                                    'Diproses Pengembalian' &&
                                                                    (!asset.returnAsset
                                                                        ?.inspectedAt ||
                                                                        asset
                                                                            .returnAsset
                                                                            .inspectionCondition !==
                                                                            'Baik'))
                                                            }
                                                            className={`rounded-lg border px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                                                                asset.status ===
                                                                'Diproses Peminjam'
                                                                    ? 'border-green-200 bg-green-50 text-green-700 hover:border-green-300 hover:bg-green-100'
                                                                    : asset.status ===
                                                                        'Dipinjam'
                                                                      ? 'border-red-200 bg-red-50 text-red-700 hover:border-red-300 hover:bg-red-100'
                                                                      : 'border-orange-200 bg-orange-50/50 text-neutral-700 hover:border-orange-300 hover:bg-orange-50'
                                                            }`}
                                                        >
                                                            {updatingAssetId ===
                                                            asset.id
                                                                ? 'Menyimpan...'
                                                                : asset.status ===
                                                                    'Diproses Peminjam'
                                                                  ? 'Tandai Dipinjam'
                                                                  : asset.status ===
                                                                      'Dipinjam'
                                                                    ? 'Kembalikan ke Diproses Peminjam'
                                                                    : !asset
                                                                          .returnAsset
                                                                          ?.inspectedAt
                                                                      ? 'Periksa kondisi dahulu'
                                                                      : asset
                                                                            .returnAsset
                                                                            .inspectionCondition !==
                                                                          'Baik'
                                                                        ? 'Aset perlu perbaikan'
                                                                        : 'Tandai Tersedia'}
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <p className="rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-8 text-center text-sm text-neutral-500">
                                    Tidak ada aset dengan status yang perlu
                                    diubah.
                                </p>
                            )}
                        </div>
                    )}
                </section>
            </div>
        </DashboardLayout>
    );
}