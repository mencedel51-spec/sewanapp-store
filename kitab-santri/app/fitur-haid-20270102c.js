/* Chunk fitur haid KITAB SANTRI: dimuat saat ikonnya pertama diketuk,
   bukan saat beranda dibuka. Sumber: app-20270102c.js (bagian haid).
   JANGAN edit di tempat (cache immutable): naikkan nama versi + stub di app inti. */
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

