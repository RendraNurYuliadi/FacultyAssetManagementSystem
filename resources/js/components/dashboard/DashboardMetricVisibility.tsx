import { useState, type ReactNode } from 'react';
import { usePage } from '@/lib/next-compat';
import Icon from '../Icon';

export default function DashboardMetricVisibility({
    children,
    actions,
}: {
    children: ReactNode;
    actions?: ReactNode;
}) {
    const { url } = usePage();
    const pathname = url.split('?')[0].replace(/\/$/, '') || '/dashboard';
    const [visible, setVisible] = useState(pathname === '/dashboard');

    return (
        <div className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <button
                    type="button"
                    aria-expanded={visible}
                    onClick={() => setVisible((current) => !current)}
                    className="mobile-standard-action-button inline-flex items-center gap-2 self-start rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:border-neutral-300 hover:bg-neutral-50 sm:self-center"
                >
                    <Icon name={visible ? 'eye-off' : 'eye'} size={15} />
                    {visible ? 'Sembunyikan hitungan' : 'Tampilkan hitungan'}
                </button>
                {actions && (
                    <div className="flex flex-wrap items-center justify-start gap-2 sm:justify-end">
                        {actions}
                    </div>
                )}
            </div>
            {visible && children}
        </div>
    );
}
