import { useEffect, useMemo, useState, type FormEvent } from 'react';
import DashboardLayout from '../../../components/layouts/DashboardLayout';
import AssetManagementBanner from '../../../components/dashboard/AssetManagementBanner';
import StatusBadge from '../../../components/dashboard/StatusBadge';
import Icon from '../../../components/Icon';
import {
    managementErrorMessage,
    managementRequest,
} from '../../../lib/management-client';

type ComplaintStatus = 'Menunggu' | 'Diproses' | 'Selesai' | 'Ditolak';
type ComplaintPriority = 'Rendah' | 'Sedang' | 'Tinggi' | 'Darurat';

type ComplaintHistoryEvent = {
    status: ComplaintStatus;
    action: string;
    note: string;
    actor: string;
    date: string;
};

type MaintenanceSchedule = {
    date: string;
    startTime: string;
    endTime: string;
    technician: string;
    notes: string;
    updatedAt: string;
};

type Complaint = {
    id: string;
    code: string;
    reporter: string;
    reporterId: string;
    assetId: string;
    assetCode: string;
    assetName: string;
    category: string;
    location: string;
    conditionAtReport: 'Rusak Ringan' | 'Rusak Berat';
    priority: ComplaintPriority;
    status: ComplaintStatus;
    title: string;
    description: string;
    reportedAt: string;
    updatedAt: string;
    handler: string;
    followUp: string;
    maintenanceSchedule?: MaintenanceSchedule | null;
    history: ComplaintHistoryEvent[];
};

type ReportableAsset = {
    id: string;
    code: string;
    name: string;
    category: string;
    condition: 'Rusak Ringan' | 'Rusak Berat';
};

type ComplaintResponse = {
    complaints: Complaint[];
    reportableAssets: ReportableAsset[];
    canManage: boolean;
};

type ReportForm = {
    assetId: string;
    title: string;
    description: string;
    priority: ComplaintPriority;
};

const pageSize = 8;
const inputClass =
    'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-500 focus:ring-2 focus:ring-neutral-100';
const emptyForm: ReportForm = {
    assetId: '',
    title: '',
    description: '',
    priority: 'Sedang',
};

function formatDate(value: string) {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

function formatDateTime(value: string) {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export default function PengaduanIndex() {
    const [complaints, setComplaints] = useState<Complaint[]>([]);
    const [reportableAssets, setReportableAssets] = useState<ReportableAsset[]>(
        [],
    );
    const [canManage, setCanManage] = useState(false);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('Semua');
    const [page, setPage] = useState(1);
    const [showReportForm, setShowReportForm] = useState(false);
    const [reportForm, setReportForm] = useState<ReportForm>(emptyForm);
    const [savingReport, setSavingReport] = useState(false);
    const [selectedComplaint, setSelectedComplaint] =
        useState<Complaint | null>(null);
    const [reviewNote, setReviewNote] = useState('');
    const [confirmRepair, setConfirmRepair] = useState(false);
    const [savingReview, setSavingReview] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    useEffect(() => {
        let active = true;
        setLoading(true);
        setLoadError('');

        managementRequest<ComplaintResponse>('/api/complaints')
            .then((result) => {
                if (!active) return;
                if (
                    !Array.isArray(result.complaints) ||
                    !Array.isArray(result.reportableAssets)
                ) {
                    throw new Error('Data pengaduan tidak valid.');
                }
                setComplaints(result.complaints);
                setReportableAssets(result.reportableAssets);
                setCanManage(result.canManage);
            })
            .catch((cause: unknown) => {
                if (active) setLoadError(managementErrorMessage(cause));
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [reloadKey]);

    const filteredComplaints = useMemo(() => {
        const keyword = search.trim().toLowerCase();
        return complaints.filter((complaint) => {
            const matchesSearch = [
                complaint.code,
                complaint.reporter,
                complaint.assetName,
                complaint.assetCode,
                complaint.title,
                complaint.location,
            ]
                .join(' ')
                .toLowerCase()
                .includes(keyword);
            return (
                matchesSearch &&
                (statusFilter === 'Semua' ||
                    complaint.status === statusFilter)
            );
        });
    }, [complaints, search, statusFilter]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredComplaints.length / pageSize),
    );
    const currentPage = Math.min(page, totalPages);
    const visibleComplaints = filteredComplaints.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize,
    );

    function closeReportForm() {
        setShowReportForm(false);
        setReportForm(emptyForm);
        setError('');
    }

    async function submitReport(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError('');
        setNotice('');
        setSavingReport(true);
        try {
            const result = await managementRequest<{
                complaint: Complaint;
            }>('/api/complaints', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(reportForm),
            });
            setComplaints((previous) => [
                result.complaint,
                ...previous,
            ]);
            closeReportForm();
            setSearch('');
            setStatusFilter('Semua');
            setPage(1);
            setNotice(
                `Laporan ${result.complaint.code} berhasil dikirim dan menunggu pemeriksaan.`,
            );
        } catch (cause) {
            setError(managementErrorMessage(cause));
        } finally {
            setSavingReport(false);
        }
    }

    function openComplaint(complaint: Complaint) {
        setSelectedComplaint(complaint);
        setReviewNote('');
        setConfirmRepair(false);
        setError('');
    }

    async function saveDecision(
        status: 'Diproses' | 'Ditolak' | 'Selesai',
    ) {
        if (!selectedComplaint) return;
        const isApproval =
            selectedComplaint.status === 'Menunggu' &&
            status === 'Diproses';
        if (status === 'Selesai' && !confirmRepair) {
            setError(
                'Konfirmasikan bahwa aset sudah diperbaiki dan kondisinya Baik.',
            );
            return;
        }

        setError('');
        setSavingReview(true);
        try {
            const result = await managementRequest<{
                complaint: Complaint;
            }>(
                `/api/complaints/${encodeURIComponent(selectedComplaint.id)}`,
                {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        status,
                        followUp: reviewNote,
                        ...(status === 'Selesai'
                            ? { condition: 'Baik' }
                            : {}),
                    }),
                },
            );
            setComplaints((previous) =>
                previous.map((complaint) =>
                    complaint.id === result.complaint.id
                        ? result.complaint
                        : complaint,
                ),
            );
            setSelectedComplaint(result.complaint);
            setReviewNote('');
            setConfirmRepair(false);
            setNotice(
                isApproval
                    ? 'Laporan disetujui. Status aset sekarang Maintenance.'
                    : status === 'Diproses'
                      ? 'Catatan progres pemeliharaan berhasil disimpan.'
                    : status === 'Ditolak'
                      ? 'Laporan ditolak; status aset tidak berubah.'
                      : 'Perbaikan selesai. Kondisi aset Baik dan statusnya Tersedia.',
            );
        } catch (cause) {
            setError(managementErrorMessage(cause));
        } finally {
            setSavingReview(false);
        }
    }

    const metrics = [
        {
            label: 'Total laporan',
            value: complaints.length,
            icon: 'clipboard-list' as const,
        },
        {
            label: 'Menunggu',
            value: complaints.filter((item) => item.status === 'Menunggu')
                .length,
            icon: 'clock' as const,
        },
        {
            label: 'Maintenance',
            value: complaints.filter((item) => item.status === 'Diproses')
                .length,
            icon: 'wrench' as const,
        },
        {
            label: 'Selesai',
            value: complaints.filter((item) => item.status === 'Selesai')
                .length,
            icon: 'check-circle' as const,
        },
    ];

    return (
        <DashboardLayout>
            <div className="space-y-6 p-4 md:p-6">
                <AssetManagementBanner
                    title="Laporan Kerusakan."
                    description="Laporkan aset yang mengalami kerusakan dan pantau tindak lanjut pengelola."
                    contextLabel="Pengaduan aset"
                    icon="clipboard-list"
                    statusLabel="Alur laporan kerusakan"
                    metrics={metrics}
                />

                <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
                    <h2 className="text-sm font-semibold text-neutral-900">
                        Alur Pengaduan
                    </h2>
                    <ol className="mt-4 grid gap-3 md:grid-cols-4">
                        {[
                            ['1', 'Laporkan', 'Pilih aset Rusak Ringan/Berat.'],
                            ['2', 'Menunggu', 'Pengelola memeriksa laporan.'],
                            [
                                '3',
                                'Maintenance',
                                'Jika disetujui, aset masuk perawatan.',
                            ],
                            [
                                '4',
                                'Tersedia',
                                'Setelah diperbaiki dan kondisi Baik dikonfirmasi.',
                            ],
                        ].map(([step, title, description]) => (
                            <li
                                key={step}
                                className="flex gap-3 rounded-xl bg-neutral-50 p-3"
                            >
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-xs font-bold text-white">
                                    {step}
                                </span>
                                <span>
                                    <span className="block text-sm font-semibold text-neutral-800">
                                        {title}
                                    </span>
                                    <span className="mt-1 block text-xs leading-5 text-neutral-500">
                                        {description}
                                    </span>
                                </span>
                            </li>
                        ))}
                    </ol>
                </section>

                {notice && (
                    <div
                        role="status"
                        className="flex items-start justify-between gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
                    >
                        <p>{notice}</p>
                        <button
                            type="button"
                            onClick={() => setNotice('')}
                            className="font-semibold"
                            aria-label="Tutup notifikasi"
                        >
                            Tutup
                        </button>
                    </div>
                )}
                {error && !showReportForm && (
                    <p
                        role="alert"
                        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                    >
                        {error}
                    </p>
                )}

                <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
                    <div className="flex flex-col gap-4 border-b border-neutral-100 p-5 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <h2 className="text-base font-semibold text-neutral-900">
                                {canManage
                                    ? 'Daftar laporan kerusakan'
                                    : 'Laporan saya'}
                            </h2>
                            <p className="mt-1 text-sm text-neutral-500">
                                {canManage
                                    ? 'Setujui laporan untuk memulai maintenance, atau tolak dengan alasan.'
                                    : 'Laporan yang dikirim dari akun Anda.'}
                            </p>
                        </div>
                        <div className="flex flex-col gap-3 sm:flex-row">
                            <input
                                type="search"
                                value={search}
                                onChange={(event) => {
                                    setSearch(event.target.value);
                                    setPage(1);
                                }}
                                placeholder="Cari laporan, aset, atau pelapor"
                                className={`${inputClass} sm:w-72`}
                            />
                            <select
                                value={statusFilter}
                                onChange={(event) => {
                                    setStatusFilter(event.target.value);
                                    setPage(1);
                                }}
                                className={`${inputClass} sm:w-48`}
                            >
                                <option>Semua</option>
                                <option>Menunggu</option>
                                <option>Diproses</option>
                                <option>Selesai</option>
                                <option>Ditolak</option>
                            </select>
                            <button
                                type="button"
                                onClick={() => {
                                    setError('');
                                    setShowReportForm(true);
                                }}
                                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-neutral-900 px-4 py-3 text-sm font-semibold text-white hover:bg-neutral-700"
                            >
                                <Icon name="plus" size={16} />
                                Buat Laporan
                            </button>
                        </div>
                    </div>

                    {loadError && (
                        <div
                            role="alert"
                            className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                        >
                            <p>{loadError}</p>
                            <button
                                type="button"
                                onClick={() => setReloadKey((value) => value + 1)}
                                className="mt-2 font-semibold underline"
                            >
                                Coba lagi
                            </button>
                        </div>
                    )}

                    {loading ? (
                        <p className="px-5 py-12 text-center text-sm text-neutral-500">
                            Memuat laporan kerusakan...
                        </p>
                    ) : visibleComplaints.length ? (
                        <div className="divide-y divide-neutral-100">
                            {visibleComplaints.map((complaint) => (
                                <article
                                    key={complaint.id}
                                    className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between"
                                >
                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h3 className="font-semibold text-neutral-900">
                                                {complaint.title}
                                            </h3>
                                            <StatusBadge
                                                status={complaint.status}
                                            />
                                        </div>
                                        <p className="mt-1 text-xs text-neutral-500">
                                            {complaint.code} ·{' '}
                                            {complaint.assetName} (
                                            {complaint.assetCode})
                                        </p>
                                        <p className="mt-2 line-clamp-2 text-sm text-neutral-600">
                                            {complaint.description}
                                        </p>
                                        <p className="mt-2 text-xs text-neutral-500">
                                            {canManage
                                                ? `${complaint.reporter} · `
                                                : ''}
                                            {formatDate(complaint.reportedAt)} ·
                                            Kondisi saat laporan:{' '}
                                            {complaint.conditionAtReport}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => openComplaint(complaint)}
                                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-neutral-200 px-4 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
                                    >
                                        <Icon name="eye" size={16} />
                                        {canManage &&
                                        (complaint.status === 'Menunggu' ||
                                            complaint.status === 'Diproses')
                                            ? 'Tinjau'
                                            : 'Detail'}
                                    </button>
                                </article>
                            ))}
                        </div>
                    ) : (
                        <div className="px-5 py-14 text-center">
                            <Icon
                                name="clipboard-list"
                                size={28}
                                className="mx-auto text-neutral-400"
                            />
                            <p className="mt-3 text-sm font-semibold text-neutral-800">
                                Belum ada laporan kerusakan
                            </p>
                            <p className="mt-1 text-sm text-neutral-500">
                                {canManage
                                    ? 'Laporan dari pengguna akan muncul di sini.'
                                    : 'Buat laporan jika menemukan aset dalam kondisi rusak.'}
                            </p>
                        </div>
                    )}

                    {!loading && totalPages > 1 && (
                        <div className="flex items-center justify-between border-t border-neutral-100 px-5 py-4 text-sm">
                            <span className="text-neutral-500">
                                Halaman {currentPage} dari {totalPages}
                            </span>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    disabled={currentPage === 1}
                                    onClick={() =>
                                        setPage((value) => Math.max(1, value - 1))
                                    }
                                    className="rounded-lg border border-neutral-200 px-3 py-2 font-medium text-neutral-700 disabled:opacity-40"
                                >
                                    Sebelumnya
                                </button>
                                <button
                                    type="button"
                                    disabled={currentPage === totalPages}
                                    onClick={() =>
                                        setPage((value) =>
                                            Math.min(totalPages, value + 1),
                                        )
                                    }
                                    className="rounded-lg border border-neutral-200 px-3 py-2 font-medium text-neutral-700 disabled:opacity-40"
                                >
                                    Berikutnya
                                </button>
                            </div>
                        </div>
                    )}
                </section>

                {showReportForm && (
                    <div
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-6"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                closeReportForm();
                            }
                        }}
                    >
                        <form
                            onSubmit={submitReport}
                            className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
                            aria-labelledby="create-complaint-title"
                        >
                            <div className="flex items-start justify-between border-b border-neutral-100 px-5 py-4">
                                <div>
                                    <h2
                                        id="create-complaint-title"
                                        className="text-lg font-bold text-neutral-900"
                                    >
                                        Buat Laporan Kerusakan
                                    </h2>
                                    <p className="mt-1 text-sm text-neutral-500">
                                        Pelapor diambil dari akun yang sedang masuk.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={closeReportForm}
                                    className="rounded-lg px-3 py-2 text-sm text-neutral-500 hover:bg-neutral-100"
                                    aria-label="Tutup formulir"
                                >
                                    Tutup
                                </button>
                            </div>
                            <div className="space-y-4 p-5">
                                <label className="block space-y-2">
                                    <span className="text-sm font-medium text-neutral-700">
                                        Aset rusak
                                    </span>
                                    <select
                                        required
                                        value={reportForm.assetId}
                                        onChange={(event) =>
                                            setReportForm((previous) => ({
                                                ...previous,
                                                assetId: event.target.value,
                                            }))
                                        }
                                        className={inputClass}
                                    >
                                        <option value="">Pilih aset</option>
                                        {reportableAssets.map((asset) => (
                                            <option
                                                key={asset.id}
                                                value={asset.id}
                                            >
                                                {asset.name} ({asset.code}) ·{' '}
                                                {asset.condition}
                                            </option>
                                        ))}
                                    </select>
                                    <span className="block text-xs text-neutral-500">
                                        Hanya aset Rusak Ringan atau Rusak Berat
                                        yang dapat dipilih.
                                    </span>
                                </label>
                                {reportableAssets.length === 0 && (
                                    <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                                        Saat ini tidak ada aset rusak yang dapat
                                        dilaporkan.
                                    </p>
                                )}
                                <label className="block space-y-2">
                                    <span className="text-sm font-medium text-neutral-700">
                                        Judul kerusakan
                                    </span>
                                    <input
                                        required
                                        minLength={3}
                                        maxLength={150}
                                        value={reportForm.title}
                                        onChange={(event) =>
                                            setReportForm((previous) => ({
                                                ...previous,
                                                title: event.target.value,
                                            }))
                                        }
                                        placeholder="Contoh: Layar proyektor tidak menyala"
                                        className={inputClass}
                                    />
                                </label>
                                <label className="block space-y-2">
                                    <span className="text-sm font-medium text-neutral-700">
                                        Prioritas
                                    </span>
                                    <select
                                        value={reportForm.priority}
                                        onChange={(event) =>
                                            setReportForm((previous) => ({
                                                ...previous,
                                                priority: event.target
                                                    .value as ComplaintPriority,
                                            }))
                                        }
                                        className={inputClass}
                                    >
                                        <option>Rendah</option>
                                        <option>Sedang</option>
                                        <option>Tinggi</option>
                                        <option>Darurat</option>
                                    </select>
                                </label>
                                <label className="block space-y-2">
                                    <span className="text-sm font-medium text-neutral-700">
                                        Deskripsi kerusakan
                                    </span>
                                    <textarea
                                        required
                                        minLength={5}
                                        maxLength={2000}
                                        rows={4}
                                        value={reportForm.description}
                                        onChange={(event) =>
                                            setReportForm((previous) => ({
                                                ...previous,
                                                description: event.target.value,
                                            }))
                                        }
                                        placeholder="Jelaskan kerusakan dan kapan mulai terjadi"
                                        className={inputClass}
                                    />
                                </label>
                                {error && (
                                    <p
                                        role="alert"
                                        className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                                    >
                                        {error}
                                    </p>
                                )}
                            </div>
                            <div className="flex flex-col-reverse gap-2 border-t border-neutral-100 p-5 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={closeReportForm}
                                    disabled={savingReport}
                                    className="rounded-xl border border-neutral-200 px-4 py-3 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={
                                        savingReport ||
                                        reportableAssets.length === 0
                                    }
                                    className="rounded-xl bg-neutral-950 px-5 py-3 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-50"
                                >
                                    {savingReport
                                        ? 'Mengirim...'
                                        : 'Kirim Laporan'}
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {selectedComplaint && (
                    <div
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-6"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setSelectedComplaint(null);
                                setError('');
                            }
                        }}
                    >
                        <section
                            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
                            aria-labelledby="complaint-detail-title"
                        >
                            <div className="flex items-start justify-between border-b border-neutral-100 px-5 py-4">
                                <div>
                                    <h2
                                        id="complaint-detail-title"
                                        className="text-lg font-bold text-neutral-900"
                                    >
                                        Detail Pengaduan
                                    </h2>
                                    <p className="mt-1 text-xs text-neutral-500">
                                        {selectedComplaint.code} ·{' '}
                                        {selectedComplaint.reporter}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedComplaint(null);
                                        setError('');
                                    }}
                                    className="rounded-lg px-3 py-2 text-sm text-neutral-500 hover:bg-neutral-100"
                                >
                                    Tutup
                                </button>
                            </div>
                            <div className="space-y-5 p-5">
                                <div className="flex flex-wrap items-center gap-2">
                                    <StatusBadge
                                        status={selectedComplaint.status}
                                    />
                                    <StatusBadge
                                        status={
                                            selectedComplaint.conditionAtReport
                                        }
                                    />
                                </div>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    {[
                                        ['Aset', selectedComplaint.assetName],
                                        [
                                            'Kode aset',
                                            selectedComplaint.assetCode,
                                        ],
                                        ['Lokasi', selectedComplaint.location],
                                        [
                                            'Pelapor',
                                            `${selectedComplaint.reporter} (${selectedComplaint.reporterId})`,
                                        ],
                                    ].map(([label, value]) => (
                                        <div
                                            key={label}
                                            className="rounded-xl bg-neutral-50 p-3"
                                        >
                                            <p className="text-xs text-neutral-500">
                                                {label}
                                            </p>
                                            <p className="mt-1 text-sm font-semibold text-neutral-800">
                                                {value || '-'}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                                <div>
                                    <h3 className="text-sm font-semibold text-neutral-900">
                                        {selectedComplaint.title}
                                    </h3>
                                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-neutral-600">
                                        {selectedComplaint.description}
                                    </p>
                                </div>
                                {selectedComplaint.followUp && (
                                    <div className="rounded-xl border border-neutral-200 p-4">
                                        <h3 className="text-sm font-semibold text-neutral-900">
                                            Catatan pengelola
                                        </h3>
                                        <p className="mt-2 whitespace-pre-wrap text-sm text-neutral-600">
                                            {selectedComplaint.followUp}
                                        </p>
                                    </div>
                                )}
                                {canManage &&
                                    (selectedComplaint.status === 'Menunggu' ||
                                        selectedComplaint.status ===
                                            'Diproses') && (
                                        <div className="space-y-4 rounded-xl border border-neutral-200 p-4">
                                            <div>
                                                <h3 className="text-sm font-semibold text-neutral-900">
                                                    Tindak lanjuti laporan
                                                </h3>
                                                <p className="mt-1 text-xs leading-5 text-neutral-500">
                                                    {selectedComplaint.status ===
                                                    'Menunggu'
                                                        ? 'Setujui untuk mengubah status aset menjadi Maintenance, atau tolak dengan alasan.'
                                                        : 'Catat progres pekerjaan, lalu konfirmasi kondisi Baik setelah perbaikan selesai.'}
                                                </p>
                                            </div>
                                            <label className="block space-y-2">
                                                <span className="text-sm font-medium text-neutral-700">
                                                    Catatan tindak lanjut
                                                </span>
                                                <textarea
                                                    required
                                                    minLength={5}
                                                    maxLength={2000}
                                                    rows={3}
                                                    value={reviewNote}
                                                    onChange={(event) =>
                                                        setReviewNote(
                                                            event.target.value,
                                                        )
                                                    }
                                                    className={inputClass}
                                                    placeholder="Jelaskan keputusan atau perbaikan"
                                                />
                                            </label>
                                            {selectedComplaint.status ===
                                                'Diproses' && (
                                                <label className="flex items-start gap-2 text-sm text-neutral-700">
                                                    <input
                                                        type="checkbox"
                                                        checked={confirmRepair}
                                                        onChange={(event) =>
                                                            setConfirmRepair(
                                                                event.target
                                                                    .checked,
                                                            )
                                                        }
                                                        className="mt-1"
                                                    />
                                                    <span>
                                                        Perbaikan selesai dan
                                                        kondisi aset sudah Baik.
                                                    </span>
                                                </label>
                                            )}
                                            {error && (
                                                <p
                                                    role="alert"
                                                    className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                                                >
                                                    {error}
                                                </p>
                                            )}
                                            <div className="flex flex-wrap justify-end gap-2">
                                                {selectedComplaint.status ===
                                                    'Menunggu' && (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                void saveDecision(
                                                                    'Ditolak',
                                                                )
                                                            }
                                                            disabled={
                                                                savingReview ||
                                                                reviewNote.trim()
                                                                    .length < 5
                                                            }
                                                            className="rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 disabled:opacity-50"
                                                        >
                                                            Tolak
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                void saveDecision(
                                                                    'Diproses',
                                                                )
                                                            }
                                                            disabled={
                                                                savingReview ||
                                                                reviewNote.trim()
                                                                    .length < 5
                                                            }
                                                            className="rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                                                        >
                                                            Setujui &amp; mulai
                                                            maintenance
                                                        </button>
                                                    </>
                                                )}
                                                {selectedComplaint.status ===
                                                    'Diproses' && (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                void saveDecision(
                                                                    'Diproses',
                                                                )
                                                            }
                                                            disabled={
                                                                savingReview ||
                                                                reviewNote.trim()
                                                                    .length < 5
                                                            }
                                                            className="rounded-lg border border-neutral-200 px-4 py-2.5 text-sm font-semibold text-neutral-700 disabled:opacity-50"
                                                        >
                                                            Simpan progres
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                void saveDecision(
                                                                    'Selesai',
                                                                )
                                                            }
                                                            disabled={
                                                                savingReview ||
                                                                reviewNote.trim()
                                                                    .length < 5 ||
                                                                !confirmRepair
                                                            }
                                                            className="rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                                                        >
                                                            Selesaikan perbaikan
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                <div>
                                    <h3 className="text-sm font-semibold text-neutral-900">
                                        Riwayat aktivitas
                                    </h3>
                                    <ol className="mt-3 space-y-3">
                                        {selectedComplaint.history.map(
                                            (event, index) => (
                                                <li
                                                    key={`${event.date}-${index}`}
                                                    className="flex gap-3"
                                                >
                                                    <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-neutral-400" />
                                                    <div>
                                                        <p className="text-sm font-semibold text-neutral-800">
                                                            {event.action}
                                                        </p>
                                                        <p className="mt-1 text-xs text-neutral-500">
                                                            {event.actor} ·{' '}
                                                            {formatDateTime(
                                                                event.date,
                                                            )}
                                                        </p>
                                                        <p className="mt-1 text-sm text-neutral-600">
                                                            {event.note}
                                                        </p>
                                                    </div>
                                                </li>
                                            ),
                                        )}
                                    </ol>
                                </div>
                            </div>
                            <div className="border-t border-neutral-100 p-5 text-right">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedComplaint(null);
                                        setError('');
                                    }}
                                    disabled={savingReview}
                                    className="rounded-xl border border-neutral-200 px-4 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
                                >
                                    Tutup
                                </button>
                            </div>
                        </section>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
}
