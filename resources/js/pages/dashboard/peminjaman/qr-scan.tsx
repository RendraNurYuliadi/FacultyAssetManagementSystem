import { useEffect, useRef, useState } from 'react';
import DashboardLayout from '@/components/layouts/DashboardLayout';
import DataViewToggle from '@/components/dashboard/DataViewToggle';
import AssetManagementBanner from '@/components/dashboard/AssetManagementBanner';
import Icon from '@/components/Icon';
import DashboardMetricCard from '@/components/dashboard/DashboardMetricCard';
import DashboardMetricVisibility from '@/components/dashboard/DashboardMetricVisibility';
import {
    managementErrorMessage,
    managementRequest,
} from '@/lib/management-client';
import { getStatusLabel } from '@/lib/status-colors';

type QrReadyBorrowing = {
    id: string;
    code: string;
    borrower: string;
    action: 'pickup' | 'return';
    assets: {
        id: string;
        code: string;
        name: string;
        type: 'Barang' | 'Ruangan';
        quantity: number;
    }[];
    borrowDate: string;
    returnDate: string;
};

const inputClass =
    'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-500 focus:ring-2 focus:ring-neutral-100';

function formatDate(value: string) {
    if (!value) return '-';
    return new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

type ScanResult = {
    operation: 'pickup' | 'return';
    message: string;
    borrowingCode: string;
    assets: {
        id: string;
        code: string;
        name: string;
        previousStatus: string;
        status: string;
    }[];
};

export default function BorrowingQrScanPage() {
    const [qrPayload, setQrPayload] = useState('');
    const [startingCamera, setStartingCamera] = useState(false);
    const [cameraActive, setCameraActive] = useState(false);
    const [scanInProgress, setScanInProgress] = useState(false);
    const [error, setError] = useState('');
    const [scanResult, setScanResult] = useState<ScanResult | null>(null);
    const [readyBorrowings, setReadyBorrowings] = useState<
        QrReadyBorrowing[]
    >([]);
    const [readyBorrowingsLoading, setReadyBorrowingsLoading] =
        useState(true);
    const [readyBorrowingsError, setReadyBorrowingsError] = useState('');
    const [readyBorrowingsVisible, setReadyBorrowingsVisible] =
        useState(true);
    const [reloadKey, setReloadKey] = useState(0);
    const [viewMode, setViewMode] = useState<'table' | 'card'>('card');
    const videoRef = useRef<HTMLVideoElement>(null);
    const stopScannerRef = useRef<(() => void) | null>(null);
    const scanInProgressRef = useRef(false);
    const cameraRequestIdRef = useRef(0);

    function stopCamera() {
        cameraRequestIdRef.current += 1;
        stopScannerRef.current?.();
        stopScannerRef.current = null;
        setCameraActive(false);
    }

    async function processBorrowingQr(value: string) {
        const payload = value.trim();
        if (!payload || scanInProgressRef.current) return;

        scanInProgressRef.current = true;
        setScanInProgress(true);
        stopCamera();
        setError('');
        setScanResult(null);
        try {
            const result = await managementRequest<ScanResult>(
                '/api/borrowings/qr-scan',
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ payload }),
                },
            );
            setScanResult(result);
            setQrPayload('');
            window.dispatchEvent(new Event('fams:data-changed'));
            setReloadKey((current) => current + 1);
        } catch (cause) {
            setError(managementErrorMessage(cause));
        } finally {
            scanInProgressRef.current = false;
            setScanInProgress(false);
        }
    }

    async function startCamera() {
        if (!videoRef.current) return;
        const requestId = ++cameraRequestIdRef.current;
        setError('');
        setStartingCamera(true);
        try {
            const { BrowserQRCodeReader } = await import('@zxing/browser');
            const video = videoRef.current;
            if (!video || cameraRequestIdRef.current !== requestId) return;

            const reader = new BrowserQRCodeReader();
            const controls = await reader.decodeFromVideoDevice(
                undefined,
                video,
                (result) => {
                    if (!result || scanInProgressRef.current) return;
                    void processBorrowingQr(result.getText());
                },
            );
            if (
                scanInProgressRef.current ||
                cameraRequestIdRef.current !== requestId
            ) {
                controls.stop();
                return;
            }
            stopScannerRef.current = () => controls.stop();
            setCameraActive(true);
        } catch (cause) {
            setError(
                cause instanceof Error
                    ? `Kamera QR tidak dapat digunakan: ${cause.message}`
                    : 'Kamera QR tidak dapat digunakan. Periksa izin kamera browser.',
            );
        } finally {
            setStartingCamera(false);
        }
    }

    useEffect(
        () => () => {
            cameraRequestIdRef.current += 1;
            stopScannerRef.current?.();
            stopScannerRef.current = null;
        },
        [],
    );

    useEffect(() => {
        let active = true;
        setReadyBorrowingsLoading(true);
        setReadyBorrowingsError('');
        managementRequest<{ readyBorrowings: QrReadyBorrowing[] }>(
            '/api/borrowings/qr-scan',
        )
            .then((response) => {
                if (!Array.isArray(response.readyBorrowings)) {
                    throw new Error(
                        'Data peminjaman yang siap dipindai tidak valid.',
                    );
                }
                if (active) setReadyBorrowings(response.readyBorrowings);
            })
            .catch((cause: unknown) => {
                if (active) {
                    setReadyBorrowingsError(
                        managementErrorMessage(cause),
                    );
                }
            })
            .finally(() => {
                if (active) setReadyBorrowingsLoading(false);
            });

        return () => {
            active = false;
        };
    }, [reloadKey]);

    const pickupReadyCount = readyBorrowings.filter(
        (borrowing) => borrowing.action === 'pickup',
    ).length;
    const returnReadyCount = readyBorrowings.filter(
        (borrowing) => borrowing.action === 'return',
    ).length;
    const readyAssetQuantity = readyBorrowings.reduce(
        (total, borrowing) =>
            total +
            borrowing.assets.reduce((assetTotal, asset) => {
                return assetTotal + asset.quantity;
            }, 0),
        0,
    );

    return (
        <DashboardLayout>
            <div className="w-full min-w-0 space-y-6">
                <AssetManagementBanner
                    title="Proses QR Peminjaman."
                    description="Pindai QR pada peminjaman untuk memproses penyerahan atau pengembalian aset."
                    contextLabel="Proses peminjaman"
                    icon="qr-code"
                    statusLabel="QR peminjaman"
                    metrics={[]}
                />

                <section className="space-y-5 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-8">
                    <div>
                        <h2 className="text-base font-semibold text-neutral-900">
                            Scan QR Peminjaman
                        </h2>
                        <p className="mt-1 max-w-2xl text-sm leading-6 text-neutral-500">
                            Untuk penyerahan, pengajuan harus disetujui. Untuk
                            pengembalian, kirim form dan periksa kondisi aset
                            terlebih dahulu.
                        </p>
                    </div>
                    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,440px)_minmax(320px,1fr)]">
                        <div className="w-full max-w-[440px] justify-self-center overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-950 lg:justify-self-start">
                            <video
                                ref={videoRef}
                                autoPlay
                                playsInline
                                muted
                                aria-label="Pratinjau kamera pemindai QR"
                                className={`aspect-square w-full object-cover ${
                                    cameraActive ? '' : 'hidden'
                                }`}
                            />
                            {!cameraActive && (
                                <div className="flex aspect-square flex-col items-center justify-center gap-3 px-6 text-center text-neutral-300">
                                    <Icon
                                        name="qr-code"
                                        size={40}
                                        className="text-orange-300"
                                    />
                                    <p className="text-sm">
                                        Kamera belum aktif. Izinkan akses kamera
                                        untuk mulai memindai.
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="space-y-4">
                            {error && (
                                <p
                                    role="alert"
                                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                                >
                                    {error}
                                </p>
                            )}

                            <div className="rounded-2xl border border-neutral-200 p-4">
                                <h3 className="text-sm font-semibold text-neutral-900">
                                    Kamera
                                </h3>
                                <p className="mt-1 text-xs leading-5 text-neutral-500">
                                    Arahkan QR peminjaman ke dalam pratinjau
                                    kamera.
                                </p>
                                <div className="mt-3">
                                    {cameraActive ? (
                                        <button
                                            type="button"
                                            onClick={stopCamera}
                                            className="rounded-xl border border-neutral-200 px-4 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50"
                                        >
                                            Hentikan kamera
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => void startCamera()}
                                            disabled={startingCamera}
                                            className="inline-flex items-center gap-2 rounded-xl bg-primary-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            <Icon name="qr-code" size={16} />
                                            {startingCamera
                                                ? 'Membuka kamera...'
                                                : 'Aktifkan kamera'}
                                        </button>
                                    )}
                                </div>
                            </div>

                            <form
                                className="space-y-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-4"
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    void processBorrowingQr(qrPayload);
                                }}
                            >
                                <label
                                    htmlFor="borrowing-qr-payload"
                                    className="block text-sm font-semibold text-neutral-800"
                                >
                                    Masukkan isi QR
                                </label>
                                <p className="text-xs leading-5 text-neutral-500">
                                    Gunakan jika kamera tidak tersedia.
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
                                            !qrPayload.trim() || scanInProgress
                                        }
                                        className="shrink-0 rounded-xl bg-primary-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {scanInProgress
                                            ? 'Memproses...'
                                            : 'Proses QR'}
                                    </button>
                                </div>
                            </form>

                            <section
                                aria-live="polite"
                                className="min-h-36 rounded-2xl border border-neutral-200 bg-white p-4"
                            >
                                {scanResult ? (
                                    <>
                                        <div className="border-b border-neutral-100 pb-3">
                                            <p className="text-sm font-semibold text-neutral-900">
                                                {scanResult.operation ===
                                                'pickup'
                                                    ? 'Penyerahan berhasil'
                                                    : 'Pengembalian berhasil'}
                                            </p>
                                            <p className="mt-1 text-xs text-neutral-600">
                                                {scanResult.message}
                                            </p>
                                            <p className="mt-2 text-xs font-medium text-neutral-500">
                                                Peminjaman:{' '}
                                                {scanResult.borrowingCode}
                                            </p>
                                        </div>
                                        <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto">
                                            {scanResult.assets.map((asset) => (
                                                <li
                                                    key={asset.id}
                                                    className="rounded-xl border border-neutral-100 bg-neutral-50 p-3"
                                                >
                                                    <p className="text-sm font-semibold text-neutral-900">
                                                        {asset.name}
                                                    </p>
                                                    <p className="mt-0.5 text-xs text-neutral-500">
                                                        Kode aset: {asset.code}
                                                    </p>
                                                    <p className="mt-2 text-xs font-medium text-primary-700">
                                                        {getStatusLabel(asset.previousStatus)}{' '}
                                                        <span aria-hidden="true">
                                                            →
                                                        </span>{' '}
                                                        {getStatusLabel(asset.status)}
                                                    </p>
                                                </li>
                                            ))}
                                        </ul>
                                    </>
                                ) : (
                                    <div className="flex min-h-28 flex-col justify-center">
                                        <p className="text-sm font-semibold text-neutral-800">
                                            Hasil pemindaian
                                        </p>
                                        <p className="mt-1 text-xs leading-5 text-neutral-500">
                                            Nama aset dan perubahan status akan
                                            muncul di sini setelah QR berhasil
                                            diproses.
                                        </p>
                                    </div>
                                )}
                            </section>
                        </div>
                    </div>
                </section>

                <DashboardMetricVisibility>
                    <section
                        aria-label="Ringkasan peminjaman siap dipindai"
                        className="grid grid-cols-2 gap-4 xl:grid-cols-4"
                    >
                        {([
                            {
                                label: 'Formulir Siap Dipindai',
                                value: readyBorrowings.length,
                                icon: 'qr-code',
                                description: 'Total antrean proses QR',
                            },
                            {
                                label: 'Penyerahan Aset',
                                value: pickupReadyCount,
                                icon: 'package',
                                description: 'Menunggu QR penyerahan',
                            },
                            {
                                label: 'Pengembalian Aset',
                                value: returnReadyCount,
                                icon: 'rotate-ccw',
                                description: 'Siap ditandai tersedia',
                            },
                            {
                                label: 'Jumlah Aset',
                                value: readyAssetQuantity,
                                icon: 'box',
                                description: 'Unit/ruangan dalam antrean',
                            },
                        ] as const).map((metric, index) => (
                            <DashboardMetricCard
                                key={metric.label}
                                {...metric}
                                index={index}
                            />
                        ))}
                    </section>
                </DashboardMetricVisibility>

                <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-base font-semibold text-neutral-900">
                                Formulir Siap Dipindai
                            </h2>
                            <p className="mt-1 text-sm text-neutral-500">
                                Daftar pengajuan yang sudah siap diproses
                                melalui QR.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                aria-expanded={readyBorrowingsVisible}
                                onClick={() =>
                                    setReadyBorrowingsVisible(
                                        (current) => !current,
                                    )
                                }
                                className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:border-neutral-300 hover:bg-neutral-50"
                            >
                                <Icon
                                    name={
                                        readyBorrowingsVisible
                                            ? 'eye-off'
                                            : 'eye'
                                    }
                                    size={15}
                                />
                                {readyBorrowingsVisible
                                    ? 'Sembunyikan daftar'
                                    : 'Tampilkan daftar'}
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    setReloadKey((current) => current + 1)
                                }
                                disabled={readyBorrowingsLoading}
                                className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:border-neutral-300 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Icon name="refresh-cw" size={14} />
                                Muat ulang
                            </button>
                        </div>
                    </div>

                    {readyBorrowingsVisible && (
                        <div className="overflow-x-auto rounded-xl border border-neutral-200">
                            {readyBorrowingsError ? (
                                <p
                                    role="alert"
                                    className="p-4 text-sm text-red-700"
                                >
                                    {readyBorrowingsError}
                                </p>
                            ) : readyBorrowingsLoading ? (
                                <p
                                    role="status"
                                    className="p-4 text-sm text-neutral-500"
                                >
                                    Memuat formulir siap dipindai...
                                </p>
                            ) : readyBorrowings.length === 0 ? (
                                <p
                                    role="status"
                                    className="p-4 text-sm text-neutral-500"
                                >
                                    Belum ada formulir yang siap dipindai.
                                </p>
                            ) : (
                                <>
                                <DataViewToggle
                                    value={viewMode}
                                    onChange={setViewMode}
                                />
                                {viewMode === 'table' ? (
                                <table className="w-full min-w-[900px] text-left text-sm">
                                    <thead className="bg-neutral-50 text-[11px] uppercase tracking-wide text-neutral-500">
                                        <tr>
                                            <th className="px-4 py-3 font-semibold">
                                                Formulir
                                            </th>
                                            <th className="px-4 py-3 font-semibold">
                                                Peminjam
                                            </th>
                                            <th className="px-4 py-3 font-semibold">
                                                Aset siap diproses
                                            </th>
                                            <th className="px-4 py-3 font-semibold">
                                                Periode
                                            </th>
                                            <th className="px-4 py-3 font-semibold">
                                                Tahap
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-neutral-100">
                                        {readyBorrowings.map((borrowing) => (
                                            <tr
                                                key={borrowing.id}
                                                className="align-top text-neutral-700"
                                            >
                                                <td className="px-4 py-3">
                                                    <p className="font-semibold text-neutral-900">
                                                        {borrowing.code}
                                                    </p>
                                                </td>
                                                <td className="px-4 py-3">
                                                    {borrowing.borrower}
                                                </td>
                                                <td className="max-w-md px-4 py-3">
                                                    <ul className="space-y-1">
                                                        {borrowing.assets.map(
                                                            (asset) => (
                                                                <li
                                                                    key={
                                                                        asset.id
                                                                    }
                                                                >
                                                                    <span className="font-medium text-neutral-900">
                                                                        {
                                                                            asset.name
                                                                        }
                                                                    </span>
                                                                    <span className="text-neutral-500">
                                                                        {' '}
                                                                        ({asset.code}
                                                                        {' · '}
                                                                        {
                                                                            asset.quantity
                                                                        }{' '}
                                                                        {asset.type ===
                                                                        'Ruangan'
                                                                            ? 'ruangan'
                                                                            : 'unit'}
                                                                        )
                                                                    </span>
                                                                </li>
                                                            ),
                                                        )}
                                                    </ul>
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 text-xs">
                                                    {formatDate(
                                                        borrowing.borrowDate,
                                                    )}
                                                    <span className="mx-1 text-neutral-400">
                                                        –
                                                    </span>
                                                    {formatDate(
                                                        borrowing.returnDate,
                                                    )}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span className="inline-flex whitespace-nowrap rounded-full border border-primary-200 bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-700">
                                                        {borrowing.action ===
                                                        'pickup'
                                                            ? 'Penyerahan'
                                                            : 'Pengembalian'}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                ) : (
                                    <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
                                        {readyBorrowings.map((borrowing) => (
                                            <article
                                                key={borrowing.id}
                                                className="space-y-3 rounded-xl border border-neutral-200 bg-white p-4"
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <div>
                                                        <p className="font-semibold text-neutral-900">
                                                            {borrowing.code}
                                                        </p>
                                                        <p className="mt-1 text-sm text-neutral-700">
                                                            {borrowing.borrower}
                                                        </p>
                                                    </div>
                                                    <span className="rounded-full border border-primary-200 bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-700">
                                                        {borrowing.action === 'pickup'
                                                            ? 'Penyerahan'
                                                            : 'Pengembalian'}
                                                    </span>
                                                </div>
                                                <div className="border-t border-neutral-100 pt-3">
                                                    <p className="text-xs font-semibold text-neutral-500">
                                                        Aset siap diproses
                                                    </p>
                                                    <ul className="mt-2 space-y-2 text-sm">
                                                        {borrowing.assets.map((asset) => (
                                                            <li key={asset.id}>
                                                                <span className="font-medium text-neutral-900">
                                                                    {asset.name}
                                                                </span>
                                                                <span className="block text-xs text-neutral-500">
                                                                    {asset.code} · {asset.quantity}{' '}
                                                                    {asset.type === 'Ruangan'
                                                                        ? 'ruangan'
                                                                        : 'unit'}
                                                                </span>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>
                                                <p className="border-t border-neutral-100 pt-3 text-xs text-neutral-600">
                                                    {formatDate(borrowing.borrowDate)} –{' '}
                                                    {formatDate(borrowing.returnDate)}
                                                </p>
                                            </article>
                                        ))}
                                    </div>
                                )}
                                </>
                            )}
                        </div>
                    )}
                </section>
            </div>
        </DashboardLayout>
    );
}
