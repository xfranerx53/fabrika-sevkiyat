/* taslak.js — (v243) 📝 YARIM KALAN FORMLAR SİLİNMEZ + GERİ TUŞU
   Sahibin isteği (24.12.2026): «arkaya basınca pencere kapansın ama iş emrine / nereye ne yazdıysam kalsın».
   GERİ ALMAK İSTERSE: index.html ve sw.js'ten bu dosyayı çıkarmak yeter; öteki dosyalardaki dataset.tsk satırları tek başına bir şey yapmaz.

   Nasıl çalışır: bir form penceresi açılmadan hemen önce kendi kodunda  dialog.dataset.tsk = "yeni" | kayıt no  yazılır.
     - Açılınca ilk hâli (bas) alınır; varsa saklı taslak alanlara geri konur, üstte «📝 Yarım kalan … geri geldi · 🗑 Temizle» şeridi çıkar.
     - Yazdıkça yalnız DEĞİŞEN alanlar bu cihazda saklanır (localStorage, kişiye ve kayda özel): tsk:<uid>:<pencere>:<tsk> = {z, f:{alan:[ilk,yeni]}, e:ek, g}
     - Geri tuşu, dışına dokunma, Esc, Vazgeç/Kapat/✕ → taslak DURUR.  Kaydet/Gönder başarılı olunca kod pencereyi kendisi kapatır → taslak SİLİNİR.
     - Var olan kaydı düzenlerken o arada kayıt başkası tarafından değiştiyse, değişen alana eski taslak YAZILMAZ (sunucudaki kalır).
     - Şifre, dosya ve arama kutuları hiç saklanmaz. Süre: yeni kayıtta 7 gün, düzenlemede 2 gün, miktar yazılan pencerelerde (stok hareketi, teslim alma, depo girişi, elden teslim, kısmi sevk, geri gelen) 12 saat.
   Ek bilgi (fotoğraf, satırlar): taslakEk("pencereId",{al,koy,sonra,olay,haric,dugme,ad}). Pencere dışı tek kutu: taslakAlan(el,ad) / taslakAlanSil(ad). */
(function(){
  if(!window.HTMLDialogElement||!HTMLDialogElement.prototype.showModal)return;
  var P=HTMLDialogElement.prototype,AC=P.showModal,KA=P.close,EK={},iptal=false,GUN=864e5,ON="tsk:";
  var me=function(){try{return user&&user.uid||""}catch(e){return""}};
  var ls={al:function(k){try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}},sil:function(k){try{localStorage.removeItem(k)}catch(e){}},
    yaz:function(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}};
  var yeniMi=function(t){return/^yeni/.test(t)};
  /* v245: miktar yazılan pencerelerde kısa: dünkü miktar ertesi gün yanlışlıkla kaydedilmesin */
  var sure=function(k){return/:(dHar|dTes|dDepo|dElden|dKismi|dGeri):/.test(k)?GUN/2:/:yeni[^:]*$|:a:/.test(k)?7*GUN:2*GUN};
  function temizlik(){try{Object.keys(localStorage).forEach(function(k){if(k.indexOf(ON)!==0)return;var v=ls.al(k);if(!v||Date.now()-(+v.z||0)>sure(k))ls.sil(k)})}catch(e){}}
  temizlik();

  /* ---------- alanlar ---------- */
  function adi(el){if(el.id)return el.type==="radio"?el.id+"*":el.id;var d=el.dataset,k=Object.keys(d).sort().map(function(x){return x+"="+d[x]}).join(";");return k||(el.name?"n:"+el.name+(el.type==="radio"?"="+el.value:""):"")}
  function alanlar(d,ek){return[].filter.call(d.querySelectorAll("input,select,textarea"),function(x){return!/^(file|password|search|button|submit|hidden)$/.test(x.type)&&!x.closest("[data-tskyok]")&&!(ek.haric&&x.closest(ek.haric))&&adi(x)})}
  var kutu=function(x){return x.type==="checkbox"||x.type==="radio"},deg=function(x){return kutu(x)?x.checked:x.value};
  function al(d){var ek=EK[d.id]||d._tskEk||{},f={},e=null;alanlar(d,ek).forEach(function(x){f[adi(x)]=deg(x)});try{e=ek.al?ek.al():null}catch(er){}return{f:f,e:e}}
  function koyAlan(x,v,olay){if(kutu(x)){if(x.checked===!!v)return;x.checked=!!v}else{if(x.value===String(v))return;x.value=v}
    if(olay)["input","change"].forEach(function(t){x.dispatchEvent(new Event(t,{bubbles:true}))})}
  /* olay: değişince başka alan açan formlarda sırayla, olayıyla yazılır; sonra hepsi bir daha sessizce doğrulanır */
  function doldur(d,F,E){var ek=EK[d.id]||d._tskEk||{},w=function(olay){alanlar(d,ek).forEach(function(x){var k=adi(x);if(k in F)koyAlan(x,F[k],olay)})};
    if(ek.koy&&E!==undefined&&E!==null)try{ek.koy(E)}catch(er){}
    if(ek.olay){w(true);w(true)}w(false);if(ek.sonra)try{ek.sonra()}catch(er){}}

  /* ---------- sakla / geri getir ---------- */
  /* v245: satır ve fotoğrafların ilk hâlinin özeti. Düzenlenen kayıtta bunlar o arada başkasınca değiştiyse (ör. sipariş kısmen teslim alındı) eski taslak ÜZERİNE YAZILMAZ */
  function iz32(e){var s=JSON.stringify(e==null?null:e),h=5381;for(var i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))|0;return s.length+"."+h}
  function kaydet(d,son){var t=d._tsk;if(!t)return false;clearTimeout(t.tm);if(me()!==t.uid)return false;var n=al(d),f={},c=0;
    Object.keys(n.f).forEach(function(k){var b=k in t.bas.f?t.bas.f[k]:"";if(n.f[k]!==b&&!(!(k in t.bas.f)&&!n.f[k])){f[k]=[b,n.f[k]];c++}});
    var ed=JSON.stringify(n.e)!==JSON.stringify(t.bas.e);
    if(!c&&!ed){ls.sil(t.key);return false}
    var v={z:Date.now(),f:f,ad:t.ad};if(ed){v.e=n.e;v.eb=t.eb}if(son&&d.querySelector("button.btn:disabled:not([data-tskyok])"))v.g=1; /* kayıt giderken kapatıldı */
    if(!ls.yaz(t.key,v)&&ed){delete v.e;v.fx=1;ls.yaz(t.key,v)} /* yer yetmezse fotoğrafsız sakla */
    return true}
  var zaman=function(z){var d=new Date(z),b=new Date();return(d.toDateString()===b.toDateString()?"bugün ":d.toLocaleDateString("tr-TR",{day:"2-digit",month:"2-digit"})+" ")+d.toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"})};
  function serit(d,ic,ren){var s=d.querySelector(".tskS");if(s)s.remove();s=document.createElement("div");s.className="tskS"+(ren?" "+ren:"");s.setAttribute("data-tskyok","1");s.innerHTML=ic;
    var h=d.querySelector("h3,b"),u=h;while(u&&u.parentNode!==d)u=u.parentNode;if(u)u.after(s);else d.prepend(s);
    var b=s.querySelector("button");if(b)b.onclick=function(){var t=d._tsk;if(!t)return;ls.sil(t.key);doldur(d,t.bas.f,t.bas.e===null?undefined:t.bas.e);s.remove();rozet();if(typeof toast==="function")toast("Form temizlendi.")};return s}
  var esk=function(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})};
  function acildi(d){
    var tk=d.dataset.tsk,u=me();if(d._tasi&&d._tsk0){d._tsk=d._tsk0;d._tasi=0;d._tsk0=null;return} /* «Getir»: aynı yeni form, ilk hâli korunur */
    if(!tk||!u||!d.id){d._tsk=null;return}
    var ek=EK[d.id]||d._tskEk||{},t=d._tsk={key:ON+u+":"+d.id+":"+tk,uid:u,ad:ek.ad||"form",bas:al(d),tm:0};t.eb=iz32(t.bas.e);d._tskSon=null;
    var es=d.querySelector(".tskS");if(es)es.remove();
    var v=ls.al(t.key);if(!v)return;if(Date.now()-v.z>sure(t.key)){ls.sil(t.key);return}
    var F={},cak=0,n=0,yeni=yeniMi(tk),eC=!yeni&&v.e!==undefined&&v.eb!==t.eb;if(eC)delete v.e;Object.keys(v.f||{}).forEach(function(k){var x=v.f[k];if(!yeni&&k in t.bas.f&&t.bas.f[k]!==x[0]&&t.bas.f[k]!==x[1]){cak++;return}F[k]=x[1];n++});
    if(!n&&v.e===undefined&&!eC){ls.sil(t.key);return}
    doldur(d,F,v.e);
    var s="";if(v.g)s="⚠️ <b>Bu form kaydedilirken kapanmıştı.</b> Kaydetmeden önce listede olup olmadığına bakın.";
    else s="📝 <b>Yarım kalan "+esk(t.ad)+" geri geldi</b> · "+zaman(v.z)+(cak?"<br>O arada kayıt değişmiş: "+cak+" alanda güncel bilgi bırakıldı.":"")+(eC?"<br><b>O arada başkası bu kaydı değiştirmiş; "+(ek.eAd||"fotoğraflar")+" güncel hâliyle bırakıldı.</b> Gerekirse değişikliğinizi yeniden yapın.":"")+(v.fx?"<br>Fotoğrafları yeniden ekleyin.":"");
    serit(d,"<span>"+s+'</span><button type="button">🗑 Temizle</button>',v.g||eC?"kr":"")}
  /* kod kapatıyorsa (kayıt başarılı) taslak silinir; kişi kapatıyorsa durur */
  function kapaniyor(d){var t=d._tsk;if(d._tasi)return;
    if(!t){if(!iptal&&d._tskSon){ls.sil(d._tskSon);d._tskSon=null;rozet()}return}
    if(iptal){birak(d);return}
    clearTimeout(t.tm);ls.sil(t.key);d._tsk=null;d._tskSon=null;rozet()}
  function birak(d){var t=d._tsk;if(!t)return;var var_=kaydet(d,true);d._tsk=null;d._tskSon=t.key;if(var_&&typeof toast==="function")toast("📝 Yazdıklarınız silinmedi. Yeniden açınca kaldığınız yerden devam edersiniz.");rozet()}
  window.taslakIptal=function(){iptal=true;setTimeout(function(){iptal=false},0)};
  window.taslakTasi=function(id){var d=document.getElementById(id);if(d&&d._tsk){d._tasi=1;d._tsk0=d._tsk}};
  window.taslakEk=function(id,o){EK[id]=o};
  window.taslakSil=function(d){if(d&&d._tsk){ls.sil(d._tsk.key);d._tsk=null}rozet()};
  P.showModal=function(){var r=AC.apply(this,arguments);try{acildi(this)}catch(e){}try{gecEkle()}catch(e){}return r};
  P.close=function(){try{if(this.open||this._tskSon)kapaniyor(this)}catch(e){}return KA.apply(this,arguments)};
  /* Esc ya da Android geri hareketi pencereyi tarayıcı kapatır: önce «cancel» gelir */
  document.addEventListener("cancel",function(e){var d=e.target;if(d&&d.tagName==="DIALOG"&&d._tsk){kaydet(d)}},true);
  document.addEventListener("close",function(e){var d=e.target;if(!d||d.tagName!=="DIALOG")return;if(!d.open&&d._tsk&&!d._tasi)birak(d);setTimeout(gecCikar,60)},true);
  var KAPAT=/^(Vazgeç|İptal|Kapat|✕|×|✖|✕ Kapat|Geç)$/;
  document.addEventListener("click",function(e){var b=e.target&&e.target.closest&&e.target.closest("button");if(!b)return;var d=b.closest("dialog");if(!d)return;
    if(KAPAT.test(b.textContent.trim()))window.taslakIptal();iz(d,700)},true);
  function iz(d,ms){var t=d&&d._tsk;if(!t)return;clearTimeout(t.tm);t.tm=setTimeout(function(){if(d._tsk===t)kaydet(d)},ms)}
  ["input","change"].forEach(function(o){document.addEventListener(o,function(e){var d=e.target&&e.target.closest&&e.target.closest("dialog");if(d)iz(d,350)},true)});
  function hepsi(){document.querySelectorAll("dialog[open]").forEach(function(d){if(d._tsk)kaydet(d)})}
  document.addEventListener("visibilitychange",function(){if(document.hidden)hepsi()});window.addEventListener("pagehide",hepsi);

  /* ---------- «Yeni …» düğmesinde küçük hatırlatma ---------- */
  function rozet(){var u=me();Object.keys(EK).forEach(function(id){var ek=EK[id],b=ek.dugme&&document.getElementById(ek.dugme);if(!b)return;var v=u&&ls.al(ON+u+":"+id+":yeni"),s=b.querySelector(".tskR"),y="";
      if(v&&Date.now()-v.z<7*GUN){y="📝 Yarım kalan var";try{var m=ek.ozet&&ek.ozet(v);if(m)y="📝 Yarım kalan: "+String(m).slice(0,34)}catch(e){}}
      if(!y){if(s)s.remove();return}if(!s){s=document.createElement("small");s.className="tskR";b.appendChild(s)}if(s.textContent!==y)s.textContent=y})}
  window.taslakRozet=rozet;setInterval(rozet,4000);

  /* ---------- pencere dışı tek kutu (mesaj, not) ve serbest liste (sayım) ---------- */
  var anA=function(a){return ON+me()+":a:"+a};
  window.taslakAlan=function(el,a){if(!el||!me())return;var v=ls.al(anA(a));if(v&&!el.value&&Date.now()-v.z<7*GUN){el.value=v.v;el.dispatchEvent(new Event("input",{bubbles:true}))}
    el.addEventListener("input",function(){if(el.value.trim())ls.yaz(anA(a),{z:Date.now(),v:el.value});else ls.sil(anA(a))})};
  window.taslakAlanSil=function(a){ls.sil(anA(a))};
  window.taslakOku=function(a,ms){var v=ls.al(anA(a));return v&&Date.now()-v.z<(ms||GUN)?v.v:null};
  window.taslakYaz=function(a,v){if(v==null||typeof v==="object"&&!Object.keys(v).length)ls.sil(anA(a));else ls.yaz(anA(a),{z:Date.now(),v:v})};

  /* ---------- GERİ TUŞU: ana menüdeyken pencere açıksa geri tuşu programdan çıkarmasın, pencereyi kapatsın ----------
     (bölüm içindeyken bunu app.js navDurum/popstate zaten yapıyordu) */
  window.gecEkle=gecEkle;
  function gecEkle(){if(typeof history==="undefined"||(history.state&&history.state.mag))return;history.pushState({mag:"dlg"},"")}
  function gecCikar(){if(!(history.state&&history.state.mag==="dlg")||document.querySelector("dialog[open]"))return;
    var app=document.getElementById("vApp"),bm=document.getElementById("bMenu");
    if(app&&!app.classList.contains("hide")&&bm&&!bm.classList.contains("hide"))history.replaceState({mag:"app"},"");
    else if(window.geriSessiz)geriSessiz()}
})();
