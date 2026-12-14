import { useState } from 'react';
import FallbackImage, { type FallbackKind } from './FallbackImage';

type Props = {
    images: string[];
    label: string;
    altText: string;
    initialIndex?: number;
    fallback?: FallbackKind;
    onImageClick?: (index: number) => void;
};

export default function ModalImageGallery({
    images,
    label,
    altText,
    initialIndex = 0,
    fallback = 'asset',
    onImageClick,
}: Props) {
    const [activeIndex, setActiveIndex] = useState(initialIndex);
    const currentIndex = Math.min(activeIndex, Math.max(images.length - 1, 0));
    const activeImage = images[currentIndex];

    return (
        <section className="min-w-0 w-full max-w-full rounded-xl border border-neutral-200 bg-white p-3 sm:p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="text-xs font-semibold text-neutral-800">
                    {label}
                </h3>
                <span className="text-[10px] text-neutral-500">
                    {images.length} foto
                </span>
            </div>

            {activeImage ? (
                <>
                    <div className="flex aspect-[16/10] min-w-0 w-full max-w-full items-center justify-center overflow-hidden rounded-lg bg-neutral-100">
                        {onImageClick ? (
                            <button
                                type="button"
                                onClick={() => onImageClick(currentIndex)}
                                aria-label={`Perbesar foto ${currentIndex + 1}`}
                                className="h-full min-w-0 w-full"
                            >
                                <FallbackImage
                                    src={activeImage}
                                    fallback={fallback}
                                    alt={`${altText} ${currentIndex + 1}`}
                                    className="block h-full w-full max-w-full object-contain"
                                />
                            </button>
                        ) : (
                            <FallbackImage
                                src={activeImage}
                                fallback={fallback}
                                alt={`${altText} ${currentIndex + 1}`}
                                className="block h-full w-full max-w-full object-contain"
                            />
                        )}
                    </div>
                    {images.length > 1 && (
                        <div
                            className="mt-3 flex min-w-0 w-full max-w-full gap-2 overflow-x-auto pb-1"
                            aria-label={`Pilihan foto ${label.toLowerCase()}`}
                        >
                            {images.map((image, index) => (
                                <button
                                    key={`${image}-${index}`}
                                    type="button"
                                    onClick={() => setActiveIndex(index)}
                                    aria-label={`Tampilkan foto ${index + 1} dari ${images.length}`}
                                    aria-pressed={currentIndex === index}
                                    className={`size-14 shrink-0 overflow-hidden rounded-lg border-2 transition sm:size-16 ${
                                        currentIndex === index
                                            ? 'border-orange-500'
                                            : 'border-transparent hover:border-orange-200'
                                    }`}
                                >
                                    <FallbackImage
                                        src={image}
                                        fallback={fallback}
                                        alt=""
                                        className="h-full w-full object-cover"
                                    />
                                </button>
                            ))}
                        </div>
                    )}
                </>
            ) : (
                <div className="aspect-[16/10] min-w-0 w-full max-w-full overflow-hidden rounded-lg bg-neutral-100">
                    <FallbackImage
                        src={null}
                        fallback={fallback}
                        alt={`${altText}, foto belum tersedia`}
                        className="block h-full w-full max-w-full object-contain"
                    />
                </div>
            )}
        </section>
    );
}
