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
  /* v301: çalışana giden her bağlantı ve karekod bu adresi gösterir (sahibin isteği: github kullanıcı adı görünmesin). Eski adresler çalışmaya devam eder: kurulu telefonun oturumu ve bildirimi adrese bağlıdır. */
  var ANA="https://magambalaj.web.app/";
  var kok=function(){return/\.(web\.app|github\.io|firebaseapp\.com)$/.test(location.hostname)?ANA:location.origin+location.pathname.replace(/index\.html$/,"")};
  window.kurBaglanti=function(k){return kok()+"?kur=1"+(k?"#k="+encodeURIComponent(k):"")};
  var ls=function(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
  /* v301: eski bağlantıya (github.io) dokunan ve bu tarayıcıda programı hiç kullanmamış kişi yeni adrese geçer; kullanan ya da kurmuş olan yerinde kalır */
  window.eskiAdres=function(){if(!/\.github\.io$/.test(location.hostname)||kurulu()||ls("hatirla_on")!==null||ls("pushUid"))return false;location.replace(ANA+(window.ILKURL||""));return true};
  try{if(window.__st&&window.__st.auth&&!user)eskiAdres()}catch(e){} /* giriş durumu bu dosyadan önce geldiyse */
  var olay=null,durum="bekle",t0=0,tm=null,d=null;

  window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();olay=e;if(durum==="bekle"||durum==="elle")durum="hazir";ciz()});
  window.addEventListener("appinstalled",function(){olay=null;durum="tamam";ls("kurSus",String(Date.now()));ciz()});

  var IK={
    paylas:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M8 6.5 12 2.8l4 3.7M7 10H5.5v11h13V10H17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    arti:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    nokta:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="19" r="2" fill="currentColor"/></svg>'};
  var FAB='<img src="apple-touch-icon.png" alt="">';
  var adim=function(n,ik,b,a){return'<li><span class="kN">'+n+'</span><span class="kI">'+ik+'</span><span><b>'+b+'</b>'+(a?'<small>'+a+'</small>':"")+'</span></li>'};
  var son=function(n){return adim(n,FAB,"Ana ekrandaki «MAG AMBALAJ» simgesinden açın","Kullanıcı adınızı ve şifrenizi <b>orada</b> girin. Sonra «🔔 Aç» deyip bildirime izin verin.")};
  var elle='<ol class="kA">'+adim(1,IK.nokta,"Sağ üstteki ⋮ düğmesine dokunun")+adim(2,"📲","«Ana ekrana ekle» ya da «Uygulamayı yükle»ye dokunun")+adim(3,"✓","«Yükle» deyin")+son(4)+'</ol>';

  var ring=function(){return'<div class="kRg"><svg viewBox="0 0 140 140" aria-hidden="true"><circle cx="70" cy="70" r="60" fill="none" stroke="#e2e8f0" stroke-width="14"/><circle id="kurR" cx="70" cy="70" r="60" fill="none" stroke="#15803d" stroke-width="14" stroke-linecap="round" stroke-dasharray="377" stroke-dashoffset="377" transform="rotate(-90 70 70)"/></svg><b id="kurS">30</b><span class="kDk">'+kurEl()+'</span></div>'},
    elAlt='<div class="kAe">'+kurEl()+'</div>',yazili=function(h){return'<details class="kE"><summary>Yazılı anlatım</summary>'+h+'</details>'};
  function android(){
    if(durum==="tamam")return'<div class="kT"><i>✅</i><b>Kuruldu</b><p>Bu sayfayı kapatın, ana ekrandaki <b>«MAG AMBALAJ»</b> simgesine dokunun.</p></div><div class="kTek">'+kurSahne("ev_a")+'</div>';
    if(!CHROME){var y=location.host+location.pathname.replace(/index\.html$/,"");
      return'<p class="kP">Chrome ile kurun:</p><a class="btn b3 kB" href="intent://'+y+'?kur=1#Intent;scheme=https;package=com.android.chrome;end">🌐 Chrome\'da aç ve kur</a>'+elAlt
        +(olay?'<button type="button" class="btn b6 kB" data-kr="yukle">Bu tarayıcıyla kur</button>':'')+'<p class="kK">Düğme çalışmazsa Chrome\'u kendiniz açın ve adres satırına yazın:<br><b>'+esc(y.replace(/\/$/,""))+'</b></p>'}
    if(durum==="yukle")return'<div class="kT"><i class="kDon">⏳</i><b>Yükleniyor…</b></div>'+kurSerit(["a_onay","ev_a"],0,2);
    if(olay)return'<button type="button" class="btn b3 kB kD" data-kr="yukle"><b class="kNo">1</b> 📲 Telefona yükle</button>'+elAlt+kurSerit(["a_onay","ev_a"],0,2);
    if(durum==="elle")return'<div class="kOy" data-tur="elle"></div><p class="kK">Daha önce kurulduysa ana ekranda «MAG AMBALAJ» simgesi vardır; oradan açın.</p>'+yazili(elle);
    return'<p class="kP" style="text-align:center"><b>Ekrana bir kez dokunun</b> ve bekleyin</p>'+ring()+kurSerit(["a_yukle","a_onay","ev_a"],1)+'<p class="kK">Daha önce kurduysanız beklemeyin: ana ekrandaki «MAG AMBALAJ» simgesinden açın.</p>'+yazili(elle)}
  function iphone(){
    if(ICINDE)return'<p class="kP">Bu bağlantı başka bir uygulamanın içinde açılmış; buradan kurulmaz. <b>Safari</b> ile açın:</p><ol class="kA">'+adim(1,"📋","Aşağıdaki düğmeyle adresi kopyalayın")+adim(2,"🧭","Safari'yi açın, adres satırına yapıştırıp gidin")+'</ol><button type="button" class="btn b3 kB" data-kr="kopya">📋 Adresi kopyala</button>'+elAlt;
    var t=kurIosTur(U),yeni=t==="ios27"||t==="ios26",n=1,gor="Alt çubukta "+'<span class="kIc">'+IK.paylas+"</span> simgesi görünüyorsa doğrudan ona dokunun.";
    var h='<ol class="kA">'+(t==="iosc"?adim(n++,IK.paylas,"Üstte, adres satırındaki «Paylaş» simgesine dokunun"):t==="ios27"?adim(n++,"≡","Altta, adres satırının solundaki ≡ simgesine dokunun",gor):t==="ios26"?adim(n++,"•••","Altta, adres satırının sağındaki ••• düğmesine dokunun",gor):adim(n++,IK.paylas,"Ekranın altındaki «Paylaş» simgesine dokunun"))
      +(yeni?adim(n++,IK.paylas,"«Paylaş»a dokunun")+adim(n++,"⌄","Sağdaki aşağı ok (⌄) düğmesine dokunun","Yoksa bu adımı geçin."):"")
      +adim(n++,IK.arti,"«Ana Ekrana Ekle»ye dokunun","Görünmüyorsa listeyi yukarı kaydırın.")+adim(n++,"✓","Sağ üstteki «Ekle»ye dokunun","«Web Uygulaması Olarak Aç» yazıyorsa açık kalsın.")+son(n)+'</ol><p class="kK">Şifrenizi burada girmeyin; kurduktan sonra ana ekrandaki programda girin.</p>';
    return'<div class="kOy" data-tur="'+t+'"></div>'+yazili(h)+'<div class="kOkA '+t+'">'+kurOkSvg()+'</div>'}
  function qr(){var q=new window.QRLib(-1,0);q.addData(window.kurBaglanti());q.make();var n=q.getModuleCount(),m=4,z=n+2*m,p="";
    for(var r=0;r<n;r++){var c=0;while(c<n){if(q.isDark(r,c)){var s=c;while(c<n&&q.isDark(r,c))c++;p+="M"+(s+m)+" "+(r+m)+"h"+(c-s)+"v1h-"+(c-s)+"z"}else c++}}
    return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+z+' '+z+'" shape-rendering="crispEdges" role="img" aria-label="Kurulum karekodu"><rect width="'+z+'" height="'+z+'" fill="#fff"/><path d="'+p+'" fill="#000"/></svg>'}
  function karekod(){return'<p class="kP">Kuracak kişi <b>telefonunun kamerasını</b> açıp karekodu okutsun, çıkan bağlantıya dokunsun. Gerisini ekrandaki resimler anlatır.</p><div class="kQ">'+qr()+'</div>'+kurSerit(["okut","baglanti"])}

  var mod="";
  function kur(){if(d)return d;d=document.createElement("dialog");d.id="dKur";document.body.appendChild(d);
    d.addEventListener("close",function(){clearInterval(tm);tm=null;kurDur()});
    d.addEventListener("pointerdown",function(){d.classList.add("dok")}); /* Chrome'un istediği dokunuş yapıldı: «dokun» eli kaybolur */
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
    var h='<div class="kU"><img src="apple-touch-icon.png" alt=""><div><h3>'+(mod==="qr"||!TEL?"Başka telefona kur":"Programı telefonunuza kurun")+'</h3><small>MAG AMBALAJ</small></div></div>'+ic
      +'<button type="button" class="kG" data-kr="kapat">'+(mod==="qr"||!TEL?"Kapat":durum==="tamam"&&AND?"Kapat":window.BILIZ&&typeof user!=="undefined"&&user&&BILIZ.hal()==="kur"?"‹ Geri":"Şimdi değil, tarayıcıda devam et")+'</button>';
    kurDur();d.innerHTML=h;{var oy=d.querySelector(".kOy");if(oy)kurOynat(oy,oy.dataset.tur)}if(acik){var x=d.querySelector(".kE");if(x)x.open=true}}
  function say(){if(!CHROME||durum!=="bekle"||olay)return;var g=(Date.now()-t0)/1000,s=d.querySelector("#kurS");
    if(g>45){durum="elle";ciz();return}{var r=d.querySelector("#kurR");if(r)r.setAttribute("stroke-dashoffset",String(Math.max(0,377-377*Math.min(1,g/30))))}if(s){var y=String(Math.max(0,30-Math.floor(g))||"…");if(s.textContent!==y)s.textContent=y}}
  window.kurAc=function(m){kur();if(!d.showModal)return;mod=m||"";d.classList.remove("dok");if(!t0)t0=Date.now();if(!d.open)d.showModal();ciz();clearInterval(tm);tm=setInterval(say,500)};
  /* telefonda tarayıcıdan girmiş, kurmamış (sayim.js şeridi) */
  window.kurGerekli=function(){return TEL&&!kurulu()};

  /* ---------- kendiliğinden açılma ---------- */
  var ist=window.__kur===true||/[?&]kur\b/.test(location.search)||/^#kur\b/.test(location.hash);
  if(ist){try{history.replaceState(history.state,"",location.pathname+(/^#kur/.test(location.hash)?"":location.hash))}catch(e){} /* iPhone ana ekran simgesi hep ana adresi açsın */
    var kk=document.getElementById("lk");if(kk&&kk.value&&!ls("hatirla_k"))ls("hatirla_k",kk.value)} /* Android: kurulan programda kullanıcı adı hazır gelir */
  var dene=0,iv=setInterval(function(){dene++;if(kurulu()||dene>40){clearInterval(iv);return}
    var b=document.getElementById("boot");if(b&&!b.classList.contains("hide"))return;
    if(window.qrMusteri&&qrMusteri())return; /* v257: karekodu okutan müşteriye kurulum önerilmez */
    if(ist){clearInterval(iv);if(!document.querySelector("dialog[open]"))kurAc();return}
    if(!TEL){clearInterval(iv);return}
    var g=document.getElementById("vLogin");if(!g||g.classList.contains("hide"))return;clearInterval(iv);
    if(Date.now()-(+ls("kurGec")||0)>3*864e5&&!document.querySelector("dialog[open]"))kurAc()},500);

  /* ---------- 🖨️ duvara asılacak kâğıt + paylaşma ---------- */
  /* iki sayfa: "android" ve "iphone". Aynı sayfalar WhatsApp için resim olarak da duruyor (kurulum/android.png, kurulum/iphone.png) */
  window.kurSayfaHtml=function(t){var kr=function(n,c,y){return'<div class="ks"><b class="kNo">'+n+'</b>'+c+'<span>'+y+'</span></div>'},S=function(a){return kurSahne(a,1)},A=t==="android";
    var c3='<div class="kUc">'+kurKirp("i27_1",6,292,228,166)+kurKirp("i26_1",6,292,238,166)+kurKirp("i18_1",6,292,228,166)+'</div>';
    var L=A?[[S("a_bekle"),"Dokun, bekle"],[S("a_yukle"),"Yeşile bas"],[S("a_onay"),"Yükle"],[S("ev_a"),"MAG AMBALAJ'ı aç"],[S("giris_a"),"Ad ve şifre"],[S("bildirim_a"),"İzin ver"]]
      :[[c3,"Hangisi varsa"],[S("i27_2"),"Paylaş"],[S("i_asagi"),"Varsa bas"],[S("i_ekle"),"Ana Ekrana Ekle"],[S("i_tamam"),"Ekle"],[S("ev_i"),"MAG AMBALAJ'ı aç"],[S("giris"),"Ad ve şifre"],[S("bildirim"),"İzin ver"]];
    return'<div class="kkg '+t+'"><div class="kb"><img src="siparis/logo-mag.png" alt="mag ambalaj"><h1>'+(A?"ANDROID":"iPHONE")+'</h1><img class="kbi" src="icon-192.png" alt=""></div>'
      +'<div class="kq"><div class="kqr">'+qr()+'</div><i class="kOk"></i>'+S(A?"okut_a":"okut")+'<i class="kOk"></i>'+S(A?"baglanti_a":"baglanti")+'</div>'
      +'<div class="kg">'+L.map(function(x,k){return kr(k+1,x[0],x[1])}).join("")+'</div></div>'};
  window.kurKagitHtml=function(){return kurSayfaHtml("android")+kurSayfaHtml("iphone")};
  window.kurKagit=function(html,ad){var P=document.getElementById("prn"),s=document.createElement("style"),t=document.title;s.textContent="@media print{@page{size:A4 portrait;margin:0}#prn{height:auto!important;overflow:visible!important;padding:0!important}}";
    document.head.appendChild(s);P.innerHTML=html||window.kurKagitHtml();document.title=ad||"MAG AMBALAJ kurulum kagidi";
    window.onafterprint=function(){document.title=t;P.innerHTML="";s.remove();window.onafterprint=null};setTimeout(function(){window.print()},400)};
  function paylas(){var m="📲 MAG AMBALAJ programını telefonunuza kurun:\n"+window.kurBaglanti()+"\n\nBağlantıya dokunun, ekranda yazanı yapın (Android'de «Telefona yükle», iPhone'da Paylaş › Ana Ekrana Ekle).\nSonra ana ekrandaki «MAG AMBALAJ» simgesinden açın. Kullanıcı adı ve şifrenizi yöneticinizden alın.";
    window.open("https://wa.me/?text="+encodeURIComponent(m),"_blank")}
  document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-kurp]");if(!b)return;var k=b.dataset.kurp;
    if(k==="qr"){var x=document.getElementById("dAyar");if(x&&x.open&&x.contains(b))x.close();kurAc("qr")}else if(k==="kagit")kurKagit();else if(k==="wa")paylas();else if(k==="resim")resimler(b)});
  /* resimli anlatım: telefonda WhatsApp'a doğrudan, bilgisayarda indirilir */
  async function resimler(b){b.disabled=true;try{var A=["android","iphone"],F=await Promise.all(A.map(async function(a){var r=await fetch("kurulum/"+a+".png");if(!r.ok)throw new Error("Resim alınamadı");return new File([await r.blob()],"Telefona kurulum - "+(a==="android"?"Android":"iPhone")+".png",{type:"image/png"})}));
      if(TEL&&navigator.canShare&&navigator.canShare({files:F})){try{await navigator.share({files:F,text:window.kurBaglanti()})}catch(e){if(e.name!=="AbortError")throw e}}
      else{F.forEach(function(f){var a=document.createElement("a");a.href=URL.createObjectURL(f);a.download=f.name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},60000)});toast("✓ İki resim indirildi; WhatsApp'a ekleyip gönderin")}}
    catch(e){toast("⚠️ "+(e.message||e))}b.disabled=false}
  /* panel: kişinin telefonunda kurulu mu (oturum kayıtlarından; cihaz adında «uygulama» yazar) */
  window.kurTelefonda=function(L){return(L||[]).some(function(x){var c=String((x[1]||{}).cihaz||"");return/Android|iPhone|iPad/.test(c)&&/uygulama/.test(c)})};
})();
