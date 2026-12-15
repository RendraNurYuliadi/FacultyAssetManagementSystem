import { useEffect, useMemo, useState, type FormEvent } from 'react';
import DashboardLayout from '../../../components/layouts/DashboardLayout';
import AssetManagementBanner from '../../../components/dashboard/AssetManagementBanner';
import ConfirmDeleteDialog from '../../../components/dashboard/ConfirmDeleteDialog';
import CrudActionButton from '../../../components/dashboard/CrudActionButton';
import CrudDetailDialog from '../../../components/dashboard/CrudDetailDialog';
import DashboardMetricCard from '../../../components/dashboard/DashboardMetricCard';
import DashboardMetricVisibility from '../../../components/dashboard/DashboardMetricVisibility';
import MasterDataImportControls from '../../../components/dashboard/MasterDataImportControls';
import ResponsiveIconSelect from '../../../components/dashboard/ResponsiveIconSelect';
import Pagination from '../../../components/Pagination';
import StatusBadge from '../../../components/dashboard/StatusBadge';
import StatusFilterSelect from '../../../components/dashboard/StatusFilterSelect';
import Icon from '../../../components/Icon';
import type { IconName } from '../../../components/Icon';
import { Head } from '../../../lib/next-compat';
import {
    managementErrorMessage,
    managementRequest,
} from '../../../lib/management-client';

type Status = 'Aktif' | 'Tidak Aktif';
type Faculty = {
    id: string;
    code: string;
    name: string;
    description: string;
    sortOrder: number;
    status: Status;
    createdAt: string;
};
type StudyProgram = {
    id: string;
    code: string;
    name: string;
    status: Status;
    createdAt: string;
    facultyId: string;
    facultyName: string;
};
type FormState = {
    code: string;
    name: string;
    description: string;
    sortOrder: number;
    facultyId: string;
    status: Status;
};
type Props = { kind: 'faculty' | 'study-program' };

const PER_PAGE = 15;
const inputClass =
    'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-500 focus:ring-2 focus:ring-neutral-100';
const emptyForm: FormState = {
    code: '',
    name: '',
    description: '',
    sortOrder: 1,
    facultyId: '',
    status: 'Aktif',
};

function getErrorMessage(error: unknown) {
    return managementErrorMessage(error);
}

export default function AcademicMasterPage({ kind }: Props) {
    const isFaculty = kind === 'faculty';
    const title = isFaculty ? 'Fakultas' : 'Program Studi';
    const endpoint = isFaculty
        ? '/api/admin/faculties'
        : '/api/admin/study-programs';
    const icon: IconName = isFaculty ? 'building' : 'book';
    const [faculties, setFaculties] = useState<Faculty[]>([]);
    const [programs, setPrograms] = useState<StudyProgram[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('Semua');
    const [facultyFilter, setFacultyFilter] = useState('Semua');
    const [page, setPage] = useState(1);
    const [viewMode, setViewMode] = useState<'table' | 'card'>('card');
    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState('');
    const [detailTarget, setDetailTarget] = useState<
        Faculty | StudyProgram | null
    >(null);
    const [deleteTarget, setDeleteTarget] = useState<Faculty | StudyProgram | null>(
        null,
    );
    const [saving, setSaving] = useState(false);
    const [seeding, setSeeding] = useState(false);
    const [feedback, setFeedback] = useState('');
    const [form, setForm] = useState<FormState>(emptyForm);

    async function loadData() {
        const [facultyResult, programResult] = await Promise.all([
            managementRequest<{ faculties: Faculty[] }>('/api/admin/faculties'),
            managementRequest<{ studyPrograms: StudyProgram[] }>(
                '/api/admin/study-programs',
            ),
        ]);
        setFaculties(facultyResult.faculties);
        setPrograms(programResult.studyPrograms);
    }

    useEffect(() => {
        let active = true;
        async function initializeCatalog() {
            try {
                let [facultyResult, programResult] = await Promise.all([
                    managementRequest<{ faculties: Faculty[] }>(
                        '/api/admin/faculties',
                    ),
                    managementRequest<{ studyPrograms: StudyProgram[] }>(
                        '/api/admin/study-programs',
                    ),
                ]);
                if (!active) return;
                if (
                    facultyResult.faculties.length === 0 &&
                    programResult.studyPrograms.length === 0
                ) {
                    setSeeding(true);
                    await managementRequest(
                        '/api/admin/academic-catalog/seed',
                        { method: 'POST' },
                    );
                    [facultyResult, programResult] = await Promise.all([
                        managementRequest<{ faculties: Faculty[] }>(
                            '/api/admin/faculties',
                        ),
                        managementRequest<{ studyPrograms: StudyProgram[] }>(
                            '/api/admin/study-programs',
                        ),
                    ]);
                    if (active) {
                        setFeedback(
                            'Data fakultas dan program studi UNSAP berhasil dimuat.',
                        );
                    }
                }
                if (!active) return;
                setFaculties(facultyResult.faculties);
                setPrograms(programResult.studyPrograms);
            } catch (loadError: unknown) {
                if (active) setError(getErrorMessage(loadError));
            } finally {
                if (active) {
                    setSeeding(false);
                    setLoading(false);
                }
            }
        }
        void initializeCatalog();
        return () => {
            active = false;
        };
    }, []);

    const records = isFaculty ? faculties : programs;
    const filteredRecords = useMemo(() => {
        const keyword = search.toLowerCase().trim();
        return records.filter((record) => {
            const matchesSearch =
                record.name.toLowerCase().includes(keyword) ||
                record.code.toLowerCase().includes(keyword) ||
                ('facultyName' in record &&
                    typeof record.facultyName === 'string' &&
                    record.facultyName.toLowerCase().includes(keyword));
            const matchesStatus =
                statusFilter === 'Semua' || record.status === statusFilter;
            const matchesFaculty =
                isFaculty ||
                facultyFilter === 'Semua' ||
                ('facultyId' in record && record.facultyId === facultyFilter);
            return matchesSearch && matchesStatus && matchesFaculty;
        });
    }, [records, search, statusFilter, facultyFilter, isFaculty]);
    const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PER_PAGE));
    const safePage = Math.min(page, totalPages);
    const pageRecords = filteredRecords.slice(
        (safePage - 1) * PER_PAGE,
        safePage * PER_PAGE,
    );
    const stats = [
        {
            label: `Total ${title}`,
            value: records.length,
            icon,
        },
        {
            label: 'Aktif',
            value: records.filter((record) => record.status === 'Aktif').length,
            icon: 'check-circle' as const,
        },
        {
            label: 'Tidak Aktif',
            value: records.filter((record) => record.status === 'Tidak Aktif')
                .length,
            icon: 'alert-circle' as const,
        },
        {
            label: isFaculty ? 'Program Studi' : 'Fakultas Induk',
            value: isFaculty
                ? programs.length
                : new Set(programs.map((program) => program.facultyId)).size,
            icon: 'layers' as const,
        },
    ];

    function openCreate() {
        setEditingId('');
        setForm({
            ...emptyForm,
            sortOrder: isFaculty
                ? Math.max(0, ...faculties.map((faculty) => faculty.sortOrder)) +
                  1
                : 1,
            facultyId: isFaculty ? '' : faculties.find((faculty) => faculty.status === 'Aktif')?.id ?? '',
        });
        setModalOpen(true);
    }

    function openEdit(record: Faculty | StudyProgram) {
        setEditingId(record.id);
        setForm({
            code: record.code,
            name: record.name,
            description:
                'description' in record ? record.description : '',
            sortOrder:
                'sortOrder' in record ? record.sortOrder : 1,
            facultyId: 'facultyId' in record ? record.facultyId : '',
            status: record.status,
        });
        setModalOpen(true);
    }

    function duplicateRecord(record: Faculty | StudyProgram) {
        setEditingId('');
        setDetailTarget(null);
        setForm({
            code: `${record.code}-COPY`,
            name: `${record.name} (Salinan)`,
            description:
                'description' in record ? record.description : '',
            sortOrder:
                'sortOrder' in record ? record.sortOrder + 1 : 1,
            facultyId: 'facultyId' in record ? record.facultyId : '',
            status: record.status,
        });
        setModalOpen(true);
    }

    async function saveRecord(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setSaving(true);
        setError('');
        setFeedback('');
        const body = new FormData();
        body.set('code', form.code);
        body.set('name', form.name);
        body.set('status', form.status);
        if (isFaculty) {
            body.set('description', form.description);
            body.set('sortOrder', String(form.sortOrder));
        }
        if (!isFaculty) body.set('facultyId', form.facultyId);
        try {
            await managementRequest(
                editingId ? `${endpoint}/${editingId}` : endpoint,
                { method: editingId ? 'PATCH' : 'POST', body },
            );
            await loadData();
            setModalOpen(false);
            setEditingId('');
            setForm(emptyForm);
            setPage(1);
        } catch (saveError: unknown) {
            setError(getErrorMessage(saveError));
        } finally {
            setSaving(false);
        }
    }

    async function seedCatalog() {
        setSeeding(true);
        setError('');
        setFeedback('');
        try {
            const result = await managementRequest<{
                seeded: { faculties: number; studyPrograms: number };
            }>('/api/admin/academic-catalog/seed', { method: 'POST' });
            await loadData();
            setFeedback(
                `Data awal UNSAP dimuat: ${result.seeded.faculties} fakultas dan ${result.seeded.studyPrograms} program studi baru.`,
            );
        } catch (seedError: unknown) {
            setError(getErrorMessage(seedError));
        } finally {
            setSeeding(false);
        }
    }

    async function deleteRecord() {
        if (!deleteTarget) return;
        setSaving(true);
        setError('');
        try {
            await managementRequest(`${endpoint}/${deleteTarget.id}`, {
                method: 'DELETE',
            });
            await loadData();
            setDeleteTarget(null);
        } catch (deleteError: unknown) {
            setError(getErrorMessage(deleteError));
            setDeleteTarget(null);
        } finally {
            setSaving(false);
        }
    }

    return (
        <DashboardLayout>
            <Head title={`Kelola ${title} | FAMS`} />
            <div className="space-y-6">
                <AssetManagementBanner
                    title={`Kelola Data ${title}.`}
                    description={
                        isFaculty
                            ? 'Atur daftar fakultas yang menjadi referensi identitas pengguna.'
                            : 'Atur program studi beserta fakultas induknya untuk referensi akun pengguna.'
                    }
                    contextLabel="Manajemen pengguna"
                    icon={icon}
                    statusLabel={`Data induk ${title.toLowerCase()}`}
                />

                <DashboardMetricVisibility
                    alignActionsOnMobile
                    mobileToolbarRows
                    actions={
                        <>
                            {isFaculty && (
                                <button
                                    type="button"
                                    aria-label={seeding ? 'Memuat data UNSAP' : 'Isi Data UNSAP'}
                                    title={seeding ? 'Memuat data UNSAP' : 'Isi Data UNSAP'}
                                    onClick={() => void seedCatalog()}
                                    disabled={seeding || saving}
                                    className="master-data-import-compact-button inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <Icon name="upload" size={16} />
                                    <span className="master-data-import-compact-label">
                                        {seeding ? 'Memuat data...' : 'Isi Data UNSAP'}
                                    </span>
                                </button>
                            )}
                            <MasterDataImportControls
                                entity={
                                    isFaculty ? 'faculties' : 'study-programs'
                                }
                                onImported={loadData}
                                compactOnMobile
                            />
                            <button
                                type="button"
                                aria-label={`Tambah ${title}`}
                                title={`Tambah ${title}`}
                                onClick={openCreate}
                                disabled={
                                    !isFaculty &&
                                    !faculties.some(
                                        (faculty) => faculty.status === 'Aktif',
                                    )
                                }
                                className="asset-master-create-button inline-flex items-center justify-center gap-2 rounded-xl bg-primary-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Icon name="plus" size={17} />
                                <span className="asset-master-create-label">
                                    Tambah {title}
                                </span>
                            </button>
                        </>
                    }
                    mobileSecondaryActions={
                        <>
                            <div className="dashboard-mobile-filter-tools">
                                {!isFaculty && (
                                    <ResponsiveIconSelect
                                        icon="building"
                                        value={facultyFilter}
                                        onChange={(value) => {
                                            setFacultyFilter(value);
                                            setPage(1);
                                        }}
                                        ariaLabel="Filter fakultas"
                                        active={facultyFilter !== 'Semua'}
                                        className={inputClass}
                                        mobileOnly
                                    >
                                        <option value="Semua">Semua Fakultas</option>
                                        {faculties.map((faculty) => (
                                            <option
                                                key={faculty.id}
                                                value={faculty.id}
                                            >
                                                {faculty.name}
                                            </option>
                                        ))}
                                    </ResponsiveIconSelect>
                                )}
                                <StatusFilterSelect
                                    value={statusFilter}
                                    onChange={(value) => {
                                        setStatusFilter(value);
                                        setPage(1);
                                    }}
                                    className={inputClass}
                                    allValue="Semua"
                                    mobileOnly
                                >
                                    <option value="Semua">Semua Status</option>
                                    <option value="Aktif">Aktif</option>
                                    <option value="Tidak Aktif">Tidak Aktif</option>
                                </StatusFilterSelect>
                            </div>
                        </>
                    }
                >
                    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                        {stats.map((stat, index) => (
                            <DashboardMetricCard
                                key={stat.label}
                                label={stat.label}
                                value={stat.value}
                                icon={stat.icon}
                                index={index}
                            />
                        ))}
                    </div>
                </DashboardMetricVisibility>

                {error && (
                    <div
                        role="alert"
                        className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
                    >
                        <Icon name="alert-circle" size={18} />
                        <p>{error}</p>
                    </div>
                )}

                {feedback && (
                    <div
                        role="status"
                        className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
                    >
                        {feedback}
                    </div>
                )}

                <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
                    <div className="flex flex-col gap-4 border-b border-neutral-100 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <h2 className="font-bold text-neutral-900">
                                Daftar {title}
                            </h2>
                            <p className="mt-1 text-xs text-neutral-500">
                                Data ini digunakan sebagai pilihan pada akun pengguna.
                            </p>
                        </div>
                        <div className="flex flex-col gap-2 sm:flex-row">
                            <label className="relative">
                                <span className="sr-only">Cari {title}</span>
                                <Icon
                                    name="search"
                                    size={16}
                                    className="absolute top-1/2 left-3 -translate-y-1/2 text-neutral-400"
                                />
                                <input
                                    value={search}
                                    onChange={(event) => {
                                        setSearch(event.target.value);
                                        setPage(1);
                                    }}
                                    placeholder={`Cari ${title.toLowerCase()}...`}
                                    className={`${inputClass} pl-9 sm:w-64`}
                                />
                            </label>
                            <div className="dashboard-mobile-filter-in-search">
                                {!isFaculty && (
                                    <select
                                        value={facultyFilter}
                                        onChange={(event) => {
                                            setFacultyFilter(event.target.value);
                                            setPage(1);
                                        }}
                                        className={inputClass}
                                        aria-label="Filter fakultas"
                                    >
                                        <option value="Semua">Semua Fakultas</option>
                                        {faculties.map((faculty) => (
                                            <option
                                                key={faculty.id}
                                                value={faculty.id}
                                            >
                                                {faculty.name}
                                            </option>
                                        ))}
                                    </select>
                                )}
                                <select
                                    value={statusFilter}
                                    onChange={(event) => {
                                        setStatusFilter(event.target.value);
                                        setPage(1);
                                    }}
                                    className={inputClass}
                                    aria-label="Filter status"
                                >
                                    <option value="Semua">Semua Status</option>
                                    <option value="Aktif">Aktif</option>
                                    <option value="Tidak Aktif">Tidak Aktif</option>
                                </select>
                            </div>
                        </div>
                    </div>
                    <div className="flex justify-end gap-1 border-b border-neutral-100 px-4 py-3">
                        {(['table', 'card'] as const).map((mode) => (
                            <button
                                key={mode}
                                type="button"
                                aria-pressed={viewMode === mode}
                                onClick={() => setViewMode(mode)}
                                className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                                    viewMode === mode
                                        ? 'bg-neutral-950 text-white'
                                        : 'text-neutral-500 hover:bg-neutral-100'
                                }`}
                            >
                                <Icon
                                    name={mode === 'table' ? 'list-checks' : 'layers'}
                                    size={14}
                                />
                                {mode === 'table'
                                    ? 'Tampilan Tabel'
                                    : 'Tampilan Kartu'}
                            </button>
                        ))}
                    </div>
                    {viewMode === 'card' ? (
                        pageRecords.length ? (
                            <div className="mobile-two-column-card-grid grid grid-cols-2 gap-4 p-4 sm:grid-cols-3 xl:grid-cols-4">
                                {pageRecords.map((record) => {
                                    const facultyProgramCount =
                                        isFaculty
                                            ? programs.filter(
                                                  (program) =>
                                                      program.facultyId ===
                                                      record.id,
                                              ).length
                                            : 0;
                                    const facultyName =
                                        'facultyName' in record
                                            ? record.facultyName
                                            : '';

                                    return (
                                        <button
                                            type="button"
                                            key={record.id}
                                            onClick={() => setDetailTarget(record)}
                                            aria-label={`Buka detail ${title.toLowerCase()} ${record.name}`}
                                            className="mobile-compact-card min-w-0 overflow-hidden rounded-2xl border border-neutral-200 bg-white text-left transition hover:border-neutral-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                                        >
                                            <div className="mobile-compact-card-content space-y-2 p-3">
                                                <div className="flex min-w-0 items-start justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <p className="text-[10px] font-medium tracking-wide text-neutral-400">
                                                            {record.code || '-'}
                                                        </p>
                                                        <h3 className="mt-1 line-clamp-2 text-sm font-bold text-neutral-900">
                                                            {record.name}
                                                        </h3>
                                                    </div>
                                                    <StatusBadge
                                                        status={record.status}
                                                        iconOnlyOnMobile
                                                        className="shrink-0"
                                                    />
                                                </div>
                                                {isFaculty &&
                                                    'description' in record && (
                                                        <p className="line-clamp-2 text-xs text-neutral-600">
                                                            {record.description ||
                                                                'Belum ada deskripsi'}
                                                        </p>
                                                    )}
                                                <div className="grid gap-2 border-y border-neutral-100 py-2">
                                                    <div className="min-w-0">
                                                        <p className="text-[9px] text-neutral-400">
                                                            {isFaculty
                                                                ? 'Program Studi'
                                                                : 'Fakultas Induk'}
                                                        </p>
                                                        <p className="mt-1 truncate text-xs font-semibold text-neutral-800">
                                                            {isFaculty
                                                                ? facultyProgramCount
                                                                : facultyName || '-'}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="px-5 py-14 text-center text-sm text-neutral-500">
                                {loading
                                    ? `Memuat data ${title.toLowerCase()}...`
                                    : `${title} belum tersedia`}
                            </div>
                        )
                    ) : (
                    <div className="overflow-x-auto">
                        <table className="dashboard-table-sticky-actions w-full min-w-[920px] text-left text-sm">
                            <thead className="bg-neutral-50 text-xs text-neutral-500">
                                <tr>
                                    <th className="px-5 py-4 font-semibold">Nama {title}</th>
                                    <th className="px-5 py-4 font-semibold">Kode</th>
                                    {isFaculty && (
                                        <>
                                            <th className="px-5 py-4 font-semibold">Deskripsi Landing</th>
                                            <th className="px-5 py-4 font-semibold">Urutan</th>
                                        </>
                                    )}
                                    {!isFaculty && (
                                        <th className="px-5 py-4 font-semibold">Fakultas Induk</th>
                                    )}
                                    {isFaculty && (
                                        <th className="px-5 py-4 font-semibold">Program Studi</th>
                                    )}
                                    <th className="px-5 py-4 font-semibold">Status</th>
                                    <th className="dashboard-table-action-cell dashboard-table-action-header px-5 py-4 text-right font-semibold">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-100">
                                {pageRecords.map((record) => (
                                    <tr key={record.id} className="transition hover:bg-neutral-50/70">
                                        <td className="px-5 py-4 font-semibold text-neutral-900">
                                            {record.name}
                                        </td>
                                        <td className="px-5 py-4 text-xs text-neutral-600">
                                            {record.code || '-'}
                                        </td>
                                        {isFaculty && (
                                            <>
                                                <td className="max-w-[360px] px-5 py-4 text-xs text-neutral-600">
                                                    {'description' in record
                                                        ? record.description
                                                        : '-'}
                                                </td>
                                                <td className="px-5 py-4 text-xs text-neutral-600">
                                                    {'sortOrder' in record
                                                        ? String(record.sortOrder).padStart(2, '0')
                                                        : '-'}
                                                </td>
                                            </>
                                        )}
                                        {isFaculty ? (
                                            <td className="px-5 py-4 text-xs text-neutral-600">
                                                {programs.filter(
                                                    (program) =>
                                                        program.facultyId === record.id,
                                                ).length}
                                            </td>
                                        ) : (
                                            <td className="px-5 py-4 text-xs text-neutral-600">
                                                {'facultyName' in record &&
                                                typeof record.facultyName === 'string'
                                                    ? record.facultyName
                                                    : '-'}
                                            </td>
                                        )}
                                        <td className="px-5 py-4">
                                            <StatusBadge status={record.status} />
                                        </td>
                                        <td className="dashboard-table-action-cell px-5 py-4">
                                            <div className="flex justify-end gap-1.5">
                                                <CrudActionButton
                                                    label="Duplikat"
                                                    icon="copy"
                                                    tone="duplicate"
                                                    onClick={() =>
                                                        duplicateRecord(record)
                                                    }
                                                />
                                                <CrudActionButton
                                                    label="Detail"
                                                    icon="eye"
                                                    tone="info"
                                                    onClick={() =>
                                                        setDetailTarget(record)
                                                    }
                                                />
                                                <CrudActionButton
                                                    label="Edit"
                                                    icon="pencil"
                                                    tone="warning"
                                                    onClick={() => openEdit(record)}
                                                />
                                                <CrudActionButton
                                                    label="Hapus"
                                                    icon="trash-2"
                                                    tone="danger"
                                                    onClick={() => setDeleteTarget(record)}
                                                />
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {pageRecords.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={isFaculty ? 7 : 5}
                                            className="px-5 py-14 text-center"
                                        >
                                            <Icon
                                                name={icon}
                                                size={30}
                                                className="mx-auto mb-3 text-neutral-300"
                                            />
                                            <p className="font-semibold text-neutral-700">
                                                {loading
                                                    ? `Memuat data ${title.toLowerCase()}...`
                                                    : `${title} belum tersedia`}
                                            </p>
                                            {!loading && (
                                                <p className="mt-1 text-xs text-neutral-400">
                                                    Tambahkan data induk agar dapat dipilih pada akun pengguna.
                                                </p>
                                            )}

                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    )}
                    <div className="border-t border-neutral-100 px-5 py-4">
                        <p className="text-xs text-neutral-500">
                            Menampilkan {filteredRecords.length ? (safePage - 1) * PER_PAGE + 1 : 0}
                            {' - '}
                            {Math.min(safePage * PER_PAGE, filteredRecords.length)}
                            {' dari '}
                            {filteredRecords.length} {title.toLowerCase()}
                        </p>
                        <Pagination
                            page={safePage}
                            totalPages={totalPages}
                            onChange={setPage}
                        />
                    </div>
                </section>

                <CrudDetailDialog
                    open={detailTarget !== null}
                    title={detailTarget?.name ?? `Detail ${title}`}
                    subtitle={detailTarget?.code}
                    onClose={() => setDetailTarget(null)}
                    fields={
                        detailTarget
                            ? [
                                  {
                                      label: 'Kode',
                                      value: detailTarget.code,
                                  },
                                  {
                                      label: 'Status',
                                      value: detailTarget.status,
                                  },
                                  {
                                      label: 'Dibuat',
                                      value: detailTarget.createdAt,
                                  },
                                  ...(!isFaculty &&
                                  'facultyName' in detailTarget
                                      ? [
                                            {
                                                label: 'Fakultas induk',
                                                value: detailTarget.facultyName,
                                            },
                                        ]
                                      : []),
                                  ...(isFaculty && 'description' in detailTarget
                                      ? [
                                            {
                                                label: 'Deskripsi',
                                                value:
                                                    detailTarget.description ||
                                                    '-',
                                            },
                                        ]
                                      : []),
                              ]
                            : []
                    }
                >
                    {detailTarget && (
                        <div className="flex flex-wrap justify-end gap-2 border-t border-neutral-100 pt-5">
                            <CrudActionButton
                                label="Duplikat"
                                icon="copy"
                                tone="duplicate"
                                onClick={() => duplicateRecord(detailTarget)}
                            />
                            <CrudActionButton
                                label="Edit"
                                icon="pencil"
                                tone="warning"
                                onClick={() => {
                                    openEdit(detailTarget);
                                    setDetailTarget(null);
                                }}
                            />
                            <CrudActionButton
                                label="Hapus"
                                icon="trash-2"
                                tone="danger"
                                onClick={() => {
                                    setDeleteTarget(detailTarget);
                                    setDetailTarget(null);
                                }}
                            />
                        </div>
                    )}
                </CrudDetailDialog>

                {modalOpen && (
                    <div
                        className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setModalOpen(false);
                            }
                        }}
                    >
                        <form
                            onSubmit={saveRecord}
                            className="w-full max-w-xl rounded-2xl bg-white shadow-2xl"
                        >
                            <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4 sm:px-7">
                                <div>
                                    <h2 className="text-lg font-bold text-neutral-950">
                                        {editingId ? 'Edit' : 'Tambah'} {title}
                                    </h2>
                                    <p className="mt-1 text-xs text-neutral-500">
                                        Lengkapi data induk {title.toLowerCase()}.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="rounded-xl p-2 text-neutral-500 hover:bg-neutral-100"
                                    aria-label="Tutup formulir"
                                >
                                    <Icon name="x" size={20} />
                                </button>
                            </div>
                            <div className="space-y-4 p-5 sm:p-7">
                                <label className="block space-y-2">
                                    <span className="text-xs font-semibold text-neutral-700">
                                        Nama {title} *
                                    </span>
                                    <input
                                        required
                                        maxLength={255}
                                        autoFocus
                                        value={form.name}
                                        onChange={(event) =>
                                            setForm((current) => ({
                                                ...current,
                                                name: event.target.value,
                                            }))
                                        }
                                        className={inputClass}
                                        placeholder={`Nama ${title.toLowerCase()}`}
                                    />
                                </label>
                                {isFaculty && (
                                    <>
                                        <label className="block space-y-2">
                                            <span className="text-xs font-semibold text-neutral-700">
                                                Deskripsi Fakultas *
                                            </span>
                                            <textarea
                                                required
                                                maxLength={500}
                                                rows={3}
                                                value={form.description}
                                                onChange={(event) =>
                                                    setForm((current) => ({
                                                        ...current,
                                                        description:
                                                            event.target.value,
                                                    }))
                                                }
                                                className={inputClass}
                                                placeholder="Ringkasan bidang dan fokus fakultas"
                                            />
                                        </label>
                                        <label className="block space-y-2">
                                            <span className="text-xs font-semibold text-neutral-700">
                                                Urutan Tampil *
                                            </span>
                                            <input
                                                required
                                                type="number"
                                                min={1}
                                                max={9999}
                                                step={1}
                                                value={form.sortOrder}
                                                onChange={(event) =>
                                                    setForm((current) => ({
                                                        ...current,
                                                        sortOrder: Number(
                                                            event.target.value,
                                                        ),
                                                    }))
                                                }
                                                className={inputClass}
                                            />
                                        </label>
                                    </>
                                )}
                                {!isFaculty && (
                                    <label className="block space-y-2">
                                        <span className="text-xs font-semibold text-neutral-700">
                                            Fakultas Induk *
                                        </span>
                                        <select
                                            required
                                            value={form.facultyId}
                                            onChange={(event) =>
                                                setForm((current) => ({
                                                    ...current,
                                                    facultyId: event.target.value,
                                                }))
                                            }
                                            className={inputClass}
                                        >
                                            <option value="">
                                                Pilih fakultas
                                            </option>
                                            {faculties.map((faculty) => (
                                                <option
                                                    key={faculty.id}
                                                    value={faculty.id}
                                                    disabled={
                                                        faculty.status !== 'Aktif'
                                                    }
                                                >
                                                    {faculty.name}
                                                    {faculty.status === 'Aktif'
                                                        ? ''
                                                        : ' (Tidak Aktif)'}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                )}
                                <label className="block space-y-2">
                                    <span className="text-xs font-semibold text-neutral-700">
                                        {isFaculty
                                            ? 'Kode / Singkatan Fakultas'
                                            : 'Kode Program Studi'}{' '}
                                        (Opsional)
                                    </span>
                                    <input
                                        maxLength={40}
                                        value={form.code}
                                        onChange={(event) =>
                                            setForm((current) => ({
                                                ...current,
                                                code: event.target.value.toUpperCase(),
                                            }))
                                        }
                                        className={inputClass}
                                        placeholder={
                                            isFaculty
                                                ? 'Contoh: FKIP'
                                                : 'Dibuat otomatis jika dikosongkan'
                                        }
                                    />
                                </label>
                                <label className="block space-y-2">
                                    <span className="text-xs font-semibold text-neutral-700">
                                        Status
                                    </span>
                                    <select
                                        value={form.status}
                                        onChange={(event) =>
                                            setForm((current) => ({
                                                ...current,
                                                status: event.target.value as Status,
                                            }))
                                        }
                                        className={inputClass}
                                    >
                                        <option value="Aktif">Aktif</option>
                                        <option value="Tidak Aktif">Tidak Aktif</option>
                                    </select>
                                </label>
                            </div>
                            <div className="flex justify-end gap-3 border-t border-neutral-100 px-5 py-4 sm:px-7">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    disabled={saving}
                                    className="rounded-xl border border-neutral-200 px-4 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className={`rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50 ${
                                        editingId
                                            ? 'bg-neutral-950 hover:bg-neutral-800'
                                            : 'bg-primary-500 hover:bg-primary-600'
                                    }`}
                                >
                                    {saving ? 'Menyimpan...' : 'Simpan'}
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                <ConfirmDeleteDialog
                    open={Boolean(deleteTarget)}
                    title={`Hapus ${title.toLowerCase()}?`}
                    description={
                        isFaculty
                            ? 'Fakultas yang masih memiliki program studi atau digunakan oleh akun pengguna tidak dapat dihapus.'
                            : 'Program studi yang sedang digunakan oleh akun pengguna tidak dapat dihapus.'
                    }
                    onCancel={() => setDeleteTarget(null)}
                    onConfirm={() => void deleteRecord()}
                    loading={saving}
                />
            </div>
        </DashboardLayout>
    );
}
