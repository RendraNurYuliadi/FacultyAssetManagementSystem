# UAT — Pengelola

Panduan ini untuk mencoba pekerjaan operasional pengelola. Gunakan akun pengelola dan data uji, bukan data produksi.

**Cara mengisi:** coba langkahnya, lalu isi Status dengan **Lulus** atau **Gagal**. Semua baris mulai dari **Belum diuji**.

## Menu yang seharusnya terlihat

Pengelola dapat memakai Dashboard, Artikel, Laporan, Aset, kalender dan persetujuan peminjaman, pemeriksaan aset, Proses QR Peminjaman, pengaduan/pemeliharaan, Notifikasi, **Panduan Pengguna > Panduan Penggunaan**, Landing Page, dan Profil Saya.

Submenu **Peminjaman** (daftar peminjaman), **Pengembalian** (daftar pengembalian), **Kirim Testimoni**, **Manajemen Pengguna**, **Log Aktivitas**, **Pesan Kontak**, serta pengelolaan konten landing page tidak tersedia untuk pengelola.

## Daftar pengujian

| No. | ID | Menu/fitur | Langkah mudah | Hasil yang diharapkan | Status | Catatan |
|---:|---|---|---|---|---|---|
| 1 | PGL-001 | Menu pengelola | Login sebagai pengelola dan lihat menu di samping. | Menu sesuai bagian “Menu yang seharusnya terlihat”. | Belum diuji | |
| 2 | PGL-002 | Menu khusus | Cari submenu **Peminjaman** (daftar peminjaman), **Pengembalian** (daftar pengembalian), **Kirim Testimoni**, dan menu admin. | Menu tersebut tidak tampil untuk pengelola. | Belum diuji | |
| 3 | PGL-003 | Panduan Pengguna | Buka **Panduan Pengguna > Panduan Penggunaan**. | Panduan dapat dibaca. Menu pengaturan khusus admin tidak ditampilkan di dalam grup ini. | Belum diuji | |
| 4 | PGL-004 | Dashboard | Buka Dashboard dan pilih salah satu ringkasan yang tersedia. | Angka ringkasan tampil dan tombol menuju halaman yang sesuai. | Belum diuji | |
| 5 | PGL-005 | Cari data aset | Buka menu **Aset**, cari barang, ruangan, lokasi, atau aset. | Hasil pencarian sesuai nama/kode yang dimasukkan. | Belum diuji | |
| 6 | PGL-006 | Tambah/ubah data aset | Tambah data uji di Barang, Ruangan, Lokasi, atau Data Aset. Simpan, lalu buka kembali. | Data tersimpan, informasi penting terlihat, dan hubungan lokasi/sumber sesuai pilihan. | Belum diuji | |
| 7 | PGL-007 | Data tidak valid | Coba simpan data tanpa kolom wajib atau memakai kode yang sudah ada. | FAMS menjelaskan bagian yang salah dan tidak membuat data ganda. | Belum diuji | |
| 8 | PGL-008 | Katalog aset | Buka **Aset > Katalog Aset**, cari aset dan buka detailnya. | Detail, status, lokasi, dan foto sesuai data aset. | Belum diuji | |
| 9 | PGL-009 | Persetujuan peminjaman | Buka **Peminjaman > Persetujuan Peminjaman**, pilih pengajuan uji, lalu setujui atau tolak dengan alasan. | Keputusan dan alasan tersimpan, lalu status terlihat pada pengajuan. | Belum diuji | |
| 10 | PGL-010 | Kalender peminjaman | Buka **Peminjaman > Kalender Peminjaman**, pindah bulan, lalu pilih tanggal dengan jadwal. | Jadwal tampil pada tanggal yang benar dan detail dapat dibuka. | Belum diuji | |
| 11 | PGL-011 | Pemeriksaan pengembalian | Buka **Pengembalian > Pemeriksaan Aset**, pilih aset yang dikembalikan, lalu catat kondisinya. | Hasil pemeriksaan tersimpan pada aset yang benar. Aset belum menjadi tersedia sebelum pemeriksaan dan proses selesai. | Belum diuji | |
| 12 | PGL-012 | Proses QR | Buka **Proses QR Peminjaman**. Coba QR uji yang benar dan QR yang tidak dikenal. | QR yang benar memproses langkah yang sesuai. QR yang tidak dikenal ditolak tanpa mengubah status aset. | Belum diuji | |
| 13 | PGL-013 | Laporan kerusakan | Buka **Pengaduan Pemeliharaan**, tinjau laporan, lalu setujui atau tolak laporan uji. | Status dan alasan keputusan tersimpan dan dapat dilihat pada riwayat laporan. | Belum diuji | |
| 14 | PGL-014 | Data pemeliharaan | Buka **Data Pemeliharaan**, isi hasil perbaikan uji, lalu tandai selesai jika pekerjaan sudah selesai. | Hasil pekerjaan tersimpan dan status aset berubah sesuai proses perbaikan. | Belum diuji | |
| 15 | PGL-015 | Laporan | Buka **Laporan**, pilih laporan yang tersedia, lalu ubah tanggal. | Isi laporan mengikuti jenis laporan dan tanggal yang dipilih. | Belum diuji | |
| 16 | PGL-016 | Notifikasi dan profil | Buka Notifikasi dan Profil Saya. Tandai notifikasi uji sudah dibaca dan ubah satu informasi profil. | Notifikasi dan profil yang tampil milik akun pengelola. Perubahan profil tersimpan. | Belum diuji | |
| 17 | PGL-017 | Coba menu admin | Coba buka alamat menu **Manajemen Pengguna**, **Log Aktivitas**, atau **Kelola Testimoni** secara langsung. | Pengelola tidak dapat memakai halaman khusus admin. | Belum diuji | |
| 18 | PGL-018 | Keluar | Pilih **Keluar**, batalkan sekali, lalu ulangi dan konfirmasi. | Batal membuat akun tetap masuk. Setelah konfirmasi, pengelola keluar dan perlu login lagi. | Belum diuji | |
