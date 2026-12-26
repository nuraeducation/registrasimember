/**
 * Penerima data untuk halaman formulir di GitHub Pages.
 * Isi permintaan berupa JSON: { aksi: 'pengaturan', kode } atau { aksi: 'daftar', data: {...} }.
 * Pemeriksaan isian dilakukan oleh kirimPendaftaran di file kode utama.
 */
function doPost(e) {
  let hasil;
  try {
    const minta = JSON.parse(e.postData.contents);
    if (minta.aksi === 'pengaturan') {
      hasil = ambilFormulir_(minta.kode);
    } else if (minta.aksi === 'daftar') {
      hasil = kirimPendaftaran(minta.data);
    } else {
      hasil = gagal_('Permintaan tidak dikenal.');
    }
  } catch (err) {
    console.error(err);
    hasil = gagal_('Server belum bisa memproses. Tunggu sebentar, lalu coba lagi.');
  }
  return ContentService.createTextOutput(JSON.stringify(hasil))
    .setMimeType(ContentService.MimeType.JSON);
}
