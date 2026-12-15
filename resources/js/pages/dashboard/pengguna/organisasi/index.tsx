
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import DashboardLayout from '../../../../components/layouts/DashboardLayout';
import FallbackImage from '../../../../components/FallbackImage';
import Icon from '../../../../components/Icon';
import type { IconName } from '../../../../components/Icon';
import ModalImageGallery from '../../../../components/ModalImageGallery';
import AssetManagementBanner from '../../../../components/dashboard/AssetManagementBanner';
import ConfirmDeleteDialog from '../../../../components/dashboard/ConfirmDeleteDialog';
import CrudActionButton from '../../../../components/dashboard/CrudActionButton';
import DashboardMetricCard from '../../../../components/dashboard/DashboardMetricCard';
import DashboardMetricVisibility from '../../../../components/dashboard/DashboardMetricVisibility';
import MasterDataImportControls from '../../../../components/dashboard/MasterDataImportControls';
import StatusBadge from '../../../../components/dashboard/StatusBadge';
import StatusFilterSelect from '../../../../components/dashboard/StatusFilterSelect';
import ResponsiveIconSelect from '../../../../components/dashboard/ResponsiveIconSelect';
import StatusSelect from '../../../../components/dashboard/StatusSelect';
import ImagePreviewModal from '../../../../components/dashboard/ImagePreviewModal';
import type { ImagePreviewState } from '../../../../components/dashboard/ImagePreviewModal';
import ImageUrlInputList from '../../../../components/dashboard/ImageUrlInputList';
import Pagination from '../../../../components/Pagination';
import {
    managementErrorMessage,
    managementRequest,
} from '../../../../lib/management-client';
import { nextNumberedUniqueValue } from '../../../../lib/duplicate';
import { copyStoredImage } from '../../../../lib/image-file';

type OrganizationStatus = 'Aktif' | 'Tidak Aktif';

type Organization = {
    id: string;
    code: string;
    name: string;
    type: string;
    faculty: string;
    leader: string;
    email: string;
    phone: string;
    memberCount: number;
    description: string;
    status: OrganizationStatus;
    createdAt: string;
    photo: string;
    imageUrls: string[];
};

type OrganizationForm = Omit<Organization, 'id' | 'createdAt' | 'memberCount'> & {
    memberCount: number;
};

const PER_PAGE = 5;

const organizationTypes = [
    'Organisasi Mahasiswa',
    'Unit Kegiatan Mahasiswa',
    'Himpunan Mahasiswa',
    'Badan Eksekutif Mahasiswa',
    'Dewan Perwakilan Mahasiswa',
    'Komunitas',
    'Lainnya',
];

const emptyForm: OrganizationForm = {
    code: '',
    name: '',
    type: '',
    faculty: '',
    leader: '',
    email: '',
    phone: '',
    memberCount: 0,
    description: '',
    status: 'Aktif',
    photo: '',
    imageUrls: [],
};

const inputClass =
    'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-500 focus:ring-2 focus:ring-neutral-100';

function Field({
    label,
    children,
    required = false,
}: {
    label: string;
    children: ReactNode;
    required?: boolean;
}) {
    return (
        <label className="block min-w-0 space-y-2">
            <span className="text-xs font-semibold text-neutral-700">
                {label}
                {required && <span className="ml-1 text-neutral-950">*</span>}
            </span>
            {children}
        </label>
    );
}

function formatDate(value: string) {
    if (!value) return '-';

    const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
        ? new Date(`${value}T00:00:00`)
        : new Date(value);
    if (Number.isNaN(date.getTime())) return '-';

    return date.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

export default function DataOrganisasi() {
    const [organizations, setOrganizations] = useState<Organization[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState('Semua');
    const [statusFilter, setStatusFilter] = useState('Semua');
    const [currentPage, setCurrentPage] = useState(1);
    const [viewMode, setViewMode] = useState<'table' | 'card'>('card');

    const [modalOpen, setModalOpen] = useState(false);
    const [detailOrganization, setDetailOrganization] = useState<Organization | null>(null);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [deleteId, setDeleteId] = useState<string | null>(null);

    const [form, setForm] = useState<OrganizationForm>(emptyForm);
    const [photoFile, setPhotoFile] = useState<File | null>(null);
    const [photoPreview, setPhotoPreview] = useState('');
    const [previewModal, setPreviewModal] =
        useState<ImagePreviewState | null>(null);
    const [removePhoto, setRemovePhoto] = useState(false);
    const [saving, setSaving] = useState(false);

    const closePhotoPreview = useCallback(() => {
        setPreviewModal(null);
    }, []);

    const changePhotoPreviewIndex = useCallback((index: number) => {
        setPreviewModal((current) =>
            current ? { ...current, index } : current,
        );
    }, []);

    async function loadOrganizations() {
        const result = await managementRequest<{
            organizations: Organization[];
        }>('/api/admin/organizations');
        setOrganizations(result.organizations);
    }

    useEffect(() => {
        let active = true;
        managementRequest<{ organizations: Organization[] }>(
            '/api/admin/organizations',
        )
            .then((result) => {
                if (active) setOrganizations(result.organizations);
            })
            .catch((error: unknown) => {
                if (active) alert(managementErrorMessage(error));
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        if (!photoFile) {
            setPhotoPreview(
                removePhoto
                    ? form.imageUrls[0] ?? ''
                    : form.photo || form.imageUrls[0] || '',
            );
            return;
        }
        const previewUrl = URL.createObjectURL(photoFile);
        setPhotoPreview(previewUrl);
        return () => URL.revokeObjectURL(previewUrl);
    }, [photoFile, form.photo, form.imageUrls, removePhoto]);

    const filteredOrganizations = useMemo(() => {
        const keyword = search.toLowerCase().trim();

        return organizations.filter((organization) => {
            const matchesSearch = [
                organization.name,
                organization.code,
                organization.type,
                organization.faculty,
                organization.leader,
                organization.email,
                organization.phone,
                organization.description,
                organization.status,
            ].some((value) => value.toLowerCase().includes(keyword));

            const matchesType =
                typeFilter === 'Semua' || organization.type === typeFilter;

            const matchesStatus =
                statusFilter === 'Semua' || organization.status === statusFilter;

            return matchesSearch && matchesType && matchesStatus;
        });
    }, [organizations, search, typeFilter, statusFilter]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredOrganizations.length / PER_PAGE),
    );

    const safeCurrentPage = Math.min(currentPage, totalPages);

    const paginatedOrganizations = filteredOrganizations.slice(
        (safeCurrentPage - 1) * PER_PAGE,
        safeCurrentPage * PER_PAGE,
    );

    const stats: {
        label: string;
        value: number;
        icon: IconName;
    }[] = [
        {
            label: 'Total Organisasi',
            value: organizations.length,
            icon: 'package',
        },
        {
            label: 'Jenis Organisasi',
            value: new Set(organizations.map((item) => item.type)).size,
            icon: 'layers',
        },
        {
            label: 'Organisasi Aktif',
            value: organizations.filter((item) => item.status === 'Aktif').length,
            icon: 'check-circle',
        },
        {
            label: 'Tidak Aktif',
            value: organizations.filter((item) => item.status === 'Tidak Aktif').length,
            icon: 'alert-circle',
        },
    ];

    function updateForm<K extends keyof OrganizationForm>(
        key: K,
        value: OrganizationForm[K],
    ) {
        setForm((previous) => ({
            ...previous,
            [key]: value,
        }));
    }

    function openPhotoPreview(image: string, name: string) {
        if (!image) return;
        setPreviewModal({
            images: [image],
            imageNames: [name || 'Logo Organisasi'],
            index: 0,
            entityName: name || 'Logo Organisasi',
        });
    }

    function openCreateModal() {
        setEditingId(null);
        setForm(emptyForm);
        setPhotoFile(null);
        setRemovePhoto(false);
        setPreviewModal(null);
        setModalOpen(true);
    }

    async function duplicateOrganization(organization: Organization) {
        let photoCopy: File | null = null;
        try {
            if (
                organization.photo &&
                !organization.imageUrls.includes(organization.photo)
            ) {
                photoCopy = await copyStoredImage(
                    organization.photo,
                    `${organization.name}-copy`,
                );
            }
        } catch (error: unknown) {
            alert(managementErrorMessage(error));
            return;
        }

        setEditingId(null);
        setForm({
            code: nextNumberedUniqueValue(
                organization.code,
                organizations.map((item) => item.code),
                40,
            ),
            name: nextNumberedUniqueValue(
                organization.name,
                organizations.map((item) => item.name),
            ),
            type: organization.type,
            faculty: organization.faculty,
            leader: organization.leader,
            email: organization.email,
            phone: organization.phone,
            memberCount: organization.memberCount,
            description: organization.description,
            status: organization.status,
            photo: '',
            imageUrls: organization.imageUrls,
        });
        setPhotoFile(photoCopy);
        setRemovePhoto(false);
        setPreviewModal(null);
        setDetailOrganization(null);
        setModalOpen(true);
    }

    function openEditModal(organization: Organization) {
        setEditingId(organization.id);

        setForm({
            code: organization.code,
            name: organization.name,
            type: organization.type,
            faculty: organization.faculty,
            leader: organization.leader,
            email: organization.email,
            phone: organization.phone,
            memberCount: organization.memberCount,
            description: organization.description,
            status: organization.status,
            photo: organization.photo,
            imageUrls: organization.imageUrls,
        });

        setPhotoFile(null);
        setRemovePhoto(false);
        setPreviewModal(null);
        setDetailOrganization(null);
        setModalOpen(true);
    }

    function closeModal() {
        setModalOpen(false);
        setEditingId(null);
        setForm(emptyForm);
        setPhotoFile(null);
        setRemovePhoto(false);
        setPreviewModal(null);
    }

    async function saveOrganization(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!form.name.trim()) {
            alert('Nama organisasi wajib diisi.');
            return;
        }

        if (!form.type) {
            alert('Silakan pilih jenis organisasi.');
            return;
        }

        if (!form.faculty.trim()) {
            alert('Fakultas atau unit organisasi wajib diisi.');
            return;
        }

        if (!form.leader.trim()) {
            alert('Nama ketua organisasi wajib diisi.');
            return;
        }

        const duplicateCode = Boolean(form.code.trim()) && organizations.some(
            (organization) =>
                organization.code.toLowerCase() === form.code.trim().toLowerCase() &&
                organization.id !== editingId,
        );

        if (duplicateCode) {
            alert('Kode organisasi sudah digunakan.');
            return;
        }

        const data = new FormData();
        data.set('code', form.code);
        data.set('name', form.name);
        data.set('type', form.type);
        data.set('faculty', form.faculty);
        data.set('leader', form.leader);
        data.set('email', form.email);
        data.set('phone', form.phone);
        data.set('memberCount', String(form.memberCount));
        data.set('description', form.description);
        data.set('status', form.status);
        data.set('imageUrls', JSON.stringify(form.imageUrls));
        if (photoFile) data.set('photo', photoFile);
        if (removePhoto) data.set('removePhoto', 'true');

        setSaving(true);
        try {
            await managementRequest<{ organization: Organization }>(
                editingId
                    ? `/api/admin/organizations/${editingId}`
                    : '/api/admin/organizations',
                {
                    method: editingId ? 'PATCH' : 'POST',
                    body: data,
                },
            );
            await loadOrganizations();
            setCurrentPage(1);
            closeModal();
        } catch (error) {
            alert(managementErrorMessage(error));
        } finally {
            setSaving(false);
        }
    }

    async function confirmDelete() {
        if (deleteId === null) return;
        try {
            await managementRequest<{ deleted: boolean }>(
                `/api/admin/organizations/${deleteId}`,
                { method: 'DELETE' },
            );
            await loadOrganizations();
            if (detailOrganization?.id === deleteId) {
                setDetailOrganization(null);
            }
            setDeleteId(null);
        } catch (error) {
            alert(managementErrorMessage(error));
        }
    }

    return (
        <DashboardLayout>
            <div className="space-y-6">
                <AssetManagementBanner
                    title="Kelola Data Organisasi."
                    description="Atur data organisasi dan unit kegiatan untuk mendukung pengelolaan peminjaman aset fakultas."
                    contextLabel="Manajemen pengguna"
                    icon="package"
                    statusLabel="Referensi organisasi"
                    metrics={[
                        { label: 'Total organisasi', value: organizations.length },
                        {
                            label: 'Organisasi aktif',
                            value: organizations.filter((item) => item.status === 'Aktif').length,
                        },
                    ]}
                />

                {/* STATISTICS */}
                <DashboardMetricVisibility
                    alignActionsOnMobile
                    mobileToolbarRows
                    actions={
                        <>
                            <MasterDataImportControls
                                entity="organizations"
                                onImported={loadOrganizations}
                                compactOnMobile
                            />
                            <button
                                type="button"
                                aria-label="Tambah Organisasi"
                                title="Tambah Organisasi"
                                onClick={openCreateModal}
                                className="asset-master-create-button inline-flex items-center justify-center gap-2 rounded-xl bg-primary-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-600"
                            >
                                <Icon name="plus" size={17} />
                                <span className="asset-master-create-label">
                                    Tambah Organisasi
                                </span>
                            </button>
                        </>
                    }
                    mobileSecondaryActions={
                        <>
                            <div className="dashboard-mobile-filter-tools">
                                <ResponsiveIconSelect
                                    icon="building-2"
                                    value={typeFilter}
                                    onChange={(value) => {
                                        setTypeFilter(value);
                                        setCurrentPage(1);
                                    }}
                                    ariaLabel="Filter jenis organisasi"
                                    active={typeFilter !== 'Semua'}
                                    className={inputClass}
                                    mobileOnly
                                >
                                    <option value="Semua">Semua Jenis</option>
                                    {organizationTypes.map((type) => (
                                        <option key={type} value={type}>
                                            {type}
                                        </option>
                                    ))}
                                </ResponsiveIconSelect>
                                <StatusFilterSelect
                                    value={statusFilter}
                                    onChange={(value) => {
                                        setStatusFilter(value);
                                        setCurrentPage(1);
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

                {/* MAIN TABLE */}
                <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
                    <div className="flex flex-col gap-4 border-b border-neutral-100 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <h2 className="font-bold text-neutral-900">
                                Daftar Organisasi
                            </h2>
                            <p className="mt-1 text-xs text-neutral-500">
                                Data organisasi yang terdaftar dalam sistem.
                            </p>
                        </div>

                        <div className="flex flex-col gap-2 sm:flex-row">
                            <div className="relative">
                                <span className="absolute top-1/2 left-3 -translate-y-1/2 text-neutral-400">
                                    <Icon name="search" size={16} />
                                </span>

                                <input
                                    value={search}
                                    onChange={(event) => {
                                        setSearch(event.target.value);
                                        setCurrentPage(1);
                                    }}
                                    placeholder="Cari organisasi atau ketua..."
                                    className={`${inputClass} pl-9 sm:w-64`}
                                />
                            </div>

                            <div className="dashboard-mobile-filter-in-search">
                                <select
                                    value={typeFilter}
                                    onChange={(event) => {
                                        setTypeFilter(event.target.value);
                                        setCurrentPage(1);
                                    }}
                                    className={inputClass}
                                >
                                    <option value="Semua">Semua Jenis</option>
                                    {organizationTypes.map((type) => (
                                        <option key={type} value={type}>
                                            {type}
                                        </option>
                                    ))}
                                </select>

                                <StatusFilterSelect
                                    value={statusFilter}
                                    onChange={(value) => {
                                        setStatusFilter(value);
                                        setCurrentPage(1);
                                    }}
                                    className={inputClass}
                                    allValue="Semua"
                                >
                                    <option value="Semua">Semua Status</option>
                                    <option value="Aktif">Aktif</option>
                                    <option value="Tidak Aktif">Tidak Aktif</option>
                                </StatusFilterSelect>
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
                        <div className="mobile-two-column-card-grid grid grid-cols-2 gap-4 p-4 sm:grid-cols-3 xl:grid-cols-4">
                            {paginatedOrganizations.map((organization) => (
                                <button
                                    key={organization.id}
                                    type="button"
                                    onClick={() =>
                                        setDetailOrganization(organization)
                                    }
                                    aria-label={`Buka detail organisasi ${organization.name}`}
                                    className="mobile-compact-card mobile-icon-only-badges group overflow-hidden rounded-xl border border-neutral-200 bg-white text-left transition hover:border-neutral-300 hover:shadow-md"
                                >
                                    <div className="relative h-28 overflow-hidden bg-neutral-100">
                                        <FallbackImage
                                            src={organization.photo}
                                            fallback="content"
                                            alt=""
                                            className="h-full w-full object-cover"
                                        />
                                        <StatusBadge
                                            status={organization.status}
                                            iconOnlyOnMobile
                                            className="absolute top-2 right-2"
                                        />
                                    </div>
                                    <span className="mobile-compact-card-content block space-y-2 p-3">
                                        <span className="block min-w-0">
                                            <span className="block truncate text-sm font-bold text-neutral-900">
                                                {organization.name}
                                            </span>
                                            <span className="mt-1 block truncate text-xs text-neutral-500">
                                                {organization.type}
                                            </span>
                                        </span>
                                        <span className="grid grid-cols-2 gap-2 border-t border-neutral-100 pt-2">
                                            <span>
                                                <span className="block text-[10px] text-neutral-400">
                                                    Kode
                                                </span>
                                                <span className="mt-1 block truncate text-xs font-medium text-neutral-700">
                                                    {organization.code || '-'}
                                                </span>
                                            </span>
                                            <span>
                                                <span className="block text-[10px] text-neutral-400">
                                                    Fakultas / Unit
                                                </span>
                                                <span className="mt-1 block truncate text-xs font-medium text-neutral-700">
                                                    {organization.faculty || '-'}
                                                </span>
                                            </span>
                                            <span>
                                                <span className="block text-[10px] text-neutral-400">
                                                    Ketua
                                                </span>
                                                <span className="mt-1 block truncate text-xs font-medium text-neutral-700">
                                                    {organization.leader || '-'}
                                                </span>
                                            </span>
                                            <span>
                                                <span className="block text-[10px] text-neutral-400">
                                                    Anggota
                                                </span>
                                                <span className="mt-1 block truncate text-xs font-medium text-neutral-700">
                                                    {organization.memberCount} orang
                                                </span>
                                            </span>
                                        </span>
                                    </span>
                                </button>
                            ))}
                            {paginatedOrganizations.length === 0 && (
                                <p className="col-span-full px-4 py-10 text-center text-sm text-neutral-500">
                                    {loading
                                        ? 'Memuat data organisasi...'
                                        : 'Organisasi tidak ditemukan'}
                                </p>
                            )}
                        </div>
                    ) : (
                    <div className="overflow-x-auto">
                        <table className="dashboard-table-sticky-actions w-full min-w-[950px] text-left text-sm">
                            <thead className="bg-neutral-50 text-xs text-neutral-500">
                                <tr>
                                    <th className="px-5 py-4 font-semibold">Organisasi</th>
                                    <th className="px-5 py-4 font-semibold">Kode</th>
                                    <th className="px-5 py-4 font-semibold">Jenis Organisasi</th>
                                    <th className="px-5 py-4 font-semibold">Fakultas / Unit</th>
                                    <th className="px-5 py-4 font-semibold">Ketua</th>
                                    <th className="px-5 py-4 font-semibold">Anggota</th>
                                    <th className="px-5 py-4 font-semibold">Status</th>
                                    <th className="dashboard-table-action-cell dashboard-table-action-header px-5 py-4 text-right font-semibold">Aksi</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-neutral-100">
                                {paginatedOrganizations.map((organization) => (
                                    <tr
                                        key={organization.id}
                                        className="transition hover:bg-neutral-50/70"
                                    >
                                        <td className="px-5 py-4">
                                            <div className="flex items-center gap-3">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        openPhotoPreview(
                                                            organization.photo,
                                                            organization.name,
                                                        )
                                                    }
                                                    title="Lihat logo"
                                                    aria-label={`Lihat logo ${organization.name}`}
                                                    className="h-10 w-10 shrink-0 cursor-zoom-in overflow-hidden rounded-xl"
                                                >
                                                    <FallbackImage
                                                        src={organization.photo}
                                                        fallback="content"
                                                        alt=""
                                                        className="h-full w-full object-cover"
                                                    />
                                                </button>
                                                <div>
                                                    <p className="font-semibold text-neutral-900">
                                                        {organization.name}
                                                    </p>
                                                    <p className="mt-1 text-xs text-neutral-400">
                                                        {organization.email || 'Email belum tersedia'}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>

                                        <td className="px-5 py-4 text-xs font-medium text-neutral-600">
                                            {organization.code || '-'}
                                        </td>

                                        <td className="px-5 py-4">
                                            <span className="rounded-lg bg-neutral-100 px-2.5 py-1.5 text-xs font-medium text-neutral-600">
                                                {organization.type}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4 text-xs text-neutral-600">
                                            {organization.faculty}
                                        </td>

                                        <td className="px-5 py-4 text-xs font-medium text-neutral-700">
                                            {organization.leader}
                                        </td>

                                        <td className="px-5 py-4 text-xs text-neutral-600">
                                            {organization.memberCount} orang
                                        </td>

                                        <td className="px-5 py-4">
                                            <StatusBadge status={organization.status} />
                                        </td>

                                        <td className="dashboard-table-action-cell px-5 py-4">
                                            <div className="flex flex-wrap justify-end gap-1.5">
                                                <CrudActionButton
                                                    label="Duplikat"
                                                    icon="copy"
                                                    tone="duplicate"
                                                    onClick={() =>
                                                        void duplicateOrganization(
                                                            organization,
                                                        )
                                                    }
                                                />
                                                <CrudActionButton
                                                    label="Detail"
                                                    icon="eye"
                                                    tone="info"
                                                    onClick={() =>
                                                        setDetailOrganization(
                                                            organization,
                                                        )
                                                    }
                                                />
                                                <CrudActionButton
                                                    label="Edit"
                                                    icon="pencil"
                                                    tone="warning"
                                                    onClick={() =>
                                                        openEditModal(
                                                            organization,
                                                        )
                                                    }
                                                />
                                                <CrudActionButton
                                                    label="Hapus"
                                                    icon="trash-2"
                                                    tone="danger"
                                                    onClick={() =>
                                                        setDeleteId(
                                                            organization.id,
                                                        )
                                                    }
                                                />
                                            </div>
                                        </td>
                                    </tr>
                                ))}

                                {paginatedOrganizations.length === 0 && (
                                    <tr>
                                        <td colSpan={8} className="px-5 py-14 text-center">
                                            <Icon
                                                name="package"
                                                size={30}
                                                className="mx-auto mb-3 text-neutral-300"
                                            />
                                            <p className="font-semibold text-neutral-700">
                                                {loading
                                                    ? 'Memuat data organisasi...'
                                                    : 'Organisasi tidak ditemukan'}
                                            </p>
                                            {!loading && (
                                                <p className="mt-1 text-xs text-neutral-400">
                                                    Ubah kata kunci atau filter pencarian, atau tambahkan data organisasi.
                                                </p>
                                            )}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    )}

                    {/* PAGINATION */}
                    <div className="flex flex-col gap-3 border-t border-neutral-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs text-neutral-500">
                            Menampilkan{' '}
                            {filteredOrganizations.length > 0
                                ? (safeCurrentPage - 1) * PER_PAGE + 1
                                : 0}{' '}
                            -{' '}
                            {Math.min(
                                safeCurrentPage * PER_PAGE,
                                filteredOrganizations.length,
                            )}{' '}
                            dari {filteredOrganizations.length} organisasi
                        </p>

                        <Pagination
                            page={safeCurrentPage}
                            totalPages={totalPages}
                            onChange={setCurrentPage}
                        />
                    </div>
                </section>

                <p className="text-xs text-neutral-400">
                    Data organisasi digunakan sebagai referensi identitas peminjam
                    ketika mengajukan peminjaman aset. Data tersimpan di database FAMS.
                </p>
            </div>

            {/* CREATE / EDIT MODAL */}
            {modalOpen && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-6"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) closeModal();
                    }}
                >
                    <form
                        onSubmit={saveOrganization}
                        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
                    >
                        <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4 sm:px-7">
                            <div>
                                <h2 className="text-lg font-bold text-neutral-950">
                                    {editingId !== null ? 'Edit Organisasi' : 'Tambah Organisasi Baru'}
                                </h2>
                                <p className="mt-1 text-xs text-neutral-500">
                                    Lengkapi informasi organisasi.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={closeModal}
                                aria-label="Tutup formulir organisasi"
                                className="rounded-xl p-2 text-neutral-500 hover:bg-neutral-100"
                            >
                                <Icon name="x" size={20} />
                            </button>
                        </div>

                        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5 sm:p-7">
                            <section className="space-y-4">
                                <div>
                                    <h3 className="text-sm font-bold text-neutral-900">
                                        Informasi Organisasi
                                    </h3>
                                    <p className="mt-1 text-xs text-neutral-500">
                                        Identitas dasar organisasi yang terdaftar.
                                    </p>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Field label="Kode Organisasi (Opsional)">
                                        <input
                                            value={form.code}
                                            onChange={(event) => updateForm('code', event.target.value)}
                                            className={inputClass}
                                            placeholder="Kosongkan untuk dibuat otomatis"
                                        />
                                    </Field>

                                    <Field label="Nama Organisasi" required>
                                        <input
                                            required
                                            value={form.name}
                                            onChange={(event) => updateForm('name', event.target.value)}
                                            className={inputClass}
                                            placeholder="Nama organisasi"
                                        />
                                    </Field>

                                    <Field label="Jenis Organisasi" required>
                                        <select
                                            required
                                            value={form.type}
                                            onChange={(event) => updateForm('type', event.target.value)}
                                            className={inputClass}
                                        >
                                            <option value="">Pilih jenis organisasi</option>
                                            {organizationTypes.map((type) => (
                                                <option key={type} value={type}>
                                                    {type}
                                                </option>
                                            ))}
                                        </select>
                                    </Field>

                                    <Field label="Fakultas / Unit" required>
                                        <input
                                            required
                                            value={form.faculty}
                                            onChange={(event) => updateForm('faculty', event.target.value)}
                                            className={inputClass}
                                            placeholder="Contoh: Fakultas Teknologi Informasi"
                                        />
                                    </Field>
                                </div>

                                <Field label="Foto / Logo Organisasi">
                                    <div className="flex flex-wrap items-center gap-4">
                                        {photoPreview ? (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    openPhotoPreview(
                                                        photoPreview,
                                                        photoFile?.name ||
                                                            form.name ||
                                                            'Logo Organisasi',
                                                    )
                                                }
                                                title="Lihat pratinjau logo"
                                                aria-label="Lihat pratinjau logo organisasi"
                                                className="h-16 w-16 shrink-0 cursor-zoom-in overflow-hidden rounded-xl"
                                            >
                                                <FallbackImage
                                                    src={photoPreview}
                                                    fallback="content"
                                                    alt=""
                                                    className="h-full w-full object-cover"
                                                />
                                            </button>
                                        ) : (
                                            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl">
                                                <FallbackImage
                                                    src={null}
                                                    fallback="content"
                                                    alt="Logo organisasi default FAMS"
                                                    className="h-full w-full object-cover"
                                                />
                                            </div>
                                        )}
                                        <div className="min-w-0 flex-1 space-y-2">
                                            <input
                                                type="file"
                                                accept="image/jpeg,image/png,image/webp"
                                                onChange={(event) => {
                                                    setPhotoFile(
                                                        event.target.files?.[0] ??
                                                            null,
                                                    );
                                                    setRemovePhoto(false);
                                                }}
                                                className={inputClass}
                                            />
                                            <p className="text-[11px] text-neutral-400">
                                                JPG, PNG, atau WEBP, maksimal 5 MB.
                                            </p>
                                            {!removePhoto &&
                                                ((form.photo &&
                                                !form.imageUrls.includes(
                                                    form.photo,
                                                )) ||
                                                photoFile) && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setPhotoFile(null);
                                                        setRemovePhoto(true);
                                                    }}
                                                    className="text-xs font-medium text-neutral-600 underline"
                                                >
                                                    Hapus foto
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </Field>
                                <ImageUrlInputList
                                    value={form.imageUrls}
                                    max={1}
                                    onChange={(imageUrls) =>
                                        updateForm('imageUrls', imageUrls)
                                    }
                                />
                            </section>

                            <section className="space-y-4">
                                <div>
                                    <h3 className="border-b border-neutral-100 pb-3 text-sm font-bold text-neutral-900">
                                        Informasi Pengurus
                                    </h3>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Field label="Nama Ketua" required>
                                        <input
                                            required
                                            value={form.leader}
                                            onChange={(event) => updateForm('leader', event.target.value)}
                                            className={inputClass}
                                            placeholder="Nama ketua organisasi"
                                        />
                                    </Field>

                                    <Field label="Jumlah Anggota">
                                        <input
                                            type="number"
                                            min="0"
                                            value={form.memberCount}
                                            onChange={(event) => updateForm('memberCount', Math.max(0, Number(event.target.value)))}
                                            className={inputClass}
                                            placeholder="Jumlah anggota"
                                        />
                                    </Field>

                                    <Field label="Email Organisasi">
                                        <input
                                            type="email"
                                            value={form.email}
                                            onChange={(event) => updateForm('email', event.target.value)}
                                            className={inputClass}
                                            placeholder="organisasi@kampus.ac.id"
                                        />
                                    </Field>

                                    <Field label="Nomor Kontak">
                                        <input
                                            value={form.phone}
                                            onChange={(event) => updateForm('phone', event.target.value)}
                                            className={inputClass}
                                            placeholder="08xxxxxxxxxx"
                                        />
                                    </Field>
                                </div>
                            </section>

                            <section className="space-y-4">
                                <h3 className="border-b border-neutral-100 pb-3 text-sm font-bold text-neutral-900">
                                    Keterangan Organisasi
                                </h3>

                                <Field label="Deskripsi">
                                    <textarea
                                        rows={4}
                                        value={form.description}
                                        onChange={(event) => updateForm('description', event.target.value)}
                                        className={inputClass}
                                        placeholder="Jelaskan profil dan kegiatan organisasi..."
                                    />
                                </Field>
                            </section>

                            <section className="space-y-3">
                                <h3 className="border-b border-neutral-100 pb-3 text-sm font-bold text-neutral-900">
                                    Status Organisasi
                                </h3>

                                <Field label="Status">
                                    <StatusSelect
                                        value={form.status}
                                        onChange={(value) => updateForm('status', value as OrganizationStatus)}
                                        className={inputClass}
                                    >
                                        <option value="Aktif">Aktif</option>
                                        <option value="Tidak Aktif">Tidak Aktif</option>
                                    </StatusSelect>
                                </Field>

                                <p className="text-[11px] leading-5 text-neutral-400">
                                    Organisasi tidak aktif tidak disarankan untuk dipilih
                                    sebagai identitas peminjam saat pengajuan peminjaman.
                                </p>
                            </section>
                        </div>

                        <div className="flex flex-col-reverse gap-2 border-t border-neutral-100 bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
                            <button
                                type="button"
                                onClick={closeModal}
                                className="rounded-xl border border-neutral-200 px-5 py-3 text-sm font-semibold text-neutral-600 hover:bg-neutral-50"
                            >
                                Batal
                            </button>

                            <button
                                type="submit"
                                disabled={saving}
                                className={`rounded-xl px-6 py-3 text-sm font-semibold text-white disabled:opacity-50 ${
                                    editingId !== null
                                        ? 'bg-neutral-950 hover:bg-neutral-800'
                                        : 'bg-primary-500 hover:bg-primary-600'
                                }`}
                            >
                                {saving
                                    ? 'Menyimpan...'
                                    : editingId !== null
                                      ? 'Simpan Perubahan'
                                      : 'Simpan Organisasi'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* DETAIL MODAL */}
            {detailOrganization && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-6"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setDetailOrganization(null);
                        }
                    }}
                >
                    <div className="mobile-standard-detail-dialog flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                        <div className="flex shrink-0 items-center justify-between border-b border-neutral-100 px-5 py-4 sm:px-6">
                            <div>
                                <h2 className="font-bold text-neutral-950">
                                    Detail Organisasi
                                </h2>
                                <p className="mt-1 text-xs text-neutral-500">
                                    {detailOrganization.code}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setDetailOrganization(null)}
                                aria-label="Tutup detail organisasi"
                                className="rounded-xl p-2 text-neutral-500 hover:bg-neutral-100"
                            >
                                <Icon name="x" size={19} />
                            </button>
                        </div>

                        <div className="grid min-h-0 min-w-0 flex-1 gap-5 overflow-y-auto p-4 sm:p-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                            <div className="min-w-0">
                                <ModalImageGallery
                                    key={`${detailOrganization.id}-organization`}
                                    images={
                                        detailOrganization.imageUrls.length
                                            ? detailOrganization.imageUrls
                                            : detailOrganization.photo
                                              ? [detailOrganization.photo]
                                              : []
                                    }
                                    label="Logo organisasi"
                                    altText={detailOrganization.name}
                                    fallback="content"
                                />
                            </div>

                            <div className="min-w-0 space-y-5">
                                <section>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="rounded-lg bg-neutral-100 px-2.5 py-1.5 text-[11px] font-semibold text-neutral-700">
                                            {detailOrganization.type}
                                        </span>
                                        <StatusBadge
                                            status={detailOrganization.status}
                                        />
                                    </div>
                                    <h3 className="mt-3 break-words text-xl font-bold text-neutral-950">
                                        {detailOrganization.name}
                                    </h3>
                                    <p className="mt-1 text-xs text-neutral-400">
                                        Terdaftar{' '}
                                        {formatDate(detailOrganization.createdAt)}
                                    </p>
                                </section>

                                <section>
                                    <h4 className="mb-3 border-b border-neutral-100 pb-3 text-xs font-bold uppercase tracking-wider text-neutral-800">
                                        Informasi Umum
                                    </h4>
                                    <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
                                        <DetailBox
                                            label="Kode Organisasi"
                                            value={detailOrganization.code || '-'}
                                        />
                                        <DetailBox
                                            label="Nama Organisasi"
                                            value={detailOrganization.name}
                                        />
                                        <DetailBox
                                            label="Jenis Organisasi"
                                            value={detailOrganization.type}
                                        />
                                        <DetailBox
                                            label="Fakultas / Unit"
                                            value={detailOrganization.faculty}
                                        />
                                        <DetailBox
                                            label="Nama Ketua"
                                            value={detailOrganization.leader}
                                        />
                                        <DetailBox
                                            label="Jumlah Anggota"
                                            value={`${detailOrganization.memberCount} orang`}
                                        />
                                        <DetailBox
                                            label="Email"
                                            value={detailOrganization.email || '-'}
                                        />
                                        <DetailBox
                                            label="Nomor Kontak"
                                            value={detailOrganization.phone || '-'}
                                        />
                                        <DetailBox
                                            label="Status"
                                            value={
                                                <StatusBadge
                                                    status={detailOrganization.status}
                                                />
                                            }
                                        />
                                        <DetailBox
                                            label="Tanggal Terdaftar"
                                            value={formatDate(
                                                detailOrganization.createdAt,
                                            )}
                                        />
                                    </div>
                                </section>

                                <section>
                                    <h4 className="mb-3 border-b border-neutral-100 pb-3 text-xs font-bold uppercase tracking-wider text-neutral-800">
                                        Deskripsi Organisasi
                                    </h4>
                                    <p className="whitespace-pre-line break-words text-sm leading-6 text-neutral-600">
                                        {detailOrganization.description ||
                                            'Belum ada deskripsi organisasi.'}
                                    </p>
                                </section>
                            </div>
                        </div>

                        <div className="flex shrink-0 justify-end gap-2 border-t border-neutral-100 bg-white px-5 py-4 sm:px-6">
                            <button
                                type="button"
                                onClick={() => openEditModal(detailOrganization)}
                                className="inline-flex items-center gap-2 rounded-xl bg-neutral-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-neutral-800"
                            >
                                <Icon name="pencil" size={15} />
                                Edit Organisasi
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* DELETE CONFIRMATION */}
            <ConfirmDeleteDialog
                open={deleteId !== null}
                title="Hapus organisasi?"
                description="Data organisasi akan dihapus permanen. Pastikan organisasi ini tidak sedang digunakan pada data peminjaman."
                onCancel={() => setDeleteId(null)}
                onConfirm={() => void confirmDelete()}
                loading={saving}
            />
            <ImagePreviewModal
                preview={previewModal}
                heading="Pratinjau Logo Organisasi"
                onClose={closePhotoPreview}
                onIndexChange={changePhotoPreviewIndex}
            />
        </DashboardLayout>
    );
}

function DetailBox({
    label,
    value,
}: {
    label: string;
    value: ReactNode;
}) {
    return (
        <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3">
            <p className="text-[11px] text-neutral-500">{label}</p>
            <p className="mt-1 break-words text-sm font-semibold text-neutral-800">
                {value}
            </p>
        </div>
    );
}
