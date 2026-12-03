import { useEffect, useState } from 'react';
import Icon from '../Icon';

type Props = {
    open: boolean;
    title: string;
    description: string;
    onCancel: () => void;
    onConfirm: () => void;
    loading?: boolean;
};

export default function ConfirmDeleteDialog({
    open,
    title,
    description,
    onCancel,
    onConfirm,
    loading = false,
}: Props) {
    const [confirmation, setConfirmation] = useState('');

    useEffect(() => {
        if (open) setConfirmation('');
    }, [open]);

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-[140] flex items-center justify-center bg-neutral-950/55 p-4 backdrop-blur-sm">
            <section
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="confirm-delete-title"
                className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-2xl"
            >
                <span className="flex size-11 items-center justify-center rounded-xl bg-red-50 text-red-700">
                    <Icon name="trash-2" size={20} />
                </span>
                <h2
                    id="confirm-delete-title"
                    className="mt-4 text-lg font-bold text-neutral-900"
                >
                    {title}
                </h2>
                <p className="mt-2 text-sm leading-6 text-neutral-600">
                    {description}
                </p>
                <label
                    htmlFor="confirm-delete-phrase"
                    className="mt-5 block text-xs font-semibold text-neutral-700"
                >
                    Ketik <span className="font-bold text-red-700">HAPUS</span>{' '}
                    untuk mengonfirmasi
                </label>
                <input
                    id="confirm-delete-phrase"
                    value={confirmation}
                    onChange={(event) => setConfirmation(event.target.value)}
                    autoComplete="off"
                    className="mt-2 w-full rounded-xl border border-neutral-300 px-3 py-2.5 text-sm outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100"
                />
                <div className="mt-6 flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={loading}
                        className="rounded-xl border border-neutral-200 px-4 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
                    >
                        Batal
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={confirmation !== 'HAPUS' || loading}
                        className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {loading ? 'Menghapus...' : 'Ya, hapus'}
                    </button>
                </div>
            </section>
        </div>
    );
}
