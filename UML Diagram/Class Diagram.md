# Class Diagram FAMS

## Tujuan dan cara membaca

Gunakan dokumen ini untuk membuat Class Diagram **domain/data** FAMS. Aplikasi memakai MongoDB, bukan relasi SQL/ORM. Sebagian hubungan menggunakan ID (`ObjectId` atau string), sementara data aset yang diajukan disalin sebagai snapshot ke dalam dokumen peminjaman/pengembalian.

Tampilkan atribut inti, tipe/status penting, multiplicity, dan penanda bahwa sebuah bagian data **tertanam**. Tidak perlu menggambar seluruh field formulir atau field audit.

## Kelas inti

### User

- `id: ObjectId`
- `name: string`
- `email: string`
- `role: admin | pengelola | peminjam`
- `phone?: string`
- `identityNumber?: string`
- `faculty?: string`
- `studyProgram?: string`
- `organizationName?: string`
- `avatar?: string`

### Location

- `id: ObjectId`
- `code: string`
- `name: string`
- `type: string`
- `address: string`
- `responsible: string`

### Item (Barang)

- `id: ObjectId`
- `code: string`
- `name: string`
- `category: string`
- `brand?: string`
- `model?: string`
- `unit: string`
- `locationId: string`
- `rfidCode: string`
- `status: Aktif | Tidak Aktif`

### Room (Ruangan)

- `id: ObjectId`
- `code: string`
- `name: string`
- `type: string`
- `locationId: string`
- `floor?: string`
- `roomNumber?: string`
- `rfidCode: string`
- `capacity?: number`

### Asset

- `id: ObjectId`
- `code: string`
- `category: Barang | Ruangan`
- `itemId?: string`
- `roomId?: string`
- `quantity: number`
- `condition: Baik | Rusak Ringan | Rusak Berat`
- `status: AssetStatus`
- `acquisitionDate: string`
- `price: number`
- `fundingSource: string`

`AssetStatus` yang digunakan:

- `Tersedia`
- `Diproses Peminjam`
- `Dipinjam`
- `Diproses Pengembalian`
- `Maintenance`
- `Tidak Aktif`

### Borrowing

- `id: ObjectId`
- `userId: ObjectId`
- `code: string`
- `assets: BorrowingAssetSnapshot[]`
- `purpose: string`
- `borrowDate: string`
- `startTime: string`
- `endDate: string`
- `endTime: string`
- `returnDate: string`
- `approvalStatus: Menunggu Persetujuan | Disetujui | Tidak Disetujui | Dibatalkan`
- `reviewedBy?: ObjectId`
- `reviewedAt?: Date`
- data kontak/peminjam dan dokumen

### BorrowingAssetSnapshot (embedded)

- `id: string`
- `code: string`
- `name: string`
- `type: Barang | Ruangan`
- `quantity: number`
- `condition: string`
- `location: string`
- `summary: string`
- `source?: BorrowingAssetSourceSnapshot`

Snapshot menyimpan gambaran aset saat pengajuan dibuat; bukan salinan object reference langsung ke seluruh kelas Asset.

### ReturnRequest

- `id: ObjectId`
- `code: string`
- `borrowingId: ObjectId`
- `borrowingCode: string`
- `userId: ObjectId`
- `assets: ReturnAssetSnapshot[]`
- `returnDate: string`
- `notes: string`
- `photos: string[]`
- `submittedAt: Date`

### ReturnAssetSnapshot (embedded)

- data snapshot aset dari peminjaman
- `inspectionCondition?: AssetCondition`
- `inspectionNotes?: string`
- `inspectedAt?: Date`
- `inspectedBy?: ObjectId`
- `availableAt?: Date`
- `availableBy?: ObjectId`
- `availabilityMethod?: rfid | manual`

### Complaint

- `id: ObjectId`
- `code: string`
- `userId: ObjectId`
- `assetId: string`
- `priority: Rendah | Sedang | Tinggi | Darurat`
- `status: Menunggu | Diproses | Selesai | Ditolak`
- `title: string`
- `description: string`
- `handler: string`
- `followUp: string`
- `history: ComplaintHistoryEvent[]`
- `maintenanceSchedule?: MaintenanceSchedule`

`ComplaintHistoryEvent` dan `MaintenanceSchedule` disimpan sebagai data tertanam dalam complaint.

## Kelas pendukung yang relevan

- `UserNotification`: dimiliki pengguna melalui `userId`; memiliki status `unread | read`.
- `RfidScan`: catatan pemindaian, berisi `assetId`, UID, status sebelum/sesudah, waktu, dan jenis aktor.
- `RfidDeviceStatus`: status online/perangkat dan daftar event terbaru.
- `RfidDeviceCommand`: command restart dengan waktu permintaan dan kedaluwarsa.
- `LandingArticle`, `LandingFAQ`, `LandingTestimonial`: data konten landing.
- `ContactSubmission`, `EmailSubscription`: pesan kontak dan pendaftaran email.
- `AuthSession`, `PasswordResetCode`: data teknis autentikasi dan reset password.

## Relasi dan multiplicity

- `User 1 — 0..* Borrowing` melalui `Borrowing.userId`.
- `User 1 — 0..* ReturnRequest` melalui `ReturnRequest.userId`.
- `Borrowing 1 — 0..* ReturnRequest` melalui `ReturnRequest.borrowingId`.
- `Borrowing 1 *— 1..* BorrowingAssetSnapshot` (komposisi/tertanam).
- `ReturnRequest 1 *— 1..* ReturnAssetSnapshot` (komposisi/tertanam).
- `Location 1 — 0..* Item` melalui `Item.locationId`.
- `Location 1 — 0..* Room` melalui `Room.locationId`.
- `Asset` mereferensikan Barang (`itemId`) atau Ruangan (`roomId`), sesuai `category`. Tampilkan kedua relasi sebagai pilihan, bukan kewajiban simultan.
- `User 1 — 0..* Complaint`; setiap `Complaint` mengacu pada satu `Asset`.
- `Complaint 1 *— 0..* ComplaintHistoryEvent` dan `Complaint 1 *— 0..1 MaintenanceSchedule`.
- `Asset 1 — 0..* RfidScan`.
- `User 1 — 0..* UserNotification`.

## Batas model yang penting

- Gunakan label **referensi ID MongoDB**, bukan foreign key SQL.
- `ReturnRequest` tidak mempunyai field status utama. Tahap proses per aset dilihat dari field inspeksi dan `availableAt`.
- `BorrowingAssetSnapshot` serta `ReturnAssetSnapshot` adalah snapshot tertanam, bukan kelas yang berdiri sebagai collection utama.
- `User.organizationName` adalah nilai profil teks; jangan membuat relasi wajib User–Organization tanpa bukti ID referensi.
- Bila diagram terlalu padat, tampilkan kelas inti dan pindahkan kelas pendukung ke catatan, bukan menghapus hubungan peminjaman/pengembalian.
