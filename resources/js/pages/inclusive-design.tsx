'use client';

import { useState } from 'react';
import Icon, { type IconName } from '../components/Icon';

type EvidenceId = 'status' | 'rfid' | 'form';

const evidence: Array<{
    id: EvidenceId;
    number: string;
    title: string;
    shortTitle: string;
    icon: IconName;
    problem: string;
    solution: string;
    users: string[];
    benefit: string;
}> = [
    {
        id: 'status' as EvidenceId,
        number: '01',
        title: 'Status tidak bergantung pada warna',
        shortTitle: 'Status aksesibel',
        icon: 'eye',
        problem: 'Badge berwarna hanya dapat membedakan status bagi pengguna yang mengenali warna.',
        solution: 'Tambahkan ikon dan teks pada setiap badge status.',
        users: ['Pengguna buta warna', 'Pengguna di layar berkualitas rendah', 'Pengguna dalam pencahayaan minim'],
        benefit: 'Semua pengguna dapat memahami status aset dengan cepat tanpa menebak makna warna.',
    },
    {
        id: 'rfid' as EvidenceId,
        number: '02',
        title: 'Alternatif interaksi RFID',
        shortTitle: 'Alternatif RFID',
        icon: 'rfid',
        problem: 'Ketergantungan pada pemindai dapat menghambat proses jika perangkat atau gerakan pengguna bermasalah.',
        solution: 'Sediakan pencarian aset manual serta indikator dan pesan kegagalan pemindaian.',
        users: ['Pengguna dengan keterbatasan gerak', 'Staf saat perangkat bermasalah', 'Pengguna dengan tag RFID rusak'],
        benefit: 'Fleksibilitas interaksi memastikan proses peminjaman tetap dapat diselesaikan dalam berbagai kondisi.',
    },
    {
        id: 'form' as EvidenceId,
        number: '03',
        title: 'Formulir sederhana dan jelas',
        shortTitle: 'Formulir jelas',
        icon: 'clipboard-list',
        problem: 'Istilah teknis dan pesan kesalahan yang samar menyulitkan pengguna baru.',
        solution: 'Gunakan bahasa sederhana, label jelas, contoh isi, dan validasi dekat kolom.',
        users: ['Pengguna baru', 'Mahasiswa/organisasi mahasiswa', 'Pengguna dengan pemahaman teknologi beragam'],
        benefit: 'Alur pengajuan menjadi lebih mudah, cepat, dan meminimalkan kesalahan bagi semua pengguna.',
    },
];

function StatusPreview() {
    return (
        <div className="rounded-[20px] border border-gray-200 bg-white p-5 shadow-[0_18px_50px_rgba(42,31,20,0.08)]">
            <div className="mb-5 flex items-center justify-between">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gray-400">Peminjaman</p>
                    <h3 className="mt-1 text-lg font-semibold text-gray-900">Daftar aset</h3>
                </div>
                <button type="button" className="grid size-10 place-items-center rounded-full border border-gray-200 text-gray-600" aria-label="Filter peminjaman">
                    <Icon name="filter" size={18} />
                </button>
            </div>
            <div className="space-y-3">
                {[
                    { icon: 'check-circle' as const, label: 'Disetujui', detail: 'Proyektor Epson', cls: 'border-green-200 bg-green-50 text-green-700' },
                    { icon: 'clock' as const, label: 'Menunggu', detail: 'Laptop ASUS', cls: 'border-yellow-200 bg-yellow-50 text-yellow-800' },
                    { icon: 'x-circle' as const, label: 'Ditolak', detail: 'Kamera Sony', cls: 'border-red-200 bg-red-50 text-red-700' },
                ].map((item) => (
                    <div key={item.label} className="flex items-center justify-between rounded-xl border border-gray-100 px-4 py-3">
                        <div className="flex items-center gap-3">
                            <div className="size-10 rounded-lg bg-gray-100" />
                            <div>
                                <p className="text-sm font-semibold text-gray-900">{item.detail}</p>
                                <p className="mt-0.5 text-xs text-gray-500">AST-{item.label === 'Disetujui' ? '1042' : item.label === 'Menunggu' ? '1088' : '1121'}</p>
                            </div>
                        </div>
                        <span className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${item.cls}`}>
                            <Icon name={item.icon} size={14} />
                            {item.label}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}

function RfidPreview() {
    const [manual, setManual] = useState(false);

    return (
        <div className="rounded-[20px] border border-gray-200 bg-white p-5 shadow-[0_18px_50px_rgba(42,31,20,0.08)]">
            <div className="mb-5">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gray-400">Pengembalian aset</p>
                <h3 className="mt-1 text-lg font-semibold text-gray-900">Identifikasi aset</h3>
            </div>
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-gray-100 p-1">
                <button type="button" onClick={() => setManual(false)} className={`flex min-h-11 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition ${!manual ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}>
                    <Icon name="rfid" size={17} /> Pindai RFID
                </button>
                <button type="button" onClick={() => setManual(true)} className={`flex min-h-11 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition ${manual ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}>
                    <Icon name="search" size={17} /> Cari manual
                </button>
            </div>
            {manual ? (
                <div className="mt-4">
                    <label className="text-xs font-semibold text-gray-700" htmlFor="asset-code">Kode atau nama aset</label>
                    <div className="mt-2 flex gap-2">
                        <input id="asset-code" defaultValue="AST-" className="min-h-11 min-w-0 flex-1 rounded-lg border border-gray-300 px-3 text-sm" />
                        <button type="button" className="min-h-11 rounded-lg bg-gray-900 px-4 text-sm font-semibold text-white">Cari</button>
                    </div>
                </div>
            ) : (
                <div className="mt-4 rounded-xl border border-dashed border-gray-300 px-4 py-7 text-center">
                    <div className="mx-auto grid size-12 place-items-center rounded-full bg-primary-50 text-primary-600">
                        <Icon name="rfid" size={24} />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-gray-900">Dekatkan tag RFID</p>
                    <p className="mt-1 text-xs text-gray-500">Menunggu sinyal dari perangkat...</p>
                </div>
            )}
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
                <Icon name="alert-circle" size={16} className="shrink-0" />
                <span><strong>Tag tidak terbaca.</strong> Gunakan pencarian manual atau coba pindai kembali.</span>
            </div>
        </div>
    );
}

function FormPreview() {
    return (
        <div className="rounded-[20px] border border-gray-200 bg-white p-5 shadow-[0_18px_50px_rgba(42,31,20,0.08)]">
            <div className="mb-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gray-400">Langkah 2 dari 3</p>
                <h3 className="mt-1 text-lg font-semibold text-gray-900">Jadwal penggunaan</h3>
            </div>
            <div className="mb-4 flex gap-1.5" aria-label="Progres formulir">
                <span className="h-1.5 flex-1 rounded-full bg-primary-500" />
                <span className="h-1.5 flex-1 rounded-full bg-primary-500" />
                <span className="h-1.5 flex-1 rounded-full bg-gray-200" />
            </div>
            <div className="space-y-3">
                <div>
                    <label htmlFor="start-date" className="text-xs font-semibold text-gray-700">Tanggal mulai</label>
                    <input id="start-date" type="text" defaultValue="29 Nov 2026" className="mt-1.5 min-h-11 w-full rounded-lg border border-gray-300 px-3 text-sm" />
                </div>
                <div>
                    <label htmlFor="return-date" className="text-xs font-semibold text-gray-700">Tanggal pengembalian <span className="text-red-600">*</span></label>
                    <input id="return-date" type="text" aria-invalid="true" aria-describedby="return-error" className="mt-1.5 min-h-11 w-full rounded-lg border-2 border-red-400 px-3 text-sm" />
                    <p id="return-error" className="mt-1.5 flex items-center gap-1 text-xs font-medium text-red-600">
                        <Icon name="alert-circle" size={14} /> Tanggal pengembalian wajib diisi
                    </p>
                </div>
            </div>
            <button type="button" className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-gray-900 text-sm font-semibold text-white">
                Lanjut <Icon name="arrow-right" size={17} />
            </button>
        </div>
    );
}

export default function InclusiveDesign() {
    const [active, setActive] = useState<EvidenceId>('status');
    const selected = evidence.find((item) => item.id === active) ?? evidence[0];

    return (
        <main className="min-h-screen bg-[#f8f6f2] text-gray-900">
            <header className="border-b border-gray-200 bg-white">
                <div className="mx-auto flex max-w-[1180px] items-center justify-between px-5 py-4 sm:px-8">
                    <a href="/" className="flex items-center gap-3" aria-label="Kembali ke beranda FAMS">
                        <div className="grid size-10 place-items-center rounded-xl bg-gray-900 text-sm font-bold text-white">F</div>
                        <div>
                            <p className="text-sm font-bold leading-none">FAMS</p>
                            <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.16em] text-gray-400">Inclusive Design</p>
                        </div>
                    </a>
                    <a href="/" className="hidden items-center gap-2 rounded-full border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 sm:flex">
                        <Icon name="arrow-left" size={15} /> Beranda
                    </a>
                </div>
            </header>

            <section className="mx-auto max-w-[1180px] px-5 py-10 sm:px-8 sm:py-14">
                <div className="grid items-end gap-8 lg:grid-cols-[1fr_340px]">
                    <div>
                        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary-200 bg-primary-50 px-3 py-1.5 text-xs font-semibold text-primary-700">
                            <Icon name="users" size={14} /> Soal 4 · Implementasi Inclusive Design
                        </div>
                        <h1 className="max-w-[820px] text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">
                            Desain untuk satu kebutuhan, <span className="text-primary-600">bermanfaat untuk banyak pengguna.</span>
                        </h1>
                    </div>
                    <div className="rounded-2xl border border-gray-200 bg-white p-5">
                        <p className="text-xs font-bold uppercase tracking-[0.14em] text-gray-400">Prinsip utama</p>
                        <p className="mt-2 text-lg font-semibold leading-snug">Solve for One, Extend to Many</p>
                        <p className="mt-2 text-sm leading-6 text-gray-600">Solusi yang mengatasi hambatan tertentu juga meningkatkan pengalaman seluruh pengguna FAMS.</p>
                    </div>
                </div>

                <div className="mt-10 grid gap-3 sm:grid-cols-3" role="tablist" aria-label="Bukti perbaikan desain">
                    {evidence.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            role="tab"
                            aria-selected={active === item.id}
                            onClick={() => setActive(item.id)}
                            className={`flex min-h-[82px] items-center gap-3 rounded-2xl border p-4 text-left transition ${
                                active === item.id
                                    ? 'border-gray-900 bg-gray-900 text-white shadow-lg'
                                    : 'border-gray-200 bg-white text-gray-900 hover:border-gray-400'
                            }`}
                        >
                            <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${active === item.id ? 'bg-white/10' : 'bg-primary-50 text-primary-600'}`}>
                                <Icon name={item.icon} size={21} />
                            </span>
                            <span>
                                <span className={`block text-[10px] font-bold tracking-[0.16em] ${active === item.id ? 'text-white/50' : 'text-gray-400'}`}>BUKTI {item.number}</span>
                                <span className="mt-1 block text-sm font-semibold">{item.shortTitle}</span>
                            </span>
                        </button>
                    ))}
                </div>

                <article className="mt-5 overflow-hidden rounded-[28px] border border-gray-200 bg-white">
                    <div className="grid lg:grid-cols-[minmax(0,1.05fr)_minmax(360px,0.95fr)]">
                        <div className="order-2 border-t border-gray-200 p-6 sm:p-8 lg:order-1 lg:border-r lg:border-t-0">
                            <div className="mb-7 flex items-center gap-3">
                                <span className="grid size-9 place-items-center rounded-full bg-gray-900 text-xs font-bold text-white">{selected.number}</span>
                                <p className="text-xs font-bold uppercase tracking-[0.16em] text-gray-400">Usulan perbaikan</p>
                            </div>
                            <h2 className="text-2xl font-bold leading-tight sm:text-3xl">{selected.title}</h2>

                            <div className="mt-7 space-y-5">
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-red-600">Permasalahan</p>
                                    <p className="mt-2 text-sm leading-6 text-gray-600">{selected.problem}</p>
                                </div>
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-primary-700">Perbaikan</p>
                                    <p className="mt-2 text-sm leading-6 text-gray-600">{selected.solution}</p>
                                </div>
                            </div>

                            <div className="mt-7 rounded-2xl bg-gray-900 p-5 text-white">
                                <p className="text-xs font-bold uppercase tracking-[0.12em] text-white/50">Manfaat lebih luas</p>
                                <p className="mt-2 text-sm leading-6 text-white/90">{selected.benefit}</p>
                            </div>

                            <div className="mt-7">
                                <p className="text-xs font-bold uppercase tracking-[0.12em] text-gray-400">Pengguna yang mendapat manfaat</p>
                                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                                    {selected.users.map((user) => (
                                        <li key={user} className="flex items-start gap-2 text-sm text-gray-700">
                                            <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-success-50 text-green-700">
                                                <Icon name="check" size={12} />
                                            </span>
                                            {user}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>

                        <div className="order-1 min-h-[410px] bg-[#f2eee7] p-5 sm:p-8 lg:order-2">
                            <div className="mb-4 flex items-center justify-between">
                                <p className="text-xs font-bold uppercase tracking-[0.14em] text-gray-500">Ilustrasi pada FAMS</p>
                                <span className="rounded-full border border-gray-300 bg-white px-2.5 py-1 text-[10px] font-bold text-gray-500">PREVIEW</span>
                            </div>
                            {active === 'status' && <StatusPreview />}
                            {active === 'rfid' && <RfidPreview />}
                            {active === 'form' && <FormPreview />}
                        </div>
                    </div>
                </article>

                <footer className="mt-8 flex flex-col gap-4 border-t border-gray-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
                    <p className="max-w-xl text-sm leading-6 text-gray-600">
                        Ketiga perbaikan ini membuat FAMS lebih mudah dipahami, fleksibel dalam interaksi, dan dapat digunakan oleh pengguna dengan kebutuhan beragam.
                    </p>
                    <button type="button" onClick={() => window.print()} className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-900 hover:bg-gray-50">
                        <Icon name="file-text" size={17} /> Cetak / simpan PDF
                    </button>
                </footer>
            </section>
        </main>
    );
}
