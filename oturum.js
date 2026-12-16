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
  async function otrBaslat(u){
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
  const ad0=()=>{try{return ad()}catch(e){return""}};
  const acik=new Set();let OC={},oAdm=null;
  const cevrim=o=>o&&o.on===true&&Date.now()-(+o.son||0)<12*60*1000; /* bayat kalmasın: 12 dk'dır ses yoksa çevrimdışı say */
  const izle=()=>{if(oAdm)return;oAdm=db.ref("oturum");oAdm.on("value",s=>{OC=s.val()||{};ciz()},()=>{})};
  const dA=document.getElementById("dAyar")||document.getElementById("dAdm");if(dA)dA.addEventListener("close",()=>{if(oAdm){oAdm.off("value");oAdm=null}});
  async function otrYoneticiCiz(){if(!isAdmin())return;if(!oAdm){try{OC=(await db.ref("oturum").once("value")).val()||{}}catch(e){return}izle()}ciz()}
  function ciz(){
    const ul=document.getElementById("ulist");if(!ul||!isAdmin())return;const O=OC,adlar=[];
    const benimSid=window.otrSid&&otrSid();
    ul.querySelectorAll(".uw").forEach(w=>{
      const uid=w.dataset.uid;if(!uid)return;const b=w.querySelector("[data-ad]");
      const ad=b?b.dataset.ad:(uid===user.uid?ad0():"");const L=Object.entries(O[uid]||{}).sort((x,y)=>(+y[1].son||0)-(+x[1].son||0));
      const old=w.querySelector("[data-otr]");const wasOpen=old&&old.open;if(old)old.remove();
      const onl=L.filter(x=>cevrim(x[1])),sonT=L.length?Math.max(...L.map(x=>+x[1].son||0)):0;
      const nb=w.querySelector(".urow b");if(nb){let r=w.querySelector("[data-cvr]");if(!r){r=document.createElement("span");r.dataset.cvr="1";r.style.cssText="font-size:12px;margin-left:6px;white-space:nowrap";nb.after(r)}
        r.innerHTML=onl.length?'<span style="color:#16a34a">● Çevrimiçi</span>':'<span style="color:#94a3b8">○ '+(sonT?"Son: "+zm(sonT):"Hiç görülmedi")+'</span>'}
      if(onl.length&&uid!==user.uid)adlar.push(ad||"?");
      const d=document.createElement("details");d.dataset.otr=uid;if(acik.has(uid)||wasOpen)d.open=true;d.addEventListener("toggle",()=>{d.open?acik.add(uid):acik.delete(uid)});d.style.cssText="padding:4px 0 8px;border-bottom:1px solid #e2e8f0";
      d.innerHTML=`<summary style="font-size:14px;font-weight:700;cursor:pointer">📱 Açık oturumlar <span style="color:${L.length>1?"#b45309":"#64748b"}">· ${L.length} cihaz</span></summary>`
        +(L.length?L.map(([sid,o])=>{const ben=sid===benimSid;
          return `<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:5px 0;border-top:1px dashed #e2e8f0;font-size:13px"><div>${cevrim(o)?'<span style="color:#16a34a">●</span> ':'<span style="color:#cbd5e1">○</span> '}<b>${esc(o.cihaz||"Cihaz")}</b>${ben?' <span style="color:#16a34a">(bu cihaz)</span>':""}<br><span style="color:#64748b">Son görülme: ${zm(+o.son)} · Giriş: ${zm(+o.t)}</span></div>${ben||(uid===window.ANA_UID&&user.uid!==uid)?"":`<button class="btn sm b5" data-otrk="${esc(uid)}" data-sid="${esc(sid)}" data-ad="${esc(ad)}" data-c="${esc(o.cihaz||"")}">Çıkış yaptır</button>`}</div>`}).join("")
          :'<div style="font-size:13px;color:#64748b;padding:4px 0">Kayıtlı cihaz yok (bu sürüme henüz geçmemiş olabilir).</div>')
        +(uid===user.uid||uid===window.ANA_UID?"":`<button class="btn sm b3" style="margin-top:6px" data-otrh="${esc(uid)}" data-ad="${esc(ad)}">🚪 Tüm cihazlardan çıkar</button><div style="font-size:12px;color:#64748b;margin-top:3px">Eski sürümle açık kalmış telefonlar dahil hepsi çıkış yapar; şifre değişmez. Kişi işten ayrıldıysa ayrıca "Engelle" deyin.</div>`);
      w.appendChild(d)});
    let ozet=document.getElementById("otrOzet");if(!ozet){ozet=document.createElement("div");ozet.id="otrOzet";ozet.style.cssText="font-size:14px;margin:0 0 8px;padding:6px 8px;border-radius:8px;background:#f0fdf4";ul.before(ozet)}
    ozet.innerHTML=adlar.length?'<b style="color:#16a34a">● Şu an çevrimiçi ('+adlar.length+'):</b> '+adlar.map(esc).join(", "):'<span style="color:#64748b">○ Şu an sizden başka çevrimiçi kimse yok.</span>'}
  window.otrYoneticiCiz=otrYoneticiCiz;
  const ul=document.getElementById("ulist");
  if(ul)ul.addEventListener("click",async e=>{
    const k=e.target.closest("button[data-otrk]"),h=e.target.closest("button[data-otrh]");if(!k&&!h)return;e.stopPropagation();
    try{
      if(k){if(!confirm((k.dataset.ad||"Kullanıcı")+" — "+(k.dataset.c||"cihaz")+" oturumu kapatılsın mı?"))return;
        await db.ref("oturum/"+k.dataset.otrk+"/"+k.dataset.sid).remove();
        denetimYaz("kullanici",k.dataset.ad||"","oturum kapatıldı: "+(k.dataset.c||k.dataset.sid),"oturum",k.dataset.otrk);toast("Oturum kapatıldı")}
      else{if(!confirm((h.dataset.ad||"Kullanıcı")+" tüm cihazlardan çıkarılsın mı?"))return;const u=h.dataset.otrh;
        await db.ref("kullanicilar/"+u+"/cikisT").set(firebase.database.ServerValue.TIMESTAMP);
        await db.ref("oturum/"+u).remove();
        denetimYaz("kullanici",h.dataset.ad||"","tüm cihazlardan çıkarıldı","oturum",u);toast("Tüm cihazlardan çıkarıldı")}
      }catch(err){toast(errText(err))}},true);
})();
