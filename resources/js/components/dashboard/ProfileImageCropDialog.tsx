'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import Icon from '../Icon';

const cropSize = 256;
const outputSize = 512;
const maxFileSize = 5 * 1024 * 1024;
const supportedImageTypes = ['image/jpeg', 'image/png', 'image/webp'];

type Props = {
    file: File | null;
    onCancel: () => void;
    onConfirm: (file: File) => void;
};

type ImageDimensions = {
    width: number;
    height: number;
};

type CropOffset = {
    x: number;
    y: number;
};

type DragOrigin = CropOffset & {
    pointerX: number;
    pointerY: number;
};

function clampOffset(
    offset: CropOffset,
    imageWidth: number,
    imageHeight: number,
): CropOffset {
    const maxX = Math.max(0, (imageWidth - cropSize) / 2);
    const maxY = Math.max(0, (imageHeight - cropSize) / 2);
    return {
        x: Math.max(-maxX, Math.min(maxX, offset.x)),
        y: Math.max(-maxY, Math.min(maxY, offset.y)),
    };
}

export default function ProfileImageCropDialog({
    file,
    onCancel,
    onConfirm,
}: Props) {
    const imageRef = useRef<HTMLImageElement>(null);
    const dragOrigin = useRef<DragOrigin | null>(null);
    const [source, setSource] = useState('');
    const [dimensions, setDimensions] = useState<ImageDimensions | null>(null);
    const [offset, setOffset] = useState<CropOffset>({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [error, setError] = useState('');
    const [cropping, setCropping] = useState(false);

    useEffect(() => {
        if (!file) {
            setSource('');
            setDimensions(null);
            return;
        }

        setError('');
        setDimensions(null);
        setOffset({ x: 0, y: 0 });
        setZoom(1);

        if (!supportedImageTypes.includes(file.type)) {
            setSource('');
            setError('Pilih foto berformat JPG, PNG, atau WEBP.');
            return;
        }
        if (file.size < 1 || file.size > maxFileSize) {
            setSource('');
            setError('Ukuran foto harus lebih dari 0 dan maksimal 5 MB.');
            return;
        }

        const objectUrl = URL.createObjectURL(file);
        setSource(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }, [file]);

    useEffect(() => {
        if (!file) return;

        const previousOverflow = document.body.style.overflow;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && !cropping) onCancel();
        };

        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [cropping, file, onCancel]);

    const baseScale = dimensions
        ? Math.max(
              cropSize / dimensions.width,
              cropSize / dimensions.height,
          )
        : 1;
    const imageWidth = dimensions
        ? dimensions.width * baseScale * zoom
        : cropSize;
    const imageHeight = dimensions
        ? dimensions.height * baseScale * zoom
        : cropSize;

    useEffect(() => {
        if (!dimensions) return;
        setOffset((current) =>
            clampOffset(current, imageWidth, imageHeight),
        );
    }, [dimensions, imageHeight, imageWidth]);

    if (!file) return null;

    function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
        if (!dimensions) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        dragOrigin.current = {
            pointerX: event.clientX,
            pointerY: event.clientY,
            x: offset.x,
            y: offset.y,
        };
    }

    function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
        const origin = dragOrigin.current;
        if (!origin || !dimensions) return;
        setOffset(
            clampOffset(
                {
                    x: origin.x + event.clientX - origin.pointerX,
                    y: origin.y + event.clientY - origin.pointerY,
                },
                imageWidth,
                imageHeight,
            ),
        );
    }

    function handlePointerUp() {
        dragOrigin.current = null;
    }

    function handleImageLoad() {
        const image = imageRef.current;
        if (!image?.naturalWidth || !image.naturalHeight) {
            setError('Foto tidak dapat dibaca. Coba pilih file gambar lain.');
            return;
        }
        setError('');
        setDimensions({
            width: image.naturalWidth,
            height: image.naturalHeight,
        });
    }

    async function applyCrop() {
        const image = imageRef.current;
        if (!image || !dimensions || !file) return;

        setCropping(true);
        setError('');
        try {
            const scale = baseScale * zoom;
            const sourceSize = cropSize / scale;
            const sourceX = Math.max(
                0,
                Math.min(
                    dimensions.width - sourceSize,
                    (imageWidth - cropSize) / (2 * scale) -
                        offset.x / scale,
                ),
            );
            const sourceY = Math.max(
                0,
                Math.min(
                    dimensions.height - sourceSize,
                    (imageHeight - cropSize) / (2 * scale) -
                        offset.y / scale,
                ),
            );
            const canvas = document.createElement('canvas');
            canvas.width = outputSize;
            canvas.height = outputSize;
            const context = canvas.getContext('2d');
            if (!context) {
                setError('Pemotongan foto gagal. Silakan coba kembali.');
                return;
            }

            context.fillStyle = '#ffffff';
            context.fillRect(0, 0, outputSize, outputSize);
            context.drawImage(
                image,
                sourceX,
                sourceY,
                sourceSize,
                sourceSize,
                0,
                0,
                outputSize,
                outputSize,
            );

            const blob = await new Promise<Blob | null>((resolve) => {
                canvas.toBlob(resolve, 'image/jpeg', 0.92);
            });
            if (!blob) {
                setError('Pemotongan foto gagal. Silakan coba kembali.');
                return;
            }

            onConfirm(
                new File([blob], 'foto-profil.jpg', {
                    type: 'image/jpeg',
                    lastModified: Date.now(),
                }),
            );
        } catch {
            setError('Foto tidak dapat dipotong. Coba pilih file gambar lain.');
        } finally {
            setCropping(false);
        }
    }

    return (
        <div
            className="fixed inset-0 z-[220] flex items-center justify-center bg-neutral-950/70 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !cropping) {
                    onCancel();
                }
            }}
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="profile-image-crop-title"
                className="w-full max-w-md rounded-2xl border border-orange-100 bg-white p-4 shadow-2xl sm:p-5"
            >
                <header className="flex items-start justify-between gap-4">
                    <div>
                        <h2
                            id="profile-image-crop-title"
                            className="font-semibold text-neutral-900"
                        >
                            Atur foto profil
                        </h2>
                        <p className="mt-1 text-xs text-neutral-500">
                            Geser foto dan atur zoom sebelum digunakan.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={cropping}
                        aria-label="Batalkan pemotongan foto"
                        className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-neutral-200 text-neutral-500 transition hover:bg-neutral-100 disabled:opacity-50"
                    >
                        <Icon name="close" size={17} />
                    </button>
                </header>

                <div
                    className="relative mx-auto mt-5 size-64 touch-none overflow-hidden rounded-full bg-neutral-100 ring-4 ring-orange-50"
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    style={{ touchAction: 'none' }}
                >
                    {source && (
                        <img
                            ref={imageRef}
                            src={source}
                            alt="Pratinjau crop foto profil"
                            draggable={false}
                            onLoad={handleImageLoad}
                            onError={() =>
                                setError(
                                    'Foto tidak dapat dibaca. Coba pilih file gambar lain.',
                                )
                            }
                            className="pointer-events-none absolute left-1/2 top-1/2 max-w-none select-none"
                            style={{
                                width: imageWidth,
                                height: imageHeight,
                                maxWidth: 'none',
                                transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                            }}
                        />
                    )}
                    {!source && error && (
                        <p className="flex h-full items-center justify-center px-6 text-center text-xs text-red-600">
                            Foto tidak dapat ditampilkan.
                        </p>
                    )}
                </div>

                {dimensions && (
                    <label className="mt-5 block">
                        <span className="flex items-center justify-between text-xs font-medium text-neutral-600">
                            <span>Perbesar foto</span>
                            <span>{Math.round(zoom * 100)}%</span>
                        </span>
                        <input
                            type="range"
                            min="1"
                            max="3"
                            step="0.01"
                            value={zoom}
                            onChange={(event) =>
                                setZoom(Number(event.target.value))
                            }
                            aria-label="Perbesar foto profil"
                            className="mt-2 w-full accent-orange-600"
                        />
                    </label>
                )}

                {error && (
                    <p
                        role="alert"
                        className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
                    >
                        {error}
                    </p>
                )}

                <footer className="mt-5 flex justify-end gap-2">
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={cropping}
                        className="rounded-xl border border-neutral-200 px-4 py-2.5 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-50"
                    >
                        Batal
                    </button>
                    <button
                        type="button"
                        onClick={() => void applyCrop()}
                        disabled={!dimensions || Boolean(error) || cropping}
                        className="rounded-xl bg-primary-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {cropping ? 'Memotong...' : 'Gunakan foto'}
                    </button>
                </footer>
            </section>
        </div>
    );
}
