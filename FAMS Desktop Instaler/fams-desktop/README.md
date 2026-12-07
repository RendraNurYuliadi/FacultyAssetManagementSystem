# FAMS Desktop

Thin client Electron untuk membuka website FAMS yang sudah berjalan di server. Aplikasi ini tidak menjalankan Next.js atau database lokal. Aplikasi langsung membuka `/splash-login`; halaman landing `/` diarahkan kembali ke halaman login, sedangkan rute FAMS lainnya tetap dapat digunakan.

## Menjalankan

1. Pastikan Node.js dan npm sudah terpasang.
2. Dari folder `fams-desktop`, jalankan:

   ```powershell
   npm.cmd install
   npm.cmd start
   ```

`npm start` membuka aplikasi desktop dalam mode pengembangan, tetap memuat URL FAMS produksi. Klik dua kali area atas halaman (di luar link/tombol) untuk berganti fullscreen; `F11` juga mengaktifkan fullscreen dan `Esc` keluar.
Jika npm meminta persetujuan untuk skrip instalasi Electron, setujui paket `electron` lalu jalankan kembali `npm.cmd install`:

```powershell
npm.cmd install-scripts approve electron
npm.cmd install
```

## Membuat installer Windows

Jalankan dari folder `fams-desktop`:

```powershell
npm.cmd run build:win
```

Installer NSIS akan dibuat satu tingkat di atas folder proyek, yaitu di folder `FAMS Desktop Instaler`, dengan nama seperti `FAMS Setup 1.0.0.exe`. Installer menyediakan pilihan lokasi instalasi serta shortcut Desktop dan Start Menu.

Cookie login disimpan pada partisi persisten Electron dan tidak dihapus saat aplikasi ditutup. Halaman offline menyediakan tombol **Coba lagi** jika website tidak dapat dijangkau.
