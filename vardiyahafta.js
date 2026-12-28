/* vardiyahafta.js — (v268) 📅 GELECEK HAFTANIN VARDİYASI ONAYI (sahibin isteği 28.12.2026)
   Vardiyalar düzenli dönmüyor; unutulmasın diye her hafta sorulur. Cuma–Pazar yöneticinin ana menüsünde, Yönetici Paneli özetinde ve Vardiyalar'da kutu:
   «✓ Böyle kalsın» ya da «✏️ Değiştir». Onay: vardiya/onay = {h: gelecek Pazartesi "YYYY-AA-GG", z, uid, k}.
   Bildirimleri bildirim sunucusu yollar (vrdZaman): yöneticiye Cuma 3 + Cumartesi 3 kez (onaylanınca susar), herkese Cumartesi 16:00'da kendi vardiyası
   (onay yoksa 18:00'de şimdiki haliyle), sonradan değişene Pazar 18:00'de yeniden. */
(function(){
  const E=s=>esc(s==null?"":s),pad=n=>String(n).padStart(2,"0"),AY=["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
  const URE=["Ekstruder Operatörü","Matbaa Operatörü","Kesim Operatörü"];
  let kim=null,ref=null,ON,KU=null,kuZ=0;
  const bas=()=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()+7-(d.getDay()+6)%7);return d},key=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
  const gunu=()=>[5,6,0].includes(new Date().getDay()),onayli=()=>!!(ON&&ON.h===key(bas()));
  const ilk=s=>String(s||"?").split(/\s+/)[0];
  function gruplar(){const P=VP.tum(),b=bas(),G=[],yok=[];Object.keys(KU||{}).forEach(u=>{const k=KU[u];if(!k||k.onay!==true||k.kullanici==="magajan")return;const p=P[u];
      if(!p){if(URE.includes(k.rol)&&!k.yonetici)yok.push(ilk(k.ad));return}
      let v=null;for(let i=0;i<7;i++)v=v||VP.gun(p,new Date(b.getFullYear(),b.getMonth(),b.getDate()+i));const a=v?VP.kisa(v):"🏖 Çalışmıyor";let g=G.find(x=>x.a===a);if(!g)G.push(g={a,b:v?v.b:9999,L:[]});g.L.push(ilk(k.ad))});
    return{G:G.sort((x,y)=>x.b-y.b),yok}}
  /* hep=1: Vardiyalar sayfası; onaylıyken de durum satırı görünür */
  function html(hep){if(!kim||ON===undefined||!KU||!VP.tum()||!VP.sab().length)return"";const b=bas(),ad=b.getDate()+" "+AY[b.getMonth()];
    if(onayli())return hep?'<div class="srt mavi"><div><b>✓ '+E(ad)+' haftası onaylandı</b><br>'+E(ilk(ON.k))+' onayladı. Çalışanlara cumartesi 16:00’da bildirilir.</div></div>':"";
    if(!hep&&!gunu())return"";const g=gruplar();if(!g.G.length&&!g.yok.length)return"";
    return'<div class="vhK"><b>📅 Gelecek haftanın vardiyası doğru mu? <small>'+E(ad)+' Pazartesi’den itibaren</small></b>'+g.G.map(x=>'<div><b>'+E(x.a)+':</b> '+E(x.L.join(", "))+'</div>').join("")+(g.yok.length?'<div class="vhY">⚠️ Vardiyası seçilmemiş: <b>'+E(g.yok.join(", "))+'</b></div>':"")
      +'<div class="ipB"><button type="button" class="btn b3" data-vh="onay">✓ Böyle kalsın</button>'+(hep?"":'<button type="button" class="btn b6" data-vh="deg">✏️ Değiştir</button>')+'</div></div>'}
  function ciz(){const h=html(),mw=document.querySelector("#vMenu .menuWrap");let e=$("vhM");if(!h){if(e)e.remove()}else if(mw){if(!e){e=document.createElement("div");e.id="vhM";mw.insertBefore(e,mw.querySelector(".menuBtn")||mw.firstChild)}if(e._h!==h){e._h=h;e.innerHTML=h}}
    if(window.panoCiz)try{panoCiz()}catch(x){}}
  async function onayla(b){b.disabled=true;try{await yazG(db.ref("vardiya/onay").set({h:key(bas()),z:firebase.database.ServerValue.TIMESTAMP,uid:user.uid,k:ad().slice(0,100)}));try{denetimYaz("vardiya","Gelecek hafta onaylandı",key(bas())+" haftası","vardiya")}catch(x){}
      toast("✓ Onaylandı. Cumartesi 16:00’da herkese kendi vardiyası gidecek")}catch(x){b.disabled=false;toast("⚠️ "+errText(x))}}
  document.addEventListener("click",ev=>{const b=ev.target.closest&&ev.target.closest("[data-vh]");if(!b||b.disabled)return;ev.preventDefault();ev.stopPropagation();if(b.dataset.vh==="onay")return void onayla(b);window.vpHafta=1;if(window.yonAc)yonAc("ayar","vrd")},true);
  function dinle(){const u=typeof user!=="undefined"&&user&&typeof rec!=="undefined"&&rec&&rec.onay===true&&isAdmin()&&window.VP?user.uid:null;
    if(u!==kim){if(ref){ref.off();ref=null}kim=u;ON=undefined;KU=null;kuZ=0;if(u){ref=db.ref("vardiya/onay");ref.on("value",s=>{ON=s.val()||null;ciz();if(window.vpTahtaCiz)vpTahtaCiz()},()=>{ON=undefined})}else{const e=$("vhM");if(e)e.remove()}}
    if(u&&Date.now()-kuZ>6e5){kuZ=Date.now();db.ref("kullanicilar").once("value").then(s=>{KU=s.val()||{};ciz()}).catch(()=>{})}else if(u){const h=html(),e=$("vhM");if((e?e._h:"")!==h)ciz()}}
  window.VH={html,ciz,onayli};
  (window.menuIs=window.menuIs||[]).push(dinle);setInterval(dinle,3000);
})();
