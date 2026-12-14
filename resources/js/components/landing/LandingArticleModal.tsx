import { useEffect, type ReactNode } from 'react';
import Icon from '../Icon';
import MarkdownContent from '../MarkdownContent';
import ModalImageGallery from '../ModalImageGallery';
import type { LandingArticle } from '../../types/landing-content';

type Props = {
    article: LandingArticle;
    onClose: () => void;
    actions?: ReactNode;
    adminDetails?: { label: string; value: string }[];
    showCloseButton?: boolean;
};

function formatArticleDate(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(date);
}

export default function LandingArticleModal({
    article,
    onClose,
    actions,
    adminDetails = [],
    showCloseButton = true,
}: Props) {
    useEffect(() => {
        const previousOverflow = document.body.style.overflow;

        function handleEscape(event: KeyboardEvent) {
            if (event.key === 'Escape') onClose();
        }

        document.addEventListener('keydown', handleEscape);
        document.body.style.overflow = 'hidden';

        return () => {
            document.removeEventListener('keydown', handleEscape);
            document.body.style.overflow = previousOverflow;
        };
    }, [onClose]);

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#171717]/75 p-4 backdrop-blur-md sm:p-6"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="article-modal-title"
                className="mobile-standard-detail-dialog relative grid h-[min(92vh,900px)] w-full max-w-7xl grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-[0_30px_100px_rgba(0,0,0,0.25)] lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:grid-rows-[minmax(0,1fr)_auto]"
            >
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Tutup artikel"
                    className="absolute top-4 right-4 z-20 flex h-10 w-10 items-center justify-center rounded-xl border border-white/40 bg-white/95 text-gray-800 shadow-lg backdrop-blur-md transition-all duration-300 hover:rotate-90 hover:bg-[#F97316] hover:text-white"
                >
                    <Icon name="close" size={18} />
                </button>

                <div className="row-start-1 min-h-0 overflow-hidden border-b border-orange-100 bg-[#FFFCF8] p-4 sm:p-6 lg:col-start-1 lg:row-span-2 lg:border-r lg:border-b-0">
                    <ModalImageGallery
                        key={article.id}
                        images={article.images}
                        initialIndex={article.coverImageIndex}
                        label="Galeri artikel"
                        altText={article.title}
                        fallback="content"
                    />
                    <div className="mt-4 rounded-xl border border-orange-100 bg-white p-4">
                        <p className="text-[10px] font-bold tracking-[0.16em] text-orange-700">
                            FAMS INSIGHT
                        </p>
                        <p className="mt-1 text-xs leading-5 text-neutral-600">
                            Dokumentasi visual untuk artikel{' '}
                            {article.category.toLowerCase()}.
                        </p>
                    </div>
                </div>

                <div className="row-start-2 min-h-0 overflow-y-auto bg-white lg:col-start-2 lg:row-start-1">
                    <div className="flex-1 p-6 sm:p-9 lg:p-11">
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

                        <h2
                            id="article-modal-title"
                            className="mt-6 text-2xl leading-tight font-bold tracking-tight text-[#171717] sm:text-3xl"
                        >
                            {article.title}
                        </h2>
                        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                            <span className="rounded-full bg-orange-50 px-3 py-1 font-semibold text-orange-800">
                                {article.category}
                            </span>
                            {formatArticleDate(article.updatedAt) && (
                                <span>
                                    Diperbarui{' '}
                                    {formatArticleDate(article.updatedAt)}
                                </span>
                            )}
                        </div>
                        {(article.tags ?? []).length > 0 && (
                            <div className="mt-4 flex flex-wrap gap-2">
                                {article.tags.map((tag) => (
                                    <span
                                        key={tag}
                                        className="rounded-full border border-orange-100 bg-white px-3 py-1 text-xs font-medium text-neutral-700"
                                    >
                                        #{tag}
                                    </span>
                                ))}
                            </div>
                        )}
                        {adminDetails.length > 0 && (
                            <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-orange-100 bg-[#FFFCF8] p-4">
                                {adminDetails.map(({ label, value }) => (
                                    <div key={label}>
                                        <dt className="text-[10px] font-medium text-gray-400">
                                            {label}
                                        </dt>
                                        <dd className="mt-1 text-xs font-semibold text-neutral-700">
                                            {value}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        )}

                        <div className="mt-7 flex items-center gap-2">
                            <span className="h-1 w-12 rounded-full bg-[#F97316]" />
                            <span className="h-1 w-3 rounded-full bg-orange-200" />
                            <span className="h-1 w-1 rounded-full bg-orange-100" />
                        </div>

                        <div className="mt-8">
                            <p className="mb-3 text-[10px] font-bold tracking-[0.16em] text-gray-400">
                                RINGKASAN
                            </p>
                            <p className="mb-7 rounded-2xl border border-orange-100 bg-[#FFFAF5] p-4 text-sm leading-7 text-neutral-700">
                                {article.excerpt}
                            </p>
                            <p className="mb-3 text-[10px] font-bold tracking-[0.16em] text-gray-400">
                                ISI ARTIKEL
                            </p>
                            <MarkdownContent
                                content={article.content}
                                className="text-sm leading-8 text-gray-600 sm:text-base"
                            />
                        </div>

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
                </div>

                <div className="row-start-3 flex flex-col gap-4 border-t border-orange-100 bg-[#FFFCF8] px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-9 lg:col-start-2 lg:row-start-2 lg:px-11">
                    {actions ? (
                        <div className="flex flex-wrap gap-2">{actions}</div>
                    ) : (
                        <p className="text-[10px] font-medium tracking-wide text-gray-400">
                            FACULTY ASSET MANAGEMENT SYSTEM
                        </p>
                    )}
                    {showCloseButton && (
                        <button
                            type="button"
                            onClick={onClose}
                            className="inline-flex h-11 items-center justify-center gap-3 rounded-xl bg-charcoal-900 px-6 text-xs font-semibold text-white transition-all duration-300 hover:bg-[#EA580C]"
                        >
                            Tutup artikel
                            <Icon name="arrow-right" size={16} />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
