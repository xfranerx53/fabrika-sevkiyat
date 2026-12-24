/* kur.js — (v247) 📲 PROGRAMI TELEFONA KUR (sahibin isteği 24.12.2026: gece vardiyası kendi kendine kursun)
   Bağlantı: …/?kur=1 (karekod, WhatsApp daveti). Telefonu tanır:
     Android Chrome → tek düğme (beforeinstallprompt). Chrome bu olayı ancak sayfaya bir kez dokunulup 30 sn kalınca verir; o zamana kadar geri sayım gösterilir, gelmezse elle kurma adımları.
     Android başka tarayıcı / uygulama içi pencere → «Chrome'da aç» (intent).
     iPhone → Apple tek tuşla kurmaya izin vermiyor; resimli adımlar (Paylaş › Ana Ekrana Ekle › Ekle).
     Bilgisayar → karekod.
   Kendiliğinden açılır: ?kur=1 ile gelince ya da telefonda tarayıcıdan GİRİŞ ekranına gelince («Şimdi değil» → 3 gün sormaz). Kurulu programda hiç çıkmaz.
   iPhone'da kurulu programın hafızası Safari'den ayrıdır: şifre kurduktan SONRA, ana ekrandaki programda girilmeli (yoksa iki kez girilir).
   Yönetici Paneli › Kişiler üstünde: 🖨️ karekodlu kâğıt · 📤 WhatsApp · 🔳 karekod. Karekod herkese ⚙️ Ayarlar'ın altında da var.
   window: kurAc(), kurGerekli(), kurKagit(), kurBaglanti(k) */
(function(){
  var U=navigator.userAgent||"",IOS=/iPhone|iPad|iPod/.test(U)||(/Macintosh/.test(U)&&navigator.maxTouchPoints>1),AND=/Android/.test(U),TEL=IOS||AND;
  var ICINDE=AND?/; wv\)|FBAN|FBAV|Instagram|Line\/|MicroMessenger/.test(U):IOS&&(/FBAN|FBAV|Instagram|Line\/|MicroMessenger/.test(U)||!/Safari\//.test(U));
  var CHROME=AND&&!ICINDE&&/Chrome\//.test(U)&&!/SamsungBrowser|OPR\/|OPT\/|EdgA?\/|YaBrowser|MiuiBrowser|HuaweiBrowser|UCBrowser|DuckDuckGo|Brave/.test(U);
  var IOSBASKA=IOS&&/CriOS|FxiOS|EdgiOS|OPiOS|OPT\//.test(U);
  var kurulu=function(){try{return!!navigator.standalone||matchMedia("(display-mode: standalone)").matches}catch(e){return false}};
  var kok=function(){return location.origin+location.pathname.replace(/index\.html$/,"")};
  window.kurBaglanti=function(k){return kok()+"?kur=1"+(k?"#k="+encodeURIComponent(k):"")};
  var ls=function(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
  var olay=null,durum="bekle",t0=0,tm=null,d=null;

  window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();olay=e;if(durum==="bekle"||durum==="elle")durum="hazir";ciz()});
  window.addEventListener("appinstalled",function(){olay=null;durum="tamam";ls("kurSus",String(Date.now()));ciz()});

  var IK={
    paylas:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M8 6.5 12 2.8l4 3.7M7 10H5.5v11h13V10H17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    arti:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    nokta:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="19" r="2" fill="currentColor"/></svg>'};
  var FAB='<img src="apple-touch-icon.png" alt="">';
  var adim=function(n,ik,b,a){return'<li><span class="kN">'+n+'</span><span class="kI">'+ik+'</span><span><b>'+b+'</b>'+(a?'<small>'+a+'</small>':"")+'</span></li>'};
  var son=function(n){return adim(n,FAB,"Ana ekrandaki «Fabrika» simgesinden açın","Kullanıcı adınızı ve şifrenizi <b>orada</b> girin. Sonra «🔔 Aç» deyip bildirime izin verin.")};
  var elle='<ol class="kA">'+adim(1,IK.nokta,"Sağ üstteki ⋮ düğmesine dokunun")+adim(2,"📲","«Ana ekrana ekle» ya da «Uygulamayı yükle»ye dokunun")+adim(3,"✓","«Yükle» deyin")+son(4)+'</ol>';

  function android(){
    if(durum==="tamam")return'<div class="kT"><i>✅</i><b>Kuruldu</b><p>Bu sayfayı kapatın. Ana ekranınızdaki <b>«Fabrika»</b> simgesine dokunun, kullanıcı adı ve şifrenizle girin.</p><p>Simgeyi göremiyorsanız yarım dakika bekleyin ya da telefonun uygulama listesinde «Fabrika» diye arayın.</p></div>';
    if(!CHROME){var y=location.host+location.pathname.replace(/index\.html$/,"");
      return'<p class="kP">Bu bağlantı '+(ICINDE?"başka bir uygulamanın içinde":"Chrome dışında bir tarayıcıda")+' açılmış. En sorunsuzu Chrome ile kurmaktır.</p><a class="btn b3 kB" href="intent://'+y+'?kur=1#Intent;scheme=https;package=com.android.chrome;end">🌐 Chrome\'da aç ve kur</a>'
        +(olay?'<button type="button" class="btn b6 kB" data-kr="yukle">Bu tarayıcıyla kur</button>':'')+'<p class="kK">Düğme çalışmazsa Chrome\'u kendiniz açın ve adres satırına yazın:<br><b>'+esc(y.replace(/\/$/,""))+'</b></p>'}
    if(durum==="yukle")return'<div class="kT"><i>⏳</i><b>Yükleniyor…</b><p>Telefon sorarsa «Yükle» deyin.</p></div>';
    if(olay)return'<p class="kP">Düğmeye basın, telefon sorunca <b>«Yükle»</b> deyin. Hepsi bu.</p><button type="button" class="btn b3 kB kD" data-kr="yukle">📲 Telefona yükle</button><p class="kK">Kurulunca ana ekranınıza «Fabrika» simgesi gelir.</p>';
    if(durum==="elle")return'<p class="kP">Program <b>zaten kuruluysa</b> ana ekranınızda ya da uygulama listenizde «Fabrika» simgesi vardır; oradan açın.<br>Yoksa şöyle kurun:</p>'+elle;
    var s=Math.max(0,30-Math.floor((Date.now()-t0)/1000));
    return'<p class="kP"><b>Bu ekrana bir kez dokunun</b> ve bekleyin. Düğme yeşil olunca basın.</p><button type="button" class="btn b6 kB" disabled>⏳ Hazırlanıyor… <span id="kurS">'+(s||"")+'</span></button><p class="kK">Daha önce kurduysanız beklemeyin: ana ekrandaki «Fabrika» simgesinden açın.</p><details class="kE"><summary>Beklemeden elle kur</summary>'+elle+'</details>'}
  function iphone(){
    if(ICINDE)return'<p class="kP">Bu bağlantı başka bir uygulamanın içinde açılmış; buradan kurulmaz. <b>Safari</b> ile açın:</p><ol class="kA">'+adim(1,"📋","Aşağıdaki düğmeyle adresi kopyalayın")+adim(2,"🧭","Safari'yi açın, adres satırına yapıştırıp gidin")+'</ol><button type="button" class="btn b3 kB" data-kr="kopya">📋 Adresi kopyala</button>';
    return'<ol class="kA">'+(IOSBASKA?adim(1,IK.paylas,"Adres satırındaki «Paylaş» simgesine dokunun","Ekranın üstünde, sağdadır.")
        :adim(1,IK.paylas,"Ekranın altındaki «Paylaş» simgesine dokunun","Göremiyorsanız adres satırının yanındaki düğmeye (••• ya da sayfa simgesi) dokunun, sonra «Paylaş» deyin."))
      +adim(2,IK.arti,"Listeyi kaydırıp «Ana Ekrana Ekle»ye dokunun","Yoksa en alttaki «Eylemleri Düzenle»den ekleyin.")
      +adim(3,"✓","Sağ üstteki «Ekle»ye dokunun","«Web Uygulaması Olarak Aç» yazıyorsa açık kalsın.")+son(4)+'</ol><p class="kK">Şifrenizi burada girmeyin; kurduktan sonra ana ekrandaki programda girin.</p>'}
  function qr(){var q=new window.QRLib(-1,0);q.addData(window.kurBaglanti());q.make();var n=q.getModuleCount(),m=4,z=n+2*m,p="";
    for(var r=0;r<n;r++){var c=0;while(c<n){if(q.isDark(r,c)){var s=c;while(c<n&&q.isDark(r,c))c++;p+="M"+(s+m)+" "+(r+m)+"h"+(c-s)+"v1h-"+(c-s)+"z"}else c++}}
    return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+z+' '+z+'" shape-rendering="crispEdges" role="img" aria-label="Kurulum karekodu"><rect width="'+z+'" height="'+z+'" fill="#fff"/><path d="'+p+'" fill="#000"/></svg>'}
  function karekod(){return'<p class="kP">Kuracak kişi <b>telefonunun kamerasını</b> açıp karekodu okutsun, çıkan bağlantıya dokunsun. Gerisini ekran anlatır.</p><div class="kQ">'+qr()+'</div><p class="kK">'+esc(kok().replace(/^https?:\/\//,"").replace(/\/$/,""))+'</p>'}

  var mod="";
  function kur(){if(d)return d;d=document.createElement("dialog");d.id="dKur";document.body.appendChild(d);
    d.addEventListener("close",function(){clearInterval(tm);tm=null});
    d.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-kr]");if(!b)return;var k=b.dataset.kr;
      if(k==="kapat"){if(TEL&&mod!=="qr")ls("kurGec",String(Date.now()));d.close()}
      else if(k==="yukle")yukle();
      else if(k==="kopya")kopya()});return d}
  async function yukle(){var o=olay;if(!o)return;olay=null;
    try{o.prompt();var c=await o.userChoice;if(durum==="tamam")return;durum=c&&c.outcome==="accepted"?"yukle":olay?"hazir":"elle";ciz();
      if(durum==="yukle")setTimeout(function(){if(durum==="yukle"){durum="tamam";ciz()}},20000)} /* bazı telefonlar appinstalled haberi vermez */
    catch(e){durum="elle";ciz()}}
  async function kopya(){try{await navigator.clipboard.writeText(window.kurBaglanti());toast("✓ Adres kopyalandı")}catch(e){prompt("Adresi kopyalayın:",window.kurBaglanti())}}
  function ciz(){if(!d||!d.open)return;var ic=mod==="qr"||!TEL?karekod():AND?android():iphone(),acik=!!d.querySelector(".kE[open]");
    var h='<div class="kU"><img src="apple-touch-icon.png" alt=""><div><h3>'+(mod==="qr"||!TEL?"Başka telefona kur":"Programı telefonunuza kurun")+'</h3><small>MAG AMBALAJ · Fabrika programı</small></div></div>'+ic
      +'<button type="button" class="kG" data-kr="kapat">'+(mod==="qr"||!TEL?"Kapat":durum==="tamam"&&AND?"Kapat":"Şimdi değil, tarayıcıda devam et")+'</button>';
    if(d._h===h)return;d._h=h;d.innerHTML=h;if(acik){var x=d.querySelector(".kE");if(x)x.open=true}}
  function say(){if(!CHROME||durum!=="bekle"||olay)return;var g=(Date.now()-t0)/1000,s=d.querySelector("#kurS");
    if(g>45){durum="elle";ciz();return}if(s){var y=String(Math.max(0,30-Math.floor(g))||"");if(s.textContent!==y)s.textContent=y}}
  window.kurAc=function(m){kur();if(!d.showModal)return;mod=m||"";d._h="";if(!t0)t0=Date.now();if(!d.open)d.showModal();ciz();clearInterval(tm);tm=setInterval(say,500)};
  /* telefonda tarayıcıdan girmiş, kurmamış (sayim.js şeridi) */
  window.kurGerekli=function(){return TEL&&!kurulu()};

  /* ---------- kendiliğinden açılma ---------- */
  var ist=window.__kur===true||/[?&]kur\b/.test(location.search)||/^#kur\b/.test(location.hash);
  if(ist){try{history.replaceState(history.state,"",location.pathname+(/^#kur/.test(location.hash)?"":location.hash))}catch(e){} /* iPhone ana ekran simgesi hep ana adresi açsın */
    var kk=document.getElementById("lk");if(kk&&kk.value&&!ls("hatirla_k"))ls("hatirla_k",kk.value)} /* Android: kurulan programda kullanıcı adı hazır gelir */
  var dene=0,iv=setInterval(function(){dene++;if(kurulu()||dene>40){clearInterval(iv);return}
    var b=document.getElementById("boot");if(b&&!b.classList.contains("hide"))return;
    if(ist){clearInterval(iv);if(!document.querySelector("dialog[open]"))kurAc();return}
    if(!TEL){clearInterval(iv);return}
    var g=document.getElementById("vLogin");if(!g||g.classList.contains("hide"))return;clearInterval(iv);
    if(Date.now()-(+ls("kurGec")||0)>3*864e5&&!document.querySelector("dialog[open]"))kurAc()},500);

  /* ---------- 🖨️ duvara asılacak kâğıt + paylaşma ---------- */
  window.kurKagitHtml=function(){var a=function(n,t){return'<div class="ka"><i>'+n+'</i><span>'+t+'</span></div>'};
    return'<div class="kkg"><div class="kb"><img src="siparis/logo-mag.png" alt="mag ambalaj"><div><h1>FABRİKA PROGRAMINI<br>TELEFONUNA KUR</h1></div></div>'
      +'<div class="kq"><div class="kqr">'+qr()+'</div><div class="ko"><div><b>1</b><span>Telefonunun kamerasını aç</span></div><div><b>2</b><span>Karekodu okut</span></div><div><b>3</b><span>Çıkan bağlantıya dokun</span></div><div><b>4</b><span>Ekranda yazanı yap</span></div></div></div>'
      +'<div class="kc"><div><h2>ANDROID</h2><small>Samsung, Xiaomi, Oppo, Huawei…</small>'+a(1,"«Hazırlanıyor» yazıyorsa ekrana bir kez dokun, yarım dakika bekle")+a(2,"Yeşil <b>«Telefona yükle»</b> düğmesine bas")+a(3,"Telefon sorunca <b>«Yükle»</b> de")+'</div>'
      +'<div><h2>iPHONE</h2><small>Safari ile</small>'+a(1,"Alttaki <b>Paylaş</b> <span class=\"ks\">"+IK.paylas+"</span> simgesine dokun")+a(2,"Listeyi kaydır, <b>«Ana Ekrana Ekle»</b>ye dokun")+a(3,"Sağ üstte <b>«Ekle»</b>ye dokun")+'</div></div>'
      +'<div class="ks2"><img src="icon-192.png" alt=""><div>Ana ekrandaki <b>«Fabrika»</b> simgesinden aç. Kullanıcı adını ve şifreni yöneticinden al.<br>İlk girişte <b>«🔔 Aç»</b> deyip bildirime izin ver; sana iş gelince telefonun haber verir.</div></div>'
      +'<div class="kf">'+esc(kok().replace(/^https?:\/\//,"").replace(/\/$/,""))+'</div></div>'};
  window.kurKagit=function(){var P=document.getElementById("prn"),s=document.createElement("style"),t=document.title;s.textContent="@media print{@page{size:A4 portrait;margin:0}#prn{height:296mm!important;padding:0!important}}";
    document.head.appendChild(s);P.innerHTML=window.kurKagitHtml();document.title="Fabrika programi kurulum kagidi";
    window.onafterprint=function(){document.title=t;P.innerHTML="";s.remove();window.onafterprint=null};setTimeout(function(){window.print()},400)};
  function paylas(){var m="📲 MAG AMBALAJ fabrika programını telefonunuza kurun:\n"+window.kurBaglanti()+"\n\nBağlantıya dokunun, ekranda yazanı yapın (Android'de «Telefona yükle», iPhone'da Paylaş › Ana Ekrana Ekle).\nSonra ana ekrandaki «Fabrika» simgesinden açın. Kullanıcı adı ve şifrenizi yöneticinizden alın.";
    window.open("https://wa.me/?text="+encodeURIComponent(m),"_blank")}
  document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-kurp]");if(!b)return;var k=b.dataset.kurp;
    if(k==="qr"){var x=document.getElementById("dAyar");if(x&&x.open&&x.contains(b))x.close();kurAc("qr")}else if(k==="kagit")kurKagit();else if(k==="wa")paylas()});
  /* panel: kişinin telefonunda kurulu mu (oturum kayıtlarından; cihaz adında «uygulama» yazar) */
  window.kurTelefonda=function(L){return(L||[]).some(function(x){var c=String((x[1]||{}).cihaz||"");return/Android|iPhone|iPad/.test(c)&&/uygulama/.test(c)})};
})();
