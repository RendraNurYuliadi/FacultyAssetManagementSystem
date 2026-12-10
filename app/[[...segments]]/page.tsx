import { notFound, redirect } from 'next/navigation';
import {
    getPasswordResetEmail,
    getSessionUser,
} from '@/lib/server/auth';
import { recordPageActivity } from '@/lib/server/activity';
import { canAccessDashboardPath } from '@/lib/dashboard-access';
import NextPage from '@/components/NextPage';

const dashboardPaths = [
    '/dashboard',
    '/dashboard/overview',
    '/dashboard/artikel',
    '/dashboard/aset',
    '/dashboard/aset/barang',
    '/dashboard/aset/katalog',
    '/dashboard/aset/ruangan',
    '/dashboard/aset/lokasi',
    '/dashboard/peminjaman',
    '/dashboard/peminjaman/kalender',
    '/dashboard/peminjaman/persetujuan',
    '/dashboard/pengembalian',
    '/dashboard/pengembalian/pemeriksaan',
    '/dashboard/pengembalian/testimoni',
    '/dashboard/pengaduan',
    '/dashboard/pengaduan/riwayat',
    '/dashboard/pemeliharaan',
    '/dashboard/rfid',
    '/dashboard/rfid/pemindaian',
    '/dashboard/laporan',
    '/dashboard/laporan/aset',
    '/dashboard/laporan/peminjaman',
    '/dashboard/laporan/pengembalian',
    '/dashboard/laporan/kerusakan',
    '/dashboard/laporan/pemeliharaan',
    '/dashboard/laporan/rfid',
    '/dashboard/laporan/pemindaian-rfid',
    '/dashboard/laporan/pengguna',
    '/dashboard/laporan/organisasi',
    '/dashboard/laporan/lokasi',
    '/dashboard/notifikasi',
    '/dashboard/log-aktivitas',
    '/dashboard/pengguna',
    '/dashboard/pengguna/organisasi',
    '/dashboard/pengguna/fakultas',
    '/dashboard/pengguna/prodi',
    '/dashboard/pengaturan',
    '/dashboard/pengaturan/profil',
    '/dashboard/pengaturan/pesan-kontak',
    '/dashboard/pengaturan/artikel',
    '/dashboard/pengaturan/faq',
    '/dashboard/pengaturan/testimoni',
    '/dashboard/pengaturan/subscriber',
];

const guestOnlyPaths = ['/login', '/register'];
const publicPaths = [
    '/',
    '/inclusive-design',
    '/responsive-design',
    '/splash-login',
    '/login',
    '/register',
    '/forgot-password',
    '/forgot-password/verify',
    '/reset-password',
    '/verify-email',
];

type Props = {
    params: Promise<{ segments?: string[] }>;
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function Page({ params, searchParams }: Props) {
    const [{ segments = [] }, query] = await Promise.all([
        params,
        searchParams,
    ]);
    const pathname = segments.length ? `/${segments.join('/')}` : '/';
    if (pathname === '/dashboard/peminjaman/pengajuan') {
        redirect('/dashboard/peminjaman');
    }
    if (pathname === '/dashboard/pemeliharaan/jadwal') {
        redirect('/dashboard/pemeliharaan');
    }
    if (!publicPaths.includes(pathname) && !dashboardPaths.includes(pathname)) {
        if (!/^\/aset\/[^/]+$/.test(pathname)) notFound();
    }
    const user = await getSessionUser();

    if (dashboardPaths.includes(pathname)) {
        if (!user) redirect('/login');
        if (!canAccessDashboardPath(user.role, pathname)) notFound();
        await recordPageActivity(user, pathname);
    } else if (guestOnlyPaths.includes(pathname) && user) {
        redirect('/dashboard');
    }

    if (pathname === '/login' && query.fromSplash !== '1') {
        const splashParams = new URLSearchParams();
        if (typeof query.email === 'string') {
            splashParams.set('email', query.email);
        }
        if (typeof query.status === 'string') {
            splashParams.set('status', query.status);
        }
        const splashQuery = splashParams.toString();
        redirect(`/splash-login${splashQuery ? `?${splashQuery}` : ''}`);
    }

    const resetEmail =
        pathname === '/reset-password'
            ? await getPasswordResetEmail()
            : null;
    if (pathname === '/reset-password' && !resetEmail) {
        redirect(
            '/forgot-password?status=' +
                encodeURIComponent(
                    'Sesi verifikasi berakhir. Silakan minta kode reset password baru.',
                ),
        );
    }

    const email =
        resetEmail ??
        (typeof query.email === 'string' ? query.email : '');
    const status = typeof query.status === 'string' ? query.status : '';

    return (
        <NextPage
            pathname={pathname}
            email={email}
            status={status}
            user={user}
        />
    );
}
