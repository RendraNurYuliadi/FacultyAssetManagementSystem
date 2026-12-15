import {
    useCallback,
    useEffect,
    useState,
    type FormEvent,
} from 'react';
import { Head } from '@/lib/next-compat';
import DashboardLayout from '../../../components/layouts/DashboardLayout';
import DashboardPageBanner from '../../../components/dashboard/DashboardPageBanner';
import DashboardMetricGrid from '../../../components/dashboard/DashboardMetricGrid';
import ConfirmDeleteDialog from '../../../components/dashboard/ConfirmDeleteDialog';
import CrudDetailDialog from '../../../components/dashboard/CrudDetailDialog';
import CrudActionButton from '../../../components/dashboard/CrudActionButton';
import FallbackImage from '../../../components/FallbackImage';
import Icon from '../../../components/Icon';
import Pagination from '../../../components/Pagination';
import {
    managementErrorMessage,
    managementRequest,
} from '../../../lib/management-client';
import { showMutationFeedback } from '../../../lib/mutation-feedback';
import type { LandingTestimonial } from '../../../types/landing-content';
import { nextNumberedUniqueValue } from '../../../lib/duplicate';
import {
    CARD_GRID_PAGE_SIZE,
    getAdaptiveAssetCardClass,
} from '../../../lib/asset-grid';

type TestimonialInput = Pick<
    LandingTestimonial,
    | 'name'
    | 'position'
    | 'institution'
    | 'quote'
    | 'image'
    | 'showOnLanding'
    | 'sortOrder'
>;

type TestimonialResponse = {
    testimonials: LandingTestimonial[];
    displayLimit: number;
};

const emptyTestimonial: TestimonialInput = {
    name: '',
    position: '',
    institution: '',
    quote: '',
    image: '',
    showOnLanding: false,
    sortOrder: 1,
};

const PAGE_SIZE = CARD_GRID_PAGE_SIZE;

const inputClass =
    'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition focus:border-neutral-500 focus:ring-2 focus:ring-neutral-100';

function formatDate(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Tanggal tidak tersedia';
    return new Intl.DateTimeFormat('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(date);
}

export default function LandingTestimonials() {
    const [testimonials, setTestimonials] = useState<LandingTestimonial[]>([]);
    const [displayLimit, setDisplayLimit] = useState(10);
    const [limitDraft, setLimitDraft] = useState('10');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [editorOpen, setEditorOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [testimonial, setTestimonial] =
        useState<TestimonialInput>(emptyTestimonial);
    const [photoFile, setPhotoFile] = useState<File | null>(null);
    const [photoPreview, setPhotoPreview] = useState('');
    const [photoError, setPhotoError] = useState('');
    const [deleteTarget, setDeleteTarget] =
        useState<LandingTestimonial | null>(null);
    const [detailTarget, setDetailTarget] =
        useState<LandingTestimonial | null>(null);
    const [page, setPage] = useState(1);
    const [viewMode, setViewMode] = useState<'table' | 'card'>('card');

    const loadTestimonials = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const result = await managementRequest<TestimonialResponse>(
                '/api/admin/landing/testimonials',
            );
            setTestimonials(result.testimonials);
            setDisplayLimit(result.displayLimit);
            setLimitDraft(String(result.displayLimit));
        } catch (requestError: unknown) {
            const message = managementErrorMessage(requestError);
            setError(message);
            showMutationFeedback('error', message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadTestimonials();
    }, [loadTestimonials]);

    useEffect(() => {
        if (!photoFile) {
            setPhotoPreview('');
            return;
        }
        const previewUrl = URL.createObjectURL(photoFile);
        setPhotoPreview(previewUrl);
        return () => URL.revokeObjectURL(previewUrl);
    }, [photoFile]);

    const selectedCount = testimonials.filter(
        (item) => item.showOnLanding,
    ).length;
    const totalPages = Math.max(1, Math.ceil(testimonials.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages);
    const paginatedTestimonials = testimonials.slice(
        (safePage - 1) * PAGE_SIZE,
        safePage * PAGE_SIZE,
    );

    useEffect(() => {
        if (page > totalPages) setPage(totalPages);
    }, [page, totalPages]);

    function resetEditor() {
        setEditorOpen(false);
        setEditingId(null);
        setTestimonial(emptyTestimonial);
        setPhotoFile(null);
        setPhotoError('');
        setError('');
    }

    function startCreate() {
        setTestimonial({
            ...emptyTestimonial,
            sortOrder: testimonials.length + 1,
        });
        setPhotoFile(null);
        setPhotoError('');
        setEditingId(null);
        setError('');
        setEditorOpen(true);
    }

    function startEdit(item: LandingTestimonial) {
        setTestimonial({
            name: item.name,
            position: item.position,
            institution: item.institution,
            quote: item.quote,
            image: item.image,
            showOnLanding: item.showOnLanding,
            sortOrder: item.sortOrder,
        });
        setPhotoFile(null);
        setPhotoError('');
        setEditingId(item.id);
        setError('');
        setEditorOpen(true);
    }

    function startDuplicate(item: LandingTestimonial) {
        setTestimonial({
            name: nextNumberedUniqueValue(
                item.name,
                testimonials.map((testimonialItem) => testimonialItem.name),
            ),
            position: item.position,
            institution: item.institution,
            quote: item.quote,
            image: item.image,
            showOnLanding: false,
            sortOrder: testimonials.length + 1,
        });
        setPhotoFile(null);
        setPhotoError('');
        setEditingId(null);
        setError('');
        setEditorOpen(true);
    }

    function choosePhoto(file: File | null) {
        if (
            file &&
            (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
                file.size > 5 * 1024 * 1024)
        ) {
            const message =
                'Foto harus JPG, PNG, atau WEBP dan maksimal 5 MB.';
            setPhotoFile(null);
            setPhotoError(message);
            setError(message);
            return;
        }
        setPhotoFile(file);
        setPhotoError('');
        setError('');
    }

    async function saveTestimonial(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (photoError) {
            setError(photoError);
            return;
        }
        setSaving(true);
        setError('');
        try {
            const payload = new FormData();
            Object.entries(testimonial).forEach(([key, value]) => {
                payload.append(key, String(value));
            });
            if (photoFile) payload.append('photo', photoFile);
            await managementRequest(
                editingId
                    ? `/api/admin/landing/testimonials/${editingId}`
                    : '/api/admin/landing/testimonials',
                {
                    method: editingId ? 'PATCH' : 'POST',
                    body: payload,
                },
            );
            const message = editingId
                ? 'Testimoni berhasil diperbarui.'
                : 'Testimoni berhasil ditambahkan.';
            resetEditor();
            showMutationFeedback('success', message);
            await loadTestimonials();
        } catch (requestError: unknown) {
            const message = managementErrorMessage(requestError);
            setError(message);
            showMutationFeedback('error', message);
        } finally {
            setSaving(false);
        }
    }

    async function saveDisplayLimit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setSaving(true);
        setError('');
        try {
            const result = await managementRequest<{ displayLimit: number }>(
                '/api/admin/landing/testimonials/settings',
                {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        displayLimit: Number(limitDraft),
                    }),
                },
            );
            setDisplayLimit(result.displayLimit);
            setLimitDraft(String(result.displayLimit));
            showMutationFeedback(
                'success',
                'Jumlah testimoni landing page berhasil disimpan.',
            );
        } catch (requestError: unknown) {
            const message = managementErrorMessage(requestError);
            setError(message);
            showMutationFeedback('error', message);
        } finally {
            setSaving(false);
        }
    }

    async function updateVisibility(
        item: LandingTestimonial,
        showOnLanding: boolean,
    ) {
        setSaving(true);
        setError('');
        try {
            await managementRequest(
                `/api/admin/landing/testimonials/${item.id}`,
                {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        name: item.name,
                        position: item.position,
                        institution: item.institution,
                        quote: item.quote,
                        image: item.image,
                        showOnLanding,
                        sortOrder: item.sortOrder,
                    }),
                },
            );
            setDetailTarget((current) =>
                current?.id === item.id
                    ? { ...current, showOnLanding }
                    : current,
            );
            showMutationFeedback(
                'success',
                showOnLanding
                    ? 'Testimoni dipilih untuk landing page.'
                    : 'Testimoni disembunyikan dari landing page.',
            );
            await loadTestimonials();
        } catch (requestError: unknown) {
            const message = managementErrorMessage(requestError);
            setError(message);
            showMutationFeedback('error', message);
        } finally {
            setSaving(false);
        }
    }

    async function deleteTestimonial() {
        if (!deleteTarget) return;
        setSaving(true);
        setError('');
        try {
            await managementRequest(
                `/api/admin/landing/testimonials/${deleteTarget.id}`,
                { method: 'DELETE' },
            );
            setDeleteTarget(null);
            showMutationFeedback('success', 'Testimoni berhasil dihapus.');
            await loadTestimonials();
        } catch (requestError: unknown) {
            const message = managementErrorMessage(requestError);
            setError(message);
            showMutationFeedback('error', message);
        } finally {
            setSaving(false);
        }
    }

    return (
        <DashboardLayout>
            <Head title="Kelola Testimoni | FAMS" />
            <div className="space-y-6 pb-8">
                <DashboardPageBanner
                    eyebrow="Panduan & Pengaturan"
                    title="Kelola Testimoni"
                    description="Tinjau kiriman pengguna, pilih testimoni yang tampil, dan atur jumlah yang dipublikasikan di landing page."
                />

                <DashboardMetricGrid
                    alignActionsOnMobile
                    mobileToolbarRows
                    mobileSecondaryActions={null}
                    actions={
                        <button
                            type="button"
                            aria-label="Tambah Testimoni"
                            title="Tambah Testimoni"
                            onClick={startCreate}
                            className="dashboard-mobile-icon-action inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary-500 px-4 text-sm font-semibold text-white transition hover:bg-primary-600"
                        >
                            <Icon name="plus" size={17} />
                            <span className="dashboard-mobile-icon-action-label">
                                Tambah Testimoni
                            </span>
                        </button>
                    }
                    metrics={[
                        {
                            label: 'Semua Testimoni',
                            value: testimonials.length,
                            icon: 'quote',
                            description: 'Kiriman dan data tersimpan',
                        },
                        {
                            label: 'Dipilih untuk Landing',
                            value: selectedCount,
                            icon: 'eye',
                            description: `Maksimal ${displayLimit} tampil`,
                        },
                        {
                            label: 'Akan Ditampilkan',
                            value: Math.min(selectedCount, displayLimit),
                            icon: 'list-checks',
                            description: 'Mengikuti urutan tampil',
                        },
                    ]}
                />

                {error && !editorOpen && (
                    <p
                        role="alert"
                        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                    >
                        {error}
                    </p>
                )}

                <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="font-bold text-neutral-900">
                                Jumlah testimoni di landing page
                            </h2>
                            <p className="mt-1 text-sm text-neutral-500">
                                Pilih jumlah maksimum 1–10. Testimoni terpilih
                                ditampilkan menurut urutan terkecil.
                            </p>
                        </div>
                        <form
                            onSubmit={saveDisplayLimit}
                            className="flex gap-2"
                        >
                            <label>
                                <span className="sr-only">
                                    Jumlah testimoni yang ditampilkan
                                </span>
                                <select
                                    value={limitDraft}
                                    onChange={(event) =>
                                        setLimitDraft(event.target.value)
                                    }
                                    className={`${inputClass} w-24`}
                                >
                                    {Array.from({ length: 10 }, (_, index) => (
                                        <option
                                            key={index + 1}
                                            value={index + 1}
                                        >
                                            {index + 1}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <button
                                type="submit"
                                disabled={saving}
                                className="rounded-xl bg-charcoal-900 px-4 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50"
                            >
                                Simpan
                            </button>
                        </form>
                    </div>
                </section>

                <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
                    <div className="border-b border-neutral-100 p-5">
                        <h2 className="text-lg font-bold text-neutral-900">
                            Daftar Testimoni
                        </h2>
                        <p className="mt-1 text-sm text-neutral-500">
                            Kiriman baru tidak tampil sampai dipilih oleh admin.
                        </p>
                    </div>
                    {loading ? (
                        <p className="p-8 text-center text-sm text-neutral-500">
                            Memuat testimoni...
                        </p>
                    ) : testimonials.length ? (
                        <>
                            <div className="flex justify-end gap-1 border-b border-neutral-100 px-4 py-3">
                                {(['table', 'card'] as const).map((mode) => (
                                    <button
                                        key={mode}
                                        type="button"
                                        aria-pressed={viewMode === mode}
                                        onClick={() => setViewMode(mode)}
                                        className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                                            viewMode === mode
                                                ? 'bg-neutral-950 text-white'
                                                : 'text-neutral-500 hover:bg-neutral-100'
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
                            {viewMode === 'card' ? (
                                <div
                                    className="grid grid-cols-2 gap-4 p-5 lg:grid-cols-3 2xl:grid-cols-4"
                                >
                                    {paginatedTestimonials.map((item) => (
                                        <button
                                            key={item.id}
                                            type="button"
                                            aria-label={`Buka detail testimoni: ${item.name}`}
                                            onClick={() => setDetailTarget(item)}
                                            className={`flex min-h-36 flex-col items-start rounded-xl border border-neutral-200 bg-white p-5 text-left transition hover:border-neutral-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 ${getAdaptiveAssetCardClass(paginatedTestimonials.length)}`}
                                        >
                                            <span className="flex w-full items-center justify-between gap-3">
                                                            <span className="flex min-w-0 items-center gap-2">
                                                                <FallbackImage
                                                                    src={item.image}
                                                                    fallback="profile"
                                                                    alt=""
                                                                    className="size-8 shrink-0 rounded-full border border-neutral-200 object-cover"
                                                                />
                                                                <span className="line-clamp-1 font-semibold text-neutral-900">
                                                                    {item.name}
                                                                </span>
                                                </span>
                                                <span
                                                    title={item.showOnLanding ? 'Dipilih' : 'Belum dipilih'}
                                                    aria-label={item.showOnLanding ? 'Dipilih' : 'Belum dipilih'}
                                                    className={`mobile-card-status inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                                                        item.showOnLanding
                                                            ? 'bg-emerald-100 text-emerald-800'
                                                            : 'bg-neutral-100 text-neutral-600'
                                                    }`}
                                                >
                                                    <Icon
                                                        name={item.showOnLanding ? 'check-circle' : 'circle'}
                                                        size={13}
                                                        className="mobile-card-status-icon"
                                                    />
                                                    <span className="mobile-card-status-label">
                                                        {item.showOnLanding
                                                            ? 'Dipilih'
                                                            : 'Belum dipilih'}
                                                    </span>
                                                </span>
                                            </span>
                                            <span className="mt-1 line-clamp-1 text-xs text-neutral-500">
                                                {[item.position, item.institution]
                                                    .filter(Boolean)
                                                    .join(' · ') ||
                                                    'Peran / instansi tidak dicantumkan'}
                                            </span>
                                            <span className="mt-3 line-clamp-3 text-sm leading-5 text-neutral-600">
                                                “{item.quote}”
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[1750px] text-left text-sm">
                                        <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
                                            <tr>
                                                <th className="px-5 py-3">
                                                    Foto
                                                </th>
                                                <th className="px-5 py-3">
                                                    Nama
                                                </th>
                                                <th className="px-5 py-3">
                                                    Posisi
                                                </th>
                                                <th className="px-5 py-3">
                                                    Institusi
                                                </th>
                                                <th className="px-5 py-3">
                                                    Isi Testimoni
                                                </th>
                                                <th className="px-5 py-3">
                                                    Status
                                                </th>
                                                <th className="px-5 py-3">
                                                    Urutan
                                                </th>
                                                <th className="px-5 py-3">
                                                    Dikirim
                                                </th>
                                                <th className="px-5 py-3">
                                                    Nama Akun
                                                </th>
                                                <th className="px-5 py-3">
                                                    Email Akun
                                                </th>
                                                <th className="px-5 py-3 text-right">
                                                    Aksi
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-neutral-100">
                                            {paginatedTestimonials.map((item) => (
                                                <tr key={item.id}>
                                                    <td className="w-[80px] px-5 py-4">
                                                        <FallbackImage
                                                            src={item.image}
                                                            fallback="profile"
                                                            alt=""
                                                            className="size-9 rounded-full border border-neutral-200 object-cover"
                                                        />
                                                    </td>
                                                    <td className="w-[160px] px-5 py-4 font-semibold text-neutral-900">
                                                        {item.name}
                                                    </td>
                                                    <td className="w-[150px] px-5 py-4 text-neutral-600">
                                                        {item.position || '—'}
                                                    </td>
                                                    <td className="w-[160px] px-5 py-4 text-neutral-600">
                                                        {item.institution || '—'}
                                                    </td>
                                                    <td className="w-[250px] px-5 py-4">
                                                        <p className="line-clamp-3 whitespace-pre-wrap text-xs leading-5 text-neutral-600">
                                                            “{item.quote}”
                                                        </p>
                                                    </td>
                                                    <td className="px-5 py-4">
                                                        <select
                                                            aria-label={`Status tampil ${item.name}`}
                                                            value={item.showOnLanding ? 'show' : 'hide'}
                                                            disabled={saving}
                                                            onChange={(event) =>
                                                                void updateVisibility(
                                                                    item,
                                                                    event.target.value ===
                                                                        'show',
                                                                )
                                                            }
                                                            className="min-h-10 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-semibold text-neutral-700"
                                                        >
                                                            <option value="hide">
                                                                Arsipkan
                                                            </option>
                                                            <option value="show">
                                                                Tampilkan
                                                            </option>
                                                        </select>
                                                    </td>
                                                    <td className="px-5 py-4 text-neutral-600">
                                                        {item.sortOrder}
                                                    </td>
                                                    <td className="px-5 py-4 text-neutral-600">
                                                        {formatDate(item.createdAt)}
                                                    </td>
                                                    <td className="px-5 py-4 text-xs text-neutral-600">
                                                        {item.submittedByName || '—'}
                                                    </td>
                                                    <td className="px-5 py-4 text-xs text-neutral-600">
                                                        {item.submitterEmail || '—'}
                                                    </td>
                                                    <td className="px-5 py-4">
                                                        <div className="flex justify-end gap-1.5">
                                                            <CrudActionButton
                                                                label="Duplikat"
                                                                icon="copy"
                                                                tone="duplicate"
                                                                onClick={() =>
                                                                    startDuplicate(item)
                                                                }
                                                            />
                                                            <CrudActionButton
                                                                label="Detail"
                                                                icon="eye"
                                                                tone="info"
                                                                onClick={() =>
                                                                    setDetailTarget(item)
                                                                }
                                                            />
                                                            <CrudActionButton
                                                                label="Edit"
                                                                icon="pencil"
                                                                tone="warning"
                                                                onClick={() =>
                                                                    startEdit(item)
                                                                }
                                                            />
                                                            <CrudActionButton
                                                                label="Hapus"
                                                                icon="trash-2"
                                                                tone="danger"
                                                                onClick={() =>
                                                                    setDeleteTarget(item)
                                                                }
                                                            />
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                            <div className="flex flex-col gap-3 border-t border-neutral-100 px-5 py-4 text-sm text-neutral-500 sm:flex-row sm:items-center sm:justify-between">
                                <p>
                                    Menampilkan {(safePage - 1) * PAGE_SIZE + 1}–
                                    {Math.min(safePage * PAGE_SIZE, testimonials.length)} dari {testimonials.length} testimoni
                                </p>
                                <Pagination
                                    page={safePage}
                                    totalPages={totalPages}
                                    onChange={setPage}
                                />
                            </div>
                        </>
                    ) : (
                        <div className="p-10 text-center">
                            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-500">
                                <Icon name="quote" size={22} />
                            </span>
                            <h3 className="mt-4 font-semibold text-neutral-900">
                                Belum ada testimoni
                            </h3>
                            <p className="mt-1 text-sm text-neutral-500">
                                Testimoni yang dikirim pengguna akan masuk ke
                                daftar ini untuk ditinjau.
                            </p>
                        </div>
                    )}
                </section>
            </div>

            {editorOpen && (
                <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 p-4">
                    <form
                        onSubmit={saveTestimonial}
                        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
                    >
                        <div className="flex items-start justify-between gap-4 border-b border-neutral-100 p-5 sm:p-6">
                            <div>
                                <h2 className="text-xl font-bold text-neutral-900">
                                    {editingId
                                        ? 'Edit Testimoni'
                                        : 'Tambah Testimoni'}
                                </h2>
                                <p className="mt-1 text-sm text-neutral-500">
                                    Tinjau identitas dan isi sebelum
                                    dipublikasikan.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={resetEditor}
                                aria-label="Tutup form testimoni"
                                className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100"
                            >
                                <Icon name="x" size={18} />
                            </button>
                        </div>
                        <div className="space-y-4 p-5 sm:p-6">
                            {error && (
                                <p
                                    role="alert"
                                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                                >
                                    {error}
                                </p>
                            )}
                            <div className="flex flex-col gap-4 rounded-xl border border-neutral-200 p-4 sm:flex-row sm:items-center">
                                <FallbackImage
                                    src={photoPreview || testimonial.image}
                                    fallback="profile"
                                    alt={`Foto ${testimonial.name || 'pengguna'}`}
                                    className="size-16 shrink-0 rounded-full border border-neutral-200 object-cover"
                                />
                                <div className="min-w-0 flex-1 space-y-2">
                                    <label className="block space-y-2">
                                        <span className="text-sm font-semibold text-neutral-700">
                                            Foto testimoni
                                        </span>
                                        <input
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            onChange={(event) =>
                                                choosePhoto(
                                                    event.target.files?.[0] ??
                                                        null,
                                                )
                                            }
                                            className="block w-full text-sm text-neutral-600 file:mr-3 file:rounded-lg file:border-0 file:bg-neutral-100 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-neutral-700 hover:file:bg-neutral-200"
                                        />
                                    </label>
                                    <p className="text-xs leading-5 text-neutral-500">
                                        Foto dapat diambil dari profil pengirim
                                        atau diunggah sebagai JPG, PNG, atau
                                        WEBP maksimal 5 MB.
                                    </p>
                                    {(photoFile ||
                                        testimonial.image ||
                                        photoError) && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (photoError) {
                                                    setPhotoFile(null);
                                                    setPhotoError('');
                                                    setError('');
                                                    return;
                                                }
                                                setPhotoFile(null);
                                                setTestimonial({
                                                    ...testimonial,
                                                    image: '',
                                                });
                                            }}
                                            className="text-xs font-semibold text-red-700 hover:underline"
                                        >
                                            {photoError
                                                ? testimonial.image
                                                    ? 'Gunakan foto sebelumnya'
                                                    : 'Lanjut tanpa foto'
                                                : 'Hapus foto'}
                                        </button>
                                    )}
                                </div>
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <label className="block space-y-2">
                                    <span className="text-sm font-semibold text-neutral-700">
                                        Nama yang ditampilkan
                                    </span>
                                    <input
                                        required
                                        minLength={2}
                                        maxLength={100}
                                        value={testimonial.name}
                                        onChange={(event) =>
                                            setTestimonial({
                                                ...testimonial,
                                                name: event.target.value,
                                            })
                                        }
                                        className={inputClass}
                                    />
                                </label>
                                <label className="block space-y-2">
                                    <span className="text-sm font-semibold text-neutral-700">
                                        Jabatan / peran
                                    </span>
                                    <input
                                        maxLength={100}
                                        value={testimonial.position}
                                        onChange={(event) =>
                                            setTestimonial({
                                                ...testimonial,
                                                position: event.target.value,
                                            })
                                        }
                                        className={inputClass}
                                    />
                                </label>
                                <label className="block space-y-2 sm:col-span-2">
                                    <span className="text-sm font-semibold text-neutral-700">
                                        Fakultas / organisasi
                                    </span>
                                    <input
                                        maxLength={150}
                                        value={testimonial.institution}
                                        onChange={(event) =>
                                            setTestimonial({
                                                ...testimonial,
                                                institution: event.target.value,
                                            })
                                        }
                                        className={inputClass}
                                    />
                                </label>
                                <label className="block space-y-2 sm:col-span-2">
                                    <span className="text-sm font-semibold text-neutral-700">
                                        Isi testimoni
                                    </span>
                                    <textarea
                                        required
                                        minLength={10}
                                        maxLength={1200}
                                        rows={5}
                                        value={testimonial.quote}
                                        onChange={(event) =>
                                            setTestimonial({
                                                ...testimonial,
                                                quote: event.target.value,
                                            })
                                        }
                                        className={`${inputClass} resize-y`}
                                    />
                                </label>
                                <label className="block space-y-2">
                                    <span className="text-sm font-semibold text-neutral-700">
                                        Urutan tampil
                                    </span>
                                    <input
                                        required
                                        type="number"
                                        min={1}
                                        max={9999}
                                        value={testimonial.sortOrder}
                                        onChange={(event) =>
                                            setTestimonial({
                                                ...testimonial,
                                                sortOrder: Number(
                                                    event.target.value,
                                                ),
                                            })
                                        }
                                        className={inputClass}
                                    />
                                </label>
                                <label className="flex items-center gap-3 rounded-xl border border-neutral-200 p-3 sm:self-end">
                                    <input
                                        type="checkbox"
                                        checked={testimonial.showOnLanding}
                                        onChange={(event) =>
                                            setTestimonial({
                                                ...testimonial,
                                                showOnLanding:
                                                    event.target.checked,
                                            })
                                        }
                                        className="size-4 accent-orange-600"
                                    />
                                    <span className="text-sm font-medium text-neutral-700">
                                        Tampilkan di landing page
                                    </span>
                                </label>
                            </div>
                        </div>
                        <div className="flex flex-col-reverse gap-3 border-t border-neutral-100 p-5 sm:flex-row sm:justify-end sm:px-6">
                            <button
                                type="button"
                                onClick={resetEditor}
                                className="rounded-xl border border-neutral-200 px-5 py-3 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
                            >
                                Batal
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className={`rounded-xl px-5 py-3 text-sm font-semibold text-white disabled:opacity-50 ${
                                    editingId
                                        ? 'bg-charcoal-900 hover:bg-primary-700'
                                        : 'bg-primary-500 hover:bg-primary-600'
                                }`}
                            >
                                {saving ? 'Menyimpan...' : 'Simpan Testimoni'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <CrudDetailDialog
                open={detailTarget !== null}
                title={detailTarget?.name ?? 'Detail Testimoni'}
                subtitle={
                    detailTarget
                        ? [detailTarget.position, detailTarget.institution]
                              .filter(Boolean)
                              .join(' · ')
                        : undefined
                }
                onClose={() => setDetailTarget(null)}
                stickyFooter
                fields={
                    detailTarget
                        ? [
                              {
                                  label: 'Kutipan',
                                  value: detailTarget.quote,
                              },
                              {
                                  label: 'Ditampilkan di landing page',
                                  value: detailTarget.showOnLanding
                                      ? 'Ya'
                                      : 'Tidak',
                              },
                              {
                                  label: 'Urutan',
                                  value: String(detailTarget.sortOrder),
                              },
                              {
                                  label: 'Dikirim oleh',
                                  value: detailTarget.submittedByName ?? '-',
                              },
                              {
                                  label: 'Email pengirim',
                                  value: detailTarget.submitterEmail ?? '-',
                              },
                              {
                                  label: 'Dibuat',
                                  value: formatDate(detailTarget.createdAt),
                              },
                              {
                                  label: 'Diperbarui',
                                  value: formatDate(detailTarget.updatedAt),
                              },
                          ]
                        : []
                }
            >
                {detailTarget && (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-5">
                        <div className="flex items-center gap-3">
                            <FallbackImage
                                src={detailTarget.image}
                                fallback="profile"
                                alt={`Foto ${detailTarget.name}`}
                                className="size-12 rounded-full border border-neutral-200 object-cover"
                            />
                            <span className="text-xs font-semibold text-neutral-600">
                                Foto testimoni
                            </span>
                        </div>
                        <label className="flex items-center gap-2 text-xs font-semibold text-neutral-600">
                            Status landing page
                            <select
                                aria-label={`Status tampil ${detailTarget.name}`}
                                value={detailTarget.showOnLanding ? 'show' : 'hide'}
                                disabled={saving}
                                onChange={(event) =>
                                    void updateVisibility(
                                        detailTarget,
                                        event.target.value === 'show',
                                    )
                                }
                                className="min-h-10 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-semibold text-neutral-700"
                            >
                                <option value="hide">Arsipkan</option>
                                <option value="show">Tampilkan</option>
                            </select>
                        </label>
                        <div className="flex flex-wrap gap-2">
                            <CrudActionButton
                                label="Duplikat"
                                icon="copy"
                                tone="duplicate"
                                onClick={() => {
                                    const item = detailTarget;
                                    setDetailTarget(null);
                                    startDuplicate(item);
                                }}
                            />
                            <CrudActionButton
                                label="Edit"
                                icon="pencil"
                                tone="warning"
                                onClick={() => {
                                    const item = detailTarget;
                                    setDetailTarget(null);
                                    startEdit(item);
                                }}
                            />
                            <CrudActionButton
                                label="Hapus"
                                icon="trash-2"
                                tone="danger"
                                onClick={() => {
                                    setDeleteTarget(detailTarget);
                                    setDetailTarget(null);
                                }}
                            />
                        </div>
                    </div>
                )}
            </CrudDetailDialog>
            <ConfirmDeleteDialog
                open={deleteTarget !== null}
                title="Hapus testimoni?"
                description={`Testimoni dari ${deleteTarget?.name ?? ''} akan dihapus permanen.`}
                onCancel={() => setDeleteTarget(null)}
                onConfirm={() => void deleteTestimonial()}
                loading={saving}
            />
        </DashboardLayout>
    );
}
