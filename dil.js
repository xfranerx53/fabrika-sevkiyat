/* dil.js — 🌐 DİL SEÇENEĞİ (v306; sahip, 30.12.2026: «yalnız operatörler için; Suriyeli, Afgan, İngilizce; benim yazdıklarımı ve fişi çevirmesin, sadece arayüz»)
   Türkçe · العربية (Suriye) · دری (Afganistan) · English. YALNIZ üç operatör rolünde görünür ve çalışır (DIL.olur); ofis, yönetici, şoför hep Türkçe.
   Ekrandaki yazılar yerinde çevrilir (metin, ipucu, uyarı kutuları); yeni çizilen her şey ekrana gelmeden çevrilir. Çeviri çekirdeği dil-cekirdek.js, sözlük dil-sozluk.txt (yalnız dil seçilince iner).
   ÇEVRİLMEYENLER: üretim fişi (.isf), yazdırılan her şey (#prn), kutulara yazılanlar ve «data-ham» işaretli her yer (müşteri, ürün, ölçü, not, mesaj, makine ve kişi adı…). Veritabanına yazılanlar hep Türkçe'dir; çeviri yalnız ekrandadır.
   ⚠️ KURAL: operatör ekranına yeni yazı eklenince dil-sozluk.txt'ye satır eklenir; veri gösteren yeni yere data-ham konur. Sınama: test-duzenegi/yerel/dilgez.mjs */
(function(){
"use strict";
  const AD=[["tr","Türkçe"],["ar","العربية"],["fa","دری"],["en","English"]],ATR=["placeholder","title","aria-label"],H=document.documentElement,C=window.DILC;
  const HAM="#prn,#boot,script,style,.isf,textarea,[data-ham],[data-noi18n],[contenteditable=true],.dilSec";
  const ls=(k,x)=>{try{if(x===undefined)return localStorage.getItem(k);localStorage.setItem(k,x)}catch(e){return null}},V=((document.querySelector('script[src*="dil.js"]')||{}).src||"").match(/\?v=\d+/)||[""];
  let dil="tr",ist="tr",met=null,yuk=null;
  const olur=()=>!!rec&&rec.onay===true&&opRol(),kim=()=>"dil_"+(user&&user.uid||"");
/* giriş ekranında: bu telefonda en son operatörün seçtiği dil */
  const sec=()=>{const d=olur()?ls(kim()):!user?ls("dil"):"tr";return C.var(d)?d:"tr"};
  const yukle=()=>met?Promise.resolve(met):yuk||(yuk=fetch("dil-sozluk.txt"+V[0]).then(r=>{if(!r.ok)throw new Error(r.status);return r.text()}).then(t=>met=t).catch(e=>{yuk=null;throw e}));

/* ---------- ekrandaki yazılar ---------- */
  const N=new WeakMap(),TERS=new Map(),A=new WeakMap();
  const cev=o=>{const c=C.cevir(o);if(c==null)return o;const v=(o.match(/^\s*/)||[""])[0]+c+(c?(o.match(/\s*$/)||[""])[0]:"");if(v!==o)TERS.set(v,o);return v};
  function metin(n){const cur=n.nodeValue;let k=N.get(n);if(k&&k.v===cur&&k.d===dil)return;if(!k||k.v!==cur){if(!/\p{L}/u.test(cur))return;k={o:TERS.has(cur)?TERS.get(cur):cur};N.set(n,k)}
  const p=n.parentNode;if(p&&p.tagName==="OPTION"&&!p.hasAttribute("value"))p.setAttribute("value",p.value); /* değeri yazısı olan seçenek: çeviri kaydedilen değeri bozmasın */
  k.d=dil;k.v=dil==="tr"?k.o:cev(k.o);if(k.v!==cur)n.nodeValue=k.v}
  function oz(el){for(const a of ATR){if(!el.hasAttribute(a))continue;let m=A.get(el);if(!m)A.set(el,m={});const cur=el.getAttribute(a),k=m[a];const o=k&&k.v===cur?k.o:TERS.has(cur)?TERS.get(cur):cur,v=dil==="tr"?o:cev(o);m[a]={o,v};if(v!==cur)el.setAttribute(a,v)}}
  const ozEl=el=>!el.classList.contains("izgK")&&(el.matches("textarea")?!(el.parentElement&&el.parentElement.closest(HAM)):!el.closest(HAM))&&oz(el);
  function agac(k){if(k.nodeType===3){const p=k.parentElement;if(p&&!p.closest(HAM))metin(k);return}if(k.nodeType!==1)return;ozEl(k);if(k.closest(HAM))return;
  const w=document.createTreeWalker(k,5,{acceptNode:n=>n.nodeType===1&&n.matches(HAM)?(n.tagName==="TEXTAREA"&&!n.hasAttribute("data-ham")&&oz(n),2):1});let n;while(n=w.nextNode())n.nodeType===3?metin(n):n.classList.contains("izgK")||oz(n)}
  const goz=new MutationObserver(L=>{for(const m of L){if(m.type==="childList")m.addedNodes.forEach(n=>n.isConnected&&agac(n));else if(m.type==="attributes")ozEl(m.target);else agac(m.target)}goz.takeRecords()});

/* ---------- aç / kapat ---------- */
  const STIL=document.createElement("style");document.head.appendChild(STIL);
/* telefonda simgenin altındaki kısa adlar style.css'te ::after ile yazılır */
  const ETK=[["#bReh","Nasıl?"],["#bQr","QR okut"],["#bMsj","Mesaj"],["#bBell","Bildirim"],["#bHes","Ayarlar"]];
  function uygula(d){const eski=dil;dil=d;C.kur(met||"",d);H.lang=d==="fa"?"fa-AF":d;H.dir=C.rtl(d)?"rtl":"ltr";H.classList.toggle("ydil",d!=="tr");H.classList.toggle("notranslate",d!=="tr");d==="tr"?H.removeAttribute("translate"):H.setAttribute("translate","no"); /* tarayıcının kendi çevirisi fişi bozmasın */
  STIL.textContent=d==="tr"?"":ETK.map(([s,t])=>{const c=C.cevir(t);return c?'html.ydil '+s+'::after{content:"'+c+'"!important}':""}).join("");
  goz.disconnect();if(d!=="tr"||eski!=="tr"){TERS.size>6000&&TERS.clear();agac(document.body)}if(d!=="tr")goz.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATR});
  /* kapalıyken gelen telefon bildirimi de o dilde görünsün (sw.js okur) */
  if(eski!==d&&olur()&&"caches"in window)caches.open("dil").then(c=>c.put("./__dil",new Response(d))).catch(()=>{});
  else if(user&&!olur()&&"caches"in window)caches.delete("dil").catch(()=>{})}
  function guncelle(){ist=sec();dug.classList.toggle("hide",!olur()&&!(!user&&C.var(ls("dil"))));dug.textContent=ist==="tr"?"🌐 Language · اللغة · زبان":"🌐 "+AD.find(x=>x[0]===ist)[1]+" ▾";ayar();
  if(ist===dil)return;if(ist==="tr"||met)return uygula(ist);const h=ist;yukle().then(()=>{if(ist===h&&dil!==h)uygula(h)}).catch(()=>{})}
  function koy(d){if(d!=="tr"&&!C.var(d))return;const son=()=>{if(olur())ls(kim(),d);ls("dil",d);guncelle();const p=$("dDil");if(p&&p.open)p.close()};if(d==="tr"||met)return son();yukle().then(son).catch(()=>toast("İnternet yok. / No internet. / لا يوجد إنترنت. / انترنت نیست."))}

/* ---------- seçim ---------- */
  const sat=()=>AD.map(([k,a])=>'<button type="button" data-dl="'+k+'" lang="'+k+'" class="'+(k===ist?"on":"")+'">'+a+(k===ist?" ✓":"")+'</button>').join("");
  function pencere(){let d=$("dDil");if(!d){d=document.createElement("dialog");d.id="dDil";d.className="dilSec";document.body.appendChild(d);d.onclick=e=>{const b=e.target.closest("[data-dl]");if(b)koy(b.dataset.dl);else if(e.target===d||e.target.closest("[data-dx]"))d.close()}}
  d.innerHTML='<b>🌐 Dil · Language · اللغة · زبان</b><div class="dilL">'+sat()+'</div><button type="button" class="btn b6" data-dx="1">✕</button>';if(!d.open)d.showModal()}
  const dug=document.createElement("button");dug.type="button";dug.id="bDil";dug.className="dilSec hide";dug.onclick=pencere;$("clk").after(dug);
  const ay=document.createElement("div");ay.id="dilAyar";ay.className="dilSec hide";ay.onclick=e=>{const b=e.target.closest("[data-dl]");if(b)koy(b.dataset.dl)};
  function ayar(){const y=$("hesYb");if(y&&y.nextElementSibling!==ay&&!(y.nextElementSibling&&y.nextElementSibling.nextElementSibling===ay))y.after(ay);ay.classList.toggle("hide",!olur());if(olur())ay.innerHTML='<label style="margin-top:14px">🌐 Dil · Language · اللغة · زبان</label><div class="dilL">'+sat()+'</div>'}

/* ---------- tarayıcı uyarı kutuları ---------- */
["alert","confirm","prompt"].forEach(f=>{const e=window[f];window[f]=function(m,x){const c=dil==="tr"?null:C.cevir(m);return e.call(window,c==null?m:c,x)}});

window.DIL={olur,acik:()=>dil!=="tr",dil:()=>dil,c:t=>{const c=dil==="tr"?null:C.cevir(t);return c==null?t:c},sec:koy,guncelle,pencere,_orj:n=>(N.get(n)||{}).o};
/* mesaj gövdesi hiç çevrilmez; yalnız programın kendi hazır sorusu («… ne durumda?», beklenen.js) çevrilir */
window.dilSablon=t=>dil!=="tr"&&/^\S+ ne durumda\?(\n[\s\S]*Neden beklediğini kısaca yazar mısınız\?)?$/.test(t)?String(t).split("\n").map((l,i,L)=>i===0||i===L.length-1?DIL.c(l):l).join("\n"):t;
window.dilCevir=t=>DIL.c(t);window.dilAktif=()=>dil;
if(C.var(ls("dil")))yukle().then(guncelle).catch(()=>{});
guncelle();
})();
