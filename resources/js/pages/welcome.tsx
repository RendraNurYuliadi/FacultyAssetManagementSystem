import { useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import FloatingActions from '../components/FloatingActions';
import SplashScreen from '../components/SplashScreen';

import HeroSection from '../sections/HeroSection';
import OverviewSection from '../sections/OverviewSection';
import DesktopDownloadSection from '../sections/DesktopDownloadSection';
import AboutSection from '../sections/AboutSection';
import FeaturesSection from '../sections/FeaturesSection';
import HowItWorksSection from '../sections/HowItWorksSection';
import BookingCalendarSection from '../sections/BookingCalendarSection';
import AssetCatalogSection from '../sections/AssetCatalogSection';
import ArticlesSection from '../sections/ArticlesSection';
import TestimonialsSection from '../sections/TestimonialsSection';
import FAQSection from '../sections/FAQSection';
import EmailSubscriptionSection from '../sections/EmailSubscriptionSection';
import ContactSection from '../sections/ContactSection';
import AssetFlowSection from '../sections/AssetFlowSection';
import FacultiesSection from '../sections/FacultiesSection';
import { usePage } from '../lib/next-compat';
import {
    managementErrorMessage,
    managementRequest,
} from '../lib/management-client';
import type { Asset } from '../data/landing';
import type { OverviewMetrics } from '../sections/OverviewSection';

type LandingSource = NonNullable<Asset['source']>;
type LandingLocation = NonNullable<Asset['locationDetails']>;

type CatalogResponseAsset = {
    id: string;
    code: string;
    name: string;
    category: string;
    quantity: number;
    condition: string;
    status: string;
    createdAt: string;
    acquisitionDate: string;
    price: number;
    fundingSource: string;
    description: string;
    images: string[];
    borrowingProgress?: Asset['borrowingProgress'];
    source: LandingSource | null;
    location: (LandingLocation & { id?: string }) | null;
};

type PublicCatalogResponse = {
    assets: CatalogResponseAsset[];
    summary: {
        totalBorrowings: number;
        pendingApprovals: number;
        pendingDamageReports: number;
    };
};

type LandingBorrowing = {
    approvalStatus: string;
};

type LandingComplaint = {
    status: string;
};

type LandingDashboardData = {
    assets: Asset[];
    metrics: OverviewMetrics;
};

function getOverviewMetrics(
    assets: Asset[],
    borrowingSummary: Pick<
        OverviewMetrics,
        'pendingApprovals' | 'totalBorrowings' | 'pendingDamageReports'
    >,
    isPersonalScope: boolean,
): OverviewMetrics {
    return {
        totalAssets: assets.length,
        borrowedAssets: assets.filter(
            (asset) => asset.status === 'Dipinjam',
        ).length,
        inspectionRequired: assets.filter(
            (asset) =>
                asset.status === 'Diproses Pengembalian' ||
                asset.condition === 'Rusak Ringan' ||
                asset.condition === 'Rusak Berat',
        ).length,
        maintenanceAssets: assets.filter(
            (asset) => asset.status === 'Maintenance',
        ).length,
        availableAssets: assets.filter(
            (asset) => asset.status === 'Tersedia',
        ).length,
        pendingApprovals: borrowingSummary.pendingApprovals,
        totalBorrowings: borrowingSummary.totalBorrowings,
        pendingDamageReports: borrowingSummary.pendingDamageReports,
        isPersonalScope,
    };
}

function mapLandingAsset(asset: CatalogResponseAsset, index: number): Asset {
    const location = asset.location;
    const source = asset.source;

    return {
        id: index + 1,
        borrowingAssetId: asset.id,
        name: asset.name,
        category: asset.category,
        quantity: asset.quantity,
        location: location?.name || source?.name || 'Lokasi belum diatur',
        status: asset.status,
        condition: asset.condition,
        createdAt: asset.createdAt,
        acquisitionDate: asset.acquisitionDate,
        price: asset.price,
        fundingSource: asset.fundingSource,
        description:
            asset.description || source?.description || 'Belum ada keterangan.',
        image:
            asset.images[0] ||
            source?.images?.[0] ||
            location?.images?.[0] ||
            '',
        code: asset.code,
        images: asset.images,
        borrowingProgress: asset.borrowingProgress,
        source,
        locationDetails: location,
    };
}

export default function Welcome() {
    const { auth } = usePage<{
        auth: { user: { id: string; role: string } | null };
    }>().props;
    const [liveData, setLiveData] = useState<LandingDashboardData | null>(null);
    const [dataLoadError, setDataLoadError] = useState('');
    const [publicCatalogAssets, setPublicCatalogAssets] = useState<Asset[] | null>(
        null,
    );
    const [publicOverviewMetrics, setPublicOverviewMetrics] =
        useState<OverviewMetrics | null>(null);
    const [publicCatalogLoading, setPublicCatalogLoading] = useState(true);
    const [publicCatalogError, setPublicCatalogError] = useState('');
    const [scrollProgress, setScrollProgress] = useState(0);

    useEffect(() => {
        let frameId = 0;

        const updateScrollProgress = () => {
            window.cancelAnimationFrame(frameId);
            frameId = window.requestAnimationFrame(() => {
                const scrollableHeight =
                    document.documentElement.scrollHeight -
                    window.innerHeight;
                const progress =
                    scrollableHeight > 0
                        ? Math.min(
                              100,
                              Math.max(
                                  0,
                                  (window.scrollY / scrollableHeight) * 100,
                              ),
                          )
                        : 0;
                setScrollProgress(progress);
            });
        };

        updateScrollProgress();
        window.addEventListener('scroll', updateScrollProgress, {
            passive: true,
        });
        window.addEventListener('resize', updateScrollProgress);

        return () => {
            window.cancelAnimationFrame(frameId);
            window.removeEventListener('scroll', updateScrollProgress);
            window.removeEventListener('resize', updateScrollProgress);
        };
    }, []);

    useEffect(() => {
        const user = auth.user;
        if (!user) {
            setLiveData(null);
            setDataLoadError('');
            return;
        }

        setLiveData(null);
        setDataLoadError('');
        let active = true;
        const scope =
            user.role === 'admin' || user.role === 'pengelola'
                ? '?scope=all'
                : '';

        Promise.all([
            managementRequest<{ assets: CatalogResponseAsset[] }>(
                '/api/catalog/assets',
            ),
            managementRequest<{ borrowings: LandingBorrowing[] }>(
                `/api/borrowings${scope}`,
            ),
            managementRequest<{ complaints: LandingComplaint[] }>(
                '/api/complaints',
            ),
        ])
            .then(([catalog, borrowingData, complaintData]) => {
                if (!active) return;
                if (
                    !Array.isArray(catalog.assets) ||
                    !Array.isArray(borrowingData.borrowings) ||
                    !Array.isArray(complaintData.complaints)
                ) {
                    throw new Error('Data beranda tidak valid.');
                }

                const assets = catalog.assets.map(mapLandingAsset);
                const borrowings = borrowingData.borrowings;
                const metrics = getOverviewMetrics(
                    assets,
                    {
                        totalBorrowings: borrowings.length,
                        pendingApprovals: borrowings.filter(
                            (borrowing) =>
                                borrowing.approvalStatus ===
                                'Menunggu Persetujuan',
                        ).length,
                        pendingDamageReports: complaintData.complaints.filter(
                            (complaint) => complaint.status === 'Menunggu',
                        ).length,
                    },
                    user.role !== 'admin' && user.role !== 'pengelola',
                );

                setLiveData({ assets, metrics });
                setDataLoadError('');
            })
            .catch((error: unknown) => {
                if (active) {
                    setDataLoadError(managementErrorMessage(error));
                    setLiveData(null);
                }
            });

        return () => {
            active = false;
        };
    }, [auth.user?.id, auth.user?.role]);

    useEffect(() => {
        if (auth.user) {
            setPublicCatalogAssets(null);
            setPublicOverviewMetrics(null);
            setPublicCatalogLoading(false);
            setPublicCatalogError('');
            return;
        }

        let active = true;
        setPublicCatalogAssets(null);
        setPublicOverviewMetrics(null);
        setPublicCatalogLoading(true);
        setPublicCatalogError('');

        managementRequest<PublicCatalogResponse>(
            '/api/public/assets',
            { cacheDurationMs: 0 },
        )
            .then((response) => {
                if (
                    !Array.isArray(response.assets) ||
                    !Number.isSafeInteger(response.summary?.totalBorrowings) ||
                    response.summary.totalBorrowings < 0 ||
                    !Number.isSafeInteger(response.summary?.pendingApprovals) ||
                    response.summary.pendingApprovals < 0 ||
                    !Number.isSafeInteger(
                        response.summary?.pendingDamageReports,
                    ) ||
                    response.summary.pendingDamageReports < 0
                ) {
                    throw new Error('Data ringkasan publik tidak valid.');
                }
                if (active) {
                    const assets = response.assets.map(mapLandingAsset);
                    setPublicCatalogAssets(assets);
                    setPublicOverviewMetrics(
                        getOverviewMetrics(
                            assets,
                            response.summary,
                            false,
                        ),
                    );
                }
            })
            .catch((error: unknown) => {
                if (active) {
                    setPublicCatalogError(
                        managementErrorMessage(error),
                    );
                }
            })
            .finally(() => {
                if (active) setPublicCatalogLoading(false);
            });

        return () => {
            active = false;
        };
    }, [auth.user?.id, auth.user?.role]);

    useEffect(() => {
        const revealTargets = document.querySelectorAll<HTMLElement>(
            'main > section > div:not([class*="pointer-events-none"]), main > section article, main > section form, main > section [class*="grid"] > button, main > footer > div',
        );

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return;
        }

        if (!('IntersectionObserver' in window)) {
            revealTargets.forEach((element) => {
                element.classList.add('scroll-reveal-visible');
            });
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    entry.target.classList.toggle(
                        'scroll-reveal-visible',
                        entry.isIntersecting,
                    );
                });
            },
            {
                rootMargin: '0px 0px -10% 0px',
                threshold: 0.08,
            },
        );

        revealTargets.forEach((element, index) => {
            element.classList.add('scroll-reveal');
            element.style.setProperty(
                '--scroll-reveal-delay',
                `${(index % 6) * 65}ms`,
            );
            observer.observe(element);
        });

        return () => observer.disconnect();
    }, []);

    return (
        <main className="landing-page min-h-screen overflow-x-clip bg-surface-primary text-text-primary">
            <div
                className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-1 bg-transparent"
                aria-hidden="true"
            >
                <div
                    className="h-full origin-left bg-primary-500 shadow-[0_0_12px_rgba(249,115,22,0.45)] transition-[width] duration-150 ease-out"
                    style={{ width: `${scrollProgress}%` }}
                />
            </div>

            <Navbar />

            <HeroSection />
            <OverviewSection
                metrics={
                    auth.user
                        ? liveData?.metrics
                        : (publicOverviewMetrics ?? undefined)
                }
                isLoading={
                    auth.user
                        ? !liveData && !dataLoadError
                        : publicCatalogLoading
                }
                loadError={auth.user ? dataLoadError : publicCatalogError}
            />
            <DesktopDownloadSection />
            <AssetFlowSection />
            <AboutSection />
            <FacultiesSection />
            <FeaturesSection />
            <HowItWorksSection />
            <BookingCalendarSection />
            <AssetCatalogSection
                assets={
                    auth.user
                        ? liveData?.assets ?? []
                        : publicCatalogAssets ?? []
                }
                isLive={
                    auth.user
                        ? Boolean(liveData)
                        : publicCatalogAssets !== null
                }
                isLoading={
                    auth.user
                        ? !liveData && !dataLoadError
                        : publicCatalogLoading
                }
                loadError={auth.user ? dataLoadError : publicCatalogError}
            />
            <ArticlesSection />
            <TestimonialsSection />
            <FAQSection />
            <EmailSubscriptionSection />
            <ContactSection />
            <Footer />
            <FloatingActions />
            <SplashScreen />
        </main>
    );
}
