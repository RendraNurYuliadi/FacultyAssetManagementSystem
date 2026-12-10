# Daftar Todo Implementasi FAMS

## Petunjuk pengisian

Daftar ini merangkum pekerjaan implementasi dan tindak lanjut yang dapat diidentifikasi dari aplikasi web FAMS di repository. Urutan nomor membantu pemindahan ke spreadsheet dan bukan urutan ketergantungan teknis atau perkiraan jadwal.

- Kolom **PIC** sengaja dikosongkan untuk diisi oleh tim.
- **Ada di kode; UAT belum diverifikasi** berarti fitur/halaman/API terkait ditemukan pada repository; status tersebut bukan klaim bahwa fitur sudah lulus pengujian pengguna atau siap produksi.
- **Parsial; perlu verifikasi/integrasi** berarti kode menyediakan sebagian alur, tetapi hasil akhirnya bergantung pada konfigurasi, perangkat, data, atau validasi tambahan.
- **Belum tersedia / tindak lanjut** berarti masih ada pekerjaan yang belum tampak sebagai fungsi lengkap pada aplikasi web saat dokumen dibuat.
- Perbarui status hanya setelah ada bukti yang disepakati tim. Cantumkan detail bukti, blocker, dan tanggal pembaruan di kolom tambahan spreadsheet bila diperlukan.
- Daftar ini membahas implementasi web utama. Proyek installer Desktop dan Android di repository merupakan proyek terpisah; keberadaan foldernya tidak menandakan integrasi penuh dengan web.

## Todo implementasi dan tindak lanjut

| No | Nama Todo | PIC | Status |
|---:|---|---|---|
| 1 | [Fondasi] Menetapkan nama proyek, tujuan, role, dan lingkup aplikasi FAMS |  | Ada di dokumentasi; perlu persetujuan pemilik proyek |
| 2 | [Fondasi] Menyiapkan proyek Next.js App Router sebagai aplikasi web utama |  | Ada di kode; UAT belum diverifikasi |
| 3 | [Fondasi] Menyiapkan React dan TypeScript untuk halaman dan komponen aplikasi |  | Ada di kode; UAT belum diverifikasi |
| 4 | [Fondasi] Menyiapkan Tailwind CSS dan tema antarmuka FAMS |  | Ada di kode; UAT belum diverifikasi |
| 5 | [Fondasi] Menyiapkan alias import, konfigurasi TypeScript strict, dan struktur `resources/js` |  | Ada di kode; type check perlu dijalankan pada perubahan |
| 6 | [Fondasi] Menyiapkan konfigurasi environment dan contoh `.env.example` |  | Ada di kode; nilai environment target perlu diisi dan diverifikasi |
| 7 | [Fondasi] Menyiapkan perintah development, type check, build, dan start produksi |  | Ada di manifest; command perlu dijalankan pada environment rilis |
| 8 | [Fondasi] Mendokumentasikan struktur aplikasi, setup, role, route, dan batasan layanan |  | Ada di README dan Project Documentation; perlu pemeliharaan berkala |
| 9 | [Landing page] Membuat root layout, metadata dasar, bahasa halaman, dan stylesheet global |  | Ada di kode; UAT belum diverifikasi |
| 10 | [Landing page] Membuat navbar desktop dan navigasi ke bagian halaman |  | Ada di kode; UAT belum diverifikasi |
| 11 | [Landing page] Membuat menu navigasi untuk viewport mobile |  | Ada di kode; perlu verifikasi lintas perangkat |
| 12 | [Landing page] Membuat hero, pesan utama, dan call-to-action menuju alur aplikasi |  | Ada di kode; UAT belum diverifikasi |
| 13 | [Landing page] Membuat bagian ringkasan metrik aset dan aktivitas |  | Ada di kode; angka guest dapat berupa demonstrasi |
| 14 | [Landing page] Membedakan label data demonstrasi dan data terkini |  | Ada di kode; perlu verifikasi sumber data di deployment |
| 15 | [Landing page] Membuat bagian pengenalan FAMS, fakultas, manfaat, dan fitur |  | Ada di kode; UAT belum diverifikasi |
| 16 | [Landing page] Membuat penjelasan alur penggunaan dan interaksi detail langkah |  | Ada di kode; UAT belum diverifikasi |
| 17 | [Landing page] Membuat kalender publik untuk jadwal peminjaman |  | Ada di kode; data yang ditampilkan perlu review privasi |
| 18 | [Landing page] Membuat katalog aset publik dengan pencarian dan pagination |  | Ada di kode; guest dapat melihat data preview |
| 19 | [Landing page] Membuat detail aset, navigasi foto, status, sumber, dan lokasi |  | Ada di kode; UAT belum diverifikasi |
| 20 | [Landing page] Membuat bagian artikel publik dan navigasi carousel/detail |  | Ada di kode; bergantung pada artikel yang dipublikasikan |
| 21 | [Landing page] Membuat bagian testimoni publik dan navigasi carousel |  | Ada di kode; perlu memastikan moderasi sebelum tayang |
| 22 | [Landing page] Membuat FAQ publik dengan interaksi buka-tutup jawaban |  | Ada di kode; bergantung pada FAQ yang aktif |
| 23 | [Landing page] Membuat formulir kontak publik dan validasi input |  | Ada di kode; UAT belum diverifikasi |
| 24 | [Landing page] Menyimpan pesan kontak dan mengirim notifikasi kepada admin |  | Ada di kode; penyimpanan tersedia, pengiriman notifikasi perlu verifikasi |
| 25 | [Landing page] Membuat form email subscriber dengan persetujuan |  | Ada di kode; penyimpanan email bukan pengiriman newsletter |
| 26 | [Landing page] Menyediakan feedback sukses, error, loading, dan submit ulang form publik |  | Ada di kode; perlu uji jaringan gagal dan pengiriman ganda |
| 27 | [Landing page] Membuat tautan download installer desktop yang dapat dikonfigurasi |  | Ada di kode; URL dan file target perlu diverifikasi |
| 28 | [Landing page] Membuat footer, floating actions, anchor section, dan navigasi kembali ke atas |  | Ada di kode; UAT belum diverifikasi |
| 29 | [Landing page] Membuat halaman informasi inclusive design dan responsive design |  | Ada di kode; interaksi dan konten perlu UAT |
| 30 | [Landing page] Memastikan tampilan landing page responsif dan mendukung reduced motion |  | Ada sebagian di kode; perlu uji browser, keyboard, dan viewport |
| 31 | [Autentikasi] Membuat halaman login dan validasi kredensial |  | Ada di kode; perlu UAT tiap role |
| 32 | [Autentikasi] Membuat route splash/login dan penanganan redirect/status |  | Ada di kode; perlu UAT navigasi langsung dan query |
| 33 | [Autentikasi] Membuat registrasi publik akun peminjam |  | Ada di kode; role admin/pengelola tidak boleh dibuat dari registrasi publik |
| 34 | [Autentikasi] Membuat field registrasi kondisional mahasiswa, dosen, staf, dan eksternal |  | Ada di kode; seluruh kombinasi perlu UAT |
| 35 | [Autentikasi] Menghubungkan pilihan fakultas dan program studi dari katalog akademik |  | Ada di kode; bergantung pada master akademik |
| 36 | [Autentikasi] Memvalidasi email, telepon, identitas, afiliasi, angkatan, dan alamat saat registrasi |  | Ada di kode; batas input perlu UAT |
| 37 | [Autentikasi] Mencegah email dan NIM/NIP/NIK duplikat saat pembuatan akun |  | Ada di kode; perlu uji konflik dan indeks database |
| 38 | [Autentikasi] Meng-hash password dan memvalidasi konfirmasi serta panjang password |  | Ada di kode; perlu validasi keamanan dan aturan kebijakan |
| 39 | [Autentikasi] Membuat login berbasis sesi dan opsi remember me |  | Ada di kode; masa sesi perlu UAT pada browser target |
| 40 | [Autentikasi] Menandatangani cookie sesi dan mengatur atribut HttpOnly, SameSite, dan Secure |  | Ada di kode; perlu verifikasi konfigurasi HTTPS production |
| 41 | [Autentikasi] Menyimpan sesi di MongoDB agar sesi dapat dicabut |  | Ada di kode; perlu uji logout dan penghapusan akun |
| 42 | [Autentikasi] Membuat logout dengan penghapusan cookie dan pencabutan sesi |  | Ada di kode; perlu UAT tab/browser lain |
| 43 | [Autentikasi] Membuat permintaan kode reset password melalui SMTP |  | Ada di kode; perlu SMTP aktif dan uji email nyata |
| 44 | [Autentikasi] Membuat verifikasi kode reset, masa berlaku, dan batas percobaan |  | Ada di kode; perlu UAT expiry serta rate limit |
| 45 | [Autentikasi] Membuat penggantian password dengan grant reset sementara |  | Ada di kode; perlu uji kode lama, grant kedaluwarsa, dan login ulang |
| 46 | [Autentikasi] Membuat pembatasan laju untuk login, pendaftaran, reset, dan upload foto |  | Ada di kode; threshold perlu diuji di environment terisolasi |
| 47 | [Autentikasi] Membuat upload, preview, crop, dan penghapusan foto saat registrasi |  | Ada di kode; konfigurasi Cloudinary dan batas file perlu UAT |
| 48 | [Autentikasi] Menangani halaman verifikasi email sesuai kemampuan implementasi aktual |  | Parsial; jangan mengklaim verifikasi email aktif tanpa alur pembuktian |
| 49 | [Profil] Membuat halaman baca dan edit profil pengguna |  | Ada di kode; perlu UAT per kategori peminjam |
| 50 | [Profil] Membuat upload dan penggantian avatar melalui penyimpanan gambar |  | Ada di kode; perlu kredensial Cloudinary dan uji kegagalan |
| 51 | [Profil] Membuat perubahan password dari halaman profil dengan validasi password lama |  | Ada di kode; perlu uji keamanan dan sesi aktif |
| 52 | [Otorisasi] Membuat pemeriksaan sesi server untuk semua halaman dashboard |  | Ada di kode; perlu UAT route langsung tanpa sesi |
| 53 | [Otorisasi] Membatasi halaman dashboard sesuai role admin, pengelola, dan peminjam |  | Ada di kode; perlu UAT akses positif dan negatif |
| 54 | [Otorisasi] Menyaring item sidebar berdasarkan hak akses role |  | Ada di kode; UI bukan pengganti pemeriksaan server/API |
| 55 | [Otorisasi] Membatasi endpoint admin dan endpoint operasional berdasarkan role |  | Ada di kode; semua endpoint perlu diuji dengan request langsung |
| 56 | [Otorisasi] Membatasi data peminjaman, pengembalian, pengaduan, dan notifikasi milik peminjam |  | Ada di kode; perlu UAT isolasi antar akun |
| 57 | [Dashboard] Membuat layout dashboard, sidebar, header, breadcrumb, dan navigasi mobile |  | Ada di kode; perlu UAT lintas resolusi |
| 58 | [Dashboard] Membuat ringkasan dashboard dan informasi aktivitas/tindak lanjut |  | Ada di kode; cocokkan hasil dengan data operasional |
| 59 | [Dashboard] Membuat badge/pengingat menu dan refresh jumlah pekerjaan |  | Ada di kode; perlu uji gagal jaringan dan konsistensi jumlah |
| 60 | [Master aset] Membuat CRUD lokasi beserta alamat, area, kontak, PIC, deskripsi, dan foto |  | Ada di kode; perlu UAT validasi dan relasi |
| 61 | [Master aset] Membuat CRUD master barang beserta kategori, lokasi, spesifikasi, status, dan foto |  | Ada di kode; perlu UAT seluruh field |
| 62 | [Master aset] Membuat CRUD master ruangan beserta gedung, lantai, nomor, kapasitas, dan fasilitas |  | Ada di kode; perlu UAT seluruh field |
| 63 | [Master aset] Menghubungkan barang dan ruangan dengan lokasi terdaftar |  | Ada di kode; perlu uji relasi valid dan referensi terhapus |
| 64 | [Master aset] Menambahkan kode RFID unik pada master barang dan ruangan |  | Ada di kode; perlu uji UID duplikat lintas koleksi |
| 65 | [Master aset] Membuat CRUD aset yang bersumber dari barang atau ruangan |  | Ada di kode; perlu uji sumber, field otomatis, dan relasi |
| 66 | [Master aset] Menyimpan kode, kuantitas, kondisi, status, tanggal, harga, dana, dan keterangan aset |  | Ada di kode; perlu verifikasi aturan bisnis dan validasi angka |
| 67 | [Master aset] Mencegah kode aset dan kode master yang duplikat |  | Ada di kode; perlu uji konflik aplikasi dan indeks database |
| 68 | [Master aset] Membuat pencarian, filter, pagination, detail, dan aksi CRUD tabel |  | Ada di kode; perlu uji daftar kosong dan jumlah halaman |
| 69 | [Master aset] Membuat preview/gallery foto pada data aset dan master |  | Ada di kode; perlu uji file hilang, banyak foto, dan fallback |
| 70 | [Master aset] Melindungi penghapusan data yang masih direferensikan aset/transaksi |  | Ada di sebagian endpoint; perlu uji seluruh jenis relasi |
| 71 | [Master aset] Membuat penghapusan massal dengan konfirmasi eksplisit `HAPUS` |  | Ada di kode untuk master tertentu; admin-only dan perlu uji environment aman |
| 72 | [Katalog] Membuat katalog aset dashboard dan endpoint data katalog |  | Ada di kode; perlu uji data, filter, status, dan cakupan role |
| 73 | [Organisasi] Membuat pengelolaan organisasi beserta logo dan data kontak |  | Ada di kode; perlu UAT validasi dan penghapusan |
| 74 | [Akademik] Membuat pengelolaan fakultas dan program studi |  | Ada di kode; admin-only dan perlu uji relasi pengguna |
| 75 | [Akademik] Menyediakan seed katalog akademik dengan akses terbatas |  | Ada di kode; perlu review idempotensi dan aman digunakan |
| 76 | [Peminjaman] Membuat form wizard pengajuan dengan identitas dan konteks peminjam |  | Ada di kode; perlu UAT tiap jenis peminjam |
| 77 | [Peminjaman] Membuat pemilihan jenis aset, pencarian, kuantitas, tujuan, dan lokasi penggunaan |  | Ada di kode; perlu uji batas kuantitas/ketersediaan |
| 78 | [Peminjaman] Membuat pemilihan tanggal/jam dan pemeriksaan ketersediaan |  | Ada di kode; perlu uji konflik, tanggal lampau, dan batas waktu |
| 79 | [Peminjaman] Membuat dukungan dokumen pendukung untuk permohonan |  | Ada di kode; perlu verifikasi batas file dan format yang diterima |
| 80 | [Peminjaman] Menyimpan pengajuan dengan kode dan status awal yang benar |  | Ada di kode; perlu uji transaksi dan pencegahan submit ganda |
| 81 | [Peminjaman] Membuat daftar dan detail peminjaman sesuai cakupan role |  | Ada di kode; perlu uji data sendiri versus semua data |
| 82 | [Peminjaman] Membuat persetujuan dan penolakan pengajuan oleh admin/pengelola |  | Ada di kode; perlu uji alasan, notifikasi, dan status aset |
| 83 | [Peminjaman] Mencegah persetujuan ganda dan konflik ketersediaan aset |  | Ada di kode; perlu pengujian concurrency dan kondisi balapan |
| 84 | [Peminjaman] Membuat kalender peminjaman dashboard dan detail jadwal |  | Ada di kode; perlu uji navigasi tanggal dan akses role |
| 85 | [Pengembalian] Membuat pengajuan return hanya untuk peminjaman yang memenuhi syarat |  | Ada di kode; perlu UAT data valid dan invalid |
| 86 | [Pengembalian] Memvalidasi tanggal, catatan, foto bukti, dan jumlah lampiran return |  | Ada di kode; perlu UAT batas ukuran/jumlah dan tanggal |
| 87 | [Pengembalian] Membuat status `Diproses Pengembalian` pada aset saat return diajukan |  | Ada di kode; perlu uji rollback jika penyimpanan gagal |
| 88 | [Pengembalian] Membuat pemeriksaan kondisi aset per item return |  | Ada di kode; perlu UAT kondisi baik/rusak dan progress |
| 89 | [Pengembalian] Mencegah pelepasan aset sebelum inspeksi atau saat kondisi belum baik |  | Ada di kode; perlu UAT seluruh kondisi |
| 90 | [Pengembalian] Melepas status aset ke tersedia setelah pemeriksaan memenuhi syarat |  | Ada di kode melalui aksi manual; perlu verifikasi alur dan histori |
| 91 | [Pengembalian] Membuat daftar/detail return dan progres yang bisa dipantau peminjam |  | Ada di kode; perlu UAT isolasi dan refresh status |
| 92 | [Testimoni] Membuat formulir kirim testimoni peminjam |  | Ada di kode; perlu UAT validasi dan moderasi |
| 93 | [Pengaduan] Membuat daftar aset eligible untuk pelaporan kerusakan |  | Ada di kode; perlu uji kondisi/status yang eligible |
| 94 | [Pengaduan] Membuat form laporan dengan judul, deskripsi, prioritas, dan validasi |  | Ada di kode; perlu UAT seluruh prioritas dan batas panjang |
| 95 | [Pengaduan] Menyimpan laporan, kode, pelapor, status awal, dan histori |  | Ada di kode; perlu verifikasi data dan notifikasi |
| 96 | [Pengaduan] Mencegah laporan aktif ganda untuk aset yang sama |  | Ada di kode; perlu uji konflik pada submit berulang |
| 97 | [Pengaduan] Membuat riwayat pengaduan peminjam dengan filter/status/timeline |  | Ada di kode; perlu UAT privasi antar akun |
| 98 | [Pengaduan] Membuat tinjauan, persetujuan, penolakan, dan catatan oleh pengelola/admin |  | Ada di kode; perlu verifikasi transisi status dan history |
| 99 | [Pemeliharaan] Membuat jadwal, teknisi, waktu, catatan, dan progres pekerjaan |  | Ada di kode; perlu UAT alur pemeliharaan end-to-end |
| 100 | [Pemeliharaan] Menyelesaikan pekerjaan dan memperbarui kondisi/status aset |  | Ada di kode; perlu verifikasi aturan kapan aset kembali tersedia |
| 101 | [RFID/IoT] Mengelola mapping UID master dan aset |  | Ada di kode; perlu uji konsistensi UID sumber |
| 102 | [RFID/IoT] Membuat pemindaian RFID dan pencocokan aset melalui API |  | Ada di kode; penggunaan perangkat fisik perlu dibuktikan terpisah |
| 103 | [RFID/IoT] Membuat perubahan status aset dan pencatatan metode scan |  | Ada di kode; perlu UAT UID tidak dikenal dan status invalid |
| 104 | [RFID/IoT] Membuat halaman perangkat, aksi manual, status, dan histori scan |  | Ada di kode; perlu UAT error dan akses admin/pengelola |
| 105 | [RFID/IoT] Mengamankan endpoint perangkat dengan `RFID_DEVICE_TOKEN` |  | Ada di kode; konfigurasi secret dan perangkat belum dapat diasumsikan |
| 106 | [RFID/IoT] Menguji status perangkat, perintah, reset, timeout, dan kegagalan koneksi |  | Parsial; memerlukan perangkat/controller dan environment yang terkonfigurasi |
| 107 | [RFID/IoT] Memvalidasi integrasi reader/ESP-12F/ESP32 pada perangkat fisik |  | Perlu integrasi dan uji hardware; endpoint tidak membuktikan perangkat bekerja |
| 108 | [Notifikasi] Membuat notifikasi aktivitas untuk akun yang relevan |  | Ada di kode; perlu UAT tiap jenis kejadian dan role |
| 109 | [Notifikasi] Membuat daftar, detail, tandai dibaca, unread count, dan hapus notifikasi |  | Ada di kode; perlu UAT privasi dan aksi hapus |
| 110 | [Laporan] Membuat ringkasan dashboard/report untuk aset dan transaksi |  | Ada di kode; perlu rekonsiliasi angka terhadap data uji |
| 111 | [Laporan] Membuat laporan peminjaman, pengembalian, kerusakan, dan pemeliharaan |  | Ada di kode; perlu validasi filter dan data sumber |
| 112 | [Laporan] Membuat laporan RFID, pengguna, organisasi, dan lokasi sesuai role |  | Ada di kode; beberapa tab dibatasi role; perlu uji akses |
| 113 | [Laporan] Membuat filter rentang tanggal, pencarian, dan kategori laporan |  | Ada di kode; perlu uji kombinasi filter dan batas tanggal |
| 114 | [Laporan] Membuat ekspor CSV/XLS dan memvalidasi isi/encoding |  | Ada di kode; perlu uji hasil file di aplikasi spreadsheet |
| 115 | [Laporan] Menangani sumber data kosong/gagal tanpa menampilkan sukses palsu |  | Ada sebagian; perlu uji kegagalan dan konsistensi seluruh report |
| 116 | [Audit] Mencatat aktivitas request yang relevan |  | Ada di kode; perlu menentukan cakupan dan validasi data audit |
| 117 | [Audit] Membuat halaman log aktivitas admin dengan filter dan detail |  | Ada di kode; admin-only dan perlu UAT |
| 118 | [Audit] Membuat pengaturan retensi dan penghapusan log dengan konfirmasi |  | Ada di kode; perlu validasi kebijakan, dampak, dan bukti audit |
| 119 | [Konten] Membuat CRUD artikel, status draft/publikasi, cover, tag, dan isi artikel |  | Ada di kode; admin-only, perlu UAT preview dan publikasi |
| 120 | [Konten] Membuat CRUD FAQ, urutan, status tampil, dan pengaturan FAQ |  | Ada di kode; admin-only, perlu UAT sinkronisasi landing |
| 121 | [Konten] Membuat moderasi testimoni, pilihan tampil, urutan, dan batas jumlah |  | Ada di kode; admin-only, perlu verifikasi konten publik |
| 122 | [Konten] Membuat inbox pesan kontak untuk admin |  | Ada di kode; admin-only, perlu uji pencarian/detail/hapus |
| 123 | [Konten] Membuat daftar subscriber dan penghapusan entry oleh admin |  | Ada di kode; penyimpanan tersedia, newsletter massal belum ada |
| 124 | [Konten] Mengimplementasikan pengiriman newsletter bila menjadi kebutuhan proyek |  | Belum tersedia sebagai pengiriman massal; perlu keputusan dan integrasi email |
| 125 | [Profil dan media] Memindahkan seluruh kebutuhan foto persisten ke Cloudinary |  | Integrasi tersedia; perlu konfigurasi dan validasi seluruh kategori media |
| 126 | [Integrasi] Mengatur SMTP dan menguji penerimaan email reset pada environment rilis |  | Memerlukan konfigurasi provider; belum dibuktikan oleh source code saja |
| 127 | [Integrasi] Mengatur MongoDB Atlas/remote dan menguji koneksi deployment |  | Memerlukan konfigurasi environment deployment |
| 128 | [Keamanan] Memeriksa secret, cookie, rate limit, validasi input, dan akses langsung endpoint |  | Mekanisme tersedia sebagian; audit konfigurasi dan pengujian menyeluruh perlu dilakukan |
| 129 | [UX dan aksesibilitas] Memeriksa keyboard, fokus, label, kontras, dialog, dan screen reader |  | Perlu pengujian aksesibilitas terstruktur |
| 130 | [Responsif] Menguji halaman publik, dashboard, tabel, form, dan modal pada mobile/tablet |  | Perlu pengujian lintas browser dan perangkat |
| 131 | [Reliabilitas] Menguji loading, empty state, retry, error server, dan pemulihan koneksi |  | Ada sebagian di UI; perlu validasi menyeluruh |
| 132 | [Kualitas] Menyusun dan menjalankan automated test untuk autentikasi dan otorisasi |  | Belum ada script test pada `package.json`; perlu implementasi |
| 133 | [Kualitas] Menyusun dan menjalankan automated test untuk master data dan relasi aset |  | Belum ada suite test terverifikasi; perlu implementasi |
| 134 | [Kualitas] Menyusun dan menjalankan automated test untuk peminjaman, pengembalian, dan pengaduan |  | Belum ada suite test terverifikasi; perlu implementasi |
| 135 | [Kualitas] Menjalankan seluruh testcase UAT dan mengisi actual result, bukti, status, serta defect |  | Dokumen UAT tersedia; eksekusi belum dibuktikan |
| 136 | [Deployment] Menyiapkan environment production dan memasukkan secret melalui secret manager platform |  | Perlu verifikasi environment deployment |
| 137 | [Deployment] Menjalankan type check dan build produksi pada kondisi konfigurasi rilis |  | Perlu dijalankan untuk setiap kandidat rilis |
| 138 | [Deployment] Memvalidasi URL, HTTPS, domain, download installer, dan observabilitas |  | Perlu verifikasi pada deployment target |
| 139 | [Data] Menyusun proses ekspor, pemetaan, migrasi, dan rekonsiliasi data Laravel/MySQL lama bila diperlukan |  | Tidak otomatis tersedia; perlu perencanaan terpisah |
| 140 | [Data] Menyiapkan data awal/seed yang aman untuk demo dan UAT |  | Perlu dipastikan tersedia untuk environment presentasi |
| 141 | [Rilis] Menentukan kriteria penerimaan, blocker, PIC, target, dan sign-off pemilik proses |  | Perlu disepakati tim/pemilik proyek |
| 142 | [Platform terpisah] Meninjau proyek installer Desktop dan Android sebagai deliverable terpisah |  | Folder proyek tersedia; build, distribusi, dan integrasi perlu validasi masing-masing |

## Ringkasan status awal

Status di atas adalah **status inventarisasi berdasarkan kode dan konfigurasi yang diperiksa**, bukan laporan historis siapa yang mengerjakan atau bukti pekerjaan telah diterima. Banyak fitur sudah memiliki halaman/API, tetapi tetap perlu UAT dan verifikasi deployment.

- **Sudah tampak di kode:** alur utama web, sejumlah CRUD, autentikasi, transaksi, notifikasi, laporan, dan pengelolaan konten.
- **Perlu validasi/konfigurasi:** hak akses end-to-end, alur antar-status, SMTP, Cloudinary, MongoDB deployment, kualitas ekspor, dan responsivitas.
- **Perlu integrasi atau keputusan:** pengujian perangkat RFID fisik, pengiriman newsletter massal, migrasi data legacy, automated test suite, serta kesiapan installer/platform terpisah.

Dokumen pelaksanaan terkait: [UAT Administrator](../UAT/admin.md), [UAT Pengelola](../UAT/pengelola.md), [UAT Peminjam](../UAT/peminjam.md), [UAT Landing Page](../UAT/landing-page.md), dan [UAT Autentikasi](../UAT/auth.md).
