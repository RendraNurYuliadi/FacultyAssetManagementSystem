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
import MasterDataImportControls from '../../../components/dashboard/MasterDataImportControls';
import Icon from '../../../components/Icon';
import Pagination from '../../../components/Pagination';
import {
    managementErrorMessage,
    managementRequest,
} from '../../../lib/management-client';
import type { LandingFAQ } from '../../../types/landing-content';
import { nextNumberedUniqueValue } from '../../../lib/duplicate';
import {
    CARD_GRID_PAGE_SIZE,
    getAdaptiveAssetCardClass,
} from '../../../lib/asset-grid';

type FAQInput = Pick<
    LandingFAQ,
    'question' | 'answer' | 'showOnLanding' | 'sortOrder'
>;

type FAQResponse = {
    faqs: LandingFAQ[];
    displayLimit: number;
};

const emptyFAQ: FAQInput = {
    question: '',
    answer: '',
    showOnLanding: true,
    sortOrder: 1,
};

const PAGE_SIZE = CARD_GRID_PAGE_SIZE;

const inputClass =
    'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition focus:border-neutral-500 focus:ring-2 focus:ring-neutral-100';

export default function LandingFAQs() {
    const [faqs, setFaqs] = useState<LandingFAQ[]>([]);
    const [displayLimit, setDisplayLimit] = useState(8);
    const [limitDraft, setLimitDraft] = useState('8');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [editorOpen, setEditorOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [faq, setFaq] = useState<FAQInput>(emptyFAQ);
    const [deleteTarget, setDeleteTarget] = useState<LandingFAQ | null>(null);
    const [detailTarget, setDetailTarget] = useState<LandingFAQ | null>(null);
    const [page, setPage] = useState(1);
    const [viewMode, setViewMode] = useState<'table' | 'card'>('card');

    const loadFAQs = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const result = await managementRequest<FAQResponse>(
                '/api/admin/landing/faqs',
            );
            setFaqs(result.faqs);
            setDisplayLimit(result.displayLimit);
            setLimitDraft(String(result.displayLimit));
        } catch (requestError: unknown) {
            setError(managementErrorMessage(requestError));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadFAQs();
    }, [loadFAQs]);

    const visibleCount = faqs.filter((item) => item.showOnLanding).length;
    const totalPages = Math.max(1, Math.ceil(faqs.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages);
    const paginatedFAQs = faqs.slice(
        (safePage - 1) * PAGE_SIZE,
        safePage * PAGE_SIZE,
    );

    useEffect(() => {
        if (page > totalPages) setPage(totalPages);
    }, [page, totalPages]);

    function resetEditor() {
        setEditorOpen(false);
        setEditingId(null);
        setFaq(emptyFAQ);
        setError('');
    }

    function startCreate() {
        setFaq({ ...emptyFAQ, sortOrder: faqs.length + 1 });
        setEditingId(null);
        setError('');
        setEditorOpen(true);
    }

    function startEdit(item: LandingFAQ) {
        setFaq({
            question: item.question,
            answer: item.answer,
            showOnLanding: item.showOnLanding,
            sortOrder: item.sortOrder,
        });
        setEditingId(item.id);
        setError('');
        setEditorOpen(true);
    }

    function startDuplicate(item: LandingFAQ) {
        setFaq({
            question: nextNumberedUniqueValue(
                item.question,
                faqs.map((faqItem) => faqItem.question),
            ),
            answer: item.answer,
            showOnLanding: false,
            sortOrder: faqs.length + 1,
        });
        setEditingId(null);
        setError('');
        setEditorOpen(true);
    }

    async function saveFAQ(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setSaving(true);
        setError('');
        try {
            await managementRequest(
                editingId
                    ? `/api/admin/landing/faqs/${editingId}`
                    : '/api/admin/landing/faqs',
                {
                    method: editingId ? 'PATCH' : 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(faq),
                },
            );
            resetEditor();
            await loadFAQs();
        } catch (requestError: unknown) {
            setError(managementErrorMessage(requestError));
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
                '/api/admin/landing/faqs/settings',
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
        } catch (requestError: unknown) {
            setError(managementErrorMessage(requestError));
        } finally {
            setSaving(false);
        }
    }

    async function toggleLanding(item: LandingFAQ) {
        setSaving(true);
        setError('');
        try {
            await managementRequest(`/api/admin/landing/faqs/${item.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    question: item.question,
                    answer: item.answer,
                    showOnLanding: !item.showOnLanding,
                    sortOrder: item.sortOrder,
                }),
            });
            setDetailTarget((current) =>
                current?.id === item.id
                    ? { ...current, showOnLanding: !item.showOnLanding }
                    : current,
            );
            await loadFAQs();
        } catch (requestError: unknown) {
            setError(managementErrorMessage(requestError));
        } finally {
            setSaving(false);
        }
    }

    async function deleteFAQ() {
        if (!deleteTarget) return;
        setSaving(true);
        setError('');
        try {
            await managementRequest(
                `/api/admin/landing/faqs/${deleteTarget.id}`,
                { method: 'DELETE' },
            );
            setDeleteTarget(null);
            await loadFAQs();
        } catch (requestError: unknown) {
            setError(managementErrorMessage(requestError));
        } finally {
            setSaving(false);
        }
    }

    return (
        <DashboardLayout>
            <Head title="Kelola FAQ | FAMS" />
            <div className="space-y-6 pb-8">
                <DashboardPageBanner
                    eyebrow="Panduan & Pengaturan"
                    title="Kelola FAQ"
                    description="Tulis pertanyaan dan jawaban, atur urutannya, lalu pilih FAQ yang ingin ditampilkan kepada pengunjung landing page."
                />

                <DashboardMetricGrid
                    alignActionsOnMobile
                    mobileToolbarRows
                    mobileSecondaryActions={null}
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            <MasterDataImportControls
                                entity="faqs"
                                onImported={loadFAQs}
                                compactOnMobile
                            />
                            <button
                                type="button"
                                aria-label="Tambah FAQ"
                                title="Tambah FAQ"
                                onClick={startCreate}
                                className="dashboard-mobile-icon-action inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary-500 px-4 text-sm font-semibold text-white transition hover:bg-primary-600"
                            >
                                <Icon name="plus" size={17} />
                                <span className="dashboard-mobile-icon-action-label">
                                    Tambah FAQ
                                </span>
                            </button>
                        </div>
                    }
                    metrics={[
                        {
                            label: 'Semua FAQ',
                            value: faqs.length,
                            icon: 'help-circle',
                            description: 'Pertanyaan tersimpan',
                        },
                        {
                            label: 'Dipilih untuk Landing',
                            value: visibleCount,
                            icon: 'eye',
                            description: `Maksimal ${displayLimit} ditampilkan`,
                        },
                        {
                            label: 'Jumlah Ditampilkan',
                            value: Math.min(visibleCount, displayLimit),
                            icon: 'list-checks',
                            description: 'Mengikuti urutan FAQ',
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
                                Jumlah FAQ di landing page
                            </h2>
                            <p className="mt-1 text-sm text-neutral-500">
                                FAQ yang dicentang akan ditampilkan sesuai
                                urutan. Batas tampilan dapat diatur dari 1
                                sampai 50.
                            </p>
                        </div>
                        <form
                            onSubmit={saveDisplayLimit}
                            className="flex gap-2"
                        >
                            <label>
                                <span className="sr-only">
                                    Jumlah FAQ yang ditampilkan
                                </span>
                                <input
                                    required
                                    type="number"
                                    min={1}
                                    max={50}
                                    value={limitDraft}
                                    onChange={(event) =>
                                        setLimitDraft(event.target.value)
                                    }
                                    className={`${inputClass} w-24`}
                                />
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
                            Daftar Pertanyaan
                        </h2>
                        <p className="mt-1 text-sm text-neutral-500">
                            Angka urutan paling kecil tampil lebih dahulu.
                        </p>
                    </div>
                    {loading ? (
                        <p className="p-8 text-center text-sm text-neutral-500">
                            Memuat FAQ...
                        </p>
                    ) : faqs.length ? (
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
                                    {paginatedFAQs.map((item) => (
                                        <button
                                            key={item.id}
                                            type="button"
                                            aria-label={`Buka detail FAQ: ${item.question}`}
                                            onClick={() => setDetailTarget(item)}
                                            className={`flex min-h-48 flex-col rounded-xl border border-neutral-200 bg-white p-5 text-left transition hover:border-neutral-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 ${getAdaptiveAssetCardClass(paginatedFAQs.length)}`}
                                        >
                                            <span className="flex w-full items-center justify-between gap-3">
                                                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-sm font-bold text-orange-700">
                                                    {item.sortOrder}
                                                </span>
                                                <span
                                                    title={item.showOnLanding ? 'Tampil' : 'Disembunyikan'}
                                                    aria-label={item.showOnLanding ? 'Tampil' : 'Disembunyikan'}
                                                    className={`mobile-card-status inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                                        item.showOnLanding
                                                            ? 'bg-emerald-50 text-emerald-700'
                                                            : 'bg-neutral-100 text-neutral-600'
                                                    }`}
                                                >
                                                    <Icon
                                                        name={item.showOnLanding ? 'eye' : 'eye-off'}
                                                        size={13}
                                                        className="mobile-card-status-icon"
                                                    />
                                                    <span className="mobile-card-status-label">
                                                        {item.showOnLanding
                                                            ? 'Tampil'
                                                            : 'Disembunyikan'}
                                                    </span>
                                                </span>
                                            </span>
                                            <span className="mt-4 line-clamp-3 font-semibold leading-5 text-neutral-900">
                                                {item.question}
                                            </span>
                                            <span className="mt-2 line-clamp-4 whitespace-pre-wrap text-sm leading-5 text-neutral-600">
                                                {item.answer}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[1250px] text-left text-sm">
                                        <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
                                            <tr>
                                                <th className="px-5 py-3">
                                                    Pertanyaan
                                                </th>
                                                <th className="px-5 py-3">
                                                    Jawaban
                                                </th>
                                                <th className="px-5 py-3">
                                                    Urutan
                                                </th>
                                                <th className="px-5 py-3">
                                                    Landing Page
                                                </th>
                                                <th className="px-5 py-3 text-right">
                                                    Aksi
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-neutral-100">
                                            {paginatedFAQs.map((item) => (
                                                <tr key={item.id}>
                                                    <td className="w-[360px] px-5 py-4">
                                                        <p className="font-semibold text-neutral-900">{item.question}</p>
                                                    </td>
                                                    <td className="w-[440px] px-5 py-4">
                                                        <p className="line-clamp-3 whitespace-pre-wrap text-xs leading-5 text-neutral-600">
                                                            {item.answer}
                                                        </p>
                                                    </td>
                                                    <td className="px-5 py-4 text-neutral-600">{item.sortOrder}</td>
                                                    <td className="px-5 py-4">
                                                        <label className="flex items-center gap-2 text-xs font-medium text-neutral-600">
                                                            <input
                                                                type="checkbox"
                                                                checked={item.showOnLanding}
                                                                disabled={saving}
                                                                onChange={() =>
                                                                    void toggleLanding(item)
                                                                }
                                                                className="size-4 accent-orange-600"
                                                            />
                                                            Tampilkan
                                                        </label>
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
                                    {Math.min(safePage * PAGE_SIZE, faqs.length)} dari {faqs.length} FAQ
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
                                <Icon name="help-circle" size={22} />
                            </span>
                            <h3 className="mt-4 font-semibold text-neutral-900">
                                Belum ada FAQ
                            </h3>
                            <p className="mt-1 text-sm text-neutral-500">
                                Tambahkan pertanyaan umum agar pengunjung lebih
                                mudah memahami layanan FAMS.
                            </p>
                        </div>
                    )}
                </section>
            </div>

            {editorOpen && (
                <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 p-4">
                    <form
                        onSubmit={saveFAQ}
                        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
                    >
                        <div className="flex items-start justify-between gap-4 border-b border-neutral-100 p-5 sm:p-6">
                            <div>
                                <h2 className="text-xl font-bold text-neutral-900">
                                    {editingId ? 'Edit FAQ' : 'Tambah FAQ'}
                                </h2>
                                <p className="mt-1 text-sm text-neutral-500">
                                    Isi pertanyaan dan jawaban yang jelas untuk
                                    pengguna.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={resetEditor}
                                aria-label="Tutup form FAQ"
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
                            <label className="block space-y-2">
                                <span className="text-sm font-semibold text-neutral-700">
                                    Pertanyaan
                                </span>
                                <input
                                    required
                                    minLength={5}
                                    maxLength={250}
                                    value={faq.question}
                                    onChange={(event) =>
                                        setFaq({
                                            ...faq,
                                            question: event.target.value,
                                        })
                                    }
                                    className={inputClass}
                                />
                            </label>
                            <label className="block space-y-2">
                                <span className="text-sm font-semibold text-neutral-700">
                                    Jawaban
                                </span>
                                <textarea
                                    required
                                    minLength={5}
                                    maxLength={3000}
                                    rows={6}
                                    value={faq.answer}
                                    onChange={(event) =>
                                        setFaq({
                                            ...faq,
                                            answer: event.target.value,
                                        })
                                    }
                                    className={`${inputClass} resize-y`}
                                />
                            </label>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <label className="block space-y-2">
                                    <span className="text-sm font-semibold text-neutral-700">
                                        Urutan tampil
                                    </span>
                                    <input
                                        required
                                        type="number"
                                        min={1}
                                        max={9999}
                                        value={faq.sortOrder}
                                        onChange={(event) =>
                                            setFaq({
                                                ...faq,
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
                                        checked={faq.showOnLanding}
                                        onChange={(event) =>
                                            setFaq({
                                                ...faq,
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
                                {saving ? 'Menyimpan...' : 'Simpan FAQ'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <CrudDetailDialog
                open={detailTarget !== null}
                title={detailTarget?.question ?? 'Detail FAQ'}
                subtitle={
                    detailTarget
                        ? `Urutan ${detailTarget.sortOrder}`
                        : undefined
                }
                onClose={() => setDetailTarget(null)}
                stickyFooter
                fields={
                    detailTarget
                        ? [
                              {
                                  label: 'Jawaban',
                                  value: detailTarget.answer,
                              },
                              {
                                  label: 'Ditampilkan di landing page',
                                  value: detailTarget.showOnLanding
                                      ? 'Ya'
                                      : 'Tidak',
                              },
                              {
                                  label: 'Dibuat',
                                  value: detailTarget.createdAt,
                              },
                              {
                                  label: 'Diperbarui',
                                  value: detailTarget.updatedAt,
                              },
                          ]
                        : []
                }
            >
                {detailTarget && (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-5">
                        <label className="flex items-center gap-2 text-xs font-semibold text-neutral-600">
                            <input
                                type="checkbox"
                                checked={detailTarget.showOnLanding}
                                disabled={saving}
                                onChange={() => void toggleLanding(detailTarget)}
                                className="size-4 accent-orange-600"
                            />
                            Tampilkan di landing page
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
                title="Hapus FAQ?"
                description={`Pertanyaan “${deleteTarget?.question ?? ''}” akan dihapus permanen.`}
                onCancel={() => setDeleteTarget(null)}
                onConfirm={() => void deleteFAQ()}
                loading={saving}
            />
        </DashboardLayout>
    );
}
