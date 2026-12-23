/* v182: ⚙️ AYARLAR — kullanıcının ve yöneticinin bütün ayarları tek pencerede.
   Mevcut düğmeler/alanlar (Hesabım, Bildirim ayarları, Yönetici: kullanıcılar, kurtarma, yedekleme, bildirim sunucusu)
   sayfa açılınca bu pencereye TAŞINIR; kimlikleri (id) ve bağlı işlevleri aynen çalışmaya devam eder.
   ayarAc(bolum): "hes" | "bil" | "kul" | "kur" | "yed" | "sun" | "oku" — o bölüm açık gelir. */
(function(){
  const d=document.getElementById("dAyar");if(!d)return;
  const $i=id=>document.getElementById(id);
  const tas=(hedef,...el)=>el.forEach(x=>{if(x)hedef.appendChild(x)});
  const bol=(k,baslik,adm)=>{const s=document.createElement("details");s.className="ayB"+(adm?" ayAdm":"");s.dataset.ay=k;
    s.innerHTML=`<summary>${baslik}</summary><div class="ayI"></div>`;return s};
  d.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px"><h3 style="margin:0">⚙️ Ayarlar</h3><button type="button" class="btn b6 sm" data-ayk="1" style="width:auto;margin:0">✕ Kapat</button></div><div id="ayKim" class="sub" style="margin:0 0 8px"></div>`;
  const B={hes:bol("hes","👤 Hesabım — ad, şifre, yazı boyutu"),bil:bol("bil","🔔 Bildirimler — telefon bildirimi, konular, WhatsApp"),
    yhd:null,kul:bol("kul","👥 Kullanıcılar ve oturumlar",1),vrd:bol("vrd","🕘 Vardiya ve çalışma saatleri (deneme)",1),kur:bol("kur","🛟 Çöp kutusu, denetim kaydı, fotoğraf bakımı",1),
    say:bol("say","📋 Stok sayımı günü ve hatırlatma",1),ozt:bol("ozt","🌙 Gün özeti (her akşam)",1),yed:bol("yed","💾 Yedekleme",1),sun:bol("sun","📡 Bildirim sunucusu ve deneme",1),oku:bol("oku","🔑 Fotoğraftan okuma anahtarı (yapay zekâ)",1)};
  const yh=document.createElement("div");yh.className="ayAdm ayBas";yh.textContent="YÖNETİCİ";
  /* v237: kısa anlatım herkese açık, en üstte sabit */
  const an=document.createElement("button");an.type="button";an.className="btn b7";an.id="ayReh";an.style.cssText="width:100%;margin:0 0 10px;text-align:left";an.textContent="📖 Program nasıl kullanılır? (kısa anlatım)";an.onclick=()=>{d.close();if(window.rehberAc)rehberAc()};d.appendChild(an);
  [B.hes,B.bil,yh,B.kul,B.say,B.ozt,B.vrd,B.kur,B.yed,B.sun,B.oku].forEach(x=>d.appendChild(x));
  const I=k=>B[k].querySelector(".ayI");

  /* 👤 Hesabım (dHes içeriği) */
  const dH=$i("dHes");
  if(dH){tas(I("hes"),$i("bAd"),$i("bSf"));
    const lb=[...dH.querySelectorAll("label")].find(l=>/Yazı boyutu/i.test(l.textContent));tas(I("hes"),lb,$i("hesYb"));
    const ck=dH.querySelector("[data-out]");tas(I("hes"),ck);$i("hesBilgi")&&I("hes").prepend($i("hesBilgi"))}
  /* 🔔 Bildirim ayarları (dBild › ⚙️ içeriği); sunucu bölümü yöneticiye */
  const bA=$i("bdAyar");
  if(bA){const pw=$i("bdPushW");if(pw){I("sun").appendChild(pw);pw.style.margin="0"}
    [...bA.children].filter(x=>x.tagName!=="SUMMARY").forEach(x=>I("bil").appendChild(x));
    const yer=document.createElement("button");yer.type="button";yer.className="btn b6";yer.style.cssText="width:100%;margin-top:10px";
    yer.textContent="⚙️ Bildirim ayarları (Ayarlar'da)";yer.onclick=()=>{try{$i("dBild").close()}catch(e){}ayarAc("bil")};bA.replaceWith(yer)}
  /* 👥 Yönetici (dAdm içeriği) */
  const dA=$i("dAdm");
  if(dA){tas(I("kul"),$i("uYeni"),$i("ulist"));
    tas(I("kur"),$i("copAc"),$i("denAc"),$i("fgBtn"),$i("bakimDurum"));
    const bf=$i("bkFoto"),bl=bf&&bf.closest("label"),sm=dA.querySelector("small");tas(I("yed"),$i("bkSon"),bl,$i("bkJson"),$i("bkXlsx"),$i("bkDurum"),sm)}
  /* 🔑 okuma anahtarı: iş emri penceresindeki ayar düğmesini çalıştırır */
  {const b=document.createElement("button");b.type="button";b.className="btn b6";b.textContent="🔑 Anahtarı görüntüle / değiştir";
    b.onclick=()=>{const f=$i("iFotoAyar");if(f)f.click();else toast("Bu özellik yüklenemedi")};
    I("oku").innerHTML='<div class="mut" style="font-size:13px;margin-bottom:6px">İş emri fotoğrafını yapay zekâyla okumak için kullanılan Gemini anahtarı.</div>';I("oku").appendChild(b)}
  const dig=document.createElement("div");dig.className="mut";dig.style.cssText="font-size:12px;margin-top:10px";
  dig.textContent="Bölüme özel ayarlar yerinde kaldı: etiket ölçüsü Etiket penceresinde, granülcü ayarları Granül bölümünde, fabrika konumu Yapay Zekâ › rota ekranında.";d.appendChild(dig);

  /* aç / kapat */
  window.ayarAc=function(k){
    const adm=typeof isAdmin==="function"&&isAdmin();
    d.querySelectorAll(".ayAdm").forEach(x=>x.classList.toggle("hide",!adm));
    const kb=$i("ayKim");if(kb)kb.textContent=(typeof rec!=="undefined"&&rec&&rec.ad?rec.ad:"")+(typeof rec!=="undefined"&&rec&&rec.rol?" · "+rec.rol:"")+(adm?" · Yönetici":"")+(window.vrdOzet&&vrdOzet()?" · "+vrdOzet():"");
    if(window.bilAyarHazirla)bilAyarHazirla();
    if(k&&B[k]){Object.values(B).forEach(x=>{if(x&&x!==B[k])x.open=false});B[k].open=true}
    if(!d.open)d.showModal();
    if(k&&B[k])setTimeout(()=>{try{B[k].scrollIntoView({block:"start"})}catch(e){}},30)};
  d.addEventListener("toggle",e=>{const s=e.target;if(!s.open||!s.dataset)return;
    if(s.dataset.ay==="kul"){try{kullanicilar()}catch(er){}}
    if(s.dataset.ay==="vrd"&&window.vrdYoneticiAc){try{vrdYoneticiAc()}catch(er){}}
    if(s.dataset.ay==="say"&&window.sayimAyar)sayimAyar(s.querySelector(".ayI"));
    if(s.dataset.ay==="ozt"&&window.gunOzetAyar)gunOzetAyar(s.querySelector(".ayI"));
    if(s.dataset.ay==="yed"){try{bkSonGoster()}catch(er){}}
    if(s.dataset.ay==="bil"&&window.bilAyarHazirla)bilAyarHazirla()},true);
  d.addEventListener("click",e=>{if(e.target.closest("[data-ayk]")){d.close();return}
    if(e.target.closest("[data-out]"))setTimeout(()=>{try{d.close()}catch(er){}},0)});
})();
