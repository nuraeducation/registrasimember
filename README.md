# Registrasi Member Nura Education

Formulir pendaftaran khusus member aktif (daftar ulang atau ambil program baru), dibuat dengan Google Apps Script dan Google Spreadsheet.

## Isi

- `Code.gs`: skrip server (di editor Apps Script bernama `Kode.gs`). Daftar program dan harga, jadwal, serta nomor admin ada di bagian atas file.
- `Index.html`: tampilan formulir, termasuk kartu member dan logo.

## Cara pasang

1. Buka spreadsheet, lalu **Ekstensi > Apps Script**.
2. Tempel isi `Code.gs`. Buat file HTML bernama `Index`, lalu tempel isi `Index.html`.
3. Jalankan fungsi `setup` sekali dan izinkan aksesnya.
4. Isi sheet `Pengaturan`: Periode, Info Pembayaran, dan Status Formulir (BUKA atau TUTUP).
5. **Terapkan > Deployment baru > Aplikasi web**. Jalankan sebagai: Saya. Yang memiliki akses: Siapa saja.

## Kalau ada perubahan

Tempel ulang file yang berubah, lalu **Terapkan > Kelola deployment > Edit > Versi baru**. Link formulir tetap sama.

Mengubah file di GitHub tidak otomatis mengubah formulir yang sedang berjalan.
