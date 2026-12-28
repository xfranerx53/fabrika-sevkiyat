/* rehber.js — 👋 İLK GİRİŞTE KISA ANLATIM (v231)
   Kişi programa bu telefonda ilk kez girince, YALNIZ kendi rolünün işini anlatan tek pencere çıkar («✓ Anladım»). Bir daha çıkmaz;
   sonradan üst çubuktaki 📖 düğmesi, ⚙️ Ayarlar › «📖 Program nasıl kullanılır?» ya da ❓ Yardım ile açılır (v237). Yönetici istediği görevin anlatımını seçip görür. Yöneticiye kendiliğinden çıkmaz.
   + ⚙️ Ayarlar › «🌙 Gün özeti» (yönetici): ayarlar/gunOzet {acik, saat}; özeti bildirim sunucusu her akşam gönderir. */
(function(){
  const S={
    op:[["🙋","Vardiyaya gelince yeşil <b>«Vardiyaya geldim»</b>e bir kez dokunun."],["▶","Ekranda sıradaki işiniz yazar. Başlarken büyük <b>«▶ BAŞLA»</b>ya basın, makinenizi seçin."],
      ["✓","Bitince büyük yeşil <b>«✓ BİTTİ»</b>ye basın; iş sonraki bölüme geçer, sıradaki iş gelir."],["↩","Yanlış bastıysanız ekranın altında çıkan sarı <b>«↩ Geri al»</b>a dokunun."],
      ["⚠️","Makine ya da ürün sorunu: <b>«Sorun bildir»</b>. Vardiya biterken <b>«Vardiya notu»</b> yazın."],["📦","Sayım gününde <b>«Stok ve sayım»</b>dan kendi bölümünüzün malzemesini sayın."],["🔍","Başka işe bakmak ve aramak için en alttaki <b>«Bütün işler ve arama»</b>."]],
    "Sevkiyat Sorumlusu":[["🚚","<b>SEVKİYAT</b>'a girince size verilen teslimatlar açılır."],["🗺","<b>«Bu aracın rotası»</b> durakları sıraya koyar, haritada açar."],
      ["📸","Malı teslim edince <b>«✓ Teslim Edildi»</b> › imzalı irsaliyenin fotoğrafını çekin."],["↩️","Mal geri geldiyse aynı yerden <b>«Eksik teslim / teslim edilemedi»</b>yi seçin."],
      ["💰","Para ya da çek aldıysanız TAHSİLAT › <b>«✓ Tahsil ettim»</b>."],["📋","Sayım gününde (normalde cuma) <b>streç kolilerini ve streç masuralarını</b> siz sayarsınız: üstte çıkan şeritte <b>«Şimdi say»</b>, ya da STOK & SİPARİŞ › <b>«📋 Stok sayımı»</b>."],["📴","İnternet olmasa da işinize devam edin: kayıtlar telefonda saklanır, internet gelince kendiliğinden gider."]],
    "Depo Görevlisi":[["🏷️","<b>İŞ EMİRLERİ & ETİKET</b>: yeni işin etiketini hazırlayın, <b>«✓ Bitti»</b> ile üretime yollayın."],["📦","<b>ÜRETİM › DEPO</b>: gelen malın kg ve paketini <b>«Depoya girişi kaydet»</b> ile yazın."],
      ["🚚","<b>SEVKİYAT › HAZIR ÜRÜN</b>: <b>«Sevk Listesine Al»</b> ile şoföre ve araca verin."],["📊","<b>STOK & SİPARİŞ</b>: mal girişi, çıkışı, sayım, tedarikçiye sipariş."]],
    "Muhasebe":[["📋","<b>İŞ EMİRLERİ & ETİKET</b>: <b>«＋ Yeni iş emri aç»</b>; etiketi hazırlayıp <b>«✓ Bitti»</b> ile üretime yollayın."],["📦","<b>ÜRETİM › DEPO</b>: gelen malı <b>«Depoya girişi kaydet»</b> ile yazın."],
      ["🚚","<b>SEVKİYAT</b>: hazır malı şoföre ve araca verin; teslim edilenleri yönetici onaylar, iş DOSYALAR'a geçer."],["📁","<b>DOSYALAR</b>: onaylanan işler, irsaliye fotoğrafıyla burada durur."],["💰","Tahsilat, stok, sipariş, granül ve raporlar menüdeki kendi bölümlerinde."]]};
  const ROL=["Ekstruder Operatörü","Matbaa Operatörü","Kesim Operatörü","Depo Görevlisi","Muhasebe","Sevkiyat Sorumlusu"];let rSec="";
  const adim=()=>isAdmin()&&rSec?(S[rSec]||S.op):S[rec&&rec.rol]||(typeof opRol==="function"&&opRol()?S.op:null)||S["Depo Görevlisi"];
  window.rehberAc=function(ilk){const rolA=isAdmin()?(rSec||rec.rol):rec&&rec.rol,KN=window.IS_KONU&&IS_KONU(rolA),yazi=adim().concat([["❓","Takılırsanız sağ alttaki <b>❓</b> düğmesine sorunuzu yazın; program size anlatır."]]).map(x=>'<div class="rhS"><i>'+x[0]+'</i><span>'+x[1]+'</span></div>').join("");let d=$("dReh");if(!d){d=document.createElement("dialog");d.id="dReh";document.body.appendChild(d)}
    d.innerHTML='<div class="rhB"><b>'+(ilk?"👋 Hoş geldiniz, "+esc(String(rec&&rec.ad||"").split(" ")[0]):"📖 Program nasıl kullanılır?")+'</b><small>'+esc(isAdmin()&&rSec||rec&&rec.rol||"")+'</small></div>'+(isAdmin()?'<div style="padding:10px 16px 0"><label style="font-size:13px">Hangi görevin anlatımı?</label><select id="rhRol">'+ROL.map(r=>'<option'+(r===(rSec||rec.rol)?" selected":"")+'>'+esc(r)+'</option>').join("")+'</select></div>':"")+'<div class="rhL">'+(KN?'<div class="rhT">'+KN.map((x,q)=>'<button type="button" data-rk="'+q+'"><i>'+x[0]+'</i>'+esc(x[1])+'</button>').join("")+'</div><div class="kOy" id="rhOy"></div><details class="kE"><summary>Yazılı anlatım</summary>'+yazi+'</details>'+(isAdmin()?'<button type="button" class="btn b6" id="rhYz">🖨️ Bu görevin resimli duvar kâğıdını yazdır</button>':''):yazi)+'</div><button type="button" class="btn b3 big" id="rhOk">'+(ilk?(KN?"✓":"✓ Anladım, başlayalım"):"✓ Kapat")+'</button>';
    if(KN){const git=q=>{d.querySelectorAll("[data-rk]").forEach((b,k)=>b.classList.toggle("on",k===q));kurOynat($("rhOy"),KN[q][2])};d.querySelectorAll("[data-rk]").forEach(b=>b.onclick=()=>git(+b.dataset.rk));setTimeout(()=>git(0),30);d.onclose=()=>kurDur();const y=$("rhYz");if(y)y.onclick=()=>kurKagit(isKagitHtml(rolA),"Gunluk kullanim - "+rolA)}
    {const s=$("rhRol");if(s)s.onchange=()=>{rSec=s.value;rehberAc()}}
    $("rhOk").onclick=()=>d.close();if(!d.open)d.showModal()};
  /* v237: üst çubukta (✉️ 🔔 ⚙️ yanında) sabit 📖 düğmesi */
  {const c=$("bBell");if(c&&!$("bReh")){const b=document.createElement("button");b.type="button";b.id="bReh";b.className="btn b6 sm";b.textContent="📖";b.title="Program nasıl kullanılır?";b.setAttribute("aria-label",b.title);b.onclick=()=>rehberAc();c.parentNode.insertBefore(b,$("bMsj")||c)}}
  let bak="";
  setInterval(()=>{try{const u=user&&rec&&rec.onay===true?user.uid:"";if(!u||u===bak||window.KISI)return;
    if($("vApp").classList.contains("hide")&&$("vMenu").classList.contains("hide"))return;bak=u;
    if(isAdmin()||rec.kullanici==="magajan"||/^zz-/.test(u))return;const k=(typeof opRol==="function"&&opRol()?"rehber3_":window.IS_KONU&&IS_KONU(rec.rol)?"rehber2_":"rehber_")+u;if(localStorage.getItem(k))return; /* v271: ekran sadeleşti, operatöre resimli anlatım bir kez daha çıkar (rehber3_; şoförde rehber2_ kaldı) */ localStorage.setItem(k,String(Date.now()));rehberAc(1)}catch(e){}},1200);

  /* ---------- ⚙️ Ayarlar › 🌙 Gün özeti ---------- */
  window.gunOzetAyar=async function(K){if(!K||!isAdmin())return;K.innerHTML='<p class="mut">Yükleniyor…</p>';
    let a=null;try{a=(await db.ref("ayarlar/gunOzet").once("value")).val()}catch(e){}a=a||{};const acik=a.acik!==false,saat=/^\d\d:\d\d$/.test(a.saat||"")?a.saat:"18:30";
    K.innerHTML='<p class="mut" style="font-size:14px;margin:0 0 8px">Her akşam yöneticilere tek bildirim gelir: açılan iş emri, biten aşamalar, depoya giren, teslim edilen, tahsilat, geciken işler, arıza ve programı kaç kişinin açtığı. Hiç hareket olmayan günde gönderilmez.</p>'+
      '<label class="chip" style="display:flex;padding:8px 10px;margin:0 0 10px"><input type="checkbox" id="goA"'+(acik?" checked":"")+' style="width:auto;margin:0 8px 0 0"> Her akşam gönder</label>'+
      '<label style="font-size:14px">Saat<input type="time" id="goS" value="'+esc(saat)+'"></label><div class="err" id="goE"></div><div style="display:flex;gap:8px;margin-top:6px"><button type="button" class="btn b3" id="goK" style="margin:0">💾 Kaydet</button><button type="button" class="btn b6" id="goD" style="margin:0">📨 Şimdi bana gönder</button></div>';
    $("goK").onclick=async function(){const s=$("goS").value;if(!s){$("goE").textContent="Saat yazın.";return}this.disabled=true;$("goE").textContent="";
      try{await db.ref("ayarlar/gunOzet").update({acik:$("goA").checked,saat:s.slice(0,5),kim:ad().slice(0,100),z:Date.now()});toast($("goA").checked?"✓ Gün özeti her akşam "+s.slice(0,5)+"'da gelecek":"✓ Gün özeti kapatıldı")}catch(e){$("goE").textContent=errText(e)}this.disabled=false};
    $("goD").onclick=async function(){this.disabled=true;$("goE").textContent="";try{const r=await window.bilIstek("/ozet",{});toast(r&&r.tel?"✓ Gönderildi: 🔔 ve telefonunuza":"✓ Gönderildi: 🔔 listenize düştü")}catch(e){$("goE").textContent="Gönderilemedi: "+errText(e)}this.disabled=false}};
})();
