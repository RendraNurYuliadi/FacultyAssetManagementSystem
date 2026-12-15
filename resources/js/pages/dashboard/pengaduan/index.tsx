import {
    useEffect,
    useMemo,
    useState,
    type FormEvent,
    type ReactNode,
} from 'react';
import DashboardLayout from '../../../components/layouts/DashboardLayout';
import FallbackImage from '../../../components/FallbackImage';
import AssetManagementBanner from '../../../components/dashboard/AssetManagementBanner';
import AssetClassificationBadge from '../../../components/dashboard/AssetClassificationBadge';
import DashboardMetricGrid from '../../../components/dashboard/DashboardMetricGrid';
import MaintenanceDetails from '../../../components/dashboard/MaintenanceDetails';
import ImagePreviewModal from '../../../components/dashboard/ImagePreviewModal';
import type { ImagePreviewState } from '../../../components/dashboard/ImagePreviewModal';
import ModalImageGallery from '../../../components/ModalImageGallery';
import Pagination from '../../../components/Pagination';
import StatusBadge from '../../../components/dashboard/StatusBadge';
import Icon from '../../../components/Icon';
import {
    managementErrorMessage,
    managementRequest,
} from '../../../lib/management-client';
import {
    CARD_GRID_PAGE_SIZE,
    getAdaptiveAssetCardClass,
    getAdaptiveAssetGridClass,
} from '../../../lib/asset-grid';

type ComplaintStatus = 'Menunggu' | 'Diproses' | 'Selesai' | 'Ditolak';
type ComplaintPriority = 'Rendah' | 'Sedang' | 'Darurat';
type AssetCondition = 'Baik' | 'Rusak Ringan' | 'Rusak Berat';

type MaintenanceSchedule = {
    startDate: string;
    endDate: string;
    startTime: string;
    endTime: string;
    technician: string;
    notes: string;
    updatedAt: string;
};

type ComplaintEvent = {
    status: ComplaintStatus;
    action: string;
    note: string;
    actor: string;
    date: string;
};

type Complaint = {
    id: string;
    code: string;
    reporter: string;
    reporterId?: string;
    assetId: string;
    assetCode: string;
    assetName: string;
    category: string;
    location: string;
    conditionAtReport: AssetCondition;
    priority: ComplaintPriority;
    status: ComplaintStatus;
    title: string;
    description: string;
    quantity?: number;
    photos: string[];
    reportedAt: string;
    updatedAt: string;
    handler: string;
    followUp: string;
    sourceReturnAssetKey?: string;
    maintenanceSchedule?: MaintenanceSchedule | null;
    history: ComplaintEvent[];
};

type CatalogAsset = {
    id: string;
    code: string;
    name: string;
    category: 'Barang' | 'Ruangan';
    quantity: number;
    condition: AssetCondition;
    status: string;
    acquisitionDate: string;
    price: number;
    fundingSource: string;
    description: string;
    createdAt: string;
    images: string[];
    source: {
        kind: string;
        code: string;
        name: string;
        type: string;
        brand: string;
        model: string;
        specification: string;
        unit: string;
        floor: string;
        roomNumber: string;
        capacity: number;
        area: number;
        responsiblePerson: string;
        facilities: string[];
        status: string;
        description: string;
        createdAt: string;
    } | null;
    location: {
        code: string;
        name: string;
        type: string;
        address: string;
        area: string;
        responsible: string;
        phone: string;
        description: string;
        images: string[];
    } | null;
};

type ComplaintResponse = {
    complaints: Complaint[];
    canManage: boolean;
};

type ScheduleForm = {
    startDate: string;
    endDate: string;
    startTime: string;
    endTime: string;
    technician: string;
    notes: string;
};

type TabKey = 'laporkan' | 'menunggu' | 'maintenance' | 'tersedia';

const PAGE_SIZE = CARD_GRID_PAGE_SIZE;
const inputClass =
    'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-500 focus:ring-2 focus:ring-neutral-100';

function localDateOffset(days: number) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
        date.getDate(),
    ).padStart(2, '0')}`;
}

function formatDate(value: string) {
    if (!value) return '-';
    const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

function formatDateTime(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value || '-';
    return date.toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function formatCurrency(value: number) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(value);
}

function CatalogStyleCard({
    asset,
    label,
    action,
    onAction,
    onCardClick,
    cardLabel,
    children,
    className,
}: {
    asset: CatalogAsset;
    label?: string;
    action?: string;
    onAction?: () => void;
    onCardClick: () => void;
    cardLabel?: string;
    children?: ReactNode;
    className?: string;
}) {
    return (
        <article
            className={`group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-neutral-400 hover:shadow-lg ${className ?? ''}`}
        >
            <button
                type="button"
                onClick={onCardClick}
                aria-label={cardLabel ?? `Buka detail aset ${asset.name}`}
                className="flex min-h-0 flex-1 flex-col text-left"
            >
                <div className="mobile-compact-card-image relative h-36 overflow-hidden bg-neutral-100 sm:h-56">
                    <FallbackImage
                        src={asset.images[0]}
                        fallback="asset"
                        alt={asset.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute left-3 top-3">
                        <AssetClassificationBadge
                            value={asset.category}
                            iconOnlyOnMobile
                        />
                    </div>
                    <div className="absolute right-3 top-3">
                        <StatusBadge
                            status={asset.status}
                            iconOnlyOnMobile
                        />
                    </div>
                    {asset.images.length > 1 && (
                        <div className="absolute bottom-3 right-3 rounded-lg bg-black/60 px-2.5 py-1.5 text-[11px] font-medium text-white backdrop-blur">
                            +{asset.images.length - 1} foto
                        </div>
                    )}
                    {label && label !== asset.condition && (
                        <span className="absolute bottom-3 left-3">
                            <StatusBadge
                                status={label}
                                iconOnlyOnMobile
                            />
                        </span>
                    )}
                </div>
                <div className="mobile-compact-card-content space-y-3 p-3 sm:space-y-4 sm:p-5">
                    <div>
                        <p className="text-[9px] font-medium tracking-wide text-neutral-400 sm:text-[11px]">
                            {asset.code}
                        </p>
                        <h3 className="mt-1 line-clamp-1 text-sm font-bold text-neutral-900 sm:text-base">
                            {asset.name}
                        </h3>
                        <p className="mt-1 line-clamp-1 text-[10px] text-neutral-500 sm:text-xs">
                            {asset.source?.name || asset.name}
                        </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 border-y border-neutral-100 py-2 sm:gap-3 sm:py-3">
                        <div>
                            <p className="text-[9px] text-neutral-400 sm:text-[11px]">
                                {asset.category === 'Barang' ? 'Jumlah' : 'Kapasitas data'}
                            </p>
                            <p className="mobile-card-value mt-1 text-xs font-semibold text-neutral-800 sm:text-sm">
                                {asset.category === 'Barang'
                                    ? `${asset.quantity} unit`
                                    : '1 ruangan'}
                            </p>
                        </div>
                        <div>
                            <p className="text-[9px] text-neutral-400 sm:text-[11px]">Kondisi</p>
                            <StatusBadge
                                status={asset.condition}
                                className="mt-1"
                                iconOnlyOnMobile
                            />
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="min-w-0">
                            <p className="text-[9px] text-neutral-400 sm:text-[11px]">Lokasi</p>
                            <p className="mt-1 truncate text-xs font-medium text-neutral-700">
                                {asset.location?.name || 'Lokasi tidak tersedia'}
                            </p>
                        </div>
                    </div>
                </div>
                {children}
            </button>
            {action && onAction && (
                <div className="shrink-0 px-3 pb-3 sm:px-5 sm:pb-5">
                    <button
                        type="button"
                        onClick={onAction}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-primary-600"
                    >
                        <Icon name="plus" size={14} />
                        {action}
                    </button>
                </div>
            )}
        </article>
    );
}

export default function PengaduanIndex() {
    const [assets, setAssets] = useState<CatalogAsset[]>([]);
    const [complaints, setComplaints] = useState<Complaint[]>([]);
    const [canManage, setCanManage] = useState(false);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);
    const [activeTab, setActiveTab] = useState<TabKey>('laporkan');
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [reportAsset, setReportAsset] = useState<CatalogAsset | null>(null);
    const [selectedAsset, setSelectedAsset] =
        useState<CatalogAsset | null>(null);
    const [reportTitle, setReportTitle] = useState('');
    const [reportDescription, setReportDescription] = useState('');
    const [reportQuantity, setReportQuantity] = useState('1');
    const [reportPhotos, setReportPhotos] = useState<File[]>([]);
    const [reportPriority, setReportPriority] =
        useState<ComplaintPriority>('Sedang');
    const [selectedComplaint, setSelectedComplaint] =
        useState<Complaint | null>(null);
    const [reviewNote, setReviewNote] = useState('');
    const [rejectionCondition, setRejectionCondition] =
        useState<AssetCondition | ''>('');
    const [schedule, setSchedule] = useState<ScheduleForm>({
        startDate: localDateOffset(1),
        endDate: localDateOffset(1),
        startTime: '09:00',
        endTime: '10:00',
        technician: '',
        notes: '',
    });
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    useEffect(() => {
        const requestedTab = new URLSearchParams(window.location.search).get(
            'tab',
        );
        if (requestedTab === 'menunggu') {
            setActiveTab('menunggu');
        }
    }, []);

    useEffect(() => {
        let active = true;
        setLoading(true);
        setLoadError('');

        Promise.all([
            managementRequest<ComplaintResponse>('/api/complaints'),
            managementRequest<{ assets: CatalogAsset[] }>(
                '/api/catalog/assets',
            ),
        ])
            .then(([complaintResult, assetResult]) => {
                if (!active) return;
                if (
                    !Array.isArray(complaintResult.complaints) ||
                    !Array.isArray(assetResult.assets)
                ) {
                    throw new Error('Data pengaduan atau katalog aset tidak valid.');
                }
                setComplaints(complaintResult.complaints);
                setCanManage(complaintResult.canManage);
                setAssets(assetResult.assets);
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

    const activeAssetIds = useMemo(
        () =>
            new Set(
                complaints
                    .filter(
                        (complaint) =>
                            complaint.status === 'Menunggu' ||
                            complaint.status === 'Diproses',
                    )
                    .map((complaint) => complaint.assetId),
            ),
        [complaints],
    );
    const reportableAssets = useMemo(
        () =>
            assets.filter(
                (asset) =>
                    asset.condition === 'Baik' &&
                    asset.status === 'Tersedia' &&
                    !activeAssetIds.has(asset.id),
            ),
        [assets, activeAssetIds],
    );
    const pendingComplaints = useMemo(
        () => complaints.filter((complaint) => complaint.status === 'Menunggu'),
        [complaints],
    );
    const maintenanceComplaints = useMemo(
        () =>
            complaints.filter(
                (complaint) => complaint.status === 'Diproses',
            ),
        [complaints],
    );
    const keyword = search.trim().toLowerCase();
    const matchesAsset = (asset: CatalogAsset) =>
        [
            asset.code,
            asset.name,
            asset.category,
            asset.condition,
            asset.status,
            asset.location?.name ?? '',
            asset.source?.name ?? '',
        ]
            .join(' ')
            .toLowerCase()
            .includes(keyword);
    const matchesComplaint = (complaint: Complaint) =>
        [
            complaint.code,
            complaint.title,
            complaint.description,
            complaint.reporter,
            complaint.assetName,
            complaint.assetCode,
            complaint.location,
        ]
            .join(' ')
            .toLowerCase()
            .includes(keyword);
    const filteredReportable = reportableAssets.filter(matchesAsset);
    const filteredCatalog = assets.filter(matchesAsset);
    const filteredPending = pendingComplaints.filter(matchesComplaint);
    const filteredMaintenance = maintenanceComplaints.filter(
        matchesComplaint,
    );
    const filteredCount =
        activeTab === 'laporkan'
            ? filteredReportable.length
            : activeTab === 'menunggu'
              ? filteredPending.length
              : activeTab === 'maintenance'
                ? filteredMaintenance.length
                : filteredCatalog.length;
    const totalPages = Math.max(1, Math.ceil(filteredCount / PAGE_SIZE));
    const currentPage = Math.min(page, totalPages);
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    const visibleReportable = filteredReportable.slice(
        startIndex,
        startIndex + PAGE_SIZE,
    );
    const visiblePending = filteredPending.slice(
        startIndex,
        startIndex + PAGE_SIZE,
    );
    const visibleMaintenance = filteredMaintenance.slice(
        startIndex,
        startIndex + PAGE_SIZE,
    );
    const visibleCatalog = filteredCatalog.slice(
        startIndex,
        startIndex + PAGE_SIZE,
    );

    const metrics = [
        {
            label: 'Total pengajuan',
            value: complaints.length,
            icon: 'clipboard-list' as const,
            description: 'Seluruh laporan kerusakan',
        },
        {
            label: 'Menunggu',
            value: pendingComplaints.length,
            icon: 'clock' as const,
            description: 'Menunggu persetujuan',
        },
        {
            label: 'Maintenance',
            value: maintenanceComplaints.length,
            icon: 'wrench' as const,
            description: 'Aset berstatus Maintenance',
        },
        {
            label: 'Aset dapat dilaporkan',
            value: reportableAssets.length,
            icon: 'alert-circle' as const,
            description: 'Kondisi baik dan status Tersedia',
        },
    ];

    function openReportForm(asset: CatalogAsset) {
        setReportAsset(asset);
        setReportTitle('');
        setReportDescription('');
        setReportQuantity('1');
        setReportPhotos([]);
        setReportPriority('Sedang');
        setError('');
    }

    function closeReportForm() {
        setReportAsset(null);
        setReportPhotos([]);
        setError('');
    }

    async function submitReport(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!reportAsset) return;
        setSaving(true);
        setError('');
        setNotice('');
        try {
            const quantity = Number(reportQuantity);
            const maximumQuantity =
                reportAsset.category === 'Ruangan' ? 1 : reportAsset.quantity;
            if (
                !Number.isInteger(quantity) ||
                quantity < 1 ||
                quantity > maximumQuantity
            ) {
                setError(
                    `Jumlah unit harus di antara 1 dan ${maximumQuantity}.`,
                );
                return;
            }
            if (
                reportPhotos.length > 10 ||
                reportPhotos.some(
                    (file) =>
                        !['image/jpeg', 'image/png', 'image/webp'].includes(
                            file.type,
                        ) ||
                        file.size < 1 ||
                        file.size > 5 * 1024 * 1024,
                )
            ) {
                setError(
                    'Lampirkan maksimal 10 foto JPG, PNG, atau WEBP dengan ukuran maksimal 5 MB per foto.',
                );
                return;
            }
            const form = new FormData();
            form.set('assetId', reportAsset.id);
            form.set('title', reportTitle);
            form.set('description', reportDescription);
            form.set('priority', reportPriority);
            form.set('quantity', String(quantity));
            reportPhotos.forEach((photo) => form.append('photos', photo));
            const result = await managementRequest<{ complaint: Complaint }>(
                '/api/complaints',
                {
                    method: 'POST',
                    body: form,
                },
            );
            setComplaints((previous) => [
                result.complaint,
                ...previous,
            ]);
            closeReportForm();
            setActiveTab('menunggu');
            setSearch('');
            setPage(1);
            setNotice(
                `Pengajuan ${result.complaint.code} berhasil dikirim dan menunggu persetujuan.`,
            );
        } catch (cause) {
            setError(managementErrorMessage(cause));
        } finally {
            setSaving(false);
        }
    }

    function openComplaint(complaint: Complaint) {
        setSelectedComplaint(complaint);
        setReviewNote('');
        setRejectionCondition('');
        setSchedule({
            startDate:
                complaint.maintenanceSchedule?.startDate ??
                localDateOffset(1),
            endDate:
                complaint.maintenanceSchedule?.endDate ??
                complaint.maintenanceSchedule?.startDate ??
                localDateOffset(1),
            startTime:
                complaint.maintenanceSchedule?.startTime ?? '09:00',
            endTime:
                complaint.maintenanceSchedule?.endTime ?? '10:00',
            technician:
                complaint.maintenanceSchedule?.technician ?? '',
            notes: complaint.maintenanceSchedule?.notes ?? '',
        });
        setError('');
    }

    async function decideComplaint(status: 'Diproses' | 'Ditolak') {
        if (!selectedComplaint) return;
        if (reviewNote.trim().length < 5) {
            setError('Catatan keputusan minimal 5 karakter.');
            return;
        }
        if (
            status === 'Ditolak' &&
            selectedComplaint.sourceReturnAssetKey &&
            rejectionCondition !== 'Baik'
        ) {
            setError(
                'Konfirmasikan kondisi aset menjadi Baik sebelum pengajuan QR ditolak.',
            );
            return;
        }
        if (
            status === 'Diproses' &&
            (!schedule.startDate ||
                !schedule.endDate ||
                schedule.startDate < localDateOffset(0) ||
                schedule.endDate < schedule.startDate ||
                !schedule.startTime ||
                !schedule.endTime ||
                schedule.technician.trim().length < 2 ||
                (schedule.endDate === schedule.startDate &&
                    schedule.endTime <= schedule.startTime))
        ) {
            setError(
                'Lengkapi tanggal mulai dan akhir, teknisi, serta rentang waktu pemeliharaan yang valid.',
            );
            return;
        }

        setSaving(true);
        setError('');
        try {
            const result = await managementRequest<{ complaint: Complaint }>(
                `/api/complaints/${encodeURIComponent(selectedComplaint.id)}`,
                {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        status,
                        followUp: reviewNote,
                        ...(status === 'Ditolak' &&
                        selectedComplaint.sourceReturnAssetKey
                            ? { condition: rejectionCondition }
                            : {}),
                        ...(status === 'Diproses'
                            ? { maintenanceSchedule: schedule }
                            : {}),
                    }),
                },
            );
            setComplaints((previous) =>
                previous.map((complaint) =>
                    complaint.id === result.complaint.id
                        ? result.complaint
                        : complaint,
                ),
            );
            if (status === 'Diproses') {
                setAssets((previous) =>
                    previous.map((asset) =>
                        asset.id === result.complaint.assetId
                            ? { ...asset, status: 'Maintenance' }
                            : asset,
                    ),
                );
                setNotice(
                    `${result.complaint.quantity ?? 'Seluruh'} unit ${result.complaint.assetName} disetujui untuk maintenance. Stok tersedia berkurang sesuai jumlah unit dan jadwal sudah tersimpan.`,
                );
            } else {
                setAssets((previous) =>
                    previous.map((asset) =>
                        asset.id === result.complaint.assetId
                            ? {
                                  ...asset,
                                  status: 'Tersedia',
                                  ...(selectedComplaint.sourceReturnAssetKey
                                      ? { condition: 'Baik' as const }
                                      : {}),
                              }
                            : asset,
                    ),
                );
                setNotice(
                    selectedComplaint.sourceReturnAssetKey
                        ? `Pengajuan ${result.complaint.code} ditolak. Kondisi aset ditetapkan Baik dan statusnya Tersedia.`
                        : `Pengajuan ${result.complaint.code} ditolak dengan catatan.`,
                );
            }
            setSelectedComplaint(null);
        } catch (cause) {
            setError(managementErrorMessage(cause));
        } finally {
            setSaving(false);
        }
    }

    const tabs: { key: TabKey; label: string; count: number; icon: 'alert-circle' | 'clock' | 'wrench' | 'layers' }[] = [
        {
            key: 'laporkan',
            label: 'Laporkan',
            count: reportableAssets.length,
            icon: 'alert-circle',
        },
        {
            key: 'menunggu',
            label: 'Menunggu',
            count: pendingComplaints.length,
            icon: 'clock',
        },
        {
            key: 'maintenance',
            label: 'Maintenance',
            count: maintenanceComplaints.length,
            icon: 'wrench',
        },
    ];

    return (
        <DashboardLayout>
            <div className="w-full min-w-0 space-y-6">
                <AssetManagementBanner
                    title="Laporan Kerusakan."
                    description="Lihat seluruh laporan dari semua akun, ajukan kerusakan aset, dan ikuti proses persetujuan hingga pemeliharaan."
                    contextLabel="Alur pengajuan aset"
                    icon="wrench"
                    statusLabel="Pengajuan dan tindak lanjut"
                    metrics={[]}
                />
                <DashboardMetricGrid metrics={metrics} />

                {notice && (
                    <div
                        role="status"
                        className="flex items-start justify-between gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
                    >
                        <p>{notice}</p>
                        <button
                            type="button"
                            onClick={() => setNotice('')}
                            className="font-semibold"
                        >
                            Tutup
                        </button>
                    </div>
                )}
                {loadError && (
                    <div
                        role="alert"
                        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                    >
                        <p>{loadError}</p>
                        <button
                            type="button"
                            onClick={() => setReloadKey((value) => value + 1)}
                            className="mt-2 font-semibold underline"
                        >
                            Coba lagi
                        </button>
                    </div>
                )}

                <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
                    <div
                        role="tablist"
                        aria-label="Alur pengaduan kerusakan"
                        className="flex gap-1 overflow-x-auto border-b border-neutral-200 p-2"
                    >
                        {tabs.map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                role="tab"
                                aria-selected={activeTab === tab.key}
                                onClick={() => {
                                    setActiveTab(tab.key);
                                    setSearch('');
                                    setPage(1);
                                }}
                                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                                    activeTab === tab.key
                                        ? 'bg-neutral-900 text-white'
                                        : 'text-neutral-600 hover:bg-neutral-100'
                                }`}
                            >
                                <Icon name={tab.icon} size={16} />
                                {tab.label}
                                <span
                                    className={`rounded-full px-2 py-0.5 text-xs ${
                                        activeTab === tab.key
                                            ? 'bg-white/15 text-white'
                                            : 'bg-neutral-100 text-neutral-600'
                                    }`}
                                >
                                    {tab.count}
                                </span>
                            </button>
                        ))}
                    </div>

                    <div className="flex flex-col gap-3 border-b border-neutral-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-base font-semibold text-neutral-900">
                                {activeTab === 'laporkan'
                                    ? 'Pilih aset yang rusak'
                                    : activeTab === 'menunggu'
                                      ? 'Pengajuan menunggu persetujuan'
                                      : activeTab === 'maintenance'
                                        ? 'Aset dalam pemeliharaan'
                                        : 'Seluruh katalog aset'}
                            </h2>
                            <p className="mt-1 text-sm text-neutral-500">
                                {activeTab === 'laporkan'
                                    ? 'Hanya aset berkondisi Baik dan berstatus Tersedia yang dapat diajukan.'
                                    : activeTab === 'menunggu'
                                      ? canManage
                                          ? 'Periksa detail dan jadwal sebelum menyetujui pengajuan.'
                                          : 'Pengajuan yang sudah dikirim dan menunggu tindak lanjut.'
                                      : activeTab === 'maintenance'
                                        ? 'Aset yang pengajuannya disetujui dan sedang diperbaiki.'
                                        : 'Semua aset katalog ditampilkan, termasuk status dan kondisinya.'}
                            </p>
                        </div>
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => {
                                setSearch(event.target.value);
                                setPage(1);
                            }}
                            placeholder="Cari nama, kode aset, lokasi..."
                            aria-label="Cari aset dan pengajuan"
                            className={`${inputClass} sm:max-w-sm`}
                        />
                    </div>

                    {loading ? (
                        <p className="px-5 py-14 text-center text-sm text-neutral-500">
                            Memuat aset dan pengajuan...
                        </p>
                    ) : activeTab === 'laporkan' ? (
                        filteredReportable.length ? (
                            <div
                                className={`grid gap-5 p-5 ${getAdaptiveAssetGridClass(visibleReportable.length)}`}
                            >
                                {visibleReportable.map((asset) => (
                                    <CatalogStyleCard
                                        key={asset.id}
                                        asset={asset}
                                        label={asset.condition}
                                        action="Buat pengajuan"
                                        className={getAdaptiveAssetCardClass(
                                            visibleReportable.length,
                                        )}
                                        onAction={() => openReportForm(asset)}
                                        onCardClick={() =>
                                            setSelectedAsset(asset)
                                        }
                                    />
                                ))}
                            </div>
                        ) : (
                            <EmptyState
                                icon="check-circle"
                                title="Tidak ada aset yang dapat dilaporkan"
                                description="Tab ini hanya menampilkan aset berkondisi Baik dan berstatus Tersedia."
                            />
                        )
                    ) : activeTab === 'menunggu' ? (
                        filteredPending.length ? (
                            <div
                                className={`grid gap-5 p-5 ${getAdaptiveAssetGridClass(visiblePending.length)}`}
                            >
                                {visiblePending.map((complaint) => {
                                    const asset = assets.find(
                                        (item) =>
                                            item.id === complaint.assetId,
                                    );
                                    return (
                                        <ComplaintCard
                                            key={complaint.id}
                                            complaint={complaint}
                                            asset={asset}
                                            className={getAdaptiveAssetCardClass(
                                                visiblePending.length,
                                            )}
                                            onOpen={() =>
                                                openComplaint(complaint)
                                            }
                                        />
                                    );
                                })}
                            </div>
                        ) : (
                            <EmptyState
                                icon="clock"
                                title="Tidak ada pengajuan yang menunggu"
                                description="Pengajuan baru akan muncul di sini setelah dikirim."
                            />
                        )
                    ) : activeTab === 'maintenance' ? (
                        filteredMaintenance.length ? (
                            <div
                                className={`grid gap-5 p-5 ${getAdaptiveAssetGridClass(visibleMaintenance.length)}`}
                            >
                                {visibleMaintenance.map((complaint) => {
                                    const asset = assets.find(
                                        (item) =>
                                            item.id === complaint.assetId,
                                    );
                                    return (
                                        <ComplaintCard
                                            key={complaint.id}
                                            complaint={complaint}
                                            asset={asset}
                                            className={getAdaptiveAssetCardClass(
                                                visibleMaintenance.length,
                                            )}
                                            onOpen={() =>
                                                openComplaint(complaint)
                                            }
                                        />
                                    );
                                })}
                            </div>
                        ) : (
                            <EmptyState
                                icon="wrench"
                                title="Belum ada aset dalam Maintenance"
                                description="Aset akan muncul di sini setelah pengajuannya disetujui."
                            />
                        )
                    ) : filteredCatalog.length ? (
                        <div
                            className={`grid gap-5 p-5 ${getAdaptiveAssetGridClass(visibleCatalog.length)}`}
                        >
                            {visibleCatalog.map((asset) => (
                                <CatalogStyleCard
                                    key={asset.id}
                                    asset={asset}
                                    className={getAdaptiveAssetCardClass(
                                        visibleCatalog.length,
                                    )}
                                    onCardClick={() =>
                                        setSelectedAsset(asset)
                                    }
                                />
                            ))}
                        </div>
                    ) : (
                        <EmptyState
                            icon="layers"
                            title="Katalog aset masih kosong"
                            description="Aset yang tersedia di katalog akan muncul di sini."
                        />
                    )}
                    {!loading && filteredCount > 0 && (
                        <div className="border-t border-neutral-100 px-5 pb-5 pt-4">
                            <p className="text-center text-xs text-neutral-500">
                                Menampilkan {startIndex + 1}–
                                {Math.min(
                                    startIndex + PAGE_SIZE,
                                    filteredCount,
                                )}{' '}
                                dari {filteredCount}
                            </p>
                            <Pagination
                                page={currentPage}
                                totalPages={totalPages}
                                onChange={setPage}
                            />
                        </div>
                    )}
                </section>
            </div>

            {reportAsset && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-6">
                    <form
                        onSubmit={submitReport}
                        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
                        aria-labelledby="create-complaint-title"
                    >
                        <div className="flex items-start justify-between border-b border-neutral-100 px-5 py-4">
                            <div>
                                <h2
                                    id="create-complaint-title"
                                    className="text-lg font-bold text-neutral-900"
                                >
                                    Ajukan Kerusakan Aset
                                </h2>
                                <p className="mt-1 text-sm text-neutral-500">
                                    {reportAsset.name} · {reportAsset.code}
                                </p>
                                <p className="mt-1 text-xs leading-5 text-neutral-500">
                                    Stok unit yang dilaporkan baru berkurang
                                    setelah pengajuan disetujui.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={closeReportForm}
                                aria-label="Tutup form pengajuan"
                                className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-neutral-200 text-neutral-500 transition hover:bg-neutral-100"
                            >
                                <Icon name="x" size={18} />
                            </button>
                        </div>
                        <div className="space-y-4 p-5">
                            <label className="block space-y-2">
                                <span className="text-sm font-medium text-neutral-700">
                                    Jumlah unit yang perlu maintenance
                                </span>
                                <input
                                    required
                                    type="number"
                                    min={1}
                                    max={
                                        reportAsset.category === 'Ruangan'
                                            ? 1
                                            : reportAsset.quantity
                                    }
                                    step={1}
                                    value={reportQuantity}
                                    onChange={(event) =>
                                        setReportQuantity(event.target.value)
                                    }
                                    className={inputClass}
                                />
                                <span className="block text-xs text-neutral-500">
                                    Maksimal{' '}
                                    {reportAsset.category === 'Ruangan'
                                        ? 1
                                        : reportAsset.quantity}{' '}
                                    unit.
                                </span>
                            </label>
                            <label className="block space-y-2">
                                <span className="text-sm font-medium text-neutral-700">
                                    Judul kerusakan
                                </span>
                                <input
                                    required
                                    minLength={3}
                                    maxLength={150}
                                    value={reportTitle}
                                    onChange={(event) =>
                                        setReportTitle(event.target.value)
                                    }
                                    placeholder="Contoh: Layar proyektor tidak menyala"
                                    className={inputClass}
                                />
                            </label>
                            <label className="block space-y-2">
                                <span className="text-sm font-medium text-neutral-700">
                                    Foto kerusakan (opsional)
                                </span>
                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    multiple
                                    onChange={(event) => {
                                        const files = Array.from(
                                            event.target.files ?? [],
                                        );
                                        setReportPhotos(files);
                                        setError('');
                                    }}
                                    className={inputClass}
                                />
                                <span className="block text-xs text-neutral-500">
                                    Maksimal 10 foto JPG, PNG, atau WEBP, 5 MB
                                    per foto.
                                </span>
                                {reportPhotos.length > 0 && (
                                    <ul className="space-y-1 text-xs text-neutral-600">
                                        {reportPhotos.map((photo) => (
                                            <li
                                                key={`${photo.name}-${photo.lastModified}`}
                                                className="truncate"
                                            >
                                                {photo.name}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </label>
                            <label className="block space-y-2">
                                <span className="text-sm font-medium text-neutral-700">
                                    Prioritas
                                </span>
                                <select
                                    value={reportPriority}
                                    onChange={(event) =>
                                        setReportPriority(
                                            event.target.value as ComplaintPriority,
                                        )
                                    }
                                    className={inputClass}
                                >
                                    <option>Rendah</option>
                                    <option>Sedang</option>
                                    <option>Darurat</option>
                                </select>
                            </label>
                            <label className="block space-y-2">
                                <span className="text-sm font-medium text-neutral-700">
                                    Deskripsi kerusakan
                                </span>
                                <textarea
                                    required
                                    minLength={5}
                                    maxLength={2000}
                                    rows={4}
                                    value={reportDescription}
                                    onChange={(event) =>
                                        setReportDescription(
                                            event.target.value,
                                        )
                                    }
                                    placeholder="Jelaskan kerusakan dan kapan mulai terjadi"
                                    className={inputClass}
                                />
                            </label>
                            {error && (
                                <p
                                    role="alert"
                                    className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                                >
                                    {error}
                                </p>
                            )}
                        </div>
                        <div className="flex flex-col-reverse gap-2 border-t border-neutral-100 p-5 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                onClick={closeReportForm}
                                disabled={saving}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-200 px-4 py-3 text-sm font-semibold text-neutral-700 disabled:opacity-50"
                            >
                                <Icon name="x-circle" size={16} />
                                Batal
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-500 px-5 py-3 text-sm font-semibold text-white hover:bg-primary-600 disabled:opacity-50"
                            >
                                <Icon name="send" size={16} />
                                {saving ? 'Mengirim...' : 'Kirim Pengajuan'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {selectedAsset && (
                <CatalogAssetDetailModal
                    asset={selectedAsset}
                    maintenanceComplaint={complaints.find(
                        (complaint) =>
                            complaint.assetId === selectedAsset.id &&
                            complaint.status === 'Diproses',
                    )}
                    onClose={() => setSelectedAsset(null)}
                    onReport={
                        reportableAssets.some(
                            (asset) => asset.id === selectedAsset.id,
                        )
                            ? () => {
                                  openReportForm(selectedAsset);
                                  setSelectedAsset(null);
                              }
                            : undefined
                    }
                />
            )}

            {selectedComplaint && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-6"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setSelectedComplaint(null);
                            setError('');
                        }
                    }}
                >
                    <section
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="complaint-detail-title"
                        className="mobile-standard-detail-dialog flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
                    >
                        <div className="sticky top-0 z-10 flex shrink-0 items-start justify-between border-b border-neutral-100 bg-white px-5 py-4">
                            <div>
                                <h2
                                    id="complaint-detail-title"
                                    className="text-lg font-bold text-neutral-900"
                                >
                                    Detail Pengajuan
                                </h2>
                                <p className="mt-1 text-xs text-neutral-500">
                                    {selectedComplaint.code} ·{' '}
                                    {selectedComplaint.reporter}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedComplaint(null);
                                    setError('');
                                }}
                                aria-label="Tutup detail pengajuan"
                                className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-neutral-200 text-neutral-500 transition hover:bg-neutral-100"
                            >
                                <Icon name="x" size={18} />
                            </button>
                        </div>
                        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
                            <details className="group rounded-xl border border-neutral-200">
                                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-neutral-800 [&::-webkit-details-marker]:hidden">
                                    <span>Lihat status dan kondisi pengajuan</span>
                                    <Icon
                                        name="chevron-down"
                                        size={17}
                                        className="transition-transform group-open:rotate-180"
                                    />
                                </summary>
                                <div className="flex flex-wrap gap-2 border-t border-neutral-100 p-4">
                                    <StatusBadge
                                        status={selectedComplaint.status}
                                    />
                                    <StatusBadge
                                        status={
                                            selectedComplaint.conditionAtReport
                                        }
                                    />
                                    <StatusBadge
                                        status={selectedComplaint.priority}
                                    />
                                </div>
                            </details>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <Detail label="Aset">
                                    {selectedComplaint.assetName}
                                </Detail>
                                <Detail label="Kode aset">
                                    {selectedComplaint.assetCode}
                                </Detail>
                                <Detail label="Jumlah unit">
                                    {selectedComplaint.quantity
                                        ? `${selectedComplaint.quantity} unit`
                                        : 'Seluruh unit (data lama)'}
                                </Detail>
                            </div>
                            <details className="group rounded-xl border border-neutral-200">
                                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-neutral-800 [&::-webkit-details-marker]:hidden">
                                    <span>Lihat lokasi dan rincian pengajuan</span>
                                    <Icon
                                        name="chevron-down"
                                        size={17}
                                        className="transition-transform group-open:rotate-180"
                                    />
                                </summary>
                                <div className="space-y-4 border-t border-neutral-100 p-4">
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <Detail label="Lokasi">
                                            {selectedComplaint.location || '-'}
                                        </Detail>
                                        <Detail label="Tanggal pengajuan">
                                            {formatDateTime(
                                                selectedComplaint.reportedAt,
                                            )}
                                        </Detail>
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-neutral-900">
                                            {selectedComplaint.title}
                                        </h3>
                                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-neutral-600">
                                            {selectedComplaint.description}
                                        </p>
                                    </div>
                                    {selectedComplaint.photos.length > 0 && (
                                        <ModalImageGallery
                                            images={selectedComplaint.photos}
                                            label="Foto bukti kerusakan"
                                            altText={`Foto kerusakan ${selectedComplaint.assetName}`}
                                        />
                                    )}
                                </div>
                            </details>

                            {selectedComplaint.maintenanceSchedule && (
                                <details className="group rounded-xl border border-neutral-200">
                                    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-neutral-800 [&::-webkit-details-marker]:hidden">
                                        <span>Lihat jadwal pemeliharaan</span>
                                        <Icon
                                            name="chevron-down"
                                            size={17}
                                            className="transition-transform group-open:rotate-180"
                                        />
                                    </summary>
                                    <div className="border-t border-neutral-100 bg-neutral-50 p-4">
                                    <h3 className="text-sm font-semibold text-neutral-900">
                                        Jadwal pemeliharaan
                                    </h3>
                                    <p className="mt-2 text-sm text-neutral-700">
                                        {formatDate(
                                            selectedComplaint
                                                .maintenanceSchedule.startDate,
                                        )}{' '}
                                        {
                                            selectedComplaint
                                                .maintenanceSchedule.startTime
                                        }
                                        {' – '}
                                        {formatDate(
                                            selectedComplaint
                                                .maintenanceSchedule.endDate,
                                        )}{' '}
                                        {
                                            selectedComplaint
                                                .maintenanceSchedule.endTime
                                        }
                                    </p>
                                    <p className="mt-1 text-sm text-neutral-600">
                                        Teknisi:{' '}
                                        {
                                            selectedComplaint
                                                .maintenanceSchedule.technician
                                        }
                                    </p>
                                    {selectedComplaint.maintenanceSchedule
                                        .notes && (
                                        <p className="mt-1 text-sm text-neutral-500">
                                            {
                                                selectedComplaint
                                                    .maintenanceSchedule.notes
                                            }
                                        </p>
                                    )}
                                    </div>
                                </details>
                            )}

                            {canManage &&
                                selectedComplaint.status === 'Menunggu' && (
                                    <details className="group rounded-xl border border-neutral-200">
                                        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-neutral-800 [&::-webkit-details-marker]:hidden">
                                            <span>
                                                Tinjau pengajuan dan atur jadwal
                                                pemeliharaan
                                            </span>
                                            <Icon
                                                name="chevron-down"
                                                size={17}
                                                className="transition-transform group-open:rotate-180"
                                            />
                                        </summary>
                                    <div className="space-y-4 border-t border-neutral-100 p-4">
                                        <div>
                                            <h3 className="font-semibold text-neutral-900">
                                                Persetujuan dan jadwal
                                            </h3>
                                            <p className="mt-1 text-xs leading-5 text-neutral-500">
                                                {selectedComplaint.sourceReturnAssetKey
                                                    ? 'Hasil pemeriksaan QR masih menunggu persetujuan. Unit yang dilaporkan baru mengurangi stok setelah disetujui; jika ditolak, konfirmasikan kondisi Baik agar aset dapat kembali Tersedia.'
                                                    : 'Pengajuan ini belum mengurangi stok. Jika disetujui, jumlah unit yang dilaporkan akan dikeluarkan dari stok tersedia.'}
                                            </p>
                                        </div>
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <label className="space-y-2 text-sm font-medium text-neutral-700">
                                                Tanggal mulai pemeliharaan
                                                <input
                                                    required
                                                    type="date"
                                                    min={localDateOffset(0)}
                                                    value={schedule.startDate}
                                                    onChange={(event) =>
                                                        setSchedule(
                                                            (current) => ({
                                                                ...current,
                                                                startDate:
                                                                    event.target
                                                                        .value,
                                                                endDate:
                                                                    current.endDate <
                                                                    event.target
                                                                        .value
                                                                        ? event
                                                                              .target
                                                                              .value
                                                                        : current.endDate,
                                                            }),
                                                        )
                                                    }
                                                    className={inputClass}
                                                />
                                            </label>
                                            <label className="space-y-2 text-sm font-medium text-neutral-700">
                                                Tanggal akhir pemeliharaan
                                                <input
                                                    required
                                                    type="date"
                                                    min={
                                                        schedule.startDate ||
                                                        localDateOffset(0)
                                                    }
                                                    value={schedule.endDate}
                                                    onChange={(event) =>
                                                        setSchedule(
                                                            (current) => ({
                                                                ...current,
                                                                endDate:
                                                                    event.target
                                                                        .value,
                                                            }),
                                                        )
                                                    }
                                                    className={inputClass}
                                                />
                                            </label>
                                            <label className="space-y-2 text-sm font-medium text-neutral-700">
                                                Jam mulai
                                                <input
                                                    required
                                                    type="time"
                                                    value={schedule.startTime}
                                                    onChange={(event) =>
                                                        setSchedule(
                                                            (current) => ({
                                                                ...current,
                                                                startTime:
                                                                    event.target
                                                                        .value,
                                                            }),
                                                        )
                                                    }
                                                    className={inputClass}
                                                />
                                            </label>
                                            <label className="space-y-2 text-sm font-medium text-neutral-700">
                                                Jam selesai
                                                <input
                                                    required
                                                    type="time"
                                                    value={schedule.endTime}
                                                    onChange={(event) =>
                                                        setSchedule(
                                                            (current) => ({
                                                                ...current,
                                                                endTime:
                                                                    event.target
                                                                        .value,
                                                            }),
                                                        )
                                                    }
                                                    className={inputClass}
                                                />
                                            </label>
                                            <label className="space-y-2 text-sm font-medium text-neutral-700">
                                                Teknisi
                                                <input
                                                    required
                                                    minLength={2}
                                                    maxLength={120}
                                                    value={schedule.technician}
                                                    onChange={(event) =>
                                                        setSchedule(
                                                            (current) => ({
                                                                ...current,
                                                                technician:
                                                                    event.target
                                                                        .value,
                                                            }),
                                                        )
                                                    }
                                                    placeholder="Nama teknisi"
                                                    className={inputClass}
                                                />
                                            </label>
                                        </div>
                                        {selectedComplaint.sourceReturnAssetKey && (
                                            <label className="block space-y-2 text-sm font-medium text-neutral-700">
                                                Kondisi aset jika ditolak
                                                <select
                                                    value={rejectionCondition}
                                                    onChange={(event) => {
                                                        const value =
                                                            event.target.value;
                                                        setRejectionCondition(
                                                            value === 'Baik' ||
                                                                value ===
                                                                    'Rusak Ringan' ||
                                                                value ===
                                                                    'Rusak Berat'
                                                                ? value
                                                                : '',
                                                        );
                                                    }}
                                                    className={inputClass}
                                                >
                                                    <option value="">
                                                        Pilih kondisi aset
                                                    </option>
                                                    <option value="Baik">
                                                        Baik (wajib)
                                                    </option>
                                                </select>
                                            </label>
                                        )}
                                        <label className="block space-y-2 text-sm font-medium text-neutral-700">
                                            Catatan jadwal
                                            <input
                                                maxLength={1000}
                                                value={schedule.notes}
                                                onChange={(event) =>
                                                    setSchedule((current) => ({
                                                        ...current,
                                                        notes: event.target
                                                            .value,
                                                    }))
                                                }
                                                placeholder="Catatan tambahan untuk teknisi (opsional)"
                                                className={inputClass}
                                            />
                                        </label>
                                        <label className="block space-y-2 text-sm font-medium text-neutral-700">
                                            Catatan keputusan
                                            <textarea
                                                required
                                                minLength={5}
                                                maxLength={2000}
                                                rows={3}
                                                value={reviewNote}
                                                onChange={(event) =>
                                                    setReviewNote(
                                                        event.target.value,
                                                    )
                                                }
                                                placeholder="Alasan persetujuan atau penolakan"
                                                className={inputClass}
                                            />
                                        </label>
                                        {error && (
                                            <p
                                                role="alert"
                                                className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                                            >
                                                {error}
                                            </p>
                                        )}
                                        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    void decideComplaint(
                                                        'Ditolak',
                                                    )
                                                }
                                                disabled={
                                                    saving ||
                                                    reviewNote.trim().length <
                                                        5 ||
                                                    (Boolean(
                                                        selectedComplaint.sourceReturnAssetKey,
                                                    ) &&
                                                        rejectionCondition !==
                                                            'Baik')
                                                }
                                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-700 disabled:opacity-50"
                                            >
                                                <Icon name="x-circle" size={16} />
                                                Tolak Pengajuan
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    void decideComplaint(
                                                        'Diproses',
                                                    )
                                                }
                                                disabled={
                                                    saving ||
                                                    reviewNote.trim().length <
                                                        5 ||
                                                    !schedule.startDate ||
                                                    !schedule.endDate ||
                                                    schedule.startDate <
                                                        localDateOffset(0) ||
                                                    schedule.endDate <
                                                        schedule.startDate ||
                                                    !schedule.startTime ||
                                                    !schedule.endTime ||
                                                    (schedule.endDate ===
                                                        schedule.startDate &&
                                                        schedule.endTime <=
                                                            schedule.startTime) ||
                                                    schedule.technician.trim()
                                                            .length < 2
                                                }
                                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-neutral-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
                                            >
                                                <Icon name="check-circle" size={16} />
                                                {saving
                                                    ? 'Menyimpan...'
                                                    : 'Setujui & mulai Maintenance'}
                                            </button>
                                        </div>
                                    </div>
                                    </details>
                                )}

                            {canManage &&
                                selectedComplaint.status === 'Diproses' && (
                                    <a
                                        href="/dashboard/pemeliharaan"
                                        className="inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-4 py-3 text-sm font-semibold text-white hover:bg-neutral-700"
                                    >
                                        <Icon name="wrench" size={16} />
                                        Buka Data Pemeliharaan
                                    </a>
                                )}

                            <details className="group rounded-xl border border-neutral-200">
                                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-neutral-800 [&::-webkit-details-marker]:hidden">
                                    <span>Lihat riwayat aktivitas</span>
                                    <Icon
                                        name="chevron-down"
                                        size={17}
                                        className="transition-transform group-open:rotate-180"
                                    />
                                </summary>
                                <div className="border-t border-neutral-100 p-4">
                                <h3 className="text-sm font-semibold text-neutral-900">
                                    Riwayat aktivitas
                                </h3>
                                <ol className="mt-3 space-y-3 border-l border-neutral-200 pl-4">
                                    {selectedComplaint.history.map(
                                        (event, index) => (
                                            <li
                                                key={`${event.date}-${index}`}
                                                className="relative"
                                            >
                                                <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-neutral-500 ring-1 ring-neutral-300" />
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <StatusBadge
                                                        status={event.status}
                                                    >
                                                        {event.action}
                                                    </StatusBadge>
                                                    <span className="text-xs text-neutral-500">
                                                        {formatDateTime(
                                                            event.date,
                                                        )}
                                                    </span>
                                                </div>
                                                <p className="mt-1 text-xs text-neutral-500">
                                                    Oleh {event.actor}
                                                </p>
                                                <p className="mt-1 whitespace-pre-wrap text-sm text-neutral-700">
                                                    {event.note}
                                                </p>
                                            </li>
                                        ),
                                    )}
                                </ol>
                                </div>
                            </details>
                        </div>
                    </section>
                </div>
            )}
        </DashboardLayout>
    );
}

function ComplaintCard({
    complaint,
    asset,
    onOpen,
    className,
}: {
    complaint: Complaint;
    asset?: CatalogAsset;
    onOpen: () => void;
    className?: string;
}) {
    if (!asset) {
        return (
            <button
                type="button"
                onClick={onOpen}
                aria-label={`Buka pengajuan ${complaint.code}`}
                className={`h-full max-h-[36rem] w-full overflow-hidden rounded-2xl border border-neutral-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:border-neutral-400 hover:shadow-lg ${className ?? ''}`}
            >
                <StatusBadge status={complaint.status} />
                <p className="mt-3 font-semibold text-neutral-900">
                    {complaint.assetName} · {complaint.assetCode}
                </p>
                <p className="mt-2 line-clamp-2 text-sm text-neutral-600">
                    {complaint.title}
                </p>
                <p className="mt-2 text-xs text-neutral-500">
                    Jumlah:{' '}
                    {complaint.quantity
                        ? `${complaint.quantity} unit`
                        : 'seluruh unit'}
                </p>
            </button>
        );
    }

    return (
        <CatalogStyleCard
            asset={asset}
            label={complaint.status}
            className={className}
            onCardClick={onOpen}
            cardLabel={`Buka pengajuan ${complaint.code}`}
        >
            <div className="max-h-28 overflow-hidden border-t border-neutral-100 px-5 py-3">
                <p className="line-clamp-1 text-sm font-semibold text-neutral-800">
                    {complaint.title}
                </p>
                <p className="mt-1 line-clamp-1 text-xs text-neutral-500">
                    {complaint.code} · {complaint.reporter} ·{' '}
                    {formatDate(complaint.reportedAt)} ·{' '}
                    {complaint.quantity
                        ? `${complaint.quantity} unit`
                        : 'seluruh unit'}
                </p>
                {complaint.maintenanceSchedule && (
                    <p className="mt-2 line-clamp-2 text-xs text-neutral-600">
                        Jadwal:{' '}
                        {formatDate(
                            complaint.maintenanceSchedule.startDate,
                        )}{' '}
                        {complaint.maintenanceSchedule.startTime}–
                        {formatDate(
                            complaint.maintenanceSchedule.endDate,
                        )}{' '}
                        {complaint.maintenanceSchedule.endTime} · Teknisi{' '}
                        {complaint.maintenanceSchedule.technician}
                    </p>
                )}
            </div>
        </CatalogStyleCard>
    );
}

function CatalogAssetDetailModal({
    asset,
    maintenanceComplaint,
    onClose,
    onReport,
}: {
    asset: CatalogAsset;
    maintenanceComplaint?: Complaint;
    onClose: () => void;
    onReport?: () => void;
}) {
    const [activeImage, setActiveImage] =
        useState<ImagePreviewState | null>(null);

    return (
        <>
            <div
                className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6"
                onClick={onClose}
            >
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="asset-detail-title"
                    onClick={(event) => event.stopPropagation()}
                    className="mobile-standard-detail-dialog relative flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
                >
                    <div className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-5 py-4 sm:px-7">
                        <div>
                            <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
                                Katalog Aset / Detail
                            </p>
                            <h2
                                id="asset-detail-title"
                                className="mt-1 text-lg font-bold text-neutral-900"
                            >
                                Detail Aset
                            </h2>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Tutup detail"
                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-neutral-200 text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
                        >
                            <Icon name="x" size={18} />
                        </button>
                    </div>

                    <div className="overflow-y-auto">
                        <div className="grid grid-cols-1 lg:grid-cols-2">
                            <div className="space-y-3 bg-neutral-50 p-5 sm:p-7">
                                <ModalImageGallery
                                    images={asset.images}
                                    label="Dokumentasi Aset"
                                    altText={asset.name}
                                    onImageClick={(index) =>
                                        setActiveImage({
                                            images: asset.images,
                                            index,
                                            entityName: asset.name,
                                        })
                                    }
                                />
                            </div>

                            <div className="space-y-6 p-5 sm:p-7">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="rounded-lg bg-neutral-100 px-2.5 py-1 text-[11px] font-semibold text-neutral-700">
                                            {asset.category}
                                        </span>
                                    </div>
                                    <h3 className="mt-3 text-xl font-bold leading-snug text-neutral-900">
                                        {asset.name}
                                    </h3>
                                    <p className="mt-1 text-xs text-neutral-400">
                                        {asset.code}
                                    </p>
                                </div>

                                <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                                    <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-400">
                                        Deskripsi Aset
                                    </p>
                                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-neutral-600">
                                        {asset.description ||
                                            'Tidak ada deskripsi aset.'}
                                    </p>
                                </div>

                                <AssetDetailDisclosure title="Status ketersediaan dan kondisi">
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="rounded-xl border border-neutral-200 p-3">
                                        <p className="text-[11px] text-neutral-400">
                                            Jumlah
                                        </p>
                                        <p className="mt-1 text-lg font-bold text-neutral-900">
                                            {asset.category === 'Barang'
                                                ? `${asset.quantity} unit`
                                                : '1 ruangan'}
                                        </p>
                                    </div>
                                    <div className="rounded-xl border border-neutral-200 p-3">
                                        <p className="text-[11px] text-neutral-400">
                                            Kondisi
                                        </p>
                                        <StatusBadge
                                            status={asset.condition}
                                            className="mt-1"
                                        />
                                    </div>
                                </div>
                                </AssetDetailDisclosure>

                                {asset.status === 'Maintenance' && (
                                    <AssetDetailDisclosure title="Detail pemeliharaan">
                                        <MaintenanceDetails
                                            complaint={maintenanceComplaint}
                                        />
                                    </AssetDetailDisclosure>
                                )}

                                <AssetDetailDisclosure title="Informasi umum aset">
                                <section>
                                    <h4 className="mb-3 border-b border-neutral-200 pb-2 text-xs font-bold uppercase tracking-wider text-neutral-800">
                                        Informasi Umum
                                    </h4>
                                    <div className="space-y-3">
                                        <AssetDetailRow label="Kode Aset" value={asset.code} />
                                        <AssetDetailRow label="Nama Aset" value={asset.name} />
                                        <AssetDetailRow label="Kategori" value={asset.category} />
                                        <AssetDetailRow
                                            label="Jenis Aset"
                                            value={asset.source?.type || asset.category}
                                        />
                                        <AssetDetailRow
                                            label="Status"
                                            value={<StatusBadge status={asset.status} />}
                                        />
                                        <AssetDetailRow
                                            label="Kondisi"
                                            value={
                                                <StatusBadge
                                                    status={asset.condition}
                                                />
                                            }
                                        />
                                        <AssetDetailRow
                                            label={asset.category === 'Barang' ? 'Jumlah Barang' : 'Jumlah Ruangan'}
                                            value={asset.category === 'Barang' ? `${asset.quantity} unit` : '1 ruangan'}
                                        />
                                        <AssetDetailRow
                                            label="Tanggal pencatatan"
                                            value={formatDate(asset.createdAt)}
                                        />
                                    </div>
                                </section>
                                </AssetDetailDisclosure>

                                {asset.source && (
                                    <AssetDetailDisclosure title={`Data ${asset.category}`}>
                                    <section>
                                        <h4 className="mb-3 border-b border-neutral-200 pb-2 text-xs font-bold uppercase tracking-wider text-neutral-800">
                                            Data {asset.category}
                                        </h4>
                                        <div className="space-y-3">
                                            <AssetDetailRow
                                                label="Kode sumber"
                                                value={asset.source.code || '-'}
                                            />
                                            <AssetDetailRow
                                                label="Nama sumber"
                                                value={asset.source.name || '-'}
                                            />
                                            {asset.category === 'Barang' ? (
                                                <>
                                                    <AssetDetailRow label="Kategori barang" value={asset.source.type || '-'} />
                                                    <AssetDetailRow label="Merek" value={asset.source.brand || '-'} />
                                                    <AssetDetailRow label="Model" value={asset.source.model || '-'} />
                                                    <AssetDetailRow label="Satuan" value={asset.source.unit || '-'} />
                                                    <AssetDetailRow label="Spesifikasi" value={asset.source.specification || '-'} />
                                                    <AssetDetailRow label="Status barang" value={asset.source.status || '-'} />
                                                </>
                                            ) : (
                                                <>
                                                    <AssetDetailRow label="Nomor ruangan" value={asset.source.roomNumber || '-'} />
                                                    <AssetDetailRow label="Lantai" value={asset.source.floor || '-'} />
                                                    <AssetDetailRow label="Kapasitas" value={`${asset.source.capacity} orang`} />
                                                    <AssetDetailRow label="Luas" value={`${asset.source.area} m²`} />
                                                    <AssetDetailRow label="Fasilitas" value={asset.source.facilities.join(', ') || '-'} />
                                                </>
                                            )}
                                            <AssetDetailRow
                                                label="Penanggung jawab"
                                                value={asset.source.responsiblePerson || '-'}
                                            />
                                            <AssetDetailRow
                                                label="Tanggal data sumber"
                                                value={formatDate(asset.source.createdAt)}
                                            />
                                            <AssetDetailRow
                                                label="Deskripsi"
                                                value={asset.source.description || '-'}
                                            />
                                        </div>
                                    </section>
                                    </AssetDetailDisclosure>
                                )}

                                <AssetDetailDisclosure title="Data lokasi">
                                <section>
                                    <h4 className="mb-3 border-b border-neutral-200 pb-2 text-xs font-bold uppercase tracking-wider text-neutral-800">
                                        Lokasi Aset
                                    </h4>
                                    {asset.location ? (
                                        <div className="space-y-3">
                                            {asset.location.images.length > 0 && (
                                                <ModalImageGallery
                                                    images={asset.location.images}
                                                    label="Foto Lokasi"
                                                    altText={asset.location.name}
                                                    onImageClick={(index) =>
                                                        setActiveImage({
                                                            images: asset.location!.images,
                                                            index,
                                                            entityName: asset.location!.name,
                                                        })
                                                    }
                                                />
                                            )}
                                            <AssetDetailRow label="Kode lokasi" value={asset.location.code || '-'} />
                                            <AssetDetailRow label="Nama lokasi" value={asset.location.name || '-'} />
                                            <AssetDetailRow label="Jenis lokasi" value={asset.location.type || '-'} />
                                            <AssetDetailRow label="Alamat" value={asset.location.address || '-'} />
                                            <AssetDetailRow label="Area" value={asset.location.area || '-'} />
                                            <AssetDetailRow label="Penanggung jawab" value={asset.location.responsible || '-'} />
                                            <AssetDetailRow label="Nomor telepon" value={asset.location.phone || '-'} />
                                            <AssetDetailRow label="Deskripsi lokasi" value={asset.location.description || '-'} />
                                        </div>
                                    ) : (
                                        <p className="text-xs text-neutral-500">
                                            Data lokasi aset tidak ditemukan.
                                        </p>
                                    )}
                                </section>
                                </AssetDetailDisclosure>

                                <AssetDetailDisclosure title="Informasi pengadaan">
                                <section>
                                    <h4 className="mb-3 border-b border-neutral-200 pb-2 text-xs font-bold uppercase tracking-wider text-neutral-800">
                                        Informasi Pengadaan
                                    </h4>
                                    <div className="space-y-3">
                                        <AssetDetailRow
                                            label="Tanggal perolehan"
                                            value={formatDate(asset.acquisitionDate)}
                                        />
                                        <AssetDetailRow
                                            label="Nilai perolehan"
                                            value={formatCurrency(asset.price)}
                                        />
                                        <AssetDetailRow
                                            label="Sumber dana"
                                            value={asset.fundingSource || '-'}
                                        />
                                    </div>
                                </section>
                                </AssetDetailDisclosure>
                            </div>
                        </div>
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-3 border-t border-neutral-200 bg-white px-5 py-3 sm:px-7">
                        <p className="hidden text-xs text-neutral-400 sm:block">
                            FAMS · Faculty Asset Management System
                        </p>
                        <div className="ml-auto flex gap-2">
                            {onReport && (
                                <button
                                    type="button"
                                    onClick={onReport}
                                    className="inline-flex items-center gap-2 rounded-xl bg-primary-500 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-primary-600"
                                >
                                    <Icon name="wrench" size={15} />
                                    Buat Pengajuan
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
            <ImagePreviewModal
                preview={activeImage}
                heading="Preview Foto Katalog"
                onClose={() => setActiveImage(null)}
                onIndexChange={(index) =>
                    setActiveImage((current) =>
                        current ? { ...current, index } : current,
                    )
                }
            />
        </>
    );
}

function AssetDetailRow({
    label,
    value,
}: {
    label: string;
    value: ReactNode;
}) {
    return (
        <div className="flex items-start justify-between gap-4 text-xs">
            <span className="shrink-0 text-neutral-400">{label}</span>
            <span className="max-w-[65%] text-right font-medium leading-5 text-neutral-800">
                {value}
            </span>
        </div>
    );
}

function AssetDetailDisclosure({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) {
    return (
        <details className="group rounded-xl border border-neutral-200 bg-white">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-neutral-800 transition hover:bg-neutral-50 [&::-webkit-details-marker]:hidden">
                <span>
                    <span className="group-open:hidden">
                        Lihat {title.toLowerCase()}
                    </span>
                    <span className="hidden group-open:inline">
                        Sembunyikan {title.toLowerCase()}
                    </span>
                </span>
                <Icon
                    name="chevron-down"
                    size={17}
                    className="shrink-0 text-neutral-500 transition-transform group-open:rotate-180"
                />
            </summary>
            <div className="space-y-3 border-t border-neutral-100 p-4">
                {children}
            </div>
        </details>
    );
}

function Detail({ label, children }: { label: string; children: string }) {
    return (
        <div className="rounded-xl bg-neutral-50 p-3">
            <p className="text-xs text-neutral-500">{label}</p>
            <p className="mt-1 text-sm font-semibold text-neutral-800">
                {children}
            </p>
        </div>
    );
}

function EmptyState({
    icon,
    title,
    description,
}: {
    icon: 'check-circle' | 'clock' | 'wrench' | 'layers';
    title: string;
    description: string;
}) {
    return (
        <div className="px-5 py-14 text-center">
            <Icon name={icon} size={28} className="mx-auto text-neutral-400" />
            <p className="mt-3 text-sm font-semibold text-neutral-800">
                {title}
            </p>
            <p className="mt-1 text-sm text-neutral-500">{description}</p>
        </div>
    );
}
