# State Diagram FAMS

## Tujuan

Gambarkan perubahan status yang memang ada di aplikasi. Buat tiga state machine terpisah: **status persetujuan peminjaman**, **status aset**, dan **status pengaduan**. Jangan membuat satu diagram status yang mencampur semuanya.

## 1. State peminjaman — `Borrowing.approvalStatus`

### State

- `Menunggu Persetujuan`
- `Disetujui`
- `Tidak Disetujui`
- `Dibatalkan`

### Transisi

- State awal → `Menunggu Persetujuan` saat peminjam mengirim pengajuan yang valid.
- `Menunggu Persetujuan` → `Disetujui` saat Pengelola/Admin memutuskan setuju dan seluruh aset masih tersedia.
- `Menunggu Persetujuan` → `Tidak Disetujui` saat Pengelola/Admin menolak.
- `Menunggu Persetujuan` → `Dibatalkan` saat peminjam membatalkan pengajuan.
- Tiga state terakhir adalah hasil/terminal untuk satu keputusan pengajuan; implementasi tidak menyediakan pembukaan ulang keputusan.

## 2. State aset — `Asset.status`

### State yang tersedia

- `Tersedia`
- `Diproses Peminjam`
- `Dipinjam`
- `Diproses Pengembalian`
- `Maintenance`
- `Tidak Aktif`

### Transisi utama

1. `Tersedia` → `Diproses Peminjam`
   - Pemicu: pengelola menyetujui peminjaman yang masih pending.
   - Guard: seluruh aset yang diminta masih `Tersedia`.
2. `Diproses Peminjam` → `Dipinjam`
   - Pemicu: scan RFID valid atau Pengelola/Admin mencatat serah terima secara manual.
   - Guard: untuk metode manual, aset harus terkait dengan peminjaman berstatus `Disetujui`.
3. `Dipinjam` → `Diproses Peminjam`
   - Pemicu: Pengelola/Admin melakukan koreksi status manual dari dashboard RFID.
   - Ini adalah koreksi operasional; bukan proses pengembalian. Pengembalian normal tetap dimulai melalui ReturnRequest.
4. `Dipinjam` → `Diproses Pengembalian`
   - Pemicu: peminjam mengirim ReturnRequest untuk aset tersebut.
5. `Diproses Pengembalian` → `Tersedia`
   - Pemicu: pengelola menandai tersedia secara manual atau RFID memproses pengembalian.
   - Guard: pemeriksaan/status valid dan kondisi aset `Baik`.
6. Status operasional → `Maintenance`
   - Pemicu: pengaduan diterima untuk penanganan dan jadwal pemeliharaan ditetapkan.
   - Guard: kondisi aset rusak dan aset tidak sedang `Maintenance`/`Tidak Aktif`.
7. `Maintenance` → `Tersedia`
   - Pemicu: perbaikan diselesaikan.
   - Guard: kondisi aset telah dikonfirmasi `Baik`.

### Batas transisi

- Scan/perubahan manual serah terima hanya menerima status awal `Diproses Peminjam`.
- Scan RFID pengembalian hanya menerima status awal `Diproses Pengembalian`; aset rusak tidak boleh langsung menjadi `Tersedia`.
- `Tidak Aktif` adalah status nonaktif. Jangan menambah transisi keluar jika tidak sedang memodelkan fitur yang telah dikonfirmasi.
- Jika operasi serentak mengubah status aset, API dapat menolak transisi dan meminta pengguna memuat ulang.

## 3. State pengaduan — `Complaint.status`

### State

- `Menunggu`
- `Diproses`
- `Selesai`
- `Ditolak`

### Transisi

- State awal → `Menunggu` saat peminjam membuat laporan.
- `Menunggu` → `Diproses` saat pengelola menyetujui penanganan dan menetapkan jadwal pemeliharaan.
- `Menunggu` → `Ditolak` saat pengelola menolak laporan.
- `Diproses` → `Diproses` saat catatan/progres pemeliharaan diperbarui.
- `Diproses` → `Selesai` saat perbaikan selesai dan kondisi aset dikonfirmasi `Baik`.
- `Selesai` dan `Ditolak` adalah state akhir.

## Catatan penting

- Dokumen Borrowing menyimpan status persetujuan (`approvalStatus`); status aset disimpan terpisah di collection `assets`.
- ReturnRequest **tidak** mempunyai satu enum status utama. Progres tiap aset dicatat dengan waktu pemeriksaan dan `availableAt`; jangan menambahkan state seperti “Pengembalian Selesai” sebagai field database.
- History complaint merekam aksi/status sebelumnya, tetapi bukan state machine tersendiri.
