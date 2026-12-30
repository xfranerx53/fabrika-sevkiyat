/* ekran.js — 🖥️ PC MODU / 📱 TELEFON MODU (v304; sahip, 30.12.2026: «telefon modu ve pc modu olarak ikiye ayıralım; telefon modu şu anki hâli güzel, pc tarafında görüntü karmaşıklaşıyor;
   operatörler ve sevkiyatçılar telefon ile sabit kalacak, diğerleri tercihe göre seçebilecek»)
   TELEFON MODU = bugüne kadarki görünüm, hiçbir şeyi değişmez. PC MODU = yalnız geniş ekranda (1000 px ve üstü): solda bölümler, üstte ince çubuk, araçlar tek satırda, işler tablo hâlinde.
   Ana menü iki modda da aynıdır. Seçim cihazda saklanır (localStorage ekranModu = pc | tel); seçilmemişse farelı bilgisayarda PC, dokunmatikte telefon.
   Görünüm kuralları style.css sonunda, hepsi html.pcm altında. EKR.pc() → PC modu açık mı. */
(function(){
  const H=document.documentElement,G=matchMedia("(min-width:1000px)"),F=matchMedia("(pointer:fine)"),K="ekranModu";
  const oku=()=>{try{return localStorage.getItem(K)}catch(e){return null}};
  /* operatör ve sevkiyatçı: her zaman telefon modu */
  const olur=()=>!!rec&&rec.onay===true&&(isAdmin()||!opRol()&&rec.rol!=="Sevkiyat Sorumlusu");
  const pc=()=>G.matches&&olur()&&(oku()||(F.matches?"pc":"tel"))==="pc";
  let son=null,yanS="";
  const kucuk=t=>{const s=t.trim().toLocaleLowerCase("tr");return s.charAt(0).toLocaleUpperCase("tr")+s.slice(1)};
  /* ---------- sol çubuk: ana menüdeki düğmelerin aynısı, aynı sırayla (yetkiye göre kendiliğinden) ---------- */
  const yan=document.createElement("nav");yan.id="yan";yan.setAttribute("aria-label","Bölümler");document.body.appendChild(yan);
  const D=()=>[...document.querySelectorAll("#vMenu .menuBtn")].filter(b=>!b.classList.contains("hide")&&b.style.display!=="none"&&b.id!=="mQr");
  function yanCiz(){const L=D(),h='<button type="button" class="yB" data-yn="menu"><b>MAG AMBALAJ</b><small>🏠 Ana menü</small></button><div class="yL">'+L.map((b,i)=>{const d=b.querySelector("div"),ad=kucuk(d&&d.firstChild?d.firstChild.textContent:""),r=(b.querySelector(".mRz")||{}).textContent||"",on=b.dataset.go===panel;
      return'<button type="button" class="yI'+(on?" on":"")+'" data-yi="'+i+'"'+(on?' aria-current="page"':"")+'><i>'+esc((b.querySelector(".ic")||{}).textContent||"")+'</i><span>'+esc(ad)+'</span>'+(r?'<em>'+esc(r)+'</em>':"")+'</button>'}).join("")+'</div><div class="yA"><div class="yK"><b>'+esc(rec&&rec.ad||"")+'</b><small>'+esc(isAdmin()?"Yönetici":rec&&rec.rol||"")+'</small></div><button type="button" data-yn="yardim">❓ Yardım sor</button><button type="button" data-yn="tel">📱 Telefon moduna geç</button></div>';
    if(h!==yanS){yanS=h;yan.innerHTML=h;const s=yan.querySelector(".yI.on"),k=yan.querySelector(".yL");if(s&&s.offsetTop+s.offsetHeight>k.offsetTop+k.clientHeight)k.scrollTop=s.offsetTop}}
  yan.onclick=e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.yn==="menu")return $("bMenu").click();if(b.dataset.yn==="tel")return sec("tel");if(b.dataset.yn==="yardim"){const y=$("bYardim");return y&&y.click()}const m=D()[+b.dataset.yi];if(m)m.click()};
  /* ana menüdeki sayı / yetki değişince çubuk da değişir */
  let bek=0;new MutationObserver(()=>{if(!son||bek)return;bek=setTimeout(()=>{bek=0;if(son)yanCiz()},150)}).observe(document.querySelector("#vMenu .menuWrap"),{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["class","style"]});
  /* telefon modundaki geniş ekranda, saatin yanında geçiş düğmesi */
  const gec=document.createElement("button");gec.type="button";gec.id="pcGec";gec.className="hide";gec.textContent="🖥️ PC moduna geç";gec.onclick=()=>sec("pc");$("clk").after(gec);
  function guncelle(){const p=pc(),app=!$("vApp").classList.contains("hide"),gir=app||!$("vMenu").classList.contains("hide");
    H.classList.toggle("pcm",p);H.classList.toggle("yanV",p&&app);gec.classList.toggle("hide",!(gir&&!p&&G.matches&&olur()));
    ayar();if(p&&app){yanCiz();if(window.menuSay)menuSay()}
    if(son!==null&&son!==p||son===null&&p){son=p;ciz()}son=p}
  /* ⚙️ Ayarlar › Hesabım: seçim */
  const ay=document.createElement("div");ay.id="ekAyar";ay.innerHTML='<label style="margin-top:14px">Ekran görünümü (yalnız bu cihazda)</label><div class="yb"><button type="button" class="btn b6" data-ekr="tel">📱 Telefon modu</button><button type="button" class="btn b6" data-ekr="pc">🖥️ PC modu</button></div><div class="mut" style="font-size:14px;margin-top:4px"></div>';
  ay.onclick=e=>{const b=e.target.closest("[data-ekr]");if(b)sec(b.dataset.ekr)};
  function ayar(){const g=G.matches,yb=$("hesYb");if(yb.nextElementSibling!==ay)yb.after(ay); /* ayarlar.js yazı boyutunu Ayarlar penceresine taşır */
    ay.classList.toggle("hide",!olur());ay.querySelector(".yb").classList.toggle("hide",!g);ay.querySelectorAll("[data-ekr]").forEach(b=>b.classList.toggle("on",(b.dataset.ekr==="pc")===pc()));
    ay.lastElementChild.textContent=g?"PC modu: solda bölümler, işler tablo hâlinde. Telefon modu: telefondaki görünüm.":"Bu ekran dar olduğu için telefon modu kullanılır. PC modu bilgisayarda açınca seçilir."}
  function ciz(){try{isListele();listele();stokListele()}catch(e){}window.dispatchEvent(new Event("resize"))}
  function sec(m){if(!olur())return;try{localStorage.setItem(K,m)}catch(e){}guncelle();toast(m==="pc"?(pc()?"🖥️ PC modu açıldı":"🖥️ PC modu geniş ekranda görünür"):"📱 Telefon modu açıldı")}
  G.addEventListener("change",guncelle);
  /* ---------- işler tablo hâlinde (İş emirleri ve Üretim › Liste) ---------- */
  const sade=(h,k)=>{const d=document.createElement("div");d.innerHTML=h||"";d.querySelectorAll("button,details").forEach(x=>x.remove());return k?d.innerHTML:d.textContent.trim()};
  function satir(e){const id=esc(e.id),o=asOrd(e),i=o.indexOf(e.asama),nx=o[i+1],C=icols(e),bA=["baski","kesim","depo"].includes(e.asama),cal=window.calisiyorMu&&calisiyorMu(e,e.asama),gun=cal||e.aktarildi?null:bekGun(e),tg=terminGun(e),ola=x=>x&&x!=="-"?String(x):"";
    const olc=C.map(c=>{const nt=ola(String((bA?c.notB:c.notU)||"").trim()),tr=[c.en?"en "+c.en:"",c.mikron?c.mikron+" µ":"",c.boy?"boy "+c.boy:""].filter(Boolean).join(" · ");return'<div><b>'+esc(cMik(c)||"-")+'</b>'+(tr?' <span>'+esc(tr)+'</span>':"")+(nt?'<small class="pcN">📝 '+esc(nt)+'</small>':"")+'</div>'}).join("");
    const btn=nx&&asamaYap(e.asama)&&!e.aktarildi&&!e.iptal?'<button type="button" class="btn b3" data-a="ileri" data-id="'+id+'">'+(e.asama==="depo"?"⚖️ Kilosunu yaz":"✓ Bitti → "+esc(kucuk(String(ASL[nx]||nx).replace(/^\S+ /,""))))+'</button>':"";
    const uy=[window.ONC?sade(ONC.rozet(e)):"",window.US?sade(US.kart(e)):"",window.IPT?sade(IPT.kart(e)):"",e.fason&&e.fason.aktif?"🏭 Fasonda: "+(e.fason.firma||"?"):"",window.odemeBekle&&odemeBekle(e)?"💰 Ödeme bekliyor":"",e.kendiAl&&!e.aktarildi?"🤝 Müşteri kendi alacak":""].filter(Boolean).map(t=>'<small class="pcU">'+esc(t)+'</small>').join("");
    return'<div class="pcR'+(tg>0?" gec":"")+'" data-iz="'+id+'" role="button" tabindex="0" title="Fişi ve bütün işlemleri aç"><div><b class="pcNo">'+esc(e.no)+'</b><small>'+esc(e.spTarih?trDate(e.spTarih):"")+'</small></div><div><b>'+esc(e.musteri||"-")+'</b>'+(ola(e.isAdi)&&e.isAdi!==e.musteri?'<small>'+esc(e.isAdi)+'</small>':"")+uy+'</div><div>'+esc(ola(e.stok)||"-")+(ola(e.formul)?'<small>'+esc(e.formul)+'</small>':"")+'</div><div class="pcO">'+olc+'</div><div><span class="badge badge-sevk">'+esc(ASL[e.asama]||e.asama)+'</span>'+(window.malYeriRozet?malYeriRozet(e):"")+(e.aktarildi?"":window.makRozet?'<div class="pcM">'+sade(makRozet(e,true),1)+'</div>':"")+'</div><div>'+(e.termin&&!e.aktarildi?'<b'+(tg>0?' class="k"':"")+'>'+esc(trDate(e.termin))+'</b>'+(tg>0?'<small class="k">'+tg+' gün gecikti</small>':tg===0?'<small class="k">bugün</small>':""):"")+(gun!=null?'<small'+(gun>=3?' class="k"':"")+'>'+(gun===0?"bugün geldi":gun+" gündür bekliyor")+'</small>':"")+'</div><div>'+btn+'</div></div>'}
  const tablo=L=>'<div class="pcT"><div class="pcR pcB"><div>Seri no</div><div>Müşteri</div><div>Ürün</div><div>Miktar ve ölçü</div><div>Nerede</div><div>Termin / bekleme</div><div></div></div>'+L.map(satir).join("")+'</div>';
  document.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.classList&&e.target.classList.contains("pcR")){e.preventDefault();e.target.click()}});
  window.EKR={pc:()=>son===true,olur,oku,sec,guncelle,tablo,genis:()=>G.matches};
  guncelle();
})();
