# Activity Diagram FAMS

## Tujuan dan ruang lingkup

Buat Activity Diagram proses inti FAMS dari peminjaman sampai pengembalian, dengan cabang keputusan persetujuan dan kondisi aset. Gunakan swimlane agar tanggung jawab pengguna, aplikasi, dan pengelola terlihat.

## Swimlane

1. **Peminjam**
2. **Aplikasi FAMS (UI/API)**
3. **Pengelola/Admin**

## Alur aktivitas

### A. Masuk dan mengajukan peminjaman

1. Peminjam masuk ke akun.
2. Peminjam membuka katalog dan memilih barang/ruangan.
3. Peminjam mengisi jumlah, tanggal, jam, tujuan, detail kegiatan, dan dokumen yang diminta.
4. Aplikasi memeriksa:
   - sesi dan data profil;
   - kelengkapan serta format formulir;
   - jadwal dan rentang waktu;
   - ketersediaan aset/jumlah;
   - konflik peminjaman pada rentang waktu yang sama.
5. **Keputusan: data dan aset valid?**
   - Tidak → aplikasi menampilkan alasan (misalnya jumlah melebihi stok atau jadwal bertabrakan); peminjam memperbaiki atau membatalkan.
   - Ya → aplikasi mengubah seluruh aset pilihan dari `Tersedia` menjadi `Diproses Peminjam`, lalu menyimpan dokumen Borrowing dengan status `Menunggu Persetujuan`. Jika penyimpanan gagal, status aset dipulihkan.

### B. Keputusan pengelola

6. Pengelola membuka daftar persetujuan dan memeriksa detail pengajuan.
7. **Keputusan pengelola: setujui?**
   - Tidak setuju → aplikasi menyimpan `Tidak Disetujui` dan mengembalikan aset yang masih `Diproses Peminjam` menjadi `Tersedia`; alur pengajuan berakhir.
   - Setuju → aplikasi mengecek kembali bahwa pengajuan masih menunggu dan semua aset masih `Diproses Peminjam`, lalu menyimpan status `Disetujui`.
8. Selama masih `Menunggu Persetujuan`, peminjam dapat membatalkan; status menjadi `Dibatalkan` dan aset yang masih `Diproses Peminjam` dikembalikan menjadi `Tersedia`.

### C. Serah terima aset

9. Pengelola/Admin memindai QR peminjaman melalui halaman Proses QR Peminjaman.
10. Aplikasi memeriksa QR, status persetujuan, keterkaitan aset, dan status setiap aset.
11. Jika valid dan status aset `Diproses Peminjam`, aplikasi mengubah status menjadi `Dipinjam`.
12. Jika QR atau status tidak memenuhi syarat, aplikasi menolak perubahan dan tidak mengubah status aset.

### D. Mengajukan dan memeriksa pengembalian

13. Peminjam memilih peminjaman yang telah disetujui dan aset yang saat itu berstatus `Dipinjam`.
14. Peminjam mengirim tanggal kembali, catatan, dan foto opsional.
15. Aplikasi memvalidasi pemilik peminjaman, tanggal, dan aset; menyimpan ReturnRequest serta snapshot aset.
16. Aplikasi mengubah aset yang diajukan menjadi `Diproses Pengembalian`.
17. Pengelola memeriksa tiap aset, lalu menyimpan kondisi dan catatan inspeksi.
18. **Kondisi setelah inspeksi `Baik`?**
   - Ya → aset dapat dilepas menjadi `Tersedia` dengan pemindaian QR peminjaman yang valid.
   - Tidak → aset tidak boleh ditandai tersedia; perlu tindak lanjut perbaikan/pemeliharaan.
19. Jika pemrosesan QR gagal karena status sudah berubah, aplikasi meminta pemuatan ulang dan tidak menganggap proses berhasil.

## Aturan menggambar

- Gunakan node awal dan akhir untuk tiap jalur terminal (ditolak, dibatalkan, selesai).
- Bedakan status persetujuan Borrowing dengan status Asset; keduanya bukan satu variabel yang sama.
- Aset berubah menjadi `Diproses Peminjam` saat pengajuan valid disimpan; keputusan pengelola tetap memvalidasi status aset dan penolakan/pembatalan mengembalikannya menjadi `Tersedia`.
- Foto pengembalian bersifat opsional; maksimum 10 foto.
- Jangan gambarkan peminjam dapat menyetujui peminjaman sendiri.
