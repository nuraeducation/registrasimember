/**
 * Formulir Pendaftaran Nura Education (khusus member aktif)
 *
 * Cara pasang:
 * 1. Buka project Apps Script (dari spreadsheet atau berdiri sendiri).
 * 2. Ganti isi Code.gs dengan file ini. Tambah file HTML bernama "Index"
 *    dan tempel isi Index.html.
 * 3. Pilih fungsi "setup", klik Run, lalu izinkan akses. Alamat
 *    spreadsheet muncul di log eksekusi.
 * 4. Isi "Info Pembayaran" di sheet "Pengaturan".
 * 5. Deploy > New deployment > Web app.
 *    Execute as: Me. Who has access: Anyone.
 *
 * Kalau kode diubah: Deploy > Manage deployments > ikon pensil >
 * Version: New version > Deploy (link tetap sama).
 * Kalau kolom di KOLOM bertambah, jalankan "setup" sekali lagi.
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
const PERIODE = 'Januari 2027'; // dipakai kalau "Periode" di sheet Pengaturan kosong
const JADWAL = '3 kali sepekan, pukul 19.00–20.30 WITA';
const ADMIN = [
  { nama: 'Admin 1', nomor: '0819-1564-3900' },
  { nama: 'Admin 2', nomor: '0877-4798-8788' }
];

const NAMA_SHEET = { data: 'Pendaftaran', program: 'Program', atur: 'Pengaturan' };
// Kolom baru selalu ditambah di kanan supaya data lama tidak bergeser.
const KOLOM = [
  'Waktu', 'No. Pendaftaran', 'Jenis', 'Program', 'Nama Siswa', 'Asal Sekolah',
  'Kelas', 'WA Siswa', 'Nama Ortu/Wali', 'WA Ortu/Wali', 'Bukti Pembayaran',
  'Status', 'Catatan Admin',
  'Biaya', 'Kota/Kecamatan', 'Email', 'Catatan Pendaftar', 'Periode'
];
const KOLOM_AWAL = 13; // jumlah kolom versi pertama
const WARNA_STATUS = { Menunggu: '#FFF1B8', Terverifikasi: '#CDEFD9', Ditolak: '#F8D0CC' };
const ZONA = 'Asia/Makassar'; // WITA; ganti kalau berbeda
const MAKS_BYTE = 5 * 1024 * 1024;
const TIPE_FILE = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp',
  'image/heic': 'heic', 'image/heif': 'heif', 'application/pdf': 'pdf'
};

/** Jalankan sekali dari editor. Aman dijalankan ulang. */
function setup() {
  const props = PropertiesService.getScriptProperties();
  const idLama = props.getProperty('ID_SPREADSHEET');
  // Pakai spreadsheet induk. Project yang berdiri sendiri dibuatkan spreadsheet baru.
  const ss = SpreadsheetApp.getActiveSpreadsheet()
    || (idLama ? SpreadsheetApp.openById(idLama) : SpreadsheetApp.create('Pendaftaran Nura Education'));
  props.setProperty('ID_SPREADSHEET', ss.getId());
  ss.setSpreadsheetTimeZone(ZONA);

  const data = ss.getSheetByName(NAMA_SHEET.data) || ss.insertSheet(NAMA_SHEET.data);
  const sheetBaru = data.getLastRow() === 0;
  const judul = data.getRange(1, 1, 1, KOLOM.length).getValues()[0];
  const bentrok = KOLOM.findIndex((nama, i) => i >= KOLOM_AWAL && judul[i] && judul[i] !== nama);
  if (bentrok >= 0) {
    throw new Error('Kolom "' + judul[bentrok] + '" menempati tempat kolom baru. ' +
      'Pindahkan ke paling kanan, lalu jalankan setup lagi.');
  }
  data.getRange(1, 1, 1, KOLOM.length).setValues([KOLOM])
    .setFontWeight('bold').setBackground('#1B1F5E').setFontColor('#FFFFFF');
  const baris = data.getMaxRows() - 1;
  data.getRange(2, KOLOM.indexOf('Biaya') + 1, baris, 1).setNumberFormat('"Rp"#,##0');
  if (sheetBaru) {
    data.setFrozenRows(1);
    const kolomStatus = data.getRange(2, KOLOM.indexOf('Status') + 1, baris, 1);
    kolomStatus.setDataValidation(SpreadsheetApp.newDataValidation()
      .requireValueInList(Object.keys(WARNA_STATUS), true).build());
    data.setConditionalFormatRules(Object.keys(WARNA_STATUS).map((status) =>
      SpreadsheetApp.newConditionalFormatRule()
        .whenTextEqualTo(status).setBackground(WARNA_STATUS[status])
        .setRanges([kolomStatus]).build()));
    data.getRange(2, 1, baris, 1).setNumberFormat('dd/MM/yyyy HH:mm');
  }

  // Sheet "Program" dari versi lama tidak dipakai lagi.
  const sheetLama = ss.getSheetByName(NAMA_SHEET.program);
  if (sheetLama && sheetLama.getLastRow() <= 1) {
    sheetLama.getRange('A1').setNote('')
      .setValue('Tidak dipakai lagi. Daftar program dan harga ada di Code.gs.');
  }

  if (!ss.getSheetByName(NAMA_SHEET.atur)) {
    const atur = ss.insertSheet(NAMA_SHEET.atur);
    atur.getRange('A1:B3').setValues([
      ['Periode', ''],
      ['Info Pembayaran', ''],
      ['Status Formulir', 'BUKA']
    ]);
    atur.getRange('A1:A3').setFontWeight('bold');
    atur.getRange('B1').setNote('Kalau kosong, formulir menulis ' + PERIODE + '.');
    atur.getRange('B2').setWrap(true)
      .setNote('Tulis nominal dan rekening/e-wallet tujuan. Alt+Enter untuk baris baru.');
    atur.getRange('B3').setDataValidation(SpreadsheetApp.newDataValidation()
      .requireValueInList(['BUKA', 'TUTUP'], true).build());
    atur.setColumnWidth(1, 160);
    atur.setColumnWidth(2, 420);
  }

  if (!props.getProperty('ID_FOLDER')) {
    const folder = DriveApp.createFolder('Bukti Pembayaran Nura Education');
    props.setProperty('ID_FOLDER', folder.getId());
  }
  Logger.log('Spreadsheet: ' + ss.getUrl());
}

function doGet() {
  if (!PropertiesService.getScriptProperties().getProperty('ID_SPREADSHEET')) {
    return HtmlService.createHtmlOutput(
      'Formulir belum disiapkan. Jalankan fungsi <b>setup</b> di editor Apps Script.');
  }
  const halaman = HtmlService.createTemplateFromFile('Index');
  halaman.configJson = JSON.stringify(bacaPengaturan_()).replace(/</g, '\\u003c');
  return halaman.evaluate()
    .setTitle('Pendaftaran Nura Education')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Dipanggil dari formulir. */
function kirimPendaftaran(d) {
  const atur = bacaPengaturan_();
  if (!atur.buka) return gagal_('Pendaftaran sedang ditutup.');
  d = d || {};

  const jenis = String(d.jenis || '');
  if (jenis !== 'Daftar ulang' && jenis !== 'Program baru') {
    return gagal_('Pilih jenis pendaftaran.');
  }
  // Nama program dan biaya diambil dari server, bukan dari kiriman browser.
  const program = PROGRAM.find((p) => p.kode === d.program);
  if (!program) return gagal_('Program belum dipilih.');
  if (program.kelas.indexOf(d.kelas) < 0) return gagal_('Pilih kelas yang sesuai dengan program.');
  const wajib = { nama: 'Nama siswa', namaOrtu: 'Nama orang tua/wali' };
  for (const kunci in wajib) {
    if (!String(d[kunci] || '').trim()) return gagal_(wajib[kunci] + ' belum diisi.');
  }
  const waSiswa = rapikanWa_(d.waSiswa);
  const waOrtu = rapikanWa_(d.waOrtu);
  const email = String(d.email || '').trim();
  if (!/^08\d{7,11}$/.test(waSiswa)) return gagal_('Nomor WhatsApp siswa belum benar.');
  if (waOrtu && !/^08\d{7,11}$/.test(waOrtu)) return gagal_('Nomor WhatsApp orang tua belum benar.');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return gagal_('Alamat email belum benar.');
  if (d.setuju !== true) return gagal_('Centang pernyataan member aktif.');

  if (!Object.prototype.hasOwnProperty.call(TIPE_FILE, d.tipeFile) || !d.base64) {
    return gagal_('Unggah bukti pembayaran berupa foto atau PDF.');
  }
  if (d.base64.length > MAKS_BYTE * 4 / 3 + 4) return gagal_('Ukuran bukti pembayaran lebih dari 5 MB.');

  const nomor = buatNomor_();
  const namaAman = String(d.nama).replace(/[^\p{L}\p{N} .-]/gu, '').trim().slice(0, 60);
  const blob = Utilities.newBlob(
    Utilities.base64Decode(d.base64), d.tipeFile,
    nomor + ' ' + namaAman + '.' + TIPE_FILE[d.tipeFile]);
  const idFolder = PropertiesService.getScriptProperties().getProperty('ID_FOLDER');
  const berkas = DriveApp.getFolderById(idFolder).createFile(blob);

  bukaSheet_(NAMA_SHEET.data).appendRow([
    new Date(), nomor, jenis, program.nama, teks_(d.nama), teks_(d.sekolah), d.kelas,
    teks_(waSiswa), teks_(d.namaOrtu), teks_(waOrtu), berkas.getUrl(), 'Menunggu', '',
    program.biaya, teks_(d.kota), teks_(email), teks_(d.catatan, 500), teks_(atur.periode)
  ]);
  return { ok: true, nomor: nomor };
}

// Fungsi berakhiran _ tidak bisa dipanggil dari browser.

function bukaSheet_(nama) {
  const id = PropertiesService.getScriptProperties().getProperty('ID_SPREADSHEET');
  return SpreadsheetApp.openById(id).getSheetByName(nama);
}

function bacaPengaturan_() {
  const peta = {};
  bukaSheet_(NAMA_SHEET.atur).getDataRange().getDisplayValues()
    .forEach((r) => { peta[r[0].trim()] = String(r[1] || '').trim(); });
  return {
    periode: peta['Periode'] || PERIODE,
    pembayaran: peta['Info Pembayaran'] || '',
    buka: (peta['Status Formulir'] || 'BUKA').toUpperCase() !== 'TUTUP',
    program: PROGRAM,
    jadwal: JADWAL,
    admin: ADMIN
  };
}

function buatNomor_() {
  const gembok = LockService.getScriptLock();
  gembok.waitLock(30000);
  try {
    const props = PropertiesService.getScriptProperties();
    const urutan = Number(props.getProperty('URUTAN') || 0) + 1;
    props.setProperty('URUTAN', String(urutan));
    const tanggal = Utilities.formatDate(new Date(), ZONA, 'yyMMdd');
    return 'NURA-' + tanggal + '-' + String(urutan).padStart(3, '0');
  } finally {
    gembok.releaseLock();
  }
}

/** Ubah +62/62 menjadi 0 dan buang spasi atau tanda hubung. */
function rapikanWa_(nomor) {
  return String(nomor || '').replace(/[\s\-.()]/g, '').replace(/^\+?62/, '0');
}

/** Tanda petik di depan membuat isian disimpan sebagai teks, bukan rumus. */
function teks_(nilai, maks) {
  const isi = String(nilai || '').trim().slice(0, maks || 150);
  return isi ? "'" + isi : '';
}

function gagal_(pesan) {
  return { ok: false, pesan: pesan };
}
