/* v195: VARDİYA / ÇALIŞMA SAATLERİ (deneme) — yönetici her kişiye vardiya planı verir (sabit ya da haftalık dönüşümlü),
   program planı olan kişinin ne zaman girip çıktığını kaydeder ve unutulan oturumları kendiliğinden kapatır.
   KURALLAR (varsayılan): esneklik 60 dk · vardiya bitince 10 dk boşta kalırsa çıkış · planlı bitişten 120 dk sonra her hâlükârda çıkış
   (kişi "Devam ediyorum" derse +60 dk) · vardiya dışı girişte 60 dk boşta kalırsa çıkış. Vardiya İÇİNDE hiçbir zaman otomatik çıkış yoktur.
   Kayıt: vardiya/kayit/{gün}/{uid}/{anahtar} = g giriş, a son işlem (dokunma), h son canlılık, c çıkış, n neden (k kendisi, o boşta, e en geç, y yönetici çıkardı, d yönetici düzeltti),
   pb/pt planlı başlangıç/bitiş, sb vardiya adı, d 1=vardiya dışı giriş, u uzatma dk.
   Çıkış saati: kişi kendisi çıkarsa o an; otomatik kapanırsa max(son işlem, min(son canlılık, planlı bitiş)) — yani uyuyan/kapanan cihaz için çalışmayı bıraktığı an,
   vardiya boyunca açık kalan cihaz için planlı bitiş ya da son dokunma (hangisi büyükse).
   Sistem kapalıyken (vardiya/ayar/acik !== true) ya da kişinin planı yokken bu dosya hiçbir şey yapmaz. */
(function(){
  const $=id=>document.getElementById(id);
  const DK=60000,SA=3600000;
  const pad=n=>String(n).padStart(2,"0");
  const lsG=k=>{try{return localStorage.getItem(k)}catch(e){return null}},lsS=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}};
  const LSK=u=>"vrdKayit_"+u;
  const AYV={esnek:60,bosta:10,engec:120,dis:60};
  const GUN=["Pzt","Sal","Çar","Per","Cum","Cmt","Paz"];
  const gKey=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
  const gParse=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s||"");return m?new Date(+m[1],+m[2]-1,+m[3]):null};
  const hm=s=>{const m=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(s||"");return m?+m[1]*60+ +m[2]:null};
  const sa=ms=>{const d=new Date(ms);return pad(d.getHours())+":"+pad(d.getMinutes())};
  const sure=ms=>{const m=Math.max(0,Math.round(ms/DK));return Math.floor(m/60)+" sa "+pad(m%60)+" dk"};
  const pzt=d=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-(x.getDay()+6)%7);return x};
  const gNo=d=>(d.getDay()+6)%7+1;
  const TSV=()=>firebase.database.ServerValue.TIMESTAMP;
  const ad0=()=>{try{return ad()}catch(e){return""}};
  const E_=s=>{try{return esc(s)}catch(e){return String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}};
  const cfg=a=>{const o=Object.assign({},AYV);["esnek","bosta","engec","dis"].forEach(k=>{if(a&&typeof a[k]==="number")o[k]=a[k]});return o};

  /* ====================== SAF HESAP (test edilebilir) ====================== */
  /* vardiya girdisi: şablon kimliği ya da "SS:DD-SS:DD" (özel saat) → {ad,b,t} (dakika) */
  function girdi(ay,e){
    if(!e)return null;const m=/^(\d\d:\d\d)-(\d\d:\d\d)$/.exec(e);
    if(m){const b=hm(m[1]),t=hm(m[2]);return b==null||t==null?null:{ad:m[1]+"–"+m[2],b:b,t:t}}
    const s=ay&&ay.sablon&&ay.sablon[e];if(!s)return null;const b=hm(s.bas),t=hm(s.bit);return b==null||t==null?null:{ad:s.ad||e,b:b,t:t}}
  /* D (yerel gece yarısı) günü başlayan vardiya; yoksa null */
  function vardiyaGun(plan,ay,D){
    if(!plan)return null;const k=gKey(D),o=plan.o&&plan.o[k];
    if(o){if(o==="izin")return null;const v=girdi(ay,o);return v?Object.assign({gun:k},v):null}
    if(String(plan.g||"").indexOf(String(gNo(D)))<0)return null;
    const L=[plan.d1,plan.d2,plan.d3].filter(Boolean);if(!L.length)return null;
    const r=gParse(plan.r)||pzt(D),w=Math.round((pzt(D)-pzt(r))/(7*86400000));
    const v=girdi(ay,L[((w%L.length)+L.length)%L.length]);return v?Object.assign({gun:k},v):null}
  const pen=(D,v)=>({pb:new Date(D.getFullYear(),D.getMonth(),D.getDate(),0,v.b).getTime(),pt:new Date(D.getFullYear(),D.getMonth(),D.getDate()+(v.t<=v.b?1:0),0,v.t).getTime()});
  /* t anına uyan vardiya (önceki gün/bugün/yarın başlayanlar; gece vardiyası gece yarısını aşar). esnek dk pay. */
  function eslestir(plan,ay,t,esnek){
    const b=new Date(t),es=(esnek==null?AYV.esnek:esnek)*DK;let en=null;
    for(let off=-1;off<=1;off++){
      const D=new Date(b.getFullYear(),b.getMonth(),b.getDate()+off),v=vardiyaGun(plan,ay,D);if(!v)continue;
      const w=pen(D,v);let dist=Infinity;
      if(t>=w.pb&&t<=w.pt)dist=0;else if(t<w.pb&&w.pb-t<=es)dist=w.pb-t;else if(t>w.pt&&t-w.pt<=es)dist=t-w.pt;
      if(dist<Infinity&&(!en||dist<en.dist))en={dist:dist,pb:w.pb,pt:w.pt,ad:v.ad,gun:v.gun}}
    return en}
  /* otomatik kapanma kararı: "e" en geç sınır, "o" boşta, null devam. k={pt,u,a} */
  function karar(k,t,c){
    const C=Object.assign({},AYV,c||{}),idle=t-k.a;
    if(k.pt){const lim=k.pt+C.engec*DK+(k.u||0)*DK;if(t>=lim)return"e";if(t>=k.pt&&idle>=C.bosta*DK)return"o";return null}
    return idle>=C.dis*DK?"o":null}
  const cikisSaati=(a,h,pt)=>pt?Math.max(a,Math.min(h,pt)):a;
  /* rapor için kayıt durumu (kapanmamış kayıt, cihaz ölmüş olsa bile kendiliğinden kapanmış sayılır) */
  function durum(r,t,c){
    if(r.c)return{c:+r.c,acik:false,n:r.n||"k"};
    const a=+r.a||+r.g,h=+r.h||a,pt=+r.pt||0,k=karar({pt:pt,u:+r.u||0,a:a},t,c);
    if(k)return{c:cikisSaati(a,h,pt),acik:false,n:k,tahmin:true};
    if(t-h>15*DK)return{acik:false,kopuk:true,son:h};
    return{acik:true}}

  /* ====================== ÇALIŞAN TARAFI ====================== */
  let A=null,OFF=0;
  const sv=()=>Date.now()+OFF;
  function vrdBaslat(u){if(window.KISI)return; /* v259 */
    if(!u||typeof db==="undefined")return;if(A&&A.uid===u.uid)return;vrdDurdur();
    const a=A={uid:u.uid,kapali:false,kayitHazir:false,busy:false,ay:null,plan:null,planOk:false,cfg:Object.assign({},AYV),pt:0,u:0,a:0,h:0,ref:null};
    a.cbO=s=>{OFF=+s.val()||0};a.cbA=s=>{if(A!==a)return;a.ay=s.val();degerlendir(a)};a.cbP=s=>{if(A!==a)return;a.plan=s.val();a.planOk=true;degerlendir(a)};
    a.rO=db.ref(".info/serverTimeOffset");a.rA=db.ref("vardiya/ayar");a.rP=db.ref("vardiya/plan/"+u.uid);
    a.rO.on("value",a.cbO,()=>{});a.rA.on("value",a.cbA,()=>{});a.rP.on("value",a.cbP,()=>{})}
  function vrdDurdur(){const a=A;A=null;if(!a)return;durdur(a);
    try{a.rO.off("value",a.cbO)}catch(e){}try{a.rA.off("value",a.cbA)}catch(e){}try{a.rP.off("value",a.cbP)}catch(e){}}
  function durdur(a){
    if(a.iv){clearInterval(a.iv);a.iv=null}
    if(a.act){["pointerdown","keydown","touchstart","wheel","scroll"].forEach(ev=>document.removeEventListener(ev,a.act,true));a.act=null}
    if(a.vis){document.removeEventListener("visibilitychange",a.vis);a.vis=null}
    try{const d=$("vrdDlg");if(d&&d.open)d.close()}catch(e){}}
  function degerlendir(a){
    if(A!==a||a.kapali||!a.planOk)return;
    const ac=!!(a.ay&&a.ay.acik===true);
    if(!ac||!a.plan){durdur(a);return}
    a.cfg=cfg(a.ay);
    if(!a.kayitHazir){if(!a.busy)kayitHazirla(a)}else if(!a.iv)baslat(a)}
  async function kayitHazirla(a){
    a.busy=true;
    try{
      const t0=sv(),eski=lsG(LSK(a.uid));
      if(eski){const p=eski.split("/");if(p.length===2){const yol="vardiya/kayit/"+p[0]+"/"+a.uid+"/"+p[1],s=await db.ref(yol).once("value");if(A!==a)return;
        const v=s.val();if(v&&!v.c){a.rec=v;a.ref=db.ref(yol)}else lsS(LSK(a.uid),null)}else lsS(LSK(a.uid),null)}
      if(!a.rec){
        const en=eslestir(a.plan,a.ay,t0,a.cfg.esnek),gun=gKey(new Date(t0)),k=db.ref("vardiya/kayit/"+gun+"/"+a.uid).push().key;
        const o={g:TSV(),a:TSV(),h:TSV(),d:en?0:1,cihaz:window.otrCihaz?String(otrCihaz()).slice(0,80):""};
        if(!o.cihaz)delete o.cihaz;
        if(en){o.pb=en.pb;o.pt=en.pt;o.sb=String(en.ad).slice(0,40)}
        a.ref=db.ref("vardiya/kayit/"+gun+"/"+a.uid+"/"+k);await a.ref.set(o);if(A!==a)return;
        lsS(LSK(a.uid),gun+"/"+k);a.rec=Object.assign({},o,{g:t0,a:t0,h:t0})}
      a.pt=+a.rec.pt||0;a.u=+a.rec.u||0;a.a=+a.rec.a||+a.rec.g||sv();a.h=+a.rec.h||a.a;a.aW=a.a;a.hW=sv();
      a.kayitHazir=true;baslat(a);tik(a)
    }catch(e){/* kural yayınlanmamış ya da çevrimdışı: sessizce geç */}
    finally{a.busy=false}}
  function baslat(a){
    if(a.iv)return;
    a.iv=setInterval(()=>tik(a),30000);
    a.act=()=>onAct(a);["pointerdown","keydown","touchstart","wheel","scroll"].forEach(ev=>document.addEventListener(ev,a.act,{capture:true,passive:true}));
    a.vis=()=>{if(A!==a||a.kapali)return;if(document.visibilityState==="hidden")yaz(a,true);else tik(a)};document.addEventListener("visibilitychange",a.vis)}
  function onAct(a){
    if(A!==a||a.kapali)return;const t=sv();
    if(t-a.h>8*DK){tik(a);if(a.kapali)return} /* uyku/kopukluk sonrası ilk dokunuş: önce eski duruma göre değerlendir */
    a.a=t}
  function tik(a){
    if(A!==a||a.kapali||!a.kayitHazir)return;
    const t=sv(),c=a.cfg,k=karar({pt:a.pt,u:a.u,a:a.a},t,c);
    if(k){kapat(a,k,cikisSaati(a.a,a.h,a.pt),false);return}
    if(a.pt){const lim=a.pt+c.engec*DK+a.u*DK;if(t>=lim-10*DK&&t<lim)uyar(a,lim)}
    a.h=t;yaz(a,false)}
  function yaz(a,hemen){
    if(!a.ref||a.kapali)return;const t=sv(),ch=a.a>(a.aW||0);
    if(hemen||(ch&&t-(a.hW||0)>=150000)||t-(a.hW||0)>=300000){
      const o={h:TSV()};if(ch)o.a=Math.min(a.a,t);a.aW=a.a;a.hW=t;a.ref.update(o).catch(()=>{})}}
  async function kapat(a,n,c,sessiz){
    if(a.kapali)return;a.kapali=true;durdur(a);
    const t=sv(),o={c:Math.min(c,t),n:n,a:Math.min(a.a,t)};
    try{await Promise.race([a.ref.update(o),new Promise(r=>setTimeout(r,2500))])}catch(e){}
    lsS(LSK(a.uid),null);
    if(sessiz)return;
    try{toast(n==="e"?"🕘 Vardiya süresi doldu — çıkış yapıldı. Çalışıyorsanız yeniden giriş yapın.":a.pt?"🕘 Vardiyanız bitti ve ekran boşta kaldı — çıkış yapıldı.":"🕘 Uzun süre kullanılmadığı için çıkış yapıldı.")}catch(e){}
    setTimeout(()=>{try{window.otrCikis?otrCikis():auth.signOut()}catch(e){}},50)}
  /* kullanıcı kendisi çıkarken (otrCikis) ya da yönetici oturumu kapatınca (oturum.js cik) çağrılır */
  async function vrdCikis(n){const a=A;if(!a||a.kapali||!a.ref||!a.kayitHazir)return;await kapat(a,n||"k",sv(),true)}
  function uyar(a,lim){
    if(a.uyarLim===lim)return;a.uyarLim=lim;
    let d=$("vrdDlg");if(!d){d=document.createElement("dialog");d.id="vrdDlg";document.body.appendChild(d)}
    d.innerHTML='<h3 style="margin:0 0 8px">🕘 Vardiya saatiniz geçti</h3><p style="margin:0 0 10px;font-size:16px;line-height:1.4">Oturumunuz saat <b>'+sa(lim)+'</b> civarında otomatik kapanacak. Çalışmaya devam ediyor musunuz?</p>'
      +'<button type="button" class="btn b3" data-vd="dev">✅ Devam ediyorum (+1 saat)</button><button type="button" class="btn b6" data-vd="cik">🚪 Çıkış yap</button>';
    d.onclick=e=>{const b=e.target.closest("[data-vd]");if(!b)return;
      if(b.dataset.vd==="dev"){if(A!==a||a.kapali)return;a.u=Math.min(480,a.u+60);a.a=sv();a.uyarLim=0;try{a.ref.update({u:a.u,a:Math.min(a.a,sv()),h:TSV()}).catch(()=>{})}catch(er){}d.close();try{toast("✓ 1 saat uzatıldı")}catch(er){}}
      else{d.close();try{window.otrCikis?otrCikis():auth.signOut()}catch(er){}}};
    try{if(!d.open)d.showModal()}catch(e){}}
  window.vrdBaslat=vrdBaslat;window.vrdDurdur=vrdDurdur;window.vrdCikis=vrdCikis;
  window.vrdOzet=()=>{const a=A;if(!a||!a.ay||a.ay.acik!==true||!a.plan)return"";
    const v=vardiyaGun(a.plan,a.ay,new Date(new Date().getFullYear(),new Date().getMonth(),new Date().getDate()));
    return v?"🕘 Bugün: "+v.ad+" "+pad(Math.floor(v.b/60))+":"+pad(v.b%60)+"–"+pad(Math.floor(v.t/60))+":"+pad(v.t%60):"🕘 Bugün vardiya yok"};
  window.vrdT={girdi:girdi,vardiyaGun:vardiyaGun,eslestir:eslestir,karar:karar,durum:durum,cikisSaati:cikisSaati,gKey:gKey,durumA:()=>A};
  window.addEventListener("load",()=>{try{if(auth.currentUser&&typeof rec!=="undefined"&&rec&&rec.onay)vrdBaslat(auth.currentUser)}catch(e){}});

  /* ====================== YÖNETİCİ: Ayarlar › 🕘 Vardiya ====================== */
  const Y={ay:{},plan:{},kul:{},gun:gKey(new Date()),kayit:{},edit:null,E:null,rRef:null,rCb:null,yuklu:false};
  const kok=()=>document.querySelector('[data-ay="vrd"] .ayI');
  const kisiAd=uid=>{const k=Y.kul[uid]||{};return k.ad||k.kullanici||"?"};
  const onayli=()=>Object.entries(Y.kul).filter(([id,k])=>k&&k.onay===true).sort((x,y)=>String(x[1].ad||"").localeCompare(String(y[1].ad||""),"tr"));
  const sabAd=id=>{const s=(Y.ay.sablon||{})[id];return s?s.ad+" "+s.bas+"–"+s.bit:null};
  const girdiAd=e=>{if(!e)return"";if(/^\d\d:\d\d-\d\d:\d\d$/.test(e))return e.replace("-","–");return sabAd(e)||"(silinmiş vardiya)"};
  const gunOzet=g=>{g=String(g||"");if(g==="12345")return"Pzt–Cum";if(g==="1234567")return"Her gün";if(g==="123456")return"Pzt–Cmt";return g.split("").map(x=>GUN[+x-1]).join(", ")};
  const hftIdx=(plan,t)=>{const L=[plan.d1,plan.d2,plan.d3].filter(Boolean),r=gParse(plan.r)||pzt(t);return L.length?(((Math.round((pzt(t)-pzt(r))/(7*86400000))%L.length)+L.length)%L.length):0};
  function planOzet(p){
    if(!p)return'<span style="color:#94a3b8">Plan yok</span>';
    const L=[p.d1,p.d2,p.d3].filter(Boolean),bu=hftIdx(p,new Date());
    return gunOzet(p.g)+" · "+(L.length>1?L.map((e,i)=>(i===bu?"<b>":"")+girdiAd(e)+(i===bu?"</b>":"")).join(" → ")+' <span style="color:#64748b">(bu hafta kalın)</span>':girdiAd(L[0]))}
  const tutar=(s,a)=>String(s||"").slice(0,a);
  async function yukle(){
    const [a,p,k]=await Promise.all([db.ref("vardiya/ayar").once("value"),db.ref("vardiya/plan").once("value"),db.ref("kullanicilar").once("value")]);
    Y.ay=a.val()||{};Y.plan=p.val()||{};Y.kul=k.val()||{};
    if(!Y.ay.sablon||!Object.keys(Y.ay.sablon).length){ /* ilk açılış: 12 saatlik Gündüz / Gece hazır gelsin (sistem kapalı olduğu için hiçbir şeyi değiştirmez) */
      const S={gunduz:{ad:"Gündüz",bas:"07:00",bit:"19:00"},gece:{ad:"Gece",bas:"19:00",bit:"07:00"}};
      try{await db.ref("vardiya/ayar/sablon").set(S);Y.ay.sablon=S}catch(e){}}
    Y.yuklu=true}
  async function vrdYoneticiAc(){
    if(typeof isAdmin!=="function"||!isAdmin())return;const K=kok();if(!K)return;
    K.innerHTML='<div class="mut" style="padding:6px">Yükleniyor…</div>';
    try{await yukle()}catch(e){K.innerHTML='<div class="mut" style="padding:6px">Yüklenemedi: '+E_(errText(e))+'<br>Kurallar henüz yayınlanmamış olabilir.</div>';return}
    K.innerHTML='<div id="vrdD"></div>'
      +'<details class="vrdB" id="vrdSab"><summary>🧩 Vardiya şablonları (Gündüz, Gece…)</summary><div id="vrdSabI"></div></details>'
      +'<details class="vrdB" id="vrdKis" open><summary>👥 Kişilerin çalışma planı</summary><div id="vrdKisI"></div></details>'
      +'<details class="vrdB" id="vrdRap" open><summary>📋 Giriş / çıkış raporu</summary><div id="vrdRapI"></div></details>';
    cizDurum();cizSablon();cizKisi();cizRapor();raporDinle()}
  window.vrdYoneticiAc=vrdYoneticiAc;
  const dAy=$("dPano");if(dAy)dAy.addEventListener("close",()=>raporKes());
  function raporKes(){if(Y.rRef&&Y.rCb){try{Y.rRef.off("value",Y.rCb)}catch(e){}}Y.rRef=null;Y.rCb=null}

  /* ---- durum + süreler ---- */
  function cizDurum(){
    const c=cfg(Y.ay),ac=Y.ay.acik===true,n=Object.keys(Y.plan).length;
    $("vrdD").innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;margin-bottom:8px;background:'+(ac?"#f0fdf4":"#f1f5f9")+'"><div><b>Vardiya sistemi: '+(ac?'<span style="color:#16a34a">AÇIK</span>':'<span style="color:#64748b">KAPALI</span>')+'</b><div class="sub">'+n+' kişide plan var'+(ac?"":" · kapalıyken hiçbir kişi etkilenmez")+'</div></div><button type="button" class="btn sm '+(ac?"b5":"b3")+'" style="width:auto;margin:0" data-vr="tog">'+(ac?"Kapat":"Aç")+'</button></div>'
      +'<div class="vrdG"><label>Esneklik payı (dk)<input type="number" inputmode="numeric" id="vrdEs" min="0" max="240" value="'+c.esnek+'"></label>'
      +'<label>Vardiya bitince boşta kalınca çıkış (dk)<input type="number" inputmode="numeric" id="vrdBo" min="1" max="120" value="'+c.bosta+'"></label>'
      +'<label>En geç sınır: planlı bitişten sonra (dk)<input type="number" inputmode="numeric" id="vrdEg" min="0" max="720" value="'+c.engec+'"></label>'
      +'<label>Vardiya dışı girişte boşta çıkış (dk)<input type="number" inputmode="numeric" id="vrdDi" min="5" max="600" value="'+c.dis+'"></label></div>'
      +'<button type="button" class="btn sm b6" style="margin-bottom:6px" data-vr="ayKay">💾 Süreleri kaydet</button>'
      +'<div class="mut" style="font-size:12px;margin-bottom:10px;line-height:1.45">Planı olan kişi vardiya bitiminden sonra ekrana dokunmazsa «boşta» süresi dolunca kendiliğinden çıkış yapılır; kaydedilen çıkış saati son kullanım saatidir. Vardiya içinde otomatik çıkış olmaz. Planı olmayan kişiler (yöneticiler dahil) hiç etkilenmez.</div>'}
  async function ayKay(){
    const v=id=>+($(id).value||NaN),es=v("vrdEs"),bo=v("vrdBo"),eg=v("vrdEg"),di=v("vrdDi");
    if(!(es>=0&&es<=240&&bo>=1&&bo<=120&&eg>=0&&eg<=720&&di>=5&&di<=600)){toast("Süreler geçersiz (esneklik 0–240, boşta 1–120, en geç 0–720, vardiya dışı 5–600)");return}
    try{await db.ref("vardiya/ayar").update({esnek:Math.round(es),bosta:Math.round(bo),engec:Math.round(eg),dis:Math.round(di),kim:tutar(ad0(),100),zaman:TSV()});
      Object.assign(Y.ay,{esnek:Math.round(es),bosta:Math.round(bo),engec:Math.round(eg),dis:Math.round(di)});
      denetimYaz("vardiya","Vardiya süreleri","esnek "+es+" · boşta "+bo+" · en geç "+eg+" · dışı "+di,"vardiya");toast("✓ Süreler kaydedildi");cizDurum()}catch(e){toast(errText(e))}}
  async function togle(){
    const ac=Y.ay.acik===true;
    if(!ac){
      const n=Object.keys(Y.plan).length;
      if(!n){toast("Önce en az bir kişiye plan verin (aşağıda «Kişilerin çalışma planı»).");return}
      if(!confirm("🕘 VARDİYA SİSTEMİ AÇILSIN MI?\n\n"+n+" kişinin giriş/çıkışı kaydedilecek. Planı olan kişi vardiyası bitince ekrana dokunmazsa otomatik çıkış yapılır.\n\nDeneme niyetine açılır; istediğiniz an «Kapat» diyebilirsiniz.\n\nEmin misiniz?"))return}
    else if(!confirm("Vardiya sistemi KAPATILSIN mı?\n\nOtomatik çıkış ve giriş/çıkış kaydı durur (eski kayıtlar silinmez)."))return;
    try{await db.ref("vardiya/ayar").update({acik:!ac,kim:tutar(ad0(),100),zaman:TSV()});Y.ay.acik=!ac;
      denetimYaz("vardiya","Vardiya sistemi",ac?"kapatıldı":"açıldı","vardiya");toast(ac?"Vardiya sistemi kapatıldı":"✓ Vardiya sistemi açıldı");cizDurum()}catch(e){toast(errText(e))}}

  /* ---- şablonlar ---- */
  function cizSablon(){
    const S=Y.ay.sablon||{};
    $("vrdSabI").innerHTML='<div class="mut" style="font-size:12px;margin-bottom:6px">Bitiş saati başlangıçtan küçükse vardiya gece yarısını aşar (ör. 19:00–07:00).</div>'
      +Object.entries(S).map(([id,s])=>'<div class="vrdSr" data-sid="'+E_(id)+'"><input data-f="ad" maxlength="30" value="'+E_(s.ad)+'" aria-label="Vardiya adı"><input type="time" data-f="bas" value="'+E_(s.bas)+'" aria-label="Başlangıç"><input type="time" data-f="bit" value="'+E_(s.bit)+'" aria-label="Bitiş"><button type="button" class="btn sm b5" style="margin:0;padding:6px" data-vr="sabSil" data-sid="'+E_(id)+'" aria-label="Vardiyayı sil">🗑</button></div>').join("")
      +'<button type="button" class="btn sm b6" data-vr="sabEkle">➕ Vardiya ekle</button><button type="button" class="btn sm b3" data-vr="sabKay">💾 Vardiyaları kaydet</button>'}
  function sabOku(){const o={};let hata="";
    document.querySelectorAll("#vrdSabI .vrdSr").forEach(r=>{const id=r.dataset.sid,f=n=>r.querySelector('[data-f="'+n+'"]').value.trim();
      const s={ad:f("ad"),bas:f("bas"),bit:f("bit")};
      if(!s.ad)hata="Her vardiyanın bir adı olmalı";else if(hm(s.bas)==null||hm(s.bit)==null)hata="«"+s.ad+"» için saatleri seçin";else if(s.bas===s.bit)hata="«"+s.ad+"»: başlangıç ve bitiş aynı olamaz";
      o[id]=s});
    return{o:o,hata:hata}}
  const kullanimda=id=>Object.entries(Y.plan).filter(([u,p])=>[p.d1,p.d2,p.d3].includes(id)||Object.values(p.o||{}).includes(id)).map(([u])=>kisiAd(u));
  async function sabKay(){
    const r=sabOku();if(r.hata){toast(r.hata);return}
    const eksik=Object.keys(Y.ay.sablon||{}).filter(id=>!r.o[id]&&kullanimda(id).length);if(eksik.length){toast("Planlarda kullanılan vardiya silinemez");return}
    try{await db.ref("vardiya/ayar/sablon").set(Object.keys(r.o).length?r.o:null);Y.ay.sablon=r.o;denetimYaz("vardiya","Vardiya şablonları",Object.values(r.o).map(s=>s.ad+" "+s.bas+"–"+s.bit).join(" · "),"vardiya");toast("✓ Vardiyalar kaydedildi");cizSablon();cizKisi()}catch(e){toast(errText(e))}}
  async function sabSil(id){
    const kul=kullanimda(id);if(kul.length){toast("«"+((Y.ay.sablon||{})[id]||{}).ad+"» şu kişilerin planında: "+kul.join(", ")+". Önce onları değiştirin.");return}
    const ad=((Y.ay.sablon||{})[id]||{}).ad||"Bu vardiya";
    if(!confirm("«"+ad+"» vardiyası SİLİNECEK.\n\nEmin misiniz?"))return;
    try{if((Y.ay.sablon||{})[id])await db.ref("vardiya/ayar/sablon/"+id).remove();if(Y.ay.sablon)delete Y.ay.sablon[id];denetimYaz("vardiya",ad,"vardiya şablonu silindi","vardiya");toast("Vardiya silindi");cizSablon();cizKisi()}catch(e){toast(errText(e))}}

  /* ---- kişiler ---- */
  function cizKisi(){
    const L=onayli();
    $("vrdKisI").innerHTML=L.map(([uid,k])=>{const p=Y.plan[uid];
      return '<div class="vrdK" data-uid="'+E_(uid)+'"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div style="min-width:0"><b>'+E_(k.ad||k.kullanici||"?")+'</b> <span class="sub">'+E_(k.rol||"")+(k.yonetici?" · Yönetici":"")+'</span><div style="font-size:13px;margin-top:2px">'+planOzet(p)+'</div></div><button type="button" class="btn sm b6" style="width:auto;margin:0;flex:none" data-vr="kisDuz" data-uid="'+E_(uid)+'">'+(Y.edit===uid?"Kapat":(p?"Düzenle":"Plan ver"))+'</button></div>'
        +(Y.edit===uid?'<div class="vrdEd">'+planFormu(uid)+'</div>':"")+'</div>'}).join("")||'<div class="mut">Onaylı kullanıcı yok.</div>'}
  const secenek=(sec,ozel)=>'<option value="">— yok —</option>'+Object.entries(Y.ay.sablon||{}).map(([id,s])=>'<option value="'+E_(id)+'"'+(sec===id?" selected":"")+'>'+E_(s.ad)+" "+E_(s.bas)+"–"+E_(s.bit)+'</option>').join("")+(ozel?'<option value="ozel"'+(sec==="ozel"?" selected":"")+'>Özel saat…</option>':"");
  function formaBaslat(uid){
    const p=Y.plan[uid],E={uid:uid,g:String(p?p.g:"12345"),sl:["","",""],ob:["","",""],ot:["","",""],k:1,o:Object.assign({},p&&p.o)};
    if(p){[p.d1,p.d2,p.d3].forEach((e,i)=>{if(!e)return;const m=/^(\d\d:\d\d)-(\d\d:\d\d)$/.exec(e);if(m){E.sl[i]="ozel";E.ob[i]=m[1];E.ot[i]=m[2]}else E.sl[i]=e});E.k=hftIdx(p,new Date())+1}
    else E.sl[0]=Object.keys(Y.ay.sablon||{})[0]||"";
    Y.E=E}
  function planFormu(uid){
    if(!Y.E||Y.E.uid!==uid)formaBaslat(uid);const E=Y.E,dolu=E.sl.filter(Boolean).length||1;
    const gn=GUN.map((n,i)=>'<label class="vrdCk"><input type="checkbox" data-pg="'+(i+1)+'"'+(E.g.indexOf(String(i+1))>=0?" checked":"")+'><span>'+n+'</span></label>').join("");
    const sl=[0,1,2].map(i=>'<div class="vrdSl"><span>'+(i+1)+'. hafta</span><select data-sl="'+i+'">'+secenek(E.sl[i],true)+'</select><span data-oz="'+i+'" class="'+(E.sl[i]==="ozel"?"":"hide")+'" style="display:flex;gap:4px;align-items:center"><input type="time" data-ob="'+i+'" value="'+E_(E.ob[i])+'"> – <input type="time" data-ot="'+i+'" value="'+E_(E.ot[i])+'"></span></div>').join("");
    const bu='<select data-k="1">'+[1,2,3].filter(i=>i<=Math.max(dolu,1)).map(i=>'<option value="'+i+'"'+(E.k===i?" selected":"")+'>'+i+'. hafta</option>').join("")+'</select>';
    const oz=Object.entries(E.o).sort().map(([d,v])=>'<div style="display:flex;justify-content:space-between;gap:6px;font-size:13px;padding:2px 0"><span>'+E_(d.split("-").reverse().join("."))+' → <b>'+E_(v==="izin"?"Çalışmıyor (izin)":girdiAd(v))+'</b></span><button type="button" class="btn sm b5" style="width:auto;margin:0;padding:2px 8px" data-vr="ozelSil" data-d="'+E_(d)+'">✕</button></div>').join("");
    return '<label style="text-transform:none;font-size:13px;margin-top:8px">Çalıştığı günler</label><div class="vrdGn">'+gn+'</div>'
      +'<label style="text-transform:none;font-size:13px;margin-top:8px">Vardiya sırası <span class="mut" style="font-weight:400">(1 vardiya = hep aynı · 2–3 vardiya = haftalık dönüşümlü)</span></label>'+sl
      +'<div class="vrdSl" id="vrdBuH" style="margin-top:4px"><span>Bu hafta</span>'+bu+'</div>'
      +'<label style="text-transform:none;font-size:13px;margin-top:8px">Tek seferlik değişiklik <span class="mut" style="font-weight:400">(izin, o güne özel vardiya)</span></label>'+oz
      +'<div style="display:grid;gap:6px;margin-top:4px"><input type="date" data-od="1"><select data-ov="1"><option value="izin">Çalışmıyor (izin)</option>'+secenek("",false).replace('<option value="">— yok —</option>',"")+'</select><button type="button" class="btn sm b6" style="margin:0" data-vr="ozelEkle">➕ Bu değişikliği ekle</button></div>'
      +'<button type="button" class="btn b3" data-vr="planKay" data-uid="'+E_(uid)+'">💾 Planı kaydet</button>'+(Y.plan[uid]?'<button type="button" class="btn sm b5" data-vr="planSil" data-uid="'+E_(uid)+'">🗑 Planı kaldır</button>':"")}
  function formOku(){ /* ekrandaki değerleri Y.E'ye al (yeniden çizimde kaybolmasın) */
    const E=Y.E;if(!E)return;
    const g=[...document.querySelectorAll("#vrdKisI [data-pg]")].filter(c=>c.checked).map(c=>c.dataset.pg).join("");if(document.querySelector("#vrdKisI [data-pg]"))E.g=g;
    [0,1,2].forEach(i=>{const s=document.querySelector('#vrdKisI [data-sl="'+i+'"]');if(!s)return;E.sl[i]=s.value;E.ob[i]=(document.querySelector('#vrdKisI [data-ob="'+i+'"]')||{}).value||"";E.ot[i]=(document.querySelector('#vrdKisI [data-ot="'+i+'"]')||{}).value||""});
    const k=document.querySelector("#vrdKisI [data-k]");if(k)E.k=+k.value||1}
  async function planKay(uid){
    formOku();const E=Y.E;if(!E||E.uid!==uid)return;
    if(!E.g){toast("En az bir çalışma günü seçin");return}
    const d=[];for(let i=0;i<3;i++){let e=E.sl[i];if(e==="ozel"){if(hm(E.ob[i])==null||hm(E.ot[i])==null||E.ob[i]===E.ot[i]){toast((i+1)+". hafta için özel saatleri doğru girin");return}e=E.ob[i]+"-"+E.ot[i]}d.push(e)}
    const dz=d.filter(Boolean);if(!dz.length){toast("En az bir vardiya seçin");return}
    if(d[1]===""&&d[2]){toast("2. hafta boşken 3. hafta seçilemez");return}
    const r=pzt(new Date());r.setDate(r.getDate()-7*((Math.min(E.k,dz.length))-1));
    const o={g:E.g,d1:dz[0],r:gKey(r),kim:tutar(ad0(),100),zaman:TSV()};if(dz[1])o.d2=dz[1];if(dz[2])o.d3=dz[2];
    if(Object.keys(E.o).length)o.o=E.o;
    try{await db.ref("vardiya/plan/"+uid).set(o);Y.plan[uid]=Object.assign({},o,{zaman:Date.now()});
      denetimYaz("vardiya",kisiAd(uid),"plan: "+gunOzet(E.g)+" · "+dz.map(girdiAd).join(" → "),"vardiya",uid);toast("✓ Plan kaydedildi: "+kisiAd(uid));Y.edit=null;Y.E=null;cizKisi();cizDurum()}catch(e){toast(errText(e))}}
  async function planSil(uid){
    if(!confirm("🗑 "+kisiAd(uid)+" için vardiya planı KALDIRILACAK.\n\nBu kişi artık vardiyaya bağlı olmaz (otomatik çıkış uygulanmaz, giriş/çıkışı kaydedilmez). Eski kayıtlar silinmez.\n\nEmin misiniz?"))return;
    try{await db.ref("vardiya/plan/"+uid).remove();delete Y.plan[uid];denetimYaz("vardiya",kisiAd(uid),"vardiya planı kaldırıldı","vardiya",uid);toast("Plan kaldırıldı");Y.edit=null;Y.E=null;cizKisi();cizDurum()}catch(e){toast(errText(e))}}

  /* ---- rapor ---- */
  function raporDinle(){raporKes();Y.rRef=db.ref("vardiya/kayit/"+Y.gun);Y.rCb=s=>{Y.kayit=s.val()||{};cizRaporListe()};Y.rRef.on("value",Y.rCb,()=>{})}
  function cizRapor(){
    $("vrdRapI").innerHTML='<div style="display:grid;grid-template-columns:44px 1fr 44px;gap:6px;align-items:center"><button type="button" class="btn sm b6" style="margin:0;padding:6px" data-vr="gunO" aria-label="Önceki gün">◀</button><input type="date" id="vrdGun" value="'+Y.gun+'"><button type="button" class="btn sm b6" style="margin:0;padding:6px" data-vr="gunS" aria-label="Sonraki gün">▶</button></div>'
      +'<div id="vrdRapL" style="margin-top:6px"></div>';cizRaporListe()}
  const rz=(m,bg,fg)=>'<span class="vrdRz" style="background:'+bg+';color:'+fg+'">'+m+'</span>';
  function cizRaporListe(){
    const L=$("vrdRapL");if(!L)return;const t=Date.now(),c=cfg(Y.ay),es=c.esnek*DK;
    const T=[];Object.entries(Y.kayit||{}).forEach(([uid,m])=>Object.entries(m||{}).forEach(([key,r])=>T.push({uid:uid,key:key,r:r})));
    T.sort((x,y)=>(+x.r.g||0)-(+y.r.g||0));
    let ic=0,dis=0,oto=0;
    const satir=T.map(({uid,key,r})=>{
      const g=+r.g||0,pb=+r.pb||0,pt=+r.pt||0,d=durum(r,t,c);const R=[];
      if(d.acik){R.push(rz("🟢 İçeride","#dcfce7","#166534"));ic++}
      else if(d.kopuk)R.push(rz("⚪ Bağlantı yok · son "+sa(d.son),"#f1f5f9","#475569"));
      else{const n=d.n;if(n==="k")R.push(rz("✋ Kendisi çıktı","#e0f2fe","#075985"));else if(n==="o"||n==="e"){R.push(rz("🤖 "+(n==="e"?"En geç sınırda kapandı":"Boşta kapandı")+(d.tahmin?" (tahmini)":""),"#fef3c7","#92400e"));oto++}
        else if(n==="y")R.push(rz("👤 Yönetici çıkardı","#ede9fe","#5b21b6"));else if(n==="d")R.push(rz("✏️ Düzeltildi"+(r.dk?" · "+E_(r.dk):""),"#ede9fe","#5b21b6"))}
      if(r.d===1){R.push(rz("⚠️ Vardiya dışı giriş","#fee2e2","#991b1b"));dis++}
      if(pb&&g-pb>es)R.push(rz("⚠️ Geç giriş +"+sure(g-pb),"#fee2e2","#991b1b"));
      if(pt&&d.c){if(d.c-pt>es)R.push(rz("⏱ Geç çıkış +"+sure(d.c-pt),"#fef3c7","#92400e"));else if(pt-d.c>es)R.push(rz("⚠️ Erken çıkış −"+sure(pt-d.c),"#fee2e2","#991b1b"))}
      const gk=new Date(g),ck=d.c?new Date(d.c):null,ayri=ck&&gKey(ck)!==gKey(gk);
      return '<div class="vrdR"><div style="display:flex;justify-content:space-between;gap:6px"><b>'+E_(kisiAd(uid))+'</b><span class="sub">'+E_(r.sb||"Vardiya dışı")+(pt?" "+sa(pb)+"–"+sa(pt):"")+'</span></div>'
        +'<div>Giriş <b>'+sa(g)+'</b> → Çıkış <b>'+(d.c?sa(d.c)+(ayri?" (ertesi gün)":""):"—")+'</b>'+(d.c?' <span class="sub">('+sure(d.c-g)+')</span>':"")+(r.a?' <span class="sub">· son işlem '+sa(+r.a)+'</span>':"")+'</div>'
        +'<div>'+R.join("")+(d.acik?"":'<button type="button" class="btn sm b6" style="width:auto;margin:2px 0 0 4px;padding:2px 8px;font-size:12px" data-vr="rapDuz" data-uid="'+E_(uid)+'" data-key="'+E_(key)+'">✏️ Çıkış saatini düzelt</button>')+'</div></div>'}).join("");
    L.innerHTML=(T.length?'<div class="sub" style="margin-bottom:4px">'+T.length+' kayıt · içeride '+ic+' · vardiya dışı giriş '+dis+' · otomatik kapanan '+oto+'</div>'+satir:'<div class="mut" style="padding:8px 0">Bu gün için kayıt yok'+(Y.ay.acik===true?"":" (sistem kapalı)")+'.</div>')}
  async function rapDuz(uid,key){
    const r=((Y.kayit[uid]||{})[key]);if(!r)return;const g=+r.g,d=durum(r,Date.now(),cfg(Y.ay));
    const v=prompt(kisiAd(uid)+" — giriş "+sa(g)+"\nÇıkış saati (SS:DD, ör. 19:30):",d.c?sa(d.c):"");if(v==null)return;
    const m=hm(v.trim());if(m==null){toast("Saat geçersiz (örnek: 19:30)");return}
    const g0=new Date(g);let c=new Date(g0.getFullYear(),g0.getMonth(),g0.getDate(),0,m);if(c.getTime()<=g)c=new Date(c.getFullYear(),c.getMonth(),c.getDate()+1,0,m);
    if(c.getTime()>Date.now()+60000){toast("Çıkış saati gelecekte olamaz");return}
    if(!confirm("✏️ "+kisiAd(uid)+"\nÇıkış saati "+(d.c?sa(d.c):"—")+" yerine "+sa(c.getTime())+" olarak DÜZELTİLECEK.\n\nEmin misiniz?"))return;
    try{await db.ref("vardiya/kayit/"+Y.gun+"/"+uid+"/"+key).update({c:c.getTime(),n:"d",dk:tutar(ad0(),60)});
      denetimYaz("vardiya",kisiAd(uid),"çıkış saati düzeltildi: "+sa(c.getTime())+" ("+Y.gun+")","vardiya",uid);toast("✓ Çıkış saati düzeltildi")}catch(e){toast(errText(e))}}
  function gunGit(n){const d=gParse(Y.gun)||new Date();d.setDate(d.getDate()+n);Y.gun=gKey(d);cizRapor();raporDinle()}

  /* ---- olaylar ---- */
  document.addEventListener("click",e=>{
    const b=e.target.closest("[data-ay=vrd] [data-vr]");if(!b)return;const v=b.dataset.vr;
    if(v==="tog")togle();else if(v==="ayKay")ayKay();
    else if(v==="sabEkle"){const r=sabOku();Y.ay.sablon=Object.assign({},r.o);let id="v"+Date.now().toString(36);Y.ay.sablon[id]={ad:"Yeni vardiya",bas:"08:00",bit:"16:00"};cizSablon()}
    else if(v==="sabKay")sabKay();else if(v==="sabSil")sabSil(b.dataset.sid);
    else if(v==="kisDuz"){const u=b.dataset.uid;if(Y.edit===u){Y.edit=null;Y.E=null}else{Y.edit=u;Y.E=null}cizKisi()}
    else if(v==="planKay")planKay(b.dataset.uid);else if(v==="planSil")planSil(b.dataset.uid);
    else if(v==="ozelEkle"){formOku();const d=(document.querySelector("#vrdKisI [data-od]")||{}).value,x=(document.querySelector("#vrdKisI [data-ov]")||{}).value;
      if(!gParse(d)){toast("Önce tarihi seçin");return}Y.E.o[d]=x;cizKisi()}
    else if(v==="ozelSil"){formOku();delete Y.E.o[b.dataset.d];cizKisi()}
    else if(v==="gunO")gunGit(-1);else if(v==="gunS")gunGit(1);
    else if(v==="rapDuz")rapDuz(b.dataset.uid,b.dataset.key)});
  document.addEventListener("change",e=>{
    if(e.target.id==="vrdGun"){const d=gParse(e.target.value);if(d){Y.gun=gKey(d);raporDinle();cizRaporListe()}return}
    const s=e.target.closest("#vrdKisI [data-sl]");if(s){const i=s.dataset.sl,z=document.querySelector('#vrdKisI [data-oz="'+i+'"]');if(z)z.classList.toggle("hide",s.value!=="ozel");formOku();
      const bh=$("vrdBuH");if(bh&&Y.E){const dolu=Y.E.sl.filter(Boolean).length||1;Y.E.k=Math.min(Y.E.k,dolu);const sel=bh.querySelector("select");if(sel)sel.innerHTML=[1,2,3].filter(n=>n<=dolu).map(n=>'<option value="'+n+'"'+(Y.E.k===n?" selected":"")+'>'+n+'. hafta</option>').join("")}}});
})();
