/* oncelik.js — (v268) 🔴 ÖNCE BU + 📅 TESLİM TARİHİ
   Neden: liste «en son açılan üstte» sıralı; yönetici «bunu önce yapın» diyemiyordu, açık işlerin hiçbirinde termin yazılı değildi (gecikme uyarısı bu yüzden çalışmıyordu).
   Karttaki «⋯ Diğer işlemler › 🔴 Önce bu / teslim tarihi» (iş emri düzenleme yetkisi olan: yönetici, muhasebe, depo).
   isEmirleri/{id}/acil = {z, uid, k}: iş bütün aşamalarda listenin üstünde (çalışanların hemen altında) kalır, kartında kırmızı «ÖNCE BU» yazar, bölümüne bildirim gider. Birden çoksa önce işaretlenen önce. */
(function(){
  const E=s=>esc(s==null?"":s),TS=()=>firebase.database.ServerValue.TIMESTAMP;
  const acik=e=>!!e&&!e.aktarildi&&!e.iptal&&e.asama!=="bitti",olur=e=>acik(e)&&islemYap("isDuzenle"),var_=e=>!!(acik(e)&&e.acil&&+e.acil.z>0);
  const gun=n=>{const d=new Date(Date.now()+n*864e5);return new Date(+d+3*36e5).toISOString().slice(0,10)};
  /* n gün sonrası Cumartesi/Pazar'a denk gelirse Pazartesi (fabrika kapalı) */
  const is=n=>{let k=n;while([0,6].includes(new Date(gun(k)+"T12:00:00Z").getUTCDay()))k++;return gun(k)};
  const GN=["Paz","Pzt","Sal","Çar","Per","Cum","Cmt"],yaz=s=>{const d=new Date(s+"T12:00:00Z");return d.getUTCDate()+"."+String(d.getUTCMonth()+1).padStart(2,"0")+" "+GN[d.getUTCDay()]};
  let F=null;
  function ac(e){if(!olur(e))return;F={e,a:var_(e),t:e.termin||""};let d=$("dOnc");if(!d){d=document.createElement("dialog");d.id="dOnc";document.body.appendChild(d);d.addEventListener("click",tik);d.addEventListener("change",ev=>{if(ev.target.id==="onT"){F.t=ev.target.value;ciz()}})}ciz();if(!d.open)d.showModal();d.scrollTop=0}
  function ciz(){const H=[["Yarın",is(1)],["3 gün",is(3)],["1 hafta",is(7)],["2 hafta",is(14)]];
    $("dOnc").innerHTML='<h3>'+E(F.e.no)+' <small>'+E(F.e.musteri||"")+'</small></h3><button type="button" class="onA'+(F.a?" on":"")+'" data-on="a" aria-pressed="'+F.a+'"><i>🔴</i><span><b>'+(F.a?"✓ Önce bu yapılacak":"Önce bu yapılsın")+'</b><small>Listenin en üstüne çıkar, bölüme bildirim gider.</small></span></button>'
      +'<b class="onE">📅 Teslim tarihi</b><div class="onG">'+H.map(x=>'<button type="button" data-ont="'+x[1]+'" class="'+(F.t===x[1]?"on":"")+'"><b>'+x[0]+'</b><small>'+yaz(x[1])+'</small></button>').join("")+'</div><input type="date" id="onT" value="'+E(F.t)+'" aria-label="Teslim tarihi">'+(F.t?'<button type="button" class="ipL" data-on="tx">Tarihi kaldır</button>':"")
      +'<div class="err" id="onE"></div><div style="display:flex;gap:8px;margin-top:10px"><button type="button" class="btn b6" data-on="x" style="margin:0">Vazgeç</button><button type="button" class="btn b3" data-on="k" style="margin:0">💾 Kaydet</button></div>'}
  async function tik(ev){const t=ev.target.closest("[data-ont]"),b=ev.target.closest("[data-on]");if(t){F.t=F.t===t.dataset.ont?"":t.dataset.ont;return ciz()}if(!b)return;const k=b.dataset.on;if(k==="x")return $("dOnc").close();if(k==="a"){F.a=!F.a;return ciz()}if(k==="tx"){F.t="";return ciz()}
    const e=F.e,up={},p="isEmirleri/"+e.id+"/",da=F.a!==var_(e),dt=F.t!==(e.termin||"");if(!da&&!dt)return $("dOnc").close();b.disabled=true;
    try{const c=await taze("isEmirleri/"+e.id);if(c===null)throw new Error("Bu iş emri silinmiş.");if(c&&(c.aktarildi||c.iptal))throw new Error("Bu iş kapanmış.");
      if(da){up[p+"acil"]=F.a?{z:TS(),uid:user.uid,k:ad().slice(0,100)}:null;hrkEk(up,e.id,{tur:F.a?"acil":"acilx"})}if(dt){up[p+"termin"]=F.t||null;if(!da)hrkEk(up,e.id,{tur:"termin"})}
      await yazG(db.ref().update(up));$("dOnc").close();toast(da?(F.a?"🔴 "+e.no+" listenin üstüne alındı":"✓ "+e.no+" normal sıraya döndü"):"📅 "+e.no+(F.t?" teslim: "+yaz(F.t):" teslim tarihi kaldırıldı"));
      const as=(c&&c.asama)||e.asama;if(da&&F.a&&window.bil)bil(["as_"+as],{t:"is",ik:"🔴",b:"🔴 ÖNCE BU: "+e.no+" · "+(e.musteri||"-"),m:[e.isAdi&&e.isAdi!=="-"?e.isAdi:"",F.t?"Teslim: "+yaz(F.t):"","Sıradaki iş bu olsun."].filter(Boolean).join(" · "),git:"is",r:e.no})}
    catch(x){b.disabled=false;$("onE").textContent=errText(x)}}
  document.addEventListener("click",ev=>{const b=ev.target.closest&&ev.target.closest("[data-onac]");if(!b)return;ev.preventDefault();ev.stopPropagation();const e=isBulId(b.dataset.onac);if(!e)return;["izDlg","qrDlg"].forEach(x=>{const d=$(x);if(d&&d.open)d.close()});ac(e)},true);
  /* iş emri formunda teslim tarihi: tek dokunuşla (tarih kutusu açık işlerin hiçbirinde doldurulmamıştı) */
  (function(){const i=$("iTermin");if(!i)return;const w=document.createElement("div");w.className="onF";w.innerHTML=[["3 gün",3],["1 hafta",7],["2 hafta",14]].map(x=>'<button type="button" data-onf="'+x[1]+'">'+x[0]+'</button>').join("");i.insertAdjacentElement("afterend",w);w.onclick=ev=>{const b=ev.target.closest("[data-onf]");if(b){const v=is(+b.dataset.onf);i.value=i.value===v?"":v;i.dispatchEvent(new Event("input",{bubbles:true}));i.dispatchEvent(new Event("change",{bubbles:true}))}}})();
  /* v281: «Sizden beklenenler» listesinden tek dokunuşla (beklenen.js) */
  async function hizli(e){const c=await taze("isEmirleri/"+e.id);if(c===null)throw new Error("Bu iş emri silinmiş.");if(c&&(c.aktarildi||c.iptal))throw new Error("Bu iş kapanmış.");const up={};up["isEmirleri/"+e.id+"/acil"]={z:TS(),uid:user.uid,k:ad().slice(0,100)};hrkEk(up,e.id,{tur:"acil"});await yazG(db.ref().update(up));
    if(window.bil)bil(["as_"+((c&&c.asama)||e.asama)],{t:"is",ik:"🔴",b:"🔴 ÖNCE BU: "+e.no+" · "+(e.musteri||"-"),m:[e.isAdi&&e.isAdi!=="-"?e.isAdi:"","Sıradaki iş bu olsun."].filter(Boolean).join(" · "),git:"is",r:e.no});if(window.BKL)BKL.yaz("gec","«önce bu yapılsın» dedi",e.no,e.musteri)}
  async function kaldir(e){const up={};up["isEmirleri/"+e.id+"/acil"]=null;hrkEk(up,e.id,{tur:"acilx"});await yazG(db.ref().update(up))}
  window.ONC={var:var_,ac,hizli,kaldir,btn:e=>olur(e)?'<button type="button" class="btn b6" data-onac="'+E(e.id)+'">🔴 Önce bu / 📅 teslim tarihi</button>':"",rozet:e=>var_(e)?'<div class="onR">🔴 ÖNCE BU YAPILACAK</div>':"",etiket:e=>var_(e)?'<span class="ipR">🔴 ÖNCE BU</span>':"",
    sirala:L=>{const A=L.filter(var_);if(!A.length)return L;return A.sort((a,b)=>+a.acil.z-+b.acil.z).concat(L.filter(e=>!var_(e)))}};
})();
