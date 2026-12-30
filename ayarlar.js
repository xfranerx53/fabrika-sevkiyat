/* v243: ⚙️ AYARLAR iki yere ayrıldı.
   1) ⚙️ Ayarlar penceresi (dAyar) = KİŞİNİN kendi ayarları: Hesabım + Bildirimler. Yöneticide en altta «Yönetici Paneli» düğmesi.
   2) Fabrikanın ayarları (sayım günü, gün özeti, vardiya, yedekleme, bildirim sunucusu, okuma anahtarı, fotoğraf bakımı) = Yönetici Paneli › Ayarlar (kabuk: yonetim.js, #ynAyL).
   Eski düğme ve alanlar sayfa açılınca buraya TAŞINIR; kimlikleri (id) ve bağlı işlevleri aynen çalışır.
   ayarAc(bolum): "hes" | "bil" → bu pencere;  "kul" | "ig" | "kur" | "say" | "ozt" | "vrd" | "yed" | "sun" | "oku" | "fot" → panelin ilgili sayfası. */
(function(){
  const d=document.getElementById("dAyar");if(!d)return;
  const $i=id=>document.getElementById(id);
  const tas=(hedef,...el)=>el.forEach(x=>{if(x)hedef.appendChild(x)});
  const bol=(k,baslik)=>{const s=document.createElement("details");s.className="ayB";s.dataset.ay=k;s.innerHTML=`<summary>${baslik}</summary><div class="ayI"></div>`;return s};
  /* panel kartı: simge, ad, ne işe yarar, şu anki durum */
  const kart=(k,ik,ad,ac)=>{const s=document.createElement("details");s.className="ynC";s.dataset.ay=k;s.dataset.ara=(ad+" "+ac).toLocaleLowerCase("tr");
    s.innerHTML=`<summary><i>${ik}</i><span><b>${ad}</b><small>${ac}</small></span><em data-dur></em></summary><div class="ayI"></div>`;return s};
  d.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px"><h3 style="margin:0">⚙️ Ayarlar</h3><button type="button" class="btn b6 sm" data-ayk="1" style="width:auto;margin:0">✕ Kapat</button></div><div id="ayKim" class="sub" style="margin:0 0 8px"></div>`;
  const B={hes:bol("hes","👤 Hesabım — ad, şifre, yazı boyutu, ekran"),bil:bol("bil","🔔 Bildirimler — telefon bildirimi, ses, WhatsApp")};
  const Y={say:kart("say","📋","Stok sayımı günü","Gündüz ve gece hangi gün, saat kaçta hatırlatılsın; kim saydı"),ozs:kart("ozs","🌅","Sabah özeti","Hafta içi her sabah: dün ne bitti, bugün ne var, ne takıldı"),ozt:kart("ozt","🌙","Gün özeti","Her akşam yöneticilere giden tek özet"),
    yed:kart("yed","💾","Yedekleme","Bütün veriyi indir (JSON ya da Excel)"),vrd:kart("vrd","🕘","Vardiyalar","Kim gündüz, kim gece; haftalık değişim, izin, saatler"),
    sun:kart("sun","📡","Bildirim sunucusu","Adres, kimin telefonunda çalışıyor, herkese deneme"),oku:kart("oku","🔑","Fotoğraftan okuma anahtarı","İş emrini fotoğraftan ve mesajdan okuyan yapay zekâ"),
    fot:kart("fot","🖼️","Fotoğraf bakımı","Eski fotoğrafları hafifletir, yer açar")};
  /* v237: kısa anlatım herkese açık, en üstte sabit */
  const an=document.createElement("button");an.type="button";an.className="btn b7";an.id="ayReh";an.style.cssText="width:100%;margin:0 0 10px;text-align:left";an.textContent="📖 Program nasıl kullanılır? (kısa anlatım)";an.onclick=()=>{d.close();if(window.rehberAc)rehberAc()};d.appendChild(an);
  d.appendChild(B.hes);d.appendChild(B.bil);
  {const kr=document.createElement("button");kr.type="button";kr.className="btn b6";kr.dataset.kurp="qr";kr.style.cssText="width:100%;margin:6px 0 0;text-align:left";kr.innerHTML='📲 Programı başka telefona kur <small style="display:block;font-weight:600;opacity:.9">Arkadaşınız karekodu telefonuyla okutsun</small>';d.appendChild(kr)}
  const yp=document.createElement("button");yp.type="button";yp.className="btn ayAdm";yp.id="ayYon";yp.style.cssText="width:100%;margin:6px 0 0;text-align:left;background:#1e293b";yp.innerHTML='🛡️ Yönetici Paneli <small style="display:block;font-weight:600;opacity:.85">Kişiler, oturumlar, işlem geçmişi, çöp kutusu, yedek, sayım günü ve öteki ayarlar</small>';yp.onclick=()=>{d.close();if(window.yonAc)yonAc("ayar")};d.appendChild(yp);
  const yer=$i("ynAyL");if(yer)Object.values(Y).forEach(x=>yer.appendChild(x));
  const I=k=>(B[k]||Y[k]).querySelector(".ayI");

  /* 👤 Hesabım (dHes içeriği) */
  const dH=$i("dHes");
  if(dH){tas(I("hes"),$i("bAd"),$i("bSf"));
    const lb=[...dH.querySelectorAll("label")].find(l=>/Yazı boyutu/i.test(l.textContent));tas(I("hes"),lb,$i("hesYb"));
    const ck=dH.querySelector("[data-out]");tas(I("hes"),ck);$i("hesBilgi")&&I("hes").prepend($i("hesBilgi"))}
  /* 🔔 Bildirim ayarları (dBild › ⚙️ içeriği); sunucu bölümü yöneticiye */
  const bA=$i("bdAyar");
  if(bA){const pw=$i("bdPushW");if(pw){I("sun").appendChild(pw);pw.style.margin="0"}
    [...bA.children].filter(x=>x.tagName!=="SUMMARY").forEach(x=>I("bil").appendChild(x));
    const yer2=document.createElement("button");yer2.type="button";yer2.className="btn b6";yer2.style.cssText="width:100%;margin-top:10px";
    yer2.textContent="⚙️ Bildirim ayarları (Ayarlar'da)";yer2.onclick=()=>{try{$i("dBild").close()}catch(e){}ayarAc("bil")};bA.replaceWith(yer2)}
  /* yedek + fotoğraf bakımı (index.html #ynDepo içindeki eski düğmeler) */
  const dA=$i("ynDepo");
  if(dA){const bf=$i("bkFoto"),bl=bf&&bf.closest("label"),sm=dA.querySelector("small");tas(I("yed"),$i("bkSon"),bl,$i("bkJson"),$i("bkXlsx"),$i("bkDurum"),sm);tas(I("fot"),$i("fgBtn"),$i("bakimDurum"));dA.remove()}
  /* 🔑 okuma anahtarı: iş emri penceresindeki ayar düğmesini çalıştırır */
  {const b=document.createElement("button");b.type="button";b.className="btn b6";b.textContent="🔑 Anahtarı görüntüle / değiştir";
    b.onclick=()=>{const f=$i("iFotoAyar");if(f)f.click();else toast("Bu özellik yüklenemedi")};
    I("oku").innerHTML='<div class="mut" style="font-size:13px;margin-bottom:6px">İş emri fotoğrafını yapay zekâyla okumak için kullanılan Gemini anahtarı.</div>';I("oku").appendChild(b)}

  const YON={kul:"kisi",ig:"gec",kur:"gec"};
  window.ayarAc=function(k){
    const adm=typeof isAdmin==="function"&&isAdmin();
    if(YON[k]||Y[k]){if(adm&&window.yonAc)yonAc(YON[k]||"ayar",Y[k]?k:k==="kur"?"cop":null);return}
    d.querySelectorAll(".ayAdm").forEach(x=>x.classList.toggle("hide",!adm));
    const kb=$i("ayKim");if(kb)kb.textContent=(typeof rec!=="undefined"&&rec&&rec.ad?rec.ad:"")+(typeof rec!=="undefined"&&rec&&rec.rol?" · "+rec.rol:"")+(adm?" · Yönetici":"")+(window.vrdOzet&&vrdOzet()?" · "+vrdOzet():"");
    if(window.bilAyarHazirla)bilAyarHazirla();
    if(k&&B[k]){Object.values(B).forEach(x=>{if(x!==B[k])x.open=false});B[k].open=true}
    if(!d.open)d.showModal();
    if(k&&B[k])setTimeout(()=>{try{B[k].scrollIntoView({block:"start"})}catch(e){}},30)};
  d.addEventListener("toggle",e=>{const s=e.target;if(s.open&&s.dataset&&s.dataset.ay==="bil"&&window.bilAyarHazirla)bilAyarHazirla()},true);
  /* panel kartı açılınca içeriği yüklenir */
  window.ayarYukle=function(s){const k=s.dataset.ay;
    if(k==="vrd"&&window.vrdYoneticiAc){try{vrdYoneticiAc()}catch(er){}}
    if(k==="say"&&window.sayimAyar)sayimAyar(I("say"));
    if(k==="ozt"&&window.gunOzetAyar)gunOzetAyar(I("ozt"));if(k==="ozs"&&window.gunOzetAyar)gunOzetAyar(I("ozs"),"sabah");
    if(k==="yed"){try{bkSonGoster()}catch(er){}}
    if(k==="sun"&&window.bilAyarHazirla)bilAyarHazirla()};
  d.addEventListener("click",e=>{if(e.target.closest("[data-ayk]")){d.close();return}
    if(e.target.closest("[data-out]"))setTimeout(()=>{try{d.close()}catch(er){}},0)});
})();
