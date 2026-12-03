import type { ReactNode } from 'react';
import Icon from '../Icon';

type Props = {
    open: boolean;
    title: string;
    subtitle?: string;
    fields: { label: string; value: string }[];
    onClose: () => void;
    children?: ReactNode;
};

export default function CrudDetailDialog({
    open,
    title,
    subtitle,
    fields,
    onClose,
    children,
}: Props) {
    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-[130] flex items-center justify-center bg-neutral-950/55 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="crud-detail-title"
                className="max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl"
            >
                <header className="flex items-start justify-between gap-4 border-b border-neutral-100 p-5 sm:px-6">
                    <div className="min-w-0">
                        <h2
                            id="crud-detail-title"
                            className="text-lg font-bold text-neutral-900"
                        >
                            {title}
                        </h2>
                        {subtitle && (
                            <p className="mt-1 text-xs text-neutral-500">
                                {subtitle}
                            </p>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup detail"
                        className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-neutral-200 text-neutral-500 transition hover:bg-neutral-50"
                    >
                        <Icon name="close" size={17} />
                    </button>
                </header>
                <div className="max-h-[calc(90vh-76px)] space-y-5 overflow-y-auto p-5 sm:p-6">
                    {fields.length > 0 && (
                        <dl className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                            {fields.map(({ label, value }) => (
                                <div key={label} className="min-w-0">
                                    <dt className="text-xs text-neutral-500">
                                        {label}
                                    </dt>
                                    <dd className="mt-1 whitespace-pre-wrap break-words text-sm font-medium text-neutral-900">
                                        {value || '-'}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    )}
                    {children}
                </div>
            </section>
        </div>
    );
}
