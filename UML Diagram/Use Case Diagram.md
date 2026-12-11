# Use Case Diagram FAMS

## Tujuan

Dokumen ini menjelaskan siapa yang memakai FAMS dan fitur apa yang tersedia untuk setiap peran. Gunakan isinya untuk membuat satu Use Case Diagram dengan batas sistem bernama **FAMS (Faculty Asset Management System)**.

FAMS adalah aplikasi web Next.js dengan API server dan database MongoDB. Fitur publik dapat dipakai tanpa login, sedangkan pengajuan peminjaman, pengelolaan, dan data personal memerlukan sesi pengguna.

## Aktor

1. **Pengunjung**
   - Pengguna yang belum masuk ke akun.
2. **Peminjam**
   - Pengguna terautentikasi dengan role `peminjam`.
   - Pendaftaran publik membuat akun dengan role ini.
3. **Pengelola**
   - Pengguna terautentikasi dengan role `pengelola`.
   - Menangani operasional aset, peminjaman, pengembalian, dan pengaduan.
4. **Administrator**
   - Pengguna terautentikasi dengan role `admin`.
   - Memiliki fungsi operasional pengelola dan fungsi administrasi akun/konten.

## Use case Pengunjung

- Melihat halaman landing dan katalog aset publik.
- Membaca artikel, FAQ, serta testimoni yang ditampilkan secara publik.
- Mendaftar akun peminjam.
- Masuk ke akun.
- Meminta reset password.
- Mengirim pesan melalui formulir kontak.
- Mendaftarkan alamat email sebagai subscriber.

## Use case Peminjam

- Melihat katalog dan ketersediaan aset.
- Melihat profil sendiri dan memperbarui data profil.
- Mengirim pengajuan peminjaman:
  - memilih barang/ruangan dan jumlah;
  - memilih tanggal serta jam;
  - mengisi tujuan dan informasi peminjaman;
  - mengirim dokumen persyaratan.
- Melihat status dan riwayat pengajuan milik sendiri.
- Membatalkan pengajuan selama status persetujuan masih `Menunggu Persetujuan`.
- Mengirim permintaan pengembalian untuk aset yang sedang `Dipinjam`.
- Melihat status/riwayat pengembalian sendiri.
- Membuat pengaduan kerusakan atau pemeliharaan terkait aset.
- Melihat notifikasi milik sendiri.
- Mengubah password melalui alur reset kode email.

## Use case Pengelola

- Melihat dan mengelola data lokasi, barang, ruangan, dan aset.
- Melihat daftar peminjaman dan kalender.
- Menyetujui atau menolak pengajuan yang masih menunggu.
- Memeriksa kondisi setiap aset dalam permintaan pengembalian.
- Memproses QR peminjaman untuk serah terima dan penyelesaian pengembalian.
- Menangani laporan kerusakan, mengatur jadwal/teknisi, memperbarui progres, dan menyelesaikan pemeliharaan.
- Melihat laporan, notifikasi, dan log aktivitas sesuai hak akses.

## Use case Administrator

- Menggunakan use case operasional Pengelola.
- Mengelola data pengguna dan organisasi.
- Mengelola data fakultas dan program studi.
- Mengelola artikel, FAQ, testimoni, subscriber, dan pesan kontak landing page.
- Mengelola data/pengaturan administratif lain yang tersedia pada dashboard.

## Relasi dan aturan diagram

- Gambarkan aktor Pengunjung, Peminjam, Pengelola, dan Administrator di luar batas sistem FAMS.
- Pengelola dan Administrator adalah aktor berbeda; keduanya dapat menjalankan operasi yang mensyaratkan role `admin` atau `pengelola`. Fungsi pengelolaan pengguna/konten tertentu khusus Administrator.
- Pengajuan peminjaman **mencakup** validasi sesi/profil, validasi jadwal dan ketersediaan, serta penyimpanan pengajuan.
- Persetujuan peminjaman **mencakup** pemeriksaan bahwa status pengajuan masih menunggu dan aset masih tersedia.
- Pengembalian **mensyaratkan** peminjaman disetujui dan setidaknya satu aset dalam peminjaman masih berstatus `Dipinjam`.
- Pelepasan aset menjadi tersedia **mensyaratkan** pemeriksaan tercatat dan kondisi `Baik`, lalu diproses melalui QR peminjaman.
- Reset password tidak boleh mengungkap apakah suatu email terdaftar; respons UI tetap generik.
- Jangan menambahkan aktor pembayaran, pemasok, atau approver eksternal karena alur tersebut tidak ada pada aplikasi saat ini.

## Petunjuk visual

Kelompokkan use case menjadi **Publik**, **Peminjam**, **Operasional**, dan **Administrasi**. Hindari menghubungkan setiap aktor ke semua use case; cukup gambar hubungan yang disebutkan di atas agar diagram tetap terbaca.
