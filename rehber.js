/* rehber.js — 📖 PROGRAM NASIL KULLANILIR (v231, v275'ten beri kendiliğinden AÇILMAZ)
   Kişinin KENDİ görevini anlatan tek pencere. Üst çubuktaki 📖 «Nasıl?» düğmesi, ⚙️ Ayarlar › «📖 Program nasıl kullanılır?» ya da ❓ Yardım ile açılır (v237). Yönetici istediği görevi seçip görür.
   v287 (sahip, 29.12.2026): iki sekme: 🎬 Resimli (iscizim.js, operatör ve şoför; okuma bilmeyen de izler) · 📘 Kılavuz (kilavuz.js: neyi, nasıl, NEDEN; eksiksiz). İçerik yalnız kilavuz.js'tedir, burada metin tutulmaz.
   + ⚙️ Ayarlar › «🌙 Gün özeti» (yönetici): ayarlar/gunOzet {acik, saat}; özeti bildirim sunucusu her akşam gönderir. */
(function(){
  const ROL=["Yönetici","Muhasebe","Ekstruder Operatörü","Matbaa Operatörü","Kesim Operatörü","Depo Görevlisi","Sevkiyat Sorumlusu"];let rSec="",sek="",yuk=null;
  /* kılavuz metni ilk açılışta yüklenir (program açılışını yavaşlatmasın); sw.js önbelleğinde olduğu için internetsiz de gelir */
  const yukle=()=>window.KILAVUZ?Promise.resolve():yuk||(yuk=new Promise((ok,hata)=>{const v=(document.querySelector('script[src*="rehber.js"]')||{}).src||"",s=document.createElement("script");s.src="kilavuz.js"+(v.match(/\?v=\d+/)||[""])[0];s.onload=ok;s.onerror=()=>{yuk=null;s.remove();hata(new Error("yüklenemedi"))};document.head.appendChild(s)}));
  window.rehberAc=function(){const yon=isAdmin(),rol=yon?(rSec||"Yönetici"):ROL.includes(rec&&rec.rol)?rec.rol:"Depo Görevlisi",KN=window.IS_KONU&&IS_KONU(rol),s=KN?(sek||(yon?"kv":"rs")):"kv";let d=$("dReh");if(!d){d=document.createElement("dialog");d.id="dReh";document.body.appendChild(d)}
    d.innerHTML='<div class="rhB"><b>📖 Program nasıl kullanılır?</b><small>'+esc(rol)+'</small></div>'+(yon?'<div style="padding:10px 16px 0"><label for="rhRol" style="font-size:13px">Hangi görevin anlatımı?</label><select id="rhRol">'+ROL.map(r=>'<option'+(r===rol?" selected":"")+'>'+esc(r)+'</option>').join("")+'</select></div>':"")
      +(KN?'<div class="rhSk"><button type="button" data-rs="rs"'+(s==="rs"?' class="on"':"")+'>🎬 Resimli</button><button type="button" data-rs="kv"'+(s==="kv"?' class="on"':"")+'>📘 Kılavuz</button></div>':"")
      +'<div class="rhL">'+(s==="rs"?'<div class="rhT">'+KN.map((x,q)=>'<button type="button" data-rk="'+q+'"><i>'+x[0]+'</i>'+esc(x[1])+'</button>').join("")+'</div><div class="kOy" id="rhOy"></div>'+(yon?'<button type="button" class="btn b6" id="rhYz">🖨️ Bu görevin resimli duvar kâğıdını yazdır</button>':""):'<div id="rhKv"><p class="mut">Yükleniyor…</p></div>'+(yon?'<button type="button" class="btn b6" id="rhKy">🖨️ Bu kılavuzu yazdır</button>':""))+'</div><button type="button" class="btn b3 big" id="rhOk">✓ Kapat</button>';
    d.onclose=()=>{if(window.kurDur)kurDur()};
    if(s==="rs"){const git=q=>{d.querySelectorAll("[data-rk]").forEach((b,k)=>b.classList.toggle("on",k===q));kurOynat($("rhOy"),KN[q][2])};d.querySelectorAll("[data-rk]").forEach(b=>b.onclick=()=>git(+b.dataset.rk));setTimeout(()=>{if($("rhOy"))git(0)},30);const y=$("rhYz");if(y)y.onclick=()=>kurKagit(isKagitHtml(rol),"Gunluk kullanim - "+rol)}
    else{if(window.kurDur)kurDur();const K=$("rhKv");yukle().then(()=>{if(K.isConnected)KILAVUZ.ciz(K,rol)}).catch(()=>{if(K.isConnected){K.innerHTML='<p class="mut">Kılavuz yüklenemedi. İnternet gelince yeniden deneyin.</p><button type="button" class="btn b2">↻ Yeniden dene</button>';K.querySelector("button").onclick=()=>rehberAc()}});
      const y=$("rhKy");if(y)y.onclick=()=>yukle().then(()=>kurKagit(KILAVUZ.html(rol,1),"Kullanim kilavuzu - "+rol)).catch(()=>toast("Kılavuz yüklenemedi."))}
    d.querySelectorAll("[data-rs]").forEach(b=>b.onclick=()=>{sek=b.dataset.rs;rehberAc()});
    {const r=$("rhRol");if(r)r.onchange=()=>{rSec=r.value;sek="";rehberAc()}}
    $("rhOk").onclick=()=>d.close();d.scrollTop=0;if(!d.open)d.showModal()};
  /* v237: üst çubukta (✉️ 🔔 ⚙️ yanında) sabit 📖 düğmesi */
  {const c=$("bBell");if(c&&!$("bReh")){const b=document.createElement("button");b.type="button";b.id="bReh";b.className="btn b6 sm";b.textContent="📖";b.title="Program nasıl kullanılır?";b.setAttribute("aria-label",b.title);b.onclick=()=>rehberAc();c.parentNode.insertBefore(b,$("bMsj")||c)}}
  /* v275 (sahip, 28.12.2026): anlatım KİMSEYE kendiliğinden açılmaz; yalnız yukarıdaki «Nasıl?» düğmesi, ⚙️ Ayarlar ya da ❓ Yardım açar */

  /* ---------- ⚙️ Ayarlar › 🌅 Sabah özeti (v281) · 🌙 Gün özeti ---------- */
  const OZ={sabah:{y:"sabahOzet",s:"08:45",u:"/sabah",l:"Hafta içi her sabah gönder",on:"hafta içi her sabah",ad:"Sabah özeti",a:"Hafta içi her sabah yöneticilere tek bildirim gelir: dünden beri biten işler ve teslimler, bugün çıkacaklar, takılan işler, vardiyaya gelmeyenler, sizden beklenenler, azalan malzeme ve programın sağlık kontrolü. Dokununca «📋 Sizden beklenenler» listesi açılır."},
    gun:{y:"gunOzet",s:"18:30",u:"/ozet",l:"Her akşam gönder",on:"her akşam",ad:"Gün özeti",a:"Her akşam yöneticilere tek bildirim gelir: açılan iş emri, biten aşamalar, depoya giren, teslim edilen, tahsilat, geciken işler, arıza ve programı kaç kişinin açtığı. Hiç hareket olmayan günde gönderilmez."}};
  window.gunOzetAyar=async function(K,tur){if(!K||!isAdmin())return;const o=OZ[tur==="sabah"?"sabah":"gun"],q=n=>K.querySelector("[data-go="+n+"]");K.innerHTML='<p class="mut">Yükleniyor…</p>';
    let a=null;try{a=(await db.ref("ayarlar/"+o.y).once("value")).val()}catch(e){}a=a||{};const acik=a.acik!==false,saat=/^\d\d:\d\d$/.test(a.saat||"")?a.saat:o.s;
    K.innerHTML='<p class="mut" style="font-size:14px;margin:0 0 8px">'+o.a+'</p>'+
      '<label class="chip" style="display:flex;padding:8px 10px;margin:0 0 10px"><input type="checkbox" data-go="A"'+(acik?" checked":"")+' style="width:auto;margin:0 8px 0 0"> '+o.l+'</label>'+
      '<label style="font-size:14px">Saat<input type="time" data-go="S" value="'+esc(saat)+'"></label><div class="err" data-go="E"></div><div style="display:flex;gap:8px;margin-top:6px"><button type="button" class="btn b3" data-go="K" style="margin:0">💾 Kaydet</button><button type="button" class="btn b6" data-go="D" style="margin:0">📨 Şimdi bana gönder</button></div>';
    q("K").onclick=async function(){const s=q("S").value;if(!s){q("E").textContent="Saat yazın.";return}this.disabled=true;q("E").textContent="";
      try{await db.ref("ayarlar/"+o.y).update({acik:q("A").checked,saat:s.slice(0,5),kim:ad().slice(0,100),z:Date.now()});toast(q("A").checked?"✓ "+o.ad+" "+o.on+" "+s.slice(0,5)+"'da gelecek":"✓ "+o.ad+" kapatıldı")}catch(e){q("E").textContent=errText(e)}this.disabled=false};
    q("D").onclick=async function(){this.disabled=true;q("E").textContent="";try{const r=await window.bilIstek(o.u,{});toast(r&&r.tel?"✓ Gönderildi: 🔔 ve telefonunuza":"✓ Gönderildi: 🔔 listenize düştü")}catch(e){q("E").textContent="Gönderilemedi: "+errText(e)}this.disabled=false}};
})();
