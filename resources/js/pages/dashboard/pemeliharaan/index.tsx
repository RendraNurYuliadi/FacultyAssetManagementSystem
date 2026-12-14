import { useEffect, useMemo, useState } from 'react';
import DashboardLayout from '../../../components/layouts/DashboardLayout';
import AssetManagementBanner from '../../../components/dashboard/AssetManagementBanner';
import DashboardMetricGrid from '../../../components/dashboard/DashboardMetricGrid';
import MaintenanceDetails, {
    type MaintenanceComplaint,
} from '../../../components/dashboard/MaintenanceDetails';
import AssetClassificationBadge from '../../../components/dashboard/AssetClassificationBadge';
import FallbackImage from '../../../components/FallbackImage';
import StatusBadge from '../../../components/dashboard/StatusBadge';
import Icon from '../../../components/Icon';
import { usePage } from '../../../lib/next-compat';
import {
    managementErrorMessage,
    managementRequest,
} from '../../../lib/management-client';

type ComplaintStatus = 'Menunggu' | 'Diproses' | 'Selesai' | 'Ditolak';
type ComplaintPriority = 'Rendah' | 'Sedang' | 'Darurat';

type Complaint = MaintenanceComplaint & {
    id: string;
    status: ComplaintStatus;
    priority: ComplaintPriority;
    sourceReturnAssetKey?: string;
};

type ComplaintResponse = {
    complaints: Complaint[];
    canManage: boolean;
};

const inputClass =
    'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-500 focus:ring-2 focus:ring-neutral-100';

function formatDate(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value || '-';
    return date.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

export default function DataPemeliharaan() {
    const { auth } = usePage<{
        auth: { user: { role: string } | null };
    }>().props;
    const isAdmin = auth.user?.role.trim().toLowerCase() === 'admin';
    const [complaints, setComplaints] = useState<Complaint[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [canManage, setCanManage] = useState(false);
    const [reloadKey, setReloadKey] = useState(0);
    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState<Complaint | null>(null);
    const [monitorOnly, setMonitorOnly] = useState(false);
    const [progressNote, setProgressNote] = useState('');
    const [confirmRepair, setConfirmRepair] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    useEffect(() => {
        let active = true;
        setLoading(true);
        setLoadError('');
        managementRequest<ComplaintResponse>('/api/complaints')
            .then((result) => {
                if (!active) return;
                setComplaints(result.complaints);
                setCanManage(result.canManage);
                const params = new URLSearchParams(window.location.search);
                const complaintId = params.get('complaintId');
                if (complaintId) {
                    const target = result.complaints.find(
                        (complaint) => complaint.id === complaintId,
                    );
                    if (result.canManage && target) {
                        if (params.get('mode') === 'monitor') {
                            openMonitorCase(target);
                        } else if (target.status === 'Diproses') {
                            openCase(target);
                        }
                    }

                    params.delete('complaintId');
                    params.delete('mode');
                    const query = params.toString();
                    window.history.replaceState(
                        window.history.state,
                        '',
                        `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`,
                    );
                }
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

    useEffect(() => {
        if (!selected) return;

        const previousOverflow = document.body.style.overflow;
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setSelected(null);
                setMonitorOnly(false);
            }
        };

        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', closeOnEscape);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', closeOnEscape);
        };
    }, [selected]);

    const activeCases = useMemo(() => {
        const keyword = search.trim().toLowerCase();
        return complaints.filter(
            (complaint) =>
                complaint.status === 'Diproses' &&
                [
                    complaint.code,
                    complaint.title,
                    complaint.assetName,
                    complaint.assetCode,
                    complaint.reporter,
                    complaint.location,
                    complaint.maintenanceSchedule?.technician ?? '',
                ]
                    .join(' ')
                    .toLowerCase()
                    .includes(keyword),
        );
    }, [complaints, search]);
    const activeCaseCount = (complaint: Complaint) =>
        complaint.status === 'Diproses';

    function openCase(complaint: Complaint) {
        setSelected(complaint);
        setMonitorOnly(false);
        setProgressNote('');
        setConfirmRepair(false);
        setError('');
    }

    function openMonitorCase(complaint: Complaint) {
        setSelected(complaint);
        setMonitorOnly(true);
        setProgressNote('');
        setConfirmRepair(false);
        setError('');
    }

    function closeCase() {
        setSelected(null);
        setMonitorOnly(false);
    }

    async function updateCase(status: 'Diproses' | 'Selesai') {
        if (!selected || monitorOnly) return;
        if (progressNote.trim().length < 5) {
            setError('Catatan progres minimal 5 karakter.');
            return;
        }
        if (status === 'Selesai' && !confirmRepair) {
            setError('Konfirmasikan kondisi aset sudah Baik.');
            return;
        }
        setSaving(true);
        setError('');
        try {
            const result = await managementRequest<{
                complaint: Complaint;
            }>(`/api/complaints/${encodeURIComponent(selected.id)}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    status,
                    followUp: progressNote,
                    ...(status === 'Selesai' ? { condition: 'Baik' } : {}),
                }),
            });
            setComplaints((previous) =>
                previous.map((complaint) =>
                    complaint.id === result.complaint.id
                        ? result.complaint
                        : complaint,
                ),
            );
            setNotice(
                status === 'Selesai'
                    ? `${result.complaint.assetName} selesai diperbaiki dan kembali tersedia.`
                    : `Progres ${result.complaint.code} berhasil diperbarui.`,
            );
            if (status === 'Selesai') {
                setSelected(null);
            } else {
                setSelected(result.complaint);
                setProgressNote('');
            }
            setConfirmRepair(false);
        } catch (cause) {
            setError(managementErrorMessage(cause));
        } finally {
            setSaving(false);
        }
    }

    const metrics = [
        {
            label: 'Dalam Maintenance',
            value: complaints.filter(activeCaseCount).length,
            icon: 'wrench' as const,
            description: 'Masih ditangani',
        },
        {
            label: 'Belum Dijadwalkan',
            value: complaints.filter(
                (item) =>
                    activeCaseCount(item) &&
                    !item.maintenanceSchedule,
            ).length,
            icon: 'calendar' as const,
            description: 'Perlu jadwal kerja',
        },
        {
            label: 'Prioritas Darurat',
            value: complaints.filter(
                (item) =>
                    activeCaseCount(item) &&
                    item.priority === 'Darurat',
            ).length,
            icon: 'alert-circle' as const,
            description: 'Butuh prioritas',
        },
    ];

    return (
        <DashboardLayout>
            <div className="w-full min-w-0 space-y-6">
                <AssetManagementBanner
                    title="Data Pemeliharaan."
                    description="Pantau aset yang pengajuan pemeliharaannya telah disetujui dan sedang berstatus Maintenance."
                    contextLabel="Tindak lanjut maintenance"
                    icon="wrench"
                    statusLabel="Aset dalam pemeliharaan"
                    metrics={[]}
                />
                <DashboardMetricGrid metrics={metrics} />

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
                {loadError && (
                    <div
                        role="alert"
                        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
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

                <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-base font-semibold text-neutral-900">
                                Daftar pekerjaan pemeliharaan
                            </h2>
                            <p className="mt-1 text-sm text-neutral-500">
                                Hanya aset yang pengajuan pemeliharaannya telah
                                disetujui tampil di sini.
                            </p>
                        </div>
                        <input
                            type="search"
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                            placeholder="Cari laporan, aset, teknisi"
                            className={`${inputClass} sm:w-72`}
                        />
                    </div>

                    {!canManage && !loading && (
                        <p
                            role="alert"
                            className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
                        >
                            Halaman pemeliharaan hanya dapat diakses pengelola
                            atau administrator.
                        </p>
                    )}
                    {loading ? (
                        <p className="py-12 text-center text-sm text-neutral-500">
                            Memuat pekerjaan pemeliharaan...
                        </p>
                    ) : canManage && activeCases.length ? (
                        <div className="mobile-two-column-card-grid mt-5 grid gap-4 xl:grid-cols-2">
                            {activeCases.map((item) => (
                                <article
                                    key={item.id}
                                    className="mobile-compact-card overflow-hidden rounded-xl border border-neutral-200"
                                >
                                    <div className="mobile-compact-card-image relative h-28 overflow-hidden bg-neutral-100 sm:h-40">
                                        <FallbackImage
                                            src={item.assetImage}
                                            fallback="asset"
                                            alt={item.assetName}
                                            className="h-full w-full object-cover"
                                        />
                                        <AssetClassificationBadge
                                            value={item.category}
                                            iconOnlyOnMobile
                                            className="absolute top-3 left-3"
                                        />
                                        <StatusBadge
                                            status="Maintenance"
                                            iconOnlyOnMobile
                                            className="absolute top-3 right-3"
                                        />
                                    </div>
                                    <div className="mobile-compact-card-content space-y-2 p-3 sm:p-4">
                                        <div className="flex flex-wrap items-start justify-between gap-3">
                                            <div>
                                                <h3 className="font-semibold text-neutral-900">
                                                    {item.assetName}
                                                </h3>
                                                <p className="mt-1 text-xs text-neutral-500">
                                                    {item.assetCode} · {item.code}
                                                </p>
                                            </div>
                                            <div className="flex flex-wrap gap-2">
                                                {item.status === 'Menunggu' && (
                                                    <StatusBadge status="Menunggu" />
                                                )}
                                                <StatusBadge status={item.priority} />
                                            </div>
                                        </div>
                                        <p className="mt-2 text-sm font-medium text-neutral-800 sm:mt-4">
                                            {item.title}
                                        </p>
                                        <p className="mt-1 line-clamp-2 text-sm text-neutral-600">
                                            {item.description}
                                        </p>
                                        <div className="mobile-card-details mt-4 grid gap-1 rounded-lg bg-neutral-50 p-2 text-[10px] sm:gap-2 sm:p-3 sm:text-sm sm:grid-cols-2">
                                            <div className="text-neutral-600">
                                                Kondisi awal:{' '}
                                                <StatusBadge
                                                    status={item.conditionAtReport}
                                                    className="align-middle"
                                                />
                                            </div>
                                            <p className="text-neutral-600">
                                                Dilaporkan:{' '}
                                                <span className="font-semibold text-neutral-800">
                                                    {formatDate(item.reportedAt)}
                                                </span>
                                            </p>
                                            <p className="text-neutral-600">
                                                Teknisi:{' '}
                                                <span className="font-semibold text-neutral-800">
                                                    {item.maintenanceSchedule
                                                        ?.technician ?? 'Belum ditentukan'}
                                                </span>
                                            </p>
                                            <p className="text-neutral-600">
                                                Jadwal:{' '}
                                                <span className="font-semibold text-neutral-800">
                                                    {item.maintenanceSchedule
                                                        ? `${formatDate(item.maintenanceSchedule.startDate)} ${item.maintenanceSchedule.startTime} – ${formatDate(item.maintenanceSchedule.endDate)} ${item.maintenanceSchedule.endTime}`
                                                        : 'Belum ditentukan'}
                                                </span>
                                            </p>
                                        </div>
                                        <div className="mobile-compact-card-actions mt-2 flex flex-wrap justify-end gap-2 sm:mt-4">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    openMonitorCase(item)
                                                }
                                                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50"
                                            >
                                                <Icon name="eye" size={14} />
                                                Pantau kondisi aset
                                            </button>
                                            {item.status === 'Diproses' ? (
                                                <button
                                                    type="button"
                                                    onClick={() => openCase(item)}
                                                    className="inline-flex items-center gap-1.5 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm font-semibold text-green-800 transition hover:bg-green-100"
                                                >
                                                    <Icon
                                                        name="refresh-cw"
                                                        size={14}
                                                    />
                                                    {isAdmin
                                                        ? 'Perbarui kondisi aset'
                                                        : 'Perbarui progres'}
                                                </button>
                                            ) : (
                                                <a
                                                    href="/dashboard/pengaduan?tab=menunggu"
                                                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800 transition hover:bg-amber-100"
                                                >
                                                    <Icon
                                                        name="clock"
                                                        size={14}
                                                    />
                                                    Buka persetujuan
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    ) : !loading && canManage ? (
                        <div className="py-14 text-center">
                            <Icon
                                name="wrench"
                                size={28}
                                className="mx-auto text-neutral-400"
                            />
                            <p className="mt-3 text-sm font-semibold text-neutral-800">
                                Tidak ada pekerjaan maintenance aktif
                            </p>
                            <p className="mt-1 text-sm text-neutral-500">
                                Setujui laporan kerusakan untuk memulai
                                pemeliharaan aset.
                            </p>
                        </div>
                    ) : null}
                </section>

                {selected && (
                    <div
                        className={`fixed inset-0 z-[120] flex items-center justify-center p-3 backdrop-blur-sm sm:p-6 ${
                            monitorOnly ? 'bg-black/60' : 'bg-black/50'
                        }`}
                        onMouseDown={(event) => {
                            if (
                                monitorOnly &&
                                event.target === event.currentTarget
                            ) {
                                closeCase();
                            }
                        }}
                    >
                        <section
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby={
                                monitorOnly
                                    ? 'maintenance-detail-title'
                                    : 'maintenance-progress-title'
                            }
                            className={
                                monitorOnly
                                    ? 'flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl'
                                    : 'max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl'
                            }
                        >
                            {monitorOnly ? (
                                <>
                                    <header className="flex shrink-0 items-center justify-between gap-4 border-b border-orange-100 bg-orange-50 px-5 py-4 sm:px-7">
                                        <div className="min-w-0">
                                            <p className="text-[10px] font-semibold uppercase tracking-wider text-orange-700">
                                                Detail riwayat pemeliharaan
                                            </p>
                                            <h2
                                                id="maintenance-detail-title"
                                                className="mt-1 truncate text-lg font-bold text-neutral-950"
                                            >
                                                {selected.assetName}
                                            </h2>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={closeCase}
                                            aria-label="Tutup detail pemeliharaan"
                                            className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 transition hover:bg-neutral-100"
                                        >
                                            <Icon name="x" size={18} />
                                        </button>
                                    </header>
                                    <div className="min-h-0 overflow-y-auto p-4 sm:p-6">
                                        <MaintenanceDetails
                                            complaint={selected}
                                        />
                                    </div>
                                    <footer className="flex shrink-0 justify-end border-t border-orange-100 bg-orange-50/50 px-4 py-3 sm:px-7">
                                        <button
                                            type="button"
                                            onClick={closeCase}
                                            className="rounded-xl border border-neutral-200 px-4 py-3 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
                                        >
                                            Tutup
                                        </button>
                                    </footer>
                                </>
                            ) : (
                                <>
                                    <div className="flex items-start justify-between border-b border-neutral-100 px-5 py-4">
                                        <div>
                                            <h2
                                                id="maintenance-progress-title"
                                                className="text-lg font-bold text-neutral-900"
                                            >
                                                {isAdmin
                                                    ? 'Perbarui Kondisi Aset'
                                                    : 'Perbarui Pemeliharaan'}
                                            </h2>
                                            <p className="mt-1 text-xs text-neutral-500">
                                                {selected.code} ·{' '}
                                                {selected.assetName}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={closeCase}
                                            className="rounded-lg px-3 py-2 text-sm text-neutral-500 hover:bg-neutral-100"
                                        >
                                            Tutup
                                        </button>
                                    </div>
                                    <div className="space-y-4 p-5">
                                        {selected.maintenanceSchedule && (
                                            <div className="rounded-xl bg-neutral-50 p-3 text-sm">
                                                <p className="font-semibold text-neutral-800">
                                                    Jadwal{' '}
                                                    {formatDate(
                                                        selected
                                                            .maintenanceSchedule
                                                            .startDate,
                                                    )}{' '}
                                                    {
                                                        selected
                                                            .maintenanceSchedule
                                                            .startTime
                                                    }
                                                    {' – '}
                                                    {formatDate(
                                                        selected
                                                            .maintenanceSchedule
                                                            .endDate,
                                                    )}{' '}
                                                    {
                                                        selected
                                                            .maintenanceSchedule
                                                            .endTime
                                                    }
                                                </p>
                                                <p className="mt-1 text-neutral-600">
                                                    Teknisi:{' '}
                                                    {
                                                        selected
                                                            .maintenanceSchedule
                                                            .technician
                                                    }
                                                </p>
                                            </div>
                                        )}
                                        <label className="block space-y-2">
                                            <span className="text-sm font-medium text-neutral-700">
                                                Catatan progres/perbaikan
                                            </span>
                                            <textarea
                                                required
                                                minLength={5}
                                                maxLength={2000}
                                                rows={4}
                                                value={progressNote}
                                                onChange={(event) =>
                                                    setProgressNote(
                                                        event.target.value,
                                                    )
                                                }
                                                className={inputClass}
                                                placeholder="Tuliskan pekerjaan yang dilakukan atau hasil perbaikan"
                                            />
                                        </label>
                                        <label className="flex items-start gap-2 text-sm text-neutral-700">
                                            <input
                                                type="checkbox"
                                                checked={confirmRepair}
                                                onChange={(event) =>
                                                    setConfirmRepair(
                                                        event.target.checked,
                                                    )
                                                }
                                                className="mt-1"
                                            />
                                            <span>
                                                Saya mengonfirmasi perbaikan
                                                tuntas. Kondisi aset akan
                                                menjadi Baik dan statusnya
                                                Tersedia.
                                            </span>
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
                                            onClick={() =>
                                                void updateCase('Diproses')
                                            }
                                            disabled={
                                                saving ||
                                                progressNote.trim().length < 5
                                            }
                                            className="rounded-xl border border-neutral-200 px-4 py-3 text-sm font-semibold text-neutral-700 disabled:opacity-50"
                                        >
                                            {saving
                                                ? 'Menyimpan...'
                                                : 'Simpan Progres'}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                void updateCase('Selesai')
                                            }
                                            disabled={
                                                saving ||
                                                progressNote.trim().length < 5 ||
                                                !confirmRepair
                                            }
                                            className="rounded-xl bg-neutral-950 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
                                        >
                                            Selesaikan: Baik &amp; Tersedia
                                        </button>
                                    </div>
                                </>
                            )}
                        </section>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
}