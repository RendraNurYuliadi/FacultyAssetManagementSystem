
import type { DashboardMenuItem } from '../../types/dashboard';

export const dashboardMenu: DashboardMenuItem[] = [
    {
        title: 'Overview',
        href: '/dashboard/overview',
        icon: 'workflow',
        section: 'main',
    },
    {
        title: 'Dashboard',
        href: '/dashboard',
        icon: 'chart',
        section: 'main',
    },
    {
        title: 'Laporan',
        href: '/dashboard/laporan',
        icon: 'file-check',
        section: 'main',
    },
    {
        title: 'Log Aktivitas',
        href: '/dashboard/log-aktivitas',
        icon: 'history',
        section: 'main',
    },
    {
        title: 'Notifikasi',
        href: '/dashboard/notifikasi',
        icon: 'bell',
        section: 'main',
    },
    {
        title: 'Artikel',
        href: '/dashboard/artikel',
        icon: 'file-text',
        section: 'settings',
    },
    {
        title: 'Aset',
        href: '/dashboard/aset',
        icon: 'package',
        section: 'operations',
        children: [
            {
                title: 'Katalog Aset',
                href: '/dashboard/aset/katalog',
                icon: 'layers',
            },
            {
                title: 'Data Aset',
                href: '/dashboard/aset',
                icon: 'tag',
            },
            {
                title: 'Barang',
                href: '/dashboard/aset/barang',
                icon: 'box',
            },
            {
                title: 'Ruangan',
                href: '/dashboard/aset/ruangan',
                icon: 'building',
            },
            {
                title: 'Lokasi',
                href: '/dashboard/aset/lokasi',
                icon: 'map-pin',
            },
        ],
    },
    {
        title: 'Peminjaman',
        href: '/dashboard/peminjaman',
        icon: 'clipboard-list',
        section: 'operations',
        children: [
            {
                title: 'Data Peminjaman',
                href: '/dashboard/peminjaman',
                icon: 'file-text',
            },
            {
                title: 'Kalender Peminjaman',
                href: '/dashboard/peminjaman/kalender',
                icon: 'calendar-days',
            },
            {
                title: 'Persetujuan Peminjaman',
                href: '/dashboard/peminjaman/persetujuan',
                icon: 'check-circle',
            },
        ],
    },
    {
        title: 'Pengembalian',
        href: '/dashboard/pengembalian',
        icon: 'package',
        section: 'operations',
        children: [
            {
                title: 'Data Pengembalian',
                href: '/dashboard/pengembalian',
                icon: 'file-check',
            },
            {
                title: 'Pemeriksaan Aset',
                href: '/dashboard/pengembalian/pemeriksaan',
                icon: 'clipboard-check',
            },
            {
                title: 'Kirim Testimoni',
                href: '/dashboard/pengembalian/testimoni',
                icon: 'quote',
            },
        ],
    },
    {
        title: 'Pemindaian Aset',
        href: '/dashboard/rfid',
        icon: 'qr-code',
        section: 'operations',
        children: [
            {
                title: 'Proses Aset',
                href: '/dashboard/rfid',
                icon: 'rfid',
            },
            {
                title: 'Riwayat Pemindaian',
                href: '/dashboard/rfid/pemindaian',
                icon: 'history',
            },
        ],
    },
    {
        title: 'Pengaduan Pemeliharaan',
        href: '/dashboard/pengaduan',
        icon: 'wrench',
        section: 'operations',
        children: [
            {
                title: 'Laporan Kerusakan',
                href: '/dashboard/pengaduan',
                icon: 'alert-circle',
            },
            {
                title: 'Riwayat Pengajuan',
                href: '/dashboard/pengaduan/riwayat',
                icon: 'clock',
            },
            {
                title: 'Data Pemeliharaan',
                href: '/dashboard/pemeliharaan',
                icon: 'wrench',
            },
        ],
    },
    {
        title: 'Manajemen Pengguna',
        href: '/dashboard/pengguna',
        icon: 'users',
        section: 'settings',
        children: [
            {
                title: 'Data Pengguna',
                href: '/dashboard/pengguna',
                icon: 'user',
            },
            {
                title: 'Data Organisasi',
                href: '/dashboard/pengguna/organisasi',
                icon: 'building',
            },
            {
                title: 'Kelola Fakultas',
                href: '/dashboard/pengguna/fakultas',
                icon: 'building-2',
            },
            {
                title: 'Kelola Prodi',
                href: '/dashboard/pengguna/prodi',
                icon: 'book',
            },
        ],
    },
];

export const settingsMenu: DashboardMenuItem[] = [
    {
        title: 'Landing Page',
        href: '/',
        icon: 'external',
        section: 'settings',
    },
    {
        title: 'Panduan & Pengaturan',
        href: '/dashboard/pengaturan',
        icon: 'wrench',
        section: 'settings',
        children: [
            {
                title: 'Panduan Penggunaan',
                href: '/dashboard/pengaturan',
                icon: 'book',
            },
            {
                title: 'Pesan Kontak',
                href: '/dashboard/pengaturan/pesan-kontak',
                icon: 'mail',
            },
            {
                title: 'Kelola Artikel',
                href: '/dashboard/pengaturan/artikel',
                icon: 'file-text',
            },
            {
                title: 'Kelola FAQ',
                href: '/dashboard/pengaturan/faq',
                icon: 'help-circle',
            },
            {
                title: 'Kelola Testimoni',
                href: '/dashboard/pengaturan/testimoni',
                icon: 'quote',
            },
            {
                title: 'Email Subscriber',
                href: '/dashboard/pengaturan/subscriber',
                icon: 'send',
            },
        ],
    },
    {
        title: 'Profil Saya',
        href: '/dashboard/pengaturan/profil',
        icon: 'users',
        section: 'settings',
    },
];

export function dashboardMenuIconForPath(path: string) {
    const items: {
        href: string;
        icon: DashboardMenuItem['icon'];
        depth: number;
    }[] = [];
    const collect = (menuItems: DashboardMenuItem[], depth: number) => {
        for (const item of menuItems) {
            items.push({ href: item.href, icon: item.icon, depth });
            if (item.children) collect(item.children, depth + 1);
        }
    };
    collect([...dashboardMenu, ...settingsMenu], 0);

    const currentPath = path.split('?')[0];
    return items
        .filter(
            (item) =>
                currentPath === item.href ||
                (item.href !== '/' &&
                    item.href !== '/dashboard' &&
                    currentPath.startsWith(`${item.href}/`)),
        )
        .sort(
            (left, right) =>
                right.href.length - left.href.length ||
                right.depth - left.depth,
        )[0]?.icon;
}
