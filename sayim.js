/* sayim.js — (v222) STOK SAYIMI HATIRLATMASI + ekran üstü şeritler
   Ayar: ayarlar/stokSayim {acik, gun:"5" (1 Pzt … 7 Paz, «15» = Pzt+Cum), saat, tekrar ("" = yok), kim, z, son:{z,tur,kisi,tel}} — yalnız yönetici yazar (⚙️ Ayarlar › 📋 Stok sayımı).
   Bildirimi bildirim sunucusu gönderir («scheduled», 15 dk'da bir bakar): uygulama kapalıyken de çalışır.
   Burada: sayım gününden bölüm sayılana kadar Üretim / ana menü / stok ekranında şerit; son sayım bilgisi (stokSayim/{bolum}); telefon bildirimi kapalı olana «Aç» şeridi. */
(function(){
  const BL=["ekstruder","baski","kesim","sevk","yon"],NE={sevk:"Streç kolisi, kraft koli ve streç masuralarını"},ne=b=>NE[b]||esc(SBOLUM[b])+" malzemelerini",GUN=["Pzt","Sal","Çar","Per","Cum","Cmt","Paz"],GUNU=["Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi","Pazar"];
  let A=null,V={},refs=[],kim=null,hazir=0;
  const g0=t=>{const d=new Date(t);d.setHours(0,0,0,0);return+d},gNo=t=>(new Date(t).getDay()+6)%7+1;
  const kisa=s=>String(s||"").replace(/\s*\([^)]*\)$/,"");
  const gunYaz=z=>{const g=Math.round((g0(Date.now())-g0(+z))/864e5);return g<=0?"bugün":g===1?"dün":g+" gün önce"};
  const sonYaz=b=>V[b]?gunYaz(V[b].z)+" ("+kisa(V[b].kim)+")":"hiç yapılmadı";
  const ayar=()=>({acik:!A||A.acik!==false,gun:/^[1-7]{1,7}$/.test((A&&A.gun)||"")?A.gun:"5",saat:(A&&A.saat)||"09:00",tekrar:A&&A.tekrar!=null?A.tekrar:"15:00",z:+(A&&A.z)||0});
  /* en son sayım günü (bugün dahil, 7 gün geriye); ayar kaydedilmeden önceki günler sayılmaz */
  function gunu(){const a=ayar();if(!A||!a.acik)return null;const b=g0(Date.now());for(let i=0;i<7;i++){const d=new Date(b);d.setDate(d.getDate()-i);if(+d<g0(a.z))return null;if(a.gun.includes(String(gNo(d))))return{t:+d,bugun:i===0,ad:GUNU[gNo(d)-1]}}return null}
  const eksik=()=>{const g=gunu();return g?BL.filter(b=>!(V[b]&&+V[b].z>=g.t)):[]};

  /* ---------- şeritler ---------- */
  const yer=(id,ust,once)=>{let e=$(id);if(!e){const u=typeof ust==="string"?$(ust):ust;if(!u)return null;e=document.createElement("div");e.id=id;u.insertBefore(e,once||u.firstChild)}return e};
  const kutu=(ren,ic,dug)=>'<div class="srt '+ren+'"><div>'+ic+'</div>'+dug+'</div>';
  const koy=(e,h)=>{if(e&&e.dataset.h!==h){e.dataset.h=h;e.innerHTML=h}};
  function ciz(){
    if(!user||!rec||rec.onay!==true)return;
    const g=gunu(),ek=eksik(),op=opRol(),so=!op&&sofor(),bl=!stokTam()&&stokBolum(),gor=modGor("stok");
    let u="",m="",s="";
    if(hazir&&g&&gor&&ek.length){
      if((op||so)&&bl){if(ek.includes(bl))u=kutu(g.bugun?"mavi":"sari",g.bugun?"<b>📋 Bugün stok sayımı günü</b><br>"+ne(bl)+" sayıp yazın.":"<b>⏰ "+esc(g.ad)+" günkü stok sayımı yapılmadı</b><br>"+ne(bl)+" sayıp yazın.",'<button type="button" class="btn b2 sm" data-say="ac">Şimdi say</button>')}
      else{const ben=isAdmin()&&ek.includes("yon"),say=ben?'<button type="button" class="btn b3 sm" data-say="yon">Şimdi say</button>':"";
        const t="<b>"+(g.bugun?"📋 Bugün stok sayımı günü":"⏰ "+esc(g.ad)+" günkü stok sayımı eksik")+"</b><br>"+(ben?"<b>Hammadde (granül) sayımı sizde.</b> ":"")+(ek.some(b=>!ben||b!=="yon")?"Bekleyen: "+esc(ek.filter(b=>!ben||b!=="yon").map(b=>b==="yon"?"Yönetici (hammadde)":SBOLUM[b]).join(", ")):"");
        if(g.bugun||ben)m=kutu(g.bugun?"mavi":"sari",t,say||'<button type="button" class="btn b2 sm" data-say="git">Stoğu aç</button>');
        s=kutu(g.bugun?"mavi":"sari",t,say+(isAdmin()&&ek.length>(ben?1:0)?'<button type="button" class="btn b2 sm" data-say="hatirlat">🔔 Hatırlat</button>':""))}}
    const iz=izinGerek()?kutu("sari","<b>🔔 Telefonunuza bildirim gelsin mi?</b><br>Size iş gelince haber verir. Uygulama kapalıyken de gelir.",'<button type="button" class="btn b3 sm" data-say="izin">Aç</button><button type="button" class="srtX" data-say="sus" aria-label="Şimdi değil">✕</button>'):kurGerek();
    koy(yer("srtUr","pUr"),(anaBolum()?iz:"")+(so?"":u));if(so)m=s=u;
    {const pv=$("pSevk");if(pv&&(so||$("srtSev")))koy(yer("srtSev",pv),so?u:"")} /* v239: sayım şeridi şoförün Sevkiyat ekranında da */
    const mw=document.querySelector("#vMenu .menuWrap");koy(mw&&yer("srtMenu",mw,mw.querySelector(".menuBtn")),iz+m);
    const sb=$("sSayB");koy(sb&&yer("srtStok",sb.parentNode,sb),s)}
  function izinGerek(){try{return"Notification"in window&&Notification.permission==="default"&&!!window.PushManager&&!!window.bilIzinIste&&Date.now()-(+localStorage.getItem("bilSus")||0)>3*864e5}catch(e){return false}}
  /* telefonda ana ekrana ekleme (uygulama gibi açılsın; iPhone'da bildirim ancak böyle gelir) */
  let kur=null;window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();kur=e;try{ciz()}catch(x){}});window.addEventListener("appinstalled",()=>{kur=null;try{ciz()}catch(x){}});
  function kurGerek(){try{const u=navigator.userAgent,ios=/iPhone|iPad/.test(u);if(!(ios||kur&&/Android/.test(u))||navigator.standalone||matchMedia("(display-mode: standalone)").matches||Date.now()-(+localStorage.getItem("kurSus")||0)<7*864e5)return"";
    return kutu("mavi",ios?"<b>📲 Ana ekrana ekleyin</b><br>Safari'de Paylaş ⬆️ › «Ana Ekrana Ekle». Bildirimler ancak oradan açınca gelir.":"<b>📲 Programı ana ekrana ekleyin</b><br>Uygulama gibi tek dokunuşla açılır.",(ios?"":'<button type="button" class="btn b3 sm" data-say="kur">Ekle</button>')+'<button type="button" class="srtX" data-say="kursus" aria-label="Şimdi değil">✕</button>')}catch(e){return""}}
  document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-say]");if(!b)return;const k=b.dataset.say;
    if(k==="ac"||k==="git")return sayimGit();if(k==="yon")return sayimGit(1);
    if(k==="izin"){bilIzinIste();setTimeout(ciz,4000);return}
    if(k==="sus"){try{localStorage.setItem("bilSus",Date.now())}catch(x){}ciz();return}
    if(k==="kur"){if(kur){kur.prompt();kur=null}setTimeout(ciz,500);return}
    if(k==="kursus"){try{localStorage.setItem("kurSus",Date.now())}catch(x){}ciz();return}
    if(k==="hatirlat")hatirlat(b)});
  /* bildirime / şeride dokununca: stok ekranı; operatörde sayım penceresi de açılır */
  window.sayimGit=function(ac){ac=ac||isAdmin()&&hazir&&eksik().includes("yon");if(!modGor("stok"))return toast("Stok bölümüne erişim yetkiniz yok.");menuOk=true;modSec("stok");show("vApp");window.scrollTo(0,0);
    if(!ac&&stokTam()||!stokBolum()&&!stokTam()||!window.sayimAc)return;let n=0;const t=setInterval(()=>{if(panel!=="stok"||++n>40)return clearInterval(t);if(sKalem.length){clearInterval(t);const d=$("dSay");if(!(d&&d.open))sayimAc()}},200)};
  async function hatirlat(b){if(!isAdmin()||!window.bilIstek)return;const ek=BL.filter(x=>!(V[x]&&+V[x].z>=g0(Date.now())));if(!ek.length)return toast("✓ Bütün bölümler bugün saymış.");
    if(!confirm("Bugün saymamış bölümlere hatırlatma gitsin mi?\n"+ek.map(x=>SBOLUM[x]).join(", ")))return;b.disabled=true;
    try{const j=await bilIstek("/sayim",{});toast(j.kisi?"✓ "+j.kisi+" kişiye hatırlatıldı"+(j.tel?" ("+j.tel+" telefona gitti)":""):"Hatırlatılacak kişi yok.")}catch(er){toast("⚠️ Gönderilemedi: "+(er.message||er))}b.disabled=false}

  /* ---------- son sayım bilgisi (operatör düğmesi + stok ekranı) ---------- */
  window.sayimBilgi=function(){if(!user||!rec||rec.onay!==true||!hazir)return;const bl=!stokTam()&&stokBolum(),e=$("uStokS"),y=$("sSayB");
    if(e)e.textContent=bl?"Son sayım: "+sonYaz(bl):"";
    if(y)koy(y,'<div class="mut" style="font-size:14px;margin:0 0 10px">🕘 Son sayım — '+(bl?[bl]:BL).map(b=>SBOLUM[b]+": <b>"+esc(sonYaz(b))+"</b>").join(" · ")+'</div>')};

  /* ---------- ⚙️ Ayarlar › Stok sayımı ---------- */
  window.sayimAyar=function(K){if(!isAdmin())return;const a=ayar();
    K.innerHTML='<p class="mut" style="font-size:14px;margin:0 0 8px">Seçtiğiniz günlerde herkese otomatik bildirim gider. Her operatör ve sevkiyat kendi bölümünün malzemesini, hammaddeyi (granül) yalnız yöneticiler sayar.</p>'+
      '<label class="chip" style="display:flex;padding:8px 10px;margin:0 0 10px"><input type="checkbox" id="saA"'+(a.acik?" checked":"")+' style="width:auto;margin:0 8px 0 0"> Otomatik hatırlatma açık</label>'+
      '<b style="font-size:14px">Sayım günü</b><div id="saG" style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin:6px 0 10px">'+GUN.map((x,i)=>'<button type="button" class="btn sm '+(a.gun.includes(String(i+1))?"b2":"b6")+'" data-g="'+(i+1)+'" aria-pressed="'+a.gun.includes(String(i+1))+'" style="margin:0;padding:9px 0">'+x+'</button>').join("")+'</div>'+
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label style="font-size:14px">Bildirim saati<input type="time" id="saS" value="'+esc(a.saat)+'"></label><label style="font-size:14px">Saymayana tekrar<input type="time" id="saT" value="'+esc(a.tekrar)+'"></label></div>'+
      '<p class="mut" style="font-size:13px;margin:4px 0 10px">İkinci saatte yalnız saymayan bölüme yeniden hatırlatılır, size de kimin saymadığı yazılır. İstemezseniz o saati boş bırakın.</p>'+
      '<div class="err" id="saE"></div><div style="display:flex;gap:8px"><button type="button" class="btn b3" id="saK" style="margin:0">💾 Kaydet</button><button type="button" class="btn b6" data-say="hatirlat" style="margin:0">🔔 Şimdi hatırlat</button></div>'+
      '<div id="saD" style="font-size:14px;margin-top:12px;line-height:1.6"></div>';
    let gun=a.gun;
    $("saG").onclick=e=>{const b=e.target.closest("[data-g]");if(!b)return;const x=b.dataset.g;gun=gun.includes(x)?gun.replace(x,""):(gun+x).split("").sort().join("");const on=gun.includes(x);b.classList.toggle("b2",on);b.classList.toggle("b6",!on);b.setAttribute("aria-pressed",on)};
    $("saK").onclick=async function(){const s=$("saS").value,t=$("saT").value,E=$("saE");E.textContent="";
      if(!gun)return void(E.textContent="En az bir gün seçin.");if(!s)return void(E.textContent="Bildirim saatini yazın.");if(t&&t<=s)return void(E.textContent="Tekrar saati, bildirim saatinden sonra olmalı.");
      this.disabled=true;try{await db.ref("ayarlar/stokSayim").update({acik:$("saA").checked,gun:gun,saat:s.slice(0,5),tekrar:t?t.slice(0,5):"",kim:ad().slice(0,100),z:Date.now()});toast($("saA").checked?"✓ Kaydedildi: "+gun.split("").map(x=>GUNU[x-1]).join(", ")+" "+s.slice(0,5):"✓ Otomatik hatırlatma kapatıldı")}catch(er){E.textContent=errText(er)}this.disabled=false};
    durumYaz();telsiz()};
  let TEL="";
  function durumYaz(){const D=$("saD");if(!D)return;const s=A&&A.son;D.innerHTML="<b>Son sayımlar</b><br>"+BL.map(b=>SBOLUM[b]+": "+esc(sonYaz(b))).join("<br>")+(s&&s.z?'<br><span class="mut">Son hatırlatma: '+esc(new Date(+s.z).toLocaleString("tr-TR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}))+" · "+(+s.kisi||0)+" kişi, "+(+s.tel||0)+" telefon</span>":"")+TEL}
  /* telefonuna bildirim düşmeyecek olanlar: programı açınca görürler, telefona gitmez */
  async function telsiz(){if(!window.bilIstek)return;try{const[x,k]=await Promise.all([bilIstek("/liste",{}),db.ref("kullanicilar").once("value")]),K=k.val()||{},S=new Set((x.liste||[]).map(a=>a.uid));
      const L=Object.keys(K).filter(u=>K[u]&&K[u].onay===true&&K[u].kullanici!=="magajan"&&!S.has(u)).map(u=>K[u].ad||K[u].kullanici||"?").sort((a,b)=>a.localeCompare(b,"tr"));
      TEL=L.length?'<div class="note" style="margin:10px 0 0;font-size:14px"><b>Telefonunda bildirim kapalı olanlar ('+L.length+'):</b> '+esc(L.join(", "))+'. Hatırlatmayı programı açınca görürler. Telefonlarına da düşmesi için kendi telefonlarında programı açıp «🔔 Aç» demeleri yeterli.</div>':'<div class="mut" style="margin-top:8px">✓ Herkesin telefonu bildirime açık.</div>';durumYaz()}catch(e){}}

  /* ---------- dinleme ---------- */
  function dur(){refs.forEach(r=>r.off());refs=[];A=null;V={};hazir=0;kim=null;TEL="";["srtUr","srtMenu","srtStok","srtSev"].forEach(i=>koy($(i),""))}
  function tik(){const u=user&&rec&&rec.onay===true?user.uid:null;if(u!==kim){dur();if(u){kim=u;
      const a=db.ref("ayarlar/stokSayim"),v=db.ref("stokSayim");refs=[a,v];
      a.on("value",s=>{A=s.val();ciz();durumYaz()},()=>{});v.on("value",s=>{V=s.val()||{};hazir=1;ciz();sayimBilgi();durumYaz()},()=>{})}}
    if(u)ciz()}
  setInterval(tik,3000);
})();
