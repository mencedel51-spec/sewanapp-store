/* Chunk fitur nahwu KITAB SANTRI: dimuat saat ikonnya pertama diketuk,
   bukan saat beranda dibuka. Sumber: app-20270102c.js (bagian nahwu).
   JANGAN edit di tempat (cache immutable): naikkan nama versi + stub di app inti. */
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

