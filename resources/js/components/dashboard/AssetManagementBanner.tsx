import Icon from '../Icon';
import type { IconName } from '../Icon';

type Props = {
    title: string;
    description: string;
    contextLabel: string;
    icon: IconName;
    statusLabel: string;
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
}: Props) {
    return (
        <section className="relative isolate min-h-[230px] overflow-hidden rounded-2xl bg-charcoal-900 text-white">
            <div
                className="absolute inset-0 -z-20 bg-cover bg-center opacity-35"
                style={{
                    backgroundImage:
                        "url('https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1600&q=85')",
                }}
            />
            <div className="absolute inset-0 -z-10 bg-gradient-to-r from-charcoal-900 via-charcoal-900/90 to-charcoal-900/30" />

            <div className="absolute -top-20 -right-12 size-64 rounded-full border border-white/10" />
            <div className="absolute -top-10 -right-2 size-44 rounded-full border border-white/10" />
            <div className="absolute right-[20%] bottom-[-90px] size-52 rounded-full bg-primary-500/15 blur-2xl" />

            <div className="relative flex min-h-[230px] flex-col justify-between gap-8 p-6 sm:p-8">
                <div className="max-w-xl">
                    <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 backdrop-blur-sm">
                        <span className="size-1.5 rounded-full bg-primary-400" />
                        <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/80">
                            Faculty Asset Management System
                        </span>
                    </div>

                    <p className="text-sm font-medium text-white/60">
                        Manajemen Aset
                    </p>
                    <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
                        {title}
                    </h2>
                    <p className="mt-3 max-w-lg text-xs leading-6 text-white/65 sm:text-sm">
                        {description}
                    </p>

                    <div className="mt-6 flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-2 rounded-lg bg-primary-500 px-4 py-2.5 text-[10px] font-semibold text-white shadow-lg">
                            <Icon name={icon} size={14} />
                            {contextLabel}
                        </span>
                        <span className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-4 py-2.5 text-[10px] font-medium text-white/90 backdrop-blur-sm">
                            <span className="size-1.5 rounded-full bg-primary-400" />
                            {statusLabel}
                        </span>
                    </div>
                </div>

            </div>
        </section>
    );
}
