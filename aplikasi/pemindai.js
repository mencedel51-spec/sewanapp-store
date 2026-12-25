/* Pemindai barcode SewanApp Store: layar khusus kotak bidik + garis pemindai.
   Mesin baca: BarcodeDetector bawaan bila ada; bila tidak ada/gagal,
   memakai ZXing (EAN/UPC/Code128/Code39/QR) supaya tetap terbaca di WebView. */
(function(){
'use strict';
var ZXING_URL='https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';
var aktif=null;

function gaya(){
 if(document.getElementById('pemindai-gaya'))return;
 var s=document.createElement('style');s.id='pemindai-gaya';
 s.textContent=
 '.pindai-layar{position:fixed;inset:0;z-index:9999;background:#000;color:#fff;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;display:flex;flex-direction:column}'+
 '.pindai-layar video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000}'+
 '.pindai-atas{position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:16px;background:linear-gradient(#000c,#0000)}'+
 '.pindai-atas b{font-size:19px}.pindai-atas button,.pindai-bawah button{background:#006B4F;color:#fff;border:0;border-radius:10px;padding:11px 14px;font-weight:700;font-size:15px;cursor:pointer}'+
 '.pindai-atas button.batal{background:#ffffff26;border:1px solid #ffffff66}'+
 '.pindai-tengah{position:relative;z-index:2;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px}'+
 '.pindai-kotak{position:relative;width:min(86vw,430px);aspect-ratio:16/10;border-radius:14px;box-shadow:0 0 0 9999px #00000099}'+
 '.pindai-kotak i{position:absolute;width:34px;height:34px;border:5px solid #20BD91}'+
 '.pindai-kotak i:nth-child(1){top:-3px;left:-3px;border-right:0;border-bottom:0;border-radius:14px 0 0 0}'+
 '.pindai-kotak i:nth-child(2){top:-3px;right:-3px;border-left:0;border-bottom:0;border-radius:0 14px 0 0}'+
 '.pindai-kotak i:nth-child(3){bottom:-3px;left:-3px;border-right:0;border-top:0;border-radius:0 0 0 14px}'+
 '.pindai-kotak i:nth-child(4){bottom:-3px;right:-3px;border-left:0;border-top:0;border-radius:0 0 14px 0}'+
 '.pindai-garis{position:absolute;left:4%;right:4%;height:3px;border-radius:99px;background:#ff3b30;box-shadow:0 0 12px #ff3b30;animation:pindaiGerak 1.6s ease-in-out infinite alternate}'+
 '@keyframes pindaiGerak{from{top:8%}to{top:90%}}'+
 '.pindai-kotak.berhasil i{border-color:#2ee66b}.pindai-kotak.berhasil .pindai-garis{background:#2ee66b;box-shadow:0 0 14px #2ee66b;animation:none;top:50%}'+
 '.pindai-arah{position:relative;z-index:3;margin:22px 0 0;font-size:18px;font-weight:800;text-align:center;text-shadow:0 1px 6px #000}'+
 '.pindai-status{position:relative;z-index:3;margin:8px 0 0;font-size:15px;text-align:center;color:#d9f5ea;text-shadow:0 1px 6px #000;max-width:92vw}'+
 '.pindai-bawah{position:relative;z-index:3;padding:14px 16px calc(16px + env(safe-area-inset-bottom));background:linear-gradient(#0000,#000d)}'+
 '.pindai-bawah .baris{display:flex;gap:8px}.pindai-bawah input{flex:1;min-width:0;padding:12px;border-radius:10px;border:1px solid #ffffff66;background:#ffffff1f;color:#fff;font-size:16px}'+
 '.pindai-bawah input::placeholder{color:#ffffffb3}.pindai-bawah .senter{width:100%;margin-top:8px;background:#ffffff26;border:1px solid #ffffff66}';
 document.head.appendChild(s);
}

function bunyi(){
 try{
  var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  var ctx=new AC(),o=ctx.createOscillator(),g=ctx.createGain();
  o.frequency.value=1320;g.gain.value=.12;o.connect(g);g.connect(ctx.destination);
  o.start();o.stop(ctx.currentTime+.14);
 }catch(e){}
 if(navigator.vibrate)try{navigator.vibrate(120)}catch(e){}
}

function muatZXing(){
 return new Promise(function(resolve,reject){
  if(window.ZXing&&window.ZXing.BrowserMultiFormatReader)return resolve(window.ZXing);
  var s=document.createElement('script');s.src=ZXING_URL;
  s.onload=function(){window.ZXing?resolve(window.ZXing):reject(new Error('zxing kosong'))};
  s.onerror=function(){reject(new Error('zxing gagal dimuat'))};
  document.head.appendChild(s);
 });
}

function tutup(){
 if(!aktif)return;
 var a=aktif;aktif=null;
 if(a.timer)clearTimeout(a.timer);
 if(a.petunjuk)clearTimeout(a.petunjuk);
 if(a.kontrolZXing)try{a.kontrolZXing.stop()}catch(e){}
 if(a.reader)try{a.reader.reset()}catch(e){}
 if(a.stream)a.stream.getTracks().forEach(function(t){t.stop()});
 if(a.layar&&a.layar.parentNode)a.layar.parentNode.removeChild(a.layar);
}

function berhasil(kode){
 if(!aktif||aktif.selesai)return;
 aktif.selesai=true;
 kode=String(kode||'').trim();if(!kode){aktif.selesai=false;return}
 aktif.kotak.classList.add('berhasil');
 aktif.status.textContent='✓ Barcode terbaca: '+kode;
 bunyi();
 var cb=aktif.onHasil;
 setTimeout(function(){tutup();if(cb)cb(kode)},650);
}

async function mulaiBaca(a){
 /* 1) BarcodeDetector bawaan */
 if('BarcodeDetector' in window){
  try{
   var mau=['ean_13','ean_8','upc_a','upc_e','code_128','code_39','qr_code'];
   var dukung=mau;
   if(window.BarcodeDetector.getSupportedFormats){
    var ada=await window.BarcodeDetector.getSupportedFormats();
    dukung=mau.filter(function(f){return ada.indexOf(f)>=0});
   }
   if(dukung.length){
    var det=new window.BarcodeDetector({formats:dukung});
    var gagal=0;
    var cek=async function(){
     if(aktif!==a||a.selesai)return;
     try{
      var hasil=await det.detect(a.video);
      gagal=0;
      if(hasil&&hasil.length&&hasil[0].rawValue)return berhasil(hasil[0].rawValue);
     }catch(e){
      gagal++;
      if(gagal>=8)return mulaiZXing(a);
     }
     a.timer=setTimeout(cek,180);
    };
    a.status.textContent='Mencari barcode… dekatkan barcode ke dalam kotak.';
    cek();return;
   }
  }catch(e){/* lanjut ZXing */}
 }
 mulaiZXing(a);
}

async function mulaiZXing(a){
 if(aktif!==a||a.selesai)return;
 a.status.textContent='Menyiapkan mesin pemindai…';
 try{
  var ZXing=await muatZXing();
  if(aktif!==a||a.selesai)return;
  a.reader=new ZXing.BrowserMultiFormatReader();
  a.status.textContent='Mencari barcode… dekatkan barcode ke dalam kotak.';
  var kontrol=await a.reader.decodeFromStream(a.stream,a.video,function(hasil){
   if(hasil)return berhasil(hasil.getText?hasil.getText():String(hasil));
  });
  if(kontrol)a.kontrolZXing=kontrol;
 }catch(e){
  if(aktif!==a)return;
  a.status.textContent='Mesin pemindai tidak bisa dimuat di HP ini. Ketik barcode manual di bawah, lalu ketuk Cari.';
  a.manual.focus();
 }
}

async function buka(pilihan){
 pilihan=pilihan||{};
 tutup();gaya();
 var layar=document.createElement('div');layar.className='pindai-layar';
 layar.innerHTML=
  '<video playsinline muted autoplay></video>'+
  '<div class="pindai-atas"><b></b><button type="button" class="batal">✕ Batal</button></div>'+
  '<div class="pindai-tengah"><div class="pindai-kotak"><i></i><i></i><i></i><i></i><div class="pindai-garis"></div></div>'+
  '<p class="pindai-arah">Arahkan barcode ke dalam kotak</p>'+
  '<p class="pindai-status" aria-live="polite">Membuka kamera belakang…</p></div>'+
  '<div class="pindai-bawah"><div class="baris"><input inputmode="numeric" placeholder="Atau ketik barcode manual" aria-label="Barcode manual">'+
  '<button type="button" class="cari">Cari</button></div>'+
  '<button type="button" class="senter" style="display:none">🔦 Nyalakan senter</button></div>';
 layar.querySelector('.pindai-atas b').textContent=pilihan.judul||'Pindai barcode';
 document.body.appendChild(layar);
 var a=aktif={
  layar:layar,video:layar.querySelector('video'),kotak:layar.querySelector('.pindai-kotak'),
  status:layar.querySelector('.pindai-status'),manual:layar.querySelector('input'),
  onHasil:pilihan.onHasil,selesai:false,stream:null,timer:null
 };
 layar.querySelector('.batal').onclick=function(){tutup()};
 var cariManual=function(){
  var kode=a.manual.value.trim();
  if(!kode){a.status.textContent='Ketik barcode dulu, atau arahkan kamera ke barcode.';a.manual.focus();return}
  berhasil(kode);
 };
 layar.querySelector('.cari').onclick=cariManual;
 a.manual.onkeydown=function(e){if(e.key==='Enter')cariManual()};

 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){
  a.status.textContent='Kamera tidak tersedia di HP/browser ini. Ketik barcode manual di bawah, lalu ketuk Cari.';
  a.manual.focus();return;
 }
 try{
  try{
   a.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{exact:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false});
  }catch(e1){
   a.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1280},height:{ideal:720}},audio:false});
  }
  if(aktif!==a){a.stream.getTracks().forEach(function(t){t.stop()});return}
  a.video.srcObject=a.stream;
  await a.video.play();
  /* Senter bila kamera mendukung */
  var track=a.stream.getVideoTracks()[0];
  var kap=track&&track.getCapabilities?track.getCapabilities():{};
  if(kap&&kap.torch){
   var btn=layar.querySelector('.senter');btn.style.display='';
   var nyala=false;
   btn.onclick=async function(){
    nyala=!nyala;
    try{await track.applyConstraints({advanced:[{torch:nyala}]});
     btn.textContent=nyala?'🔦 Matikan senter':'🔦 Nyalakan senter';
    }catch(e){nyala=false;a.status.textContent='Senter tidak bisa dinyalakan di kamera ini.'}
   };
  }
  a.petunjuk=setTimeout(function(){
   if(aktif===a&&!a.selesai)a.status.textContent='Belum terbaca. Dekatkan barcode, luruskan, dan pastikan cahaya cukup. Atau ketik manual di bawah.';
  },12000);
  mulaiBaca(a);
 }catch(e){
  if(aktif!==a)return;
  a.status.textContent='Izin kamera ditolak atau kamera belakang tidak bisa dibuka. Izinkan kamera, atau ketik barcode manual di bawah.';
  a.manual.focus();
 }
}

window.PemindaiBarcode={buka:buka,tutup:tutup};
})();
