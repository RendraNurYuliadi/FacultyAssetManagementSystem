import { strToU8, unzipSync, zipSync } from 'fflate';

export type MasterDataEntity =
    | 'locations'
    | 'rooms'
    | 'items'
    | 'assets'
    | 'users'
    | 'organizations'
    | 'faculties'
    | 'study-programs'
    | 'articles'
    | 'faqs';

type ImportColumn = {
    key: string;
    header: string;
    width?: number;
    choices?: readonly string[];
};

type ImportConfiguration = {
    name: string;
    fileName: string;
    endpoint: string;
    columns: readonly ImportColumn[];
    instructions: readonly string[];
    notice?: string;
    noticeTone?: 'info' | 'warning';
};

const locationTypes = ['Gedung', 'Area', 'Kompleks', 'Lainnya'] as const;
const roomTypes = [
    'Ruang Kelas',
    'Laboratorium',
    'Ruang Rapat',
    'Ruang Dosen',
    'Ruang Administrasi',
    'Lainnya',
] as const;
const itemCategories = [
    'Elektronik',
    'Peralatan Komputer',
    'Peralatan Kantor',
    'Furniture',
    'Peralatan Laboratorium',
    'Peralatan Multimedia',
    'Peralatan Kebersihan',
    'Lainnya',
] as const;
const itemUnits = [
    'Unit',
    'Buah',
    'Set',
    'Pasang',
    'Paket',
    'Lusin',
    'Meter',
    'Roll',
    'Lainnya',
] as const;
const itemStatuses = ['Aktif', 'Tidak Aktif'] as const;
const recordStatuses = ['Aktif', 'Tidak Aktif'] as const;
const organizationTypes = [
    'Organisasi Mahasiswa',
    'Unit Kegiatan Mahasiswa',
    'Himpunan Mahasiswa',
    'Badan Eksekutif Mahasiswa',
    'Dewan Perwakilan Mahasiswa',
    'Komunitas',
    'Lainnya',
] as const;
const userRoles = ['admin', 'pengelola', 'peminjam'] as const;
const borrowerTypes = ['mahasiswa', 'dosen', 'staf', 'eksternal'] as const;
const borrowingContexts = ['pribadi', 'organisasi'] as const;
const visibilityChoices = ['Ya', 'Tidak'] as const;
const assetCategories = ['Barang', 'Ruangan'] as const;
const assetConditions = ['Baik', 'Rusak Ringan', 'Rusak Berat'] as const;
const assetStatuses = [
    'Tersedia',
    'Diproses Peminjam',
    'Dipinjam',
    'Diproses Pengembalian',
    'Maintenance',
    'Tidak Aktif',
] as const;

export const masterDataImportConfigurations: Record<
    MasterDataEntity,
    ImportConfiguration
> = {
    locations: {
        name: 'Lokasi',
        fileName: 'template-import-lokasi.xlsx',
        endpoint: '/api/admin/locations',
        columns: [
            { key: 'code', header: 'Kode Lokasi *', width: 22 },
            { key: 'name', header: 'Nama Lokasi *', width: 30 },
            {
                key: 'type',
                header: 'Jenis Lokasi * (Gedung, Area, Kompleks, Lainnya)',
                width: 52,
                choices: locationTypes,
            },
            { key: 'address', header: 'Alamat *', width: 38 },
            { key: 'area', header: 'Area (opsional)', width: 24 },
            {
                key: 'responsible',
                header: 'Penanggung Jawab (opsional)',
                width: 28,
            },
            { key: 'phone', header: 'Telepon (opsional)', width: 22 },
            { key: 'description', header: 'Deskripsi (opsional)', width: 38 },
            {
                key: 'imageUrl',
                header: 'URL Foto (opsional, HTTPS, satu URL)',
                width: 42,
            },
        ],
        instructions: [
            'Satu baris untuk satu lokasi. Kolom bertanda * wajib diisi.',
            'Kode lokasi harus unik. Jenis lokasi hanya menerima pilihan pada judul kolom.',
            'URL foto boleh dikosongkan. Foto dari file komputer tidak diimpor dari Excel; tambahkan melalui form edit setelah impor.',
        ],
        notice:
            'URL foto menggunakan tautan HTTPS dan boleh dikosongkan. Foto dari file komputer tidak diimpor dari Excel.',
    },
    rooms: {
        name: 'Ruangan',
        fileName: 'template-import-ruangan.xlsx',
        endpoint: '/api/admin/rooms',
        columns: [
            { key: 'code', header: 'Kode Ruangan *', width: 22 },
            { key: 'name', header: 'Nama Ruangan *', width: 30 },
            {
                key: 'type',
                header:
                    'Jenis Ruangan * (Ruang Kelas, Laboratorium, Ruang Rapat, Ruang Dosen, Ruang Administrasi, Lainnya)',
                width: 78,
                choices: roomTypes,
            },
            {
                key: 'locationCode',
                header: 'Kode Lokasi * (harus sudah terdaftar)',
                width: 38,
            },
            { key: 'floor', header: 'Lantai *', width: 18 },
            { key: 'roomNumber', header: 'Nomor Ruangan *', width: 22 },
            { key: 'rfidCode', header: 'Kode RFID *', width: 24 },
            { key: 'capacity', header: 'Kapasitas *', width: 16 },
            { key: 'area', header: 'Luas (opsional)', width: 18 },
            {
                key: 'responsiblePerson',
                header: 'Penanggung Jawab *',
                width: 30,
            },
            {
                key: 'facilities',
                header: 'Fasilitas (opsional, pisahkan dengan koma)',
                width: 44,
            },
            { key: 'description', header: 'Deskripsi (opsional)', width: 38 },
            {
                key: 'imageUrl',
                header: 'URL Foto (opsional, HTTPS, satu URL)',
                width: 42,
            },
        ],
        instructions: [
            'Satu baris untuk satu ruangan. Kolom bertanda * wajib diisi.',
            'Buat data Lokasi terlebih dahulu. Kode Lokasi harus sama dengan kode yang terdaftar pada master Lokasi.',
            'Jenis ruangan hanya menerima pilihan pada judul kolom. Kapasitas harus bilangan bulat minimal 1; luas boleh dikosongkan.',
            'URL foto boleh dikosongkan. Foto dari file komputer tidak diimpor dari Excel; tambahkan melalui form edit setelah impor.',
        ],
        notice:
            'URL foto menggunakan tautan HTTPS dan boleh dikosongkan. Foto dari file komputer tidak diimpor dari Excel.',
    },
    items: {
        name: 'Barang',
        fileName: 'template-import-barang.xlsx',
        endpoint: '/api/admin/items',
        columns: [
            { key: 'code', header: 'Kode Barang *', width: 22 },
            { key: 'name', header: 'Nama Barang *', width: 30 },
            {
                key: 'category',
                header:
                    'Kategori * (Elektronik, Peralatan Komputer, Peralatan Kantor, Furniture, Peralatan Laboratorium, Peralatan Multimedia, Peralatan Kebersihan, Lainnya)',
                width: 100,
                choices: itemCategories,
            },
            { key: 'brand', header: 'Merek (opsional)', width: 24 },
            { key: 'model', header: 'Model (opsional)', width: 24 },
            { key: 'specification', header: 'Spesifikasi (opsional)', width: 38 },
            {
                key: 'unit',
                header:
                    'Satuan * (Unit, Buah, Set, Pasang, Paket, Lusin, Meter, Roll, Lainnya)',
                width: 68,
                choices: itemUnits,
            },
            {
                key: 'locationCode',
                header: 'Kode Lokasi * (harus sudah terdaftar)',
                width: 38,
            },
            {
                key: 'responsiblePerson',
                header: 'Penanggung Jawab *',
                width: 30,
            },
            { key: 'description', header: 'Deskripsi (opsional)', width: 38 },
            {
                key: 'status',
                header: 'Status * (Aktif, Tidak Aktif)',
                width: 28,
                choices: itemStatuses,
            },
            { key: 'rfidCode', header: 'Kode RFID *', width: 24 },
            {
                key: 'imageUrl',
                header: 'URL Foto (opsional, HTTPS, satu URL)',
                width: 42,
            },
        ],
        instructions: [
            'Satu baris untuk satu barang. Kolom bertanda * wajib diisi.',
            'Buat data Lokasi terlebih dahulu. Kode Lokasi harus sama dengan kode yang terdaftar pada master Lokasi.',
            'Kategori, satuan, dan status hanya menerima pilihan pada judul kolom. Kode barang dan kode RFID harus unik.',
            'URL foto boleh dikosongkan. Foto dari file komputer tidak diimpor dari Excel; tambahkan melalui form edit setelah impor.',
        ],
        notice:
            'URL foto menggunakan tautan HTTPS dan boleh dikosongkan. Foto dari file komputer tidak diimpor dari Excel.',
    },
    assets: {
        name: 'Aset',
        fileName: 'template-import-aset.xlsx',
        endpoint: '/api/admin/assets',
        columns: [
            { key: 'code', header: 'Kode Aset (opsional, dibuat otomatis jika kosong)', width: 58 },
            {
                key: 'category',
                header: 'Kategori * (Barang, Ruangan)',
                width: 34,
                choices: assetCategories,
            },
            {
                key: 'sourceCode',
                header: 'Kode Barang / Ruangan * (sesuai kategori)',
                width: 48,
            },
            {
                key: 'quantity',
                header: 'Jumlah * (Barang minimal 1; Ruangan harus 1)',
                width: 48,
            },
            {
                key: 'condition',
                header: 'Kondisi * (Baik, Rusak Ringan, Rusak Berat)',
                width: 56,
                choices: assetConditions,
            },
            {
                key: 'status',
                header: 'Status * (Tersedia, Diproses Peminjam, Dipinjam, Diproses Pengembalian, Maintenance, Tidak Aktif)',
                width: 112,
                choices: assetStatuses,
            },
            {
                key: 'acquisitionDate',
                header: 'Tanggal Perolehan (opsional, YYYY-MM-DD)',
                width: 44,
            },
            { key: 'price', header: 'Harga Perolehan (opsional, angka)', width: 38 },
            { key: 'fundingSource', header: 'Sumber Dana (opsional)', width: 30 },
            { key: 'description', header: 'Deskripsi (opsional)', width: 48 },
        ],
        instructions: [
            'Satu baris untuk satu aset. Pilih kategori Barang atau Ruangan, lalu isi Kode Barang / Ruangan yang sudah terdaftar pada data master sesuai kategori.',
            'Data barang dan ruangan harus dibuat terlebih dahulu. Kode sumber dicocokkan tanpa membedakan huruf besar/kecil.',
            'Jumlah harus bilangan bulat minimal 1 untuk Barang dan tepat 1 untuk Ruangan. Kode aset boleh dikosongkan; sistem akan membuatnya otomatis.',
            'Tanggal perolehan harus berformat YYYY-MM-DD. Harga boleh dikosongkan dan akan bernilai 0; isi angka tanpa simbol mata uang.',
        ],
    },
    users: {
        name: 'Pengguna',
        fileName: 'template-import-pengguna.xlsx',
        endpoint: '/api/admin/users',
        columns: [
            { key: 'name', header: 'Nama Lengkap *', width: 30 },
            { key: 'email', header: 'Email *', width: 34 },
            { key: 'phone', header: 'Nomor Handphone *', width: 24 },
            {
                key: 'role',
                header: 'Role * (admin, pengelola, peminjam)',
                width: 42,
                choices: userRoles,
            },
            {
                key: 'password',
                header: 'Password Awal * (minimal 8 karakter)',
                width: 42,
            },
            {
                key: 'borrower_type',
                header: 'Kategori Peminjam (mahasiswa, dosen, staf, eksternal)',
                width: 54,
                choices: borrowerTypes,
            },
            { key: 'identity_number', header: 'NIM / NIP / NIK', width: 24 },
            { key: 'faculty', header: 'Nama Fakultas', width: 48 },
            { key: 'study_program', header: 'Nama Program Studi', width: 42 },
            { key: 'enrollment_year', header: 'Tahun Angkatan', width: 20 },
            { key: 'unit_name', header: 'Unit Kerja', width: 30 },
            { key: 'position', header: 'Jabatan / Peran', width: 30 },
            { key: 'organization_name', header: 'Nama Organisasi / Instansi', width: 40 },
            {
                key: 'borrowing_context',
                header: 'Konteks Peminjaman (pribadi, organisasi)',
                width: 48,
                choices: borrowingContexts,
            },
            { key: 'address', header: 'Alamat', width: 48 },
            {
                key: 'imageUrl',
                header: 'URL Foto (opsional, HTTPS, satu URL)',
                width: 42,
            },
        ],
        instructions: [
            'Satu baris untuk satu akun. Nama, email, nomor handphone, role, dan password awal wajib diisi. Password minimal 8 karakter.',
            'Untuk role peminjam, isi kategori peminjam dan data lanjutannya sesuai jenis peminjam. Mahasiswa dan dosen wajib mengisi nama fakultas serta program studi yang aktif.',
            'Nama fakultas dan program studi harus sama persis dengan data induk aktif. Angkatan dan konteks peminjaman wajib untuk mahasiswa; nama organisasi juga wajib jika konteksnya organisasi.',
            'Unit kerja wajib untuk staf. Jabatan wajib untuk dosen, staf, dan eksternal; nama organisasi/instansi wajib untuk eksternal.',
            'Email dan NIM/NIP/NIK yang sudah digunakan akan ditolak. Data tambahan yang tidak berlaku untuk role/kategori dapat dikosongkan.',
        ],
        notice:
            'File ini berisi password awal dalam teks biasa. Batasi aksesnya, bagikan password dengan aman, lalu hapus file setelah impor.',
        noticeTone: 'warning',
    },
    organizations: {
        name: 'Organisasi',
        fileName: 'template-import-organisasi.xlsx',
        endpoint: '/api/admin/organizations',
        columns: [
            { key: 'code', header: 'Kode Organisasi (opsional, dibuat otomatis jika kosong)', width: 56 },
            { key: 'name', header: 'Nama Organisasi *', width: 34 },
            {
                key: 'type',
                header: 'Jenis Organisasi * (Organisasi Mahasiswa, Unit Kegiatan Mahasiswa, Himpunan Mahasiswa, Badan Eksekutif Mahasiswa, Dewan Perwakilan Mahasiswa, Komunitas, Lainnya)',
                width: 130,
                choices: organizationTypes,
            },
            { key: 'faculty', header: 'Fakultas / Unit *', width: 36 },
            { key: 'leader', header: 'Nama Ketua *', width: 30 },
            { key: 'email', header: 'Email Organisasi (opsional)', width: 34 },
            { key: 'phone', header: 'Nomor Kontak (opsional)', width: 26 },
            { key: 'memberCount', header: 'Jumlah Anggota (opsional, angka)', width: 36 },
            { key: 'description', header: 'Deskripsi (opsional)', width: 42 },
            {
                key: 'status',
                header: 'Status * (Aktif, Tidak Aktif)',
                width: 28,
                choices: recordStatuses,
            },
            {
                key: 'imageUrl',
                header: 'URL Logo (opsional, HTTPS, satu URL)',
                width: 42,
            },
        ],
        instructions: [
            'Satu baris untuk satu organisasi. Nama, jenis, fakultas/unit, ketua, dan status wajib diisi.',
            'Kode organisasi boleh dikosongkan; sistem akan membuat kode otomatis. Jumlah anggota boleh dikosongkan dan akan bernilai 0.',
            'Jenis organisasi dan status hanya menerima pilihan yang tercantum pada judul kolom.',
        ],
        notice:
            'URL logo menggunakan tautan HTTPS dan boleh dikosongkan. File gambar tidak diimpor dari Excel.',
    },
    faculties: {
        name: 'Fakultas',
        fileName: 'template-import-fakultas.xlsx',
        endpoint: '/api/admin/faculties',
        columns: [
            { key: 'code', header: 'Kode Fakultas (opsional, dibuat otomatis jika kosong)', width: 56 },
            { key: 'name', header: 'Nama Fakultas *', width: 44 },
            { key: 'description', header: 'Deskripsi *', width: 54 },
            { key: 'sortOrder', header: 'Urutan * (angka 1-9999)', width: 28 },
            {
                key: 'status',
                header: 'Status * (Aktif, Tidak Aktif)',
                width: 28,
                choices: recordStatuses,
            },
        ],
        instructions: [
            'Satu baris untuk satu fakultas. Nama, deskripsi, urutan, dan status wajib diisi.',
            'Kode fakultas boleh dikosongkan; sistem akan membuat kode otomatis. Urutan harus bilangan bulat dari 1 sampai 9.999.',
            'Nama atau kode yang sudah digunakan akan ditolak.',
        ],
    },
    'study-programs': {
        name: 'Program Studi',
        fileName: 'template-import-program-studi.xlsx',
        endpoint: '/api/admin/study-programs',
        columns: [
            { key: 'code', header: 'Kode Program Studi (opsional, dibuat otomatis jika kosong)', width: 62 },
            { key: 'name', header: 'Nama Program Studi *', width: 42 },
            { key: 'facultyCode', header: 'Kode Fakultas * (harus sudah terdaftar)', width: 48 },
            {
                key: 'status',
                header: 'Status * (Aktif, Tidak Aktif)',
                width: 28,
                choices: recordStatuses,
            },
        ],
        instructions: [
            'Satu baris untuk satu program studi. Buat atau impor data Fakultas terlebih dahulu.',
            'Isi Kode Fakultas sesuai kode pada master Fakultas. Kode program studi boleh dikosongkan; sistem akan membuat kode otomatis.',
            'Program studi aktif hanya dapat ditambahkan ke fakultas yang aktif. Nama atau kode yang sudah digunakan pada fakultas tersebut akan ditolak.',
        ],
    },
    articles: {
        name: 'Artikel',
        fileName: 'template-import-artikel.xlsx',
        endpoint: '/api/admin/landing/articles',
        columns: [
            { key: 'title', header: 'Judul Artikel *', width: 48 },
            { key: 'category', header: 'Kategori *', width: 28 },
            { key: 'tags', header: 'Tags (opsional, pisahkan dengan koma)', width: 48 },
            { key: 'excerpt', header: 'Ringkasan *', width: 60 },
            { key: 'content', header: 'Isi Artikel *', width: 100 },
            {
                key: 'imageUrl',
                header: 'URL Gambar Sampul (opsional, HTTPS)',
                width: 52,
            },
            { key: 'sortOrder', header: 'Urutan * (angka 0-9999)', width: 28 },
            {
                key: 'isPublished',
                header: 'Publikasi * (Ya, Tidak)',
                width: 28,
                choices: visibilityChoices,
            },
        ],
        instructions: [
            'Satu baris untuk satu artikel. Judul, kategori, ringkasan, isi, urutan, dan status publikasi wajib diisi.',
            'Tags boleh dikosongkan atau diisi maksimal 10 tag yang dipisahkan dengan koma. Setiap tag harus berisi 2-40 karakter.',
            'URL gambar sampul boleh dikosongkan. Gambar dari file komputer tidak diimpor dari Excel; tambahkan melalui form artikel setelah impor.',
        ],
        notice:
            'URL gambar sampul menggunakan tautan HTTPS dan boleh dikosongkan. Gambar file lokal tidak diimpor dari Excel.',
    },
    faqs: {
        name: 'FAQ',
        fileName: 'template-import-faq.xlsx',
        endpoint: '/api/admin/landing/faqs',
        columns: [
            { key: 'question', header: 'Pertanyaan *', width: 64 },
            { key: 'answer', header: 'Jawaban *', width: 100 },
            {
                key: 'showOnLanding',
                header: 'Tampilkan di Landing * (Ya, Tidak)',
                width: 42,
                choices: visibilityChoices,
            },
            { key: 'sortOrder', header: 'Urutan * (angka 1-9999)', width: 28 },
        ],
        instructions: [
            'Satu baris untuk satu FAQ. Pertanyaan dan jawaban masing-masing harus berisi 5-250 dan 5-3.000 karakter.',
            'Urutan harus bilangan bulat dari 1 sampai 9.999. Pilih Ya untuk menampilkan FAQ pada landing page, atau Tidak untuk menyimpannya tanpa menampilkannya.',
        ],
    },
};

const spreadsheetNamespace =
    'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const relationshipNamespace =
    'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const packageRelationshipNamespace =
    'http://schemas.openxmlformats.org/package/2006/relationships';

function escapeXml(value: string) {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

function columnName(index: number) {
    let value = index + 1;
    let name = '';
    while (value > 0) {
        const remainder = (value - 1) % 26;
        name = String.fromCharCode(65 + remainder) + name;
        value = Math.floor((value - 1) / 26);
    }
    return name;
}

function inlineStringCell(address: string, value: string, style?: number) {
    const styleAttribute = style === undefined ? '' : ` s="${style}"`;
    return `<c r="${address}"${styleAttribute} t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
}

function makeDataSheet(configuration: ImportConfiguration) {
    const lastColumn = columnName(configuration.columns.length - 1);
    const textColumns = new Set([
        'code',
        'phone',
        'rfidCode',
        'roomNumber',
        'locationCode',
        'sourceCode',
        'acquisitionDate',
        'email',
        'identity_number',
        'facultyCode',
        'password',
    ]);
    const widths = configuration.columns
        .map(
            (column, index) =>
                `<col min="${index + 1}" max="${index + 1}" width="${column.width ?? 24}" customWidth="1"/>`,
        )
        .join('');
    const emptyRows = Array.from({ length: 200 }, (_, rowIndex) => {
        const rowNumber = rowIndex + 2;
        const cells = configuration.columns
            .map((column, columnIndex) => {
                const style = textColumns.has(column.key) ? ' s="2"' : '';
                return `<c r="${columnName(columnIndex)}${rowNumber}"${style}/>`;
            })
            .join('');
        return `<row r="${rowNumber}">${cells}</row>`;
    }).join('');
    const headers = configuration.columns
        .map((column, index) =>
            inlineStringCell(`${columnName(index)}1`, column.header, 1),
        )
        .join('');
    const validations = configuration.columns
        .map((column, index) => {
            if (!column.choices) return '';
            const choices = escapeXml(column.choices.join(','));
            return `<dataValidation type="list" allowBlank="1" showErrorMessage="1" errorStyle="stop" errorTitle="Pilihan tidak valid" error="Pilih salah satu nilai pada daftar." sqref="${columnName(index)}2:${columnName(index)}201"><formula1>"${choices}"</formula1></dataValidation>`;
        })
        .filter(Boolean)
        .join('');
    const validationCount = configuration.columns.filter(
        (column) => column.choices,
    ).length;

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="${spreadsheetNamespace}">
<dimension ref="A1:${lastColumn}201"/>
<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="20"/>
<cols>${widths}</cols>
<sheetData><row r="1" ht="34" customHeight="1">${headers}</row>${emptyRows}</sheetData>
<autoFilter ref="A1:${lastColumn}201"/>
<dataValidations count="${validationCount}">${validations}</dataValidations>
</worksheet>`;
}

function makeGuideSheet(configuration: ImportConfiguration) {
    const instructions = [
        `Template Impor Master Data - ${configuration.name}`,
        'Isi satu baris untuk satu data pada sheet Data. Jangan mengubah urutan atau nama kolom.',
        'Kolom bertanda * wajib diisi. Kolom dengan pilihan di dalam tanda kurung menggunakan dropdown dan hanya menerima nilai tersebut.',
        ...configuration.instructions,
        ...(configuration.notice ? [configuration.notice] : []),
        'Maksimal 200 baris data dalam satu file. Data dengan kode duplikat atau nilai tidak valid akan ditolak; baris lain tetap diproses.',
    ];
    const rows = instructions
        .map(
            (instruction, index) =>
                `<row r="${index + 1}">${inlineStringCell(`A${index + 1}`, instruction, index === 0 ? 1 : undefined)}</row>`,
        )
        .join('');

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="${spreadsheetNamespace}">
<sheetViews><sheetView workbookViewId="0"/></sheetViews>
<sheetFormatPr defaultRowHeight="24"/>
<cols><col min="1" max="1" width="120" customWidth="1"/></cols>
<sheetData>${rows}</sheetData>
</worksheet>`;
}

function makeStyles() {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="${spreadsheetNamespace}">
<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF97316"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
}

export function createMasterDataTemplate(entity: MasterDataEntity) {
    const configuration = masterDataImportConfigurations[entity];
    const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
<Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;
    const rootRelationships = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="${packageRelationshipNamespace}">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;
    const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="${spreadsheetNamespace}" xmlns:r="${relationshipNamespace}">
<bookViews><workbookView/></bookViews>
<sheets><sheet name="Data" sheetId="1" r:id="rId1"/><sheet name="Panduan" sheetId="2" r:id="rId2"/></sheets>
</workbook>`;
    const workbookRelationships = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="${packageRelationshipNamespace}">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

    return zipSync({
        '[Content_Types].xml': strToU8(contentTypes),
        '_rels/.rels': strToU8(rootRelationships),
        'xl/workbook.xml': strToU8(workbook),
        'xl/_rels/workbook.xml.rels': strToU8(workbookRelationships),
        'xl/styles.xml': strToU8(makeStyles()),
        'xl/worksheets/sheet1.xml': strToU8(makeDataSheet(configuration)),
        'xl/worksheets/sheet2.xml': strToU8(makeGuideSheet(configuration)),
    });
}

function assertArchiveSize(bytes: Uint8Array) {
    const minimumEndRecordSize = 22;
    const maximumCommentLength = 65_535;
    const searchStart = Math.max(
        0,
        bytes.length - minimumEndRecordSize - maximumCommentLength,
    );
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let endRecordOffset = -1;

    for (let offset = bytes.length - minimumEndRecordSize; offset >= searchStart; offset -= 1) {
        if (view.getUint32(offset, true) === 0x06054b50) {
            endRecordOffset = offset;
            break;
        }
    }
    if (endRecordOffset < 0) {
        throw new Error('File XLSX tidak memiliki struktur ZIP yang valid.');
    }

    const entryCount = view.getUint16(endRecordOffset + 10, true);
    const directorySize = view.getUint32(endRecordOffset + 12, true);
    let offset = view.getUint32(endRecordOffset + 16, true);
    if (entryCount > 50 || offset + directorySize > bytes.length) {
        throw new Error('Struktur file XLSX melebihi batas yang didukung.');
    }

    let expandedBytes = 0;
    for (let index = 0; index < entryCount; index += 1) {
        if (view.getUint32(offset, true) !== 0x02014b50) {
            throw new Error('Struktur isi file XLSX tidak valid.');
        }
        expandedBytes += view.getUint32(offset + 24, true);
        const fileNameLength = view.getUint16(offset + 28, true);
        const extraLength = view.getUint16(offset + 30, true);
        const commentLength = view.getUint16(offset + 32, true);
        offset += 46 + fileNameLength + extraLength + commentLength;
    }
    if (expandedBytes > 20 * 1024 * 1024) {
        throw new Error('Ukuran isi file setelah dibuka melebihi batas 20 MB.');
    }
}

function parseXml(xml: string, label: string) {
    const document = new DOMParser().parseFromString(xml, 'application/xml');
    if (document.getElementsByTagName('parsererror').length > 0) {
        throw new Error(`Bagian ${label} pada file XLSX tidak valid.`);
    }
    return document;
}

function textContent(element: Element | null) {
    return element?.textContent?.trim() ?? '';
}

function getSharedStrings(files: Record<string, Uint8Array>) {
    const bytes = files['xl/sharedStrings.xml'];
    if (!bytes) return [];

    const document = parseXml(new TextDecoder().decode(bytes), 'teks bersama');
    return Array.from(
        document.getElementsByTagNameNS(spreadsheetNamespace, 'si'),
        (item) =>
            Array.from(
                item.getElementsByTagNameNS(spreadsheetNamespace, 't'),
                (text) => text.textContent ?? '',
            ).join(''),
    );
}

function getWorkbookDataSheet(files: Record<string, Uint8Array>) {
    const workbookBytes = files['xl/workbook.xml'];
    const relationshipBytes = files['xl/_rels/workbook.xml.rels'];
    if (!workbookBytes || !relationshipBytes) {
        throw new Error('File XLSX tidak memiliki informasi lembar kerja.');
    }

    const workbook = parseXml(
        new TextDecoder().decode(workbookBytes),
        'buku kerja',
    );
    const dataSheet = Array.from(
        workbook.getElementsByTagNameNS(spreadsheetNamespace, 'sheet'),
    ).find((sheet) => sheet.getAttribute('name') === 'Data');
    const relationshipId = dataSheet?.getAttributeNS(
        relationshipNamespace,
        'id',
    );
    if (!relationshipId) {
        throw new Error('Sheet "Data" tidak ditemukan di dalam file.');
    }

    const relationships = parseXml(
        new TextDecoder().decode(relationshipBytes),
        'relasi lembar kerja',
    );
    const relation = Array.from(
        relationships.getElementsByTagNameNS(
            packageRelationshipNamespace,
            'Relationship',
        ),
    ).find((item) => item.getAttribute('Id') === relationshipId);
    const target = relation?.getAttribute('Target');
    if (!target) {
        throw new Error('Sheet "Data" tidak dapat dibaca.');
    }

    const normalizedTarget = target.startsWith('/')
        ? target.slice(1)
        : `xl/${target}`;
    const pathParts: string[] = [];
    for (const part of normalizedTarget.split('/')) {
        if (!part || part === '.') continue;
        if (part === '..') {
            pathParts.pop();
        } else {
            pathParts.push(part);
        }
    }
    const sheetPath = pathParts.join('/');
    const sheetBytes = files[sheetPath];
    if (!sheetBytes) {
        throw new Error('Isi sheet "Data" tidak ditemukan.');
    }
    return parseXml(new TextDecoder().decode(sheetBytes), 'sheet Data');
}

function getCellValue(
    cell: Element,
    sharedStrings: readonly string[],
): string {
    if (
        cell.getElementsByTagNameNS(spreadsheetNamespace, 'f').length > 0
    ) {
        throw new Error('Rumus Excel tidak didukung. Masukkan nilai langsung.');
    }

    const cellType = cell.getAttribute('t');
    if (cellType === 'inlineStr') {
        return Array.from(
            cell.getElementsByTagNameNS(spreadsheetNamespace, 't'),
            (text) => text.textContent ?? '',
        ).join('').trim();
    }

    const value = textContent(
        cell.getElementsByTagNameNS(spreadsheetNamespace, 'v').item(0),
    );
    if (cellType === 's') {
        const sharedString = sharedStrings[Number(value)];
        if (sharedString === undefined) {
            throw new Error('File XLSX berisi referensi teks yang tidak valid.');
        }
        return sharedString.trim();
    }
    return value;
}

function cellColumnIndex(address: string) {
    const letters = address.match(/^[A-Z]+/i)?.[0].toUpperCase();
    if (!letters) throw new Error('Alamat sel pada file XLSX tidak valid.');
    return [...letters].reduce(
        (index, letter) => index * 26 + letter.charCodeAt(0) - 64,
        0,
    ) - 1;
}

export async function parseMasterDataXlsx(
    file: File,
    entity: MasterDataEntity,
) {
    if (!file.name.toLowerCase().endsWith('.xlsx')) {
        throw new Error('Pilih file dengan format .xlsx.');
    }
    if (file.size > 5 * 1024 * 1024) {
        throw new Error('Ukuran file maksimal 5 MB.');
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    assertArchiveSize(bytes);
    const files = unzipSync(bytes);
    const worksheet = getWorkbookDataSheet(files);
    const sharedStrings = getSharedStrings(files);
    const rows = Array.from(
        worksheet.getElementsByTagNameNS(spreadsheetNamespace, 'row'),
    );
    const headerRow = rows.find((row) => row.getAttribute('r') === '1');
    if (!headerRow) throw new Error('Baris judul kolom tidak ditemukan.');

    const headerValues: string[] = [];
    for (const cell of Array.from(
        headerRow.getElementsByTagNameNS(spreadsheetNamespace, 'c'),
    )) {
        const address = cell.getAttribute('r');
        if (address) {
            headerValues[cellColumnIndex(address)] = getCellValue(
                cell,
                sharedStrings,
            );
        }
    }
    const columns = masterDataImportConfigurations[entity].columns;
    if (
        columns.length !== headerValues.length ||
        columns.some((column, index) => column.header !== headerValues[index])
    ) {
        throw new Error(
            'Judul atau urutan kolom tidak sesuai template. Unduh template terbaru dan jangan ubah baris pertama.',
        );
    }

    const dataRows = rows
        .filter((row) => Number(row.getAttribute('r')) > 1)
        .map((row) => {
            const values: string[] = [];
            for (const cell of Array.from(
                row.getElementsByTagNameNS(spreadsheetNamespace, 'c'),
            )) {
                const address = cell.getAttribute('r');
                if (address) {
                    values[cellColumnIndex(address)] = getCellValue(
                        cell,
                        sharedStrings,
                    );
                }
            }
            return {
                rowNumber: Number(row.getAttribute('r')),
                values: Object.fromEntries(
                    columns.map((column, index) => [
                        column.key,
                        values[index] ?? '',
                    ]),
                ) as Record<string, string>,
            };
        })
        .filter((row) => Object.values(row.values).some((value) => value !== ''));

    if (dataRows.length === 0) {
        throw new Error('Belum ada data untuk diimpor pada sheet "Data".');
    }
    if (dataRows.length > 200) {
        throw new Error('Maksimal 200 baris data dalam satu file.');
    }
    return dataRows;
}
