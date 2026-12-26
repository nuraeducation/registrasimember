# Registrasi Member Nura Education

Formulir pendaftaran khusus member aktif (daftar ulang atau ambil program baru).

**Link formulir:** https://nuraeducation.github.io/registrasimember/

Halaman formulir tayang di GitHub Pages. Data yang dikirim disimpan ke Google Spreadsheet lewat Google Apps Script.

## Isi

- `index.html` di branch `gh-pages`: halaman formulir yang tayang di GitHub Pages.
- `Code.gs`: skrip server (di editor Apps Script bernama `Kode.gs`). Daftar program dan harga, jadwal, serta nomor admin ada di bagian atas file.
- `Api.gs`: penerima data dari halaman GitHub Pages.
- `Index.html`: formulir cadangan yang ditayangkan langsung oleh Apps Script.

## Cara pasang

1. Buka spreadsheet, lalu **Ekstensi > Apps Script**.
2. Tempel isi `Code.gs`. Buat file skrip `Api` berisi `Api.gs`, dan file HTML `Index` berisi `Index.html`.
3. Jalankan fungsi `setup` sekali dan izinkan aksesnya.
4. Isi sheet `Pengaturan`: Periode, Info Pembayaran, dan Status Formulir (BUKA atau TUTUP).
5. **Terapkan > Deployment baru > Aplikasi web**. Jalankan sebagai: Saya. Yang memiliki akses: Siapa saja.
6. Di branch `gh-pages`, isi konstanta `API` pada `index.html` dengan URL aplikasi web tersebut.
7. GitHub Pages memakai branch `gh-pages`. Bisa dicek di **Settings > Pages**.

## Kalau ada perubahan

| Yang diubah | Caranya |
|---|---|
| Periode, info pembayaran, buka atau tutup | Ubah di sheet `Pengaturan`. Langsung berlaku saat halaman dibuka ulang. |
| Harga, jadwal, nomor admin | Ubah di Apps Script, lalu **Terapkan > Kelola deployment > Edit > Versi baru**. |
| Tampilan formulir | Ubah `index.html` di branch `gh-pages`. Berlaku setelah GitHub Pages selesai membangun ulang. |

Mengubah `Code.gs` atau `Api.gs` di GitHub tidak otomatis mengubah skrip yang berjalan di Apps Script.
