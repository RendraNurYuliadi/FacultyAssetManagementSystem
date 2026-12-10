import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layouts/DashboardLayout';
import AssetManagementBanner from '@/components/dashboard/AssetManagementBanner';
import DashboardMetricGrid from '@/components/dashboard/DashboardMetricGrid';
import StatusBadge from '@/components/dashboard/StatusBadge';
import Icon from '@/components/Icon';
import {
    managementErrorMessage,
    managementRequest,
} from '@/lib/management-client';

type RfidScan = {
    id: string;
    assetCode: string;
    assetName: string;
    rfidCode: string;
    method: 'rfid' | 'manual' | 'qr';
    previousStatus: string;
    newStatus: string;
    scannedAt: string;
};

function formatDate(value: string) {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleString('id-ID', {
              dateStyle: 'medium',
              timeStyle: 'short',
          });
}

export default function RfidHistoryPage() {
    const [scans, setScans] = useState<RfidScan[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const metrics = [
        {
            label: 'Aktivitas tercatat',
            value: scans.length,
            icon: 'history' as const,
            description: 'Riwayat perubahan terbaru',
        },
        {
            label: 'Pemindaian RFID',
            value: scans.filter((scan) => scan.method === 'rfid').length,
            icon: 'rfid' as const,
            description: 'Perubahan melalui pemindai',
        },
        {
            label: 'Perubahan manual',
            value: scans.filter((scan) => scan.method === 'manual').length,
            icon: 'mouse-pointer-click' as const,
            description: 'Perubahan oleh pengelola',
        },
        {
            label: 'Pemindaian QR',
            value: scans.filter((scan) => scan.method === 'qr').length,
            icon: 'qr-code' as const,
            description: 'Peminjaman dan pengembalian',
        },
    ];

    useEffect(() => {
        let active = true;
        managementRequest<{ scans: RfidScan[] }>('/api/rfid/history')
            .then((result) => {
                if (active) setScans(result.scans);
            })
            .catch((cause: unknown) => {
                if (active) setError(managementErrorMessage(cause));
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    return (
        <DashboardLayout>
            <div className="w-full min-w-0 space-y-6">
                <AssetManagementBanner
                    title="Riwayat Pemindaian."
                    description="Riwayat perubahan status aset melalui RFID, QR, dan aksi manual."
                    contextLabel="Pemindaian Aset"
                    icon="history"
                    statusLabel="100 aktivitas terbaru"
                    metrics={[]}
                />
                <DashboardMetricGrid metrics={metrics} />
                <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
                    {error && (
                        <p
                            role="alert"
                            className="m-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                        >
                            {error}
                        </p>
                    )}
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[850px] text-left">
                            <thead className="bg-neutral-50 text-xs font-semibold uppercase tracking-wide text-neutral-500">
                                <tr>
                                    <th className="px-5 py-4">Aset</th>
                                    <th className="px-5 py-4">Metode</th>
                                    <th className="px-5 py-4">Perubahan status</th>
                                    <th className="px-5 py-4">Waktu</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-100">
                                {loading ? (
                                    <tr>
                                        <td
                                            colSpan={4}
                                            className="px-5 py-12 text-center text-sm text-neutral-500"
                                        >
                                            Memuat riwayat...
                                        </td>
                                    </tr>
                                ) : scans.length ? (
                                    scans.map((scan) => (
                                        <tr key={scan.id}>
                                            <td className="px-5 py-4">
                                                <p className="text-sm font-semibold text-neutral-900">
                                                    {scan.assetName}
                                                </p>
                                                <p className="mt-1 text-xs text-neutral-500">
                                                    {scan.assetCode}
                                                    {scan.rfidCode
                                                        ? ` · ${scan.rfidCode}`
                                                        : ''}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4">
                                                <StatusBadge
                                                    status={
                                                        scan.method === 'qr'
                                                            ? 'Dipindai QR'
                                                            : scan.method ===
                                                                'rfid'
                                                              ? 'Dipindai RFID'
                                                              : 'Manual'
                                                    }
                                                >
                                                    <Icon
                                                        name={
                                                            scan.method === 'qr'
                                                                ? 'qr-code'
                                                                : scan.method ===
                                                                    'rfid'
                                                                  ? 'rfid'
                                                                  : 'mouse-pointer-click'
                                                        }
                                                        size={14}
                                                    />
                                                    {scan.method === 'qr'
                                                        ? 'QR'
                                                        : scan.method ===
                                                            'rfid'
                                                          ? 'RFID'
                                                          : 'Manual'}
                                                </StatusBadge>
                                            </td>
                                            <td className="px-5 py-4">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <StatusBadge
                                                        status={
                                                            scan.previousStatus
                                                        }
                                                    />
                                                    <Icon
                                                        name="arrow-right"
                                                        size={14}
                                                        className="text-neutral-400"
                                                    />
                                                    <StatusBadge
                                                        status={scan.newStatus}
                                                    />
                                                </div>
                                            </td>
                                            <td className="px-5 py-4 text-sm text-neutral-600">
                                                {formatDate(scan.scannedAt)}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td
                                            colSpan={4}
                                            className="px-5 py-12 text-center text-sm text-neutral-500"
                                        >
                                            Belum ada riwayat perubahan status.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </DashboardLayout>
    );
}
