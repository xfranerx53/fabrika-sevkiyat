/* bilizin.js — 🔔 BİLDİRİM ZORUNLU (v301; sahibin isteği 30.12.2026: «programda herkesin bildirimleri mecbur açık olacak, istemese bile»; v277'de «Şimdi değil» denebiliyordu)
   Bildirimi açık olmayan programı KULLANAMAZ: pencere kapanmaz, açılınca kendiliğinden gider.
     sorulmamış      → «✓ Bildirimleri aç» (telefonun kendi izin penceresi gelir; bu izni hiçbir site kendisi veremez, kişi bir kez dokunmak zorunda).
     engellenmiş     → telefon yeniden sormaya izin vermez; ayarı açmanın adımları. Ayar açılınca pencere kendiliğinden kapanır.
     iPhone'da tarayıcı → bildirim yalnız ana ekrandaki programda çalışır → «📲 Kur» (kur.js).
   Telefonda: BU telefonda açık olmalı. Bilgisayarda: kişinin HİÇBİR cihazında açık değilse istenir (sunucu /benim; ofis bilgisayarı ortak olabilir).
   Çıkmaz: bildirimi hiç desteklemeyen cihaz, «kişi gibi gör», magajan, sınama hesapları. Yalnız ANA YÖNETİCİ «Şimdi değil» diyebilir (kendi programının dışında kalmasın).
   Başka pencere açıksa kapanmasını bekler: yarım kalan iş kaybolmaz. */
(function(){
  const U=navigator.userAgent||"",IOS=/iPhone|iPad|iPod/.test(U)||(/Macintosh/.test(U)&&navigator.maxTouchPoints>1),AND=/Android/.test(U),TEL=IOS||AND;
  const kurulu=()=>{try{return!!navigator.standalone||matchMedia("(display-mode: standalone)").matches}catch(e){return false}};
  const izin=()=>{try{return"Notification"in window&&window.PushManager&&navigator.serviceWorker?Notification.permission:"yok"}catch(e){return"yok"}};
  /* "" = sorulacak bir şey yok */
  const hal=()=>{const i=izin();return i==="granted"?"":i==="default"?"sor":i==="denied"?"kapali":IOS&&!kurulu()?"kur":""};
  let kim="",soruldu=false,gizli=0,bas=0,bekle=false,pc=null,pcz=0;
  const ana=()=>typeof ANA_UID!=="undefined"&&kim===ANA_UID;
  const ADIM=()=>IOS?["Telefonda <b>Ayarlar</b>'ı açın","<b>Bildirimler</b> › listeden <b>MAG AMBALAJ</b>'ı seçin (eski kurulumda adı <b>Fabrika</b>)","<b>Bildirimlere İzin Ver</b>'i açın"]
    :AND?(kurulu()?["Ana ekranda bu programın simgesine (<b>MAG</b>) basılı tutun","<b>ⓘ Uygulama bilgisi</b> › <b>Bildirimler</b>","Bildirimleri <b>açın</b>"]:["Üstte adresin solundaki simgeye dokunun","<b>İzinler</b> › <b>Bildirimler</b>","<b>İzin ver</b>'i seçin"])
    :["Üstte adresin solundaki simgeye tıklayın","<b>Bildirimler</b>'i bulun","<b>İzin ver</b>'i seçin"];
  const dlg=()=>{let d=$("dBilIz");if(!d){d=document.createElement("dialog");d.id="dBilIz";document.body.appendChild(d);d.onclick=tik;d.addEventListener("cancel",e=>{if(!ana())e.preventDefault()})}return d};
  function ciz(h,ek){const d=dlg(),e=TEL?"telefonunuz":"bilgisayarınız";
    d.innerHTML='<div class="biI" aria-hidden="true">🔔</div><h3>'+(h==="kapali"?"Bildirimler kapalı":"Bildirimleri açın")+'</h3>'+(ana()?"":'<p class="biZ">Programı kullanmak için bildirim açık olmalı.</p>')
      +(h==="sor"?'<p>Size iş, mesaj ya da görev gelince '+e+' haber verir. Program kapalıyken de gelir.</p><button type="button" class="btn b3" data-bi="evet">✓ Bildirimleri aç</button><p class="mut">Sonra çıkan soruda <b>«İzin ver»</b>e dokunun.</p>'
        :h==="kur"?'<p>iPhone\'da bildirim yalnız ana ekrana eklenen programda çalışır. Önce programı kurun, sonra ana ekrandan açın.</p><button type="button" class="btn b3" data-bi="kur">📲 Nasıl kurulur?</button>'
        :'<p>'+(TEL?"Telefonda":"Bu tarayıcıda")+' bu programın bildirimi engellenmiş. Açmak için:</p><ol>'+ADIM().map(x=>'<li>'+x+'</li>').join("")+'</ol><button type="button" class="btn b3" data-bi="actim">✓ Açtım</button>')
      +(ek?'<div class="err">'+esc(ek)+'</div>':"")+(ana()?'<button type="button" class="btn b6" data-bi="sonra">Şimdi değil</button>':"");
    d.dataset.h=h;if(!d.open)d.showModal()}
  const kapat=()=>{const d=$("dBilIz");if(d&&d.open)d.close()};
  async function tik(ev){const b=ev.target.closest("[data-bi]");if(!b)return;const k=b.dataset.bi;
    if(k==="sonra")return kapat();if(k==="kur"){kapat();if(window.kurAc)kurAc();return}
    if(k==="actim"){if(izin()==="granted"){kapat();return acildi()}b.textContent="Kontrol ediliyor…";try{sessionStorage.setItem("biAc","1")}catch(e){}location.href=location.pathname+"?t="+Date.now();return}
    b.disabled=true;try{const p=await bilIzinIste();if(p==="granted")kapat();else if(izin()==="denied")ciz("kapali");else ciz("sor","İzin verilmedi. Yeniden deneyin ve çıkan soruda «İzin ver»e dokunun."+(TEL?"":" Soru çıkmıyorsa adres satırındaki 🔔 simgesine tıklayın."))}catch(e){b.disabled=false}}
  const acildi=()=>{if(window.bilIzinIste)bilIzinIste()};
  const pcBak=async()=>{bekle=true;pcz=Date.now();try{const c=(await pushIstekG("/benim",{})).n;pc=typeof c==="number"?c:1}catch(e){pc=pc===null?1:pc}bekle=false};
  async function bak(){const u=typeof user!=="undefined"&&user&&typeof rec!=="undefined"&&rec&&rec.onay===true?user.uid:"";if(u!==kim){kim=u;soruldu=false;bas=Date.now();pc=null;kapat()}
    if(!u||bekle||window.KISI||document.hidden||rec.kullanici==="magajan"||/^zz-/.test(u))return;
    const h=hal(),d=$("dBilIz");if(!h){if(d&&d.open){kapat();acildi()}return} /* ayar açıldı → kendiliğinden kapanır */
    if(soruldu&&ana())return;
    if(d&&d.open){if(d.dataset.h!==h)ciz(h);return}
    if(Date.now()-bas<1500||document.querySelector("dialog[open]")||($("vApp").classList.contains("hide")&&$("vMenu").classList.contains("hide")))return;
    if(!TEL){if(!window.pushAdres||!pushAdres())return;if(pc===null||(pc>0&&Date.now()-pcz>36e5))await pcBak();if(pc||kim!==u||document.querySelector("dialog[open]"))return}
    let ek="";try{if(h==="kapali"&&sessionStorage.getItem("biAc"))ek="Hâlâ kapalı görünüyor. Adımları yeniden yapın, sonra programı kapatıp açın.";sessionStorage.removeItem("biAc")}catch(e){}
    soruldu=true;ciz(h,ek)}
  document.addEventListener("visibilitychange",()=>{if(document.hidden)gizli=Date.now();else if(gizli&&Date.now()-gizli>18e5){soruldu=false;bas=Date.now()}});
  setInterval(bak,1000);window.BILIZ={hal};
})();
