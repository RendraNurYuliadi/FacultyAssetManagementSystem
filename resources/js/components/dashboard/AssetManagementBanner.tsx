import type { ReactNode } from 'react';
import Icon from '../Icon';
import type { IconName } from '../Icon';

type Props = {
    title: string;
    description: string;
    contextLabel: string;
    icon: IconName;
    statusLabel: string;
    actions?: ReactNode;
    metrics?: {
        label: string;
        value: number | string;
    }[];
};

export default function AssetManagementBanner({
    title,
    description,
    contextLabel,
    icon,
    statusLabel,
    actions,
}: Props) {
    return (
        <section className="relative isolate min-h-[190px] overflow-hidden rounded-xl bg-charcoal-900 text-white">
            <div
                className="absolute inset-0 -z-20 bg-cover bg-center"
                style={{
                    backgroundImage:
                        "url('https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1600&q=85')",
                }}
            />
            <div className="absolute inset-0 -z-10 bg-gradient-to-r from-charcoal-900/95 via-charcoal-900/80 to-charcoal-900/30" />

            <div className="relative flex min-h-[190px] flex-col justify-center p-5 sm:p-6">
                <div className="max-w-xl">
                    <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 backdrop-blur-sm">
                        <span className="size-1.5 rounded-full bg-primary-400" />
                        <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/80">
                            Faculty Asset Management System
                        </span>
                    </div>

                    <p className="text-sm font-medium text-white/60">
                        Manajemen Aset
                    </p>
                    <h2
                        aria-label={title}
                        aria-live="off"
                        className="banner-title-typewriter mt-1 text-xl font-bold tracking-tight sm:text-2xl"
                        style={{
                            animationDuration: `${title.length * 35}ms`,
                            animationTimingFunction: `steps(${title.length}, end)`,
                        }}
                    >
                        {title}
                    </h2>
                    <p className="mt-2 max-w-lg text-[10px] leading-5 text-white/70 sm:text-xs">
                        {description}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-2 rounded-lg bg-primary-500 px-3 py-2 text-[9px] font-semibold text-white shadow-lg">
                            <Icon name={icon} size={14} />
                            {contextLabel}
                        </span>
                        <span className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-[9px] font-medium text-white/90 backdrop-blur-sm">
                            <span className="size-1.5 rounded-full bg-primary-400" />
                            {statusLabel}
                        </span>
                        {actions}
                    </div>
                </div>
            </div>
        </section>
    );
}
