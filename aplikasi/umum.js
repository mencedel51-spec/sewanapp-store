/* SewanApp Store — mesin aplikasi umum: data, rekap, CSV, trial/sinkron.
   Dipakai halaman aplikasi yang konfigurasinya didefinisikan di APP_CONFIG. */
(function(){
const C=window.APP_CONFIG, KEY='sewanapp-'+C.slug+'-v1';
let db;
try{db=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){db=null}
if(!db||!Array.isArray(db.items))db={items:(C.contoh||[]).map((x,i)=>Object.assign({id:i+1},x))};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rp=n=>'Rp'+Number(n||0).toLocaleString('id-ID');
function nilai(item,f){
 if(f.computed)return f.computed(item);
 return item[f.id];
}
function tampil(item,f){
 const v=nilai(item,f);
 if(v===''||v==null)return '';
 if(f.type==='money')return rp(v);
 if(f.type==='date')return new Date(v+'T00:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'});
 if(f.satuan)return v+' '+f.satuan;
 return v;
}
function simpan(){localStorage.setItem(KEY,JSON.stringify(db));render();if(window.SewanSync)SewanSync.push()}
window.tambah=function(){
 const item={id:Date.now()+Math.floor(Math.random()*1000)};
 for(const f of C.fields){
  if(f.computed)continue;
  const el=document.getElementById('f-'+f.id);
  let v=el?el.value.trim():'';
  if(f.required&&!v)return alert('Isi '+f.label.toLowerCase()+' dulu.');
  if(f.type==='number'||f.type==='money')v=v===''?0:Number(v);
  item[f.id]=v;
 }
 db.items.unshift(item);
 C.fields.forEach(f=>{const el=document.getElementById('f-'+f.id);if(el&&f.type!=='select')el.value=''});
 simpan();
};
window.ubah=function(id,field,value){
 const item=db.items.find(x=>x.id===id);if(!item)return;
 item[field]=value;simpan();
};
window.hapus=function(id){if(confirm('Hapus data ini?')){db.items=db.items.filter(x=>x.id!==id);simpan()}};
window.resetData=function(){if(confirm('Hapus semua data '+C.title+' di HP ini?')){localStorage.removeItem(KEY);location.reload()}};
window.unduhCsv=function(){
 const rows=[C.fields.map(f=>f.label)].concat(db.items.map(item=>C.fields.map(f=>tampil(item,f))));
 const csv=rows.map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')).join('\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
 a.download=C.slug+'.csv';a.click();URL.revokeObjectURL(a.href);
};
window.tempelChat=function(){
 const t=document.getElementById('chatTempel');if(!t||!t.value.trim())return alert('Tempel chat pesanan dulu.');
 const teks=t.value;
 const totalMatch=teks.replace(/\./g,'').match(/(?:total|rp)\s*:?\s*(\d{4,})/i);
 const namaMatch=teks.match(/(?:nama|dari)\s*:?\s*([A-Za-z ]{2,30})/i);
 const set=(id,v)=>{const el=document.getElementById('f-'+id);if(el&&v)el.value=v};
 set('nama',namaMatch?namaMatch[1].trim():'');
 set('barang',teks.split('\n').filter(s=>s.trim()).slice(0,3).join(', '));
 set('total',totalMatch?totalMatch[1]:'');
 alert('Formulir terisi dari chat. Periksa lagi sebelum menekan Tambah.');
};
function formHtml(){
 return C.fields.filter(f=>!f.computed).map(f=>{
  if(f.type==='select')return '<label>'+esc(f.label)+'</label><select id="f-'+f.id+'">'+
   f.options.map(o=>'<option'+(o===f.default?' selected':'')+'>'+esc(o)+'</option>').join('')+'</select>';
  const type=f.type==='date'?'date':(f.type==='number'||f.type==='money'?'number':'text');
  return '<label>'+esc(f.label)+'</label><input id="f-'+f.id+'" type="'+type+'"'+
   (type==='number'?' min="0" inputmode="numeric"':'')+' placeholder="'+esc(f.placeholder||f.label)+'">';
 }).join('');
}
function render(){
 const stats=document.getElementById('ringkasan');
 let kartu=[['Total data',db.items.length]];
 if(C.statusField){
  const f=C.fields.find(x=>x.id===C.statusField);
  (f.options||[]).slice(0,3).forEach(o=>kartu.push([o,db.items.filter(x=>x[C.statusField]===o).length]));
 }
 if(C.amountField){
  const f=C.fields.find(x=>x.id===C.amountField);
  kartu.push([(C.amountLabel||'Total'),rp(db.items.reduce((s,x)=>s+Number(nilai(x,f)||0),0))]);
 }
 stats.innerHTML=kartu.map(x=>'<div class="stat"><b>'+esc(x[1])+'</b>'+esc(x[0])+'</div>').join('');
 const q=(document.getElementById('cari').value||'').trim().toLowerCase();
 const saring=document.getElementById('saring').value;
 const list=db.items.filter(item=>{
  if(saring&&C.statusField&&item[C.statusField]!==saring)return false;
  if(!q)return true;
  return C.fields.some(f=>String(tampil(item,f)).toLowerCase().includes(q));
 });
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
  return '<div class="item"><b>'+esc(judul)+'</b>'+media+baris+
   '<button class="alt" onclick="hapus('+item.id+')">Hapus</button></div>';
 }).join('')||'<p class="muted">Tidak ada data yang cocok.</p>';
}
document.getElementById('formulir').innerHTML=formHtml();
if(C.statusField){
 const f=C.fields.find(x=>x.id===C.statusField);
 document.getElementById('saring').innerHTML='<option value="">Semua status</option>'+
  (f.options||[]).map(o=>'<option>'+esc(o)+'</option>').join('');
}
render();
window.__sewanApp={get db(){return db},set db(v){db=v},render:render,KEY:KEY};
})();
