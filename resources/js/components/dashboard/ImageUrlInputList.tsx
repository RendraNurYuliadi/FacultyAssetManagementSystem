'use client';

import type { ChangeEvent } from 'react';

type ImageUrlInputListProps = {
    value: string[];
    max: number;
    onChange: (value: string[]) => void;
};

export default function ImageUrlInputList({
    value,
    max,
    onChange,
}: ImageUrlInputListProps) {
    const fields = value.length > 0 ? value : [''];

    function update(index: number, event: ChangeEvent<HTMLInputElement>) {
        const next = [...value];
        next[index] = event.target.value;
        onChange(next);
    }

    function add() {
        if (fields.length < max) onChange([...fields, '']);
    }

    function remove(index: number) {
        onChange(value.filter((_, fieldIndex) => fieldIndex !== index));
    }

    return (
        <div className="space-y-2">
            <p className="text-sm font-medium text-neutral-700">URL gambar (opsional)</p>
            {fields.map((url, index) => (
                <div key={index} className="flex items-center gap-2">
                    <input
                        type="url"
                        value={url}
                        onChange={(event) => update(index, event)}
                        placeholder="https://..."
                        autoComplete="url"
                        className="min-w-0 flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-500"
                    />
                    {value.length > 0 && (
                        <button
                            type="button"
                            onClick={() => remove(index)}
                            className="shrink-0 rounded-lg border border-neutral-200 px-3 py-2 text-xs font-medium text-neutral-600 hover:bg-neutral-50"
                        >
                            Hapus
                        </button>
                    )}
                </div>
            ))}
            {fields.length < max && (
                <button
                    type="button"
                    onClick={add}
                    className="rounded-lg border border-neutral-200 px-3 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                >
                    Tambah URL
                </button>
            )}
            <p className="text-xs text-neutral-500">
                Gunakan URL HTTPS. Foto yang diunggah tetap diprioritaskan.
                Maksimal {max} URL.
            </p>
        </div>
    );
}
