/* sesyaz.js — (v277) 🎤 KONUŞARAK YAZ düğmesi (sahibin isteği 28.12.2026: makine arızasında da ürün sorununda da olsun; talimatta da)
   sesDugme("kutuId") → düğmenin HTML'i; kutunun altına konur. Dokununca telefonun ses tanıması dinler, susunca yazı kutuya EKLENİR; yeniden dokununca durur.
   Form yeniden çizilse de (makine / iş seçince) dinleme sürer: yazı kutuya kimliğiyle ulaşır. Ses tanıması olmayan telefonda (ör. ana ekrandaki iPhone uygulaması) klavye açılır, 🎤 tuşu söylenir. */
(function(){
  let T=null,id="";const SR=()=>window.SpeechRecognition||window.webkitSpeechRecognition;
  const yazi=i=>T&&id===i?"⏹ Dinliyorum… bitince dokunun":"🎤 Konuşarak yaz";
  const tazele=()=>document.querySelectorAll("[data-ses]").forEach(b=>{b.textContent=yazi(b.dataset.ses);b.classList.toggle("on",!!T&&id===b.dataset.ses)});
  const dur=()=>{const t=T;T=null;id="";tazele();if(t)try{t.stop()}catch(e){}};
  function klavye(i){const k=$(i);if(k)k.focus();toast("Bu telefonda klavyedeki 🎤 tuşuna basıp konuşun.")}
  function ekle(i,m){const k=$(i);m=String(m||"").trim();if(!k||!m)return;const e=k.value.trim(),mx=+k.maxLength>0?+k.maxLength:600;k.value=((e?e+(/[.,!?]$/.test(e)||i==="talMetin"?" ":", "):"")+(e?m:m.charAt(0).toLocaleUpperCase("tr-TR")+m.slice(1))).slice(0,mx);k.dispatchEvent(new Event("input",{bubbles:true}))}
  function dinle(i){const S=SR();if(!S)return klavye(i);dur();const r=new S();r.lang={ar:"ar-LB",fa:"fa-IR",en:"en-US"}[window.DIL?DIL.dil():"tr"]||"tr-TR";r.continuous=false;r.interimResults=false;r.maxAlternatives=1;
    r.onresult=ev=>{for(let n=ev.resultIndex||0;n<ev.results.length;n++)if(ev.results[n].isFinal!==false)ekle(i,ev.results[n][0].transcript)};
    r.onerror=ev=>{const h=ev.error;if(T===r)dur();if(h==="not-allowed")toast("Mikrofon izni verilmedi. Telefon ayarından bu programa mikrofon izni verin.");else if(h==="service-not-allowed"||h==="language-not-supported")klavye(i);else if(h==="no-speech")toast("Ses duyulmadı, yeniden deneyin.");else if(h==="network")toast("Konuşarak yazmak için internet gerekir.")};
    r.onend=()=>{if(T===r)dur()};T=r;id=i;tazele();try{r.start()}catch(e){dur();klavye(i)}}
  document.addEventListener("click",ev=>{const b=ev.target.closest&&ev.target.closest("[data-ses]");if(b){ev.preventDefault();return T&&id===b.dataset.ses?dur():dinle(b.dataset.ses)}
    if(T)setTimeout(()=>{if(T&&!($(id)&&$(id).offsetParent))dur()},300)});
  /* sayfada duran formlar: yeni talimat / talimat düzenle */
  {const k=$("talMetin");if(k)k.insertAdjacentHTML("afterend",'<button type="button" class="btn b7 sesB" data-ses="talMetin">🎤 Konuşarak yaz</button>')}
  window.sesDugme=i=>'<button type="button" class="btn b7 sesB'+(T&&id===i?" on":"")+'" data-ses="'+i+'">'+yazi(i)+'</button>';
})();
