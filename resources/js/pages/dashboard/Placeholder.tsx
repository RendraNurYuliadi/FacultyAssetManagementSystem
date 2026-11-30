import { Head } from '@/lib/next-compat';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import DashboardMetricGrid from '../../components/dashboard/DashboardMetricGrid';
import Icon, { type IconName } from '../../components/Icon';

type PlaceholderProps = {
    title: string;
};

const borrowingSteps: {
    number: string;
    title: string;
    description: string;
    icon: IconName;
    href?: string;
    action?: string;
}[] = [
    {
        number: '01',
        title: 'Cari aset',
        description:
            'Buka katalog, pilih Barang atau Ruangan, lalu periksa kondisi dan lokasi aset.',
        icon: 'search',
        href: '/dashboard/aset/katalog',
        action: 'Lihat katalog',
    },
    {
        number: '02',
        title: 'Kirim pengajuan',
        description:
            'Pilih aset dan jumlahnya, isi tujuan serta jadwal, unggah dokumen, lalu periksa ringkasan sebelum dikirim.',
        icon: 'clipboard-list',
        href: '/dashboard/peminjaman',
        action: 'Ajukan peminjaman',
    },
    {
        number: '03',
        title: 'Pantau persetujuan',
        description:
            'Buka menu Peminjaman untuk melihat status. Aset baru dapat digunakan setelah pengajuan disetujui.',
        icon: 'clock',
        href: '/dashboard/peminjaman',
        action: 'Cek status',
    },
    {
        number: '04',
        title: 'Ajukan pengembalian',
        description:
            'Setelah selesai digunakan, ajukan pengembalian. Pengelola akan memeriksa kondisi sebelum aset tersedia kembali.',
        icon: 'package',
        href: '/dashboard/pengembalian',
        action: 'Buka pengembalian',
    },
];

const maintenanceSteps: {
    number: string;
    title: string;
    description: string;
    icon: IconName;
}[] = [
    {
        number: '01',
        title: 'Laporkan kerusakan',
        description:
            'Pilih aset yang rusak ringan atau berat, jelaskan masalahnya, lalu kirim laporan.',
        icon: 'alert-circle',
    },
    {
        number: '02',
        title: 'Menunggu ditinjau',
        description:
            'Admin atau pengelola memeriksa laporan. Mereka dapat menyetujui dengan jadwal perbaikan atau menolak dengan catatan.',
        icon: 'clock',
    },
    {
        number: '03',
        title: 'Aset diperbaiki',
        description:
            'Setelah disetujui, status aset menjadi Maintenance. Tanggal, jam, teknisi, dan catatan tampil di Data Pemeliharaan.',
        icon: 'wrench',
    },
    {
        number: '04',
        title: 'Perbaikan selesai',
        description:
            'Admin atau pengelola mencatat progres dan memastikan kondisi aset sudah baik. Status aset kembali Tersedia; laporan tersimpan di Riwayat Pengajuan.',
        icon: 'check-circle',
    },
];

const staffSteps: {
    title: string;
    description: string;
    icon: IconName;
}[] = [
    {
        title: 'Tinjau pengajuan',
        description:
            'Periksa detail peminjam, aset, tujuan, dan jadwal di menu Persetujuan Peminjaman.',
        icon: 'check-circle',
    },
    {
        title: 'Atur tindak lanjut',
        description:
            'Setujui atau tolak dengan catatan. Untuk kerusakan, atur jadwal pemeliharaan pada detail pengaduan.',
        icon: 'wrench',
    },
    {
        title: 'Selesaikan proses',
        description:
            'Periksa aset yang kembali, catat kondisinya, lalu gunakan RFID atau tindakan manual untuk memperbarui status.',
        icon: 'workflow',
    },
];

export default function Placeholder({ title }: PlaceholderProps) {
    const pageTitle =
        title === 'Pengaturan Sistem' ? 'Panduan & Pengaturan' : title;

    return (
        <DashboardLayout>
            <Head title={`${pageTitle} | FAMS`} />

            <div className="space-y-6 pb-8">
                <section className="relative isolate overflow-hidden rounded-2xl bg-charcoal-900 p-6 text-white sm:p-8 lg:p-10">
                    <div className="absolute -right-14 -top-20 -z-10 size-72 rounded-full border border-white/10" />
                    <div className="absolute right-16 -bottom-28 -z-10 size-64 rounded-full bg-primary-500/20 blur-3xl" />
                    <div className="absolute right-[28%] top-8 -z-10 hidden size-24 rotate-12 rounded-3xl border border-primary-300/20 bg-primary-500/10 lg:block" />

                    <div className="max-w-3xl">
                        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/75">
                            <Icon
                                name="book"
                                size={14}
                                className="text-primary-300"
                            />
                            Panduan penggunaan FAMS
                        </span>
                        <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
                            Mulai dari langkah yang tepat.
                        </h1>
                        <p className="mt-3 max-w-2xl text-sm leading-6 text-white/70">
                            Ikuti urutan ini untuk mencari aset, mengajukan
                            peminjaman, memantau persetujuan, hingga
                            mengembalikan aset.
                        </p>
                    </div>
                </section>

                <DashboardMetricGrid
                    metrics={[
                        {
                            label: 'Konfigurasi sistem',
                            value: 'Belum tersedia',
                            icon: 'settings',
                            description:
                                'Menu ini berisi panduan; kontrol konfigurasi belum dibuat.',
                        },
                    ]}
                />

                <section className="space-y-4">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-700">
                            Untuk peminjam
                        </p>
                        <h2 className="mt-1 text-xl font-bold text-text-primary">
                            Alur peminjaman aset
                        </h2>
                        <p className="mt-1 text-sm text-text-secondary">
                            Selesaikan setiap langkah secara berurutan.
                        </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        {borrowingSteps.map((step) => (
                            <article
                                key={step.number}
                                className="group relative overflow-hidden rounded-2xl border border-primary-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                            >
                                <span className="absolute -right-3 -top-5 text-7xl font-black tracking-tighter text-primary-50 transition group-hover:text-primary-100">
                                    {step.number}
                                </span>
                                <div className="relative">
                                    <span className="flex size-11 items-center justify-center rounded-xl bg-primary-100 text-primary-700">
                                        <Icon name={step.icon} size={20} />
                                    </span>
                                    <p className="mt-4 text-xs font-bold uppercase tracking-wider text-primary-700">
                                        Langkah {step.number}
                                    </p>
                                    <h3 className="mt-1 text-base font-semibold text-text-primary">
                                        {step.title}
                                    </h3>
                                    <p className="mt-2 min-h-16 text-xs leading-5 text-text-secondary">
                                        {step.description}
                                    </p>
                                    {step.href && step.action && (
                                        <a
                                            href={step.href}
                                            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary-700 hover:text-primary-900"
                                        >
                                            {step.action}
                                            <Icon
                                                name="arrow-right"
                                                size={14}
                                            />
                                        </a>
                                    )}
                                </div>
                            </article>
                        ))}
                    </div>
                </section>

                <section className="space-y-4">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-700">
                            Jika aset rusak
                        </p>
                        <h2 className="mt-1 text-xl font-bold text-text-primary">
                            Dari laporan hingga aset siap digunakan
                        </h2>
                        <p className="mt-1 text-sm text-text-secondary">
                            Status bergerak dari Menunggu, ke Maintenance, lalu
                            kembali Tersedia setelah perbaikan dikonfirmasi.
                        </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        {maintenanceSteps.map((step) => (
                            <article
                                key={step.number}
                                className="group relative overflow-hidden rounded-2xl border border-primary-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                            >
                                <span className="absolute -right-3 -top-5 text-7xl font-black tracking-tighter text-primary-50 transition group-hover:text-primary-100">
                                    {step.number}
                                </span>
                                <div className="relative">
                                    <span className="flex size-11 items-center justify-center rounded-xl bg-primary-100 text-primary-700">
                                        <Icon name={step.icon} size={20} />
                                    </span>
                                    <p className="mt-4 text-xs font-bold uppercase tracking-wider text-primary-700">
                                        Langkah {step.number}
                                    </p>
                                    <h3 className="mt-1 text-base font-semibold text-text-primary">
                                        {step.title}
                                    </h3>
                                    <p className="mt-2 min-h-16 text-xs leading-5 text-text-secondary">
                                        {step.description}
                                    </p>
                                </div>
                            </article>
                        ))}
                    </div>
                </section>

                <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-charcoal-900 text-primary-300">
                            <Icon name="users" size={20} />
                        </span>
                        <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-700">
                                Untuk pengelola dan admin
                            </p>
                            <h2 className="mt-1 text-lg font-bold text-text-primary">
                                Dari persetujuan ke penyelesaian
                            </h2>
                            <div className="mt-4 grid gap-3 md:grid-cols-3">
                                {staffSteps.map((step, index) => (
                                    <div
                                        key={step.title}
                                        className="rounded-xl bg-surface-warm p-4"
                                    >
                                        <div className="flex items-center gap-2">
                                            <span className="flex size-8 items-center justify-center rounded-lg bg-white text-primary-700 shadow-sm">
                                                <Icon
                                                    name={step.icon}
                                                    size={16}
                                                />
                                            </span>
                                            <span className="text-[10px] font-bold uppercase tracking-wider text-primary-700">
                                                Tahap {index + 1}
                                            </span>
                                        </div>
                                        <h3 className="mt-3 text-sm font-semibold text-text-primary">
                                            {step.title}
                                        </h3>
                                        <p className="mt-1 text-xs leading-5 text-text-secondary">
                                            {step.description}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                    <Icon
                        name="info"
                        size={18}
                        className="mt-0.5 shrink-0"
                    />
                    <p className="text-xs leading-5">
                        Pengaturan sistem belum tersedia. Untuk saat ini,
                        gunakan halaman ini sebagai panduan alur kerja; tidak
                        ada konfigurasi yang dapat diubah dari menu ini.
                    </p>
                </div>
            </div>
        </DashboardLayout>
    );
}
