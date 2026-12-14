import type { ReactNode } from 'react';
import Icon from '../Icon';

type Props = {
    open: boolean;
    title: string;
    subtitle?: string;
    fields: { label: string; value: string }[];
    onClose: () => void;
    featured?: ReactNode;
    featuredPosition?: 'top' | 'left';
    stickyFooter?: boolean;
    children?: ReactNode;
};

export default function CrudDetailDialog({
    open,
    title,
    subtitle,
    fields,
    onClose,
    featured,
    featuredPosition = 'top',
    stickyFooter = false,
    children,
}: Props) {
    if (!open) return null;

    const fieldList =
        fields.length > 0 ? (
            <dl className="grid gap-3 sm:grid-cols-2">
                {fields.map(({ label, value }) => (
                    <div
                        key={label}
                        className="min-w-0 rounded-xl border border-neutral-200 bg-neutral-50 p-3"
                    >
                        <dt className="text-xs text-neutral-500">{label}</dt>
                        <dd className="mt-1 whitespace-pre-wrap break-words text-sm font-medium text-neutral-900">
                            {value || '-'}
                        </dd>
                    </div>
                ))}
            </dl>
        ) : null;
    const sideBySide = featured && featuredPosition === 'left';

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
                className={`mobile-standard-detail-dialog max-h-[90vh] w-full ${
                    sideBySide ? 'max-w-5xl' : 'max-w-2xl'
                } ${
                    stickyFooter ? 'flex flex-col' : ''
                } overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl`}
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
                <div
                    className={`space-y-5 p-5 sm:p-6 ${
                        stickyFooter
                            ? 'min-h-0 flex-1 overflow-y-auto'
                            : 'max-h-[calc(90vh-76px)] overflow-y-auto'
                    }`}
                >
                    {sideBySide ? (
                        <div className="grid items-start gap-5 lg:grid-cols-[18.5rem_minmax(0,1fr)]">
                            <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
                                {featured}
                            </div>
                            {fieldList}
                        </div>
                    ) : (
                        <>
                            {featured && (
                                <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
                                    {featured}
                                </div>
                            )}
                            {fieldList}
                        </>
                    )}
                    {!stickyFooter && children}
                </div>
                {stickyFooter && children && (
                    <div className="shrink-0 px-5 pb-6 sm:px-6 sm:pb-6">
                        {children}
                    </div>
                )}
            </section>
        </div>
    );
}
