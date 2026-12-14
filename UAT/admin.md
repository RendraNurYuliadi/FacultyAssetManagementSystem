# UAT — Admin

Panduan ini untuk mencoba menu admin dengan bahasa sederhana. Gunakan akun dan data uji, bukan data produksi.

**Cara mengisi:** coba langkahnya, lalu isi Status dengan **Lulus** atau **Gagal**. Tulis masalah yang ditemukan di Catatan. Semua baris mulai dari **Belum diuji**.

## Menu yang seharusnya terlihat

Admin dapat melihat menu pengelolaan aset, pengguna, persetujuan peminjaman, pemeriksaan pengembalian, QR, laporan, aktivitas, serta pengaturan landing page. Submenu **Peminjaman** (daftar peminjaman), **Pengembalian** (daftar pengembalian), dan **Kirim Testimoni** tidak tersedia untuk admin. Menu **Persetujuan Peminjaman**, **Pemeriksaan Aset**, dan **Kelola Testimoni** tetap tersedia.

## Daftar pengujian

| No. | ID | Menu/fitur | Langkah mudah | Hasil yang diharapkan | Status | Catatan |
|---:|---|---|---|---|---|---|
| 1 | ADM-001 | Login dan menu | Login memakai akun admin, lalu lihat menu di samping. | Berhasil masuk. Menu admin tampil sesuai bagian “Menu yang seharusnya terlihat”. | Belum diuji | |
| 2 | ADM-002 | Menu yang dibatasi | Cari submenu **Peminjaman** (daftar peminjaman), **Pengembalian** (daftar pengembalian), dan **Kirim Testimoni**. Coba buka alamatnya langsung jika mengetahui alamatnya. | Menu tersebut tidak tampil dan halaman tidak memberi akses ke fitur tersebut. | Belum diuji | |
| 3 | ADM-003 | Dashboard | Buka Dashboard dan cocokkan beberapa angka dengan data uji yang sudah disiapkan. | Ringkasan tampil dan angkanya sesuai data uji. | Belum diuji | |
| 4 | ADM-004 | Cari aset | Buka **Aset**, cari aset memakai nama atau kode, lalu buka detailnya. | Aset yang dicari muncul dan informasi detailnya sesuai. | Belum diuji | |
| 5 | ADM-005 | Lokasi | Buka **Aset > Lokasi**, tambah satu lokasi uji, lalu buka kembali. | Lokasi tersimpan dan informasinya tetap ada setelah halaman dimuat ulang. | Belum diuji | |
| 6 | ADM-006 | Barang dan ruangan | Tambah satu barang dan satu ruangan uji. Isi kolom wajib, simpan, lalu lihat detailnya. | Data barang dan ruangan muncul dengan informasi yang benar. | Belum diuji | |
| 7 | ADM-007 | Data aset | Buka **Aset > Data Aset**, tambah aset dari barang atau ruangan yang sudah dibuat. | Aset tersimpan dan sumber serta lokasinya sesuai pilihan. | Belum diuji | |
| 8 | ADM-008 | Periksa perubahan aset | Ubah satu informasi aset uji, simpan, lalu buka kembali detailnya. | Perubahan terlihat dan informasi lain tidak ikut berubah. | Belum diuji | |
| 9 | ADM-009 | Data pengguna | Buka **Manajemen Pengguna**, cari satu pengguna, lalu buka detailnya. | Nama, jenis akun, dan informasi pengguna tampil sesuai akun yang dipilih. | Belum diuji | |
| 10 | ADM-010 | Akun dan data organisasi | Tambah atau ubah akun uji, organisasi, fakultas, atau program studi. | Data tersimpan dan pilihan organisasi/fakultas/program studi saling sesuai. | Belum diuji | |
| 11 | ADM-011 | Persetujuan peminjaman | Buka **Peminjaman > Persetujuan Peminjaman**, pilih permintaan uji, lalu setujui. | Status permintaan berubah menjadi disetujui dan hasilnya dapat dilihat pada detail. | Belum diuji | |
| 12 | ADM-012 | Tolak peminjaman | Pilih permintaan uji lainnya, tolak, dan isi alasan singkat. | Status berubah menjadi ditolak dan alasan terlihat pada detail permintaan. | Belum diuji | |
| 13 | ADM-013 | Kalender peminjaman | Buka **Peminjaman > Kalender Peminjaman**, pindah bulan, lalu pilih tanggal yang ada jadwalnya. | Jadwal tampil pada tanggal yang benar dan detailnya dapat dibuka. | Belum diuji | |
| 14 | ADM-014 | Pemeriksaan pengembalian | Buka **Pengembalian > Pemeriksaan Aset**, pilih pengembalian uji, lalu catat kondisi aset. | Hasil pemeriksaan tersimpan pada aset yang benar. | Belum diuji | |
| 15 | ADM-015 | QR | Buka **Proses QR Peminjaman** dan pindai QR uji yang sesuai. Coba juga QR yang tidak dikenal. | QR yang benar menjalankan langkah yang sesuai. QR yang salah ditolak dan tidak mengubah status aset. | Belum diuji | |
| 16 | ADM-016 | Pengaduan dan pemeliharaan | Buka **Pengaduan Pemeliharaan**, tinjau laporan uji, lalu jadwalkan atau selesaikan pemeliharaan. | Status, jadwal, catatan, dan kondisi aset mengikuti tindakan yang dilakukan. | Belum diuji | |
| 17 | ADM-017 | Laporan | Buka **Laporan**, pilih beberapa jenis laporan, lalu ubah rentang tanggal. | Informasi laporan berubah sesuai pilihan tanggal dan data yang tersedia. | Belum diuji | |
| 18 | ADM-018 | Unduh laporan | Unduh satu laporan setelah memilih tanggal. Buka file hasil unduhan. | File dapat dibuka dan isinya sesuai laporan yang sedang dilihat. | Belum diuji | |
| 19 | ADM-019 | Log Aktivitas | Buka **Log Aktivitas**, cari aktivitas uji, lalu buka detailnya. | Aktivitas menampilkan pelaku, waktu, dan tindakan yang benar. | Belum diuji | |
| 20 | ADM-020 | Artikel dan FAQ | Buka **Panduan Pengguna**, tambah atau ubah artikel/FAQ uji. Periksa tampilan landing page. | Artikel atau FAQ yang ditampilkan sesuai pengaturan. Konten yang belum dipublikasikan tidak tampil untuk umum. | Belum diuji | |
| 21 | ADM-021 | Kelola Testimoni | Buka **Panduan Pengguna > Kelola Testimoni**, pilih testimoni uji untuk ditampilkan atau disembunyikan. | Testimoni yang dipilih tampil di landing page; yang disembunyikan tidak tampil. | Belum diuji | |
| 22 | ADM-022 | Pesan kontak dan subscriber | Buka menu **Pesan Kontak** dan **Email Subscriber**, lalu cari data uji. | Data uji dapat ditemukan dan detailnya sesuai. | Belum diuji | |
| 23 | ADM-023 | Profil admin | Buka **Profil Saya**, ubah satu informasi yang diizinkan, simpan, lalu buka lagi. | Informasi baru tersimpan. Peran akun tetap admin. | Belum diuji | |
| 24 | ADM-024 | Hapus data uji | Hapus satu data uji yang aman. Coba tombol Batal sebelum mengonfirmasi. | Batal tidak menghapus data. Konfirmasi hanya menghapus data yang dipilih. Jangan gunakan fitur hapus semua pada data penting. | Belum diuji | |
| 25 | ADM-025 | Keluar | Pilih **Keluar**. Coba Batal, lalu ulangi dan konfirmasi keluar. | Batal tetap membuat akun masuk. Setelah konfirmasi, admin diminta login kembali. | Belum diuji | |
