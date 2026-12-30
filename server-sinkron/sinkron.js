/* SewanApp Store — lapisan sinkron antar HP (Supabase Auth + app_data).
   Isi CONFIG setelah proyek Supabase "sewanapp-store" dibuat.
   Selama CONFIG kosong, aplikasi tetap jalan lokal di HP ini saja. */
window.SewanSync = (function () {
  var CONFIG = { url: window.SEWANAPP_SUPABASE_URL || '', anonKey: window.SEWANAPP_SUPABASE_KEY || '' };
  var sb = null, opts = null, user = null, timer = null, statusEl = null, terkunci = false, saluran = null, pollTimer = null, statusSinkron = 'lokal';
  var akhirTrialPerangkat = null, sidikJanji = null, sisaJatah = null, berbayarAktif = false, alatTerhitung = {};
  function ikatPerangkat() { return !!(opts && opts.ikatTrialPerangkat); }
  /* Konsultan Seller (31 Des 2026): langsung coba tanpa daftar.
     Akun hanya diminta saat trial habis atau mau aktivasi; pengguna
     berbayar tetap masuk akun. Aplikasi lain tidak memakai opsi ini
     dan perilakunya tidak berubah. */
  function daftarNanti() { return !!(opts && opts.daftarNanti); }
  function frasaDaftar() { return daftarNanti() ? 'Daftar untuk aktivasi' : 'Daftar baru (trial ' + labelTrial() + ')'; }
  function bukaAkunAktivasi() {
    var d = document.getElementById('syncLock'); if (d) d.remove();
    if (terkunci) { pasangPenjagaLihatSaja(); tampilBannerLihatSaja(); }
    if (typeof window.bukaAkunKS === 'function') { window.bukaAkunKS(); return; }
    var sec = statusEl && statusEl.closest('section');
    if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function kunciCacheTrial() { return (opts && opts.app ? opts.app : 'app') + '-trial-perangkat-sisa'; }
  function jatahTrial() { return (opts && opts.jatahTrial) || 3; }
  /* Beri tahu halaman aplikasi setiap sisa trial/status berbayar berubah,
     supaya pengingat "trial tersisa 1" dan bonus konsultasi pengguna
     berbayar tampil/hilang tanpa muat ulang. */
  function umumkanStatusTrial() {
    try { window.dispatchEvent(new CustomEvent('sewan-trial-status', { detail: { sisa: sisaJatah, berbayar: berbayarAktif } })); } catch (e) {}
  }
  function labelTrial() { return ikatPerangkat() ? jatahTrial() + 'x pakai' : hariTrial() + ' hari'; }
  function teksSisaJatah() {
    if (sisaJatah == null) return 'Trial gratis ' + jatahTrial() + 'x pakai di HP ini' + (daftarNanti() ? ', tanpa daftar.' : '.');
    if (sisaJatah > 0) return 'Trial gratis ' + jatahTrial() + 'x pakai di HP ini' + (daftarNanti() ? ' tanpa daftar' : '') + ', sisa ' + sisaJatah + ' kali lagi. Satu kali pakai dihitung saat hasil hitungan/impor selesai, alat yang sama dalam satu kunjungan dihitung sekali.';
    return 'Jatah trial gratis ' + jatahTrial() + 'x pakai di HP ini sudah habis. ' + (daftarNanti() ? 'Daftar/masuk untuk aktivasi ' : 'Aktifkan ') + (opts && opts.hargaLabel ? opts.hargaLabel : 'Rp19.000/bulan') + ' untuk pakai sepuasnya, atau masuk akun yang sudah berbayar.';
  }
  /* Tanda pengenal perangkat: di APK memakai Android ID (tetap walau
     data aplikasi dihapus/ganti nomor, berubah bila HP di-reset pabrik).
     Di browser memakai sidik jari perangkat (layar, zona waktu, bahasa,
     canvas/WebGL). Yang dikirim ke server hanya hasil hash-nya. */
  function sidikPerangkat() {
    if (sidikJanji) return sidikJanji;
    sidikJanji = new Promise(function (selesai) {
      var bahan = '';
      try {
        if (window.SewanAndroid && typeof window.SewanAndroid.deviceId === 'function') {
          var idApk = window.SewanAndroid.deviceId();
          if (idApk) bahan = 'apk:' + idApk;
        }
      } catch (e) {}
      if (!bahan) {
        var bagian = [navigator.userAgent || '', navigator.language || '',
          (Intl.DateTimeFormat().resolvedOptions().timeZone || ''),
          screen.width + 'x' + screen.height + 'x' + (screen.colorDepth || ''),
          navigator.hardwareConcurrency || '', navigator.platform || '',
          navigator.maxTouchPoints || ''];
        try {
          var c = document.createElement('canvas'); c.width = 220; c.height = 40;
          var x = c.getContext('2d');
          x.textBaseline = 'top'; x.font = '16px Arial';
          x.fillStyle = '#f60'; x.fillRect(10, 10, 80, 20);
          x.fillStyle = '#069'; x.fillText('SewanApp', 12, 12);
          bagian.push(c.toDataURL());
        } catch (e) {}
        try {
          var gl = document.createElement('canvas').getContext('webgl');
          var ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
          if (gl && ext) bagian.push(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
        } catch (e) {}
        bahan = 'web:' + bagian.join('|');
      }
      function hashSederhana(t) {
        var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
        for (var i = 0; i < t.length; i++) {
          var ch = t.charCodeAt(i);
          h1 = Math.imul(h1 ^ ch, 2654435761);
          h2 = Math.imul(h2 ^ ch, 1597334677);
        }
        h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
        h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
        return ('0000000' + (h2 >>> 0).toString(16)).slice(-8) + ('0000000' + (h1 >>> 0).toString(16)).slice(-8);
      }
      if (window.crypto && crypto.subtle && window.TextEncoder) {
        crypto.subtle.digest('SHA-256', new TextEncoder().encode(bahan)).then(function (buf) {
          selesai(Array.prototype.map.call(new Uint8Array(buf), function (b) {
            return ('0' + b.toString(16)).slice(-2);
          }).join(''));
        }).catch(function () { selesai(hashSederhana(bahan)); });
      } else selesai(hashSederhana(bahan));
    });
    return sidikJanji;
  }
  /* Catat/klaim trial perangkat ini di server. Server yang menentukan
     tanggal akhir: perangkat yang sudah pernah trial selalu menerima
     tanggal akhir yang sama, ganti nomor/hapus data tidak memulai lagi.
     Bila tabel/RPC belum dibuat pemilik atau internet mati, kembalikan
     null (aplikasi tetap jalan; cache lokal tetap menjaga yang sudah
     tercatat pernah habis). */
  function klaimTrialPerangkat(akhirUsulan) {
    if (!ikatPerangkat() || !sb) return Promise.resolve(null);
    return sidikPerangkat().then(function (sidik) {
      return sb.rpc('klaim_trial_perangkat', {
        p_app: opts.app, p_sidik: sidik, p_jatah: jatahTrial()
      });
    }).then(function (r) {
      if (!r || r.error || !r.data) return null;
      var row = Array.isArray(r.data) ? r.data[0] : r.data;
      if (!row || row.sisa_jatah == null) return null;
      sisaJatah = Math.max(0, Number(row.sisa_jatah) || 0);
      try { localStorage.setItem(kunciCacheTrial(), String(sisaJatah)); } catch (e) {}
      umumkanStatusTrial();
      return sisaJatah;
    }).catch(function () { return null; });
  }
  /* Satu kali pakai dicatat server saat seller benar-benar selesai
     memakai alat hitung/impor. Alat yang sama dalam satu kunjungan
     hanya dihitung sekali, mengetik/mengubah angka tidak menghabiskan
     jatah berkali-kali. Pengguna berbayar tidak pernah dihitung. */
  function catatPakai(alat) {
    if (!ikatPerangkat() || berbayarAktif || !alat || alatTerhitung[alat]) return;
    alatTerhitung[alat] = true;
    if (sisaJatah != null && sisaJatah <= 0) { kunci(); return; }
    if (!sb) return;
    sidikPerangkat().then(function (sidik) {
      return sb.rpc('pakai_trial_perangkat', {
        p_app: opts.app, p_sidik: sidik, p_jatah: jatahTrial()
      });
    }).then(function (r) {
      if (!r || r.error || !r.data) return;
      var row = Array.isArray(r.data) ? r.data[0] : r.data;
      if (!row || row.sisa_jatah == null) return;
      sisaJatah = Math.max(0, Number(row.sisa_jatah) || 0);
      try { localStorage.setItem(kunciCacheTrial(), String(sisaJatah)); } catch (e) {}
      umumkanStatusTrial();
      setPaket(teksSisaJatah());
      if (sisaJatah <= 0 && !berbayarAktif) {
        terkunci = true;
        pasangPenjagaLihatSaja();
        tampilBannerLihatSaja();
        beriTahu('Jatah trial gratis ' + jatahTrial() + 'x pakai di HP ini sudah habis. Hasil terakhir tetap bisa kamu lihat, unduh, dan bagikan. Untuk pakai lagi sepuasnya, ' + (daftarNanti() ? 'daftar/masuk untuk aktivasi ' : 'aktifkan ') + (opts && opts.hargaLabel ? opts.hargaLabel : 'Rp19.000/bulan') + ' lewat kartu Bayar.');
      }
    }).catch(function () {});
  }
  function bukaKunci() {
    terkunci = false;
    var d = document.getElementById('syncLock'); if (d) d.remove();
    var b = document.getElementById('syncBannerLihatSaja'); if (b) b.remove();
  }
  function setSinkron(v) { statusSinkron = v; try { window.dispatchEvent(new CustomEvent('sewan-sync-status', { detail: v })); } catch (e) {} }

  function setStatus(t) { if (statusEl) statusEl.textContent = t; }
  function hariTrial() { return (opts && opts.trialHari) || 7; }
  function identitasUser() {
    if (!user) return '';
    var md = user.user_metadata || {};
    if (md.nomor_hp) return '0' + String(md.nomor_hp).replace(/^62/, '');
    return user.email || '';
  }
  function setPaket(t) {
    var el = document.getElementById('syncPaket');
    if (el) el.innerHTML = '<b>Status paket:</b> ' + t;
  }

  /* --- Pesan login/daftar bahasa Indonesia + deteksi salah ketik email --- */
  var DOMAIN_SALAH_KETIK = {
    'gmaio.com': 'gmail.com', 'gmial.com': 'gmail.com', 'gmal.com': 'gmail.com',
    'gmail.con': 'gmail.com', 'gmail.cm': 'gmail.com', 'gmail.co': 'gmail.com',
    'gnail.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gmaill.com': 'gmail.com',
    'gmail.com.com': 'gmail.com', 'yahoo.con': 'yahoo.com', 'yaho.com': 'yahoo.com',
    'yahooo.com': 'yahoo.com', 'yahoo.co': 'yahoo.com', 'hotmail.con': 'hotmail.com',
    'hotmial.com': 'hotmail.com', 'outlook.con': 'outlook.com', 'outlok.com': 'outlook.com',
    'icloud.con': 'icloud.com', 'iclod.com': 'icloud.com'
  };
  function saranEmail(email) {
    var at = email.lastIndexOf('@'); if (at < 1) return '';
    var domain = email.slice(at + 1).toLowerCase();
    var benar = DOMAIN_SALAH_KETIK[domain];
    return benar ? email.slice(0, at + 1) + benar : '';
  }
  function beriTahu(pesan) {
    setStatus(pesan);
    if (typeof window.sewanAlert === 'function') window.sewanAlert(pesan);
  }
  function pesanErrorAuth(error, daftar, email) {
    var m = ((error && error.message) || '').toLowerCase();
    var saran = saranEmail(email || '');
    var akhiranSaran = saran ? ' Emailmu sepertinya salah ketik, maksudmu ' + saran + '?' : '';
    if (m.indexOf('invalid login credentials') >= 0 || m.indexOf('invalid credentials') >= 0)
      return 'Email atau kata sandi salah. Periksa lagi ejaan email dan kata sandimu. Ketuk Lupa kata sandi bila lupa, atau ' + frasaDaftar() + ' bila belum punya akun.' + akhiranSaran;
    if (m.indexOf('email not confirmed') >= 0 || m.indexOf('not confirmed') >= 0)
      return 'Email belum terverifikasi. Cek kotak masuk emailmu, ketuk tautan konfirmasi dari SewanApp Store, lalu login lagi. Cek juga folder spam atau promosi.';
    if (m.indexOf('already registered') >= 0 || m.indexOf('already been registered') >= 0 || m.indexOf('user already exists') >= 0)
      return 'Email ini sudah terdaftar. Ketuk Login, atau Lupa kata sandi bila lupa.';
    if (m.indexOf('password should be') >= 0 || m.indexOf('weak password') >= 0 || m.indexOf('password is too weak') >= 0)
      return 'Kata sandi terlalu pendek atau terlalu lemah. Buat kata sandi minimal 6 huruf, lebih aman campur huruf dan angka.';
    if (m.indexOf('invalid email') >= 0 || m.indexOf('unable to validate email') >= 0 || m.indexOf('email address') >= 0)
      return 'Format email belum benar. Contoh email yang benar: nama@gmail.com.' + akhiranSaran;
    if (m.indexOf('rate limit') >= 0 || m.indexOf('too many') >= 0)
      return 'Terlalu banyak percobaan dalam waktu singkat. Tunggu beberapa menit, lalu coba lagi.';
    if (m.indexOf('failed to fetch') >= 0 || m.indexOf('network') >= 0 || m.indexOf('load failed') >= 0)
      return 'Koneksi internet bermasalah. Periksa internetmu, lalu coba lagi. Data lokal tetap aman.';
    if (m.indexOf('signup') >= 0 && m.indexOf('disabled') >= 0)
      return 'Pendaftaran akun baru sedang ditutup sementara. Coba lagi nanti, atau hubungi pemilik lewat WhatsApp.';
    return daftar
      ? 'Pendaftaran belum berhasil. Periksa lagi email dan kata sandimu, lalu coba lagi.' + akhiranSaran
      : 'Login belum berhasil. Periksa lagi email dan kata sandimu, atau ketuk ' + frasaDaftar() + ' bila belum punya akun.' + akhiranSaran;
  }
  function tsKey() { return opts.storageKey + '-sync-ts'; }
  function localTs() { return localStorage.getItem(tsKey()) || ''; }

  function loadLib() {
    return new Promise(function (res, rej) {
      if (window.supabase) return res();
      var s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
      s.onload = res; s.onerror = rej; document.head.appendChild(s);
    });
  }

  function card() {
    var main = document.querySelector('main'); if (!main) return;
    var sec = document.createElement('section'); sec.className = 'card'; sec.id = 'syncCard';
    if (!CONFIG.url || !CONFIG.anonKey) {
      sec.innerHTML = '<h2>Akun &amp; sinkron antar HP</h2>' +
        '<p class="muted">Server belum tersambung, data masih di HP ini saja.</p>';
      main.insertBefore(sec, main.firstChild); return;
    }
    var dua = !!(opts && opts.loginDuaPilihan);
    sec.innerHTML = '<h2>Akun &amp; sinkron antar HP</h2>' +
      '<p class="muted" id="syncStatus">' + (daftarNanti() ? 'Kamu bisa langsung mencoba tanpa daftar. Akun hanya perlu saat trial habis atau mau aktivasi; sudah berbayar tinggal masuk.' : 'Memuat layanan sinkron… Bila sudah termuat, login dengan akun yang sama di HP lain agar data sama.') + '</p>' +
      (dua ? '<p class="muted" id="syncPaket"><b>Status paket:</b> ' + (daftarNanti() ? 'Trial gratis ' + labelTrial() + ' di HP ini, tanpa daftar. Daftar hanya saat trial habis atau mau aktivasi.' : 'Trial gratis ' + labelTrial() + ' (belum login). Login supaya trial dan paketmu tercatat dan data tersinkron.') + '</p>' : '') +
      '<div id="syncForm">' +
      (dua ?
        '<h3 style="margin:10px 0 6px">Pilihan 1: Email Google</h3>' +
        '<button id="syncGoogle" style="width:100%">Masuk dengan Google</button>' +
        '<p class="muted" id="syncGoogleStatus">Memeriksa apakah login Google sudah aktif…</p>' +
        '<h3 style="margin:14px 0 6px">Pilihan 2: Nomor HP</h3>' +
        '<input id="syncHp" type="tel" placeholder="Nomor HP, contoh: 081234567890" autocomplete="tel" inputmode="tel">' +
        '<input id="syncPassHp" type="password" placeholder="Kata sandi (min. 6 huruf)" autocomplete="current-password">' +
        '<div class="row"><button id="syncLoginHp">Login nomor HP</button>' +
        '<button class="alt" id="syncDaftarHp">' + frasaDaftar() + '</button></div>' +
        '<p class="muted">' + (daftarNanti() ? 'Daftar nomor HP ini hanya untuk aktivasi/sinkron, bukan syarat mencoba. ' : '') + 'Login nomor HP memakai kata sandi buatanmu sendiri, tanpa kode SMS. Ingat kata sandinya ya, karena tidak ada kiriman SMS untuk reset; bila lupa, hubungi pemilik lewat WhatsApp.</p>' +
        '<details><summary style="font-weight:700;cursor:pointer">Sudah punya akun email lama?</summary>' : '') +
      '<input id="syncEmail" type="email" placeholder="Email, contoh: nama@gmail.com" autocomplete="email" inputmode="email" autocapitalize="none" autocorrect="off" spellcheck="false">' +
      '<input id="syncPass" type="password" placeholder="Kata sandi (min. 6 huruf)" autocomplete="current-password">' +
      '<div class="row"><button id="syncLogin">Login</button>' +
      '<button class="alt" id="syncDaftar">' + frasaDaftar() + '</button></div>' +
      '<button class="alt" id="syncLupa" style="width:100%;margin-top:8px">Lupa kata sandi?</button>' +
      (dua ? '</details>' : '') + '</div>' +
      '<button class="alt" id="syncKeluar" style="display:none">Keluar akun</button>';
    main.insertBefore(sec, main.firstChild);
    statusEl = sec.querySelector('#syncStatus');
    sec.querySelector('#syncLogin').onclick = function () { auth(false, sec); };
    if (dua) {
      sec.querySelector('#syncLoginHp').onclick = function () { authHp(false, sec); };
      sec.querySelector('#syncDaftarHp').onclick = function () { authHp(true, sec); };
      sec.querySelector('#syncGoogle').onclick = function () { loginGoogle(sec); };
      cekGoogleAktif(sec);
    }
    sec.querySelector('#syncDaftar').onclick = function () { auth(true, sec); };
    sec.querySelector('#syncLupa').onclick = function () { lupaKataSandi(sec); };
    sec.querySelector('#syncKeluar').onclick = function () {
      if (!sb) { location.reload(); return; }
      sb.auth.signOut().then(function () { location.reload(); });
    };
  }

  var googleAktif = null;
  function cekGoogleAktif(sec) {
    var el = sec.querySelector('#syncGoogleStatus');
    var btn = sec.querySelector('#syncGoogle');
    fetch(CONFIG.url + '/auth/v1/settings', { headers: { apikey: CONFIG.anonKey } })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        googleAktif = !!(j && j.external && j.external.google);
        if (googleAktif) { if (el) el.textContent = 'Login Google aktif. Ketuk tombol di atas, pilih akun Google-mu.'; if (btn) btn.disabled = false; }
        else {
          if (el) el.textContent = 'Login Google belum diaktifkan pemilik, jadi tombol ini belum bisa dipakai. Pakai Pilihan 2 nomor HP dulu ya.';
          if (btn) btn.disabled = true;
        }
      })
      .catch(function () { if (el) el.textContent = 'Belum bisa memeriksa login Google. Periksa internet, atau pakai Pilihan 2 nomor HP.'; });
  }
  function loginGoogle(sec) {
    if (!googleAktif) { beriTahu('Login Google belum diaktifkan pemilik. Pakai Pilihan 2 nomor HP dulu ya.'); return; }
    if (!sb) { beriTahu('Layanan sinkron belum termuat. Periksa internet, tunggu sebentar, lalu coba lagi.'); return; }
    setStatus('Membuka login Google…');
    sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } })
      .then(function (r) { if (r.error) beriTahu('Login Google belum berhasil. Coba lagi, atau pakai Pilihan 2 nomor HP.'); })
      .catch(function () { beriTahu('Login Google belum berhasil. Coba lagi, atau pakai Pilihan 2 nomor HP.'); });
  }
  function normalHp(v) {
    var d = String(v || '').replace(/\D/g, '');
    if (d.indexOf('62') === 0) return d;
    if (d.indexOf('0') === 0) return '62' + d.slice(1);
    if (d.indexOf('8') === 0) return '62' + d;
    return d;
  }
  function authHp(daftar, sec) {
    var hpEl = sec.querySelector('#syncHp');
    var passEl = sec.querySelector('#syncPassHp');
    var hp = normalHp(hpEl.value);
    var pass = passEl.value;
    if (!/^628\d{7,13}$/.test(hp)) { beriTahu('Nomor HP belum benar. Contoh yang benar: 081234567890.'); hpEl.focus(); return; }
    if (!pass) { beriTahu('Isi kata sandi dulu, minimal 6 huruf.'); passEl.focus(); return; }
    if (pass.length < 6) { beriTahu('Kata sandi terlalu pendek, minimal 6 huruf.'); passEl.focus(); return; }
    if (!sb) { beriTahu('Layanan sinkron belum termuat. Periksa internet, tunggu sebentar, lalu coba lagi. Data lokal tetap aman.'); return; }
    /* Nomor HP jadi akun lewat email turunan internal; kata sandi hanya
       dikirim ke Supabase Auth (tersimpan ter-hash di sana), tidak disimpan
       mentah di aplikasi. Tanpa SMS/OTP berbayar. */
    var emailTurunan = 'hp' + hp + '@hp.sewanappstore.id';
    setStatus(daftar ? 'Mendaftar dengan nomor HP…' : 'Login dengan nomor HP…');
    var p = daftar ? sb.auth.signUp({ email: emailTurunan, password: pass, options: { data: { nomor_hp: hp } } })
                   : sb.auth.signInWithPassword({ email: emailTurunan, password: pass });
    p.then(function (r) {
      if (r.error) {
        var m = ((r.error && r.error.message) || '').toLowerCase();
        if (m.indexOf('already registered') >= 0 || m.indexOf('already been registered') >= 0 || m.indexOf('user already exists') >= 0)
          beriTahu('Nomor HP ini sudah terdaftar. Ketuk Login nomor HP.');
        else if (m.indexOf('invalid login credentials') >= 0 || m.indexOf('invalid credentials') >= 0)
          beriTahu('Nomor HP atau kata sandi salah. Periksa lagi, atau ketuk ' + frasaDaftar() + ' bila belum punya akun.');
        else beriTahu(pesanErrorAuth(r.error, daftar, '').replace(/email/gi, 'nomor HP'));
        return;
      }
      if (daftar && !r.data.session) {
        var identities = r.data.user && r.data.user.identities;
        if (identities && identities.length === 0) { beriTahu('Nomor HP ini sudah terdaftar. Ketuk Login nomor HP.'); return; }
        beriTahu('Pendaftaran diterima. Ketuk Login nomor HP untuk masuk.');
        return;
      }
      mulaiSesi(sec);
    }).catch(function (e) { beriTahu(pesanErrorAuth(e, daftar, '').replace(/email/gi, 'nomor HP')); });
  }

  function auth(daftar, sec) {
    var emailEl = sec.querySelector('#syncEmail');
    var passEl = sec.querySelector('#syncPass');
    var email = emailEl.value.trim().toLowerCase();
    var pass = passEl.value;
    if (!email) { beriTahu('Isi email dulu. Contoh email yang benar: nama@gmail.com.'); emailEl.focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      var saranFormat = saranEmail(email);
      beriTahu('Format email belum benar. Contoh email yang benar: nama@gmail.com.' +
        (saranFormat ? ' Maksudmu ' + saranFormat + '?' : ''));
      emailEl.focus(); return;
    }
    if (!pass) { beriTahu('Isi kata sandi dulu, minimal 6 huruf.'); passEl.focus(); return; }
    if (pass.length < 6) { beriTahu('Kata sandi terlalu pendek, minimal 6 huruf.'); passEl.focus(); return; }
    var saran = saranEmail(email);
    if (saran && typeof window.sewanConfirm === 'function') {
      setStatus('Email sepertinya salah ketik. Maksudmu ' + saran + '?');
      window.sewanConfirm('Email sepertinya salah ketik.\n\nMaksudmu ' + saran + '?\n\nKetuk Ya untuk memakai email itu, atau Batal untuk membetulkan sendiri.', function () {
        emailEl.value = saran;
        auth(daftar, sec);
      });
      return;
    }
    if (!sb) { beriTahu('Layanan sinkron belum termuat. Periksa internet, tunggu sebentar, lalu coba lagi. Data lokal tetap aman.'); return; }
    setStatus(daftar ? 'Mendaftar…' : 'Login…');
    var p = daftar ? sb.auth.signUp({ email: email, password: pass })
                   : sb.auth.signInWithPassword({ email: email, password: pass });
    p.then(function (r) {
      if (r.error) { beriTahu(pesanErrorAuth(r.error, daftar, email)); return; }
      if (daftar && !r.data.session) {
        var identities = r.data.user && r.data.user.identities;
        if (identities && identities.length === 0) {
          beriTahu('Email ini sudah terdaftar. Ketuk Login, atau Lupa kata sandi bila lupa.');
          return;
        }
        beriTahu('Pendaftaran diterima. Cek kotak masuk emailmu, ketuk tautan konfirmasi dari SewanApp Store, lalu kembali ke sini dan ketuk Login. Cek juga folder spam atau promosi.');
        return;
      }
      mulaiSesi(sec);
    }).catch(function (e) { beriTahu(pesanErrorAuth(e, daftar, email)); });
  }

  function emailValidAtauBeriTahu(emailEl, lanjut) {
    var email = emailEl.value.trim().toLowerCase();
    if (!email) { beriTahu('Isi email dulu. Contoh email yang benar: nama@gmail.com.'); emailEl.focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      var saranFormat = saranEmail(email);
      beriTahu('Format email belum benar. Contoh email yang benar: nama@gmail.com.' +
        (saranFormat ? ' Maksudmu ' + saranFormat + '?' : ''));
      emailEl.focus(); return;
    }
    var saran = saranEmail(email);
    if (saran && typeof window.sewanConfirm === 'function') {
      setStatus('Email sepertinya salah ketik. Maksudmu ' + saran + '?');
      window.sewanConfirm('Email sepertinya salah ketik.\n\nMaksudmu ' + saran + '?\n\nKetuk Ya untuk memakai email itu, atau Batal untuk membetulkan sendiri.', function () {
        emailEl.value = saran;
        lanjut(saran);
      });
      return;
    }
    lanjut(email);
  }

  function lupaKataSandi(sec) {
    var emailEl = sec.querySelector('#syncEmail');
    emailValidAtauBeriTahu(emailEl, function (email) {
      if (!sb) { beriTahu('Layanan sinkron belum termuat. Periksa internet, tunggu sebentar, lalu coba lagi. Data lokal tetap aman.'); return; }
      setStatus('Mengirim tautan reset kata sandi ke ' + email + '…');
      var tujuan = location.origin + location.pathname;
      sb.auth.resetPasswordForEmail(email, { redirectTo: tujuan }).then(function (r) {
        if (r.error) { beriTahu(pesanErrorAuth(r.error, false, email)); return; }
        beriTahu('Bila email ' + email + ' terdaftar, tautan reset kata sandi sudah dikirim ke email itu. Cek kotak masuk, ketuk tautannya, lalu buat kata sandi baru. Cek juga folder spam atau promosi. Jangan bagikan tautan reset ke siapa pun.');
      }).catch(function (e) { beriTahu(pesanErrorAuth(e, false, email)); });
    });
  }

  var formSandiBaruTampil = false;
  function tampilFormSandiBaru(sec) {
    if (formSandiBaruTampil || !sec) return;
    formSandiBaruTampil = true;
    var form = sec.querySelector('#syncForm');
    if (form) form.style.display = 'none';
    var keluar = sec.querySelector('#syncKeluar');
    if (keluar) keluar.style.display = 'none';
    var d = document.createElement('div'); d.id = 'syncSandiBaru';
    d.innerHTML = '<h3 style="margin:10px 0 6px">Buat kata sandi baru</h3>' +
      '<p class="muted">Kamu membuka tautan reset dari email. Buat kata sandi baru minimal 6 huruf, lalu ketuk Simpan kata sandi baru.</p>' +
      '<input id="syncPassBaru" type="password" placeholder="Kata sandi baru (min. 6 huruf)" autocomplete="new-password">' +
      '<input id="syncPassBaru2" type="password" placeholder="Ulangi kata sandi baru" autocomplete="new-password">' +
      '<button id="syncSimpanSandi" style="width:100%">Simpan kata sandi baru</button>';
    sec.appendChild(d);
    setStatus('Buat kata sandi baru untuk akunmu.');
    d.querySelector('#syncSimpanSandi').onclick = function () {
      var baru = d.querySelector('#syncPassBaru').value;
      var ulang = d.querySelector('#syncPassBaru2').value;
      if (!baru) { beriTahu('Isi kata sandi baru dulu, minimal 6 huruf.'); return; }
      if (baru.length < 6) { beriTahu('Kata sandi baru terlalu pendek, minimal 6 huruf.'); return; }
      if (baru !== ulang) { beriTahu('Kata sandi baru dan ulangannya belum sama. Periksa lagi.'); return; }
      if (!sb) { beriTahu('Layanan sinkron belum termuat. Periksa internet, lalu coba lagi.'); return; }
      setStatus('Menyimpan kata sandi baru…');
      sb.auth.updateUser({ password: baru }).then(function (r) {
        if (r.error) { beriTahu(pesanErrorAuth(r.error, false, '')); return; }
        try { history.replaceState(null, '', location.pathname); } catch (e) {}
        d.remove(); formSandiBaruTampil = false;
        beriTahu('Kata sandi baru tersimpan. Sekarang kamu sudah login, data akan tersinkron.');
        mulaiSesi(sec);
      }).catch(function (e) { beriTahu(pesanErrorAuth(e, false, '')); });
    };
  }

  function mulaiSesi(sec) {
    sb.auth.getUser().then(function (r) {
      user = r.data && r.data.user; if (!user) return; setSinkron('menunggu');
      sec.querySelector('#syncForm').style.display = 'none';
      sec.querySelector('#syncKeluar').style.display = '';
      // Lisensi dibaca dulu: pengguna berbayar yang sah tidak pernah
      // dikunci aturan perangkat. Trial baru hanya dibuat bila belum
      // ada lisensi, dan tanggal akhirnya mengikuti catatan perangkat
      // di server (satu HP satu kali trial, ganti nomor tidak mengulang).
      sb.from('licenses').select('trial_ends_at,paid_until')
        .eq('user_id', user.id).eq('app_slug', opts.app).maybeSingle()
        .then(function (r) {
          var lis = r && !r.error ? r.data : null;
          var berbayar = lis && lis.paid_until && Date.parse(lis.paid_until) > Date.now();
          if (berbayar) { berbayarAktif = true; umumkanStatusTrial(); bukaKunci(); return cekLisensi(lis); }
          return klaimTrialPerangkat().then(function () {
            if (!lis) {
              var akhir = new Date(Date.now() + 86400000).toISOString();
              return sb.from('licenses').insert({ user_id: user.id, app_slug: opts.app, trial_ends_at: akhir })
                .then(function () {
                  return cekLisensi({ trial_ends_at: akhir, paid_until: null });
                });
            }
            return cekLisensi(lis);
          });
        })
        .then(function (info) { setStatus(info); return tarik(); })
        .then(function () { mulaiRealtime(); if (!terkunci) setStatus('Tersinkron realtime sebagai ' + identitasUser() + '. Data sama di semua HP yang login akun ini.'); })
        .catch(function () { setStatus('Sinkron belum berhasil. Periksa internet, lalu coba lagi. Data lokal tetap aman.'); });
    });
  }


  /* Mode lihat saja sesudah trial habis (belum aktivasi):
     BOLEH: ketuk nama/detail, kembali, cari/saring/urut, pilih periode laporan,
     unduh CSV, cetak struk/laporan/nota, kirim/bagikan/salin WhatsApp,
     simpan foto/bukti ke HP, telepon, tutorial/bantuan, aktivasi, Keluar akun.
     DIBLOKIR (dialog, bukan tombol mati diam-diam): tambah, edit, hapus,
     simpan, bayar/lunas, tandai, absen, undi, konfirmasi, dan ubah status.
     Tombol TIDAK di-disable semua: detail/CSV/cetak/WA/Keluar harus tetap jalan. */
  var lihatSajaAktif = false;
  function pesanLihatSaja() {
    var pesan = 'Mode lihat saja — trial ' + labelTrial() + ' sudah selesai.\n\n' +
      'Data tetap bisa dilihat, diunduh CSV, dicetak, dan dibagikan ke WhatsApp. ' +
      'Untuk menambah, mengubah, atau menghapus data, ' + (daftarNanti() ? 'daftar/masuk untuk aktivasi ' : 'aktifkan ') + (opts&&opts.hargaLabel?opts.hargaLabel:'Rp29.000/bulan')+' lewat WhatsApp pemilik.';
    if (typeof window.sewanAlert === 'function') window.sewanAlert(pesan);
    else setStatus(pesan);
  }
  function pasangPenjagaLihatSaja() {
    if (lihatSajaAktif) return;
    lihatSajaAktif = true;
    document.body.setAttribute('data-sewan-lihat-saja', '1');
    var BOLEH = /csv|cetak|print|whatsapp|bagikan|salin|keluar|kembali|detail|lihat|tutup|telepon|unduh|tutorial|bantuan|aktivasi|hubungi pemilik|simpan foto|simpan bukti|simpan gambar|tes cetak|hubungkan printer|putuskan|perbarui daftar|pindah|kebagian|tampilnota|tampilqris|struk wa|kirim.*wa|ingatkan|kwitansi|invoice/i;
    var BLOKIR = /tambah|edit|hapus|simpan|reset|bayar|lunas|tandai|absen masuk|absen pulang|foto absen|ambil foto|pilih foto|ganti foto|undi|konfirmasi|tolak|aktifkan kembali|nonaktifkan|resign|catat|buat pesanan|keranjang|selesai.*transaksi|mulai shift|selesaikan shift|opname|stok masuk|stok keluar|barang masuk|barang keluar|maju|mundur|habis|tersedia|impor|backdate|absenmasuk|absenpulang|fotoabsen|fotohadir|atur|bataltransaksi|batalkan|qty|arsipkan|aktifkan|masukkan ke|checkout/i;
    document.addEventListener('click', function (e) {
      if (!terkunci) return;
      /* Jatah trial habis: alat hitung/impor tidak bisa dipakai lagi,
         tetapi menu, kembali, tab, kartu Bayar, dan tanya jawab tetap
         bisa dibuka untuk melihat hasil dan membayar. */
      if (ikatPerangkat() && e.target && e.target.closest) {
        if (e.target.closest('#syncCard')) return;
        var panelAlat = e.target.closest('.tab-panel');
        if (panelAlat && !e.target.closest('#kartu-bayar') &&
            !e.target.closest('.menu-alat') && !e.target.closest('.bar-kembali') &&
            !e.target.closest('#daftarFaq') && !e.target.closest('.saring-platform') &&
            !e.target.closest('.checklist-simpan')) {
          var tombolAlat = e.target.closest('button,a,input,select,textarea,summary');
          var teksBoleh = tombolAlat ? (tombolAlat.textContent || '') : '';
          if (tombolAlat && !/csv|cetak|whatsapp|bagikan|salin|simpan gambar|simpan foto|unduh|konsultasi|aktivasi|daftar|masuk akun/i.test(teksBoleh)) {
            e.preventDefault(); e.stopPropagation(); pesanLihatSaja(); return;
          }
        }
      }
      var el = e.target && e.target.closest ? e.target.closest('button,a,[onclick],input[type=file]') : null;
      if (!el || el.closest('#syncLock, #syncBannerLihatSaja')) return;
      /* Tombol Bayar/perpanjang aplikasi TIDAK boleh ikut terblokir kata
         "bayar" di daftar BLOKIR: justru pengguna trial habis yang harus
         bisa membuka kartu QRIS dan membayar. Pengecualian sempit hanya
         untuk tombol bayar aplikasi, bukan tombol bayar transaksi kasir. */
      if (el.id === 'tombol-bayar-header' || el.closest('#kartu-bayar') || el.closest('#syncCard') || el.closest('.checklist-simpan')) return;
      if (((el.getAttribute && el.getAttribute('onclick')) || '').indexOf('bukaPembayaran') > -1) return;
      if (el.closest('.menu-alat') && /bayar \/ perpanjang/i.test(el.textContent || '')) return;
      if (el.id === 'syncKeluar' || el.id === 'sewan-tutorial-aplikasi' || el.id === 'sewan-bagikan-aplikasi') return;
      var href = el.getAttribute && (el.getAttribute('href') || '');
      if (/^(https:\/\/(wa\.me|api\.whatsapp\.com)|tel:|\.\.\/tutorial\.html|tutorial\.html)/.test(href)) return;
      if (el.type === 'file') { e.preventDefault(); e.stopPropagation(); pesanLihatSaja(); return; }
      var teks = (el.textContent || '') + ' ' + (el.getAttribute && (el.getAttribute('onclick') || ''));
      if (BOLEH.test(teks)) return;
      if (BLOKIR.test(teks)) { e.preventDefault(); e.stopPropagation(); pesanLihatSaja(); }
      /* Selain itu (nama orang/barang, tab, navigasi) tetap boleh: itu detail. */
    }, true);
    /* Ubah status lewat <select> juga edit data: blokir dan kembalikan nilai.
       Cari/saring/urut/periode/bulan laporan tetap boleh. */
    var nilaiLama = new WeakMap();
    document.addEventListener('focusin', function (e) {
      if (e.target && 'value' in e.target) nilaiLama.set(e.target, e.target.value);
      if (terkunci && ikatPerangkat() && e.target && e.target.closest &&
          e.target.closest('.tab-panel') && !e.target.closest('#kartu-bayar') && !e.target.closest('#syncCard') &&
          !e.target.closest('.checklist-simpan') &&
          e.target.id !== 'faq-cari' && e.target.id !== 'konsultasi-topik' &&
          /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName || '')) {
        e.target.blur(); pesanLihatSaja();
      }
    }, true);
    document.addEventListener('change', function (e) {
      if (!terkunci) return;
      var el = e.target;
      if (!el || !/^(SELECT|INPUT|TEXTAREA)$/.test(el.tagName || '')) return;
      var id = (el.id || '') + ' ' + (el.getAttribute && (el.getAttribute('onchange') || ''));
      if (/cari|saring|sortir|periode|bulan|filter|tanggal.*laporan|laporan.*tanggal|rentang/i.test(id)) return;
      if (/ubah\(|status/i.test(id) || el.tagName === 'SELECT') {
        e.preventDefault(); e.stopPropagation();
        if (nilaiLama.has(el)) el.value = nilaiLama.get(el);
        pesanLihatSaja();
      }
    }, true);
    document.addEventListener('submit', function (e) {
      if (terkunci) { e.preventDefault(); pesanLihatSaja(); }
    }, true);
  }

  function tampilBannerLihatSaja() {
      if (!document.getElementById('syncBannerLihatSaja')) {
        var b = document.createElement('div');
        b.id = 'syncBannerLihatSaja';
        b.style.cssText = 'background:#b42318;color:#fff;padding:12px;text-align:center;font-weight:700;line-height:1.5';
        b.innerHTML = 'Mode lihat saja — jatah trial habis. Hasil tetap bisa dilihat, diunduh, dicetak, dan dibagikan. ' +
          (daftarNanti() && !user ? '<a href="#" id="syncBannerDaftar" style="color:#fff;text-decoration:underline">Daftar / masuk untuk aktivasi</a> · ' : '') +
          '<a href="https://wa.me/6289675521808?text=' + encodeURIComponent('Halo Kak, saya mau aktivasi aplikasi SewanApp Store '+(opts&&opts.hargaLabel?opts.hargaLabel:'Rp19.000/bulan')+'. Akun saya: ' + identitasUser()) + '" style="color:#fff;text-decoration:underline">Aktivasi '+(opts&&opts.hargaLabel?opts.hargaLabel:'Rp19.000/bulan')+' via WhatsApp</a>';
        document.body.insertBefore(b, document.body.firstChild);
        var tautDaftar = b.querySelector('#syncBannerDaftar');
        if (tautDaftar) tautDaftar.onclick = function (ev) { ev.preventDefault(); bukaAkunAktivasi(); };
      }
      var keluar = document.getElementById('syncKeluar');
      if (keluar) keluar.disabled = false;
  }
  function kunci() {
    terkunci = true;
    if (document.getElementById('syncLock')) return;
    var d = document.createElement('div'); d.id = 'syncLock';
    d.style.cssText = 'position:fixed;inset:0;background:rgba(23,42,53,.82);z-index:99;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box';
    d.innerHTML = '<div style="background:var(--card,#fff);color:var(--d,#172A35);border-radius:20px;padding:26px;width:100%;max-width:420px;box-sizing:border-box;text-align:center">' +
      '<h2 style="margin:0 0 8px;color:var(--e,#006B4F)">Trial ' + labelTrial() + ' selesai</h2>' +
      '<p>Jatah trial gratis di HP ini sudah habis dan tidak bisa diulang dengan nomor lain. Data kamu aman dan tidak dihapus. Kamu masih bisa melihat detail, mengunduh CSV, mencetak, dan membagikan ke WhatsApp. Sudah berbayar? Login akun berbayarmu. Untuk lanjut menambah/mengubah data, aktifkan '+(opts&&opts.hargaLabel?opts.hargaLabel:'Rp29.000/bulan')+'.</p>' +
      (daftarNanti() && !user ? '<button id="syncLockDaftar" style="background:#006B4F;color:#fff;border:0;padding:14px;border-radius:12px;font-weight:700;width:100%;margin:14px 0 0">Daftar / masuk untuk aktivasi</button>' : '') +
      '<a href="https://wa.me/6289675521808?text=' + encodeURIComponent('Halo Kak, saya mau aktivasi aplikasi SewanApp Store '+(opts&&opts.hargaLabel?opts.hargaLabel:'Rp29.000/bulan')+'. Akun saya: ' + identitasUser()) + '" style="display:block;background:#006B4F;color:#fff;padding:14px;border-radius:12px;font-weight:700;text-decoration:none;margin:14px 0">Aktivasi via WhatsApp</a>' +
      '<button id="syncLockLihat" style="background:var(--card,#fff);color:var(--e,#006B4F);border:1px solid var(--e,#006B4F);padding:12px;border-radius:12px;font-weight:700;width:100%">Lihat data saja</button></div>';
    document.body.appendChild(d);
    var tombolDaftar = d.querySelector('#syncLockDaftar');
    if (tombolDaftar) tombolDaftar.onclick = function () { bukaAkunAktivasi(); };
    d.querySelector('#syncLockLihat').onclick = function () {
      d.remove();
      pasangPenjagaLihatSaja();
      tampilBannerLihatSaja();
      if (false) {
        var b = document.createElement('div');
        b.id = 'syncBannerLihatSaja';
        b.style.cssText = 'background:#b42318;color:#fff;padding:12px;text-align:center;font-weight:700;line-height:1.5';
        b.innerHTML = 'Mode lihat saja — trial habis. Detail, CSV, cetak, dan WhatsApp tetap bisa. ' +
          '<a href="https://wa.me/6289675521808?text=' + encodeURIComponent('Halo Kak, saya mau aktivasi aplikasi SewanApp Store '+(opts&&opts.hargaLabel?opts.hargaLabel:'Rp29.000/bulan')+'. Akun saya: ' + identitasUser()) + '" style="color:#fff;text-decoration:underline">Aktivasi '+(opts&&opts.hargaLabel?opts.hargaLabel:'Rp29.000/bulan')+' via WhatsApp</a>';
        document.body.insertBefore(b, document.body.firstChild);
      }
      /* Keluar akun harus tetap bisa diketuk. */
      var keluar = document.getElementById('syncKeluar');
      if (keluar) keluar.disabled = false;
    };
  }

  function cekLisensi(lisSiap) {
    var janji = lisSiap ? Promise.resolve({ data: lisSiap })
      : sb.from('licenses').select('trial_ends_at,paid_until')
        .eq('user_id', user.id).eq('app_slug', opts.app).single();
    return janji
      .then(function (r) {
        if (!r || r.error || !r.data) return 'Lisensi belum terbaca.';
        var now = Date.now();
        if (r.data.paid_until && Date.parse(r.data.paid_until) > now) {
          berbayarAktif = true; umumkanStatusTrial(); bukaKunci();
          if (new Date(r.data.paid_until).getFullYear() > 2100) { setPaket('Selamanya — sekali bayar, akses selamanya untuk aplikasi ini.'); return 'Paket Selamanya aktif.'; }
          var sampai = new Date(r.data.paid_until).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
          setPaket('Bulanan — aktif sampai ' + sampai + '.');
          return 'Paket Bulanan aktif sampai ' + sampai + '.';
        }
        if (ikatPerangkat()) {
          if (sisaJatah == null) { setPaket(teksSisaJatah()); return teksSisaJatah(); }
          setPaket(teksSisaJatah());
          if (sisaJatah > 0) { bukaKunci(); return teksSisaJatah(); }
          kunci();
          return 'Jatah trial di HP ini habis. Aplikasi mode lihat saja, aktivasi '+(opts&&opts.hargaLabel?opts.hargaLabel:'Rp19.000/bulan')+'.';
        }
        var sisa = Math.ceil((Date.parse(r.data.trial_ends_at) - now) / 86400000);
        if (sisa > 0) { bukaKunci(); setPaket('Trial gratis, sisa ' + sisa + ' hari. Sesudahnya ' + (opts && opts.hargaLabel ? opts.hargaLabel : 'Rp29.000/bulan') + '.'); return 'Trial gratis sisa ' + sisa + ' hari.'; }
        setPaket('Trial habis. Aktifkan ' + (opts && opts.hargaLabel ? opts.hargaLabel : 'Rp29.000/bulan') + ' untuk lanjut.');
        kunci();
        return 'Trial habis. Aplikasi mode lihat saja, aktivasi '+(opts&&opts.hargaLabel?opts.hargaLabel:'Rp29.000/bulan')+'.';
      });
  }

  function tarik(cekSaja) {
    return sb.from('app_data').select('data,updated_at')
      .eq('user_id', user.id).eq('app_slug', opts.app).maybeSingle()
      .then(function (r) {
        if (r.error) throw r.error;
        if (r.data && r.data.updated_at > localTs()) {
          opts.set(r.data.data);
          localStorage.setItem(tsKey(), r.data.updated_at); setSinkron('tersinkron');
          setStatus('Data terbaru diterima realtime sebagai ' + identitasUser() + '.');
        } else if (!cekSaja) {
          return dorong(true);
        }
      });
  }

  function mulaiRealtime() {
    // Realtime Supabase: perubahan app_data akun ini langsung ditarik.
    try {
      saluran = sb.channel('sewanapp-' + opts.app + '-' + user.id)
        .on('postgres_changes',
          { event: '*', schema: 'public', table: 'app_data',
            filter: 'user_id=eq.' + user.id },
          function (payload) {
            var row = payload && payload.new;
            if (row && row.app_slug === opts.app && row.updated_at > localTs()) {
              opts.set(row.data);
              localStorage.setItem(tsKey(), row.updated_at); setSinkron('tersinkron');
              setStatus('Data terbaru diterima realtime sebagai ' + identitasUser() + '.');
            } else {
              tarik(true).catch(function () {});
            }
          })
        .subscribe();
    } catch (e) { /* polling di bawah jadi cadangan */ }
    // Cadangan bila Realtime belum aktif di proyek: cek berkala saat halaman terlihat.
    clearInterval(pollTimer);
    pollTimer = setInterval(function () {
      if (user && !terkunci && document.visibilityState === 'visible') {
        tarik(true).catch(function () {});
      }
    }, 10000);
  }

  function dorong(segera) {
    if (!user) return Promise.resolve();
    var run = function () {
      var now = new Date().toISOString();
      return sb.from('app_data').upsert({
        user_id: user.id, app_slug: opts.app, data: opts.get(), updated_at: now
      }).then(function (r) {
        if (r.error) { setSinkron('gagal'); setStatus('Belum tersinkron. Periksa internet, data akan dicoba kirim lagi. Data lokal tetap aman.'); return; }
        localStorage.setItem(tsKey(), now); setSinkron('tersinkron');
      });
    };
    if (segera) return run();
    setSinkron('menunggu'); clearTimeout(timer); timer = setTimeout(run, 800); // gabung ketikan cepat
    return Promise.resolve();
  }

  return {
    init: function (o) {
      opts = o; card();
      if (!CONFIG.url || !CONFIG.anonKey) return;
      var hash = location.hash || '';
      var dariReset = hash.indexOf('type=recovery') >= 0;
      var hashError = hash.indexOf('error_description=') >= 0 || hash.indexOf('error=') >= 0;
      loadLib().then(function () {
        sb = window.supabase.createClient(CONFIG.url, CONFIG.anonKey);
        var secAwal = statusEl && statusEl.closest('section');
        if (hashError) {
          beriTahu('Tautan dari email sudah kedaluwarsa atau tidak berlaku. Isi emailmu lalu ketuk Lupa kata sandi? untuk meminta tautan baru.');
          try { history.replaceState(null, '', location.pathname); } catch (e) {}
        } else {
          setStatus(daftarNanti() ? 'Langsung coba tanpa daftar. Akun hanya perlu saat trial habis atau mau aktivasi; sudah berbayar tinggal masuk.' : 'Belum login. Login dengan email yang sama di HP lain agar data sama.');
        }
        if (sb.auth.onAuthStateChange) {
          sb.auth.onAuthStateChange(function (event) {
            if (event === 'PASSWORD_RECOVERY') {
              var sec = statusEl && statusEl.closest('section');
              if (sec) tampilFormSandiBaru(sec);
            }
          });
        }
        /* Trial perangkat dimulai saat aplikasi pertama dibuka di HP
           ini, walau belum login, supaya tanpa login pun tidak bebas
           selamanya dan ganti nomor tidak memulai trial lagi. */
        if (ikatPerangkat()) {
          try {
            var cacheSisa = localStorage.getItem(kunciCacheTrial());
            if (cacheSisa != null && cacheSisa !== '') {
              sisaJatah = Math.max(0, Number(cacheSisa) || 0);
              umumkanStatusTrial();
              if (sisaJatah <= 0) kunci();
            }
          } catch (e) {}
          window.__klaimAnonim = function () {
          klaimTrialPerangkat().then(function (sisa) {
            if (sisa == null || user) return;
            setPaket(teksSisaJatah() + (daftarNanti() ? ' Tidak perlu daftar untuk mencoba; daftar hanya saat trial habis atau mau aktivasi. Jatah HP ini tidak bisa diulang dengan nomor lain.' : ' Login supaya data tersinkron; jatah HP ini tidak bisa diulang dengan nomor lain.'));
            if (sisa > 0) bukaKunci(); else kunci();
          });
          };
        }
        sb.auth.getSession().then(function (r) {
          if (!(r.data && r.data.session) && window.__klaimAnonim) window.__klaimAnonim();
          if (r.data && r.data.session) {
            var sec = statusEl && statusEl.closest('section');
            if (!sec) return;
            if (dariReset) tampilFormSandiBaru(sec);
            else mulaiSesi(sec);
          } else if (dariReset && secAwal) {
            beriTahu('Tautan reset belum terbaca. Minta tautan baru lewat tombol Lupa kata sandi?');
          }
        });
      }).catch(function () { setStatus('Gagal memuat layanan sinkron. Data lokal tetap aman.'); });
    },
    push: function () { if (sb && user && !terkunci) dorong(false); },
    sudahLogin: function () { return !!user; },
    statusSinkron: function () { return user ? statusSinkron : 'lokal'; },
    terkunci: function () { return terkunci; },
    catatPakai: function (alat) { catatPakai(alat); },
    sisaJatah: function () { return sisaJatah; },
    berbayarAktif: function () { return berbayarAktif; },
    modeLihatSaja: function () { return terkunci; },
    bukaAkunAktivasi: function () { bukaAkunAktivasi(); }
  };
})();
