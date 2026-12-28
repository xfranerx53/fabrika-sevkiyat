/* bilizin.js — (v277) 🔔 BİLDİRİMİ AÇIK OLMAYANA HER AÇILIŞTA SOR (sahibin isteği 28.12.2026: «bildirimi açık olmayan kişilere her program açıldığında bildirim aç gelsin, evet dedikten sonra bir daha gelmesin»)
   Program açılınca (ya da telefonda 30 dakikadan uzun arkada kaldıktan sonra öne gelince) bir kez sorulur:
     sorulmamış      → «✓ Evet, aç» (telefonun kendi izin penceresi gelir). Açılınca bir daha HİÇ çıkmaz.
     engellenmiş     → telefon yeniden sormaya izin vermez; ayarı açmanın kısa adımları + «✓ Açtım».
     iPhone'da tarayıcı → bildirim yalnız ana ekrandaki programda çalışır → «📲 Kur» (kur.js).
   Telefonda: bu telefon açık değilse sorulur. Bilgisayarda: kişinin HİÇBİR cihazında açık değilse sorulur (sunucu /benim).
   Başka pencere açıksa kapanmasını bekler. «Şimdi değil» yalnız o açılış içindir. */
(function(){
  const U=navigator.userAgent||"",IOS=/iPhone|iPad|iPod/.test(U)||(/Macintosh/.test(U)&&navigator.maxTouchPoints>1),AND=/Android/.test(U),TEL=IOS||AND;
  const kurulu=()=>{try{return!!navigator.standalone||matchMedia("(display-mode: standalone)").matches}catch(e){return false}};
  const izin=()=>{try{return"Notification"in window&&window.PushManager&&navigator.serviceWorker?Notification.permission:"yok"}catch(e){return"yok"}};
  /* "" = sorulacak bir şey yok */
  const hal=()=>{const i=izin();return i==="granted"?"":i==="default"?"sor":i==="denied"?"kapali":IOS&&!kurulu()?"kur":""};
  let kim="",soruldu=false,gizli=0,bas=0,bekle=false;
  const ADIM=()=>IOS?["Telefonda <b>Ayarlar</b>'ı açın","<b>Bildirimler</b> › listeden <b>Fabrika</b>'yı seçin","<b>Bildirimlere İzin Ver</b>'i açın"]
    :AND?(kurulu()?["Ana ekranda <b>Fabrika</b> simgesine basılı tutun","<b>ⓘ Uygulama bilgisi</b> › <b>Bildirimler</b>","Bildirimleri <b>açın</b>"]:["Üstte adresin solundaki simgeye dokunun","<b>İzinler</b> › <b>Bildirimler</b>","<b>İzin ver</b>'i seçin"])
    :["Üstte adresin solundaki simgeye tıklayın","<b>Bildirimler</b>'i bulun","<b>İzin ver</b>'i seçin"];
  const dlg=()=>{let d=$("dBilIz");if(!d){d=document.createElement("dialog");d.id="dBilIz";document.body.appendChild(d);d.onclick=tik}return d};
  function ciz(h,ek){const d=dlg(),e=TEL?"telefonunuz":"bilgisayarınız";
    d.innerHTML='<div class="biI" aria-hidden="true">🔔</div><h3>'+(h==="kapali"?"Bildirimler kapalı":"Bildirimleri açın")+'</h3>'
      +(h==="sor"?'<p>Size iş, mesaj ya da görev gelince '+e+' haber verir. Program kapalıyken de gelir.</p><button type="button" class="btn b3" data-bi="evet">✓ Evet, aç</button><p class="mut">Sonra çıkan soruda <b>«İzin ver»</b>e dokunun.</p>'
        :h==="kur"?'<p>iPhone\'da bildirim yalnız ana ekrana eklenen programda çalışır. Önce programı kurun, sonra ana ekrandan açın.</p><button type="button" class="btn b3" data-bi="kur">📲 Nasıl kurulur?</button>'
        :'<p>'+(TEL?"Telefonda":"Bu tarayıcıda")+' bu programın bildirimi engellenmiş. Açmak için:</p><ol>'+ADIM().map(x=>'<li>'+x+'</li>').join("")+'</ol><button type="button" class="btn b3" data-bi="actim">✓ Açtım</button>')
      +(ek?'<div class="err">'+esc(ek)+'</div>':"")+'<button type="button" class="btn b6" data-bi="sonra">Şimdi değil</button>';
    if(!d.open)d.showModal()}
  const kapat=()=>{const d=$("dBilIz");if(d&&d.open)d.close()};
  async function tik(ev){const b=ev.target.closest("[data-bi]");if(!b)return;const k=b.dataset.bi;
    if(k==="sonra")return kapat();if(k==="kur"){kapat();if(window.kurAc)kurAc();return}
    if(k==="actim"){if(izin()==="granted"){kapat();return acildi()}return ciz("kapali","Hâlâ kapalı görünüyor. Ayarı açtıysanız programı kapatıp yeniden açın.")}
    b.disabled=true;try{const p=await bilIzinIste();if(p==="granted")kapat();else if(izin()==="denied")ciz("kapali");else ciz("sor","İzin verilmedi. Yeniden deneyin ve çıkan soruda «İzin ver»e dokunun.")}catch(e){b.disabled=false}}
  const acildi=()=>{if(window.bilIzinIste)bilIzinIste()};
  async function bak(){const u=typeof user!=="undefined"&&user&&typeof rec!=="undefined"&&rec&&rec.onay===true?user.uid:"";if(u!==kim){kim=u;soruldu=false;bas=Date.now()}
    if(!u||soruldu||bekle||window.KISI||document.hidden||rec.kullanici==="magajan"||/^zz-/.test(u))return;const h=hal();if(!h){soruldu=true;return}
    if(Date.now()-bas<1500||document.querySelector("dialog[open]")||($("vApp").classList.contains("hide")&&$("vMenu").classList.contains("hide")))return;
    if(!TEL){if(!window.pushAdres||!pushAdres())return;bekle=true;let n=1;try{const c=(await pushIstekG("/benim",{})).n;if(typeof c==="number")n=c}catch(e){}bekle=false;soruldu=true;if(n||document.querySelector("dialog[open]"))return void(soruldu=!!n)}
    soruldu=true;ciz(h)}
  document.addEventListener("visibilitychange",()=>{if(document.hidden)gizli=Date.now();else if(gizli&&Date.now()-gizli>18e5){soruldu=false;bas=Date.now()}});
  setInterval(bak,1000);window.BILIZ={hal};
})();
