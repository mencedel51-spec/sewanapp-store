/* SewanApp Store — POS Plus (Rp0, pembayaran dicatat manual).
   Fitur: kasir scan barcode, barang & jasa, varian, diskon, PPN opsional,
   backdate, tunai kembalian otomatis, QRIS/e-wallet/transfer/VA/kartu dicatat
   manual konfirmasi pemilik, utang/piutang, import/export CSV (Excel),
   label barcode, pembelian supplier (+utang supplier), pengeluaran, stok
   menipis, pelanggan poin loyalitas, pegawai komisi (+pembayaran komisi),
   role kasir/admin PIN, shift multi-kasir, dashboard grafik, laporan periode
   + produk terlaris, akuntansi sederhana (buku besar seimbang, jurnal manual),
   audit log, struk WA, mode resto: meja, QR menu, layar dapur.
   PENTING: data POS Plus tersimpan di HP ini saja (satu HP), tidak sinkron
   antar HP. Stok aplikasi utama dijaga lewat delta POS di HP ini.
   Konfigurasi: window.POSPLUS={slug,title,mode:'pos'|'stok'|'resto',sourceKey,sourceType} */
(function(){
'use strict';
var C=window.POSPLUS||{slug:'pos',title:'POS',mode:'pos'};
var KEY='sewanapp-posplus-'+C.slug+'-v1';
function hariIni(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function tglGeser(hari){var d=new Date();d.setDate(d.getDate()+hari);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function rp(n){return 'Rp'+Math.round(+n||0).toLocaleString('id-ID')}
function uid(){return Date.now()+Math.floor(Math.random()*100000)}
function bulat3(n){return Math.round((+n||0)*1000)/1000}
function qtyTampil(n){return String(bulat3(n)).replace('.',',')}
/* Angka Indonesia: "15.000" -> 15000, "15.000,50" -> 15000.5, "1,5" -> 1.5 */
function angkaIndonesia(s){
 if(typeof s==='number')return s;
 s=String(s==null?'':s).trim().replace(/rp/i,'').replace(/\s+/g,'');
 if(!s)return 0;
 var negatif=s.charAt(0)==='-';if(negatif)s=s.slice(1);
 if(s.indexOf(',')>=0)s=s.replace(/\./g,'').replace(',','.');
 else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');
 var n=parseFloat(s);
 return isNaN(n)?0:(negatif?-n:n);
}
function el(id){return document.getElementById(id)}
function val(id){var e=el(id);return e?String(e.value).trim():''}
function num(id){return angkaIndonesia(val(id))}

/* ---------- PIN: hash lokal, bukan plaintext ---------- */
/* Hash sederhana berulang (bukan keamanan bank): cukup supaya PIN tidak
   terbaca langsung dari penyimpanan. Orang yang memegang HP dan paham
   teknis tetap bisa menghapus data aplikasi. */
function hashPin(pin){
 var s='sewanapp-posplus-'+C.slug+'-'+String(pin),h1=0xdeadbeef,h2=0x41c6ce57;
 for(var putar=0;putar<1000;putar++){
  for(var i=0;i<s.length;i++){var ch=s.charCodeAt(i);
   h1=Math.imul(h1^ch,2654435761);h2=Math.imul(h2^ch,1597334677);}
  h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);
  h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);
 }
 return 'h1:'+(h2>>>0).toString(16)+(h1>>>0).toString(16);
}

/* ---------- data ---------- */
var db;
try{db=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){db=null}
if(!db||!Array.isArray(db.produk))db={produk:[],transaksi:[],pelanggan:[],pegawai:[],pengeluaran:[],pembelian:[],shift:[],audit:[],meja:[],keranjang:[]};
['transaksi','pelanggan','pegawai','pengeluaran','pembelian','shift','audit','meja','keranjang',
 'pembayaranKomisi','jurnalManual','akunTambahan'].forEach(function(k){if(!Array.isArray(db[k]))db[k]=[]});
if(!db.set)db.set={};
var setBawaan={ppn:11,ppnAktif:false,poinPer:10000,poinNilai:100,role:'admin',pinAdminHash:'',pinKasirHash:'',
 shiftAktif:null,namaUsaha:'',waOwner:'',linkBayar:''};
Object.keys(setBawaan).forEach(function(k){if(db.set[k]==null)db.set[k]=setBawaan[k]});
/* Migrasi PIN plaintext versi lama -> hash, lalu hapus plaintext. */
if(db.set.pinAdmin){db.set.pinAdminHash=hashPin(db.set.pinAdmin);delete db.set.pinAdmin}
if(db.set.pinKasir){db.set.pinKasirHash=hashPin(db.set.pinKasir);delete db.set.pinKasir}
if(!db.counterNota||typeof db.counterNota!=='object')db.counterNota={};
db.transaksi.forEach(function(t){
 var m=String(t.nota||'').match(/^POS-(\d{8})-(\d+)$/);
 if(m){var tgl=m[1].slice(0,4)+'-'+m[1].slice(4,6)+'-'+m[1].slice(6,8);
  db.counterNota[tgl]=Math.max(+db.counterNota[tgl]||0,+m[2]);}
 if(t.bayarAwal==null)t.bayarAwal=t.bayar||0;
 if(t.piutangAwal==null)t.piutangAwal=t.piutang||0;
 if(!Array.isArray(t.pembayaranPiutang))t.pembayaranPiutang=[];
 if(t.poinDiberikan==null)t.poinDiberikan=(+t.poin||0)>0;
});
db.pembelian.forEach(function(b){
 if(b.terbayar==null)b.terbayar=b.total||0;
 if(!Array.isArray(b.pembayaranUtang))b.pembayaranUtang=[];
});
db.produk.forEach(function(p){if(p.aktif==null)p.aktif=true});
/* Delta stok/status dapur POS untuk sesi ini. Saat halaman dibuka ulang,
   aplikasi utama memuat penyimpanan yang sudah memuat delta sesi lalu,
   jadi delta sesi ini mulai dari nol lagi. */
db.deltaSumber={};db.statusDapur={};
/* Mode kasir tanpa PIN admin tidak aman (kasir bisa kembali jadi admin):
   kembalikan ke admin supaya pemilik mengatur PIN dulu. */
var peringatanPin='';
if(db.set.role==='kasir'&&!db.set.pinAdminHash){
 db.set.role='admin';
 peringatanPin='Mode kasir dimatikan karena PIN admin belum diatur. Atur PIN admin di Pengaturan POS Plus sebelum memakai mode kasir.';
}
function simpanTanpaRender(){try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){}}
simpanTanpaRender();

function shiftBerjalan(){return db.shift.find(function(x){return x.id===db.set.shiftAktif})||null}
function namaKasirAktif(){var sh=shiftBerjalan();return sh?sh.kasir:''}
function audit(aksi,detail){
 db.audit.unshift({id:uid(),waktu:new Date().toISOString(),role:db.set.role,kasir:namaKasirAktif(),aksi:aksi,detail:detail||''});
 db.audit=db.audit.slice(0,500);
}
function alertKu(p){if(window.sewanAlert)sewanAlert(p);else alert(p)}
function konfirm(p,ya){if(window.sewanConfirm)sewanConfirm(p,ya);else if(confirm(p))ya()}
function promptKu(pesan,saatIsi,pilihan){
 if(window.sewanPrompt){sewanPrompt(pesan,saatIsi,pilihan||{});return true}
 var v=prompt(pesan);if(v!==null)saatIsi(v);return true;
}
/* Toast kecil + bunyi/getar, pengganti alert tiap scan. */
var toastTimer=null;
function bunyi(){
 try{var AC=window.AudioContext||window.webkitAudioContext;if(AC){
  var ctx=new AC(),o=ctx.createOscillator(),g=ctx.createGain();
  o.frequency.value=1320;g.gain.value=.1;o.connect(g);g.connect(ctx.destination);
  o.start();o.stop(ctx.currentTime+.12);}}catch(e){}
 if(navigator.vibrate)try{navigator.vibrate(80)}catch(e){}
}
function toast(pesan){
 var t=el('pp-toast');
 if(!t){t=document.createElement('div');t.id='pp-toast';t.setAttribute('role','status');
  t.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:9000;'+
   'background:#172A35;color:#fff;padding:12px 18px;border-radius:12px;font-size:15px;font-weight:700;'+
   'max-width:92vw;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.35);display:none';
  document.body.appendChild(t);}
 t.textContent=pesan;t.style.display='block';
 if(toastTimer)clearTimeout(toastTimer);
 toastTimer=setTimeout(function(){t.style.display='none'},2600);
}
/* Gerbang admin: semua fungsi sensitif lewat sini. */
function adminSaja(aksi){
 if(db.set.role==='admin')return true;
 audit('Ditolak mode kasir',aksi);simpanTanpaRender();
 alertKu('Mode kasir tidak bisa '+aksi+'. Minta admin masuk mode admin dengan PIN.');
 return false;
}

/* ---------- WhatsApp ---------- */
function waNomor(n){
 n=String(n||'').replace(/\D/g,'');
 if(n.indexOf('0')===0)n='62'+n.slice(1);
 else if(n.indexOf('8')===0)n='62'+n;
 return n;
}
function waValid(n){return /^628\d{8,12}$/.test(waNomor(n))}
function bukaWa(nomor,teks){
 if(window.sewanBukaWa){sewanBukaWa(nomor,teks);return}
 var n=waNomor(nomor),q='?text='+encodeURIComponent(teks);
 window.open(n?'https://wa.me/'+n+q:'https://api.whatsapp.com/send'+q,'_blank');
}

/* ---------- CSV ---------- */
function csvUnduh(rows,nama,aksiAudit){
 var csv=rows.map(function(r){return r.map(function(x){
  var t=String(x==null?'':x).replace(/"/g,'""');
  if(/^[=+\-@]/.test(t))t="'"+t;
  return '"'+t+'"'}).join(';')}).join('\n');
 if(aksiAudit){audit('Export '+aksiAudit,nama);simpanTanpaRender()}
 if(window.sewanUnduhCsv)sewanUnduhCsv(csv,nama,'POS Plus '+C.title);
 else alertKu('Unduh CSV tidak tersedia di browser ini.');
}
/* Parser CSV berkutip penuh: koma/titik koma di dalam kutip, kutip ganda,
   dan baris baru di dalam kutip ditangani. */
function parseCsv(teks){
 teks=String(teks||'').replace(/^\ufeff/,'');
 var barisPertama=teks.split(/\r?\n/)[0]||'';
 var tanpaKutip=barisPertama.replace(/"([^"]|"")*"/g,'');
 var pemisah=(tanpaKutip.split(';').length>=tanpaKutip.split(',').length)?';':',';
 var rows=[],row=[],sel='',dalamKutip=false,i,ch;
 for(i=0;i<teks.length;i++){ch=teks[i];
  if(dalamKutip){
   if(ch==='"'){if(teks[i+1]==='"'){sel+='"';i++}else dalamKutip=false}
   else sel+=ch;
  }else if(ch==='"'&&sel===''){dalamKutip=true}
  else if(ch===pemisah){row.push(sel);sel=''}
  else if(ch==='\n'||ch==='\r'){
   if(ch==='\r'&&teks[i+1]==='\n')i++;
   row.push(sel);sel='';rows.push(row);row=[];
  }else sel+=ch;
 }
 if(sel!==''||row.length){row.push(sel);rows.push(row)}
 return rows.filter(function(r){return r.some(function(x){return String(x).trim()!==''})})
  .map(function(r){return r.map(function(x){return String(x).trim()})});
}

/* ---------- stok aplikasi utama: delta POS satu HP ----------
   Aplikasi utama menyimpan datanya di memori halaman; menulis localStorage
   saja akan ditimpa balik saat aplikasi utama menyimpan. Karena itu POS:
   1) bila host mengekspos memorinya (window.__sewanApp), ubah langsung di
      memori host, simpan, render host, dan picu sinkron host;
   2) bila tidak, tulis penyimpanan + catat delta sesi ini, lalu cegat
      penulisan penyimpanan host berikutnya supaya delta diterapkan lagi
      (tidak tertimpa), dan kirim event 'posplus-sumber-berubah'.
   Tampilan aplikasi utama bisa baru berubah setelah halaman dibuka ulang.
   Data POS sendiri tetap satu HP, tidak sinkron antar HP. */
var setItemAsli=null;
try{setItemAsli=localStorage.setItem.bind(localStorage)}catch(e){}
function daftarSumber(s){return (s&&(s.barang||s.produk||s.menu))||[]}
function terapkanDelta(s){
 if(!s)return false;
 var berubah=false,daftar=daftarSumber(s);
 Object.keys(db.deltaSumber).forEach(function(id){
  var b=daftar.find(function(x){return String(x.id)===String(id)});
  if(!b){delete db.deltaSumber[id];return}
  var d=db.deltaSumber[id];if(!d)return;
  if(C.sourceType==='warung'){if(b.porsi!=null){b.porsi=Math.max(0,bulat3(b.porsi+d));berubah=true}}
  else if(b.stok!=null){b.stok=Math.max(0,bulat3((+b.stok||0)+d));berubah=true}
 });
 if(Array.isArray(s.pesanan))Object.keys(db.statusDapur).forEach(function(id){
  var p=s.pesanan.find(function(x){return String(x.id)===String(id)});
  if(!p){delete db.statusDapur[id];return}
  if((+p.status||0)!==4&&(+p.status||0)<db.statusDapur[id]){p.status=db.statusDapur[id];berubah=true}
 });
 return berubah;
}
function adaDelta(){
 return Object.keys(db.deltaSumber).length>0||Object.keys(db.statusDapur).length>0;
}
if(C.sourceKey&&setItemAsli){
 /* Cegat lewat Storage.prototype: menugaskan localStorage.setItem langsung
    justru tersimpan sebagai item bernama "setItem", bukan menimpa fungsi. */
 window.__posPlusSaringTulis=function(k,v){
  if(k===C.sourceKey&&adaDelta()){
   try{var s=JSON.parse(v);if(s&&terapkanDelta(s))v=JSON.stringify(s)}catch(e){}
  }
  return v;
 };
 try{
  if(window.Storage&&Storage.prototype&&!Storage.prototype.__posPlusDelta){
   var setItemProto=Storage.prototype.setItem;
   window.__posPlusSetItemAsli=function(k,v){return setItemProto.call(localStorage,k,v)};
   Storage.prototype.setItem=function(k,v){
    if(this===localStorage&&window.__posPlusSaringTulis)v=window.__posPlusSaringTulis(k,v);
    return setItemProto.call(this,k,v);
   };
   Storage.prototype.__posPlusDelta=true;
  }
  if(window.__posPlusSetItemAsli)setItemAsli=window.__posPlusSetItemAsli;
 }catch(e){}
 window.addEventListener('storage',function(e){
  if(e.key!==C.sourceKey||!adaDelta()||!e.newValue)return;
  try{var s=JSON.parse(e.newValue);
   if(s&&terapkanDelta(s))setItemAsli(C.sourceKey,JSON.stringify(s));}catch(err){}
 });
}
function kabariSumberBerubah(detail){
 try{window.dispatchEvent(new CustomEvent('posplus-sumber-berubah',{detail:detail||{}}))}catch(e){}
}
function bacaSumber(){
 if(!C.sourceKey)return null;
 try{return JSON.parse(localStorage.getItem(C.sourceKey)||'null')}catch(e){return null}
}
/* Ubah stok/porsi satu barang sumber sebesar delta (+/-). */
function ubahStokSumber(sourceId,delta){
 if(!C.sourceKey||sourceId==null||!delta)return;
 var hostDb=(window.__sewanApp&&window.__sewanApp.db)||null;
 if(hostDb){
  var hb=daftarSumber(hostDb).find(function(x){return String(x.id)===String(sourceId)});
  if(hb){
   if(C.sourceType==='warung'){if(hb.porsi!=null)hb.porsi=Math.max(0,bulat3(hb.porsi+delta))}
   else if(hb.stok!=null)hb.stok=Math.max(0,bulat3((+hb.stok||0)+delta));
   if(setItemAsli)try{setItemAsli(C.sourceKey,JSON.stringify(hostDb))}catch(e){}
   if(typeof window.render==='function')try{window.render()}catch(e){}
   if(window.SewanSync&&SewanSync.push)try{SewanSync.push()}catch(e){}
   kabariSumberBerubah({sourceId:sourceId,delta:delta});
   return;
  }
 }
 var s=bacaSumber();if(!s)return;
 var b=daftarSumber(s).find(function(x){return String(x.id)===String(sourceId)});
 if(!b)return;
 if(C.sourceType==='warung'){if(b.porsi==null)return;b.porsi=Math.max(0,bulat3(b.porsi+delta))}
 else{if(b.stok==null)return;b.stok=Math.max(0,bulat3((+b.stok||0)+delta))}
 db.deltaSumber[sourceId]=bulat3((+db.deltaSumber[sourceId]||0)+delta);
 if(!db.deltaSumber[sourceId])delete db.deltaSumber[sourceId];
 if(setItemAsli)try{setItemAsli(C.sourceKey,JSON.stringify(s))}catch(e){}
 kabariSumberBerubah({sourceId:sourceId,delta:delta});
}

/* ---------- impor produk dari data aplikasi utama ---------- */
function isContoh(b){return !!b&&(b.contoh===true||/^contoh:/i.test(String(b.nama||'')))}
function produkSumber(){
 var out=[],s=bacaSumber();if(!s)return out;
 if(C.sourceType==='kasir')(s.barang||[]).forEach(function(b){
  if(isContoh(b)||b.aktif===false)return;
  var jasa=b.kat==='Layanan';
  out.push({sourceId:b.id,nama:b.nama,jenis:jasa?'Jasa':'Barang',varian:'',kategori:b.kat||'',
   barcode:b.barcode||'',harga:+b.harga||0,modal:+b.modal||0,modalKosong:!(+b.modal>0),
   stok:jasa?0:(+b.stok||0),stokTakTerbatas:jasa,stokMin:+b.stokMin||5,
   satuan:b.satuanKecil||'',hargaGrosir:+b.grosirHarga||0,qtyGrosir:+b.grosirQty||0,desimal:false});
 });
 if(C.sourceType==='rekapku')(s.produk||[]).forEach(function(b){
  if(isContoh(b)||b.aktif===false)return;
  out.push({sourceId:b.id,nama:b.nama,jenis:'Barang',varian:'',kategori:b.kategori||'',
   barcode:b.barcode||'',harga:+b.harga||0,modal:+b.modal||0,modalKosong:!(+b.modal>0),
   stok:b.stok==null?0:+b.stok,stokTakTerbatas:b.stok==null,stokMin:5,satuan:'',
   hargaGrosir:0,qtyGrosir:0,desimal:false});
 });
 if(C.sourceType==='sembako')(s.barang||[]).forEach(function(b){
  if(isContoh(b)||b.aktif===false)return;
  var isi=+b.isiBesar||0;
  out.push({sourceId:b.id,nama:b.nama,jenis:'Barang',varian:'',kategori:'',
   barcode:b.barcode||'',harga:+b.ecer||0,modal:+b.modal||0,modalKosong:!(+b.modal>0),
   stok:+b.stok||0,stokTakTerbatas:false,stokMin:+b.batas||5,
   satuan:b.satuanKecil||b.satuan||'pcs',
   hargaGrosir:(isi>1&&+b.grosir>0)?Math.round(+b.grosir/isi):0,
   qtyGrosir:(isi>1&&+b.grosir>0)?isi:0,
   satuanGrosir:b.satuanBesar||'',
   desimal:/^(kg|liter|ons|gram|ml)$/i.test(String(b.satuanKecil||''))});
 });
 if(C.sourceType==='stok')(s.barang||[]).forEach(function(b){
  if(isContoh(b)||b.aktif===false)return;
  /* Harga di Stok & Gudang adalah harga modal/nilai, BUKAN harga jual.
     Harga jual POS mulai 0 dan harus diatur admin; jangan jual harga modal. */
  out.push({sourceId:b.id,nama:b.nama,jenis:'Barang',varian:'',kategori:'',
   barcode:b.barcode||'',harga:0,hargaBelumDiatur:true,modal:+b.modal||0,
   modalKosong:!(+b.modal>0),stok:+b.stok||0,stokTakTerbatas:false,stokMin:+b.batas||5,
   satuan:b.satuan||'',hargaGrosir:0,qtyGrosir:0,
   desimal:/^(kg|liter|ons|gram|ml)$/i.test(String(b.satuan||''))});
 });
 if(C.sourceType==='warung')(s.menu||[]).forEach(function(b){
  if(isContoh(b)||b.tersedia===false)return;
  out.push({sourceId:b.id,nama:b.nama,jenis:'Barang',varian:'',kategori:b.kategori||'',
   barcode:'',harga:+b.harga||0,modal:0,modalKosong:true,
   stok:b.porsi==null?0:+b.porsi,stokTakTerbatas:b.porsi==null,stokMin:5,satuan:'porsi',
   hargaGrosir:0,qtyGrosir:0,desimal:false});
 });
 return out;
}

/* ---------- keranjang & transaksi ---------- */
function produkById(id){return db.produk.find(function(p){return p.id===id})}
function hargaEfektif(p,qty){
 if(p.hargaGrosir>0&&p.qtyGrosir>0&&qty>=p.qtyGrosir)return p.hargaGrosir;
 return p.harga;
}
function subtotal(){
 return db.keranjang.reduce(function(s,k){var p=produkById(k.id);
  return s+(p?Math.round(hargaEfektif(p,k.qty)*k.qty):0)},0);
}
function hitung(){
 var sub=subtotal();
 var diskonRp=Math.min(sub,Math.max(0,num('pp-diskon')));
 var diskonPersen=Math.min(100,Math.max(0,num('pp-diskon-persen')));
 var diskon=diskonRp+Math.round((sub-diskonRp)*diskonPersen/100);
 var dasar=Math.max(0,sub-diskon);
 var ppn=db.set.ppnAktif?Math.round(dasar*(+db.set.ppn||0)/100):0;
 return{sub:sub,diskon:diskon,ppn:ppn,total:dasar+ppn};
}
function stokCukup(p,qty){
 return p.jenis==='Jasa'||p.stokTakTerbatas||qty<=p.stok;
}
function masukKeranjang(id){
 var p=produkById(id);if(!p)return false;
 if(p.aktif===false){toast(p.nama+' nonaktif, tidak bisa dijual.');return false}
 if(!(p.harga>0)){toast('Harga jual '+p.nama+' belum diatur. Admin: Edit produk, isi harga jual dulu.');return false}
 var k=db.keranjang.find(function(x){return x.id===id});
 var langkah=p.desimal?0.5:1;
 var qtyBaru=bulat3((k?k.qty:0)+langkah);
 if(!stokCukup(p,qtyBaru)){toast('Stok '+p.nama+' tidak cukup (sisa '+qtyTampil(p.stok)+').');return false}
 if(k)k.qty=qtyBaru;else db.keranjang.push({id:id,qty:langkah});
 simpan();
 toast(p.nama+(p.varian?' ('+p.varian+')':'')+' x'+qtyTampil(qtyBaru)+' · total '+rp(hitung().total));
 return true;
}
function ubahQty(id,d){
 var k=db.keranjang.find(function(x){return x.id===id});if(!k)return;
 var p=produkById(id);if(!p)return;
 var langkah=p.desimal?0.5:1;
 var qtyBaru=bulat3(k.qty+d*langkah);
 if(qtyBaru>0&&!stokCukup(p,qtyBaru))return toast('Stok tidak cukup (sisa '+qtyTampil(p.stok)+').');
 k.qty=qtyBaru;
 if(k.qty<=0)db.keranjang=db.keranjang.filter(function(x){return x.id!==id});
 simpan();
}
function aturQty(id,nilai){
 var k=db.keranjang.find(function(x){return x.id===id});if(!k)return;
 var p=produkById(id);if(!p)return;
 var qty=bulat3(angkaIndonesia(nilai));
 if(qty<=0){db.keranjang=db.keranjang.filter(function(x){return x.id!==id});simpan();return}
 if(!stokCukup(p,qty)){toast('Stok tidak cukup (sisa '+qtyTampil(p.stok)+').');simpan();return}
 k.qty=qty;simpan();
}
var pilihanVarian=null; /* {kode, ids:[...]} bila satu barcode dipakai beberapa varian */
function cariBarcode(kode){
 kode=String(kode||'').trim();
 if(!kode){toast('Ketik atau pindai barcode dulu.');return 'kosong'}
 var cocok=db.produk.filter(function(x){return x.barcode&&String(x.barcode).trim()===kode&&x.aktif!==false});
 if(!cocok.length){
  alertKu('Barcode '+kode+' belum dikenal. Tambahkan produknya di bagian Produk & varian (admin), isi barcode yang sama.');
  return 'tidak-dikenal';
 }
 if(cocok.length>1){
  pilihanVarian={kode:kode,ids:cocok.map(function(p){return p.id})};
  simpan();
  toast('Barcode itu dipakai '+cocok.length+' varian. Pilih variannya di bawah kotak barcode.');
  var w=el('pp-pilih-varian');if(w)w.scrollIntoView({behavior:'smooth'});
  return 'pilih-varian';
 }
 pilihanVarian=null;
 var ok=masukKeranjang(cocok[0].id);
 if(ok){var inp=el('pp-barcode');if(inp)inp.value=''}
 return ok?'masuk':'gagal';
}
function pilihVarian(id){pilihanVarian=null;masukKeranjang(id)}
function notaBerikutnya(tanggal){
 db.counterNota[tanggal]=(+db.counterNota[tanggal]||0)+1;
 return 'POS-'+tanggal.replace(/-/g,'')+'-'+String(db.counterNota[tanggal]).padStart(4,'0');
}
function pelangganByNama(nama){
 return db.pelanggan.find(function(x){return x.nama.toLowerCase()===String(nama).toLowerCase()});
}
/* Poin hanya diberikan setelah pembayaran terkonfirmasi DAN lunas. */
function beriPoinBilaLunas(trx){
 if(!trx.pelanggan||trx.poinDiberikan||trx.batal)return 0;
 if((+trx.piutang||0)>0)return 0;
 if(trx.konfirmasi!=='Selesai'&&trx.konfirmasi!=='Sudah dikonfirmasi pemilik')return 0;
 var pl=pelangganByNama(trx.pelanggan);
 if(!pl){pl={id:uid(),nama:trx.pelanggan,wa:trx.wa||'',poin:0};db.pelanggan.push(pl)}
 var poin=db.set.poinPer>0?Math.floor(trx.total/db.set.poinPer):0;
 pl.poin=(+pl.poin||0)+poin;
 trx.poin=poin;trx.poinDiberikan=true;
 return poin;
}
function checkout(){
 if(db.set.role==='kasir'&&!db.set.shiftAktif)return alertKu('Mulai shift kasir dulu di bagian Pelanggan, pegawai & shift.');
 if(!db.keranjang.length)return alertKu('Keranjang masih kosong. Ketuk produk atau pindai barcode dulu.');
 var h=hitung(),metode=val('pp-metode')||'Tunai';
 var pelangganNama=val('pp-pelanggan'),wa=val('pp-wa');
 var bayar=num('pp-bayar');
 var tanggal=val('pp-tanggal')||hariIni();
 if(tanggal>hariIni())return alertKu('Tanggal transaksi tidak boleh di masa depan. Backdate boleh, tanggal besok tidak.');
 if(wa&&!waValid(wa))return alertKu('Nomor WhatsApp pelanggan tidak valid. Contoh: 081234567890.');
 for(var i=0;i<db.keranjang.length;i++){
  var p0=produkById(db.keranjang[i].id);
  if(!p0||p0.aktif===false)return alertKu('Ada produk nonaktif di keranjang. Hapus dulu dari keranjang.');
  if(!(p0.harga>0))return alertKu('Harga jual '+p0.nama+' belum diatur. Admin atur harga jual dulu, jangan jual harga modal.');
  if(!stokCukup(p0,db.keranjang[i].qty))return alertKu('Stok '+p0.nama+' tidak cukup (sisa '+qtyTampil(p0.stok)+').');
 }
 if(metode==='Tunai'&&bayar<h.total)return alertKu('Uang bayar kurang dari total '+rp(h.total)+'.');
 if(metode==='Utang'&&!pelangganNama)return alertKu('Isi nama pelanggan untuk utang/piutang.');
 var pegawaiId=+val('pp-pegawai')||null;
 var pegawai=db.pegawai.find(function(x){return x.id===pegawaiId});
 var komisi=0;
 if(pegawai)komisi=pegawai.komisiJenis==='persen'?Math.round(h.total*(+pegawai.komisi||0)/100):(+pegawai.komisi||0);
 var items=db.keranjang.map(function(k){var p=produkById(k.id);
  return{id:k.id,sourceId:p?p.sourceId:null,nama:p?p.nama:'',varian:p?p.varian:'',
   kategori:p?p.kategori||'':'',jenis:p?p.jenis:'Barang',qty:k.qty,
   harga:p?hargaEfektif(p,k.qty):0,modal:p?p.modal:0,modalKosong:p?!!p.modalKosong||!(p.modal>0):true,
   satuan:p?p.satuan||'':''}});
 items.forEach(function(it){var p=produkById(it.id);
  if(p&&p.jenis!=='Jasa'&&!p.stokTakTerbatas){p.stok=bulat3(Math.max(0,p.stok-it.qty));ubahStokSumber(it.sourceId,-it.qty)}});
 /* Uang diterima: tunai boleh lebih (kembalian); non-tunai kosong = lunas
    penuh; utang: isian uang = DP. Piutang = sisa yang belum diterima. */
 var diterima,kembalian=0;
 if(metode==='Tunai'){diterima=bayar;kembalian=Math.max(0,bayar-h.total)}
 else if(metode==='Utang'){diterima=Math.min(Math.max(0,bayar),h.total)}
 else{diterima=bayar>0?Math.min(bayar,h.total):h.total}
 var piutang=Math.max(0,h.total-diterima);
 if(pelangganNama){
  var pl=pelangganByNama(pelangganNama);
  if(!pl){pl={id:uid(),nama:pelangganNama,wa:wa,poin:0};db.pelanggan.push(pl)}
  if(wa)pl.wa=wa;
 }
 var trx={id:uid(),nota:notaBerikutnya(tanggal),tanggal:tanggal,waktu:new Date().toISOString(),
  items:items,subtotal:h.sub,diskon:h.diskon,ppn:h.ppn,total:h.total,metode:metode,
  bayar:diterima,bayarAwal:diterima,kembalian:kembalian,piutang:piutang,piutangAwal:piutang,
  pembayaranPiutang:[],pelanggan:pelangganNama,wa:wa,pegawai:pegawai?pegawai.nama:'',
  komisi:komisi,poin:0,poinDiberikan:false,shiftId:db.set.shiftAktif,role:db.set.role,
  kasir:namaKasirAktif(),batal:false,
  hppBelumDiisi:items.some(function(it){return it.jenis!=='Jasa'&&it.modalKosong}),
  konfirmasi:(metode==='Tunai'||metode==='Utang')?'Selesai':'Menunggu konfirmasi pemilik'};
 db.transaksi.unshift(trx);
 var poin=beriPoinBilaLunas(trx);
 audit('Transaksi '+trx.nota,metode+' '+rp(h.total)+(pelangganNama?' · '+pelangganNama:''));
 db.keranjang=[];pilihanVarian=null;
 bersihkanForm(['pp-pelanggan','pp-wa','pp-bayar','pp-diskon','pp-diskon-persen','pp-barcode',
  'pp-metode','pp-pegawai']);
 simpan();bunyi();
 alertKu('Transaksi '+trx.nota+' selesai. Total '+rp(h.total)+
  (metode==='Tunai'?'. Kembalian '+rp(kembalian):'')+
  (piutang?'. Piutang tercatat '+rp(piutang):'')+
  (poin?'. Poin pelanggan +'+poin:
   (pelangganNama?'. Poin diberikan setelah pembayaran terkonfirmasi dan lunas.':''))+
  (trx.konfirmasi!=='Selesai'?'. Pembayaran '+metode+' dicatat manual — pastikan uang benar-benar masuk, lalu admin ketuk Konfirmasi di riwayat.':''));
}
function konfirmasiBayar(id){
 if(!adminSaja('mengonfirmasi uang masuk'))return;
 var t=db.transaksi.find(function(x){return x.id===id});if(!t||t.batal)return;
 t.konfirmasi='Sudah dikonfirmasi pemilik';
 var poin=beriPoinBilaLunas(t);
 audit('Konfirmasi pembayaran',t.nota+' '+t.metode+' '+rp(t.total));simpan();
 alertKu('Pembayaran '+t.nota+' ditandai sudah masuk.'+(poin?' Poin pelanggan +'+poin+'.':''));
}
function bayarPiutang(id){
 if(!adminSaja('menerima pembayaran piutang'))return;
 var t=db.transaksi.find(function(x){return x.id===id});if(!t||!t.piutang||t.batal)return;
 promptKu('Bayar piutang '+t.pelanggan+' (sisa '+rp(t.piutang)+'). Jumlah dibayar (Rp):',function(j){
  j=angkaIndonesia(j);if(!j||j<=0)return;
  var dibayar=Math.min(j,t.piutang);t.piutang-=dibayar;t.bayar+=dibayar;
  t.pembayaranPiutang.push({tanggal:hariIni(),jumlah:dibayar,shiftId:db.set.shiftAktif,kasir:namaKasirAktif()});
  var poin=beriPoinBilaLunas(t);
  audit('Bayar piutang',t.nota+' '+rp(dibayar));simpan();
  alertKu((t.piutang?'Sisa piutang '+rp(t.piutang):'Piutang '+t.pelanggan+' lunas.')+(poin?' Poin +'+poin+'.':''));
 },{inputType:'number',placeholder:'Contoh: 20000'});
}
function batalTransaksi(id){
 if(!adminSaja('membatalkan transaksi'))return;
 var t=db.transaksi.find(function(x){return x.id===id});if(!t||t.batal)return;
 konfirm('Batalkan transaksi '+t.nota+' '+rp(t.total)+'? Stok dan poin dikembalikan, catatan transaksi tetap tersimpan sebagai DIBATALKAN.',function(){
  (t.items||[]).forEach(function(it){var p=produkById(it.id);
   if(p&&p.jenis!=='Jasa'&&!p.stokTakTerbatas){p.stok=bulat3(p.stok+it.qty);ubahStokSumber(it.sourceId,it.qty)}});
  var catatanPoin='';
  if(t.poinDiberikan&&t.poin>0&&t.pelanggan){
   var pl=pelangganByNama(t.pelanggan);
   if(pl){var sebelum=+pl.poin||0;pl.poin=Math.max(0,sebelum-t.poin);
    if(sebelum<t.poin)catatanPoin=' Poin pelanggan hanya tersisa '+sebelum+', selisih '+(t.poin-sebelum)+' poin sudah terpakai.';
    t.poinDibalik=Math.min(sebelum,t.poin);}
  }
  t.batal=true;t.batalPada=hariIni();t.piutang=0;
  audit('Batal transaksi',t.nota+' '+rp(t.total)+catatanPoin);simpan();
  alertKu('Transaksi '+t.nota+' dibatalkan. Stok dikembalikan.'+catatanPoin);
 });
}
function strukTeks(t){
 var baris=['*'+(db.set.namaUsaha||C.title)+'*','Nota '+t.nota+' · '+t.tanggal+(t.batal?' · DIBATALKAN':'')];
 (t.items||[]).forEach(function(it){baris.push('- '+it.nama+(it.varian?' ('+it.varian+')':'')+
  ' x'+qtyTampil(it.qty)+(it.satuan?' '+it.satuan:'')+' = '+rp(it.harga*it.qty))});
 baris.push('Subtotal: '+rp(t.subtotal));
 if(t.diskon)baris.push('Diskon: -'+rp(t.diskon));
 if(t.ppn)baris.push('PPN: '+rp(t.ppn));
 baris.push('*Total: '+rp(t.total)+'*','Bayar ('+t.metode+'): '+rp(t.bayar));
 if(t.kembalian)baris.push('Kembalian: '+rp(t.kembalian));
 if(t.piutang)baris.push('Sisa piutang: '+rp(t.piutang));
 if(db.set.linkBayar&&t.piutang)baris.push('Link bayar: '+db.set.linkBayar);
 baris.push('Terima kasih.');
 return baris.join('\n');
}

/* ---------- produk, pembelian, pengeluaran ---------- */
var editProdukId=null,editPelangganId=null,editPegawaiId=null;
function barcodeBentrok(barcode,varian,kecualiId){
 return db.produk.some(function(p){return p.id!==kecualiId&&p.barcode&&barcode&&
  String(p.barcode).trim()===barcode&&
  String(p.varian||'').toLowerCase()===String(varian||'').toLowerCase()});
}
function simpanProduk(){
 if(!adminSaja(editProdukId?'mengedit produk':'menambah produk'))return;
 var nama=val('pp-p-nama'),harga=num('pp-p-harga');
 if(!nama)return alertKu('Isi nama produk dulu.');
 if(harga<0)return alertKu('Harga jual tidak boleh minus.');
 var barcode=val('pp-p-barcode'),varian=val('pp-p-varian');
 if(barcode&&barcodeBentrok(barcode,varian,editProdukId))
  return alertKu('Barcode itu sudah dipakai produk dengan varian yang sama. Barcode sama hanya boleh untuk varian berbeda.');
 var data={nama:nama,jenis:val('pp-p-jenis')||'Barang',varian:varian,kategori:val('pp-p-kategori'),
  barcode:barcode,harga:harga,hargaBelumDiatur:!(harga>0),modal:num('pp-p-modal'),
  modalKosong:!(num('pp-p-modal')>0),stok:num('pp-p-stok'),stokMin:num('pp-p-stokmin')||5,
  satuan:val('pp-p-satuan'),hargaGrosir:num('pp-p-grosir'),qtyGrosir:num('pp-p-qtygrosir'),
  desimal:!!(el('pp-p-desimal')&&el('pp-p-desimal').checked)};
 var p=editProdukId?produkById(editProdukId):null;
 if(p){Object.assign(p,data);audit('Edit produk',nama)}
 else{db.produk.push(Object.assign({id:uid(),sourceId:null,aktif:true,stokTakTerbatas:data.jenis==='Jasa'},data));
  audit('Tambah produk',nama)}
 editProdukId=null;
 bersihkanForm(['pp-p-nama','pp-p-varian','pp-p-kategori','pp-p-barcode','pp-p-harga','pp-p-modal',
  'pp-p-stok','pp-p-satuan','pp-p-grosir','pp-p-qtygrosir','pp-p-desimal']);
 simpan();
 var samaBarcode=barcode?db.produk.filter(function(x){return x.barcode===barcode}).length:0;
 toast(nama+' tersimpan.'+(samaBarcode>1?' Barcode dipakai '+samaBarcode+' varian: saat scan, kasir memilih varian.':''));
}
function editProduk(id){
 if(!adminSaja('mengedit produk'))return;
 var p=produkById(id);if(!p)return;
 editProdukId=id;
 var isi=function(eid,v){var e=el(eid);if(e)e.value=v==null?'':v};
 isi('pp-p-nama',p.nama);isi('pp-p-jenis',p.jenis);isi('pp-p-varian',p.varian);
 isi('pp-p-kategori',p.kategori);isi('pp-p-barcode',p.barcode);
 isi('pp-p-harga',p.harga>0?p.harga:'');isi('pp-p-modal',p.modal>0?p.modal:'');
 isi('pp-p-stok',p.stok);isi('pp-p-stokmin',p.stokMin);isi('pp-p-satuan',p.satuan);
 isi('pp-p-grosir',p.hargaGrosir>0?p.hargaGrosir:'');isi('pp-p-qtygrosir',p.qtyGrosir>0?p.qtyGrosir:'');
 if(el('pp-p-desimal'))el('pp-p-desimal').checked=!!p.desimal;
 if(el('pp-tombol-produk'))el('pp-tombol-produk').textContent='Simpan perubahan produk';
 if(el('pp-batal-edit-produk'))el('pp-batal-edit-produk').style.display='';
 var f=el('pp-p-nama');if(f){f.scrollIntoView({behavior:'smooth'});f.focus()}
 toast('Mengedit '+p.nama+(p.hargaBelumDiatur?' — isi harga jualnya, jangan harga modal.':''));
}
function batalEditProduk(){
 editProdukId=null;
 bersihkanForm(['pp-p-nama','pp-p-varian','pp-p-kategori','pp-p-barcode','pp-p-harga','pp-p-modal',
  'pp-p-stok','pp-p-satuan','pp-p-grosir','pp-p-qtygrosir','pp-p-desimal']);
 simpan();
}
function hapusProduk(id){
 if(!adminSaja('menghapus produk'))return;
 var p=produkById(id);if(!p)return;
 konfirm('Hapus produk '+p.nama+(p.varian?' ('+p.varian+')':'')+'?',function(){
  db.produk=db.produk.filter(function(x){return x.id!==id});
  db.keranjang=db.keranjang.filter(function(k){return k.id!==id});
  if(editProdukId===id)editProdukId=null;
  audit('Hapus produk',p.nama);simpan();});
}
function ubahAktifProduk(id){
 if(!adminSaja('mengaktifkan/menonaktifkan produk'))return;
 var p=produkById(id);if(!p)return;
 p.aktif=p.aktif===false;
 audit((p.aktif?'Aktifkan':'Nonaktifkan')+' produk',p.nama);simpan();
}
function imporDariAplikasi(){
 if(!adminSaja('mengimpor produk'))return;
 var sumber=produkSumber();
 if(!sumber.length)return alertKu('Belum ada produk asli aktif di data utama aplikasi ini (data contoh/nonaktif tidak diimpor). Tambahkan dulu di formulir utama, atau tambah produk POS Plus di bawah.');
 var baru=0,diperbarui=0,dinonaktifkan=0,idsSumber={};
 sumber.forEach(function(s){
  idsSumber[String(s.sourceId)]=true;
  var ada=db.produk.find(function(p){return p.sourceId!=null&&String(p.sourceId)===String(s.sourceId)});
  if(ada){
   ada.nama=s.nama;ada.jenis=s.jenis;ada.kategori=s.kategori;ada.modal=s.modal;
   ada.modalKosong=s.modalKosong;ada.stok=s.stok;ada.stokTakTerbatas=s.stokTakTerbatas;
   ada.stokMin=s.stokMin;ada.satuan=s.satuan;ada.desimal=s.desimal;ada.aktif=true;
   if(s.barcode)ada.barcode=s.barcode;
   if(s.harga>0){ada.harga=s.harga;ada.hargaBelumDiatur=false}
   else if(!(ada.harga>0))ada.hargaBelumDiatur=true;
   if(s.hargaGrosir>0){ada.hargaGrosir=s.hargaGrosir;ada.qtyGrosir=s.qtyGrosir}
   diperbarui++;
  }else{db.produk.push(Object.assign({id:uid(),aktif:true},s));baru++}
 });
 db.produk.forEach(function(p){
  if(p.sourceId!=null&&!idsSumber[String(p.sourceId)]&&p.aktif!==false){
   p.aktif=false;dinonaktifkan++;}
 });
 audit('Impor produk aplikasi',baru+' baru, '+diperbarui+' diperbarui, '+dinonaktifkan+' dinonaktifkan');
 simpan();
 var belumHarga=db.produk.filter(function(p){return p.aktif!==false&&!(p.harga>0)}).length;
 alertKu('Produk dari aplikasi utama: '+baru+' baru, '+diperbarui+' diperbarui harga/stoknya'+
  (dinonaktifkan?', '+dinonaktifkan+' dinonaktifkan (sudah tidak aktif/contoh di data utama)':'')+'.'+
  (belumHarga?' '+belumHarga+' produk harga jualnya belum diatur — Edit produk dan isi harga jual (bukan harga modal) sebelum dijual.':''));
}
function eksporProduk(){
 if(!adminSaja('mengekspor produk'))return;
 if(!db.produk.length)return alertKu('Belum ada produk untuk diekspor.');
 csvUnduh([['nama','jenis','varian','kategori','barcode','harga','modal','stok','stok_min','satuan','harga_grosir','qty_grosir','aktif']]
  .concat(db.produk.map(function(p){return[p.nama,p.jenis,p.varian,p.kategori||'',p.barcode,p.harga,p.modal,
   p.stokTakTerbatas?'':p.stok,p.stokMin,p.satuan||'',p.hargaGrosir||0,p.qtyGrosir||0,p.aktif===false?'0':'1']})),
  'produk-posplus-'+C.slug+'.csv','produk');
}
function imporCsv(input){
 if(!adminSaja('mengimpor CSV produk')){input.value='';return}
 var f=input.files&&input.files[0];if(!f)return;
 var r=new FileReader();
 r.onload=function(){
  var rows=parseCsv(String(r.result||''));
  if(rows.length<2)return alertKu('CSV kosong. Baris pertama harus judul kolom: nama;jenis;varian;barcode;harga;modal;stok;stok_min');
  var judul=rows[0].map(function(x){return x.toLowerCase()});
  function idx(nama){return judul.indexOf(nama)}
  if(idx('nama')<0||idx('harga')<0)return alertKu('CSV harus punya kolom nama dan harga.');
  var baru=0,diperbarui=0,dilewati=0;
  for(var i=1;i<rows.length;i++){
   var k=rows[i],nama=k[idx('nama')]||'',harga=angkaIndonesia(k[idx('harga')]);
   if(!nama||!(harga>0)){dilewati++;continue}
   var varian=idx('varian')>=0?k[idx('varian')]||'':'';
   var barcode=idx('barcode')>=0?k[idx('barcode')]||'':'';
   var data={nama:nama,
    jenis:(idx('jenis')>=0&&/^jasa$/i.test(k[idx('jenis')]||''))?'Jasa':'Barang',
    varian:varian,kategori:idx('kategori')>=0?k[idx('kategori')]||'':'',barcode:barcode,
    harga:harga,hargaBelumDiatur:false,
    modal:idx('modal')>=0?angkaIndonesia(k[idx('modal')]):0,
    stok:idx('stok')>=0?angkaIndonesia(k[idx('stok')]):0,
    stokMin:idx('stok_min')>=0?angkaIndonesia(k[idx('stok_min')])||5:5,
    satuan:idx('satuan')>=0?k[idx('satuan')]||'':'',
    hargaGrosir:idx('harga_grosir')>=0?angkaIndonesia(k[idx('harga_grosir')]):0,
    qtyGrosir:idx('qty_grosir')>=0?angkaIndonesia(k[idx('qty_grosir')]):0,
    aktif:!(idx('aktif')>=0&&/^(0|tidak|nonaktif)$/i.test(k[idx('aktif')]||''))};
   data.modalKosong=!(data.modal>0);
   var ada=null;
   if(barcode)ada=db.produk.find(function(p){return p.barcode===barcode&&
    String(p.varian||'').toLowerCase()===varian.toLowerCase()});
   if(!ada)ada=db.produk.find(function(p){return p.nama.toLowerCase()===nama.toLowerCase()&&
    String(p.varian||'').toLowerCase()===varian.toLowerCase()});
   if(ada){Object.assign(ada,data);diperbarui++}
   else{db.produk.push(Object.assign({id:uid(),sourceId:null,stokTakTerbatas:data.jenis==='Jasa',desimal:false},data));baru++}
  }
  audit('Import CSV produk',baru+' baru, '+diperbarui+' diperbarui, '+dilewati+' dilewati');
  simpan();
  alertKu('CSV produk: '+baru+' baru, '+diperbarui+' diperbarui (barcode/nama+varian sama tidak diduplikat)'+
   (dilewati?', '+dilewati+' baris dilewati (nama/harga kosong)':'')+'. Periksa harga dan stoknya.');
 };
 r.readAsText(f);input.value='';
}
function labelBarcode(id){
 var p=produkById(id);if(!p)return;
 if(!p.barcode)return alertKu('Produk ini belum punya barcode. Ketuk Edit, isi barcode dari kemasan, simpan.');
 var wadah=el('pp-label');if(!wadah)return;
 wadah.innerHTML='<div class="pp-label-kotak"><b>'+esc(p.nama)+(p.varian?' — '+esc(p.varian):'')+'</b>'+
  '<div id="pp-label-barcode"></div><div>'+esc(p.barcode)+'</div><b>'+rp(p.harga)+'</b></div>'+
  '<div class="row"><button class="alt" onclick="PP.cetakLabel()">Cetak label ini saja</button></div>';
 function gambar(){
  var target=el('pp-label-barcode');if(!target)return;
  if(window.JsBarcode){try{var svg=document.createElementNS('http://www.w3.org/2000/svg','svg');target.appendChild(svg);
   window.JsBarcode(svg,p.barcode,{format:/^\d{13}$/.test(p.barcode)?'EAN13':/^\d{12}$/.test(p.barcode)?'UPC':'CODE128',displayValue:false,height:56,width:2});return}catch(e){}}
  target.innerHTML='<div style="font-size:28px;letter-spacing:2px">||||| || |||||</div><p class="muted">Mesin gambar barcode tidak termuat (perlu internet sekali). Angka barcode tetap tercetak di bawahnya.</p>';
 }
 if(window.JsBarcode)gambar();
 else{var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/jsbarcode@3.12.1/dist/JsBarcode.all.min.js';
  s.onload=gambar;s.onerror=gambar;document.head.appendChild(s);}
 wadah.scrollIntoView({behavior:'smooth'});
}
function pembelianSupplier(){
 if(!adminSaja('mencatat pembelian supplier'))return;
 var id=+val('pp-beli-produk'),qty=num('pp-beli-qty'),harga=num('pp-beli-harga'),supplier=val('pp-beli-supplier');
 var cara=val('pp-beli-cara')||'Tunai / transfer';
 var tanggal=val('pp-beli-tanggal')||hariIni();
 var p=produkById(id);
 if(!p)return alertKu('Pilih produk dulu. Bila kosong, impor/tambah produk dulu.');
 if(qty<=0||harga<0)return alertKu('Isi jumlah pembelian lebih dari 0.');
 if(tanggal>hariIni())return alertKu('Tanggal pembelian tidak boleh di masa depan.');
 var total=Math.round(qty*harga);
 var terbayar=cara==='Utang supplier'?Math.min(Math.max(0,num('pp-beli-terbayar')),total):total;
 if(cara==='Utang supplier'&&terbayar<total&&!supplier)
  return alertKu('Isi nama supplier untuk utang supplier, supaya jelas utang ke siapa.');
 if(p.jenis!=='Jasa'&&!p.stokTakTerbatas){p.stok=bulat3(p.stok+qty);ubahStokSumber(p.sourceId,qty)}
 if(harga>0){p.modal=harga;p.modalKosong=false}
 db.pembelian.unshift({id:uid(),tanggal:tanggal,produk:p.nama,produkId:p.id,qty:qty,harga:harga,
  total:total,supplier:supplier,cara:cara,terbayar:terbayar,pembayaranUtang:[]});
 audit('Pembelian supplier',p.nama+' x'+qtyTampil(qty)+' '+rp(total)+
  (terbayar<total?' · utang supplier '+rp(total-terbayar):''));
 bersihkanForm(['pp-beli-qty','pp-beli-harga','pp-beli-terbayar']);
 simpan();
 alertKu('Stok '+p.nama+' bertambah '+qtyTampil(qty)+(p.stokTakTerbatas?' (stok tidak dihitung)':', sekarang '+qtyTampil(p.stok))+'.'+
  (terbayar<total?' Utang supplier tercatat '+rp(total-terbayar)+'.':''));
}
function bayarUtangSupplier(id){
 if(!adminSaja('membayar utang supplier'))return;
 var b=db.pembelian.find(function(x){return x.id===id});if(!b)return;
 var sisa=b.total-(+b.terbayar||0);if(sisa<=0)return toast('Utang supplier ini sudah lunas.');
 promptKu('Bayar utang supplier '+(b.supplier||'')+' (sisa '+rp(sisa)+'). Jumlah dibayar (Rp):',function(j){
  j=angkaIndonesia(j);if(!j||j<=0)return;
  var dibayar=Math.min(j,sisa);b.terbayar=(+b.terbayar||0)+dibayar;
  b.pembayaranUtang.push({tanggal:hariIni(),jumlah:dibayar});
  audit('Bayar utang supplier',(b.supplier||b.produk)+' '+rp(dibayar));simpan();
  alertKu(b.terbayar>=b.total?'Utang supplier lunas.':'Sisa utang supplier '+rp(b.total-b.terbayar)+'.');
 },{inputType:'number',placeholder:'Contoh: 50000'});
}
function tambahPengeluaran(){
 if(!adminSaja('mencatat pengeluaran'))return;
 var nama=val('pp-keluar-nama'),jumlah=num('pp-keluar-jumlah');
 var tanggal=val('pp-keluar-tanggal')||hariIni();
 if(!nama||jumlah<=0)return alertKu('Isi keperluan dan jumlah pengeluaran.');
 if(tanggal>hariIni())return alertKu('Tanggal pengeluaran tidak boleh di masa depan.');
 db.pengeluaran.unshift({id:uid(),tanggal:tanggal,nama:nama,jumlah:jumlah,
  kategori:val('pp-keluar-kat')||'Operasional'});
 audit('Pengeluaran',nama+' '+rp(jumlah));
 bersihkanForm(['pp-keluar-nama','pp-keluar-jumlah']);
 simpan();toast('Pengeluaran tercatat.');
}

/* ---------- pelanggan, pegawai, komisi ---------- */
function simpanPelanggan(){
 if(!adminSaja(editPelangganId?'mengedit pelanggan':'menambah pelanggan'))return;
 var nama=val('pp-pl-nama'),wa=val('pp-pl-wa');
 if(!nama)return alertKu('Isi nama pelanggan.');
 if(wa&&!waValid(wa))return alertKu('Nomor WhatsApp tidak valid. Contoh: 081234567890.');
 var bentrok=db.pelanggan.some(function(x){return x.id!==editPelangganId&&
  x.nama.toLowerCase()===nama.toLowerCase()});
 if(bentrok)return alertKu('Pelanggan dengan nama itu sudah ada.');
 var pl=editPelangganId?db.pelanggan.find(function(x){return x.id===editPelangganId}):null;
 if(pl){pl.nama=nama;pl.wa=wa;audit('Edit pelanggan',nama)}
 else{db.pelanggan.push({id:uid(),nama:nama,wa:wa,poin:0});audit('Tambah pelanggan',nama)}
 editPelangganId=null;bersihkanForm(['pp-pl-nama','pp-pl-wa']);simpan();toast('Pelanggan tersimpan.');
}
function editPelanggan(id){
 if(!adminSaja('mengedit pelanggan'))return;
 var pl=db.pelanggan.find(function(x){return x.id===id});if(!pl)return;
 editPelangganId=id;
 if(el('pp-pl-nama'))el('pp-pl-nama').value=pl.nama;
 if(el('pp-pl-wa'))el('pp-pl-wa').value=pl.wa||'';
 if(el('pp-tombol-pelanggan'))el('pp-tombol-pelanggan').textContent='Simpan perubahan pelanggan';
 if(el('pp-pl-nama'))el('pp-pl-nama').scrollIntoView({behavior:'smooth'});
}
function hapusPelanggan(id){
 if(!adminSaja('menghapus pelanggan'))return;
 var pl=db.pelanggan.find(function(x){return x.id===id});if(!pl)return;
 konfirm('Hapus pelanggan '+pl.nama+'? Poinnya ('+(+pl.poin||0)+') ikut hilang. Riwayat transaksi tetap tersimpan.',function(){
  db.pelanggan=db.pelanggan.filter(function(x){return x.id!==id});
  if(editPelangganId===id)editPelangganId=null;
  audit('Hapus pelanggan',pl.nama);simpan();});
}
function tukarPoin(id){
 if(!adminSaja('menukar poin pelanggan'))return;
 var pl=db.pelanggan.find(function(x){return x.id===id});if(!pl)return;
 var nilai=(+pl.poin||0)*(+db.set.poinNilai||0);
 if(!pl.poin)return alertKu(pl.nama+' belum punya poin.');
 konfirm('Tukar '+pl.poin+' poin '+pl.nama+' senilai '+rp(nilai)+' sebagai diskon/bonus? Poin menjadi 0.',function(){
  audit('Tukar poin',pl.nama+' '+pl.poin+' poin = '+rp(nilai));pl.poin=0;simpan();
  alertKu('Poin ditukar. Beri diskon/bonus '+rp(nilai)+' ke '+pl.nama+'.');});
}
function simpanPegawai(){
 if(!adminSaja(editPegawaiId?'mengedit pegawai':'menambah pegawai'))return;
 var nama=val('pp-pg-nama');if(!nama)return alertKu('Isi nama pegawai/kasir.');
 var bentrok=db.pegawai.some(function(x){return x.id!==editPegawaiId&&
  x.nama.toLowerCase()===nama.toLowerCase()});
 if(bentrok)return alertKu('Pegawai dengan nama itu sudah ada (komisi dicatat per nama).');
 var pg=editPegawaiId?db.pegawai.find(function(x){return x.id===editPegawaiId}):null;
 if(pg){pg.nama=nama;pg.komisiJenis=val('pp-pg-jenis')||'tetap';pg.komisi=num('pp-pg-komisi');
  audit('Edit pegawai',nama)}
 else{db.pegawai.push({id:uid(),nama:nama,komisiJenis:val('pp-pg-jenis')||'tetap',komisi:num('pp-pg-komisi')});
  audit('Tambah pegawai',nama)}
 editPegawaiId=null;bersihkanForm(['pp-pg-nama','pp-pg-komisi']);simpan();toast('Pegawai tersimpan.');
}
function editPegawai(id){
 if(!adminSaja('mengedit pegawai'))return;
 var pg=db.pegawai.find(function(x){return x.id===id});if(!pg)return;
 editPegawaiId=id;
 if(el('pp-pg-nama'))el('pp-pg-nama').value=pg.nama;
 if(el('pp-pg-jenis'))el('pp-pg-jenis').value=pg.komisiJenis||'tetap';
 if(el('pp-pg-komisi'))el('pp-pg-komisi').value=pg.komisi||'';
 if(el('pp-tombol-pegawai'))el('pp-tombol-pegawai').textContent='Simpan perubahan pegawai';
 if(el('pp-pg-nama'))el('pp-pg-nama').scrollIntoView({behavior:'smooth'});
}
function hapusPegawai(id){
 if(!adminSaja('menghapus pegawai'))return;
 var pg=db.pegawai.find(function(x){return x.id===id});if(!pg)return;
 konfirm('Hapus pegawai '+pg.nama+'? Riwayat komisi atas namanya tetap tercatat.',function(){
  db.pegawai=db.pegawai.filter(function(x){return x.id!==id});
  if(editPegawaiId===id)editPegawaiId=null;
  audit('Hapus pegawai',pg.nama);simpan();});
}
function komisiPegawai(nama,dari,sampai){
 var terkumpul=db.transaksi.filter(function(t){return !t.batal&&t.pegawai===nama&&
  (!dari||(t.tanggal>=dari&&t.tanggal<=sampai))})
  .reduce(function(s,t){return s+(t.komisi||0)},0);
 var terbayar=db.pembayaranKomisi.filter(function(b){return b.pegawai===nama})
  .reduce(function(s,b){return s+b.jumlah},0);
 var terkumpulSemua=db.transaksi.filter(function(t){return !t.batal&&t.pegawai===nama})
  .reduce(function(s,t){return s+(t.komisi||0)},0);
 return{terkumpul:terkumpul,terbayar:terbayar,sisa:Math.max(0,terkumpulSemua-terbayar)};
}
function bayarKomisi(id){
 if(!adminSaja('membayar komisi pegawai'))return;
 var pg=db.pegawai.find(function(x){return x.id===id});if(!pg)return;
 var k=komisiPegawai(pg.nama);
 if(k.sisa<=0)return toast('Komisi '+pg.nama+' tidak ada sisa belum dibayar.');
 promptKu('Bayar komisi '+pg.nama+' (sisa '+rp(k.sisa)+'). Jumlah dibayar (Rp):',function(j){
  j=angkaIndonesia(j);if(!j||j<=0)return;
  var dibayar=Math.min(j,k.sisa);
  db.pembayaranKomisi.unshift({id:uid(),tanggal:hariIni(),pegawai:pg.nama,jumlah:dibayar});
  audit('Bayar komisi',pg.nama+' '+rp(dibayar));simpan();
  alertKu('Komisi '+pg.nama+' dibayar '+rp(dibayar)+'. Sisa '+rp(k.sisa-dibayar)+'.');
 },{inputType:'number',placeholder:'Contoh: 50000'});
}

/* ---------- pengaturan, role, shift ---------- */
function simpanPengaturan(){
 if(!adminSaja('mengubah pengaturan'))return;
 var wa=val('pp-set-wa');
 if(wa&&!waValid(wa))return alertKu('WhatsApp pemilik tidak valid. Contoh: 081234567890. Nomor ini tujuan pesanan QR menu.');
 db.set.namaUsaha=val('pp-set-usaha');db.set.waOwner=wa;
 db.set.linkBayar=val('pp-set-link');db.set.ppn=num('pp-set-ppn');
 db.set.ppnAktif=el('pp-set-ppn-aktif')?el('pp-set-ppn-aktif').checked:false;
 db.set.poinPer=num('pp-set-poinper')||10000;db.set.poinNilai=num('pp-set-poinnilai')||100;
 var pa=val('pp-set-pinadmin'),pk=val('pp-set-pinkasir');
 if(pa){if(pa.length<4)return alertKu('PIN admin minimal 4 angka.');db.set.pinAdminHash=hashPin(pa)}
 if(pk){if(pk.length<4)return alertKu('PIN kasir minimal 4 angka.');db.set.pinKasirHash=hashPin(pk)}
 audit('Pengaturan POS','PPN '+(db.set.ppnAktif?db.set.ppn+'%':'mati')+(pa?' · PIN admin diganti':'')+(pk?' · PIN kasir diganti':''));
 bersihkanForm(['pp-set-pinadmin','pp-set-pinkasir']);
 simpan();alertKu('Pengaturan POS Plus tersimpan. PIN tersimpan sebagai hash lokal, bukan angka aslinya.');
}
function gantiRole(role){
 if(role==='kasir'){
  if(db.set.role==='kasir')return toast('Sudah mode kasir.');
  if(!db.set.pinAdminHash)
   return alertKu('Atur PIN admin dulu di Pengaturan POS Plus (mode admin). Tanpa PIN admin, kasir bisa kembali jadi admin sendiri, jadi mode kasir belum boleh aktif.');
  var masukKasir=function(){
   db.set.role='kasir';audit('Masuk role kasir','');simpan();
   alertKu('Mode kasir aktif. Produk, pembelian, pengeluaran, pelanggan/pegawai, laporan, akuntansi, dan pengaturan terkunci untuk admin.');
  };
  if(db.set.pinKasirHash)
   return promptKu('Masukkan PIN kasir:',function(pin){
    if(hashPin(pin)!==db.set.pinKasirHash){
     audit('PIN kasir salah','');simpanTanpaRender();return alertKu('PIN kasir salah.');}
    masukKasir();
   },{inputType:'password',placeholder:'PIN kasir'});
  return masukKasir();
 }
 if(role==='admin'){
  if(db.set.role==='admin')return toast('Sudah mode admin.');
  if(!db.set.pinAdminHash)return alertKu('PIN admin belum diatur, mode kasir seharusnya tidak aktif. Hubungi pemilik.');
  return promptKu('Masukkan PIN admin:',function(pin){
   if(hashPin(pin)!==db.set.pinAdminHash){
    audit('PIN admin salah','');simpanTanpaRender();return alertKu('PIN admin salah. Tetap mode kasir.');}
   db.set.role='admin';audit('Masuk role admin','');simpan();
   alertKu('Mode admin aktif. Semua laporan tampil.');
  },{inputType:'password',placeholder:'PIN admin'});
 }
}
function mulaiShift(){
 if(db.set.shiftAktif)return alertKu('Shift masih berjalan. Selesaikan shift dulu.');
 var nama=val('pp-shift-nama');if(!nama)return alertKu('Isi nama kasir yang bertugas.');
 var sh={id:uid(),kasir:nama,mulai:new Date().toISOString(),selesai:null,kasAwal:num('pp-shift-kas'),kasAkhir:null};
 db.shift.unshift(sh);db.set.shiftAktif=sh.id;
 audit('Mulai shift',nama);bersihkanForm(['pp-shift-kas']);simpan();
 toast('Shift '+nama+' dimulai.');
}
function selesaiShift(){
 var sh=shiftBerjalan();
 if(!sh)return alertKu('Tidak ada shift berjalan.');
 var kasAkhir=num('pp-shift-kasakhir');
 var trx=db.transaksi.filter(function(t){return t.shiftId===sh.id&&!t.batal});
 var tunai=trx.filter(function(t){return t.metode==='Tunai'})
  .reduce(function(s,t){return s+(t.bayarAwal||0)-(t.kembalian||0)},0);
 db.transaksi.forEach(function(t){if(t.batal)return;
  (t.pembayaranPiutang||[]).forEach(function(b){if(b.shiftId===sh.id)tunai+=b.jumlah})});
 sh.selesai=new Date().toISOString();sh.kasAkhir=kasAkhir;
 sh.totalJual=trx.reduce(function(s,t){return s+t.total},0);sh.tunai=tunai;
 sh.selisih=kasAkhir-(sh.kasAwal+tunai);
 db.set.shiftAktif=null;
 audit('Selesai shift',sh.kasir+' jual '+rp(sh.totalJual)+' selisih '+rp(sh.selisih));
 bersihkanForm(['pp-shift-kasakhir','pp-shift-nama']);
 simpan();
 alertKu('Shift '+sh.kasir+' selesai. Penjualan '+rp(sh.totalJual)+', tunai seharusnya '+rp(sh.kasAwal+tunai)+', selisih kas '+rp(sh.selisih)+'.');
}

/* ---------- laporan periode, terlaris, akuntansi ---------- */
var periode={dari:hariIni().slice(0,8)+'01',sampai:hariIni()};
function dalamPeriode(tanggal){return tanggal&&tanggal>=periode.dari&&tanggal<=periode.sampai}
function trxPeriode(){return db.transaksi.filter(function(t){return !t.batal&&dalamPeriode(t.tanggal)})}
function aturPeriode(){
 var dari=val('pp-lap-dari'),sampai=val('pp-lap-sampai');
 if(!dari||!sampai)return alertKu('Isi tanggal mulai dan selesai laporan.');
 if(dari>sampai)return alertKu('Tanggal mulai tidak boleh setelah tanggal selesai.');
 periode={dari:dari,sampai:sampai};
 bersihkanForm(['pp-lap-dari','pp-lap-sampai']);simpan();
}
function presetPeriode(jenis){
 if(jenis==='hari')periode={dari:hariIni(),sampai:hariIni()};
 else if(jenis==='7hari')periode={dari:tglGeser(-6),sampai:hariIni()};
 else periode={dari:hariIni().slice(0,8)+'01',sampai:hariIni()};
 bersihkanForm(['pp-lap-dari','pp-lap-sampai']);simpan();
}
function produkTerlaris(){
 var peta={};
 trxPeriode().forEach(function(t){(t.items||[]).forEach(function(it){
  var kunci=it.nama+(it.varian?' ('+it.varian+')':'');
  if(!peta[kunci])peta[kunci]={nama:kunci,qty:0,omzet:0,satuan:it.satuan||''};
  peta[kunci].qty=bulat3(peta[kunci].qty+it.qty);
  peta[kunci].omzet+=Math.round(it.harga*it.qty);
 })});
 return Object.keys(peta).map(function(k){return peta[k]})
  .sort(function(a,b){return b.qty-a.qty||b.omzet-a.omzet});
}
function labaRugi(){
 var trx=trxPeriode();
 var pendapatan=trx.reduce(function(s,t){return s+t.total-(t.ppn||0)},0);
 var hpp=trx.reduce(function(s,t){return s+(t.items||[]).reduce(function(x,it){return x+(it.modal||0)*it.qty},0)},0);
 var komisi=trx.reduce(function(s,t){return s+(t.komisi||0)},0);
 var keluar=db.pengeluaran.filter(function(x){return dalamPeriode(x.tanggal)})
  .reduce(function(s,x){return s+x.jumlah},0);
 var beli=db.pembelian.filter(function(x){return dalamPeriode(x.tanggal)})
  .reduce(function(s,x){return s+x.total},0);
 var hppBelum=trx.filter(function(t){return t.hppBelumDiisi}).length;
 return{pendapatan:pendapatan,hpp:hpp,kotor:pendapatan-hpp,komisi:komisi,keluar:keluar,
  beli:beli,bersih:pendapatan-hpp-komisi-keluar,hppBelum:hppBelum,
  jual:trx.reduce(function(s,t){return s+t.total},0),transaksi:trx.length};
}
function laporanTeks(){
 var lr=labaRugi(),terlaris=produkTerlaris().slice(0,5);
 var piutang=db.transaksi.filter(function(t){return !t.batal&&t.piutang>0})
  .reduce(function(s,t){return s+t.piutang},0);
 var menipis=db.produk.filter(function(p){return p.aktif!==false&&p.jenis!=='Jasa'&&!p.stokTakTerbatas&&p.stok<=p.stokMin});
 return '*Laporan POS Plus '+C.title+'*\nPeriode '+periode.dari+' s/d '+periode.sampai+
  '\nTransaksi: '+lr.transaksi+'\nPenjualan: '+rp(lr.jual)+
  '\nLaba bersih: '+rp(lr.bersih)+(lr.hppBelum?' (HPP belum diisi di '+lr.hppBelum+' transaksi, laba terlihat lebih besar)':'')+
  '\nPengeluaran: '+rp(lr.keluar)+'\nPembelian supplier: '+rp(lr.beli)+
  '\nPiutang belum lunas: '+rp(piutang)+
  '\nTerlaris: '+(terlaris.length?terlaris.map(function(p){return p.nama+' x'+qtyTampil(p.qty)}).join(', '):'belum ada')+
  '\nStok menipis/habis: '+(menipis.length?menipis.map(function(p){return p.nama+' ('+qtyTampil(p.stok)+')'}).join(', '):'tidak ada');
}
var AKUN_BAWAAN=['Kas/Bank','Piutang usaha','Persediaan','Utang supplier','Utang komisi','Utang PPN',
 'Pendapatan penjualan','Harga pokok penjualan','Beban komisi','Beban Operasional','Beban Transport',
 'Beban Listrik & air','Beban Sewa','Beban Gaji','Beban Lainnya'];
function daftarAkun(){
 return AKUN_BAWAAN.concat(db.akunTambahan.map(function(a){return a.nama}));
}
function tambahAkun(){
 if(!adminSaja('menambah akun'))return;
 var nama=val('pp-akun-nama'),jenis=val('pp-akun-jenis')||'Beban';
 if(!nama)return alertKu('Isi nama akun, contoh: Beban kemasan.');
 if(daftarAkun().some(function(a){return a.toLowerCase()===nama.toLowerCase()}))
  return alertKu('Akun itu sudah ada.');
 db.akunTambahan.push({id:uid(),nama:nama,jenis:jenis});
 audit('Tambah akun',nama+' ('+jenis+')');bersihkanForm(['pp-akun-nama']);simpan();
 toast('Akun '+nama+' ditambahkan.');
}
function editAkun(id){
 if(!adminSaja('mengedit akun'))return;
 var a=db.akunTambahan.find(function(x){return x.id===id});if(!a)return;
 promptKu('Nama baru untuk akun "'+a.nama+'":',function(nama){
  nama=String(nama||'').trim();if(!nama)return;
  if(daftarAkun().some(function(x){return x!==a.nama&&x.toLowerCase()===nama.toLowerCase()}))
   return alertKu('Akun itu sudah ada.');
  db.jurnalManual.forEach(function(j){
   if(j.akunDebit===a.nama)j.akunDebit=nama;
   if(j.akunKredit===a.nama)j.akunKredit=nama;});
  audit('Edit akun',a.nama+' -> '+nama);a.nama=nama;simpan();
 },{placeholder:'Nama akun baru'});
}
function hapusAkun(id){
 if(!adminSaja('menghapus akun'))return;
 var a=db.akunTambahan.find(function(x){return x.id===id});if(!a)return;
 if(db.jurnalManual.some(function(j){return j.akunDebit===a.nama||j.akunKredit===a.nama}))
  return alertKu('Akun ini sudah dipakai jurnal manual, tidak bisa dihapus.');
 konfirm('Hapus akun '+a.nama+'?',function(){
  db.akunTambahan=db.akunTambahan.filter(function(x){return x.id!==id});
  audit('Hapus akun',a.nama);simpan();});
}
function jurnalManualBaru(){
 if(!adminSaja('membuat jurnal manual'))return;
 var tanggal=val('pp-jurnal-tanggal')||hariIni();
 var debit=val('pp-jurnal-debit'),kredit=val('pp-jurnal-kredit'),jumlah=num('pp-jurnal-jumlah');
 if(!debit||!kredit||debit===kredit)return alertKu('Pilih akun debit dan kredit yang berbeda.');
 if(jumlah<=0)return alertKu('Isi jumlah jurnal lebih dari 0.');
 if(tanggal>hariIni())return alertKu('Tanggal jurnal tidak boleh di masa depan.');
 db.jurnalManual.unshift({id:uid(),tanggal:tanggal,akunDebit:debit,akunKredit:kredit,
  jumlah:jumlah,keterangan:val('pp-jurnal-ket')||'Jurnal manual'});
 audit('Jurnal manual',debit+' / '+kredit+' '+rp(jumlah));
 bersihkanForm(['pp-jurnal-jumlah','pp-jurnal-ket']);simpan();toast('Jurnal manual tercatat.');
}
/* Buku besar seimbang: tiap kejadian debit = kredit.
   Penjualan: debit Kas/Bank (diterima - kembalian) + debit Piutang sisa;
   kredit Pendapatan + Utang PPN. Bayar piutang: debit Kas, kredit Piutang.
   Komisi: debit Beban komisi, kredit Utang komisi; dibayar: debit Utang
   komisi, kredit Kas. Pembelian: debit Persediaan; kredit Kas (terbayar)
   + Utang supplier (sisa); bayar utang: debit Utang supplier, kredit Kas.
   Transaksi batal tampil sebagai jurnal pembalik, bukan dihapus. */
function bukuBesar(){
 var baris=[];
 function tambah(tanggal,akun,keterangan,debit,kredit){
  if(debit>0||kredit>0)baris.push({tanggal:tanggal,akun:akun,keterangan:keterangan,
   debit:Math.round(debit),kredit:Math.round(kredit)});
 }
 db.transaksi.forEach(function(t){
  var kas=(t.bayarAwal||0)-(t.kembalian||0);
  tambah(t.tanggal,'Kas/Bank','Penjualan '+t.nota,kas,0);
  tambah(t.tanggal,'Piutang usaha','Penjualan '+t.nota,t.piutangAwal||0,0);
  tambah(t.tanggal,'Pendapatan penjualan','Penjualan '+t.nota,0,t.total-(t.ppn||0));
  tambah(t.tanggal,'Utang PPN','PPN '+t.nota,0,t.ppn||0);
  var hpp=(t.items||[]).reduce(function(s,it){return s+(it.modal||0)*it.qty},0);
  tambah(t.tanggal,'Harga pokok penjualan','HPP '+t.nota,hpp,0);
  tambah(t.tanggal,'Persediaan','HPP '+t.nota,0,hpp);
  if(t.komisi){
   tambah(t.tanggal,'Beban komisi','Komisi '+t.pegawai+' '+t.nota,t.komisi,0);
   tambah(t.tanggal,'Utang komisi','Komisi '+t.pegawai+' '+t.nota,0,t.komisi);
  }
  (t.pembayaranPiutang||[]).forEach(function(b){
   tambah(b.tanggal,'Kas/Bank','Bayar piutang '+t.nota,b.jumlah,0);
   tambah(b.tanggal,'Piutang usaha','Bayar piutang '+t.nota,0,b.jumlah);
  });
  if(t.batal){
   var tgl=t.batalPada||t.tanggal,ket='Pembatalan '+t.nota;
   tambah(tgl,'Pendapatan penjualan',ket,t.total-(t.ppn||0),0);
   tambah(tgl,'Utang PPN',ket,t.ppn||0,0);
   tambah(tgl,'Kas/Bank',ket,0,kas);
   tambah(tgl,'Piutang usaha',ket,0,t.piutangAwal||0);
   tambah(tgl,'Persediaan',ket,hpp,0);
   tambah(tgl,'Harga pokok penjualan',ket,0,hpp);
   if(t.komisi){
    tambah(tgl,'Utang komisi',ket,t.komisi,0);
    tambah(tgl,'Beban komisi',ket,0,t.komisi);
   }
   (t.pembayaranPiutang||[]).forEach(function(b){
    tambah(tgl,'Piutang usaha',ket,b.jumlah,0);
    tambah(tgl,'Kas/Bank',ket,0,b.jumlah);
   });
  }
 });
 db.pembayaranKomisi.forEach(function(b){
  tambah(b.tanggal,'Utang komisi','Bayar komisi '+b.pegawai,b.jumlah,0);
  tambah(b.tanggal,'Kas/Bank','Bayar komisi '+b.pegawai,0,b.jumlah);
 });
 db.pembelian.forEach(function(b){
  var sisa=b.total-(+b.terbayar||0);
  var awalTerbayar=(+b.terbayar||0)-(b.pembayaranUtang||[]).reduce(function(s,x){return s+x.jumlah},0);
  tambah(b.tanggal,'Persediaan','Beli '+b.produk+' dari '+(b.supplier||'supplier'),b.total,0);
  tambah(b.tanggal,'Kas/Bank','Beli '+b.produk,0,awalTerbayar);
  tambah(b.tanggal,'Utang supplier','Beli '+b.produk+' dari '+(b.supplier||'supplier'),0,sisa+(b.pembayaranUtang||[]).reduce(function(s,x){return s+x.jumlah},0));
  (b.pembayaranUtang||[]).forEach(function(x){
   tambah(x.tanggal,'Utang supplier','Bayar utang supplier '+(b.supplier||b.produk),x.jumlah,0);
   tambah(x.tanggal,'Kas/Bank','Bayar utang supplier '+(b.supplier||b.produk),0,x.jumlah);
  });
 });
 db.pengeluaran.forEach(function(x){
  tambah(x.tanggal,'Beban '+(x.kategori||'Operasional'),x.nama,x.jumlah,0);
  tambah(x.tanggal,'Kas/Bank',x.nama,0,x.jumlah);
 });
 db.jurnalManual.forEach(function(j){
  tambah(j.tanggal,j.akunDebit,j.keterangan,j.jumlah,0);
  tambah(j.tanggal,j.akunKredit,j.keterangan,0,j.jumlah);
 });
 return baris.sort(function(a,b){return String(b.tanggal).localeCompare(String(a.tanggal))});
}
function eksporLaporan(jenis){
 if(!adminSaja('mengekspor laporan'))return;
 var akhiran=periode.dari+'_'+periode.sampai;
 if(jenis==='penjualan'){
  var trx=trxPeriode();
  if(!trx.length)return alertKu('Belum ada transaksi pada periode ini.');
  return csvUnduh([['nota','tanggal','pelanggan','metode','subtotal','diskon','ppn','total','bayar','piutang','pegawai','komisi','konfirmasi']]
   .concat(trx.map(function(t){return[t.nota,t.tanggal,t.pelanggan,t.metode,t.subtotal,t.diskon,t.ppn,t.total,t.bayar,t.piutang,t.pegawai,t.komisi,t.konfirmasi]})),
   'laporan-penjualan-'+C.slug+'-'+akhiran+'.csv','penjualan');
 }
 if(jenis==='terlaris'){
  var tl=produkTerlaris();
  if(!tl.length)return alertKu('Belum ada penjualan pada periode ini.');
  return csvUnduh([['produk','qty_terjual','satuan','omzet']]
   .concat(tl.map(function(p){return[p.nama,p.qty,p.satuan,p.omzet]})),
   'produk-terlaris-'+C.slug+'-'+akhiran+'.csv','produk terlaris');
 }
 if(jenis==='pengeluaran'){
  var keluar=db.pengeluaran.filter(function(x){return dalamPeriode(x.tanggal)});
  if(!keluar.length)return alertKu('Belum ada pengeluaran pada periode ini.');
  return csvUnduh([['tanggal','keperluan','kategori','jumlah']]
   .concat(keluar.map(function(x){return[x.tanggal,x.nama,x.kategori,x.jumlah]})),
   'pengeluaran-'+C.slug+'-'+akhiran+'.csv','pengeluaran');
 }
 if(jenis==='pembelian'){
  var beli=db.pembelian.filter(function(x){return dalamPeriode(x.tanggal)});
  if(!beli.length)return alertKu('Belum ada pembelian pada periode ini.');
  return csvUnduh([['tanggal','produk','qty','harga','total','supplier','cara','terbayar','utang_supplier']]
   .concat(beli.map(function(b){return[b.tanggal,b.produk,b.qty,b.harga,b.total,b.supplier,b.cara||'',b.terbayar,b.total-(+b.terbayar||0)]})),
   'pembelian-'+C.slug+'-'+akhiran+'.csv','pembelian');
 }
 if(jenis==='laba-rugi'){
  var lr=labaRugi();
  return csvUnduh([['laporan','periode','jumlah'],
   ['Penjualan',periode.dari+' s/d '+periode.sampai,lr.jual],
   ['Pendapatan (tanpa PPN)','',lr.pendapatan],['Harga pokok penjualan','',lr.hpp],
   ['Laba kotor','',lr.kotor],['Komisi pegawai','',lr.komisi],
   ['Pengeluaran operasional','',lr.keluar],['Laba bersih','',lr.bersih],
   ['Pembelian supplier (info)','',lr.beli],
   ['Transaksi HPP belum diisi','',lr.hppBelum]],
   'laba-rugi-'+C.slug+'-'+akhiran+'.csv','laba rugi');
 }
 if(jenis==='buku-besar'){
  var bb=bukuBesar().filter(function(b){return dalamPeriode(b.tanggal)});
  if(!bb.length)return alertKu('Buku besar kosong pada periode ini.');
  return csvUnduh([['tanggal','akun','keterangan','debit','kredit']]
   .concat(bb.map(function(b){return[b.tanggal,b.akun,b.keterangan,b.debit,b.kredit]})),
   'buku-besar-'+C.slug+'-'+akhiran+'.csv','buku besar');
 }
 if(jenis==='stok')return eksporProduk();
 if(jenis==='piutang'){
  var p=db.transaksi.filter(function(t){return !t.batal&&t.piutang>0});
  if(!p.length)return alertKu('Tidak ada piutang.');
  return csvUnduh([['nota','tanggal','pelanggan','wa','sisa_piutang']]
   .concat(p.map(function(t){return[t.nota,t.tanggal,t.pelanggan,t.wa,t.piutang]})),
   'laporan-piutang-'+C.slug+'.csv','piutang');
 }
 if(jenis==='komisi'){
  var namaSet={};
  db.pegawai.forEach(function(pg){namaSet[pg.nama]=true});
  db.transaksi.forEach(function(t){if(t.pegawai)namaSet[t.pegawai]=true});
  var nama=Object.keys(namaSet);
  if(!nama.length)return alertKu('Belum ada pegawai/komisi.');
  return csvUnduh([['pegawai','komisi_periode','terbayar_semua','sisa_belum_dibayar']]
   .concat(nama.map(function(n){var k=komisiPegawai(n,periode.dari,periode.sampai);
    return[n,k.terkumpul,k.terbayar,k.sisa]})),
   'laporan-komisi-'+C.slug+'-'+akhiran+'.csv','komisi');
 }
 if(jenis==='shift'){
  if(!db.shift.length)return alertKu('Belum ada shift.');
  return csvUnduh([['kasir','mulai','selesai','kas_awal','penjualan','tunai','kas_akhir','selisih']]
   .concat(db.shift.map(function(s){return[s.kasir,s.mulai,s.selesai||'',s.kasAwal,s.totalJual||0,s.tunai||0,s.kasAkhir==null?'':s.kasAkhir,s.selisih==null?'':s.selisih]})),
   'laporan-shift-'+C.slug+'.csv','shift');
 }
 if(jenis==='audit'){
  if(!db.audit.length)return alertKu('Audit log masih kosong.');
  return csvUnduh([['waktu','role','kasir','aktivitas','detail']]
   .concat(db.audit.map(function(a){return[a.waktu,a.role,a.kasir||'',a.aksi,a.detail]})),
   'audit-log-'+C.slug+'.csv','audit log');
 }
}

/* ---------- cetak hanya area khusus ---------- */
function cetakArea(judul,isiNode){
 var lama=el('pp-area-cetak');if(lama)lama.remove();
 var area=document.createElement('div');area.id='pp-area-cetak';
 var h=document.createElement('h2');h.textContent=judul;area.appendChild(h);
 if(typeof isiNode==='string'){var d=document.createElement('div');d.innerHTML=isiNode;area.appendChild(d)}
 else if(isiNode)area.appendChild(isiNode);
 document.body.appendChild(area);
 document.body.classList.add('pp-cetak-aktif');
 function bersih(){
  document.body.classList.remove('pp-cetak-aktif');
  var a=el('pp-area-cetak');if(a)a.remove();
  window.removeEventListener('afterprint',bersih);
 }
 window.addEventListener('afterprint',bersih);
 setTimeout(bersih,4000);
 if(window.SewanAndroid&&SewanAndroid.printPage){
  try{SewanAndroid.printPage(judul);return}catch(e){bersih()}
 }
 try{window.print()}catch(e){bersih();alertKu('Cetak tidak tersedia di HP/browser ini. Unduh CSV saja.')}
}
function cetakLaporan(){
 if(!adminSaja('mencetak laporan'))return;
 var lr=labaRugi(),tl=produkTerlaris().slice(0,10);
 var piutang=db.transaksi.filter(function(t){return !t.batal&&t.piutang>0});
 var html='<p>Periode '+esc(periode.dari)+' s/d '+esc(periode.sampai)+'</p>'+
  '<table><tr><td>Penjualan ('+lr.transaksi+' transaksi)</td><td><b>'+rp(lr.jual)+'</b></td></tr>'+
  '<tr><td>Pendapatan tanpa PPN</td><td>'+rp(lr.pendapatan)+'</td></tr>'+
  '<tr><td>Harga pokok</td><td>'+rp(lr.hpp)+'</td></tr>'+
  '<tr><td>Laba kotor</td><td>'+rp(lr.kotor)+'</td></tr>'+
  '<tr><td>Komisi pegawai</td><td>'+rp(lr.komisi)+'</td></tr>'+
  '<tr><td>Pengeluaran</td><td>'+rp(lr.keluar)+'</td></tr>'+
  '<tr><td><b>Laba bersih</b></td><td><b>'+rp(lr.bersih)+'</b></td></tr>'+
  '<tr><td>Pembelian supplier</td><td>'+rp(lr.beli)+'</td></tr>'+
  '<tr><td>Piutang belum lunas</td><td>'+rp(piutang.reduce(function(s,t){return s+t.piutang},0))+'</td></tr></table>'+
  (lr.hppBelum?'<p>HPP belum diisi di '+lr.hppBelum+' transaksi: laba terlihat lebih besar dari sebenarnya.</p>':'')+
  '<h3>Produk terlaris</h3>'+(tl.length?'<table>'+tl.map(function(p){
   return '<tr><td>'+esc(p.nama)+'</td><td>x'+qtyTampil(p.qty)+'</td><td>'+rp(p.omzet)+'</td></tr>'}).join('')+'</table>'
   :'<p>Belum ada penjualan pada periode ini.</p>');
 audit('Cetak laporan',periode.dari+' s/d '+periode.sampai);simpanTanpaRender();
 cetakArea('Laporan POS Plus '+C.title,html);
}

/* ---------- mode resto: meja, QR menu, layar dapur ---------- */
function tambahMeja(){
 if(!adminSaja('menambah meja'))return;
 var nama=val('pp-meja-nama');if(!nama)return alertKu('Isi nama/nomor meja, contoh Meja 1.');
 if(db.meja.some(function(m){return m.nama.toLowerCase()===nama.toLowerCase()}))return alertKu('Meja itu sudah ada.');
 db.meja.push({id:uid(),nama:nama});audit('Tambah meja',nama);
 bersihkanForm(['pp-meja-nama']);simpan();
}
function hapusMeja(id){
 if(!adminSaja('menghapus meja'))return;
 var m=db.meja.find(function(x){return x.id===id});if(!m)return;
 konfirm('Hapus '+m.nama+'? QR menu meja ini tidak dipakai lagi.',function(){
  db.meja=db.meja.filter(function(x){return x.id!==id});
  audit('Hapus meja',m.nama);simpan();});
}
function menuUntukQr(){
 var menu=db.produk.filter(function(p){return p.aktif!==false&&p.harga>0&&
   (p.jenis==='Jasa'||p.stokTakTerbatas||p.stok>0)})
  .map(function(p){return{nama:p.nama+(p.varian?' ('+p.varian+')':''),harga:p.harga}});
 if(!menu.length)menu=produkSumber().filter(function(p){return p.harga>0&&
   (p.stokTakTerbatas||p.stok>0)}).map(function(p){return{nama:p.nama,harga:p.harga}});
 return menu;
}
function qrMeja(id){
 var m=db.meja.find(function(x){return x.id===id});if(!m)return;
 if(!waValid(db.set.waOwner))
  return alertKu('WhatsApp pemilik belum diisi/valid. Admin isi WhatsApp pemilik di Pengaturan POS Plus dulu, supaya pesanan QR masuk ke nomor warung.');
 var menu=menuUntukQr();
 if(!menu.length)return alertKu('Belum ada menu tersedia (menu habis/nonaktif/contoh tidak ikut QR). Tambahkan menu dulu di aplikasi ini.');
 var data={warung:db.set.namaUsaha||C.title,meja:m.nama,wa:waNomor(db.set.waOwner),menu:menu};
 var kode=btoa(unescape(encodeURIComponent(JSON.stringify(data))));
 var tautan=location.origin+location.pathname.replace(/[^/]+$/,'')+'pesan-menu.html#'+kode;
 if(tautan.length>2800)
  return alertKu('Menu terlalu banyak/panjang untuk satu QR ('+tautan.length+' karakter). Kurangi jumlah menu di QR atau pendekkan nama menu, lalu coba lagi.');
 var wadah=el('pp-qr');if(!wadah)return;
 wadah.innerHTML='<div class="pp-label-kotak"><b>QR Menu — '+esc(m.nama)+'</b>'+
  '<div id="pp-qr-gambar" style="display:flex;justify-content:center;margin:10px 0"></div>'+
  '<p class="muted">Pelanggan memindai QR ini, memilih menu, mengisi nama, lalu pesanan terkirim ke WhatsApp warung ('+esc(waNomor(db.set.waOwner))+'). Harga di QR adalah harga saat QR dibuat — warung wajib verifikasi harga & ketersediaan sebelum pembayaran. Buat QR baru bila harga/menu berubah.</p>'+
  (tautan.length>1500?'<p class="muted"><b>Peringatan:</b> tautan QR panjang ('+tautan.length+' karakter), gambar QR padat dan mungkin sulit dipindai. Uji pindai sebelum ditempel; kurangi menu bila gagal.</p>':'')+
  '<p style="word-break:break-all" class="muted pp-qr-tautan">'+esc(tautan)+'</p></div>'+
  '<div class="row"><button class="alt" onclick="PP.cetakQr()">Cetak QR meja ini saja</button>'+
  '<button class="alt" onclick="PP.salinTautanQr()">Salin tautan menu</button></div>';
 wadah.dataset.tautan=tautan;
 function gambar(){
  var target=el('pp-qr-gambar');if(!target)return;
  if(window.QRCode){try{new window.QRCode(target,{text:tautan,width:220,height:220});return}catch(e){}}
  target.innerHTML='<p class="muted">Gambar QR tidak termuat (perlu internet sekali). Tautan menu di bawah tetap bisa dibagikan.</p>';
 }
 if(window.QRCode)gambar();
 else{var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js';
  s.onload=gambar;s.onerror=gambar;document.head.appendChild(s);}
 audit('Buat QR meja',m.nama+' · '+menu.length+' menu');simpanTanpaRender();
 wadah.scrollIntoView({behavior:'smooth'});
}
function pesananDapur(){
 var s=bacaSumber();
 if(!s||!Array.isArray(s.pesanan))return[];
 return s.pesanan.filter(function(p){return !p.contoh&&(+p.status||0)<3});
}
function majukanDapur(id){
 var s=bacaSumber();
 if(!s)return alertKu('Data pesanan tidak ditemukan.');
 var p=(s.pesanan||[]).find(function(x){return String(x.id)===String(id)});if(!p)return;
 p.status=Math.min(3,(+p.status||0)+1);delete p.contoh;
 db.statusDapur[id]=p.status;
 if(setItemAsli)try{setItemAsli(C.sourceKey,JSON.stringify(s))}catch(e){}
 kabariSumberBerubah({pesananId:id,status:p.status});
 audit('Layar dapur','Pesanan '+(p.antrean||p.id)+' status '+p.status);simpan();
 toast('Status pesanan '+(p.antrean||'')+' dimajukan. Tampilan daftar utama warung bisa baru berubah setelah halaman dibuka ulang.');
}

/* ---------- render: isian form, details, label & QR dipertahankan ---------- */
var formDibersihkan={};
function bersihkanForm(ids){(ids||[]).forEach(function(id){formDibersihkan[id]=true})}
function simpan(){simpanTanpaRender();render()}
function tangkapState(wadah){
 var state={nilai:{},details:{},label:null,qr:null,qrTautan:'',fokus:null};
 wadah.querySelectorAll('input,select,textarea').forEach(function(e){
  if(!e.id||formDibersihkan[e.id])return;
  if(e.type==='file')return;
  state.nilai[e.id]={value:e.value,checked:!!e.checked};
 });
 wadah.querySelectorAll('details[data-pp]').forEach(function(d){
  state.details[d.getAttribute('data-pp')]=d.open;});
 var label=el('pp-label');if(label&&label.innerHTML)state.label=label.innerHTML;
 var qr=el('pp-qr');if(qr&&qr.innerHTML){state.qr=qr.innerHTML;state.qrTautan=qr.dataset.tautan||''}
 var aktif=document.activeElement;
 if(aktif&&wadah.contains(aktif)&&aktif.id)
  state.fokus={id:aktif.id,awal:aktif.selectionStart,akhir:aktif.selectionEnd};
 return state;
}
function pulihkanState(wadah,state){
 Object.keys(state.nilai).forEach(function(id){
  var e=el(id);if(!e)return;
  if(e.type==='checkbox'||e.type==='radio')e.checked=state.nilai[id].checked;
  else if(e.tagName==='SELECT'){
   var ada=false;for(var i=0;i<e.options.length;i++)if(e.options[i].value===state.nilai[id].value)ada=true;
   if(ada)e.value=state.nilai[id].value;
  }else e.value=state.nilai[id].value;
 });
 wadah.querySelectorAll('details[data-pp]').forEach(function(d){
  var k=d.getAttribute('data-pp');if(k in state.details)d.open=state.details[k];});
 if(state.label&&el('pp-label'))el('pp-label').innerHTML=state.label;
 if(state.qr&&el('pp-qr')){el('pp-qr').innerHTML=state.qr;el('pp-qr').dataset.tautan=state.qrTautan}
 formDibersihkan={};
 var cari=el('pp-cari');
 if(cari&&cari.value){var g=el('pp-grid-produk');if(g)g.innerHTML=gridProduk(cari.value)}
 segarkanTotal();
 if(state.fokus){var f=el(state.fokus.id);
  if(f){f.focus();try{f.setSelectionRange(state.fokus.awal,state.fokus.akhir)}catch(e){}}}
}
function grafik7Hari(){
 var hari=[],maks=1;
 for(var i=6;i>=0;i--){var t=tglGeser(-i);
  var total=db.transaksi.filter(function(x){return !x.batal&&x.tanggal===t})
   .reduce(function(s,x){return s+x.total},0);
  hari.push({t:t,total:total});if(total>maks)maks=total;}
 return '<div class="pp-grafik">'+hari.map(function(h){
  return '<div class="pp-batang"><div class="pp-batang-isi" style="height:'+Math.max(4,Math.round(h.total/maks*90))+'px" title="'+esc(h.t)+' '+rp(h.total)+'"></div>'+
   '<small>'+esc(h.t.slice(8))+'/'+esc(h.t.slice(5,7))+'</small><small>'+(h.total?rp(h.total):'0')+'</small></div>'}).join('')+'</div>';
}
function gridProduk(q){
 q=String(q||'').toLowerCase();
 var list=db.produk.filter(function(p){return p.aktif!==false&&
  (!q||(p.nama+' '+(p.varian||'')+' '+(p.kategori||'')+' '+(p.barcode||'')).toLowerCase().includes(q))});
 if(!list.length)return '<p class="muted">Belum ada produk POS aktif. Admin: impor dari data aplikasi atau tambah produk di bagian Produk & varian.</p>';
 return list.map(function(p){
  var belumHarga=!(p.harga>0);
  return '<button class="alt" onclick="PP.masukKeranjang('+p.id+')"><b>'+esc(p.nama)+
  (p.varian?'<br>'+esc(p.varian):'')+'</b><br>'+(belumHarga?'Harga jual belum diatur':rp(p.harga))+
  '<br><small>'+esc(p.jenis)+(p.kategori?' · '+esc(p.kategori):'')+
  (p.jenis==='Jasa'||p.stokTakTerbatas?' · stok ∞':' · stok '+qtyTampil(p.stok)+(p.satuan?' '+esc(p.satuan):''))+
  '</small></button>'}).join('');
}
function keranjangHtml(){
 if(!db.keranjang.length)return '<p class="muted">Keranjang kosong. Pindai barcode atau ketuk produk.</p>';
 return db.keranjang.map(function(k){var p=produkById(k.id);if(!p)return '';
  var harga=hargaEfektif(p,k.qty);
  return '<div class="item"><b>'+esc(p.nama)+(p.varian?' ('+esc(p.varian)+')':'')+'</b> · '+rp(harga)+
  (harga!==p.harga?' (grosir)':'')+' x '+qtyTampil(k.qty)+(p.satuan?' '+esc(p.satuan):'')+
  ' = <b>'+rp(harga*k.qty)+'</b>'+
  '<div class="row"><button class="alt" onclick="PP.ubahQty('+k.id+',-1)">−</button>'+
  '<input aria-label="Jumlah '+esc(p.nama)+'" type="number" min="0" step="any" inputmode="decimal" value="'+k.qty+
  '" style="width:90px" onchange="PP.aturQty('+k.id+',this.value)">'+
  '<button class="alt" onclick="PP.ubahQty('+k.id+',1)">+</button></div></div>'}).join('');
}
function produkHtml(){
 if(!db.produk.length)return '<p class="muted">Belum ada produk POS Plus.</p>';
 return db.produk.map(function(p){
  return '<div class="item"><b>'+esc(p.nama)+(p.varian?' ('+esc(p.varian)+')':'')+'</b> · '+esc(p.jenis)+
  (p.kategori?' · '+esc(p.kategori):'')+
  (p.aktif===false?' <span class="badge warn">Nonaktif</span>':'')+
  (!(p.harga>0)?' <span class="badge warn">Harga jual belum diatur</span>':'')+
  (p.modalKosong&&p.jenis!=='Jasa'?' <span class="badge warn">HPP belum diisi</span>':'')+
  '<br>'+(p.harga>0?rp(p.harga):'—')+' · modal '+(p.modal>0?rp(p.modal):'belum diisi')+
  ' · stok '+(p.jenis==='Jasa'||p.stokTakTerbatas?'∞':qtyTampil(p.stok))+(p.satuan?' '+esc(p.satuan):'')+
  (p.jenis!=='Jasa'&&!p.stokTakTerbatas&&p.stok<=p.stokMin?' <span class="badge warn">Menipis</span>':'')+
  (p.hargaGrosir>0&&p.qtyGrosir>0?'<br><small>Grosir '+qtyTampil(p.qtyGrosir)+'+ : '+rp(p.hargaGrosir)+'/'+esc(p.satuan||'pcs')+'</small>':'')+
  (p.barcode?'<br><small>Barcode '+esc(p.barcode)+'</small>':'')+
  '<div class="row"><button class="alt" onclick="PP.masukKeranjang('+p.id+')">+ Keranjang</button>'+
  '<button class="alt" onclick="PP.labelBarcode('+p.id+')">Label barcode</button>'+
  '<button class="alt" onclick="PP.editProduk('+p.id+')">Edit</button>'+
  '<button class="alt" onclick="PP.ubahAktifProduk('+p.id+')">'+(p.aktif===false?'Aktifkan':'Nonaktifkan')+'</button>'+
  '<button class="alt" onclick="PP.hapusProduk('+p.id+')">Hapus</button></div></div>'}).join('');
}
function riwayatHtml(admin){
 if(!db.transaksi.length)return '<p class="muted">Belum ada transaksi POS Plus.</p>';
 return db.transaksi.slice(0,15).map(function(t){
  return '<div class="item"><b>'+esc(t.nota)+'</b> · '+esc(t.tanggal)+' · '+esc(t.metode)+' · <b>'+rp(t.total)+'</b>'+
  (t.batal?' <span class="badge warn">DIBATALKAN</span>':'')+
  (t.pelanggan?'<br>'+esc(t.pelanggan):'')+(t.piutang&&!t.batal?'<br>Piutang sisa '+rp(t.piutang):'')+
  '<br><small>'+esc(t.batal?'Dibatalkan '+(t.batalPada||''):t.konfirmasi)+
  (t.kasir?' · kasir '+esc(t.kasir):'')+'</small>'+
  '<div class="row"><button class="alt" onclick="PP.strukWa('+t.id+')">Struk WA</button>'+
  (admin&&!t.batal&&String(t.konfirmasi).indexOf('Menunggu')===0?
   '<button class="alt" onclick="PP.konfirmasiBayar('+t.id+')">Konfirmasi uang masuk</button>':'')+
  (admin&&!t.batal&&t.piutang?'<button class="alt" onclick="PP.bayarPiutang('+t.id+')">Bayar piutang</button>':'')+
  (admin&&!t.batal?'<button class="alt" onclick="PP.batalTransaksi('+t.id+')">Batalkan</button>':'')+
  '</div></div>'}).join('');
}
function pembelianHtml(){
 if(!db.pembelian.length)return '<p class="muted">Belum ada pembelian supplier.</p>';
 return db.pembelian.slice(0,10).map(function(b){
  var sisa=b.total-(+b.terbayar||0);
  return '<div class="item"><b>'+esc(b.produk)+'</b> x'+qtyTampil(b.qty)+' · '+esc(b.tanggal)+
  '<br>'+rp(b.total)+(b.supplier?' · '+esc(b.supplier):'')+' · '+esc(b.cara||'Tunai / transfer')+
  (sisa>0?'<br>Utang supplier sisa <b>'+rp(sisa)+'</b>':'<br>Lunas')+
  (sisa>0?'<div class="row"><button class="alt" onclick="PP.bayarUtangSupplier('+b.id+')">Bayar utang supplier</button></div>':'')+
  '</div>'}).join('');
}
function pengeluaranHtml(){
 if(!db.pengeluaran.length)return '<p class="muted">Belum ada pengeluaran.</p>';
 return db.pengeluaran.slice(0,10).map(function(x){
  return '<div class="item"><b>'+esc(x.nama)+'</b> · '+esc(x.tanggal)+' · '+esc(x.kategori)+
  '<br>'+rp(x.jumlah)+'</div>'}).join('');
}
function bukuBesarHtml(){
 var bb=bukuBesar();
 if(!bb.length)return '<p class="muted">Buku besar kosong. Muncul otomatis dari transaksi, pembelian, pengeluaran, dan jurnal manual.</p>';
 var totalDebit=bb.reduce(function(s,b){return s+b.debit},0);
 var totalKredit=bb.reduce(function(s,b){return s+b.kredit},0);
 return '<p>Total debit <b>'+rp(totalDebit)+'</b> · total kredit <b>'+rp(totalKredit)+'</b> · selisih <b>'+rp(totalDebit-totalKredit)+'</b>'+
  (totalDebit===totalKredit?' (seimbang)':' (TIDAK seimbang — periksa jurnal manual/data lama)')+'</p>'+
  bb.slice(0,25).map(function(b){return '<div class="item"><small>'+esc(b.tanggal)+' · '+esc(b.akun)+'</small><br>'+
   esc(b.keterangan)+'<br>'+(b.debit?'Debit '+rp(b.debit):'Kredit '+rp(b.kredit))+'</div>'}).join('');
}
function restoHtml(dapur,admin){
 var status=['Baru','Dimasak','Siap'];
 return '<details data-pp="resto" open><summary><b>Mode resto — meja, QR menu & layar dapur</b></summary>'+
 (admin?'<label>Nama/nomor meja</label><input id="pp-meja-nama" placeholder="Contoh: Meja 1">'+
  '<div class="row"><button onclick="PP.tambahMeja()">Tambah meja</button></div>'
  :'<p class="muted">Mode kasir: tambah/hapus meja hanya admin. QR menu dan layar dapur tetap bisa dipakai.</p>')+
 (db.meja.length?db.meja.map(function(m){return '<div class="item"><b>'+esc(m.nama)+'</b>'+
   '<div class="row"><button class="alt" onclick="PP.qrMeja('+m.id+')">QR menu meja ini</button>'+
   (admin?'<button class="alt" onclick="PP.hapusMeja('+m.id+')">Hapus meja</button>':'')+
   '</div></div>'}).join('')
  :'<p class="muted">Belum ada meja.</p>')+
 '<div id="pp-qr"></div>'+
 '<h3>Layar dapur — pesanan masuk</h3>'+
 (dapur.length?dapur.map(function(p){return '<div class="item"><b>'+esc(p.antrean||'')+' · '+esc(p.menu||'')+' x'+(p.jumlah||1)+'</b>'+
   '<br>'+esc(p.nama||'')+(p.meja?' · Meja '+esc(p.meja):'')+' · '+esc(p.jenis||'')+
   '<br>Status: <b>'+esc(status[p.status]||'Baru')+'</b>'+
   '<div class="row"><button onclick="PP.majukanDapur('+p.id+')">'+(p.status===0?'Mulai masak':p.status===1?'Tandai siap':'Selesaikan')+'</button></div></div>'}).join('')
  :'<p class="muted">Tidak ada pesanan dapur berjalan. Pesanan dari QR menu masuk lewat WhatsApp warung, lalu dicatat di pesanan warung dan tampil di sini.</p>')+
 '</details>';
}
function segarkanTotal(){
 var h=hitung();
 if(el('pp-sub'))el('pp-sub').textContent=rp(h.sub);
 if(el('pp-diskon-tampil'))el('pp-diskon-tampil').textContent=rp(h.diskon);
 if(el('pp-ppn-tampil'))el('pp-ppn-tampil').textContent=rp(h.ppn);
 if(el('pp-total'))el('pp-total').textContent=rp(h.total);
 if(el('pp-kembalian'))el('pp-kembalian').textContent=rp(Math.max(0,num('pp-bayar')-h.total));
}

function render(){
 var wadah=el('pos-plus');if(!wadah)return;
 var state=tangkapState(wadah);
 var admin=db.set.role==='admin';
 var h=hitung();
 var menipis=db.produk.filter(function(p){return p.aktif!==false&&p.jenis!=='Jasa'&&!p.stokTakTerbatas&&p.stok<=p.stokMin});
 var piutang=db.transaksi.filter(function(t){return !t.batal&&t.piutang>0});
 var menunggu=db.transaksi.filter(function(t){return !t.batal&&String(t.konfirmasi).indexOf('Menunggu')===0});
 var utangSupplier=db.pembelian.filter(function(b){return b.total-(+b.terbayar||0)>0});
 var dapur=C.mode==='resto'?pesananDapur():[];
 var notif=[];
 if(peringatanPin)notif.push('⚠ '+esc(peringatanPin));
 if(!db.set.pinAdminHash)notif.push('⚠ PIN admin belum diatur. Mode kasir belum boleh aktif sampai PIN admin diatur di Pengaturan POS Plus.');
 if(menipis.length)notif.push('⚠ Stok menipis/habis: '+menipis.map(function(p){return esc(p.nama)+' ('+qtyTampil(p.stok)+')'}).join(', '));
 if(admin&&piutang.length)notif.push('💳 Piutang belum lunas: '+piutang.length+' transaksi, total '+rp(piutang.reduce(function(s,t){return s+t.piutang},0)));
 if(admin&&menunggu.length)notif.push('⏳ Pembayaran menunggu konfirmasi pemilik: '+menunggu.length+' transaksi');
 if(admin&&utangSupplier.length)notif.push('🧾 Utang supplier belum lunas: '+rp(utangSupplier.reduce(function(s,b){return s+b.total-(+b.terbayar||0)},0)));
 if(dapur.length)notif.push('🍳 Pesanan dapur berjalan: '+dapur.length);
 var lr=labaRugi(),terlaris=produkTerlaris();
 var produkPilihan=db.produk.filter(function(p){return p.aktif!==false}).map(function(p){
  return '<option value="'+p.id+'">'+esc(p.nama)+(p.varian?' ('+esc(p.varian)+')':'')+
  ' — stok '+(p.stokTakTerbatas?'∞':qtyTampil(p.stok))+'</option>'}).join('');
 var akunPilihan=daftarAkun().map(function(a){return '<option>'+esc(a)+'</option>'}).join('');

 wadah.innerHTML=
 '<style>.pp-grafik{display:flex;gap:6px;align-items:flex-end;margin:10px 0}.pp-batang{flex:1;text-align:center;min-width:0}.pp-batang-isi{background:var(--mint,#20BD91);border-radius:6px 6px 0 0;margin:0 auto;width:70%}.pp-batang small{display:block;font-size:11px;overflow-wrap:anywhere}.pp-label-kotak{border:1px dashed var(--line,#ccc);border-radius:12px;padding:14px;text-align:center;margin:10px 0;background:#fff;color:#172A35}.pp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}.pp-grid button{min-height:64px}#pp-area-cetak{display:none}'+
 '@media print{body.pp-cetak-aktif>*{display:none!important}body.pp-cetak-aktif>#pp-area-cetak{display:block!important;background:#fff;color:#000;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;font-size:14px;line-height:1.5;padding:8px}#pp-area-cetak table{width:100%;border-collapse:collapse}#pp-area-cetak td{border-bottom:1px solid #ccc;padding:6px;text-align:left}#pp-area-cetak .pp-label-kotak{border:1px dashed #999;border-radius:12px;padding:14px;text-align:center}#pp-area-cetak img,#pp-area-cetak svg,#pp-area-cetak canvas{max-width:100%}}'+
 '</style>'+
 '<h2>⚡ POS Plus — kasir, stok & laporan</h2>'+
 '<p class="muted">Mode <b>'+esc(db.set.role)+'</b>'+(db.set.shiftAktif?' · shift '+esc(namaKasirAktif())+' berjalan':'')+
 ' · Pembayaran QRIS/e-wallet/transfer/VA/kartu dicatat manual dan dikonfirmasi pemilik.</p>'+
 '<p class="muted"><b>POS Plus satu HP:</b> transaksi, poin, dan laporan POS tersimpan di HP ini saja, tidak sinkron antar HP. Jangan jualan POS bersamaan di dua HP. Stok aplikasi utama dikurangi/ditambah dari POS di HP ini; tampilan daftar utama bisa baru berubah setelah halaman dibuka ulang, dan sinkron antar HP aplikasi utama bisa menimpa stok bila HP lain mengubahnya.</p>'+
 (notif.length?'<div class="item">'+notif.join('<br>')+'</div>':'<p class="muted">Tidak ada pemberitahuan. Stok aman, tidak ada piutang/menunggu konfirmasi.</p>')+

 /* ---- kasir ---- */
 '<details data-pp="kasir" open><summary><b>Kasir cepat — scan barcode, jualan barang & jasa</b></summary>'+
 '<div class="row"><button onclick="PP.pindai()">📷 Pindai barcode</button></div>'+
 '<label><input type="checkbox" id="pp-scan-beruntun"> Pindai beruntun (kamera dibuka lagi setelah tiap barang masuk; ketuk Batal di kamera untuk berhenti)</label>'+
 '<p class="muted">Pemindai membaca satu barcode tiap kamera dibuka. Tanpa centang beruntun, ketuk Pindai lagi untuk barang berikutnya. Barang yang masuk tampil sebagai pemberitahuan kecil, bukan dialog.</p>'+
 '<label>Barcode manual</label><div class="row"><input id="pp-barcode" placeholder="Ketik barcode lalu Cari" style="flex:1;min-width:0" onkeydown="if(event.key===\'Enter\')PP.cariBarcode(this.value)">'+
 '<button class="alt" onclick="PP.cariBarcode(document.getElementById(\'pp-barcode\').value)">Cari</button></div>'+
 '<div id="pp-pilih-varian">'+(pilihanVarian?
   '<p><b>Barcode '+esc(pilihanVarian.kode)+' dipakai beberapa varian. Pilih:</b></p><div class="row">'+
   pilihanVarian.ids.map(function(id){var p=produkById(id);if(!p)return '';
    return '<button class="alt" onclick="PP.pilihVarian('+id+')">'+esc(p.nama)+' — '+esc(p.varian||'tanpa varian')+' · '+rp(p.harga)+'</button>'}).join('')+'</div>':'')+'</div>'+
 '<label>Cari produk</label><input id="pp-cari" placeholder="Nama produk / varian / kategori" oninput="PP.saringProduk(this.value)">'+
 '<div class="pp-grid" id="pp-grid-produk">'+gridProduk('')+'</div>'+
 '<h3>Keranjang</h3><div id="pp-keranjang">'+keranjangHtml()+'</div>'+
 '<label>Nama pelanggan</label><input id="pp-pelanggan" placeholder="Untuk utang/poin/struk WA">'+
 '<label>WhatsApp pelanggan</label><input id="pp-wa" inputmode="tel" placeholder="08xxxxxxxxxx">'+
 '<label>Pegawai/kasir penjual (komisi)</label><select id="pp-pegawai"><option value="">— tanpa pegawai —</option>'+
  db.pegawai.map(function(p){return '<option value="'+p.id+'">'+esc(p.nama)+'</option>'}).join('')+'</select>'+
 '<label>Tanggal transaksi (boleh backdate)</label><input id="pp-tanggal" type="date" value="'+hariIni()+'" max="'+hariIni()+'">'+
 '<label>Diskon (Rp)</label><input id="pp-diskon" type="number" min="0" inputmode="numeric" oninput="PP.segarkanTotal()">'+
 '<label>Diskon (%)</label><input id="pp-diskon-persen" type="number" min="0" max="100" inputmode="numeric" oninput="PP.segarkanTotal()">'+
 '<p>Subtotal <b id="pp-sub">'+rp(h.sub)+'</b> · Diskon <b id="pp-diskon-tampil">'+rp(h.diskon)+'</b>'+
 (db.set.ppnAktif?' · PPN '+db.set.ppn+'% <b id="pp-ppn-tampil">'+rp(h.ppn)+'</b>':'')+
 ' · <b>Total <span id="pp-total">'+rp(h.total)+'</span></b></p>'+
 '<label>Metode bayar</label><select id="pp-metode"><option>Tunai</option><option>QRIS (manual)</option><option>OVO</option><option>GoPay</option><option>DANA</option><option>ShopeePay</option><option>Transfer / VA (manual)</option><option>Kartu (manual)</option><option>Utang</option></select>'+
 '<label>Uang dibayar/diterima (tunai: kembalian otomatis; non-tunai kosongkan bila lunas penuh; utang: isi DP bila ada)</label>'+
 '<input id="pp-bayar" type="number" min="0" inputmode="numeric" oninput="PP.segarkanTotal()">'+
 '<p>Kembalian: <b id="pp-kembalian">Rp0</b></p>'+
 '<div class="row"><button onclick="PP.checkout()">Selesaikan transaksi</button></div>'+
 '<p class="muted">QRIS/e-wallet/transfer/VA/kartu: terima pembayaran seperti biasa, transaksi tercatat “menunggu konfirmasi pemilik” sampai admin memastikan uang masuk. Poin pelanggan diberikan setelah pembayaran terkonfirmasi dan lunas. Pembayaran diterima langsung oleh pemilik usaha dan dikonfirmasi manual.</p>'+
 '<h3>Riwayat transaksi POS</h3>'+riwayatHtml(admin)+
 '</details>'+

 /* ---- produk ---- */
 '<details data-pp="produk"><summary><b>Produk, varian, barcode, pembelian & pengeluaran</b></summary>'+
 (admin?
 '<div class="row"><button class="alt" onclick="PP.imporDariAplikasi()">Impor produk dari data aplikasi ini</button>'+
 '<button class="alt" onclick="PP.eksporProduk()">Export produk CSV (Excel)</button></div>'+
 '<p class="muted">Impor melewati data contoh, produk nonaktif, dan menu tidak tersedia. Produk yang tidak lagi aktif di data utama ditandai nonaktif di POS.</p>'+
 '<label>Import produk CSV (Excel: simpan sebagai CSV, kolom nama;jenis;varian;kategori;barcode;harga;modal;stok;stok_min;satuan;harga_grosir;qty_grosir;aktif — angka 15.000 dibaca lima belas ribu)</label>'+
 '<input type="file" accept=".csv,text/csv" aria-label="Import produk CSV" onchange="PP.imporCsv(this)">'+
 '<label>Nama produk/jasa</label><input id="pp-p-nama" placeholder="Contoh: Hijab pashmina / Jasa potong rambut">'+
 '<label>Jenis</label><select id="pp-p-jenis"><option>Barang</option><option>Jasa</option></select>'+
 '<label>Varian ukuran/warna</label><input id="pp-p-varian" placeholder="Contoh: L / Hitam">'+
 '<label>Kategori</label><input id="pp-p-kategori" placeholder="Contoh: Makanan / Minuman">'+
 '<label>Barcode (sama hanya boleh untuk varian berbeda)</label><input id="pp-p-barcode" placeholder="Barcode kemasan">'+
 '<label>Harga jual (Rp)</label><input id="pp-p-harga" type="number" min="0" inputmode="numeric">'+
 '<label>Harga modal/HPP (Rp, kosongkan bila belum tahu — laba ditandai HPP belum diisi)</label><input id="pp-p-modal" type="number" min="0" inputmode="numeric">'+
 '<label>Stok</label><input id="pp-p-stok" type="number" min="0" step="any" inputmode="decimal">'+
 '<label>Satuan</label><input id="pp-p-satuan" placeholder="pcs / kg / liter / porsi">'+
 '<label><input type="checkbox" id="pp-p-desimal"> Jumlah bisa desimal (kg/liter, tombol +/− 0,5)</label>'+
 '<label>Harga grosir per satuan (Rp, kosongkan bila tidak ada)</label><input id="pp-p-grosir" type="number" min="0" inputmode="numeric">'+
 '<label>Minimal qty grosir</label><input id="pp-p-qtygrosir" type="number" min="0" step="any" inputmode="decimal">'+
 '<label>Peringatan stok menipis di bawah</label><input id="pp-p-stokmin" type="number" min="0" value="5" inputmode="numeric">'+
 '<div class="row"><button id="pp-tombol-produk" onclick="PP.simpanProduk()">'+(editProdukId?'Simpan perubahan produk':'Tambah produk/varian')+'</button>'+
 '<button class="alt" id="pp-batal-edit-produk" style="display:'+(editProdukId?'':'none')+'" onclick="PP.batalEditProduk()">Batal edit</button></div>'+
 '<div id="pp-label"></div>'+
 produkHtml()+
 '<h3>Pembelian dari supplier (stok nambah otomatis)</h3>'+
 '<label>Produk</label><select id="pp-beli-produk">'+produkPilihan+'</select>'+
 '<label>Jumlah beli</label><input id="pp-beli-qty" type="number" min="0" step="any" inputmode="decimal">'+
 '<label>Harga beli per satuan (Rp)</label><input id="pp-beli-harga" type="number" min="0" inputmode="numeric">'+
 '<label>Supplier</label><input id="pp-beli-supplier" placeholder="Nama agen/supplier">'+
 '<label>Cara bayar pembelian</label><select id="pp-beli-cara"><option>Tunai / transfer</option><option>Utang supplier</option></select>'+
 '<label>DP/terbayar sekarang bila utang supplier (Rp)</label><input id="pp-beli-terbayar" type="number" min="0" inputmode="numeric">'+
 '<label>Tanggal pembelian</label><input id="pp-beli-tanggal" type="date" value="'+hariIni()+'" max="'+hariIni()+'">'+
 '<div class="row"><button onclick="PP.pembelianSupplier()">Catat pembelian</button></div>'+
 pembelianHtml()+
 '<h3>Pengeluaran operasional</h3>'+
 '<label>Keperluan</label><input id="pp-keluar-nama" placeholder="Contoh: Plastik, bensin, listrik">'+
 '<label>Kategori</label><select id="pp-keluar-kat"><option>Operasional</option><option>Transport</option><option>Listrik & air</option><option>Sewa</option><option>Gaji</option><option>Lainnya</option></select>'+
 '<label>Jumlah (Rp)</label><input id="pp-keluar-jumlah" type="number" min="0" inputmode="numeric">'+
 '<label>Tanggal</label><input id="pp-keluar-tanggal" type="date" value="'+hariIni()+'" max="'+hariIni()+'">'+
 '<div class="row"><button onclick="PP.tambahPengeluaran()">Catat pengeluaran</button></div>'+
 pengeluaranHtml()
 :'<p class="muted">Mode kasir: tambah/edit/hapus/import/export produk, pembelian, dan pengeluaran hanya admin.</p>')+
 '</details>'+

 /* ---- pelanggan, pegawai, role, shift ---- */
 '<details data-pp="orang"><summary><b>Pelanggan, pegawai, role & shift kasir</b></summary>'+
 (admin?
 '<label>Nama pelanggan</label><input id="pp-pl-nama"><label>WhatsApp</label><input id="pp-pl-wa" inputmode="tel">'+
 '<div class="row"><button id="pp-tombol-pelanggan" onclick="PP.simpanPelanggan()">'+(editPelangganId?'Simpan perubahan pelanggan':'Tambah pelanggan')+'</button></div>'+
 (db.pelanggan.length?db.pelanggan.map(function(p){return '<div class="item"><b>'+esc(p.nama)+'</b> · poin '+(+p.poin||0)+
   ' ('+rp((+p.poin||0)*db.set.poinNilai)+')'+(p.wa?' · '+esc(p.wa):'')+
   '<div class="row"><button class="alt" onclick="PP.tukarPoin('+p.id+')">Tukar poin</button>'+
   '<button class="alt" onclick="PP.editPelanggan('+p.id+')">Edit</button>'+
   '<button class="alt" onclick="PP.hapusPelanggan('+p.id+')">Hapus</button></div></div>'}).join('')
  :'<p class="muted">Belum ada pelanggan. Pelanggan juga tercatat otomatis saat transaksi diisi namanya.</p>')+
 '<label>Nama pegawai/kasir</label><input id="pp-pg-nama">'+
 '<label>Komisi jasa</label><select id="pp-pg-jenis"><option value="tetap">Tetap per transaksi (Rp)</option><option value="persen">Persentase dari total (%)</option></select>'+
 '<label>Besar komisi</label><input id="pp-pg-komisi" type="number" min="0" inputmode="numeric">'+
 '<div class="row"><button id="pp-tombol-pegawai" onclick="PP.simpanPegawai()">'+(editPegawaiId?'Simpan perubahan pegawai':'Tambah pegawai')+'</button></div>'+
 (db.pegawai.length?db.pegawai.map(function(p){var k=komisiPegawai(p.nama);
   return '<div class="item"><b>'+esc(p.nama)+'</b> · komisi '+(p.komisiJenis==='persen'?p.komisi+'%':rp(p.komisi)+'/transaksi')+
   '<br>Terkumpul '+rp(k.terkumpul)+' · terbayar '+rp(k.terbayar)+' · <b>sisa '+rp(k.sisa)+'</b>'+
   '<div class="row"><button class="alt" onclick="PP.bayarKomisi('+p.id+')">Bayar komisi</button>'+
   '<button class="alt" onclick="PP.editPegawai('+p.id+')">Edit</button>'+
   '<button class="alt" onclick="PP.hapusPegawai('+p.id+')">Hapus</button></div></div>'}).join('')
  :'<p class="muted">Belum ada pegawai. Komisi lama (sebelum ada catatan pembayaran komisi) dianggap belum dibayar; catat pembayarannya bila sudah dibayar.</p>')
 :'<p class="muted">Mode kasir: data pelanggan/pegawai, tukar poin, dan pembayaran komisi hanya admin. Nama pelanggan tetap bisa diisi saat transaksi.</p>')+
 '<h3>Role kasir & admin</h3><p class="muted">Kasir hanya bisa jualan, shift, struk WA, QR menu, dan layar dapur. Produk, pembelian, pengeluaran, pelanggan/pegawai, konfirmasi uang, bayar piutang, meja, laporan, akuntansi, audit, dan pengaturan hanya admin. Mode kasir hanya aktif setelah PIN admin diatur.</p>'+
 '<div class="row"><button class="alt" onclick="PP.gantiRole(\'kasir\')">Masuk mode kasir</button>'+
 '<button class="alt" onclick="PP.gantiRole(\'admin\')">Masuk mode admin</button></div>'+
 '<h3>Shift kasir (multi-kasir)</h3>'+
 '<label>Nama kasir bertugas</label><input id="pp-shift-nama">'+
 '<label>Kas awal / modal laci (Rp)</label><input id="pp-shift-kas" type="number" min="0" inputmode="numeric">'+
 '<div class="row"><button onclick="PP.mulaiShift()">Mulai shift</button></div>'+
 '<label>Kas akhir di laci (Rp)</label><input id="pp-shift-kasakhir" type="number" min="0" inputmode="numeric">'+
 '<div class="row"><button class="alt" onclick="PP.selesaiShift()">Selesaikan shift</button></div>'+
 (db.shift.length?db.shift.slice(0,10).map(function(s){return '<div class="item"><b>'+esc(s.kasir)+'</b> · '+
   new Date(s.mulai).toLocaleString('id-ID')+(s.selesai?' · jual '+rp(s.totalJual||0)+' · selisih '+rp(s.selisih||0):' · berjalan')+'</div>'}).join(''):'')+
 '</details>'+

 (C.mode==='resto'?restoHtml(dapur,admin):'')+

 (admin?
 /* ---- laporan & akuntansi ---- */
 '<details data-pp="laporan"><summary><b>Dashboard, laporan & akuntansi</b></summary>'+
 '<h3>Grafik penjualan 7 hari</h3>'+grafik7Hari()+
 '<label>Laporan dari tanggal</label><input id="pp-lap-dari" type="date" value="'+periode.dari+'">'+
 '<label>Sampai tanggal</label><input id="pp-lap-sampai" type="date" value="'+periode.sampai+'">'+
 '<div class="row"><button onclick="PP.aturPeriode()">Terapkan periode</button>'+
 '<button class="alt" onclick="PP.presetPeriode(\'hari\')">Hari ini</button>'+
 '<button class="alt" onclick="PP.presetPeriode(\'7hari\')">7 hari</button>'+
 '<button class="alt" onclick="PP.presetPeriode(\'bulan\')">Bulan ini</button></div>'+
 '<p>Periode <b>'+esc(periode.dari)+' s/d '+esc(periode.sampai)+'</b> · Penjualan <b>'+rp(lr.jual)+'</b> ('+lr.transaksi+' transaksi) · '+
 'Piutang <b>'+rp(piutang.reduce(function(s,t){return s+t.piutang},0))+'</b> · '+
 'Nilai stok <b>'+rp(db.produk.reduce(function(s,p){return s+(p.stokTakTerbatas?0:p.stok*p.modal)},0))+'</b></p>'+
 '<h3>Produk terlaris periode ini</h3>'+
 (terlaris.length?terlaris.slice(0,10).map(function(p,i){
   return '<div class="item">'+(i+1)+'. <b>'+esc(p.nama)+'</b> · x'+qtyTampil(p.qty)+(p.satuan?' '+esc(p.satuan):'')+' · '+rp(p.omzet)+'</div>'}).join('')
  :'<p class="muted">Belum ada penjualan pada periode ini.</p>')+
 '<div class="row"><button class="alt" onclick="PP.laporanWa()">Kirim laporan WA</button>'+
 '<button class="alt" onclick="PP.eksporLaporan(\'penjualan\')">Export penjualan CSV/Excel</button>'+
 '<button class="alt" onclick="PP.eksporLaporan(\'terlaris\')">Export produk terlaris</button></div>'+
 '<div class="row"><button class="alt" onclick="PP.eksporLaporan(\'pengeluaran\')">Export pengeluaran</button>'+
 '<button class="alt" onclick="PP.eksporLaporan(\'pembelian\')">Export pembelian</button>'+
 '<button class="alt" onclick="PP.eksporLaporan(\'laba-rugi\')">Export laba rugi</button></div>'+
 '<div class="row"><button class="alt" onclick="PP.eksporLaporan(\'stok\')">Export stok CSV/Excel</button>'+
 '<button class="alt" onclick="PP.eksporLaporan(\'piutang\')">Laporan piutang</button>'+
 '<button class="alt" onclick="PP.eksporLaporan(\'komisi\')">Laporan komisi</button></div>'+
 '<div class="row"><button class="alt" onclick="PP.eksporLaporan(\'shift\')">Laporan shift kasir</button>'+
 '<button class="alt" onclick="PP.eksporLaporan(\'buku-besar\')">Export buku besar</button>'+
 '<button class="alt" onclick="PP.eksporLaporan(\'audit\')">Export audit log</button></div>'+
 '<div class="row"><button class="alt" onclick="PP.cetakLaporan()">Cetak / simpan PDF laporan ini saja</button></div>'+
 '<h3>Laba rugi periode ini (otomatis dari data)</h3>'+
 '<div class="item">Pendapatan: <b>'+rp(lr.pendapatan)+'</b><br>Harga pokok: '+rp(lr.hpp)+
 '<br>Laba kotor: <b>'+rp(lr.kotor)+'</b><br>Komisi: '+rp(lr.komisi)+'<br>Pengeluaran: '+rp(lr.keluar)+
 '<br><b>Laba bersih: '+rp(lr.bersih)+'</b>'+
 (lr.hppBelum?'<br><b>HPP belum diisi di '+lr.hppBelum+' transaksi</b> — laba terlihat lebih besar dari sebenarnya. Isi modal/HPP produk lewat Edit.':'')+
 '</div>'+
 '<h3>Akun (chart of account sederhana)</h3><p class="muted">'+esc(daftarAkun().join(' · '))+'</p>'+
 '<label>Nama akun tambahan</label><input id="pp-akun-nama" placeholder="Contoh: Beban kemasan">'+
 '<label>Jenis akun</label><select id="pp-akun-jenis"><option>Beban</option><option>Aset</option><option>Kewajiban</option><option>Modal</option><option>Pendapatan</option></select>'+
 '<div class="row"><button class="alt" onclick="PP.tambahAkun()">Tambah akun</button></div>'+
 (db.akunTambahan.length?db.akunTambahan.map(function(a){
   return '<div class="item"><b>'+esc(a.nama)+'</b> · '+esc(a.jenis)+
   '<div class="row"><button class="alt" onclick="PP.editAkun('+a.id+')">Edit nama</button>'+
   '<button class="alt" onclick="PP.hapusAkun('+a.id+')">Hapus</button></div></div>'}).join(''):'')+
 '<h3>Jurnal manual</h3>'+
 '<label>Tanggal jurnal</label><input id="pp-jurnal-tanggal" type="date" value="'+hariIni()+'" max="'+hariIni()+'">'+
 '<label>Akun debit</label><select id="pp-jurnal-debit">'+akunPilihan+'</select>'+
 '<label>Akun kredit</label><select id="pp-jurnal-kredit">'+akunPilihan+'</select>'+
 '<label>Jumlah (Rp)</label><input id="pp-jurnal-jumlah" type="number" min="0" inputmode="numeric">'+
 '<label>Keterangan</label><input id="pp-jurnal-ket" placeholder="Contoh: Setoran modal pemilik">'+
 '<div class="row"><button class="alt" onclick="PP.jurnalManualBaru()">Catat jurnal manual</button></div>'+
 '<h3>Buku besar terakhir</h3>'+bukuBesarHtml()+
 '<h3>Audit log aktivitas</h3>'+(db.audit.length?db.audit.slice(0,20).map(function(a){
   return '<div class="item"><small>'+esc(new Date(a.waktu).toLocaleString('id-ID'))+' · '+esc(a.role)+
   (a.kasir?' · kasir '+esc(a.kasir):'')+'</small><br><b>'+esc(a.aksi)+'</b> '+esc(a.detail)+'</div>'}).join('')
  :'<p class="muted">Belum ada aktivitas tercatat.</p>')+
 '</details>'+

 /* ---- pengaturan ---- */
 '<details data-pp="pengaturan"><summary><b>Pengaturan POS Plus</b></summary>'+
 '<label>Nama usaha (di struk & QR menu)</label><input id="pp-set-usaha" value="'+esc(db.set.namaUsaha)+'">'+
 '<label>WhatsApp pemilik (wajib valid untuk order QR menu & laporan)</label><input id="pp-set-wa" inputmode="tel" value="'+esc(db.set.waOwner)+'" placeholder="08xxxxxxxxxx">'+
 '<label>Link bayar manual (bila punya, tampil di struk piutang)</label><input id="pp-set-link" value="'+esc(db.set.linkBayar)+'" placeholder="https://...">'+
 '<label><input type="checkbox" id="pp-set-ppn-aktif" '+(db.set.ppnAktif?'checked':'')+'> Kenakan PPN</label>'+
 '<label>PPN (%)</label><input id="pp-set-ppn" type="number" min="0" value="'+esc(db.set.ppn)+'">'+
 '<label>Poin: 1 poin tiap belanja (Rp)</label><input id="pp-set-poinper" type="number" min="0" value="'+esc(db.set.poinPer)+'">'+
 '<label>Nilai 1 poin saat ditukar (Rp)</label><input id="pp-set-poinnilai" type="number" min="0" value="'+esc(db.set.poinNilai)+'">'+
 '<p class="muted">PIN admin: <b>'+(db.set.pinAdminHash?'sudah diatur':'belum diatur — mode kasir belum boleh aktif')+'</b> · PIN kasir: <b>'+(db.set.pinKasirHash?'sudah diatur':'belum diatur (kasir masuk tanpa PIN, kembali ke admin tetap pakai PIN admin)')+'</b>. PIN disimpan sebagai hash lokal, bukan angka aslinya. Ini penghalang kasir iseng, bukan keamanan bank: jangan tinggalkan HP dalam mode admin.</p>'+
 '<label>PIN admin baru (kosongkan bila tidak ganti)</label><input id="pp-set-pinadmin" type="password" inputmode="numeric" autocomplete="new-password">'+
 '<label>PIN kasir baru (kosongkan bila tidak ganti)</label><input id="pp-set-pinkasir" type="password" inputmode="numeric" autocomplete="new-password">'+
 '<div class="row"><button onclick="PP.simpanPengaturan()">Simpan pengaturan</button></div>'+
 '</details>'
 :'<p class="muted">Mode kasir: dashboard, laporan, akuntansi, audit, dan pengaturan hanya tampil di mode admin (PIN admin).</p>')+

 /* ---- tutorial ---- */
 '<details data-pp="tutorial"><summary><b>Tutorial POS Plus</b></summary><ol>'+
 '<li>Admin ketuk <b>Impor produk dari data aplikasi ini</b> supaya produk/menu asli yang aktif masuk kasir (data contoh/nonaktif tidak ikut), atau tambah produk/varian manual. Produk dari Stok &amp; Gudang harga jualnya harus diatur admin dulu — harga di gudang adalah harga modal, jangan dijual segitu.</li>'+
 '<li>Jualan: pindai barcode (satu barcode tiap kamera dibuka; centang <b>Pindai beruntun</b> supaya kamera dibuka lagi otomatis) atau ketuk produk, isi pelanggan/pegawai bila perlu, atur diskon, pilih metode bayar, isi uang dibayar, ketuk Selesaikan transaksi.</li>'+
 '<li>Tunai kembalian terhitung otomatis. QRIS/e-wallet/transfer/kartu dicatat manual: pastikan uang masuk lalu admin ketuk Konfirmasi di riwayat. Poin pelanggan diberikan setelah pembayaran terkonfirmasi dan lunas.</li>'+
 '<li>Utang: pilih metode Utang, isi nama pelanggan, isi DP bila ada; piutang tercatat dan bisa dibayar sebagian oleh admin.</li>'+
 '<li>Backdate: ganti tanggal transaksi sebelum menyelesaikan (tidak boleh tanggal masa depan; pembelian/pengeluaran juga tidak boleh masa depan).</li>'+
 '<li>Stok bertambah lewat Pembelian dari supplier (tunai atau utang supplier); stok menipis tampil sebagai pemberitahuan di atas. Menu warung yang modal/HPP-nya belum diisi ditandai, supaya laba tidak terlihat menggelembung.</li>'+
 '<li>Atur <b>PIN admin</b> dulu, baru aktifkan mode kasir. Kasir mulai shift sebelum jualan, selesaikan shift dengan kas akhir supaya selisih terhitung.</li>'+
 (C.mode==='resto'?'<li>Resto: admin tambah meja dan isi WhatsApp pemilik yang valid, buat QR menu tiap meja (menu habis/nonaktif/contoh tidak ikut), cetak dan tempel. Pelanggan memindai, memilih menu, mengisi nama, pesanan terkirim ke WhatsApp warung; warung verifikasi harga &amp; ketersediaan, masukkan ke pesanan warung, lalu pantau di Layar dapur. Buat QR baru bila harga/menu berubah.</li>':'')+
 '<li>Admin melihat grafik, produk terlaris, laporan periode CSV/Excel, cetak/PDF area laporan saja, laba rugi, buku besar seimbang, jurnal manual, dan audit log.</li>'+
 '<li><b>Satu HP:</b> data POS Plus tidak sinkron antar HP. Pakai POS di satu HP kasir saja; stok aplikasi utama dijaga dari HP itu.</li></ol>'+
 '<p class="muted">Pembayaran dicatat manual dan dikonfirmasi pemilik. Pemberitahuan tampil di dalam aplikasi, struk/laporan siap kirim WhatsApp dengan satu ketuk.</p></details>';

 pulihkanState(wadah,state);
}

window.PP={
 masukKeranjang:masukKeranjang,ubahQty:ubahQty,aturQty:aturQty,cariBarcode:cariBarcode,
 pilihVarian:pilihVarian,checkout:checkout,
 konfirmasiBayar:konfirmasiBayar,bayarPiutang:bayarPiutang,batalTransaksi:batalTransaksi,
 simpanProduk:simpanProduk,editProduk:editProduk,batalEditProduk:batalEditProduk,
 hapusProduk:hapusProduk,ubahAktifProduk:ubahAktifProduk,imporDariAplikasi:imporDariAplikasi,
 eksporProduk:eksporProduk,imporCsv:imporCsv,labelBarcode:labelBarcode,
 pembelianSupplier:pembelianSupplier,bayarUtangSupplier:bayarUtangSupplier,
 tambahPengeluaran:tambahPengeluaran,
 simpanPelanggan:simpanPelanggan,editPelanggan:editPelanggan,hapusPelanggan:hapusPelanggan,
 tukarPoin:tukarPoin,simpanPegawai:simpanPegawai,editPegawai:editPegawai,
 hapusPegawai:hapusPegawai,bayarKomisi:bayarKomisi,
 simpanPengaturan:simpanPengaturan,gantiRole:gantiRole,mulaiShift:mulaiShift,selesaiShift:selesaiShift,
 eksporLaporan:eksporLaporan,aturPeriode:aturPeriode,presetPeriode:presetPeriode,
 tambahAkun:tambahAkun,editAkun:editAkun,hapusAkun:hapusAkun,jurnalManualBaru:jurnalManualBaru,
 tambahMeja:tambahMeja,hapusMeja:hapusMeja,qrMeja:qrMeja,majukanDapur:majukanDapur,
 segarkanTotal:segarkanTotal,
 saringProduk:function(q){var g=el('pp-grid-produk');if(g)g.innerHTML=gridProduk(q)},
 pindai:function(){
  if(!(window.PemindaiBarcode&&PemindaiBarcode.buka))
   return alertKu('Pemindai kamera tidak termuat di halaman ini. Ketik barcode manual lalu ketuk Cari.');
  PemindaiBarcode.buka({judul:'Pindai barcode — masuk keranjang',onHasil:function(kode){
   var hasil=cariBarcode(kode);
   var beruntun=el('pp-scan-beruntun')&&el('pp-scan-beruntun').checked;
   if(beruntun&&(hasil==='masuk'||hasil==='gagal'))
    setTimeout(function(){window.PP.pindai()},400);
  }});
 },
 strukWa:function(id){var t=db.transaksi.find(function(x){return x.id===id});if(t)bukaWa(t.wa,strukTeks(t))},
 laporanWa:function(){
  if(!adminSaja('mengirim laporan WA'))return;
  audit('Kirim laporan WA',periode.dari+' s/d '+periode.sampai);simpanTanpaRender();
  bukaWa(db.set.waOwner,laporanTeks());
 },
 cetakLaporan:cetakLaporan,
 cetakLabel:function(){
  var kotak=document.querySelector('#pp-label .pp-label-kotak');
  if(!kotak)return alertKu('Buat label barcode dulu dari daftar produk.');
  cetakArea('Label barcode',kotak.cloneNode(true));
 },
 cetakQr:function(){
  var kotak=document.querySelector('#pp-qr .pp-label-kotak');
  if(!kotak)return alertKu('Buat QR meja dulu.');
  var salinan=kotak.cloneNode(true);
  var tautan=salinan.querySelector('.pp-qr-tautan');if(tautan)tautan.remove();
  cetakArea('QR menu meja',salinan);
 },
 salinTautanQr:function(){var w=el('pp-qr');var t=w?w.dataset.tautan:'';
  if(navigator.clipboard&&t)navigator.clipboard.writeText(t).then(function(){toast('Tautan menu disalin.')},function(){alertKu(t)});
  else alertKu(t||'Buat QR meja dulu.')}
};
function pasang(){
 if(el('pos-plus')){render();return}
 var s=document.createElement('section');s.className='card';s.id='pos-plus';
 var main=document.querySelector('main');
 if(main)main.appendChild(s);else document.body.appendChild(s);
 render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',pasang);else pasang();
window.__posPlus={get db(){return db},render:render,KEY:KEY,
 parseCsv:parseCsv,angkaIndonesia:angkaIndonesia,bukuBesar:bukuBesar,
 produkSumber:produkSumber,hashPin:hashPin,produkTerlaris:produkTerlaris};
})();
