/* Absen foto realtime SewanApp Store: kamera HP, cap waktu, kompres.
   Foto dikembalikan sebagai data URL JPEG kecil untuk disimpan bersama
   catatan absensi dan tersinkron lewat akun pengguna (RLS app_data). */
window.AbsenFoto = (function () {
  var stream = null, overlay = null;

  function tutup() {
    if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
    if (overlay) { overlay.remove(); overlay = null; }
  }

  function capWaktu() {
    var d = new Date();
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) +
      ' ' + String(d.getHours()).padStart(2, '0') + ':' +
      String(d.getMinutes()).padStart(2, '0') + ':' +
      String(d.getSeconds()).padStart(2, '0');
  }

  function prosesSumber(sumber, lebarAsli, tinggiAsli, label, cb, profil) {
    var maks = profil ? 420 : 720, skala = Math.min(1, maks / Math.max(lebarAsli, tinggiAsli));
    var w = Math.max(1, Math.round(lebarAsli * skala));
    var h = Math.max(1, Math.round(tinggiAsli * skala));
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d');
    x.drawImage(sumber, 0, 0, w, h);
    var teks = profil ? label : label + ' · ' + capWaktu();
    if (!profil) {
      var tinggiBar = Math.max(34, Math.round(h * 0.09));
      x.fillStyle = 'rgba(0,60,44,.88)'; x.fillRect(0, h - tinggiBar, w, tinggiBar);
      x.fillStyle = '#fff'; x.font = 'bold ' + Math.max(15, Math.round(w / 26)) + 'px system-ui,sans-serif';
      x.textBaseline = 'middle';
      x.fillText(teks, 12, h - tinggiBar / 2, w - 24);
    }
    var data = c.toDataURL('image/jpeg', 0.72);
    tutup();
    cb({ data: data, waktu: new Date().toISOString(), label: teks });
  }

  function ambil(judul, label, cb, profil) {
    tutup();
    overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(10,25,20,.94);z-index:200;display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box';
    overlay.innerHTML =
      '<div style="background:var(--card,#fff);color:var(--d,#172A35);border-radius:16px;padding:16px;width:100%;max-width:460px;max-height:94vh;overflow:auto;box-sizing:border-box">' +
      '<h2 style="margin:0 0 6px;font-size:19px"></h2>' +
      profil ? '<p class="muted" style="margin:0 0 10px">Foto profil tampil di daftar nama, detail, dan pantauan bos. Foto hanya tersinkron ke akun yang login.</p>' : '<p class="muted" style="margin:0 0 10px">Foto diberi cap tanggal dan jam saat diambil, lalu tersimpan bersama catatan absensi. Foto hanya tersinkron ke akun yang login.</p>' +
      '<video playsinline autoplay muted style="width:100%;border-radius:12px;background:#000;display:none"></video>' +
      '<p id="fotoPesan" class="muted">Meminta izin kamera…</p>' +
      '<div class="row" style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<button id="fotoJepret" style="flex:1 1 140px" disabled>Ambil foto</button>' +
      '<button id="fotoGaleri" class="alt" style="flex:1 1 140px"></button>' +
      '<button id="fotoBatal" class="alt" style="flex:1 1 140px">Batal</button></div>' +
      '<input id="fotoFile" type="file" accept="image/*" style="display:none"></div>';
    overlay.querySelector('h2').textContent = judul;
    overlay.querySelector('#fotoGaleri').textContent = profil ? 'Pilih foto profil dari galeri' : 'Pilih foto absensi dari galeri';
    overlay.querySelector('#fotoFile').setAttribute('aria-label', profil ? 'Pilih foto profil dari galeri' : 'Pilih foto absensi dari galeri');
    document.body.appendChild(overlay);
    var video = overlay.querySelector('video');
    var pesan = overlay.querySelector('#fotoPesan');
    var jepret = overlay.querySelector('#fotoJepret');
    var file = overlay.querySelector('#fotoFile');

    overlay.querySelector('#fotoBatal').onclick = tutup;
    overlay.querySelector('#fotoGaleri').onclick = function () { file.click(); };
    file.onchange = function () {
      var f = file.files && file.files[0]; if (!f) return;
      var img = new Image();
      img.onload = function () { prosesSumber(img, img.naturalWidth, img.naturalHeight, label, cb, profil); URL.revokeObjectURL(img.src); };
      img.onerror = function () { pesan.textContent = 'Foto dari galeri tidak bisa dibaca. Coba foto lain.'; };
      img.src = URL.createObjectURL(f);
    };
    jepret.onclick = function () {
      if (video.videoWidth) prosesSumber(video, video.videoWidth, video.videoHeight, label, cb, profil);
    };

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      pesan.textContent = 'Kamera langsung tidak tersedia di browser ini. Pakai tombol Pilih foto dari galeri.';
      return;
    }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
      .then(function (s) {
        if (!overlay) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
        stream = s; video.srcObject = s; video.style.display = 'block';
        pesan.textContent = 'Kamera siap. Posisikan wajah, lalu ketuk Ambil foto.';
        jepret.disabled = false;
      })
      .catch(function () {
        pesan.textContent = 'Izin kamera ditolak atau kamera tidak tersedia. Izinkan kamera di pengaturan browser/aplikasi, atau pakai tombol Pilih foto dari galeri.';
      });
  }

  function lihat(data, judul) {
    tutup();
    overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(10,25,20,.94);z-index:200;display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box';
    overlay.innerHTML = '<div style="width:100%;max-width:560px;text-align:center">' +
      '<p style="color:#fff;font-weight:700"></p>' +
      '<img alt="Foto absensi" style="width:100%;border-radius:14px">' +
      '<div style="margin-top:12px"><button id="fotoTutup">Tutup</button></div></div>';
    overlay.querySelector('p').textContent = judul || 'Foto absensi';
    overlay.querySelector('img').src = data;
    document.body.appendChild(overlay);
    overlay.querySelector('#fotoTutup').onclick = tutup;
    overlay.onclick = function (e) { if (e.target === overlay) tutup(); };
  }

  return { ambil: ambil, lihat: lihat, tutup: tutup };
})();
