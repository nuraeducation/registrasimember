/**
 * Formulir Pendaftaran Nura Education (khusus member aktif)
 *
 * Halaman formulir tayang di GitHub Pages. Skrip ini menyimpan datanya ke
 * spreadsheet dan membuat link pribadi untuk tiap member.
 *
 * Cara pasang:
 * 1. Buka spreadsheet > Ekstensi > Apps Script.
 * 2. Ganti isi Code.gs dengan file ini, lalu tambah Api.gs dan file HTML "Index".
 * 3. Jalankan fungsi "setup" sekali dan izinkan aksesnya.
 * 4. Terapkan > Deployment baru > Aplikasi web.
 *    Jalankan sebagai: Saya. Yang memiliki akses: Siapa saja.
 *
 * Kalau kode diubah: Terapkan > Kelola deployment > ikon pensil >
 * Versi: Versi baru > Terapkan (link tetap sama).
 * Kalau program, KOLOM, atau KOLOM_MEMBER berubah, jalankan "setup" lagi.
 */

// Biaya khusus member aktif. Ubah di sini kalau harga berganti, lalu
// terbitkan versi baru.
const PROGRAM = [
  {
    kode: 'reguler', nama: 'Reguler', pendek: 'Reguler',
    waktu: 'Nilai sekolah kelas 10–12', biaya: 2500000, satuan: 'per semester',
    kelas: ['Kelas 10', 'Kelas 11', 'Kelas 12']
  },
  {
    kode: 'utbk', nama: 'UTBK + Persiapan US', pendek: 'UTBK + Persiapan US',
    waktu: 'Januari–April', biaya: 2000000, satuan: '',
    kelas: ['Kelas 12', 'Lulusan SMA']
  },
  {
    kode: 'kedinasan', nama: 'Sekolah Kedinasan', pendek: 'Sekolah Kedinasan',
    waktu: 'Awal April–Agustus', biaya: 2000000, satuan: '',
    kelas: ['Kelas 12', 'Lulusan SMA']
  },
  {
    kode: 'gabungan', nama: 'UTBK + Persiapan US + Sekolah Kedinasan', pendek: 'UTBK + US + Kedinasan',
    waktu: 'Januari–Agustus', biaya: 3500000, satuan: '',
    kelas: ['Kelas 12', 'Lulusan SMA']
  }
];
const PERIODE = 'Januari 2027'; // dipakai kalau "Periode" di tab Pengaturan kosong
const JADWAL = '3 kali sepekan, pukul 19.00–20.30 WITA';
const ISI_KELAS = 10; // maksimal siswa per kelas, dipakai di tab Rekap
const ALAMAT = 'https://nuraeducation.github.io/registrasimember/';
const EMAIL_ADMIN = 'educationnura@gmail.com';
const MAKS_PER_JAM = 60; // batas pendaftaran tanpa kode member dalam satu jam

const NAMA_SHEET = {
  data: 'Pendaftaran', member: 'Member', rekap: 'Rekap', atur: 'Pengaturan'
};
// Skrip mencari kolom dari judulnya, jadi urutan kolom di spreadsheet boleh digeser.
const KOLOM = [
  'Waktu', 'No. Pendaftaran', 'Nama Siswa', 'Status', 'Kabari Siswa',
  'Program', 'Kelas', 'Cara Bayar', 'Biaya', 'Bukti Pembayaran',
  'WA Siswa', 'Nama Ortu/Wali', 'WA Ortu/Wali', 'Asal Sekolah', 'Kota/Kecamatan',
  'Email', 'Catatan Pendaftar', 'Catatan Admin', 'Periode', 'Jenis',
  'Persetujuan Ortu/Wali', 'Kode Member', 'ID Kirim'
];
const KOLOM_MEMBER = [
  'Nama Siswa', 'Kelas', 'Asal Sekolah', 'WA Siswa', 'Nama Ortu/Wali', 'WA Ortu/Wali',
  'Status Perpanjangan', 'Kirim Link', 'Link Pribadi', 'Kode'
];
const MEMBER_DIISI = 6; // enam kolom pertama diisi admin, sisanya otomatis
const WARNA_STATUS = { Menunggu: '#FFF1B8', Terverifikasi: '#CDEFD9', Ditolak: '#F8D0CC' };
const HURUF_KODE = 'BCDFGHJKMNPQRSTVWXYZ23456789'; // tanpa huruf hidup dan yang mirip angka
const PANJANG_KODE = 8;
const ZONA = 'Asia/Makassar'; // WITA; ganti kalau berbeda
const MAKS_BYTE = 5 * 1024 * 1024;
const TIPE_FILE = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp',
  'image/heic': 'heic', 'image/heif': 'heif', 'application/pdf': 'pdf'
};

// ---------- Persiapan spreadsheet ----------

/** Jalankan sekali dari editor. Aman dijalankan ulang. */
function setup() {
  const props = PropertiesService.getScriptProperties();
  const idLama = props.getProperty('ID_SPREADSHEET');
  // Pakai spreadsheet induk. Project yang berdiri sendiri dibuatkan spreadsheet baru.
  const ss = SpreadsheetApp.getActiveSpreadsheet()
    || (idLama ? SpreadsheetApp.openById(idLama) : SpreadsheetApp.create('Pendaftaran Nura Education'));
  props.setProperty('ID_SPREADSHEET', ss.getId());
  ss.setSpreadsheetTimeZone(ZONA);
  siapkanPengaturan_(ss);
  siapkanPendaftaran_(ss);
  siapkanRekap_(ss);
  siapkanMember_(ss);
  if (!props.getProperty('ID_FOLDER')) {
    props.setProperty('ID_FOLDER', DriveApp.createFolder('Bukti Pembayaran Nura Education').getId());
  }
  Logger.log('Spreadsheet: ' + ss.getUrl());
}

function siapkanPengaturan_(ss) {
  const sheet = ss.getSheetByName(NAMA_SHEET.atur) || ss.insertSheet(NAMA_SHEET.atur);
  const daftar = [
    ['Periode', PERIODE, 'Tampil di kartu member. Kalau diganti, semua member bisa mendaftar lagi.'],
    ['Info Pembayaran', '', 'Tulis bank, nomor rekening, dan nama pemiliknya. Siswa bisa menyalin nomornya.'],
    ['Status Formulir', 'BUKA', 'TUTUP: formulir berhenti menerima pendaftaran.', ['BUKA', 'TUTUP']],
    ['Wajib Kode Member', 'TIDAK', 'YA: hanya siswa dengan link pribadi yang bisa mendaftar. ' +
      'Ubah ke YA setelah tab Member diisi dan link dikirim.', ['YA', 'TIDAK']],
    ['Terima Tunai', 'YA', 'YA: siswa boleh memilih bayar tunai, tanpa bukti pembayaran.', ['YA', 'TIDAK']],
    ['Batas Siswa per Kelas', '', 'Kosong: tidak dibatasi. Kalau diisi angka, pilihan kelas ' +
      'tertutup otomatis setelah pendaftarnya sebanyak itu.'],
    ['Email Notifikasi', EMAIL_ADMIN, 'Pendaftar baru dikabarkan ke email ini. Kosongkan kalau tidak perlu.']
  ];
  daftar.forEach(([nama, isi, penjelasan, pilihan]) => {
    let baris = kolomPertama_(sheet).indexOf(nama) + 1;
    const baru = !baris;
    if (baru) baris = sheet.getLastRow() + 1;
    // Format teks supaya "Januari 2027" tidak diubah menjadi tanggal.
    const sel = sheet.getRange(baris, 2).setNumberFormat('@').setWrap(true).clearNote();
    if (baru || (nama === 'Periode' && !sel.getDisplayValue())) sel.setValue(isi);
    if (baru) sheet.getRange(baris, 1).setValue(nama).setFontWeight('bold');
    if (pilihan) sel.setDataValidation(aturanPilihan_(pilihan, false));
    sheet.getRange(baris, 3).setValue(penjelasan).setWrap(true).setFontColor('#5F6368');
  });
  sheet.getRange(1, 1, sheet.getLastRow(), 3).setVerticalAlignment('middle');
  [170, 280, 420].forEach((lebar, i) => sheet.setColumnWidth(i + 1, lebar));
}

function siapkanPendaftaran_(ss) {
  const sheet = ss.getSheetByName(NAMA_SHEET.data) || ss.insertSheet(NAMA_SHEET.data);
  const lama = judul_(sheet);
  const kurang = KOLOM.filter((k) => lama.indexOf(k) < 0);
  if (!kurang.length) return;
  // Kolom baru selalu ditambah di kanan supaya data lama tidak bergeser.
  const judul = lama.concat(kurang);
  const tambah = judul.length - sheet.getMaxColumns();
  if (tambah > 0) sheet.insertColumnsAfter(sheet.getMaxColumns(), tambah);
  hiasJudul_(sheet.getRange(1, 1, 1, judul.length).setValues([judul]), '#1B1F5E');
  sheet.setFrozenRows(1);

  const kolom = (nama) => sheet.getRange(2, judul.indexOf(nama) + 1, sheet.getMaxRows() - 1, 1);
  kolom('Waktu').setNumberFormat('dd/MM/yyyy HH:mm');
  kolom('Biaya').setNumberFormat('"Rp"#,##0');
  const status = kolom('Status');
  status.setDataValidation(aturanPilihan_(Object.keys(WARNA_STATUS), false));
  sheet.setConditionalFormatRules(Object.keys(WARNA_STATUS).map((nama) =>
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo(nama).setBackground(WARNA_STATUS[nama]).setRanges([status]).build()));
  sheet.getRange(1, judul.indexOf('Kabari Siswa') + 1)
    .setNote('Muncul setelah status diubah. Ketuk untuk membuka pesan WhatsApp yang sudah terisi.');
  const lebar = {
    Waktu: 140, 'No. Pendaftaran': 140, 'Nama Siswa': 170, 'Kabari Siswa': 130,
    Program: 190, 'Bukti Pembayaran': 160
  };
  Object.keys(lebar).forEach((nama) => sheet.setColumnWidth(judul.indexOf(nama) + 1, lebar[nama]));
}

/** Jumlah pendaftar per program dan kelas. Isinya rumus, jadi selalu terbaru. */
function siapkanRekap_(ss) {
  const sheet = ss.getSheetByName(NAMA_SHEET.rekap) || ss.insertSheet(NAMA_SHEET.rekap);
  const atur = ss.getSheetByName(NAMA_SHEET.atur);
  const periode = NAMA_SHEET.atur + '!$B$' + (kolomPertama_(atur).indexOf('Periode') + 1);
  const data = ss.getSheetByName(NAMA_SHEET.data);
  const baris = [];
  PROGRAM.forEach((p) => p.kelas.forEach((k) => baris.push([p.nama, k])));

  sheet.clear();
  sheet.getRange('A1').setValue('Periode').setFontWeight('bold');
  sheet.getRange('B1').setFormula('=IF(' + periode + '="";"' + PERIODE + '";' + periode + ')').setFontWeight('bold');
  hiasJudul_(sheet.getRange(3, 1, 1, 7).setValues([[
    'Program', 'Kelas', 'Pendaftar', 'Terverifikasi', 'Menunggu',
    'Kelas dibutuhkan (isi ' + ISI_KELAS + ')', 'Kursi sisa'
  ]]), '#1B1F5E');
  const awal = 4;
  const akhir = awal + baris.length - 1;
  sheet.getRange(awal, 1, baris.length, 2).setValues(baris);
  sheet.getRange(awal, 3, baris.length, 5).setFormulas(baris.map((_, i) => {
    const r = awal + i;
    // SUMPRODUCT, karena COUNTIFS bisa membaca "Januari 2027" sebagai tanggal.
    const hitung = (status) => '=SUMPRODUCT((' + kolomData_(data, 'Program') + '=$A' + r + ')*(' +
      kolomData_(data, 'Kelas') + '=$B' + r + ')*(' + kolomData_(data, 'Periode') + '=$B$1)*(' +
      kolomData_(data, 'Status') + status + '))';
    return [
      hitung('<>"Ditolak"'), hitung('="Terverifikasi"'), hitung('="Menunggu"'),
      '=ROUNDUP(C' + r + '/' + ISI_KELAS + ';0)',
      '=IF(C' + r + '=0;' + ISI_KELAS + ';F' + r + '*' + ISI_KELAS + '-C' + r + ')'
    ];
  }));
  sheet.getRange(akhir + 1, 1).setValue('Total');
  sheet.getRange(akhir + 1, 3, 1, 4).setFormulas([['C', 'D', 'E', 'F'].map((h) =>
    '=SUM(' + h + awal + ':' + h + akhir + ')')]);
  sheet.getRange(akhir + 1, 1, 1, 7).setFontWeight('bold');
  sheet.setFrozenRows(3);
  [270, 110, 90, 110, 90, 190, 90].forEach((lebar, i) => sheet.setColumnWidth(i + 1, lebar));
}

function siapkanMember_(ss) {
  let sheet = ss.getSheetByName(NAMA_SHEET.member);
  if (!sheet) {
    sheet = ss.insertSheet(NAMA_SHEET.member);
    const judul = sheet.getRange(1, 1, 1, KOLOM_MEMBER.length).setValues([KOLOM_MEMBER]);
    hiasJudul_(judul, '#565B78');
    hiasJudul_(sheet.getRange(1, 1, 1, MEMBER_DIISI), '#1B1F5E');
    sheet.setFrozenRows(1);
    sheet.setFrozenColumns(1);
    // Format teks supaya angka 0 di depan nomor WhatsApp tidak hilang.
    sheet.getRange(2, 1, sheet.getMaxRows() - 1, MEMBER_DIISI).setNumberFormat('@');
    sheet.getRange(2, 2, sheet.getMaxRows() - 1, 1)
      .setDataValidation(aturanPilihan_(['Kelas 10', 'Kelas 11', 'Kelas 12', 'Lulusan SMA'], true));
    sheet.getRange('A1').setNote('Isi atau tempel daftar member mulai baris 2. ' +
      'Yang wajib hanya nama. Kolom berjudul abu-abu terisi otomatis.');
    sheet.getRange(1, KOLOM_MEMBER.indexOf('Kirim Link') + 1)
      .setNote('Ketuk untuk membuka WhatsApp dengan pesan dan link pribadi yang sudah terisi.');
    [180, 110, 180, 140, 170, 140, 160, 150, 330, 100]
      .forEach((lebar, i) => sheet.setColumnWidth(i + 1, lebar));
  }
  lengkapiMember_(sheet, 2, sheet.getLastRow());
}

/** Menu "Nura" di spreadsheet (hanya tampil di komputer). */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Nura')
    .addItem('Lengkapi kode dan link member', 'lengkapiSemuaMember')
    .addToUi();
}

/** Kode dan link muncul sendiri begitu nama member diketik atau ditempel. */
function onEdit(e) {
  const sheet = e.range.getSheet();
  if (sheet.getName() === NAMA_SHEET.member) {
    lengkapiMember_(sheet, e.range.getRow(), e.range.getNumRows());
  }
}

function lengkapiSemuaMember() {
  const sheet = bukaSpreadsheet_().getSheetByName(NAMA_SHEET.member);
  lengkapiMember_(sheet, 2, sheet.getLastRow());
}

function lengkapiMember_(sheet, awal, jumlah) {
  const dari = Math.max(2, awal);
  const sampai = Math.min(sheet.getLastRow(), awal + jumlah - 1);
  if (sampai < dari) return;
  const judul = judul_(sheet);
  perbaikiWa_(sheet, judul, dari, sampai - dari + 1);
  const kolom = (nama) => judul.indexOf(nama) + 1;
  const isiKolom = (nama) => sheet.getRange(2, kolom(nama), sheet.getLastRow() - 1, 1)
    .getDisplayValues().map((r) => r[0].trim());
  const nama = isiKolom('Nama Siswa');
  const kodeLama = isiKolom('Kode');
  // Baris hasil salinan membawa kode yang sudah dipakai baris lain, jadi kodenya diganti.
  const terpakai = new Set(kodeLama.filter((k, i) => k && (i + 2 < dari || i + 2 > sampai)));
  const huruf = {};
  ['Nama Siswa', 'WA Siswa', 'Link Pribadi', 'Kode'].forEach((k) => { huruf[k] = huruf_(sheet, kolom(k)); });
  const data = sheet.getParent().getSheetByName(NAMA_SHEET.data);
  const status = kolomData_(data, 'Status');
  const kodeData = kolomData_(data, 'Kode Member');
  const periodeData = kolomData_(data, 'Periode');
  const periode = NAMA_SHEET.rekap + '!$B$1';

  const tulis = { 'Kode': [], 'Link Pribadi': [], 'Kirim Link': [], 'Status Perpanjangan': [] };
  for (let baris = dari; baris <= sampai; baris++) {
    let kode = kodeLama[baris - 2];
    if (!nama[baris - 2]) {
      Object.keys(tulis).forEach((k) => tulis[k].push([k === 'Kode' ? kode : '']));
      continue;
    }
    while (!kode || terpakai.has(kode)) kode = buatKode_();
    terpakai.add(kode);
    const sel = (k) => '$' + huruf[k] + baris;
    const cocok = '(' + kodeData + '=' + sel('Kode') + ')*(' + periodeData + '=' + periode + ')';
    tulis['Kode'].push([kode]);
    tulis['Link Pribadi'].push(['=HYPERLINK("' + ALAMAT + '#"&' + sel('Kode') + ';"' + ALAMAT + '#"&' + sel('Kode') + ')']);
    // 0812..., 62812..., +62 812-... dan 812... semuanya menjadi 62812...
    tulis['Kirim Link'].push(['=HYPERLINK("https://wa.me/"&IF(' + sel('WA Siswa') +
      '="";"";REGEXREPLACE(REGEXREPLACE(' + sel('WA Siswa') + ';"[^0-9]";"");"^(0|62)?";"62"))&"?text="&ENCODEURL("Halo "&' +
      sel('Nama Siswa') + '&", ini link pribadi untuk perpanjangan bimbel Nura Education:"&CHAR(10)&' + sel('Link Pribadi') +
      '&CHAR(10)&"Datanya sudah terisi. Mohon tidak diteruskan ke orang lain.");"Kirim lewat WA")']);
    // Status pendaftaran terakhir member ini pada periode yang sedang berjalan.
    tulis['Status Perpanjangan'].push(['=IFERROR(INDEX(FILTER(' + status + ';' + cocok + ');SUMPRODUCT(' + cocok + '));"Belum daftar")']);
  }
  Object.keys(tulis).forEach((k) => {
    const range = sheet.getRange(dari, kolom(k), tulis[k].length, 1);
    if (k === 'Kode') range.setNumberFormat('@').setValues(tulis[k]);
    else range.setFormulas(tulis[k]);
  });
}

/** "+62 812-..." yang diketik atau ditempel dibaca Google Sheets sebagai rumus. Kembalikan menjadi nomor. */
function perbaikiWa_(sheet, judul, baris, jumlah) {
  ['WA Siswa', 'WA Ortu/Wali'].filter((nama) => judul.indexOf(nama) >= 0).forEach((nama) => {
    const range = sheet.getRange(baris, judul.indexOf(nama) + 1, jumlah, 1);
    range.getFormulas().forEach(([rumus], i) => {
      if (/^=[+\d]/.test(rumus)) range.getCell(i + 1, 1).setValue(teks_(rapikanWa_(rumus.slice(1))));
    });
  });
}

// ---------- Dipakai halaman formulir (lewat Api.gs) ----------

/** Link lama hanya menampilkan tombol menuju halaman formulir. */
function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Pendaftaran Nura Education')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Pengaturan formulir, ditambah data member kalau kodenya cocok. */
function ambilFormulir_(kode) {
  const ss = bukaSpreadsheet_();
  const atur = bacaAtur_(ss);
  const member = cariMember_(ss, kode);
  const hasil = {
    buka: atur.buka, periode: atur.periode, jadwal: JADWAL, program: [],
    kodeSalah: Boolean(kode) && !member
  };
  if (!member && (atur.wajibKode || !atur.buka)) {
    // Harga dan nomor rekening tidak dikirim ke orang yang tidak bisa mendaftar.
    hasil.perluKode = atur.wajibKode;
    return hasil;
  }
  const daftar = member || atur.batas ? pendaftar_(ss, atur.periode) : [];
  hasil.program = PROGRAM;
  hasil.pembayaran = atur.pembayaran;
  hasil.tunai = atur.tunai;
  hasil.penuh = kelasPenuh_(daftar, atur.batas);
  if (member) {
    // Nomor WhatsApp disamarkan karena link bisa saja diteruskan ke orang lain.
    hasil.member = Object.assign({}, member, {
      waSiswa: samarkan_(member.waSiswa), waOrtu: samarkan_(member.waOrtu)
    });
    const lama = daftar.filter((r) => milikSiswa_(r, member)).pop();
    if (lama) hasil.terdaftar = ringkas_(lama);
  }
  return hasil;
}

function kirimPendaftaran(d) {
  d = d || {};
  // Tiap pengisian punya ID. Kiriman ulang dengan ID yang sama tidak dicatat dua kali.
  const id = String(d.id || '');
  if (!/^[\w-]{16,64}$/.test(id)) {
    return gagal_('Formulir ini sudah diperbarui. Muat ulang halamannya, lalu isi lagi.');
  }
  const ss = bukaSpreadsheet_();
  const atur = bacaAtur_(ss);
  const member = cariMember_(ss, d.kode);
  if (!atur.buka) return gagal_('Pendaftaran sedang ditutup.');
  if (!member && (d.kode || atur.wajibKode)) {
    return gagal_('Kode member tidak dikenali. Buka formulir lewat link pribadi dari admin.');
  }

  // Nama program dan biaya diambil dari server, bukan dari kiriman browser.
  const program = PROGRAM.find((p) => p.kode === d.program);
  if (!program) return gagal_('Program belum dipilih.');
  if (program.kelas.indexOf(d.kelas) < 0) return gagal_('Pilih kelas yang sesuai dengan program.');
  // Data member dipakai kalau isiannya dikosongkan. Nama member hanya bisa diubah admin.
  const dasar = member || { kode: '', nama: '', sekolah: '', waSiswa: '', namaOrtu: '', waOrtu: '' };
  const siswa = {
    kode: dasar.kode,
    nama: dasar.nama || rapikan_(d.nama),
    sekolah: rapikan_(d.sekolah) || dasar.sekolah,
    waSiswa: rapikanWa_(d.waSiswa) || dasar.waSiswa,
    namaOrtu: rapikan_(d.namaOrtu) || dasar.namaOrtu,
    waOrtu: rapikanWa_(d.waOrtu) || dasar.waOrtu
  };
  const email = rapikan_(d.email);
  if (!member) siswa.kode = kodeDariNama_(ss, siswa);
  if (!siswa.nama) return gagal_('Nama siswa belum diisi.');
  if (!siswa.namaOrtu) return gagal_('Nama orang tua atau wali belum diisi.');
  if (!waSah_(siswa.waSiswa)) return gagal_('Nomor WhatsApp siswa belum benar.');
  if (siswa.waOrtu && !waSah_(siswa.waOrtu)) return gagal_('Nomor WhatsApp orang tua belum benar.');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return gagal_('Alamat email belum benar.');
  if (d.setuju !== true) return gagal_('Centang pernyataan member aktif.');
  if (d.setujuOrtu !== true) return gagal_('Centang persetujuan orang tua atau wali.');

  const cara = d.cara === 'Tunai' ? 'Tunai' : 'Transfer';
  let bukti = null;
  if (cara === 'Tunai') {
    if (!atur.tunai) return gagal_('Pembayaran tunai tidak tersedia. Pilih transfer.');
  } else {
    if (!Object.prototype.hasOwnProperty.call(TIPE_FILE, d.tipeFile) || !d.base64) {
      return gagal_('Unggah bukti pembayaran berupa foto atau PDF.');
    }
    if (d.base64.length > MAKS_BYTE * 4 / 3 + 4) return gagal_('Ukuran bukti pembayaran lebih dari 5 MB.');
    try { bukti = Utilities.base64Decode(d.base64); } catch (err) { bukti = []; }
    if (!isiCocok_(bukti, d.tipeFile)) return gagal_('Bukti pembayaran tidak terbaca. Pilih ulang filenya.');
  }

  let hasil, tautan;
  const gembok = LockService.getScriptLock();
  if (!gembok.tryLock(30000)) return gagal_('Server sedang ramai. Tunggu sebentar, lalu tekan Kirim lagi.');
  try {
    siapkanPendaftaran_(ss); // mengembalikan kolom yang terhapus atau terganti namanya
    const sheet = ss.getSheetByName(NAMA_SHEET.data);
    const semua = bacaTabel_(sheet);
    const kirimanSama = semua.find((r) => r['ID Kirim'] === id);
    if (kirimanSama) return { ok: true, nomor: kirimanSama['No. Pendaftaran'], terdaftar: ringkas_(kirimanSama) };

    const daftar = semua.filter((r) => r['Periode'] === atur.periode && r['Status'] !== 'Ditolak');
    const lama = daftar.find((r) => milikSiswa_(r, siswa));
    if (lama) {
      const sudah = gagal_('Siswa ini sudah terdaftar untuk ' + atur.periode + '. Hubungi admin kalau ada yang perlu diubah.');
      if (member) sudah.terdaftar = ringkas_(lama);
      return sudah;
    }
    if (kelasPenuh_(daftar, atur.batas).indexOf(program.kode + '|' + d.kelas) >= 0) {
      return gagal_(program.pendek + ' untuk ' + d.kelas + ' sudah penuh. Hubungi admin.');
    }
    if (!member && lewatBatas_()) {
      return gagal_('Pendaftaran sedang sangat ramai. Coba lagi satu jam lagi, atau hubungi admin.');
    }

    const nomor = buatNomor_();
    const baris = {
      'Waktu': new Date(), 'No. Pendaftaran': nomor, 'Nama Siswa': teks_(siswa.nama), 'Status': 'Menunggu',
      'Program': program.nama, 'Kelas': d.kelas, 'Cara Bayar': cara, 'Biaya': program.biaya,
      'Bukti Pembayaran': bukti ? simpanBukti_(bukti, d.tipeFile, nomor + ' ' + siswa.nama) : 'Bayar di tempat',
      'WA Siswa': teks_(siswa.waSiswa), 'Nama Ortu/Wali': teks_(siswa.namaOrtu), 'WA Ortu/Wali': teks_(siswa.waOrtu),
      'Asal Sekolah': teks_(siswa.sekolah), 'Kota/Kecamatan': teks_(d.kota), 'Email': teks_(email),
      'Catatan Pendaftar': teks_(d.catatan, 500), 'Periode': teks_(atur.periode), 'Jenis': 'Daftar ulang',
      'Persetujuan Ortu/Wali': 'Disetujui', 'Kode Member': siswa.kode, 'ID Kirim': teks_(id)
    };
    const judul = judul_(sheet);
    sheet.appendRow(judul.map((k) => (k in baris ? baris[k] : '')));
    const nomorBaris = sheet.getLastRow();
    sheet.getRange(nomorBaris, judul.indexOf('Kabari Siswa') + 1).setFormula(rumusKabari_(sheet, judul, nomorBaris));
    SpreadsheetApp.flush();
    hasil = {
      ok: true, nomor: nomor,
      terdaftar: { nomor: nomor, status: 'Menunggu', program: program.nama, kelas: d.kelas, cara: cara }
    };
    tautan = ss.getUrl() + '#gid=' + sheet.getSheetId();
  } finally {
    gembok.releaseLock();
  }
  kabariAdmin_(atur.email, siswa.nama, program, hasil.terdaftar, tautan);
  return hasil;
}

// ---------- Fungsi bantu. Akhiran _ membuatnya tidak bisa dipanggil dari browser. ----------

function bukaSpreadsheet_() {
  return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('ID_SPREADSHEET'));
}

function bacaAtur_(ss) {
  const peta = {};
  ss.getSheetByName(NAMA_SHEET.atur).getDataRange().getDisplayValues()
    .forEach((r) => { peta[r[0].trim()] = String(r[1] || '').trim(); });
  return {
    periode: peta['Periode'] || PERIODE,
    pembayaran: peta['Info Pembayaran'] || '',
    buka: (peta['Status Formulir'] || 'BUKA').toUpperCase() !== 'TUTUP',
    wajibKode: (peta['Wajib Kode Member'] || '').toUpperCase() === 'YA',
    tunai: (peta['Terima Tunai'] || '').toUpperCase() === 'YA',
    batas: Number(peta['Batas Siswa per Kelas']) || 0,
    email: peta['Email Notifikasi'] || ''
  };
}

function cariMember_(ss, kode) {
  const cari = String(kode || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const sheet = ss.getSheetByName(NAMA_SHEET.member);
  if (cari.length !== PANJANG_KODE || !sheet) return null;
  const r = bacaTabel_(sheet).find((b) => b['Kode'] === cari && b['Nama Siswa']);
  if (!r) return null;
  const wa = (nomor) => (waSah_(rapikanWa_(nomor)) ? rapikanWa_(nomor) : '');
  return {
    kode: cari, nama: rapikan_(r['Nama Siswa']), kelas: rapikanKelas_(r['Kelas']),
    sekolah: rapikan_(r['Asal Sekolah']), waSiswa: wa(r['WA Siswa']),
    namaOrtu: rapikan_(r['Nama Ortu/Wali']), waOrtu: wa(r['WA Ortu/Wali'])
  };
}

function pendaftar_(ss, periode) {
  return bacaTabel_(ss.getSheetByName(NAMA_SHEET.data)).filter((r) => r['Periode'] === periode);
}

/** Kodenya sama. Kalau salah satunya tanpa kode, cocokkan nama dan nomor WhatsApp. */
function milikSiswa_(r, siswa) {
  if (siswa.kode && r['Kode Member']) return r['Kode Member'] === siswa.kode;
  return orangSama_(r, siswa);
}

function orangSama_(r, siswa) {
  const polos = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  return Boolean(siswa.waSiswa) && rapikanWa_(r['WA Siswa']) === siswa.waSiswa &&
    polos(r['Nama Siswa']) === polos(siswa.nama);
}

/** Member yang mendaftar lewat link umum tetap tercatat dengan kodenya. */
function kodeDariNama_(ss, siswa) {
  const sheet = ss.getSheetByName(NAMA_SHEET.member);
  const r = sheet && bacaTabel_(sheet).find((b) => orangSama_(b, siswa));
  return r ? r['Kode'] : '';
}

function kelasPenuh_(daftar, batas) {
  const penuh = [];
  if (!batas) return penuh;
  PROGRAM.forEach((p) => p.kelas.forEach((k) => {
    const isi = daftar.filter((r) => r['Program'] === p.nama && r['Kelas'] === k && r['Status'] !== 'Ditolak');
    if (isi.length >= batas) penuh.push(p.kode + '|' + k);
  }));
  return penuh;
}

function ringkas_(r) {
  return {
    nomor: r['No. Pendaftaran'], status: r['Status'], program: r['Program'],
    kelas: r['Kelas'], cara: r['Cara Bayar']
  };
}

/** Pendaftaran tanpa kode member dibatasi per jam. Dipanggil saat gembok dipegang. */
function lewatBatas_() {
  const cache = CacheService.getScriptCache();
  const kunci = 'jam-' + Math.floor(Date.now() / 3600000);
  const jumlah = Number(cache.get(kunci) || 0) + 1;
  cache.put(kunci, String(jumlah), 3600);
  return jumlah > MAKS_PER_JAM;
}

/** Dipanggil saat gembok dipegang, jadi nomornya tidak pernah kembar. */
function buatNomor_() {
  const props = PropertiesService.getScriptProperties();
  const urutan = Number(props.getProperty('URUTAN') || 0) + 1;
  props.setProperty('URUTAN', String(urutan));
  return 'NURA-' + Utilities.formatDate(new Date(), ZONA, 'yyMMdd') + '-' + String(urutan).padStart(3, '0');
}

/** Kode acak yang selalu diawali huruf supaya tidak dibaca sebagai angka. */
function buatKode_() {
  const acak = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid());
  let kode = '';
  for (let i = 0; i < PANJANG_KODE; i++) {
    kode += HURUF_KODE.charAt((acak[i] & 255) % (i ? HURUF_KODE.length : 20));
  }
  return kode;
}

function simpanBukti_(byte, tipe, nama) {
  const namaFile = nama.replace(/[^\p{L}\p{N} .-]/gu, '').slice(0, 80) + '.' + TIPE_FILE[tipe];
  const folder = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('ID_FOLDER'));
  return folder.createFile(Utilities.newBlob(byte, tipe, namaFile)).getUrl();
}

/** Cocokkan isi file dengan jenisnya, supaya file lain tidak ikut tersimpan. */
function isiCocok_(byte, tipe) {
  const teks = (dari, sampai) => Array.from(byte.slice(dari, sampai))
    .map((b) => String.fromCharCode(b & 255)).join('');
  if (tipe === 'application/pdf') return teks(0, 1024).indexOf('%PDF') >= 0;
  if (tipe === 'image/jpeg') return teks(0, 2) === String.fromCharCode(255, 216);
  if (tipe === 'image/png') return teks(1, 4) === 'PNG';
  if (tipe === 'image/webp') return teks(8, 12) === 'WEBP';
  return teks(4, 8) === 'ftyp'; // HEIC dan HEIF
}

/** Pesan WhatsApp siap kirim, muncul setelah admin mengubah status. */
function rumusKabari_(sheet, judul, baris) {
  const sel = (nama) => huruf_(sheet, judul.indexOf(nama) + 1) + baris;
  const status = sel('Status');
  return '=IF(OR(' + status + '="Terverifikasi";' + status + '="Ditolak");' +
    'HYPERLINK("https://wa.me/62"&MID(' + sel('WA Siswa') + ';2;20)&"?text="&ENCODEURL("Halo "&' + sel('Nama Siswa') +
    '&", pendaftaran "&' + sel('No. Pendaftaran') + '&" untuk program "&' + sel('Program') +
    '&IF(' + status + '="Terverifikasi";" sudah diverifikasi. Sampai jumpa di kelas!";' +
    '" belum bisa diverifikasi. Mohon balas pesan ini supaya kami bantu."));"Kabari lewat WA");"")';
}

function kabariAdmin_(email, nama, program, daftar, tautan) {
  if (!email) return;
  try {
    MailApp.sendEmail({
      to: email,
      name: 'Formulir Nura Education',
      subject: 'Pendaftar baru: ' + nama + ', ' + program.pendek,
      body: [
        'Ada pendaftar baru di formulir perpanjangan bimbel.', '',
        'Nomor: ' + daftar.nomor,
        'Nama: ' + nama,
        'Program: ' + program.nama + ', ' + daftar.kelas,
        'Biaya: Rp' + String(program.biaya).replace(/\B(?=(\d{3})+$)/g, '.') + ' (' + daftar.cara + ')', '',
        'Periksa pembayarannya, lalu ubah statusnya di spreadsheet:', tautan
      ].join('\n')
    });
  } catch (err) {
    console.error(err); // pendaftaran tetap tersimpan walau email gagal terkirim
  }
}

function judul_(sheet) {
  const lebar = sheet.getLastColumn();
  return lebar ? sheet.getRange(1, 1, 1, lebar).getDisplayValues()[0].map((s) => s.trim()) : [];
}

/** Tiap baris menjadi objek dengan judul kolom sebagai kuncinya. */
function bacaTabel_(sheet) {
  const isi = sheet.getDataRange().getDisplayValues();
  const judul = isi.shift().map((s) => s.trim());
  return isi.map((r) => {
    const baris = {};
    judul.forEach((k, i) => { baris[k] = r[i].trim(); });
    return baris;
  });
}

function kolomPertama_(sheet) {
  return sheet.getDataRange().getDisplayValues().map((r) => r[0].trim());
}

/** Alamat satu kolom di tab Pendaftaran untuk dipakai di rumus. */
function kolomData_(sheet, nama) {
  const huruf = huruf_(sheet, judul_(sheet).indexOf(nama) + 1);
  return NAMA_SHEET.data + '!$' + huruf + '$2:$' + huruf;
}

function huruf_(sheet, nomor) {
  return sheet.getRange(1, nomor).getA1Notation().replace(/\d/g, '');
}

function hiasJudul_(range, warna) {
  range.setFontWeight('bold').setBackground(warna).setFontColor('#FFFFFF');
}

function aturanPilihan_(isi, bolehLain) {
  return SpreadsheetApp.newDataValidation().requireValueInList(isi, true).setAllowInvalid(bolehLain).build();
}

function rapikan_(s) {
  return String(s || '').replace(/\s+/g, ' ').trim().slice(0, 150);
}

/** Ubah +62/62/8 di depan menjadi 08. Spasi, tanda hubung, dan karakter tak terlihat dibuang. */
function rapikanWa_(nomor) {
  return String(nomor || '').replace(/[\s\p{Pd}\p{Cf}.()]/gu, '').replace(/^\+?62/, '0').replace(/^8/, '08');
}

function waSah_(nomor) {
  return /^08\d{7,11}$/.test(nomor);
}

/** "XII IPA 2", "12", atau "alumni" menjadi pilihan kelas di formulir. */
function rapikanKelas_(kelas) {
  const k = String(kelas || '').toUpperCase().replace(/KELAS|KLS/g, '').trim();
  if (/^(XII(?![A-Z])|12(?!\d))/.test(k)) return 'Kelas 12';
  if (/^(XI(?![A-Z])|11(?!\d))/.test(k)) return 'Kelas 11';
  if (/^(X(?![A-Z])|10(?!\d))/.test(k)) return 'Kelas 10';
  return /LULUS|ALUMNI|GAP/.test(k) ? 'Lulusan SMA' : '';
}

function samarkan_(wa) {
  return wa ? wa.slice(0, 4) + '••••' + wa.slice(-4) : '';
}

/** Tanda petik di depan membuat isian disimpan sebagai teks, bukan rumus. */
function teks_(nilai, maks) {
  const isi = String(nilai || '').trim().slice(0, maks || 150);
  return isi ? "'" + isi : '';
}

function gagal_(pesan) {
  return { ok: false, pesan: pesan };
}
