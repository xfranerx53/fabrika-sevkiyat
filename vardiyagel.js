/* vardiyagel.js — (v268) 🙋 VARDİYAYA GELDİM (sahibin isteği 28.12.2026)
   Vardiya değişince iş makinede kalır, başındaki kişi değişir. Eskiden giden «Beklet», gelen «Başladım» demek zorundaydı.
   Operatör Üretim'e girince en üstte tek düğme görür; dokununca bölümünde ÖNCEKİ vardiyadan çalışan iş onun üzerine geçer (fabrika.js bas/calis).
   · Saate bakılmaz (mesai esnek, vardiyalar düzensiz değişir): düğme, kişi en son 16 saatten eski bir zamanda bastıysa görünür.
   · Bir makine çalışıyorsa tek dokunuş yeter. Birden çoksa hangisinin başında olduğunu fotoğraftan seçer.
   · Aynı vardiyadaki arkadaşının işi önerilmez (bas.v = vardiya). Karttaki «🙋 Bu işi devral» ile yine alınabilir.
   · Basmayı unutursa sorun olmaz: işi kim bitirdiyse, kg onun vardiyasının başından itibaren ona yazılır (fabrika.js pay).
   · Giden kişi hiçbir şey yapmaz. 2 dakika «↩ Geri al».
   Veri: vardiya/geldi/{uid} = {z, k} */
(function(){
  const E=s=>esc(s==null?"":s),TS=()=>firebase.database.ServerValue.TIMESTAMP,SA=36e5,TAZE=16*SA,SURE=120000;
  let kim=null,ref=null,G,SON=null,mesgul=false;
  const kisa=s=>String(s||"").replace(/\s*\([^)]*\)$/,"").split(/\s+/)[0]||"?",vr=()=>typeof opRol==="function"&&opRol()&&MK.benimAs();
  const yuklu=()=>typeof iAkt!=="undefined"&&iAkt[MK.benimAs()]!==undefined;
  const geldiMi=()=>!!(G&&+G.z>0&&Date.now()-G.z<TAZE);
  const mk=j=>MK.mBul(MK.isMak(j,vr()));
  /* önceki vardiyadan çalışan işler */
  function aday(){const as=vr(),v=window.VP&&VP.benimId?VP.benimId():null;if(!as)return[];
    const M=window.PLN?PLN.makinem():[]; /* v269: iş planında makinesi varsa yalnız o makineler */
    return isE.filter(j=>{const b=calisiyorMu(j,as);if(b&&M.length&&!M.includes(MK.isMak(j,as)))return false;return!!b&&b.uid!==kim&&!(b.v&&v&&b.v===v&&calisMs(+b.z)<14*SA)}).sort((a,b)=>+MK.basl(a,as).z-+MK.basl(b,as).z)}
  /* bu yazımla birlikte «geldi» de işlenir (▶ Başladım diyen zaten gelmiştir) */
  function isaretle(up){if(vr()&&!geldiMi())up["vardiya/geldi/"+user.uid]={z:TS(),k:String(rec.ad||"?").slice(0,100)}}
  async function al(L,as){as=as||vr();if(mesgul)return;mesgul=true;
    try{const up={},Y=[],eskiG=G||null,once=!geldiMi();
      for(const j of L){const b=calisiyorMu(j,as);if(!b)continue;const t=await taze("isEmirleri/"+j.id+"/bas/"+as);if(t===null||t&&t.uid===user.uid||t&&+t.z!==+b.z)continue;
        const seg=MK.dilim(up,j,as,"d");up["isEmirleri/"+j.id+"/bas/"+as]=MK.basYeni(Object.assign({ilk:+b.ilk||+b.z,o:b.uid},b.er&&j.asama!==as?{er:true}:{}));hrkEk(up,j.id,{tur:"devral"});
        const e={z:+b.z,uid:b.uid,k:b.k};["v","ilk","o","er"].forEach(x=>{if(b[x])e[x]=b[x]});Y.push({id:j.id,no:j.no,mu:j.musteri||"",as,eski:e,seg})}
      isaretle(up);if(!Object.keys(up).length){toast(L.length?"Bu işi az önce başkası aldı ya da iş bitti.":"✓ Hoş geldiniz");return}
      await yazG(db.ref().update(up));SON=Y.length?{t:Date.now(),L:Y,g:once?eskiG:undefined}:null;setTimeout(ciz,SURE+400);
      if(Y.length){toast("✓ "+Y.map(x=>x.no).join(", ")+" artık sizde");MK.ustGoster(Y[0].id)}else toast(L.length?"Seçtiğiniz işi az önce başkası aldı ya da iş bitti.":(()=>{const s=window.PLN&&PLN.sonraki();return s?"✓ Hoş geldiniz. Sıradaki işiniz: "+s.no+" · "+(s.musteri||"-"):"✓ Hoş geldiniz. İşinizi seçip «▶ Başladım» deyin."})())}
    catch(x){toast("⚠️ "+errText(x))}finally{mesgul=false;ciz()}}
  async function geri(){if(!SON||mesgul)return;mesgul=true;
    try{const up={};for(const x of SON.L){const t=await taze("isEmirleri/"+x.id+"/bas/"+x.as);if(!t||t.uid!==user.uid)continue;up["isEmirleri/"+x.id+"/bas/"+x.as]=x.eski;if(x.seg)up[x.seg]=null;hrkEk(up,x.id,{tur:"devralx"})}
      if(SON.g!==undefined)up["vardiya/geldi/"+user.uid]=SON.g;if(Object.keys(up).length)await yazG(db.ref().update(up));SON=null;toast("↩ Geri alındı")}
    catch(x){toast("⚠️ "+errText(x))}finally{mesgul=false;ciz()}}

  /* ---------- birden çok makine: hangisinin başında? ---------- */
  function secAc(C){let d=$("dVg");if(!d){d=document.createElement("dialog");d.id="dVg";document.body.appendChild(d)}const S=new Set();
    const c=()=>{d.innerHTML='<h3>Hangi makinenin başındasınız?</h3><div class="vgG">'+C.map(j=>{const b=MK.basl(j,vr()),m=mk(j);return'<button type="button" data-vgs="'+E(j.id)+'" class="'+(S.has(j.id)?"on":"")+'" aria-pressed="'+S.has(j.id)+'">'+(m?'<img src="makine/'+m.id+'.jpg" alt="">':'<i>🏭</i>')+'<b>'+(S.has(j.id)?"✓ ":"")+E(m?m.ad:"Makine seçilmemiş")+'</b><small>'+E(j.no+" · "+(j.musteri||"-"))+'</small><small>'+E(kisa(b.k)+" · "+MK.gecen(b.ilk||b.z))+'</small></button>'}).join("")+'</div>'
      +'<button type="button" class="btn b3" data-vgt="1">'+(S.size?"✓ Seçtiğimi devral"+(S.size>1?" ("+S.size+")":""):"✓ Hepsi bende ("+C.length+")")+'</button><button type="button" class="btn b6" data-vgt="0">Hiçbiri, başka işe başlayacağım</button>'};
    d.onclick=ev=>{const s=ev.target.closest("[data-vgs]"),t=ev.target.closest("[data-vgt]");if(s){S.has(s.dataset.vgs)?S.delete(s.dataset.vgs):S.add(s.dataset.vgs);c()}else if(t){d.close();al(t.dataset.vgt==="0"?[]:C.filter(j=>!S.size||S.has(j.id)))}};
    c();if(!d.open)d.showModal();d.scrollTop=0}

  function html(){if(!kim||!vr())return"";let h="";
    if(SON&&Date.now()-SON.t<SURE)h+='<div class="srt mavi"><div><b>✓ '+E(SON.L.map(x=>x.no).join(", "))+' artık sizde</b><br>'+E(SON.L.map(x=>x.mu).filter(Boolean).join(", "))+'</div><button type="button" class="btn b6 sm" data-vg="geri">↩ Geri al</button></div>';
    if(G===undefined||geldiMi()||!yuklu())return h;
    const C=aday(),m=C.length===1&&mk(C[0]);
    return h+'<button type="button" class="vgB" data-vg="gel">'+(m?'<img src="makine/'+m.id+'.jpg" alt="">':'<i>🙋</i>')+'<span><b>'+(m?"🙋 ":"")+'Vardiyaya geldim</b><small>'+(C.length===1?"<em>"+E(C[0].no)+"</em> çalışıyor ("+E(kisa(MK.basl(C[0],vr()).k))+"). Dokunun, iş sizin üzerinize geçsin.":C.length?"<em>"+C.length+" iş</em> çalışıyor. Dokunun, "+(window.PLN&&PLN.makinem().length?"makinelerinizdeki işler üzerinize geçsin.":"başında olduğunuz makineyi seçin."):"Vardiyaya gelince bir kez dokunun.")+'</small></span></button>'}
  function ciz(){const u=$("pUr"),h=html();let e=$("vgK");if(!h){if(e)e.remove();return}if(!u)return;if(!e){e=document.createElement("div");e.id="vgK"}if(u.firstChild!==e&&!(e.parentNode===u&&$("vpBen")))u.insertBefore(e,u.firstChild);if(e._h!==h){e._h=h;e.innerHTML=h}}
  document.addEventListener("click",ev=>{const b=ev.target.closest&&ev.target.closest("[data-vg]");if(!b||b.disabled)return;ev.preventDefault();ev.stopPropagation();const k=b.dataset.vg;
    if(k==="geri")return void geri();if(k==="kart"){const j=isBulId(b.dataset.id);if(j)al([j],b.dataset.t||(calisiyorMu(j)?j.asama:vr()));return}
    const C=aday();C.length>1&&!(window.PLN&&PLN.makinem().length)?secAc(C):al(C)},true);
  function dinle(){const u=typeof user!=="undefined"&&user&&typeof rec!=="undefined"&&rec&&rec.onay===true&&window.MK&&vr()?user.uid:null;
    if(u!==kim){if(ref){ref.off();ref=null}kim=u;G=undefined;SON=null;if(u){ref=db.ref("vardiya/geldi/"+u);ref.on("value",s=>{G=s.val()||null;ciz()},()=>{G=undefined})}}ciz()}
  window.VG={isaretle,ciz,aday};
  (window.menuIs=window.menuIs||[]).push(dinle);setInterval(dinle,3000);
})();
