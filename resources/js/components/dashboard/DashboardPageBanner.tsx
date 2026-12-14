import DashboardImageBanner from './DashboardImageBanner';
import Icon from '../Icon';
import type { IconName } from '../Icon';
import { usePage } from '@/lib/next-compat';
import { dashboardMenuIconForPath } from '../config/dashboard-menu';

type Props = {
    eyebrow?: string;
    eyebrowAsLabel?: boolean;
    title: string;
    description: string;
    icon?: IconName;
};

export default function DashboardPageBanner({
    eyebrow,
    eyebrowAsLabel = false,
    title,
    description,
    icon,
}: Props) {
    const { url } = usePage();
    const sidebarIcon = dashboardMenuIconForPath(url) ?? icon;

    return (
        <DashboardImageBanner icon={sidebarIcon} className="rounded-2xl">
            <div className="relative z-10 p-3 sm:p-8">
                <div className="max-w-3xl">
                    <div className="mb-3 inline-flex max-w-[calc(100%-3rem)] items-center gap-2 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 backdrop-blur-sm md:max-w-none">
                        <span className="size-1.5 rounded-full bg-primary-400" />
                        <span className="min-w-0 text-[7px] font-semibold uppercase tracking-[0.2em] text-white/80 md:text-[9px]">
                            Faculty Asset Management System
                        </span>
                    </div>
                    {eyebrow &&
                        (icon && !eyebrowAsLabel ? (
                            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/75">
                                <Icon
                                    name={icon}
                                    size={14}
                                    className="text-primary-300"
                                />
                                {eyebrow}
                            </span>
                        ) : (
                            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-300">
                                {eyebrow}
                            </p>
                        ))}
                    <h1
                            className={`banner-title-typewriter ${icon && eyebrow ? 'mt-4' : 'mt-3'} text-2xl font-bold tracking-tight sm:text-3xl`}
                        style={{
                            animationDuration: `${title.length * 35}ms`,
                            animationTimingFunction: `steps(${title.length}, end)`,
                        }}
                    >
                        {title}
                    </h1>
                    <p
                        className={`${icon ? 'mt-3' : 'mt-2'} max-w-2xl text-sm leading-6 text-white/70`}
                    >
                        {description}
                    </p>
                </div>
            </div>
        </DashboardImageBanner>
    );
}
