import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from '../Icon';
import {
    managementErrorMessage,
    managementRequest,
} from '../../lib/management-client';
import {
    createMasterDataTemplate,
    masterDataImportConfigurations,
    parseMasterDataXlsx,
    type MasterDataEntity,
} from '../../lib/master-data-xlsx';

type Props = {
    entity: MasterDataEntity;
    onImported: () => Promise<void>;
    compactOnMobile?: boolean;
};

type ImportResult = {
    successful: number;
    errors: string[];
};

function getResponseMessage(payload: unknown) {
    return typeof payload === 'object' &&
        payload !== null &&
        'message' in payload &&
        typeof payload.message === 'string'
        ? payload.message
        : 'Data tidak dapat disimpan. Periksa kembali isi baris.';
}

function validateImportChoices(
    entity: MasterDataEntity,
    values: Record<string, string>,
) {
    for (const column of masterDataImportConfigurations[entity].columns) {
        const value = values[column.key]?.trim() ?? '';
        if (column.choices && value && !column.choices.includes(value)) {
            const label = column.header.split(' *')[0].split(' (')[0];
            throw new Error(
                `Nilai "${value}" pada kolom ${label} tidak valid. Pilih: ${column.choices.join(', ')}.`,
            );
        }
    }
}

type ImportPayload = {
    body: FormData | string;
    headers: Record<string, string>;
};

function createImportPayload(
    entity: MasterDataEntity,
    values: Record<string, string>,
    referenceIds: ReadonlyMap<string, string>,
): ImportPayload {
    if (entity === 'faqs') {
        return {
            body: JSON.stringify({
                question: values.question?.trim() ?? '',
                answer: values.answer?.trim() ?? '',
                showOnLanding: values.showOnLanding === 'Ya',
                sortOrder: Number(values.sortOrder),
            }),
            headers: { 'Content-Type': 'application/json' },
        };
    }

    const formData = new FormData();
    const set = (key: string, value: string | undefined) => {
        formData.set(key, value?.trim() ?? '');
    };
    const setImageUrl = () => {
        const url = values.imageUrl?.trim();
        formData.set('imageUrls', JSON.stringify(url ? [url] : []));
    };

    if (entity === 'locations') {
        for (const key of [
            'code',
            'name',
            'type',
            'address',
            'area',
            'responsible',
            'phone',
            'description',
        ]) {
            set(key, values[key]);
        }
        setImageUrl();
        return { body: formData, headers: {} };
    }

    if (entity === 'rooms' || entity === 'items') {
        const locationCode = values.locationCode?.trim().toUpperCase() ?? '';
        const locationId = referenceIds.get(locationCode);
        if (!locationId) {
            throw new Error(
                `Kode lokasi "${values.locationCode?.trim() || '-'}" tidak ditemukan. Buat lokasi terlebih dahulu atau periksa kembali kodenya.`,
            );
        }
        set('locationId', locationId);

        if (entity === 'rooms') {
            for (const key of [
                'code',
                'name',
                'type',
                'floor',
                'roomNumber',
                'capacity',
                'area',
                'responsiblePerson',
                'facilities',
                'description',
            ]) {
                set(key, values[key]);
            }
            setImageUrl();
            return { body: formData, headers: {} };
        }

        for (const key of [
            'code',
            'name',
            'category',
            'brand',
            'model',
            'specification',
            'unit',
            'responsiblePerson',
            'description',
            'status',
        ]) {
            set(key, values[key]);
        }
        setImageUrl();
        return { body: formData, headers: {} };
    }

    if (entity === 'assets') {
        const category = values.category?.trim() ?? '';
        const sourceCode = values.sourceCode?.trim().toUpperCase() ?? '';
        const sourceId = referenceIds.get(`${category}:${sourceCode}`);
        if (!sourceId) {
            throw new Error(
                `Kode ${category === 'Ruangan' ? 'ruangan' : 'barang'} "${values.sourceCode?.trim() || '-'}" tidak ditemukan. Pastikan kategori sesuai dan data master sudah terdaftar.`,
            );
        }
        set('category', category);
        set('itemId', category === 'Barang' ? sourceId : '');
        set('roomId', category === 'Ruangan' ? sourceId : '');
        for (const key of [
            'code',
            'quantity',
            'condition',
            'status',
            'acquisitionDate',
            'price',
            'fundingSource',
            'description',
        ]) {
            set(key, values[key]);
        }
        return { body: formData, headers: {} };
    }

    if (entity === 'users') {
        for (const key of [
            'name',
            'email',
            'phone',
            'role',
            'borrower_type',
            'identity_number',
            'faculty',
            'study_program',
            'enrollment_year',
            'unit_name',
            'position',
            'organization_name',
            'borrowing_context',
            'address',
        ]) {
            set(key, values[key]);
        }
        set('password', values.password);
        set('password_confirmation', values.password);
        setImageUrl();
        return { body: formData, headers: {} };
    }

    if (entity === 'organizations') {
        for (const key of [
            'code',
            'name',
            'type',
            'faculty',
            'leader',
            'email',
            'phone',
            'memberCount',
            'description',
            'status',
        ]) {
            set(key, values[key]);
        }
        setImageUrl();
        return { body: formData, headers: {} };
    }

    if (entity === 'faculties') {
        for (const key of ['code', 'name', 'description', 'sortOrder', 'status']) {
            set(key, values[key]);
        }
        return { body: formData, headers: {} };
    }

    if (entity === 'study-programs') {
        const facultyCode = values.facultyCode?.trim().toUpperCase() ?? '';
        const facultyId = referenceIds.get(facultyCode);
        if (!facultyId) {
            throw new Error(
                `Kode fakultas "${values.facultyCode?.trim() || '-'}" tidak ditemukan. Buat fakultas terlebih dahulu atau periksa kembali kodenya.`,
            );
        }
        for (const key of ['code', 'name', 'status']) {
            set(key, values[key]);
        }
        set('facultyId', facultyId);
        return { body: formData, headers: {} };
    }

    for (const key of [
        'title',
        'category',
        'tags',
        'excerpt',
        'content',
        'sortOrder',
    ]) {
        set(key, values[key]);
    }
    set('coverImageIndex', '0');
    set('isPublished', values.isPublished === 'Ya' ? 'true' : 'false');
    setImageUrl();
    return { body: formData, headers: {} };
}

export default function MasterDataImportControls({
    entity,
    onImported,
    compactOnMobile = false,
}: Props) {
    const configuration = masterDataImportConfigurations[entity];
    const fileInput = useRef<HTMLInputElement>(null);
    const [helpOpen, setHelpOpen] = useState(false);
    const [importOpen, setImportOpen] = useState(false);
    const [importing, setImporting] = useState(false);
    const [progress, setProgress] = useState({ completed: 0, total: 0 });
    const [importResult, setImportResult] = useState<ImportResult | null>(null);
    const [importError, setImportError] = useState('');
    const [templateError, setTemplateError] = useState('');

    function downloadTemplate() {
        setTemplateError('');
        try {
            const bytes = createMasterDataTemplate(entity);
            const buffer = new ArrayBuffer(bytes.byteLength);
            new Uint8Array(buffer).set(bytes);
            const fileUrl = URL.createObjectURL(
                new Blob([buffer], {
                    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                }),
            );
            const anchor = document.createElement('a');
            anchor.href = fileUrl;
            anchor.download = configuration.fileName;
            anchor.click();
            window.setTimeout(() => URL.revokeObjectURL(fileUrl), 1000);
        } catch (error: unknown) {
            setTemplateError(managementErrorMessage(error));
        }
    }

    async function importFile(file: File) {
        setImportError('');
        setImportResult(null);
        setImporting(true);
        setProgress({ completed: 0, total: 0 });

        try {
            const rows = await parseMasterDataXlsx(file, entity);
            setProgress({ completed: 0, total: rows.length });

            let referenceIds = new Map<string, string>();
            if (entity === 'rooms' || entity === 'items') {
                const response = await managementRequest<{
                    locations: Array<{ id: string; code: string }>;
                }>('/api/admin/locations', { cacheDurationMs: 0 });
                referenceIds = new Map(
                    response.locations.map((location) => [
                        location.code.trim().toUpperCase(),
                        location.id,
                    ]),
                );
            } else if (entity === 'study-programs') {
                const response = await managementRequest<{
                    faculties: Array<{ id: string; code: string }>;
                }>('/api/admin/faculties', { cacheDurationMs: 0 });
                referenceIds = new Map(
                    response.faculties.map((faculty) => [
                        faculty.code.trim().toUpperCase(),
                        faculty.id,
                    ]),
                );
            } else if (entity === 'assets') {
                const [items, rooms] = await Promise.all([
                    managementRequest<{
                        items: Array<{ id: string; code: string }>;
                    }>('/api/admin/items', { cacheDurationMs: 0 }),
                    managementRequest<{
                        rooms: Array<{ id: string; code: string }>;
                    }>('/api/admin/rooms', { cacheDurationMs: 0 }),
                ]);
                referenceIds = new Map([
                    ...items.items.map((item) => [
                        `Barang:${item.code.trim().toUpperCase()}`,
                        item.id,
                    ] as const),
                    ...rooms.rooms.map((room) => [
                        `Ruangan:${room.code.trim().toUpperCase()}`,
                        room.id,
                    ] as const),
                ]);
            }

            const errors: string[] = [];
            let successful = 0;
            const endpoint = configuration.endpoint;

            for (const [index, row] of rows.entries()) {
                setProgress({ completed: index + 1, total: rows.length });
                try {
                    validateImportChoices(entity, row.values);
                    const requestData = createImportPayload(
                        entity,
                        row.values,
                        referenceIds,
                    );
                    const response = await fetch(endpoint, {
                        method: 'POST',
                        headers: {
                            Accept: 'application/json',
                            ...requestData.headers,
                        },
                        body: requestData.body,
                    });
                    const payload: unknown = await response
                        .json()
                        .catch(() => null);
                    if (!response.ok) {
                        const message = getResponseMessage(payload);
                        errors.push(`Baris ${row.rowNumber}: ${message}`);
                        if (response.status === 401 || response.status === 403) {
                            break;
                        }
                        continue;
                    }
                    if (payload === null) {
                        errors.push(
                            `Baris ${row.rowNumber}: Respons server tidak dapat dibaca.`,
                        );
                        continue;
                    }
                    successful += 1;
                } catch (error: unknown) {
                    errors.push(
                        `Baris ${row.rowNumber}: ${managementErrorMessage(error)}`,
                    );
                }
            }

            if (successful > 0) {
                window.dispatchEvent(new Event('fams:data-changed'));
                try {
                    await onImported();
                } catch (error: unknown) {
                    errors.push(
                        `Data tersimpan, tetapi daftar belum dapat diperbarui: ${managementErrorMessage(error)}`,
                    );
                }
            }
            setImportResult({ successful, errors });
        } catch (error: unknown) {
            setImportError(managementErrorMessage(error));
        } finally {
            setImporting(false);
        }
    }

    return (
        <>
            <div className="flex flex-wrap items-center gap-2">
                <button
                    type="button"
                    aria-label="Unduh template XLSX"
                    title="Unduh template XLSX"
                    onClick={downloadTemplate}
                    className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:border-neutral-300 hover:bg-neutral-50 ${
                        compactOnMobile
                            ? 'master-data-import-compact-button'
                            : ''
                    }`}
                >
                    <Icon name="download" size={15} />
                    <span
                        className={
                            compactOnMobile
                                ? 'master-data-import-compact-label'
                                : undefined
                        }
                    >
                        Template XLSX
                    </span>
                </button>
                <button
                    type="button"
                    aria-label="Import Excel"
                    title="Import Excel"
                    onClick={() => {
                        setImportError('');
                        setImportResult(null);
                        setImportOpen(true);
                    }}
                    className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-primary-200 bg-primary-50 px-3 py-2 text-xs font-semibold text-primary-800 transition hover:border-primary-300 hover:bg-primary-100 ${
                        compactOnMobile
                            ? 'master-data-import-compact-button'
                            : ''
                    }`}
                >
                    <Icon name="upload" size={15} />
                    <span
                        className={
                            compactOnMobile
                                ? 'master-data-import-compact-label'
                                : undefined
                        }
                    >
                        Import Excel
                    </span>
                </button>
                <button
                    type="button"
                    onClick={() => setHelpOpen(true)}
                    aria-label="Panduan import Excel"
                    title="Panduan import Excel"
                    className="inline-flex size-10 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-600 transition hover:border-neutral-300 hover:bg-neutral-50"
                >
                    <Icon name="help-circle" size={17} />
                </button>
                {templateError && (
                    <p role="alert" className="w-full text-xs text-red-700">
                        Template gagal dibuat: {templateError}
                    </p>
                )}
            </div>

            {helpOpen &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[160] flex items-center justify-center bg-neutral-950/50 p-4 backdrop-blur-sm"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setHelpOpen(false);
                            }
                        }}
                    >
                        <section
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="master-import-help-title"
                            className="w-full max-w-lg overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl"
                        >
                            <div className="flex items-start justify-between gap-4 border-b border-neutral-100 p-5">
                                <div>
                                    <h2
                                        id="master-import-help-title"
                                        className="text-base font-bold text-neutral-900"
                                    >
                                        Panduan Import {configuration.name}
                                    </h2>
                                    <p className="mt-1 text-xs leading-5 text-neutral-500">
                                        Gunakan impor Excel untuk menambahkan
                                        banyak data sekaligus, bukan mengisi
                                        formulir satu per satu.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setHelpOpen(false)}
                                    aria-label="Tutup panduan"
                                    className="flex size-9 shrink-0 items-center justify-center rounded-lg text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
                                >
                                    <Icon name="close" size={17} />
                                </button>
                            </div>

                            <div className="space-y-3 p-5 text-sm leading-6 text-neutral-700">
                                <ol className="list-decimal space-y-2 pl-5">
                                    <li>
                                        Unduh template XLSX, lalu isi satu
                                        baris untuk setiap data.
                                    </li>
                                    <li>
                                        Jangan ubah nama atau urutan kolom.
                                        Kolom bertanda * wajib diisi; pilihan
                                        dalam tanda kurung hanya menerima nilai
                                        tersebut.
                                    </li>
                                    {configuration.instructions.map(
                                        (instruction, index) => (
                                            <li key={`${index}-${instruction}`}>
                                                {instruction}
                                            </li>
                                        ),
                                    )}
                                    <li>
                                        Simpan sebagai .xlsx, lalu pilih
                                        tombol Import Excel. Maksimal 200 baris
                                        per file.
                                    </li>
                                </ol>
                                {configuration.notice && (
                                    <div
                                        className={`rounded-xl border p-3 text-xs leading-5 ${
                                            configuration.noticeTone === 'warning'
                                                ? 'border-amber-200 bg-amber-50 text-amber-900'
                                                : 'border-primary-100 bg-primary-50 text-primary-900'
                                        }`}
                                    >
                                        {configuration.notice}
                                    </div>
                                )}
                                <p className="text-xs leading-5 text-neutral-500">
                                    Baris tidak valid atau dengan kode
                                    duplikat akan dilaporkan, sementara baris
                                    valid lainnya tetap diproses.
                                </p>
                            </div>

                            <div className="flex justify-end border-t border-neutral-100 p-4">
                                <button
                                    type="button"
                                    onClick={() => setHelpOpen(false)}
                                    className="rounded-xl bg-charcoal-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-charcoal-800"
                                >
                                    Mengerti
                                </button>
                            </div>
                        </section>
                    </div>,
                    document.body,
                )}

            {importOpen &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[160] flex items-center justify-center bg-neutral-950/50 p-4 backdrop-blur-sm"
                        onMouseDown={(event) => {
                            if (
                                event.target === event.currentTarget &&
                                !importing
                            ) {
                                setImportOpen(false);
                            }
                        }}
                    >
                        <section
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="master-import-title"
                            className="w-full max-w-xl overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl"
                        >
                            <div className="flex items-start justify-between gap-4 border-b border-neutral-100 p-5">
                                <div>
                                    <h2
                                        id="master-import-title"
                                        className="text-base font-bold text-neutral-900"
                                    >
                                        Import Data {configuration.name}
                                    </h2>
                                    <p className="mt-1 text-xs leading-5 text-neutral-500">
                                        Pilih template .xlsx yang sudah diisi.
                                        Data akan divalidasi sebelum disimpan.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setImportOpen(false)}
                                    disabled={importing}
                                    aria-label="Tutup import"
                                    className="flex size-9 shrink-0 items-center justify-center rounded-lg text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-50"
                                >
                                    <Icon name="close" size={17} />
                                </button>
                            </div>

                            <div className="space-y-4 p-5">
                                <input
                                    ref={fileInput}
                                    type="file"
                                    accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                                    className="sr-only"
                                    disabled={importing}
                                    onChange={(event) => {
                                        const file = event.target.files?.[0];
                                        event.target.value = '';
                                        if (file) void importFile(file);
                                    }}
                                />
                                <button
                                    type="button"
                                    onClick={() => fileInput.current?.click()}
                                    disabled={importing}
                                    className="flex min-h-28 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-neutral-300 bg-neutral-50 px-4 py-5 text-center transition hover:border-primary-300 hover:bg-primary-50 disabled:cursor-wait disabled:opacity-60"
                                >
                                    <Icon
                                        name={importing ? 'refresh-cw' : 'upload'}
                                        size={22}
                                        className={
                                            importing
                                                ? 'animate-spin text-primary-600'
                                                : 'text-neutral-500'
                                        }
                                    />
                                    <span className="text-sm font-semibold text-neutral-800">
                                        {importing
                                            ? `Memproses ${progress.completed} dari ${progress.total} baris...`
                                            : 'Pilih file template XLSX'}
                                    </span>
                                    <span className="text-xs text-neutral-500">
                                        Maksimal 5 MB dan 200 baris data
                                    </span>
                                </button>

                                {importing && progress.total > 0 && (
                                    <div
                                        role="progressbar"
                                        aria-valuemin={0}
                                        aria-valuemax={progress.total}
                                        aria-valuenow={progress.completed}
                                        className="h-2 overflow-hidden rounded-full bg-neutral-100"
                                    >
                                        <div
                                            className="h-full rounded-full bg-primary-500 transition-[width]"
                                            style={{
                                                width: `${(progress.completed / progress.total) * 100}%`,
                                            }}
                                        />
                                    </div>
                                )}

                                {importError && (
                                    <p
                                        role="alert"
                                        className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-700"
                                    >
                                        {importError}
                                    </p>
                                )}

                                {importResult && (
                                    <div className="space-y-3">
                                        <p
                                            role="status"
                                            className="rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-xs leading-5 text-neutral-800"
                                        >
                                            Import selesai:{' '}
                                            <strong>
                                                {importResult.successful}{' '}
                                                berhasil
                                            </strong>
                                            {importResult.errors.length > 0 &&
                                                `, ${importResult.errors.length} baris perlu diperbaiki.`}
                                            {importResult.errors.length === 0 &&
                                                importResult.successful > 0 &&
                                                ' Semua data berhasil ditambahkan.'}
                                        </p>
                                        {importResult.errors.length > 0 && (
                                            <div className="max-h-44 overflow-y-auto rounded-xl border border-red-200 bg-red-50 p-3">
                                                <ul className="space-y-2 text-xs leading-5 text-red-800">
                                                    {importResult.errors.map(
                                                        (error, index) => (
                                                            <li key={`${index}-${error}`}>
                                                                {error}
                                                            </li>
                                                        ),
                                                    )}
                                                </ul>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="flex justify-end border-t border-neutral-100 p-4">
                                <button
                                    type="button"
                                    onClick={() => setImportOpen(false)}
                                    disabled={importing}
                                    className="rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-50"
                                >
                                    Tutup
                                </button>
                            </div>
                        </section>
                    </div>,
                    document.body,
                )}
        </>
    );
}
