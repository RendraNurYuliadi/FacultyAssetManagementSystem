# UAT — Peminjam

Panduan ini untuk mencoba fitur yang dipakai peminjam. Gunakan akun peminjam dan data uji, bukan data pribadi sungguhan.

**Cara mengisi:** coba langkahnya, lalu isi Status dengan **Lulus** atau **Gagal**. Semua baris mulai dari **Belum diuji**.

## Menu yang seharusnya terlihat

Peminjam dapat memakai Dashboard, Artikel, **Aset > Katalog Aset**, **Peminjaman > Data Peminjaman/Kalender Peminjaman**, **Pengembalian > Data Pengembalian/Kirim Testimoni**, **Pengaduan > Laporan Kerusakan/Riwayat Pengajuan**, Notifikasi, Landing Page, dan Profil Saya. Menu khusus admin dan pengelola tidak ditampilkan. Grup **Panduan Pengguna** tidak muncul untuk peminjam.

## Daftar pengujian

| No. | ID | Menu/fitur | Langkah mudah | Hasil yang diharapkan | Status | Catatan |
|---:|---|---|---|---|---|---|
| 1 | PMJ-001 | Menu peminjam | Login sebagai peminjam dan lihat menu di samping. | Menu sesuai bagian “Menu yang seharusnya terlihat”. | Belum diuji | |
| 2 | PMJ-002 | Menu khusus admin/pengelola | Cari menu **Manajemen Pengguna**, **Persetujuan Peminjaman**, **Pemeriksaan Aset**, dan **Data Pemeliharaan**. | Menu tersebut tidak tampil untuk peminjam. | Belum diuji | |
| 3 | PMJ-003 | Dashboard dan artikel | Buka Dashboard dan Artikel. Pilih satu artikel untuk dibaca. | Ringkasan akun dan artikel tampil. Artikel dapat dibaca tanpa mengubah isinya. | Belum diuji | |
| 4 | PMJ-004 | Katalog aset | Buka **Aset > Katalog Aset**, cari aset, lalu buka detailnya. | Peminjam dapat melihat aset dan detail yang sesuai, termasuk status, lokasi, dan foto. | Belum diuji | |
| 5 | PMJ-005 | Foto aset | Buka detail aset dengan beberapa foto dan pilih thumbnail. | Foto utama berubah sesuai foto kecil yang dipilih. Jika tidak ada foto, tampil pemberitahuan yang jelas. | Belum diuji | |
| 6 | PMJ-006 | Ajukan peminjaman | Buka **Peminjaman > Data Peminjaman**, mulai pengajuan, pilih aset, isi tanggal dan keperluan, lalu kirim. | Pengajuan tercatat dan memiliki status yang bisa dilihat. Aset belum dianggap disetujui sebelum ada keputusan. | Belum diuji | |
| 7 | PMJ-007 | Pilihan aset dan tanggal | Coba pilih jumlah lebih besar dari yang tersedia atau tanggal yang tidak sesuai. | Pilihan yang tidak valid ditolak dan ada penjelasan yang mudah dimengerti. | Belum diuji | |
| 8 | PMJ-008 | Lihat status peminjaman | Buka daftar peminjaman dan pilih pengajuan yang baru dibuat. | Peminjam dapat melihat status, detail, dan catatan keputusan untuk pengajuan miliknya. | Belum diuji | |
| 9 | PMJ-009 | Privasi peminjaman | Jika tersedia akun peminjam kedua, coba buka daftar dan detailnya dari akun pertama. | Akun hanya melihat peminjaman miliknya sendiri. Data akun lain tidak terbuka. | Belum diuji | |
| 10 | PMJ-010 | Kalender peminjaman | Buka kalender, pindah bulan, lalu pilih jadwal milik akun uji. | Jadwal tampil pada tanggal yang benar dan detailnya sesuai hak akses peminjam. | Belum diuji | |
| 11 | PMJ-011 | Ajukan pengembalian | Buka **Pengembalian > Data Pengembalian**, pilih pinjaman yang sedang digunakan, isi tanggal/catatan, lalu kirim. | Permintaan pengembalian tercatat dan statusnya terlihat. Aset belum dinyatakan tersedia sebelum pemeriksaan selesai. | Belum diuji | |
| 12 | PMJ-012 | Foto pengembalian | Tambahkan foto bukti pada formulir pengembalian, lalu lihat detail pengembaliannya. | Foto yang dikirim tampil di galeri dan dapat dipilih melalui thumbnail. | Belum diuji | |
| 13 | PMJ-013 | Lapor kerusakan | Buka **Pengaduan > Laporan Kerusakan**, pilih aset yang rusak, isi cerita singkat, lalu kirim. | Laporan tercatat dan status awalnya terlihat. Aset yang tidak memenuhi syarat tidak bisa dipilih. | Belum diuji | |
| 14 | PMJ-014 | Riwayat dan notifikasi | Buka Riwayat Pengajuan dan Notifikasi. Pilih pemberitahuan terkait pengajuan. | Riwayat dan pemberitahuan hanya berisi informasi milik akun yang sedang dipakai. | Belum diuji | |
| 15 | PMJ-015 | Kirim Testimoni | Buka **Pengembalian > Kirim Testimoni**, isi pengalaman, lalu kirim. | Testimoni terkirim untuk ditinjau. Testimoni tidak otomatis tampil di halaman utama sebelum dipilih admin. | Belum diuji | |
| 16 | PMJ-016 | Profil dan keluar | Buka Profil Saya, ubah satu informasi yang diizinkan, simpan, lalu keluar dari akun. | Perubahan profil tersimpan. Setelah keluar, halaman akun meminta login kembali. | Belum diuji | |
