/* SewanApp Store — lapisan sinkron antar HP (Supabase Auth + app_data).
   Isi CONFIG setelah proyek Supabase "sewanapp-store" dibuat.
   Selama CONFIG kosong, aplikasi tetap jalan lokal di HP ini saja. */
window.SewanSync = (function () {
  var CONFIG = { url: window.SEWANAPP_SUPABASE_URL || '', anonKey: window.SEWANAPP_SUPABASE_KEY || '' };
  var sb = null, opts = null, user = null, timer = null, statusEl = null;

  function setStatus(t) { if (statusEl) statusEl.textContent = t; }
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
    var sec = document.createElement('section'); sec.className = 'card';
    if (!CONFIG.url || !CONFIG.anonKey) {
      sec.innerHTML = '<h2>Akun &amp; sinkron antar HP</h2>' +
        '<p class="muted">Server belum tersambung, data masih di HP ini saja.</p>';
      main.insertBefore(sec, main.firstChild); return;
    }
    sec.innerHTML = '<h2>Akun &amp; sinkron antar HP</h2>' +
      '<p class="muted" id="syncStatus">Belum login. Login dengan email yang sama di HP lain agar data sama.</p>' +
      '<div id="syncForm"><input id="syncEmail" type="email" placeholder="Email">' +
      '<input id="syncPass" type="password" placeholder="Kata sandi (min. 6 huruf)">' +
      '<div class="row"><button id="syncLogin">Login</button>' +
      '<button class="alt" id="syncDaftar">Daftar baru (trial 7 hari)</button></div></div>' +
      '<button class="alt" id="syncKeluar" style="display:none">Keluar akun</button>';
    main.insertBefore(sec, main.firstChild);
    statusEl = sec.querySelector('#syncStatus');
    sec.querySelector('#syncLogin').onclick = function () { auth(false, sec); };
    sec.querySelector('#syncDaftar').onclick = function () { auth(true, sec); };
    sec.querySelector('#syncKeluar').onclick = function () {
      sb.auth.signOut().then(function () { location.reload(); });
    };
  }

  function auth(daftar, sec) {
    var email = sec.querySelector('#syncEmail').value.trim();
    var pass = sec.querySelector('#syncPass').value;
    if (!email || pass.length < 6) return alert('Isi email dan kata sandi min. 6 huruf.');
    setStatus(daftar ? 'Mendaftar…' : 'Login…');
    var p = daftar ? sb.auth.signUp({ email: email, password: pass })
                   : sb.auth.signInWithPassword({ email: email, password: pass });
    p.then(function (r) {
      if (r.error) { setStatus('Gagal: ' + r.error.message); return; }
      if (daftar && !r.data.session) {
        setStatus('Pendaftaran diterima. Cek email untuk konfirmasi, lalu login.');
        return;
      }
      mulaiSesi(sec);
    });
  }

  function mulaiSesi(sec) {
    sb.auth.getUser().then(function (r) {
      user = r.data && r.data.user; if (!user) return;
      sec.querySelector('#syncForm').style.display = 'none';
      sec.querySelector('#syncKeluar').style.display = '';
      // Buat trial 7 hari bila belum ada (dijaga RLS, tidak bisa diperpanjang sendiri).
      sb.from('licenses').insert({ user_id: user.id, app_slug: opts.app })
        .then(function () { return cekLisensi(); })
        .then(function (info) { setStatus(info); return tarik(); })
        .then(function () { setStatus('Tersinkron sebagai ' + user.email + '. Data sama di semua HP yang login akun ini.'); })
        .catch(function (e) { setStatus('Sinkron gagal: ' + (e.message || e)); });
    });
  }

  function cekLisensi() {
    return sb.from('licenses').select('trial_ends_at,paid_until')
      .eq('user_id', user.id).eq('app_slug', opts.app).single()
      .then(function (r) {
        if (r.error || !r.data) return 'Lisensi belum terbaca.';
        var now = Date.now();
        if (r.data.paid_until && Date.parse(r.data.paid_until) > now) return 'Aktif berbayar.';
        var sisa = Math.ceil((Date.parse(r.data.trial_ends_at) - now) / 86400000);
        return sisa > 0 ? 'Trial gratis sisa ' + sisa + ' hari.'
          : 'Trial habis. Hubungi SewanApp Store untuk lanjut Rp29.000/bulan.';
      });
  }

  function tarik() {
    return sb.from('app_data').select('data,updated_at')
      .eq('user_id', user.id).eq('app_slug', opts.app).maybeSingle()
      .then(function (r) {
        if (r.error) throw r.error;
        if (r.data && r.data.updated_at > localTs()) {
          opts.set(r.data.data);
          localStorage.setItem(tsKey(), r.data.updated_at);
        } else {
          return dorong(true);
        }
      });
  }

  function dorong(segera) {
    if (!user) return Promise.resolve();
    var run = function () {
      var now = new Date().toISOString();
      return sb.from('app_data').upsert({
        user_id: user.id, app_slug: opts.app, data: opts.get(), updated_at: now
      }).then(function (r) {
        if (r.error) { setStatus('Belum tersinkron: ' + r.error.message); return; }
        localStorage.setItem(tsKey(), now);
      });
    };
    if (segera) return run();
    clearTimeout(timer); timer = setTimeout(run, 800); // gabung ketikan cepat
    return Promise.resolve();
  }

  return {
    init: function (o) {
      opts = o; card();
      if (!CONFIG.url || !CONFIG.anonKey) return;
      loadLib().then(function () {
        sb = window.supabase.createClient(CONFIG.url, CONFIG.anonKey);
        sb.auth.getSession().then(function (r) {
          if (r.data && r.data.session) {
            var sec = statusEl && statusEl.closest('section');
            if (sec) mulaiSesi(sec);
          }
        });
      }).catch(function () { setStatus('Gagal memuat layanan sinkron. Data lokal tetap aman.'); });
    },
    push: function () { if (sb && user) dorong(false); }
  };
})();
