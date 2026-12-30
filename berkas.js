/* SewanApp Store — unduh CSV, cetak, simpan foto.
   Di APK memakai jembatan Android (SewanAndroid) karena window.print()
   dan unduhan blob tidak jalan di WebView. Di browser biasa memakai
   unduhan berkas dan dialog cetak browser. */
(function () {
  'use strict';

  /* SATU-SATUNYA tempat menaikkan versi katalog/APK.
     Parent: ubah angka ini saja (mis. '1.0.19'), lalu katalog, tautan APK,
     dan teks bagikan ikut berubah. Nama rilis GitHub mengikuti pola v<versi>-apk. */
  window.SEWAN_VERSI_APK = '1.0.33';
  window.SEWAN_SITUS = 'https://sewanapp-store.pages.dev/';
  window.sewanUrlApk = function (slug) {
    if (slug === 'hitung-bep') {
      return '/unduh/konsultan-seller';
    }
    return 'https://github.com/mencedel51-spec/sewanapp-store/releases/download/v' +
      window.SEWAN_VERSI_APK + '-apk/' + slug + '.apk';
  };
  window.sewanUrlTutorial = function (slug) {
    return window.SEWAN_SITUS + 'tutorial.html' + (slug ? '#' + slug : '');
  };

  /* WhatsApp: dengan nomor -> wa.me/62..., tanpa nomor -> api.whatsapp.com/send.
     wa.me/?text=... (tanpa nomor) tidak membuka pemilih kontak, jadi jangan dipakai. */
  window.sewanNomorWa = function (nomor) {
    var n = String(nomor == null ? '' : nomor).replace(/\D/g, '');
    if (n.indexOf('0') === 0) n = '62' + n.slice(1);
    else if (n && n.indexOf('62') !== 0) n = '62' + n;
    return n;
  };
  window.sewanUrlWa = function (nomor, teks) {
    var n = window.sewanNomorWa(nomor);
    var q = teks ? '?text=' + encodeURIComponent(teks) : '';
    return n ? 'https://wa.me/' + n + q
             : 'https://api.whatsapp.com/send' + q;
  };
  window.sewanBukaWa = function (nomor, teks) {
    window.open(window.sewanUrlWa(nomor, teks), '_blank');
  };
  /* Perbaiki tautan WA lama dari halaman aplikasi tanpa mengedit tiap HTML:
     wa.me/?text=... -> api.whatsapp.com/send?text=... ; wa.me/08... -> wa.me/628... */
  function perbaikiUrlWa(url) {
    if (typeof url !== 'string') return url;
    var m = url.match(/^https:\/\/wa\.me\/(\d*)(\?.*)?$/);
    if (!m) return url;
    var nomor = window.sewanNomorWa(m[1] || '');
    var q = m[2] || '';
    return nomor ? 'https://wa.me/' + nomor + q
                 : 'https://api.whatsapp.com/send' + q;
  }
  var bukaAsli = window.open;
  window.open = function (url, target, fitur) {
    return bukaAsli.call(window, perbaikiUrlWa(url), target, fitur);
  };
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (a) { var baru = perbaikiUrlWa(a.getAttribute('href')); if (baru !== a.getAttribute('href')) a.setAttribute('href', baru); }
  }, true);

  function pasangGayaCetak() {
    if (document.getElementById('sewan-cetak-gaya')) return;
    var s = document.createElement('style');
    s.id = 'sewan-cetak-gaya';
    s.textContent =
      '#sewan-area-cetak{display:none}' +
      '@media print{' +
      /* Cetak HANYA struk/laporan/nota yang disiapkan sewanCetak(),
         bukan seluruh halaman aplikasi. */
      'body.sewan-cetak-aktif>*:not(#sewan-area-cetak){display:none!important}' +
      'body.sewan-cetak-aktif #sewan-area-cetak{display:block!important;background:#fff;color:#000;' +
      'font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;font-size:14px;line-height:1.5;padding:8px}' +
      '#sewan-area-cetak h1,#sewan-area-cetak h2,#sewan-area-cetak h3{color:#000;margin:0 0 8px}' +
      '#sewan-area-cetak pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;margin:0}' +
      '#sewan-area-cetak table{width:100%;border-collapse:collapse}' +
      '#sewan-area-cetak td,#sewan-area-cetak th{border-bottom:1px solid #ccc;padding:6px;text-align:left;overflow-wrap:anywhere}' +
      '#sewan-area-cetak img{max-width:100%}' +
      /* Cadangan bila cetak dipicu di luar sewanCetak(): sembunyikan kontrol. */
      'button,input,select,textarea,nav,header,.sewan-dialog-latar,#sewan-bagikan-aplikasi,#sewan-tutorial-aplikasi{display:none!important}' +
      'body{background:#fff!important}main{max-width:100%!important;padding:0!important}' +
      '.card{box-shadow:none!important;break-inside:avoid}}';
    (document.head || document.documentElement).appendChild(s);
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

  /* Cetak HANYA struk/laporan/nota.
     Urutan: area khusus yang cocok dengan judul (struk/nota/laporan/rekap),
     lalu area laporan/struk terlihat mana pun, terakhir ringkasan kartu
     terlihat tanpa formulir/kontrol. Hasilnya disalin ke #sewan-area-cetak
     dan CSS cetak menyembunyikan semua isi halaman lain, termasuk di APK
     (printPage mencetak halaman yang sama dengan CSS @media print). */
  function terlihat(el) {
    if (!el) return false;
    var r = el.getBoundingClientRect();
    return (r.width > 0 || r.height > 0) && getComputedStyle(el).display !== 'none' &&
      getComputedStyle(el).visibility !== 'hidden';
  }
  function adaIsi(el) { return !!el && String(el.textContent || '').trim().length > 0; }
  function cariAreaCetak(judul) {
    var j = String(judul || '').toLowerCase();
    var struk = ['#strukCetak', '#areaCetak', '#notaTeks', '#strukTeks', '#notaCard', '#strukCard'];
    var laporan = ['#laporanTeks', '#isiLaporan', '#isiLaporanOtomatis', '#laporanCard',
      '#laporanOtomatis', '#rekapBulanan', '#rekapHarian', '#laporan', '#tab-laporan'];
    var urutan;
    if (/struk|nota|label|qr menu/.test(j)) urutan = struk.concat(laporan);
    else if (/laporan|rekap|riwayat|pantau|kegiatan|rencana/.test(j)) urutan = laporan.concat(struk);
    else urutan = struk.concat(laporan);
    var i, el;
    for (i = 0; i < urutan.length; i++) {
      el = document.querySelector(urutan[i]);
      /* Area tersembunyi khusus cetak (#strukCetak/#areaCetak) boleh dipakai
         walau tidak terlihat, asal sudah diisi teks struknya. */
      if (adaIsi(el) && (terlihat(el) || urutan[i] === '#strukCetak' || urutan[i] === '#areaCetak')) return el;
    }
    var pre = document.querySelectorAll('pre.laporan, pre');
    for (i = 0; i < pre.length; i++) if (adaIsi(pre[i]) && terlihat(pre[i])) return pre[i];
    /* Kartu terlihat yang judulnya cocok dengan judul cetak. */
    var kartu = document.querySelectorAll('section.card, .card');
    for (i = 0; i < kartu.length; i++) {
      if (!terlihat(kartu[i]) || !adaIsi(kartu[i])) continue;
      var h = kartu[i].querySelector('h2,h3');
      var ht = h ? h.textContent.toLowerCase() : '';
      if (ht && j && (j.indexOf(ht.split('—')[0].trim()) >= 0 || /laporan|rekap/.test(ht) && /laporan|rekap/.test(j))) return kartu[i];
    }
    return null;
  }
  function siapkanAreaCetak(judul) {
    pasangGayaCetak();
    var lama = document.getElementById('sewan-area-cetak');
    if (lama) lama.remove();
    var area = document.createElement('div');
    area.id = 'sewan-area-cetak';
    var sumber = cariAreaCetak(judul);
    var judulTeks = judul || document.title || 'Rekap SewanApp Store';
    if (sumber) {
      var salinan = sumber.cloneNode(true);
      salinan.removeAttribute('id');
      salinan.style.display = 'block';
      salinan.querySelectorAll('button,input,select,textarea,script').forEach(function (x) { x.remove(); });
      if (String(salinan.textContent).indexOf(judulTeks) < 0) {
        var h = document.createElement('h2'); h.textContent = judulTeks; area.appendChild(h);
      }
      area.appendChild(salinan);
    } else {
      /* Cadangan masuk akal: kartu terlihat yang bukan formulir/akun,
         tanpa tombol dan isian. Bukan seluruh halaman mentah. */
      var h2 = document.createElement('h2'); h2.textContent = judulTeks; area.appendChild(h2);
      var dipakai = 0;
      document.querySelectorAll('main section.card, main .card').forEach(function (k) {
        if (!terlihat(k) || !adaIsi(k)) return;
        if (k.querySelector('#syncStatus, #syncForm, #formulir')) return;
        if (k.querySelector('input, select, textarea')) return;
        var c = k.cloneNode(true);
        c.removeAttribute('id');
        c.querySelectorAll('button,script').forEach(function (x) { x.remove(); });
        area.appendChild(c); dipakai++;
      });
      if (!dipakai) {
        var p = document.createElement('p');
        p.textContent = 'Belum ada struk/laporan yang bisa dicetak. Buka struk, nota, atau laporan dulu, lalu ketuk Cetak lagi.';
        area.appendChild(p);
      }
    }
    document.body.appendChild(area);
    return area;
  }
  window.sewanCetak = function (judul) {
    var judulTeks = judul || document.title || 'Rekap SewanApp Store';
    var area;
    try { area = siapkanAreaCetak(judulTeks); } catch (e) { area = null; }
    if (area) document.body.classList.add('sewan-cetak-aktif');
    function bersih() {
      document.body.classList.remove('sewan-cetak-aktif');
      var a = document.getElementById('sewan-area-cetak'); if (a) a.remove();
      window.removeEventListener('afterprint', bersih);
    }
    window.addEventListener('afterprint', bersih);
    /* APK tidak selalu memicu afterprint; bersihkan sesudah jeda aman. */
    setTimeout(bersih, 4000);
    if (window.SewanAndroid && SewanAndroid.printPage) {
      try { SewanAndroid.printPage(judulTeks); return; }
      catch (e) { bersih(); if (window.sewanAlert) sewanAlert('Cetak tidak tersedia di HP ini. Unduh rekap CSV saja.'); return; }
    }
    try { window.print(); }
    catch (e) { bersih(); if (window.sewanAlert) sewanAlert('Cetak tidak tersedia di browser ini. Unduh rekap CSV saja.'); }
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
    'pengumuman-rw':'Pengumuman warga berkategori dengan foto, penanda hari ini, bagikan WhatsApp, arsip, dan laporan otomatis.',
    'hitung-bep':'Untuk seller Shopee/TikTok: hitung harus jual berapa biar tidak rugi setelah modal barang, potongan Shopee/TikTok, iklan, dan barang kembali.'
  };
  window.sewanBagikanAplikasi = function (nama, manfaat, slug) {
    var dasar = window.SEWAN_SITUS;
    var teks = nama + ' — SewanApp Store\n' + (manfaat || MANFAAT[slug] || 'Aplikasi siap pakai untuk usaha dan warga.') +
      (slug === 'hitung-bep' ? '\nTrial gratis 5x pakai tanpa daftar, lanjut Rp19.000/bulan sepuasnya atau Rp99.000 selamanya bila cocok.' : '\nTrial gratis 7 hari, lanjut Rp29.000/bulan bila cocok.') +
      '\nCoba trial: ' + dasar + 'aplikasi/' + slug + '.html' +
      '\nUnduh APK Android (versi ' + window.SEWAN_VERSI_APK + '): ' + window.sewanUrlApk(slug) +
      '\nTutorial cara pakai: ' + window.sewanUrlTutorial(slug) +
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
  /* Tombol Bagikan + Tutorial/Bantuan otomatis di tiap aplikasi katalog.
     Slug diambil dari URL, jadi HTML aplikasi tidak perlu diubah satu-satu. */
  var SLUG_KATALOG = ['absen-karyawan', 'absen-murid', 'rekapku', 'kasir-warung',
    'cctv-warga', 'iuran-warga', 'posyandu-anak', 'arisan-warga', 'laundry-kiloan',
    'stok-gudang', 'warung-makan-menu', 'toko-sembako-stok', 'pengumuman-rw', 'hitung-bep'];
  document.addEventListener('DOMContentLoaded', function () {
    var m = location.pathname.match(/\/aplikasi\/([a-z0-9-]+)\.html/);
    if (!m || SLUG_KATALOG.indexOf(m[1]) < 0) return;
    if (document.getElementById('sewan-bagikan-aplikasi')) return;
    var slug = m[1];
    var nama = (document.title || slug).split('—')[0].trim();
    var wadah = document.createElement('div');
    wadah.id = 'sewan-menu-aplikasi';
    wadah.style.cssText = 'max-width:760px;margin:10px auto 0;padding:0 14px;box-sizing:border-box;display:flex;gap:8px;flex-wrap:wrap';
    var gaya = 'flex:1 1 150px;min-height:48px;padding:12px;border-radius:12px;border:1px solid #006B4F;background:transparent;color:inherit;font-size:16px;font-weight:700;cursor:pointer;box-sizing:border-box;white-space:normal;overflow-wrap:anywhere;text-align:center;text-decoration:none;display:flex;align-items:center;justify-content:center';
    var b = document.createElement('button');
    b.id = 'sewan-bagikan-aplikasi'; b.type = 'button';
    b.textContent = '↗ Bagikan aplikasi ini';
    b.style.cssText = gaya;
    b.onclick = function () { window.sewanBagikanAplikasi(nama, null, slug); };
    var t = document.createElement('a');
    t.id = 'sewan-tutorial-aplikasi';
    t.href = '../tutorial.html#' + slug;
    t.textContent = '? Tutorial / Bantuan';
    t.style.cssText = gaya;
    wadah.appendChild(b);
    wadah.appendChild(t);
    var header = document.querySelector('header');
    if (header && header.parentNode) header.parentNode.insertBefore(wadah, header.nextSibling);
    else document.body.insertBefore(wadah, document.body.firstChild);
  });

})();
