# FAMS (Faculty Asset Management System)

FAMS adalah aplikasi web untuk mengelola aset fakultas dan proses peminjaman, pengembalian, pengaduan, serta pemeliharaan. README ini mendokumentasikan aplikasi yang ada di repository saat ini; backend web menggunakan Next.js dan MongoDB, bukan Laravel/MySQL.

## Teknologi

- Node.js 22 atau lebih baru.
- Next.js 16 (App Router), React 19, dan TypeScript.
- Tailwind CSS 4.
- MongoDB Node.js Driver 6; database default bernama `FAMS`.
- Nodemailer untuk email reset password.
- Cloudinary untuk penyimpanan foto terkelola pada deployment.
- API Route Handlers Next.js untuk autentikasi dan data aplikasi.

Diagram UML tersedia di [`UML Diagram/`](./UML%20Diagram/). Diagram merupakan dokumentasi pendamping; kode aplikasi adalah acuan utama untuk implementasi terbaru.

## Menjalankan secara lokal

1. Pasang Node.js 22+ dan jalankan MongoDB lokal atau siapkan MongoDB Atlas.
2. Salin `.env.example` menjadi `.env.local`:

   ```powershell
   Copy-Item .env.example .env.local
   ```

3. Buat rahasia sesi acak dan isi `SESSION_SECRET` dengan nilai minimal 32 karakter:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
   ```

4. Periksa dan sesuaikan konfigurasi di `.env.local`, lalu instal dependensi dan jalankan:

   ```powershell
   npm install
   npm run dev
   ```

5. Buka `http://localhost:3000`.

Untuk login, buat akun melalui halaman pendaftaran. Pendaftaran publik selalu membuat akun berperan `peminjam`; akun `admin` dan `pengelola` harus disiapkan oleh administrator melalui pengelolaan pengguna atau proses seed/manual yang sesuai. Proyek tidak menyediakan kredensial demo baku.

## Konfigurasi environment

| Variabel | Kegunaan |
|---|---|
| `MONGODB_URI` | URI koneksi MongoDB. Gunakan instance yang dapat dijangkau dari lingkungan aplikasi. |
| `MONGODB_DB` | Nama database; default `FAMS`. |
| `SESSION_SECRET` | Rahasia acak minimal 32 karakter untuk menandatangani cookie sesi. |
| `RFID_DEVICE_TOKEN` | Token rahasia untuk endpoint perangkat RFID/IoT. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Kredensial Cloudinary untuk upload foto aset, profil, dan konten. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Konfigurasi SMTP untuk email reset password. |
| `NEXT_PUBLIC_FAMS_DESKTOP_DOWNLOAD_URL` | Opsional; mengganti tautan installer desktop Windows pada landing page. |

Reset password membutuhkan SMTP yang valid. Jika menggunakan Gmail, aktifkan Verifikasi 2 Langkah dan gunakan App Password. Upload foto terkelola memerlukan konfigurasi Cloudinary. Endpoint IoT membutuhkan token yang sama dengan konfigurasi perangkat. Ganti semua nilai contoh sebelum menjalankan atau deploy aplikasi; jangan commit `.env`, `.env.local`, kredensial, atau token.

Untuk Vercel, atur seluruh variabel yang dibutuhkan pada **Project → Settings → Environment Variables**. Jangan gunakan URI `localhost` untuk MongoDB di deployment; gunakan database yang dapat diakses dari Vercel, misalnya MongoDB Atlas. Atur Cloudinary untuk upload persisten dan SMTP untuk reset password.

## Akses pengguna dan menu

Semua halaman dashboard memerlukan sesi aktif. Pengguna tanpa sesi diarahkan ke `/login`. Hak akses halaman dashboard diperiksa di server; navigasi sidebar juga disaring menurut role.

| Role | Akses utama |
|---|---|
| `admin` | Seluruh halaman dashboard, termasuk manajemen pengguna/akademik, log aktivitas, pengelolaan pesan kontak dan konten landing page. |
| `pengelola` | Operasional aset, peminjaman/persetujuan, pengembalian/pemeriksaan, pengaduan/pemeliharaan, RFID, laporan, notifikasi, panduan, dan profil. Tidak dapat membuka manajemen pengguna, log aktivitas, atau halaman admin untuk pesan kontak dan konten landing page. |
| `peminjam` | Dashboard, artikel/panduan, katalog aset, data dan kalender peminjaman, pengembalian/testimoni, pengaduan serta riwayatnya, notifikasi, panduan, dan profil. |

Peran tidak dapat dipilih melalui pendaftaran publik. Akses API juga bergantung pada autentikasi dan pemeriksaan yang diterapkan pada endpoint terkait.

## Halaman dan route web

Landing page, halaman autentikasi, dan dashboard menggunakan route catch-all Next.js di `app/[[...segments]]/page.tsx`; isi halaman dipetakan di `resources/js/components/NextPage.tsx`.

**Halaman publik dan autentikasi**

- `/` — landing page: ringkasan, fakultas, kalender, katalog, artikel, testimoni, FAQ, subscription, kontak, dan unduhan desktop.
- `/inclusive-design`, `/responsive-design` — halaman dokumentasi/pratinjau desain.
- `/splash-login`, `/login`, `/register`, `/forgot-password`, `/forgot-password/verify`, `/reset-password`, `/verify-email` — alur autentikasi dan reset password.

**Dashboard** (memerlukan login dan mengikuti batas akses role)

- `/dashboard`, `/dashboard/artikel`
- `/dashboard/aset`, `/dashboard/aset/katalog`, `/dashboard/aset/barang`, `/dashboard/aset/ruangan`, `/dashboard/aset/lokasi`
- `/dashboard/peminjaman`, `/dashboard/peminjaman/kalender`, `/dashboard/peminjaman/persetujuan`
- `/dashboard/pengembalian`, `/dashboard/pengembalian/pemeriksaan`, `/dashboard/pengembalian/testimoni`
- `/dashboard/pengaduan`, `/dashboard/pengaduan/riwayat`, `/dashboard/pemeliharaan`
- `/dashboard/rfid`, `/dashboard/rfid/pemindaian`
- `/dashboard/laporan` serta subhalaman `/aset`, `/peminjaman`, `/pengembalian`, `/kerusakan`, `/pemeliharaan`, `/rfid`, `/pemindaian-rfid`, `/pengguna`, `/organisasi`, dan `/lokasi`
- `/dashboard/notifikasi`, `/dashboard/log-aktivitas`
- `/dashboard/pengguna`, `/dashboard/pengguna/organisasi`, `/dashboard/pengguna/fakultas`, `/dashboard/pengguna/prodi`
- `/dashboard/pengaturan`, `/dashboard/pengaturan/profil`, `/dashboard/pengaturan/pesan-kontak`, `/dashboard/pengaturan/artikel`, `/dashboard/pengaturan/faq`, `/dashboard/pengaturan/testimoni`, `/dashboard/pengaturan/subscriber`

Route lama `/dashboard/peminjaman/pengajuan` diarahkan ke `/dashboard/peminjaman`; `/dashboard/pemeliharaan/jadwal` diarahkan ke `/dashboard/pemeliharaan`.

## Fitur aplikasi

- **Akun dan profil:** pendaftaran peminjam, login/logout, pengaturan profil dan password, sesi yang dapat dicabut, serta reset password melalui kode email. Password disimpan sebagai hash; cookie sesi menggunakan `HttpOnly`.
- **Manajemen data:** CRUD pengguna, organisasi, fakultas, program studi, lokasi, ruangan, barang, dan aset; dilengkapi pencarian/filter pada tampilan terkait.
- **Katalog dan RFID:** katalog aset, kode RFID pada master barang/ruangan, riwayat pemindaian, serta endpoint perangkat dan perintah RFID. Endpoint perangkat diamankan dengan `RFID_DEVICE_TOKEN`; keberadaan endpoint tidak berarti perangkat fisik ESP32 telah diuji atau terpasang.
- **Peminjaman dan pengembalian:** pengajuan, pemeriksaan ketersediaan, persetujuan/penolakan, kalender, pengajuan pengembalian, pemeriksaan kondisi, dan pelepasan pengembalian.
- **Pengaduan dan pemeliharaan:** pelaporan kerusakan dan tindak lanjut pengaduan/pemeliharaan.
- **Notifikasi dan log aktivitas:** notifikasi per pengguna, status baca, serta pencatatan aktivitas yang dapat dilihat sesuai role.
- **Laporan:** ringkasan dan laporan aset, transaksi, pemeliharaan, RFID, pengguna, organisasi, serta lokasi.
- **Konten landing page:** pengelolaan artikel, FAQ, testimoni, pesan kontak, dan subscriber. Pendaftaran subscriber tersimpan; pengiriman newsletter massal memerlukan integrasi tambahan.
- **Foto dan file:** upload foto profil, aset, master data, dan konten menggunakan Cloudinary.

Pengunjung tanpa login dapat melihat konten publik. Beberapa bagian landing page, seperti metrik dan katalog, menggunakan data pratinjau/demonstrasi ketika tidak tersedia data live; jangan menyajikan data contoh sebagai inventaris aktual.

## API

API berada di `app/api/` dan dikelompokkan berdasarkan fitur: `/api/auth/*`, `/api/profile/*`, `/api/admin/*`, `/api/dashboard/*`, `/api/catalog/*`, `/api/academic-catalog`, `/api/borrowings/*`, `/api/returns/*`, `/api/complaints/*`, `/api/rfid/*`, `/api/iot/rfid/*`, `/api/notifications/*`, `/api/activity-logs/*`, `/api/landing/*`, `/api/contact`, `/api/subscriptions`, dan `/api/testimonials`.

Endpoint admin mengelola data dan konten; endpoint operasional menangani transaksi, pemeriksaan akses, notifikasi, serta pencatatan. Lihat route handler di `app/api/` untuk metode HTTP, skema payload, dan otorisasi setiap endpoint.

## Data dan batasan penting

- MongoDB adalah sumber data aplikasi web. Data utama mencakup pengguna/sesi, master organisasi dan aset, peminjaman/pengembalian, pengaduan/pemeliharaan, notifikasi, log aktivitas, serta konten landing page.
- Migrasi dari aplikasi Laravel/MySQL lama tidak otomatis dilakukan. Data lama harus diekspor dan dimigrasikan terpisah jika masih dibutuhkan.
- Endpoint RFID/IoT tersedia, tetapi perangkat fisik dan koneksi ESP32 harus dikonfigurasi serta diuji secara terpisah sebelum dinyatakan beroperasi.
- Newsletter tidak otomatis dikirim hanya dengan menyimpan subscriber. SMTP yang tersedia digunakan untuk kebutuhan reset password.
- Deployment memerlukan MongoDB yang dapat dijangkau. Penyimpanan foto persisten menggunakan Cloudinary, bukan filesystem sementara serverless.
- Verifikasi role, data, email, upload, dan perangkat di environment target sebelum rilis.

## Perintah dan validasi

| Perintah | Kegunaan |
|---|---|
| `npm run dev` | Menjalankan server pengembangan. |
| `npm run types:check` | Memeriksa tipe TypeScript (`tsc --noEmit`). |
| `npm run build` | Membuat build produksi Next.js. |
| `npm start` | Menjalankan build produksi. |

`package.json` saat ini tidak mendefinisikan script `test`; jalankan pemeriksaan tipe dan build untuk validasi dasar.

## Struktur utama

```text
app/
  [[...segments]]/page.tsx  Resolusi halaman publik dan dashboard
  api/                      Route handler API
resources/
  js/pages/                 Halaman React
  js/components/            Komponen dan pemetaan halaman/menu
  js/lib/                   Logika sisi klien dan server
  js/sections/              Bagian landing page
  css/app.css               Styling aplikasi
database/                   Migrasi, seeder, dan factory warisan
public/                     Aset statis
UML Diagram/                Dokumentasi diagram
```
