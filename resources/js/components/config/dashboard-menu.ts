
import type { DashboardMenuItem } from '../../types/dashboard';

export const dashboardMenu: DashboardMenuItem[] = [
    {
        title: 'Dashboard',
        href: '/dashboard',
        icon: 'chart',
    },
    {
        title: 'Artikel',
        href: '/dashboard/artikel',
        icon: 'file-text',
    },
    {
        title: 'Manajemen Aset',
        href: '/dashboard/aset',
        icon: 'package',
        children: [
            {
                title: 'Katalog Aset',
                href: '/dashboard/aset/katalog',
                icon: 'box',
            },
            {
                title: 'Data Aset',
                href: '/dashboard/aset',
                icon: 'package',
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
        children: [
            {
                title: 'Data Peminjaman',
                href: '/dashboard/peminjaman',
                icon: 'clipboard-list',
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
        children: [
            {
                title: 'Data Pengembalian',
                href: '/dashboard/pengembalian',
                icon: 'package',
            },
            {
                title: 'Pemeriksaan Aset',
                href: '/dashboard/pengembalian/pemeriksaan',
                icon: 'check-circle',
            },
            {
                title: 'Kirim Testimoni',
                href: '/dashboard/pengembalian/testimoni',
                icon: 'quote',
            },
        ],
    },
    {
        title: 'Pengaduan Pemeliharaan',
        href: '/dashboard/pengaduan',
        icon: 'wrench',
        children: [
            {
                title: 'Laporan Kerusakan',
                href: '/dashboard/pengaduan',
                icon: 'shield',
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
        title: 'RFID & IoT',
        href: '/dashboard/rfid',
        icon: 'rfid',
        children: [
            {
                title: 'Perangkat RFID',
                href: '/dashboard/rfid',
                icon: 'rfid',
            },
            {
                title: 'Riwayat Pemindaian',
                href: '/dashboard/rfid/pemindaian',
                icon: 'search',
            },
        ],
    },
    {
        title: 'Laporan',
        href: '/dashboard/laporan',
        icon: 'chart',
    },
    {
        title: 'Notifikasi',
        href: '/dashboard/notifikasi',
        icon: 'bell',
    },
    {
        title: 'Log Aktivitas',
        href: '/dashboard/log-aktivitas',
        icon: 'history',
    },
    {
        title: 'Manajemen Pengguna',
        href: '/dashboard/pengguna',
        icon: 'users',
        children: [
            {
                title: 'Data Pengguna',
                href: '/dashboard/pengguna',
                icon: 'users',
            },
            {
                title: 'Data Organisasi',
                href: '/dashboard/pengguna/organisasi',
                icon: 'building',
            },
            {
                title: 'Kelola Fakultas',
                href: '/dashboard/pengguna/fakultas',
                icon: 'building',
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
        title: 'Panduan & Pengaturan',
        href: '/dashboard/pengaturan',
        icon: 'wrench',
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
                icon: 'mail',
            },
        ],
    },
    {
        title: 'Profil Saya',
        href: '/dashboard/pengaturan/profil',
        icon: 'users',
    },
];
