import DashboardMetricCard from './DashboardMetricCard';
import DashboardMetricVisibility from './DashboardMetricVisibility';
import type { IconName } from '../Icon';
import type { ReactNode } from 'react';

type Metric = {
    label: string;
    value: number | string;
    icon: IconName;
    description?: string;
    trend?: string;
};

export default function DashboardMetricGrid({
    metrics,
    actions,
    alignActionsOnMobile = false,
    mobileToolbarRows = false,
    mobileSecondaryActions,
}: {
    metrics: Metric[];
    actions?: ReactNode;
    alignActionsOnMobile?: boolean;
    mobileToolbarRows?: boolean;
    mobileSecondaryActions?: ReactNode;
}) {
    if (!metrics.length) return null;

    const layoutClass =
        metrics.length === 1
            ? 'max-w-md grid-cols-1'
            : `grid-cols-2 sm:grid-cols-2 ${
                  metrics.length === 2
                      ? 'xl:grid-cols-2'
                      : metrics.length === 3
                        ? 'xl:grid-cols-3'
                        : 'xl:grid-cols-4'
              }`;

    return (
        <DashboardMetricVisibility
            actions={actions}
            alignActionsOnMobile={alignActionsOnMobile}
            mobileToolbarRows={mobileToolbarRows}
            mobileSecondaryActions={mobileSecondaryActions}
        >
            <section
                aria-label="Statistik menu"
                className={`grid gap-3 sm:gap-4 ${layoutClass}`}
            >
                {metrics.map((metric, index) => (
                    <DashboardMetricCard
                        key={`${metric.label}-${index}`}
                        {...metric}
                        index={index}
                    />
                ))}
            </section>
        </DashboardMetricVisibility>
    );
}
