import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type FormEvent,
} from 'react';
import { Head } from '@/lib/next-compat';
import DashboardLayout from '../../../components/layouts/DashboardLayout';
import DashboardPageBanner from '../../../components/dashboard/DashboardPageBanner';
import FallbackImage from '../../../components/FallbackImage';
import DashboardMetricGrid from '../../../components/dashboard/DashboardMetricGrid';
import ConfirmDeleteDialog from '../../../components/dashboard/ConfirmDeleteDialog';
import CrudDetailDialog from '../../../components/dashboard/CrudDetailDialog';
import CrudActionButton from '../../../components/dashboard/CrudActionButton';
import Icon from '../../../components/Icon';
import ModalImageGallery from '../../../components/ModalImageGallery';
import ImageUrlInputList from '../../../components/dashboard/ImageUrlInputList';
import MarkdownContent from '../../../components/MarkdownContent';
import {
    managementErrorMessage,
    managementRequest,
} from '../../../lib/management-client';
import type { LandingArticle } from '../../../types/landing-content';
import { nextNumberedUniqueValue } from '../../../lib/duplicate';
import { copyStoredImage } from '../../../lib/image-file';
import {
    CARD_GRID_PAGE_SIZE,
    getAdaptiveAssetCardClass,
    getAdaptiveAssetGridClass,
} from '../../../lib/asset-grid';

type ArticleInput = Omit<
    Pick<
        LandingArticle,
        | 'title'
        | 'category'
        | 'excerpt'
        | 'content'
        | 'coverImageIndex'
        | 'sortOrder'
        | 'isPublished'
    >,
    'tags'
> & { tagsText: string };

const emptyArticle: ArticleInput = {
    title: '',
    category: '',
    tagsText: '',
    excerpt: '',
    content: '',
    coverImageIndex: 0,
    sortOrder: 1,
    isPublished: false,
};

const PAGE_SIZE = CARD_GRID_PAGE_SIZE;

const inputClass =
    'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition focus:border-neutral-500 focus:ring-2 focus:ring-neutral-100';

const editorTools = [
    { label: 'Tebal', prefix: '**', suffix: '**' },
    { label: 'Miring', prefix: '*', suffix: '*' },
    { label: 'Judul', prefix: '## ', suffix: '', line: true },
    { label: 'Daftar', prefix: '- ', suffix: '', line: true },
    {
        label: 'Tautan',
        prefix: '[',
        suffix: '](https://alamat-tautan)',
        select: true,
    },
] as const;

function formatDate(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Tanggal tidak tersedia';
    return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(date);
}

export default function LandingArticles() {
    const [articles, setArticles] = useState<LandingArticle[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [editorOpen, setEditorOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [article, setArticle] = useState<ArticleInput>(emptyArticle);
    const [keptImages, setKeptImages] = useState<string[]>([]);
    const [imageUrls, setImageUrls] = useState<string[]>([]);
    const [newImages, setNewImages] = useState<File[]>([]);
    const [imagePreviewUrls, setImagePreviewUrls] = useState<string[]>([]);
    const [deleteTarget, setDeleteTarget] = useState<LandingArticle | null>(
        null,
    );
    const [detailTarget, setDetailTarget] = useState<LandingArticle | null>(
        null,
    );
    const [page, setPage] = useState(1);
    const [viewMode, setViewMode] = useState<'table' | 'card'>('table');
    const contentRef = useRef<HTMLTextAreaElement>(null);

    const loadArticles = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const result = await managementRequest<{
                articles: LandingArticle[];
            }>('/api/admin/landing/articles');
            setArticles(result.articles);
        } catch (requestError: unknown) {
            setError(managementErrorMessage(requestError));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadArticles();
    }, [loadArticles]);

    useEffect(() => {
        const urls = newImages.map((file) => URL.createObjectURL(file));
        setImagePreviewUrls(urls);
        return () => urls.forEach((image) => URL.revokeObjectURL(image));
    }, [newImages]);

    const publishedCount = articles.filter(
        (item) => item.isPublished,
    ).length;
    const draftCount = articles.length - publishedCount;
    const totalPages = Math.max(1, Math.ceil(articles.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages);
    const paginatedArticles = articles.slice(
        (safePage - 1) * PAGE_SIZE,
        safePage * PAGE_SIZE,
    );
    const uploadedImages = [...keptImages, ...imagePreviewUrls];
    const selectedImages =
        uploadedImages.length > 0 ? uploadedImages : imageUrls;

    useEffect(() => {
        if (page > totalPages) setPage(totalPages);
    }, [page, totalPages]);

    function resetEditor() {
        setEditorOpen(false);
        setEditingId(null);
        setArticle(emptyArticle);
        setKeptImages([]);
        setImageUrls([]);
        setNewImages([]);
        setError('');
    }

    function startCreate() {
        setArticle({ ...emptyArticle, sortOrder: articles.length + 1 });
        setKeptImages([]);
        setImageUrls([]);
        setNewImages([]);
        setEditingId(null);
        setError('');
        setEditorOpen(true);
    }

    function startEdit(item: LandingArticle) {
        setArticle({
            title: item.title,
            category: item.category,
            tagsText: (item.tags ?? []).join(', '),
            excerpt: item.excerpt,
            content: item.content,
            coverImageIndex: item.coverImageIndex,
            sortOrder: item.sortOrder,
            isPublished: item.isPublished,
        });
        setKeptImages(item.uploadedImages ?? []);
        setImageUrls(item.imageUrls ?? []);
        setNewImages([]);
        setEditingId(item.id);
        setError('');
        setEditorOpen(true);
    }

    async function duplicateArticle(item: LandingArticle) {
        setSaving(true);
        setError('');
        try {
            const copiedImages = await Promise.all(
                (item.uploadedImages ?? []).map((image, index) =>
                    copyStoredImage(image, `article-copy-${index + 1}`),
                ),
            );
            setArticle({
                title: nextNumberedUniqueValue(
                    item.title,
                    articles.map((articleItem) => articleItem.title),
                ),
                category: item.category,
                tagsText: item.tags.join(', '),
                excerpt: item.excerpt,
                content: item.content,
                coverImageIndex: item.coverImageIndex,
                sortOrder: articles.length + 1,
                isPublished: false,
            });
            setKeptImages([]);
            setImageUrls(item.imageUrls ?? []);
            setNewImages(copiedImages);
            setEditingId(null);
            setEditorOpen(true);
        } catch (requestError: unknown) {
            setError(managementErrorMessage(requestError));
        } finally {
            setSaving(false);
        }
    }

    function insertMarkdown(
        prefix: string,
        suffix: string,
        line = false,
        select = false,
    ) {
        const field = contentRef.current;
        const start = field?.selectionStart ?? article.content.length;
        const end = field?.selectionEnd ?? article.content.length;
        const selected = article.content.slice(start, end);
        const placeholder = select ? 'teks tautan' : 'teks';
        const replacement = line
            ? selected
                  .split('\n')
                  .map((part) => `${prefix}${part}`)
                  .join('\n')
            : select
              ? `${prefix}${selected || placeholder}${suffix}`
              : `${prefix}${selected || placeholder}${suffix}`;
        const content =
            article.content.slice(0, start) +
            replacement +
            article.content.slice(end);
        setArticle((current) => ({ ...current, content }));
        requestAnimationFrame(() => {
            field?.focus();
            const selectionStart = start + prefix.length;
            const selectionEnd = selectionStart + (selected || placeholder).length;
            field?.setSelectionRange(selectionStart, selectionEnd);
        });
    }

    function addImages(files: FileList | null) {
        if (!files?.length) return;
        const incoming = Array.from(files).filter((file) =>
            file.type.startsWith('image/'),
        );
        if (incoming.some((file) => file.size > 5 * 1024 * 1024)) {
            setError('Ukuran setiap gambar maksimal 5 MB.');
            return;
        }
        if (keptImages.length + newImages.length + incoming.length > 10) {
            setError('Maksimal 10 gambar untuk setiap artikel.');
            return;
        }
        if (
            [...newImages, ...incoming].reduce(
                (total, file) => total + file.size,
                0,
            ) > 20 * 1024 * 1024
        ) {
            setError('Ukuran gabungan gambar baru maksimal 20 MB.');
            return;
        }
        setError('');
        setNewImages((current) => [...current, ...incoming]);
        const uploadedImageCount =
            keptImages.length + newImages.length + incoming.length;
        setArticle((current) => ({
            ...current,
            coverImageIndex:
                current.coverImageIndex >= uploadedImageCount
                    ? 0
                    : current.coverImageIndex,
        }));
    }

    function removeImage(index: number) {
        const oldCover = article.coverImageIndex;
        if (uploadedImages.length === 0) {
            setImageUrls((current) =>
                current.filter((_, currentIndex) => currentIndex !== index),
            );
            setArticle((current) => ({
                ...current,
                coverImageIndex:
                    oldCover === index
                        ? Math.max(0, index - 1)
                        : oldCover > index
                          ? oldCover - 1
                          : oldCover,
            }));
            return;
        }
        if (index < keptImages.length) {
            setKeptImages((current) =>
                current.filter((_, currentIndex) => currentIndex !== index),
            );
        } else {
            const newIndex = index - keptImages.length;
            setNewImages((current) =>
                current.filter((_, currentIndex) => currentIndex !== newIndex),
            );
        }
        setArticle((current) => ({
            ...current,
            coverImageIndex:
                oldCover === index
                    ? Math.max(0, index - 1)
                    : oldCover > index
                      ? oldCover - 1
                      : oldCover,
        }));
    }

    async function saveArticle(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setSaving(true);
        setError('');
        try {
            const form = new FormData();
            Object.entries(article).forEach(([key, value]) => {
                form.append(
                    key === 'tagsText' ? 'tags' : key,
                    String(value),
                );
            });
            if (editingId) {
                form.append('existingImages', JSON.stringify(keptImages));
            }
            form.append('imageUrls', JSON.stringify(imageUrls));
            newImages.forEach((file) => form.append('images', file));
            await managementRequest(
                editingId
                    ? `/api/admin/landing/articles/${editingId}`
                    : '/api/admin/landing/articles',
                {
                    method: editingId ? 'PATCH' : 'POST',
                    body: form,
                },
            );
            resetEditor();
            await loadArticles();
        } catch (requestError: unknown) {
            setError(managementErrorMessage(requestError));
        } finally {
            setSaving(false);
        }
    }

    async function deleteArticle() {
        if (!deleteTarget) return;
        setSaving(true);
        setError('');
        try {
            await managementRequest(
                `/api/admin/landing/articles/${deleteTarget.id}`,
                { method: 'DELETE' },
            );
            setDeleteTarget(null);
            await loadArticles();
        } catch (requestError: unknown) {
            setError(managementErrorMessage(requestError));
        } finally {
            setSaving(false);
        }
    }

    return (
        <DashboardLayout>
            <Head title="Kelola Artikel | FAMS" />
            <div className="space-y-6 pb-8">
                <DashboardPageBanner
                    eyebrow="Panduan & Pengaturan"
                    title="Kelola Artikel"
                    description="Tulis dan publikasikan wawasan untuk bagian artikel di landing page. Simpan sebagai draf sebelum siap ditampilkan."
                />

                <DashboardMetricGrid
                    actions={
                        <button
                            type="button"
                            onClick={startCreate}
                            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition hover:bg-emerald-700"
                        >
                            <Icon name="plus" size={17} />
                            Buat artikel
                        </button>
                    }
                    metrics={[
                        {
                            label: 'Semua Artikel',
                            value: articles.length,
                            icon: 'file-text',
                            description: 'Artikel tersimpan',
                        },
                        {
                            label: 'Dipublikasikan',
                            value: publishedCount,
                            icon: 'eye',
                            description: 'Tampil di landing page',
                        },
                        {
                            label: 'Draf',
                            value: draftCount,
                            icon: 'file',
                            description: 'Hanya terlihat pengelola',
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

                <section className="rounded-2xl border border-neutral-200 bg-white shadow-sm">
                    <div className="border-b border-neutral-100 p-5">
                        <h2 className="text-lg font-bold text-neutral-900">
                            Daftar Artikel
                        </h2>
                        <p className="mt-1 text-sm text-neutral-500">
                            Atur urutan, status publikasi, dan isi artikel.
                        </p>
                    </div>
                    {loading ? (
                        <p className="p-8 text-center text-sm text-neutral-500">
                            Memuat artikel...
                        </p>
                    ) : articles.length ? (
                        <>
                            <div className="flex justify-end gap-1 border-b border-neutral-100 px-4 py-3">
                                {(['table', 'card'] as const).map((mode) => (
                                    <button
                                        key={mode}
                                        type="button"
                                        aria-pressed={viewMode === mode}
                                        onClick={() => setViewMode(mode)}
                                        className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                                            viewMode === mode
                                                ? 'bg-neutral-950 text-white'
                                                : 'text-neutral-500 hover:bg-neutral-100'
                                        }`}
                                    >
                                        {mode === 'table'
                                            ? 'Tampilan Tabel'
                                            : 'Tampilan Kartu'}
                                    </button>
                                ))}
                            </div>
                            {viewMode === 'card' ? (
                                <div
                                    className={`grid gap-4 p-5 ${getAdaptiveAssetGridClass(paginatedArticles.length)}`}
                                >
                                    {paginatedArticles.map((item) => (
                                <article
                                    key={item.id}
                                    className={`overflow-hidden rounded-xl border border-neutral-200 ${getAdaptiveAssetCardClass(paginatedArticles.length)}`}
                                >
                                    <FallbackImage
                                        src={item.images[item.coverImageIndex]}
                                        fallback="content"
                                        alt={item.title}
                                        className="h-44 w-full bg-neutral-100 object-cover"
                                    />
                                    <div className="p-4">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span
                                                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${item.isPublished ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-neutral-200 bg-neutral-50 text-neutral-600'}`}
                                            >
                                                {item.isPublished
                                                    ? 'Dipublikasikan'
                                                    : 'Draf'}
                                            </span>
                                            <span className="text-xs text-neutral-500">
                                                Urutan {item.sortOrder}
                                            </span>
                                        </div>
                                        <h3 className="mt-3 line-clamp-2 font-bold text-neutral-900">
                                            {item.title}
                                        </h3>
                                        <p className="mt-1 text-xs text-neutral-500">
                                            {item.category} · {formatDate(item.updatedAt)}
                                        </p>
                                        {(item.tags ?? []).length > 0 && (
                                            <div className="mt-2 flex flex-wrap gap-1.5">
                                                {item.tags.map((tag) => (
                                                    <span
                                                        key={tag}
                                                        className="rounded-full bg-orange-50 px-2 py-1 text-[10px] font-medium text-orange-800"
                                                    >
                                                        {tag}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                        <p className="mt-3 line-clamp-3 text-sm leading-5 text-neutral-600">
                                            {item.excerpt}
                                        </p>
                                        <div className="mt-4 flex items-center justify-between border-t border-neutral-100 pt-3">
                                            <span className="text-xs text-neutral-500">
                                                {item.images.length} gambar
                                            </span>
                                            <div className="flex flex-wrap gap-1.5">
                                                <CrudActionButton
                                                    label="Duplikat"
                                                    icon="copy"
                                                    tone="duplicate"
                                                    disabled={saving}
                                                    onClick={() =>
                                                        void duplicateArticle(item)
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
                                        </div>
                                    </div>
                                </article>
                                    ))}
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[900px] text-left text-sm">
                                        <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
                                            <tr>
                                                <th className="px-5 py-3">Artikel</th>
                                                <th className="px-5 py-3">Status</th>
                                                <th className="px-5 py-3">Urutan</th>
                                                <th className="px-5 py-3">Diperbarui</th>
                                                <th className="px-5 py-3">Gambar</th>
                                                <th className="px-5 py-3 text-right">Aksi</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-neutral-100">
                                            {paginatedArticles.map((item) => (
                                                <tr key={item.id}>
                                                    <td className="max-w-md px-5 py-4">
                                                        <p className="font-semibold text-neutral-900">{item.title}</p>
                                                        <p className="mt-1 text-xs text-neutral-500">{item.category}</p>
                                                        <p className="mt-2 line-clamp-2 text-xs text-neutral-600">{item.excerpt}</p>
                                                        {(item.tags ?? []).length > 0 && (
                                                            <div className="mt-2 flex flex-wrap gap-1">
                                                                {item.tags.map(
                                                                    (tag) => (
                                                                        <span
                                                                            key={tag}
                                                                            className="rounded-full bg-orange-50 px-2 py-1 text-[10px] font-medium text-orange-800"
                                                                        >
                                                                            {tag}
                                                                        </span>
                                                                    ),
                                                                )}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-5 py-4">
                                                        <span
                                                            className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                                                                item.isPublished
                                                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                                                    : 'border-neutral-200 bg-neutral-50 text-neutral-600'
                                                            }`}
                                                        >
                                                            {item.isPublished ? 'Dipublikasikan' : 'Draf'}
                                                        </span>
                                                    </td>
                                                    <td className="px-5 py-4 text-neutral-600">{item.sortOrder}</td>
                                                    <td className="px-5 py-4 text-neutral-600">{formatDate(item.updatedAt)}</td>
                                                    <td className="px-5 py-4 text-neutral-600">{item.images.length}</td>
                                                    <td className="px-5 py-4">
                                                        <div className="flex justify-end gap-1.5">
                                                            <CrudActionButton
                                                                label="Duplikat"
                                                                icon="copy"
                                                                tone="duplicate"
                                                                disabled={saving}
                                                                onClick={() =>
                                                                    void duplicateArticle(item)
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
                                    {Math.min(safePage * PAGE_SIZE, articles.length)} dari {articles.length} artikel
                                </p>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        aria-label="Halaman sebelumnya"
                                        onClick={() =>
                                            setPage((current) =>
                                                Math.max(1, current - 1),
                                            )
                                        }
                                        disabled={safePage <= 1}
                                        className="rounded-lg border border-neutral-200 px-3 py-2 font-semibold text-neutral-700 disabled:opacity-40"
                                    >
                                        Sebelumnya
                                    </button>
                                    <span className="self-center" aria-live="polite">
                                        Halaman {safePage} dari {totalPages}
                                    </span>
                                    <button
                                        type="button"
                                        aria-label="Halaman berikutnya"
                                        onClick={() =>
                                            setPage((current) =>
                                                Math.min(totalPages, current + 1),
                                            )
                                        }
                                        disabled={safePage >= totalPages}
                                        className="rounded-lg border border-neutral-200 px-3 py-2 font-semibold text-neutral-700 disabled:opacity-40"
                                    >
                                        Berikutnya
                                    </button>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="p-10 text-center">
                            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-500">
                                <Icon name="file-text" size={22} />
                            </span>
                            <h3 className="mt-4 font-semibold text-neutral-900">
                                Belum ada artikel
                            </h3>
                            <p className="mt-1 text-sm text-neutral-500">
                                Buat artikel pertama untuk mengisi bagian
                                artikel di landing page.
                            </p>
                        </div>
                    )}
                    <div className="mt-4">
                        <ImageUrlInputList
                            value={imageUrls}
                            max={10}
                            onChange={(urls) => {
                                setImageUrls(urls);
                                const imageCount =
                                    uploadedImages.length > 0
                                        ? uploadedImages.length
                                        : urls.length;
                                setArticle((current) => ({
                                    ...current,
                                    coverImageIndex: Math.min(
                                        current.coverImageIndex,
                                        Math.max(
                                            imageCount - 1,
                                            0,
                                        ),
                                    ),
                                }));
                            }}
                        />
                    </div>
                </section>
            </div>

            {editorOpen && (
                <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 p-3 sm:p-5">
                    <form
                        onSubmit={saveArticle}
                        className="max-h-[94vh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
                    >
                        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-neutral-100 bg-white p-5 sm:p-6">
                            <div>
                                <h2 className="text-xl font-bold text-neutral-900">
                                    {editingId ? 'Edit artikel' : 'Artikel baru'}
                                </h2>
                                <p className="mt-1 text-sm text-neutral-500">
                                    Gunakan toolbar untuk memformat teks.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={resetEditor}
                                aria-label="Tutup editor"
                                className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100"
                            >
                                <Icon name="x" size={18} />
                            </button>
                        </div>

                        <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[1.1fr_0.9fr]">
                            <div className="space-y-4">
                                {error && (
                                    <p
                                        role="alert"
                                        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                                    >
                                        {error}
                                    </p>
                                )}
                                <label className="block space-y-2">
                                    <span className="text-sm font-semibold text-neutral-700">
                                        Judul artikel
                                    </span>
                                    <input
                                        required
                                        minLength={3}
                                        maxLength={200}
                                        value={article.title}
                                        onChange={(event) =>
                                            setArticle({
                                                ...article,
                                                title: event.target.value,
                                            })
                                        }
                                        className={inputClass}
                                        placeholder="Contoh: Panduan merawat aset fakultas"
                                    />
                                </label>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <label className="block space-y-2">
                                        <span className="text-sm font-semibold text-neutral-700">
                                            Kategori
                                        </span>
                                        <input
                                            required
                                            maxLength={80}
                                            value={article.category}
                                            onChange={(event) =>
                                                setArticle({
                                                    ...article,
                                                    category: event.target.value,
                                                })
                                            }
                                            className={inputClass}
                                            placeholder="Panduan"
                                        />
                                    </label>
                                    <label className="block space-y-2">
                                        <span className="text-sm font-semibold text-neutral-700">
                                            Urutan tampil
                                        </span>
                                        <input
                                            required
                                            type="number"
                                            min={0}
                                            max={9999}
                                            value={article.sortOrder}
                                            onChange={(event) =>
                                                setArticle({
                                                    ...article,
                                                    sortOrder: Number(
                                                        event.target.value,
                                                    ),
                                                })
                                            }
                                            className={inputClass}
                                        />
                                    </label>
                                </div>
                                <label className="block space-y-2">
                                    <span className="flex items-center justify-between text-sm font-semibold text-neutral-700">
                                        Tags artikel
                                        <span className="font-normal text-neutral-400">
                                            Maksimal 10, pisahkan dengan koma
                                        </span>
                                    </span>
                                    <input
                                        maxLength={420}
                                        value={article.tagsText}
                                        onChange={(event) =>
                                            setArticle({
                                                ...article,
                                                tagsText: event.target.value,
                                            })
                                        }
                                        className={inputClass}
                                        placeholder="peminjaman, panduan, aset"
                                    />
                                </label>
                                <label className="block space-y-2">
                                    <span className="flex items-center justify-between text-sm font-semibold text-neutral-700">
                                        Ringkasan
                                        <span className="font-normal text-neutral-400">
                                            {article.excerpt.length}/400
                                        </span>
                                    </span>
                                    <textarea
                                        required
                                        minLength={5}
                                        maxLength={400}
                                        rows={3}
                                        value={article.excerpt}
                                        onChange={(event) =>
                                            setArticle({
                                                ...article,
                                                excerpt: event.target.value,
                                            })
                                        }
                                        className={`${inputClass} resize-y`}
                                        placeholder="Ringkasan singkat yang tampil pada kartu artikel."
                                    />
                                </label>
                                <div className="space-y-2">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <label
                                            htmlFor="article-content"
                                            className="text-sm font-semibold text-neutral-700"
                                        >
                                            Isi artikel
                                        </label>
                                        <span className="text-xs text-neutral-400">
                                            Format teks sederhana
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap gap-1 rounded-t-xl border border-b-0 border-neutral-200 bg-neutral-50 p-2">
                                        {editorTools.map((tool) => (
                                            <button
                                                key={tool.label}
                                                type="button"
                                                onClick={() =>
                                                    insertMarkdown(
                                                        tool.prefix,
                                                        tool.suffix,
                                                        'line' in tool &&
                                                            tool.line,
                                                        'select' in tool &&
                                                            tool.select,
                                                    )
                                                }
                                                className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-100"
                                            >
                                                {tool.label}
                                            </button>
                                        ))}
                                    </div>
                                    <textarea
                                        id="article-content"
                                        ref={contentRef}
                                        required
                                        minLength={10}
                                        maxLength={20000}
                                        rows={12}
                                        value={article.content}
                                        onChange={(event) =>
                                            setArticle({
                                                ...article,
                                                content: event.target.value,
                                            })
                                        }
                                        className={`${inputClass} resize-y rounded-t-none font-mono text-[13px] leading-6`}
                                        placeholder={'## Judul bagian\n\nTulis isi artikel di sini. Gunakan **tebal**, *miring*, dan - daftar.'}
                                    />
                                    <p className="text-xs text-neutral-500">
                                        Tautan dan teks diformat dengan aman;
                                        HTML tidak dijalankan.
                                    </p>
                                </div>
                                <label className="flex items-center gap-3 rounded-xl border border-neutral-200 p-3">
                                    <input
                                        type="checkbox"
                                        checked={article.isPublished}
                                        onChange={(event) =>
                                            setArticle({
                                                ...article,
                                                isPublished:
                                                    event.target.checked,
                                            })
                                        }
                                        className="size-4 accent-orange-600"
                                    />
                                    <span>
                                        <span className="block text-sm font-semibold text-neutral-800">
                                            Publikasikan artikel
                                        </span>
                                        <span className="mt-0.5 block text-xs text-neutral-500">
                                            Artikel langsung tampil di landing
                                            page setelah disimpan.
                                        </span>
                                    </span>
                                </label>
                            </div>

                            <div className="space-y-5">
                                <section className="rounded-xl border border-neutral-200 p-4">
                                    <div className="flex items-start justify-between gap-4">
                                        <div>
                                            <h3 className="text-sm font-bold text-neutral-900">
                                                Galeri gambar
                                            </h3>
                                            <p className="mt-1 text-xs text-neutral-500">
                                                Maksimal 10 gambar, 5 MB per
                                                gambar, gabungan hingga 20 MB.
                                            </p>
                                        </div>
                                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-neutral-200 px-3 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50">
                                            <Icon name="image-plus" size={15} />
                                            Tambah gambar
                                            <input
                                                type="file"
                                                accept="image/jpeg,image/png,image/webp"
                                                multiple
                                                onChange={(event) => {
                                                    addImages(
                                                        event.target.files,
                                                    );
                                                    event.target.value = '';
                                                }}
                                                className="sr-only"
                                            />
                                        </label>
                                    </div>
                                    {selectedImages.length ? (
                                        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                                            {selectedImages.map(
                                                (image, index) => (
                                                    <div
                                                        key={`${image}-${index}`}
                                                        className={`relative overflow-hidden rounded-xl border-2 ${article.coverImageIndex === index ? 'border-primary-500' : 'border-transparent'}`}
                                                    >
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setArticle({
                                                                    ...article,
                                                                    coverImageIndex:
                                                                        index,
                                                                })
                                                            }
                                                            aria-label={`Jadikan gambar ${index + 1} sebagai sampul`}
                                                            className="block aspect-[4/3] w-full"
                                                        >
                                                            <FallbackImage
                                                                src={image}
                                                                fallback="content"
                                                                alt={`Gambar artikel ${index + 1}`}
                                                                className="h-full w-full object-cover"
                                                            />
                                                        </button>
                                                        {article.coverImageIndex ===
                                                            index && (
                                                            <span className="absolute bottom-1 left-1 rounded bg-primary-600 px-2 py-1 text-[10px] font-semibold text-white">
                                                                Sampul
                                                            </span>
                                                        )}
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                removeImage(
                                                                    index,
                                                                )
                                                            }
                                                            aria-label={`Hapus gambar ${index + 1}`}
                                                            className="absolute top-1 right-1 inline-flex size-7 items-center justify-center rounded-full bg-black/65 text-white hover:bg-red-600"
                                                        >
                                                            <Icon
                                                                name="x"
                                                                size={14}
                                                            />
                                                        </button>
                                                    </div>
                                                ),
                                            )}
                                        </div>
                                    ) : (
                                        <p className="mt-4 rounded-lg bg-neutral-50 p-4 text-center text-xs text-neutral-500">
                                            Belum ada gambar. Artikel tetap
                                            dapat dipublikasikan tanpa gambar.
                                        </p>
                                    )}
                                </section>
                                <section className="rounded-xl border border-neutral-200 p-4">
                                    <h3 className="text-sm font-bold text-neutral-900">
                                        Pratinjau isi
                                    </h3>
                                    <div className="mt-3 max-h-80 overflow-y-auto rounded-lg bg-neutral-50 p-4 text-sm leading-7 text-neutral-700">
                                        <MarkdownContent
                                            content={article.content}
                                        />
                                    </div>
                                </section>
                            </div>
                        </div>

                        <div className="sticky bottom-0 flex flex-col-reverse gap-3 border-t border-neutral-100 bg-white p-5 sm:flex-row sm:justify-end sm:px-6">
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
                                className="rounded-xl bg-charcoal-900 px-5 py-3 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50"
                            >
                                {saving ? 'Menyimpan...' : 'Simpan artikel'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <CrudDetailDialog
                open={detailTarget !== null}
                title={detailTarget?.title ?? 'Detail Artikel'}
                subtitle={detailTarget?.category}
                onClose={() => setDetailTarget(null)}
                fields={
                    detailTarget
                        ? [
                              {
                                  label: 'Tag',
                                  value: detailTarget.tags.join(', '),
                              },
                              {
                                  label: 'Ringkasan',
                                  value: detailTarget.excerpt,
                              },
                              {
                                  label: 'Urutan',
                                  value: String(detailTarget.sortOrder),
                              },
                              {
                                  label: 'Status',
                                  value: detailTarget.isPublished
                                      ? 'Dipublikasikan'
                                      : 'Draf',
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
                    <>
                        {detailTarget.images.length > 0 && (
                            <ModalImageGallery
                                images={detailTarget.images}
                                label="Gambar artikel"
                                altText={detailTarget.title}
                                fallback="content"
                            />
                        )}
                        <section>
                            <h3 className="mb-3 text-sm font-bold text-neutral-900">
                                Isi artikel
                            </h3>
                            <MarkdownContent
                                content={detailTarget.content}
                                className="text-sm leading-6 text-neutral-700"
                            />
                        </section>
                    </>
                )}
            </CrudDetailDialog>
            <ConfirmDeleteDialog
                open={deleteTarget !== null}
                title="Hapus artikel?"
                description={`Artikel “${deleteTarget?.title ?? ''}” beserta gambarnya akan dihapus permanen.`}
                onCancel={() => setDeleteTarget(null)}
                onConfirm={() => void deleteArticle()}
                loading={saving}
            />
        </DashboardLayout>
    );
}
