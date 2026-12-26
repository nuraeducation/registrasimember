# Registrasi Member Nura Education

Formulir perpanjangan bimbel khusus member aktif Nura Education.

**Link formulir:** https://nuraeducation.github.io/registrasimember/

Halaman formulir tayang di GitHub Pages. Data yang dikirim disimpan ke Google Spreadsheet lewat Google Apps Script. Tiap member juga punya link pribadi (alamat di atas ditambah `#KODE`) yang membuka formulir dengan data yang sudah terisi.

## Pemakaian sehari-hari

Semuanya dikerjakan di spreadsheet.

1. **Tab Member:** isi atau tempel nama siswa mulai baris 2. Hanya nama yang wajib. Kode dan link pribadinya muncul otomatis.
2. Ketuk **Kirim lewat WA** di baris siswa. WhatsApp terbuka dengan pesan dan link yang sudah terisi.
3. Setelah semua link dikirim, ubah **Wajib Kode Member** di tab Pengaturan menjadi YA. Sebelum itu, link umum masih bisa dipakai siapa saja.
4. Pendaftar baru masuk ke **tab Pendaftaran** dan dikabarkan lewat email. Periksa pembayarannya, lalu ubah **Status**.
5. Ketuk **Kabari lewat WA** di baris yang sama untuk memberi tahu siswa.
6. **Tab Rekap** menghitung pendaftar tiap program dan kelas.

Siswa yang sama hanya bisa mendaftar satu kali dalam satu periode. Kalau statusnya Ditolak, ia bisa mendaftar lagi.

## Tab Pengaturan

Perubahan di sini langsung berlaku saat formulir dibuka ulang.

| Nama | Isi |
|---|---|
| Periode | Tampil di kartu member. Kalau diganti, semua member bisa mendaftar lagi. |
| Info Pembayaran | Bank, nomor rekening, dan nama pemiliknya. |
| Status Formulir | BUKA atau TUTUP. |
| Wajib Kode Member | YA: hanya siswa dengan link pribadi yang bisa mendaftar. |
| Terima Tunai | YA: siswa boleh memilih bayar tunai, tanpa bukti pembayaran. |
| Batas Siswa per Kelas | Kosong: tidak dibatasi. Kalau diisi angka, pilihan kelas tertutup setelah pendaftarnya sebanyak itu. |
| Email Notifikasi | Alamat yang menerima kabar pendaftar baru. Kosongkan kalau tidak perlu. |

## Isi repository

- `index.html`, `ikon.png`, dan `pratinjau.jpg` di branch `gh-pages`: halaman formulir yang tayang, ikon, dan gambar pratinjau link.
- `Code.gs`: skrip server (di editor Apps Script bernama `Kode.gs`). Daftar program, harga, dan jadwal ada di bagian atas file.
- `Api.gs`: penerima data dari halaman formulir.
- `Index.html`: halaman untuk link lama Apps Script, berisi tombol menuju formulir.

## Cara pasang

1. Buka spreadsheet, lalu **Ekstensi > Apps Script**.
2. Tempel isi `Code.gs`. Buat file skrip `Api` berisi `Api.gs`, dan file HTML `Index` berisi `Index.html`.
3. Jalankan fungsi `setup` sekali dan izinkan aksesnya (spreadsheet, Drive, dan kirim email).
4. Isi tab Pengaturan.
5. **Terapkan > Deployment baru > Aplikasi web**. Jalankan sebagai: Saya. Yang memiliki akses: Siapa saja.
6. Di branch `gh-pages`, isi konstanta `API` pada `index.html` dengan URL aplikasi web tersebut. Di `Code.gs`, isi `ALAMAT` dengan alamat halaman formulir.

## Kalau ada perubahan

| Yang diubah | Caranya |
|---|---|
| Harga, program, atau jadwal | Ubah di Apps Script, jalankan `setup`, lalu **Terapkan > Kelola deployment > Edit > Versi baru**. |
| Nomor admin atau tampilan formulir | Ubah `index.html` di branch `gh-pages`. Berlaku setelah GitHub Pages selesai membangun ulang. |

Mengubah `Code.gs` atau `Api.gs` di GitHub tidak otomatis mengubah skrip yang berjalan di Apps Script.
