import {
    useEffect,
    useMemo,
    useState,
    type ChangeEvent,
    type FormEvent,
    type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import DashboardLayout from '@/components/layouts/DashboardLayout';
import ImageUrlInputList from '@/components/dashboard/ImageUrlInputList';
import Icon from '@/components/Icon';
import AccountScopeSelect from '@/components/dashboard/AccountScopeSelect';
import AssetManagementBanner from '@/components/dashboard/AssetManagementBanner';
import AssetClassificationBadge from '@/components/dashboard/AssetClassificationBadge';
import ImagePreviewModal, {
    type ImagePreviewState,
} from '@/components/dashboard/ImagePreviewModal';
import FallbackImage from '@/components/FallbackImage';
import ModalImageGallery from '@/components/ModalImageGallery';
import DashboardMetricGrid from '@/components/dashboard/DashboardMetricGrid';
import DataViewToggle from '@/components/dashboard/DataViewToggle';
import StatusBadge from '@/components/dashboard/StatusBadge';
import Pagination from '@/components/Pagination';
import {
    managementErrorMessage,
    managementRequest,
} from '@/lib/management-client';
import { usePage } from '@/lib/next-compat';

type BorrowingAsset = {
    id: string;
    code: string;
    name: string;
    type: 'Barang' | 'Ruangan';
    image: string;
    location: string;
    condition: string;
    availableQuantity: number;
    summary: string;
    quantity: number;
};

type ReturnAsset = BorrowingAsset & {
    inspectionCondition?: 'Baik' | 'Rusak Ringan' | 'Rusak Berat';
    inspectionNotes?: string;
    inspectedAt?: string;
    inspectedBy?: string;
    qrProcessedAt?: string;
    qrProcessedBy?: string;
    availableAt?: string;
    availabilityMethod?: 'qr';
};

type OngoingBorrowing = {
    id: string;
    code: string;
    borrower: string;
    identity: string;
    borrowerType: string;
    borrowerPhoto: string;
    phone: string;
    email: string;
    faculty: string;
    studyProgram: string;
    position: string;
    address: string;
    organization: string;
    borrowingCategory: string;
    borrowDate: string;
    dueDate: string;
    purpose: string;
    usageLocation: string;
    participantCount: string;
    activityName: string;
    activityPosition: string;
    responsiblePerson: string;
    responsiblePhone: string;
    assets: BorrowingAsset[];
};

type ReturnRequest = {
    id: string;
    code: string;
    borrowingId: string;
    borrowingCode: string;
    borrower: string;
    identity: string;
    assets: ReturnAsset[];
    photos: string[];
    returnDate: string;
    notes: string;
    submittedAt: string;
    isCurrentUser?: boolean;
};

const pageSize = 8;
const today = new Date().toISOString().slice(0, 10);
const inputClass =
    'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-500 focus:ring-2 focus:ring-neutral-100';

function formatDate(value: string) {
    if (!value) return '-';
    const parsed = new Date(`${value}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return value;
    return parsed.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

function assetSummary(assets: BorrowingAsset[]) {
    return assets
        .map((asset) => `${asset.name} (${asset.quantity})`)
        .join(', ');
}

function inspectionProgress(returnRequest: ReturnRequest) {
    const inspected = returnRequest.assets.filter(
        (asset) => asset.inspectedAt,
    ).length;
    return `${inspected}/${returnRequest.assets.length} aset diperiksa`;
}

function isReturnProcessed(returnRequest: ReturnRequest) {
    return (
        returnRequest.assets.length > 0 &&
        returnRequest.assets.every(
            (asset) => Boolean(asset.qrProcessedAt || asset.availableAt),
        )
    );
}

export default function PengembalianPage() {
    const { auth } = usePage<{
        auth: { user: { role: string } | null };
    }>().props;
    const isAdmin = auth.user?.role === 'admin';
    const canViewAllAccounts =
        auth.user?.role === 'admin' || auth.user?.role === 'pengelola';
    const [borrowings, setBorrowings] = useState<OngoingBorrowing[]>([]);
    const [returns, setReturns] = useState<ReturnRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);
    const [formOpen, setFormOpen] = useState(false);
    const [closeConfirmationOpen, setCloseConfirmationOpen] = useState(false);
    const [borrowingId, setBorrowingId] = useState('');
    const [assetListExpanded, setAssetListExpanded] = useState(true);
    const [borrowingDetailsExpanded, setBorrowingDetailsExpanded] =
        useState(false);
    const [returnDate, setReturnDate] = useState(today);
    const [notes, setNotes] = useState('');
    const [photos, setPhotos] = useState<File[]>([]);
    const [imageUrls, setImageUrls] = useState<string[]>([]);
    const [formError, setFormError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [notice, setNotice] = useState('');
    const [search, setSearch] = useState('');
    const [activeTab, setActiveTab] = useState<'data' | 'history'>('data');
    const [dataScope, setDataScope] = useState<'mine' | 'all'>('mine');
    const [page, setPage] = useState(1);
    const [viewMode, setViewMode] = useState<'table' | 'card'>('card');
    const [imagePreview, setImagePreview] =
        useState<ImagePreviewState | null>(null);
    const [selectedReturn, setSelectedReturn] =
        useState<ReturnRequest | null>(null);

    useEffect(() => {
        let active = true;
        setLoading(true);
        setLoadError('');

        managementRequest<{
            borrowings: OngoingBorrowing[];
            returns: ReturnRequest[];
        }>(`/api/returns${dataScope === 'all' ? '?scope=all' : ''}`)
            .then((result) => {
                if (!active) return;
                setBorrowings(result.borrowings);
                setReturns(result.returns);
            })
            .catch((error: unknown) => {
                if (!active) return;
                setLoadError(managementErrorMessage(error));
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [reloadKey, dataScope]);

    const selectedBorrowing = borrowings.find(
        (borrowing) => borrowing.id === borrowingId,
    );

    const dataReturns = useMemo(
        () => returns.filter((item) => !isReturnProcessed(item)),
        [returns],
    );
    const historyReturns = useMemo(
        () => returns.filter(isReturnProcessed),
        [returns],
    );
    const tabReturns = activeTab === 'data' ? dataReturns : historyReturns;
    const filteredReturns = useMemo(() => {
        const query = search.trim().toLowerCase();
        return tabReturns.filter(
            (item) =>
                !query ||
                [
                    item.code,
                    item.borrowingCode,
                    item.borrower,
                    item.identity,
                    assetSummary(item.assets),
                ]
                    .join(' ')
                    .toLowerCase()
                    .includes(query),
        );
    }, [tabReturns, search]);
    const totalPages = Math.max(
        1,
        Math.ceil(filteredReturns.length / pageSize),
    );
    const visibleReturns = filteredReturns.slice(
        (Math.min(page, totalPages) - 1) * pageSize,
        Math.min(page, totalPages) * pageSize,
    );
    const emptyReturnsMessage = search.trim()
        ? 'Tidak ada data pengembalian yang cocok dengan pencarian.'
        : activeTab === 'data'
          ? 'Belum ada data pengembalian aset yang sedang diproses.'
          : 'Belum ada riwayat pengembalian yang selesai diproses.';
    const pendingReturns = returns.filter(
        (item) => item.assets.some((asset) => !asset.inspectedAt),
    ).length;
    const inspectedAssets = returns.reduce(
        (total, item) =>
            total +
            item.assets.filter((asset) => asset.inspectedAt).length,
        0,
    );
    const metrics = [
        {
            label: 'Pengajuan pengembalian',
            value: returns.length,
            icon: 'clipboard-check' as const,
            description: 'Pengajuan tercatat',
        },
        {
            label: 'Menunggu pemeriksaan',
            value: pendingReturns,
            icon: 'clock' as const,
            description: 'Aset belum diperiksa',
        },
        {
            label: 'Peminjaman aktif',
            value: borrowings.length,
            icon: 'package' as const,
            description: 'Dapat diajukan pengembaliannya',
        },
        {
            label: 'Aset diperiksa',
            value: inspectedAssets,
            icon: 'check-circle' as const,
            description: 'Hasil pemeriksaan tersimpan',
        },
    ];

    function openForm() {
        if (isAdmin) return;

        setBorrowingId(borrowings[0]?.id ?? '');
        setAssetListExpanded(true);
        setBorrowingDetailsExpanded(false);
        setReturnDate(today);
        setNotes('');
        setPhotos([]);
        setImageUrls([]);
        setFormError('');
        setNotice('');
        setCloseConfirmationOpen(false);
        setFormOpen(true);
    }

    function selectReturnTab(tab: 'data' | 'history') {
        setActiveTab(tab);
        setPage(1);
    }

    function handleReturnTabKeyDown(
        event: ReactKeyboardEvent<HTMLButtonElement>,
    ) {
        let nextTab: 'data' | 'history';
        if (event.key === 'Home') {
            nextTab = 'data';
        } else if (event.key === 'End') {
            nextTab = 'history';
        } else if (
            event.key === 'ArrowLeft' ||
            event.key === 'ArrowRight'
        ) {
            nextTab = activeTab === 'data' ? 'history' : 'data';
        } else {
            return;
        }

        event.preventDefault();
        selectReturnTab(nextTab);
        document
            .getElementById(
                nextTab === 'data'
                    ? 'returns-data-tab'
                    : 'returns-history-tab',
            )
            ?.focus();
    }

    function requestCloseForm() {
        if (!submitting) setCloseConfirmationOpen(true);
    }

    function closeForm() {
        setFormOpen(false);
        setCloseConfirmationOpen(false);
        setFormError('');
    }

    function addPhotos(event: ChangeEvent<HTMLInputElement>) {
        const selected = Array.from(event.target.files ?? []);
        if (photos.length + selected.length > 10) {
            setFormError('Maksimal 10 foto dapat diunggah.');
            event.target.value = '';
            return;
        }
        setPhotos((current) => [...current, ...selected]);
        setFormError('');
        event.target.value = '';
    }

    async function submitReturn(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!selectedBorrowing) {
            setFormError('Pilih peminjaman yang akan dikembalikan.');
            return;
        }

        setSubmitting(true);
        setFormError('');
        try {
            const formData = new FormData();
            formData.append('borrowingId', borrowingId);
            formData.append('returnDate', returnDate);
            formData.append('notes', notes);
            formData.append('imageUrls', JSON.stringify(imageUrls));
            photos.forEach((photo) => formData.append('photos', photo));
            await managementRequest<{ returnRequest: ReturnRequest }>(
                '/api/returns',
                {
                    method: 'POST',
                    body: formData,
                },
            );
            setFormOpen(false);
            setCloseConfirmationOpen(false);
            setNotice(
                'Pengajuan tersimpan. Status aset tetap Diproses Pengembalian sampai pengelola memeriksa kondisi dan memproses QR peminjaman.',
            );
            setActiveTab('data');
            setSearch('');
            setPage(1);
            setReloadKey((value) => value + 1);
        } catch (error) {
            setFormError(managementErrorMessage(error));
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <DashboardLayout>
            <div className="w-full min-w-0 space-y-6">
                <AssetManagementBanner
                    title="Pengembalian Aset."
                    description={
                        dataScope === 'all'
                            ? 'Lihat pengembalian semua pengguna. Pengajuan baru tetap dapat dibuat untuk peminjaman akun Anda sendiri.'
                            : 'Ajukan pengembalian untuk aset yang sedang dipinjam. Aset tetap diproses sampai pengelola memeriksa dan menandainya tersedia.'
                    }
                    contextLabel="Data pengembalian"
                    icon="clipboard-check"
                    statusLabel={
                        dataScope === 'all'
                            ? 'Data pengembalian semua pengguna'
                            : 'Data pengembalian akun saya'
                    }
                    metrics={[]}
                />
                <DashboardMetricGrid metrics={metrics} />

                {notice && (
                    <div
                        role="status"
                        className="flex items-start justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
                    >
                        <p>{notice}</p>
                        <button
                            type="button"
                            onClick={() => setNotice('')}
                            className="font-semibold"
                            aria-label="Tutup notifikasi"
                        >
                            Tutup
                        </button>
                    </div>
                )}

                <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
                    <div className="flex flex-col gap-4 border-b border-neutral-100 p-5 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 flex-1">
                            <h2 className="text-base font-semibold text-neutral-900">
                                Pengembalian Aset
                            </h2>
                            <p className="mt-1 break-words text-sm text-neutral-500">
                                {activeTab === 'data'
                                    ? 'Pengajuan yang masih menunggu pemeriksaan atau pemrosesan QR.'
                                    : 'Pengajuan pengembalian yang sudah selesai diproses.'}{' '}
                                {dataScope === 'all'
                                    ? 'Data semua akun.'
                                    : 'Data akun Anda.'}
                            </p>
                        </div>
                        {!isAdmin && (
                            <button
                                type="button"
                                onClick={openForm}
                                disabled={loading || borrowings.length === 0}
                                className="inline-flex h-11 w-48 shrink-0 items-center justify-center self-end whitespace-nowrap rounded-xl bg-primary-500 px-4 text-sm font-semibold text-white transition hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
                            >
                                Ajukan Pengembalian
                            </button>
                        )}
                    </div>

                    <div
                        role="tablist"
                        aria-label="Data pengembalian aset"
                        className="grid grid-cols-2 gap-2 border-b border-neutral-100 px-5 pt-3"
                    >
                        <button
                            id="returns-data-tab"
                            type="button"
                            role="tab"
                            tabIndex={activeTab === 'data' ? 0 : -1}
                            aria-selected={activeTab === 'data'}
                            aria-controls="returns-tab-panel"
                            onClick={() => selectReturnTab('data')}
                            onKeyDown={handleReturnTabKeyDown}
                            className={`inline-flex min-h-11 min-w-0 items-center justify-center gap-2 border-b-2 px-1 text-[11px] font-semibold transition sm:px-3 sm:text-sm ${
                                activeTab === 'data'
                                    ? 'border-primary-500 text-primary-700'
                                    : 'border-transparent text-neutral-500 hover:text-neutral-800'
                            }`}
                        >
                            <span className="truncate">Data Pengembalian Aset</span>
                            <span className="shrink-0 rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-neutral-600 sm:text-xs">
                                {dataReturns.length}
                            </span>
                        </button>
                        <button
                            id="returns-history-tab"
                            type="button"
                            role="tab"
                            tabIndex={activeTab === 'history' ? 0 : -1}
                            aria-selected={activeTab === 'history'}
                            aria-controls="returns-tab-panel"
                            onClick={() => selectReturnTab('history')}
                            onKeyDown={handleReturnTabKeyDown}
                            className={`inline-flex min-h-11 min-w-0 items-center justify-center gap-2 border-b-2 px-1 text-[11px] font-semibold transition sm:px-3 sm:text-sm ${
                                activeTab === 'history'
                                    ? 'border-primary-500 text-primary-700'
                                    : 'border-transparent text-neutral-500 hover:text-neutral-800'
                            }`}
                        >
                            <span className="truncate">Riwayat Pengembalian</span>
                            <span className="shrink-0 rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-neutral-600 sm:text-xs">
                                {historyReturns.length}
                            </span>
                        </button>
                    </div>

                    {formOpen &&
                        !isAdmin &&
                        createPortal(
                            <div
                                className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-2 backdrop-blur-sm sm:p-6"
                                onMouseDown={(event) => {
                                    if (
                                        event.target === event.currentTarget &&
                                        !submitting
                                    ) {
                                        requestCloseForm();
                                    }
                                }}
                            >
                                <form
                                    onSubmit={submitReturn}
                                    className="mobile-roomy-dialog flex min-h-0 max-h-[94vh] w-full max-w-[1600px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
                                >
                                    <div className="flex shrink-0 items-center justify-between border-b border-neutral-100 px-5 py-4 sm:px-7">
                                        <div>
                                            <h3 className="text-lg font-bold text-neutral-900">
                                                Ajukan Pengembalian
                                            </h3>
                                            <p className="mt-1 text-xs text-neutral-500">
                                                Pilih peminjaman yang sudah
                                                disetujui dan dipindai saat
                                                serah-terima. Unggah maksimal
                                                10 foto.
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={requestCloseForm}
                                            disabled={submitting}
                                            className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
                                            aria-label="Tutup form"
                                        >
                                            <Icon name="x" size={19} />
                                        </button>
                                    </div>

                                    <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain p-3 sm:p-7 lg:p-8">
                                        <section className="space-y-3">
                                            <div>
                                                <h4 className="text-sm font-semibold text-neutral-900">
                                                    Pilih peminjaman
                                                </h4>
                                                <p className="mt-1 text-xs text-neutral-500">
                                                    Hanya peminjaman yang
                                                    sudah diserahterimakan
                                                    melalui pemindaian QR yang
                                                    dapat diajukan
                                                    pengembaliannya.
                                                </p>
                                            </div>
                                            <div className="pr-2">
                                                <div className="mobile-two-column-card-grid grid grid-cols-2 gap-3 2xl:grid-cols-3">
                                                    {borrowings.length === 0 ? (
                                                        <p className="col-span-full rounded-xl border border-dashed border-neutral-200 bg-neutral-50 p-4 text-sm text-neutral-500">
                                                            Belum ada peminjaman
                                                            yang sudah
                                                            disetujui dan
                                                            dipindai.
                                                        </p>
                                                    ) : (
                                                        borrowings.map((borrowing) => {
                                                        const selected =
                                                            borrowing.id ===
                                                            borrowingId;
                                                        return (
                                                            <button
                                                                key={borrowing.id}
                                                                type="button"
                                                                aria-pressed={
                                                                    selected
                                                                }
                                                                onClick={() => {
                                                                    setBorrowingId(
                                                                        borrowing.id,
                                                                    );
                                                                    setAssetListExpanded(
                                                                        true,
                                                                    );
                                                                    setBorrowingDetailsExpanded(
                                                                        false,
                                                                    );
                                                                }}
                                                                className={`mobile-compact-card mobile-compact-card-padded rounded-2xl border p-4 text-left transition ${
                                                                    selected
                                                                        ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-500'
                                                                        : 'border-neutral-200 bg-white hover:border-primary-300 hover:bg-primary-50/40'
                                                                }`}
                                                            >
                                                                <div className="flex items-start justify-between gap-3">
                                                                    <div className="min-w-0">
                                                                        <p className="text-xs font-bold text-neutral-900">
                                                                            {
                                                                                borrowing.code
                                                                            }
                                                                        </p>
                                                                        <p className="mt-1 truncate text-sm font-semibold text-neutral-800">
                                                                            {
                                                                                borrowing.borrower
                                                                            }
                                                                        </p>
                                                                    </div>
                                                                    <span
                                                                        className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                                                                            selected
                                                                                ? 'bg-primary-500 text-white'
                                                                                : 'bg-neutral-100 text-neutral-600'
                                                                        }`}
                                                                    >
                                                                        {
                                                                            borrowing.assets
                                                                                .length
                                                                        }{' '}
                                                                        aset
                                                                    </span>
                                                                </div>
                                                                <p className="mt-2 line-clamp-1 text-xs leading-4 text-neutral-600 sm:mt-3 sm:line-clamp-2 sm:leading-5">
                                                                    {assetSummary(
                                                                        borrowing.assets,
                                                                    )}
                                                                </p>
                                                                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-neutral-500 sm:mt-3">
                                                                    <span>
                                                                        Batas kembali:{' '}
                                                                        {formatDate(
                                                                            borrowing.dueDate,
                                                                        )}
                                                                    </span>
                                                                </div>
                                                                <span
                                                                    className={`mt-3 inline-flex items-center gap-1.5 text-xs font-semibold ${
                                                                        selected
                                                                            ? 'text-primary-700'
                                                                            : 'text-neutral-600'
                                                                    }`}
                                                                >
                                                                    <Icon
                                                                        name={
                                                                            selected
                                                                                ? 'check-circle'
                                                                                : 'plus'
                                                                        }
                                                                        size={14}
                                                                    />
                                                                    {selected
                                                                        ? 'Peminjaman dipilih'
                                                                        : 'Pilih aset'}
                                                                </span>
                                                            </button>
                                                        );
                                                        })
                                                    )}
                                                </div>
                                            </div>
                                        </section>

                                        {selectedBorrowing && (
                                            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(300px,0.9fr)]">
                                                <section className="min-w-0 rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5">
                                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                                        <div>
                                                            <h4 className="text-sm font-semibold text-neutral-900">
                                                                Aset dalam
                                                                pengembalian
                                                            </h4>
                                                            <p className="mt-1 text-xs text-neutral-500">
                                                                {
                                                                    selectedBorrowing.code
                                                                }{' '}
                                                                ·{' '}
                                                                {
                                                                    selectedBorrowing.assets
                                                                        .length
                                                                }{' '}
                                                                aset
                                                            </p>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            aria-expanded={
                                                                assetListExpanded
                                                            }
                                                            onClick={() =>
                                                                setAssetListExpanded(
                                                                    (expanded) =>
                                                                        !expanded,
                                                                )
                                                            }
                                                            className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700"
                                                        >
                                                            <Icon
                                                                name={
                                                                    assetListExpanded
                                                                        ? 'eye-off'
                                                                        : 'eye'
                                                                }
                                                                size={14}
                                                            />
                                                            {assetListExpanded
                                                                ? 'Sembunyikan aset'
                                                                : 'Tampilkan aset'}
                                                        </button>
                                                    </div>

                                                    {assetListExpanded ? (
                                                        <div className="mt-4">
                                                            <div className="mobile-two-column-card-grid grid grid-cols-2 items-start gap-3 lg:grid-cols-3">
                                                                {selectedBorrowing.assets.map(
                                                                    (asset) => (
                                                                    <article
                                                                        key={
                                                                            asset.id
                                                                        }
                                                                        className="overflow-hidden rounded-2xl border border-gray-200 bg-white"
                                                                    >
                                                                        <div className="mobile-compact-card-image relative h-28 overflow-hidden bg-gray-100 sm:h-40">
                                                                            <FallbackImage
                                                                                src={
                                                                                    asset.image
                                                                                }
                                                                                fallback="asset"
                                                                                alt={
                                                                                    asset.name
                                                                                }
                                                                                className="h-full w-full object-cover transition duration-500 hover:scale-105"
                                                                            />
                                                                            <AssetClassificationBadge
                                                                                value={asset.type}
                                                                                iconOnlyOnMobile
                                                                                className="absolute top-3 left-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-semibold shadow-sm"
                                                                            />
                                                                            <StatusBadge
                                                                                status="Dipinjam"
                                                                                iconOnlyOnMobile
                                                                                className="absolute top-3 right-3 rounded-full px-2.5 py-1 text-[10px] font-semibold shadow-sm"
                                                                            />
                                                                        </div>
                                                                        <div className="mobile-compact-card-content space-y-2 p-2.5 sm:space-y-3 sm:p-4">
                                                                            <div>
                                                                                <p className="text-[10px] font-medium tracking-wide text-gray-400">
                                                                                    {
                                                                                        asset.code
                                                                                    }
                                                                                </p>
                                                                                <h5 className="mt-1 line-clamp-1 text-sm font-semibold text-gray-900">
                                                                                    {
                                                                                        asset.name
                                                                                    }
                                                                                </h5>
                                                                                <p className="mt-1 line-clamp-1 text-xs leading-4 text-gray-500 sm:line-clamp-2 sm:leading-5">
                                                                                    {
                                                                                        asset.summary
                                                                                    }
                                                                                </p>
                                                                            </div>
                                                                            <div className="grid grid-cols-2 gap-2 rounded-xl bg-gray-50 p-3 text-[10px]">
                                                                                <div className="min-w-0">
                                                                                    <p className="text-gray-400">
                                                                                        Lokasi
                                                                                    </p>
                                                                                    <p className="mt-1 truncate font-medium text-gray-700">
                                                                                        {asset.location ||
                                                                                            'Lokasi tidak tersedia'}
                                                                                    </p>
                                                                                </div>
                                                                                <div>
                                                                                    <p className="text-gray-400">
                                                                                        Kondisi
                                                                                    </p>
                                                                                    <StatusBadge
                                                                                        status={asset.condition}
                                                                                        className="mt-1"
                                                                                    />
                                                                                </div>
                                                                                <div className="col-span-2">
                                                                                    <p className="text-gray-400">
                                                                                        Jumlah dipinjam
                                                                                    </p>
                                                                                    <p className="mt-1 font-medium text-gray-700">
                                                                                        {
                                                                                            asset.quantity
                                                                                        }{' '}
                                                                                        {asset.type ===
                                                                                        'Barang'
                                                                                            ? 'unit'
                                                                                            : 'ruangan'}
                                                                                    </p>
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    </article>
                                                                    ),
                                                                )}
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <p className="mt-4 rounded-xl bg-neutral-50 px-4 py-3 text-xs text-neutral-600">
                                                            {
                                                                selectedBorrowing.assets
                                                                    .length
                                                            }{' '}
                                                            kartu aset
                                                            disembunyikan.
                                                        </p>
                                                    )}
                                                </section>

                                                <div className="space-y-4">
                                                    <label className="block space-y-2">
                                                        <span className="text-sm font-medium text-neutral-700">
                                                            Tanggal pengembalian
                                                        </span>
                                                        <input
                                                            required
                                                            type="date"
                                                            min={
                                                                selectedBorrowing.borrowDate
                                                            }
                                                            value={returnDate}
                                                            onChange={(event) =>
                                                                setReturnDate(
                                                                    event.target
                                                                        .value,
                                                                )
                                                            }
                                                            className={inputClass}
                                                        />
                                                    </label>
                                                    <section className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
                                                        <div className="flex items-center gap-3 border-b border-neutral-100 bg-neutral-50 p-4">
                                                            <FallbackImage
                                                                src={selectedBorrowing.borrowerPhoto}
                                                                fallback="profile"
                                                                alt={`Foto ${selectedBorrowing.borrower}`}
                                                                className="h-14 w-14 shrink-0 rounded-full border border-neutral-200 object-cover"
                                                            />
                                                            <div className="min-w-0">
                                                                <h4 className="truncate text-sm font-semibold text-neutral-900">
                                                                    {selectedBorrowing.borrower}
                                                                </h4>
                                                                <p className="mt-1 text-xs text-neutral-500">
                                                                    {selectedBorrowing.borrowerType || 'Peminjam'} ·{' '}
                                                                    {selectedBorrowing.identity || 'Identitas tidak tersedia'}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <div className="space-y-4 p-4 text-xs">
                                                            <div>
                                                                <h5 className="font-semibold text-neutral-800">
                                                                    Informasi peminjam
                                                                </h5>
                                                                <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-3">
                                                                    <div className="min-w-0">
                                                                        <dt className="text-neutral-500">Telepon</dt>
                                                                        <dd className="mt-1 break-words font-medium text-neutral-800">{selectedBorrowing.phone || '-'}</dd>
                                                                    </div>
                                                                    <div className="min-w-0">
                                                                        <dt className="text-neutral-500">Email</dt>
                                                                        <dd className="mt-1 break-all font-medium text-neutral-800">{selectedBorrowing.email || '-'}</dd>
                                                                    </div>
                                                                    <div className="min-w-0">
                                                                        <dt className="text-neutral-500">Fakultas</dt>
                                                                        <dd className="mt-1 break-words font-medium text-neutral-800">{selectedBorrowing.faculty || '-'}</dd>
                                                                    </div>
                                                                    <div className="min-w-0">
                                                                        <dt className="text-neutral-500">Program studi</dt>
                                                                        <dd className="mt-1 break-words font-medium text-neutral-800">{selectedBorrowing.studyProgram || '-'}</dd>
                                                                    </div>
                                                                    <div className="min-w-0">
                                                                        <dt className="text-neutral-500">Jabatan</dt>
                                                                        <dd className="mt-1 break-words font-medium text-neutral-800">{selectedBorrowing.position || '-'}</dd>
                                                                    </div>
                                                                    <div className="min-w-0">
                                                                        <dt className="text-neutral-500">Organisasi</dt>
                                                                        <dd className="mt-1 break-words font-medium text-neutral-800">{selectedBorrowing.organization || '-'}</dd>
                                                                    </div>
                                                                    <div className="col-span-2 min-w-0">
                                                                        <dt className="text-neutral-500">Alamat</dt>
                                                                        <dd className="mt-1 break-words font-medium text-neutral-800">{selectedBorrowing.address || '-'}</dd>
                                                                    </div>
                                                                </dl>
                                                            </div>
                                                            <div className="border-t border-neutral-100 pt-4">
                                                                <div className="flex items-center justify-between gap-3">
                                                                    <h5 className="font-semibold text-neutral-800">
                                                                        Detail peminjaman
                                                                    </h5>
                                                                    <button
                                                                        type="button"
                                                                        aria-expanded={borrowingDetailsExpanded}
                                                                        onClick={() =>
                                                                            setBorrowingDetailsExpanded(
                                                                                (expanded) =>
                                                                                    !expanded,
                                                                            )
                                                                        }
                                                                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-[11px] font-semibold text-neutral-700 transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700"
                                                                    >
                                                                        <Icon
                                                                            name={
                                                                                borrowingDetailsExpanded
                                                                                    ? 'eye-off'
                                                                                    : 'eye'
                                                                            }
                                                                            size={13}
                                                                        />
                                                                        {borrowingDetailsExpanded
                                                                            ? 'Sembunyikan'
                                                                            : 'Tampilkan'}
                                                                    </button>
                                                                </div>
                                                                {borrowingDetailsExpanded && (
                                                                    <dl
                                                                        id="borrowing-details-content"
                                                                        className="mt-3 grid grid-cols-2 gap-x-3 gap-y-3"
                                                                    >
                                                                    <div>
                                                                        <dt className="text-neutral-500">Tanggal pinjam</dt>
                                                                        <dd className="mt-1 font-medium text-neutral-800">{formatDate(selectedBorrowing.borrowDate)}</dd>
                                                                    </div>
                                                                    <div>
                                                                        <dt className="text-neutral-500">Batas kembali</dt>
                                                                        <dd className="mt-1 font-medium text-neutral-800">{formatDate(selectedBorrowing.dueDate)}</dd>
                                                                    </div>
                                                                    <div>
                                                                        <dt className="text-neutral-500">Kategori</dt>
                                                                        <dd className="mt-1 font-medium text-neutral-800">{selectedBorrowing.borrowingCategory || '-'}</dd>
                                                                    </div>
                                                                    <div>
                                                                        <dt className="text-neutral-500">Jumlah peserta</dt>
                                                                        <dd className="mt-1 font-medium text-neutral-800">{selectedBorrowing.participantCount || '-'}</dd>
                                                                    </div>
                                                                    <div className="col-span-2">
                                                                        <dt className="text-neutral-500">Kegiatan</dt>
                                                                        <dd className="mt-1 break-words font-medium text-neutral-800">{selectedBorrowing.activityName || '-'}</dd>
                                                                    </div>
                                                                    <div className="col-span-2">
                                                                        <dt className="text-neutral-500">Peran dalam kegiatan</dt>
                                                                        <dd className="mt-1 break-words font-medium text-neutral-800">{selectedBorrowing.activityPosition || '-'}</dd>
                                                                    </div>
                                                                    <div className="col-span-2">
                                                                        <dt className="text-neutral-500">Tujuan peminjaman</dt>
                                                                        <dd className="mt-1 break-words font-medium text-neutral-800">{selectedBorrowing.purpose || '-'}</dd>
                                                                    </div>
                                                                    <div className="col-span-2">
                                                                        <dt className="text-neutral-500">Lokasi penggunaan</dt>
                                                                        <dd className="mt-1 break-words font-medium text-neutral-800">{selectedBorrowing.usageLocation || '-'}</dd>
                                                                    </div>
                                                                    <div>
                                                                        <dt className="text-neutral-500">Penanggung jawab</dt>
                                                                        <dd className="mt-1 break-words font-medium text-neutral-800">{selectedBorrowing.responsiblePerson || '-'}</dd>
                                                                    </div>
                                                                    <div>
                                                                        <dt className="text-neutral-500">Telepon penanggung jawab</dt>
                                                                        <dd className="mt-1 break-words font-medium text-neutral-800">{selectedBorrowing.responsiblePhone || '-'}</dd>
                                                                    </div>
                                                                    </dl>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </section>
                                                </div>
                                            </div>
                                        )}

                                        <label className="block space-y-2">
                                            <span className="text-sm font-medium text-neutral-700">
                                                Foto bukti pengembalian (Opsional)
                                            </span>
                                            <input
                                                type="file"
                                                accept="image/jpeg,image/png,image/webp"
                                                multiple
                                                onChange={addPhotos}
                                                className={`${inputClass} file:mr-3 file:rounded-lg file:border-0 file:bg-neutral-100 file:px-3 file:py-2 file:text-xs file:font-semibold`}
                                            />
                                            <span className="block text-xs text-neutral-500">
                                                Boleh dikosongkan. JPG, PNG, atau WEBP; maksimal 10
                                                foto, 5 MB per foto.
                                            </span>
                                        </label>
                                        <ImageUrlInputList
                                            value={imageUrls}
                                            max={10}
                                            onChange={setImageUrls}
                                        />
                                        {photos.length > 0 && (
                                            <ul className="space-y-2">
                                                {photos.map((photo, index) => (
                                                    <li
                                                        key={`${photo.name}-${photo.lastModified}-${index}`}
                                                        className="flex items-center justify-between gap-3 rounded-lg border border-neutral-200 px-3 py-2 text-xs"
                                                    >
                                                        <span className="truncate text-neutral-700">
                                                            {photo.name}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setPhotos(
                                                                    (current) =>
                                                                        current.filter(
                                                                            (_, photoIndex) =>
                                                                                photoIndex !==
                                                                                index,
                                                                        ),
                                                                )
                                                            }
                                                            className="shrink-0 font-semibold text-neutral-600 underline"
                                                        >
                                                            Hapus
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}

                                        <label className="block space-y-2">
                                            <span className="text-sm font-medium text-neutral-700">
                                                Catatan (opsional)
                                            </span>
                                            <textarea
                                                maxLength={2000}
                                                rows={3}
                                                value={notes}
                                                onChange={(event) =>
                                                    setNotes(event.target.value)
                                                }
                                                placeholder="Tambahkan catatan untuk pengelola"
                                                className={inputClass}
                                            />
                                        </label>

                                        {formError && (
                                            <p
                                                role="alert"
                                                className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
                                            >
                                                {formError}
                                            </p>
                                        )}
                                    </div>
                                    <div className="flex shrink-0 flex-wrap justify-end gap-3 border-t border-neutral-100 px-5 py-4 sm:px-7">
                                        <button
                                            type="button"
                                            onClick={requestCloseForm}
                                            disabled={submitting}
                                            className="rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
                                        >
                                            Batal
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={
                                                submitting ||
                                                !selectedBorrowing
                                            }
                                            className="rounded-xl bg-primary-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            {submitting
                                                ? 'Mengirim...'
                                                : 'Kirim Pengembalian'}
                                        </button>
                                    </div>
                                </form>
                            </div>,
                            document.body,
                        )}

                    {formOpen &&
                        !isAdmin &&
                        closeConfirmationOpen &&
                        createPortal(
                            <div className="fixed inset-0 z-[120] flex items-center justify-center bg-neutral-950/60 p-4 backdrop-blur-sm">
                                <section
                                    role="alertdialog"
                                    aria-modal="true"
                                    aria-labelledby="cancel-return-title"
                                    aria-describedby="cancel-return-description"
                                    className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
                                >
                                    <h2
                                        id="cancel-return-title"
                                        className="text-lg font-semibold text-neutral-900"
                                    >
                                        Batalkan pengajuan pengembalian?
                                    </h2>
                                    <p
                                        id="cancel-return-description"
                                        className="mt-2 text-sm leading-6 text-neutral-600"
                                    >
                                        Apakah Anda yakin ingin keluar dari
                                        formulir pengembalian? Data yang sudah
                                        diisi akan hilang.
                                    </p>
                                    <div className="mt-6 flex justify-end gap-3">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setCloseConfirmationOpen(false)
                                            }
                                            className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 px-4 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50"
                                        >
                                            <Icon name="pencil" size={15} />
                                            Tidak, lanjut mengisi
                                        </button>
                                        <button
                                            type="button"
                                            onClick={closeForm}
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

                    <div
                        id="returns-tab-panel"
                        role="tabpanel"
                        tabIndex={0}
                        aria-labelledby={
                            activeTab === 'data'
                                ? 'returns-data-tab'
                                : 'returns-history-tab'
                        }
                    >
                    <div className="flex flex-col gap-3 p-5 sm:flex-row">
                        {canViewAllAccounts && (
                            <AccountScopeSelect
                                value={dataScope}
                                onChange={(value) => {
                                    setDataScope(value);
                                    setPage(1);
                                }}
                            />
                        )}
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => {
                                setSearch(event.target.value);
                                setPage(1);
                            }}
                            placeholder="Cari kode, peminjam, atau aset"
                            className={`${inputClass} sm:max-w-sm`}
                        />
                    </div>

                    {loadError && (
                        <div
                            role="alert"
                            className="mx-5 mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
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

                    <DataViewToggle
                        value={viewMode}
                        onChange={setViewMode}
                    />
                    {viewMode === 'table' ? (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[850px] text-left">
                            <thead className="bg-neutral-50">
                                <tr className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                                    <th className="px-5 py-3">Pengembalian</th>
                                    <th className="px-5 py-3">Peminjam</th>
                                    <th className="px-5 py-3">Aset</th>
                                    <th className="px-5 py-3">Tanggal</th>
                                    <th className="px-5 py-3">
                                        Pemeriksaan Kondisi
                                    </th>
                                    <th className="px-5 py-3">Foto</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-100">
                                {loading ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="px-5 py-12 text-center text-sm text-neutral-500"
                                        >
                                            Memuat data pengembalian...
                                        </td>
                                    </tr>
                                ) : visibleReturns.length ? (
                                    visibleReturns.map((item) => (
                                        <tr key={item.id}>
                                            <td className="px-5 py-4">
                                                <p className="text-sm font-semibold text-neutral-900">
                                                    {item.code}
                                                </p>
                                                <p className="mt-1 text-xs text-neutral-500">
                                                    Peminjaman {item.borrowingCode}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4">
                                                <p className="text-sm font-medium text-neutral-800">
                                                    {item.borrower}
                                                </p>
                                                <p className="mt-1 text-xs text-neutral-500">
                                                    {item.identity}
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
                                            </td>
                                            <td className="max-w-sm px-5 py-4 text-sm text-neutral-700">
                                                {assetSummary(item.assets)}
                                            </td>
                                            <td className="px-5 py-4 text-sm text-neutral-700">
                                                {formatDate(item.returnDate)}
                                            </td>
                                            <td className="px-5 py-4 text-xs text-neutral-600">
                                                {inspectionProgress(item)}
                                            </td>
                                            <td className="px-5 py-4">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setSelectedReturn(item)
                                                    }
                                                    className="text-xs font-semibold text-neutral-700 underline"
                                                >
                                                    Detail ({item.photos.length}{' '}
                                                    foto)
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="px-5 py-12 text-center text-sm text-neutral-500"
                                        >
                                            {emptyReturnsMessage}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    ) : (
                        <div className="grid gap-3 p-5 sm:grid-cols-2">
                            {loading ? (
                                <p className="col-span-full py-10 text-center text-sm text-neutral-500">
                                    Memuat data pengembalian...
                                </p>
                            ) : visibleReturns.length ? (
                                visibleReturns.map((item) => (
                                    <article
                                        key={item.id}
                                        className="space-y-4 rounded-xl border border-neutral-200 p-4"
                                    >
                                        <div className="relative h-32 overflow-hidden rounded-lg bg-neutral-100 sm:h-40">
                                            <FallbackImage
                                                src={item.assets[0]?.image ?? ''}
                                                fallback="asset"
                                                alt={
                                                    item.assets[0]?.name ??
                                                    'Foto aset pengembalian'
                                                }
                                                className="h-full w-full object-cover"
                                            />
                                            {item.assets.length > 1 && (
                                                <span className="absolute bottom-2 right-2 rounded-lg bg-black/60 px-2 py-1 text-[11px] font-medium text-white backdrop-blur">
                                                    {item.assets.length} aset
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <p className="font-semibold text-neutral-900">
                                                    {item.code}
                                                </p>
                                                <p className="mt-1 text-xs text-neutral-500">
                                                    Peminjaman {item.borrowingCode}
                                                </p>
                                            </div>
                                            <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs text-neutral-600">
                                                {inspectionProgress(item)}
                                            </span>
                                        </div>
                                        <div className="grid gap-3 text-sm sm:grid-cols-2">
                                            <div>
                                                <p className="text-xs text-neutral-500">Peminjam</p>
                                                <p className="mt-1 font-medium text-neutral-900">
                                                    {item.borrower}
                                                </p>
                                                <p className="text-xs text-neutral-500">
                                                    {item.identity}
                                                </p>
                                                {dataScope === 'all' && item.isCurrentUser && (
                                                    <span className="mt-1 inline-flex items-center gap-1 text-[11px] text-neutral-500">
                                                        <Icon name="user" size={12} />
                                                        Akun saya
                                                    </span>
                                                )}
                                            </div>
                                            <div>
                                                <p className="text-xs text-neutral-500">Tanggal pengembalian</p>
                                                <p className="mt-1 font-medium text-neutral-900">
                                                    {formatDate(item.returnDate)}
                                                </p>
                                            </div>
                                            <div className="sm:col-span-2">
                                                <p className="text-xs text-neutral-500">Aset</p>
                                                <p className="mt-1 text-sm text-neutral-800">
                                                    {assetSummary(item.assets)}
                                                </p>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedReturn(item)}
                                            className="inline-flex items-center gap-2 border-t border-neutral-100 pt-3 text-xs font-semibold text-neutral-700 hover:text-neutral-950"
                                        >
                                            <Icon name="image" size={14} />
                                            Lihat detail dan foto ({item.photos.length})
                                        </button>
                                    </article>
                                ))
                            ) : (
                                <p className="col-span-full py-10 text-center text-sm text-neutral-500">
                                    {emptyReturnsMessage}
                                </p>
                            )}
                        </div>
                    )}

                    <div className="flex flex-col gap-3 border-t border-neutral-100 px-5 py-4 text-sm text-neutral-500 sm:flex-row sm:items-center sm:justify-between">
                        <p>
                            Menampilkan{' '}
                            {filteredReturns.length
                                ? (Math.min(page, totalPages) - 1) * pageSize + 1
                                : 0}
                            –
                            {Math.min(page, totalPages) * pageSize} dari{' '}
                            {filteredReturns.length} data
                        </p>
                        <Pagination
                            page={Math.min(page, totalPages)}
                            totalPages={totalPages}
                            onChange={setPage}
                        />
                    </div>
                    </div>
                </section>
            </div>
            {selectedReturn &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-6"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setSelectedReturn(null);
                            }
                        }}
                    >
                        <div className="mobile-standard-detail-dialog flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                            <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4 sm:px-7">
                                <div>
                                    <h2 className="text-lg font-bold text-neutral-900">
                                        Detail Pengembalian
                                    </h2>
                                    <p className="mt-1 text-xs text-neutral-500">
                                        {selectedReturn.code} · Peminjaman{' '}
                                        {selectedReturn.borrowingCode}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setSelectedReturn(null)}
                                    aria-label="Tutup detail pengembalian"
                                >
                                    <Icon name="close" size={18} />
                                </button>
                            </div>
                            <div className="grid gap-5 overflow-y-auto p-5 sm:p-7 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
                                <ModalImageGallery
                                    images={selectedReturn.photos}
                                    label="Foto Bukti Pengembalian"
                                    altText="Bukti pengembalian"
                                    fallback="content"
                                    onImageClick={(index) =>
                                        setImagePreview({
                                            images: selectedReturn.photos,
                                            index,
                                            entityName: 'Bukti pengembalian',
                                        })
                                    }
                                />
                                <div className="space-y-5">
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div>
                                            <p className="text-xs text-neutral-500">
                                                Peminjam
                                            </p>
                                            <p className="mt-1 text-sm font-semibold text-neutral-900">
                                                {selectedReturn.borrower}
                                            </p>
                                            <p className="mt-1 text-xs text-neutral-500">
                                                {selectedReturn.identity}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-neutral-500">
                                                Tanggal pengembalian
                                            </p>
                                            <p className="mt-1 text-sm font-semibold text-neutral-900">
                                                {formatDate(
                                                    selectedReturn.returnDate,
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                    <section>
                                        <h3 className="text-sm font-semibold text-neutral-900">
                                            Aset
                                        </h3>
                                        <ul className="mt-3 divide-y divide-neutral-200 rounded-xl border border-neutral-200 px-4">
                                            {selectedReturn.assets.map(
                                                (asset) => (
                                                    <li
                                                        key={asset.id}
                                                        className="flex flex-wrap items-center justify-between gap-3 py-3"
                                                    >
                                                        <div className="min-w-0 flex-1">
                                                            <p className="text-sm font-medium text-neutral-900">
                                                                {asset.name}
                                                            </p>
                                                            <p className="mt-1 text-xs text-neutral-500">
                                                                {asset.code} ·{' '}
                                                                {asset.type} ·{' '}
                                                                {asset.location ||
                                                                    'Lokasi tidak tersedia'}
                                                            </p>
                                                            <p className="mt-1 text-xs text-neutral-500">
                                                                Pemeriksaan
                                                                kondisi:{' '}
                                                                {asset.inspectionCondition ??
                                                                    'Menunggu'}{' '}
                                                                {asset.inspectedAt
                                                                    ? `(${formatDate(asset.inspectedAt)})`
                                                                    : ''}
                                                            </p>
                                                            {asset.inspectionNotes && (
                                                                <p className="mt-1 text-xs text-neutral-600">
                                                                    Catatan
                                                                    pemeriksaan:{' '}
                                                                    {asset.inspectionNotes}
                                                                </p>
                                                            )}
                                                            {(asset.qrProcessedAt ||
                                                                asset.availableAt) && (
                                                                <p className="mt-1 text-xs text-neutral-500">
                                                                    Diproses
                                                                    melalui QR{' '}
                                                                    {formatDate(
                                                                        asset.qrProcessedAt ??
                                                                            asset.availableAt ??
                                                                            '',
                                                                    )}{' '}
                                                                    ·{' '}
                                                                    {asset.availableAt
                                                                        ? 'Tersedia'
                                                                        : 'Masuk Maintenance'}
                                                                </p>
                                                            )}
                                                        </div>
                                                        <div className="flex flex-col items-start gap-2 sm:items-end">
                                                            <StatusBadge
                                                                status={
                                                                    asset.availableAt
                                                                        ? 'Tersedia'
                                                                        : asset.qrProcessedAt
                                                                          ? 'Maintenance'
                                                                        : 'Diproses Pengembalian'
                                                                }
                                                            />
                                                            <span className="text-xs text-neutral-600">
                                                                Jumlah{' '}
                                                                {asset.quantity}
                                                            </span>
                                                        </div>
                                                    </li>
                                                ),
                                            )}
                                        </ul>
                                    </section>
                                    {selectedReturn.notes && (
                                        <section>
                                            <h3 className="text-sm font-semibold text-neutral-900">
                                                Catatan peminjam
                                            </h3>
                                            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-neutral-600">
                                                {selectedReturn.notes}
                                            </p>
                                        </section>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>,
                    document.body,
                )}
            {imagePreview &&
                createPortal(
                    <ImagePreviewModal
                        preview={imagePreview}
                        heading="Preview Foto Pengembalian"
                        onClose={() => setImagePreview(null)}
                        onIndexChange={(index) =>
                            setImagePreview((current) =>
                                current ? { ...current, index } : current,
                            )
                        }
                    />,
                    document.body,
                )}
        </DashboardLayout>
    );
}
