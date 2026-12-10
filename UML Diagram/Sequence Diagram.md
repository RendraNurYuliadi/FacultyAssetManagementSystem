# Sequence Diagram FAMS

## Tujuan

Buat Sequence Diagram untuk interaksi UI, API server, database, email, dan perangkat RFID. Supaya tidak terlalu padat, file ini menetapkan tiga skenario yang dapat digambar sebagai tiga panel sequence atau tiga diagram terpisah dalam satu halaman.

Gunakan lifeline umum berikut:

- Pengguna (Peminjam atau Pengelola/Admin)
- Browser/UI Next.js
- Next.js Route Handler
- MongoDB
- Gmail SMTP (khusus reset password)
- Perangkat RFID (khusus skenario RFID)

## Skenario A — Reset password

### Lifeline tambahan

- `password_reset_codes` collection
- Gmail SMTP

### Urutan pesan

1. Pengguna memasukkan email pada halaman lupa password.
2. UI mengirim permintaan ke `/api/auth/password-request`.
3. Route Handler memeriksa input dan rate limit IP/email.
4. Route Handler mencari email pada collection `users`.
5. Jika email cocok dengan akun:
   - buat kode verifikasi 6 digit;
   - simpan hash kode, jumlah percobaan, dan expiry 10 menit pada `password_reset_codes`;
   - kirim email HTML dan teks biasa melalui Gmail SMTP.
6. Jika email tidak cocok, tidak ada email reset yang dikirim.
7. Dalam kedua kondisi, UI menerima respons generik agar keberadaan akun tidak terungkap.
8. Pengguna mengirim kode; UI memanggil `/api/auth/password-verify`.
9. API memeriksa hash kode, expiry, dan batas percobaan.
10. Jika valid, API memberi izin/grant untuk reset; jika tidak, UI menampilkan pesan gagal yang sesuai.
11. Pengguna mengirim password baru ke `/api/auth/password-reset`.
12. API memvalidasi izin reset, melakukan hash password, memperbarui akun, dan membersihkan data kode/grant.

## Skenario B — Pengajuan, persetujuan, dan serah terima

1. Peminjam membuka halaman peminjaman; UI meminta profil, daftar aset yang dapat dipinjam, dan riwayat melalui API.
2. Peminjam mengirim form peminjaman dan dokumen ke `/api/borrowings`.
3. Route Handler memeriksa sesi dan profil peminjam.
4. Route Handler mengambil data aset dari MongoDB lalu memvalidasi tanggal, jam, jumlah, status, dan benturan jadwal.
5. Jika valid, API membuat dokumen Borrowing dengan snapshot aset dan `approvalStatus = Menunggu Persetujuan`.
6. Pengelola melihat daftar pengajuan melalui endpoint approval.
7. Pengelola mengirim keputusan ke route Borrowing yang sesuai.
8. API memastikan status masih menunggu.
9. Jika disetujui, API memastikan semua aset masih `Tersedia`, mengubah statusnya menjadi `Diproses Peminjam`, lalu menyimpan `approvalStatus = Disetujui`.
10. Jika ditolak, API menyimpan `Tidak Disetujui`; aset tidak diproses menjadi `Diproses Peminjam`.
11. Saat serah terima, pilih salah satu jalur:
    - ESP mengirim UID melalui `/api/iot/rfid/scan` dengan bearer token; atau
    - Pengelola/Admin mengirim pilihan aset dan metode manual melalui dashboard RFID.
12. API memvalidasi UID/status; jalur manual juga memeriksa aset terkait peminjaman yang disetujui.
13. Jika valid, aset berubah `Diproses Peminjam` → `Dipinjam`; sistem mencatat scan/perubahan status.

## Skenario C — Pengajuan dan penyelesaian pengembalian

1. Peminjam memilih peminjaman disetujui dan mengirim tanggal kembali, catatan, serta foto opsional ke `/api/returns`.
2. API memverifikasi pemilik peminjaman dan memastikan aset yang dikirim masih berstatus `Dipinjam`.
3. API menyimpan ReturnRequest dengan snapshot per aset dan mengubah aset menjadi `Diproses Pengembalian`.
4. Pengelola membuka pengembalian dan mengirim hasil pemeriksaan per aset.
5. API menyimpan kondisi/catatan pemeriksaan, waktu, dan petugas; kondisi aset ikut diperbarui.
6. Jika kondisi hasil pemeriksaan `Baik`, Pengelola dapat menandai aset tersedia secara manual melalui endpoint release.
7. Alternatif: perangkat mengirim scan RFID pengembalian. API memeriksa bahwa aset `Diproses Pengembalian`, kondisinya `Baik`, dan ada ReturnRequest yang memenuhi syarat.
8. Jika valid, API mengubah status aset menjadi `Tersedia` serta mengisi `availableAt`, `availableBy`, dan `availabilityMethod`.
9. Jika status/kondisi tidak cocok, API mengembalikan konflik dan tidak menandai aset tersedia.

## Notasi dan batas

- Gambarkan MongoDB sebagai satu database dengan collection terpisah, bukan sebagai beberapa server.
- Gunakan fragmen `alt` untuk cabang email terdaftar/tidak terdaftar, keputusan disetujui/ditolak, serta status valid/tidak valid.
- Kode reset tidak pernah dikirim ke log atau ditampilkan sebagai respons API.
- Gmail SMTP hanya dipakai untuk email reset password.
- API memakai validasi sesi pengguna untuk dashboard; perangkat RFID memakai token perangkat yang berbeda.
