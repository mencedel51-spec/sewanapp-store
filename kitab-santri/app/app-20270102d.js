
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
// Harakat bantuan otomatis: banyak teks Arab kitab (hasil pindai/OCR nahwu)
// aslinya gundul, jadi tombol Tampilkan Harakat dulu tampak tidak bekerja.
// Saat harakat tampil, kata umum yang belum berharakat diberi harakat bantuan
// (huruf dalam kata; akhir kata dibiarkan gundul bila i'rabnya tidak pasti).
// Ini bantuan baca otomatis dan bisa kurang tepat, bukan harakat asli kitab.
const HARAKAT_BANTU={
'في':'فِي','فى':'فِى','بسم':'بِسْم','رحمن':'رَحْمَن','رحيم':'رَحِيم','مركب':'مُرَكَّب','مفيد':'مُفِيد','وضع':'وَضْع','طالب':'طَالِب','مدرسة':'مَدْرَسَة','شمس':'شَمْس','قمر':'قَمَر','نور':'نُور','نافع':'نَافِع','ذهب':'ذَهَبَ','جاء':'جَاءَ','رأى':'رَأَى','عرف':'عَرَفَ','علم':'عِلْم','عمل':'عَمَل','كتب':'كَتَبَ','قرأ':'قَرَأَ','سمع':'سَمِعَ','نظر':'نَظَرَ','أخذ':'أَخَذَ','جعل':'جَعَلَ','صار':'صَارَ','ليس':'لَيْسَ','أصبح':'أَصْبَحَ','ظل':'ظَلَّ','بات':'بَاتَ','مازال':'مَا زَالَ','كاد':'كَادَ','عسى':'عَسَى','نعم':'نِعْمَ','بئس':'بِئْسَ','حبذا':'حَبَّذَا','من':'مِنْ','إلى':'إِلَى','على':'عَلَى','عن':'عَنْ','ما':'مَا','لا':'لَا',
'لم':'لَمْ','لن':'لَنْ','هو':'هُوَ','هي':'هِيَ','هذا':'هٰذَا','هذه':'هٰذِهِ','ذلك':'ذٰلِكَ',
'الذي':'الَّذِي','التي':'الَّتِي','الذين':'الَّذِينَ','كان':'كَانَ','كانت':'كَانَتْ',
'قال':'قَالَ','يقول':'يَقُول','قيل':'قِيلَ','بين':'بَيْنَ','عند':'عِنْدَ','بعد':'بَعْدَ',
'قبل':'قَبْلَ','غير':'غَيْر','كل':'كُلّ','أي':'أَيّ','إذا':'إِذَا','حتى':'حَتَّى','ثم':'ثُمَّ',
'أو':'أَوْ','أم':'أَمْ','بل':'بَلْ','لكن':'لٰكِنْ','كما':'كَمَا','كذلك':'كَذٰلِكَ','أيضا':'أَيْضًا',
'قد':'قَدْ','لقد':'لَقَدْ','ليس':'لَيْسَ','ليست':'لَيْسَتْ','يكون':'يَكُون','تكون':'تَكُون',
'إن':'إِنَّ','أن':'أَنْ','إلا':'إِلَّا','لما':'لَمَّا','مع':'مَعَ','لدى':'لَدَى','نحو':'نَحْو',
'دون':'دُون','لدى':'لَدَى','ذو':'ذُو','ذات':'ذَات','أهل':'أَهْل','صاحب':'صَاحِب',
'الله':'اللَّه','لله':'لِلَّه','بالله':'بِاللَّه','رسول':'رَسُول','نبي':'نَبِيّ','محمد':'مُحَمَّد',
'كتاب':'كِتَاب','علم':'عِلْم','باب':'بَاب','فصل':'فَصْل','شرح':'شَرْح','صرف':'صَرْف',
'اسم':'اِسْم','فعل':'فِعْل','حرف':'حَرْف','كلام':'كَلَام','لفظ':'لَفْظ','معنى':'مَعْنَى',
'حكم':'حُكْم','أصل':'أَصْل','فرع':'فَرْع','مثال':'مِثَال','قاعدة':'قَاعِدَة','مسألة':'مَسْأَلَة',
'قول':'قَوْل','وجه':'وَجْه','مذهب':'مَذْهَب','إمام':'إِمَام','شيخ':'شَيْخ','مؤلف':'مُؤَلِّف',
'مصنف':'مُصَنِّف','متن':'مَتْن','حاشية':'حَاشِيَة','إيضاح':'إِيضَاح','مفصل':'مُفَصَّل',
'اقتراح':'اِقْتِرَاح','صلاة':'صَلَاة','زكاة':'زَكَاة','صوم':'صَوْم','حج':'حَجّ','وضوء':'وُضُوء',
'طهارة':'طَهَارَة','ماء':'مَاء','نجاسة':'نَجَاسَة','فرض':'فَرْض','واجب':'وَاجِب','سنة':'سُنَّة',
'حرام':'حَرَام','حلال':'حَلَال','مكروه':'مَكْرُوه','مباح':'مُبَاح','شرط':'شَرْط','ركن':'رُكْن',
'سبب':'سَبَب','مانع':'مَانِع','صحيح':'صَحِيح','باطل':'بَاطِل','فاسد':'فَاسِد','جائز':'جَائِز',
'دليل':'دَلِيل','حديث':'حَدِيث','آية':'آيَة','قرآن':'قُرْآن','تفسير':'تَفْسِير','فقه':'فِقْه',
'أصول':'أُصُول','لغة':'لُغَة','عرب':'عَرَب','عربية':'عَرَبِيَّة','أول':'أَوَّل','ثاني':'ثَانِي',
'آخر':'آخِر','واحد':'وَاحِد','اثنان':'اِثْنَان','ثلاثة':'ثَلَاثَة','أربعة':'أَرْبَعَة','خمسة':'خَمْسَة',
'ستة':'سِتَّة','سبعة':'سَبْعَة','ثمانية':'ثَمَانِيَة','تسعة':'تِسْعَة','عشرة':'عَشَرَة',
'كبير':'كَبِير','صغير':'صَغِير','كثير':'كَثِير','قليل':'قَلِيل','جميع':'جَمِيع','بعض':'بَعْض',
'نفس':'نَفْس','شيء':'شَيْء','أمر':'أَمْر','حال':'حَال','وقت':'وَقْت','يوم':'يَوْم','ليل':'لَيْل',
'نهار':'نَهَار','رجل':'رَجُل','امرأة':'اِمْرَأَة','ولد':'وَلَد','ابن':'اِبْن','بنت':'بِنْت',
'أب':'أَب','أم':'أُمّ','أخ':'أَخ','يد':'يَد','رأس':'رَأْس','عين':'عَيْن','قلب':'قَلْب',
'لسان':'لِسَان','بدن':'بَدَن','ثوب':'ثَوْب','دار':'دَار','بيت':'بَيْت','مسجد':'مَسْجِد',
'مال':'مَال','دين':'دِين','دنيا':'دُنْيَا','آخرة':'آخِرَة','جنة':'جَنَّة','نار':'نَار',
'موت':'مَوْت','حياة':'حَيَاة','روح':'رُوح','جسد':'جَسَد','فاعل':'فَاعِل','مفعول':'مَفْعُول',
'مبتدأ':'مُبْتَدَأ','خبر':'خَبَر','جار':'جَارّ','مجرور':'مَجْرُور','مضاف':'مُضَاف','إليه':'إِلَيْهِ',
'نعت':'نَعْت','حال':'حَال','تمييز':'تَمْيِيز','مستثنى':'مُسْتَثْنَى','منادى':'مُنَادَى',
'مرفوع':'مَرْفُوع','منصوب':'مَنْصُوب','مخفوض':'مَخْفُوض','مجزوم':'مَجْزُوم','مبني':'مَبْنِيّ',
'معرب':'مُعْرَب','ضمير':'ضَمِير','ظاهر':'ظَاهِر','مستتر':'مُسْتَتِر','متصل':'مُتَّصِل',
'منفصل':'مُنْفَصِل','معرفة':'مَعْرِفَة','نكرة':'نَكِرَة','مذكر':'مُذَكَّر','مؤنث':'مُؤَنَّث',
'مفرد':'مُفْرَد','مثنى':'مُثَنَّى','جمع':'جَمْع','سالم':'سَالِم','تكسير':'تَكْسِير',
'ماضي':'مَاضِي','مضارع':'مُضَارِع','أمر':'أَمْر','نهي':'نَهْي','لازم':'لَازِم','متعدي':'مُتَعَدِّي',
'مجرد':'مُجَرَّد','مزيد':'مَزِيد','صحيح':'صَحِيح','معتل':'مُعْتَلّ','مهموز':'مَهْمُوز',
'مضعف':'مُضَعَّف','مثال':'مِثَال','أجوف':'أَجْوَف','ناقص':'نَاقِص','لفيف':'لَفِيف',
'مصدر':'مَصْدَر','مشتق':'مُشْتَقّ','جامد':'جَامِد','صفة':'صِفَة','موصوف':'مَوْصُوف',
'بدل':'بَدَل','عطف':'عَطْف','توكيد':'تَوْكِيد','بيان':'بَيَان','إعراب':'إِعْرَاب','بناء':'بِنَاء',
'رفع':'رَفْع','نصب':'نَصْب','خفض':'خَفْض','جر':'جَرّ','جزم':'جَزْم','وقف':'وَقْف',
'ابتداء':'اِبْتِدَاء','انتهاء':'اِنْتِهَاء','تقديم':'تَقْدِيم','تأخير':'تَأْخِير','حذف':'حَذْف',
'ذكر':'ذِكْر','وجوب':'وُجُوب','جواز':'جَوَاز','امتناع':'اِمْتِنَاع','ظهور':'ظُهُور',
'تقدير':'تَقْدِير','محل':'مَحَلّ','موضع':'مَوْضِع','لفظا':'لَفْظًا','محلا':'مَحَلًّا',
'تقديرا':'تَقْدِيرًا','ظاهرا':'ظَاهِرًا','مقدرا':'مُقَدَّرًا','أيضا':'أَيْضًا','حيث':'حَيْثُ',
'حين':'حِين','إذ':'إِذْ','لدى':'لَدَى','لدن':'لَدُنْ','قط':'قَطّ','عوض':'عَوْض',
'أبدا':'أَبَدًا','دائما':'دَائِمًا','غالبا':'غَالِبًا','أحيانا':'أَحْيَانًا','مطلقا':'مُطْلَقًا',
'خاصة':'خَاصَّة','عامة':'عَامَّة','ضرورة':'ضَرُورَة','حاجة':'حَاجَة','فائدة':'فَائِدَة',
'نتيجة':'نَتِيجَة','خلاصة':'خُلَاصَة','مقدمة':'مُقَدِّمَة','خاتمة':'خَاتِمَة','تنبيه':'تَنْبِيه',
'فائدة':'فَائِدَة','مسائل':'مَسَائِل','قواعد':'قَوَاعِد','أحكام':'أَحْكَام','شروط':'شُرُوط',
'أركان':'أَرْكَان','أسباب':'أَسْبَاب','موانع':'مَوَانِع','أقسام':'أَقْسَام','أنواع':'أَنْوَاع',
'أمثلة':'أَمْثِلَة','شواهد':'شَوَاهِد','أبيات':'أَبْيَات','بيت':'بَيْت','شعر':'شِعْر',
'نثر':'نَثْر','خطبة':'خُطْبَة','دعاء':'دُعَاء','ذكر':'ذِكْر','تسبيح':'تَسْبِيح','تحميد':'تَحْمِيد',
'تكبير':'تَكْبِير','تهليل':'تَهْلِيل','استغفار':'اِسْتِغْفَار','توبة':'تَوْبَة','إيمان':'إِيمَان',
'إسلام':'إِسْلَام','إحسان':'إِحْسَان','يقين':'يَقِين','شك':'شَكّ','ظن':'ظَنّ','وهم':'وَهْم',
'عقل':'عَقْل','جهل':'جَهْل','حكمة':'حِكْمَة','عدل':'عَدْل','ظلم':'ظُلْم','حق':'حَقّ',
'باطل':'بَاطِل','صدق':'صِدْق','كذب':'كَذِب','خير':'خَيْر','شر':'شَرّ','نفع':'نَفْع',
'ضرر':'ضَرَر','مصلحة':'مَصْلَحَة','مفسدة':'مَفْسَدَة','طاعة':'طَاعَة','معصية':'مَعْصِيَة',
'ثواب':'ثَوَاب','عقاب':'عِقَاب','أجر':'أَجْر','ذنب':'ذَنْب','خطأ':'خَطَأ','صواب':'صَوَاب'
};
const SUN='تثدذرزسشصضطظنل';
function bantuKata(w){
 if(!w||/[\u064B-\u065F\u0670]/.test(w))return w; // sudah berharakat: jangan disentuh
 if(HARAKAT_BANTU[w])return HARAKAT_BANTU[w];
 if(w.startsWith('لل')&&w.length>4){ // للطالب = لِ + ال + طالب
  const stem=w.slice(2),stemV=HARAKAT_BANTU[stem]||stem;
  if(SUN.includes(stem[0])){
   const m=stemV.match(/^([^\u064B-\u065F\u0670])([\u064B-\u065F\u0670]?)([\s\S]*)$/);
   return 'لِل'+m[1]+'\u0651'+m[2]+m[3];}
  return 'لِلْ'+stemV;}
 // awalan satu huruf: و ف ب ل ك
 const m1=w.match(/^([وفبلك])(.+)$/);
 if(m1){
  const pre={'و':'وَ','ف':'فَ','ب':'بِ','ل':'لِ','ك':'كَ'}[m1[1]],rest=m1[2];
  const rb=bantuKata(rest);
  if(rb!==rest)return pre+rb;
 }
 // kata sandang ال: huruf syamsiyah diberi syaddah, qamariyah lam sukun
 if(w.startsWith('ال')&&w.length>3){
  const stem=w.slice(2),c=stem[0];
  const stemV=HARAKAT_BANTU[stem]||stem;
  if(SUN.includes(c)){
   // ال tetap ditulis, huruf syamsiyah diberi syaddah (الشَّمْس)
   const m=stemV.match(/^([^\u064B-\u065F\u0670])([\u064B-\u065F\u0670]?)([\s\S]*)$/);
   return 'ال'+m[1]+'\u0651'+m[2]+m[3];}
  return 'الْ'+stemV;
 }
 // akhiran dhamir menempel pada kata kamus
 const suf=w.match(/^(.+?)(ها|هم|هن|نا|ني|كم|كن|ه|ك|ي)$/);
 if(suf&&HARAKAT_BANTU[suf[1]]){
  const sv={'ها':'هَا','هم':'هُمْ','هن':'هُنَّ','نا':'نَا','ني':'نِي','كم':'كُمْ','كن':'كُنَّ','ه':'هُ','ك':'كَ','ي':'يْ'}[suf[2]];
  return HARAKAT_BANTU[suf[1]]+sv;
 }
 return w;
}
function tambahHarakatBantu(s){
 return String(s).replace(/[\u0621-\u064A\u0671]+/g,w=>bantuKata(w));
}
const arDisp=s=>harakat?tambahHarakatBantu(s):stripHarakat(s);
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
 toast(v?'Harakat ditampilkan':'Harakat disembunyikan');openChapter(i);}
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
function harakatAsliSedikit(c){
 const t=chapterText(c,'ar');if(!t)return false;
 const huruf=(t.match(/[\u0621-\u064A]/g)||[]).length;
 const har=(t.match(/[\u064B-\u065F\u0670]/g)||[]).length;
 return huruf>20&&har/huruf<0.15;}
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
 const arText=c.arabic;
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
  ${harakat&&chHasAr&&harakatAsliSedikit(c)?'<div class="note" style="margin:0 0 10px"><b>Catatan harakat:</b> teks Arab bab ini aslinya gundul dari sumbernya, jadi harakat yang tampil adalah bantuan otomatis pada kata umum dan bisa kurang tepat — bukan harakat asli kitab.</div>':''}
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
  <div class="meta">Tampilkan harakat kitab; teks yang aslinya gundul diberi harakat bantuan otomatis pada kata umum (bisa kurang tepat). Matikan untuk latihan membaca gundul</div></div>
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
  <span><b>Materi Ilmu Mantiq</b><br><span class="meta">22 bab ringkas As-Sullam al-Munawraq &amp; Isaguji, baca sebelum kuisnya</span></span>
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
   <span><b>Materi Ilmu Mantiq</b><br><span class="meta">22 bab ringkas untuk belajar sebelum kuis</span></span>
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

/* ===== Keringanan 2 Jan 2027: beranda ringan, isi berat dimuat saat diketuk =====
   Beranda hanya memuat katalog metadata (data/katalog-20270102c.json, ±85 KB
   terkompresi). Isi kitab (bab plain) dimuat per kitab dari data/isi/ saat bab
   diketuk; bab file/fullPart sudah dimuat per bab seperti sebelumnya.
   Bank soal, kisah, Al-Qur'an, indeks pencarian tetap dimuat saat fiturnya dibuka.
   JANGAN edit berkas app-*.js di tempat (cache immutable): buat nama versi baru,
   ubah rujukan di index.html, dan naikkan CACHE+INTI di sw.js. */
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


/* --- chunk fitur berat: dimuat saat ikonnya pertama diketuk --- */
let tjQ='';
var _ksChunkCache={};
function ksLoadChunk(name){
 if(_ksChunkCache[name])return _ksChunkCache[name];
 _ksChunkCache[name]=new Promise(function(res,rej){
  var sc=document.createElement('script');
  sc.src='app/fitur-'+name+'-20270102c.js';
  sc.onload=res;sc.onerror=function(){delete _ksChunkCache[name];rej(new Error(name));};
  document.head.appendChild(sc);});
 return _ksChunkCache[name];
}
function ksStubFitur(chunk,fn,label){
 return function(){
  var args=arguments,self=this;
  if(typeof ksLoadingPanel==='function')app.innerHTML=ksLoadingPanel('Memuat '+label);
  return ksLoadChunk(chunk).then(function(){
   return window[fn].apply(self,args);
  }).catch(function(){
   if(typeof toast==='function')toast('Belum bisa memuat '+label+', perlu internet sekali');
   renderHome();});
 };
}
renderTanya=ksStubFitur('tanya','renderTanya','Cari Jawaban Hukum');
renderKasus=ksStubFitur('tanya','renderKasus','Cari Hukum');
renderKasusKeep=ksStubFitur('tanya','renderKasusKeep','Cari Hukum');
tjAsk=ksStubFitur('tanya','tjAsk','Cari Jawaban Hukum');
deepSearch=ksStubFitur('tanya','deepSearch','pencarian isi kitab');
renderNahwu=ksStubFitur('nahwu','renderNahwu','Nahwu Sharaf');
renderHaid=ksStubFitur('haid','renderHaid','Haid & Nifas');
renderMantiq=ksStubFitur('mantiq','renderMantiq','Ilmu Mantiq');

/* --- katalog ringan -> BOOKS (stub: metadata + judul bab, tanpa isi bab) --- */
var KS_DEFCOVER={'kitab-nahwu200':['#14532D','#FEF3C7'],'kitab-bang-mahdi':['#101E30','#EAF6F3']};
function ksExpandKatalog(k){
 var ada=new Set(BOOKS.map(function(b){return b.id}));
 k.books.forEach(function(r){
  if(ada.has(r[0]))return;
  var src=k.srcs[r[9]],flags=r[6];
  var b={id:r[0],title:r[1],arabicTitle:r[2],author:r[3],category:r[4],description:r[5],
   words:r[7],bytes:r[8],_src:src,hasTr:!!(flags&16)};
  if(flags&1)b.contoh=false;else if(flags&2)b.contoh=true;
  if(flags&4)b.pokokIsi=true;else if(flags&8)b.pokokIsi=false;
  if(flags&32)b.sumberJenis='bang-mahdi';
  if(r[10])b.fullTextUrl=r[10];
  if(r[11])b.authors=r[11];
  var def=KS_DEFCOVER[src];
  if(r[12]){if(r[12][0])b.coverBg=r[12][0];if(r[12][1])b.accentText=r[12][1];}
  else if(def){b.coverBg=def[0];b.accentText=def[1];}
  b.chapters=r[13].map(function(t,idx){
   var c={},tab=t.split('\t');t=tab[0];
   if(tab.length>1){if(tab[1]!=='')c.halaman=isNaN(+tab[1])?tab[1]:+tab[1];
    if(tab[2]!==undefined&&tab[2]!=='')c.jilid=isNaN(+tab[2])?tab[2]:+tab[2];}
   if(t.indexOf('F|')===0){c.title=t.slice(2);
    c.file=(src==='kitab-bang-mahdi'?'kitab-data/':'data-full/')+b.id+'/'+String(idx).padStart(3,'0')+'.js';
    c.arabic='';c.translation='';}
   else{var m=t.match(/^P(\d+)\/(\d+)\|/);
    if(m){c.title=t.slice(m[0].length);c.fullPart=+m[1];c.fullParts=+m[2];c.arabic='';c.translation='';}
    else c.title=t.indexOf('T|')===0?t.slice(2):t;}
   return c;});
  BOOKS.push(b);});
}
window.__ksKatalogPromise=fetch('data/katalog-20270102c.json',{cache:'force-cache'})
 .then(function(r){if(!r.ok)throw new Error(r.status);return r.json();})
 .then(function(k){ksExpandKatalog(k);
  if(typeof view!=='undefined'&&view==='home'){var y=window.scrollY;renderHome();window.scrollTo(0,y);}})
 .catch(function(){window.__ksKatalogPromise=null;
  if(typeof view!=='undefined'&&view==='home')renderHome();
  if(typeof toast==='function')toast('Katalog belum termuat, periksa sinyal lalu buka lagi');});

/* --- isi kitab dimuat saat bab diketuk --- */
var _ksIsiCache={};
function ksEnsureIsi(book){
 if(!book||book._full)return Promise.resolve(book);
 if(_ksIsiCache[book.id])return _ksIsiCache[book.id];
 var plain=book.chapters.some(function(c){return !c.file&&!c.fullPart;});
 if(!plain){book._full=true;return Promise.resolve(book);}
 var job;
 if(book._src==='kitab-nahwu200'){
  job=fetch('data/kitab-nahwu-pokok-20270102c.json',{cache:'force-cache'})
   .then(function(r){if(!r.ok)throw new Error(r.status);return r.json();})
   .then(function(all){var p=all[book.id]||{};
    Object.keys(p).forEach(function(i){if(book.chapters[i]){
     book.chapters[i].arabic=p[i].arabic||'';book.chapters[i].translation=p[i].translation||'';}});
    book._full=true;return book;});
 }else{
  job=fetch('data/isi/'+book.id+'-20270102c.json',{cache:'force-cache'})
   .then(function(r){if(!r.ok)throw new Error(r.status);return r.json();})
   .then(function(full){var src=book._src;Object.assign(book,full);
    book._src=src;book._full=true;return book;});
 }
 _ksIsiCache[book.id]=job.catch(function(e){delete _ksIsiCache[book.id];throw e;});
 return _ksIsiCache[book.id];
}
window.__ksEnsureIsi=ksEnsureIsi;

/* maksud-awal hanya untuk kitab tertentu: muat saat babnya pertama dibuka */
var KS_MAKSUD_IDS=new Set(['arbain-nawawi-lengkap','qatr-nada','muqaddimah-hadramiyyah','as-sullam-al-munawraq','isaguji-abhari','ianatut-tholibin-jilid-1','rukun-islam','rahasia-jiwa','tanda-tanda-kiamat','tangga-menuju-kedekatan','antara-zakat-dan-sedekah','asmaul-husna','dalil-boleh-maulid','tangga-para-penempuh','wirid-pembuka-rezeki','buku-talak','istilah-istilah-tasawuf','karakteristik-golongan-selamat','kisah-orang-orang-cerdas','kitab-bersuci-fiqih-muqorin','kitab-salat-fiqih-muqorin','kitab-zakat-fiqih-muqorin','menyelami-kedalaman-hakikat','etika-jiwa','padanan-kata-al-quran','perumpamaan-quran-sunnah','shalat-dan-tujuannya','persoalan-persoalan-tersimpan','al-manhiyyat','hukum-hukum-seputar-wanita','memperturutkan-hawa-nafsu-1','memperturutkan-hawa-nafsu-2','memperturutkan-hawa-nafsu-3','bahrud-dumu','catatan-riwayat-orang-dungu']);
var _ksMaksudPromise=null;
function ksEnsureMaksud(book){
 if(!book||!KS_MAKSUD_IDS.has(book.id))return Promise.resolve();
 if(_ksMaksudPromise)return _ksMaksudPromise;
 _ksMaksudPromise=window.__ksLoadData('kitab-maksud-awal').catch(function(){_ksMaksudPromise=null;});
 return _ksMaksudPromise;
}

/* bungkus ensureChapter: bab plain memuat isi kitabnya dulu (sekali, ter-cache) */
var _ksEnsureChapter=ensureChapter;
ensureChapter=function(book,idx){
 var c=book&&book.chapters[idx];
 if(c&&!c.file&&!c.fullPart&&!c.blocks&&!(c.arabic||c.translation)){
  return ksEnsureIsi(book).then(function(){return _ksEnsureChapter(book,idx);});
 }
 return _ksEnsureChapter(book,idx);
};

/* bungkus openChapter: tampilkan panel muat sebentar hanya bila isi belum ada */
var _ksOpenChapter=openChapter;
openChapter=function(idx,keep){
 var book=curBook,c=book&&book.chapters[idx];
 var perlu=book&&((c&&!c.file&&!c.fullPart&&!c.blocks&&!(c.arabic||c.translation))||KS_MAKSUD_IDS.has(book.id));
 if(!perlu)return _ksOpenChapter(idx,keep);
 if(!keep&&typeof ksLoadingPanel==='function')app.innerHTML=ksLoadingPanel('Memuat isi kitab');
 return Promise.all([ksEnsureIsi(book),ksEnsureMaksud(book)])
  .then(function(){return _ksOpenChapter(idx,keep);})
  .catch(function(){if(typeof toast==='function')toast('Belum bisa memuat isi kitab, perlu internet sekali');
   if(book)openBook(book.id);});
};

;window.__ksReady=true;
try{var _ksBar=document.getElementById('ks-bar');if(_ksBar)_ksBar.remove();
 var _ksQ=window.__ksQueue||[];window.__ksQueue=[];
 _ksQ.forEach(function(fn){try{if(typeof window[fn]==='function')window[fn]();}catch(e){}});}catch(e){}
