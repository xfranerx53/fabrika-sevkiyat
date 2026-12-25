/* v174: OTURUM YÖNETİMİ — her cihaz kendini "oturum/{uid}/{sid}" altına kaydeder (cihaz adı, ilk giriş, son görülme).
   Yönetici Kullanıcılar ekranından bir cihazın oturumunu kapatabilir (kayıt silinir) ya da "Tüm cihazlardan çıkar"
   der (kullanicilar/{uid}/cikisT = sunucu zamanı). Cihaz kendi kaydının silindiğini ya da cikisT'nin kendi giriş
   zamanından büyük olduğunu görünce kendiliğinden çıkış yapar. Kayıt silindikten sonra cihaz onu yeniden yaratamaz
   (kural: yeni kayıt yalnız "t" ile, yani gerçek bir girişte açılır). */
(function(){
  const LS=k=>"otrSid_"+k;
  const lsG=k=>{try{return localStorage.getItem(k)}catch(e){return null}},lsS=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}};
  let aktif=null; /* {uid,sid,ref,cRef,t,iv,gordu} */
  function cihazAdi(){
    const u=navigator.userAgent||"";let os="Cihaz",br="";
    const m=u.match(/Android [\d.]+;\s*([^;)]+?)(?:\sBuild|\))/);
    if(/iPhone/.test(u))os="iPhone";else if(/iPad/.test(u))os="iPad";else if(/Android/.test(u))os="Android"+(m&&m[1]&&!/^K$|wv/.test(m[1])?" ("+m[1].trim()+")":"");
    else if(/Windows/.test(u))os="Windows PC";else if(/Macintosh/.test(u))os="Mac";else if(/Linux/.test(u))os="Linux";
    if(/Edg\//.test(u))br="Edge";else if(/SamsungBrowser/.test(u))br="Samsung";else if(/OPR\//.test(u))br="Opera";else if(/Firefox|FxiOS/.test(u))br="Firefox";else if(/Chrome|CriOS/.test(u))br="Chrome";else if(/Safari/.test(u))br="Safari";
    const pwa=(window.matchMedia&&matchMedia("(display-mode: standalone)").matches)||navigator.standalone?" · uygulama":"";
    return (os+(br?" · "+br:"")+pwa).slice(0,80)}
  function cik(neden){
    const a=aktif;if(!a)return;try{if(window.vrdCikis)vrdCikis("y")}catch(e){}otrDurdur();lsS(LS(a.uid),null);
    try{toast(neden)}catch(e){}
    setTimeout(()=>{try{auth.signOut()}catch(e){}},50)}
  async function otrBaslat(u){if(window.KISI)return; /* v259 */
    if(!u||typeof db==="undefined")return;if(aktif&&aktif.uid===u.uid)return;otrDurdur();
    const TS=firebase.database.ServerValue.TIMESTAMP;
    let sid=lsG(LS(u.uid));const yeni=lsG("otrYeni")==="1";lsS("otrYeni",null);
    const a=aktif={uid:u.uid,sid:sid,t:0,gordu:false};
    try{
      if(sid){
        const s=await db.ref("oturum/"+u.uid+"/"+sid).once("value");if(aktif!==a)return;
        if(!s.exists()){cik("🔒 Bu cihazdaki oturumunuz yönetici tarafından kapatıldı. Lütfen yeniden giriş yapın.");return}
        a.t=+(s.val().t)||1;
        await db.ref("oturum/"+u.uid+"/"+sid).update({son:TS,cihaz:cihazAdi()});
      }else{
        sid=db.ref("oturum/"+u.uid).push().key;a.sid=sid;
        /* gerçek girişte sunucu zamanı; bu sürümden önce açılmış (eski) oturumlarda 1 → "tüm cihazlardan çıkar" bunları da yakalar */
        await db.ref("oturum/"+u.uid+"/"+sid).set({t:yeni?TS:1,son:TS,cihaz:cihazAdi()});
        lsS(LS(u.uid),sid);
        const s=await db.ref("oturum/"+u.uid+"/"+sid+"/t").once("value");a.t=+s.val()||1;
      }
    }catch(e){if(aktif===a)aktif=null;return} /* kural henüz yayınlanmadıysa ya da çevrimdışıysa sessizce geç */
    if(aktif!==a)return;
    a.ref=db.ref("oturum/"+u.uid+"/"+sid);
    a.ref.on("value",s=>{if(s.exists()){a.gordu=true;return}
      if(a.gordu)cik("🔒 Bu cihazdaki oturumunuz yönetici tarafından kapatıldı.")},()=>{});
    a.cRef=db.ref("kullanicilar/"+u.uid+"/cikisT");
    a.cRef.on("value",s=>{const v=+s.val()||0;if(v&&v>a.t)cik("🔒 Yönetici tüm cihazlardaki oturumlarınızı kapattı. Lütfen yeniden giriş yapın.")},()=>{});
    /* v175 çevrimiçi: ekran açıkken on=true; arka plana alınınca / bağlantı kopunca on=false. son: 5 dk'da bir + her dönüşte */
    const tik=()=>{if(aktif!==a)return;const g=document.visibilityState!=="hidden";a.ref.update(g?{son:TS,on:true}:{son:TS,on:false}).catch(()=>{})};
    a.iv=setInterval(()=>{if(document.visibilityState!=="hidden")tik()},5*60*1000);a.vis=()=>tik();document.addEventListener("visibilitychange",a.vis);
    a.bag=s=>{if(s.val()!==true||aktif!==a)return;try{a.ref.onDisconnect().update({on:false,son:TS})}catch(e){}tik()};
    a.bRef=db.ref(".info/connected");a.bRef.on("value",a.bag);
  }
  function otrDurdur(){const a=aktif;aktif=null;if(!a)return;
    try{a.ref&&a.ref.off()}catch(e){}try{a.cRef&&a.cRef.off()}catch(e){}try{a.bRef&&a.bRef.off("value",a.bag)}catch(e){}
    if(a.iv)clearInterval(a.iv);if(a.vis)document.removeEventListener("visibilitychange",a.vis)}
  /* kullanıcı kendisi çıkış yaparken kendi kaydını siler */
  async function otrCikis(){const a=aktif;
    try{if(window.vrdCikis)await Promise.race([vrdCikis("k"),new Promise(r=>setTimeout(r,3000))])}catch(e){}
    if(a&&a.sid){try{a.ref&&a.ref.onDisconnect().cancel()}catch(e){}try{await Promise.race([db.ref("oturum/"+a.uid+"/"+a.sid).remove(),new Promise(r=>setTimeout(r,2500))])}catch(e){}lsS(LS(a.uid),null)}
    otrDurdur();try{await auth.signOut()}catch(e){}}
  window.otrBaslat=otrBaslat;window.otrDurdur=otrDurdur;window.otrCikis=otrCikis;window.otrSid=()=>aktif&&aktif.sid;window.otrCihaz=cihazAdi;
  document.querySelectorAll("[data-out]").forEach(b=>b.onclick=otrCikis);
  window.addEventListener("load",()=>{try{if(auth.currentUser)otrBaslat(auth.currentUser)}catch(e){}});
  try{if(auth.currentUser)otrBaslat(auth.currentUser)}catch(e){}

  /* ---------- Yönetici: Kullanıcılar ekranında cihaz listesi ---------- */
  const zm=t=>{if(!t||t<10)return"eski (bu özellikten önce)";const d=new Date(t),f=Date.now()-t;
    if(f<2*60*1000)return"az önce";if(f<3600e3)return Math.round(f/60000)+" dk önce";if(f<86400e3)return Math.round(f/3600e3)+" saat önce";
    return d.toLocaleDateString("tr-TR",{day:"2-digit",month:"2-digit",year:"2-digit"})+" "+d.toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"})};
  /* v243: çizim yönetici panelinde (yonetim.js «Kişiler» ve «Oturumlar»). Burada veri, dinleme ve oturum kapatma var. */
  let OC={},oAdm=null;
  const cevrim=o=>o&&o.on===true&&Date.now()-(+o.son||0)<12*60*1000; /* bayat kalmasın: 12 dk'dır ses yoksa çevrimdışı say */
  const liste=uid=>Object.entries(OC[uid]||{}).filter(x=>x[1]&&typeof x[1]==="object").sort((x,y)=>(+y[1].son||0)-(+x[1].son||0));
  const korumali=uid=>uid===window.ANA_UID&&user.uid!==uid;
  function satir(uid,sid,o,ad,kisi){const ben=sid===(window.otrSid&&otrSid());
    return `<div class="ynO"><i class="ynD${cevrim(o)?" on":""}"></i><div>${kisi?`<b>${esc(ad)}</b> · `:""}${kisi?esc(o.cihaz||"Cihaz"):`<b>${esc(o.cihaz||"Cihaz")}</b>`}${ben?' <em>bu cihaz</em>':""}<small>${cevrim(o)?"Şu an açık":"Son: "+zm(+o.son)} · Giriş: ${zm(+o.t)}</small></div>${ben||korumali(uid)?"":`<button type="button" class="ynB" data-otrk="${esc(uid)}" data-sid="${esc(sid)}" data-ad="${esc(ad)}" data-c="${esc(o.cihaz||"")}">Çıkış yaptır</button>`}</div>`}
  window.otrYon={cevrim,zm,liste,satir,korumali,hepsi:()=>OC,sonGor:uid=>Math.max(0,...liste(uid).map(x=>+x[1].son||0)),acikMi:uid=>liste(uid).some(x=>cevrim(x[1])),
    cevrimSay:()=>oAdm?Object.keys(OC).filter(u=>liste(u).some(x=>cevrim(x[1]))).length:null,
    izle:()=>{if(oAdm||!isAdmin())return;oAdm=db.ref("oturum");oAdm.on("value",s=>{OC=s.val()||{};if(window.ynOtr)ynOtr()},()=>{})},
    birak:()=>{if(oAdm){oAdm.off("value");oAdm=null}}};
  document.addEventListener("click",async e=>{
    const t=e.target.closest&&e.target.closest("[data-otrk],[data-otrh],[data-otreski]");if(!t||!isAdmin())return;const D=t.dataset;
    try{
      if(D.otrk){if(!confirm((D.ad||"Kullanıcı")+" — "+(D.c||"cihaz")+" oturumu kapatılsın mı?"))return;
        await db.ref("oturum/"+D.otrk+"/"+D.sid).remove();denetimYaz("kullanici",D.ad||"","oturum kapatıldı: "+(D.c||D.sid),"oturum",D.otrk);toast("Oturum kapatıldı")}
      else if(D.otrh){if(!confirm((D.ad||"Kullanıcı")+" tüm cihazlardan çıkarılsın mı?\n\nŞifresi değişmez; yeniden giriş yapabilir."))return;
        await db.ref("kullanicilar/"+D.otrh+"/cikisT").set(firebase.database.ServerValue.TIMESTAMP);await db.ref("oturum/"+D.otrh).remove();
        denetimYaz("kullanici",D.ad||"","tüm cihazlardan çıkarıldı","oturum",D.otrh);toast("Tüm cihazlardan çıkarıldı")}
      else{const g=+D.otreski||30,L=[];Object.keys(OC).forEach(u=>{if(korumali(u))return;liste(u).forEach(([s,o])=>{if(!cevrim(o)&&(+o.son||0)<Date.now()-g*864e5&&s!==(window.otrSid&&otrSid()))L.push([u,s])})});
        if(!L.length){toast("Bu kadar eski oturum yok.");return}
        if(!confirm(g+" gündür kullanılmayan "+L.length+" oturum kapatılsın mı?\n\nO cihazda program açılırsa yeniden giriş istenir."))return;
        const up={};L.forEach(x=>{up["oturum/"+x[0]+"/"+x[1]]=null});await db.ref().update(up);denetimYaz("kullanici",L.length+" eski oturum",g+" gündür kullanılmayan oturumlar kapatıldı","oturum");toast("✓ "+L.length+" eski oturum kapatıldı")}
      }catch(err){toast(errText(err))}});
})();
