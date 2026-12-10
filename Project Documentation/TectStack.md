# Technology Stack dan Arsitektur Teknis FAMS

## 1. Ringkasan

Dokumen ini menjelaskan teknologi dan susunan teknis **aplikasi web FAMS yang berada di repository ini**. Nilai versi di bagian berikut dibaca dari manifest proyek dan dependensi workspace saat dokumentasi dibuat; versi hasil instalasi dapat berubah setelah dependency diperbarui.

Arsitektur web menggunakan Next.js App Router untuk halaman dan API, komponen React/TypeScript untuk antarmuka, serta MongoDB untuk penyimpanan aplikasi. Layanan eksternal digunakan untuk email reset password, media foto persisten, dan komunikasi perangkat RFID bila masing-masing dikonfigurasi.

## 2. Stack dan versi

| Lapisan | Teknologi | Versi / sumber versi | Peran |
|---|---|---|---|
| Runtime JavaScript | Node.js | Persyaratan proyek `>=22`; workspace yang diperiksa menjalankan 26.13.1 | Menjalankan Next.js, route handler Node, toolchain, dan build. |
| Package manager | npm | Dipakai melalui `package-lock.json`; versi mengikuti instalasi Node/npm | Menginstal dependency dengan lockfile. |
| Web framework | Next.js | Manifest `^16.0.0`; workspace terpasang 16.4.6 | App Router, rendering halaman, route handler API, build, dan server produksi. |
| UI library | React / React DOM | Manifest `^19.2.0`; workspace terpasang 19.3.0 | Komponen halaman interaktif dan rendering UI. |
| Bahasa | TypeScript | Manifest `^5.7.2`; workspace terpasang 5.9.3 | Type safety pada route dan antarmuka. |
| Styling | Tailwind CSS | Manifest `^4.1.11`; workspace terpasang 4.3.3 | Utility styling dan sistem desain antarmuka. |
| Integrasi Tailwind | `@tailwindcss/postcss` | Workspace terpasang 4.3.5 | Integrasi Tailwind CSS 4 dengan PostCSS. |
| Akses data | MongoDB Node.js Driver | Manifest `^6.21.0`; workspace terpasang 6.22.0 | Koneksi MongoDB, query, index, serta CRUD; repository tidak menggunakan ODM sebagai dependency utama. |
| Email | Nodemailer | Manifest `^10.6.1`; workspace terpasang 10.6.1 | Mengirim email kode reset password melalui SMTP yang dikonfigurasi. |
| Ikon | `lucide-react` | Manifest `^1.72.0`; workspace terpasang 1.72.0 | Ikon UI. |
| Utilitas class | `clsx` | Workspace terpasang 2.1.1 | Menyusun nama class kondisional. |
| Utilitas Tailwind | `tailwind-merge` | Manifest `^3.0.1`; workspace terpasang 3.7.0 | Menggabungkan class utility yang kompatibel. |
| Media storage | Cloudinary REST API | Kredensial/configuration environment | Upload dan penghapusan gambar yang memerlukan penyimpanan persisten. |
| Hosting yang didukung | Vercel atau Node.js runtime | Bergantung environment | Menyediakan runtime web; harus dilengkapi MongoDB dan service eksternal yang diperlukan. |

**Interpretasi versi:** nilai `^` pada `package.json` adalah rentang dependency, bukan versi persis. Versi workspace adalah hasil pemeriksaan dependensi terpasang; `package-lock.json` menjadi sumber penguncian instalasi. Periksa lockfile setelah pembaruan dependency.

## 3. Arsitektur aplikasi

### 3.1 Alur request halaman

1. Browser meminta URL publik atau dashboard.
2. `app/[[...segments]]/page.tsx` membaca path, menentukan apakah rute terdaftar, mengambil sesi, dan memeriksa akses dashboard.
3. Dashboard memerlukan sesi aktif. Role diperiksa menggunakan aturan akses server; akses yang ditolak tidak bergantung hanya pada apakah link disembunyikan di UI.
4. `resources/js/components/NextPage.tsx` memetakan path ke halaman React yang berada di `resources/js/pages/`.
5. Layout dan komponen bersama berada di `resources/js/components/`; bagian landing page berada di `resources/js/sections/`.

Route web menggunakan catch-all untuk halaman utama; ini berbeda dari API, yang memiliki Route Handler tersendiri di bawah `app/api/`.

### 3.2 Alur request data/API

- Frontend menggunakan endpoint HTTP di `/api/...`.
- Handler API memvalidasi payload, memeriksa sesi/role sesuai endpoint, mengakses MongoDB, lalu mengembalikan respons JSON.
- Aktivitas request tertentu dibungkus helper pencatatan aktivitas.
- Endpoint autentikasi juga berada pada handler dinamis `app/api/auth/[action]/route.ts`.
- Fungsi server-side bersama, termasuk akses database, sesi, aset, upload, dan validasi, berada di `resources/js/lib/server/`.

Kelompok endpoint utama:

| Prefix | Kegunaan |
|---|---|
| `/api/auth/*` | Login, registrasi, logout, upload foto pendaftaran, permintaan/verifikasi/reset password. |
| `/api/profile/*` | Membaca/mengubah profil, avatar, dan password akun aktif. |
| `/api/admin/*` | CRUD admin untuk pengguna, organisasi, master aset/akademik, dan konten landing page; otorisasi berbeda mengikuti modul. |
| `/api/catalog/*`, `/api/academic-catalog` | Data katalog aset dan data akademik yang dipakai form/profil. |
| `/api/borrowings/*` | Pengajuan, status, ketersediaan, kalender, dan persetujuan peminjaman. |
| `/api/returns/*` | Pengajuan return, pemeriksaan dan pelepasan aset. |
| `/api/complaints/*` | Pelaporan kerusakan dan tindak lanjut pengaduan. |
| `/api/rfid/*`, `/api/iot/rfid/*` | Data RFID, histori, status, scan, perintah perangkat. |
| `/api/notifications/*`, `/api/dashboard/*` | Notifikasi pengguna dan pengingat menu dashboard. |
| `/api/activity-logs/*` | Pembacaan, laporan, dan retensi log dengan akses administrator. |
| `/api/landing/*` | Konten publik artikel, FAQ, testimoni, fakultas, dan kalender. |
| `/api/contact`, `/api/subscriptions`, `/api/testimonials` | Pengiriman pesan kontak, pendaftaran subscriber, dan pengajuan testimoni. |

Nama prefix menunjukkan pengelompokan route, bukan jaminan bahwa setiap HTTP method di setiap endpoint tersedia untuk semua role. Ikuti implementasi tiap handler untuk metode dan otorisasi rinci.

### 3.3 Data dan penyimpanan

MongoDB diakses melalui MongoDB Node.js Driver. Koneksi dan index dikelola oleh `resources/js/lib/server/db.ts`. Database default bernama `FAMS`, dan dapat diganti melalui konfigurasi environment.

Koleksi yang dibuat/digunakan oleh modul aplikasi antara lain:

- **Akun dan sesi:** `users`, `auth_sessions`, `password_reset_codes`, `auth_rate_limits`, `profile_photo_uploads`.
- **Master akademik/organisasi:** `organizations`, `faculties`, `study_programs`.
- **Master aset:** `locations`, `rooms`, `items`, `assets`.
- **Operasional:** `borrowings`, `returns`, `complaints`, `rfid_scans`, koleksi status/perintah perangkat RFID.
- **Komunikasi dan audit:** `notifications`, `activity_logs`, `contact_submissions`.
- **Konten publik:** `landing_articles`, `landing_faqs`, `landing_testimonials`, `landing_subscribers`, dan pengaturan konten terkait.

Koleksi di atas merupakan ringkasan berdasarkan implementasi, bukan skema formal tetap. Field dapat berkembang mengikuti migrasi data di kode. Index unik digunakan antara lain untuk email akun, kode aset/master tertentu, UID RFID, dan email subscriber. TTL index dipakai pada data tertentu seperti sesi, kode reset, rate limit, dan log sesuai implementasinya.

**Catatan migrasi:** folder `database/` memuat artefak Laravel seperti migrasi, seeder, dan factory warisan. Keberadaan file tersebut tidak berarti aplikasi web Next.js menggunakan Laravel/MySQL untuk penyimpanan saat ini. Tidak ada migrasi otomatis dari database lama ke MongoDB.

### 3.4 Autentikasi dan otorisasi

- Peran aplikasi: `admin`, `pengelola`, dan `peminjam`.
- Registrasi publik hanya menghasilkan role `peminjam`.
- Password di-hash menggunakan `scrypt`; kode reset juga disimpan sebagai hash.
- Cookie sesi ditandatangani dengan HMAC, memiliki masa berlaku, memakai `HttpOnly` dan `SameSite=Lax`; atribut `Secure` aktif pada production.
- Sesi juga dicatat di MongoDB agar logout dan pencabutan akun dapat membatalkan sesi.
- Halaman dashboard diperiksa di server; navigasi sidebar hanya lapisan pengalaman pengguna dan bukan pengganti otorisasi endpoint.
- Helper akses pada endpoint membatasi operasi admin, operasional admin/pengelola, atau data pribadi sesuai jalur masing-masing.
- Rate limit digunakan pada operasi sensitif seperti autentikasi/reset dan beberapa formulir publik.

Periksa kode dan jalankan UAT terhadap akses route **serta** endpoint API, termasuk request langsung, bukan hanya menguji visibilitas menu.

### 3.5 File dan layanan eksternal

| Layanan | Integrasi | Ketergantungan/batasan |
|---|---|---|
| MongoDB | `MONGODB_URI`, `MONGODB_DB` | Wajib untuk operasi data dan sesi; deployment harus memakai URI yang dapat dijangkau server. |
| Cloudinary | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Dipakai untuk penyimpanan persisten gambar terkelola. Upload foto membutuhkan konfigurasi lengkap dan tipe/ukuran file yang diterima. |
| SMTP | `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Diperlukan untuk email reset password. Gmail memerlukan App Password; keberhasilan bergantung pada provider/deliverability. |
| Perangkat RFID | `RFID_DEVICE_TOKEN` | Token rahasia untuk endpoint perangkat. Reader, firmware, Wi-Fi dan endpoint perlu konfigurasi dan uji perangkat nyata secara terpisah. |
| Installer desktop | `NEXT_PUBLIC_FAMS_DESKTOP_DOWNLOAD_URL` | Opsional untuk mengganti tautan download desktop pada landing page. |

File gambar runtime di filesystem lokal tidak dapat diasumsikan persisten pada serverless deployment. Jangan gunakan storage lokal sebagai pengganti object storage produksi tanpa validasi arsitektur penyimpanan.

## 4. Struktur kode tingkat atas

```text
app/
  layout.tsx                    Root layout, metadata dan stylesheet
  [[...segments]]/page.tsx      Resolusi route halaman dan pemeriksaan akses
  api/                          Next.js API Route Handlers
resources/
  css/                          CSS dan tema Tailwind aplikasi
  js/
    components/                 Komponen UI, layout dan pemetaan halaman
    data/                       Data statis/pratinjau yang dipakai UI
    lib/                         Utilitas klien dan server
    pages/                       Halaman publik, auth, dan dashboard
    sections/                    Bagian landing page
    types/                       Tipe data TypeScript
database/                        Artefak database Laravel lama/warisan
public/                           Aset statis
scripts/                          Skrip bantu proyek
UAT/                              Skenario uji penerimaan
UML Diagram/                      Dokumentasi diagram
Project Documentation/            Dokumen proyek dan teknologi
FAMS Desktop Instaler/             Proyek installer desktop terpisah
FAMS Mobile Instaler/              Proyek Android terpisah
```

Alias TypeScript `@/*` diarahkan ke `resources/js/*`. Compiler berjalan dalam mode strict pada konfigurasi yang diperiksa.

## 5. Konfigurasi environment

Konfigurasi lokal ditempatkan di `.env.local` (salin dari `.env.example`) dan tidak boleh dimasukkan ke repository. Variabel yang dikenali aplikasi:

| Variabel | Wajib untuk | Catatan |
|---|---|---|
| `MONGODB_URI` | Akses data | URI lokal hanya untuk development lokal; deployment gunakan database remote yang dapat dicapai. |
| `MONGODB_DB` | Pemilihan database | Opsional; default aplikasi `FAMS`. |
| `SESSION_SECRET` | Sesi dan grant reset | Minimal 32 karakter; gunakan nilai acak yang dirahasiakan. |
| `RFID_DEVICE_TOKEN` | Integrasi perangkat RFID | Rahasia yang harus disamakan dengan client/perangkat tepercaya; jangan dicetak di bukti UAT publik. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Upload gambar persisten | Konfigurasi lengkap dibutuhkan untuk operasi Cloudinary. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Reset password melalui email | Hanya diperlukan untuk pengiriman kode reset; tidak dengan sendirinya mengaktifkan newsletter. |
| `NEXT_PUBLIC_FAMS_DESKTOP_DOWNLOAD_URL` | Override link installer | Opsional; variabel `NEXT_PUBLIC_` akan tersedia di bundle browser, jadi tidak boleh berisi rahasia. |

**Keamanan konfigurasi:** jangan menyalin kredensial yang tampil di environment lokal ke dokumentasi, issue, bukti UAT, atau repository. Semua contoh di dokumen ini menjelaskan nama variabel saja dan tidak mencantumkan nilainya.

## 6. Menjalankan dan memvalidasi

### Development lokal

```powershell
Copy-Item .env.example .env.local
# Isi variabel yang diperlukan dan buat SESSION_SECRET acak minimal 32 karakter.
npm install
npm run dev
```

Buka `http://localhost:3000`. Operasi yang berhubungan dengan database memerlukan MongoDB aktif. Pengiriman email reset dan upload gambar memerlukan konfigurasi layanan masing-masing.

### Perintah proyek

| Perintah | Tujuan |
|---|---|
| `npm run dev` | Server development Next.js. |
| `npm run types:check` | Pemeriksaan TypeScript tanpa emit. |
| `npm run build` | Build produksi. |
| `npm start` | Menjalankan build produksi. |

Pada `package.json` yang diperiksa tidak ada script `test` bawaan. Dokumen UAT adalah skenario manual; jangan menyatakan seluruh UAT lulus tanpa bukti eksekusi. Gunakan minimal type check dan build pada validasi perubahan kode.

### Deployment

- Masukkan environment variables pada platform deployment, bukan ke source code.
- Pastikan MongoDB dapat diakses dari runtime dan kredensialnya memiliki hak minimum yang dibutuhkan.
- Konfigurasi Cloudinary untuk media persisten dan SMTP untuk reset password jika fitur tersebut akan dipakai.
- Gunakan HTTPS pada deployment dan token perangkat unik/rahasia.
- Uji build, login tiap role, akses data, transaksi, upload, email dan perangkat pada environment sasaran.
- Jangan menganggap deployment tersedia/berhasil hanya berdasarkan konfigurasi lokal atau keberhasilan build.

## 7. Batasan teknis dan catatan operasional

1. **Tidak ada klaim integrasi penuh perangkat.** API RFID/IoT dan tampilan dapat tersedia sementara perangkat fisik tetap belum dikonfigurasi atau diuji.
2. **Subscriber bukan mailer newsletter.** Subscription menyimpan alamat/consent; SMTP pada aplikasi dipakai untuk fungsi reset password.
3. **Data lama tidak bermigrasi otomatis.** MySQL/Laravel terdahulu perlu proses ekspor, pemetaan, migrasi, dan verifikasi terpisah.
4. **Foto membutuhkan object storage untuk deployment persisten.** Konfigurasi Cloudinary harus diuji; environment tanpa kredensial tidak boleh dianggap siap untuk unggah.
5. **Data publik mungkin berupa preview.** Metrik/katalog untuk guest dapat menggunakan data demonstrasi; label Live/Preview harus diverifikasi di environment aktual.
6. **Laporan bergantung pada data sumber dan role.** Hasil kosong, data gagal dimuat, dan data yang tidak diizinkan harus dibedakan.
7. **Artefak legacy dan proyek sampingan terpisah.** File Laravel di `database/` dan folder installer bukan server backend web utama Next.js.
8. **UAT manual belum menggantikan pengujian teknis.** Validasi role, skenario batas, dan integrasi perlu dilakukan dengan data uji yang aman.
