import type { DashboardMenuItem, UserRole } from '../types/dashboard';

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

const managerPaths = new Set([
    '/dashboard',
    '/dashboard/overview',
    '/dashboard/artikel',
    '/dashboard/laporan',
    '/dashboard/laporan/aset',
    '/dashboard/laporan/peminjaman',
    '/dashboard/laporan/pengembalian',
    '/dashboard/laporan/kerusakan',
    '/dashboard/laporan/pemeliharaan',
    '/dashboard/laporan/lokasi',
    '/dashboard/notifikasi',
    '/dashboard/aset',
    '/dashboard/aset/katalog',
    '/dashboard/aset/barang',
    '/dashboard/aset/ruangan',
    '/dashboard/aset/lokasi',
    '/dashboard/peminjaman/kalender',
    '/dashboard/peminjaman/persetujuan',
    '/dashboard/peminjaman/qr-scan',
    '/dashboard/pengembalian/pemeriksaan',
    '/dashboard/pengaduan',
    '/dashboard/pengaduan/riwayat',
    '/dashboard/pemeliharaan',
    '/dashboard/pengaturan',
    '/dashboard/pengaturan/profil',
]);

export function canAccessDashboardPath(
    role: UserRole | string,
    pathname: string,
) {
    if (pathname === '/') return true;
    if (
        (role === 'admin' || role === 'pengelola') &&
        (pathname === '/dashboard/pengembalian/testimoni' ||
            pathname === '/dashboard/peminjaman' ||
            pathname === '/dashboard/pengembalian')
    ) {
        return false;
    }
    if (role === 'admin') return true;
    if (role === 'peminjam') return borrowerPaths.has(pathname);
    if (role === 'pengelola') return managerPaths.has(pathname);
    return false;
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
