import { useEffect, useState } from 'react';
import SectionHeading from '../components/SectionHeading';
import Icon from '../components/Icon';
import ModalImageGallery from '../components/ModalImageGallery';
import MarkdownContent from '../components/MarkdownContent';
import {
    managementErrorMessage,
    managementRequest,
} from '../lib/management-client';
import type { LandingArticle } from '../types/landing-content';

function formatArticleDate(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(date);
}

export default function ArticlesSection() {
    const [articles, setArticles] = useState<LandingArticle[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [active, setActive] = useState(0);
    const [selectedArticle, setSelectedArticle] =
        useState<LandingArticle | null>(null);

    const visibleCount = 3;
    const maxStart = Math.max(0, articles.length - visibleCount);

    useEffect(() => {
        let current = true;
        managementRequest<{ articles: LandingArticle[] }>(
            '/api/landing/articles',
        )
            .then((result) => {
                if (!current) return;
                setArticles(result.articles);
                setLoadError('');
            })
            .catch((error: unknown) => {
                if (current) setLoadError(managementErrorMessage(error));
            })
            .finally(() => {
                if (current) setLoading(false);
            });

        return () => {
            current = false;
        };
    }, []);

    function move(direction: number) {
        setActive((current) =>
            Math.max(0, Math.min(maxStart, current + direction)),
        );
    }

    // Tutup modal dengan tombol Escape
    useEffect(() => {
        if (!selectedArticle) return;

        const previousOverflow = document.body.style.overflow;

        function handleEscape(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                setSelectedArticle(null);
            }
        }

        document.addEventListener('keydown', handleEscape);
        document.body.style.overflow = 'hidden';

        return () => {
            document.removeEventListener('keydown', handleEscape);
            document.body.style.overflow = previousOverflow;
        };
    }, [selectedArticle]);

    return (
        <>
            <section
                id="artikel"
                className="landing-section relative overflow-hidden bg-surface-warm px-space-lg py-space-section-sm sm:py-space-section lg:px-space-2xl lg:py-space-section-lg"
            >
                {/* Soft Background Accent */}
                <div className="pointer-events-none absolute -top-32 -right-32 size-[420px] rounded-full bg-orange-200/30 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-40 -left-32 size-[420px] rounded-full bg-white/80 blur-3xl" />

                <div className="relative mx-auto max-w-7xl">
                    {/* Section Heading */}
                    <div className="flex flex-col gap-space-xl sm:flex-row sm:items-end sm:justify-between">
                        <SectionHeading
                            eyebrow="Wawasan & Panduan"
                            title="Memahami pengelolaan aset lebih jauh."
                            description="Materi edukasi seputar pengelolaan dan pemanfaatan fasilitas fakultas."
                            centered={false}
                        />

                        {/* Carousel Navigation */}
                        <div className="flex gap-space-sm">
                            <button
                                type="button"
                                onClick={() => move(-1)}
                                disabled={active === 0}
                                aria-label="Artikel sebelumnya"
                                className="flex h-11 w-11 items-center justify-center rounded-xl border border-orange-100 bg-white text-[#171717] shadow-sm transition-all duration-300 hover:border-[#F97316] hover:bg-[#FFF0E3] hover:text-[#EA580C] disabled:cursor-not-allowed disabled:opacity-30"
                            >
                                <Icon name="chevron-left" />
                            </button>

                            <button
                                type="button"
                                onClick={() => move(1)}
                                disabled={active === maxStart}
                                aria-label="Artikel berikutnya"
                                className="flex h-11 w-11 items-center justify-center rounded-xl border border-orange-100 bg-white text-[#171717] shadow-sm transition-all duration-300 hover:border-[#F97316] hover:bg-[#FFF0E3] hover:text-[#EA580C] disabled:cursor-not-allowed disabled:opacity-30"
                            >
                                <Icon name="chevron-right" />
                            </button>
                        </div>
                    </div>

                    {/* Article Cards */}
                    <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:mt-16 lg:grid-cols-3">
                        {articles
                            .slice(active, active + visibleCount)
                            .map((article, index) => {
                                const coverImage =
                                    article.images[article.coverImageIndex];
                                return (
                                <button
                                    key={article.id}
                                    type="button"
                                    onClick={() => setSelectedArticle(article)}
                                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-orange-100/80 bg-white text-left shadow-[0_8px_30px_rgba(23,23,23,0.05)] transition-all duration-500 hover:-translate-y-2 hover:border-orange-300 hover:shadow-[0_22px_45px_rgba(234,88,12,0.13)]"
                                >
                                    {/* Image Area */}
                                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#FFF0E3]">
                                        {coverImage ? (
                                            <img
                                                src={coverImage}
                                                alt={article.title}
                                                loading="lazy"
                                                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                                            />
                                        ) : (
                                            <div className="flex h-full items-center justify-center text-orange-300">
                                                <Icon name="image" size={40} />
                                            </div>
                                        )}

                                        {/* Image Overlay */}
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/10 transition-opacity duration-500 group-hover:from-black/65" />

                                        {/* Article Number */}
                                        <span className="absolute top-5 left-5 flex h-10 w-10 items-center justify-center rounded-xl border border-white/30 bg-black/20 text-sm font-semibold text-white backdrop-blur-md">
                                            {String(
                                                active + index + 1,
                                            ).padStart(2, '0')}
                                        </span>

                                        {/* Category */}
                                        <span className="absolute top-5 right-5 rounded-full border border-white/40 bg-white/95 px-3.5 py-2 text-[10px] font-bold tracking-[0.12em] text-[#EA580C] shadow-sm backdrop-blur-md">
                                            {article.category}
                                        </span>

                                        {/* Image Caption */}
                                        <div className="absolute right-6 bottom-6 left-6">
                                            <div className="mb-3 flex items-center gap-2">
                                                <span className="h-1.5 w-1.5 rounded-full bg-[#F97316]" />
                                                <span className="text-[10px] font-semibold tracking-[0.18em] text-white/80">
                                                    FAMS INSIGHT
                                                </span>
                                            </div>

                                            <h3 className="line-clamp-2 text-xl leading-snug font-bold text-white sm:text-2xl">
                                                {article.title}
                                            </h3>
                                        </div>
                                    </div>

                                    {/* Card Content */}
                                    <div className="flex flex-1 flex-col p-6 sm:p-7">
                                        <p className="line-clamp-3 text-sm leading-7 text-gray-500">
                                            {article.excerpt}
                                        </p>
                                        {(article.tags ?? []).length > 0 && (
                                            <div className="mt-4 flex flex-wrap gap-1.5">
                                                {article.tags.map((tag) => (
                                                    <span
                                                        key={tag}
                                                        className="rounded-full bg-orange-50 px-2.5 py-1 text-[10px] font-medium text-orange-800"
                                                    >
                                                        {tag}
                                                    </span>
                                                ))}
                                            </div>
                                        )}

                                        {/* Card Footer */}
                                        <div className="mt-auto pt-7">
                                            <div className="flex items-center justify-between border-t border-orange-100 pt-5">
                                                <span className="text-xs font-semibold tracking-wide text-[#171717] transition-colors duration-300 group-hover:text-[#EA580C]">
                                                    Jelajahi artikel
                                                </span>

                                                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF0E3] text-[#EA580C] transition-all duration-300 group-hover:rotate-[-45deg] group-hover:bg-[#F97316] group-hover:text-white">
                                                    <Icon
                                                        name="arrow-up-right"
                                                        size={19}
                                                    />
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Bottom Accent */}
                                    <div className="absolute bottom-0 left-0 h-1 w-0 bg-[#F97316] transition-all duration-500 group-hover:w-full" />
                                </button>
                                );
                            })}
                    </div>

                    {!articles.length && (
                        <div className="mt-8 rounded-2xl border border-orange-100 bg-white/80 p-8 text-center">
                            <p className="text-sm text-gray-600">
                                {loading
                                    ? 'Memuat artikel...'
                                    : loadError
                                      ? `Artikel belum dapat dimuat: ${loadError}`
                                      : 'Belum ada artikel yang dipublikasikan.'}
                            </p>
                        </div>
                    )}

                    {/* Carousel Indicators */}
                    <div
                        className="mt-space-2xl flex justify-center gap-space-sm"
                        aria-label="Posisi carousel artikel"
                    >
                        {Array.from({ length: maxStart + 1 }).map(
                            (_, index) => (
                                <button
                                    key={index}
                                    type="button"
                                    onClick={() => setActive(index)}
                                    aria-label={`Tampilkan artikel mulai dari urutan ${index + 1}`}
                                    aria-current={active === index}
                                    className={`h-1.5 rounded-full transition-all duration-300 ${
                                        active === index
                                            ? 'w-8 bg-[#F97316]'
                                            : 'w-2 bg-orange-200 hover:bg-[#EA580C]'
                                    }`}
                                />
                            ),
                        )}
                    </div>

                    {/* Content Notice */}
                    {loadError && articles.length > 0 && (
                    <p role="status" className="mt-5 text-center text-caption text-gray-500">
                        Sebagian konten tidak dapat diperbarui saat ini.
                    </p>
                    )}
                </div>
            </section>

            {/* Article Detail Modal */}
            {selectedArticle && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-[#171717]/75 p-4 backdrop-blur-md sm:p-6"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setSelectedArticle(null);
                        }
                    }}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="article-modal-title"
                        className="relative grid h-[min(92vh,900px)] w-full max-w-7xl grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-[0_30px_100px_rgba(0,0,0,0.25)] lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:grid-rows-1"
                    >
                        {/* Close Button */}
                        <button
                            type="button"
                            onClick={() => setSelectedArticle(null)}
                            aria-label="Tutup artikel"
                            className="absolute top-4 right-4 z-20 flex h-10 w-10 items-center justify-center rounded-xl border border-white/40 bg-white/95 text-gray-800 shadow-lg backdrop-blur-md transition-all duration-300 hover:rotate-90 hover:bg-[#F97316] hover:text-white"
                        >
                            <Icon name="close" size={18} />
                        </button>

                        <div className="order-1 min-h-0 overflow-y-auto border-b border-orange-100 bg-[#FFFCF8] p-4 sm:p-6 lg:order-2 lg:border-b-0 lg:border-l">
                            <ModalImageGallery
                                key={selectedArticle.id}
                                images={selectedArticle.images}
                                initialIndex={selectedArticle.coverImageIndex}
                                label="Galeri artikel"
                                altText={selectedArticle.title}
                            />
                            <div className="mt-4 rounded-xl border border-orange-100 bg-white p-4">
                                <p className="text-[10px] font-bold tracking-[0.16em] text-orange-700">
                                    FAMS INSIGHT
                                </p>
                                <p className="mt-1 text-xs leading-5 text-neutral-600">
                                    Dokumentasi visual untuk artikel{' '}
                                    {selectedArticle.category.toLowerCase()}.
                                </p>
                            </div>
                        </div>

                        {/* Modal Content Panel */}
                        <div className="order-2 min-h-0 overflow-y-auto bg-white lg:order-1">
                            <div className="flex-1 p-6 sm:p-9 lg:p-11">
                                {/* Modal Eyebrow */}
                                <div className="flex items-center gap-3">
                                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF0E3] text-[#EA580C]">
                                        <Icon name="book" size={17} />
                                    </span>

                                    <div>
                                        <p className="text-[10px] font-bold tracking-[0.16em] text-[#EA580C]">
                                            ARTIKEL & EDUKASI
                                        </p>
                                        <p className="mt-0.5 text-[10px] text-gray-400">
                                            Faculty Asset Management System
                                        </p>
                                    </div>
                                </div>

                                {/* Article Title */}
                                <h2
                                    id="article-modal-title"
                                    className="mt-6 text-2xl leading-tight font-bold tracking-tight text-[#171717] sm:text-3xl"
                                >
                                    {selectedArticle.title}
                                </h2>
                                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                                    <span className="rounded-full bg-orange-50 px-3 py-1 font-semibold text-orange-800">
                                        {selectedArticle.category}
                                    </span>
                                    {formatArticleDate(
                                        selectedArticle.updatedAt,
                                    ) && (
                                        <span>
                                            Diperbarui{' '}
                                            {formatArticleDate(
                                                selectedArticle.updatedAt,
                                            )}
                                        </span>
                                    )}
                                </div>
                                {(selectedArticle.tags ?? []).length > 0 && (
                                    <div className="mt-4 flex flex-wrap gap-2">
                                        {selectedArticle.tags.map((tag) => (
                                            <span
                                                key={tag}
                                                className="rounded-full border border-orange-100 bg-white px-3 py-1 text-xs font-medium text-neutral-700"
                                            >
                                                #{tag}
                                            </span>
                                        ))}
                                    </div>
                                )}

                                {/* Accent Divider */}
                                <div className="mt-7 flex items-center gap-2">
                                    <span className="h-1 w-12 rounded-full bg-[#F97316]" />
                                    <span className="h-1 w-3 rounded-full bg-orange-200" />
                                    <span className="h-1 w-1 rounded-full bg-orange-100" />
                                </div>

                                {/* Article Description */}
                                <div className="mt-8">
                                    <p className="mb-3 text-[10px] font-bold tracking-[0.16em] text-gray-400">
                                        RINGKASAN
                                    </p>

                                    <p className="mb-7 rounded-2xl border border-orange-100 bg-[#FFFAF5] p-4 text-sm leading-7 text-neutral-700">
                                        {selectedArticle.excerpt}
                                    </p>
                                    <p className="mb-3 text-[10px] font-bold tracking-[0.16em] text-gray-400">
                                        ISI ARTIKEL
                                    </p>
                                    <MarkdownContent
                                        content={selectedArticle.content}
                                        className="text-sm leading-8 text-gray-600 sm:text-base"
                                    />
                                </div>

                                {/* Information Note */}
                                <div className="mt-9 flex gap-3 rounded-xl border border-orange-100 bg-[#FFF7ED] p-4">
                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FFF0E3] text-[#EA580C]">
                                        <Icon name="info" size={17} />
                                    </span>

                                    <div>
                                        <p className="text-xs font-semibold text-[#171717]">
                                            Informasi FAMS
                                        </p>
                                        <p className="mt-1 text-xs leading-6 text-gray-500">
                                            Konten informasi resmi dari FAMS.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Modal Footer */}
                            <div className="flex flex-col gap-4 border-t border-orange-100 bg-[#FFFCF8] px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-9 lg:px-11">
                                <p className="text-[10px] font-medium tracking-wide text-gray-400">
                                    FACULTY ASSET MANAGEMENT SYSTEM
                                </p>

                                <button
                                    type="button"
                                    onClick={() => setSelectedArticle(null)}
                                    className="inline-flex h-11 items-center justify-center gap-3 rounded-xl bg-charcoal-900 px-6 text-xs font-semibold text-white transition-all duration-300 hover:bg-[#EA580C]"
                                >
                                    Tutup artikel
                                    <Icon name="arrow-right" size={16} />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
