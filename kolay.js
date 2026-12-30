/* kolay.js — (v224) HER ROLÜN İLK BAKTIĞI YER
   1) Ana menü: düğmelerin altında o bölümde sizi bekleyen iş (canlı sayı), 4'ten çok düğme varsa kutucuk görünümü.
      SIRA (sahibin isteği, herkeste aynı): Yönetici Paneli · Yapay Zekâ · İş emirleri & etiket · Üretim · Sevkiyat · Dosyalar · (sonra diğerleri). İşin fabrikadaki yürüyüş sırası; değiştirme.
   2) Operatör: arıza / vardiya notu / stok düğmeleri tek sırada; işler hemen görünür; altta «Size gelecek işler».
   3) Yönetici › Kullanıcılar: «📲 Davet et» — programı hiç açmamış kişiye bağlantı + kullanıcı adı + kurulum adımları (şifre YAZILMAZ). Bağlantı #k=<kullanıcı adı> ile açılınca giriş ekranında ad dolu gelir.
   Ortak şeyler (app.js): db, user, rec, isAdmin, modGor, asamaYap, opRol, sofor, stokTam, urunler, isE, asOrd, terminGun, icols, esc, fmt, ASL, izgaraAc */
(function(){
  const DEF={};let kim="",son=0,vardi=false;
  const dug=k=>document.querySelector('.menuBtn[data-go="'+k+'"]');
  const yaz=(k,t,n)=>{const b=dug(k);if(!b)return;const s=b.querySelector("small");if(!s)return;if(DEF[k]===undefined)DEF[k]=s.textContent;const y=t||DEF[k];if(s.textContent!==y)s.textContent=y;
    let r=b.querySelector(".mRz");if(!r){r=document.createElement("i");r.className="mRz";b.appendChild(r)}const v=n?(n>99?"99+":String(n)):"";if(r.textContent!==v)r.textContent=v};
  const menuAcik=()=>!$("vMenu").classList.contains("hide");

  /* ---------- 1) menü ---------- */
  async function oku(){
    const y=yRol()||{asama:[]},I={};
    if(isVeriGor())await Promise.all(["etiket","ekstruder","baski","kesim","depo"].map(a=>db.ref("isEmirleri").orderByChild("asama").equalTo(a).once("value").then(s=>{const v=s.val()||{};I[a]=Object.keys(v).map(k=>v[k]).filter(e=>e&&!e.aktarildi)}).catch(()=>{I[a]=[]})));
    isYaz(I);
    if(stokTam()){const s=(await db.ref("siparisler").orderByChild("eklenmeTarihi").limitToLast(200).once("value").catch(()=>null)),v=s&&s.val()||{},b=Object.keys(v).filter(k=>v[k]&&v[k].durum==="bekliyor").length;yaz("stok",b?b+" sipariş yolda":"",0)}
    if(sofor())yaz("stok","Streç film, boş koli ve masura sayımı",0)}
  function isYaz(I){const n=a=>(I[a]||[]).length;
    const HP=Object.keys(I).reduce((L,a)=>L.concat(I[a]),[]);if(modGor("is"))yaz("is",HP.length?"Yeni iş emri aç · "+HP.length+" açık iş":"Yeni iş emri aç",0);
    if(modGor("etiket")&&window.ETB){const b=HP.filter(ETB.bekler).length,c=HP.filter(ETB.acil).length;yaz("etiket",b?b+" işin etiketi yapılmadı"+(c?" · "+c+" tanesi kesimde / kilo bekliyor":""):"Etiketi bekleyen iş yok",b)}
    if(modGor("uretim")){const ac=["ekstruder","baski","kesim","depo"].reduce((t,a)=>t+n(a),0),gec=["ekstruder","baski","kesim","depo"].reduce((t,a)=>t+(I[a]||[]).filter(e=>terminGun(e)>0).length,0);
      yaz("uretim",n("depo")&&asamaYap("depo")?n("depo")+" işin kilosu alınmamış"+(gec?" · "+gec+" geciken":""):ac+" açık iş"+(gec?" · "+gec+" geciken":""),asamaYap("depo")?n("depo"):gec)}}
  /* v304: PC modunda sol çubuktaki sayılar. İş listesi ekrandaysa oradan (okuma yapmadan), değilse en çok 10 dk'da bir */
  window.menuSay=()=>{if(!(user&&rec&&rec.onay===true))return;sevkYaz();
    if(["is","uretim","etiket"].includes(panel)&&isE.length){const I={};["etiket","ekstruder","baski","kesim","depo"].forEach(a=>{I[a]=isE.filter(e=>e.asama===a&&!e.aktarildi)});isYaz(I)}
    else if(!document.hidden&&Date.now()-son>600000){son=Date.now();oku().catch(()=>{})}};
  /* sevkiyat sayıları zaten bellekte: her turda güncel */
  function sevkYaz(){
    if(modGor("sevk")){const oy=isAdmin()?urunler.filter(u=>u.durum==="sevk_edildi").length:0,h=urunler.filter(u=>u.durum==="hazir").length,e=urunler.filter(u=>u.durum==="sevk_edilecek"),b=e.filter(u=>u.sevkSorumluUid===user.uid).length;
      /* v288: bekleyen talimat ve tahsilat da menüde görünür (şoför yalnız kaybolan bir yazıda görüyordu) */
      const tl=(window.talOzet&&talOzet()||[]).length,th=(window.tahOzet&&tahOzet()||[]).length,ek=(tl?tl+" talimat":"")+(tl&&th?" · ":"")+(th?th+" tahsilat":"");
      if(sofor())yaz("sevk",[b?b+" teslimat":"",ek].filter(Boolean).join(" · ")+(b||ek?" sizi bekliyor":"Size verilen sevkiyat yok"),b+tl+th);
      else yaz("sevk",(h||e.length||oy?h+" hazır · "+e.length+" sevk edilecek"+(oy?" · "+oy+" teslim onayınızı bekliyor":""):"Hazır ürün yok")+(ek?" · şoförde "+ek:""),h+oy)}}
  function menu(){const w=document.querySelector("#vMenu .menuWrap");if(!w)return;
    const u=user&&rec&&rec.onay===true?user.uid:"";if(u!==kim){kim=u;son=0;Object.keys(DEF).forEach(k=>yaz(k,"",0))}
    const acik=!!u&&menuAcik(),yeni=acik&&!vardi;vardi=acik;if(!acik)return;
    const B=[...w.querySelectorAll(".menuBtn")].filter(b=>!b.classList.contains("hide")&&b.style.display!=="none");w.classList.toggle("cok",B.length>4);
    sevkYaz();
    /* veri tasarrufu: menüye her dönüşte (en çok 30 sn'de bir), menü açık dururken 10 dk'da bir ve yalnız ekran açıkken */
    if(!document.hidden&&Date.now()-son>(yeni?30000:600000)){son=Date.now();oku().catch(()=>{})}}

  /* ---------- 2) operatör ---------- */
  function operator(){const p=$("pUr"),w=$("fabBtn");if(!p||!w)return;const op=opRol();p.classList.toggle("op",op);
    const a=$("uAriza"),t=$("uTeslim"),s=$("uStok");if(!a||!t||!s)return;
    if(op&&a.parentNode!==w){w.insertBefore(a,w.firstChild);a.innerHTML="<i>⚠️</i>Sorun bildir";t.innerHTML="<i>🔁</i>Vardiya notu";s.innerHTML='<i>📦</i>Stok ve sayım<small id="uStokS"></small>';if(window.sayimBilgi)sayimBilgi()}}
  /* kendi aşamasına henüz gelmemiş işler: hazırlık yapabilsin (klişe, boya, masura…) */
  window.yoldaHtml=function(T){if(!opRol()||!asamaYap(T))return"";
    const L=isE.filter(e=>{if(e.aktarildi)return false;const o=asOrd(e),i=o.indexOf(e.asama),j=o.indexOf(T);return i>=0&&j>i});if(!L.length)return"";
    const o=e=>asOrd(e).indexOf(T)-asOrd(e).indexOf(e.asama);L.sort((x,y)=>o(x)-o(y)||(terminGun(y)||-999)-(terminGun(x)||-999));
    return'<div class="yolda"><b>⏭ Size gelecek işler ('+L.length+')</b>'+L.slice(0,12).map(e=>'<div class="yolS"><button type="button" data-yol="'+esc(e.id)+'"><span><bdi data-ham><b>'+esc(e.no)+'</b> '+esc(e.musteri||"-")+'</bdi><small data-ham>'+esc([eMik(e),e.isAdi&&e.isAdi!=="-"?e.isAdi:e.urunAdi,T==="baski"?e.renk:""].filter(Boolean).join(" · "))+'</small></span><em>'+esc(String(ASL[e.asama]||e.asama))+'</em></button>'+(o(e)===1&&window.erkenDugme?erkenDugme(e,T):"")+'</div>').join("")+(L.length>12?'<small>… ve '+(L.length-12)+' iş daha</small>':"")+'</div>'};
  document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-yol]");if(b&&window.izgaraAcG)izgaraAcG(b.dataset.yol)});

  /* ---------- 3) davet ---------- */
  document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-davet]");if(!b||!isAdmin())return;
    const k=b.dataset.davet,a=b.dataset.dad||"",l=window.kurBaglanti?kurBaglanti(k):location.origin+location.pathname.replace(/index\.html$/,"")+"#k="+encodeURIComponent(k);
    const m="Merhaba "+a+",\nMAG AMBALAJ programını telefonunuza kurun.\n\n1) Bağlantıya dokunun, ekranda yazanı yapın (Android'de «Telefona yükle», iPhone'da Paylaş › Ana Ekrana Ekle):\n"+l+"\n2) Ana ekrandaki «MAG AMBALAJ» simgesinden açın.\n3) Kullanıcı adınız: "+k+"\n   Şifrenizi yöneticinizden alın.\n4) «🔔 Aç» deyip bildirime izin verin.\n\nTakılırsanız ekrandaki ❓ düğmesine sorun."; /* v247: kur.js */
    window.open("https://wa.me/?text="+encodeURIComponent(m),"_blank")});
  try{const m=String(location.hash||"").match(/[#&]k=([^&]+)/);if(m){const k=decodeURIComponent(m[1]).toLowerCase();history.replaceState(null,"",location.pathname+location.search);if(/^[a-z0-9._-]{3,20}$/.test(k)&&!$("lk").value)$("lk").value=k}}catch(e){}

  /* ---------- 4) şoför: doğrudan kendi teslimatları (araç sekmesi de kendi yükü olan araç) ---------- */
  let sKim="",sArac="";
  function sof(){const u=user&&rec&&rec.onay===true&&sofor()?user.uid:"";if(!u){sKim=sArac="";return}
    if(sKim!==u){sKim=u;const b=document.querySelector('#tabs button[data-t="sevk_edilecek"]');if(b)b.click()}
    if(sArac!==u&&urunler.length){sArac=u;const L=urunler.filter(x=>x.durum==="sevk_edilecek"&&x.sevkSorumluUid===u);if(L.length&&!L.some(x=>x.arac===aracTab)&&ARACLAR[L[0].arac]){aracTab=L[0].arac;listele()}}}

  window.menuSon=()=>{menu();operator();sof()};
  setInterval(()=>{try{menuSon()}catch(e){}},1500);
})();
