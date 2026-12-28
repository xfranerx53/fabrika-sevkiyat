/* sayim.js — (v222) STOK SAYIMI HATIRLATMASI + ekran üstü şeritler
   v261: gece:{acik,gun,saat,tekrar} ikinci dilim (gece vardiyası; ikinci saat küçükse ertesi güne sayılır). Vardiyası tanımlı kişiye yalnız kendi vardiyasındaki sayım gösterilir (window.VP, vardiyaplan.js).
   Ayar: ayarlar/stokSayim {acik, gun:"5" (1 Pzt … 7 Paz, «15» = Pzt+Cum), saat, tekrar ("" = yok), kim, z, son:{z,tur,kisi,tel}} — yalnız yönetici yazar (⚙️ Ayarlar › 📋 Stok sayımı).
   Bildirimi bildirim sunucusu gönderir («scheduled», 15 dk'da bir bakar): uygulama kapalıyken de çalışır.
   Burada: sayım gününden bölüm sayılana kadar Üretim / ana menü / stok ekranında şerit; son sayım bilgisi (stokSayim/{bolum}); telefon bildirimi kapalı olana «Aç» şeridi. */
(function(){
  const BL=["ekstruder","baski","kesim","sevk","yon"],NE={sevk:"Streç filmleri, boş streç kolilerini ve masuraları"},ne=b=>NE[b]||esc(SBOLUM[b])+" malzemelerini",GUN=["Pzt","Sal","Çar","Per","Cum","Cmt","Paz"],GUNU=["Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi","Pazar"];
  let A=null,V={},refs=[],kim=null,hazir=0;
  const g0=t=>{const d=new Date(t);d.setHours(0,0,0,0);return+d},gNo=t=>(new Date(t).getDay()+6)%7+1;
  const kisa=s=>String(s||"").replace(/\s*\([^)]*\)$/,"");
  const gunYaz=z=>{const g=Math.round((g0(Date.now())-g0(+z))/864e5);return g<=0?"bugün":g===1?"dün":g+" gün önce"};
  const sonYaz=b=>V[b]?gunYaz(V[b].z)+" ("+kisa(V[b].kim)+")":"hiç yapılmadı";
  const ayar=()=>({acik:!A||A.acik!==false,gun:/^[1-7]{1,7}$/.test((A&&A.gun)||"")?A.gun:"5",saat:(A&&A.saat)||"09:00",tekrar:A&&A.tekrar!=null?A.tekrar:"15:00",z:+(A&&A.z)||0,gece:geceAy()});
  const HM=/^([01]\d|2[0-3]):[0-5]\d$/,dkS=s=>+s.slice(0,2)*60+ +s.slice(3),an=(D,dk)=>{const d=new Date(D);d.setHours(0,dk,0,0);return+d},GB=["ekstruder","baski","kesim"];
  const geceAy=()=>{const n=A&&A.gece;return n&&n.acik!==false&&/^[1-7]{1,7}$/.test(n.gun||"")&&HM.test(n.saat||"")?{gun:n.gun,saat:n.saat,tekrar:HM.test(n.tekrar||"")?n.tekrar:""}:null};
  const saatler=(x,D)=>{const s=dkS(x.saat),t=x.tekrar?dkS(x.tekrar):null;return[an(D,s),t===null?0:an(D,t+(t<=s?1440:0))]};
  /* v265: gece sayımı, haftanın gececisine o gün «çalışma günü» olmasa da görünür (sayım, vardiyası olmayan bir geceye konmuşsa); izinliye görünmez */
  const herGun=p=>Object.assign({},p,{g:"1234567"});
  /* v267: gece sayımı, gece vardiyasının başladığı saatten (19:15) sonra yapılırsa geçerlidir; saat vardiya ayarından okunur */
  const geceBas=t1=>{let en=0;const L=window.VP&&VP.sab?VP.sab().map(s=>s.v):[];[1,0].forEach(i=>{const g=new Date(g0(t1));g.setDate(g.getDate()-i);L.forEach(v=>{if(v.t>v.b)return;const b=an(+g,v.b);if(b<=t1&&t1<an(+g,v.t+1440)&&b>en)en=b})});return en||t1-2*36e5};
  /* geçerli sayım: gündüz ya da gece diliminin en son başlayanı (7 gün geriye); ayar kaydedilmeden önceki günler sayılmaz.
     Gece sayımı, vardiyası tanımsız olana ve ofise yalnız o gece görünür; vardiyası tanımlı çalışana yalnız kendi vardiyasındaki sayım görünür. */
  function gunu(){const a=ayar();if(!A||!a.acik)return null;const t=Date.now(),b=g0(t),L=[],ofis=!opRol()&&!sofor(),pl=!ofis&&window.VP&&VP.benim();
    for(const[sl,x]of[["g",a],["n",a.gece]]){if(!x)continue;const n=sl==="n";for(let i=0;i<7;i++){const d=new Date(b);d.setDate(d.getDate()-i);const D=+d;if(D<g0(a.z))break;if(!x.gun.includes(String(gNo(D))))continue;
      const[t1,t2]=saatler(x,D),bas=n?geceBas(t1):D,bu=n?t<t1+12*36e5:i===0;if(t<bas)continue;
      if(n&&!pl&&(t<t1||!bu||!ofis&&!opRol()))continue;if(pl&&![pl].concat(n?[herGun(pl)]:[]).some(p=>VP.onda(p,t1)||t2&&VP.onda(p,t2)))continue;
      L.push({t:bas,bugun:bu,ad:GUNU[gNo(D)-1],gece:n});break}}
    return L.sort((p,q)=>q.t-p.t)[0]||null}
  const bekl=g=>g.gece?(A.son&&A.son.sl==="n"&&+A.son.z>=g.t&&typeof A.son.bek==="string"?A.son.bek.split(",").filter(Boolean):GB):BL;
  const eksik=()=>{const g=gunu();return g?bekl(g).filter(b=>!(V[b]&&+V[b].z>=g.t)):[]};
  const gBas=g=>g.bugun?(g.gece?"🌙 Bu gece stok sayımı var":"📋 Bugün stok sayımı günü"):"⏰ "+esc(g.ad)+(g.gece?" gecesi":" günkü")+" stok sayımı ";

  /* ---------- şeritler ---------- */
  const yer=(id,ust,once)=>{let e=$(id);if(!e){const u=typeof ust==="string"?$(ust):ust;if(!u)return null;e=document.createElement("div");e.id=id;u.insertBefore(e,once||u.firstChild)}return e};
  const kutu=(ren,ic,dug)=>'<div class="srt '+ren+'"><div>'+ic+'</div>'+dug+'</div>';
  const koy=(e,h)=>{if(e&&e.dataset.h!==h){e.dataset.h=h;e.innerHTML=h}};
  function ciz(){
    if(!user||!rec||rec.onay!==true)return;
    const g=gunu(),ek=eksik(),op=opRol(),so=!op&&sofor(),bl=!stokTam()&&stokBolum(),gor=modGor("stok");
    let u="",m="",s="";
    if(hazir&&g&&gor&&ek.length){
      if((op||so)&&bl){if(ek.includes(bl))u=kutu(g.bugun?"mavi":"sari","<b>"+gBas(g)+(g.bugun?"":"yapılmadı")+"</b><br>"+ne(bl)+" sayıp yazın.",'<button type="button" class="btn b2 sm" data-say="ac">Şimdi say</button>')}
      else{const ben=isAdmin()&&ek.includes("yon"),say=ben?'<button type="button" class="btn b3 sm" data-say="yon">Şimdi say</button>':"";
        const t="<b>"+gBas(g)+(g.bugun?"":"eksik")+"</b><br>"+(ben?"<b>Hammadde (granül) sayımı sizde.</b> ":"")+(ek.some(b=>!ben||b!=="yon")?"Bekleyen: "+esc(ek.filter(b=>!ben||b!=="yon").map(b=>b==="yon"?"Yönetici (hammadde)":SBOLUM[b]).join(", ")):"");
        if(g.bugun||ben)m=kutu(g.bugun?"mavi":"sari",t,say||'<button type="button" class="btn b2 sm" data-say="git">Stoğu aç</button>');
        s=kutu(g.bugun?"mavi":"sari",t,say+(isAdmin()&&ek.length>(ben?1:0)?'<button type="button" class="btn b2 sm" data-say="hatirlat">🔔 Hatırlat</button>':""))}}
    const iz=kurGerek()||(izinGerek()?kutu("sari","<b>🔔 Telefonunuza bildirim gelsin mi?</b><br>Size iş gelince haber verir. Uygulama kapalıyken de gelir.",'<button type="button" class="btn b3 sm" data-say="izin">Aç</button><button type="button" class="srtX" data-say="sus" aria-label="Şimdi değil">✕</button>'):"");
    koy(yer("srtUr","pUr"),(anaBolum()?iz:"")+(so?"":u));if(so)m=s=u;
    {const pv=$("pSevk");if(pv&&(so||$("srtSev")))koy(yer("srtSev",pv),so?u:"")} /* v239: sayım şeridi şoförün Sevkiyat ekranında da */
    const mw=document.querySelector("#vMenu .menuWrap");koy(mw&&yer("srtMenu",mw,mw.querySelector(".menuBtn")),iz+m);
    const sb=$("sSayB");koy(sb&&yer("srtStok",sb.parentNode,sb),s)}
  function izinGerek(){try{return!window.KISI&&"Notification"in window&&Notification.permission==="default"&&!!window.PushManager&&!!window.bilIzinIste&&Date.now()-(+localStorage.getItem("bilSus")||0)>3*864e5}catch(e){return false}}
  /* v247: telefonda tarayıcıdan girmiş ama kurmamış → «Kur» (kur.js; Android'de tek düğme, iPhone'da resimli adımlar) */
  function kurGerek(){try{if(window.KISI||!window.kurGerekli||!kurGerekli()||Date.now()-(+localStorage.getItem("kurSus")||0)<3*864e5)return"";
    return kutu("mavi","<b>📲 Programı telefonunuza kurun</b><br>Ana ekrandan tek dokunuşla açılır, iş gelince telefon haber verir.",'<button type="button" class="btn b3 sm" data-say="kur">Kur</button><button type="button" class="srtX" data-say="kursus" aria-label="Şimdi değil">✕</button>')}catch(e){return""}}
  document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-say]");if(!b)return;const k=b.dataset.say;
    if(k==="ac"||k==="git")return sayimGit();if(k==="yon")return sayimGit(1);
    if(k==="izin"){bilIzinIste();setTimeout(ciz,4000);return}
    if(k==="sus"){try{localStorage.setItem("bilSus",Date.now())}catch(x){}ciz();return}
    if(k==="kur"){if(window.kurAc)kurAc();return}
    if(k==="kursus"){try{localStorage.setItem("kurSus",Date.now())}catch(x){}ciz();return}
    if(k==="hatirlat")hatirlat(b)});
  /* bildirime / şeride dokununca: stok ekranı; operatörde sayım penceresi de açılır */
  window.sayimGit=function(ac){ac=ac||isAdmin()&&hazir&&eksik().includes("yon");if(!modGor("stok"))return toast("Stok bölümüne erişim yetkiniz yok.");menuOk=true;modSec("stok");show("vApp");window.scrollTo(0,0);
    if(!ac&&stokTam()||!stokBolum()&&!stokTam()||!window.sayimAc)return;let n=0;const t=setInterval(()=>{if(panel!=="stok"||++n>40)return clearInterval(t);if(sKalem.length){clearInterval(t);const d=$("dSay");if(!(d&&d.open))sayimAc()}},200)};
  async function hatirlat(b){if(!isAdmin()||!window.bilIstek)return;const g=gunu(),s=g&&g.bugun?g:null,ek=(s?bekl(s):BL).filter(x=>!(V[x]&&+V[x].z>=(s?s.t:g0(Date.now()))));if(!ek.length)return toast("✓ Bütün bölümler saymış.");
    if(!confirm("Saymamış bölümlere hatırlatma gitsin mi?\n"+ek.map(x=>SBOLUM[x]).join(", ")))return;b.disabled=true;
    try{const j=await bilIstek("/sayim",{});toast(j.kisi?"✓ "+j.kisi+" kişiye hatırlatıldı"+(j.tel?" ("+j.tel+" telefona gitti)":""):"Hatırlatılacak kişi yok.")}catch(er){toast("⚠️ Gönderilemedi: "+(er.message||er))}b.disabled=false}

  /* ---------- son sayım bilgisi (operatör düğmesi + stok ekranı) ---------- */
  window.sayimBilgi=function(){if(!user||!rec||rec.onay!==true||!hazir)return;const bl=!stokTam()&&stokBolum(),e=$("uStokS"),y=$("sSayB");
    if(e)e.textContent=bl?"Son sayım: "+sonYaz(bl):"";
    if(y)koy(y,'<div class="mut" style="font-size:14px;margin:0 0 10px">🕘 Son sayım — '+(bl?[bl]:BL).map(b=>SBOLUM[b]+": <b>"+esc(sonYaz(b))+"</b>").join(" · ")+'</div>')};

  /* ---------- ⚙️ Ayarlar › Stok sayımı ---------- */
  const DIL={g:["☀️","Gündüz sayımı"],n:["🌙","Gece sayımı"]};
  window.sayimAyar=function(K){if(!isAdmin())return;const a=ayar(),n=(A&&A.gece)||{},ge=a.gece||{gun:/^[1-7]+$/.test(n.gun||"")?n.gun:"5",saat:HM.test(n.saat||"")?n.saat:"22:00",tekrar:n.tekrar!=null?n.tekrar:"02:00"};
    const G={g:a.gun,n:ge.gun},blok=(k,x,on)=>'<section class="saB" data-k="'+k+'"><label class="vpC" style="margin:0 0 8px"><input type="checkbox" data-sa="acik"'+(on?" checked":"")+'><span><b>'+DIL[k].join(" ")+'</b></span></label><div class="saI"><div class="vpG">'+GUN.map((y,i)=>'<button type="button" data-g="'+(i+1)+'" aria-pressed="'+x.gun.includes(String(i+1))+'" class="'+(x.gun.includes(String(i+1))?"on "+(k==="n"?"ge":"gu"):"")+'">'+y+'</button>').join("")+'</div>'+
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px"><label style="font-size:14px;text-transform:none">Bildirim saati<input type="time" data-sa="saat" value="'+esc(x.saat)+'"></label><label style="font-size:14px;text-transform:none">Saymayana tekrar<input type="time" data-sa="tekrar" value="'+esc(x.tekrar)+'"></label></div><div class="saO"></div></div></section>';
    K.innerHTML='<p class="mut" style="font-size:14px;margin:0 0 10px">Seçtiğiniz gün ve saatte otomatik bildirim gider. Her operatör ve sevkiyat kendi bölümünün malzemesini, hammaddeyi (granül) yalnız yöneticiler sayar. İkinci saatte yalnız saymayana yeniden hatırlatılır; istemezseniz o saati boş bırakın.</p>'+blok("g",a,a.acik)+blok("n",ge,a.acik&&!!a.gece)+
      '<div class="err" id="saE"></div><div style="display:flex;gap:8px"><button type="button" class="btn b3" id="saK" style="margin:0">💾 Kaydet</button><button type="button" class="btn b6" data-say="hatirlat" style="margin:0">🔔 Şimdi hatırlat</button></div>'+
      '<div id="saD" style="font-size:14px;margin-top:12px;line-height:1.6"></div>';
    const oku=k=>{const s=K.querySelector('.saB[data-k="'+k+'"]'),f=x=>s.querySelector('[data-sa="'+x+'"]');return{acik:f("acik").checked,gun:G[k],saat:f("saat").value.slice(0,5),tekrar:f("tekrar").value.slice(0,5)}};
    const yaz=()=>["g","n"].forEach(k=>{const x=oku(k),s=K.querySelector('.saB[data-k="'+k+'"]');s.querySelector(".saI").classList.toggle("hide",!x.acik);s.querySelector(".saO").innerHTML=x.acik&&x.gun&&x.saat?onizle(k,x):""});
    K.onclick=e=>{const b=e.target.closest("[data-g]");if(!b)return;const k=b.closest(".saB").dataset.k,x=b.dataset.g;G[k]=G[k].includes(x)?G[k].replace(x,""):(G[k]+x).split("").sort().join("");const on=G[k].includes(x);b.className=on?"on "+(k==="n"?"ge":"gu"):"";b.setAttribute("aria-pressed",on);yaz()};
    K.onchange=yaz;
    $("saK").onclick=async function(){const g=oku("g"),n=oku("n"),E=$("saE");E.textContent="";
      for(const[k,x]of[["g",g],["n",n]]){if(!x.acik)continue;const ad="«"+DIL[k][1]+"» için ";if(!x.gun)return void(E.textContent=ad+"en az bir gün seçin.");if(!x.saat)return void(E.textContent=ad+"bildirim saatini yazın.");if(x.tekrar&&x.tekrar===x.saat)return void(E.textContent=ad+"iki saat aynı olamaz.");if(k==="g"&&x.tekrar&&x.tekrar<x.saat)return void(E.textContent=ad+"tekrar saati, bildirim saatinden sonra olmalı.")}
      const eski=ayar();if(!g.acik&&n.acik)return void(E.textContent="Yalnız gece sayımı seçilemez: gündüz sayımını da açın ya da ikisini birden kapatın.");
      this.disabled=true;try{await db.ref("ayarlar/stokSayim").update({acik:g.acik,gun:g.gun||eski.gun,saat:g.saat||eski.saat,tekrar:g.tekrar,gece:{acik:n.acik,gun:n.gun||"5",saat:n.saat||"22:00",tekrar:n.tekrar},kim:ad().slice(0,100),z:Date.now()});toast(g.acik?"✓ Kaydedildi: "+ozetYaz():"✓ Otomatik hatırlatma kapatıldı")}catch(er){E.textContent=errText(er)}this.disabled=false};
    KISI=null;yaz();durumYaz();telsiz().then(yaz)};
  const gunAd=g=>g.split("").map(x=>GUN[x-1]).join(", ");
  const ozetYaz=window.sayimOzet=v=>{if(v)A=A||v;const a=ayar();return!a.acik?"Kapalı":gunAd(a.gun)+" "+a.saat+(a.gece?" · 🌙 "+gunAd(a.gece.gun)+" "+a.gece.saat:"")};
  /* o saatte kime gider? (bildirim sunucusundaki sayPlan ile aynı süzgeç) */
  let KISI=null;
  function onizle(k,x){if(!KISI||!window.VP||!VP.tum())return"";const pl=VP.tum(),t0=g0(Date.now()),OB={"Ekstruder Operatörü":"ekstruder","Matbaa Operatörü":"baski","Kesim Operatörü":"kesim","Sevkiyat Sorumlusu":"sevk"},n=k==="n";
    const say=(t,D)=>{const B={};let top=0;Object.keys(KISI).forEach(u=>{const y=KISI[u];if(!y||y.onay!==true||y.kullanici==="magajan"||y.izin&&y.izin.stok===false&&!y.yonetici)return;const b=y.yonetici?"yon":OB[y.rol]||"ofis";(B[b]=B[b]||[]).push(u)});
      const ad=[];BL.concat("ofis").filter(b=>B[b]).forEach(b=>{if(b==="yon"){if(!n)top+=B[b].length;return}let L=B[b];const tn=L.some(u=>pl[u]);L=L.filter(u=>!pl[u]||VP.onda(pl[u],t));if(n){if(tn){L=L.filter(u=>pl[u]);if(!L.length)L=B[b].filter(u=>pl[u]&&VP.onda(herGun(pl[u]),t))}else if(!GB.includes(b))L=[]}top+=L.length;if(L.length&&SBOLUM[b])ad.push(SBOLUM[b]+" "+L.length)});return{top,ad}};
    return x.gun.split("").map(g=>{let D=new Date(t0);while(gNo(+D)!==+g||+D===t0&&saatler(x,+D)[0]<Date.now())D.setDate(D.getDate()+1);const[t1,t2]=saatler(x,+D);return[t1,t2].filter(Boolean).map(t=>{const r=say(t),d=new Date(t);return"<div>"+(r.top?"→ ":"⚠️ ")+GUN[gNo(t)-1]+" "+d.toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"})+": "+(r.top?"<b>"+r.top+" kişi</b>"+(r.ad.length?" ("+esc(r.ad.join(", "))+")":""):"<b>o saatte vardiyada kimse yok, kimseye gitmez</b>")+"</div>"}).join("")}).join("")}
  let TEL="";
  function durumYaz(){const D=$("saD");if(!D)return;const s=A&&A.son;D.innerHTML="<b>Son sayımlar</b><br>"+BL.map(b=>SBOLUM[b]+": "+esc(sonYaz(b))).join("<br>")+(s&&s.z?'<br><span class="mut">Son hatırlatma: '+esc(new Date(+s.z).toLocaleString("tr-TR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}))+" · "+(+s.kisi||0)+" kişi, "+(+s.tel||0)+" telefon</span>":"")+TEL}
  /* telefonuna bildirim düşmeyecek olanlar: programı açınca görürler, telefona gitmez */
  async function telsiz(){if(!window.bilIstek)return;try{const[x,k]=await Promise.all([bilIstek("/liste",{}).catch(()=>null),db.ref("kullanicilar").once("value")]),K=k.val()||{};KISI=K;if(!x)return;const S=new Set((x.liste||[]).map(a=>a.uid));
      const L=Object.keys(K).filter(u=>K[u]&&K[u].onay===true&&K[u].kullanici!=="magajan"&&!S.has(u)).map(u=>K[u].ad||K[u].kullanici||"?").sort((a,b)=>a.localeCompare(b,"tr"));
      TEL=L.length?'<div class="note" style="margin:10px 0 0;font-size:14px"><b>Telefonunda bildirim kapalı olanlar ('+L.length+'):</b> '+esc(L.join(", "))+'. Hatırlatmayı programı açınca görürler. Telefonlarına da düşmesi için kendi telefonlarında programı açıp «🔔 Aç» demeleri yeterli.</div>':'<div class="mut" style="margin-top:8px">✓ Herkesin telefonu bildirime açık.</div>';durumYaz()}catch(e){}}

  /* ---------- dinleme ---------- */
  function dur(){refs.forEach(r=>r.off());refs=[];A=null;V={};hazir=0;kim=null;TEL="";["srtUr","srtMenu","srtStok","srtSev"].forEach(i=>koy($(i),""))}
  function tik(){const u=user&&rec&&rec.onay===true?user.uid:null;if(u!==kim){dur();if(u){kim=u;
      const a=db.ref("ayarlar/stokSayim"),v=db.ref("stokSayim");refs=[a,v];
      a.on("value",s=>{A=s.val();ciz();durumYaz()},()=>{});v.on("value",s=>{V=s.val()||{};hazir=1;ciz();sayimBilgi();durumYaz()},()=>{})}}
    if(u)ciz()}
  window.sayimCiz=()=>{if(kim)ciz()};
  (window.menuIs=window.menuIs||[]).push(tik);window.sayimHazir=()=>!kim||!!hazir;
  setInterval(tik,3000);
})();
