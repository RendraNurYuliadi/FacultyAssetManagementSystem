import { useEffect, useState } from 'react';
import SectionHeading from '../components/SectionHeading';
import Icon from '../components/Icon';
import LandingArticleCard from '../components/landing/LandingArticleCard';
import LandingArticleModal from '../components/landing/LandingArticleModal';
import {
    managementErrorMessage,
    managementRequest,
} from '../lib/management-client';
import type { LandingArticle } from '../types/landing-content';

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

    return (
        <>
            <section
                id="artikel"
                className="landing-section relative overflow-hidden bg-surface-warm px-space-lg py-space-section-sm sm:py-space-section lg:px-space-2xl lg:py-space-section-lg"
            >
                <div className="pointer-events-none absolute -top-32 -right-32 size-[420px] rounded-full bg-orange-200/30 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-40 -left-32 size-[420px] rounded-full bg-white/80 blur-3xl" />

                <div className="relative mx-auto max-w-7xl">
                    <div className="flex flex-col gap-space-xl sm:flex-row sm:items-end sm:justify-between">
                        <SectionHeading
                            eyebrow="Wawasan & Panduan"
                            title="Memahami pengelolaan aset lebih jauh."
                            description="Materi edukasi seputar pengelolaan dan pemanfaatan fasilitas fakultas."
                            centered={false}
                        />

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

                    <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:mt-16 lg:grid-cols-3">
                        {articles
                            .slice(active, active + visibleCount)
                            .map((article, index) => (
                                <LandingArticleCard
                                    key={article.id}
                                    article={article}
                                    number={active + index + 1}
                                    onClick={() =>
                                        setSelectedArticle(article)
                                    }
                                />
                            ))}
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

                    {loadError && articles.length > 0 && (
                        <p
                            role="status"
                            className="mt-5 text-center text-caption text-gray-500"
                        >
                            Sebagian konten tidak dapat diperbarui saat ini.
                        </p>
                    )}
                </div>
            </section>

            {selectedArticle && (
                <LandingArticleModal
                    article={selectedArticle}
                    onClose={() => setSelectedArticle(null)}
                />
            )}
        </>
    );
}
