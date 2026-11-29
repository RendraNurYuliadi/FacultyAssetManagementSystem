'use client';

import { useState } from 'react';
import Icon, { type IconName } from '../components/Icon';

type DeviceId = 'mobile' | 'tablet' | 'desktop';

const devices: Array<{
    id: DeviceId;
    label: string;
    size: string;
    icon: IconName;
}> = [
    { id: 'mobile', label: 'Mobile', size: '390 px', icon: 'menu' },
    { id: 'tablet', label: 'Tablet', size: '768 px', icon: 'layers' },
    { id: 'desktop', label: 'Desktop', size: '1440 px', icon: 'hard-drive' },
];

const requests = [
    { code: 'PNJ-2026-042', borrower: 'Rendra Nur Yuliadi', asset: 'Proyektor Epson EB-X06', date: '29 Nov - 30 Nov 2026', quantity: '1 unit' },
    { code: 'PNJ-2026-043', borrower: 'Amelia Puji Lestari', asset: 'Kamera Canon EOS 250D', date: '30 Nov - 2 Des 2026', quantity: '1 unit' },
    { code: 'PNJ-2026-044', borrower: 'Herliana Tri Cahyanti', asset: 'Laptop Lenovo ThinkPad', date: '1 Des - 3 Des 2026', quantity: '2 unit' },
];

function MiniSidebar({ compact = false }: { compact?: boolean }) {
    const items: Array<{ icon: IconName; label: string }> = [
        { icon: 'chart', label: 'Dashboard' },
        { icon: 'box', label: 'Aset' },
        { icon: 'clipboard-list', label: 'Peminjaman' },
        { icon: 'rotate-ccw', label: 'Pengembalian' },
        { icon: 'users', label: 'Pengguna' },
    ];
    return (
        <aside className={`${compact ? 'w-[72px]' : 'w-[190px]'} shrink-0 border-r border-[#eadfd2] bg-[#fffaf5] p-3`}>
            <div className="mb-5 flex items-center gap-2">
                <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-gray-900 text-xs font-bold text-white">F</div>
                {!compact && <span className="text-xs font-bold">FAMS</span>}
            </div>
            <nav className="space-y-1" aria-label="Navigasi dashboard">
                {items.map((item, index) => (
                    <div key={item.label} className={`flex h-9 items-center ${compact ? 'justify-center' : 'gap-2 px-2.5'} rounded-lg ${index === 2 ? 'bg-primary-500 text-white' : 'text-gray-500'}`}>
                        <Icon name={item.icon} size={15} />
                        {!compact && <span className="text-[10px] font-semibold">{item.label}</span>}
                    </div>
                ))}
            </nav>
        </aside>
    );
}

function HeaderMock({ mobile = false }: { mobile?: boolean }) {
    return (
        <div className="flex h-12 shrink-0 items-center justify-between border-b border-gray-200 bg-white px-3">
            {mobile ? (
                <button type="button" className="grid size-8 place-items-center rounded-lg border border-gray-200" aria-label="Buka menu">
                    <Icon name="menu" size={16} />
                </button>
            ) : (
                <div className="text-[10px] font-semibold text-gray-500">Dashboard / Peminjaman</div>
            )}
            <div className="flex items-center gap-2">
                <button type="button" className="grid size-8 place-items-center rounded-full bg-gray-50" aria-label="Notifikasi">
                    <Icon name="bell" size={14} />
                </button>
                <div className="size-8 rounded-full bg-[#d7a87a]" />
            </div>
        </div>
    );
}

function RequestCard({ request, mobile = false }: { request: (typeof requests)[number]; mobile?: boolean }) {
    return (
        <div className="rounded-xl border border-gray-200 bg-white p-3">
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-gray-400">{request.code}</p>
                    <p className="mt-1 truncate text-xs font-bold text-gray-900">{request.borrower}</p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-yellow-200 bg-yellow-50 px-2 py-1 text-[9px] font-bold text-yellow-800">
                    <Icon name="clock" size={10} /> Menunggu
                </span>
            </div>
            <div className="mt-3 border-t border-gray-100 pt-3">
                <p className="truncate text-[11px] font-semibold text-gray-800">{request.asset}</p>
                <div className={`mt-2 ${mobile ? 'grid grid-cols-2' : 'flex'} gap-2 text-[9px] text-gray-500`}>
                    <span className="flex items-center gap-1"><Icon name="calendar-days" size={11} /> {request.date}</span>
                    <span className="flex items-center gap-1"><Icon name="package" size={11} /> {request.quantity}</span>
                </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
                <button type="button" className="min-h-9 rounded-lg border border-gray-200 text-[10px] font-bold text-gray-600">Tolak</button>
                <button type="button" className="min-h-9 rounded-lg bg-gray-900 text-[10px] font-bold text-white">Setujui</button>
            </div>
        </div>
    );
}

function MobilePreview() {
    return (
        <div className="mx-auto h-[560px] w-[390px] max-w-full overflow-hidden rounded-[24px] border-[6px] border-gray-900 bg-[#f8f6f2] shadow-[0_24px_60px_rgba(36,36,36,0.18)]">
            <div className="mx-auto h-5 w-24 rounded-b-xl bg-gray-900" />
            <HeaderMock mobile />
            <div className="h-[calc(100%-68px)] overflow-hidden p-3">
                <div className="flex items-end justify-between">
                    <div>
                        <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-primary-600">Persetujuan</p>
                        <h3 className="mt-1 text-base font-bold">Peminjaman</h3>
                    </div>
                    <button type="button" className="grid size-9 place-items-center rounded-lg border border-gray-200 bg-white" aria-label="Filter">
                        <Icon name="filter" size={15} />
                    </button>
                </div>
                <div className="mt-3 flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2">
                    <Icon name="search" size={13} />
                    <span className="text-[10px] text-gray-400">Cari peminjam atau aset...</span>
                </div>
                <div className="mt-3 space-y-2.5">
                    {requests.slice(0, 2).map((request) => <RequestCard key={request.code} request={request} mobile />)}
                </div>
            </div>
        </div>
    );
}

function TabletPreview() {
    return (
        <div className="mx-auto h-[560px] w-[768px] max-w-full overflow-hidden rounded-[20px] border-[5px] border-gray-800 bg-[#f8f6f2] shadow-[0_24px_60px_rgba(36,36,36,0.16)]">
            <HeaderMock />
            <div className="flex h-[508px]">
                <MiniSidebar compact />
                <div className="min-w-0 flex-1 p-5">
                    <div className="flex items-end justify-between">
                        <div>
                            <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-primary-600">Persetujuan</p>
                            <h3 className="mt-1 text-lg font-bold">Peminjaman Menunggu Persetujuan</h3>
                        </div>
                        <button type="button" className="min-h-9 rounded-lg bg-gray-900 px-3 text-[10px] font-bold text-white">+ Pengajuan</button>
                    </div>
                    <div className="mt-4 grid grid-cols-[1fr_180px] gap-2">
                        <div className="flex h-10 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3">
                            <Icon name="search" size={14} /><span className="text-[10px] text-gray-400">Cari peminjam atau aset...</span>
                        </div>
                        <button type="button" className="flex h-10 items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white text-[10px] font-semibold">
                            <Icon name="filter" size={14} /> Semua status
                        </button>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3">
                        {requests.slice(0, 2).map((request) => <RequestCard key={request.code} request={request} />)}
                    </div>
                </div>
            </div>
        </div>
    );
}

function DesktopPreview() {
    return (
        <div className="mx-auto h-[560px] w-[1440px] max-w-full overflow-hidden rounded-[18px] border-[5px] border-gray-800 bg-[#f8f6f2] shadow-[0_24px_60px_rgba(36,36,36,0.14)]">
            <HeaderMock />
            <div className="flex h-[508px]">
                <MiniSidebar />
                <div className="min-w-0 flex-1 p-6">
                    <div className="flex items-end justify-between">
                        <div>
                            <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-primary-600">Persetujuan</p>
                            <h3 className="mt-1 text-xl font-bold">Peminjaman Menunggu Persetujuan</h3>
                        </div>
                        <button type="button" className="min-h-10 rounded-lg bg-gray-900 px-4 text-[10px] font-bold text-white">+ Pengajuan Baru</button>
                    </div>
                    <div className="mt-5 grid grid-cols-[1fr_200px] gap-3">
                        <div className="flex h-11 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3">
                            <Icon name="search" size={15} /><span className="text-[10px] text-gray-400">Cari nama, aset, atau kode pengajuan...</span>
                        </div>
                        <button type="button" className="flex h-11 items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white text-[10px] font-semibold">
                            <Icon name="filter" size={15} /> Semua status
                        </button>
                    </div>
                    <div className="mt-4 overflow-hidden rounded-xl border border-gray-200 bg-white">
                        <div className="grid grid-cols-[1.1fr_1.5fr_1.2fr_0.8fr_0.9fr] bg-gray-50 px-4 py-3 text-[9px] font-bold uppercase tracking-[0.08em] text-gray-400">
                            <span>Peminjam</span><span>Aset</span><span>Jadwal</span><span>Status</span><span className="text-right">Aksi</span>
                        </div>
                        {requests.map((request) => (
                            <div key={request.code} className="grid grid-cols-[1.1fr_1.5fr_1.2fr_0.8fr_0.9fr] items-center border-t border-gray-100 px-4 py-3">
                                <div>
                                    <p className="text-[10px] font-bold text-gray-900">{request.borrower}</p>
                                    <p className="mt-0.5 text-[9px] text-gray-400">{request.code}</p>
                                </div>
                                <p className="pr-3 text-[10px] font-semibold text-gray-700">{request.asset}</p>
                                <p className="text-[9px] text-gray-500">{request.date}</p>
                                <span className="w-fit rounded-full border border-amber-200 bg-amber-50 px-2 py-1 text-[9px] font-bold text-amber-700">Menunggu</span>
                                <div className="flex justify-end gap-1.5">
                                    <button type="button" className="h-8 rounded-lg border border-gray-200 px-2.5 text-[9px] font-bold text-gray-600">Tolak</button>
                                    <button type="button" className="h-8 rounded-lg bg-gray-900 px-2.5 text-[9px] font-bold text-white">Setujui</button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function ResponsiveDesign() {
    const [active, setActive] = useState<DeviceId>('mobile');

    const annotations: Record<DeviceId, Array<{ title: string; text: string }> > = {
        mobile: [
            { title: '1 kolom', text: 'Daftar tabel diubah menjadi kartu vertikal agar dapat dibaca tanpa scroll horizontal.' },
            { title: 'Menu drawer', text: 'Sidebar disembunyikan dan dipanggil melalui tombol menu di header.' },
            { title: 'Aksi sentuh', text: 'Tombol Setujui dan Tolak memiliki area sentuh penuh serta berada dekat pada kartu.' },
            { title: 'Prioritas konten', text: 'Nama peminjam, aset, jadwal, status, dan tindakan ditampilkan utama.' },
        ],
        tablet: [
            { title: 'Grid adaptif', text: 'Konten menggunakan lebar 768 px dengan kartu dalam satu atau dua kolom.' },
            { title: 'Sidebar compact', text: 'Navigasi dipersempit menjadi ikon agar tidak mengurangi area kerja.' },
            { title: 'Filter tetap', text: 'Pencarian dan filter berada di atas daftar sehingga mudah dijangkau.' },
            { title: 'Informasi seimbang', text: 'Tabel disederhanakan menjadi kartu agar tetap terbaca pada layar menengah.' },
        ],
        desktop: [
            { title: '12 kolom', text: 'Ruang kerja 1440 px digunakan untuk menampilkan informasi secara bersamaan.' },
            { title: 'Sidebar penuh', text: 'Navigasi utama tetap terlihat untuk perpindahan cepat antar fitur pengelola.' },
            { title: 'Tabel ringkas', text: 'Data pengajuan ditampilkan dalam baris agar pengelola dapat memeriksa banyak pengajuan.' },
            { title: 'Aksi berdampingan', text: 'Pencarian, filter, status, dan tombol keputusan tetap terlihat dalam satu layar.' },
        ],
    };

    const selectedDevice = devices.find((device) => device.id === active) ?? devices[0];

    return (
        <main className="min-h-screen bg-[#f4f1ec] text-gray-900">
            <header className="border-b border-gray-200 bg-white">
                <div className="mx-auto flex max-w-[1180px] items-center justify-between px-5 py-4 sm:px-8">
                    <a href="/" className="flex items-center gap-3" aria-label="Kembali ke beranda FAMS">
                        <div className="grid size-10 place-items-center rounded-xl bg-gray-900 text-sm font-bold text-white">F</div>
                        <div>
                            <p className="text-sm font-bold leading-none">FAMS</p>
                            <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.16em] text-gray-400">Responsive Design</p>
                        </div>
                    </a>
                    <a href="/inclusive-design" className="hidden items-center gap-2 rounded-full border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-700 sm:flex">
                        Bukti sebelumnya <Icon name="arrow-right" size={14} />
                    </a>
                </div>
            </header>

            <section className="mx-auto max-w-[1180px] px-5 py-10 sm:px-8 sm:py-14">
                <div className="grid items-end gap-7 lg:grid-cols-[1fr_350px]">
                    <div>
                        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary-200 bg-primary-50 px-3 py-1.5 text-xs font-semibold text-primary-700">
                            <Icon name="layers" size={14} /> Soal 5 · Responsive Layout
                        </div>
                        <h1 className="max-w-[790px] text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">
                            Satu alur penting, <span className="text-primary-600">nyaman di setiap ukuran layar.</span>
                        </h1>
                        <p className="mt-5 max-w-2xl text-sm leading-7 text-gray-600">
                            Preview halaman <strong>Peminjaman – Menunggu Persetujuan</strong> pada tiga breakpoint yang menjadi acuan rancangan FAMS.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-gray-200 bg-white p-5">
                        <p className="text-xs font-bold uppercase tracking-[0.14em] text-gray-400">Halaman utama</p>
                        <p className="mt-2 text-lg font-semibold">Persetujuan Peminjaman</p>
                        <p className="mt-2 text-sm leading-6 text-gray-600">Memeriksa pengajuan, memahami status, dan menyetujui atau menolak aset.</p>
                    </div>
                </div>

                <div className="mt-9 flex gap-2 overflow-x-auto rounded-2xl border border-gray-200 bg-white p-2" role="tablist" aria-label="Ukuran perangkat preview">
                    {devices.map((device) => (
                        <button
                            key={device.id}
                            type="button"
                            role="tab"
                            aria-selected={active === device.id}
                            onClick={() => setActive(device.id)}
                            className={`flex min-h-14 min-w-[150px] flex-1 items-center justify-center gap-3 rounded-xl px-4 text-left transition ${
                                active === device.id ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-50'
                            }`}
                        >
                            <Icon name={device.icon} size={18} />
                            <span>
                                <span className="block text-xs font-bold">{device.label}</span>
                                <span className={`mt-0.5 block text-[10px] ${active === device.id ? 'text-white/60' : 'text-gray-400'}`}>{device.size}</span>
                            </span>
                        </button>
                    ))}
                </div>

                <article className="mt-5 overflow-hidden rounded-[28px] border border-gray-200 bg-white">
                    <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 sm:px-7">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-[0.14em] text-gray-400">Preview responsif</p>
                            <h2 className="mt-1 text-lg font-bold">{selectedDevice.label} · {selectedDevice.size}</h2>
                        </div>
                        <div className="hidden items-center gap-2 text-[10px] font-semibold text-gray-400 sm:flex">
                            <span className="size-2 rounded-full bg-success-500" /> FAMS / Persetujuan
                        </div>
                    </div>

                    <div className="bg-[#ede8df] p-4 sm:p-7">
                        <div className="overflow-x-auto pb-2">
                            {active === 'mobile' && <MobilePreview />}
                            {active === 'tablet' && <TabletPreview />}
                            {active === 'desktop' && <DesktopPreview />}
                        </div>
                    </div>

                    <div className="grid gap-px bg-gray-200 sm:grid-cols-2 lg:grid-cols-4">
                        {annotations[active].map((annotation) => (
                            <div key={annotation.title} className="bg-white p-5">
                                <p className="text-xs font-bold text-primary-700">{annotation.title}</p>
                                <p className="mt-2 text-xs leading-5 text-gray-600">{annotation.text}</p>
                            </div>
                        ))}
                    </div>
                </article>

                <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_1fr_1fr]">
                    {[
                        { label: 'Mobile', grid: '4 kolom', margin: '16 px', nav: 'Menu drawer', layout: 'Kartu vertikal' },
                        { label: 'Tablet', grid: '8 kolom', margin: '32 px', nav: 'Sidebar compact', layout: 'Kartu adaptif' },
                        { label: 'Desktop', grid: '12 kolom', margin: '80 px', nav: 'Sidebar penuh', layout: 'Tabel / kartu horizontal' },
                    ].map((item) => (
                        <div key={item.label} className="rounded-2xl border border-gray-200 bg-white p-5">
                            <p className="text-sm font-bold">{item.label}</p>
                            <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                                <dt className="text-gray-400">Grid</dt><dd className="text-right font-semibold">{item.grid}</dd>
                                <dt className="text-gray-400">Margin</dt><dd className="text-right font-semibold">{item.margin}</dd>
                                <dt className="text-gray-400">Navigasi</dt><dd className="text-right font-semibold">{item.nav}</dd>
                                <dt className="text-gray-400">Konten</dt><dd className="text-right font-semibold">{item.layout}</dd>
                            </dl>
                        </div>
                    ))}
                </div>

                <footer className="mt-8 flex flex-col gap-4 border-t border-gray-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
                    <p className="max-w-2xl text-sm leading-6 text-gray-600">
                        Layout berubah untuk menjaga tugas utama: pengelola tetap dapat memeriksa pengajuan dan mengambil keputusan persetujuan pada setiap perangkat.
                    </p>
                    <button type="button" onClick={() => window.print()} className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-900">
                        <Icon name="file-text" size={17} /> Cetak / simpan PDF
                    </button>
                </footer>
            </section>
        </main>
    );
}
