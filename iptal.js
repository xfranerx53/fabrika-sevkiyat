/* iptal.js — (v267) ❌ İPTAL BİLDİR → TEK DOKUNUŞLA ONAY (sahibin isteği 25.12.2026)
   İş emrini yalnız yönetici iptal eder. Çalışan karttaki «⋯ Diğer işlemler › ❌ İptal bildir» ile nedenini seçip yöneticiye bildirir:
   isEmirleri/{id}/iptalIst = {neden, not, elde (kg), kim, uid, z}. İş DURMAZ, listede kalır; kartında kırmızı «İptal onayı bekliyor» yazar.
   Yöneticide «📋 Sizden beklenenler» listesinde (beklenen.js), İş Emirleri'nin ve Üretim'in üstünde çıkar: «✓ Onayla» (teslim.js iptalYap) ya da «✕ Reddet».
   Dokununca hemen olur; 1 dakika boyunca «↩ Geri al» durur. Sonuç bildiren kişiye ve işin bulunduğu bölüme bildirilir. */
(function(){
  const E=s=>esc(s==null?"":s),TS=()=>firebase.database.ServerValue.TIMESTAMP,SURE=60000;
  const NED=[["🙅","Müşteri vazgeçti"],["📄","Yanlış / mükerrer sipariş"],["🏭","Üretim sorunu"],["❓","Diğer"]];
  const kg=e=>Math.round(icols(e).reduce((t,c)=>t+(+c.kg||0),0)*10)/10,kisi=s=>String(s||"").replace(/\s*\([^)]*\)$/,""),saat=z=>z?new Date(+z).toLocaleString("tr-TR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}):"";
  const bolum=e=>["as_"+(e.asama==="bitti"?"depo":e.asama)],kim2=e=>[...new Set(bolum(e).concat("u_"+(e.ekleyenUid||""),"u_"+((e.iptalIst&&e.iptalIst.uid)||"")))];
  const bekler=e=>!!(e&&e.iptalIst&&!e.iptal&&!e.aktarildi);
  /* bildirebilir mi: yöneticinin kendi iptal düğmesi var; operatör yalnız kendi aşamasındaki işi bildirir */
  const olur=e=>!!e&&!isAdmin()&&!e.iptal&&!e.aktarildi&&!e.iptalIst&&isVeriGor()&&(!opRol()||asamaYap(e.asama));
  const ozetH=e=>'<span data-ham>'+E([e.musteri,e.isAdi&&e.isAdi!=="-"?e.isAdi:""].filter(Boolean).join(" · "))+"</span> · "+E([eMik(e),String(ASL[e.asama]||e.asama).replace(/^\S+\s/,"")].filter(Boolean).join(" · ")); /* v306: isim kısmı çevrilmez */
  const ozet=e=>[e.musteri,e.isAdi&&e.isAdi!=="-"?e.isAdi:"",eMik(e),String(ASL[e.asama]||e.asama).replace(/^\S+\s/,"")].filter(Boolean).join(" · ");
  const nedenYaz=i=>[i.neden,i.not].filter(Boolean).join(" · ");
  const mal=e=>{const d=e.asama==="bitti"&&e.bekleAktar?depoKalem(e).reduce((a,x)=>a+x.kg,0):+(e.iptalIst&&e.iptalIst.elde)||0;return d>0?"📦 Üretilmiş "+fmt(Math.round(d*10)/10)+" kg mal Sevkiyat › Hazır ürünler'e stok olarak alınır.":""};
  const dug=(k,id,t,c)=>'<button type="button" class="btn '+c+'" data-ip="'+k+'" data-id="'+E(id)+'">'+t+'</button>';

  /* ====================== 1) ÇALIŞAN BİLDİRİR ====================== */
  let F=null;
  function ac(e,not){if(!olur(e))return toast(e&&e.iptalIst?"Bu iş için iptal zaten bildirilmiş, yönetici cevabı bekleniyor.":"Bu iş için iptal bildirilemez.");F={e,n:-1};
    let d=$("dIpt");if(!d){d=document.createElement("dialog");d.id="dIpt";d.style.cssText="width:94vw;max-width:440px;max-height:92vh;overflow:auto;margin:auto";document.body.appendChild(d);d.addEventListener("click",tik)}
    const el=["ekstruder","baski","kesim","depo"].includes(e.asama);
    d.innerHTML='<h3 style="margin-bottom:4px">❌ '+E(e.no)+' iptal mi oldu?</h3><div class="note" style="margin-bottom:10px">'+ozetH(e)+'</div><b>Neden?</b><div class="ipN">'+NED.map((x,i)=>'<button type="button" data-ipn="'+i+'"><i>'+x[0]+'</i>'+E(x[1])+'</button>').join("")+'</div>'
      +(el?'<label class="s">Üretilmiş, elde kalan mal varsa kg</label><input id="ipK" type="number" inputmode="decimal" min="0" step="any" placeholder="Yoksa boş bırakın">':"")+'<label class="s">Not (isteğe bağlı)</label><input id="ipT" maxlength="120" value="'+E(not||"")+'"><div class="err" id="ipE"></div>'
      +'<p class="mut" style="font-size:14px;margin:6px 0">Yöneticiye haber gider. Onaylayana kadar iş listede kalır.</p><div style="display:flex;gap:8px"><button type="button" class="btn b6" data-ipx>Vazgeç</button><button type="button" class="btn b5" data-ipok>❌ Yöneticiye bildir</button></div>';
    if(!d.open)d.showModal()}
  async function tik(ev){const d=$("dIpt"),n=ev.target.closest("[data-ipn]");if(n){F.n=F.n===+n.dataset.ipn?-1:+n.dataset.ipn;d.querySelectorAll("[data-ipn]").forEach(b=>b.classList.toggle("on",+b.dataset.ipn===F.n));$("ipE").textContent="";return}
    if(ev.target.closest("[data-ipx]"))return d.close();const b=ev.target.closest("[data-ipok]");if(!b)return;
    if(F.n<0)return void($("ipE").textContent="Önce nedenini seçin.");const e=F.e,el=$("ipK")?parseFloat(String($("ipK").value).replace(",","."))||0:0;if(el<0)return void($("ipE").textContent="Kg eksi olamaz.");
    b.disabled=true;try{const c=await taze("isEmirleri/"+e.id);if(c===null)throw new Error("Bu iş emri silinmiş.");if(c&&(c.aktarildi||c.iptal))throw new Error("Bu iş zaten kapanmış.");if(c&&c.iptalIst)throw new Error("Az önce başka biri bildirmiş, yönetici cevabı bekleniyor.");
      const o={neden:NED[F.n][1],kim:ad().slice(0,100),uid:user.uid,z:TS()},t=$("ipT").value.trim();if(t)o.not=t.slice(0,120);if(el>0)o.elde=Math.round(el*10)/10;
      const up={};up["isEmirleri/"+e.id+"/iptalIst"]=o;hrkEk(up,e.id,{tur:"iptalist"});await yazG(db.ref().update(up));d.close();toast("✓ Yöneticiye bildirildi: "+e.no);
      if(window.bil)bil(["yon"],{t:"is",ik:"❌",b:"❌ "+e.no+" iptal edilsin mi?",m:ozet(e)+"\nNeden: "+nedenYaz(o)+" · "+kisi(o.kim)+"\nOnaylamak için dokunun.",git:"bek",r:e.no})}
    catch(x){$("ipE").textContent=errText(x)}b.disabled=false}

  /* ====================== 2) YÖNETİCİ KARAR VERİR ====================== */
  const SONK={},IS={};let mesgul=false;
  async function karar(k,id){if(mesgul)return;mesgul=true;
    try{
      if(k==="geri"){const s=SONK[id];if(!s||!isAdmin())return;const e=Object.assign({id},(await db.ref("isEmirleri/"+id).once("value")).val());if(!e.no)throw new Error("Bu iş emri silinmiş.");
        if(s.k==="onay"){if(!e.iptal)throw new Error("İptal zaten kaldırılmış.");if(!await iptalGeriYap(e))return}
        const up={};up["isEmirleri/"+id+"/iptalIst"]=s.ist;await yazG(db.ref().update(up));delete SONK[id];toast("↩ Geri alındı: "+e.no+" yeniden onayınızı bekliyor");if(window.BKL)BKL.yaz("ipt","iptal kararını geri aldı",e.no,ozet(e));if(window.bil)bil(kim2(Object.assign({},e,{iptalIst:s.ist})),{t:"is",ik:"↩️",b:"↩️ "+e.no+": karar geri alındı, iş sürüyor",m:ozet(e),git:"is",r:e.no});return}
      const e=Object.assign({id},(await db.ref("isEmirleri/"+id).once("value")).val());if(!e.no)throw new Error("Bu iş emri silinmiş.");if(!bekler(e))throw new Error(window.BKL&&BKL.kimdi("ipt",e.no)||"Bu iptal bildirimine az önce karar verilmiş.");const i=e.iptalIst;
      if(k==="cek"){if(i.uid!==user.uid)throw new Error("Bildirimi yalnız bildiren kişi geri alabilir.");const up={};up["isEmirleri/"+id+"/iptalIst"]=null;await yazG(db.ref().update(up));toast("↩ İptal bildirimi geri alındı");if(window.bil)bil(["yon"],{t:"is",ik:"↩️",b:"↩️ "+e.no+": iptal bildirimi geri çekildi",m:ozet(e)+" · "+kisi(ad()),git:"is",r:e.no});return}
      if(!isAdmin())throw new Error("İptali yalnız yönetici onaylar.");
      if(k==="onay"){await iptalYap(e,{neden:i.neden,not:i.not||"",elde:+i.elde||0,stok:true});toast("❌ "+e.no+" iptal edildi")}
      else{const up={};up["isEmirleri/"+id+"/iptalIst"]=null;hrkEk(up,id,{tur:"iptalred"});await yazG(db.ref().update(up));toast("✓ "+e.no+" iptal edilmedi, iş sürüyor");
        if(window.bil)bil(kim2(e),{t:"is",ik:"✅",b:"✅ "+e.no+" iptal EDİLMEDİ, işe devam",m:ozet(e),git:"is",r:e.no})}
      if(window.BKL)BKL.yaz("ipt",k==="onay"?"iptali onayladı":"iptali reddetti",e.no,ozet(e));delete IS[id];SONK[id]={k,no:e.no,oz:ozet(e),ist:i,t:Date.now()};setTimeout(ser,SURE+300)}
    catch(x){toast("⚠️ "+errText(x))}finally{mesgul=false;ser()}}
  document.addEventListener("click",ev=>{const b=ev.target.closest&&ev.target.closest("[data-ip]");if(!b)return;ev.preventDefault();ev.stopPropagation();const k=b.dataset.ip,id=b.dataset.id;
    if(k==="ac"){const e=isBulId(id);if(e){["izDlg","qrDlg"].forEach(x=>{const d=$(x);if(d&&d.open)d.close()});ac(e)}return}
    if(k==="bak"){const d=$("dPano");if(d&&d.open)d.close();return void qrIsle(b.dataset.no,1)}b.disabled=true;karar(k,id).finally(()=>{b.disabled=false})},true);

  /* ====================== EKRAN PARÇALARI ====================== */
  const kutu=(e,bak)=>{const i=e.iptalIst;return'<div class="ipK"><b>❌ '+E(e.no)+' iptal edilsin mi?</b><div>'+ozetH(e)+'</div><div>Neden: <b>'+E(nedenYaz(i))+'</b></div><small>'+E(kisi(i.kim)+" bildirdi · "+saat(i.z))+(mal(e)?"<br>"+E(mal(e)):"")+'</small>'
      +(isAdmin()?'<div class="ipB">'+dug("onay",e.id,"✓ Onayla, iptal et","b5")+dug("red",e.id,"✕ Reddet, iş sürsün","b6")+'</div>'+(bak?'<button type="button" class="ipL" data-ip="bak" data-id="'+E(e.id)+'" data-no="'+E(e.no)+'">İş emrini aç ›</button>':"")
        :'<div class="mut" style="margin-top:4px">Yönetici onayı bekleniyor.</div>'+(i.uid===user.uid?'<div class="ipB">'+dug("cek",e.id,"↩ Yanlış bildirdim, geri al","b6")+'</div>':""))+'</div>'};
  window.IPT={ac,bekler,mal,kart:e=>bekler(e)?kutu(e):"",btn:e=>olur(e)?dug("ac",e.id,"❌ İptal bildir","b5"):"",etiket:e=>bekler(e)?'<span class="ipR">❌ İptal onayı bekliyor</span>':"",say:()=>Object.keys(IS).length,liste:()=>Object.keys(IS).map(k=>IS[k]).sort((a,b)=>(+a.iptalIst.z||0)-(+b.iptalIst.z||0)),
    /* az önceki kararlar, «↩ Geri al» ile (v281: beklenen.js listesinde) */ sonHtml:()=>{const t=Date.now();return Object.keys(SONK).filter(id=>t-SONK[id].t<SURE&&!IS[id]).map(son1).join("")},
    /* yönetici şeridi */ html:()=>{if(!isAdmin())return"";const L=IPT.liste();
      return IPT.sonHtml()
        +L.slice(0,5).map(e=>kutu(e,1)).join("")+(L.length>5?'<div class="mut">… ve '+(L.length-5)+' iptal bildirimi daha</div>':"")}};
  function son1(id){const s=SONK[id];return'<div class="srt '+(s.k==="onay"?"sari":"mavi")+'"><div><b>'+(s.k==="onay"?"❌ "+E(s.no)+" iptal edildi":"✓ "+E(s.no)+" iptal edilmedi, sürüyor")+'</b><br>'+E(s.oz)+'</div>'+dug("geri",id,"↩ Geri al","b2 sm")+'</div>'}
  function ser(){const h=IPT.html(); /* v281: ana menüde ve panelde ayrı şerit yok, «Sizden beklenenler» listesinde (beklenen.js) */
    [["ipI",$("pIs"),null],["ipU",$("pUr"),null]].forEach(([id,u,once])=>{let e=$(id);if(!h){if(e)e.remove();return}if(!u)return;if(!e){e=document.createElement("div");e.id=id;u.insertBefore(e,once||u.firstChild)}if(e._h!==h){e._h=h;e.innerHTML=h}});
    if(window.BKL)BKL.ciz()}
  /* yönetici: bekleyen bildirimler canlı dinlenir (yalnız iptalIst'i olan işler iner) */
  let kim=null,ref=null;
  function dinle(){const u=typeof user!=="undefined"&&user&&rec&&rec.onay===true&&isAdmin()?user.uid:null;if(u===kim)return;if(ref){ref.off();ref=null}Object.keys(IS).forEach(k=>delete IS[k]);Object.keys(SONK).forEach(k=>delete SONK[k]);kim=u;ser();if(!u)return;
    ref=db.ref("isEmirleri").orderByChild("iptalIst/z").startAt(1);ref.on("value",s=>{const v=s.val()||{};Object.keys(IS).forEach(k=>delete IS[k]);Object.keys(v).forEach(k=>{const e=Object.assign({id:k},v[k]);if(bekler(e))IS[k]=e});ser()},()=>{})}
  (window.menuIs=window.menuIs||[]).push(dinle);setInterval(dinle,3000);
})();
