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
  var MANFAAT = {
    'absen-karyawan':'Absen masuk-pulang karyawan dengan foto realtime, pantauan bos, lembur, dan rekap bulanan.',
    'absen-murid':'Absensi murid per kelas dengan foto hadir realtime dan rekap bulanan per murid.',
    'rekapku':'Rekap pesanan UMKM dari chat, status bayar, dan laporan penjualan.',
    'kasir-warung':'Kasir warung, stok, utang pelanggan, struk, dan tutup kasir harian.',
    'cctv-warga':'Catatan titik dan status kamera CCTV warga dalam satu daftar.',
    'jadwal-ronda':'Jadwal ronda RT dan pengingat giliran jaga warga.',
    'iuran-warga':'Iuran warga per jenis, cicilan dan tunggakan, QRIS RT/RW, kas, dan laporan otomatis bulanan.',
    'posyandu-anak':'Posyandu lengkap: grafik pertumbuhan anak, imunisasi, vitamin, ibu hamil, dan laporan otomatis kader.',
    'jadwal-pengajian':'Jadwal pengajian dan pengingat acara untuk jamaah.',
    'lapor-lampu-jalan':'Laporan lampu jalan rusak dan status tindak lanjutnya.',
    'bank-sampah':'Catatan setoran bank sampah dan saldo warga otomatis.',
    'arisan-warga':'Daftar peserta arisan, iuran, dan giliran penerima.',
    'les-privat-jadwal':'Jadwal les privat dan pengingat untuk orang tua murid.',
    'laundry-kiloan':'Laundry lengkap: nota otomatis, status cucian, kilat, antar-jemput, foto cucian, dan laporan otomatis.',
    'stok-gudang':'Stok gudang lengkap: barcode, opname, rak, nilai stok, kedaluwarsa, kulakan WA, dan laporan otomatis.',
    'warung-makan-menu':'Menu warung makan dan catatan pesanan pembeli.',
    'toko-sembako-stok':'Stok sembako lengkap: barcode, satuan dus-renteng-sachet, harga modal/ecer/grosir, laba otomatis, opname, kedaluwarsa, kulakan WA agen, dan laporan otomatis.',
    'jasa-cuci-ac':'Order cuci/servis/freon/bongkar pasang AC, jadwal teknisi, foto sebelum/sesudah, garansi, pengingat WhatsApp, laporan otomatis.',
    'pengumuman-rw':'Pengumuman warga berkategori dengan foto, penanda hari ini, bagikan WhatsApp, arsip, dan laporan otomatis.'
  };
  window.sewanBagikanAplikasi = function (nama, manfaat, slug) {
    var dasar = 'https://mencedel51-spec.github.io/sewanapp-store/';
    var teks = nama + ' — SewanApp Store\n' + (manfaat || MANFAAT[slug] || 'Aplikasi siap pakai untuk usaha dan warga.') +
      '\nTrial gratis 7 hari, lanjut Rp29.000/bulan bila cocok.' +
      '\nCoba trial: ' + dasar + 'aplikasi/' + slug + '.html' +
      '\nUnduh APK Android: https://github.com/mencedel51-spec/sewanapp-store/releases/download/v1.0.17-apk/' + slug + '.apk' +
      '\nKatalog semua aplikasi: ' + dasar;
    if (window.SewanAndroid && SewanAndroid.shareText) {
      try { SewanAndroid.shareText(nama, teks); return; } catch (e) {}
    }
    if (navigator.share) {
      navigator.share({ title: nama + ' — SewanApp Store', text: teks }).catch(function () {});
      return;
    }
    function salinManual() {
      if (window.sewanAlert) sewanAlert('Salin teks ini untuk dibagikan:\n\n' + teks);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(teks).then(function () {
        if (window.sewanAlert) sewanAlert('Teks bagikan ' + nama + ' sudah disalin. Tempel di WhatsApp atau aplikasi lain.');
      }, salinManual);
    } else salinManual();
  };
  /* Tombol Bagikan otomatis di tiap halaman aplikasi */
  document.addEventListener('DOMContentLoaded', function () {
    var m = location.pathname.match(/\/aplikasi\/([a-z0-9-]+)\.html/);
    if (!m || document.getElementById('sewan-bagikan-aplikasi')) return;
    var slug = m[1];
    var nama = (document.title || slug).split('—')[0].trim();
    var wadah = document.createElement('div');
    wadah.style.cssText = 'max-width:760px;margin:10px auto 0;padding:0 14px;box-sizing:border-box';
    var b = document.createElement('button');
    b.id = 'sewan-bagikan-aplikasi'; b.type = 'button';
    b.textContent = '↗ Bagikan aplikasi ini';
    b.style.cssText = 'width:100%;min-height:48px;padding:12px;border-radius:12px;border:1px solid #006B4F;background:transparent;color:inherit;font-size:16px;font-weight:700;cursor:pointer;box-sizing:border-box;white-space:normal;overflow-wrap:anywhere';
    b.onclick = function () { window.sewanBagikanAplikasi(nama, null, slug); };
    wadah.appendChild(b);
    var header = document.querySelector('header');
    if (header && header.parentNode) header.parentNode.insertBefore(wadah, header.nextSibling);
    else document.body.insertBefore(wadah, document.body.firstChild);
  });

})();
