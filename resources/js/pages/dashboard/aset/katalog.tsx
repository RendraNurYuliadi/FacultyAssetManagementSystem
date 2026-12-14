
import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { usePage } from '../../../lib/next-compat';
import DashboardLayout from '../../../components/layouts/DashboardLayout';
import FallbackImage from '../../../components/FallbackImage';
import Icon from '../../../components/Icon';
import type { IconName } from '../../../components/Icon';
import Pagination from '../../../components/Pagination';
import AssetManagementBanner from '../../../components/dashboard/AssetManagementBanner';
import ClearManagementDataButton from '../../../components/dashboard/ClearManagementDataButton';
import DashboardMetricCard from '../../../components/dashboard/DashboardMetricCard';
import DashboardMetricVisibility from '../../../components/dashboard/DashboardMetricVisibility';
import AssetClassificationBadge from '../../../components/dashboard/AssetClassificationBadge';
import AssetQrCode from '../../../components/dashboard/AssetQrCode';
import AssetBorrowingDetails from '../../../components/dashboard/AssetBorrowingDetails';
import MaintenanceDetails, {
    type MaintenanceComplaint,
} from '../../../components/dashboard/MaintenanceDetails';
import StatusBadge from '../../../components/dashboard/StatusBadge';
import StatusFilterSelect from '../../../components/dashboard/StatusFilterSelect';
import AssetStatusHelp from '../../../components/dashboard/AssetStatusHelp';
import ResponsiveIconSelect from '../../../components/dashboard/ResponsiveIconSelect';
import ModalImageGallery from '../../../components/ModalImageGallery';
import {
    managementErrorMessage,
    managementRequest,
} from '../../../lib/management-client';
import { getStatusLabel } from '../../../lib/status-colors';
import {
    CARD_GRID_PAGE_SIZE,
    getAdaptiveAssetCardClass,
    getAdaptiveAssetGridClass,
} from '../../../lib/asset-grid';
import type { AssetBorrowingProgress } from '../../../data/landing';

type AssetCategory = 'Barang' | 'Ruangan';
type AssetCondition = 'Baik' | 'Rusak Ringan' | 'Rusak Berat';
type AssetStatus =
    | 'Tersedia'
    | 'Diproses Peminjam'
    | 'Dipinjam'
    | 'Diproses Pengembalian'
    | 'Diproses Maintenance'
    | 'Maintenance'
    | 'Tidak Aktif';

type ItemSource = {
    kind: 'Barang';
    locationId: string;
    code: string;
    name: string;
    type: string;
    brand: string;
    model: string;
    specification: string;
    unit: string;
    responsiblePerson: string;
    status: string;
    description: string;
    createdAt: string;
    updatedAt: string;
    images: string[];
};

type RoomSource = {
    kind: 'Ruangan';
    locationId: string;
    code: string;
    name: string;
    type: string;
    floor: string;
    roomNumber: string;
    capacity: number;
    area: number;
    responsiblePerson: string;
    facilities: string[];
    description: string;
    createdAt: string;
    updatedAt: string;
    images: string[];
};

type AssetSource = ItemSource | RoomSource;

type AssetLocation = {
    code: string;
    name: string;
    type: string;
    address: string;
    area: string;
    responsible: string;
    phone: string;
    description: string;
    images: string[];
    createdAt: string;
    updatedAt: string;
};

type Asset = {
    id: string;
    code: string;
    name: string;
    category: AssetCategory;
    itemId: string;
    roomId: string;
    locationId: string;
    quantity: number;
    condition: AssetCondition;
    status: AssetStatus;
    acquisitionDate: string;
    price: number;
    fundingSource: string;
    description: string;
    images: string[];
    createdAt: string;
    source: AssetSource | null;
    location: AssetLocation | null;
    borrowingProgress?: AssetBorrowingProgress | null;
};

const PAGE_SIZE = CARD_GRID_PAGE_SIZE;

const formatCurrency = (value: number) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(value);

const formatDate = (value: string) => {
    if (!value) return '-';

    return new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
    });
};

function getLocationName(asset: Asset) {
    return asset.location?.name || 'Lokasi tidak tersedia';
}

function getAssetTypeName(asset: Asset) {
    return asset.source?.name || asset.name;
}

export default function KatalogAset() {
    const { auth } = usePage<{
        auth: { user: { role: string } | null };
    }>().props;
    const isAdmin = auth.user?.role?.trim().toLowerCase() === 'admin';
    const [assets, setAssets] = useState<Asset[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);
    const [search, setSearch] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('Semua');
    const [statusFilter, setStatusFilter] = useState('Semua');
    const [page, setPage] = useState(1);
    const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
    const [maintenanceComplaint, setMaintenanceComplaint] =
        useState<MaintenanceComplaint | null>(null);
    const [maintenanceLoading, setMaintenanceLoading] = useState(false);
    const [maintenanceError, setMaintenanceError] = useState('');
    const [maintenanceReloadKey, setMaintenanceReloadKey] = useState(0);

    useEffect(() => {
        let active = true;

        managementRequest<{ assets: Asset[] }>('/api/catalog/assets')
            .then((response) => {
                if (!Array.isArray(response.assets)) {
                    throw new Error('Data katalog aset tidak valid.');
                }
                if (active) {
                    setAssets(response.assets);
                    setLoadError('');
                }
            })
            .catch((error: unknown) => {
                if (active) setLoadError(managementErrorMessage(error));
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [reloadKey]);

    useEffect(() => {
        const searchParams = new URLSearchParams(window.location.search);
        const initialSearch = searchParams.get('search');
        if (initialSearch !== null) setSearch(initialSearch);
    }, []);

    useEffect(() => {
        if (!selectedAsset || selectedAsset.status !== 'Maintenance') {
            setMaintenanceComplaint(null);
            setMaintenanceError('');
            setMaintenanceLoading(false);
            return;
        }

        let active = true;
        setMaintenanceComplaint(null);
        setMaintenanceError('');
        setMaintenanceLoading(true);

        managementRequest<{ complaints: MaintenanceComplaint[] }>(
            '/api/complaints',
        )
            .then((response) => {
                if (!Array.isArray(response.complaints)) {
                    throw new Error('Data laporan pemeliharaan tidak valid.');
                }

                if (active) {
                    setMaintenanceComplaint(
                        response.complaints.find(
                            (complaint) =>
                                complaint.assetId === selectedAsset.id &&
                                complaint.status === 'Diproses',
                        ) ?? null,
                    );
                }
            })
            .catch((error: unknown) => {
                if (active) {
                    setMaintenanceError(managementErrorMessage(error));
                }
            })
            .finally(() => {
                if (active) setMaintenanceLoading(false);
            });

        return () => {
            active = false;
        };
    }, [selectedAsset, maintenanceReloadKey]);

    const filteredAssets = useMemo(() => {
        return assets.filter((asset) => {
            const keyword = search.toLowerCase().trim();
            const sourceFields =
                asset.source?.kind === 'Barang'
                    ? [
                          asset.source.code,
                          asset.source.name,
                          asset.source.type,
                          asset.source.brand,
                          asset.source.model,
                          asset.source.specification,
                          asset.source.unit,
                          asset.source.responsiblePerson,
                          asset.source.description,
                      ]
                    : asset.source
                      ? [
                            asset.source.code,
                            asset.source.name,
                            asset.source.type,
                            asset.source.floor,
                            asset.source.roomNumber,
                            asset.source.responsiblePerson,
                            asset.source.facilities.join(' '),
                            asset.source.description,
                        ]
                      : [];
            const locationFields = asset.location
                ? [
                      asset.location.code,
                      asset.location.name,
                      asset.location.type,
                      asset.location.address,
                      asset.location.area,
                      asset.location.responsible,
                      asset.location.phone,
                      asset.location.description,
                  ]
                : [];
            const matchesSearch = [
                asset.name,
                asset.code,
                asset.category,
                asset.quantity.toString(),
                asset.condition,
                asset.status,
                asset.acquisitionDate,
                asset.price.toString(),
                asset.fundingSource,
                asset.description,
                ...sourceFields,
                ...locationFields,
            ].some((value) => value.toLowerCase().includes(keyword));

            const matchesCategory =
                categoryFilter === 'Semua' || asset.category === categoryFilter;

            const matchesStatus =
                statusFilter === 'Semua' || asset.status === statusFilter;

            return matchesSearch && matchesCategory && matchesStatus;
        });
    }, [assets, search, categoryFilter, statusFilter]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredAssets.length / PAGE_SIZE),
    );
    const currentPage = Math.min(page, Math.max(totalPages, 1));
    const paginatedAssets = filteredAssets.slice(
        (currentPage - 1) * PAGE_SIZE,
        currentPage * PAGE_SIZE,
    );

    const totalBarang = assets.filter((asset) => asset.category === 'Barang').length;
    const totalRuangan = assets.filter((asset) => asset.category === 'Ruangan').length;
    const totalTersedia = assets.filter((asset) => asset.status === 'Tersedia').length;
    const stats: {
        label: string;
        value: number;
        description: string;
        icon: IconName;
        iconStyle: string;
    }[] = [
        {
            label: 'Total Aset',
            value: assets.length,
            description: 'Seluruh data aset',
            icon: 'package',
            iconStyle: 'bg-neutral-100 text-neutral-800',
        },
        {
            label: 'Aset Barang',
            value: totalBarang,
            description: 'Jenis aset barang',
            icon: 'box',
            iconStyle: 'bg-neutral-200 text-neutral-800',
        },
        {
            label: 'Aset Ruangan',
            value: totalRuangan,
            description: 'Jenis aset ruangan',
            icon: 'building',
            iconStyle: 'bg-neutral-100 text-neutral-700',
        },
        {
            label: 'Tersedia',
            value: totalTersedia,
            description: 'Aset siap digunakan',
            icon: 'check-circle',
            iconStyle: 'bg-neutral-200 text-neutral-700',
        },
    ];

    function closeDetail() {
        setSelectedAsset(null);
    }

    return (
        <DashboardLayout>
            <div className="w-full min-w-0 space-y-6 pb-8">
                <AssetManagementBanner
                    title="Jelajahi Katalog Aset."
                    description="Telusuri aset barang dan ruangan beserta lokasi serta status ketersediaannya."
                    contextLabel="Katalog aset"
                    icon="layers"
                    statusLabel="Informasi aset terkini"
                    metrics={[
                        { label: 'Total aset', value: assets.length },
                        { label: 'Aset tersedia', value: totalTersedia },
                    ]}
                />

                {/* Statistics */}
                <DashboardMetricVisibility
                    alignActionsOnMobile
                    actions={
                        <>
                            {isAdmin && (
                                <ClearManagementDataButton
                                    endpoint="/api/admin/assets/clear"
                                    dataLabel="aset"
                                    warning="Data aset juga tampil di menu Data Aset. Pembersihan di sini akan mengosongkan keduanya."
                                    onCleared={() => setAssets([])}
                                    compactOnMobile
                                />
                            )}
                            <div
                                role="status"
                                aria-label={`${assets.length} aset terdaftar`}
                                title={`${assets.length} aset terdaftar`}
                                className="asset-catalog-count-pill flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm text-neutral-600"
                            >
                                <Icon name="package" size={15} />
                                <span className="asset-catalog-count-label">
                                    {assets.length} aset terdaftar
                                </span>
                            </div>
                            <div className="dashboard-mobile-filter-tools">
                                <ResponsiveIconSelect
                                    icon="layers"
                                    value={categoryFilter}
                                    onChange={(value) => {
                                        setCategoryFilter(value);
                                        setPage(1);
                                    }}
                                    ariaLabel="Filter kategori aset"
                                    active={categoryFilter !== 'Semua'}
                                    className="asset-catalog-filter-control rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-700 outline-none focus:border-neutral-500"
                                    mobileOnly
                                >
                                    <option value="Semua">Semua Kategori</option>
                                    <option value="Barang">Barang</option>
                                    <option value="Ruangan">Ruangan</option>
                                </ResponsiveIconSelect>
                                <div className="flex items-center gap-2">
                                    <StatusFilterSelect
                                        value={statusFilter}
                                        onChange={(value) => {
                                            setStatusFilter(value);
                                            setPage(1);
                                        }}
                                        className="asset-catalog-filter-control rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-700 outline-none focus:border-neutral-500"
                                        allValue="Semua"
                                        ariaLabel="Filter status ketersediaan"
                                        mobileOnly
                                    >
                                        <option value="Semua">
                                            Semua Status Ketersediaan
                                        </option>
                                        <option value="Tersedia">Tersedia</option>
                                        <option value="Diproses Peminjam">
                                            {getStatusLabel('Diproses Peminjam')}
                                        </option>
                                        <option value="Dipinjam">Dipinjam</option>
                                        <option value="Diproses Pengembalian">
                                            {getStatusLabel('Diproses Pengembalian')}
                                        </option>
                                        <option value="Diproses Maintenance">
                                            {getStatusLabel('Diproses Maintenance')}
                                        </option>
                                        <option value="Maintenance">
                                            {getStatusLabel('Maintenance')}
                                        </option>
                                        <option value="Tidak Aktif">Tidak Aktif</option>
                                    </StatusFilterSelect>
                                    <AssetStatusHelp compact />
                                </div>
                                <button
                                    type="button"
                                    aria-label="Reset filter katalog aset"
                                    title="Reset filter katalog aset"
                                    onClick={() => {
                                        setSearch('');
                                        setCategoryFilter('Semua');
                                        setStatusFilter('Semua');
                                        setPage(1);
                                    }}
                                    className="mobile-standard-action-button asset-catalog-reset-button inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-200 px-4 py-3 text-sm font-medium text-neutral-600 transition hover:bg-neutral-100"
                                >
                                    <Icon name="refresh-cw" size={14} />
                                    <span className="asset-catalog-reset-label">
                                        Reset
                                    </span>
                                </button>
                            </div>
                        </>
                    }
                >
                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                        {stats.map((stat, index) => (
                            <DashboardMetricCard
                                key={stat.label}
                                label={stat.label}
                                value={stat.value}
                                icon={stat.icon}
                                index={index}
                                description={stat.description}
                            />
                        ))}
                    </div>
                </DashboardMetricVisibility>

                {/* Filter */}
                <div className="rounded-2xl border border-neutral-200 bg-white p-4">
                    <div className="asset-catalog-filters flex flex-col gap-3 lg:flex-row lg:items-center">
                        <div className="relative flex-1">
                            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                                    <circle cx="11" cy="11" r="7" />
                                    <path d="m16 16 4 4" />
                                </svg>
                            </span>

                            <input
                                type="text"
                                value={search}
                                onChange={(event) => {
                                    setSearch(event.target.value);
                                    setPage(1);
                                }}
                                placeholder="Cari kode, nama, sumber aset, atau lokasi..."
                                className="asset-catalog-filter-control w-full rounded-xl border border-neutral-200 bg-neutral-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-neutral-500 focus:bg-white"
                            />
                        </div>

                        <div className="asset-catalog-filter-options">
                            <label
                                className="asset-catalog-filter-select-wrap relative"
                                title="Filter kategori aset"
                            >
                                <span className="sr-only">
                                    Filter kategori aset
                                </span>
                                <Icon
                                    name="layers"
                                    size={16}
                                    className={`asset-catalog-filter-select-icon ${
                                        categoryFilter !== 'Semua'
                                            ? 'text-primary-600'
                                            : 'text-neutral-500'
                                    }`}
                                />
                                <select
                                    value={categoryFilter}
                                    aria-label="Filter kategori aset"
                                    onChange={(event) => {
                                        setCategoryFilter(event.target.value);
                                        setPage(1);
                                    }}
                                    className="asset-catalog-filter-control rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-700 outline-none focus:border-neutral-500"
                                >
                                    <option value="Semua">Semua Kategori</option>
                                    <option value="Barang">Barang</option>
                                    <option value="Ruangan">Ruangan</option>
                                </select>
                            </label>

                            <div className="flex items-center gap-2">
                                <StatusFilterSelect
                                    value={statusFilter}
                                    onChange={(value) => {
                                        setStatusFilter(value);
                                        setPage(1);
                                    }}
                                    className="asset-catalog-filter-control rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-700 outline-none focus:border-neutral-500"
                                    allValue="Semua"
                                    ariaLabel="Filter status ketersediaan"
                                    compactOnMobile
                                >
                                    <option value="Semua">
                                        Semua Status Ketersediaan
                                    </option>
                                    <option value="Tersedia">Tersedia</option>
                                    <option value="Diproses Peminjam">
                                        {getStatusLabel('Diproses Peminjam')}
                                    </option>
                                    <option value="Dipinjam">Dipinjam</option>
                                    <option value="Diproses Pengembalian">
                                        {getStatusLabel('Diproses Pengembalian')}
                                    </option>
                                    <option value="Diproses Maintenance">
                                        {getStatusLabel('Diproses Maintenance')}
                                    </option>
                                    <option value="Maintenance">
                                        {getStatusLabel('Maintenance')}
                                    </option>
                                    <option value="Tidak Aktif">Tidak Aktif</option>
                                </StatusFilterSelect>
                                <AssetStatusHelp compact />
                            </div>

                            <button
                                type="button"
                                aria-label="Reset filter katalog aset"
                                title="Reset filter katalog aset"
                                onClick={() => {
                                    setSearch('');
                                    setCategoryFilter('Semua');
                                    setStatusFilter('Semua');
                                    setPage(1);
                                }}
                                className="mobile-standard-action-button asset-catalog-reset-button inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-200 px-4 py-3 text-sm font-medium text-neutral-600 transition hover:bg-neutral-100"
                            >
                                <Icon name="refresh-cw" size={14} />
                                <span className="asset-catalog-reset-label">
                                    Reset
                                </span>
                            </button>
                        </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs text-neutral-400">
                        <span>
                            Menampilkan{' '}
                            {filteredAssets.length === 0
                                ? 0
                                : (currentPage - 1) * PAGE_SIZE + 1}
                            –
                            {Math.min(currentPage * PAGE_SIZE, filteredAssets.length)} dari{' '}
                            {filteredAssets.length} aset
                        </span>
                        <span>Terakhir diperbarui: Data sistem</span>
                    </div>
                </div>

                {/* Asset Cards */}
                {loading ? (
                    <div className="rounded-2xl border border-neutral-200 bg-white px-5 py-16 text-center text-sm text-neutral-500">
                        Memuat katalog aset...
                    </div>
                ) : loadError ? (
                    <div className="rounded-2xl border border-red-200 bg-white px-5 py-12 text-center">
                        <p className="text-sm font-semibold text-neutral-800">
                            Katalog aset tidak dapat dimuat
                        </p>
                        <p className="mt-2 text-sm text-neutral-500">{loadError}</p>
                        <button
                            type="button"
                            onClick={() => {
                                setLoading(true);
                                setLoadError('');
                                setReloadKey((current) => current + 1);
                            }}
                            className="mt-4 rounded-xl bg-neutral-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-neutral-700"
                        >
                            Coba lagi
                        </button>
                    </div>
                ) : filteredAssets.length > 0 ? (
                    <div
                        className={`grid gap-5 ${getAdaptiveAssetGridClass(paginatedAssets.length)}`}
                    >
                        {paginatedAssets.map((asset) => (
                            <button
                                type="button"
                                key={asset.id}
                                aria-label={`Lihat detail aset ${asset.name}`}
                                onClick={() => setSelectedAsset(asset)}
                                className={`group overflow-hidden rounded-2xl border border-neutral-200 bg-white text-left transition duration-200 hover:-translate-y-1 hover:border-neutral-400 hover:shadow-lg ${getAdaptiveAssetCardClass(paginatedAssets.length)}`}
                            >
                                <div className="mobile-compact-card-image relative h-36 overflow-hidden bg-neutral-100 sm:h-56">
                                    <FallbackImage
                                        src={asset.images[0]}
                                        fallback="asset"
                                        alt={asset.name}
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
                                </div>

                                <div className="mobile-compact-card-content space-y-3 p-3 sm:space-y-4 sm:p-5">
                                    <div>
                                        <p className="text-[9px] font-medium tracking-wide text-neutral-400 sm:text-[11px]">
                                            {asset.code}
                                        </p>
                                        <h3 className="mt-1 line-clamp-1 text-sm font-bold text-neutral-900 sm:text-base">
                                            {asset.name}
                                        </h3>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2 border-y border-neutral-100 py-2 sm:gap-3 sm:py-3">
                                        <div>
                                            <p className="text-[9px] text-neutral-400 sm:text-[11px]">
                                                {asset.category === 'Barang' ? 'Jumlah' : 'Kapasitas data'}
                                            </p>
                                            <p className="mobile-card-value mt-1 text-xs font-semibold text-neutral-800 sm:text-sm">
                                                {asset.category === 'Barang' ? `${asset.quantity} unit` : '1 ruangan'}
                                            </p>
                                        </div>

                                        <div className="min-w-0">
                                            <p className="text-[9px] text-neutral-400 sm:text-[11px]">Kondisi</p>
                                            <StatusBadge
                                                status={asset.condition}
                                                className="mt-1"
                                                iconOnlyOnMobile
                                            />
                                        </div>
                                    </div>

                                    <div className="flex items-end gap-3">
                                        <div className="min-w-0">
                                            <p className="text-[9px] text-neutral-400 sm:text-[11px]">Lokasi</p>
                                            <p className="mt-1 truncate text-xs font-medium text-neutral-700">
                                                {getLocationName(asset)}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </button>
                        ))}
                    </div>
                ) : (
                    <div className="rounded-2xl border border-dashed border-neutral-300 bg-white px-5 py-16 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-400">
                            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.5">
                                <circle cx="11" cy="11" r="7" />
                                <path d="m16 16 4 4" />
                            </svg>
                        </div>
                        <h3 className="mt-4 text-sm font-semibold text-neutral-800">
                            Aset tidak ditemukan
                        </h3>
                        <p className="mt-1 text-xs text-neutral-500">
                            Coba ubah kata kunci atau filter pencarian.
                        </p>
                        <button
                            type="button"
                            onClick={() => {
                                setSearch('');
                                setCategoryFilter('Semua');
                                setStatusFilter('Semua');
                                setPage(1);
                            }}
                            className="mt-4 text-xs font-semibold text-neutral-800 underline underline-offset-4"
                        >
                            Reset pencarian
                        </button>
                    </div>
                )}

                <Pagination
                    page={currentPage}
                    totalPages={totalPages}
                    onChange={setPage}
                />
            </div>

            {/* Asset Detail Modal */}
            {selectedAsset && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6"
                    onClick={closeDetail}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="asset-detail-title"
                        onClick={(event) => event.stopPropagation()}
                        className="mobile-standard-detail-dialog relative flex max-h-[94vh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
                    >
                        {/* Modal Header */}
                        <div className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-5 py-4 sm:px-7">
                            <div>
                                <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
                                    Katalog Aset / Detail
                                </p>
                                <h2 id="asset-detail-title" className="mt-1 text-lg font-bold text-neutral-900">
                                    Detail Aset
                                </h2>
                            </div>

                            <button
                                type="button"
                                onClick={closeDetail}
                                aria-label="Tutup detail"
                                className="flex h-9 w-9 items-center justify-center rounded-xl border border-neutral-200 text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
                            >
                                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                                    <path d="m18 6-12 12M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Modal Content */}
                        <div className="overflow-y-auto">
                            <div className="grid grid-cols-1 lg:grid-cols-2">
                                {/* Images */}
                                <div className="space-y-3 bg-neutral-50 p-5 sm:p-7">
                                    <ModalImageGallery
                                        key={`${selectedAsset.id}-asset`}
                                        images={selectedAsset.images}
                                        label="Dokumentasi aset"
                                        altText={selectedAsset.name}
                                    />
                                    {selectedAsset.location?.images.length ? (
                                        <ModalImageGallery
                                            key={`${selectedAsset.id}-location`}
                                            images={selectedAsset.location.images}
                                            label="Foto lokasi"
                                            altText={`Lokasi ${selectedAsset.location.name}`}
                                        />
                                    ) : null}

                                    <div className="rounded-xl border border-neutral-200 bg-white p-4">
                                        <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-400">
                                            Deskripsi Aset
                                        </p>
                                        <p className="mt-2 text-sm leading-6 text-neutral-600">
                                            {selectedAsset.description || 'Tidak ada deskripsi aset.'}
                                        </p>
                                    </div>

                                    <AssetQrCode code={selectedAsset.code} />
                                </div>

                                {/* Information */}
                                <div className="space-y-6 p-5 sm:p-7">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <AssetClassificationBadge
                                                value={selectedAsset.category}
                                            />
                                            <StatusBadge status={selectedAsset.status} />
                                        </div>

                                        <h3 className="mt-3 text-xl font-bold leading-snug text-neutral-900">
                                            {selectedAsset.name}
                                        </h3>
                                        <p className="mt-1 text-xs text-neutral-400">
                                            {selectedAsset.code}
                                        </p>
                                    </div>

                                    {/* Quick Summary */}
                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="rounded-xl border border-neutral-200 p-3">
                                            <p className="text-[11px] text-neutral-400">Jumlah</p>
                                            <p className="mt-1 text-lg font-bold text-neutral-900">
                                                {selectedAsset.category === 'Barang'
                                                    ? `${selectedAsset.quantity} unit`
                                                    : '1 ruangan'}
                                            </p>
                                        </div>
                                        <div className="rounded-xl border border-neutral-200 p-3">
                                            <p className="text-[11px] text-neutral-400">Kondisi</p>
                                            <StatusBadge
                                                status={selectedAsset.condition}
                                                className="mt-1"
                                            />
                                        </div>
                                    </div>

                                    {selectedAsset.status === 'Maintenance' && (
                                        <MaintenanceDetails
                                            complaint={
                                                maintenanceComplaint ??
                                                undefined
                                            }
                                            isLoading={maintenanceLoading}
                                            error={
                                                maintenanceError || undefined
                                            }
                                            onRetry={() =>
                                                setMaintenanceReloadKey(
                                                    (current) => current + 1,
                                                )
                                            }
                                        />
                                    )}

                                    {[
                                        'Diproses Peminjam',
                                        'Dipinjam',
                                        'Diproses Pengembalian',
                                    ].includes(selectedAsset.status) && (
                                        <AssetBorrowingDetails
                                            progress={
                                                selectedAsset.borrowingProgress
                                            }
                                            assetStatus={selectedAsset.status}
                                        />
                                    )}

                                    {/* General Information */}
                                    <section>
                                        <h4 className="mb-3 border-b border-neutral-200 pb-2 text-xs font-bold uppercase tracking-wider text-neutral-800">
                                            Informasi Umum
                                        </h4>

                                        <div className="space-y-3">
                                            <DetailRow label="Kode Aset" value={selectedAsset.code} />
                                            <DetailRow label="Nama Aset" value={selectedAsset.name} />
                                            <DetailRow
                                                label="Kategori"
                                                value={
                                                    <AssetClassificationBadge
                                                        value={selectedAsset.category}
                                                    />
                                                }
                                            />
                                            <DetailRow label="Jenis Aset" value={getAssetTypeName(selectedAsset)} />
                                            <DetailRow
                                                label="Status"
                                                value={<StatusBadge status={selectedAsset.status} />}
                                            />
                                            <DetailRow
                                                label="Kondisi"
                                                value={
                                                    <StatusBadge
                                                        status={selectedAsset.condition}
                                                    />
                                                }
                                            />
                                            <DetailRow
                                                label={selectedAsset.category === 'Barang' ? 'Jumlah Barang' : 'Jumlah Ruangan'}
                                                value={selectedAsset.category === 'Barang' ? `${selectedAsset.quantity} unit` : '1 ruangan'}
                                            />
                                            <DetailRow
                                                label="Tanggal pencatatan"
                                                value={formatDate(selectedAsset.createdAt)}
                                            />
                                        </div>
                                    </section>

                                    <section>
                                        <h4 className="mb-3 border-b border-neutral-200 pb-2 text-xs font-bold uppercase tracking-wider text-neutral-800">
                                            Data {selectedAsset.category}
                                        </h4>

                                        {selectedAsset.source ? (
                                            <div className="space-y-3">
                                                <DetailRow
                                                    label="Kode sumber"
                                                    value={selectedAsset.source.code || '-'}
                                                />
                                                <DetailRow
                                                    label="Nama"
                                                    value={selectedAsset.source.name || '-'}
                                                />
                                                <DetailRow
                                                    label="ID lokasi sumber"
                                                    value={selectedAsset.source.locationId || '-'}
                                                />
                                                <DetailRow
                                                    label={
                                                        selectedAsset.source.kind === 'Barang'
                                                            ? 'Kategori barang'
                                                            : 'Jenis ruangan'
                                                    }
                                                    value={
                                                        <AssetClassificationBadge
                                                            value={
                                                                selectedAsset.source.type ||
                                                                'Lainnya'
                                                            }
                                                        />
                                                    }
                                                />
                                                {selectedAsset.source.kind === 'Barang' ? (
                                                    <>
                                                        <DetailRow
                                                            label="Merek"
                                                            value={selectedAsset.source.brand || '-'}
                                                        />
                                                        <DetailRow
                                                            label="Model"
                                                            value={selectedAsset.source.model || '-'}
                                                        />
                                                        <DetailRow
                                                            label="Satuan"
                                                            value={selectedAsset.source.unit || '-'}
                                                        />
                                                        <DetailRow
                                                            label="Status barang"
                                                            value={selectedAsset.source.status || '-'}
                                                        />
                                                        <DetailRow
                                                            label="Spesifikasi"
                                                            value={selectedAsset.source.specification || '-'}
                                                        />
                                                    </>
                                                ) : (
                                                    <>
                                                        <DetailRow
                                                            label="Nomor ruangan"
                                                            value={selectedAsset.source.roomNumber || '-'}
                                                        />
                                                        <DetailRow
                                                            label="Lantai"
                                                            value={selectedAsset.source.floor || '-'}
                                                        />
                                                        <DetailRow
                                                            label="Kapasitas"
                                                            value={`${selectedAsset.source.capacity} orang`}
                                                        />
                                                        <DetailRow
                                                            label="Luas"
                                                            value={`${selectedAsset.source.area} m²`}
                                                        />
                                                        <DetailRow
                                                            label="Fasilitas"
                                                            value={selectedAsset.source.facilities.join(', ') || '-'}
                                                        />
                                                    </>
                                                )}
                                                <DetailRow
                                                    label="Penanggung jawab"
                                                    value={selectedAsset.source.responsiblePerson || '-'}
                                                />
                                                <DetailRow
                                                    label="Tanggal data sumber"
                                                    value={formatDate(selectedAsset.source.createdAt)}
                                                />
                                                <DetailRow
                                                    label="Diperbarui"
                                                    value={formatDate(selectedAsset.source.updatedAt)}
                                                />
                                                <DetailRow
                                                    label={`Deskripsi ${selectedAsset.category.toLowerCase()}`}
                                                    value={selectedAsset.source.description || '-'}
                                                />
                                            </div>
                                        ) : (
                                            <p className="text-xs leading-5 text-neutral-500">
                                                Data sumber {selectedAsset.category.toLowerCase()} tidak ditemukan.
                                            </p>
                                        )}
                                    </section>

                                    {/* Location */}
                                    <section>
                                        <h4 className="mb-3 border-b border-neutral-200 pb-2 text-xs font-bold uppercase tracking-wider text-neutral-800">
                                            Informasi Lokasi
                                        </h4>

                                        <div className="space-y-3">
                                            {selectedAsset.location ? (
                                                <>
                                                    <DetailRow
                                                        label="Kode lokasi"
                                                        value={selectedAsset.location.code || '-'}
                                                    />
                                                    <DetailRow
                                                        label="Nama lokasi"
                                                        value={selectedAsset.location.name || '-'}
                                                    />
                                                    <DetailRow
                                                        label="Jenis lokasi"
                                                        value={
                                                            <AssetClassificationBadge
                                                                value={
                                                                    selectedAsset.location.type ||
                                                                    'Lainnya'
                                                                }
                                                            />
                                                        }
                                                    />
                                                    <DetailRow
                                                        label="Alamat"
                                                        value={selectedAsset.location.address || '-'}
                                                    />
                                                    <DetailRow
                                                        label="Area"
                                                        value={selectedAsset.location.area || '-'}
                                                    />
                                                    <DetailRow
                                                        label="Penanggung jawab"
                                                        value={selectedAsset.location.responsible || '-'}
                                                    />
                                                    <DetailRow
                                                        label="Nomor telepon"
                                                        value={selectedAsset.location.phone || '-'}
                                                    />
                                                    <DetailRow
                                                        label="Deskripsi lokasi"
                                                        value={selectedAsset.location.description || '-'}
                                                    />
                                                    <DetailRow
                                                        label="Dibuat / diperbarui"
                                                        value={`${formatDate(selectedAsset.location.createdAt)} / ${formatDate(selectedAsset.location.updatedAt)}`}
                                                    />
                                                </>
                                            ) : (
                                                <p className="text-xs leading-5 text-neutral-500">
                                                    Data lokasi aset tidak ditemukan.
                                                </p>
                                            )}
                                        </div>
                                    </section>

                                    {/* Acquisition */}
                                    <section>
                                        <h4 className="mb-3 border-b border-neutral-200 pb-2 text-xs font-bold uppercase tracking-wider text-neutral-800">
                                            Informasi Pengadaan
                                        </h4>

                                        <div className="space-y-3">
                                            <DetailRow
                                                label="Tanggal Perolehan"
                                                value={formatDate(selectedAsset.acquisitionDate)}
                                            />
                                            <DetailRow
                                                label="Nilai Perolehan"
                                                value={formatCurrency(selectedAsset.price)}
                                            />
                                            <DetailRow
                                                label="Sumber Dana"
                                                value={selectedAsset.fundingSource}
                                            />
                                        </div>
                                    </section>

                                    <div className="rounded-xl bg-neutral-50 p-4">
                                        <p className="text-[11px] font-medium text-neutral-400">
                                            Informasi
                                        </p>
                                        <p className="mt-1 text-xs leading-5 text-neutral-500">
                                            Detail ini menampilkan informasi aset yang tersedia pada katalog.
                                            Riwayat peminjaman, pengembalian, dan pemeliharaan dapat dilihat
                                            melalui menu masing-masing.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="flex shrink-0 flex-col gap-3 border-t border-neutral-200 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                            <p className="hidden text-xs text-neutral-400 sm:block">
                                FAMS · Faculty Asset Management System
                            </p>
                            <div className="flex flex-col gap-2 sm:ml-auto sm:flex-row">
                                {!isAdmin &&
                                    selectedAsset.status === 'Tersedia' && (
                                        <a
                                            href={`/dashboard/peminjaman?assetId=${encodeURIComponent(selectedAsset.id)}`}
                                            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-primary-600 bg-primary-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-primary-700"
                                        >
                                            <Icon name="clipboard-list" size={16} />
                                            Ajukan Peminjaman
                                        </a>
                                    )}
                                <button
                                    type="button"
                                    onClick={closeDetail}
                                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-5 py-2.5 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-100"
                                >
                                    <Icon name="x" size={15} />
                                    Tutup Detail
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

        </DashboardLayout>
    );
}

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
    return (
        <div className="flex items-start justify-between gap-4 text-xs">
            <span className="shrink-0 text-neutral-400">{label}</span>
            <span className="max-w-[65%] text-right font-medium leading-5 text-neutral-800">
                {value}
            </span>
        </div>
    );
}
