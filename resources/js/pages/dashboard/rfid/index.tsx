import { useEffect, useMemo, useRef, useState } from 'react';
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

export default function RfidManagementPage() {
    const [assets, setAssets] = useState<RfidAsset[]>([]);
    const [returns, setReturns] = useState<ReturnRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);
    const [mode, setMode] = useState<'manual' | 'rfid' | 'qr'>('rfid');
    const [search, setSearch] = useState('');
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
    const [qrPayload, setQrPayload] = useState('');
    const [startingQrCamera, setStartingQrCamera] = useState(false);
    const [qrCameraActive, setQrCameraActive] = useState(false);
    const [qrScanInProgress, setQrScanInProgress] = useState(false);
    const qrVideoRef = useRef<HTMLVideoElement>(null);
    const qrScannerStopRef = useRef<(() => void) | null>(null);
    const qrScanInProgressRef = useRef(false);
    const qrCameraRequestIdRef = useRef(0);

    function stopQrCamera() {
        qrCameraRequestIdRef.current += 1;
        qrScannerStopRef.current?.();
        qrScannerStopRef.current = null;
        setQrCameraActive(false);
    }

    async function scanBorrowingQr(value: string) {
        const payload = value.trim();
        if (!payload || qrScanInProgressRef.current) return;

        qrScanInProgressRef.current = true;
        setQrScanInProgress(true);
        stopQrCamera();
        setError('');
        setNotice('');
        try {
            const result = await managementRequest<{ message: string }>(
                '/api/rfid/qr-scan',
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ payload }),
                },
            );
            setNotice(result.message);
            setQrPayload('');
            setReloadKey((value) => value + 1);
        } catch (cause) {
            setError(managementErrorMessage(cause));
        } finally {
            qrScanInProgressRef.current = false;
            setQrScanInProgress(false);
        }
    }

    async function startQrCamera() {
        if (!qrVideoRef.current) return;
        const requestId = ++qrCameraRequestIdRef.current;
        setError('');
        setStartingQrCamera(true);
        try {
            const { BrowserQRCodeReader } = await import('@zxing/browser');
            const video = qrVideoRef.current;
            if (
                !video ||
                mode !== 'qr' ||
                qrCameraRequestIdRef.current !== requestId
            ) {
                return;
            }

            const reader = new BrowserQRCodeReader();
            const controls = await reader.decodeFromVideoDevice(
                undefined,
                video,
                (result) => {
                    if (!result || qrScanInProgressRef.current) return;
                    void scanBorrowingQr(result.getText());
                },
            );
            if (
                qrScanInProgressRef.current ||
                mode !== 'qr' ||
                qrCameraRequestIdRef.current !== requestId
            ) {
                controls.stop();
                return;
            }
            qrScannerStopRef.current = () => controls.stop();
            setQrCameraActive(true);
        } catch (cause) {
            setError(
                cause instanceof Error
                    ? `Kamera QR tidak dapat digunakan: ${cause.message}`
                    : 'Kamera QR tidak dapat digunakan. Periksa izin kamera browser.',
            );
        } finally {
            setStartingQrCamera(false);
        }
    }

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
        if (mode !== 'rfid') return;

        let active = true;
        let checking = false;
        const checkStatus = async () => {
            if (checking) return;
            checking = true;
            try {
                const status = await managementRequest<RfidDeviceStatus>(
                    '/api/rfid/device/status',
                    { cacheDurationMs: 0 },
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

    useEffect(
        () => () => {
            qrCameraRequestIdRef.current += 1;
            qrScannerStopRef.current?.();
            qrScannerStopRef.current = null;
        },
        [],
    );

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
            description: 'Aset dalam daftar pemindaian',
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
                    title="Pemindaian Aset."
                    description="Pilih RFID, QR peminjaman, atau ubah manual untuk memproses status aset."
                    contextLabel="Proses aset"
                    icon="qr-code"
                    statusLabel="RFID, QR, dan manual"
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
                            onClick={() => {
                                stopQrCamera();
                                setMode('rfid');
                            }}
                            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                                mode === 'rfid'
                                    ? 'bg-neutral-900 text-white'
                                    : 'border border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                            }`}
                        >
                            <Icon name="rfid" size={16} />
                            Scan RFID
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                stopQrCamera();
                                setMode('qr');
                            }}
                            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                                mode === 'qr'
                                    ? 'bg-neutral-900 text-white'
                                    : 'border border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                            }`}
                        >
                            <Icon name="qr-code" size={16} />
                            QR Peminjaman
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                stopQrCamera();
                                setMode('manual');
                            }}
                            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                                mode === 'manual'
                                    ? 'bg-neutral-900 text-white'
                                    : 'border border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                            }`}
                        >
                            <Icon name="mouse-pointer-click" size={16} />
                            Ubah Manual
                        </button>
                    </div>

                    {mode === 'qr' ? (
                        <div className="space-y-5 p-5 sm:p-8">
                            <div>
                                <h2 className="text-base font-semibold text-neutral-900">
                                    Scan QR Peminjaman
                                </h2>
                                <p className="mt-1 max-w-2xl text-sm leading-6 text-neutral-500">
                                    Pindai QR pada data peminjaman. Untuk
                                    penyerahan, pengajuan harus disetujui.
                                    Untuk pengembalian, kirim form dan periksa
                                    kondisi aset terlebih dahulu.
                                </p>
                            </div>
                            <div className="mx-auto max-w-lg overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-950">
                                <video
                                    ref={qrVideoRef}
                                    autoPlay
                                    playsInline
                                    muted
                                    aria-label="Pratinjau kamera pemindai QR"
                                    className={`aspect-video w-full object-cover ${
                                        qrCameraActive ? '' : 'hidden'
                                    }`}
                                />
                                {!qrCameraActive && (
                                    <div className="flex aspect-video flex-col items-center justify-center gap-3 px-6 text-center text-neutral-300">
                                        <Icon
                                            name="qr-code"
                                            size={34}
                                            className="text-orange-300"
                                        />
                                        <p className="text-sm">
                                            Kamera belum aktif. Izinkan akses
                                            kamera untuk mulai memindai.
                                        </p>
                                    </div>
                                )}
                            </div>
                            <div className="flex justify-center">
                                {qrCameraActive ? (
                                    <button
                                        type="button"
                                        onClick={stopQrCamera}
                                        className="rounded-xl border border-neutral-200 px-4 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50"
                                    >
                                        Hentikan kamera
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => void startQrCamera()}
                                        disabled={startingQrCamera}
                                        className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        <Icon name="qr-code" size={16} />
                                        {startingQrCamera
                                            ? 'Membuka kamera...'
                                            : 'Aktifkan kamera'}
                                    </button>
                                )}
                            </div>
                            <form
                                className="mx-auto max-w-lg space-y-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-4"
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    void scanBorrowingQr(qrPayload);
                                }}
                            >
                                <label
                                    htmlFor="borrowing-qr-payload"
                                    className="block text-sm font-semibold text-neutral-800"
                                >
                                    Input QR manual
                                </label>
                                <p className="text-xs leading-5 text-neutral-500">
                                    Jika kamera tidak tersedia, tempelkan isi
                                    QR peminjaman di sini.
                                </p>
                                <div className="flex flex-col gap-2 sm:flex-row">
                                    <input
                                        id="borrowing-qr-payload"
                                        value={qrPayload}
                                        onChange={(event) =>
                                            setQrPayload(event.target.value)
                                        }
                                        placeholder="FAMS-BORROWING:..."
                                        className={inputClass}
                                    />
                                    <button
                                        type="submit"
                                        disabled={
                                            !qrPayload.trim() ||
                                            qrScanInProgress
                                        }
                                        className="shrink-0 rounded-xl bg-neutral-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        Proses QR
                                    </button>
                                </div>
                            </form>
                        </div>
                    ) : mode === 'rfid' ? (
                        <div className="space-y-5 p-5 sm:p-8">
                            <div>
                                <h2 className="text-base font-semibold text-neutral-900">
                                    Pemindai RFID ESP-12F
                                </h2>
                                <p className="mt-1 max-w-2xl text-sm leading-6 text-neutral-500">
                                    Tempelkan tag RFID aset ke alat. Setiap
                                    pemindaian memproses satu aset. Status alat
                                    ditampilkan di bawah; restart hanya
                                    diperlukan jika alat bermasalah.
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
                                    Ubah status satu aset
                                </h2>
                                <p className="mt-1 text-sm text-neutral-500">
                                    Pilih satu aset lalu tekan tombolnya.
                                    Pengembalian harus diajukan lewat form
                                    terlebih dahulu. Aset baru bisa ditandai
                                    tersedia setelah kondisinya diperiksa.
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