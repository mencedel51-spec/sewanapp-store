/* SewanApp Store — unduh CSV, cetak, simpan foto.
   Di APK memakai jembatan Android (SewanAndroid) karena window.print()
   dan unduhan blob tidak jalan di WebView. Di browser biasa memakai
   unduhan berkas dan dialog cetak browser. */
(function () {
  'use strict';

  function pasangGayaCetak() {
    if (document.getElementById('sewan-cetak-gaya')) return;
    var s = document.createElement('style');
    s.id = 'sewan-cetak-gaya';
    s.textContent =
      '@media print{button,input,select,textarea{display:none!important}' +
      'body{background:#fff!important}main{max-width:100%!important;padding:0!important}' +
      '.card{box-shadow:none!important;break-inside:avoid}}';
    document.head.appendChild(s);
  }
  if (document.head) pasangGayaCetak();
  else document.addEventListener('DOMContentLoaded', pasangGayaCetak);

  function unduhBlob(blob, namaFile) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = namaFile;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 3000);
  }

  /* CSV: APK -> lembar simpan/bagikan Android. Browser -> unduh berkas.
     navigator.share sengaja tidak dipakai duluan: di WebView ia bisa
     gagal diam-diam sehingga tombol terasa mati. */
  window.sewanUnduhCsv = function (csv, namaFile, judul) {
    if (csv.charCodeAt(0) !== 0xFEFF) csv = '\ufeff' + csv;
    if (window.SewanAndroid && SewanAndroid.saveCsv) {
      try { SewanAndroid.saveCsv(namaFile, csv); return; }
      catch (e) { if (window.sewanAlert) sewanAlert('CSV gagal disiapkan di aplikasi ini. Coba ketuk lagi, atau buka lewat browser.'); return; }
    }
    try {
      unduhBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), namaFile);
    } catch (e) {
      if (window.sewanAlert) sewanAlert('CSV tidak bisa diunduh di browser ini. Coba buka lewat aplikasi SewanApp Store.');
    }
  };

  /* Cetak: APK -> layanan cetak Android. Browser -> dialog cetak. */
  window.sewanCetak = function (judul) {
    if (window.SewanAndroid && SewanAndroid.printPage) {
      try { SewanAndroid.printPage(judul || document.title || 'Rekap SewanApp Store'); return; }
      catch (e) { if (window.sewanAlert) sewanAlert('Cetak tidak tersedia di HP ini. Unduh rekap CSV saja.'); return; }
    }
    try { window.print(); }
    catch (e) { if (window.sewanAlert) sewanAlert('Cetak tidak tersedia di browser ini. Unduh rekap CSV saja.'); }
  };

  /* Simpan foto absen ke HP/galeri. dataUrl JPEG dari foto-absen.js. */
  window.sewanSimpanFoto = function (dataUrl, namaFile) {
    if (!dataUrl) return;
    if (window.SewanAndroid && SewanAndroid.saveImage) {
      var base64 = String(dataUrl).split(',')[1] || '';
      SewanAndroid.saveImage(namaFile, base64);
      return;
    }
    try {
      var bagian = String(dataUrl).split(',');
      var mime = (bagian[0].match(/:(.*?);/) || [])[1] || 'image/jpeg';
      var bin = atob(bagian[1] || '');
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      unduhBlob(new Blob([bytes], { type: mime }), namaFile);
      if (window.sewanAlert) sewanAlert('Foto disimpan ke folder unduhan HP ini.');
    } catch (e) {
      if (window.sewanAlert) sewanAlert('Foto tidak bisa disimpan di browser ini. Ketuk foto untuk memperbesar, lalu tangkap layar.');
    }
  };
})();
