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

type MaintenanceSchedule = {
    date: string;
    startTime: string;
    endTime: string;
    technician: string;
    notes: string;
    updatedAt: string;
};

type MaintenanceComplaint = {
    id: string;
    code: string;
    status: ComplaintStatus;
    title: string;
    assetCode: string;
    assetName: string;
    location: string;
    reporter: string;
    priority: string;
    maintenanceSchedule?: MaintenanceSchedule | null;
};

type ScheduleResponse = {
    complaints: MaintenanceComplaint[];
};

type ScheduleForm = {
    date: string;
    startTime: string;
    endTime: string;
    technician: string;
    notes: string;
};

const inputClass =
    'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-500 focus:ring-2 focus:ring-neutral-100';

function localDateOffset(days: number) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function formatDate(value: string) {
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return value || '-';
    return date.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
    });
}

export default function JadwalPemeliharaan() {
    const [complaints, setComplaints] = useState<MaintenanceComplaint[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);
    const [search, setSearch] = useState('');
    const [selected, setSelected] =
        useState<MaintenanceComplaint | null>(null);
    const [form, setForm] = useState<ScheduleForm>({
        date: localDateOffset(1),
        startTime: '09:00',
        endTime: '10:00',
        technician: '',
        notes: '',
    });
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    useEffect(() => {
        let active = true;
        setLoading(true);
        setLoadError('');
        managementRequest<ScheduleResponse>('/api/maintenance/schedules')
            .then((result) => {
                if (!active) return;
                if (!Array.isArray(result.complaints)) {
                    throw new Error('Data jadwal pemeliharaan tidak valid.');
                }
                setComplaints(result.complaints);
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
        return complaints.filter((complaint) =>
            [
                complaint.code,
                complaint.title,
                complaint.assetName,
                complaint.assetCode,
                complaint.reporter,
                complaint.maintenanceSchedule?.technician ?? '',
            ]
                .join(' ')
                .toLowerCase()
                .includes(keyword),
        );
    }, [complaints, search]);

    const activeCases = filteredComplaints.filter(
        (complaint) => complaint.status === 'Diproses',
    );
    const unscheduledCases = activeCases.filter(
        (complaint) => !complaint.maintenanceSchedule,
    );
    const scheduledCases = filteredComplaints.filter(
        (complaint) => Boolean(complaint.maintenanceSchedule),
    );
    const metrics = [
        {
            label: 'Perlu Dijadwalkan',
            value: unscheduledCases.length,
            icon: 'calendar' as const,
        },
        {
            label: 'Terjadwal',
            value: activeCases.length - unscheduledCases.length,
            icon: 'clock' as const,
        },
        {
            label: 'Selesai',
            value: scheduledCases.filter(
                (complaint) => complaint.status === 'Selesai',
            ).length,
            icon: 'check-circle' as const,
        },
    ];

    function openScheduleForm(complaint: MaintenanceComplaint) {
        setSelected(complaint);
        setForm({
            date:
                complaint.maintenanceSchedule?.date ??
                localDateOffset(1),
            startTime:
                complaint.maintenanceSchedule?.startTime ?? '09:00',
            endTime:
                complaint.maintenanceSchedule?.endTime ?? '10:00',
            technician:
                complaint.maintenanceSchedule?.technician ?? '',
            notes: complaint.maintenanceSchedule?.notes ?? '',
        });
        setError('');
    }

    function closeScheduleForm() {
        setSelected(null);
        setError('');
    }

    async function saveSchedule(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!selected) return;
        setSaving(true);
        setError('');
        try {
            const result = await managementRequest<{
                complaint: MaintenanceComplaint;
            }>('/api/maintenance/schedules', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    complaintId: selected.id,
                    ...form,
                }),
            });
            setComplaints((previous) => {
                const exists = previous.some(
                    (item) => item.id === result.complaint.id,
                );
                return exists
                    ? previous.map((item) =>
                          item.id === result.complaint.id
                              ? result.complaint
                              : item,
                      )
                    : [result.complaint, ...previous];
            });
            setNotice(
                `Jadwal pemeliharaan ${result.complaint.assetName} berhasil disimpan.`,
            );
            closeScheduleForm();
        } catch (cause) {
            setError(managementErrorMessage(cause));
        } finally {
            setSaving(false);
        }
    }

    return (
        <DashboardLayout>
            <div className="space-y-6 p-4 md:p-6">
                <AssetManagementBanner
                    title="Jadwal Pemeliharaan."
                    description="Atur tanggal, jam, dan teknisi untuk aset yang laporan kerusakannya sudah disetujui."
                    contextLabel="Perencanaan perbaikan"
                    icon="calendar"
                    statusLabel="Jadwal pekerjaan"
                    metrics={metrics}
                />

                <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-base font-semibold text-neutral-900">
                                Pekerjaan Maintenance
                            </h2>
                            <p className="mt-1 text-sm text-neutral-500">
                                Jadwal hanya dapat dibuat untuk laporan berstatus
                                Diproses dan aset berstatus Maintenance.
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

                    {notice && (
                        <div
                            role="status"
                            className="mt-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
                        >
                            {notice}
                        </div>
                    )}
                    {loadError && (
                        <div
                            role="alert"
                            className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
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
                        <p className="py-12 text-center text-sm text-neutral-500">
                            Memuat jadwal pemeliharaan...
                        </p>
                    ) : activeCases.length ? (
                        <div className="mt-5 grid gap-4 xl:grid-cols-2">
                            {activeCases.map((complaint) => (
                                <article
                                    key={complaint.id}
                                    className="rounded-xl border border-neutral-200 p-4"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div>
                                            <h3 className="font-semibold text-neutral-900">
                                                {complaint.assetName}
                                            </h3>
                                            <p className="mt-1 text-xs text-neutral-500">
                                                {complaint.assetCode} ·{' '}
                                                {complaint.code} ·{' '}
                                                {complaint.reporter}
                                            </p>
                                        </div>
                                        <StatusBadge status="Maintenance" />
                                    </div>
                                    <p className="mt-3 text-sm text-neutral-700">
                                        {complaint.title}
                                    </p>
                                    {complaint.maintenanceSchedule ? (
                                        <div className="mt-4 rounded-lg bg-neutral-50 p-3">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <p className="text-sm font-semibold text-neutral-800">
                                                    {formatDate(
                                                        complaint.maintenanceSchedule.date,
                                                    )}
                                                    {' · '}
                                                    {
                                                        complaint
                                                            .maintenanceSchedule
                                                            .startTime
                                                    }
                                                    -
                                                    {
                                                        complaint
                                                            .maintenanceSchedule
                                                            .endTime
                                                    }
                                                </p>
                                                <StatusBadge status="Terjadwal" />
                                            </div>
                                            <p className="mt-2 text-sm text-neutral-600">
                                                Teknisi:{' '}
                                                {
                                                    complaint
                                                        .maintenanceSchedule
                                                        .technician
                                                }
                                            </p>
                                            {complaint.maintenanceSchedule
                                                .notes && (
                                                <p className="mt-1 text-sm text-neutral-500">
                                                    {
                                                        complaint
                                                            .maintenanceSchedule
                                                            .notes
                                                    }
                                                </p>
                                            )}
                                        </div>
                                    ) : (
                                        <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                                            Jadwal belum ditentukan.
                                        </p>
                                    )}
                                    <div className="mt-4 flex justify-end">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                openScheduleForm(complaint)
                                            }
                                            className="rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-neutral-700"
                                        >
                                            {complaint.maintenanceSchedule
                                                ? 'Ubah jadwal'
                                                : 'Atur jadwal'}
                                        </button>
                                    </div>
                                </article>
                            ))}
                        </div>
                    ) : (
                        <div className="py-14 text-center">
                            <Icon
                                name="calendar"
                                size={28}
                                className="mx-auto text-neutral-400"
                            />
                            <p className="mt-3 text-sm font-semibold text-neutral-800">
                                Belum ada pekerjaan yang perlu dijadwalkan
                            </p>
                            <p className="mt-1 text-sm text-neutral-500">
                                Setujui laporan kerusakan terlebih dahulu agar
                                pekerjaan muncul di sini.
                            </p>
                        </div>
                    )}
                </section>

                {scheduledCases.some(
                    (complaint) => complaint.status === 'Selesai',
                ) && (
                    <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
                        <h2 className="text-base font-semibold text-neutral-900">
                            Jadwal yang sudah selesai
                        </h2>
                        <div className="mt-4 divide-y divide-neutral-100">
                            {scheduledCases
                                .filter(
                                    (complaint) =>
                                        complaint.status === 'Selesai',
                                )
                                .map((complaint) => (
                                    <div
                                        key={complaint.id}
                                        className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
                                    >
                                        <div>
                                            <p className="text-sm font-semibold text-neutral-800">
                                                {complaint.assetName} ·{' '}
                                                {complaint.code}
                                            </p>
                                            <p className="mt-1 text-xs text-neutral-500">
                                                {formatDate(
                                                    complaint.maintenanceSchedule?.date ??
                                                        '',
                                                )}{' '}
                                                ·{' '}
                                                {complaint.maintenanceSchedule
                                                    ?.technician ?? '-'}
                                            </p>
                                        </div>
                                        <StatusBadge status="Selesai" />
                                    </div>
                                ))}
                        </div>
                    </section>
                )}

                {selected && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-6">
                        <form
                            onSubmit={saveSchedule}
                            className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
                            aria-labelledby="maintenance-schedule-title"
                        >
                            <div className="flex items-start justify-between border-b border-neutral-100 px-5 py-4">
                                <div>
                                    <h2
                                        id="maintenance-schedule-title"
                                        className="text-lg font-bold text-neutral-900"
                                    >
                                        {selected.maintenanceSchedule
                                            ? 'Ubah Jadwal'
                                            : 'Atur Jadwal Pemeliharaan'}
                                    </h2>
                                    <p className="mt-1 text-xs text-neutral-500">
                                        {selected.assetName} · {selected.code}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={closeScheduleForm}
                                    className="rounded-lg px-3 py-2 text-sm text-neutral-500 hover:bg-neutral-100"
                                >
                                    Tutup
                                </button>
                            </div>
                            <div className="space-y-4 p-5">
                                <label className="block space-y-2">
                                    <span className="text-sm font-medium text-neutral-700">
                                        Tanggal
                                    </span>
                                    <input
                                        required
                                        type="date"
                                        min={localDateOffset(0)}
                                        value={form.date}
                                        onChange={(event) =>
                                            setForm((previous) => ({
                                                ...previous,
                                                date: event.target.value,
                                            }))
                                        }
                                        className={inputClass}
                                    />
                                </label>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <label className="block space-y-2">
                                        <span className="text-sm font-medium text-neutral-700">
                                            Jam mulai
                                        </span>
                                        <input
                                            required
                                            type="time"
                                            value={form.startTime}
                                            onChange={(event) =>
                                                setForm((previous) => ({
                                                    ...previous,
                                                    startTime:
                                                        event.target.value,
                                                }))
                                            }
                                            className={inputClass}
                                        />
                                    </label>
                                    <label className="block space-y-2">
                                        <span className="text-sm font-medium text-neutral-700">
                                            Jam selesai
                                        </span>
                                        <input
                                            required
                                            type="time"
                                            value={form.endTime}
                                            onChange={(event) =>
                                                setForm((previous) => ({
                                                    ...previous,
                                                    endTime: event.target.value,
                                                }))
                                            }
                                            className={inputClass}
                                        />
                                    </label>
                                </div>
                                <label className="block space-y-2">
                                    <span className="text-sm font-medium text-neutral-700">
                                        Teknisi/Penanggung jawab
                                    </span>
                                    <input
                                        required
                                        minLength={2}
                                        maxLength={120}
                                        value={form.technician}
                                        onChange={(event) =>
                                            setForm((previous) => ({
                                                ...previous,
                                                technician: event.target.value,
                                            }))
                                        }
                                        placeholder="Nama teknisi atau unit"
                                        className={inputClass}
                                    />
                                </label>
                                <label className="block space-y-2">
                                    <span className="text-sm font-medium text-neutral-700">
                                        Catatan jadwal (opsional)
                                    </span>
                                    <textarea
                                        rows={3}
                                        maxLength={1000}
                                        value={form.notes}
                                        onChange={(event) =>
                                            setForm((previous) => ({
                                                ...previous,
                                                notes: event.target.value,
                                            }))
                                        }
                                        className={inputClass}
                                        placeholder="Contoh: siapkan suku cadang"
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
                                    onClick={closeScheduleForm}
                                    disabled={saving}
                                    className="rounded-xl border border-neutral-200 px-4 py-3 text-sm font-semibold text-neutral-700 disabled:opacity-50"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="rounded-xl bg-neutral-950 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
                                >
                                    {saving ? 'Menyimpan...' : 'Simpan Jadwal'}
                                </button>
                            </div>
                        </form>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
}