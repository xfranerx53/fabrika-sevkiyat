window.addEventListener("error",function(e){if(window.ACILIS&&!window.__acildi)return; /* v285: açılış yarım kaldıysa ekranı acilis.js yönetir */var b=document.getElementById("boot");if(b&&!b.classList.contains("hide"))b.textContent="Hata: "+e.message+" (satır "+e.lineno+")"});
/* ============ AYAR: Firebase Console > Proje ayarları > Web uygulaması'ndan kopyalayın ============ */
const CFG={
  apiKey:"AIzaSyA_ZyOtWAvaYQvU8KaJnAJZK1s4Qd80FtU",
  authDomain:"sevkiyat-fc22b.firebaseapp.com",
  databaseURL:"https://sevkiyat-fc22b-default-rtdb.firebaseio.com",
  projectId:"sevkiyat-fc22b",
  storageBucket:"sevkiyat-fc22b.firebasestorage.app",
  messagingSenderId:"449531312842",
  appId:"1:449531312842:web:33e750da974679f87f1233"
};
/* ================================================================================================= */
const $=id=>document.getElementById(id);
/* ===== Ortak arama / filtre / tarih aralığı (tüm listeler aynı motoru kullanır) =====
   - Türkçe karakter duyarsız: "izmir" = "İzmir", "sut" = "süt"
   - Çok kelime: hepsi geçmeli ("koli 40" gibi)
   - Tarih aralığı: başlangıç/bitiş dahil, ters girilirse otomatik düzeltilir
   - "Filtreleri temizle" düğmesi + sonuç sayısı */
const trn=s=>String(s==null?"":s).toLocaleLowerCase("tr-TR").replace(/ı/g,"i").replace(/ş/g,"s").replace(/ç/g,"c").replace(/ğ/g,"g").replace(/ö/g,"o").replace(/ü/g,"u").normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const TRZ="Europe/Istanbul",_trf=new Intl.DateTimeFormat("en-CA",{timeZone:TRZ,year:"numeric",month:"2-digit",day:"2-digit"});
const trIso=ms=>{const p=_trf.formatToParts(new Date(ms)),g=t=>p.find(x=>x.type===t).value;return g("year")+"-"+g("month")+"-"+g("day")};
const gun=v=>{if(!v)return"";if(typeof v==="string"&&/^\d{4}-\d{2}-\d{2}/.test(v))return v.slice(0,10);const n=+v;return n?trIso(n):""};
const FB={};
function fbKur(q,o){o=o||{};const inp=$(q);if(!inp||FB[q])return;
  const box=inp.closest(".filter");let d1=o.d1,d2=o.d2,r=null;
  if(!d1){r=document.createElement("div");r.className="fbar";
    r.innerHTML=`<div><label>Başlangıç${o.etiket?" · "+o.etiket:""}</label><input type="date" id="${q}D1"></div><div><label>Bitiş</label><input type="date" id="${q}D2"></div>`;
    inp.insertAdjacentElement("afterend",r);d1=q+"D1";d2=q+"D2"}
  const x=document.createElement("div");x.className="fbar2";
  x.innerHTML=`<span id="${q}N"></span><button type="button" class="btn b6 sm hide" id="${q}X" style="width:auto;margin:0">✕ Filtreleri temizle</button>`;
  if(box)box.appendChild(x);else r.insertAdjacentElement("afterend",x);
  if(!r)r=$(d1).parentElement.parentElement;
  if(r){r.classList.add("hide");const t=document.createElement("button"),w=document.createElement("div");t.type="button";t.className="btn b6 fbTar";t.innerHTML=q==="uq"?"⚙️<small>Süz</small>":"📅<small>Tarih</small>";t.title=q==="uq"?"Tarihe ve makineye göre süz":"Tarihe göre süz";t.setAttribute("aria-label",t.title);t.onclick=()=>{r.classList.toggle("hide");if(q==="uq")$("pUr").classList.toggle("suz",!r.classList.contains("hide"))};w.className="fbAra";inp.before(w);w.append(inp,t)} /* v215: sade */
  FB[q]={d1,d2,sel:o.sel||[],say:!o.nocount};
  const fn=()=>o.fn();
  /* v266: aramadan sonra listeye İLK dokunuş boşa gidiyordu: parmak basınca kutu «change» verip listeyi yeniden çiziyor, dokunulan kart yok oluyordu → değer değişmediyse yeniden çizilmez */
  [q,d1,d2].concat(o.sel||[]).forEach(i=>{const e=$(i);let son=e.value;e.addEventListener("input",()=>{son=e.value;fn()});e.addEventListener("change",()=>{if(e.value===son)return;son=e.value;fn()})});
  $(q+"X").onclick=()=>{inp.value="";$(d1).value="";$(d2).value="";(o.sel||[]).forEach(i=>$(i).value="");fn();inp.focus()}}
function fbDurum(q){const f=FB[q];if(!f)return{w:[],a:"",b:"",aktif:false};
  const w=trn($(q).value).trim().split(/\s+/).filter(Boolean);let a=$(f.d1).value,b=$(f.d2).value;
  if(a&&b&&a>b){const t=a;a=b;b=t}
  return{w,a,b,aktif:!!(w.length||a||b||f.sel.some(i=>$(i).value))}}
function fbEsles(st,alanlar,tarih){
  if(st.w.length){const h=trn(alanlar.join(" "));if(!st.w.every(t=>h.includes(t)))return false}
  if(st.a||st.b){const g=gun(tarih);if(!g||(st.a&&g<st.a)||(st.b&&g>st.b))return false}
  return true}
function fbSay(q,n,top,ad){const f=FB[q];if(!f)return;const st=fbDurum(q);$(q+"X").classList.toggle("hide",!st.aktif);$(q+"X").parentNode.classList.toggle("hide",!st.aktif); /* v224: sayı yalnız süzünce */
  if(f.say)$(q+"N").textContent=st.aktif?n+" / "+top+" "+(ad||"kayıt"):top+" "+(ad||"kayıt")}
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=n=>Number(n||0).toLocaleString("tr-TR",{maximumFractionDigits:2});
const trDate=s=>{const p=(s||"").split("-");return p.length===3?`${p[2]}.${p[1]}.${p[0]}`:"-"};
/* v124: mesaj açık pencerelerin (dialog) ÜSTÜNDE görünsün diye «popover» (üst katman) kullanılır; uzun mesaj daha uzun kalır */
function toast(m){const t=$("toast");t.textContent=m;
  try{if(t.showPopover){if(!t.hasAttribute("popover"))t.setAttribute("popover","manual");if(t.matches(":popover-open"))t.hidePopover();t.showPopover()}}catch(e){}
  t.classList.add("on");clearTimeout(toast.h);toast.h=setTimeout(()=>{t.classList.remove("on");setTimeout(()=>{try{if(!t.classList.contains("on")&&t.matches(":popover-open"))t.hidePopover()}catch(e){}},250)},Math.max(2800,String(m).length*70))}
function safeUrl(s){try{const u=new URL(s);return(u.protocol==="http:"||u.protocol==="https:")?u.href:""}catch(e){return""}}
function errText(e){const m={"auth/email-already-in-use":"Bu kullanıcı adı zaten alınmış.","auth/wrong-password":"Kullanıcı adı veya şifre hatalı.","auth/user-not-found":"Kullanıcı adı veya şifre hatalı.","auth/invalid-credential":"Kullanıcı adı veya şifre hatalı.","auth/weak-password":"Şifre en az 6 karakter olmalı.","auth/too-many-requests":"Çok fazla deneme. Biraz bekleyin.","auth/network-request-failed":"İnternet bağlantısı yok.","PERMISSION_DENIED":"Bu işlem için yetkiniz yok."};const ms=e.message||"";
  if(e.code==="auth/too-many-requests"||/TOO_MANY_ATTEMPTS|unusual activity/i.test(ms))return "Çok fazla yanlış deneme oldu; telefon bir süre kilitlendi. 10-15 dakika bekleyin. Şifrenizi hatırlamıyorsanız «Şifremi unuttum»a basın, yöneticinize haber gider."; /* v240: eskiden «API anahtarı izin vermiyor» yazıyordu */
  if(/EMAIL_EXISTS/.test(ms)||e.code==="auth/email-already-in-use")return "Bu kullanıcı adı zaten alınmış.";
  if(/ADMIN_ONLY_OPERATION|OPERATION_NOT_ALLOWED/.test(ms)||e.code==="auth/operation-not-allowed"||e.code==="auth/admin-restricted-operation")return "Yeni kayıt Firebase tarafında kapalı. Firebase > Authentication > Settings > User actions bölümünde 'Enable create (sign-up)' açık olmalı.";
  if(/WEAK_PASSWORD/.test(ms))return "Şifre en az 6 karakter olmalı.";
  if(/INVALID_EMAIL/.test(ms))return "Kullanıcı adı geçersiz (sadece harf, rakam, . _ - kullanın).";
  if(/API_KEY|API key|referer|blocked/i.test(ms))return "Firebase API anahtarı bu siteye izin vermiyor. Google Cloud > API ve Hizmetler > Kimlik Bilgileri bölümünde anahtarın site kısıtlamasını kontrol edin.";
  if(/INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|EMAIL_NOT_FOUND/.test(ms))return "Kullanıcı adı veya şifre hatalı (ya da bu kullanıcı kayıtlı değil).";return m[e.code]||m[ms.split(":")[0]]||ms}

if(CFG.apiKey.startsWith("BURAYA")){
  document.body.innerHTML='<div style="padding:24px;font-size:19px"><b>Ayar eksik.</b><br><br>Dosyanın içindeki <code>CFG</code> bölümüne Firebase apiKey ve appId değerlerini yazın.</div>';
  throw new Error("Firebase ayarı eksik");
}
if(window.top!==window.self){document.body.innerHTML="";throw new Error("gömülü açılamaz")} /* v257: başka bir sitenin içine gömülüp sahte ekran yapılamasın */
window.__st={sdk:typeof firebase!=="undefined",init:0,auth:0,t0:Date.now()};
function bootMsg(m,tani){const b=$("boot");b.classList.remove("hide","yuk");
  let h="<b>Uygulama açılamadı</b><br><br>"+esc(m);
  if(tani){const S=window.__st||{};
    h+='<br><br><small style="line-height:1.6">Tanı: Firebase yüklendi: '+(S.sdk?"evet":"HAYIR")+' · başlatıldı: '+(S.init?"evet":"HAYIR")+' · giriş yanıtı: '+(S.auth?"geldi":"GELMEDİ")+' · çevrimiçi: '+(navigator.onLine?"evet":"HAYIR")+' · veritabanı yanıtı: '+(S.db?"geldi":"GELMEDİ")+(S.tok?' · oturum yenileme: '+esc(S.tok):'')+'</small><br><br><button class="btn b3" id="bootOut" type="button">🚪 Çıkış yap ve giriş ekranına dön</button><br><br><button class="btn b3" id="bootFix" type="button">🔄 Önbelleği temizle ve yeniden dene</button>'}
  b.innerHTML=h;
  const o=document.getElementById("bootOut");
  if(o)o.onclick=async()=>{try{await Promise.race([auth.signOut(),new Promise(r=>setTimeout(r,4000))])}catch(e){}location.href=location.pathname+"?t="+Date.now()};
  const f=document.getElementById("bootFix");
  if(f)f.onclick=async()=>{try{const r=await navigator.serviceWorker.getRegistrations();await Promise.all(r.map(x=>x.unregister()));const k=await caches.keys();await Promise.all(k.map(x=>caches.delete(x)))}catch(e){}location.href=location.pathname+"?t="+Date.now()}}
window.addEventListener("error",e=>{if(window.ACILIS&&!window.__acildi)return;if(["vLogin","vWait","vMenu","vApp"].every(x=>$(x).classList.contains("hide")))bootMsg(e.message||"Bilinmeyen hata")});
/* v268: Firebase dosyaları sitenin kendi lib/ klasöründen gelir ve telefonda saklanır (sw.js). Eksik gelirse yeniden denemeyi acilis.js yapar (v285). */
if(typeof firebase==="undefined"||!firebase.auth||!firebase.database)throw new Error("firebase yok");
if(!/^https?:$/.test(location.protocol))bootMsg("Uygulama dosyadan açılmış ("+location.protocol+"). Giriş sistemi sadece internet adresi (https) üzerinden çalışır.");
setTimeout(async()=>{
  if(!ekBek&&!($("boot").classList.contains("hide"))&&$("boot").textContent==="Yükleniyor..."){
    /* giriş yanıtı geldiyse ama veritabanı susuyorsa: oturum anahtarını yenilemeyi sına, bağlantıyı tazele */
    const S=window.__st;
    try{
      if(auth.currentUser){
        S.tok=await Promise.race([auth.currentUser.getIdToken(true).then(()=>"tamam"),new Promise(r=>setTimeout(()=>r("zaman aşımı"),6000))]);
        try{db.goOffline();db.goOnline()}catch(_){}
        await new Promise(r=>setTimeout(r,5000));
      }
    }catch(e){S.tok="hata: "+(e.code||e.message||"")}
    if(!$("boot").classList.contains("hide"))bootMsg("Sunucuya bağlanılamadı. İnternet bağlantısını ve Firebase ayarlarını kontrol edin.",true)
  }
},10000);
/* Wi-Fi <-> mobil veri geçişinde takılmayı önlemek için: Firebase'in önbelleğe aldığı sunucu adı her açılışta silinir */
try{Object.keys(localStorage).forEach(k=>{if(k.indexOf("firebase:host:")===0)localStorage.removeItem(k)})}catch(_){}
/* v259: 👁 ana yönetici bir çalışanın hesabını açtıysa (kisi.js) bu sekmede ayrı bir Firebase uygulaması kullanılır; asıl oturum olduğu gibi durur */
const KISI=(()=>{try{const k=JSON.parse(sessionStorage.getItem("kisiMod")||"null");return k&&k.uid?k:null}catch(e){return null}})();window.KISI=KISI;
if(KISI){const K=firebase.initializeApp(CFG,"kisi"),A=firebase.auth,D=firebase.database;[["auth",()=>K.auth(),A],["database",()=>K.database(),D]].forEach(x=>Object.defineProperty(firebase,x[0],{value:Object.assign(x[1],x[2]),configurable:true,writable:true}))}
else firebase.initializeApp(CFG);
window.__st.init=1;
const auth=firebase.auth(),db=firebase.database();
try{localStorage.removeItem("fbPoll")}catch(_){} /* v85'te yanlışlıkla açılan uzun-sorgu işareti silinir */
try{firebase.database.INTERNAL.forceWebSockets()}catch(_){} /* uzun-sorgu CSP'ye takılır; sadece WebSocket */
let fbFn=null;
/* Cloud Functions bileşeni yalnızca gerektiğinde (yönetici şifre sıfırlama) yüklenir */
function fnYukle(){if(fbFn)return Promise.resolve(fbFn);
  return new Promise((ok,no)=>{const sc=document.createElement("script");sc.src="https://www.gstatic.com/firebasejs/8.10.1/firebase-functions.js";
    sc.onload=()=>{try{fbFn=firebase.functions();ok(fbFn)}catch(e){no(e)}};sc.onerror=()=>no(new Error("Fonksiyon bileşeni yüklenemedi."));document.head.appendChild(sc)})}

const MODS={
 sevk:{yol:"urunler",baslik:"SEVKİYAT",tab:["HAZIR ÜRÜN","SEVK EDİLECEK","SEVK EDİLEN"],rozet:["HAZIR STOK","SEVK EDİLECEK","SEVK EDİLDİ"],ileri:["➡️ Sevk Listesine Al","✓ Teslim Edildi"],geri:["↩️ Hazır Ürünlere Geri Al","↩️ Sevk Edilecek'e Geri Al"],sec:["SEVKİYATA HAZIR","SEVK EDİLECEK"],kayit:"+ STOĞA EKLENENİ KAYDET",teslim:"Teslim eden",mu:"Müşteri"},
 stok:{yol:"stok",baslik:"STOK",tab:["STOKTAKİ ÜRÜNLER","KULLANIMA AYRILANLAR","KULLANILANLAR"],rozet:["STOKTA","KULLANIMA AYRILDI","KULLANILDI"],ileri:["➡️ Kullanıma Ayır","✓ Kullanıldı"],geri:["↩️ Stoka Geri Al","↩️ Kullanıma Ayrılana Geri Al"],sec:["STOKTA","KULLANIMA AYRILDI"],kayit:"+ STOĞA EKLE",teslim:"İşlemi yapan",mu:"Tedarikçi / Firma"}
};
let mod="sevk";const M=()=>MODS[mod];
let user=null,rec=null,recRef=null,uRef=null,started=false,menuOk=false;
let urunler=[],limit=60,tab="hazir",editId="",fotos=[],stream=null,irsHedef=null;
/* v257: menü/bölüm ekranı YARIM görünmez. Eskiden giriş yanıtı, kalan dosyalar inmeden geliyor; menü birkaç saniye eski tek sütun hâliyle ve eksik
   düğmelerle duruyordu. Artık bütün dosyalar çalışana kadar «Yükleniyor» kalır (en çok 30 sn); düğmeleri ekleyen modüller işlerini menuIs'e yazar,
   menuSon (kolay.js) düzeni kurar: hepsi ekrana çizilmeden ÖNCE, aynı anda çalışır. */
let ekHazir=false,ekBek=null,ekSay=0;
const menuDuzen=()=>[...(window.menuIs||[]),window.menuSon].forEach(f=>{try{if(f)f()}catch(e){}});
const goster=v=>{$("boot").classList.add("hide");["vLogin","vWait","vMenu","vApp"].forEach(x=>$(x).classList.toggle("hide",x!==v));navDurum(v);if(v==="vMenu"||v==="vApp")menuDuzen()};
const ekAc=()=>{ekHazir=true;if(ekBek){const v=ekBek;ekBek=null;goster(v)}};
const ekDene=()=>{if(ekHazir||!ekBek)return;ekSay++;
  if(document.readyState==="loading"&&ekSay<600)return setTimeout(ekDene,50);
  if(ekSay<600)ekSay=600;menuDuzen(); /* sayım şeridinin verisi de gelsin (en çok 0,8 sn): sonradan araya girip menüyü kaydırmasın */
  if(window.sayimHazir&&!sayimHazir()&&ekSay<616)return setTimeout(ekDene,50);ekAc()};
document.addEventListener("DOMContentLoaded",()=>setTimeout(ekDene,0));
const show=v=>{if((v==="vMenu"||v==="vApp")&&!ekHazir){const ilk=!ekBek;ekBek=v;if(ilk)ekDene();return}ekBek=null;goster(v)};
/* v183: telefonun GERİ tuşu — bir bölümdeyken (vApp) geri → önce açık pencere kapanır, sonra ana menüye döner; menüdeyken geri uygulamadan çıkar.
   Bölüme girince geçmişe bir kayıt eklenir; menüye dönülünce o kayıt geri alınır. */
let navGeri=false;
/* v243: ana menüde pencere açılınca da kayıt eklenir ({mag:"dlg"}, taslak.js) → geri tuşu programdan çıkarmaz, pencereyi kapatır */
/* v253: history.back() hemen olmaz; iki pencere aynı anda kapanınca iki kez «geri» gidip programdan çıkılıyordu → biri sürerken ikincisi yok sayılır.
   Kaydırma yeri tarayıcıya bırakılmaz (pencere kapanınca liste eski yerine zıplıyordu) */
try{history.scrollRestoration="manual"}catch(e){}
window.geriSessiz=()=>{if(navGeri)return;navGeri=true;setTimeout(()=>{navGeri=false},1500);history.back()};
function navDurum(v){try{const m=history.state&&history.state.mag,ust=m==="app";
  if(v==="vApp"){if(!ust&&!$("bMenu").classList.contains("hide"))history[m==="dlg"?"replaceState":"pushState"]({mag:"app"},"")}
  else if(ust)geriSessiz()}catch(e){}}
window.addEventListener("popstate",()=>{if(navGeri){navGeri=false;if(window.gecEkle&&document.querySelector("dialog[open]"))gecEkle();return}
  const app=!$("vApp").classList.contains("hide"),dl=[...document.querySelectorAll("dialog[open]")].pop();
  if(dl){try{if(window.taslakIptal)taslakIptal();dl.close()}catch(e){}try{if(app&&!$("bMenu").classList.contains("hide"))history.pushState({mag:"app"},"");else if(document.querySelector("dialog[open]"))history.pushState({mag:"dlg"},"")}catch(e){}return}
  if(app&&!$("bMenu").classList.contains("hide")){menuOk=false;show("vMenu");window.scrollTo(0,0);if(window.panoGoster)window.panoGoster()}});
const adS=()=>`${rec.ad} (${rec.rol})`,ad=()=>rec?(KISI?KISI.yon+" ➜ ":"")+adS():"Bilinmiyor"; /* v259: başkasının hesabındayken yapılan işte girenin adı da yazar */
const isAdmin=()=>!!(rec&&rec.yonetici===true&&rec.onay===true);
/* v191: ANA YÖNETİCİ = ÖMER BOSTAN (@mag). Hesabı başka yönetici engelleyemez/silemez/yöneticiliğini alamaz/şifresini değiştiremez (rules.json aynı uid'yi kilitler). */
const ANA_UID="ejEWsJWKvwakvYJ1bK3akWC6utJ2";window.ANA_UID=ANA_UID;
const ARACLAR={isuzu:"Isuzu Kamyon (34 DFV 172)",ford:"Ford Minibüs (34 EOM 772)"};
/* v202: araç taşıma sınırı (kg) ve doluluk çubuğu — beyaz → sarı → turuncu → kırmızı */
const ARAC_KAP={isuzu:5500,ford:3000};window.ARAC_KAP=ARAC_KAP;window.ARACLAR=ARACLAR;
function yukRenk(p){const S=[[0,[255,255,255]],[50,[250,204,21]],[75,[249,115,22]],[90,[220,38,38]]];p=Math.max(0,Math.min(100,p));
  for(let i=1;i<S.length;i++)if(p<=S[i][0]){const a=S[i-1],b=S[i],t=(p-a[0])/(b[0]-a[0]);return"rgb("+a[1].map((v,j)=>Math.round(v+(b[1][j]-v)*t)).join(",")+")"}return"rgb(220,38,38)"}
function yukBar(kg,kap,ince){kg=+kg||0;const p=kap?kg/kap*100:0,r=yukRenk(p),fz=kg-kap,yz=Math.round(p);
  return `<div style="margin:${ince?"4px 0 0":"6px 0 8px"}">${ince?"":`<div style="display:flex;justify-content:space-between;font-weight:800;font-size:15px;color:#1f2937;margin-bottom:4px"><span>${esc(fmt(Math.round(kg)))} / ${esc(fmt(kap))} kg</span><span style="color:${p>=90?"#b91c1c":p>=75?"#c2410c":"#334155"}">%${yz}${fz>0?" · ⚠️ "+esc(fmt(Math.round(fz)))+" kg FAZLA":""}</span></div>`}<div style="height:${ince?8:14}px;border-radius:99px;background:#f1f5f9;border:1px solid #cbd5e1;overflow:hidden"><div style="height:100%;width:${Math.min(100,p).toFixed(1)}%;background:linear-gradient(90deg,#ffffff,${r});border-radius:99px;transition:width .3s"></div></div>${ince?`<small style="display:block;margin-top:2px">${esc(fmt(Math.round(kg)))} / ${esc(fmt(kap))} kg · %${yz}</small>`:""}</div>`}
window.yukBar=yukBar;

/* ===================== YETKİ TABLOSU (adım 1) =====================
   Hangi rol hangi bölümü görür, hangi aşamayı ilerletir, hangi işlemi yapar — TEK yerde.
   YETKI_UYGULA=false yapılırsa uygulama eskisi gibi çalışır (herkes her şeyi görür). Adım 3 ile true: bölüm görünürlüğü uygulanır.
   Yönetici (rec.yonetici) her zaman her şeye sahiptir.
   mod   : görebildiği bölümler  (sevk | stok | is | rap)
   asama : ilerletebildiği iş emri aşamaları (etiket | ekstruder | baski | kesim | depo)
   ana   : girişte doğrudan açılacak bölüm (yoksa menü gelir)
   goster: iş emirlerinde görebildiği aşamalar (yoksa hepsi)
   isAc/isDuzenle/geriAl/isSil/fiyat : işlem yetkileri */
const YETKI_UYGULA=true;
const YETKI={
  "Depo Görevlisi":     {mod:["is","uretim","stok","sevk"],asama:["etiket","depo"],          isAc:true, isDuzenle:true, geriAl:false,isSil:false,fiyat:false},
  "Sevkiyat Sorumlusu": {mod:["sevk"],            asama:[],                         isAc:false,isDuzenle:false,geriAl:false,isSil:false,fiyat:false},
  "Ekstruder Operatörü":{mod:["uretim"],              asama:["ekstruder"],ana:"uretim",     isAc:false,isDuzenle:false,geriAl:false,isSil:false,fiyat:false},
  "Matbaa Operatörü":   {mod:["uretim"],              asama:["baski"],    ana:"uretim",     isAc:false,isDuzenle:false,geriAl:false,isSil:false,fiyat:false},
  "Kesim Operatörü":    {mod:["uretim"],              asama:["kesim"],    ana:"uretim",     isAc:false,isDuzenle:false,geriAl:false,isSil:false,fiyat:false},
  "Muhasebe":           {mod:["is","uretim","stok","sevk","rap","tah","granul"], asama:["etiket","depo"],          isAc:true, isDuzenle:true, geriAl:true, isSil:true, fiyat:true}
};
const yRol=()=>(rec&&YETKI[rec.rol])||null;
const yAcik=()=>isAdmin()||!YETKI_UYGULA;                       /* kısıtlama kapalıysa / yöneticiyse serbest */
const iz=k=>{const v=rec&&rec.izin?rec.izin[k]:undefined;return typeof v==="boolean"?v:undefined}; /* adım 4: kişiye özel izin (yoksa rol şablonu geçerli) */
const modGor0=m=>yAcik()||(iz(m)!==undefined?iz(m):!!(yRol()&&yRol().mod.includes(m)));
/* bölümü görebilir mi. "dos" (Dosyalar) ayrı izin değildir: okuma yetkisi rules.json ile aynı → sevk veya raporlar */
/* v127: Sevkiyat Sorumlusu (şoför) Dosyalar'ı görmez (onaylı arşiv ofisin işi); yönetici ona özel «Sevkiyat» iznini elle açarsa yine görmez, «Raporlar» izni verilirse görür */
/* v220: STOK iki kademeli. stokTam = her şey (yönetici, depo, muhasebe ya da «Stok & sipariş» özel izni).
   stokSay = yalnız miktar (sayım, giriş, çıkış): operatör ve Sevkiyat Sorumlusu yalnız KENDİ bölümünün kalemlerinde. Sipariş/tedarikçi/düzenleme yok. rules.json stokKalem/$id/mik ile aynı. */
const OP_BOLUM={"Ekstruder Operatörü":"ekstruder","Matbaa Operatörü":"baski","Kesim Operatörü":"kesim","Sevkiyat Sorumlusu":"sevk"};
const stokTam=()=>modGor0("stok"),stokBolum=()=>(rec&&OP_BOLUM[rec.rol])||null;
/* v241: SEVKİYAT da artık yalnız kendi kalemlerini görür ve sayar (bolum «sevk»: palet streç kolileri, streç masuraları — sahibin isteği 24.12.2026; v276: satış ürünlerindeki STREÇ FİLM de, 28.12.2026; 30'luk kraft 25.12'de kesime geçti; hammadde/granül v243'te yöneticiye geçti) */
const stokSay=()=>!stokTam()&&!!rec&&rec.onay===true&&iz("stok")!==false&&!!stokBolum();
const sofor=()=>!isAdmin()&&!!rec&&rec.rol==="Sevkiyat Sorumlusu";
const modGor=m=>m==="stok"?(stokTam()||stokSay()):m==="mal"?isAdmin():m==="etiket"?asamaYap("etiket")&&(modGor0("is")||modGor0("uretim")):m==="dos"?((modGor0("sevk")&&!sofor())||modGor0("rap")):modGor0(m);
/* Tahsilat + Talimatlar: sevkiyat yetkisi olan VEYA ayrı "tah" izni olan (örn. Muhasebe) görür. rules.json ile aynı */
const tahGor=()=>modGor("sevk")||modGor("tah"); /* TALİMATLAR görünür mü (sevkiyat ekibi + muhasebe) */
/* v128: TAHSİLAT (para) yalnız muhasebe («tah» izni), Sevkiyat Sorumlusu (sahada tahsil eden) ve yönetici. Depo Görevlisi artık görmez.
   Bir kişiye ayrıca açmak için: Yönetici > Kullanıcılar > Kişiye özel izinler > «Tahsilat & talimat». rules.json tahsilatlar ile aynı. */
const tahsilatGor=()=>modGor("tah")||(!!rec&&rec.onay===true&&rec.rol==="Sevkiyat Sorumlusu"&&iz("tah")!==false);
const isVeriGor=()=>modGor("is")||modGor("uretim"); /* iş emri verisini okuyabilir mi (İş emirleri veya Üretim) */
const asamaYap=a=>yAcik()||(iz("a_"+a)!==undefined?iz("a_"+a):!!(yRol()&&yRol().asama.includes(a))); /* aşamayı ilerletebilir mi */
const islemYap=k=>yAcik()||(iz(k)!==undefined?iz(k):!!(yRol()&&yRol()[k]));                /* isDuzenle, geriAl, isSil, fiyat */
const asamaGor=a=>yAcik()||iz("a_"+a)===true||(yRol()?(!yRol().goster||yRol().goster.includes(a)):false); /* iş emirlerinde bu aşamayı görebilir mi */
/* Sevkiyat Sorumlusu: kayıt ekleme/düzenleme formunu (kamera, adres, not, ürün adı...) kullanamaz */
/* Ekstruder/Matbaa/Kesim operatörleri: iş emri kartında Yazdır, Geçmiş, QR butonlarını görmez (yönetici hariç) */
const opRol=()=>!isAdmin()&&!!rec&&["Ekstruder Operatörü","Matbaa Operatörü","Kesim Operatörü"].includes(rec.rol);
const sevForm=()=>yAcik()||!(rec&&rec.rol==="Sevkiyat Sorumlusu");
const anaBolum=()=>(YETKI_UYGULA&&!isAdmin()&&yRol()&&yRol().ana)||null;
/* kayıt ekranındaki rol listesi de aynı tablodan dolar */
try{const rs=$("rr");if(rs)rs.innerHTML=Object.keys(YETKI).map(r=>`<option>${r}</option>`).join("")}catch(e){}
window.yetkiOzet=()=>({rol:rec&&rec.rol,yonetici:isAdmin(),uygula:YETKI_UYGULA,moduller:["sevk","stok","is","uretim","rap","tah","granul"].filter(modGor),asamalar:["etiket","ekstruder","baski","kesim","depo"].filter(asamaYap),islemler:["isAc","isDuzenle","geriAl","isSil","fiyat"].filter(k=>k==="isAc"?canIsAc():islemYap(k))});

/* ---------- Oturum ---------- */
async function kisiBasla(){const j=KISI.j;try{if(!j)throw new Error("süre doldu");delete KISI.j;sessionStorage.setItem("kisiMod",JSON.stringify(KISI));
    await auth.setPersistence(firebase.auth.Auth.Persistence.SESSION);await auth.signInWithCustomToken(j)}
  catch(e){try{sessionStorage.removeItem("kisiMod");sessionStorage.setItem("kisiDon","1")}catch(_){}location.href=location.pathname+"?t="+Date.now()}}
auth.onAuthStateChanged(u=>{
  window.__st.auth=1;bildDurdur();if(window.otrDurdur)otrDurdur();if(window.vrdDurdur)vrdDurdur();
  if(recRef){recRef.off();recRef=null} if(uRef){uRef.off();uRef=null} if(window.sRef){sRef.off();sRef=null} if(window.tRef){tRef.off();tRef=null} if(window.oRef){oRef.off();oRef=null} if(window.aRef){aRef.off();aRef=null} if(window.dRef){dRef.off();dRef=null} if(window.dPdfRef){dPdfRef.off();window.dPdfRef=null} dosya=[]; if(window.fRef){fRef.off();fRef=null} isKapat();isE=[];qrDurdur(); /* v240: aynı cihazda kişi değişince eski kişinin dinlemeleri (fiyat, işler) kalmasın */ fyat={sevk:{},stok:{},siparis:{}};
  started=false;menuOk=false;urunler=[];rec=null;user=u;
  if(!u&&KISI){kisiBasla();return}
  if(!u){ekHazir=false;ekSay=0;musEkran();show("vLogin");return}
  if(window.otrBaslat)otrBaslat(u); /* v174: cihaz oturum kaydı (oturum.js) */
  recRef=db.ref("kullanicilar/"+u.uid);
  recRef.on("value",s=>{
    window.__st.db=1;rec=s.val();
    if(rec&&rec.onay){
      $("me").textContent=isAdmin()?(rec.ad||"")+" (Yönetici)":ad();
      $("bAdm").classList.add("hide");$("fSevk").classList.add("hide");fiyatBaglan();
      $("menuAd").textContent=rec.ad||"";menuUygula();
      if(anaBolum()&&!menuOk){menuOk=true;modSec(anaBolum())} /* operatör: menü yerine doğrudan kendi ekranı */
      show(menuOk?"vApp":"vMenu");
      if(!started){started=true;if(modGor("sevk")){yukle();adrYukle()} /* adım 3: sevk verisini sadece sevk bölümünü görebilen roller okur */bildBaslat();if(panel==="stok")stokYukle()}
      listele();qrBasla();sevkSorKaydet();if(window.bilKanalKontrol)window.bilKanalKontrol();if(window.vrdBaslat)vrdBaslat(u); /* v195: vardiya kaydı (vardiya.js) — planı yoksa hiçbir şey yapmaz */
    }else{show("vWait");$("wE").textContent=rec?"":"Bu hesap için kayıt bulunamadı. Hesapları yönetici açar; lütfen yöneticinizle görüşün."}
  },e=>{toast("Hesap okunamadı: "+errText(e));$("wE").textContent="Hesap okunamadı: "+errText(e);show("vWait")});
});
document.querySelectorAll("[data-out]").forEach(b=>b.onclick=()=>auth.signOut());

/* Firebase Auth en az 6 karakter şart koşar (kapatılamaz). 6'dan kısa şifreler sabit bir ekle tamamlanıp Firebase'e öyle gönderilir. */
const SF_EK="#magfs",sifreHz=p=>p.length<6?p+SF_EK:p;
/* v257: giriş adresi hiçbir zaman posta alamayan bir alan adında (.invalid) — «şifre sıfırlama» postası kimseye ulaşamaz */
const MAIL_A="@mag-fabrika.invalid",mail=k=>k+MAIL_A;
/* v257: kolay tahmin edilen YENİ şifre kabul edilmez (eski şifreyle giriş sürer, girişten sonra değiştirmesi önerilir) */
const sifreZayif=(p,k,yon)=>{const q=String(p||"").toLowerCase(),n=yon?8:6;if(q.length<n)return"Şifre en az "+n+" karakter olmalı"+(yon?" (yönetici).":".");
  if(/^(.)\1+$/.test(q)||/^(..)\1+$/.test(q)||"012345678901234567890".includes(q)||"098765432109876543210".includes(q)||/^(abc|qwe|asd)?123(456)?(789)?(abc|qwe|asd)?0?$/.test(q)||/^(qwerty|asdfgh|sifre|şifre|password|parola|magambalaj|ambalaj|fabrika|sevkiyat|silivri|istanbul)[\d.!*]{0,4}$/.test(q)||(k&&q.replace(/[\d._!*-]+/g,"")===String(k).toLowerCase().replace(/[\d._-]+/g,"")))return"Bu şifre kolay tahmin edilir. Başka bir şifre yazın (örn. iki kelime ve bir sayı).";return""};
/* v231: telefon klavyesi «Ayşe », «@ayse», «AYŞE» yazsa da doğru ad bulunur (kullanıcı adları a-z 0-9 . _ -) */
const kadDuz=s=>String(s||"").trim().replace(/[İIı]/g,"i").toLowerCase().replace(/ş/g,"s").replace(/ğ/g,"g").replace(/ü/g,"u").replace(/ö/g,"o").replace(/ç/g,"c").replace(/^@/,"").replace(/@.*$/,"").replace(/\s+/g,"");
$("lu").onclick=async()=>{const k=kadDuz($("lk").value),E=$("eG"),B=$("lu");E.style.color="";
  if(!k){E.textContent="Önce yukarıya kullanıcı adınızı yazın, sonra buna basın.";$("lk").focus();return}
  B.disabled=true;let ok=false;
  try{ok=(await sunucuIste("/sifre-unuttum",{method:"POST",headers:{"Content-Type":"text/plain"},body:JSON.stringify({k})})).ok}catch(_){}
  E.style.color=ok?"#15803d":"";E.textContent=ok?"✓ Yöneticinize haber verildi. Size yeni bir şifre söyleyecek; o şifreyle buradan girin.":"Haber gönderilemedi. İnternetinizi kontrol edin ya da yöneticinizi arayın.";
  setTimeout(()=>{B.disabled=false},ok?60000:3000)};
/* v279: Enter ile giriş (düğme formun «gönder» düğmesi). Kullanıcı adında Enter, şifre boşsa şifreye geçer; giriş sürerken ikinci kez gönderilmez */
let girS=0;
async function girisYap(){if(girS)return;$("eG").style.color="";
  const k=kadDuz($("lk").value),p=$("lp").value;$("eG").textContent="";
  if(!k||!p){if(k&&document.activeElement===$("lk")){$("lp").focus();return}$("eG").textContent="Kullanıcı adı ve şifre girin.";$(k?"lp":"lk").focus();return}
  const rem=$("lb").checked;girS=1;$("bG").disabled=true;
  try{
    try{localStorage.setItem("otrYeni","1")}catch(_){} /* v174: gerçek giriş → oturum kaydı sunucu zamanıyla açılır */
    await auth.setPersistence(rem?firebase.auth.Auth.Persistence.LOCAL:firebase.auth.Auth.Persistence.SESSION);
    const gir=q=>auth.signInWithEmailAndPassword(mail(k),sifreHz(q));
    try{await gir(p)}catch(e1){if(p!==p.trim()&&p.trim())await gir(p.trim());else throw e1}
    if(sifreZayif(p.trim(),k))setTimeout(sifreOner,6000);
    try{if(rem){localStorage.setItem("hatirla_k",k);localStorage.removeItem("hatirla_p");localStorage.setItem("hatirla_on","1")}else{localStorage.removeItem("hatirla_k");localStorage.removeItem("hatirla_p");localStorage.setItem("hatirla_on","0")}}catch(_){}
    if(!rem)$("lp").value=""
  }catch(e){$("eG").textContent=errText(e)}finally{girS=0;$("bG").disabled=false}
}
async function sifreOner(){if(!user||!rec||rec.onay!==true)return;if(document.querySelector("dialog[open]"))return setTimeout(sifreOner,8000);
  if(await sor({v:'<span style="font-size:56px">🔑</span>',b:"Şifreniz kolay tahmin edilir",a:"Başkası sizin adınıza girebilir. Şimdi değiştirmek ister misiniz?",e:"Değiştir",h:"Sonra"}))sifreAc(null,"")}
/* v257: etiketteki karekodu fabrika dışından (müşteri) okutan, giriş ekranı yerine bilgi görür. Çalışan «Fabrika çalışanıyım» ile girer; açık oturumu olan bunu hiç görmez */
function musEkran(){const m=!!qrBekle&&!window.__cal;$("lMus").classList.toggle("hide",!m);$("fG").classList.toggle("hide",m)}
window.qrMusteri=()=>!$("lMus").classList.contains("hide")&&!$("vLogin").classList.contains("hide");
$("lCal").onclick=()=>{window.__cal=1;musEkran();$("lk").focus()};
["lk","lp"].forEach(i=>$(i).addEventListener("input",()=>{$("eG").style.color=""}));
$("lpG").onclick=()=>{const i=$("lp"),g=i.type==="password";i.type=g?"text":"password";$("lpG").classList.toggle("on",g);$("lpG").setAttribute("aria-label",g?"Şifreyi gizle":"Şifreyi göster")};
$("fG").addEventListener("submit",e=>{e.preventDefault();girisYap()});
try{
  const on=localStorage.getItem("hatirla_on"),k0=localStorage.getItem("hatirla_k");
  if(on==="0")$("lb").checked=false;
  if(k0)$("lk").value=k0;
  localStorage.removeItem("hatirla_p");
}catch(_){}
$("bAd").onclick=()=>{$("adYeni").value=(rec&&rec.ad)||"";$("dAd").showModal();$("adYeni").focus();$("adYeni").select()};
$("adNo").onclick=()=>$("dAd").close();
const adKaydet=()=>{const n=$("adYeni").value.trim();if(!n){$("dAd").close();return}db.ref("kullanicilar/"+user.uid+"/ad").set(n).then(()=>$("dAd").close()).catch(e=>toast(errText(e)))};
$("adOk").onclick=adKaydet;$("adYeni").addEventListener("keydown",e=>{if(e.key==="Enter")adKaydet()});

/* ---------- Veri ---------- */
/* v239: HAZIR ve SEVK EDİLECEK kayıtların HEPSİ yüklenir (eskiden yalnız en son 20 kayıt geliyordu: 20'yi geçince eski hazır ürün ve şoföre
   verilmiş sevkiyat ekrandan kayboluyordu). Teslim edilip onay bekleyenlerin son «limit» tanesi; fazlası «Daha eski kayıtları yükle» ile. */
let uAkt={};
function yukle(){
  if(uRef)uRef.off();
  uAkt={};const D=["hazir","sevk_edilecek","sevk_edildi"],R=[];
  uRef={off(){R.forEach(r=>r.off())}};
  const birles=()=>{if(D.some(d=>!uAkt[d]))return;const m=Object.assign({},...D.map(d=>uAkt[d]));
    urunler=Object.keys(m).map(k=>Object.assign({id:k},m[k])).sort((a,b)=>(b.eklenmeTarihi||0)-(a.eklenmeTarihi||0));listele();if(panel==="uretim"&&uTab==="bitti")isListele()}; /* v299: BİTEN'de malın yeri canlı */
  D.forEach(d=>{let q=db.ref(M().yol).orderByChild("durum").equalTo(d);if(d==="sevk_edildi")q=q.limitToLast(limit);R.push(q);
    q.on("value",s=>{uAkt[d]=s.val()||{};birles()},e=>{uAkt[d]={};if(d==="hazir")toast("Veri okunamadı: "+errText(e));birles()})});
}
$("bMore").onclick=()=>{limit+=60;yukle()};

/* ---------- Fotoğraf ---------- */
function sikistir(src,cb,mx){
  const im=new Image();
  im.onload=()=>{const c=document.createElement("canvas"),M=mx||800;let w=im.width,h=im.height;
    if(w>M){h=Math.round(h*M/w);w=M}c.width=w;c.height=h;c.getContext("2d").drawImage(im,0,0,w,h);cb(c.toDataURL("image/jpeg",.6))};
  im.src=src;
}
const FMAX=6;
function fotoCiz(){
  $("fGrid").innerHTML=fotos.map((s,i)=>`<div class="fth"><img src="${s}" alt="Foto ${i+1}" data-z="${i}"><button type="button" class="fx" data-x="${i}" aria-label="Kaldır">✖</button></div>`).join("");
  $("fSay").textContent=fotos.length?fotos.length+"/"+FMAX+" fotoğraf":"";
}
$("fGrid").onclick=e=>{const x=e.target.closest("[data-x]");if(x){fotos.splice(+x.dataset.x,1);fotoCiz();return}
  const z=e.target.closest("[data-z]");if(z&&window.fvAc)window.fvAc(fotos[+z.dataset.z])};
function foto(d){if(fotos.length>=FMAX){toast("En fazla "+FMAX+" fotoğraf eklenebilir.");return}fotos.push(d);fotoCiz()}
$("gal").onchange=e=>{[...e.target.files].forEach(f=>{const r=new FileReader();r.onload=()=>sikistir(r.result,foto);r.readAsDataURL(f)});e.target.value=""};
$("camO").onclick=async()=>{
  for(const cfg of [{video:{facingMode:{ideal:"environment"}}},{video:true}]){
    try{stream=await navigator.mediaDevices.getUserMedia(cfg);break}catch(e){}
  }
  if(!stream){toast("Kameraya erişilemedi. İzin ayarlarını kontrol edin.");return}
  $("vid").srcObject=stream;$("cam").style.display="flex";
};
function camKapat(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}$("cam").style.display="none";irsHedef=null;$("camT").style.display="none"}
$("camX").onclick=camKapat;
$("snap").onclick=()=>{const v=$("vid"),c=document.createElement("canvas");c.width=v.videoWidth||800;c.height=v.videoHeight||600;c.getContext("2d").drawImage(v,0,0,c.width,c.height);
  const src=c.toDataURL("image/jpeg",.92),h=irsHedef;camKapat();
  if(h)irsKaydet(h,src);else sikistir(src,foto)};
/* ---------- İrsaliye (Sevk Edildi) ---------- */
function sikistirIrs(src,cb){
  const im=new Image();
  im.onload=()=>{let M=1400,q=.75,out="";
    for(let i=0;i<8;i++){
      const c=document.createElement("canvas");let w=im.width,h=im.height;
      if(w>M){h=Math.round(h*M/w);w=M}c.width=w;c.height=h;c.getContext("2d").drawImage(im,0,0,w,h);
      out=c.toDataURL("image/jpeg",q);if(out.length<280000)break;
      q=Math.max(.45,q-.1);M=Math.round(M*.85);
    }
    cb(out.length<290000?out:"")};
  im.onerror=()=>cb("");
  im.src=src;
}
async function irsaliyeAc(u){
  const tm=sevkTur.tur==="diger"?"📝 "+sevkTur.not+" — fotoğrafını çekin":"📄 İmzalı irsaliyenin fotoğrafını çekin (isim ve imza görünsün)";
  return irsKamera(u,tm+" — "+(u.musteri&&u.musteri!=="Etikete Bakınız"?u.musteri:"sevk"));
}
/* v262: sevkiyat (u = ürün) ve gelen sipariş (u = {sip:id}) aynı kamerayı kullanır */
async function irsKamera(u,yazi){
  irsHedef=u;
  $("camT").textContent=yazi;
  $("camT").style.display="block";
  let st=null;
  for(const cfg of [{video:{facingMode:{ideal:"environment"}}},{video:true}]){
    try{st=await navigator.mediaDevices.getUserMedia(cfg);break}catch(e){}
  }
  if(!st){ /* kamera açılamazsa telefonun kamera uygulamasına düş */
    $("camT").style.display="none";toast("Canlı kamera açılamadı, telefon kamerası açılıyor.");
    $("irsF").onchange=e=>{const f=e.target.files[0];e.target.value="";const h=irsHedef;irsHedef=null;if(!f||!h)return;
      const r=new FileReader();r.onload=()=>irsKaydet(h,r.result);r.readAsDataURL(f)};
    $("irsF").click();return;
  }
  stream=st;$("vid").srcObject=st;$("cam").style.display="flex";
}
function irsKaydet(u,src){
  if(u&&u.sip)return sipIrsKaydet(u.sip,[src]);
  const st=Object.assign({},sevkTur);
  toast("Fotoğraf kaydediliyor...");
  sikistirIrs(src,async d=>{
    if(!d){toast("Fotoğraf çok büyük veya okunamadı, tekrar deneyin.");return}
    try{
      if(!urunler.some(x=>x.id===u.id)){toast("Bu kayıt artık listenizde yok (ofis geri almış olabilir). Fotoğraf kaydedilmedi; ofisi arayın.");return}
      const cur=urunler.find(x=>x.id===u.id)||u,TS=firebase.database.ServerValue.TIMESTAMP,
        ref=db.ref(M().yol+"/"+u.id),n=irsListe(cur).length,tur=st.tur||"irsaliye",
        nt=tur==="diger"?(st.not||""):"",
        who=cur.durum==="sevk_edildi"&&cur.teslimEden?cur.teslimEden:ad();
      if(n>=IRSMAX){toast("En fazla "+IRSMAX+" fotoğraf eklenebilir.");return}
      const dd=(await fotoHazirla([d]))[0];
      if(!n){await ref.update({durum:"sevk_edildi",teslimEden:who,irsaliye:dd,irsTur:tur,irsNot:tur==="diger"?nt:null,irsaliyeCeken:ad(),irsaliyeTarihi:TS,geri:st.geri||null});if(st.geri&&window.geriHaber)geriHaber(Object.assign({},cur,{durum:"sevk_edildi"}),st.geri);
        if(cur.durum!=="sevk_edildi"&&window.bil)bil(["yon","muh","u_"+(cur.ekleyenUid||"")],{t:"sevk",ik:"✅",b:"✅ Teslim edildi: "+(cur.musteri||"-"),m:[fmt(cur.kg)+" kg · "+fmt(cur.paket)+" adet",who,tur==="iade"?"↩️ İADE":tur==="diger"?"📝 "+nt:"📄 imzalı irsaliye"].filter(Boolean).join(" · "),git:"sev:sevk_edildi"})}
      else await ref.update({durum:"sevk_edildi",teslimEden:who,["irsEkler/"+db.ref().push().key]:{f:dd,tur:tur,not:nt,ceken:ad(),tarih:TS}});
      toast(n?"✓ Fotoğraf eklendi ("+(n+1)+"/"+IRSMAX+").":"✓ Teslim edildi, fotoğraf eklendi.");
    }catch(err){toast(errText(err))}
  });
}
/* ---------- Sevk Edildi: fotoğraf türü (irsaliye / iade / diğer) ---------- */
let sevkTur={tur:"irsaliye",not:""},turU=null;
function turEtiket(u){
  const t=u.irsTur||"irsaliye";
  if(t==="iade")return "↩️ <b>İade</b>";
  if(t==="diger")return "📝 <b>Diğer"+(u.irsNot?": "+esc(u.irsNot):"")+"</b>";
  return "📄 <b>İmzalı irsaliye</b>";
}
function turAc(u){
  turU=u;sevkTur={tur:"irsaliye",not:""};
  $("turH").textContent=u.durum==="sevk_edildi"?"➕ Fotoğraf ekle":"✓ Teslim Edildi";
  $("turGeri").classList.toggle("hide",u.durum==="sevk_edildi");$("turNotW").classList.add("hide");$("turOk").classList.add("hide");$("turNot").value="";$("turE").textContent="";
  $("dTur").showModal();
}
function turBaslat(t,n){sevkTur={tur:t,not:n};const u=turU;$("dTur").close();if(u)irsaliyeAc(u)}
$("turBtns").onclick=e=>{
  const b=e.target.closest("button[data-t]");if(!b)return;const t=b.dataset.t;
  if(t==="geri"){const u=turU;$("dTur").close();if(u&&window.geriAc)geriAc(u);return}
  if(t==="diger"){$("turNotW").classList.remove("hide");$("turOk").classList.remove("hide");$("turNot").focus();return}
  turBaslat(t,"");
};
$("turOk").onclick=()=>{const n=$("turNot").value.trim();if(!n){$("turE").textContent="Lütfen ne olduğunu yazın.";return}turBaslat("diger",n)};
$("turX").onclick=()=>$("dTur").close();
const safeImg=s=>/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+(#[A-Za-z0-9_-]{20})?$/.test(s||"")?s:"";
/* ---------- Fotoğraf: liste için küçük önizleme + tam boyut ayrı bölümde (fotoTam) ----------
   Kayıttaki alan: "data:image/jpeg;base64,<küçük önizleme>#<fotoTam anahtarı>". Tam boyut büyütünce yüklenir. */
const FRAG=/#[A-Za-z0-9_-]{20}$/;
function kucult(src,mx){return new Promise(ok=>{const im=new Image();
  im.onload=()=>{try{const c=document.createElement("canvas"),M=mx||320;let w=im.width,h=im.height;
    if(w>M||h>M){const k=M/Math.max(w,h);w=Math.max(1,Math.round(w*k));h=Math.max(1,Math.round(h*k))}
    c.width=w;c.height=h;c.getContext("2d").drawImage(im,0,0,w,h);ok(c.toDataURL("image/jpeg",.6))}catch(e){ok("")}};
  im.onerror=()=>ok("");im.src=src})}
async function fotoHazirla(list){
  const out=[];
  for(const s of list){
    if(!s||FRAG.test(s)||!safeImg(s)){out.push(s);continue}
    const th=await kucult(s,320);
    if(!th||th.length>=s.length){out.push(s);continue}
    const key=db.ref("fotoTam").push().key;
    /* v231: internet yoksa beklenmez (sıra bozulmaz, kalici.js telefonda saklar); yavaşsa en çok 10 sn */
    {const w=db.ref("fotoTam/"+key).set(s),B=window.bagDurum?bagDurum():{bagli:true};await Promise.race([w,new Promise(r=>setTimeout(r,B.bagli?10000:200))]);w.catch(()=>{})}
    out.push(th+"#"+key)}
  return out}
window.fotoTamGetir=async function(key){const x=await db.ref("fotoTam/"+key).once("value"),v=x.val();return safeImg(v)&&!FRAG.test(v)?v:""};
const ekFoto=u=>(Array.isArray(u.fotolar)?u.fotolar:Object.values(u.fotolar||{})).map(safeImg).filter(Boolean);
const fotoListe=u=>[safeImg(u.foto)].filter(Boolean).concat(ekFoto(u));
/* v254: stok kaleminin resmi — kendi çektiğiniz fotoğraf (foto) önce gelir; yoksa programın içindeki hazır resim: resim:"murekkep-mavi" → stok/murekkep-mavi.jpg
   (site dosyasıdır: telefona bir kez iner, internetsiz de görünür, veritabanı kotası yemez; sw.js stok/ klasörünü kalıcı saklar. Resim değişirse dosya ADI da değişmeli). */
const stokFoto=k=>safeImg(k.foto)||(/^[a-z0-9-]{1,60}$/.test(k.resim||"")?"stok/"+k.resim+".jpg":"");window.stokFoto=stokFoto;
/* v254: adKg = 1 adet kaç kg (masterbatch paketi 25, mürekkep tenekesi 20). Stok ADET tutulur, kg yalnız gösterilir. */
/* v260: koAd = 1 kolide kaç adet (streç 6, rulo poşet 20 «rulo»: koBr). Stok KOLİ tutulur, adet yalnız gösterilir; yarım koli 0,5 */
const birEk=(k,u)=>u==="adet"&&+k.adKg>0?{c:+k.adKg,b:"kg"}:u==="koli"&&+k.koAd>0?{c:+k.koAd,b:k.koBr||"adet"}:null;window.birEk=birEk;
const adKgT=(k,u,q)=>{const e=birEk(k,u);return e&&+q>0?fmt(Math.round(q*e.c*100)/100)+" "+e.b:""};window.adKgT=adKgT;
/* ---------- Teslim fotoğrafları (çoklu): ana = irsaliye alanları, ekler = irsEkler/{anahtar} ---------- */
const IRSMAX=6;
function irsListe(u){
  const r=[];
  if(safeImg(u.irsaliye))r.push({k:null,f:u.irsaliye,tur:u.irsTur||"irsaliye",not:u.irsNot||"",ceken:u.irsaliyeCeken||"",tarih:u.irsaliyeTarihi||0});
  const E=u.irsEkler||{};
  (Array.isArray(E)?E.map((x,i)=>[String(i),x]):Object.entries(E)).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0).forEach(([k,x])=>{
    if(x&&safeImg(x.f))r.push({k:k,f:x.f,tur:x.tur||"irsaliye",not:x.not||"",ceken:x.ceken||"",tarih:x.tarih||0})});
  return r;
}
function irsHtml(u){
  const L=irsListe(u),id=esc(u.id),sevk=mod==="sevk",
    zt=t=>t?esc(new Date(t).toLocaleString("tr-TR",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"})):"";
  let h=L.map(x=>`<div style="display:flex;gap:6px;align-items:stretch"><button type="button" class="dosya" style="flex:1;width:auto;min-width:0" data-a="irs" data-id="${id}" data-k="${esc(x.k||"")}"><img class="th" src="${x.f}" alt=""><div class="dm"><div>${turEtiket({irsTur:x.tur,irsNot:x.not})}</div><div class="dd">${zt(x.tarih)}${x.ceken?" · "+esc(x.ceken):""}</div></div><span class="dz">🔍</span></button>${sevk?`<button type="button" class="btn b5" style="width:46px;margin:8px 0 0;padding:0;font-size:19px" data-a="irsdel" data-id="${id}" data-k="${esc(x.k||"")}" aria-label="Fotoğrafı kaldır">🗑️</button>`:""}</div>`).join("");
  if(sevk&&u.durum==="sevk_edildi"&&L.length<IRSMAX)h+=`<button type="button" class="btn b4" style="margin-top:8px" data-a="irsadd" data-id="${id}">➕ Fotoğraf ekle (${L.length}/${IRSMAX})</button>`;
  return h;
}
async function irsSil(u,k){
  const L=irsListe(u);if(!L.some(y=>(y.k||"")===(k||"")))return;
  if(!confirm("Bu fotoğraf kaldırılsın mı?"))return;
  const p=M().yol+"/"+u.id+"/",up={};
  if(k)up[p+"irsEkler/"+k]=null;
  else{
    const n=L.find(y=>y.k);
    if(n){up[p+"irsaliye"]=n.f;up[p+"irsTur"]=n.tur;up[p+"irsNot"]=n.tur==="diger"?(n.not||""):null;up[p+"irsaliyeCeken"]=n.ceken||null;up[p+"irsaliyeTarihi"]=n.tarih||null;up[p+"irsEkler/"+n.k]=null}
    else["irsaliye","irsTur","irsNot","irsaliyeCeken","irsaliyeTarihi"].forEach(a=>up[p+a]=null);
  }
  await db.ref().update(up);toast("Fotoğraf kaldırıldı.");
}

/* ---------- Kayıt ---------- */
function formTemizle(){
  editId="";fotos=[];{const kb=$("kgBox");if(kb){kb.classList.add("hide");$("kg").value="";$("pk").value=""}}
  ["mu","ur","no","ad","hu","sfi"].forEach(i=>$(i).value="");$("sfe").value="kg";kdvSet("sevk",null);$("tr").valueAsDate=new Date();$("du").value="hazir";
  fotoCiz();$("bSave").textContent=M().kayit;$("bCancel").classList.add("hide");sevFormAc(false);
}
/* v224: ürünler iş emrinden kendiliğinden geliyor; elle ekleme formu düğmeyle açılır (liste hemen görünsün) */
function sevFormAc(on){const f=$("sevForm"),b=$("sevFormB");f.classList.toggle("kapali",!on);if(b){b.classList.toggle("kapali",!!on);b.classList.toggle("hide",!sevForm())}}
{const b=document.createElement("button");b.type="button";b.id="sevFormB";b.className="btn b6";b.style.margin="0 0 10px";b.textContent="＋ Elle ürün ekle (fotoğrafla)";b.onclick=()=>sevFormAc(true);$("sevForm").before(b);$("sevForm").classList.add("kapali")}
$("bCancel").onclick=()=>formTemizle();
$("bSave").onclick=async()=>{
  if(!editId&&!fotos.length){toast("Önce en az bir fotoğraf ekleyin.");return}
  let adres=$("ad").value.trim(),hu=$("hu").value.trim(),url=safeUrl(hu);
  if(hu&&!url&&!adres)adres=hu;
  const d={musteri:$("mu").value.trim()||"Etikete Bakınız",urun:$("ur").value.trim()||"Etikete Bakınız",tarih:$("tr").value,durum:$("du").value,not:$("no").value.trim(),adres,haritaUrl:url};
  /* Kg / paket sadece iş emrinde «Depoya girişi kaydet» ile girilir; burada yeni kayıtta 0, düzenlemede mevcut değer korunur */
  if(!editId){d.kg=0;d.paket=0}
  else if(!$("kgBox").classList.contains("hide")){ /* yönetici: elle eklenen kaydın kg / paket düzeltmesi */
    const kg2=parseFloat(String($("kg").value).replace(",","."))||0,pk2=parseInt($("pk").value)||0;
    if(kg2<0||pk2<0){toast("Kg ve paket 0 veya daha büyük olmalı.");return}
    d.kg=kg2;d.paket=pk2}
  const b=$("bSave");b.disabled=true;
  try{
    {const fl=await fotoHazirla(fotos);d.foto=fl[0]||null;d.fotolar=fl.length>1?fl.slice(1):null}
    let sid=editId;
    if(editId){d.duzenleyen=ad();await db.ref(M().yol+"/"+editId).update(d)}
    else{d.ekleyen=ad();d.ekleyenUid=user.uid;d.eklenmeTarihi=firebase.database.ServerValue.TIMESTAMP;const nr=db.ref(M().yol).push();sid=nr.key;await nr.set(d);
      if(mod==="sevk"&&window.bil)bil(["sevk","yon"],{t:"sevk",ik:"📦",b:"📦 Yeni hazır ürün: "+d.musteri,m:[String(d.urun||"").split("\n")[0],d.durum==="sevk_edilecek"?"doğrudan sevk listesine":"",d.adres].filter(Boolean).join(" · "),git:"sev:"+d.durum})}
    formTemizle();toast("Kaydedildi");
  }catch(e){toast("Kaydedilemedi: "+errText(e))}
  b.disabled=false;
};
function duzenle(u){
  if(!sevForm())return;
  editId=u.id;sevFormAc(true);
  {const km=isAdmin()&&!u.isEmriNo&&!u.stk;$("kgBox").classList.toggle("hide",!km);if(km){$("kg").value=u.kg||0;$("pk").value=u.paket||0}}
  $("mu").value=u.musteri==="Etikete Bakınız"?"":u.musteri||"";$("ur").value=u.urun==="Etikete Bakınız"?"":u.urun||"";
  $("tr").value=u.tarih;$("du").value=u.durum==="sevk_edildi"?"sevk_edilecek":u.durum;
  $("no").value=u.not||"";$("ad").value=u.adres||"";$("hu").value=u.haritaUrl||"";{const f=(fyat.sevk||{})[u.id];$("sfi").value=f?f.tutar:"";$("sfe").value=f?f.esas:"kg";kdvSet("sevk",f)}
  fotos=fotoListe(u);fotoCiz();
  $("bSave").textContent="💾 Değişiklikleri Kaydet";$("bCancel").classList.remove("hide");window.scrollTo({top:0,behavior:"smooth"});
}
function haritaAc(url,adres){
  if(url)window.open(url,"_blank","noopener");
  else if(adres)window.open("https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(adres),"_blank","noopener");
  else window.open("https://www.google.com/maps","_blank","noopener");
}
$("hSec").onclick=()=>{const v=$("hu").value.trim(),a=$("ad").value.trim();haritaAc(safeUrl(v),v&&!safeUrl(v)?v:a)};

/* ---------- Liste ---------- */
$("tabs").onclick=e=>{const t=e.target.dataset.t;if(!t)return;tab=t;
  document.querySelectorAll("#tabs button").forEach(b=>b.className=b.dataset.t===t?{hazir:"a1",sevk_edilecek:"a2",sevk_edildi:"a3"}[t]:"");listele()};
fbKur("q",{d1:"d1",d2:"d2",fn:()=>listele(),nocount:true});
function filtreli(){
  document.querySelectorAll("#tabs button").forEach((b,i)=>{const n=b.dataset.t==="sevk_edildi"&&sofor()?0:urunler.filter(u=>u.durum===b.dataset.t).length;b.textContent=M().tab[i]+(n?" ("+n+")":"")});
  const st=fbDurum("q"),R=urunler.filter(u=>u.durum===tab&&fbEsles(st,[u.musteri,u.urun,u.not,u.adres,u.ekleyen,u.isEmriNo],u.tarih));
  fbSay("q",R.length,urunler.filter(u=>u.durum===tab).length);return R;
}
function waGonder(u){
  const t=["🚚 *MAG AMBALAJ - "+(M().baslik||"Sevkiyat")+"*","Tarih: "+trDate(u.tarih),
    u.musteri?"Müşteri: "+u.musteri:"",u.urun?"Ürün/Ebat: "+u.urun:"",
    "Ağırlık: "+fmt(u.kg)+" kg","Adet: "+fmt(u.paket),
    u.arac&&ARACLAR[u.arac]&&u.durum!=="hazir"?"🚚 Araç: "+ARACLAR[u.arac]:"",u.adres?"📍 "+u.adres:"",u.haritaUrl||"",u.not?"📌 Not: "+u.not:""].filter(Boolean).join("\n");
  window.open("https://wa.me/?text="+encodeURIComponent(t),"_blank");
}
function kart(u){
  const R=M().rozet,c={hazir:["hazir-border","badge-hazir",R[0]],sevk_edilecek:["sevk-border","badge-sevk",R[1]],sevk_edildi:["tamam-border","badge-tamam",R[2]]}[u.durum]||["","",""];
  const m=u.musteri&&u.musteri!=="Etikete Bakınız",p=u.urun&&u.urun!=="Etikete Bakınız",id=esc(u.id);
  const bt=(to,t,cl,span)=>`<button class="btn ${cl}" ${span?'style="grid-column:span 2" ':''}data-a="durum" data-to="${to}" data-id="${id}">${t}</button>`;
  /* v128: şoför (Sevkiyat Sorumlusu) sevki iptal edip Hazır ürünlere geri alamaz; başka şoföre verilmiş sevki «Teslim edildi» yapamaz, kendi teslimini geri alabilir */
  const sof=mod==="sevk"&&!sevForm(),benim=!u.sevkSorumluUid||u.sevkSorumluUid===user.uid;
  const geri=u.durum==="sevk_edilecek"?(sof?null:["hazir",M().geri[0],"bgeri"]):u.durum==="sevk_edildi"?((sof&&!(benim||(u.teslimEden&&u.teslimEden===adS())))?null:["sevk_edilecek",M().geri[1],"bgeri"]):null;
  const ileri=u.durum==="hazir"?(sof?null:["sevk_edilecek",M().ileri[0],"b2"]):u.durum==="sevk_edilecek"?((sof&&!benim)?null:["sevk_edildi",M().ileri[1],"b4"]):null;
  const both=geri&&ileri,canDel=sevForm()&&(isAdmin()||(u.ekleyenUid&&u.ekleyenUid===user.uid));
  const nx=(geri?bt(geri[0],geri[1],geri[2],!both):"")+(ileri?bt(ileri[0],ileri[1],ileri[2],!both):"");
  const eb=!sevForm()?"":`<button class="btn b6" ${canDel?"":'style="grid-column:span 2" '}data-a="edit" data-id="${id}">✏️ Düzenle</button>`;
  const db2=canDel?`<button class="btn b5" data-a="del" data-id="${id}">${stkMi(u)?"📦 Stoğa geri koy":"🗑️ Sil"}</button>`:"";
  const onb=(u.durum==="sevk_edildi"&&mod==="sevk"&&isAdmin())?`<button class="btn b3" style="grid-column:span 2;padding:14px;font-size:18px" data-a="onay" data-id="${id}">✅ ONAYLA (Dosyalara taşı)</button>`:"";
  const K2=Array.isArray(u.kalem)&&u.kalem.length>1?u.kalem:null,FK=isFormKutu(u);
  const mid=K2?`<div class="grid" style="margin-top:8px"><div class="info"><small>Müşteri</small><b>${esc(u.musteri)}</b></div><div class="info"><small>Ürün</small><b>${esc(u.urunAd||u.urun)}</b></div></div>`+K2.map(k=>`<div style="margin:12px 0 4px;font-weight:800;font-size:16px;color:#334155">${esc(k.ad)}</div><div class="grid"><div class="hl"><small>AĞIRLIK</small><b>${esc(fmt(k.kg))} KG</b></div><div class="hl"><small>PAKET / ADET</small><b>${esc(fmt(k.paket))} Adet</b></div></div>`).join(""):`  <div class="grid"><div class="hl"><small>AĞIRLIK</small><b>${esc(fmt(u.kg))} KG</b></div><div class="hl"><small>PAKET / ADET</small><b>${esc(fmt(u.paket))} Adet</b></div></div>
  ${m||p?`<div class="grid" style="margin-top:8px">${m?`<div class="info full"><small>Müşteri</small><b>${esc(u.musteri)}</b></div>`:""}${p?ebatBlok(u.urun):""}</div>`:""}
`;
  return `<div class="item ${c[0]}">
  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><span style="font-size:14px;font-weight:700;color:#64748b">Tarih: ${esc(trDate(u.tarih))}</span><span class="badge ${c[1]}">${c[2]}</span></div>
  ${fotoListe(u).map(s=>`<img loading="lazy" src="${s}" alt="Etiket">`).join("")}
  ${FK?FK+(K2?K2.map(k=>`<div style="margin:12px 0 4px;font-weight:800;font-size:16px;color:#334155">${esc(k.ad)}</div><div class="grid"><div class="hl"><small>AĞIRLIK</small><b>${esc(fmt(k.kg))} KG</b></div><div class="hl"><small>PAKET / ADET</small><b>${esc(fmt(k.paket))} Adet</b></div></div>`).join("")+`<div class="who" style="font-weight:800;margin-top:8px">Toplam: ${esc(fmt(u.kg))} kg · ${esc(fmt(u.paket))} adet</div>`:`<div class="grid"><div class="hl"><small>AĞIRLIK</small><b>${esc(fmt(u.kg))} KG</b></div><div class="hl"><small>PAKET / ADET</small><b>${esc(fmt(u.paket))} Adet</b></div></div>`):mid}
  ${u.adres?`<div class="addr">📍 <b>Teslimat adresi:</b> ${esc(u.adres)}</div>`:""}
  ${u.haritaUrl||u.adres?`<button class="btn b7" data-a="map" data-id="${id}">🚀 Yol Tarifi Al</button>`:""}
  <button class="btn b3" data-a="wa" data-id="${id}">📲 WhatsApp ile paylaş</button>
  ${u.not?`<div class="note">📌 <b>Not:</b> ${esc(u.not)}</div>`:""}
  <div class="who">Kaydeden: ${esc(u.ekleyen||"Bilinmiyor")}${+u.eklenmeTarihi?" · "+esc(zamanTR(+u.eklenmeTarihi)):""}${u.duzenleyen?" · Son düzenleyen: "+esc(u.duzenleyen):""}</div>
  ${mod==="sevk"&&u.durum==="sevk_edilecek"&&+u.rotaSira?`<div class="who" style="color:#7c3aed;font-weight:800">🔢 Rotada ${+u.rotaSira}. durak</div>`:""}
  ${mod==="sevk"&&u.durum!=="hazir"&&ARACLAR[u.arac]?`<div class="who" style="color:#0f766e;font-weight:700">🚚 ${esc(ARACLAR[u.arac])}${u.sevkSorumlu?" · Sevk sorumlusu: "+esc(u.sevkSorumlu):""}</div>`:""}
  ${u.teslimEden?`<div class="who" style="color:#2563eb;font-weight:700">${M().teslim}: ${esc(u.teslimEden)}${+u.irsaliyeTarihi?" · "+esc(dTam(+u.irsaliyeTarihi)):""}</div>`:""}
  ${irsHtml(u)}${window.geriRozet&&mod==="sevk"?geriRozet(u):""}
  <div class="acts">${onb}${nx}</div>${digerHtml(`<div class="acts">${mod==="sevk"&&u.durum==="sevk_edilecek"&&sevForm()?`<button class="btn b6" style="grid-column:span 2" data-a="arac" data-id="${id}">🚚 Araç / sorumlu değiştir</button>`:""}${u.isEmriNo&&u.durum==="hazir"&&mod==="sevk"&&sevForm()?`<button class="btn bgeri" style="grid-column:span 2" data-a="isgeri" data-id="${id}">↩️ İş emrine geri al${u.kismiK?" (kısmi parça)":" (Biten)"}</button>`:""}${eb}${db2}</div>`)}</div>`;
}
let aracTab="isuzu";
$("liste").addEventListener("click",e=>{const r=e.target.closest("button[data-rota]");if(r){if(window.aracRotaAc)aracRotaAc(r.dataset.rota);return}const b=e.target.closest("button[data-arac]");if(!b)return;aracTab=b.dataset.arac;listele()});
function listele(){
  if(!started)return;
  $("bMore").classList.toggle("hide",tab!=="sevk_edildi"||Object.keys(uAkt.sevk_edildi||{}).length<limit);
  const L=filtreli();
  $("sumT").textContent=`${L.length} kayıt · ${fmt(L.reduce((s,u)=>s+(+u.kg||0),0))} kg · ${fmt(L.reduce((s,u)=>s+(+u.paket||0),0))} adet`;
  if(mod==="sevk"&&tab==="sevk_edilecek"){
    const dg=L.filter(u=>!ARACLAR[u.arac]),K=[["isuzu","🚛 ISUZU KAMYON","34 DFV 172",L.filter(u=>u.arac==="isuzu")],["ford","🚐 FORD MİNİBÜS","34 EOM 772",L.filter(u=>u.arac==="ford")]];
    if(dg.length)K.push(["yok","❔ ARAÇSIZ","atanmamış",dg]);
    if(!K.some(x=>x[0]===aracTab))aracTab="isuzu";
    const sec=K.find(x=>x[0]===aracTab),A=sec[3].slice().sort((a,b)=>((+a.rotaSira||999)-(+b.rotaSira||999))),top=x=>x.reduce((t,u)=>t+(+u.kg||0),0);
    $("liste").innerHTML=`<div style="display:grid;grid-template-columns:repeat(${K.length},1fr);gap:6px;margin:10px 0">`+K.map(x=>`<button type="button" class="btn ${x[0]===aracTab?"b2":"b6"}" style="margin:0;padding:10px 8px;font-size:14px;line-height:1.25" data-arac="${x[0]}">${x[1]}<br><small>${x[2]} · ${x[3].length} kayıt</small>${ARAC_KAP[x[0]]?yukBar(top(x[3]),ARAC_KAP[x[0]],true):`<small style="display:block">${esc(fmt(Math.round(top(x[3]))))} kg</small>`}</button>`).join("")+`</div>`
      +(ARAC_KAP[aracTab]?`<div style="background:#fff;border-radius:12px;padding:10px 12px;margin:0 0 10px;box-shadow:0 1px 3px rgba(0,0,0,.08)"><div style="font-weight:800;color:#0f766e">${esc(ARACLAR[aracTab])} — yük</div>${yukBar(top(A),ARAC_KAP[aracTab])}<button type="button" class="btn b7" style="margin:0" data-rota="${aracTab}"${A.length?"":" disabled"}>🗺 Bu aracın rotası (sırala · haritada aç)</button></div>`
        :`<div style="margin:0 0 8px;font-weight:700;color:#0f766e;font-size:14px">${A.length} kayıt · ${esc(fmt(top(A)))} kg</div>`)
      +(A.length?A.map(kart).join(""):'<div class="empty">Bu araca atanmış kayıt yok.</div>');
    isfSigdir();return;
  }
  $("liste").innerHTML=L.length?L.map(kart).join(""):'<div class="empty">Kayıt bulunamadı.</div>';
  isfSigdir();
}
/* tek ve toplu silmede ortak */
const stkMi=u=>!!u.stk&&(u.durum==="hazir"||u.durum==="sevk_edilecek")&&!!window.SU; /* v264: stoktan verilen, henüz teslim edilmemiş mal silinmez, stoğa döner */
async function urunSil(u){if(stkMi(u))await SU.geriKoy(u,"Sevk iptal");else await silCop(M().yol,u.id,(u.musteri||"")+" / "+(u.urun||""),isAdmin()?["fiyatlar/sevk/"+u.id]:[]);if(mod==="sevk"&&window.bil&&u.durum!=="hazir")bil(["u_"+(u.sevkSorumluUid||""),"yon"],{t:"sevk",ik:"🗑️",b:"🗑️ Sevkiyat kaydı silindi: "+(u.musteri||"-"),m:fmt(u.kg)+" kg · "+fmt(u.paket)+" adet"});const bn=await bagliIsEmriSil(u.isEmriId,u.id,u);return bn}
$("liste").onclick=async e=>{
  const b=e.target.closest("button[data-a]");if(!b)return;
  const u=urunler.find(x=>x.id===b.dataset.id);if(!u)return;
  try{
    if(b.dataset.a==="edit")duzenle(u);
    else if(b.dataset.a==="irs"){const x=irsListe(u).find(y=>(y.k||"")===(b.dataset.k||""));if(x&&window.fvAc)window.fvAc(x.f)}
    else if(b.dataset.a==="irsdel")await irsSil(u,b.dataset.k||null);
    else if(b.dataset.a==="irsadd")turAc(u);
    else if(b.dataset.a==="onay"){if(isAdmin()&&confirm("Bu sevk onaylansın ve Dosyalar bölümüne taşınsın mı?"+(u.geri&&!u.geri.tam?"\n\n↩️ "+fmt(u.geri.kg)+" kg geri gelmiş: önce Hazır ürünler'e alınır, teslim edilen kısım onaylanır.":""))){
      await durBak("urunler/"+u.id,"sevk_edildi");let y=u;if(u.geri&&!u.geri.tam){await geriDepoya(u);const s=await db.ref("urunler/"+u.id).once("value");y=Object.assign({id:u.id},s.val())}await dosyayaTasi(y)}}
    else if(b.dataset.a==="wa")waGonder(u);
    else if(b.dataset.a==="isgeri")await isGeri(u);
    else if(b.dataset.a==="gerial"){if(sevForm()&&confirm("Geri gelen mal Hazır ürünler'e alınsın mı?"))await geriDepoya(u)}
    else if(b.dataset.a==="map")haritaAc(u.haritaUrl,u.adres);
    else if(b.dataset.a==="arac"){if(sevForm())aracAc(u)}
    else if(b.dataset.a==="durum"&&mod==="sevk"&&b.dataset.to==="sevk_edilecek"&&u.durum==="hazir"){if(!sevForm()){toast("Sevkiyat sorumluları sevk listesine alamaz.");return}aracAc(u)}
    else if(b.dataset.a==="durum"&&mod==="sevk"&&b.dataset.to==="sevk_edildi"){if(!sevForm()&&u.sevkSorumluUid&&u.sevkSorumluUid!==user.uid){toast("Bu sevk başka sorumluya verilmiş.");return}turAc(u)}
    else if(b.dataset.a==="durum"&&mod==="sevk"&&b.dataset.to==="hazir"&&!sevForm()){toast("Sevki iptal etmeyi yalnız ofis yapabilir.");return}
    else if(b.dataset.a==="durum"&&((u.durum==="sevk_edilecek"&&b.dataset.to==="hazir")||(u.durum==="sevk_edildi"&&b.dataset.to==="sevk_edilecek"))&&!await sor({v:sorResim("",[["🚚",u.musteri||"-",fmt(u.kg)+" kg","ok"],["↩️",b.dataset.to==="hazir"?"Sevkiyat iptal edilsin mi?":"Teslim geri alınsın mı?",String(u.urunAd||u.urun||"").split("\n")[0],"du"]]),kr:1}))return;
    else if(b.dataset.a==="durum"){const up={durum:b.dataset.to};up.teslimEden=b.dataset.to==="sevk_edildi"?ad():null;if(mod==="sevk"&&b.dataset.to==="hazir"&&sevForm()){up.geri=null;up.arac=null;up.sevkSorumlu=null;up.sevkSorumluUid=null;up.rotaSira=null}await durBak(M().yol+"/"+u.id,u.durum,"teslimEden");await db.ref(M().yol+"/"+u.id).update(up);
      if(mod==="sevk"&&window.bil&&u.sevkSorumluUid&&(b.dataset.to==="hazir"||b.dataset.to==="sevk_edilecek"))bil(["u_"+u.sevkSorumluUid,"yon"],{t:"sevk",ik:"↩️",b:b.dataset.to==="hazir"?"↩️ Sevkiyat iptal edildi (hazır ürünlere döndü): "+(u.musteri||"-"):"↩️ Teslim geri alındı: "+(u.musteri||"-"),m:fmt(u.kg)+" kg · "+fmt(u.paket)+" adet",git:"sev:"+b.dataset.to})}
    else if(b.dataset.a==="del"&&confirm(stkMi(u)?"Bu mal stoğa geri konsun mu?\n\n"+(u.musteri||"-")+" · "+String(u.urun||"").split("\n").slice(1).join("\n")+"\n\nSevkiyattan kalkar, miktar stoğa eklenir.":"Bu kayıt silinsin mi?"+(u.stk?"\nMal teslim edilmiş sayılır; miktar stoğa GERİ DÖNMEZ.":"")+(u.kismiK?"\nKısmi sevk parçası: iş emri ("+(u.isEmriNo||"")+") silinmez, miktar işe geri eklenir.":u.isEmriId?"\nBağlı iş emri ("+(u.isEmriNo||"")+") de silinecek.":""))){const st=stkMi(u),bn=await urunSil(u);toast(st?"✓ Stoğa geri kondu":"Silindi (Çöp kutusuna alındı)"+(bn?" · iş emri "+bn+" de silindi":""))}
  }catch(err){toast(errText(err))}
};
/* v233: pencere açıkken aynı işi başka biri yapmış olabilir → kaydetmeden önce sunucudaki son hâline bakılır.
   null = silinmiş, undefined = okunamadı (internet yok: ekrandaki bilgiyle devam edilir) */
async function taze(yol){try{const s=await Promise.race([db.ref(yol).once("value"),new Promise((_,no)=>setTimeout(()=>no(0),window.bagDurum&&!bagDurum().bagli?50:4000))]);return s.val()}catch(e){return undefined}}
/* v269: internet yokken / çok yavaşken pencere kilitlenmesin: kayıt telefonda sıraya alınır (kalici.js), ekran beklemez. Sonradan reddedilirse söylenir. */
async function yazG(p){let bitti=0;p.then(()=>{bitti=1},()=>{bitti=1});await Promise.race([p,new Promise(r=>setTimeout(r,window.bagDurum&&!bagDurum().bagli?250:8000))]);if(!bitti)p.catch(e=>toast("⚠️ Kaydedilemedi: "+errText(e)))}window.yazG=yazG;
/* kayıt silinmiş / taşınmış ya da durumu değişmişse anlaşılır hata (bek: beklenen durum) */
async function durBak(yol,bek,kim){const c=await taze(yol);if(c===undefined)return null;if(c===null)throw new Error("Bu kayıt az önce başka biri tarafından silinmiş ya da Dosyalar'a taşınmış. Değişiklik yapılmadı.");
  if(bek&&c.durum!==bek)throw new Error("Bu kaydı az önce başka biri işledi"+(kim&&c[kim]?" ("+c[kim]+")":"")+". İkinci kez kaydedilmedi.");return c}
window.durBak=durBak;
const ayniMi=(a,b)=>JSON.stringify(a||null)===JSON.stringify(b||null);
/* iş emri hâlâ beklenen durumda mı? değilse anlaşılır hata fırlatır */
async function isTaze(e,as){const c=await taze("isEmirleri/"+e.id);if(c===undefined)return;if(c===null)throw new Error("Bu iş emri silinmiş. Kaydedilmedi; pencereyi kapatın.");
  if(as&&c.asama!==as){const l=(c.log&&c.log[as])||{};throw new Error(as==="depo"&&+l.kg>=0&&l.zaman&&["bitti"].includes(c.asama)?"Bu işin depo girişi zaten yapılmış: "+fmt(l.kg)+" kg · "+fmt(l.paket)+" paket ("+(l.kim||"?")+"). İkinci kez kaydedilmedi.":"Bu iş artık bu aşamada değil (şu an: "+(ASL[c.asama]||c.asama)+"). Kaydedilmedi.")}
  if(c.aktarildi)throw new Error("Bu iş az önce sevkiyata verilmiş ya da teslim edilmiş. İkinci kez kaydedilmedi.");
  if(!ayniMi(c.teslimK,e.teslimK))throw new Error("Bu işten az önce kısmi sevk yapılmış, kalan miktar değişti. Pencereyi kapatıp yeniden açın.")}
/* ---------- Sevk listesine al: sevkiyat sorumlusu + araç seçimi ---------- */
let aracU=null,sorL=[];
async function aracAc(u){
  aracU=u;$("aracE").textContent="";$("aracS").value=ARACLAR[u.arac]?u.arac:"";aracYukCiz();
  const sel=$("sorS");sel.innerHTML='<option value="">Yükleniyor...</option>';if(window.bolCiz)bolCiz(u);$("dArac").showModal();
  try{
    const sn=await db.ref("sevkSorumlulari").once("value"),v=sn.val()||{};
    sorL=Object.keys(v).map(k=>({uid:k,ad:String((v[k]&&v[k].ad)||"?")})).sort((a,b)=>a.ad.localeCompare(b.ad,"tr"));
    sel.innerHTML='<option value="">Sevkiyat sorumlusu seçin</option>'+sorL.map(x=>`<option value="${esc(x.uid)}"${x.uid===u.sevkSorumluUid?" selected":""}>${esc(x.ad)}</option>`).join("");
    if(!sorL.length)$("aracE").textContent="Sevkiyat sorumlusu listesi boş. Yönetici bir kez giriş yapınca liste dolar.";
  }catch(e){sel.innerHTML='<option value="">Liste okunamadı</option>';$("aracE").textContent=errText(e)}
}
$("aracX").onclick=()=>$("dArac").close();
/* v202: araç seçerken iki aracın mevcut yükü + bu kayıt eklenince ne olacağı */
function aracYukCiz(){let d=$("aracYuk");if(!d){d=document.createElement("div");d.id="aracYuk";$("aracS").insertAdjacentElement("afterend",d)}
  const u=aracU;if(!u){d.innerHTML="";return}const sec=$("aracS").value;
  d.innerHTML=Object.keys(ARAC_KAP).map(a=>{const ic=urunler.filter(x=>x.durum==="sevk_edilecek"&&x.arac===a&&x.id!==u.id).reduce((t,x)=>t+(+x.kg||0),0),yeni=ic+(a===sec?(+u.kg||0):0);
    return `<div style="margin-top:6px;padding:6px 8px;border-radius:10px;background:${a===sec?"#f0fdf4":"#f8fafc"}"><b style="font-size:13px">${esc(ARACLAR[a])}</b>${a===sec?` <small style="color:#16a34a">(bu kayıt +${esc(fmt(+u.kg||0))} kg)</small>`:""}${yukBar(yeni,ARAC_KAP[a])}</div>`}).join("")}
$("aracS").addEventListener("change",aracYukCiz);
$("aracOk").onclick=async()=>{
  const u=aracU,x=sorL.find(y=>y.uid===$("sorS").value),ar=$("aracS").value;
  if(!u)return;
  if(!x){$("aracE").textContent="Lütfen sevkiyat sorumlusunu seçin.";return}
  if(!ARACLAR[ar]){$("aracE").textContent="Lütfen aracı seçin.";return}
  let kalA=null;try{kalA=window.bolOku?bolOku(u):null}catch(er){$("aracE").textContent=er.message;return}
  const b=$("aracOk");b.disabled=true;
  try{
    {const c=await taze(M().yol+"/"+u.id);if(c===null)throw new Error("Bu kayıt silinmiş ya da geri alınmış. Kaydedilmedi.");
     if(c&&c.durum!==u.durum)throw new Error(c.durum==="sevk_edildi"?"Bu ürün zaten teslim edilmiş ("+(c.teslimEden||"?")+").":c.durum==="sevk_edilecek"?"Bu ürün az önce sevke verilmiş: "+(c.sevkSorumlu||"?")+" · "+(ARACLAR[c.arac]||"?")+". Değiştirmek için SEVK EDİLECEK sekmesine bakın.":"Bu ürünün durumu değişmiş. Pencereyi kapatıp listeye bakın.");
     if(c&&(+c.kg||0)!==(+u.kg||0))throw new Error("Bu ürünün miktarı değişmiş (şu an "+fmt(c.kg)+" kg). Pencereyi kapatıp yeniden açın.")}
    if(kalA){const up={};await urunBol(up,u,kalA,"Kalan kısım");await db.ref().update(up);toast("Kalan kısım Hazır ürünler'de bırakıldı")} /* v215 */
    const mt=(!u.adres&&!u.haritaUrl&&window.musteriTeslimAlan)?musteriTeslimAlan(u.musteri):{};/* v142: teslim yeri Müşterilerim'den */
    await db.ref(M().yol+"/"+u.id).update(Object.assign({durum:"sevk_edilecek",teslimEden:null,arac:ar,sevkSorumlu:x.ad,sevkSorumluUid:x.uid,geri:null},u.arac!==ar||u.durum!=="sevk_edilecek"?{rotaSira:null}:{},mt.haritaUrl||mt.adres?mt:{}));
    $("dArac").close();toast("✓ Sevk listesine alındı: "+ARACLAR[ar]);
    if(window.bil){const nu=urunler.find(z=>z.id===u.id)||u,um=[fmt(nu.kg)+" kg · "+fmt(nu.paket)+" adet",ARACLAR[ar],u.adres||""].filter(Boolean).join(" · ");
      if(u.sevkSorumluUid!==x.uid||u.durum!=="sevk_edilecek")bil(["u_"+x.uid],{t:"sevk",ik:"🚚",b:"🚚 Size sevkiyat verildi: "+(u.musteri||"-"),m:um,git:"sev:sevk_edilecek"});
      else if(u.arac!==ar)bil(["u_"+x.uid],{t:"sevk",ik:"🚚",b:"🚚 Sevkiyatın aracı değişti: "+(u.musteri||"-"),m:um,git:"sev:sevk_edilecek"});
      if(u.sevkSorumluUid&&u.sevkSorumluUid!==x.uid&&u.durum==="sevk_edilecek")bil(["u_"+u.sevkSorumluUid],{t:"sevk",ik:"↪️",b:"↪️ Sevkiyat sizden alındı: "+(u.musteri||"-"),m:"Yeni sorumlu: "+x.ad,git:"sev:sevk_edilecek"})}
  }catch(err){$("aracE").textContent=errText(err)}
  b.disabled=false;
};
/* Sevkiyat sorumlusu listesi: yönetici girişte kullanıcılardan doldurur, sorumlular da kendilerini ekler */
const sorDone={};
function sevkSorYaz(v){
  if(!isAdmin())return;const o={};
  Object.keys(v||{}).forEach(k=>{const x=v[k];if(x&&x.onay===true&&x.rol==="Sevkiyat Sorumlusu")o[k]={ad:String(x.ad||x.kullanici||"?").slice(0,100)}});
  /* v285: liste değişmediyse yazılmaz (her girişte aynı değer yazılıp «Geçmiş»i dolduruyordu) */
  return db.ref("sevkSorumlulari").once("value").then(sn=>{const e=sn.val()||{},k=Object.keys(o);if(k.length===Object.keys(e).length&&k.every(x=>e[x]&&e[x].ad===o[x].ad))return;return db.ref("sevkSorumlulari").set(o)}).catch(()=>{});
}
async function sevkSorKaydet(){
  if(!user||!rec||!rec.onay||sorDone[user.uid])return;sorDone[user.uid]=1;
  try{
    if(isAdmin()){const sn=await db.ref("kullanicilar").once("value");await sevkSorYaz(sn.val()||{})}
    else if(rec.rol==="Sevkiyat Sorumlusu"){const r=db.ref("sevkSorumlulari/"+user.uid),y=String(rec.ad||"?").slice(0,100),e=(await r.once("value")).val();if(!e||e.ad!==y)await r.set({ad:y})}
  }catch(e){sorDone[user.uid]=0}
}
$("bCsv").onclick=()=>{
  const q=v=>'"'+String(v??"").replace(/"/g,'""')+'"',n=v=>q(String(+v||0).replace(".",","));
  const r=[["Tarih","Müşteri","Ürün","Kg","Adet","Adres","Not","Kaydeden","Araç","Sevk sorumlusu"].map(q).join(";")].concat(filtreli().map(u=>[q(trDate(u.tarih)),q(u.musteri),q(u.urun),n(u.kg),n(u.paket),q(u.adres),q(u.not),q(u.ekleyen),q(u.durum!=="hazir"&&ARACLAR[u.arac]?ARACLAR[u.arac]:""),q(u.durum!=="hazir"?u.sevkSorumlu||"":"")].join(";")));
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+r.join("\r\n")],{type:"text/csv;charset=utf-8"}));a.download=mod+"-"+tab+".csv";a.click();
};

/* ---------- Hazır üründen iş emrine (BİTEN) geri alma ---------- */
async function isGeri(u){
  if(!confirm(u.kismiK?"Bu parça sevkiyattan çıkarılıp iş emrine geri alınsın mı? (İş emrinin aşaması değişmez.)":"Bu ürün iş emrine geri alınsın ve İş Emirleri > BİTEN bölümüne dönsün mü?"))return;
  let e=null;
  if(u.isEmriId){const s=await db.ref("isEmirleri/"+u.isEmriId).once("value");if(s.exists())e=Object.assign({id:u.isEmriId},s.val())}
  if(!e&&u.isEmriNo){const s=await db.ref("isEmirleri").orderByChild("eklenmeTarihi").limitToLast(300).once("value"),v=s.val()||{},k=Object.keys(v).find(x=>v[x].no===u.isEmriNo);if(k)e=Object.assign({id:k},v[k])}
  if(!e){toast("Bağlı iş emri bulunamadı (silinmiş olabilir).");return}
  if(e.iptal){toast("Bu iş iptal edilmiş (stoğa alınmış mal). İptali yalnız yönetici, iş kartındaki «↩ İptali kaldır» ile geri alır.");return}
  if(u.kismiK){ /* v214: kısmi sevk parçası → yalnız bu parça geri alınır, miktar işe döner */
    const s=await db.ref("urunler/"+u.id).once("value");if(!s.exists()||s.val().durum!=="hazir"){toast("Bu parça sevk listesine alınmış. Önce Hazır Ürünlere geri alın.");return}
    const up={};await parcaGeri(up,e.id,u.id,u.kismiK);up["urunler/"+u.id]=null;await db.ref().update(up);toast("✓ Parça geri alındı, miktar "+(e.no||"iş emri")+" işine eklendi");return}
  let keys=e.aktarKeys?Object.keys(e.aktarKeys):[];if(!keys.includes(u.id))keys=[u.id];
  const up={};
  for(const k of keys){
    const [a,d]=await Promise.all([db.ref("urunler/"+k).once("value"),db.ref("dosyalar/"+k).once("value")]);
    if(d.exists()){toast("Bu iş emrinin bir kısmı onaylanıp Dosyalar'a taşınmış, geri alınamaz.");return}
    if(a.exists()){if(a.val().durum!=="hazir"){toast("Bu iş emrinin bir kısmı sevk listesine alınmış. Önce hepsini Hazır Ürünlere geri alın.");return}up["urunler/"+k]=null}
  }
  up["isEmirleri/"+e.id+"/aktarildi"]=null;up["isEmirleri/"+e.id+"/aktarTarih"]=null;up["isEmirleri/"+e.id+"/aktarKeys"]=null;
  await db.ref().update(up);
  toast("✓ "+(e.no||"İş emri")+" BİTEN bölümüne geri alındı");
}

/* ---------- Yönetici paneli ---------- */
const ROLLER=Object.keys(YETKI); /* rol listesi tek yerden: YETKI tablosu */
/* adım 4: kişiye özel izinler — rol şablonu varsayılan, kutucuklar sadece farkı kaydeder (kullanicilar/<uid>/izin/<anahtar>) */
const IZ_GRUP=[["Bölümler",[["sevk","Sevkiyat"],["stok","Stok & sipariş"],["is","İş emirleri"],["uretim","Üretim"],["rap","Raporlar"],["tah","Tahsilat & talimat"],["granul","Granül"]]],["İş emri aşamasını ilerletme",[["a_etiket","Etiket"],["a_ekstruder","Ekstruder"],["a_baski","Baskı"],["a_kesim","Kesim"],["a_depo","Depo"]]],["İşlemler",[["isAc","Yeni iş emri aç"],["isDuzenle","İş emri düzenle"],["geriAl","Aşama geri al"],["isSil","İş emri sil"],["fiyat","İş emrinde fiyat"]]]];
const izVarsayilan=(rol,k)=>{const y=YETKI[rol];if(!y)return false;if(k.indexOf("a_")===0)return y.asama.includes(k.slice(2));if(["sevk","stok","is","uretim","rap","tah","granul"].includes(k))return y.mod.includes(k);return !!y[k]};
const izEtkin=(k0,k)=>{const v=k0.izin?k0.izin[k]:undefined;return typeof v==="boolean"?v:izVarsayilan(k0.rol,k)};
const izKayit={},izAcik=new Set();
function izOzet(det,k0){const n=Object.keys(k0.izin||{}).length,sp=det&&det.querySelector("[data-izs]");if(sp){sp.textContent=n?"· "+n+" özel ayar":"· rol şablonu";sp.style.color=n?"#b45309":"#64748b"}}
function izHtml(id,k){const n=k.izin?Object.keys(k.izin).length:0,e=esc(id),a=esc(k.ad||"");
  return `<details data-izd="${e}" ${izAcik.has(id)?"open":""} style="padding:6px 0 8px;border-bottom:1px solid #e2e8f0"><summary style="font-size:14px;font-weight:700;cursor:pointer">🔐 Kişiye özel izinler <span data-izs style="color:${n?"#b45309":"#64748b"}">${n?"· "+n+" özel ayar":"· rol şablonu"}</span></summary>`
  +IZ_GRUP.map(([t,L])=>`<div style="margin-top:6px;font-size:13px;font-weight:700;color:#64748b">${t}</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px">${L.map(([key,ad])=>`<label class="chip" style="padding:4px 9px;font-size:14px"><input type="checkbox" data-iz="${key}" data-uz="${e}" data-ad="${a}"${izEtkin(k,key)?" checked":""}> ${ad}</label>`).join("")}</div>`).join("")
  +`<button class="btn sm b6" style="margin-top:8px" data-izreset data-uz="${e}" data-ad="${a}">↩️ Rol şablonuna dön</button></details>`}
async function kullanicilar(){
  try{
    const s=await db.ref("kullanicilar").once("value"),v=s.val()||{};
    Object.keys(izKayit).forEach(x=>delete izKayit[x]);Object.keys(v).forEach(x=>{izKayit[x]=v[x]});
    sevkSorYaz(v);
    kulSon=v||{};if(window.ynKul)ynKul(v); /* v243: liste ve kişi kartı yönetici panelinde (yonetim.js); düğmelerin işi aşağıda, #ulist üzerinden */
  }catch(e){toast(errText(e))}
}
$("bAdm").onclick=()=>{if(window.yonAc)yonAc("kisi")}; /* v243: Yönetici Paneli › Kişiler */
/* v191: üyeliği kaldır — kayıt + oturumlar silinir, giriş hesabı (Firebase Auth) da kapatılır; iş emri/sevk kayıtları silinmez. Ana yönetici ve kendisi için kapalı. */
async function uyelikKaldir(uid,adi,kul){
  if(!isAdmin()||uid===ANA_UID||uid===user.uid)return;
  if(!confirm("🗑 ÜYELİK KALDIRILACAK\n\n"+adi+(kul?" (@"+kul+")":"")+"\n\nBu kişinin hesabı silinir ve programa bir daha giremez. Kaydettiği iş emirleri, sevkler vb. silinmez.\n\nEmin misiniz?"))return;
  try{
    const up={};up["kullanicilar/"+uid]=null;up["oturum/"+uid]=null;
    up["denetim/"+db.ref("denetim").push().key]={tur:"kullanici",baslik:kisalt(adi,120),detay:kisalt("Üyelik kaldırıldı"+(kul?": @"+kul:""),200),yol:"kullanicilar",id:kisalt(uid,100),kim:kisalt(ad(),100),uid:user.uid,zaman:TSV()};
    await db.ref().update(up);kullanicilar(); /* v235: kaldırılan kişi listeden hemen düşer (sunucu cevabı beklenmez) */
    let not="";
    try{if(!window.bilIstek)throw new Error("yok");await window.bilIstek("/uye-sil",{uid:uid})}catch(er){not=" (giriş hesabı gece temizliğinde kapanır)"}
    toast("✓ Üyelik kaldırıldı: "+adi+not)
  }catch(err){toast(errText(err))}
  kullanicilar()}
$("ulist").onclick=async e=>{const b=e.target.closest("button[data-u]");if(!b)return;
  const u=b.dataset.u,f=b.dataset.f,adi=b.dataset.ad||"";
  if(u===ANA_UID&&user.uid!==ANA_UID){toast("Ana yönetici hesabında değişiklik yapılamaz.");return}
  if(f==="sifre"){sifreAc(u,adi);return}
  if(f==="uyelik"){await uyelikKaldir(u,adi,b.dataset.kul||"");return}
  const yeni=b.dataset.v==="true";
  /* v191: kritik hesap işlemlerinde ikinci onay */
  if(f==="onay"&&!yeni&&!confirm(adi+" ENGELLENSİN mi?\n\nBu kişi programa giremez; tekrar «Onayla» diyene kadar kapalı kalır."))return;
  if(f==="yonetici"&&!confirm(yeni?adi+" YÖNETİCİ yapılsın mı?\n\nYönetici her kaydı görür/siler, kullanıcıları yönetir.":adi+" kişisinin yöneticiliği ALINSIN mı?"))return;
  try{await db.ref("kullanicilar/"+u+"/"+f).set(yeni);
    if(f==="onay"&&!yeni&&window.bilIstek)window.bilIstek("/uye-sil",{uid:u,bild:1}).catch(function(){}); /* engellenen kişiye telefon bildirimi gitmesin */
    if(window.bilHesap&&(f==="yonetici"||yeni))bilHesap(u,f==="yonetici"?(yeni?"Yönetici yapıldınız":"Yöneticilik kaldırıldı"):"Hesabınız onaylandı");
    denetimYaz("kullanici",adi,f+" = "+(yeni?"evet":"hayır"),"kullanicilar",u);kullanicilar()}catch(err){toast(errText(err))}};
$("ulist").onchange=async e=>{const x=e.target.closest("select[data-u]");if(!x)return;
  if(x.dataset.u===ANA_UID&&user.uid!==ANA_UID){toast("Ana yönetici hesabında değişiklik yapılamaz.");kullanicilar();return}
  if(!confirm((x.dataset.ad||"Bu kişi")+" için rol «"+x.value+"» olarak değiştirilsin mi?")){kullanicilar();return}
  try{await db.ref("kullanicilar/"+x.dataset.u+"/rol").set(x.value);if(window.bilHesap)bilHesap(x.dataset.u,"Yeni rolünüz: "+x.value);denetimYaz("kullanici",x.dataset.ad||"","rol = "+x.value,"kullanicilar",x.dataset.u);toast("Rol güncellendi");kullanicilar()}catch(err){toast(errText(err));kullanicilar()}};
$("ulist").addEventListener("toggle",e=>{const d=e.target;if(d&&d.dataset&&d.dataset.izd){if(d.open)izAcik.add(d.dataset.izd);else izAcik.delete(d.dataset.izd)}},true);
$("ulist").addEventListener("change",async e=>{const c=e.target.closest("input[data-iz]");if(!c)return;
  const id=c.dataset.uz,key=c.dataset.iz,k0=izKayit[id];if(!k0)return;const def=izVarsayilan(k0.rol,key),on=c.checked;
  try{await db.ref("kullanicilar/"+id+"/izin/"+key).set(on===def?null:on);if(window.bilHesap){const lb=(IZ_GRUP.flatMap(g=>g[1]).find(z=>z[0]===key)||[key,key])[1];bilHesap(id,lb+": "+(on?"açıldı":"kapatıldı"))}
    k0.izin=k0.izin||{};if(on===def)delete k0.izin[key];else k0.izin[key]=on;
    denetimYaz("kullanici",c.dataset.ad||"","izin "+key+" = "+(on?"açık":"kapalı"),"kullanicilar",id);izOzet(c.closest("details"),k0)}
  catch(err){c.checked=!on;toast(errText(err))}});
$("ulist").addEventListener("click",async e=>{const b=e.target.closest("button[data-izreset]");if(!b)return;
  const id=b.dataset.uz,k0=izKayit[id];if(!k0||!confirm("Bu kişinin özel izinleri silinsin, rol şablonuna dönsün mü?"))return;
  try{await db.ref("kullanicilar/"+id+"/izin").set(null);k0.izin=null;if(window.bilHesap)bilHesap(id,"Özel izinler rol şablonuna döndürüldü");const det=b.closest("details");
    det.querySelectorAll("input[data-iz]").forEach(i=>{i.checked=izVarsayilan(k0.rol,i.dataset.iz)});
    denetimYaz("kullanici",b.dataset.ad||"","izinler rol şablonuna döndürüldü","kullanicilar",id);izOzet(det,k0)}catch(err){toast(errText(err))}});


/* ---------- Denetim kaydı + çöp kutusu ---------- */
const kisalt=(s,n)=>String(s==null?"":s).slice(0,n);
const TSV=()=>firebase.database.ServerValue.TIMESTAMP;
function denetimYaz(tur,baslik,detay,yol,id){
  const o={tur:kisalt(tur,20),baslik:kisalt(baslik,120),kim:kisalt(ad(),100),uid:user.uid,zaman:TSV()};
  if(detay)o.detay=kisalt(detay,200);if(yol)o.yol=kisalt(yol,140);if(id)o.id=kisalt(id,100);
  return db.ref("denetim").push().set(o).catch(()=>{})}
/* Kaydı çöp kutusuna kopyalayıp asıl yerinden siler (tek işlemde). ek: birlikte silinecek ilgili yollar */
async function silCop(yol,id,baslik,ek){
  const s=await db.ref(yol+"/"+id).once("value");if(!s.exists())return false;
  const k=db.ref("cop").push().key,up={},ekl=[];
  for(const p of (ek||[])){try{const x=await db.ref(p).once("value");if(x.exists()){ekl.push({p:p,v:x.val()});up[p]=null}}catch(e){}}
  const c={yol:yol,id:id,tur:kisalt(yol.split("/")[0],20),baslik:kisalt(baslik||id,120),veri:s.val(),kim:kisalt(ad(),100),uid:user.uid,zaman:TSV()};
  if(ekl.length)c.ek=ekl;
  up["cop/"+k]=c;up[yol+"/"+id]=null;
  up["denetim/"+db.ref("denetim").push().key]={tur:"sil",baslik:kisalt(baslik||id,120),yol:kisalt(yol,140),id:kisalt(id,100),kim:kisalt(ad(),100),uid:user.uid,zaman:TSV()};
  await db.ref().update(up);return true}
/* v118: Hazır ürün / Dosya kaydı silinince ona bağlı iş emri de gitsin (yoksa «aktarıldı» işaretiyle gizli kalıyordu).
   Başka parçası hâlâ sürüyorsa iş emri kalır, yalnız bu parça listeden çıkar. Yetki yoksa sessizce atlanır, ana silme bozulmaz. */
async function bagliIsEmriSil(isEmriId,urunKey,u){
  if(!isEmriId)return "";
  if(u&&u.kismiK){try{const up={};if(await parcaGeri(up,isEmriId,urunKey,u.kismiK))await db.ref().update(up)}catch(er){toast("⚠️ Parça silindi ama iş emrindeki miktar güncellenemedi: "+errText(er))}return ""} /* v214: kısmi parçada iş emri SİLİNMEZ */
  try{
    const s=await db.ref("isEmirleri/"+isEmriId).once("value");if(!s.exists())return "";
    const e=s.val(),no=e.no||"İş emri",K=e.aktarKeys?Object.keys(e.aktarKeys).filter(k=>k!==urunKey):[],kal=[];
    for(const k of K){const [a,d]=await Promise.all([db.ref("urunler/"+k).once("value"),db.ref("dosyalar/"+k).once("value")]);if(a.exists()||d.exists())kal.push(k)}
    if(kal.length){const up={};up["isEmirleri/"+isEmriId+"/aktarKeys/"+urunKey]=null;await db.ref().update(up);return ""}
    await silCop("isEmirleri",isEmriId,no,isEkler(isEmriId));
    return no}
  catch(err){return ""}}
const COP_YOL=/^(urunler|stokKalem|tedarikciler|siparisler|sevkAdresleri|isEmirleri|dosyalar|tahsilatlar|sevkTalimat|granulKayit|granulcular|etiketSablon\/[^\/.$#\[\]]+)$/,
  COP_EK=/^(fiyatlar\/(sevk|stok|siparis)|isFiyat|isHareket|etiketGecmis|dosyaFoto)\/[^\/.$#\[\]]+$/,COP_ID=/^[^\/.$#\[\]]+$/;
const zamanTR=t=>t?new Date(t).toLocaleString("tr-TR",{timeZone:TRZ,day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}):"";
const TURAD={granulKayit:"Granül kaydı",granulcular:"Granülcü",urunler:"Sevkiyat",stokKalem:"Stok kalemi",tedarikciler:"Tedarikçi",siparisler:"Sipariş",sevkAdresleri:"Sevk adresi",isEmirleri:"İş emri",dosyalar:"Dosya",etiketSablon:"Etiket şablonu",tahsilatlar:"Tahsilat",sevkTalimat:"Talimat"};
/* v243: Yönetici Paneli › Geçmiş › Çöp kutusu / Denetim: aranabilir, «daha eski» ile devam eder */
let copV={},copN=50,denV={},denN=150;
const trK=s=>String(s==null?"":s).toLocaleLowerCase("tr");
function copCiz(){const q=trK($("copQ").value).trim(),ks=Object.keys(copV).sort((a,b)=>(copV[b].zaman||0)-(copV[a].zaman||0)),
    L=ks.filter(k=>{const c=copV[k];return!q||trK([c.baslik||c.id,TURAD[c.tur]||c.tur,c.kim].join(" ")).includes(q)});
  $("copList").innerHTML=(L.map(k=>{const c=copV[k];return `<div class="ynR"><div><b>${esc(c.baslik||c.id)}</b><small>${esc(TURAD[c.tur]||c.tur||"")} · ${esc(c.kim||"")} · ${esc(zamanTR(c.zaman))}</small></div>
      <div class="ynRb"><button class="ynB ana" data-c="${esc(k)}" data-a="geri">♻️ Geri yükle</button><button class="ynB kr" data-c="${esc(k)}" data-a="sil">Kalıcı sil</button></div></div>`}).join("")||`<p class="ynBos">${q?"Aramaya uyan kayıt yok.":"Çöp kutusu boş."}</p>`)
    +(ks.length>=copN?'<button type="button" class="ynB" data-dahac="1">Daha eski silinenleri getir</button>':"")}
async function copListele(){
  try{const s=await db.ref("cop").orderByChild("zaman").limitToLast(copN).once("value");copV=s.val()||{};copCiz()}catch(e){toast(errText(e))}}
$("copQ").oninput=copCiz;
async function copGeri(k){
  const s=await db.ref("cop/"+k).once("value");if(!s.exists())return;const c=s.val();
  if(!COP_YOL.test(c.yol||"")||!COP_ID.test(c.id||"")||c.veri==null){toast("Bu kayıt güvenlik nedeniyle geri yüklenemez.");return}
  const mv=await db.ref(c.yol+"/"+c.id).once("value");
  if(mv.exists()&&!confirm("Aynı kimlikli bir kayıt şu an mevcut. Üzerine yazılsın mı?"))return;
  if(c.yol==="stokKalem"&&!c.veri.grup){const b=SKAT[katAnh(c.veri.kategori)]||["satis",""];c.veri.grup=b[0];if(b[1])c.veri.bolum=b[1]}
  const up={};up[c.yol+"/"+c.id]=c.veri;
  (Array.isArray(c.ek)?c.ek:Object.values(c.ek||{})).forEach(x=>{if(x&&COP_EK.test(x.p||"")&&x.v!=null)up[x.p]=x.v});
  up["cop/"+k]=null;
  up["denetim/"+db.ref("denetim").push().key]={tur:"geri",baslik:kisalt(c.baslik||c.id,120),yol:kisalt(c.yol,140),id:kisalt(c.id,100),kim:kisalt(ad(),100),uid:user.uid,zaman:TSV()};
  await db.ref().update(up);toast("✓ Geri yüklendi")}
/* v114: bir kaydın içindeki tüm «önizleme#fotoTamAnahtarı» anahtarlarını toplar */
const fotoAnahtarlar=v=>{const o=new Set();if(v==null)return[];const t=JSON.stringify(v),r=/#([A-Za-z0-9_-]{20})(?=")/g;let m;while((m=r.exec(t)))o.add(m[1]);return Array.from(o)};
$("copList").onclick=async e=>{if(e.target.closest("[data-dahac]")){copN+=100;copListele();return}const b=e.target.closest("button[data-c]");if(!b||!isAdmin())return;
  try{
    if(b.dataset.a==="geri")await copGeri(b.dataset.c);
    else if(confirm("Bu kayıt çöp kutusundan da kalıcı olarak silinsin mi? Geri alınamaz.")){
      const cs=await db.ref("cop/"+b.dataset.c).once("value"),up={};up["cop/"+b.dataset.c]=null;
      fotoAnahtarlar(cs.val()).forEach(k=>{up["fotoTam/"+k]=null});await db.ref().update(up);denetimYaz("kalici","Çöp kutusundan kalıcı silindi",null,"cop",b.dataset.c)}
    copListele()}catch(err){toast(errText(err))}};
const DENAD={sil:"🗑️ Silindi",geri:"♻️ Geri yüklendi",kullanici:"👤 Kullanıcı",sifre:"🔑 Şifre",kalici:"❌ Kalıcı silindi",bakim:"🛠️ Bakım","tahsilat-duzenle":"✏️ Tahsilat düzeltildi","tahsilat-geri":"↩️ Tahsilat geri alındı",geriAl:"↩️ İşlem geri alındı",claude:"🤖 Claude",vardiya:"🕘 Vardiya","granul-ad":"♻️ Granülcü adı"};
function denCiz(){const q=trK($("denQ").value).trim(),ks=Object.keys(denV).sort((a,b)=>(denV[b].zaman||0)-(denV[a].zaman||0)),L=ks.filter(k=>{const d=denV[k];return!q||trK([DENAD[d.tur]||d.tur,d.baslik,d.detay,d.kim].join(" ")).includes(q)});
  $("denList").innerHTML=(L.map(k=>{const d=denV[k];return `<div class="ynR"><div><b>${esc(DENAD[d.tur]||d.tur)}</b> ${esc(d.baslik||"")}<small>${esc(d.detay||"")}${d.detay?" · ":""}${esc(d.kim||"")} · ${esc(zamanTR(d.zaman))}</small></div></div>`}).join("")||`<p class="ynBos">${q?"Aramaya uyan kayıt yok.":"Kayıt yok."}</p>`)
    +(ks.length>=denN?'<button type="button" class="ynB" data-dahad="1">Daha eski kayıtları getir</button>':"")}
async function denListele(){try{const s=await db.ref("denetim").orderByChild("zaman").limitToLast(denN).once("value");denV=s.val()||{};denCiz()}catch(e){toast(errText(e))}}
$("denQ").oninput=denCiz;$("denList").onclick=e=>{if(e.target.closest("[data-dahad]")){denN+=300;denListele()}};

/* ---------- Şifre değiştir / yönetici şifre sıfırla ---------- */
let sfHedef=null,kulSon={};
/* v241: adı «sfAc» idi; sipform.js'deki window.sfAc (sipariş formu aç) bunu eziyordu → «Şifremi değiştir» ve yönetici «Şifre sıfırla» 22.12'den beri açılmıyordu. kontrol.js artık ad çakışmasını yakalar. */
function sifreAc(uid,adi){sfHedef=uid?{uid:uid,adi:adi}:null;
  $("sfT").textContent=uid?"🔑 Şifre sıfırla: "+adi:"🔑 Şifremi değiştir";$("sfEskiW").classList.toggle("hide",!!uid);
  ["sfEski","sfYeni","sfYeni2"].forEach(i=>{$(i).value="";$(i).type="password"});$("sfGor").checked=false;$("sfE").textContent="";$("dSf").showModal()}
$("sfGor").onchange=function(){["sfEski","sfYeni","sfYeni2"].forEach(i=>$(i).type=this.checked?"text":"password")};
function sfHata(er){const m=(er&&er.message)||"",c=(er&&er.code)||"";
  if(/wrong-password|invalid-credential|INVALID_LOGIN|INVALID_PASSWORD/i.test(c+m))return"Mevcut şifre hatalı. Hatırlamıyorsanız yöneticiniz size yeni şifre verebilir.";
  if(/functions\/(not-found|internal|unavailable)/.test(c))return"Şifre sıfırlama fonksiyonu kurulu değil (bkz. functions/README.md).";
  if(/permission-denied/.test(c))return"Bu işlem için yönetici olmalısınız.";
  if(/requires-recent-login/.test(c))return"Güvenlik için çıkış yapıp yeniden giriş yapın, sonra tekrar deneyin.";
  return errText(er)}
$("bSf").onclick=()=>sifreAc(null,"");
$("sfIptal").onclick=()=>$("dSf").close();
/* v279: Enter → sıradaki şifre kutusu, sonuncuda Kaydet */
["sfEski","sfYeni","sfYeni2"].forEach((i,n,L)=>$(i).addEventListener("keydown",e=>{if(e.key!=="Enter")return;e.preventDefault();n<2?$(L[n+1]).focus():$("sfOk").disabled||$("sfOk").click()}));
$("sfOk").onclick=async()=>{
  const y=$("sfYeni").value,y2=$("sfYeni2").value,e=$("sfE");e.textContent="";
  if(!y){e.textContent="Yeni şifre yazın.";return}
  if(y!==y2){e.textContent="Yeni şifreler aynı değil.";return}
  {const h=sfHedef?kulSon[sfHedef.uid]||{}:rec||{},z=sifreZayif(y,h.kullanici,h.yonetici===true);if(z){e.textContent=z;return}}
  $("sfOk").disabled=true;
  try{
    if(sfHedef){
      if(!isAdmin())throw new Error("Bu işlem için yönetici olmalısınız.");
      /* v134: ücretsiz yol — Cloudflare bildirim sunucusu (/sifre) yönetici jetonunu doğrulayıp şifreyi değiştirir (Cloud Functions/Blaze gerekmez) */
      if(!window.bilIstek)throw new Error("Bildirim modülü yüklenmedi, sayfayı yenileyin.");
      try{await window.bilIstek("/sifre",{uid:sfHedef.uid,sifre:sifreHz(y)})}
      catch(er){throw new Error(/sunucu yok/.test(er.message)?"Bildirim sunucusu adresi girilmemiş (🔔 Bildirimler → ⚙️ ayarlar).":er.message)}
      denetimYaz("sifre",sfHedef.adi,"Yönetici şifreyi sıfırladı","kullanicilar",sfHedef.uid);toast("✓ Şifre sıfırlandı. Kullanıcıya yeni şifreyi iletin.");
    }else{
      const eski=$("sfEski").value;if(!eski){e.textContent="Mevcut şifrenizi yazın.";$("sfOk").disabled=false;return}
      const cu=auth.currentUser;
      try{await cu.reload()}catch(_){} /* v257: giriş adresi değişmiş olabilir; güncelini al */
      await cu.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(cu.email,sifreHz(eski)));
      await cu.updatePassword(sifreHz(y));
      denetimYaz("sifre",(rec&&rec.ad)||"","Kullanıcı şifresini değiştirdi","kullanicilar",user.uid);toast("✓ Şifreniz değiştirildi");
    }
    $("dSf").close();
  }catch(er){e.textContent=sfHata(er)}
  $("sfOk").disabled=false};

/* ---------- Eski (büyük) fotoğrafları hafiflet: önizleme kayıtta kalır, tam boyut fotoTam'a taşınır ---------- */
async function kayitHafiflet(n,id,r){
  const up={};let c=0;
  const dene=async(yol,v)=>{if(!safeImg(v)||FRAG.test(v)||v.length<20000)return;
    const th=await kucult(v,320);if(!th||th.length>=v.length)return;
    const key=db.ref("fotoTam").push().key;up["fotoTam/"+key]=v;up[n+"/"+id+"/"+yol]=th+"#"+key;c++};
  await dene("foto",r.foto);
  if(r.fotolar)for(const [k,v] of Object.entries(r.fotolar))await dene("fotolar/"+k,v);
  await dene("irsaliye",r.irsaliye);
  if(r.irsEkler)for(const [k,x] of Object.entries(r.irsEkler))if(x)await dene("irsEkler/"+k+"/f",x.f);
  if(c)await db.ref().update(up);
  return c}
$("fgBtn").onclick=async()=>{
  if(!isAdmin())return;
  if(!confirm("Eski büyük fotoğraflar küçük önizlemeye çevrilecek, tam boyutları ayrı bölüme taşınacak (hiçbir fotoğraf silinmez). İşlem birkaç dakika sürebilir ve ekranı kapatmamalısınız.\n\nÖnce JSON yedek aldınız mı? Devam edilsin mi?"))return;
  const d=$("bakimDurum");let kayit=0,foto=0,hata=0;$("fgBtn").disabled=true;
  try{
    for(const n of ["urunler","stokKalem","tahsilatlar","sevkTalimat"]){let son="";
      for(;;){
        let q=db.ref(n).orderByKey();q=son?q.startAt(son).limitToFirst(9):q.limitToFirst(8);
        const s=await q.once("value"),v=s.val()||{},ks=Object.keys(v).filter(k=>k!==son).sort();
        if(!ks.length)break;
        for(const k of ks){son=k;d.textContent=n+": "+kayit+" kayıt tarandı, "+foto+" fotoğraf hafifletildi…";
          try{foto+=await kayitHafiflet(n,k,v[k]||{})}catch(e){hata++}kayit++}
      }}
    d.innerHTML='✓ Bitti: '+kayit+' kayıt tarandı, '+foto+' fotoğraf hafifletildi'+(hata?' <b style="color:#e71d36">('+hata+' kayıt atlandı, tekrar çalıştırabilirsiniz)</b>':'')+'.';
    denetimYaz("bakim","Fotoğraf hafifletme",foto+" fotoğraf, "+kayit+" kayıt")
  }catch(e){d.innerHTML='<b style="color:#e71d36">Durdu: '+esc(errText(e))+'</b> Tekrar çalıştırabilirsiniz; tamamlananlar korunur.'}
  $("fgBtn").disabled=false};

/* ---------- Yedekleme: tüm veriyi JSON / Excel olarak indir (sadece yönetici) ---------- */
const BK_DUGUM=[["kullanicilar",1],["urunler",1],["dosyalar",1],["dosyaPdf",1],["dosyaFoto",1],["stokKalem",1],["stokHareket",1],["tedarikciler",1],["siparisler",1],["sevkAdresleri",1],["sevkTalimat",1],["tahsilatlar",1],["granulcular",1],["granulKayit",1],["fiyatlar",2],["isEmirleri",1],["isFiyat",1],["isHareket",2],["etiketGecmis",2],["etiketSablon",2],["ayarlar",1],["cop",1],["denetim",1],["fotoTam",1],["arizaKayit",1],["arizaFoto",1]];
const bkFotoMu=v=>typeof v==="string"&&(v.slice(0,5)==="data:"||v.length>5000);
function bkTemizle(v,yerine){ // fotoğraf (base64) alanlarını çıkar/yer tutucu koy
  if(bkFotoMu(v))return yerine;
  if(Array.isArray(v))return v.map(x=>bkTemizle(x,yerine));
  if(v&&typeof v==="object"){const o={};Object.keys(v).forEach(k=>{const t=bkTemizle(v[k],yerine);if(t!==undefined)o[k]=t});return o}
  return v}
function bkIndir(blob,ad){const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=ad;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),20000)}
function bkTarih(){const d=new Date(),z=n=>String(n).padStart(2,"0");return d.getFullYear()+"-"+z(d.getMonth()+1)+"-"+z(d.getDate())+"_"+z(d.getHours())+z(d.getMinutes())}
function bkSonGoster(){let t=0;try{t=+localStorage.getItem("sonYedek")||0}catch(e){}
  t=Math.max(t,+window.bkDbT||0); /* v81: başka cihazdan/yöneticiden alınan yedek de sayılır (ayarlar/yedek) */
  const el=$("bkSon");if(!t){el.innerHTML='<b style="color:#e71d36">⚠️ Bu cihazdan henüz yedek alınmadı.</b>';return}
  const g=Math.floor((Date.now()-t)/864e5),tx=new Date(t).toLocaleString("tr-TR",{timeZone:TRZ});
  el.innerHTML=g>=7?'<b style="color:#e71d36">⚠️ Son yedek '+g+' gün önce ('+esc(tx)+'). Yeni yedek alın.</b>':'Son yedek: '+esc(tx)+(g?" ("+g+" gün önce)":" (bugün)")}
async function bkOku(excel){ // her düğümü ayrı okur; okunamayanları bildirir
  const veri={},hata=[];
  for(let i=0;i<BK_DUGUM.length;i++){const ad=BK_DUGUM[i][0];if(excel&&ad==="fotoTam")continue;$("bkDurum").textContent="Okunuyor ("+(i+1)+"/"+BK_DUGUM.length+"): "+ad+"…";
    try{const s=await db.ref(ad).once("value");if(s.exists())veri[ad]=s.val()}catch(e){hata.push(ad+" ("+errText(e)+")")}}
  return{veri,hata}}
function bkBitir(hata,ek){try{localStorage.setItem("sonYedek",String(Date.now()))}catch(e){}
  /* v81: son yedek zamanı veritabanına da yazılır (pano ve tüm yönetici cihazları görsün). Eksik yedekte yazılmaz. */
  if(!hata.length&&isAdmin()){try{db.ref("ayarlar/yedek").set({zaman:firebase.database.ServerValue.TIMESTAMP,kim:String(rec.ad||"").slice(0,100),boyut:String(ek||"").slice(0,60)}).catch(()=>{})}catch(e){}}
  $("bkDurum").innerHTML=hata.length?'<b style="color:#e71d36">⚠️ Şu bölümler okunamadı, yedek eksik: '+esc(hata.join("; "))+'</b>':'✓ Yedek indirildi'+(ek?" · "+esc(ek):"");
  bkSonGoster()}
async function bkCalistir(btn,fn){
  if(!isAdmin()){toast("Bu işlem için yönetici olmalısınız.");return}
  const bt=[$("bkJson"),$("bkXlsx")];bt.forEach(b=>b.disabled=true);
  try{await fn()}catch(e){$("bkDurum").innerHTML='<b style="color:#e71d36">Yedek alınamadı: '+esc(errText(e))+'</b>'}
  bt.forEach(b=>b.disabled=false)}
$("bkJson").onclick=()=>bkCalistir(null,async()=>{
  const r=await bkOku();let v=r.veri;if(!$("bkFoto").checked)v=bkTemizle(v,undefined);
  $("bkDurum").textContent="Dosya hazırlanıyor…";
  const metin=JSON.stringify(v);
  bkIndir(new Blob([metin],{type:"application/json"}),"fabrika-yedek_"+bkTarih()+".json");
  bkBitir(r.hata,(metin.length/1048576).toFixed(1)+" MB")});
/* v258: dış kütüphanelerin mührü (SRI): dosya kaynağında değiştirilmişse tarayıcı çalıştırmaz. Sürüm değişirse özet de değişmeli (yonetim islem=guvenlik gösterir) */
window.SRI={"https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js":"sha384-vtjasyidUo0kW94K5MXDXntzOJpQgBKXmE7e2Ga4LG0skTTLeBi97eFAXsqewJjw","https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js":"sha384-ZZ1pncU3bQe8y31yfZdMFdSpttDoPmOZg2wguVK9almUodir1PghgT0eY7Mrty8H","https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js":"sha384-JcnsjUPPylna1s1fvi1u12X5qjY5OL56iySh75FdtrwhO/SWXgMjoVqcKyIIWOLk","https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js":"sha384-+mbV2IY1Zk/X1p/nWllGySJSUN8uMs+gUAN10Or95UBH0fpj6GfKgPmgC5EXieXG","https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js":"sha384-Pqp51FUN2/qzfxZxBCtF0stpc9ONI6MYZpVqmo8m20SoaQCzf+arZvACkLkirlPz","https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css":"sha384-c6Rcwz4e4CITMbu/NBmnNS8yN2sC3cUElMEMfP3vqqKFp7GOYaaBBCqmaWBjmkjb","https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js":"sha384-NElt3Op+9NBMCYaef5HxeJmU4Xeard/Lku8ek6hoPTvYkQPh3zLIrJP7KiRocsxO"};
window.muhur=el=>{const h=SRI[el.src||el.href];if(h){el.integrity=h;el.crossOrigin="anonymous"}return el};
let xlsxYuk=null;
function xlsxHazir(){if(window.XLSX)return Promise.resolve();
  if(!xlsxYuk)xlsxYuk=new Promise((ok,no)=>{const sc=document.createElement("script");sc.src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";muhur(sc);sc.onload=ok;sc.onerror=()=>{xlsxYuk=null;no(new Error("Excel bileşeni yüklenemedi. İnternet bağlantısını kontrol edin."))};document.head.appendChild(sc)});
  return xlsxYuk}
function bkHucre(k,v){
  if(v==null)return"";
  if(typeof v==="number"&&v>1e11&&/(tarih|zaman)/i.test(k))return new Date(v).toLocaleString("tr-TR",{timeZone:TRZ});
  if(typeof v==="object")v=JSON.stringify(v);
  if(typeof v==="string"&&v.length>32000)v=v.slice(0,32000)+"…";
  return v}
function bkSatirlar(veri,derin){ // düğümü satırlara çevir: [{grup?, id, alanlar…}]
  const sat=[];
  const ekle=(grup,id,kayit)=>{const o={};if(derin===2)o.grup=grup;o.id=id;
    if(kayit&&typeof kayit==="object"&&!Array.isArray(kayit))Object.keys(kayit).forEach(k=>o[k]=bkHucre(k,bkTemizle(kayit[k],"[foto]")));
    else o.deger=bkHucre("deger",bkTemizle(kayit,"[foto]"));sat.push(o)};
  Object.keys(veri||{}).forEach(k1=>{const a=veri[k1];
    if(derin===2&&a&&typeof a==="object")Object.keys(a).forEach(k2=>ekle(k1,k2,a[k2]));else ekle("",k1,a)});
  return sat}
$("bkXlsx").onclick=()=>bkCalistir(null,async()=>{
  $("bkDurum").textContent="Excel bileşeni yükleniyor…";await xlsxHazir();
  const r=await bkOku(true);$("bkDurum").textContent="Excel hazırlanıyor…";
  const wb=XLSX.utils.book_new();let toplam=0;
  BK_DUGUM.forEach(([ad,derin])=>{if(ad==="fotoTam")return;const sat=bkSatirlar(r.veri[ad],derin);if(!sat.length)return;toplam+=sat.length;
    const baslik=[];sat.forEach(o=>Object.keys(o).forEach(k=>{if(!baslik.includes(k))baslik.push(k)}));
    XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(sat,{header:baslik}),ad.slice(0,31))});
  if(!wb.SheetNames.length)throw new Error("İndirilecek veri bulunamadı.");
  XLSX.writeFile(wb,"fabrika-yedek_"+bkTarih()+".xlsx");
  bkBitir(r.hata,toplam+" satır")});


function modUyg(){
  const m=M();
  document.querySelectorAll("#tabs button").forEach((b,i)=>b.textContent=m.tab[i]);
  document.querySelectorAll("#mods button").forEach(b=>b.classList.toggle("on",b.dataset.m===mod));
  $("mt").textContent=m.baslik;$("lMu").textContent=m.mu;
  const o=$("du").options;o[0].text=m.sec[0];o[1].text=m.sec[1];
  document.querySelectorAll(".sevkonly").forEach(e=>e.classList.toggle("hide",mod!=="sevk"));
  $("bSave").textContent=editId?"💾 Değişiklikleri Kaydet":m.kayit;
}


/* ================= STOK (satın alınan malzemeler) ================= */
var fRef=null,fyErr=0,fyat={sevk:{},stok:{},siparis:{}},kFB="";
var panel="sevk",sRef=null,sKalem=[],kEdit=null,kFotos=[],hs=null,kSel=new Set(),kVals={};
const UN=[["adet","Adet"],["koli","Koli"],["paket","Paket"],["rulo","Rulo"],["masura","Masura"],["kg","Kg"],["metre","Metre"]],UL=Object.fromEntries(UN);
/* v220: STOK LİSTELERİ — grup: "sarf" (kullandığımız) | "satis" (alıp ya da üretip sattığımız); bolum: sayımını yapan (ekstruder|baski|kesim|sevk|yon). Kalemde yazılı değilse kategoriden bulunur. */
const SGRUP={sarf:"🏭 SARF MALZEME",satis:"🛒 SATIŞ ÜRÜNLERİ"},SBOLUM={ekstruder:"Ekstruder",baski:"Matbaa",kesim:"Kesim",sevk:"Sevkiyat",yon:"Yönetici"};
/* v243: hammadde (granül) sayımını YALNIZ yöneticiler yapar (bolum «yon»); muhasebe/depo bu kalemleri görür, sipariş gelince girişini yapar ama sayamaz */
const SKAT={"hammadde (granül)":["sarf","yon"],"masterbatch":["sarf","ekstruder"],"mürekkep":["sarf","baski"],"vernik":["sarf","baski"],"alkol":["sarf","baski"],"koli":["sarf","kesim"],"masura":["sarf","kesim"],"palet":["sarf","kesim"],"streç film":["satis","sevk"]};
const katAnh=c=>String(c||"").trim().toLocaleLowerCase("tr");
/* v241: bir kategorinin kalemlerini farklı bölümler sayabilir (KOLİ: kesim + sevkiyat) → yeni kalem için önce tablo, yoksa kategorideki çoğunluk */
const katBilgi=c=>{const a=katAnh(c);if(SKAT[a])return SKAT[a];const n={};if(a)sKalem.forEach(x=>{if(x.grup&&katAnh(x.kategori)===a){const k=x.grup+"|"+(x.bolum||"");n[k]=(n[k]||0)+1}});const e=Object.keys(n).sort((x,y)=>n[y]-n[x])[0];return e?e.split("|"):["satis",""]};
const sGrup=k=>SGRUP[k.grup]?k.grup:katBilgi(k.kategori)[0],sBolum=k=>k.grup?k.bolum||"":katBilgi(k.kategori)[1];
var sGr="sarf";
const norm=k=>{
  if(k.mik&&typeof k.mik==="object")return{mik:k.mik,min:(k.min&&typeof k.min==="object")?k.min:{}};
  const u=(UN.find(x=>x[1]===k.birim)||UN[0])[0];
  return{mik:{[u]:+k.miktar||0},min:{[u]:+k.min||0}};
};
const para=(n,pb)=>fmt(n)+" "+(PB[pb]||"₺"); /* v210: siparişte USD/EUR olabilir */
var kdvAyar={};
const KD={sevk:["skc","skw","skr","skm","skg"],sip:["okc","okw","okr","okm","okg"]};
const kdvHesap=(f,q)=>{const r=+f.kdv||0,h=(f.kdvDahil&&r?f.tutar/(1+r/100):f.tutar)*q,k=h*r/100;return{h,k,t:h+k,r}};
/* Fiyat geçmişi: artık sadece siparişlerdeki birim fiyatlardan gelir */
function fyGecmis(kid,birim,haric){const R=[];
  sSip.forEach(o=>{if(haric&&o.id===haric)return;const pf=(fyat.siparis||{})[o.id];if(!pf||!pf.f)return;
    satirlar(o).forEach((x,i)=>{if(x.kalemId!==kid||x.birim!==birim)return;const p=pf.f[i];if(p==null)return;
      R.push({t:o.eklenmeTarihi||0,q:+x.miktar||0,p:+p,kdv:pf.kdv,dahil:!!pf.kdvDahil,pb:pf.pb||"TRY",firma:o.firma||"",oid:o.id})})});
  return R.sort((a,b)=>b.t-a.t)}
const sonFy=(kid,u)=>fyGecmis(kid,u)[0]||null;
const stokVal=k=>{const n=norm(k).mik;let a={h:0,k:0,t:0},c=0;
  for(const u in n){const q=+n[u]||0;if(!(q>0))continue;const g=sonFy(k.id,u);if(!g||g.pb!=="TRY")continue; /* dövizli alış ₺ toplamına katılmaz */
    const v=kdvHesap({tutar:g.p,kdv:g.kdv,kdvDahil:g.dahil},q);a.h+=v.h;a.k+=v.k;a.t+=v.t;c++}
  return c?Object.assign(a,{r:a.k>0?1:0}):null};
const sevkTop=u=>{const f=(fyat.sevk||{})[u.id];if(!f)return null;return kdvHesap(f,f.esas==="kg"?(+u.kg||0):f.esas==="adet"?(+u.paket||0):1)};
const kdvTxt=f=>f.kdv!=null?" · KDV %"+esc(fmt(f.kdv))+(f.kdvDahil?" dahil":" hariç"):"";
const topTxt=v=>v.r?`${esc(para(v.h,v.pb))} + KDV ${esc(para(v.k,v.pb))} = <b>${esc(para(v.t,v.pb))}</b>`:`<b>${esc(para(v.t,v.pb))}</b>`;
const csvN=v=>'"'+String(+v||0).replace(".",",")+'"';
function sumV(list,fn){return list.reduce((a,x)=>{const v=fn(x);return v?{h:a.h+v.h,k:a.k+v.k,t:a.t+v.t}:a},{h:0,k:0,t:0})}
const sumTxt=t=>t.k>0?`${para(t.h,t.pb)} + KDV ${para(t.k,t.pb)} = ${para(t.t,t.pb)}`:para(t.t,t.pb);
function sFyHtml(u){const f=(fyat.sevk||{})[u.id];if(!f)return"";
  return `<div class="addr" style="background:#fefce8;border-color:#fde68a;color:#854d0e">💰 <b>${esc(para(f.tutar))}${({kg:" / kg",adet:" / adet",toplam:" (toplam)"})[f.esas]||""}</b>${kdvTxt(f)}<br>Toplam: ${topTxt(sevkTop(u))}</div>`}
function kFyHtml(k){const n=norm(k).mik,R=UN.filter(([u])=>u in n).map(([u,l])=>{const g=sonFy(k.id,u);
    return g?`${esc(para(g.p,g.pb))} / ${esc(l.toLowerCase())} <span class="mut">(${esc(tarih(g.t))}${g.firma?" · "+esc(g.firma):""})</span>${g.kdv!=null?" · KDV %"+esc(fmt(g.kdv))+(g.dahil?" dahil":" hariç"):""}`:""}).filter(Boolean);
  if(!R.length)return"";const v=stokVal(k);
  return `<div class="addr" style="background:#fefce8;border-color:#fde68a;color:#854d0e">💰 Son alış fiyatı:<br>${R.join("<br>")}${v?`<br>Stok değeri: ${topTxt(v)}`:""}</div>`}
const sFyCsv=u=>{const f=(fyat.sevk||{})[u.id];if(!f)return Array(6).fill('""');const v=sevkTop(u);return[csvN(f.tutar),'"'+f.esas+'"',csvN(v.r),csvN(v.h),csvN(v.k),csvN(v.t)]};
const kFyCsv=k=>{const n=norm(k).mik,P=UN.filter(([u])=>u in n).map(([u,l])=>[l,sonFy(k.id,u)]).filter(x=>x[1]);if(!P.length)return Array(6).fill('""');
  const v=stokVal(k)||{h:0,k:0,t:0},q=x=>'"'+x+'"';
  return[q(P.map(x=>String(x[1].p).replace(".",",")).join(" | ")),q(P.map(x=>x[0]).join(" | ")),csvN(P[0][1].kdv||0),csvN(v.h),csvN(v.k),csvN(v.t)]};
/* KDV formu */
function kdvUI(m){const [c,w,r,mo,g]=KD[m].map($);w.classList.toggle("hide",!c.checked);
  g.innerHTML=(Array.isArray(kdvAyar.gecmis)?kdvAyar.gecmis:Object.values(kdvAyar.gecmis||{})).map(x=>`<button type="button" class="btn sm b6" style="margin:0" data-r="${esc(x)}">%${esc(fmt(x))}</button>`).join("")}
function kdvSet(m,f){const [c,w,r,mo]=KD[m].map($),on=!!(f&&f.kdv!=null);c.checked=on;r.value=on?f.kdv:(kdvAyar.son!=null?kdvAyar.son:"");mo.value=f&&f.kdvDahil?"dahil":"haric";kdvUI(m)}
function kdvGet(m){const [c,w,r,mo]=KD[m].map($);if(!c.checked)return{};const v=parseFloat(r.value);if(!(v>=0&&v<=100))return null;return{kdv:v,kdvDahil:mo.value==="dahil"}}
async function kdvKaydet(v){const old=Array.isArray(kdvAyar.gecmis)?kdvAyar.gecmis:Object.values(kdvAyar.gecmis||{});
  await db.ref("fiyatlar/ayar/kdv").set({son:v,gecmis:[v].concat(old.filter(x=>x!==v)).slice(0,6)})}
["sevk","sip"].forEach(m=>{const [c,w,r,mo,g]=KD[m];$(c).onchange=()=>kdvUI(m);$(g).onclick=e=>{const x=e.target.dataset.r;if(x!=null)$(r).value=x}});
function fiyatBaglan(){
  if(isAdmin()){if(!fRef){fRef=db.ref("fiyatlar");fRef.on("value",x=>{const v=x.val()||{};fyat={sevk:v.sevk||{},stok:v.stok||{},siparis:v.siparis||{}};kdvAyar=(v.ayar&&v.ayar.kdv)||{};
    if(!$("skc").checked)kdvSet("sevk",null);if(!$("okc").checked&&!$("dSip").open)kdvSet("sip",null);else kdvUI("sip");kdvUI("sevk");listele();stokListele();if(typeof dosListele==="function")dosListele()},e=>{if(fRef){fRef.off();fRef=null}if(isAdmin()&&!fyErr){fyErr=1;toast("Fiyatlar okunamadı. Veritabanı kurallarının son sürümünün yayınlandığını kontrol edin.")}})}}
  else if(fRef){fRef.off();fRef=null;fyat={sevk:{},stok:{},siparis:{}}}
}
const ust=(v,m)=>v<=0?"no":(m>0&&v<=m)?"lo":"ok";
const dur=k=>{const n=norm(k),ks=Object.keys(n.mik);if(!ks.length||ks.every(u=>!(n.mik[u]>0)))return k.hk||ks.some(u=>n.min[u]>0)?"no":"bos"; /* v212: hiç miktar girilmemiş kalem «tükendi» sayılmaz */ return ks.some(u=>n.min[u]>0&&n.mik[u]<=n.min[u])?"lo":"ok"};
const azMi=k=>{const d=dur(k);return d==="lo"||d==="no"};window.azMi=azMi;
const fmtQ=(o,z)=>UN.filter(([u])=>o&&u in o&&(z||+o[u]>0)).map(([u,l])=>fmt(o[u])+" "+l).join(", ")||"-";
/* ---- adım 3: rolün göremediği bölümleri gizle ---- */
const BOLUMLER=["sevk","stok","is","etiket","uretim","rap","tah","granul","dos","mal"],ilkBolum=()=>BOLUMLER.find(modGor)||null;
function menuUygula(){
  document.querySelectorAll("[data-go]").forEach(b=>b.classList.toggle("hide",!modGor(b.dataset.go)));
  const is=isVeriGor();{const el=$("mQr");if(el)el.classList.toggle("hide",!is)} /* 🔔 zil artık herkeste görünür (v122) */
  const n=$("menuYok");if(n)n.classList.toggle("hide",!!ilkBolum());
  $("bMenu").classList.toggle("hide",!!anaBolum()&&!BOLUMLER.some(m=>m!=="stok"&&m!==anaBolum()&&modGor(m))); /* v230: operatöre ek bölüm (örn. Sevkiyat) açıldıysa menüye dönebilsin */
  {const f=$("sevForm"),b=$("sevFormB");if(f)f.classList.toggle("hide",!sevForm());if(b)b.classList.toggle("hide",!sevForm())}
  /* "Tahsilat" menü düğmesi yalnız sevkiyat yetkisi OLMAYANLARA görünür (sevkiyatı olanlar zaten Sevkiyat içindeki sekmeden girer) */
  {const t=document.querySelector('[data-go="tah"]');if(t)t.classList.toggle("hide",!(modGor("tah")&&!modGor("sevk")))}
  {const sv=modGor("sevk"),th=tahGor(),tp=tahsilatGor();document.querySelectorAll("#vtabs button").forEach(b=>{const v=b.dataset.v;b.classList.toggle("hide",(v==="sev"||v==="adr")?!sv:v==="tah"?!tp:!th)})}
  ["bCsv","aCsv","aToplu","aTam"].forEach(i=>{const c=$(i);if(c)c.classList.toggle("hide",!sevForm())}); /* şoför Excel almaz; toplu adres işleri (v231) ofisin */
}
function modSec(m){
  if(!modGor(m)){const f=ilkBolum();if(!f){toast("Bu bölüm için yetkiniz yok.");menuOk=false;show("vMenu");return}m=f}
  panel=m;if(m==="tah")vTabSet("tah");
  document.querySelectorAll("#mods button").forEach(b=>b.classList.toggle("on",b.dataset.m===m));
  $("pSevk").classList.toggle("hide",m!=="sevk"&&m!=="tah");$("pStok").classList.toggle("hide",m!=="stok");$("pMal").classList.toggle("hide",m!=="mal");if(m==="mal"){if(window.malAc)window.malAc()}else if(window.malKapat)window.malKapat();$("pIs").classList.toggle("hide",m!=="is");$("pEt").classList.toggle("hide",m!=="etiket");$("pUr").classList.toggle("hide",m!=="uretim");$("pRap").classList.toggle("hide",m!=="rap");$("pGranul").classList.toggle("hide",m!=="granul");$("pDos").classList.toggle("hide",m!=="dos");
  $("mt").textContent=m==="sevk"?"SEVKİYAT":m==="tah"?"TAHSİLAT":m==="is"?"İŞ EMİRLERİ":m==="etiket"?"ETİKET":m==="uretim"?"ÜRETİM":m==="rap"?"RAPORLAR":m==="mal"?"ADET & MALİYET":m==="granul"?"GRANÜL":m==="dos"?"DOSYALAR":"STOK & SİPARİŞ";if(m==="granul"){if(window.granAc)window.granAc()}else if(window.granKapat)window.granKapat();if(m==="rap"&&window.rapAc)window.rapAc();setTimeout(isfSigdir,60);setTimeout(isfSigdir,400);
  if(m==="stok")stokYukle();else stokKapat();if(m==="is"||m==="uretim"||m==="etiket"){isYukle();if(m==="uretim"&&!isAdmin()&&yRol()){const o=yRol().asama.find(k=>URA.includes(k));if(o)uTab=o}}else isKapat();if(m==="dos"&&window.ADF)ADF.sekme("dos");if(m==="dos"&&!window.dRef)dosYukle();$("iAdd").classList.toggle("hide",!canIsAc())}
$("mods").onclick=e=>{const m=e.target.dataset.m;if(!m||m===panel)return;modSec(m)};
document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>{menuOk=true;modSec(b.dataset.go);show("vApp");window.scrollTo(0,0)});
$("bMenu").onclick=()=>{menuOk=false;show("vMenu");window.scrollTo(0,0);if(window.panoGoster)window.panoGoster()};
function stokKapat(){if(sRef){sRef.off();sRef=null}if(tRef){tRef.off();tRef=null}if(oRef){oRef.off();oRef=null}}
function stokYukle(){stokKapat();const tam=stokTam(),bl=!tam&&stokBolum();sRef=bl?db.ref("stokKalem").orderByChild("bolum").equalTo(bl):db.ref("stokKalem");
  $("pStok").classList.toggle("sinirli",!tam);$("sGeri").classList.toggle("hide",!anaBolum());if(!tam&&sTab!=="kal")sTabSet("kal");if(window.sayimBilgi)sayimBilgi();
  sRef.on("value",x=>{const v=x.val()||{};sKalem=Object.keys(v).map(k=>Object.assign({id:k},v[k]));stokListele()},e=>toast("Stok okunamadı: "+errText(e)));
  if(!tam){sTed=[];sSip=[];return}
  tRef=db.ref("tedarikciler");
  tRef.on("value",x=>{const v=x.val()||{};sTed=Object.keys(v).map(k=>Object.assign({id:k},v[k]));stokListele()},e=>toast("Tedarikçiler okunamadı: "+errText(e)+" (Firebase kurallarını güncellediniz mi?)"));
  oRef=db.ref("siparisler").orderByChild("eklenmeTarihi").limitToLast(300);
  oRef.on("value",x=>{const v=x.val()||{};sSip=Object.keys(v).map(k=>Object.assign({id:k},v[k]));stokListele()},e=>toast("Siparişler okunamadı: "+errText(e)+" (Firebase kurallarını güncellediniz mi?)"))}
fbKur("sq",{sel:["sc","sd"],fn:()=>stokListele(),etiket:"eklenme tarihi"});
document.querySelectorAll("#pStok .hl.fl").forEach(b=>b.onclick=()=>{
  const v=b.dataset.f;$("sd").value=($("sd").value===v)?"":v;$("sq").value="";$("sc").value="";$("sqD1").value="";$("sqD2").value="";stokListele();
  $("sList").scrollIntoView({behavior:"smooth",block:"start"})});
function stokListele(){
  if(panel!=="stok")return;
  const cats=[...new Set(sKalem.map(k=>k.kategori).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"tr")),cur=$("sc").value;
  $("sc").innerHTML='<option value="">Tüm kategoriler</option>'+cats.map(c=>`<option${c===cur?" selected":""}>${esc(c)}</option>`).join("");
  $("dl").innerHTML=cats.map(c=>`<option value="${esc(c)}">`).join("");
  const uniq=f=>[...new Set(sKalem.map(k=>(k[f]||"").trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"tr"));
  $("dlt").innerHTML=[...new Set(uniq("tedarikci").concat(sTed.map(t=>(t.firma||"").trim()).filter(Boolean)))].sort((a,b)=>a.localeCompare(b,"tr")).map(c=>`<option value="${esc(c)}">`).join("");
  $("dlk").innerHTML=uniq("kalite").map(c=>`<option value="${esc(c)}">`).join("");
  $("dle").innerHTML=uniq("ebat").map(c=>`<option value="${esc(c)}">`).join("");
  {const f=$("sd").value;document.querySelectorAll("#pStok .hl.fl").forEach(b=>b.classList.toggle("act",b.dataset.f===f))}
  /* v220: sarf / satış sekmesi — sayaçlar ve değer seçili listeye göre */
  const cift=stokTam()||!stokBolum(),GL=cift?sKalem.filter(k=>sGrup(k)===sGr):sKalem;$("sGrs").classList.toggle("hide",!cift);
  {const t=isAdmin()?sumV(GL,stokVal):{h:0,k:0,t:0};$("sVal").classList.toggle("hide",!isAdmin()||!(t.t>0));$("sVn").textContent=sumTxt(t)}
  $("sK").textContent=GL.length;$("sA").textContent=GL.filter(k=>dur(k)==="lo").length;$("sT").textContent=GL.filter(k=>dur(k)==="no").length;$("sY").textContent=sSip.filter(o=>o.durum==="bekliyor").length;oKalemTazele();
  {const nl=sKalem.filter(azMi).length;$("sTas").classList.toggle("hide",!nl);$("sTas").textContent=`🧾 Azalanlardan sipariş oluştur (${nl})`}
  const st=fbDurum("sq"),fc=$("sc").value,fd=$("sd").value;
  const L0=sKalem.filter(k=>fbEsles(st,[k.ad,k.kategori,k.ebat,k.kalite,k.tedarikci,k.not,k.ekleyen],k.eklenmeTarihi)&&(!fc||k.kategori===fc)&&(!fd||dur(k)===fd)).sort(kSirala),suz=st.aktif||!!fc||!!fd;
  /* arama öbür listede sonuç verdiyse oraya geçilir */
  if(cift&&(st.aktif||fc)&&L0.length&&!L0.some(k=>sGrup(k)===sGr))sGr=sGr==="sarf"?"satis":"sarf";
  if(cift)$("sGrs").innerHTML=Object.keys(SGRUP).map(g=>`<button type="button" data-g="${g}" class="${g===sGr?"on":""}">${SGRUP[g].replace(/^(\S+) /,'<i class="em">$1 </i>')} (${L0.filter(k=>sGrup(k)===g).length})</button>`).join("");
  const L=cift?L0.filter(k=>sGrup(k)===sGr):L0;
  fbSay("sq",L.length,cift?sKalem.filter(k=>sGrup(k)===sGr).length:sKalem.length,"kalem");
  $("sList").innerHTML=L.length?kGrupHtml(L,suz):`<div class="empty">${sKalem.length?"Kalem bulunamadı.":stokTam()?'Kalem bulunamadı. "Yeni kalem ekle" ile başlayın.':"Bölümünüze ait stok kalemi yok."}</div>`;
  tedListele();sipListele();
}
/* v211: liste sırası (Excel listesindeki sıra) → ad; ekranda kategori kategori açılır-kapanır. Arama/filtre varken hepsi açık. */
/* v296 (sahip, 30.12.2026): «beyazı beyazın altına, siyahı siyahın altına» — mürekkep ve masterbatch markaya göre değil RENGE göre dizilir; aynı renkte markalar alt alta.
   Sayım, stok listesi, sipariş ve dışa aktarma aynı sırayı kullanır; sonradan eklenen boya da adındaki renge göre yerini bulur. */
const RENK=[["BEYAZ",/BEYAZ/],["SİYAH",/SİYAH/],["KIRMIZI",/KIRMIZI/],["BORDO",/BORDO/],["MAGENTA",/MAGENTA/],["TURUNCU / ORANJ",/TURUNCU|ORANJ|ORANGE/],["SARI",/SARI/],["YEŞİL",/YEŞİL/],["LACİVERT",/LACİVERT/],["MAVİ",/MAVİ/],["KAHVE",/KAHVE/],["BEJ",/BEJ/],["KREM",/KREM/],["FİLDİŞİ",/FİLDİŞİ/],["ALTIN YALDIZ / BAKIR",/YALDIZ|BAKIR/],["GÜMÜŞ YALDIZ",/GÜMÜŞ/],["VERNİK",/VERNİK/],["DİĞER",/./]];
const RENK_ILK=[16,15,14]; /* «GÜMÜŞ YALDIZ», «ALTIN YALDIZ» başka renk adından önce tanınsın */
function renkNo(k){if(!/mürekkep|masterbatch/i.test(k.kategori||""))return -1;const t=(k.ad||"").toLocaleUpperCase("tr");for(const i of RENK_ILK)if(RENK[i][1].test(t))return i;const n=RENK.findIndex(r=>r[1].test(t));return n<0?17:n}
const renkBas=(k,o)=>{const n=renkNo(k);return n<0||o&&renkNo(o)===n&&(o.kategori||"")===(k.kategori||"")?"":`<div class="renkB">${RENK[n][0]}</div>`}; /* renk değişince küçük başlık */
const kSiraNo=k=>{const n=renkNo(k);return n<0?+k.sira||9999:20000+(/mürekkep/i.test(k.kategori)?100:0)+n};
const kSirala=(a,b)=>kSiraNo(a)-kSiraNo(b)||(a.ad||"").localeCompare(b.ad||"","tr");
var kGrAcik=new Set();
$("sGrs").onclick=e=>{const b=e.target.closest("[data-g]");if(!b||b.dataset.g===sGr)return;sGr=b.dataset.g;$("sc").value="";stokListele()};
$("sGeri").onclick=()=>{modSec("uretim");window.scrollTo(0,0)};
function kGrupHtml(L,hep){const G=new Map();L.forEach(k=>{const c=(k.kategori||"").trim()||"Kategorisiz";if(!G.has(c))G.set(c,[]);G.get(c).push(k)});
  return[...G.keys()].sort((a,b)=>a==="Kategorisiz"?1:b==="Kategorisiz"?-1:a.localeCompare(b,"tr")).map(c=>{const M=G.get(c),ac=hep||kGrAcik.has(c),nl=M.filter(k=>dur(k)==="lo").length,nn=M.filter(k=>dur(k)==="no").length,kl=M.some(k=>k.kalite);
    return`<div class="kGr"><button type="button" class="kGrB" data-gr="${esc(c)}"><span>${ac?"▼":"▶"} <b>${esc(c.toLocaleUpperCase("tr"))}</b> (${M.length})${stokTam()&&M.some(k=>SBOLUM[sBolum(k)])?` <small class="mut">· ${[...new Set(M.map(k=>SBOLUM[sBolum(k)]).filter(Boolean))].join(" + ")} sayar</small>`:""}</span><span class="kGrS">${nl?`<i class="lo">${nl} azalan</i>`:""}${nn?`<i class="no">${nn} tükenen</i>`:""}</span></button>${ac?(kl?'<div class="kBas"><span>STOK ADI</span><span>KOD / KALİTE</span><span>EBAT</span><span>MEVCUT</span><span></span></div>':"")+M.map((k,i)=>renkBas(k,M[i-1])+kkart(k)).join(""):""}</div>`}).join("")}
function kkart(k){
  const d=dur(k),id=esc(k.id),n=norm(k),c={ok:["hazir-border","badge-hazir","YETERLİ"],lo:["sevk-border","badge-sevk","AZALIYOR"],no:["tamam-border","badge-no","TÜKENDİ"],bos:["","badge-bos","GİRİLMEDİ"]}[d];
  const canDel=isAdmin()||(k.ekleyenUid&&k.ekleyenUid===user.uid),open=kAcik.has(k.id),ph=stokFoto(k);
  const bek=sSip.filter(o=>o.durum==="bekliyor").flatMap(o=>satirlar(o).filter(x=>x.kalemId===k.id&&kalanQ(x)>0).map(x=>fmt(kalanQ(x))+" "+(UL[x.birim]||x.birim)+" ("+(o.firma||"")+")"));
  const chips=UN.filter(([u])=>u in n.mik).map(([u,l])=>{const v=+n.mik[u]||0,m=+n.min[u]||0,col={ok:"#0c4a6e",lo:"#b45309",no:"#b91c1c"}[ust(v,m)];const g=adKgT(k,u,v);return `<span style="color:${col};font-weight:800">${esc(fmt(v))} ${l}</span>${g?` <small class="mut">(${esc(g)})</small>`:""}`}).join(" · ");
  const kr=UN.filter(([u])=>u in n.mik&&+n.min[u]>0).map(([u,l])=>fmt(n.min[u])+" "+l).join(", ");
  const meta=k.tedarikci?"🏢 "+esc(k.tedarikci):"";
  return `<div class="item c ${c[0]}">
  <div class="kh" data-id="${id}" style="display:flex;gap:8px;align-items:center;cursor:pointer">
    ${ph?`<img class="th" loading="lazy" src="${ph}" alt="">`:""}
    <div class="kRow">
      <b class="nm">${esc(k.ad)}</b><span class="kK">${esc(k.kalite||"")}</span><span class="kE">${esc(k.ebat||"")}</span>
      <span class="kM">${chips||"-"}${bek.length?' <span title="Siparişte">🧾</span>':""}</span><span class="badge ${c[1]}">${c[2]}</span>
    </div><span class="chev">${open?"▲":"▼"}</span>
  </div>
  <div class="dt${open?"":" hide"}">
    ${(()=>{let L=fotoListe(k);if(!L.length&&ph)L=[ph];return L.length===1?`<img loading="lazy" src="${L[0]}" alt="" style="max-height:140px">`:L.length?`<div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0">${L.map(x=>`<img loading="lazy" src="${x}" alt="" style="width:calc(50% - 3px);height:110px;margin:0;object-fit:cover">`).join("")}</div>`:""})()}
    ${meta?`<div class="sub">${meta}</div>`:""}
    ${kr?`<div class="sub">Kritik seviye: ${esc(kr)}</div>`:""}
    ${bek.length?`<div class="addr" style="background:#fff7ed;border-color:#fed7aa;color:#9a3412">🧾 Siparişte: ${esc(bek.join(" · "))}</div>`:""}
    ${isAdmin()?kFyHtml(k):""}
    ${k.not?`<div class="note">📌 ${esc(k.not)}</div>`:""}
    ${sGrup(k)==="satis"&&window.SU&&SU.yetki()&&sevForm()?`<button class="btn b4" style="width:100%;margin:8px 0 0" data-a="ver" data-id="${id}">🚚 Müşteriye ver (stoktan düşer)</button>`:""}
    <div class="acts s"><button class="btn b3" data-a="in" data-id="${id}">＋ Giriş</button><button class="btn b2" data-a="out" data-id="${id}">− Çıkış</button>
    <button class="btn b6" data-a="gec" data-id="${id}">📜 Geçmiş</button>${stokTam()?`<button class="btn b6" data-a="yaz" data-id="${id}">🖨️ Yazdır</button><button class="btn b6" data-a="edit" data-id="${id}">✏️ Düzenle</button>`:""}
    ${canDel&&stokTam()?`<button class="btn b5 i" data-a="del" data-id="${id}">🗑️<small>Sil</small></button>`:""}</div>
  </div></div>`;
}
$("sList").onclick=async e=>{
  {const g=e.target.closest("[data-gr]");if(g){const c=g.dataset.gr;if(kGrAcik.has(c))kGrAcik.delete(c);else kGrAcik.add(c);stokListele();return}}
  const h=e.target.closest(".kh");
  if(h&&!e.target.closest("button")){const id=h.dataset.id,dt=h.parentElement.querySelector(".dt");
    if(kAcik.has(id))kAcik.delete(id);else kAcik.add(id);
    dt.classList.toggle("hide",!kAcik.has(id));h.querySelector(".chev").textContent=kAcik.has(id)?"▲":"▼";return}
  const b=e.target.closest("button[data-a]");if(!b)return;const k=sKalem.find(x=>x.id===b.dataset.id);if(!k)return;
  const a=b.dataset.a;
  if(a==="in"||a==="out")hAc(k,a==="in"?"giris":"cikis");
  else if(a==="ver")SU.verAc(k.id);
  else if(a==="gec")gecAc(k);
  else if(a==="edit")kAc(k);
  else if(a==="del"&&confirm(`"${k.ad}" silinsin mi? (Geçmiş hareket kayıtları saklanır)`)){try{await silCop("stokKalem",k.id,k.ad,isAdmin()?["fiyatlar/stok/"+k.id]:[]);toast("Silindi (Çöp kutusuna alındı)")}catch(err){toast(errText(err))}}
};
/* kalem ekle / düzenle */
function kRead(){document.querySelectorAll("#kur input").forEach(i=>{(kVals[i.dataset.u]=kVals[i.dataset.u]||{})[i.dataset.f]=i.value})}
function kDraw(){
  const old=kEdit?norm(kEdit):{mik:{},min:{}};
  $("sakgK").classList.toggle("hide",!kSel.has("adet"));$("skoaK").classList.toggle("hide",!kSel.has("koli"));
  $("ub").innerHTML=UN.map(([u,l])=>`<label class="chip"><input type="checkbox" data-c="${u}"${kSel.has(u)?" checked":""}>${l}</label>`).join("");
  $("kur").innerHTML=UN.filter(([u])=>kSel.has(u)).map(([u,l])=>{const v=kVals[u]||{};
    const m=(kEdit&&u in old.mik)?`<span class="mut">mevcut: ${esc(fmt(old.mik[u]))}</span>`:`<input data-u="${u}" data-f="mik" type="number" inputmode="decimal" min="0" step="any" placeholder="Mevcut" value="${esc(v.mik??"")}">`;
    return `<div class="urow2"><b>${l}</b>${m}<input data-u="${u}" data-f="min" type="number" inputmode="decimal" min="0" step="any" placeholder="Kritik" value="${esc(v.min??"")}"></div>`}).join("")||'<p class="mut">En az bir birim seçin.</p>';
}
$("ub").onchange=e=>{const u=e.target.dataset.c;if(!u)return;kRead();if(e.target.checked)kSel.add(u);else kSel.delete(u);kDraw()};
function kAc(k){
  oBekle=false;kEdit=k||null;kFotos=k?fotoListe(k).slice(0,FMAX):[];kVals={};$("kT").textContent=k?"Kalemi düzenle":"Yeni kalem";$("kE").textContent="";
  $("sad").value=k?k.ad:"";$("skat").value=k?k.kategori||"":"";$("seb").value=k?k.ebat||"":"";$("skal").value=k?k.kalite||"":"";$("sgrp").value=k?sGrup(k):sGr;$("sblm").value=k?sBolum(k):"";$("sblm").disabled=!!k&&sBolum(k)==="yon"&&!isAdmin();$("ste").value=k?k.tedarikci||"":"";$("sno").value=k?k.not||"":"";$("sakg").value=k&&+k.adKg>0?k.adKg:"";$("skoa").value=k&&+k.koAd>0?k.koAd:"";
  if(k){const n=norm(k);kSel=new Set(Object.keys(n.mik).filter(u=>UL[u]));kSel.forEach(u=>{if(+n.min[u]>0)kVals[u]={min:n.min[u]}})}else kSel=new Set(["adet"]);
  kDraw();
  kFotoCiz();
  $("dKalem").dataset.tsk=k?k.id:"yeni";$("dKalem").showModal();
}
if(window.taslakEk)taslakEk("dKalem",{ad:"stok kalemi",dugme:"sAdd",olay:true,ozet:v=>v.f.sad&&v.f.sad[1],al:()=>kFotos.slice(),koy:v=>{kFotos=(v||[]).slice(0,FMAX);kFotoCiz()}});
$("sAdd").onclick=()=>kAc(null);
/* kategori yazılınca liste ve bölüm kendiliğinden gelir */
$("skat").addEventListener("input",()=>{const a=katAnh($("skat").value);if(!kEdit&&a===katAnh("Masterbatch")&&!kSel.has("kg")){kRead();kSel=new Set(["kg"]);kDraw()} /* v274: ekstruder boyası KG sayılır */if(SKAT[a]||sKalem.some(x=>katAnh(x.kategori)===a)){const b=katBilgi($("skat").value);$("sgrp").value=b[0];$("sblm").value=b[1]}});
$("kNo").onclick=()=>$("dKalem").close();
function kFotoCiz(){
  $("kGrid").innerHTML=kFotos.map((x,i)=>`<div class="fth"><img src="${x}" alt="Foto ${i+1}" data-z="${i}"><button type="button" class="fx" data-x="${i}" aria-label="Kaldır">✖</button></div>`).join("");
  $("kSay").textContent=kFotos.length?kFotos.length+"/"+FMAX+" fotoğraf":kEdit&&stokFoto(kEdit)&&!safeImg(kEdit.foto)?"Şu an programın hazır resmi görünüyor. Fotoğraf eklerseniz onun yerine sizinki görünür.":"";
}
$("kGrid").onclick=e=>{const x=e.target.closest("[data-x]");if(x){kFotos.splice(+x.dataset.x,1);kFotoCiz();return}
  const z=e.target.closest("[data-z]");if(z&&window.fvAc)window.fvAc(kFotos[+z.dataset.z])};
function kFotoEkle(files){[...files].forEach(f=>{
  if(kFotos.length>=FMAX){toast("En fazla "+FMAX+" fotoğraf eklenebilir.");return}
  const r=new FileReader();r.onload=()=>sikistir(r.result,d=>{if(kFotos.length>=FMAX)return;kFotos.push(d);kFotoCiz()},500);r.readAsDataURL(f)})}
$("kGalB").onclick=()=>$("kGal").click();$("kCamB").onclick=()=>$("kCam").click();
$("kGal").onchange=e=>{kFotoEkle(e.target.files);e.target.value=""};
$("kCam").onchange=e=>{kFotoEkle(e.target.files);e.target.value=""};
$("kOk").onclick=async()=>{
  kRead();const nm=$("sad").value.trim(),err=m=>{$("kE").textContent=m};
  if(!nm)return err("Kalem adı gerekli.");
  if(!kSel.size)return err("En az bir birim seçin.");
  const old=kEdit?norm(kEdit).mik:{},mik={},min={};
  for(const u of kSel){const v=kVals[u]||{},a=parseFloat(v.mik),b=parseFloat(v.min);
    if(a<0||b<0)return err("Miktarlar 0 veya daha büyük olmalı.");
    if(!(u in old))mik[u]=a>0?a:0;
    if(b>0)min[u]=b}
  const ebN=$("seb").value.trim().toLowerCase();
  if(!kEdit&&sKalem.some(x=>(x.ad||"").toLowerCase()===nm.toLowerCase()&&(x.ebat||"").trim().toLowerCase()===ebN)&&!confirm("Bu isim ve ebatta bir kalem zaten var. Yine de eklensin mi?"))return;
  const lost=Object.keys(old).filter(u=>!kSel.has(u)&&old[u]>0);
  if(lost.length&&!confirm("Kaldırdığınız birimlerin miktarı silinecek ("+fmtQ(Object.fromEntries(lost.map(u=>[u,old[u]])))+"). Devam edilsin mi?"))return;
  const TS=firebase.database.ServerValue.TIMESTAMP,extra={kategori:$("skat").value.trim(),grup:$("sgrp").value,bolum:$("sblm").value||null,ebat:$("seb").value.trim(),kalite:$("skal").value.trim()||null,tedarikci:$("ste").value.trim(),not:$("sno").value.trim(),adKg:kSel.has("adet")&&parseFloat($("sakg").value)>0?parseFloat($("sakg").value):null,koAd:kSel.has("koli")&&parseFloat($("skoa").value)>0?parseFloat($("skoa").value):null};
  $("kOk").disabled=true;let newId="";
  try{
    if(kEdit){
      const up=Object.assign({ad:nm,duzenleyen:ad(),min:Object.keys(min).length?min:null},extra);
      {const fl=await fotoHazirla(kFotos);up.foto=fl[0]||null;up.fotolar=fl.length>1?fl.slice(1):null}
      if(!kEdit.mik){Object.keys(old).forEach(u=>{if(kSel.has(u))up["mik/"+u]=old[u]});up.miktar=null;up.birim=null}
      else Object.keys(old).forEach(u=>{if(!kSel.has(u))up["mik/"+u]=null});
      Object.keys(mik).forEach(u=>{up["mik/"+u]=mik[u]});
      await db.ref("stokKalem/"+kEdit.id).update(up);
    }else{
      const d=Object.assign({ad:nm,mik,ekleyen:ad(),ekleyenUid:user.uid,eklenmeTarihi:TS},extra);if(Object.values(mik).some(v=>v>0))d.hk=true;
      if(Object.keys(min).length)d.min=min;if(kFotos.length){const fl=await fotoHazirla(kFotos);d.foto=fl[0];if(fl.length>1)d.fotolar=fl.slice(1)}
      const r=db.ref("stokKalem").push();newId=r.key;await r.set(d);
      const pos=Object.fromEntries(Object.entries(mik).filter(([,v])=>v>0));
      if(Object.keys(pos).length)await db.ref("stokHareket").push().set({kalemId:r.key,ad:nm,tip:"giris",mik:pos,kalan:mik,not:"İlk kayıt",kullanici:ad(),uid:user.uid,zaman:TS});
    }
    /* aynı kategorinin öbür kalemleri de aynı LİSTEYE geçer (kategori bölünmesin). v241: sayan bölüm kalem kalem ayrı, ötekilere yazılmaz */
    {const up={};if(extra.kategori)sKalem.forEach(x=>{if(x.id!==(kEdit&&kEdit.id)&&x.id!==newId&&katAnh(x.kategori)===katAnh(extra.kategori)&&x.grup!==extra.grup)up["stokKalem/"+x.id+"/grup"]=extra.grup});if(Object.keys(up).length)await db.ref().update(up)}
    sGr=extra.grup;
    $("dKalem").close();toast("Kaydedildi");kGrAcik.add(extra.kategori||"Kategorisiz");stokListele();if(oBekle&&newId){oBekle=false;setTimeout(()=>oKalemSec(newId),150)}
  }catch(e){err(errText(e))}
  $("kOk").disabled=false;
};
/* giriş / çıkış */
function hAc(k,tip){hs={id:k.id,tip};const n=norm(k);
  $("hT").textContent=`${k.ad}: stok ${tip==="giris"?"girişi":"çıkışı"}`;
  $("hRows").innerHTML=UN.filter(([u])=>u in n.mik).map(([u,l])=>`<div class="urow2" style="grid-template-columns:64px 1fr"><b>${l}</b><input data-u="${u}" type="number" inputmode="decimal" min="0" step="any" placeholder="mevcut ${esc(fmt(n.mik[u]))}"></div>`).join("");
  UN.forEach(([u])=>{const e=u in n.mik&&birEk(k,u);if(e)$("hRows").insertAdjacentHTML("beforeend",`<p class="mut" style="margin:4px 0 0">1 ${u} = ${esc(fmt(e.c)+" "+e.b)}</p>`)});
  $("hn").value="";$("hE").textContent="";$("dHar").dataset.tsk=k.id+"-"+tip;$("dHar").showModal();const f=$("hRows").querySelector("input");if(f)f.focus()}
$("hNo").onclick=()=>$("dHar").close();
$("hOk").onclick=async()=>{
  const n={};document.querySelectorAll("#hRows input").forEach(i=>{const v=parseFloat(i.value);if(v>0)n[i.dataset.u]=v});
  if(!Object.keys(n).length){$("hE").textContent="En az bir birime miktar yazın.";return}
  const id=hs.id,tip=hs.tip,k=sKalem.find(x=>x.id===id);if(!k)return;const base=norm(k).mik;$("hOk").disabled=true;
  try{
    const r=await db.ref("stokKalem/"+id+"/mik").transaction(cur=>{const y=Object.assign({},cur||base);
      for(const u in n){const t=(+y[u]||0)+(tip==="giris"?n[u]:-n[u]);if(t<0)return;y[u]=Math.round(t*1000)/1000}return y});
    if(!r.committed)$("hE").textContent="Stokta bu kadar görünmüyor. Miktar yanlışsa önce «📋 Stok sayımı» yapın.";
    else{await db.ref("stokHareket").push().set({kalemId:id,ad:k.ad||"",tip,mik:n,kalan:r.snapshot.val(),not:$("hn").value.trim(),kullanici:ad(),uid:user.uid,zaman:firebase.database.ServerValue.TIMESTAMP});
      if(!k.hk)db.ref("stokKalem/"+id+"/hk").set(true).catch(()=>{}); /* v212: bu kalem artık takipte */
      $("dHar").close();toast("Stok güncellendi");
      if(tip!=="giris"){const k2=Object.assign({},k,{mik:r.snapshot.val(),hk:true});if(!(k.min&&typeof k.min==="object"))k2.min=norm(k).min;
        const d0=dur(k),d1=dur(k2);if(d1!=="ok"&&d1!==d0){if(stokTam())waOner(d1==="no"?"⚠️ Stok tükendi":"⚠️ Stok azaldı",stokWa([k2]));
          if(window.bil)bil(["stok","yon"],{t:"stok",ik:"⚠️",b:(d1==="no"?"⚠️ Stok TÜKENDİ: ":"⚠️ Stok azaldı: ")+(k.ad||"-"),m:"Kalan: "+mevTxt(k2)+(k.ebat?" · "+k.ebat:""),git:"stok"})}}}
  }catch(e){$("hE").textContent=errText(e)}
  $("hOk").disabled=false;
};
/* geçmiş */
$("gNo").onclick=()=>$("dGec").close();
async function gecAc(k){
  $("gT").textContent=k.ad+" — hareketler";$("gL").textContent="Yükleniyor...";$("dGec").showModal();
  try{
    const x=await db.ref("stokHareket").orderByChild("kalemId").equalTo(k.id).limitToLast(40).once("value"),v=x.val()||{};
    const L=Object.values(v).sort((a,b)=>b.zaman-a.zaman);
    $("gL").innerHTML=L.length?L.map(h=>{const q=h.mik?fmtQ(h.mik):fmt(h.miktar)+" "+(k.birim||""),kl=(h.kalan&&typeof h.kalan==="object")?fmtQ(h.kalan,true):fmt(h.kalan);
      return `<div class="urow"><div><b style="color:${h.tip==="giris"?"#0f766e":"#c2410c"}">${h.tip==="giris"?"+":"−"} ${esc(q)}</b> <small>(kalan: ${esc(kl)})</small><br><small>${esc(new Date(h.zaman).toLocaleString("tr-TR"))} · ${esc(h.kullanici)}${h.not?" · "+esc(h.not):""}</small></div></div>`}).join(""):"<p>Henüz hareket yok.</p>";
  }catch(e){$("gL").textContent=errText(e)}
}
/* Excel */
$("sCsv").onclick=()=>{
  const q=v=>'"'+String(v??"").replace(/"/g,'""')+'"',st={ok:"Yeterli",lo:"Azalıyor",no:"Tükendi",bos:"Miktar girilmedi"};
  const r=[["Kalem","Kategori","Kalite","Ebat"].concat(UN.map(u=>u[1]),["Durum","Tedarikçi","Not"],isAdmin()?["Son alış fiyatı (₺)","Fiyat birimi","KDV %","Stok tutarı (₺)","KDV (₺)","Stok toplamı (₺)"]:[]).map(q).join(";")].concat(sKalem.slice().sort(kSirala).map(k=>{const n=norm(k).mik;
    return [q(k.ad),q(k.kategori),q(k.kalite),q(k.ebat)].concat(UN.map(([u])=>u in n?q(String(+n[u]||0).replace(".",",")):q("")),[q(st[dur(k)]),q(k.tedarikci),q(k.not)],isAdmin()?kFyCsv(k):[]).join(";")}));
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+r.join("\r\n")],{type:"text/csv;charset=utf-8"}));a.download="stok-listesi.csv";a.click();
};

/* ================= TEDARİKÇİLER & SİPARİŞLER ================= */
var kAcik=new Set(),tRef=null,oRef=null,sTed=[],sSip=[],sTab="kal",tEdit=null,oEdit=null;
const byTr=f=>(a,b)=>(a[f]||"").localeCompare(b[f]||"","tr");
const tarih=ts=>ts?new Date(ts).toLocaleDateString("tr-TR"):"";
function satirlar(o){return Array.isArray(o.satirlar)?o.satirlar.filter(Boolean):Object.values(o.satirlar||{})}
const kalanQ=x=>Math.max(0,(+x.miktar||0)-(+x.gelen||0));
const satirTxt=(x,kapali)=>{const g=+x.gelen||0,m=+x.miktar||0;return `${x.ad||""}${x.ebat?" · "+x.ebat:""}: ${fmt(m)} ${UL[x.birim]||x.birim}`+(g>0?` (gelen ${fmt(g)}${g<m?(kapali?" · eksik ":" · kalan ")+fmt(m-g):g>m?" · fazla "+fmt(g-m):""})`:"")};
function sipTop(o){const f=(fyat.siparis||{})[o.id];if(!f||!f.f)return null;const kapali=o.durum==="geldi";let a={h:0,k:0,t:0,r:+f.kdv||0,pb:f.pb},n=0;
  satirlar(o).forEach((x,i)=>{const p=f.f[i];if(p==null)return;const q=kapali&&x.gelen!=null?+x.gelen:(+x.miktar||0),v=kdvHesap({tutar:+p,kdv:f.kdv,kdvDahil:f.kdvDahil},q);a.h+=v.h;a.k+=v.k;a.t+=v.t;n++});return n?a:null}
function sTabSet(t){sTab=t;document.querySelectorAll("#stabs button").forEach(b=>b.classList.toggle("on",b.dataset.s===t));
  $("sKal").classList.toggle("hide",t!=="kal");$("sSip").classList.toggle("hide",t!=="sip");$("sTed").classList.toggle("hide",t!=="ted")}
$("stabs").onclick=e=>{const b=e.target.closest("button");if(b&&b.dataset.s)sTabSet(b.dataset.s)};

/* --- Tedarikçiler --- */
fbKur("tq",{fn:()=>tedListele(),etiket:"eklenme tarihi"});
function tedListele(){
  const st=fbDurum("tq");
  const L=sTed.filter(t=>fbEsles(st,[t.firma,t.unvan,t.yetkili,t.tel,t.tel2,t.mail,t.adres,t.not,t.ekleyen],t.eklenmeTarihi)).sort(byTr("firma"));
  fbSay("tq",L.length,sTed.length,"tedarikçi");
  $("tList").innerHTML=L.length?L.map(tkart).join(""):'<div class="empty">Tedarikçi bulunamadı. "Yeni tedarikçi ekle" ile başlayın.</div>';
}
function tkart(t){
  const id=esc(t.id),acik=sSip.filter(o=>o.durum==="bekliyor"&&o.tedId===t.id).length,canDel=isAdmin()||(t.ekleyenUid&&t.ekleyenUid===user.uid);
  const tels=[t.tel,t.tel2].filter(Boolean).map(x=>`<a href="tel:${esc(String(x).replace(/[^\d+]/g,""))}">📞 ${esc(x)}</a>`).join(" · ");
  return `<div class="item c hazir-border">
  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px"><b class="nm">${esc(t.firma)}</b>${acik?`<span class="badge badge-sevk">${acik} SİPARİŞTE</span>`:""}</div>
  ${t.yetkili||tels?`<div class="sub" style="font-size:16px">${t.yetkili?"👤 "+esc(t.yetkili)+" ":""}${tels}</div>`:""}
  ${t.mail?`<div class="sub"><a href="mailto:${esc(t.mail)}">✉️ ${esc(t.mail)}</a></div>`:""}
  ${t.adres?`<div class="sub">📍 ${esc(t.adres)}</div>`:""}
  ${t.not?`<div class="sub">📌 ${esc(t.not)}</div>`:""}
  <div class="acts s"><button class="btn b1" data-a="ord" data-id="${id}">🧾 Sipariş ver</button>
  <button class="btn b6 i" data-a="edit" data-id="${id}">✏️<small>Düzenle</small></button>${canDel?`<button class="btn b5 i" data-a="del" data-id="${id}">🗑️<small>Sil</small></button>`:""}</div></div>`;
}
$("tList").onclick=async e=>{
  const b=e.target.closest("button[data-a]");if(!b)return;const t=sTed.find(x=>x.id===b.dataset.id);if(!t)return;const a=b.dataset.a;
  if(a==="ord")oAc(null,t.id);
  else if(a==="edit")tAc(t);
  else if(a==="del"&&confirm(`"${t.firma}" silinsin mi? (Geçmiş siparişler saklanır)`)){try{await silCop("tedarikciler",t.id,t.firma);toast("Silindi (Çöp kutusuna alındı)")}catch(err){toast(errText(err))}}
};
const TF=[["tfi","firma"],["tun","unvan"],["tyt","yetkili"],["ttl","tel"],["ttl2","tel2"],["tml","mail"],["tad","adres"],["tno","not"]];
function tAc(t){tEdit=t||null;$("tT").textContent=t?"Tedarikçiyi düzenle":"Yeni tedarikçi";$("tE").textContent="";
  TF.forEach(([i,f])=>$(i).value=t?t[f]||"":"");$("dTed").dataset.tsk=t?t.id:"yeni";$("dTed").showModal()}
if(window.taslakEk){taslakEk("dTed",{ad:"tedarikçi",dugme:"tAdd",ozet:v=>v.f.tfi&&v.f.tfi[1]});taslakEk("dAdr",{ad:"adres",dugme:"aAdd",ozet:v=>v.f.aFi&&v.f.aFi[1]});taslakEk("dHar",{ad:"stok hareketi"});taslakEk("dTes",{ad:"teslim alma"});taslakEk("dDepo",{ad:"depo girişi"});taslakEk("dTop",{ad:"toplu adres"})}
$("tAdd").onclick=()=>tAc(null);
$("tNo").onclick=()=>$("dTed").close();
$("tOk").onclick=async()=>{
  const err=m=>{$("tE").textContent=m},d={};TF.forEach(([i,f])=>d[f]=$(i).value.trim());
  if(!d.firma)return err("Firma adı gerekli.");
  if(d.mail&&!/^\S+@\S+\.\S+$/.test(d.mail))return err("E-posta adresi geçersiz görünüyor.");
  if((!tEdit||tEdit.firma.toLowerCase()!==d.firma.toLowerCase())&&sTed.some(x=>(x.firma||"").toLowerCase()===d.firma.toLowerCase())&&!confirm("Bu isimde bir tedarikçi zaten var. Yine de eklensin mi?"))return;
  $("tOk").disabled=true;
  try{
    if(tEdit){const id=tEdit.id,esk=(tEdit.firma||"").trim();await db.ref("tedarikciler/"+id).update(Object.assign(d,{duzenleyen:ad()}));
      /* v219: firma adı değişince stok kalemlerindeki tedarikçi adı da değişir (yoksa siparişte «bu firmanın ürünleri» kopuyordu) */
      if(esk&&esk!==d.firma&&!sTed.some(x=>x.id!==id&&(x.firma||"").trim()===esk)){const up={};sKalem.forEach(k=>{if((k.tedarikci||"").trim()===esk)up["stokKalem/"+k.id+"/tedarikci"]=d.firma});if(Object.keys(up).length)await db.ref().update(up).catch(()=>toast("Tedarikçi kaydedildi; stok kalemlerindeki ad güncellenemedi."))}}
    else await db.ref("tedarikciler").push().set(Object.assign(d,{ekleyen:ad(),ekleyenUid:user.uid,eklenmeTarihi:firebase.database.ServerValue.TIMESTAMP}));
    $("dTed").close();toast("Kaydedildi");
  }catch(e){err(errText(e))}
  $("tOk").disabled=false;
};

/* --- Siparişler --- */
var oView="lis",oBekle=false;
$("sYb").onclick=()=>{oView="lis";sTabSet("sip");sipListele()};
const sipGec=o=>o.durum==="bekliyor"&&!!o.teslimIst&&o.teslimIst<bugun(); /* v210: istenen teslim günü geçti */
const oWords=()=>fbDurum("oq").w;
function oHay(o,x){const k=sKalem.find(z=>z.id===x.kalemId);
  return trn([x.ad,x.ebat,(k&&k.kategori)||x.kategori,UL[x.birim],x.ozellik,o.no,o.veren,o.firma,o.not,o.ekleyen,tarih(o.eklenmeTarihi),tarih(o.teslimTarihi)].join(" "))}
const oEsles=(o,x,w)=>{const h=oHay(o,x);return w.every(t=>h.includes(t))};
fbKur("oq",{fn:()=>sipListele(),etiket:"sipariş tarihi"});
$("oVt").onclick=e=>{const b=e.target.closest("button");if(b&&b.dataset.o){oView=b.dataset.o;sipListele()}};
function sipListele(){
  const st=fbDurum("oq"),w=st.w,all=sSip.filter(o=>fbEsles({w:[],a:st.a,b:st.b},[],o.eklenmeTarihi)&&(!w.length||satirlar(o).some(x=>oEsles(o,x,w)))),
        bekN=sSip.filter(o=>o.durum==="bekliyor").length;
  $("stO").innerHTML='<i class="em">🧾 </i>SİPARİŞLER'+(bekN?" ("+bekN+")":"");fbSay("oq",all.length,sSip.length,"sipariş");
  document.querySelectorAll("#oVt button").forEach(b=>b.classList.toggle("on",b.dataset.o===oView));
  if(oView==="kat"){$("oList").innerHTML=oKatHtml(all,w);return}
  const B=all.filter(o=>o.durum==="bekliyor").sort((a,b)=>(b.eklenmeTarihi||0)-(a.eklenmeTarihi||0)),
        G0=all.filter(o=>o.durum==="geldi").sort((a,b)=>(b.teslimTarihi||b.eklenmeTarihi||0)-(a.teslimTarihi||a.eklenmeTarihi||0)),G=st.aktif?G0:G0.slice(0,20);
  $("oList").innerHTML=`<div class="shd">SİPARİŞTE BEKLEYENLER (${B.length})</div>`+(B.length?B.map(okart).join(""):`<div class="empty">${st.aktif?"Aramaya uygun bekleyen sipariş yok.":"Bekleyen sipariş yok."}</div>`)
    +(G.length?`<div class="shd" style="margin-top:14px">TESLİM ALINANLAR (${st.aktif?G.length:"son "+G.length})</div>`+G.map(okart).join(""):"");
}
/* Kategori > kalem > alış satırları (tarih, miktar, fiyat) */
function oKatHtml(all,w){
  const adm=isAdmin(),K=new Map();let n=0;
  all.forEach(o=>{const pf=adm?(fyat.siparis||{})[o.id]:null;
    satirlar(o).forEach((x,i)=>{if(w.length&&!oEsles(o,x,w))return;
      const k=sKalem.find(z=>z.id===x.kalemId),kat=((k&&k.kategori)||x.kategori||"").trim()||"Kategorisiz",ad=(k?k.ad:x.ad)||"-",eb=(k?k.ebat:x.ebat)||"",key=x.kalemId||(ad+"|"+eb);
      if(!K.has(kat))K.set(kat,new Map());const M=K.get(kat);if(!M.has(key))M.set(key,{ad,eb,R:[]});
      M.get(key).R.push({o,x,p:pf&&pf.f?pf.f[i]:null,pf});n++})});
  if(!n)return `<div class="empty">${(w.length||fbDurum("oq").aktif)?"Aramaya uygun sipariş bulunamadı.":'Henüz sipariş yok. "Yeni sipariş oluştur" ile başlayın.'}</div>`;
  const cats=[...K.keys()].sort((a,b)=>a==="Kategorisiz"?1:b==="Kategorisiz"?-1:a.localeCompare(b,"tr"));
  return cats.map(kat=>{const items=[...K.get(kat).values()].sort((a,b)=>a.ad.localeCompare(b.ad,"tr")||a.eb.localeCompare(b.eb,"tr")),cnt=items.reduce((s,it)=>s+it.R.length,0);
    return `<div class="shd" style="margin-top:12px">📁 ${esc(kat.toLocaleUpperCase("tr"))} · ${cnt} alış</div>`+items.map(it=>{
      it.R.sort((a,b)=>(b.o.eklenmeTarihi||0)-(a.o.eklenmeTarihi||0));
      const son=it.R.find(r=>r.p!=null);
      return `<div class="item c hazir-border" style="padding:8px 10px">
        <div style="display:flex;justify-content:space-between;gap:6px;align-items:center"><b class="nm">${esc(it.ad)}${it.eb?" · "+esc(it.eb):""}</b>${adm&&son?`<span class="sub" style="margin:0;font-size:13px;flex:none">Son: <b>${esc(para(son.p,son.pf.pb))}</b> / ${esc((UL[son.x.birim]||son.x.birim).toLowerCase())}</span>`:""}</div>
        ${it.R.map(oSatirHtml).join("")}</div>`}).join("")}).join("")
}
function oSatirHtml(r){
  const {o,x,p,pf}=r,ok=o.durum==="geldi",g=+x.gelen||0,m=+x.miktar||0,u=UL[x.birim]||x.birim,q=ok&&x.gelen!=null?g:m,
    qt=`${fmt(q)} ${u}`+(ok&&g!==m?` <span class="mut">(sipariş ${fmt(m)})</span>`:"")+(!ok&&g>0?` <span class="mut">(gelen ${fmt(g)})</span>`:""),
    id=esc(o.id);let fy="";
  if(p!=null){const v=Object.assign(kdvHesap({tutar:+p,kdv:pf.kdv,kdvDahil:pf.kdvDahil},q),{pb:pf.pb});
    fy=`<div class="sub" style="color:#854d0e">💰 <b>${esc(para(p,pf.pb))}</b> / ${esc(u.toLowerCase())}${pf.kdv!=null?" · KDV %"+esc(fmt(pf.kdv))+(pf.kdvDahil?" dahil":" hariç"):""} → ${topTxt(v)}</div>`}
  return `<div style="padding:6px 0;border-top:1px solid #f1f5f9;font-size:15px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px"><span><b>${esc(zamanTR(o.eklenmeTarihi))}</b> · ${qt}</span><span class="badge ${ok?"badge-hazir":"badge-sevk"}" style="font-size:11px;padding:3px 6px">${ok?"STOKTA":"SİPARİŞTE"}</span></div>
    <div class="sub">🏢 ${esc(o.firma||"-")}${ok&&o.teslimTarihi?" · teslim "+esc(zamanTR(o.teslimTarihi)):""}${o.not?" · 📌 "+esc(o.not):""}</div>${fy}
    ${ok?"":`<div class="acts s" style="margin-top:5px"><button class="btn b3 sm" style="flex:3" data-a="in" data-id="${id}">✅ Geldi — Stokta</button><button class="btn b6 sm i" data-a="edit" data-id="${id}">✏️<small>Düzenle</small></button></div>`}${ok||g>0?(sipIrs(o).length?`<button type="button" class="btn b6 sm" style="margin-top:5px" data-a="sirs" data-id="${id}">📄 İrsaliyeyi gör${sipIrs(o).length>1?" ("+sipIrs(o).length+")":""}</button>`:`<button type="button" class="btn b4 sm" style="margin-top:5px" data-a="sirsadd" data-id="${id}">📷 İrsaliye fotoğrafı ekle</button>`):""}</div>`}
function okart(o){
  const id=esc(o.id),ok=o.durum==="geldi",canDel=isAdmin()||(o.ekleyenUid&&o.ekleyenUid===user.uid),t=sTed.find(x=>x.id===o.tedId),L=satirlar(o),
        kismi=!ok&&L.some(x=>+x.gelen>0),pf=isAdmin()?(fyat.siparis||{})[o.id]:null,top=isAdmin()?sipTop(o):null;
  return `<div class="item c ${ok?"hazir-border":"sevk-border"}">
  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px"><b class="nm">${o.no?`<span style="color:#1d4ed8">${esc(o.no)}</span> · `:""}${esc(o.firma||"-")}</b><span class="sub" style="margin:0;font-size:13px;flex:none">${esc(zamanTR(o.eklenmeTarihi))}</span><span class="badge ${ok?"badge-hazir":"badge-sevk"}">${ok?"STOKTA":kismi?"KISMİ GELDİ":"SİPARİŞTE"}</span></div>
  <div style="font-size:15px;color:#0f172a;margin-top:3px;line-height:1.45">${L.map((x,i)=>"• "+esc(satirTxt(x,ok))+(pf&&pf.f&&pf.f[i]!=null?" × "+esc(para(pf.f[i],pf.pb)):"")).join("<br>")}</div>
  ${top?`<div class="addr" style="background:#fefce8;border-color:#fde68a;color:#854d0e">💰 ${topTxt(top)}</div>`:""}
  ${!ok&&o.teslimIst?`<div class="sub" style="font-weight:800;color:${sipGec(o)?"#b91c1c":"#334155"}">📅 Teslim: ${esc(trDate(o.teslimIst))}${sipGec(o)?" — GECİKTİ":""}</div>`:""}
  ${o.not?`<div class="sub">📌 ${esc(o.not)}</div>`:""}
  ${!ok&&t&&t.tel?`<div class="sub">${t.yetkili?"👤 "+esc(t.yetkili)+" ":""}<a href="tel:${esc(String(t.tel).replace(/[^\d+]/g,""))}">📞 ${esc(t.tel)}</a></div>`:""}
  ${ok?`<div class="who" style="margin-top:2px">Stoğa eklendi: ${esc(zamanTR(o.teslimTarihi))} · ${esc(o.teslimAlan||"")}</div>`:""}
  ${sipIrsHtml(o)}
  <div class="acts s">
  ${ok?"":`<button class="btn b3" style="flex:3" data-a="in" data-id="${id}">✅ Geldi — Stokta</button><button class="btn b6 i" data-a="edit" data-id="${id}">✏️<small>Düzenle</small></button>`}
  <button class="btn b1" style="flex:2" data-a="form" data-id="${id}">🧾 Form</button><button class="btn b7" style="flex:2" data-a="tek" data-id="${id}">🔁 Tekrarla</button>
  ${canDel?`<button class="btn b5 i" data-a="del" data-id="${id}">🗑️<small>Sil</small></button>`:""}</div></div>`;
}
$("oList").onclick=async e=>{
  const b=e.target.closest("button[data-a]");if(!b)return;const o=sSip.find(x=>x.id===b.dataset.id);if(!o)return;const a=b.dataset.a;
  if(a==="in")teslimAl(o);
  else if(a==="sirs"){const L=sipIrs(o),x=L.find(y=>y.k===b.dataset.k)||L[0];if(x&&window.fvAc)window.fvAc(x.f)}
  else if(a==="sirsadd")sipIrsSor(o);
  else if(a==="sirsdel"){if(!confirm("Bu irsaliye fotoğrafı kaldırılsın mı?"))return;try{await db.ref("siparisler/"+o.id+"/irs/"+b.dataset.k).remove();toast("Fotoğraf kaldırıldı.")}catch(err){toast(errText(err))}}
  else if(a==="form")sfAc(o.id);
  else if(a==="tek"){const pf=isAdmin()?(fyat.siparis||{})[o.id]:null;oAc(null,sTed.some(t=>t.id===o.tedId)?o.tedId:"",satirlar(o).map((x,i)=>({kalemId:sKalem.some(k=>k.id===x.kalemId)?x.kalemId:"",birim:x.birim,miktar:x.miktar,ozellik:x.ozellik,fiyat:pf&&pf.f?pf.f[i]:undefined})),o)}
  else if(a==="edit")oAc(o);
  else if(a==="del"&&confirm(o.durum==="geldi"?"Bu teslim kaydı silinsin mi? (Stoktan düşmez)":"Sipariş iptal edilsin mi?")){try{await silCop("siparisler",o.id,"Sipariş: "+String(o.tedAd||o.tedarikci||o.firma||o.no||o.id),isAdmin()?["fiyatlar/siparis/"+o.id]:[]);toast("Silindi (Çöp kutusuna alındı)")}catch(err){toast(errText(err))}}
};
/* v262: gelen malın irsaliyesi (sahibin isteği 25.12.2026): «Geldi — Stokta» sonrası sevkiyattaki gibi fotoğraf istenir. Kayıt: siparisler/{id}/irs/{anahtar} {f: önizleme#fotoTam, ceken, uid, tarih} */
const sipIrs=o=>Object.entries(o.irs||{}).filter(([,x])=>x&&safeImg(x.f)).sort((x,y)=>x[0]<y[0]?-1:1).map(([k,x])=>Object.assign({k},x));
function sipIrsHtml(o){
  const L=sipIrs(o),id=esc(o.id),gel=o.durum==="geldi"||satirlar(o).some(x=>+x.gelen>0);if(!gel&&!L.length)return"";
  const zt=t=>t?esc(new Date(t).toLocaleString("tr-TR",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"})):"";
  return L.map(x=>`<div style="display:flex;gap:6px;align-items:stretch"><button type="button" class="dosya" style="flex:1;width:auto;min-width:0" data-a="sirs" data-id="${id}" data-k="${esc(x.k)}"><img class="th" src="${x.f}" alt=""><div class="dm"><div>📄 <b>Gelen irsaliye</b></div><div class="dd">${zt(x.tarih)}${x.ceken?" · "+esc(x.ceken):""}</div></div><span class="dz">🔍</span></button><button type="button" class="btn b5" style="width:46px;margin:8px 0 0;padding:0;font-size:19px" data-a="sirsdel" data-id="${id}" data-k="${esc(x.k)}" aria-label="Fotoğrafı kaldır">🗑️</button></div>`).join("")
    +(gel&&L.length<IRSMAX?`<button type="button" class="btn ${L.length?"b6":"b4"}" style="margin-top:8px" data-a="sirsadd" data-id="${id}">${L.length?"➕ Fotoğraf ekle ("+L.length+"/"+IRSMAX+")":"📷 İrsaliye fotoğrafı ekle"}</button>`:"")}
let sirO=null;
function sipIrsSor(o,geldi){sirO=o;const n=sipIrs(o).length;
  $("sirT").textContent=geldi?"✓ Stoğa eklendi":"📷 Gelen irsaliye";$("sirM").textContent=(o.firma||"Sipariş")+(o.no?" · "+o.no:"")+(geldi?" — şimdi gelen irsaliyenin fotoğrafını ekleyin.":n?" — "+n+" fotoğraf var, yenisini ekleyin.":"");$("sirX").textContent=geldi?"Sonra eklerim":"Vazgeç";$("dSir").showModal()}
window.sipIrsSor=sipIrsSor;
$("sirK").onclick=()=>{const o=sirO;$("dSir").close();if(o)irsKamera({sip:o.id},"📄 Gelen irsaliyenin fotoğrafını çekin — "+(o.firma||"sipariş"))};
$("sirG").onclick=()=>$("sirF").click();$("sirX").onclick=()=>$("dSir").close();
$("sirF").onchange=async e=>{const F=[...e.target.files].slice(0,IRSMAX),o=sirO;e.target.value="";$("dSir").close();if(!F.length||!o)return;
  sipIrsKaydet(o.id,await Promise.all(F.map(f=>new Promise(r=>{const x=new FileReader();x.onload=()=>r(x.result);x.onerror=()=>r("");x.readAsDataURL(f)}))))};
async function sipIrsKaydet(id,L){
  const o=sSip.find(x=>x.id===id);if(!o)return toast("Bu sipariş artık listede yok. Fotoğraf kaydedilmedi.");
  const yer=IRSMAX-sipIrs(o).length;if(yer<1)return toast("En fazla "+IRSMAX+" fotoğraf eklenebilir.");
  toast("Fotoğraf kaydediliyor...");
  try{const D=[];for(const s of L.filter(Boolean).slice(0,yer))D.push(await new Promise(r=>sikistirIrs(s,r)));const iyi=D.filter(Boolean);
    if(!iyi.length)return toast("Fotoğraf çok büyük veya okunamadı, tekrar deneyin.");
    const H=await fotoHazirla(iyi),up={};H.forEach(f=>{up["irs/"+db.ref().push().key]={f,ceken:ad().slice(0,100),uid:user.uid,tarih:firebase.database.ServerValue.TIMESTAMP}});
    await db.ref("siparisler/"+id).update(up);toast("✓ İrsaliye fotoğrafı eklendi"+(iyi.length>1?" ("+iyi.length+")":"")+(L.length>iyi.length?". Bir kısmı eklenemedi.":""))}
  catch(e){toast("⚠️ Fotoğraf eklenemedi: "+errText(e))}}
var tesO=null,tesKilit=false;
function teslimAl(o){
  tesO=o;const L=satirlar(o);
  $("teT").textContent=(o.firma||"Sipariş")+" — teslim al";$("teE").textContent="";$("teKapat").checked=false;
  $("teRows").innerHTML=L.map((x,i)=>{const u=esc(UL[x.birim]||x.birim);
    return `<div class="urow2" style="grid-template-columns:1fr 92px;margin-bottom:8px"><div><b style="font-size:16px">${esc(x.ad||"")}${x.ebat?" · "+esc(x.ebat):""}</b><div class="sub" style="font-size:13px">Sipariş ${esc(fmt(x.miktar))} ${u}${+x.gelen>0?" · daha önce gelen "+esc(fmt(x.gelen)):""}</div></div><div><input type="number" data-i="${i}" inputmode="decimal" min="0" step="any" value="${esc(kalanQ(x))}" style="padding:8px"><div class="sub" style="text-align:center;font-size:12px">${u} gelen</div></div></div>`}).join("");
  $("dTes").dataset.tsk=o.id;$("dTes").showModal()}
$("teNo").onclick=()=>$("dTes").close();
/* tek ve toplu teslim almada ortak: siparişi işler, stoğa ekler. Hata olursa fırlatır; {hata:[eklenemeyenler], bitti} döner */
async function sipGeldi(o,recv,kapat){const L=satirlar(o),seen=L.map(x=>+x.gelen||0),TS=firebase.database.ServerValue.TIMESTAMP;
    let r;
    try{r=await db.ref("siparisler/"+o.id).transaction(cur=>{
      if(cur===null)return null;
      if(cur.durum!=="bekliyor")return;
      const Lc=satirlar(cur);
      if(Lc.length!==seen.length||Lc.some((x,i)=>(+x.gelen||0)!==seen[i]))return;
      Lc.forEach((x,i)=>{x.gelen=Math.round(((+x.gelen||0)+recv[i])*1000)/1000});
      cur.satirlar=Lc;
      cur.durum=(kapat||Lc.every(x=>(+x.gelen||0)>=(+x.miktar||0)))?"geldi":"bekliyor";
      return cur})}catch(e){throw new Error(errText(e))}
    if(!r.committed)throw new Error("Bu sipariş başka biri tarafından değiştirilmiş veya kapatılmış. Pencereyi kapatıp tekrar deneyin.");
    if(!r.snapshot.exists())throw new Error("Sipariş bulunamadı.");
    const hata=[];let ok=0;
    for(let i=0;i<L.length;i++){
      if(!(recv[i]>0))continue;const x=L[i],k=sKalem.find(z=>z.id===x.kalemId);
      if(!k){hata.push(x.ad+" (kalem silinmiş)");continue}
      try{
        const base=norm(k).mik,q=recv[i];
        const res=await db.ref("stokKalem/"+k.id+"/mik").transaction(cur=>{const y=Object.assign({},cur||base);y[x.birim]=Math.round(((+y[x.birim]||0)+q)*1000)/1000;return y});
        if(!res.committed){hata.push(x.ad);continue}
        if(!k.hk)db.ref("stokKalem/"+k.id+"/hk").set(true).catch(()=>{});
        await db.ref("stokHareket").push().set({kalemId:k.id,ad:k.ad||"",tip:"giris",mik:{[x.birim]:q},kalan:res.snapshot.val(),not:"Sipariş teslim: "+(o.firma||""),kullanici:ad(),uid:user.uid,zaman:TS});
        ok++;
      }catch(e){hata.push(x.ad+" ("+errText(e)+")")}
    }
    if(!ok){
      await db.ref("siparisler/"+o.id).transaction(cur=>{if(!cur)return cur;const Lc=satirlar(cur);Lc.forEach((x,i)=>{x.gelen=seen[i]||0});cur.satirlar=Lc;cur.durum="bekliyor";return cur}).catch(()=>{});
      throw new Error("Stoğa eklenemedi: "+hata.join(", "))}
    await db.ref("siparisler/"+o.id).update({teslimTarihi:TS,teslimAlan:ad()}).catch(()=>{});
    if(window.bil)bil(["u_"+(o.ekleyenUid||""),"stok"],{t:"stok",ik:"📥",b:"📥 Sipariş teslim alındı: "+(o.firma||"-"),m:L.map((x,i)=>recv[i]>0?(x.ad||"")+" "+fmt(recv[i])+" "+(UL[x.birim]||x.birim):"").filter(Boolean).join(" · ")+(r.snapshot.val().durum==="geldi"?"":" · kalan için sipariş açık"),git:"sip"});
    return{hata,bitti:r.snapshot.val().durum==="geldi"}}
$("teOk").onclick=async()=>{
  if(tesKilit||!tesO)return;const o=tesO,err=m=>{$("teE").textContent=m},L=satirlar(o);
  const recv=L.map((x,i)=>{const v=parseFloat(document.querySelector(`#teRows input[data-i="${i}"]`).value);return isNaN(v)?0:v});
  if(recv.some(v=>v<0))return err("Miktarlar 0 veya daha büyük olmalı.");
  if(!recv.some(v=>v>0))return err("En az bir kalemde gelen miktar yazın.");
  const kapat=$("teKapat").checked;
  tesKilit=true;$("teOk").disabled=true;
  try{
    const r=await sipGeldi(o,recv,kapat);
    $("dTes").close();
    if(r.hata.length)alert("Kısmen stoğa eklendi. Eklenemeyenler: "+r.hata.join(", ")+"\nBunları Giriş butonuyla elle ekleyin.");
    else toast(r.bitti?"Stoğa eklendi ✓":"Stoğa eklendi ✓ — kalan için sipariş açık");
    sipIrsSor(sSip.find(x=>x.id===o.id)||o,1);
  }catch(e){err(errText(e))}
  finally{tesKilit=false;$("teOk").disabled=false}
};
/* v210: önce seçili tedarikçinin kalemleri, sonra diğerleri kategori kategori */
function oOpts(sel){const f=($("otd").selectedOptions[0]&&$("otd").value?$("otd").selectedOptions[0].textContent:"").trim().toLocaleLowerCase("tr"),G=new Map(),B=[];
  sKalem.slice().sort(kSirala).forEach(k=>{if(f&&(k.tedarikci||"").trim().toLocaleLowerCase("tr")===f){B.push(k);return}const c=(k.kategori||"").trim()||"Diğer";if(!G.has(c))G.set(c,[]);G.get(c).push(k)});
  const op=k=>`<option value="${esc(k.id)}"${k.id===sel?" selected":""}>${esc(k.ad+(k.ebat?" · "+k.ebat:""))}</option>`,gr=(l,L)=>`<optgroup label="${esc(l)}">${L.map(op).join("")}</optgroup>`;
  return'<option value="">Ürün seç...</option>'+(B.length?gr("★ Bu tedarikçiden aldıklarınız",B):"")+[...G.keys()].sort((x,y)=>x.localeCompare(y,"tr")).map(c=>gr(c,G.get(c))).join("")}
const oOzl=kid=>{const k=sKalem.find(x=>x.id===kid);return k?[k.kalite,k.ebat].filter(Boolean).join("\n"):""};
/* açık sipariş penceresindeki listeler: tedarikçi değişince ya da yeni kalem eklenince yenilenir (seçimler korunur) */
function oKalemTazele(){if(!$("dSip").open)return;document.querySelectorAll('#oRows [data-f="k"]').forEach(s=>{if(s===document.activeElement)return;const v=s.value,h=oOpts(v);if(s._h!==h){s._h=h;s.innerHTML=h;s.value=v}})}
function oKalemSec(id){oKalemTazele();const R=[...document.querySelectorAll("#oRows .orow")];let r=R.find(x=>!x.querySelector('[data-f="k"]').value);if(!r){oRowAdd();r=$("oRows").lastElementChild}
  const s=r.querySelector('[data-f="k"]');s.innerHTML=oOpts(id);s.value=id;s.dispatchEvent(new Event("change",{bubbles:true}));r.querySelector('[data-f="q"]').focus()}
function uOpts(kid,sel){const k=sKalem.find(x=>x.id===kid),us=k?UN.filter(([u])=>u in norm(k).mik):[];
  return us.length?us.map(([u,l])=>`<option value="${u}"${u===sel?" selected":""}>${l}</option>`).join(""):'<option value="">Birim</option>'}
function oRowAdd(s){s=s||{};const d=document.createElement("div");d.className="orow";d.dataset.g=+s.gelen||0;d.style.cssText="border:1.5px solid #e2e8f0;border-radius:8px;padding:8px;margin-bottom:8px";
  d.style.cssText="";d.classList.toggle("noP",!isAdmin());
  d.innerHTML=`<select data-f="k">${oOpts(s.kalemId)}</select><textarea data-f="o" rows="2" maxlength="300" placeholder="Özellikler (kalite, ebat, gramaj)">${esc(s.ozellik??oOzl(s.kalemId))}</textarea><input data-f="q" type="number" inputmode="decimal" min="0" step="any" placeholder="Miktar" value="${esc(s.miktar??"")}"><select data-f="u">${uOpts(s.kalemId,s.birim)}</select>${isAdmin()?`<input data-f="p" type="number" inputmode="decimal" min="0" step="any" placeholder="Birim fiyat" value="${esc(s.fiyat??"")}"><output data-t></output>`:""}<button type="button" class="btn b5" data-x="1" title="Satırı sil">✕</button>${isAdmin()?'<div class="ph"></div>':""}`;
  $("oRows").appendChild(d);oFyGec(d)}
/* önceki alışlar: aynı kalem + birim için tarih / miktar / fiyat */
function oFyGec(r){const box=r.querySelector(".ph");if(!box)return;
  const kid=r.querySelector('[data-f="k"]').value,u=r.querySelector('[data-f="u"]').value;
  if(!kid||!u){box.innerHTML="";return}
  const H=fyGecmis(kid,u,oEdit?oEdit.id:"").slice(0,4),ul=(UL[u]||u).toLowerCase();
  box.innerHTML=H.length?`<div class="mut" style="font-size:12px;font-weight:800;margin:6px 0 3px">GEÇMİŞ ALIŞLAR (dokun: fiyatı kullan)</div>`+H.map(h=>`<div data-p="${esc(h.p)}" style="display:flex;justify-content:space-between;gap:6px;background:#fefce8;border:1px solid #fde68a;border-radius:6px;padding:5px 8px;margin-bottom:3px;font-size:14px;color:#854d0e;cursor:pointer"><span>${esc(zamanTR(h.t))} · ${esc(fmt(h.q))} ${esc(ul)}${h.firma?" · "+esc(h.firma):""}</span><b>${esc(para(h.p,h.pb))}${h.kdv!=null?'<small style="font-weight:600"> +KDV %'+esc(fmt(h.kdv))+"</small>":""}</b></div>`).join(""):`<div class="mut" style="font-size:13px;margin-top:6px">Bu kalemi daha önce fiyatlı sipariş etmediniz.</div>`}
$("oRows").onchange=e=>{const t=e.target,r=t.closest(".orow");if(!r)return;if(t.dataset.f==="k"){r.querySelector('[data-f="u"]').innerHTML=uOpts(t.value);r.querySelector('[data-f="o"]').value=oOzl(t.value)}if(t.dataset.f==="k"||t.dataset.f==="u")oFyGec(r)};
$("oRows").onclick=e=>{const ph=e.target.closest("[data-p]");if(ph){const r=ph.closest(".orow");r.querySelector('[data-f="p"]').value=ph.dataset.p;oTopla();return}
  if(!e.target.dataset.x)return;const r=e.target.closest(".orow");if($("oRows").children.length>1)r.remove();else{r.querySelector('[data-f="k"]').value="";r.querySelector('[data-f="u"]').innerHTML=uOpts("");r.querySelector('[data-f="q"]').value="";r.querySelector('[data-f="o"]').value="";oFyGec(r)}};
$("oRowAdd").onclick=()=>oRowAdd();
$("oYeniK").onclick=()=>{const f=$("otd").value?$("otd").selectedOptions[0].textContent:"";kAc(null);$("ste").value=f;oBekle=true};
/* v211: İLGİLİ / İRTİBAT tedarikçi kartından gelir, siparişe özel değiştirilebilir */
function oIlgili(){const t=sTed.find(x=>x.id===$("otd").value)||{};$("oilg").value=t.yetkili||"";$("oirt").value=t.mail||t.tel||""}
$("otd").onchange=()=>{oKalemTazele();oIlgili();if(!oEdit)oSonOdeme()};
/* ödeme şekli: bu tedarikçiye son yazılan hatırlanır */
function oSonOdeme(){const t=$("otd").value,s=sSip.filter(x=>x.tedId===t&&x.odeme).sort((a,b)=>(b.eklenmeTarihi||0)-(a.eklenmeTarihi||0))[0];$("oode").value=t&&s?s.odeme:""}
function oAc(o,tid,pre,kop){
  oEdit=o||null;$("oT").textContent=o?"SİPARİŞ FORMU — DÜZENLE":"SİPARİŞ FORMU";$("orBas").classList.toggle("noP",!isAdmin());$("oE").textContent="";
  let ops='<option value="">Tedarikçi seç...</option>'+sTed.slice().sort(byTr("firma")).map(t=>`<option value="${esc(t.id)}">${esc(t.firma)}</option>`).join("");
  if(o&&o.tedId&&!sTed.some(t=>t.id===o.tedId))ops+=`<option value="${esc(o.tedId)}">${esc(o.firma||"-")}</option>`;
  $("otd").innerHTML=ops;$("otd").value=o?o.tedId||"":(tid||"");
  const pf=o?(fyat.siparis||{})[o.id]:null;
  $("ofi").classList.toggle("hide",!isAdmin());kdvSet("sip",pf||null);
  {const x=o||kop||{};$("onoS").value=o?o.no||"":sfNo();$("over").value=o?o.veren||"":String(rec&&rec.ad||"");$("oterm").value=o?o.teslimIst||"":"";$("oyer").value=x.yer||"Fabrikamız";$("opb").value=PB[x.pb]?x.pb:"TRY";
   if(o||kop)$("oode").value=x.odeme||"";else oSonOdeme();$("otar").value=tarih(o&&o.eklenmeTarihi||Date.now());oIlgili();if(o){if(o.ilgili!=null)$("oilg").value=o.ilgili;if(o.irtibat!=null)$("oirt").value=o.irtibat}$("dlOde").innerHTML=[...new Set(sSip.map(z=>z.odeme).filter(Boolean).concat(["Peşin","30 GÜN","60 GÜN","90 GÜN","120 GÜN"]))].map(z=>`<option value="${esc(z)}">`).join("")}
  if(kop){const pk=isAdmin()?(fyat.siparis||{})[kop.id]:null;if(pk)kdvSet("sip",pk)}
  $("oRows").innerHTML="";const L=o?satirlar(o).map((x,i)=>Object.assign({},x,{fiyat:pf&&pf.f?pf.f[i]:undefined})):(pre||[]);(L.length?L:[{}]).forEach(oRowAdd);
  $("ono").value=o?o.not||"":"";$("dSip").dataset.tsk=o?o.id:kop?"yeni-"+kop.id:pre?"yeni-"+pre.map(x=>x.kalemId).join(".").slice(0,80):tid?"yeni-"+tid:"yeni";$("dSip").showModal();oTopla();
}
if(window.taslakEk)taslakEk("dSip",{ad:"sipariş",eAd:"satırlar",dugme:"oAdd",haric:"#oRows",ozet:()=>"",
  al:()=>[...document.querySelectorAll("#oRows .orow")].map(r=>{const g=f=>{const x=r.querySelector('[data-f="'+f+'"]');return x?x.value:""};return{kalemId:g("k"),ozellik:g("o"),miktar:g("q"),birim:g("u"),fiyat:g("p"),gelen:+r.dataset.g||0}}),
  koy:L=>{$("oRows").innerHTML="";(L&&L.length?L:[{}]).forEach(oRowAdd)},sonra:()=>{oKalemTazele();kdvUI("sip");oTopla()}});
function oTopla(){
  if(!isAdmin())return;const kd=kdvGet("sip"),el=$("otop");
  if(kd===null){el.classList.remove("hide");el.textContent="KDV oranı 0 ile 100 arasında olmalı.";return}
  const a={h:0,k:0,t:0};let n=0;
  document.querySelectorAll("#oRows .orow").forEach(r=>{const pe=r.querySelector('[data-f="p"]'),p=pe?parseFloat(pe.value):NaN,q=parseFloat(r.querySelector('[data-f="q"]').value);
    {const te=r.querySelector("[data-t]");if(te)te.textContent=p>=0&&q>0?para(p*q,$("opb").value):""}
    if(p>=0&&q>0){const v=kdvHesap(Object.assign({tutar:p},kd),q);a.h+=v.h;a.k+=v.k;a.t+=v.t;n++}});
  el.classList.toggle("hide",!n);el.textContent=n?"💰 Toplam: "+sumTxt(Object.assign(a,{pb:$("opb").value})):"";
}
["input","change"].forEach(t=>$("dSip").addEventListener(t,oTopla));
$("dSip").addEventListener("click",()=>setTimeout(oTopla,0));
$("oAdd").onclick=()=>{if(!sTed.length){toast("Önce bir tedarikçi ekleyin.");sTabSet("ted");return}oAc(null)};
$("oNo").onclick=()=>$("dSip").close();
$("oOk").onclick=async()=>{
  const err=m=>{$("oE").textContent=m},tid=$("otd").value,adm=isAdmin();
  if(!tid)return err("Tedarikçi seçin.");
  const kd=adm?kdvGet("sip"):{};
  if(kd===null)return err("KDV oranı 0 ile 100 arasında olmalı.");
  const S=[],P={};
  for(const r of document.querySelectorAll("#oRows .orow")){
    const kid=r.querySelector('[data-f="k"]').value,u=r.querySelector('[data-f="u"]').value,q=parseFloat(r.querySelector('[data-f="q"]').value),
          pe=r.querySelector('[data-f="p"]'),pv=pe&&pe.value!==""?parseFloat(pe.value):NaN;
    if(!kid&&!(q>0))continue;
    if(!kid)return err("Her satırda kalem seçin.");
    if(!(q>0))return err("Miktar 0'dan büyük olmalı.");
    if(!u)return err("Birim seçin.");
    if(pv<0)return err("Fiyat 0 veya daha büyük olmalı.");
    const k=sKalem.find(x=>x.id===kid);if(!k)return err("Kalem bulunamadı.");
    const line={kalemId:kid,ad:k.ad||"",ebat:k.ebat||"",kategori:k.kategori||"",birim:u,miktar:q,ozellik:r.querySelector('[data-f="o"]').value.trim()},g=parseFloat(r.dataset.g)||0;if(g>0)line.gelen=g;
    if(pv>=0)P[S.length]=pv;
    S.push(line);
  }
  if(!S.length)return err("En az bir kalem ekleyin.");
  if(oEdit){const cur=sSip.find(x=>x.id===oEdit.id);if(!cur||cur.durum!=="bekliyor")return err("Bu sipariş artık düzenlenemez (teslim alınmış veya silinmiş).")}
  const no=$("onoS").value.trim(),ct=no&&sSip.find(x=>String(x.no||"")===no&&(!oEdit||x.id!==oEdit.id));
  if(!no){return err("Sipariş no gerekli.")}
  if(ct){return err("Bu sipariş no kullanılmış ("+(ct.firma||"-")+"). Sıradaki: "+sfNo())}
  const base={tedId:tid,firma:$("otd").selectedOptions[0].textContent,satirlar:S,not:$("ono").value.trim(),no,veren:$("over").value.trim(),teslimIst:$("oterm").value||null,odeme:$("oode").value.trim(),yer:$("oyer").value.trim(),ilgili:$("oilg").value.trim(),irtibat:$("oirt").value.trim(),pb:$("opb").value||"TRY"};let id;
  $("oOk").disabled=true;
  try{
    if(oEdit){id=oEdit.id;await db.ref("siparisler/"+id).update(Object.assign(base,{duzenleyen:ad()}))}
    else{const rf=db.ref("siparisler").push();id=rf.key;await rf.set(Object.assign(base,{durum:"bekliyor",ekleyen:ad(),ekleyenUid:user.uid,eklenmeTarihi:firebase.database.ServerValue.TIMESTAMP}));
      if(window.bil)bil(["stok","yon"],{t:"stok",ik:"🧾",b:"🧾 Yeni sipariş verildi: "+no+" · "+(base.firma||"-"),m:S.map(x=>(x.ad||"")+" "+fmt(x.miktar)+" "+(UL[x.birim]||x.birim)).join(" · "),git:"sip"});if(window.BKL)BKL.yaz("stk","sipariş formu hazırladı",no,base.firma)}
  }catch(e){err(errText(e));$("oOk").disabled=false;return}
  $("oOk").disabled=false;$("dSip").close();oView="lis";sTabSet("sip");
  /* v210: yazılan özellik ve (boşsa) tedarikçi kaleme işlenir → sonraki siparişte hazır gelir */
  {const up={};S.forEach(x=>{const k=sKalem.find(z=>z.id===x.kalemId);if(!k)return;if(x.ozellik&&!k.kalite&&!k.ebat){const [q1,...q2]=x.ozellik.split("\n").map(z=>z.trim()).filter(Boolean),eb=/\d+\s*[xX*×]\s*\d+/;if(q2.length){up["stokKalem/"+k.id+"/kalite"]=q1;up["stokKalem/"+k.id+"/ebat"]=q2.join(" ")}else up["stokKalem/"+k.id+(eb.test(q1)?"/ebat":"/kalite")]=q1}if(!(k.tedarikci||"").trim())up["stokKalem/"+k.id+"/tedarikci"]=base.firma});const t=sTed.find(x=>x.id===tid);if(t){if(base.ilgili&&!t.yetkili)up["tedarikciler/"+tid+"/yetkili"]=base.ilgili;if(/^\S+@\S+\.\S+$/.test(base.irtibat)&&!t.mail)up["tedarikciler/"+tid+"/mail"]=base.irtibat}
   if(Object.keys(up).length)db.ref().update(up).catch(()=>{})}
  if(adm){try{const has=Object.keys(P).length;await db.ref("fiyatlar/siparis/"+id).set(has?Object.assign({f:P,pb:base.pb},kd):null);if(has&&kd.kdv!=null)await kdvKaydet(kd.kdv);toast("Sipariş kaydedildi")}catch(e){toast("Sipariş kaydedildi ama fiyat yazılamadı: "+errText(e))}}
  else toast("Sipariş kaydedildi");
  setTimeout(()=>sfAc(id),200);
};

/* --- Azalanlardan sipariş taslağı --- */
function lowUnits(k){const n=norm(k),ks=UN.filter(([u])=>u in n.mik).map(x=>x[0]);let L=ks.filter(u=>n.min[u]>0&&n.mik[u]<=n.min[u]);if(!L.length&&dur(k)==="no")L=ks.slice(0,1);return L.map(u=>({u,mik:+n.mik[u]||0,min:+n.min[u]||0}))}
const gv=g=>g||"__yok";
/* v281: bu kalem en son ne kadar sipariş edilmişti (öneri ondan az olmaz) */
const sonSip=(id,u)=>{const o=sSip.filter(o=>satirlar(o).some(x=>x.kalemId===id&&x.birim===u)).sort((a,b)=>(+b.eklenmeTarihi||0)-(+a.eklenmeTarihi||0))[0];return o?+satirlar(o).find(x=>x.kalemId===id&&x.birim===u).miktar||0:0};
function tasAday(){
  const bekK=new Set();sSip.filter(o=>o.durum==="bekliyor").forEach(o=>satirlar(o).forEach(x=>{if(kalanQ(x)>0)bekK.add(x.kalemId)}));
  return sKalem.filter(azMi).sort(byTr("ad")).flatMap(k=>lowUnits(k).map(l=>({k,u:l.u,mik:l.mik,min:l.min,sug:l.min>0?Math.max(1,Math.ceil(l.min*2-l.mik),sonSip(k.id,l.u)):sonSip(k.id,l.u)||"",bek:bekK.has(k.id)})));
}
function tasDraw(){
  const A=tasAday(),gs=[...new Set(A.map(a=>(a.k.tedarikci||"").trim()))].sort((a,b)=>a.localeCompare(b,"tr")),cur=$("tsf").value;
  $("tsf").innerHTML='<option value="*">Tümü</option>'+gs.map(g=>`<option value="${esc(gv(g))}"${gv(g)===cur?" selected":""}>${esc(g||"(Tedarikçi belirtilmemiş)")}</option>`).join("");
  const f=$("tsf").value,R=A.filter(a=>f==="*"||gv((a.k.tedarikci||"").trim())===f);
  $("tRows").innerHTML=R.length?R.map(a=>`<div class="tas-r" data-k="${esc(a.k.id)}" data-u="${a.u}" style="display:grid;grid-template-columns:26px 1fr 84px;gap:8px;align-items:center;padding:7px 0;border-bottom:1px solid #e2e8f0">
    <input type="checkbox" data-c${a.bek?"":" checked"} style="width:20px;height:20px;padding:0">
    <div><b style="font-size:16px">${esc(a.k.ad)}${a.k.ebat?" · "+esc(a.k.ebat):""}</b><div class="sub" style="font-size:13px">Mevcut ${esc(fmt(a.mik))} ${esc(UL[a.u])}${a.min>0?" · kritik "+esc(fmt(a.min)):""}${a.bek?" · 🧾 siparişte":""}</div></div>
    <div><input type="number" data-q inputmode="decimal" min="0" step="any" value="${esc(a.sug)}" placeholder="Miktar" style="padding:8px"><div class="sub" style="text-align:center;font-size:12px">${esc(UL[a.u])}</div></div></div>`).join(""):'<div class="empty">Azalan veya biten kalem yok.</div>';
}
function tasAc(){$("tsE").textContent="";$("tsf").innerHTML="";tasDraw();$("dTas").showModal()}
$("tsf").onchange=()=>tasDraw();
$("sTas").onclick=()=>{if(!sTed.length){toast("Önce bir tedarikçi ekleyin.");sTabSet("ted");return}tasAc()};
$("tsNo").onclick=()=>$("dTas").close();
$("tsOk").onclick=()=>{
  const pre=[];let bad=false;
  document.querySelectorAll("#tRows .tas-r").forEach(r=>{
    if(!r.querySelector("[data-c]").checked)return;
    const q=parseFloat(r.querySelector("[data-q]").value),k=sKalem.find(x=>x.id===r.dataset.k);if(!k)return;
    if(!(q>0)){bad=true;return}
    pre.push({kalemId:k.id,ad:k.ad||"",ebat:k.ebat||"",birim:r.dataset.u,miktar:q})});
  if(bad)return void($("tsE").textContent="Seçili kalemlerde miktar yazın.");
  if(!pre.length)return void($("tsE").textContent="En az bir kalem seçin.");
  const f=$("tsf").value,t=sTed.find(x=>(x.firma||"").trim().toLowerCase()===f.trim().toLowerCase());
  $("dTas").close();oAc(null,t?t.id:"",pre);
};
/* ================= SEVK ADRESLERİ ================= */
var aRef=null,sAdr=[],aEdit=null;
function vTabSet(t){document.querySelectorAll("#vtabs button").forEach(b=>b.classList.toggle("on",b.dataset.v===t));
  [["sev","vSev"],["tal","vTal"],["tah","vTah"],["adr","vAdr"]].forEach(([k,id])=>$(id).classList.toggle("hide",t!==k))}
const dosGor=()=>modGor("dos"); /* Dosyalar (ayrı bölüm) okuma yetkisi: sevk veya raporlar */
$("vtabs").onclick=e=>{const b=e.target.closest("button");if(b&&b.dataset.v)vTabSet(b.dataset.v)};
function adrYukle(){
  if(aRef){aRef.off();aRef=null}
  aRef=db.ref("sevkAdresleri");
  aRef.on("value",x=>{const v=x.val()||{};sAdr=Object.keys(v).map(k=>Object.assign({id:k},v[k]));adrListele()},e=>toast("Sevk adresleri okunamadı: "+errText(e)+" (Firebase kurallarını güncellediniz mi?)"));
}
fbKur("aq",{sel:["asf"],fn:()=>adrListele(),nocount:true,etiket:"eklenme tarihi"});

function adrListele(){
  const trS=(a,b)=>a.localeCompare(b,"tr"),iller=[...new Set(sAdr.map(a=>(a.sehir||"").trim()).filter(Boolean))].sort(trS),cur=$("asf").value;
  $("asf").innerHTML='<option value="">Tüm iller / ilçeler</option>'+iller.map(c=>`<option${c===cur?" selected":""}>${esc(c)}</option>`).join("");
  $("dls").innerHTML=iller.map(c=>`<option value="${esc(c)}">`).join("");
  const st=fbDurum("aq"),f=$("asf").value,
        L=sAdr.filter(a=>fbEsles(st,[a.ad,a.yetkili,a.tel,a.tel2,a.sehir,a.adres,a.not,a.ekleyen],a.eklenmeTarihi)&&(!f||(a.sehir||"").trim()===f)).sort(byTr("ad"));
  fbSay("aq",L.length,sAdr.length,"adres");
  $("aSay2").textContent=sAdr.length;
  $("aSay").textContent=L.length+" adres"+(L.length!==sAdr.length?" (toplam "+sAdr.length+")":"");
  $("aList").innerHTML=L.length?L.map(akart).join(""):'<div class="empty">'+(sAdr.length?"Aramaya uygun adres bulunamadı.":'Kayıtlı sevk adresi yok. "Yeni adres ekle" ile başlayın.')+'</div>';
  $("vtA").innerHTML='<i class="em">📍 </i>ADRESLER';
  adrAra();
}
function akart(a){
  const id=esc(a.id),canDel=isAdmin()||(a.ekleyenUid&&a.ekleyenUid===user.uid),
        tels=[a.tel,a.tel2].filter(Boolean).map(x=>`<a href="tel:${esc(String(x).replace(/[^\d+]/g,""))}">📞 ${esc(x)}</a>`).join(" · ");
  return `<div class="item c tamam-border">
  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px"><b class="nm">${esc(a.ad)}</b><span>${a.sehir?`<span class="badge" style="background:#64748b">${esc(a.sehir)}</span> `:""}${window.adrKonumRozet?adrKonumRozet(a):""}</span></div>
  ${a.yetkili||tels?`<div class="sub" style="font-size:16px">${a.yetkili?"👤 "+esc(a.yetkili)+" ":""}${tels}</div>`:""}
  ${a.adres?`<div class="sub" style="font-size:15px;color:#334155">📍 ${esc(a.adres)}</div>`:""}
  ${a.not?`<div class="sub">📌 ${esc(a.not)}</div>`:""}
  <div class="acts s">${sevForm()?`<button class="btn b1" data-a="sevk" data-id="${id}">🚚 Sevkiyat oluştur</button>`:""}<button class="btn b7" data-a="map" data-id="${id}">🗺️ Harita</button><button class="btn b4 i" data-a="konum" data-id="${id}" title="Konumu haritadan seç/düzelt">📍<small>Konum</small></button>
  <button class="btn b6 i" data-a="edit" data-id="${id}">✏️<small>Düzenle</small></button>${canDel?`<button class="btn b5 i" data-a="del" data-id="${id}">🗑️<small>Sil</small></button>`:""}</div></div>`;
}
$("aList").onclick=async e=>{
  const b=e.target.closest("button[data-a]");if(!b)return;const a=sAdr.find(x=>x.id===b.dataset.id);if(!a)return;const k=b.dataset.a;
  if(k==="map")haritaAc(safeUrl(a.haritaUrl),a.adres||a.ad);
  if(k==="konum"&&window.adrKonumSec)return adrKonumSec(a);
  else if(k==="edit")aAc(a);
  else if(k==="sevk")adrSevk(a);
  else if(k==="del"&&confirm(`"${a.ad}" adresi silinsin mi? (Mevcut sevkiyat kayıtları etkilenmez)`)){try{await silCop("sevkAdresleri",a.id,a.ad);toast("Silindi (Çöp kutusuna alındı)")}catch(err){toast(errText(err))}}
};
/* adresi sevkiyat formuna aktar */
function adrDoldur(a){$("mu").value=a.ad||"";$("ad").value=a.adres||"";$("hu").value=a.haritaUrl||"";$("mu").closest("details").open=true}
function adrSevk(a){if(editId)formTemizle();sevFormAc(true);adrDoldur(a);vTabSet("sev");window.scrollTo({top:0,behavior:"smooth"});toast("Adres forma aktarıldı. Etiket fotoğrafını çekin.")}
/* kayıtlı adreste arayarak seç */
function adrAra(){
  const box=$("adrRes");if(box.classList.contains("hide"))return;
  const w=trn($("adrQ").value).trim().split(/\s+/).filter(Boolean),
    R=sAdr.filter(a=>{const h=trn([a.ad,a.yetkili,a.tel,a.tel2,a.sehir,a.adres,a.not].join(" "));return w.every(t=>h.includes(t))}).sort(byTr("ad"));
  box.innerHTML=R.length?R.map(a=>`<div data-id="${esc(a.id)}" style="padding:9px 11px;border-bottom:1px solid #e2e8f0;cursor:pointer"><b style="font-size:16px">${esc(a.ad)}</b>${a.sehir?` <span class="mut" style="font-size:13px">· ${esc(a.sehir)}</span>`:""}${a.adres?`<div class="sub" style="font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(a.adres)}</div>`:""}</div>`).join(""):`<div style="padding:12px;text-align:center;color:#94a3b8;font-weight:700">${sAdr.length?"Aramaya uygun adres yok":"Kayıtlı adres yok"}</div>`}
function adrAc(){$("adrRes").classList.remove("hide");adrAra()}
$("adrQ").addEventListener("focus",adrAc);$("adrQ").addEventListener("input",adrAc);
$("adrRes").addEventListener("mousedown",e=>e.preventDefault());
$("adrRes").onclick=e=>{const d=e.target.closest("[data-id]");if(!d)return;const a=sAdr.find(x=>x.id===d.dataset.id);if(!a)return;
  adrDoldur(a);$("adrQ").value="";$("adrRes").classList.add("hide");$("adrQ").blur();toast("Adres dolduruldu: "+a.ad)};
document.addEventListener("click",e=>{if(!e.target.closest("#adrQ")&&!e.target.closest("#adrRes"))$("adrRes").classList.add("hide")});
$("adrSave").onclick=()=>{
  let ad0=$("ad").value.trim();const hu=$("hu").value.trim();if(hu&&!safeUrl(hu)&&!ad0)ad0=hu;
  const mu=$("mu").value.trim();
  aAc(null,{ad:mu==="Etikete Bakınız"?"":mu,adres:ad0,haritaUrl:safeUrl(hu)});
};
/* ekle / düzenle */
const AF=[["aFi","ad"],["aYt","yetkili"],["aTl","tel"],["aTl2","tel2"],["aSh","sehir"],["aAd","adres"],["aHu","haritaUrl"],["aNt","not"]];
function aAc(a,pre){aEdit=a||null;const v=a||pre||{};$("aT").textContent=a?"Sevk adresini düzenle":"Yeni sevk adresi";$("aE").textContent="";
  AF.forEach(([i,f])=>$(i).value=v[f]||"");$("dAdr").dataset.tsk=a?a.id:pre?"yeni-"+String(pre.ad||"").slice(0,40).replace(/:/g," "):"yeni";$("dAdr").showModal()}
$("aAdd").onclick=()=>aAc(null);
$("aX").onclick=()=>$("dAdr").close();
$("aHs").onclick=()=>{const v=$("aHu").value.trim(),a0=$("aAd").value.trim();haritaAc(safeUrl(v),v&&!safeUrl(v)?v:(a0||$("aFi").value.trim()))};
$("aOk").onclick=async()=>{
  const err=m=>{$("aE").textContent=m},d={};AF.forEach(([i,f])=>d[f]=$(i).value.trim());
  if(!d.ad)return err("Firma / müşteri adı gerekli.");
  if(d.haritaUrl&&!safeUrl(d.haritaUrl))return err("Harita linki geçerli değil. Boş bırakın veya https:// ile başlayan Google Maps bağlantısını yapıştırın.");
  d.haritaUrl=safeUrl(d.haritaUrl);
  if(!d.adres&&!d.haritaUrl)return err("Açık adres veya harita linki girin.");
  if((!aEdit||(aEdit.ad||"").toLowerCase()!==d.ad.toLowerCase())&&sAdr.some(x=>(x.ad||"").toLowerCase()===d.ad.toLowerCase())&&!confirm("Bu isimde bir adres zaten kayıtlı. Yine de eklensin mi?"))return;
  $("aOk").disabled=true;
  try{
    if(aEdit)await db.ref("sevkAdresleri/"+aEdit.id).update(Object.assign(d,{duzenleyen:ad()}));
    else await db.ref("sevkAdresleri").push().set(Object.assign(d,{ekleyen:ad(),ekleyenUid:user.uid,eklenmeTarihi:firebase.database.ServerValue.TIMESTAMP}));
    $("dAdr").close();toast("Adres kaydedildi");
  }catch(e){err(errText(e))}
  $("aOk").disabled=false;
};
/* toplu ekle: her satır "firma adı | harita linki" */
$("aToplu").onclick=()=>{$("tpT").value="";$("tpE").textContent="";$("dTop").dataset.tsk="yeni";$("dTop").showModal()};
$("tpX").onclick=()=>$("dTop").close();
$("tpOk").onclick=async()=>{
  const err=m=>{$("tpE").textContent=m},mevcut=new Set(sAdr.map(x=>(x.ad||"").trim().toLowerCase())),goruldu=new Set(),yeni=[],atla=[],hata=[];
  const kes=t=>t.replace(/^[\s|;,\t\-–:]+|[\s|;,\t\-–:]+$/g,"").trim();
  let bek="";
  const ekle=(ad0,url)=>{const k=ad0.toLowerCase();if(mevcut.has(k)||goruldu.has(k)){atla.push(ad0);return}goruldu.add(k);yeni.push({ad:ad0,url})};
  $("tpT").value.split(/\r?\n/).forEach(h=>{
    h=h.trim();if(!h)return;
    const m=h.match(/https?:\/\/\S+/i);
    if(!m){if(bek)hata.push(bek.slice(0,40));bek=kes(h);return}   /* sadece isim satırı: linki sonraki satırda beklenir */
    const url=safeUrl(m[0]),ad0=kes(h.replace(m[0],""))||bek;bek="";
    if(!ad0||!url){hata.push((ad0||h).slice(0,40));return}
    ekle(ad0,url);
  });
  if(bek)hata.push(bek.slice(0,40));
  if(!yeni.length)return err(hata.length?"Firma adı ve link birlikte olmalı. Okunamayan satır: "+hata[0]:atla.length?"Hepsi zaten kayıtlı.":"Eklenecek satır yok.");
  if(yeni.length>200)return err("Tek seferde en fazla 200 adres eklenebilir.");
  $("tpOk").disabled=true;
  try{
    const up={},TS=firebase.database.ServerValue.TIMESTAMP;
    yeni.forEach(x=>{up[db.ref("sevkAdresleri").push().key]={ad:x.ad,haritaUrl:x.url,ekleyen:ad(),ekleyenUid:user.uid,eklenmeTarihi:TS}});
    await db.ref("sevkAdresleri").update(up);
    $("dTop").close();
    toast("✓ "+yeni.length+" adres eklendi"+(atla.length?", "+atla.length+" zaten kayıtlı olduğu için atlandı":"")+(hata.length?", "+hata.length+" satır okunamadı":"")+".");
  }catch(e){err(errText(e))}
  $("tpOk").disabled=false;
};
$("aCsv").onclick=()=>{
  const q=v=>'"'+String(v??"").replace(/"/g,'""')+'"';
  const r=[["Firma / Müşteri","Yetkili","Telefon","2. Telefon","İl / İlçe","Adres","Harita linki","Not"].map(q).join(";")].concat(sAdr.slice().sort(byTr("ad")).map(a=>[a.ad,a.yetkili,a.tel,a.tel2,a.sehir,a.adres,a.haritaUrl,a.not].map(q).join(";")));
  const el=document.createElement("a");el.href=URL.createObjectURL(new Blob(["\ufeff"+r.join("\r\n")],{type:"text/csv;charset=utf-8"}));el.download="sevk-adresleri.csv";el.click();
};

/* ================= DOSYALAR (onaylanmış sevkler) ================= */
var dRef=null,dosya=[],dLimit=200,dAcik=new Set(),dFoto={};
const IST="Europe/Istanbul",_df=new Intl.DateTimeFormat("en-GB",{timeZone:IST,year:"numeric",month:"2-digit",day:"2-digit"});
function dKey(t){const p={};_df.formatToParts(new Date(+t)).forEach(x=>p[x.type]=x.value);return p.year+"-"+p.month+"-"+p.day}
const dOlay=d=>+d.yapilmaZaman||+d.alinmaZaman||0; /* talimat yapıldı / tahsilat alındı zamanı */
const dTarih=d=>d.kaynak?((dOlay(d)||+d.onayTarihi)?dKey(dOlay(d)||+d.onayTarihi):""):(+d.irsaliyeTarihi?dKey(d.irsaliyeTarihi):(d.tarih||(+d.onayTarihi?dKey(d.onayTarihi):"")));
const dZaman=d=>d.kaynak?(dOlay(d)||+d.onayTarihi||0):(+d.irsaliyeTarihi||+d.onayTarihi||0);
const kTut=d=>(+d.nakit||0)+(+d.cek||0);
const dSaat=t=>t?new Date(+t).toLocaleTimeString("tr-TR",{timeZone:IST,hour:"2-digit",minute:"2-digit"}):"";
const dTam=t=>t?new Date(+t).toLocaleString("tr-TR",{timeZone:IST,day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}):"";
const TUR_SIRA=["irsaliye","tahsilat","talimat","iade","diger"],
  TUR_AD={ariza:"Arıza ve sorun kaydı",irsaliye:"Üretim iş takip formu&imzalı irsaliye",tahsilat:"Tahsilat",talimat:"Talimat",iade:"İade",diger:"Diğer"},
  TUR_SAYFA={irsaliye:"Üretim Formu&İmzalı İrsaliye",tahsilat:"Tahsilat",talimat:"Talimat",iade:"İade",diger:"Diğer"}; /* Excel sayfa adı en çok 31 karakter */
const turKey=d=>d.kaynak||(d.irsTur||"irsaliye");
function turAd(d){if(d.kaynak==="talimat")return"Talimat";if(d.kaynak==="tahsilat")return"Tahsilat";const t=d.irsTur||"irsaliye";if(d.teslimTur==="elden")return d.satisTur?({numune:"🧪 Numune (elden)",hediye:"🎁 Hediye (elden)",ic:"🏭 Fabrika iç kullanımı"}[d.satisTur]||"🤝 Elden teslim"):"🤝 Elden teslim";return t==="iade"?"İade":t==="diger"?"Diğer"+(d.irsNot?": "+d.irsNot:""):TUR_AD.irsaliye}
function dGun(k){return /^\d{4}-\d\d-\d\d$/.test(k)?trDate(k)+" · "+new Date(k+"T12:00:00Z").toLocaleDateString("tr-TR",{weekday:"long",timeZone:"UTC"}):"Tarihsiz"}
function dosYukle(){
  if(dRef){dRef.off();dRef=null}
  dRef=db.ref("dosyalar").orderByChild("onayTarihi").limitToLast(dLimit);
  dRef.on("value",s=>{const v=s.val()||{};
    dosya=Object.keys(v).map(k=>Object.assign({id:k},v[k]));
    $("dMore").classList.toggle("hide",dosya.length<dLimit);dosListele()},
    e=>toast("Dosyalar okunamadı: "+errText(e)+" (Firebase kurallarını güncellediniz mi?)"));
  /* v126: hangi dosyanın PDF'i indirildi (dosyaPdf/{id} = {z, kim, uid}) */
  if(!window.dPdfRef){window.dPdfRef=db.ref("dosyaPdf");dPdfRef.on("value",s=>{dPdfM=s.val()||{};dosListele()},()=>{dPdfM={};window.dPdfRef=null})}
}
var dPdfM={};
$("dMore").onclick=()=>{dLimit+=200;dosYukle()};
function dosFiltre(){
  const st=fbDurum("dq"),tp=$("dtp").value;
  const R=dosya.filter(d=>(d.kaynak!=="tahsilat"||tahsilatGor())&&fbEsles(st,[d.musteri,d.urun,d.adres,d.not,d.irsNot,d.ekleyen,d.teslimEden,d.onaylayan,turAd(d),d.metin,d.cari,d.makbuzNo,d.alanNot,d.atayan,d.yapan,d.talepEden,d.alan,d.adresAd],dTarih(d))&&(!tp||(tp==="talimat"||tp==="tahsilat"?d.kaynak===tp:(!d.kaynak&&(d.irsTur||"irsaliye")===tp))))
    .sort((x,y)=>(dTarih(y)>dTarih(x)?1:dTarih(y)<dTarih(x)?-1:0)||dZaman(y)-dZaman(x));
  fbSay("dq",R.length,dosya.length);return R;
}
function ebatBlok(urun){
  const L=String(urun||"").split("\n").map(x=>x.trim()).filter(Boolean),pr=x=>{const i=x.indexOf(": ");return i>0?[x.slice(0,i),x.slice(i+2)]:null};
  let ad=L[0]||"",rows=[];
  if(L.length>1&&L.slice(1).every(pr))rows=L.slice(1).map(pr);else ad=L.join("\n");
  return `<div class="info full"><small>Ürün / Ebat</small><b class="ebad">${esc(ad)}</b>${rows.map(r=>`<div class="ebr"><span class="eb1">${esc(r[0])}</span><span class="eb2">${esc(r[1])}</span></div>`).join("")}</div>`;
}
/* ---- Talimat / Tahsilat dosyaları (yönetici «Dosyalara ekle» ile taşır; d.kaynak = "talimat" | "tahsilat") ---- */
function kSatir(d){
  const id=esc(d.id),open=dAcik.has(d.id),tl=d.kaynak==="talimat",
    bas=tl?String(d.metin||"").split("\n")[0].slice(0,80):(d.cari||"-"),
    alt=tl?"Talimat · Yapan: "+(d.yapan||"-")+(d.yapilmaZaman?" · "+dSaat(d.yapilmaZaman):""):"Tahsilat · "+fmt(kTut(d))+" ₺"+(d.makbuzNo?" · Makbuz "+d.makbuzNo:"")+(d.alinmaZaman?" · "+dSaat(d.alinmaZaman):"");
  return `<button type="button" class="dfile ${tl?"dg":""}" data-id="${id}"><span class="dz">${tl?"📋":"💰"}</span><div class="dm"><div class="dn">${esc(bas)}</div><div class="dd">${esc(alt)}</div></div><span class="chev">${open?"▲":"▼"}</span></button>${open?kDetay(d):""}`;
}
function kDetay(d){
  const id=esc(d.id),tl=d.kaynak==="talimat",ek=(a,b)=>a?`<div class="who" style="${b||""}">${a}</div>`:"";
  let h='<div class="ddet">';
  if(tl)h+=`<div class="note" style="white-space:pre-wrap">📋 ${esc(d.metin||"")}</div>`;
  else{
    h+=`<div class="grid"><div class="hl"><small>NAKİT</small><b>${esc(fmt(+d.nakit||0))} ₺</b></div><div class="hl"><small>ÇEK</small><b>${esc(fmt(+d.cek||0))} ₺</b></div></div>`;
    h+=`<div class="grid" style="margin-top:6px"><div class="info full"><small>Firma / Kişi</small><b>${esc(d.cari||"-")}</b></div>${d.makbuzNo?`<div class="info full"><small>Makbuz no</small><b>${esc(d.makbuzNo)}</b></div>`:""}</div>`;
    h+=`<div class="who" style="font-weight:700">Toplam: ${esc(fmt(kTut(d)))} ₺</div>`;
    if(d.not)h+=`<div class="note">📌 <b>Talep notu:</b> ${esc(d.not)}</div>`;
    if(d.alanNot)h+=`<div class="note">📝 <b>Not:</b> ${esc(d.alanNot)}</div>`;
  }
  if(d.adres||d.haritaUrl)h+=`<div class="addr">📍 ${d.adresAd?`<b>${esc(d.adresAd)}</b> · `:""}${esc(d.adres||"")}</div><button class="btn b7" data-a="dharita" data-id="${id}">🗺️ Harita / Yol tarifi</button>`;
  if(tl){
    h+=ek("Yazan: "+esc(d.atayan||"-")+(d.zaman?" · "+esc(dTam(d.zaman)):""));
    h+=ek("Yapan: "+esc(d.yapan||"-")+(d.yapilmaZaman?" · "+esc(dTam(d.yapilmaZaman)):""),"color:#16a34a;font-weight:700");
  }else{
    h+=ek((d.talepTur==="dogrudan"?"Kayıt":"Talep")+": "+esc(d.talepEden||"-")+(d.zaman?" · "+esc(dTam(d.zaman)):""));
    h+=ek("Tahsil eden: "+esc(d.alan||"-")+(d.alinmaZaman?" · "+esc(dTam(d.alinmaZaman)):""),"color:#16a34a;font-weight:700");
    if(d.duzenlemeZaman)h+=ek("✎ Düzeltildi: "+esc(d.duzenleyen||"-")+" · "+esc(dTam(d.duzenlemeZaman))+(d.duzenlemeNot?" — "+esc(d.duzenlemeNot):""),"color:#b45309;font-weight:700");
  }
  h+=ek("📁 Dosyalara ekleyen: "+esc(d.onaylayan||"-")+(d.onayTarihi?" · "+esc(dTam(d.onayTarihi)):""),"color:#0f766e;font-weight:700");
  if(d.fotoTemiz)h+=ek("🧹 Fotoğraflar temizlendi · "+esc(dTam(d.fotoTemiz)));
  const n=+d.fotoSayi||0;
  if(n)h+=`<div class="acts s">${Array.from({length:n},(_,i)=>`<button class="btn b4" data-a="dfoto" data-p="fotolar/${i}" data-id="${id}">🖼️ Fotoğraf ${i+1}</button>`).join("")}</div>`;
  {const y=+d.yapFotoSayi||0;if(y)h+=`<div class="acts s">${Array.from({length:y},(_,i)=>`<button class="btn b3" data-a="dfoto" data-p="yapFoto/${i}" data-id="${id}">📷 Yapınca ${i+1}</button>`).join("")}</div>`} /* v282 */
  if(isAdmin())h+=`<div class="acts"><button class="btn bgeri" data-a="dgeri" data-id="${id}">↩️ Dosyalardan çıkar</button><button class="btn b5" data-a="dsil" data-id="${id}">🗑️ Sil</button></div>`;
  return h+"</div>";
}
/* Yönetici: tamamlanan talimat / alınan tahsilatı Dosyalar bölümüne taşır (kaynak kayıt silinir, fotoğraflar dosyaFoto'ya gider) */
async function kayitDosyala(yol,x,kaynak){
  const L=Object.assign({},x);delete L.id;delete L.fotolar;delete L.yapFoto;
  const Y=Object.values(x.yapFoto||{}).filter(f=>safeImg(f));if(Y.length)L.yapFotoSayi=Y.length; /* v282: «Yaptım» derken çekilenler */
  const F=(Array.isArray(x.fotolar)?x.fotolar:Object.values(x.fotolar||{})).filter(f=>safeImg(f));
  L.kaynak=kaynak;L.fotoSayi=F.length;
  L.onayTarihi=firebase.database.ServerValue.TIMESTAMP;L.onaylayan=ad();
  const up={["dosyalar/"+x.id]:L,[yol+"/"+x.id]:null};
  if(F.length)up["dosyaFoto/"+x.id+"/fotolar"]=F;if(Y.length)up["dosyaFoto/"+x.id+"/yapFoto"]=Y;
  await db.ref().update(up);
  toast("✓ Dosyalar bölümüne eklendi");
}
async function kayitDosyadanCik(d){
  const yol=d.kaynak==="talimat"?"sevkTalimat":"tahsilatlar";
  const s=await db.ref("dosyaFoto/"+d.id).once("value"),P=s.val()||{},v=P.fotolar,Y=Object.values(P.yapFoto||{}).filter(f=>safeImg(f)),
    F=(Array.isArray(v)?v:Object.values(v||{})).filter(f=>safeImg(f)),R=Object.assign({},d);
  ["id","kaynak","fotoSayi","yapFotoSayi","onayTarihi","onaylayan"].forEach(k=>delete R[k]);
  if(F.length)R.fotolar=F;if(Y.length)R.yapFoto=Y;
  await db.ref().update({[yol+"/"+d.id]:R,["dosyalar/"+d.id]:null,["dosyaFoto/"+d.id]:null});
  dAcik.delete(d.id);
  toast("Dosyalardan çıkarıldı, "+(d.kaynak==="talimat"?"Tamamlanan talimatlara":"Alınanlara")+" geri alındı");
}
function dSatir(d){
  if(d.kaynak)return kSatir(d);
  const id=esc(d.id),open=dAcik.has(d.id),t=d.irsTur||"irsaliye",
    m=d.musteri&&d.musteri!=="Etikete Bakınız",p=d.urun&&d.urun!=="Etikete Bakınız",
    pf=p?String(d.urun).split("\n")[0]:"",bas=m&&p?d.musteri+" — "+pf:m?d.musteri:p?pf:"Etikete bakınız",
    cls={irsaliye:"",diger:"dg",iade:"di"}[t]||"",ic={irsaliye:"📄",diger:"📝",iade:"↩️"}[t]||"📄",sa=dSaat(d.irsaliyeTarihi);
  return `<button type="button" class="dfile ${cls}" data-id="${id}"><span class="dz">${ic}</span><div class="dm"><div class="dn">${esc(bas)}</div><div class="dd">${esc(fmt(d.kg))} kg · ${esc(fmt(d.paket))} adet · ${esc(turAd(d))}${sa?" · "+esc(sa):""}${dPdfM[d.id]?" · 📄✓":""}</div></div><span class="chev">${open?"▲":"▼"}</span></button>${open?dDetay(d):""}`;
}
function dDetay(d){
  if(d.kaynak)return kDetay(d);
  const id=esc(d.id),t=d.irsTur||"irsaliye",ic={irsaliye:"📄",diger:"📝",iade:"↩️"}[t]||"📄",
    m=d.musteri&&d.musteri!=="Etikete Bakınız",p=d.urun&&d.urun!=="Etikete Bakınız",
    tn=t==="iade"?"İade":t==="diger"?"Diğer":"İmzalı irsaliye",FKd=isFormKutu(d);
  return `<div class="ddet">
    ${FKd}
    <div class="grid"><div class="hl"><small>AĞIRLIK</small><b>${esc(fmt(d.kg))} KG</b></div><div class="hl"><small>PAKET / ADET</small><b>${esc(fmt(d.paket))}</b></div></div>
    ${FKd?"":m||p?`<div class="grid" style="margin-top:6px">${m?`<div class="info full"><small>Müşteri</small><b>${esc(d.musteri)}</b></div>`:""}${p?ebatBlok(d.urun):""}</div>`:""}
    ${d.adres?`<div class="addr">📍 <b>Adres:</b> ${esc(d.adres)}</div>`:""}
    ${d.not?`<div class="note">📌 <b>Not:</b> ${esc(d.not)}</div>`:""}
    <div class="who">Sevk tarihi: ${esc(trDate(d.tarih))} · Kaydeden: ${esc(d.ekleyen||"-")}${+d.eklenmeTarihi?" · "+esc(zamanTR(+d.eklenmeTarihi)):""}</div>
    ${d.teslimEden?`<div class="who" style="color:#2563eb;font-weight:700">${d.teslimTur==="elden"?"🤝 Elden teslim — alan":"Teslim eden"}: ${esc(d.teslimEden)}${d.irsaliyeTarihi?" · "+esc(dTam(d.irsaliyeTarihi)):""}</div>`:""}
    ${d.teslimTur==="elden"&&d.irsNot?`<div class="note">📝 ${esc(d.irsNot)}</div>`:""}${window.tDetay?tDetay(d):""}
    <div class="who" style="color:#0f766e;font-weight:700">✅ Onaylayan: ${esc(d.onaylayan||"-")}${d.onayTarihi?" · "+esc(dTam(d.onayTarihi)):""}</div>
    ${isAdmin()?sFyHtml(d):""}
    ${d.fotoTemiz?`<div class="who">🧹 Fotoğraflar temizlendi · ${esc(dTam(d.fotoTemiz))}</div>`:""}
    <div class="who">${dPdfM[d.id]?`📄 PDF indirildi · ${esc(dTam(dPdfM[d.id].z))} · ${esc(dPdfM[d.id].kim||"")}`:"📄 PDF henüz indirilmedi"}</div>
    <div class="acts s">${d.fotoVar?`<button class="btn b6" data-a="dfoto" data-p="foto" data-id="${id}">🏷️ Etiket fotoğrafı</button>`:""}${Array.from({length:+d.fotoSayi||0},(_,i)=>`<button class="btn b6" data-a="dfoto" data-p="fotolar/${i}" data-id="${id}">🏷️ Foto ${i+2}</button>`).join("")}${d.irsVar?`<button class="btn b4" data-a="dfoto" data-p="irsaliye" data-id="${id}">${ic} ${esc(tn)} fotoğrafı</button>`:""}${(Array.isArray(d.irsEk)?d.irsEk:Object.values(d.irsEk||{})).map((m,i)=>`<button class="btn b4" data-a="dfoto" data-p="irsEkler/${i}" data-id="${id}">${{irsaliye:"📄",diger:"📝",iade:"↩️"}[m.tur]||"📄"} ${m.tur==="iade"?"İade":m.tur==="diger"?"Diğer"+(m.not?": "+esc(m.not):""):"İmzalı irsaliye"} fotoğrafı ${i+2}</button>`).join("")}</div>
    ${isAdmin()?`<div class="acts"><button class="btn bgeri" data-a="dgeri" data-id="${id}">↩️ Onayı kaldır</button><button class="btn b5" data-a="dsil" data-id="${id}">🗑️ Sil</button></div>`:""}
  </div>`;
}
function dosListele(){
  const L=dosFiltre(),G=[];
  L.forEach(d=>{const k=dTarih(d)||"-";let g=G[G.length-1];if(!g||g.k!==k){g={k,items:[]};G.push(g)}g.items.push(d)});
  const kgO=a=>a.reduce((s,d)=>s+(d.kaynak?0:(+d.kg||0)),0),tlO=a=>a.reduce((s,d)=>s+(d.kaynak==="tahsilat"?kTut(d):0),0),
    oz=a=>a.length+" dosya"+(kgO(a)||!tlO(a)?" · "+fmt(kgO(a))+" kg":"")+(tlO(a)?" · "+fmt(tlO(a))+" ₺":"");
  $("dSumT").textContent=oz(L);$("dFt").classList.toggle("hide",!isAdmin());
  $("dList").innerHTML=G.length?G.map(g=>`<div class="shd">📅 ${esc(dGun(g.k))} · ${esc(oz(g.items))}</div>`+g.items.map(dSatir).join("")).join(""):'<div class="empty">Dosya bulunamadı.</div>';
  isfSigdir();
}
fbKur("dq",{d1:"dd1",d2:"dd2",sel:["dtp"],fn:()=>dosListele(),nocount:true});
async function dosFoto(id,p){
  const k=id+"/"+p;
  if(!dFoto[k]){
    toast("Fotoğraf yükleniyor...");
    const s=await db.ref("dosyaFoto/"+id+"/"+p).once("value"),v=safeImg(s.val());
    if(!v){toast("Fotoğraf bulunamadı.");return}
    if(Object.keys(dFoto).length>=6)for(const x in dFoto)delete dFoto[x];
    dFoto[k]=v;
  }
  if(window.fvAc)window.fvAc(dFoto[k]);
}
/* v114: Eski dosyaların FOTOĞRAFLARINI siler (önizleme + tam boy); kayıt, kg, müşteri, fiyat, tarih kalır → raporlar bozulmaz */
async function dosFotoTemizle(){
  if(!isAdmin())return;
  const g=prompt("Onaylanma tarihi kaç günden ESKİ dosyaların fotoğrafları silinsin?\n\nKayıtlar (kg, müşteri, fiyat) silinmez, yalnız fotoğraflar silinir. PDF'i indirilmemiş dosya varsa ayrıca uyarılırsınız.","60");
  if(g===null)return;const gun=Math.floor(+g);if(!(gun>=1)){toast("Geçerli bir gün sayısı girin (en az 1).");return}
  const kes=Date.now()-gun*864e5;
  try{
    toast("Taranıyor…");
    const s=await db.ref("dosyalar").orderByChild("onayTarihi").endAt(kes).limitToLast(1000).once("value"),v=s.val()||{};
    const ids=Object.keys(v).filter(k=>{const d=v[k];return !d.fotoTemiz&&(d.fotoVar||d.irsVar||+d.fotoSayi>0||+d.yapFotoSayi>0||(d.irsEk&&Object.keys(d.irsEk).length))});
    if(!ids.length){toast("Temizlenecek fotoğraf yok.");return}
    /* v126: PDF'i indirilmemiş dosya varsa uyar ve seçenek sun */
    let P={};try{P=(await db.ref("dosyaPdf").once("value")).val()||{}}catch(e){}
    const yok=ids.filter(id=>!P[id]),var_=ids.filter(id=>P[id]);
    const sec=await ftSor(ids.length,yok.map(id=>Object.assign({id},v[id])),var_.length,gun);
    if(sec==="pdf"){const n0=await pdfZipIndir(yok.map(id=>Object.assign({id},v[id])));if(n0)toast("✓ "+n0+" dosyanın PDF'i indirildi. ZIP'i bilgisayarınıza kaydettikten sonra «🧹 Foto temizle»yi tekrar çalıştırın.");return}
    if(sec==="indirilen")ids.splice(0,ids.length,...var_);
    else if(sec!=="hepsi")return;
    if(!ids.length){toast("Temizlenecek dosya yok.");return}
    if(!confirm(ids.length+" dosyanın fotoğrafları KALICI silinecek ("+gun+" günden eski).\nKayıtlar kalır, fotoğraflar geri getirilemez.\n\nDevam edilsin mi?"))return;
    let n=0,fk=0;
    for(let i=0;i<ids.length;i+=20){
      const grp=ids.slice(i,i+20),up={};
      const FS=await Promise.all(grp.map(id=>db.ref("dosyaFoto/"+id).once("value").then(x=>x.val())));
      grp.forEach((id,j)=>{
        fotoAnahtarlar(FS[j]).forEach(k=>{up["fotoTam/"+k]=null;fk++});
        up["dosyaFoto/"+id]=null;
        ["fotoVar","irsVar","fotoSayi","yapFotoSayi","irsEk"].forEach(a=>{up["dosyalar/"+id+"/"+a]=null});
        up["dosyalar/"+id+"/fotoTemiz"]=TSV();n++});
      await db.ref().update(up);
      toast("Temizleniyor… "+n+"/"+ids.length)}
    denetimYaz("bakim","Eski dosya fotoğrafları temizlendi",n+" dosya, "+gun+" günden eski","dosyalar","");
    toast("✓ "+n+" dosyanın fotoğrafları silindi");
  }catch(e){toast(errText(e))}}
$("dFt").onclick=dosFotoTemizle;
/* Foto temizle uyarı penceresi (dFtU): sonuç "pdf" | "indirilen" | "hepsi" | null */
function ftSor(top,yok,varN,gun){return new Promise(ok=>{
  if(!yok.length){ok("hepsi");return}
  const d=$("dFtU");
  $("ftuB").textContent="⚠️ "+yok.length+" dosyanın PDF'i hiç indirilmemiş";
  $("ftuM").textContent=gun+" günden eski, fotoğrafı olan "+top+" dosya bulundu. Bunlardan "+yok.length+" tanesinin PDF'i indirilmedi. Fotoğrafları silinirse irsaliye ve etiket fotoğrafları KALICI olarak kaybolur.";
  $("ftuL").innerHTML=yok.slice(0,30).map(x=>'<div class="sub">• '+esc((x.musteri&&x.musteri!=="Etikete Bakınız"?x.musteri:x.cari||String(x.metin||"").slice(0,40)||"Dosya")+" · "+zamanTR(x.onayTarihi))+'</div>').join("")+(yok.length>30?'<div class="sub">… ve '+(yok.length-30)+' dosya daha</div>':"");
  $("ftuI").textContent="🧹 Yalnız PDF'i indirilmiş "+varN+" dosyayı temizle";$("ftuI").classList.toggle("hide",!varN);
  const bit=s=>{d.close();ok(s)};
  $("ftuP").onclick=()=>bit("pdf");$("ftuI").onclick=()=>bit("indirilen");
  $("ftuH").onclick=()=>{if(confirm("PDF'i İNDİRİLMEMİŞ "+yok.length+" dosyanın fotoğrafları da silinecek. Emin misiniz?"))bit("hepsi")};
  $("ftuX").onclick=()=>bit(null);d.onclose=()=>ok(null);
  d.showModal()})}
async function dosyayaTasi(u){
  const L=Object.assign({},u);delete L.id;delete L.foto;delete L.irsaliye;delete L.fotolar;delete L.irsEkler;delete L.geri;
  const EK=irsListe(u).slice(1);
  L.irsEk=EK.length?EK.map(x=>({tur:x.tur,not:x.not||"",ceken:x.ceken||"",tarih:x.tarih||0})):null;
  L.fotoVar=!!safeImg(u.foto);L.irsVar=!!safeImg(u.irsaliye);L.fotoSayi=ekFoto(u).length;
  L.onayTarihi=firebase.database.ServerValue.TIMESTAMP;L.onaylayan=ad();
  const up={["dosyalar/"+u.id]:L,["urunler/"+u.id]:null};
  if(L.fotoVar)up["dosyaFoto/"+u.id+"/foto"]=u.foto;
  if(L.irsVar)up["dosyaFoto/"+u.id+"/irsaliye"]=u.irsaliye;
  if(L.fotoSayi)up["dosyaFoto/"+u.id+"/fotolar"]=ekFoto(u);
  if(EK.length)up["dosyaFoto/"+u.id+"/irsEkler"]=EK.map(x=>x.f);
  await db.ref().update(up);
  if(window.BKL)BKL.yaz("tes","teslimi onayladı",u.isEmriNo,(u.musteri||"-")+" · "+fmt(u.kg)+" kg");
  toast("✓ Onaylandı, Dosyalar bölümüne taşındı");
}
async function dosyaGeri(d){
  const s=await db.ref("dosyaFoto/"+d.id).once("value"),P=s.val()||{},R=Object.assign({},d);
  ["id","onayTarihi","onaylayan","fotoVar","irsVar","fotoSayi","irsEk"].forEach(k=>delete R[k]);
  if(safeImg(P.foto))R.foto=P.foto;if(safeImg(P.irsaliye))R.irsaliye=P.irsaliye;
  {const ek=ekFoto(P);if(ek.length)R.fotolar=ek}
  {const ef=Array.isArray(P.irsEkler)?P.irsEkler:Object.values(P.irsEkler||{}),mt=Array.isArray(d.irsEk)?d.irsEk:Object.values(d.irsEk||{});
    ef.forEach((f,i)=>{if(!safeImg(f))return;const m=mt[i]||{};R.irsEkler=R.irsEkler||{};R.irsEkler[db.ref().push().key]={f:f,tur:m.tur||"irsaliye",not:m.not||"",ceken:m.ceken||"",tarih:m.tarih||0}})}
  await db.ref().update({["urunler/"+d.id]:R,["dosyalar/"+d.id]:null,["dosyaFoto/"+d.id]:null});
  dAcik.delete(d.id);
  toast("Onay kaldırıldı, Sevk Edilenler'e geri alındı");
}
$("dList").onclick=async e=>{
  const b=e.target.closest("button[data-a]");
  if(b){
    const d=dosya.find(x=>x.id===b.dataset.id);if(!d)return;const a=b.dataset.a;
    try{
      if(a==="dfoto")await dosFoto(d.id,b.dataset.p);
      else if(a==="diade"&&isAdmin()&&window.iadeAl)await iadeAl(d);
      else if(a==="dharita")haritaAc(safeUrl(d.haritaUrl||""),d.adres||d.adresAd||"");
      else if(a==="dgeri"&&isAdmin()&&d.kaynak){if(confirm("Bu kayıt Dosyalar'dan çıkarılıp "+(d.kaynak==="talimat"?"Tamamlanan talimatlara":"Alınanlara")+" geri alınsın mı?"))await kayitDosyadanCik(d)}
      else if(a==="dgeri"&&isAdmin()&&confirm("Onay kaldırılsın ve sevk 'Sevk Edilenler' bölümüne geri alınsın mı?"))await dosyaGeri(d);
      else if(a==="dsil"&&isAdmin()&&confirm("Bu dosya kalıcı olarak silinsin mi?"+(d.kismiK?"\nKısmi sevk parçası: iş emri ("+(d.isEmriNo||"")+") silinmez, miktar işe geri eklenir.":d.isEmriId?"\nBağlı iş emri ("+(d.isEmriNo||"")+") de silinecek.":""))){
        await silCop("dosyalar",d.id,(d.musteri||d.cari||"")+" / "+(d.urun||d.metin||"Dosya"),["dosyaFoto/"+d.id,"fiyatlar/sevk/"+d.id]);
        const bn=await bagliIsEmriSil(d.isEmriId,d.id,d);
        dAcik.delete(d.id);toast("Silindi"+(bn?" · iş emri "+bn+" de silindi":""));
      }
    }catch(err){toast(errText(err))}
    return;
  }
  const h=e.target.closest(".dfile");
  if(h){const id=h.dataset.id;if(dAcik.has(id))dAcik.delete(id);else dAcik.add(id);dosListele()}
};
/* Dosyalar → PDF (doğrudan indirilir). Her sevk: 1. sayfa = iş emri formu + ebat tablosu + bilgiler; 2. sayfa = TÜM fotoğraflar (en çok 6/sayfa, fazlası sonraki sayfada) TAM ÇÖZÜNÜRLÜKTE (fotoTam), oranı korunarak, yeniden sıkıştırmasız. Talimat/tahsilat sonda tablo. Fiyat yok. */
var pdfYuk=null;
function pdfHazir(){
  if(window.html2canvas&&window.jspdf)return Promise.resolve();
  if(!pdfYuk){const yukle=u=>new Promise((ok,no)=>{const sc=document.createElement("script");sc.src=u;muhur(sc);sc.onload=ok;sc.onerror=()=>no(new Error("PDF bileşeni yüklenemedi. İnternet bağlantısını kontrol edin."));document.head.appendChild(sc)});
    pdfYuk=Promise.all([yukle("https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"),yukle("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js")]).catch(er=>{pdfYuk=null;throw er})}
  return pdfYuk}
/* Her KAYIT ayrı PDF olur; her TÜR ayrı klasöre konur; hepsi tek .zip olarak iner (v109).
   Klasörler: Üretim iş takip formu&imzalı irsaliye · Tahsilat · Talimat · İade · Diğer. Kaydı olmayan tür için klasör açılmaz.
   Dosya adı: sevk türlerinde «Müşteri - İşin adı - Tarih» (iade/diğerde sonuna (İade)/(Diğer)), tahsilatta «Firma - Tutar TL - Tarih», talimatta «Talimat ilk satırı - Tarih». Aynı ad çıkarsa sonuna (2), (3) eklenir. */
const TUR_KLASOR={ariza:"Arıza ve sorun kayıtları",irsaliye:"Üretim iş takip formu&imzalı irsaliye",tahsilat:"Tahsilat",talimat:"Talimat",iade:"İade",diger:"Diğer"};
/* v252: yedek klasörü = Bölüm / 2026-Aralık / 24.12.2026 (işin TAMAMLANDIĞI gün: imzalı irsaliye, tahsil, talimatın yapıldığı gün). Elle ZIP, GitHub yedeği (.github/pdf-yedek.mjs), ofis PC'si ve Google Drive aynı düzeni kullanır. */
const AY_AD=["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
function pdfKlasor(d){const g=dTarih(d),m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(g||"");return(TUR_KLASOR[turKey(d)]||"Diğer")+"/"+(m?m[1]+"-"+AY_AD[m[2]-1]+"/"+m[3]+"."+m[2]+"."+m[1]:"Tarihsiz/Tarihsiz")}
const dsAd=(s,n)=>String(s==null?"":s).replace(/[\\\/:*?"<>|\u0000-\u001f]+/g," ").replace(/\s+/g," ").trim().slice(0,n||45).trim().replace(/[. ]+$/,"");
function pdfAdi(d){
  const t=turKey(d),tk=dTarih(d),tar=tk?trDate(tk):"tarihsiz";let p;
  if(t==="tahsilat")p=[d.cari||"Firma",fmt(kTut(d))+" TL",tar];
  else if(t==="ariza")p=[d.mad||[d.no,d.mu].filter(Boolean).join(" "),String(d.m||"Arıza").split("\n")[0].slice(0,40),tar]; /* v298: arıza defteri */
  else if(t==="talimat")p=[String(d.metin||"Talimat").split("\n")[0].slice(0,40),tar];
  else{const f=d.isFormu||{},m=d.musteri&&d.musteri!=="Etikete Bakınız"?d.musteri:"Müşteri yok";
    p=[m,f.isAdi||d.urunAd||String(d.urun||"").split("\n")[0]||"İş adı yok",tar]}
  let s=p.map(x=>dsAd(x,45)).filter(Boolean).join(" - ");
  if(t==="iade")s+=" (İade)";if(t==="diger")s+=" (Diğer)";
  return s||"dosya"}
var jzYuk=null;
function zipHazir(){
  if(window.JSZip)return Promise.resolve();
  if(!jzYuk)jzYuk=new Promise((ok,no)=>{const sc=document.createElement("script");sc.src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js";muhur(sc);sc.onload=ok;sc.onerror=()=>{jzYuk=null;no(new Error("ZIP bileşeni yüklenemedi. İnternet bağlantısını kontrol edin."))};document.head.appendChild(sc)});
  return jzYuk}
/* v229: iş takip formu PDF sayfasına tam sığsın: yazılar hücreye (isfFit), form sayfaya */
function pdfSigdir(el){const F=el.querySelector(".isf.dp"),f=F&&F.firstElementChild;if(!f)return;isfFit(f);
  const r=el.getBoundingClientRect(),h=F.getBoundingClientRect(),yer=r.bottom-22-h.top;
  if(h.height>yer){F.style.transformOrigin="top left";F.style.transform="scale("+yer/h.height+")"}}
/* Tek kaydın PDF'i (Blob döner). Sevk türleri: 1. sayfa form + bilgiler, sonra fotoğraf sayfaları (tam çözünürlük, en çok 6/sayfa). Tahsilat/talimat: bilgi sayfası + varsa fotoğraf sayfaları. */
async function pdfKayit(d,kutu){
  const t=turKey(d),D=[],sat=(k,v)=>v?`<tr><th>${k}</th><td>${esc(v)}</td></tr>`:"";
  /* v229: fotoğraflar HER türde (tahsilatta çek/makbuz, talimatta iş fotoğrafı da) tam boy girer */
  let v={};try{v=(await db.ref("dosyaFoto/"+d.id).once("value")).val()||{}}catch(er){}
  const tam=async G=>{const say={},ham=[];
    G.forEach(([x,ad])=>(typeof x==="string"?[x]:Object.values(x||{}).map(y=>typeof y==="string"?y:y&&y.f)).map(safeImg).filter(Boolean).forEach(y=>{say[ad]=(say[ad]||0)+1;ham.push([ad+" "+say[ad],y])}));
    return Promise.all(ham.map(async([ad,x])=>{const m=x.match(/#([A-Za-z0-9_-]{20})$/),th=x.split("#")[0];let full=th;
      if(m&&window.fotoTamGetir){try{full=await window.fotoTamGetir(m[1])||th}catch(er){}}
      return{ad,th,full}}))};
  const pNot=n=>n?`<div class="pdnot">📎 Fotoğraflar sonraki sayfada (${n} adet)</div>`:"";
  if(t==="ariza"){let f=v.fotolar;if(!f)try{f=await ADF.foto(d)}catch(er){}const ph=await tam([[f||[],"Fotoğraf"]]);
    D.push({ph:ph.map(x=>({u:x.full,ad:x.ad})),bas:(d.mad||d.no||"")+" — "+String(d.m||"").slice(0,60),html:ADF.pdf(d,pNot(ph.length))})}
  else if(t==="tahsilat"){
    const ph=await tam([[v.fotolar,"Fotoğraf"],[v.foto,"Fotoğraf"]]);
    D.push({ph:ph.map(x=>({u:x.full,ad:x.ad})),bas:"Tahsilat — "+(d.cari||"-"),html:`<div class="pdfp"><div class="pdtag">${esc(TUR_AD.tahsilat)}</div><div class="pdh">TAHSİLAT — ${esc(d.cari||"-")}</div><table class="pdt">${sat("Tarih",trDate(dTarih(d)))}${sat("Firma / Kişi",d.cari)}${+d.nakit?sat("Nakit",fmt(d.nakit)+" ₺"):""}${+d.cek?sat("Çek",fmt(d.cek)+" ₺"):""}${sat("Toplam",fmt(kTut(d))+" ₺")}${sat("Makbuz no",d.makbuzNo)}${sat("Talep notu",d.not)}${sat("Not",d.alanNot)}${sat("Adres",(d.adresAd?d.adresAd+" · ":"")+(d.adres||""))}${sat("Talep eden",d.talepEden)}${sat("Tahsil eden",d.alan)}${sat("Tahsil zamanı",dTam(d.alinmaZaman))}${sat("Onaylayan",(d.onaylayan||"")+(d.onayTarihi?" · "+dTam(d.onayTarihi):""))}</table>${pNot(ph.length)}</div>`})}
  else if(t==="talimat"){
    const ph=await tam([[v.fotolar,"Fotoğraf"],[v.foto,"Fotoğraf"],[v.yapFoto,"Yapınca çekilen"]]);
    D.push({ph:ph.map(x=>({u:x.full,ad:x.ad})),bas:"Talimat — "+trDate(dTarih(d)),html:`<div class="pdfp"><div class="pdtag">${esc(TUR_AD.talimat)}</div><div class="pdh">TALİMAT — ${esc(trDate(dTarih(d)))}</div><table class="pdt"><tr><th>Talimat</th><td style="white-space:pre-wrap">${esc(d.metin||"")}</td></tr>${sat("Adres",(d.adresAd?d.adresAd+" · ":"")+(d.adres||""))}${sat("Yazan",(d.atayan||"")+(d.zaman?" · "+dTam(d.zaman):""))}${sat("Yapan",(d.yapan||"")+(d.yapilmaZaman?" · "+dTam(d.yapilmaZaman):""))}${sat("Onaylayan",(d.onaylayan||"")+(d.onayTarihi?" · "+dTam(d.onayTarihi):""))}</table>${pNot(ph.length)}</div>`})}
  else{
    const ph=await tam([[v.foto,"Etiket"],[v.fotolar,"Etiket"],[v.irsaliye,"İrsaliye"],[v.irsEkler,"İrsaliye"]]);
    const K=Array.isArray(d.kalem)?d.kalem:Object.values(d.kalem||{}),L2=String(d.urun||"").split("\n");
    const rows=K.length>1?K.map(k=>`<tr><td>${esc(k.ad)}</td><td>${esc(fmt(k.kg))}</td><td>${esc(fmt(k.paket))}</td></tr>`).join(""):`<tr><td>${esc(L2.slice(1).map(x=>x.split(":")[0]).join(", ")||"-")}</td><td>${esc(fmt(d.kg))}</td><td>${esc(fmt(d.paket))}</td></tr>`;
    let frm="";if(d.isFormu){try{frm=`<div class="pdl"><div class="isf dp">${isForm(d.isFormu,false)}</div></div>`}catch(er){}}
    const th=pNot(ph.length);
    D.push({html:`<div class="pdfp"><div class="pdrow">${frm}<div class="pdr"><div class="pdtag">${esc(TUR_AD[t]||"")}</div><div class="pdh">${esc(d.musteri||"-")} — ${esc(d.urunAd||L2[0]||"")}</div>
      <table class="pdt eb"><tr><th>Ebat</th><th>Kg</th><th>Adet / Paket</th></tr>${rows}<tr><td><b>TOPLAM</b></td><td><b>${esc(fmt(d.kg))}</b></td><td><b>${esc(fmt(d.paket))}</b></td></tr></table>
      <table class="pdt">${sat("İş emri",d.isEmriNo)}${sat("Sevk tarihi",trDate(d.tarih))}${sat("Adres",d.adres)}${sat("Not",d.not)}${sat("Kaydeden",d.ekleyen)}${sat("Teslim eden",d.teslimEden)}${sat("Onaylayan",(d.onaylayan||"")+(d.onayTarihi?" · "+dTam(d.onayTarihi):""))}</table>${th}</div></div></div>`,
      ph:ph.map(x=>({u:x.full,ad:x.ad})),bas:(d.musteri||"-")+" — "+(d.urunAd||L2[0]||"")+({iade:" (İade)",diger:" (Diğer)"}[t]||"")})}
  const pdf=new window.jspdf.jsPDF({orientation:"landscape",unit:"mm",format:"a4",compress:true}),MM=297/1100;
  const resim=u=>new Promise(ok=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>ok(null);im.src=u});
  /* JPEG/PNG olduğu gibi gömülür (yeniden sıkıştırma YOK); başka biçim (webp vb.) %95 JPEG'e çevrilir */
  const gom=(u,im)=>{const m=/^data:image\/(jpeg|jpg|png)/i.exec(u);if(m)return{d:u,f:m[1].toLowerCase()==="png"?"PNG":"JPEG"};
    const c=document.createElement("canvas");c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0);return{d:c.toDataURL("image/jpeg",.95),f:"JPEG"}};
  const boya=async h=>{const tt=document.createElement("div");tt.innerHTML=h;const el=tt.firstElementChild;kutu.innerHTML="";kutu.appendChild(el);pdfSigdir(el);
    const c=await html2canvas(el,{scale:3,backgroundColor:"#fff",logging:false});
    const pr=el.getBoundingClientRect(),th=[...el.querySelectorAll(".pdim")].map(x=>{const r=x.getBoundingClientRect();return{x:(r.left-pr.left)*MM,y:(r.top-pr.top)*MM,w:r.width*MM,h:r.height*MM}});
    return{c,th}};
  const duzen=(IM)=>{const n=IM.length,W=1056,H=640,G=12,LB=20;let best=null;
    for(let c=1;c<=n;c++){const rw=Math.ceil(n/c),cw=(W-(c-1)*G)/c,ch=(H-(rw-1)*G)/rw-LB;let sc=0;
      IM.forEach(im=>{const k=Math.min(cw/im.naturalWidth,ch/im.naturalHeight);sc+=k*k*im.naturalWidth*im.naturalHeight});
      if(!best||sc>best.sc)best={sc,c,rw,cw,ch}}
    return best};
  for(let i=0;i<D.length;i++){
    if(i)pdf.addPage();const g=D[i];
    const r=await boya(g.html);
    pdf.addImage(r.c.toDataURL("image/jpeg",.95),"JPEG",0,0,297,210);
    const P=g.ph||[];
    for(let o=0;o<P.length;o+=6){
      const grp=P.slice(o,o+6),IM=await Promise.all(grp.map(p=>resim(p.u))),ok=grp.map((p,k)=>({p,im:IM[k]})).filter(x=>x.im);
      if(!ok.length)continue;
      const L=duzen(ok.map(x=>x.im)),cells=ok.map((x,k)=>{const cx=k%L.c,ry=Math.floor(k/L.c);
        return`<div style="position:absolute;left:${cx*(L.cw+12)}px;top:${ry*(L.ch+20+12)}px;width:${L.cw}px;height:${L.ch+20}px"><div class="pdim" style="width:${L.cw}px;height:${L.ch}px"></div><div class="pdcap">${esc(x.p.ad)}</div></div>`}).join("");
      const rr=await boya(`<div class="pdfp"><div class="pdh">${esc(g.bas)} — Fotoğraflar${P.length>6?" ("+(Math.floor(o/6)+1)+"/"+Math.ceil(P.length/6)+")":""}</div><div style="position:relative;height:640px">${cells}</div></div>`);
      pdf.addPage();pdf.addImage(rr.c.toDataURL("image/jpeg",.95),"JPEG",0,0,297,210);
      ok.forEach((x,k)=>{const tt=rr.th[k];if(!tt)return;
        const gm=gom(x.p.u,x.im),sc=Math.min(tt.w/x.im.naturalWidth,tt.h/x.im.naturalHeight),w=x.im.naturalWidth*sc,h=x.im.naturalHeight*sc;
        pdf.addImage(gm.d,gm.f,tt.x+(tt.w-w)/2,tt.y+(tt.h-h)/2,w,h)})}}
  return pdf.output("blob")}
$("dPdf").onclick=()=>{const L=dosFiltre();if(!L.length){toast("PDF için dosya yok.");return}return pdfZipIndir(L)};
/* v126: verilen dosyaları PDF'leyip ZIP indirir; başarıyla PDF'lenenler dosyaPdf/{id}'ye «indirildi» olarak yazılır */
async function pdfZipIndir(L){
  const MAX=100,btn=$("dPdf"),kutu=document.createElement("div");btn.disabled=true;const tamam=[];
  let K=[];TUR_SIRA.concat("ariza").forEach(t=>L.filter(d=>turKey(d)===t).forEach(d=>K.push(d)));
  try{
    if(K.length>MAX){K=K.slice(0,MAX);toast("İlk "+MAX+" kayıt alınıyor. Hepsini almak için tarih aralığını daraltın.");await new Promise(r=>setTimeout(r,2500))}
    await pdfHazir();await zipHazir();
    kutu.className="pdfk";document.body.appendChild(kutu);
    const zip=new window.JSZip(),kul={};let n=0,hata=0;
    for(let i=0;i<K.length;i++){
      const d=K[i],t=turKey(d);
      toast("PDF hazırlanıyor… "+(i+1)+" / "+K.length+" · "+(TUR_AD[t]||""));
      try{
        const blob=await pdfKayit(d,kutu),ad=pdfAdi(d),kl=pdfKlasor(d);let x=ad,s=2;
        while(kul[kl+"|"+x.toLowerCase()]){x=ad+" ("+s+")";s++}
        kul[kl+"|"+x.toLowerCase()]=1;
        zip.file(kl+"/"+x+".pdf",blob,{compression:"STORE"});n++;tamam.push(d.id);
      }catch(er){hata++}
    }
    if(!n){toast("PDF hazırlanamadı");return}
    toast("ZIP hazırlanıyor…");
    const zb=await zip.generateAsync({type:"blob",compression:"STORE"});
    const a=document.createElement("a");a.href=URL.createObjectURL(zb);a.download="dosyalar_"+bkTarih()+".zip";document.body.appendChild(a);a.click();
    setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},60000);
    toast("✓ "+n+" PDF zip içinde indirildi"+(hata?" ("+hata+" kayıt hazırlanamadı)":""));
    {const up={},TSn=firebase.database.ServerValue.TIMESTAMP;tamam.forEach(id=>{up["dosyaPdf/"+id]={z:TSn,kim:kisalt((rec&&rec.ad)||"?",100),uid:user.uid}});
     if(tamam.length)db.ref().update(up).catch(()=>{})}
    return tamam.length
  }catch(er){toast("PDF hazırlanamadı: "+errText(er));return 0}
  finally{kutu.remove();btn.disabled=false}
}
/* Dosyalar → Excel (.xlsx), ExcelJS ile: HER TÜR AYRI SAYFA (Üretim Formu&İmzalı İrsaliye, Tahsilat, Talimat, İade, Diğer). Sevk türlerinde her ebat ayrı satır,
   resimler tam kalitede gerçek resim nesnesi olarak aynı kaydın satırında yan yana (Excel'de büyütülebilir/kaydedilebilir). */
var exYuk=null;
function exceljsHazir(){if(window.ExcelJS)return Promise.resolve();
  if(!exYuk)exYuk=new Promise((ok,no)=>{const sc=document.createElement("script");sc.src="https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js";muhur(sc);sc.onload=ok;sc.onerror=()=>{exYuk=null;no(new Error("Excel bileşeni yüklenemedi. İnternet bağlantısını kontrol edin."))};document.head.appendChild(sc)});
  return exYuk}
$("dCsv").onclick=async()=>{
  try{toast("Excel hazırlanıyor…");await exceljsHazir()}catch(er){toast(errText(er));return}
  try{
  const adm=isAdmin(),tx=v=>String(v==null?"":v).replace(/\s*\n\s*/g," / ").trim(),tpf=$("dtp").value,L=dosFiltre();
  if(!L.length){toast("Aktarılacak dosya yok.");return}
  const G={};TUR_SIRA.forEach(t=>G[t]=[]);L.forEach(d=>{const k=turKey(d);if(G[k])G[k].push(d)});
  /* fotoğraflar: sevk kayıtları (üretim formu&irsaliye, iade, diğer) — en çok 60 kayıt */
  const SM=60,SV=[].concat(G.irsaliye,G.iade,G.diger),SS=SV.slice(0,SM),FS={};
  if(SV.length>SM)toast("Fotoğraflar için ilk "+SM+" kayıt alınıyor (tarih aralığını daraltabilirsiniz).");
  for(let i=0;i<SS.length;i+=4){toast("Fotoğraflar alınıyor… "+Math.min(i+4,SS.length)+" / "+SS.length);
    await Promise.all(SS.slice(i,i+4).map(async d=>{
    let v={};try{v=(await db.ref("dosyaFoto/"+d.id).once("value")).val()||{}}catch(er){}
    const ham=[];
    [v.foto].concat(Object.values(v.fotolar||{})).map(safeImg).filter(Boolean).forEach((x,n)=>ham.push(["Etiket "+(n+1),x]));
    [v.irsaliye].concat(Object.values(v.irsEkler||{}).map(x=>typeof x==="string"?x:x&&x.f)).map(safeImg).filter(Boolean).forEach((x,n)=>ham.push(["İrsaliye "+(n+1),x]));
    FS[d.id]=await Promise.all(ham.map(async([ad,x])=>{const m=x.match(/#([A-Za-z0-9_-]{20})$/),th=x.split("#")[0];let full=th;
      if(m&&window.fotoTamGetir){try{full=await window.fotoTamGetir(m[1])||th}catch(er){}}
      return{ad,full}}))}))}
  const resim=u=>new Promise(ok=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>ok(null);im.src=u});
  /* JPEG/PNG olduğu gibi (kalite kaybı YOK); başka biçim %95 JPEG'e çevrilir */
  const gom=(u,im)=>{const m=/^data:image\/(jpeg|jpg|png)/i.exec(u);if(m)return{d:u,e:m[1].toLowerCase()==="png"?"png":"jpeg"};
    const c=document.createElement("canvas");c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0);return{d:c.toDataURL("image/jpeg",.95),e:"jpeg"}};
  const CW=24,CPX=173,RH=120,RPX=160,BW=165,BH=136,GRI={type:"pattern",pattern:"solid",fgColor:{argb:"FFE5E7EB"}};
  const wb=new ExcelJS.Workbook();
  const bicim=(ws,H,W,nSon,topIdx)=>{ /* başlık stili, filtre, toplam satırı */
    ws.columns=W.map(w=>({width:w}));
    const h=ws.getRow(1);h.values=H;h.font={bold:true};h.alignment={vertical:"middle",wrapText:true};h.eachCell(c=>{c.fill=GRI;c.border={bottom:{style:"thin"}}});
    ws.views=[{state:"frozen",ySplit:1}];ws.autoFilter={from:{row:1,column:1},to:{row:1,column:H.length}}};
  const topSatir=(ws,n,deg)=>{ws.addRow([]);const r=ws.addRow(Array(n).fill(""));Object.keys(deg).forEach(k=>r.getCell(+k+1).value=deg[k]);r.font={bold:true}};
  /* --- sevk kayıtları: Üretim iş takip formu&imzalı irsaliye / İade / Diğer (resimler aynı satırda) --- */
  const sevkSayfa=async t=>{
    const ws=wb.addWorksheet(TUR_SAYFA[t]),Z=G[t],mx=Math.max(0,...Z.map(d=>(FS[d.id]||[]).length)),ac=t==="diger";
    const baz=["Tarih"].concat(ac?["Açıklama"]:[],["Müşteri / Firma","İş emri","Ürün","Ebat","Kg","Adet / Paket"]),nb=baz.length;
    const H=baz.concat(Array.from({length:mx},(_,i)=>"Foto "+(i+1)),["Adres","Not","Kaydeden","Teslim eden","Onaylayan","Onay tarihi"],adm?["Fiyat (₺)","Esas","KDV %","Tutar (₺)","KDV (₺)","Toplam (₺)"]:[]);
    const W=[12].concat(ac?[26]:[],[30,11,34,26,10,12],Array(mx).fill(CW),[30,30,18,18,18,17],adm?[12,10,8,12,12,12]:[]);
    bicim(ws,H,W);
    let tk=0,tp=0;
    for(let z=0;z<Z.length;z++){const d=Z[z];
      toast("Excel hazırlanıyor… "+TUR_AD[t]+" "+(z+1)+" / "+Z.length);
      const K=Array.isArray(d.kalem)?d.kalem:Object.values(d.kalem||{}),L2=String(d.urun||"").split("\n"),ad=tx(d.urunAd||L2[0]),ph=FS[d.id]||[],bos=Array(mx).fill("");
      const ortak=[trDate(dTarih(d))].concat(ac?[tx(d.irsNot)]:[],[tx(d.musteri),tx(d.isEmriNo),ad]);
      const son=[tx(d.adres),tx(d.not),tx(d.ekleyen),tx(d.teslimEden),tx(d.onaylayan),dTam(d.onayTarihi)],fy=adm?sFyRaw(d):[],bs=Array(son.length).fill(""),bf=adm?Array(6).fill(""):[];
      const satirlar=K.length>1?K.map((k,i)=>{const kg=+k.kg||0,pk=+k.paket||0;tk+=kg;tp+=pk;return ortak.concat([tx(k.ad),kg,pk],bos,i?bs:son,i?bf:fy)})
        :[(()=>{const kg=+d.kg||0,pk=+d.paket||0;tk+=kg;tp+=pk;return ortak.concat([tx(L2.slice(1).map(x=>x.split(":")[0]).join(", ")),kg,pk],bos,son,fy)})()];
      let ilk=null;satirlar.forEach((r,i)=>{const row=ws.addRow(r);if(!i)ilk=row});
      if(ph.length){ilk.height=RH;ilk.alignment={vertical:"middle",wrapText:true};
        for(let k=0;k<ph.length;k++){
          const c=ilk.getCell(nb+k+1);c.value=ph[k].ad;c.alignment={vertical:"bottom",horizontal:"center"};c.font={size:9,bold:true};
          const im=await resim(ph[k].full);if(!im)continue;
          const g=gom(ph[k].full,im),sc=Math.min(BW/im.naturalWidth,BH/im.naturalHeight),w=im.naturalWidth*sc,h=im.naturalHeight*sc;
          const id=wb.addImage({base64:g.d,extension:g.e});
          ws.addImage(id,{tl:{col:nb+k+(CPX-w)/2/CPX,row:ilk.number-1+4/RPX},ext:{width:w,height:h},editAs:"oneCell"})}}}
    topSatir(ws,H.length,{0:"TOPLAM",[nb-2]:tk,[nb-1]:tp})};
  const tahsilatSayfa=()=>{const ws=wb.addWorksheet(TUR_SAYFA.tahsilat),Z=G.tahsilat,H=["Tarih","Firma / Cari","Tutar (₺)","Not","Kaydeden","Alan","Onaylayan","Onay tarihi"];
    bicim(ws,H,[12,30,14,40,18,18,18,17]);let tt=0;
    Z.forEach(d=>{const t=kTut(d);tt+=t;ws.addRow([trDate(dTarih(d)),tx(d.cari),t,tx([d.not,d.alanNot,d.makbuzNo?"Makbuz "+d.makbuzNo:""].filter(Boolean).join(" | ")),tx(d.atayan||d.talepEden),tx(d.yapan||d.alan),tx(d.onaylayan),dTam(d.onayTarihi)])});
    topSatir(ws,H.length,{0:"TOPLAM",2:tt})};
  const talimatSayfa=()=>{const ws=wb.addWorksheet(TUR_SAYFA.talimat),Z=G.talimat,H=["Tarih","Talimat","Yazan","Yapan","Onaylayan","Onay tarihi"];
    bicim(ws,H,[12,60,18,18,18,17]);
    Z.forEach(d=>ws.addRow([trDate(dTarih(d)),tx(d.metin),tx(d.atayan||d.talepEden),tx(d.yapan||d.alan),tx(d.onaylayan),dTam(d.onayTarihi)]))};
  /* SAYFA SIRASI: Üretim formu&İmzalı İrsaliye → Tahsilat → Talimat → İade → Diğer (tür süzgeci seçiliyse yalnız o) */
  for(const t of TUR_SIRA){if(tpf&&tpf!==t)continue;
    if(t==="tahsilat")tahsilatSayfa();else if(t==="talimat")talimatSayfa();else await sevkSayfa(t)}
  const buf=await wb.xlsx.writeBuffer();
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([buf],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}));a.download="dosyalar_"+bkTarih()+".xlsx";document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},5000);
  toast("✓ Excel dosyası indirildi");
  }catch(er){toast("Excel hazırlanamadı: "+errText(er))}
};
const sFyRaw=u=>{const f=(fyat.sevk||{})[u.id];if(!f)return Array(6).fill("");const v=sevkTop(u);return[+f.tutar||0,String(f.esas||""),+v.r||0,+v.h||0,+v.k||0,+v.t||0]};


/* ================= İŞ EMİRLERİ (üretim takip formu) ================= */
var iRef=null,isE=[],iTab="acik",uTab="ekstruder",iEdit=null;
const URA=["ekstruder","baski","kesim","depo","bitti"]; /* Üretim bölümünde görünen aşamalar. v294: İş emirleri bölümünde bütün açık işler; etiket ayrı bölüm (etiketbol.js) */
const ISA=["etiket","ekstruder","baski","kesim","depo"];
/* v249: resimli soru açıkken işi başkası ilerletmiş olabilir → «Evet»ten sonra bir kez daha bakılır */
const sorSon=e=>{const y=isBulId(e.id);if(y&&y.asama===e.asama)return true;toast("Bu iş az önce başka biri tarafından değiştirildi. Listeye yeniden bakın.");return false};
const AS=[["etiket","🏷️ ETİKET"],["ekstruder","🏭 EKSTRUDER"],["baski","🖨️ BASKI"],["kesim","✂️ KESİM"],["depo","📦 DEPO"],["bitti","✅ BİTEN"]],ASL=Object.fromEntries(AS);
/* v294: «etiket» artık aşama değil; yalnız eski sürümün açtığı kayıtta görünür ve ekstrudere gider */
const asOrd=e=>{const a=e&&e.asama==="etiket"?["etiket","ekstruder"]:["ekstruder"];if(e&&e.baskiVar)a.push("baski");if(!(e&&e.kesimYok))a.push("kesim");a.push("depo","bitti");return a}; /* v199: kesimYok → kesim aşaması atlanır */
const bugun=()=>trIso(Date.now());
const icols=e=>Object.values(e.siparis||{}).filter(c=>c&&!c._bos); /* v164: _bos = kg/en'i olmayan, yalnız not vb. yazılmış sütun (yalnız formda görünür) */
/* v300 (sahip, 30.12.2026): sipariş miktarı normalde KG; istenirse ADET ya da KOLİ. Sütunda: br "adet"|"koli", mik: miktar, tkg: elle yazılan yaklaşık kg (yalnız plan ve toplamlarda), kg: 0.
   cMik: ekrana yazılan miktar · eMik: işin toplamı · cKg: plan / iş yükü toplamı. Depoya giren kg ile karşılaştırmalar yalnız gerçek c.kg ile yapılır (teslim.js sipKg). */
const MBR={adet:"adet",koli:"koli"},cKg=c=>+(c&&c.kg)||+(c&&c.tkg)||0;
const cMik=(c,yk)=>!c?"":MBR[c.br]?[+c.mik>0?fmt(c.mik)+" "+MBR[c.br]:"",+c.tkg>0&&!yk?"(≈ "+fmt(c.tkg)+" kg)":""].filter(Boolean).join(" "):+c.kg>0?fmt(c.kg)+" kg":"";
const eMik=(e,yk)=>{const G={},r=x=>Math.round(x*1000)/1000;let kg=0,tk=0;icols(e).forEach(c=>{if(MBR[c.br]){G[c.br]=(G[c.br]||0)+(+c.mik||0);tk+=+c.tkg||0}else kg+=+c.kg||0});
  return[kg?fmt(r(kg))+" kg":"",...Object.keys(G).filter(b=>G[b]).map(b=>fmt(r(G[b]))+" "+MBR[b])].filter(Boolean).join(" + ")+(tk&&!yk?" (≈ "+fmt(r(tk))+" kg)":"")};
const isBr=e=>{const c=icols(e||{}).find(c=>MBR[c.br]);return c?c.br:"kg"};
const icolsTum=e=>Object.values(e.siparis||{}).filter(Boolean);
/* ---- Hareket geçmişi: isHareket/<isEmriId>/<pushId> (sadece eklenir, değiştirilemez) ---- */
const HT={sira:"⬆️ Sırasını değiştirdi",birlikte:"⏩ Makinedeki işle birlikte başlattı",isBas:"▶ Başladı",isAra:"⏸ Ara verdi",olustur:"🆕 Oluşturdu",ileri:"✅ İlerletti",geri:"↩️ Geri aldı",etiketsiz:"⚠️ Etiketsiz ilerletti",etiket:"🏷️ Etiket bastı",etiketok:"🏷️ Etiketi yapıldı dedi",etiketyok:"↩ Etiketi yapılmadı dedi",duzenle:"✏️ Düzenledi",aktar:"📦 Hazır ürünlere aktardı",kismi:"📦 Kısmi sevk: çıkan kısmı sevkiyata verdi (iş açık)",kismigeri:"↩️ Kısmi sevki iptal etti",elden:"🤝 Elden teslim: sevkiyatsız Dosyalar'a aldı",tasi:"⤴ Aşamaya taşıdı (toplu)",gonder:"⤴ Başka aşamaya gönderdi",iptal:"❌ İptal etti (müşteri vazgeçti)",iptalgeri:"↩ İptali kaldırdı",depoduz:"✏️ Depo girişini düzeltti",fason:"🏭 Fasona gönderdi",fasondan:"📥 Fasondan geldi",odeme:"💰 Ödeme bekleniyor işaretledi",odemealdi:"✅ Ödeme alındı dedi",stok:"📥 Stoğa ekledi (müşterisi STOK)",stokgeri:"↩️ Stok girişini geri aldı",iptalist:"❌ İptal bildirdi (onay bekliyor)",iptalred:"✅ İptali reddetti, iş sürüyor",devral:"🙋 Vardiyada devraldı",devralx:"↩️ Devralmayı geri aldı",acil:"🔴 «Önce bu» dedi",acilx:"⚪ «Önce bu» kaldırıldı",termin:"📅 Teslim tarihini değiştirdi",vazgec:"↩️ Yanlış basmayı geri aldı",kapali:"⏸ Vardiya değişiminde makine kapalıydı, beklemeye alındı",erken:"⏩ Önceki bölüm bitmeden başladı",sorun:"⚠️ Üründe sorun bildirdi",sorunok:"✅ Sorun çözüldü"};
/* v179: «Başka aşamaya gönder» hedefleri. İş düzenleme yetkisi olan (yönetici/depo/muhasebe): bitti hariç her aşama.
   Operatör: kendi aşamasından ileriye (depoya kadar) — kurallar da yalnız bunlara izin verir. */
function gonderHedef(e){if(!e||e.asama==="bitti"||e.aktarildi)return[];
  if(islemYap("isDuzenle"))return["ekstruder","baski","kesim","depo"].filter(k=>k!==e.asama);
  if(!asamaYap(e.asama)||!["ekstruder","baski"].includes(e.asama))return[];const o=asOrd(e);return o.slice(o.indexOf(e.asama)+1,o.indexOf("depo")+1)}
function gonderBtn(e){return gonderHedef(e).length?`<button type="button" class="btn b6" style="grid-column:span 2" data-a="gonder" data-id="${esc(e.id)}">⤴ Başka aşamaya gönder…</button>`:""}
function gonderSec(e){return new Promise(res=>{let d=$("gnDlg");if(!d){d=document.createElement("dialog");d.id="gnDlg";d.style.cssText="width:92vw;max-width:420px;border:0;border-radius:14px;padding:14px;margin:auto;inset:0";document.body.appendChild(d)}
  const H=gonderHedef(e),o=asOrd(e),ci=o.indexOf(e.asama);
  d.innerHTML=`<h3 style="margin:0 0 4px">⤴ ${esc(e.no)} nereye gönderilsin?</h3><div style="color:#64748b;font-size:14px;margin-bottom:10px">${esc(e.musteri||"-")} · şu an <b>${esc(ASL[e.asama]||e.asama)}</b></div>`
    +H.map(k=>{const j=["etiket","ekstruder","baski","kesim","depo"].indexOf(k),geri=j<["etiket","ekstruder","baski","kesim","depo"].indexOf(e.asama);return `<button type="button" class="btn ${geri?"b2":"b3"}" style="width:100%;margin:0 0 8px;padding:13px;font-size:17px" data-k="${k}">${geri?"↩ ":"→ "}${esc(ASL[k]||k)}${k==="baski"&&!e.baskiVar?" <small>(baskı eklenir)</small>":""}</button>`}).join("")
    +`<button type="button" class="btn b6" style="width:100%" data-k="">Vazgeç</button>`;
  d.onclick=ev=>{const b=ev.target.closest("[data-k]");if(!b&&ev.target!==d)return;d.close();res(b?b.dataset.k||null:null)};
  d.oncancel=()=>res(null);d.showModal()})}
function hrkObj(o){return Object.assign({kim:ad(),uid:user.uid,zaman:firebase.database.ServerValue.TIMESTAMP},o)}
/* v243: aşamaya GİRİŞ zamanı (asamaT). Eskiden log'dan bulunuyordu; «⤴ gönder / taşı» log yazmadığı için kartta «14 gündür bekliyor» gibi yanlış gün çıkıyordu */
/* v266: FABRİKA PAZARTESİ 08:00 – CUMARTESİ 08:00 KESİNTİSİZ ÇALIŞIR (sahibi, 25.12.2026). Bekleme ve çalışma süreleri kapalı 48 saati (Cmt 08:00 – Pzt 08:00) saymaz.
   calisMs(a, b=şimdi, mesai): a–b arasındaki çalışma süresi (ms). mesai=1: iş kapalı saatte BAŞLATILMIŞSA (hafta sonu mesaisi) o hafta sonu düşülmez. Termin tarihleri takvim günüdür. */
function calisMs(a,b,mesai){a=+a||0;b=b==null?Date.now():+b;if(!a||b<=a)return 0;const H=7*864e5,K=48*36e5,R=Date.parse("2026-01-03T08:00:00+03:00");let t=b-a;
  for(let k=Math.floor((a-R)/H);R+k*H<b;k++){const s=R+k*H,e=s+K;if(e<=a||mesai&&a>=s)continue;t-=Math.min(b,e)-Math.max(a,s)}return Math.max(0,t)}
window.calisMs=calisMs;
const asGir=e=>+e.asamaT||Math.max(+e.eklenmeTarihi||0,...Object.entries(e.log||{}).filter(([k])=>k!=="etiket"||!e.etiketYapildi).map(([,v])=>+(v&&v.zaman)||0)),bekGun=e=>{const g=asGir(e);return g?Math.floor(calisMs(g)/864e5):null};
function hrkEk(up,id,o){const yk="isEmirleri/"+id;if(o.kime&&o.kime!==o.kimden&&yk+"/asama" in up&&!(yk in up))up[yk+"/asamaT"]=firebase.database.ServerValue.TIMESTAMP;up["isHareket/"+id+"/"+db.ref("isHareket/"+id).push().key]=hrkObj(o);if(window.bilHrk)window.bilHrk(up,id,o);return up} /* v122: bildirim, kayıt başarıyla yazılınca gider (bildirim.js) */
function hrkYaz(id,o){return db.ref("isHareket/"+id).push().set(hrkObj(o))}
var isKilit=new Set(),iLimit=300,iSon={},iAkt={},iAktRef=[];
/* v238: İŞ EMRİ FİYATI AYRI YERDE — isFiyat/{iş id} {fiyat, fiyatS, kdvDahil, paraBirimi}. Yalnız «fiyat» yetkisi olan okur/yazar (rules.json);
   operatörün telefonuna fiyat hiç inmez. Ekranlar eskisi gibi e.fiyat okur: fiyEk() yetkili kişide fiyatı kayda ekler, yetkisizde eski kalıntıyı da siler.
   Eski sürümün isEmirleri'ne yazdığı fiyat varsa o geçerlidir; gece yönetim işi (fiyat-tasi) isFiyat'a taşır. */
const FIY=["fiyat","fiyatS","kdvDahil","paraBirimi"];
var iFiy={},iFiyOk=false,iFiyRef=null;
const fiyVar=o=>!!o&&(+o.fiyat>0||!!(o.fiyatS&&Object.keys(o.fiyatS).length));
function fiyEk(id,o){const x=Object.assign({},o);FIY.forEach(k=>{delete x[k]});if(!islemYap("fiyat"))return x;
  const p=fiyVar(o)?o:iFiy[id]||{};FIY.forEach(k=>{if(p[k]!=null)x[k]=p[k]});return x}
function fiyKapat(){if(iFiyRef){iFiyRef.off();iFiyRef=null}iFiy={};iFiyOk=false}
function fiyYukle(){fiyKapat();if(!islemYap("fiyat"))return;iFiyRef=db.ref("isFiyat");
  iFiyRef.on("value",s=>{iFiy=s.val()||{};iFiyOk=true;isBirles()},e=>toast("İş emri fiyatları okunamadı: "+errText(e)))}
/* iş emri çöp kutusuna giderken yanında gidecek kayıtlar */
const isEkler=id=>(isAdmin()?["isHareket/"+id,"etiketGecmis/"+id]:[]).concat(islemYap("fiyat")?["isFiyat/"+id]:[]);
function isKapat(){fiyKapat();if(iRef){iRef.off();iRef=null}iAktRef.forEach(r=>r.off());iAktRef=[];iAkt={}}
/* Son iLimit kayıt + üretimdeki (bitmemiş) TÜM iş emirleri birleştirilir: eski ama hâlâ üretimde olan iş listeden kaybolmaz */
function isBirles(){const m={};Object.keys(iAkt).forEach(s=>Object.assign(m,iAkt[s]));Object.assign(m,iSon);
  isE=Object.keys(m).map(k=>Object.assign({id:k},fiyEk(k,m[k]))).sort((a,b)=>(b.eklenmeTarihi||0)-(a.eklenmeTarihi||0));isListele();izTaze();if(window.PLN)PLN.tazele()}
function isYukle(){isKapat();fiyYukle();iRef=db.ref("isEmirleri").orderByChild("eklenmeTarihi").limitToLast(iLimit);
  iRef.on("value",s=>{iSon=s.val()||{};isBirles()},
  e=>toast("İş emirleri okunamadı: "+errText(e)+" (Firebase kurallarını güncellediniz mi?)"));
  iAktRef=["etiket","ekstruder","baski","kesim","depo"].map(st=>{const r=db.ref("isEmirleri").orderByChild("asama").equalTo(st);
    r.on("value",s=>{iAkt[st]=s.val()||{};isBirles()},()=>{});return r})}
fbKur("iq",{fn:()=>isListele(),etiket:"sipariş tarihi"});
fbKur("uq",{fn:()=>isListele(),etiket:"sipariş tarihi"});
$("iTabs").onclick=e=>{const b=e.target.closest("button[data-t]");if(b){iTab=b.dataset.t;isListele()}};
$("uTabs").onclick=e=>{const b=e.target.closest("button[data-t]");if(b){uTab=b.dataset.t;isListele()}};
function isListele(){
  if(panel==="etiket"){if(window.ETB)ETB.ciz();return}
  const u=panel==="uretim";if(!u&&panel!=="is")return;
  const q=u?"uq":"iq",st=fbDurum(q),ST=u?URA:ISA;
  const AG=u?AS.filter(([k])=>ST.includes(k)&&asamaGor(k)):[["acik","📋 AÇIK İŞ EMİRLERİ"]],EG=isE.filter(e=>ST.includes(e.asama)&&asamaGor(e.asama));
  let T=u?uTab:iTab;if(!AG.some(([k])=>k===T)&&AG.length)T=AG[0][0];if(u)uTab=T;else iTab=T;
  if(u&&yRol()&&yRol().goster&&!isAdmin())$("mt").textContent=yRol().goster.map(k=>ASL[k]).join(" + ");
  $(u?"uTabs":"iTabs").innerHTML=AG.map(([k,l])=>{const n=(k==="acik"?EG:isE.filter(e=>e.asama===k)).filter(e=>!e.aktarildi).length;return `<button data-t="${k}" style="font-size:12px" class="${k===T?"on":""}">${l.replace(/^(\S+) /,'<i class="em">$1 </i>')}${k!=="bitti"&&n?" ("+n+")":""}</button>`}).join("");
  /* İş emirleri bölümünde arama açıkken tüm aşamalar taranır; Üretim'de sadece üretim aşamaları */
  const EA=st.aktif&&!u?isE.filter(e=>asamaGor(e.asama)):EG;
  const L=st.aktif?EA.filter(e=>fbEsles(st,[e.no,e.spNo,e.musteri,e.stok,e.isAdi,e.fx,e.formul,e.urunAdi,e.renk,e.notU,e.notB,...icols(e).flatMap(c=>[c.notU,c.notB,c.urunAdi]),e.ekleyen,ASL[e.asama]],e.spTarih||e.eklenmeTarihi)):EG.filter(e=>(!u||e.asama===T)&&!e.aktarildi);
  fbSay(q,L.length,EA.length,"iş emri");
  const rk=x=>{const g=terminGun(x);return g!==null&&g>0?g:-1};L.sort(isYeniSira);if(u&&window.makSirala&&!st.aktif){const s=makSirala(L,T).slice();L.length=0;s.forEach(x=>L.push(x))}else if(u&&window.calUst){const s=calUst(L.slice());L.length=0;s.forEach(x=>L.push(x))}else if(!st.aktif&&window.ONC){const s=ONC.sirala(L.slice());L.length=0;s.forEach(x=>L.push(x))} /* v205: seçili makinenin işleri üstte */ /* v180: en son açılan en üstte (gecikenler ayrıca üstteki kırmızı kutuda) */
  const GE=isE.filter(x=>ST.includes(x.asama)&&asamaGor(x.asama)&&rk(x)>0&&(!opRol()||asamaYap(x.asama))).sort((x,y)=>rk(y)-rk(x));
  const gb=GE.length?'<div class="note" style="background:#fee2e2;border-color:#e71d36;color:#991b1b;margin:0 0 8px"><b>⏰ '+GE.length+' geciken iş</b>'+GE.slice(0,6).map(x=>'<div style="font-size:14px">'+esc(x.no)+' · '+esc(x.musteri||"-")+' · <b>'+rk(x)+' gün</b> · '+esc(ASL[x.asama]||x.asama)+'</div>').join("")+(GE.length>6?'<div style="font-size:13px">… ve '+(GE.length-6)+' tane daha</div>':"")+'</div>':"";
  $(u?"uList":"iList").innerHTML=gb+(u&&window.makBar&&!st.aktif?makBar(T):"")+(window.tBar&&u&&!st.aktif?tBar(T):"")+(st.aktif?'<div class="mut" style="font-size:13px;margin:0 0 6px">🔎 Arama/filtre açık: '+(u?"tüm üretim aşamalarında":"tüm aşamalarda")+' gösteriliyor</div>':"")+kisaBar(kisaMi()&&T!=="bitti"&&!st.aktif?L.filter(x=>asamaYap(x.asama)).length:0)+(u&&window.erkenHtml&&!st.aktif&&!izgaraMi()?erkenHtml(T):"")+(izgaraMi()?izgaraHtml(st.aktif?L.filter(e=>e.asama!=="bitti"):isE.filter(e=>e.asama!=="bitti"&&!e.aktarildi&&asamaGor(e.asama))):(kisaMi()&&L.length?L.map(isKisa).join(""):izgaraHtml(L,st.aktif?"Aramaya uygun iş emri yok.":u?T==="bitti"?"Depoda bekleyen mal yok.":"Bu aşamada iş emri yok.":"Açık iş emri yok.")))+(u&&T==="bitti"&&!st.aktif&&!izgaraMi()?sevktekiHtml():"")+(u&&window.yoldaHtml&&!st.aktif&&!izgaraMi()?yoldaHtml(T):""); /* v181: «Form» görünümü yerine «Fişler»: bu aşamanın fişleri Tüm fişler ızgarasıyla aynı görünümde */
  if(window.irGoster)irGoster();
  if(Object.keys(iSon).length>=iLimit&&(st.aktif||T==="bitti")){const bt=document.createElement("button");bt.className="btn b6";bt.id="iEski";bt.textContent="⬇️ Daha eski iş emirlerini yükle (şu an son "+iLimit+")";bt.onclick=()=>{iLimit+=300;toast("Daha eski kayıtlar yükleniyor…");isYukle()};$(u?"uList":"iList").appendChild(bt)}
if(u&&window.VG)VG.ciz();if(u&&window.PLN)PLN.benimCiz();isfSigdir()}
/* Karttaki form kutusunu genişliğe sığdır (telefonda yana kaydırma gerekmesin) */
var isfRO=window.ResizeObserver?new ResizeObserver(es=>{if(es.some(en=>String(Math.round(en.contentRect.width))!==en.target.dataset.w))isfSigdir()}):null;
function isfSigdir(){
  document.querySelectorAll(".isf:not(.dp)").forEach(b=>{const f=b.firstElementChild;if(!f)return;if(isfRO&&!b._ro){b._ro=1;isfRO.observe(b)}const w=b.clientWidth;if(w<=0)return;b.dataset.w=w;
    if(f.classList.contains("pf2")&&!f._fit)f._fit=isfFit(f);
    const W=f.offsetWidth||560,s=Math.min(w/W,1.15);f.style.transform="scale("+s+")";f.style.marginLeft=Math.max(0,(w-W*s)/2)+"px";b.style.height=Math.ceil(f.offsetHeight*s)+2+"px"});
  document.querySelectorAll(".isf.dp>.pf2").forEach(f=>{if(!f._fit)f._fit=isfFit(f)})}
window.addEventListener("resize",isfSigdir);
/* Termin: >0 gecikti, 0 bugün, <0 kalan gün; bitmiş/aktarılmış işte null */
const terminGun=e=>{if(!e||!e.termin||e.asama==="bitti"||e.aktarildi)return null;return Math.round((Date.parse(bugun()+"T12:00:00+03:00")-Date.parse(e.termin+"T12:00:00+03:00"))/864e5)};
function terminRozet(e){const g=terminGun(e);if(!e.termin)return"";const t=trDate(e.termin);
  if(g===null)return'<div class="who">📅 Termin: '+t+'</div>';
  if(g>0)return'<div class="note" style="background:#fee2e2;border-color:#e71d36;color:#991b1b;font-weight:800;margin-top:6px">⏰ TERMİN GEÇTİ: '+t+' ('+g+' gün gecikti)</div>';
  if(g===0)return'<div class="note" style="font-weight:800;margin-top:6px">⚠️ Termin BUGÜN: '+t+'</div>';
  if(g>=-2)return'<div class="note" style="margin-top:6px">📅 Termin '+t+' ('+(-g)+' gün kaldı)</div>';
  return'<div class="who">📅 Termin: '+t+'</div>'}
/* Çok ürünlü iş emri: operatör her ürünü bitirince tik koyar (v119). Veri: isEmirleri/{id}/tik/{aşama}/{sıra} = {kim,zaman} */
const TIKAS=["ekstruder","baski","kesim"];
var tikBek=null;
$("tikX").onclick=()=>{tikBek=null;$("dTik").close()};
$("tikOk").onclick=async()=>{
  const t=tikBek;if(!t)return;const b=$("tikOk");if(b.disabled)return;b.disabled=true;
  try{
    const s=await db.ref("isEmirleri/"+t.id+"/asama").once("value");
    if(s.val()!==t.asama){toast("⚠️ İş artık başka aşamada; tik konulmadı.");return}
    await db.ref("isEmirleri/"+t.id+"/tik/"+t.asama+"/"+t.ix).set(t.sil?null:{kim:ad(),zaman:firebase.database.ServerValue.TIMESTAMP});
    toast(t.sil?"Tik kaldırıldı":"✓ Ürün tamamlandı olarak işaretlendi")
  }catch(er){toast(errText(er))}
  finally{b.disabled=false;tikBek=null;$("dTik").close()}};
const tikEt=(c,i)=>[i+1,c.en,c.boy].filter(v=>v!==undefined&&v!==null&&String(v).trim()!=="").join(" · ")+(cMik(c)?" · "+cMik(c):"");
/* v176: tik numarası formdaki sütun yeridir (icolsTum) — boş ara sütun atlanır ama numara kaymaz */
const tikSay=(e,a)=>{const C=icolsTum(e),T=((e.tik||{})[a])||{};let n=0,t=0;const ek=[];C.forEach((c,i)=>{if(!c||c._bos)return;t++;if(T[i])n++;else ek.push(tikEt(c,i))});return{n,t,eksik:ek}};
function tikPanel(e){
  const C=icols(e);if(C.length<2)return"";
  const sira=asOrd(e),gecmis=TIKAS.filter(a=>sira.indexOf(a)>-1&&sira.indexOf(a)<sira.indexOf(e.asama)&&e.tik&&e.tik[a]);
  let h="";
  if(TIKAS.includes(e.asama)){
    const sy=tikSay(e,e.asama),T=(e.tik||{})[e.asama]||{},kim=Object.values(T).map(t=>t&&t.kim).filter(Boolean).filter((v,i,A)=>A.indexOf(v)===i).join(", ");
    h+=`<div class="tikd${sy.n===sy.t?" ok":""}"><b>${sy.n===sy.t?"✅":"☑️"} ${esc(ASL[e.asama])}: ${sy.n}/${sy.t} ürün tamam</b>${kim?` <span>— ${esc(kim)}</span>`:""}${asamaYap(e.asama)&&sy.n<sy.t?`<small>Biten ürünün kg kutusuna (formda) dokunup tik koyun.</small>`:""}</div>`}
  gecmis.forEach(a=>{const sy=tikSay(e,a);h+=`<div class="who">${esc(ASL[a])}: ${sy.n}/${sy.t} ürün tamamlandı ${sy.n===sy.t?"✓":"⚠️"}</div>`});
  return h}
/* v165: «Benim işlerim» kısa liste — operatör tek bakışta ne yapacağını görür, tek dokunuşla «Bitti →» der (form istenirse açılır) */
const isKisaAcik=new Set();
const kisaMi=()=>{if(izSecMod&&topluYap())return false;let v=null;try{v=localStorage.getItem("isKisa")}catch(er){}return v===null?!isAdmin():v==="1"};
/* v169: Üretim › «🗂 Tüm fişler» ızgarası (deneme): bütün açık fişler küçük, yan yana (geniş ekranda 8'li), seçenekler gizli; fişe dokununca büyür ve seçenekler görünür */
const izgaraMi=()=>{try{return panel==="uretim"&&localStorage.getItem("isIzgara_"+panel)==="1"}catch(er){return false}}; /* v294: İş emirleri bölümü zaten bütün açık işleri gösterir */
/* v268: görünüm düğmeleri resim + yazı (sahibi: «Fişler tek sayfa, Tüm fişler arka arkaya 5 sayfa gibi olsun»): satırlar = Liste · tek kâğıt = Fişler · üst üste 5 kâğıt = Tüm fişler */
const GORIK=(()=>{const k=(x,y,ic)=>`<g transform="translate(${x} ${y})"><rect x=".9" y=".9" width="22.2" height="29.2" rx="2.4" fill="#fff" stroke="#0f172a" stroke-width="1.7"/>${ic?'<rect x="4" y="4.4" width="9" height="4.4" rx="1" fill="#0f766e"/><rect x="16" y="4.4" width="4" height="4.4" fill="#0f172a"/><path d="M4 13h16M4 17.2h16M4 21.4h16M4 25.6h10" stroke="#64748b" stroke-width="1.7"/>':""}</g>`,
  s=(w,x)=>`<svg viewBox="0 0 ${w} 40" height="40" aria-hidden="true">${x}</svg>`,r=y=>`<rect x=".9" y="${y}" width="42.2" height="10" rx="2.4" fill="#fff" stroke="#0f172a" stroke-width="1.7"/><rect x="3.6" y="${y+2.6}" width="4.8" height="4.8" rx="1" fill="#ff9f1c"/><path d="M12 ${y+3.6}h19M12 ${y+6.6}h12" stroke="#64748b" stroke-width="1.5"/>`;
  return{kisa:s(44,r(1.5)+r(14.8)+r(28.1)),form:s(24,k(0,4.5,1)),izgara:s(56,[4,3,2,1,0].map(n=>k(n*7.8,8.4-n*2,n===0)).join(""))}})();
const kisaBar=n=>{const iz=izgaraMi(),k=!iz&&kisaMi(),u=panel==="uretim"||panel==="is",fs=!iz&&!k,
  G=(on,d,t)=>`<button type="button" class="gorS${on?" on":""}" data-gor="${d}" aria-pressed="${on}">${GORIK[d]}<span>${t}</span></button>`;
  return `<div class="gorW${panel==="uretim"?"":" iki"}">${G(k,"kisa","Liste")}${G(fs,"form","Fişler")}${panel==="uretim"?G(iz,"izgara","Tüm fişler"):""}</div><div class="gorB"><b>${iz?"Bütün bölümlerin açık fişleri <small>· büyütmek için dokunun</small>":fs?(panel==="is"?"Açık işlerin fişleri":"Bu bölümün fişleri")+" <small>· büyütmek için dokunun</small>":n?`Sizi bekleyen <span style="color:#b42318">${n}</span> iş`:"İşler"}</b>${u&&topluYap()?`<button type="button" class="btn ${izSecMod?"b3":"b6"} sm" data-izsec="1" style="width:auto;margin:0">${izSecMod?"✖ Seçimi kapat":"☑ Toplu seçim"}</button>`:""}</div>`};
/* v172: toplu seçim · v236: Muhasebe de (yetkisi olan işlemlerde) */
const topluYap=()=>isAdmin()||!!(rec&&rec.onay===true&&rec.rol==="Muhasebe");window.topluYap=topluYap;
let izSecMod=false;const izSec=new Set();
let izAs=new Set(); /* ekrandaki fişlerin aşamaları: yalnız işe yarayan düğmeler görünür */
const izKok=()=>$(panel==="uretim"?"uList":"iList");
function izBar(){const n=izSec.size,il=[...izAs].some(k=>!["depo","bitti"].includes(k)&&asamaYap(k)),B=(a,t,c)=>`<button type="button" class="btn ${c||"b6"} sm" data-izt="${a}" style="width:auto;margin:0"${n||a==="hep"?"":" disabled"}>${t}</button>`;
  return `<div class="izBar"><b>${n} fiş seçili</b>${B("hep","☑ Tümünü seç")}${n?B("bos","☐ Temizle"):""}${il?B("ileri","✓ Sonraki aşamaya geçir","b3"):""}${izAs.has("depo")&&asamaYap("depo")?B("depo","📦 Depoya gir","b3"):""}${islemYap("isDuzenle")?B("tasi","⤴ Aşamaya taşı…"):""}${izAs.has("bitti")&&modGor("sevk")?B("hazir","🚚 Sevkiyata hazır yap","b4")+B("elden","🤝 Elden teslim","b4"):""}${B("yaz","🖨 Yazdır","b7")}${islemYap("isSil")?B("sil","🗑 Sil","b2"):""}</div>`}
function izSecYenile(){const kk=izKok(),g=kk.querySelector(".izg");if(!g)return;g.querySelectorAll(".izgK").forEach(k=>k.classList.toggle("sec",izSec.has(k.dataset.iz)));const b=kk.querySelector(".izBar");if(b)b.outerHTML=izBar()}
async function izToplu(t){
  if(!topluYap()){toast("Toplu işlem yönetici ve muhasebede.");return}
  const V=[...izKok().querySelectorAll(".izg .izgK")].map(k=>k.dataset.iz);
  if(t==="hep"){V.forEach(id=>izSec.add(id));izSecYenile();return}if(t==="bos"){izSec.clear();izSecYenile();return}
  const L=[...izSec].map(id=>isBulId(id)).filter(Boolean);if(!L.length)return;const TS=firebase.database.ServerValue.TIMESTAMP;
  if(t==="yaz"){isYazdirToplu(L);return}
  if(t==="elden"){if(window.eldenToplu)eldenToplu(L);return}
  if(t==="depo"){if(window.depoToplu)depoToplu(L);return}
  if(t==="hazir"){if(window.hazirToplu)hazirToplu(L);return}
  if(t==="sil"){const S=L.filter(e=>isAdmin()||(islemYap("isSil")&&e.ekleyenUid===user.uid)),bs=L.length-S.length;
    if(!S.length){alert("Seçilen iş emirlerini siz açmadınız.\nBaşkasının açtığı iş emrini yalnız yönetici siler.");return}
    if(!confirm(S.length+" iş emri silinsin mi? (Çöp kutusuna gider, geri alınabilir)\n\n"+S.map(e=>e.no+" · "+(e.musteri||"-")).join("\n")+(bs?"\n\nAtlanacak: "+bs+" (başkası açmış, yalnız yönetici siler)":"")))return;let n=0;for(const e of S){try{await isSilYap(e,true);n++}catch(er){}}izSec.clear();toast("🗑 "+n+" iş emri silindi"+(n<S.length?" · "+(S.length-n)+" silinemedi":""));isListele();return}
  if(t==="ileri"){const ok=[],atla=[];L.forEach(e=>{const o=asOrd(e),i=o.indexOf(e.asama);if(["depo","bitti"].includes(e.asama)||!asamaYap(e.asama)||i<0||i>=o.length-1)atla.push(e);else ok.push(e)});
    if(!ok.length){alert("Seçilenlerin hiçbiri ilerletilemiyor.\n\n• Depo aşamasında: «📦 Depoya gir» kullanılır.\n• Üretim aşamaları: o aşamanın yetkisi gerekir («⤴ Aşamaya taşı» ile taşınabilir).");return}
    if(!confirm(ok.length+" iş emri bir sonraki aşamaya geçirilsin mi?\n\n"+ok.map(e=>{const o=asOrd(e);return e.no+" · "+(ASL[e.asama]||e.asama)+" → "+(ASL[o[o.indexOf(e.asama)+1]]||"")}).join("\n")+(atla.length?"\n\nAtlanacak ("+atla.length+"; depoda ya da yetkiniz yok): "+atla.map(e=>e.no).join(", "):"")))return;
    const up={};ok.forEach(e=>{const o=asOrd(e),nx=o[o.indexOf(e.asama)+1];up["isEmirleri/"+e.id+"/asama"]=nx;up["isEmirleri/"+e.id+"/log/"+e.asama]={kg:null,kim:ad()+" (toplu)",zaman:TS};hrkEk(up,e.id,{tur:"ileri",kimden:e.asama,kime:nx,kg:null})});
    try{for(const e of ok)await topluTaze(e);await db.ref().update(up);izSec.clear();toast("✓ "+ok.length+" iş emri ilerletildi")}catch(er){toast(errText(er))}return}
  if(t==="tasi"){const S=["ekstruder","baski","kesim","depo"],c=prompt("Seçilen "+L.length+" iş emri hangi aşamaya taşınsın?\n"+S.map((k,i)=>(i+1)+") "+String(ASL[k]||k).replace(/^\S+\s/,"")).join("\n")+"\n\nNumarasını yazın:");if(c==null)return;const k=S[(+c||0)-1];if(!k){toast("Geçersiz seçim");return}
    const T=L.filter(e=>e.asama!==k&&(isAdmin()||gonderHedef(e).includes(k))),at=L.length-T.length;if(!T.length){alert("Seçilenlerin hiçbiri bu aşamaya taşınamıyor (zaten orada, bitmiş ya da yetkiniz yok).");return}
    if(!confirm(T.length+" iş emri → "+(ASL[k]||k)+" aşamasına taşınsın mı?\n\n"+T.map(e=>e.no+" · "+(e.musteri||"-")).join("\n")+(at?"\n\nAtlanacak: "+at:"")))return;
    const up={};T.forEach(e=>{if(k==="baski"&&!e.baskiVar)up["isEmirleri/"+e.id+"/baskiVar"]=true;up["isEmirleri/"+e.id+"/asama"]=k;hrkEk(up,e.id,{tur:"tasi",kimden:e.asama,kime:k})});
    try{for(const e of T)await topluTaze(e);await db.ref().update(up);izSec.clear();toast("⤴ "+Object.keys(up).filter(x=>x.endsWith("/asama")).length+" iş emri taşındı")}catch(er){toast(errText(er))}return}}
/* v236: toplu işlemde her iş hâlâ ekrandaki aşamada mı */
async function topluTaze(e){const g=await taze("isEmirleri/"+e.id+"/asama");if(g!==undefined&&g!==e.asama)throw new Error("⚠️ "+e.no+(g===null?" silinmiş":" artık "+(ASL[g]||g)+" aşamasında")+" (başka biri değiştirmiş). Hiçbiri değiştirilmedi.")}
function isYazdirToplu(L){const P=$("prn"),fy=islemYap("fiyat");
  P.innerHTML=L.map(e=>`<div class="psay"><div class="prow">${isForm(e)}<div class="pcut"></div>${isForm(e,fy)}</div></div>`).join("");P.classList.add("cok");
  P.classList.add("meas");P.querySelectorAll(".pf").forEach(f=>isfFit(f));P.classList.remove("meas");
  const t=document.title;document.title=L.length+" iş takip formu";window.onafterprint=()=>{document.title=t;P.innerHTML="";P.classList.remove("cok")};setTimeout(()=>window.print(),200)}
/* v180: fiş sıralaması — en son açılan en üstte: açılış zamanı, yoksa SP tarihi, sonra seri no (büyük → küçük) */
function isYeniSira(x,y){const t=e=>+e.eklenmeTarihi||(e.spTarih?Date.parse(e.spTarih+"T12:00:00+03:00"):0)||0;
  return t(y)-t(x)||String(y.no||"").localeCompare(String(x.no||""),"tr",{numeric:true})}
/* küçük fişin içi: üst satır + form (v295: 🏷️ Etiket bölümü de bunu kullanır) */
const izgaraIc=e=>`<div class="izgA">${window.malYeriRozet&&malYeriRozet(e)||esc(ASL[e.asama]||e.asama)}${window.makKisa?makKisa(e):""}${window.IPT?IPT.etiket(e):""}${window.ONC?ONC.etiket(e):""}${window.US?US.etiket(e):""}${window.PLN?PLN.rozet(e):""}</div><div class="isf">${isForm(e,islemYap("fiyat"))}</div>`;
function izgaraHtml(L,bos){if(!L.length)return'<div class="empty">'+(bos||"Açık fiş yok.")+'</div>';
  izAs=new Set(L.map(e=>e.asama));L=L.slice().sort(isYeniSira); /* v180: en son açılan fiş en üstte/solda */
  if(panel==="uretim"&&window.calUst)L=calUst(L);else if(window.ONC)L=ONC.sirala(L); /* v253: başlatılan iş en üstte · v255: «Tüm fişler»de herkeste (sahibin isteği) */
  if(!izSecMod||!topluYap())izSec.clear();else{const V=new Set(L.map(e=>e.id));[...izSec].forEach(id=>{if(!V.has(id))izSec.delete(id)})}
  return (izSecMod&&topluYap()?izBar():"")+'<div class="izg'+(izSecMod&&topluYap()?' secm':'')+'">'+L.map(e=>`<div class="izgK${izSec.has(e.id)?" sec":""}" data-iz="${esc(e.id)}" title="${esc(e.no+" · "+(e.musteri||""))}">${izgaraIc(e)}</div>`).join("")+'</div>'}
/* v299 (sahip, 30.12.2026): sevkiyata verilen iş BİTEN'den kayboluyor, yalnız arayınca çıkıyordu → teslimi onaylanana kadar altta ayrı başlıkta durur */
function sevktekiHtml(){const L=window.sevktekiler&&!opRol()&&!izSecMod?sevktekiler():[];if(!L.length)return"";
  return'<div class="myG"><b>🚚 Sevkiyata verilenler ('+L.length+')</b><small>Üretimi bitti, malı artık Sevkiyat bölümünde. Teslimi onaylanınca Dosyalar’a geçer ve buradan kalkar.</small></div>'+(kisaMi()?L.map(isKisa).join(""):'<div class="izg">'+L.map(e=>`<div class="izgK" data-iz="${esc(e.id)}" title="${esc(e.no+" · "+(e.musteri||""))}">${izgaraIc(e)}</div>`).join("")+'</div>')}
function izgaraAc(id){const e=isE.find(x=>x.id===id);if(!e)return;let d=$("izDlg");if(!d){d=document.createElement("dialog");d.id="izDlg";d.style.cssText="width:96vw;max-width:760px;max-height:94vh;overflow:auto;margin:auto;inset:0;border:0;border-radius:14px;padding:8px";document.body.appendChild(d);
    d.addEventListener("click",ev=>{if(ev.target===d){d.close();return}if(ev.target.closest("[data-izk]")){d.close();return}const a=ev.target.closest("[data-a]");if(a){isAksiyon(ev);if(a.dataset.a!=="tik")setTimeout(()=>{try{d.close()}catch(er){}},50)}})}
  d.innerHTML='<div style="display:flex;justify-content:flex-end"><button type="button" data-izk="1" style="font-size:22px;background:none;border:0;width:auto">✕</button></div><div class="list"></div>';izId=id;izSon="";if(!d.open)d.showModal();izTaze();d.scrollTop=0}
/* v239: açık fiş penceresi canlıdır — ▶ Başladım / ⏸ Beklet / makine / tik ya da başkasının değişikliği kapatıp açmadan görünür */
var izId="",izSon="";
function izTaze(){const d=$("izDlg");if(!d||!d.open||!izId)return;const e=isE.find(x=>x.id===izId);
  if(!e){const id=izId;db.ref("isEmirleri/"+id+"/asama").once("value").then(s=>{if(!s.exists()&&izId===id&&d.open){izId="";d.close();toast("Bu iş emri artık listede değil.")}}).catch(()=>{});return}
  const h=isKart(e);if(h===izSon)return;const L=d.querySelector(".list"),y=d.scrollTop,ac=!!L.querySelector("details.dgr[open]");izSon=h;L.innerHTML=h;
  if(ac){const x=L.querySelector("details.dgr");if(x)x.open=true}isfSigdir();d.scrollTop=y}
setInterval(()=>{if(!document.hidden)izTaze()},30000); /* «… dk» sayacı da ilerlesin */
window.izgaraAcG=id=>izgaraAc(id);
/* v289 (sahip, 29.12.2026): BİTEN'deki iş. İş emrinde «🤝 Müşteri kendi alacak» işaretliyse asıl düğme «kendisi aldı»dır */
const malGitBtn=e=>{const m=window.malYeri&&malYeri(e);return m&&m.g&&!opRol()&&modGor(m.g==="dos"?"dos":"sevk")?`<button type="button" class="btn b2" style="margin:8px 0 0;width:100%" data-a="malgit" data-id="${esc(e.id)}">${m.k==="dosya"?"📁 Dosyalar’ı aç":"🚚 Sevkiyatta göster"}</button>`:""};
function bitenBtn(e,id){if(!(e.asama==="bitti"&&e.bekleAktar&&!e.aktarildi&&modGor("sevk")))return"";
  const B=(c,a,t,st)=>`<button class="btn ${c}" style="width:100%;${st}" data-a="${a}" data-id="${id}">${t}</button>`,b1="margin-top:8px;padding:14px;font-size:18px",b2="margin-top:6px;padding:12px;font-size:16px";
  return e.kendiAl?B("b7","elden","🤝 Müşteri kendisi aldı (sevkiyatsız → Dosyalar)",b1+";background:#0e7490")+B("b6","aktar","🚚 Yine de sevkiyata ver",b2):B("b4","aktar","🚚 Sevkiyata hazır yap",b1)+B("b7","elden","🤝 Müşteri kendisi aldı (sevkiyatsız → Dosyalar)",b2+";background:#0e7490")}
function isKisa(e){
  if(isKisaAcik.has(e.id))return isKart(e).replace('<div class="item sevk-border">','<div class="item sevk-border"><button type="button" class="btn b6 sm" data-kapa="'+esc(e.id)+'" style="width:auto;margin:0 0 6px">▲ Kısa görünüme dön</button>');
  const id=esc(e.id),o=asOrd(e),i=o.indexOf(e.asama),nx=o[i+1],C=icols(e);
  const gun=window.calisiyorMu&&calisiyorMu(e,e.asama)?null:bekGun(e); /* v288: çalışan işte «N gündür bekliyor» yazmaz */
  const baskiAsama=["baski","kesim","depo"].includes(e.asama);
  const sat=C.map((c,j)=>{const p=[c.urunAdi||e.urunAdi||"",c.en?"en "+c.en:"",c.mikron?c.mikron+" µ":"",c.boy?"boy "+c.boy:"",c.korona||"",c.renk||(j===0?e.renk:"")||""].filter(Boolean).join(" · "),nt=String((baskiAsama?c.notB:c.notU)||"").trim();
    return `<div style="padding:4px 0;border-top:1px dashed #e5e7eb;font-weight:400"><b style="font-size:17px">${C.length>1?(j+1)+") ":""}${esc(cMik(c))}</b> ${[c.urunAdi||e.urunAdi||"",c.en?"<b>en "+esc(c.en)+"</b>":"",c.mikron?"<b>"+esc(c.mikron)+" µ</b>":"",c.boy?"boy "+esc(c.boy):"",c.korona||"",c.renk||(j===0?e.renk:"")||""].filter(Boolean).map(x=>/^<b>/.test(x)?x:esc(x)).join(" · ")}${c.paketKg?` · paket ${esc(c.paketKg)} kg`:""}${nt&&nt!=="-"?`<div style="color:#b45309;font-weight:800">📝 ${esc(nt)}</div>`:""}</div>`}).join("");
  return `<div class="item sevk-border" style="padding:10px 12px">
  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap"><div><b style="font-size:19px">${esc(e.no)}</b> <span style="font-size:16px">${esc(e.musteri||"-")}</span></div><div><span class="badge badge-sevk">${esc(ASL[e.asama]||e.asama)}</span>${window.malYeriRozet?malYeriRozet(e):""}${gun!=null&&!e.aktarildi?` <span class="badge" style="background:${gun>=3?"#dc2626":"#64748b"}">${gun===0?"bugün geldi":gun+" gündür bekliyor"}</span>`:""}</div></div>
  ${e.formul?`<div style="margin-top:4px"><b>${esc(e.formul)}</b>${e.stok?` <span style="color:#667085">· ${esc(e.stok)}</span>`:""}</div>`:e.stok?`<div style="margin-top:4px">${esc(e.stok)}</div>`:""}
  ${sat}${terminRozet(e)}${window.tRozet?tRozet(e):""}${window.makRozet?makRozet(e,!opRol()):""}${["kesim","depo"].includes(e.asama)&&window.ETB?ETB.durum(e):""}
  ${window.SU&&SU.stokMu(e)&&SU.yetki()?SU.btn(e):bitenBtn(e,id)}${malGitBtn(e)}
  <div class="acts" style="margin-top:6px">${nx&&asamaYap(e.asama)?`<button class="btn b3" style="grid-column:span 2;padding:14px;font-size:18px" data-a="ileri" data-id="${id}">${e.asama==="depo"?"📦 Depoya girişi kaydet":"✓ Bitti → "+esc(ASL[nx])}</button>`:""}${window.ksBtn?ksBtn(e):""}<button type="button" class="btn b6" data-ac="${id}" style="grid-column:span 2">🧾 Formu aç (tik, yazdır, düzenle)</button></div></div>`;
}
/* v215: seyrek kullanılan düğmeler tek satırda toplanır (kart sade kalsın) */
const digerHtml=h=>/<button/.test(h)?`<details class="dgr"><summary>⋯ Diğer işlemler</summary>${h}</details>`:"";
function isKart(e){
  const id=esc(e.id),o=asOrd(e),i=o.indexOf(e.asama),nx=o[i+1],canDel=isAdmin()||(islemYap("isSil")&&e.ekleyenUid&&e.ekleyenUid===user.uid);
  const lg=Object.entries(e.log||{}).map(([k,v])=>`<div class="who">${esc(ASL[k]||k)}: ${v.kg!=null?esc(fmt(v.kg))+" kg":""}${v.paket?(v.kg!=null?" · ":"")+esc(fmt(v.paket))+" adet":""}${v.kim||v.zaman?(v.kg!=null||v.paket?" — ":"")+esc(v.kim||"")+(v.zaman?" · "+esc(zamanTR(v.zaman)):""):""}${k==="depo"&&Array.isArray(v.kalem)?"<br>"+v.kalem.map((x,i)=>{const c=icols(e)[i]||{};return esc([i+1,c.en,c.boy].filter(v=>v!==undefined&&v!==null&&String(v).trim()!=="").join(" - ")+": "+fmt(x&&x.kg)+" kg · "+fmt(x&&x.paket)+" paket")}).join("<br>"):""}</div>`).join("");
  let frm="";try{frm=`<div class="isf">${isForm(e,islemYap("fiyat"),true)}</div>`}catch(er){frm=""}
  return `<div class="item sevk-border">
  <div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:19px">${esc(e.no)}</b><span class="badge badge-sevk">${esc(ASL[e.asama]||e.asama)}</span></div>
  ${terminRozet(e)}${window.tRozet?tRozet(e):""}
  ${frm}
  ${window.makRozet?makRozet(e):""}
  ${window.ETB?ETB.durum(e):""}
  ${lg}
  ${tikPanel(e)}
  <div class="acts">${panel==="etiket"&&asamaYap("etiket")?`<button class="btn b7 big" style="grid-column:span 2" data-a="etik" data-id="${id}">${e.etiketYapildi?"🖨️ Etiketi yeniden bas":"🏷️ Etiket hazırla"}</button>`:""}${nx&&asamaYap(e.asama)?`<button class="btn b3" style="grid-column:span 2;padding:14px;font-size:18px" data-a="ileri" data-id="${id}">${e.asama==="depo"?"📦 Depoya girişi kaydet":"✓ Bitti → "+esc(ASL[nx])}</button>`:""}${window.ksBtn?ksBtn(e):""}
  ${opRol()?"":`<button class="btn b6" data-a="yaz" data-id="${id}">🖨️ Yazdır</button>`}${islemYap("isDuzenle")?`<button class="btn b6" data-a="edit" data-id="${id}">✏️ Düzenle</button>`:""}</div>
  ${window.SU&&SU.stokMu(e)&&SU.yetki()?SU.btn(e):bitenBtn(e,id)}${e.aktarildi?`<div class="note" style="margin-top:8px">${e.iptal?"❌ İptal edildi"+(e.iptal.neden?" — "+esc(e.iptal.neden):""):window.SU&&e.stokG?SU.not(e):'<b>'+esc((malYeri(e)||{}).y||"✅ Hazır ürünlere aktarıldı")+'</b>'}${malGitBtn(e)}</div>`:""}${digerHtml(`<div class="acts">${gonderBtn(e)}${i>0&&islemYap("geriAl")?`<button class="btn bgeri" data-a="geri" data-id="${id}">↩️ Geri al</button>`:""}${asamaYap("etiket")?`<button class="btn b7" data-a="etik" data-id="${id}">🏷️ Etiket</button>`:""}${opRol()?"":`<button class="btn b6" data-a="gecmis" data-id="${id}">🕘 Geçmiş</button><button class="btn b6" data-a="qr" data-id="${id}">📱 QR</button>`}${canDel?`<button class="btn b5" data-a="del" data-id="${id}">🗑️ Sil</button>`:""}${window.SU?SU.kucuk(e):""}</div>${window.tBtn?tBtn(e):""}`)}</div>`;
}
/* v172: tek ve toplu silmede ortak (sessiz=true → toast yok, sonuç döner) */
async function isSilYap(e,sessiz){
      await silCop("isEmirleri",e.id,e.no||"İş emri",isEkler(e.id));
      if(window.bil)bil(["as_"+e.asama,"u_"+(e.ekleyenUid||""),"yon"],{t:"is",ik:"🗑️",b:"🗑️ İş emri silindi: "+(e.no||""),m:[e.musteri,e.isAdi,"aşama: "+String(ASL[e.asama]||e.asama||"").replace(/^\S+\s/,"")].filter(Boolean).join(" · ")});
      if(e.aktarildi||e.aktarKeys){let sk=0,kal=0;
        for(const k of Object.keys(e.aktarKeys||{})){if(e.aktarKeys[k]==="stok")continue;try{const x=await db.ref("urunler/"+k).once("value");
          if(x.exists()&&x.val().durum==="hazir"){await silCop("urunler",k,(x.val().musteri||"")+" / "+(x.val().urun||""),isAdmin()?["fiyatlar/sevk/"+k]:[]);sk++}
          else if(x.exists())kal++}catch(er){kal++}}
        const m=("Silindi"+(sk?" · hazır ürün kaydı da silindi":"")+(kal?" · ⚠️ sevk sürecindeki ürün kaydı silinmedi":""));if(!sessiz)toast(m);return m}
  else if(!sessiz)toast("Silindi");return"Silindi"
}
const isAksiyon=async ev=>{
  const b=ev.target.closest("button[data-a]");if(!b)return;const e=isBulId(b.dataset.id);if(!e)return;
  const a=b.dataset.a,o=asOrd(e),i=o.indexOf(e.asama),TS=firebase.database.ServerValue.TIMESTAMP;
  if(a==="tik"){
    if(!asamaYap(e.asama)||!TIKAS.includes(e.asama)){toast("Bu aşamada tik koyma yetkiniz yok.");return}
    const ix=+b.dataset.i,var_=!!((e.tik||{})[e.asama]||{})[ix],c=icolsTum(e)[ix]||{};
    tikBek={id:e.id,asama:e.asama,ix,sil:var_};
    $("tikH").textContent=var_?"↩️ Tik kaldırılsın mı?":"✓ Ürün bitti mi?";
    $("tikMetin").textContent=e.no+" · "+(ASL[e.asama]||e.asama)+"\n"+tikEt(c,ix);$("tikMetin").style.whiteSpace="pre-line";
    $("tikAlt").textContent=var_?"Onaylarsanız bu ürünün tiki kaldırılır.":"Onaylarsanız bu ürün tamamlandı olarak işaretlenir; adınız ve saat kaydedilir.";
    $("tikOk").textContent=var_?"✓ ONAYLA (tiki kaldır)":"✓ ONAYLA";
    $("dTik").showModal();return}
  if(window.SU&&(a==="stokgir"||a==="stokcik")){try{a==="stokgir"?SU.girisAc(e):await SU.girisGeri(e)}catch(er){toast(errText(er))}return} /* v264 */
  if(window.tAks&&window.tAks(a,e,b))return; /* v199: teslim.js — iptal, fason, ödeme, depo düzelt; ileri/aktar korumaları */
  const gec=a==="ileri"||a==="geri"||a==="gonder";
  let hedef=null;
  if(a==="gonder"){if(!gonderHedef(e).length){toast("Bu iş emrini başka aşamaya gönderme yetkiniz yok.");return}hedef=await gonderSec(e);if(!hedef)return}
  /* Çift basma / başkası zaten ilerletmiş mi: işlemden önce sunucudaki güncel aşamayı kontrol et */
  if(gec){if(isKilit.has(e.id))return;isKilit.add(e.id);
    try{const s=await db.ref("isEmirleri/"+e.id+"/asama").once("value"),g=s.val();
      if(g!==e.asama){isKilit.delete(e.id);toast("⚠️ "+e.no+" artık "+(ASL[g]||g||"?")+" aşamasında (başka biri değiştirmiş). İşlem yapılmadı.");return}}catch(er){}}
  try{
    if(a==="yaz")isYazdir(e);
    else if(a==="qr")iqAc(e.no);
    else if(a==="etik"){if(!asamaYap("etiket")){toast("Etiket işlemi için yetkiniz yok.");return}etiketAc(e)}
    else if(a==="aktar"){
      if(!modGor("sevk")){toast("Hazır ürünlere aktarma yetkiniz yok.");return}
      const P=depoKalem(e);
      if(!P.length||P.every(x=>x.kg<=0&&x.paket<=0)){toast("Depo girişi boş.");return}
      if(!confirm(e.no+" hazır ürünlere aktarılsın mı?\n"+P.map(x=>(x.c.en||"-")+": "+x.kg+" kg, "+x.paket+" paket").join("\n")))return;
      await hazirYap(e);
    }
    else if(a==="elden"){
      if(!modGor("sevk")){toast("Bu işlem için sevkiyat yetkisi gerekir.");return}
      if(e.aktarildi){toast("Bu iş emri zaten aktarılmış / teslim edilmiş.");return}
      const P=depoKalem(e);if(!P.length||P.every(x=>x.kg<=0&&x.paket<=0)){toast("Depo girişi boş.");return}
      eldenAc(e,P)}
    else if(a==="edit"){if(!islemYap("isDuzenle")){toast("İş emrini düzenleme yetkiniz yok.");return}iAc(e)}
    else if(a==="gecmis")hrkAc(e);
    else if(a==="geri"&&i>0){if(!islemYap("geriAl")){toast("Geri alma yetkiniz yok.");return}if(!await sorAsama(e,e.asama,o[i-1],{geri:1})||!sorSon(e))return;const up={};up["isEmirleri/"+e.id+"/asama"]=o[i-1];hrkEk(up,e.id,{tur:"geri",kimden:e.asama,kime:o[i-1]});await db.ref().update(up)}
    else if(a==="del"){if(!(isAdmin()||(islemYap("isSil")&&e.ekleyenUid===user.uid))){toast("Silme yetkiniz yok.");return}if(confirm(e.no+" silinsin mi?"+(e.aktarildi||e.aktarKeys?e.stokG?"\nStoğa eklenen miktar STOKTA KALIR (yanlış girişse önce «↩ Stok girişini geri al»).":"\nHazır ürünlerdeki kaydı da silinir (sevk sürecine girmişse o kayıt kalır).":"")))await isSilYap(e)}
    else if(a==="gonder"&&hedef&&hedef!==e.asama){
      const SR=["etiket","ekstruder","baski","kesim","depo"],ileriMi=SR.indexOf(hedef)>SR.indexOf(e.asama);
      {const sy=ileriMi&&(TIKAS.includes(e.asama)&&icols(e).length>1)?tikSay(e,e.asama):null,uy=sy&&sy.eksik.length?sy.eksik:null;
      if(uy&&(!await sorAsama(e,e.asama,hedef,{u:uy})||!sorSon(e)))return}
      const up={};up["isEmirleri/"+e.id+"/asama"]=hedef;
      if(hedef==="baski"&&!e.baskiVar)up["isEmirleri/"+e.id+"/baskiVar"]=true;
      if(ileriMi&&e.asama!=="etiket"&&asamaYap(e.asama))up["isEmirleri/"+e.id+"/log/"+e.asama]={kg:null,kim:ad(),zaman:TS};
      hrkEk(up,e.id,{tur:"gonder",kimden:e.asama,kime:hedef});await db.ref().update(up);toast("⤴ "+e.no+" → "+(ASL[hedef]||hedef))}
    else if(a==="ileri"&&i>=0&&i<o.length-1){
      if(!asamaYap(e.asama)){toast("Bu aşamayı ilerletme yetkiniz yok.");return}
      if(e.asama==="etiket"){etiketIleri(e);return}else if(e.asama==="depo"){depoAc(e);return}else{
        {const sy=(TIKAS.includes(e.asama)&&icols(e).length>1)?tikSay(e,e.asama):null,uy=sy&&sy.eksik.length?sy.eksik:null;
        if(!await sorAsama(e,e.asama,o[i+1],{u:uy})||!sorSon(e))return}
        const up={};up["isEmirleri/"+e.id+"/asama"]=o[i+1];up["isEmirleri/"+e.id+"/log/"+e.asama]={kg:null,kim:ad(),zaman:TS};
        hrkEk(up,e.id,{tur:"ileri",kimden:e.asama,kime:o[i+1],kg:null});{const kd=e.asama,kn=o[i+1];await yazG(db.ref().update(up));if(window.ileriNot)ileriNot(e,kd,kn);if(window.geriCubuk)geriCubuk("✓ "+e.no+" → "+String(ASL[kn]||kn).replace(/^\S+ /,""),()=>ileriGeri(e.id,kd,kn))}isListele();
      }
    }
  }catch(err){toast(errText(err))}
  finally{if(gec)isKilit.delete(e.id)}
};
$("etNew").onclick=()=>{if(!(asamaYap("etiket")||isAdmin())){toast("Etiket hazırlama yetkiniz yok.");return}if(window.etiketSerbest)etiketSerbest()};
/* v165: kısa liste düğmeleri (görünüm değiştir, formu aç/kapat) önce; diğerleri isAksiyon */
const isListTik=ev=>{const k=ev.target.closest("[data-kisa]"),ac=ev.target.closest("[data-ac]"),kp=ev.target.closest("[data-kapa]");
  const gr=ev.target.closest("[data-gor]"),iz=ev.target.closest("[data-iz]");
  if(gr){const g=gr.dataset.gor;if(g==="kisa"){izSecMod=false;izSec.clear()}try{localStorage.setItem("isIzgara_"+panel,g==="izgara"?"1":"0");if(g!=="izgara")localStorage.setItem("isKisa",g==="kisa"?"1":"0")}catch(er){}isListele();return}
  const ist=ev.target.closest("[data-izsec]"),izt=ev.target.closest("[data-izt]");
  if(ist){izSecMod=!izSecMod;izSec.clear();isListele();return}
  if(izt){izToplu(izt.dataset.izt);return}
  if(iz&&izSecMod&&topluYap()){const id=iz.dataset.iz;izSec.has(id)?izSec.delete(id):izSec.add(id);izSecYenile();return}
  if(iz){izgaraAc(iz.dataset.iz);return}
  if(k){try{localStorage.setItem("isKisa",kisaMi()?"0":"1")}catch(er){}isListele();return}
  if(ac){isKisaAcik.add(ac.dataset.ac);isListele();return}if(kp){isKisaAcik.delete(kp.dataset.kapa);isListele();return}isAksiyon(ev)};
$("iList").onclick=isListTik;$("uList").onclick=isListTik;
/* ===================== QR: etiketteki iş emri QR'ı → iş emrini aç ===================== */
var qrCache={},qrAcikId=null,qrRef=null,qrBekle=(function(){
  var v=null;try{v=new URLSearchParams(location.search).get("is")}catch(e){}
  try{if(v)sessionStorage.setItem("qrIs",v);else v=sessionStorage.getItem("qrIs")}catch(e){}
  window.__kur=/[?&]kur\b/.test(location.search); /* v247: kur.js okur */
  try{if(location.search)history.replaceState(null,"",location.pathname+location.hash)}catch(e){}
  return v||null})();
function isBulId(id){return isE.find(x=>x.id===id)||qrCache[id]||null}
/* QR içeriği: tam adres (?is=MG-0945) ya da düz seri no */
function qrNo(t){t=String(t==null?"":t).trim();if(!t)return"";
  try{const u=new URL(t),v=u.searchParams.get("is");if(v)return v.trim().slice(0,60)}catch(e){}
  const m=t.match(/[?&]is=([^&#\s]+)/);if(m){try{return decodeURIComponent(m[1]).trim().slice(0,60)}catch(e){return m[1].slice(0,60)}}
  return t.slice(0,60)}
function qrBasla(){if(!qrBekle)return;const n=qrBekle;qrBekle=null;try{sessionStorage.removeItem("qrIs")}catch(e){}qrIsle(n)}
/* bilden=1: bildirimden / listeden açıldı (karekod okutulmadı) → «yanlış etiket olabilir» uyarısı ve QR başlığı gösterilmez */
let qrBil=0;
async function qrIsle(txt,bilden){
  qrBil=bilden===1?1:0;
  if(!isVeriGor()){toast("İş emirlerine erişim yetkiniz yok.");return}
  const no=qrNo(txt);if(!no){toast("QR içinde iş emri numarası bulunamadı.");return}
  menuOk=true;modSec(modGor("is")?"is":"uretim");show("vApp");window.scrollTo(0,0);
  const lo=no.toLowerCase();
  let e=isE.find(x=>String(x.no||"").toLowerCase()===lo||x.id===no);
  if(!e){
    toast("🔎 "+no+" aranıyor...");
    try{
      for(const k of [...new Set([no,no.toUpperCase()])]){
        const s=await db.ref("isEmirleri").orderByChild("no").equalTo(k).limitToFirst(1).once("value"),v=s.val();
        if(v){const id=Object.keys(v)[0];e=Object.assign({id},fiyEk(id,v[id]));break}
      }
    }catch(err){toast("Arama hatası: "+errText(err));return}
  }
  if(!e){toast("İş emri bulunamadı: "+no);return}
  qrAsamayaGit(e);
  qrAc(e)}
/* QR okutunca: iş emrinin son kaldığı aşamanın listesine git (ekstruder, baskı, kesim, depo, etiket...) */
function qrAsamayaGit(e){
  try{
    const a=e.asama;
    if(a==="etiket"&&modGor("is"))modSec("is");
    else if(URA.includes(a)&&a!=="bitti"&&modGor("uretim")&&asamaGor(a)){modSec("uretim");uTab=a}
    else if(a==="bitti"&&modGor("uretim")&&asamaGor("bitti")){modSec("uretim");uTab="bitti"}
    if(panel==="is"||panel==="uretim")isListele()}
  catch(er){}}
function qrAc(e){
  qrDurdur();qrAcikId=e.id;qrCache[e.id]=e;
  qrRef=db.ref("isEmirleri/"+e.id);
  qrRef.on("value",s=>{const v=s.val();if(!v){qrCache[e.id]=null;delete qrCache[e.id];$("qrBody").innerHTML='<div class="empty">Bu iş emri silinmiş.</div>';return}
    qrCache[e.id]=Object.assign({id:e.id},fiyEk(e.id,v));qrCiz()},er=>toast("İş emri okunamadı: "+errText(er)));
  {const h=$("qrDlg").querySelector("h3");h.textContent=qrBil?"📋 İş emri":"📷 QR ile açılan iş emri";$("qrYeni").classList.toggle("hide",!!qrBil)}
  qrCiz();const d=$("qrDlg");if(!d.open)d.showModal();isfSigdir()}
function qrDurdur(){if(qrRef){qrRef.off();qrRef=null}}
$("qrDlg").addEventListener("close",()=>{qrDurdur();qrAcikId=null});
function qrOzet(e){
  const o=asOrd(e),ad_=ASL[e.asama]||e.asama;let t="ok",m="";
  const konum='<div style="background:#0f172a;color:#fff;border-radius:10px;padding:10px;margin-bottom:8px;font-size:18px;font-weight:800">📍 Şu an: '+esc(ad_)+'</div>';
  const u=urunler.find(x=>x.isEmriId===e.id);
  if(e.asama==="depo"){m="📦 <b>Depoya giriş bekliyor.</b> Aşağıdaki «Depoya girişi kaydet» ile kg ve paket sayısını girin."}
  else if(e.asama==="bitti"&&e.bekleAktar&&!e.aktarildi){m="✅ <b>Depoya girdi.</b> Sevkiyata hazır ürünlere aktarılması bekleniyor."}
  else if(e.stokG&&window.SU){m=SU.not(e)}
  else if(e.asama==="bitti"||e.aktarildi){
    if(u){const L={hazir:"Sevke hazır",sevk_edilecek:"Sevk edilecekler listesinde",sevk_edildi:"Sevk edildi"+(u.teslimEden?" ("+esc(u.teslimEden)+")":"")}[u.durum]||esc(u.durum);
      m="🚚 <b>"+L+".</b> "+fmt(u.kg)+" kg · "+fmt(u.paket)+" paket"+(modGor("sevk")?`<button class="btn b7" style="margin-top:8px;padding:12px;font-size:17px" type="button" data-qr="sevk">🚚 Sevkiyatta göster</button>`:"")}
    else{t="warn";m="⚠️ Hazır ürünler listesinde bu iş emrine ait kayıt görünmüyor (sevk edilip dosyalanmış olabilir)."}}
  else if(qrBil)m="";
  else{t="warn";m="⚠️ <b>Bu iş emri henüz «"+esc(ad_)+"» aşamasında.</b> Depoya giriş / sevk için hazır değil. Yanlış etiket ya da erken gelen ürün olabilir, kontrol edin."}
  const col=t==="ok"?"background:#ecfdf5;border:1.5px solid #6ee7b7;color:#065f46":"background:#fef2f2;border:1.5px solid #fca5a5;color:#991b1b";
  const c=icols(e),top=eMik(e);
  return konum+`<div style="border:2px solid #0f172a;border-radius:10px;padding:10px;margin-bottom:8px">
    <div style="font-size:29px;font-weight:900;letter-spacing:.5px">${esc(e.no)}</div>
    <div style="font-size:19px;font-weight:800;margin-top:2px">${esc(e.musteri||"-")}${e.isAdi?" · "+esc(e.isAdi):""}</div>
    <div class="sub" style="font-size:16px;color:#0f172a">${esc(e.stok||"")}${top?" · sipariş "+esc(top):""}</div></div>
    ${m?`<div style="${col};border-radius:10px;padding:10px;margin-bottom:8px;font-size:16px">${m}</div>`:""}`}
function qrCiz(){const e=qrCache[qrAcikId];if(!e)return;$("qrBody").innerHTML=qrOzet(e)+isKart(e);isfSigdir()}
$("qrBody").onclick=ev=>{
  const q=ev.target.closest("button[data-qr]");
  if(q){const e=qrCache[qrAcikId];if(!e)return;
    if(q.dataset.qr==="sevk"){const u=urunler.find(x=>x.isEmriId===e.id);if(!u)return;
      $("qrDlg").close();modSec("sevk");tab=u.durum;
      document.querySelectorAll("#tabs button").forEach(b=>b.className=b.dataset.t===tab?{hazir:"a1",sevk_edilecek:"a2",sevk_edildi:"a3"}[tab]:"");
      $("q").value=e.no;listele();window.scrollTo({top:0,behavior:"smooth"})}
    return}
  isAksiyon(ev)};
$("qrKapat").onclick=()=>$("qrDlg").close();
$("qrYeni").onclick=()=>{$("qrDlg").close();qrTaraAc()};
/* ---- Kamera ile okutma (BarcodeDetector); desteklenmezse telefonun kendi kamerası / yazarak giriş ---- */
var qrS={stream:null,timer:null,det:null,busy:false};
function qrTaraDur(){clearInterval(qrS.timer);qrS.timer=null;if(qrS.stream){qrS.stream.getTracks().forEach(t=>t.stop());qrS.stream=null}try{$("qtV").srcObject=null}catch(e){}}
async function qrTaraAc(){
  const d=$("qrTara");$("qtE").textContent="";$("qtM").value="";$("qtV").classList.remove("hide");if(!d.open)d.showModal();
  if(!("BarcodeDetector" in window)||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){
    $("qtV").classList.add("hide");
    $("qtE").textContent="Bu tarayıcı uygulama içinden QR okutmayı desteklemiyor. Telefonun kendi kamerasıyla etiketi okutun (bağlantı doğrudan açılır) ya da seri no yazın.";$("qtM").focus();return}
  try{
    qrS.det=new BarcodeDetector({formats:["qr_code"]});
    qrS.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1920},height:{ideal:1080}},audio:false});
    try{const tr=qrS.stream.getVideoTracks()[0],cp=tr.getCapabilities?tr.getCapabilities():{};if(cp.focusMode&&cp.focusMode.includes("continuous"))await tr.applyConstraints({advanced:[{focusMode:"continuous"}]})}catch(e){}
    const v=$("qtV");v.srcObject=qrS.stream;await v.play();
    qrS.timer=setInterval(async()=>{if(qrS.busy)return;qrS.busy=true;
      try{const r=await qrS.det.detect(v);if(r.length&&r[0].rawValue){const t=r[0].rawValue;qrTaraDur();d.close();if(navigator.vibrate)navigator.vibrate(60);qrIsle(t)}}catch(e){}
      qrS.busy=false},150);
  }catch(err){$("qtV").classList.add("hide");$("qtE").textContent="Kamera açılamadı ("+(err&&err.name==="NotAllowedError"?"izin verilmedi":"kullanılamıyor")+"). Seri no yazarak açabilirsiniz.";$("qtM").focus()}}
$("qrTara").addEventListener("close",qrTaraDur);
$("qtX").onclick=()=>$("qrTara").close();
const qtGit=()=>{const t=$("qtM").value;if(!qrNo(t)){$("qtE").textContent="Seri no yazın.";return}$("qrTara").close();qrIsle(t)};
$("qtOk").onclick=qtGit;$("qtM").addEventListener("keydown",ev=>{if(ev.key==="Enter"){ev.preventDefault();qtGit()}});
$("mQr").onclick=qrTaraAc;
/* ---- Geçmiş penceresi ---- */
async function hrkAc(e){
  $("hkT").textContent="🕘 "+e.no+" — hareket geçmişi";$("hkL").innerHTML='<p class="mut">Yükleniyor...</p>';$("hkDlg").showModal();
  let L=[];
  try{const s=await db.ref("isHareket/"+e.id).once("value"),v=s.val()||{};L=Object.keys(v).map(k=>v[k])}
  catch(er){$("hkL").innerHTML='<p class="err">'+esc(errText(er))+' (Firebase kurallarına isHareket eklendi mi?)</p>';return}
  /* Geçmiş özelliğinden önceki kayıtlar: mevcut verilerden tamamla */
  if(!L.some(x=>x.tur==="olustur")&&e.eklenmeTarihi)L.push({tur:"olustur",kim:e.ekleyen,zaman:e.eklenmeTarihi,kime:"etiket",eski:1});
  if(!L.some(x=>x.tur==="ileri")){const o=asOrd(e);Object.entries(e.log||{}).forEach(([k,v])=>{const j=o.indexOf(k);L.push({tur:"ileri",kimden:k,kime:o[j+1]||"",kg:v.kg,paket:v.paket,kim:v.kim,zaman:v.zaman,eski:1})})}
  if(e.aktarildi&&!e.stokG&&!L.some(x=>x.tur==="aktar"))L.push({tur:"aktar",zaman:e.aktarTarih,kim:"",eski:1});
  /* v286: kim ne zaman başladı / ara verdi (bas + calis). Devralma ve bitiş zaten hareketlerde yazar */
  ["ekstruder","baski","kesim"].forEach(T=>{const D=Object.values((e.calis||{})[T]||{}).filter(x=>x&&+x.z0>0).map(x=>({z0:+x.z0,z1:+x.z1,k:x.k,n:x.n})),b=(e.bas||{})[T];if(b&&+b.z>0)D.push({z0:+b.z,z1:0,k:b.k});D.sort((x,y)=>x.z0-y.z0);
    D.forEach((x,i)=>{const o=D[i-1],s=D[i+1];if(!o||x.z0-o.z1>12e4)L.push({tur:"isBas",kimden:T,kim:x.k,zaman:x.z0});if(x.n==="b"&&x.z1&&(!s||s.z0-x.z1>12e4))L.push({tur:"isAra",kimden:T,kim:x.k,zaman:x.z1})})});
  L.sort((a,b)=>(a.zaman||0)-(b.zaman||0));
  $("hkL").innerHTML=L.length?L.map(x=>{
    const gec=x.kimden||x.kime?`<div class="sub">${x.kimden?esc(ASL[x.kimden]||x.kimden):""}${x.kimden&&x.kime?" → ":""}${x.kime?esc(ASL[x.kime]||x.kime):""}</div>`:"";
    const ek=[x.kg!=null?fmt(x.kg)+" kg":"",x.paket?fmt(x.paket)+" paket":"",x.adet?x.adet+" etiket":""].filter(Boolean).join(" · ");
    return `<div class="item" style="padding:8px 10px;margin-bottom:6px"><b style="font-size:16px">${esc(HT[x.tur]||x.tur)}</b>${gec}${ek?`<div class="sub">${esc(ek)}</div>`:""}<div class="who">${esc(x.kim||"—")} · ${x.zaman?esc(new Date(x.zaman).toLocaleString("tr-TR",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"})):"tarih yok"}${x.eski?" · <i>eski kayıt</i>":""}</div></div>`}).join(""):'<p class="mut">Henüz hareket yok.</p>';
}
$("hkNo").onclick=()=>$("hkDlg").close();
var depoE=null,depoDuz=false;
/* ---- v198: Depo girişi → ortak kalem listesi ve sevk/dosya kaydı gövdesi ---- */
function depoKalem(e){const d=(e.log&&e.log.depo)||{},C=icols(e),T=e.teslimK||{};
  const L=Array.isArray(d.kalem)?d.kalem.map((x,i)=>({i,kg:+(x&&x.kg)||0,paket:+(x&&x.paket)||0,c:C[i]||{}})):[{i:0,kg:+d.kg||0,paket:+d.paket||0,c:C[0]||{}}];
  /* v199: kısmi teslimde (teslimK) daha önce teslim edilen miktar düşülür → depoda KALAN */
  return L.map(x=>{const t=T[x.i]||{};return Object.assign(x,{kg:Math.max(0,Math.round((x.kg-(+t.kg||0))*1000)/1000),paket:Math.max(0,x.paket-(+t.paket||0))})}).filter(x=>x.kg>0||x.paket>0||(!Array.isArray(d.kalem)&&!e.teslimK))}
/* depodaki malı Sevkiyat › HAZIR ÜRÜN listesine aktarır (BİTEN'deki düğme ve depo girişi kullanır) */
async function hazirYap(e){await isTaze(e);const P=depoKalem(e),TS=firebase.database.ServerValue.TIMESTAMP;
  if(e.teslimK){if(await kismiYaz(e.id,P.filter(x=>x.kg>0||x.paket>0)))toast("✓ Kalan mal sevkiyata hazır — iş emri kapandı");return} /* v214 */
  const up={},key=db.ref("urunler").push().key,{lines,tkg,tpk,rec}=urunKaydi(e,P,true);
  up["urunler/"+key]=Object.assign({durum:"hazir"},rec);
  up["isEmirleri/"+e.id+"/aktarildi"]=true;up["isEmirleri/"+e.id+"/aktarTarih"]=TS;up["isEmirleri/"+e.id+"/aktarKeys/"+key]=true;
  hrkEk(up,e.id,{tur:"aktar",kg:tkg,paket:tpk});
  await db.ref().update(up);
  toast("✓ Sevkiyata hazır: Sevkiyat › HAZIR ÜRÜN");
  waOner("📦 Sevke hazır","📦 *Sevke hazır*\nMüşteri: "+(e.musteri||"-")+"\nİş emri: "+e.no+"\n"+lines.join("\n")+"\nToplam: "+fmt(tkg)+" kg · "+fmt(tpk)+" paket")}
function urunKaydi(e,P,adresli){
  const lab=P.map(x=>[x.i+1,x.c.en,x.c.boy].filter(v=>v!==undefined&&v!==null&&String(v).trim()!=="").join(" - "));
  const lines=P.map((x,j)=>lab[j]+": "+[x.kg>0?fmt(x.kg)+" kg":"",x.paket>0?x.paket+" paket":""].filter(Boolean).join(" · "));
  const tkg=Math.round(P.reduce((a,x)=>a+x.kg,0)*1000)/1000,tpk=P.reduce((a,x)=>a+x.paket,0);
  const rec={musteri:e.musteri||"Etikete Bakınız",urun:((e.stok||"")+(lines.length?"\n"+lines.join("\n"):""))||"Etikete Bakınız",kg:tkg,paket:tpk,tarih:bugun(),not:"İş emri "+e.no+(e.fx?" · "+e.fx:""),adres:"",haritaUrl:"",...(adresli&&window.musteriTeslimAlan?musteriTeslimAlan(e.musteri):{}),ekleyen:ad(),ekleyenUid:user.uid,eklenmeTarihi:firebase.database.ServerValue.TIMESTAMP,isEmriNo:e.no,isEmriId:e.id,isFormu:isSnap(e),urunAd:e.stok||"",kalem:P.length>1?P.map((x,j)=>({ad:lab[j],kg:x.kg,paket:x.paket})):null};
  {const sk=Math.round(icols(e).reduce((a,c)=>a+(+c.kg||0),0)*1000)/1000;if(sk>0){rec.siparisKg=sk;rec.farkKg=Math.round((tkg-sk)*1000)/1000}} /* v199: sipariş ↔ teslim farkı */
  return{lines,tkg,tpk,rec}}
/* v199: 🤝 Elden teslim, iptal, iade, fason, ödeme bekleyen ve depo düzeltme → teslim.js (eldenAc, tAks, tRozet, tBtn, tBar, tDetay, iadeAl) */
function depoAc(e,duz,on){ /* on (v298): kısmi sevkte yazılan miktarlar hazır gelsin */
  depoE=e;depoDuz=!!duz;const C=icols(e),DK=duz?((e.log&&e.log.depo&&e.log.depo.kalem)||[]):[],DL=duz?((e.log&&e.log.depo)||{}):{};$("dpT").textContent=e.no+(duz?" — depo girişini DÜZELT":" — depoya giriş");$("dpE").textContent="";
  $("dpRows").innerHTML=(C.length?C:[{}]).map((c,i)=>`<div style="border:1.5px solid #e2e8f0;border-radius:8px;padding:8px;margin-bottom:8px"><b style="font-size:16px">${esc([i+1,c.en,c.boy].filter(v=>v!==undefined&&v!==null&&String(v).trim()!=="").join(" - "))}${cMik(c)?" · sipariş "+esc(cMik(c)):""}</b><div class="grid" style="margin-top:6px"><input data-i="${i}" data-f="kg" type="number" inputmode="decimal" min="0" step="any" placeholder="Kg" value="${duz?esc(String(DK[i]?DK[i].kg:(i===0&&!DK.length?DL.kg||"":"")||"")):""}"><input data-i="${i}" data-f="paket" type="number" inputmode="numeric" min="0" step="1" placeholder="Paket / koli" value="${duz?esc(String(DK[i]?DK[i].paket:(i===0&&!DK.length?DL.paket||"":"")||"")):""}"></div></div>`).join("");
  {const tv=!duz&&e.teslimK?Object.values(e.teslimK).reduce((a,x)=>a+(+(x&&x.kg)||0),0):0;$("dpKs").classList.toggle("hide",!tv);$("dpKs").innerHTML=tv?"📦 Bu işten daha önce <b>"+esc(fmt(tv))+" kg</b> kısmi sevk edildi. Buraya <b>yalnız şimdi gelen KALANI</b> yazın; öncekiler kendisi eklenir. Kalan yoksa boş bırakıp kaydedin, iş kapanır.":""}
  {const sS=!duz&&!!window.SU&&SU.stokMu(e)&&SU.yetki();$("dpStL").classList.toggle("hide",!sS);$("dpHzL").classList.toggle("hide",sS);$("dpElL").classList.toggle("hide",sS);
    /* v289: «müşteri kendi alacak» işaretli iş sevkiyata düşmez; hazır seçili: depoda beklesin, müşteri gelince «kendisi aldı» */
    const ka=!duz&&!sS&&!!e.kendiAl,W=$("dpElW"),bk=$("dpBk").closest("label"),yz=(l,b,s)=>{l.querySelector("b").textContent=b;l.querySelector("small").textContent=s};
    if(ka)W.insertBefore(bk,W.querySelector("label"));else W.appendChild(bk);
    yz(bk,ka?"🤝 Müşteri gelip alacak, depoda beklesin":"📦 Şimdilik depoda beklesin",ka?"İş emrinde böyle işaretli. Müşteri gelince Üretim › BİTEN’deki kartta «Müşteri kendisi aldı»ya basın.":"Üretim › BİTEN'de durur, sonra aktarılır.");
    yz($("dpElL"),ka?"🤝 Müşteri şimdi aldı":"🤝 Müşteri kendisi / şoförü alacak","Sevkiyata girmez, doğrudan Dosyalar'a geçer.");
    $(sS?"dpSt":ka?"dpBk":"dpHz").checked=true} /* v264: müşterisi STOK → stoğa */
  if(on)on.forEach(x=>{const k=f=>$("dpRows").querySelector(`[data-i="${x.i}"][data-f="${f}"]`);if(k("kg")){k("kg").value=x.kg||"";k("paket").value=x.paket||""}});
  $("dpElW").classList.toggle("hide",duz||!modGor("sevk"));$("dpOk").textContent=duz?"✏️ Düzeltmeyi kaydet":"✓ Kaydet";
  $("dDepo").dataset.tsk=e.id+(duz?"-duz":"");$("dDepo").showModal();
}
$("dpNo").onclick=()=>$("dDepo").close();
/* v298: depo girişinden sonra da 15 sn «↩ Geri al» (geri alma yetkisi olana; kısmi sevkli işte kartındaki iptal kullanılır) */
const dpCubuk=(e,m)=>{if(e.teslimK||!islemYap("geriAl")||!window.geriCubuk)return false;geriCubuk(m,()=>depoGeri(e.id));return true};
$("dpOk").onclick=async()=>{
  const e=depoE;if(!e)return;const n=Math.max(icols(e).length,1),K=[];let tk=0,tp=0;
  const v=(i,f)=>$("dpRows").querySelector(`[data-i="${i}"][data-f="${f}"]`).value;
  for(let i=0;i<n;i++){const kg=parseFloat(String(v(i,"kg")).replace(",","."))||0,pk=parseInt(v(i,"paket"))||0;
    if(kg<0||pk<0){$("dpE").textContent="Değerler 0 veya daha büyük olmalı.";return}
    K.push({kg,paket:pk});tk+=kg;tp+=pk}
  const TK=!depoDuz&&e.teslimK||null;let bosK=!!TK&&tk<=0&&tp<=0;
  if(tk<=0&&tp<=0&&!bosK){$("dpE").textContent="En az bir sütuna kg veya paket yazın.";return}
  if(bosK&&!confirm("Kalan mal yok; iş emri kısmi sevklerle tamamlandı olarak KAPATILSIN mı?"))return;
  /* v298: aynı malın ikinci kez yazılması ve yazım yanlışı (108 kg / 108 paket, siparişten çok farklı) kaydetmeden sorulur */
  let devam=false;
  if(!bosK&&TK&&ayniMal(e,K)){const o=Object.values(e.teslimK).reduce((a,x)=>a+(+(x&&x.kg)||0),0),c=await sor({v:'<span style="font-size:44px">⚖️</span>',b:"Bu mal zaten yazılmış",a:"Kısmi sevkte "+fmt(o)+" kg verilmiş, şimdi yine "+fmt(tk)+" kg yazdınız. Aynı mal mı?",u:["Ayrı mal derseniz toplam "+fmt(o+tk)+" kg olur."],e:"Aynı mal, işi kapat",y:"➕ Hayır, bu ayrı mal, topla",h:"Vazgeç"});
    if(!c)return;if(c!=="yan"){K.forEach(x=>{x.kg=0;x.paket=0});tk=0;tp=0;bosK=true}}
  else if(!bosK){const U=miktarUyari(e,depoDuz?K.map((x,i)=>{const t=(e.teslimK||{})[i]||{};return{kg:x.kg-(+t.kg||0),paket:x.paket}}):K);
    if(U.length){const az=!depoDuz&&miktarAz(e,K)&&ksOlur(e),c=await sor({v:'<span style="font-size:44px">⚖️</span>',b:"Miktara bir daha bakın",a:e.no+" · "+(e.musteri||"-"),u:U,e:"Doğru, kaydet",y:az?"📦 Devamı gelecek (kısmi sevk)":"",h:"Düzelteyim"});if(!c)return;devam=c==="yan"}}
  $("dpOk").disabled=true;
  try{
    if(devam){await isTaze(e,"depo");const son=await kismiYaz(e.id,K.map((x,i)=>({i,kg:x.kg,paket:x.paket,c:icols(e)[i]||{}})).filter(x=>x.kg>0||x.paket>0));$("dDepo").close();ksCubuk(e,tk,son);$("dpOk").disabled=false;return}
    if(!depoDuz)await isTaze(e,"depo");
    const TSd=firebase.database.ServerValue.TIMESTAMP,up={},tkr=Math.round(tk*1000)/1000;
    if(depoDuz){ /* v199: yanlış depo girişini düzelt (yalnız yönetici; aktarılmamış, kısmi teslim yapılmamış iş) */
      const od=(e.log&&e.log.depo)||{};
      {const az=Object.keys(e.teslimK||{}).filter(i=>{const t=e.teslimK[i]||{},k=K[i]||{kg:0,paket:0};return k.kg<(+t.kg||0)-0.0005||k.paket<(+t.paket||0)});if(az.length){$("dpE").textContent="Toplam, daha önce sevkiyata verilenden az olamaz ("+az.map(i=>(+i+1)+". ölçü: "+fmt(e.teslimK[i].kg)+" kg").join(", ")+").";$("dpOk").disabled=false;return}}
      up["isEmirleri/"+e.id+"/log/depo"]={kg:tkr,paket:tp,kalem:K,kim:od.kim||ad(),zaman:od.zaman||TSd,duz:{kg:+od.kg||0,paket:+od.paket||0,kim:ad(),zaman:TSd}};
      hrkEk(up,e.id,{tur:"depoduz",kg:tkr,paket:tp});await db.ref().update(up);$("dDepo").close();depoDuz=false;
      toast("✓ Depo girişi düzeltildi: "+fmt(tkr)+" kg (eskisi "+fmt(+od.kg||0)+" kg)");$("dpOk").disabled=false;return}
    up["isEmirleri/"+e.id+"/asama"]="bitti";up["isEmirleri/"+e.id+"/bekleAktar"]=true;
    /* v214: depo kaydı = şimdi gelen + daha önce kısmi verilen (depoKalem() verileni düşer, kalan kalır) */
    const KT=TK?Array.from({length:Math.max(K.length,...Object.keys(TK).map(i=>+i+1))},(_,i)=>{const k=K[i]||{kg:0,paket:0},t=TK[i]||{};return{kg:Math.round((k.kg+(+t.kg||0))*1000)/1000,paket:k.paket+(+t.paket||0)}}):K,
          Tkg=Math.round(KT.reduce((a,x)=>a+x.kg,0)*1000)/1000,Tpk=KT.reduce((a,x)=>a+x.paket,0);
    if(bosK&&modGor("sevk")){up["isEmirleri/"+e.id+"/aktarildi"]=true;up["isEmirleri/"+e.id+"/aktarTarih"]=TSd}
    up["isEmirleri/"+e.id+"/log/depo"]={kg:Tkg,paket:Tpk,kalem:KT,kim:ad(),zaman:TSd};
    hrkEk(up,e.id,{tur:"ileri",kimden:"depo",kime:"bitti",kg:tkr,paket:tp});
    await db.ref().update(up);if(window.ileriNot&&!bosK)ileriNot(e,"depo","bitti");
    $("dDepo").close();
    if(bosK)toast("✓ "+e.no+" kapatıldı (tamamı kısmi sevklerle verildi)");
    else if($("dpSt").checked&&window.SU&&SU.yetki())SU.girisAc(Object.assign({},e,{asama:"bitti",bekleAktar:true,log:Object.assign({},e.log,{depo:{kg:Tkg,paket:Tpk,kalem:KT}})})); /* v264 */
    else if($("dpEl").checked&&modGor("sevk")){
      const P=K.map((x,i)=>({i,kg:x.kg,paket:x.paket,c:icols(e)[i]||{}})).filter(x=>x.kg>0||x.paket>0);
      toast("✓ BİTEN'e alındı. Şimdi elden teslim bilgisini girin.");
      eldenAc(Object.assign({},e,{asama:"bitti",bekleAktar:true,log:Object.assign({},e.log,{depo:{kg:Tkg,paket:Tpk,kalem:KT}})}),P)
    }else if($("dpHz").checked&&modGor("sevk")){ /* v224: tek adımda sevkiyata hazır */
      const e2=Object.assign({},e,{asama:"bitti",bekleAktar:true,log:Object.assign({},e.log,{depo:{kg:Tkg,paket:Tpk,kalem:KT}})});
      if(window.tAks&&window.tAks("aktar",e2))toast("✓ Depoya girdi. Sevkiyata aktarılmadı; Üretim › BİTEN'de bekliyor.");
      else{await hazirYap(e2);dpCubuk(e,"✓ "+e.no+" sevkiyata hazır: "+fmt(Tkg)+" kg · "+Tpk+" paket")}
    }else{if(!dpCubuk(e,"✓ "+e.no+" depoya girdi, BİTEN'de bekliyor"))toast(e.kendiAl?"✓ Depoya girdi. Müşteri gelince BİTEN'deki kartta «Müşteri kendisi aldı»ya basın.":"✓ Depoya girdi. Üretim › BİTEN'de bekliyor.");if(!(window.SU&&SU.stokMu(e)))waOner("✅ Üretim bitti","✅ *"+e.no+" üretimi bitti — depoya girdi*\nMüşteri: "+(e.musteri||"-")+"\nToplam: "+fmt(tkr)+" kg · "+fmt(tp)+" paket")}
  }catch(err){$("dpE").textContent=errText(err)}
  $("dpOk").disabled=false;
};
/* Önceki iş emrinden sonraki seri no: MG-0945 -> MG-0946 */
function iNext(){
  /* v227: herkes kendi serisinden devam eder (Muhasebe'de biri MG-…, diğeri AS-… kullanıyor); ilk kez açan son açılanın serisini alır */
  const ben=isE.find(x=>x.ekleyenUid===user.uid&&/\d$/.test(x.no||""))||isE[0],son=ben&&ben.no;const m=son&&String(son).match(/^(.*?)(\d+)$/);if(!m)return"";
  let n=+m[2];const mk=x=>m[1]+String(x).padStart(m[2].length,"0");
  while(isE.some(x=>x.no===mk(n+1)))n++;return mk(n+1);
}
/* Aynı seri no'lu kayıt var mı? Varsa NEREDE olduğunu söyler (aşama, müşteri, tarih) — «silmiştim» şaşkınlığını çözmek için (v116) */
function isVarMesaj(no,haric){
  no=String(no||"").trim().toUpperCase();if(!no)return "";
  const L=isE.filter(x=>String(x.no||"").trim().toUpperCase()===no&&x.id!==haric);if(!L.length)return "";
  return "Bu seri no ("+no+") zaten kayıtlı: "+L.map(e=>(e.musteri||"-")+" · aşama: "+(ASL[e.asama]||e.asama||"?")+(e.aktarildi?" · HAZIR ÜRÜNLERE AKTARILMIŞ (listelerde gizli)":"")+(e.spTarih?" · "+e.spTarih:"")+(e.ekleyen?" · ekleyen: "+e.ekleyen:"")).join(" || ")+". Bulmak için İş emirleri / Üretim sayfasındaki arama kutusuna «"+no+"» yazın (aktarılmış kayıtlar yalnız aramada görünür); silmek için kartındaki 🗑️ Sil'e basın."}
/* v285: telefonda yalnız son 300 iş durur; daha eski bir işin numarası ya da aynı anda başkasının açtığı iş sunucudan da aranır (internet yoksa 3 sn beklenir, geçilir) */
async function isVarSunucu(no,haric){try{const v=await Promise.race([db.ref("isEmirleri").orderByChild("no").equalTo(no).limitToFirst(3).once("value").then(s=>s.val()),new Promise(r=>setTimeout(()=>r(null),3000))]);
  const k=Object.keys(v||{}).find(x=>x!==haric);if(!k)return"";const e=v[k];return"Bu seri no ("+no+") zaten kayıtlı: "+(e.musteri||"-")+" · aşama: "+(ASL[e.asama]||e.asama||"?")+(e.spTarih?" · "+e.spTarih:"")+(e.ekleyen?" · ekleyen: "+e.ekleyen:"")+". Başka bir numara yazın."}catch(e){return""}}
/* Geçmiş girişlerden öneri listeleri (yazdıkça filtrelenir) */
function iDL(){
  const uniq=a=>{const s=new Set(),o=[];a.forEach(v=>{v=String(v==null?"":v).trim();const k=v.toLowerCase();if(v&&!s.has(k)){s.add(k);o.push(v)}});return o};
  const mk=(f,a)=>`<datalist id="dl_${f}">${a.map(v=>`<option value="${esc(v)}">`).join("")}</datalist>`;
  const top=["musteri","isAdi","stok","fx","formul","urunAdi","renk"],col=["en","mikron","korona","boy"];
  $("iDL").innerHTML=top.map(f=>mk(f,uniq(isE.flatMap(e=>(f==="urunAdi"||f==="renk")?[...icols(e).map(c=>c[f]),e[f]]:[e[f]])))).concat(col.map(f=>mk(f,uniq(isE.flatMap(e=>icols(e).map(c=>c[f])))))).join("");
  [["iMu","musteri"],["iAdi","isAdi"],["iSt","stok"],["iFx","fx"],["iFo","formul"]].forEach(([i,f])=>$(i).setAttribute("list","dl_"+f));
}
/* ===== Notlar: madde madde ===== */
const notL=t=>String(t==null?"":t).split("\n").map(x=>x.trim().replace(/^•\s*/,"")).filter(Boolean);
const notHtml=t=>{const a=notL(t);return a.length>1?"<br>"+a.map(x=>"• "+esc(x)).join("<br>"):esc(a[0]||"")};
const notP=t=>{const a=notL(t);return a.length>1?'<div style="text-align:left">'+a.map(x=>"• "+esc(x)).join("<br>")+"</div>":esc(a[0]||"-")};
function notRow(el,val,ph){
  const r=document.createElement("div");r.style.cssText="display:flex;gap:6px;margin-bottom:4px";
  const i=document.createElement("input");i.type="text";i.value=val||"";i.maxLength=200;i.placeholder=ph||"Madde";i.style.cssText="flex:1;min-width:0";
  const x=document.createElement("button");x.type="button";x.textContent="✖";x.setAttribute("aria-label","Maddeyi kaldır");x.style.cssText="width:36px;border:0;border-radius:8px;background:#e71d36;color:#fff;font-weight:900;cursor:pointer";
  x.onclick=()=>{if(el.querySelectorAll("input").length>1)r.remove();else i.value=""};
  i.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();const n=notRow(el,"");n.querySelector("input").focus()}};
  r.append(i,x);el.insertBefore(r,el.querySelector(".nadd"));return r;
}
function notSet(id,txt){
  const el=$(id),a=notL(txt);
  if(!el&&(id==="iNtU"||id==="iNtB")){/* v154: ortak not yok → foto/Mikro okumadan gelen not, dolu ölçülerin kendi not kutusuna */
    const f=id==="iNtU"?"notU":"notB",t=a.join(" · ");if(!t){document.querySelectorAll(`#iCols [data-f="${f}"]`).forEach(i=>{if(!i.value.trim())i.value="-"});return}
    [0,1,2].forEach(n=>{const q=x=>document.querySelector(`#iCols [data-c="${n}"][data-f="${x}"]`),i=q(f);if(!i)return;
      const dolu=(q("kg")&&q("kg").value.trim())||(q("en")&&q("en").value.trim());if(dolu&&(!i.value.trim()||i.value.trim()==="-"))i.value=t});return}
  el.innerHTML="";
  const b=document.createElement("button");b.type="button";b.className="btn b6 nadd";b.textContent="+ Madde ekle";b.style.cssText="padding:6px;margin-bottom:4px";
  b.onclick=()=>notRow(el,"").querySelector("input").focus();el.appendChild(b);
  (a.length?a:[""]).forEach((v,k)=>notRow(el,v,k===0?el.dataset.ph:"Madde"));
}
const notGet=id=>[...$(id).querySelectorAll("input")].map(i=>i.value.trim()).filter(Boolean).join("\n");
/* ===== Sevkiyat / Dosyalar: iş emri formu birebir görünsün =====
   Hazır ürünlere aktarırken formun kopyası (fiyat HARİÇ) urunler kaydına yazılır; Dosyalar'a taşınınca kayıtla birlikte gider. */
function isSnap(e){const s={};["no","musteri","isAdi","stok","fx","spTarih","formul","notU","baskiVar","urunAdi","renk","notB","siparis","log"].forEach(k=>{if(e[k]!==undefined&&e[k]!==null)s[k]=e[k]});return JSON.parse(JSON.stringify(s))}
function isFormBul(u){return u&&(u.isFormu||(u.isEmriId&&isE.find(x=>x.id===u.isEmriId)))||null}
function isLogHtml(e){return Object.entries(e.log||{}).map(([k,v])=>`<div class="who">${esc(ASL[k]||k)}: ${v.kg!=null?esc(fmt(v.kg))+" kg":""}${v.paket?(v.kg!=null?" · ":"")+esc(fmt(v.paket))+" adet":""}${v.kim||v.zaman?(v.kg!=null||v.paket?" — ":"")+esc(v.kim||"")+(v.zaman?" · "+esc(zamanTR(v.zaman)):""):""}${k==="depo"&&Array.isArray(v.kalem)?"<br>"+v.kalem.map((x,i)=>{const c=icols(e)[i]||{};return esc([i+1,c.en,c.boy].filter(v=>v!==undefined&&v!==null&&String(v).trim()!=="").join(" - ")+": "+fmt(x&&x.kg)+" kg · "+fmt(x&&x.paket)+" paket")}).join("<br>"):""}</div>`).join("")}
function isFormKutu(u){const e=isFormBul(u);if(!e)return"";let f="";try{f=`<div class="isf">${isForm(e,islemYap("fiyat"))}</div>`}catch(er){return""}return f+isLogHtml(e)}
/* ===== YAZDIRMA: A4 yatay, yan yana 2 adet üretim iş takip formu ===== */
function isForm(e,fy,tk){
  /* v156: Excel'deki MAG AMBALAJ formu düzeni — çerçeve SABİT (her satırın yüksekliği mm olarak sabit),
     yazı her hücrede kutuya sığacak şekilde büyür/küçülür (isfFit). Orijinal logo sol üstte. */
  const C=icolsTum(e),X=i=>C[i]||null,U=v=>esc(v||"-"),
    tkOn=!!tk&&TIKAS.includes(e.asama)&&icols(e).length>1,tkT=(e.tik&&e.tik[e.asama])||{},tkOk=tkOn&&asamaYap(e.asama),
    kutu=i=>{if(!tkOn||!X(i)||X(i)._bos)return"";const t=tkT[i];return `<button type="button" class="ftk${t?" on":""}" ${tkOk?`data-a="tik" data-i="${i}" data-id="${esc(e.id)}"`:"disabled"} title="${t?esc((t.kim||"")+" ✓"):"Bitti ise tik koy"}">${t?"✓":""}</button>`},
    fyN=x=>esc((+x).toLocaleString("tr-TR",{maximumFractionDigits:4})),fyP=PB[e.paraBirimi]||"₺",
    fyS=Object.entries(e.fiyatS||{}).filter(([i,x])=>+x>0&&X(+i)&&!X(+i)._bos).sort((a,b)=>a[0]-b[0]),
    /* v176: ölçüye ayrı fiyat varsa «1.Ö 45 | 3.Ö 50 ₺»; ana fiyat yazılıysa başta durur, ayrı fiyatı olmayan ölçüler onu kullanır */
    fyT=fy&&(e.fiyat>0||fyS.length)?`${e.fiyat>0?fyN(e.fiyat)+" "+fyP:""}${fyS.length?(e.fiyat>0?" · ":"")+fyS.map(([i,x])=>(+i+1)+".Ö: "+fyN(x)).join(" | ")+" "+fyP:""}${/^F/i.test(e.fx||"")?` <small>${e.kdvDahil?"KDV DAHİL":"+ KDV"}</small>`:""}`:"",
    genN=f=>notL(e[f]).join(" · "),nV=(c,f)=>{const v=String((c&&c[f])??"").trim();return v?v:genN(f)?genN(f):(c&&c[f]==="")?"":"-"},
    K=ISF_K,H=h=>(h*K).toFixed(2)+"mm",
    /* hücre: içerik sabit yükseklikli kutuda; mx = en büyük yazı (pt) */
    td=(h,html,o={})=>`<${o.th?"th":"td"}${o.cs?` colspan="${o.cs}"`:""}${o.rs?` rowspan="${o.rs}"`:""}${o.cl?` class="${o.cl}"`:""}><div class="fx"${o.g?` data-g="${o.g}"`:""} data-mx="${o.mx||(o.th?11:16)}" style="height:${H(h)}"><span class="t">${html}</span></div></${o.th?"th":"td"}>`,
    th=(h,t,o={})=>td(h,t,Object.assign({th:1},o.mx?{}:{g:"lb"},o)),
    cols='<colgroup><col style="width:20%">'+'<col style="width:21%"><col style="width:6%">'.repeat(3)+'</colgroup>',
    k3=(h,fn,mx,b)=>[0,1,2].map(i=>td(h,fn(X(i),i),{cs:2,cl:"v"+(b?" b":""),mx})).join(""),
    pair=(h,f,u)=>[0,1,2].map(i=>{const c=X(i),br=f==="kg"&&MBR[c&&!c._bos?c.br:isBr(e)],v=br?(c&&+c.mik>0?fmt(c.mik):""):c&&c[f]?(f==="kg"?fmt(c.kg):c[f]):"";return td(h,(br&&c&&+c.tkg>0?`<span class="mks">${v?esc(v):"-"}<small>≈${esc(fmt(c.tkg))} kg</small></span>`:v?esc(v):"-")+(f==="kg"?kutu(i):""),{cl:"v b"})+td(h,br?br[0].toLocaleUpperCase("tr")+br.slice(1):u,{cl:"u",mx:8})}).join(""),
    tr=r=>`<tr>${r}</tr>`,
    R=ISF_H;
  return `<div class="pf pf2">
  <div class="hdr2" style="height:${H(R.hdr)}"><img class="lgi" src="${window.MAG_LOGO||""}" alt="mag ambalaj"><div class="snw"><div class="sn"><small>SERİ NO:</small><b>${esc(e.no||"")}</b></div>${e.no?`<div class="pq">${isQrSvg(e.no,1)}</div>`:""}</div></div>
  <table class="px2">${'<colgroup><col style="width:20%"><col style="width:44%"><col style="width:15%"><col style="width:21%"></colgroup>'}
  ${tr(td(R.tt,`<small>TERMİN:</small><br>${e.termin?esc(trDate(e.termin)):"-"}`,{cl:"v tm2",mx:10})+td(R.tt,"ÜRETİM İŞ TAKİP FORMU",{cs:2,cl:"tt2",mx:16})+td(R.tt,`<small>SP. NO:</small><br>${U(e.spNo)}`,{cl:"v tm2",mx:10}))}
  ${tr(th(R.mus,"MÜŞTERİ :")+td(R.mus,U(e.musteri)+(e.kendiAl?" <small>(KENDİ ALACAK)</small>":""),{cl:"v",mx:15})+th(R.mus,"SP.<br>TARİHİ:",{mx:8.5})+td(R.mus,esc(trDate(e.spTarih)),{cl:"v",mx:13}))}
  ${tr(th(R.isa,"İŞİN ADI :")+td(R.isa,U(e.isAdi),{cl:"v",mx:15})+(fy?th(R.isa,"F/X :",{mx:8.5})+td(R.isa,U(e.fx),{cl:"v",mx:13}):th(R.isa,"")+td(R.isa,"",{cl:"v"})))}
  ${fyT?tr(th(2*R.stk,"STOK ADI :",{rs:2})+td(2*R.stk,U(e.stok),{rs:2,cl:"v",mx:13})+th(R.stk,"FİYAT :",{mx:8.5})+td(R.stk,fyT,{cl:"v",mx:12}))+tr(th(R.stk,"KLİŞE :",{mx:8.5})+td(R.stk,U(e.klise||"-"),{cl:"v",mx:11}))
      :tr(th(2*R.stk,"STOK ADI :",{rs:2})+td(2*R.stk,U(e.stok),{rs:2,cl:"v",mx:13})+th(2*R.stk,"KLİŞE :",{rs:2,mx:8.5})+td(2*R.stk,U(e.klise||"-"),{rs:2,cl:"v",mx:11}))+"<tr></tr>"}
  </table>
  <table class="px2">${cols}
  ${tr(th(R.sip,"SİPARİŞ<br>MİKTARI :")+pair(R.sip,"kg","Kg"))}
  ${tr(th(R.frm,"ÜRÜN<br>FORMÜLÜ :")+td(R.frm,U(e.formul),{cs:6,cl:"v b",mx:17}))}
  ${tr(th(R.std,"EN :")+k3(R.std,c=>c&&c.en?esc(c.en):"-",null,1))}
  ${tr(th(R.std,"MİKRON :")+pair(R.std,"mikron","µ"))}
  ${tr(th(R.std,"KORONA :")+k3(R.std,c=>c&&c.korona?esc(c.korona):"-"))}
  ${tr(th(R.not1,"NOT :<br>ETİKET :")+k3(R.not1,c=>c?esc(nV(c,"notU")):"-",13,1))}
  ${tr(td(R.hd,"BASKI - KESİM İŞ TAKİP FORMU",{cs:7,cl:"tt2",mx:15}))}
  ${tr(th(R.std,"ÜRÜN ADI :")+k3(R.std,c=>c?U(c.urunAdi||(c._bos?"":e.urunAdi)):"-"))}
  ${tr(th(R.std,"BOY/KAZAN :")+k3(R.std,c=>c&&c.boy?esc(c.boy):"-"))}
  ${tr(th(R.std,"BASKI RENGİ :")+k3(R.std,(c,i)=>c?U(c.renk||(i===0?e.renk:"")):"-"))}
  ${tr(th(R.not2,"NOT :")+k3(R.not2,c=>c?esc(nV(c,"notB")):"-",13,1))}
  </table>
  <table class="px2 pk2">${cols}
  ${tr(th(R.pk,"PAKET/KG :",{mx:10})+[0,1,2].map(i=>{const c=X(i),v=c&&String(c.paketKg||"").trim();return td(R.pk,v?esc(v):"&nbsp;",{cs:2,cl:"v",mx:14})}).join(""))}
  </table>
  </div>`;
}
/* v156: satır yükseklikleri (mm, toplam ≈ 196 mm × ISF_K) — çerçeve bunlarla sabit */
const ISF_H={hdr:16,tt:8,mus:11,isa:8.5,stk:6.5,sip:10,frm:8.5,std:8.5,not1:17,hd:7.5,not2:16,pk:9},ISF_K=1.1;
/* v156: her hücrede yazıyı kutuya sığan EN BÜYÜK boyuta getir (toplu ikili arama, az ölçüm) */
function isfFit(root){
  const F=[...root.querySelectorAll(".fx")].filter(x=>x.clientHeight>0);if(!F.length)return false;
  const T=F.map(x=>x.firstElementChild),lo=F.map(()=>4.5),hi=F.map(x=>+x.dataset.mx||14);
  const tas=i=>{const f=F[i],t=T[i];return t.offsetHeight>f.clientHeight+.5||t.scrollWidth>t.clientWidth+.5};
  F.forEach((f,i)=>f.style.fontSize=hi[i]+"pt");
  const ok=F.map((f,i)=>!tas(i));
  for(let r=0;r<7;r++){const A=[];F.forEach((f,i)=>{if(ok[i])return;const m=(lo[i]+hi[i])/2;A.push([i,m]);f.style.fontSize=m+"pt"});if(!A.length)break;
    A.forEach(([i,m])=>{if(tas(i))hi[i]=m;else lo[i]=m})}
  F.forEach((f,i)=>{if(!ok[i])hi[i]=lo[i];f.style.fontSize=hi[i]+"pt"});
  /* aynı gruptaki hücreler (sol sütun başlıkları) aynı boyda: en küçüğü */
  const G={};F.forEach((f,i)=>{const g=f.dataset.g;if(g)G[g]=Math.min(G[g]??99,hi[i])});F.forEach(f=>{const g=f.dataset.g;if(g)f.style.fontSize=G[g]+"pt"});return true}
function isYazdir(e){
  const h=isForm(e),P=$("prn");
  P.innerHTML=`<div class="prow">${h}<div class="pcut"></div>${isForm(e,islemYap("fiyat"))}</div>`;
  /* v156: çerçeve sabit; her hücrenin yazısı kendi kutusuna sığdırılır (ekranda, yazdırma boyutunda ölçülür) */
  P.classList.add("meas");P.querySelectorAll(".pf").forEach(f=>isfFit(f));P.classList.remove("meas");
  const t=document.title;document.title=(e.no||"is-emri")+" - iş takip formu";
  window.onafterprint=()=>{document.title=t;P.innerHTML=""};
  setTimeout(()=>window.print(),150);
}
const canIsAc=()=>!!rec&&(rec.yonetici===true||islemYap("isAc")); /* adım 1: tablodan okunur, sonuç eskisiyle aynı */
const PB={TRY:"₺",USD:"$",EUR:"€"};
function iAc(e){
  if(e&&islemYap("fiyat")&&!iFiyOk){toast("Fiyatlar yükleniyor, birkaç saniye sonra yeniden deneyin.");return} /* boş fiyatla açılıp kayıtlı fiyatın silinmesi önlenir */
  iEdit=e||null;const v=e||{},C=e?icolsTum(e):[];$("iT").textContent=e?"İş emrini düzenle":"Yeni iş emri";$("iGet").style.display=e?"none":"";$("iE").textContent="";
  [["iNo","no"],["iMu","musteri"],["iAdi","isAdi"],["iSt","stok"],["iFx","fx"],["iFo","formul"]].forEach(([i,f])=>$(i).value=v[f]||"");
  if(!e)$("iNo").value=iNext();iDL();
  $("iTr").value=v.spTarih||bugun();$("iTermin").value=v.termin||"";$("iSpNo").value=v.spNo||"";$("iBv").checked=!!v.baskiVar;$("iKy").checked=!!v.kesimYok;$("iKa").checked=!!v.kendiAl;delete $("iKa").dataset.el;delete $("iKa").dataset.oto;$("iKl").value=v.klise||"";
  $("iFyW").classList.toggle("hide",!islemYap("fiyat"));$("iFyL").textContent=islemYap("fiyat")?"FİYAT :":"";$("iPb").value=PB[v.paraBirimi]?v.paraBirimi:"TRY";$("iFy").value=v.fiyat!=null?String(v.fiyat).replace(".",","):"";
  {const fs=v.fiyatS||{};let var_=false;[0,1,2].forEach(n=>{const x=fs[n];$("iFyS"+n).value=x>0?String(x).replace(".",","):"";if(x>0)var_=true});$("iFySW").classList.toggle("hide",!var_);$("iFySB").textContent=var_?"− Gizle":"＋ Ölçüye ayrı fiyat"}
  {const sx=$("iFx");[...sx.options].forEach(o=>{if(o.dataset.ek)o.remove()});
   if(v.fx&&v.fx!=="X-PEŞİN"&&v.fx!=="F-PEŞİN"&&v.fx!=="-"){const o=document.createElement("option");o.value=o.textContent=v.fx;o.dataset.ek="1";sx.appendChild(o)}
   sx.value=v.fx||"X-PEŞİN";
   $("iKd").checked=v.fiyat!=null?!v.kdvDahil:sx.value==="F-PEŞİN";iKdUI()}
  {const gN=f=>notL(v[f]).join(" · ");document.querySelectorAll("#iCols [data-c]").forEach(i=>{const k=+i.dataset.c,c=C[k]||{},f=i.dataset.f,nt=f==="notU"||f==="notB";i.value=(f==="kg"&&MBR[c.br]?c.mik||"":c[f])??(f==="urunAdi"&&((C[k]&&!C[k]._bos)||k===0)?v.urunAdi||"":f==="renk"&&k===0?v.renk||"":nt?(gN(f)||"-"):"")})}
  $("iBr").value=(C.find(c=>c&&MBR[c.br])||{}).br||"kg";iBrUI();
  iQrGuncelle();if(window.makFormCiz)makFormCiz(v);$("iDlg").dataset.tsk=e&&e.id||"yeni";$("iDlg").showModal();
}
if(window.taslakEk)taslakEk("iDlg",{ad:"iş emri",dugme:"iAdd",ozet:v=>v.f.iMu&&v.f.iMu[1],sonra:()=>{if($("iMu").value.trim())$("iKa").dataset.el="1";iKdUI();iBrUI();iQrGuncelle();const f=[0,1,2].some(n=>$("iFyS"+n).value.trim());$("iFySW").classList.toggle("hide",!f);$("iFySB").textContent=f?"− Gizle":"＋ Ölçüye ayrı fiyat";if(window.makFormTazele)makFormTazele()}});
$("iAdd").onclick=()=>{if(!canIsAc())return toast("Yeni iş emrini sadece muhasebe, depo görevlisi ve yönetici açabilir.");iAc(null)};
$("iNo2").onclick=()=>$("iDlg").close();
/* v300: birim seçimi — KG dışında «yaklaşık kg» satırı açılır, fiyat kutusu hangi birimin fiyatı olduğunu söyler */
const iBrUI=()=>{const b=$("iBr").value||"kg",A={kg:"Kg",adet:"Adet",koli:"Koli"}[b];$("iBr").classList.toggle("sec",b!=="kg");$("iTkR").classList.toggle("hide",b==="kg");
  document.querySelectorAll('#iCols [data-f="kg"]').forEach(i=>{i.placeholder=A;if(b==="kg")i.setAttribute("list","dl_kg");else i.removeAttribute("list")});$("iFy").placeholder=b==="kg"?"Fiyat":A+" fiyatı"};
window.iBrSec=b=>{$("iBr").value=MBR[b]||"kg";iBrUI()};
$("iBr").onchange=iBrUI;
/* v153: KDV yalnız faturalı (F-…) işte; X-PEŞİN'de +KDV kutusu gizli ve yazdırmada KDV yazmaz */
const iKdUI=()=>{const f=/^F/i.test($("iFx").value||"");$("iKd").closest("label").style.display=f?"":"none";if(!f)$("iKd").checked=false};
$("iFx").onchange=()=>{$("iKd").checked=/^F/i.test($("iFx").value||"");iKdUI()};
/* v243: adında BASKILI yazan ya da baskı rengi girilmiş işte baskı aşaması yoksa (iş matbaaya uğramadan kesime geçer) → kayıtta sorulur, panelde «Kontrol edilecek fişler»de çıkar */
function baskiSup(e){if(e.baskiVar)return"";const st=String(e.stok||"").toLocaleUpperCase("tr");if(/BASKISIZ/.test(st))return"";
  if(/(^|[^A-ZÇĞİÖŞÜ])BASKILI/.test(st))return"Stok adında BASKILI yazıyor";
  const r=(Array.isArray(e.siparis)?e.siparis:Object.values(e.siparis||{})).map(c=>String((c&&c.renk)||"").trim()).filter(x=>x&&x!=="-"&&!/BASKISIZ|YOK/i.test(x));return r.length?"Baskı rengi yazılmış ("+[...new Set(r)].join(", ").slice(0,40)+")":""}
/* v246: «Tamam / İptal» okunmadan geçiliyordu (AS-7061) → iki büyük düğme; birine basmadan iş emri kaydedilmez. Dönen: "var" | "yok" | null (forma dön) */
function baskiSor(w,no,mus){return new Promise(res=>{let d=$("bkSor");if(!d){d=document.createElement("dialog");d.id="bkSor";d.style.cssText="width:92vw;max-width:430px;border:0;border-radius:14px;padding:16px;margin:auto;inset:0";document.body.appendChild(d)}
  d.innerHTML=`<h3 style="margin:0 0 6px">Bu iş matbaaya gidecek mi?</h3><div class="mut" style="font-size:15px;margin-bottom:10px"><b>${esc(no)}</b> · ${esc(mus||"-")}</div><div class="note" style="margin-bottom:12px">${esc(w)}, ama «Baskılı iş» işaretli değil.</div>
    <button type="button" class="btn b3" style="width:100%;margin:0 0 10px;padding:18px;font-size:19px" data-k="var">🖨️ Matbaaya gidecek</button>
    <button type="button" class="btn b2" style="width:100%;margin:0 0 14px;padding:18px;font-size:19px" data-k="yok">Baskısız iş</button>
    <button type="button" class="btn b6" style="width:100%" data-k="">‹ Forma dön</button>`;
  let c=null;d.onclick=ev=>{const b=ev.target.closest("[data-k]");if(!b)return;c=b.dataset.k||null;d.close()};d.onclose=()=>res(c);d.showModal()})}
$("iOk").onclick=async()=>{let terY="";
  const err=m=>{$("iE").textContent=m},g=id=>$(id).value.trim(),no=g("iNo").toUpperCase();
  if(!no)return err("Seri no gerekli (örn: MG-0945).");
  if(!g("iMu"))return err("Müşteri adı gerekli.");
  const S=[],SL=[],br=MBR[$("iBr").value]||"";[0,1,2].forEach(n=>{const c={};document.querySelectorAll(`#iCols [data-c="${n}"]`).forEach(i=>c[i.dataset.f]=i.value.trim());c.kg=parseFloat(c.kg)||0;
    const tk=parseFloat(c.tkg)||0;delete c.tkg;
    if(c.kg>0||c.en){if(br){c.br=br;c.mik=c.kg;c.kg=0;if(tk>0)c.tkg=tk}S.push(c);SL.push(c)} /* v300 */
    /* v164: kg/en yok ama not, ürün adı vb. yazılmışsa KAYBOLMASIN → formda kendi sütununda görünür (etikete/üretime ebat olarak girmez) */
    else if(Object.keys(c).some(k=>k!=="kg"&&c[k]&&c[k]!=="-")){c._bos=1;SL.push(c)}else SL.push(null)});
  while(SL.length&&!SL[SL.length-1])SL.pop();
  const SK=SL.map(c=>c||{_bos:1}); /* v176: boş bırakılan ara sütun YERİNDE kalır (1. ve 3. doluysa 3. sütun 2.'ye kaymaz) */
  if(!S.length)return err("En az bir ebat için miktar veya en girin.");
  if(iEdit&&iEdit.teslimK){const b=Object.keys(iEdit.teslimK).find(i=>+(iEdit.teslimK[i]||{}).kg>0&&(!SK[i]||SK[i]._bos));if(b!=null)return err((+b+1)+". ölçüden sevkiyata mal verilmiş; bu sütun silinemez.")}
  {const vm=(!iEdit||iEdit.no!==no)?isVarMesaj(no,iEdit&&iEdit.id)||await isVarSunucu(no,iEdit&&iEdit.id):"";if(vm)return err(vm)}
  /* v224: ürün adı «BASKILI» ama baskı kutusu boşsa iş matbaaya uğramadan kesime geçiyordu */
  {const w=baskiSup({stok:g("iSt"),siparis:S,baskiVar:$("iBv").checked});if(w){const c=await baskiSor(w,no,g("iMu"));if(!c)return;if(c==="var")$("iBv").checked=true}}
  /* v288: «17/12/26 TERMİN» yazısı renk ya da not kutusuna yazılıyor, asıl TERMİN kutusu boş kalıyordu (gecikme uyarısı çalışmıyordu) → tarih kendiliğinden TERMİN'e de geçer */
  if(!g("iTermin")){const y=[...document.querySelectorAll('#iCols [data-f="renk"],#iCols [data-f="notU"],#iCols [data-f="notB"]')].map(i=>i.value).join(" | "),t=y.match(/(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4}|\d{2})\s*TERM/i)||y.match(/TERM[İIiı]N[İIiı]?\s*:?\s*(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4}|\d{2})/i);
    if(t){const v=(t[3].length===2?"20":"")+t[3]+"-"+t[2].padStart(2,"0")+"-"+t[1].padStart(2,"0"),dt=new Date(v+"T12:00:00");if(!isNaN(dt)&&dt.getDate()===+t[1]&&Math.abs(dt-Date.now())<4e10){$("iTermin").value=v;terY=v}}}
  const d={no,musteri:g("iMu"),isAdi:g("iAdi"),stok:g("iSt"),fx:g("iFx"),spTarih:g("iTr"),formul:g("iFo"),spNo:g("iSpNo"),klise:g("iKl").slice(0,60),notU:"",baskiVar:$("iBv").checked,kesimYok:$("iKy").checked,urunAdi:(S.find(c=>c.urunAdi)||{}).urunAdi||"",renk:(S.find(c=>c.renk)||{}).renk||"",notB:"",siparis:SK};
  if(!iEdit&&window.kendiVar)kendiVar(); /* v290: müşteri fotoğraftan / mesajdan / Getir ile yazıldıysa da tik gelir */
  {const ka=$("iKa").checked;if(ka!==!!(iEdit&&iEdit.kendiAl))d.kendiAl=ka||null} /* v289: yalnız değiştiyse yazılır */
  {const tm=g("iTermin");if(iEdit?tm!==(iEdit.termin||""):tm)d.termin=tm} /* termin yalnızca değiştiyse yazılır (eski kurallarla uyum) */
  if(islemYap("fiyat")){const fy=parseFloat(g("iFy").replace(",","."));d.fiyat=fy>0?fy:null;d.kdvDahil=!(/^F/i.test(g("iFx"))&&$("iKd").checked);d.paraBirimi=$("iPb").value;
    /* v176: ölçüye (sütuna) ayrı fiyat — boş olan sütun ana fiyatı kullanır */
    const fs={};[0,1,2].forEach(n=>{const x=parseFloat(($("iFyS"+n).value||"").replace(",","."));if(x>0&&SK[n]&&!SK[n]._bos)fs[n]=x});d.fiyatS=Object.keys(fs).length?fs:null}
  /* v238: fiyat alanları iş emrinden ayrılır → isFiyat/{id} */
  let FP=null;if(islemYap("fiyat")){const p={};FIY.forEach(k=>{if(d[k]!=null)p[k]=d[k];delete d[k]});if(fiyVar(p))FP=p}
  /* v298: aynı müşteriye aynı ölçü ve kg son 3 günde açılmışsa kaydetmeden sorulur (aynı sipariş iki kez girilmesin) */
  if(!iEdit){const bd=x=>String(x||"").replace(/\s+/g,"").toLocaleUpperCase("tr"),iz=L=>L.map(c=>[c.en,c.boy,c.mikron,+c.kg||0,c.br,+c.mik||0].map(bd).join("/")).sort().join("|"),z=iz(S),e=isE.find(e=>!e.iptal&&Date.now()-(+e.eklenmeTarihi||0)<3*864e5&&bd(e.musteri)===bd(d.musteri)&&iz(icols(e))===z);
    if(e&&!await sor({v:'<span style="font-size:44px">🧾</span>',b:"Bu sipariş zaten açılmış olabilir",a:e.no+" · "+(e.musteri||"")+" · "+dTam(e.eklenmeTarihi)+" · "+String(e.ekleyen||"").replace(/\s*\(.*$/,""),u:["Müşteri, ölçü ve miktar aynı."],e:"Ayrı sipariş, kaydet",h:"Forma dön"}))return}
  $("iOk").disabled=true;let woMsg=null,yeniId="";
  try{
    if(iEdit){d.duzenleyen=ad();if(!d.baskiVar&&iEdit.asama==="baski")d.asama=d.kesimYok?"depo":"kesim";else if(d.kesimYok&&iEdit.asama==="kesim")d.asama="depo";
      const up={};Object.keys(d).forEach(k=>{up["isEmirleri/"+iEdit.id+"/"+k]=d[k]});
      if(islemYap("fiyat")){const id=iEdit.id,ham=iSon[id]||Object.values(iAkt).map(m=>m[id]).find(Boolean)||{};FIY.forEach(k=>{if(ham[k]!=null)up["isEmirleri/"+id+"/"+k]=null}); /* eski yerdeki kalıntı */
        const sr=o=>JSON.stringify(FIY.map(k=>(o&&o[k])??null));if(sr(FP)!==sr(iFiy[id]))up["isFiyat/"+id]=FP}
      {const M=window.makFormOku?makFormOku(iEdit):{};Object.keys(M).forEach(a=>{up["isEmirleri/"+iEdit.id+"/mak/"+a]=M[a]})}
      hrkEk(up,iEdit.id,d.asama?{tur:"duzenle",kimden:iEdit.asama,kime:d.asama}:{tur:"duzenle"});await db.ref().update(up)}
    else{Object.assign(d,{asama:"ekstruder",asamaT:firebase.database.ServerValue.TIMESTAMP,ekleyen:ad(),ekleyenUid:user.uid,eklenmeTarihi:firebase.database.ServerValue.TIMESTAMP}); /* v294: etiket beklenmez, iş doğrudan ekstrudere düşer */
      {const M=window.makFormOku?makFormOku({}):{};Object.keys(M).forEach(a=>{if(!M[a])delete M[a]});if(Object.keys(M).length)d.mak=M}
      const nk=db.ref("isEmirleri").push().key,up={};up["isEmirleri/"+nk]=d;if(FP)up["isFiyat/"+nk]=FP;hrkEk(up,nk,{tur:"olustur",kime:"ekstruder"});await db.ref().update(up);yeniId=nk;
      woMsg=["🆕 Yeni iş emri "+no,"🆕 *Yeni iş emri "+no+"*\nMüşteri: "+d.musteri+(d.isAdi?"\nİş: "+d.isAdi:"")+(d.stok?"\nStok: "+d.stok:"")+"\nMiktar: "+eMik(d)+(d.baskiVar?"\n🖨️ Baskılı":"")]}
    $("iDlg").close();toast((yeniId?"✓ "+no+" ekstrudere düştü":"İş emri kaydedildi")+(d.kendiAl?" · 🤝 müşteri kendi alacak":"")+(terY?" · teslim tarihi yazıdan alındı: "+trDate(terY):""));
    if(yeniId&&asamaYap("etiket")&&window.geriCubuk)geriCubuk("🏷️ "+no+": etiketi yapılacak",()=>{const y=isBulId(yeniId);if(y)etiketAc(y);else modSec("etiket")},"🏷️ Şimdi hazırla");
  }catch(e){err(errText(e))}
  $("iOk").disabled=false;
};

/* ===== İŞ EMRİ QR: seri no'dan otomatik üretilir (okutunca iş emri açılır) ===== */
function isQrNo(no){return String(no==null?"":no).trim().toUpperCase()}
function isQrUrl(no){return location.href.split(/[?#]/)[0].replace(/index\.html$/,"")+"?is="+encodeURIComponent(isQrNo(no))}
function isQrMat(no){const q=new window.QRLib(-1,0);q.addData(isQrUrl(no));q.make();return q}
function isQrSvg(no,mg){no=isQrNo(no);if(!no)return"";
  const q=isQrMat(no),n=q.getModuleCount(),m=mg||2;let d="";
  for(let r=0;r<n;r++){let c=0;while(c<n){if(q.isDark(r,c)){const b=c;while(c<n&&q.isDark(r,c))c++;d+="M"+(b+m)+" "+(r+m)+"h"+(c-b)+"v1h-"+(c-b)+"z"}else c++}}
  const z=n+2*m;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+z+' '+z+'" shape-rendering="crispEdges" preserveAspectRatio="xMidYMid meet"><rect width="'+z+'" height="'+z+'" fill="#fff"/><path d="'+d+'" fill="#000"/></svg>'}
function isQrPng(no){no=isQrNo(no);if(!no)return;
  const q=isQrMat(no),n=q.getModuleCount(),m=4,s=Math.max(4,Math.floor(600/(n+2*m))),z=(n+2*m)*s,cv=document.createElement("canvas");
  cv.width=cv.height=z;const cx=cv.getContext("2d");cx.fillStyle="#fff";cx.fillRect(0,0,z,z);cx.fillStyle="#000";
  for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))cx.fillRect((c+m)*s,(r+m)*s,s,s);
  cv.toBlob(b=>{if(!b)return toast("QR görseli oluşturulamadı.");const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="QR-"+no.replace(/[^A-Z0-9_-]/g,"_")+".png";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)},"image/png")}
function iQrGuncelle(){
  const no=isQrNo($("iNo").value),w=$("iQrW");
  if(!no){w.style.display="none";$("iQrS").innerHTML="";return}
  try{$("iQrS").innerHTML=isQrSvg(no);w.style.display="flex"}catch(e){w.style.display="none"}}
var iqNo="";
function iqAc(no){no=isQrNo(no);if(!no)return toast("Önce seri no yazın.");
  try{$("qkS").innerHTML=isQrSvg(no)}catch(e){return toast("QR oluşturulamadı.")}
  iqNo=no;$("qkN").textContent=no;$("iqDlg").showModal()}
$("iNo").addEventListener("input",iQrGuncelle);
$("iQrBtn").onclick=()=>iqAc($("iNo").value);
$("qkP").onclick=()=>isQrPng(iqNo);
$("qkX").onclick=()=>$("iqDlg").close();
/* boş yere (pencere dışına) basınca kapat */
["iqDlg","qrDlg"].forEach(id=>{const d=$(id);d.addEventListener("click",ev=>{if(ev.target!==d)return;const r=d.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)d.close()})});

/* ================= BİLDİRİMLER + WHATSAPP =================
   v122: Bildirimler artık kişiye özel ve veritabanında (bildirim.js). Burada yalnız WhatsApp yardımcıları ve
   oturum açılınca/kapanınca çalışan dinleyicilerin başlat/durdur kancaları var. */
const bAyar=()=>{try{return{tel:localStorage.bildTel||"",oner:localStorage.bildOner!=="0",son:+localStorage.bildSon||0}}catch(e){return{tel:"",oner:true,son:0}}};
const bYaz=(k,v)=>{try{localStorage[k]=v}catch(e){}};
function waTel(t){let d=String(t||"").replace(/\D/g,"");if(d.startsWith("00"))d=d.slice(2);
  if(d.length===11&&d[0]==="0")d="9"+d;else if(d.length===10&&d[0]==="5")d="90"+d;return d}
const waUrl=m=>"https://wa.me/"+waTel(bAyar().tel)+"?text="+encodeURIComponent(m);
const mevTxt=k=>{const n=norm(k);return UN.filter(([u])=>u in n.mik).map(([u,l])=>{const g=adKgT(k,u,n.mik[u]);return fmt(n.mik[u])+" "+l+(g?" ("+g+")":"")}).join(" + ")};
function stokWa(L){return "⚠️ *Stok uyarısı*\n"+L.map(k=>"• "+(k.ad||"-")+(k.ebat?" ("+k.ebat+")":"")+": "+mevTxt(k)+" — "+(dur(k)==="no"?"TÜKENDİ":"azalıyor")).join("\n")}
function bildDurdur(){if(window.bilDurdur)window.bilDurdur();if(window.panoDurdur)window.panoDurdur();if(window.etAyarDurdur)window.etAyarDurdur();if(window.talDurdur)window.talDurdur();if(window.tahDurdur)window.tahDurdur();if(window.granKapat)window.granKapat()}
function bildBaslat(){bildDurdur();if(window.etAyarBaslat&&isVeriGor())window.etAyarBaslat();if(window.talBaslat)window.talBaslat();if(window.tahBaslat)window.tahBaslat();
  if(window.bilBaslat)window.bilBaslat(); /* kişiye özel bildirimler (bildirim.js) */
  if(window.panoBaslat)window.panoBaslat() /* yönetici panosu (pano.js) */}
/* v122: giriş, sonraki .js dosyaları (talimat, tahsilat, bildirim, pano…) yüklenmeden ÖNCE biterse onların dinleyicileri hiç başlamıyordu.
   Sayfa tamamen yüklenince, oturum açıksa hepsi bir kez daha (güvenle) başlatılır. */
window.addEventListener("load",()=>{try{if(started&&rec&&rec.onay)bildBaslat()}catch(e){}});
/* İşlem sonrası tek dokunuşla WhatsApp önerisi (wa.me; mesaj düzenlenebilir) */
function waOner(b,m){if(!bAyar().oner)return;$("woT").textContent=b;$("woM").value=m;$("dWo").showModal()}
$("woGonder").onclick=()=>{window.open(waUrl($("woM").value),"_blank");$("dWo").close()};
$("woGec").onclick=()=>$("dWo").close();

formTemizle();modUyg();

/* v176: «＋ Ölçüye ayrı fiyat» aç/kapa (gizlemek değerleri silmez) */
$("iFySB").onclick=()=>{const w=$("iFySW"),ac=w.classList.toggle("hide");$("iFySB").textContent=ac?"＋ Ölçüye ayrı fiyat":"− Gizle";if(!ac)$("iFyS0").focus()};
window.__acildi=1; /* v285: acilis.js bakar; bu satır app.js'in SON satırı kalmalı */
