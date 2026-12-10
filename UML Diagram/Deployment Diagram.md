# Deployment Diagram FAMS

## Tujuan

Gambarkan node saat aplikasi dijalankan/deploy dan koneksi di antara node. Diagram harus membedakan perangkat pengguna, server aplikasi, database, layanan eksternal, dan perangkat RFID. Jangan masukkan kredensial atau nilai environment variable aktual.

## Node

### 1. Perangkat pengguna

- Browser desktop/mobile.
- Memuat UI landing page, login, dan dashboard.
- Mengirim HTTPS request ke aplikasi.
- Menyimpan cookie sesi `HttpOnly`; browser tidak terhubung langsung ke MongoDB, Gmail SMTP, atau Cloudinary.

### 2. Vercel — aplikasi FAMS

- Aplikasi Next.js 16 dengan React 19 dan TypeScript.
- Menjalankan halaman web serta Next.js Route Handlers/API.
- Artefak logis:
  - UI dan halaman publik/dashboard;
  - API autentikasi dan profil;
  - API aset, peminjaman, pengembalian, dan pengaduan;
  - API konten landing, notifikasi, laporan, aktivitas;
  - API IoT/RFID.
- Memegang konfigurasi server seperti `MONGODB_URI`, `SESSION_SECRET`, SMTP, Cloudinary, dan token RFID. Diagram cukup menulis nama variabel, bukan nilainya.

### 3. MongoDB

- Database `FAMS` yang dikonfigurasi oleh `MONGODB_URI`/`MONGODB_DB`.
- Menyimpan akun dan sesi, data organisasi/katalog/aset, peminjaman/pengembalian, pengaduan, notifikasi, aktivitas, RFID, serta konten landing.
- Di production, database harus dapat dijangkau dari Vercel; jangan gambarkan `localhost` sebagai database production.

### 4. Gmail SMTP

- Layanan eksternal untuk pengiriman kode reset password.
- Koneksi dimulai dari server FAMS, bukan browser.
- Gunakan label “SMTP TLS”/“SMTP 465” sesuai konfigurasi; jangan menaruh alamat atau password pengirim aktual pada diagram.

### 5. Cloudinary

- Penyimpanan eksternal untuk gambar yang diunggah lewat management image helper (misalnya gambar pengelolaan/aset yang menggunakan helper tersebut).
- FAMS server melakukan upload dan penghapusan gambar melalui API Cloudinary.
- Kredensial Cloudinary hanya berada di environment server.

### 6. Perangkat RFID

- Perangkat ESP/ESP12F dengan reader RFID, berjalan pada jaringan yang dapat mengakses server.
- Mengirim heartbeat/status dan hasil scan ke endpoint IoT FAMS.
- Mengambil command restart yang diantrekan oleh aplikasi.
- Menggunakan HTTPS dan `RFID_DEVICE_TOKEN`; token tidak dibagikan ke browser.

## Koneksi yang digambar

- Browser ⇄ Vercel: HTTPS, halaman aplikasi dan REST/JSON atau multipart API.
- Vercel ⇄ MongoDB: koneksi server ke database menggunakan konfigurasi MongoDB.
- Vercel → Gmail SMTP: pengiriman email reset password.
- Vercel ⇄ Cloudinary: upload/hapus gambar lewat server.
- ESP RFID ⇄ Vercel: HTTPS IoT API dengan token perangkat.
- Vercel → browser: halaman, data JSON, serta status/notification yang diizinkan.

## Catatan penyimpanan file dan batas deployment

- Foto management yang memakai helper gambar saat ini diunggah ke Cloudinary.
- Beberapa dokumen/form peminjaman ditangani melalui filesystem lokal oleh server helper. Filesystem fungsi Vercel tidak boleh diasumsikan persisten setelah instance berakhir; gambarkan sebagai penyimpanan lokal sementara/area yang perlu object storage bila dipakai di production.
- MongoDB menyimpan metadata dan referensi/path sesuai fitur; jangan menyatukan semua file menjadi satu database.
- Diagram tidak perlu menggambarkan mesin pengembang sebagai node production. Bila ingin menunjukkan development, beri label terpisah: browser lokal → Next dev server → MongoDB development.

## Tata letak yang disarankan

Tempatkan Browser dan perangkat RFID di sisi klien, Vercel di tengah, dan MongoDB, Gmail SMTP, serta Cloudinary sebagai layanan eksternal di sisi kanan. Beri garis berbeda untuk HTTP aplikasi, database, SMTP, penyimpanan gambar, dan API IoT agar jalur komunikasi jelas.
