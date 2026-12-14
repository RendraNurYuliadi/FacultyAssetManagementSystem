import { useState } from 'react';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import DashboardPageBanner from '../../components/dashboard/DashboardPageBanner';
import Icon from '../../components/Icon';
import type { IconName } from '../../components/Icon';
import { Link, usePage } from '../../lib/next-compat';

type RoleKey = 'admin' | 'pengelola' | 'peminjam';

type FlowStep = {
    title: string;
    description: string;
    icon: IconName;
    label: string;
    href: string;
};

type Flow = {
    title: string;
    subtitle: string;
    accent: string;
    accentSoft: string;
    accentBorder: string;
    badge: string;
    steps: FlowStep[];
};

const flows: Record<RoleKey, Flow> = {
    admin: {
        title: 'Alur Kerja Administrator',
        subtitle:
            'Kelola fondasi data, pengguna, aset, transaksi, dan konten FAMS dari satu alur yang terstruktur.',
        accent: 'bg-primary-300',
        accentSoft: 'bg-primary-50 text-primary-700',
        accentBorder: 'border-primary-200',
        badge: 'Kontrol penuh sistem',
        steps: [
            {
                title: 'Siapkan Data Induk',
                description:
                    'Atur lokasi, barang, ruangan, fakultas, dan program studi sebagai referensi sistem.',
                icon: 'layers',
                label: 'Kelola data aset',
                href: '/dashboard/aset',
            },
            {
                title: 'Kelola Pengguna',
                description:
                    'Pantau akun, organisasi, role, dan akses pengguna yang menggunakan FAMS.',
                icon: 'users',
                label: 'Buka pengguna',
                href: '/dashboard/pengguna',
            },
            {
                title: 'Pantau Inventaris',
                description:
                    'Pastikan aset, status ketersediaan, kondisi, dan lokasi selalu akurat.',
                icon: 'package',
                label: 'Buka inventaris',
                href: '/dashboard/aset',
            },
            {
                title: 'Tinjau Transaksi',
                description:
                    'Pantau peminjaman, pengembalian, pengaduan, dan pemeliharaan lintas pengguna.',
                icon: 'clipboard-list',
                label: 'Buka laporan peminjaman',
                href: '/dashboard/laporan/peminjaman',
            },
            {
                title: 'Kelola Konten',
                description:
                    'Perbarui artikel, FAQ, testimoni, subscriber, dan pesan kontak landing page.',
                icon: 'file-text',
                label: 'Kelola konten',
                href: '/dashboard/pengaturan/artikel',
            },
            {
                title: 'Evaluasi Laporan',
                description:
                    'Gunakan laporan untuk memantau performa aset dan kegiatan operasional.',
                icon: 'chart',
                label: 'Buka laporan',
                href: '/dashboard/laporan',
            },
        ],
    },
    pengelola: {
        title: 'Alur Kerja Pengelola',
        subtitle:
            'Fokus pada kesiapan aset, persetujuan transaksi, pemeriksaan, dan pemeliharaan sehari-hari.',
        accent: 'bg-primary-300',
        accentSoft: 'bg-primary-50 text-primary-700',
        accentBorder: 'border-primary-200',
        badge: 'Operasional aset',
        steps: [
            {
                title: 'Cek Ketersediaan',
                description:
                    'Periksa aset tersedia, kondisi baik, serta lokasi dan data master sudah lengkap.',
                icon: 'shield-check',
                label: 'Cek katalog aset',
                href: '/dashboard/aset/katalog',
            },
            {
                title: 'Tinjau Pengajuan',
                description:
                    'Verifikasi identitas, jadwal, kebutuhan, dan aset pada setiap permintaan peminjaman.',
                icon: 'clipboard-list',
                label: 'Buka persetujuan',
                href: '/dashboard/peminjaman/persetujuan',
            },
            {
                title: 'Setujui atau Tolak',
                description:
                    'Berikan keputusan berdasarkan ketersediaan aset dan kelengkapan pengajuan.',
                icon: 'check-circle',
                label: 'Tinjau pengajuan',
                href: '/dashboard/peminjaman/persetujuan',
            },
            {
                title: 'Periksa Pengembalian',
                description:
                    'Catat kondisi aset saat dikembalikan dan tentukan apakah aset dapat digunakan kembali.',
                icon: 'package',
                label: 'Periksa aset',
                href: '/dashboard/pengembalian/pemeriksaan',
            },
            {
                title: 'Tangani Kerusakan',
                description:
                    'Proses laporan kerusakan dan lanjutkan ke pemeliharaan bila diperlukan.',
                icon: 'wrench',
                label: 'Buka pemeliharaan',
                href: '/dashboard/pemeliharaan',
            },
            {
                title: 'Pantau Aktivitas',
                description:
                    'Gunakan kalender, notifikasi, dan laporan untuk memantau seluruh proses operasional.',
                icon: 'calendar-days',
                label: 'Lihat kalender',
                href: '/dashboard/peminjaman/kalender',
            },
        ],
    },
    peminjam: {
        title: 'Alur Kerja Peminjam',
        subtitle:
            'Temukan aset, ajukan peminjaman, pantau status, dan kembalikan aset dengan proses yang jelas.',
        accent: 'bg-primary-300',
        accentSoft: 'bg-primary-50 text-primary-700',
        accentBorder: 'border-primary-200',
        badge: 'Penggunaan aset',
        steps: [
            {
                title: 'Telusuri Katalog',
                description:
                    'Cari aset yang tersedia, lihat kondisi, lokasi, dan informasi detailnya.',
                icon: 'search',
                label: 'Buka katalog',
                href: '/dashboard/aset/katalog',
            },
            {
                title: 'Ajukan Peminjaman',
                description:
                    'Isi identitas, kegiatan, aset, jumlah, jadwal, dan dokumen pendukung.',
                icon: 'clipboard-list',
                label: 'Ajukan sekarang',
                href: '/dashboard/peminjaman',
            },
            {
                title: 'Pantau Persetujuan',
                description:
                    'Ikuti status pengajuan dan informasi tindak lanjut dari pengelola.',
                icon: 'clock',
                label: 'Lihat pengajuan',
                href: '/dashboard/peminjaman',
            },
            {
                title: 'Gunakan Aset',
                description:
                    'Gunakan aset sesuai jadwal dan tujuan peminjaman yang telah disetujui.',
                icon: 'package',
                label: 'Lihat aset dipinjam',
                href: '/dashboard/peminjaman',
            },
            {
                title: 'Kembalikan Aset',
                description:
                    'Ajukan pengembalian tepat waktu dan sertakan kondisi aset yang sebenarnya.',
                icon: 'rotate-ccw',
                label: 'Ajukan pengembalian',
                href: '/dashboard/pengembalian',
            },
            {
                title: 'Laporkan & Beri Ulasan',
                description:
                    'Laporkan kerusakan bila ditemukan atau kirim testimoni setelah proses selesai.',
                icon: 'message',
                label: 'Buka riwayat',
                href: '/dashboard/pengaduan/riwayat',
            },
        ],
    },
};

const tabs: { key: RoleKey; label: string; icon: IconName }[] = [
    { key: 'admin', label: 'Admin', icon: 'shield-check' },
    { key: 'pengelola', label: 'Pengelola', icon: 'settings' },
    { key: 'peminjam', label: 'Peminjam', icon: 'user' },
];

export default function DashboardOverview() {
    const { auth } = usePage<{
        auth: { user: { role?: RoleKey } | null };
    }>().props;
    const defaultRole =
        auth.user?.role && auth.user.role in flows
            ? auth.user.role
            : 'admin';
    const [activeRole, setActiveRole] = useState<RoleKey>(defaultRole);
    const flow = flows[activeRole];
    const visibleTabs =
        auth.user?.role === 'admin'
            ? tabs
            : tabs.filter((tab) => tab.key === defaultRole);

    return (
        <DashboardLayout>
            <div className="space-y-6">
                <DashboardPageBanner
                    title="Overview Sistem"
                    description="Pelajari alur kerja setiap role dan lanjutkan langsung ke menu yang sesuai."
                    icon="workflow"
                />

                <section className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6">
                    <div
                        role="tablist"
                        aria-label="Alur kerja berdasarkan role"
                        className={`grid gap-2 rounded-xl bg-neutral-100 p-1 sm:grid-cols-3 ${
                            visibleTabs.length > 1
                                ? 'grid-cols-3'
                                : 'grid-cols-1'
                        }`}
                    >
                        {visibleTabs.map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                role="tab"
                                aria-selected={activeRole === tab.key}
                                aria-label={tab.label}
                                title={tab.label}
                                onClick={() => setActiveRole(tab.key)}
                                className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold transition md:px-4 ${
                                    activeRole === tab.key
                                        ? 'border border-primary-500 bg-primary-500 text-white shadow-sm'
                                        : 'text-neutral-600 hover:bg-white hover:text-neutral-950'
                                }`}
                            >
                                <Icon name={tab.icon} size={17} />
                                <span
                                    className={
                                        visibleTabs.length > 1
                                            ? 'hidden md:inline'
                                            : ''
                                    }
                                >
                                    {tab.label}
                                </span>
                            </button>
                        ))}
                    </div>

                    <div role="tabpanel" className="mt-6">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                            <div>
                                <span
                                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] ${flow.accentSoft} ${flow.accentBorder}`}
                                >
                                    <Icon name="workflow" size={13} />
                                    {flow.badge}
                                </span>
                                <h2 className="mt-4 text-xl font-bold text-neutral-950 sm:text-2xl">
                                    {flow.title}
                                </h2>
                                <p className="mt-2 max-w-3xl text-sm leading-6 text-neutral-600">
                                    {flow.subtitle}
                                </p>
                            </div>
                            <div className="flex items-center gap-2 rounded-xl border border-primary-200 bg-primary-50 px-3 py-2 text-xs font-semibold text-primary-700">
                                <span className="size-2 rounded-full bg-emerald-500" />
                                {flow.steps.length} tahap proses
                            </div>
                        </div>

                        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {flow.steps.map((step, index) => {
                                const featured = index === 2;
                                const dark = index === 3;

                                return (
                                    <article
                                        key={step.title}
                                        className={`group relative flex min-h-[190px] flex-col overflow-hidden rounded-xl border p-5 transition duration-300 hover:-translate-y-1 hover:shadow-lg ${
                                            dark
                                                ? 'border-charcoal-800 bg-charcoal-900 text-white shadow-[0_12px_30px_rgba(23,23,23,0.16)]'
                                                : featured
                                                  ? 'border-primary-400 bg-primary-50 shadow-[0_10px_24px_rgba(234,88,12,0.12)]'
                                                  : 'border-neutral-200 bg-white shadow-sm'
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <span
                                                className={`flex size-10 items-center justify-center rounded-lg border ${
                                                    dark
                                                        ? 'border-primary-400/40 bg-primary-500 text-white'
                                                        : `${flow.accentSoft} ${flow.accentBorder}`
                                                }`}
                                            >
                                                <Icon name={step.icon} size={18} />
                                            </span>
                                            <span
                                                className={`flex size-7 items-center justify-center rounded-full border text-[10px] font-bold ${
                                                    dark
                                                        ? 'border-white/15 bg-white/10 text-white/70'
                                                        : 'border-neutral-200 bg-neutral-50 text-neutral-500'
                                                }`}
                                            >
                                                {String(index + 1).padStart(2, '0')}
                                            </span>
                                        </div>

                                        <div className="mt-5">
                                            <p
                                                className={`text-[9px] font-bold uppercase tracking-[0.16em] ${
                                                    dark
                                                        ? 'text-primary-300'
                                                        : 'text-primary-700'
                                                }`}
                                            >
                                                Tahap {index + 1}
                                            </p>
                                            <h3
                                                className={`mt-2 text-base font-bold ${
                                                    dark
                                                        ? 'text-white'
                                                        : 'text-neutral-950'
                                                }`}
                                            >
                                                {step.title}
                                            </h3>
                                            <p
                                                className={`mt-2 text-xs leading-5 ${
                                                    dark
                                                        ? 'text-white/65'
                                                        : 'text-neutral-600'
                                                }`}
                                            >
                                                {step.description}
                                            </p>
                                        </div>

                                        <Link
                                            href={step.href}
                                            className={`mt-auto inline-flex items-center gap-2 pt-4 text-xs font-bold transition ${
                                                dark
                                                    ? 'text-primary-300 hover:text-primary-200'
                                                    : 'text-neutral-900 hover:text-primary-700'
                                            }`}
                                        >
                                            {step.label}
                                            <Icon
                                                name="arrow-right"
                                                size={14}
                                                className="transition-transform group-hover:translate-x-1"
                                            />
                                        </Link>
                                    </article>
                                );
                            })}
                        </div>
                    </div>
                </section>
            </div>
        </DashboardLayout>
    );
}
