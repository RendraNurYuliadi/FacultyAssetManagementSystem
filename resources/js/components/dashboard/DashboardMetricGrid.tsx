import DashboardMetricCard from './DashboardMetricCard';
import type { IconName } from '../Icon';

type Metric = {
    label: string;
    value: number | string;
    icon: IconName;
    description?: string;
    trend?: string;
};

export default function DashboardMetricGrid({
    metrics,
}: {
    metrics: Metric[];
}) {
    if (!metrics.length) return null;

    const layoutClass =
        metrics.length === 1
            ? 'max-w-md grid-cols-1'
            : `sm:grid-cols-2 ${
                  metrics.length === 2
                      ? 'xl:grid-cols-2'
                      : metrics.length === 3
                        ? 'xl:grid-cols-3'
                        : 'xl:grid-cols-4'
              }`;

    return (
        <section
            aria-label="Statistik menu"
            className={`grid grid-cols-1 gap-4 ${layoutClass}`}
        >
            {metrics.map((metric, index) => (
                <DashboardMetricCard
                    key={`${metric.label}-${index}`}
                    {...metric}
                    index={index}
                />
            ))}
        </section>
    );
}
