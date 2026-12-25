/* Kasir Warung — barcode, tutup kasir, kulakan, laba, pelanggan, promo,
   cadangan, laporan WA bos, dan multi-cabang. Data lama dimigrasi aman:
   data yang sudah ada menjadi cabang pertama (Warung Utama). */
(function(){
'use strict';
const BIDANG=['barang','keranjang','utang','riwayat','pengeluaran','pelanggan','promo','tutupKasir','kulakanQty'];
const el=id=>document.getElementById(id);
const hariIni=()=>new Date().toDateString();
const tanggalLokal=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())};
const gulirKe=elm=>{if(elm&&elm.scrollIntoView)elm.scrollIntoView({behavior:'smooth'})};
const tglId=d=>new Date(d).toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'});
const waNomor=n=>{let x=String(n||'').replace(/\D/g,'');if(x.startsWith('0'))x='62'+x.slice(1);return x};
const bukaWA=(nomor,teks)=>{const n=waNomor(nomor);window.open('https://wa.me/'+(n||'')+'?text='+encodeURIComponent(teks),'_blank')};
const csvDari=rows=>rows.map(r=>r.map(c=>'"'+String(c==null?'':c).replace(/"/g,'""')+'"').join(';')).join('\n');
function cetakTeks(judul,teks){const a=el('areaCetak');if(a)a.textContent=judul+'\n'+'='.repeat(32)+'\n'+teks;document.body.classList.add('cetak-mode');sewanCetak(judul);setTimeout(()=>document.body.classList.remove('cetak-mode'),1500)}

window.pastikanFiturKasir=function(){
  db.barang=db.barang||[];db.keranjang=db.keranjang||[];db.utang=db.utang||[];db.riwayat=db.riwayat||[];
  db.pengeluaran=db.pengeluaran||[];db.pelanggan=db.pelanggan||[];db.promo=db.promo||[];
  db.tutupKasir=db.tutupKasir||[];db.kulakanQty=db.kulakanQty||{};
  if(!Array.isArray(db.cabang)||!db.cabang.length)db.cabang=[{id:'utama',nama:'Warung Utama'}];
  if(!db.cabangAktif||!db.cabang.some(c=>c.id===db.cabangAktif))db.cabangAktif=db.cabang[0].id;
  db.cabangData=db.cabangData||{};
  db.barang.forEach(b=>{if(b.barcode==null)b.barcode='';if(!b.stokMin)b.stokMin=5});
};
function snapshotCabang(){
  pastikanFiturKasir();
  const s={};BIDANG.forEach(k=>{try{s[k]=JSON.parse(JSON.stringify(db[k]||(k==='kulakanQty'?{}:[])))}catch(e){s[k]=db[k]}});
  db.cabangData[db.cabangAktif]=s;return s;
}
function muatCabang(id){
  const s=db.cabangData[id]||{};
  BIDANG.forEach(k=>{db[k]=s[k]!=null?JSON.parse(JSON.stringify(s[k])):(k==='kulakanQty'?{}:[])});
  db.cabangAktif=id;pastikanFiturKasir();
}
const cabangNama=id=>{const c=(db.cabang||[]).find(x=>x.id===(id||db.cabangAktif));return c?c.nama:'Warung Utama'};

/* ---------- Promo & diskon ---------- */
function promoGratis(){
  let d=0;const ket=[];
  (db.promo||[]).filter(p=>p.aktif&&p.jenis==='beli').forEach(p=>{
    const k=db.keranjang.find(x=>x.id===p.barangId),b=db.barang.find(x=>x.id===p.barangId);
    if(!k||!b)return;const grup=Math.floor(k.qty/((+p.beli||0)+(+p.gratis||0)));
    if(grup>0){const gratis=grup*(+p.gratis);d+=gratis*hargaEfektif(b,k.qty);ket.push('Beli '+p.beli+' gratis '+p.gratis+' '+b.nama+': -'+rp(gratis*hargaEfektif(b,k.qty)))}
  });return{diskon:d,ket};
}
function pelangganDariNama(nama){return (db.pelanggan||[]).find(p=>p.nama.toLowerCase()===String(nama||'').trim().toLowerCase())}
function rincianDiskon(){
  const kotor=totalKotor();let sisa=kotor;const ket=[];
  const manual=Math.min(sisa,Math.max(0,+el('diskon')?.value||0));sisa-=manual;if(manual)ket.push('Diskon manual: -'+rp(manual));
  const g=promoGratis();const gd=Math.min(sisa,g.diskon);sisa-=gd;ket.push(...g.ket);
  (db.promo||[]).filter(p=>p.aktif&&p.jenis!=='beli').forEach(p=>{
    let d=p.jenis==='persen'?Math.round(sisa*(+p.nilai||0)/100):(+p.nilai||0);d=Math.min(sisa,Math.max(0,d));
    if(d){sisa-=d;ket.push((p.nama||'Promo')+': -'+rp(d))}
  });
  const persen=Math.min(100,Math.max(0,+el('diskonPersen')?.value||0));
  if(persen){const d=Math.round(sisa*persen/100);sisa-=d;ket.push('Diskon '+persen+'%: -'+rp(d))}
  const pel=pelangganDariNama(el('namaPelanggan')?.value);
  if(pel&&pel.tetap&&+pel.diskonTetap>0){const d=Math.round(sisa*Math.min(100,+pel.diskonTetap)/100);sisa-=d;ket.push('Harga pelanggan tetap '+pel.nama+' '+pel.diskonTetap+'%: -'+rp(d))}
  return{total:Math.max(0,sisa),diskon:kotor-Math.max(0,sisa),ket};
}
const totalAsli=total;
total=function(){return rincianDiskon().total};

/* ---------- Pelanggan ---------- */
window.catatPelangganOtomatis=function(nama){
  pastikanFiturKasir();const wa=(el('waPelanggan')?.value||'').trim();
  let p=pelangganDariNama(nama);
  if(!p){p={id:Date.now(),nama,wa,tetap:false,diskonTetap:0};db.pelanggan.push(p)}
  else if(wa&&!p.wa)p.wa=wa;
};
let editPelangganId=null;
window.simpanPelanggan=function(){
  const nama=el('pelNama').value.trim();if(!nama)return sewanAlert('Isi nama pelanggan dulu.');
  const data={nama,wa:el('pelWa').value.trim(),tetap:el('pelTetap').checked,diskonTetap:Math.min(100,Math.max(0,+el('pelDiskon').value||0))};
  if(editPelangganId!=null){const p=db.pelanggan.find(x=>x.id===editPelangganId);if(p)Object.assign(p,data);editPelangganId=null;el('tombolPelanggan').textContent='Tambah pelanggan'}
  else db.pelanggan.push(Object.assign({id:Date.now()},data));
  el('pelNama').value=el('pelWa').value=el('pelDiskon').value='';el('pelTetap').checked=false;simpan();
};
window.editPelanggan=function(id){const p=db.pelanggan.find(x=>x.id===id);if(!p)return;editPelangganId=id;el('pelNama').value=p.nama;el('pelWa').value=p.wa||'';el('pelTetap').checked=!!p.tetap;el('pelDiskon').value=p.diskonTetap||'';el('tombolPelanggan').textContent='Simpan perubahan pelanggan';gulirKe(el('pelNama'))};
window.hapusPelanggan=function(id){const p=db.pelanggan.find(x=>x.id===id);if(!p)return;sewanConfirm('Hapus pelanggan '+p.nama+'? Catatan utangnya tetap tersimpan.',()=>{db.pelanggan=db.pelanggan.filter(x=>x.id!==id);simpan()})};
window.ingatkanPelanggan=function(nama){
  const utang=db.utang.filter(u=>u.nama.toLowerCase()===nama.toLowerCase());
  const jumlah=utang.reduce((s,u)=>s+u.jumlah,0);if(!jumlah)return sewanAlert(nama+' tidak punya utang.');
  const p=pelangganDariNama(nama);const tempo=utang.map(u=>u.jatuhTempo).filter(Boolean).sort()[0];
  bukaWA(p?p.wa:'','Assalamualaikum '+nama+', mengingatkan utang di '+cabangNama()+' sebesar '+rp(jumlah)+(tempo?(', jatuh tempo '+tglId(tempo+'T00:00:00')):'')+'. Terima kasih.');
};
ingatkan=function(nama,jumlah){ingatkanPelanggan(nama)};

/* ---------- Barcode ---------- */
let scanStream=null,scanTimer=null;
window.prosesBarcode=function(kode){
  kode=String(kode||'').trim();if(!kode)return sewanAlert('Isi atau pindai barcode dulu.');
  const b=db.barang.find(x=>String(x.barcode||'').trim()===kode);
  if(b){masukKeranjang(b.id);el('statusScan').textContent='Barcode '+kode+': '+b.nama+' masuk keranjang.';el('barcodeManual').value='';return}
  el('statusScan').textContent='Barcode '+kode+' belum dikenal.';
  sewanConfirm('Barcode '+kode+' belum ada. Tambah barang baru dengan barcode ini?',()=>{
    if(el('barcodeBarang'))el('barcodeBarang').value=kode;
    gulirKe(el('judulFormBarang'));setTimeout(()=>el('namaBarang').focus(),400);
  });
};
window.cariBarcodeManual=function(){prosesBarcode(el('barcodeManual').value)};
window.stopScanBarcode=function(){
  if(scanTimer)clearInterval(scanTimer);scanTimer=null;
  if(scanStream)scanStream.getTracks().forEach(t=>t.stop());scanStream=null;
  const v=el('videoScan');if(v){v.srcObject=null;v.style.display='none'}
  if(el('tombolStopScan'))el('tombolStopScan').style.display='none';
};
window.scanBarcodeKamera=async function(){
  const status=el('statusScan');
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){status.textContent='Kamera tidak tersedia di browser ini. Ketik barcode manual di atas.';return}
  if(!('BarcodeDetector' in window)){status.textContent='HP/browser ini belum mendukung pindai barcode otomatis. Ketik barcode manual, atau coba APK terbaru.';return}
  try{
    scanStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
    const v=el('videoScan');v.style.display='block';v.srcObject=scanStream;await v.play();
    el('tombolStopScan').style.display='';status.textContent='Arahkan kamera ke barcode barang…';
    const det=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e','code_128','code_39','qr_code']});
    scanTimer=setInterval(async()=>{
      try{const hasil=await det.detect(v);if(hasil&&hasil.length){const kode=hasil[0].rawValue;stopScanBarcode();prosesBarcode(kode)}}catch(e){}
    },350);
  }catch(e){stopScanBarcode();status.textContent='Izin kamera ditolak atau kamera tidak bisa dibuka. Izinkan kamera, atau ketik barcode manual.'}
};

/* ---------- Tutup kasir ---------- */
function hitungTutup(){
  const r=db.riwayat.filter(x=>new Date(x.waktu).toDateString()===hariIni());
  const tunai=r.filter(x=>!x.utang&&x.metode!=='QRIS').reduce((s,x)=>s+x.total,0);
  const qris=r.filter(x=>x.metode==='QRIS').reduce((s,x)=>s+x.total,0);
  const utangBaru=r.filter(x=>x.utang).reduce((s,x)=>s+x.total,0);
  const keluar=(db.pengeluaran||[]).filter(x=>new Date(x.waktu).toDateString()===hariIni()).reduce((s,x)=>s+x.jumlah,0);
  const modal=+el('modalAwal')?.value||0, fisik=el('uangLaci')?.value===''?null:+el('uangLaci')?.value;
  const seharusnya=modal+tunai-keluar;
  return{tanggal:tanggalLokal(),cabang:cabangNama(),tunai,qris,utangBaru,pengeluaran:keluar,modal,seharusnya,fisik,selisih:fisik==null?null:fisik-seharusnya,transaksi:r.length};
}
const teksTutup=t=>'Tutup Kasir '+t.cabang+'\n'+tglId(t.tanggal+'T00:00:00')+'\nTransaksi: '+t.transaksi+'\nTunai: '+rp(t.tunai)+'\nQRIS: '+rp(t.qris)+'\nUtang baru: '+rp(t.utangBaru)+'\nPengeluaran: '+rp(t.pengeluaran)+'\nModal awal: '+rp(t.modal)+'\nUang seharusnya di laci: '+rp(t.seharusnya)+(t.fisik==null?'':'\nUang fisik: '+rp(t.fisik)+'\nSelisih: '+rp(t.selisih));
window.simpanTutupKasir=function(){
  const t=hitungTutup();
  if(t.fisik==null)return sewanAlert('Isi uang tunai di laci dulu sebelum menyimpan tutup kasir.');
  db.tutupKasir=db.tutupKasir.filter(x=>x.tanggal!==t.tanggal);db.tutupKasir.unshift(t);simpan();
  sewanAlert('Tutup kasir tersimpan. Selisih uang: '+rp(t.selisih));
};
window.tutupKasirWA=function(){bukaWA(db.nomorBos||'',teksTutup(hitungTutup()))};
window.tutupKasirCSV=function(){const t=hitungTutup();sewanUnduhCsv(csvDari([['tanggal','cabang','transaksi','tunai','qris','utang_baru','pengeluaran','modal_awal','seharusnya','uang_fisik','selisih'],[t.tanggal,t.cabang,t.transaksi,t.tunai,t.qris,t.utangBaru,t.pengeluaran,t.modal,t.seharusnya,t.fisik==null?'':t.fisik,t.selisih==null?'':t.selisih]]),'tutup-kasir-'+t.tanggal+'.csv','Tutup Kasir')};
window.tutupKasirCetak=function(){cetakTeks('Tutup Kasir Harian',teksTutup(hitungTutup()))};

/* ---------- Kulakan ---------- */
const barangMenipis=()=>db.barang.filter(b=>b.kat!=='Layanan'&&b.stok<=(b.stokMin||5));
const daftarKulakan=()=>barangMenipis().map(b=>({b,qty:Math.max(1,+db.kulakanQty[b.id]||Math.max(1,(b.stokMin||5)*2-b.stok))}));
window.ubahQtyKulakan=function(id,v){db.kulakanQty[id]=Math.max(1,+v||1);localStorage.setItem(KEY,JSON.stringify(db));if(window.SewanSync)SewanSync.push()};
const teksKulakan=()=>'Daftar kulakan '+cabangNama()+':\n'+daftarKulakan().map(x=>'- '+x.b.nama+' x'+x.qty+' (sisa stok '+x.b.stok+')').join('\n');
kulakanWA=function(){if(!daftarKulakan().length)return sewanAlert('Stok aman, tidak ada yang perlu dikulak.');bukaWA('',teksKulakan())};
window.kulakanCSV=function(){if(!daftarKulakan().length)return sewanAlert('Stok aman, tidak ada yang perlu dikulak.');sewanUnduhCsv(csvDari([['barang','barcode','sisa_stok','jumlah_kulakan','harga_modal','perkiraan_biaya']].concat(daftarKulakan().map(x=>[x.b.nama,x.b.barcode||'',x.b.stok,x.qty,x.b.modal||0,(x.b.modal||0)*x.qty]))),'daftar-kulakan.csv','Daftar Kulakan')};
window.kulakanCetak=function(){if(!daftarKulakan().length)return sewanAlert('Stok aman, tidak ada yang perlu dikulak.');cetakTeks('Daftar Kulakan',teksKulakan())};

/* ---------- Promo CRUD ---------- */
window.tambahPromo=function(){
  const jenis=el('promoJenis').value,nama=el('promoNama').value.trim();
  const p={id:Date.now(),jenis,nama:nama||(jenis==='beli'?'Promo beli gratis':jenis==='persen'?'Promo persen':'Promo potongan'),aktif:true,
    barangId:+el('promoBarang').value||0,beli:+el('promoBeli').value||0,gratis:+el('promoGratis').value||0,nilai:+el('promoNilai').value||0};
  if(jenis==='beli'&&(!p.barangId||p.beli<=0||p.gratis<=0))return sewanAlert('Pilih barang, isi beli berapa dan gratis berapa.');
  if(jenis!=='beli'&&p.nilai<=0)return sewanAlert('Isi nilai promo dulu.');
  if(jenis==='persen'&&p.nilai>100)return sewanAlert('Promo persen maksimal 100%.');
  db.promo.push(p);el('promoNama').value=el('promoNilai').value='';simpan();
};
window.togglePromo=function(id){const p=db.promo.find(x=>x.id===id);if(p){p.aktif=!p.aktif;simpan()}};
window.hapusPromo=function(id){sewanConfirm('Hapus promo ini?',()=>{db.promo=db.promo.filter(x=>x.id!==id);simpan()})};

/* ---------- Cabang ---------- */
window.pindahCabang=function(id){
  if(id===db.cabangAktif)return;snapshotCabang();muatCabang(id);
  localStorage.setItem(KEY,JSON.stringify(db));if(window.SewanSync)SewanSync.push();render();
  sewanAlert('Sekarang memakai cabang '+cabangNama()+'. Barang, stok, dan transaksi cabang ini terpisah.');
};
window.tambahCabang=function(){
  sewanPrompt('Nama cabang baru:',nama=>{
    if(!nama||!nama.trim())return;snapshotCabang();
    const id='cabang-'+Date.now();db.cabang.push({id,nama:nama.trim()});
    db.cabangData[id]={barang:[],keranjang:[],utang:[],riwayat:[],pengeluaran:[],pelanggan:[],promo:[],tutupKasir:[],kulakanQty:{}};
    muatCabang(id);localStorage.setItem(KEY,JSON.stringify(db));if(window.SewanSync)SewanSync.push();render();
    sewanAlert('Cabang '+nama.trim()+' dibuat dan langsung dipakai. Tambahkan barang cabang ini di tab Kasir.');
  },{placeholder:'Contoh: Warung Cabang Pasar'});
};
window.ubahNamaCabang=function(){
  sewanPrompt('Nama cabang '+cabangNama()+' menjadi:',nama=>{
    if(!nama||!nama.trim())return;const c=db.cabang.find(x=>x.id===db.cabangAktif);if(c)c.nama=nama.trim();simpan();
  },{placeholder:'Nama cabang'});
};
window.hapusCabang=function(){
  if(db.cabang.length<=1)return sewanAlert('Cabang terakhir tidak bisa dihapus.');
  sewanConfirm('Hapus cabang '+cabangNama()+' beserta barang, stok, dan transaksinya? Cabang lain tetap aman.',()=>{
    const id=db.cabangAktif;delete db.cabangData[id];db.cabang=db.cabang.filter(c=>c.id!==id);
    muatCabang(db.cabang[0].id);localStorage.setItem(KEY,JSON.stringify(db));if(window.SewanSync)SewanSync.push();render();
  });
};
function ringkasCabang(s){
  const r=(s.riwayat||[]),hari=r.filter(x=>new Date(x.waktu).toDateString()===hariIni());
  const jual=a=>a.filter(x=>!x.utang).reduce((t,x)=>t+x.total,0);
  return{hari:jual(hari),bulan:jual(r.filter(x=>Date.now()-new Date(x.waktu)<30*864e5)),
    utang:(s.utang||[]).reduce((t,u)=>t+u.jumlah,0),
    menipis:(s.barang||[]).filter(b=>b.kat!=='Layanan'&&b.stok<=(b.stokMin||5)).length,
    barang:(s.barang||[]).length};
}

/* ---------- Cadangan ---------- */
window.unduhCadangan=function(){
  snapshotCabang();
  const isi=JSON.stringify({aplikasi:'kasir-warung',versi:2,dibuat:new Date().toISOString(),data:db},null,2);
  const nama='cadangan-kasir-warung-'+tanggalLokal()+'.json';
  if(window.SewanAndroid&&SewanAndroid.saveCsv){try{SewanAndroid.saveCsv(nama,isi);sewanAlert('Berkas cadangan disiapkan. Simpan di tempat aman.');return}catch(e){}}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([isi],{type:'application/json'}));a.download=nama;
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
};
window.pulihkanCadangan=function(input){
  const f=input.files&&input.files[0];input.value='';if(!f)return;
  const r=new FileReader();
  r.onload=()=>{
    let j;try{j=JSON.parse(r.result)}catch(e){return sewanAlert('Berkas cadangan tidak bisa dibaca. Pastikan berkasnya cadangan Kasir Warung.')}
    const data=j&&j.data?j.data:j;
    if(!data||!Array.isArray(data.barang))return sewanAlert('Berkas ini bukan cadangan Kasir Warung yang benar.');
    sewanConfirm('Pulihkan cadangan ini? Data Kasir Warung sekarang akan diganti data dari berkas cadangan. Unduh cadangan dulu bila ragu.',()=>{
      db=data;pastikanFiturKasir();muatCabang(db.cabangAktif);
      localStorage.setItem(KEY,JSON.stringify(db));if(window.SewanSync)SewanSync.push();render();
      sewanAlert('Cadangan berhasil dipulihkan.');
    });
  };
  r.readAsText(f);
};

/* ---------- Laporan WA bos ---------- */
function teksLaporanBos(){
  const t=hitungTutup();const menipis=barangMenipis();
  return 'Laporan harian '+t.cabang+'\n'+tglId(t.tanggal+'T00:00:00')+
    '\nPenjualan tunai: '+rp(t.tunai)+'\nQRIS: '+rp(t.qris)+'\nUtang baru: '+rp(t.utangBaru)+
    '\nPengeluaran: '+rp(t.pengeluaran)+'\nTransaksi: '+t.transaksi+
    '\nTotal utang belum lunas: '+rp(db.utang.reduce((s,u)=>s+u.jumlah,0))+
    '\nStok menipis: '+(menipis.length?menipis.map(b=>b.nama+' ('+b.stok+')').join(', '):'tidak ada');
}
window.simpanNomorBos=function(){db.nomorBos=el('nomorBos').value.trim();simpan();sewanAlert('Nomor WhatsApp bos tersimpan.')};
window.kirimLaporanBos=function(){bukaWA(db.nomorBos||el('nomorBos').value,teksLaporanBos())};
window.salinLaporanBos=function(){
  const teks=teksLaporanBos();
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(teks).then(()=>sewanAlert('Laporan harian disalin.'),()=>sewanAlert(teks));
  else sewanAlert(teks);
};

/* ---------- Laba per barang ---------- */
function statistikBarang(){
  const map={};
  db.riwayat.filter(x=>Date.now()-new Date(x.waktu)<30*864e5).forEach(x=>{
    let items=x.items&&x.items.length?x.items:null;
    if(!items){items=String(x.isi||'').split(', ').map(s=>{const m=s.match(/^(.*) x(\d+)$/);if(!m)return null;const b=db.barang.find(y=>y.nama===m[1]);return{nama:m[1],qty:+m[2],harga:b?b.harga:0,modal:b?(b.modal||0):0}}).filter(Boolean)}
    items.forEach(it=>{
      const nama=it.nama||(db.barang.find(b=>b.id===it.id)||{}).nama||'Barang';
      const b=db.barang.find(y=>y.id===it.id||y.nama===nama);
      const harga=it.harga||(b?b.harga:0),modal=it.modal||(b?(b.modal||0):0);
      map[nama]=map[nama]||{nama,qty:0,omzet:0,laba:0,modal,harga};
      map[nama].qty+=it.qty;map[nama].omzet+=harga*it.qty;map[nama].laba+=(harga-modal)*it.qty;
    });
  });
  return Object.values(map);
}

/* ---------- Pasang tampilan ---------- */
function kartu(html){const d=document.createElement('div');d.className='card';d.innerHTML=html;return d}
function pasangUI(){
  if(el('kartuScan'))return;
  const beranda=el('tab-beranda'),kasir=el('tab-kasir'),utang=el('tab-utang'),laporan=el('tab-laporan'),akun=el('tab-akun');
  const cabang=kartu(`<h2>Cabang warung</h2><p class="muted">Barang, stok, utang, dan transaksi tiap cabang terpisah.</p>
    <label for="pilihCabang">Cabang yang dipakai</label><select id="pilihCabang" onchange="pindahCabang(this.value)"></select>
    <div class="row khusus-bos"><button class="alt" onclick="tambahCabang()">Tambah cabang</button><button class="alt" onclick="ubahNamaCabang()">Ubah nama cabang</button><button class="alt" onclick="hapusCabang()">Hapus cabang ini</button></div>`);
  beranda.insertBefore(cabang,beranda.firstChild);
  const scan=kartu(`<h2>Barcode barang</h2><p class="muted">Pindai barcode dengan kamera, atau ketik manual. Barang yang dikenal langsung masuk keranjang.</p>
    <label for="barcodeManual">Barcode manual</label><div class="row"><input id="barcodeManual" inputmode="numeric" placeholder="Contoh: 8991234567890" onkeydown="if(event.key==='Enter')cariBarcodeManual()"><button onclick="cariBarcodeManual()">Cari barcode</button></div>
    <div class="row"><button class="alt" onclick="scanBarcodeKamera()">Pindai dengan kamera</button><button class="alt" id="tombolStopScan" style="display:none" onclick="stopScanBarcode()">Berhenti memindai</button></div>
    <video id="videoScan" playsinline muted style="display:none;width:100%;border-radius:14px;margin-top:10px"></video>
    <p class="muted" id="statusScan" aria-live="polite"></p>`);
  scan.id='kartuScan';kasir.insertBefore(scan,kasir.firstChild);
  /* Kolom tambahan di keranjang */
  const diskonInput=el('diskon');
  if(diskonInput){
    const wadah=document.createElement('div');
    wadah.innerHTML=`<label for="diskonPersen">Diskon persen (%)</label><input id="diskonPersen" type="number" inputmode="numeric" placeholder="Contoh: 10" oninput="render()">
      <label for="waPelanggan">Nomor WhatsApp pelanggan</label><input id="waPelanggan" type="tel" inputmode="tel" placeholder="Contoh: 081234567890">
      <label for="jatuhTempoUtang">Jatuh tempo utang</label><input id="jatuhTempoUtang" type="date">`;
    diskonInput.after(wadah);
    el('namaPelanggan').addEventListener('input',()=>render());
  }
  /* Kolom barcode + stok minimum di formulir barang */
  const grid=document.querySelector('#tab-kasir .form-grid');
  if(grid){
    const f=document.createElement('div');f.className='field';
    f.innerHTML=`<label for="barcodeBarang">Barcode barang</label><input id="barcodeBarang" inputmode="numeric" placeholder="Boleh kosong">`;
    grid.appendChild(f);
    const f2=document.createElement('div');f2.className='field';
    f2.innerHTML=`<label for="stokMinBarang">Peringatan stok menipis bila sisa</label><input id="stokMinBarang" type="number" inputmode="numeric" placeholder="Contoh: 5">`;
    grid.appendChild(f2);
  }
  const promo=kartu(`<h2>Diskon & promo</h2><p class="muted">Promo aktif otomatis mengurangi total keranjang. Harga pelanggan tetap diatur di tab Utang, bagian Pelanggan.</p>
    <div class="form-grid">
    <div class="field"><label for="promoJenis">Jenis promo</label><select id="promoJenis"><option value="beli">Beli X gratis Y</option><option value="persen">Diskon persen</option><option value="nominal">Potongan nominal</option></select></div>
    <div class="field"><label for="promoNama">Nama promo</label><input id="promoNama" placeholder="Contoh: Jumat berkah"></div>
    <div class="field"><label for="promoBarang">Barang promo beli gratis</label><select id="promoBarang"></select></div>
    <div class="field"><label for="promoNilai">Nilai persen / nominal (Rp)</label><input id="promoNilai" type="number" inputmode="numeric" placeholder="Contoh: 10 atau 5000"></div>
    <div class="field"><label for="promoBeli">Beli berapa</label><input id="promoBeli" type="number" inputmode="numeric" placeholder="Contoh: 2"></div>
    <div class="field"><label for="promoGratis">Gratis berapa</label><input id="promoGratis" type="number" inputmode="numeric" placeholder="Contoh: 1"></div>
    </div><button onclick="tambahPromo()">Tambah promo</button><div id="daftarPromo"></div>`);
  promo.classList.add('khusus-bos');
  const printer=el('kartuPrinterBt');if(printer)kasir.insertBefore(promo,printer);else kasir.appendChild(promo);
  const pelanggan=kartu(`<h2>Pelanggan</h2><p class="muted">Simpan nomor WhatsApp pelanggan, tandai pelanggan tetap untuk harga khusus, dan ingatkan utang langsung ke nomornya.</p>
    <div class="form-grid">
    <div class="field"><label for="pelNama">Nama pelanggan</label><input id="pelNama" placeholder="Contoh: Bu Ani"></div>
    <div class="field"><label for="pelWa">Nomor WhatsApp</label><input id="pelWa" type="tel" inputmode="tel" placeholder="Contoh: 081234567890"></div>
    <div class="field"><label for="pelDiskon">Diskon pelanggan tetap (%)</label><input id="pelDiskon" type="number" inputmode="numeric" placeholder="Contoh: 5"></div>
    <div class="field"><label for="pelTetap">Pelanggan tetap</label><select id="pelTetap"><option value="">Bukan pelanggan tetap</option><option value="1">Pelanggan tetap</option></select></div>
    </div>
    <p class="hint" id="pelTetapInfo"></p>
    <button id="tombolPelanggan" onclick="simpanPelanggan()">Tambah pelanggan</button><div id="daftarPelanggan"></div>`);
  /* select dipakai sebagai pengganti checkbox agar rapi; sesuaikan pembacaan */
  utang.insertBefore(pelanggan,utang.firstChild);
  const laba=kartu(`<h2>Laba per barang (30 hari)</h2><p class="muted">Dihitung dari harga jual dikurangi harga modal. Isi harga modal di formulir barang supaya laba akurat.</p>
    <h3>Paling untung</h3><div id="barangPalingUntung"></div><h3>Paling laris</h3><div id="barangPalingLaris"></div>
    <h3>Modal & laba tiap barang</h3><div id="labaTiapBarang"></div>`);
  laporan.appendChild(laba);
  const gabungan=kartu(`<h2>Laporan semua cabang</h2><div id="laporanCabang"></div>`);
  laporan.appendChild(gabungan);
  const bos=kartu(`<h2>Laporan otomatis ke bos</h2><p class="muted">Laporan harian terbentuk otomatis dari penjualan hari ini. Ketuk kirim untuk mengirim ke WhatsApp bos.</p>
    <label for="nomorBos">Nomor WhatsApp bos</label><div class="row"><input id="nomorBos" type="tel" inputmode="tel" placeholder="Contoh: 081234567890"><button class="alt" onclick="simpanNomorBos()">Simpan nomor</button></div>
    <label for="pratinjauLaporanBos">Isi laporan hari ini</label><textarea id="pratinjauLaporanBos" rows="9" readonly></textarea>
    <div class="row"><button onclick="kirimLaporanBos()">Kirim laporan ke WhatsApp bos</button><button class="alt" onclick="salinLaporanBos()">Salin laporan</button></div>`);
  laporan.appendChild(bos);
  const cadangan=kartu(`<h2>Cadangan data</h2><p class="muted">Unduh berkas cadangan untuk berjaga-jaga bila HP rusak atau ganti HP. Pulihkan hanya dari berkas cadangan Kasir Warung.</p>
    <div class="row"><button onclick="unduhCadangan()">Unduh cadangan data</button><button class="alt" onclick="document.getElementById('berkasCadangan').click()">Pulihkan dari berkas</button></div>
    <input id="berkasCadangan" type="file" accept=".json,application/json" style="display:none" onchange="pulihkanCadangan(this)">`);
  cadangan.classList.add('khusus-bos');akun.appendChild(cadangan);
  /* Tutup kasir: modal awal + tombol + riwayat */
  const tutupCard=el('tutupKasir')?.closest('.card');
  if(tutupCard){
    tutupCard.classList.add('khusus-bos');
    const extra=document.createElement('div');
    extra.innerHTML=`<label for="modalAwal">Modal awal di laci (Rp)</label><input id="modalAwal" type="number" inputmode="numeric" placeholder="Contoh: 50000" oninput="render()">
      <div class="row"><button onclick="simpanTutupKasir()">Simpan tutup kasir</button><button class="alt" onclick="tutupKasirWA()">Kirim WA</button><button class="alt" onclick="tutupKasirCSV()">Unduh CSV</button><button class="alt" onclick="tutupKasirCetak()">Cetak</button></div>
      <h3>Riwayat tutup kasir</h3><div id="riwayatTutup"></div>`;
    tutupCard.appendChild(extra);
  }
  /* Kulakan: tombol CSV/cetak */
  const stokCard=el('stokMenipis')?.closest('.card');
  if(stokCard){
    const extra=document.createElement('div');extra.className='row';
    extra.innerHTML=`<button class="alt" onclick="kulakanCSV()">Unduh daftar kulakan CSV</button><button class="alt" onclick="kulakanCetak()">Cetak daftar kulakan</button>`;
    stokCard.appendChild(extra);
  }
  const formCard=el('judulFormBarang')?.closest('.card');if(formCard)formCard.classList.add('khusus-bos');
  const modalField=el('modalBarang')?.closest('.field');if(modalField)modalField.classList.add('khusus-bos');
}
/* pelTetap adalah select: sesuaikan simpan/edit */
const simpanPelangganAsli=window.simpanPelanggan;
window.simpanPelanggan=function(){
  const sel=el('pelTetap');const asli=sel.checked;sel.checked=sel.value==='1';
  simpanPelangganAsli();sel.checked=asli;if(el('pelNama').value==='')sel.value='';
};
const editPelangganAsli=window.editPelanggan;
window.editPelanggan=function(id){editPelangganAsli(id);const p=db.pelanggan.find(x=>x.id===id);if(p)el('pelTetap').value=p.tetap?'1':''};

/* ---------- Render tambahan ---------- */
function renderFitur(){
  pastikanFiturKasir();pasangUI();
  document.body.classList.toggle('mode-karyawan',!!karyawanAktif);
  const sel=el('pilihCabang');
  if(sel){sel.innerHTML=db.cabang.map(c=>`<option value="${esc(c.id)}" ${c.id===db.cabangAktif?'selected':''}>${esc(c.nama)}</option>`).join('')}
  const rincian=rincianDiskon();
  if(el('promoInfo'))el('promoInfo').textContent=rincian.ket.length?rincian.ket.join(' · '):'Belum ada diskon/promo di keranjang ini.';
  if(el('totalBelanja'))el('totalBelanja').textContent=rp(rincian.total);
  /* Kulakan dengan jumlah bisa diubah */
  if(el('stokMenipis')){
    const list=daftarKulakan();
    el('stokMenipis').innerHTML=list.length?list.map(x=>`<div class="item"><span>${esc(x.b.nama)}<br><span class="muted">sisa stok ${x.b.stok}</span></span><span><label for="kulakan-${x.b.id}" class="muted">Kulak</label> <input id="kulakan-${x.b.id}" type="number" inputmode="numeric" min="1" value="${x.qty}" style="width:76px;display:inline-block;padding:8px" onchange="ubahQtyKulakan(${x.b.id},this.value)"></span></div>`).join(''):'<p class="muted">Stok aman.</p>';
  }
  /* Tutup kasir riwayat + selisih dengan modal */
  if(el('riwayatTutup')){
    const t=hitungTutup();
    if(el('selisihLaci'))el('selisihLaci').textContent=t.fisik==null?'Isi modal awal dan uang di laci untuk melihat selisih.':'Seharusnya di laci '+rp(t.seharusnya)+' (modal '+rp(t.modal)+' + tunai '+rp(t.tunai)+' − pengeluaran '+rp(t.pengeluaran)+'), selisih '+rp(t.selisih)+'.';
    el('riwayatTutup').innerHTML=(db.tutupKasir||[]).slice(0,14).map(x=>`<div class="item"><span>${tglId(x.tanggal+'T00:00:00')}<br><span class="muted">tunai ${rp(x.tunai)} · QRIS ${rp(x.qris)} · utang baru ${rp(x.utangBaru)}</span></span><span><b>${rp(x.fisik)}</b><br><span class="muted">selisih ${rp(x.selisih)}</span></span></div>`).join('')||'<p class="muted">Belum ada tutup kasir tersimpan.</p>';
  }
  /* Promo */
  if(el('promoBarang'))el('promoBarang').innerHTML=db.barang.map(b=>`<option value="${b.id}">${esc(b.nama)}</option>`).join('')||'<option value="">Belum ada barang</option>';
  if(el('daftarPromo'))el('daftarPromo').innerHTML=(db.promo||[]).map(p=>{
    const b=db.barang.find(x=>x.id===p.barangId);
    const ket=p.jenis==='beli'?('Beli '+p.beli+' gratis '+p.gratis+(b?' '+b.nama:'')):p.jenis==='persen'?('Diskon '+p.nilai+'%'):('Potongan '+rp(p.nilai));
    return `<div class="item"><span><b>${esc(p.nama)}</b> ${p.aktif?'<span class="badge">aktif</span>':'<span class="warn">nonaktif</span>'}<br><span class="muted">${esc(ket)}</span></span><span><button class="alt" onclick="togglePromo(${p.id})">${p.aktif?'Nonaktifkan':'Aktifkan'}</button><button class="alt" onclick="hapusPromo(${p.id})">Hapus</button></span></div>`;
  }).join('')||'<p class="muted">Belum ada promo.</p>';
  /* Pelanggan + utang kaya */
  if(el('daftarPelanggan')){
    el('daftarPelanggan').innerHTML=(db.pelanggan||[]).map(p=>{
      const utang=db.utang.filter(u=>u.nama.toLowerCase()===p.nama.toLowerCase());
      const jumlah=utang.reduce((s,u)=>s+u.jumlah,0);
      const riwayat=db.riwayat.filter(x=>x.utang&&x.nama.toLowerCase()===p.nama.toLowerCase()).slice(0,3);
      return `<div class="item"><span><b>${esc(p.nama)}</b> ${p.tetap?'<span class="badge">pelanggan tetap'+(p.diskonTetap?' −'+p.diskonTetap+'%':'')+'</span>':''}<br><span class="muted">${esc(p.wa||'belum ada nomor WA')} · utang ${rp(jumlah)}${riwayat.length?'<br>Terakhir utang: '+riwayat.map(x=>tglId(x.waktu)+' '+rp(x.total)).join(', '):''}</span></span><span>${jumlah?`<button class="alt" onclick="ingatkanPelanggan('${esc(p.nama).replace(/'/g,'')}')">Ingatkan WA</button>`:''}<button class="alt" onclick="editPelanggan(${p.id})">Edit</button><button class="alt" onclick="hapusPelanggan(${p.id})">Hapus</button></span></div>`;
    }).join('')||'<p class="muted">Belum ada pelanggan tersimpan. Pelanggan otomatis tersimpan saat namanya diisi di keranjang.</p>';
  }
  const qu=(el('cariUtang')?.value||'').toLowerCase();
  if(el('daftarUtang'))el('daftarUtang').innerHTML=db.utang.filter(u=>u.nama.toLowerCase().includes(qu)).map(u=>{
    const lewat=u.jatuhTempo&&u.jatuhTempo<tanggalLokal();
    return `<div class="item"><span><b>${esc(u.nama)}</b> ${lewat?'<span class="warn">lewat jatuh tempo</span>':u.jatuhTempo?'<span class="badge">jatuh tempo '+tglId(u.jatuhTempo+'T00:00:00')+'</span>':'<span class="badge">'+esc(u.tanggal)+'</span>'}<br><span class="muted">${esc(u.isi)}</span></span><span><b>${rp(u.jumlah)}</b><br><button class="alt" onclick="ingatkanPelanggan('${esc(u.nama).replace(/'/g,'')}')">Ingatkan WA</button><button class="alt" onclick="bayarSebagian(${u.id})">Bayar sebagian</button><button class="alt" onclick="lunas(${u.id})">Lunas</button></span></div>`;
  }).join('')||'<p class="muted">Tidak ada utang tercatat.</p>';
  /* Laba */
  const stat=statistikBarang();
  const barisStat=(a,ket)=>a.length?a.map(x=>`<div class="item"><span>${esc(x.nama)}<br><span class="muted">${x.qty} terjual · omzet ${rp(x.omzet)}</span></span><b>${ket(x)}</b></div>`).join(''):'<p class="muted">Belum ada penjualan 30 hari terakhir.</p>';
  if(el('barangPalingUntung'))el('barangPalingUntung').innerHTML=barisStat([...stat].sort((a,b)=>b.laba-a.laba).slice(0,5),x=>'laba '+rp(x.laba));
  if(el('barangPalingLaris'))el('barangPalingLaris').innerHTML=barisStat([...stat].sort((a,b)=>b.qty-a.qty).slice(0,5),x=>x.qty+' terjual');
  if(el('labaTiapBarang'))el('labaTiapBarang').innerHTML=db.barang.map(b=>`<div class="item"><span>${esc(b.nama)}${b.barcode?'<br><span class="muted">barcode '+esc(b.barcode)+'</span>':''}</span><span class="muted">modal ${rp(b.modal||0)} · jual ${rp(b.harga)} · <b>laba ${rp(b.harga-(b.modal||0))}/pcs</b></span></div>`).join('')||'<p class="muted">Belum ada barang.</p>';
  /* Laporan cabang gabungan */
  if(el('laporanCabang')){
    snapshotCabang();
    let totalHari=0,totalBulan=0,totalUtang=0;
    const baris=db.cabang.map(c=>{
      const r=ringkasCabang(db.cabangData[c.id]||{});totalHari+=r.hari;totalBulan+=r.bulan;totalUtang+=r.utang;
      return `<div class="item"><span><b>${esc(c.nama)}</b>${c.id===db.cabangAktif?' <span class="badge">dipakai</span>':''}<br><span class="muted">${r.barang} barang · ${r.menipis} stok menipis · utang ${rp(r.utang)}</span></span><span>hari ini <b>${rp(r.hari)}</b><br><span class="muted">30 hari ${rp(r.bulan)}</span></span></div>`;
    }).join('');
    el('laporanCabang').innerHTML=baris+`<div class="item"><span><b>Gabungan semua cabang</b></span><span>hari ini <b>${rp(totalHari)}</b><br><span class="muted">30 hari ${rp(totalBulan)} · utang ${rp(totalUtang)}</span></span></div>`;
  }
  if(el('nomorBos')&&document.activeElement!==el('nomorBos'))el('nomorBos').value=db.nomorBos||'';
  if(el('pratinjauLaporanBos'))el('pratinjauLaporanBos').value=teksLaporanBos();
  /* Mode karyawan: sembunyikan aksi sensitif yang dirender ulang */
  if(karyawanAktif){
    document.querySelectorAll('#riwayat button').forEach(b=>b.style.display='none');
  }
}

/* ---------- Bungkus fungsi lama ---------- */
const renderAsli=render;
render=function(){renderAsli();renderFitur()};
const simpanAsli=simpan;
simpan=function(){snapshotCabang();simpanAsli()};
const terapkanAsli=terapkanModeKaryawan;
terapkanModeKaryawan=function(){terapkanAsli();document.body.classList.toggle('mode-karyawan',!!karyawanAktif);renderFitur()};
['hapusBarang','editBarang','batalTransaksi','resetData','hapusContoh','tambahBarang'].forEach(nama=>{
  const asli=window[nama];if(typeof asli!=='function')return;
  window[nama]=function(){if(karyawanAktif)return sewanAlert('Mode karyawan: hanya bisa jualan. Minta bos menonaktifkan mode karyawan dengan PIN untuk mengubah data.');return asli.apply(this,arguments)};
});
pastikanFiturKasir();pasangUI();render();
})();
