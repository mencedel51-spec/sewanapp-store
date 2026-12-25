/* SewanApp Store — mesin aplikasi umum: data, edit, rekap, CSV, WA, trial/sinkron.
   Dipakai halaman aplikasi yang konfigurasinya didefinisikan di APP_CONFIG. */
(function(){
const C=window.APP_CONFIG, KEY='sewanapp-'+C.slug+'-v1';
let db, editId=null;
try{db=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){db=null}
if(!db||!Array.isArray(db.items))db={items:(C.contoh||[]).map((x,i)=>Object.assign({id:i+1,contoh:true},x))};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rp=n=>'Rp'+Number(n||0).toLocaleString('id-ID');
const hariIni=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function nilai(item,f){ if(f.computed)return f.computed(item); return item[f.id]; }
function tampil(item,f){
 const v=nilai(item,f);
 if(v===''||v==null)return '';
 if(f.type==='money')return rp(v);
 if(f.type==='date'){const d=new Date(v+'T00:00:00');return isNaN(d)?v:d.toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'});}
 if(f.satuan)return v+' '+f.satuan;
 return v;
}
function simpan(){localStorage.setItem(KEY,JSON.stringify(db));render();if(window.SewanSync)SewanSync.push()}
/* Mode lihat saja (trial habis hari ke-8): tambah/edit/hapus/simpan diblokir
   dengan dialog. Detail, cari/saring, CSV, cetak, WA, dan Keluar tetap bisa. */
function bolehUbah(){
 if(window.SewanSync&&SewanSync.terkunci&&SewanSync.terkunci()){
  sewanAlert('Mode lihat saja — trial 7 hari sudah selesai.\n\nData tetap bisa dilihat, diunduh CSV, dicetak, dan dibagikan ke WhatsApp. Untuk menambah, mengubah, atau menghapus data, aktifkan Rp29.000/bulan lewat WhatsApp pemilik.');
  return false;
 }
 return true;
}
function bacaForm(){
 const item={};
 for(const f of C.fields){
  if(f.computed)continue;
  const el=document.getElementById('f-'+f.id);
  let v=el?el.value.trim():'';
  if(f.required&&!v){sewanAlert('Isi '+f.label.toLowerCase()+' dulu.');return null}
  if(f.type==='number'||f.type==='money'){v=v===''?0:Number(v);if(isNaN(v)||v<0){sewanAlert(f.label+' harus angka 0 atau lebih.');return null}}
  item[f.id]=v;
 }
 return item;
}
function kosongkanForm(){
 C.fields.forEach(f=>{const el=document.getElementById('f-'+f.id);if(!el)return;
  if(f.type==='date')el.value=hariIni();else if(f.type==='select')el.value=f.default||(f.options?f.options[0]:'');else el.value='';});
}
window.tambah=function(){
 if(!bolehUbah())return;
 const data=bacaForm();if(!data)return;
 if(editId!=null){
  const item=db.items.find(x=>x.id===editId);
  if(item){Object.assign(item,data);delete item.contoh;}
  editId=null;perbaruiTombolForm();
 }else{
  data.id=Date.now()+Math.floor(Math.random()*1000);
  db.items.unshift(data);
 }
 kosongkanForm();simpan();
};
window.editItem=function(id){
 if(!bolehUbah())return;
 const item=db.items.find(x=>x.id===id);if(!item)return;
 editId=id;
 C.fields.forEach(f=>{if(f.computed)return;const el=document.getElementById('f-'+f.id);if(el)el.value=item[f.id]??'';});
 perbaruiTombolForm();
 document.getElementById('formulir').scrollIntoView({behavior:'smooth',block:'start'});
};
window.batalEdit=function(){editId=null;kosongkanForm();perbaruiTombolForm()};
function perbaruiTombolForm(){
 const b=document.querySelector('button[onclick="tambah()"]');
 if(b)b.textContent=editId!=null?'Simpan perubahan':'Tambah';
 let batal=document.getElementById('batalEdit');
 if(editId!=null&&!batal&&b){batal=document.createElement('button');batal.id='batalEdit';batal.className='alt';
  batal.textContent='Batal edit';batal.onclick=window.batalEdit;b.after(batal);}
 if(editId==null&&batal)batal.remove();
}
window.ubah=function(id,field,value){
 if(!bolehUbah()){render();return;}
 const item=db.items.find(x=>x.id===id);if(!item)return;
 item[field]=value;delete item.contoh;simpan();
};
window.hapus=function(id){if(!bolehUbah())return;sewanConfirm('Hapus data ini?',()=>{db.items=db.items.filter(x=>x.id!==id);if(editId===id)window.batalEdit();simpan()})};
window.hapusContoh=function(){
 if(!bolehUbah())return;
 if(!db.items.some(x=>x.contoh)){sewanAlert('Data contoh sudah tidak ada.');return}
 sewanConfirm('Hapus data contoh saja? Data yang kamu isi sendiri tetap aman.',()=>{
  db.items=db.items.filter(x=>!x.contoh);simpan();})
};
window.resetData=function(){
 if(!bolehUbah())return;
 sewanConfirm('Hapus SEMUA data '+C.title+' di HP ini? Bila sudah login, data kosong ini juga tersinkron ke akunmu.',()=>{
  db={items:[]};editId=null;kosongkanForm();perbaruiTombolForm();simpan();})
};
function csvTeks(){
 const rows=[C.fields.map(f=>f.label)].concat(db.items.map(item=>C.fields.map(f=>{
  const v=nilai(item,f);return v==null?'':v;})));
 return '\ufeff'+rows.map(r=>r.map(x=>{
  let t=String(x).replace(/"/g,'""');
  if(/^[=+\-@]/.test(t))t="'"+t;
  return '"'+t+'"';}).join(';')).join('\n');
}
window.unduhCsv=function(){sewanUnduhCsv(csvTeks(),C.slug+'.csv','Rekap '+C.title)};
function ringkasanTeks(){
 const baris=['*'+C.title+' — SewanApp Store*','Total data: '+db.items.length];
 if(C.statusField){
  const f=C.fields.find(x=>x.id===C.statusField);
  (f.options||[]).forEach(o=>baris.push(o+': '+db.items.filter(x=>nilai(x,f)===o).length));
 }
 if(C.amountField){
  const f=C.fields.find(x=>x.id===C.amountField);
  baris.push((C.amountLabel||'Total')+': '+rp(db.items.reduce((s,x)=>s+Number(nilai(x,f)||0),0)));
 }
 baris.push('');
 db.items.slice(0,20).forEach(item=>{
  baris.push('- '+C.fields.map(f=>tampil(item,f)).filter(Boolean).join(' · '));
 });
 if(db.items.length>20)baris.push('…dan '+(db.items.length-20)+' data lain (unduh CSV untuk lengkapnya).');
 return baris.join('\n');
}
window.bagikanWa=function(){
 /* Tanpa nomor tujuan: api.whatsapp.com/send membuka pemilih kontak WA. */
 if(window.sewanBukaWa)sewanBukaWa('',ringkasanTeks());
 else window.open('https://api.whatsapp.com/send?text='+encodeURIComponent(ringkasanTeks()),'_blank');
};
window.ingatkanWa=function(id){
 const item=db.items.find(x=>x.id===id);if(!item)return;
 const waField=C.fields.find(f=>f.id==='wa'||f.id==='telepon');
 const nomor=waField?String(item[waField.id]||'').replace(/\D/g,''):'';
 const rincian=C.fields.filter(f=>f.id!=='wa').map(f=>tampil(item,f)).filter(Boolean).join(' · ');
 const salam={
  'arisan-warga':'Assalamualaikum, mengingatkan iuran arisan: ',
  'bank-sampah':'Assalamualaikum, catatan tabungan bank sampah Anda: ',
  'cctv-warga':'Laporan CCTV warga: ',
  'jadwal-pengajian':'Assalamualaikum, jadwal pengajian: ',
  'jadwal-ronda':'Assalamualaikum, mengingatkan jadwal ronda: ',
  'jasa-cuci-ac':'Halo, mengingatkan jadwal cuci AC: ',
  'lapor-lampu-jalan':'Laporan lampu jalan: ',
  'les-privat-jadwal':'Assalamualaikum, mengingatkan jadwal les: ',
  'pengumuman-rw':'Pengumuman RW: ',
  'posyandu-anak':'Assalamualaikum, catatan posyandu anak: ',
  'rekapku':'Halo, pesanan Anda tercatat: ',
  'toko-sembako-stok':'Daftar kulakan toko sembako: ',
  'warung-makan-menu':'Halo, pesanan Anda tercatat: '
 }[C.slug]||('Halo, ini pengingat dari '+C.title+': ');
 const teks=(C.waPesan?C.waPesan(item):salam+rincian);
 if(window.sewanBukaWa)sewanBukaWa(nomor,teks);
 else{const tujuan=nomor?(nomor.startsWith('0')?'62'+nomor.slice(1):nomor):'';
  window.open(tujuan?'https://wa.me/'+tujuan+'?text='+encodeURIComponent(teks)
                     :'https://api.whatsapp.com/send?text='+encodeURIComponent(teks),'_blank');}
};
window.tempelChat=function(){
 const t=document.getElementById('chatTempel');if(!t||!t.value.trim())return sewanAlert('Tempel chat pesanan dulu.');
 const teks=t.value;
 const totalMatch=teks.replace(/\./g,'').match(/(?:total|rp)\s*:?\s*(\d{4,})/i);
 const namaMatch=teks.match(/(?:nama|dari)\s*:?\s*([A-Za-z ]{2,30})/i);
 const set=(id,v)=>{const el=document.getElementById('f-'+id);if(el&&v)el.value=v};
 set('nama',namaMatch?namaMatch[1].trim():'');
 set('barang',teks.split('\n').map(s=>s.trim()).filter(s=>s&&!/^(assalamualaikum|halo|hai|nama|dari|total|rp)\b/i.test(s)).slice(0,3).join(', '));
 set('total',totalMatch?totalMatch[1]:'');
 sewanAlert('Formulir terisi dari chat. Periksa lagi sebelum menekan Tambah.');
};
function formHtml(){
 return C.fields.filter(f=>!f.computed).map(f=>{
  if(f.type==='select')return '<label>'+esc(f.label)+'</label><select id="f-'+f.id+'">'+
   f.options.map(o=>'<option'+(o===f.default?' selected':'')+'>'+esc(o)+'</option>').join('')+'</select>';
  const type=f.type==='date'?'date':(f.type==='number'||f.type==='money'?'number':'text');
  const val=f.type==='date'?' value="'+hariIni()+'"':'';
  return '<label>'+esc(f.label)+'</label><input id="f-'+f.id+'" type="'+type+'"'+val+
   (type==='number'?' min="0" step="any" inputmode="decimal"':'')+
   (f.id==='wa'||f.id==='telepon'?' inputmode="tel"':'')+
   ' placeholder="'+esc(f.placeholder||f.label)+'">';
 }).join('');
}
function peringatan(item){
 let out='';
 if(C.lowField){
  const stok=Number(item[C.lowField]||0), batas=C.lowLimit??5;
  if(stok<=0)out+=' <span class="badge habis">Habis</span>';
  else if(stok<=batas)out+=' <span class="badge warn">Stok menipis</span>';
 }
 if(C.dueField&&item[C.dueField]){
  const selisih=Math.round((new Date(item[C.dueField]+'T00:00:00')-new Date(hariIni()+'T00:00:00'))/86400000);
  if(selisih<0)out+=' <span class="badge habis">Lewat '+Math.abs(selisih)+' hari</span>';
  else if(selisih===0)out+=' <span class="badge warn">Hari ini</span>';
  else if(selisih<=7)out+=' <span class="badge warn">'+selisih+' hari lagi</span>';
 }
 return out;
}
function render(){
 const stats=document.getElementById('ringkasan');
 let kartu=[['Total data',db.items.length]];
 if(C.statusField){
  const f=C.fields.find(x=>x.id===C.statusField);
  (f.options||[]).forEach(o=>kartu.push([o,db.items.filter(x=>nilai(x,f)===o).length]));
 }
 if(C.amountField){
  const f=C.fields.find(x=>x.id===C.amountField);
  const asli=db.items.filter(x=>!x.contoh);
  kartu.push([(C.amountLabel||'Total'),rp(asli.reduce((s,x)=>s+Number(nilai(x,f)||0),0))]);
  const bayarF=C.fields.find(x=>x.id==='bayar');
  if(bayarF)kartu.push(['Sudah bayar',rp(asli.filter(x=>x.bayar==='Sudah bayar').reduce((s,x)=>s+Number(nilai(x,f)||0),0))]);
 }
 if(C.lowField)kartu.push(['Menipis/habis',db.items.filter(x=>Number(x[C.lowField]||0)<=(C.lowLimit??5)).length]);
 stats.innerHTML=kartu.map(x=>'<div class="stat"><b>'+esc(x[1])+'</b>'+esc(x[0])+'</div>').join('');
 const q=(document.getElementById('cari').value||'').trim().toLowerCase();
 const saring=document.getElementById('saring').value;
 const sortirEl=document.getElementById('sortir');
 const sortir=sortirEl?sortirEl.value:'terbaru';
 let list=db.items.filter(item=>{
  if(saring&&C.statusField){const sf=C.fields.find(x=>x.id===C.statusField);if(nilai(item,sf)!==saring)return false;}
  if(!q)return true;
  return C.fields.some(f=>String(tampil(item,f)).toLowerCase().includes(q));
 });
 if(sortir==='terlama')list=[...list].reverse();
 if(sortir==='nama')list=[...list].sort((a,b)=>String(tampil(a,C.fields[0])).localeCompare(String(tampil(b,C.fields[0])),'id'));
 if(sortir==='tanggal'&&C.dateField)list=[...list].sort((a,b)=>String(a[C.dateField]||'9999').localeCompare(String(b[C.dateField]||'9999')));
 const adaWa=C.fields.some(f=>f.id==='wa'||f.id==='telepon');
 document.getElementById('daftar').innerHTML=list.map(item=>{
  const judul=tampil(item,C.fields[0]);
  const baris=C.fields.slice(1).map(f=>{
   if(f.type==='select'&&!f.computed){
    return '<label>'+esc(f.label)+'</label><select onchange="ubah('+item.id+',\''+f.id+'\',this.value)">'+
     f.options.map(o=>'<option'+(o===item[f.id]?' selected':'')+'>'+esc(o)+'</option>').join('')+'</select>';
   }
   const v=tampil(item,f);if(v==='')return '';
   return '<div class="muted">'+esc(f.label)+': <b>'+esc(v)+'</b></div>';
  }).join('');
  let media='';
  if(C.mediaField&&item[C.mediaField]){
   const u=String(item[C.mediaField]);
   if(/^https?:\/\//i.test(u))media='<img src="'+esc(u)+'" alt="Kamera" style="width:100%;border-radius:10px;margin:6px 0" onerror="this.style.display=\'none\'">';
  }
  return '<div class="item"><b>'+esc(judul)+'</b>'+(item.contoh?' <span class="badge warn">Contoh</span>':'')+peringatan(item)+media+baris+
   '<div class="row"><button class="alt" onclick="editItem('+item.id+')">Edit</button>'+
   (adaWa||C.waPesan?'<button class="alt" onclick="ingatkanWa('+item.id+')">'+esc(C.waLabel||'Kirim WA')+'</button>':'')+
   '<button class="alt" onclick="hapus('+item.id+')">Hapus</button></div></div>';
 }).join('')||'<p class="muted">Tidak ada data yang cocok.</p>';
}
document.getElementById('formulir').innerHTML=formHtml();
if(C.statusField){
 const f=C.fields.find(x=>x.id===C.statusField);
 document.getElementById('saring').innerHTML='<option value="">Semua status</option>'+
  (f.options||[]).map(o=>'<option>'+esc(o)+'</option>').join('');
}
/* tombol wajib di kartu Daftar: sortir, bagikan WA, cetak, hapus contoh */
(function(){
 const saring=document.getElementById('saring');
 if(saring&&!document.getElementById('sortir')){
  const sel=document.createElement('select');sel.id='sortir';
  sel.innerHTML='<option value="terbaru">Terbaru dulu</option><option value="terlama">Terlama dulu</option>'+
   '<option value="nama">Nama A–Z</option>'+(C.dateField?'<option value="tanggal">Tanggal terdekat</option>':'');
  sel.onchange=render;saring.after(sel);
 }
 const csvBtn=document.querySelector('button[onclick="unduhCsv()"]');
 if(csvBtn&&!document.getElementById('bagikanWaBtn')){
  const wa=document.createElement('button');wa.id='bagikanWaBtn';wa.className='alt';
  wa.textContent='Bagikan rekap WA';wa.onclick=window.bagikanWa;csvBtn.after(wa);
  const cetak=document.createElement('button');cetak.className='alt';
  cetak.textContent='Cetak rekap';cetak.onclick=()=>sewanCetak();wa.after(cetak);
 }
 const resetBtn=document.querySelector('button[onclick="resetData()"]');
 if(resetBtn&&!document.getElementById('hapusContohBtn')){
  const hc=document.createElement('button');hc.id='hapusContohBtn';hc.className='alt';
  hc.textContent='Hapus data contoh saja';hc.onclick=window.hapusContoh;resetBtn.before(hc);
 }
})();
render();
window.__sewanApp={get db(){return db},set db(v){db=v;render()},render:render,KEY:KEY};
})();
