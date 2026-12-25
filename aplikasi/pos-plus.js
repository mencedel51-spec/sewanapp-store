/* SewanApp Store — POS Plus (Rp0, tanpa payment gateway berbayar).
   Fitur: kasir scan barcode, barang & jasa, varian, diskon, PPN opsional,
   backdate, tunai kembalian otomatis, QRIS/e-wallet/transfer/VA/kartu dicatat
   manual konfirmasi pemilik, utang/piutang, import/export CSV (Excel),
   label barcode, pembelian supplier, pengeluaran, stok menipis, pelanggan
   poin loyalitas, pegawai komisi, role kasir/admin PIN, shift multi-kasir,
   dashboard grafik, laporan, akuntansi sederhana, audit log, struk WA,
   mode resto: meja, QR menu, layar dapur.
   Konfigurasi: window.POSPLUS={slug,title,mode:'pos'|'stok'|'resto',sourceKey,sourceType} */
(function(){
'use strict';
var C=window.POSPLUS||{slug:'pos',title:'POS',mode:'pos'};
var KEY='sewanapp-posplus-'+C.slug+'-v1';
function hariIni(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function rp(n){return 'Rp'+Math.round(+n||0).toLocaleString('id-ID')}
function uid(){return Date.now()+Math.floor(Math.random()*100000)}
var db;
try{db=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){db=null}
if(!db||!Array.isArray(db.produk))db={produk:[],transaksi:[],pelanggan:[],pegawai:[],pengeluaran:[],pembelian:[],shift:[],audit:[],meja:[],keranjang:[],
 set:{ppn:11,ppnAktif:false,poinPer:10000,poinNilai:100,role:'admin',pinAdmin:'',pinKasir:'',shiftAktif:null,namaUsaha:'',waOwner:'',linkBayar:''}};
['transaksi','pelanggan','pegawai','pengeluaran','pembelian','shift','audit','meja','keranjang'].forEach(function(k){if(!Array.isArray(db[k]))db[k]=[]});
if(!db.set)db.set={ppn:11,ppnAktif:false,poinPer:10000,poinNilai:100,role:'admin',pinAdmin:'',pinKasir:'',shiftAktif:null,namaUsaha:'',waOwner:'',linkBayar:''};
function simpan(){try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){}render()}
function audit(aksi,detail){db.audit.unshift({id:uid(),waktu:new Date().toISOString(),role:db.set.role,aksi:aksi,detail:detail||''});db.audit=db.audit.slice(0,500)}
function alertKu(p){if(window.sewanAlert)sewanAlert(p);else alert(p)}
function konfirm(p,ya){if(window.sewanConfirm)sewanConfirm(p,ya);else if(confirm(p))ya()}
function waNomor(n){n=String(n||'').replace(/\D/g,'');if(n.startsWith('0'))n='62'+n.slice(1);return n}
function bukaWa(nomor,teks){window.open('https://wa.me/'+waNomor(nomor)+'?text='+encodeURIComponent(teks),'_blank')}
function csvUnduh(rows,nama){var csv=rows.map(function(r){return r.map(function(x){var t=String(x==null?'':x).replace(/"/g,'""');if(/^[=+\-@]/.test(t))t="'"+t;return '"'+t+'"'}).join(';')}).join('\n');
 if(window.sewanUnduhCsv)sewanUnduhCsv(csv,nama,'POS Plus '+C.title);else alertKu('Unduh CSV tidak tersedia di browser ini.')}
function el(id){return document.getElementById(id)}
function val(id){var e=el(id);return e?e.value.trim():''}
function num(id){return +val(id)||0}

/* ---------- impor produk dari data aplikasi utama ---------- */
function produkSumber(){
 var out=[];if(!C.sourceKey)return out;
 var s;try{s=JSON.parse(localStorage.getItem(C.sourceKey)||'null')}catch(e){s=null}
 if(!s)return out;
 if(C.sourceType==='kasir')(s.barang||[]).forEach(function(b){out.push({sourceId:b.id,nama:b.nama,jenis:b.kat==='Layanan'?'Jasa':'Barang',varian:'',barcode:b.barcode||'',harga:+b.harga||0,modal:+b.modal||0,stok:+b.stok||0,stokMin:+b.stokMin||5})});
 if(C.sourceType==='rekapku')(s.produk||[]).forEach(function(b){out.push({sourceId:b.id,nama:b.nama,jenis:'Barang',varian:'',barcode:b.barcode||'',harga:+b.harga||0,modal:+b.modal||0,stok:+b.stok||0,stokMin:5})});
 if(C.sourceType==='sembako')(s.barang||[]).forEach(function(b){out.push({sourceId:b.id,nama:b.nama,jenis:'Barang',varian:'',barcode:b.barcode||'',harga:+b.ecer||0,modal:+b.modal||0,stok:+b.stok||0,stokMin:+b.batas||5})});
 if(C.sourceType==='stok')(s.barang||[]).forEach(function(b){out.push({sourceId:b.id,nama:b.nama,jenis:'Barang',varian:'',barcode:b.barcode||'',harga:+b.hargaTerakhir||+b.modal||0,modal:+b.modal||0,stok:+b.stok||0,stokMin:+b.batas||5})});
 if(C.sourceType==='warung')(s.menu||[]).forEach(function(b){out.push({sourceId:b.id,nama:b.nama,jenis:'Barang',varian:b.kategori||'',barcode:'',harga:+b.harga||0,modal:0,stok:b.porsi==null?999:+b.porsi,stokMin:5})});
 return out;
}
function kurangiStokSumber(sourceId,qty){
 if(!C.sourceKey||sourceId==null)return;
 var s;try{s=JSON.parse(localStorage.getItem(C.sourceKey)||'null')}catch(e){return}
 if(!s)return;
 var daftar=s.barang||s.produk||s.menu||[];
 var b=daftar.find(function(x){return x.id===sourceId});if(!b)return;
 if(C.sourceType==='warung'){if(b.porsi!=null)b.porsi=Math.max(0,b.porsi-qty)}
 else b.stok=Math.max(0,(+b.stok||0)-qty);
 try{localStorage.setItem(C.sourceKey,JSON.stringify(s))}catch(e){}
}
function tambahStokSumber(sourceId,qty){
 if(!C.sourceKey||sourceId==null)return;
 var s;try{s=JSON.parse(localStorage.getItem(C.sourceKey)||'null')}catch(e){return}
 if(!s)return;var daftar=s.barang||s.produk||s.menu||[];
 var b=daftar.find(function(x){return x.id===sourceId});if(!b)return;
 if(C.sourceType==='warung'){if(b.porsi!=null)b.porsi+=qty}else b.stok=(+b.stok||0)+qty;
 try{localStorage.setItem(C.sourceKey,JSON.stringify(s))}catch(e){}
}

/* ---------- keranjang & transaksi ---------- */
function produkById(id){return db.produk.find(function(p){return p.id===id})}
function subtotal(){return db.keranjang.reduce(function(s,k){var p=produkById(k.id);return s+(p?p.harga*k.qty:0)},0)}
function hitung(){
 var sub=subtotal();
 var diskonRp=Math.min(sub,num('pp-diskon'));
 var diskonPersen=Math.min(100,Math.max(0,num('pp-diskon-persen')));
 var diskon=diskonRp+Math.round((sub-diskonRp)*diskonPersen/100);
 var dasar=Math.max(0,sub-diskon);
 var ppn=db.set.ppnAktif?Math.round(dasar*(+db.set.ppn||0)/100):0;
 return{sub:sub,diskon:diskon,ppn:ppn,total:dasar+ppn};
}
function masukKeranjang(id){
 var p=produkById(id);if(!p)return;
 if(p.jenis!=='Jasa'&&p.stok<=0)return alertKu('Stok '+p.nama+' habis.');
 var k=db.keranjang.find(function(x){return x.id===id});
 if(k){if(p.jenis!=='Jasa'&&k.qty>=p.stok)return alertKu('Stok tidak cukup.');k.qty++}
 else db.keranjang.push({id:id,qty:1});
 simpan();
}
function ubahQty(id,d){
 var k=db.keranjang.find(function(x){return x.id===id});if(!k)return;
 var p=produkById(id);
 if(d>0&&p&&p.jenis!=='Jasa'&&k.qty>=p.stok)return alertKu('Stok tidak cukup.');
 k.qty+=d;if(k.qty<=0)db.keranjang=db.keranjang.filter(function(x){return x.id!==id});
 simpan();
}
function cariBarcode(kode){
 kode=String(kode||'').trim();if(!kode)return alertKu('Ketik atau pindai barcode dulu.');
 var p=db.produk.find(function(x){return x.barcode&&x.barcode===kode});
 if(!p)return alertKu('Barcode '+kode+' belum dikenal. Tambahkan produknya di bagian Produk & varian, isi barcode yang sama.');
 masukKeranjang(p.id);
 alertKu(p.nama+(p.varian?' ('+p.varian+')':'')+' masuk keranjang. Total sekarang '+rp(hitung().total)+'.');
}
function checkout(){
 if(db.set.role==='kasir'&&!db.set.shiftAktif)return alertKu('Mulai shift kasir dulu di bagian Pelanggan, pegawai & shift.');
 if(!db.keranjang.length)return alertKu('Keranjang masih kosong. Ketuk produk atau pindai barcode dulu.');
 var h=hitung(),metode=val('pp-metode')||'Tunai';
 var pelangganNama=val('pp-pelanggan'),wa=val('pp-wa');
 var bayar=num('pp-bayar');
 var tanggal=val('pp-tanggal')||hariIni();
 if(tanggal>hariIni())return alertKu('Tanggal transaksi tidak boleh di masa depan. Backdate boleh, tanggal besok tidak.');
 if(metode==='Tunai'&&bayar<h.total)return alertKu('Uang bayar kurang dari total '+rp(h.total)+'.');
 if(metode==='Utang'&&!pelangganNama)return alertKu('Isi nama pelanggan untuk utang/piutang.');
 var pegawaiId=+val('pp-pegawai')||null;
 var pegawai=db.pegawai.find(function(x){return x.id===pegawaiId});
 var komisi=0;
 if(pegawai)komisi=pegawai.komisiJenis==='persen'?Math.round(h.total*(+pegawai.komisi||0)/100):(+pegawai.komisi||0);
 var items=db.keranjang.map(function(k){var p=produkById(k.id);return{id:k.id,sourceId:p?p.sourceId:null,nama:p?p.nama:'',varian:p?p.varian:'',jenis:p?p.jenis:'Barang',qty:k.qty,harga:p?p.harga:0,modal:p?p.modal:0}});
 items.forEach(function(it){var p=produkById(it.id);if(p&&p.jenis!=='Jasa'){p.stok=Math.max(0,p.stok-it.qty);kurangiStokSumber(it.sourceId,it.qty)}});
 var piutang=metode==='Utang'?h.total:Math.max(0,h.total-bayar);
 if(metode!=='Tunai'&&metode!=='Utang'&&bayar===0){bayar=h.total;piutang=0}
 var poin=0;
 if(pelangganNama){
  var pl=db.pelanggan.find(function(x){return x.nama.toLowerCase()===pelangganNama.toLowerCase()});
  if(!pl){pl={id:uid(),nama:pelangganNama,wa:wa,poin:0};db.pelanggan.push(pl)}
  if(wa)pl.wa=wa;
  poin=db.set.poinPer>0?Math.floor(h.total/db.set.poinPer):0;
  pl.poin=(+pl.poin||0)+poin;
 }
 var trx={id:uid(),nota:'POS-'+tanggal.replace(/-/g,'')+'-'+String(db.transaksi.length+1).padStart(4,'0'),
  tanggal:tanggal,waktu:new Date().toISOString(),items:items,subtotal:h.sub,diskon:h.diskon,ppn:h.ppn,total:h.total,
  metode:metode,bayar:metode==='Utang'?0:bayar,kembalian:metode==='Tunai'?Math.max(0,bayar-h.total):0,
  piutang:piutang,pelanggan:pelangganNama,wa:wa,pegawai:pegawai?pegawai.nama:'',komisi:komisi,poin:poin,
  shiftId:db.set.shiftAktif,role:db.set.role,
  konfirmasi:(metode==='Tunai'||metode==='Utang')?'Selesai':'Menunggu konfirmasi pemilik'};
 db.transaksi.unshift(trx);
 audit('Transaksi '+trx.nota,metode+' '+rp(h.total)+(pelangganNama?' · '+pelangganNama:''));
 db.keranjang=[];
 simpan();
 var pesan='Transaksi '+trx.nota+' selesai. Total '+rp(h.total)+
  (metode==='Tunai'?'. Kembalian '+rp(trx.kembalian):'')+
  (piutang?'. Piutang tercatat '+rp(piutang):'')+
  (poin?'. Poin pelanggan +'+poin:'')+
  (trx.konfirmasi!=='Selesai'?'. Pembayaran '+metode+' dicatat manual — pastikan uang benar-benar masuk, lalu ketuk Konfirmasi di riwayat.':'');
 alertKu(pesan);
}
function konfirmasiBayar(id){
 var t=db.transaksi.find(function(x){return x.id===id});if(!t)return;
 t.konfirmasi='Sudah dikonfirmasi pemilik';audit('Konfirmasi pembayaran',t.nota+' '+t.metode+' '+rp(t.total));simpan();
 alertKu('Pembayaran '+t.nota+' ditandai sudah masuk.');
}
function bayarPiutang(id){
 var t=db.transaksi.find(function(x){return x.id===id});if(!t||!t.piutang)return;
 if(!window.sewanPrompt)return;
 sewanPrompt('Bayar piutang '+t.pelanggan+' (sisa '+rp(t.piutang)+'). Jumlah dibayar (Rp):',function(j){
  j=+j;if(!j||j<=0)return;
  var dibayar=Math.min(j,t.piutang);t.piutang-=dibayar;t.bayar+=dibayar;
  audit('Bayar piutang',t.nota+' '+rp(dibayar));simpan();
  alertKu(t.piutang?'Sisa piutang '+rp(t.piutang):'Piutang '+t.pelanggan+' lunas.');
 },{inputType:'number',placeholder:'Contoh: 20000'});
}
function batalTransaksi(id){
 var t=db.transaksi.find(function(x){return x.id===id});if(!t)return;
 if(db.set.role!=='admin')return alertKu('Hanya admin yang bisa membatalkan transaksi.');
 konfirm('Batalkan transaksi '+t.nota+' '+rp(t.total)+'? Stok dikembalikan.',function(){
  (t.items||[]).forEach(function(it){var p=produkById(it.id);if(p&&p.jenis!=='Jasa'){p.stok+=it.qty;tambahStokSumber(it.sourceId,it.qty)}});
  db.transaksi=db.transaksi.filter(function(x){return x.id!==id});
  audit('Batal transaksi',t.nota);simpan();
 });
}
function strukTeks(t){
 var baris=['*'+(db.set.namaUsaha||C.title)+'*','Nota '+t.nota+' · '+t.tanggal];
 (t.items||[]).forEach(function(it){baris.push('- '+it.nama+(it.varian?' ('+it.varian+')':'')+' x'+it.qty+' = '+rp(it.harga*it.qty))});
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
function tambahProduk(){
 var nama=val('pp-p-nama'),harga=num('pp-p-harga');
 if(!nama||harga<=0)return alertKu('Isi nama produk dan harga dulu.');
 var barcode=val('pp-p-barcode');
 if(barcode&&db.produk.some(function(p){return p.barcode===barcode&&p.varian===val('pp-p-varian')}))
  return alertKu('Barcode itu sudah dipakai produk/varian yang sama.');
 db.produk.push({id:uid(),sourceId:null,nama:nama,jenis:val('pp-p-jenis')||'Barang',varian:val('pp-p-varian'),
  barcode:barcode,harga:harga,modal:num('pp-p-modal'),stok:num('pp-p-stok'),stokMin:num('pp-p-stokmin')||5});
 audit('Tambah produk',nama);simpan();alertKu(nama+' tersimpan.');
}
function hapusProduk(id){
 if(db.set.role!=='admin')return alertKu('Hanya admin yang bisa menghapus produk.');
 var p=produkById(id);if(!p)return;
 konfirm('Hapus produk '+p.nama+(p.varian?' ('+p.varian+')':'')+'?',function(){
  db.produk=db.produk.filter(function(x){return x.id!==id});
  db.keranjang=db.keranjang.filter(function(k){return k.id!==id});
  audit('Hapus produk',p.nama);simpan();});
}
function imporDariAplikasi(){
 var sumber=produkSumber();
 if(!sumber.length)return alertKu('Belum ada produk di data utama aplikasi ini. Tambahkan dulu di formulir utama, atau tambah produk POS Plus di bawah.');
 var baru=0,diperbarui=0;
 sumber.forEach(function(s){
  var ada=db.produk.find(function(p){return p.sourceId!=null&&p.sourceId===s.sourceId&&!p.varian});
  if(ada){ada.nama=s.nama;ada.harga=s.harga;ada.modal=s.modal;ada.stok=s.stok;ada.barcode=s.barcode||ada.barcode;diperbarui++}
  else{db.produk.push(Object.assign({id:uid()},s));baru++}
 });
 audit('Impor produk aplikasi',baru+' baru, '+diperbarui+' diperbarui');simpan();
 alertKu('Produk dari aplikasi utama: '+baru+' baru, '+diperbarui+' diperbarui harga/stoknya.');
}
function eksporProduk(){
 if(!db.produk.length)return alertKu('Belum ada produk untuk diekspor.');
 csvUnduh([['nama','jenis','varian','barcode','harga','modal','stok','stok_min']].concat(
  db.produk.map(function(p){return[p.nama,p.jenis,p.varian,p.barcode,p.harga,p.modal,p.stok,p.stokMin]})),
  'produk-posplus-'+C.slug+'.csv');
}
function imporCsv(input){
 var f=input.files&&input.files[0];if(!f)return;
 var r=new FileReader();
 r.onload=function(){
  var teks=String(r.result||'').replace(/^\ufeff/,'');
  var baris=teks.split(/\r?\n/).filter(function(x){return x.trim()});
  if(baris.length<2)return alertKu('CSV kosong. Baris pertama harus judul kolom: nama;jenis;varian;barcode;harga;modal;stok;stok_min');
  var pemisah=baris[0].indexOf(';')>=0?';':',';
  function pecah(s){return s.split(pemisah).map(function(x){return x.trim().replace(/^"|"$/g,'').replace(/""/g,'"')})}
  var judul=pecah(baris[0]).map(function(x){return x.toLowerCase()});
  function idx(nama){return judul.indexOf(nama)}
  if(idx('nama')<0||idx('harga')<0)return alertKu('CSV harus punya kolom nama dan harga.');
  var masuk=0;
  for(var i=1;i<baris.length;i++){
   var k=pecah(baris[i]);var nama=k[idx('nama')];var harga=+String(k[idx('harga')]||'').replace(/[^\d.-]/g,'');
   if(!nama||!harga)continue;
   db.produk.push({id:uid(),sourceId:null,nama:nama,
    jenis:idx('jenis')>=0&&k[idx('jenis')]?'Jasa'==='Jasa'&&k[idx('jenis')]==='Jasa'?'Jasa':'Barang':'Barang',
    varian:idx('varian')>=0?k[idx('varian')]:'',barcode:idx('barcode')>=0?k[idx('barcode')]:'',
    harga:harga,modal:idx('modal')>=0?+k[idx('modal')]||0:0,
    stok:idx('stok')>=0?+k[idx('stok')]||0:0,stokMin:idx('stok_min')>=0?+k[idx('stok_min')]||5:5});
   masuk++;
  }
  audit('Import CSV produk',masuk+' produk');simpan();
  alertKu(masuk+' produk masuk dari CSV. Periksa harga dan stoknya.');
 };
 r.readAsText(f);input.value='';
}
function labelBarcode(id){
 var p=produkById(id);if(!p)return;
 if(!p.barcode)return alertKu('Produk ini belum punya barcode. Edit lewat tambah produk baru dengan barcode, atau isi barcode dari kemasan.');
 var wadah=el('pp-label');if(!wadah)return;
 wadah.innerHTML='<div class="pp-label-kotak"><b>'+esc(p.nama)+(p.varian?' — '+esc(p.varian):'')+'</b>'+
  '<div id="pp-label-barcode"></div><div>'+esc(p.barcode)+'</div><b>'+rp(p.harga)+'</b></div>'+
  '<div class="row"><button class="alt" onclick="PP.cetakLabel()">Cetak label ini</button></div>';
 function gambar(){
  var target=el('pp-label-barcode');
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
 var id=+val('pp-beli-produk'),qty=num('pp-beli-qty'),harga=num('pp-beli-harga'),supplier=val('pp-beli-supplier');
 var p=produkById(id);
 if(!p)return alertKu('Pilih produk dulu. Bila kosong, impor/tambah produk dulu.');
 if(qty<=0||harga<0)return alertKu('Isi jumlah pembelian lebih dari 0.');
 p.stok+=qty;if(harga>0)p.modal=harga;tambahStokSumber(p.sourceId,qty);
 db.pembelian.unshift({id:uid(),tanggal:val('pp-beli-tanggal')||hariIni(),produk:p.nama,qty:qty,harga:harga,total:qty*harga,supplier:supplier});
 audit('Pembelian supplier',p.nama+' x'+qty+' '+rp(qty*harga));simpan();
 alertKu('Stok '+p.nama+' bertambah '+qty+', sekarang '+p.stok+'.');
}
function tambahPengeluaran(){
 var nama=val('pp-keluar-nama'),jumlah=num('pp-keluar-jumlah');
 if(!nama||jumlah<=0)return alertKu('Isi keperluan dan jumlah pengeluaran.');
 db.pengeluaran.unshift({id:uid(),tanggal:val('pp-keluar-tanggal')||hariIni(),nama:nama,jumlah:jumlah,kategori:val('pp-keluar-kat')||'Operasional'});
 audit('Pengeluaran',nama+' '+rp(jumlah));simpan();alertKu('Pengeluaran tercatat.');
}

/* ---------- pelanggan, pegawai, role, shift ---------- */
function tambahPelanggan(){
 var nama=val('pp-pl-nama');if(!nama)return alertKu('Isi nama pelanggan.');
 if(db.pelanggan.some(function(x){return x.nama.toLowerCase()===nama.toLowerCase()}))return alertKu('Pelanggan itu sudah ada.');
 db.pelanggan.push({id:uid(),nama:nama,wa:val('pp-pl-wa'),poin:0});
 audit('Tambah pelanggan',nama);simpan();
}
function tukarPoin(id){
 var pl=db.pelanggan.find(function(x){return x.id===id});if(!pl)return;
 var nilai=(+pl.poin||0)*(+db.set.poinNilai||0);
 if(!pl.poin)return alertKu(pl.nama+' belum punya poin.');
 konfirm('Tukar '+pl.poin+' poin '+pl.nama+' senilai '+rp(nilai)+' sebagai diskon/bonus? Poin menjadi 0.',function(){
  audit('Tukar poin',pl.nama+' '+pl.poin+' poin = '+rp(nilai));pl.poin=0;simpan();
  alertKu('Poin ditukar. Beri diskon/bonus '+rp(nilai)+' ke '+pl.nama+'.');});
}
function tambahPegawai(){
 var nama=val('pp-pg-nama');if(!nama)return alertKu('Isi nama pegawai/kasir.');
 db.pegawai.push({id:uid(),nama:nama,komisiJenis:val('pp-pg-jenis')||'tetap',komisi:num('pp-pg-komisi')});
 audit('Tambah pegawai',nama);simpan();
}
function simpanPengaturan(){
 db.set.namaUsaha=val('pp-set-usaha');db.set.waOwner=val('pp-set-wa');
 db.set.linkBayar=val('pp-set-link');db.set.ppn=num('pp-set-ppn');
 db.set.ppnAktif=el('pp-set-ppn-aktif')?el('pp-set-ppn-aktif').checked:false;
 db.set.poinPer=num('pp-set-poinper')||10000;db.set.poinNilai=num('pp-set-poinnilai')||100;
 var pa=val('pp-set-pinadmin'),pk=val('pp-set-pinkasir');
 if(pa){if(pa.length<4)return alertKu('PIN admin minimal 4 angka.');db.set.pinAdmin=pa}
 if(pk){if(pk.length<4)return alertKu('PIN kasir minimal 4 angka.');db.set.pinKasir=pk}
 audit('Pengaturan POS','PPN '+(db.set.ppnAktif?db.set.ppn+'%':'mati'));simpan();
 alertKu('Pengaturan POS Plus tersimpan.');
}
function gantiRole(role){
 if(role==='admin'&&db.set.pinAdmin){
  if(!window.sewanPrompt)return;
  return sewanPrompt('Masukkan PIN admin:',function(pin){
   if(pin!==db.set.pinAdmin)return alertKu('PIN admin salah.');
   db.set.role='admin';audit('Masuk role admin','');simpan();alertKu('Mode admin aktif. Semua laporan tampil.');
  },{inputType:'number',placeholder:'PIN admin'});
 }
 if(role==='kasir'&&db.set.pinKasir){
  if(!window.sewanPrompt)return;
  return sewanPrompt('Masukkan PIN kasir:',function(pin){
   if(pin!==db.set.pinKasir)return alertKu('PIN kasir salah.');
   db.set.role='kasir';audit('Masuk role kasir','');simpan();alertKu('Mode kasir aktif. Laporan dan akuntansi disembunyikan.');
  },{inputType:'number',placeholder:'PIN kasir'});
 }
 db.set.role=role;audit('Ganti role',role);simpan();
 alertKu(role==='kasir'?'Mode kasir aktif. Laporan dan akuntansi disembunyikan.':'Mode admin aktif.');
}
function mulaiShift(){
 if(db.set.shiftAktif)return alertKu('Shift masih berjalan. Selesaikan shift dulu.');
 var nama=val('pp-shift-nama');if(!nama)return alertKu('Isi nama kasir yang bertugas.');
 var sh={id:uid(),kasir:nama,mulai:new Date().toISOString(),selesai:null,kasAwal:num('pp-shift-kas'),kasAkhir:null};
 db.shift.unshift(sh);db.set.shiftAktif=sh.id;
 audit('Mulai shift',nama);simpan();alertKu('Shift '+nama+' dimulai.');
}
function selesaiShift(){
 var sh=db.shift.find(function(x){return x.id===db.set.shiftAktif});
 if(!sh)return alertKu('Tidak ada shift berjalan.');
 var kasAkhir=num('pp-shift-kasakhir');
 var trx=db.transaksi.filter(function(t){return t.shiftId===sh.id});
 var tunai=trx.filter(function(t){return t.metode==='Tunai'}).reduce(function(s,t){return s+t.bayar-t.kembalian},0);
 sh.selesai=new Date().toISOString();sh.kasAkhir=kasAkhir;
 sh.totalJual=trx.reduce(function(s,t){return s+t.total},0);sh.tunai=tunai;
 sh.selisih=kasAkhir-(sh.kasAwal+tunai);
 db.set.shiftAktif=null;
 audit('Selesai shift',sh.kasir+' jual '+rp(sh.totalJual)+' selisih '+rp(sh.selisih));simpan();
 alertKu('Shift '+sh.kasir+' selesai. Penjualan '+rp(sh.totalJual)+', tunai seharusnya '+rp(sh.kasAwal+tunai)+', selisih kas '+rp(sh.selisih)+'.');
}

/* ---------- laporan & akuntansi ---------- */
function trxBulanIni(){var aw=hariIni().slice(0,7);return db.transaksi.filter(function(t){return t.tanggal&&t.tanggal.slice(0,7)===aw})}
function laporanTeks(){
 var bl=trxBulanIni();
 var jual=bl.reduce(function(s,t){return s+t.total},0);
 var piutang=db.transaksi.reduce(function(s,t){return s+(t.piutang||0)},0);
 var komisi=bl.reduce(function(s,t){return s+(t.komisi||0)},0);
 var keluar=db.pengeluaran.filter(function(x){return x.tanggal&&x.tanggal.slice(0,7)===hariIni().slice(0,7)}).reduce(function(s,x){return s+x.jumlah},0);
 var menipis=db.produk.filter(function(p){return p.jenis!=='Jasa'&&p.stok<=p.stokMin});
 return '*Laporan POS Plus '+C.title+' — bulan ini*\nTransaksi: '+bl.length+'\nPenjualan: '+rp(jual)+
  '\nPiutang belum lunas: '+rp(piutang)+'\nKomisi pegawai: '+rp(komisi)+'\nPengeluaran: '+rp(keluar)+
  '\nStok menipis/habis: '+(menipis.length?menipis.map(function(p){return p.nama+' ('+p.stok+')'}).join(', '):'tidak ada');
}
function eksporLaporan(jenis){
 if(db.set.role!=='admin')return alertKu('Hanya admin yang bisa mengekspor laporan.');
 if(jenis==='penjualan'){
  if(!db.transaksi.length)return alertKu('Belum ada transaksi.');
  return csvUnduh([['nota','tanggal','pelanggan','metode','subtotal','diskon','ppn','total','bayar','piutang','pegawai','komisi','konfirmasi']]
   .concat(db.transaksi.map(function(t){return[t.nota,t.tanggal,t.pelanggan,t.metode,t.subtotal,t.diskon,t.ppn,t.total,t.bayar,t.piutang,t.pegawai,t.komisi,t.konfirmasi]})),
   'laporan-penjualan-'+C.slug+'.csv');
 }
 if(jenis==='stok')return eksporProduk();
 if(jenis==='piutang'){
  var p=db.transaksi.filter(function(t){return t.piutang>0});
  if(!p.length)return alertKu('Tidak ada piutang.');
  return csvUnduh([['nota','tanggal','pelanggan','wa','sisa_piutang']].concat(p.map(function(t){return[t.nota,t.tanggal,t.pelanggan,t.wa,t.piutang]})),
   'laporan-piutang-'+C.slug+'.csv');
 }
 if(jenis==='komisi'){
  var k={};db.transaksi.forEach(function(t){if(t.pegawai)k[t.pegawai]=(k[t.pegawai]||0)+(t.komisi||0)});
  if(!Object.keys(k).length)return alertKu('Belum ada komisi pegawai.');
  return csvUnduh([['pegawai','total_komisi']].concat(Object.keys(k).map(function(n){return[n,k[n]]})),'laporan-komisi-'+C.slug+'.csv');
 }
 if(jenis==='shift'){
  if(!db.shift.length)return alertKu('Belum ada shift.');
  return csvUnduh([['kasir','mulai','selesai','kas_awal','penjualan','tunai','kas_akhir','selisih']]
   .concat(db.shift.map(function(s){return[s.kasir,s.mulai,s.selesai||'',s.kasAwal,s.totalJual||0,s.tunai||0,s.kasAkhir==null?'':s.kasAkhir,s.selisih==null?'':s.selisih]})),
   'laporan-shift-'+C.slug+'.csv');
 }
 if(jenis==='audit'){
  if(!db.audit.length)return alertKu('Audit log masih kosong.');
  return csvUnduh([['waktu','role','aktivitas','detail']].concat(db.audit.map(function(a){return[a.waktu,a.role,a.aksi,a.detail]})),
   'audit-log-'+C.slug+'.csv');
 }
}
function bukuBesar(){
 var baris=[];
 db.transaksi.forEach(function(t){
  baris.push({tanggal:t.tanggal,akun:t.metode==='Utang'?'Piutang usaha':'Kas/Bank',keterangan:'Penjualan '+t.nota,debit:t.bayar+(t.piutang||0),kredit:0});
  baris.push({tanggal:t.tanggal,akun:'Pendapatan penjualan',keterangan:'Penjualan '+t.nota,debit:0,kredit:t.total-(t.ppn||0)});
  if(t.ppn)baris.push({tanggal:t.tanggal,akun:'Utang PPN',keterangan:'PPN '+t.nota,debit:0,kredit:t.ppn});
  var hpp=(t.items||[]).reduce(function(s,it){return s+(it.modal||0)*it.qty},0);
  if(hpp){baris.push({tanggal:t.tanggal,akun:'Harga pokok penjualan',keterangan:'HPP '+t.nota,debit:hpp,kredit:0});
   baris.push({tanggal:t.tanggal,akun:'Persediaan',keterangan:'HPP '+t.nota,debit:0,kredit:hpp});}
  if(t.komisi){baris.push({tanggal:t.tanggal,akun:'Beban komisi',keterangan:'Komisi '+t.pegawai,debit:t.komisi,kredit:0});
   baris.push({tanggal:t.tanggal,akun:'Kas/Bank',keterangan:'Komisi '+t.pegawai,debit:0,kredit:t.komisi});}
 });
 db.pembelian.forEach(function(b){
  baris.push({tanggal:b.tanggal,akun:'Persediaan',keterangan:'Beli '+b.produk+' dari '+(b.supplier||'supplier'),debit:b.total,kredit:0});
  baris.push({tanggal:b.tanggal,akun:'Kas/Bank',keterangan:'Beli '+b.produk,debit:0,kredit:b.total});
 });
 db.pengeluaran.forEach(function(x){
  baris.push({tanggal:x.tanggal,akun:'Beban '+(x.kategori||'operasional'),keterangan:x.nama,debit:x.jumlah,kredit:0});
  baris.push({tanggal:x.tanggal,akun:'Kas/Bank',keterangan:x.nama,debit:0,kredit:x.jumlah});
 });
 return baris.sort(function(a,b){return String(b.tanggal).localeCompare(String(a.tanggal))});
}
function labaRugi(){
 var bl=trxBulanIni(),aw=hariIni().slice(0,7);
 var pendapatan=bl.reduce(function(s,t){return s+t.total-(t.ppn||0)},0);
 var hpp=bl.reduce(function(s,t){return s+(t.items||[]).reduce(function(x,it){return x+(it.modal||0)*it.qty},0)},0);
 var komisi=bl.reduce(function(s,t){return s+(t.komisi||0)},0);
 var keluar=db.pengeluaran.filter(function(x){return x.tanggal&&x.tanggal.slice(0,7)===aw}).reduce(function(s,x){return s+x.jumlah},0);
 return{pendapatan:pendapatan,hpp:hpp,kotor:pendapatan-hpp,komisi:komisi,keluar:keluar,bersih:pendapatan-hpp-komisi-keluar};
}

/* ---------- mode resto: meja, QR menu, layar dapur ---------- */
function tambahMeja(){
 var nama=val('pp-meja-nama');if(!nama)return alertKu('Isi nama/nomor meja, contoh Meja 1.');
 if(db.meja.some(function(m){return m.nama.toLowerCase()===nama.toLowerCase()}))return alertKu('Meja itu sudah ada.');
 db.meja.push({id:uid(),nama:nama});audit('Tambah meja',nama);simpan();
}
function hapusMeja(id){
 db.meja=db.meja.filter(function(m){return m.id!==id});simpan();
}
function menuUntukQr(){
 var menu=db.produk.filter(function(p){return p.stok>0}).map(function(p){return{nama:p.nama+(p.varian?' ('+p.varian+')':''),harga:p.harga}});
 if(!menu.length)menu=produkSumber().map(function(p){return{nama:p.nama,harga:p.harga}});
 return menu;
}
function qrMeja(id){
 var m=db.meja.find(function(x){return x.id===id});if(!m)return;
 var menu=menuUntukQr();
 if(!menu.length)return alertKu('Belum ada menu. Tambahkan menu dulu di aplikasi ini.');
 var data={warung:db.set.namaUsaha||C.title,meja:m.nama,wa:db.set.waOwner||'',menu:menu};
 var kode=btoa(unescape(encodeURIComponent(JSON.stringify(data))));
 var tautan=location.origin+location.pathname.replace(/[^/]+$/,'')+'pesan-menu.html#'+kode;
 var wadah=el('pp-qr');if(!wadah)return;
 wadah.innerHTML='<div class="pp-label-kotak"><b>QR Menu — '+esc(m.nama)+'</b><div id="pp-qr-gambar" style="display:flex;justify-content:center;margin:10px 0"></div>'+
  '<p class="muted">Pelanggan memindai QR ini, memilih menu, lalu pesanan terkirim ke WhatsApp warung. Tanpa aplikasi, tanpa biaya. Cetak dan tempel di meja.</p>'+
  '<p style="word-break:break-all" class="muted">'+esc(tautan)+'</p></div>'+
  '<div class="row"><button class="alt" onclick="PP.cetakQr()">Cetak QR meja ini</button>'+
  '<button class="alt" onclick="PP.salinTautanQr()">Salin tautan menu</button></div>';
 wadah.dataset.tautan=tautan;
 function gambar(){
  var target=el('pp-qr-gambar');
  if(window.QRCode){try{new window.QRCode(target,{text:tautan,width:220,height:220});return}catch(e){}}
  target.innerHTML='<p class="muted">Gambar QR tidak termuat (perlu internet sekali). Tautan menu di bawah tetap bisa dibagikan.</p>';
 }
 if(window.QRCode)gambar();
 else{var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js';
  s.onload=gambar;s.onerror=gambar;document.head.appendChild(s);}
 audit('Buat QR meja',m.nama);simpanTanpaRender();wadah.scrollIntoView({behavior:'smooth'});
}
function simpanTanpaRender(){try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){}}
function pesananDapur(){
 var s;try{s=JSON.parse(localStorage.getItem(C.sourceKey)||'null')}catch(e){s=null}
 if(!s||!Array.isArray(s.pesanan))return[];
 return s.pesanan.filter(function(p){return p.status<3});
}
function majukanDapur(id){
 var s;try{s=JSON.parse(localStorage.getItem(C.sourceKey)||'null')}catch(e){s=null}
 if(!s)return alertKu('Data pesanan tidak ditemukan.');
 var p=(s.pesanan||[]).find(function(x){return x.id===id});if(!p)return;
 p.status=Math.min(3,(+p.status||0)+1);delete p.contoh;
 try{localStorage.setItem(C.sourceKey,JSON.stringify(s))}catch(e){}
 audit('Layar dapur','Pesanan '+(p.antrean||p.id)+' status '+p.status);simpan();
 alertKu('Status pesanan dimajukan. Daftar utama warung ikut berubah saat halaman dibuka ulang.');
}

/* ---------- render ---------- */
function grafik7Hari(){
 var hari=[],maks=1;
 for(var i=6;i>=0;i--){var d=new Date();d.setDate(d.getDate()-i);
  var t=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  var total=db.transaksi.filter(function(x){return x.tanggal===t}).reduce(function(s,x){return s+x.total},0);
  hari.push({t:t,total:total});if(total>maks)maks=total;}
 return '<div class="pp-grafik">'+hari.map(function(h){
  return '<div class="pp-batang"><div class="pp-batang-isi" style="height:'+Math.max(4,Math.round(h.total/maks*90))+'px" title="'+esc(h.t)+' '+rp(h.total)+'"></div>'+
   '<small>'+esc(h.t.slice(8))+'/'+esc(h.t.slice(5,7))+'</small><small>'+(h.total?rp(h.total):'0')+'</small></div>'}).join('')+'</div>';
}
function render(){
 var wadah=el('pos-plus');if(!wadah)return;
 var admin=db.set.role==='admin';
 var h=hitung();
 var menipis=db.produk.filter(function(p){return p.jenis!=='Jasa'&&p.stok<=p.stokMin});
 var piutang=db.transaksi.filter(function(t){return t.piutang>0});
 var menunggu=db.transaksi.filter(function(t){return t.konfirmasi!=='Selesai'&&t.konfirmasi!=='Sudah dikonfirmasi pemilik'});
 var dapur=C.mode==='resto'?pesananDapur():[];
 var notif=[];
 if(menipis.length)notif.push('⚠ Stok menipis/habis: '+menipis.map(function(p){return esc(p.nama)+' ('+p.stok+')'}).join(', '));
 if(piutang.length)notif.push('💳 Piutang belum lunas: '+piutang.length+' transaksi, total '+rp(piutang.reduce(function(s,t){return s+t.piutang},0)));
 if(menunggu.length)notif.push('⏳ Pembayaran menunggu konfirmasi pemilik: '+menunggu.length+' transaksi');
 if(dapur.length)notif.push('🍳 Pesanan dapur berjalan: '+dapur.length);
 var lr=labaRugi();
 var produkPilihan=db.produk.map(function(p){return '<option value="'+p.id+'">'+esc(p.nama)+(p.varian?' ('+esc(p.varian)+')':'')+' — stok '+p.stok+'</option>'}).join('');
 wadah.innerHTML=
 '<style>.pp-grafik{display:flex;gap:6px;align-items:flex-end;margin:10px 0}.pp-batang{flex:1;text-align:center;min-width:0}.pp-batang-isi{background:var(--mint,#20BD91);border-radius:6px 6px 0 0;margin:0 auto;width:70%}.pp-batang small{display:block;font-size:11px;overflow-wrap:anywhere}.pp-label-kotak{border:1px dashed var(--line,#ccc);border-radius:12px;padding:14px;text-align:center;margin:10px 0;background:#fff;color:#172A35}.pp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}.pp-grid button{min-height:64px}</style>'+
 '<h2>⚡ POS Plus — kasir, stok & laporan</h2>'+
 '<p class="muted">Mode <b>'+esc(db.set.role)+'</b>'+(db.set.shiftAktif?' · shift berjalan':'')+
 ' · Pembayaran QRIS/e-wallet/transfer/VA/kartu dicatat manual dan dikonfirmasi pemilik (belum terhubung payment gateway berbayar).</p>'+
 (notif.length?'<div class="item">'+notif.join('<br>')+'</div>':'<p class="muted">Tidak ada pemberitahuan. Stok aman, tidak ada piutang/menunggu konfirmasi.</p>')+

 '<details open><summary><b>Kasir cepat — scan barcode, jualan barang & jasa</b></summary>'+
 '<div class="row"><button onclick="PP.pindai()">📷 Pindai barcode</button></div>'+
 '<label>Barcode manual</label><div class="row"><input id="pp-barcode" placeholder="Ketik barcode lalu Cari" style="flex:1;min-width:0">'+
 '<button class="alt" onclick="PP.cariBarcode(document.getElementById(\'pp-barcode\').value)">Cari</button></div>'+
 '<label>Cari produk</label><input id="pp-cari" placeholder="Nama produk / varian" oninput="PP.saringProduk(this.value)">'+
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
 '<label>Uang dibayar (tunai: kembalian otomatis)</label><input id="pp-bayar" type="number" min="0" inputmode="numeric" oninput="PP.segarkanTotal()">'+
 '<p>Kembalian: <b id="pp-kembalian">Rp0</b></p>'+
 '<div class="row"><button onclick="PP.checkout()">Selesaikan transaksi</button></div>'+
 '<p class="muted">QRIS/e-wallet/transfer/VA/kartu: terima pembayaran seperti biasa, transaksi tercatat “menunggu konfirmasi pemilik” sampai kamu memastikan uang masuk. Belum ada potongan/biaya gateway.</p>'+
 '<h3>Riwayat transaksi POS</h3>'+riwayatHtml()+
 '</details>'+

 '<details><summary><b>Produk, varian, barcode, pembelian & pengeluaran</b></summary>'+
 '<div class="row"><button class="alt" onclick="PP.imporDariAplikasi()">Impor produk dari data aplikasi ini</button>'+
 '<button class="alt" onclick="PP.eksporProduk()">Export produk CSV (Excel)</button></div>'+
 '<label>Import produk CSV (Excel: simpan sebagai CSV, kolom nama;jenis;varian;barcode;harga;modal;stok;stok_min)</label>'+
 '<input type="file" accept=".csv,text/csv" aria-label="Import produk CSV" onchange="PP.imporCsv(this)">'+
 '<label>Nama produk/jasa</label><input id="pp-p-nama" placeholder="Contoh: Hijab pashmina / Jasa potong rambut">'+
 '<label>Jenis</label><select id="pp-p-jenis"><option>Barang</option><option>Jasa</option></select>'+
 '<label>Varian ukuran/warna</label><input id="pp-p-varian" placeholder="Contoh: L / Hitam">'+
 '<label>Barcode</label><input id="pp-p-barcode" placeholder="Barcode kemasan">'+
 '<label>Harga jual (Rp)</label><input id="pp-p-harga" type="number" min="0" inputmode="numeric">'+
 '<label>Harga modal (Rp)</label><input id="pp-p-modal" type="number" min="0" inputmode="numeric">'+
 '<label>Stok</label><input id="pp-p-stok" type="number" min="0" inputmode="numeric">'+
 '<label>Peringatan stok menipis di bawah</label><input id="pp-p-stokmin" type="number" min="0" value="5" inputmode="numeric">'+
 '<div class="row"><button onclick="PP.tambahProduk()">Tambah produk/varian</button></div>'+
 '<div id="pp-label"></div>'+
 produkHtml()+
 '<h3>Pembelian dari supplier (stok nambah otomatis)</h3>'+
 '<label>Produk</label><select id="pp-beli-produk">'+produkPilihan+'</select>'+
 '<label>Jumlah beli</label><input id="pp-beli-qty" type="number" min="0" inputmode="numeric">'+
 '<label>Harga beli per pcs (Rp)</label><input id="pp-beli-harga" type="number" min="0" inputmode="numeric">'+
 '<label>Supplier</label><input id="pp-beli-supplier" placeholder="Nama agen/supplier">'+
 '<label>Tanggal pembelian</label><input id="pp-beli-tanggal" type="date" value="'+hariIni()+'">'+
 '<div class="row"><button onclick="PP.pembelianSupplier()">Catat pembelian</button></div>'+
 '<h3>Pengeluaran operasional</h3>'+
 '<label>Keperluan</label><input id="pp-keluar-nama" placeholder="Contoh: Plastik, bensin, listrik">'+
 '<label>Kategori</label><select id="pp-keluar-kat"><option>Operasional</option><option>Transport</option><option>Listrik & air</option><option>Sewa</option><option>Gaji</option><option>Lainnya</option></select>'+
 '<label>Jumlah (Rp)</label><input id="pp-keluar-jumlah" type="number" min="0" inputmode="numeric">'+
 '<label>Tanggal</label><input id="pp-keluar-tanggal" type="date" value="'+hariIni()+'">'+
 '<div class="row"><button onclick="PP.tambahPengeluaran()">Catat pengeluaran</button></div>'+
 '</details>'+

 '<details><summary><b>Pelanggan, pegawai, role & shift kasir</b></summary>'+
 '<label>Nama pelanggan baru</label><input id="pp-pl-nama"><label>WhatsApp</label><input id="pp-pl-wa" inputmode="tel">'+
 '<div class="row"><button onclick="PP.tambahPelanggan()">Tambah pelanggan</button></div>'+
 (db.pelanggan.length?db.pelanggan.map(function(p){return '<div class="item"><b>'+esc(p.nama)+'</b> · poin '+ (+p.poin||0) +
   ' ('+rp((+p.poin||0)*db.set.poinNilai)+')'+(p.wa?' · '+esc(p.wa):'')+
   '<div class="row"><button class="alt" onclick="PP.tukarPoin('+p.id+')">Tukar poin</button></div></div>'}).join('')
  :'<p class="muted">Belum ada pelanggan. Pelanggan juga tercatat otomatis saat transaksi diisi namanya.</p>')+
 '<label>Nama pegawai/kasir</label><input id="pp-pg-nama">'+
 '<label>Komisi jasa</label><select id="pp-pg-jenis"><option value="tetap">Tetap per transaksi (Rp)</option><option value="persen">Persentase dari total (%)</option></select>'+
 '<label>Besar komisi</label><input id="pp-pg-komisi" type="number" min="0" inputmode="numeric">'+
 '<div class="row"><button onclick="PP.tambahPegawai()">Tambah pegawai</button></div>'+
 (db.pegawai.length?db.pegawai.map(function(p){var k=db.transaksi.filter(function(t){return t.pegawai===p.nama}).reduce(function(s,t){return s+(t.komisi||0)},0);
   return '<div class="item"><b>'+esc(p.nama)+'</b> · komisi '+(p.komisiJenis==='persen'?p.komisi+'%':rp(p.komisi)+'/transaksi')+' · terkumpul '+rp(k)+'</div>'}).join('')
  :'<p class="muted">Belum ada pegawai.</p>')+
 '<h3>Role kasir & admin</h3><p class="muted">Kasir hanya bisa jualan dan shift. Laporan, akuntansi, hapus produk/transaksi hanya admin.</p>'+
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

 (C.mode==='resto'?restoHtml(dapur):'')+

 (admin?
 '<details><summary><b>Dashboard, laporan & akuntansi</b></summary>'+
 '<h3>Grafik penjualan 7 hari</h3>'+grafik7Hari()+
 '<p>Penjualan bulan ini <b>'+rp(trxBulanIni().reduce(function(s,t){return s+t.total},0))+'</b> · '+
 'Piutang <b>'+rp(piutang.reduce(function(s,t){return s+t.piutang},0))+'</b> · '+
 'Nilai stok <b>'+rp(db.produk.reduce(function(s,p){return s+p.stok*p.modal},0))+'</b></p>'+
 '<div class="row"><button class="alt" onclick="PP.laporanWa()">Kirim laporan WA</button>'+
 '<button class="alt" onclick="PP.eksporLaporan(\'penjualan\')">Export penjualan CSV/Excel</button>'+
 '<button class="alt" onclick="PP.eksporLaporan(\'stok\')">Export stok CSV/Excel</button></div>'+
 '<div class="row"><button class="alt" onclick="PP.eksporLaporan(\'piutang\')">Laporan piutang</button>'+
 '<button class="alt" onclick="PP.eksporLaporan(\'komisi\')">Laporan komisi</button>'+
 '<button class="alt" onclick="PP.eksporLaporan(\'shift\')">Laporan shift kasir</button></div>'+
 '<div class="row"><button class="alt" onclick="PP.cetakLaporan()">Cetak / simpan PDF laporan</button>'+
 '<button class="alt" onclick="PP.eksporLaporan(\'audit\')">Export audit log</button></div>'+
 '<h3>Laba rugi bulan ini (otomatis dari data)</h3>'+
 '<div class="item">Pendapatan: <b>'+rp(lr.pendapatan)+'</b><br>Harga pokok: '+rp(lr.hpp)+
 '<br>Laba kotor: <b>'+rp(lr.kotor)+'</b><br>Komisi: '+rp(lr.komisi)+'<br>Pengeluaran: '+rp(lr.keluar)+
 '<br><b>Laba bersih: '+rp(lr.bersih)+'</b></div>'+
 '<h3>Akun (chart of account sederhana)</h3><p class="muted">Kas/Bank · Piutang usaha · Persediaan · Utang PPN · Pendapatan penjualan · Harga pokok penjualan · Beban komisi · Beban operasional/transport/listrik/sewa/gaji.</p>'+
 '<h3>Buku besar terakhir</h3>'+bukuBesarHtml()+
 '<h3>Audit log aktivitas</h3>'+(db.audit.length?db.audit.slice(0,20).map(function(a){
   return '<div class="item"><small>'+esc(new Date(a.waktu).toLocaleString('id-ID'))+' · '+esc(a.role)+'</small><br><b>'+esc(a.aksi)+'</b> '+esc(a.detail)+'</div>'}).join('')
  :'<p class="muted">Belum ada aktivitas tercatat.</p>')+
 '</details>'+

 '<details><summary><b>Pengaturan POS Plus</b></summary>'+
 '<label>Nama usaha (di struk & QR menu)</label><input id="pp-set-usaha" value="'+esc(db.set.namaUsaha)+'">'+
 '<label>WhatsApp pemilik (order QR menu & laporan)</label><input id="pp-set-wa" inputmode="tel" value="'+esc(db.set.waOwner)+'">'+
 '<label>Link bayar manual (bila punya, tampil di struk piutang)</label><input id="pp-set-link" value="'+esc(db.set.linkBayar)+'" placeholder="https://...">'+
 '<label><input type="checkbox" id="pp-set-ppn-aktif" '+(db.set.ppnAktif?'checked':'')+'> Kenakan PPN</label>'+
 '<label>PPN (%)</label><input id="pp-set-ppn" type="number" min="0" value="'+esc(db.set.ppn)+'">'+
 '<label>Poin: 1 poin tiap belanja (Rp)</label><input id="pp-set-poinper" type="number" min="0" value="'+esc(db.set.poinPer)+'">'+
 '<label>Nilai 1 poin saat ditukar (Rp)</label><input id="pp-set-poinnilai" type="number" min="0" value="'+esc(db.set.poinNilai)+'">'+
 '<label>PIN admin baru (kosongkan bila tidak ganti)</label><input id="pp-set-pinadmin" type="number" inputmode="numeric">'+
 '<label>PIN kasir baru (kosongkan bila tidak ganti)</label><input id="pp-set-pinkasir" type="number" inputmode="numeric">'+
 '<div class="row"><button onclick="PP.simpanPengaturan()">Simpan pengaturan</button></div>'+
 '</details>'
 :'<p class="muted">Mode kasir: dashboard, laporan, akuntansi, dan pengaturan hanya tampil di mode admin.</p>')+

 '<details><summary><b>Tutorial POS Plus</b></summary><ol>'+
 '<li>Ketuk <b>Impor produk dari data aplikasi ini</b> supaya produk/menu yang sudah ada masuk kasir, atau tambah produk/varian manual.</li>'+
 '<li>Jualan: pindai barcode atau ketuk produk, isi pelanggan/pegawai bila perlu, atur diskon, pilih metode bayar, isi uang dibayar, ketuk Selesaikan transaksi.</li>'+
 '<li>Tunai kembalian terhitung otomatis. QRIS/e-wallet/transfer/kartu dicatat manual: pastikan uang masuk lalu ketuk Konfirmasi di riwayat.</li>'+
 '<li>Utang: pilih metode Utang dan isi nama pelanggan; piutang tercatat dan bisa dibayar sebagian.</li>'+
 '<li>Backdate: ganti tanggal transaksi sebelum menyelesaikan (tidak boleh tanggal masa depan).</li>'+
 '<li>Stok bertambah lewat Pembelian dari supplier; stok menipis tampil sebagai pemberitahuan di atas.</li>'+
 '<li>Kasir mulai shift sebelum jualan di mode kasir, selesaikan shift dengan kas akhir supaya selisih terhitung.</li>'+
 (C.mode==='resto'?'<li>Resto: tambah meja, buat QR menu tiap meja, cetak dan tempel. Pelanggan memindai, memilih menu, pesanan terkirim ke WhatsApp warung; masukkan ke pesanan warung, lalu pantau di Layar dapur.</li>':'')+
 '<li>Admin melihat grafik, laporan CSV/Excel, cetak/PDF, laba rugi, buku besar, dan audit log.</li></ol>'+
 '<p class="muted">Belum terhubung payment gateway (Tripay/Duitku/Midtrans), WhatsApp gateway otomatis, atau notifikasi push berbayar — semuanya butuh akun, kunci, dan biaya dari pemilik usaha. Pemberitahuan tampil di dalam aplikasi, struk/laporan siap kirim WhatsApp dengan satu ketuk.</p></details>';
}
function gridProduk(q){
 q=String(q||'').toLowerCase();
 var list=db.produk.filter(function(p){return !q||(p.nama+' '+p.varian+' '+p.barcode).toLowerCase().includes(q)});
 if(!list.length)return '<p class="muted">Belum ada produk POS. Impor dari data aplikasi atau tambah produk di bagian Produk & varian.</p>';
 return list.map(function(p){return '<button class="alt" onclick="PP.masukKeranjang('+p.id+')"><b>'+esc(p.nama)+
  (p.varian?'<br>'+esc(p.varian):'')+'</b><br>'+rp(p.harga)+'<br><small>'+esc(p.jenis)+(p.jenis==='Jasa'?'':' · stok '+p.stok)+'</small></button>'}).join('');
}
function keranjangHtml(){
 if(!db.keranjang.length)return '<p class="muted">Keranjang kosong. Pindai barcode atau ketuk produk.</p>';
 return db.keranjang.map(function(k){var p=produkById(k.id);if(!p)return '';
  return '<div class="item"><b>'+esc(p.nama)+(p.varian?' ('+esc(p.varian)+')':'')+'</b> · '+rp(p.harga)+' x '+k.qty+' = <b>'+rp(p.harga*k.qty)+'</b>'+
  '<div class="row"><button class="alt" onclick="PP.ubahQty('+k.id+',-1)">−</button><button class="alt" onclick="PP.ubahQty('+k.id+',1)">+</button></div></div>'}).join('');
}
function produkHtml(){
 if(!db.produk.length)return '<p class="muted">Belum ada produk POS Plus.</p>';
 return db.produk.map(function(p){return '<div class="item"><b>'+esc(p.nama)+(p.varian?' ('+esc(p.varian)+')':'')+'</b> · '+esc(p.jenis)+
  '<br>'+rp(p.harga)+' · modal '+rp(p.modal)+' · stok '+p.stok+(p.jenis!=='Jasa'&&p.stok<=p.stokMin?' <span class="badge warn">Menipis</span>':'')+
  (p.barcode?'<br><small>Barcode '+esc(p.barcode)+'</small>':'')+
  '<div class="row"><button class="alt" onclick="PP.masukKeranjang('+p.id+')">+ Keranjang</button>'+
  '<button class="alt" onclick="PP.labelBarcode('+p.id+')">Label barcode</button>'+
  '<button class="alt" onclick="PP.hapusProduk('+p.id+')">Hapus</button></div></div>'}).join('');
}
function riwayatHtml(){
 if(!db.transaksi.length)return '<p class="muted">Belum ada transaksi POS Plus.</p>';
 return db.transaksi.slice(0,15).map(function(t){
  return '<div class="item"><b>'+esc(t.nota)+'</b> · '+esc(t.tanggal)+' · '+esc(t.metode)+' · <b>'+rp(t.total)+'</b>'+
  (t.pelanggan?'<br>'+esc(t.pelanggan):'')+(t.piutang?'<br>Piutang sisa '+rp(t.piutang):'')+
  '<br><small>'+esc(t.konfirmasi)+'</small>'+
  '<div class="row"><button class="alt" onclick="PP.strukWa('+t.id+')">Struk WA</button>'+
  (t.konfirmasi.indexOf('Menunggu')===0?'<button class="alt" onclick="PP.konfirmasiBayar('+t.id+')">Konfirmasi uang masuk</button>':'')+
  (t.piutang?'<button class="alt" onclick="PP.bayarPiutang('+t.id+')">Bayar piutang</button>':'')+
  '<button class="alt" onclick="PP.batalTransaksi('+t.id+')">Batalkan</button></div></div>'}).join('');
}
function bukuBesarHtml(){
 var bb=bukuBesar();
 if(!bb.length)return '<p class="muted">Buku besar kosong. Muncul otomatis dari transaksi, pembelian, dan pengeluaran.</p>';
 return bb.slice(0,25).map(function(b){return '<div class="item"><small>'+esc(b.tanggal)+' · '+esc(b.akun)+'</small><br>'+
  esc(b.keterangan)+'<br>'+(b.debit?'Debit '+rp(b.debit):'Kredit '+rp(b.kredit))+'</div>'}).join('');
}
function restoHtml(dapur){
 var status=['Baru','Dimasak','Siap'];
 return '<details open><summary><b>Mode resto — meja, QR menu & layar dapur</b></summary>'+
 '<label>Nama/nomor meja</label><input id="pp-meja-nama" placeholder="Contoh: Meja 1">'+
 '<div class="row"><button onclick="PP.tambahMeja()">Tambah meja</button></div>'+
 (db.meja.length?db.meja.map(function(m){return '<div class="item"><b>'+esc(m.nama)+'</b>'+
   '<div class="row"><button class="alt" onclick="PP.qrMeja('+m.id+')">QR menu meja ini</button>'+
   '<button class="alt" onclick="PP.hapusMeja('+m.id+')">Hapus meja</button></div></div>'}).join('')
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
window.PP={
 masukKeranjang:masukKeranjang,ubahQty:ubahQty,cariBarcode:cariBarcode,checkout:checkout,
 konfirmasiBayar:konfirmasiBayar,bayarPiutang:bayarPiutang,batalTransaksi:batalTransaksi,
 tambahProduk:tambahProduk,hapusProduk:hapusProduk,imporDariAplikasi:imporDariAplikasi,
 eksporProduk:eksporProduk,imporCsv:imporCsv,labelBarcode:labelBarcode,
 pembelianSupplier:pembelianSupplier,tambahPengeluaran:tambahPengeluaran,
 tambahPelanggan:tambahPelanggan,tukarPoin:tukarPoin,tambahPegawai:tambahPegawai,
 simpanPengaturan:simpanPengaturan,gantiRole:gantiRole,mulaiShift:mulaiShift,selesaiShift:selesaiShift,
 eksporLaporan:eksporLaporan,tambahMeja:tambahMeja,hapusMeja:hapusMeja,qrMeja:qrMeja,majukanDapur:majukanDapur,
 segarkanTotal:segarkanTotal,
 saringProduk:function(q){var g=el('pp-grid-produk');if(g)g.innerHTML=gridProduk(q)},
 pindai:function(){
  if(window.PemindaiBarcode&&PemindaiBarcode.buka){PemindaiBarcode.buka(function(kode){cariBarcode(kode)});return}
  alertKu('Pemindai kamera tidak termuat di halaman ini. Ketik barcode manual lalu ketuk Cari.');
 },
 strukWa:function(id){var t=db.transaksi.find(function(x){return x.id===id});if(t)bukaWa(t.wa,strukTeks(t))},
 laporanWa:function(){bukaWa(db.set.waOwner,laporanTeks())},
 cetakLaporan:function(){if(window.sewanCetak)sewanCetak('Laporan POS Plus '+C.title);else window.print()},
 cetakLabel:function(){if(window.sewanCetak)sewanCetak('Label barcode');else window.print()},
 cetakQr:function(){if(window.sewanCetak)sewanCetak('QR menu meja');else window.print()},
 salinTautanQr:function(){var w=el('pp-qr');var t=w?w.dataset.tautan:'';
  if(navigator.clipboard&&t)navigator.clipboard.writeText(t).then(function(){alertKu('Tautan menu disalin.')},function(){alertKu(t)});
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
window.__posPlus={get db(){return db},render:render,KEY:KEY};
})();
