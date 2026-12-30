/* yardim.js — ❓ YARDIM ASİSTANI (v207)
   Çalışan programı nasıl kullanacağını sorar; cevap kendi seçtiği dilde (dil.js) gelir. Sağ altta ❓ düğmesi + menüde «❓ Yardım».
   Soru bildirim sunucusuna (Cloudflare mag-bildirim POST /yardim) gider; sunucu Gemini'ye kılavuzla (yardim-kilavuz.txt) birlikte sorar.
   Anahtar telefona gelmez. Bağlam: rol, açık bölümler, şu anki ekran, telefondaki son hata mesajları, son 6 konuşma satırı.
   Cevap veremezse ya da yapay zekâ «yönetime sor» derse: «✉️ Yönetime sor» → soru mesaj olarak yöneticilere gider (mesaj.js yonetimeYaz).
   Sorular yardimSoru/ altına kaydedilir (yalnız yönetici okur) — kılavuzu geliştirmek için. Konuşma cihazda saklanır (son 20). */
(function(){
  var e=function(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})};
  var el=function(i){return document.getElementById(i)};
  var T=function(s){return window.dilCevir?dilCevir(s):s};
  var R=function(){return(typeof rec!=="undefined"&&rec)||{}};
  var me=function(){return typeof user!=="undefined"&&user&&user.uid};
  var dil=function(){return window.dilAktif?dilAktif():"tr"};
  var RTL={ar:1,fa:1,ps:1};
  var ONER={"Ekstruder Operatörü":["İşi nasıl bitirip sonraki aşamaya geçiririm?","Makine arızasını nasıl bildiririm?","Vardiya teslim notunu nasıl yazarım?","İşe başladığımı nasıl işaretlerim?","Stok sayımını nasıl yaparım?"],
    "Matbaa Operatörü":["İşi nasıl bitirip sonraki aşamaya geçiririm?","Formda tik nasıl konur?","Makine arızasını nasıl bildiririm?","Vardiya teslim notunu nasıl yazarım?","Stok sayımını nasıl yaparım?"],
    "Kesim Operatörü":["İşi nasıl bitirip sonraki aşamaya geçiririm?","Makine arızasını nasıl bildiririm?","Vardiya teslim notunu nasıl yazarım?","Bakım «Yapıldı» nasıl işaretlenir?","Stok sayımını nasıl yaparım?"],
    "Sevkiyat Sorumlusu":["Teslimi nasıl kaydederim?","Rotayı haritada nasıl açarım?","İrsaliye fotoğrafı nasıl çekilir?","Bana verilen sevkleri nerede görürüm?"],
    "Depo Görevlisi":["Biten işin kilosunu nasıl yazarım?","Stok sayımı nasıl yapılır?","Sevk listesine nasıl alırım?","Araç doluluğunu nerede görürüm?"],
    "Muhasebe":["Yeni iş emri nasıl açılır?","Biten işin kilosunu nasıl yazarım?","Tedarikçiye sipariş formu nasıl gönderilir?","Teslim edilen iş Dosyalar'a nasıl geçer?","Kısmi sevk nasıl yapılır?"]};
  var GENEL=["Bildirimler telefona gelmiyor, ne yapmalıyım?","Yönetime nasıl mesaj yazarım?","Yazılar küçük, nasıl büyütürüm?"];
  var KONUS=[],yuklu=false,mesgul=false;
  function anahtar(){return"yardimGecmis_"+(me()||"")}
  function yukle(){if(yuklu)return;yuklu=true;try{KONUS=JSON.parse(localStorage.getItem(anahtar())||"[]")||[]}catch(x){KONUS=[]}}
  function kaydet(){try{localStorage.setItem(anahtar(),JSON.stringify(KONUS.slice(-20)))}catch(x){}}
  function sunucu(){return db.ref("ayarlar/push/url").once("value").then(function(s){return String(s.val()||"").replace(/\/+$/,"")})}
  function baglam(){var bol=[].slice.call(document.querySelectorAll('.menuBtn[data-go]')).filter(function(b){return b.offsetParent!==null}).map(function(b){return b.dataset.go}).join(",");
    var ac=[].slice.call(document.querySelectorAll("dialog[open]")).filter(function(d){return d.id!=="dYardim"}).map(function(d){var h=d.querySelector("h3,b");return(d.id||"")+(h?": "+h.textContent.slice(0,60):"")}).join(" | ");
    var ek=(el("mt")?el("mt").textContent:"")+(typeof panel!=="undefined"?" ("+panel+")":"")+(ac?" · açık pencere: "+ac:"");
    var H=[];try{H=(JSON.parse(localStorage.getItem("fab_hata")||"[]")||[]).slice(-3).map(function(h){return h.m})}catch(x){}
    return{bolum:bol,ekran:ek,hatalar:H}}
  function dlg(){var d=el("dYardim");if(d)return d;d=document.createElement("dialog");d.id="dYardim";d.style.cssText="width:min(520px,96vw);height:min(720px,92vh);border:0;border-radius:14px;padding:0;display:none;flex-direction:column";
    d.innerHTML='<div style="padding:12px 16px;display:flex;justify-content:space-between;align-items:center;background:#4c1d95;color:#fff;border-radius:14px 14px 0 0"><b style="font-size:18px">❓ Yardım asistanı</b><span><button type="button" id="ydTem" style="background:none;border:0;color:#fff;font-size:14px;cursor:pointer;margin-right:8px">🗑 Temizle</button><button type="button" id="ydX" style="background:none;border:0;color:#fff;font-size:22px;cursor:pointer">✕</button></span></div>'+
      '<div id="ydL" style="flex:1;overflow:auto;padding:12px 14px;background:#f8fafc"></div>'+
      '<div style="padding:10px 12px;border-top:1px solid #e5e7eb;display:flex;gap:6px;align-items:flex-end;background:#fff;border-radius:0 0 14px 14px"><textarea id="ydS" rows="2" maxlength="600" dir="auto" placeholder="Sorunuzu yazın (klavyedeki 🎤 ile söyleyebilirsiniz)" style="flex:1;margin:0;resize:none"></textarea><button type="button" class="btn b2" id="ydOk" style="width:auto;margin:0;padding:12px 14px">📨 Sor</button></div>';
    document.body.appendChild(d);
    d.addEventListener("close",function(){d.style.display="none"});
    el("ydX").onclick=function(){d.close()};el("ydTem").onclick=function(){KONUS=[];kaydet();ciz()};
    el("ydOk").onclick=function(){sor(el("ydS").value)};
    el("ydS").addEventListener("keydown",function(ev){if(ev.key==="Enter"&&!ev.shiftKey){ev.preventDefault();sor(el("ydS").value)}});
    return d}
  function balon(x,i){var ben=x.r==="user",rtl=RTL[dil()];
    return'<div style="display:flex;margin:6px 0;'+(ben?'justify-content:flex-end':'')+'"><div data-noi18n dir="auto" style="max-width:88%;white-space:pre-wrap;padding:9px 12px;border-radius:14px;font-size:16px;line-height:1.45;background:'+(ben?'#ede9fe':'#fff')+';border:1px solid '+(ben?'#ddd6fe':'#e2e8f0')+';text-align:'+(rtl&&!ben?'right':'start')+'">'+e(x.t)+'</div></div>'+
      (x.yon?'<div style="margin:2px 0 8px"><button type="button" class="btn b7 sm" data-ydy="'+i+'" style="width:auto;margin:0;padding:7px 12px">✉️ Yönetime sor</button></div>':'')}
  function ciz(){var L=el("ydL");if(!L)return;var h='';
    if(!KONUS.length){var o=(ONER[R().rol]||[]).concat(GENEL);
      h+='<div style="color:#475569;margin-bottom:8px">Programla ilgili her şeyi sorabilirsiniz. Örnek sorular:</div>'+(window.rehberAc?'<button type="button" class="btn b7 sm" id="ydReh" style="display:block;width:100%;text-align:start;margin:0 0 8px;padding:10px;font-size:16px">📖 Kullanım kılavuzu: benim işim bu programda nasıl yapılır?</button>':"")+o.map(function(s){return'<button type="button" class="btn b6 sm" data-ydo="'+e(s)+'" style="display:block;width:100%;text-align:start;margin:0 0 6px;padding:9px 10px;font-size:15px">'+e(s)+'</button>'}).join("")}
    h+=KONUS.map(balon).join("");if(mesgul)h+='<div style="color:#667085;margin:6px 0">⏳ Cevap hazırlanıyor…</div>';
    L.innerHTML=h;L.scrollTop=L.scrollHeight;
    var rh=el("ydReh");if(rh)rh.onclick=function(){el("dYardim").close();rehberAc()};
    L.querySelectorAll("[data-ydo]").forEach(function(b){b.onclick=function(){sor(b.textContent)}});
    L.querySelectorAll("[data-ydy]").forEach(function(b){b.onclick=function(){yonetimeSor(+b.dataset.ydy,b)}})}
  async function sor(s){s=String(s||"").trim();if(!s||mesgul)return;el("ydS").value="";
    var gec=KONUS.slice(-6).map(function(x){return{r:x.r,t:x.t}});KONUS.push({r:"user",t:s});mesgul=true;ciz();
    var cev=null,hata="";
    try{var u=await sunucu();if(!u)throw new Error("sunucu adresi yok");var t=await firebase.auth().currentUser.getIdToken();
      var b=baglam(),ks=new AbortController(),kz=setTimeout(function(){ks.abort()},4e4),r=await sunucuIste("/yardim",{signal:ks.signal,method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+t},body:JSON.stringify(Object.assign({soru:s,dil:dil(),gecmis:gec},b))});
      cev=await r.json().catch(function(){return null});clearTimeout(kz);if(!cev)throw new Error("sunucu cevabı okunamadı ("+r.status+")")}catch(er){hata=er&&er.name==="AbortError"?"zaman aşımı (40 sn)":String(er&&er.message||er)} /* v287: sunucu susarsa pencere «Cevap hazırlanıyor»da kilitli kalmaz */
    mesgul=false;
    if(cev&&cev.ok){KONUS.push({r:"model",t:cev.cevap,yon:!!cev.yonetim})}
    else{var m=cev&&cev.hata==="kota"?T("Bugün çok soru soruldu; asistan yarın yine cevap verir. Sorunuzu yönetime gönderebilirsiniz."):/zaman aşımı/.test(hata)?T("Cevap gecikti. Soruyu yeniden sorun, olmazsa yönetime gönderin."):T("Asistan şu an cevap veremiyor (internet ya da sunucu). Sorunuzu yönetime gönderebilirsiniz.");
      KONUS.push({r:"model",t:m,yon:true,hata:hata||(cev&&cev.hata)||""})}
    kaydet();ciz();
    try{db.ref("yardimSoru").push({uid:me(),k:String(R().ad||"?").slice(0,100),rol:String(R().rol||"").slice(0,40),dil:dil(),soru:s.slice(0,600),cevap:String((cev&&cev.cevap)||("HATA: "+(hata||(cev&&cev.hata)||""))).slice(0,1500),z:firebase.database.ServerValue.TIMESTAMP}).catch(function(){})}catch(x){}}
  async function yonetimeSor(i,b){var q=null;for(var j=i;j>=0;j--)if(KONUS[j]&&KONUS[j].r==="user"){q=KONUS[j].t;break}if(!q)return;
    if(!window.yonetimeYaz){toast(T("Mesaj gönderilemedi."));return}b.disabled=true;
    try{await yonetimeYaz("❓ "+T("Yardım sorusu")+": "+q);KONUS[i].yon=false;KONUS.push({r:"model",t:T("Sorunuz yönetime gönderildi. Cevap gelince 🔔 ve ✉️ Mesajlarım'da görünür.")});kaydet();ciz()}
    catch(er){b.disabled=false;toast(String(er&&er.message||er))}}
  function ac(){yukle();var d=dlg();d.style.display="flex";if(!d.open)d.showModal();ciz();setTimeout(function(){try{el("ydS").focus()}catch(x){}},200)}
  window.yardimAc=ac;
  function dugme(){if(!el("bYardim")){var b=document.createElement("button");b.id="bYardim";b.type="button";b.title="Yardım";b.innerHTML="❓<small>Yardım</small>";
      b.style.cssText="position:fixed;right:10px;bottom:10px;width:48px;height:48px;border-radius:50%;border:0;background:#4c1d95;color:#fff;font-size:26px;box-shadow:0 4px 14px rgba(0,0,0,.25);z-index:900;cursor:pointer";
      b.onclick=ac;document.body.appendChild(b)}
    var mb=el("mBell");if(mb&&!el("mYardim")){var m=document.createElement("button");m.className="btn b7";m.id="mYardim";m.type="button";m.style.background="#4c1d95";m.textContent="❓ Yardım — programı nasıl kullanırım?";m.onclick=ac;mb.parentNode.insertBefore(m,mb)}
    var g=el("bYardim"),giris=me()&&R().onay===true;if(g){g.style.display=giris?"":"none";g.style.bottom="10px"}}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",dugme);else dugme();
  (window.menuIs=window.menuIs||[]).push(dugme);
  setInterval(dugme,2500);
})();
