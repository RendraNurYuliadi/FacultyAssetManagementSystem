import { useEffect, useState } from 'react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import FallbackImage from '../../components/FallbackImage';
import Icon from '../../components/Icon';
import StatusBadge from '../../components/dashboard/StatusBadge';
import { managementErrorMessage, managementRequest } from '../../lib/management-client';

type PublicAsset = {
    id: string;
    code: string;
    name: string;
    category: string;
    quantity: number;
    condition: string;
    status: string;
    description: string;
    images: string[];
    source: {
        code?: string;
        name?: string;
        type?: string;
        brand?: string;
        model?: string;
        unit?: string;
        status?: string;
    } | null;
    location: {
        code?: string;
        name?: string;
        type?: string;
        address?: string;
        area?: string;
    } | null;
};

export default function PublicAssetDetail({ code }: { code: string }) {
    const [asset, setAsset] = useState<PublicAsset | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        managementRequest<{ asset: PublicAsset }>(
            `/api/public/assets/${encodeURIComponent(code)}`,
        )
            .then((result) => {
                if (active) setAsset(result.asset);
            })
            .catch((requestError: unknown) => {
                if (active)
                    setError(managementErrorMessage(requestError));
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [code]);

    return (
        <div className="min-h-screen bg-surface-warm text-text-primary">
            <Navbar />
            <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
                {loading ? (
                    <div className="rounded-2xl border border-neutral-200 bg-white p-10 text-center text-sm text-neutral-500">
                        Memuat detail aset...
                    </div>
                ) : error || !asset ? (
                    <div className="rounded-2xl border border-red-200 bg-white p-10 text-center">
                        <Icon name="search-x" size={32} className="mx-auto text-red-500" />
                        <h1 className="mt-4 text-xl font-bold text-neutral-950">
                            Aset tidak ditemukan
                        </h1>
                        <p className="mt-2 text-sm text-neutral-500">
                            {error || 'Kode aset tidak tersedia atau telah dihapus.'}
                        </p>
                        <a
                            href="/"
                            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-neutral-950 px-5 py-3 text-sm font-semibold text-white"
                        >
                            <Icon name="arrow-left" size={16} />
                            Kembali ke landing page
                        </a>
                    </div>
                ) : (
                    <section className="overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-[0_20px_60px_rgba(23,23,23,0.08)]">
                        <div className="grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                            <div className="min-h-[360px] bg-neutral-100 p-5 sm:p-8">
                                <FallbackImage
                                    src={asset.images[0]}
                                    fallback="asset"
                                    alt={asset.name}
                                    className="h-full min-h-[320px] w-full rounded-2xl border border-neutral-200 object-cover"
                                />
                            </div>
                            <div className="p-6 sm:p-10">
                                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary-700">
                                    Detail Aset Publik
                                </p>
                                <h1 className="mt-3 text-3xl font-bold text-neutral-950">
                                    {asset.name}
                                </h1>
                                <p className="mt-2 text-sm font-medium text-neutral-500">
                                    {asset.code}
                                </p>
                                <div className="mt-5">
                                    <StatusBadge status={asset.status} />
                                </div>
                                <p className="mt-6 text-sm leading-6 text-neutral-600">
                                    {asset.description || 'Tidak ada deskripsi aset.'}
                                </p>

                                <dl className="mt-8 grid gap-3 sm:grid-cols-2">
                                    {[
                                        ['Kategori', asset.category],
                                        ['Kondisi', asset.condition],
                                        ['Jumlah', `${asset.quantity} unit`],
                                        ['Lokasi', asset.location?.name || '-'],
                                        ['Jenis lokasi', asset.location?.type || '-'],
                                        ['Area', asset.location?.area || '-'],
                                        ['Kode sumber', asset.source?.code || '-'],
                                        ['Merek / model', [asset.source?.brand, asset.source?.model].filter(Boolean).join(' / ') || '-'],
                                    ].map(([label, value]) => (
                                        <div key={label} className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                                            <dt className="text-[10px] font-semibold uppercase tracking-wide text-neutral-400">
                                                {label}
                                            </dt>
                                            <dd className="mt-1 text-sm font-semibold text-neutral-800">
                                                {label === 'Kondisi' ? (
                                                    <StatusBadge status={value} />
                                                ) : (
                                                    value
                                                )}
                                            </dd>
                                        </div>
                                    ))}
                                </dl>
                            </div>
                        </div>
                    </section>
                )}
            </main>
            <Footer />
        </div>
    );
}
