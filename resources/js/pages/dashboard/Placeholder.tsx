import { Head, usePage } from '@/lib/next-compat';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import DashboardPageBanner from '../../components/dashboard/DashboardPageBanner';
import Icon, { type IconName } from '../../components/Icon';

type PlaceholderProps = {
    title: string;
};

type ManualBook = {
    role: 'Administrator' | 'Pengelola' | 'Peminjam';
    title: string;
    description: string;
    icon: IconName;
    file: string;
    downloadName: string;
};

const manualBooks: ManualBook[] = [
    {
        role: 'Administrator',
        title: 'Manual Book Admin',
        description:
            'Panduan lengkap pengelolaan data induk, pengguna, aset, transaksi, konten, dan laporan.',
        icon: 'shield-check',
        file: '/docs/fams-admin-guide.md',
        downloadName: 'Manual-Book-Admin-FAMS.md',
    },
    {
        role: 'Pengelola',
        title: 'Manual Book Pengelola',
        description:
            'Panduan operasional aset, persetujuan peminjaman, pengembalian, dan pemeliharaan.',
        icon: 'settings',
        file: '/docs/fams-manager-guide.md',
        downloadName: 'Manual-Book-Pengelola-FAMS.md',
    },
    {
        role: 'Peminjam',
        title: 'Manual Book Peminjam',
        description:
            'Panduan mencari aset, mengajukan peminjaman, memantau status, pengembalian, dan pelaporan.',
        icon: 'user',
        file: '/docs/fams-borrower-guide.md',
        downloadName: 'Manual-Book-Peminjam-FAMS.md',
    },
];

export default function Placeholder({ title }: PlaceholderProps) {
    const { auth } = usePage<{
        auth: {
            user: {
                role?: 'admin' | 'pengelola' | 'peminjam';
            } | null;
        };
    }>().props;
    const role = auth.user?.role ?? 'peminjam';
    const visibleManualBooks =
        role === 'admin'
            ? manualBooks
            : manualBooks.filter((manualBook) =>
                  role === 'pengelola'
                      ? manualBook.role === 'Pengelola'
                      : manualBook.role === 'Peminjam',
              );

    return (
        <DashboardLayout>
            <Head title={`${title || 'Manual Book'} | FAMS`} />

            <div className="space-y-6 pb-8">
                <DashboardPageBanner
                    icon="book"
                    eyebrow="Panduan Pengguna"
                    eyebrowAsLabel
                    title="Manual Book FAMS"
                    description="Unduh panduan penggunaan sesuai role Anda."
                />

                <div className="grid gap-5 lg:grid-cols-3">
                    {visibleManualBooks.map((manualBook) => (
                        <article
                            key={manualBook.role}
                            className="group flex min-h-[310px] flex-col overflow-hidden rounded-2xl border border-primary-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                        >
                            <div className="flex flex-1 flex-col p-6">
                                <div className="flex items-start justify-between gap-3">
                                    <span className="flex size-14 items-center justify-center rounded-2xl border border-primary-200 bg-primary-50 text-primary-700">
                                        <Icon
                                            name={manualBook.icon}
                                            size={24}
                                        />
                                    </span>
                                    <span className="rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-primary-700">
                                        {manualBook.role}
                                    </span>
                                </div>

                                <h2 className="mt-6 text-xl font-bold text-neutral-950">
                                    {manualBook.title}
                                </h2>
                                <p className="mt-3 text-sm leading-6 text-neutral-600">
                                    {manualBook.description}
                                </p>

                                <div className="mt-6 mb-4 flex items-center gap-2 text-xs text-neutral-500">
                                    <Icon
                                        name="file-text"
                                        size={15}
                                        className="text-primary-700"
                                    />
                                    Dokumen panduan pengguna
                                </div>

                                <a
                                    href={manualBook.file}
                                    download={manualBook.downloadName}
                                    className="mt-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-primary-600 bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700"
                                >
                                    <Icon name="download" size={17} />
                                    Unduh Manual Book
                                </a>
                            </div>
                        </article>
                    ))}
                </div>
            </div>
        </DashboardLayout>
    );
}
