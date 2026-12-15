import { useEffect, useState } from 'react';
import { Link, usePage } from '@/lib/next-compat';
import Icon from '../Icon';
import SidebarMenu from './SidebarMenu';
import { dashboardMenu, settingsMenu } from '../config/dashboard-menu';
import { filterDashboardMenu } from '../../lib/dashboard-access';
import LogoutAction from './LogoutAction';
import {
    managementErrorMessage,
    managementRequest,
} from '@/lib/management-client';

type SidebarProps = {
    collapsed: boolean;
    onToggle: () => void;
    mobileOpen: boolean;
    onCloseMobile: () => void;
};

export default function Sidebar({
    collapsed,
    onToggle,
    mobileOpen,
    onCloseMobile,
}: SidebarProps) {
    const page = usePage<{
        auth: {
            user: {
                name: string;
                role: string;
                avatar?: string;
            } | null;
        };
    }>();
    const { auth } = page.props;
    const role = auth.user?.role;
    const isCollapsed = collapsed && !mobileOpen;
    const [badgeCounts, setBadgeCounts] = useState<Record<string, number>>({});
    const [badgeError, setBadgeError] = useState('');

    useEffect(() => {
        let active = true;
        const loadCounts = async () => {
            try {
                const result = await managementRequest<{
                    counts: Record<string, number>;
                }>('/api/dashboard/menu-counts');
                if (
                    !result.counts ||
                    typeof result.counts !== 'object' ||
                    Array.isArray(result.counts) ||
                    Object.values(result.counts).some(
                        (count) =>
                            !Number.isSafeInteger(count) || count < 0,
                    )
                ) {
                    throw new Error('Data pengingat menu tidak valid.');
                }
                if (active) {
                    setBadgeCounts(result.counts);
                    setBadgeError('');
                }
            } catch (error: unknown) {
                if (active) {
                    setBadgeError(managementErrorMessage(error));
                }
            }
        };

        const onDataChanged = () => {
            void loadCounts();
        };
        const onVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                void loadCounts();
            }
        };

        void loadCounts();
        const refreshTimer = window.setInterval(() => {
            if (document.visibilityState === 'visible') {
                void loadCounts();
            }
        }, 60_000);
        window.addEventListener('fams:data-changed', onDataChanged);
        document.addEventListener('visibilitychange', onVisibilityChange);

        return () => {
            active = false;
            window.clearInterval(refreshTimer);
            window.removeEventListener('fams:data-changed', onDataChanged);
            document.removeEventListener(
                'visibilitychange',
                onVisibilityChange,
            );
        };
    }, [role]);
    const visibleDashboardMenu = filterDashboardMenu(
        dashboardMenu,
        role ?? '',
    );
    const visibleSettingsMenu = filterDashboardMenu(settingsMenu, role ?? '');
    const mainMenu = visibleDashboardMenu.filter(
        (item) => item.section === 'main',
    );
    const operationsMenu = visibleDashboardMenu.filter(
        (item) => item.section === 'operations',
    );
    const systemMenu = [
        ...visibleDashboardMenu.filter(
            (item) => item.section === 'settings',
        ),
        ...visibleSettingsMenu,
    ];
    const sections = [
        {
            label: 'MENU UTAMA',
            collapsedLabel: 'UTAMA',
            items: mainMenu,
        },
        {
            label: 'OPERASIONAL',
            collapsedLabel: 'OPERASI',
            items: operationsMenu,
        },
        {
            label: 'PENGATURAN & SISTEM',
            collapsedLabel: 'SISTEM',
            items: systemMenu,
        },
    ].filter((section) => section.items.length > 0);
    return (
        <>
            {/* Mobile overlay */}
            {mobileOpen && (
                <button
                    type="button"
                    aria-label="Tutup sidebar"
                    onClick={onCloseMobile}
                    className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] lg:hidden"
                />
            )}

            <aside
                className={`dashboard-mobile-sidebar fixed inset-y-3 left-3 z-50 flex h-[calc(100dvh-1.5rem)] w-[min(86vw,270px)] flex-col rounded-card border border-charcoal-700 bg-charcoal-900 text-white shadow-[0_20px_60px_rgba(36,36,36,0.22)] transition-[width,transform] duration-300 ease-in-out lg:sticky lg:inset-y-auto lg:top-4 lg:left-auto lg:z-50 lg:my-4 lg:mr-0 lg:ml-4 lg:h-[calc(100dvh-2rem)] lg:translate-x-0 ${isCollapsed ? 'lg:w-[82px]' : 'lg:w-[270px]'} ${mobileOpen ? 'translate-x-0' : '-translate-x-[calc(100%_+_0.75rem)] lg:translate-x-0'} `}
            >
                {/* Logo: fixed at top */}
                <div
                    className={`dashboard-sidebar-header flex h-[76px] shrink-0 items-center rounded-t-card border-b border-white/10 ${
                        isCollapsed
                            ? 'justify-center px-3'
                            : 'justify-between px-5'
                    }`}
                >
                    <Link
                        href="/dashboard"
                        onClick={onCloseMobile}
                        className="flex min-w-0 items-center gap-3"
                    >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-primary-500 text-xl font-bold text-white">
                            F
                        </div>

                        {!isCollapsed && (
                            <div className="min-w-0">
                                <p className="text-lg leading-tight font-bold tracking-tight text-white">
                                    FAMS
                                    <span className="text-primary-400">.</span>
                                </p>
                                <p className="mt-1 truncate text-[9px] font-semibold tracking-[0.13em] text-white/55">
                                    FACULTY ASSET MANAGEMENT SYSTEM
                                </p>
                            </div>
                        )}
                    </Link>

                    {!isCollapsed && (
                        <button
                            type="button"
                            onClick={onToggle}
                            title="Ciutkan sidebar"
                            className="hidden h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-white/10 hover:text-white lg:flex"
                        >
                            <Icon name="close" className="h-4 w-4" />
                        </button>
                    )}

                    {isCollapsed && (
                        <button
                            type="button"
                            onClick={onToggle}
                            title="Perluas sidebar"
                            className="absolute top-6 right-[-13px] hidden h-7 w-7 items-center justify-center rounded-full border border-charcoal-700 bg-charcoal-800 text-white/70 shadow-sm transition hover:text-white lg:flex"
                        >
                            <Icon name="menu" className="h-4 w-4" />
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={onCloseMobile}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 hover:bg-white/10 hover:text-white lg:hidden"
                        aria-label="Tutup sidebar"
                    >
                        <Icon name="close" className="h-5 w-5" />
                    </button>
                </div>

                {/* Scrollable menu area only */}
                <div
                    className="dashboard-sidebar-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-5"
                    style={{
                        scrollbarWidth: 'thin',
                        scrollbarColor: '#e6cbb2 transparent',
                    }}
                >
                    {sections.map((section, sectionIndex) => (
                        <div
                            key={section.label}
                            className={`dashboard-sidebar-section ${
                                sectionIndex > 0
                                    ? 'mt-5 border-t border-white/10 pt-5'
                                    : ''
                            }`}
                        >
                            <p
                                className={`dashboard-sidebar-section-title mb-3 px-3 text-[10px] font-bold tracking-[0.16em] text-neutral-500 ${
                                    isCollapsed ? 'text-center' : ''
                                }`}
                            >
                                {isCollapsed
                                    ? section.collapsedLabel
                                    : section.label}
                            </p>
                            <nav className="sidebar-menu-enter space-y-1">
                                {section.items.map((item) => (
                                    <SidebarMenu
                                        key={`${item.title}:${item.href}`}
                                        item={item}
                                        badgeCounts={badgeCounts}
                                        collapsed={isCollapsed}
                                        onNavigate={onCloseMobile}
                                    />
                                ))}
                            </nav>
                        </div>
                    ))}
                    {badgeError && (
                        <p
                            role="status"
                            title={badgeError}
                            className="mt-3 px-3 text-[10px] leading-4 text-amber-300"
                        >
                            Pengingat menu belum dapat dimuat.
                        </p>
                    )}
                </div>

                <div className="dashboard-sidebar-footer shrink-0 rounded-b-card border-t border-white/10 p-3">
                    <LogoutAction
                        user={{
                            name: auth.user?.name ?? 'Pengguna',
                            role: auth.user?.role ?? '',
                            avatar: auth.user?.avatar,
                        }}
                    >
                        {(requestLogout) => (
                            <button
                                type="button"
                                onClick={() => {
                                    onCloseMobile();
                                    requestLogout();
                                }}
                                title={
                                    isCollapsed
                                        ? 'Keluar dari akun'
                                        : undefined
                                }
                                aria-label="Keluar dari akun"
                                className={`dashboard-sidebar-logout flex h-11 w-full items-center justify-center gap-3 rounded-xl border border-white/10 text-sm font-semibold text-neutral-300 transition hover:border-red-400/40 hover:bg-red-500/10 hover:text-red-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 active:border-red-500/50 active:bg-red-500/15 active:text-red-300 ${
                                    isCollapsed ? 'px-0' : 'px-4'
                                }`}
                            >
                                <Icon
                                    name="arrow-right"
                                    className="h-4 w-4 shrink-0"
                                />
                                {!isCollapsed && <span>Keluar</span>}
                            </button>
                        )}
                    </LogoutAction>
                </div>
            </aside>
        </>
    );
}
