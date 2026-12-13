# UAT — Halaman Utama (Landing Page)

Panduan ini untuk mencoba halaman utama FAMS sebagai pengunjung. Gunakan data uji dan jangan mengirim data pribadi sungguhan.

**Cara mengisi:** coba langkahnya, lalu isi Status dengan **Lulus** atau **Gagal**. Semua baris mulai dari **Belum diuji**.

## Daftar pengujian

| No. | ID | Bagian | Langkah mudah | Hasil yang diharapkan | Status | Catatan |
|---:|---|---|---|---|---|---|
| 1 | LND-001 | Buka halaman | Buka alamat utama FAMS tanpa login, lalu muat ulang halaman. | Halaman utama dapat dibuka tanpa akun dan tidak menampilkan pesan error. | Belum diuji | |
| 2 | LND-002 | Menu halaman | Klik beberapa menu di bagian atas halaman. | Halaman berpindah ke bagian yang dipilih dan judul bagian tetap terlihat. | Belum diuji | |
| 3 | LND-003 | Tombol masuk dan daftar | Klik tombol Masuk dan Daftar, lalu kembali ke halaman utama. | Tombol membuka halaman yang sesuai dan pengunjung dapat kembali ke landing page. | Belum diuji | |
| 4 | LND-004 | Katalog aset | Gulir ke **Katalog Aset** dan cocokkan beberapa nama aset dengan data uji katalog. | Daftar diambil dari data katalog FAMS, bukan daftar contoh statis. | Belum diuji | |
| 5 | LND-005 | Cari dan filter aset | Cari aset dengan nama atau kode. Coba pilih kategori/status, lalu hapus pencarian. | Hasil berubah sesuai pilihan dan daftar kembali normal setelah pencarian dihapus. | Belum diuji | |
| 6 | LND-006 | Detail aset | Klik kartu aset, lalu periksa nama, status, lokasi, kondisi, dan foto. | Detail sesuai aset yang dipilih. Jika foto tidak tersedia, ada tampilan pengganti yang jelas. | Belum diuji | |
| 7 | LND-007 | Banyak foto | Buka aset yang memiliki lebih dari satu foto dan pilih thumbnail satu per satu. | Foto utama berubah sesuai thumbnail yang dipilih. | Belum diuji | |
| 8 | LND-008 | Status aset | Buka aset yang tersedia, dipinjam, sedang diproses, dan maintenance jika ada. | Informasi tambahan sesuai status aset. Untuk peminjaman publik, status/perjalanan ditampilkan tanpa nama, foto, atau nomor identitas pribadi. | Belum diuji | |
| 9 | LND-009 | Kalender | Buka kalender peminjaman. Pindah bulan dan pilih tanggal yang memiliki jadwal. | Tanggal dan ringkasan jadwal tampil sesuai data uji. Informasi pribadi peminjam tidak ditampilkan kepada pengunjung. | Belum diuji | |
| 10 | LND-010 | Artikel dan FAQ | Buka beberapa artikel dan pertanyaan yang tampil di halaman utama. | Isi artikel dan jawaban FAQ sesuai konten yang sudah dipilih untuk ditampilkan. | Belum diuji | |
| 11 | LND-011 | Testimoni | Lihat bagian testimoni dan gunakan tombol pindah jika tersedia. | Testimoni yang ditampilkan dapat dibaca dan tombol berpindah ke testimoni lain. | Belum diuji | |
| 12 | LND-012 | Form kontak | Isi nama, email uji, subjek, dan pesan. Kirim, lalu coba kirim lagi dengan kolom wajib kosong. | Data valid terkirim dan ada pesan berhasil. Data kosong ditolak dengan petunjuk yang jelas. | Belum diuji | |
| 13 | LND-013 | Berlangganan email | Masukkan email uji dan setujui persetujuan yang diminta. | Email tercatat dan ada pesan hasil. Jangan menganggap email promosi sudah dikirim hanya karena pendaftaran berhasil. | Belum diuji | |
| 14 | LND-014 | Tampilan ponsel | Buka halaman utama dari ponsel atau perkecil ukuran layar. Coba menu, katalog, kalender, dan form. | Bagian halaman tidak bertumpuk atau terpotong dan tombol masih mudah digunakan. | Belum diuji | |
| 15 | LND-015 | Data gagal dimuat | Jika tersedia, coba saat salah satu bagian sedang mengalami gangguan, lalu muat ulang setelah normal. | Pesan gagal/ulangi tampil dengan jelas. Data contoh tidak ditampilkan seolah-olah data katalog terkini. | Belum diuji | |
