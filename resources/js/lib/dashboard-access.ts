import type { DashboardMenuItem, UserRole } from '../types/dashboard';

const adminOnlyPaths = [
    '/dashboard/log-aktivitas',
    '/dashboard/pengguna',
    '/dashboard/pengaturan/pesan-kontak',
    '/dashboard/pengaturan/artikel',
    '/dashboard/pengaturan/faq',
    '/dashboard/pengaturan/testimoni',
    '/dashboard/pengaturan/subscriber',
];

const borrowerPaths = new Set([
    '/dashboard',
    '/dashboard/overview',
    '/dashboard/artikel',
    '/dashboard/aset/katalog',
    '/dashboard/peminjaman',
    '/dashboard/peminjaman/kalender',
    '/dashboard/pengembalian',
    '/dashboard/pengembalian/testimoni',
    '/dashboard/pengaduan',
    '/dashboard/pengaduan/riwayat',
    '/dashboard/notifikasi',
    '/dashboard/pengaturan',
    '/dashboard/pengaturan/profil',
]);

export function canAccessDashboardPath(
    role: UserRole | string,
    pathname: string,
) {
    if (pathname === '/') return true;
    if (role === 'admin') return true;
    if (role === 'peminjam') return borrowerPaths.has(pathname);
    if (role !== 'pengelola') return false;

    return !adminOnlyPaths.some(
        (path) => pathname === path || pathname.startsWith(`${path}/`),
    );
}

export function filterDashboardMenu(
    items: DashboardMenuItem[],
    role: UserRole | string,
): DashboardMenuItem[] {
    return items.flatMap((item) => {
        if (item.children) {
            const children = item.children.filter((child) =>
                canAccessDashboardPath(role, child.href),
            );
            return children.length ? [{ ...item, children }] : [];
        }

        return canAccessDashboardPath(role, item.href) ? [item] : [];
    });
}
