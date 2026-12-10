import DashboardImageBanner from './DashboardImageBanner';
import Icon from '../Icon';
import type { IconName } from '../Icon';
import { usePage } from '@/lib/next-compat';
import { dashboardMenuIconForPath } from '../config/dashboard-menu';

type Props = {
    eyebrow: string;
    title: string;
    description: string;
    icon?: IconName;
};

export default function DashboardPageBanner({
    eyebrow,
    title,
    description,
    icon,
}: Props) {
    const { url } = usePage();
    const sidebarIcon = dashboardMenuIconForPath(url) ?? icon;

    return (
        <DashboardImageBanner icon={sidebarIcon} className="rounded-2xl">
            <div className="relative z-10 p-6 sm:p-8">
                <div className="max-w-3xl">
                    {icon ? (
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
                    )}
                    <h1
                        className={`banner-title-typewriter ${icon ? 'mt-4' : 'mt-3'} text-2xl font-bold tracking-tight sm:text-3xl`}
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
