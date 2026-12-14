# UAT — Masuk, Daftar, dan Profil

Panduan ini untuk mencoba akun FAMS. Gunakan akun dan email uji. Jangan menulis password atau kode reset di Catatan/Bukti.

**Cara mengisi:** coba langkahnya, lalu isi Status dengan **Lulus** atau **Gagal**. Semua baris mulai dari **Belum diuji**.

## Menu sesuai jenis akun

Setelah login, periksa menu yang muncul:

| Jenis akun | Menu utama yang seharusnya bisa dipakai |
|---|---|
| Admin | Dashboard, aset, pengguna, persetujuan peminjaman, kalender, pemeriksaan pengembalian, QR, pengaduan/pemeliharaan, laporan, log aktivitas, notifikasi, Panduan Pengguna, pengaturan landing page, dan profil. Submenu **Peminjaman** (daftar peminjaman), **Pengembalian** (daftar pengembalian), serta **Kirim Testimoni** tidak ditampilkan. |
| Pengelola | Dashboard, artikel, aset, kalender, persetujuan peminjaman, pemeriksaan aset, QR, pengaduan/pemeliharaan, laporan, notifikasi, Panduan Pengguna, dan profil. Menu khusus admin serta **Kirim Testimoni** tidak ditampilkan. |
| Peminjam | Dashboard, artikel, katalog aset, peminjaman, kalender, pengembalian, kirim testimoni, pengaduan/riwayat, notifikasi, dan profil. Menu admin/pengelola tidak ditampilkan. |

## Daftar pengujian

| No. | ID | Yang dicoba | Langkah mudah | Hasil yang diharapkan | Status | Catatan |
|---:|---|---|---|---|---|---|
| 1 | AUT-001 | Masuk dengan akun benar | Buka halaman Masuk. Isi email dan password akun uji, lalu tekan Masuk. | Akun berhasil masuk dan nama serta jenis akun benar. | Belum diuji | |
| 2 | AUT-002 | Menu sesuai akun | Ulangi masuk memakai akun admin, pengelola, dan peminjam. Periksa menu setelah masuk. | Menu yang muncul sesuai tabel “Menu sesuai jenis akun”. | Belum diuji | |
| 3 | AUT-003 | Masuk dengan data salah | Coba email yang tidak terdaftar atau password yang salah. | Akun tidak masuk dan muncul pesan yang mudah dimengerti. | Belum diuji | |
| 4 | AUT-004 | Buka dashboard tanpa masuk | Keluar dari akun. Coba buka alamat dashboard. | FAMS meminta pengunjung masuk sebelum melihat halaman akun. | Belum diuji | |
| 5 | AUT-005 | Daftar akun baru | Buka Daftar, isi data dengan email uji yang belum dipakai, lalu kirim. | Akun baru dibuat sebagai **peminjam**, bukan admin atau pengelola. | Belum diuji | |
| 6 | AUT-006 | Data daftar tidak lengkap | Coba daftar tanpa nama, email, atau password. | FAMS menunjukkan bagian yang perlu dilengkapi dan tidak membuat akun kosong. | Belum diuji | |
| 7 | AUT-007 | Jenis peminjam | Pilih jenis peminjam yang sesuai, misalnya mahasiswa, dosen, staf, atau eksternal. | Kolom yang muncul sesuai jenis peminjam dan data wajib dapat diisi. | Belum diuji | |
| 8 | AUT-008 | Email yang sudah dipakai | Coba daftar memakai email uji yang sudah terdaftar. | FAMS memberi tahu bahwa email tidak bisa dipakai lagi dan tidak membuat akun ganda. | Belum diuji | |
| 9 | AUT-009 | Foto profil | Pilih foto uji saat daftar atau dari Profil Saya, lalu simpan. | Foto tampil di profil. Jika file tidak sesuai, FAMS menjelaskan bahwa foto tidak dapat digunakan. | Belum diuji | |
| 10 | AUT-010 | Minta bantuan password | Pilih **Lupa Password**, masukkan email akun uji, lalu ikuti petunjuk di layar dan email uji. | FAMS memberi pesan yang jelas. Jika email terdaftar dan layanan email aktif, kode reset dikirim. | Belum diuji | |
| 11 | AUT-011 | Kode reset salah atau lama | Masukkan kode yang salah atau sudah kedaluwarsa. | Password tidak berubah dan FAMS meminta kode yang benar atau kode baru. | Belum diuji | |
| 12 | AUT-012 | Ganti password | Masukkan kode yang benar, lalu buat password baru sesuai petunjuk. | Password berubah dan dapat digunakan untuk masuk. | Belum diuji | |
| 13 | AUT-013 | Coba password lama | Setelah password diganti, coba masuk dengan password lama, lalu dengan password baru. | Password lama ditolak dan password baru diterima. | Belum diuji | |
| 14 | AUT-014 | Keluar dari akun | Pilih **Keluar**, batalkan sekali, lalu pilih Keluar dan konfirmasi. | Saat dibatalkan akun tetap masuk. Setelah konfirmasi, akun keluar dan perlu masuk lagi. | Belum diuji | |
| 15 | AUT-015 | Tampilan di ponsel | Buka halaman masuk, daftar, dan lupa password di layar ponsel. | Teks, kolom, dan tombol terlihat serta mudah digunakan. | Belum diuji | |
