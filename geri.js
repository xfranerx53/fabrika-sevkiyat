/* geri.js — (v271, v274'te ayrıldı) ↩ GERİ AL ÇUBUĞU: işi değiştiren her tek dokunuştan sonra (başla, beklet, devral, vardiyaya geldim, bitti) ekranın altında 15 sn «↩ Geri al» durur.
   window.geriCubuk(yazı, geriAlan) · window.yazGeri(up, yazı, işId): yazar ve eski haline döndürmeyi hazırlar · window.ileriGeri(işId, kimden, kime): «Bitti»den döner.
   (v271'deki operatör «sade ekranı» sahibin isteğiyle v274'te TAMAMEN kaldırıldı; yeniden yapma.) */
(function(){
  const E=s=>esc(s==null?"":s),TS=()=>firebase.database.ServerValue.TIMESTAMP,SURE=15000;
  /* ====================== ↩ GERİ AL ÇUBUĞU ====================== */
  let ct=0,cf=null;
  const goster=e=>{try{if(e.showPopover){if(e.matches(":popover-open"))e.hidePopover();e.showPopover()}}catch(x){}};
  /* v281: pencere (dialog) açıkken dışarıdaki her şey dokunulmaz olur → çubuk o pencerenin içine konur, pencere kapanınca sayfaya taşınır */
  function yerles(e){const d=[...document.querySelectorAll("dialog[open]")].pop(),y=d||document.body;if(e.parentNode!==y)y.appendChild(e);if(d)d.addEventListener("close",()=>{if(e.parentNode!==d)return;document.body.appendChild(e);if(cf)goster(e)},{once:true})}
  function kapat(){clearTimeout(ct);cf=null;const e=$("gaB");if(!e)return;e.classList.remove("on");document.body.classList.remove("gaV");try{if(e.matches(":popover-open"))e.hidePopover()}catch(x){}}
  window.geriCubuk=function(m,f,l){let e=$("gaB");if(!e){e=document.createElement("div");e.id="gaB";if(e.showPopover)e.setAttribute("popover","manual");e.addEventListener("click",async ev=>{if(!ev.target.closest("[data-ga]"))return;const g=cf;kapat();if(g)try{await g()}catch(x){toast("⚠️ "+errText(x))}})}
    clearTimeout(ct);cf=f;e.innerHTML="<span>"+E(m)+'</span><button type="button" data-ga="1">'+E(l||"↩ Geri al")+'</button>';yerles(e);goster(e);e.classList.add("on");document.body.classList.add("gaV");ct=setTimeout(kapat,SURE)};
  const oku=p=>{const s=p.split("/");if(s[0]!=="isEmirleri")return;let o=isBulId(s[1]);for(const k of s.slice(2)){if(o==null)return null;o=o[k]}return o===undefined?null:JSON.parse(JSON.stringify(o))};
  /* iş emri yollarına yazar; «↩ Geri al» aynı yolları eski değerine döndürür (makine, bekletilen öteki iş, çalışma dilimi dahil) */
  window.yazGeri=async function(up,m,id){const T={},iz=p=>{const v=oku(p);return/\/bas\/[a-z]+$/.test(p)?(v&&v.uid)||"":""},asm=x=>(isBulId(x)||{}).asama;Object.keys(up).forEach(p=>{const v=oku(p);if(v!==undefined)T[p]=v});await yazG(db.ref().update(up));
    const S={},A=asm(id);Object.keys(T).forEach(p=>{S[p]=/\/bas\/[a-z]+$/.test(p)?(up[p]&&up[p].uid)||"":""}); /* arada başkası değiştirdiyse üstüne yazılmaz */
    geriCubuk(m,async()=>{if(asm(id)!==A||Object.keys(T).some(p=>iz(p)!==S[p]))return toast("Bu iş az önce değişti, geri alınamadı.");const r=Object.assign({},T);hrkEk(r,id,{tur:"vazgec"});await yazG(db.ref().update(r));toast("↩ Geri alındı")})};
  /* «Bitti»den dönüş: aşama eski haline gelir, iş kaldığı yerden çalışır görünür; iki bölüme de haber gider. log/{aşama} SİLİNMEZ: kural, iş aşamadan çıkınca operatöre o kaydı yazdırmaz (v271 canlı sınamasında yakalandı); yeniden «Bitti» denince üstüne yazılır */
  window.ileriGeri=async function(id,kimden,kime){const e=isBulId(id);if(!e||e.asama!==kime||e.aktarildi)return toast("Bu iş az önce değişti, geri alınamadı. Yöneticinize söyleyin.");const up={};up["isEmirleri/"+id+"/asama"]=kimden;if(window.MK)MK.surdur(up,e,kimden);hrkEk(up,id,{tur:"geri",kimden:kime,kime:kimden});await yazG(db.ref().update(up));toast("↩ "+e.no+" geri alındı, iş yine sizde")};
})();
