# Pembagian Tugas Tim FAMS

## 1. Tujuan Dokumen

Dokumen ini mencatat identitas dan peran anggota tim serta usulan pembagian pekerjaan untuk pengembangan Faculty Asset Management System (FAMS). Nama dan peran mengikuti gambar identitas tim yang diberikan.

Pembagian fitur di bawah merupakan **usulan pembagian fokus berdasarkan peran dan modul FAMS**, bukan catatan bahwa tugas tersebut sudah disepakati, dikerjakan, atau selesai. Tim dapat mengubah PIC sesuai kesepakatan.

## 2. Arti Peran

| Peran | Fokus tanggung jawab |
|---|---|
| **Hustler** | Menggali kebutuhan pengguna, menyusun prioritas dan lingkup, mengoordinasikan tim, berkomunikasi dengan pemangku kepentingan, serta menyiapkan demo dan presentasi proyek. |
| **Hacker** | Merancang dan mengimplementasikan sisi teknis: aplikasi, API, database, integrasi, penanganan error, serta pengujian teknis. |
| **Hipster** | Merancang pengalaman dan antarmuka pengguna, konsistensi visual, alur halaman, responsivitas, aksesibilitas, serta validasi kemudahan penggunaan. |

Istilah **Hacker** pada pembagian ini berarti peran pengembangan teknis perangkat lunak.

## 3. Identitas dan Fokus Anggota

| No. | Nama | Peran pada identitas tim | Fokus utama yang diusulkan |
|---:|---|---|---|
| 1 | Rendra Nur Yuliadi | Hustler & Hacker | Koordinasi dan prioritas proyek; implementasi teknis, integrasi aplikasi/API, perbaikan teknis, dan kesiapan rilis. |
| 2 | Amelia Puji Lestari | Hacker & Hipster | Analisis kebutuhan dan data, perancangan alur/desain, perencanaan QA, serta pengujian fungsional dan analisis hasil. |
| 3 | Wulan Nurfitriani | Hacker & Hipster | Analisis use case dan alur operasional, perancangan desain, perencanaan QA, serta pengujian fungsional dan analisis hasil. |
| 4 | Herliana Tri Cahyanti | Hipster | QA, review, dan testing; terutama review visual, responsivitas, konsistensi UI, dan usability. |
| 5 | Iqbal Hakim Nugraha | Hipster | QA, review, dan testing; terutama review komponen, aksesibilitas, konsistensi interaksi, dan regresi UI. |

## 4. Usulan Pembagian Pekerjaan per Modul

| No. | Modul/pekerjaan | PIC utama | Pendukung | Hasil kerja yang diharapkan |
|---:|---|---|---|---|
| 1 | Mengumpulkan dan menganalisis kebutuhan admin, pengelola, peminjam, dan pengguna publik | Amelia dan Wulan | Rendra, Herliana, Iqbal | Kebutuhan, masalah pengguna, prioritas, dan kriteria penerimaan yang ditinjau tim. |
| 2 | Menganalisis use case, alur kerja, data, dan aturan bisnis tiap role | Amelia dan Wulan | Rendra | Alur dan kebutuhan data untuk autentikasi, master aset, peminjaman, pengembalian, pengaduan, dan RFID. |
| 3 | Merancang usulan alur layar, wireframe, dan kebutuhan desain berdasarkan hasil analisis | Amelia dan Wulan | Herliana dan Iqbal untuk review desain | Rancangan alur dan kriteria UI yang dapat ditinjau sebelum atau saat implementasi. |
| 4 | Menyusun rencana QA, skenario test, data uji, dan kriteria lulus/gagal | Amelia dan Wulan | Herliana dan Iqbal untuk review skenario | Test case terukur yang mencakup alur normal, input tidak valid, batas akses, dan kondisi gagal. |
| 5 | Mengimplementasikan autentikasi, sesi, API, database, dan aturan akses role | Rendra | Amelia dan Wulan menguji kebutuhan serta hasilnya | Fitur teknis berfungsi sesuai kebutuhan dan diperiksa melalui skenario uji yang disepakati. |
| 6 | Mengimplementasikan fitur dashboard, administrasi, dan master data | Rendra | Amelia dan Wulan menganalisis serta menguji; Herliana dan Iqbal mereview UI | Fitur admin memiliki validasi, akses sesuai role, dan tampilan yang lolos pemeriksaan. |
| 7 | Mengimplementasikan alur peminjaman, persetujuan, pengembalian, dan pengaduan | Rendra | Amelia dan Wulan menganalisis serta menguji; Herliana dan Iqbal mereview UI | Alur operasional sesuai use case, status, dan kriteria penerimaan. |
| 8 | Mengimplementasikan dan mengintegrasikan RFID/API perangkat | Rendra | Wulan menguji integrasi; Amelia menganalisis hasil dan kasus gagal | Scan, otorisasi perangkat, status, serta penanganan kegagalan diuji dan dicatat. |
| 9 | Melakukan review UX/UI, konsistensi visual, responsivitas, dan interaksi | Herliana dan Iqbal | Amelia dan Wulan menjelaskan kebutuhan serta alur desain | Daftar temuan UI/UX dengan halaman, langkah reproduksi, tingkat dampak, dan usulan perbaikan. |
| 10 | Melakukan QA fungsional pada modul admin, pengelola, peminjam, dan halaman publik | Amelia dan Wulan | Herliana dan Iqbal menguji dari sisi UI dan usability | Hasil uji aktual, bukti, status lulus/gagal, dan bug yang dapat ditindaklanjuti. |
| 11 | Melakukan review silang dan regression testing setelah perbaikan | Herliana dan Iqbal | Amelia dan Wulan menguji ulang alur serta aturan bisnis; Rendra menindaklanjuti temuan teknis | Memastikan perbaikan tidak merusak fungsi atau tampilan yang sebelumnya berjalan. |
| 12 | Menganalisis hasil test, tren bug, cakupan skenario, dan prioritas perbaikan | Amelia dan Wulan | Herliana dan Iqbal memberikan hasil review/testing; Rendra menentukan tindak lanjut teknis | Ringkasan kualitas, risiko, kasus yang belum diuji, dan urutan perbaikan. |
| 13 | Menjalankan UAT per role dan mencatat hasil penerimaan | Amelia dan Wulan mengoordinasikan skenario | Seluruh anggota menjalankan atau mendukung uji sesuai modul | Catatan UAT berisi skenario, hasil aktual, bukti, keputusan, dan tindak lanjut. |
| 14 | Menyusun rencana kerja, koordinasi progres, demo, dan kesiapan rilis | Rendra | Seluruh anggota | Progres, blocker, keputusan, dan kesiapan rilis terdokumentasi. |
| 15 | Memperbarui dokumentasi proyek dan daftar todo berdasarkan hasil kerja | Rendra mengoordinasikan; PIC pekerjaan memperbarui bagiannya | Seluruh anggota | Dokumentasi sesuai kondisi aplikasi dan status pekerjaan memiliki bukti pendukung. |

## 5. Tanggung Jawab Bersama

Semua anggota bertanggung jawab untuk:

1. Mengonfirmasi kebutuhan dan kriteria penerimaan sebelum pekerjaan dimulai.
2. Berkoordinasi lintas peran dan modul, khususnya saat kebutuhan, desain, API, atau data saling bergantung.
3. Mencatat temuan QA dengan langkah reproduksi dan hasil yang diharapkan agar dapat ditindaklanjuti.
4. Melaporkan blocker dan hasil pengujian; jangan menandai pekerjaan selesai hanya karena tampilannya sudah dibuat.
5. Menjaga agar dokumentasi, daftar todo, dan kondisi kode tetap selaras.
6. Tidak memasukkan kredensial, token, password, atau data pribadi ke source control maupun bukti pengujian yang dibagikan.

## 6. Alur Penetapan dan Pelaporan Tugas

- **PIC utama** mengoordinasikan penyelesaian dan melaporkan status pekerjaan.
- **Pendukung** membantu sesuai kebutuhan dan melakukan review atau pengujian lintas modul.
- Sebelum implementasi, tim menyepakati lingkup, kriteria selesai, dependensi, dan bukti pengujian.
- Setelah perubahan, PIC menjalankan pemeriksaan yang relevan dan mencatat hasil aktual serta tindak lanjut.
- Gunakan [list Todo.md](./list%20Todo.md) untuk memperbarui PIC dan status implementasi. Dokumen ini menjelaskan pembagian fokus, sedangkan daftar todo dipakai untuk melacak pekerjaan satu per satu.

## 7. Catatan

Pembagian ini perlu ditinjau bersama seluruh anggota. Jika penanggung jawab aktual berbeda dari usulan, perbarui PIC pada dokumen dan daftar todo agar tidak terjadi perbedaan antara dokumentasi dan kesepakatan tim.
