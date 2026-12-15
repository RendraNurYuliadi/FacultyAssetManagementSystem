import {
    useEffect,
    useMemo,
    useState,
    type ReactNode,
    type ChangeEvent,
    type FormEvent,
} from 'react';
import { createPortal } from 'react-dom';
import DashboardLayout from '@/components/layouts/DashboardLayout';
import FallbackImage from '@/components/FallbackImage';
import Icon, { type IconName } from '@/components/Icon';
import AssetManagementBanner from '@/components/dashboard/AssetManagementBanner';
import AssetClassificationBadge from '@/components/dashboard/AssetClassificationBadge';
import DashboardMetricGrid from '@/components/dashboard/DashboardMetricGrid';
import AccountScopeSelect from '@/components/dashboard/AccountScopeSelect';
import ImageUrlInputList from '@/components/dashboard/ImageUrlInputList';
import CrudActionButton from '@/components/dashboard/CrudActionButton';
import BorrowingQrCode from '@/components/dashboard/BorrowingQrCode';
import StatusBadge from '@/components/dashboard/StatusBadge';
import StatusFilterSelect from '@/components/dashboard/StatusFilterSelect';
import ResponsiveIconSelect from '@/components/dashboard/ResponsiveIconSelect';
import Pagination from '@/components/Pagination';
import {
    managementErrorMessage,
    managementRequest,
} from '@/lib/management-client';
import {
    getAdaptiveAssetCardClass,
    getAdaptiveAssetGridClass,
} from '@/lib/asset-grid';
import { usePage } from '@/lib/next-compat';

type BorrowingApprovalStatus =
    | 'Menunggu Persetujuan'
    | 'Disetujui'
    | 'Tidak Disetujui'
    | 'Dibatalkan';

type AssetType = 'Barang' | 'Ruangan';
type AssetTypeFilter = 'Semua' | AssetType;
type BorrowingAssetType = AssetType | 'Campuran';

type Borrowing = {
    id: string;
    code: string;
    borrower: string;
    identity: string;
    borrowerType: string;
    phone: string;
    email: string;
    faculty: string;
    studyProgram: string;
    position: string;
    address: string;
    organization: string;
    borrowingCategory: string;
    asset: string;
    assets?: BorrowingAsset[];
    assetType: BorrowingAssetType;
    quantity: number;
    purpose: string;
    usageLocation: string;
    participantCount: string;
    borrowDate: string;
    returnDate: string;
    endDate: string;
    startTime: string;
    endTime: string;
    approvalStatus: BorrowingApprovalStatus;
    submittedAt: string;
    reviewedAt: string;
    notes: string;
    activityName: string;
    activityPosition: string;
    responsiblePerson: string;
    responsiblePhone: string;
    documents: Record<string, string>;
    imageUrls: Record<string, string[]>;
    isCurrentUser?: boolean;
};

type BorrowingAsset = {
    id: string;
    code: string;
    name: string;
    type: AssetType;
    image: string;
    location: string;
    condition: string;
    availableQuantity: number;
    summary: string;
    quantity: number;
    images?: string[];
    acquisitionDate?: string;
    price?: number;
    fundingSource?: string;
    source?: {
        category?: AssetType;
        kind?: string;
        brand?: string;
        model?: string;
        specification?: string;
        unit?: string;
        floor?: string;
        roomNumber?: string;
        capacity?: number;
        area?: number;
        responsiblePerson?: string;
        facilities?: string[];
        status?: string;
        description?: string;
        images?: string[];
        createdAt?: string;
        updatedAt?: string;
    } | null;
    locationDetails?: {
        id?: string;
        code?: string;
        name?: string;
        type?: string;
        address?: string;
        area?: string;
        responsible?: string;
        phone?: string;
        description?: string;
        images?: string[];
        createdAt?: string;
        updatedAt?: string;
    } | null;
};

type BorrowingAvailability = {
    id: string;
    code?: string;
    name?: string;
    type?: AssetType;
    requestedQuantity: number;
    status: string;
    totalQuantity: number;
    reservedQuantity: number;
    availableQuantity: number;
    canBorrow: boolean;
};

type AvailabilityCheck =
    | { state: 'idle' | 'loading' }
    | { state: 'ready'; items: BorrowingAvailability[] }
    | { state: 'error'; message: string };

type BorrowerProfile = {
    name: string;
    email: string;
    phone: string;
    borrowerType: string;
    identity: string;
    faculty: string;
    studyProgram: string;
    position: string;
    organizationName: string;
    borrowingContext: string;
    address: string;
    avatar: string;
};

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_SUPPORTING_DOCUMENTS = 10;

const assetTypeStyles: Record<BorrowingAssetType, string> = {
    Barang: 'bg-sky-50 text-sky-800 border-sky-200',
    Ruangan: 'bg-violet-50 text-violet-800 border-violet-200',
    Campuran: 'bg-indigo-50 text-indigo-800 border-indigo-200',
};

const assetTypeFilters: {
    value: AssetTypeFilter;
    description: string;
    icon: IconName;
}[] = [
    {
        value: 'Semua',
        description: 'Barang dan ruangan',
        icon: 'layers',
    },
    {
        value: 'Barang',
        description: 'Peralatan dan inventaris',
        icon: 'package',
    },
    {
        value: 'Ruangan',
        description: 'Ruangan dan fasilitas',
        icon: 'building-2',
    },
];

const formatDate = (date: string) =>
    date
        ? new Date(`${date}T00:00:00`).toLocaleDateString('id-ID', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
          })
        : '-';

const getBorrowingQuantityLabel = (assets?: BorrowingAsset[]) => {
    if (!assets?.length) return '';

    const itemQuantity = assets
          .filter((asset) => asset.type === 'Barang')
          .reduce((total, asset) => total + asset.quantity, 0);
    const roomQuantity = assets
          .filter((asset) => asset.type === 'Ruangan')
          .reduce((total, asset) => total + asset.quantity, 0);

    return [
          itemQuantity > 0 ? `${itemQuantity} unit` : '',
          roomQuantity > 0 ? `${roomQuantity} ruangan` : '',
    ]
          .filter(Boolean)
          .join(' · ');
};

const formatFileSize = (bytes: number) => {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const inputClass =
    'w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-gray-400 focus:ring-2 focus:ring-gray-100';
const profileInputClass =
    `${inputClass} cursor-not-allowed bg-gray-50 text-gray-600 disabled:opacity-100`;

const emptyForm = {
    // Step 1: Identitas
    photo: null as File | null,
    borrower: '',
    borrowerType: 'Pihak Eksternal',
    identity: '',
    faculty: '',
    studyProgram: '',
    position: '',
    phone: '',
    email: '',
    address: '',

    // Step 2: Organisasi dan kegiatan
    borrowingCategory: 'Individu',
    organization: '',
    activityName: '',
    activityPosition: '',
    responsiblePerson: '',
    responsiblePhone: '',

    // Step 3: Aset
    assetType: 'Barang' as AssetType,
    asset: '',
    selectedAssets: [] as BorrowingAsset[],
    quantity: 1,
    purpose: '',
    usageLocation: '',
    participantCount: '',

    // Step 4: Jadwal
    borrowDate: '',
    startTime: '',
    endDate: '',
    endTime: '',
    returnDate: '',

    // Step 5: Dokumen
    supportingDocuments: [] as File[],
    imageUrls: {
        photo: [] as string[],
        supportingDocuments: [] as string[],
    },

    // Step 6: Konfirmasi
    agreement: false,
};

type BorrowingForm = typeof emptyForm;

const steps = [
    {
        title: 'Pilih Aset',
        description:
            'Pilih aset dan jumlah yang dibutuhkan. Ketersediaan akan diperiksa lagi sesuai jadwal.',
        icon: 'package' as IconName,
    },
    {
        title: 'Identitas Peminjam',
        description:
            'Isi identitas dan kontak orang yang bertanggung jawab atas peminjaman.',
        icon: 'user' as IconName,
    },
    {
        title: 'Organisasi & Kegiatan',
        description:
            'Jelaskan kegiatan serta penanggung jawabnya agar pengelola memahami kebutuhan peminjaman.',
        icon: 'users' as IconName,
    },
    {
        title: 'Jadwal Peminjaman',
        description:
            'Tentukan tanggal dan jam mulai hingga selesai menggunakan aset.',
        icon: 'calendar-days' as IconName,
    },
    {
        title: 'Dokumen Pendukung',
        description:
            'Unggah dokumen pendukung jika tersedia. Semua dokumen bersifat opsional.',
        icon: 'file-text' as IconName,
    },
    {
        title: 'Konfirmasi Pengajuan',
        description:
            'Periksa ringkasan dan ketersediaan aset, lalu kirim untuk ditinjau pengelola.',
        icon: 'clipboard-check' as IconName,
    },
];

const stepContentOrder = [2, 0, 1, 3, 4, 5] as const;

function ApprovalStatusBadge({
    status,
    iconOnlyOnMobile = false,
}: {
    status: BorrowingApprovalStatus;
    iconOnlyOnMobile?: boolean;
}) {
    return (
        <StatusBadge
            status={status}
            className="rounded-full px-3 py-1"
            iconOnlyOnMobile={iconOnlyOnMobile}
        />
    );
}

function AssetTypeBadge({ type }: { type: BorrowingAssetType }) {
    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${assetTypeStyles[type]}`}
        >
            <Icon
                name={
                    type === 'Barang'
                        ? 'package'
                        : type === 'Ruangan'
                          ? 'building-2'
                          : 'layers'
                }
                size={13}
            />
            {type}
        </span>
    );
}

function Field({
    label,
    children,
    required = false,
}: {
    label: string;
    children: ReactNode;
    required?: boolean;
}) {
    return (
        <label className="block space-y-1.5">
            <span className="text-sm font-medium text-gray-700">
                {label}
                {required && <span className="ml-1 text-neutral-500">*</span>}
            </span>
            {children}
        </label>
    );
}

function DetailItem({ label, value }: { label: string; value: string }) {
    return (
        <div className="min-w-0 space-y-1">
            <p className="text-xs text-gray-400">{label}</p>
            <p className="break-words text-sm font-medium text-gray-700">
                {value || '-'}
            </p>
        </div>
    );
}

function DetailDisclosure({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) {
    return (
        <details className="group rounded-xl border border-gray-200 bg-white">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-gray-800 transition hover:bg-gray-50 [&::-webkit-details-marker]:hidden">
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
                    size={16}
                    className="shrink-0 text-gray-500 transition-transform group-open:rotate-180"
                />
            </summary>
            <div className="space-y-4 border-t border-gray-100 px-4 py-4">
                {children}
            </div>
        </details>
    );
}

function FileThumbnail({
    file,
    imageUrl,
    fallback = 'profile',
    className = '',
}: {
    file: File | null;
    imageUrl?: string;
    fallback?: 'asset' | 'profile' | 'content';
    className?: string;
}) {
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    useEffect(() => {
        if (!file?.type.startsWith('image/')) {
            setPreviewUrl(null);
            return;
        }

        const url = URL.createObjectURL(file);
        setPreviewUrl(url);

        return () => URL.revokeObjectURL(url);
    }, [file]);

    const imageSource = previewUrl ?? imageUrl;

    return (
        <div
            className={`flex shrink-0 items-center justify-center overflow-hidden bg-gray-100 text-gray-400 ${className}`}
        >
            {imageSource ? (
                <FallbackImage
                    src={imageSource}
                    fallback={fallback}
                    alt={file?.name ?? 'Pratinjau foto'}
                    className="h-full w-full object-cover"
                />
            ) : file ? (
                <Icon name="file-check" size={20} />
            ) : (
                <FallbackImage
                    src={null}
                    fallback="profile"
                    alt="Foto profil default FAMS"
                    className="h-full w-full object-cover"
                />
            )}
        </div>
    );
}

function SectionHeading({
    title,
    description,
}: {
    title: string;
    description: string;
}) {
    return (
        <div className="mb-5">
            <h3 className="text-base font-semibold text-gray-900">{title}</h3>
            <p className="mt-1 text-sm text-gray-400">{description}</p>
        </div>
    );
}

/**
 * File upload:
 * - Hanya menerima PDF, JPG, JPEG, PNG.
 * - Maksimal 10 MB per file.
 * - Jika terlalu besar, file langsung ditolak.
 * - Peringatan muncul langsung di bawah area upload.
 */
function SupportingDocumentsUpload({
    files,
    onChange,
}: {
    files: File[];
    onChange: (files: File[]) => void;
}) {
    const [error, setError] = useState('');

    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        const selectedFiles = Array.from(event.target.files ?? []);
        event.target.value = '';
        if (selectedFiles.length === 0) return;

        setError('');
        if (files.length + selectedFiles.length > MAX_SUPPORTING_DOCUMENTS) {
            setError(
                `Maksimal ${MAX_SUPPORTING_DOCUMENTS} file dokumen pendukung.`,
            );
            return;
        }

        const allowedTypes = [
            'application/pdf',
            'image/jpeg',
            'image/png',
        ];

        const allowedExtensions = /\.(pdf|jpg|jpeg|png)$/i;
        const invalidType = selectedFiles.find(
            (file) =>
                !allowedTypes.includes(file.type) &&
                !allowedExtensions.test(file.name),
        );
        if (invalidType) {
            setError(
                `${invalidType.name}: format file tidak didukung. Gunakan PDF, JPG, atau PNG.`,
            );
            return;
        }

        const oversizedFile = selectedFiles.find(
            (file) => file.size > MAX_FILE_SIZE,
        );
        if (oversizedFile) {
            setError(
                `${oversizedFile.name}: ukuran file maksimal 10 MB.`,
            );
            return;
        }

        onChange([...files, ...selectedFiles]);
    };

    const handleRemove = (indexToRemove: number) => {
        setError('');
        onChange(
            files.filter((_, index) => index !== indexToRemove),
        );
    };

    return (
        <div className="space-y-3">
            <div>
                <p className="text-sm font-medium text-gray-700">
                    Dokumen Pendukung (Opsional)
                </p>
                <p className="mt-1 text-xs text-gray-500">
                    Pilih hingga {MAX_SUPPORTING_DOCUMENTS} file sekaligus.
                    PDF, JPG, atau PNG; maksimal 10 MB per file.
                </p>
            </div>
            <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4 transition hover:border-gray-500 hover:bg-gray-100">
                <label className="flex cursor-pointer items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-gray-500 shadow-sm">
                        <Icon name="upload-cloud" size={19} />
                    </span>
                    <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-gray-700">
                            {files.length
                                ? `${files.length} file dipilih`
                                : 'Pilih file untuk diunggah'}
                        </span>
                        <span className="mt-1 block text-xs text-gray-400">
                            Klik untuk memilih beberapa file sekaligus
                        </span>
                    </span>
                    <input
                        type="file"
                        multiple
                        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                        className="hidden"
                        onChange={handleFileChange}
                    />
                </label>
                {files.length > 0 && (
                    <ul className="mt-3 space-y-2 border-t border-gray-200 pt-3">
                        {files.map((file, index) => (
                            <li
                                key={`${file.name}-${file.lastModified}-${index}`}
                                className="flex min-w-0 items-center justify-between gap-3 text-xs"
                            >
                                <span className="min-w-0 truncate text-gray-700">
                                    {file.name}{' '}
                                    <span className="text-gray-400">
                                        ({formatFileSize(file.size)})
                                    </span>
                                </span>
                                <button
                                    type="button"
                                    onClick={() => handleRemove(index)}
                                    aria-label={`Hapus ${file.name}`}
                                    className="shrink-0 rounded-lg p-1 text-gray-500 hover:bg-gray-200 hover:text-gray-900"
                                >
                                    <Icon name="trash-2" size={14} />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
            {error && (
                <p
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-neutral-300 bg-neutral-100 p-3 text-xs leading-5 text-neutral-700"
                >
                    <Icon
                        name="alert-circle"
                        size={16}
                        className="mt-0.5 shrink-0"
                    />
                    <span>{error}</span>
                </p>
            )}
        </div>
    );
}

export default function PeminjamanIndex() {
    const { auth } = usePage<{
        auth: { user: { role: string } | null };
    }>().props;
    const isAdmin = auth.user?.role?.trim().toLowerCase() === 'admin';
    const canViewAllAccounts =
        auth.user?.role === 'admin' || auth.user?.role === 'pengelola';
    const [borrowings, setBorrowings] = useState<Borrowing[]>([]);
    const [borrowableAssetRecords, setBorrowableAssetRecords] = useState<
        Omit<BorrowingAsset, 'quantity'>[]
    >([]);
    const [profile, setProfile] = useState<BorrowerProfile | null>(null);
    const [dataLoading, setDataLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);
    const [submitting, setSubmitting] = useState(false);
    const [cancellingId, setCancellingId] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('Semua Status');
    const [typeFilter, setTypeFilter] = useState('Semua Tipe Aset');
    const [dataScope, setDataScope] = useState<'mine' | 'all'>('mine');
    const [currentPage, setCurrentPage] = useState(1);
    const [viewMode, setViewMode] = useState<'table' | 'card'>('card');

    const [modalOpen, setModalOpen] = useState(false);
    const [closeConfirmationOpen, setCloseConfirmationOpen] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);
    const [completedSteps, setCompletedSteps] = useState<number[]>([]);
    const [detailItem, setDetailItem] = useState<Borrowing | null>(null);
    const [form, setForm] = useState<BorrowingForm>({ ...emptyForm });
    const [formError, setFormError] = useState('');
    const [assetSearch, setAssetSearch] = useState('');
    const [assetTypeFilter, setAssetTypeFilter] =
        useState<AssetTypeFilter>('Semua');
    const [availabilityCheck, setAvailabilityCheck] =
        useState<AvailabilityCheck>({ state: 'idle' });
    const [availabilityRefreshKey, setAvailabilityRefreshKey] = useState(0);

    const perPage = 5;

    useEffect(() => {
        let active = true;

        managementRequest<{
            profile: BorrowerProfile;
            borrowings: Borrowing[];
            borrowableAssets: Omit<BorrowingAsset, 'quantity'>[];
        }>(`/api/borrowings${dataScope === 'all' ? '?scope=all' : ''}`)
            .then((response) => {
                if (
                    !Array.isArray(response.borrowings) ||
                    !Array.isArray(response.borrowableAssets)
                ) {
                    throw new Error('Data peminjaman tidak valid.');
                }
                if (active) {
                    setProfile(response.profile);
                    setBorrowings(response.borrowings);
                    setBorrowableAssetRecords(response.borrowableAssets);
                    setLoadError('');

                    const params = new URLSearchParams(
                        window.location.search,
                    );
                    const assetId = params.get('assetId');
                    const selectedAsset = response.borrowableAssets.find(
                        (asset) => asset.id === assetId,
                    );
                    const openRequest = params.get('openForm') === '1';

                    if (selectedAsset || openRequest) {
                        setForm({
                            ...emptyForm,
                            borrower: response.profile.name ?? '',
                            borrowerType:
                                response.profile.borrowerType ??
                                'Pihak Eksternal',
                            identity: response.profile.identity ?? '',
                            faculty: response.profile.faculty ?? '',
                            studyProgram: response.profile.studyProgram ?? '',
                            position: response.profile.position ?? '',
                            phone: response.profile.phone ?? '',
                            email: response.profile.email ?? '',
                            address: response.profile.address ?? '',
                            borrowingCategory:
                                response.profile.borrowingContext ===
                                'organisasi'
                                    ? 'Organisasi'
                                    : 'Individu',
                            organization:
                                response.profile.organizationName ?? '',
                            responsiblePerson: response.profile.name ?? '',
                            responsiblePhone: response.profile.phone ?? '',
                            ...(selectedAsset
                                ? {
                                      assetType: selectedAsset.type,
                                      selectedAssets: [
                                          {
                                              ...selectedAsset,
                                              quantity: 1,
                                          },
                                      ],
                                      asset: selectedAsset.name,
                                      quantity: 1,
                                  }
                                : {}),
                        });
                        setCurrentStep(0);
                        setCompletedSteps([]);
                        setFormError('');
                        setCloseConfirmationOpen(false);
                        setModalOpen(true);
                        if (openRequest) {
                            params.delete('openForm');
                            const query = params.toString();
                            window.history.replaceState(
                                window.history.state,
                                '',
                                `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`,
                            );
                        }
                    }
                }
            })
            .catch((error: unknown) => {
                if (active) setLoadError(managementErrorMessage(error));
            })
            .finally(() => {
                if (active) setDataLoading(false);
            });

        return () => {
            active = false;
        };
    }, [reloadKey, dataScope]);

    useEffect(() => {
        if (
            !modalOpen ||
            currentStep !== 5 ||
            !form.borrowDate ||
            !form.endDate ||
            form.selectedAssets.length === 0
        ) {
            setAvailabilityCheck({ state: 'idle' });
            return;
        }

        let active = true;
        const params = new URLSearchParams({
            start: form.borrowDate,
            startTime: form.startTime,
            end: form.endDate,
            endTime: form.endTime,
            assets: JSON.stringify(
                form.selectedAssets.map(({ id, quantity }) => ({
                    id,
                    quantity,
                })),
            ),
        });
        setAvailabilityCheck({ state: 'loading' });
        managementRequest<{ availability: BorrowingAvailability[] }>(
            `/api/borrowings/availability?${params.toString()}`,
        )
            .then((response) => {
                if (!Array.isArray(response.availability)) {
                    throw new Error('Data ketersediaan aset tidak valid.');
                }
                if (
                    form.selectedAssets.some(
                        ({ id }) =>
                            !response.availability.some(
                                (asset) => asset.id === id,
                            ),
                    )
                ) {
                    throw new Error(
                        'Data ketersediaan belum mencakup semua aset yang dipilih.',
                    );
                }
                if (active) {
                    setAvailabilityCheck({
                        state: 'ready',
                        items: response.availability,
                    });
                }
            })
            .catch((error: unknown) => {
                if (active) {
                    setAvailabilityCheck({
                        state: 'error',
                        message: managementErrorMessage(error),
                    });
                }
            });

        return () => {
            active = false;
        };
    }, [
        availabilityRefreshKey,
        currentStep,
        form.borrowDate,
        form.endDate,
        form.endTime,
        form.selectedAssets,
        form.startTime,
        modalOpen,
    ]);

    const filteredItems = useMemo(() => {
        return borrowings.filter((item) => {
            const keyword = search.toLowerCase().trim();

            const matchesSearch =
                item.code.toLowerCase().includes(keyword) ||
                item.borrower.toLowerCase().includes(keyword) ||
                item.asset.toLowerCase().includes(keyword) ||
                item.identity.toLowerCase().includes(keyword);

            const matchesStatus =
                statusFilter === 'Semua Status' ||
                item.approvalStatus === statusFilter;

            const matchesType =
                typeFilter === 'Semua Tipe Aset' ||
                item.assetType === typeFilter ||
                item.assets?.some((asset) => asset.type === typeFilter);

            return matchesSearch && matchesStatus && matchesType;
        });
    }, [borrowings, search, statusFilter, typeFilter]);

    const totalPages = Math.max(1, Math.ceil(filteredItems.length / perPage));
    const safeCurrentPage = Math.min(currentPage, totalPages);

    const paginatedItems = filteredItems.slice(
        (safeCurrentPage - 1) * perPage,
        safeCurrentPage * perPage,
    );

    const borrowableAssets = useMemo(
        () =>
            assetTypeFilter === 'Semua'
                ? borrowableAssetRecords
                : borrowableAssetRecords.filter(
                      (asset) => asset.type === assetTypeFilter,
                  ),
        [borrowableAssetRecords, assetTypeFilter],
    );
    const filteredBorrowableAssets = useMemo(() => {
        const query = assetSearch.trim().toLocaleLowerCase('id-ID');
        if (!query) return borrowableAssets;

        return borrowableAssets.filter((asset) =>
            [
                asset.name,
                asset.code,
                asset.location,
                asset.summary,
                asset.condition,
            ].some((value) =>
                value.toLocaleLowerCase('id-ID').includes(query),
            ),
        );
    }, [assetSearch, borrowableAssets]);
    const selectedAssetTypes = Array.from(
        new Set(form.selectedAssets.map((asset) => asset.type)),
    );
    const hasSelectedItems = selectedAssetTypes.includes('Barang');
    const hasSelectedRooms = selectedAssetTypes.includes('Ruangan');
    const selectedBorrowingType: BorrowingAssetType =
        selectedAssetTypes.length > 1
            ? 'Campuran'
            : selectedAssetTypes[0] ?? form.assetType;
    const selectedItemQuantity = form.selectedAssets
        .filter((asset) => asset.type === 'Barang')
        .reduce((total, asset) => total + asset.quantity, 0);
    const selectedRoomQuantity = form.selectedAssets
        .filter((asset) => asset.type === 'Ruangan')
        .reduce((total, asset) => total + asset.quantity, 0);
    const hasAvailabilityConflict =
        availabilityCheck.state === 'ready' &&
        availabilityCheck.items.some((asset) => !asset.canBorrow);

    const stats = [
        {
            label: 'Total Peminjaman',
            value: borrowings.length,
            icon: 'clipboard-list' as IconName,
            description: 'Seluruh pengajuan',
        },
        {
            label: 'Menunggu Persetujuan',
            value: borrowings.filter(
                (item) =>
                    item.approvalStatus === 'Menunggu Persetujuan',
            )
                .length,
            icon: 'clock' as IconName,
            description: 'Perlu ditinjau',
        },
        {
            label: 'Disetujui',
            value: borrowings.filter((item) => item.approvalStatus === 'Disetujui')
                .length,
            icon: 'check-circle' as IconName,
            description: 'Disetujui pengelola',
        },
        {
            label: 'Tidak Disetujui',
            value: borrowings.filter(
                (item) => item.approvalStatus === 'Tidak Disetujui',
            ).length,
            icon: 'x-circle' as IconName,
            description: 'Ditolak pengelola',
        },
    ];

    const updateForm = <K extends keyof BorrowingForm>(
        key: K,
        value: BorrowingForm[K],
    ) => {
        setForm((previous) => {
            const next = {
                ...previous,
                [key]: value,
            };
            if (key === 'endDate' && typeof value === 'string') {
                next.returnDate = value;
            }
            return next;
        });
    };

    const updateImageUrls = (
        key: keyof BorrowingForm['imageUrls'],
        imageUrls: string[],
    ) => {
        setForm((previous) => ({
            ...previous,
            imageUrls: { ...previous.imageUrls, [key]: imageUrls },
        }));
    };

    const updateSelectedAssets = (selectedAssets: BorrowingAsset[]) => {
        setForm((previous) => ({
            ...previous,
            selectedAssets,
            asset: selectedAssets.map((asset) => asset.name).join(', '),
            quantity: selectedAssets.reduce(
                (total, asset) => total + asset.quantity,
                0,
            ),
        }));
    };

    const changeAssetFilter = (type: AssetTypeFilter) => {
        setAssetTypeFilter(type);
        setFormError('');
        setAssetSearch('');
    };

    const addBorrowableAsset = (
        asset: Omit<BorrowingAsset, 'quantity'>,
    ) => {
        if (form.selectedAssets.some((selected) => selected.id === asset.id)) {
            return;
        }

        updateSelectedAssets([
            ...form.selectedAssets,
            {
                ...asset,
                quantity: 1,
            },
        ]);
        setFormError('');
    };

    const removeBorrowableAsset = (assetId: string) => {
        updateSelectedAssets(
            form.selectedAssets.filter((asset) => asset.id !== assetId),
        );
    };

    const changeBorrowableAssetQuantity = (
        assetId: string,
        quantity: number,
    ) => {
        updateSelectedAssets(
            form.selectedAssets.map((asset) =>
                asset.id === assetId
                    ? {
                          ...asset,
                          quantity: Math.max(
                              1,
                              Math.min(quantity, asset.availableQuantity),
                          ),
                      }
                    : asset,
            ),
        );
    };

    const openCreateModal = () => {
        if (isAdmin) return;

        setForm({
            ...emptyForm,
            borrower: profile?.name ?? '',
            borrowerType: profile?.borrowerType ?? 'Pihak Eksternal',
            identity: profile?.identity ?? '',
            faculty: profile?.faculty ?? '',
            studyProgram: profile?.studyProgram ?? '',
            position: profile?.position ?? '',
            phone: profile?.phone ?? '',
            email: profile?.email ?? '',
            address: profile?.address ?? '',
            borrowingCategory:
                profile?.borrowingContext === 'organisasi'
                    ? 'Organisasi'
                    : 'Individu',
            organization: profile?.organizationName ?? '',
            responsiblePerson: profile?.name ?? '',
            responsiblePhone: profile?.phone ?? '',
        });
        setCurrentStep(0);
        setCompletedSteps([]);
        setAssetTypeFilter('Semua');
        setAssetSearch('');
        setFormError('');
        setCloseConfirmationOpen(false);
        setModalOpen(true);
    };

    const requestCloseModal = () => {
        setCloseConfirmationOpen(true);
    };

    const closeModal = () => {
        setModalOpen(false);
        setCloseConfirmationOpen(false);
        setCurrentStep(0);
        setCompletedSteps([]);
        setFormError('');
    };

    const validateStep = (step: number) => {
        let message = '';
        const validationStep = stepContentOrder[step];

        if (validationStep === 0) {
            const missingFields: string[] = [];
            if (
                !profile?.avatar &&
                !form.photo &&
                !form.imageUrls.photo.some((url) => url.trim())
            ) {
                missingFields.push('Foto Profil Peminjam');
            }
            if (!form.borrower.trim()) missingFields.push('Nama Lengkap');
            if (!form.identity.trim()) missingFields.push('NIM / NIP / NIK');
            if (!form.phone.trim()) missingFields.push('Nomor HP / WhatsApp');
            if (
                ['Mahasiswa', 'Dosen'].includes(form.borrowerType) &&
                !form.faculty.trim()
            ) {
                missingFields.push('Fakultas / Instansi');
            }
            if (!form.email.trim()) {
                missingFields.push('Email Aktif');
            } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
                missingFields.push('Email Aktif (format tidak valid)');
            }
            if (
                ['Mahasiswa', 'Dosen'].includes(form.borrowerType) &&
                !form.studyProgram.trim()
            ) {
                missingFields.push('Program Studi');
            }
            if (
                ['Staff', 'Dosen', 'Pihak Eksternal'].includes(
                    form.borrowerType,
                ) &&
                !form.position.trim()
            ) {
                missingFields.push('Jabatan');
            }
            if (missingFields.length) {
                message = `Sebelum melanjutkan, lengkapi: ${missingFields.join(', ')}. Data identitas dapat diperbarui melalui menu Profil Saya.`;
            }
        }

        if (validationStep === 1) {
            const missingFields: string[] = [];
            if (
                form.borrowingCategory !== 'Individu' &&
                !form.organization.trim()
            ) {
                missingFields.push('Nama Organisasi / Kepanitiaan');
            }
            if (!form.responsiblePerson.trim()) {
                missingFields.push('Nama Penanggung Jawab');
            }
            if (!form.responsiblePhone.trim()) {
                missingFields.push('Nomor HP Penanggung Jawab');
            }
            if (missingFields.length) {
                message = `Sebelum melanjutkan, lengkapi: ${missingFields.join(', ')}. Data penanggung jawab diambil dari Profil Saya.`;
            }
        }

        if (validationStep === 2) {
            const missingFields: string[] = [];
            if (form.selectedAssets.length === 0) {
                missingFields.push('pilih minimal satu aset');
            }
            if (!form.purpose.trim()) {
                missingFields.push('Tujuan Penggunaan');
            }
            if (form.quantity < 1) missingFields.push('Jumlah minimal 1');
            if (missingFields.length) {
                message = `Sebelum melanjutkan, lengkapi: ${missingFields.join(', ')}.`;
            }
        }

        if (validationStep === 3) {
            const missingFields: string[] = [];
            if (!form.borrowDate) missingFields.push('Tanggal Mulai');
            if (!form.startTime) missingFields.push('Jam Mulai');
            if (!form.endDate) missingFields.push('Tanggal Selesai');
            if (!form.endTime) missingFields.push('Jam Selesai');
            if (missingFields.length) {
                message = `Sebelum melanjutkan, lengkapi: ${missingFields.join(', ')}.`;
            } else if (form.endDate < form.borrowDate) {
                message =
                    'Tanggal selesai tidak boleh sebelum tanggal mulai.';
            } else if (
                form.endDate === form.borrowDate &&
                form.endTime <= form.startTime
            ) {
                message = 'Jam selesai harus setelah jam mulai.';
            }
        }

        if (validationStep === 4) {
            const files = [
                form.photo,
                ...form.supportingDocuments,
            ].filter(Boolean) as File[];

            if (
                !message &&
                files.some((file) => file.size > MAX_FILE_SIZE)
            ) {
                message = 'Ukuran setiap file maksimal 10 MB.';
            } else if (
                form.supportingDocuments.length >
                MAX_SUPPORTING_DOCUMENTS
            ) {
                message = `Maksimal ${MAX_SUPPORTING_DOCUMENTS} file dokumen pendukung.`;
            }
        }

        if (validationStep === 5 && !form.agreement) {
            message =
                'Sebelum mengirim pengajuan, setujui pernyataan tanggung jawab.';
        }

        setFormError(message);
        return !message;
    };

    const goNext = () => {
        if (!validateStep(currentStep)) return;

        setCompletedSteps((completed) =>
            completed.includes(currentStep)
                ? completed
                : [...completed, currentStep],
        );
        setCurrentStep((step) =>
            Math.min(step + 1, steps.length - 1),
        );
        setFormError('');
    };

    const goPrevious = () => {
        setCompletedSteps((completed) =>
            completed.filter((step) => step < currentStep),
        );
        setCurrentStep((step) => Math.max(step - 1, 0));
        setFormError('');
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        for (let step = 0; step < 5; step += 1) {
            if (!validateStep(step)) {
                setCompletedSteps((completed) =>
                    completed.filter((completedStep) => completedStep < step),
                );
                setCurrentStep(step);
                return;
            }
        }
        if (!validateStep(5)) return;

        setCompletedSteps(steps.map((_, index) => index));
        const requestData = new FormData();
        const textFields: (keyof BorrowingForm)[] = [
            'borrower',
            'borrowerType',
            'identity',
            'faculty',
            'studyProgram',
            'position',
            'phone',
            'email',
            'address',
            'borrowingCategory',
            'organization',
            'activityName',
            'activityPosition',
            'responsiblePerson',
            'responsiblePhone',
            'purpose',
            'usageLocation',
            'participantCount',
            'borrowDate',
            'startTime',
            'endDate',
            'endTime',
            'returnDate',
        ];
        for (const field of textFields) {
            requestData.append(field, String(form[field]));
        }
        requestData.set(
            'returnDate',
            form.endDate,
        );
        requestData.append(
            'assets',
            JSON.stringify(
                form.selectedAssets.map(({ id, quantity }) => ({
                    id,
                    quantity,
                })),
            ),
        );
        requestData.append('agreement', String(form.agreement));
        if (form.photo) requestData.append('photo', form.photo);
        requestData.append(
            'photoUrl',
            JSON.stringify(form.imageUrls.photo),
        );
        form.supportingDocuments.forEach((file) =>
            requestData.append('supportingDocuments', file),
        );
        requestData.append(
            'supportingDocumentsUrl',
            JSON.stringify(form.imageUrls.supportingDocuments),
        );

        setSubmitting(true);
        setFormError('');
        try {
            const response = await managementRequest<{
                borrowing: Borrowing;
            }>('/api/borrowings', {
                method: 'POST',
                body: requestData,
            });
            setBorrowings((previous) => [
                { ...response.borrowing, isCurrentUser: true },
                ...previous,
            ]);
            setCurrentPage(1);
            closeModal();
            setReloadKey((current) => current + 1);
        } catch (error: unknown) {
            setFormError(managementErrorMessage(error));
        } finally {
            setSubmitting(false);
        }
    };

    const cancelBorrowing = async (item: Borrowing) => {
        if (item.isCurrentUser === false) return;
        if (
            !window.confirm(
                `Batalkan pengajuan peminjaman ${item.code}?`,
            )
        ) {
            return;
        }

        setCancellingId(item.id);
        try {
            const response = await managementRequest<{
                borrowing: Borrowing;
            }>(`/api/borrowings/${encodeURIComponent(item.id)}`, {
                method: 'DELETE',
            });
            setBorrowings((previous) =>
                previous.map((borrowing) =>
                    borrowing.id === item.id
                        ? { ...response.borrowing, isCurrentUser: true }
                        : borrowing,
                ),
            );
            setDetailItem(null);
            setCurrentPage(1);
            setReloadKey((current) => current + 1);
        } catch (error: unknown) {
            window.alert(managementErrorMessage(error));
        } finally {
            setCancellingId(null);
        }
    };

    const resetFilters = () => {
        setSearch('');
        setStatusFilter('Semua Status');
        setTypeFilter('Semua Tipe Aset');
        setCurrentPage(1);
    };

    const confirmationDocuments = [
        ...form.supportingDocuments.map((file, index) => ({
            label: `Dokumen ${index + 1}`,
            file,
            imageUrls: [],
        })),
        ...form.imageUrls.supportingDocuments
            .filter((url) => url.trim())
            .map((url, index) => ({
                label: `URL dokumen ${index + 1}`,
                file: null,
                imageUrls: [url],
            })),
    ];

    const renderStepContent = () => {
        switch (stepContentOrder[currentStep]) {
            case 0:
                return (
                    <div>
                        <SectionHeading
                            title="Identitas Peminjam"
                            description="Lengkapi informasi pribadi orang yang bertanggung jawab atas peminjaman."
                        />

                        <p className="mb-4 rounded-xl border border-sky-100 bg-sky-50 px-4 py-3 text-xs leading-5 text-sky-800">
                            Data identitas diambil dari profil akun dan tidak
                            dapat diubah di formulir ini. Perbarui data melalui
                            menu Profil Saya jika ada informasi yang belum
                            sesuai.
                        </p>

                        <div className="mb-5 flex flex-col items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 p-5 sm:flex-row">
                            <FileThumbnail
                                file={form.photo}
                                imageUrl={
                                    profile?.avatar ||
                                    form.imageUrls.photo[0]
                                }
                                className="h-20 w-20 rounded-full border border-gray-200 bg-white"
                            />

                            <div className="flex-1 text-center sm:text-left">
                                <p className="text-sm font-semibold text-gray-800">
                                    Foto Profil Peminjam{' '}
                                    {!profile?.avatar && (
                                        <span className="text-neutral-500">
                                            *
                                        </span>
                                    )}
                                </p>
                                <p className="mt-1 text-xs text-gray-400">
                                    {profile?.avatar
                                        ? 'Foto profil akun akan digunakan otomatis.'
                                        : 'Unggah foto atau isi URL HTTPS jika profil akun belum memiliki foto. File unggahan diprioritaskan.'}
                                </p>

                                {!profile?.avatar && (
                                    <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50">
                                        <Icon name="upload" size={14} />
                                        Pilih Foto
                                        <input
                                            type="file"
                                            accept="image/png,image/jpeg"
                                            className="hidden"
                                            onChange={(e) => {
                                                const file =
                                                    e.target.files?.[0];
                                                if (!file) return;

                                                if (file.size > MAX_FILE_SIZE) {
                                                    setFormError(
                                                        `Foto terlalu besar (${formatFileSize(file.size)}). Maksimal 10 MB.`,
                                                    );
                                                    e.target.value = '';
                                                    return;
                                                }

                                                updateForm('photo', file);
                                                setFormError('');
                                            }}
                                        />
                                    </label>
                                )}
                                {!profile?.avatar && (
                                    <div className="mt-3">
                                        <ImageUrlInputList
                                            value={form.imageUrls.photo}
                                            max={1}
                                            onChange={(imageUrls) =>
                                                updateImageUrls(
                                                    'photo',
                                                    imageUrls,
                                                )
                                            }
                                        />
                                    </div>
                                )}

                                {!profile?.avatar && form.photo && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            updateForm('photo', null)
                                        }
                                        className="ml-2 text-xs text-neutral-600"
                                    >
                                        Hapus
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="Tipe Peminjam" required>
                                <select
                                    value={form.borrowerType}
                                    disabled
                                    className={profileInputClass}
                                >
                                    <option>Mahasiswa</option>
                                    <option>Dosen</option>
                                    <option>Staff</option>
                                    <option>Pihak Eksternal</option>
                                </select>
                            </Field>

                            <Field label="Nama Lengkap" required>
                                <input
                                    value={form.borrower}
                                    disabled
                                    placeholder="Belum diisi di profil akun"
                                    className={profileInputClass}
                                />
                            </Field>

                            <Field label="NIM / NIP / NIK" required>
                                <input
                                    value={form.identity}
                                    disabled
                                    placeholder="Belum diisi di profil akun"
                                    className={profileInputClass}
                                />
                            </Field>

                            <Field
                                label="Fakultas / Instansi"
                                required={['Mahasiswa', 'Dosen'].includes(
                                    form.borrowerType,
                                )}
                            >
                                <input
                                    value={form.faculty}
                                    disabled
                                    placeholder="Belum diisi di profil akun"
                                    className={profileInputClass}
                                />
                            </Field>

                            {(form.borrowerType === 'Mahasiswa' ||
                                form.borrowerType === 'Dosen') && (
                                <Field
                                    label="Program Studi"
                                    required
                                >
                                    <input
                                        value={form.studyProgram}
                                        disabled
                                        placeholder="Belum diisi di profil akun"
                                        className={profileInputClass}
                                    />
                                </Field>
                            )}

                            {form.borrowerType !== 'Mahasiswa' && (
                                <Field label="Jabatan" required>
                                    <input
                                        value={form.position}
                                        disabled
                                        placeholder="Belum diisi di profil akun"
                                        className={profileInputClass}
                                    />
                                </Field>
                            )}

                            <Field label="Nomor HP / WhatsApp" required>
                                <input
                                    value={form.phone}
                                    disabled
                                    placeholder="Belum diisi di profil akun"
                                    className={profileInputClass}
                                />
                            </Field>

                            <Field label="Email Aktif" required>
                                <input
                                    type="email"
                                    value={form.email}
                                    disabled
                                    placeholder="Belum diisi di profil akun"
                                    className={profileInputClass}
                                />
                            </Field>

                            <div className="sm:col-span-2">
                                <Field label="Alamat (Opsional)">
                                    <textarea
                                        rows={2}
                                        value={form.address}
                                        disabled
                                        placeholder="Belum diisi di profil akun"
                                        className={profileInputClass}
                                    />
                                </Field>
                            </div>
                        </div>
                    </div>
                );

            case 1:
                return (
                    <div>
                        <SectionHeading
                            title="Organisasi dan Kegiatan"
                            description="Jelaskan konteks peminjaman dan kegiatan yang akan dilaksanakan."
                        />

                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="Jenis Peminjaman" required>
                                <select
                                    value={form.borrowingCategory}
                                    onChange={(e) =>
                                        updateForm(
                                            'borrowingCategory',
                                            e.target.value,
                                        )
                                    }
                                    className={inputClass}
                                >
                                    <option>Individu</option>
                                    <option>Organisasi</option>
                                    <option>Kepanitiaan</option>
                                </select>
                            </Field>

                            {form.borrowingCategory !== 'Individu' && (
                                <Field
                                    label="Nama Organisasi / Kepanitiaan"
                                    required
                                >
                                    <input
                                        value={form.organization}
                                        disabled
                                        placeholder="Belum diisi di profil akun"
                                        className={profileInputClass}
                                    />
                                </Field>
                            )}

                            <div className="sm:col-span-2">
                                <Field label="Nama Kegiatan (Opsional)">
                                    <input
                                        value={form.activityName}
                                        onChange={(e) =>
                                            updateForm(
                                                'activityName',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Contoh: Workshop Teknologi"
                                        maxLength={255}
                                        className={inputClass}
                                    />
                                </Field>
                            </div>

                            {form.borrowingCategory !== 'Individu' && (
                                <Field label="Jabatan dalam Kegiatan (Opsional)">
                                    <input
                                        value={form.activityPosition}
                                        onChange={(e) =>
                                            updateForm(
                                                'activityPosition',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Contoh: Koordinator Logistik"
                                        className={inputClass}
                                    />
                                </Field>
                            )}

                            <Field
                                label="Nama Penanggung Jawab"
                                required
                            >
                                <input
                                    value={form.responsiblePerson}
                                    disabled
                                    placeholder="Belum diisi di profil akun"
                                    className={profileInputClass}
                                />
                            </Field>

                            <Field
                                label="Nomor HP Penanggung Jawab"
                                required
                            >
                                <input
                                    value={form.responsiblePhone}
                                    disabled
                                    placeholder="Belum diisi di profil akun"
                                    className={profileInputClass}
                                />
                            </Field>
                        </div>
                    </div>
                );

            case 2:
                return (
                    <div>
                        <SectionHeading
                            title="Pilih Aset"
                            description="Pilih barang dan ruangan sekaligus. Atur jumlah setiap aset secara terpisah."
                        />

                        <div className="space-y-6">
                            <div className="min-w-0">
                        <div className="borrowing-asset-type-grid mb-5 grid grid-cols-3 gap-3">
                            {assetTypeFilters.map(
                                ({ value, description, icon }) => (
                                    <button
                                        type="button"
                                        key={value}
                                        aria-label={value}
                                        title={value}
                                        aria-pressed={assetTypeFilter === value}
                                        onClick={() =>
                                            changeAssetFilter(value)
                                        }
                                        className={`borrowing-asset-type-option flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                                            assetTypeFilter === value
                                                ? 'border-gray-900 bg-gray-50 ring-1 ring-gray-900'
                                                : 'border-gray-200 hover:bg-gray-50'
                                        }`}
                                    >
                                        <div className="borrowing-asset-type-icon flex h-10 w-10 items-center justify-center rounded-xl bg-white text-gray-600 shadow-sm">
                                            <Icon
                                                name={icon}
                                                size={20}
                                            />
                                        </div>
                                        <div className="borrowing-asset-type-copy">
                                            <p className="text-sm font-semibold text-gray-800">
                                                {value}
                                            </p>
                                            <p className="mt-1 text-xs text-gray-400">
                                                {description}
                                            </p>
                                        </div>
                                    </button>
                                ),
                            )}
                        </div>

                        <div className="mb-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(240px,360px)] md:items-end">
                            <div>
                                <h4 className="text-sm font-semibold text-gray-800">
                                    Katalog{' '}
                                    {assetTypeFilter === 'Semua'
                                        ? 'Aset'
                                        : assetTypeFilter}
                                </h4>
                                <p className="mt-1 text-xs text-gray-400">
                                    Cari nama, kode, lokasi, atau detail aset
                                    yang ingin dipinjam.
                                </p>
                            </div>
                            <label className="relative block">
                                <span className="sr-only">
                                    Cari{' '}
                                    {assetTypeFilter === 'Semua'
                                        ? 'aset'
                                        : assetTypeFilter.toLowerCase()}
                                </span>
                                <Icon
                                    name="search"
                                    size={16}
                                    className="borrowing-asset-search-icon absolute top-1/2 left-3.5 -translate-y-1/2 text-gray-400"
                                />
                                <input
                                    type="search"
                                    value={assetSearch}
                                    onChange={(event) =>
                                        setAssetSearch(event.target.value)
                                    }
                                    placeholder={`Cari ${
                                        assetTypeFilter === 'Semua'
                                            ? 'aset'
                                            : assetTypeFilter.toLowerCase()
                                    }...`}
                                    className="borrowing-asset-search-input h-10 w-full rounded-xl border border-gray-200 bg-white pr-3 pl-10 text-xs text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-gray-400 focus:ring-2 focus:ring-gray-200"
                                />
                            </label>
                        </div>

                        {borrowableAssets.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-5 py-10 text-center text-sm text-gray-500 sm:col-span-2 xl:col-span-3">
                                Tidak ada aset yang tersedia saat ini.
                            </div>
                        ) : filteredBorrowableAssets.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-5 py-10 text-center text-sm text-gray-500">
                                Tidak ada aset yang cocok dengan pencarian.
                            </div>
                        ) : (
                        <div>
                            <div className="mobile-two-column-card-grid grid grid-cols-2 gap-3 lg:grid-cols-3">
                                {filteredBorrowableAssets.map((asset) => {
                                    const selectedAsset =
                                        form.selectedAssets.find(
                                            (selected) =>
                                                selected.id === asset.id,
                                        );

                                    return (
                                    <article
                                        key={asset.id}
                                        className={`mobile-compact-card overflow-hidden rounded-2xl border bg-white transition ${
                                            selectedAsset
                                                ? 'border-gray-900 ring-1 ring-gray-900 shadow-md'
                                                : 'border-gray-200 hover:border-gray-400 hover:shadow-md'
                                        }`}
                                    >
                                        <div className="mobile-compact-card-image relative h-28 overflow-hidden bg-gray-100 sm:h-40">
                                            <FallbackImage
                                                src={asset.image}
                                                fallback="asset"
                                                alt={asset.name}
                                                className="h-full w-full object-cover transition duration-500 hover:scale-105"
                                            />
                                            <AssetClassificationBadge
                                                value={asset.type}
                                                iconOnlyOnMobile
                                                className="absolute top-3 left-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-semibold shadow-sm"
                                            />
                                            <StatusBadge
                                                status="Tersedia"
                                                iconOnlyOnMobile
                                                className="absolute top-3 right-3 rounded-full px-2.5 py-1 text-[10px] font-semibold shadow-sm"
                                            />
                                        </div>

                                        <div className="mobile-compact-card-content space-y-2 p-2.5 sm:space-y-3 sm:p-4">
                                            <div>
                                                <p className="text-[10px] font-medium tracking-wide text-gray-400">
                                                    {asset.code}
                                                </p>
                                                <h5 className="mt-1 line-clamp-1 text-sm font-semibold text-gray-900">
                                                    {asset.name}
                                                </h5>
                                                <p className="mt-1 line-clamp-1 text-xs leading-4 text-gray-500 sm:line-clamp-2 sm:leading-5">
                                                    {asset.summary}
                                                </p>
                                            </div>

                                            <div className="grid grid-cols-2 gap-2 rounded-xl bg-gray-50 p-3 text-[10px]">
                                                <div className="min-w-0">
                                                    <p className="text-gray-400">
                                                        Lokasi
                                                    </p>
                                                    <p className="mt-1 truncate font-medium text-gray-700">
                                                        {asset.location}
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="text-gray-400">
                                                        Kondisi
                                                    </p>
                                                    <StatusBadge
                                                        status={asset.condition}
                                                        className="mt-1"
                                                        iconOnlyOnMobile
                                                    />
                                                </div>
                                                <div className="col-span-2">
                                                    <p className="text-gray-400">
                                                        {asset.type ===
                                                        'Barang'
                                                            ? 'Stok tersedia'
                                                            : 'Kapasitas peminjaman'}
                                                    </p>
                                                    <p className="mt-1 font-medium text-gray-700">
                                                        {asset.type ===
                                                        'Barang'
                                                            ? `${asset.availableQuantity} unit`
                                                            : '1 ruangan'}
                                                    </p>
                                                </div>
                                            </div>

                                            {selectedAsset ? (
                                                <div className="borrowing-selected-asset-actions flex min-w-0 flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                                                    <div className="borrowing-quantity-controls grid min-w-0 grid-cols-[2rem_minmax(0,1fr)_2rem] items-center gap-1 sm:flex sm:items-center sm:gap-2">
                                                        <button
                                                            type="button"
                                                            aria-label={`Kurangi ${asset.name}`}
                                                            onClick={() =>
                                                                changeBorrowableAssetQuantity(
                                                                    asset.id,
                                                                    selectedAsset.quantity -
                                                                        1,
                                                                )
                                                            }
                                                            disabled={
                                                                selectedAsset.quantity <=
                                                                1
                                                            }
                                                            className="borrowing-quantity-stepper flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-700 disabled:opacity-40"
                                                        >
                                                            <Icon
                                                                name="minus"
                                                                size={14}
                                                            />
                                                        </button>
                                                        <span className="min-w-0 whitespace-nowrap text-center text-[10px] font-semibold text-gray-800 sm:min-w-16 sm:text-xs">
                                                            {
                                                                selectedAsset.quantity
                                                            }{' '}
                                                            {asset.type ===
                                                            'Barang'
                                                                ? 'unit'
                                                                : 'ruangan'}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            aria-label={`Tambah ${asset.name}`}
                                                            onClick={() =>
                                                                changeBorrowableAssetQuantity(
                                                                    asset.id,
                                                                    selectedAsset.quantity +
                                                                        1,
                                                                )
                                                            }
                                                            disabled={
                                                                selectedAsset.quantity >=
                                                                asset.availableQuantity
                                                            }
                                                            className="borrowing-quantity-stepper flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-700 disabled:opacity-40"
                                                        >
                                                            <Icon
                                                                name="plus"
                                                                size={14}
                                                            />
                                                        </button>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            removeBorrowableAsset(
                                                                asset.id,
                                                            )
                                                        }
                                                        className="borrowing-selected-asset-remove self-end whitespace-nowrap text-xs font-semibold text-gray-500 underline underline-offset-2 hover:text-gray-900 sm:self-auto"
                                                    >
                                                        Batalkan
                                                    </button>
                                                </div>
                                            ) : (
                                                <button
                                                    type="button"
                                                    aria-label="Pinjam aset"
                                                    onClick={() =>
                                                        addBorrowableAsset(
                                                            asset,
                                                        )
                                                    }
                                                    className="borrowing-add-asset-button flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary-500 text-xs font-semibold text-white transition hover:bg-primary-600"
                                                >
                                                    <Icon
                                                        name="plus"
                                                        size={15}
                                                    />
                                                    <span className="borrowing-add-asset-label">
                                                        Pilih aset
                                                    </span>
                                                </button>
                                            )}
                                        </div>
                                    </article>
                                    );
                                })}
                            </div>
                        </div>
                        )}

                        <div className="mt-3 text-xs text-gray-400">
                            Menampilkan {filteredBorrowableAssets.length} dari{' '}
                            {borrowableAssets.length}{' '}
                            {assetTypeFilter === 'Semua'
                                ? 'aset'
                                : assetTypeFilter.toLowerCase()}
                        </div>

                        <div className="mt-5 rounded-xl border border-gray-200 bg-gray-50 p-4">
                            <div className="flex items-start gap-3">
                                <Icon
                                    name="clipboard-list"
                                    size={18}
                                    className="mt-0.5 shrink-0 text-gray-600"
                                />
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <p className="text-sm font-semibold text-gray-800">
                                            Aset yang dipilih
                                        </p>
                                        <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-gray-600">
                                            {form.selectedAssets.length} aset ·{' '}
                                            {selectedItemQuantity > 0 &&
                                                `${selectedItemQuantity} unit`}
                                            {selectedItemQuantity > 0 &&
                                                selectedRoomQuantity > 0 &&
                                                ' · '}
                                            {selectedRoomQuantity > 0 &&
                                                `${selectedRoomQuantity} ruangan`}
                                            {form.selectedAssets.length ===
                                                0 && 'belum dipilih'}
                                        </span>
                                    </div>
                                    {form.selectedAssets.length > 0 ? (
                                        <ul className="mt-3 space-y-2">
                                            {form.selectedAssets.map(
                                                (asset) => (
                                                    <li
                                                        key={asset.id}
                                                        className="flex items-center justify-between gap-3 text-xs text-gray-600"
                                                    >
                                                        <span className="min-w-0 truncate">
                                                            {asset.name}
                                                        </span>
                                                        <span className="shrink-0 font-semibold text-gray-800">
                                                            {asset.quantity}{' '}
                                                            {asset.type ===
                                                            'Barang'
                                                                ? 'unit'
                                                                : 'ruangan'}
                                                        </span>
                                                    </li>
                                                ),
                                            )}
                                        </ul>
                                    ) : (
                                        <p className="mt-2 text-xs text-gray-500">
                                            Belum ada aset dipilih.
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                            </div>

                            <aside className="min-w-0 rounded-xl border border-gray-200 bg-white p-4">
                                <h4 className="mb-4 text-sm font-semibold text-gray-800">
                                    Informasi Penggunaan
                                </h4>
                                <div className="space-y-4">
                                <Field label="Tujuan Penggunaan" required>
                                    <textarea
                                        rows={5}
                                        value={form.purpose}
                                        onChange={(e) =>
                                            updateForm(
                                                'purpose',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Jelaskan tujuan penggunaan aset secara rinci..."
                                        className={inputClass}
                                    />
                                </Field>

                                    <Field label="Lokasi Penggunaan (Opsional)">
                                        <input
                                            value={form.usageLocation}
                                            onChange={(e) =>
                                                updateForm(
                                                    'usageLocation',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Contoh: Gedung FTI Lantai 2"
                                            className={inputClass}
                                        />
                                    </Field>

                                    {hasSelectedRooms && (
                                        <Field label="Perkiraan Jumlah Peserta (Opsional)">
                                            <input
                                                type="number"
                                                min={1}
                                                value={form.participantCount}
                                                onChange={(e) =>
                                                    updateForm(
                                                        'participantCount',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Contoh: 30"
                                                className={inputClass}
                                            />
                                        </Field>
                                    )}
                                </div>
                            </aside>
                        </div>
                    </div>
                );

            case 3:
                return (
                    <div>
                        <SectionHeading
                            title="Jadwal Peminjaman"
                            description="Tentukan waktu mulai dan selesai penggunaan aset."
                        />

                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="Tanggal Mulai" required>
                                <input
                                    type="date"
                                    value={form.borrowDate}
                                    onClick={(event) => {
                                        if (
                                            typeof event.currentTarget
                                                .showPicker === 'function'
                                        ) {
                                            event.currentTarget.showPicker();
                                        }
                                    }}
                                    onChange={(e) =>
                                        updateForm(
                                            'borrowDate',
                                            e.target.value,
                                        )
                                    }
                                    className={inputClass}
                                />
                            </Field>

                            <Field label="Jam Mulai" required>
                                <input
                                    type="time"
                                    value={form.startTime}
                                    onClick={(event) => {
                                        if (
                                            typeof event.currentTarget
                                                .showPicker === 'function'
                                        ) {
                                            event.currentTarget.showPicker();
                                        }
                                    }}
                                    onChange={(e) =>
                                        updateForm(
                                            'startTime',
                                            e.target.value,
                                        )
                                    }
                                    className={inputClass}
                                />
                            </Field>

                            <Field label="Tanggal Selesai" required>
                                <input
                                    type="date"
                                    min={form.borrowDate || undefined}
                                    value={form.endDate}
                                    onClick={(event) => {
                                        if (
                                            typeof event.currentTarget
                                                .showPicker === 'function'
                                        ) {
                                            event.currentTarget.showPicker();
                                        }
                                    }}
                                    onChange={(e) =>
                                        updateForm(
                                            'endDate',
                                            e.target.value,
                                        )
                                    }
                                    className={inputClass}
                                />
                            </Field>

                            <Field label="Jam Selesai" required>
                                <input
                                    type="time"
                                    value={form.endTime}
                                    onClick={(event) => {
                                        if (
                                            typeof event.currentTarget
                                                .showPicker === 'function'
                                        ) {
                                            event.currentTarget.showPicker();
                                        }
                                    }}
                                    onChange={(e) =>
                                        updateForm('endTime', e.target.value)
                                    }
                                    className={inputClass}
                                />
                            </Field>
                        </div>
                    </div>
                );

            case 4:
                return (
                    <div>
                        <SectionHeading
                            title="Dokumen Pendukung"
                            description="Unggah dokumen jika tersedia. Semua dokumen bersifat opsional."
                        />

                        <div className="space-y-5">
                            <SupportingDocumentsUpload
                                files={form.supportingDocuments}
                                onChange={(files) =>
                                    updateForm('supportingDocuments', files)
                                }
                            />
                            <ImageUrlInputList
                                value={form.imageUrls.supportingDocuments}
                                max={MAX_SUPPORTING_DOCUMENTS}
                                onChange={(urls) =>
                                    updateImageUrls(
                                        'supportingDocuments',
                                        urls,
                                    )
                                }
                            />
                        </div>

                        <div className="mt-5 rounded-xl border border-gray-200 bg-gray-50 p-4">
                            <div className="flex items-start gap-3">
                                <Icon
                                    name="file-check"
                                    size={18}
                                    className="mt-0.5 shrink-0 text-gray-500"
                                />

                                <div>
                                    <p className="text-sm font-medium text-gray-700">
                                        Ketentuan dokumen
                                    </p>

                                    <ul className="mt-2 space-y-1 text-xs leading-5 text-gray-500">
                                        <li>
                                            Format yang diterima PDF, JPG, dan
                                            PNG.
                                        </li>
                                        <li>
                                            Ukuran maksimal 10 MB untuk setiap
                                            file.
                                        </li>
                                        <li>
                                            Jika file melebihi 10 MB, file
                                            otomatis ditolak dan akan muncul
                                            peringatan.
                                        </li>
                                        <li>
                                            Pastikan dokumen dapat dibaca
                                            dengan jelas.
                                        </li>
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </div>
                );

            case 5:
                return (
                    <div className="min-w-0 max-w-full">
                        <SectionHeading
                            title="Konfirmasi Pengajuan"
                            description="Periksa kembali data yang telah diisi sebelum mengirim pengajuan."
                        />

                        <div className="grid min-w-0 gap-5 xl:grid-cols-2">
                            <div className="min-w-0 rounded-xl border border-gray-200 p-4">
                                <div className="mb-3 flex items-center justify-between">
                                    <h4 className="text-sm font-semibold text-gray-800">
                                        Identitas Peminjam
                                    </h4>
                                    <button
                                        type="button"
                                        onClick={() => setCurrentStep(1)}
                                        className="text-xs font-medium text-gray-500 hover:text-gray-900"
                                    >
                                        Ubah
                                    </button>
                                </div>

                                <div className="mb-4 flex items-center gap-3 rounded-xl bg-gray-50 p-3">
                                    <FileThumbnail
                                        file={form.photo}
                                        imageUrl={
                                            profile?.avatar ||
                                            form.imageUrls.photo[0]
                                        }
                                        className="h-16 w-16 rounded-full border border-gray-200"
                                    />
                                    <div className="min-w-0">
                                        <p className="text-xs font-semibold text-gray-700">
                                            Foto profil
                                        </p>
                                        <p className="mt-1 truncate text-xs text-gray-500">
                                            {form.photo?.name ??
                                                (profile?.avatar
                                                    ? 'Menggunakan foto profil akun'
                                                    : form.imageUrls.photo[0]
                                                      ? 'Menggunakan URL foto'
                                                    : 'Belum ada foto')}
                                        </p>
                                        {form.photo && (
                                            <p className="mt-0.5 text-[10px] text-gray-400">
                                                {formatFileSize(
                                                    form.photo.size,
                                                )}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="grid gap-3 md:grid-cols-2">
                                    <DetailItem
                                        label="Nama Lengkap"
                                        value={form.borrower}
                                    />
                                    <DetailItem
                                        label="Tipe Peminjam"
                                        value={form.borrowerType}
                                    />
                                    <DetailItem
                                        label="NIM / NIP / NIK"
                                        value={form.identity}
                                    />
                                    <DetailItem
                                        label="Fakultas / Instansi"
                                        value={form.faculty}
                                    />
                                    <DetailItem
                                        label="Program Studi"
                                        value={form.studyProgram}
                                    />
                                    <DetailItem
                                        label="Nomor HP"
                                        value={form.phone}
                                    />
                                    <DetailItem
                                        label="Email"
                                        value={form.email}
                                    />
                                    <DetailItem
                                        label="Jabatan"
                                        value={form.position}
                                    />
                                    <div className="sm:col-span-2">
                                        <DetailItem
                                            label="Alamat"
                                            value={form.address}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="rounded-xl border border-gray-200 p-4">
                                <div className="mb-3 flex items-center justify-between">
                                    <h4 className="text-sm font-semibold text-gray-800">
                                        Organisasi dan Kegiatan
                                    </h4>
                                    <button
                                        type="button"
                                        onClick={() => setCurrentStep(2)}
                                        className="text-xs font-medium text-gray-500 hover:text-gray-900"
                                    >
                                        Ubah
                                    </button>
                                </div>

                                <div className="grid gap-3 md:grid-cols-2">
                                    <DetailItem
                                        label="Jenis Peminjaman"
                                        value={form.borrowingCategory}
                                    />
                                    <DetailItem
                                        label="Organisasi"
                                        value={
                                            form.organization || 'Individu'
                                        }
                                    />
                                    <DetailItem
                                        label="Nama Kegiatan"
                                        value={
                                            form.activityName.trim() ||
                                            'Peminjaman aset'
                                        }
                                    />
                                    <DetailItem
                                        label="Jabatan dalam Kegiatan"
                                        value={form.activityPosition}
                                    />
                                    <DetailItem
                                        label="Penanggung Jawab"
                                        value={form.responsiblePerson}
                                    />
                                    <DetailItem
                                        label="Nomor Penanggung Jawab"
                                        value={form.responsiblePhone}
                                    />
                                </div>
                            </div>

                            <div className="rounded-xl border border-gray-200 p-4">
                                <div className="mb-3 flex items-center justify-between">
                                    <h4 className="text-sm font-semibold text-gray-800">
                                        Aset dan Jadwal
                                    </h4>
                                    <button
                                        type="button"
                                        onClick={() => setCurrentStep(0)}
                                        className="text-xs font-medium text-gray-500 hover:text-gray-900"
                                    >
                                        Ubah
                                    </button>
                                </div>

                                <div className="grid gap-3 md:grid-cols-2">
                                    <DetailItem
                                        label="Tipe Aset"
                                        value={selectedBorrowingType}
                                    />
                                    <DetailItem
                                        label="Nama Aset"
                                        value={`${form.selectedAssets.length} aset dipilih`}
                                    />
                                    <DetailItem
                                        label="Jumlah"
                                        value={
                                            getBorrowingQuantityLabel(
                                                form.selectedAssets,
                                            ) || '0'
                                        }
                                    />
                                    <DetailItem
                                        label="Tujuan Penggunaan"
                                        value={form.purpose}
                                    />
                                    <DetailItem
                                        label="Tanggal Mulai"
                                        value={formatDate(form.borrowDate)}
                                    />
                                    <DetailItem
                                        label="Jam Mulai"
                                        value={form.startTime}
                                    />
                                    <DetailItem
                                        label="Tanggal Selesai"
                                        value={formatDate(form.endDate)}
                                    />
                                    <DetailItem
                                        label="Jam Selesai"
                                        value={form.endTime}
                                    />
                                    {hasSelectedRooms && (
                                        <DetailItem
                                            label="Perkiraan Jumlah Peserta"
                                            value={form.participantCount}
                                        />
                                    )}
                                    <DetailItem
                                        label="Lokasi Penggunaan"
                                        value={form.usageLocation}
                                    />
                                </div>

                                <div
                                    className={`mt-4 rounded-xl border p-4 ${
                                        hasAvailabilityConflict
                                            ? 'border-amber-200 bg-amber-50'
                                            : availabilityCheck.state === 'ready'
                                              ? 'border-emerald-200 bg-emerald-50'
                                              : 'border-gray-200 bg-gray-50'
                                    }`}
                                >
                                    <div className="flex items-start gap-3">
                                        <Icon
                                            name={
                                                availabilityCheck.state ===
                                                'loading'
                                                    ? 'refresh-cw'
                                                    : hasAvailabilityConflict
                                                      ? 'alert-circle'
                                                      : 'calendar-days'
                                            }
                                            size={18}
                                            className={`mt-0.5 shrink-0 ${
                                                hasAvailabilityConflict
                                                    ? 'text-amber-700'
                                                    : 'text-gray-700'
                                            } ${
                                                availabilityCheck.state ===
                                                'loading'
                                                    ? 'animate-spin'
                                                    : ''
                                            }`}
                                        />
                                        <div className="min-w-0 flex-1">
                                            <h5 className="text-sm font-semibold text-gray-900">
                                                Ketersediaan aset untuk jadwal ini
                                            </h5>
                                            {availabilityCheck.state ===
                                                'loading' && (
                                                <p className="mt-1 text-xs text-gray-600">
                                                    Sedang memeriksa stok pada{' '}
                                                    {formatDate(form.borrowDate)}{' '}
                                                    pukul {form.startTime} sampai{' '}
                                                    {formatDate(form.endDate)}{' '}
                                                    pukul {form.endTime}.
                                                </p>
                                            )}
                                            {availabilityCheck.state ===
                                                'error' && (
                                                <div className="mt-1">
                                                    <p className="text-xs leading-5 text-gray-700">
                                                        Kondisi terbaru belum
                                                        berhasil dimuat:{' '}
                                                        {availabilityCheck.message}{' '}
                                                        Pengajuan tetap akan
                                                        diperiksa ulang saat
                                                        dikirim.
                                                    </p>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setAvailabilityRefreshKey(
                                                                (key) => key + 1,
                                                            )
                                                        }
                                                        className="mt-2 text-xs font-semibold text-gray-800 underline underline-offset-2"
                                                    >
                                                        Coba periksa lagi
                                                    </button>
                                                </div>
                                            )}
                                            {availabilityCheck.state ===
                                                'ready' && (
                                                <>
                                                    <p className="mt-1 text-xs leading-5 text-gray-700">
                                                        Status “Tersedia” di
                                                        katalog adalah kondisi
                                                        umum. Stok di bawah ini
                                                        menghitung peminjaman
                                                        yang sudah disetujui
                                                        pada jadwal bertabrakan
                                                        serta unit yang sedang
                                                        dalam maintenance.
                                                        Pengajuan yang masih
                                                        menunggu tidak
                                                        mengurangi stok;
                                                        ketersediaan akan
                                                        diperiksa lagi saat
                                                        pengajuan disetujui.
                                                    </p>
                                                    <div className="mt-3 space-y-2">
                                                        {form.selectedAssets.map(
                                                            (selected) => {
                                                                const current =
                                                                    availabilityCheck.items.find(
                                                                        (item) =>
                                                                            item.id ===
                                                                            selected.id,
                                                                    );
                                                                const canBorrow =
                                                                    current?.canBorrow ??
                                                                    false;

                                                                return (
                                                                    <div
                                                                        key={
                                                                            selected.id
                                                                        }
                                                                        className="flex flex-col gap-1 rounded-lg border border-white/80 bg-white/80 px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
                                                                    >
                                                                        <div className="min-w-0">
                                                                            <p className="truncate text-xs font-semibold text-gray-800">
                                                                                {selected.code}{' '}
                                                                                ·{' '}
                                                                                {selected.name}
                                                                            </p>
                                                                            <p className="mt-0.5 text-[11px] text-gray-600">
                                                                                Status
                                                                                aset:{' '}
                                                                                {current?.status ??
                                                                                    'Tidak ditemukan'}
                                                                            </p>
                                                                        </div>
                                                                        <p
                                                                            className={`text-xs font-semibold ${
                                                                                canBorrow
                                                                                    ? 'text-emerald-700'
                                                                                    : 'text-amber-800'
                                                                            }`}
                                                                        >
                                                                            {current
                                                                                ? current.canBorrow
                                                                                    ? `Bisa dipinjam untuk jadwal ini · ${current.availableQuantity} tersedia dari ${current.totalQuantity} total`
                                                                                    : current.status ===
                                                                                        'Tidak Aktif'
                                                                                      ? `Tidak bisa dipinjam saat ini · status aset ${current.status}`
                                                                                      : `Stok belum cukup · ${current.availableQuantity} tersedia, ${current.requestedQuantity} diminta`
                                                                                : 'Data ketersediaan tidak ditemukan'}
                                                                        </p>
                                                                        {current &&
                                                                            current.reservedQuantity >
                                                                                0 && (
                                                                            <p className="text-[11px] text-gray-600">
                                                                                {current.reservedQuantity}{' '}
                                                                                {current.type ===
                                                                                'Ruangan'
                                                                                    ? 'ruangan'
                                                                                    : 'unit'}{' '}
                                                                                sudah dipakai
                                                                                atau dipesan
                                                                                pada jadwal yang
                                                                                bertabrakan.
                                                                            </p>
                                                                        )}
                                                                    </div>
                                                                );
                                                            },
                                                        )}
                                                    </div>
                                                </>
                                            )}
                                            {hasAvailabilityConflict && (
                                                <div className="mt-3">
                                                    <p className="text-xs font-medium leading-5 text-amber-900">
                                                        Ada aset yang belum
                                                        dapat dipinjam pada
                                                        jadwal ini. Kurangi
                                                        jumlah, pilih aset lain,
                                                        atau ubah jadwal sesuai
                                                        keterangan di atas.
                                                    </p>
                                                    <div className="mt-2 flex flex-wrap gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setCurrentStep(0);
                                                                setFormError('');
                                                            }}
                                                            className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                                                        >
                                                            Ubah aset/jumlah
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setCurrentStep(3);
                                                                setFormError('');
                                                            }}
                                                            className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                                                        >
                                                            Ubah jadwal
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-4 grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2">
                                    {form.selectedAssets.map((asset) => (
                                        <div
                                            key={asset.id}
                                            className="mobile-compact-card min-w-0 overflow-hidden rounded-xl border border-gray-100"
                                        >
                                            <div className="mobile-compact-card-image relative h-24 overflow-hidden bg-gray-100 sm:h-32">
                                                <FallbackImage
                                                    src={asset.image}
                                                    fallback="asset"
                                                    alt={asset.name}
                                                    className="h-full w-full object-cover"
                                                />
                                            </div>
                                            <div className="mobile-compact-card-content space-y-1.5 p-2.5">
                                                <p className="text-[10px] font-medium text-gray-400">
                                                    {asset.code}
                                                </p>
                                                <p className="mt-1 truncate text-xs font-semibold text-gray-800">
                                                    {asset.name}
                                                </p>
                                                <p className="mt-1 line-clamp-2 text-[10px] leading-4 text-gray-500">
                                                    {asset.summary}
                                                </p>
                                                <p className="mt-1 text-[10px] text-gray-500">
                                                    {asset.quantity}{' '}
                                                    {asset.type === 'Barang'
                                                        ? 'unit'
                                                        : 'ruangan'}{' '}
                                                    · {asset.location}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="min-w-0 rounded-xl border border-gray-200 p-4">
                                <div className="mb-3 flex items-center justify-between">
                                    <h4 className="text-sm font-semibold text-gray-800">
                                        Dokumen Terlampir
                                    </h4>
                                    <button
                                        type="button"
                                        onClick={() => setCurrentStep(4)}
                                        className="text-xs font-medium text-gray-500 hover:text-gray-900"
                                    >
                                        Ubah
                                    </button>
                                </div>

                                <div className="space-y-3">
                                    {confirmationDocuments
                                        .filter(
                                            (
                                                document,
                                            ) =>
                                                document.file !== null ||
                                                document.imageUrls.some(
                                                    (url) => url.trim(),
                                                ),
                                        )
                                        .map(({ label, file, imageUrls }) => (
                                            <div
                                                key={label}
                                                className="flex min-w-0 items-center gap-3 rounded-xl bg-gray-50 p-3"
                                            >
                                                <FileThumbnail
                                                    file={file}
                                                    imageUrl={imageUrls[0]}
                                                    fallback="content"
                                                    className="h-14 w-16 shrink-0 rounded-lg border border-gray-200"
                                                />
                                                <div className="min-w-0">
                                                    <p className="text-[10px] font-medium text-gray-400">
                                                        {label}
                                                    </p>
                                                    <p className="mt-1 truncate text-xs font-semibold text-gray-700">
                                                        {file?.name ??
                                                            'URL gambar disediakan'}
                                                    </p>
                                                    {file && (
                                                        <p className="mt-0.5 text-[10px] text-gray-400">
                                                            {formatFileSize(
                                                                file.size,
                                                            )}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                </div>
                            </div>

                            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
                                <input
                                    type="checkbox"
                                    checked={form.agreement}
                                    onChange={(e) =>
                                        updateForm(
                                            'agreement',
                                            e.target.checked,
                                        )
                                    }
                                    className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-gray-900"
                                />
                                <span className="text-xs leading-5 text-gray-600">
                                    Saya menyatakan bahwa seluruh data yang
                                    diberikan benar. Saya bersedia
                                    bertanggung jawab atas aset yang
                                    dipinjam, menjaga kondisi dan keamanan
                                    aset, mengikuti ketentuan fakultas,
                                    serta mengembalikan aset sesuai jadwal
                                    yang telah ditentukan.
                                </span>
                            </label>
                        </div>
                    </div>
                );

            default:
                return null;
        }
    };

    return (
        <DashboardLayout>
            <div className="w-full min-w-0 space-y-6 pb-8">
                {loadError && (
                    <div
                        role="alert"
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-white p-4 text-sm text-neutral-700"
                    >
                        <span>Data peminjaman gagal dimuat: {loadError}</span>
                        <button
                            type="button"
                            onClick={() => {
                                setDataLoading(true);
                                setLoadError('');
                                setReloadKey((current) => current + 1);
                            }}
                            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium hover:bg-gray-50"
                        >
                            <Icon name="refresh-cw" size={14} />
                            Coba lagi
                        </button>
                    </div>
                )}
                <AssetManagementBanner
                    title={
                        dataScope === 'all'
                            ? 'Peminjaman Semua Pengguna.'
                            : 'Peminjaman Saya.'
                    }
                    description={
                        isAdmin
                            ? dataScope === 'all'
                                ? 'Lihat pengajuan peminjaman seluruh pengguna.'
                                : 'Lihat pengajuan peminjaman dan pantau status permohonan.'
                            : dataScope === 'all'
                              ? 'Lihat pengajuan peminjaman seluruh pengguna; pengajuan baru tetap dibuat atas nama akun Anda.'
                              : 'Ajukan peminjaman barang atau ruangan dan pantau status permohonan dari akun Anda.'
                    }
                    contextLabel="Data peminjaman"
                    icon="clipboard-list"
                    statusLabel={
                        dataScope === 'all'
                            ? 'Semua akun'
                            : 'Akun saya'
                    }
                    metrics={[]}
                />

                <DashboardMetricGrid
                    metrics={stats}
                    alignActionsOnMobile
                    actions={
                        <div className="dashboard-mobile-filter-tools">
                            <ResponsiveIconSelect
                                icon="layers"
                                value={typeFilter}
                                onChange={(value) => {
                                    setTypeFilter(value);
                                    setCurrentPage(1);
                                }}
                                ariaLabel="Filter tipe aset"
                                active={typeFilter !== 'Semua Tipe Aset'}
                                className={inputClass}
                                mobileOnly
                            >
                                <option>Semua Tipe Aset</option>
                                <option>Barang</option>
                                <option>Ruangan</option>
                            </ResponsiveIconSelect>
                            <StatusFilterSelect
                                value={statusFilter}
                                onChange={(value) => {
                                    setStatusFilter(value);
                                    setCurrentPage(1);
                                }}
                                className={inputClass}
                                allValue="Semua Status"
                                mobileOnly
                            >
                                <option>Semua Status</option>
                                <option>Menunggu Persetujuan</option>
                                <option>Disetujui</option>
                                <option>Tidak Disetujui</option>
                                <option>Dibatalkan</option>
                            </StatusFilterSelect>
                            <button
                                type="button"
                                aria-label="Reset filter peminjaman"
                                title="Reset filter peminjaman"
                                onClick={resetFilters}
                                className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:bg-gray-50"
                            >
                                <Icon name="rotate-ccw" size={15} />
                            </button>
                        </div>
                    }
                />

                {/* Table */}
                <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                    <div className="flex justify-end border-b border-gray-100 p-5">
                        {!isAdmin && (
                            <button
                                type="button"
                                onClick={openCreateModal}
                                disabled={dataLoading || Boolean(loadError)}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-primary-600"
                            >
                                <Icon name="plus" size={15} />
                                Ajukan Peminjaman
                            </button>
                        )}
                    </div>

                    <div className="flex flex-col gap-3 border-b border-gray-100 p-5 lg:flex-row">
                        {canViewAllAccounts && (
                            <AccountScopeSelect
                                value={dataScope}
                                onChange={(value) => {
                                    setDataScope(value);
                                    setCurrentPage(1);
                                }}
                            />
                        )}

                        <div className="relative flex-1">
                            <Icon
                                name="search"
                                size={17}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                            />
                            <input
                                value={search}
                                onChange={(event) => {
                                    setSearch(event.target.value);
                                    setCurrentPage(1);
                                }}
                                placeholder="Cari nama orang, aset, atau kode..."
                                className={`${inputClass} pl-10`}
                            />
                        </div>

                        <div className="dashboard-mobile-filter-in-search">
                            <select
                                value={typeFilter}
                                onChange={(event) => {
                                    setTypeFilter(event.target.value);
                                    setCurrentPage(1);
                                }}
                                className={`${inputClass} lg:w-48`}
                            >
                                <option>Semua Tipe Aset</option>
                                <option>Barang</option>
                                <option>Ruangan</option>
                            </select>

                            <StatusFilterSelect
                                value={statusFilter}
                                onChange={(value) => {
                                    setStatusFilter(value);
                                    setCurrentPage(1);
                                }}
                                className={`${inputClass} lg:w-48`}
                                allValue="Semua Status"
                            >
                                <option>Semua Status</option>
                                <option>Menunggu Persetujuan</option>
                                <option>Disetujui</option>
                                <option>Tidak Disetujui</option>
                                <option>Dibatalkan</option>
                            </StatusFilterSelect>

                            <button
                                type="button"
                                onClick={resetFilters}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-gray-500 transition hover:bg-gray-50"
                            >
                                <Icon name="rotate-ccw" size={15} />
                                Reset
                            </button>
                        </div>
                    </div>

                    <div className="flex justify-end gap-1 border-b border-gray-100 px-4 py-3">
                        {(['table', 'card'] as const).map((mode) => (
                            <button
                                key={mode}
                                type="button"
                                aria-pressed={viewMode === mode}
                                onClick={() => setViewMode(mode)}
                                className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                                    viewMode === mode
                                        ? 'bg-gray-900 text-white'
                                        : 'text-gray-500 hover:bg-gray-100'
                                }`}
                            >
                                <Icon
                                    name={mode === 'table' ? 'list-checks' : 'layers'}
                                    size={14}
                                />
                                {mode === 'table'
                                    ? 'Tampilan Tabel'
                                    : 'Tampilan Kartu'}
                            </button>
                        ))}
                    </div>

                    {viewMode === 'table' && (
                    <div className="overflow-x-auto">
                        <table className="dashboard-table-sticky-actions w-full min-w-[1000px] text-left">
                            <thead className="bg-gray-50/80">
                                <tr className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                                    <th className="px-5 py-4">Nama Orang</th>
                                    <th className="px-5 py-4">
                                        Aset yang Dipinjam
                                    </th>
                                    <th className="px-5 py-4">Tipe Aset</th>
                                    <th className="px-5 py-4">Tanggal</th>
                                    <th className="px-5 py-4">Jumlah</th>
                                    <th className="px-5 py-4">
                                        Status Persetujuan
                                    </th>
                                    <th className="px-5 py-4 text-center">
                                        QR
                                    </th>
                                    <th className="dashboard-table-action-cell dashboard-table-action-header px-5 py-4 text-center">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-gray-100">
                                {paginatedItems.map((item) => (
                                    <tr
                                        key={item.id}
                                        className="transition hover:bg-gray-50/70"
                                    >
                                        <td className="px-5 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-sm font-semibold text-gray-600">
                                                    {item.borrower
                                                        .split(' ')
                                                        .slice(0, 2)
                                                        .map((word) => word[0])
                                                        .join('')
                                                        .toUpperCase()}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-semibold text-gray-800">
                                                        {item.borrower}
                                                    </p>
                                                    <p className="mt-1 text-xs text-gray-400">
                                                        {item.code}
                                                    </p>
                                                    {dataScope === 'all' &&
                                                        item.isCurrentUser && (
                                                            <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-neutral-500">
                                                                <Icon
                                                                    name="user"
                                                                    size={12}
                                                                />
                                                                Akun saya
                                                            </span>
                                                        )}
                                                </div>
                                            </div>
                                        </td>

                                        <td className="px-5 py-4">
                                            <p className="text-sm font-medium text-gray-700">
                                                {item.asset}
                                            </p>
                                            <p className="mt-1 text-xs text-gray-400">
                                                {item.organization}
                                            </p>
                                        </td>

                                        <td className="px-5 py-4">
                                            <AssetTypeBadge
                                                type={item.assetType}
                                            />
                                        </td>

                                        <td className="px-5 py-4">
                                            <p className="text-xs text-gray-700">
                                                {formatDate(item.borrowDate)}
                                            </p>
                                            <p className="mt-1 text-xs text-gray-400">
                                                s/d{' '}
                                                {formatDate(item.returnDate)}
                                            </p>
                                        </td>

                                        <td className="px-5 py-4 text-sm text-gray-600">
                                            {getBorrowingQuantityLabel(
                                                item.assets,
                                            ) ||
                                                `${item.quantity} ${
                                                    item.assetType === 'Barang'
                                                        ? 'unit'
                                                        : 'ruangan'
                                                }`}
                                        </td>

                                        <td className="px-5 py-4">
                                            <ApprovalStatusBadge
                                                status={item.approvalStatus}
                                            />
                                        </td>

                                        <td className="px-5 py-4 text-center">
                                            <BorrowingQrCode
                                                borrowingId={item.id}
                                                borrowingCode={item.code}
                                            />
                                        </td>

                                        <td className="dashboard-table-action-cell px-5 py-4">
                                            <div className="flex flex-wrap items-center justify-center gap-2">
                                                <CrudActionButton
                                                    label="Detail"
                                                    icon="eye"
                                                    tone="info"
                                                    onClick={() =>
                                                        setDetailItem(item)
                                                    }
                                                />

                                                {item.isCurrentUser !== false &&
                                                    item.approvalStatus ===
                                                    'Menunggu Persetujuan' && (
                                                    <CrudActionButton
                                                        label="Batalkan"
                                                        icon="x"
                                                        tone="danger"
                                                        onClick={() =>
                                                            cancelBorrowing(item)
                                                        }
                                                        disabled={cancellingId === item.id}
                                                    />
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}

                                {dataLoading ? (
                                    <tr>
                                        <td
                                            colSpan={8}
                                            className="px-5 py-16 text-center text-sm text-gray-500"
                                        >
                                            Memuat data peminjaman...
                                        </td>
                                    </tr>
                                ) : paginatedItems.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={8}
                                            className="px-5 py-16 text-center"
                                        >
                                            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
                                                <Icon
                                                    name="inbox"
                                                    size={25}
                                                />
                                            </div>
                                            <p className="mt-3 text-sm font-medium text-gray-700">
                                                {borrowings.length > 0
                                                    ? 'Data peminjaman tidak ditemukan'
                                                    : 'Belum ada pengajuan peminjaman'}
                                            </p>
                                            <p className="mt-1 text-xs text-gray-400">
                                                {borrowings.length > 0
                                                    ? 'Coba ubah kata kunci atau filter pencarian.'
                                                    : isAdmin
                                                      ? 'Belum ada pengajuan peminjaman untuk ditampilkan.'
                                                      : 'Gunakan tombol Ajukan Peminjaman untuk membuat pengajuan pertama.'}
                                            </p>
                                            {borrowings.length > 0 && (
                                                <button
                                                    onClick={resetFilters}
                                                    className="mt-3 text-xs font-medium text-gray-600 underline"
                                                >
                                                    Reset filter
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    )}

                    {viewMode === 'card' && (
                        dataLoading ? (
                            <p className="p-8 text-center text-sm text-gray-500">
                                Memuat data peminjaman...
                            </p>
                        ) : paginatedItems.length === 0 ? (
                            <div className="p-8 text-center">
                                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
                                    <Icon name="inbox" size={25} />
                                </div>
                                <p className="mt-3 text-sm font-medium text-gray-700">
                                    {borrowings.length > 0
                                        ? 'Data peminjaman tidak ditemukan'
                                        : 'Belum ada pengajuan peminjaman'}
                                </p>
                                <p className="mt-1 text-xs text-gray-400">
                                    {borrowings.length > 0
                                        ? 'Coba ubah kata kunci atau filter pencarian.'
                                        : isAdmin
                                          ? 'Belum ada pengajuan peminjaman untuk ditampilkan.'
                                          : 'Gunakan tombol Ajukan Peminjaman untuk membuat pengajuan pertama.'}
                                </p>
                                {borrowings.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={resetFilters}
                                        className="mt-3 text-xs font-medium text-gray-600 underline"
                                    >
                                        Reset filter
                                    </button>
                                )}
                            </div>
                        ) : (
                            <div
                                className={`grid gap-5 p-5 ${getAdaptiveAssetGridClass(paginatedItems.length)}`}
                            >
                                {paginatedItems.map((item) => {
                                    const previewAsset = item.assets?.[0];
                                    const assetCount =
                                        item.assets?.length ?? 0;
                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => setDetailItem(item)}
                                            aria-label={`Buka detail peminjaman ${item.borrower}`}
                                            className={`mobile-compact-card mobile-icon-only-badges group overflow-hidden rounded-2xl border border-neutral-200 bg-white text-left transition duration-200 hover:-translate-y-1 hover:border-neutral-400 hover:shadow-lg ${getAdaptiveAssetCardClass(paginatedItems.length)}`}
                                        >
                                            <div className="mobile-compact-card-image relative h-56 overflow-hidden bg-neutral-100">
                                                <FallbackImage
                                                    src={
                                                        previewAsset?.image ||
                                                        previewAsset?.images?.[0] ||
                                                        ''
                                                    }
                                                    fallback="asset"
                                                    alt={item.asset}
                                                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                                                />
                                                <div className="absolute left-3 top-3">
                                                    <AssetClassificationBadge
                                                        value={
                                                            previewAsset?.type ??
                                                            item.assetType
                                                        }
                                                        iconOnlyOnMobile
                                                    />
                                                </div>
                                                <div className="absolute right-3 top-3">
                                                    <ApprovalStatusBadge
                                                        status={
                                                            item.approvalStatus
                                                        }
                                                        iconOnlyOnMobile
                                                    />
                                                </div>
                                                {assetCount > 1 && (
                                                    <div className="absolute bottom-3 right-3 rounded-lg bg-black/60 px-2.5 py-1.5 text-[11px] font-medium text-white backdrop-blur">
                                                        +{assetCount - 1} aset
                                                    </div>
                                                )}
                                            </div>
                                            <div className="mobile-compact-card-content space-y-3 p-5">
                                                <div>
                                                    <h3 className="mt-1 line-clamp-1 text-base font-bold text-neutral-900">
                                                        {item.borrower}
                                                    </h3>
                                                </div>
                                                <div className="grid grid-cols-2 gap-3 border-y border-neutral-100 py-3">
                                                    <div className="min-w-0">
                                                        <p className="text-[11px] text-neutral-400">
                                                            Aset
                                                        </p>
                                                        <p className="mt-1 line-clamp-2 text-sm font-semibold text-neutral-800">
                                                            {item.asset}
                                                        </p>
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="text-[11px] text-neutral-400">
                                                            Periode
                                                        </p>
                                                        <p className="mt-1 text-xs font-medium text-neutral-700">
                                                            {formatDate(
                                                                item.borrowDate,
                                                            )}{' '}
                                                            -{' '}
                                                            {formatDate(
                                                                item.returnDate,
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        )
                    )}

                    <div className="flex flex-col gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs text-gray-400">
                            Menampilkan{' '}
                            <span className="font-semibold text-gray-700">
                                {filteredItems.length === 0
                                    ? 0
                                    : (currentPage - 1) * perPage + 1}
                                {' - '}
                                {Math.min(
                                    currentPage * perPage,
                                    filteredItems.length,
                                )}
                            </span>{' '}
                            dari{' '}
                            <span className="font-semibold text-gray-700">
                                {filteredItems.length}
                            </span>{' '}
                            data
                        </p>

                        <Pagination
                            page={currentPage}
                            totalPages={totalPages}
                            onChange={setCurrentPage}
                        />
                    </div>
                </section>

            </div>

            {/* Multi-step Create Modal */}
            {modalOpen &&
                !isAdmin &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-950/50 p-2 backdrop-blur-sm sm:p-3"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                requestCloseModal();
                            }
                        }}
                    >
                        <div className="mobile-roomy-dialog flex max-h-[96dvh] w-full max-w-[1800px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                            {/* Modal Header */}
                            <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-3 py-2 md:px-7 md:py-4">
                                <div>
                                    <h2 className="text-base font-semibold text-gray-900 md:text-lg">
                                        Pengajuan Peminjaman
                                    </h2>
                                    <p className="mt-1 text-xs text-gray-400">
                                        Lengkapi tahapan berikut untuk
                                        mengajukan peminjaman aset.
                                    </p>
                                </div>

                                <button
                                    onClick={requestCloseModal}
                                    aria-label="Tutup formulir peminjaman"
                                    className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                                >
                                    <Icon name="x" size={19} />
                                </button>
                            </div>

                            {/* Stepper */}
                            <div className="shrink-0 border-b border-gray-100 px-3 py-2 md:px-7 md:py-4">
                                <div className="flex items-center justify-between">
                                    <p className="text-xs font-medium text-gray-500">
                                        Tahap {currentStep + 1} dari{' '}
                                        {steps.length}
                                    </p>
                                    <p className="text-xs font-semibold text-gray-700">
                                        {Math.round(
                                            (completedSteps.length /
                                                steps.length) *
                                                100,
                                        )}
                                        % selesai
                                    </p>
                                </div>

                                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-100">
                                    <div
                                        className="h-full rounded-full bg-gray-900 transition-all duration-300"
                                        style={{
                                            width: `${
                                                (completedSteps.length /
                                                    steps.length) *
                                                100
                                            }%`,
                                        }}
                                    />
                                </div>

                                <div className="mt-2 grid grid-cols-6 gap-1 md:mt-4 md:gap-1.5">
                                    {steps.map((step, index) => (
                                        <button
                                            type="button"
                                            key={step.title}
                                            onClick={() => {
                                                if (index < currentStep && completedSteps.includes(index)) {
                                                    setCompletedSteps((completed) =>
                                                        completed.filter(
                                                            (stepIndex) =>
                                                                stepIndex < index,
                                                        ),
                                                    );
                                                    setCurrentStep(index);
                                                    setFormError('');
                                                }
                                            }}
                                            disabled={index >= currentStep || !completedSteps.includes(index)}
                                            title={step.title}
                                            aria-label={`${step.title}${completedSteps.includes(index) ? ', selesai' : index === currentStep ? ', tahap aktif' : ', belum dimulai'}`}
                                            className="mobile-stepper-button group flex min-w-0 flex-col items-center gap-1 disabled:cursor-not-allowed"
                                        >
                                            <span
                                                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs transition md:h-8 md:w-8 ${
                                                    index === currentStep
                                                        ? 'bg-gray-900 text-white'
                                                        : completedSteps.includes(index)
                                                          ? 'bg-gray-700 text-white shadow-sm ring-2 ring-gray-200'
                                                          : 'bg-gray-100 text-gray-400'
                                                }`}
                                            >
                                                {completedSteps.includes(index) ? (
                                                    <Icon
                                                        name="check"
                                                        size={16}
                                                        strokeWidth={3}
                                                    />
                                                ) : (
                                                    <Icon
                                                        name={step.icon}
                                                        size={15}
                                                    />
                                                )}
                                            </span>

                                            <span
                                                className={`hidden text-center text-[10px] leading-tight md:block ${
                                                    index === currentStep
                                                        ? 'font-semibold text-gray-900'
                                                        : 'text-gray-400'
                                                }`}
                                            >
                                                {step.title}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Form Content */}
                            <form
                                onSubmit={handleSubmit}
                                className="flex min-h-0 flex-1 flex-col"
                            >
                                {formError && (
                                    <div className="shrink-0 px-3 pt-2 md:px-7 md:pt-4">
                                        <div
                                            role="alert"
                                            className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
                                        >
                                            <Icon
                                                name="alert-circle"
                                                size={17}
                                                className="mt-0.5 shrink-0 text-amber-700"
                                            />
                                            <div>
                                                <p>{formError}</p>
                                                {formError.includes(
                                                    'sudah dialokasikan',
                                                ) && (
                                                    <div className="mt-2 flex flex-wrap gap-3 text-xs font-semibold">
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setCurrentStep(0);
                                                                setFormError('');
                                                            }}
                                                            className="underline underline-offset-2"
                                                        >
                                                            Ubah aset/jumlah
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setCurrentStep(3);
                                                                setFormError('');
                                                            }}
                                                            className="underline underline-offset-2"
                                                        >
                                                            Ubah jadwal
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto px-3 py-2 md:px-7 md:py-6">
                                    <div className="mb-5 flex items-start gap-2 rounded-xl bg-gray-50 px-2.5 py-2 md:gap-3 md:px-3.5 md:py-3">
                                        <Icon
                                            name="info"
                                            size={16}
                                            className="mt-0.5 shrink-0 text-gray-600"
                                        />
                                        <div className="min-w-0">
                                            <p className="text-[11px] font-semibold leading-tight text-gray-800 md:text-xs">
                                                Langkah {currentStep + 1}:{' '}
                                                {steps[currentStep].description}
                                            </p>
                                            {currentStep < steps.length - 1 ? (
                                                <p className="mt-1 hidden text-[11px] text-gray-600 md:block">
                                                    Berikutnya:{' '}
                                                    {steps[currentStep + 1].title}.
                                                </p>
                                            ) : (
                                                <p className="mt-1 hidden text-[11px] text-gray-600 md:block">
                                                    Pengajuan baru diproses
                                                    setelah Anda memilih Kirim
                                                    Pengajuan.
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    {renderStepContent()}
                                </div>

                                {/* Footer Navigation */}
                                <div className="flex shrink-0 items-center justify-between gap-2 border-t border-gray-100 bg-white px-3 py-2 md:gap-3 md:px-7 md:py-4">
                                    <button
                                        type="button"
                                        onClick={
                                            currentStep === 0
                                                ? requestCloseModal
                                                : goPrevious
                                        }
                                        className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-xs font-medium text-gray-600 transition hover:bg-gray-50 md:px-4 md:py-2.5 md:text-sm"
                                    >
                                        {currentStep === 0 ? (
                                            <>
                                                <Icon name="x" size={16} />
                                                Batal
                                            </>
                                        ) : (
                                            <>
                                                <Icon
                                                    name="chevron-left"
                                                    size={16}
                                                />
                                                Kembali
                                            </>
                                        )}
                                    </button>

                                    {currentStep < steps.length - 1 ? (
                                        <button
                                            type="button"
                                            onClick={goNext}
                                            className="inline-flex items-center gap-2 rounded-xl bg-primary-500 px-3 py-2 text-xs font-medium text-white transition hover:bg-primary-600 md:px-5 md:py-2.5 md:text-sm"
                                        >
                                            Selanjutnya
                                            <Icon
                                                name="chevron-right"
                                                size={16}
                                            />
                                        </button>
                                    ) : (
                                        <button
                                            type="submit"
                                            disabled={
                                                submitting ||
                                                availabilityCheck.state ===
                                                    'loading' ||
                                                hasAvailabilityConflict
                                            }
                                            className="inline-flex items-center gap-2 rounded-xl bg-primary-500 px-3 py-2 text-xs font-medium text-white transition hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50 md:px-5 md:py-2.5 md:text-sm"
                                        >
                                            <Icon name="send" size={16} />
                                            {submitting
                                                ? 'Mengirim...'
                                                : availabilityCheck.state ===
                                                    'loading'
                                                  ? 'Memeriksa stok...'
                                                  : 'Kirim Pengajuan'}
                                        </button>
                                    )}
                                </div>
                            </form>
                        </div>
                    </div>,
                    document.body,
                )}

            {modalOpen &&
                closeConfirmationOpen &&
                createPortal(
                    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-gray-950/60 p-4 backdrop-blur-sm">
                        <section
                            role="alertdialog"
                            aria-modal="true"
                            aria-labelledby="cancel-borrowing-title"
                            aria-describedby="cancel-borrowing-description"
                            className="mobile-confirmation-dialog w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
                        >
                            <h2
                                id="cancel-borrowing-title"
                                className="text-lg font-semibold text-gray-900"
                            >
                                Batalkan pengajuan?
                            </h2>
                            <p
                                id="cancel-borrowing-description"
                                className="mt-2 text-sm leading-6 text-gray-600"
                            >
                                Apakah Anda yakin ingin keluar dari formulir
                                pengajuan? Data yang sudah diisi akan hilang.
                            </p>
                            <div className="mobile-confirmation-actions mt-6 flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setCloseConfirmationOpen(false)
                                    }
                                    className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                                >
                                    <Icon name="pencil" size={15} />
                                    Tidak, lanjut mengisi
                                </button>
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
                                >
                                    <Icon name="x-circle" size={15} />
                                    Ya, batalkan
                                </button>
                            </div>
                        </section>
                    </div>,
                    document.body,
                )}

            {/* Detail Modal */}
            {detailItem &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-950/40 p-4 backdrop-blur-sm"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setDetailItem(null);
                            }
                        }}
                    >
                        <div className="mobile-standard-detail-dialog flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                            <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-5 py-4 sm:px-7">
                                <div>
                                    <h2 className="text-lg font-bold text-gray-900">
                                        Detail Peminjaman
                                    </h2>
                                    <p className="mt-1 text-xs text-gray-500">
                                        {detailItem.code}
                                    </p>
                                </div>

                                <button
                                    onClick={() => setDetailItem(null)}
                                    aria-label="Tutup detail peminjaman"
                                    className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
                                >
                                    <Icon name="x" size={19} />
                                </button>
                            </div>

                            <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5 sm:p-7">
                                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-gray-50 p-4">
                                    <div>
                                        <p className="text-xs text-gray-400">
                                            Status Persetujuan
                                        </p>
                                        <div className="mt-2">
                                            <ApprovalStatusBadge
                                                status={
                                                    detailItem.approvalStatus
                                                }
                                            />
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <div className="text-right">
                                            <p className="text-xs text-gray-400">
                                                Tanggal Pengajuan
                                            </p>
                                            <p className="mt-1 text-sm font-medium text-gray-700">
                                                {formatDate(
                                                    detailItem.submittedAt,
                                                )}
                                            </p>
                                        </div>
                                        <BorrowingQrCode
                                            borrowingId={detailItem.id}
                                            borrowingCode={detailItem.code}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <div className="rounded-xl border border-gray-100 p-4">
                                        <p className="text-xs text-gray-400">
                                            Peminjam
                                        </p>
                                        <p className="mt-1 text-sm font-semibold text-gray-900">
                                            {detailItem.borrower}
                                        </p>
                                        <p className="mt-1 text-xs text-gray-500">
                                            NIM / NIP: {detailItem.identity || '-'}
                                        </p>
                                    </div>
                                    <DetailDisclosure title="Data peminjam">
                                    <div className="grid grid-cols-2 gap-4">
                                        <DetailItem
                                            label="Jenis Peminjam"
                                            value={detailItem.borrowerType}
                                        />
                                        <DetailItem
                                            label="Organisasi"
                                            value={detailItem.organization}
                                        />
                                        <DetailItem
                                            label="Nomor HP"
                                            value={detailItem.phone}
                                        />
                                        <DetailItem
                                            label="Email"
                                            value={detailItem.email}
                                        />
                                        <DetailItem
                                            label="Fakultas / Instansi"
                                            value={detailItem.faculty}
                                        />
                                        <DetailItem
                                            label="Program Studi"
                                            value={detailItem.studyProgram}
                                        />
                                        <DetailItem
                                            label="Jabatan"
                                            value={detailItem.position}
                                        />
                                        <DetailItem
                                            label="Alamat"
                                            value={detailItem.address}
                                        />
                                    </div>
                                    </DetailDisclosure>
                                </div>

                                <section className="min-w-0 space-y-4">
                                    <h3 className="border-b border-gray-100 pb-2 text-sm font-bold text-gray-900">
                                        Aset yang diajukan
                                    </h3>
                                    <div className="space-y-2 rounded-xl border border-gray-100 p-4">
                                        {detailItem.assets?.length ? (
                                            detailItem.assets.map((asset) => (
                                                <div
                                                    key={asset.id}
                                                    className="flex items-start justify-between gap-3 text-sm"
                                                >
                                                    <span className="font-medium text-gray-800">
                                                        {asset.name}
                                                    </span>
                                                    <span className="shrink-0 text-xs text-gray-500">
                                                        {asset.type} · {asset.quantity}{' '}
                                                        {asset.type === 'Barang'
                                                            ? 'unit'
                                                            : 'ruangan'}
                                                    </span>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="flex items-center justify-between gap-3 text-sm">
                                                <span className="font-medium text-gray-800">
                                                    {detailItem.asset}
                                                </span>
                                                <span className="shrink-0 text-xs text-gray-500">
                                                    {detailItem.assetType} ·{' '}
                                                    {detailItem.quantity}{' '}
                                                    {detailItem.assetType ===
                                                    'Barang'
                                                        ? 'unit'
                                                        : 'ruangan'}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                    <DetailDisclosure title="Rincian aset">
                                    <div className="space-y-3">
                                        {detailItem.assets?.length ? (
                                            detailItem.assets.map((asset) => (
                                                <div
                                                    key={asset.id}
                                                    className="flex min-w-0 flex-col gap-3 rounded-xl border border-gray-100 p-3 sm:flex-row sm:items-start"
                                                >
                                                    <FallbackImage
                                                        src={asset.image}
                                                        fallback="asset"
                                                        alt={asset.name}
                                                        className="h-28 w-full shrink-0 rounded-lg bg-gray-100 object-cover sm:h-24 sm:w-28"
                                                    />
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                                                            <p className="min-w-0 break-words text-sm font-semibold text-gray-900">
                                                                {asset.name}
                                                            </p>
                                                            <span className="shrink-0 rounded-full bg-gray-50 px-2.5 py-1 text-xs font-semibold text-gray-700">
                                                                {asset.quantity}{' '}
                                                                {asset.type ===
                                                                'Barang'
                                                                    ? 'unit'
                                                                    : 'ruangan'}
                                                            </span>
                                                        </div>
                                                        <p className="mt-1 break-all text-xs text-gray-500">
                                                            {asset.code} ·{' '}
                                                            {asset.type}
                                                        </p>
                                                        <p className="mt-1 break-words text-xs text-gray-600">
                                                            Lokasi:{' '}
                                                            {asset.location ||
                                                                'Lokasi tidak tersedia'}
                                                        </p>
                                                        <div className="mt-2 flex min-w-0 flex-wrap items-center gap-2">
                                                            <StatusBadge
                                                                status={
                                                                    asset.condition
                                                                }
                                                            />
                                                            <span className="text-xs text-gray-500">
                                                                Tersedia saat
                                                                pengajuan:{' '}
                                                                {
                                                                    asset.availableQuantity
                                                                }
                                                            </span>
                                                        </div>
                                                        {asset.summary && (
                                                            <p className="mt-2 break-words text-xs leading-5 text-gray-500">
                                                                {asset.summary}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <p className="text-sm text-gray-700">
                                                {detailItem.asset}
                                            </p>
                                        )}
                                    </div>
                                    </DetailDisclosure>
                                </section>

                                <section className="space-y-4">
                                    <h3 className="border-b border-gray-100 pb-2 text-sm font-bold text-gray-900">
                                        Periode peminjaman
                                    </h3>
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <DetailItem
                                            label="Tanggal mulai"
                                            value={`${formatDate(detailItem.borrowDate)}, ${detailItem.startTime}`}
                                        />
                                        <DetailItem
                                            label="Tanggal selesai"
                                            value={`${formatDate(detailItem.endDate)}, ${detailItem.endTime}`}
                                        />
                                    </div>
                                    <DetailDisclosure title="Kegiatan dan detail jadwal">
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <DetailItem
                                            label="Kategori peminjaman"
                                            value={detailItem.borrowingCategory}
                                        />
                                        <DetailItem
                                            label="Lokasi penggunaan"
                                            value={detailItem.usageLocation}
                                        />
                                        <DetailItem
                                            label="Nama kegiatan"
                                            value={detailItem.activityName}
                                        />
                                        <DetailItem
                                            label="Jabatan dalam kegiatan"
                                            value={detailItem.activityPosition}
                                        />
                                        <DetailItem
                                            label="Penanggung jawab"
                                            value={detailItem.responsiblePerson}
                                        />
                                        <DetailItem
                                            label="Nomor penanggung jawab"
                                            value={detailItem.responsiblePhone}
                                        />
                                        <DetailItem
                                            label="Jumlah peserta"
                                            value={detailItem.participantCount}
                                        />
                                    </div>
                                    <Field label="Tujuan peminjaman">
                                        <p className="leading-6 font-normal text-gray-700">
                                            {detailItem.purpose || '-'}
                                        </p>
                                    </Field>
                                    <Field label="Catatan tambahan">
                                        <p className="leading-6 font-normal text-gray-700">
                                            {detailItem.notes || '-'}
                                        </p>
                                    </Field>
                                    </DetailDisclosure>
                                </section>

                                {Object.entries(detailItem.documents).length >
                                    0 && (
                                    <DetailDisclosure title="Dokumen pendukung">
                                        <div className="flex flex-wrap gap-2">
                                            {Object.entries(
                                                detailItem.documents,
                                            ).map(([name, path]) => (
                                                <a
                                                    key={name}
                                                    href={path}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                                                >
                                                    {name}
                                                </a>
                                            ))}
                                        </div>
                                    </DetailDisclosure>
                                )}

                                {detailItem.reviewedAt && (
                                    <DetailDisclosure title="Riwayat pengajuan">
                                        <DetailItem
                                            label="Tanggal keputusan"
                                            value={formatDate(detailItem.reviewedAt)}
                                        />
                                    </DetailDisclosure>
                                )}
                            </div>
                            {detailItem.approvalStatus ===
                                'Menunggu Persetujuan' &&
                                detailItem.isCurrentUser !== false && (
                                    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-gray-100 p-4 sm:px-7">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                cancelBorrowing(detailItem)
                                            }
                                            disabled={cancellingId === detailItem.id}
                                            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                                        >
                                            <Icon name="x-circle" size={15} />
                                            Batalkan Pengajuan
                                        </button>
                                    </div>
                                )}
                        </div>
                    </div>,
                    document.body,
                )}
        </DashboardLayout>
    );
}