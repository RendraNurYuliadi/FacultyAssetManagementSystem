# Landing Page FAMS

**Status dokumen:** Draf

## 1. Mengenal Landing Page

Landing page FAMS adalah halaman beranda publik yang memperkenalkan sistem pengelolaan aset fakultas. Halaman ini membantu pengunjung memahami fungsi FAMS, melihat ringkasan aset dan aktivitas, menelusuri katalog, serta menemukan cara untuk masuk atau menghubungi pengelola.

Landing page berfungsi sebagai pintu informasi dan navigasi. Proses operasional seperti mengajukan peminjaman, memproses pengembalian, dan mengelola pemeliharaan dilakukan melalui dashboard sesuai hak akses pengguna.

## 2. Tujuan

- Mengenalkan FAMS dan manfaatnya bagi pengelolaan aset fakultas.
- Menampilkan katalog aset beserta informasi kondisi dan ketersediaannya.
- Memberikan gambaran proses peminjaman dan jadwal penggunaan aset.
- Mengarahkan pengguna ke dashboard atau halaman masuk sesuai kebutuhan.
- Menyediakan informasi, FAQ, artikel, testimoni, dan kanal kontak.

## 3. Navigasi Utama

Navigasi halaman menyediakan akses ke bagian-bagian utama, seperti Beranda, Ringkasan, Tentang, Fitur, Kalender Peminjaman, Katalog Aset, FAQ, dan Kontak. Pada layar yang lebih kecil, sebagian tautan dapat dikelompokkan di menu tambahan.

- **Pengunjung:** dapat membuka halaman masuk.
- **Pengguna yang sudah masuk:** dapat membuka menu akun, dashboard, profil, atau keluar.
- **Admin:** mendapat ajakan khusus untuk memantau kondisi aset dan tombol menuju dashboard.
- **Pengguna non-admin:** dapat diarahkan ke alur pengajuan peminjaman dari katalog jika aset memenuhi syarat.

## 4. Bagian-Bagian Landing Page

Urutan bagian berikut mengikuti susunan halaman saat ini. Beberapa bagian hanya muncul jika datanya tersedia.

### 4.1 Hero

Bagian pembuka yang menjelaskan FAMS secara singkat. Hero menggunakan pesan dan tombol ajakan untuk mengarahkan pengunjung, misalnya menuju katalog atau halaman masuk. Isi hero dapat berubah mengikuti status login dan role pengguna.

### 4.2 Ringkasan

Menampilkan gambaran angka dan aktivitas terkait aset dan peminjaman. Untuk pengguna yang sudah masuk, informasi diambil dari data aplikasi: admin dan pengelola melihat cakupan umum, sedangkan peminjam melihat ringkasan aktivitas peminjamannya. Pengunjung yang belum masuk dapat melihat data contoh.

### 4.3 Unduhan Aplikasi Desktop

Bagian ini menyediakan informasi dan tautan unduhan aplikasi desktop FAMS jika tersedia. Tautan unduhan dapat dikonfigurasi oleh aplikasi.

### 4.4 Alur Aset dan Tentang FAMS

Menjelaskan gambaran alur penggunaan aset serta latar belakang dan tujuan FAMS agar pengunjung memahami bagaimana sistem mendukung pengelolaan aset.

### 4.5 Fakultas

Menampilkan informasi fakultas yang terhubung dengan aplikasi. Daftar ini dimuat dari data yang tersedia di sistem.

### 4.6 Fitur

Merangkum kemampuan utama FAMS, termasuk katalog aset, peminjaman, pengembalian, pemeliharaan, dan pemantauan informasi aset.

### 4.7 Cara Kerja

Memberikan gambaran langkah penggunaan FAMS dari menemukan aset hingga mengikuti proses pengajuan dan pemantauan melalui dashboard.

### 4.8 Kalender Peminjaman

Menampilkan jadwal peminjaman agar pengunjung dapat melihat aktivitas penggunaan aset. Kalender menyediakan navigasi periode dan informasi jadwal. Tampilan publik hanya memuat informasi yang dipilih untuk ditampilkan; data kontak dan identitas sensitif tidak ditampilkan.

### 4.9 Katalog Aset

Pengunjung dapat menelusuri aset melalui kartu katalog, mencari nama atau kode aset, serta menggunakan filter kategori dan status. Katalog mendukung pagination dan modal detail aset.

Detail aset dapat memuat informasi seperti identitas dan foto aset, kategori, lokasi, kondisi, harga perolehan, sumber dana, data sumber dan lokasi, serta informasi tambahan yang relevan. Untuk aset yang sedang dipinjam atau dalam pemeliharaan, informasi aktivitas terkait dapat ditampilkan jika tersedia.

Pada sesi admin, bagian katalog menggunakan ajakan untuk memantau kondisi aset dan mengarahkan admin ke dashboard, bukan menawarkan pengajuan peminjaman.

### 4.10 Artikel

Menampilkan artikel atau informasi yang dipublikasikan untuk membantu pengguna memahami aset dan penggunaan sistem. Bagian ini dapat dibuka untuk membaca informasi yang lebih lengkap.

### 4.11 Testimoni

Menampilkan testimoni yang telah dipublikasikan. Testimoni dapat menyertakan foto pengguna; jika foto khusus tidak diberikan, foto profil pengguna dapat digunakan sebagai gambar bawaan.

### 4.12 FAQ

Menyediakan jawaban untuk pertanyaan umum tentang penggunaan FAMS. Pertanyaan dan jawaban ditampilkan dalam format yang dapat dibuka dan ditutup.

### 4.13 Langganan Informasi

Formulir ini menerima pendaftaran alamat email untuk memperoleh informasi. Pendaftaran disimpan oleh aplikasi. Pengiriman email berkala memerlukan layanan email yang dikonfigurasi.

### 4.14 Kontak

Menyediakan formulir agar pengunjung dapat mengirim pertanyaan atau masukan kepada pengelola FAMS.

### 4.15 Footer dan Tombol Aksi Mengambang

Footer memuat tautan navigasi dan informasi tambahan. Tombol aksi mengambang menyediakan akses cepat ke tindakan atau bagian kontak yang tersedia.

## 5. Perilaku Berdasarkan Role

| Role | Pengalaman di landing page |
|---|---|
| Pengunjung | Dapat membaca informasi publik, melihat katalog dan jadwal publik, serta menggunakan kontak. Ringkasan atau katalog tertentu dapat berisi data contoh. Pengajuan yang memerlukan akun diarahkan ke proses masuk. |
| Peminjam | Dapat melihat informasi katalog dan ringkasan peminjaman sesuai akun. Pengajuan dan aktivitas operasional dilakukan melalui dashboard. |
| Pengelola | Dapat melihat data operasional sesuai hak akses dan membuka dashboard untuk mengelola proses yang menjadi tanggung jawabnya. |
| Admin | Dapat melihat ringkasan cakupan umum. Ajakan pada katalog mengarahkan admin ke dashboard untuk memantau kondisi aset; tindakan operasional tetap mengikuti hak akses admin. |

Tombol dan tindakan yang tersedia dapat berbeda menurut role. Landing page tidak menggantikan pemeriksaan izin di dashboard atau server.

## 6. Alur Umum Penggunaan

1. Pengunjung membaca informasi FAMS atau mencari aset di katalog.
2. Pengunjung membuka detail aset untuk memeriksa kondisi, lokasi, ketersediaan, dan informasi tambahan.
3. Jika ingin mengajukan peminjaman, pengguna masuk terlebih dahulu bila belum memiliki sesi, lalu melanjutkan melalui dashboard.
4. Pengguna memantau status pengajuan dan aktivitas selanjutnya melalui dashboard.
5. Admin menggunakan tombol pemantauan pada katalog untuk menuju dashboard dan melihat kondisi aset.

## 7. Data dan Catatan Integrasi

- Sebagian informasi landing page bersifat publik, sementara ringkasan dan data katalog tertentu menyesuaikan sesi pengguna.
- Ketersediaan aset dan detail operasional dapat berubah. Informasi pada landing page bukan pengganti data terbaru di dashboard.
- Jadwal publik tidak menampilkan nomor telepon atau informasi identitas sensitif peminjam.
- Pendaftaran email dicatat oleh sistem, tetapi pengiriman buletin membutuhkan integrasi layanan email.
- Tautan atau nomor WhatsApp langsung bergantung pada konfigurasi kontak. Jika belum dikonfigurasi, tombol dapat mengarahkan pengguna ke bagian kontak.
- Pengguna perlu masuk untuk menjalankan proses yang memerlukan autentikasi dan izin tertentu.

## 8. Ringkasan

Landing page FAMS memperkenalkan sistem, memberikan akses ke katalog dan informasi publik, serta mengarahkan setiap role ke langkah berikutnya. Pengunjung menggunakannya untuk mencari informasi; peminjam dan pengelola melanjutkan pekerjaan melalui dashboard; admin menggunakannya sebagai pintu pemantauan kondisi aset.
