# Latar Belakang, Tujuan, dan Lingkup Proyek

## 1. Latar belakang

Aset fakultas merupakan sumber daya yang digunakan untuk mendukung kegiatan akademik dan operasional. Agar aset dapat digunakan dan dirawat dengan baik, institusi memerlukan informasi yang mudah ditelusuri tentang aset, asal/master datanya, lokasi, kondisi, ketersediaan, serta aktivitas peminjaman dan pemeliharaannya.

Dalam proses yang tidak didukung sistem terpadu, informasi inventaris dan riwayat transaksi dapat tersebar, status aset bisa sulit diperbarui secara konsisten, dan permohonan peminjaman atau pengembalian dapat membutuhkan tindak lanjut manual. Kondisi tersebut dapat menyulitkan peminjam mengetahui perkembangan permohonannya dan pengelola memprioritaskan pekerjaan yang tertunda.

FAMS (Faculty Asset Management System) dibangun sebagai aplikasi untuk menyatukan pencatatan aset dan sebagian alur layanan terkait dalam satu sistem. Data master aset menjadi dasar bagi katalog dan transaksi. Setiap proses memiliki status, akses berbasis role, dan tampilan pengelolaan agar informasi dapat diikuti oleh pihak yang berwenang.

FAMS juga menyediakan halaman publik untuk mengenalkan sistem serta menayangkan informasi seperti katalog, jadwal peminjaman, artikel, FAQ, dan testimoni. Halaman publik memberi jalur interaksi melalui formulir kontak dan pendaftaran email. Konten yang memerlukan moderasi dikelola melalui area admin.

Dokumen ini menggambarkan **tujuan dan cakupan berdasarkan kondisi aplikasi web pada repository**. Dokumen ini tidak mengklaim bahwa data inventaris nyata sudah dimasukkan, bahwa setiap deployment telah dikonfigurasi, atau bahwa perangkat fisik RFID sudah terhubung.

## 2. Identifikasi masalah

Masalah yang menjadi sasaran penyelesaian oleh FAMS meliputi:

1. **Data aset perlu dipusatkan.** Identitas, kategori, sumber barang/ruangan, lokasi, kondisi, status, nilai perolehan, dan keterangan perlu dikelola secara terstruktur.
2. **Ketersediaan aset perlu terlihat.** Pengguna perlu mengetahui apakah aset tersedia, sedang dipinjam, menunggu pemeriksaan, dalam pemeliharaan, atau tidak aktif.
3. **Pengajuan perlu memiliki alur dan keputusan.** Peminjaman perlu diperiksa terhadap informasi peminjam, aset, jumlah, tujuan, tanggal, dan ketersediaan sebelum disetujui atau ditolak.
4. **Pengembalian memerlukan pemeriksaan.** Pengajuan return bukan berarti aset otomatis siap dipinjam kembali; kondisi tiap aset perlu diperiksa sebelum status ketersediaan dilepas.
5. **Kerusakan memerlukan tindak lanjut.** Laporan kerusakan perlu memiliki prioritas, status, penanggung jawab/teknisi, jadwal, dan riwayat penanganan.
6. **Hak akses perlu dibatasi.** Peminjam, pengelola, dan administrator memiliki kebutuhan dan kewenangan yang berbeda.
7. **Aktivitas perlu dapat ditelusuri.** Pengguna memerlukan pemberitahuan; administrator memerlukan log aktivitas dan laporan untuk pemantauan.
8. **Informasi publik dan komunikasi perlu dikelola.** Artikel, FAQ, testimoni, pesan kontak, dan subscriber perlu memiliki alur penyajian atau pengelolaan.

## 3. Tujuan proyek

### 3.1 Tujuan umum

Mengembangkan aplikasi web yang membantu pencatatan aset fakultas dan pengelolaan alur peminjaman, pengembalian, pengaduan, serta pemeliharaan melalui antarmuka yang terpusat dan akses yang dibatasi berdasarkan peran.

### 3.2 Tujuan khusus

- Menyediakan master lokasi, ruangan, barang, organisasi, fakultas, program studi, pengguna, dan aset.
- Menghubungkan aset pada sumber master yang sesuai, sehingga informasi sumber dan lokasi dapat ditampilkan bersama.
- Menyediakan katalog untuk menelusuri aset dan informasi statusnya.
- Memungkinkan peminjam mengirim, melihat, dan mengikuti pengajuan peminjaman miliknya.
- Memungkinkan admin/pengelola memeriksa ketersediaan, meninjau, dan memutuskan pengajuan.
- Mencatat pengajuan pengembalian dan memisahkan tahap pengajuan, pemeriksaan, serta pelepasan aset.
- Memfasilitasi pelaporan kerusakan, triase prioritas, penjadwalan pemeliharaan, dan pencatatan hasil.
- Mengatur akses halaman dan endpoint yang relevan berdasarkan sesi serta peran.
- Menyediakan notifikasi per akun, histori aktivitas yang sesuai kewenangan, dan laporan operasional.
- Menyajikan landing page dengan konten publik dan formulir interaksi.
- Menyediakan titik integrasi RFID/IoT tanpa mengklaim keberhasilan perangkat fisik sebelum konfigurasi dan pengujiannya dilakukan.

### 3.3 Hasil yang diharapkan

- Data master dan transaksi dapat ditemukan berdasarkan identifier/pencarian yang tersedia pada tampilan.
- Perubahan status transaksi dan aset dapat ditelusuri melalui detail, notifikasi, atau riwayat yang tersedia.
- Peminjam hanya melihat data dan fungsi yang sesuai dengan akun serta transaksinya.
- Admin/pengelola dapat menjalankan tugas sesuai matriks kewenangan aplikasi.
- Pengunjung publik memperoleh informasi tanpa mengakses halaman internal.
- Ketika layanan pendukung seperti database, SMTP, Cloudinary, atau perangkat tidak tersedia, aplikasi tidak seharusnya menyajikan kegagalan tersebut sebagai keberhasilan palsu.

## 4. Lingkup sistem

### 4.1 Lingkup fungsional yang termasuk

#### A. Antarmuka publik

- Landing page dan bagian informasi mengenai FAMS.
- Ringkasan/metrik serta katalog aset; data dapat berupa pratinjau bila pengunjung tidak memiliki sesi atau data live tidak tersedia.
- Daftar fakultas, kalender peminjaman, artikel, testimoni, dan FAQ sesuai data yang dipublikasikan.
- Formulir kontak yang menyimpan pesan untuk ditinjau admin.
- Form subscription yang menyimpan email dan persetujuan sebagai subscriber.
- Tautan unduhan desktop yang memakai URL konfigurasi/default aplikasi.
- Halaman tambahan `/inclusive-design` dan `/responsive-design`.

#### B. Autentikasi dan profil

- Login dan logout menggunakan sesi.
- Pendaftaran publik untuk role peminjam dengan kategori peminjam dan data profil kondisional.
- Reset password melalui kode email, apabila SMTP dikonfigurasi.
- Profil pengguna, foto profil, dan penggantian password.
- Pemeriksaan akses halaman dashboard berdasarkan role.

#### C. Pengelolaan pengguna dan data akademik

- Daftar dan pengelolaan pengguna oleh admin, termasuk penetapan peran.
- Data organisasi, fakultas, dan program studi.
- Keterkaitan data akademik dengan profil pengguna sesuai tipe peminjam.

#### D. Master dan inventaris

- Pengelolaan lokasi, barang, ruangan, dan data aset.
- Relasi barang/ruangan ke lokasi dan relasi aset ke master sumber.
- Informasi kode, kategori/jenis, jumlah, kondisi, status, foto, spesifikasi atau fasilitas, penanggung jawab, tanggal/nilai perolehan, sumber dana, dan keterangan yang tersedia pada tiap form.
- Validasi kode unik dan UID RFID pada master yang relevan.
- Katalog aset dan pencarian/filter yang disediakan antarmuka.

#### E. Transaksi peminjaman

- Pengajuan oleh peminjam melalui langkah form yang mencakup identitas, kegiatan/tujuan, pilihan aset, dan periode.
- Pemeriksaan ketersediaan untuk rentang waktu yang diminta.
- Tinjauan dan keputusan persetujuan/penolakan admin atau pengelola.
- Daftar, detail, kalender, status, dan histori yang tersedia untuk masing-masing role.

#### F. Transaksi pengembalian

- Pengajuan pengembalian atas peminjaman yang telah disetujui, termasuk tanggal/catatan/foto yang diizinkan.
- Pemeriksaan kondisi per aset oleh admin/pengelola.
- Pelepasan status aset melalui alur yang tersedia. Aset tidak otomatis tersedia hanya karena formulir return diajukan atau inspeksi disimpan.
- Riwayat progress yang dapat dilihat peminjam.

#### G. Pengaduan dan pemeliharaan

- Pelaporan kerusakan atas aset yang memenuhi syarat.
- Prioritas laporan, status Menunggu/Diproses/Selesai/Ditolak, detail, dan riwayat.
- Tinjauan/persetujuan/penolakan oleh admin atau pengelola.
- Penugasan teknisi, jadwal, catatan tindak lanjut, dan penyelesaian pekerjaan.

#### H. RFID/IoT

- Kode UID RFID pada master barang dan ruangan.
- Halaman pengelolaan RFID, aksi manual, endpoint scan/status/command, serta histori scan.
- Pengamanan endpoint perangkat dengan konfigurasi token.
- Pemantauan status aset sesuai alur aplikasi.

**Batas lingkup RFID:** integrasi perangkat fisik, firmware, konektivitas Wi-Fi, akurasi antena/reader, serta validasi operasi perangkat harus diuji terpisah. Kode endpoint atau simulasi keyboard tidak dianggap sebagai bukti perangkat bekerja.

#### I. Notifikasi, laporan, dan audit

- Notifikasi yang dimiliki akun aktif dan status dibaca.
- Dashboard dan pengingat menu yang tersedia.
- Laporan operasional menurut tab/role dan ekspor CSV/XLS bila disediakan antarmuka.
- Log aktivitas dan pengaturan retensi untuk administrator.

#### J. Pengelolaan konten publik

- Artikel, FAQ, testimoni dan pengaturannya.
- Pesan kontak dan subscriber.
- Moderasi konten/testimoni dan pemilihan konten yang ditampilkan.

### 4.2 Role pengguna dalam lingkup

| Role | Tanggung jawab dan akses utama |
|---|---|
| **Administrator (`admin`)** | Mengelola akun dan role, data akademik/organisasi, master/inventaris, konten landing page dan pesan, serta log. Juga dapat menjalankan fungsi operasional yang diizinkan. |
| **Pengelola (`pengelola`)** | Mengelola master dan operasional aset, meninjau peminjaman/pengembalian, melakukan pemeriksaan, menindaklanjuti pengaduan/pemeliharaan, menggunakan fungsi RFID, melihat laporan operasional, notifikasi, dan profil. Tidak memiliki akses ke sejumlah menu admin-only seperti manajemen pengguna, log aktivitas, dan moderasi konten/pesan yang dibatasi. |
| **Peminjam (`peminjam`)** | Melihat katalog dan artikel; mengirim/melihat transaksi pribadi, pengembalian, pengaduan, dan testimoni; membaca notifikasi serta memperbarui profil sendiri. Tidak mengelola master, menyetujui transaksi, atau melihat transaksi privat pengguna lain. |
| **Pengunjung (guest)** | Mengakses halaman publik dan mengirim formulir kontak/subscription. Tidak dapat membuka dashboard atau API privat. |

Pendaftaran publik hanya membuat role `peminjam`. Pembuatan akun admin/pengelola bukan bagian dari registrasi mandiri.

### 4.3 Alur utama

#### Peminjaman

1. Peminjam masuk ke akun.
2. Peminjam melengkapi data identitas/profil yang diperlukan.
3. Peminjam memilih aset, jumlah, tujuan, dan waktu penggunaan.
4. Sistem memeriksa data dan ketersediaan.
5. Pengajuan disimpan dengan status menunggu keputusan.
6. Admin/pengelola memeriksa detail dan menyetujui atau menolak.
7. Peminjam melihat status/hasil keputusan dari akun dan notifikasi yang terkait.

#### Pengembalian

1. Peminjam memilih peminjaman yang telah disetujui dan masih memiliki aset berstatus dipinjam.
2. Peminjam mengajukan return dengan tanggal, catatan, dan bukti yang diizinkan.
3. Aset masuk status proses pengembalian, bukan langsung tersedia.
4. Admin/pengelola memeriksa kondisi setiap aset.
5. Aset yang lolos kondisi pemeriksaan dapat dilepas menjadi tersedia melalui alur yang didukung; aset rusak tetap memerlukan tindak lanjut.

#### Kerusakan dan pemeliharaan

1. Peminjam memilih aset yang eligible dan mengirim laporan dengan judul, deskripsi, serta prioritas.
2. Sistem menyimpan laporan dengan status Menunggu dan histori awal.
3. Admin/pengelola meninjau lalu menyetujui (dengan jadwal/teknisi) atau menolak dengan alasan.
4. Laporan yang diproses mengikuti pekerjaan pemeliharaan dan dicatat hingga selesai.
5. Status aset dan laporan diperbarui menurut hasil serta alur aplikasi.

## 5. Batasan dan hal yang tidak termasuk

- Pengiriman newsletter massal/otomatis tidak termasuk hanya karena email telah masuk ke koleksi subscriber.
- Integrasi email untuk reset password tergantung konfigurasi SMTP dan deliverability penyedia email.
- Penyimpanan foto persisten bergantung pada Cloudinary; database dan media tidak tersedia secara otomatis tanpa konfigurasi environment.
- Migrasi otomatis data dari sistem lama Laravel/MySQL tidak disediakan oleh aplikasi Next.js ini.
- Jaminan konektivitas/operasi perangkat RFID/ESP fisik tidak termasuk tanpa perangkat, firmware, token dan pengujian lapangan.
- Aplikasi web ini tidak boleh diasumsikan telah terhubung ke seluruh sistem akademik, SSO, inventaris resmi, payment, atau sistem eksternal lain apabila integrasi tidak dibuktikan di kode dan environment.
- “Laporan” pada aplikasi mencerminkan data yang tersimpan dan fungsi ekspor yang disediakan; dokumen ini tidak menjanjikan format resmi audit institusi di luar implementasi.
- Proyek installer desktop dan Android di repository tidak otomatis termasuk ke dalam alur teknis aplikasi web utama.
- Data demo/preview pada landing page tidak boleh diperlakukan sebagai data inventaris resmi.

## 6. Asumsi dan ketergantungan

- MongoDB aktif, memiliki hak akses database yang sesuai, dan dapat dijangkau dari runtime aplikasi.
- `SESSION_SECRET` memiliki nilai acak minimal 32 karakter.
- SMTP disediakan bila reset password via email akan diuji.
- Kredensial Cloudinary tersedia bila upload foto harus diuji pada environment target.
- `RFID_DEVICE_TOKEN` disepakati dan dikonfigurasi aman bila endpoint perangkat akan digunakan.
- Data UAT dibuat terpisah dari data produksi; peminjam, email dan nomor identitas pada pengujian adalah data dummy.
- Kebijakan ketersediaan, persetujuan, dan pengembalian dikonfirmasi pemilik proses institusi sebelum rilis.
- Pengguna memahami bahwa status dan izin yang tampil harus diverifikasi melalui pengujian role, bukan hanya keberadaan item menu.

## 7. Kriteria penerimaan tingkat proyek

Proyek dapat dipertimbangkan memenuhi tujuan UAT apabila:

1. Fungsi inti tiap role dapat dipakai sesuai hak akses yang ditetapkan.
2. Pengguna tanpa sesi tidak dapat membuka dashboard/API privat.
3. Peminjam tidak dapat melihat atau mengubah transaksi peminjam lain.
4. Pengajuan dan perubahan status tersimpan konsisten serta ditampilkan dengan benar setelah refresh.
5. Transisi status penting—persetujuan, pemeriksaan return, pelepasan return, pengaduan, dan maintenance—mengikuti aturan bisnis yang berlaku.
6. Formulir menolak input invalid/duplikat dan menyampaikan error tanpa mengklaim keberhasilan.
7. Data demo, pesan, subscriber, upload, email, dan RFID diberi interpretasi yang tepat; tidak ada klaim integrasi yang belum dibuktikan.
8. Temuan UAT direkam dengan actual result, bukti, severity/priority, dan status tindak lanjut.

Kriteria ini perlu disepakati oleh pemilik produk/penguji dan dilengkapi hasil aktual dari pelaksanaan dokumen UAT.

## 8. Referensi pengujian

Dokumen berikut berisi skenario rinci yang dapat dipindahkan ke spreadsheet:

- [UAT Administrator](../UAT/admin.md)
- [UAT Pengelola](../UAT/pengelola.md)
- [UAT Peminjam](../UAT/peminjam.md)
- [UAT Landing Page](../UAT/landing-page.md)
- [UAT Autentikasi](../UAT/auth.md)
