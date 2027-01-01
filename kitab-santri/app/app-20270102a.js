
// ===== Gerbang serial key (offline) — tidak berubah =====
const _s=['kitab','santri','klasik','2026','ruang','baca','baru'].join('-');
const B32='ABCDEFGHJKMNPQRSTVWXYZ23456789';
function hashStr(str,seed){let h1=0x811c9dc5^seed,h2=0x01000193^seed;
 for(let r=0;r<4;r++){for(let i=0;i<str.length;i++){const c=str.charCodeAt(i);
  h1=Math.imul(h1^c,0x01000193)>>>0;h2=Math.imul(h2^(c+r),0x85ebca6b)>>>0;
  h2=(h2^(h2>>>13))>>>0;h1=(h1^(h1>>>15))>>>0;}}
 return [h1,h2];}
function toB32(nums,n){let out='',x=nums[0],y=nums[1];
 for(let i=0;i<n;i++){out+=B32[((x^y)>>>0)%30];x=Math.imul(x,31)+i;y=(y>>>5)^Math.imul(y,17);}return out;}
function checksum(payload){return toB32(hashStr(_s+'|'+payload,7),8);}
const LS={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},
 set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
// ===== Kamus kecil jujur (kata yang muncul di kitab) =====
const DICT={'المِيَاهِ':'air','المَاءَ':'air','الْوُضُوءُ':'wudhu','النِّيَّةُ':'niat','الصَّلَاةَ':'shalat',
'الزَّكَاةُ':'zakat','الصَّوَمَ':'puasa','الْحَجْ':'haji','الإِسْلَامُ':'Islam','الإِيْمَانُ':'iman',
'اللَّهُ':'Allah','مُحَمَّدَ':'Muhammad','رَسُولَ':'rasul/utusan','الْعِلَمُ':'ilmu','الْكَلَامُ':'kalam (ucapan tersusun)',
'الإِسْمَ':'isim (kata benda)','الْفِعْلَ':'fi’il (kata kerja)','الْحَرْفَ':'huruf','الأَعْمَالِ':'amal perbuatan',
'النَّوَمَ':'tidur','الْفَجْرَ':'fajar','القَلْبَ':'hati','اللِّسَانُ':'lisan','ذَكَرَ':'dzikir/mengingat',
'الوَجْهُ':'wajah','أَلْيَدِينُ':'kedua tangan','الرَّأْسِ':'kepala','الرَّجْلِيْنَ':'kedua kaki','التَّرْتِيبُ':'tertib/berurutan',
'الْمَلَائِكَةُ':'para malaikat','الْكُتْبَ':'kitab-kitab','الرَّسُلَ':'para rasul','الْقَدْرَ':'takdir',
'الخَيْرُ':'kebaikan','الشَّرْ':'keburukan','السَّمَاءُ':'langit/hujan','الْبَحْرَ':'laut','النَّهْرَ':'sungai',
'البئر':'sumur','الْعَيْنَ':'mata air','الثَّلْجَ':'salju','الْبَرْدَ':'embun/es','الْحَمْدُ':'segala puji',
'رَبَّ':'Tuhan/Pemelihara','الْعَالِمِينَ':'seluruh alam','الرَّحْمَنَ':'Yang Maha Pengasih',
'الرَّحِيمُ':'Yang Maha Penyayang','أَحْدَ':'Esa/satu','الصَّمَدُ':'tempat meminta segala sesuatu',
'الإِخْلَاصُ':'keikhlasan','الصَّبْرَ':'sabar','النِّعْمَةَ':'nikmat','الْمُؤْمِنَ':'orang mukmin',
'الأَخْ':'saudara','نَفْسَهُ':'dirinya sendiri','التَّنْوِينُ':'tanwin','الخَفْضَ':'khafadh (kasrah/jarr)'};
const stripAr=s=>String(s).replace(/[\u064B-\u065F\u0670\u0640]/g,'')
 .replace(/[أَاا]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
// ===== State =====
let BOOKS=[],view='home',cat='Semua',q='',curBook=null,curCh=0,focusMode=false;
let authorFilter='',readShown=40,readKey='',deepRes=null,deepQ='',deepBusy=false;
let mode=LS.get('mahdi_mode','both');
if(!['ar','both','tr'].includes(mode))mode='both';
let arSize=Math.min(44,Math.max(20,+LS.get('mahdi_arsize',26)||26));
let trSize=Math.min(26,Math.max(13,+LS.get('mahdi_trsize',17)||17));
let theme=LS.get('mahdi_theme','light');           // auto|light|sepia|dark
if(!['auto','light','sepia','dark'].includes(theme))theme='light';
if(!LS.get('mahdi_tema_4d',false)){theme='light';LS.set('mahdi_theme','light');LS.set('mahdi_tema_4d',true);}
let beginner=!!LS.get('mahdi_beginner',false);
let searchQ='',qaQ='',cmpA=null,cmpB=null,ttsOn=false;
let sortBy='judul',onlyTr=false,cols=2,searchTab='isi',findQ='';
let arFont=LS.get('mahdi_arfont','amiri');           // amiri|serif|sans
let lineH=+LS.get('mahdi_lineh',2.25)||2.25;
let harakat=LS.get('mahdi_harakat',true)!==false;
// Sembunyikan harakat berlaku untuk SEMUA teks Arab yang tampil (isi bacaan,
// judul bab, pilihan lompat ke bab, judul Arab kitab di sampul/katalog/halaman
// kitab/info, daftar isi, kuis, doa, dzikir, kutipan, dll), bukan hanya isi bab.
const HARAKAT_RE=/[\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E4\u06E7\u06E8\u06EA-\u06ED]/g;
const stripHarakat=s=>String(s).replace(HARAKAT_RE,'');
const arDisp=s=>harakat?String(s):stripHarakat(s);
function applyHarakatDom(root){
 if(harakat||!root||root.nodeType!==1)return;
 const skip=p=>!p||/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName);
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{
  acceptNode:n=>skip(n.parentElement)?NodeFilter.FILTER_REJECT:
   (/[\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E4\u06E7\u06E8\u06EA-\u06ED]/.test(n.nodeValue)
    ?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT)});
 const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
 nodes.forEach(n=>{n.nodeValue=stripHarakat(n.nodeValue);});
 root.querySelectorAll('[placeholder],[title],[aria-label]').forEach(el=>{
  ['placeholder','title','aria-label'].forEach(a=>{
   const v=el.getAttribute(a);if(v)el.setAttribute(a,stripHarakat(v));});});
}
let _harakatObs=null;
function watchHarakatDom(){
 if(harakat||_harakatObs||!document.body)return;
 _harakatObs=new MutationObserver(ms=>{
  if(harakat)return;
  ms.forEach(m=>{
   m.addedNodes.forEach(n=>{
    if(n.nodeType===3){const p=n.parentElement;
     if(p&&!/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName))
      n.nodeValue=stripHarakat(n.nodeValue);}
    else if(n.nodeType===1)applyHarakatDom(n);});
   if(m.type==='characterData'){
    const p=m.target.parentElement;
    if(p&&!/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName)){
     const v=stripHarakat(m.target.nodeValue);
     if(v!==m.target.nodeValue)m.target.nodeValue=v;}}
  });});
 _harakatObs.observe(document.body,{childList:true,subtree:true,characterData:true});
 applyHarakatDom(document.body);
}
let tourStep=0;
const LEARNING=['rukun-islam','arbain-nawawi-lengkap','muqaddimah-hadramiyyah','wirid-pembuka-rezeki','kisah-orang-orang-cerdas','rahasia-jiwa','qatr-nada','ianatut-tholibin-jilid-1'];
const hasTr=b=>b.hasTr!==undefined?b.hasTr:b.chapters.some(c=>(c.translation&&c.translation.trim())||(c.blocks&&c.blocks.some(u=>u.t&&u.t.trim())));
function relatedBooks(b,n){const same=BOOKS.filter(x=>x.id!==b.id&&x.category===b.category);
 const rest=BOOKS.filter(x=>x.id!==b.id&&!same.includes(x));
 return [...same,...rest].slice(0,n||3);}
function appStats(){const cats=new Set(BOOKS.map(b=>b.category));
 const auth=new Set();BOOKS.forEach(b=>authorsOf(b).forEach(a=>auth.add(a)));
 const ch=BOOKS.reduce((s,b)=>s+b.chapters.length,0);
 const words=BOOKS.reduce((s,b)=>s+wordCount(b),0);
 return {books:BOOKS.length,chapters:ch,cats:cats.size,authors:auth.size,words};}
function greeting(){const h=new Date().getHours();
 return h<4?'Selamat malam':h<10?'Selamat pagi':h<15?'Selamat siang':h<19?'Selamat sore':'Selamat malam';}
let wakeLock=null;
const BASIC=['rukun-islam','arbain-nawawi-lengkap','muqaddimah-hadramiyyah','wirid-pembuka-rezeki'];
const TERJEMAHAN_SAJA=['rahasia-jiwa','tanda-tanda-kiamat','tangga-menuju-kedekatan','tangga-para-penempuh','antara-zakat-dan-sedekah','karakteristik-golongan-selamat','kisah-orang-orang-cerdas','hukum-hukum-seputar-wanita','catatan-riwayat-orang-dungu'];
const CATATAN_TERJEMAHAN_SAJA='Kitab ini hanya berisi terjemahan Indonesia. Teks Arab yang tampil adalah kutipan ayat/hadits yang memang ada. Bila tidak ada teks Arab di atas terjemahan, paragraf itu memang tidak ada teks Arabnya.';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const app=document.getElementById('app');
const byId=id=>BOOKS.find(b=>b.id===id);
const authorsOf=b=>b.authors&&b.authors.length?b.authors:[b.author];
function authorList(){const m=new Map();BOOKS.forEach(b=>authorsOf(b).forEach(a=>m.set(a,(m.get(a)||0)+1)));
 return [...m.entries()].sort((x,y)=>y[1]-x[1]||x[0].localeCompare(y[0],'id'));}
function setAuthorByIdx(i){const a=authorList()[i];authorFilter=a?a[0]:'';cat='Semua';renderHome();
 const el=document.getElementById('katalog');if(el)el.scrollIntoView();}
function clearAuthor(){authorFilter='';renderHome();
 const el=document.getElementById('katalog');if(el)el.scrollIntoView();}

// ===== 1.9.0: kolom membungkus + kata kunci penting =====
function autoGrow(el){if(!el)return;el.style.height='auto';
 const max=el.classList.contains('tjbox')?220:190;
 el.style.height=Math.min(Math.max(el.scrollHeight,48),max)+'px';
 el.style.overflowY=el.scrollHeight>max?'auto':'hidden';}
function growAll(){document.querySelectorAll('textarea.wrapbox,textarea.kasussearch,textarea.tjbox')
 .forEach(autoGrow);}
const SEARCH_STOP=new Set(('apa apakah bagaimana kenapa mengapa siapa kapan dimana bolehkah boleh sahkah sah '+
 'hukum hukumnya menurut islam agama saya aku kami kita dia ia mereka orang seseorang ketika saat lalu '+
 'kemudian dan atau yang di ke dari untuk dengan tanpa pada dalam itu ini tersebut ada adalah jika kalau '+
 'bila haruskah tidakkah tentang tolong jelaskan ceritakan maksud arti artinya pengertian definisi contoh '+
 'kasus pertanyaan jawaban rujukan kitab ustadz ustad kyai pak bu kak bang mohon minta ingin mau pengen '+
 'kemarin tadi sekarang nanti teman sahabat bertanya menanyakan ditanya katanya kata bilang misalnya '+
 'seperti juga sudah belum masih sangat sekali banget dong ya kan nih tuh sih lah kok').split(' '));
const SEARCH_SYN={sholat:'shalat',solat:'shalat',salat:'shalat',wudu:'wudhu',berwudhu:'wudhu',
 wudlhu:'wudhu',tayammum:'tayamum',dzuhur:'zhuhur',zuhur:'zhuhur',asar:'ashar',magrib:'maghrib',
 jumah:'jumat',ramadan:'ramadhan',romadhon:'ramadhan',sawm:'puasa',zakah:'zakat',pipis:'kencing',
 isteri:'istri',bersentuhan:'sentuh',menyentuh:'sentuh',sentuhan:'sentuh',keraguan:'ragu',
 membatalkan:'batal',batalkan:'batal',batalkah:'batal',tunai:'uang',tahiyat:'tasyahud',
 tahiyyat:'tasyahud',mengusap:'usap',diusap:'usap',berpuasa:'puasa',berzakat:'zakat',
 bersuci:'suci',mensucikan:'suci',menyucikan:'suci',najisnya:'najis'};
const SEARCH_ROOTS=['wudhu','shalat','puasa','zakat','najis','tayamum','tasyahud','istri','suami',
 'kencing','bayi','makan','minum','lupa','ragu','sentuh','kulit','kepala','usap','fitrah','uang',
 'beras','tidur','bangun','adab','inna','isim','fiil','nahwu','shorof','taharah','thaharah'];
function searchStem(t){
 if(SEARCH_SYN[t])return SEARCH_SYN[t];
 let x=t.replace(/(nya|lah|kah|ku|mu)$/,'');
 if(x.length>=6)x=x.replace(/^(ber|ter|mem|men|meng|meny|me|di|ke|se|pe)/,'');
 if(x.length>=6)x=x.replace(/(kan|an|i)$/,'');
 return SEARCH_SYN[x]||x;}
function searchTokens(s){
 const raw=String(s||'').toLowerCase().replace(/[’']/g,"'")
  .replace(/([a-z])\1{2,}/g,'$1$1')
  .replace(/[^a-z0-9'\u0600-\u06ff\s-]/g,' ').split(/[\s-]+/).filter(Boolean);
 const out=[];
 raw.forEach(t=>{
  if(t.length>8)SEARCH_ROOTS.forEach(r=>{if(t.includes(r)&&!out.includes(r))out.push(r);});
  const x=searchStem(t);
  if(x.length>2&&!SEARCH_STOP.has(x)&&!out.includes(x))out.push(x);});
 return out;}
function tokenHit(tok,hayTokens,hayText){
 if(hayTokens.has(tok))return 1;
 if(hayText&&hayText.includes(tok))return .8;
 if(tok.length>=4){for(const h of hayTokens){
  if(h.length>=4&&(h.startsWith(tok)||tok.startsWith(h)))return .65;}}
 return 0;}

function applyTheme(){const r=document.documentElement;
 if(theme==='auto')r.removeAttribute('data-theme');else r.setAttribute('data-theme',theme);
 document.body.classList.toggle('beginner',beginner);}
function toast(msg){const t=document.createElement('div');t.className='toast';t.textContent=msg;
 document.body.appendChild(t);setTimeout(()=>t.remove(),2600);}
function unlocked(){return true}
function bookBytes(b){return b.bytes||new Blob([JSON.stringify(b)]).size}
function fmtKB(n){return n<1024?n.toLocaleString('id-ID')+' byte':(n/1024).toLocaleString('id-ID',{maximumFractionDigits:1})+' KB'}
function doneOf(id){return LS.get('mahdi_done',{})[id]||[]}
function isDone(id,ch){return doneOf(id).includes(ch)}
function bookLast(id){const m=LS.get('mahdi_booklast',{});return (id in m)?m[id]:null}

function wordCount(b){if(b.words)return b.words;let n=0;b.chapters.forEach(c=>{const tx=c.blocks?c.blocks.map(u=>(u.a||'')+' '+(u.t||'')).join(' '):((c.arabic||'')+' '+(c.translation||''));n+=tx.split(/\s+/).filter(Boolean).length});return n}
function readMinutes(b){return Math.max(1,Math.round(wordCount(b)/200))}
async function applyWakeLock(){const on=!!LS.get('mahdi_wakelock',false);
 try{if(on&&'wakeLock' in navigator){if(!wakeLock)wakeLock=await navigator.wakeLock.request('screen');}
  else if(wakeLock){await wakeLock.release();wakeLock=null;}}catch(e){}}
async function toggleWakeLock(i){const on=!LS.get('mahdi_wakelock',false);
 LS.set('mahdi_wakelock',on);
 if(on&&!('wakeLock' in navigator)){toast('Layar tetap menyala tidak didukung perangkat ini');}
 else toast(on?'Layar tetap menyala saat membaca':'Layar kembali normal');
 await applyWakeLock();openChapter(i);}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')applyWakeLock();});
function exportBookList(){const lines=['DAFTAR KITAB — KITAB SANTRI',
 BOOKS.length+' kitab di aplikasi (termasuk kitab lengkap, teks lengkap sumber terbuka, dan terjemahan pokok isi).',''];
 BOOKS.forEach((b,i)=>{lines.push((i+1)+'. '+b.title+' ('+b.arabicTitle+')');
  lines.push('   Pengarang: '+b.author+' · Kategori: '+b.category);
  lines.push('   '+b.chapters.length+' bab '+(b.pokokIsi?'terjemahan pokok isi':'teks lengkap')+' · ±'+wordCount(b).toLocaleString('id-ID')+' kata · ±'+readMinutes(b)+' menit baca · '+fmtKB(bookBytes(b))+' tersimpan di HP');
  b.chapters.forEach((c,j)=>lines.push('   Bab '+(j+1)+': '+c.title));lines.push('');});
 const txt=lines.join('\n');
 if(window.KitabSantriAndroid&&KitabSantriAndroid.saveTextFile){KitabSantriAndroid.saveTextFile('daftar-kitab-mahdi.txt',txt);toast('Daftar kitab disimpan ke folder Download');return;}
 const blob=new Blob([txt],{type:'text/plain'});try{if(window.KitabSantriAndroid&&KitabSantriAndroid.shareText){KitabSantriAndroid.shareText('Update KITAB SANTRI','Download update KITAB SANTRI: '+u);return;}}catch(e){}const a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download='daftar-kitab-mahdi.txt';a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('Daftar kitab diekspor');}
function renderStats(){view='stats';
 const hist=LS.get('mahdi_history',[]),notes=LS.get('mahdi_notes',[]),bm=LS.get('mahdi_bookmarks',[]);
 let doneTotal=0,booksDone=0,totalCh=0;
 BOOKS.forEach(b=>{const d=doneOf(b.id).length;doneTotal+=d;totalCh+=b.chapters.length;
  if(d>=b.chapters.length)booksDone++;});
 const days=new Set(hist.map(h=>new Date(h.ts).toDateString())).size;
 const last=hist[0],lb=last&&byId(last.book);
 const stat=(n,t)=>`<div class="stat"><b>${n}</b><span>${t}</span></div>`;
 app.innerHTML=header()+`<main><button class="back" onclick="renderMore()">← Lainnya</button>
 <h2>Statistik Bacaan</h2>
 <div class="stats">
 ${stat(doneTotal+'/'+totalCh,'bab selesai dibaca')}
 ${stat(booksDone,'kitab selesai dibaca')}
 ${stat(days,'hari pernah membaca')}
 ${stat(hist.length,'kali membuka bab')}
 ${stat(bm.length,'bookmark tersimpan')}
 ${stat(notes.length,'catatan & sorotan')}
 </div>
 ${lb?`<div class="panel"><b>Bacaan terakhir</b><div class="meta">${esc(lb.title)} · ${esc(lb.chapters[last.ch].title)} · ${new Date(last.ts).toLocaleString('id-ID',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}</div>
 <button class="btn" style="margin-top:10px" onclick="curBook=byId('${lb.id}');openChapter(${last.ch})">Lanjutkan Membaca</button></div>`
 :'<div class="empty">Belum ada bacaan.<br>Statistik terisi setelah Anda mulai membaca.<button class="btn" onclick="renderHome()">Ke Perpustakaan</button></div>'}
 <div class="panel"><b>Isi aplikasi (data nyata, konsisten)</b>
 <div class="kv"><span>Kitab lengkap</span><span>${appStats().books} kitab</span></div>
 <div class="kv"><span>Bab lengkap</span><span>${appStats().chapters} bab</span></div>
 <div class="kv"><span>Kategori ilmu</span><span>${appStats().cats} kategori</span></div>
 <div class="kv"><span>Pengarang</span><span>${appStats().authors} pengarang</span></div>
 <div class="kv"><span>Total kata</span><span>±${appStats().words.toLocaleString('id-ID')} kata Arab+terjemahan</span></div>
 <p class="small">Statistik isi dihitung langsung dari data kitab di aplikasi, jadi selalu sama setiap dibuka.</p></div>
 <button class="btn btn2" onclick="renderHistory()">Lihat Riwayat & Target Khatam</button>
 </main>`+nav();window.scrollTo(0,0);}

// ===== Kerangka =====
function nav(){const on=v=>view===v?'on':'';
 return `<nav>
 <button class="${['home','book','read','info'].includes(view)?'on':''}" onclick="renderHome();window.scrollTo(0,0)"><span class="ic">▦</span>Kitab</button>
 <button class="${['search','qa'].includes(view)?'on':''}" onclick="renderSearch()"><span class="ic">⌕</span>Cari</button>
 <button class="${on('notes')}" onclick="renderNotes()"><span class="ic">✎</span>Catatan</button>
 <button class="${['more','bm','last','history','class','cert','compare','store','stats','quiz','quizplay','quizresult','nahwu','haid','kasus','unduhan','tanya','mantiq','prayer','hijri','qibla','tasbih','doa','ramadan'].includes(view)?'on':''}" onclick="renderMore()"><span class="ic">☰</span>Lainnya</button></nav>`}
function header(){if(typeof view!=='undefined'&&view!=='nahwu')document.body.classList.remove('ks-hide-fab');return `<header><div class="logo"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 13c-3.2-2.6-7.4-3.8-12-3.6v25c4.6-.2 8.8 1 12 3.6 3.2-2.6 7.4-3.8 12-3.6v-25c-4.6-.2-8.8 1-12 3.6z" fill="#F7EFD2"/><path d="M24 13v25" stroke="#0B5D46" stroke-width="2.4"/><path d="M16 17.5c2-.1 3.9.3 5.6 1.2M16 23c2-.1 3.9.3 5.6 1.2M32 17.5c-2-.1-3.9.3-5.6 1.2M32 23c-2-.1-3.9.3-5.6 1.2" stroke="#0B5D46" stroke-width="1.7" fill="none" stroke-linecap="round"/><path d="M24 2.5l1.5 3.4 3.7.4-2.8 2.5.8 3.6L24 10.6l-3.2 1.8.8-3.6-2.8-2.5 3.7-.4z" fill="#D9B44A"/></svg></div><div>
 <h1>KITAB <span>SANTRI</span></h1>
 <div class="sub">Kitab klasik Arab & terjemahan Indonesia.</div></div></header>`}
function scheduleBanner(){const s=LS.get('mahdi_schedule',null);if(!s||!s.time)return;
 const now=new Date(),[h,m]=s.time.split(':').map(Number);
 const due=new Date(now);due.setHours(h,m,0,0);
 const today=now.toISOString().slice(0,10);
 if(now>=due&&LS.get('mahdi_sched_shown','')!==today){
  LS.set('mahdi_sched_shown',today);
  const b=s.book?byId(s.book):null;
  toast('Waktunya ngaji'+(b?': '+b.title:'')+' ('+s.time+')');}}
// ===== Perpustakaan =====
function covClass(b){return 'cov'+(Math.max(0,BOOKS.indexOf(b))%8)}
function covArStyle(b,big){const s=arDisp(b.arabicTitle)||'';const n=s.length;
 const latin=/[A-Za-z]/.test(s);
 let px=big?30:22;
 if(latin)px=n>44?(big?15:11.5):n>34?(big?16.5:12.5):n>24?(big?19:14.5):n>16?(big?23:17.5):px;
 else px=n>34?(big?20:15.5):n>24?(big?24:18):px;
 return `font-size:${px}px`}
function bookCard(b){
 return `<button class="card" aria-label="${esc(b.title)}" onclick="openBook('${b.id}')">
 <div class="cover ${covClass(b)}"><span class="ccat">${esc(b.category)}</span><div class="ar" style="${covArStyle(b)}">${esc(arDisp(b.arabicTitle))}</div><span class="ctitle">${esc(b.title)}</span><span class="cauth">${esc(b.author)}</span></div></button>`}
function continueCard(){const last=LS.get('mahdi_last',null);if(!last)return '';
 const b=byId(last.book);if(!b||!b.chapters[last.ch])return '';
 return `<button class="continue" onclick="curBook=byId('${b.id}');openChapter(${last.ch})">
  <div><span>Lanjutkan membaca</span><b>${esc(b.title)}</b>
  <span>${esc(arDisp(b.chapters[last.ch].title))}</span></div><div class="go">›</div></button>`}
var ksShowAll=false;
function renderHome(){view='home';focusMode=false;applyTheme();
 const cats=['Semua',...(beginner?['Untuk Pemula']:[]),...new Set(BOOKS.map(b=>b.category))];
 let list=BOOKS.filter(b=>(!authorFilter||authorsOf(b).includes(authorFilter))&&(cat==='Semua'||(cat==='Untuk Pemula'?BASIC.includes(b.id):b.category===cat))&&
  (!onlyTr||hasTr(b)));
 const qtoks=searchTokens(q);
 if(qtoks.length){
  list=list.map(b=>{
   const titleT=new Set(searchTokens(b.title+' '+b.arabicTitle));
   const metaT=new Set(searchTokens(b.author+' '+b.category));
   const bodyT=new Set(searchTokens(b.description+' '+b.chapters.map(c=>c.title).join(' ')));
   let score=0,hit=0;
   qtoks.forEach(t=>{const a=tokenHit(t,titleT,b.title.toLowerCase());
    const c=tokenHit(t,metaT,(b.author+' '+b.category).toLowerCase());
    const d=tokenHit(t,bodyT,b.description.toLowerCase());
    const best=Math.max(a*5,c*3,d);if(best)hit++;score+=best;});
   return {b,score,hit};}).filter(x=>x.score>0)
   .sort((a,b)=>(b.hit-a.hit)||(b.score-a.score)).map(x=>x.b);
 }
 if(qtoks.length>=3){/* urutan relevansi kata kunci dipertahankan */}
 else if(sortBy==='judul')list=[...list].sort((a,b)=>a.title.localeCompare(b.title,'id'));
 else if(sortBy==='pengarang')list=[...list].sort((a,b)=>a.author.localeCompare(b.author,'id'));
 else if(sortBy==='belajar')list=[...list].sort((a,b)=>LEARNING.indexOf(a.id)-LEARNING.indexOf(b.id));
 const st=appStats();
 const authors=[...new Map(BOOKS.map(b=>[b.author,BOOKS.filter(x=>x.author===b.author).length])).entries()];
 app.innerHTML=header()+`<main>
 <div class="hero"><div class="ar">${arDisp('بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ')}</div>
  <h2>${greeting()}, selamat datang.</h2>
  <p>Kitab klasik Arab berharakat + terjemahan Indonesia, offline di HP. Ketuk kata Arab untuk artinya.</p>
  <div class="statstrip">
   <div><b>${st.books.toLocaleString('id-ID')}</b><span>kitab</span></div>
   <div><b>${st.chapters.toLocaleString('id-ID')}</b><span>bab</span></div>
   <div><b>${st.cats.toLocaleString('id-ID')}</b><span>kategori ilmu</span></div>
   <div><b>${st.authors.toLocaleString('id-ID')}</b><span>pengarang</span></div>
  </div>
  <button class="btn" style="margin-top:12px;background:#E7C65A;color:#241A05;font-weight:800" onclick="bagikanApk()">📤 Bagikan APK ke Teman</button>
 </div>
 <h2 class="sec" id="katalog">Katalog Kitab</h2>
 ${ibadahCardHtml()}
 <div class="stickytop">
  <div class="chips">${cats.map(c=>`<button class="chip ${c===cat?'on':''}" onclick="cat='${esc(c)}';ksShowAll=false;renderHome()">${esc(c)}</button>`).join('')}</div>
 </div>
 <details class="fold"><summary>Saring & Urutkan${onlyTr?' · aktif':''}</summary>
  <div class="filterbar">
   <select aria-label="Urutkan katalog" onchange="sortBy=this.value;renderHome()">
    <option value="judul" ${sortBy==='judul'?'selected':''}>Urut: Judul A–Z</option>
    <option value="pengarang" ${sortBy==='pengarang'?'selected':''}>Urut: Pengarang A–Z</option>
    <option value="belajar" ${sortBy==='belajar'?'selected':''}>Urut: Urutan Belajar</option></select>
  </div>
  <div class="row">
   <button class="btn btn2" onclick="onlyTr=!onlyTr;renderHome()">${onlyTr?'✓ ':'Hanya yang ada terjemahan'}</button>
   <button class="btn btn2" onclick="cols=cols===2?3:2;renderHome()">Tampilan ${cols} kolom</button>
  </div>
 </details>
 <div class="count">${list.length.toLocaleString('id-ID')} dari ${BOOKS.length.toLocaleString('id-ID')} kitab${authorFilter?' · karya '+esc(authorFilter):''}${cat!=='Semua'?' · '+esc(cat):''} · geser menyamping →</div>
 ${list.length?`<div class="catslide ${cols===3?'grid3':''}" id="catslide">${(ksShowAll?list:list.slice(0,48)).map(bookCard).join('')}</div>${(!ksShowAll&&list.length>48)?`<button class="btn btn2" style="width:100%;margin:8px 0" onclick="ksShowAll=true;renderHome()">Tampilkan Semua ${list.length.toLocaleString('id-ID')} Kitab</button>`:''}
 <div class="catnav"><button onclick="slideKatalog(-1)">‹ Geser Kiri</button><button onclick="slideKatalog(1)">Geser Kanan ›</button></div>`
  :`<div class="empty">Tidak ada kitab yang cocok.<br>Coba kata lain atau tampilkan semua kategori.
    <button class="btn btn2" onclick="q='';cat='Semua';authorFilter='';onlyTr=false;renderHome()">Tampilkan Semua Kitab</button></div>`}
 <div class="quickrow" aria-label="Tombol cepat, geser ke kanan">
  <button onclick="renderQuiz()"><span>✎</span>Kuis Kitab</button>
   <button onclick="renderNahwu()"><span>ن</span>Nahwu Sharaf</button>
   <button onclick="renderHaid()"><span>❦</span>Haid &amp; Nifas</button>
  <button onclick="openBook(BOOKS[Math.floor(Math.random()*BOOKS.length)].id)"><span>🎲</span>Acak Kitab</button>
  <button onclick="renderKasus()"><span>§</span>Cari Hukum per Kata Kunci</button>
  <button onclick="renderTanya()"><span>✦</span>Cari Jawaban Hukum</button>
  <button onclick="renderGono()"><span>💑</span>Harta Gono-Gini</button>
  <button onclick="renderWarisan()"><span>⚖️</span>Kalkulator Warisan</button>
  <button onclick="renderQuran()"><span>🕌</span>Al-Qur'an 114 Surah</button>
  <button onclick="renderDriveKitab()"><span>📚</span>Koleksi Kitab Fiqh</button>
  <button onclick="renderZakat()"><span>🌙</span>Kalkulator Zakat</button>
  <button onclick="renderQiraah()"><span>🎧</span>Murotal Qira'ah Sab'ah</button>
  <button onclick="renderTajwid()"><span>📖</span>Ilmu Tajwid</button>
 </div>
 ${continueCard()}
  <h2 class="sec">Pengarang / Ulama · ketuk nama untuk melihat karyanya</h2>
  <div class="authorrow">${authorList().map(([a,n],i)=>`<button class="authorbtn ${a===authorFilter?'on':''}" onclick="setAuthorByIdx(${i})">${esc(a)} <span class="n">${n} kitab</span></button>`).join('')}</div>
  ${authorFilter?`<div class="note">Menampilkan kitab karya <b>${esc(authorFilter)}</b>. <button class="back" style="min-height:40px;padding:8px 12px" onclick="clearAuthor()">Tampilkan semua pengarang</button></div>`:''}
 <div class="panel" style="text-align:center;border:2px solid #d9b44a"><span class="badge">Donasi Seikhlasnya</span>
  <h3 style="margin:8px 0 4px;font-size:22px">SeaBank</h3>
  <p style="font-size:30px;font-weight:900;letter-spacing:2px;margin:6px 0">901325874754</p>
  <p class="small" style="font-size:16px">atas nama RIKI</p>
  <button class="btn btn2" onclick="navigator.clipboard&&navigator.clipboard.writeText('901325874754');toast('Nomor SeaBank disalin')">Salin Nomor SeaBank</button>
  <p style="font-style:italic;margin-top:14px">*Transfer seikhlasnya bisyaroh jasa dan upload aplikasi masuk ke playstore*</p>
  <p style="margin-top:14px"><a class="btn" style="text-decoration:none;display:block;background:#25D366;color:#fff" target="_blank" rel="noopener" href="https://wa.me/6289675521808?text=Assalamualaikum%2C%20saya%20ingin%20menyampaikan%20pengaduan%20tentang%20aplikasi%20KITAB%20SANTRI.">💬 Pengaduan via WhatsApp<br><span style="font-size:15px;font-weight:700">089675521808</span></a></p>
 </div>
 </main>`+nav()+tourHtml();growAll();
}
function slideKatalog(d){const e=document.getElementById('catslide');if(e)e.scrollBy({left:d*e.clientWidth*0.92,behavior:'smooth'})}
function renderHomeKeep(el){const pos=el.selectionStart;renderHome();
 const n=document.getElementById('catalog-q');if(n){n.focus();autoGrow(n);
 try{n.setSelectionRange(pos,pos)}catch(e){}}}
const TOUR=[
 ['Selamat datang di KITAB SANTRI','Perpustakaan kitab klasik di HP Anda: teks Arab berharakat, terjemahan Indonesia, dan bisa dibaca offline. Tur singkat ini hanya muncul sekali dan bisa dilewati.'],
 ['Cari dengan tiga jalur','Menu Cari bisa mencari judul kitab, nama pengarang, dan isi/ibarat Arab maupun Indonesia di seluruh kitab. Ada Cari Jawaban per Kata Kunci Hukum dan Kuis Kitab (Nahwu, Shorof, Fiqih, Hadits, Akhlak, Tasawuf, Tafsir, Ilmu Mantiq) bertingkat Pemula, Sedang, Rumit.'],
 ['Baca senyaman mata','Di halaman baca ada pilihan font Arab, tema terang/sepia/gelap, jarak baris, harakat, stabilo, catatan, audio, dan layar tetap menyala. Ketuk kata Arab untuk kamus dan i\'rab singkat.'],
 ['Jujur soal isi dan harga','Ada kitab lengkap, teks lengkap sumber terbuka, dan terjemahan pokok isi yang diberi label jujur. Aplikasi ini gratis penuh tanpa key.']];
function tourHtml(){if(LS.get('mahdi_tour_done',false))return '';
 const t=TOUR[tourStep];
 return `<div class="tour" role="dialog" aria-label="Tur pengenalan"><div class="tourcard">
  <div class="cat">Tur pengenalan · ${tourStep+1} dari ${TOUR.length}</div>
  <h2>${t[0]}</h2><p>${t[1]}</p>
  <div class="tourdots">${TOUR.map((_,i)=>`<i class="${i===tourStep?'on':''}"></i>`).join('')}</div>
  <div class="row"><button class="btn btn2" style="font-size:17px;font-weight:800;min-height:52px;border:2px solid currentColor" onclick="endTour()">✕ Lewati</button>
  ${tourStep<TOUR.length-1?`<button class="btn" onclick="tourStep++;renderHome()">Berikutnya</button>`
   :`<button class="btn" onclick="endTour()">Mulai Membaca</button>`}</div>
 </div></div>`;}
function endTour(){LS.set('mahdi_tour_done',true);tourStep=0;renderHome();}
function replayTour(){LS.set('mahdi_tour_done',false);tourStep=0;renderHome();window.scrollTo(0,0);}
function onVoiceResult(t){if(t){searchQ=t;renderSearch();toast('Mencari: '+t);}else toast('Suara tidak terbaca. Silakan ketik.');}
function onVoiceError(m){toast(m||'Suara tidak terbaca. Silakan ketik.');}
function voiceSearch(){
 if(window.KitabSantriAndroid&&KitabSantriAndroid.voiceSearch){try{toast('Silakan ucapkan kata yang dicari…');KitabSantriAndroid.voiceSearch();return;}catch(e){}}
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){toast('Pengenalan suara tidak tersedia di perangkat ini. Silakan ketik.');renderSearch();return;}
 try{const r=new SR();r.lang='id-ID';r.interimResults=false;
  toast('Silakan ucapkan kata yang dicari…');
  r.onresult=e=>onVoiceResult(e.results[0][0].transcript);
  r.onerror=()=>onVoiceError();
  r.start();}catch(e){toast('Pengenalan suara tidak tersedia. Silakan ketik.');renderSearch();}}
// ===== Halaman kitab + info + daftar isi =====
function openBook(id){curBook=byId(id);view='book';
 const bl=bookLast(id),cont=bl!==null&&curBook.chapters[bl];
 const dn=doneOf(id).length,total=curBook.chapters.length;
 app.innerHTML=`<main><button class="back" onclick="renderHome()">← Perpustakaan</button>
 <div class="cover big ${covClass(curBook)}"><span class="ccat">${esc(curBook.category)}</span><div class="ar" style="${covArStyle(curBook,true)}">${esc(arDisp(curBook.arabicTitle))}</div><span class="ctitle">${esc(curBook.title)}</span><span class="cauth">${esc(curBook.author)}</span></div>
 <h2 style="margin:10px 0 2px">${esc(curBook.title)}</h2>
 <div class="meta">${esc(curBook.author)} · ${esc(curBook.category)} · ${total} bab${curBook.pokokIsi?' terjemahan pokok isi':' teks lengkap'} · ±${readMinutes(curBook)} menit</div>
  <div class="authorrow" style="padding-bottom:2px">${authorsOf(curBook).map(a=>{const i=authorList().findIndex(x=>x[0]===a);return `<button class="authorbtn" onclick="setAuthorByIdx(${i})">✎ ${esc(a)} · lihat karyanya</button>`}).join('')}</div>
 <p class="trans" style="font-size:14.5px;margin:8px 0 4px">${esc(curBook.description)}</p>
 <div class="progress"><i style="width:${Math.round(dn/total*100)}%"></i></div>
 <div class="count">Selesai ${dn} dari ${total} bab${curBook.pokokIsi?' terjemahan pokok isi':' teks lengkap'}</div>
 <div class="stickybar"><button class="btn" onclick="openChapter(${cont?bl:0})">${cont?'Lanjutkan: '+esc(arDisp(curBook.chapters[bl].title)):'Mulai Membaca'}</button></div>
 <div class="wrapbtns">
  <button class="btn btn2" onclick="renderInfo('${id}')">Info Kitab</button>
  <button class="btn btn2" onclick="renderCompare('${id}')">Bandingkan</button>
  <button class="btn btn2" onclick="renderHistory()">Target Khatam</button>
  <button class="btn btn2" onclick="shareBook('${id}')">Bagikan Kitab</button>
  ${dn>=total?`<button class="btn" onclick="renderCert('${id}')">Sertifikat</button>`:''}
 </div>
 <h3 style="margin:14px 0 8px">Daftar Isi${''}</h3>
 ${curBook.chapters.map((c,i)=>`<button class="chapter" onclick="openChapter(${i})">
   <span class="no">${isDone(id,i)?'✓':i+1}</span><span>${esc(arDisp(c.title))}${bl===i?'<br><span class="meta">Terakhir dibaca</span>':''}</span><span class="chev">›</span></button>`).join('')}
 <details class="fold"><summary>Rincian Kitab</summary>
  <div class="metagrid">
   <div><span>Pengarang</span><b>${esc(curBook.author)}</b></div>
   <div><span>Kategori ilmu</span><b>${esc(curBook.category)}</b></div>
      <div><span>Urutan belajar</span><b>${LEARNING.includes(id)?'Ke-'+(LEARNING.indexOf(id)+1)+' dari '+LEARNING.length+' kitab':'Bebas, sesuai kebutuhan'}</b></div>
   <div><span>Jumlah bab</span><b>${total} bab ${curBook.pokokIsi?'terjemahan pokok isi':(curBook.contoh===false?'teks lengkap':'contoh')}</b></div>
   <div><span>Perkiraan baca</span><b>±${readMinutes(curBook)} menit · ±${wordCount(curBook).toLocaleString('id-ID')} kata</b></div>
   <div><span>Terjemahan</span><b>${hasTr(curBook)?'Ada, Bahasa Indonesia':'Belum ada di data'}</b></div>
   <div><span>Penyimpanan</span><b>Tersimpan di HP, offline (${fmtKB(bookBytes(curBook))})</b></div>
  </div>
  <p class="small">Keterangan hanya dari data kitab yang tersedia.${curBook.pokokIsi?' Isi kitab ini terjemahan pokok isi dalam bab ringkas, bukan seluruh kitab kata per kata.':(curBook.contoh===false?' Isi kitab ini teks lengkap sesuai sumbernya.':' Isi kitab ini lengkap.')}</p>
 </details>
 <h2 class="sec">Kitab Terkait · geser →</h2>
 <div class="hscroll">${relatedBooks(curBook,4).map(bookCard).join('')}</div>
 </main>`+nav();window.scrollTo(0,0);}
async function shareBook(id){const b=byId(id);
 const t=b.title+' ('+b.arabicTitle+') — '+b.author+'\n'+b.description+'\nBaca di KITAB SANTRI.';
 if(window.KitabSantriAndroid&&KitabSantriAndroid.shareText){KitabSantriAndroid.shareText(b.title,t);return;}
 if(navigator.share){try{await navigator.share({title:b.title,text:t});return}catch(e){if(e.name==='AbortError')return;}}
 try{await navigator.clipboard.writeText(t);toast('Info kitab tersalin');}catch(e){toast('Tidak bisa membagikan di perangkat ini');}}
async function bagikanApk(){
 const link='https://sewanapp-store.pages.dev/unduh/kitab-santri.apk';
 const promo='Assalamualaikum. Yuk, belajar kitab klasik pakai aplikasi KITAB SANTRI — kitab Arab berharakat + terjemahan Indonesia, bisa dibaca offline di HP. Unduh APK-nya gratis di sini:';
 const t=promo+' '+link;
 if(window.KitabSantriAndroid&&KitabSantriAndroid.shareText){KitabSantriAndroid.shareText('KITAB SANTRI',t);return;}
 if(navigator.share){try{await navigator.share({title:'KITAB SANTRI',text:promo,url:link});return}catch(e){if(e.name==='AbortError')return;}}
 try{if(!navigator.clipboard||!navigator.clipboard.writeText)throw new Error('no clipboard');
  await navigator.clipboard.writeText(t);toast('Teks + link APK tersalin, tinggal tempel untuk dibagikan');}
 catch(e){window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank');toast('Membuka WhatsApp untuk membagikan APK');}}
function renderInfo(id){const b=byId(id);view='info';
 app.innerHTML=`<main><button class="back" onclick="openBook('${id}')">← ${esc(b.title)}</button>
 <h2>Info Kitab</h2><div class="panel">
 <div class="kv"><span>Judul</span><b>${esc(b.title)}</b></div>
 <div class="kv"><span>Judul Arab</span><span style="font-family:Amiri,serif;font-size:19px">${esc(arDisp(b.arabicTitle))}</span></div>
 <div class="kv"><span>Pengarang</span><span>${esc(b.author)}</span></div>
 <div class="kv"><span>Kategori</span><span>${esc(b.category)}</span></div>
 <div class="kv"><span>Jumlah bab</span><span>${b.chapters.length} bab ${b.pokokIsi?'terjemahan pokok isi':'teks lengkap'}</span></div>
  <div class="kv"><span>Urutan belajar</span><span>${BASIC.includes(id)?'Mulai dari kitab ini, lalu lanjut ke kitab lain sekategori':'Pelajari kitab pengantar sekategori lebih dulu'}</span></div>
 <div class="kv"><span>Isi pratinjau</span><span>±${wordCount(b).toLocaleString('id-ID')} kata Arab+terjemahan · ±${readMinutes(b)} menit baca</span></div>
 <div class="kv"><span>Penyimpanan</span><span>Tersimpan di HP (${fmtKB(bookBytes(b))}), termasuk dalam aplikasi, bisa dibaca offline</span></div>
 </div>
 <p class="trans" style="font-size:15.5px">${esc(b.description)}</p>
 <p class="small">Info di atas hanya dari data kitab yang tersedia.${b.sumberJenis==='bang-mahdi'?' Isi dimuat per bab saat bab dibuka agar aplikasi tetap ringan.':''}</p>
 <button class="btn" onclick="openBook('${id}')">Kembali ke Daftar Isi</button>
 </main>`+nav();window.scrollTo(0,0);}
// ===== Halaman baca =====
function setMode(m,i){keepReadPos(i);mode=m;LS.set('mahdi_mode',m);openChapter(i)}
function setAr(d,i){keepReadPos(i);arSize=Math.min(44,Math.max(20,arSize+d));LS.set('mahdi_arsize',arSize);openChapter(i)}
function setTr(d,i){keepReadPos(i);trSize=Math.min(26,Math.max(13,trSize+d));LS.set('mahdi_trsize',trSize);openChapter(i)}
function arabWords(text){return text.split(/(\s+)/).map(tok=>{
 if(!tok.trim()||!/[\u0600-\u06FF]/.test(tok))return esc(tok);
 return `<span class="w" onclick="dictTap(this)" data-w="${esc(tok)}">${esc(tok)}</span>`}).join('')}
function dictTap(el){const raw=el.getAttribute('data-w');
 const clean=stripAr(raw).replace(/[^\u0600-\u06FF]/g,'');
 const arti=DICT[clean]||DICT[clean.replace(/^ال/,'')]||null;
 toast(arti?raw+' = '+arti:raw+' — belum ada di kamus aplikasi');}
function highlightTrans(text,book,ch){let out=esc(text);
 LS.get('mahdi_notes',[]).filter(n=>n.book===book&&n.ch===ch&&n.quote)
  .forEach(n=>{const qe=esc(n.quote);if(qe.length>3&&out.includes(qe))
   out=out.replace(qe,'<mark>'+qe+'</mark>');});
 return out;}
function findInChapter(html){if(!findQ.trim())return html;
 const q=findQ.trim().replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 try{return html.replace(new RegExp('('+q+')','gi'),'<mark>$1</mark>');}catch(e){return html;}}
function findCount(i){if(!findQ.trim())return '';
 const c=curBook.chapters[i],q=findQ.trim().toLowerCase();
 const n=(chapterText(c,'tr').toLowerCase().split(q).length-1)+
   (stripAr(chapterText(c,'ar')).split(stripAr(findQ.trim())).length-1);
 return n?('Ditemukan '+n+' kali di bab ini (Arab + terjemahan)'):'Tidak ditemukan di bab ini';}
function setArFont(f,i){keepReadPos(i);arFont=f;LS.set('mahdi_arfont',f);openChapter(i);}
function setLineH(v,i){keepReadPos(i);lineH=v;LS.set('mahdi_lineh',v);openChapter(i);}
function setHarakat(v,i){keepReadPos(i);harakat=!!v;LS.set('mahdi_harakat',harakat);if(harakat&&_harakatObs){_harakatObs.disconnect();_harakatObs=null;}if(!harakat)watchHarakatDom();
 toast(v?'Harakat ditampilkan (sesuai data kitab)':'Harakat disembunyikan');openChapter(i);}
function setReadTheme(t,i){keepReadPos(i);theme=t;LS.set('mahdi_theme',t);applyTheme();openChapter(i);}
const _chCache=[];
function loadChapterData(file){return new Promise((res,rej)=>{
 const s=document.createElement('script');s.src=(/^https?:$/.test(location.protocol)&&file.indexOf('kitab-data/')===0)?'../mahdi-kitab/'+file:file;
 s.onload=()=>{const d=window.__MAHDI_CHAPTER__;window.__MAHDI_CHAPTER__=null;s.remove();
  if(Array.isArray(d))res(d);else rej(new Error('data bab kosong'));};
 s.onerror=()=>{s.remove();rej(new Error('gagal memuat '+file));};
 document.head.appendChild(s);});}

const _fullCache={};
function loadFullText(book){if(_fullCache[book.id])return _fullCache[book.id];
 _fullCache[book.id]=fetch(book.fullTextUrl).then(r=>{if(!r.ok)throw new Error('gagal');return r.text();}).then(txt=>{
  const paras=txt.split(/\n\s*\n+/).map(x=>x.replace(/\s+/g,' ').trim()).filter(x=>x.length>2);
  const blocks=[];let buf='';
  paras.forEach(x=>{if((buf+' '+x).split(' ').length>70){if(buf)blocks.push({a:buf,t:''});buf=x;}else buf=buf?buf+' '+x:x;});
  if(buf)blocks.push({a:buf,t:''});
  return blocks;});
 return _fullCache[book.id];}
function ensureChapter(book,i){const c=book.chapters[i];
 if(c.blocks)return Promise.resolve(c);
 if(c.fullPart){return loadFullText(book).then(all=>{const per=Math.ceil(all.length/(c.fullParts||1));
   c.blocks=all.slice((c.fullPart-1)*per,c.fullPart*per);
   c.arabic=c.blocks.map(u=>u.a).join('\n\n');c.translation='';return c;});}
 if(!c.file)return Promise.resolve(c);
 return loadChapterData(c.file).then(blocks=>{c.blocks=blocks;
  c.arabic=blocks.map(u=>u.a).filter(Boolean).join('\n\n');
  c.translation=blocks.map(u=>u.t).filter(Boolean).join('\n\n');
  _chCache.push(book.id+':'+i);
  while(_chCache.length>4){const k=_chCache.shift();const [bid,ci]=k.split(':');
   const ob=byId(bid);if(ob&&ob.chapters[+ci]&&!(curBook&&ob.id===curBook.id&&+ci===curCh)){
    delete ob.chapters[+ci].blocks;ob.chapters[+ci].arabic='';ob.chapters[+ci].translation='';}}
  return c;});}
function chapterText(c,lang){if(c.blocks)return c.blocks.map(u=>lang==='ar'?u.a:u.t).filter(Boolean).join('\n\n');
 return lang==='ar'?(c.arabic||''):(c.translation||'');}
function moreRead(i){readShown+=40;const y=window.scrollY;openChapter(i,true);
 requestAnimationFrame(()=>window.scrollTo(0,y));}
function openChapter(i,keep){curCh=i;view='read';stopTTS();applyWakeLock();
 const _c0=curBook.chapters[i];
 if((_c0.file||_c0.fullPart)&&!_c0.blocks){
  app.innerHTML=`<main><button class="back" onclick="openBook('${curBook.id}')">← ${esc(curBook.title)}</button>
  <div class="empty">Memuat isi bab…<br><span class="meta">${esc(arDisp(_c0.title))}</span></div></main>`+nav();
  ensureChapter(curBook,i).then(()=>{if(view==='read'&&curCh===i)openChapter(i,keep);})
   .catch(()=>{app.innerHTML=`<main><button class="back" onclick="openBook('${curBook.id}')">← ${esc(curBook.title)}</button>
    <div class="empty">Isi bab gagal dimuat.<br><button class="btn" onclick="openChapter(${i})">Coba Lagi</button></div></main>`+nav();});
  return;}
 const _rk=curBook.id+':'+i;if(readKey!==_rk){readKey=_rk;readShown=40;}
 LS.set('mahdi_last',{book:curBook.id,ch:i});
 const bl=LS.get('mahdi_booklast',{});bl[curBook.id]=i;LS.set('mahdi_booklast',bl);
 let hist=LS.get('mahdi_history',[]);
 hist.unshift({book:curBook.id,ch:i,ts:Date.now()});LS.set('mahdi_history',hist.slice(0,200));
 const c=curBook.chapters[i],bm=LS.get('mahdi_bookmarks',[]);
 const isBm=bm.some(x=>x.book===curBook.id&&x.ch===i);
 const total=curBook.chapters.length,done=isDone(curBook.id,i);
 const notes=LS.get('mahdi_notes',[]).filter(n=>n.book===curBook.id&&n.ch===i);
 const aSize=beginner?arSize+4:arSize,tSize=beginner?trSize+2:trSize;
 const arText=arDisp(c.arabic);
 const chHasAr=c.blocks?c.blocks.some(u=>u.a):!!(c.arabic&&c.arabic.trim());
 const chHasTr=c.blocks?c.blocks.some(u=>u.t):!!(c.translation&&c.translation.trim());
 const pairBlocks=list=>{const out=[];for(let k=0;k<list.length;k++){const u=list[k];
   if(u.a&&!u.t&&list[k+1]&&!list[k+1].a&&list[k+1].t){out.push({a:u.a,t:list[k+1].t});k++;}
   else out.push(u);}return out;};
 const arHtml=a=>`<div class="arabic f-${arFont}" style="line-height:${lineH}">${a.length<1600?arabWords(arDisp(a)):esc(arDisp(a))}</div>`;
 const trHtml=t=>`<div class="trans">${findInChapter(highlightTrans(t,curBook.id,i))}</div>`;
 const blockHtml=u=>{
   if(mode==='both'&&chHasAr&&chHasTr&&(u.a||(u.t&&u.t.length>140)))
    return `<div class="readpair">${u.a?arHtml(u.a):''}${u.t?trHtml(u.t):''}</div>`;
   return `<div class="readblock">${mode!=='tr'&&u.a?arHtml(u.a):''}${mode!=='ar'&&u.t?trHtml(u.t):''}</div>`;};
 const pageNo=c.halaman||(i+1);
 const readHead=(mode==='both'&&chHasAr&&chHasTr)
   ?`<div class="readhead"><span>Arab di atas</span><span class="pageno">Halaman ${pageNo}</span><span style="text-align:right">Terjemahan di bawah</span></div>`:'';
 const paired=c.blocks?pairBlocks(c.blocks):null;
 // Tampilan potongan kecil sesuai contoh: Arab pendek (sekitar 7 kata) -> terjemahan
 // sepadan -> Maksudnya: satu penjelasan utuh, berulang. Penjelasan maksud bab yang
 // sudah ditulis disebar per kalimat pada potongan yang posisinya sepadan; potongan
 // lain maksudnya disusun dari terjemahan potongan itu dengan bahasa sederhana.
 // Maksudnya TIDAK pernah dipecah per kata.
 let maksudText='';
 try{const m=JSON.parse(document.getElementById('kitab-maksud-awal').textContent)[curBook.id];if(m&&m[i])maksudText=m[i].replace(/^Maksudnya:\s*/,'');}catch(e){}
 let units=paired?paired.map(u=>({a:u.a||'',t:u.t||''})):[{a:c.arabic||'',t:c.translation||''}];
 if(!maksudText){ // maksudnya menempel di akhir terjemahan kitab lain
   for(let k=units.length-1;k>=0;k--){const mm=(units[k].t||'').match(/\n*\s*Maksudnya:\s*([\s\S]*)$/);
     if(mm){maksudText=mm[1].trim();units[k]={a:units[k].a,t:units[k].t.slice(0,mm.index).trim()};break;}}}
 const kata=t=>(t||'').trim().split(/\s+/).filter(Boolean);
 const bagiKata=(t,n,snap)=>{const w=kata(t);if(!w.length)return Array(n).fill('');
   const out=[];let awal=0;
   for(let k=1;k<=n;k++){let akhir=k===n?w.length:Math.round(w.length*k/n);
     // geser batas ke akhir frasa terdekat (tanda koma/titik) agar tidak memotong di tengah frasa
     if(k<n&&snap){let best=akhir,bd=99;
       for(let j=Math.max(awal+2,akhir-4);j<=Math.min(w.length-2,akhir+4);j++){
         if(/[,;:.\u061b\u061f!?]$/.test(w[j-1])){const d=Math.abs(j-akhir);if(d<bd){bd=d;best=j;}}}
       akhir=best;}
     if(akhir<=awal)akhir=Math.min(w.length,awal+1);
     out.push(w.slice(awal,akhir).join(' '));awal=akhir;}
   return out;};
 const potongan=[];
 for(const u of units){
   const aw=kata(u.a),tw=kata(u.t);
   if(!aw.length&&!tw.length)continue;
   const n=Math.max(1,Math.ceil(aw.length/7),Math.ceil(tw.length/18));
   const ac=bagiKata(u.a,n),tc=bagiKata(u.t,n,true);
   for(let k=0;k<n;k++)if(ac[k]||tc[k])potongan.push({a:ac[k],t:tc[k]});}
 const kalimatMaksud=(maksudText.match(/[^.!?]+[.!?]+["')\]]*\s*/g)||(maksudText?[maksudText]:[])).map(x=>x.trim()).filter(Boolean);
 const maksudDi={};
 kalimatMaksud.forEach((kal,s)=>{
   let idx=potongan.length?Math.min(potongan.length-1,Math.floor((s+0.5)*potongan.length/Math.max(1,kalimatMaksud.length))):0;
   while(maksudDi[idx]&&idx<potongan.length-1)idx++;
   maksudDi[idx]=(maksudDi[idx]?maksudDi[idx]+' ':'')+kal;});
 const maksudPotongan=(p,idx)=>{
   if(maksudDi[idx])return maksudDi[idx];
   let t=(p.t||'').replace(/\[([^\]]*)\]/g,'$1').replace(/\s+/g,' ').trim();
   if(!t)return '';
   t=t.replace(/^[-–—:;,\s]+/,'');
   if(kata(t).length<4&&potongan[idx+1])t=(t+' '+(potongan[idx+1].t||'').replace(/\[([^\]]*)\]/g,'$1')).trim();
   // sederhanakan bahasa terjemahan jadi penjelasan maksudnya, bukan salinan persis
   const sederhana=[[/\bketahuilah bahwa\b/gi,'perlu diketahui,'],[/\bketahuilah\b/gi,'perlu diketahui'],
     [/\bsesungguhnya\b/gi,'sebenarnya'],[/\badapun\b/gi,''],[/\bapabila\b/gi,'kalau'],
     [/\bmerupakan\b/gi,'adalah'],[/\btersebut\b/gi,'itu'],[/\byakni\b/gi,'yaitu'],
     [/\bhendaklah\b/gi,'sebaiknya'],[/\btidaklah\b/gi,'tidak'],[/\bmaka\b/gi,'jadi'],
     [/\bkarena\b/gi,'sebab'],[/\bdi antara\b/gi,'di antaranya'],[/\bsecara umum\b/gi,'pada umumnya'],
     [/\bsangat banyak\b/gi,'banyak sekali'],[/\bTa'ala\b/g,''],[/\bSubhanahu wa Ta'ala\b/gi,''],
     [/\bshallallahu 'alaihi wa sallam\b/gi,''],[/\bradhiyallahu 'anhu\b/gi,''],
     [/\s+/g,' ']];
   for(const [re,ganti] of sederhana)t=t.replace(re,ganti);
   t=t.replace(/\s+([,.;:!?])/g,'$1').replace(/^[,;:\s]+/,'').trim();
   t=t.charAt(0).toLowerCase()+t.slice(1);
   if(!/[.!?…]$/.test(t))t=t.replace(/[,;:]$/,'')+'.';
   return t;};
 const tampil=Math.min(potongan.length,readShown);
 const inlineBody=()=>{
   let h='';
   for(let k=0;k<tampil;k++){const p=potongan[k],mk=maksudPotongan(p,k);
     const mkHtml=mk?`<div class="maksud"><b>Maksudnya:</b> ${esc(mk)}</div>`:'';
     if(mode==='both'&&chHasAr&&chHasTr){
       h+=`<div class="readpair">${p.a?arHtml(p.a):''}${p.t?trHtml(p.t):''}${mkHtml}</div>`;
     }else{
       h+=`<div class="readblock">${mode!=='tr'&&p.a?arHtml(p.a):''}${mode!=='ar'&&p.t?trHtml(p.t):''}${mkHtml}</div>`;
     }}
   if(tampil<potongan.length)
     h+=`<button class="btn" style="width:100%;margin-top:12px" onclick="moreRead(${i})">Tampilkan potongan berikutnya (${tampil} dari ${potongan.length} potongan)</button>`;
   if(mode!=='tr'&&chHasAr)h+='<div class="small" style="text-align:right">Ketuk kata Arab untuk kamus & i\'rab singkat</div>';
   return h;};
 const body=`${TERJEMAHAN_SAJA.includes(curBook.id)&&mode!=='tr'
   ?`<div class="note" style="margin:0 0 10px"><b>Catatan:</b> ${CATATAN_TERJEMAHAN_SAJA}</div>`:''}
  <div class="fontbar" aria-label="Pengaturan ukuran huruf">
   <span class="flab">Ukuran Huruf</span>
   <span class="fgroup"><span class="flab">Arab</span>
    <button onclick="setAr(-2,${i})" aria-label="Kecilkan huruf Arab">A−</button>
    <span class="fval">${aSize}</span>
    <button onclick="setAr(2,${i})" aria-label="Besarkan huruf Arab">A+</button></span>
   <span class="fgroup"><span class="flab">Terjemahan</span>
    <button onclick="setTr(-1,${i})" aria-label="Kecilkan huruf terjemahan">A−</button>
    <span class="fval">${tSize}</span>
    <button onclick="setTr(1,${i})" aria-label="Besarkan huruf terjemahan">A+</button></span>
  </div>
  <div class="readcard" id="readcard" style="--ar:${aSize}px;--tr:${tSize}px">
   ${readHead}
   ${inlineBody()}
  </div>`;
 if(focusMode){
   app.innerHTML=`<div class="focuswrap"><button class="back" onclick="focusMode=false;openBook('${curBook.id}')">← ${esc(curBook.title)}</button>
   <h2 style="margin:0 0 4px">${esc(arDisp(c.title))}</h2>
   <button class="harakatbtn" onclick="setHarakat(${harakat?'false':'true'},${i})">${harakat?'Sembunyikan Harakat':'Tampilkan Harakat'}</button>
  <div class="meta" style="margin-bottom:14px">${esc(curBook.title)} · Bab ${i+1} dari ${total}</div>
  ${body}</div>
  <button class="btn focusexit" onclick="focusMode=false;openChapter(${i})">Keluar Mode Fokus</button>`;
  window.scrollTo(0,0);restoreReadPos(i);return;}
 app.innerHTML=`<main><button class="back" onclick="openBook('${curBook.id}')">← ${esc(curBook.title)}</button>
 <h2 style="margin:2px 0 4px">${esc(arDisp(c.title))}</h2>
 <div class="meta">Bab ${i+1} dari ${total} · ${esc(curBook.category)}${done?' · ✓ selesai':''}</div>
 <div class="progress"><i style="width:${Math.round((i+1)/total*100)}%"></i></div>
 <label class="lab" for="jump">Lompat ke bab</label>
 <select id="jump" onchange="openChapter(+this.value)">
 ${curBook.chapters.map((cc,j)=>`<option value="${j}" ${j===i?'selected':''}>Bab ${j+1}: ${esc(arDisp(cc.title))}</option>`).join('')}</select>
 <div class="seg">
  <button class="${mode==='ar'?'on':''}" onclick="setMode('ar',${i})">Arab</button>
  <button class="${mode==='both'?'on':''}" onclick="setMode('both',${i})">Keduanya</button>
   <button class="${mode==='tr'?'on':''}" onclick="setMode('tr',${i})">Terjemahan</button></div>
  <button class="harakatbtn" onclick="setHarakat(${harakat?'false':'true'},${i})">${harakat?'Sembunyikan Harakat':'Tampilkan Harakat'}</button>
  ${body}
 <div class="wrapbtns">
  <button class="btn ${isBm?'btn2':''}" onclick="toggleBm(${i})">${isBm?'★ Tersimpan':'☆ Bookmark'}</button>
  <button class="btn ${done?'btn2':''}" onclick="toggleDone(${i})">${done?'✓ Sudah Selesai':'Tandai Selesai'}</button>
 </div>
 <details class="tools"><summary>Alat Baca</summary>
 <label class="lab">Cari kata di bab ini</label>
 <textarea class="wrapbox" id="find-q" rows="1" placeholder="Kata Arab atau Indonesia…"
   oninput="autoGrow(this)"
   onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();findQ=this.value;openChapter(${i})}">${esc(findQ)}</textarea>
  <div class="row"><button class="btn btn2" onclick="findQ=document.getElementById('find-q').value;openChapter(${i})">Cari di Bab</button>
 <button class="btn btn2" onclick="findQ='';openChapter(${i})">Hapus Sorotan Cari</button></div>
 ${findQ?`<div class="count" style="margin-top:8px">${findCount(i)}</div>`:''}
 <label class="lab">Font Arab</label>
 <div class="seg">
  <button class="${arFont==='amiri'?'on':''}" onclick="setArFont('amiri',${i})">Amiri</button>
  <button class="${arFont==='serif'?'on':''}" onclick="setArFont('serif',${i})">Serif Arab</button>
  <button class="${arFont==='sans'?'on':''}" onclick="setArFont('sans',${i})">Sans Arab</button></div>
 <label class="lab">Tema baca</label>
 <div class="seg">
  <button class="${theme==='light'?'on':''}" onclick="setReadTheme('light',${i})">Terang</button>
  <button class="${theme==='sepia'?'on':''}" onclick="setReadTheme('sepia',${i})">Sepia</button>
  <button class="${theme==='dark'?'on':''}" onclick="setReadTheme('dark',${i})">Gelap</button>
  <button class="${theme==='auto'?'on':''}" onclick="setReadTheme('auto',${i})">Ikuti HP</button></div>
 <label class="lab">Jarak baris Arab</label>
 <div class="seg">
  <button class="${lineH===1.9?'on':''}" onclick="setLineH(1.9,${i})">Rapat</button>
  <button class="${lineH===2.25?'on':''}" onclick="setLineH(2.25,${i})">Sedang</button>
  <button class="${lineH===2.7?'on':''}" onclick="setLineH(2.7,${i})">Lega</button></div>
 <div class="switchrow"><div class="grow"><b>Harakat</b>
  <div class="meta">Tampilkan harakat sesuai data kitab; matikan untuk latihan membaca gundul</div></div>
  <input type="checkbox" ${harakat?'checked':''} onchange="setHarakat(this.checked,${i})"></div>
 <div class="wrapbtns">
  <button class="btn btn2" onclick="setAr(-2,${i})">Arab −</button>
  <button class="btn btn2" onclick="setAr(2,${i})">Arab +</button>
  <button class="btn btn2" onclick="setTr(-1,${i})">Terjemahan −</button>
  <button class="btn btn2" onclick="setTr(1,${i})">Terjemahan +</button>
 </div>
 <div class="wrapbtns">
  <button class="btn btn2" onclick="copyQuote(${i})">Salin Kutipan</button>
  <button class="btn btn2" onclick="shareQuote(${i})">Bagikan</button>
  <button class="btn btn2" onclick="addNote(${i})">✎ Catatan/Sorotan</button>
  <button class="btn btn2" onclick="focusMode=true;openChapter(${i});try{const _fp=document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen();if(_fp&&_fp.catch)_fp.catch(()=>{})}catch(e){}">Mode Fokus</button>
 </div>
 <div class="wrapbtns">
  <button class="btn btn2" onclick="toggleWakeLock(${i})">${LS.get('mahdi_wakelock',false)?'☀ Layar Tetap Menyala: Aktif':'☀ Layar Tetap Menyala'}</button>
 </div>
 <div class="wrapbtns">
  <button class="btn btn2" onclick="speakChapter(${i},'tr')">🔊 Dengarkan Terjemahan</button>
  <button class="btn btn2" onclick="speakChapter(${i},'ar')">🔊 Dengarkan Arab</button>
  <button class="btn btn2" onclick="stopTTS()">■ Berhenti</button>
 </div>
 <p class="small">Audio memakai suara HP (bukan rekaman manusia); kualitas dan ketersediaan suara Arab tergantung perangkat. Layar tetap menyala berguna saat membaca lama; matikan lagi untuk menghemat baterai.</p>
 </details>
 ${notes.length?`<h3 style="margin:18px 0 10px">Catatan & sorotan bab ini</h3>`+
  notes.map(n=>`<div class="panel">${n.quote?`<div class="snip"><mark>${esc(n.quote)}</mark></div>`:''}
   ${n.text?`<div class="snip">${esc(n.text)}</div>`:''}
   <button class="back" onclick="delNote('${n.id}',${i})">Hapus</button></div>`).join(''):''}
 <div class="row" style="margin-top:14px">
  <button class="btn btn2" ${i===0?'disabled':''} onclick="openChapter(${i-1})">← Sebelumnya</button>
  <button class="btn btn2" ${i>=total-1?'disabled':''} onclick="openChapter(${i+1})">Berikutnya →</button></div>
 </main>`+nav();window.scrollTo(0,0);restoreReadPos(i);}
function toggleBm(i){let bm=LS.get('mahdi_bookmarks',[]);
 if(bm.some(x=>x.book===curBook.id&&x.ch===i))bm=bm.filter(x=>!(x.book===curBook.id&&x.ch===i));
 else bm.push({book:curBook.id,ch:i});
 LS.set('mahdi_bookmarks',bm);openChapter(i);}
function toggleDone(i){const all=LS.get('mahdi_done',{});let d=all[curBook.id]||[];
 d=d.includes(i)?d.filter(x=>x!==i):[...d,i];all[curBook.id]=d;LS.set('mahdi_done',all);
 if(d.length>=curBook.chapters.length)toast('Alhamdulillah, kitab ini selesai. Sertifikat tersedia di halaman kitab.');
 openChapter(i);}
function quoteText(i){const c=curBook.chapters[i];
 return chapterText(c,'ar')+'\n\n'+chapterText(c,'tr')+'\n\n— '+curBook.title+', '+c.title+' (KITAB SANTRI)';}
async function copyQuote(i){try{await navigator.clipboard.writeText(quoteText(i));toast('Kutipan tersalin');}
 catch(e){const ta=document.createElement('textarea');ta.value=quoteText(i);
  document.body.appendChild(ta);ta.select();try{document.execCommand('copy');toast('Kutipan tersalin')}
  catch(e2){toast('Tidak bisa menyalin di perangkat ini')}ta.remove();}}
async function shareQuote(i){const t=quoteText(i);
 if(window.KitabSantriAndroid&&KitabSantriAndroid.shareText){KitabSantriAndroid.shareText(curBook.title,t);return;}
 if(navigator.share){try{await navigator.share({title:curBook.title,text:t});return}catch(e){if(e.name==='AbortError')return;}}
 copyQuote(i);}
function addNote(i){const sel=String(window.getSelection&&window.getSelection()||'').trim();
 const text=prompt(sel?'Catatan untuk sorotan: "'+sel.slice(0,80)+'"':'Tulis catatan untuk bab ini (sorot teks dulu bila ingin menyorot):','');
 if(text===null)return;
 if(!text.trim()&&!sel){toast('Catatan kosong, tidak disimpan');return;}
 const notes=LS.get('mahdi_notes',[]);
 notes.unshift({id:'n'+Date.now(),book:curBook.id,ch:i,quote:sel,text:text.trim(),ts:Date.now()});
 LS.set('mahdi_notes',notes);toast('Catatan tersimpan');openChapter(i);}
function delNote(id,ch){LS.set('mahdi_notes',LS.get('mahdi_notes',[]).filter(n=>n.id!==id));
 if(view==='read')openChapter(ch);else renderNotes();}
function speakChapter(i,lang){stopTTS();
 if(!('speechSynthesis' in window)){toast('Suara HP tidak tersedia di perangkat ini');return;}
 const c=curBook.chapters[i];
 const u=new SpeechSynthesisUtterance((lang==='ar'?stripAr(chapterText(c,'ar')):chapterText(c,'tr')).slice(0,6000));
 u.lang=lang==='ar'?'ar-SA':'id-ID';u.rate=.92;
 const v=speechSynthesis.getVoices().find(v=>v.lang&&v.lang.startsWith(lang==='ar'?'ar':'id'));
 if(v)u.voice=v;else if(lang==='ar')toast('Suara Arab mungkin tidak ada di HP ini, dicoba dengan suara bawaan');
 speechSynthesis.speak(u);ttsOn=true;}
function stopTTS(){try{if('speechSynthesis' in window)speechSynthesis.cancel()}catch(e){}ttsOn=false;}
// ===== Cari isi + tanya jawab isi =====
function searchContent(query){const raw=String(query||'').trim();if(!raw)return [];
 const terms=searchTokens(raw);if(!terms.length)return [];
 const out=[];
 BOOKS.forEach(b=>b.chapters.forEach((c,i)=>{
  const titleT=new Set(searchTokens(c.title+' '+b.title+' '+b.category));
  const bodyT=new Set(searchTokens(c.translation));
  const hay=(c.title+' '+c.translation).toLowerCase(),hayAr=stripAr(c.arabic);
  let score=0,hit=0;
  terms.forEach(t=>{
   let s=Math.max(tokenHit(t,titleT,hay)*5,tokenHit(t,bodyT,hay)*2);
   if(/[\u0600-\u06ff]/.test(t)&&hayAr.includes(stripAr(t)))s=Math.max(s,6);
   if(s)hit++;score+=s;});
  if(score)out.push({b,c,i,score,hit});}));
 return out.sort((a,b)=>(b.hit-a.hit)||(b.score-a.score));}
function nearestChapters(query,n){
 const toks=searchTokens(query);
 const catGuess=toks.includes('wudhu')||toks.includes('suci')||toks.includes('najis')?'Fiqih':
  toks.includes('nahwu')||toks.includes('isim')?'Nahwu':
  toks.includes('hadits')||toks.includes('niat')?'Hadits':
  toks.includes('tafsir')?'Tafsir':toks.includes('adab')||toks.includes('tidur')?'Akhlak & Adab':null;
 let pool=BOOKS.filter(b=>!catGuess||b.category===catGuess);
 if(!pool.length)pool=BOOKS;
 return pool.slice(0,n||3).map(b=>({b,c:b.chapters[0],i:0,score:0,hit:0}));}
function resultRows(res){return res.map(({b,c,i})=>`<button class="chapter" style="align-items:flex-start"
  onclick="curBook=byId('${b.id}');openChapter(${i})"><span><b>${esc(b.title)}</b>
  <span class="meta"> · ${esc(c.title)}</span>
<span class="snip" style="display:block;margin-top:6px">${esc((c.translation||'Ketuk untuk membuka bab ini; isi dimuat saat dibuka.').slice(0,170))}…</span><span class="meta" style="display:block;margin-top:4px">Rujukan: ${esc(chapterRefText(b,i))}</span></span>
  <span class="chev">›</span></button>`).join('')}
function renderSearch(){view='search';
 const kw=['niat','wudhu','sabar','ilmu','shalat','النِّيَّة','الصَّلَاة','الْعِلْم'];
 let body='';
 if(searchTab==='judul'||searchTab==='pengarang'){
  const field=searchTab==='judul'?'title':'author';
  const toks=searchTokens(searchQ);
  const list=searchQ?BOOKS.map(b=>{
    const mainT=new Set(searchTokens(b[field]+' '+b.arabicTitle));
    const otherT=new Set(searchTokens(b.title+' '+b.author+' '+b.category+' '+b.description));
    let score=0,hit=0;
    toks.forEach(t=>{const v=Math.max(tokenHit(t,mainT,b[field].toLowerCase())*5,
     tokenHit(t,otherT,(b.title+' '+b.author+' '+b.category).toLowerCase())*2);
     if(v)hit++;score+=v;});
    return {b,score,hit};}).filter(x=>x.score>0)
   .sort((a,b)=>(b.hit-a.hit)||(b.score-a.score)).map(x=>x.b):[];
  body=searchQ?(list.length?`<div class="count">${list.length.toLocaleString('id-ID')} kitab ditemukan</div><div class="grid">${list.map(bookCard).join('')}</div>`
   :'<div class="empty">Tidak ada yang persis cocok.<br>Coba kata penting saja, atau cari di isi kitab.</div><h2 class="sec">Kitab Terdekat</h2><div class="grid">'+BOOKS.slice(0,4).map(bookCard).join('')+'</div>')
   :`<div class="empty">Ketik ${searchTab==='judul'?'judul kitab':'nama pengarang'} untuk mencari.</div>`;
 }else{
  const res=searchQ?searchContent(searchQ):[];
   body=`<div class="count">${searchQ?res.length+' bab ditemukan dari judul bab dan isi kitab yang sudah termuat':''}</div>
    ${searchQ?`<button class="btn" id="deep-btn" onclick="deepSearch()" ${deepBusy?'disabled':''}>${deepBusy?'Mencari di kitab lengkap…':'Cari Juga di Isi 30 Kitab Lengkap penjual'}</button>
    <div class="count" id="deep-prog"></div>
    ${deepQ===searchQ&&deepRes?'<h2 class="sec">Hasil Isi Kitab Lengkap</h2>'+(deepRes.length?resultRows(deepRes):'<div class="empty">Tidak ditemukan di isi kitab lengkap penjual.</div>'):''}`:''}`+
   (searchQ?(res.length?resultRows(res):'<div class="empty">Tidak ada bab yang persis cocok.<br>Berikut bab terdekat di koleksi.</div><h2 class="sec">Bab Terdekat</h2>'+resultRows(nearestChapters(searchQ,3)))
   :'<div class="empty">Ketik kata Arab atau Indonesia untuk mencari ibarat di dalam isi kitab.</div>');
 }
 app.innerHTML=header()+`<main><button class="back" onclick="renderHome()">← Perpustakaan</button>
 <h2>Cari Kitab & Isi</h2>
 <div class="seg">
  <button class="${searchTab==='judul'?'on':''}" onclick="searchTab='judul';renderSearch()">Judul</button>
  <button class="${searchTab==='pengarang'?'on':''}" onclick="searchTab='pengarang';renderSearch()">Pengarang</button>
  <button class="${searchTab==='isi'?'on':''}" onclick="searchTab='isi';renderSearch()">Isi / Ibarat</button></div>
 <p class="small">${searchTab==='isi'?'Mencari kata di judul bab dan isi kitab yang termuat; tombol pencarian mendalam memeriksa isi 30 kitab lengkap penjual per bab.':
   searchTab==='judul'?'Mencari judul kitab Latin dan Arab.':'Mencari nama pengarang kitab.'}</p>
 <div class="searchwrap"><textarea class="wrapbox" id="sq" rows="1" placeholder="${searchTab==='isi'?'Kata atau pertanyaan panjang, mis. apa saja fardhu wudhu…':searchTab==='judul'?'Judul kitab, mis. Safinatun…':'Nama pengarang, mis. Nawawi…'}"
  oninput="searchQ=this.value;renderSearchKeep(this)"
  onkeydown="if(event.key==='Enter'&&!event.shiftKey)event.preventDefault()">${esc(searchQ)}</textarea>
  ${searchQ?`<button class="clear" onclick="searchQ='';renderSearch()">✕</button>`:''}</div>
 <div class="kw">${kw.map(k=>`<button onclick="searchTab='isi';searchQ='${k}';renderSearch()">${k}</button>`).join('')}</div>
 <div class="row"><button class="btn btn2" onclick="voiceSearch()">🎙 Cari dengan suara</button>
 <button class="btn btn2" onclick="renderTanya()">Cari Jawaban per Kata Kunci Hukum</button></div>
 <div style="margin-top:14px">${body}</div>
 </main>`+nav();growAll();}
async function deepSearch(){const query=searchQ.trim();if(!query||deepBusy)return;
 deepBusy=true;deepQ=query;deepRes=null;renderSearch();
 const terms=searchTokens(query);const out=[];let done=0;
 const jobs=[];BOOKS.filter(b=>b.sumberJenis==='bang-mahdi').forEach(b=>b.chapters.forEach((c,i)=>jobs.push([b,c,i])));
 for(const [b,c,i] of jobs){
  try{const blocks=await loadChapterData(c.file);
   const tr=blocks.map(u=>u.t).join(' ').toLowerCase();
   const ar=stripAr(blocks.map(u=>u.a).join(' '));
   let score=0,hit=0;
   terms.forEach(term=>{let s=0;
    if(tr.includes(term))s=2;
    if(/[\u0600-\u06ff]/.test(term)&&ar.includes(stripAr(term)))s=6;
    if(s)hit++;score+=s;});
   if(score)out.push({b,c:{...c,translation:blocks.map(u=>u.t).filter(Boolean).join(' ').slice(0,400)},i,score,hit});
  }catch(e){}
  done++;
  if(done%20===0){const el=document.getElementById('deep-prog');
   if(el)el.textContent='Memeriksa bab '+done+' dari '+jobs.length+'…';
   await new Promise(r=>setTimeout(r,0));}
 }
 deepRes=out.sort((a,b)=>(b.hit-a.hit)||(b.score-a.score)).slice(0,60);
 deepBusy=false;if(view==='search')renderSearch();}
function renderSearchKeep(el){const p=el.selectionStart;renderSearch();
 const n=document.getElementById('sq');if(n){n.focus();autoGrow(n);
 try{n.setSelectionRange(p,p)}catch(e){}}}
const QA_EXAMPLES=['Apa saja fardhu wudhu?','Air apa saja yang sah untuk bersuci?','Apa rukun Islam dan rukun iman?',
 'Mengapa niat penting dalam belajar?','Apa tanda-tanda isim dalam nahwu?','Bagaimana adab bangun tidur?'];
function qaExample(i){qaQ=QA_EXAMPLES[i];renderQA();
 const inp=document.getElementById('qa');if(inp)inp.value=qaQ;
 const r=document.getElementById('qa-results');if(r)r.scrollIntoView({behavior:'smooth',block:'start'});}
function renderQA(){if(qaQ&&qaQ!==tjQ){tjAsk(qaQ);return;}renderTanya();}
// ===== Catatan =====
function renderNotes(){view='notes';const notes=LS.get('mahdi_notes',[]);
 const rows=notes.map(n=>{const b=byId(n.book);if(!b||!b.chapters[n.ch])return '';
  return `<div class="panel"><b>${esc(b.title)}</b> <span class="meta">· ${esc(b.chapters[n.ch].title)}</span>
  ${n.quote?`<div class="snip" style="margin-top:5px"><mark>${esc(n.quote)}</mark></div>`:''}
  ${n.text?`<div class="snip" style="margin-top:5px">${esc(n.text)}</div>`:''}
  <div class="row" style="margin-top:7px">
   <button class="btn btn2" onclick="curBook=byId('${b.id}');openChapter(${n.ch})">Buka Bab</button>
   <button class="btn btn2" onclick="delNote('${n.id}')">Hapus</button></div></div>`}).join('');
 app.innerHTML=header()+`<main><button class="back" onclick="renderHome()">← Perpustakaan</button>
 <h2>Catatan & Sorotan</h2>
 <div class="count">${notes.length} catatan tersimpan di HP ini</div>
 ${rows||`<div class="empty">Belum ada catatan.<br>Buka bab, sorot teks bila perlu, lalu ketuk ✎ Catatan/Sorotan.
  <button class="btn" onclick="renderHome()">Ke Perpustakaan</button></div>`}
 <div class="quickrow">
  <button onclick="renderBookmarks()"><span>★</span>Bookmark</button>
  <button onclick="renderQuiz()"><span>✎</span>Kuis Kitab</button>
   <button onclick="renderNahwu()"><span>ن</span>Nahwu Sharaf</button>
   <button onclick="renderHaid()"><span>❦</span>Haid &amp; Nifas</button>
  <button onclick="renderHistory()"><span>◎</span>Target Khatam</button>
 </div>
 </main>`+nav();window.scrollTo(0,0);}
// ===== Bookmark & terakhir dibaca =====
function delBm(book,ch){LS.set('mahdi_bookmarks',LS.get('mahdi_bookmarks',[])
 .filter(x=>!(x.book===book&&x.ch===ch)));renderBookmarks();}
function renderBookmarks(){view='bm';const bm=LS.get('mahdi_bookmarks',[]);
 const rows=bm.map(x=>{const b=byId(x.book);if(!b||!b.chapters[x.ch])return '';
  return `<div class="bmrow">
   <button class="chapter" onclick="curBook=byId('${b.id}');openChapter(${x.ch})">
    <span><b>${esc(b.title)}</b><br><span class="meta">${esc(b.chapters[x.ch].title)}</span></span>
    <span class="chev">›</span></button>
   <button class="del" aria-label="Hapus bookmark" onclick="delBm('${b.id}',${x.ch})">✕</button></div>`}).join('');
 app.innerHTML=header()+`<main><button class="back" onclick="renderMore()">← Lainnya</button><h2>Bookmark</h2>
 ${rows||`<div class="empty">Belum ada bookmark.<br>Buka sebuah bab lalu ketuk ☆ Bookmark.
   <button class="btn" onclick="renderHome()">Ke Perpustakaan</button></div>`}
 </main>`+nav();window.scrollTo(0,0);}
function openLast(){const last=LS.get('mahdi_last',null);const b=last&&byId(last.book);
 if(!b||!b.chapters[last.ch]){view='last';
  app.innerHTML=header()+`<main><button class="back" onclick="renderMore()">← Lainnya</button><h2>Terakhir Dibaca</h2>
  <div class="empty">Belum ada bacaan.<br>Pilih kitab dari perpustakaan untuk mulai membaca.
  <button class="btn" onclick="renderHome()">Ke Perpustakaan</button></div></main>`+nav();
  window.scrollTo(0,0);return;}
 curBook=b;openChapter(last.ch);}
// ===== Bandingkan =====
function renderCompare(firstId){view='compare';
 if(!cmpA)cmpA={book:firstId||BOOKS[0].id,ch:0};
 if(!cmpB)cmpB={book:(BOOKS.find(b=>b.id!==cmpA.book)||BOOKS[0]).id,ch:0};
 const sel=(side,val)=>`<select onchange="${side}.book=this.value;${side}.ch=0;renderCompare()">
  ${BOOKS.map(b=>`<option value="${b.id}" ${b.id===val.book?'selected':''}>${esc(b.title)}</option>`).join('')}</select>
  <select onchange="${side}.ch=+this.value;renderCompare()">
  ${byId(val.book).chapters.map((c,i)=>`<option value="${i}" ${i===val.ch?'selected':''}>${esc(c.title)}</option>`).join('')}</select>`;
 const col=v=>{const b=byId(v.book),c=b.chapters[v.ch];
   if(c.file&&!c.blocks){if(!c._loading){c._loading=true;
     ensureChapter(b,v.ch).then(()=>{c._loading=false;if(view==='compare')renderCompare();})
      .catch(()=>{c._loading=false;});}
    return `<div class="col"><b>${esc(b.title)}</b><div class="meta">${esc(c.title)}</div>
    <p class="small">Memuat isi bab…</p></div>`;}
   const ar=chapterText(c,'ar'),tr=chapterText(c,'tr');
   return `<div class="col"><b>${esc(b.title)}</b><div class="meta">${esc(c.title)}</div>
   <div class="arabic" style="margin-top:8px">${esc(arDisp(ar))}</div><hr>
   <div class="trans">${esc(tr.slice(0,6000))}${tr.length>6000?'…':''}</div></div>`};
 app.innerHTML=header()+`<main><button class="back" onclick="renderMore()">← Lainnya</button>
 <h2>Bandingkan Dua Kitab</h2>
 <label class="lab">Kitab pertama</label>${sel('cmpA',cmpA)}
 <label class="lab">Kitab kedua</label>${sel('cmpB',cmpB)}
 <div class="cmp" style="margin-top:8px">${col(cmpA)}${col(cmpB)}</div>
 </main>`+nav();window.scrollTo(0,0);}
// ===== Riwayat & target khatam =====
function renderHistory(){view='history';
 const hist=LS.get('mahdi_history',[]),targets=LS.get('mahdi_targets',{});
 const rows=hist.slice(0,30).map(h=>{const b=byId(h.book);if(!b||!b.chapters[h.ch])return '';
  return `<button class="chapter" onclick="curBook=byId('${b.id}');openChapter(${h.ch})">
   <span><b>${esc(b.title)}</b><br><span class="meta">${esc(b.chapters[h.ch].title)} ·
   ${new Date(h.ts).toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</span></span>
   <span class="chev">›</span></button>`}).join('');
 const trows=BOOKS.map(b=>{const dn=doneOf(b.id).length,total=b.chapters.length,t=targets[b.id];
  let info='Belum ada target';
  if(t){const days=Math.max(1,Math.ceil((Date.now()-t.start)/86400000));
   const should=Math.min(total,Math.ceil(total/t.days*days));
   info='Target '+t.days+' hari · hari ke-'+days+' · seharusnya '+should+'/'+total+' bab'+
    (dn>=total?' · ✓ khatam':dn>=should?' · sesuai target':' · tertinggal, ayo lanjutkan');}
  return `<div class="panel"><b>${esc(b.title)}</b>
   <div class="progress"><i style="width:${Math.round(dn/total*100)}%"></i></div>
   <div class="meta">Selesai ${dn} dari ${total} bab · ${info}${t?' · <b style="color:var(--clay-d)">✓ Tersimpan</b>':''}</div>
   <div class="row" style="margin-top:8px">
    <input type="number" id="tg-${b.id}" min="1" max="365" placeholder="Hari" value="${t?t.days:''}" style="margin:0">
    <button class="btn btn2" onclick="setTarget('${b.id}')">${t?'Ubah Target':'Set Target Khatam'}</button></div></div>`}).join('');
 app.innerHTML=header()+`<main><button class="back" onclick="renderMore()">← Lainnya</button>
 <h2>Target Khatam</h2>
 ${trows}
 <h2 style="margin-top:22px">Riwayat Bacaan</h2>
 ${rows||'<div class="empty">Belum ada riwayat bacaan.</div>'}
 </main>`+nav();window.scrollTo(0,0);}
function setTarget(id){const v=+document.getElementById('tg-'+id).value;
 if(!v||v<1){toast('Isi jumlah hari target dulu');return;}
 const t=LS.get('mahdi_targets',{});t[id]={days:v,start:Date.now()};
 LS.set('mahdi_targets',t);toast('Target khatam tersimpan');renderHistory();}
// ===== Kelas baca bersama (lokal) =====
function renderClass(){view='class';const classes=LS.get('mahdi_classes',[]);
 const rows=classes.map((cl,ci)=>{const b=byId(cl.book);
  return `<div class="panel"><b>${esc(cl.name)}</b> <span class="badge">Kode: ${esc(cl.code)}</span>
  <div class="meta">Target bersama: ${b?esc(b.title):'-'}</div>
  ${cl.members.map((m,mi)=>`<div class="kv"><span>${esc(m.name)}</span>
   <span>${m.progress}% <button class="back" style="min-height:40px;padding:8px 12px" onclick="classProg(${ci},${mi})">ubah</button></span></div>`).join('')}
  <div class="row" style="margin-top:8px">
   <input type="text" id="cm-${ci}" placeholder="Nama anggota" style="margin:0">
   <button class="btn btn2" onclick="classAddMember(${ci})">Tambah Anggota</button></div></div>`}).join('');
 app.innerHTML=header()+`<main><button class="back" onclick="renderMore()">← Lainnya</button>
 <h2>Kelas Baca Bersama</h2>
 <div class="panel"><h3 style="margin-top:0">Buat kelas</h3>
  <label class="lab">Nama kelas</label><input type="text" id="cl-name" placeholder="Mis. Ngaji Ba’da Subuh">
  <label class="lab">Kitab target bersama</label>
  <select id="cl-book">${BOOKS.map(b=>`<option value="${b.id}">${esc(b.title)}</option>`).join('')}</select>
  <button class="btn" onclick="classCreate()">Buat Kelas</button></div>
 <div class="panel"><h3 style="margin-top:0">Gabung kelas</h3>
  <label class="lab">Kode kelas</label><input type="text" id="cl-code" placeholder="Mis. SANTRI-1234" style="text-transform:uppercase">
  <label class="lab">Nama Anda</label><input type="text" id="cl-myname" placeholder="Nama">
  <label class="lab">Kitab target bersama</label>
  <select id="cl-jbook">${BOOKS.map(b=>`<option value="${b.id}">${esc(b.title)}</option>`).join('')}</select>
  <button class="btn btn2" onclick="classJoin()">Gabung</button></div>
 ${rows}</main>`+nav();window.scrollTo(0,0);}
function classCreate(){const name=document.getElementById('cl-name').value.trim();
 if(!name){toast('Isi nama kelas dulu');return;}
 const code='SANTRI-'+Math.floor(1000+Math.random()*9000);
 const classes=LS.get('mahdi_classes',[]);
 classes.unshift({code,name,book:document.getElementById('cl-book').value,members:[]});
 LS.set('mahdi_classes',classes);toast('Kelas dibuat, kode '+code);renderClass();}
function classJoin(){const code=document.getElementById('cl-code').value.trim().toUpperCase();
 const me=document.getElementById('cl-myname').value.trim();
 if(!code||!me){toast('Isi kode kelas dan nama dulu');return;}
 const classes=LS.get('mahdi_classes',[]);
 let cl=classes.find(c=>c.code===code);
 if(!cl){cl={code,name:'Kelas '+code,book:document.getElementById('cl-jbook').value,members:[]};classes.unshift(cl);}
 if(!cl.members.some(m=>m.name===me))cl.members.push({name:me,progress:0});
 LS.set('mahdi_classes',classes);toast('Bergabung ke kelas '+code);renderClass();}
function classAddMember(ci){const v=document.getElementById('cm-'+ci).value.trim();
 if(!v){toast('Isi nama anggota');return;}
 const classes=LS.get('mahdi_classes',[]);classes[ci].members.push({name:v,progress:0});
 LS.set('mahdi_classes',classes);renderClass();}
function classProg(ci,mi){const classes=LS.get('mahdi_classes',[]);
 const cur=classes[ci].members[mi].progress;
 const v=prompt('Kemajuan '+classes[ci].members[mi].name+' (0–100%):',cur);
 if(v===null)return;classes[ci].members[mi].progress=Math.min(100,Math.max(0,+v||0));
 LS.set('mahdi_classes',classes);renderClass();}
// ===== Sertifikat =====
function renderCert(id){view='cert';const b=byId(id);
 const dn=doneOf(id).length,total=b.chapters.length;
 const name=LS.get('mahdi_name','');
 app.innerHTML=header()+`<main><button class="back" onclick="openBook('${id}')">← ${esc(b.title)}</button>
 <h2>Sertifikat Selesai Kitab</h2>
 ${dn<total?`<div class="empty">Kitab ini belum selesai (${dn} dari ${total} bab).<br>
   Tandai semua bab selesai untuk membuka sertifikat.
   <button class="btn" onclick="openBook('${id}')">Lanjutkan Membaca</button></div>`
 :`<div class="panel"><p class="small">Semua bab kitab ini sudah ditandai selesai. Tulis nama untuk sertifikat digitalnya.</p>
   <label class="lab">Nama pada sertifikat</label>
   <input type="text" id="cert-name" value="${esc(name)}" placeholder="Nama lengkap">
   <button class="btn" onclick="makeCert('${id}')">Buat Sertifikat</button>
   <div id="cert-out" style="margin-top:14px"></div></div>`}
 </main>`+nav();window.scrollTo(0,0);}
function makeCert(id){const b=byId(id);
 const name=document.getElementById('cert-name').value.trim();
 if(!name){toast('Isi nama dulu');return;}
 LS.set('mahdi_name',name);
 const cv=document.createElement('canvas');cv.width=1200;cv.height=850;
 const x=cv.getContext('2d');
 x.fillStyle='#0B5D46';x.fillRect(0,0,1200,850);
 x.strokeStyle='#D9B44A';x.lineWidth=10;x.strokeRect(36,36,1128,778);
 x.strokeStyle='rgba(247,239,210,.55)';x.lineWidth=2;x.strokeRect(58,58,1084,734);
 x.fillStyle='#F7EFD2';x.textAlign='center';
 x.font='700 54px Arial';x.fillText('SERTIFIKAT',600,190);
 x.font='30px Arial';x.fillStyle='#CFE6DA';
 x.fillText('Diberikan kepada',600,280);
 x.fillStyle='#D9B44A';x.font='700 64px Arial';x.fillText(name,600,375);
 x.fillStyle='#F7EFD2';x.font='32px Arial';
 x.fillText('atas selesainya membaca kitab',600,465);
 x.font='700 48px Arial';x.fillText(b.title,600,545);
 x.font='28px Arial';x.fillStyle='#CFE6DA';
 x.fillText('KITAB SANTRI · '+new Date().toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'}),600,660);
 x.font='24px Arial';x.fillText('(KITAB SANTRI)',600,715);
 cv.toBlob(async blob=>{const url=URL.createObjectURL(blob);
  document.getElementById('cert-out').innerHTML=
   `<img src="${url}" alt="Sertifikat" style="width:100%;border-radius:12px;border:1px solid var(--line)">
    <div class="row" style="margin-top:10px">
     <button class="btn" onclick="saveCert('${id}')">Simpan Gambar</button>
     <button class="btn btn2" onclick="shareCert('${id}')">Bagikan</button></div>`;
  window._certBlob=blob;},'image/png');}
function saveCert(id){const blob=window._certBlob;if(!blob)return;
 if(window.KitabSantriAndroid&&KitabSantriAndroid.saveBase64File){
  const r=new FileReader();r.onload=()=>{KitabSantriAndroid.saveBase64File('sertifikat-'+id+'.png',String(r.result).split(',')[1]);toast('Sertifikat disimpan ke folder Download')};
  r.readAsDataURL(blob);return;}
 try{if(window.KitabSantriAndroid&&KitabSantriAndroid.shareText){KitabSantriAndroid.shareText('Update KITAB SANTRI','Download update KITAB SANTRI: '+u);return;}}catch(e){}const a=document.createElement('a');a.href=URL.createObjectURL(blob);
 a.download='sertifikat-'+id+'.png';a.click();}
async function shareCert(id){const blob=window._certBlob;if(!blob)return;
 const f=new File([blob],'sertifikat-'+id+'.png',{type:'image/png'});
 if(navigator.canShare&&navigator.canShare({files:[f]})){
  try{await navigator.share({files:[f],title:'Sertifikat KITAB SANTRI'});return}catch(e){if(e.name==='AbortError')return;}}
 toast('Bagikan gambar tidak tersedia, gunakan Simpan Gambar');}
// ===== Toko / kitab baru =====
function renderStore(){view='store';const wa=LS.get('mahdi_wa','').replace(/[^0-9]/g,'');
 const waBtn=`<div class="panel" style="text-align:center"><span class="badge">Pengaduan</span>
  <p class="small">Ada kendala, kesalahan isi, atau saran untuk KITAB SANTRI? Sampaikan langsung ke pengembang.</p>
  <a class="btn" style="text-decoration:none;display:block;background:#25D366;color:#fff" target="_blank" rel="noopener" href="https://wa.me/6289675521808?text=${encodeURIComponent('Assalamualaikum, saya ingin menyampaikan pengaduan tentang aplikasi KITAB SANTRI.')}">💬 Pengaduan via WhatsApp<br><span style="font-size:15px;font-weight:700">089675521808</span></a></div>`;
 const st=appStats();
 app.innerHTML=header()+`<main><button class="back" onclick="renderMore()">← Lainnya</button>
 <h2>Gratis Penuh</h2>
 <div class="note">KITAB SANTRI sekarang <b>gratis penuh</b>. Tidak ada serial key, tidak ada trial, dan tidak ada pembayaran. Aplikasi langsung terbuka dan semua kitab bisa dibaca offline.</div>
 <div class="pricegrid">
  <div class="pricecard"><span class="badge">Gratis</span>
   <h3>Semua Kitab Terbuka</h3>
   <p class="small">Seluruh koleksi perpustakaan langsung bisa dibaca tanpa kunci, tanpa aktivasi, dan tanpa bayar.</p>
   <div class="harga">Harga: GRATIS</div>
   <ul><li>Langsung terbuka saat aplikasi dibuka</li>
   <li>Tersimpan di HP, bisa dibaca offline</li>
   <li>Bookmark, catatan, dan kemajuan tersimpan</li></ul>
  </div>
 </div>
 <div class="panel"><span class="badge">Sudah di HP Anda</span>
  <h3 style="margin:8px 0 4px">${st.books.toLocaleString('id-ID')} Kitab · ${st.chapters.toLocaleString('id-ID')} Bab · ${st.cats.toLocaleString('id-ID')} Kategori</h3>
  <p class="small">Angka ini konsisten dari data nyata aplikasi, tidak berubah-ubah. Kitab berlabel terjemahan pokok isi adalah ringkasan bab, bukan seluruh kitab kata per kata.</p>
  ${BOOKS.map(b=>`<div class="kv"><span>${esc(b.title)}</span><span>${b.chapters.length} bab · ±${readMinutes(b)} mnt · ${fmtKB(bookBytes(b))}</span></div>`).join('')}
  <button class="btn btn2" style="margin-top:10px" onclick="exportBookList()">Ekspor Daftar Kitab</button>
 </div>
 <div class="panel" style="text-align:center"><span class="badge">Donasi Seikhlasnya</span>
  <h3 style="margin:8px 0 4px">SeaBank</h3>
  <p style="font-size:22px;font-weight:800;letter-spacing:1px;margin:4px 0">901325874754</p>
  <p class="small">atas nama RIKI</p>
  <button class="btn btn2" onclick="navigator.clipboard&&navigator.clipboard.writeText('901325874754');toast('Nomor SeaBank disalin')">Salin Nomor SeaBank</button>
  <p style="font-style:italic;margin-top:14px">*Transfer seikhlasnya bisyaroh jasa dan upload aplikasi masuk ke playstore*</p>
 </div>
 ${waBtn}
 </main>`+nav();window.scrollTo(0,0);}
// ===== Lainnya: pengaturan, jadwal, cadangan =====
function renderMore(){view='more';applyTheme();
 const sched=LS.get('mahdi_schedule',{time:'',book:''});
 const menu=(fn,ic,t,d)=>`<button class="chapter" onclick="${fn}"><span class="no">${ic}</span>
  <span><b>${t}</b><br><span class="meta">${d}</span></span><span class="chev">›</span></button>`;
 app.innerHTML=header()+`<main><button class="back" onclick="renderHome()">← Perpustakaan</button>
 <h2>Lainnya</h2>
 <h2 class="sec">Bacaan Saya</h2>
 ${menu('renderBookmarks()','★','Bookmark','Bab yang Anda simpan')}
 ${menu('openLast()','◷','Terakhir Dibaca','Lanjut dari bacaan terakhir')}
 ${menu('renderStats()','▥','Statistik Bacaan','Bab selesai, hari membaca, catatan')}
 ${menu('renderHistory()','◎','Riwayat & Target Khatam','Kemajuan dan target selesai kitab')}
 <h2 class="sec">Alat & Kitab</h2>
 ${menu('renderKasus()','§','Cari Hukum per Kata Kunci','Ketik kata kunci hukum, tampil hukum terkait berujukan kitab')}
 ${menu('renderTanya()','✦','Cari Jawaban per Kata Kunci Hukum','Ketik kata kunci hukum, jawaban langsung berujukan')}
 ${menu('renderKisah()','🌟','Kisah Islami','Kisah anak, 25 nabi, dan ulama + audio suara + rujukan')}
 ${menu('renderQuiz()','✎','Kuis Kitab','Nahwu, Shorof, Fiqih, Hadits, Akhlak, Tasawuf, Tafsir, Ilmu Mantiq')}
 ${menu('renderNahwu()','ن','Nahwu Sharaf','Analisis nahwu & sharaf kata per kata di atas teks Arab')}
  ${menu('renderHaid()','❦','Hitung Haid, Nifas & Wiladah','Hitung masa haid/nifas/wiladah, kapan mandi wajib, niat, cara & rujukan')}
 ${menu('renderUnduhan()','📥','Daftar Unduhan Kitab','Teks Arab kitab besar — ketuk untuk cara mengunduhnya')}
 ${menu('renderCompare()','⧉','Bandingkan Dua Kitab','Dua kitab berdampingan')}
 ${menu('renderClass()','⚑','Kelas Baca Bersama','Target bersama, dicatat di HP ini')}
 ${menu("renderCert(BOOKS[0].id)",'🏅','Sertifikat','Untuk kitab yang sudah selesai')}
  ${menu('renderStore()','✚','Gratis & Donasi','Semua kitab gratis, donasi SeaBank seikhlasnya')}
  ${menu('bagikanApk()','📲','Bagikan APK','Kirim teks + link unduh KITAB SANTRI ke teman')}
 <a class="chapter" style="text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/6289675521808?text=Assalamualaikum%2C%20saya%20ingin%20menyampaikan%20pengaduan%20tentang%20aplikasi%20KITAB%20SANTRI."><span class="no">💬</span>
  <span><b>Pengaduan via WhatsApp</b><br><span class="meta">089675521808 — kendala, kesalahan isi, atau saran</span></span><span class="chev">›</span></a>
 ${menu('replayTour()','🎓','Tur Pengenalan','Putar lagi tur singkat aplikasi')}
 ${menu('exportBookList()','📤','Ekspor Daftar Kitab','Simpan daftar kitab sebagai berkas teks')}
 <details class="fold"><summary>Pengaturan — tema, jadwal, cadangan, penjual</summary>
 <div class="panel"><h3 style="margin-top:0">Tampilan & Bacaan</h3>
  <label class="lab">Tema tampilan</label>
  <div class="seg">
   <button class="${theme==='light'?'on':''}" onclick="setTheme('light')">Terang</button>
   <button class="${theme==='sepia'?'on':''}" onclick="setTheme('sepia')">Sepia</button>
   <button class="${theme==='dark'?'on':''}" onclick="setTheme('dark')">Gelap</button>
   <button class="${theme==='auto'?'on':''}" onclick="setTheme('auto')">Ikuti HP</button></div>
  <div class="switchrow"><div class="grow"><b>Layar tetap menyala saat membaca</b>
   <div class="meta">Layar tidak mati sendiri selama halaman baca terbuka</div></div>
   <input type="checkbox" ${LS.get('mahdi_wakelock',false)?'checked':''} onchange="LS.set('mahdi_wakelock',this.checked);applyWakeLock();toast(this.checked?'Layar tetap menyala saat membaca':'Layar kembali normal')"></div>
  <div class="switchrow"><div class="grow"><b>Mode pemula</b>
   <div class="meta">Huruf lebih besar, kitab dasar ditandai, tampilan disederhanakan</div></div>
   <input type="checkbox" ${beginner?'checked':''} onchange="setBeginner(this.checked)"></div>
  <div class="kv"><span>Ukuran huruf Arab</span><span>${arSize}
   <button class="back" style="min-height:40px;min-width:40px;padding:8px 12px" onclick="arSize=Math.max(20,arSize-2);LS.set('mahdi_arsize',arSize);renderMore()">−</button>
   <button class="back" style="min-height:40px;min-width:40px;padding:8px 12px" onclick="arSize=Math.min(44,arSize+2);LS.set('mahdi_arsize',arSize);renderMore()">+</button></span></div>
  <div class="kv"><span>Ukuran huruf terjemahan</span><span>${trSize}
   <button class="back" style="min-height:40px;min-width:40px;padding:8px 12px" onclick="trSize=Math.max(13,trSize-1);LS.set('mahdi_trsize',trSize);renderMore()">−</button>
   <button class="back" style="min-height:40px;min-width:40px;padding:8px 12px" onclick="trSize=Math.min(26,trSize+1);LS.set('mahdi_trsize',trSize);renderMore()">+</button></span></div>
 </div>
 <div class="panel"><h3 style="margin-top:0">Jadwal Ngaji Harian</h3>
  <label class="lab">Jam pengingat</label>
  <input type="time" id="sched-time" value="${esc(sched.time||'')}">
  <label class="lab">Kitab yang dibaca</label>
  <select id="sched-book"><option value="">— bebas —</option>
  ${BOOKS.map(b=>`<option value="${b.id}" ${sched.book===b.id?'selected':''}>${esc(b.title)}</option>`).join('')}</select>
  <button class="btn btn2" onclick="saveSchedule()">Simpan Jadwal</button>
  <p class="small">Pengingat tampil di dalam aplikasi saat aplikasi dibuka melewati jamnya. Notifikasi sistem hanya bila perangkat dan browser mengizinkan.</p>
 </div>
 <div class="panel"><h3 style="margin-top:0">Cadangan Data</h3>
  <p class="small">Ekspor bookmark, catatan, riwayat, kemajuan, target, kelas, dan pengaturan sebagai berkas. Impor berkas yang sama untuk memulihkannya, misalnya setelah ganti HP.</p>
  <div class="row"><button class="btn btn2" onclick="exportData()">Ekspor Cadangan</button>
  <button class="btn btn2" onclick="document.getElementById('imp').click()">Impor Cadangan</button></div>
  <input type="file" id="imp" accept=".json,application/json" style="display:none" onchange="importData(this)">
 </div>
 <div class="panel"><h3 style="margin-top:0">Penjual</h3>
  <label class="lab">Nomor WhatsApp penjual (diisi penjual)</label>
  <input type="text" id="wa-num" value="${esc(LS.get('mahdi_wa',''))}" placeholder="Mis. 62812xxxxxxx" inputmode="tel">
  <button class="btn btn2" onclick="LS.set('mahdi_wa',document.getElementById('wa-num').value.trim());toast('Nomor WhatsApp tersimpan')">Simpan Nomor</button>
  <label class="lab">Nama Anda (untuk sertifikat)</label>
  <input type="text" id="my-name" value="${esc(LS.get('mahdi_name',''))}" placeholder="Nama lengkap">
  <button class="btn btn2" onclick="LS.set('mahdi_name',document.getElementById('my-name').value.trim());toast('Nama tersimpan')">Simpan Nama</button>
 </div>
 </details>
 <p class="small">KITAB SANTRI · ${BOOKS.length.toLocaleString('id-ID')} kitab. Semua data Anda tersimpan di HP ini saja.</p>
 </main>`+nav();window.scrollTo(0,0);}
function setTheme(t){theme=t;LS.set('mahdi_theme',t);applyTheme();renderMore();}
function setBeginner(v){beginner=v;LS.set('mahdi_beginner',v);applyTheme();
 if(v){cat='Untuk Pemula'}else if(cat==='Untuk Pemula'){cat='Semua'}renderMore();}
function saveSchedule(){const time=document.getElementById('sched-time').value;
 const book=document.getElementById('sched-book').value;
 LS.set('mahdi_schedule',{time,book});LS.set('mahdi_sched_shown','');
 if(time&&'Notification' in window&&Notification.permission==='default')
  Notification.requestPermission().catch(()=>{});
 toast(time?'Jadwal ngaji tersimpan: '+time:'Jadwal dimatikan');}
const BACKUP_KEYS=['mahdi_bookmarks','mahdi_notes','mahdi_history','mahdi_done','mahdi_targets',
 'mahdi_classes','mahdi_last','mahdi_booklast','mahdi_mode','mahdi_arsize','mahdi_trsize',
 'mahdi_theme','mahdi_beginner','mahdi_schedule','mahdi_name','mahdi_wa','mahdi_wakelock',
 'mahdi_arfont','mahdi_lineh','mahdi_harakat','mahdi_tour_done','mahdi_quiz_history','mahdi_tanya_history',
 'mahdi_prayer_loc','mahdi_prayer_reminder','mahdi_tasbih','mahdi_ramadan_reminder',
 'mahdi_ramadan_juz','mahdi_puasa_log','mahdi_ramadan_check','mahdi_zakat_fitrah'];
function exportData(){const data={app:'mahdi-kitab',exportedAt:new Date().toISOString()};
 BACKUP_KEYS.forEach(k=>{const v=LS.get(k,null);if(v!==null)data[k]=v;});
 const txt=JSON.stringify(data,null,2);
 if(window.KitabSantriAndroid&&KitabSantriAndroid.saveTextFile){KitabSantriAndroid.saveTextFile('cadangan-kitab-santri.json',txt);toast('Cadangan disimpan ke folder Download');return;}
 const blob=new Blob([txt],{type:'application/json'});
 try{if(window.KitabSantriAndroid&&KitabSantriAndroid.shareText){KitabSantriAndroid.shareText('Update KITAB SANTRI','Download update KITAB SANTRI: '+u);return;}}catch(e){}const a=document.createElement('a');a.href=URL.createObjectURL(blob);
 a.download='cadangan-kitab-santri.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('Cadangan diekspor');}
function importData(input){const f=input.files&&input.files[0];if(!f)return;
 f.text().then(t=>{const data=JSON.parse(t);
  if(data.app!=='mahdi-kitab')throw new Error('bukan cadangan KITAB SANTRI');
  BACKUP_KEYS.forEach(k=>{if(k in data)LS.set(k,data[k]);});
  mode=LS.get('mahdi_mode','both');arSize=+LS.get('mahdi_arsize',26)||26;
  trSize=+LS.get('mahdi_trsize',17)||17;theme=LS.get('mahdi_theme','light');
  beginner=!!LS.get('mahdi_beginner',false);
  arFont=LS.get('mahdi_arfont','amiri');lineH=+LS.get('mahdi_lineh',2.25)||2.25;
  harakat=LS.get('mahdi_harakat',true)!==false;applyTheme();
  toast('Cadangan berhasil diimpor');renderMore();})
 .catch(()=>toast('Berkas cadangan tidak valid'));input.value='';}


// ===== 1.9.0: jam, sholat, Hijriah, kiblat, tasbih, doa =====
const CITIES=[
 ['Tangerang',-6.1783,106.6319,7],['Jakarta',-6.2088,106.8456,7],
 ['Bogor',-6.5971,106.8060,7],['Depok',-6.4025,106.7942,7],
 ['Bekasi',-6.2383,106.9756,7],['Bandung',-6.9175,107.6191,7],
 ['Semarang',-6.9667,110.4167,7],['Yogyakarta',-7.7956,110.3695,7],
 ['Surabaya',-7.2575,112.7521,7],['Medan',3.5952,98.6722,7],
 ['Palembang',-2.9761,104.7754,7],['Banjarmasin',-3.3194,114.5908,8],
 ['Makassar',-5.1477,119.4327,8],['Denpasar',-8.6705,115.2126,8],
 ['Manado',1.4748,124.8421,8],['Jayapura',-2.5502,140.7181,9]];
function prayerLoc(){const d={city:'Tangerang',lat:-6.1783,lng:106.6319,tz:7};
 const v=LS.get('mahdi_prayer_loc',d);
 return {city:v.city||d.city,lat:+v.lat||d.lat,lng:+v.lng||d.lng,tz:+v.tz||d.tz};}
const rad=d=>d*Math.PI/180,deg=r=>r*180/Math.PI;
const fixAngle=a=>((a%360)+360)%360,fixHour=h=>((h%24)+24)%24;
function julianDay(date){let y=date.getFullYear(),m=date.getMonth()+1;const d=date.getDate();
 if(m<=2){y--;m+=12;}
 const A=Math.floor(y/100),B=2-A+Math.floor(A/4);
 return Math.floor(365.25*(y+4716))+Math.floor(30.6001*(m+1))+d+B-1524.5;}
function sunPos(jd){const D=jd-2451545;
 const g=fixAngle(357.529+0.98560028*D),q=fixAngle(280.459+0.98564736*D);
 const L=fixAngle(q+1.915*Math.sin(rad(g))+0.020*Math.sin(rad(2*g)));
 const e=23.439-0.00000036*D;
 let RA=deg(Math.atan2(Math.cos(rad(e))*Math.sin(rad(L)),Math.cos(rad(L))))/15;
 RA=fixHour(RA);
 const decl=deg(Math.asin(Math.sin(rad(e))*Math.sin(rad(L))));
 let eqt=q/15-RA;if(eqt>12)eqt-=24;if(eqt<-12)eqt+=24;
 return {decl,eqt};}
function prayerTimes(date,loc){
 loc=loc||prayerLoc();
 const jd=julianDay(date),sp=sunPos(jd);
 const transit=12-sp.eqt-loc.lng/15+loc.tz;
 const hourAngle=alt=>{
  const c=(Math.sin(rad(alt))-Math.sin(rad(loc.lat))*Math.sin(rad(sp.decl)))/
   (Math.cos(rad(loc.lat))*Math.cos(rad(sp.decl)));
  if(c<-1||c>1)return null;
  return deg(Math.acos(c))/15;};
 const at=(alt,dir)=>{const h=hourAngle(alt);return h===null?null:transit+dir*h;};
 const asrAlt=deg(Math.atan(1/(1+Math.tan(rad(Math.abs(loc.lat-sp.decl))))));
 const raw=[
  ['Imsak',at(-20,-1),-8],['Subuh',at(-20,-1),2],['Terbit',at(-0.833,-1),-2],
  ['Dhuha',at(4.5,-1),2],['Dzuhur',transit,2],['Ashar',at(asrAlt,1),2],
  ['Maghrib',at(-0.833,1),2],['Isya',at(-18,1),2]];
 return raw.filter(x=>x[1]!==null).map(([name,h,ikhtiyat])=>{
  const mins=Math.ceil((fixHour(h)*60)+ikhtiyat);
  const d=new Date(date);d.setHours(0,mins,0,0);
  return {name,date:d,mins:((mins%1440)+1440)%1440,
   time:String(Math.floor((((mins%1440)+1440)%1440)/60)).padStart(2,'0')+':'+
    String(((mins%60)+60)%60).padStart(2,'0')};});}
function nextPrayer(now){
 now=now||new Date();
 const names=['Subuh','Dzuhur','Ashar','Maghrib','Isya'];
 const today=prayerTimes(now).filter(p=>names.includes(p.name));
 const found=today.find(p=>p.date>now);
 if(found)return {...found,tomorrow:false};
 const tmr=new Date(now);tmr.setDate(tmr.getDate()+1);
 const first=prayerTimes(tmr).find(p=>p.name==='Subuh');
 return {...first,tomorrow:true};}
function fmtCountdown(ms){if(ms<0)ms=0;const s=Math.floor(ms/1000);
 const h=Math.floor(s/3600),m=Math.floor(s%3600/60),d=s%60;
 return (h?h+' jam ':'')+m+' menit '+String(d).padStart(2,'0')+' detik';}
function hijriParts(date){
 for(const cal of ['islamic-umalqura','islamic','islamic-civil']){
  try{const parts=new Intl.DateTimeFormat('en-u-ca-'+cal,
   {day:'numeric',month:'numeric',year:'numeric'}).formatToParts(date);
   const o={};parts.forEach(p=>o[p.type]=p.value);
   if(o.day&&o.month&&o.year)return {d:+o.day,m:+o.month,y:+o.year,cal};}catch(e){}}
 return null;}
const HIJRI_MONTHS=['Muharram','Safar','Rabiul Awal','Rabiul Akhir','Jumadil Awal',
 'Jumadil Akhir','Rajab','Syaban','Ramadhan','Syawal','Dzulqaidah','Dzulhijjah'];
const HIJRI_HOLIDAYS={'1-1':'Tahun Baru Hijriah','1-10':'Hari Asyura',
 '3-12':'Maulid Nabi Muhammad ﷺ','7-27':'Isra Mikraj','9-1':'Awal Ramadhan',
 '9-17':'Nuzulul Quran','10-1':'Idul Fitri','12-9':'Hari Arafah',
 '12-10':'Idul Adha','12-11':'Hari Tasyrik','12-12':'Hari Tasyrik','12-13':'Hari Tasyrik'};
function hijriText(date){const h=hijriParts(date||new Date());
 return h?h.d+' '+HIJRI_MONTHS[h.m-1]+' '+h.y+' H':'Tanggal Hijriah tidak tersedia';}
let hijriCursor=null;
function hijriMonthDays(y,m){
 let found=null;
 for(let off=-500;off<=500&&!found;off++){
  const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+off);
  const h=hijriParts(d);if(h&&h.y===y&&h.m===m)found=d;}
 if(!found)return [];
 let start=new Date(found);
 while(true){const prev=new Date(start);prev.setDate(prev.getDate()-1);
  const h=hijriParts(prev);if(!h||h.y!==y||h.m!==m)break;start=prev;}
 const days=[];let cur=new Date(start);
 while(true){const h=hijriParts(cur);if(!h||h.y!==y||h.m!==m)break;
  days.push({date:new Date(cur),h});cur.setDate(cur.getDate()+1);}
 return days;}
function qiblaBearing(loc){loc=loc||prayerLoc();
 const kaLat=rad(21.4225),kaLng=rad(39.8262),lat=rad(loc.lat),dlng=kaLng-rad(loc.lng);
 const y=Math.sin(dlng),x=Math.cos(lat)*Math.tan(kaLat)-Math.sin(lat)*Math.cos(dlng);
 return fixAngle(deg(Math.atan2(y,x)));}
function compassName(d){return ['Utara','Timur Laut','Timur','Tenggara','Selatan',
 'Barat Daya','Barat','Barat Laut'][Math.round(d/45)%8];}
function ibadahCardHtml(){
 const now=new Date(),loc=prayerLoc(),next=nextPrayer(now);
 return `<section class="ibadahcard" aria-label="Jam dan waktu sholat">
  <div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start">
   <div><div class="clock" data-clock>${now.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}</div>
   <div>${now.toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</div>
   <div class="hijri">${hijriText(now)}</div></div>
   <div style="font-size:34px">☾</div></div>
  <button class="nextp" style="width:100%;text-align:left;color:inherit" onclick="renderPrayer()">
   <span>Sholat berikutnya di <b>${esc(loc.city)}</b></span><br>
   <b style="font-size:20px">${next.name} ${next.time}${next.tomorrow?' (besok)':''}</b><br>
   <span data-countdown>dalam ${fmtCountdown(next.date-now)}</span>
   <span style="float:right">›</span></button>
  <button class="nextp" style="width:100%;text-align:left;color:inherit" onclick="renderRamadan()">
   <span>🌙 <b>Ramadhan</b> · ${ramadanCountdownText(now)}</span>
   <span style="float:right">›</span></button>
  <div class="ibadahgrid">
   <button onclick="renderQuran()"><span>📖</span>Al-Qur'an</button>
   <button onclick="renderQiraah()"><span>🎧</span>Murotal</button>
   <button onclick="renderTajwid()"><span>🔤</span>Tajwid</button>
   <button onclick="renderPrayer()"><span>🕌</span>Jadwal Sholat</button>
   <button onclick="renderHijri()"><span>📅</span>Kalender Islam</button>
   <button onclick="renderQibla()"><span>🧭</span>Arah Kiblat</button>
   <button onclick="renderTasbih()"><span>📿</span>Dzikir</button>
   <button onclick="renderRamadan()"><span>🌙</span>Ramadhan</button>
   <button onclick="renderDoa()"><span>🤲</span>Doa Harian</button>
   <button onclick="renderKisah()"><span>🌟</span>Kisah Islami</button>
  </div>
 </section>`;}
function savePrayerLoc(){const sel=document.getElementById('prayer-city');
 let loc;
 if(sel.value==='custom'){
  loc={city:document.getElementById('prayer-city-name').value.trim()||'Lokasi khusus',
   lat:+document.getElementById('prayer-lat').value,
   lng:+document.getElementById('prayer-lng').value,
   tz:+document.getElementById('prayer-tz').value};
  if(!(loc.lat>=-90&&loc.lat<=90&&loc.lng>=-180&&loc.lng<=180)){
   toast('Koordinat tidak valid');return;}
 }else{const c=CITIES[+sel.value];loc={city:c[0],lat:c[1],lng:c[2],tz:c[3]};}
 LS.set('mahdi_prayer_loc',loc);toast('Lokasi jadwal: '+loc.city);renderPrayer();}
function useMyLocation(){
 if(!navigator.geolocation){toast('Lokasi perangkat tidak tersedia');return;}
 toast('Mencari lokasi…');
 navigator.geolocation.getCurrentPosition(p=>{
  const tz=-new Date().getTimezoneOffset()/60;
  LS.set('mahdi_prayer_loc',{city:'Lokasi saya',lat:+p.coords.latitude.toFixed(5),
   lng:+p.coords.longitude.toFixed(5),tz});
  toast('Lokasi perangkat dipakai');renderPrayer();
 },()=>toast('Izin lokasi ditolak, lokasi lama tetap dipakai'),
 {timeout:10000,maximumAge:600000});}
function renderPrayer(){view='prayer';applyTheme();
 const now=new Date(),loc=prayerLoc(),times=prayerTimes(now,loc),next=nextPrayer(now);
 const remind=LS.get('mahdi_prayer_reminder',{on:false,before:5});
 const cityIdx=CITIES.findIndex(c=>c[0]===loc.city&&Math.abs(c[1]-loc.lat)<.001);
 app.innerHTML=header()+`<main><button class="back" onclick="renderHome()">← Beranda</button>
 <h2>Jadwal Sholat</h2>
 <div class="ibadahcard"><div class="clock" data-clock>${now.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}</div>
 <div>${now.toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</div>
 <div class="hijri">${hijriText(now)}</div>
 <div class="nextp">Berikutnya <b>${next.name} ${next.time}${next.tomorrow?' (besok)':''}</b><br>
 <span data-countdown>dalam ${fmtCountdown(next.date-now)}</span></div></div>
 <div class="prayergrid">${times.map(p=>{
  const isNext=p.name===next.name&&!next.tomorrow;
  return `<div class="prayercard ${isNext?'next':''} ${p.date<=now&&!isNext?'passed':''}">
   <span><b>${p.name}</b>${isNext?'<br><span class="meta">berikutnya</span>':''}</span>
   <span class="ptime">${p.time}</span></div>`;}).join('')}</div>
 <div class="note">Dihitung di HP dari koordinat <b>${esc(loc.city)}</b>
 (${loc.lat}, ${loc.lng}, UTC${loc.tz>=0?'+':''}${loc.tz}) dengan metode Kemenag RI:
 Subuh 20°, Isya 18°, Ashar mazhab Syafi'i, ikhtiyat 2 menit. Hasil bisa berbeda
 1–2 menit dari jadwal resmi setempat, jadi tetap cek jadwal masjid/kemenag terdekat.</div>
 <div class="panel"><h3 style="margin-top:0">Lokasi Jadwal</h3>
  <label class="lab">Kota</label>
  <select id="prayer-city" onchange="document.getElementById('custom-loc').style.display=this.value==='custom'?'block':'none'">
   ${CITIES.map((c,i)=>`<option value="${i}" ${i===cityIdx?'selected':''}>${c[0]}</option>`).join('')}
   <option value="custom" ${cityIdx<0?'selected':''}>Koordinat khusus…</option></select>
  <div id="custom-loc" style="display:${cityIdx<0?'block':'none'}">
   <label class="lab">Nama lokasi</label><input type="text" id="prayer-city-name" value="${esc(loc.city)}">
   <div class="row"><div><label class="lab">Lintang</label>
   <input type="number" step="any" id="prayer-lat" value="${loc.lat}"></div>
   <div><label class="lab">Bujur</label>
   <input type="number" step="any" id="prayer-lng" value="${loc.lng}"></div></div>
   <label class="lab">Zona waktu</label><select id="prayer-tz">
    <option value="7" ${loc.tz===7?'selected':''}>WIB (UTC+7)</option>
    <option value="8" ${loc.tz===8?'selected':''}>WITA (UTC+8)</option>
    <option value="9" ${loc.tz===9?'selected':''}>WIT (UTC+9)</option></select>
  </div>
  <div class="row"><button class="btn" onclick="savePrayerLoc()">Simpan Lokasi</button>
  <button class="btn btn2" onclick="useMyLocation()">Pakai Lokasi HP</button></div>
 </div>
 <div class="panel"><h3 style="margin-top:0">Pengingat Waktu Sholat</h3>
  <div class="switchrow"><div class="grow"><b>Ingatkan saya</b>
  <div class="meta">Pengingat tampil saat aplikasi terbuka; notifikasi sistem bila diizinkan perangkat.</div></div>
  <input type="checkbox" ${remind.on?'checked':''}
   onchange="setPrayerReminder(this.checked,document.getElementById('remind-before').value)"></div>
  <label class="lab">Ingatkan sebelum waktu sholat</label>
  <select id="remind-before" onchange="setPrayerReminder(${remind.on?'true':'false'},this.value)">
   ${[0,5,10,15].map(m=>`<option value="${m}" ${+remind.before===m?'selected':''}>${m===0?'Tepat waktu':m+' menit sebelumnya'}</option>`).join('')}
  </select>
  <button class="btn btn2" onclick="testPrayerReminder()">Coba Pengingat</button>
 </div>
 <div class="ibadahgrid">
  <button onclick="renderHijri()"><span>📅</span>Kalender Islam</button>
  <button onclick="renderQibla()"><span>🧭</span>Arah Kiblat</button>
  <button onclick="renderTasbih()"><span>📿</span>Dzikir</button>
  <button onclick="renderRamadan()"><span>🌙</span>Ramadhan</button>
  <button onclick="renderDoa()"><span>🤲</span>Doa Harian</button>
  <button onclick="renderHome()"><span>📖</span>Baca Kitab</button></div>
 </main>`+nav();window.scrollTo(0,0);}
function setPrayerReminder(on,before){
 LS.set('mahdi_prayer_reminder',{on:!!on,before:+before||0});
 if(on&&'Notification' in window&&Notification.permission==='default')
  Notification.requestPermission().catch(()=>{});
 toast(on?'Pengingat sholat menyala':'Pengingat sholat mati');}
function testPrayerReminder(){const n=nextPrayer();
 notifyPrayer('Pengingat sholat','Berikutnya '+n.name+' pukul '+n.time+' di '+prayerLoc().city);}
function notifyPrayer(title,body){toast(title+': '+body);
 try{if('Notification' in window&&Notification.permission==='granted')
  new Notification(title,{body});}catch(e){}
 try{if(navigator.vibrate)navigator.vibrate([180,80,180]);}catch(e){}}
function checkPrayerReminder(now){
 const r=LS.get('mahdi_prayer_reminder',{on:false,before:5});
 if(!r.on)return;
 const next=nextPrayer(now),due=new Date(next.date.getTime()-(+r.before||0)*60000);
 const key=next.date.toISOString().slice(0,10)+'-'+next.name+'-'+(+r.before||0);
 if(now>=due&&now<next.date.getTime()+60000&&LS.get('mahdi_prayer_shown','')!==key){
  LS.set('mahdi_prayer_shown',key);
  notifyPrayer('Waktu sholat '+(+r.before?+r.before+' menit lagi':'tiba'),
   next.name+' pukul '+next.time+' di '+prayerLoc().city);}}
function renderHijri(){view='hijri';applyTheme();
 const today=new Date(),th=hijriParts(today);
 if(!hijriCursor&&th)hijriCursor={y:th.y,m:th.m};
 const cur=hijriCursor||{y:1447,m:1},days=hijriMonthDays(cur.y,cur.m);
 const firstDow=days.length?(days[0].date.getDay()+6)%7:0;
 const holidays=days.filter(x=>HIJRI_HOLIDAYS[x.h.m+'-'+x.h.d]);
 app.innerHTML=header()+`<main><button class="back" onclick="renderHome()">← Beranda</button>
 <h2>Kalender Islam</h2>
 <div class="ibadahcard"><div class="clock" data-clock>${today.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}</div>
 <div class="hijri" style="font-size:20px">${hijriText(today)}</div>
 <div>${today.toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</div></div>
 <div class="calhead"><button aria-label="Bulan sebelumnya" onclick="moveHijri(-1)">‹</button>
 <h3>${HIJRI_MONTHS[cur.m-1]} ${cur.y} H</h3>
 <button aria-label="Bulan berikutnya" onclick="moveHijri(1)">›</button></div>
 <div class="calgrid">${['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(d=>`<div class="dow">${d}</div>`).join('')}
 ${'<div class="calblank"></div>'.repeat(firstDow)}
 ${days.map(x=>{const hol=HIJRI_HOLIDAYS[x.h.m+'-'+x.h.d];
  const isToday=x.date.toDateString()===today.toDateString();
  return `<div class="calday ${isToday?'today':''} ${hol?'holiday':''}"><b>${x.h.d}</b>
   <span>${x.date.getDate()} ${x.date.toLocaleDateString('id-ID',{month:'short'})}</span>
   ${hol?`<span class="hol">${esc(hol)}</span>`:''}</div>`;}).join('')}</div>
 ${holidays.length?`<h2 class="sec">Hari Besar Bulan Ini</h2>${holidays.map(x=>
  `<div class="kv"><span>${x.h.d} ${HIJRI_MONTHS[x.h.m-1]} ${x.h.y} H</span>
   <b>${esc(HIJRI_HOLIDAYS[x.h.m+'-'+x.h.d])}</b></div>`).join('')}`:
  '<p class="small">Tidak ada hari besar Islam yang dicatat pada bulan ini.</p>'}
 <div class="note">Kalender memakai perhitungan Ummul Qura dari perangkat. Awal Ramadhan,
 Idul Fitri, dan Idul Adha di Indonesia mengikuti penetapan pemerintah, bisa berbeda satu hari.</div>
 <button class="btn btn2" onclick="hijriCursor=null;renderHijri()">Kembali ke Bulan Ini</button>
 </main>`+nav();window.scrollTo(0,0);}
function moveHijri(d){let {y,m}=hijriCursor;m+=d;
 if(m<1){m=12;y--;}if(m>12){m=1;y++;}
 hijriCursor={y,m};renderHijri();}
let qiblaHeading=null;
function renderQibla(){view='qibla';applyTheme();
 const loc=prayerLoc(),b=qiblaBearing(loc);
 const needle=qiblaHeading===null?b:fixAngle(b-qiblaHeading);
 app.innerHTML=header()+`<main><button class="back" onclick="renderHome()">← Beranda</button>
 <h2>Arah Kiblat</h2>
 <div class="panel" style="text-align:center">
  <div class="meta">Dari ${esc(loc.city)} (${loc.lat}, ${loc.lng})</div>
  <div style="font-size:34px;font-weight:800;color:var(--clay-d)">${b.toFixed(1).replace('.',',')}°</div>
  <div>dari Utara, ke arah <b>${compassName(b)}</b></div>
  <div class="compass"><span class="cardinal n">U</span><span class="cardinal e">T</span>
   <span class="cardinal s">S</span><span class="cardinal w">B</span>
   <div class="qibla-needle" id="qibla-needle" style="transform:rotate(${needle}deg)"></div>
   <div class="hub"></div></div>
  <p class="small" id="qibla-status">${qiblaHeading===null?
   'Panah emas menunjukkan arah kiblat bila bagian atas HP diarahkan ke Utara. Ketuk tombol kompas bila HP mendukung sensor arah.':
   'Kompas HP aktif. Putar badan sampai panah emas lurus ke atas.'}</p>
  <button class="btn" onclick="startCompass()">Aktifkan Kompas HP</button>
  <button class="btn btn2" style="margin-top:8px" onclick="renderPrayer()">Ubah Lokasi</button>
 </div>
 <div class="note">Arah dihitung dari koordinat lokasi ke Ka'bah di Makkah. Sensor kompas HP
 bisa terganggu logam dan casing magnet, jadi jauhkan dari benda magnet.</div>
 </main>`+nav();window.scrollTo(0,0);}
async function startCompass(){
 try{
  if(typeof DeviceOrientationEvent!=='undefined'&&
   typeof DeviceOrientationEvent.requestPermission==='function'){
   const p=await DeviceOrientationEvent.requestPermission();
   if(p!=='granted'){toast('Izin kompas ditolak');return;}}
  const handler=e=>{
   let h=null;
   if(typeof e.webkitCompassHeading==='number')h=e.webkitCompassHeading;
   else if(e.absolute&&typeof e.alpha==='number')h=fixAngle(360-e.alpha);
   if(h===null)return;
   qiblaHeading=h;
   const n=document.getElementById('qibla-needle'),s=document.getElementById('qibla-status');
   if(n)n.style.transform='rotate('+fixAngle(qiblaBearing()-h)+'deg)';
   if(s)s.textContent='Kompas HP aktif. Putar badan sampai panah emas lurus ke atas.';};
  window.addEventListener('deviceorientationabsolute',handler,true);
  window.addEventListener('deviceorientation',handler,true);
  toast('Kompas diaktifkan, putar HP perlahan');
 }catch(e){toast('Kompas tidak tersedia di perangkat ini');}}
const DZIKIR=[
 ['Subhanallah','سُبْحَانَ اللهِ','Mahasuci Allah'],
 ['Alhamdulillah','اَلْحَمْدُ لِلّٰهِ','Segala puji bagi Allah'],
 ['Allahu Akbar','اَللهُ أَكْبَرُ','Allah Mahabesar'],
 ['La ilaha illallah','لَا إِلٰهَ إِلَّا اللهُ','Tiada tuhan selain Allah'],
 ['Astaghfirullah','أَسْتَغْفِرُ اللهَ','Aku memohon ampun kepada Allah'],
 ['Shalawat Nabi','اَللّٰهُمَّ صَلِّ عَلَى مُحَمَّدٍ','Ya Allah, limpahkan shalawat kepada Nabi Muhammad']];
let dzikirIdx=0,dzikirTarget=33;
function renderTasbih(){view='tasbih';applyTheme();
 const all=LS.get('mahdi_tasbih',{}),count=all[DZIKIR[dzikirIdx][0]]||0;
 app.innerHTML=header()+`<main><button class="back" onclick="renderHome()">← Beranda</button>
 <h2>Dzikir Penghitung</h2>
 <div class="kw">${DZIKIR.map((d,i)=>`<button class="qapil" onclick="dzikirIdx=${i};renderTasbih()">${d[0]}</button>`).join('')}</div>
 <div class="panel" style="text-align:center">
  <div class="arabic" style="text-align:center;font-size:34px">${DZIKIR[dzikirIdx][1]}</div>
  <b>${DZIKIR[dzikirIdx][0]}</b><div class="meta">${DZIKIR[dzikirIdx][2]}</div>
  <button class="tasbihbtn" onclick="tapTasbih()"><b id="tasbih-count">${count}</b>
   <span>ketuk untuk menghitung${dzikirTarget?' · target '+dzikirTarget:''}</span></button>
  <div class="seg">${[33,99,100,0].map(t=>
   `<button class="${dzikirTarget===t?'on':''}" onclick="dzikirTarget=${t};renderTasbih()">${t||'Bebas'}</button>`).join('')}</div>
  <button class="btn btn2" onclick="resetTasbih()">Ulangi dari Nol</button>
 </div>
 <p class="small">Hitungan tersimpan di HP ini untuk tiap bacaan dan ikut cadangan data.</p>
 </main>`+nav();window.scrollTo(0,0);}
function tapTasbih(){const all=LS.get('mahdi_tasbih',{}),k=DZIKIR[dzikirIdx][0];
 all[k]=(all[k]||0)+1;LS.set('mahdi_tasbih',all);
 const el=document.getElementById('tasbih-count');if(el)el.textContent=all[k];
 if(dzikirTarget&&all[k]===dzikirTarget){
  toast('Target '+dzikirTarget+' tercapai: '+k);
  try{if(navigator.vibrate)navigator.vibrate([160,70,160]);}catch(e){}}
 else try{if(navigator.vibrate)navigator.vibrate(18);}catch(e){}}
function resetTasbih(){const all=LS.get('mahdi_tasbih',{});
 all[DZIKIR[dzikirIdx][0]]=0;LS.set('mahdi_tasbih',all);renderTasbih();}
const DOA=[
 ['Bangun Tidur','اَلْحَمْدُ لِلّٰهِ الَّذِيْ أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُوْرُ','Segala puji bagi Allah yang menghidupkan kami setelah mematikan kami, dan kepada-Nya kami dibangkitkan.','Al-Adzkar, Imam an-Nawawi'],
 ['Masuk Kamar Mandi','اَللّٰهُمَّ إِنِّيْ أَعُوْذُ بِكَ مِنَ الْخُبُثِ وَالْخَبَائِثِ','Ya Allah, aku berlindung kepada-Mu dari setan laki-laki dan perempuan.','Al-Adzkar, Imam an-Nawawi'],
 ['Keluar Kamar Mandi','غُفْرَانَكَ','Aku memohon ampunan-Mu.','Al-Adzkar, Imam an-Nawawi'],
 ['Sebelum Makan','بِسْمِ اللّٰهِ وَعَلَى بَرَكَةِ اللّٰهِ','Dengan nama Allah dan atas keberkahan Allah.','Bidayatul Hidayah, Imam al-Ghazali'],
 ['Sesudah Makan','اَلْحَمْدُ لِلّٰهِ الَّذِيْ أَطْعَمَنِيْ هٰذَا وَرَزَقَنِيْهِ مِنْ غَيْرِ حَوْلٍ مِنِّيْ وَلَا قُوَّةٍ','Segala puji bagi Allah yang memberi makan ini kepadaku dan mengaruniakannya tanpa daya dan kekuatan dariku.','Al-Adzkar, Imam an-Nawawi'],
 ['Keluar Rumah','بِسْمِ اللّٰهِ تَوَكَّلْتُ عَلَى اللّٰهِ لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللّٰهِ','Dengan nama Allah, aku bertawakal kepada Allah. Tiada daya dan kekuatan kecuali dengan Allah.','Al-Adzkar, Imam an-Nawawi'],
 ['Masuk Rumah','بِسْمِ اللّٰهِ وَلَجْنَا وَبِسْمِ اللّٰهِ خَرَجْنَا وَعَلَى رَبِّنَا تَوَكَّلْنَا','Dengan nama Allah kami masuk, dengan nama Allah kami keluar, dan kepada Tuhan kami kami bertawakal.','Al-Adzkar, Imam an-Nawawi'],
 ['Masuk Masjid','اَللّٰهُمَّ افْتَحْ لِيْ أَبْوَابَ رَحْمَتِكَ','Ya Allah, bukakanlah untukku pintu-pintu rahmat-Mu.','Al-Adzkar, Imam an-Nawawi'],
 ['Keluar Masjid','اَللّٰهُمَّ إِنِّيْ أَسْأَلُكَ مِنْ فَضْلِكَ','Ya Allah, aku memohon kepada-Mu sebagian karunia-Mu.','Al-Adzkar, Imam an-Nawawi'],
 ['Naik Kendaraan / Bepergian','سُبْحَانَ الَّذِيْ سَخَّرَ لَنَا هٰذَا وَمَا كُنَّا لَهُ مُقْرِنِيْنَ وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُوْنَ','Mahasuci Allah yang menundukkan kendaraan ini untuk kami, padahal kami tidak mampu menguasainya. Sesungguhnya kami akan kembali kepada Tuhan kami.','Al-Adzkar, Imam an-Nawawi'],
 ['Ketika Hujan','اَللّٰهُمَّ صَيِّبًا نَافِعًا','Ya Allah, jadikan hujan ini hujan yang bermanfaat.','Al-Adzkar, Imam an-Nawawi'],
 ['Sebelum Tidur','بِاسْمِكَ اللّٰهُمَّ أَمُوْتُ وَأَحْيَا','Dengan nama-Mu ya Allah aku mati dan aku hidup.','Al-Adzkar, Imam an-Nawawi']];
let doaQ='';
function renderDoa(){view='doa';applyTheme();
 const toks=searchTokens(doaQ);
 const list=DOA.map((d,i)=>[d,i]).filter(([d])=>!toks.length||
  toks.some(t=>(d[0]+' '+d[2]).toLowerCase().includes(t)));
 app.innerHTML=header()+`<main><button class="back" onclick="renderHome()">← Beranda</button>
 <h2>Doa Harian</h2>
 <div class="searchwrap"><textarea class="wrapbox" id="doa-q" rows="1"
  placeholder="Cari doa, mis. makan, tidur, masjid…" aria-label="Cari doa harian"
  oninput="doaQ=this.value;renderDoaKeep(this)">${esc(doaQ)}</textarea>
 ${doaQ?`<button class="clear" aria-label="Hapus pencarian" onclick="doaQ='';renderDoa()">✕</button>`:''}</div>
 <p class="meta">${list.length.toLocaleString('id-ID')} dari ${DOA.length} doa · rujukan kitab adab dan dzikir klasik Ahlussunnah</p>
 ${list.length?list.map(([d,i])=>`<div class="kasuscard doacard"><div class="kat">${esc(d[0])}</div>
  <p class="ar">${d[1]}</p><p>${esc(d[2])}</p>
  <div class="ref"><b>Rujukan:</b> ${esc(refStrLengkap(d[3]))}</div>
  <div class="kasusact"><button onclick="copyDoa(${i})">Salin</button>
  <button onclick="shareDoa(${i})">Bagikan</button></div></div>`).join(''):
  `<div class="empty">Tidak ada doa yang cocok.<br>Coba kata makan, tidur, rumah, atau masjid.
  <button class="btn" onclick="doaQ='';renderDoa()">Tampilkan Semua Doa</button></div>`}
 </main>`+nav();growAll();}
function renderDoaKeep(el){const p=el.selectionStart;renderDoa();
 const n=document.getElementById('doa-q');if(n){n.focus();autoGrow(n);
  try{n.setSelectionRange(p,p)}catch(e){}}}
function doaText(i){const d=DOA[i];return 'Doa '+d[0]+'\n'+d[1]+'\n\nArtinya: '+d[2]+
 '\n\nRujukan: '+refStrLengkap(d[3])+'\nDari KITAB SANTRI.';}
async function copyDoa(i){try{await navigator.clipboard.writeText(doaText(i));
 toast('Doa tersalin');}catch(e){toast('Tidak bisa menyalin di perangkat ini');}}
async function shareDoa(i){const t=doaText(i);
 if(window.KitabSantriAndroid&&KitabSantriAndroid.shareText){KitabSantriAndroid.shareText('Doa Harian',t);return;}
 if(navigator.share){try{await navigator.share({title:'Doa Harian',text:t});return;}
  catch(e){if(e.name==='AbortError')return;}}
 copyDoa(i);}
setInterval(()=>{const now=new Date();
 document.querySelectorAll('[data-clock]').forEach(el=>
  el.textContent=now.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',second:'2-digit'}));
 const next=nextPrayer(now);
 document.querySelectorAll('[data-countdown]').forEach(el=>
  el.textContent='dalam '+fmtCountdown(next.date-now));
 checkPrayerReminder(now);if(typeof checkRamadanReminder==='function')checkRamadanReminder(now);},1000);

// ===== 1.9.0: Ramadhan =====
function ramadanInfo(now){
 now=now||new Date();
 const h=hijriParts(now);
 if(!h)return null;
 if(h.m===9){
  const days=hijriMonthDays(h.y,9);
  return {inRamadan:true,h,year:h.y,day:h.d,total:days.length,
   start:days.length?days[0].date:null,
   daysLeft:days.length?days.length-h.d:0};
 }
 const year=h.m<9?h.y:h.y+1;
 const days=hijriMonthDays(year,9);
 const start=days.length?days[0].date:null;
 const startDay=start?new Date(start.getFullYear(),start.getMonth(),start.getDate()):null;
 const today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
 return {inRamadan:false,h,year,start,
  daysTo:startDay?Math.round((startDay-today)/86400000):null,total:days.length};
}
function ramadanCountdownText(now){
 const info=ramadanInfo(now||new Date());
 if(!info)return 'Kalender Hijriah tidak tersedia';
 if(info.inRamadan)return 'Hari ke-'+info.day+' Ramadhan '+info.year+' H · '+
  info.daysLeft+' hari lagi menuju Idul Fitri';
 return info.daysTo+' hari lagi menuju 1 Ramadhan '+info.year+' H'+
  (info.start?' ('+info.start.toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})+')':'');
}
function ramadanScheduleRows(){
 const info=ramadanInfo(new Date());
 if(!info||!info.start)return [];
 const days=hijriMonthDays(info.year,9);
 return days.map(x=>{
  const t=prayerTimes(x.date);
  const get=n=>(t.find(p=>p.name===n)||{}).time||'-';
  return {date:x.date,day:x.h.d,imsak:get('Imsak'),subuh:get('Subuh'),maghrib:get('Maghrib')};
 });
}
function setRamadanReminder(kind,on,before){
 const r=LS.get('mahdi_ramadan_reminder',{sahur:false,buka:false,before:15});
 r[kind]=!!on;if(before!==undefined)r.before=+before||0;
 LS.set('mahdi_ramadan_reminder',r);
 if(on&&'Notification' in window&&Notification.permission==='default')
  Notification.requestPermission().catch(()=>{});
 toast('Pengingat '+(kind==='sahur'?'sahur':'buka puasa')+(on?' menyala':' mati'));
}
function checkRamadanReminder(now){
 const r=LS.get('mahdi_ramadan_reminder',{sahur:false,buka:false,before:15});
 if(!r.sahur&&!r.buka)return;
 const times=prayerTimes(now);
 const jobs=[];
 if(r.sahur){const p=times.find(x=>x.name==='Imsak');
  if(p)jobs.push(['sahur','Pengingat sahur','Imsak pukul '+p.time+' di '+prayerLoc().city,p]);}
 if(r.buka){const p=times.find(x=>x.name==='Maghrib');
  if(p)jobs.push(['buka','Pengingat buka puasa','Maghrib pukul '+p.time+' di '+prayerLoc().city,p]);}
 jobs.forEach(([kind,title,body,p])=>{
  const due=new Date(p.date.getTime()-(+r.before||0)*60000);
  const key=now.toISOString().slice(0,10)+'-'+kind+'-'+(+r.before||0);
  if(now>=due&&now<p.date.getTime()+60000&&LS.get('mahdi_ramadan_shown','')!==key){
   LS.set('mahdi_ramadan_shown',key);notifyPrayer(title,body);}});
}
function toggleJuz(n){
 const done=new Set(LS.get('mahdi_ramadan_juz',[]));
 if(done.has(n))done.delete(n);else done.add(n);
 LS.set('mahdi_ramadan_juz',[...done].sort((a,b)=>a-b));
 renderRamadan();
}
function savePuasaLog(){
 const date=document.getElementById('puasa-date').value;
 const status=document.getElementById('puasa-status').value;
 const note=document.getElementById('puasa-note').value.trim();
 if(!date){toast('Pilih tanggal dulu');return;}
 let log=LS.get('mahdi_puasa_log',[]).filter(x=>x.date!==date);
 log.push({date,status,note});log.sort((a,b)=>b.date.localeCompare(a.date));
 LS.set('mahdi_puasa_log',log);toast('Catatan puasa tersimpan');renderRamadan();
}
function deletePuasaLog(date){
 LS.set('mahdi_puasa_log',LS.get('mahdi_puasa_log',[]).filter(x=>x.date!==date));
 renderRamadan();
}
function toggleRamadanCheck(key){
 const today=new Date().toISOString().slice(0,10);
 const all=LS.get('mahdi_ramadan_check',{});
 all[today]=all[today]||{};
 all[today][key]=!all[today][key];
 LS.set('mahdi_ramadan_check',all);renderRamadan();
}
function saveZakatFitrah(){
 const jiwa=Math.max(0,+document.getElementById('zf-jiwa').value||0);
 const kg=Math.max(0,+document.getElementById('zf-kg').value||2.5);
 const harga=Math.max(0,+document.getElementById('zf-harga').value||0);
 const remind=document.getElementById('zf-remind').checked;
 LS.set('mahdi_zakat_fitrah',{jiwa,kg,harga,remind});
 toast('Pengingat zakat fitrah tersimpan');renderRamadan();
}
function renderRamadan(){view='ramadan';applyTheme();
 const now=new Date(),info=ramadanInfo(now),loc=prayerLoc();
 const times=prayerTimes(now,loc);
 const get=n=>times.find(p=>p.name===n);
 const imsak=get('Imsak'),subuh=get('Subuh'),maghrib=get('Maghrib');
 const rows=ramadanScheduleRows();
 const remind=LS.get('mahdi_ramadan_reminder',{sahur:false,buka:false,before:15});
 const juzDone=new Set(LS.get('mahdi_ramadan_juz',[]));
 const juzLeft=30-juzDone.size;
 const daysForKhatam=info&&info.inRamadan?Math.max(1,info.daysLeft+1):30;
 const perDay=juzLeft?Math.ceil(juzLeft/daysForKhatam*10)/10:0;
 const log=LS.get('mahdi_puasa_log',[]);
 const owed=log.filter(x=>x.status==='batal'||x.status==='berhalangan').length;
 const paid=log.filter(x=>x.status==='qadha').length;
 const qadhaLeft=Math.max(0,owed-paid);
 const todayKey=now.toISOString().slice(0,10);
 const checks=(LS.get('mahdi_ramadan_check',{})[todayKey])||{};
 const zf=LS.get('mahdi_zakat_fitrah',{jiwa:1,kg:2.5,harga:0,remind:false});
 const zfKg=(+zf.jiwa||0)*(+zf.kg||2.5),zfRp=zfKg*(+zf.harga||0);
 const checkItems=[['sahur','Sahur'],['subuh','Subuh berjamaah'],['tarawih','Tarawih'],
  ['tadarus','Tadarus Al-Quran'],['sedekah','Sedekah'],['qiyam','Qiyamul lail']];
 const rowHtml=r=>`<tr><td>${r.day} Ramadhan<br><span class="meta">${r.date.toLocaleDateString('id-ID',{weekday:'short',day:'numeric',month:'short'})}</span></td>
  <td><b>${r.imsak}</b></td><td>${r.subuh}</td><td><b>${r.maghrib}</b></td></tr>`;
 app.innerHTML=header()+`<main><button class="back" onclick="renderHome()">← Beranda</button>
 <h2>Ramadhan</h2>
 <div class="ibadahcard">
  <div class="clock" data-clock>${now.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}</div>
  <div class="hijri" style="font-size:19px">${hijriText(now)}</div>
  <div class="nextp"><b>${ramadanCountdownText(now)}</b><br>
  <span class="small">Tanggal mengikuti kalender Hijriah aplikasi (Ummul Qura);
  awal Ramadhan dan Idul Fitri resmi menunggu penetapan pemerintah.</span></div>
  <div class="prayergrid" style="margin-bottom:0">
   <div class="prayercard"><span><b>Imsak hari ini</b><br><span class="meta">${esc(loc.city)}</span></span>
    <span class="ptime">${imsak?imsak.time:'-'}</span></div>
   <div class="prayercard next"><span><b>Buka puasa</b><br><span class="meta">Maghrib ${esc(loc.city)}</span></span>
    <span class="ptime">${maghrib?maghrib.time:'-'}</span></div>
  </div>
  <p class="small">Subuh ${subuh?subuh.time:'-'} · jadwal mengikuti lokasi sholat Anda.
  <button class="back" style="color:#F0DFA8;min-height:40px;padding:8px 14px" onclick="renderPrayer()">Ubah lokasi</button></p>
 </div>

 <div class="panel"><h3 style="margin-top:0">Pengingat Sahur & Buka</h3>
  <div class="switchrow"><div class="grow"><b>Pengingat sahur</b>
  <div class="meta">Sebelum imsak ${imsak?imsak.time:''}</div></div>
  <input type="checkbox" ${remind.sahur?'checked':''}
   onchange="setRamadanReminder('sahur',this.checked,document.getElementById('rama-before').value)"></div>
  <div class="switchrow"><div class="grow"><b>Pengingat buka puasa</b>
  <div class="meta">Sebelum Maghrib ${maghrib?maghrib.time:''}</div></div>
  <input type="checkbox" ${remind.buka?'checked':''}
   onchange="setRamadanReminder('buka',this.checked,document.getElementById('rama-before').value)"></div>
  <label class="lab">Ingatkan sebelumnya</label>
  <select id="rama-before" onchange="setRamadanReminder('sahur',${remind.sahur?'true':'false'},this.value);setRamadanReminder('buka',${remind.buka?'true':'false'},this.value)">
   ${[0,5,10,15,30].map(m=>`<option value="${m}" ${+remind.before===m?'selected':''}>${m===0?'Tepat waktu':m+' menit sebelumnya'}</option>`).join('')}
  </select>
  <p class="small">Pengingat tampil saat aplikasi terbuka; notifikasi sistem bila diizinkan perangkat.</p>
 </div>

 <h2 class="sec">Jadwal Imsak & Buka ${info?'Ramadhan '+info.year+' H':''}</h2>
 <div class="panel" style="overflow-x:auto"><table class="ramatable">
  <tr><th>Tanggal</th><th>Imsak</th><th>Subuh</th><th>Buka</th></tr>
  ${rows.slice(0,7).map(rowHtml).join('')}</table>
  ${rows.length>7?`<details class="fold" style="box-shadow:none;margin:8px 0 0">
   <summary>Lihat semua ${rows.length} hari</summary>
   <table class="ramatable"><tr><th>Tanggal</th><th>Imsak</th><th>Subuh</th><th>Buka</th></tr>
   ${rows.slice(7).map(rowHtml).join('')}</table></details>`:''}
  <p class="small">Dihitung dari koordinat ${esc(loc.city)} metode Kemenag RI (Subuh 20°,
  ikhtiyat 2 menit, imsak 10 menit sebelum Subuh). Cek jadwal masjid setempat.</p>
 </div>

 <div class="panel"><h3 style="margin-top:0">Target Khatam Ramadhan</h3>
  <p class="small">Selesai <b>${juzDone.size} dari 30 juz</b>${juzLeft?
   ' · tersisa '+juzLeft+' juz · target sekitar '+String(perDay).replace('.',',')+' juz per hari':' · khatam, alhamdulillah'}.
  Ketuk nomor juz yang sudah selesai.</p>
  <div class="progress"><i style="width:${Math.round(juzDone.size/30*100)}%"></i></div>
  <div class="juzgrid">${Array.from({length:30},(_,i)=>i+1).map(n=>
   `<button class="${juzDone.has(n)?'done':''}" onclick="toggleJuz(${n})">${juzDone.has(n)?'✓ ':''}${n}</button>`).join('')}</div>
 </div>

 <div class="panel"><h3 style="margin-top:0">Ibadah Hari Ini</h3>
  ${checkItems.map(([k,label])=>`<div class="switchrow"><div class="grow"><b>${label}</b></div>
   <input type="checkbox" ${checks[k]?'checked':''} onchange="toggleRamadanCheck('${k}')"></div>`).join('')}
  <p class="small">Sepuluh malam terakhir Ramadhan adalah waktu mencari Lailatul Qadar;
  perbanyak qiyamul lail, dzikir, dan sedekah.</p>
 </div>

 <div class="panel"><h3 style="margin-top:0">Catatan Puasa & Qadha</h3>
  <div class="kv"><span>Puasa tercatat</span><b>${log.filter(x=>x.status==='puasa').length} hari</b></div>
  <div class="kv"><span>Utang qadha tersisa</span><b>${qadhaLeft} hari</b></div>
  <label class="lab">Tanggal</label>
  <input type="date" id="puasa-date" value="${todayKey}" style="width:100%;padding:11px 12px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink);font-size:16px">
  <label class="lab">Keadaan</label>
  <select id="puasa-status">
   <option value="puasa">Puasa penuh</option>
   <option value="batal">Batal / tidak puasa</option>
   <option value="berhalangan">Berhalangan (haid/nifas/sakit/safar)</option>
   <option value="qadha">Qadha lunas satu hari</option>
  </select>
  <label class="lab">Catatan</label>
  <textarea class="wrapbox" id="puasa-note" rows="2" placeholder="Catatan singkat, mis. sakit, safar, qadha Ramadhan lalu…"
   oninput="autoGrow(this)"></textarea>
  <button class="btn" onclick="savePuasaLog()">Simpan Catatan</button>
  ${log.length?log.slice(0,14).map(x=>`<div class="kv"><span>${esc(x.date)} · ${
    {puasa:'Puasa penuh',batal:'Batal/tidak puasa',berhalangan:'Berhalangan',qadha:'Qadha lunas'}[x.status]||esc(x.status)}
    ${x.note?'<br><span class="meta">'+esc(x.note)+'</span>':''}</span>
    <button class="back" style="min-height:40px;padding:8px 12px" onclick="deletePuasaLog('${esc(x.date)}')">Hapus</button></div>`).join(''):
   '<p class="small">Belum ada catatan puasa.</p>'}
 </div>

 <div class="kasuscard doacard"><div class="kat">Niat Puasa Ramadhan</div>
  <p class="ar">نَوَيْتُ صَوْمَ غَدٍ عَنْ أَدَاءِ فَرْضِ شَهْرِ رَمَضَانَ هٰذِهِ السَّنَةِ لِلّٰهِ تَعَالَى</p>
  <p>Aku niat berpuasa esok hari untuk menunaikan kewajiban bulan Ramadhan tahun ini karena Allah Ta'ala.
  Dalam mazhab Syafi'i niat puasa wajib dilakukan pada malam hari untuk tiap hari.</p>
  <div class="ref"><b>Rujukan:</b> Kitab Safinatun Najah bab Puasa; Kitab Fathul Qarib al-Mujib bab Puasa</div></div>

 <div class="kasuscard doacard"><div class="kat">Doa Berbuka Puasa</div>
  <p class="ar">اَللّٰهُمَّ لَكَ صُمْتُ وَبِكَ آمَنْتُ وَعَلَى رِزْقِكَ أَفْطَرْتُ بِرَحْمَتِكَ يَا أَرْحَمَ الرَّاحِمِيْنَ</p>
  <p>Ya Allah, untuk-Mu aku berpuasa, kepada-Mu aku beriman, dan dengan rezeki-Mu aku berbuka,
  dengan rahmat-Mu wahai Yang Maha Penyayang.</p>
  <p class="ar">ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوْقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللّٰهُ</p>
  <p>Telah hilang dahaga, urat-urat telah basah, dan pahala telah tetap insya Allah.</p>
  <div class="ref"><b>Rujukan:</b> Kitab Al-Adzkar bab doa berbuka puasa</div></div>

 <div class="panel"><h3 style="margin-top:0">Zakat Fitrah</h3>
  <p class="small">Zakat fitrah wajib dikeluarkan sebelum shalat Idul Fitri, berupa
  1 sha' makanan pokok per jiwa (umumnya sekitar 2,5 kg beras di Indonesia).
  Mazhab Syafi'i mewajibkan makanan pokok; pembayaran dengan uang diperselisihkan ulama,
  ikuti bimbingan ulama dan panitia zakat setempat.</p>
  <div class="row"><div><label class="lab">Jumlah jiwa</label>
   <input type="number" id="zf-jiwa" min="0" value="${+zf.jiwa||1}"></div>
  <div><label class="lab">Kg per jiwa</label>
   <input type="number" id="zf-kg" min="0" step="0.1" value="${+zf.kg||2.5}"></div></div>
  <label class="lab">Harga beras per kg (Rp, boleh kosong)</label>
  <input type="number" id="zf-harga" min="0" value="${+zf.harga||0}">
  <div class="kv"><span>Total beras</span><b>${String(zfKg).replace('.',',')} kg</b></div>
  ${zfRp?`<div class="kv"><span>Perkiraan nilai uang</span><b>Rp${Math.round(zfRp).toLocaleString('id-ID')}</b></div>`:''}
  <div class="switchrow"><div class="grow"><b>Ingatkan zakat fitrah</b>
  <div class="meta">Ditandai di halaman ini menjelang akhir Ramadhan.</div></div>
  <input type="checkbox" id="zf-remind" ${zf.remind?'checked':''}></div>
  ${zf.remind&&info&&info.inRamadan&&info.day>=25?
   '<div class="err">Sudah masuk akhir Ramadhan. Segera tunaikan zakat fitrah sebelum shalat Idul Fitri.</div>':''}
  <button class="btn" onclick="saveZakatFitrah()">Simpan & Hitung</button>
 </div>
 </main>`+nav();growAll();window.scrollTo(0,0);}

// ===== Kasus & Jawaban (MAHDI-KASUS) =====
// Sumber: kasus/bank-kasus.json, ditanam sebagai JSON karena fetch berkas
// lokal diblokir WebView Android; di-parse hanya saat menu dibuka.
// Rujukan hanya kitab klasik Ahlussunnah; jilid/halaman hanya bila
// terverifikasi dari edisi bernama (saat ini belum ada, tidak dikarang).
let KASUS=null,kasusQ='',kasusCat='Semua';
const KASUS_CATS=['Wudhu & Bersuci','Shalat','Puasa','Zakat','Najis','Adab & Akhlak','Nahwu & Shorof'];
function loadKasus(){if(KASUS&&KASUS.kasus&&KASUS.kasus.length)return KASUS;
 try{KASUS=JSON.parse(document.getElementById('bank-kasus').textContent);}catch(e){KASUS={kasus:[]};}
 if((!KASUS.kasus||!KASUS.kasus.length)&&window.__ksLoadData){window.__ksLoadData('bank-kasus').then(function(){KASUS=null;if(view==='kasus')renderKasus();}).catch(function(){});}
 return KASUS;}

// ===== Rujukan ringkas: Kitab [nama] juz [jilid] hal [nomor] bab [bab] =====
// Nomor halaman dihitung dari posisi teks, dilabeli dengan ±.
// Yang tidak ada di data tidak dikarang; juz/hal cukup dihilangkan.
const MAHDI_PAGE_REF={"ianatut-tholibin-jilid-1":{"jilid":1,"total":1599,"chapters":[[1,69],[69,96],[96,163],[163,231],[231,299],[299,367],[367,434],[434,502],[502,570],[570,637],[637,705],[705,772],[772,840],[840,908],[908,976],[976,1043],[1043,1111],[1111,1144],[1144,1212],[1212,1245],[1245,1313],[1313,1341],[1341,1408],[1408,1428],[1428,1496],[1496,1564],[1564,1599]]},"rukun-islam":{"jilid":null,"total":378,"chapters":[[1,24],[24,43],[43,61],[61,81],[81,99],[99,116],[116,134],[134,153],[153,170],[170,188],[188,205],[205,223],[223,241],[241,258],[258,276],[276,295],[295,316],[316,333],[333,350],[350,371],[371,378]]},"rahasia-jiwa":{"jilid":null,"total":249,"chapters":[[1,74],[74,148],[148,221],[221,246],[246,249]]},"tanda-tanda-kiamat":{"jilid":null,"total":738,"chapters":[[1,52],[52,106],[106,270],[270,396],[396,450],[450,569],[569,621],[621,665],[665,711],[711,738]]},"tangga-menuju-kedekatan":{"jilid":null,"total":282,"chapters":[[1,73],[73,145],[145,217],[217,276],[276,282]]},"tangga-para-penempuh":{"jilid":null,"total":164,"chapters":[[1,31],[31,54],[54,81],[81,124],[124,164]]},"wirid-pembuka-rezeki":{"jilid":null,"total":25,"chapters":[[1,25]]},"antara-zakat-dan-sedekah":{"jilid":null,"total":344,"chapters":[[1,141],[141,280],[280,336],[336,344]]},"asmaul-husna":{"jilid":null,"total":233,"chapters":[[1,74],[74,147],[147,220],[220,233]]},"dalil-boleh-maulid":{"jilid":null,"total":89,"chapters":[[1,53],[53,88],[88,89]]},"istilah-istilah-tasawuf":{"jilid":null,"total":212,"chapters":[[1,22],[22,42],[42,63],[63,82],[82,105],[105,124],[124,143],[143,162],[162,181],[181,203],[203,212]]},"karakteristik-golongan-selamat":{"jilid":null,"total":298,"chapters":[[1,70],[70,138],[138,207],[207,275],[275,294],[294,298]]},"kisah-orang-orang-cerdas":{"jilid":null,"total":368,"chapters":[[1,18],[18,47],[47,63],[63,89],[89,123],[123,157],[157,182],[182,202],[202,220],[220,248],[248,270],[270,296],[296,346],[346,368]]},"kitab-bersuci-fiqih-muqorin":{"jilid":null,"total":578,"chapters":[[1,27],[27,51],[51,82],[82,104],[104,132],[132,154],[154,178],[178,204],[204,228],[228,257],[257,278],[278,309],[309,332],[332,354],[354,382],[382,406],[406,437],[437,467],[467,492],[492,539],[539,578]]},"buku-talak":{"jilid":null,"total":353,"chapters":[[1,21],[21,43],[43,62],[62,97],[97,118],[118,158],[158,181],[181,206],[206,236],[236,270],[270,312],[312,353]]},"kitab-salat-fiqih-muqorin":{"jilid":null,"total":667,"chapters":[[1,24],[24,46],[46,67],[67,90],[90,113],[113,135],[135,156],[156,179],[179,205],[205,229],[229,266],[266,293],[293,320],[320,356],[356,378],[378,405],[405,426],[426,459],[459,482],[482,503],[503,523],[523,561],[561,582],[582,603],[603,624],[624,645],[645,667]]},"kitab-zakat-fiqih-muqorin":{"jilid":null,"total":283,"chapters":[[1,23],[23,46],[46,90],[90,143],[143,183],[183,210],[210,238],[238,259],[259,283]]},"menyelami-kedalaman-hakikat":{"jilid":null,"total":307,"chapters":[[1,21],[21,42],[42,76],[76,100],[100,148],[148,170],[170,198],[198,264],[264,283],[283,304],[304,307]]},"etika-jiwa":{"jilid":null,"total":157,"chapters":[[1,72],[72,144],[144,157]]},"padanan-kata-al-quran":{"jilid":null,"total":233,"chapters":[[1,23],[23,43],[43,63],[63,101],[101,121],[121,146],[146,165],[165,186],[186,206],[206,233]]},"perumpamaan-quran-sunnah":{"jilid":null,"total":517,"chapters":[[1,18],[18,34],[34,51],[51,67],[67,83],[83,101],[101,117],[117,134],[134,151],[151,169],[169,186],[186,204],[204,227],[227,248],[248,264],[264,282],[282,301],[301,317],[317,340],[340,358],[358,374],[374,391],[391,411],[411,427],[427,445],[445,461],[461,477],[477,492],[492,517]]},"shalat-dan-tujuannya":{"jilid":null,"total":421,"chapters":[[1,17],[17,43],[43,62],[62,89],[89,114],[114,185],[185,212],[212,252],[252,306],[306,344],[344,416],[416,421]]},"persoalan-persoalan-tersimpan":{"jilid":null,"total":394,"chapters":[[1,20],[20,40],[40,59],[59,89],[89,107],[107,125],[125,147],[147,177],[177,198],[198,220],[220,238],[238,258],[258,279],[279,298],[298,332],[332,351],[351,379],[379,394]]},"al-manhiyyat":{"jilid":null,"total":373,"chapters":[[1,20],[20,39],[39,65],[65,99],[99,123],[123,141],[141,161],[161,183],[183,202],[202,220],[220,242],[242,261],[261,288],[288,308],[308,330],[330,349],[349,373]]},"hukum-hukum-seputar-wanita":{"jilid":null,"total":276,"chapters":[[1,18],[18,36],[36,55],[55,73],[73,90],[90,111],[111,132],[132,151],[151,171],[171,191],[191,210],[210,231],[231,266],[266,276]]},"memperturutkan-hawa-nafsu-1":{"jilid":1,"total":569,"chapters":[[1,19],[19,94],[94,114],[114,132],[132,159],[159,233],[233,308],[308,366],[366,426],[426,501],[501,567],[567,569]]},"memperturutkan-hawa-nafsu-2":{"jilid":2,"total":589,"chapters":[[1,28],[28,60],[60,132],[132,205],[205,246],[246,269],[269,298],[298,320],[320,392],[392,465],[465,504],[504,576],[576,589]]},"memperturutkan-hawa-nafsu-3":{"jilid":3,"total":209,"chapters":[[1,25],[25,46],[46,64],[64,132],[132,153],[153,170],[170,189],[189,209],[209,209]]},"bahrud-dumu":{"jilid":null,"total":326,"chapters":[[1,19],[19,36],[36,52],[52,68],[68,85],[85,103],[103,126],[126,147],[147,163],[163,179],[179,196],[196,213],[213,229],[229,248],[248,264],[264,283],[283,300],[300,319],[319,326]]},"catatan-riwayat-orang-dungu":{"jilid":null,"total":223,"chapters":[[1,17],[17,56],[56,78],[78,101],[101,121],[121,137],[137,210],[210,223]]}};
function refNama(n){n=String(n||'').trim();
 n=n.replace(/\s*\(Teks Lengkap\)\s*$/i,'');
 n=n.replace(/\s+(?:Jilid|Juz)\s+\d+\s*$/i,'');
 n=n.replace(/^Kitab\s+/i,'');
 n=n.split(/,\s*(?:Imam|Syekh|Prof\.|Dr\.)\s/)[0].trim();
 return n;}
function refBab(b){b=String(b||'').trim();
 const m=b.match(/\((?:Bab|Kitab)\s+([^)]+)\)\s*$/i);
 if(m)b=m[1].trim();
 b=b.replace(/^\(?(?:Bab|Kitab)\s+/i,'').replace(/\)\s*$/,'').trim();
 b=b.replace(/[:：]\s*$/,'').trim();
 return b;}
function refFormat(nama,juz,hal,bab){
 let t='Kitab '+refNama(nama);
 if(juz!=null&&juz!=='')t+=' juz '+juz;
 if(hal!=null&&hal!=='')t+=' hal '+hal;
 bab=refBab(bab);
 if(bab)t+=' bab '+bab;
 return t;}
function refStrLengkap(s){s=String(s||'').trim();if(!s)return s;
 let juz=null,hal=null;
 s=s.replace(/\b(?:juz|jilid)\s+(\d+)\b/i,(m,n)=>{juz=n;return ''});
 s=s.replace(/\b(?:halaman|hal)\s+(±?\d+(?:–\d+)?)\b/i,(m,n)=>{hal=n;return ''});
 const parts=s.split(/\s+·\s+/);
 const nama=parts[0].replace(/[\s,;]+$/,'');
 const bab=parts.slice(1).join(' · ').replace(/^[\s,;]+|[\s,;]+$/g,'');
 return refFormat(nama,juz,hal,bab);}
function chapterRefText(b,i,bi,nb){
 const c=b.chapters[i]||{};
 const pm=MAHDI_PAGE_REF[b.id];
 if(pm){const rg=pm.chapters[i]||[1,pm.total];
  const hal=(bi!=null&&nb>1)
   ?('±'+Math.round(rg[0]+(rg[1]-rg[0])*(bi/(nb-1))))
   :('±'+rg[0]+'–'+rg[1]);
  return refFormat(b.title,pm.jilid,hal,c.title);}
 const jil=c.jilid!=null?c.jilid:
  (b.edisi&&/(\d+)\s*jilid/.test(b.edisi)?+b.edisi.match(/(\d+)\s*jilid/)[1]:null);
 return refFormat(b.title,jil,c.halaman,c.title);}
function kitabRefText(h){return chapterRefText(h.b,h.i,h.bi,h.nb);}
function bookRefText(b){
 const pm=MAHDI_PAGE_REF[b.id];
 if(pm)return refFormat(b.title,pm.jilid,'1–'+pm.total,'');
 const hs=b.chapters.map(c=>c.halaman).filter(x=>x!=null);
 const jil=b.chapters.map(c=>c.jilid).find(x=>x!=null);
 const jj=jil!=null?jil:
  (b.edisi&&/(\d+)\s*jilid/.test(b.edisi)?+b.edisi.match(/(\d+)\s*jilid/)[1]:null);
 return refFormat(b.title,jj,hs.length?(Math.min(...hs)+'–'+Math.max(...hs)):null,'');}
function kasusRefText(r){return refFormat(r.kitab,r.jilid,r.halaman,r.bab);}
function kasusText(k){return 'Kasus terkait: '+k[1]+'\n\nHukumnya: '+k[2]+
 '\n\nRujukan:\n'+k[3].map(r=>'- '+kasusRefText(r)).join('\n')+
 '\n\nDari KITAB SANTRI.';}
function kasusRanked(){
 const toks=searchTokens(kasusQ);
 return loadKasus().kasus.map((k,i)=>{
  const qT=new Set(searchTokens(k[1])),catT=new Set(searchTokens(k[0]));
  const aT=new Set(searchTokens(k[2]));
  const rT=new Set(searchTokens(k[3].map(r=>r.kitab+' '+r.bab).join(' ')));
  let score=0,hit=0;
  toks.forEach(t=>{
   const v=Math.max(tokenHit(t,qT,k[1].toLowerCase())*6,
    tokenHit(t,catT,k[0].toLowerCase())*4,
    tokenHit(t,aT,k[2].toLowerCase())*2,
    tokenHit(t,rT,''));
   if(v)hit++;score+=v;});
  for(let j=0;j+1<toks.length;j++){
   const ph=toks[j]+' '+toks[j+1];
   if(searchTokens(k[1]).join(' ').includes(ph))score+=8;
   else if(searchTokens(k[2]).join(' ').includes(ph))score+=4;}
  return {k,i,score,hit};}).filter(x=>x.score>0)
  .sort((a,b)=>(b.hit-a.hit)||(b.score-a.score));}
function kasusList(){
 if(!kasusQ.trim())return loadKasus().kasus.map((k,i)=>[k,i])
  .filter(([k])=>kasusCat==='Semua'||k[0]===kasusCat);
 return kasusRanked().filter(x=>kasusCat==='Semua'||x.k[0]===kasusCat)
  .slice(0,20).map(x=>[x.k,x.i]);}
function kasusNearest(){
 const ranked=kasusRanked();
 if(ranked.length)return ranked.slice(0,5).map(x=>[x.k,x.i]);
 const toks=searchTokens(kasusQ);
 const guess=toks.includes('wudhu')||toks.includes('suci')||toks.includes('najis')?'Wudhu & Bersuci':
  toks.includes('shalat')||toks.includes('tasyahud')?'Shalat':
  toks.includes('puasa')?'Puasa':toks.includes('zakat')?'Zakat':
  toks.includes('nahwu')||toks.includes('isim')||toks.includes('inna')?'Nahwu & Shorof':
  toks.includes('tidur')||toks.includes('adab')?'Adab & Akhlak':null;
 const pool=loadKasus().kasus.map((k,i)=>[k,i])
  .filter(([k])=>(kasusCat!=='Semua'?k[0]===kasusCat:!guess||k[0]===guess));
 return (pool.length?pool:loadKasus().kasus.map((k,i)=>[k,i])).slice(0,5);}
function renderKasus(){view='kasus';applyTheme();loadKasus();
 const total=loadKasus().kasus.length,list=kasusList();
 const chips=['Semua',...KASUS_CATS].map(c=>
  `<button class="chip ${c===kasusCat?'on':''}" onclick="kasusCat='${esc(c)}';renderKasus()">${esc(c)}</button>`).join('');
 const cardHtml=([k,i])=>`<div class="kasuscard"><div class="kat">${esc(k[0])}</div>
  <p><span class="lbl">Kasus terkait:</span> ${esc(k[1])}</p>
  <p><span class="lbl">Hukumnya:</span> ${esc(k[2])}</p>
  <div class="ref"><b>Rujukan:</b><br>${k[3].map(r=>esc(kasusRefText(r))).join('<br>')}</div>
  <div class="kasusact"><button onclick="copyKasus(${i})">Salin</button>
  <button onclick="shareKasus(${i})">Bagikan</button></div></div>`;
 const cards=list.map(cardHtml).join('');
 const nearest=(!list.length&&kasusQ.trim())?kasusNearest():[];
 app.innerHTML=header()+`<main><button class="back" onclick="renderMore()">← Lainnya</button>
 <h2>Cari Hukum per Kata Kunci</h2>
 <textarea class="kasussearch" rows="2" placeholder="Ketik kata kunci hukum, mis. najis, wudhu, zakat, haid, riba"
  aria-label="Kata kunci hukum" oninput="kasusQ=this.value;renderKasusKeep(this)"
  onkeydown="if(event.key==='Enter'&&!event.shiftKey)event.preventDefault()">${esc(kasusQ)}</textarea>
 <div class="chips">${['najis','wudhu','zakat','puasa','shalat','tayamum','haid']
  .map(w=>`<button class="chip" onclick="kasusQ='${w}';kasusCat='Semua';renderKasus()">${w}</button>`).join('')}</div>
 <div class="chips">${chips}</div>
 <p class="meta">${list.length?list.length+' hukum terkait dari '+total+' contoh kasus':
  '0 hukum persis cocok dari '+total+' contoh kasus · menampilkan hukum terdekat'}</p>
 ${cards||('<div class="empty">Belum ada hukum yang persis cocok dengan kata kunci itu.<br>Berikut hukum terdekat di koleksi, atau tampilkan semua kategori.'+
  '<button class="btn" onclick="kasusQ=\'\';kasusCat=\'Semua\';renderKasus()">Tampilkan Semua Hukum</button></div>'+
  '<h2 class="sec">Hukum Terdekat</h2>'+nearest.map(cardHtml).join(''))}
 </main>`+nav();growAll();}
function renderKasusKeep(el){const pos=el.selectionStart;renderKasus();
 const n=document.querySelector('.kasussearch');if(n){n.focus();autoGrow(n);
 try{n.setSelectionRange(pos,pos)}catch(e){}}}
async function copyKasus(i){const t=kasusText(loadKasus().kasus[i]);
 try{await navigator.clipboard.writeText(t);toast('Hukum dan rujukannya tersalin');}
 catch(e){toast('Tidak bisa menyalin di perangkat ini');}}
async function shareKasus(i){const t=kasusText(loadKasus().kasus[i]);
 if(window.KitabSantriAndroid&&KitabSantriAndroid.shareText){KitabSantriAndroid.shareText('Cari Hukum per Kata Kunci',t);return;}
 if(navigator.share){try{await navigator.share({title:'Cari Hukum per Kata Kunci',text:t});return}
  catch(e){if(e.name==='AbortError')return;}}
 try{await navigator.clipboard.writeText(t);toast('Hukum dan rujukannya tersalin');}
 catch(e){toast('Tidak bisa membagikan di perangkat ini');}}


// ===== Ilmu Mantiq (MAHDI-MANTIQ) =====
// Materi ringkas dari As-Sullam al-Munawraq (al-Akhdhari), Isaguji
// (al-Abhari) dan syarhnya. Tanpa nomor halaman karangan.
const MANTIQ=[{"arab":"تَعْرِيفُ المَنْطِقِ وَفَائِدَتُهُ","contoh":"Seseorang berkata: 'Setiap yang berubah adalah baru, alam berubah, maka alam baru.' Mantiq menilai apakah susunan ini sah dan apakah premisnya benar, bukan sekadar menerima kesimpulannya.","isi":"Ilmu mantiq adalah ilmu alat yang berisi kaidah-kaidah untuk menjaga pikiran dari kesalahan dalam berpikir. Ia disebut alat karena dipakai untuk ilmu-ilmu lain, sebagaimana nahwu menjaga lisan dari kesalahan berbahasa. Mantiq tidak membahas isi akidah atau hukum dengan sendirinya, melainkan cara menyusun pengertian dan dalil agar tidak keliru.\n\nFaedahnya tampak ketika seseorang mendefinisikan istilah, membedakan yang umum dan yang khusus, serta menyusun hujjah yang runtut. Dengan mantiq, kesalahan seperti mencampur dua makna dalam satu kata, mengambil kesimpulan dari premis yang lemah, atau berdalil berputar-putar dapat dikenali. Karena itu para ulama menjadikannya bekal sebelum mendalami ushul fiqih dan ilmu kalam.\n\nPembahasan mantiq berjalan dalam dua pintu besar: tashawwur, yaitu memahami pengertian, dan tashdiq, yaitu menghukumi. Pintu pertama diakhiri dengan bab had dan rasm, sedangkan pintu kedua diakhiri dengan bab hujjah dan burhan.","judul":"Pengertian dan Faedah Ilmu Mantiq","rujukan":["As-Sullam al-Munawraq · Muqaddimah","Isaguji · Muqaddimah","Idhah al-Mubham · Muqaddimah"]},{"arab":"حُكْمُ الِاشْتِغَالِ بِالْمُنْطَقِ","contoh":"Seorang santri mempelajari As-Sullam untuk memahami definisi dan qiyas dalam ushul fiqih, sambil tetap berpegang pada Al-Qur'an, Sunnah, dan pemahaman ulama Ahlussunnah.","isi":"Para ulama Ahlussunnah berbeda pendapat tentang mempelajari mantiq, dan perbedaan ini disebut sendiri oleh al-Akhdhari dalam As-Sullam al-Munawraq. Beliau menyebut ada yang mengharamkan, sebagaimana dinukil dari Ibnush Shalah dan an-Nawawi, ada yang menganjurkan mempelajarinya, dan pendapat yang masyhur lagi sahih menurut beliau adalah boleh bagi orang yang sempurna kecerdasannya, tekun mengamalkan Al-Qur'an dan Sunnah, agar terbimbing kepada kebenaran.\n\nSebab perbedaan itu dapat dipahami secara adil. Yang melarang khawatir mantiq Yunani murni membawa istilah dan keyakinan filsafat yang menyimpang, serta menyibukkan penuntut ilmu dari ilmu syariat. Yang membolehkan memandangnya sebagai ilmu alat semata, seperti nahwu dan balaghah, yang dipakai untuk memahami dalil dan membantah syubhat, bukan untuk mengganti wahyu.\n\nJalan pertengahan yang ditempuh banyak ulama Ahlussunnah ialah mempelajari mantiq secukupnya sebagai alat, dari kitab-kitab yang bersih seperti As-Sullam dan Isaguji, setelah atau bersamaan dengan ilmu syariat, dan tidak menjadikannya hakim atas nash. Dengan batas itu, mantiq membantu menjaga pikiran tanpa menyeret kepada keyakinan yang batil.","judul":"Hukum Mempelajari Ilmu Mantiq","rujukan":["As-Sullam al-Munawraq · Muqaddimah","Idhah al-Mubham · Muqaddimah","Hasyiyah al-Bajuri 'ala as-Sullam · Muqaddimah"]},{"arab":"التَّصَوُّرُ وَالتَّصْدِيقُ","contoh":"Memahami makna 'segitiga' adalah tashawwur; menghukumi bahwa 'jumlah sudut segitiga sama dengan dua sudut siku-siku' adalah tashdiq.","isi":"Ilmu manusia terbagi dua: tashawwur dan tashdiq. Tashawwur adalah menghadirkan gambaran makna di dalam pikiran tanpa menghukumi, misalnya memahami makna 'insan', 'matahari', dan 'keadilan'. Tashdiq adalah menghukumi suatu hubungan, misalnya 'matahari terbit' atau 'keadilan itu baik', sehingga dapat dikatakan benar atau dusta.\n\nMasing-masing terbagi menjadi dharuri dan nazhari. Dharuri diperoleh tanpa berpikir, seperti memahami makna 'panas' dan menghukumi bahwa satu adalah setengah dari dua. Nazhari diperoleh dengan berpikir, seperti memahami hakikat ruh dan menghukumi bahwa alam ini baru.\n\nJalan mencapai tashawwur nazhari adalah qaul syarih, yaitu definisi. Jalan mencapai tashdiq nazhari adalah hujjah, yaitu dalil yang tersusun dari qadhiyah-qadhiyah yang sudah diketahui. Seluruh bab mantiq pada hakikatnya melayani dua jalan ini.","judul":"Tashawwur dan Tashdiq","rujukan":["As-Sullam al-Munawraq · Bab Tashawwur dan Tashdiq","Isaguji · Muqaddimah"]},{"arab":"الدَّلَالَةُ وَأَقْسَامُهَا الثَّلَاثَةُ","contoh":"Kata 'rumah' secara muthabaqah menunjuk bangunan tempat tinggal secara utuh, secara tadhamun menunjuk atap atau dindingnya, dan secara iltizam menunjuk adanya pembangunnya.","isi":"Dalalah adalah keadaan suatu lafazh yang apabila dipahami, pikiran berpindah kepada maknanya. Yang dibahas dalam mantiq adalah dalalah lafazhiyah wadh'iyah, yaitu penunjukan lafazh atas makna karena peletakan bahasa.\n\nDalalah ini terbagi tiga. Pertama, muthabaqah: lafazh menunjuk seluruh maknanya, seperti 'insan' menunjuk hewan yang berpikir. Kedua, tadhamun: lafazh menunjuk sebagian maknanya, seperti 'insan' menunjuk 'hewan' saja. Ketiga, iltizam: lafazh menunjuk makna lain yang lazim menyertainya, seperti 'insan' menunjuk 'dapat menerima ilmu'.\n\nMembedakan tiga dalalah ini penting agar tidak salah memahami ucapan. Banyak perdebatan lahir karena satu pihak memahami lafazh secara muthabaqah, sedangkan pihak lain memahaminya secara iltizam.","judul":"Dalalah dan Tiga Macamnya","rujukan":["As-Sullam al-Munawraq · Bab Dalalah","Isaguji · Bab Dalalah","Syarh Isaguji · Bab Dalalah"]},{"arab":"اللَّفْظُ المُفْرَدُ وَالمُرَكَّبُ وَأَقْسَامُهُ","contoh":"'Kitab' adalah lafazh mufrad, 'kitab Zaid' murakkab naqish, dan 'Zaid membaca kitab' murakkab tam.","isi":"Lafazh terbagi menjadi mufrad dan murakkab. Mufrad adalah lafazh yang bagiannya tidak menunjuk bagian maknanya, seperti 'Zaid' dan 'insan'. Murakkab adalah lafazh yang bagiannya menunjuk bagian maknanya, seperti 'Zaid berdiri' dan 'hewan yang berpikir'.\n\nLafazh mufrad terbagi menjadi isim, fi'il, dan harf. Isim menunjuk makna pada dirinya tanpa terikat waktu, fi'il menunjuk makna yang terikat salah satu dari tiga waktu, dan harf menunjuk makna pada selainnya. Murakkab terbagi menjadi tam, yang sempurna faedahnya seperti kalimat berita, dan naqish, yang tidak sempurna seperti susunan idhafah 'kitab Zaid'.\n\nPembagian lafazh juga dilihat dari kesamaan makna: mutawathi' apabila makna sama rata pada individunya seperti 'insan', musyakkik apabila berbeda tingkat seperti 'putih', musytarak apabila satu lafazh mempunyai banyak makna seperti 'ain', dan mutaradif apabila banyak lafazh satu makna seperti 'insan' dan 'basyar'.","judul":"Lafazh Mufrad, Murakkab, dan Pembagiannya","rujukan":["As-Sullam al-Munawraq · Bab Lafazh","Isaguji · Bab Lafazh Mufrad"]},{"arab":"الْكُلِّيُّ وَالْجَزْئِي","contoh":"'Siswa' adalah kulli karena berlaku bagi banyak orang, sedangkan 'Ahmad yang duduk di bangku ini' adalah juz'i.","isi":"Kulli adalah makna yang tidak terhalang untuk berlaku bagi banyak individu, seperti 'insan', 'hewan', dan 'berdiri'. Juz'i adalah makna yang terhalang berlaku bagi banyak individu karena menunjuk satu tertentu, seperti 'Zaid ini' dan 'matahari ini'.\n\nKulli terbagi menjadi dzati, yang menjadi bagian hakikat individunya seperti 'hewan' bagi insan, dan 'aradhi, yang bukan bagian hakikat seperti 'berjalan' bagi insan. Pembagian ini menjadi pintu masuk kepada al-kulliyyat al-khams.\n\nPerbedaan kulli dan juz'i juga menentukan bentuk qadhiyah. Hukum atas kulli dapat bersifat kulliyah atau juz'iyyah, sedangkan hukum atas juz'i tertentu disebut qadhiyah syakhshiyah, seperti 'Zaid berdiri'.","judul":"Kulli dan Juz'i","rujukan":["As-Sullam al-Munawraq · Bab Kulli dan Juz'i","Isaguji · Bab Kulli dan Juz'i"]},{"arab":"الْكُلِّيَّاتُ الْخَمْسُ","contoh":"Bagi insan: jinsnya hewan, nau'nya insan itu sendiri, fashlnya berpikir, khashshahnya dapat tertawa, dan 'aradh 'amnya berjalan.","isi":"Al-kulliyyat al-khams adalah lima macam kulli: jins, nau', fashl, khashshah, dan 'aradh 'am. Jins dikatakan atas banyak hakikat yang berbeda, seperti 'hewan' atas insan dan kuda. Nau' dikatakan atas banyak individu yang sama hakikatnya, seperti 'insan' atas Zaid dan Amr.\n\nFashl membedakan sesuatu dari yang se-jins dengannya dalam hakikat, seperti 'berpikir' bagi insan. Khashshah adalah sifat khusus satu hakikat tetapi bukan bagian hakikatnya, seperti 'dapat tertawa' bagi insan. 'Aradh 'am adalah sifat umum yang dikatakan atas banyak hakikat, seperti 'berjalan'.\n\nJins, nau', dan fashl termasuk dzati karena menyentuh hakikat, sedangkan khashshah dan 'aradh 'am termasuk 'aradhi. Kelima kulli ini adalah bahan penyusun had dan rasm pada bab berikutnya.","judul":"Al-Kulliyyat al-Khams: Lima Kulli","rujukan":["As-Sullam al-Munawraq · Bab Al-Kulliyyat al-Khams","Isaguji · Bab Al-Kulliyyat al-Khams","Syarh Isaguji · Bab Al-Kulliyyat al-Khams"]},{"arab":"الحَدُّ وَالرَّسْمُ وَشُرُوطُ التَّعْرِيفِ","contoh":"Mendefinisikan 'insan' sebagai 'makhluk yang berjalan dengan dua kaki' adalah rasm, sedangkan 'hewan yang berpikir' adalah had tamm.","isi":"Qaul syarih atau definisi terbagi menjadi had dan rasm. Had tamm tersusun dari jins qarib dan fashl qarib, seperti 'insan adalah hewan yang berpikir'. Had naqish tersusun dari jins ba'id dan fashl, atau fashl saja. Rasm tamm tersusun dari jins qarib dan khashshah, seperti 'insan adalah hewan yang dapat tertawa', dan rasm naqish tersusun dari jins ba'id dan khashshah, atau khashshah saja.\n\nDefinisi yang baik harus jami' dan mani': mencakup seluruh individu yang didefinisikan dan menolak yang bukan darinya. Ia tidak boleh lebih samar dari yang didefinisikan, tidak boleh berputar dengan mendefinisikan sesuatu dengan dirinya sendiri, dan tidak boleh memakai lafazh musytarak yang membingungkan tanpa penjelasan.\n\nDefinisi juga tidak boleh memakai kata 'atau' yang menimbulkan keraguan dan tidak boleh mendefinisikan dengan lawan yang sama samar, seperti mendefinisikan genap dengan bukan ganjil tanpa penjelasan. Definisi yang rusak menghasilkan tashawwur yang rusak, dan tashawwur yang rusak merusak tashdiq sesudahnya.","judul":"Had dan Rasm serta Syarat Definisi yang Baik","rujukan":["As-Sullam al-Munawraq · Bab Had dan Rasm","Isaguji · Bab Had dan Rasm","Idhah al-Mubham · Bab Had dan Rasm"]},{"arab":"القَضِيَّةُ الحَمْلِيَّةُ وَأَقْسَامُهَا","contoh":"'Setiap insan adalah hewan' mujibah kulliyah, 'tidak ada batu yang berpikir' salibah kulliyah, 'sebagian hewan adalah insan' mujibah juz'iyyah, dan 'sebagian hewan bukan insan' salibah juz'iyyah.","isi":"Qadhiyah adalah ucapan yang mengandung penghukuman sehingga penuturnya dapat dikatakan benar atau dusta. Qadhiyah hamliyah menghukumi tetapnya mahmul bagi maudhu' atau ternafikkannya, seperti 'Zaid berdiri' dan 'Zaid tidak berdiri'. Bagian-bagiannya adalah maudhu', mahmul, dan nisbah yang menghubungkan keduanya.\n\nDilihat dari kualitasnya, qadhiyah hamliyah terbagi menjadi mujibah dan salibah. Dilihat dari kuantitasnya, ia terbagi menjadi kulliyah apabila hukum berlaku atas seluruh individu maudhu', juz'iyyah apabila atas sebagiannya, syakhshiyah apabila maudhu'nya tertentu, dan muhmal apabila tidak disebutkan kuantitasnya seperti 'insan merugi' dalam susunan tanpa kata setiap atau sebagian.\n\nEmpat bentuk yang paling sering dipakai dalam qiyas adalah mujibah kulliyah, salibah kulliyah, mujibah juz'iyyah, dan salibah juz'iyyah. Menguasai empat bentuk ini adalah kunci memahami tanaqudh, 'aks, dan syakl qiyas.","judul":"Qadhiyah Hamliyah dan Pembagiannya","rujukan":["As-Sullam al-Munawraq · Bab Qadhiyah Hamliyah","Isaguji · Bab Qadhiyah Hamliyah"]},{"arab":"الْقَضِيَّةُ الشَّرْطِيَّةُ الْمُتَّصِلَةُ وَالْمُنْفَصِلَةُ","contoh":"'Jika air dipanaskan maka ia mendidih' adalah muttashil, sedangkan 'benda ini diam atau bergerak' adalah munfashil haqiqiyah.","isi":"Qadhiyah syarthiyah tersusun dari dua qadhiyah yang dihubungkan alat syarat atau alat pemisah. Bagian pertamanya disebut muqaddam dan bagian keduanya disebut tali. Ia terbagi menjadi syarthi muttashil dan syarthi munfashil.\n\nSyarthi muttashil menghukumi adanya hubungan keharusan antara muqaddam dan tali, seperti 'jika matahari terbit maka siang ada'. Hubungan itu dapat bersifat luzumiyah karena ada sebab, atau ittifaqiyah karena kebetulan bersamaan. Syarthi munfashil menghukumi adanya pertentangan atau pilihan, seperti 'bilangan ini genap atau ganjil'.\n\nSyarthi munfashil terbagi tiga: mani'at al-jam' yang melarang keduanya berkumpul, mani'at al-khuluww yang melarang keduanya kosong, dan haqiqiyah yang melarang berkumpul sekaligus melarang kosong. Pembagian ini menentukan cara mengambil natijah dalam qiyas istitsna'i.","judul":"Qadhiyah Syarthiyah: Muttashil dan Munfashil","rujukan":["As-Sullam al-Munawraq · Bab Qadhiyah Syarthiyah","Isaguji · Bab Qadhiyah Syarthiyah"]},{"arab":"التَّنَاقُضُ","contoh":"Dakwaan 'semua siswa hadir' gugur dengan naqidhnya 'sebagian siswa tidak hadir' apabila satu siswa terbukti absen.","isi":"Tanaqudh adalah berbedanya dua qadhiyah dalam ijab dan salb sedemikian rupa sehingga yang satu benar dan yang lain dusta. Misalnya 'setiap insan adalah hewan' bertentangan dengan 'sebagian insan bukan hewan', dan 'tidak ada insan yang batu' bertentangan dengan 'sebagian insan adalah batu'.\n\nAgar benar-benar bertentangan, kedua qadhiyah harus bersatu dalam maudhu', mahmul, waktu, tempat, hubungan, dan syarat-syarat lainnya. Jika berbeda salah satunya, keduanya bisa sama-sama benar, seperti 'Zaid berdiri' pada pagi hari dan 'Zaid tidak berdiri' pada malam hari.\n\nPada qadhiyah mahshurah, naqidh mujibah kulliyah adalah salibah juz'iyyah, dan naqidh salibah kulliyah adalah mujibah juz'iyyah. Kaidah ini dipakai untuk membantah lawan: cukup datangkan naqidh dari dakwaannya yang terbukti benar.","judul":"Tanaqudh: Dua Qadhiyah yang Bertentangan","rujukan":["As-Sullam al-Munawraq · Bab Tanaqudh","Isaguji · Bab Tanaqudh"]},{"arab":"الْعَكْسُ الْمُسْتَوِي","contoh":"Dari 'setiap kuda adalah hewan' yang sah adalah 'sebagian hewan adalah kuda', bukan 'setiap hewan adalah kuda'.","isi":"'Aks mustawi adalah menjadikan maudhu' sebagai mahmul dan mahmul sebagai maudhu', dengan tetap menjaga kebenaran qadhiyah dan kualitas ijab atau salbnya. Misalnya 'tidak ada satu pun insan yang batu' ber-'aks menjadi 'tidak ada satu pun batu yang insan'.\n\nKaidahnya: salibah kulliyah ber-'aks menjadi salibah kulliyah, mujibah kulliyah dan mujibah juz'iyyah ber-'aks menjadi mujibah juz'iyyah, sedangkan salibah juz'iyyah tidak mempunyai 'aks yang selalu benar. Misalnya 'setiap insan adalah hewan' hanya ber-'aks menjadi 'sebagian hewan adalah insan', bukan 'setiap hewan adalah insan'.\n\nKesalahan 'aks adalah sumber kekeliruan yang sering terjadi. Dari 'setiap yang berilmu dihormati' tidak boleh disimpulkan 'setiap yang dihormati berilmu', karena 'aks yang sah hanya 'sebagian yang dihormati berilmu'.","judul":"'Aks Mustawi: Membalik Qadhiyah","rujukan":["As-Sullam al-Munawraq · Bab 'Aks Mustawi","Isaguji · Bab 'Aks Mustawi"]},{"arab":"الحَجَّةِ وَأَقْسَامُهَا الثَّلَاثَةُ","contoh":"'Alam berubah, setiap yang berubah baru, maka alam baru' adalah qiyas; meneliti seluruh siswa lalu menghukumi kelas itu hadir adalah istiqra'; menyamakan alam dengan rumah karena sama-sama tersusun adalah tamtsil.","isi":"Hujjah adalah susunan dari qadhiyah-qadhiyah yang diketahui untuk mencapai tashdiq yang belum diketahui. Apabila tashdiq yang dicari bersifat nazhari, ia tidak dapat dicapai kecuali dengan menyusun yang sudah diketahui, dan susunan itulah hujjah.\n\nHujjah terbagi tiga: qiyas, istiqra', dan tamtsil. Qiyas berjalan dari kulli kepada juz'i atau dari dua premis kepada natijah yang terkandung di dalamnya, dan inilah hujjah yang paling kuat apabila premisnya yaqin. Istiqra' berjalan dari individu-individu kepada hukum kulli. Tamtsil berjalan dari satu juz'i kepada juz'i lain karena kesamaan makna.\n\nKekuatan ketiganya berbeda. Qiyas yang premisnya yaqin menghasilkan yaqin, istiqra' tamm menghasilkan yaqin sedangkan istiqra' naqish menghasilkan zhann, dan tamtsil hanya menghasilkan zhann.","judul":"Hujjah dan Tiga Jalannya","rujukan":["As-Sullam al-Munawraq · Bab Hujjah","Isaguji · Bab Qiyas"]},{"arab":"الْقِيَاسُ الِإِقْتِرَانِيُّ وَإِشْكَالُهُ الْأَرْبَعَةُ","contoh":"Syakl pertama: 'Setiap insan adalah hewan, setiap hewan adalah jisim, maka setiap insan adalah jisim.' Hadd awsathnya adalah 'hewan'.","isi":"Qiyas iqtirani adalah qiyas yang natijahnya atau kebalikan natijahnya tidak disebutkan secara jelas dalam premis-premisnya. Ia tersusun dari muqaddimah shughra yang memuat hadd ashghar, muqaddimah kubra yang memuat hadd akbar, dan hadd awsath yang berulang pada kedua premis lalu hilang pada natijah.\n\nDilihat dari kedudukan hadd awsath, qiyas iqtirani mempunyai empat syakl. Syakl pertama: awsath menjadi mahmul pada shughra dan maudhu' pada kubra. Syakl kedua: awsath menjadi mahmul pada keduanya. Syakl ketiga: awsath menjadi maudhu' pada keduanya. Syakl keempat: awsath menjadi maudhu' pada shughra dan mahmul pada kubra.\n\nSyakl pertama adalah yang paling jelas dan paling sempurna karena susunannya alami, berjalan dari ashghar melalui awsath menuju akbar. Syakl-syakl lain pada dasarnya dikembalikan kepada syakl pertama untuk membuktikan natijahnya.","judul":"Qiyas Iqtirani dan Empat Syaklnya","rujukan":["As-Sullam al-Munawraq · Bab Qiyas Iqtirani","Isaguji · Bab Qiyas Iqtirani","Idhah al-Mubham · Bab Qiyas"]},{"arab":"شُرُوطُ الْإِنْتَاجِ وَقَوَاعِدُ الْقِيَاسِ","contoh":"'Sebagian hewan adalah insan, sebagian hewan adalah kuda' tidak menghasilkan natijah yang sah, karena kedua premisnya juz'iyyah dan hadd awsath 'hewan' tidak menyeluruh.","isi":"Tidak semua susunan dua premis menghasilkan natijah. Di antara kaidah umumnya: hadd awsath harus berlaku menyeluruh sekurang-kurangnya pada satu premis, tidak ada natijah dari dua premis salibah, tidak ada natijah dari dua premis juz'iyyah, dan apabila salah satu premis salibah maka natijahnya salibah, sedangkan apabila salah satunya juz'iyyah maka natijahnya juz'iyyah. Natijah selalu mengikuti premis yang lebih lemah.\n\nHadd akbar dan hadd ashghar tidak boleh meluas pada natijah melebihi luasnya pada premis, dan hadd awsath tidak boleh muncul pada natijah. Setiap syakl juga mempunyai syarat khususnya; misalnya syakl pertama mensyaratkan shughra mujibah dan kubra kulliyah.\n\nKaidah-kaidah ini menjaga qiyas dari kesimpulan yang melompat. Premis yang benar tetapi susunannya rusak tetap tidak menghasilkan natijah yang sah, sebagaimana bahan yang baik tidak menjadi bangunan tanpa susunan yang benar.","judul":"Syarat Natijah dan Kaidah Umum Qiyas","rujukan":["As-Sullam al-Munawraq · Bab Asykal Qiyas","Isaguji · Bab Asykal Qiyas","Hasyiyah al-Bajuri 'ala as-Sullam · Bab Qiyas"]},{"arab":"الْقِيَاسُ الِاسْتِثْنَائِي","contoh":"'Jika bilangan ini genap maka ia habis dibagi dua, tetapi bilangan ini tidak habis dibagi dua, maka bilangan ini tidak genap.'","isi":"Qiyas istitsna'i adalah qiyas yang natijahnya atau kebalikan natijahnya disebutkan secara jelas dalam premisnya, dengan alat istitsna' seperti 'tetapi'. Ia tersusun dari qadhiyah syarthiyah dan qadhiyah lain yang menetapkan atau menafikan salah satu bagiannya.\n\nPada syarthi muttashil ada dua cara yang sah: menetapkan muqaddam menghasilkan tali, dan menafikan tali menghasilkan penafian muqaddam. Sebaliknya, menafikan muqaddam atau menetapkan tali tidak menghasilkan natijah yang pasti. Misalnya dari 'jika matahari terbit maka siang ada' dan 'siang ada', tidak pasti matahari telah terbit dengan sebab itu saja.\n\nPada syarthi munfashil haqiqiyah, menetapkan satu bagian menghasilkan penafian bagian lain, dan menafikan satu bagian menghasilkan penetapan bagian lain. Adapun mani'at al-jam' hanya sah pada penetapan, dan mani'at al-khuluww hanya sah pada penafian.","judul":"Qiyas Istitsna'i","rujukan":["As-Sullam al-Munawraq · Bab Qiyas Istitsna'i","Isaguji · Bab Qiyas Istitsna'i"]},{"arab":"الِاسْتِقْرَاءُ التَّامُّ وَالنَّاقِصُ","contoh":"Meneliti 30 siswa dalam kelas dan semuanya hadir lalu menghukumi kelas itu hadir seluruhnya adalah istiqra' tamm.","isi":"Istiqra' adalah menghukumi kulli berdasarkan hukum yang ditemukan pada individu-individunya. Apabila seluruh individu diteliti, disebut istiqra' tamm dan hasilnya yaqin. Apabila hanya sebagian yang diteliti lalu hukumnya diberlakukan kepada semuanya, disebut istiqra' naqish dan hasilnya zhann.\n\nIstiqra' tamm mungkin dilakukan apabila individu terbatas dan dapat dihitung, seperti meneliti seluruh siswa dalam satu kelas. Istiqra' naqish dipakai pada hal yang individunya tidak terbatas, seperti menghukumi hewan mengunyah dengan rahang bawah berdasarkan hewan-hewan yang diteliti.\n\nKelemahan istiqra' naqish ialah kemungkinan adanya individu yang belum diteliti yang menyelisihi hukum umum itu. Karena itu hasilnya tidak boleh diklaim sebagai yaqin, melainkan zhann yang kuat atau lemah sesuai banyaknya penelitian.","judul":"Istiqra' Tamm dan Istiqra' Naqish","rujukan":["As-Sullam al-Munawraq · Bab Istiqra'","Isaguji · Bab Istiqra'"]},{"arab":"التَّمْثِيلُ","contoh":"Menghukumi alam ini baru karena disamakan dengan rumah yang tersusun dan baru adalah tamtsil; hasilnya zhann selama belum dikuatkan burhan.","isi":"Tamtsil adalah menghukumi satu juz'i dengan hukum juz'i lain karena ada makna bersama di antara keduanya. Bagian-bagiannya adalah asal yang diketahui hukumnya, cabang yang dicari hukumnya, hukum itu sendiri, dan makna bersama yang menjadi penghubung.\n\nTamtsil hanya menghasilkan zhann, karena kesamaan pada satu sisi tidak menjamin kesamaan pada sisi lain. Ia bermanfaat untuk mendekatkan pemahaman dan memberi dugaan, tetapi tidak cukup untuk membuktikan keyakinan yang pasti.\n\nTamtsil dalam mantiq perlu dibedakan dari qiyas ushul fiqih. Qiyas ushul fiqih menyamakan cabang dengan asal karena kesamaan 'illat hukum yang ditunjukkan dalil syariat, sedangkan tamtsil mantiq adalah penyamaan dua juz'i berdasarkan makna bersama menurut akal.","judul":"Tamtsil dan Kekuatannya","rujukan":["As-Sullam al-Munawraq · Bab Tamtsil","Isaguji · Bab Tamtsil"]},{"arab":"الْبُرْهَانُ اللَّمِيُّ وَالأَنِيُّ وَمُقَدِّمَاتُ الْيَقِينِ","contoh":"Mengetahui api ada karena melihat asap adalah jalan inni, sedangkan mengetahui benda terbakar karena terkena api adalah jalan limmi.","isi":"Burhan adalah qiyas yang tersusun dari premis-premis yaqin sehingga menghasilkan natijah yaqin. Premis yaqin itu disebut muqaddimat al-yaqin, antara lain awwaliyat yang diterima akal dengan sendirinya, musyahadat yang ditangkap indra, mujarrabat yang diketahui dari pengalaman berulang, hadsiyat, mutawatirat, dan qadhaya yang qiyasnya menyertainya.\n\nBurhan terbagi menjadi limmi dan inni. Burhan limmi berjalan dari sebab kepada akibat, karena hadd awsathnya adalah sebab adanya hukum pada kenyataan dan sebab mengetahuinya. Burhan inni berjalan dari akibat kepada sebab, karena hadd awsathnya hanya sebab mengetahui hukum, bukan sebab adanya hukum itu.\n\nPerbedaan yaqin dengan zhann, wahm, dan syakk terletak pada kepastian hukumnya. Yaqin pasti dan sesuai kenyataan, zhann condong kuat tetapi mungkin sebaliknya, wahm condong kepada pihak yang lemah, dan syakk berhenti di antara dua pihak tanpa condong.","judul":"Burhan Limmi, Burhan Inni, dan Muqaddimat al-Yaqin","rujukan":["As-Sullam al-Munawraq · Bab Burhan","Isaguji · Bab Burhan","Idhah al-Mubham · Bab Burhan"]},{"arab":"الصِّنَاعَاتِ الْخَمْسُ","contoh":"Pidato yang membangkitkan semangat dengan perumpamaan adalah khathabah atau syi'r, sedangkan pembuktian alam baru dengan premis yaqin adalah burhan.","isi":"Dilihat dari bahan premisnya, qiyas terbagi menjadi lima shina'ah. Pertama burhan, tersusun dari premis yaqin dan menghasilkan yaqin. Kedua jadal, tersusun dari premis masyhurah atau yang diterima lawan, untuk mengalahkan lawan dalam perdebatan.\n\nKetiga khathabah, tersusun dari premis yang diterima orang banyak atau yang disangka kuat, untuk meyakinkan pendengar dalam hal yang bermanfaat bagi mereka. Keempat syi'r, tersusun dari premis khayali yang menggerakkan jiwa untuk senang atau benci. Kelima mughalathah, tersusun dari premis yang tampak benar padahal dusta atau menyerupai premis masyhurah.\n\nMengetahui lima shina'ah ini membuat seseorang tidak tertipu oleh bentuk ucapan. Ucapan yang fasih dan menggerakkan perasaan belum tentu burhan, dan kemenangan dalam debat belum tentu menunjukkan kebenaran.","judul":"Shina'at Khams: Lima Macam Hujjah","rujukan":["As-Sullam al-Munawraq · Bab Shina'at Khams","Isaguji · Bab Shina'at Khams"]},{"arab":"الْمُغَالَطَةُ وَكَيْفِيَّةُ الِاحْتِرَازِ عَنْهَا","contoh":"'Setiap yang bergerak mempunyai tujuan, bumi bergerak, maka bumi mempunyai tujuan seperti manusia' adalah mughalathah apabila kata 'tujuan' dimaknai berbeda pada kedua premis.","isi":"Mughalathah adalah qiyas yang premisnya tampak benar padahal dusta, atau tampak masyhur padahal tidak, sehingga menyesatkan pikiran. Kesalahan dapat terletak pada lafazh, seperti memakai kata musytarak dengan dua makna berbeda dalam satu qiyas, dan dapat pula terletak pada makna, seperti mengambil natijah dari dua premis salibah.\n\nDi antara bentuknya: menyamakan yang berbeda, menggeneralisasi dari sebagian kecil, berdalil berputar dengan menjadikan natijah sebagai premis, dan menyerang pribadi lawan alih-alih dalilnya. Bentuk-bentuk ini tampak meyakinkan karena menyerupai qiyas yang sah.\n\nCara menghindarinya adalah memeriksa definisi setiap istilah, memastikan hadd awsath bermakna sama pada kedua premis, memeriksa kebenaran premis satu per satu, dan memeriksa syarat syakl yang dipakai. Apabila satu premis runtuh atau susunannya rusak, natijahnya tidak dapat diterima.","judul":"Mughalathah dan Cara Menghindarinya","rujukan":["As-Sullam al-Munawraq · Bab Shina'at Khams","Idhah al-Mubham · Bab Shina'at Khams","Hasyiyah al-Bajuri 'ala as-Sullam · Bab Shina'at Khams"]},{"arab":"المَنْطِقُ فِي أُصُولِ الفِقْهِ وَعِلْمِ الْكَلَامِ","contoh":"Ahli kalam menyusun: 'Alam berubah, setiap yang berubah baru, maka alam baru', lalu dari barunya alam ia membuktikan adanya Pencipta yang qadim.","isi":"Dalam ushul fiqih, mantiq dipakai sebagai alat untuk mendefinisikan istilah seperti hukum, wajib, dan qiyas, membedakan dalalah lafazh, serta menyusun istidlal secara runtut. Qiyas syarthi, tanaqudh, dan 'aks mustawi membantu fuqaha memeriksa apakah kesimpulan benar-benar lahir dari dalilnya.\n\nDalam ilmu kalam Ahlussunnah, mantiq dipakai untuk menyusun burhan, misalnya membuktikan alam ini baru dari premis bahwa alam berubah dan setiap yang berubah adalah baru. Ia juga dipakai untuk membantah syubhat dengan menunjukkan pertentangan dalam ucapan lawan atau kerusakan premisnya.\n\nKedudukan mantiq di kedua ilmu itu tetap sebagai alat, bukan sumber akidah dan hukum. Sumbernya adalah Al-Qur'an dan Sunnah dengan pemahaman ulama Ahlussunnah, sedangkan mantiq menjaga cara berpikir ketika memahami dan membelanya. Dengan kedudukan ini, mantiq bermanfaat tanpa melampaui batasnya.","judul":"Mantiq dalam Ushul Fiqih dan Ilmu Kalam Ahlussunnah","rujukan":["As-Sullam al-Munawraq · Muqaddimah","Idhah al-Mubham · Muqaddimah","Hasyiyah al-Bajuri 'ala as-Sullam · Muqaddimah"]}];
let mantiqQ='';
function mantiqCount(lv){if(!BANK)return 0;return BANK.soal.filter(q=>q[0]==='Ilmu Mantiq'&&(!lv||q[1]===lv)).length;}
async function renderMantiq(){view='mantiq';applyTheme();if(!BANK){app.innerHTML=ksLoadingPanel('Memuat Ilmu Mantiq');await loadBank();if(view!=='mantiq')return;}
 const toks=searchTokens(mantiqQ);
 const list=MANTIQ.map((b,i)=>({b,i})).filter(({b})=>{
  if(!toks.length)return true;
  const hay=(b.judul+' '+b.isi+' '+(b.contoh||'')).toLowerCase();
  return toks.every(t=>hay.includes(t));});
 app.innerHTML=header()+`<main><button class="back" onclick="renderQuiz()">← Kuis Kitab</button>
 <h2>Materi Ilmu Mantiq</h2>
 <div class="row">
  <button class="btn" onclick="renderQuizLevel('Ilmu Mantiq')">✎ Kuis Ilmu Mantiq (${mantiqCount(null).toLocaleString('id-ID')} soal)</button>
  <button class="btn btn2" onclick="renderTanya()">✦ Tanya Istilah Mantiq</button>
 </div>
 <div class="searchwrap" style="margin:12px 0">
  <textarea class="wrapbox" id="mantiq-q" rows="1" placeholder="Cari materi, mis. qiyas, dalalah, definisi…"
   aria-label="Cari materi mantiq" oninput="mantiqQ=this.value;renderMantiqKeep(this)"
   onkeydown="if(event.key==='Enter'&&!event.shiftKey)event.preventDefault()">${esc(mantiqQ)}</textarea>
  ${mantiqQ?`<button class="clear" aria-label="Hapus pencarian" onclick="mantiqQ='';renderMantiq()">✕</button>`:''}
 </div>
 <div class="count">${list.length.toLocaleString('id-ID')} dari ${MANTIQ.length} bab materi</div>
 ${list.length?list.map(({b,i})=>`<details class="fold mantiqbab" ${toks.length?'open':''}>
   <summary>${i+1}. ${esc(b.judul)}${b.arab?' · <span dir="rtl">'+esc(b.arab)+'</span>':''}</summary>
   ${b.isi.split(/\n\n+/).map(p=>`<p>${esc(p)}</p>`).join('')}
   ${b.contoh?`<div class="contoh"><b>Contoh:</b> ${esc(b.contoh)}</div>`:''}
   <div class="ruj">Rujukan: ${b.rujukan.map(x=>esc(refStrLengkap(x))).join(' · ')}</div>
  </details>`).join('')
  :`<div class="empty">Tidak ada bab yang cocok.<br>Coba kata lain.
    <button class="btn btn2" onclick="mantiqQ='';renderMantiq()">Tampilkan Semua Bab</button></div>`}
 </main>`+nav();growAll();}
function renderMantiqKeep(el){const pos=el.selectionStart;renderMantiq();
 const n=document.getElementById('mantiq-q');if(n){n.focus();autoGrow(n);
 try{n.setSelectionRange(pos,pos)}catch(e){}}}
// /MAHDI-MANTIQ
// ===== Tanya Jawab Berujukan (MAHDI-TANYA) =====
// Pengguna mengetik pertanyaan, aplikasi menjawab sesuai rujukan: pertanyaan
// dicocokkan dengan 100 kasus & jawaban, isi kitab yang ada, dan bank soal
// terverifikasi di aplikasi. Tanpa server, tanpa karangan: bila jawabannya
// tidak ada di koleksi, aplikasi mengatakannya jujur dan menawarkan kasus
// terdekat. Rujukan hanya kitab klasik Ahlussunnah (tanpa pengarang Wahabi);
// jilid/halaman hanya bila terverifikasi dari edisi yang disebut.
let tjQ='',tjResult=null;
const TJ_DEFS=[["najis","Fiqih",["najasa","kotoran najis","najis mughallazhah"],"Benda kotor yang menghalangi sahnya shalat dan ibadah tertentu bila mengenai badan, pakaian, atau tempat. Dalam mazhab Syafi'i, anjing dan babi termasuk najis berat (mughallazhah) yang dicuci tujuh kali, salah satunya dengan tanah, sedangkan najis lain umumnya cukup dibasuh hingga hilang zat, warna, rasa, dan baunya.",["Fathul Qarib · Kitab Thaharah","Safinatun Najah · Bab Najis"]],["wudhu","Fiqih",["wudu","wudlu","berwudhu"],"Membasuh wajah dan kedua tangan sampai siku, mengusap sebagian kepala, dan membasuh kedua kaki sampai mata kaki dengan niat dan tertib untuk menghilangkan hadats kecil. Dalam mazhab Syafi'i niat dan tertib termasuk rukun wudhu, berbeda dengan mazhab Hanafi yang memandangnya sunnah.",["Fathul Qarib · Kitab Thaharah","Safinatun Najah · Bab Wudhu"]],["tayamum","Fiqih",["tayammum","bertayamum"],"Mengusap wajah dan kedua tangan sampai siku dengan debu yang suci sebagai pengganti wudhu atau mandi wajib ketika air tidak ada atau tidak dapat digunakan. Mazhab Syafi'i mensyaratkan usapan tangan sampai siku, sedangkan mazhab Maliki dan Hanbali mencukupkan sampai pergelangan tangan.",["Fathul Qarib · Kitab Thaharah","Muqaddimah Hadhramiyyah · Bab Tayamum"]],["hadats","Fiqih",["hadas","hadath","berhadats"],"Keadaan tidak suci pada seseorang yang menghalangi sahnya shalat dan ibadah tertentu. Hadats kecil dihilangkan dengan wudhu atau tayamum, sedangkan hadats besar dihilangkan dengan mandi wajib atau tayamum.",["Safinatun Najah · Bab Hadats","Fathul Qarib · Kitab Thaharah"]],["junub","Fiqih",["janabah","berjunub","junub besar"],"Orang yang berhadas besar karena keluar mani atau hubungan suami istri, meskipun mani tidak keluar. Ia wajib mandi sebelum shalat dan, menurut mazhab Syafi'i, dilarang membaca Al-Qur'an serta berdiam di masjid sebelum bersuci.",["Fathul Qarib · Kitab Thaharah","Kifayatul Akhyar · Kitab Thaharah"]],["haid","Fiqih",["haidl","menstruasi","datang bulan"],"Darah yang keluar dari rahim perempuan yang sehat, bukan karena melahirkan, pada usia minimal sembilan tahun qamariyah. Dalam mazhab Syafi'i masa haid minimal sehari semalam dan maksimal lima belas hari, sedangkan mazhab Hanafi menetapkan minimal tiga hari dan maksimal sepuluh hari.",["Fathul Qarib · Kitab Thaharah","Safinatun Najah · Bab Haid"]],["nifas","Fiqih",["darah nifas","nifas melahirkan"],"Darah yang keluar setelah melahirkan. Dalam mazhab Syafi'i nifas tidak mempunyai batas minimal dan maksimalnya enam puluh hari, sedangkan mazhab Hanafi menetapkan maksimal empat puluh hari.",["Fathul Qarib · Kitab Thaharah","Safinatun Najah · Bab Nifas"]],["istihadhah","Fiqih",["istihadha","istihadoh","darah istihadhah"],"Darah penyakit yang keluar dari rahim di luar masa haid dan nifas, atau melebihi batas maksimal keduanya. Perempuan istihadhah tetap wajib shalat dan puasa; ia membersihkan dan membalut kemaluannya lalu berwudhu untuk setiap shalat fardhu setelah masuk waktunya.",["Fathul Qarib · Kitab Thaharah","Kifayatul Akhyar · Kitab Thaharah"]],["zakat","Fiqih",["zakah","zakat mal","zakat harta"],"Ibadah harta yang wajib dikeluarkan dengan kadar tertentu kepada golongan penerima yang berhak apabila syarat-syaratnya terpenuhi. Zakat berfungsi menyucikan harta dan menolong mustahik, dan berbeda dari sedekah sunnah yang tidak terikat nisab dan kadar tertentu.",["Fathul Qarib · Kitab Zakat","Safinatun Najah · Bab Zakat"]],["nisab","Fiqih",["nishab","batas zakat","nisab zakat"],"Batas minimal harta yang mewajibkan zakat, misalnya emas dua puluh dinar, perak dua ratus dirham, unta lima ekor, sapi tiga puluh ekor, dan kambing empat puluh ekor. Harta yang belum mencapai nisab tidak wajib dizakati, kecuali zakat fitrah yang tidak mensyaratkan nisab.",["Fathul Qarib · Kitab Zakat","Minhaj ath-Thalibin · Kitab Zakat"]],["haul","Fiqih",["hawl","haul zakat","satu tahun zakat"],"Genapnya satu tahun qamariyah atas kepemilikan harta yang mencapai nisab, sebagai syarat wajib zakat emas, perak, hewan ternak, dan harta perdagangan. Haul tidak disyaratkan pada zakat tanaman, rikaz, dan zakat fitrah.",["Fathul Qarib · Kitab Zakat","Kifayatul Akhyar · Kitab Zakat"]],["puasa","Fiqih",["shaum","shiyam","berpuasa"],"Menahan diri dari makan, minum, dan hal-hal yang membatalkan puasa sejak terbit fajar shadiq sampai terbenam matahari dengan niat. Puasa Ramadhan wajib bagi muslim yang mukallaf dan mampu; dalam mazhab Syafi'i niat puasa wajib harus dilakukan pada malam hari sebelum fajar.",["Fathul Qarib · Kitab Puasa","Safinatun Najah · Bab Puasa"]],["i'tikaf","Fiqih",["itikaf","iktikaf","beritikaf"],"Berdiam di masjid dengan niat beribadah kepada Allah. Dalam mazhab Syafi'i i'tikaf sah meskipun sebentar selama masih disebut berdiam dan tidak disyaratkan berpuasa, berbeda dengan mazhab Hanafi dan Maliki yang mensyaratkan puasa untuk i'tikaf yang diwajibkan.",["Fathul Qarib · Kitab Puasa","Al-Majmu' · Kitab I'tikaf"]],["mahram","Fiqih",["muhrim","mahram nikah","haram dinikahi"],"Orang yang haram dinikahi untuk selamanya karena hubungan nasab, persusuan, atau pernikahan. Laki-laki mahram juga boleh menemani perempuan dalam safar dan melihat bagian tubuh yang biasa tampak menurut ketentuan syariat.",["Fathul Qarib · Kitab Nikah","Kifayatul Akhyar · Kitab Nikah"]],["aurat","Fiqih",["aurot","aurat shalat","menutup aurat"],"Bagian tubuh yang wajib ditutup dan haram dilihat oleh orang yang tidak berhak. Dalam shalat, aurat laki-laki adalah antara pusar dan lutut, sedangkan aurat perempuan merdeka adalah seluruh tubuh kecuali wajah dan kedua telapak tangan.",["Fathul Qarib · Kitab Shalat","Safinatun Najah · Bab Syarat Shalat"]],["riba","Fiqih",["riba fadhl","riba nasiah","riba nasi'ah"],"Tambahan atau penundaan yang terlarang dalam pertukaran barang ribawi dan dalam utang piutang. Riba fadhl adalah kelebihan takaran atau timbangan pada pertukaran barang ribawi sejenis, sedangkan riba nasi'ah adalah penundaan penyerahan salah satu barang ribawi yang dipertukarkan atau tambahan karena penundaan utang.",["Fathul Qarib · Kitab Buyu'","Kifayatul Akhyar · Kitab Buyu'"]],["gharar","Fiqih",["garar","gharar jual beli","ketidakjelasan akad"],"Ketidakjelasan yang besar dalam akad mengenai wujud, kadar, sifat, atau penyerahan barang sehingga rawan menimbulkan sengketa. Gharar yang berat membatalkan akad, sedangkan gharar ringan yang sulit dihindari dan tidak menimbulkan sengketa dimaafkan.",["Fathul Qarib · Kitab Buyu'","Minhaj ath-Thalibin · Kitab Buyu'"]],["ijarah","Fiqih",["ijaroh","sewa menyewa","akad ijarah"],"Akad atas manfaat barang atau jasa yang diketahui dengan imbalan yang diketahui dalam jangka waktu tertentu, seperti menyewa rumah atau mengupah pekerja. Manfaat yang diakadkan harus halal, diketahui, dan dapat diserahkan.",["Fathul Qarib · Kitab Ijarah","Kifayatul Akhyar · Kitab Ijarah"]],["wakalah","Fiqih",["wakala","perwakilan","kuasa wakalah"],"Pelimpahan kuasa kepada orang lain untuk melakukan tindakan yang boleh diwakilkan selama pemberi kuasa masih hidup, seperti mewakilkan jual beli atau pembayaran utang. Ibadah badan yang tidak boleh diwakilkan, seperti shalat dan puasa, tidak sah diwakilkan.",["Fathul Qarib · Kitab Wakalah","Minhaj ath-Thalibin · Kitab Wakalah"]],["kafalah","Fiqih",["kafala","jaminan badan","penanggungan badan"],"Penanggungan untuk menghadirkan orang yang wajib hadir, misalnya menghadirkan orang yang berutang di hadapan pihak yang berhak menagih. Dalam mazhab Syafi'i kafalah khusus untuk jaminan badan, sedangkan menanggung pembayaran utang disebut dhaman.",["Fathul Qarib · Kitab Dhaman","Kifayatul Akhyar · Kitab Dhaman"]],["luqathah","Fiqih",["luqatah","luqothoh","barang temuan"],"Barang hilang yang ditemukan seseorang dan tidak diketahui pemiliknya. Barang yang bernilai wajib dijaga dan diumumkan selama satu tahun; setelah itu penemu boleh memilikinya dengan kewajiban mengembalikannya bila pemiliknya datang dan menuntut.",["Fathul Qarib · Kitab Luqathah","Minhaj ath-Thalibin · Kitab Luqathah"]],["thaharah","Fiqih",["taharah","thoharoh","bersuci"],"Bersuci dari hadats dan najis dengan air atau, bila tidak mampu, dengan debu atau alat suci lain sesuai ketentuan syariat. Thaharah merupakan syarat sah shalat dan ibadah tertentu lainnya.",["Fathul Qarib · Kitab Thaharah","Safinatun Najah · Bab Thaharah"]],["istinja","Fiqih",["istinja'","cebok","bersuci setelah buang air"],"Membersihkan qubul atau dubur setelah buang air kecil atau besar dengan air atau benda kesat yang suci seperti batu dan tisu. Bila memakai benda kesat, minimal tiga usapan hingga bersih; memakai air lebih utama dan menggabungkan keduanya paling utama.",["Fathul Qarib · Kitab Thaharah","Muqaddimah Hadhramiyyah · Bab Istinja"]],["ghusl/mandi wajib","Fiqih",["ghusl","mandi wajib","mandi junub","gusl"],"Meratakan air ke seluruh tubuh dengan niat menghilangkan hadats besar. Mandi wajib disebabkan antara lain oleh junub, haid, nifas, dan melahirkan; rukunnya dalam mazhab Syafi'i adalah niat dan meratakan air ke seluruh badan termasuk rambut dan kulit.",["Fathul Qarib · Kitab Thaharah","Safinatun Najah · Bab Mandi Wajib"]],["masah khuf","Fiqih",["mengusap khuf","masah atas khuf","khuf"],"Mengusap bagian atas khuf, yaitu sepatu kulit yang menutup mata kaki, sebagai pengganti membasuh kaki dalam wudhu. Khuf harus dipakai dalam keadaan suci sempurna; masa usapan sehari semalam bagi mukim dan tiga hari tiga malam bagi musafir.",["Fathul Qarib · Kitab Thaharah","Kifayatul Akhyar · Kitab Thaharah"]],["shalat","Fiqih",["salat","solat","sholat"],"Ibadah berupa ucapan dan perbuatan yang diawali takbiratul ihram dan diakhiri salam dengan syarat dan rukun tertentu. Shalat lima waktu hukumnya fardhu ain atas setiap muslim mukallaf, dan merupakan tiang agama serta kewajiban ibadah badan yang paling utama setelah dua kalimat syahadat.",["Fathul Qarib · Kitab Shalat","Safinatun Najah · Bab Shalat"]],["adzan","Fiqih",["azan","adzan shalat","seruan shalat"],"Seruan dengan lafaz tertentu untuk memberitahukan masuknya waktu shalat fardhu dan mengajak orang berjamaah. Hukum adzan sunnah muakkadah untuk shalat fardhu yang dikerjakan berjamaah maupun sendiri.",["Fathul Qarib · Kitab Shalat","Muqaddimah Hadhramiyyah · Bab Adzan dan Iqamah"]],["iqamah","Fiqih",["iqomah","iqamat","komat"],"Lafaz tertentu yang dibaca sebagai tanda shalat fardhu segera dimulai, lebih ringkas daripada adzan. Hukum iqamah sunnah muakkadah sebelum shalat fardhu, baik berjamaah maupun sendiri.",["Fathul Qarib · Kitab Shalat","Muqaddimah Hadhramiyyah · Bab Adzan dan Iqamah"]],["imam","Fiqih",["imam shalat","imam jamaah"],"Orang yang memimpin shalat berjamaah dan diikuti gerakannya oleh makmum. Dalam mazhab Syafi'i niat menjadi imam tidak wajib kecuali pada shalat yang mensyaratkan berjamaah seperti shalat Jumat, sedangkan makmum wajib berniat mengikuti imam.",["Fathul Qarib · Kitab Shalat","Kifayatul Akhyar · Kitab Shalat"]],["makmum","Fiqih",["makmum shalat","pengikut imam","ma'mum"],"Orang yang mengikuti imam dalam shalat berjamaah dengan niat mengikuti. Makmum tidak boleh mendahului imam dalam rukun perbuatan dan wajib mengikuti gerakan imam sesuai ketentuan shalat berjamaah.",["Fathul Qarib · Kitab Shalat","Minhaj ath-Thalibin · Kitab Shalat"]],["masbuq","Fiqih",["makmum masbuq","terlambat berjamaah","masbuk"],"Makmum yang terlambat sehingga tidak mendapatkan satu rakaat penuh bersama imam, yaitu tidak ikut ruku' bersama imam pada rakaat tersebut. Setelah imam salam, ia menyempurnakan rakaat yang tertinggal, dan rakaat yang didapatnya bersama imam dihitung sebagai awal shalatnya menurut mazhab Syafi'i.",["Fathul Qarib · Kitab Shalat","I'anatuth Thalibin · Kitab Shalat"]],["qashar","Fiqih",["qasar","shalat qashar","mengqashar shalat"],"Meringkas shalat fardhu empat rakaat menjadi dua rakaat bagi musafir yang menempuh jarak minimal dua marhalah, sekitar delapan puluh kilometer, dalam perjalanan yang mubah. Dalam mazhab Syafi'i qashar hukumnya boleh dan niat qashar dilakukan saat takbiratul ihram, sedangkan mazhab Hanafi mewajibkannya bagi musafir.",["Fathul Qarib · Kitab Shalat","Kifayatul Akhyar · Kitab Shalat"]],["jama'","Fiqih",["jama","shalat jama","jama taqdim","jama takhir"],"Menggabungkan shalat Dzuhur dengan Ashar atau Maghrib dengan Isya dalam satu waktu, baik dengan jama' taqdim maupun jama' takhir, karena sebab seperti safar dan hujan. Shalat Subuh tidak boleh dijama' dengan shalat lain, dan mazhab Hanafi tidak membolehkan jama' karena safar kecuali di Arafah dan Muzdalifah.",["Fathul Qarib · Kitab Shalat","Kifayatul Akhyar · Kitab Shalat"]],["sujud sahwi","Fiqih",["sujud sahu","sujud karena lupa"],"Dua sujud yang dilakukan untuk menambal kekurangan atau keraguan dalam shalat, seperti meninggalkan sunnah ab'adh atau ragu jumlah rakaat. Dalam mazhab Syafi'i sujud sahwi dilakukan sebelum salam, sedangkan mazhab Hanafi melakukannya setelah salam.",["Fathul Qarib · Kitab Shalat","Muqaddimah Hadhramiyyah · Bab Sujud Sahwi"]],["zakat fitrah","Fiqih",["zakat fitri","fitrah","zakat badan"],"Zakat badan yang wajib atas setiap muslim yang memiliki kelebihan makanan pokok untuk dirinya dan tanggungannya pada malam dan hari raya Idul Fitri. Kadarnya satu sha' makanan pokok negeri setempat untuk setiap jiwa, dan waktu paling utama mengeluarkannya adalah sebelum shalat Id.",["Fathul Qarib · Kitab Zakat","Safinatun Najah · Bab Zakat Fitrah"]],["fidyah","Fiqih",["fidya","fidyah puasa","tebusan puasa"],"Tebusan berupa memberi makan fakir miskin yang menggantikan kewajiban yang tidak mampu dilakukan, seperti puasa bagi orang tua renta atau sakit yang tidak diharapkan sembuh. Dalam mazhab Syafi'i fidyah puasa adalah satu mud makanan pokok untuk setiap hari yang ditinggalkan.",["Fathul Qarib · Kitab Puasa","Kifayatul Akhyar · Kitab Puasa"]],["kafarat","Fiqih",["kaffarat","kafarat sumpah","tebusan kafarat"],"Tebusan wajib karena pelanggaran tertentu, seperti zhihar, pembunuhan tidak sengaja, hubungan suami istri di siang Ramadhan, dan melanggar sumpah. Bentuknya dapat berupa memerdekakan budak, berpuasa, atau memberi makan fakir miskin, dengan urutan atau pilihan sesuai ketentuan masing-masing pelanggaran.",["Fathul Qarib · Kitab Puasa","Minhaj ath-Thalibin · Kitab Kafarat"]],["haji","Fiqih",["ibadah haji","manasik haji"],"Ibadah menuju Baitullah pada waktu tertentu untuk melaksanakan manasik seperti ihram, wukuf di Arafah, thawaf ifadah, sa'i, dan tahallul. Haji wajib sekali seumur hidup bagi muslim yang mampu; dalam mazhab Syafi'i kewajibannya tidak harus segera selama diyakini masih mampu melaksanakannya kemudian.",["Fathul Qarib · Kitab Haji","Safinatun Najah · Bab Haji"]],["umrah","Fiqih",["umroh","ibadah umrah"],"Ibadah berupa ihram, thawaf, sa'i, dan tahallul yang tidak terikat waktu haji. Dalam mazhab Syafi'i umrah wajib sekali seumur hidup bagi yang mampu, sedangkan mazhab Hanafi dan Maliki memandangnya sunnah muakkadah.",["Fathul Qarib · Kitab Haji","Kifayatul Akhyar · Kitab Haji"]],["ihram","Fiqih",["ihrom","ber ihram","larangan ihram"],"Niat masuk ibadah haji atau umrah yang disertai larangan-larangan tertentu selama ihram. Di antara larangannya adalah memakai pakaian berjahit dan menutup kepala bagi laki-laki, memakai wangi-wangian, memotong rambut dan kuku, berburu hewan darat, melakukan akad nikah, dan hubungan suami istri.",["Fathul Qarib · Kitab Haji","Minhaj ath-Thalibin · Kitab Haji"]],["thawaf","Fiqih",["tawaf","thowaf","mengelilingi kabah"],"Mengelilingi Ka'bah sebanyak tujuh putaran dimulai dari Hajar Aswad dengan posisi Ka'bah di sebelah kiri. Dalam mazhab Syafi'i thawaf disyaratkan suci dari hadats dan najis serta menutup aurat, sedangkan mazhab Hanafi memandang kesucian sebagai kewajiban yang tidak menjadi syarat sah thawaf.",["Fathul Qarib · Kitab Haji","Kifayatul Akhyar · Kitab Haji"]],["sa'i","Fiqih",["sai","sa i","lari kecil shafa marwah"],"Berjalan antara bukit Shafa dan Marwah sebanyak tujuh kali, dimulai dari Shafa dan berakhir di Marwah, setelah thawaf. Dalam mazhab Syafi'i sa'i adalah rukun haji dan umrah, sedangkan mazhab Hanafi memandangnya wajib yang bila ditinggalkan dikenai dam.",["Fathul Qarib · Kitab Haji","Minhaj ath-Thalibin · Kitab Haji"]],["wukuf","Fiqih",["wuquf","wukuf arafah","hadir di arafah"],"Hadir di Arafah pada tanggal sembilan Dzulhijjah sejak tergelincir matahari sampai terbit fajar tanggal sepuluh Dzulhijjah. Wukuf adalah rukun haji yang paling agung dan cukup dengan hadir sesaat di wilayah Arafah pada waktu tersebut.",["Fathul Qarib · Kitab Haji","Kifayatul Akhyar · Kitab Haji"]],["nikah","Fiqih",["pernikahan","akad nikah","kawin"],"Akad yang menghalalkan hubungan suami istri dengan lafaz ijab dan kabul yang memenuhi rukun dan syaratnya. Dalam mazhab Syafi'i wali dan dua orang saksi laki-laki yang adil merupakan syarat sah nikah, sedangkan mazhab Hanafi membolehkan perempuan dewasa menikahkan dirinya sendiri.",["Fathul Qarib · Kitab Nikah","Kifayatul Akhyar · Kitab Nikah"]],["talak","Fiqih",["thalaq","cerai talak","talak raj i"],"Melepaskan ikatan pernikahan dengan lafaz yang jelas (sharih) atau sindiran (kinayah) disertai niat, yang dilakukan oleh suami. Talak sunni adalah talak yang dijatuhkan saat istri suci dan belum digauli pada masa suci itu, sedangkan talak bid'i dijatuhkan saat istri haid atau suci tetapi telah digauli.",["Fathul Qarib · Kitab Talak","Minhaj ath-Thalibin · Kitab Talak"]],["khulu'","Fiqih",["khulu","khuluk","gugat cerai tebusan"],"Perpisahan suami istri atas permintaan istri dengan tebusan harta ('iwadh) yang diberikan kepada suami, menggunakan lafaz talak atau khulu'. Menurut pendapat yang kuat dalam mazhab Syafi'i khulu' termasuk talak ba'in yang mengurangi bilangan talak.",["Fathul Qarib · Kitab Talak","Kifayatul Akhyar · Kitab Khulu'"]],["iddah","Fiqih",["idah","masa iddah","masa tunggu"],"Masa tunggu perempuan setelah talak atau wafatnya suami sebelum ia boleh menikah lagi. Iddah perempuan hamil sampai melahirkan, yang berhaid tiga kali quru' yang dalam mazhab Syafi'i berarti masa suci, yang tidak berhaid tiga bulan, dan iddah wafat empat bulan sepuluh hari.",["Fathul Qarib · Kitab Talak","Minhaj ath-Thalibin · Kitab Iddah"]],["waris/faraid","Fiqih",["waris","faraid","faraidh","ilmu waris","pembagian warisan"],"Ilmu dan ketentuan pembagian harta peninggalan kepada ahli waris yang berhak menurut syariat, setelah dikeluarkan biaya pengurusan jenazah, pelunasan utang, dan wasiat. Ahli waris ada yang mendapat bagian tertentu (dzawil furudh) dan ada yang mendapat sisa (ashabah).",["Fathul Qarib · Kitab Faraid","Kifayatul Akhyar · Kitab Faraid"]],["wasiat","Fiqih",["wasiyah","wasiat harta"],"Pemberian hak atau harta yang berlaku setelah pewasiat wafat. Wasiat untuk bukan ahli waris maksimal sepertiga harta peninggalan, sedangkan wasiat untuk ahli waris hanya berlaku bila diizinkan ahli waris lainnya setelah pewasiat wafat.",["Fathul Qarib · Kitab Wasiat","Minhaj ath-Thalibin · Kitab Wasiat"]],["hibah","Fiqih",["hiba","pemberian hibah","hadiah hibah"],"Pemberian kepemilikan harta tanpa imbalan yang dilakukan semasa hidup pemberi. Dalam mazhab Syafi'i hibah sah dengan ijab dan kabul serta serah terima barang (qabdhu) dengan izin pemberi.",["Fathul Qarib · Kitab Hibah","Kifayatul Akhyar · Kitab Hibah"]],["wakaf","Fiqih",["waqaf","wakaf harta","waqf"],"Menahan pokok harta yang kekal manfaatnya dan menyalurkan manfaatnya untuk kebaikan, sehingga harta itu tidak boleh dijual, diwariskan, atau dihibahkan. Dalam mazhab Syafi'i kepemilikan harta wakaf berpindah kepada Allah dan manfaatnya menjadi hak penerima wakaf.",["Fathul Qarib · Kitab Wakaf","Minhaj ath-Thalibin · Kitab Wakaf"]],["bai'/jual beli","Fiqih",["bai","jual beli","jual-beli","perdagangan"],"Pertukaran harta dengan harta secara ridha melalui ijab dan kabul yang memenuhi rukun dan syaratnya. Mazhab Syafi'i pada pendapat mu'tamad mensyaratkan lafaz ijab kabul, meskipun sebagian ulama Syafi'iyyah membolehkan jual beli mu'athah tanpa lafaz untuk barang yang lazim diperjualbelikan demikian.",["Fathul Qarib · Kitab Buyu'","Kifayatul Akhyar · Kitab Buyu'"]],["khiyar","Fiqih",["khiar","hak khiyar","khiyar majlis"],"Hak memilih untuk melanjutkan atau membatalkan akad, seperti khiyar majlis selama kedua pihak belum berpisah, khiyar syarat dalam jangka waktu yang disepakati, dan khiyar aib karena cacat barang. Khiyar majlis diakui mazhab Syafi'i dan Hanbali, tetapi tidak diakui mazhab Hanafi dan Maliki.",["Fathul Qarib · Kitab Buyu'","Minhaj ath-Thalibin · Kitab Buyu'"]],["salam","Fiqih",["bai salam","jual beli salam","salam akad"],"Jual beli barang yang disifati dengan jelas dan menjadi tanggungan penjual, dengan harga dibayar tunai di majlis akad dan penyerahan barang ditunda sampai waktu tertentu. Barang salam harus diketahui jenis, sifat, kadar, dan waktu penyerahannya agar tidak mengandung gharar.",["Fathul Qarib · Kitab Buyu'","Kifayatul Akhyar · Kitab Salam"]],["qiradh/mudharabah","Fiqih",["qiradh","mudharabah","mudharobah","bagi hasil"],"Kerja sama antara pemilik modal yang menyerahkan modal kepada pengelola untuk diperdagangkan, dengan keuntungan dibagi menurut kesepakatan. Kerugian modal ditanggung pemilik modal selama bukan karena kelalaian atau pelanggaran pengelola, sedangkan pengelola menanggung kerugian tenaga dan waktunya.",["Fathul Qarib · Kitab Qiradh","Minhaj ath-Thalibin · Kitab Qiradh"]],["syirkah","Fiqih",["syarikah","persekutuan","kerja sama syirkah"],"Kerja sama antara dua orang atau lebih dalam harta atau usaha untuk memperoleh keuntungan. Dalam mazhab Syafi'i syirkah yang sah hanya syirkah 'inan, sedangkan syirkah mufawadhah, abdan, dan wujuh tidak diakui, berbeda dengan mazhab Hanafi yang membolehkannya.",["Fathul Qarib · Kitab Syirkah","Kifayatul Akhyar · Kitab Syirkah"]],["rahn","Fiqih",["gadai","rahn gadai","jaminan utang"],"Menjadikan harta sebagai jaminan utang yang dapat dijual untuk melunasi utang bila orang yang berutang tidak mampu membayar. Barang gadai adalah amanah di tangan penerima gadai dan tidak boleh dimanfaatkan tanpa izin pemiliknya.",["Fathul Qarib · Kitab Rahn","Minhaj ath-Thalibin · Kitab Rahn"]],["dhaman","Fiqih",["daman","jaminan utang dhaman","penanggungan utang"],"Menanggung utang atau kewajiban orang lain sehingga penanggung ikut wajib membayarnya kepada pihak yang berhak. Dhaman berbeda dari kafalah dalam mazhab Syafi'i, karena kafalah khusus menanggung kehadiran badan orang yang wajib hadir.",["Fathul Qarib · Kitab Dhaman","Kifayatul Akhyar · Kitab Dhaman"]],["'ariyah","Fiqih",["ariyah","pinjam pakai","pinjaman barang"],"Meminjamkan manfaat barang kepada orang lain tanpa imbalan, dengan kewajiban mengembalikan barangnya. Dalam mazhab Syafi'i peminjam menanggung kerusakan barang pinjaman meskipun tanpa kelalaian, sedangkan mazhab Hanafi memandangnya amanah yang hanya ditanggung bila ada kelalaian.",["Fathul Qarib · Kitab 'Ariyah","Minhaj ath-Thalibin · Kitab 'Ariyah"]],["wadi'ah","Fiqih",["wadiah","titipan","wadi ah"],"Titipan harta kepada orang lain untuk dijaga dan dikembalikan ketika diminta pemiliknya. Penerima titipan adalah pemegang amanah sehingga tidak menanggung kerusakan kecuali karena kelalaian atau melampaui batas dalam menjaganya.",["Fathul Qarib · Kitab Wadi'ah","Kifayatul Akhyar · Kitab Wadi'ah"]],["ju'alah","Fiqih",["jualah","ju alah","sayembara berhadiah"],"Janji memberikan imbalan tertentu kepada siapa saja yang berhasil melakukan pekerjaan tertentu, seperti menemukan barang yang hilang. Pekerjaan dalam ju'alah boleh tidak tertentu secara rinci, berbeda dengan ijarah yang manfaat dan pekerjaannya harus diketahui.",["Fathul Qarib · Kitab Ju'alah","Minhaj ath-Thalibin · Kitab Ju'alah"]],["hiwalah","Fiqih",["hiwala","alih utang","pemindahan utang"],"Memindahkan utang dari tanggungan orang yang berutang kepada orang lain yang juga berutang kepadanya, sehingga penagihan beralih kepada orang tersebut. Dalam mazhab Syafi'i hiwalah mensyaratkan pihak yang menerima pengalihan utang memang berutang kepada pihak yang mengalihkannya.",["Fathul Qarib · Kitab Hiwalah","Kifayatul Akhyar · Kitab Hiwalah"]],["shulh","Fiqih",["shuluh","sulh","perdamaian sengketa"],"Perdamaian untuk menyelesaikan sengketa antara dua pihak, misalnya dalam harta dengan melepaskan sebagian hak agar perselisihan berakhir. Shulh tidak boleh menghalalkan yang haram atau mengharamkan yang halal.",["Fathul Qarib · Kitab Shulh","Minhaj ath-Thalibin · Kitab Shulh"]],["qishash","Fiqih",["qisas","qishas","hukuman setimpal"],"Hukuman yang setimpal atas pembunuhan atau penganiayaan yang disengaja, seperti nyawa dibalas nyawa dan luka dibalas luka yang setara bila memungkinkan. Bila wali korban memaafkan, qishash gugur dan beralih kepada diyat.",["Fathul Qarib · Kitab Jinayat","Kifayatul Akhyar · Kitab Jinayat"]],["diyat","Fiqih",["diah","diyat pembunuhan","tebusan darah"],"Harta yang wajib dibayarkan kepada korban atau walinya karena pembunuhan atau penganiayaan yang tidak dikenai qishash, baik karena tidak disengaja maupun karena qishash dimaafkan. Diyat sempurna untuk nyawa adalah seratus ekor unta, dan diyat perempuan separuh diyat laki-laki.",["Fathul Qarib · Kitab Jinayat","Minhaj ath-Thalibin · Kitab Diyat"]],["hudud","Fiqih",["had","hukuman had","hudud zina"],"Hukuman yang kadarnya telah ditentukan syariat atas pelanggaran tertentu, seperti zina, menuduh zina (qadzaf), minum khamr, mencuri, dan perampokan (hirabah). Hukuman had tidak boleh ditambah atau dikurangi dan gugur bila terdapat syubhat.",["Fathul Qarib · Kitab Hudud","Kifayatul Akhyar · Kitab Hudud"]],["ta'zir","Fiqih",["tazir","takzir","hukuman tazir"],"Hukuman yang bersifat mendidik dan kadarnya diserahkan kepada hakim atau penguasa atas maksiat yang tidak mempunyai hukuman had dan kafarat. Bentuk dan kadar ta'zir disesuaikan dengan jenis pelanggaran dan keadaan pelakunya demi kemaslahatan.",["Fathul Qarib · Kitab Hudud","Minhaj ath-Thalibin · Kitab Hudud"]],["mahr/mahar","Fiqih",["mahr","mahar","maskawin","shadaq"],"Harta yang wajib diberikan suami kepada istri karena akad nikah dan merupakan hak penuh istri. Dalam mazhab Syafi'i mahar tidak mempunyai batas minimal, sedangkan mazhab Hanafi menetapkan minimal sepuluh dirham dan mazhab Maliki seperempat dinar.",["Fathul Qarib · Kitab Nikah","Kifayatul Akhyar · Kitab Shadaq"]],["nafkah","Fiqih",["nafkah istri","nafkah keluarga","biaya hidup"],"Biaya hidup yang wajib diberikan kepada pihak yang berhak, seperti suami kepada istri dan orang tua kepada anak yang belum mampu. Dalam mazhab Syafi'i kadar nafkah istri diukur menurut kemampuan suami, sedangkan mazhab Hanafi mengukurnya menurut kebutuhan istri dan kemampuan suami.",["Fathul Qarib · Kitab Nafkah","Minhaj ath-Thalibin · Kitab Nafkah"]],["hadhanah","Fiqih",["hadanah","hak asuh anak","pengasuhan anak"],"Pengasuhan dan pemeliharaan anak yang belum mumayyiz oleh pihak yang paling berhak dan mampu. Ibu lebih berhak mengasuh anak selama belum menikah lagi dengan laki-laki ajnabi dan memenuhi syarat, sedangkan anak yang telah mumayyiz diberi pilihan antara ayah dan ibunya.",["Fathul Qarib · Kitab Nafkah","Kifayatul Akhyar · Kitab Hadhanah"]],["ruju'","Fiqih",["ruju","rujuk","kembali kepada istri"],"Kembalinya suami kepada istri yang ditalak raj'i dalam masa iddah tanpa akad nikah baru. Dalam mazhab Syafi'i ruju' wajib dilakukan dengan lafaz dan tidak sah hanya dengan perbuatan, sedangkan mazhab Hanafi membolehkan ruju' dengan perbuatan.",["Fathul Qarib · Kitab Talak","Minhaj ath-Thalibin · Kitab Ruju'"]],["li'an","Fiqih",["lian","sumpah lian","tuduhan zina istri"],"Sumpah suami yang menuduh istri berzina atau menafikan anak, dengan empat kali persaksian dan laknat Allah pada kali kelima bila ia berdusta, yang dibalas istri dengan sumpah dan kemurkaan Allah. Akibat li'an adalah perpisahan suami istri untuk selamanya dan terputusnya nasab anak dari suami bila anak dinafikan.",["Fathul Qarib · Kitab Talak","Kifayatul Akhyar · Kitab Li'an"]],["zhihar","Fiqih",["zihar","dhihar","zhihar istri"],"Ucapan suami yang menyamakan istrinya dengan perempuan yang haram dinikahinya, seperti mengatakan punggung istrinya seperti punggung ibunya. Suami haram menggauli istrinya sebelum membayar kafarat zhihar.",["Fathul Qarib · Kitab Talak","Minhaj ath-Thalibin · Kitab Zhihar"]],["ila'","Fiqih",["ila","sumpah ila","tidak menggauli istri"],"Sumpah suami untuk tidak menggauli istrinya lebih dari empat bulan. Setelah empat bulan, istri berhak menuntut suami kembali menggaulinya dengan membayar kafarat sumpah atau menceraikannya.",["Fathul Qarib · Kitab Talak","Kifayatul Akhyar · Kitab Ila'"]],["jinayat","Fiqih",["jinayah","pidana jinayat","kejahatan terhadap nyawa"],"Tindak pidana terhadap nyawa atau anggota badan, baik disengaja, semi sengaja, maupun tidak disengaja. Akibat hukumnya adalah qishash untuk yang disengaja bila syaratnya terpenuhi, atau diyat bila qishash tidak dilaksanakan.",["Fathul Qarib · Kitab Jinayat","Minhaj ath-Thalibin · Kitab Jinayat"]],["bughah","Fiqih",["bughat","pemberontak","bughot"],"Kelompok muslim yang memberontak kepada penguasa yang sah dengan kekuatan dan takwil yang mereka yakini. Mereka diperangi untuk mengembalikan ketaatan, tetapi keluarga mereka tidak ditawan dan harta mereka tidak dirampas.",["Fathul Qarib · Kitab Jinayat","Kifayatul Akhyar · Kitab Bughah"]],["riddah","Fiqih",["murtad","ridah","keluar dari islam"],"Keluar dari agama Islam dengan perkataan, perbuatan, atau keyakinan yang membatalkan keislaman. Orang murtad diminta bertobat dan kembali kepada Islam; bila menolak, ia dihukum mati oleh penguasa.",["Fathul Qarib · Kitab Jinayat","Minhaj ath-Thalibin · Kitab Riddah"]],["jizyah","Fiqih",["jizya","pajak jizyah","jizyah ahli kitab"],"Pungutan tahunan dari ahli kitab dan majusi yang tinggal di negeri Islam sebagai imbalan perlindungan jiwa dan harta serta dibebaskannya mereka dari kewajiban militer. Dalam mazhab Syafi'i kadar minimal jizyah adalah satu dinar per tahun bagi laki-laki dewasa yang mampu.",["Fathul Qarib · Kitab Jizyah","Kifayatul Akhyar · Kitab Jizyah"]],["ghanimah","Fiqih",["gonimah","harta rampasan perang","ganimah"],"Harta yang diperoleh dari musuh melalui peperangan. Seperlima ghanimah (khumus) dibagi kepada lima golongan yang ditentukan syariat, sedangkan empat perlimanya untuk pasukan yang hadir dalam peperangan.",["Fathul Qarib · Kitab Siyar","Minhaj ath-Thalibin · Kitab Siyar"]],["fai'","Fiqih",["fai","harta fai","fai ghanimah"],"Harta yang diperoleh dari musuh tanpa peperangan, seperti jizyah, kharaj, dan harta yang ditinggalkan musuh karena takut. Dalam mazhab Syafi'i fai' dikenai khumus seperti ghanimah dan sisanya digunakan untuk kemaslahatan kaum muslimin.",["Fathul Qarib · Kitab Siyar","Kifayatul Akhyar · Kitab Siyar"]],["fardhu wudhu","Fiqih",["rukun wudhu","fardhu-fardhu wudhu"],"Menurut mazhab Syafi'i fardhu wudhu ada enam: niat, membasuh wajah, membasuh kedua tangan sampai siku, mengusap sebagian kepala, membasuh kedua kaki sampai mata kaki, dan tertib. Bila satu fardhu tertinggal, wudhu tidak sah.",["Safinatun Najah · Bab Wudhu","Fathul Qarib · Kitab Thaharah"]],["pembatal wudhu","Fiqih",["yang membatalkan wudhu","hal yang membatalkan wudhu"],"Menurut mazhab Syafi'i wudhu batal karena keluar sesuatu dari qubul atau dubur, hilang akal karena tidur nyenyak atau pingsan, bersentuhan kulit laki-laki dan perempuan bukan mahram yang sudah balig tanpa penghalang, dan menyentuh kemaluan dengan telapak tangan tanpa penghalang.",["Safinatun Najah · Bab Pembatal Wudhu","Fathul Qarib · Kitab Thaharah"]],["rukun shalat","Fiqih",["arkan shalat","rukun-rukun shalat"],"Menurut Safinatun Najah rukun shalat ada tujuh belas, pokoknya niat, takbiratul ihram, berdiri bagi yang mampu, membaca Al-Fatihah, ruku', i'tidal, sujud dua kali, duduk di antara dua sujud, thuma'ninah pada tempatnya, tasyahud akhir, duduk tasyahud akhir, shalawat kepada Nabi, salam pertama, dan tertib.",["Safinatun Najah · Bab Rukun Shalat","Fathul Qarib · Kitab Shalat"]],["syarat sah shalat","Fiqih",["syarat-syarat sah shalat"],"Syarat sah shalat antara lain suci dari hadats dan najis pada badan, pakaian, dan tempat, menutup aurat, masuk waktu shalat, menghadap kiblat, dan mengetahui kefardhuan shalat. Bila syaratnya tidak terpenuhi, shalat tidak sah.",["Safinatun Najah · Bab Syarat Shalat","Fathul Qarib · Kitab Shalat"]],["hadits","Hadits",["hadis","al-hadits","hadith"],"Segala yang disandarkan kepada Nabi Muhammad shallallahu alaihi wasallam berupa perkataan, perbuatan, persetujuan (taqrir), atau sifat beliau. Hadits menjadi sumber hukum kedua setelah Al-Qur'an.",["Muqaddimah Ibnu Shalah · Pembahasan pengertian hadits","Nukhbatul Fikar · Pembahasan khabar dan hadits"]],["sunnah","Hadits",["sunnah nabawiyah","as-sunnah"],"Dalam ilmu hadits, sunnah semakna dengan hadits, yaitu perkataan, perbuatan, dan taqrir Nabi shallallahu alaihi wasallam. Dalam fiqih, sunnah juga berarti hukum anjuran yang berpahala bila dikerjakan.",["Muqaddimah Ibnu Shalah · Pembahasan pengertian hadits","Tadribur Rawi · Pembahasan pengertian hadits dan sunnah"]],["sanad","Hadits",["isnad","silsilah rawi"],"Rangkaian para perawi yang menyampaikan matan hadits dari satu perawi ke perawi berikutnya hingga sampai kepada sumbernya. Kekuatan hadits banyak dinilai dari keadaan sanadnya.",["Muqaddimah Ibnu Shalah · Pembahasan isnad","Nukhbatul Fikar · Pembahasan sanad"]],["matan","Hadits",["matn","teks hadits"],"Isi atau teks hadits yang diriwayatkan, yaitu perkataan atau perbuatan yang menjadi kandungan riwayat setelah sanad. Matan dinilai dari kesesuaiannya dengan Al-Qur'an, hadits yang lebih kuat, dan kaidah bahasa.",["Muqaddimah Ibnu Shalah · Pembahasan matan","Tadribur Rawi · Pembahasan matan"]],["rawi","Hadits",["perawi","rowi"],"Orang yang meriwayatkan hadits dan menyampaikan sanad beserta matannya kepada orang lain. Keadaan rawi dari sisi keadilan dan ketelitiannya menentukan diterima atau ditolaknya riwayat.",["Muqaddimah Ibnu Shalah · Pembahasan sifat perawi","Nukhbatul Fikar · Pembahasan perawi"]],["shahih","Hadits",["sahih","hadits shahih"],"Hadits yang sanadnya bersambung, diriwayatkan perawi yang adil dan dhabith (teliti hafalannya), serta bebas dari syadz dan 'illat yang merusak. Hadits shahih wajib diamalkan sebagai hujjah.",["Muqaddimah Ibnu Shalah · Bab hadits shahih","Al-Baiquniyyah · Pembahasan hadits shahih"]],["hasan","Hadits",["hadits hasan"],"Hadits yang sanadnya bersambung dan diriwayatkan perawi adil, tetapi ketelitian hafalannya di bawah perawi shahih, serta bebas dari syadz dan 'illat. Hadits hasan juga menjadi hujjah dan diamalkan.",["Muqaddimah Ibnu Shalah · Bab hadits hasan","Al-Baiquniyyah · Pembahasan hadits hasan"]],["dhaif","Hadits",["daif","lemah","hadits dhaif"],"Hadits yang tidak memenuhi syarat hadits shahih dan hasan, misalnya karena sanad terputus atau perawinya lemah. Hadits dhaif tidak dapat dijadikan hujjah dalam hukum menurut jumhur, dan kebolehannya dalam fadhailul a'mal diperselisihkan dengan syarat tertentu.",["Muqaddimah Ibnu Shalah · Bab hadits dhaif","Al-Baiquniyyah · Pembahasan hadits dhaif"]],["maudhu'","Hadits",["maudhu","palsu","hadits palsu"],"Hadits palsu yang dibuat-buat dan didustakan atas nama Nabi shallallahu alaihi wasallam. Meriwayatkannya haram kecuali untuk menjelaskan kepalsuannya.",["Muqaddimah Ibnu Shalah · Bab hadits maudhu'","Nukhbatul Fikar · Pembahasan hadits maudhu'"]],["mutawatir","Hadits",["hadits mutawatir"],"Hadits yang diriwayatkan oleh orang yang sangat banyak pada setiap tingkatan sanad sehingga mustahil mereka bersepakat berdusta, dan berdasarkan penglihatan atau pendengaran. Hadits mutawatir memberi faedah ilmu yang yakin.",["Nukhbatul Fikar · Pembahasan mutawatir","Tadribur Rawi · Pembahasan mutawatir"]],["ahad","Hadits",["hadits ahad","khabar ahad"],"Hadits yang jumlah perawinya tidak mencapai derajat mutawatir. Hadits ahad yang shahih wajib diamalkan menurut jumhur ulama meskipun faedahnya zhann.",["Nukhbatul Fikar · Pembahasan khabar ahad","Muqaddimah Ibnu Shalah · Pembahasan khabar ahad"]],["masyhur","Hadits",["hadits masyhur","mustafidh"],"Hadits ahad yang diriwayatkan tiga orang atau lebih pada setiap tingkatan sanad, tetapi belum mencapai mutawatir. Sebagian ulama menyebutnya juga mustafidh.",["Nukhbatul Fikar · Pembahasan masyhur","Al-Baiquniyyah · Pembahasan masyhur"]],["aziz","Hadits",["hadits aziz"],"Hadits ahad yang diriwayatkan oleh dua orang perawi pada setiap tingkatan sanad, atau minimal pada satu tingkatan tidak kurang dari dua. Namanya karena sedikitnya jalur riwayatnya atau kuatnya ia dengan jalur lain.",["Nukhbatul Fikar · Pembahasan aziz","Al-Baiquniyyah · Pembahasan aziz"]],["gharib","Hadits",["hadits gharib"],"Hadits yang diriwayatkan hanya oleh satu perawi pada suatu tingkatan sanad, baik di awal, tengah, maupun akhir sanad. Gharib tidak selalu dhaif; ia bisa shahih, hasan, atau dhaif tergantung perawinya.",["Muqaddimah Ibnu Shalah · Bab gharib","Nukhbatul Fikar · Pembahasan gharib"]],["mursal","Hadits",["hadits mursal"],"Hadits yang sanadnya gugur perawi sahabatnya, yaitu tabi'in langsung menyandarkan riwayat kepada Nabi shallallahu alaihi wasallam. Jumhur muhadditsin menganggapnya dhaif karena tidak diketahui perawi yang gugur.",["Muqaddimah Ibnu Shalah · Bab mursal","Al-Baiquniyyah · Pembahasan mursal"]],["munqathi'","Hadits",["munqathi","terputus"],"Hadits yang sanadnya terputus dengan gugurnya satu perawi atau lebih, tetapi tidak berturut-turut, dan bukan di awal sanad. Ia termasuk hadits dhaif karena terputusnya sanad.",["Muqaddimah Ibnu Shalah · Bab munqathi'","Al-Baiquniyyah · Pembahasan munqathi'"]],["mu'dhal","Hadits",["mudhal","mu'dhol"],"Hadits yang gugur dua perawi atau lebih secara berturut-turut dari sanadnya. Ia lebih lemah daripada munqathi' karena banyaknya perawi yang tidak diketahui.",["Muqaddimah Ibnu Shalah · Bab mu'dhal","Al-Baiquniyyah · Pembahasan mu'dhal"]],["mudallas","Hadits",["tadlis","hadits mudallas"],"Hadits yang perawinya menyembunyikan cacat sanad, misalnya meriwayatkan dari guru yang sezaman tetapi tidak didengarnya dengan lafaz yang menimbulkan kesan mendengar. Riwayat mudallis yang tidak menjelaskan pendengaran tidak diterima menurut jumhur.",["Muqaddimah Ibnu Shalah · Bab mudallas","Nukhbatul Fikar · Pembahasan tadlis"]],["syadz","Hadits",["syaz","hadits syadz"],"Hadits yang diriwayatkan perawi tsiqah tetapi menyelisihi riwayat perawi yang lebih tsiqah atau lebih banyak. Lawannya disebut mahfuzh, dan syadz termasuk sebab kelemahan hadits.",["Muqaddimah Ibnu Shalah · Bab syadz","Nukhbatul Fikar · Pembahasan syadz"]],["munkar","Hadits",["hadits munkar"],"Hadits yang diriwayatkan perawi dhaif dan menyelisihi riwayat perawi tsiqah. Lawannya disebut ma'ruf, dan munkar termasuk hadits dhaif yang berat kelemahannya.",["Muqaddimah Ibnu Shalah · Bab munkar","Nukhbatul Fikar · Pembahasan munkar"]],["maqlub","Hadits",["hadits maqlub","terbalik"],"Hadits yang terjadi pembalikan pada sanad atau matannya, misalnya tertukarnya nama perawi atau urutan lafaz. Bila pembalikan itu disengaja untuk menipu, pelakunya tercela; bila karena kekeliruan, ia menunjukkan lemahnya hafalan.",["Muqaddimah Ibnu Shalah · Bab maqlub","Nukhbatul Fikar · Pembahasan maqlub"]],["mudhtharib","Hadits",["mudhtarib","hadits mudhtharib"],"Hadits yang diriwayatkan dengan berbagai wajah yang saling bertentangan dan sama kuat sehingga tidak dapat ditarjih atau dikompromikan. Idhthirab menunjukkan tidak terjaganya hafalan perawi sehingga haditsnya dhaif.",["Muqaddimah Ibnu Shalah · Bab mudhtharib","Nukhbatul Fikar · Pembahasan mudhtharib"]],["marfu'","Hadits",["marfu","hadits marfu'"],"Hadits yang disandarkan kepada Nabi shallallahu alaihi wasallam, baik berupa perkataan, perbuatan, taqrir, maupun sifat. Marfu' bisa shahih, hasan, atau dhaif tergantung sanadnya.",["Muqaddimah Ibnu Shalah · Bab marfu'","Al-Baiquniyyah · Pembahasan marfu'"]],["mauquf","Hadits",["hadits mauquf"],"Riwayat yang disandarkan kepada sahabat, berupa perkataan atau perbuatannya, dan tidak sampai kepada Nabi shallallahu alaihi wasallam. Mauquf yang tidak dapat dikatakan berdasarkan ijtihad kadang dihukumi marfu' secara makna.",["Muqaddimah Ibnu Shalah · Bab mauquf","Al-Baiquniyyah · Pembahasan mauquf"]],["maqthu'","Hadits",["maqthu","hadits maqthu'"],"Riwayat yang disandarkan kepada tabi'in atau generasi sesudahnya, berupa perkataan atau perbuatan mereka. Ia berbeda dengan munqathi' yang berarti sanad terputus.",["Muqaddimah Ibnu Shalah · Bab maqthu'","Al-Baiquniyyah · Pembahasan maqthu'"]],["jarh wa ta'dil","Hadits",["jarh dan ta'dil","al-jarh wa at-ta'dil"],"Ilmu yang membahas penilaian terhadap perawi, yaitu jarh yang menunjukkan cacat perawi dan ta'dil yang menunjukkan keadilan serta diterimanya perawi. Ilmu ini menjadi dasar menentukan shahih atau dhaifnya hadits.",["Muqaddimah Ibnu Shalah · Bab jarh wa ta'dil","Tadribur Rawi · Pembahasan jarh wa ta'dil"]],["tsiqah","Hadits",["siqah","perawi tsiqah"],"Perawi yang adil dan dhabith, yaitu terpercaya agamanya dan teliti hafalan atau catatannya. Riwayat perawi tsiqah diterima dan menjadi syarat hadits shahih.",["Muqaddimah Ibnu Shalah · Bab sifat perawi tsiqah","Nukhbatul Fikar · Pembahasan tsiqah"]],["shaduq","Hadits",["saduq","perawi shaduq"],"Perawi yang jujur dan adil, tetapi ketelitian hafalannya di bawah tsiqah sehingga riwayatnya pada umumnya berderajat hasan. Istilah ini termasuk tingkatan ta'dil pertengahan.",["Tadribur Rawi · Pembahasan tingkatan jarh wa ta'dil","Muqaddimah Ibnu Shalah · Bab jarh wa ta'dil"]],["majhul","Hadits",["perawi majhul","tidak dikenal"],"Perawi yang tidak dikenal identitas atau keadaannya sehingga tidak diketahui keadilan dan ketelitiannya. Riwayat majhul tidak diterima sampai keadaannya jelas.",["Muqaddimah Ibnu Shalah · Bab perawi majhul","Nukhbatul Fikar · Pembahasan majhul"]],["sahabat","Hadits",["shahabat","shahabi"],"Orang yang bertemu Nabi Muhammad shallallahu alaihi wasallam dalam keadaan beriman kepadanya dan wafat dalam keadaan Islam. Seluruh sahabat adil menurut Ahlussunnah, sehingga riwayat mereka diterima.",["Muqaddimah Ibnu Shalah · Bab sahabat","Tadribur Rawi · Pembahasan sahabat"]],["tabi'in","Hadits",["tabiin","tabi'i"],"Orang yang bertemu sahabat Nabi shallallahu alaihi wasallam dalam keadaan beriman dan wafat dalam keadaan Islam. Generasi tabi'in adalah penerima hadits dari para sahabat.",["Muqaddimah Ibnu Shalah · Bab tabi'in","Tadribur Rawi · Pembahasan tabi'in"]],["mukharrij","Hadits",["mukhorrij","perawi mukharrij"],"Imam atau penyusun kitab hadits yang meriwayatkan hadits dengan sanadnya sendiri dalam kitabnya, misalnya al-Bukhari dan Muslim. Hadits dikatakan dikeluarkan oleh mukharrijnya bila ia menyebutkannya dengan sanad.",["Muqaddimah Ibnu Shalah · Pembahasan takhrij hadits","Tadribur Rawi · Pembahasan takhrij"]],["musthalah hadits","Hadits",["mustholah hadits","ilmu musthalah","ushul hadits"],"Ilmu yang membahas kaidah-kaidah untuk mengetahui keadaan sanad dan matan dari sisi diterima atau ditolaknya hadits. Ilmu ini juga disebut ilmu ushul hadits atau ulumul hadits.",["Muqaddimah Ibnu Shalah · Muqaddimah ilmu hadits","Nukhbatul Fikar · Muqaddimah musthalah hadits"]],["tasawuf","Tasawuf",["sufi","tazkiyatun nafs"],"Ilmu dan jalan penyucian jiwa, pembersihan hati dari penyakit batin, dan penghiasan diri dengan akhlak mulia untuk mendekatkan diri kepada Allah. Tasawuf yang benar terikat dengan Al-Qur'an dan sunnah serta syariat.",["Risalah Qusyairiyyah · Bab pengertian tasawuf","Ihya Ulumuddin · Kitab riyadhah an-nafs"]],["zuhud","Tasawuf",["zahid","tidak cinta dunia"],"Tidak menjadikan dunia sebagai tujuan hati dan tidak bergembira berlebihan atas yang ada serta tidak bersedih berlebihan atas yang hilang dari dunia. Zuhud bukan berarti meninggalkan pekerjaan halal atau kebutuhan yang dibenarkan syariat.",["Ihya Ulumuddin · Kitab az-zuhd","Riyadhus Shalihin · Bab zuhud"]],["wara'","Tasawuf",["wara","wara'i"],"Menjauhi perkara syubhat dan yang dikhawatirkan haram demi menjaga agama, di samping meninggalkan yang jelas haram. Wara' adalah tingkatan kehati-hatian orang bertakwa.",["Ihya Ulumuddin · Kitab al-halal wal haram","Riyadhus Shalihin · Bab wara'"]],["ikhlas","Tasawuf",["mukhlis","ikhlash"],"Memurnikan niat dan amal hanya karena Allah, tanpa mengharap pujian atau balasan makhluk. Ikhlas adalah syarat diterimanya amal di samping kesesuaiannya dengan sunnah.",["Ihya Ulumuddin · Kitab an-niyyah wal ikhlas","Riyadhus Shalihin · Bab ikhlas"]],["riya","Tasawuf",["riya'","pamer amal"],"Melakukan atau menampakkan amal ibadah dengan maksud dilihat dan dipuji manusia. Riya termasuk syirik kecil dan merusak pahala amal.",["Ihya Ulumuddin · Kitab dzammil jah war riya","Riyadhus Shalihin · Bab haramnya riya"]],["ujub","Tasawuf",["bangga diri","kagum pada amal"],"Merasa kagum dan bangga terhadap amal atau kelebihan diri serta melupakan bahwa semuanya adalah karunia Allah. Ujub dapat merusak amal dan menumbuhkan kesombongan.",["Ihya Ulumuddin · Kitab dzammil kibr wal ujub","Bidayatul Hidayah · Bab penyakit hati"]],["takabur","Tasawuf",["kibr","sombong"],"Menolak kebenaran dan meremehkan manusia karena merasa diri lebih tinggi. Takabur adalah penyakit hati yang tercela dan menghalangi masuk surga bagi yang masih ada seberat biji sawi darinya menurut hadits.",["Ihya Ulumuddin · Kitab dzammil kibr wal ujub","Riyadhus Shalihin · Bab haramnya takabur"]],["hasad","Tasawuf",["iri dengki","dengki"],"Mengharap hilangnya nikmat dari orang lain, baik disertai keinginan nikmat itu berpindah kepadanya atau tidak. Hasad tercela dan memakan kebaikan sebagaimana api memakan kayu bakar.",["Ihya Ulumuddin · Kitab dzammil hasad","Riyadhus Shalihin · Bab haramnya hasad"]],["tawadhu","Tasawuf",["tawadlu","rendah hati"],"Rendah hati di hadapan Allah dan tidak merasa lebih tinggi dari sesama manusia, serta menerima kebenaran dari siapa pun. Tawadhu adalah lawan takabur dan akhlak para nabi serta orang shalih.",["Ihya Ulumuddin · Kitab dzammil kibr wal ujub","Riyadhus Shalihin · Bab tawadhu"]],["sabar","Tasawuf",["shabar","sabar dalam taat"],"Menahan diri dalam ketaatan kepada Allah, menahan diri dari maksiat, dan menahan diri menghadapi musibah tanpa berkeluh kesah yang tercela. Sabar adalah separuh iman dan sebab pertolongan Allah.",["Ihya Ulumuddin · Kitab ash-shabr wasy syukr","Riyadhus Shalihin · Bab sabar"]],["syukur","Tasawuf",["bersyukur","syukr"],"Mengakui nikmat berasal dari Allah, memuji-Nya, dan menggunakan nikmat itu dalam ketaatan kepada-Nya. Syukur dengan hati, lisan, dan anggota badan mendatangkan tambahan nikmat.",["Ihya Ulumuddin · Kitab ash-shabr wasy syukr","Riyadhus Shalihin · Bab syukur"]],["ridha","Tasawuf",["rida","ridho"],"Kerelaan hati menerima ketentuan Allah setelah berusaha dan berdoa, tanpa keberatan terhadap takdir-Nya. Ridha adalah buah ma'rifat dan cinta kepada Allah.",["Risalah Qusyairiyyah · Bab ridha","Ihya Ulumuddin · Kitab at-tawhid wat tawakkul"]],["tawakal","Tasawuf",["tawakkul","berserah diri"],"Menyandarkan hati sepenuhnya kepada Allah setelah melakukan sebab yang dibenarkan syariat. Tawakal tidak berarti meninggalkan usaha, tetapi tidak bergantung hati kepada sebab.",["Ihya Ulumuddin · Kitab at-tawhid wat tawakkul","Riyadhus Shalihin · Bab tawakal"]],["khauf","Tasawuf",["takut kepada Allah","khawf"],"Rasa takut kepada Allah yang mendorong meninggalkan maksiat dan bersungguh-sungguh dalam taat. Khauf yang benar diimbangi raja' agar tidak berputus asa dari rahmat Allah.",["Risalah Qusyairiyyah · Bab khauf","Ihya Ulumuddin · Kitab al-khauf war raja"]],["raja'","Tasawuf",["raja","harap kepada Allah"],"Pengharapan yang kuat kepada rahmat dan ampunan Allah yang mendorong amal shalih dan taubat. Raja' tanpa amal adalah angan-angan kosong yang tercela.",["Risalah Qusyairiyyah · Bab raja'","Ihya Ulumuddin · Kitab al-khauf war raja"]],["mahabbah","Tasawuf",["cinta kepada Allah","hubb"],"Cinta kepada Allah yang mendahulukan keridhaan-Nya di atas hawa nafsu dan menumbuhkan ketaatan serta kerinduan berjumpa dengan-Nya. Mahabbah adalah ruh amal dan tujuan perjalanan para salik.",["Ihya Ulumuddin · Kitab al-mahabbah wasy syauq","Risalah Qusyairiyyah · Bab mahabbah"]],["ma'rifat","Tasawuf",["makrifat","ma'rifah"],"Pengenalan hati kepada Allah melalui nama, sifat, dan tanda-tanda kebesaran-Nya sehingga menumbuhkan takut, cinta, dan tawakal. Ma'rifat yang benar tidak keluar dari batas Al-Qur'an dan sunnah.",["Risalah Qusyairiyyah · Bab ma'rifat","Hikam Ibnu Atha'illah · Pembahasan ma'rifat"]],["fana","Tasawuf",["fana'","lenyapnya ego"],"Lenyapnya kesadaran terhadap selain Allah dan terhadap ego diri karena tenggelam dalam menyaksikan kebesaran Allah, dalam pengertian yang dibenarkan syariat. Istilah ini harus dipahami sesuai penjelasan ulama tasawuf yang mu'tabar, bukan menyatunya hamba dengan Allah.",["Risalah Qusyairiyyah · Bab fana dan baqa","Hikam Ibnu Atha'illah · Pembahasan fana"]],["baqa","Tasawuf",["baqo","baqa'"],"Tetapnya hamba dalam ketaatan dan kesadaran sebagai hamba Allah setelah fana, dengan sifat-sifat terpuji yang diridhai Allah. Baqa adalah kembali kepada syariat dan akhlak mulia dalam kehidupan.",["Risalah Qusyairiyyah · Bab fana dan baqa","Hikam Ibnu Atha'illah · Pembahasan baqa"]],["mujahadah","Tasawuf",["jihadun nafs","bersungguh-sungguh"],"Bersungguh-sungguh melawan hawa nafsu dan godaan setan untuk tetap taat kepada Allah. Mujahadah adalah jalan terbukanya hidayah dan kedekatan kepada Allah.",["Ihya Ulumuddin · Kitab riyadhah an-nafs","Risalah Qusyairiyyah · Bab mujahadah"]],["riyadhah","Tasawuf",["riyadhoh","latihan jiwa"],"Latihan jiwa secara bertahap untuk membiasakan ketaatan dan meninggalkan kebiasaan buruk, misalnya dengan mengurangi makan, tidur, dan bicara yang tidak perlu. Riyadhah dilakukan sesuai syariat dan bimbingan yang benar.",["Ihya Ulumuddin · Kitab riyadhah an-nafs","Bidayatul Hidayah · Bab adab dan latihan jiwa"]],["dzikir","Tasawuf",["zikir","dzikrullah"],"Mengingat Allah dengan hati dan lisan, misalnya dengan tasbih, tahmid, tahlil, takbir, istighfar, dan membaca Al-Qur'an. Dzikir menenangkan hati dan menghidupkan kesadaran kepada Allah.",["Al-Adzkar · Bab keutamaan dzikir","Riyadhus Shalihin · Bab dzikir"]],["wirid","Tasawuf",["wiridan","aurad"],"Bacaan dzikir, doa, atau ayat Al-Qur'an yang dibaca secara rutin pada waktu tertentu, misalnya pagi dan petang. Wirid yang bersumber dari sunnah lebih utama untuk diamalkan.",["Al-Adzkar · Bab dzikir pagi dan petang","Bidayatul Hidayah · Bab wirid dan dzikir harian"]],["thariqah","Tasawuf",["tarekat","thariqoh"],"Jalan atau metode pendidikan ruhani untuk menyucikan jiwa melalui dzikir, adab, dan bimbingan guru yang bersanad. Thariqah yang benar tidak menyelisihi syariat Al-Qur'an dan sunnah.",["Risalah Qusyairiyyah · Bab adab perjalanan salik","Ihya Ulumuddin · Kitab riyadhah an-nafs"]],["mursyid","Tasawuf",["guru thariqah","pembimbing ruhani"],"Guru pembimbing ruhani yang membimbing murid dalam perjalanan menyucikan jiwa dengan ilmu, amal, dan adab. Mursyid yang benar berpegang pada syariat dan tidak memerintahkan maksiat.",["Risalah Qusyairiyyah · Bab adab murid dan guru","Ihya Ulumuddin · Kitab adab guru dan murid"]],["murid","Tasawuf",["salik","murid thariqah"],"Orang yang menempuh jalan penyucian jiwa dengan kesungguhan dan bimbingan guru, serta beradab dalam menuntut ilmu dan beramal. Murid wajib tetap terikat syariat dalam setiap keadaan.",["Risalah Qusyairiyyah · Bab adab murid","Ihya Ulumuddin · Kitab adab guru dan murid"]],["suluk","Tasawuf",["perjalanan salik","menempuh jalan"],"Perjalanan ruhani seorang salik menuju Allah melalui tahapan penyucian jiwa, dzikir, dan ketaatan. Suluk yang benar berjalan di atas syariat dan adab.",["Risalah Qusyairiyyah · Bab suluk dan adab salik","Hikam Ibnu Atha'illah · Pembahasan perjalanan salik"]],["maqam","Tasawuf",["maqom","kedudukan ruhani"],"Kedudukan ruhani yang dicapai salik melalui usaha dan mujahadah, seperti maqam taubat, sabar, zuhud, dan tawakal. Maqam bersifat menetap relatif dan dicapai bertahap.",["Risalah Qusyairiyyah · Bab maqam dan hal","Ihya Ulumuddin · Kitab riyadhah an-nafs"]],["hal tasawuf","Tasawuf",["ahwal","keadaan ruhani"],"Keadaan ruhani yang datang kepada hati salik sebagai karunia Allah, seperti rasa takut, harap, gembira, atau lapang, yang tidak menetap dan tidak diusahakan secara langsung. Hal berbeda dengan maqam yang dicapai melalui usaha.",["Risalah Qusyairiyyah · Bab maqam dan hal","Hikam Ibnu Atha'illah · Pembahasan ahwal"]],["nafs","Tasawuf",["nafsu","jiwa"],"Jiwa manusia yang memiliki kecenderungan, termasuk kecenderungan kepada keburukan bila tidak dididik, sebagaimana nafs ammarah bis su'. Dengan mujahadah, nafs dapat menjadi lawwamah yang menyesali dosa dan muthmainnah yang tenang dalam taat.",["Ihya Ulumuddin · Kitab syarh ajaib al-qalb","Risalah Qusyairiyyah · Bab nafs"]],["qalb","Tasawuf",["qalbu","hati"],"Hati batin manusia yang menjadi tempat iman, ma'rifat, niat, dan penyakit hati seperti riya dan hasad. Bila qalb baik, baiklah seluruh jasad, dan bila rusak, rusaklah seluruh jasad.",["Ihya Ulumuddin · Kitab syarh ajaib al-qalb","Risalah Qusyairiyyah · Bab qalb"]],["ruh","Tasawuf",["roh","ar-ruh"],"Hakikat batin manusia yang ditiupkan Allah dan menjadi sebab hidupnya jasad, yang hakikatnya hanya Allah yang mengetahui sepenuhnya. Dalam tasawuf, ruh dibersihkan melalui ketaatan dan dzikir agar dekat kepada Allah.",["Ihya Ulumuddin · Kitab syarh ajaib al-qalb","Risalah Qusyairiyyah · Bab ruh"]],["sirr","Tasawuf",["rahasia hati","as-sirr"],"Lapisan batin terdalam manusia yang menjadi tempat rahasia antara hamba dan Allah, lebih halus dari qalb dan ruh menurut istilah para sufi. Sirr dijaga dengan ikhlas dan menjauhi riya.",["Risalah Qusyairiyyah · Bab sirr","Hikam Ibnu Atha'illah · Pembahasan sirr"]],["tawbat","Tasawuf",["taubat","tobat"],"Kembali kepada Allah dengan meninggalkan dosa, menyesalinya, bertekad tidak mengulanginya, dan mengembalikan hak manusia bila berkaitan. Taubat yang sungguh-sungguh disebut taubat nashuha.",["Riyadhus Shalihin · Bab taubat","Ihya Ulumuddin · Kitab at-tawbah"]],["inabah","Tasawuf",["inabah kepada Allah","kembali kepada Allah"],"Kembali dan menghadap kepada Allah dengan hati yang tunduk, taat, dan menjauhi maksiat. Inabah adalah tingkatan taubat yang disertai ketekunan dalam ketaatan.",["Risalah Qusyairiyyah · Bab taubat dan inabah","Ihya Ulumuddin · Kitab at-tawbah"]],["yaqin","Tasawuf",["yakin","keyakinan"],"Keyakinan yang kokoh kepada Allah dan janji-Nya tanpa keraguan, yang menumbuhkan tawakal, sabar, dan ridha. Yaqin bertingkat, dari ilmu yakin hingga ainul yakin dan haqqul yakin.",["Risalah Qusyairiyyah · Bab yaqin","Ihya Ulumuddin · Kitab at-tawhid wat tawakkul"]],["tafsir","Tafsir",["ilmu tafsir","tafsir Al-Qur'an"],"Ilmu yang menjelaskan makna ayat Al-Qur'an, sebab turunnya, dan hukum serta hikmah yang terkandung di dalamnya sesuai kaidah bahasa Arab dan riwayat yang sahih. Tafsir bertujuan memahami maksud Allah dari firman-Nya.",["Al-Itqan fi Ulumil Qur'an · Pembahasan tafsir dan ta'wil","Tafsir Jalalain · Muqaddimah tafsir"]],["ta'wil","Tafsir",["takwil","tawil"],"Mengalihkan lafaz dari makna zhahirnya kepada makna lain yang didukung dalil yang kuat, atau dalam penggunaan ulama salaf berarti tafsir itu sendiri. Ta'wil yang diterima harus sesuai bahasa Arab dan tidak menyelisihi dalil yang qath'i.",["Al-Itqan fi Ulumil Qur'an · Pembahasan tafsir dan ta'wil","Tafsir Jalalain · Muqaddimah tafsir"]],["asbabun nuzul","Tafsir",["asbab an-nuzul","sebab turun ayat"],"Peristiwa atau pertanyaan yang menjadi sebab turunnya suatu ayat Al-Qur'an. Mengetahui asbabun nuzul membantu memahami makna ayat dan konteks hukumnya.",["Al-Itqan fi Ulumil Qur'an · Pembahasan asbabun nuzul","Tafsir Jalalain · Pembahasan sebab turun ayat"]],["nasikh","Tafsir",["ayat nasikh","penghapus hukum"],"Dalil syar'i yang datang kemudian dan menghapus atau mengganti hukum dalil sebelumnya. Nasikh diketahui dari riwayat dan urutan waktu turunnya ayat.",["Al-Itqan fi Ulumil Qur'an · Pembahasan nasikh dan mansukh","Tafsir Jalalain · Pembahasan nasikh"]],["mansukh","Tafsir",["ayat mansukh","hukum yang dihapus"],"Hukum atau ayat yang hukumnya telah dihapus atau diganti oleh dalil yang datang kemudian. Mansukh tidak diamalkan hukumnya setelah datang nasikh.",["Al-Itqan fi Ulumil Qur'an · Pembahasan nasikh dan mansukh","Tafsir Jalalain · Pembahasan mansukh"]],["muhkam","Tafsir",["ayat muhkam","muhkamat"],"Ayat yang maknanya jelas dan tegas serta tidak mengandung kesamaran, dan menjadi pokok rujukan dalam memahami ayat mutasyabih. Muhkam adalah ummul kitab menurut Al-Qur'an.",["Al-Itqan fi Ulumil Qur'an · Pembahasan muhkam dan mutasyabih","Tafsir Jalalain · Tafsir surat Ali Imran"]],["mutasyabih","Tafsir",["ayat mutasyabih","mutasyabihat"],"Ayat yang maknanya samar atau mengandung beberapa kemungkinan sehingga pemahamannya dikembalikan kepada ayat muhkam. Orang yang mantap ilmunya beriman kepadanya dan menyerahkan hakikatnya kepada Allah.",["Al-Itqan fi Ulumil Qur'an · Pembahasan muhkam dan mutasyabih","Tafsir Jalalain · Tafsir surat Ali Imran"]],["makkiyah","Tafsir",["makki","surat makkiyah"],"Surat atau ayat yang turun sebelum hijrah Nabi shallallahu alaihi wasallam ke Madinah, menurut pendapat yang masyhur. Ciri umumnya menekankan tauhid, hari akhir, dan kisah umat terdahulu.",["Al-Itqan fi Ulumil Qur'an · Pembahasan makki dan madani","Tafsir Jalalain · Muqaddimah surat makkiyah"]],["madaniyah","Tafsir",["madani","surat madaniyah"],"Surat atau ayat yang turun setelah hijrah Nabi shallallahu alaihi wasallam ke Madinah, menurut pendapat yang masyhur. Ciri umumnya banyak memuat hukum syariat dan aturan kehidupan bermasyarakat.",["Al-Itqan fi Ulumil Qur'an · Pembahasan makki dan madani","Tafsir Jalalain · Muqaddimah surat madaniyah"]],["qiraat","Tafsir",["qira'at","bacaan Al-Qur'an"],"Cara-cara membaca lafaz Al-Qur'an yang diriwayatkan secara mutawatir atau masyhur dari para imam qiraat, seperti qiraat Ashim riwayat Hafsh. Perbedaan qiraat yang sahih tidak bertentangan dan dapat memperkaya makna.",["Al-Itqan fi Ulumil Qur'an · Pembahasan qiraat","Tafsir Jalalain · Pembahasan qiraat"]],["i'jaz","Tafsir",["ijaz","kemukjizatan Al-Qur'an"],"Kemukjizatan Al-Qur'an yang melemahkan manusia untuk membuat yang semisalnya, dari sisi bahasa, kandungan, berita gaib, dan pengaruhnya. I'jaz menjadi bukti Al-Qur'an adalah firman Allah.",["Al-Itqan fi Ulumil Qur'an · Pembahasan i'jazul Qur'an","Tafsir Jalalain · Pembahasan tantangan Al-Qur'an"]],["balaghah","Tafsir",["ilmu balaghah","balaghoh"],"Ilmu tentang keindahan dan ketepatan penyampaian makna dalam bahasa Arab, meliputi ma'ani, bayan, dan badi'. Balaghah membantu memahami keindahan susunan ayat Al-Qur'an.",["Al-Itqan fi Ulumil Qur'an · Pembahasan balaghah Al-Qur'an","Tafsir Jalalain · Pembahasan keindahan bahasa ayat"]],["surat","Tafsir",["surah","surat Al-Qur'an"],"Kumpulan ayat Al-Qur'an yang memiliki awal dan akhir yang ditentukan secara tauqifi, berjumlah 114 surat. Setiap surat memiliki nama dan tema yang khas.",["Al-Itqan fi Ulumil Qur'an · Pembahasan surat dan ayat","Tafsir Jalalain · Muqaddimah surat"]],["ayat","Tafsir",["ayah","ayat Al-Qur'an"],"Satuan firman Allah dalam Al-Qur'an yang menjadi bagian dari surat, ditandai awal dan akhirnya secara tauqifi. Kata ayat juga berarti tanda kebesaran Allah.",["Al-Itqan fi Ulumil Qur'an · Pembahasan surat dan ayat","Tafsir Jalalain · Pembahasan ayat"]],["juz","Tafsir",["juz Al-Qur'an","juzuk"],"Pembagian Al-Qur'an menjadi 30 bagian yang kira-kira sama panjang untuk memudahkan tilawah dan khataman. Pembagian juz adalah ijtihad para ulama, bukan tauqifi.",["Al-Itqan fi Ulumil Qur'an · Pembahasan pembagian Al-Qur'an","Tafsir Jalalain · Pembagian juz"]],["hizb","Tafsir",["hizib","hizb Al-Qur'an"],"Pembagian Al-Qur'an menjadi 60 bagian, yaitu setiap juz dibagi menjadi dua hizb, untuk memudahkan bacaan rutin. Pembagian ini juga hasil ijtihad untuk kemudahan tilawah.",["Al-Itqan fi Ulumil Qur'an · Pembahasan pembagian Al-Qur'an","Tafsir Jalalain · Pembagian hizb"]],["ushul fiqih","Ushul Fiqih",["usul fiqh","ushulul fiqh"],"Ilmu tentang kaidah-kaidah untuk menggali hukum syar'i dari dalil-dalilnya yang terperinci. Ushul fiqih membahas dalil, cara memahami lafaz, ijtihad, dan tarjih.",["Al-Waraqat · Muqaddimah ushul fiqih","Al-Mustashfa · Muqaddimah ushul fiqih"]],["dalil","Ushul Fiqih",["dalil syar'i","hujjah"],"Sesuatu yang dapat dijadikan petunjuk untuk menetapkan hukum syar'i, seperti Al-Qur'an, sunnah, ijma, dan qiyas. Dalil terbagi menjadi dalil naqli dan dalil aqli yang diakui syariat.",["Al-Waraqat · Pembahasan dalil","Jam'ul Jawami' · Pembahasan dalil"]],["ijma","Ushul Fiqih",["ijmak","kesepakatan ulama"],"Kesepakatan seluruh mujtahid umat Islam pada suatu masa setelah wafatnya Nabi shallallahu alaihi wasallam atas suatu hukum syar'i. Ijma yang sahih adalah hujjah yang wajib diikuti.",["Al-Waraqat · Bab ijma","Al-Mustashfa · Pembahasan ijma"]],["qiyas","Ushul Fiqih",["kiyas","analogi hukum"],"Menyamakan hukum suatu perkara baru yang tidak ada nashnya dengan perkara asal yang ada nashnya karena kesamaan 'illat hukum. Qiyas terdiri dari asal, far', hukum asal, dan 'illat.",["Al-Waraqat · Bab qiyas","Al-Mustashfa · Pembahasan qiyas"]],["istihsan","Ushul Fiqih",["istihsan fiqih"],"Berpindah dari hukum yang ditunjukkan qiyas yang jelas kepada hukum lain karena dalil yang lebih kuat, seperti nash, ijma, darurat, atau 'urf. Istihsan bukan mengikuti hawa nafsu tanpa dalil.",["Al-Mustashfa · Pembahasan istihsan","Jam'ul Jawami' · Pembahasan istihsan"]],["maslahah mursalah","Ushul Fiqih",["maslahat mursalah","al-mashalih al-mursalah"],"Kemaslahatan yang tidak ada nash khusus yang mengakui atau membatalkannya, tetapi sejalan dengan tujuan syariat menjaga agama, jiwa, akal, keturunan, dan harta. Ia dijadikan dalil oleh sebagian ulama dengan syarat yang ketat.",["Al-Mustashfa · Pembahasan maslahah","Jam'ul Jawami' · Pembahasan maslahah mursalah"]],["'urf","Ushul Fiqih",["urf","adat kebiasaan"],"Kebiasaan yang dikenal dan dilakukan masyarakat secara berulang, baik berupa perkataan maupun perbuatan. 'Urf yang tidak menyelisihi syariat dapat dijadikan pertimbangan hukum.",["Jam'ul Jawami' · Pembahasan 'urf","Al-Mustashfa · Pembahasan adat dan 'urf"]],["istishhab","Ushul Fiqih",["istishab","istishhabul hal"],"Menetapkan tetapnya hukum atau keadaan yang telah ada sebelumnya sampai ada dalil yang mengubahnya. Contohnya seseorang yang yakin berwudu lalu ragu berhadas, maka ia tetap dianggap berwudu.",["Al-Mustashfa · Pembahasan istishhab","Jam'ul Jawami' · Pembahasan istishhab"]],["saddudz dzara'i","Ushul Fiqih",["sadd adz-dzara'i","saddudz dzarai"],"Menutup jalan atau perantara yang pada dasarnya mubah tetapi kuat dugaan mengantarkan kepada yang haram. Kaidah ini bertujuan mencegah kerusakan sebelum terjadi.",["Jam'ul Jawami' · Pembahasan saddudz dzara'i","Al-Mustashfa · Pembahasan dzara'i"]],["'am","Ushul Fiqih",["amm","lafaz 'am","umum"],"Lafaz yang menunjukkan makna yang mencakup seluruh satuan yang sesuai dengannya tanpa batasan. Lafaz 'am tetap pada keumumannya sampai ada dalil yang mengkhususkannya.",["Al-Waraqat · Bab 'am dan khas","Jam'ul Jawami' · Pembahasan 'am"]],["khas","Ushul Fiqih",["khass","lafaz khas","khusus"],"Lafaz yang menunjukkan makna tertentu yang terbatas dan tidak mencakup seluruh satuan. Takhsis adalah mengeluarkan sebagian satuan lafaz 'am dari hukumnya dengan dalil.",["Al-Waraqat · Bab 'am dan khas","Jam'ul Jawami' · Pembahasan khas"]],["muthlaq","Ushul Fiqih",["mutlak","lafaz muthlaq"],"Lafaz yang menunjukkan hakikat sesuatu tanpa batasan sifat, syarat, atau keadaan tertentu. Muthlaq diamalkan sesuai kemutlakannya sampai ada dalil yang membatasinya.",["Jam'ul Jawami' · Pembahasan muthlaq dan muqayyad","Al-Mustashfa · Pembahasan muthlaq"]],["muqayyad","Ushul Fiqih",["muqayyad lafaz","terbatas"],"Lafaz yang menunjukkan hakikat sesuatu disertai batasan sifat, syarat, atau keadaan tertentu. Muqayyad diamalkan dengan batasannya.",["Jam'ul Jawami' · Pembahasan muthlaq dan muqayyad","Al-Mustashfa · Pembahasan muqayyad"]],["mujmal","Ushul Fiqih",["lafaz mujmal","global"],"Lafaz yang maknanya belum jelas dan membutuhkan penjelasan dari dalil lain untuk dapat diamalkan. Lawannya adalah mubayyan.",["Al-Waraqat · Bab mujmal dan mubayyan","Jam'ul Jawami' · Pembahasan mujmal"]],["mubayyan","Ushul Fiqih",["mubayyin","bayan"],"Lafaz yang maknanya telah jelas, baik sejak awal maupun setelah dijelaskan oleh dalil lain. Penjelasan terhadap mujmal disebut bayan.",["Al-Waraqat · Bab mujmal dan mubayyan","Jam'ul Jawami' · Pembahasan mubayyan"]],["manthuq","Ushul Fiqih",["mantuq","manthuq lafaz"],"Makna yang ditunjukkan lafaz secara langsung dari bunyi ucapannya. Manthuq dapat berupa nash yang tegas atau zhahir yang mengandung kemungkinan lain yang lemah.",["Jam'ul Jawami' · Pembahasan manthuq dan mafhum","Al-Mustashfa · Pembahasan manthuq"]],["mafhum","Ushul Fiqih",["mafhum mukhalafah","mafhum muwafaqah"],"Makna yang dipahami dari lafaz bukan dari bunyi ucapannya secara langsung, tetapi dari isyarat atau kebalikan maknanya. Mafhum terbagi menjadi mafhum muwafaqah dan mafhum mukhalafah.",["Jam'ul Jawami' · Pembahasan manthuq dan mafhum","Al-Mustashfa · Pembahasan mafhum"]],["amr","Ushul Fiqih",["perintah","shighat amr"],"Tuntutan melakukan suatu perbuatan dari pihak yang lebih tinggi kepada yang lebih rendah dengan lafaz perintah. Asal amr menunjukkan wajib menurut jumhur sampai ada dalil yang memalingkannya kepada sunnah atau mubah.",["Al-Waraqat · Bab amr","Jam'ul Jawami' · Pembahasan amr"]],["nahi","Ushul Fiqih",["larangan","shighat nahi"],"Tuntutan meninggalkan suatu perbuatan dari pihak yang lebih tinggi kepada yang lebih rendah dengan lafaz larangan. Asal nahi menunjukkan haram menurut jumhur sampai ada dalil yang memalingkannya kepada makruh.",["Al-Waraqat · Bab nahi","Jam'ul Jawami' · Pembahasan nahi"]],["mubah","Ushul Fiqih",["jaiz","boleh","ibahah"],"Hukum perbuatan yang boleh dikerjakan dan boleh ditinggalkan, tidak berpahala karena zatnya dan tidak berdosa bila ditinggalkan. Mubah dapat berubah menjadi berpahala bila disertai niat baik.",["Al-Waraqat · Bab hukum taklifi","Jam'ul Jawami' · Pembahasan mubah"]],["wajib","Ushul Fiqih",["fardhu","wajib hukum"],"Hukum perbuatan yang dituntut syariat untuk dikerjakan dengan tuntutan tegas, berpahala bila dikerjakan dan berdosa bila ditinggalkan tanpa uzur. Wajib dan fardhu semakna menurut jumhur selain Hanafiyah.",["Al-Waraqat · Bab hukum taklifi","Al-Mustashfa · Pembahasan wajib"]],["sunnah (hukum)","Ushul Fiqih",["sunnah hukum","mandub","mustahab"],"Hukum perbuatan yang dianjurkan syariat untuk dikerjakan, berpahala bila dikerjakan dan tidak berdosa bila ditinggalkan. Dalam ushul fiqih ia juga disebut mandub atau mustahab.",["Al-Waraqat · Bab hukum taklifi","Jam'ul Jawami' · Pembahasan mandub"]],["makruh","Ushul Fiqih",["makruh hukum","karahah"],"Hukum perbuatan yang dianjurkan syariat untuk ditinggalkan, berpahala bila ditinggalkan karena Allah dan tidak berdosa bila dikerjakan. Makruh tanzih berbeda dengan makruh tahrim dalam istilah Hanafiyah.",["Al-Waraqat · Bab hukum taklifi","Jam'ul Jawami' · Pembahasan makruh"]],["haram","Ushul Fiqih",["haram hukum","mahzhur"],"Hukum perbuatan yang dituntut syariat untuk ditinggalkan dengan tuntutan tegas, berpahala bila ditinggalkan karena Allah dan berdosa bila dikerjakan. Haram adalah lawan wajib.",["Al-Waraqat · Bab hukum taklifi","Al-Mustashfa · Pembahasan haram"]],["rukhshah","Ushul Fiqih",["rukhsah","keringanan hukum"],"Keringanan hukum yang diberikan syariat karena uzur, seperti qashar shalat bagi musafir dan berbuka puasa bagi yang sakit. Rukhshah adalah lawan 'azimah.",["Jam'ul Jawami' · Pembahasan rukhshah dan 'azimah","Al-Mustashfa · Pembahasan rukhshah"]],["'azimah","Ushul Fiqih",["azimah","hukum asal"],"Hukum asal yang ditetapkan syariat secara umum tanpa keringanan karena uzur, seperti shalat empat rakaat bagi mukim dan puasa bagi yang sehat. 'Azimah adalah lawan rukhshah.",["Jam'ul Jawami' · Pembahasan rukhshah dan 'azimah","Al-Mustashfa · Pembahasan 'azimah"]],["ijtihad","Ushul Fiqih",["mujtahid","berijtihad"],"Pengerahan seluruh kemampuan oleh orang yang memenuhi syarat untuk menggali hukum syar'i dari dalil-dalilnya. Mujtahid yang benar mendapat dua pahala dan yang keliru mendapat satu pahala menurut hadits.",["Al-Waraqat · Bab ijtihad","Al-Mustashfa · Pembahasan ijtihad"]],["taqlid","Ushul Fiqih",["taklid","muqallid"],"Mengikuti pendapat orang lain dalam hukum syar'i tanpa mengetahui dalilnya secara terperinci. Orang awam yang tidak mampu berijtihad wajib bertanya dan mengikuti ulama yang terpercaya.",["Jam'ul Jawami' · Pembahasan taqlid","Al-Mustashfa · Pembahasan taqlid"]],["mufti","Ushul Fiqih",["pemberi fatwa","ahli fatwa"],"Orang yang berilmu dan memenuhi syarat untuk memberikan fatwa, yaitu menjelaskan hukum syar'i atas pertanyaan yang diajukan. Mufti wajib berhati-hati, ikhlas, dan tidak berfatwa tanpa ilmu.",["Jam'ul Jawami' · Pembahasan mufti dan mustafti","Al-Mustashfa · Pembahasan fatwa"]],["mustafti","Ushul Fiqih",["penanya fatwa","peminta fatwa"],"Orang yang meminta fatwa kepada mufti tentang hukum suatu perkara. Mustafti sebaiknya bertanya kepada ulama yang terpercaya dan mengamalkan jawaban yang sesuai syariat.",["Jam'ul Jawami' · Pembahasan mufti dan mustafti","Al-Mustashfa · Pembahasan istifta"]],["fatwa","Ushul Fiqih",["fatwa syar'i","jawaban hukum"],"Penjelasan hukum syar'i atas suatu pertanyaan yang diberikan mufti berdasarkan dalil dan kaidah syariat. Fatwa tidak mengikat seperti keputusan hakim, tetapi wajib diikuti bila terbukti benar menurut syariat.",["Jam'ul Jawami' · Pembahasan fatwa","Al-Mustashfa · Pembahasan fatwa"]],["nahwu","Nahwu",["ilmu nahwu","nahu"],"Ilmu yang membahas kaidah keadaan akhir kata Arab dalam susunan kalimat, baik i'rab maupun bina, agar terhindar dari kesalahan dalam berbahasa. Objek kajiannya adalah kata ketika sudah tersusun dalam kalimat.",["Ajurrumiyyah · Muqaddimah","Qathr an-Nada · Muqaddimah"]],["isim","Nahwu",["ism","kata benda"],"Kata yang menunjukkan makna pada dirinya sendiri dan tidak terikat dengan waktu, seperti Zaidun, rajulun, dan kitabun. Tanda-tandanya antara lain menerima tanwin, alif-lam, huruf jar, dan menjadi mudhaf.",["Ajurrumiyyah · Bab al-Kalam","Qathr an-Nada · Bab al-Ism"]],["fi'il","Nahwu",["fiil","kata kerja"],"Kata yang menunjukkan makna pada dirinya sendiri dan terikat dengan salah satu dari tiga waktu, yaitu madhi, mudhari', atau amr. Contohnya kataba, yaktubu, dan uktub.",["Ajurrumiyyah · Bab al-Kalam","Qathr an-Nada · Bab al-Fi'l"]],["harf","Nahwu",["huruf","haraf"],"Kata yang menunjukkan makna pada kata lain, bukan pada dirinya sendiri, seperti min, ila, dan hal. Harf tidak menerima tanda isim maupun tanda fi'il dan hukumnya mabni.",["Ajurrumiyyah · Bab al-Kalam","Qathr an-Nada · Bab al-Harf"]],["i'rab","Nahwu",["irab","i'rob"],"Perubahan keadaan akhir kata karena masuknya 'amil yang berbeda, baik secara lafazh maupun taqdir, berupa rafa', nashab, khafdh, atau jazm. I'rab menjadi petunjuk kedudukan kata dalam kalimat.",["Ajurrumiyyah · Bab al-I'rab","Qathr an-Nada · Bab al-I'rab"]],["rafa'","Nahwu",["rafa","rofa"],"Keadaan i'rab yang tanda asalnya dhammah, berlaku pada isim dan fi'il mudhari'. Contoh kedudukannya fa'il, mubtada, khabar, dan fi'il mudhari' yang tidak didahului nashib atau jazim.",["Ajurrumiyyah · Bab al-I'rab","Mutammimah Ajurrumiyyah · Bab al-Marfu'at"]],["nashab","Nahwu",["nasab","nashob"],"Keadaan i'rab yang tanda asalnya fathah, berlaku pada isim dan fi'il mudhari'. Contoh kedudukannya maf'ul bih, hal, tamyiz, dan fi'il mudhari' setelah huruf nashab.",["Ajurrumiyyah · Bab al-I'rab","Mutammimah Ajurrumiyyah · Bab al-Manshubat"]],["khafdh/jar","Nahwu",["khafdh","jar","khafd","jer"],"Keadaan i'rab khusus isim yang tanda asalnya kasrah, disebabkan huruf jar atau idhafah. Disebut juga jar, dan isimnya disebut majrur atau makhfudh.",["Ajurrumiyyah · Bab al-I'rab","Mutammimah Ajurrumiyyah · Bab al-Makhfudhat"]],["jazm","Nahwu",["jazam"],"Keadaan i'rab khusus fi'il mudhari' yang tanda asalnya sukun, disebabkan huruf jazm atau syarat-jawab. Contohnya lam yaktub dan in taktub aktub.",["Ajurrumiyyah · Bab al-I'rab","Qathr an-Nada · Bab al-Jazm"]],["mubtada","Nahwu",["mubtada'","mubtadak"],"Isim marfu' yang menjadi awal susunan jumlah ismiyyah dan disandarkan kepadanya khabar, bebas dari 'amil lafzhi. Contohnya Zaidun dalam Zaidun qa'imun.",["Ajurrumiyyah · Bab al-Mubtada wa al-Khabar","Syarah Ibnu Aqil · Bab al-Mubtada wa al-Khabar"]],["khabar","Nahwu",["kobar","khobar"],"Bagian yang disandarkan kepada mubtada dan menyempurnakan makna jumlah ismiyyah, hukumnya marfu'. Khabar dapat berupa mufrad, jumlah, atau syibh jumlah seperti jar-majrur dan zharaf.",["Ajurrumiyyah · Bab al-Mubtada wa al-Khabar","Syarah Ibnu Aqil · Bab al-Mubtada wa al-Khabar"]],["fa'il","Nahwu",["fail","pelaku"],"Isim marfu' yang disebutkan sesudah fi'il ma'lum untuk menunjukkan siapa yang melakukan perbuatan. Contohnya Zaidun dalam kataba Zaidun ad-darsa.",["Ajurrumiyyah · Bab al-Fa'il","Qathr an-Nada · Bab al-Fa'il"]],["na'ibul fa'il","Nahwu",["naibul fail","na'ib al-fa'il","pengganti fa'il"],"Isim marfu' yang menempati kedudukan fa'il setelah fa'il aslinya dibuang dan fi'ilnya diubah menjadi majhul. Contohnya ad-darsu dalam kutiba ad-darsu.",["Ajurrumiyyah · Bab al-Maf'ul alladzi lam yusamma fa'iluh","Qathr an-Nada · Bab Na'ib al-Fa'il"]],["maf'ul bih","Nahwu",["maful bih","maf'ul bihi","objek"],"Isim manshub yang menjadi sasaran perbuatan fa'il. Contohnya ad-darsa dalam kataba Zaidun ad-darsa.",["Ajurrumiyyah · Bab al-Maf'ul Bih","Qathr an-Nada · Bab al-Maf'ul Bih"]],["maf'ul muthlaq","Nahwu",["maful mutlak","maf'ul mutlak"],"Mashdar manshub yang disebutkan sesudah fi'ilnya untuk menegaskan perbuatan, menerangkan jenisnya, atau menerangkan bilangannya. Contohnya dharabtuhu dharban dan jalastu jalsatan.",["Mutammimah Ajurrumiyyah · Bab al-Maf'ul al-Muthlaq","Qathr an-Nada · Bab al-Maf'ul al-Muthlaq"]],["maf'ul li ajlih","Nahwu",["maful li ajlih","maf'ul liajlih","maf'ul lahu"],"Mashdar manshub yang disebutkan untuk menerangkan sebab terjadinya perbuatan. Contohnya qumtu ijlalan lil-'ilmi, aku berdiri karena memuliakan ilmu.",["Mutammimah Ajurrumiyyah · Bab al-Maf'ul li Ajlih","Qathr an-Nada · Bab al-Maf'ul Lahu"]],["maf'ul ma'ah","Nahwu",["maful maah","maf'ul ma'ahu"],"Isim manshub sesudah wawu yang bermakna ma'a (bersama) untuk menunjukkan sesuatu yang menyertai perbuatan. Contohnya sirtu wan-nahra, aku berjalan bersama sungai.",["Mutammimah Ajurrumiyyah · Bab al-Maf'ul Ma'ah","Qathr an-Nada · Bab al-Maf'ul Ma'ah"]],["maf'ul fih/zharaf","Nahwu",["maful fih","zharaf","dzaraf","maf'ul fihi"],"Isim manshub yang menunjukkan waktu atau tempat terjadinya perbuatan, disebut juga zharaf zaman dan zharaf makan. Contohnya yauman dan amama dalam sirtu yauman amama ad-dari.",["Ajurrumiyyah · Bab Zharf az-Zaman wa Zharf al-Makan","Qathr an-Nada · Bab al-Maf'ul Fih"]],["hal","Nahwu",["keadaan"],"Isim nakirah manshub yang menerangkan keadaan pemiliknya ketika perbuatan terjadi. Contohnya ja'a Zaidun rakiban, Zaid datang dalam keadaan berkendara.",["Ajurrumiyyah · Bab al-Hal","Qathr an-Nada · Bab al-Hal"]],["tamyiz","Nahwu",["tamyis"],"Isim nakirah manshub yang menghilangkan kesamaran dari kata sebelumnya, baik kesamaran zat maupun nisbah. Contohnya isytaraytu rithlan zaitan dan thaba Zaidun nafsan.",["Ajurrumiyyah · Bab at-Tamyiz","Qathr an-Nada · Bab at-Tamyiz"]],["mustatsna","Nahwu",["mustasna","mustatsnaa"],"Isim yang dikecualikan dari hukum kata sebelumnya dengan alat istitsna seperti illa. Hukum i'rabnya bergantung pada jenis kalimatnya, antara lain manshub sesudah kalimat tam mujab.",["Ajurrumiyyah · Bab al-Istitsna","Qathr an-Nada · Bab al-Istitsna"]],["munada","Nahwu",["munadaa","yang dipanggil"],"Isim yang dipanggil dengan huruf nida seperti ya. Munada mufrad 'alam dan nakirah maqshudah mabni atas dhammah, sedangkan mudhaf dan syabih mudhaf manshub.",["Ajurrumiyyah · Bab al-Munada","Qathr an-Nada · Bab al-Munada"]],["mudhaf","Nahwu",["mudaf","mudhof"],"Isim pertama dalam susunan idhafah yang disandarkan kepada isim sesudahnya. Mudhaf tidak menerima tanwin dan nun tatsniyah atau jamak, sedangkan i'rabnya sesuai kedudukannya dalam kalimat.",["Ajurrumiyyah · Bab al-Idhafah","Qathr an-Nada · Bab al-Idhafah"]],["mudhaf ilaih","Nahwu",["mudaf ilaih","mudhaf ilaihi"],"Isim kedua dalam susunan idhafah yang menjadi sandaran mudhaf dan selalu majrur. Contohnya Zaidin dalam kitabun Zaidin, kitab milik Zaid.",["Ajurrumiyyah · Bab al-Idhafah","Qathr an-Nada · Bab al-Idhafah"]],["idhafah","Nahwu",["idafah","idhafat","susunan sandaran"],"Penyandaran isim kepada isim lain sehingga yang pertama disebut mudhaf dan yang kedua mudhaf ilaih yang majrur. Idhafah dapat bermakna milik, jenis, atau keterangan waktu dan tempat, serta menjadikan mudhaf ma'rifah atau takhshish.",["Ajurrumiyyah · Bab al-Idhafah","Syarah Ibnu Aqil · Bab al-Idhafah"]],["na'at","Nahwu",["naat","sifat","na't"],"Tabi' yang menerangkan sifat man'utnya dan mengikuti man'ut dalam i'rab, ma'rifah-nakirah, mudzakkar-muannats, dan mufrad-tatsniyah-jamak. Contohnya ja'a rajulun karimun.",["Ajurrumiyyah · Bab an-Na't","Qathr an-Nada · Bab an-Na't"]],["athaf","Nahwu",["ataf","athof","ma'thuf"],"Tabi' yang mengikuti kata sebelumnya, disebut ma'thuf 'alaih, dengan perantara huruf athaf seperti wawu, fa, dan tsumma. Ma'thuf mengikuti ma'thuf 'alaih dalam i'rabnya.",["Ajurrumiyyah · Bab al-'Athf","Qathr an-Nada · Bab al-'Athf"]],["badal","Nahwu",["pengganti"],"Tabi' yang dimaksudkan langsung oleh hukum kalimat, sedangkan kata sebelumnya, mubdal minhu, disebut sebagai pengantar. Jenisnya antara lain badal kul min kul, badal ba'dh min kul, dan badal isytimal.",["Ajurrumiyyah · Bab al-Badal","Qathr an-Nada · Bab al-Badal"]],["taukid","Nahwu",["ta'kid","takid","penegas"],"Tabi' yang menegaskan kata sebelumnya dan menghilangkan keraguan, baik dengan pengulangan lafazh maupun kata khusus seperti nafs, 'ain, kul, dan ajma'. Contohnya ja'a Zaidun nafsuhu.",["Ajurrumiyyah · Bab at-Taukid","Qathr an-Nada · Bab at-Taukid"]],["kana wa akhawatuha","Nahwu",["kana wa akhwatuha","kana dan saudara-saudaranya"],"Fi'il naqish yang masuk ke jumlah ismiyyah, merafa'kan isimnya yang disebut isim kana dan menashabkan khabarnya yang disebut khabar kana. Saudara-saudaranya antara lain ashbaha, amsa, zhalla, bata, shara, laisa, ma zala, dan ma dama.",["Ajurrumiyyah · Bab al-'Awamil ad-Dakhilah 'ala al-Mubtada wa al-Khabar","Syarah Ibnu Aqil · Bab Kana wa Akhawatuha"]],["inna wa akhawatuha","Nahwu",["inna wa akhwatuha","inna dan saudara-saudaranya"],"Harf yang masuk ke jumlah ismiyyah, menashabkan isimnya yang disebut isim inna dan merafa'kan khabarnya yang disebut khabar inna. Saudara-saudaranya antara lain anna, ka'anna, lakinna, laita, dan la'alla.",["Ajurrumiyyah · Bab al-'Awamil ad-Dakhilah 'ala al-Mubtada wa al-Khabar","Syarah Ibnu Aqil · Bab Inna wa Akhawatuha"]],["zhanna wa akhawatuha","Nahwu",["dzanna wa akhawatuha","zhanna dan saudara-saudaranya","af'al al-qulub"],"Fi'il yang masuk ke mubtada dan khabar lalu menashabkan keduanya sebagai maf'ul bih pertama dan kedua. Contohnya zhanna, hasiba, khala, za'ama, ra'a, 'alima, wajada, ja'ala, dan ittakhadza.",["Ajurrumiyyah · Bab al-'Awamil ad-Dakhilah 'ala al-Mubtada wa al-Khabar","Syarah Ibnu Aqil · Bab Zhanna wa Akhawatuha"]],["laa nafiyah lil jins","Nahwu",["la nafiyah lil jins","laa naafiyah lil jins"],"Laa yang menafikan hukum dari seluruh jenis isim sesudahnya dan bekerja seperti inna, menashabkan isimnya dan merafa'kan khabarnya, dengan syarat isim dan khabarnya nakirah dan tidak terpisah. Contohnya laa rajula fid-dari.",["Mutammimah Ajurrumiyyah · Bab Laa an-Nafiyah lil Jins","Qathr an-Nada · Bab Laa an-Nafiyah lil Jins"]],["jar majrur","Nahwu",["jar-majrur","jarmajrur"],"Susunan huruf jar dan isim majrur sesudahnya, seperti fil-madrasati dan 'ala al-maktabi. Kedudukannya dalam kalimat dapat menjadi khabar, hal, na'at, atau muta'alliq dengan fi'il dan sejenisnya.",["Ajurrumiyyah · Bab al-Makhfudhat","Mutammimah Ajurrumiyyah · Bab Huruf al-Jarr"]],["jumlah ismiyyah","Nahwu",["jumlah ismiyah","kalimat ismiyyah"],"Kalimat yang diawali isim dan tersusun dari mubtada dan khabar. Contohnya al-'ilmu nafi'un, ilmu itu bermanfaat.",["Qathr an-Nada · Bab al-Jumlah","Syarah Ibnu Aqil · Bab al-Mubtada wa al-Khabar"]],["jumlah fi'liyyah","Nahwu",["jumlah fiiliyyah","jumlah filiyyah","kalimat fi'liyyah"],"Kalimat yang diawali fi'il dan tersusun dari fi'il dan fa'il atau na'ibul fa'il. Contohnya kataba ath-thalibu ad-darsa.",["Qathr an-Nada · Bab al-Jumlah","Syarah Ibnu Aqil · Bab al-Fa'il"]],["isim ma'rifah","Nahwu",["isim marifah","ma'rifah","marifah"],"Isim yang menunjukkan sesuatu yang tertentu, seperti dhamir, 'alam, isim isyarah, isim maushul, isim ber-alif-lam, dan mudhaf kepada ma'rifah. Lawannya isim nakirah.",["Mutammimah Ajurrumiyyah · Bab al-Ma'rifah wa an-Nakirah","Qathr an-Nada · Bab al-Ma'rifah wa an-Nakirah"]],["isim nakirah","Nahwu",["nakirah","isim nakiroh"],"Isim yang menunjukkan sesuatu yang tidak tertentu dan dapat menerima alif-lam atau menjadi hal. Contohnya rajulun, kitabun, dan madrasatun.",["Mutammimah Ajurrumiyyah · Bab al-Ma'rifah wa an-Nakirah","Qathr an-Nada · Bab al-Ma'rifah wa an-Nakirah"]],["mu'rab","Nahwu",["murab","mu'rob"],"Kata yang akhirannya berubah mengikuti 'amil yang masuk kepadanya, baik perubahan lafazh maupun taqdir. Kebanyakan isim dan fi'il mudhari' yang tidak bersambung nun taukid atau nun niswah adalah mu'rab.",["Ajurrumiyyah · Bab al-I'rab","Qathr an-Nada · Bab al-Mu'rab wa al-Mabni"]],["mabni","Nahwu",["mabniyy"],"Kata yang akhirannya tetap pada satu keadaan meskipun 'amil yang masuk berbeda. Contohnya semua harf, fi'il madhi, fi'il amr, dhamir, isim isyarah, dan isim maushul pada umumnya.",["Ajurrumiyyah · Bab al-I'rab","Qathr an-Nada · Bab al-Mu'rab wa al-Mabni"]],["isim maushul","Nahwu",["isim mausul","maushul","kata sambung"],"Isim ma'rifah yang memerlukan shilah sesudahnya untuk menyempurnakan maknanya, seperti alladzi, allati, alladzani, alladzina, man, dan ma. Shilahnya berupa jumlah atau syibh jumlah dan mengandung dhamir 'a'id.",["Mutammimah Ajurrumiyyah · Bab al-Mawshul","Qathr an-Nada · Bab al-Mawshul"]],["isim isyarah","Nahwu",["isim isyaroh","kata tunjuk"],"Isim ma'rifah yang menunjukkan sesuatu yang ditunjuk, seperti hadza, hadzihi, hadzani, ha'ula'i, dzalika, dan tilka. Sesudahnya dapat disebutkan musyar ilaih yang menjadi badal atau 'athf bayan.",["Mutammimah Ajurrumiyyah · Bab Ism al-Isyarah","Qathr an-Nada · Bab Ism al-Isyarah"]],["dhamir","Nahwu",["dlomir","kata ganti","dhomir"],"Isim ma'rifah mabni yang menggantikan isim zhahir untuk mutakallim, mukhathab, atau ghaib. Dhamir terbagi menjadi bariz dan mustatir, serta munfashil dan muttashil.",["Mutammimah Ajurrumiyyah · Bab adh-Dhamir","Qathr an-Nada · Bab adh-Dhamir"]],["'alam","Nahwu",["alam","isim alam","nama diri"],"Isim ma'rifah yang menunjukkan zat tertentu dengan sendirinya tanpa qarinah, seperti Zaid, Makkah, dan Fatimah. 'Alam terbagi antara lain menjadi ism, kunyah, dan laqab.",["Mutammimah Ajurrumiyyah · Bab al-'Alam","Qathr an-Nada · Bab al-'Alam"]],["musytaq","Nahwu",["mustaq","kata turunan"],"Kata yang diambil dari kata lain dan menunjukkan zat beserta sifat atau makna turunannya, seperti isim fa'il, isim maf'ul, shifat musyabbahah, dan isim tafdhil. Lawannya jamid.",["Qathr an-Nada · Bab al-Jamid wa al-Musytaq","Syarah Ibnu Aqil · Bab al-Musytaq"]],["jamid","Nahwu",["kata asal bukan turunan"],"Isim yang tidak diambil dari kata lain untuk menunjukkan sifat, seperti rajul, asad, dan ma'. Jamid juga dapat berarti fi'il yang tidak bertashrif penuh seperti laisa dan 'asa.",["Qathr an-Nada · Bab al-Jamid wa al-Musytaq","Syarah Ibnu Aqil · Bab al-Jamid"]],["shahih akhir","Nahwu",["sahih akhir","shahihul akhir"],"Isim mu'rab yang huruf akhirnya bukan huruf 'illah, seperti rajulun dan kitabun. I'rabnya tampak jelas dengan harakat pada huruf terakhirnya.",["Qathr an-Nada · Bab al-Mu'rab","Syarah Ibnu Aqil · Bab al-I'rab"]],["mu'tal akhir","Nahwu",["mutal akhir","mu'tallul akhir"],"Isim yang huruf akhirnya huruf 'illah, meliputi isim maqshur, manqush, dan mamdud dalam pembahasan i'rabnya. Sebagian i'rabnya diperkirakan karena ta'adzdzur atau tsaqal.",["Qathr an-Nada · Bab al-Mu'rab","Syarah Ibnu Aqil · Bab al-I'rab"]],["isim maqshur","Nahwu",["maqshur","isim maqsur"],"Isim mu'rab yang diakhiri alif lazimah sesudah fathah, seperti al-fata dan al-'asha. I'rabnya diperkirakan pada alif karena ta'adzdzur, tidak tampak dalam lafazh.",["Qathr an-Nada · Bab al-Maqshur wa al-Manqush wa al-Mamdud","Syarah Ibnu Aqil · Bab al-Maqshur wa al-Manqush wa al-Mamdud"]],["manqush","Nahwu",["isim manqush","manqus"],"Isim mu'rab yang diakhiri ya' lazimah sesudah kasrah, seperti al-qadhi dan ad-da'i. Rafa' dan jarnya diperkirakan karena tsaqal, sedangkan nashabnya tampak fathah pada ya'.",["Qathr an-Nada · Bab al-Maqshur wa al-Manqush wa al-Mamdud","Syarah Ibnu Aqil · Bab al-Maqshur wa al-Manqush wa al-Mamdud"]],["mamdud","Nahwu",["isim mamdud"],"Isim mu'rab yang diakhiri hamzah sesudah alif za'idah, seperti as-sama' dan al-bina'. I'rabnya tampak jelas pada hamzahnya.",["Qathr an-Nada · Bab al-Maqshur wa al-Manqush wa al-Mamdud","Syarah Ibnu Aqil · Bab al-Maqshur wa al-Manqush wa al-Mamdud"]],["jamak taksir","Nahwu",["jama taksir","jamak taktsir"],"Jamak yang bentuk mufradnya berubah ketika dijamakkan, seperti rijal dari rajul dan kutub dari kitab. I'rabnya dengan harakat seperti isim mufrad, kecuali yang mamnu' min ash-sharf.",["Ajurrumiyyah · Bab al-I'rab","Qathr an-Nada · Bab Jam' at-Taksir"]],["jamak mudzakkar salim","Nahwu",["jamak mudzakar salim","jamak mudzakkar salim"],"Jamak mudzakkar yang bentuk mufradnya tetap dan ditambah wawu-nun ketika rafa' serta ya'-nun ketika nashab dan jar, seperti muslimuna dan muslimina. Nunnya gugur ketika menjadi mudhaf.",["Ajurrumiyyah · Bab al-I'rab","Qathr an-Nada · Bab Jam' al-Mudzakkar as-Salim"]],["jamak muannats salim","Nahwu",["jamak muanas salim","jamak muannas salim"],"Jamak muannats yang ditambah alif dan ta' pada mufradnya, seperti muslimatun dan madrasatun. Rafa'nya dhammah, sedangkan nashab dan jarnya kasrah.",["Ajurrumiyyah · Bab al-I'rab","Qathr an-Nada · Bab Jam' al-Mu'annats as-Salim"]],["mutsanna","Nahwu",["musanna","tatsniyah","mutsanna'"],"Isim yang menunjukkan dua dan ditambah alif-nun ketika rafa' serta ya'-nun ketika nashab dan jar, seperti rajulani dan rajulaini. Nunnya gugur ketika menjadi mudhaf.",["Ajurrumiyyah · Bab al-I'rab","Qathr an-Nada · Bab al-Mutsanna"]],["asmaul khamsah","Nahwu",["asmaul khamsa","al-asma al-khamsah","isim lima"],"Lima isim yang i'rabnya dengan huruf ketika mudhaf kepada selain ya' mutakallim dan mufrad, yaitu abu, akhu, hamu, fu, dan dzu. Rafa'nya wawu, nashabnya alif, dan jarnya ya'.",["Ajurrumiyyah · Bab al-I'rab","Qathr an-Nada · Bab al-Asma al-Khamsah"]],["af'alul khamsah","Nahwu",["afalul khamsah","al-af'al al-khamsah","fi'il lima"],"Fi'il mudhari' yang bersambung alif tatsniyah, wawu jamak, atau ya' mukhathabah, seperti yaktubani, yaktubuna, dan taktubina. Rafa'nya tetapnya nun, sedangkan nashab dan jazmnya gugurnya nun.",["Ajurrumiyyah · Bab al-I'rab","Qathr an-Nada · Bab al-Af'al al-Khamsah"]],["shorof","Shorof",["sharaf","sharf","ilmu shorof"],"Ilmu yang membahas perubahan bentuk kata Arab dari satu bentuk ke bentuk lain untuk menghasilkan makna yang berbeda, terutama tashrif fi'il dan isim musytaq. Objek kajiannya kata sebelum tersusun dalam kalimat.",["Matn al-Bina wa al-Asas · Muqaddimah","Amtsilah Tashrifiyyah · Muqaddimah"]],["tashrif","Shorof",["tasrif","tashriif"],"Pengubahan kata dari bentuk asalnya kepada bentuk-bentuk lain yang berbeda makna, seperti kataba, yaktubu, uktub, katib, dan maktub. Tashrif terbagi menjadi ishthilahi dan lughawi.",["Amtsilah Tashrifiyyah · Bab at-Tashrif","Matn al-Bina wa al-Asas · Bab at-Tashrif"]],["wazan","Shorof",["wazan shorof","timbangan kata"],"Pola atau timbangan kata yang diukur dengan fa', 'ain, dan lam, seperti fa'ala, yaf'ulu, dan maf'ul. Wazan menunjukkan bentuk dan tambahan huruf pada kata.",["Amtsilah Tashrifiyyah · Bab al-Wazn","Syarah Kailani · Bab al-Wazn"]],["bina","Shorof",["bina'","bina kata"],"Bentuk asal susunan huruf kata dilihat dari jumlah huruf asli dan huruf 'illahnya, seperti bina shahih, mitsal, ajwaf, dan naqish. Dalam kitab bina, istilah ini juga dipakai untuk bab-bab fi'il tsulatsi.",["Matn al-Bina wa al-Asas · Bab al-Bina","Syarah Kailani · Bab al-Bina"]],["tsulatsi mujarrad","Shorof",["sulasi mujarrad","tsulatsi mujarrod"],"Fi'il atau isim yang huruf asalnya tiga dan tidak ada huruf tambahan, seperti kataba dan rajul. Fi'il tsulatsi mujarrad mempunyai enam bab berdasarkan harakat 'ain fi'il madhi dan mudhari'nya.",["Amtsilah Tashrifiyyah · Bab ats-Tsulatsi al-Mujarrad","Matn al-Bina wa al-Asas · Bab ats-Tsulatsi al-Mujarrad"]],["tsulatsi mazid","Shorof",["sulasi mazid","tsulatsi mazid fih"],"Fi'il yang huruf asalnya tiga lalu ditambah satu, dua, atau tiga huruf, seperti akrama, inkassara, dan istaghfara. Tambahan itu mengubah makna dan wazannya.",["Amtsilah Tashrifiyyah · Bab ats-Tsulatsi al-Mazid","Matn al-Bina wa al-Asas · Bab ats-Tsulatsi al-Mazid"]],["ruba'i","Shorof",["rubai","ruba'iyy"],"Kata yang huruf asalnya empat, baik mujarrad seperti dahraja dan ja'far, maupun mazid seperti tadahraja. Fi'il ruba'i mujarrad wazannya fa'lala.",["Amtsilah Tashrifiyyah · Bab ar-Ruba'i","Matn al-Bina wa al-Asas · Bab ar-Ruba'i"]],["shahih","Shorof",["sahih","fi'il shahih"],"Fi'il yang huruf asalnya tidak ada huruf 'illah, seperti kataba dan jalasa. Shahih terbagi menjadi salim, mahmuz, dan mudha'af.",["Matn al-Bina wa al-Asas · Bab ash-Shahih wa al-Mu'tal","Syarah Kailani · Bab ash-Shahih wa al-Mu'tal"]],["mu'tal","Shorof",["mutal","fi'il mu'tal"],"Fi'il yang salah satu huruf asalnya huruf 'illah, yaitu wawu, alif, atau ya'. Jenisnya mitsal, ajwaf, naqish, dan lafif.",["Matn al-Bina wa al-Asas · Bab ash-Shahih wa al-Mu'tal","Syarah Kailani · Bab ash-Shahih wa al-Mu'tal"]],["mitsal","Shorof",["misal","mitsal wawi","mitsal ya'i"],"Fi'il mu'tal yang fa' fi'ilnya huruf 'illah, seperti wa'ada dan yasara. Disebut mitsal wawi bila fa'nya wawu dan mitsal ya'i bila fa'nya ya'.",["Matn al-Bina wa al-Asas · Bab al-Mitsal","Amtsilah Tashrifiyyah · Bab al-Mitsal"]],["ajwaf","Shorof",["ajwaf wawi","ajwaf ya'i"],"Fi'il mu'tal yang 'ain fi'ilnya huruf 'illah, seperti qala asalnya qawala dan ba'a asalnya baya'a. Huruf 'illahnya sering mengalami qalb atau hadzf.",["Matn al-Bina wa al-Asas · Bab al-Ajwaf","Amtsilah Tashrifiyyah · Bab al-Ajwaf"]],["naqish","Shorof",["naqis","naaqish"],"Fi'il mu'tal yang lam fi'ilnya huruf 'illah, seperti da'a asalnya da'awa dan rama asalnya ramaya. Huruf 'illah akhirnya sering berubah atau gugur dalam tashrif.",["Matn al-Bina wa al-Asas · Bab an-Naqish","Amtsilah Tashrifiyyah · Bab an-Naqish"]],["lafif","Shorof",["lafif maqrun","lafif mafruq"],"Fi'il mu'tal yang dua huruf asalnya huruf 'illah. Lafif maqrun bila 'ain dan lamnya 'illah seperti thawa, dan lafif mafruq bila fa' dan lamnya 'illah seperti waqa.",["Matn al-Bina wa al-Asas · Bab al-Lafif","Amtsilah Tashrifiyyah · Bab al-Lafif"]],["mahmuz","Shorof",["mahmuz fa","mahmuz ain","mahmuz lam"],"Fi'il shahih yang salah satu huruf asalnya hamzah, seperti akhadza, sa'ala, dan qara'a. Letak hamzahnya menentukan sebutan mahmuz fa', mahmuz 'ain, atau mahmuz lam.",["Matn al-Bina wa al-Asas · Bab al-Mahmuz","Amtsilah Tashrifiyyah · Bab al-Mahmuz"]],["mudha'af","Shorof",["mudhaaf","mudhoaf","mudha'af tsulatsi"],"Fi'il yang 'ain dan lam fi'ilnya huruf yang sama lalu diidghamkan, seperti madda asalnya madada. Dalam ruba'i, mudha'af adalah fa' dan lam pertamanya sama dengan 'ain dan lam keduanya seperti zalzala.",["Matn al-Bina wa al-Asas · Bab al-Mudha'af","Amtsilah Tashrifiyyah · Bab al-Mudha'af"]],["fi'il madhi","Shorof",["fiil madhi","fi'il madli","kata kerja lampau"],"Fi'il yang menunjukkan perbuatan yang terjadi pada waktu lampau, seperti kataba dan jalasa. Hukum asalnya mabni atas fathah.",["Amtsilah Tashrifiyyah · Bab al-Fi'l al-Madhi","Matn al-Bina wa al-Asas · Bab al-Fi'l al-Madhi"]],["fi'il mudhari'","Shorof",["fiil mudhari","fi'il mudhori","kata kerja sekarang"],"Fi'il yang menunjukkan perbuatan pada waktu sekarang atau akan datang dan diawali huruf mudhara'ah, seperti yaktubu, taktubu, aktubu, dan naktubu. Hukum asalnya mu'rab.",["Amtsilah Tashrifiyyah · Bab al-Fi'l al-Mudhari'","Matn al-Bina wa al-Asas · Bab al-Fi'l al-Mudhari'"]],["fi'il amr","Shorof",["fiil amr","kata perintah"],"Fi'il yang menunjukkan tuntutan melakukan perbuatan pada waktu akan datang, seperti uktub dan ijlis. Hukumnya mabni atas sukun atau penggantinya.",["Amtsilah Tashrifiyyah · Bab al-Fi'l al-Amr","Matn al-Bina wa al-Asas · Bab al-Fi'l al-Amr"]],["mashdar","Shorof",["masdar","mashdor"],"Isim yang menunjukkan perbuatan semata tanpa terikat waktu dan menjadi asal turunan fi'il menurut jumhur ulama Bashrah, seperti katb dan jalas. Mashdar tsulatsi mujarrad umumnya sama'i, sedangkan mazid qiyasi mengikuti wazannya.",["Amtsilah Tashrifiyyah · Bab al-Mashdar","Syarah Kailani · Bab al-Mashdar"]],["isim fa'il","Shorof",["isim fail","ism fa'il"],"Isim musytaq yang menunjukkan pelaku perbuatan, seperti katib dari kataba dan mukrim dari akrama. Dari tsulatsi mujarrad wazannya fa'il, dari selainnya mengikuti mudhari' dengan mim dhammah dan kasrah sebelum akhir.",["Amtsilah Tashrifiyyah · Bab Ism al-Fa'il","Syarah Kailani · Bab Ism al-Fa'il"]],["isim maf'ul","Shorof",["isim maful","ism maf'ul"],"Isim musytaq yang menunjukkan yang dikenai perbuatan, seperti maktub dari kataba dan mukram dari akrama. Dari tsulatsi mujarrad wazannya maf'ul, dari selainnya mengikuti mudhari' dengan mim dhammah dan fathah sebelum akhir.",["Amtsilah Tashrifiyyah · Bab Ism al-Maf'ul","Syarah Kailani · Bab Ism al-Maf'ul"]],["isim zaman","Shorof",["ism zaman","isim jaman"],"Isim musytaq yang menunjukkan waktu terjadinya perbuatan, seperti maulid dan majlis. Dari tsulatsi mujarrad wazannya maf'al atau maf'il, dari selainnya seperti isim maf'ulnya.",["Amtsilah Tashrifiyyah · Bab Ism az-Zaman wa al-Makan","Syarah Kailani · Bab Ism az-Zaman wa al-Makan"]],["isim makan","Shorof",["ism makan"],"Isim musytaq yang menunjukkan tempat terjadinya perbuatan, seperti madrasah, masjid, dan maktab. Wazannya mengikuti kaidah isim zaman, dari tsulatsi maf'al atau maf'il dan dari selainnya seperti isim maf'ul.",["Amtsilah Tashrifiyyah · Bab Ism az-Zaman wa al-Makan","Syarah Kailani · Bab Ism az-Zaman wa al-Makan"]],["isim alat","Shorof",["ism alat","isim aalah"],"Isim musytaq yang menunjukkan alat untuk melakukan perbuatan, seperti miftah, miknasah, dan mibrad. Wazan qiyasinya mif'al, mif'alah, dan mif'aal.",["Amtsilah Tashrifiyyah · Bab Ism al-Alah","Syarah Kailani · Bab Ism al-Alah"]],["shifat musyabbahah","Shorof",["sifat musyabbahah","shifah musyabbahah"],"Isim musytaq dari fi'il lazim yang menunjukkan sifat yang menetap pada pemiliknya, seperti hasan, karim, dan 'athshan. Berbeda dengan isim fa'il yang menunjukkan perbuatan yang terjadi dan dapat berubah.",["Amtsilah Tashrifiyyah · Bab ash-Shifah al-Musyabbahah","Syarah Kailani · Bab ash-Shifah al-Musyabbahah"]],["shighah mubalaghah","Shorof",["sigah mubalagah","shighah mubalagah"],"Bentuk isim fa'il yang menunjukkan makna sangat atau banyak melakukan perbuatan, seperti 'allam, shabbur, ghaffur, rahim, dan hadzir. Wazan masyhurnya antara lain fa''al, fa'ul, fa'il, fa'il dengan kasrah 'ain, dan mif'al.",["Amtsilah Tashrifiyyah · Bab Shighah al-Mubalaghah","Syarah Kailani · Bab Shighah al-Mubalaghah"]],["isim tafdhil","Shorof",["isim tafdil","ism tafdhil"],"Isim musytaq berwazan af'al untuk mudzakkar dan fu'la untuk muannats yang menunjukkan perbandingan lebih, seperti akbar dan kubra. Syarat pembentukannya antara lain dari fi'il tsulatsi, mutasharrif, tam, dan dapat diperbandingkan.",["Amtsilah Tashrifiyyah · Bab Ism at-Tafdhil","Syarah Kailani · Bab Ism at-Tafdhil"]],["i'lal","Shorof",["ilal","i'laal"],"Perubahan huruf 'illah dengan qalb, hadzf, atau taskin untuk meringankan pengucapan, seperti qala dari qawala dan ya'idu dari yaw'idu. Kaidahnya dibahas khusus dalam Qawa'id al-I'lal.",["Qawa'id al-I'lal · Bab al-I'lal","Amtsilah Tashrifiyyah · Bab al-I'lal"]],["idgham","Shorof",["idgam","idghaam"],"Memasukkan huruf pertama yang sukun ke huruf kedua yang sejenis atau berdekatan makhrajnya sehingga menjadi satu huruf bertasydid, seperti madda dari madada. Tujuannya meringankan pengucapan.",["Qawa'id al-I'lal · Bab al-Idgham","Amtsilah Tashrifiyyah · Bab al-Idgham"]],["ibdal","Shorof",["ibdaal","penggantian huruf"],"Mengganti satu huruf dengan huruf lain, seperti itta'ada dari iwta'ada yang wawunya diganti ta' lalu diidghamkan. Ibdal lebih umum daripada i'lal karena mencakup huruf shahih juga.",["Qawa'id al-I'lal · Bab al-Ibdal","Amtsilah Tashrifiyyah · Bab al-Ibdal"]],["hadzf","Shorof",["hadzaf","hadzf huruf"],"Membuang satu huruf dari kata karena kaidah shorof atau i'rab, seperti qul dari qawul dan lam yaqul. Hadzf dapat terjadi pada huruf 'illah, hamzah, atau huruf lain sesuai kaidahnya.",["Qawa'id al-I'lal · Bab al-Hadzf","Amtsilah Tashrifiyyah · Bab al-Hadzf"]],["qalb","Shorof",["qolb","qalb huruf"],"Mengubah huruf 'illah menjadi huruf 'illah lain atau hamzah, seperti qala dari qawala dan ba'a dari baya'a. Qalb termasuk salah satu bentuk i'lal.",["Qawa'id al-I'lal · Bab al-Qalb","Amtsilah Tashrifiyyah · Bab al-I'lal"]],["taskin","Shorof",["taskiin","isakan"],"Menyukunkan huruf 'illah yang berharakat untuk meringankan, seperti yaqulu asalnya yaqwulu lalu harakat wawu dipindah ke qaf. Taskin termasuk bentuk i'lal dan sering disertai naql al-harakah.",["Qawa'id al-I'lal · Bab at-Taskin","Amtsilah Tashrifiyyah · Bab al-I'lal"]],["bina fa'ala dan bab-babnya","Shorof",["bina faala","bab fa'ala","enam bab tsulatsi"],"Enam bab fi'il tsulatsi mujarrad berdasarkan harakat 'ain madhi dan mudhari'nya: fa'ala-yaf'ulu, fa'ala-yaf'ilu, fa'ala-yaf'alu, fa'ila-yaf'alu, fa'ula-yaf'ulu, dan fa'ila-yaf'ilu. Contohnya nashara-yanshuru, dharaba-yadhribu, fataha-yaftahu, 'alima-ya'lamu, karuma-yakrumu, dan hasiba-yahsibu.",["Matn al-Bina wa al-Asas · Bab Abwab ats-Tsulatsi al-Mujarrad","Amtsilah Tashrifiyyah · Bab Abwab ats-Tsulatsi al-Mujarrad"]],["wazan af'ala","Shorof",["afala","wazan afala","bab af'ala"],"Wazan tsulatsi mazid satu huruf hamzah di awal, seperti akrama-yukrimu dan akhraja-yukhriju. Makna masyhurnya ta'diyah, menjadikan sesuatu, dan masuk waktu atau tempat.",["Amtsilah Tashrifiyyah · Bab Af'ala","Matn al-Bina wa al-Asas · Bab ats-Tsulatsi al-Mazid bi Harf"]],["wazan fa''ala","Shorof",["faala tasydid","wazan fa'ala bertasydid","bab fa''ala"],"Wazan tsulatsi mazid satu huruf dengan tasydid 'ain fi'il, seperti 'allama-yu'allimu dan karrama-yukarrimu. Makna masyhurnya ta'diyah, taktsir, dan nisbah.",["Amtsilah Tashrifiyyah · Bab Fa''ala","Matn al-Bina wa al-Asas · Bab ats-Tsulatsi al-Mazid bi Harf"]],["wazan faa'ala","Shorof",["faala","wazan faaala","bab faa'ala"],"Wazan tsulatsi mazid satu huruf alif sesudah fa' fi'il, seperti qatala-yuqatilu dan kaataba-yukaatibu dalam arti saling berkirim surat. Makna masyhurnya musyarakah, yaitu perbuatan antara dua pihak.",["Amtsilah Tashrifiyyah · Bab Faa'ala","Matn al-Bina wa al-Asas · Bab ats-Tsulatsi al-Mazid bi Harf"]],["wazan infa'ala","Shorof",["infaala","wazan infaala","bab infa'ala"],"Wazan tsulatsi mazid dua huruf hamzah washal dan nun, seperti inkasara-yankasiru dan infataha-yanfatihu. Maknanya muthawa'ah, yaitu menerima akibat perbuatan, dan fi'ilnya lazim.",["Amtsilah Tashrifiyyah · Bab Infa'ala","Matn al-Bina wa al-Asas · Bab ats-Tsulatsi al-Mazid bi Harfain"]],["wazan ifta'ala","Shorof",["iftaala","wazan iftaala","bab ifta'ala"],"Wazan tsulatsi mazid dua huruf hamzah washal dan ta' sesudah fa' fi'il, seperti ijtama'a-yajtami'u dan iktasaba-yaktasibu. Maknanya antara lain muthawa'ah, ittikhadz, dan ijtihad dalam perbuatan.",["Amtsilah Tashrifiyyah · Bab Ifta'ala","Matn al-Bina wa al-Asas · Bab ats-Tsulatsi al-Mazid bi Harfain"]],["wazan tafa''ala","Shorof",["tafaala tasydid","wazan tafaala bertasydid","bab tafa''ala"],"Wazan tsulatsi mazid dua huruf ta' di awal dan tasydid 'ain fi'il, seperti ta'allama-yata'allamu dan takallama-yatakallamu. Maknanya antara lain muthawa'ah fa''ala, takalluf, dan tadrij.",["Amtsilah Tashrifiyyah · Bab Tafa''ala","Matn al-Bina wa al-Asas · Bab ats-Tsulatsi al-Mazid bi Harfain"]],["wazan tafaa'ala","Shorof",["tafaala","wazan tafaaala","bab tafaa'ala"],"Wazan tsulatsi mazid dua huruf ta' di awal dan alif sesudah fa' fi'il, seperti taqabala-yataqabalu dan tashalaha-yatashalahu. Makna masyhurnya musyarakah antara dua pihak atau lebih dan izhhar sesuatu yang tidak sebenarnya.",["Amtsilah Tashrifiyyah · Bab Tafaa'ala","Matn al-Bina wa al-Asas · Bab ats-Tsulatsi al-Mazid bi Harfain"]],["wazan istaf'ala","Shorof",["istafala","wazan istafala","bab istaf'ala"],"Wazan tsulatsi mazid tiga huruf hamzah washal, sin, dan ta', seperti istaghfara-yastaghfiru dan istakhraja-yastakhriju. Makna masyhurnya thalab, yaitu meminta, serta i'tiqad dan tahawwul.",["Amtsilah Tashrifiyyah · Bab Istaf'ala","Matn al-Bina wa al-Asas · Bab ats-Tsulatsi al-Mazid bi Tsalatsah Ahruf"]],["tanda isim","Nahwu",["tanda-tanda isim","tanda isim dalam nahwu"],"Isim ditandai antara lain menerima tanwin, alif-lam (al-), huruf jar di depannya, dan bisa menjadi mudhaf, seperti kitabun, al-kitabu, dan bi al-kitabi. Tanda yang paling mudah dikenali pemula adalah tanwin dan alif-lam.",["Ajurrumiyyah · Bab al-Kalam","Qathr an-Nada · Bab al-Ism"]],["tanda fi'il","Nahwu",["tanda-tanda fiil","tanda fiil"],"Fi'il ditandai antara lain menerima qad, sin, saufa, dan ta' ta'nits as-sakinah, seperti qad kataba, sayaktubu, saufa yaktubu, dan katabat. Fi'il menunjukkan makna yang terikat dengan waktu.",["Ajurrumiyyah · Bab al-Kalam","Qathr an-Nada · Bab al-Fi'l"]],["ilmu mantiq","Ilmu Mantiq",["mantiq","logika"],"Ilmu alat yang berisi kaidah-kaidah untuk menjaga pikiran dari kesalahan dalam berpikir, baik ketika memahami pengertian maupun ketika menyusun dalil. Karena itu mantiq disebut alat bagi ilmu-ilmu lain, bukan tujuan pada dirinya sendiri.",["As-Sullam al-Munawraq · Muqaddimah","Isaguji · Muqaddimah"]],["tashawwur","Ilmu Mantiq",["tasawur","penggambaran pengertian"],"Menghadirkan gambaran suatu makna di dalam pikiran tanpa menghukumi benar atau salah, misalnya memahami makna kata 'insan' atau 'matahari'. Tashawwur adalah satu dari dua bagian besar ilmu, dan jalan mencapainya adalah definisi (qaul syarih).",["As-Sullam al-Munawraq · Bab Tashawwur dan Tashdiq","Isaguji · Muqaddimah"]],["tashdiq","Ilmu Mantiq",["tasdiq","penghukuman"],"Menghukumi suatu hubungan sebagai benar atau tidak, misalnya menghukumi bahwa 'alam ini berubah'. Tashdiq selalu mengandung tashawwur, dan jalan mencapainya adalah hujjah atau dalil.",["As-Sullam al-Munawraq · Bab Tashawwur dan Tashdiq","Isaguji · Muqaddimah"]],["dalalah","Ilmu Mantiq",["penunjukan makna"],"Keadaan suatu lafazh yang apabila dipahami, pikiran berpindah kepada makna yang ditunjuknya. Dalalah lafazhiyah wadh'iyah terbagi tiga: muthabaqah, tadhamun, dan iltizam.",["As-Sullam al-Munawraq · Bab Dalalah","Isaguji · Bab Dalalah"]],["dalalah muthabaqah","Ilmu Mantiq",["muthabaqah"],"Lafazh menunjuk seluruh makna yang memang diletakkan untuknya. Misalnya lafazh 'insan' menunjuk hewan yang berpikir secara utuh.",["As-Sullam al-Munawraq · Bab Dalalah","Isaguji · Bab Dalalah"]],["dalalah tadhamun","Ilmu Mantiq",["tadhamun","tadhammun"],"Lafazh menunjuk sebagian dari makna utuhnya. Misalnya lafazh 'insan' menunjuk 'hewan' saja atau 'berpikir' saja, karena keduanya bagian dari makna insan.",["As-Sullam al-Munawraq · Bab Dalalah","Isaguji · Bab Dalalah"]],["dalalah iltizam","Ilmu Mantiq",["iltizam"],"Lafazh menunjuk makna lain di luar makna asalnya yang selalu menyertainya. Misalnya lafazh 'insan' menunjuk 'dapat menerima ilmu', karena sifat itu lazim menyertai insan.",["As-Sullam al-Munawraq · Bab Dalalah","Isaguji · Bab Dalalah"]],["lafazh","Ilmu Mantiq",["lafaz","ucapan"],"Suara yang mengandung huruf-huruf yang tersusun dan menunjuk suatu makna. Lafazh terbagi menjadi mufrad, yang bagiannya tidak menunjuk bagian makna, dan murakkab, yang bagiannya menunjuk bagian makna.",["As-Sullam al-Munawraq · Bab Lafazh","Isaguji · Bab Lafazh Mufrad"]],["kulli","Ilmu Mantiq",["universal","umum"],"Makna yang tidak terhalang untuk berlaku bagi banyak individu, misalnya 'insan' berlaku bagi Zaid, Amr, dan selainnya. Lawannya adalah juz'i.",["As-Sullam al-Munawraq · Bab Kulli dan Juz'i","Isaguji · Bab Kulli dan Juz'i"]],["juz'i","Ilmu Mantiq",["juz i","partikular"],"Makna yang terhalang untuk berlaku bagi banyak individu karena menunjuk satu tertentu, misalnya 'Zaid ini'. Lawannya adalah kulli.",["As-Sullam al-Munawraq · Bab Kulli dan Juz'i","Isaguji · Bab Kulli dan Juz'i"]],["kulliyyat khams","Ilmu Mantiq",["al-kulliyyat al-khams","lima kulli"],"Lima macam makna kulli yang menjadi bahan definisi, yaitu jins, nau', fashl, khashshah, dan 'aradh 'am. Kelimanya dibahas sebelum masuk ke bab definisi.",["As-Sullam al-Munawraq · Bab Al-Kulliyyat al-Khams","Isaguji · Bab Al-Kulliyyat al-Khams"]],["jins","Ilmu Mantiq",["genus","jenis umum"],"Kulli yang dikatakan atas banyak individu yang berbeda hakikatnya sebagai jawaban atas pertanyaan 'apa itu'. Misalnya 'hewan' dikatakan atas insan, kuda, dan lainnya; jins yang paling dekat disebut jins qarib dan yang jauh disebut jins ba'id.",["As-Sullam al-Munawraq · Bab Al-Kulliyyat al-Khams","Isaguji · Bab Jins"]],["nau'","Ilmu Mantiq",["nau","spesies"],"Kulli yang dikatakan atas banyak individu yang sama hakikatnya sebagai jawaban atas pertanyaan 'apa itu'. Misalnya 'insan' dikatakan atas Zaid dan Amr yang sama hakikatnya.",["As-Sullam al-Munawraq · Bab Al-Kulliyyat al-Khams","Isaguji · Bab Nau'"]],["fashl","Ilmu Mantiq",["fasl","pembeda hakiki"],"Kulli yang dikatakan atas sesuatu sebagai jawaban atas pertanyaan 'yang mana ia dalam hakikatnya', dan membedakannya dari yang lain dalam jins yang sama. Misalnya 'berpikir (nathiq)' membedakan insan dari hewan lain.",["As-Sullam al-Munawraq · Bab Al-Kulliyyat al-Khams","Isaguji · Bab Fashl"]],["khashshah","Ilmu Mantiq",["khasah","sifat khusus"],"Kulli yang dikatakan atas satu hakikat saja tetapi bukan bagian dari hakikat itu, sebagai jawaban atas pertanyaan 'yang mana ia dalam sifatnya'. Misalnya 'dapat tertawa' bagi insan dan 'dapat meringkik' bagi kuda.",["As-Sullam al-Munawraq · Bab Al-Kulliyyat al-Khams","Isaguji · Bab Khashshah"]],["'aradh 'am","Ilmu Mantiq",["aradh am","sifat umum"],"Kulli yang dikatakan atas satu hakikat dan juga hakikat lain, dan bukan bagian dari hakikat itu. Misalnya 'berjalan' dikatakan atas insan dan hewan lain.",["As-Sullam al-Munawraq · Bab Al-Kulliyyat al-Khams","Isaguji · Bab 'Aradh 'Am"]],["had","Ilmu Mantiq",["hadd definisi","definisi hakiki"],"Qaul syarih yang tersusun dari jins dan fashl sehingga menjelaskan hakikat sesuatu. Had yang sempurna disebut had tamm dan yang kurang disebut had naqish.",["As-Sullam al-Munawraq · Bab Had dan Rasm","Isaguji · Bab Had"]],["had tamm","Ilmu Mantiq",["definisi sempurna"],"Definisi yang tersusun dari jins qarib dan fashl qarib, misalnya 'insan adalah hewan yang berpikir'. Ini definisi yang paling sempurna karena menyebut seluruh bagian hakikat.",["As-Sullam al-Munawraq · Bab Had dan Rasm","Isaguji · Bab Had"]],["had naqish","Ilmu Mantiq",["definisi kurang"],"Definisi yang tersusun dari jins ba'id dan fashl qarib, atau dari fashl saja, misalnya 'insan adalah makhluk yang berpikir'. Ia menjelaskan hakikat tetapi tidak menyebut jins terdekatnya.",["As-Sullam al-Munawraq · Bab Had dan Rasm","Isaguji · Bab Had"]],["rasm","Ilmu Mantiq",["deskripsi","definisi sifat"],"Qaul syarih yang tersusun dari sifat-sifat khusus ('aradh) sehingga membedakan sesuatu dari selainnya, tanpa menjelaskan hakikatnya. Rasm yang sempurna disebut rasm tamm dan yang kurang disebut rasm naqish.",["As-Sullam al-Munawraq · Bab Had dan Rasm","Isaguji · Bab Rasm"]],["rasm tamm","Ilmu Mantiq",["deskripsi sempurna"],"Definisi yang tersusun dari jins qarib dan khashshah, misalnya 'insan adalah hewan yang dapat tertawa'. Ia membedakan secara sempurna tetapi tidak menyebut fashl hakikinya.",["As-Sullam al-Munawraq · Bab Had dan Rasm","Isaguji · Bab Rasm"]],["rasm naqish","Ilmu Mantiq",["deskripsi kurang"],"Definisi yang tersusun dari jins ba'id dan khashshah, atau dari khashshah saja, misalnya 'insan adalah makhluk yang dapat tertawa'. Ia membedakan sesuatu dari selainnya secara tidak sempurna.",["As-Sullam al-Munawraq · Bab Had dan Rasm","Isaguji · Bab Rasm"]],["mu'arraf","Ilmu Mantiq",["muarraf","yang didefinisikan"],"Sesuatu yang dijelaskan pengertiannya dengan qaul syarih, baik berupa had maupun rasm. Misalnya 'insan' adalah mu'arraf ketika dijelaskan sebagai hewan yang berpikir.",["As-Sullam al-Munawraq · Bab Had dan Rasm","Idhah al-Mubham · Bab Had dan Rasm"]],["qaul syarih","Ilmu Mantiq",["qaul sarih","penjelas pengertian"],"Ucapan yang menjelaskan pengertian suatu mu'arraf dan membedakannya dari selainnya, mencakup had dan rasm. Inilah jalan untuk memperoleh tashawwur yang belum diketahui dari tashawwur yang sudah diketahui.",["As-Sullam al-Munawraq · Bab Had dan Rasm","Isaguji · Bab Had dan Rasm"]],["qadhiyah","Ilmu Mantiq",["qadiyah","proposisi"],"Ucapan yang mengandung penghukuman sehingga penuturnya dapat dikatakan benar atau dusta padanya. Qadhiyah terbagi menjadi hamliyah dan syarthiyah.",["As-Sullam al-Munawraq · Bab Qadhiyah","Isaguji · Bab Qadhiyah"]],["qadhiyah hamliyah","Ilmu Mantiq",["hamliyah"],"Qadhiyah yang menghukumi tetapnya suatu makna bagi makna lain atau ternafikkannya darinya, misalnya 'Zaid berdiri' atau 'Zaid tidak berdiri'. Bagian-bagiannya adalah maudhu', mahmul, dan nisbah atau rabithah.",["As-Sullam al-Munawraq · Bab Qadhiyah Hamliyah","Isaguji · Bab Qadhiyah Hamliyah"]],["qadhiyah syarthiyah","Ilmu Mantiq",["syarthiyah","proposisi bersyarat"],"Qadhiyah yang tersusun dari dua qadhiyah yang dihubungkan dengan alat syarat atau alat pemisah, misalnya 'jika matahari terbit maka siang ada'. Ia terbagi menjadi syarthi muttashil dan syarthi munfashil.",["As-Sullam al-Munawraq · Bab Qadhiyah Syarthiyah","Isaguji · Bab Qadhiyah Syarthiyah"]],["maudhu'","Ilmu Mantiq",["maudu","subjek proposisi"],"Bagian pertama qadhiyah hamliyah, yaitu yang dihukumi atasnya, misalnya 'Zaid' dalam 'Zaid berdiri'. Dalam qiyas, maudhu' natijah disebut hadd ashghar.",["As-Sullam al-Munawraq · Bab Qadhiyah Hamliyah","Isaguji · Bab Qadhiyah Hamliyah"]],["mahmul","Ilmu Mantiq",["predikat proposisi"],"Bagian kedua qadhiyah hamliyah, yaitu yang dihukumkan atas maudhu', misalnya 'berdiri' dalam 'Zaid berdiri'. Dalam qiyas, mahmul natijah disebut hadd akbar.",["As-Sullam al-Munawraq · Bab Qadhiyah Hamliyah","Isaguji · Bab Qadhiyah Hamliyah"]],["muqaddam","Ilmu Mantiq",["anteseden"],"Bagian pertama qadhiyah syarthiyah yang menjadi syarat atau yang mendahului, misalnya 'matahari terbit' dalam 'jika matahari terbit maka siang ada'. Lawannya dalam susunan itu adalah tali.",["As-Sullam al-Munawraq · Bab Qadhiyah Syarthiyah","Isaguji · Bab Qadhiyah Syarthiyah"]],["tali","Ilmu Mantiq",["konsekuen"],"Bagian kedua qadhiyah syarthiyah yang mengikuti muqaddam, misalnya 'siang ada' dalam 'jika matahari terbit maka siang ada'. Disebut tali karena ia mengikuti muqaddam.",["As-Sullam al-Munawraq · Bab Qadhiyah Syarthiyah","Isaguji · Bab Qadhiyah Syarthiyah"]],["mujibah","Ilmu Mantiq",["afirmatif","itsbat"],"Qadhiyah yang menghukumi tetapnya mahmul bagi maudhu', misalnya 'setiap insan adalah hewan'. Lawannya adalah salibah.",["As-Sullam al-Munawraq · Bab Qadhiyah Hamliyah","Isaguji · Bab Qadhiyah Hamliyah"]],["salibah","Ilmu Mantiq",["negatif","nafi"],"Qadhiyah yang menghukumi ternafikkannya mahmul dari maudhu', misalnya 'tidak ada satu pun batu yang berpikir'. Lawannya adalah mujibah.",["As-Sullam al-Munawraq · Bab Qadhiyah Hamliyah","Isaguji · Bab Qadhiyah Hamliyah"]],["kulliyah","Ilmu Mantiq",["universal proposisi"],"Qadhiyah yang hukumnya berlaku atas seluruh individu maudhu', ditandai lafazh seperti 'setiap' atau 'tidak ada satu pun'. Misalnya 'setiap insan adalah hewan'.",["As-Sullam al-Munawraq · Bab Qadhiyah Hamliyah","Isaguji · Bab Qadhiyah Hamliyah"]],["juz'iyyah","Ilmu Mantiq",["juz iyyah","partikular proposisi"],"Qadhiyah yang hukumnya berlaku atas sebagian individu maudhu', ditandai lafazh seperti 'sebagian'. Misalnya 'sebagian hewan adalah insan'.",["As-Sullam al-Munawraq · Bab Qadhiyah Hamliyah","Isaguji · Bab Qadhiyah Hamliyah"]],["tanaqudh","Ilmu Mantiq",["tanaqud","kontradiksi"],"Berbedanya dua qadhiyah dalam ijab dan salb sedemikian rupa sehingga yang satu benar dan yang lain dusta, misalnya 'setiap insan adalah hewan' dan 'sebagian insan bukan hewan'. Keduanya harus bersatu dalam maudhu', mahmul, waktu, tempat, dan syarat-syarat lainnya.",["As-Sullam al-Munawraq · Bab Tanaqudh","Isaguji · Bab Tanaqudh"]],["'aks mustawi","Ilmu Mantiq",["aks mustawi","konversi"],"Menjadikan maudhu' sebagai mahmul dan mahmul sebagai maudhu' dengan tetap menjaga kebenaran dan kualitas ijab atau salbnya. Misalnya 'tidak ada satu pun insan yang batu' ber-'aks menjadi 'tidak ada satu pun batu yang insan'.",["As-Sullam al-Munawraq · Bab 'Aks Mustawi","Isaguji · Bab 'Aks Mustawi"]],["hujjah","Ilmu Mantiq",["dalil mantiq","argumentasi"],"Susunan yang tersusun dari qadhiyah-qadhiyah yang diketahui untuk mencapai tashdiq yang belum diketahui. Hujjah terbagi tiga: qiyas, istiqra', dan tamtsil.",["As-Sullam al-Munawraq · Bab Hujjah","Isaguji · Bab Qiyas"]],["qiyas mantiq","Ilmu Mantiq",["qiyas mantiq","silogisme","qiyas"],"Ucapan yang tersusun dari qadhiyah-qadhiyah yang apabila diterima, dengan sendirinya melahirkan qadhiyah lain, misalnya 'alam berubah, setiap yang berubah baru, maka alam baru'. Qiyas mantiq berbeda dari qiyas ushul fiqih yang menyamakan cabang dengan asal karena kesamaan 'illat hukum.",["As-Sullam al-Munawraq · Bab Qiyas","Isaguji · Bab Qiyas"]],["qiyas iqtirani","Ilmu Mantiq",["iqtirani"],"Qiyas yang natijahnya atau kebalikan natijahnya tidak disebutkan secara jelas di dalam premis-premisnya. Contohnya 'setiap insan adalah hewan, setiap hewan adalah jisim, maka setiap insan adalah jisim'.",["As-Sullam al-Munawraq · Bab Qiyas Iqtirani","Isaguji · Bab Qiyas Iqtirani"]],["qiyas istitsna'i","Ilmu Mantiq",["istitsnai","qiyas pengecualian"],"Qiyas yang natijahnya atau kebalikan natijahnya disebutkan secara jelas di dalam premisnya, dengan memakai alat istitsna' seperti 'tetapi'. Contohnya 'jika matahari terbit maka siang ada, tetapi matahari terbit, maka siang ada'.",["As-Sullam al-Munawraq · Bab Qiyas Istitsna'i","Isaguji · Bab Qiyas Istitsna'i"]],["hadd awsath","Ilmu Mantiq",["hadd ausath","term tengah"],"Term yang berulang pada kedua premis qiyas iqtirani dan menghubungkan hadd ashghar dengan hadd akbar, lalu hilang pada natijah. Misalnya 'hewan' dalam 'setiap insan hewan, setiap hewan jisim, maka setiap insan jisim'.",["As-Sullam al-Munawraq · Bab Qiyas Iqtirani","Isaguji · Bab Qiyas Iqtirani"]],["hadd akbar","Ilmu Mantiq",["term mayor"],"Mahmul pada natijah qiyas, dan premis yang memuatnya disebut muqaddimah kubra. Misalnya 'jisim' dalam natijah 'setiap insan adalah jisim'.",["As-Sullam al-Munawraq · Bab Qiyas Iqtirani","Isaguji · Bab Qiyas Iqtirani"]],["hadd ashghar","Ilmu Mantiq",["hadd asghar","term minor"],"Maudhu' pada natijah qiyas, dan premis yang memuatnya disebut muqaddimah shughra. Misalnya 'insan' dalam natijah 'setiap insan adalah jisim'.",["As-Sullam al-Munawraq · Bab Qiyas Iqtirani","Isaguji · Bab Qiyas Iqtirani"]],["muqaddimah kubra","Ilmu Mantiq",["premis mayor"],"Premis qiyas yang memuat hadd akbar. Misalnya 'setiap hewan adalah jisim' dalam qiyas yang natijahnya 'setiap insan adalah jisim'.",["As-Sullam al-Munawraq · Bab Qiyas Iqtirani","Isaguji · Bab Qiyas Iqtirani"]],["muqaddimah shughra","Ilmu Mantiq",["muqaddimah sughra","premis minor"],"Premis qiyas yang memuat hadd ashghar. Misalnya 'setiap insan adalah hewan' dalam qiyas yang natijahnya 'setiap insan adalah jisim'.",["As-Sullam al-Munawraq · Bab Qiyas Iqtirani","Isaguji · Bab Qiyas Iqtirani"]],["natijah","Ilmu Mantiq",["natijah qiyas","kesimpulan"],"Qadhiyah baru yang lahir dari dua premis qiyas yang diterima. Misalnya 'alam ini baru' lahir dari 'alam berubah' dan 'setiap yang berubah adalah baru'.",["As-Sullam al-Munawraq · Bab Qiyas","Isaguji · Bab Qiyas"]],["syakl","Ilmu Mantiq",["syakal","figur qiyas"],"Bentuk qiyas iqtirani dilihat dari kedudukan hadd awsath pada kedua premisnya, dan bentuknya ada empat. Syakl pertama, misalnya, hadd awsathnya menjadi mahmul pada shughra dan maudhu' pada kubra.",["As-Sullam al-Munawraq · Bab Asykal Qiyas","Isaguji · Bab Asykal Qiyas"]],["dharb","Ilmu Mantiq",["darb","modus qiyas"],"Bentuk qiyas dilihat dari kulliyah atau juz'iyyah dan ijab atau salb kedua premisnya di dalam satu syakl. Tidak semua dharb menghasilkan natijah; yang menghasilkan disebut dharb muntij.",["As-Sullam al-Munawraq · Bab Asykal Qiyas","Isaguji · Bab Asykal Qiyas"]],["istiqra'","Ilmu Mantiq",["istiqra","induksi"],"Menghukumi kulli berdasarkan hukum yang ditemukan pada individu-individunya. Jika seluruh individu diteliti disebut istiqra' tamm dan memberi yaqin, jika sebagian saja disebut istiqra' naqish dan memberi zhann.",["As-Sullam al-Munawraq · Bab Istiqra'","Isaguji · Bab Istiqra'"]],["tamtsil","Ilmu Mantiq",["tamsil","analogi mantiq"],"Menghukumi satu juz'i dengan hukum juz'i lain karena ada makna bersama di antara keduanya, misalnya menghukumi alam baru karena disamakan dengan rumah yang tersusun. Tamtsil hanya memberi zhann, tidak memberi yaqin.",["As-Sullam al-Munawraq · Bab Tamtsil","Isaguji · Bab Tamtsil"]],["burhan","Ilmu Mantiq",["demonstrasi","dalil yaqin"],"Qiyas yang tersusun dari premis-premis yang yaqin sehingga menghasilkan natijah yang yaqin. Burhan adalah hujjah yang paling kuat di antara shina'at khams.",["As-Sullam al-Munawraq · Bab Burhan","Isaguji · Bab Burhan"]],["burhan limmi","Ilmu Mantiq",["limmi"],"Burhan yang hadd awsathnya adalah sebab adanya hukum pada kenyataan dan sebab kita mengetahuinya, sehingga berjalan dari sebab kepada akibat. Misalnya 'benda ini terbakar karena terkena api, dan setiap yang terkena api terbakar'.",["As-Sullam al-Munawraq · Bab Burhan","Idhah al-Mubham · Bab Burhan"]],["burhan inni","Ilmu Mantiq",["inni"],"Burhan yang hadd awsathnya hanya menjadi sebab kita mengetahui hukum, bukan sebab adanya hukum itu pada kenyataan, sehingga berjalan dari akibat kepada sebab. Misalnya mengetahui adanya api dari adanya asap.",["As-Sullam al-Munawraq · Bab Burhan","Idhah al-Mubham · Bab Burhan"]],["jadal","Ilmu Mantiq",["dialektika"],"Qiyas yang tersusun dari premis-premis masyhurah atau yang diterima lawan bicara, untuk mengalahkan lawan dalam perdebatan. Natijahnya tidak mencapai yaqin seperti burhan.",["As-Sullam al-Munawraq · Bab Shina'at Khams","Isaguji · Bab Shina'at Khams"]],["khathabah","Ilmu Mantiq",["khatabah","retorika"],"Qiyas yang tersusun dari premis-premis yang diterima orang banyak atau yang disangka kuat, untuk meyakinkan pendengar dalam hal yang bermanfaat bagi mereka. Hasilnya berupa zhann yang menenangkan jiwa.",["As-Sullam al-Munawraq · Bab Shina'at Khams","Isaguji · Bab Shina'at Khams"]],["syi'r","Ilmu Mantiq",["syir","puisi mantiq"],"Qiyas yang tersusun dari premis-premis khayali yang menggerakkan jiwa untuk senang atau benci terhadap sesuatu, walaupun tidak benar. Tujuannya mempengaruhi perasaan, bukan membuktikan kebenaran.",["As-Sullam al-Munawraq · Bab Shina'at Khams","Isaguji · Bab Shina'at Khams"]],["mughalathah","Ilmu Mantiq",["mugalatah","sofisme"],"Qiyas yang tersusun dari premis-premis yang tampak benar padahal dusta, atau yang menyerupai premis masyhurah, sehingga menyesatkan pikiran. Ia adalah shina'ah kelima dan paling rendah di antara shina'at khams.",["As-Sullam al-Munawraq · Bab Shina'at Khams","Isaguji · Bab Shina'at Khams"]],["yaqin","Ilmu Mantiq",["keyakinan pasti"],"Menghukumi sesuatu dengan pasti sesuai kenyataan dan tidak mungkin sebaliknya. Yaqin diperoleh dari premis-premis dharuriyah dan dari burhan yang tersusun darinya.",["As-Sullam al-Munawraq · Bab Burhan","Idhah al-Mubham · Bab Burhan"]],["zhann","Ilmu Mantiq",["zann","dugaan kuat"],"Menghukumi sesuatu dengan condong kuat kepada satu pihak, tetapi masih mungkin sebaliknya. Zhann diperoleh antara lain dari istiqra' naqish dan tamtsil.",["As-Sullam al-Munawraq · Bab Istiqra' dan Tamtsil","Idhah al-Mubham · Bab Hujjah"]],["wahm","Ilmu Mantiq",["dugaan lemah"],"Menghukumi sesuatu dengan condong kepada pihak yang lemah, yaitu kebalikan dari zhann. Wahm tidak dijadikan pegangan dalam menyusun hujjah yang benar.",["As-Sullam al-Munawraq · Bab Burhan","Idhah al-Mubham · Bab Burhan"]],["syakk","Ilmu Mantiq",["syak","ragu-ragu"],"Berhentinya pikiran di antara dua pihak tanpa condong kepada salah satunya. Syakk berbeda dari zhann yang condong kuat dan wahm yang condong lemah.",["As-Sullam al-Munawraq · Bab Burhan","Idhah al-Mubham · Bab Burhan"]],["dharuri","Ilmu Mantiq",["daruri","badihi"],"Pengetahuan yang diperoleh tanpa perlu berpikir dan menyusun dalil, misalnya mengetahui bahwa satu adalah setengah dari dua. Lawannya adalah nazhari.",["As-Sullam al-Munawraq · Bab Tashawwur dan Tashdiq","Isaguji · Muqaddimah"]],["nazhari","Ilmu Mantiq",["nazari","kasbi"],"Pengetahuan yang diperoleh dengan berpikir, yaitu menyusun yang sudah diketahui untuk mencapai yang belum diketahui. Lawannya adalah dharuri.",["As-Sullam al-Munawraq · Bab Tashawwur dan Tashdiq","Isaguji · Muqaddimah"]],["muqaddimah","Ilmu Mantiq",["premis","muqaddimah qiyas"],"Qadhiyah yang menjadi bagian dari qiyas atau hujjah dan menjadi dasar lahirnya natijah. Dalam qiyas iqtirani ada dua muqaddimah, yaitu shughra dan kubra.",["As-Sullam al-Munawraq · Bab Qiyas","Isaguji · Bab Qiyas"]],["syarthi muttashil","Ilmu Mantiq",["muttashil","syarat bersambung"],"Qadhiyah syarthiyah yang menghukumi adanya hubungan keharusan antara muqaddam dan tali, misalnya 'jika matahari terbit maka siang ada'. Lawannya adalah syarthi munfashil.",["As-Sullam al-Munawraq · Bab Qadhiyah Syarthiyah","Isaguji · Bab Qadhiyah Syarthiyah"]],["syarthi munfashil","Ilmu Mantiq",["munfashil","syarat terpisah"],"Qadhiyah syarthiyah yang menghukumi adanya pertentangan atau pilihan antara dua bagian, misalnya 'bilangan ini genap atau ganjil'. Ia dapat berupa mani'at al-jam', mani'at al-khuluww, atau keduanya sekaligus.",["As-Sullam al-Munawraq · Bab Qadhiyah Syarthiyah","Isaguji · Bab Qadhiyah Syarthiyah"]]];
const TJ_EXAMPLES=['najis','wudhu','zakat','puasa','shalat','tayamum','haid','riba'];
const TJ_STOP=new Set(('apa apakah bagaimana kenapa mengapa siapa kapan dimana bolehkah boleh '+
 'sahkah sah hukum hukumnya menurut islam agama saya aku kami kita dia ia orang seseorang '+
 'ketika saat lalu kemudian dan atau yang di ke dari untuk dengan tanpa pada dalam itu ini '+
 'tersebut ada adalah jika kalau bila haruskah tidakkah tentang tolong jelaskan ceritakan '+
 'maksud arti artinya pengertian definisi contoh kasus pertanyaan jawaban rujukan kitab '+
 'ustadz ustad kyai pak bu kak bang mohon minta ingin mau pengen').split(' '));
const TJ_SYN={sholat:'shalat',solat:'shalat',salat:'shalat',wudu:'wudhu',berwudhu:'wudhu',
 wudlhu:'wudhu',tayamum:'tayamum',tayammum:'tayamum',dzuhur:'zhuhur',zuhur:'zhuhur',
 ashar:'ashar',asar:'ashar',magrib:'maghrib',isya:'isya',subuh:'subuh',jumat:"jumat",
 jumah:'jumat',ramadan:'ramadhan',romadhon:'ramadhan',puasa:'puasa',sawm:'puasa',
 zakah:'zakat',fitrah:'fitrah',najis:'najis',kencing:'kencing',pipis:'kencing',
 istri:'istri',isteri:'istri',suami:'suami',sentuh:'sentuh',bersentuhan:'sentuh',
 menyentuh:'sentuh',sentuhan:'sentuh',kulit:'kulit',ragu:'ragu',keraguan:'ragu',
 lupa:'lupa',lupaa:'lupa',makan:'makan',minum:'minum',batal:'batal',membatalkan:'batal',
 batalkan:'batal',batalkah:'batal',uang:'uang',tunai:'uang',beras:'beras',
 bayi:'bayi',anak:'anak',tasyahud:'tasyahud',tahiyat:'tasyahud',tahiyyat:'tasyahud',
 awal:'awal',bangun:'bangun',tidur:'tidur',adab:'adab',harakat:'harakat',
 fathah:'fathah',kasrah:'kasrah',dhammah:'dhammah',sukun:'sukun',inna:'inna',
 ilmi:'ilma',ilmu:'ilmu',kepala:'kepala',usap:'usap',mengusap:'usap',diusap:'usap'};
function tjStem(t){
 if(TJ_SYN[t])return TJ_SYN[t];
 let x=t.replace(/(nya|lah|kah|ku|mu)$/,'');
 if(x.length>=6)x=x.replace(/^(ber|ter|mem|men|meng|meny|me|di|ke|se|pe)/,'');
 if(x.length>=6)x=x.replace(/(kan|an|i)$/,'');
 return TJ_SYN[x]||x;}
function tjTokens(s){
 return String(s||'').toLowerCase().replace(/[’']/g,"'")
  .replace(/[^a-z0-9'\u0600-\u06ff\s-]/g,' ')
  .split(/[\s-]+/).filter(t=>t.length>2&&!TJ_STOP.has(t))
  .map(tjStem).filter(t=>t.length>2&&!TJ_STOP.has(t));}
function tjScoreKasus(qtoks,k){
 const qset=new Set(qtoks);
 const inQ=new Set(tjTokens(k[1])),inCat=new Set(tjTokens(k[0])),
  inA=new Set(tjTokens(k[2])),
  inR=new Set(tjTokens(k[3].map(r=>r.kitab+' '+r.bab).join(' ')));
 let score=0,hit=0,hitQ=0;
 qset.forEach(t=>{
  let s=0;
  if(inQ.has(t)){s+=3;hitQ++;}
  if(inCat.has(t))s+=2;
  if(inA.has(t))s+=1;
  if(inR.has(t))s+=1;
  if(s)hit++;
  score+=s;});
 // frasa dua kata berurutan yang sama dengan pertanyaan kasus: bonus kuat
 for(let i=0;i+1<qtoks.length;i++){
  const ph=qtoks[i]+' '+qtoks[i+1];
  if(tjTokens(k[1]).join(' ').includes(ph))score+=6;
  else if(tjTokens(k[2]).join(' ').includes(ph))score+=3;}
 const cov=qset.size?hit/qset.size:0;
 return {score,cov,hit,hitQ};}
function tjRankKasus(qtoks){
 return loadKasus().kasus.map((k,i)=>({k,i,...tjScoreKasus(qtoks,k)}))
  .filter(x=>x.score>0)
  .sort((a,b)=>(b.cov-a.cov)||(b.score-a.score));}
function tjRankQuiz(qtoks){
 // Bank soal hanya dimuat bila kasus tidak menjawab, agar tetap ringan.
 const qset=new Set(qtoks);let best=null;
 if(!BANK){loadBank();return null;}
 BANK.soal.forEach(q=>{
  const toks=tjTokens(q[2]);let hit=0;
  qset.forEach(t=>{if(toks.includes(t))hit++;});
  const cov=qset.size?hit/qset.size:0;
  if(((hit>=3&&cov>=0.75)||(hit>=2&&cov===1))&&(!best||cov>best.cov||(cov===best.cov&&hit>best.hit)))
   best={q,hit,cov};});
 return best;}

function tjNorm(s){
 return String(s||'').toLowerCase().replace(/[’‘]/g,"'")
  .replace(/[?.!,;:()"«»]/g,' ').replace(/\s+/g,' ').trim();}
function tjDefMatch(candidate){
 const cand=tjNorm(candidate)
  .replace(/\s+(dalam islam|menurut islam|menurut syariat|secara syariat|itu|tersebut)$/,'')
  .trim();
 if(!cand)return null;
 let best=null;
 TJ_DEFS.forEach(d=>{
  const names=[d[0]].concat(d[2]||[]);
  names.forEach(n=>{
   const name=tjNorm(n);let score=0;
   if(cand===name)score=1000+name.length;
   else if(cand.startsWith(name+' '))score=700+name.length;
   else if((' '+cand+' ').includes(' '+name+' '))score=500+name.length;
   // petunjuk kategori dalam pertanyaan, mis. "hal dalam tasawuf"
   const catN=tjNorm(d[1]);if(score&&(cand.includes(catN)||cand.split(' ').includes(catN.split(' ').pop())))score+=300;
   if(score&&(!best||score>best.score))best={def:d,score,name};});});
 return best?best.def:null;}
function tjDefIntent(question){
 const q=tjNorm(question);
 let m=q.match(/^(?:apa itu|apa arti(?:nya)?|apa pengertian|apa definisi|apa maksud(?:nya)?|pengertian|definisi|arti|maksud|jelaskan pengertian|sebutkan pengertian|terangkan pengertian|jelaskan arti|apa yang dimaksud dengan|yang dimaksud dengan|dimaksud dengan)\s+(.+)$/);
 if(m)return {intent:true,candidate:m[1],def:tjDefMatch(m[1])};
 m=q.match(/^(.+?)\s+(?:itu apa|artinya apa|pengertiannya apa|maksudnya apa|definisinya apa)$/);
 if(m)return {intent:true,candidate:m[1],def:tjDefMatch(m[1])};
 m=q.match(/^apa saja\s+(.+)$/);
 if(m){const cand=m[1].replace(/^tanda-tanda\s+/,'tanda ');
  const d=tjDefMatch(cand);
  if(d&&[d[0]].concat(d[2]||[]).some(n=>tjNorm(n)===tjNorm(cand)))
   return {intent:true,candidate:cand,def:d};}
 // "apa najis" / sekadar menyebut istilah persis: minta pengertian.
 m=q.match(/^apa\s+(.+)$/);
 if(m&&!/^(saja|hukum|tanda|adab|dalil|syarat|rukun|sebab|akibat|perbedaan|contoh)\b/.test(m[1])){
  const d=tjDefMatch(m[1]);
  if(d&&tjNorm(m[1]).split(' ').length<=5)return {intent:true,candidate:m[1],def:d};}
 if(q.split(' ').length<=4){
  const d=tjDefMatch(q);
  if(d&&[d[0]].concat(d[2]||[]).some(n=>tjNorm(n)===q))
   return {intent:true,candidate:q,def:d};}
 return {intent:false,candidate:'',def:null};}
const TJ_ANCHOR={
 'Wudhu & Bersuci':['wudhu','tayamum','mandi','junub','haid','air','usap','basuh','sentuh','tidur','kemaluan','perban','kaus','kaki','kepala','wajah'],
 'Shalat':['shalat','rakaat','tasyahud','fatihah','imam','makmum','jamaah','qunut','witir','tarawih','jumat','kiblat','ruku','sujud','khutbah','khatib','musafir','qashar','jamak','mukena','rambut'],
 'Puasa':['puasa','ramadhan','muntah','suntik','inhaler','qadha','fidyah','hamil','menyusui','ludah','berenang','niat','junub'],
 'Zakat':['zakat','nisab','fitrah','emas','tabungan','dagangan','sawah','panen','gaji','utang','perhiasan','beras','uang'],
 'Najis':['najis','kencing','anjing','darah','muntah','bangkai','alkohol','parfum','suci','kotoran','cicak','sajadah'],
 'Adab & Akhlak':['adab','bangun','tidur','makan','masjid','riya','tamu','musibah','ilmu','santri','berbakti','wafat','gelisah'],
 'Nahwu & Shorof':['irab','harakat','fathah','kasrah','sukun','inna','kana','tashrif','wazan','isim','fiil','kata','akhiran','mudhari','masjidun','qala','kataba']};
let tjVocabCache=null;
function tjVocab(){
 if(tjVocabCache)return tjVocabCache;
 const v=new Set();
 loadKasus().kasus.forEach(k=>{
  tjTokens(k[0]+' '+k[1]+' '+k[2]+' '+k[3].map(r=>r.kitab+' '+r.bab).join(' '))
   .forEach(t=>v.add(t));});
 TJ_DEFS.forEach(d=>tjTokens(d[0]+' '+(d[2]||[]).join(' ')).forEach(t=>v.add(t)));
 tjVocabCache=v;return v;}
function tjKasusLayak(top,second,qtoks){
 // Kata inti pertanyaan harus benar-benar dibahas kasusnya: kecocokan
 // lemah tidak boleh tampil sebagai jawaban utama.
 if(!top||top.hitQ<1)return false;
 // Jangkar topik kategori harus disebut pertanyaan, mis. kasus Najis
 // tidak boleh menjawab pertanyaan shalat hanya karena sama-sama
 // menyebut "anak kecil".
 const anchor=TJ_ANCHOR[top.k[0]]||[];
 if(anchor.length&&!qtoks.some(t=>anchor.includes(t)))return false;
 // Kata khas yang tidak ada di seluruh koleksi (mis. "pesawat",
 // "menggendong") berarti rincian pertanyaan belum dibahas; jangan
 // jadikan kasus terdekat sebagai jawaban utama kecuali kecocokannya
 // sangat kuat.
 const vocab=tjVocab();
 const asing=[...new Set(qtoks)].filter(t=>t.length>=5&&!vocab.has(t));
 if(asing.length&&top.hit<5)return false;
 const qn=new Set(qtoks).size;
 const kuat=(top.hit>=2&&top.cov>=0.6&&top.score>=6)||
  (top.hit>=4&&top.cov>=0.34&&top.score>=14)||
  (qn===1&&top.hit===1);
 if(!kuat)return false;
 // Dua kasus sama kuat pada pertanyaan pendek = ambigu, jangan menebak.
 if(second&&qn<=5&&top.cov<0.75&&second.cov>=top.cov-0.01&&
    second.score>=top.score-1&&second.hitQ>=1)return false;
 return true;}

// Jawaban langsung untuk pertanyaan yang paling sering dicari (syarat/rukun/cara).
// Isi ringkas mazhab Syafi'i dari kitab klasik Ahlussunnah, tanpa pengarang Wahabi.
const TJ_DIRECT=[
 ['fardhu wudhu','Fardhu Wudhu','Fiqih',
  'Fardhu wudhu menurut mazhab Syafi\u2019i ada enam: (1) niat, (2) membasuh wajah, (3) membasuh kedua tangan sampai siku, (4) mengusap sebagian kepala, (5) membasuh kedua kaki sampai mata kaki, dan (6) tertib berurutan.',
  ['Safinatun Najah \u00b7 Bab Wudhu','Fathul Qarib \u00b7 Kitab Thaharah']],
 ['rukun wudhu','Fardhu Wudhu','Fiqih',
  'Fardhu wudhu menurut mazhab Syafi\u2019i ada enam: (1) niat, (2) membasuh wajah, (3) membasuh kedua tangan sampai siku, (4) mengusap sebagian kepala, (5) membasuh kedua kaki sampai mata kaki, dan (6) tertib berurutan.',
  ['Safinatun Najah \u00b7 Bab Wudhu','Fathul Qarib \u00b7 Kitab Thaharah']],
 ['syarat wudhu','Syarat Wudhu','Fiqih',
  'Syarat sah wudhu antara lain: Islam, mumayyiz, suci dari haid dan nifas, memakai air yang suci dan menyucikan, tidak ada penghalang air sampai ke kulit seperti cat atau lilin, dan mengetahui fardhu-fardhunya.',
  ['Safinatun Najah \u00b7 Bab Wudhu','Fathul Qarib \u00b7 Kitab Thaharah']],
 ['cara wudhu','Cara Wudhu','Fiqih',
  'Caranya: niat dalam hati saat membasuh wajah, membasuh wajah, membasuh kedua tangan sampai siku, mengusap sebagian kepala, lalu membasuh kedua kaki sampai mata kaki, semuanya berurutan (tertib). Membaca basmalah, berkumur, dan mengusap telinga termasuk sunnah wudhu.',
  ['Safinatun Najah \u00b7 Bab Wudhu','Fathul Qarib \u00b7 Kitab Thaharah']],
 ['pembatal wudhu','Pembatal Wudhu','Fiqih',
  'Yang membatalkan wudhu menurut mazhab Syafi\u2019i: (1) keluar sesuatu dari qubul atau dubur, (2) hilang akal karena tidur nyenyak, pingsan, atau mabuk, (3) bersentuhan kulit laki-laki dan perempuan bukan mahram tanpa penghalang, dan (4) menyentuh kemaluan dengan telapak tangan tanpa penghalang.',
  ['Safinatun Najah \u00b7 Bab Pembatal Wudhu','Fathul Qarib \u00b7 Kitab Thaharah']],
 ['yang membatalkan wudhu','Pembatal Wudhu','Fiqih',
  'Yang membatalkan wudhu menurut mazhab Syafi\u2019i: (1) keluar sesuatu dari qubul atau dubur, (2) hilang akal karena tidur nyenyak, pingsan, atau mabuk, (3) bersentuhan kulit laki-laki dan perempuan bukan mahram tanpa penghalang, dan (4) menyentuh kemaluan dengan telapak tangan tanpa penghalang.',
  ['Safinatun Najah \u00b7 Bab Pembatal Wudhu','Fathul Qarib \u00b7 Kitab Thaharah']],
 ['syarat sah shalat','Syarat Sah Shalat','Fiqih',
  'Syarat sah shalat antara lain: suci dari hadats kecil dan besar, suci badan, pakaian, dan tempat dari najis, menutup aurat, menghadap kiblat, sudah masuk waktu shalat, dan mengetahui fardhu-fardhu shalat.',
  ['Safinatun Najah \u00b7 Bab Shalat','Fathul Qarib \u00b7 Kitab Shalat']],
 ['syarat shalat','Syarat Sah Shalat','Fiqih',
  'Syarat sah shalat antara lain: suci dari hadats kecil dan besar, suci badan, pakaian, dan tempat dari najis, menutup aurat, menghadap kiblat, sudah masuk waktu shalat, dan mengetahui fardhu-fardhu shalat.',
  ['Safinatun Najah \u00b7 Bab Shalat','Fathul Qarib \u00b7 Kitab Shalat']],
 ['rukun shalat','Rukun Shalat','Fiqih',
  'Rukun shalat menurut mazhab Syafi\u2019i ada tiga belas: niat, takbiratul ihram, berdiri bagi yang mampu, membaca Al-Fatihah, ruku\u2019, i\u2019tidal, sujud dua kali, duduk di antara dua sujud, duduk terakhir, membaca tasyahud akhir, membaca shalawat atas Nabi, salam yang pertama, dan tertib berurutan.',
  ['Safinatun Najah \u00b7 Bab Shalat','Fathul Qarib \u00b7 Kitab Shalat']],
 ['fardhu shalat','Rukun Shalat','Fiqih',
  'Rukun shalat menurut mazhab Syafi\u2019i ada tiga belas: niat, takbiratul ihram, berdiri bagi yang mampu, membaca Al-Fatihah, ruku\u2019, i\u2019tidal, sujud dua kali, duduk di antara dua sujud, duduk terakhir, membaca tasyahud akhir, membaca shalawat atas Nabi, salam yang pertama, dan tertib berurutan.',
  ['Safinatun Najah \u00b7 Bab Shalat','Fathul Qarib \u00b7 Kitab Shalat']],
 ['rukun islam','Rukun Islam','Fiqih',
  'Rukun Islam ada lima: bersaksi bahwa tiada tuhan selain Allah dan Nabi Muhammad adalah utusan Allah, mendirikan shalat, menunaikan zakat, puasa Ramadhan, dan haji ke Baitullah bagi yang mampu.',
  ['Al-Arba\u2019in an-Nawawiyyah \u00b7 Hadits ke-3','Safinatun Najah \u00b7 Bab Rukun Islam']],
 ['rukun iman','Rukun Iman','Fiqih',
  'Rukun Iman ada enam: beriman kepada Allah, para malaikat-Nya, kitab-kitab-Nya, para rasul-Nya, hari akhir, dan takdir yang baik maupun yang buruk dari Allah.',
  ['Al-Arba\u2019in an-Nawawiyyah \u00b7 Hadits ke-2','Safinatun Najah \u00b7 Bab Rukun Iman']],
 ['cara tayamum','Cara Tayamum','Fiqih',
  'Caranya: niat untuk membolehkan shalat, mengusap wajah dengan debu yang suci, lalu mengusap kedua tangan sampai siku, berurutan. Tayamum dilakukan ketika air tidak ada atau tidak dapat digunakan, dan satu tayamum untuk satu shalat fardhu menurut mazhab Syafi\u2019i.',
  ['Safinatun Najah \u00b7 Bab Tayamum','Fathul Qarib \u00b7 Kitab Thaharah']],
 ['syarat sah puasa','Syarat Sah Puasa','Fiqih',
  'Syarat sah puasa antara lain: Islam, mumayyiz, suci dari haid dan nifas, dan berpuasa pada waktu yang diperbolehkan. Niat puasa wajib dilakukan pada malam hari sebelum fajar menurut mazhab Syafi\u2019i.',
  ['Safinatun Najah \u00b7 Bab Puasa','Fathul Qarib \u00b7 Kitab Puasa']],
 ['yang membatalkan puasa','Pembatal Puasa','Fiqih',
  'Yang membatalkan puasa antara lain: makan atau minum dengan sengaja, muntah dengan sengaja, berhubungan suami istri di siang hari, keluar mani karena sentuhan, haid, nifas, gila, dan murtad. Makan karena lupa tidak membatalkan puasa.',
  ['Safinatun Najah \u00b7 Bab Puasa','Fathul Qarib \u00b7 Kitab Puasa']],
 ['pembatal puasa','Pembatal Puasa','Fiqih',
  'Yang membatalkan puasa antara lain: makan atau minum dengan sengaja, muntah dengan sengaja, berhubungan suami istri di siang hari, keluar mani karena sentuhan, haid, nifas, gila, dan murtad. Makan karena lupa tidak membatalkan puasa.',
  ['Safinatun Najah \u00b7 Bab Puasa','Fathul Qarib \u00b7 Kitab Puasa']],
];
function tjDirectMatch(question){
 const q=' '+tjNorm(question).replace(/\bsholat\b|\bsolat\b|\bsalat\b/g,'shalat')+' ';
 let best=null;
 TJ_DIRECT.forEach(d=>{if(q.includes(' '+d[0]+' ')||q.includes(' '+d[0]+'?'))
  if(!best||d[0].length>best[0].length)best=d;});
 return best;}
function tjKeywordDef(question){
 // Kata kunci pendek atau pertanyaan hukum/cara yang menyebut istilah dikenal:
 // jawab langsung pengertiannya, seperti cuplikan jawaban pencarian Google.
 const q=tjNorm(question).replace(/\bsholat\b|\bsolat\b|\bsalat\b/g,'shalat');
 const words=q.split(' ').filter(Boolean);
 let best=null;
 TJ_DEFS.forEach(d=>{
  [d[0]].concat(d[2]||[]).forEach(n=>{
   const name=tjNorm(n);
   if((' '+q+' ').includes(' '+name+' ')&&(!best||name.length>best.name.length))
    best={def:d,name};});});
 if(!best)return null;
 const cue=/^(apa|bagaimana|cara|hukum|syarat|rukun|dalil|sebab|akibat|perbedaan|contoh|fardhu|wajib|sunnah|makruh|haram|halal|jelaskan|sebutkan)\b/.test(q);
 const nameWords=best.name.split(' ').length;
 if(words.length<=3||(cue&&nameWords>=words.length-2))return best.def;
 return null;}

function tjAsk(question){
 const q=String(question||'').trim();
 tjQ=q;
 if(!q){tjResult=null;renderTanya();return;}
 const qtoks=tjTokens(q);
 const ranked=tjRankKasus(qtoks);
 const top=ranked[0]||null;
 const defInfo=tjDefIntent(q);
 let kind='none',quizHit=null,defHit=null;
 const direct=tjDirectMatch(q);
 if(direct){kind='pengertian';
  defHit=[direct[1],direct[2],[],direct[3],direct[4]];}
 else if(defInfo.intent){
  // Pertanyaan pengertian dijawab pengertian istilah, bukan kasus terdekat.
  // Bila istilahnya belum ada di bank pengertian, jujur belum ada.
  if(defInfo.def){kind='pengertian';defHit=defInfo.def;}
 }else if(tjNorm(q).split(' ').filter(Boolean).length<=3&&tjKeywordDef(q)){
  kind='pengertian';defHit=tjKeywordDef(q);}
 else if(tjKasusLayak(top,ranked[1]||null,qtoks))kind='kasus';
 else{
  const kwDef=tjKeywordDef(q);
  if(kwDef){kind='pengertian';defHit=kwDef;}
  else{quizHit=tjRankQuiz(qtoks);
   if(quizHit)kind='quiz';}}
 let chapters=(typeof searchContent==='function')
  ?searchContent(kind==='pengertian'?defHit[0]:q).slice(0,3):[];
 if(!chapters.length&&typeof nearestChapters==='function')
  chapters=nearestChapters(kind==='pengertian'?defHit[0]:q,3);
 tjResult={q,kind,top,defHit,defMiss:defInfo.intent&&!defInfo.def?defInfo.candidate:'',
  near:ranked.slice(kind==='kasus'?1:0,4),chapters,quizHit};
 const hist=LS.get('mahdi_tanya_history',[]).filter(h=>h.q!==q);
 hist.unshift({q,ts:Date.now(),found:kind!=='none',
  cat:kind==='pengertian'?'Pengertian '+defHit[1]
   :(kind==='kasus'?top.k[0]:(kind==='quiz'?quizHit.q[0]:''))});
 LS.set('mahdi_tanya_history',hist.slice(0,20));
 renderTanya();
 const r=document.getElementById('tj-result');
 if(r)r.scrollIntoView({behavior:'smooth',block:'start'});}
function tjExample(i){tjAsk(TJ_EXAMPLES[i]);}
function tjAnswerText(){
 const r=tjResult;if(!r)return '';
 if(r.kind==='pengertian'){
  const d=r.defHit;
  return 'Pertanyaan: '+r.q+'\n\nPengertian '+d[0]+': '+d[3]+
   '\n\nRujukan:\n'+d[4].map(x=>'- '+refStrLengkap(x)).join('\n')+
   '\n\nDari KITAB SANTRI.';}
 if(r.kind==='kasus'){
  const k=r.top.k;
  return 'Pertanyaan: '+r.q+'\n\nContoh kasus: '+k[1]+'\n\nJawaban: '+k[2]+
   '\n\nRujukan:\n'+k[3].map(x=>'- '+kasusRefText(x)).join('\n')+
   '\n\nDari KITAB SANTRI.';}
 if(r.kind==='quiz'){
  const q=r.quizHit.q;
  return 'Pertanyaan: '+r.q+'\n\nJawaban: '+q[3][q[4]]+'\n\nPenjelasan: '+q[5]+
   (q[6]?'\n\nRujukan:\n- '+refStrLengkap(q[6]):'')+'\n\nDari KITAB SANTRI.';}
 return 'Pertanyaan: '+r.q+'\n\nJawaban: belum ada jawabannya di koleksi aplikasi ini. '+
  'Pertanyaan ini belum dibahas dalam 100 kasus & jawaban, isi kitab, dan bank '+
  'pengetahuan yang ada, jadi aplikasi tidak mengarang jawaban agama.\n\n'+
  'Dari KITAB SANTRI.';}
async function copyTanya(){
 try{await navigator.clipboard.writeText(tjAnswerText());toast('Jawaban berujukan tersalin');}
 catch(e){toast('Tidak bisa menyalin di perangkat ini');}}
async function shareTanya(){
 const t=tjAnswerText();
 if(window.KitabSantriAndroid&&KitabSantriAndroid.shareText){KitabSantriAndroid.shareText('Tanya Jawab Berujukan',t);return;}
 if(navigator.share){try{await navigator.share({title:'Tanya Jawab Berujukan',text:t});return}
  catch(e){if(e.name==='AbortError')return;}}
 try{await navigator.clipboard.writeText(t);toast('Jawaban berujukan tersalin');}
 catch(e){toast('Tidak bisa membagikan di perangkat ini');}}
function tjNearHtml(near,title){
 if(!near||!near.length)return '';
 return `<h2 class="sec">${title||'Kasus Terdekat di Koleksi'}</h2>`+near.map(x=>
  `<button class="chapter" style="align-items:flex-start" onclick="tjAsk(${JSON.stringify(x.k[1]).replace(/"/g,'&quot;')})">
   <span><b>${esc(x.k[0])}</b><span class="snip" style="display:block;margin-top:4px">${esc(x.k[1])}</span><span class="meta" style="display:block;margin-top:4px">Rujukan: ${esc(x.k[3].map(r=>kasusRefText(r)).join('; '))}</span></span>
   <span class="chev">›</span></button>`).join('');}
function tjChaptersHtml(chapters){
 if(!chapters||!chapters.length)return '';
 return `<h2 class="sec">Hasil Terkait · Bab Kitab yang Membahasnya</h2>`+resultRows(chapters);}
function renderTanya(){view='tanya';applyTheme();loadKasus();loadBank();tjIndeks();
 const total=loadKasus().kasus.length;
 const hist=LS.get('mahdi_tanya_history',[]);
 const r=tjResult;
 let result='';
 if(r&&r.kind==='pengertian'){
  const d=r.defHit;
  result=`<div id="tj-result"><div class="kasuscard gans"><span class="glabel">Jawaban langsung</span>
   <div class="kat">Pengertian · ${esc(d[1])}</div>
   <p class="ganswer"><span class="lbl">${esc(d[0])}</span> — ${esc(d[3])}</p>
   <p class="small">Kata kunci: ${esc(r.q)}</p>
   <div class="ref"><b>Rujukan:</b><br>${d[4].map(x=>esc(refStrLengkap(x))).join('<br>')}</div>
   <div class="kasusact"><button onclick="copyTanya()">Salin Jawaban</button>
   <button onclick="shareTanya()">Bagikan</button></div></div>
   ${tjChaptersHtml(r.chapters)}${tjNearHtml(r.near,'Hasil Terkait · Kasus di Koleksi')}</div>`;
 }else if(r&&r.kind==='kasus'){
  const k=r.top.k;
  result=`<div id="tj-result"><div class="kasuscard gans"><span class="glabel">Jawaban langsung</span>
   <div class="kat">${esc(k[0])}</div>
   <p class="ganswer">${esc(k[2])}</p>
   <p><span class="lbl">Kasus terkait:</span> ${esc(k[1])}</p>
   <p class="small">Kata kunci: ${esc(r.q)}</p>
   <div class="ref"><b>Rujukan:</b><br>${k[3].map(x=>esc(kasusRefText(x))).join('<br>')}</div>
   <div class="kasusact"><button onclick="copyTanya()">Salin Jawaban</button>
   <button onclick="shareTanya()">Bagikan</button></div></div>
   ${tjChaptersHtml(r.chapters)}${tjNearHtml(r.near,'Hasil Terkait · Saran Kasus Terdekat — bukan jawaban utama')}</div>`;
 }else if(r&&r.kind==='quiz'){
  const q=r.quizHit.q;
  result=`<div id="tj-result"><div class="kasuscard gans"><span class="glabel">Jawaban langsung</span>
   <div class="kat">${esc(q[0])} · Bank Pengetahuan</div>
   <p class="ganswer">${esc(q[3][q[4]])}</p>
   <p class="small">Kata kunci: ${esc(r.q)}</p>
   <p><span class="lbl">Penjelasan:</span> ${esc(q[5])}</p>
   ${q[6]?`<div class="ref"><b>Rujukan:</b><br>${esc(refStrLengkap(q[6]))}</div>`:''}
   <div class="kasusact"><button onclick="copyTanya()">Salin Jawaban</button>
   <button onclick="shareTanya()">Bagikan</button></div></div>
   ${tjChaptersHtml(r.chapters)}${tjNearHtml(r.near,'Hasil Terkait · Saran Kasus Terdekat — bukan jawaban utama')}</div>`;
 }else if(r){
  result=`<div id="tj-result"><div class="empty"><b>Belum ada jawabannya di koleksi.</b><br>
   Kata kunci &ldquo;${esc(r.q)}&rdquo; belum dibahas dalam ${TJ_DEFS.length} pengertian istilah, ${total} kasus &amp; jawaban,
   isi ${BOOKS.length.toLocaleString('id-ID')} kitab, dan bank pengetahuan aplikasi ini, jadi aplikasi
   tidak mengarang jawaban agama. Coba kata kunci lain, contoh pertanyaan di bawah,
   atau kasus terdekat berikut.
   <div class="kasusact"><button onclick="copyTanya()">Salin</button>
   <button onclick="shareTanya()">Bagikan</button></div></div>
   ${tjChaptersHtml(r.chapters)}${tjNearHtml(r.near,'Hasil Terkait · Saran Kasus Terdekat — bukan jawaban utama')}</div>`;
 }
 app.innerHTML=header()+`<main><button class="back" onclick="renderMore()">← Lainnya</button>
 <h2>Cari Jawaban per Kata Kunci Hukum</h2>
 <textarea class="tjbox gsearch" id="tj-q" rows="3" aria-label="Kata kunci hukum"
  placeholder="Ketik kata kunci hukum, mis. najis, wudhu, zakat, puasa, shalat, tayamum, haid"
  onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();tjAsk(this.value)}">${esc(tjQ)}</textarea>
 <button class="btn" onclick="tjAsk(document.getElementById('tj-q').value)">Cari Hukum</button>
 ${result}
 <h2 class="sec">Contoh Kata Kunci Hukum · ketuk untuk mencari</h2>
 <div class="kw">${TJ_EXAMPLES.map((x,i)=>`<button type="button" class="qapil" onclick="tjExample(${i})">${esc(x)}</button>`).join('')}</div>
 ${hist.length?`<h2 class="sec">Riwayat Kata Kunci</h2>
  ${hist.map(h=>`<button class="tjhist" onclick="tjAsk(${JSON.stringify(h.q).replace(/"/g,'&quot;')})">
   <span class="st ${h.found?'ok':'no'}">${h.found?'TERJAWAB':'BELUM ADA'}</span>
   <span>${esc(h.q)}${h.cat?`<br><span class="meta">${esc(h.cat)} · ${new Date(h.ts).toLocaleDateString('id-ID',{day:'numeric',month:'short'})}</span>`:''}</span>
   <span class="chev">›</span></button>`).join('')}
  <button class="btn btn2" onclick="LS.set('mahdi_tanya_history',[]);renderTanya()">Hapus Riwayat</button>`
  :'<p class="small">Belum ada riwayat kata kunci. Riwayat tersimpan di HP ini dan ikut cadangan data.</p>'}
 </main>`+nav();window.scrollTo(0,0);}
// ===== /MAHDI-TANYA =====


// ===== Analisis Nahwu Sharaf kalimat bebas (kaidah otomatis, offline) =====
// Pengguna mengetik kalimat Arab apa pun; aplikasi membedah tiap kata:
// nahwu (kedudukan + i'rab) dan sharaf (jenis kata, wazan, akar perkiraan).
// Ini analisis berbasis kaidah, bukan fatwa i'rab: kalimat tanpa harakat
// sering punya lebih dari satu kemungkinan i'rab, jadi tiap kata diberi
// tingkat keyakinan (pasti / kuat / perkiraan) dan catatan alasannya.
let nahwuInput='',nahwuResult=null,nahwuFreeSel=null;
const NS_JAR={'من':'dari','إلى':'ke / menuju','عن':'dari / tentang','على':'di atas','في':'di dalam','مذ':'sejak','منذ':'sejak','حتى':'hingga','خلا':'selain','عدا':'selain','حاشا':'selain','كي':'agar'};
const NS_INNA={'إن':'sesungguhnya','أن':'bahwa','كأن':'seolah-olah','لكن':'tetapi','ليت':'semoga / andai','لعل':'mudah-mudahan'};
const NS_KANA={'كان':'adalah / dahulu','أصبح':'menjadi (pagi)','أمسى':'menjadi (sore)','أضحى':'menjadi (dhuha)','ظل':'tetap (siang)','بات':'bermalam / menjadi','صار':'menjadi','ليس':'bukan','زال':'masih / hilang','دام':'selama / tetap','برح':'masih / pergi','فتئ':'masih','انفك':'masih'};
const NS_KADA={'كاد':'hampir','أوشك':'hampir','عسى':'semoga','حرى':'patut','اخلولق':'hampir'};
const NS_JAZM={'لم':'tidak (lampau)','لما':'belum','مهما':'apa pun','متى':'kapan','أينما':'di mana pun','كيفما':'bagaimana pun','حيثما':'di mana pun','إذما':'apabila'};
const NS_NASHB={'لن':'tidak akan','أن':'bahwa / untuk','كي':'agar','إذن':'kalau begitu','حتى':'hingga / agar'};
const NS_ATHF={'ثم':'kemudian','أو':'atau','أم':'atau','بل':'bahkan','لا':'tidak / bukan','لكن':'tetapi'};
const NS_ISTIFHAM={'هل':'apakah','ماذا':'apa','لماذا':'mengapa','متى':'kapan','أين':'di mana','كيف':'bagaimana','كم':'berapa','أي':'yang mana','من':'siapa','ما':'apa'};
const NS_DHAMIR={'هو':'dia (lk)','هي':'dia (pr)','هما':'mereka berdua','هم':'mereka (lk)','هن':'mereka (pr)','أنت':'kamu (lk)','أنتما':'kamu berdua','أنتم':'kalian (lk)','أنتن':'kalian (pr)','أنا':'saya','نحن':'kami / kita','إياي':'kepadaku','إياك':'kepadamu','إياه':'kepadanya','إياها':'kepadanya (pr)','إيانا':'kepada kami','إياكم':'kepada kalian','إياهم':'kepada mereka'};
const NS_ISYARAH={'هذا':'ini (lk)','هذه':'ini (pr)','هذان':'dua ini (lk)','هاتان':'dua ini (pr)','هؤلاء':'mereka ini','ذلك':'itu (lk)','تلك':'itu (pr)','أولئك':'mereka itu','هنا':'di sini','هناك':'di sana','هنالك':'di sana'};
const NS_MAUSHUL={'الذي':'yang (lk)','التي':'yang (pr)','اللذان':'yang berdua (lk)','اللتان':'yang berdua (pr)','الذين':'yang (lk jamak)','اللاتي':'yang (pr jamak)','اللائي':'yang (pr jamak)'};
const NS_ZHARF={'اليوم':'hari ini','غدا':'besok','أمس':'kemarin','الآن':'sekarang','فوق':'di atas','تحت':'di bawah','أمام':'di depan','خلف':'di belakang','وراء':'di belakang','عند':'di sisi / pada','لدى':'di sisi','بين':'di antara','قبل':'sebelum','بعد':'sesudah','يمين':'kanan','شمال':'kiri','صباحا':'pagi hari','مساء':'sore hari','ليلا':'malam hari','نهارا':'siang hari','دائما':'selalu','أبدا':'selama-lamanya','جدا':'sangat','أيضا':'juga','فقط':'saja','مع':'bersama','دون':'selain / di bawah','لدن':'dari sisi','حول':'di sekitar','نحو':'ke arah / kira-kira','ذات':'pemilik / yang mempunyai'};
const NS_ADJ=new Set('كبير صغير جديد قديم جميل كريم نافع صالح حسن قوي ضعيف سريع بطيء سهل صعب قريب بعيد طويل قصير كثير قليل نظيف حار بارد سعيد حزين غني فقير عالم جاهل مؤمن كافر مسلم عادل ظالم صادق كاذب أمين شجاع كسلان مجتهد نشيط مسرع ضاحك باكي واقف جالس نائم يقظان عطشان جوعان شبعان غضبان فرحان حكيم عليم رحيم غفور شكور صبور كذاب علامة فهامة أحمر أبيض أسود أخضر أزرق أصفر أعرج أعمى أصم أبكم أفضل أكبر أصغر أحسن أجمل أعلم أكرم أول آخر ظاهر باطن حي ميت صحيح سقيم ثقيل خفيف واسع ضيق عريض رفيع وضيع شريف خسيس لطيف عنيف رقيق غليظ حلو مر لذيذ طيب خبيث حلال حرام واجب جائز ممنوع معروف منكر مشهور مجهول حاضر غائب قائم قاعد راكع ساجد خاشع متواضع متكبر بخيل جواد حليم سفيه رشيد ضال مهتدي تقي فاسق بر فاجر ناجح راسب فائز خاسر قادم ذاهب راجع خارج داخل صاعد نازل كاتب قارئ حافظ فاهم عارف شاهد صافي راض باق ماض آت واف خاف راج داع ساع ماش جار عال غال رخيص ثمين عظيم حقير جليل ذليل عزيز مهين أمين خائن وفي غادر رحمن منان حنان ديان قهار جبار متكبر مهيمن قدوس سلام مومن'.split(' '));
const NS_NOUN={'العلم':'ilmu','الكلام':'perkataan / kalam','الكلم':'kata-kata','الكتاب':'kitab / buku','الطالب':'siswa','المعلم':'guru','المدرسة':'sekolah','المسجد':'masjid','البيت':'rumah','الرجل':'laki-laki','المرأة':'perempuan','الولد':'anak laki-laki','البنت':'anak perempuan','النور':'cahaya','الحق':'kebenaran','الباطل':'kebatilan','الدنيا':'dunia','الآخرة':'akhirat','الله':'Allah','الرب':'Tuhan','النبي':'nabi','الرسول':'rasul','الصلاة':'shalat','الزكاة':'zakat','الصوم':'puasa','الحج':'haji','الإيمان':'iman','الإسلام':'Islam','القرآن':'Al-Qur\'an','الحديث':'hadits','السنة':'sunnah','الفقه':'fikih','النحو':'nahwu','الصرف':'sharaf','الدرس':'pelajaran','القلم':'pena','الباب':'pintu','القلب':'hati','الروح':'ruh','النفس':'jiwa','المال':'harta','الوقت':'waktu','اليوم':'hari','الليل':'malam','النهار':'siang','الشمس':'matahari','القمر':'bulan','الأرض':'bumi','السماء':'langit','الماء':'air','النار':'api','الجنة':'surga','الإنسان':'manusia','الشيطان':'setan','الملك':'raja / malaikat','العبد':'hamba','الأخ':'saudara','الأخت':'saudari','الأب':'ayah','الأم':'ibu','الابن':'anak laki-laki','الصاحب':'teman','الصديق':'teman','العدو':'musuh','العمل':'amal / pekerjaan','القول':'perkataan','الفعل':'perbuatan','الاسم':'nama','الحرف':'huruf','الجملة':'kalimat','الكلمة':'kata','اللغة':'bahasa','العربية':'bahasa Arab','السلام':'keselamatan / salam','الرحمة':'rahmat','البركة':'berkah','الخير':'kebaikan','الشر':'keburukan','الصدق':'kejujuran','الكذب':'kedustaan','الصبر':'kesabaran','الشكر':'syukur','التقوى':'takwa','الهدى':'petunjuk','الضلال':'kesesatan','الجهل':'kebodohan','الحكمة':'hikmah','العدل':'keadilan','الظلم':'kezaliman','الحب':'cinta','الخوف':'rasa takut','الرجاء':'harapan','الدعاء':'doa','الذكر':'dzikir','الشيخ':'syaikh / guru','الأستاذ':'guru / ustadz','الإمام':'imam','المؤمن':'orang beriman','الكافر':'orang kafir','المسلم':'orang muslim','العالم':'orang alim / alam','الجاهل':'orang bodoh','الفقير':'orang fakir','الغني':'orang kaya','الجو':'cuaca / udara','الصدر':'dada','الوجه':'wajah','اليد':'tangan','العين':'mata','الأذن':'telinga','اللسان':'lisan','الرأس':'kepala','الطعام':'makanan','الشراب':'minuman','الثوب':'pakaian','السيارة':'mobil','الطريق':'jalan','السوق':'pasar','المدينة':'kota','القرية':'desa','البلد':'negeri','الناس':'manusia','القوم':'kaum','الأهل':'keluarga / ahli','الولد':'anak','المال':'harta','الدين':'agama','الشريعة':'syariat','العقيدة':'akidah','الأخلاق':'akhlak','الأدب':'adab','التاريخ':'sejarah','الحساب':'hitungan','العدد':'bilangan','الأول':'yang pertama','الآخر':'yang akhir / yang lain'};
const NS_VERB=new Set('كتب قرأ ذهب جاء قال كان خرج دخل جلس قام نام أكل شرب لعب عمل علم عرف فهم حفظ درس سمع نظر رأى أخذ أعطى جعل وضع رفع خفض فتح أغلق بدأ انتهى وصل رجع سافر حضر غاب نجح فشل ربح خسر صلى صام زكى حج دعا ذكر شكر صبر تاب آمن كفر أسلم أحب كره خاف رجا طلب وجد فقد ترك باع اشترى لبس غسل طبخ شرب ضرب قتل نصر هزم سأل أجاب تكلم سكت ضحك بكى ابتسم غضب فرح حزن تعب استراح اجتهد كسل نشط أسرع أبطأ وقف مشى جرى سبح طار سقط نهض صعد نزل عبر دخل خرج اقترب ابتعد التقى اجتمع افترق تعلم علم درس فسر شرح ترجم ألف صنف نسخ طبع نشر قرأ كتب رسم خطط حسب عد وزن قاس باع اشترى رهن أجر استأجر دفع قبض أنفق تصدق وهب أهدى زار استقبل ودع سلم صافح عانق قبل احترم أكرم أهان مدح ذم شتم لعن سب قذف اتهم برأ حكم قضى عدل ظلم أنصف سامح عفا غفر رحم عاقب جازى كافأ شجع حذر أنذر بشر وعد أوفى أخلف صدق كذب أقسم حلف شهد اعترف أنكر ادعى زعم ظن حسب خال رأى علم وجد اتخذ جعل صير رد ترك أبقى أرسل بعث استقبل أخذ أتى جاء ذهب مضى أقبل أدبر ولى تولى تولى استغفر استعان استعاذ استمع انتظر احتاج استطاع استحق استعمل استخرج استقبل استدبر استكبر استغنى استفتح استنصر انكسر انفتح انطلق انصرف اجتمع افتتح اتصل اتفق اختلف اشترك اعتمد اعتقد اعترف انتقل انتشر انتصر انهزم تعاون تشاور تنافس تقابل تجالس تحادث تكلم تعلم تقدم تأخر تحرك توقف تذكر نسي تنبه غفل انتبه استيقظ نام استراح استحم توضأ اغتسل تيمم أذن أقام صلى ركع سجد تشهد سلم دعا استغفر تاب أناب خضع خشع تواضع تكبر افتخر اعتز ذل عز قوي ضعف صح مرض شفي مات حيي بعث حشر نشر حسب جوزي دخل خرج خلد نعم عذب قل دل جد سهر نام قام جلس خرج دخل رجع وصل بدأ ختم شرع جعل أخذ ترك وجد طلب رزق نصر خذل هدى أضل أحيا أمات بعث حشر جمع فرق قرب بعد ظهر بطن علا سفل كبر صغر عظم حقر جل ذل عز هان لان قسا رق غلظ صفا كدر طاب خبث حل حرم وجب جاز منع عرف نكر شهر حضر غاب قام قعد ركع سجد خشع تواضع تكبر بخل جاد حلم رشد ضل اهتدى فسق فجر بر اتقى بارك جازى جزى آتى أتى هدى زاد شاء يشاء ولد يلد يجز كن اعمل اهد زد آت سبح حمد كبر هلل استغفر أستغفر أحب نعبد نستعين نشرح يشرح تنصروا تنالوا تنفقوا آمنوا عملوا'.split(' '));
const NS_MAMNU=new Set('أحمد عمر عثمان إبراهيم إسماعيل يوسف يعقوب أيوب إسحاق مساجد مدارس مصابيح مفاتيح صحراء حمراء بيضاء سوداء خضراء زرقاء صفراء عطشان غضبان كسلان سكران شبعان جوعان ريّان أفضل أكبر أصغر أحسن أجمل أعلم أكرم أعرج أعمى أصم أبكم فاطمة مريم زينب خديجة عائشة حفصة مكة يثرب بغداد دمشق مصر'.split(' '));
const NS_MUDHAF_PRONE=new Set('رب خير شر مالك صراط كتاب باب علم أهل صاحب كل بعض غير قبل بعد عند لدى بين أمام خلف وراء فوق تحت يمين شمال ابن أبو أم ذو ذات نفس عين جميع كلا كلتا مثل نحو دون حول لدى لدن مع ضد بدل عوض أول آخر أي كم صاحب أخو حمو فو اسم فعل حرف باب فصل قسم نوع شكل لون حجم قدر عدد'.split(' '));
function nsNorm(s){return String(s||'').replace(/[ً-ٰٟـ]/g,'').replace(/ى/g,'ي').trim();}
function nsNormDict(d){const o={};for(const k in d)o[nsNorm(k)]=d[k];return o;}
const NS_JAR_N=nsNormDict(NS_JAR),NS_INNA_N=nsNormDict(NS_INNA),NS_KANA_N=nsNormDict(NS_KANA),NS_KADA_N=nsNormDict(NS_KADA),NS_JAZM_N=nsNormDict(NS_JAZM),NS_NASHB_N=nsNormDict(NS_NASHB),NS_ATHF_N=nsNormDict(NS_ATHF),NS_DHAMIR_N=nsNormDict(NS_DHAMIR),NS_ISYARAH_N=nsNormDict(NS_ISYARAH),NS_MAUSHUL_N=nsNormDict(NS_MAUSHUL),NS_ZHARF_N=nsNormDict(NS_ZHARF),NS_NOUN_N=nsNormDict(NS_NOUN);
const NS_ADJ_N=new Set([...NS_ADJ].map(nsNorm)),NS_VERB_N=new Set([...NS_VERB].map(nsNorm)),NS_MAMNU_N=new Set([...NS_MAMNU].map(nsNorm)),NS_MUDHAF_N=new Set([...NS_MUDHAF_PRONE].map(nsNorm));
const _nsDehamza=x=>x.replace(/[أإآ]/g,'ا').replace(/ؤ/g,'و').replace(/ئ/g,'ي');
const _nsCache=new WeakMap();
function nsGet(d,norm){if(d[norm]!==undefined)return d[norm];
 let m=_nsCache.get(d);if(!m){m={};const seen={};for(const k in d){const dk=_nsDehamza(k);if(seen[dk]&&seen[dk]!==k)m[dk]=undefined;else{seen[dk]=k;m[dk]=d[k];}}_nsCache.set(d,m);}
 return m[_nsDehamza(norm)];}
function nsSetHas(set,norm){if(set.has(norm))return true;const dn=_nsDehamza(norm);for(const x of set)if(_nsDehamza(x)===dn)return true;return false;}
function nsFinalCase(raw){
 const m=String(raw).match(/([ً-ٰٟ])\s*$/); if(!m)return null;
 const c=m[1];
 if(c==='ٌ'||c==='ُ')return{cs:'marfu',label:c==='ٌ'?'tanwin dhammah':'dhammah'};
 if(c==='ً'||c==='َ')return{cs:'manshub',label:c==='ً'?'tanwin fathah':'fathah'};
 if(c==='ٍ'||c==='ِ')return{cs:'majrur',label:c==='ٍ'?'tanwin kasrah':'kasrah'};
 if(c==='ْ')return{cs:'majzum',label:'sukun'};
 return null;}
function nsHasTanwin(raw){return /[ًٌٍ]/.test(raw);}
function nsStripPronoun(norm){
 // dhamir muttashil di akhir isim/fi'il; jaga kata utuh yang memang berakhiran sama
 const keep=new Set(['الله','وجه','فقه','نبيه','شبه','كره','وجهي','الهي','الليالي','المعاني','الأماني','القوافي','الأهالي']);
 if(keep.has(norm)||norm.length<3)return{stem:norm,pron:null};
 const prons=[['هما','keduanya'],['هم','mereka (lk)'],['هن','mereka (pr)'],['ها','dia (pr) / -nya'],['كم','kalian (lk)'],['كن','kalian (pr)'],['نا','kami / kita'],['ني','aku (objek)'],['ه','dia / -nya'],['ك','kamu'],['ي','aku / -ku']];
 for(const[p,arti]of prons){
  if(norm.endsWith(p)&&norm.length-p.length>=2){
   const stem=norm.slice(0,-p.length);
   if(p==='ي'&&(/^[يتن]/.test(stem)&&stem.length>=4))continue;
    if(p==='ي'&&!/(^ال|ة$)/.test(stem)&&stem.length<3&&!['أخ','أب','يد','دم','فم','رب'].includes(stem))continue;
   if(p==='ه'&&stem.endsWith('ل'))continue;
   return{stem,pron:{form:p,arti}};
  }}
 return{stem:norm,pron:null};}
const NS_ROOT_OVERRIDE={'محمد':'ح-م-د','مكة':'م-ك-ك','رب':'ر-ب-ب','أخ':'أ-خ-و','اب':'أ-ب-و','أب':'أ-ب-و','حال':'ح-و-ل','صافي':'ص-ف-و','باكي':'ب-ك-ي','مسرع':'س-ر-ع','الله':'أ-ل-ه','اسم':'س-م-و','ابن':'ب-ن-ي','يد':'ي-د-ي','دم':'د-م-ي','فم':'ف-و-ه','ماء':'م-و-ه','سماء':'س-م-و','دعاء':'د-ع-و','بناء':'ب-ن-ي','شفاء':'ش-ف-ي','دواء':'د-و-ي','هواء':'ه-و-ي','نور':'ن-و-ر','باب':'ب-و-ب','دار':'د-و-ر','نار':'ن-و-ر','مال':'م-و-ل','قال':'ق-و-ل','كان':'ك-و-ن','جاء':'ج-ي-ء','شاء':'ش-ي-ء','باع':'ب-ي-ع','نام':'ن-و-م','قام':'ق-و-م','صام':'ص-و-م','خاف':'خ-و-ف','زاد':'ز-ي-د','عاد':'ع-و-د','سار':'س-ي-ر','طار':'ط-ي-ر','مات':'م-و-ت','حيي':'ح-ي-ي','رأى':'ر-أ-ي','دعا':'د-ع-و','رمى':'ر-م-ي','مشى':'م-ش-ي','جرى':'ج-ر-ي','بكى':'ب-ك-ي','رضي':'ر-ض-ي','نسي':'ن-س-ي','لقي':'ل-ق-ي','بقي':'ب-ق-ي','خشي':'خ-ش-ي','إكرام':'ك-ر-م','اكرام':'ك-ر-م','غدا':'غ-د-و','صلاة':'ص-ل-و','أخا':'أ-خ-و','أبا':'أ-ب-و','دل':'د-ل-ل','قل':'ق-و-ل','جد':'ج-د-د','نيات':'ن-و-ي','نية':'ن-و-ي','أعمال':'ع-م-ل','علماء':'ع-ل-م','أنبياء':'ن-ب-أ','غفور':'غ-ف-ر','شكور':'ش-ك-ر','صبور':'ص-ب-ر','رحمن':'ر-ح-م','إنسان':'أ-ن-س','شيطان':'ش-ط-ن','قرآن':'ق-ر-أ','إيمان':'أ-م-ن','إحسان':'ح-س-ن','إسلام':'س-ل-م','أستاذ':'أ-س-ت-ذ','تلميذ':'ت-ل-م-ذ','يلد':'و-ل-د','يجز':'ج-ز-ي','يكن':'ك-و-ن','اتق':'و-ق-ي','أيها':'أ-ي-ه','أحب':'ح-ب-ب','زدني':'ز-ي-د','آتنا':'أ-ت-ي','اهدنا':'ه-د-ي','نستعين':'ع-و-ن','استعان':'ع-و-ن','بارك':'ب-ر-ك','جزا':'ج-ز-ي','وجد':'و-ج-د','حسب':'ح-س-ب'};
function nsRootGuess(stem,kind){
 let s=stem.replace(/^ال/,'');
 if(kind!=='fiil'&&/ا$/.test(s)&&s.length>=4)s=s.slice(0,-1);
 const _ov=NS_ROOT_OVERRIDE[s]||NS_ROOT_OVERRIDE[stem];if(_ov)return _ov;
 if(kind==='fiil'){s=s.replace(/(تما|تم|تن|نا|وا|تا|ت)$/,'');if(/^[يتن]/.test(s)&&s.length>=4)s=s.slice(1);if(/^ا(.)ت(.{2})$/.test(s))s=s.replace(/^ا(.)ت(.{2})$/,'$1$2');}
 const subs=[[/^است/,''],[/^ان(?=.{3,})/,''],[/^ا(?=.{3,})/,''],[/^(.)ت/,'$1'],[/^ت(?=.{3,})/,''],[/^م(?=.{3,})/,''],[/^ي(?=.{3,})/,''],[/^ت(?=.{3,})/,''],[/^ن(?=.{3,})/,''],[/^أ(?=.{3,})/,'']];
 // pola isim musytaq
 let m;
 if(m=s.match(/^م(.{2})و(.)$/))s=m[1]+m[2];            // مفعول
 else if(m=s.match(/^(.)ا(.{2})$/))s=m[1]+m[2];        // فاعل
 else if(m=s.match(/^(.)ي(.{2})$/))s=m[1]+m[2];        // فعيل
 else if(m=s.match(/^(.)ا(.)ا(.)$/))s=m[1]+m[2]+m[3];  // فعال
 else if(m=s.match(/^م(.{3})ة$/))s=m[1];               // مفعلة
 else if(m=s.match(/^ت(.{2})ي(.)$/))s=m[1]+m[2];       // تفعيل
 else if(m=s.match(/^است(.{3})$/))s=m[1];              // استفعال/استفعل
 else if(m=s.match(/^ان(.{3})$/))s=m[1];               // انفعال
 else if(m=s.match(/^ا(.)ت(.{2})$/))s=m[1]+m[2];       // افتعال
 else if(m=s.match(/^ت(.)ا(.{2})$/))s=m[1]+m[2];       // تفاعل
 else if(m=s.match(/^(.{2})ا(.)ة?$/))s=m[1]+m[2];       // فعال / فعالة
 else if(m=s.match(/^(.{2})ي(.)$/))s=m[1]+m[2];        // فعيل
 else if(m=s.match(/^م(.)ت(.{2})$/))s=m[1]+m[2];       // مفتعل
 else if(m=s.match(/^مست(.{3})$/))s=m[1];               // مستفعل
 else if(m=s.match(/^من(.{3})$/))s=m[1];                // منفعل
 else if(m=s.match(/^مت(.)ا(.{2})$/))s=m[1]+m[2];      // متفاعل
 else if(m=s.match(/^مت(.{3})$/))s=m[1];                // متفعّل
 else if(m=s.match(/^م(.{3})$/))s=m[1];                 // مفعل/مفعّل/مفعِل
 else if(m=s.match(/^(.{3})ة$/))s=m[1];
 else if(m=s.match(/^(.{3})ات$/))s=m[1];
 else if(m=s.match(/^(.{3})(ون|ين|ان)$/))s=m[1];
 else if(kind==='fiil'&&/^أ.{3}$/.test(s))s=s.slice(1);
 else if(kind==='fiil'&&s.length>=5){for(const[r,v]of subs){if(r.test(s)){s=s.replace(r,v);break;}}}
 if(/ا$/.test(s)&&s.length>=4)s=s.slice(0,-1);
 if(s.length>3)s=s.replace(/(.)\1/,'$1');s=s.replace(/ؤ/g,'أ').replace(/ئ/g,'أ');
 if(s.length>=3&&s.length<=4&&/^[ء-ي]+$/.test(s))return s.split('').join('-');
 return null;}
function nsPattern(stem,kind,raw,verbForm){
 let s=stem.replace(/^ال/,'');
 if(kind!=='fiil'&&/ا$/.test(s)&&s.length>=4)s=s.slice(0,-1);
 if(kind==='fiil'&&/^[يتن]/.test(s)&&s.length>=4)s=s.slice(1);
 if(kind==='fiil'&&verbForm==='mudhari'&&/^أ/.test(s)&&s.length>=4)s=s.slice(1);
 if(kind==='fiil')s=s.replace(/(تما|تم|تن|نا|وا|تا|ت)$/,'');
 if(kind==='fiil'){s=s.replace(/^[أإآ]/,'ا');
   if(/^ست.{3}$/.test(s))return'bab istif\'al (استفعل)';
  if(/^ن.{3}$/.test(s))return'bab infi\'al (انفعل)';
  if(/^.ت.{2}$/.test(s))return'bab ifti\'al (افتعل)';
  if(/^ت.{3}$/.test(s))return'bab tafa\'\'ul (تفعّل)';}
 if(/ا$/.test(s)&&s.length>=4)s=s.slice(0,-1);
 if(kind==='fiil'){
  if(/^است/.test(s))return'bab istif\'al (استفعل)';
  if(/^ان/.test(s)&&s.length>=5)return'bab infi\'al (انفعل)';
  if(/^ا.ت/.test(s)&&s.length>=5)return'bab ifti\'al (افتعل)';
  if(/^ت.ا/.test(s)&&s.length>=5)return'bab tafaa\'ul (تفاعل)';
  if(/^ت/.test(s)&&s.length>=4)return'bab tafa\'\'ul (تفعّل)';
  if(/^ا/.test(s)&&s.length>=4)return'bab if\'al (أفعل)';
  if(/^.{1}ا.{2}$/.test(s))return'bab faa\'ala (فاعل)';
  if(/ّ/.test(raw))return'bab taf\'il (فعّل)';
   if(s.length<=3)return'tsulatsi mujarrad (فعل)';
  if(s.length===4)return'ruba\'i mujarrad (فعلل)';
  return'tsulatsi mazid';}
  if(/ات$/.test(s)&&s.length>=5)return'jamak mu\'annats salim';
  if(/^.{2}و.$/.test(s))return'shighat mubalaghah · wazan فعول';
 if(/(ون|ين)$/.test(s)&&s.length>=5){const b=s.slice(0,-2);
   if(/ِين/.test(raw))return'jamak mudzakkar salim';
   if(/َيْن/.test(raw))return'mutsanna (dual)';
   if(['عالم','مسلم','مؤمن','كافر','صالح','متق','منافق','مشرك','محسن','مخلص','مذنب','ظالم','عادل','صادق','كاذب','خاشع','راكع','ساجد','قائم','صائم','قانت','صابر','معلم','مدرس','مهندس','مؤمن','مسافر','حاضر','غائب'].includes(b))return'jamak mudzakkar salim';
   if(/ون$/.test(s))return'jamak mudzakkar salim';
   return'mutsanna (dual)';}
 if(/ان$/.test(s)&&s.length>=5&&!/^(عطشان|غضبان|كسلان|سكران|شبعان|جوعان|فرحان|يقظان|إنسان|شيطان|سلطان|قرآن|بيان|لسان|زمان|مكان|أمان|إيمان|إحسان|برهان|عنوان|ديوان|ميزان|رحمن|سبحان)$/.test(s))return'mutsanna (dual)';
  if(/^م.{2}و.$/.test(s))return'isim maf\'ul · wazan مفعول';
 if(/^.{1}ا.{2}$/.test(s))return'isim fa\'il · wazan فاعل';
 if(/^.{2}ي.$/.test(s))return'sifat musyabbahah · wazan فعيل';
 if(/^.{2}ا.$/.test(s))return'wazan فعال';
 if(/^م.ت.{2}$/.test(s))return'isim fa\'il · wazan مفتعل';
 if(/^مست.{3}$/.test(s))return'isim fa\'il · wazan مستفعل';
 if(/^من.{3}$/.test(s))return'isim fa\'il · wazan منفعل';
 if(/^مت.{3}$/.test(s))return'isim fa\'il · wazan متفعّل/متفاعل';
 if(/^.{1}ا.ا.$/.test(s))return'wazan فعّال (mubalaghah)';
 if(/^م.{3}ة$/.test(s))return'isim makan/alat · wazan مفعلة';
 if(/^م.{3}$/.test(s))return'wazan مفعل / مفعّل / مفعِل (isim makan atau isim fa\'il)';
 if(/^ت.{2}ي.$/.test(s))return'masdar · wazan تفعيل';
 if(/^است.{3}$/.test(s))return'masdar · wazan استفعال';
 if(/^ان.{3}$/.test(s))return'masdar · wazan انفعال';
 if(/^ا.ت.{2}$/.test(s))return'masdar · wazan افتعال';
 if(/^.{3}ان$/.test(s))return'wazan فعلان';
 if(/ة$/.test(s))return'isim mu\'annats (ta marbuthah)';
 return'isim';}
function nsMorph(rawOrig){
 const raw=String(rawOrig).replace(/^[«"“”'(\[]+|[»"“”')\].,;:!?؟،؛:]+$/g,'');
 const norm=nsNorm(raw);
 const t={raw,norm,kind:'isim',sub:'',arti:'',definite:false,tanwin:nsHasTanwin(raw),final:nsFinalCase(raw),
  prefixes:[],pron:null,verbForm:null,faIlAttached:null,passive:false,sharaf:'',root:null,notes:[],conf:'perkiraan'};
 if(!norm){t.kind='kosong';return t;}
 if(norm==='ألم'||norm==='الم'){t.kind='harf';t.sub='hamzah istifham + lam jazm';t.arti='bukankah';t.conf='pasti';t.sharaf='Harf · mabni';t.expectJazm=true;return t;}
 if(norm==='لفي'){t.kind='harf';t.sub='lam muzahlaqah + harf jar fi';t.arti='sungguh di dalam';t.conf='kuat';t.sharaf='Harf · mabni';t.expectJar=true;return t;}
 if(['عليهم','عليه','عليها','عليك','فيه','فيها','فيهم','به','بها','بهم','له','لها','لهم','لك','لي','منهم','منه','منها','عنهم','عنه','إليه','إليها','إليهم','إليك','فيك','فينا','بكم','لكم','منكم','عنكم','إليكم','عليكم','فيكم'].includes(norm)){
  t.kind='isim';t.sub='jar-majrur (harf jar + dhamir)';t.arti='kepadanya / padanya';t.conf='kuat';t.jarPron=true;
  t.sharaf='Harf jar + dhamir muttashil · mabni';t.notes.push('Gabungan harf jar dan dhamir; mahalnya jar.');return t;}
 // kata khusus: إنما kaffah-makfufah, fi'il madh/dzamm, بسم
 if(['إنما','أنما','كأنما','لكنما','ليتما','لعلما','انما'].includes(norm)){
  t.kind='harf';t.sub='Harf kaffah makfufah (inna + ma)';t.arti='sesungguhnya hanya';t.conf='pasti';
  t.sharaf='Harf · mabni';t.notes.push('Ma di sini kaffah: menahan inna dari menashabkan, jadi isim sesudahnya mubtada\' marfu\'.');return t;}
 if(['نعم','بئس','حبذا','ساء'].includes(norm)){
  t.kind='fiil';t.verbForm='madhi';t.sub='fi\'il madhi jamid (madh/dzamm)';t.madhDzamm=true;
  t.arti=norm==='نعم'||norm==='حبذا'?'sebaik-baik':'seburuk-buruk';t.conf='pasti';
  t.sharaf='Fi\'il madhi jamid · mabni';t.root=nsRootGuess(norm,'fiil');return t;}
 if(norm==='بسم'){
  t.kind='isim';t.sub='isim majrur (bi + ism)';t.arti='dengan nama';t.conf='pasti';t.stem='اسم';t.stem0='بسم';
  t.prefixes=[{form:'ب',role:'harf jar (dengan)',kind:'jar'}];t.definite=false;
  t.sharaf='Isim · akar perkiraan س-م-و';t.root='س-م-و';
  t.notes.push('Bism = bi (harf jar) + ism (mudhaf), alif ism gugur dalam tulisan basmalah.');return t;}
 // kata tugas utuh lebih dulu
 const dicts=[[{'هل':'apakah','ماذا':'apa','لماذا':'mengapa','كيف':'bagaimana','كم':'berapa','أين':'di mana'},'harf','harf/isim istifham'],[NS_JAR_N,'harf','harf jar'],[NS_INNA_N,'harf','harf nasikh (inna dan saudaranya)'],[NS_JAZM_N,'harf','harf jazm'],[NS_NASHB_N,'harf','harf nashb'],[NS_ATHF_N,'harf','harf \'athf'],[NS_DHAMIR_N,'dhamir','dhamir munfashil'],[NS_ISYARAH_N,'isyarah','isim isyarah'],[NS_MAUSHUL_N,'maushul','isim maushul']];
 const exactKana=NS_KANA_N[norm]!==undefined||NS_KADA_N[norm]!==undefined;
 for(const[d,k,sub]of dicts){
  if(!exactKana&&nsGet(d,norm)!==undefined&&(norm.length>1||k==='harf')){
   // أن/إن/من/ما/لا/حتى ambigu: tetap harf, peran diputuskan sintaksis
   t.kind=k;t.sub=sub;t.arti=nsGet(d,norm);t.conf='pasti';t.sharaf=(k==='harf'?'Harf · mabni':sub+' · mabni');return t;}}
 if(norm==='يا'){t.kind='harf';t.sub='harf nida';t.arti='wahai';t.conf='pasti';t.sharaf='Harf nida · mabni';return t;}
 if(norm==='إلا'||norm==='الا'){t.kind='harf';t.sub='harf istitsna';t.arti='kecuali';t.conf='pasti';t.sharaf='Harf istitsna · mabni';return t;}
 if(norm==='قد'){t.kind='harf';t.sub='harf tahqiq/taqlil';t.arti='sungguh / kadang';t.conf='pasti';t.sharaf='Harf · mabni';return t;}
 if(norm==='سوف'){t.kind='harf';t.sub='harf istiqbal';t.arti='akan';t.conf='pasti';t.sharaf='Harf istiqbal · mabni';return t;}
 if(norm==='ما'||norm==='من'||norm==='لا'||norm==='إن'||norm==='أن'){
  t.kind='harf';t.sub='harf (ambigu)';t.arti={'ما':'apa / tidak','من':'siapa / dari','لا':'tidak','إن':'jika / sesungguhnya','أن':'bahwa / untuk'}[norm];
  t.conf='kuat';t.sharaf='Harf · mabni';t.notes.push('Kata ini punya beberapa fungsi; peran dipilih dari konteks kalimat.');return t;}
 // awalan menempel: و/ف 'athf, س istiqbal, ب/ك/ل jar, ل ta'lil
 let rest=norm,guard=0;
 while(rest.length>=3&&guard++<3){
  const c=rest[0],r=rest.slice(1);
   if((c==='و'||c==='ف')&&(r.startsWith('ال')||nsSetHas(NS_VERB_N,r)||/^[يتنأ]/.test(r)||nsGet(NS_NOUN_N,r)||nsGet(NS_DHAMIR_N,r)||['لم','لا','نعم','بئس','إن','أن','ما','من','قد','سوف','إلا'].includes(r))){
   t.prefixes.push({form:c,role:c==='و'?'harf \'athf (dan)':'harf \'athf (lalu/maka)',kind:'athf'});rest=r;continue;}
  if(c==='س'&&/^[يتن]/.test(r)&&r.length>=3){
   t.prefixes.push({form:'س',role:'harf istiqbal (akan)',kind:'istiqbal'});rest=r;continue;}
  if((c==='ب'||c==='ك'||c==='ل')&&(r.startsWith('ال')||nsGet(NS_NOUN_N,r)||nsGet(NS_DHAMIR_N,r)||(c==='ل'&&r.startsWith('ل')))){
   t.prefixes.push({form:c,role:'harf jar ('+({'ب':'dengan/di','ك':'seperti','ل':'untuk/milik'}[c])+')',kind:'jar'});
   rest=(c==='ل'&&r.startsWith('ل'))?'ال'+r.slice(1):r;continue;}
  if(c==='ل'&&/^[يتنأ]/.test(r)&&r.length>=4){
   t.prefixes.push({form:'ل',role:'lam ta\'lil (agar/untuk)',kind:'nashb'});rest=r;continue;}
  break;}
 t.stem0=rest;
 if(t.prefixes.length&&['لم','لا','نعم','بئس','إن','أن','ما','من','قد','إلا','حتي'].includes(rest)){
  t.kind='harf';t.sub=rest==='لم'?'harf jazm':rest==='نعم'||rest==='بئس'?'fi\'il madh/dzamm':'harf';
  if(rest==='نعم'||rest==='بئس'){t.kind='fiil';t.verbForm='madhi';t.madhDzamm=true;t.sub='fi\'il madhi jamid (madh/dzamm)';}
  t.norm=rest;t.conf='kuat';t.sharaf='Harf · mabni';t.stem=rest;t.definite=false;
  t.notes.push('Diawali harf \'athf yang menempel.');return t;}
 if(rest.startsWith('ال')&&rest.length>3)t.definite=true;
 let sp=nsStripPronoun(rest);
 if(nsSetHas(NS_VERB_N,rest))sp={stem:rest,pron:null};
 if(sp.pron&&sp.pron.form==='ي'&&/^[يتنأ]/.test(sp.stem)&&sp.stem.length>=3)sp={stem:rest,pron:null};
 let stem=sp.stem;t.pron=sp.pron;
 if(t.pron)t.definite=true;
 t.stem=stem;
 const bare=stem.replace(/^ال/,'');
 t.arti=nsGet(NS_NOUN_N,stem)||nsGet(NS_NOUN_N,'ال'+bare)||nsGet(NS_NOUN_N,bare)||({'رب':'Tuhan','ابن':'anak','اخ':'saudara','ام':'ibu','اب':'ayah','صاحب':'teman','اهل':'keluarga'}[bare])||(nsSetHas(NS_ADJ_N,bare)?'sifat: '+bare:'')||'';
 if(nsGet(NS_ZHARF_N,stem)||nsGet(NS_ZHARF_N,bare)){t.kind='zharf';t.sub='zharf';t.arti=nsGet(NS_ZHARF_N,stem)||nsGet(NS_ZHARF_N,bare);t.conf='kuat';}
 if(['كنت','كانوا','كانت','كنتم','كنتن','كنا','يكون','تكون','أكون','نكون','يكن','تكن','أكن','ليست','ليسوا','أصبحت','أمسى','صارت','صاروا'].includes(bare)){
  t.kind='fiil';t.sub='fi\'il naqis nasikh (kana dan saudaranya)';t.verbForm=/^[يتنأ]/.test(bare)?'mudhari':'madhi';
  t.faIlAttached=/ت$/.test(bare)?'ت':null;t.arti='adalah / dahulu';t.conf='kuat';}
 // fi'il kana/kada
 if(nsGet(NS_KANA_N,bare)||nsGet(NS_KANA_N,stem)){t.kind='fiil';t.sub='fi\'il naqis nasikh (kana dan saudaranya)';t.verbForm='madhi';t.arti=nsGet(NS_KANA_N,bare)||nsGet(NS_KANA_N,stem);t.conf='kuat';}
 else if(nsGet(NS_KADA_N,bare)){t.kind='fiil';t.sub='fi\'il muqarabah (kada dan saudaranya)';t.verbForm='madhi';t.arti=nsGet(NS_KADA_N,bare);t.conf='kuat';}
 // deteksi fi'il
 const nounGuard=new Set('يوم يد يمين يسار تمر تفاح ناس نور نار نهر بحر باب دار مال حال قال'.split(' '));
  const bareAdj=bare.replace(/ا$/,'');
  const amrSet=new Set('كن اعمل اعملوا اهد زد آت اكتب اقرأ اذهب اجلس قل خذ كل اشرب اسمع انظر اعلم اتق اصبر اشكر ادع صل صم قم نم سر قف احفظ افهم اعمل اترك احذر الزم اجتهد'.split(' '));
  let isVerb=false;
  if(!t.definite&&amrSet.has(bare)){isVerb=true;t.verbForm='amr';}
 if(t.kind!=='fiil'&&t.kind!=='zharf'){
   if(nsSetHas(NS_VERB_N,bare)||nsSetHas(NS_VERB_N,stem))isVerb=true;
   if(t.pron&&/^[يتنأ]/.test(stem)&&stem.length>=4&&!nsSetHas(NS_ADJ_N,stem)){isVerb=true;t.definite=false;}
   if(t.pron&&(nsSetHas(NS_VERB_N,stem)||['جزا','هدا','دعا','رما','مشا'].includes(stem))){isVerb=true;t.definite=false;} // يرحمنا، يكتبه: fi'il + dhamir maf'ul
  // mudhari': awalan ي/ت/أ/ن, bukan isim ber-al/tanwin
  if(!t.definite&&!t.tanwin&&/^[يتنأ]/.test(bare)&&bare.length>=4&&!nounGuard.has(bare)&&!nsSetHas(NS_ADJ_N,bare)&&!nsSetHas(NS_ADJ_N,bareAdj)&&!/^.ا.{2}$/.test(bareAdj)){
   // pola يستفعل ينفعل يفتعل يتفعل يتفاعل يفاعل يفعل
   if(/^[يتنأ](ست|ن|ت|ا)?/.test(bare))isVerb=true;}
  // madhi dengan dhamir fa'il menempel: كتبت كتبنا كتبوا كتبتم كتبتن كتبن
  const madhiSuf=bare.match(/^(.{3,})(تما|تم|تن|نا|وا|تا|ت|ن)$/);
   if(!t.definite&&!t.tanwin&&madhiSuf&&bare.length>=4&&!/ة$/.test(bare)&&!/(ون|ين|ان)$/.test(bare)&&!nsSetHas(NS_ADJ_N,bareAdj)){
   const core=madhiSuf[1];
   if(nsSetHas(NS_VERB_N,core)||core.length>=3){isVerb=true;t.faIlAttached=madhiSuf[2];}}
  // pola mazid khas fi'il
  if(!t.definite&&!t.tanwin&&/^(است|ان|ا.ت|ت.ا)/.test(bare)&&bare.length>=5&&!/^(استغفار|انكسار|اجتماع|اتفاق|اختلاف|اعتقاد|انتقال|انتصار|تعاون|تشاور|تقابل|تحادث|تقدم|تأخر|تحرك|توقف|تذكر)$/.test(bare))isVerb=true;
   if(t.definite||t.tanwin)isVerb=false;
   if((nsSetHas(NS_ADJ_N,bare)||nsSetHas(NS_ADJ_N,bareAdj))&&!nsSetHas(NS_VERB_N,bare))isVerb=false;
   if(/(ان|ين|ون)$/.test(bare)&&bare.length>=5&&!nsSetHas(NS_VERB_N,bare))isVerb=false;
 }
 if(isVerb){
  t.kind='fiil';
   if(/^[يتنأ]/.test(bare)&&/(وا|ون|ين)$/.test(bare))t.verbForm='mudhari';
   else if(/^أُ/.test(raw)||['يلد','يكن','يجز','ير','يقل','تكن','أكن'].includes(bare))t.verbForm='mudhari';
   else if(t.verbForm==='amr'){}
   else if(/^أ/.test(bare)&&bare.length===4&&nsSetHas(NS_VERB_N,bare.slice(1))&&!nsSetHas(NS_VERB_N,bare))t.verbForm='mudhari';
   else if(/^[يتنأ]/.test(bare)&&bare.length>=4&&!t.faIlAttached&&!/^(است|ان|ا.ت|ت.ا)/.test(bare.slice(1))){
   // bedakan mudhari' vs madhi berawalan hamzah (أكل، أخذ)
   if(/^[يتن]/.test(bare)||/^أ(ست|ن|ت)/.test(bare)||bare.length>=5&&/^أ/.test(bare)&&!nsSetHas(NS_VERB_N,bare))t.verbForm='mudhari';
   else t.verbForm='madhi';
  }else t.verbForm='madhi';
  if(/^(اكتب|اقرأ|اذهب|اجلس|قل|خذ|كل|اشرب|اسمع|انظر|اعلم|اتق|اصبر|اشكر|ادع|صل|صم|قم|نم|سر|قف)$/.test(bare))t.verbForm='amr';
  // mabni majhul dari harakat: dhammah awal + kasrah sebelum akhir (madhi) / dhammah + fathah (mudhari')
  if(/^[^ً-ٰٟ][ُ]/.test(raw)&&/[ِ][^ً-ٰٟ][ً-ٰٟ]?$/.test(raw))t.passive=true;
  if(t.verbForm==='mudhari'&&/^[^ً-ٰٟ][ُ]/.test(raw)&&/[َ][^ً-ٰٟ][ً-ٰٟ]?$/.test(raw))t.passive=true;
  t.sub='fi\'il '+t.verbForm+(t.passive?' mabni majhul':'');
  t.conf=nsSetHas(NS_VERB_N,bare)?'kuat':'perkiraan';
 }
 if(t.kind==='isim'||t.kind==='zharf'){
  if(nsSetHas(NS_ADJ_N,bare))t.sub='isim sifat';
  else if(t.definite)t.sub='isim ma\'rifah';
  else t.sub='isim nakirah';
 }
  if(/^(أبو|أخو|حمو|فو|ذو)$/.test(bare))t.asmaKhamsah='marfu';
  else if(/^(أبا|أخا|حما|فا|ذا)$/.test(bare)&&t.pron)t.asmaKhamsah='manshub';
  else if(/^(أبي|أخي|حمي|في|ذي)$/.test(bare)&&t.pron&&t.pron.form!=='ي')t.asmaKhamsah='majrur';
  t.root=nsRootGuess(stem,t.kind);
 let pat=nsPattern(stem,t.kind,raw,t.verbForm);
  const _patOv={'محمد':'isim maf\'ul · wazan مفعّل','معلم':'isim fa\'il · wazan مفعّل','مؤمن':'isim fa\'il · wazan مفعل','مسلم':'isim fa\'il · wazan مفعل','مجتهد':'isim fa\'il · wazan مفتعل','محسن':'isim fa\'il · wazan مفعل','مخلص':'isim fa\'il · wazan مفعل','مشرك':'isim fa\'il · wazan مفعل','منافق':'isim fa\'il · wazan مفاعل','مذنب':'isim fa\'il · wazan مفعل','مطيع':'isim fa\'il · wazan مفعل','مسرع':'isim fa\'il · wazan مفعل','مكرم':'isim fa\'il · wazan مفعل','مستغفر':'isim fa\'il · wazan مستفعل','رب':'isim · wazan فعل'};
  if(_patOv[bare.replace(/ا$/,'')])pat=_patOv[bare.replace(/ا$/,'')];
 if(['مسجد','مكتب','مجلس','منزل','مطبخ','مدرسة','مكتبة','مستشفى'].includes(bare))pat='isim makan · wazan مفعل/مفعلة';
 t.sharaf=(t.kind==='fiil'?'Fi\'il '+t.verbForm+' · ':'')+pat+(t.root?' · akar perkiraan '+t.root:'');
 if(t.pron)t.notes.push('Akhiran -'+t.pron.form+' adalah dhamir muttashil ('+t.pron.arti+').');
 t.prefixes.forEach(p=>t.notes.push('Awalan '+p.form+' : '+p.role+'.'));
 if(t.definite&&rest.startsWith('ال'))t.notes.push('Berawalan al- : isim ma\'rifah.');
 if(t.tanwin)t.notes.push('Bertanwin: tanda isim nakirah.');
 return t;}
function nsTanda(t,cs){
 if(t.kind==='fiil'&&/^[يت]/.test(t.stem||t.norm)&&/(ون|ين|ان)$/.test(t.stem||t.norm)&&(t.stem||t.norm).length>=6)return cs==='marfu'?'tsubut nun (af\'al khamsah)':'hadzf nun (af\'al khamsah)';
 if(t.kind==='fiil'&&/وا$/.test(t.stem||t.norm))return'hadzf nun (af\'al khamsah)';
 if(t.kind==='fiil'&&/[يوا]$/.test(t.stem||t.norm))return'dhammah muqaddarah (fi\'il mu\'tal akhir)';
 // tanda i'rab menurut bentuk akhir kata
 const s=t.stem||t.norm,bare=s.replace(/^ال/,'');
 if(t.kind==='dhamir'||t.kind==='isyarah'||t.kind==='maushul')return'mabni, mahalnya '+(cs||'');
 if(/(ون)$/.test(bare)&&bare.length>=5)return cs==='marfu'?'waw (jamak mudzakkar salim)':'ya (jamak mudzakkar salim)';
 if(/(ين)$/.test(bare)&&bare.length>=5)return'ya (mutsanna/jamak mudzakkar salim)';
  if(/(ان)$/.test(bare)&&bare.length>=5&&!/^(عطشان|غضبان|كسلان|سكران|شبعان|جوعان|فرحان|يقظان|إنسان|شيطان|سلطان|قرآن|بيان|لسان|زمان|مكان|أمان|إيمان|إحسان|برهان|عنوان|ديوان|ميزان|رحمن|سبحان)$/.test(bare))return cs==='marfu'?'alif (mutsanna)':'ya (mutsanna)';
  if(/ات$/.test(bare)&&bare.length>=5)return cs==='marfu'?'dhammah (jamak mu\'annats salim)':'kasrah (jamak mu\'annats salim)';
  if(t.asmaKhamsah)return cs==='marfu'?'waw (asma\'ul khamsah)':cs==='manshub'?'alif (asma\'ul khamsah)':'ya (asma\'ul khamsah)';
  if(t.pron&&t.pron.form==='ي'&&t.kind==='isim')return'harakat muqaddarah (mudhaf kepada ya mutakallim)';
 if(nsSetHas(NS_MAMNU_N,bare)&&!t.definite&&!t.pron)return cs==='marfu'?'dhammah (mamnu\' minash-sharf)':'fathah (mamnu\' minash-sharf)';
 if(/ى$/.test(bare))return'dhammah/fathah/kasrah muqaddarah (isim maqshur)';
  if(/ي$/.test(bare)&&bare.length>=4&&!t.pron)return cs==='manshub'?'fathah (isim manqush)':'harakat muqaddarah (isim manqush)';
 return{marfu:'dhammah',manshub:'fathah',majrur:'kasrah',majzum:'sukun'}[cs]||'';}
function nsRoleLabel(t,role,cs){
 if(!cs)return role;
 return role+' · '+cs+' '+nsTanda(t,cs);}
function nsAnalyze(input){
 const rawTokens=String(input||'').trim().split(/\s+/).filter(Boolean);
 if(!rawTokens.length)return null;
 const toks=rawTokens.map(nsMorph);
 // konstruksi khusus yang sering di kitab, dikenali sebelum kaidah umum
 const _b=t=>(t.stem||t.norm||'').replace(/^ال/,'');const bareVerb=t=>(t.stem||t.norm||'');
 if(toks.length>=3&&toks[0].norm==='ما'&&/^أ.{3}$/.test(_b(toks[1]))&&nsSetHas(NS_ADJ_N,_b(toks[1]))&&toks[2].definite){
  toks[0].kind='isim';toks[0].sub='isim istifham ta\'ajjub (ma at-ta\'ajjubiyyah)';toks[0].arti='betapa';
  toks[1].kind='fiil';toks[1].verbForm='madhi';toks[1].sub='fi\'il madhi ta\'ajjub';toks[1].taajjub=true;
  toks[1].sharaf='Fi\'il madhi ta\'ajjub · wazan أفعل';}
 if(toks.length>=3&&['طلب','علم','صبر','شكر','ذكر','حفظ','فهم','عمل','كلام','سلام','جهاد','حج','صوم','زكاة'].includes(_b(toks[0]))&&toks[0].kind==='fiil'&&toks[1].definite&&toks[1].kind==='isim'&&toks[2].kind==='isim'&&!toks[2].definite){
  toks[0].kind='isim';toks[0].sub='masdar (mudhaf)';toks[0].verbForm=null;
  toks[0].sharaf='Masdar · akar perkiraan '+(toks[0].root||'');
  toks[0].notes.push('Di sini dibaca masdar sebagai mubtada\' mudhaf (seperti hadits thalabul \'ilmi faridhah); tanpa harakat bacaan fi\'il juga mungkin, konteks menentukan.');}
 if(toks.length>=2&&['من','ما','مهما','متي','أينما','كيفما','حيثما'].includes(toks[0].norm)&&toks[1].kind==='fiil'&&!toks[1].taajjub&&!toks.some(t=>t.norm==='إلا'||t.norm==='الا')&&(toks[0].norm!=='ما'||toks[1].verbForm==='mudhari'||toks.slice(2).some(t=>t.kind==='fiil'))){
  toks[0].kind='isim';toks[0].sub='isim syarth';toks[0].syarth=true;toks[0].arti='siapa/apa saja yang';
  toks[0].sharaf='Isim syarth · mabni';toks[1].syarthVerb=true;
  const jw=toks.slice(2).find(t=>t.kind==='fiil');if(jw)jw.jawabSyarth=true;}
 if(toks.length>=3&&toks[0].kind==='fiil'&&/^أ.{3}$/.test(_b(toks[0]))&&toks[1].definite&&toks[2].root&&toks[0].root&&toks[2].root===toks[0].root){
  toks[0].verbForm='amr';toks[0].sub='fi\'il amr';
  toks[0].notes.push('Dibaca fi\'il amr karena sesudahnya maf\'ul bih dan maf\'ul muthlaq seakar.');}
 if(toks[0]&&toks[0].norm==='حسبنا'&&toks[1]&&toks[1].definite){
  toks[0].kind='isim';toks[0].sub='isim (mudhaf)';toks[0].verbForm=null;toks[0].definite=true;toks[0].sharaf='Isim · mudhaf · akar perkiraan ح-س-ب';}
 if(toks.length===3&&toks[0].norm==='ما'&&toks[1].kind==='fiil'&&toks[1].verbForm==='madhi'&&toks[2].definite){
  toks[0].kind='maushul';toks[0].sub='isim maushul';toks[0].arti='apa yang';toks[0].sharaf='Isim maushul · mabni';}
 if(toks[0]&&toks[0].norm==='كل'&&toks[1]&&toks[1].final&&toks[1].final.cs==='majrur'){
  toks[0].kind='isim';toks[0].sub='isim (mudhaf)';toks[0].verbForm=null;toks[0].sharaf='Isim · mudhaf';}
 toks.forEach((t,i)=>{
  if(['اهدنا','زدني','آتنا','اهدني','اغفر','ارحمنا','انصرنا'].includes(t.norm)){t.kind='fiil';
   t.verbForm='amr';t.sub='fi\'il amr';t.faIlAttached=null;t.sharaf='Fi\'il amr · akar perkiraan '+(t.root||'');}
  if(['ربنا','ربي','رب'].includes(t.norm)&&toks[i+1]&&toks[i+1].kind==='fiil')t.munadaMudhaf=true;
  if(/^إيا/.test(t.norm)||/^ايا/.test(t.norm))t.dhamirNashb=true;
  if(t.kind==='fiil'&&/ت$/.test(t.norm)&&toks[i+1]&&toks[i+1].kind==='isim'&&/ات$/.test((toks[i+1].stem||''))){
   t.faIlAttached=null;t.taTanits=true;t.notes.push('Ta di akhir fi\'il adalah ta\' ta\'nits sakinah; fa\'ilnya isim sesudahnya.');}
 });
 toks.forEach((t,i)=>{ // ما sesudah isim + fi'il = isim maushul (خير الكلام ما قل ودل)
  if(t.norm==='ما'&&i>0&&toks[i-1].kind==='isim'&&toks[i+1]&&toks[i+1].kind==='fiil'){
   t.kind='maushul';t.sub='isim maushul';t.arti='yang / apa yang';t.sharaf='Isim maushul · mabni';
   const v=toks[i+1];if(v.verbForm==='amr'){v.verbForm='madhi';v.sub='fi\'il madhi';v.sharaf='Fi\'il madhi · tsulatsi mujarrad (فعل) · akar perkiraan '+(v.root||'');}}});
 // gabungan ما زال / ما دام / لا الناهية / إن الشرطية dari konteks
 let expect=null; // {type:'jar'|'ismInna'|'khabarInna'|'ismKana'|'khabarKana'|'verbJazm'|'verbNashb'|'munada'|'mustatsna'|'fail'|'naibFail'}
 let verbSeen=false,subjectDone=false,objectDone=false,mubtadaIdx=-1,khabarDone=false,clauseComplete=false;
 let prevNoun=null,prevRole='',prevCase='',lastVerb=null,sentenceType='',nidaSeen=false;
 const setRole=(t,role,cs,conf,note)=>{t.role=role;t.cs=cs;t.nahwu=nsRoleLabel(t,role,cs);if(conf)t.conf=conf;if(note)t.notes.push(note);};
 toks.forEach((t,i)=>{
  const next=toks[i+1],prev=toks[i-1];
  const hasAthf=t.prefixes.some(p=>p.kind==='athf');
  const hasJar=t.prefixes.some(p=>p.kind==='jar');
  const hasNashb=t.prefixes.some(p=>p.kind==='nashb');
  // --- awalan jar menempel: kata ini ism majrur ---
   if(i===0&&hasAthf&&t.definite&&t.final&&t.final.cs==='majrur'){
    setRole(t,'Ism majrur (waw qasam)','majrur','kuat','Waw di awal adalah waw qasam (harf jar untuk sumpah), menjarkan isim sesudahnya.');
    prevNoun=t;prevRole='majrur';prevCase='majrur';return;}
   if(hasJar&&(t.kind==='isim'||t.kind==='zharf'||t.kind==='dhamir')){
   setRole(t,'Ism majrur','majrur','kuat','Dijarkan oleh harf jar yang menempel di awalnya.');
    if(mubtadaIdx>=0&&!khabarDone&&i<=mubtadaIdx+1){t.notes.push('Jar-majrur ini berkedudukan khabar mubtada\', mahalnya marfu\'.');khabarDone=true;clauseComplete=true;}
    else if(i<=1&&mubtadaIdx<0&&next&&next.kind==='isim'&&!next.definite){t.notes.push('Jar-majrur di awal berkedudukan khabar muqaddam; isim nakirah sesudahnya mubtada\' muakhkhar.');expect={type:'mubtadaMuakhkhar'};prevNoun=t;prevRole='majrur';prevCase='majrur';return;}
   prevNoun=t;prevRole='majrur';prevCase='majrur';expect=null;return;}
   if(hasNashb&&(t.kind==='fiil'||/^[يتنأ]/.test(t.stem||''))){
    t.kind='fiil';t.verbForm='mudhari';
    setRole(t,'Fi\'il mudhari\'','manshub','kuat','Dinashabkan lam ta\'lil (an mudhmarah); fa\'ilnya dhamir mustathir.');
    t.sharaf='Fi\'il mudhari\' · akar perkiraan '+(t.root||'');verbSeen=true;lastVerb=t;subjectDone=true;expect={type:'object'};return;}
  // --- kata tugas ---
  if(t.kind==='harf'){
   if(t.norm==='أن'&&next&&next.kind==='fiil'){setRole(t,'Harf nashb (an mashdariyyah)',null,'kuat','Menashabkan fi\'il mudhari\'; an + fi\'il ditakwil masdar.');expect={type:'verbNashb'};return;}
   if(t.norm==='إن'&&next&&next.kind==='fiil'){setRole(t,'Harf syarth dan jazm',null,'kuat','In syarthiyyah menjazmkan fi\'il syarth dan jawabnya.');expect={type:'verbJazm'};return;}
   if((t.norm==='ما'||t.norm==='لا')&&next&&next.kind==='fiil'&&next.verbForm==='madhi'){setRole(t,'Harf nafi',null,'kuat','Menafikan fi\'il madhi, tidak mengubah i\'rab.');return;}
   if(['كيف','أين','متي','أني'].includes(t.norm)&&next&&next.kind!=='fiil'){
    setRole(t,'Khabar muqaddam (isim istifham)','marfu','kuat','Kata tanya berkedudukan khabar muqaddam, mahalnya marfu\'; isim sesudahnya mubtada\' muakhkhar.');
    t.nahwu='Khabar muqaddam · mabni, mahalnya marfu';t.sharaf='Isim istifham · mabni';expect={type:'mubtadaMuakhkhar'};return;}
   if(['ما','ماذا','من'].includes(t.norm)&&i===0&&next&&(next.kind==='isim'||next.kind==='isyarah'||next.kind==='dhamir')){
    setRole(t,'Mubtada\' (isim istifham)','marfu','kuat','Isim istifham di awal berkedudukan mubtada\', mahalnya marfu\'.');
    t.nahwu='Mubtada\' (isim istifham) · mabni, mahalnya marfu';t.sharaf='Isim istifham · mabni';mubtadaIdx=i;sentenceType='Jumlah ismiyyah (istifham)';expect={type:'khabarIstifham'};return;}
   if(nsGet(NS_JAR_N,t.norm)!==undefined&&t.norm!=='حتي'&&t.norm!=='كي'){setRole(t,'Harf jar',null,'pasti','Menjarkan isim sesudahnya.');expect={type:'jar'};return;}
   if(nsGet(NS_INNA_N,t.norm)!==undefined||((t.norm==='ان'||t.norm==='أن')&&next&&next.kind!=='fiil')){setRole(t,'Harf nasikh',null,'pasti','Menashabkan mubtada\' menjadi ism-nya dan merafa\'kan khabar.');expect={type:'ismInna'};return;}
   if(t.norm==='لم'||t.norm==='لما'){setRole(t,'Harf jazm dan nafi',null,'pasti','Menjazmkan fi\'il mudhari\' sesudahnya.');expect={type:'verbJazm'};return;}
   if(t.norm==='لن'){setRole(t,'Harf nashb dan nafi',null,'pasti','Menashabkan fi\'il mudhari\' sesudahnya.');expect={type:'verbNashb'};return;}
   if(t.norm==='أن'&&next&&next.kind==='fiil'){setRole(t,'Harf nashb (an mashdariyyah)',null,'kuat','Menashabkan fi\'il mudhari\'; an + fi\'il ditakwil masdar.');expect={type:'verbNashb'};return;}
   if(t.norm==='إن'&&next&&next.kind==='fiil'){setRole(t,'Harf syarth dan jazm',null,'kuat','In syarthiyyah menjazmkan fi\'il syarth dan jawabnya.');expect={type:'verbJazm'};return;}
   if(t.norm==='لا'&&next&&next.kind==='fiil'&&next.verbForm==='mudhari'){setRole(t,'La nahiyah (larangan)',null,'kuat','Menjazmkan fi\'il mudhari\' sesudahnya.');expect={type:'verbJazm'};return;}
   if(t.norm==='يا'){nidaSeen=true;setRole(t,'Harf nida',null,'pasti','Memanggil munada sesudahnya.');expect={type:'munada'};return;}
   if(t.norm==='إلا'||t.norm==='الا'){setRole(t,'Harf istitsna',null,'pasti','Mengecualikan mustatsna sesudahnya.');expect={type:'mustatsna'};return;}
   if(t.expectJazm){setRole(t,'Hamzah istifham + lam jazm',null,'pasti','Lam menjazmkan fi\'il mudhari\' sesudahnya.');expect={type:'verbJazm'};return;}
   if(t.expectJar){setRole(t,'Lam muzahlaqah + harf jar',null,'kuat','Lam taukid muzahlaqah, lalu fi menjarkan isim sesudahnya.');expect={type:'jar'};return;}
   if(t.norm==='حتي'&&next&&next.kind==='fiil'){setRole(t,'Harf nashb (hatta)',null,'kuat','Hatta menashabkan fi\'il mudhari\' sesudahnya (an mudhmarah).');expect={type:'verbNashb'};return;}
   if(t.norm==='لا'&&next&&(next.kind==='isim'||next.kind==='zharf')&&!next.definite){
    setRole(t,'La nafiyah lil-jins',null,'kuat','La nafiyah lil-jins menashabkan ism-nya; khabarnya sering mahdzuf (mawjud).');
    expect={type:'ismLa'};return;}
   if(t.norm==='هل'){setRole(t,'Harf istifham',null,'pasti','Kata tanya ya/tidak, tidak mengubah i\'rab.');return;}
   if(nsGet(NS_ATHF_N,t.norm)!==undefined&&i>0){setRole(t,'Harf \'athf',null,'kuat','Menghubungkan ma\'thuf sesudahnya dengan yang sebelumnya.');expect={type:'athf'};return;}
   setRole(t,t.sub||'Harf',null,t.conf);return;}
  // --- fi'il ---
  if(t.kind==='fiil'){
   const isKana=/kana/.test(t.sub),isKada=/kada/.test(t.sub);
    if(expect&&expect.type==='verbJazm'&&t.verbForm==='madhi'){setRole(t,'Fi\'il syarth',null,'kuat','Fi\'il syarth madhi: mabni, mahalnya jazm.');}
    else if(expect&&expect.type==='verbJazm'){setRole(t,'Fi\'il mudhari\'','majzum','kuat','Majzum karena harf jazm sebelumnya; tanda jazmnya sukun (atau membuang huruf \'illat/nun).');if(t.verbForm!=='mudhari'){t.verbForm='mudhari';t.sharaf='Fi\'il mudhari\' · akar perkiraan '+(t.root||'');}}
   else if(expect&&expect.type==='verbNashb'){setRole(t,'Fi\'il mudhari\'','manshub','kuat','Manshub karena harf nashb sebelumnya.');}
   else if(t.taajjub){setRole(t,'Fi\'il madhi ta\'ajjub',null,'kuat','Shighah ta\'ajjub af\'ala; fa\'ilnya dhamir mustathir huwa kembali kepada ma.');}
   else if(t.syarthVerb){setRole(t,'Fi\'il syarth',null,'kuat','Fi\'il syarth; bila madhi, mabni dan mahalnya jazm.');}
   else if(t.jawabSyarth){setRole(t,'Jawab syarth',null,'kuat','Jawab syarth; bila madhi, mabni dan mahalnya jazm.');}
   else if(t.madhDzamm){setRole(t,'Fi\'il madhi jamid (madh/dzamm)',null,'pasti','Fi\'il jamid untuk pujian/celaan; isim marfu\' sesudahnya fa\'ilnya.');}
   else if(t.verbForm==='madhi'){setRole(t,isKana?'Fi\'il naqis nasikh':isKada?'Fi\'il muqarabah':'Fi\'il madhi',null,'kuat','Fi\'il madhi mabni \'ala al-fath (bila tidak bersambung dhamir rafa\').');}
   else if(t.verbForm==='amr'){setRole(t,'Fi\'il amr',null,'kuat','Fi\'il amr mabni \'ala as-sukun; fa\'ilnya dhamir mustathir anta.');}
   else{setRole(t,'Fi\'il mudhari\'','marfu','kuat','Marfu\' selama tidak didahului \'amil nashb atau jazm.');}
   if(hasAthf)t.notes.push('Diawali harf \'athf: ma\'thuf pada fi\'il sebelumnya.');
   if(mubtadaIdx>=0&&!khabarDone&&i>mubtadaIdx){t.notes.push('Jumlah fi\'liyyah ini berkedudukan khabar mubtada\', mahalnya marfu\'.');khabarDone=true;}
   if(nidaSeen&&i<=2&&!subjectDone&&t.verbForm==='madhi'){t.verbForm='amr';t.role='Fi\'il amr';t.nahwu='Fi\'il amr';t.sub='fi\'il amr';t.sharaf='Fi\'il amr · bab if\'al (أفعل) · akar perkiraan '+(t.root||'');t.notes.push('Sesudah panggilan (nida), fi\'il ini dibaca perintah; fa\'ilnya dhamir mustathir anta.');}
   verbSeen=true;lastVerb=t;
   if(t.syarthVerb||t.jawabSyarth||t.madhDzamm){subjectDone=false;objectDone=false;}
   if(t.madhDzamm)t.sharaf='Fi\'il madhi jamid · mabni';
   if(isKana)expect={type:'ismKana'};
   else if(isKada)expect={type:'ismKada'};
   else if(t.verbForm==='amr'){subjectDone=true;expect={type:'object'};}
   else if(t.faIlAttached){t.notes.push('Akhiran -'+t.faIlAttached+' adalah dhamir fa\'il yang menempel; fa\'ilnya sudah ada.');subjectDone=true;expect={type:'object'};}
   else if(t.verbForm==='amr'){subjectDone=true;expect={type:'object'};}
    else if(prev&&prev.kind==='maushul'){expect={type:'fail'};}
    else if(mubtadaIdx>=0&&khabarDone&&!t.madhDzamm){t.notes.push('Fa\'ilnya dhamir mustathir yang kembali kepada mubtada\'.');subjectDone=true;expect={type:'object'};}
   else if(t.verbForm==='mudhari'&&/^[أن]/.test(bareVerb(t))){t.notes.push('Fa\'ilnya dhamir mustathir '+(bareVerb(t)[0]==='أ'?'ana (saya)':'nahnu (kami)')+'.');subjectDone=true;expect={type:'object'};}
   else expect={type:t.passive?'naibFail':'fail'};
   if(!sentenceType)sentenceType=(mubtadaIdx>=0?'Jumlah ismiyyah (khabarnya jumlah fi\'liyyah)':'Jumlah fi\'liyyah');
   return;}
  // --- isim / dhamir / isyarah / maushul / zharf ---
  const bare=(t.stem||t.norm).replace(/^ال/,'');
  const bareAdj=bare.replace(/ا$/,'');  const isAdj=nsSetHas(NS_ADJ_N,bare)||nsSetHas(NS_ADJ_N,bareAdj)||/^(مست.{3}|مفتعل|منفعل|متفعل)$/.test(bareAdj)||/^(م.{2}و.|.{1}ا.{2}|.{2}ي.|م.{3}ا?)$/.test(bare)&&nsSetHas(NS_ADJ_N,bareAdj);
  // idhafah: kata sebelumnya mudhaf-prone, nakirah tanpa tanwin, kata ini ma'rifah
  if(expect&&(expect.type==='verbJazm'||expect.type==='verbNashb')&&/^[يتنأ]/.test(bare)){
   t.kind='fiil';t.verbForm='mudhari';t.sub='fi\'il mudhari';
   setRole(t,'Fi\'il mudhari\'',expect.type==='verbJazm'?'majzum':'manshub','kuat','Fi\'il mudhari\' sesudah \'amil '+(expect.type==='verbJazm'?'jazm':'nashb')+'.');
   t.sharaf='Fi\'il mudhari\' · akar perkiraan '+(t.root||'');verbSeen=true;lastVerb=t;
   subjectDone=/^[أن]/.test(bare);expect=subjectDone?{type:'object'}:{type:'fail'};return;}
  if(t.jarPron){
   setRole(t,'Jar-majrur (harf jar + dhamir)','majrur','kuat','Harf jar + dhamir muttashil, mahalnya jar.');
   t.nahwu='Jar-majrur · mahalnya jar';prevNoun=t;prevRole='majrur';prevCase='majrur';return;}
  if(t.munadaMudhaf){
   setRole(t,'Munada mudhaf','manshub','kuat','Munada mudhaf hukumnya manshub; harf nida-nya mahdzuf (ya).');
   prevNoun=t;prevRole='munada';prevCase='manshub';return;}
  if(t.dhamirNashb){
   setRole(t,'Maf\'ul bih muqaddam','manshub','kuat','Dhamir nashb munfashil berkedudukan maf\'ul bih yang didahulukan.');
   t.nahwu='Maf\'ul bih muqaddam · mabni, mahalnya manshub';objectDone=true;prevNoun=t;prevRole='maful';prevCase='manshub';return;}
  if(expect&&expect.type==='ismLa'){
   setRole(t,'Ism la nafiyah lil-jins','manshub','kuat','Ism la nafiyah lil-jins; bila mufrad mabni \'ala al-fath, mahalnya nashb. Khabarnya mahdzuf.');
   prevNoun=t;prevRole='ismLa';prevCase='manshub';expect=null;return;}
  if(prevRole==='ismLa'&&expect&&expect.type==='mustatsna'){}
  const prevIsMudhaf=prevNoun&&prev===prevNoun&&!prevNoun.tanwin&&!prevNoun.definite&&!['dhamir','isyarah','maushul'].includes(prevNoun.kind)&&
    (nsSetHas(NS_MUDHAF_N,(prevNoun.stem||'').replace(/^ال/,''))||(t.definite&&prevRole!=='naat'&&prevNoun.kind!=='zharf'));
  if(expect&&expect.type==='jar'){
   setRole(t,t.kind==='dhamir'?'Dhamir, mahalnya jar':'Ism majrur','majrur','kuat','Majrur karena harf jar sebelumnya.');
    if(mubtadaIdx>=0&&!khabarDone){t.notes.push('Jar-majrur berkedudukan khabar mubtada\', mahalnya marfu\'.');khabarDone=true;clauseComplete=true;}
    else if(i<=1&&mubtadaIdx<0&&next&&next.kind==='isim'&&!next.definite){t.notes.push('Jar-majrur di awal berkedudukan khabar muqaddam; isim nakirah sesudahnya mubtada\' muakhkhar.');prevNoun=t;prevRole='majrur';prevCase='majrur';expect={type:'mubtadaMuakhkhar'};return;}
   prevNoun=t;prevRole='majrur';prevCase='majrur';expect=null;return;}
  if(expect&&expect.type==='athf'){
   const cs=prevCase||'marfu';
   setRole(t,'Ma\'thuf',''+cs,'kuat','Ma\'thuf mengikuti i\'rab kata sebelumnya ('+cs+').');
   prevNoun=t;prevRole='athf';expect=null;return;}
  if(hasAthf&&prevNoun&&prevRole!==''){
   setRole(t,'Ma\'thuf',prevCase||'marfu','kuat','Diawali harf \'athf, mengikuti i\'rab kata sebelumnya.');
   prevNoun=t;prevRole='athf';return;}
   if(expect&&expect.type==='mubtadaMuakhkhar'){
    setRole(t,'Mubtada\' muakhkhar','marfu','kuat','Mubtada\' yang diakhirkan; khabarnya mendahului (syibh jumlah / kata tanya).');
    mubtadaIdx=i;khabarDone=true;clauseComplete=true;prevNoun=t;prevRole='mubtada';prevCase='marfu';expect=null;return;}
   if(expect&&expect.type==='khabarIstifham'){
    setRole(t,'Khabar','marfu','kuat','Khabar bagi isim istifham yang berkedudukan mubtada\'.');
    khabarDone=true;clauseComplete=true;prevNoun=t;prevRole='khabar';prevCase='marfu';expect=null;return;}
   if(expect&&expect.type==='makhshush'){
    setRole(t,'Mubtada\' muakhkhar (makhshush bil-madh/dzamm)','marfu','kuat','Isim yang dikhususkan pujian/celaan; berkedudukan mubtada\' muakhkhar, khabarnya jumlah ni\'ma/bi\'sa.');
    khabarDone=true;clauseComplete=true;prevNoun=t;prevRole='mubtada';prevCase='marfu';expect=null;return;}
   if(t.syarth){
    setRole(t,'Isim syarth (mubtada\')','marfu','kuat','Isim syarth mabni, mahalnya marfu\' sebagai mubtada\'; khabarnya jumlah syarth.');
    t.nahwu='Isim syarth · mabni, mahalnya marfu (mubtada\')';mubtadaIdx=i;prevNoun=t;prevRole='mubtada';prevCase='marfu';return;}
   if(prevRole==='munada'&&(t.kind==='maushul'||t.kind==='isyarah')){
    setRole(t,'Na\'at munada','manshub','kuat','Na\'at bagi munada, mahalnya nashb.');
    t.nahwu='Na\'at munada · mabni, mahalnya manshub';prevNoun=t;prevRole='naat';prevCase='manshub';return;}
   if(expect&&expect.type==='munada'){
   const mudhafNext=next&&(next.definite||next.pron);
   setRole(t,'Munada',mudhafNext?'manshub':null,'kuat',mudhafNext?'Munada mudhaf hukumnya manshub.':'Munada mufrad \'alam/nakirah maqshudah mabni \'ala adh-dhamm, mahalnya nashb.');
   prevNoun=t;prevRole='munada';prevCase='manshub';expect=null;return;}
   if(expect&&expect.type==='mustatsna'){
    if(prevRole==='ismLa'||toks.some(x=>x.role==='Ism la nafiyah lil-jins')){
     setRole(t,'Badal (mustatsna)','marfu','kuat','Sesudah la nafiyah lil-jins dan illa, isim ini badal dari mahall ism la yang marfu\' (atau mustatsna manshub menurut sebagian i\'rab).');
     prevNoun=t;prevRole='badal';prevCase='marfu';expect=null;return;}
    if(verbSeen&&!subjectDone){ // istitsna mufarragh: ما جاء إلا محمد
     setRole(t,'Fa\'il','marfu','kuat','Istitsna mufarragh (kalam nafi, mustatsna minhu tidak disebut): isim sesudah illa mengikuti kedudukan kosongnya, di sini fa\'il marfu\'.');
     subjectDone=true;prevNoun=t;prevRole='fail';prevCase='marfu';expect={type:'object'};return;}
    if(verbSeen&&subjectDone&&!objectDone){
     setRole(t,'Maf\'ul bih','manshub','kuat','Istitsna mufarragh: isim sesudah illa berkedudukan maf\'ul bih.');
     objectDone=true;prevNoun=t;prevRole='maful';prevCase='manshub';expect=null;return;}
    setRole(t,'Mustatsna','manshub','kuat','Mustatsna sesudah illa dalam kalam tam mutsbat hukumnya manshub.');
   prevNoun=t;prevRole='mustatsna';prevCase='manshub';expect=null;return;}
   if(t.kind==='zharf'&&expect&&(expect.type==='ismInna'||expect.type==='khabarInna')){
    const muqaddam=expect.type==='ismInna';
    setRole(t,muqaddam?'Khabar inna muqaddam (syibh jumlah)':'Khabar inna (syibh jumlah)','manshub','kuat','Zharf + mudhaf ilaih berkedudukan khabar inna, mahalnya marfu\'.');
    prevNoun=t;prevRole='khabar';prevCase='marfu';khabarDone=!muqaddam;clauseComplete=!muqaddam;
    expect=muqaddam?{type:'ismInnaMuakhkhar'}:null;return;}
   if(expect&&(expect.type==='ismInna'||expect.type==='ismKana'||expect.type==='ismKada')){
   const role=expect.type==='ismInna'?'Ism inna':expect.type==='ismKana'?'Ism kana':'Ism kada';
   const cs=expect.type==='ismInna'?'manshub':'marfu';
   setRole(t,role,cs,'kuat',role+' hukumnya '+cs+'.');
   prevNoun=t;prevRole=role;prevCase=cs;
   expect={type:expect.type==='ismInna'?'khabarInna':expect.type==='ismKana'?'khabarKana':'khabarKada'};return;}
   if(t.kind==='zharf'&&expect&&(expect.type==='ismInna'||expect.type==='khabarInna')){
    const muqaddam=expect.type==='ismInna';
    setRole(t,muqaddam?'Khabar inna muqaddam (syibh jumlah)':'Khabar inna (syibh jumlah)','manshub','kuat','Zharf + mudhaf ilaih berkedudukan khabar inna, mahalnya marfu\'.');
    prevNoun=t;prevRole='khabar';prevCase='marfu';khabarDone=!muqaddam;clauseComplete=!muqaddam;
    expect=muqaddam?{type:'ismInnaMuakhkhar'}:null;return;}
   if(expect&&(expect.type==='khabarInna'||expect.type==='khabarKana'||expect.type==='khabarKada')){
   if(prevIsMudhaf&&prevRole.startsWith('Ism')){/* kata ini mudhaf ilaih, khabar menyusul */}
   else{
    const role=expect.type==='khabarInna'?'Khabar inna':expect.type==='khabarKana'?'Khabar kana':'Khabar kada';
    const cs=expect.type==='khabarInna'?'marfu':'manshub';
    setRole(t,role,cs,'kuat',role+' hukumnya '+cs+'.');
    prevNoun=t;prevRole='khabar';prevCase=cs;khabarDone=true;clauseComplete=true;expect=null;return;}}
   const _prevBare=prevNoun?(prevNoun.stem||'').replace(/^ال/,''):'';
   const _strongMudhaf=['أبو','أخو','ذو','ابن','صاحب','أهل','كل','بعض','غير','قبل','بعد','عند','بين','لدي','مع','اسم','رب','خير','شر','أول','آخر','نفس','عين','جميع','مثل','نحو','دون','حول','ضد','بدل','أي'].includes(_prevBare);
   if(prevIsMudhaf&&(t.definite||t.pron||(t.final&&t.final.cs==='majrur')||t.kind==='maushul'||(_strongMudhaf&&(!isAdj||(t.final&&t.final.cs==='majrur'))))){
   setRole(t,'Mudhaf ilaih','majrur','kuat','Mudhaf ilaih selalu majrur; kata sebelumnya adalah mudhaf (tanpa tanwin/al-).');
   if(prevNoun)prevNoun.notes.push('Berkedudukan mudhaf bagi kata sesudahnya.');
   prevNoun=t;prevRole='mudhafIilaih';prevCase='majrur';
   if(expect&&(expect.type==='fail'||expect.type==='naibFail')){subjectDone=true;expect={type:'object'};}
   return;}
  if(t.kind==='zharf'){
   if(mubtadaIdx>=0&&!khabarDone){setRole(t,'Zharf, berkedudukan khabar','manshub','kuat','Zharf manshub, dan jumlahnya berkedudukan khabar mubtada\'.');khabarDone=true;clauseComplete=true;}
    else if(i===0&&next&&next.kind==='isim'&&!next.definite){setRole(t,'Zharf, berkedudukan khabar muqaddam','manshub','kuat','Zharf di awal berkedudukan khabar muqaddam; isim nakirah sesudahnya mubtada\' muakhkhar.');prevNoun=t;prevRole='zharf';prevCase='manshub';expect={type:'mubtadaMuakhkhar'};return;}
    else setRole(t,'Zharf zaman/makan','manshub','kuat','Zharf hukumnya manshub (atau mabni pada sebagian kata).');
   prevNoun=t;prevRole='zharf';prevCase='manshub';return;}
  if(expect&&(expect.type==='fail'||expect.type==='naibFail')){
   const role=expect.type==='naibFail'?'Na\'ib fa\'il':'Fa\'il';
   setRole(t,role,'marfu','kuat',role+' hukumnya marfu\'.');
    if(lastVerb&&lastVerb.madhDzamm){subjectDone=true;prevNoun=t;prevRole='fail';prevCase='marfu';expect={type:'makhshush'};return;}
    const _lazim=['جاء','ذهب','خرج','دخل','جلس','قام','نام','سافر','حضر','رجع','وصل','نجح','مات','ضحك','بكى','وقف','مشى','جرى','سقط','صعد','نزل','عاد','ظهر','كبر','صغر'].includes((lastVerb.stem||'').replace(/^ال/,''));
    if(lastVerb&&!_lazim&&!next&&!lastVerb.final&&lastVerb.verbForm==='madhi'&&!toks.some(x=>x.final)){
     t.conf='perkiraan';t.notes.push('Tanpa harakat pada fi\'il, bacaan pasif juga mungkin: bila fi\'ilnya mabni majhul (kutiba), kata ini na\'ib fa\'il.');}
   subjectDone=true;prevNoun=t;prevRole='fail';prevCase='marfu';expect={type:'object'};return;}
   if(lastVerb&&['قل','قال','يقول'].includes((lastVerb.stem||''))&&(t.kind==='dhamir'||t.kind==='isyarah')&&mubtadaIdx<0){
    setRole(t,'Mubtada\' (jumlah maqul qaul)','marfu','kuat','Jumlah sesudah qala berkedudukan maf\'ul bih (maqul qaul); kata ini mubtada\' di dalam jumlah itu.');
    t.nahwu='Mubtada\' (maqul qaul) · mabni, mahalnya marfu';mubtadaIdx=i;prevNoun=t;prevRole='mubtada';prevCase='marfu';return;}
   if(t.kind==='zharf'&&expect&&(expect.type==='ismInna'||expect.type==='khabarInna')){
    const muqaddam=expect.type==='ismInna';
    setRole(t,muqaddam?'Khabar inna muqaddam (syibh jumlah)':'Khabar inna (syibh jumlah)','manshub','kuat','Zharf + mudhaf ilaih berkedudukan khabar inna, mahalnya marfu\'.');
    prevNoun=t;prevRole='khabar';prevCase='marfu';khabarDone=!muqaddam;clauseComplete=!muqaddam;
    expect=muqaddam?{type:'ismInnaMuakhkhar'}:null;return;}
   if(expect&&expect.type==='ismInnaMuakhkhar'){
    setRole(t,'Ism inna muakhkhar','manshub','kuat','Ism inna yang diakhirkan sesudah khabar syibh jumlah.');
    prevNoun=t;prevRole='Ism inna';prevCase='manshub';khabarDone=true;clauseComplete=true;expect=null;return;}
   if(i===0&&t.final&&t.final.cs==='majrur'&&t.definite){
    setRole(t,'Na\'at / badal','majrur','perkiraan','Kata berharakat kasrah di awal potongan kalimat: na\'at/badal majrur mengikuti kata sebelumnya yang tidak ikut tertulis.');
    prevNoun=t;prevRole='naat';prevCase='majrur';return;}
   if(i===0&&t.norm==='سبحان'){
    setRole(t,'Maf\'ul muthlaq','manshub','kuat','Subhana: masdar manshub sebagai maf\'ul muthlaq (fi\'ilnya mahdzuf: usabbihu), berkedudukan mudhaf.');
    prevNoun=t;prevRole='maful';prevCase='manshub';return;}
   if(i===0&&t.final&&t.final.cs==='manshub'&&next&&(next.kind==='maushul'||next.definite)){
    setRole(t,'Badal / maf\'ul bih','manshub','perkiraan','Kata manshub di awal potongan: badal/maful dari kata sebelumnya yang tidak ikut tertulis; kata sesudahnya mudhaf ilaih.');
    prevNoun=t;prevRole='maful';prevCase='manshub';return;}
   if(prevNoun&&isAdj&&t.definite===prevNoun.definite&&['majrur','mudhafIilaih'].includes(prevRole)){
    setRole(t,'Na\'at',prevCase||'majrur','kuat','Na\'at mengikuti man\'utnya yang majrur.');
    prevNoun=t;prevRole='naat';return;}
   if(prevNoun&&prevRole==='majrur'&&['رب'].includes(bare)&&next&&next.definite){
    setRole(t,'Na\'at','majrur','kuat','Na\'at (mudhaf) mengikuti isim majrur sebelumnya; kata sesudahnya mudhaf ilaih.');
    prevNoun=t;prevRole='naat';prevCase='majrur';return;}
   if(prevNoun&&prevRole==='khabar'&&isAdj&&!t.definite&&prevNoun.sub==='isim sifat'){
    setRole(t,'Khabar kedua','marfu','perkiraan','Sifat kedua sesudah khabar: khabar tsani (atau na\'at bagi khabar, tergantung makna).');
    prevNoun=t;prevRole='khabar';prevCase='marfu';return;}
   // awal kalimat isim -> mubtada'
  if(i===0||(mubtadaIdx<0&&!verbSeen&&!subjectDone&&!prevNoun)){
   setRole(t,'Mubtada\'','marfu','kuat','Isim di awal jumlah ismiyyah adalah mubtada\', hukumnya marfu\'.');
   mubtadaIdx=i;sentenceType='Jumlah ismiyyah';prevNoun=t;prevRole='mubtada';prevCase='marfu';return;}
  // sesudah mubtada' menunggu khabar
  if(mubtadaIdx>=0&&!khabarDone){
   if(isAdj&&t.definite&&next){setRole(t,'Na\'at','marfu','perkiraan','Sifat ma\'rifah mengikuti mubtada\'; khabarnya kata sesudahnya.');prevNoun=t;prevRole='naat';prevCase='marfu';return;}
   setRole(t,'Khabar','marfu','kuat','Khabar menyempurnakan makna mubtada\', hukumnya marfu\'.');
   khabarDone=true;clauseComplete=true;prevNoun=t;prevRole='khabar';prevCase='marfu';return;}
   if(khabarDone&&mubtadaIdx>=0&&t.final&&t.final.cs==='marfu'&&prevRole==='khabar'){
    setRole(t,'Khabar kedua','marfu','perkiraan','Kata marfu\' kedua sesudah khabar: khabar tsani (atau badal/na\'at, tergantung makna).');
    prevNoun=t;prevRole='khabar';prevCase='marfu';return;}
   // sesudah fa'il + fi'il: na'at / hal / maf'ul bih
  if(verbSeen&&subjectDone&&!objectDone){
   if(isAdj&&prevNoun&&t.definite===prevNoun.definite&&prevRole==='fail'){
    setRole(t,'Na\'at','marfu','perkiraan','Sifat mengikuti man\'utnya (fa\'il) dalam i\'rab dan ma\'rifah/nakirahnya.');
    prevNoun=t;prevRole='naat';prevCase='marfu';return;}
   if((isAdj||/ا$/.test(bare))&&!t.definite&&prevNoun&&prevNoun.definite&&prevRole==='fail'){
    setRole(t,'Hal','manshub','perkiraan','Sifat nakirah manshub sesudah kalam tam adalah hal (keadaan fa\'il).');
    prevNoun=t;prevRole='hal';prevCase='manshub';return;}
   if(lastVerb&&t.root&&lastVerb.root&&t.root===lastVerb.root){
    setRole(t,'Maf\'ul muthlaq','manshub','kuat','Masdar seakar dengan fi\'ilnya adalah maf\'ul muthlaq.');
    objectDone=true;prevNoun=t;prevRole='maful';prevCase='manshub';return;}
   setRole(t,'Maf\'ul bih','manshub','perkiraan','Isim sesudah fa\'il pada fi\'il muta\'addi umumnya maf\'ul bih, hukumnya manshub.');
   objectDone=true;prevNoun=t;prevRole='maful';prevCase='manshub';expect=null;return;}
  if(verbSeen&&lastVerb&&t.root&&lastVerb.root&&t.root===lastVerb.root){
   setRole(t,'Maf\'ul muthlaq','manshub','kuat','Masdar seakar dengan fi\'ilnya adalah maf\'ul muthlaq.');
   prevNoun=t;prevRole='maful';prevCase='manshub';return;}
  if(verbSeen&&subjectDone&&objectDone){
   if(isAdj&&!t.definite){setRole(t,'Hal / na\'at','manshub','perkiraan','Sifat nakirah manshub sesudah kalam tam: kemungkinan hal, atau na\'at bagi maf\'ul bih.');prevNoun=t;prevRole='hal';prevCase='manshub';return;}
   if(isAdj&&prevNoun&&t.definite===prevNoun.definite){setRole(t,'Na\'at',prevCase||'manshub','perkiraan','Sifat mengikuti kata sebelumnya.');prevNoun=t;prevRole='naat';return;}
   setRole(t,'Maf\'ul bih kedua / tamyiz','manshub','perkiraan','Isim manshub tambahan: bisa maf\'ul bih kedua (fi\'il dua objek) atau tamyiz, tergantung makna fi\'ilnya.');
   prevNoun=t;prevRole='maful2';prevCase='manshub';return;}
  if(isAdj&&prevNoun&&t.definite===prevNoun.definite){
   setRole(t,'Na\'at',prevCase||'marfu','perkiraan','Na\'at mengikuti man\'utnya dalam i\'rab.');
   prevNoun=t;prevRole='naat';return;}
  setRole(t,'Isim','marfu','perkiraan','Kedudukan diperkirakan dari posisi; periksa konteks lengkapnya.');
  prevNoun=t;prevRole='isim';prevCase='marfu';
 });
 // satu kata saja: jelaskan kemungkinan kedudukan
 let single=null;
 if(toks.length===1){
  const t=toks[0];
  if(t.kind==='isim'||t.kind==='zharf'){
   t.role='Isim (kedudukan tergantung kalimat)';t.cs=null;
   t.nahwu='Isim · i\'rab tergantung kedudukannya';
   single='Satu kata isim belum punya i\'rab pasti sebelum masuk kalimat. '+(t.definite?'Karena berawalan al-, ia ma\'rifah. ':'')+
    'Bila di awal kalimat: mubtada\' marfu\' dhammah. Bila sesudah fi\'il sebagai pelaku: fa\'il marfu\'. Bila objek: maf\'ul bih manshub fathah. Bila sesudah harf jar atau menjadi mudhaf ilaih: majrur kasrah. Tulis kalimat lengkapnya untuk i\'rab yang pasti.';
  }else if(t.kind==='fiil'){
   single='Fi\'il '+(t.verbForm||'')+'; fa\'ilnya '+(t.faIlAttached?'dhamir menempel -'+t.faIlAttached:'dhamir mustathir (tersembunyi) yang diperkirakan dari konteks')+'.';
  }else if(t.kind==='harf'){
   single='Harf: tidak punya i\'rab, fungsinya '+t.sub+'. Tulis kalimat lengkapnya untuk melihat pengaruhnya pada kata sesudahnya.';
  }}
 // cocokkan harakat tertulis dengan perkiraan
 toks.forEach(t=>{
  if(t.final&&t.cs&&t.final.cs!==t.cs){
   t.notes.push('Perhatian: harakat akhir yang kamu tulis ('+t.final.label+') menunjukkan '+t.final.cs+', sedangkan perkiraan kedudukan di sini '+t.cs+'. Bila harakatmu memang disengaja, kedudukan kata ini kemungkinan lain.');
   t.conf='perkiraan';}});
 const vocalized=toks.some(t=>t.final);
 return{tokens:toks,type:sentenceType||(verbSeen?'Jumlah fi\'liyyah':'Jumlah ismiyyah'),single,vocalized,
  pattern:toks.map(t=>t.role||t.sub||t.kind).join(' ← ')};}

// ===== Rujukan kitab nahwu & sharaf untuk tiap jawaban =====
// Rujukan menunjuk bab pembahasan kaidahnya; nomor halaman berbeda menurut
// cetakan, jadi sengaja tidak ditulis agar tidak mengarang.
const rAj=b=>"Al-Ajurrumiyyah (Ibnu Ajurrum) · "+b;
const rAq=b=>"Syarh Ibnu 'Aqil 'ala Alfiyyah Ibnu Malik · "+b;
const rJa=b=>"Jami' ad-Durus al-'Arabiyyah (Musthafa al-Ghalayini) · "+b;
const rQa=b=>"Qathr an-Nada wa Ball ash-Shada (Ibnu Hisyam) · "+b;
const rWa=b=>"An-Nahwu al-Wadhih (Ali al-Jarim & Musthafa Amin) · "+b;
const rMu=b=>"Mughni al-Labib (Ibnu Hisyam) · "+b;
const rAm=b=>"Al-Amtsilah at-Tashrifiyyah (Muhammad Ma'shum bin Ali) · "+b;
const rSy=b=>"Syadza al-'Arf fi Fann ash-Sharf (Ahmad al-Hamlawi) · "+b;
const NS_REF_NAHWU=[
 [/na'ib fa'il/i,[rAj("Bab Na'ib al-Fa'il"),rAq("Bab Na'ib al-Fa'il"),rJa("Na'ib al-Fa'il")]],
 [/ism inna|khabar inna|harf nasikh/i,[rAj("Bab al-'Awamil ad-Dakhilah 'ala al-Mubtada' wa al-Khabar (Inna wa Akhawatuha)"),rAq("Bab Inna wa Akhawatuha"),rQa("Inna wa Akhawatuha")]],
 [/ism kana|khabar kana|fi'il naqis/i,[rAj("Bab al-'Awamil ad-Dakhilah 'ala al-Mubtada' wa al-Khabar (Kana wa Akhawatuha)"),rAq("Bab Kana wa Akhawatuha"),rJa("Kana wa Akhawatuha")]],
 [/ism kada|khabar kada|muqarabah/i,[rAq("Bab Af'al al-Muqarabah"),rJa("Af'al al-Muqarabah"),rQa("Af'al al-Muqarabah")]],
 [/mubtada|khabar/i,[rAj("Bab al-Mubtada' wa al-Khabar"),rAq("Bab al-Ibtida'"),rJa("al-Mubtada' wa al-Khabar")]],
 [/maf'ul muthlaq/i,[rAj("Bab al-Mashdar"),rAq("Bab al-Maf'ul al-Muthlaq"),rJa("al-Maf'ul al-Muthlaq")]],
 [/tamyiz/i,[rAj("Bab at-Tamyiz"),rAq("Bab at-Tamyiz"),rJa("at-Tamyiz")]],
 [/maf'ul bih/i,[rAj("Bab al-Maf'ul bih"),rAq("Bab Ta'addi al-Fi'l wa Luzumuh"),rWa("al-Maf'ul bih")]],
 [/fa'il/i,[rAj("Bab al-Fa'il"),rAq("Bab al-Fa'il"),rWa("al-Fa'il")]],
 [/mudhaf ilaih/i,[rAj("Bab Makhfudhat al-Asma' (al-Idhafah)"),rAq("Bab al-Idhafah"),rJa("al-Idhafah")]],
 [/ism majrur|harf jar|mahalnya jar/i,[rAj("Bab Makhfudhat al-Asma'"),rAq("Bab Huruf al-Jarr"),rJa("Huruf al-Jarr")]],
 [/^hal| hal |hal \//i,[rAj("Bab al-Hal"),rAq("Bab al-Hal"),rWa("al-Hal")]],
 [/na'at/i,[rAj("Bab an-Na't"),rAq("Bab an-Na't"),rJa("an-Na't")]],
 [/ma'thuf|harf 'athf/i,[rAj("Bab al-'Athf"),rAq("Bab 'Athf an-Nasaq"),rJa("al-'Athf")]],
 [/munada|harf nida/i,[rAj("Bab al-Munada"),rAq("Bab an-Nida'"),rJa("al-Munada")]],
 [/mustatsna|harf istitsna/i,[rAj("Bab al-Istitsna'"),rAq("Bab al-Istitsna'"),rQa("al-Istitsna'")]],
 [/zharf/i,[rAj("Bab Zharf az-Zaman wa Zharf al-Makan"),rAq("Bab al-Maf'ul fih"),rJa("al-Maf'ul fih (az-Zharf)")]],
 [/harf syarth/i,[rAq("Bab 'Awamil al-Jazm"),rJa("Adawat asy-Syarth"),rQa("al-Jawazim")]],
 [/la nahiyah|harf jazm|majzum/i,[rAj("Bab al-Af'al"),rAq("Bab 'Awamil al-Jazm"),rJa("Jawazim al-Mudhari'")]],
 [/harf nashb|fi'il mudhari'.*manshub/i,[rAj("Bab al-Af'al"),rAq("Bab I'rab al-Fi'l"),rJa("Nawashib al-Mudhari'")]],
 [/harf istifham/i,[rMu("Harf al-Istifham"),rJa("Adawat al-Istifham"),rWa("Adawat al-Istifham")]],
 [/fi'il madhi|fi'il amr|fi'il mudhari'/i,[rAj("Bab al-Af'al"),rAq("Bab al-Mu'rab wa al-Mabni"),rJa("Aqsam al-Fi'l")]],
 [/dhamir/i,[rAq("Bab an-Nakirah wa al-Ma'rifah (adh-Dhamir)"),rJa("adh-Dhamir"),rWa("adh-Dhamir")]],
 [/harf/i,[rAj("Bab al-Kalam"),rAq("Bab al-Mu'rab wa al-Mabni"),rJa("al-Harf")]],
 [/isim/i,[rAj("Bab al-Kalam"),rAq("Bab al-Mu'rab wa al-Mabni"),rJa("al-Ism wa 'Alamatuh")]]
];
const NS_REF_SHARAF=[
 [/isim fa'il/i,[rAm("Bab Ism al-Fa'il"),rSy("Ism al-Fa'il"),rAq("Bab Abniyat Asma' al-Fa'ilin wa al-Maf'ulin")]],
 [/isim maf'ul/i,[rAm("Bab Ism al-Maf'ul"),rSy("Ism al-Maf'ul"),rAq("Bab Abniyat Asma' al-Fa'ilin wa al-Maf'ulin")]],
 [/sifat musyabbahah/i,[rAm("Bab ash-Shifah al-Musyabbahah"),rSy("ash-Shifah al-Musyabbahah"),rAq("Bab ash-Shifah al-Musyabbahah")]],
 [/mubalaghah/i,[rAm("Bab Shighah al-Mubalaghah"),rSy("Shighah al-Mubalaghah"),rAq("Bab Abniyat Asma' al-Fa'ilin")]],
 [/isim makan|isim alat/i,[rAm("Bab Ism az-Zaman wa al-Makan"),rSy("Ism az-Zaman wa al-Makan wa Ism al-Alah"),rJa("Ism az-Zaman wa al-Makan")]],
 [/masdar/i,[rAm("Bab al-Mashdar"),rSy("al-Mashdar"),rAq("Bab Abniyat al-Mashadir")]],
 [/bab istif'al/i,[rAm("Bab Istaf'ala"),rSy("Abwab al-Fi'l ats-Tsulatsi al-Mazid"),rJa("Abwab al-Fi'l")]],
 [/bab infi'al/i,[rAm("Bab Infa'ala"),rSy("Abwab al-Fi'l ats-Tsulatsi al-Mazid"),rJa("Abwab al-Fi'l")]],
 [/bab ifti'al/i,[rAm("Bab Ifta'ala"),rSy("Abwab al-Fi'l ats-Tsulatsi al-Mazid"),rJa("Abwab al-Fi'l")]],
 [/bab tafaa'ul/i,[rAm("Bab Tafaa'ala"),rSy("Abwab al-Fi'l ats-Tsulatsi al-Mazid"),rJa("Abwab al-Fi'l")]],
 [/bab tafa''ul/i,[rAm("Bab Tafa''ala"),rSy("Abwab al-Fi'l ats-Tsulatsi al-Mazid"),rJa("Abwab al-Fi'l")]],
 [/bab faa'ala/i,[rAm("Bab Faa'ala"),rSy("Abwab al-Fi'l ats-Tsulatsi al-Mazid"),rJa("Abwab al-Fi'l")]],
 [/bab taf'il/i,[rAm("Bab Fa''ala"),rSy("Abwab al-Fi'l ats-Tsulatsi al-Mazid"),rJa("Abwab al-Fi'l")]],
 [/bab if'al/i,[rAm("Bab Af'ala"),rSy("Abwab al-Fi'l ats-Tsulatsi al-Mazid"),rJa("Abwab al-Fi'l")]],
 [/tsulatsi mazid/i,[rAm("Bab ats-Tsulatsi al-Mazid"),rSy("Abwab al-Fi'l ats-Tsulatsi al-Mazid"),rJa("al-Mujarrad wa al-Mazid")]],
 [/tsulatsi mujarrad/i,[rAm("Bab ats-Tsulatsi al-Mujarrad"),rSy("Abwab al-Fi'l ats-Tsulatsi al-Mujarrad"),rJa("al-Mujarrad wa al-Mazid")]],
 [/ruba'i/i,[rAm("Bab ar-Ruba'i"),rSy("al-Fi'l ar-Ruba'i"),rJa("Abwab al-Fi'l")]],
 [/jamak mudzakkar|jamak mu'annats/i,[rSy("al-Jam' as-Salim"),rAq("Bab al-Mu'rab wa al-Mabni"),rJa("al-Jam'")]],
 [/mutsanna/i,[rSy("al-Mutsanna"),rAq("Bab al-Mu'rab wa al-Mabni"),rJa("al-Mutsanna")]],
 [/mu'annats/i,[rSy("al-Mudzakkar wa al-Mu'annats"),rJa("al-Mu'annats"),rWa("al-Mudzakkar wa al-Mu'annats")]],
 [/fi'il madhi/i,[rAm("Bab al-Fi'l al-Madhi"),rSy("Aqsam al-Fi'l"),rAj("Bab al-Af'al")]],
 [/fi'il mudhari'/i,[rAm("Bab al-Fi'l al-Mudhari'"),rSy("Aqsam al-Fi'l"),rAj("Bab al-Af'al")]],
 [/fi'il amr/i,[rAm("Bab al-Fi'l al-Amr"),rSy("Aqsam al-Fi'l"),rAj("Bab al-Af'al")]],
 [/harf/i,[rAj("Bab al-Kalam"),rAq("Bab al-Mu'rab wa al-Mabni"),rJa("al-Harf")]],
 [/wazan/i,[rAm("Bab al-Wazn"),rSy("al-Mizan ash-Sharfi"),rAq("Bab at-Tashrif")]]
];
function nsRefsFor(text,table,fallback){
 const t=String(text||'');
 for(const [re,refs] of table)if(re.test(t))return refs.slice();
 return fallback.slice();}
function nsNahwuRefs(nahwuText){
 const refs=nsRefsFor(nahwuText,NS_REF_NAHWU,[rAj("Bab al-I'rab"),rAq("Bab al-Mu'rab wa al-Mabni"),rJa("al-I'rab wa al-Bina'")]);
 const t=String(nahwuText||'');
 if(/mamnu' minash-sharf/i.test(t))refs.push(rAq("Bab al-Mamnu' min ash-Sharf"));
 if(/asma'ul khamsah/i.test(t))refs.push(rAj("Bab Ma'rifat 'Alamat al-I'rab"),rAq("Bab al-Asma' as-Sittah"));
 if(/jamak mudzakkar salim|jamak mu'annats salim|mutsanna/i.test(t))refs.push(rAj("Bab Ma'rifat 'Alamat al-I'rab"));
 if(/maqshur|manqush|muqaddarah/i.test(t))refs.push(rAq("Bab al-Maqshur wa al-Mamdud"),rJa("al-I'rab at-Taqdiri"));
 return [...new Set(refs)];}
function nsSharafRefs(sharafText){
 return [...new Set(nsRefsFor(sharafText,NS_REF_SHARAF,[rAm("Bab at-Tashrif"),rSy("al-Mizan ash-Sharfi"),rAq("Bab at-Tashrif")]))];}
function nsRefListHtml(title,refs){
 return `<b>${esc(title)}</b><ul>${refs.map(r=>`<li>${esc(r)}</li>`).join('')}</ul>`;}
function nsWordRefsHtml(nahwuText,sharafText){
 return `<div class="nahwu-refs">${nsRefListHtml("Rujukan nahwu:",nsNahwuRefs(nahwuText))}${nsRefListHtml("Rujukan sharaf:",nsSharafRefs(sharafText))}</div>`;}
function nsAnswerRefsHtml(pairs){
 const seen=new Set(),all=[];
 pairs.forEach(([n,sh])=>{nsNahwuRefs(n).concat(nsSharafRefs(sh)).forEach(r=>{if(!seen.has(r)){seen.add(r);all.push(r);}});});
 if(!all.length)return'';
 return `<details class="nahwu-refs"><summary style="cursor:pointer;font-weight:800">Rujukan jawaban ini — ${all.length} rujukan dari berbagai kitab nahwu &amp; sharaf (ketuk untuk membuka)</summary><ul>${all.map(r=>`<li>${esc(r)}</li>`).join('')}</ul><span class="meta">Rujukan menunjuk bab pembahasan kaidahnya; nomor halaman berbeda menurut cetakan kitab. Ketuk kata untuk rujukan khusus kata itu.</span></details>`;}
function nahwuAnalyzeNow(){
 const el=document.getElementById('nahwu-input');
 nahwuInput=el?el.value:nahwuInput;
 nahwuResult=nsAnalyze(nahwuInput);nahwuFreeSel=null;renderNahwu(true);}
function nahwuExampleFree(s){nahwuInput=s;nahwuResult=nsAnalyze(s);nahwuFreeSel=null;renderNahwu(true);}
function nahwuFreeHtml(){
 const ex=['الكلام','العلم نافع','يكتب الطالب الدرس','إن العلم نور','كان الجو صافيا','لم يكتب الطالب الدرس','كتاب الطالب جديد','ذهب الطالب إلى المدرسة','استغفر المؤمن ربه'];
 let h=`<div class="panel"><h3 style="margin:0 0 4px;color:var(--clay-d)">Bedah Kalimat Arabmu Sendiri</h3>
 <p class="small" style="margin:0 0 8px">Ketik atau tempel kalimat Arab apa pun (boleh tanpa harakat), lalu ketuk <b>Analisis</b>. Aplikasi membedah nahwu dan sharaf tiap kata, lengkap dengan rujukan babnya dari berbagai kitab nahwu dan sharaf. Contoh satu kata: <span dir="rtl" style="font-family:Amiri,serif;font-size:18px">الكلام</span> — i'rabnya apa?</p>
 <textarea id="nahwu-input" dir="rtl" rows="2" placeholder="اكتب جملة عربية هنا…" style="width:100%;box-sizing:border-box;font-family:Amiri,serif;font-size:24px;line-height:1.8;padding:10px;border:1.5px solid var(--line);border-radius:12px;background:var(--bg);color:var(--ink)" oninput="nahwuInput=this.value">${esc(nahwuInput)}</textarea>
 <button class="btn" onclick="nahwuAnalyzeNow()">Analisis Nahwu Sharaf</button>
 <div class="chips" style="margin-top:8px">${ex.map(s=>`<button class="chip" dir="rtl" style="font-family:Amiri,serif;font-size:17px" onclick="nahwuExampleFree('${s}')">${s}</button>`).join('')}</div>`;
 if(nahwuResult){
  const r=nahwuResult;
  h+=`<p class="small" style="margin:10px 0 0"><b>${esc(r.type)}</b>${r.vocalized?'':' · tanpa harakat, i\'rab diperkirakan dari kaidah dan posisi kata'}</p>
  <div class="nahwu-sentence">${r.tokens.map((t,j)=>`<button class="nahwu-word${nahwuFreeSel===j?' on':''}" onclick="nahwuFreeSel=${j};renderNahwu(true)" aria-label="${esc(t.raw)}">
   ${nahwuShowN?`<span class="lbl lbl-n">Nahwu: ${esc(t.nahwu||t.role||'')}</span>`:''}
   ${nahwuShowS?`<span class="lbl lbl-s">Sharaf: ${esc(t.sharaf||'')}</span>`:''}
   <span class="arw">${esc(t.raw)}</span><span class="arti">${esc(t.arti||t.sub||'')} · ${esc(t.conf)}</span></button>`).join('')}</div>`;
  if(r.single)h+=`<div class="nahwu-detail">${esc(r.single)}${r.tokens[0]?nsWordRefsHtml(r.tokens[0].nahwu||r.tokens[0].role||'',(r.tokens[0].sharaf||'')+' '+(r.tokens[0].sub||'')):''}</div>`;
  if(nahwuFreeSel!==null&&r.tokens[nahwuFreeSel]){
   const t=r.tokens[nahwuFreeSel];
   h+=`<div class="nahwu-detail"><span class="arw">${esc(t.raw)}</span> <b>${esc(t.arti||'')}</b><br>
   <b>Nahwu:</b> ${esc(t.nahwu||'')}<br><b>Sharaf:</b> ${esc(t.sharaf||'')}<br>
   <b>Jenis:</b> ${esc(t.sub||t.kind)} · <b>Keyakinan:</b> ${esc(t.conf)}${t.notes.length?'<br>'+t.notes.map(esc).join('<br>'):''}${nsWordRefsHtml(t.nahwu||t.role||'',(t.sharaf||'')+' '+(t.sub||''))}</div>`;}
  else h+=`<p class="small">Ketuk kata Arab untuk penjelasan lengkapnya. Kamu juga bisa mengetik kalimat Arabmu sendiri di kotak bawah ini.</p>`;
  h+=nsAnswerRefsHtml(r.tokens.map(t=>[t.nahwu||t.role||'',(t.sharaf||'')+' '+(t.sub||'')]));
  h+=`<p class="small" style="opacity:.85">Catatan jujur: ini analisis kaidah otomatis di HP, bukan pengganti guru/syarah. Kalimat kitab kuning tanpa harakat sering punya lebih dari satu kemungkinan i'rab; kata bertanda <b>perkiraan</b> perlu dicocokkan dengan makna dan konteksnya.</p>`;
 }
 return h+'</div>';}

// ===== Hitung Haid, Nifas, Wiladah & Mandi Wajib (mazhab Syafi'i) =====
// Kaidah ringkas dari Fathul Qarib, Safinatun Najah, Minhajut Thalibin,
// I'anatut Thalibin, dan Risalatul Mahidh. Kasus rumit (istihadhah
// berulang, darah terputus-putus, mustahadhah) tetap perlu ditanyakan
// kepada ustadzah/ahli fiqih; perdarahan tidak wajar perlu ke bidan/dokter.
function _haidFmtTgl(d){
  if(!d||isNaN(d))return '-';
  var hari=['Ahad','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
  var bln=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  var p=function(n){return (n<10?'0':'')+n};
  return hari[d.getDay()]+', '+d.getDate()+' '+bln[d.getMonth()]+' '+d.getFullYear()+' pukul '+p(d.getHours())+'.'+p(d.getMinutes())+' WIB';
}
function _haidDurasi(ms){
  var jamTotal=Math.round(ms/3600000);
  var hari=Math.floor(jamTotal/24), jam=jamTotal%24;
  if(hari&&jam)return hari+' hari '+jam+' jam';
  if(hari)return hari+' hari';
  return jam+' jam';
}
function _haidTanggalTersentuh(a,b){
  var x=new Date(a.getFullYear(),a.getMonth(),a.getDate());
  var y=new Date(b.getFullYear(),b.getMonth(),b.getDate());
  return Math.round((y-x)/86400000)+1;
}
// Inti hitungan (murni, bisa diuji): jenis 'haid'|'nifas'|'wiladah',
// mulai/selesai/suciTerakhir berupa Date atau null, masihKeluar boolean,
// adaDarah boolean (khusus wiladah). Hasil: {ok, judul, baris:[...], mandi, niat}
function hitungHaidCore(jenis,mulai,selesai,masihKeluar,suciTerakhir,adaDarah){
  var NIAT={
    haid:'Nawaitul ghusla minal haidhi fardhan lillahi ta\u2019ala.',
    nifas:'Nawaitul ghusla minan nifasi fardhan lillahi ta\u2019ala.',
    wiladah:'Nawaitul ghusla minal wiladati fardhan lillahi ta\u2019ala.',
    umum:'Nawaitul ghusla li raf\u2019il hadatsil akbari fardhan lillahi ta\u2019ala.'
  };
  if(!mulai||isNaN(mulai))return {ok:false,pesan:'Isi dulu tanggal dan jam mulainya.'};
  if(jenis==='wiladah'){
    if(!adaDarah)return {ok:true,judul:'Wiladah tanpa darah nifas',
      baris:['Melahirkan (wiladah) mewajibkan mandi wajib, walaupun tidak keluar darah sama sekali dan walaupun yang lahir berupa gumpalan daging (mudhghah).',
             'Waktu melahirkan: '+_haidFmtTgl(mulai)+'.'],
      mandi:'Mandi wajib segera setelah melahirkan, sebelum shalat berikutnya. Sesudah mandi, shalat dan puasa berjalan seperti biasa.',
      niat:NIAT.wiladah};
    return {ok:true,judul:'Wiladah disertai darah nifas',
      baris:['Darah yang keluar sesudah melahirkan adalah nifas: paling sebentar sekejap, umumnya 40 hari, paling lama 60 hari.',
             'Batas paling lama nifas: '+_haidFmtTgl(new Date(mulai.getTime()+60*86400000))+'.'],
      mandi:'Mandi wajib dilakukan setelah darah nifas benar-benar berhenti. Satu kali mandi cukup untuk wiladah dan nifas sekaligus. Bila darah masih keluar sampai genap 60 hari, mandi saat itu juga; darah sesudahnya istihadhah.',
      niat:NIAT.nifas};
  }
  var akhir=selesai||(masihKeluar?new Date():null);
  if(!akhir)return {ok:false,pesan:'Isi tanggal dan jam berhentinya, atau centang \u201Cmasih keluar sampai sekarang\u201D.'};
  if(akhir<mulai)return {ok:false,pesan:'Tanggal berhenti tidak boleh sebelum tanggal mulai. Periksa lagi isianmu.'};
  var ms=akhir-mulai, hari=ms/86400000;
  if(jenis==='haid'){
    var batas15=new Date(mulai.getTime()+15*86400000);
    var baris=['Lama darah keluar: '+_haidDurasi(ms)+(masihKeluar?' (sampai sekarang)':'')+'.',
               'Kaidah haid mazhab Syafi\u2019i: paling sebentar 1 hari 1 malam (24 jam), umumnya 6\u20137 hari, paling lama 15 hari 15 malam. Masa suci paling sebentar di antara dua haid adalah 15 hari.'];
    if(suciTerakhir&&!isNaN(suciTerakhir)){
      var suci=(mulai-suciTerakhir)/86400000;
      if(suci>=0&&suci<15)baris.push('\u26A0\uFE0F Jarak dari berhentinya haid sebelumnya baru '+_haidDurasi(mulai-suciTerakhir)+', belum genap masa suci 15 hari. Darah ini kemungkinan istihadhah (kecuali masih satu rangkaian haid yang terputus-putus dalam 15 hari sejak haid pertama mulai). Jangan tinggalkan shalat; tanyakan rincian tanggalnya kepada ustadzah.');
    }
    if(hari<1)return {ok:true,judul:'Belum mencapai batas minimal haid',
      baris:baris.concat(['Darah yang keluar kurang dari 24 jam belum dihukumi haid; darah seperti ini dihukumi istihadhah (darah penyakit).']),
      mandi:'Tidak wajib mandi karena darah ini. Tetap shalat dan puasa seperti biasa; bila darah terus keluar, berwudhu untuk setiap shalat fardhu setelah masuk waktunya dan pakai pembalut. Bila darah berlanjut hingga genap 24 jam dalam rentang 15 hari sejak pertama keluar, hitung ulang dari awal: bisa berubah menjadi haid.',
      niat:NIAT.umum};
    if(hari<=15)return {ok:true,judul:'Haid yang sah',
      baris:baris.concat(['Batas paling lama haid ini: '+_haidFmtTgl(batas15)+'.',
        'Perkiraan haid berikutnya paling awal: '+_haidFmtTgl(new Date(akhir.getTime()+15*86400000))+' (setelah masa suci paling sebentar 15 hari; kebiasaan tiap perempuan berbeda).',
        'Bila masa ini bertepatan dengan Ramadhan, puasa yang wajib diqadha kira-kira '+_haidTanggalTersentuh(mulai,akhir)+' hari (hari yang tersentuh haid, walau hanya sebagian hari). Shalat yang ditinggalkan selama haid tidak diqadha.']),
      mandi:masihKeluar
        ? 'Belum mandi sekarang. Mandi wajib dilakukan segera setelah darah benar-benar berhenti (tanda suci: keluar cairan putih jernih/qashshah baidha\u2019, atau kering sama sekali), dan tidak boleh melewati batas 15 hari di atas. Selama haid: tidak shalat, tidak puasa, tidak thawaf, tidak menyentuh mushaf, tidak diam di masjid, dan suami tidak boleh menggauli istri.'
        : 'Mandi wajib segera setelah darah berhenti pada '+_haidFmtTgl(akhir)+', sebelum shalat berikutnya. Jangan menunda sampai lewat waktu shalat.',
      niat:NIAT.haid};
    return {ok:true,judul:'Melewati batas paling lama haid (15 hari)',
      baris:baris.concat(['Haid dihukumi paling lama 15 hari pertama; darah yang keluar sesudah '+_haidFmtTgl(batas15)+' adalah istihadhah. Rincian bagi perempuan yang punya kebiasaan (mu\u2019tadah) atau bisa membedakan sifat darah (mumayyizah) bisa berbeda \u2014 tanyakan kepada ustadzah dengan membawa catatan tanggalnya.']),
      mandi:'Mandi wajib saat genap 15 hari, yaitu '+_haidFmtTgl(batas15)+', lalu kembali shalat dan puasa walaupun darah masih keluar. Sebagai mustahadhah: bersihkan kemaluan, pakai pembalut, berwudhu untuk setiap shalat fardhu setelah masuk waktunya, dan segera shalat. Shalat yang ditinggalkan pada hari-hari istihadhah wajib diqadha.',
      niat:NIAT.haid};
  }
  // nifas
  var batas60=new Date(mulai.getTime()+60*86400000);
  var barisN=['Lama darah nifas keluar: '+_haidDurasi(ms)+(masihKeluar?' (sampai sekarang)':'')+'.',
              'Kaidah nifas mazhab Syafi\u2019i: paling sebentar sekejap (lahzhah), umumnya 40 hari, paling lama 60 hari. Batas paling lama nifas ini: '+_haidFmtTgl(batas60)+'.'];
  if(hari<=60)return {ok:true,judul:'Nifas yang sah',
    baris:barisN.concat(['Tidak perlu menunggu 40 hari: begitu darah berhenti, masa nifas selesai. Bila darah berhenti lalu keluar lagi masih dalam 60 hari sejak melahirkan, darah yang kembali itu tetap nifas.',
      'Bila masa ini bertepatan dengan Ramadhan, puasa yang wajib diqadha kira-kira '+_haidTanggalTersentuh(mulai,akhir)+' hari. Shalat yang ditinggalkan selama nifas tidak diqadha.']),
    mandi:masihKeluar
      ? 'Belum mandi sekarang. Mandi wajib dilakukan segera setelah darah nifas benar-benar berhenti, dan tidak boleh melewati batas 60 hari di atas. Selama nifas hukumnya seperti haid: tidak shalat, tidak puasa, tidak thawaf, tidak menyentuh mushaf, dan suami tidak boleh menggauli istri.'
      : 'Mandi wajib segera setelah darah nifas berhenti pada '+_haidFmtTgl(akhir)+', sebelum shalat berikutnya. Satu kali mandi cukup untuk wiladah dan nifas.',
    niat:NIAT.nifas};
  return {ok:true,judul:'Melewati batas paling lama nifas (60 hari)',
    baris:barisN.concat(['Nifas dihukumi paling lama 60 hari pertama; darah sesudah '+_haidFmtTgl(batas60)+' adalah istihadhah.']),
    mandi:'Mandi wajib saat genap 60 hari, yaitu '+_haidFmtTgl(batas60)+', lalu kembali shalat dan puasa walaupun darah masih keluar, dengan tata cara mustahadhah: bersihkan kemaluan, pakai pembalut, berwudhu untuk setiap shalat fardhu setelah masuk waktunya. Shalat yang ditinggalkan pada hari-hari istihadhah wajib diqadha.',
    niat:NIAT.nifas};
}
function _haidInputStyle(){return 'width:100%;padding:13px 14px;border:1px solid var(--line);border-radius:8px;font-size:16px;background:var(--card);color:var(--ink);font-family:inherit;margin:4px 0 10px;box-sizing:border-box'}
function renderHaid(){
  view='haid';applyTheme();
  var s=LS.get('ks_haid',{jenis:'haid',mulai:'',selesai:'',masih:false,suci:'',adaDarah:'ya'});
  var ar=function(t){return '<div dir="rtl" style="font-family:Amiri,serif;font-size:24px;line-height:2;text-align:center;margin:6px 0">'+t+'</div>'};
  var panel=function(judul,isi){return '<div class="panel"><h3 style="margin:0 0 8px;color:var(--clay-d)">'+judul+'</h3>'+isi+'</div>'};
  var li=function(a){return '<ul style="margin:6px 0;padding-left:20px;line-height:1.75">'+a.map(function(x){return '<li>'+x+'</li>'}).join('')+'</ul>'};
  app.innerHTML=header()+'<main><button class="back" onclick="renderHome()">\u2190 Perpustakaan</button>'
  +'<h2 style="color:var(--clay-d)">Hitung Haid, Nifas &amp; Wiladah</h2>'
  +'<p class="small">Menghitung masa haid, nifas, dan wiladah menurut mazhab Syafi\u2019i, lengkap dengan kapan harus mandi wajib, niat, cara mandi, dan rujukannya. Isian tersimpan hanya di HP ini.</p>'
  +panel('Kalkulator Haid / Nifas / Wiladah',
      '<label class="lab">Jenis darah / peristiwa</label>'
    + '<select id="haid-jenis" onchange="haidJenisBerubah()">'
    +   '<option value="haid"'+(s.jenis==='haid'?' selected':'')+'>Haid</option>'
    +   '<option value="nifas"'+(s.jenis==='nifas'?' selected':'')+'>Nifas (darah sesudah melahirkan)</option>'
    +   '<option value="wiladah"'+(s.jenis==='wiladah'?' selected':'')+'>Wiladah (melahirkan)</option>'
    + '</select>'
    + '<label class="lab" id="haid-label-mulai">'+(s.jenis==='haid'?'Tanggal &amp; jam darah mulai keluar':(s.jenis==='nifas'?'Tanggal &amp; jam melahirkan (awal nifas)':'Tanggal &amp; jam melahirkan'))+'</label>'
    + '<input type="datetime-local" id="haid-mulai" value="'+esc(s.mulai||'')+'" style="'+_haidInputStyle()+'">'
    + '<div id="haid-blok-selesai"'+(s.jenis==='wiladah'?' style="display:none"':'')+'>'
    +   '<label class="lab">Tanggal &amp; jam darah berhenti</label>'
    +   '<input type="datetime-local" id="haid-selesai" value="'+esc(s.selesai||'')+'" style="'+_haidInputStyle()+'">'
    +   '<label style="display:flex;gap:10px;align-items:center;font-size:15px;margin:2px 0 10px"><input type="checkbox" id="haid-masih"'+(s.masih?' checked':'')+' style="width:22px;height:22px"> Darah masih keluar sampai sekarang</label>'
    + '</div>'
    + '<div id="haid-blok-suci"'+(s.jenis==='haid'?'':' style="display:none"')+'>'
    +   '<label class="lab">Haid sebelumnya berhenti (boleh dikosongkan)</label>'
    +   '<input type="datetime-local" id="haid-suci" value="'+esc(s.suci||'')+'" style="'+_haidInputStyle()+'">'
    + '</div>'
    + '<div id="haid-blok-darah"'+(s.jenis==='wiladah'?'':' style="display:none"')+'>'
    +   '<label class="lab">Sesudah melahirkan keluar darah nifas?</label>'
    +   '<select id="haid-adadarah"><option value="ya"'+(s.adaDarah!=='tidak'?' selected':'')+'>Ya, keluar darah nifas</option><option value="tidak"'+(s.adaDarah==='tidak'?' selected':'')+'>Tidak keluar darah sama sekali</option></select>'
    + '</div>'
    + '<button class="btn" style="width:100%" onclick="prosesHaid()">Hitung</button>'
    + '<button class="btn btn2" style="width:100%" onclick="contohHaid()">Lihat Contoh Isian</button>'
    + '<div id="haid-hasil" style="margin-top:12px"></div>')
  +panel('Ringkasan Kaidah (Mazhab Syafi\u2019i)',
      '<div class="kv"><span>Haid</span><b>paling sebentar 24 jam \u00B7 umumnya 6\u20137 hari \u00B7 paling lama 15 hari</b></div>'
    + '<div class="kv"><span>Masa suci antarhaid</span><b>paling sebentar 15 hari \u00B7 umumnya 23\u201324 hari \u00B7 tidak ada batas paling lama</b></div>'
    + '<div class="kv"><span>Nifas</span><b>paling sebentar sekejap \u00B7 umumnya 40 hari \u00B7 paling lama 60 hari</b></div>'
    + '<div class="kv"><span>Wiladah</span><b>melahirkan mewajibkan mandi, walau tanpa darah</b></div>'
    + '<div class="kv"><span>Istihadhah</span><b>darah di luar batas haid/nifas; tetap wajib shalat &amp; puasa</b></div>'
    + '<p class="small">Usia paling muda perempuan bisa haid adalah 9 tahun qamariyah (kurang lebih). Darah yang keluar sebelum usia itu bukan haid.</p>')
  +panel('Kapan Wajib Mandi (Ghusl)?',
      li(['<b>Selesai haid</b> \u2014 segera setelah darah benar-benar berhenti.',
          '<b>Selesai nifas</b> \u2014 segera setelah darah berhenti, tidak menunggu 40 hari.',
          '<b>Wiladah</b> \u2014 setelah melahirkan; bila ada nifas, mandinya setelah nifas berhenti dan satu mandi cukup untuk keduanya.',
          '<b>Janabah</b> \u2014 setelah berhubungan suami-istri (bertemunya dua kemaluan) atau keluar mani, walau dalam mimpi.',
          '<b>Istihadhah</b> \u2014 mustahadhah mandi satu kali ketika masa haidnya selesai (misalnya genap 15 hari), sesudah itu cukup wudhu tiap shalat fardhu.',
          '<b>Meninggal dunia</b> \u2014 jenazah muslim dimandikan (kecuali syahid di medan perang).',
          'Mandi tidak boleh ditunda sampai keluar waktu shalat. Bila suci sebelum fajar di bulan Ramadhan, mandi boleh setelah fajar dan puasa tetap sah, tetapi shalat Subuh tidak boleh ditinggalkan.']))
  +panel('Niat Mandi Wajib',
      '<p class="small">Niat cukup di dalam hati bersamaan dengan mulai membasuh badan; melafalkannya sunnah untuk membantu hati. Niat umum yang mencakup semua sebab:</p>'
    + ar('\u0646\u064E\u0648\u064E\u064A\u0652\u062A\u064F \u0627\u0644\u0652\u063A\u064F\u0633\u0652\u0644\u064E \u0644\u0650\u0631\u064E\u0641\u0652\u0639\u0650 \u0627\u0644\u0652\u062D\u064E\u062F\u064E\u062B\u0650 \u0627\u0644\u0652\u0623\u064E\u0643\u0652\u0628\u064E\u0631\u0650 \u0641\u064E\u0631\u0652\u0636\u064B\u0627 \u0644\u0650\u0644\u0647\u0650 \u062A\u064E\u0639\u064E\u0627\u0644\u064E\u0649')
    + '<p style="text-align:center"><i>Nawaitul ghusla li raf\u2019il hadatsil akbari fardhan lillahi ta\u2019ala.</i><br><span class="meta">\u201CAku niat mandi untuk menghilangkan hadats besar, fardhu karena Allah Ta\u2019ala.\u201D</span></p>'
    + li(['Sesudah haid: <i>Nawaitul ghusla minal haidhi fardhan lillahi ta\u2019ala</i> (\u0645\u0650\u0646\u064E \u0627\u0644\u0652\u062D\u064E\u064A\u0652\u0636\u0650).',
          'Sesudah nifas: <i>Nawaitul ghusla minan nifasi fardhan lillahi ta\u2019ala</i> (\u0645\u0650\u0646\u064E \u0627\u0644\u0646\u0650\u0651\u0641\u064E\u0627\u0633\u0650).',
          'Sesudah wiladah: <i>Nawaitul ghusla minal wiladati fardhan lillahi ta\u2019ala</i> (\u0645\u0650\u0646\u064E \u0627\u0644\u0652\u0648\u0650\u0644\u064E\u0627\u062F\u064E\u0629\u0650).',
          'Sesudah janabah: <i>Nawaitul ghusla minal janabati fardhan lillahi ta\u2019ala</i> (\u0645\u0650\u0646\u064E \u0627\u0644\u0652\u062C\u064E\u0646\u064E\u0627\u0628\u064E\u0629\u0650).']))
  +panel('Cara Mandi Wajib Langkah demi Langkah',
      '<p class="small"><b>Rukunnya hanya dua:</b> (1) niat, dan (2) meratakan air ke seluruh badan \u2014 kulit, rambut sampai pangkalnya, lipatan badan, pusar, dan bagian yang terlihat dari kemaluan. Bila dua ini terpenuhi, mandi sah.</p>'
    + '<p class="small"><b>Cara sempurna sesuai sunnah:</b></p>'
    + li(['Baca basmalah, cuci kedua tangan tiga kali.',
          'Bersihkan kemaluan dan kotoran/najis yang menempel dengan tangan kiri, lalu cuci tangan.',
          'Berwudhu seperti wudhu shalat (boleh menunda mencuci kaki sampai akhir mandi).',
          'Sela-selai pangkal rambut dengan jari yang basah sampai kulit kepala terasa basah.',
          'Tuang air ke kepala tiga kali, mulai dari sisi kanan lalu kiri.',
          'Ratakan air ke seluruh badan, dahulukan yang kanan, gosok badan dengan tangan, dan pastikan tidak ada bagian yang kering: lipatan, ketiak, pusar, sela jari, pangkal rambut, dan bagian dalam telinga yang terlihat.',
          'Bagi perempuan sesudah haid/nifas disunnahkan memakai kapas/kain yang diberi wewangian (misalnya misik) untuk membersihkan bekas darah, bila tidak menyakiti.',
          'Sesudah mandi tidak perlu wudhu lagi untuk shalat, kecuali ada pembatal wudhu sesudahnya.']))
  +panel('Yang Haram Selama Haid &amp; Nifas',
      li(['Shalat \u2014 ditinggalkan dan <b>tidak</b> diqadha.',
          'Puasa \u2014 ditinggalkan dan <b>wajib diqadha</b> di hari lain.',
          'Thawaf, menyentuh/membawa mushaf, dan berdiam di dalam masjid.',
          'Suami menggauli istri (jima\u2019) sampai istri suci dan mandi; bermesraan selain jima\u2019 diperbolehkan.',
          'Mentalak istri pada masa haid/nifas (talak bid\u2019i, haram dilakukan).',
          'Tanda suci: keluar cairan putih jernih (qashshah baidha\u2019) atau kapas yang dimasukkan keluar dalam keadaan kering/bersih. Keruh dan kekuningan yang masih menyambung dengan masa haid masih dihukumi haid.']))
  +panel('Darah Istihadhah &amp; Perbedaannya',
      '<p class="small"><b>Istihadhah</b> adalah darah penyakit yang keluar dari kemaluan perempuan di luar masa haid dan nifas, dalam hadis disebut darah dari urat (\u2019irq), bukan darah haid. Perempuan yang mengalaminya disebut <b>mustahadhah</b>. Darah ini <b>bukan hadats besar</b>, kedudukannya seperti hadats kecil yang terus-menerus keluar, sehingga ibadahnya tidak berhenti seperti saat haid/nifas.</p>'
    + '<p class="small"><b>Kapan darah dihukumi istihadhah (mazhab Syafi\u2019i)?</b></p>'
    + li(['Darah keluar <b>kurang dari 24 jam</b>, belum mencapai batas paling sebentar haid.',
          'Darah <b>melewati batas paling lama haid 15 hari</b> \u2014 kelebihannya istihadhah, dengan rincian menurut sifat darah dan kebiasaan (lihat empat keadaan di bawah).',
          'Darah <b>melewati batas paling lama nifas 60 hari</b> sejak melahirkan \u2014 sesudah itu istihadhah.',
          'Darah keluar lagi <b>sebelum masa suci genap 15 hari</b> dan tidak termasuk rangkaian haid yang sama dalam rentang 15 hari sejak haid mulai.',
          'Darah keluar <b>sebelum usia 9 tahun qamariyah</b> (kurang lebih), karena belum masuk usia haid.'])
    + '<p class="small"><b>Perbedaan haid, nifas, dan istihadhah:</b></p>'
    + '<div class="kv"><span>Sebab</span><b>Haid: darah tabiat rahim berkala \u00B7 Nifas: darah sesudah melahirkan \u00B7 Istihadhah: darah penyakit/urat di luar keduanya</b></div>'
    + '<div class="kv"><span>Batas lama</span><b>Haid 24 jam\u201315 hari \u00B7 Nifas sekejap\u201360 hari \u00B7 Istihadhah tidak ada batas haid/nifas, bisa terus keluar</b></div>'
    + '<div class="kv"><span>Shalat</span><b>Haid &amp; nifas: ditinggalkan, tidak diqadha \u00B7 Istihadhah: tetap wajib, dan yang ditinggalkan wajib diqadha</b></div>'
    + '<div class="kv"><span>Puasa</span><b>Haid &amp; nifas: tidak puasa, wajib qadha \u00B7 Istihadhah: tetap puasa dan puasanya sah</b></div>'
    + '<div class="kv"><span>Mandi wajib</span><b>Haid &amp; nifas: wajib setelah suci \u00B7 Istihadhah: tidak wajib mandi karena istihadhahnya; mandi satu kali saat masa haid/nifasnya selesai, sesudah itu cukup wudhu tiap shalat fardhu</b></div>'
    + '<div class="kv"><span>Mushaf, masjid, thawaf</span><b>Haid &amp; nifas: haram \u00B7 Istihadhah: boleh, dengan tata cara bersuci mustahadhah di bawah</b></div>'
    + '<div class="kv"><span>Jima\u2019 suami-istri</span><b>Haid &amp; nifas: haram sampai suci dan mandi \u00B7 Istihadhah: diperbolehkan menurut mazhab Syafi\u2019i</b></div>'
    + '<p class="small"><b>Sifat darah membantu membedakan.</b> Darah haid yang kuat umumnya hitam atau merah tua, kental, dan berbau khas; darah istihadhah yang lemah umumnya merah terang, encer, atau kekuningan dan tidak berbau seperti haid. Sifat ini tidak berdiri sendiri \u2014 tetap harus cocok dengan waktu dan batasnya. Perempuan yang bisa membedakan darah kuat dan lemah disebut <b>mumayyizah</b>.</p>'
    + '<p class="small"><b>Empat keadaan mustahadhah</b> (bila darah melewati batas haid):</p>'
    + li(['<b>Mubtadi\u2019ah mumayyizah</b> \u2014 baru pertama kali haid dan bisa membedakan sifat darah: darah kuat dihukumi haid, darah lemah istihadhah, bila syarat tamyiz terpenuhi.',
          '<b>Mubtadi\u2019ah ghairu mumayyizah</b> \u2014 baru pertama kali haid dan tidak bisa membedakan: haidnya sehari semalam dari awal darah, selebihnya istihadhah.',
          '<b>Mu\u2019tadah mumayyizah</b> \u2014 sudah punya kebiasaan haid dan bisa membedakan sifat darah: tamyiz dan kebiasaannya dibaca bersama menurut rincian kitab.',
          '<b>Mu\u2019tadah ghairu mumayyizah</b> \u2014 sudah punya kebiasaan tetapi tidak bisa membedakan: dikembalikan kepada kebiasaan haid dan sucinya yang lalu.',
          'Bila kebiasaan dan sifat darah sama-sama lupa/tidak diketahui (<b>mutahayyirah</b>), hukumnya berhati-hati dan rinciannya wajib ditanyakan kepada ustadzah dengan catatan tanggal.'])
    + '<p class="small"><b>Cara bersuci dan shalat mustahadhah</b> (setiap shalat fardhu):</p>'
    + li(['Setelah masuk waktu shalat, basuh kemaluan dari darah.',
          'Sumbat dengan kapas atau sejenisnya bila perlu dan tidak menyakiti, lalu balut dengan pembalut. Saat puasa fardhu, cukup balut dari luar agar puasa tidak batal.',
          'Berwudhu <b>setelah</b> masuk waktu shalat \u2014 satu wudhu untuk satu shalat fardhu, boleh dipakai juga untuk shalat sunnah yang menyertainya.',
          'Segera shalat, jangan ditunda kecuali untuk keperluan shalat itu sendiri (misalnya menutup aurat, adzan, iqamah, atau menunggu jamaah). Basuhan, sumbatan, dan balutan diperbarui pada shalat fardhu berikutnya.',
          'Darah yang tetap keluar sesudah tata cara ini tidak membatalkan shalatnya.'])
    + '<p class="small"><b>Contoh:</b> darah keluar hanya 12 jam lalu berhenti \u2014 itu istihadhah, tetap shalat dan tidak wajib mandi. Darah nifas masih keluar pada hari ke-65 \u2014 lima hari terakhir istihadhah, ibu sudah mandi pada hari ke-60 dan kembali shalat serta puasa. Darah haid mengalir sampai 20 hari \u2014 jangan langsung diputuskan sendiri; lihat sifat darah dan kebiasaan sebelumnya, lalu cocokkan dengan empat keadaan di atas atau tanyakan kepada ustadzah.</p>')
  +panel('Rujukan Detail',
      li(['<b>Al-Qur\u2019an:</b> QS Al-Baqarah [2] ayat 222 \u2014 larangan menggauli istri saat haid sampai suci dan bersuci (mandi); QS Al-Ma\u2019idah [5] ayat 6 \u2014 perintah mandi bagi yang junub.',
          '<b>HR Bukhari no. 294 &amp; Muslim no. 1211</b> \u2014 Aisyah radhiyallahu \u2019anha haid saat haji; haid adalah ketetapan Allah bagi anak perempuan Adam.',
          '<b>HR Bukhari no. 316 &amp; Muslim no. 333</b> \u2014 Fatimah binti Abi Hubaisy istihadhah: tinggalkan shalat pada hari-hari haidmu, lalu mandi dan shalatlah.',
          '<b>HR Abu Dawud no. 287, Tirmidzi no. 128, Ibnu Majah no. 627</b> \u2014 Hamnah binti Jahsy: haid umumnya 6\u20137 hari.',
          '<b>HR Abu Dawud no. 286 &amp; An-Nasa’i no. 185</b> \u2014 Fatimah binti Abi Hubaisy: darah haid itu hitam dan dapat dikenali; bila darahnya lain, berwudhulah dan shalatlah, karena itu darah dari urat.',
          '<b>HR Tirmidzi no. 139, Abu Dawud no. 311, Ibnu Majah no. 648</b> \u2014 Ummu Salamah: perempuan nifas pada masa Nabi shallallahu \u2019alaihi wasallam duduk (tidak shalat) selama 40 hari, kecuali darah berhenti sebelumnya.',
          '<b>HR Bukhari no. 248 &amp; Muslim no. 316</b> \u2014 Aisyah radhiyallahu \u2019anha menceritakan cara mandi janabah Nabi shallallahu \u2019alaihi wasallam; <b>HR Bukhari no. 259 &amp; Muslim no. 317</b> \u2014 Maimunah radhiyallahu \u2019anha.',
          '<b>HR Muslim no. 330</b> \u2014 Asma\u2019 binti Syakal bertanya cara mandi haid: memakai air dan daun bidara, lalu kapas berwewangian untuk bekas darah.',
          '<b>HR Bukhari no. 321 &amp; Muslim no. 335</b> \u2014 Aisyah radhiyallahu \u2019anha: kami diperintah mengqadha puasa dan tidak diperintah mengqadha shalat.',
          '<b>Kitab fiqih Syafi\u2019i:</b> Fathul Qarib (Ibnu Qasim al-Ghazzi) bab haid, nifas, istihadhah, dan bab mandi; Safinatun Najah (Salim bin Sumair) fasal sebab mandi wajib dan fasal haid; Minhajut Thalibin (Imam Nawawi) kitab thaharah bab haid; I\u2019anatut Thalibin (Sayyid Bakri Syatha) bab haid; Risalatul Mahidh (KH Muhammad Ardani bin Ahmad) dan Uyunul Masa\u2019il lin Nisa\u2019 untuk rincian hitungan haid, nifas, dan istihadhah di pesantren Nusantara.']))
  +panel('Catatan Penting',
      li(['Hitungan ini memakai kaidah umum mazhab Syafi\u2019i. Kasus darah terputus-putus, kebiasaan yang berubah, pemula (mubtadi\u2019ah), dan mustahadhah punya rincian \u2014 catat tanggal dan jam keluar-berhentinya darah, lalu tanyakan kepada ustadzah.',
          'Secara medis, segera ke bidan/dokter bila perdarahan sangat banyak (pembalut penuh kurang dari 1 jam berulang), keluar gumpalan besar, nyeri hebat, demam, berbau busuk, pusing/lemas, perdarahan saat hamil, atau nifas disertai demam dan nyeri perut. Hukum fiqih tidak menggantikan pemeriksaan medis.',
          'Data isian hanya tersimpan di HP ini (localStorage), tidak dikirim ke mana pun.']))
  +'</main>'+nav();window.scrollTo(0,0);
}
function haidJenisBerubah(){
  var j=document.getElementById('haid-jenis').value;
  document.getElementById('haid-blok-selesai').style.display=(j==='wiladah')?'none':'';
  document.getElementById('haid-blok-suci').style.display=(j==='haid')?'':'none';
  document.getElementById('haid-blok-darah').style.display=(j==='wiladah')?'':'none';
  document.getElementById('haid-label-mulai').innerHTML=(j==='haid')?'Tanggal &amp; jam darah mulai keluar':(j==='nifas'?'Tanggal &amp; jam melahirkan (awal nifas)':'Tanggal &amp; jam melahirkan');
}
function _haidParse(id){var e=document.getElementById(id);if(!e||!e.value)return null;var d=new Date(e.value);return isNaN(d)?null:d}
function prosesHaid(){
  var jenis=document.getElementById('haid-jenis').value;
  var mulai=_haidParse('haid-mulai'), selesai=_haidParse('haid-selesai'), suci=_haidParse('haid-suci');
  var masih=document.getElementById('haid-masih').checked;
  var adaDarah=document.getElementById('haid-adadarah').value==='ya';
  LS.set('ks_haid',{jenis:jenis,mulai:document.getElementById('haid-mulai').value,selesai:document.getElementById('haid-selesai').value,masih:masih,suci:document.getElementById('haid-suci').value,adaDarah:adaDarah?'ya':'tidak'});
  var h=hitungHaidCore(jenis,mulai,selesai,masih,suci,adaDarah);
  var box=document.getElementById('haid-hasil');
  if(!h.ok){box.innerHTML='<div class="panel" style="border-color:var(--err)"><b>'+esc(h.pesan)+'</b></div>';return}
  box.innerHTML='<div class="panel" style="border:2px solid var(--clay)">'
    +'<h3 style="margin:0 0 8px;color:var(--clay-d)">Hasil: '+esc(h.judul)+'</h3>'
    +h.baris.map(function(b){return '<p class="small" style="line-height:1.75">'+esc(b)+'</p>'}).join('')
    +'<p class="small" style="line-height:1.75"><b>Kapan mandi:</b> '+esc(h.mandi)+'</p>'
    +'<p class="small" style="line-height:1.75"><b>Niatnya:</b> <i>'+esc(h.niat)+'</i></p>'
    +'<p class="meta">Rujukan: QS Al-Baqarah [2]: 222; HR Bukhari no. 316 &amp; Muslim no. 333; Fathul Qarib bab haid dan bab mandi; Risalatul Mahidh. Rincian lengkap ada di panel Rujukan Detail di bawah.</p>'
    +'</div>';
  box.scrollIntoView({behavior:'smooth',block:'start'});
}
function contohHaid(){
  var fmt=function(d){var p=function(n){return (n<10?'0':'')+n};return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes())};
  var now=new Date();now.setMinutes(0,0,0);
  document.getElementById('haid-jenis').value='haid';haidJenisBerubah();
  document.getElementById('haid-mulai').value=fmt(new Date(now.getTime()-7*86400000));
  document.getElementById('haid-selesai').value=fmt(now);
  document.getElementById('haid-masih').checked=false;
  document.getElementById('haid-suci').value=fmt(new Date(now.getTime()-30*86400000));
  prosesHaid();
  toast('Contoh: haid 7 hari, suci sebelumnya 23 hari');
}
// ===== /Hitung Haid, Nifas, Wiladah & Mandi Wajib =====

// ===== Nahwu Sharaf (analisis kata per kata di atas teks Arab) =====
let nahwuCat='Semua',nahwuShowN=true,nahwuShowS=true,nahwuSel=null;
// w: [arab, arti, label nahwu, label sharaf, penjelasan]
const NAHWU_EX=[
{cat:"Jumlah Ismiyyah",tr:"Ilmu itu bermanfaat.",w:[
["الْعِلْمُ","ilmu","Mubtada' · marfu' dhammah","Isim · masdar","Mubtada' adalah isim yang menjadi awal jumlah ismiyyah, hukumnya marfu'. Tanda rafa'nya dhammah zhahirah di akhir kata. Dari sisi sharaf, al-'ilm adalah masdar dari 'alima–ya'lamu."],
["نَافِعٌ","bermanfaat","Khabar · marfu' dhammah","Isim fa'il · wazan فَاعِل","Khabar adalah penyempurna makna mubtada', hukumnya marfu' dengan dhammah. Naafi' adalah isim fa'il dari nafa'a–yanfa'u, mengikuti wazan faa'il."]]},
{cat:"Jumlah Fi'liyyah",tr:"Siswa itu menulis pelajaran.",w:[
["يَكْتُبُ","menulis","Fi'il mudhari' · marfu' dhammah","Fi'il · tsulatsi mujarrad","Fi'il mudhari' marfu' selama tidak didahului 'amil nashb atau jazm. Yaktubu dari kataba–yaktubu, tsulatsi mujarrad bab pertama."],
["الطَّالِبُ","siswa itu","Fa'il · marfu' dhammah","Isim fa'il · wazan فَاعِل","Fa'il adalah pelaku perbuatan, hukumnya marfu'. Ath-thaalib isim fa'il dari thalaba–yathlubu."],
["الدَّرْسَ","pelajaran itu","Maf'ul bih · manshub fathah","Isim · masdar","Maf'ul bih adalah objek yang dikenai perbuatan, hukumnya manshub. Tanda nashbnya fathah zhahirah. Ad-dars masdar dari darasa–yadrusu."]]},
{cat:"Jumlah Fi'liyyah",tr:"Guru itu membaca kitab.",w:[
["قَرَأَ","membaca (telah)","Fi'il madhi · mabni fathah","Fi'il · tsulatsi mujarrad","Fi'il madhi hukumnya mabni, di sini mabni 'ala al-fath. Qara'a tsulatsi mujarrad bab ketiga (qara'a–yaqra'u)."],
["الْمُعَلِّمُ","guru itu","Fa'il · marfu' dhammah","Isim fa'il · wazan مُفَعِّل","Fa'il marfu' dengan dhammah. Al-mu'allim isim fa'il dari 'allama–yu'allimu (bab taf'il), wazannya mufa''il."],
["الْكِتَابَ","kitab itu","Maf'ul bih · manshub fathah","Isim jamid","Maf'ul bih manshub dengan fathah. Al-kitaab isim jamid, bukan bentukan dari fi'il."]]},
{cat:"Nawasikh",tr:"Sesungguhnya ilmu itu cahaya.",w:[
["إِنَّ","sesungguhnya","Harf nasikh (inna)","Harf · mabni","Inna adalah harf yang menashabkan mubtada' menjadi ism inna dan merafa'kan khabar menjadi khabar inna."],
["الْعِلْمَ","ilmu","Ism inna · manshub fathah","Isim · masdar","Ism inna hukumnya manshub, tanda nashbnya fathah zhahirah."],
["نُورٌ","cahaya","Khabar inna · marfu' dhammah","Isim jamid","Khabar inna hukumnya marfu' dengan dhammah zhahirah."]]},
{cat:"Nawasikh",tr:"Cuaca itu cerah.",w:[
["كَانَ","adalah / dahulu","Fi'il naqis nasikh (kana)","Fi'il madhi · ajwaf","Kana merafa'kan mubtada' menjadi ism kana dan menashabkan khabar menjadi khabar kana. Kaana fi'il ajwaf karena 'ain fi'ilnya huruf 'illat."],
["الْجَوُّ","cuaca itu","Ism kana · marfu' dhammah","Isim jamid","Ism kana hukumnya marfu' dengan dhammah zhahirah."],
["صَافِيًا","cerah","Khabar kana · manshub fathah","Isim fa'il · wazan فَاعِل","Khabar kana hukumnya manshub dengan fathah. Shaafiyan isim fa'il dari shafaa–yashfuu."]]},
{cat:"Jar dan Majrur",tr:"Siswa itu pergi ke sekolah.",w:[
["ذَهَبَ","pergi (telah)","Fi'il madhi · mabni fathah","Fi'il · tsulatsi mujarrad","Fi'il madhi mabni 'ala al-fath. Dzahaba tsulatsi mujarrad bab ketiga."],
["الطَّالِبُ","siswa itu","Fa'il · marfu' dhammah","Isim fa'il · wazan فَاعِل","Fa'il marfu' dengan dhammah zhahirah."],
["إِلَى","ke / menuju","Harf jar","Harf · mabni","Ilaa adalah harf jar yang menjarkan isim sesudahnya."],
["الْمَدْرَسَةِ","sekolah","Ism majrur · kasrah","Isim makan · wazan مَفْعَلَة","Ism majrur tanda jarnya kasrah zhahirah. Al-madrasah isim makan (nama tempat) dari darasa, wazan maf'alah."]]},
{cat:"Idhafah",tr:"Kitab siswa itu baru.",w:[
["كِتَابُ","kitab","Mubtada' · marfu' dhammah","Isim jamid · mudhaf","Kitaab mubtada' marfu' dengan dhammah, sekaligus mudhaf sehingga tidak bertanwin."],
["الطَّالِبِ","siswa itu","Mudhaf ilaih · majrur kasrah","Isim fa'il · wazan فَاعِل","Mudhaf ilaih hukumnya majrur, tanda jarnya kasrah zhahirah."],
["جَدِيدٌ","baru","Khabar · marfu' dhammah","Sifat musyabbahah · فَعِيل","Khabar marfu' dengan dhammah. Jadiid sifat musyabbahah mengikuti wazan fa'iil."]]},
{cat:"Na'at (Sifat)",tr:"Datang seorang laki-laki yang mulia.",w:[
["جَاءَ","datang (telah)","Fi'il madhi · mabni fathah","Fi'il · ajwaf","Fi'il madhi mabni 'ala al-fath. Jaa'a fi'il ajwaf."],
["رَجُلٌ","seorang laki-laki","Fa'il · marfu' dhammah","Isim jamid · nakirah","Fa'il marfu' dengan dhammah. Rajul isim nakirah, ditandai tanwin."],
["كَرِيمٌ","yang mulia","Na'at · marfu' dhammah","Sifat musyabbahah · فَعِيل","Na'at mengikuti man'utnya dalam i'rab: karena rajul marfu', kariim pun marfu'. Kariim sifat musyabbahah wazan fa'iil."]]},
{cat:"Jar dan Majrur",tr:"Ilmu itu di dalam dada.",w:[
["الْعِلْمُ","ilmu","Mubtada' · marfu' dhammah","Isim · masdar","Mubtada' marfu' dengan dhammah zhahirah."],
["فِي","di dalam","Harf jar","Harf · mabni","Fii harf jar yang menjarkan isim sesudahnya."],
["الصَّدْرِ","dada","Ism majrur · kasrah","Isim jamid","Jar-majrur (fii ash-shadr) berkedudukan sebagai khabar mubtada', mahalnya marfu'."]]},
{cat:"Jazm",tr:"Siswa itu tidak menulis pelajaran.",w:[
["لَمْ","tidak (lampau)","Harf jazm dan nafi","Harf · mabni","Lam adalah harf yang menjazmkan fi'il mudhari' dan mengubah maknanya menjadi lampau yang dinegasikan."],
["يَكْتُبْ","menulis","Fi'il mudhari' · majzum sukun","Fi'il · tsulatsi mujarrad","Fi'il mudhari' majzum karena didahului lam, tanda jazmnya sukun."],
["الطَّالِبُ","siswa itu","Fa'il · marfu' dhammah","Isim fa'il · wazan فَاعِل","Fa'il tetap marfu' dengan dhammah zhahirah."],
["الدَّرْسَ","pelajaran itu","Maf'ul bih · manshub fathah","Isim · masdar","Maf'ul bih manshub dengan fathah zhahirah."]]},
{cat:"Nashb",tr:"Pemalas itu tidak akan berhasil.",w:[
["لَنْ","tidak akan","Harf nashb dan nafi","Harf · mabni","Lan adalah harf yang menashabkan fi'il mudhari' dan menegasikan masa depan."],
["يَنْجَحَ","berhasil","Fi'il mudhari' · manshub fathah","Fi'il · tsulatsi mujarrad","Fi'il mudhari' manshub karena didahului lan, tanda nashbnya fathah zhahirah. Najaha–yanjahu tsulatsi mujarrad."],
["الْكَسْلَانُ","pemalas itu","Fa'il · marfu' dhammah","Sifat · wazan فَعْلَان","Fa'il marfu' dengan dhammah. Al-kaslaan mengikuti wazan fa'laan."]]},
{cat:"Jumlah Fi'liyyah",tr:"Orang beriman itu memohon ampun kepada Tuhannya.",w:[
["اِسْتَغْفَرَ","memohon ampun","Fi'il madhi · mabni fathah","Fi'il · bab istif'al","Istighfaar adalah bab istif'al: tsulatsi mazid tiga huruf (hamzah, sin, ta') dari ghafara. Fi'il madhi mabni 'ala al-fath."],
["الْمُؤْمِنُ","orang beriman itu","Fa'il · marfu' dhammah","Isim fa'il · wazan مُفْعِل","Fa'il marfu' dengan dhammah. Al-mu'min isim fa'il dari aamana–yu'minu (bab if'al), wazan muf'il."],
["رَبَّهُ","Tuhannya","Maf'ul bih · manshub fathah","Isim + dhamir","Rabb maf'ul bih manshub dengan fathah, sekaligus mudhaf. Dhamir -hu berkedudukan mudhaf ilaih, mahalnya majrur."]]}
];
function nahwuWordHtml(ex,i,w,j){
 const on=nahwuSel&&nahwuSel[0]===i&&nahwuSel[1]===j;
 return `<button class="nahwu-word${on?' on':''}" onclick="nahwuSel=[${i},${j}];renderNahwu(true)" aria-label="${esc(w[1])}">
 ${nahwuShowN?`<span class="lbl lbl-n">Nahwu: ${esc(w[2])}</span>`:''}
 ${nahwuShowS?`<span class="lbl lbl-s">Sharaf: ${esc(w[3])}</span>`:''}
 <span class="arw">${esc(w[0])}</span><span class="arti">${esc(w[1])}</span></button>`;}
function renderNahwu(keep){view='nahwu';applyTheme();document.body.classList.add('ks-hide-fab');
 const cats=['Semua',...new Set(NAHWU_EX.map(e=>e.cat))];
 const list=NAHWU_EX.map((e,i)=>[e,i]).filter(([e])=>nahwuCat==='Semua'||e.cat===nahwuCat);
 const cards=list.map(([e,i])=>{
  const sel=(nahwuSel&&nahwuSel[0]===i)?e.w[nahwuSel[1]]:null;
  return `<div class="panel"><span class="badge">${esc(e.cat)}</span>
  <div class="nahwu-sentence">${e.w.map((w,j)=>nahwuWordHtml(e,i,w,j)).join('')}</div>
  <p class="small" style="margin:4px 0 0">Artinya: ${esc(e.tr)} <span class="meta">· ketuk kata untuk penjelasan lengkap</span></p>
  ${sel?`<div class="nahwu-detail"><span class="arw">${esc(sel[0])}</span> <b>${esc(sel[1])}</b><br>
   <b>Nahwu:</b> ${esc(sel[2])}<br><b>Sharaf:</b> ${esc(sel[3])}<br>${esc(sel[4])}${nsWordRefsHtml(sel[2],sel[3])}</div>`:''}
   ${nsAnswerRefsHtml(e.w.map(w=>[w[2],w[3]]))}
  </div>`}).join('');
 app.innerHTML=header()+`<main><button class="back" onclick="renderHome()">← Perpustakaan</button>
 <h2 style="color:var(--clay-d)">Nahwu Sharaf</h2>
 <p class="small">Analisis kata per kata di atas teks Arab untuk yang belajar kitab kuning: label <b style="color:#0B5D46">hijau</b> adalah nahwu (kedudukan dan i'rab), label <b style="color:#8a6d1a">kuning</b> adalah sharaf (jenis kata dan wazan). Ketuk kata Arab untuk penjelasan lengkapnya. Setiap jawaban disertai rujukan bab dari berbagai kitab nahwu dan sharaf.</p>
 <div class="seg">
  <button class="seg-n ${nahwuShowN?'on':''}" onclick="nahwuShowN=!nahwuShowN;renderNahwu(true)">${nahwuShowN?'✓ ':''}Nahwu (hijau)</button>
  <button class="seg-s ${nahwuShowS?'on':''}" onclick="nahwuShowS=!nahwuShowS;renderNahwu(true)">${nahwuShowS?'✓ ':''}Sharaf (kuning)</button>
 </div>
 ${nahwuFreeHtml()}
 <h3 style="color:var(--clay-d);margin:14px 0 4px">Contoh Terverifikasi</h3>
 <div class="chips">${cats.map(c=>`<button class="chip ${c===nahwuCat?'on':''}" onclick="nahwuCat='${esc(c)}';nahwuSel=null;renderNahwu(true)">${esc(c)}</button>`).join('')}</div>
 <div class="count">${list.length} contoh kalimat terverifikasi · dibaca kanan ke kiri</div>
 ${cards}
 <button class="chapter" onclick="renderQuiz()"><span class="no">✎</span>
  <span><b>Lanjut Kuis Kitab</b><br><span class="meta">Uji nahwu dan sharaf dengan soal bertingkat</span></span>
  <span class="chev">›</span></button>
 </main>`+nav();if(!keep)window.scrollTo(0,0);}

// ===== Kuis Kitab (bank soal terpisah, dimuat saat kuis dibuka) =====
// Sumber bank: quiz/bank-soal.json (dibangun quiz/buat-bank-soal.py), ditanam
// sebagai JSON di halaman karena fetch berkas lokal diblokir WebView Android;
// di-parse hanya saat menu Kuis pertama dibuka agar aplikasi tetap ringan.
let BANK=null,quiz=null,_bankPromise=null;
function ksFetchJson(name){return fetch('data/'+name+'.json?v=20270101b',{cache:'force-cache'}).then(r=>{if(!r.ok)throw new Error(r.status);return r.json();});}
const QUIZ_CATS=['Nahwu','Shorof','Fiqih','Hadits','Akhlak & Adab','Tasawuf','Tafsir','Ilmu Mantiq'];
const QUIZ_LV=['Pemula','Sedang','Rumit'];
function loadBank(){if(BANK)return Promise.resolve(BANK);
 if(!_bankPromise)_bankPromise=ksFetchJson('bank-soal').then(d=>{BANK=d;return BANK;}).catch(()=>{BANK={soal:[]};return BANK;});
 return _bankPromise;}
function ksLoadingPanel(teks){return header()+'<main><div class="panel" style="text-align:center;padding:28px 16px"><b>'+teks+'</b><p class="meta">Sebentar ya, datanya sedang diambil…</p></div></main>'+nav();}
function quizCount(cat,lv){if(!BANK)return 0;return BANK.soal.filter(q=>(!cat||q[0]===cat)&&(!lv||q[1]===lv)).length;}
function quizBest(cat){const h=LS.get('mahdi_quiz_history',[]).filter(x=>x.cat===cat);
 return h.length?Math.max(...h.map(x=>Math.round(x.score/x.total*100))):null;}
async function renderQuiz(){view='quiz';applyTheme();if(!BANK){app.innerHTML=ksLoadingPanel('Memuat Kuis Kitab');await loadBank();if(view!=='quiz')return;}
 const total=quizCount(null,null),hist=LS.get('mahdi_quiz_history',[]);
 const cards=QUIZ_CATS.map(c=>{const n=quizCount(c,null),best=quizBest(c);
  const per=QUIZ_LV.map(l=>l+' '+quizCount(c,l)).join(' · ');
  return `<button class="quizcat" onclick="renderQuizLevel('${esc(c)}')">
   <b>${esc(c)}</b><span>${n.toLocaleString('id-ID')} soal · ${per}</span>
   <span>${best===null?'Belum pernah dikerjakan':'Skor terbaik '+best+'%'}</span></button>`}).join('');
 const rows=hist.slice(0,5).map(x=>`<div class="kv"><span>${esc(x.cat)} · ${esc(x.lv)}</span>
  <span><b>${x.score}/${x.total}</b> · ${new Date(x.ts).toLocaleDateString('id-ID',{day:'numeric',month:'short'})}</span></div>`).join('');
 app.innerHTML=header()+`<main><button class="back" onclick="renderHome()">← Perpustakaan</button>
 <h2>Kuis Kitab</h2>
 <div class="quizgrid">${cards}
  <button class="quizcat" onclick="renderQuizLevel('Campuran')"><b>Campuran Semua</b>
   <span>${total.toLocaleString('id-ID')} soal dari semua kategori</span><span>Uji menyeluruh</span></button>
 </div>
 <button class="chapter" onclick="renderMantiq()"><span class="no">⚖</span>
  <span><b>Materi Ilmu Mantiq</b><br><span class="meta">${MANTIQ.length} bab ringkas As-Sullam al-Munawraq &amp; Isaguji, baca sebelum kuisnya</span></span>
  <span class="chev">›</span></button>
 ${hist.length?`<details class="fold"><summary>Riwayat Skor (${hist.length} sesi)</summary>${rows}
  <p class="small">Riwayat tersimpan di HP ini dan ikut cadangan data.</p></details>`
  :'<p class="small">Belum ada riwayat skor. Pilih kategori untuk mulai.</p>'}
 </main>`+nav();window.scrollTo(0,0);}
async function renderQuizLevel(cat){view='quiz';if(!BANK){app.innerHTML=ksLoadingPanel('Memuat Kuis Kitab');await loadBank();if(view!=='quiz')return;}
 const btns=[...QUIZ_LV,'Campuran'].map(l=>{
  const n=quizCount(cat==='Campuran'?null:cat,l==='Campuran'?null:l);
  return `<button class="chapter" ${n?'':'disabled'} onclick="startQuiz('${esc(cat)}','${l}')">
   <span class="no">${l==='Pemula'?'١':l==='Sedang'?'٢':l==='Rumit'?'٣':'✦'}</span>
   <span><b>Tingkat ${l}</b><br><span class="meta">${n.toLocaleString('id-ID')} soal tersedia · sesi 10 soal acak</span></span>
   <span class="chev">›</span></button>`}).join('');
 app.innerHTML=header()+`<main><button class="back" onclick="renderQuiz()">← Kuis Kitab</button>
 <h2>Kuis ${esc(cat)}</h2>
 <div class="count">Pilih tingkat kesulitan</div>${btns}
 ${cat==='Ilmu Mantiq'?`<button class="chapter" onclick="renderMantiq()"><span class="no">⚖</span>
   <span><b>Materi Ilmu Mantiq</b><br><span class="meta">${MANTIQ.length} bab ringkas untuk belajar sebelum kuis</span></span>
   <span class="chev">›</span></button>`:''}
 <p class="small">Soal dari pengetahuan kitab klasik yang mapan dan isi kitab lengkap di aplikasi. Setiap jawaban disertai penjelasan dan rujukan.</p>
 </main>`+nav();window.scrollTo(0,0);}
function shuffleArr(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
async function startQuiz(cat,lv){if(!BANK){app.innerHTML=ksLoadingPanel('Memuat soal');await loadBank();}
 let pool=BANK.soal.filter(q=>(cat==='Campuran'||q[0]===cat)&&(lv==='Campuran'||q[1]===lv));
 pool=shuffleArr(pool).slice(0,10).map(q=>{
  const correct=q[3][q[4]];
  return {cat:q[0],lv:q[1],q:q[2],opts:shuffleArr(q[3]),correct,why:q[5],ref:q[6]||''};});
 quiz={cat,lv,qs:pool,idx:0,score:0,chosen:null};
 renderQuizPlay();}
function renderQuizPlay(){view='quizplay';const it=quiz.qs[quiz.idx];
 const done=quiz.chosen!==null;
 const opts=it.opts.map((o,i)=>{
  let cls='opt';
  if(done&&o===it.correct)cls+=' correct';
  else if(done&&i===quiz.chosen)cls+=' wrong';
  return `<button class="${cls}" ${done?'disabled':''} onclick="answerQuiz(${i})">${'ABCD'[i]}. ${esc(o)}</button>`}).join('');
 app.innerHTML=header()+`<main><button class="back" onclick="renderQuiz()">← Kuis Kitab</button>
 <div class="qmeta"><span>Kuis ${esc(quiz.cat)} · ${esc(quiz.lv)}</span><span>Skor ${quiz.score}</span></div>
 <div class="progress"><i style="width:${Math.round((quiz.idx+(done?1:0))/quiz.qs.length*100)}%"></i></div>
 <div class="count">Soal ${quiz.idx+1} dari ${quiz.qs.length} · ${esc(it.cat)} · ${esc(it.lv)}</div>
 <div class="panel"><b style="font-size:16.5px;line-height:1.6">${esc(it.q)}</b></div>
 ${opts}
 ${done?`<div class="${it.opts[quiz.chosen]===it.correct?'okmsg':'err'}">
   ${it.opts[quiz.chosen]===it.correct?'✓ Benar.':'✕ Belum tepat. Jawaban benar: '+esc(it.correct)+'.'}
   <div style="margin-top:5px">${esc(it.why)}</div>
   ${it.ref?`<div class="meta" style="margin-top:5px">Rujukan: ${esc(refStrLengkap(it.ref))}</div>`:''}</div>
  <div class="stickybar"><button class="btn" onclick="nextQuiz()">${quiz.idx+1<quiz.qs.length?'Soal Berikutnya':'Lihat Hasil'}</button></div>`
  :`<button class="btn btn2" onclick="renderQuiz()">Berhenti & Kembali ke Kuis</button>`}
 </main>`+nav();window.scrollTo(0,0);}
function answerQuiz(i){if(quiz.chosen!==null)return;quiz.chosen=i;
 if(quiz.qs[quiz.idx].opts[i]===quiz.qs[quiz.idx].correct)quiz.score++;
 renderQuizPlay();}
function nextQuiz(){if(quiz.idx+1<quiz.qs.length){quiz.idx++;quiz.chosen=null;renderQuizPlay();}
 else finishQuiz();}
function finishQuiz(){view='quizresult';
 const total=quiz.qs.length,pct=Math.round(quiz.score/total*100);
 const hist=LS.get('mahdi_quiz_history',[]);
 hist.unshift({cat:quiz.cat,lv:quiz.lv,score:quiz.score,total,ts:Date.now()});
 LS.set('mahdi_quiz_history',hist.slice(0,30));
 const msg=pct>=90?'Luar biasa, penguasaan sangat baik.':pct>=70?'Bagus, tinggal sedikit lagi.':
  pct>=50?'Cukup baik, ulangi untuk menguatkan.':'Terus belajar, baca lagi kitabnya lalu coba lagi.';
 app.innerHTML=header()+`<main><h2>Hasil Kuis ${esc(quiz.cat)}</h2>
 <div class="hero" style="text-align:center"><div class="ar">${quiz.score} / ${total}</div>
  <h2>Skor ${pct}%</h2><p>${msg}</p>
  <p style="margin-top:6px">Tingkat ${esc(quiz.lv)} · riwayat skor tersimpan</p></div>
 <button class="btn" onclick="startQuiz('${esc(quiz.cat)}','${esc(quiz.lv)}')">Ulangi Kuis (Soal Acak Baru)</button>
 <div class="row" style="margin-top:9px">
  <button class="btn btn2" onclick="renderQuiz()">Pilih Kategori Lain</button>
  <button class="btn btn2" onclick="renderHome()">Ke Perpustakaan</button>
 </div></main>`+nav();window.scrollTo(0,0);}


// ===== 1.17.0 Perbaikan Tanya/Kasus + halaman baca bergulir =====
// Stemming & sinonim sama persis dengan pembangun indeks isi kitab lengkap.
const TJ_SYN2={"shalat": "shalat", "sholat": "shalat", "solat": "shalat", "salat": "shalat", "sembahyang": "shalat", "shalaat": "shalat", "wudhu": "wudhu", "wudu": "wudhu", "wudlu": "wudhu", "berwudhu": "wudhu", "wudlhu": "wudhu", "tayamum": "tayamum", "tayammum": "tayamum", "bertayamum": "tayamum", "adzan": "adzan", "azan": "adzan", "iqamah": "iqamah", "iqomat": "iqamah", "iqomah": "iqamah", "iqamat": "iqamah", "zhuhur": "zhuhur", "dzuhur": "zhuhur", "zuhur": "zhuhur", "dhuhur": "zhuhur", "ashar": "ashar", "asar": "ashar", "ashr": "ashar", "maghrib": "maghrib", "magrib": "maghrib", "maghreb": "maghrib", "isya": "isya", "isyak": "isya", "isyaa": "isya", "jumat": "jumat", "jumah": "jumat", "jumuah": "jumat", "ramadhan": "ramadhan", "ramadan": "ramadhan", "romadhon": "ramadhan", "ramadlan": "ramadhan", "romadhan": "ramadhan", "puasa": "puasa", "puoso": "puasa", "sawm": "puasa", "shaum": "puasa", "berpuasa": "puasa", "zakat": "zakat", "zakah": "zakat", "berzakat": "zakat", "qadha": "qadha", "qodho": "qadha", "kodho": "qadha", "qada": "qadha", "mengqadha": "qadha", "fidyah": "fidyah", "fidya": "fidyah", "kafarat": "kafarat", "kaffarah": "kafarat", "kifarat": "kafarat", "kafarah": "kafarat", "haid": "haid", "haidh": "haid", "haidl": "haid", "menstruasi": "haid", "istri": "istri", "isteri": "istri", "sentuh": "sentuh", "bersentuhan": "sentuh", "menyentuh": "sentuh", "sentuhan": "sentuh", "tersentuh": "sentuh", "usap": "usap", "mengusap": "usap", "diusap": "usap", "usapan": "usap", "mengusapkan": "usap", "suci": "suci", "bersuci": "suci", "mensucikan": "suci", "menyucikan": "suci", "disucikan": "suci", "kesucian": "suci", "penyucian": "suci", "mensuciki": "suci", "batal": "batal", "membatalkan": "batal", "dibatalkan": "batal", "batalkan": "batal", "batalkah": "batal", "pembatalan": "batal", "membatalkannya": "batal", "talak": "talak", "thalaq": "talak", "talaq": "talak", "cerai": "talak", "ditalak": "talak", "menalak": "talak", "nikah": "nikah", "kawin": "nikah", "pernikahan": "nikah", "perkawinan": "nikah", "menikah": "nikah", "menikahi": "nikah", "dinikahi": "nikah", "waris": "waris", "faraidh": "waris", "faraid": "waris", "warisan": "waris", "pewaris": "waris", "mewarisi": "waris", "wakaf": "wakaf", "waqaf": "wakaf", "berwakaf": "wakaf", "utang": "utang", "hutang": "utang", "berutang": "utang", "berhutang": "utang", "pengutang": "utang", "kurban": "kurban", "qurban": "kurban", "udhiyah": "kurban", "berkurban": "kurban", "akikah": "akikah", "aqiqah": "akikah", "aqikah": "akikah", "umrah": "umrah", "umroh": "umrah", "umra": "umrah", "tawaf": "tawaf", "thawaf": "tawaf", "thowaf": "tawaf", "thawwaf": "tawaf", "sai": "sai", "sa'i": "sai", "wukuf": "wukuf", "wuquf": "wukuf", "jenazah": "jenazah", "mayit": "jenazah", "mayat": "jenazah", "janazah": "jenazah", "kubur": "kubur", "makam": "kubur", "pemakaman": "kubur", "mengubur": "kubur", "dikubur": "kubur", "maulid": "maulid", "molod": "maulid", "maulud": "maulid", "bidah": "bidah", "bid'ah": "bidah", "bidat": "bidah", "taubat": "taubat", "tobat": "taubat", "bertaubat": "taubat", "bertobat": "taubat", "dzikir": "dzikir", "zikir": "dzikir", "berdzikir": "dzikir", "berzikir": "dzikir", "doa": "doa", "du'a": "doa", "berdoa": "doa", "wara": "wara", "wara'": "wara", "tawakal": "tawakal", "tawakkal": "tawakal", "bertawakal": "tawakal", "ridha": "ridha", "ridho": "ridha", "rela": "ridha", "keridhaan": "ridha", "keridhoan": "ridha", "riya": "riya", "riya'": "riya", "hasad": "hasad", "dengki": "hasad", "iri": "hasad", "kedengkian": "hasad", "ghibah": "ghibah", "gibah": "ghibah", "menggunjing": "ghibah", "gunjing": "ghibah", "takabbur": "takabbur", "sombong": "takabbur", "kesombongan": "takabbur", "takabur": "takabbur", "khusyuk": "khusyuk", "khusyu": "khusyuk", "kekhusyukan": "khusyuk", "tafakkur": "tafakkur", "tafakur": "tafakkur", "bertfakkur": "tafakkur", "karamah": "karamah", "karomah": "karamah", "keramat": "karamah", "mukjizat": "mukjizat", "mu'jizat": "mukjizat", "mukjizah": "mukjizat", "kiamat": "kiamat", "qiyamat": "kiamat", "qiyamah": "kiamat", "surga": "surga", "jannah": "surga", "jannat": "surga", "neraka": "neraka", "jahannam": "neraka", "jahanam": "neraka", "setan": "setan", "syaitan": "setan", "syetan": "setan", "syaithan": "setan", "barzakh": "barzakh", "barzah": "barzakh", "alam barzakh": "barzakh", "syafaat": "syafaat", "syafa'at": "syafaat", "syafaah": "syafaat", "shirath": "shirath", "sirat": "shirath", "shirat": "shirath", "tarawih": "tarawih", "taraweh": "tarawih", "terawih": "tarawih", "tarawikh": "tarawih", "tahajud": "tahajud", "tahajjud": "tahajud", "dhuha": "dhuha", "duha": "dhuha", "dluha": "dhuha", "jamaah": "jamaah", "berjamaah": "jamaah", "jemaah": "jamaah", "makmum": "makmum", "ma'mum": "makmum", "khutbah": "khutbah", "khotbah": "khutbah", "berkhutbah": "khutbah", "khatib": "khatib", "khotib": "khatib", "musafir": "musafir", "safar": "musafir", "bepergian": "musafir", "perjalanan jauh": "musafir", "qashar": "qashar", "qasar": "qashar", "qoshor": "qashar", "mengqashar": "qashar", "qashr": "qashar", "jamak": "jamak", "jama": "jamak", "menjamak": "jamak", "dijamak": "jamak", "aurat": "aurat", "aurot": "aurat", "mukena": "mukena", "mukenah": "mukena", "telekung": "mukena", "sajadah": "sajadah", "sejadah": "sajadah", "masjid": "masjid", "mesjid": "masjid", "musholla": "musholla", "musala": "musholla", "mushola": "musholla", "langgar": "musholla", "surau": "musholla", "kiblat": "kiblat", "qiblat": "kiblat", "kiblatnya": "kiblat", "rakaat": "rakaat", "rokaat": "rakaat", "rekaat": "rakaat", "rakaatnya": "rakaat", "ruku": "ruku", "rukuk": "ruku", "ruku'": "ruku", "berruku": "ruku", "tasyahud": "tasyahud", "tahiyat": "tasyahud", "tahiyyat": "tasyahud", "tahiyyah": "tasyahud", "fatihah": "fatihah", "alfatihah": "fatihah", "al-fatihah": "fatihah", "shalawat": "shalawat", "solawat": "shalawat", "selawat": "shalawat", "sholawat": "shalawat", "basmalah": "basmalah", "bismillah": "basmalah", "istighfar": "istighfar", "istigfar": "istighfar", "beristighfar": "istighfar", "muqorin": "muqorin", "muqaran": "muqorin", "muqoron": "muqorin", "muqarin": "muqorin", "mazhab": "mazhab", "madzhab": "mazhab", "mahzab": "mazhab", "madhab": "mazhab", "syafii": "syafii", "syafi'i": "syafii", "syafiiyah": "syafii", "syafi'iyah": "syafii", "hanbali": "hanbali", "hambali": "hanbali", "hanbaliyah": "hanbali", "qullah": "qullah", "kullah": "qullah", "qulah": "qullah", "mustamal": "mustamal", "musta'mal": "mustamal", "mustakmal": "mustamal", "thaharah": "thaharah", "taharah": "thaharah", "thoharoh": "thaharah", "toharoh": "thaharah", "alkohol": "alkohol", "khamr": "alkohol", "khamar": "alkohol", "miras": "alkohol", "khomr": "alkohol", "kencing": "kencing", "pipis": "kencing", "berkencing": "kencing", "suntik": "suntik", "vaksin": "suntik", "imunisasi": "suntik", "disuntik": "suntik", "menyuntik": "suntik", "suntikan": "suntik", "gendong": "gendong", "menggendong": "gendong", "digendong": "gendong", "gendongan": "gendong", "lambat": "lambat", "kesiangan": "lambat", "terlambat": "lambat", "telat": "lambat", "tidur": "tidur", "ketiduran": "tidur", "tertidur": "tidur", "tidurnya": "tidur", "quran": "quran", "alquran": "quran", "koran": "quran", "al-quran": "quran", "qur'an": "quran", "hadits": "hadits", "hadis": "hadits", "hadith": "hadits", "alhadits": "hadits", "sunnah": "sunnah", "sunah": "sunnah", "sunnat": "sunnah", "wajib": "wajib", "kewajiban": "wajib", "mewajibkan": "wajib", "diwajibkan": "wajib", "wajibnya": "wajib", "utama": "utama", "keutamaan": "utama", "mengutamakan": "utama", "diutamakan": "utama", "dekat": "dekat", "kedekatan": "dekat", "mendekatkan": "dekat", "pendekatan": "dekat", "sakit": "sakit", "penyakit": "sakit", "kesakitan": "sakit", "beda": "beda", "perbedaan": "beda", "berbeda": "beda", "membedakan": "beda", "dibedakan": "beda", "bedanya": "beda", "umpama": "umpama", "perumpamaan": "umpama", "umpamanya": "umpama", "seumpama": "umpama", "buat": "buat", "perbuatan": "buat", "berbuat": "buat", "dibuat": "buat", "membuat": "buat", "jalan": "jalan", "perjalanan": "jalan", "berjalan": "jalan", "menjalani": "jalan", "dijalani": "jalan", "turut": "turut", "memperturutkan": "turut", "menurut": "turut", "diperturutkan": "turut", "boleh": "boleh", "diperbolehkan": "boleh", "memperbolehkan": "boleh", "kebolehan": "boleh", "dibolehkan": "boleh", "hitung": "hitung", "menghitung": "hitung", "dihitung": "hitung", "perhitungan": "hitung", "menghitungnya": "hitung", "tabung": "tabung", "tabungan": "tabung", "menabung": "tabung", "ditabung": "tabung", "makan": "makan", "makanan": "makan", "memakan": "makan", "dimakan": "makan", "minum": "minum", "minuman": "minum", "meminum": "minum", "diminum": "minum", "pakai": "pakai", "pakaian": "pakai", "memakai": "pakai", "dipakai": "pakai", "berpakaian": "pakai", "baca": "baca", "bacaan": "baca", "membaca": "baca", "dibaca": "baca", "pembacaan": "baca", "tahu": "tahu", "mengetahui": "tahu", "diketahui": "tahu", "pengetahuan": "tahu", "ketahui": "tahu", "ajar": "ajar", "mengajar": "ajar", "diajarkan": "ajar", "pengajaran": "ajar", "pelajaran": "ajar", "belajar": "ajar", "mempelajari": "ajar", "dipelajari": "ajar", "ambil": "ambil", "mengambil": "ambil", "diambil": "ambil", "pengambilan": "ambil", "kaji": "kaji", "mengaji": "kaji", "dikaji": "kaji", "pengajian": "kaji", "kenal": "kenal", "mengenal": "kenal", "dikenal": "kenal", "pengenalan": "kenal", "terkenal": "kenal", "sapu": "sapu", "menyapu": "sapu", "disapu": "sapu", "tulis": "tulis", "menulis": "tulis", "ditulis": "tulis", "penulisan": "tulis", "tulisan": "tulis", "lihat": "lihat", "melihat": "lihat", "dilihat": "lihat", "penglihatan": "lihat", "kelihatan": "lihat", "dengar": "dengar", "mendengar": "dengar", "didengar": "dengar", "pendengaran": "dengar", "terdengar": "dengar", "tolong": "tolong", "menolong": "tolong", "ditolong": "tolong", "pertolongan": "tolong", "penolong": "tolong", "telan": "telan", "menelan": "telan", "ditelan": "telan", "tertelen": "telan", "tertelan": "telan", "tutup": "tutup", "menutup": "tutup", "ditutup": "tutup", "tertutup": "tutup", "penutup": "tutup", "beri": "beri", "memberi": "beri", "diberi": "beri", "pemberian": "beri", "memberikan": "beri", "diberikan": "beri", "mandi": "mandi", "memandikan": "mandi", "dimandikan": "mandi", "permandian": "mandi", "bakti": "bakti", "berbakti": "bakti", "kebaktian": "bakti", "hubung": "hubung", "berhubungan": "hubung", "hubungan": "hubung", "menghubungkan": "hubung", "dihubungkan": "hubung", "bicara": "bicara", "berbicara": "bicara", "pembicaraan": "bicara", "dibicarakan": "bicara", "membicarakan": "bicara", "kena": "kena", "terkena": "kena", "mengenai": "kena", "dikenai": "kena", "masuk": "masuk", "termasuk": "masuk", "memasuki": "masuk", "dimasuki": "masuk", "kemasukan": "masuk", "larang": "larang", "terlarang": "larang", "melarang": "larang", "dilarang": "larang", "larangan": "larang", "hari": "hari", "sehari": "hari", "harian": "hari", "bulan": "bulan", "sebulan": "bulan", "bulanan": "bulan", "tahun": "tahun", "setahun": "tahun", "tahunan": "tahun", "pembatal": "batal", "tuntut": "tuntut", "penuntut": "tuntut", "menuntut": "tuntut", "dituntut": "tuntut", "tuntutan": "tuntut", "erti": "erti", "pengertian": "erti", "mengerti": "erti", "dimengerti": "erti", "penyapu": "sapu", "kembang": "kembang", "berkembang": "kembang", "mengembangkan": "kembang", "perkembangan": "kembang", "sembuh": "sembuh", "menyembuhkan": "sembuh", "disembuhkan": "sembuh", "penyembuhan": "sembuh", "kesembuhan": "sembuh", "obat": "obat", "mengobati": "obat", "diobati": "obat", "pengobatan": "obat", "berobat": "obat", "rawat": "rawat", "merawat": "rawat", "dirawat": "rawat", "perawatan": "rawat", "jaga": "jaga", "menjaga": "jaga", "dijaga": "jaga", "penjagaan": "jaga", "terjaga": "jaga", "ingat": "ingat", "mengingat": "ingat", "diingat": "ingat", "ingatan": "ingat", "teringat": "ingat", "mengingatkan": "ingat", "lupa": "lupa", "melupakan": "lupa", "dilupakan": "lupa", "kelupaan": "lupa", "terlupa": "lupa", "ragu": "ragu", "keraguan": "ragu", "meragukan": "ragu", "diragukan": "ragu", "yakin": "yakin", "keyakinan": "yakin", "meyakini": "yakin", "diyakini": "yakin", "yaqin": "yakin", "sangka": "sangka", "menyangka": "sangka", "disangka": "sangka", "sangkaan": "sangka", "prasangka": "sangka", "harap": "harap", "mengharap": "harap", "diharap": "harap", "harapan": "harap", "pengharapan": "harap", "cinta": "cinta", "mencintai": "cinta", "dicintai": "cinta", "kecintaan": "cinta", "pencinta": "cinta", "benci": "benci", "membenci": "benci", "dibenci": "benci", "kebencian": "benci", "pembenci": "benci", "marah": "marah", "memarahi": "marah", "dimarahi": "marah", "kemarahan": "marah", "pemarah": "marah", "takut": "takut", "menakuti": "takut", "ditakuti": "takut", "ketakutan": "takut", "penakut": "takut", "khauf": "takut", "sedih": "sedih", "kesedihan": "sedih", "menyedihkan": "sedih", "senang": "senang", "kesenangan": "senang", "menyenangkan": "senang", "bersenang": "senang", "susah": "susah", "kesusahan": "susah", "menyusahkan": "susah", "mudah": "mudah", "kemudahan": "mudah", "memudahkan": "mudah", "dimudahkan": "mudah", "sulit": "sulit", "kesulitan": "sulit", "menyulitkan": "sulit", "berat": "berat", "keberatan": "berat", "memberatkan": "berat", "diberatkan": "berat", "ringan": "ringan", "keringanan": "ringan", "meringankan": "ringan", "diringankan": "ringan", "kuat": "kuat", "kekuatan": "kuat", "menguatkan": "kuat", "diperkuat": "kuat", "lemah": "lemah", "kelemahan": "lemah", "melemahkan": "lemah", "dilemahkan": "lemah", "besar": "besar", "kebesaran": "besar", "membesarkan": "besar", "diperbesar": "besar", "kecil": "kecil", "mengecilkan": "kecil", "diperkecil": "kecil", "panjang": "panjang", "kepanjangan": "panjang", "memanjangkan": "panjang", "diperpanjang": "panjang", "pendek": "pendek", "memendekkan": "pendek", "diperpendek": "pendek", "tinggi": "tinggi", "ketinggian": "tinggi", "meninggikan": "tinggi", "ditinggikan": "tinggi", "rendah": "rendah", "kerendahan": "rendah", "merendahkan": "rendah", "direndahkan": "rendah", "rendah hati": "rendah", "mulia": "mulia", "kemuliaan": "mulia", "memuliakan": "mulia", "dimuliakan": "mulia", "hina": "hina", "kehinaan": "hina", "menghinakan": "hina", "dihinakan": "hina", "penghinaan": "hina", "baik": "baik", "kebaikan": "baik", "memperbaiki": "baik", "diperbaiki": "baik", "perbaikan": "baik", "sebaiknya": "baik", "buruk": "buruk", "keburukan": "buruk", "memburuk": "buruk", "benar": "benar", "kebenaran": "benar", "membenarkan": "benar", "dibenarkan": "benar", "salah": "salah", "kesalahan": "salah", "menyalahkan": "salah", "disalahkan": "salah", "bersalah": "salah", "dosa": "dosa", "berdosa": "dosa", "pendosa": "dosa", "pahala": "pahala", "berpahala": "pahala", "dunia": "dunia", "keduniaan": "dunia", "akhirat": "akhirat", "keakhiratan": "akhirat", "hati": "hati", "kehati-hatian": "hati", "jiwa": "jiwa", "kejiwaan": "jiwa", "akal": "akal", "berakal": "akal", "keakalan": "akal", "ilmu": "ilmu", "keilmuan": "ilmu", "berilmu": "ilmu", "amal": "amal", "beramal": "amal", "mengamalkan": "amal", "diamalkan": "amal", "amalan": "amal", "pengamalan": "amal", "ibadah": "ibadah", "beribadah": "ibadah", "peribadatan": "ibadah", "iman": "iman", "beriman": "iman", "keimanan": "iman", "mengimani": "iman", "diimani": "iman", "islam": "islam", "keislaman": "islam", "mengislamkan": "islam", "tauhid": "tauhid", "bertauhid": "tauhid", "ketauhidan": "tauhid", "syirik": "syirik", "menyekutukan": "syirik", "kesyirikan": "syirik", "musyrik": "syirik", "kufur": "kufur", "kekufuran": "kufur", "mengingkari": "kufur", "ingkar": "kufur", "munafik": "munafik", "kemunafikan": "munafik", "fasik": "fasik", "kefasikan": "fasik", "murtad": "murtad", "kemurtadan": "murtad", "zina": "zina", "berzina": "zina", "perzinaan": "zina", "pezina": "zina", "curi": "curi", "mencuri": "curi", "dicuri": "curi", "pencurian": "curi", "pencuri": "curi", "bunuh": "bunuh", "membunuh": "bunuh", "dibunuh": "bunuh", "pembunuhan": "bunuh", "pembunuh": "bunuh", "terbunuh": "bunuh", "saksi": "saksi", "menyaksikan": "saksi", "disaksikan": "saksi", "kesaksian": "saksi", "persaksian": "saksi", "janji": "janji", "berjanji": "janji", "menjanjikan": "janji", "dijanjikan": "janji", "perjanjian": "janji", "amanah": "amanah", "beramanah": "amanah", "mengamanahkan": "amanah", "adil": "adil", "keadilan": "adil", "mengadili": "adil", "diadili": "adil", "peradilan": "adil", "zalim": "zalim", "kezaliman": "zalim", "menzalimi": "zalim", "dizalimi": "zalim", "kezhaliman": "zalim", "zhalim": "zalim", "jujur": "jujur", "kejujuran": "jujur", "bohong": "bohong", "berbohong": "bohong", "kebohongan": "bohong", "pembohong": "bohong", "dusta": "bohong", "berdusta": "bohong", "pendusta": "bohong", "aman": "aman", "keamanan": "aman", "mengamankan": "aman", "diamankan": "aman", "damai": "damai", "kedamaian": "damai", "perdamaian": "damai", "mendamaikan": "damai", "perang": "perang", "berperang": "perang", "peperangan": "perang", "memerangi": "perang", "menang": "menang", "kemenangan": "menang", "memenangkan": "menang", "dimenangkan": "menang", "pemenang": "menang", "kalah": "kalah", "kekalahan": "kalah", "mengalahkan": "kalah", "dikalahkan": "kalah", "hidup": "hidup", "kehidupan": "hidup", "menghidupkan": "hidup", "dihidupkan": "hidup", "penghidupan": "hidup", "mati": "mati", "kematian": "mati", "mematikan": "mati", "dimatikan": "mati", "lahir": "lahir", "kelahiran": "lahir", "melahirkan": "lahir", "dilahirkan": "lahir", "terlahir": "lahir", "tumbuh": "tumbuh", "pertumbuhan": "tumbuh", "menumbuhkan": "tumbuh", "buah": "buah", "berbuah": "buah", "membuahkan": "buah", "hasil": "hasil", "menghasilkan": "hasil", "dihasilkan": "hasil", "penghasilan": "hasil", "berhasil": "hasil", "keberhasilan": "hasil", "usaha": "usaha", "berusaha": "usaha", "mengusahakan": "usaha", "diusahakan": "usaha", "perusahaan": "usaha", "pengusaha": "usaha", "kerja": "kerja", "bekerja": "kerja", "mengerjakan": "kerja", "dikerjakan": "kerja", "pekerjaan": "kerja", "pekerja": "kerja", "dagang": "dagang", "berdagang": "dagang", "perdagangan": "dagang", "pedagang": "dagang", "dagangan": "dagang", "mendagangkan": "dagang", "jual": "jual", "menjual": "jual", "dijual": "jual", "penjualan": "jual", "penjual": "jual", "berjualan": "jual", "beli": "beli", "membeli": "beli", "dibeli": "beli", "pembelian": "beli", "pembeli": "beli", "berbelanja": "beli", "belanja": "beli", "harga": "harga", "berharga": "harga", "menghargai": "harga", "dihargai": "harga", "penghargaan": "harga", "mahal": "mahal", "kemahalan": "mahal", "murah": "murah", "kemurahan": "murah", "kaya": "kaya", "kekayaan": "kaya", "memperkaya": "kaya", "orang kaya": "kaya", "miskin": "miskin", "kemiskinan": "miskin", "memiskinkan": "miskin", "fakir": "fakir", "kefakiran": "fakir", "yatim": "yatim", "keyatiman": "yatim", "janda": "janda", "kejandaan": "janda", "duda": "duda", "kedudaan": "duda", "anak": "anak", "beranak": "anak", "keanakan": "anak", "ibu": "ibu", "keibuan": "ibu", "ayah": "ayah", "keayahan": "ayah", "bapak": "ayah", "keluarga": "keluarga", "berkeluarga": "keluarga", "kekeluargaan": "keluarga", "tetangga": "tetangga", "bertetangga": "tetangga", "ketetanggaan": "tetangga", "tamu": "tamu", "bertamu": "tamu", "kedatangan tamu": "tamu", "sahabat": "sahabat", "bersahabat": "sahabat", "persahabatan": "sahabat", "teman": "teman", "berteman": "teman", "pertemanan": "teman", "musuh": "musuh", "bermusuhan": "musuh", "permusuhan": "musuh", "memusuhi": "musuh", "guru": "guru", "berguru": "guru", "keguruan": "guru", "murid": "murid", "kemuridan": "murid", "santri": "santri", "kesantrian": "santri", "ulama": "ulama", "keulamaan": "ulama", "kyai": "kyai", "kiai": "kyai", "ustadz": "ustadz", "ustad": "ustadz", "ustaz": "ustadz", "syekh": "syekh", "syaikh": "syekh", "syeikh": "syekh", "sheikh": "syekh", "imam": "imam", "keimaman": "imam", "mengimami": "imam", "diimami": "imam", "khalifah": "khalifah", "kekhalifahan": "khalifah", "raja": "raja", "kerajaan": "raja", "merajai": "raja", "pemimpin": "pemimpin", "kepemimpinan": "pemimpin", "memimpin": "pemimpin", "dipimpin": "pemimpin", "rakyat": "rakyat", "kerakyatan": "rakyat", "negara": "negara", "kenegaraan": "negara", "bernegara": "negara", "kota": "kota", "perkotaan": "kota", "desa": "desa", "pedesaan": "desa", "kampung": "desa", "rumah": "rumah", "perumahan": "rumah", "berumah": "rumah", "jalanan": "jalan", "pasar": "pasar", "pasaran": "pasar", "sekolah": "sekolah", "bersekolah": "sekolah", "persekolahan": "sekolah", "madrasah": "madrasah", "madrasa": "madrasah", "pesantren": "pesantren", "pondok pesantren": "pesantren", "kemasjidan": "masjid", "fail": "fail", "fa'il": "fail", "faail": "fail", "maful": "maful", "maf'ul": "maful", "mafuul": "maful", "mubtada": "mubtada", "mubtada'": "mubtada", "khabar": "khabar", "khobar": "khabar", "idhafah": "idhafah", "idhofah": "idhafah", "idhafa": "idhafah", "naat": "naat", "na'at": "naat", "athaf": "athaf", "ataf": "athaf", "athof": "athaf", "taukid": "taukid", "ta'kid": "taukid", "tawkid": "taukid", "istitsna": "istitsna", "istisna": "istitsna", "istitsna'": "istitsna", "mashdar": "mashdar", "masdar": "mashdar", "dhamir": "dhamir", "dhomir": "dhamir", "domir": "dhamir", "maushul": "maushul", "mausul": "maushul", "mudzakkar": "mudzakkar", "muzakkar": "mudzakkar", "mudzakir": "mudzakkar", "muannats": "muannats", "muannas": "muannats", "muannath": "muannats", "mutsanna": "mutsanna", "musanna": "mutsanna", "mutsana": "mutsanna", "marifah": "marifah", "ma'rifah": "marifah", "makrifat": "marifah", "ma'rifat": "marifah", "irab": "irab", "i'rab": "irab", "i'rob": "irab", "mengirab": "irab", "marfu": "marfu", "marfu'": "marfu", "manshub": "manshub", "mansub": "manshub", "tashrif": "tashrif", "tasrif": "tashrif", "mentashrif": "tashrif", "tsulatsi": "tsulatsi", "sulasi": "tsulatsi", "tsulasi": "tsulatsi", "rubai": "rubai", "ruba'i": "rubai", "mutal": "mutal", "mu'tal": "mutal", "ilal": "ilal", "i'lal": "ilal", "idgham": "idgham", "idgom": "idgham", "tashawwur": "tashawwur", "tasawwur": "tashawwur", "tashawur": "tashawwur", "tashdiq": "tashdiq", "tasdiq": "tashdiq", "tashdik": "tashdiq", "qadhiyah": "qadhiyah", "qadiyah": "qadhiyah", "qadhiya": "qadhiyah", "tanaqudh": "tanaqudh", "tanaqud": "tanaqudh", "aks": "aks", "'aks": "aks", "istiqra": "istiqra", "istiqro": "istiqra", "istiqra'": "istiqra", "tamtsil": "tamtsil", "tamsil": "tamtsil", "mughalathah": "mughalathah", "mugalatah": "mughalathah", "mughalatha": "mughalathah", "zhann": "zhann", "dzan": "zhann", "zann": "zhann", "syakk": "syakk", "sak": "syakk", "syak": "syakk", "juz": "juz", "juz'i": "juz", "juzi": "juz", "sedekah": "sedekah", "shadaqah": "sedekah", "sadaqah": "sedekah", "bersedekah": "sedekah", "berkah": "berkah", "keberkahan": "berkah", "musibah": "musibah", "kemusibahan": "musibah", "akidah": "akidah", "aqidah": "akidah", "aqeedah": "akidah", "syariah": "syariah", "syariat": "syariah", "syari'ah": "syariah", "masalah": "masalah", "permasalahan": "masalah", "bermasalah": "masalah"};
const TJ_EXC2={"menggendong": "gendong", "mengambil": "ambil", "mengaji": "kaji", "mengajar": "ajar", "mengetahui": "tahu", "mengenal": "kenal", "mengerti": "erti", "menghitung": "hitung", "memakai": "pakai", "membaca": "baca", "memberi": "beri", "memandikan": "mandi", "menelan": "telan", "menutup": "tutup", "mendengar": "dengar", "menolong": "tolong", "menyucikan": "suci", "mensucikan": "suci", "menyentuh": "sentuh", "mengusap": "usap", "menyapu": "sapu", "menulis": "tulis", "melihat": "lihat", "mengobati": "obat", "merawat": "rawat", "menjaga": "jaga", "mengingat": "ingat", "melupakan": "lupa", "meragukan": "ragu", "meyakini": "yakin", "menyangka": "sangka", "mengharap": "harap", "mencintai": "cinta", "membenci": "benci", "memarahi": "marah", "menakuti": "takut", "memudahkan": "mudah", "menyulitkan": "sulit", "memberatkan": "berat", "meringankan": "ringan", "menguatkan": "kuat", "melemahkan": "lemah", "membesarkan": "besar", "mengecilkan": "kecil", "memanjangkan": "panjang", "memendekkan": "pendek", "meninggikan": "tinggi", "merendahkan": "rendah", "memuliakan": "mulia", "menghinakan": "hina", "memperbaiki": "baik", "membenarkan": "benar", "menyalahkan": "salah", "mengamalkan": "amal", "mengimani": "iman", "menyekutukan": "syirik", "mengingkari": "kufur", "mencuri": "curi", "membunuh": "bunuh", "menyaksikan": "saksi", "menjanjikan": "janji", "mengadili": "adil", "menzalimi": "zalim", "mengamankan": "aman", "mendamaikan": "damai", "memerangi": "perang", "memenangkan": "menang", "mengalahkan": "kalah", "menghidupkan": "hidup", "mematikan": "mati", "melahirkan": "lahir", "menumbuhkan": "tumbuh", "menghasilkan": "hasil", "mengusahakan": "usaha", "mengerjakan": "kerja", "mendagangkan": "dagang", "menjual": "jual", "membeli": "beli", "menghargai": "harga", "memimpin": "pimpin", "mengimami": "imam", "bertamu": "tamu", "berguru": "guru", "berdagang": "dagang", "berjualan": "jual", "berbelanja": "belanja", "berusaha": "usaha", "bekerja": "kerja", "beramal": "amal", "beribadah": "ibadah", "beriman": "iman", "bertaubat": "taubat", "berdzikir": "dzikir", "berdoa": "doa", "berbakti": "bakti", "berhubungan": "hubung", "berbicara": "bicara", "berjalan": "jalan", "berpuasa": "puasa", "berzakat": "zakat", "berwudhu": "wudhu", "bersuci": "suci", "berjamaah": "jamaah", "berkhutbah": "khutbah", "berkurban": "kurban", "berwakaf": "wakaf", "berutang": "utang", "berhutang": "utang", "berdosa": "dosa", "berpahala": "pahala", "berakal": "akal", "berilmu": "ilmu", "bertauhid": "tauhid", "berzina": "zina", "berjanji": "janji", "beramanah": "amanah", "berperang": "perang", "berhasil": "hasil", "berbuah": "buah", "beranak": "anak", "berkeluarga": "keluarga", "bertetangga": "tetangga", "bersahabat": "sahabat", "berteman": "teman", "bermusuhan": "musuh", "bersekolah": "sekolah", "bernegara": "negara", "berumah": "rumah", "ketiduran": "tidur", "tertidur": "tidur", "terkena": "kena", "termasuk": "masuk", "terlarang": "larang", "terlambat": "lambat", "tertelan": "telan", "tertutup": "tutup", "terdengar": "dengar", "teringat": "ingat", "terlupa": "lupa", "kesiangan": "lambat", "keputihan": "keputihan", "kentut": "kentut", "mengqadha": "qadha", "mengqashar": "qashar", "menjamak": "jamak", "dijamak": "jamak", "ditalak": "talak", "menalak": "talak", "dinikahi": "nikah", "menikahi": "nikah", "dizakati": "zakat", "menzakati": "zakat", "dishalatkan": "shalat", "menshalatkan": "shalat", "dipuasakan": "puasa", "mempuasakan": "puasa", "diwudhukan": "wudhu", "mewudhukan": "wudhu", "perhiasan": "hias", "istilah": "istilah", "jumlah": "jumlah", "perbandingan": "banding", "membandingkan": "banding", "dibandingkan": "banding", "batalkah": "batal", "haramkah": "haram", "wajibkah": "wajib", "halalkah": "halal", "benarkah": "benar", "sekolah": "sekolah", "tengah": "tengah", "lelah": "lelah", "susah": "susah", "mudah": "mudah", "indah": "indah", "ramah": "ramah", "parah": "parah", "cerah": "cerah", "resah": "resah", "gelisah": "gelisah", "payah": "payah", "ayah": "ayah", "pakai": "pakai", "mandi": "mandi", "suci": "suci", "hati": "hati", "jiwa": "jiwa", "nama": "nama", "kata": "kata", "mata": "mata", "nabi": "nabi", "wali": "wali", "mufti": "mufti", "santri": "santri", "menurut": "menurut", "pengertian": "pengertian"};
const TJ_PROT2=new Set(["dosa", "ganjaran", "hukuman", "keadilan", "keakalan", "keakhiratan", "keamanan", "kebaikan", "kebajikan", "kebakhilan", "kebenaran", "kebencian", "keberatan", "keberhasilan", "keberkahan", "keberuntungan", "kebesaran", "kebinasaan", "kebohongan", "keburukan", "kebutuhan", "kecemasan", "kecemburuan", "kecil", "kecintaan", "kecukupan", "kecurigaan", "kedamaian", "kedekatan", "kedengkian", "kedermawanan", "kedudukan", "keduniaan", "kedurhakaan", "kefakiran", "kefasikan", "kegaduhan", "kegagalan", "kegelisahan", "kegembiraan", "keguruan", "kehancuran", "kehati-hatian", "kehidupan", "kehinaan", "keilmuan", "keimaman", "keimanan", "keirian", "keislaman", "kejahatan", "kejiwaan", "kejujuran", "kekacauan", "kekalahan", "kekayaan", "kekecewaan", "kekeluargaan", "kekhalifahan", "kekhawatiran", "kekhusyukan", "kekikiran", "kekuatan", "kekufuran", "kekurangan", "kelahiran", "kelalaian", "kelebihan", "keleluasaan", "kelemahan", "kelimpahan", "kelonggaran", "keluar", "keluarga", "kelupaan", "kemahalan", "kemajuan", "kemakmuran", "kemaksiatan", "kemalangan", "kemaluan", "kemarahan", "kemasjidan", "kematian", "kemenangan", "kemiskinan", "kemudahan", "kemuliaan", "kemunafikan", "kemunduran", "kemungkaran", "kemurahan", "kemuridan", "kemurtadan", "kendaraan", "kenegaraan", "kentut", "kepadatan", "kepala", "kepanjangan", "kepemimpinan", "kepercayaan", "kepuasan", "keputihan", "keraguan", "kerajaan", "kerakyatan", "keramaian", "keras", "kerendahan", "keributan", "keridhaan", "kering", "keringanan", "kerja", "kerusakan", "kesaksian", "kesalahan", "kesantrian", "kesedihan", "kesejahteraan", "keselamatan", "kesempitan", "kesenangan", "kesepian", "kesetiaan", "kesiangan", "kesombongan", "kesucian", "kesulitan", "kesunyian", "kesusahan", "kesyirikan", "ketaatan", "ketakutan", "ketakwaan", "ketauhidan", "ketenangan", "ketenteraman", "ketentuan", "keterbatasan", "ketertiban", "ketetanggaan", "ketinggian", "keulamaan", "keutamaan", "kewajiban", "keyakinan", "keyatiman", "kezaliman", "neraka", "pahala", "pedesaan", "pekerjaan", "pemaafan", "pembalasan", "pembatal", "pembelian", "pembunuhan", "pencurian", "pengampunan", "pengarang", "pengertian", "pengharapan", "penghargaan", "penghasilan", "penghidupan", "pengkhianatan", "penjualan", "penuntut", "penyakit", "penyesalan", "peperangan", "peradilan", "perbedaan", "perbuatan", "perdagangan", "perempuan", "peribadatan", "perjalanan", "perjanjian", "perkotaan", "permusuhan", "persahabatan", "persekolahan", "pertanyaan", "pertemanan", "pertobatan", "pertumbuhan", "perumahan", "perumpamaan", "perusahaan", "perzinaan", "prasangka", "surga"]);
const TJ_STOP2=new Set(["abu", "ada", "adalah", "agama", "akan", "aku", "al", "antara", "apa", "apabila", "apakah", "arti", "artinya", "atas", "atau", "bagaimana", "bahkan", "bang", "banget", "bawah", "begini", "begitu", "belum", "berapa", "bersama", "bertanya", "bila", "bilang", "bin", "binti", "bisa", "boleh", "bolehkah", "bu", "bukan", "cara", "ceritakan", "contoh", "contohnya", "dalam", "dan", "dapat", "dari", "definisi", "demikian", "dengan", "di", "dia", "dimana", "ditanya", "dong", "hanya", "haruskah", "hukum", "hukumnya", "ia", "ialah", "ibn", "ibnu", "ingin", "ini", "islam", "itu", "jangan", "jawaban", "jelaskan", "jika", "jikalau", "juga", "justru", "kak", "kalau", "kalo", "kami", "kan", "kapan", "kasus", "kata", "katanya", "ke", "kemarin", "kemudian", "kenapa", "ketika", "kita", "kitab", "kok", "kyai", "lagi", "lah", "lain", "lainnya", "lalu", "luar", "maksud", "malah", "masih", "masing", "mau", "melainkan", "memang", "menanyakan", "mengapa", "mengenai", "menjadi", "menurut", "mereka", "merupakan", "meskipun", "minta", "misalnya", "mohon", "namun", "nanti", "nih", "orang", "pada", "pak", "para", "pengen", "pengertian", "pertanyaan", "rujukan", "saat", "sah", "sahabat", "sahkah", "sama", "sambil", "sangat", "saya", "sebelum", "sebenarnya", "sedangkan", "segala", "sekali", "sekarang", "semua", "sendiri", "sendirian", "seperti", "seputar", "seseorang", "sesudah", "setelah", "setiap", "siapa", "sih", "sudah", "tadi", "tanpa", "tapi", "teman", "tentang", "terjadi", "terkait", "tersebut", "tetapi", "tiap", "tidak", "tidakkah", "tolong", "tuh", "ummu", "untuk", "ustad", "ustadz", "walaupun", "ya", "yaitu", "yakni", "yang"]);
const TJ_PHRASES2=[["buang air kecil", "kencing"], ["buang air besar", "kotoran"], ["buang angin", "kentut"], ["mas kawin", "mahar"], ["adu domba", "namimah"], ["tanda-tanda", "tanda"], ["tanda tanda", "tanda"], ["orang-orang", "orang"], ["orang orang", "orang"], ["macam-macam", "macam"], ["macam macam", "macam"], ["jenis-jenis", "jenis"], ["jenis jenis", "jenis"], ["hukum-hukum", "hukum"], ["hukum hukum", "hukum"], ["kitab-kitab", "kitab"], ["anak-anak", "anak"], ["anak anak", "anak"], ["al-quran", "quran"], ["al quran", "quran"], ["al-qur'an", "quran"], ["al qur'an", "quran"], ["al-fatihah", "fatihah"], ["al fatihah", "fatihah"], ["fa il", "fail"], ["maf ul", "maful"], ["al ilma", "ilma"], ["al ilmu", "ilmu"], ["zakat fitrah", "zakat fitrah"], ["asmaul husna", "asmaul husna"]];
function tjStem2(t){t=String(t||'').toLowerCase().replace(/’/g,"'");
 if(TJ_SYN2[t])return TJ_SYN2[t];if(TJ_EXC2[t])return TJ_EXC2[t];
 let x=['buku','ilmu','tamu','waktu','pintu','tentu','bantu','kartu','sepatu','batu','satu','ratu','kutu','mutu'].includes(t)?t:t.replace(/(nya|ku|mu)$/,'');
 if(TJ_SYN2[x])return TJ_SYN2[x];if(TJ_EXC2[x])return TJ_EXC2[x];
 if(TJ_PROT2.has(x))return x;
 let done=false;
 for(const pre of ['memper','diper','mempert','dipert']){
  if(x.startsWith(pre)&&x.length>pre.length+3){x=x.slice(pre.length);done=true;break;}}
 if(!done){
  const m=x.match(/^(meny|meng|mem|men|me|ber|ter|di|ke|se|peny|peng|pem|pen|pe|per)(.+)$/);
  if(m&&m[2].length>=3){const pre=m[1],rest=m[2];let cand=rest;
   if(pre==='meny'||pre==='peny')cand='s'+rest;
   else if((pre==='men'||pre==='pen')&&/^[aeiou]/.test(rest))cand='t'+rest;
   else if((pre==='mem'||pre==='pem')&&/^[aeiou]/.test(rest))cand='p'+rest;
   if(cand.length>=3&&!(['ke','se','pe'].includes(pre)&&rest.length<4))x=cand;}}
 if(TJ_SYN2[x])return TJ_SYN2[x];if(TJ_EXC2[x])return TJ_EXC2[x];
 let stripped=false;
 for(const suf of ['kan','an']){if(x.endsWith(suf)&&x.length-suf.length>=4){
  x=x.slice(0,-suf.length);stripped=true;break;}}
 if(!stripped&&x.endsWith('i')&&x.length>=7&&x.length-1>=4)x=x.slice(0,-1);
 if(TJ_SYN2[x])return TJ_SYN2[x];if(TJ_EXC2[x])return TJ_EXC2[x];
 return x;}
function tjTokens(s){let x=String(s||'').toLowerCase().replace(/’/g,"'");
 x=x.replace(/([a-z])\1{2,}/g,'$1$1');
 for(const [a,b] of TJ_PHRASES2)x=x.split(a).join(b);
 x=x.replace(/'/g,'');
 const out=[];
 for(const t of x.split(/[^a-z0-9\u0600-\u06ff]+/)){
  if(!t||TJ_STOP2.has(t))continue;
  const y=tjStem2(t);
  if(y.length>2&&!TJ_STOP2.has(y)&&!out.includes(y))out.push(y);}
 return out;}
function searchTokens(s){return tjTokens(s);}
function searchStem(t){return tjStem2(t);}
function tjNorm(s){let x=String(s||'').toLowerCase().replace(/’/g,"'");
 for(const [a,b] of TJ_PHRASES2)x=x.split(a).join(b);
 x=x.replace(/'/g,'').replace(/[^a-z0-9\u0600-\u06ff]+/g,' ').trim();
 x=x.split(' ').filter(w=>!['kalo','kalau','sih','dong','ya','kan','nih','tuh','kok'].includes(w)).map(w=>['pengertian','arti','maksud','definisi','jelaskan','terangkan','sebutkan'].includes(w)?w:(TJ_SYN2[w]||TJ_EXC2[w]||w)).join(' ');
 return x.replace(/\s+/g,' ').trim();}
// --- peringkat kasus berbobot kelangkaan istilah ---
let _tjKasusCache=null;
function tjKasusData(){if(_tjKasusCache)return _tjKasusCache;
 const items=loadKasus().kasus.map(k=>({q:tjTokens(k[1]),cat:tjTokens(k[0]),
  a:tjTokens(k[2]),r:tjTokens(k[3].map(r=>r.kitab+' '+r.bab).join(' '))}));
 const df=new Map();
 items.forEach(it=>{new Set([...it.q,...it.cat,...it.a]).forEach(t=>df.set(t,(df.get(t)||0)+1));});
 _tjKasusCache={items,df};return _tjKasusCache;}
function tjIdf(t,df,n){return Math.log((n+1)/((df.get(t)||0)+1))+0.4;}
function tjSetHit(t,set){if(set.has(t))return 1;
 if(t.length>=3){for(const y of set)if(y.startsWith(t)||t.startsWith(y))return 0.55;}
 return 0;}
function tjScoreKasus(qtoks,k,idx){const {items,df}=tjKasusData();
 const it=items[idx];const n=items.length;
 let score=0,hit=0,hitQ=0,wHit=0,wTotal=0;const hitToks=[];
 for(const t of qtoks){const w=tjIdf(t,df,n);wTotal+=w;
  const hq=tjSetHit(t,new Set(it.q)),hc=tjSetHit(t,new Set(it.cat)),
        ha=tjSetHit(t,new Set(it.a)),hr=tjSetHit(t,new Set(it.r));
  const s=w*(3*hq+1.5*hc+1*ha+0.5*hr);
  if(s>0){hit++;wHit+=w;hitToks.push(t);if(hq>0)hitQ++;}
  score+=s;}
 const qSeq=it.q.join(' '),aSeq=it.a.join(' ');
 for(let i=0;i+1<qtoks.length;i++){const ph=qtoks[i]+' '+qtoks[i+1];
  const w=(tjIdf(qtoks[i],df,n)+tjIdf(qtoks[i+1],df,n))/2;
  if(qSeq.includes(ph))score+=4*w;else if(aSeq.includes(ph))score+=2*w;}
 return {score,cov:wTotal?wHit/wTotal:0,hit,hitQ,hitToks};}
function tjRankKasus(qtoks){if(!qtoks.length)return [];
 return loadKasus().kasus.map((k,i)=>({k,i,...tjScoreKasus(qtoks,k,i)}))
  .filter(x=>x.score>0)
  .sort((a,b)=>(b.score-a.score)||(b.cov-a.cov));}
function kasusRanked(){const toks=searchTokens(kasusQ);
 if(!toks.length)return loadKasus().kasus.map((k,i)=>({k,i,score:0,hit:0,cov:0}));
 return tjRankKasus(toks);}
function kasusList(){const ranked=kasusRanked();
 const byCat=x=>kasusCat==='Semua'||x.k[0]===kasusCat;
 if(!kasusQ.trim())return ranked.filter(byCat).map(x=>[x.k,x.i]);
 return ranked.filter(byCat).filter(x=>x.cov>=0.22||x.score>=7).slice(0,20)
  .map(x=>[x.k,x.i]);}
function tjVocab(){const {df}=tjKasusData();const v=new Set(df.keys());
 TJ_DEFS.forEach(d=>{tjTokens(d[0]+' '+(d[2]||[]).join(' ')).forEach(t=>v.add(t));});
 const ix=tjIndeks();if(ix){Object.keys(ix.terms).forEach(t=>v.add(t));(ix.umum||[]).forEach(t=>v.add(t));}
 return v;}
function tjKasusLayak(qtoks,ranked){if(!ranked.length||!qtoks.length)return false;
 const top=ranked[0],second=ranked[1];
 if(top.hitQ<1&&!(top.hit>=2&&top.cov>=0.6))return false;
 const {df}=tjKasusData();
 const khas=qtoks.filter(t=>(df.get(t)||0)<=3);
 if(khas.length&&!khas.some(t=>top.hitToks.includes(t)))return false;
 const vocab=tjVocab();
 const asing=qtoks.filter(t=>!vocab.has(t));
 if(asing.length>=2&&top.cov<0.65)return false;
 if(asing.length===1&&top.cov<0.34&&top.hit<3)return false;
 const anchors=TJ_ANCHOR[top.k[0]]||[];
 if(top.cov<0.75&&anchors.length&&!qtoks.some(t=>anchors.includes(t)))return false;
 const kuat=(top.hit>=2&&top.cov>=0.42&&top.score>=8)||
   (top.hit>=3&&top.cov>=0.32)||(qtoks.length===1&&top.hit===1)||
   (top.hitQ>=2&&top.cov>=0.38)||(top.hit>=2&&top.cov>=0.6);
 if(!kuat)return false;
 if(second&&qtoks.length<=4&&top.cov<0.7&&second.score>=top.score*0.94&&
    Math.abs(second.cov-top.cov)<0.05)return false;
 return true;}

// --- pengertian tambahan (istilah yang sering ditanyakan) ---
const _R={
 rk:'Rukun Islam (penjual)', ih:'I‘anatut Tholibin Jilid 1 (penjual)',
 bs:'Kitab Bersuci · Fiqih Muqorin (penjual)', sl:'Kitab Salat · Fiqih Muqorin (penjual)',
 zk:'Kitab Zakat · Fiqih Muqorin (penjual)', zs:'Antara Zakat dan Sedekah (penjual)',
 tl:'Buku Talak (penjual)', mh:'Muqaddimah Hadramiyyah (teks lengkap)',
 ar:'Al-Arba‘in an-Nawawiyyah (teks lengkap)', qn:'Matn Qathr an-Nada (teks lengkap)',
 su:'As-Sullam al-Munawraq (teks lengkap)', is:'Matn Isaguji (teks lengkap)',
 it:'Istilah-istilah Tasawuf (penjual)', rj:'Rahasia Jiwa (penjual)',
 ej:'Etika Jiwa (penjual)', hn:'Memperturutkan Hawa Nafsu (penjual)',
 tk:'Tanda-Tanda Kiamat (penjual)', ah:'Asmaul Husna (penjual)',
 dm:'Dalil Boleh Maulid (penjual)', gs:'Karakteristik Golongan yang Selamat (penjual)',
 sw:'Hukum-Hukum Seputar Wanita (penjual)', wr:'Wirid Pembuka Rezeki (penjual)',
 hs:'Hakikat Shalat (penjual)', tp:'Tangga Para Penempuh (penjual)',
 tm:'Tangga Menuju Kedekatan (penjual)', pk:'Perumpamaan Al-Qur’an dan As-Sunnah (penjual)',
 bd:'Bahrud Dumu (penjual)', kc:'Kisah Orang-Orang Cerdas (penjual)'};
TJ_DEFS.push(
["ihsan","Akidah",["al-ihsan"],"Beribadah kepada Allah seolah-olah melihat-Nya; jika tidak mampu, yakinlah bahwa Allah melihatmu. Ihsan adalah tingkatan tertinggi dalam agama setelah Islam dan iman, sebagaimana hadis Jibril.",[_R.ar,_R.rk]],
["islam","Akidah",[],"Berserah diri kepada Allah dengan mentauhidkan-Nya, tunduk taat kepada-Nya, dan berlepas diri dari syirik. Rukunnya lima: syahadat, shalat, zakat, puasa Ramadhan, dan haji bagi yang mampu.",[_R.rk,_R.ar]],
["iman","Akidah",[],"Membenarkan dengan hati, mengucapkan dengan lisan, dan mengamalkan dengan anggota badan; bertambah dengan ketaatan dan berkurang dengan kemaksiatan menurut Ahlussunnah. Rukunnya enam: iman kepada Allah, malaikat, kitab, rasul, hari akhir, dan takdir.",[_R.rk,_R.ar]],
["tauhid","Akidah",[],"Mengesakan Allah dalam rububiyyah (penciptaan dan pengaturan), uluhiyyah (ibadah hanya kepada-Nya), dan nama serta sifat-Nya sesuai Al-Qur’an dan Sunnah.",[_R.rk,_R.tp]],
["syirik","Akidah",["menyekutukan allah"],"Menjadikan sekutu bagi Allah dalam ibadah atau sifat khusus-Nya. Syirik besar mengeluarkan dari Islam dan menghapus amal bila tidak bertaubat; syirik kecil seperti riya tidak mengeluarkan dari Islam tetapi dosa besar.",[_R.rk]],
["bidah","Akidah",["bid'ah","bidat"],"Perkara baru dalam agama yang tidak ada dalilnya dari Al-Qur’an, Sunnah, dan pemahaman salaf, baik dalam akidah maupun ibadah. Para ulama membedakan bid‘ah yang sesat dari maslahat mursalah dan sarana baru yang tidak bertentangan dengan syariat.",[_R.gs,_R.dm]],
["halal","Fiqih",[],"Perkara yang dibolehkan syariat untuk dilakukan atau dikonsumsi, tidak ada larangan atasnya.",[_R.rk,_R.ih]],
["fardhu ain","Fiqih",["fardu ain"],"Kewajiban yang dibebankan kepada setiap mukallaf secara pribadi, seperti shalat lima waktu dan puasa Ramadhan; tidak gugur karena dikerjakan orang lain.",[_R.ih,_R.rk]],
["fardhu kifayah","Fiqih",["fardu kifayah"],"Kewajiban kolektif: bila sudah dikerjakan sebagian kaum muslimin, gugurlah dari yang lain; bila tidak ada yang mengerjakan, semua yang mampu berdosa. Contohnya memandikan dan menyalatkan jenazah.",[_R.ih]],
["mani","Fiqih",["air mani"],"Cairan putih kental yang keluar dengan syahwat dan memancar, mewajibkan mandi besar (junub). Keluarnya membatalkan wudhu dan mewajibkan mandi.",[_R.bs,_R.ih]],
["madzi","Fiqih",["air madzi"],"Cairan putih bening lengket yang keluar saat terangsang tanpa memancar. Najis, membatalkan wudhu, cukup dicuci kemaluan dan berwudhu, tidak wajib mandi.",[_R.bs,_R.ih]],
["wadi","Fiqih",["air wadi"],"Cairan putih keruh yang keluar setelah kencing atau karena kelelahan. Najis dan membatalkan wudhu, tidak mewajibkan mandi.",[_R.bs,_R.ih]],
["keputihan","Fiqih",["keputih putihan"],"Cairan yang keluar dari kemaluan wanita di luar haid dan nifas. Menurut pendapat yang kuat dalam mazhab Syafi‘i, cairan yang keluar dari bagian dalam kemaluan adalah najis dan membatalkan wudhu; yang keluar dari bagian luar yang tampak saat duduk jongkok dihukumi suci dan tidak membatalkan wudhu. Bila terus-menerus, ia seperti istihadhah: berwudhu setiap hendak shalat setelah membersihkannya.",[_R.bs,_R.sw,_R.ih]],
["kentut","Fiqih",["buang angin","buang gas"],"Keluarnya angin dari dubur. Membatalkan wudhu berdasarkan ijmak; cukup berwudhu lagi, tidak perlu istinja dan tidak membatalkan puasa.",[_R.bs,_R.ih]],
["qunut","Fiqih",["doa qunut"],"Doa yang dibaca saat i‘tidal rakaat terakhir, terutama pada shalat Subuh menurut mazhab Syafi‘i, dan pada shalat witir paruh kedua Ramadhan. Qunut nazilah dibaca saat ada musibah menimpa kaum muslimin.",[_R.sl,_R.ih]],
["witir","Fiqih",["shalat witir"],"Shalat sunnah muakkad berjumlah ganjil di malam hari, paling sedikit satu rakaat dan paling banyak sebelas rakaat, waktunya setelah shalat Isya sampai terbit fajar.",[_R.sl,_R.rk]],
["tarawih","Fiqih",["shalat tarawih"],"Shalat malam berjamaah di bulan Ramadhan setelah Isya, menurut mazhab Syafi‘i dua puluh rakaat dengan salam setiap dua rakaat, ditutup witir.",[_R.sl,_R.rk]],
["tahajud","Fiqih",["shalat tahajud","qiyamul lail"],"Shalat sunnah malam setelah tidur, sebaiknya di sepertiga malam terakhir, dua rakaat salam. Keutamaannya besar dan menjadi kebiasaan orang saleh.",[_R.sl,_R.hs]],
["dhuha","Fiqih",["shalat dhuha"],"Shalat sunnah pagi setelah matahari naik setinggi tombak sampai sebelum zawal, paling sedikit dua rakaat dan paling banyak dua belas rakaat menurut sebagian ulama.",[_R.sl]],
["shalat jumat","Fiqih",["jumat","jumatan"],"Shalat dua rakaat berjamaah pada waktu Zhuhur hari Jumat menggantikan Zhuhur, didahului dua khutbah. Wajib bagi laki-laki muslim merdeka yang mukim dan mampu, menurut syarat-syaratnya.",[_R.sl,_R.ih]],
["jamak","Fiqih",["shalat jamak","menjamak shalat"],"Menggabungkan dua shalat fardhu dalam satu waktu karena sebab yang dibenarkan seperti safar, hujan, atau sakit menurut rincian mazhab: Zhuhur dengan Ashar, Maghrib dengan Isya, baik jamak taqdim maupun ta’khir.",[_R.sl,_R.ih]],
["musafir","Fiqih",["safar","orang bepergian"],"Orang yang bepergian jauh dari tempat tinggalnya; dalam mazhab Syafi‘i jarak yang membolehkan qashar dan jamak sekitar 82–89 km (dua marhalah) dengan tujuan yang mubah.",[_R.sl,_R.ih]],
["khutbah","Fiqih",["khutbah jumat"],"Nasihat dan pengajaran yang disampaikan khatib sebelum shalat Jumat, terdiri dari dua khutbah dengan rukun: hamdalah, shalawat, wasiat takwa, ayat Al-Qur’an, dan doa untuk kaum muslimin.",[_R.sl]],
["kurban","Fiqih",["qurban","udhiyah"],"Menyembelih hewan ternak tertentu pada hari Idul Adha dan hari tasyrik untuk mendekatkan diri kepada Allah. Sunnah muakkad menurut mazhab Syafi‘i bagi yang mampu.",[_R.rk,_R.ih]],
["akikah","Fiqih",["aqiqah"],"Menyembelih kambing untuk anak yang baru lahir pada hari ketujuh: dua ekor untuk anak laki-laki dan satu ekor untuk anak perempuan menurut sunnah, disertai mencukur rambut dan memberi nama.",[_R.rk]],
["jenazah","Fiqih",["mayit","mayat","shalat jenazah"],"Orang muslim yang telah wafat. Kewajiban kifayah atas kaum muslimin: memandikan, mengkafani, menyalatkan, dan menguburkannya.",[_R.ih,_R.rk]],
["maulid","Akidah",["maulid nabi","perayaan maulid"],"Peringatan kelahiran Nabi Muhammad ﷺ. Para ulama Ahlussunnah yang membolehkannya berdalil dengan keumuman syukur atas nikmat kelahiran Nabi dan kegembiraan menyambutnya, selama isinya tidak mengandung kemungkaran.",[_R.dm]],
["kiamat","Akidah",["hari kiamat","qiyamah"],"Hari dibangkitkannya manusia dari kubur untuk dihisab dan dibalas amalnya. Tanda-tandanya terbagi kecil dan besar, seperti munculnya Dajjal, turunnya Nabi Isa, dan terbitnya matahari dari barat.",[_R.tk,_R.rk]],
["dajjal","Akidah",["al masih ad dajjal"],"Fitnah terbesar di akhir zaman: seorang pendusta yang mengaku tuhan, muncul sebelum turunnya Nabi Isa yang akan membunuhnya. Hadis-hadis tentangnya mutawatir menurut para ulama.",[_R.tk]],
["surga","Akidah",["jannah"],"Tempat kenikmatan abadi yang Allah sediakan bagi orang beriman yang taat, berisi kenikmatan yang tidak pernah dilihat mata dan tidak terlintas di hati manusia.",[_R.rk,_R.tk]],
["neraka","Akidah",["jahannam"],"Tempat azab bagi orang kafir dan pelaku dosa besar yang tidak diampuni, dengan tingkatan sesuai kadar kekufuran dan kemaksiatannya.",[_R.rk,_R.tk]],
["malaikat","Akidah",[],"Makhluk Allah yang diciptakan dari cahaya, selalu taat dan tidak pernah bermaksiat, diberi tugas-tugas tertentu seperti Jibril menyampaikan wahyu dan Mikail mengatur rezeki.",[_R.rk]],
["jin","Akidah",[],"Makhluk Allah yang diciptakan dari api, mukallaf seperti manusia: ada yang muslim dan ada yang kafir. Mereka tidak terlihat oleh mata manusia pada keadaan biasa.",[_R.rk]],
["setan","Akidah",["syaitan","iblis"],"Iblis dan keturunannya yang membangkang perintah Allah dan menggoda manusia kepada kemaksiatan. Perlindungan darinya dengan dzikir, ta‘awudz, dan ketaatan.",[_R.rk,_R.hn]],
["wahyu","Akidah",[],"Firman Allah yang disampaikan kepada nabi dan rasul, melalui Jibril, mimpi yang benar, atau ilham, menjadi sumber syariat.",[_R.rk]],
["mukjizat","Akidah",[],"Perkara luar biasa yang Allah tampakkan melalui nabi sebagai bukti kebenaran kenabiannya, disertai tantangan dan tidak dapat ditandingi.",[_R.rk]],
["karamah","Tasawuf",["karomah"],"Perkara luar biasa yang Allah berikan kepada wali-Nya yang istiqamah dalam ketaatan, bukan pengakuan kenabian dan tidak bertentangan dengan syariat.",[_R.it,_R.tp]],
["wali","Tasawuf",["wali allah","awliya"],"Hamba Allah yang beriman dan bertakwa, mencintai Allah dan dicintai-Nya, istiqamah mengikuti Al-Qur’an dan Sunnah. Tanda kewalian bukan semata perkara luar biasa, melainkan istiqamah.",[_R.it,_R.tp]],
["barzakh","Akidah",["alam barzakh","alam kubur"],"Alam antara dunia dan akhirat yang dialami ruh setelah kematian sampai hari kebangkitan, tempat nikmat atau azab kubur.",[_R.tk,_R.rk]],
["syafaat","Akidah",[],"Pertolongan di hari kiamat dengan izin Allah, yang terbesar syafaat Nabi Muhammad ﷺ untuk umatnya. Syafaat hanya bagi orang yang diridhai Allah dan tidak untuk syirik.",[_R.rk,_R.tk]],
["hisab","Akidah",[],"Perhitungan amal manusia di hari kiamat, ditimbang kebaikan dan keburukannya dengan adil tanpa ada yang dizalimi.",[_R.tk]],
["mizan","Akidah",["timbangan amal"],"Timbangan hakiki di hari kiamat untuk menimbang amal manusia; siapa berat timbangan kebaikannya, ia beruntung.",[_R.tk]],
["shirath","Akidah",["jembatan shirath"],"Jembatan yang dibentangkan di atas neraka Jahannam yang dilewati manusia menuju surga, lebih tipis dari rambut dan lebih tajam dari pedang menurut hadis.",[_R.tk]],
["mahsyar","Akidah",["padang mahsyar"],"Tempat berkumpulnya seluruh manusia setelah dibangkitkan untuk menunggu hisab di hari kiamat.",[_R.tk]],
["azab kubur","Akidah",["nikmat kubur"],"Siksa atau nikmat yang dialami mayit di alam barzakh sesuai amal dan akidahnya, ditetapkan dalam Al-Qur’an dan hadis mutawatir maknanya.",[_R.tk,_R.rk]],
["asmaul husna","Akidah",["nama nama allah"],"Nama-nama Allah yang indah dan sempurna, yang masyhur sembilan puluh sembilan nama. Menghafal, memahami, dan berdoa dengannya termasuk keutamaan besar.",[_R.ah]],
["sedekah","Fiqih",["shadaqah"],"Pemberian harta atau kebaikan secara sukarela untuk mendekatkan diri kepada Allah, lebih luas dari zakat dan tidak terikat nisab serta haul.",[_R.zs,_R.zk]],
["infak","Fiqih",["infaq"],"Mengeluarkan harta di jalan kebaikan, wajib seperti nafkah keluarga dan sunnah seperti sedekah kepada fakir miskin.",[_R.zs]],
["mustahik","Fiqih",["mustahiq zakat","penerima zakat"],"Golongan yang berhak menerima zakat, delapan golongan dalam QS At-Taubah ayat 60: fakir, miskin, amil, muallaf, memerdekakan budak, gharim, fisabilillah, dan ibnu sabil.",[_R.zk,_R.zs]],
["amil","Fiqih",["amil zakat"],"Petugas yang ditunjuk penguasa atau lembaga resmi untuk mengumpulkan dan membagikan zakat; ia berhak atas bagian zakat sebagai upah kerjanya.",[_R.zk]],
["fakir","Fiqih",[],"Orang yang tidak mempunyai harta dan penghasilan yang mencukupi kebutuhan pokoknya, atau mempunyai kurang dari separuh kebutuhannya.",[_R.zk]],
["miskin","Fiqih",[],"Orang yang mempunyai penghasilan tetapi tidak mencukupi kebutuhan pokoknya, misalnya mencukupi separuh atau lebih tetapi belum penuh.",[_R.zk]],
["yatim","Fiqih",["anak yatim"],"Anak yang ayahnya wafat sebelum ia baligh. Menyantuni dan menjaga hartanya termasuk amal yang sangat dianjurkan.",[_R.rk]],
["gharim","Fiqih",["orang berutang"],"Orang yang berutang untuk kebutuhan yang mubah dan tidak mampu melunasinya; termasuk mustahik zakat.",[_R.zk]],
["ibnu sabil","Fiqih",["musafir kehabisan bekal"],"Musafir yang kehabisan bekal dalam perjalanan yang mubah, berhak menerima zakat sekadar kebutuhannya sampai pulang.",[_R.zk]],
["muallaf","Fiqih",["mualaf"],"Orang yang baru masuk Islam atau yang diharapkan condong hatinya kepada Islam; termasuk mustahik zakat untuk menguatkan imannya.",[_R.zk]],
["fisabilillah","Fiqih",["fi sabilillah"],"Jalan Allah; dalam zakat menurut jumhur maksudnya para pejuang yang berperang membela agama Allah, dan sebagian ulama kontemporer memperluasnya pada kemaslahatan dakwah.",[_R.zk]],
["haul","Fiqih",["satu tahun zakat"],"Berlalunya satu tahun hijriah penuh atas kepemilikan harta zakat seperti emas, perak, uang, dan dagangan; syarat wajib zakat mal selain nisab.",[_R.zk,_R.zs]],
["rikaz","Fiqih",["harta temuan"],"Harta terpendam peninggalan zaman jahiliah yang ditemukan; zakatnya seperlima (20%) dikeluarkan saat ditemukan tanpa menunggu haul.",[_R.zk]],
["kharaj","Fiqih",[],"Pajak atas tanah yang dikuasai kaum muslimin dari orang kafir, ditetapkan penguasa untuk kemaslahatan umat.",[_R.ih]],
["aurat","Fiqih",[],"Bagian tubuh yang wajib ditutup dan haram dilihat lawan jenis bukan mahram. Aurat laki-laki antara pusar dan lutut; aurat wanita seluruh tubuh kecuali wajah dan telapak tangan menurut jumhur, dan dalam shalat demikian pula menurut mazhab Syafi‘i.",[_R.sl,_R.sw]],
["kiblat","Fiqih",["arah kiblat"],"Arah Ka‘bah di Masjidil Haram yang wajib dihadap saat shalat bagi yang mampu; yang jauh berijtihad menentukan arahnya dengan tanda-tanda.",[_R.sl]],
["rakaat","Fiqih",["satu rakaat"],"Satu rangkaian gerakan shalat: berdiri membaca Al-Fatihah, ruku, i‘tidal, sujud dua kali dengan duduk di antara keduanya.",[_R.sl]],
["ruku","Fiqih",["rukuk"],"Membungkukkan badan dalam shalat hingga telapak tangan mencapai lutut, dengan thuma’ninah dan membaca tasbih; termasuk rukun shalat.",[_R.sl]],
["sujud","Fiqih",[],"Meletakkan dahi dan anggota sujud ke tempat sujud dengan thuma’ninah; termasuk rukun shalat, dilakukan dua kali setiap rakaat.",[_R.sl]],
["tasyahud","Fiqih",["tahiyat","tahiyyat"],"Bacaan duduk dalam shalat yang berisi tahiyyat, shalawat, dan salam kepada Nabi. Tasyahud akhir termasuk rukun shalat menurut mazhab Syafi‘i.",[_R.sl]],
["fatihah","Fiqih",["al fatihah","surat al fatihah"],"Surat pembuka Al-Qur’an, tujuh ayat, rukun bacaan dalam setiap rakaat shalat menurut jumhur; shalat tidak sah tanpanya bagi yang mampu.",[_R.sl,_R.hs]],
["adzan","Fiqih",["azan"],"Seruan untuk memberitahukan masuknya waktu shalat dengan lafazh tertentu; sunnah muakkad bagi shalat fardhu berjamaah dan sendiri menurut mazhab Syafi‘i.",[_R.sl]],
["iqamah","Fiqih",["iqomat","qamat"],"Seruan untuk memulai shalat berjamaah setelah adzan, lafazhnya mirip adzan dengan tambahan qad qamatish shalah.",[_R.sl]],
["imam","Fiqih",["imam shalat"],"Orang yang memimpin shalat berjamaah dan diikuti gerakannya oleh makmum; yang paling berhak adalah yang paling baik bacaannya dan paling paham fiqih shalat.",[_R.sl]],
["makmum","Fiqih",["ma'mum"],"Orang yang mengikuti imam dalam shalat berjamaah; wajib mengikuti gerakan imam dan tidak mendahuluinya.",[_R.sl]],
["khitan","Fiqih",["sunat khitan"],"Memotong kulup kemaluan laki-laki; wajib menurut mazhab Syafi‘i dan sunnah muakkad menurut sebagian mazhab lain. Bagi wanita disebut khafadh dengan ketentuan tersendiri.",[_R.ih]],
["walimah","Fiqih",["walimatul ursy"],"Jamuan makan dalam rangka pernikahan; sunnah dan menghadiri undangannya wajib menurut jumhur bila tidak ada uzur dan kemungkaran.",[_R.ih]],
["mahram","Fiqih",[],"Orang yang haram dinikahi selamanya karena nasab, persusuan, atau pernikahan; boleh melihat aurat yang biasa tampak dan berdua dengannya.",[_R.sw,_R.ih]],
["ajnabi","Fiqih",["bukan mahram"],"Laki-laki atau wanita yang bukan mahram dan halal dinikahi; haram berdua-duaan (khalwat) dan wajib menjaga pandangan serta aurat.",[_R.sw]],
["khalwat","Fiqih",["berduaan"],"Berdua-duaan laki-laki dan wanita bukan mahram di tempat sepi; haram karena menjadi jalan fitnah.",[_R.sw]],
["ghibah","Akhlak",["menggunjing"],"Menyebut keburukan saudara muslim di belakangnya yang ia tidak sukai, walaupun benar. Termasuk dosa besar dan diibaratkan memakan bangkai saudara sendiri.",[_R.ej,_R.hn]],
["namimah","Akhlak",["adu domba"],"Memindahkan perkataan dari satu pihak ke pihak lain untuk merusak hubungan mereka; termasuk dosa besar.",[_R.ej]],
["hasad","Akhlak",["dengki","iri hati"],"Tidak senang melihat nikmat pada orang lain dan berharap nikmat itu hilang. Hasad memakan kebaikan sebagaimana api memakan kayu bakar.",[_R.ej,_R.rj]],
["khauf","Tasawuf",["takut kepada allah"],"Rasa takut kepada Allah yang mendorong meninggalkan maksiat dan bersungguh-sungguh dalam taat; seimbang dengan raja’ (harap) agar tidak putus asa dan tidak merasa aman.",[_R.it,_R.tp]],
["mahabbah","Tasawuf",["cinta kepada allah"],"Cinta kepada Allah yang menjadi ruh ibadah, diwujudkan dengan mengikuti Rasulullah ﷺ dan mendahulukan ridha Allah atas hawa nafsu.",[_R.it,_R.tm]],
["marifat","Tasawuf",["ma'rifat","makrifat"],"Pengenalan hati kepada Allah melalui tanda-tanda kebesaran-Nya, nama dan sifat-Nya, yang melahirkan khauf, mahabbah, dan pengagungan.",[_R.it,_R.tp]],
["hawa nafsu","Tasawuf",["nafsu"],"Kecenderungan jiwa kepada syahwat dan kesenangan yang menyelisihi syariat bila tidak dikendalikan. Memperturutkannya termasuk sebab kebinasaan, mengendalikannya jalan keselamatan.",[_R.hn,_R.rj]],
["golongan yang selamat","Akidah",["firqah najiyah","firqatun najiyah"],"Golongan yang selamat dari neraka menurut hadis perpecahan umat: yang mengikuti Nabi ﷺ dan para sahabatnya, yaitu Ahlussunnah wal Jamaah.",[_R.gs]],
["fiqih muqorin","Fiqih",["fiqih perbandingan","fiqh muqaran"],"Ilmu fiqih yang membandingkan pendapat para imam mazhab dalam satu masalah beserta dalil dan tarjihnya, seperti kitab Bersuci, Salat, dan Zakat dalam koleksi ini.",[_R.bs,_R.sl,_R.zk]],
["talak tiga","Fiqih",["talak 3","thalaq tsalats"],"Talak yang ketiga sehingga istri menjadi bain kubra: tidak halal kembali kepada suami pertama kecuali setelah menikah sah dengan laki-laki lain, berhubungan suami istri, lalu berpisah dan selesai iddahnya.",[_R.tl]],
["tanda isim","Nahwu",["ciri isim"],"Isim ditandai antara lain: bisa kemasukan alif lam (al-), tanwin, huruf jar, dan bisa menjadi mudhaf; juga bisa dipanggil dengan ya nida dan menjadi musnad ilaih.",[_R.qn]],
["tanda fiil","Nahwu",["ciri fiil"],"Fi‘il ditandai antara lain: kemasukan qad, sin, saufa, dan ta’ ta’nits sakinah; fi‘il mudhari’ juga ditandai huruf mudhara‘ah dan bisa kemasukan lam ibtida dan nun taukid.",[_R.qn]],
["tanda huruf","Nahwu",["ciri huruf"],"Huruf tidak menerima tanda isim dan tanda fi‘il; maknanya hanya tampak bersama kata lain, seperti min, ila, ‘an, ‘ala, fi, dan lam.",[_R.qn]],
["jumlah ismiyyah","Nahwu",["jumlah ismiyah"],"Kalimat yang diawali isim, tersusun dari mubtada dan khabar, seperti al-‘ilmu nafi‘un (ilmu itu bermanfaat).",[_R.qn]],
["jumlah filiyyah","Nahwu",["jumlah fi'liyyah"],"Kalimat yang diawali fi‘il, tersusun dari fi‘il dan fa‘il, seperti qama Zaidun (Zaid berdiri).",[_R.qn]],
["jar majrur","Nahwu",["jar dan majrur"],"Susunan huruf jar dan isim yang dijar-kannya, seperti fi al-masjidi (di masjid); berkedudukan sebagai syibhul jumlah yang berkaitan dengan fi‘il atau khabar.",[_R.qn]],
["zharaf","Nahwu",["keterangan waktu tempat"],"Isim yang menunjukkan waktu atau tempat terjadinya perbuatan, dinashabkan sebagai maf‘ul fih, seperti yauman (pada suatu hari) dan amama (di depan).",[_R.qn]],
["mudhaf","Nahwu",[],"Isim pertama dalam susunan idhafah yang disandarkan kepada isim kedua; tidak bertanwin dan tidak kemasukan alif lam, seperti kitabu Zaidin.",[_R.qn]],
["isim isyarah","Nahwu",["kata tunjuk"],"Isim untuk menunjuk sesuatu, seperti hadza (ini laki-laki), hadzihi (ini perempuan), dzalika (itu laki-laki).",[_R.qn]],
["isim maushul","Nahwu",["kata sambung"],"Isim yang memerlukan shilah sesudahnya untuk sempurna maknanya, seperti alladzi, allati, man, dan ma.",[_R.qn]],
["mudzakkar","Nahwu",["muzakkar"],"Isim yang menunjukkan laki-laki atau yang dihukumi laki-laki, seperti rajulun dan kitabun.",[_R.qn]],
["muannats","Nahwu",["muannas"],"Isim yang menunjukkan perempuan atau yang dihukumi perempuan, ditandai ta’ marbuthah, alif ta’nits maqshurah, atau alif ta’nits mamdudah, seperti thalhatu, hubla, dan shahra’u.",[_R.qn]],
["mutsanna","Nahwu",["musanna","kata dual"],"Isim yang menunjukkan dua, dibentuk dengan tambahan alif dan nun saat rafa‘ atau ya dan nun saat nashab dan jar, seperti rajulani dan rajulaini.",[_R.qn]],
["jamak mudzakkar salim","Nahwu",[],"Jamak laki-laki berakal yang bentuk mufradnya tetap, ditambah wawu dan nun saat rafa‘ atau ya dan nun saat nashab dan jar, seperti muslimuna dan muslimina.",[_R.qn]],
["jamak muannats salim","Nahwu",[],"Jamak perempuan yang dibentuk dengan alif dan ta’, seperti muslimatun; dinashabkan dengan kasrah sebagai pengganti fathah.",[_R.qn]],
["jamak taksir","Nahwu",[],"Jamak yang bentuk mufradnya berubah, seperti rajulun menjadi rijalun dan kitabun menjadi kutubun.",[_R.qn]],
["asmaul khamsah","Nahwu",["al asmaul khamsah"],"Lima isim yang i‘rabnya dengan huruf: abuka, akhuka, hamuka, fuka, dan dzu malin; rafa‘ dengan wawu, nashab dengan alif, jar dengan ya, dengan syarat-syaratnya.",[_R.qn]],
["kana wa akhwatuha","Nahwu",["kana dan saudara saudaranya"],"Fi‘il naqish seperti kana, ashaba, amsa, zhalla, bata, shara, laisa, ma zala; merafa‘kan isimnya dan menashabkan khabarnya.",[_R.qn]],
["inna wa akhwatuha","Nahwu",["inna dan saudara saudaranya"],"Huruf seperti inna, anna, ka’anna, lakinna, laita, la‘alla; menashabkan isimnya dan merafa‘kan khabarnya.",[_R.qn]],
["fiil madhi","Nahwu",["fi'il madhi"],"Fi‘il yang menunjukkan perbuatan yang telah terjadi, mabni atas fathah pada asalnya, seperti kataba (ia telah menulis).",[_R.qn]],
["fiil mudhari","Nahwu",["fi'il mudhari'"],"Fi‘il yang menunjukkan perbuatan yang sedang atau akan terjadi, diawali huruf mudhara‘ah, mu‘rab pada asalnya, seperti yaktubu.",[_R.qn]],
["fiil amar","Nahwu",["fi'il amar","kata perintah"],"Fi‘il perintah yang menunjukkan tuntutan melakukan perbuatan dari pihak yang lebih tinggi, mabni atas sukun pada asalnya, seperti uktub.",[_R.qn]],
["mabni","Nahwu",[],"Kata yang akhirannya tetap tidak berubah walau kedudukannya berubah, seperti dhamir, isim isyarah, dan fi‘il madhi.",[_R.qn]],
["murab","Nahwu",["mu'rab"],"Kata yang akhirannya berubah karena kedudukan dalam kalimat, seperti isim mufrad dan fi‘il mudhari’ yang tidak bersambung nun taukid atau nun niswah.",[_R.qn]],
["tashrif","Shorof",["tasrif"],"Mengubah bentuk kata dari satu wazan ke wazan lain untuk mendapatkan makna yang berbeda, seperti kataba, yaktubu, kitabatan, katibun, maktubun.",[_R.qn]],
["wazan","Shorof",["timbangan kata"],"Pola atau timbangan kata dalam shorof yang diwakili huruf fa, ‘ain, dan lam, seperti fa‘ala, fa‘ilun, maf‘ulun.",[_R.qn]],
["tsulatsi mujarrad","Shorof",["sulasi mujarrad"],"Fi‘il tiga huruf asli tanpa tambahan, babnya enam seperti nashara yanshuru dan dharaba yadhribu.",[_R.qn]],
["tsulatsi mazid","Shorof",["sulasi mazid"],"Fi‘il tiga huruf yang mendapat tambahan satu, dua, atau tiga huruf, seperti akrama, inkasara, istaghfara.",[_R.qn]],
["bina ajwaf","Shorof",["ajwaf"],"Fi‘il yang ‘ain fi‘ilnya huruf illat, seperti qala (asalnya qawala) dan ba‘a (asalnya baya‘a).",[_R.qn]],
["bina naqish","Shorof",["naqish"],"Fi‘il yang lam fi‘ilnya huruf illat, seperti da‘a dan rama.",[_R.qn]],
["bina mitsal","Shorof",["mitsal"],"Fi‘il yang fa’ fi‘ilnya huruf illat, seperti wa‘ada dan yasara.",[_R.qn]],
["ilal","Shorof",["i'lal"],"Perubahan huruf illat dengan mengganti, membuang, atau mensukunkannya untuk meringankan ucapan, seperti qala dari qawala.",[_R.qn]],
["idgham","Shorof",["idgom"],"Memasukkan huruf pertama ke huruf kedua yang sejenis atau berdekatan makhrajnya sehingga menjadi satu huruf bertasydid, seperti madda dari madada.",[_R.qn]],
["tashawwur","Mantiq",["tasawwur"],"Menangkap makna sesuatu tanpa menghukumi, seperti memahami arti manusia; lawannya tashdiq.",[_R.su,_R.is]],
["tashdiq","Mantiq",["tasdiq"],"Menghukumi sesuatu dengan menetapkan atau menafikan, seperti menghukumi manusia itu makhluk hidup; lawannya tashawwur.",[_R.su,_R.is]],
["dalalah","Mantiq",[],"Keadaan sesuatu yang dari pengetahuan tentangnya lahir pengetahuan tentang sesuatu yang lain, terbagi lafzhiyyah dan ghairu lafzhiyyah, masing-masing muthabaqah, tadhammun, dan iltizam.",[_R.su,_R.is]],
["kulli","Mantiq",[],"Makna yang dapat berlaku atas banyak individu, seperti manusia dan hewan; lawannya juz’i.",[_R.su,_R.is]],
["had","Mantiq",["hadd","definisi hakiki"],"Definisi yang menjelaskan hakikat sesuatu dengan jins dan fashl terdekat, seperti manusia adalah hewan yang berakal.",[_R.su,_R.is]],
["rasm","Mantiq",[],"Definisi yang menjelaskan sesuatu dengan sifat khasnya, bukan hakikatnya, seperti manusia adalah makhluk yang tertawa.",[_R.su,_R.is]],
["qadhiyah","Mantiq",["qadiyah","proposisi"],"Perkataan yang mengandung kemungkinan benar dan salah pada dirinya, terbagi hamliyyah dan syarthiyyah.",[_R.su,_R.is]],
["tanaqudh","Mantiq",["tanaqud","kontradiksi"],"Dua qadhiyah yang berbeda dalam ijab dan salb sehingga tidak mungkin keduanya benar dan tidak mungkin keduanya salah sekaligus, dengan syarat kesatuan subjek, predikat, waktu, tempat, dan lainnya.",[_R.su,_R.is]],
["burhan","Mantiq",["demonstrasi"],"Qiyas yang tersusun dari muqaddimah-muqaddimah yang yakin, menghasilkan kesimpulan yang yakin; inilah tujuan ilmu mantiq.",[_R.su,_R.is]],
["istiqra","Mantiq",["istiqro","induksi"],"Meneliti bagian-bagian untuk menghukumi keseluruhan, seperti meneliti banyak hewan lalu menyimpulkan sifat umumnya.",[_R.su,_R.is]],
["tamtsil","Mantiq",["tamsil","analogi"],"Menghukumi sesuatu dengan hukum sesuatu yang lain karena kesamaan ‘illah di antara keduanya, mirip qiyas dalam ushul fiqih.",[_R.su,_R.is]],
["mughalathah","Mantiq",["mugalatah","kesalahan berfikir"],"Qiyas yang rusak karena muqaddimah atau susunannya salah, menyerupai kebenaran padahal batil; wajib dihindari dalam berargumentasi.",[_R.su,_R.is]],
["yaqin","Mantiq",["yakin"],"Keyakinan yang sesuai kenyataan dan tidak menerima kemungkinan sebaliknya; tingkatan tertinggi dalam tashdiq.",[_R.su,_R.is]],
["zhann","Mantiq",["dzan","dugaan kuat"],"Kecenderungan kuat kepada satu pihak dengan tetap adanya kemungkinan lemah sebaliknya.",[_R.su,_R.is]],
["syakk","Mantiq",["syak","ragu"],"Keraguan yang seimbang antara dua pihak tanpa kecenderungan kepada salah satunya.",[_R.su,_R.is]]
);

// --- jawaban langsung tambahan ---
TJ_DIRECT.push(
["tanda isim","Tanda-tanda Isim","Nahwu","Isim ditandai antara lain: (1) kemasukan alif lam, seperti al-kitabu; (2) bertanwin, seperti kitabun; (3) kemasukan huruf jar, seperti fi al-masjidi; (4) menjadi mudhaf, seperti kitabu Zaidin; (5) dipanggil dengan ya nida, seperti ya rajulu. Fi‘il dan huruf tidak menerima tanda-tanda itu.",[_R.qn]],
["tanda fiil","Tanda-tanda Fi‘il","Nahwu","Fi‘il ditandai antara lain: kemasukan qad (qad qama), sin dan saufa untuk mudhari’ (sa-yaqumu, saufa yaqumu), dan ta’ ta’nits sakinah untuk madhi (qamat). Fi‘il mudhari’ juga diawali huruf mudhara‘ah (a, na, ya, ta) dan bisa kemasukan lam ibtida serta nun taukid.",[_R.qn]],
["tanda huruf","Tanda-tanda Huruf","Nahwu","Huruf tidak menerima tanda isim dan tidak menerima tanda fi‘il. Maknanya hanya tampak bersama kata lain, seperti min (dari), ila (ke), ‘an (dari/tentang), ‘ala (di atas), fi (di), rubba, ba’, kaf, dan lam.",[_R.qn]],
["perbedaan isim fiil huruf","Perbedaan Isim, Fi‘il, dan Huruf","Nahwu","Isim menunjukkan makna pada dirinya tanpa terikat waktu, seperti rajulun dan kitabun. Fi‘il menunjukkan makna pada dirinya dan terikat waktu, seperti kataba (telah menulis), yaktubu (sedang/akan menulis), uktub (tulislah). Huruf menunjukkan makna pada kata lain, seperti min dan ila, tidak sempurna berdiri sendiri.",[_R.qn]],
["perbedaan zakat sedekah","Perbedaan Zakat dan Sedekah","Zakat","Zakat wajib, kadar dan penerimanya ditentukan syariat (nisab, haul, delapan golongan mustahik), dan tidak boleh diberikan kepada sembarang orang. Sedekah sunnah, tidak terikat nisab dan kadar, boleh kepada siapa saja yang membutuhkan, bahkan senyuman dan menyingkirkan gangguan dari jalan termasuk sedekah.",[_R.zs,_R.zk]],
["perbedaan hadats besar kecil","Perbedaan Hadats Besar dan Kecil","Wudhu & Bersuci","Hadats kecil, seperti kentut, kencing, dan tidur nyenyak, cukup dihilangkan dengan wudhu atau tayamum. Hadats besar, seperti junub, haid, dan nifas, wajib dihilangkan dengan mandi besar; sebelum mandi haram shalat, thawaf, dan membaca Al-Qur’an menurut jumhur.",[_R.bs,_R.ih]],
["cara mandi wajib","Cara Mandi Wajib (Junub)","Wudhu & Bersuci","Niat menghilangkan hadats besar, membaca basmalah, mencuci kedua tangan, membersihkan kemaluan dan najis, berwudhu sempurna, menyiram kepala tiga kali sampai ke pangkal rambut, lalu menyiram seluruh badan mulai sisi kanan kemudian kiri, memastikan air sampai ke lipatan dan pangkal rambut. Rukunnya menurut mazhab Syafi‘i dua: niat dan meratakan air ke seluruh badan.",[_R.bs,_R.ih,_R.mh]],
["niat wudhu","Niat Wudhu","Wudhu & Bersuci","Niat wudhu cukup di dalam hati saat membasuh wajah, misalnya berniat menghilangkan hadats kecil atau berniat wudhu untuk shalat. Melafazhkannya tidak wajib dan tidak disunnahkan menurut pendapat yang kuat.",[_R.bs,_R.mh]],
["niat shalat","Niat Shalat","Shalat","Niat shalat di dalam hati bersamaan dengan takbiratul ihram, menentukan shalat yang dikerjakan, misalnya Zhuhur empat rakaat fardhu karena Allah. Melafazhkannya sebelum takbir adalah masalah khilafiyah; yang wajib adalah niat di hati.",[_R.sl,_R.ih]],
["niat puasa","Niat Puasa Ramadhan","Puasa","Puasa wajib seperti Ramadhan, qadha, dan nazar wajib niat pada malam hari sebelum fajar untuk setiap hari menurut mazhab Syafi‘i. Puasa sunnah boleh niat di pagi hari selama belum makan, minum, atau melakukan pembatal sejak fajar.",[_R.rk,_R.ih]],
["doa setelah wudhu","Doa Setelah Wudhu","Wudhu & Bersuci","Setelah wudhu disunnahkan membaca syahadat: asyhadu an la ilaha illallah wahdahu la syarika lah, wa asyhadu anna Muhammadan ‘abduhu wa rasuluh, lalu Allahummaj‘alni minat tawwabina waj‘alni minal mutathahhirin. Keutamaannya dibukakan delapan pintu surga.",[_R.bs,_R.ar]],
["syarat shalat jumat","Syarat Wajib dan Sah Shalat Jumat","Shalat","Wajib bagi laki-laki muslim, baligh, berakal, merdeka, mukim, dan mampu menghadirinya. Sahnya menurut mazhab Syafi‘i antara lain: dikerjakan berjamaah minimal empat puluh orang laki-laki mukim, di tempat pemukiman, didahului dua khutbah, dan dalam waktu Zhuhur. Mazhab lain berbeda dalam jumlah jamaah minimal.",[_R.sl,_R.ih]],
["rukun khutbah","Rukun Khutbah Jumat","Shalat","Rukun dua khutbah menurut mazhab Syafi‘i: memuji Allah, bershalawat kepada Nabi, berwasiat takwa pada kedua khutbah, membaca ayat Al-Qur’an pada salah satunya, dan mendoakan kaum muslimin pada khutbah kedua. Khatib berdiri bila mampu dan duduk sebentar di antara dua khutbah.",[_R.sl]],
["jarak qashar","Jarak Safar yang Membolehkan Qashar","Shalat","Menurut mazhab Syafi‘i jarak safar yang membolehkan qashar dan jamak sekitar dua marhalah, kira-kira 82–89 km, dengan tujuan perjalanan yang mubah. Mazhab lain berbeda ukuran; yang penting perjalanan itu benar-benar safar menurut ‘urf dan jaraknya mencapai batas minimal mazhab yang diikuti.",[_R.sl,_R.ih]],
["syarat jamak qashar","Syarat Jamak dan Qashar","Shalat","Qashar: safar jauh mencapai batas minimal, tujuan mubah, niat qashar saat takbiratul ihram, shalat yang diqashar adalah shalat empat rakaat yang dikerjakan dalam safar, dan tidak bermakmum kepada imam mukim yang menyempurnakan shalat. Jamak taqdim ditambah: tertib, muwalah, dan niat jamak pada shalat pertama. Jamak ta’khir wajib niat mengakhirkan sebelum habis waktu shalat pertama.",[_R.sl,_R.ih]],
["nisab emas","Nisab dan Kadar Zakat Emas","Zakat","Nisab emas 20 dinar, setara sekitar 85 gram emas murni. Bila mencapai nisab dan berlalu satu haul, zakatnya 2,5%. Perhiasan emas yang dipakai wajar menurut mazhab Syafi‘i tidak wajib dizakati; bila disimpan sebagai tabungan atau berlebihan, wajib dizakati.",[_R.zk,_R.zs]],
["kadar zakat fitrah","Kadar Zakat Fitrah","Zakat","Satu sha‘ makanan pokok daerah setempat, sekitar 2,5–3 kg beras per jiwa menurut ukuran yang masyhur di Indonesia. Wajib atas setiap muslim yang mempunyai kelebihan makanan pada malam dan hari raya, untuk dirinya dan tanggungannya, dibayarkan sebelum shalat Id.",[_R.zk,_R.rk]],
["mustahik zakat","Delapan Golongan Mustahik Zakat","Zakat","Fakir, miskin, amil zakat, muallaf, memerdekakan budak, gharim (orang berutang), fisabilillah, dan ibnu sabil (musafir kehabisan bekal), sebagaimana QS At-Taubah ayat 60. Zakat tidak boleh diberikan kepada orang kaya, keturunan Nabi yang haram menerima zakat menurut ketentuan, dan orang yang wajib dinafkahi pemberi untuk kebutuhan pokoknya.",[_R.zk,_R.zs]],
["najis mughallazah cara","Cara Mensucikan Najis Mughallazhah","Najis","Najis berat dari anjing dan babi serta keturunannya: dicuci tujuh kali, salah satunya dengan tanah atau debu yang suci menurut mazhab Syafi‘i. Mazhab lain berbeda; Hanafi mencukupkan pencucian sampai hilang najisnya.",[_R.bs,_R.ih]],
["air dua qullah","Air Dua Qullah","Wudhu & Bersuci","Dua qullah kira-kira 216 liter menurut ukuran yang masyhur. Air sebanyak itu atau lebih tidak menjadi najis hanya karena kemasukan najis, kecuali berubah warna, bau, atau rasanya. Air kurang dari dua qullah menjadi najis bila kemasukan najis walau tidak berubah, menurut mazhab Syafi‘i.",[_R.bs,_R.mh]],
["shalat menggendong anak","Shalat Sambil Menggendong Anak Kecil","Shalat","Shalat sambil menggendong anak kecil hukumnya sah dan tidak membatalkan shalat, berdasarkan perbuatan Nabi ﷺ menggendong Umamah binti Zainab dalam shalat. Syaratnya anak dan pakaiannya suci dari najis yang tidak dimaafkan, dan gerakan menggendong serta meletakkannya tidak berlebihan berturut-turut menurut ketentuan gerakan dalam shalat.",[_R.sl,_R.ih]],
["keputihan batal wudhu","Keputihan, Apakah Membatalkan Wudhu?","Wudhu & Bersuci","Menurut pendapat yang kuat dalam mazhab Syafi‘i, cairan keputihan yang keluar dari bagian dalam kemaluan adalah najis dan membatalkan wudhu; yang keluar dari bagian luar yang tampak saat duduk jongkok suci dan tidak membatalkan wudhu. Bila keluar terus-menerus, bersihkan, pakai pembalut, lalu berwudhu setiap hendak shalat seperti istihadhah, dan shalat tetap sah.",[_R.bs,_R.sw,_R.ih]],
["kentut batal wudhu","Kentut Membatalkan Wudhu","Wudhu & Bersuci","Keluar angin dari dubur membatalkan wudhu berdasarkan ijmak, baik bersuara maupun tidak, baik berbau maupun tidak. Cukup berwudhu lagi, tidak wajib istinja. Bila ragu apakah benar kentut, asalnya wudhu tetap sah sampai yakin.",[_R.bs,_R.ih]],
["anjing menjilat piring","Anjing Menjilat Piring atau Wadah","Najis","Wadah yang dijilat anjing dicuci tujuh kali, salah satunya dengan tanah, menurut hadis dan mazhab Syafi‘i. Makanan atau minuman di dalamnya dibuang. Pakaian atau badan yang terkena air liur anjing dicuci dengan cara yang sama pada bagian yang terkena.",[_R.bs,_R.ih]],
["zakat tabungan","Zakat Tabungan dan Uang Simpanan","Zakat","Uang tabungan dizakati 2,5% bila mencapai nisab setara 85 gram emas dan berlalu satu haul, dihitung dari saldo yang mencapai nisab. Bila saldo naik turun, menurut mazhab Syafi‘i haul terputus bila turun di bawah nisab di tengah tahun; banyak lembaga zakat menghitung dari saldo akhir tahun untuk kehati-hatian.",[_R.zk,_R.zs]],
["zakat gaji","Zakat Gaji dan Penghasilan","Zakat","Menurut mazhab Syafi‘i klasik, gaji tidak wajib dizakati saat diterima, tetapi bila tersimpan mencapai nisab dan haul, dizakati 2,5% sebagai zakat mal. Sebagian ulama kontemporer mewajibkan zakat profesi 2,5% saat menerima bila mencapai nisab setara 85 gram emas setahun. Ikuti pendapat yang diyakini dan jangan menunda zakat yang sudah wajib.",[_R.zk,_R.zs]],
["talak tiga","Hukum Talak Tiga","Talak","Talak ketiga menjadikan istri bain kubra: haram kembali kepada suami pertama kecuali setelah menikah sah dengan laki-laki lain, terjadi hubungan suami istri, kemudian berpisah dan selesai iddahnya. Talak tiga yang diucapkan sekaligus dalam satu majelis diperselisihkan ulama: jumhur menghitungnya tiga, sebagian ulama menghitungnya satu. Perkara ini wajib ditanyakan kepada mufti atau pengadilan agama setempat dengan rincian kejadiannya.",[_R.tl]],
["iddah talak","Macam-macam Iddah","Talak","Wanita hamil iddahnya sampai melahirkan. Wanita yang ditalak dan masih haid iddahnya tiga kali suci (quru’). Wanita yang tidak haid karena kecil atau menopause iddahnya tiga bulan. Wanita yang ditinggal wafat suaminya iddahnya empat bulan sepuluh hari, kecuali hamil sampai melahirkan. Wanita yang ditalak sebelum digauli tidak ada iddah baginya.",[_R.tl,_R.sw]],
["syarat sah nikah","Syarat Sah Nikah","Nikah","Menurut mazhab Syafi‘i rukun nikah: mempelai laki-laki, mempelai perempuan, wali, dua saksi laki-laki muslim adil, dan shighat ijab kabul. Syaratnya antara lain kedua mempelai halal dinikahi, tidak sedang ihram, wali berhak, dan ijab kabul jelas dalam satu majelis.",[_R.ih,_R.sw]],
["wali nikah","Wali dalam Pernikahan","Nikah","Menurut jumhur termasuk mazhab Syafi‘i, nikah wanita tidak sah tanpa wali berdasarkan hadis la nikaha illa bi waliyyin. Urutan wali: ayah, kakek, saudara laki-laki, paman, dan seterusnya; bila tidak ada atau wali adhal, wali hakim yang menikahkan. Mazhab Hanafi berbeda untuk wanita baligh berakal.",[_R.ih,_R.sw]],
["wasiat sepertiga","Batas Wasiat Sepertiga Harta","Waris","Wasiat kepada bukan ahli waris maksimal sepertiga harta peninggalan setelah biaya pengurusan jenazah dan pelunasan utang. Lebih dari sepertiga tidak berlaku kecuali disetujui semua ahli waris yang baligh. Wasiat kepada ahli waris tidak berlaku kecuali disetujui ahli waris lain.",[_R.ih]],
["khiyar","Khiyar dalam Jual Beli","Muamalah","Hak memilih meneruskan atau membatalkan akad. Macamnya antara lain khiyar majelis selama belum berpisah dari tempat akad, khiyar syarat selama masa yang disepakati, dan khiyar ‘aib bila ditemukan cacat pada barang yang tidak diketahui pembeli.",[_R.ih]],
["salam","Jual Beli Salam","Muamalah","Jual beli pesanan: harga dibayar tunai di majelis akad, barang diserahkan kemudian dengan sifat, ukuran, dan waktu penyerahan yang jelas. Dibolehkan syariat dengan syarat-syaratnya untuk menghindari gharar.",[_R.ih]],
["mudharabah","Mudharabah (Bagi Hasil)","Muamalah","Kerja sama pemilik modal dan pengelola usaha: modal dari satu pihak, kerja dari pihak lain, keuntungan dibagi menurut kesepakatan, kerugian modal ditanggung pemilik modal selama pengelola tidak lalai atau melanggar.",[_R.ih]],
["murabahah","Murabahah","Muamalah","Jual beli dengan menyebutkan harga pokok dan keuntungan yang disepakati secara transparan. Dalam praktik perbankan syariah, bank membeli barang lalu menjualnya kepada nasabah dengan margin yang jelas dan pembayaran bertahap.",[_R.ih]],
["ijarah","Ijarah (Sewa)","Muamalah","Akad sewa atas manfaat barang atau jasa dengan upah yang jelas dan masa yang ditentukan, seperti sewa rumah, kendaraan, dan jasa pekerja.",[_R.ih]],
["aurat wanita","Batas Aurat Wanita","Shalat","Dalam shalat, aurat wanita seluruh tubuh kecuali wajah dan telapak tangan menurut mazhab Syafi‘i. Di hadapan laki-laki bukan mahram, jumhur mewajibkan menutup seluruh tubuh kecuali wajah dan telapak tangan, dan sebagian ulama mewajibkan menutup wajah pula karena fitnah. Rambut, leher, dan kaki termasuk aurat yang wajib ditutup.",[_R.sl,_R.sw]],
["aurat laki laki","Batas Aurat Laki-laki","Shalat","Aurat laki-laki antara pusar dan lutut, pusar dan lutut sendiri bukan aurat menurut mazhab Syafi‘i. Dalam shalat wajib menutupnya dengan pakaian yang tidak tembus pandang.",[_R.sl]],
["sujud sahwi cara","Cara Sujud Sahwi","Shalat","Sujud sahwi dua kali sujud seperti sujud shalat, dilakukan sebelum salam menurut mazhab Syafi‘i, karena meninggalkan sunnah ab‘adh atau ragu jumlah rakaat. Setelah sujud sahwi membaca tasyahud bila belum, lalu salam.",[_R.sl,_R.ih]],
["masbuk","Makmum Masbuk","Shalat","Makmum yang datang terlambat dan tidak mendapati satu rakaat penuh bersama imam. Ia mengikuti imam sampai salam, lalu berdiri menyempurnakan rakaat yang tertinggal. Rakaat dihitung diperoleh bila mendapati ruku bersama imam dengan thuma’ninah menurut jumhur.",[_R.sl]],
["imam batal","Imam Batal di Tengah Shalat","Shalat","Bila imam batal, misalnya berhadats, ia mundur dan salah satu makmum maju menggantikannya (istikhlaf) menurut mazhab Syafi‘i, shalat jamaah diteruskan. Bila tidak ada yang menggantikan, makmum menyempurnakan shalat masing-masing atau salah satu maju menjadi imam.",[_R.sl]],
["lupa rakaat","Ragu Jumlah Rakaat Shalat","Shalat","Bila ragu sudah tiga atau empat rakaat, ambil yang yakin yaitu yang lebih sedikit, sempurnakan shalat, lalu sujud sahwi sebelum salam. Bila ragu setelah selesai shalat dan salam, keraguan itu tidak diperhatikan.",[_R.sl,_R.ar]],
["qadha shalat kesiangan","Qadha Shalat karena Kesiangan atau Lupa","Shalat","Siapa tertidur atau lupa sampai habis waktu shalat, wajib mengqadhanya segera saat ingat atau bangun, berdasarkan hadis: siapa lupa shalat atau tertidur, kafaratnya mengerjakannya saat ingat. Tidak ada dosa karena tidur dan lupa, tetapi menunda qadha tanpa uzur berdosa.",[_R.sl,_R.ih]],
["fidyah puasa","Fidyah Puasa","Puasa","Orang tua renta dan orang sakit yang tidak diharapkan sembuh boleh tidak berpuasa dan membayar fidyah memberi makan satu orang miskin untuk setiap hari, sekitar 0,6–0,75 kg beras menurut ukuran masyhur di Indonesia. Wanita hamil dan menyusui yang khawatir atas anaknya menurut mazhab Syafi‘i wajib qadha dan fidyah.",[_R.rk,_R.ih]],
["hamil menyusui puasa","Puasa Wanita Hamil dan Menyusui","Puasa","Wanita hamil dan menyusui yang khawatir atas dirinya boleh berbuka dan wajib qadha saja. Bila khawatir atas anaknya saja, menurut mazhab Syafi‘i wajib qadha dan fidyah. Bila tidak ada kekhawatiran dan kuat berpuasa, ia tetap berpuasa.",[_R.sw,_R.ih]],
["transfusi darah puasa","Transfusi dan Donor Darah saat Puasa","Puasa","Donor darah dan transfusi darah tidak membatalkan puasa menurut pendapat yang kuat, karena darah keluar bukan melalui jalan masuk makanan dan tidak ada dalil yang membatalkannya, selama tidak melemahkan sampai membahayakan. Bila sampai pingsan atau sangat lemah, boleh berbuka dan mengqadha.",[_R.ih]],
["obat tetes mata puasa","Obat Tetes Mata dan Telinga saat Puasa","Puasa","Obat tetes mata tidak membatalkan puasa menurut pendapat yang kuat karena mata bukan jalan masuk makanan ke perut. Obat tetes telinga diperselisihkan: mazhab Syafi‘i klasik membatalkan bila sampai ke bagian dalam, sebagian ulama kontemporer tidak membatalkan. Untuk kehati-hatian, tetes telinga bisa ditunda sampai berbuka bila tidak darurat.",[_R.ih]],
["vaksin puasa","Suntik dan Vaksin saat Puasa","Puasa","Suntikan dan vaksin yang masuk melalui otot atau kulit, bukan untuk menggantikan makanan dan minuman, tidak membatalkan puasa menurut pendapat yang kuat. Infus yang berisi nutrisi pengganti makan dan minum membatalkan puasa menurut jumhur ulama kontemporer.",[_R.ih]],
["zakat perhiasan","Zakat Perhiasan Emas","Zakat","Perhiasan emas yang dipakai secara wajar tidak wajib dizakati menurut mazhab Syafi‘i. Bila disimpan sebagai tabungan, berlebihan dari kewajaran, atau dimiliki laki-laki, wajib dizakati 2,5% bila mencapai nisab dan haul. Mazhab Hanafi mewajibkan zakat perhiasan emas dan perak secara mutlak bila mencapai nisab.",[_R.zk,_R.zs]],
["zakat dagangan","Zakat Barang Dagangan","Zakat","Barang dagangan dinilai dengan harga jual saat haul, digabung dengan uang dan piutang lancar, dikurangi utang jatuh tempo menurut rincian ulama. Bila mencapai nisab setara 85 gram emas, zakatnya 2,5%.",[_R.zk,_R.zs]],
["zakat sawah","Zakat Pertanian dan Sawah","Zakat","Hasil pertanian makanan pokok yang mengenyangkan dan tahan disimpan, seperti padi, wajib dizakati bila mencapai nisab lima wasaq, sekitar 653 kg gabah atau setara beras menurut ukuran masyhur. Kadarnya 10% bila diairi hujan atau sungai tanpa biaya, 5% bila diairi dengan biaya dan alat.",[_R.zk]],
["zakat utang","Zakat atas Harta yang Masih Berutang","Zakat","Utang yang jatuh tempo mengurangi harta zakat menurut pendapat yang kuat bila utang itu untuk kebutuhan pokok dan tidak ada harta lain untuk membayarnya. Piutang yang diharapkan kembali dizakati setiap tahun; piutang yang sulit ditagih dizakati saat diterima untuk satu tahun menurut sebagian ulama.",[_R.zk]],
["bayi zakat fitrah","Zakat Fitrah Bayi yang Baru Lahir","Zakat","Bayi yang lahir sebelum terbenam matahari pada akhir Ramadhan wajib dizakat fitrahi oleh penanggungnya. Bayi yang lahir setelah maghrib malam Id tidak wajib zakat fitrah menurut mazhab Syafi‘i, walau disunnahkan mengeluarkannya.",[_R.zk]],
["tanda kiamat besar","Tanda-tanda Besar Kiamat","Akidah","Tanda besar kiamat antara lain: munculnya Dajjal, turunnya Nabi Isa, keluarnya Ya’juj dan Ma’juj, terbitnya matahari dari barat, keluarnya Dabbah dari bumi, asap (dukhan), gerhana di timur, barat, dan Jazirah Arab, serta api dari Yaman yang menggiring manusia. Urutannya diperselisihkan ulama berdasarkan hadis-hadisnya.",[_R.tk]],
["keutamaan asmaul husna","Keutamaan Asmaul Husna","Akidah","Allah mempunyai sembilan puluh sembilan nama; siapa menghafal, memahami, dan mengamalkannya akan masuk surga menurut hadis. Berdoa dengan menyebut nama Allah yang sesuai kebutuhan, seperti Ar-Razzaq untuk rezeki dan Al-Ghaffar untuk ampunan, termasuk adab doa yang diajarkan Al-Qur’an.",[_R.ah]],
["dalil maulid","Dalil Bolehnya Memperingati Maulid Nabi","Akidah","Ulama Ahlussunnah yang membolehkan maulid berdalil antara lain dengan kegembiraan Nabi ﷺ atas hari kelahirannya yang beliau puasai pada hari Senin, keumuman perintah bergembira dengan rahmat Allah, dan syukur atas nikmat terbesar yaitu kelahiran Rasulullah ﷺ, selama peringatannya berisi dzikir, shalawat, dan pengajaran sirah tanpa kemungkaran.",[_R.dm]],
["wirid pembuka rezeki","Wirid Pembuka Rezeki","Doa & Wirid","Wirid pembuka rezeki berisi dzikir, istighfar, shalawat, dan doa-doa memohon rezeki yang halal dan berkah, dibaca dengan istiqamah disertai usaha dan tawakal. Rezeki tetap ketentuan Allah; wirid adalah sebab syar‘i, bukan pengganti bekerja dan menjauhi haram.",[_R.wr]],
["golongan selamat","Golongan yang Selamat (Firqah Najiyah)","Akidah","Golongan yang selamat adalah yang mengikuti Al-Qur’an dan Sunnah dengan pemahaman Nabi ﷺ dan para sahabatnya, yaitu Ahlussunnah wal Jamaah. Ciri mereka berpegang pada jamaah, tidak mengkafirkan muslim karena dosa besar, dan mendahulukan dalil atas hawa nafsu.",[_R.gs]],
["hukum seputar wanita","Hukum-hukum Seputar Wanita","Fiqih","Hukum seputar wanita meliputi haid, nifas, istihadhah, aurat, mahram, nikah, talak, iddah, nafkah, hadhanah, dan adab pergaulan. Rinciannya dibahas lengkap dalam kitab Hukum-Hukum Seputar Wanita di koleksi ini; buka kitab itu untuk bab yang dicari.",[_R.sw]],
["iddah wanita","Macam-macam Iddah","Talak","Wanita hamil iddahnya sampai melahirkan. Wanita yang ditalak dan masih haid iddahnya tiga kali suci (quru'). Wanita yang tidak haid karena kecil atau menopause iddahnya tiga bulan. Wanita yang ditinggal wafat suaminya iddahnya empat bulan sepuluh hari, kecuali hamil sampai melahirkan. Wanita yang ditalak sebelum digauli tidak ada iddah baginya.",[_R.tl,_R.sw]],
["berapa lama iddah","Macam-macam Iddah","Talak","Wanita hamil iddahnya sampai melahirkan. Wanita yang ditalak dan masih haid iddahnya tiga kali suci (quru'). Wanita yang tidak haid karena kecil atau menopause iddahnya tiga bulan. Wanita yang ditinggal wafat suaminya iddahnya empat bulan sepuluh hari, kecuali hamil sampai melahirkan.",[_R.tl,_R.sw]],
["had dan rasm","Had dan Rasm dalam Mantiq","Mantiq","Had adalah definisi yang menjelaskan hakikat sesuatu dengan jins dan fashl terdekat, seperti manusia adalah hewan yang berakal. Rasm adalah definisi yang menjelaskan sesuatu dengan sifat khasnya, seperti manusia adalah makhluk yang tertawa. Had disebut definisi hakiki, rasm disebut definisi dengan ciri khas.",[_R.su,_R.is]],
["fiqih muqorin bersuci","Fiqih Muqorin tentang Bersuci","Fiqih","Kitab Bersuci (Thaharah) Fiqih Muqorin dalam koleksi ini membandingkan pendapat mazhab-mazhab tentang air, najis, wudhu, mandi, tayamum, haid, dan nifas beserta dalilnya. Buka kitab itu dan pilih bab bersuci yang dicari; kutipan isinya juga tampil di bawah jawaban ini bila cocok.",[_R.bs]],
["wudhu batal kentut","Kentut Membatalkan Wudhu","Wudhu & Bersuci","Keluar angin dari dubur membatalkan wudhu berdasarkan ijmak, baik bersuara maupun tidak. Cukup berwudhu lagi, tidak wajib istinja. Bila ragu apakah benar kentut, asalnya wudhu tetap sah sampai yakin.",[_R.bs,_R.ih]],
["batal karena kentut","Kentut Membatalkan Wudhu","Wudhu & Bersuci","Keluar angin dari dubur membatalkan wudhu berdasarkan ijmak, baik bersuara maupun tidak. Cukup berwudhu lagi, tidak wajib istinja. Bila ragu apakah benar kentut, asalnya wudhu tetap sah sampai yakin.",[_R.bs,_R.ih]],
["antara zakat sedekah","Antara Zakat dan Sedekah","Zakat","Zakat kewajiban tertentu dengan nisab, haul, kadar, dan mustahik yang ditentukan; sedekah pemberian sukarela tanpa batas kadar dan penerima. Keduanya membersihkan harta dan jiwa, tetapi zakat tidak sah digantikan sedekah biasa dan tidak boleh diberikan kepada yang bukan mustahik.",[_R.zs,_R.zk]]
);

// jangkar topik disesuaikan dengan stemming baru
TJ_ANCHOR['Wudhu & Bersuci'].push('kentut','keputihan','batal','suci','najis');
TJ_ANCHOR['Shalat'].push('gendong','anak','lambat','qadha','adzan','iqamah','aurat');
TJ_ANCHOR['Puasa'].push('makan','lupa','suntik','vaksin');
TJ_ANCHOR['Zakat'].push('tabung','dagang','hias','gaji','sawah','uang','beras','fitrah','nisab','emas','utang','panen');
TJ_ANCHOR['Najis'].push('anjing','piring','jilat','suci');
TJ_ANCHOR['Nahwu & Shorof'].push('isim','fiil','huruf','tanda','fail','maful');
// --- pengertian & jawaban langsung: pencocokan ejaan lebih luas ---
function tjDefMatch(candidate){
 const cand=tjNorm(candidate)
  .replace(/\s+(dalam islam|menurut islam|menurut syariat|secara syariat|itu|tersebut|dalam ilmu mantiq|dalam mantiq|dalam nahwu|dalam tasawuf)$/,'')
  .trim();
 if(!cand)return null;
 let best=null;
 TJ_DEFS.forEach(d=>{
  [d[0]].concat(d[2]||[]).forEach(n=>{
   const name=tjNorm(n);let score=0;
   if(cand===name)score=1000+name.length;
   else if(cand.startsWith(name+' '))score=700+name.length;
   else if((' '+cand+' ').includes(' '+name+' '))score=500+name.length;
   const catN=tjNorm(d[1]);
   if(score&&(cand.includes(catN)||cand.split(' ').includes(catN.split(' ').pop())))score+=300;
   if(score&&(!best||score>best.score))best={def:d,score,name};});});
 return best?best.def:null;}
function tjDefIntent(question){
 const q=tjNorm(question);
 let m=q.match(/^(?:apa itu|apa arti(?:nya)?|apa pengertian|apa definisi|apa maksud(?:nya)?|pengertian|definisi|arti|maksud|jelaskan pengertian|sebutkan pengertian|terangkan pengertian|jelaskan arti|jelaskan|terangkan|sebutkan|apa yang dimaksud dengan|yang dimaksud dengan)\s+(.+)$/);
 if(m){const d=tjDefMatch(m[1]);if(d)return {intent:true,candidate:m[1],def:d};
  if(/^(apa itu|pengertian|definisi|apa pengertian|apa definisi|apa yang dimaksud)/.test(q))
   return {intent:true,candidate:m[1],def:null};}
 m=q.match(/^(.+?)\s+(?:itu apa|artinya apa|pengertiannya apa|maksudnya apa|definisinya apa)$/);
 if(m)return {intent:true,candidate:m[1],def:tjDefMatch(m[1])};
 m=q.match(/^(?:apa saja|sebutkan|jelaskan|terangkan)\s+(.+)$/);
 if(m){const cand=m[1].replace(/^tanda tanda\s+/,'tanda ');
  const d=tjDefMatch(cand);
  if(d&&[d[0]].concat(d[2]||[]).some(n=>tjNorm(n)===tjNorm(cand)))
   return {intent:true,candidate:cand,def:d};}
 m=q.match(/^(tanda|ciri|syarat|rukun|sebab|akibat|keutamaan|manfaat|hikmah|pembagian|macam|jenis|dalil|hukum)\s+(.+)$/);
 if(m){const cand=(m[1]==='ciri'?'tanda':m[1])+' '+m[2];
  const d=tjDefMatch(cand);
  if(d&&[d[0]].concat(d[2]||[]).some(n=>tjNorm(n)===tjNorm(cand)))
   return {intent:true,candidate:cand,def:d};}
 m=q.match(/^apa\s+(.+)$/);
 if(m&&!/^(saja|hukum|tanda|adab|dalil|syarat|rukun|sebab|akibat|perbedaan|contoh)\b/.test(m[1])){
  const d=tjDefMatch(m[1]);
  if(d&&tjNorm(m[1]).split(' ').length<=5)return {intent:true,candidate:m[1],def:d};}
 if(q.split(' ').length<=4){
  const d=tjDefMatch(q);
  if(d&&[d[0]].concat(d[2]||[]).some(n=>tjNorm(n)===q))
   return {intent:true,candidate:q,def:d};}
 return {intent:false,candidate:'',def:null};}
function tjDirectMatch(question){
 const q=' '+tjNorm(question)+' ';
 const words=tjNorm(question).split(' ').filter(Boolean);
 let best=null;
 TJ_DIRECT.forEach(d=>{const key=tjNorm(d[0]);
  const idx=q.indexOf(' '+key+' ');
  if(idx<0)return;
  const before=q.slice(0,idx).trim().split(' ').filter(Boolean);
  const cue=['apa','saja','bagaimana','hukum','syarat','rukun','dalil','sebab','akibat',
   'perbedaan','contoh','jelaskan','sebutkan','tanda','ciri','keutamaan','yang','arti','pengertian'];
  if(before.length&&!before.every(w=>cue.includes(w)))return;
  if(!best||key.length>best.key.length)best={d,key};});
 return best?best.d:null;}
function tjKeywordDef(question){
 const q=tjNorm(question);const words=q.split(' ').filter(Boolean);
 let best=null;
 TJ_DEFS.forEach(d=>{
  [d[0]].concat(d[2]||[]).forEach(n=>{
   const name=tjNorm(n);
   if((' '+q+' ').includes(' '+name+' ')&&(!best||name.length>best.name.length))
    best={def:d,name};});});
 if(!best)return null;
 const cue=/^(apa|bagaimana|cara|hukum|syarat|rukun|dalil|sebab|akibat|perbedaan|contoh|fardhu|wajib|sunnah|makruh|haram|halal|jelaskan|sebutkan|tanda|ciri|keutamaan)\b/.test(q);
 const nameWords=best.name.split(' ').length;
 if(words.length<=3||(cue&&nameWords>=words.length-2))return best.def;
 return null;}
// --- jawaban dari isi 30 kitab lengkap penjual ---
let _tjIndeks=null,_tjIndeksGagal=false,_tjIndeksPromise=null;
function tjIndeks(){if(_tjIndeks||_tjIndeksGagal)return _tjIndeks;
 if(!_tjIndeksPromise)_tjIndeksPromise=ksFetchJson('indeks-kitab-lengkap')
  .then(d=>{_tjIndeks=d;return d;}).catch(()=>{_tjIndeksGagal=true;return null;});
 return null;}
let _tjUmum=null;
function tjIdfBook(t){const ix=tjIndeks();if(!ix)return 1;
 if(!_tjUmum)_tjUmum=new Set(ix.umum||[]);
 if(_tjUmum.has(t))return 0.4;
 const df=(ix.terms[t]||[]).length;
 return Math.log((ix.n+1)/(df+1))+0.4;}
function tjBookCandidates(qtoks,limit){
 const ix=tjIndeks();if(!ix||!qtoks.length)return [];
 const cand=new Map();
 const add=(ci,w,t)=>{let c=cand.get(ci);
  if(!c){c={ci,score:0,hit:new Set()};cand.set(ci,c);}
  c.score+=w;c.hit.add(t);};
 for(const t of qtoks){const w=tjIdfBook(t);
  (ix.terms[t]||[]).forEach(ci=>add(ci,w,t));
  if(t.length>=4){ // awalan kata: ketikan sebagian / bentuk berimbuhan
   for(const key in ix.terms){
    if(key!==t&&(key.startsWith(t)||t.startsWith(key))&&Math.abs(key.length-t.length)<=3)
     ix.terms[key].forEach(ci=>add(ci,w*0.45,t));}}}
 // bonus judul bab & judul kitab
 ix.chapters.forEach(([bid,chi],ci)=>{
  const b=byId(bid);if(!b||!b.chapters[chi])return;
  const titleT=new Set(tjTokens(b.title+' '+b.chapters[chi].title));
  qtoks.forEach(t=>{if(titleT.has(t))add(ci,tjIdfBook(t)*1.6,t);});});
 return [...cand.values()]
  .sort((a,b)=>(b.hit.size-a.hit.size)||(b.score-a.score))
  .slice(0,limit||18);}
function tjExcerpt(text,qtoks){
 const clean=String(text||'').replace(/\s+/g,' ').trim();
 if(clean.length<=520)return clean;
 const sentences=clean.split(/(?<=[.!?؟])\s+/);
 let best='',bestScore=-1;
 for(let i=0;i<sentences.length;i++){
  const window=sentences.slice(i,i+3).join(' ');
  const toks=new Set(tjTokens(window));
  let sc=0;qtoks.forEach(t=>{if(toks.has(t))sc+=tjIdfBook(t);});
  if(sc>bestScore){bestScore=sc;best=window;}}
 if(best.length>620)best=best.slice(0,620).replace(/\s+\S*$/,'')+'…';
 return best;}
async function tjSearchKitab(question,qtoks,limit){
 const ix=tjIndeks();if(!ix||!qtoks.length)return [];
 const cands=tjBookCandidates(qtoks,limit||18);
 const wTotal=qtoks.reduce((a,t)=>a+tjIdfBook(t),0);
 const hits=[];
 for(const cand of cands){
  const [bid,chi]=ix.chapters[cand.ci];
  const b=byId(bid);if(!b||!b.chapters[chi])continue;
  let blocks=[];
  try{const c=await ensureChapter(b,chi);blocks=c.blocks||[];}
  catch(e){continue;}
  const titleT=new Set(tjTokens(b.title+' '+b.category+' '+b.chapters[chi].title));
  let best=null;
  for(let i=0;i<blocks.length;i++){
   const t1=(blocks[i].t||'').trim();
   const t2=i+1<blocks.length?(blocks[i+1].t||'').trim():'';
   const text=t1.length<180&&t2?t1+' '+t2:t1;
   if(text.length<25)continue;
   const toks=new Set(tjTokens(text));
   let score=0,hit=0,wHit=0;const hitToks=[];
   qtoks.forEach(t=>{const w=tjIdfBook(t);
    if(toks.has(t)){score+=w;hit++;wHit+=w;hitToks.push(t);}
    else if(titleT.has(t)){score+=w*0.35;}});
   const seq=tjTokens(text).join(' ');
   for(let j=0;j+1<qtoks.length;j++)
    if(seq.includes(qtoks[j]+' '+qtoks[j+1]))
     score+=(tjIdfBook(qtoks[j])+tjIdfBook(qtoks[j+1]))*1.5;
   const cov=wTotal?wHit/wTotal:0;
   if(!best||score>best.score)
    best={score,cov,hit,hitToks,bi:i,nb:blocks.length,excerpt:tjExcerpt(text,qtoks)};}
  if(best&&best.hit>0)
   hits.push({b,c:b.chapters[chi],i:chi,...best});}
 hits.sort((a,b2)=>(b2.score-a.score)||(b2.cov-a.cov));
 // satu hasil terbaik per kitab agar rujukan beragam
 const seen=new Set(),out=[];
 for(const h of hits){if(seen.has(h.b.id))continue;seen.add(h.b.id);out.push(h);
  if(out.length>=5)break;}
 return out;}
function tjKitabLayak(qtoks,hit){
 if(!hit)return false;
 const vocab=tjVocab();
 const asing=qtoks.filter(t=>!vocab.has(t));
 if(asing.length)return false;
 if(qtoks.length===1)return hit.hit>=1&&tjIdfBook(qtoks[0])>=1.6;
 return hit.hit>=2&&hit.cov>=0.58;}
function tjBookTitleMatch(question,qtoks){
 if(qtoks.length<2)return null;
 let best=null;
 BOOKS.forEach(b=>{
  const titleT=tjTokens(b.title);
  const authorT=new Set(tjTokens(b.author));
  const hit=qtoks.filter(t=>titleT.includes(t)||authorT.has(t));
  const titleHit=titleT.filter(t=>qtoks.includes(t));
  const qCov=hit.length/qtoks.length;
  const tCov=titleT.length?titleHit.length/titleT.length:0;
  const score=qCov*2+tCov;
  if(hit.length>=2&&qCov>=0.75&&(tCov>=0.5||hit.length>=3)&&
     (!best||score>best.score))best={b,score,qCov,tCov};});
 return best?best.b:null;}

// --- Tanya & Cari Jawaban: jawaban utama + rujukan isi kitab lengkap ---
function tjKitabHtml(hits,title){
 if(!hits||!hits.length)return '';
 return `<h2 class="sec">${title||'Rujukan Isi Kitab Lengkap'}</h2>`+hits.map(h=>
  `<div class="kasuscard"><div class="kat">${esc(h.b.title)} · ${esc(h.c.title)}</div>
   <p class="snip">${esc(h.excerpt)}</p>
   <div class="ref"><b>Rujukan:</b><br>${esc(kitabRefText(h))}</div>
   <div class="kasusact"><button onclick="curBook=byId('${h.b.id}');openChapter(${h.i})">Buka Bab Ini</button></div>
  </div>`).join('');}
let _tjAskSeq=0;
async function tjAsk(question){
 const q=String(question||'').trim();tjQ=q;
 if(!q){tjResult=null;renderTanya();return;}
 const seq=++_tjAskSeq;
 const qtoks=tjTokens(q);
 const ranked=tjRankKasus(qtoks);
 const top=ranked[0]||null;
 const defInfo=tjDefIntent(q);
 const direct=tjDirectMatch(q);
 const titleBook=tjBookTitleMatch(q,qtoks);
 let kind='none',quizHit=null,defHit=null,bookHit=null;
 if(direct){kind='pengertian';defHit=[direct[1],direct[2],[],direct[3],direct[4]];}
 else if(defInfo.intent&&defInfo.def){kind='pengertian';defHit=defInfo.def;}
 else if(titleBook){kind='kitabjudul';bookHit=titleBook;}
 else if(tjNorm(q).split(' ').filter(Boolean).length<=3&&tjKeywordDef(q)){
  kind='pengertian';defHit=tjKeywordDef(q);}
 else if(tjKasusLayak(qtoks,ranked))kind='kasus';
 else{
  const kwDef=tjKeywordDef(q);
  if(kwDef){kind='pengertian';defHit=kwDef;}}
 // cari di isi 30 kitab lengkap (kutipan berujukan kitab + bab)
 tjResult={q,kind:'loading',top,defHit,near:ranked.slice(0,3),chapters:[],quizHit:null,kitabHits:[]};
 renderTanya();
 let kitabHits=[];
 try{kitabHits=await tjSearchKitab(q,qtoks,kind==='none'?20:12);}catch(e){kitabHits=[];}
 if(seq!==_tjAskSeq)return;
 let kitabHit=null;
 if(kind==='none'&&kitabHits.length&&tjKitabLayak(qtoks,kitabHits[0])){
  kind='kitab';kitabHit=kitabHits[0];}
 if(kind==='none'){
  quizHit=tjRankQuiz(qtoks);
  if(quizHit)kind='quiz';}
 const chapters=kitabHits.slice(0,3).map(h=>({b:h.b,c:{...h.c,translation:h.excerpt},i:h.i}));
 tjResult={q,kind,top,defHit,bookHit,kitabHit,kitabHits,
  defMiss:defInfo.intent&&!defInfo.def?defInfo.candidate:'',
  near:ranked.slice(kind==='kasus'?1:0,4).filter(x=>x.score>=6),
  chapters,quizHit};
 const hist=LS.get('mahdi_tanya_history',[]).filter(h=>h.q!==q);
 hist.unshift({q,ts:Date.now(),found:kind!=='none',
  cat:kind==='pengertian'?'Pengertian '+defHit[1]
   :(kind==='kasus'?top.k[0]:(kind==='quiz'?quizHit.q[0]
   :(kind==='kitab'?kitabHit.b.title:(kind==='kitabjudul'?bookHit.title:''))))});
 LS.set('mahdi_tanya_history',hist.slice(0,20));
 renderTanya();
 const r=document.getElementById('tj-result');
 if(r)r.scrollIntoView({behavior:'smooth',block:'start'});}
function tjAnswerText(){
 const r=tjResult;if(!r)return '';
 const kitabRef=(r.kitabHits||[]).slice(0,3).map(h=>
  '- '+kitabRefText(h)+': '+h.excerpt).join('\n');
 const kitabBlock=kitabRef?'\n\nRujukan isi kitab lengkap:\n'+kitabRef:'';
 if(r.kind==='pengertian'){const d=r.defHit;
  return 'Pertanyaan: '+r.q+'\n\nPengertian '+d[0]+': '+d[3]+
   '\n\nRujukan:\n'+d[4].map(x=>'- '+refStrLengkap(x)).join('\n')+kitabBlock+
   '\n\nDari KITAB SANTRI.';}
 if(r.kind==='kasus'){const k=r.top.k;
  return 'Pertanyaan: '+r.q+'\n\nContoh kasus: '+k[1]+'\n\nJawaban: '+k[2]+
   '\n\nRujukan:\n'+k[3].map(x=>'- '+kasusRefText(x)).join('\n')+kitabBlock+
   '\n\nDari KITAB SANTRI.';}
 if(r.kind==='kitab'){const h=r.kitabHit;
  return 'Pertanyaan: '+r.q+'\n\nJawaban dari isi kitab lengkap:\n'+h.excerpt+
   '\n\nRujukan:\n- '+kitabRefText(h)+kitabBlock+
   '\n\nDari KITAB SANTRI.';}
 if(r.kind==='kitabjudul'){const b=r.bookHit;
  return 'Pertanyaan: '+r.q+'\n\n'+b.title+' — '+b.author+' ('+b.category+', '+
   b.chapters.length+' bab).\n'+(b.description||'')+'\n\nRujukan:\n- '+bookRefText(b)+
   '\n\nDari KITAB SANTRI.';}
 if(r.kind==='quiz'){const q=r.quizHit.q;
  return 'Pertanyaan: '+r.q+'\n\nJawaban: '+q[3][q[4]]+'\n\nPenjelasan: '+q[5]+
   (q[6]?'\n\nRujukan:\n- '+refStrLengkap(q[6]):'')+kitabBlock+'\n\nDari KITAB SANTRI.';}
 return 'Pertanyaan: '+r.q+'\n\nJawaban: belum ada jawabannya di koleksi aplikasi ini. '+
  'Pertanyaan ini belum dibahas dalam pengertian istilah, 100 kasus & jawaban, isi '+
  BOOKS.length+' kitab, dan bank pengetahuan yang ada, jadi aplikasi tidak mengarang jawaban agama.\n\n'+
  'Dari KITAB SANTRI.';}
function renderTanya(){view='tanya';applyTheme();loadKasus();loadBank();tjIndeks();
 const total=loadKasus().kasus.length;
 const hist=LS.get('mahdi_tanya_history',[]);
 const r=tjResult;let result='';
 const act=`<div class="kasusact"><button onclick="copyTanya()">Salin Jawaban</button>
  <button onclick="shareTanya()">Bagikan</button></div>`;
 if(r&&r.kind==='loading'){
  result=`<div id="tj-result"><div class="empty">Mencari jawaban di pengertian istilah,
   ${total} kasus, dan isi 30 kitab lengkap penjual…</div></div>`;
 }else if(r&&r.kind==='pengertian'){const d=r.defHit;
  result=`<div id="tj-result"><div class="kasuscard gans"><span class="glabel">Jawaban langsung</span>
   <div class="kat">Pengertian · ${esc(d[1])}</div>
   <p class="ganswer"><span class="lbl">${esc(d[0])}</span> — ${esc(d[3])}</p>
   <p class="small">Kata kunci: ${esc(r.q)}</p>
   <div class="ref"><b>Rujukan:</b><br>${d[4].map(x=>esc(refStrLengkap(x))).join('<br>')}</div>
   ${act}</div>
   ${tjKitabHtml(r.kitabHits)}${tjNearHtml(r.near,'Hasil Terkait · Kasus di Koleksi')}</div>`;
 }else if(r&&r.kind==='kasus'){const k=r.top.k;
  result=`<div id="tj-result"><div class="kasuscard gans"><span class="glabel">Jawaban langsung</span>
   <div class="kat">${esc(k[0])}</div>
   <p class="ganswer">${esc(k[2])}</p>
   <p><span class="lbl">Kasus terkait:</span> ${esc(k[1])}</p>
   <p class="small">Kata kunci: ${esc(r.q)}</p>
   <div class="ref"><b>Rujukan:</b><br>${k[3].map(x=>esc(kasusRefText(x))).join('<br>')}</div>
   ${act}</div>
   ${tjKitabHtml(r.kitabHits)}${tjNearHtml(r.near,'Hasil Terkait · Saran Kasus Terdekat — bukan jawaban utama')}</div>`;
 }else if(r&&r.kind==='kitab'){const h=r.kitabHit;
  result=`<div id="tj-result"><div class="kasuscard gans"><span class="glabel">Jawaban dari isi kitab lengkap</span>
   <div class="kat">${esc(h.b.title)} · ${esc(h.c.title)}</div>
   <p class="ganswer">${esc(h.excerpt)}</p>
   <p class="small">Kata kunci: ${esc(r.q)}</p>
   <div class="ref"><b>Rujukan:</b><br>${esc(kitabRefText(h))}</div>
   <div class="kasusact"><button onclick="curBook=byId('${h.b.id}');openChapter(${h.i})">Buka Bab Ini</button>
   <button onclick="copyTanya()">Salin Jawaban</button>
   <button onclick="shareTanya()">Bagikan</button></div></div>
   ${tjKitabHtml((r.kitabHits||[]).slice(1),'Rujukan Isi Kitab Lengkap Lainnya')}
   ${tjNearHtml(r.near,'Hasil Terkait · Saran Kasus Terdekat — bukan jawaban utama')}</div>`;
 }else if(r&&r.kind==='kitabjudul'){const b=r.bookHit;
  result=`<div id="tj-result"><div class="kasuscard gans"><span class="glabel">Kitab di koleksi</span>
   <div class="kat">${esc(b.category)} · ${b.chapters.length} bab</div>
   <p class="ganswer"><span class="lbl">${esc(b.title)}</span> — ${esc(b.author)}</p>
   <p>${esc(b.description||'')}</p>
   <p class="small">Kata kunci: ${esc(r.q)}</p>
   <div class="ref"><b>Rujukan:</b><br>${esc(bookRefText(b))}</div>
   <div class="kasusact"><button onclick="openBook('${b.id}')">Buka Kitab Ini</button>
   <button onclick="copyTanya()">Salin</button>
   <button onclick="shareTanya()">Bagikan</button></div></div>
   ${tjKitabHtml(r.kitabHits)}${tjNearHtml(r.near,'Hasil Terkait · Kasus di Koleksi')}</div>`;
 }else if(r&&r.kind==='quiz'){const q=r.quizHit.q;
  result=`<div id="tj-result"><div class="kasuscard gans"><span class="glabel">Jawaban langsung</span>
   <div class="kat">${esc(q[0])} · Bank Pengetahuan</div>
   <p class="ganswer">${esc(q[3][q[4]])}</p>
   <p class="small">Kata kunci: ${esc(r.q)}</p>
   <p><span class="lbl">Penjelasan:</span> ${esc(q[5])}</p>
   ${q[6]?`<div class="ref"><b>Rujukan:</b><br>${esc(refStrLengkap(q[6]))}</div>`:''}
   ${act}</div>
   ${tjKitabHtml(r.kitabHits)}${tjNearHtml(r.near,'Hasil Terkait · Saran Kasus Terdekat — bukan jawaban utama')}</div>`;
 }else if(r){
  result=`<div id="tj-result"><div class="empty"><b>Belum ada jawabannya di koleksi.</b><br>
   Kata kunci &ldquo;${esc(r.q)}&rdquo; belum dibahas dalam ${TJ_DEFS.length} pengertian istilah, ${total} kasus &amp; jawaban,
   isi ${BOOKS.length.toLocaleString('id-ID')} kitab lengkap, dan bank pengetahuan aplikasi ini, jadi aplikasi
   tidak mengarang jawaban agama. Coba kata kunci hukum lain atau contoh kata kunci di bawah.
   <div class="kasusact"><button onclick="copyTanya()">Salin</button>
   <button onclick="shareTanya()">Bagikan</button></div></div>
   ${tjNearHtml(r.near,'Saran Kasus Terdekat — bukan jawaban utama')}</div>`;
 }
 app.innerHTML=header()+`<main><button class="back" onclick="renderMore()">← Lainnya</button>
 <h2>Cari Jawaban per Kata Kunci Hukum</h2>
 <textarea class="tjbox gsearch" id="tj-q" rows="3" aria-label="Kata kunci hukum"
  placeholder="Ketik kata kunci hukum, mis. najis, wudhu, zakat, puasa, shalat, tayamum, haid"
  onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();tjAsk(this.value)}">${esc(tjQ)}</textarea>
 <button class="btn" onclick="tjAsk(document.getElementById('tj-q').value)">Cari Hukum</button>
 ${result}
 <h2 class="sec">Contoh Kata Kunci Hukum · ketuk untuk mencari</h2>
 <div class="kw">${TJ_EXAMPLES.map((x,i)=>`<button type="button" class="qapil" onclick="tjExample(${i})">${esc(x)}</button>`).join('')}</div>
 ${hist.length?`<h2 class="sec">Riwayat Kata Kunci</h2>
  ${hist.map(h=>`<button class="tjhist" onclick="tjAsk(${JSON.stringify(h.q).replace(/"/g,'&quot;')})">
   <span class="st ${h.found?'ok':'no'}">${h.found?'TERJAWAB':'BELUM ADA'}</span>
   <span>${esc(h.q)}${h.cat?`<br><span class="meta">${esc(h.cat)} · ${new Date(h.ts).toLocaleDateString('id-ID',{day:'numeric',month:'short'})}</span>`:''}</span>
   <span class="chev">›</span></button>`).join('')}
  <button class="btn btn2" onclick="LS.set('mahdi_tanya_history',[]);renderTanya()">Hapus Riwayat</button>`
  :'<p class="small">Belum ada riwayat kata kunci. Riwayat tersimpan di HP ini dan ikut cadangan data.</p>'}
 </main>`+nav();window.scrollTo(0,0);}

// --- Kasus & Jawaban: peringkat baru + kutipan isi kitab lengkap ---
let _kasusKitabTimer=null,_kasusKitabQ='';
function renderKasus(){view='kasus';applyTheme();loadKasus();
 const total=loadKasus().kasus.length,list=kasusList();
 const chips=['Semua',...KASUS_CATS].map(c=>
  `<button class="chip ${c===kasusCat?'on':''}" onclick="kasusCat='${esc(c)}';renderKasus()">${esc(c)}</button>`).join('');
 const cardHtml=([k,i])=>`<div class="kasuscard"><div class="kat">${esc(k[0])}</div>
  <p><span class="lbl">Kasus terkait:</span> ${esc(k[1])}</p>
  <p><span class="lbl">Hukumnya:</span> ${esc(k[2])}</p>
  <div class="ref"><b>Rujukan:</b><br>${k[3].map(r=>esc(kasusRefText(r))).join('<br>')}</div>
  <div class="kasusact"><button onclick="copyKasus(${i})">Salin</button>
  <button onclick="shareKasus(${i})">Bagikan</button></div></div>`;
 const cards=list.map(cardHtml).join('');
 const nearest=(!list.length&&kasusQ.trim())?kasusNearest():[];
 app.innerHTML=header()+`<main><button class="back" onclick="renderMore()">← Lainnya</button>
 <h2>Cari Hukum per Kata Kunci</h2>
 <textarea class="kasussearch" rows="2" placeholder="Ketik kata kunci hukum, mis. najis, wudhu, zakat, haid, riba"
  aria-label="Kata kunci hukum" oninput="kasusQ=this.value;renderKasusKeep(this)"
  onkeydown="if(event.key==='Enter'&&!event.shiftKey)event.preventDefault()">${esc(kasusQ)}</textarea>
 <div class="chips">${['najis','wudhu','zakat','puasa','shalat','tayamum','haid']
  .map(w=>`<button class="chip" onclick="kasusQ='${w}';kasusCat='Semua';renderKasus()">${w}</button>`).join('')}</div>
 <div class="chips">${chips}</div>
 <p class="meta">${list.length?list.length+' hukum terkait dari '+total+' contoh kasus':
  '0 hukum persis cocok dari '+total+' contoh kasus · menampilkan hukum terdekat'}</p>
 <div id="kasus-kitab"></div>
 ${cards||('<div class="empty">Belum ada hukum yang persis cocok dengan kata kunci itu.<br>Berikut hukum terdekat di koleksi, atau tampilkan semua kategori.'+
   '<button class="btn" onclick="kasusQ=\'\';kasusCat=\'Semua\';renderKasus()">Tampilkan Semua Hukum</button></div>'+
   '<h2 class="sec">Hukum Terdekat</h2>'+nearest.map(cardHtml).join(''))}
 </main>`+nav();growAll();kasusKitabSearch();}
function kasusKitabSearch(){
 clearTimeout(_kasusKitabTimer);
 const q=kasusQ.trim();_kasusKitabQ=q;
 const el=document.getElementById('kasus-kitab');
 if(!el||q.length<3){if(el)el.innerHTML='';return;}
 el.innerHTML='<p class="meta">Mencari di isi 30 kitab lengkap penjual…</p>';
 _kasusKitabTimer=setTimeout(async()=>{
  let hits=[];try{hits=await tjSearchKitab(q,tjTokens(q),14);}catch(e){}
  const el2=document.getElementById('kasus-kitab');
  if(!el2||view!=='kasus'||_kasusKitabQ!==q)return;
  el2.innerHTML=hits.length?tjKitabHtml(hits.slice(0,5),'Hukum Terkait dari Isi Kitab Lengkap penjual'):'';
 },350);}
function renderKasusKeep(el){const pos=el.selectionStart;renderKasus();
 const n=document.querySelector('.kasussearch');if(n){n.focus();autoGrow(n);
 try{n.setSelectionRange(pos,pos)}catch(e){}}}
// --- Cari isi: judul bab + isi termuat, peringkat berbobot ---
function searchContent(query){const raw=String(query||'').trim();if(!raw)return [];
 const terms=searchTokens(raw);if(!terms.length)return [];
 const out=[];
 BOOKS.forEach(b=>b.chapters.forEach((c,i)=>{
  const titleT=new Set(searchTokens(c.title+' '+b.title+' '+b.category));
  const bodyT=new Set(searchTokens(c.translation||''));
  const hayAr=stripAr(c.arabic||'');
  let score=0,hit=0;
  terms.forEach(t=>{let s=0;
   if(titleT.has(t))s=Math.max(s,5);
   if(bodyT.has(t))s=Math.max(s,2);
   if(/[\u0600-\u06ff]/.test(t)&&hayAr.includes(stripAr(t)))s=Math.max(s,6);
   if(s)hit++;score+=s;});
  if(score)out.push({b,c,i,score,hit});}));
 return out.sort((a,b)=>(b.hit-a.hit)||(b.score-a.score));}
function nearestChapters(query,n){
 const res=searchContent(query).slice(0,n||3);
 if(res.length)return res;
 return [];}

async function deepSearch(){const query=searchQ.trim();if(!query||deepBusy)return;
 deepBusy=true;deepQ=query;deepRes=null;renderSearch();
 let hits=[];try{hits=await tjSearchKitab(query,tjTokens(query),36);}catch(e){}
 deepRes=hits.map(h=>({b:h.b,c:{...h.c,translation:h.excerpt},i:h.i,score:h.score,hit:h.hit}));
 deepBusy=false;if(view==='search')renderSearch();}

// --- Halaman baca scroll ke bawah; posisi disimpan saat render ulang ---
let _readKeepKey='',_readKeepY=0;
function keepReadPos(i){_readKeepKey=(curBook?curBook.id:'')+':'+i;_readKeepY=window.scrollY;}
function restoreReadPos(i){
 if(_readKeepKey===((curBook?curBook.id:'')+':'+i)&&_readKeepY>0){
  const y=_readKeepY;_readKeepKey='';_readKeepY=0;
  requestAnimationFrame(()=>window.scrollTo(0,y));}}

// ===== Muat data =====
applyTheme();
/* Data kitab ditanam langsung (inline): Memuat kitab.json lewat fetch dari file:///android_asset/
   diblokir WebView Android (origin file tidak boleh XHR/fetch berkas lokal lain),
   jadi APK menampilkan 'Gagal memuat data kitab' walau versi web http lulus.
   Sumber data tetap kitab.json; tanam ulang blok ini tiap data kitab berubah. */
BOOKS=[];

// ===== Kitab tambahan unduhan terbuka (MAHDI-KITAB-UNDUHAN) =====
// Sumber terbuka OpenITI (openiti.org), teks kitab klasik domain publik.
// Kitab besar tidak dipaksakan masuk APK; dicatat sebagai daftar unduhan.
try{const _tamb=JSON.parse(document.getElementById('kitab-tambahan').textContent);
 const _ada=new Set(BOOKS.map(b=>b.id));
 _tamb.forEach(b=>{if(!_ada.has(b.id))BOOKS.push(b);});}catch(e){}
const DAFTAR_UNDUHAN=[["Riyadhus Shalihin", "Imam an-Nawawi", "Akhlak & Adab", "Teks Arab lengkap ±1,2 MB (OpenITI, Shamela 0012014)", "https://github.com/OpenITI/0700AH/tree/master/data/0676Nawawi/0676Nawawi.RiyadSalihin"], ["Tafsir Jalalain", "Jalaluddin al-Mahalli & Jalaluddin as-Suyuthi", "Tafsir", "Teks Arab lengkap ±2,0 MB (OpenITI, Shamela 0012876)", "https://github.com/OpenITI/0925AH/tree/master/data/0911Suyuti/0911Suyuti.TafsirJalalayn"], ["Minhaj ath-Thalibin", "Imam an-Nawawi", "Fiqih", "Teks Arab lengkap ±0,7 MB (OpenITI, Shamela 0012096)", "https://github.com/OpenITI/0700AH/tree/master/data/0676Nawawi/0676Nawawi.MinhajTalibin"], ["Anwarut Tanzil (Tafsir al-Baidhawi)", "al-Baidhawi", "Tafsir", "Teks Arab lengkap (OpenITI, repo 0700AH)", "https://github.com/OpenITI/0700AH/tree/master/data/0685NasirDinBaydawi/0685NasirDinBaydawi.AnwarTanzil"], ["Al-Adzkar", "Imam an-Nawawi", "Akhlak & Adab", "Teks Arab lengkap (OpenITI, repo 0700AH)", "https://github.com/OpenITI/0700AH/tree/master/data/0676Nawawi/0676Nawawi.Adhkar"], ["Mughni al-Labib", "Ibnu Hisyam al-Anshari", "Nahwu", "Teks Arab lengkap (OpenITI, repo 0775AH)", "https://github.com/OpenITI/0775AH/tree/master/data/0761JamalDinIbnHisham/0761JamalDinIbnHisham.MughniLabib"]];
function renderUnduhan(){view='unduhan';applyTheme();
 const rows=DAFTAR_UNDUHAN.map(d=>`<div class="kasuscard"><div class="kat">${esc(d[2])}</div>
  <p><span class="lbl">${esc(d[0])}</span> — ${esc(d[1])}</p>
  <p class="meta">${esc(d[3])}. Berkas besar, tidak dimasukkan ke APK agar aplikasi
  tetap ringan; unduh teksnya dari sumber terbuka berikut.</p>
  <div class="kasusact"><a class="btn" style="flex:1;text-align:center;text-decoration:none;background:#15803D;color:#fff;
  display:flex;align-items:center;justify-content:center" href="${esc(d[4])}"
  target="_blank" rel="noopener">⬇ Buka Halaman Unduhan di GitHub</a></div></div>`).join('');
 app.innerHTML=header()+`<main><button class="back" onclick="renderMore()">← Lainnya</button>
 <h2>Daftar Unduhan Kitab</h2>
 <div class="panel"><b>Cara mengunduhnya:</b><br>1. Ketuk tombol hijau di kitab yang dipilih.<br>2. Halaman GitHub terbuka (butuh internet).<br>3. Di sana ketuk berkas teks kitabnya, lalu tombol unduh ⬇ di GitHub.<br><span class="meta">Isinya teks Arab asli kitab besar, belum ada terjemahan dan tidak otomatis masuk ke aplikasi ini. Kitab-kitab ini tidak dimasukkan ke APK agar aplikasi tetap ringan.</span></div>
 ${rows}</main>`+nav();window.scrollTo(0,0);}
try{const _bm=JSON.parse(document.getElementById('kitab-bang-mahdi').textContent);
 const _ada2=new Set(BOOKS.map(b=>b.id));
 _bm.forEach(b=>{if(!_ada2.has(b.id))BOOKS.push(b);});}catch(e){}
watchHarakatDom();
renderHome();scheduleBanner();

;

/* Kalkulator Warisan (Faraid) — rujukan: QS An-Nisa 11,12,176; Matan Ar-Rahbiyah (Imam Ar-Rahbi) bab furudh/ashabah/hijab; Fathul Qarib bab faraid. */
function _gcd(a,b){a=Math.abs(a);b=Math.abs(b);while(b){var t=a%b;a=b;b=t}return a||1}
function _fr(n,d){if(d===undefined)d=1;if(n===0)return[0,1];var g=_gcd(n,d);return[n/g,d/g]}
function _add(a,b){return _fr(a[0]*b[1]+b[0]*a[1],a[1]*b[1])}
function _sub(a,b){return _fr(a[0]*b[1]-b[0]*a[1],a[1]*b[1])}
function _mul(a,b){return _fr(a[0]*b[0],a[1]*b[1])}
function _div(a,b){return _fr(a[0]*b[1],a[1]*b[0])}
function _val(a){return a[0]/a[1]}
function _fmtFr(a){return a[1]===1?String(a[0]):a[0]+'/'+a[1]}
function _rp(n){return 'Rp '+Math.round(n).toLocaleString('id-ID')}
function _num(n){return (+n||0).toLocaleString('id-ID',{maximumFractionDigits:2})}
function fmtRibuan(v){var d=String(v).replace(/[^0-9]/g,'');return d?Number(d).toLocaleString('id-ID'):''}
function _parseNum(v){v=String(v||'').trim();if(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(v))v=v.replace(/\./g,'');v=v.replace(',','.').replace(/[^0-9.]/g,'');return parseFloat(v)||0}
function hitungWarisan(inp){
 var L=inp.jk==='L', istri=L?inp.pasangan:0, suami=L?0:(inp.pasangan>0?1:0);
 var anakL=inp.anakL, anakP=inp.anakP, cucuL=inp.cucuL, cucuP=inp.cucuP;
 var ayah=inp.ayah>0, ibu=inp.ibu>0, kakek=!ayah&&inp.kakek>0, nenek=inp.nenek>0;
 var sdrL=inp.sdrL,sdrP=inp.sdrP, sayahL=inp.sayahL,sayahP=inp.sayahP, sbu=inp.sbu;
 var adaAnak=(anakL+anakP+cucuL+cucuP)>0, adaAnakLaki=(anakL+cucuL)>0;
 var jmlSdr=sdrL+sdrP+sayahL+sayahP+sbu;
 var rows=[]; function add(nama,jml,bagian,ket,jenis){if(jml>0&&_val(bagian)>0)rows.push({nama:nama,jml:jml,bagian:bagian,ket:ket,jenis:jenis||'fardhu'})}
 var terhalang=[];
 /* Pasangan — An-Nisa 12 */
 var bagPasangan=_fr(0);
 if(suami)bagPasangan=adaAnak?_fr(1,4):_fr(1,2);
 if(istri)bagPasangan=adaAnak?_fr(1,8):_fr(1,4);
 if(bagPasangan[0])add(suami?'Suami':'Istri',suami||istri,bagPasangan,adaAnak?'Ada anak: bagian pasangan berkurang (QS An-Nisa 12)':'Tidak ada anak (QS An-Nisa 12)','pasangan');
 /* Ibu — An-Nisa 11; umariyatain */
 var bagIbu=_fr(0);
 if(ibu){
  if(!adaAnak&&jmlSdr<2&&(suami||istri)&&ayah){bagIbu=_mul(_sub(_fr(1),bagPasangan),_fr(1,3));add('Ibu',1,bagIbu,'Kasus Umariyatain: ibu 1/3 dari sisa setelah pasangan (ijtihad Umar bin Khaththab, dibahas dalam kitab faraid)')}
  else{bagIbu=(adaAnak||jmlSdr>=2)?_fr(1,6):_fr(1,3);add('Ibu',1,bagIbu,bagIbu[1]===6?'Ada anak atau saudara 2 orang/lebih: ibu 1/6 (QS An-Nisa 11)':'Tidak ada anak dan saudara kurang dari 2: ibu 1/3 (QS An-Nisa 11)')}
 }
 /* Nenek 1/6 bila ibu tidak ada; nenek dari ayah terhalang ayah (disederhanakan: input nenek dianggap nenek ibu bila ayah ada) */
 if(nenek&&!ibu)add('Nenek',inp.nenek,_fr(1,6),'Nenek 1/6 bila ibu tidak ada (hadits & Ar-Rahbiyah bab furudh)');
 if(nenek&&ibu)terhalang.push('Nenek terhalang oleh ibu');
 /* Anak perempuan / cucu perempuan tanpa anak laki-laki — An-Nisa 11 */
 var ashabah=null; /* {nama,jml,bobot:[..],ket} bobot per orang */
 if(anakL>0){ashabah={nama:'Anak',ket:'Anak laki-laki ashabah; anak perempuan bersama anak laki-laki mendapat separuh bagian anak laki-laki (QS An-Nisa 11: laki-laki = 2 bagian perempuan)',orang:[]};
  for(var i=0;i<anakL;i++)ashabah.orang.push({nama:'Anak laki-laki',bobot:2});
  for(var i=0;i<anakP;i++)ashabah.orang.push({nama:'Anak perempuan',bobot:1});
  if(cucuL+cucuP>0)terhalang.push('Cucu terhalang oleh anak laki-laki');
 }else if(anakP>0){
  add('Anak perempuan',anakP,anakP===1?_fr(1,2):_fr(2,3),anakP===1?'Satu anak perempuan: 1/2 (QS An-Nisa 11)':'Dua anak perempuan/lebih: 2/3 bersama (QS An-Nisa 11)');
  if(cucuL>0){ashabah={nama:'Cucu',ket:'Cucu laki-laki ashabah; cucu perempuan bersamanya separuh bagian cucu laki-laki',orang:[]};
   for(var i=0;i<cucuL;i++)ashabah.orang.push({nama:'Cucu laki-laki',bobot:2});
   for(var i=0;i<cucuP;i++)ashabah.orang.push({nama:'Cucu perempuan',bobot:1});}
  else if(cucuP>0&&anakP===1)add('Cucu perempuan',cucuP,_fr(1,6),'Penyempurna 2/3 (takmilah): satu anak perempuan 1/2 + cucu perempuan 1/6');
  else if(cucuP>0)terhalang.push('Cucu perempuan terhalang oleh 2 anak perempuan/lebih');
 }else if(cucuL>0){ashabah={nama:'Cucu',ket:'Cucu laki-laki (dari anak laki-laki) ashabah pengganti anak laki-laki',orang:[]};
  for(var i=0;i<cucuL;i++)ashabah.orang.push({nama:'Cucu laki-laki',bobot:2});
  for(var i=0;i<cucuP;i++)ashabah.orang.push({nama:'Cucu perempuan',bobot:1});
 }else if(cucuP>0){add('Cucu perempuan',cucuP,cucuP===1?_fr(1,2):_fr(2,3),'Cucu perempuan menggantikan kedudukan anak perempuan bila tidak ada anak');}
 /* Ayah/kakek — An-Nisa 11 */
 var ayahAshabah=false;
 if(ayah||kakek){
  var nm=ayah?'Ayah':'Kakek';
  if(adaAnakLaki)add(nm,1,_fr(1,6),nm+' 1/6 karena ada anak/cucu laki-laki (QS An-Nisa 11)');
  else if(adaAnak){add(nm,1,_fr(1,6),nm+' 1/6 + sisa sebagai ashabah karena hanya ada anak/cucu perempuan');ayahAshabah=true;}
  else ayahAshabah=true;
 }
 /* Saudara seibu — An-Nisa 12 */
 if(sbu>0){
  if(adaAnak||ayah||kakek)terhalang.push('Saudara seibu terhalang oleh anak/ayah/kakek');
  else add('Saudara seibu',sbu,sbu===1?_fr(1,6):_fr(1,3),sbu===1?'Satu saudara seibu: 1/6 (QS An-Nisa 12)':'Dua saudara seibu/lebih: 1/3 dibagi rata laki-laki perempuan (QS An-Nisa 12)');
 }
 /* Saudara kandung & seayah — An-Nisa 176 */
 var sdrTerhalang=adaAnakLaki||ayah;
 if((sdrL+sdrP)>0&&sdrTerhalang)terhalang.push('Saudara kandung terhalang oleh anak laki-laki/ayah');
 if(!ashabah&&!ayahAshabah&&!sdrTerhalang){
  if(sdrL>0){ashabah={nama:'Saudara kandung',ket:'Saudara kandung laki-laki ashabah; saudara perempuan bersamanya separuh bagiannya (QS An-Nisa 176)',orang:[]};
   for(var i=0;i<sdrL;i++)ashabah.orang.push({nama:'Saudara kandung laki-laki',bobot:2});
   for(var i=0;i<sdrP;i++)ashabah.orang.push({nama:'Saudara kandung perempuan',bobot:1});
   if(sayahL+sayahP>0)terhalang.push('Saudara seayah terhalang oleh saudara kandung laki-laki');
  }else if(sdrP>0){
   if(adaAnak){ashabah={nama:'Saudara kandung perempuan',ket:'Saudara perempuan menjadi ashabah bersama anak perempuan (ashabah ma\u2019al ghair, Ar-Rahbiyah)',orang:[]};
    for(var i=0;i<sdrP;i++)ashabah.orang.push({nama:'Saudara kandung perempuan',bobot:1});}
   else add('Saudara kandung perempuan',sdrP,sdrP===1?_fr(1,2):_fr(2,3),sdrP===1?'Satu saudara kandung perempuan: 1/2 (QS An-Nisa 176)':'Dua saudara kandung perempuan/lebih: 2/3 bersama (QS An-Nisa 176)');
   /* saudara seayah perempuan penyempurna */
   if(!adaAnak&&sayahL===0&&sayahP>0&&sdrP===1)add('Saudara seayah perempuan',sayahP,_fr(1,6),'Penyempurna 2/3 bersama satu saudara kandung perempuan');
   else if(sayahL+sayahP>0&&sdrP>=2)terhalang.push('Saudara seayah terhalang oleh 2 saudara kandung perempuan/lebih');
  }
 }
 if(!ashabah&&!ayahAshabah&&!sdrTerhalang&&sdrL===0&&!(sdrP>0&&adaAnak)){
  if(sayahL>0&&(sdrP===0)){ashabah={nama:'Saudara seayah',ket:'Saudara seayah laki-laki ashabah; saudara seayah perempuan bersamanya separuh bagiannya',orang:[]};
   for(var i=0;i<sayahL;i++)ashabah.orang.push({nama:'Saudara seayah laki-laki',bobot:2});
   for(var i=0;i<sayahP;i++)ashabah.orang.push({nama:'Saudara seayah perempuan',bobot:1});}
  else if(sayahP>0&&sdrP===0){
   if(adaAnak){ashabah={nama:'Saudara seayah perempuan',ket:'Saudara seayah perempuan ashabah bersama anak perempuan',orang:[]};
    for(var i=0;i<sayahP;i++)ashabah.orang.push({nama:'Saudara seayah perempuan',bobot:1});}
   else add('Saudara seayah perempuan',sayahP,sayahP===1?_fr(1,2):_fr(2,3),'Saudara seayah perempuan menggantikan kedudukan saudara kandung perempuan bila tidak ada');
  }
 }
 if(kakek&&(sdrL+sdrP+sayahL+sayahP)>0&&!ayah)terhalang.push('Catatan: pertemuan kakek dengan saudara (muqasamah) adalah bab rumit dalam faraid; hasil di sini memakai pendapat kakek seperti ayah (pendapat Abu Bakar & jumhur Hanafiyah; Syafi\u2019iyah memakai muqasamah) — konsultasikan ke ulama');
 var totalFarud=rows.reduce(function(a,r){return _add(a,r.bagian)},_fr(0));
 var sisa=_sub(_fr(1),totalFarud), catatan=[];
 if(_val(sisa)<0){ /* Aul */
  catatan.push('Terjadi \u2019aul: jumlah bagian fardhu melebihi harta, semua bagian dikurangi sebanding (Ar-Rahbiyah bab \u2019aul).');
  rows.forEach(function(r){r.bagian=_div(r.bagian,totalFarud)});
  sisa=_fr(0); ashabah=null; ayahAshabah=false;
 }
 if(ayahAshabah&&_val(sisa)>0){add(ayah?'Ayah':'Kakek',1,sisa,(ayah?'Ayah':'Kakek')+' mengambil sisa sebagai ashabah','ashabah');sisa=_fr(0)}
 else if(ashabah&&_val(sisa)>0){
  var totBobot=ashabah.orang.reduce(function(a,o){return a+o.bobot},0);
  var grup={};
  ashabah.orang.forEach(function(o){grup[o.nama]=grup[o.nama]||{jml:0,bobot:o.bobot};grup[o.nama].jml++});
  Object.keys(grup).forEach(function(nm){var g=grup[nm];
   add(nm,g.jml,_mul(sisa,_fr(g.bobot*g.jml,totBobot)),ashabah.ket,'ashabah')});
  sisa=_fr(0);
 }else if(_val(sisa)>0){ /* Radd, pasangan tidak ikut */
  var nonPas=rows.filter(function(r){return r.jenis!=='pasangan'});
  var totNon=nonPas.reduce(function(a,r){return _add(a,r.bagian)},_fr(0));
  if(nonPas.length&&_val(totNon)>0){catatan.push('Terjadi radd: sisa dikembalikan sebanding kepada ahli waris fardhu selain suami/istri (pendapat jumhur selain Malikiyah; Ar-Rahbiyah bab radd).');
   nonPas.forEach(function(r){r.bagian=_add(r.bagian,_mul(sisa,_div(r.bagian,totNon)))});
   sisa=_fr(0);
  }else catatan.push('Ada sisa harta tanpa ahli waris penerima; menurut jumhur diserahkan ke baitul mal/kemaslahatan umum — konsultasikan ke ulama.');
 }
 return {rows:rows,terhalang:terhalang,catatan:catatan,sisa:sisa};
}
function renderWarisan(){
 view='warisan';applyTheme();
 var f=function(id,label,ph){var rp=label.indexOf('(Rp')>=0;return '<label class="lab">'+label+'</label><input id="'+id+'" type="'+(rp?'text':'number')+'" min="0" inputmode="numeric" '+(rp?'oninput="this.value=fmtRibuan(this.value)" ':'')+'placeholder="'+(ph||'0')+'" style="width:100%;padding:12px;border-radius:12px;border:1px solid #8884;font-size:17px;margin-bottom:8px">'};
 app.innerHTML=header()+'<main><button class="back" onclick="renderMore()">\u2190 Lainnya</button>'
 +'<h2>\u2696\ufe0f Kalkulator Warisan Islam (Faraid)</h2>'
 +'<div class="panel"><p>Isi kolom di bawah, aplikasi menghitung otomatis bagian tiap ahli waris: pecahan, persen, dan rupiah. Urutan syariat: biaya jenazah &rarr; hutang &rarr; wasiat (maksimal 1/3) &rarr; warisan.</p>'
 +'<label class="lab">Mayit</label><select id="w-jk" style="width:100%;padding:12px;border-radius:12px;font-size:17px;margin-bottom:8px"><option value="L">Laki-laki</option><option value="P">Perempuan</option></select>'
 +f('w-harta','Total harta peninggalan (Rp)','Contoh: 240.000.000')
 +f('w-hutang','Hutang & biaya jenazah (Rp)')
 +f('w-wasiat','Wasiat untuk bukan ahli waris (Rp, maks 1/3 sisa)')
 +f('w-pasangan','Jumlah istri (mayit laki-laki) / suami 0-1 (mayit perempuan)')
 +f('w-anakL','Anak laki-laki')+f('w-anakP','Anak perempuan')
 +f('w-cucuL','Cucu laki-laki dari anak laki-laki')+f('w-cucuP','Cucu perempuan dari anak laki-laki')
 +f('w-ayah','Ayah masih hidup? (1/0)')+f('w-ibu','Ibu masih hidup? (1/0)')
 +f('w-kakek','Kakek dari ayah (1/0)')+f('w-nenek','Nenek (jumlah)')
 +f('w-sdrL','Saudara kandung laki-laki')+f('w-sdrP','Saudara kandung perempuan')
 +f('w-sayahL','Saudara seayah laki-laki')+f('w-sayahP','Saudara seayah perempuan')
 +f('w-sbu','Saudara seibu (laki-laki + perempuan)')
 +'<button class="btn" style="width:100%;font-size:18px" onclick="prosesWarisan()">Hitung Warisan</button>'
 +'<button class="btn btn2" style="width:100%" onclick="contohWarisan()">Contoh: mayit laki-laki, 1 istri, 3 anak laki-laki</button>'
 +'<div id="w-hasil"></div></div>'
 +'<div class="panel"><h3>Pengertian & Perbedaan: Warisan, Wasiat, Hibah</h3>'
 +'<p><b>Warisan (faraid/mirats)</b> adalah perpindahan harta orang yang meninggal kepada ahli waris yang masih hidup, dengan bagian yang sudah ditetapkan Allah dalam QS An-Nisa ayat 11, 12, dan 176. Berlaku setelah kematian, tidak boleh diubah oleh ahli waris, dan didahului pelunasan hutang serta wasiat.</p>'
 +'<p><b>Wasiat</b> adalah pesan pemberian harta yang berlaku setelah pewasiat meninggal, maksimal 1/3 dari harta bersih, dan tidak boleh untuk ahli waris kecuali diridhai ahli waris lain (hadits: \u201cTidak ada wasiat untuk ahli waris\u201d, HR Abu Dawud & Tirmidzi; batas 1/3 dari hadits Sa\u2019ad bin Abi Waqqash, HR Bukhari-Muslim).</p>'
 +'<p><b>Hibah</b> adalah pemberian harta secara sukarela saat pemberi masih hidup dan sehat, langsung berpindah milik ketika diterima. Hibah bukan warisan; orang tua yang menghibahkan kepada anak dianjurkan berlaku adil kepada semua anak (hadits Nu\u2019man bin Basyir, HR Bukhari-Muslim).</p>'
 +'<table style="width:100%;border-collapse:collapse;font-size:15px"><tr><th style="text-align:left;padding:6px;border-bottom:1px solid #8886">Aspek</th><th style="text-align:left;padding:6px;border-bottom:1px solid #8886">Warisan</th><th style="text-align:left;padding:6px;border-bottom:1px solid #8886">Wasiat</th><th style="text-align:left;padding:6px;border-bottom:1px solid #8886">Hibah</th></tr>'
 +'<tr><td style="padding:6px">Waktu berlaku</td><td style="padding:6px">Setelah meninggal</td><td style="padding:6px">Setelah meninggal</td><td style="padding:6px">Saat masih hidup</td></tr>'
 +'<tr><td style="padding:6px">Batas</td><td style="padding:6px">Sesuai faraid</td><td style="padding:6px">Maks 1/3</td><td style="padding:6px">Tidak dibatasi, wajib adil ke anak</td></tr>'
 +'<tr><td style="padding:6px">Penerima</td><td style="padding:6px">Ahli waris</td><td style="padding:6px">Bukan ahli waris</td><td style="padding:6px">Siapa saja</td></tr></table></div>'
 +'<div class="panel"><h3>Rujukan</h3><p>Al-Qur\u2019an QS An-Nisa ayat 11 (anak, orang tua), ayat 12 (suami/istri, saudara seibu), ayat 176 (kalalah/saudara kandung & seayah); Matan Ar-Rahbiyah karya Imam Muhammad bin Ali Ar-Rahbi (kitab faraid Syafi\u2019iyah: furudh, ashabah, hijab, \u2019aul, radd); Fathul Qarib karya Syekh Muhammad bin Qasim Al-Ghazi, bab faraid & wasiat. Kalkulator ini alat bantu hitung, bukan fatwa. Kasus rumit (kakek bersama saudara, ahli waris hilang, beda agama, pembunuhan, anak angkat, harta bersama/gono-gini) wajib dikonsultasikan ke ulama/ahli faraid dan KUA/Pengadilan Agama.</p></div>'
 +'</main>'+nav();window.scrollTo(0,0);
}
function _wNum(id){var e=document.getElementById(id);return Math.max(0,_parseNum(e&&e.value))}
function contohWarisan(){document.getElementById('w-jk').value='L';document.getElementById('w-harta').value='240.000.000';document.getElementById('w-pasangan').value=1;document.getElementById('w-anakL').value=3;prosesWarisan()}
function prosesWarisan(){
 var harta=_wNum('w-harta'),hutang=_wNum('w-hutang'),wasiat=_wNum('w-wasiat');
 var bersih=Math.max(0,harta-hutang), maksWasiat=bersih/3, wasiatSah=Math.min(wasiat,maksWasiat);
 var dibagi=Math.max(0,bersih-wasiatSah);
 var inp={jk:document.getElementById('w-jk').value,pasangan:_wNum('w-pasangan'),anakL:_wNum('w-anakL'),anakP:_wNum('w-anakP'),cucuL:_wNum('w-cucuL'),cucuP:_wNum('w-cucuP'),ayah:_wNum('w-ayah'),ibu:_wNum('w-ibu'),kakek:_wNum('w-kakek'),nenek:_wNum('w-nenek'),sdrL:_wNum('w-sdrL'),sdrP:_wNum('w-sdrP'),sayahL:_wNum('w-sayahL'),sayahP:_wNum('w-sayahP'),sbu:_wNum('w-sbu')};
 var h=hitungWarisan(inp);
 var html='<h3>Hasil Pembagian</h3><p>Harta '+_rp(harta)+' &minus; hutang/jenazah '+_rp(hutang)+' = '+_rp(bersih)+'. Wasiat sah '+_rp(wasiatSah)+(wasiat>maksWasiat?' (wasiat melebihi 1/3, dipotong menjadi 1/3 = '+_rp(maksWasiat)+')':'')+'. <b>Harta yang dibagi waris: '+_rp(dibagi)+'</b></p>';
 if(!h.rows.length)html+='<p>Belum ada ahli waris yang diisi.</p>';
 else{
  html+='<table style="width:100%;border-collapse:collapse;font-size:15px"><tr><th style="text-align:left;padding:6px;border-bottom:1px solid #8886">Ahli waris</th><th style="padding:6px;border-bottom:1px solid #8886">Bagian</th><th style="padding:6px;border-bottom:1px solid #8886">%</th><th style="text-align:right;padding:6px;border-bottom:1px solid #8886">Rupiah</th></tr>';
  h.rows.forEach(function(r){var per=_div(r.bagian,_fr(r.jml));
   html+='<tr><td style="padding:6px"><b>'+r.nama+'</b>'+(r.jml>1?' ('+r.jml+' orang, tiap orang '+_fmtFr(per)+' = '+_rp(_val(per)*dibagi)+')':'')+'<br><span class="meta">'+r.ket+'</span></td><td style="padding:6px;text-align:center">'+_fmtFr(r.bagian)+'</td><td style="padding:6px;text-align:center">'+(_val(r.bagian)*100).toFixed(2).replace('.',',')+'%</td><td style="padding:6px;text-align:right">'+_rp(_val(r.bagian)*dibagi)+'</td></tr>'});
  html+='</table>';
 }
 h.terhalang.forEach(function(t){html+='<p class="meta">\u26a0\ufe0f '+t+'</p>'});
 h.catatan.forEach(function(t){html+='<p class="meta">\u2139\ufe0f '+t+'</p>'});
 html+='<p class="meta">Rujukan: QS An-Nisa 11, 12, 176; Matan Ar-Rahbiyah; Fathul Qarib bab faraid. Alat bantu hitung, bukan fatwa — kasus rumit konsultasikan ke ulama/ahli faraid.</p>';
 document.getElementById('w-hasil').innerHTML=html;
}

;

(function(){var bar=document.createElement('div');bar.id='ks-progress';document.body.appendChild(bar);
addEventListener('scroll',function(){var h=document.documentElement;var max=h.scrollHeight-h.clientHeight;bar.style.width=(max>0?(h.scrollTop/max*100):0)+'%'},{passive:true});
var b=document.createElement('button');b.id='ks-theme';b.textContent='🌙';b.title='Mode gelap / terang';
b.onclick=function(){try{var cur=localStorage.getItem('mahdi_theme');var dark=cur&&cur.indexOf('dark')>-1;var next=dark?'light':'dark';localStorage.setItem('mahdi_theme',JSON.stringify(next));if(typeof theme!=='undefined')theme=next;if(typeof applyTheme==='function')applyTheme();b.textContent=dark?'🌙':'☀️';}catch(e){}};
document.body.appendChild(b);
new MutationObserver(function(){document.querySelectorAll('main .card,main .panel,main .bookcard').forEach(function(el,i){if(!el.dataset.ks){el.dataset.ks=1;el.classList.add('ks-reveal');el.style.animationDelay=Math.min(i*35,350)+'ms'}})}).observe(document.body,{childList:true,subtree:true});
})();

;

const KS_VERSION_CODE=59,KS_VERSION_NAME='1.18.37';
function header(){try{if(typeof view!=='undefined'&&view!=='nahwu')document.body.classList.remove('ks-hide-fab');}catch(e){}return `<header><div class="logo"><svg width="46" height="46" viewBox="0 0 48 48"><path d="M24 13c-3.2-2.6-7.4-3.8-12-3.6v25c4.6-.2 8.8 1 12 3.6 3.2-2.6 7.4-3.8 12-3.6v-25c-4.6-.2-8.8 1-12 3.6z" fill="#F7EFD2"/><path d="M24 13v25" stroke="#0B5D46" stroke-width="2.4"/></svg><div><h1>KITAB <span>SANTRI</span></h1><div class="sub">Belajar • Mengaji • Mengamalkan</div></div>
<div class="hicons"><button aria-label="Mode gelap terang" onclick="theme=theme==='dark'?'light':'dark';LS.set('mahdi_theme',theme);applyTheme();renderHome()">☾</button>
<button aria-label="Cek update" onclick="cekUpdate(true)">🔔<span class="dot"></span></button></div></div></header>`}
function goPerpustakaan(){renderHome();const b=document.getElementById('nav-perpustakaan');if(b){document.querySelectorAll('nav button').forEach(x=>x.classList.remove('on'));b.classList.add('on');}setTimeout(()=>{const e=document.getElementById('katalog');if(e)e.scrollIntoView({behavior:'smooth',block:'start'});const b2=document.getElementById('nav-perpustakaan');if(b2){document.querySelectorAll('nav button').forEach(x=>x.classList.remove('on'));b2.classList.add('on');}},80);}
function nav(){return `<nav>
<button class="${view==='home'?'on':''}" onclick="renderHome();window.scrollTo(0,0)"><span class="ic">⌂</span>Beranda</button>
<button id="nav-perpustakaan" onclick="goPerpustakaan()"><span class="ic">▦</span>Perpustakaan</button>
<button class="${['search','qa'].includes(view)?'on':''}" onclick="renderSearch()"><span class="ic">⌕</span>Pencarian</button>
<button class="${view==='bm'?'on':''}" onclick="renderBookmarks()"><span class="ic">🔖</span>Favorit</button>
<button class="${['more','notes','qiraah','tajwid'].includes(view)?'on':''}" onclick="renderMore()"><span class="ic">👤</span>Profil</button></nav>`}
const _renderHomeV1=renderHome;
renderHome=function(){_renderHomeV1();
 const main=document.querySelector('main');if(!main||document.getElementById('v2home'))return;
 const day=Math.floor(Date.now()/86400000);const pick=BOOKS[day%BOOKS.length];
 const cats=[['Semua','📖','Semua'],['Fiqih','🕌','Fiqih'],["Al-Qur'an",'📗','Tafsir'],['Nahwu','ن','Nahwu'],['Akhlak','💚','Akhlak & Adab'],['Tarikh','⭐','__tarikh']];
 const div=document.createElement('div');div.id='v2home';
 div.innerHTML=`<div class="hsearch"><span>⌕</span><input placeholder="Cari kitab, bab, atau halaman..." value="${esc(q)}" onchange="q=this.value;renderHome()"></div>
 ${pick?`<div class="banner"><small>KITAB PILIHAN HARI INI</small><h3>${esc(pick.title)}</h3><p>${esc(pick.category)} • ${esc(pick.author)}</p><button onclick="openBook('${pick.id}')">Baca Sekarang ›</button></div>`:''}
 <h2 class="sec">Kitab Populer</h2><div class="poprow">${[...BOOKS.filter(b=>['safinatun-najah-terjemahan','matan-abu-syuja-terjemahan'].includes(b.id)),...BOOKS].filter((b,i,a)=>a.indexOf(b)===i).slice(0,8).map(bookCard).join('')}</div>`;
 const hero=main.querySelector('.hero');main.insertBefore(div,hero?hero.nextSibling:main.firstChild);
 const cont=main.querySelector('.continue');if(cont){const hd=document.createElement('h2');hd.className='sec';hd.textContent='Lanjutkan Membaca';cont.parentNode.insertBefore(hd,cont)}
};
function tampilPopupUpdate(v){if(document.getElementById('updwrap'))return;
 const w=document.createElement('div');w.id='updwrap';
 w.innerHTML=`<div id="updbox"><div style="font-size:44px">⬆️</div><h3>Versi baru tersedia</h3>
 <p>KITAB SANTRI ${esc(v.versionName||'')} sudah rilis.${v.catatan?' '+esc(v.catatan):''}<br>Ketuk Update untuk download versi terbaru.</p>
 <span class="updbadge">⬆ v${esc(v.versionName||'')}</span>
 <div class="row"><button id="updlater">Nanti</button><button id="updnow">⬇ Update Sekarang</button></div></div>`;
 document.body.appendChild(w);
 w.querySelector('#updlater').onclick=()=>{LS.set('ks_upd_dismiss',new Date().toISOString().slice(0,10)+':'+v.versionCode);w.remove()};
 w.querySelector('#updnow').onclick=()=>{const u='https://sewanapp-store.pages.dev/unduh/kitab-santri.apk';try{if(window.KitabSantriAndroid&&KitabSantriAndroid.openUrl){KitabSantriAndroid.openUrl(u);return;}}catch(e){}try{if(window.KitabSantriAndroid&&KitabSantriAndroid.shareText){KitabSantriAndroid.shareText('Update KITAB SANTRI','Download update KITAB SANTRI: '+u);return;}}catch(e){}const a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener';document.body.appendChild(a);a.click();a.remove();toast('Membuka tautan unduhan…');};
}
async function cekUpdate(manual){try{
 const r=await fetch('https://sewanapp-store.pages.dev/kitab-santri/versi.json?t='+Date.now(),{cache:'no-store'});
 const v=await r.json();
 const _vc=(window.KitabSantriAndroid&&KitabSantriAndroid.appVersionCode)?KitabSantriAndroid.appVersionCode():KS_VERSION_CODE;
 if(v.versionCode>_vc){
   if(manual||LS.get('ks_upd_dismiss','')!==new Date().toISOString().slice(0,10)+':'+v.versionCode)tampilPopupUpdate(v);
 }else{const w=document.getElementById('updwrap');if(w)w.remove();if(manual)toast('Sudah versi terbaru '+KS_VERSION_NAME)}
}catch(e){if(manual)toast('Tidak bisa cek update, periksa internet')}}
setTimeout(()=>cekUpdate(false),2500);
async function catatInstallAnonim(){try{
 if(LS.get('ks_install_tercatat',false))return;
 let id='';
 try{id=(window.KitabSantriAndroid&&KitabSantriAndroid.deviceId)?KitabSantriAndroid.deviceId():''}catch(e){}
 if(!id){id=LS.get('ks_device_anon','');if(!id){id='ks-'+Math.random().toString(36).slice(2)+Date.now().toString(36);LS.set('ks_device_anon',id)}}
 const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('kitab-santri:'+id));
 const hash=[...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
 const r=await fetch('https://wfpmlamhoucbtmdcqdmq.supabase.co/rest/v1/install_kitab_santri',{
  method:'POST',headers:{'apikey':'sb_publishable_dlhim7b5ferdNEhGXx0wXQ_ox1nH5N1','Authorization':'Bearer sb_publishable_dlhim7b5ferdNEhGXx0wXQ_ox1nH5N1','Content-Type':'application/json','Prefer':'return=minimal'},
  body:JSON.stringify({perangkat_hash:hash,versi:KS_VERSION_NAME})});
 if(r.ok||r.status===201||r.status===409)LS.set('ks_install_tercatat',true);
}catch(e){}}
setTimeout(catatInstallAnonim,4000);
if(typeof view!=='undefined'&&view==='home')renderHome();

;

/* Kalkulator Zakat — rujukan: QS At-Taubah 60 & 103, QS Al-Baqarah 267; hadits nisab emas/perak & pertanian (HR Bukhari), zakat fitrah (HR Bukhari-Muslim); Fathul Qarib dan Kifayatul Akhyar bab zakat; Minhajut Thalibin bab zakat. */
function hitungZakat(inp){
 var hargaEmas=inp.hargaEmas||0, nisabEmas=85*hargaEmas;
 var nilaiEmas=(inp.emas||0)*hargaEmas;
 var nilaiPerak=(inp.perak||0)*(inp.hargaPerak||0);
 var hartaUang=(inp.uang||0)+nilaiEmas+nilaiPerak;
 var dagang=Math.max(0,(inp.stok||0)+(inp.piutang||0)-(inp.hutangDagang||0));
 var totalMal=hartaUang+dagang;
 var wajibMal=hargaEmas>0&&totalMal>=nisabEmas&&inp.haul;
 var zakatMal=wajibMal?totalMal*0.025:0;
 var fitrahKg=(inp.jiwa||0)*(inp.kgFitrah||2.5);
 var fitrahRp=fitrahKg*(inp.hargaBeras||0);
 var tarifTani=inp.irigasi==='hujan'?0.10:(inp.irigasi==='campuran'?0.075:0.05);
 var nisabTani=inp.jenisTani==='beras'?520:653;
 var wajibTani=(inp.hasilTani||0)>=nisabTani;
 var zakatTaniKg=wajibTani?(inp.hasilTani||0)*tarifTani:0;
 var nisabProfesiBulan=nisabEmas/12;
 var wajibProfesi=hargaEmas>0&&(inp.penghasilan||0)>=nisabProfesiBulan;
 var zakatProfesi=wajibProfesi?(inp.penghasilan||0)*0.025:0;
 return {nisabEmas:nisabEmas,nilaiEmas:nilaiEmas,nilaiPerak:nilaiPerak,dagang:dagang,totalMal:totalMal,
  wajibMal:wajibMal,zakatMal:zakatMal,fitrahKg:fitrahKg,fitrahRp:fitrahRp,
  tarifTani:tarifTani,nisabTani:nisabTani,wajibTani:wajibTani,zakatTaniKg:zakatTaniKg,
  nisabProfesiBulan:nisabProfesiBulan,wajibProfesi:wajibProfesi,zakatProfesi:zakatProfesi};
}
function renderZakat(){
 view='zakat';applyTheme();
 var f=function(id,label,ph){var rp=label.indexOf('(Rp')>=0;return '<label class="lab">'+label+'</label><input id="'+id+'" type="'+(rp?'text':'number')+'" min="0" inputmode="numeric" '+(rp?'oninput="this.value=fmtRibuan(this.value)" ':'')+'placeholder="'+(ph||'0')+'" style="width:100%;padding:12px;border-radius:12px;border:1px solid #8884;font-size:17px;margin-bottom:8px">'};
 app.innerHTML=header()+'<main><button class="back" onclick="renderMore()">\u2190 Lainnya</button>'
 +'<h2>🌙 Kalkulator Zakat</h2>'
 +'<div class="panel"><h3>1. Zakat Mal (harta)</h3>'
 +'<p>Nisab zakat mal = 85 gram emas. Wajib zakat 2,5% bila harta mencapai nisab dan sudah dimiliki satu tahun hijriah (haul), selain hasil pertanian dan zakat fitrah yang tidak menunggu haul.</p>'
 +f('z-hargaemas','Harga emas hari ini per gram (Rp)','Contoh: 1.400.000')
 +f('z-emas','Emas yang dimiliki (gram)')
 +f('z-hargaperak','Harga perak per gram (Rp, bila punya perak)')
 +f('z-perak','Perak yang dimiliki (gram)')
 +f('z-uang','Uang tunai + tabungan + deposito (Rp)')
 +f('z-stok','Nilai stok barang dagangan (Rp)')
 +f('z-piutang','Piutang dagang yang lancar/diharapkan kembali (Rp)')
 +f('z-hutangdagang','Hutang dagang yang jatuh tempo (Rp, pengurang)')
 +'<label class="lab">Sudah haul (dimiliki 1 tahun hijriah)?</label><select id="z-haul" style="width:100%;padding:12px;border-radius:12px;font-size:17px;margin-bottom:8px"><option value="1">Ya, sudah haul</option><option value="0">Belum haul</option></select>'
 +'<h3>2. Zakat Fitrah</h3><p>Wajib atas setiap muslim yang mempunyai kelebihan makanan pada malam dan hari Idul Fitri, untuk dirinya dan orang yang ditanggung nafkahnya. Ukurannya 1 sha\u2019 makanan pokok; di Indonesia umumnya ditakar 2,5 kg beras per jiwa.</p>'
 +f('z-jiwa','Jumlah jiwa yang ditanggung')
 +f('z-kgfitrah','Takaran per jiwa (kg)','2,5')
 +f('z-hargaberas','Harga beras per kg (Rp)')
 +'<h3>3. Zakat Pertanian</h3><p>Nisab 5 wasaq: sekitar 653 kg gabah kering atau 520 kg beras. Tarif 10% bila diairi hujan/sungai tanpa biaya besar, 5% bila dengan irigasi berbayar, 7,5% bila campuran.</p>'
 +'<label class="lab">Hasil panen berupa</label><select id="z-jenistani" style="width:100%;padding:12px;border-radius:12px;font-size:17px;margin-bottom:8px"><option value="gabah">Gabah (nisab 653 kg)</option><option value="beras">Beras (nisab 520 kg)</option></select>'
 +f('z-hasiltani','Hasil panen (kg)')
 +'<label class="lab">Pengairan</label><select id="z-irigasi" style="width:100%;padding:12px;border-radius:12px;font-size:17px;margin-bottom:8px"><option value="hujan">Hujan/sungai tanpa biaya besar (10%)</option><option value="irigasi">Irigasi berbayar (5%)</option><option value="campuran">Campuran (7,5%)</option></select>'
 +'<h3>4. Zakat Penghasilan (profesi)</h3><p>Menurut pendapat ulama kontemporer (di antaranya Syekh Yusuf Al-Qaradhawi dalam Fiqhuz Zakat), gaji/penghasilan dizakati 2,5% bila mencapai nisab 85 gram emas dalam setahun, boleh dicicil bulanan. Ini pendapat ijtihadi; mazhab Syafi\u2019i klasik memasukkan uang gaji ke zakat mal setelah haul.</p>'
 +f('z-penghasilan','Penghasilan bersih per bulan (Rp)')
 +'<button class="btn" style="width:100%;font-size:18px" onclick="prosesZakat()">Hitung Zakat</button>'
 +'<button class="btn btn2" style="width:100%" onclick="contohZakat()">Contoh isian</button>'
 +'<div id="z-hasil"></div></div>'
 +'<div class="panel"><h3>Pengertian Zakat</h3>'
 +'<p><b>Zakat</b> secara bahasa berarti suci, tumbuh, dan berkah. Secara syariat, zakat adalah harta tertentu yang wajib dikeluarkan oleh muslim yang memenuhi syarat, untuk diberikan kepada golongan yang berhak menerimanya (mustahik), dengan niat karena Allah. Zakat adalah rukun Islam ketiga. Allah berfirman: \u201cAmbillah zakat dari sebagian harta mereka, dengan zakat itu kamu membersihkan dan mensucikan mereka\u201d (QS At-Taubah ayat 103).</p>'
 +'<p>Syarat wajib zakat mal: muslim, merdeka, milik sempurna, mencapai nisab (batas minimal), dan haul (satu tahun hijriah) untuk emas, perak, uang, dan barang dagangan. Hasil pertanian dan zakat fitrah tidak menunggu haul.</p>'
 +'<p>Penerima zakat hanya 8 golongan (QS At-Taubah ayat 60): fakir, miskin, amil zakat, mualaf, untuk memerdekakan budak (riqab), orang berutang (gharim), fi sabilillah, dan ibnu sabil (musafir kehabisan bekal). Zakat tidak boleh diberikan kepada orang tua, anak, dan istri yang wajib dinafkahi, serta tidak boleh untuk pembangunan masjid menurut jumhur ulama, karena bukan termasuk 8 golongan itu.</p></div>'
 +'<div class="panel"><h3>Perbedaan Zakat, Shodaqoh, Infaq, dan Wakaf</h3>'
 +'<table style="width:100%;border-collapse:collapse;font-size:15px"><tr><th style="text-align:left;padding:6px;border-bottom:1px solid #8886">Aspek</th><th style="text-align:left;padding:6px;border-bottom:1px solid #8886">Zakat</th><th style="text-align:left;padding:6px;border-bottom:1px solid #8886">Shodaqoh</th><th style="text-align:left;padding:6px;border-bottom:1px solid #8886">Infaq</th><th style="text-align:left;padding:6px;border-bottom:1px solid #8886">Wakaf</th></tr>'
 +'<tr><td style="padding:6px">Hukum</td><td style="padding:6px">Wajib, rukun Islam</td><td style="padding:6px">Sunnah (bisa wajib dalam keadaan tertentu, mis. nazar)</td><td style="padding:6px">Sunnah; ada juga infaq wajib seperti nafkah keluarga</td><td style="padding:6px">Sunnah, mengikat setelah diikrarkan</td></tr>'
 +'<tr><td style="padding:6px">Batas/jumlah</td><td style="padding:6px">Ada nisab dan kadar tertentu (2,5%, 5%, 10%)</td><td style="padding:6px">Tidak ada batas, seikhlasnya</td><td style="padding:6px">Tidak ada batas</td><td style="padding:6px">Harta pokok ditahan, manfaatnya disedekahkan</td></tr>'
 +'<tr><td style="padding:6px">Penerima</td><td style="padding:6px">Hanya 8 golongan mustahik</td><td style="padding:6px">Siapa saja yang membutuhkan/baik</td><td style="padding:6px">Siapa saja, termasuk keluarga dan pembangunan</td><td style="padding:6px">Sesuai ikrar wakaf, untuk kemaslahatan umum</td></tr>'
 +'<tr><td style="padding:6px">Waktu</td><td style="padding:6px">Setelah haul / saat panen / sebelum Idul Fitri untuk fitrah</td><td style="padding:6px">Kapan saja</td><td style="padding:6px">Kapan saja</td><td style="padding:6px">Berlaku selamanya (pokok harta tidak dijual/diwariskan)</td></tr></table>'
 +'<p><b>Shodaqoh</b> lebih umum: segala pemberian dan kebaikan, bahkan senyum dan menyingkirkan gangguan dari jalan adalah shodaqoh (HR Muslim). <b>Infaq</b> adalah mengeluarkan harta untuk kebaikan, lebih khusus pada pemberian materi. <b>Wakaf</b> adalah menahan pokok harta dan menyedekahkan manfaatnya terus-menerus, seperti wakaf tanah masjid atau sumur; pahalanya mengalir selama manfaatnya ada.</p></div>'
 +'<div class="panel"><h3>Rujukan</h3><p>Al-Qur\u2019an QS At-Taubah ayat 60 (8 golongan penerima) dan 103 (perintah zakat), QS Al-Baqarah ayat 43 dan 267; hadits nisab emas 20 dinar/perak 200 dirham dan zakat pertanian 10%/5% (HR Bukhari), hadits zakat fitrah 1 sha\u2019 (HR Bukhari-Muslim dari Ibnu Umar); Fathul Qarib karya Syekh Muhammad bin Qasim Al-Ghazi bab zakat; Kifayatul Akhyar karya Imam Taqiyuddin Al-Hishni bab zakat; Minhajut Thalibin karya Imam An-Nawawi bab zakat; Fiqhuz Zakat karya Syekh Yusuf Al-Qaradhawi untuk zakat profesi. Kalkulator ini alat bantu hitung, bukan fatwa. Zakat ternak, rikaz (harta temuan), tambang, dan kasus khusus seperti hutang besar, harta bersama suami-istri, dan gaji tidak tetap, konsultasikan ke ulama/amil zakat terpercaya.</p></div>'
 +'</main>'+nav();window.scrollTo(0,0);
}
function _zNum(id){var e=document.getElementById(id);return Math.max(0,_parseNum(e&&e.value))}
function contohZakat(){document.getElementById('z-hargaemas').value='1.400.000';document.getElementById('z-uang').value='200.000.000';document.getElementById('z-jiwa').value=4;document.getElementById('z-kgfitrah').value=2.5;document.getElementById('z-hargaberas').value='15.000';document.getElementById('z-hasiltani').value=1000;prosesZakat()}
function prosesZakat(){
 var inp={hargaEmas:_zNum('z-hargaemas'),emas:_zNum('z-emas'),hargaPerak:_zNum('z-hargaperak'),perak:_zNum('z-perak'),
  uang:_zNum('z-uang'),stok:_zNum('z-stok'),piutang:_zNum('z-piutang'),hutangDagang:_zNum('z-hutangdagang'),
  haul:document.getElementById('z-haul').value==='1',
  jiwa:_zNum('z-jiwa'),kgFitrah:_zNum('z-kgfitrah')||2.5,hargaBeras:_zNum('z-hargaberas'),
  jenisTani:document.getElementById('z-jenistani').value,hasilTani:_zNum('z-hasiltani'),
  irigasi:document.getElementById('z-irigasi').value,penghasilan:_zNum('z-penghasilan')};
 var h=hitungZakat(inp);
 var html='<h3>Hasil Perhitungan Zakat</h3>';
 html+='<p><b>Zakat mal:</b> nisab 85 gram emas = '+_rp(h.nisabEmas)+'. Total harta zakat Anda '+_rp(h.totalMal)
  +' (emas '+_rp(h.nilaiEmas)+', perak '+_rp(h.nilaiPerak)+', uang/tabungan '+_rp(inp.uang)+', dagangan bersih '+_rp(h.dagang)+'). '
  +(inp.hargaEmas<=0?'Isi harga emas hari ini agar nisab bisa dihitung.'
    :h.wajibMal?'<b>Wajib zakat mal 2,5% = '+_rp(h.zakatMal)+'.</b>'
    :h.totalMal<h.nisabEmas?'Belum mencapai nisab, belum wajib zakat mal (boleh shodaqoh).'
    :'Sudah mencapai nisab tetapi belum haul; zakat wajib setelah genap satu tahun hijriah, sebesar '+_rp(h.totalMal*0.025)+' bila harta tetap mencapai nisab.')+'</p>';
 html+='<p><b>Zakat fitrah:</b> '+_num(inp.jiwa)+' jiwa \u00d7 '+_num(inp.kgFitrah)+' kg = <b>'+_num(h.fitrahKg)+' kg beras</b>'
  +(inp.hargaBeras>0?', setara '+_rp(h.fitrahRp)+' bila dibayar uang menurut pendapat yang membolehkan nilai uang (mazhab Hanafi dan sebagian ulama); mazhab Syafi\u2019i mewajibkan makanan pokok.':'')+'</p>';
 html+='<p><b>Zakat pertanian:</b> nisab '+_num(h.nisabTani)+' kg, hasil '+_num(inp.hasilTani)+' kg. '
  +(h.wajibTani?'<b>Wajib zakat '+_num(h.tarifTani*100)+'% = '+_num(h.zakatTaniKg)+' kg.</b>':'Belum mencapai nisab, belum wajib zakat pertanian.')+'</p>';
 if(inp.penghasilan>0)html+='<p><b>Zakat penghasilan:</b> nisab bulanan (85 gram emas \u00f7 12) = '+_rp(h.nisabProfesiBulan)+'. '
  +(h.wajibProfesi?'<b>Zakat 2,5% = '+_rp(h.zakatProfesi)+' per bulan</b> menurut pendapat ulama kontemporer.':'Penghasilan belum mencapai nisab bulanan.')+'</p>';
 html+='<p class="meta">Rujukan: QS At-Taubah 60 & 103; HR Bukhari-Muslim tentang nisab, pertanian, dan fitrah; Fathul Qarib, Kifayatul Akhyar, Minhajut Thalibin bab zakat. Alat bantu hitung, bukan fatwa.</p>';
 document.getElementById('z-hasil').innerHTML=html;
}

;

/* Murotal Qira'ah Sab'ah + Ilmu Tajwid.
   Audio streaming dari mp3quran.net (cdn.mp3quran.net), terverifikasi hidup
   1 Jan 2027: 14 riwayat x surah 1/36/114 = 42/42 HEAD 200 audio/mpeg.
   Rujukan qira'ah: Asy-Syathibiyyah (Hirzul Amani) Imam asy-Syathibi,
   An-Nasyr fil Qira'atil 'Asyr Ibnul Jazari, Al-Itqan as-Suyuthi.
   Rujukan tajwid: Tuhfatul Athfal al-Jamzuri, Al-Jazariyyah Ibnul Jazari,
   Hidayatul Mustafid. */
var QR_SURAH=['Al-Fatihah','Al-Baqarah','Ali Imran','An-Nisa','Al-Ma\'idah','Al-An\'am','Al-A\'raf','Al-Anfal','At-Taubah','Yunus','Hud','Yusuf','Ar-Ra\'d','Ibrahim','Al-Hijr','An-Nahl','Al-Isra','Al-Kahfi','Maryam','Thaha','Al-Anbiya','Al-Hajj','Al-Mu\'minun','An-Nur','Al-Furqan','Asy-Syu\'ara','An-Naml','Al-Qashash','Al-\'Ankabut','Ar-Rum','Luqman','As-Sajdah','Al-Ahzab','Saba','Fathir','Yasin','Ash-Shaffat','Shad','Az-Zumar','Ghafir','Fushshilat','Asy-Syura','Az-Zukhruf','Ad-Dukhan','Al-Jatsiyah','Al-Ahqaf','Muhammad','Al-Fath','Al-Hujurat','Qaf','Adz-Dzariyat','Ath-Thur','An-Najm','Al-Qamar','Ar-Rahman','Al-Waqi\'ah','Al-Hadid','Al-Mujadalah','Al-Hasyr','Al-Mumtahanah','Ash-Shaff','Al-Jumu\'ah','Al-Munafiqun','At-Taghabun','Ath-Thalaq','At-Tahrim','Al-Mulk','Al-Qalam','Al-Haqqah','Al-Ma\'arij','Nuh','Al-Jinn','Al-Muzzammil','Al-Muddatstsir','Al-Qiyamah','Al-Insan','Al-Mursalat','An-Naba','An-Nazi\'at','\'Abasa','At-Takwir','Al-Infithar','Al-Muthaffifin','Al-Insyiqaq','Al-Buruj','Ath-Thariq','Al-A\'la','Al-Ghasyiyah','Al-Fajr','Al-Balad','Asy-Syams','Al-Lail','Adh-Dhuha','Asy-Syarh','At-Tin','Al-\'Alaq','Al-Qadr','Al-Bayyinah','Az-Zalzalah','Al-\'Adiyat','Al-Qari\'ah','At-Takatsur','Al-\'Ashr','Al-Humazah','Al-Fil','Quraisy','Al-Ma\'un','Al-Kautsar','Al-Kafirun','An-Nashr','Al-Lahab','Al-Ikhlas','Al-Falaq','An-Nas'];
var QR_IMAM=[
 {imam:'Imam Nafi\' al-Madani',kota:'Madinah',wafat:'169 H',perawi:[
  {nama:'Qalun',lengkap:'Isa bin Mina (w. 220 H)',qari:'Mahmud Khalil al-Hushari',server:'https://cdn.mp3quran.net/audio/mahmoud-husary/r5/',ciri:'Di antaranya: menyambung (silah) mim jamak dan mad munfashil yang pendek (qashr) atau sedang (tawassuth). Banyak dibaca di Libya dan sebagian Tunisia.'},
  {nama:'Warsh',lengkap:'Utsman bin Sa\'id (w. 197 H)',qari:'Mahmud Khalil al-Hushari',server:'https://cdn.mp3quran.net/audio/mahmoud-husary/r3/',ciri:'Di antaranya: naql (memindahkan harakat hamzah), taqlil (imalah ringan), mad yang panjang, tarqiq ra\' dan taghlizh lam pada syarat tertentu. Banyak dibaca di Afrika Utara dan Afrika Barat.'}]},
 {imam:'Imam Ibnu Katsir al-Makki',kota:'Makkah',wafat:'120 H',perawi:[
  {nama:'Al-Bazzi',lengkap:'Ahmad bin Muhammad (w. 250 H)',qari:'Okasha Kameny',server:'https://cdn.mp3quran.net/audio/okasha-kameny/r2/',ciri:'Di antaranya: silah mim jamak dan ha\' kinayah, serta takbir di akhir surah mulai Adh-Dhuha sampai An-Nas.'},
  {nama:'Qunbul',lengkap:'Muhammad bin Abdurrahman (w. 291 H)',qari:'Muhammad al-Abdullah',server:'https://cdn.mp3quran.net/audio/muhammad-abdullah/r4/',ciri:'Di antaranya: silah mim jamak; mirip Al-Bazzi pada banyak tempat, berbeda pada sejumlah kata tertentu.'}]},
 {imam:'Imam Abu Amr al-Bashri',kota:'Bashrah',wafat:'154 H',perawi:[
  {nama:'Ad-Duri',lengkap:'Hafsh bin Umar (w. 246 H)',qari:'Mahmud Khalil al-Hushari',server:'https://cdn.mp3quran.net/audio/mahmoud-husary/r4/',ciri:'Di antaranya: imalah dan taqlil pada banyak kata, mad munfashil pendek. Banyak dibaca di Sudan dan Somalia.'},
  {nama:'As-Susi',lengkap:'Shalih bin Ziyad (w. 261 H)',qari:'Abdulrasyid Sufi',server:'https://cdn.mp3quran.net/audio/abdulrasheed-sufi/r2/',ciri:'Terkenal dengan idgham kabir: memasukkan huruf ke huruf sesudahnya meski huruf pertama berharakat, misalnya ar-rahimi malik dibaca menyatu.'}]},
 {imam:'Imam Ibnu Amir asy-Syami',kota:'Damaskus (Syam)',wafat:'118 H',perawi:[
  {nama:'Hisyam',lengkap:'Hisyam bin Ammar (w. 245 H)',qari:'Miftah as-Salthani',server:'https://cdn.mp3quran.net/audio/muftah-saltani/r6/',ciri:'Di antaranya: cara waqaf pada hamzah yang beragam dan imalah pada sebagian kata.'},
  {nama:'Ibnu Dzakwan',lengkap:'Abdullah bin Ahmad (w. 242 H)',qari:'Miftah as-Salthani',server:'https://cdn.mp3quran.net/audio/muftah-saltani/r5/',ciri:'Di antaranya: imalah dan taqlil pada sebagian kata; mirip Hisyam pada banyak tempat, berbeda pada sejumlah kata tertentu.'}]},
 {imam:'Imam Ashim al-Kufi',kota:'Kufah',wafat:'127 H',perawi:[
  {nama:'Syu\'bah',lengkap:'Syu\'bah bin Ayyash (w. 193 H)',qari:'Ali al-Hudzaifi',server:'https://cdn.mp3quran.net/audio/ali-hudhaifi/r3/',ciri:'Satu guru dengan Hafs, tetapi berbeda pada banyak kata, misalnya ridhwan dibaca rudhwan pada sejumlah tempat.'},
  {nama:'Hafs',lengkap:'Hafs bin Sulaiman (w. 180 H)',qari:'Misyari Rasyid al-Afasi',server:'https://cdn.mp3quran.net/audio/mishary-alafasy/r1/',ciri:'Riwayat yang paling umum dibaca di Indonesia dan sebagian besar dunia Islam, dan menjadi dasar mushaf yang biasa kita pakai.'}]},
 {imam:'Imam Hamzah al-Kufi',kota:'Kufah',wafat:'156 H',perawi:[
  {nama:'Khalaf',lengkap:'Khalaf bin Hisyam (w. 229 H)',qari:'Abdulrasyid Sufi',server:'https://cdn.mp3quran.net/audio/abdulrasheed-sufi/r1/',ciri:'Di antaranya: sakt (berhenti sejenak tanpa napas) pada al- dan kata syai\', imalah, dan idgham nun sukun/tanwin ke ya\' dan waw tanpa ghunnah.'},
  {nama:'Khallad',lengkap:'Khallad bin Khalid (w. 220 H)',qari:'Miftah as-Salthani',server:'https://cdn.mp3quran.net/audio/muftah-saltani/r7/',ciri:'Mirip Khalaf, tetapi idgham ke ya\' dan waw disertai ghunnah, dan sakt-nya lebih ringan (ada khilaf riwayat).'}]},
 {imam:'Imam Al-Kisa\'i',kota:'Kufah',wafat:'189 H',perawi:[
  {nama:'Abul Harits',lengkap:'Al-Laits bin Khalid (w. 240 H)',qari:'Abdulrasyid Sufi',server:'https://cdn.mp3quran.net/audio/abdulrasheed-sufi/r7/',ciri:'Di antaranya: imalah yang luas, termasuk ha\' ta\'nits (ta\' marbuthah) saat waqaf pada syarat tertentu.'},
  {nama:'Ad-Duri',lengkap:'Hafsh bin Umar (w. 246 H) — perawi yang sama dengan Ad-Duri dari Abu Amr',qari:'Abdulrasyid Sufi',server:'https://cdn.mp3quran.net/audio/abdulrasheed-sufi/r8/',ciri:'Di antaranya: imalah yang luas dan taqlil pada sebagian kata.'}]}
];
var QR_LIST=[];
QR_IMAM.forEach(function(g,gi){g.perawi.forEach(function(p){QR_LIST.push({imam:g.imam,nama:p.nama,qari:p.qari,server:p.server});});});
function qrState(){var s=null;try{s=LS.get('ks_qiraah_v1',null);}catch(e){}
 if(!s||typeof s.r!=='number'||!QR_LIST[s.r])s={r:9,s:1};
 if(!(s.s>=1&&s.s<=114))s.s=1;return s;}
function qrUrl(r,s){return QR_LIST[r].server+('00'+s).slice(-3)+'.mp3';}
function qrLabel(r,s){return 'Surah '+s+'. '+QR_SURAH[s-1]+' — riwayat '+QR_LIST[r].nama+' dari '+QR_LIST[r].imam.replace('Imam ','')+', dibaca '+QR_LIST[r].qari;}
function qrLoad(play){
 var r=+document.getElementById('qr-riwayat').value;
 var s=+document.getElementById('qr-surah').value;
 try{LS.set('ks_qiraah_v1',{r:r,s:s});}catch(e){}
 var a=document.getElementById('qr-audio');
 document.getElementById('qr-now').textContent=qrLabel(r,s);
 document.getElementById('qr-err').textContent='';
 a.src=qrUrl(r,s);
 if(play){var p=a.play();if(p&&p.catch)p.catch(function(){
  document.getElementById('qr-err').textContent='Audio belum bisa diputar. Periksa koneksi internet, lalu ketuk tombol putar pada pemutar.';});}
}
function qrStep(d){
 var sel=document.getElementById('qr-surah');
 var s=+sel.value+d;if(s<1)s=114;if(s>114)s=1;
 sel.value=String(s);qrLoad(true);
}
function qrPilih(r){
 document.getElementById('qr-riwayat').value=String(r);
 qrLoad(true);
 var el=document.getElementById('qr-player');
 if(el)el.scrollIntoView({behavior:'smooth',block:'start'});
}
function renderQiraah(){view='qiraah';applyTheme();
 var st=qrState();
 var opts='';var idx=0;
 QR_IMAM.forEach(function(g){
  opts+='<optgroup label="'+g.imam+' ('+g.kota+', w. '+g.wafat+')">';
  g.perawi.forEach(function(p){
   opts+='<option value="'+idx+'"'+(idx===st.r?' selected':'')+'>Riwayat '+p.nama+' — '+p.qari+'</option>';idx++;});
  opts+='</optgroup>';});
 var sopts=QR_SURAH.map(function(n,i){
  return '<option value="'+(i+1)+'"'+(i+1===st.s?' selected':'')+'>'+(i+1)+'. '+n+'</option>';}).join('');
 var cards='';idx=0;
 QR_IMAM.forEach(function(g,gi){
  cards+='<div class="panel"><h3 style="margin:0 0 2px">'+(gi+1)+'. '+g.imam+'</h3>'
   +'<p class="meta" style="margin:0 0 8px">Imam qira\'ah kota '+g.kota+', wafat '+g.wafat+'</p>';
  g.perawi.forEach(function(p){
   cards+='<div style="border-top:1px solid var(--line);padding:10px 0 2px">'
    +'<b>Riwayat '+p.nama+'</b> <span class="meta">('+p.lengkap+')</span>'
    +'<p style="margin:6px 0;line-height:1.6">'+p.ciri+'</p>'
    +'<p class="meta" style="margin:0 0 8px">Audio: '+p.qari+' · 114 surah lengkap</p>'
    +'<button class="btn btn2" onclick="qrPilih('+idx+')">▶ Dengarkan Riwayat '+p.nama+'</button></div>';idx++;});
  cards+='</div>';});
 app.innerHTML=header()+'<main><button class="back" onclick="renderMore()">← Lainnya</button>'
 +'<h2>🎧 Murotal Qira\'ah Sab\'ah</h2>'
 +'<div class="note"><b>Online, butuh internet.</b> Audio tidak tersimpan di HP; diputar streaming dari mp3quran.net. '
 +'Semua 14 riwayat di bawah ini tersedia lengkap 114 surah. Memutar surah panjang memakai kuota cukup besar, '
 +'sebaiknya memakai Wi-Fi. Fitur lain di aplikasi tetap bisa dipakai offline.</div>'
 +'<div class="panel" id="qr-player"><h3 style="margin-top:0">Pemutar Murotal</h3>'
 +'<label class="lab" for="qr-riwayat">Pilih imam &amp; riwayat (perawi)</label>'
 +'<select id="qr-riwayat" onchange="qrLoad(false)">'+opts+'</select>'
 +'<label class="lab" for="qr-surah">Pilih surah (1–114)</label>'
 +'<select id="qr-surah" onchange="qrLoad(false)">'+sopts+'</select>'
 +'<p id="qr-now" style="font-weight:700;line-height:1.55;margin:8px 0">'+qrLabel(st.r,st.s)+'</p>'
 +'<audio id="qr-audio" controls preload="none" style="width:100%" src="'+qrUrl(st.r,st.s)+'"></audio>'
 +'<p id="qr-err" class="meta" style="color:var(--err)"></p>'
 +'<div style="display:flex;gap:8px;margin-top:6px">'
 +'<button class="btn btn2" style="flex:1" onclick="qrStep(-1)">⏮ Surah Sebelumnya</button>'
 +'<button class="btn" style="flex:1" onclick="qrLoad(true)">▶ Putar</button>'
 +'<button class="btn btn2" style="flex:1" onclick="qrStep(1)">Surah Berikutnya ⏭</button></div>'
 +'<label style="display:flex;gap:8px;align-items:center;margin-top:12px;font-size:14.5px">'
 +'<input type="checkbox" id="qr-auto" checked style="width:20px;height:20px"> Putar surah berikutnya otomatis setelah selesai</label>'
 +'<p class="meta" style="margin-top:10px">Sumber audio: mp3quran.net. Nama qari (pembaca) tercantum pada tiap riwayat.</p></div>'
 +'<h2 class="sec">Tujuh Imam &amp; Dua Perawinya</h2>'+cards
 +'<h2 class="sec">Penjelasan Qira\'ah Sab\'ah</h2>'
 +'<div class="panel"><h3 style="margin-top:0">Apa itu qira\'ah?</h3>'
 +'<p style="line-height:1.7"><b>Qira\'ah</b> adalah cara membaca Al-Qur\'an yang diriwayatkan dari Rasulullah ﷺ melalui para sahabat, '
 +'tabi\'in, lalu para imam qira\'ah dengan sanad (rantai guru) yang bersambung. Perbedaan qira\'ah bukan karangan para imam: '
 +'Rasulullah ﷺ bersabda Al-Qur\'an diturunkan atas <b>tujuh huruf (sab\'ah ahruf)</b> (HR Bukhari dan Muslim), '
 +'sehingga umat diberi kelonggaran membaca dengan bacaan yang diajarkan guru-guru mereka.</p>'
 +'<p style="line-height:1.7">Istilah yang perlu dibedakan: <b>qira\'ah</b> dinisbatkan kepada imam (misalnya qira\'ah Ashim), '
 +'<b>riwayat</b> dinisbatkan kepada perawi yang mengambil dari imam itu (misalnya riwayat Hafs dari Ashim), dan '
 +'<b>thariq</b> adalah jalur murid-murid perawi sesudahnya (misalnya thariq Asy-Syathibiyyah). '
 +'Jadi yang kita dengar sehari-hari di Indonesia adalah riwayat Hafs dari Imam Ashim.</p>'
 +'<h3>Kenapa tujuh imam?</h3>'
 +'<p style="line-height:1.7">Pada awal abad ke-4 Hijriah, Imam Ibnu Mujahid (w. 324 H) menyusun kitab <i>As-Sab\'ah fil Qira\'at</i> '
 +'dan memilih tujuh imam yang bacaannya masyhur dan disepakati di kota-kota besar Islam: Nafi\' (Madinah), Ibnu Katsir (Makkah), '
 +'Abu Amr (Bashrah), Ibnu Amir (Syam), serta Ashim, Hamzah, dan Al-Kisa\'i (Kufah). Tujuh imam inilah yang disebut '
 +'<b>qira\'ah sab\'ah</b> (tujuh qira\'ah), masing-masing diambil melalui dua perawi terkenal, sehingga ada 14 riwayat seperti pada pemutar di atas. '
 +'Di luar tujuh ini masih ada tiga imam lagi (Abu Ja\'far, Ya\'qub, dan Khalaf al-\'Asyir) yang bersama tujuh tadi disebut qira\'ah \'asyr (sepuluh).</p>'
 +'<h3>Syarat qira\'ah yang sahih</h3>'
 +'<p style="line-height:1.7">Menurut Ibnul Jazari, bacaan diterima sebagai qira\'ah sahih bila memenuhi tiga syarat: '
 +'(1) sanadnya sahih dan masyhur (mutawatir), (2) sesuai dengan rasm (tulisan) mushaf Utsmani walau dengan kemungkinan tafsir tulisan, '
 +'dan (3) sesuai dengan kaidah bahasa Arab. Bacaan yang tidak memenuhi syarat ini tidak boleh dibaca sebagai Al-Qur\'an.</p>'
 +'<h3>Contoh perbedaan bacaan</h3>'
 +'<p style="line-height:1.7">Perbedaan qira\'ah umumnya pada bunyi dan sebagian kata, dan maknanya saling melengkapi, bukan bertentangan. Contohnya:</p>'
 +'<ul style="line-height:1.8;margin:6px 0;padding-left:20px">'
 +'<li>QS Al-Fatihah ayat 4: <b>Maliki</b> yaumid-din (riwayat Hafs) dan <b>Maaliki</b> yaumid-din (sebagian riwayat lain) — artinya Raja dan Pemilik hari pembalasan.</li>'
 +'<li>QS Al-Baqarah ayat 259: <i>nunsyizuha</i> dan <i>nansyuruha</i> — tulang yang disusun lalu dihidupkan kembali.</li>'
 +'<li>QS Al-Baqarah ayat 222: <i>yathurna</i> dan <i>yattahharna</i> — suci dan bersuci.</li>'
 +'<li>Perbedaan bunyi: imalah (memiringkan bunyi a ke arah e, misalnya pada riwayat Hamzah dan Al-Kisa\'i), '
 +'mad yang lebih panjang (Warsh), idgham kabir (As-Susi), dan sakt (Hamzah).</li></ul>'
 +'<p style="line-height:1.7">Karena itu mendengar riwayat lain bukan berarti mushaf kita salah. Semuanya bacaan yang sahih; '
 +'yang terpenting membaca dengan tajwid yang benar sesuai riwayat yang dipelajari, dan tidak mencampur-campur riwayat dalam satu bacaan tanpa ilmu.</p>'
 +'<h3>Belajar qira\'ah yang benar</h3>'
 +'<p style="line-height:1.7">Qira\'ah dipelajari dengan <b>talaqqi dan musyafahah</b>: membaca langsung di hadapan guru bersanad yang membetulkan bacaan. '
 +'Audio di aplikasi ini hanya pendamping untuk mendengar dan membandingkan bunyi, bukan pengganti guru. '
 +'Bagi pemula, kuatkan dulu riwayat Hafs dan ilmu tajwidnya, baru mengenal riwayat lain.</p></div>'
 +'<div class="panel"><h3 style="margin-top:0">Referensi Kitab Terpercaya</h3>'
 +'<ul style="line-height:1.8;margin:6px 0;padding-left:20px">'
 +'<li><b>Asy-Syathibiyyah</b> (<i>Hirzul Amani wa Wajhut Tahani</i>) karya Imam asy-Syathibi (w. 590 H) — nazham (syair) 1.173 bait yang menjadi pegangan utama qira\'ah sab\'ah sampai hari ini.</li>'
 +'<li><b>An-Nasyr fil Qira\'atil \'Asyr</b> karya Imam Ibnul Jazari (w. 833 H) — rujukan paling lengkap tentang sepuluh qira\'ah, sanad, dan syarat qira\'ah sahih.</li>'
 +'<li><b>Al-Itqan fi \'Ulumil Qur\'an</b> karya Imam as-Suyuthi (w. 911 H) — bab khusus tentang qira\'ah, sab\'ah ahruf, dan para imamnya.</li>'
 +'<li><b>At-Taisir fil Qira\'atis Sab\'</b> karya Imam ad-Dani (w. 444 H) — kitab asal yang diringkas menjadi Asy-Syathibiyyah.</li></ul>'
 +'<p class="meta">Audio: mp3quran.net (streaming online, butuh internet).</p></div>'
 +'<button class="btn btn2" onclick="renderTajwid()">📖 Lanjut ke Ilmu Tajwid</button>'
 +'</main>'+nav();window.scrollTo(0,0);
 var a=document.getElementById('qr-audio');
 if(a){a.addEventListener('ended',function(){
   var c=document.getElementById('qr-auto');
   if(c&&c.checked)qrStep(1);});
  a.addEventListener('error',function(){
   var e=document.getElementById('qr-err');
   if(e&&a.getAttribute('src'))e.textContent='Audio gagal dimuat. Periksa koneksi internet lalu ketuk Putar lagi.';});}
}
function tjBab(judul,isi){
 return '<details class="fold"><summary>'+judul+'</summary><div style="line-height:1.75;font-size:15.5px;padding:4px 2px 10px">'+isi+'</div></details>';
}
function renderTajwid(){view='tajwid';applyTheme();
 var h='';
 h+='<div class="panel"><h3 style="margin-top:0">Apa itu ilmu tajwid?</h3>'
 +'<p style="line-height:1.7"><b>Tajwid</b> menurut bahasa artinya membaguskan. Menurut istilah: mengeluarkan setiap huruf dari makhrajnya '
 +'dan memberi hak serta mustahak huruf itu (sifat-sifatnya), seperti dibaca Nabi ﷺ dan diajarkan para sahabat. '
 +'Allah berfirman: <i>“Dan bacalah Al-Qur\'an itu dengan tartil (perlahan dan jelas)”</i> (QS Al-Muzzammil: 4).</p>'
 +'<p style="line-height:1.7">Mempelajari teori tajwid hukumnya fardhu kifayah, sedangkan membaca Al-Qur\'an dengan benar sesuai tajwid '
 +'hukumnya wajib bagi setiap pembaca. Kesalahan baca disebut <b>lahn</b>: <i>lahn jali</i> (kesalahan jelas, misalnya mengganti huruf atau harakat sampai mengubah makna) '
 +'dan <i>lahn khafi</i> (kesalahan samar, misalnya kurang tepat panjang mad atau ghunnah). Materi di bawah ini mengikuti riwayat Hafs dari Imam Ashim, '
 +'riwayat yang umum dipakai di Indonesia.</p>'
 +'<p class="meta">Ketuk tiap bab untuk membuka penjelasannya. Belajar tajwid yang benar tetap harus talaqqi (berhadapan) dengan guru; halaman ini ringkasan pengingat.</p></div>';
 h+=tjBab('1. Makharijul Huruf (Tempat Keluar Huruf)',
  '<p>Menurut pendapat masyhur (Ibnul Jazari), makhraj huruf ada <b>17</b>, terkumpul pada <b>5 tempat</b>:</p>'
  +'<ul style="padding-left:20px;margin:6px 0">'
  +'<li><b>Al-Jauf</b> (rongga mulut dan tenggorokan): huruf mad ا وَ ي (alif, waw sukun sesudah dhammah, ya\' sukun sesudah kasrah).</li>'
  +'<li><b>Al-Halq</b> (tenggorokan), 3 makhraj: pangkal tenggorokan ء هُـ; tengah tenggorokan عَ حَ; ujung tenggorokan (dekat mulut) غَ خِ.</li>'
  +'<li><b>Al-Lisan</b> (lidah), 10 makhraj: pangkal lidah ق; pangkal lidah agak ke depan ك; tengah lidah ج ش يَ; tepi lidah ض; ujung tepi lidah ل; ujung lidah ن; ujung lidah agak ke dalam ر; ujung lidah bertemu pangkal gigi seri atas ط د تَ; ujung lidah dekat gigi seri bawah ص ز سَ; ujung lidah bertemu ujung gigi seri atas ظُ ذ ثَ.</li>'
  +'<li><b>Asy-Syafatain</b> (dua bibir), 2 makhraj: bibir bawah bertemu ujung gigi seri atas ف; dua bibir بِ م وَ.</li>'
  +'<li><b>Al-Khaisyum</b> (pangkal hidung): tempat keluar bunyi ghunnah (dengung) pada nun dan mim.</li></ul>'
  +'<p>Huruf yang makhrajnya berdekatan harus dibedakan dengan hati-hati, misalnya س ص ث, ذِ زِ ظَ, ت ط, ح هُـ, ع ء, ق كَ, ض ظ.</p>');
 h+=tjBab('2. Sifat Huruf',
  '<p>Sifat huruf ada <b>17</b>. Sepuluh sifat berlawanan (5 pasang) dan tujuh tidak berlawanan.</p>'
  +'<p><b>Sifat berlawanan:</b></p><ul style="padding-left:20px;margin:6px 0">'
  +'<li><b>Hams</b> (napas mengalir: فَحَثَّهُ شَخْصٌ سَكَتَ) lawan <b>jahr</b> (napas tertahan, huruf selainnya).</li>'
  +'<li><b>Syiddah</b> (suara tertahan kuat: أَجِدْ قَطُّ بَكَتَ), <b>bainiyyah/tawassuth</b> (pertengahan: لَنَّ عُمَرَ), lawan <b>rakhawah</b> (suara mengalir, huruf selain keduanya).</li>'
  +'<li><b>Isti\'la</b> (pangkal lidah terangkat, bunyi tebal: خَصَّ ضَغْطَ قَظْ) lawan <b>istifal</b> (lidah turun, bunyi tipis, huruf selainnya).</li>'
  +'<li><b>Ithbaq</b> (lidah melekat ke langit-langit: ص ض ط ظَ) lawan <b>infitah</b> (terbuka, huruf selainnya).</li>'
  +'<li><b>Idzlaq</b> (ringan di ujung lidah/bibir: فَرَّ مِنْ لُبْ) lawan <b>ishmat</b> (huruf selainnya).</li></ul>'
  +'<p><b>Sifat tidak berlawanan:</b> <b>shafir</b> (desis: ص ز س), <b>qalqalah</b> (pantulan: قَطْبُ جَدَّ), <b>lin</b> (lunak: وَ يَ sukun sesudah fathah), '
  +'<b>inhiraf</b> (lidah condong: لَ رَ), <b>takrir</b> (bergetar: ر, cukup sekali getar), <b>tafasyi</b> (udara menyebar: ش), '
  +'<b>istithalah</b> (memanjang di tepi lidah: ض), dan <b>ghunnah</b> (dengung dari khaisyum: نَ مَ).</p>');
 h+=tjBab('3. Hukum Nun Sukun & Tanwin',
  '<p>Nun sukun (نْ) dan tanwin (ــً ــٍ ــٌ) bila bertemu huruf hijaiyah mempunyai 4 hukum:</p>'
  +'<ul style="padding-left:20px;margin:6px 0">'
  +'<li><b>Izhar halqi</b> (jelas): bertemu huruf tenggorokan ءَ هُـ ع ح غ خِ. Contoh: <i>min khauf</i> (مِنْ خَوْفٍ).</li>'
  +'<li><b>Idgham</b> (memasukkan): bertemu ي نَ م وَ dibaca <b>idgham bighunnah</b> (dengan dengung 2 harakat), contoh <i>man yaqul</i>; '
  +'bertemu لَ رَ dibaca <b>idgham bilaghunnah</b> (tanpa dengung), contoh <i>min rabbihim</i>. Syarat idgham: nun sukun/tanwin dan huruf sesudahnya berada pada dua kata yang berbeda.</li>'
  +'<li><b>Iqlab</b> (mengganti): bertemu ب, nun/tanwin diganti bunyi mim disertai ghunnah dan bibir tidak dirapatkan kuat. Contoh: <i>min ba\'di</i>.</li>'
  +'<li><b>Ikhfa haqiqi</b> (samar): bertemu 15 huruf sisanya ت ث ج د ذ ز س ش ص ض ط ظ فَ قَ كَ, dibaca samar disertai ghunnah 2 harakat, '
  +'tebal-tipis dengungnya mengikuti huruf sesudahnya. Contoh: <i>min qabl</i>, <i>anfusakum</i>.</li></ul>'
  +'<p><b>Pengecualian:</b> nun sukun bertemu ي atau و dalam satu kata dibaca jelas, disebut izhar muthlaq. Hanya ada pada 4 kata: '
  +'<i>dunya</i> (دُنْيَا), <i>bunyan</i> (بُنْيَان), <i>shinwan</i> (صِنْوَان), <i>qinwan</i> (قِنْوَان).</p>');
 h+=tjBab('4. Hukum Mim Sukun & Ghunnah',
  '<p>Mim sukun (مْ) mempunyai 3 hukum:</p>'
  +'<ul style="padding-left:20px;margin:6px 0">'
  +'<li><b>Ikhfa syafawi</b>: bertemu ب, dibaca samar di bibir disertai ghunnah. Contoh: <i>tar mihim bihijarah</i> (تَرْمِيهِمْ بِحِجَارَةٍ).</li>'
  +'<li><b>Idgham mitslain shaghir</b>: bertemu م, dimasukkan disertai ghunnah. Contoh: <i>lahum ma</i> (لَهُمْ مَا).</li>'
  +'<li><b>Izhar syafawi</b>: bertemu huruf selain ب dan م, dibaca jelas. Hati-hati terutama bertemu و dan ف karena makhrajnya berdekatan. Contoh: <i>hum fiha</i> (هُمْ فِيهَا).</li></ul>'
  +'<p><b>Nun dan mim bertasydid</b> (نّ مّ) wajib dibaca ghunnah (dengung) 2 harakat, disebut ghunnah musyaddadah. Contoh: <i>inna</i>, <i>amma</i>.</p>');
 h+=tjBab('5. Hukum Mad (Panjang Bacaan)',
  '<p><b>Mad thabi\'i (ashli)</b>: alif sesudah fathah, waw sukun sesudah dhammah, ya\' sukun sesudah kasrah. Panjangnya <b>2 harakat</b>. Contoh: <i>qala, yaqulu, qila</i>.</p>'
  +'<p><b>Mad far\'i</b> (cabang, karena bertemu hamzah atau sukun):</p>'
  +'<ul style="padding-left:20px;margin:6px 0">'
  +'<li><b>Mad wajib muttashil</b>: huruf mad bertemu hamzah dalam satu kata. Panjang 4–5 harakat. Contoh: <i>ja\'a</i> (جَاءَ), <i>as-sama\'</i>.</li>'
  +'<li><b>Mad jaiz munfashil</b>: huruf mad di akhir kata bertemu hamzah di awal kata berikutnya. Pada riwayat Hafs dibaca 4–5 harakat. Contoh: <i>ya ayyuha</i> (يَا أَيُّهَا).</li>'
  +'<li><b>Mad lazim</b>: huruf mad bertemu sukun asli/bertasydid. Panjang <b>6 harakat</b>. Terbagi: kalimi muthaqqal (<i>adh-dhallin</i>), kalimi mukhaffaf (<i>al-ana</i> pada QS Yunus: 51 dan 91), harfi muthaqqal dan mukhaffaf pada huruf pembuka surah (misalnya الٓمٓ).</li>'
  +'<li><b>Mad \'aridh lissukun</b>: huruf mad sebelum huruf terakhir yang disukunkan karena waqaf. Panjang 2, 4, atau 6 harakat (6 lebih utama). Contoh waqaf pada <i>al-\'alamin</i>.</li>'
  +'<li><b>Mad lin</b>: waw/ya\' sukun sesudah fathah sebelum huruf yang disukunkan karena waqaf. Panjang 2, 4, atau 6 harakat. Contoh: <i>khauf, bait</i> saat waqaf.</li>'
  +'<li><b>Mad badal</b>: hamzah bertemu huruf mad, dibaca 2 harakat. Contoh: <i>amana</i> (آمَنَ), <i>imanan</i>.</li>'
  +'<li><b>Mad \'iwadh</b>: tanwin fathah di akhir kata saat waqaf diganti alif 2 harakat (kecuali ta\' marbuthah). Contoh: <i>\'aliman</i> dibaca <i>\'alimaa</i>.</li>'
  +'<li><b>Mad shilah</b>: ha\' dhamir (ــهُ ــهِ) di antara dua huruf berharakat dipanjangkan: shilah qashirah 2 harakat, dan shilah thawilah 4–5 harakat bila sesudahnya hamzah.</li>'
  +'<li><b>Mad tamkin</b>: ya\' bertasydid bertemu ya\' sukun, ditekan dan dipanjangkan 2 harakat. Contoh: <i>an-nabiyyin</i>.</li></ul>'
  +'<p>Ukuran harakat: 1 harakat kira-kira sepanjang mengangkat atau menurunkan jari dengan tempo sedang. Yang terpenting panjangnya konsisten dan tidak berlebihan.</p>');
 h+=tjBab('6. Qalqalah',
  '<p><b>Qalqalah</b> adalah pantulan bunyi pada huruf <b>قَطْبُ جَدَ</b> (qaf, tha, ba, jim, dal) ketika huruf itu sukun atau disukunkan karena waqaf.</p>'
  +'<ul style="padding-left:20px;margin:6px 0">'
  +'<li><b>Qalqalah shughra</b> (kecil): huruf qalqalah sukun di tengah kata. Contoh: <i>yaqtha\'un</i>, <i>abshar</i>.</li>'
  +'<li><b>Qalqalah kubra</b> (besar): huruf qalqalah di akhir kata dan diwaqafkan, pantulannya lebih kuat. Contoh waqaf pada <i>al-falaq</i>, <i>lahab</i>, <i>ahad</i>.</li></ul>'
  +'<p>Pantulan cukup seperlunya: jangan ditambah bunyi vokal (misalnya jangan dibaca “qalaqa”), dan jangan dihilangkan sampai hurufnya tidak terdengar.</p>');
 h+=tjBab('7. Idgham & Hukum Alif Lam',
  '<p>Selain idgham nun sukun, ada idgham karena dua huruf bertemu:</p>'
  +'<ul style="padding-left:20px;margin:6px 0">'
  +'<li><b>Idgham mutamatsilain</b>: dua huruf sama, pertama sukun. Contoh: <i>idhrib bi\'ashaka</i> (ba sukun bertemu ba), <i>rabihat tijaratuhum</i> (ta sukun bertemu ta).</li>'
  +'<li><b>Idgham mutajanisain</b>: makhraj sama, sifat berbeda. Contoh: <i>qad tabayyana</i> (dal sukun bertemu ta), <i>irkab ma\'ana</i> (ba sukun bertemu mim, QS Hud: 42).</li>'
  +'<li><b>Idgham mutaqaribain</b>: makhraj dan sifat berdekatan. Contoh: <i>alam nakhluqkum</i> (qaf sukun bertemu kaf, QS Al-Mursalat: 20), <i>qul rabbi</i> (lam sukun bertemu ra).</li></ul>'
  +'<p><b>Alif lam ta\'rif (الـ)</b> mempunyai 2 hukum: <b>idzhar qamariyah</b> bila bertemu huruf أَبْغْ حَجَّكَ وَخَفَّ عَقِيمَهُ (lam dibaca jelas, contoh <i>al-qamar, al-kitab</i>), '
  +'dan <b>idgham syamsiyah</b> bila bertemu 14 huruf sisanya (lam dimasukkan ke huruf sesudahnya yang bertasydid, contoh <i>asy-syams, an-nas, ar-rahman</i>).</p>');
 h+=tjBab('8. Tafkhim & Tarqiq (Tebal & Tipis)',
  '<ul style="padding-left:20px;margin:6px 0">'
  +'<li><b>Huruf isti\'la</b> خَصَّ ضَغْطَ قَظْ selalu dibaca <b>tafkhim</b> (tebal), paling tebal bila berharakat fathah, lalu dhammah, lalu kasrah. Huruf selainnya pada dasarnya <b>tarqiq</b> (tipis).</li>'
  +'<li><b>Ra\'</b> dibaca tafkhim bila berharakat fathah/dhammah, atau sukun sesudah fathah/dhammah, atau sukun sesudah kasrah tetapi sesudahnya huruf isti\'la dalam satu kata (contoh <i>qirthas, mirshad</i>). Ra\' dibaca tarqiq bila berharakat kasrah, atau sukun sesudah kasrah asli dan sesudahnya bukan huruf isti\'la (contoh <i>fir\'aun</i>). Ada beberapa kata yang boleh dua wajah, misalnya <i>firq</i> (QS Asy-Syu\'ara: 63).</li>'
  +'<li><b>Lam jalalah</b> (lam pada lafazh Allah) dibaca tafkhim bila huruf sebelumnya berharakat fathah atau dhammah (<i>qala-llah, \'abdu-llah</i>), dan tarqiq bila sebelumnya kasrah (<i>bismi-llah, lillah</i>).</li>'
  +'<li><b>Alif mad</b> mengikuti huruf sebelumnya: tebal sesudah huruf tebal, tipis sesudah huruf tipis.</li>'
  +'<li><b>Ghunnah ikhfa</b> mengikuti huruf sesudahnya: tebal bila sesudahnya huruf isti\'la, tipis bila sesudahnya huruf istifal.</li></ul>');
 h+=tjBab('9. Waqaf & Ibtida\' (Berhenti & Memulai)',
  '<p><b>Waqaf</b> adalah berhenti di akhir kata sambil mengambil napas, dengan niat melanjutkan bacaan. <b>Ibtida\'</b> adalah memulai bacaan dari kata yang maknanya baik dan tidak merusak arti.</p>'
  +'<p><b>Tanda waqaf pada mushaf:</b></p><ul style="padding-left:20px;margin:6px 0">'
  +'<li><b>مَـْ</b> waqaf lazim: wajib berhenti.</li>'
  +'<li><b>لَا</b> waqaf mamnu\': jangan berhenti (bila terpaksa berhenti karena napas habis, ulangi dari kata sebelumnya).</li>'
  +'<li><b>ج</b> waqaf jaiz: boleh berhenti, boleh lanjut.</li>'
  +'<li><b>صَلَّى</b>: lanjut lebih utama. <b>قَلَى</b>: berhenti lebih utama.</li>'
  +'<li><b>∴ ∴</b> waqaf mu\'anaqah: berhenti pada salah satu dari dua tanda, tidak pada keduanya.</li>'
  +'<li><b>س</b> saktah: berhenti sejenak tanpa mengambil napas.</li></ul>'
  +'<p><b>Cara waqaf:</b> pada umumnya huruf terakhir disukunkan. Boleh juga <i>raum</i> (mengucapkan sebagian harakat dengan suara lirih, pada kasrah/dhammah) '
  +'dan <i>isymam</i> (memonyongkan bibir sesudah menyukunkan huruf berharakat dhammah). Tanwin fathah diwaqafkan menjadi mad \'iwadh, ta\' marbuthah menjadi ha\' sukun.</p>'
  +'<p><b>Jenis waqaf menurut makna:</b> <i>tam</i> (sempurna, akhir ayat/kalimat), <i>kafi</i> (cukup, makna sudah utuh meski terkait ayat sesudahnya), '
  +'<i>hasan</i> (baik, makna utuh tetapi terkait lafazh sesudahnya), dan <i>qabih</i> (buruk, berhenti pada tempat yang merusak makna — harus dihindari).</p>');
 h+=tjBab('10. Hamzah Washal, Saktah & Bacaan Khusus Hafs',
  '<ul style="padding-left:20px;margin:6px 0">'
  +'<li><b>Hamzah washal</b> (ٱ) dibaca bila memulai bacaan dari kata itu, dan gugur bila disambung dari kata sebelumnya. Contoh: <i>al-hamdu</i> dibaca dari awal, tetapi <i>bismillahir-rahman</i> hamzahnya gugur.</li>'
  +'<li><b>Saktah</b> riwayat Hafs ada 4 tempat masyhur: antara QS Al-Kahfi ayat 1–2 (<i>\'iwaja</i>), QS Yasin: 52 (<i>marqadina</i>), QS Al-Qiyamah: 27 (<i>man raq</i>), dan QS Al-Muthaffifin: 14 (<i>bal ran</i>).</li>'
  +'<li><b>Imalah</b> riwayat Hafs hanya pada kata <i>majreha</i> (QS Hud: 41), bunyi a dimiringkan ke arah e.</li>'
  +'<li><b>Isymam</b> pada kata <i>la ta\'manna</i> (QS Yusuf: 11): bibir dimonyongkan sesudah nun pertama.</li>'
  +'<li><b>Tashil</b> pada kata <i>a\'jamiyyun</i> (QS Fushshilat: 44): hamzah kedua dibaca ringan antara hamzah dan alif.</li></ul>');
 h+=tjBab('11. Tartil, Tempo & Adab Membaca',
  '<p>Tingkatan tempo membaca: <b>tahqiq</b> (sangat perlahan, untuk belajar), <b>tartil</b> (perlahan dan jelas, tempo yang diperintahkan), '
  +'<b>tadwir</b> (sedang), dan <b>hadr</b> (cepat) — semuanya tetap wajib menjaga hukum tajwid.</p>'
  +'<ul style="padding-left:20px;margin:6px 0">'
  +'<li>Berwudhu, menghadap kiblat, dan membaca ta\'awudz serta basmalah di awal surah (kecuali QS At-Taubah).</li>'
  +'<li>Membaca dengan khusyuk, merenungi makna (tadabbur), dan berhenti pada ayat rahmat untuk memohon serta ayat azab untuk berlindung.</li>'
  +'<li>Tidak membaca dengan tergesa-gesa mengejar khatam sampai mengorbankan makhraj dan hukum bacaan.</li>'
  +'<li>Belajar dan menyetorkan bacaan kepada guru (talaqqi), karena tajwid adalah ilmu bunyi yang tidak cukup hanya dibaca dari tulisan.</li></ul>');
 h+='<div class="panel"><h3 style="margin-top:0">Referensi Kitab Terpercaya</h3>'
 +'<ul style="line-height:1.8;margin:6px 0;padding-left:20px">'
 +'<li><b>Tuhfatul Athfal</b> karya Syaikh Sulaiman al-Jamzuri — nazham 61 bait tentang hukum nun sukun/tanwin, mim sukun, mad, dan dasar tajwid; matan pertama yang dihafal santri.</li>'
 +'<li><b>Al-Jazariyyah</b> (<i>Al-Muqaddimah fima \'ala Qari\'il Qur\'an an Ya\'lamah</i>) karya Imam Ibnul Jazari (w. 833 H) — pegangan utama makhraj, sifat huruf, waqaf, dan bacaan khusus.</li>'
 +'<li><b>Hidayatul Mustafid fi Ahkamit Tajwid</b> — kitab ringkas hukum-hukum tajwid yang banyak diajarkan di pesantren dan madrasah.</li></ul>'
 +'<p class="meta">Ringkasan ini mengikuti riwayat Hafs. Untuk mendengar bunyinya, buka Murotal Qira\'ah Sab\'ah dan pilih riwayat Hafs.</p></div>'
 +'<button class="btn" onclick="renderQiraah()">🎧 Dengarkan Murotal Qira\'ah Sab\'ah</button>';
 app.innerHTML=header()+'<main><button class="back" onclick="renderMore()">← Lainnya</button>'
 +'<h2>📖 Ilmu Tajwid</h2>'+h+'</main>'+nav();window.scrollTo(0,0);
}

;

/* Harta gono-gini: UU No.1/1974 Pasal 35-36; KHI Pasal 96-97 (janda/duda separuh harta bersama). */
function renderGono(){view='gono';applyTheme();
 var f=function(id,label){return '<label class="lab">'+label+'</label><input id="'+id+'" type="text" inputmode="numeric" oninput="this.value=fmtRibuan(this.value)" placeholder="0" style="width:100%;padding:12px;border-radius:12px;font-size:17px;margin-bottom:8px;box-sizing:border-box">'};
 app.innerHTML=header()+'<main><button class="back" onclick="renderMore()">← Lainnya</button>'
 +'<h2>💑 Perhitungan Harta Gono-Gini (Harta Bersama)</h2>'
 +'<div class="panel"><p><b>Harta gono-gini / harta bersama</b> adalah harta yang diperoleh suami-istri selama perkawinan (UU Perkawinan No. 1 Tahun 1974 Pasal 35 ayat 1). Harta bawaan, hadiah, dan warisan yang diterima masing-masing <b>bukan</b> harta bersama, kecuali diperjanjikan lain (Pasal 35 ayat 2).</p>'
 +'<p>Sebelum warisan dibagi, harta bersama <b>dipisahkan dulu</b>: separuh menjadi hak pasangan yang masih hidup, separuh lagi milik mayit yang masuk perhitungan waris (Kompilasi Hukum Islam Pasal 96 ayat 1: janda/duda berhak atas separuh harta bersama; Pasal 97 untuk perceraian).</p>'
 +f('g-bersama','Total harta bersama selama perkawinan (Rp)')
 +f('g-bawaan','Harta bawaan/hadiah/warisan pribadi mayit (Rp)')
 +f('g-hutang','Hutang bersama yang belum lunas (Rp)')
 +'<button class="btn" style="width:100%;font-size:18px" onclick="prosesGono()">Hitung Pemisahan</button><div id="g-hasil"></div></div>'
 +'<div class="panel"><h3>Urutan yang Benar</h3><ol style="line-height:1.8;padding-left:20px"><li>Pisahkan harta bersama: 1/2 pasangan hidup, 1/2 mayit.</li><li>Bagian mayit ditambah harta pribadi mayit = harta peninggalan.</li><li>Kurangi biaya jenazah dan hutang mayit.</li><li>Tunaikan wasiat maksimal 1/3 sisa.</li><li>Sisanya dibagi faraid — lanjut ke Kalkulator Warisan.</li></ol>'
 +'<p class="meta">Rujukan: UU No. 1/1974 Pasal 35–36; KHI Pasal 85–97; QS An-Nisa ayat 11–12. Alat bantu hitung, bukan putusan pengadilan; sengketa harta bersama diputus Pengadilan Agama.</p></div></main>'+nav();window.scrollTo(0,0);}
function prosesGono(){
 var bersama=_parseNum(document.getElementById('g-bersama').value),bawaan=_parseNum(document.getElementById('g-bawaan').value),hutang=_parseNum(document.getElementById('g-hutang').value);
 var bersih=Math.max(0,bersama-hutang),pasangan=bersih/2,mayit=bersih/2+bawaan;
 document.getElementById('g-hasil').innerHTML='<div class="panel" style="margin-top:12px"><h3>Hasil Pemisahan</h3>'
 +'<p>Harta bersama bersih sesudah hutang bersama: <b>'+_rp(bersih)+'</b></p>'
 +'<p>💑 Hak pasangan yang masih hidup (1/2 harta bersama, <b>bukan warisan</b>): <b>'+_rp(pasangan)+'</b></p>'
 +'<p>⚖️ Bagian mayit (1/2 harta bersama + harta pribadi) yang masuk waris: <b>'+_rp(mayit)+'</b></p>'
 +'<p class="meta">Pasangan yang hidup juga tetap mendapat bagian waris dari bagian mayit (istri 1/8 atau 1/4, suami 1/4 atau 1/2) di Kalkulator Warisan.</p>'
 +'<button class="btn" style="width:100%" onclick="renderWarisan();setTimeout(function(){var e=document.getElementById(\'w-harta\');if(e)e.value=fmtRibuan('+Math.round(mayit)+')},50)">Lanjut Hitung Warisan dari '+_rp(mayit)+'</button></div>';}
/* Al-Qur'an: teks Arab + terjemahan Indonesia Kemenag via equran.id */
var _quran=null;

/* Murotal qari dunia: streaming mp3quran.net, pengguna memilih qari */
var QARI=[["Mishary Rasyid Alafasy","server8","afs"],["Abdul Basith Abdul Shamad","server7","basit"],["Maher Al-Mu'aiqly","server12","maher"],["Abdurrahman As-Sudais","server11","sds"],["Sa'ud Asy-Syuraim","server7","shur"],["Sa'ad Al-Ghamdi","server7","s_gmd"],["Abdullah Awad Al-Juhani","server13","jhn"],["Yasir Ad-Dausari","server11","yasser"],["Nashir Al-Qathami","server6","qtm"],["Hani Ar-Rifa'i","server8","hani"],["Muhammad Shiddiq Al-Minsyawi","server10","minsh"],["Mahmud Khalil Al-Hushari","server13","husr"],["Abu Bakr Asy-Syathiri","server11","shatri"],["Khalid Al-Jalil","server10","jleel"],["Idris Abkar","server6","abkr"],["Faris 'Abbad","server8","frs_a"],["Ibrahim Al-Akhdhar","server6","akdr"],["Ahmad ibn Ali Al-'Ajami","server10","ajm"]];
function qariUrl(q,n){var x=QARI[q];return 'https://'+x[1]+'.mp3quran.net/'+x[2]+'/'+('00'+n).slice(-3)+'.mp3'}
function qariPanel(n){var q=+(localStorage.getItem('ks_qari')||0);if(!(q>=0&&q<QARI.length))q=0;
 return '<div class="panel"><h3 style="margin-top:0">🎧 Murotal — Pilih Imam/Qari</h3>'
 +'<label class="lab">Qari dari berbagai negeri, pilih yang Anda suka</label>'
 +'<select id="qari-sel" onchange="qariGanti(this.value,'+n+')" style="width:100%;padding:12px;border-radius:12px;font-size:16px">'
 +QARI.map(function(x,i){return '<option value="'+i+'"'+(i===q?' selected':'')+'>'+x[0]+'</option>'}).join('')+'</select>'
 +'<audio id="qari-audio" controls preload="none" style="width:100%;margin-top:10px" src="'+qariUrl(q,n)+'"></audio>'
 +'<p class="meta">Audio surah ini, streaming online dari mp3quran.net, butuh internet. Pilihan qari tersimpan di HP.</p></div>';}
function qariGanti(q,n){localStorage.setItem('ks_qari',q);var a=document.getElementById('qari-audio');a.src=qariUrl(+q,n);a.play();}
function renderQuran(){view='quran';applyTheme();
 app.innerHTML=header()+'<main><button class="back" onclick="renderHome()">← Beranda</button><h2>📖 Al-Qur\'an 114 Surah</h2>'+qariPanel(1)
 +'<div class="panel"><p>Teks Arab dan terjemahan Bahasa Indonesia resmi Kementerian Agama RI (sumber data equran.id). Ketuk nama surah untuk membaca ayat demi ayat.</p>'
 +'<input id="q-cari" type="text" placeholder="Cari surah, misal: Yasin / 36" oninput="filterQuran(this.value)" style="width:100%;padding:12px;border-radius:12px;font-size:17px;box-sizing:border-box"></div>'
 +'<div id="q-list"><p class="meta">Memuat Al-Qur\'an…</p></div></main>'+nav();window.scrollTo(0,0);
 if(_quran){filterQuran('');return}
 fetch('quran.json').then(function(r){return r.json()}).then(function(d){_quran=d;filterQuran('')}).catch(function(){document.getElementById('q-list').innerHTML='<p>Belum bisa memuat, perlu internet sekali untuk mengunduh teks Al-Qur\'an.</p>'});}
function filterQuran(q){if(!_quran)return;q=(q||'').toLowerCase();
 document.getElementById('q-list').innerHTML=_quran.filter(function(s){return !q||s.latin.toLowerCase().indexOf(q)>=0||String(s.n)===q||s.arti.toLowerCase().indexOf(q)>=0}).map(function(s){
 return '<a class="chapter" href="javascript:void(0)" onclick="bacaSurah('+s.n+')" style="text-decoration:none"><span class="no">'+s.n+'</span><span><b>'+s.latin+'</b> — '+s.arti+'<br><span class="meta">'+s.turun+' · '+s.ayat.length+' ayat</span></span><span style="margin-left:auto;font-size:24px">'+s.nama+'</span></a>'}).join('');}
function bacaSurah(n){var s=_quran[n-1];view='surah';applyTheme();
 app.innerHTML=header()+'<main><button class="back" onclick="renderQuran()">← Daftar Surah</button>'
 +'<h2>'+s.n+'. Surah '+s.latin+' ('+s.nama+')</h2><p class="meta">'+s.arti+' · '+s.turun+' · '+s.ayat.length+' ayat · Terjemahan Kemenag RI</p>'
 +qariPanel(n)+(n!==1&&n!==9?'<p style="text-align:center;font-size:26px;line-height:2">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>':'')
 +s.ayat.map(function(a){return '<div class="panel"><p style="text-align:right;font-size:26px;line-height:2.1;direction:rtl">'+a[1]+' <span style="font-size:18px">﴿'+a[0]+'﴾</span></p><p style="line-height:1.7"><b>'+a[0]+'.</b> '+a[2]+'</p></div>'}).join('')
 +'<button class="btn btn2" style="width:100%" onclick="renderQuran()">← Kembali ke Daftar Surah</button></main>'+nav();window.scrollTo(0,0);}
/* Koleksi Kitab Fiqh dari folder Drive Riki */
var DRIVE_KITAB=[
["Tahdzib Kitab Ushul Fiqh 'ala Madzhab Ahlil Hadits","تَهْذِيبُ كِتَابِ أُصُولِ الفِقْهِ عَلَى مَذْهَبِ أَهْلِ الْحَدِيثِ","Ushul Fiqh","1J2b_EUhwNiTA9isCa24-8f6QmuAuyW8M"],
["Kamus Fathul Qarib","Kamus Fathul Qarib","Fiqih Syafi'i","1kAMEOTiVlgdqwdptkjxS5i-HNvtqMt1_"],
["Safinatun Najah","kitaba Safiinatu Najaa","Fiqih Syafi'i","1bK-Q_Wz5_G6YAaXl4J4U3dh73W6fpp-N"],
["Al-Qawa'id Al-Fiqhiyyah wa Ushul Fiqh (3)","القَوَاعِدُ الفِقْهِيَّةُ وَأُصُولُ الْفِقْهِ","Qawa'id Fiqhiyyah","1RFkQSE94_eAkxuqLNKM8kxV4fps8NzW-"],
["Al-Qawa'id Al-Fiqhiyyah","الْقَوَاعِدُ الْفِقْهِيَّةُ","Qawa'id Fiqhiyyah","1oRi5vb-x3vZCM74d7Klnvqg9o1OWBGhp"],
["Terjemah Matan Abu Syuja (At-Taqrib / Ghayatul Ikhtishar)","Terjemah Matan Abu Syuja","Fiqih Syafi'i — sudah Bahasa Indonesia","1BSG150eJbdfmQIpDfusZX5Y8peWW476G"],
["Ushul Fiqh","USHUL FIQH","Ushul Fiqh","1wKqeyM82TiDR7XP-iom6BNRb_6lfVomJ"],
["A'mal Yasiirah wa Ujur 'Azhimah (Amalan Ringan, Pahala Besar)","أَعْمَالٌ يَسِيرَةٌ وَأُجُورُ عَظِيمَةَ","Amalan & Keutamaan","19KoSvRnV0AfNiCmKWmMh65FvPT2Ez71a"],
["Al-Ushul min 'Ilmil Ushul (dengan bagan)","الأُصُولُ مِنْ عِلْمِ الأُصُولِ","Ushul Fiqh","168dgNtKWrc1i_ICdHt0teZUVjxYH2IfQ"],
["Ath-Thariq ila Tafhim Ushul Fiqh (Jalan Memahami Ushul Fiqh)","الطَّرِيقُ إِلَى تَفْهِيمِ أُصُولِ الْفِقْهِ","Ushul Fiqh","1w0CiS0pVoaiCRnv2zEzUqCbalofaR6V1"],
["Al-Mulakhkhash Al-Fiqhi (Ringkasan Fiqh)","الْمُلَخَّصُ الْفِقْهِي","Fiqih","1v-1jQXTogtcMp8szsTyexJT7jbUK3IBX"],
["Tasyjir As-Safinah (Bagan Safinah)","تَشْجِيرُ السَّفِينَةِ","Fiqih Syafi'i — bagan","1en8JtiZ0y91Nhgzc-5O2LeJ_RMIG0OJ_"],
["Tasyjir Al-Fiqh Al-Muyassar (Bagan Fiqh Mudah)","تَشْجِيرُ الْفِقْهِ الْمُيْسَرِ","Fiqih — bagan","1idTQchijezqu5wkMcI1rgk76l5r-7TuJ"],
["Tasyjir Zadul Mustaqni' (Bagan Zadul Mustaqni')","تَشْجِيرُ زَادَ الْمُسْتَقْنِعُ","Fiqih Hanbali — bagan","1hplVDwAldh1nptHkmnyXXIUmzxfqiabh"],
["Tasyjir Safinatun Najah (Bagan Safinatun Najah)","تَشْجِيرُ سَفِينَةِ النَّجَاةِ","Fiqih Syafi'i — bagan","1IGfHNfFaE2Yo_N91BqRBhJyGiSCbCLWA"],
["Tasyjirat Nailir Raja' (Bagan Nailur Raja')","تَشْجِيرَاتُ نَيْلِ الرَّجَاءِ","Fiqih Syafi'i — bagan","1RxES5g-Uny_L2--sChERbo_XJu4T4NQ_"],
["Tasyjirat Syarh Al-Waraqat (Bagan Syarh Waraqat)","تَشْجِيرَاتُ شَرْحِ الْوَرَقَاتِ","Ushul Fiqh — bagan","1XlRuKdvMetcUKQcB6GHj4meGagKJhM_H"],
["Khara'ith Al-Wushul (Peta Ushul)","خَرَائِطُ الوُصُولِ","Ushul Fiqh — peta/bagan","1n-SNgWIcZGTOU28Fs30KyKOBJqoFJ4tI"],
["Rasm Syajari lil Qawa'id Al-Fiqhiyyah (Bagan Qawa'id)","رَسْمٌ شَجَرِيٌّ لِلْقَوَاعِدِ الْفِقْهِيَّةِ","Qawa'id Fiqhiyyah — bagan","15JhUcY0HvhnbeqWcg-A4dYlfpvHIDjXN"],
["Syarh Al-Waraqat","شَرْحُ الْوَرَقَاتِ","Ushul Fiqh","1hDfDrgtoZwUf_ZNAbChytimpa2TkbuNO"],
["Syarh Al-Waraqat lil Mahalli","شَرْحُ الْوَرَقَاتِ لِلْمَحْلِي","Ushul Fiqh","1ooJBXf9i4LuFS17FpHyR0zFaC4p2-6m0"],
["Qawa'id Ushuliyyah wa Tathbiqat Fiqhiyyah","قَوَاعِدُ أُصُولِيَّةٌ وَتَطْبِيقَاتٍ فِقْهِيَّةُ","Ushul & Qawa'id","1io1wlniE3xDQqY13rHfSKcLNQxCcR3u8"],
["Mabadi' fi 'Ilmil Qawa'id Al-Fiqhiyyah","مُبَادِئَ فِي عِلْمِ الْقَوَاعِدِ الْفِقْهِيَّةِ","Qawa'id Fiqhiyyah","13PFu0LRJqJZsX9gKQDnG1zwARbEGHM0d"],
["Matan Al-Ghayah wat Taqrib (Matan Abu Syuja)","مَتْنُ الغَايَةِ وَالتَّقْرِيبِ","Fiqih Syafi'i","1yIzUU3ql9uYe9eW7DUHoVqd5oB_Vrf_T"],
["Miftahul Fiqh (Kunci Fiqh)","مِفْتَاحُ الْفِقْهِ","Fiqih","13BTYd63drc8khDaJVJkyn8tl5XQszyD0"],
["Muqarrar Ushul Fiqh 2","مُقَرَّرُ أُصُولِ الفِقْهِ ٢","Ushul Fiqh","1hmI6nlvdQI_NXCVpANqeEMLxBNmM_tLT"]];
function renderDriveKitab(){view='drivekitab';applyTheme();
 app.innerHTML=header()+'<main><button class="back" onclick="renderMore()">← Lainnya</button>'
 +'<h2>📚 Koleksi Kitab Fiqh</h2><div class="panel"><p>'+DRIVE_KITAB.length+' kitab fiqh, ushul fiqh, dan qawa\'id fiqhiyyah siap baca. Ketuk judul untuk membuka kitabnya (PDF, perlu internet). Judul sudah diterjemahkan; isi kitab berbahasa Arab sesuai aslinya, kecuali Terjemah Matan Abu Syuja yang sudah Bahasa Indonesia.</p></div>'
 +DRIVE_KITAB.map(function(k,i){return '<a class="chapter" style="text-decoration:none" target="_blank" rel="noopener" href="https://drive.google.com/file/d/'+k[3]+'/view"><span class="no">'+(i+1)+'</span><span><b>'+k[0]+'</b><br><span class="meta">'+k[1]+' · '+k[2]+'</span></span><span class="chev">›</span></a>'}).join('')
 +'</main>'+nav();window.scrollTo(0,0);}

;
/* kitab terjemahan dimuat terpisah sesudah beranda tampil */
;
(function(){try{var _k=JSON.parse(document.getElementById('kitab-kiriman').textContent);_k.forEach(function(b){if(!BOOKS.some(function(x){return x.id===b.id}))BOOKS.push(b)});if(typeof view!=='undefined'&&view==='home')renderHome();}catch(e){}})();
;
(function(){try{var _n=JSON.parse(document.getElementById('kitab-nahwu200').textContent);_n.forEach(function(b){if(!BOOKS.some(function(x){return x.id===b.id}))BOOKS.push(b)});if(typeof view!=='undefined'&&view==='home')renderHome();}catch(e){}})();
;
/* Kisah dimuat terpisah saat dibuka / saat HP senggang */
var KISAH=null;
window.__ksKisahPromise=null;
window.__ksLoadKisah=function(){if(window.__ksKisahPromise)return window.__ksKisahPromise;
 window.__ksKisahPromise=new Promise(function(res,rej){var sc=document.createElement('script');
  sc.src='data/kisah-20270101c.js';sc.onload=function(){res()};sc.onerror=function(){window.__ksKisahPromise=null;rej(new Error('kisah'))};
  document.head.appendChild(sc);});return window.__ksKisahPromise;};
function renderKisah(){var appEl=document.getElementById('app');
 if(appEl)appEl.innerHTML=header()+'<main><div class="panel" style="text-align:center;padding:28px"><b>Memuat Kisah Islami…</b></div></main>'+nav();
 window.__ksLoadKisah().then(function(){renderKisah();}).catch(function(){if(typeof toast==='function')toast('Belum bisa memuat kisah, perlu internet sekali');});}

;

/* Beranda tampil dulu; data kitab besar dimuat bertahap di latar agar HP lancar. */
try{if(typeof view!=='undefined'&&view==='home'&&typeof renderHome==='function')renderHome();}catch(e){}
var _ksApp=document.getElementById('app');if(_ksApp)_ksApp.style.visibility='visible';
var _ksLoad=document.getElementById('ks-loading');if(_ksLoad)_ksLoad.remove();
window.__ksDataCache={};
window.__ksLoadData=function(name){
 if(window.__ksDataCache[name])return window.__ksDataCache[name];
 window.__ksDataCache[name]=fetch('data/'+name+(name==='kitab-nahwu200'?'-20270102b.json':'-20270101c.json'),{cache:'force-cache'})
  .then(function(r){if(!r.ok)throw new Error(r.status);return r.text();})
  .then(function(txt){var el=document.getElementById(name);if(el)el.textContent=txt;return txt;})
  .catch(function(err){delete window.__ksDataCache[name];throw err;});
 return window.__ksDataCache[name];};
window.__ksLoadScript=function(file){
 return new Promise(function(res,rej){var sc=document.createElement('script');
  sc.src='data/'+file+'-20270101c.js';sc.onload=res;sc.onerror=rej;document.head.appendChild(sc);});};
(function(){
 function mergeBooks(txt){try{var arr=JSON.parse(txt);var ada=new Set(BOOKS.map(function(b){return b.id}));
  arr.forEach(function(b){if(!ada.has(b.id))BOOKS.push(b);});}catch(e){}}
 function mulai(){
  var jobs=['kitab-nahwu200','kitab-tambahan','kitab-bang-mahdi','kitab-kiriman'].map(function(n){
   return window.__ksLoadData(n).then(mergeBooks).catch(function(){});});
  jobs.push(window.__ksLoadScript('kitab-terjemahan').catch(function(){}));
  Promise.all(jobs).then(function(){
   if(typeof view!=='undefined'&&view==='home'){var y=window.scrollY;renderHome();window.scrollTo(0,y);}
   /* data sisanya saat senggang, tidak mengganggu ketukan */
   var idle=window.requestIdleCallback||function(f){setTimeout(f,800);};
   idle(function(){window.__ksLoadData('kitab-maksud-awal').catch(function(){});});
  });
 }
 if(window.requestIdleCallback)requestIdleCallback(mulai,{timeout:600});
 else setTimeout(mulai,60);
})();

;window.__ksReady=true;
(function(){function muat(){var sc=document.createElement('script');
 sc.src='data/kitab-inline-20270102a.js';sc.async=true;document.head.appendChild(sc);}
 if(window.requestIdleCallback)requestIdleCallback(muat,{timeout:1500});else setTimeout(muat,300);})();
