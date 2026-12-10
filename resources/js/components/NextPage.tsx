'use client';

import type { ComponentType } from 'react';
import { LegacyPageContext } from '../lib/next-compat';
import DashboardLayout from './layouts/DashboardLayout';
import Welcome from '../pages/welcome';
import InclusiveDesign from '../pages/inclusive-design';
import ResponsiveDesign from '../pages/responsive-design';
import Splash from '../pages/auth/splash';
import Login from '../pages/auth/login';
import Register from '../pages/auth/register';
import ForgotPassword from '../pages/auth/forgot-password';
import PasswordResetSent from '../pages/auth/password-reset-sent';
import ResetPassword from '../pages/auth/reset-password';
import VerifyEmail from '../pages/auth/verify-email';
import Dashboard from '../pages/dashboard/index';
import DashboardOverview from '../pages/dashboard/overview';
import PublicAssetDetail from '../pages/public/asset-detail';
import Placeholder from '../pages/dashboard/Placeholder';
import Asset from '../pages/dashboard/aset/index';
import AssetItems from '../pages/dashboard/aset/barang';
import AssetCatalog from '../pages/dashboard/aset/katalog';
import AssetRooms from '../pages/dashboard/aset/ruangan';
import AssetLocations from '../pages/dashboard/aset/lokasi';
import ReportDashboard, {
    type ReportTab,
} from '../pages/dashboard/laporan';
import Borrowing from '../pages/dashboard/peminjaman/index';
import BorrowingCalendar from '../pages/dashboard/peminjaman/kalender';
import BorrowingApproval from '../pages/dashboard/peminjaman/persetujuan';
import Returns from '../pages/dashboard/pengembalian/index';
import ReturnInspection from '../pages/dashboard/pengembalian/pemeriksaan';
import RfidManagement from '../pages/dashboard/rfid';
import RfidHistory from '../pages/dashboard/rfid/history';
import Complaints from '../pages/dashboard/pengaduan/index';
import ComplaintHistory from '../pages/dashboard/pengaduan/riwayat';
import Maintenance from '../pages/dashboard/pemeliharaan/index';
import Users from '../pages/dashboard/pengguna/index';
import Organizations from '../pages/dashboard/pengguna/organisasi/index';
import Faculties from '../pages/dashboard/pengguna/fakultas';
import StudyPrograms from '../pages/dashboard/pengguna/prodi';
import Profile from '../pages/dashboard/pengaturan/profil';
import ContactSubmissions from '../pages/dashboard/pengaturan/pesan-kontak';
import LandingArticles from '../pages/dashboard/pengaturan/artikel';
import ArticleLibrary from '../pages/dashboard/artikel';
import LandingFAQs from '../pages/dashboard/pengaturan/faq';
import LandingTestimonials from '../pages/dashboard/pengaturan/testimoni';
import EmailSubscribers from '../pages/dashboard/pengaturan/subscriber';
import TestimonialSubmission from '../pages/dashboard/pengembalian/testimoni';
import Notifications from '../pages/dashboard/notifikasi';
import ActivityLogs from '../pages/dashboard/log-aktivitas';

type SessionUser = {
    id: string;
    name: string;
    email: string;
    role: string;
    avatar?: string;
};

type PageProps = {
    email: string;
    status?: string;
    title?: string;
    code?: string;
};

function reportPage(initialTab: ReportTab): ComponentType<PageProps> {
    return function DashboardReportPage() {
        return <ReportDashboard initialTab={initialTab} />;
    };
}

const pages: Record<string, ComponentType<PageProps>> = {
    '/': Welcome,
    '/inclusive-design': InclusiveDesign,
    '/responsive-design': ResponsiveDesign,
    '/splash-login': Splash,
    '/login': Login,
    '/register': Register,
    '/forgot-password': ForgotPassword,
    '/forgot-password/verify': PasswordResetSent,
    '/reset-password': ResetPassword,
    '/verify-email': VerifyEmail,
    '/dashboard': Dashboard,
    '/dashboard/overview': DashboardOverview,
    '/asset-public': ({ code }) => (
        <PublicAssetDetail code={code ?? ''} />
    ),
    '/dashboard/artikel': ArticleLibrary,
    '/dashboard/aset': Asset,
    '/dashboard/aset/barang': AssetItems,
    '/dashboard/aset/katalog': AssetCatalog,
    '/dashboard/aset/ruangan': AssetRooms,
    '/dashboard/aset/lokasi': AssetLocations,
    '/dashboard/peminjaman': () => <Borrowing />,
    '/dashboard/peminjaman/kalender': BorrowingCalendar,
    '/dashboard/peminjaman/persetujuan': BorrowingApproval,
    '/dashboard/pengembalian': Returns,
    '/dashboard/pengembalian/pemeriksaan': ReturnInspection,
    '/dashboard/pengembalian/testimoni': TestimonialSubmission,
    '/dashboard/rfid': RfidManagement,
    '/dashboard/rfid/pemindaian': RfidHistory,
    '/dashboard/pengaduan': Complaints,
    '/dashboard/pengaduan/riwayat': ComplaintHistory,
    '/dashboard/pengguna': () => <Users />,
    '/dashboard/pengguna/organisasi': () => <Organizations />,
    '/dashboard/pengguna/fakultas': Faculties,
    '/dashboard/pengguna/prodi': StudyPrograms,
    '/dashboard/pemeliharaan': Maintenance,
    '/dashboard/laporan': reportPage('overview'),
    '/dashboard/laporan/aset': reportPage('assets'),
    '/dashboard/laporan/peminjaman': reportPage('borrowings'),
    '/dashboard/laporan/pengembalian': reportPage('returns'),
    '/dashboard/laporan/kerusakan': reportPage('damages'),
    '/dashboard/laporan/pemeliharaan': reportPage('maintenance'),
    '/dashboard/laporan/rfid': reportPage('rfidAssets'),
    '/dashboard/laporan/pemindaian-rfid': reportPage('rfidScans'),
    '/dashboard/laporan/pengguna': reportPage('users'),
    '/dashboard/laporan/organisasi': reportPage('organizations'),
    '/dashboard/laporan/lokasi': reportPage('locations'),
    '/dashboard/pengaturan': ({ title }) => (
        <Placeholder title={title ?? 'Pengaturan Sistem'} />
    ),
    '/dashboard/pengaturan/profil': Profile,
    '/dashboard/pengaturan/pesan-kontak': ContactSubmissions,
    '/dashboard/pengaturan/artikel': LandingArticles,
    '/dashboard/pengaturan/faq': LandingFAQs,
    '/dashboard/pengaturan/testimoni': LandingTestimonials,
    '/dashboard/pengaturan/subscriber': EmailSubscribers,
    '/dashboard/notifikasi': Notifications,
    '/dashboard/log-aktivitas': ActivityLogs,
};

const placeholderTitles: Record<string, string> = {
    '/dashboard/pemeliharaan': 'Data Pemeliharaan',
    '/dashboard/rfid': 'Pemindaian Aset',
    '/dashboard/rfid/pemindaian': 'Riwayat Pemindaian',
    '/dashboard/laporan/aset': 'Laporan Aset',
    '/dashboard/laporan/peminjaman': 'Laporan Peminjaman',
    '/dashboard/laporan/kerusakan': 'Laporan Kerusakan',
    '/dashboard/laporan/pengembalian': 'Laporan Pengembalian',
    '/dashboard/laporan/pemeliharaan': 'Laporan Pemeliharaan',
    '/dashboard/laporan/rfid': 'Laporan Perangkat RFID',
    '/dashboard/laporan/pemindaian-rfid': 'Laporan Pemindaian RFID',
    '/dashboard/laporan/pengguna': 'Laporan Pengguna',
    '/dashboard/laporan/organisasi': 'Laporan Organisasi',
    '/dashboard/laporan/lokasi': 'Laporan Lokasi',
    '/dashboard/pengaturan': 'Pengaturan Sistem',
    '/dashboard/pengaturan/profil': 'Profil Saya',
    '/dashboard/pengaturan/pesan-kontak': 'Pesan Kontak',
    '/dashboard/pengaturan/artikel': 'Kelola Artikel',
    '/dashboard/pengaturan/faq': 'Kelola FAQ',
    '/dashboard/pengaturan/testimoni': 'Kelola Testimoni',
    '/dashboard/pengaturan/subscriber': 'Email Subscriber',
    '/dashboard/notifikasi': 'Notifikasi',
    '/dashboard/log-aktivitas': 'Log Aktivitas',
};

export default function NextPage({
    pathname,
    email,
    status,
    user,
}: {
    pathname: string;
    email: string;
    status: string;
    user: SessionUser | null;
}) {
    const PageComponent = pages[pathname];
    const publicAssetMatch = pathname.match(/^\/aset\/([^/]+)$/);
    const PublicPageComponent = publicAssetMatch
        ? pages['/asset-public']
        : null;

    if (!PageComponent && !PublicPageComponent) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-surface-warm p-6 text-center">
                <div>
                    <h1 className="text-2xl font-semibold">
                        Halaman tidak ditemukan
                    </h1>
                    <a className="mt-4 inline-block text-primary-600" href="/">
                        Kembali ke beranda
                    </a>
                </div>
            </main>
        );
    }

    return (
        <LegacyPageContext pathname={pathname} user={user}>
            {PublicPageComponent && publicAssetMatch ? (
                <PublicPageComponent
                    code={decodeURIComponent(publicAssetMatch[1])}
                    email={email}
                    status={status || undefined}
                />
            ) : pathname === '/dashboard' ||
            pathname.startsWith('/dashboard/') ? (
                <DashboardLayout>
                    <PageComponent
                        email={email}
                        status={status || undefined}
                        title={placeholderTitles[pathname]}
                    />
                </DashboardLayout>
            ) : (
                <PageComponent
                    email={email}
                    status={status || undefined}
                    title={placeholderTitles[pathname]}
                />
            )}
        </LegacyPageContext>
    );
}
