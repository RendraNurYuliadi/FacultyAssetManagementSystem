
import { useEffect, useState } from 'react';
import { Link, usePage } from '@/lib/next-compat';
import Icon from '../Icon';
import type { DashboardMenuItem } from '../../types/dashboard';

type SidebarMenuProps = {
    item: DashboardMenuItem;
    badgeCounts?: Record<string, number>;
    collapsed?: boolean;
    onNavigate?: () => void;
};

export default function SidebarMenu({
    item,
    badgeCounts = {},
    collapsed = false,
    onNavigate,
}: SidebarMenuProps) {
    const { url } = usePage();
    const currentPath = url.split('?')[0];

    const hasChildren = Boolean(item.children?.length);

    const isActive = (href: string) =>
        currentPath === href ||
        (href !== '/dashboard' && currentPath.startsWith(`${href}/`));

    const isChildActive = item.children?.some((child) =>
        isActive(child.href),
    );
    const badgeCount = item.children?.length
        ? item.children.reduce(
              (total, child) => total + (badgeCounts[child.href] ?? 0),
              0,
          )
        : (badgeCounts[item.href] ?? 0);
    const badgeLabel = badgeCount > 99 ? '99+' : badgeCount.toLocaleString('id-ID');

    const [isOpen, setIsOpen] = useState(Boolean(isChildActive));

    useEffect(() => {
        if (isChildActive) {
            setIsOpen(true);
        }
    }, [isChildActive]);

    const active =
        currentPath === item.href ||
        (hasChildren &&
            item.href !== '/dashboard' &&
            currentPath.startsWith(`${item.href}/`));

    if (!hasChildren) {
        return (
            <Link
                href={item.href}
                onClick={onNavigate}
                title={collapsed ? item.title : undefined}
                className={`dashboard-sidebar-menu-item group flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    active
                        ? 'bg-primary-500 font-semibold text-white shadow-sm'
                        : 'text-neutral-300 hover:bg-white/10 hover:text-white'
                } ${collapsed ? 'justify-center px-2' : ''} ${
                    badgeCount > 0 && collapsed ? 'relative' : ''
                }`}
            >
                <Icon
                    name={item.icon}
                    className="h-[18px] w-[18px] shrink-0"
                />

                {!collapsed && (
                    <span className="dashboard-sidebar-menu-label min-w-0 flex-1 truncate">
                        {item.title}
                    </span>
                )}
                {badgeCount > 0 && (
                    <span
                        aria-label={`${badgeCount} pengingat`}
                        className={`flex min-w-5 items-center justify-center bg-primary-500 px-1.5 py-0.5 text-[9px] font-bold leading-none text-white ${
                            active
                                ? 'rounded-md border border-white/90'
                                : 'rounded-full'
                        } ${
                            collapsed
                                ? 'absolute -top-1 -right-1 ring-2 ring-charcoal-900'
                                : 'ml-auto'
                        }`}
                    >
                        {badgeLabel}
                    </span>
                )}
            </Link>
        );
    }

    return (
        <div className="space-y-1">
            <button
                type="button"
                title={collapsed ? item.title : undefined}
                onClick={() => {
                    if (collapsed) {
                        setIsOpen(!isOpen);
                    } else {
                        setIsOpen(!isOpen);
                    }
                }}
                className={`dashboard-sidebar-menu-item relative flex min-h-10 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                    isChildActive
                        ? 'bg-white/10 text-white'
                        : 'text-neutral-300 hover:bg-white/10 hover:text-white'
                } ${collapsed ? 'justify-center px-2' : ''}`}
            >
                <Icon
                    name={item.icon}
                    className="h-[18px] w-[18px] shrink-0"
                />

                {!collapsed && (
                    <>
                        <span className="dashboard-sidebar-menu-label min-w-0 flex-1 truncate">
                            {item.title}
                        </span>

                        <Icon
                            name="chevron-right"
                            className={`h-4 w-4 shrink-0 transition-transform ${
                                isOpen ? 'rotate-90' : ''
                            }`}
                        />

                        {badgeCount > 0 && (
                            <span
                                aria-label={`${badgeCount} pengingat`}
                                className="ml-auto flex min-w-5 items-center justify-center rounded-full bg-primary-500 px-1.5 py-0.5 text-[9px] font-bold leading-none text-white"
                            >
                                {badgeLabel}
                            </span>
                        )}
                    </>
                )}
                {badgeCount > 0 && collapsed && (
                    <span
                        aria-label={`${badgeCount} pengingat`}
                        className="absolute -top-1 -right-1 flex min-w-5 items-center justify-center rounded-full bg-primary-500 px-1.5 py-0.5 text-[9px] font-bold leading-none text-white ring-2 ring-charcoal-900"
                    >
                        {badgeLabel}
                    </span>
                )}
            </button>

            {!collapsed && isOpen && (
                <div className="dashboard-sidebar-submenu dashboard-submenu-enter ml-[21px] space-y-1 border-l border-white/15 pl-3">
                    {item.children?.map((child) => {
                        const childActive = currentPath === child.href;

                        return (
                            <Link
                                key={child.href}
                                href={child.href}
                                onClick={onNavigate}
                                className={`dashboard-sidebar-submenu-item group flex min-h-9 items-center gap-2 rounded-lg px-3 py-2 text-[13px] transition-colors ${
                                    childActive
                                        ? 'bg-primary-500 font-semibold text-white shadow-sm'
                                        : 'text-neutral-400 hover:bg-white/10 hover:text-white'
                                }`}
                            >
                                <Icon
                                    name={child.icon}
                                    className={`h-4 w-4 shrink-0 ${
                                        childActive
                                            ? 'text-white'
                                            : 'text-neutral-500 group-hover:text-neutral-200'
                                    }`}
                                />
                                <span className="dashboard-sidebar-submenu-label min-w-0 flex-1 truncate">
                                    {child.title}
                                </span>
                                {badgeCounts[child.href] > 0 && (
                                    <span
                                        aria-label={`${badgeCounts[child.href]} pengingat`}
                                        className="flex min-w-5 items-center justify-center rounded-full bg-primary-500 px-1.5 py-0.5 text-[9px] font-bold leading-none text-white"
                                    >
                                        {badgeCounts[child.href] > 99
                                            ? '99+'
                                            : badgeCounts[
                                                  child.href
                                              ].toLocaleString('id-ID')}
                                    </span>
                                )}
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
