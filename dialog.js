/* SewanApp Store — dialog modal rapi pengganti alert/confirm/prompt bawaan.
   Tidak menampilkan URL/domain. Judul memakai nama aplikasi dari <title>. */
(function () {
  'use strict';
  var antre = [];
  var aktif = false;

  function judulAplikasi() {
    var t = (document.title || 'SewanApp Store').split('—')[0].trim();
    return t || 'SewanApp Store';
  }

  function pasangGaya() {
    if (document.getElementById('sewan-dialog-gaya')) return;
    var s = document.createElement('style');
    s.id = 'sewan-dialog-gaya';
    s.textContent = [
      '.sewan-dialog-latar{position:fixed;inset:0;z-index:1000;background:rgba(10,25,32,.62);display:flex;align-items:center;justify-content:center;padding:18px;box-sizing:border-box}',
      '.sewan-dialog-kotak{background:var(--card,#fff);color:var(--d,#172A35);border:1px solid var(--line,#d7e3dd);border-radius:18px;box-shadow:0 18px 50px rgba(0,0,0,.28);width:100%;max-width:420px;max-height:calc(100dvh - 36px);overflow:auto;padding:22px;box-sizing:border-box;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}',
      '.sewan-dialog-judul{margin:0 0 10px;font-size:20px;line-height:1.25;color:var(--e,#006B4F);overflow-wrap:anywhere}',
      '.sewan-dialog-pesan{margin:0;font-size:16px;line-height:1.5;white-space:pre-line;overflow-wrap:anywhere}',
      '.sewan-dialog-input{width:100%;box-sizing:border-box;margin-top:16px;padding:12px;border:1px solid var(--line,#d7e3dd);border-radius:11px;font-size:16px;background:var(--input,#fff);color:var(--d,#172A35)}',
      '.sewan-dialog-tombol{display:flex;gap:10px;flex-wrap:wrap;margin-top:20px}',
      '.sewan-dialog-tombol button{flex:1 1 120px;min-width:0;min-height:48px;margin:0;padding:12px 14px;border-radius:11px;border:1px solid #006B4F;background:#006B4F;color:#fff;font-size:16px;font-weight:700;cursor:pointer;white-space:normal;overflow-wrap:anywhere}',
      '.sewan-dialog-tombol button.sewan-dialog-batal{background:var(--card,#fff);color:var(--e,#006B4F)}',
      '.sewan-dialog-tombol button:focus-visible{outline:3px solid var(--mint,#20BD91);outline-offset:2px}',
      '@media(prefers-color-scheme:dark){.sewan-dialog-kotak{background:var(--card,#172A35);color:var(--d,#eef7f3)}.sewan-dialog-tombol button.sewan-dialog-batal{background:var(--card,#172A35)}}',
      '@media(max-width:420px){.sewan-dialog-latar{padding:12px}.sewan-dialog-kotak{padding:18px;border-radius:16px}}'
    ].join('\n');
    document.head.appendChild(s);
  }

  function tampilkan(tugas) {
    pasangGaya();
    var latar = document.createElement('div');
    latar.className = 'sewan-dialog-latar';
    latar.setAttribute('role', 'presentation');

    var kotak = document.createElement('div');
    kotak.className = 'sewan-dialog-kotak';
    kotak.setAttribute('role', 'dialog');
    kotak.setAttribute('aria-modal', 'true');
    kotak.setAttribute('aria-labelledby', 'sewan-dialog-judul');
    kotak.setAttribute('aria-describedby', 'sewan-dialog-pesan');

    var judul = document.createElement('h2');
    judul.id = 'sewan-dialog-judul';
    judul.className = 'sewan-dialog-judul';
    judul.textContent = tugas.judul || judulAplikasi();

    var pesan = document.createElement('p');
    pesan.id = 'sewan-dialog-pesan';
    pesan.className = 'sewan-dialog-pesan';
    pesan.textContent = tugas.pesan == null ? '' : String(tugas.pesan);

    kotak.appendChild(judul);
    kotak.appendChild(pesan);

    var input = null;
    if (tugas.jenis === 'prompt') {
      input = document.createElement('input');
      input.className = 'sewan-dialog-input';
      input.type = tugas.inputType || 'text';
      if (tugas.inputType === 'number') input.inputMode = 'numeric';
      input.placeholder = tugas.placeholder || '';
      input.value = tugas.nilaiAwal || '';
      input.setAttribute('aria-label', tugas.pesan || 'Isian');
      kotak.appendChild(input);
    }

    var baris = document.createElement('div');
    baris.className = 'sewan-dialog-tombol';

    function selesai(hasil) {
      document.removeEventListener('keydown', tombolKibor, true);
      latar.remove();
      aktif = false;
      tugas.selesai(hasil);
      lanjut();
    }

    function tombolKibor(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        selesai(tugas.jenis === 'alert' ? undefined : tugas.jenis === 'confirm' ? false : null);
      } else if (e.key === 'Enter' && tugas.jenis !== 'confirm') {
        e.preventDefault();
        selesai(tugas.jenis === 'prompt' ? input.value : undefined);
      }
    }

    if (tugas.jenis !== 'alert') {
      var batal = document.createElement('button');
      batal.type = 'button';
      batal.className = 'sewan-dialog-batal';
      batal.textContent = 'Batal';
      batal.onclick = function () { selesai(tugas.jenis === 'confirm' ? false : null); };
      baris.appendChild(batal);
    }

    var oke = document.createElement('button');
    oke.type = 'button';
    oke.textContent = tugas.jenis === 'confirm' ? 'Ya' : 'OKE';
    oke.onclick = function () {
      selesai(tugas.jenis === 'confirm' ? true : tugas.jenis === 'prompt' ? input.value : undefined);
    };
    baris.appendChild(oke);

    kotak.appendChild(baris);
    latar.appendChild(kotak);
    latar.addEventListener('click', function (e) {
      if (e.target === latar) {
        selesai(tugas.jenis === 'alert' ? undefined : tugas.jenis === 'confirm' ? false : null);
      }
    });
    document.addEventListener('keydown', tombolKibor, true);
    document.body.appendChild(latar);
    (input || oke).focus();
    if (input) input.select();
  }

  function lanjut() {
    if (aktif || !antre.length) return;
    aktif = true;
    tampilkan(antre.shift());
  }

  function antrekan(jenis, pesan, pilihan) {
    pilihan = pilihan || {};
    return new Promise(function (resolve) {
      antre.push({
        jenis: jenis,
        pesan: pesan,
        judul: pilihan.judul,
        inputType: pilihan.inputType,
        placeholder: pilihan.placeholder,
        nilaiAwal: pilihan.nilaiAwal,
        selesai: resolve
      });
      lanjut();
    });
  }

  window.sewanAlert = function (pesan, pilihan) {
    return antrekan('alert', pesan, pilihan);
  };

  window.sewanConfirm = function (pesan, saatYa, pilihan) {
    var janji = antrekan('confirm', pesan, pilihan);
    if (typeof saatYa === 'function') {
      janji.then(function (ya) { if (ya) saatYa(); });
    }
    return janji;
  };

  window.sewanPrompt = function (pesan, saatIsi, pilihan) {
    var janji = antrekan('prompt', pesan, pilihan);
    if (typeof saatIsi === 'function') {
      janji.then(function (nilai) { if (nilai !== null) saatIsi(nilai); });
    }
    return janji;
  };
})();
