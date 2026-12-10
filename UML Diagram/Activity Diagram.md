# Activity Diagram FAMS

## Tujuan dan ruang lingkup

Buat Activity Diagram proses inti FAMS dari peminjaman sampai pengembalian, dengan cabang keputusan persetujuan dan kondisi aset. Gunakan swimlane agar tanggung jawab pengguna, aplikasi, pengelola, dan perangkat RFID terlihat.

## Swimlane

1. **Peminjam**
2. **Aplikasi FAMS (UI/API)**
3. **Pengelola/Admin**
4. **Perangkat RFID** (hanya untuk serah terima/pemindaian yang memakai RFID)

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
   - Ya → aplikasi menyimpan dokumen Borrowing dengan status `Menunggu Persetujuan`.

### B. Keputusan pengelola

6. Pengelola membuka daftar persetujuan dan memeriksa detail pengajuan.
7. **Keputusan pengelola: setujui?**
   - Tidak setuju → aplikasi menyimpan `Tidak Disetujui`; alur pengajuan berakhir.
   - Setuju → aplikasi mengecek kembali bahwa pengajuan masih menunggu dan semua aset masih `Tersedia`.
8. **Aset masih tersedia?**
   - Tidak → aplikasi menolak perubahan karena konflik; pengelola memuat ulang data.
   - Ya → aplikasi menyimpan status `Disetujui` dan mengubah aset menjadi `Diproses Peminjam`.
9. Selama masih `Menunggu Persetujuan`, peminjam dapat membatalkan; status menjadi `Dibatalkan`.

### C. Serah terima aset

10. Serah terima diproses dengan salah satu cara:
    - perangkat ESP membaca UID RFID dan mengirimkannya ke API IoT; atau
    - Pengelola/Admin memilih aset dan metode manual pada dashboard RFID.
11. Aplikasi memeriksa UID/aset, status, dan—untuk metode manual—bahwa aset terhubung dengan peminjaman yang disetujui.
12. Jika valid dan status aset `Diproses Peminjam`, aplikasi mengubah status menjadi `Dipinjam`.
13. Jika UID tidak dikenal, aset tidak cocok, atau status tidak memenuhi syarat, aplikasi menolak perubahan dan tidak mengubah status aset.

### D. Mengajukan dan memeriksa pengembalian

14. Peminjam memilih peminjaman yang telah disetujui dan aset yang saat itu berstatus `Dipinjam`.
15. Peminjam mengirim tanggal kembali, catatan, dan foto opsional.
16. Aplikasi memvalidasi pemilik peminjaman, tanggal, dan aset; menyimpan ReturnRequest serta snapshot aset.
17. Aplikasi mengubah aset yang diajukan menjadi `Diproses Pengembalian`.
18. Pengelola memeriksa tiap aset, lalu menyimpan kondisi dan catatan inspeksi.
19. **Kondisi setelah inspeksi `Baik`?**
   - Ya → aset dapat dilepas menjadi `Tersedia` secara manual oleh pengelola atau melalui scan RFID yang valid.
   - Tidak → aset tidak boleh ditandai tersedia; perlu tindak lanjut perbaikan/pemeliharaan.
20. Jika pelepasan manual/RFID gagal karena status sudah berubah, aplikasi meminta pemuatan ulang dan tidak menganggap proses berhasil.

## Aturan menggambar

- Gunakan node awal dan akhir untuk tiap jalur terminal (ditolak, dibatalkan, selesai).
- Bedakan status persetujuan Borrowing dengan status Asset; keduanya bukan satu variabel yang sama.
- Perubahan stok selama pengajuan pending ditangani melalui validasi saat keputusan pengelola, jadi jangan gambarkan persetujuan selalu berhasil.
- Foto pengembalian bersifat opsional; maksimum 10 foto.
- Jangan gambarkan peminjam dapat menyetujui peminjaman sendiri.
