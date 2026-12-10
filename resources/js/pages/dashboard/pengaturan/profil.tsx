import { useEffect, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import DashboardLayout from '../../../components/layouts/DashboardLayout';
import DashboardPageBanner from '../../../components/dashboard/DashboardPageBanner';
import FallbackImage from '../../../components/FallbackImage';
import ProfileImageCropDialog from '../../../components/dashboard/ProfileImageCropDialog';
import ImageUrlInputList from '../../../components/dashboard/ImageUrlInputList';
import Icon from '../../../components/Icon';
import { Head } from '../../../lib/next-compat';
import {
    managementErrorMessage,
    managementRequest,
    publishMutationFeedback,
} from '../../../lib/management-client';

type UserRole = 'admin' | 'pengelola' | 'peminjam';
type BorrowerType = 'mahasiswa' | 'dosen' | 'staf' | 'eksternal' | '';
type Profile = {
    id: string;
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    borrowerType: BorrowerType;
    identityNumber: string;
    faculty: string;
    studyProgram: string;
    enrollmentYear: string;
    unitName: string;
    position: string;
    organizationName: string;
    borrowingContext: string;
    address: string;
    avatar: string;
    imageUrls: string[];
    createdAt: string;
};
type FieldErrors = Record<string, string>;
type AcademicCatalog = {
    faculties: { id: string; name: string }[];
    studyPrograms: { id: string; name: string; facultyId: string }[];
};
type PasswordForm = {
    currentPassword: string;
    password: string;
    passwordConfirmation: string;
};

const emptyProfile: Profile = {
    id: '',
    name: '',
    email: '',
    phone: '',
    role: 'peminjam',
    borrowerType: '',
    identityNumber: '',
    faculty: '',
    studyProgram: '',
    enrollmentYear: '',
    unitName: '',
    position: '',
    organizationName: '',
    borrowingContext: '',
    address: '',
    avatar: '',
    imageUrls: [],
    createdAt: '',
};

const emptyPasswordForm: PasswordForm = {
    currentPassword: '',
    password: '',
    passwordConfirmation: '',
};

const inputClass =
    'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-500 focus:ring-2 focus:ring-neutral-100 disabled:cursor-not-allowed disabled:bg-neutral-50 disabled:text-neutral-400';
const photoActionTextClass = 'text-xs leading-4 font-semibold';

function ProfileField({
    label,
    name,
    value,
    onChange,
    error,
    hint,
    required = false,
    disabled = false,
    type = 'text',
    autoComplete,
    children,
}: {
    label: string;
    name: string;
    value: string;
    onChange: (value: string) => void;
    error?: string;
    hint?: string;
    required?: boolean;
    disabled?: boolean;
    type?: string;
    autoComplete?: string;
    children?: ReactNode;
}) {
    return (
        <label className="block space-y-2">
            <span className="text-xs font-semibold text-neutral-700">
                {label}
                {required && ' *'}
            </span>
            {children ?? (
                <input
                    id={name}
                    name={name}
                    type={type}
                    autoComplete={autoComplete}
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    required={required}
                    disabled={disabled}
                    className={inputClass}
                />
            )}
            {hint && <span className="block text-[11px] text-neutral-400">{hint}</span>}
            {error && <span className="block text-xs text-red-600">{error}</span>}
        </label>
    );
}

function normalizedProfile(user: Profile): Profile {
    return { ...emptyProfile, ...user, borrowerType: user.borrowerType ?? '' };
}

export default function ProfilePage() {
    const [profile, setProfile] = useState(emptyProfile);
    const [form, setForm] = useState(emptyProfile);
    const [photo, setPhoto] = useState<File | null>(null);
    const [photoPreview, setPhotoPreview] = useState('');
    const [cropCandidate, setCropCandidate] = useState<File | null>(null);
    const [removePhoto, setRemovePhoto] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [loadError, setLoadError] = useState('');
    const [academicCatalogError, setAcademicCatalogError] = useState('');
    const [academicCatalog, setAcademicCatalog] = useState<AcademicCatalog>({
        faculties: [],
        studyPrograms: [],
    });
    const [errors, setErrors] = useState<FieldErrors>({});
    const [message, setMessage] = useState('');
    const [messageType, setMessageType] = useState<'success' | 'error' | ''>(
        '',
    );
    const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
    const [passwordForm, setPasswordForm] =
        useState<PasswordForm>(emptyPasswordForm);
    const [passwordErrors, setPasswordErrors] = useState<FieldErrors>({});
    const [passwordSaving, setPasswordSaving] = useState(false);
    const [passwordMessage, setPasswordMessage] = useState('');
    const [passwordMessageType, setPasswordMessageType] = useState<
        'success' | 'error' | ''
    >('');

    useEffect(() => {
        let active = true;
        managementRequest<{ user: Profile }>('/api/profile')
            .then(({ user }) => {
                if (!active) return;
                const next = normalizedProfile(user);
                setProfile(next);
                setForm(next);
            })
            .catch((error: unknown) => {
                if (active) setLoadError(managementErrorMessage(error));
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        let active = true;
        managementRequest<AcademicCatalog>('/api/academic-catalog')
            .then((catalog) => {
                if (active) setAcademicCatalog(catalog);
            })
            .catch((error: unknown) => {
                if (active) setAcademicCatalogError(managementErrorMessage(error));
            });
        return () => {
            active = false;
        };
    }, []);

    const availableFaculties = academicCatalog.faculties.map((faculty) => ({
        value: faculty.name,
        label: faculty.name,
    }));
    const selectedFaculty = academicCatalog.faculties.find(
        (faculty) => faculty.name === form.faculty,
    );
    const availableStudyPrograms = academicCatalog.studyPrograms
        .filter((program) => program.facultyId === selectedFaculty?.id)
        .map((program) => ({ value: program.name, label: program.name }));
    const facultyOptions =
        form.faculty &&
        !availableFaculties.some((faculty) => faculty.value === form.faculty)
            ? [
                  {
                      value: form.faculty,
                      label: `${form.faculty} (data lama)`,
                  },
                  ...availableFaculties,
              ]
            : availableFaculties;
    const studyProgramOptions =
        form.studyProgram &&
        !availableStudyPrograms.some(
            (program) => program.value === form.studyProgram,
        )
            ? [
                  {
                      value: form.studyProgram,
                      label: `${form.studyProgram} (data lama)`,
                  },
                  ...availableStudyPrograms,
              ]
            : availableStudyPrograms;

    useEffect(() => {
        if (!photo) {
            setPhotoPreview(
                removePhoto
                    ? form.imageUrls[0] ?? ''
                    : form.avatar || form.imageUrls[0] || '',
            );
            return;
        }
        const previewUrl = URL.createObjectURL(photo);
        setPhotoPreview(previewUrl);
        return () => URL.revokeObjectURL(previewUrl);
    }, [photo, form.avatar, form.imageUrls, removePhoto]);

    function update<K extends keyof Profile>(key: K, value: Profile[K]) {
        setForm((current) => ({ ...current, [key]: value }));
        setErrors((current) => ({ ...current, [key]: '' }));
        setMessage('');
        setMessageType('');
    }

    async function saveProfile(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (cropCandidate) return;
        setSaving(true);
        setErrors({});
        setMessage('');
        setMessageType('');

        const body = new FormData();
        body.set('name', form.name);
        body.set('email', form.email);
        body.set('phone', form.phone);
        body.set('borrower_type', form.borrowerType);
        body.set('identity_number', form.identityNumber);
        body.set('faculty', form.faculty);
        body.set('study_program', form.studyProgram);
        body.set('enrollment_year', form.enrollmentYear);
        body.set('unit_name', form.unitName);
        body.set('position', form.position);
        body.set('organization_name', form.organizationName);
        body.set('borrowing_context', form.borrowingContext);
        body.set('address', form.address);
        body.set('imageUrls', JSON.stringify(form.imageUrls));
        body.set('removePhoto', String(removePhoto));
        if (photo) body.set('photo', photo, photo.name);

        try {
            const response = await fetch('/api/profile', {
                method: 'PATCH',
                headers: { Accept: 'application/json' },
                body,
            });
            const result = (await response.json()) as {
                user?: Profile;
                message?: string;
                errors?: FieldErrors;
            };
            if (!response.ok || !result.user) {
                publishMutationFeedback('PATCH', '/api/profile', false);
                setErrors(result.errors ?? {});
                setMessage(result.message ?? 'Profil tidak berhasil disimpan.');
                setMessageType('error');
                return;
            }

            publishMutationFeedback('PATCH', '/api/profile', true);
            window.dispatchEvent(new Event('fams:data-changed'));
            const next = normalizedProfile(result.user);
            setProfile(next);
            setForm(next);
            setPhoto(null);
            setRemovePhoto(false);
            setMessage('Profil berhasil diperbarui.');
            setMessageType('success');
            window.dispatchEvent(
                new CustomEvent('fams:profile-updated', { detail: next }),
            );
        } catch (error) {
            publishMutationFeedback('PATCH', '/api/profile', false);
            setMessage(managementErrorMessage(error));
            setMessageType('error');
        } finally {
            setSaving(false);
        }
    }

    function updatePasswordField<K extends keyof PasswordForm>(
        key: K,
        value: PasswordForm[K],
    ) {
        setPasswordForm((current) => ({ ...current, [key]: value }));
        const errorKey =
            key === 'currentPassword'
                ? 'current_password'
                : key === 'passwordConfirmation'
                  ? 'password_confirmation'
                  : 'password';
        setPasswordErrors((current) => ({ ...current, [errorKey]: '' }));
        setPasswordMessage('');
        setPasswordMessageType('');
    }

    function closePasswordDialog() {
        if (passwordSaving) return;
        setPasswordDialogOpen(false);
        setPasswordForm(emptyPasswordForm);
        setPasswordErrors({});
        setPasswordMessage('');
        setPasswordMessageType('');
    }

    async function savePassword(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setPasswordSaving(true);
        setPasswordErrors({});
        setPasswordMessage('');
        setPasswordMessageType('');

        try {
            const response = await fetch('/api/profile/password', {
                method: 'PATCH',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    current_password: passwordForm.currentPassword,
                    password: passwordForm.password,
                    password_confirmation: passwordForm.passwordConfirmation,
                }),
            });
            const result = (await response.json()) as {
                message?: string;
                errors?: FieldErrors;
            };
            if (!response.ok) {
                publishMutationFeedback(
                    'PATCH',
                    '/api/profile/password',
                    false,
                );
                setPasswordErrors(result.errors ?? {});
                setPasswordMessage(
                    result.message ?? 'Password tidak berhasil diperbarui.',
                );
                setPasswordMessageType('error');
                return;
            }

            publishMutationFeedback('PATCH', '/api/profile/password', true);
            window.dispatchEvent(new Event('fams:data-changed'));
            setPasswordDialogOpen(false);
            setPasswordForm(emptyPasswordForm);
            setPasswordErrors({});
            setPasswordMessage(
                result.message ?? 'Password berhasil diperbarui.',
            );
            setPasswordMessageType('success');
        } catch (error) {
            publishMutationFeedback(
                'PATCH',
                '/api/profile/password',
                false,
            );
            setPasswordMessage(managementErrorMessage(error));
            setPasswordMessageType('error');
        } finally {
            setPasswordSaving(false);
        }
    }

    const roleLabel =
        profile.role === 'admin'
            ? 'Administrator'
            : profile.role === 'pengelola'
              ? 'Pengelola'
              : 'Peminjam';
    const borrowerFieldsDisabled = profile.role !== 'peminjam';
    return (
        <DashboardLayout>
            <Head title="Profil Saya — FAMS" />
            <div className="w-full space-y-6">
                <DashboardPageBanner
                    eyebrow="Akun & Preferensi"
                    title="Profil Saya"
                    description="Periksa dan perbarui informasi akun, identitas, afiliasi, serta foto profil Anda."
                />

                {loadError && (
                    <div
                        role="alert"
                        className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
                    >
                        <Icon name="alert-circle" size={18} />
                        <div className="flex-1">{loadError}</div>
                        <button
                            type="button"
                            onClick={() => window.location.reload()}
                            className="font-semibold underline"
                        >
                            Coba lagi
                        </button>
                    </div>
                )}

                {academicCatalogError && (
                    <div
                        role="alert"
                        className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
                    >
                        Data fakultas dan program studi tidak dapat dimuat:
                        {' '}{academicCatalogError} Profil tetap dapat diperbarui,
                        tetapi pilihan afiliasi mungkin tidak tersedia.
                    </div>
                )}

                {loading ? (
                    <div className="rounded-2xl border border-neutral-200 bg-white p-8 text-sm text-neutral-500">
                        Memuat profil...
                    </div>
                ) : loadError ? null : (
                    <form onSubmit={saveProfile} className="space-y-6">
                        <section className="grid gap-6 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-7 lg:grid-cols-[18rem_minmax(0,1fr)]">
                            <div className="flex w-full max-w-72 flex-col items-center justify-self-center rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-center">
                                <div className="flex aspect-square w-full max-w-64 items-center justify-center overflow-hidden rounded-2xl border-2 border-neutral-300 bg-primary-500 text-3xl font-semibold text-white shadow-sm">
                                    <FallbackImage
                                        src={photoPreview}
                                        fallback="profile"
                                        alt={`Foto profil ${form.name}`}
                                        className="h-full w-full object-cover"
                                    />
                                </div>
                                <div className="mt-4 flex w-full max-w-64 flex-col gap-2 sm:flex-row">
                                    <label className="inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-neutral-700 transition hover:bg-neutral-100">
                                        <Icon name="image-plus" size={15} />
                                        <span className={photoActionTextClass}>
                                            Ganti foto
                                        </span>
                                        <input
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            className="sr-only"
                                            onChange={(event) => {
                                                const file =
                                                    event.target.files?.[0] ??
                                                    null;
                                                event.target.value = '';
                                                setCropCandidate(file);
                                                setErrors((current) => ({
                                                    ...current,
                                                    photo: '',
                                                }));
                                            }}
                                        />
                                    </label>
                                    {!removePhoto &&
                                        ((form.avatar &&
                                            !form.imageUrls.includes(
                                                form.avatar,
                                            )) ||
                                            photo) && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setPhoto(null);
                                                    setRemovePhoto(true);
                                                }}
                                                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-red-700 transition hover:bg-red-100"
                                            >
                                                <Icon name="trash-2" size={15} />
                                                <span
                                                    className={photoActionTextClass}
                                                >
                                                    Hapus foto
                                                </span>
                                            </button>
                                        )}
                                </div>
                                {errors.photo && (
                                    <p className="mt-2 text-xs text-red-600">
                                        {errors.photo}
                                    </p>
                                )}
                                <p className="mt-4 text-[10px] leading-5 text-neutral-400">
                                    JPG, PNG, atau WEBP. Maksimal 5 MB.
                                </p>
                            </div>

                            <div className="space-y-6">
                                <div>
                                    <h2 className="text-sm font-semibold text-neutral-900">
                                        Informasi Akun
                                    </h2>
                                    <p className="mt-1 text-xs text-neutral-500">
                                        Data utama untuk masuk dan menghubungi Anda.
                                    </p>
                                </div>
                                <div className="grid gap-4 md:grid-cols-2">
                                    <ProfileField
                                        label="Nama lengkap"
                                        name="name"
                                        value={form.name}
                                        onChange={(value) => update('name', value)}
                                        error={errors.name}
                                        required
                                    />
                                    <ProfileField
                                        label="Email"
                                        name="email"
                                        type="email"
                                        value={form.email}
                                        onChange={(value) => update('email', value)}
                                        error={errors.email}
                                        required
                                    />
                                    <ProfileField
                                        label="Nomor handphone"
                                        name="phone"
                                        type="tel"
                                        value={form.phone}
                                        onChange={(value) => update('phone', value)}
                                        error={errors.phone}
                                        required
                                    />
                                    <ProfileField
                                        label="Role akun"
                                        name="role"
                                        value={roleLabel}
                                        onChange={() => undefined}
                                        disabled
                                        hint="Role dikelola oleh administrator."
                                    />
                                    <div className="md:col-span-2">
                                        <ImageUrlInputList
                                            value={form.imageUrls}
                                            max={1}
                                            onChange={(imageUrls) =>
                                                update('imageUrls', imageUrls)
                                            }
                                        />
                                    </div>
                                </div>
                            </div>
                        </section>

                        <section className="space-y-5 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-7">
                            <div>
                                <h2 className="text-sm font-semibold text-neutral-900">
                                    Identitas & Afiliasi
                                </h2>
                                <p className="mt-1 text-xs text-neutral-500">
                                    Informasi identitas dan unit organisasi yang
                                    terkait dengan akun.
                                </p>
                            </div>
                            <div className="grid gap-4 md:grid-cols-2">
                                <ProfileField
                                    label="Tipe peminjam"
                                    name="borrowerType"
                                    value={form.borrowerType}
                                    onChange={(value) =>
                                        update('borrowerType', value as BorrowerType)
                                    }
                                    error={errors.borrower_type}
                                    disabled={borrowerFieldsDisabled}
                                    hint={
                                        borrowerFieldsDisabled
                                            ? 'Tidak berlaku untuk role akun ini.'
                                            : undefined
                                    }
                                >
                                    <select
                                        id="borrowerType"
                                        name="borrower_type"
                                        value={form.borrowerType}
                                        onChange={(event) =>
                                            update(
                                                'borrowerType',
                                                event.target.value as BorrowerType,
                                            )
                                        }
                                        disabled={borrowerFieldsDisabled}
                                        className={inputClass}
                                    >
                                        <option value="">Pilih tipe peminjam</option>
                                        <option value="mahasiswa">Mahasiswa</option>
                                        <option value="dosen">Dosen</option>
                                        <option value="staf">Tenaga Kependidikan</option>
                                        <option value="eksternal">Pihak Eksternal</option>
                                    </select>
                                </ProfileField>
                                <ProfileField
                                    label="NIM / NIP / NIK"
                                    name="identityNumber"
                                    value={form.identityNumber}
                                    onChange={(value) =>
                                        update('identityNumber', value)
                                    }
                                    error={errors.identity_number}
                                />
                                <ProfileField
                                    label="Fakultas"
                                    name="faculty"
                                    value={form.faculty}
                                    onChange={(value) => {
                                        update('faculty', value);
                                        update('studyProgram', '');
                                    }}
                                    error={errors.faculty}
                                >
                                    <select
                                        id="faculty"
                                        name="faculty"
                                        value={form.faculty}
                                        onChange={(event) => {
                                            update('faculty', event.target.value);
                                            update('studyProgram', '');
                                        }}
                                        className={inputClass}
                                    >
                                        <option value="">Pilih fakultas</option>
                                        {facultyOptions.map((option) => (
                                            <option
                                                key={option.value}
                                                value={option.value}
                                            >
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                </ProfileField>
                                <ProfileField
                                    label="Program studi"
                                    name="studyProgram"
                                    value={form.studyProgram}
                                    onChange={(value) =>
                                        update('studyProgram', value)
                                    }
                                    error={errors.study_program}
                                    disabled={borrowerFieldsDisabled}
                                >
                                    <select
                                        id="studyProgram"
                                        name="study_program"
                                        value={form.studyProgram}
                                        onChange={(event) =>
                                            update(
                                                'studyProgram',
                                                event.target.value,
                                            )
                                        }
                                        disabled={borrowerFieldsDisabled}
                                        className={inputClass}
                                    >
                                        <option value="">
                                            Pilih program studi
                                        </option>
                                        {studyProgramOptions.map((option) => (
                                            <option
                                                key={option.value}
                                                value={option.value}
                                            >
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                </ProfileField>
                                <ProfileField
                                    label="Tahun angkatan"
                                    name="enrollmentYear"
                                    type="number"
                                    value={form.enrollmentYear}
                                    onChange={(value) =>
                                        update('enrollmentYear', value)
                                    }
                                    error={errors.enrollment_year}
                                    disabled={borrowerFieldsDisabled}
                                    hint={
                                        borrowerFieldsDisabled
                                            ? 'Khusus akun mahasiswa.'
                                            : undefined
                                    }
                                />
                                <ProfileField
                                    label="Unit kerja"
                                    name="unitName"
                                    value={form.unitName}
                                    onChange={(value) => update('unitName', value)}
                                    error={errors.unit_name}
                                />
                                <ProfileField
                                    label="Jabatan"
                                    name="position"
                                    value={form.position}
                                    onChange={(value) => update('position', value)}
                                    error={errors.position}
                                />
                                <ProfileField
                                    label="Organisasi / instansi"
                                    name="organizationName"
                                    value={form.organizationName}
                                    onChange={(value) =>
                                        update('organizationName', value)
                                    }
                                    error={errors.organization_name}
                                    disabled={borrowerFieldsDisabled}
                                />
                                <ProfileField
                                    label="Konteks peminjaman"
                                    name="borrowingContext"
                                    value={form.borrowingContext}
                                    onChange={(value) =>
                                        update('borrowingContext', value)
                                    }
                                    error={errors.borrowing_context}
                                    disabled={borrowerFieldsDisabled}
                                    hint={
                                        borrowerFieldsDisabled
                                            ? 'Khusus akun peminjam.'
                                            : undefined
                                    }
                                >
                                    <select
                                        id="borrowingContext"
                                        name="borrowing_context"
                                        value={form.borrowingContext}
                                        onChange={(event) =>
                                            update(
                                                'borrowingContext',
                                                event.target.value,
                                            )
                                        }
                                        disabled={borrowerFieldsDisabled}
                                        className={inputClass}
                                    >
                                        <option value="">Pilih konteks</option>
                                        <option value="pribadi">Pribadi</option>
                                        <option value="organisasi">Organisasi</option>
                                    </select>
                                </ProfileField>
                            </div>
                            <ProfileField
                                label="Alamat"
                                name="address"
                                value={form.address}
                                onChange={(value) => update('address', value)}
                                error={errors.address}
                            >
                                <textarea
                                    id="address"
                                    name="address"
                                    rows={4}
                                    maxLength={2000}
                                    value={form.address}
                                    onChange={(event) =>
                                        update('address', event.target.value)
                                    }
                                    className={inputClass}
                                />
                            </ProfileField>
                        </section>

                        <section className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
                            <div>
                                <h2 className="text-sm font-semibold text-neutral-900">
                                    Password
                                </h2>
                                <p className="mt-1 text-xs text-neutral-500">
                                    Password tidak ditampilkan di profil. Gunakan
                                    tombol ini untuk memperbaruinya dengan aman.
                                </p>
                                {passwordMessage &&
                                    !passwordDialogOpen &&
                                    passwordMessageType === 'success' && (
                                        <p
                                            role="status"
                                            className="mt-2 text-xs text-green-700"
                                        >
                                            {passwordMessage}
                                        </p>
                                    )}
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setPasswordForm(emptyPasswordForm);
                                    setPasswordErrors({});
                                    setPasswordMessage('');
                                    setPasswordMessageType('');
                                    setPasswordDialogOpen(true);
                                }}
                                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-neutral-200 px-4 py-3 text-sm font-semibold text-neutral-800 transition hover:bg-neutral-50"
                            >
                                <Icon name="shield" size={16} />
                                Ubah password
                            </button>
                        </section>

                        {message && (
                            <p
                                role="status"
                                className={`rounded-xl border px-4 py-3 text-sm ${
                                    messageType === 'error'
                                        ? 'border-red-200 bg-red-50 text-red-700'
                                        : 'border-green-200 bg-green-50 text-green-700'
                                }`}
                            >
                                {message}
                            </p>
                        )}
                        <div className="flex flex-col-reverse justify-between gap-3 sm:flex-row sm:items-center">
                            <p className="text-xs text-neutral-400">
                                Terdaftar sejak{' '}
                                {profile.createdAt
                                    ? new Date(
                                          `${profile.createdAt}T00:00:00`,
                                      ).toLocaleDateString('id-ID', {
                                          day: 'numeric',
                                          month: 'long',
                                          year: 'numeric',
                                      })
                                    : '—'}
                            </p>
                            <button
                                type="submit"
                                disabled={saving}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-neutral-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-wait disabled:opacity-60"
                            >
                                <Icon name={saving ? 'clock' : 'save'} size={16} />
                                {saving ? 'Menyimpan...' : 'Simpan perubahan'}
                            </button>
                        </div>
                    </form>
                )}

                {passwordDialogOpen && (
                    <div
                        className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                closePasswordDialog();
                            }
                        }}
                    >
                        <section
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="password-dialog-title"
                            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
                        >
                            <div className="flex items-start justify-between gap-4">
                                <div>
                                    <h2
                                        id="password-dialog-title"
                                        className="text-lg font-semibold text-neutral-900"
                                    >
                                        Perbarui password
                                    </h2>
                                    <p className="mt-1 text-sm text-neutral-500">
                                        Masukkan password saat ini, lalu
                                        konfirmasi password baru.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    aria-label="Tutup popup password"
                                    onClick={closePasswordDialog}
                                    className="rounded-lg p-2 text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
                                >
                                    <Icon name="close" size={18} />
                                </button>
                            </div>

                            <form
                                onSubmit={savePassword}
                                className="mt-6 space-y-4"
                            >
                                <ProfileField
                                    label="Password saat ini"
                                    name="current_password"
                                    type="password"
                                    value={passwordForm.currentPassword}
                                    autoComplete="current-password"
                                    onChange={(value) =>
                                        updatePasswordField(
                                            'currentPassword',
                                            value,
                                        )
                                    }
                                    error={passwordErrors.current_password}
                                    required
                                />
                                <ProfileField
                                    label="Password baru"
                                    name="new_password"
                                    type="password"
                                    value={passwordForm.password}
                                    onChange={(value) =>
                                        updatePasswordField('password', value)
                                    }
                                    error={passwordErrors.password}
                                    required
                                >
                                    <input
                                        id="new_password"
                                        name="password"
                                        type="password"
                                        autoComplete="new-password"
                                        minLength={8}
                                        maxLength={255}
                                        value={passwordForm.password}
                                        onChange={(event) =>
                                            updatePasswordField(
                                                'password',
                                                event.target.value,
                                            )
                                        }
                                        required
                                        className={inputClass}
                                    />
                                </ProfileField>
                                <ProfileField
                                    label="Konfirmasi password baru"
                                    name="password_confirmation"
                                    type="password"
                                    value={passwordForm.passwordConfirmation}
                                    onChange={(value) =>
                                        updatePasswordField(
                                            'passwordConfirmation',
                                            value,
                                        )
                                    }
                                    error={
                                        passwordErrors.password_confirmation
                                    }
                                    required
                                >
                                    <input
                                        id="password_confirmation"
                                        name="password_confirmation"
                                        type="password"
                                        autoComplete="new-password"
                                        minLength={8}
                                        maxLength={255}
                                        value={
                                            passwordForm.passwordConfirmation
                                        }
                                        onChange={(event) =>
                                            updatePasswordField(
                                                'passwordConfirmation',
                                                event.target.value,
                                            )
                                        }
                                        required
                                        className={inputClass}
                                    />
                                </ProfileField>

                                {passwordMessage &&
                                    passwordMessageType === 'error' && (
                                        <p
                                            role="alert"
                                            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                                        >
                                            {passwordMessage}
                                        </p>
                                    )}

                                <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                                    <button
                                        type="button"
                                        onClick={closePasswordDialog}
                                        disabled={passwordSaving}
                                        className="rounded-xl border border-neutral-200 px-4 py-3 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-50"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={passwordSaving}
                                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-neutral-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-wait disabled:opacity-60"
                                    >
                                        <Icon
                                            name={passwordSaving ? 'clock' : 'save'}
                                            size={16}
                                        />
                                        {passwordSaving
                                            ? 'Menyimpan...'
                                            : 'Konfirmasi perubahan'}
                                    </button>
                                </div>
                            </form>
                        </section>
                    </div>
                )}
                <ProfileImageCropDialog
                    file={cropCandidate}
                    onCancel={() => setCropCandidate(null)}
                    onConfirm={(croppedFile) => {
                        setPhoto(croppedFile);
                        setRemovePhoto(false);
                        setCropCandidate(null);
                    }}
                />
            </div>
        </DashboardLayout>
    );
}