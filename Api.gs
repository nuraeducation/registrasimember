/**
 * Penerima data untuk halaman formulir di GitHub Pages.
 * Isi permintaan berupa JSON: { aksi: 'pengaturan' } atau { aksi: 'daftar', data: {...} }.
 * Pemeriksaan isian tetap dilakukan oleh kirimPendaftaran di file kode utama.
 */
function doPost(e) {
  let hasil;
  try {
    const minta = JSON.parse(e.postData.contents);
    if (minta.aksi === 'pengaturan') {
      hasil = bacaPengaturan_();
    } else if (minta.aksi === 'daftar') {
      hasil = kirimPendaftaran(minta.data);
    } else {
      hasil = gagal_('Permintaan tidak dikenal.');
    }
  } catch (err) {
    console.error(err);
    hasil = gagal_('Pendaftaran belum tersimpan. Coba kirim lagi sebentar.');
  }
  return ContentService.createTextOutput(JSON.stringify(hasil))
    .setMimeType(ContentService.MimeType.JSON);
}
