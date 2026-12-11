import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { usePage } from '@/lib/next-compat';
import Sidebar from '../dashboard/Sidebar';
import Header from '../dashboard/Header';
import MutationToasts from '../dashboard/MutationToasts';
import DashboardWelcomePopup from '../dashboard/DashboardWelcomePopup';

type DashboardLayoutProps = {
    children: ReactNode;
};

const DashboardLayoutContext = createContext(false);

export default function DashboardLayout({ children }: DashboardLayoutProps) {
    const isInsideDashboardLayout = useContext(DashboardLayoutContext);

    if (isInsideDashboardLayout) return children;

    return (
        <DashboardLayoutContext.Provider value={true}>
            <DashboardShell>{children}</DashboardShell>
        </DashboardLayoutContext.Provider>
    );
}

function DashboardShell({ children }: DashboardLayoutProps) {
    const [collapsed, setCollapsed] = useState(false);
    const [sidebarPreferenceLoaded, setSidebarPreferenceLoaded] =
        useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const { url } = usePage();

    useEffect(() => {
        setCollapsed(
            window.localStorage.getItem('fams-dashboard-sidebar-collapsed') ===
                'true',
        );
        setSidebarPreferenceLoaded(true);
    }, []);

    useEffect(() => {
        if (!sidebarPreferenceLoaded) return;
        window.localStorage.setItem(
            'fams-dashboard-sidebar-collapsed',
            String(collapsed),
        );
    }, [collapsed, sidebarPreferenceLoaded]);

    return (
        <div className="dashboard-theme min-h-screen bg-surface-warm text-text-primary">
            <MutationToasts />
            <DashboardWelcomePopup />
            <div className="flex min-h-screen items-start">
                <Sidebar
                    collapsed={collapsed}
                    onToggle={() => setCollapsed((current) => !current)}
                    mobileOpen={mobileOpen}
                    onCloseMobile={() => setMobileOpen(false)}
                />

                <div className="w-full min-w-0 flex-1">
                    <Header onOpenSidebar={() => setMobileOpen(true)} />

                    <main className="min-h-[calc(100vh-72px)] w-full min-w-0 px-3 pt-3 pb-4 sm:px-6 sm:pt-4 sm:pb-5 md:pt-5 lg:px-8">
                        <div key={url} className="dashboard-page-enter w-full min-w-0">
                            {children}
                        </div>
                    </main>

                    <footer className="border-t border-primary-200/80 px-4 py-5 text-center text-xs text-gray-500 sm:px-6 lg:px-8">
                        © {new Date().getFullYear()} FAMS — Faculty Asset
                        Management System.
                    </footer>
                </div>
            </div>
        </div>
    );
}
