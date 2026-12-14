import type { IconName } from '../components/Icon';

const statusLabels: Record<string, string> = {
    'Diproses Peminjam': 'Pengajuan Peminjaman',
    'Diproses Pengembalian': 'Pengajuan Pengembalian',
    'Diproses Maintenance': 'Pengajuan Pemeliharaan',
    Maintenance: 'Dalam Pemeliharaan',
};

export function getStatusLabel(status: string) {
    return statusLabels[status] ?? status;
}

const statusColorClasses: Record<string, string> = {
    Baik: 'bg-green-50 text-green-800 border-green-200',
    'Rusak Ringan': 'bg-yellow-50 text-yellow-800 border-yellow-200',
    'Rusak Berat': 'bg-red-50 text-red-800 border-red-200',
    Rendah: 'bg-yellow-50 text-yellow-800 border-yellow-200',
    Sedang: 'bg-orange-50 text-orange-800 border-orange-200',
    Darurat: 'bg-red-50 text-red-800 border-red-200',
    Dibatalkan: 'bg-red-50 text-red-800 border-red-200',
    Ditolak: 'bg-red-50 text-red-800 border-red-200',
    'Tidak Disetujui': 'bg-red-50 text-red-800 border-red-200',
    Menunggu: 'bg-yellow-50 text-yellow-800 border-yellow-200',
    'Menunggu Persetujuan': 'bg-yellow-50 text-yellow-800 border-yellow-200',
    Diproses: 'bg-orange-50 text-orange-800 border-orange-200',
    'Diproses Peminjam': 'bg-orange-50 text-orange-800 border-orange-200',
    'Diproses Pengembalian': 'bg-purple-50 text-purple-800 border-purple-200',
    'Diproses Maintenance': 'bg-orange-50 text-orange-800 border-orange-200',
    Maintenance: 'bg-purple-50 text-purple-800 border-purple-200',
    Pemeriksaan: 'bg-purple-50 text-purple-800 border-purple-200',
    Dipinjam: 'bg-blue-50 text-blue-800 border-blue-200',
    Berlangsung: 'bg-blue-50 text-blue-800 border-blue-200',
    Tersedia: 'bg-green-50 text-green-800 border-green-200',
    Disetujui: 'bg-green-50 text-green-800 border-green-200',
    Selesai: 'bg-green-50 text-green-800 border-green-200',
    Aktif: 'bg-green-50 text-green-800 border-green-200',
    'Tidak Aktif': 'bg-gray-100 text-gray-700 border-gray-300',
    'Perlu Pemeriksaan': 'bg-yellow-50 text-yellow-800 border-yellow-200',
    'Menunggu Pemeriksaan': 'bg-yellow-50 text-yellow-800 border-yellow-200',
    'Selesai Diperiksa': 'bg-green-50 text-green-800 border-green-200',
    Diperiksa: 'bg-green-50 text-green-800 border-green-200',
    Dilaporkan: 'bg-blue-50 text-blue-800 border-blue-200',
};

export function getStatusColorClass(status: string) {
    return statusColorClasses[status] ?? 'bg-gray-800 text-white border-gray-900';
}

const statusDotClasses: Record<string, string> = {
    Baik: 'bg-green-500',
    'Rusak Ringan': 'bg-yellow-500',
    'Rusak Berat': 'bg-red-500',
    Dibatalkan: 'bg-red-500',
    Ditolak: 'bg-red-500',
    'Tidak Disetujui': 'bg-red-500',
    Menunggu: 'bg-yellow-500',
    'Menunggu Persetujuan': 'bg-yellow-500',
    'Perlu Pemeriksaan': 'bg-yellow-500',
    'Menunggu Pemeriksaan': 'bg-yellow-500',
    'Selesai Diperiksa': 'bg-green-500',
    Diperiksa: 'bg-green-500',
    Dilaporkan: 'bg-blue-500',
    Diproses: 'bg-orange-500',
    'Diproses Peminjam': 'bg-orange-500',
    'Diproses Pengembalian': 'bg-purple-500',
    'Diproses Maintenance': 'bg-orange-500',
    Maintenance: 'bg-purple-500',
    Pemeriksaan: 'bg-purple-500',
    Dipinjam: 'bg-blue-500',
    Berlangsung: 'bg-blue-500',
    Tersedia: 'bg-green-500',
    Disetujui: 'bg-green-500',
    Selesai: 'bg-green-500',
    Aktif: 'bg-green-500',
    'Tidak Aktif': 'bg-gray-400',
};

export function getStatusDotClass(status: string) {
    return statusDotClasses[status] ?? 'bg-gray-700';
}

const statusIconNames: Record<string, IconName> = {
    Baik: 'check-circle',
    'Rusak Ringan': 'alert-circle',
    'Rusak Berat': 'x-circle',
    Dibatalkan: 'x-circle',
    Ditolak: 'x-circle',
    'Tidak Disetujui': 'x-circle',
    Menunggu: 'clock',
    'Menunggu Persetujuan': 'clock',
    'Perlu Pemeriksaan': 'alert-circle',
    'Menunggu Pemeriksaan': 'clock',
    'Selesai Diperiksa': 'check-check',
    Diperiksa: 'check-check',
    Dilaporkan: 'file-text',
    Diproses: 'refresh-cw',
    'Diproses Peminjam': 'refresh-cw',
    'Diproses Pengembalian': 'rotate-ccw',
    'Diproses Maintenance': 'wrench',
    Maintenance: 'wrench',
    Pemeriksaan: 'eye',
    Dipinjam: 'package',
    Berlangsung: 'activity',
    Tersedia: 'check-circle',
    Disetujui: 'check-circle',
    Selesai: 'check-check',
    Aktif: 'check',
    'Tidak Aktif': 'eye-off',
};

export function getStatusIconName(status: string): IconName {
    return statusIconNames[status] ?? 'info';
}
