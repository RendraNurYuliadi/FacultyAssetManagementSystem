import FallbackImage from '../FallbackImage';

type Props = {
    location: {
        code: string;
        name: string;
        type: string;
        address: string;
        area: string;
        responsible: string;
        phone: string;
        description: string;
        images: string[];
        createdAt: string;
        updatedAt: string;
    };
    onImageClick: (index: number) => void;
};

export default function LocationDetailsSummary({
    location,
    onImageClick,
}: Props) {
    return (
        <section className="space-y-4 rounded-xl border border-orange-100 bg-[#FFFCF8] p-4 text-xs text-neutral-600 sm:col-span-2">
            <header className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-neutral-500">
                        Lokasi terpilih
                    </p>
                    <h4 className="mt-1 break-words text-sm font-bold text-neutral-900">
                        {location.name}
                    </h4>
                </div>
                <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-neutral-700">
                    {location.code}
                </span>
            </header>

            <div className="space-y-2">
                <p className="font-semibold text-neutral-800">
                    Foto lokasi ({location.images.length})
                </p>
                {location.images.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                        {location.images.map((image, index) => (
                            <button
                                key={`${image}-${index}`}
                                type="button"
                                onClick={() => onImageClick(index)}
                                aria-label={`Lihat foto lokasi ${index + 1}`}
                                className="size-16 shrink-0 overflow-hidden rounded-lg border border-neutral-200 bg-white"
                            >
                                <FallbackImage
                                    src={image}
                                    fallback="asset"
                                    alt={`Foto lokasi ${index + 1} ${location.name}`}
                                    className="block h-full w-full object-cover"
                                />
                            </button>
                        ))}
                    </div>
                ) : (
                    <p className="text-neutral-500">Belum ada foto lokasi.</p>
                )}
            </div>

            <dl className="grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-neutral-100 bg-white p-3">
                    <dt className="text-[10px] text-neutral-500">Jenis</dt>
                    <dd className="mt-1 break-words font-medium text-neutral-800">
                        {location.type || '-'}
                    </dd>
                </div>
                <div className="rounded-lg border border-neutral-100 bg-white p-3 max-md:p-2">
                    <dt className="text-[10px] text-neutral-500 max-md:text-[9px]">
                        Area
                    </dt>
                    <dd className="mt-1 break-words font-medium text-neutral-800 max-md:text-[10px] max-md:leading-4">
                        {location.area || '-'}
                    </dd>
                </div>
                <div className="col-span-2 rounded-lg border border-neutral-100 bg-white p-3">
                    <dt className="text-[10px] text-neutral-500">Alamat</dt>
                    <dd className="mt-1 break-words font-medium text-neutral-800">
                        {location.address || '-'}
                    </dd>
                </div>
                <div className="rounded-lg border border-neutral-100 bg-white p-3 max-md:p-2">
                    <dt className="text-[10px] text-neutral-500 max-md:text-[9px]">
                        Penanggung jawab
                    </dt>
                    <dd className="mt-1 break-words font-medium text-neutral-800 max-md:text-[10px] max-md:leading-4">
                        {location.responsible || '-'}
                    </dd>
                </div>
                <div className="rounded-lg border border-neutral-100 bg-white p-3">
                    <dt className="text-[10px] text-neutral-500">Telepon</dt>
                    <dd className="mt-1 break-words font-medium text-neutral-800">
                        {location.phone || '-'}
                    </dd>
                </div>
                <div className="col-span-2 rounded-lg border border-neutral-100 bg-white p-3">
                    <dt className="text-[10px] text-neutral-500">Deskripsi</dt>
                    <dd className="mt-1 break-words font-medium text-neutral-800">
                        {location.description || '-'}
                    </dd>
                </div>
                <div className="rounded-lg border border-neutral-100 bg-white p-3">
                    <dt className="text-[10px] text-neutral-500">Dibuat</dt>
                    <dd className="mt-1 break-words font-medium text-neutral-800">
                        {location.createdAt || '-'}
                    </dd>
                </div>
                <div className="rounded-lg border border-neutral-100 bg-white p-3">
                    <dt className="text-[10px] text-neutral-500">
                        Diperbarui
                    </dt>
                    <dd className="mt-1 break-words font-medium text-neutral-800">
                        {location.updatedAt || '-'}
                    </dd>
                </div>
            </dl>
        </section>
    );
}
