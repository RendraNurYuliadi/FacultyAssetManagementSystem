import { useEffect, useMemo, useState } from 'react';
import { Head } from '@/lib/next-compat';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import AssetManagementBanner from '../../components/dashboard/AssetManagementBanner';
import DashboardMetricCard from '../../components/dashboard/DashboardMetricCard';
import DashboardMetricVisibility from '../../components/dashboard/DashboardMetricVisibility';
import ResponsiveIconSelect from '../../components/dashboard/ResponsiveIconSelect';
import Icon from '../../components/Icon';
import LandingArticleCard from '../../components/landing/LandingArticleCard';
import LandingArticleModal from '../../components/landing/LandingArticleModal';
import Pagination from '../../components/Pagination';
import {
    managementErrorMessage,
    managementRequest,
} from '../../lib/management-client';
import {
    CARD_GRID_PAGE_SIZE,
    getAdaptiveAssetCardClass,
    getAdaptiveAssetGridClass,
} from '../../lib/asset-grid';
import type { LandingArticle } from '../../types/landing-content';

const PAGE_SIZE = CARD_GRID_PAGE_SIZE;

export default function ArticleLibrary() {
    const [articles, setArticles] = useState<LandingArticle[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);
    const [search, setSearch] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('Semua');
    const [page, setPage] = useState(1);
    const [selectedArticle, setSelectedArticle] =
        useState<LandingArticle | null>(null);

    useEffect(() => {
        let active = true;
        setLoading(true);
        setLoadError('');

        managementRequest<{ articles: LandingArticle[] }>(
            '/api/landing/articles',
        )
            .then((result) => {
                if (!Array.isArray(result.articles)) {
                    throw new Error('Data artikel tidak valid.');
                }
                if (active) setArticles(result.articles);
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

    const categories = useMemo(
        () =>
            [...new Set(articles.map((article) => article.category.trim()))]
                .filter(Boolean)
                .sort((left, right) => left.localeCompare(right, 'id')),
        [articles],
    );
    const filteredArticles = useMemo(() => {
        const query = search.trim().toLocaleLowerCase('id');
        return articles.filter((article) => {
            const matchesSearch =
                !query ||
                [
                    article.title,
                    article.category,
                    article.excerpt,
                    ...article.tags,
                ]
                    .join(' ')
                    .toLocaleLowerCase('id')
                    .includes(query);
            const matchesCategory =
                categoryFilter === 'Semua' ||
                article.category === categoryFilter;
            return matchesSearch && matchesCategory;
        });
    }, [articles, categoryFilter, search]);

    const totalPages = Math.ceil(filteredArticles.length / PAGE_SIZE);
    const paginatedArticles = filteredArticles.slice(
        (page - 1) * PAGE_SIZE,
        page * PAGE_SIZE,
    );
    const stats = [
        {
            label: 'Artikel dipublikasikan',
            value: articles.length,
            icon: 'file-text' as const,
            description: 'Artikel yang dapat dibaca',
        },
        {
            label: 'Kategori',
            value: categories.length,
            icon: 'layers' as const,
            description: 'Topik artikel tersedia',
        },
        {
            label: 'Ditampilkan',
            value: Math.min(PAGE_SIZE, filteredArticles.length),
            icon: 'eye' as const,
            description: 'Artikel per halaman',
        },
    ];

    function resetFilters() {
        setSearch('');
        setCategoryFilter('Semua');
        setPage(1);
    }

    return (
        <DashboardLayout>
            <Head title="Artikel & Edukasi | FAMS" />
            <div className="w-full min-w-0 space-y-6 pb-8">
                <AssetManagementBanner
                    title="Jelajahi Artikel."
                    description="Baca panduan dan wawasan seputar pengelolaan serta pemanfaatan fasilitas fakultas."
                    contextLabel="Artikel & Edukasi"
                    icon="file-text"
                    statusLabel={`${articles.length} artikel diterbitkan`}
                />

                <DashboardMetricVisibility
                    alignActionsOnMobile
                    actions={
                        <>
                            <div className="hidden items-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm text-neutral-600 md:flex">
                                <span className="h-2 w-2 rounded-full bg-neutral-800" />
                                <span>{articles.length} artikel tersedia</span>
                            </div>
                            <div className="dashboard-mobile-filter-tools">
                                <ResponsiveIconSelect
                                    icon="layers"
                                    value={categoryFilter}
                                    onChange={(value) => {
                                        setCategoryFilter(value);
                                        setPage(1);
                                    }}
                                    ariaLabel="Filter kategori artikel"
                                    active={categoryFilter !== 'Semua'}
                                    className="rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-700 outline-none focus:border-neutral-500"
                                    mobileOnly
                                >
                                    <option value="Semua">Semua Kategori</option>
                                    {categories.map((category) => (
                                        <option key={category} value={category}>
                                            {category}
                                        </option>
                                    ))}
                                </ResponsiveIconSelect>
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    aria-label="Reset filter artikel"
                                    title="Reset filter artikel"
                                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-600 transition hover:bg-neutral-50"
                                >
                                    <Icon name="refresh-cw" size={15} />
                                </button>
                            </div>
                        </>
                    }
                >
                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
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

                <section className="rounded-2xl border border-neutral-200 bg-white p-4">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                        <div className="relative flex-1">
                            <Icon
                                name="search"
                                size={16}
                                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-neutral-400"
                            />
                            <input
                                type="search"
                                value={search}
                                onChange={(event) => {
                                    setSearch(event.target.value);
                                    setPage(1);
                                }}
                                placeholder="Cari judul, kategori, tag, atau isi artikel..."
                                aria-label="Cari artikel"
                                className="w-full rounded-xl border border-neutral-200 bg-neutral-50 py-3 pr-4 pl-10 text-sm outline-none transition focus:border-neutral-500 focus:bg-white"
                            />
                        </div>

                        <div className="dashboard-mobile-filter-in-search">
                            <select
                                value={categoryFilter}
                                onChange={(event) => {
                                    setCategoryFilter(event.target.value);
                                    setPage(1);
                                }}
                                aria-label="Filter kategori artikel"
                                className="rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-700 outline-none focus:border-neutral-500"
                            >
                                <option value="Semua">Semua Kategori</option>
                                {categories.map((category) => (
                                    <option key={category} value={category}>
                                        {category}
                                    </option>
                                ))}
                            </select>

                            <button
                                type="button"
                                onClick={resetFilters}
                                className="rounded-xl border border-neutral-200 px-4 py-3 text-sm font-medium text-neutral-600 transition hover:bg-neutral-100"
                            >
                                Reset
                            </button>
                        </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs text-neutral-400">
                        <span>
                            Menampilkan{' '}
                            {filteredArticles.length === 0
                                ? 0
                                : (page - 1) * PAGE_SIZE + 1}
                            –{Math.min(page * PAGE_SIZE, filteredArticles.length)} dari{' '}
                            {filteredArticles.length} artikel
                        </span>
                        <span>Konten artikel terpublikasi</span>
                    </div>
                </section>

                {loading ? (
                    <div className="rounded-2xl border border-neutral-200 bg-white px-5 py-16 text-center text-sm text-neutral-500">
                        Memuat artikel...
                    </div>
                ) : loadError ? (
                    <div
                        role="alert"
                        className="rounded-2xl border border-red-200 bg-white px-5 py-12 text-center"
                    >
                        <p className="text-sm font-semibold text-neutral-800">
                            Artikel tidak dapat dimuat
                        </p>
                        <p className="mt-2 text-sm text-neutral-500">
                            {loadError}
                        </p>
                        <button
                            type="button"
                            onClick={() => setReloadKey((current) => current + 1)}
                            className="mt-4 rounded-xl bg-neutral-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-neutral-700"
                        >
                            Coba lagi
                        </button>
                    </div>
                ) : paginatedArticles.length ? (
                    <div
                        className={`grid gap-5 ${getAdaptiveAssetGridClass(paginatedArticles.length)}`}
                    >
                        {paginatedArticles.map((article, index) => (
                            <LandingArticleCard
                                key={article.id}
                                article={article}
                                number={(page - 1) * PAGE_SIZE + index + 1}
                                variant="stacked"
                                className={getAdaptiveAssetCardClass(
                                    paginatedArticles.length,
                                )}
                                onClick={() => setSelectedArticle(article)}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="rounded-2xl border border-dashed border-neutral-300 bg-white px-5 py-16 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-400">
                            <Icon name="file-text" size={27} />
                        </div>
                        <h3 className="mt-4 text-sm font-semibold text-neutral-800">
                            Artikel tidak ditemukan
                        </h3>
                        <p className="mt-1 text-xs text-neutral-500">
                            Coba ubah kata kunci atau kategori artikel.
                        </p>
                        <button
                            type="button"
                            onClick={resetFilters}
                            className="mt-4 text-xs font-semibold text-neutral-800 underline underline-offset-4"
                        >
                            Reset pencarian
                        </button>
                    </div>
                )}

                <Pagination
                    page={page}
                    totalPages={totalPages}
                    onChange={setPage}
                />
            </div>

            {selectedArticle && (
                <LandingArticleModal
                    article={selectedArticle}
                    onClose={() => setSelectedArticle(null)}
                />
            )}
        </DashboardLayout>
    );
}
