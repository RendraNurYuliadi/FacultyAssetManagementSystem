import { useState, type ReactNode } from 'react';
import { usePage } from '@/lib/next-compat';
import Icon from '../Icon';

export default function DashboardMetricVisibility({
    children,
    actions,
    alignActionsOnMobile = false,
    mobileToolbarRows = false,
    mobileSecondaryActions,
}: {
    children: ReactNode;
    actions?: ReactNode;
    alignActionsOnMobile?: boolean;
    mobileToolbarRows?: boolean;
    mobileSecondaryActions?: ReactNode;
}) {
    const { url } = usePage();
    const pathname = url.split('?')[0].replace(/\/$/, '') || '/dashboard';
    const [visible, setVisible] = useState(pathname === '/dashboard');
    const toolbarRowsEnabled =
        mobileToolbarRows && mobileSecondaryActions !== undefined;

    const visibilityButton = (
        <button
            type="button"
            aria-label={visible ? 'Sembunyikan hitungan' : 'Tampilkan hitungan'}
            aria-expanded={visible}
            title={visible ? 'Sembunyikan hitungan' : 'Tampilkan hitungan'}
            onClick={() => setVisible((current) => !current)}
            className={`dashboard-metric-visibility-button inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:border-neutral-300 hover:bg-neutral-50 ${
                alignActionsOnMobile ? '' : 'self-start sm:self-center'
            }`}
        >
            <Icon name={visible ? 'eye-off' : 'eye'} size={15} />
            <span className="dashboard-metric-visibility-label">
                {visible ? 'Sembunyikan hitungan' : 'Tampilkan hitungan'}
            </span>
        </button>
    );

    return (
        <div className="space-y-3">
            <div
                className={`flex ${
                    alignActionsOnMobile
                        ? 'flex-row items-center justify-start gap-2 md:justify-between'
                        : 'flex-col gap-2 sm:flex-row sm:items-center sm:justify-between'
                } ${toolbarRowsEnabled ? 'dashboard-mobile-toolbar-layout' : ''}`}
            >
                {toolbarRowsEnabled ? (
                    <>
                        <div className="dashboard-mobile-toolbar-primary">
                            {visibilityButton}
                            {actions && (
                                <div className="dashboard-mobile-toolbar-actions flex flex-wrap items-center justify-start gap-2 md:justify-end">
                                    {actions}
                                </div>
                            )}
                        </div>
                        <div className="dashboard-mobile-toolbar-secondary">
                            {mobileSecondaryActions}
                        </div>
                    </>
                ) : (
                    <>
                        {visibilityButton}
                        {actions && (
                            <div
                                className={`flex flex-wrap items-center justify-start gap-2 ${
                                    alignActionsOnMobile
                                        ? 'md:justify-end'
                                        : 'sm:justify-end'
                                }`}
                            >
                                {actions}
                            </div>
                        )}
                    </>
                )}
            </div>
            {visible && children}
        </div>
    );
}
