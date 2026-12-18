/* dil.js — 🌐 DİL SEÇENEĞİ (v206): Türkçe · English · العربية (Suriye/Cezayir) · دری (Darice) · پښتو (Peştuca)
   Çalışan ekranları çevrilir (üretim, fire, arıza, mesaj, vardiya teslimi, bakım, sevkiyat/şoför, kalite, bildirimler, giriş).
   Yönetici/muhasebe ekranları Türkçe kalır (sözlükte olmayan metin olduğu gibi görünür).
   Nasıl çalışır: sayfadaki yazılar (metin düğümleri, placeholder/title, seçenekler, alert/confirm) sözlükte aranır ve yerinde çevrilir;
   yeni çizilen her şey MutationObserver ile anında çevrilir. Sayılar korunur ({n}); baştaki emoji ve sondaki «:» «·» «→» korunur.
   Müşteri adı, ürün, not gibi veriler sözlükte olmadığı için değişmez. Yazdırılan fiş (#prn) her zaman Türkçe kalır.
   Seçim cihazda saklanır (localStorage «dil»). Arapça/Darice/Peştuca sağdan sola (dir=rtl). Sözlük: dil-sozluk.js (window.DIL_SOZLUK). */
(function(){
  var DILLER=[["tr","Türkçe"],["en","English"],["ar","العربية"],["fa","دری"],["ps","پښتو"]],RTL={ar:1,fa:1,ps:1},IDX={en:0,ar:1,fa:2,ps:3};
  var dil="tr";try{dil=localStorage.getItem("dil")||"tr"}catch(e){}if(!IDX.hasOwnProperty(dil))dil="tr";
  var S={},P=[],hazir=false;
  function kur(){var Z=window.DIL_SOZLUK||{};S={};P=[];
    Object.keys(Z).forEach(function(k){var n=nrm(k);if(k.indexOf("{*}")>=0){var parca=n.split(/(\{n\}|\{\*\})/),re="^",tip=[];parca.forEach(function(p){if(p==="{n}"){re+="(\\d+(?:[.,]\\d+)*)";tip.push("n")}else if(p==="{*}"){re+="(.+?)";tip.push("*")}else re+=p.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")});P.push({re:new RegExp(re+"$"),v:Z[k],tip:tip})}else S[n.replace(/\d+(?:[.,]\d+)*/g,"{n}")]=Z[k]});hazir=true}
  function nrm(t){return String(t).replace(/\s+/g," ").trim()}
  var BAS=/^[^\p{L}\p{N}«(]+/u,SON=/[\s:·→,…\-—]+$/;
  /* tek bir metni çevir (çevrilemezse null) */
  function cevir(t){if(dil==="tr"||!t)return null;if(!hazir)kur();var ham=nrm(t);if(!ham||!/\p{L}/u.test(ham))return null;var i=IDX[dil];
    var dene=function(x){var sayi=[];var k=x.replace(/\d+(?:[.,]\d+)*/g,function(m){sayi.push(m);return"{n}"});var v=S[k];
      if(v&&v[i]!=null){var j=0;return v[i].replace(/\{n\}/g,function(){return sayi[j++]||""})}
      for(var p=0;p<P.length;p++){var m=x.match(P[p].re);if(m&&P[p].v[i]!=null){var a=m.slice(1),j2=0;return P[p].v[i].replace(/\{n\}|\{\*\}/g,function(t){var c=a[j2++]||"";if(t==="{*}"&&c.length<x.length){var y=cevir(c);if(y!=null)return y}return c})}}
      return null};
    var r=dene(ham);if(r!=null)return r;
    var b=(ham.match(BAS)||[""])[0],gov=ham.slice(b.length),s=(gov.match(SON)||[""])[0];gov=gov.slice(0,gov.length-s.length);
    if(gov&&(b||s)){r=dene(gov);if(r!=null)return b+r+s;if(s){r=dene(gov+s.trim());if(r!=null)return b+r}}
    /* «A · B» ya da «A — B» gibi birleşik metinler: parçaları ayrı ayrı çevir, en az biri çevrildiyse kullan */
    if(/ (·|—|›|→) /.test(ham)){var ok=false,out=ham.split(/( · | — | › | → )/).map(function(p){if(/^ (·|—|›|→) $/.test(p))return p;var c=cevir(p);if(c!=null){ok=true;return c}return p}).join("");if(ok)return out}
    return null}
  function cevir1(p){var x=nrm(p);if(!x)return null;var sayi=[],k=x.replace(/\d+(?:[.,]\d+)*/g,function(m){sayi.push(m);return"{n}"}),v=S[k],i=IDX[dil];
    if(!v){var b=(x.match(BAS)||[""])[0],g=x.slice(b.length),s=(g.match(SON)||[""])[0];g=g.slice(0,g.length-s.length);k=g.replace(/\d+(?:[.,]\d+)*/g,"{n}");v=S[k];if(v&&v[i]!=null){var j=0;return b+v[i].replace(/\{n\}/g,function(){return sayi[j++]||""})+s}return null}
    if(v[i]==null)return null;var j2=0;return v[i].replace(/\{n\}/g,function(){return sayi[j2++]||""})}
  window.dilCevir=function(t){return cevir(t)||t};
  window.dilAktif=function(){return dil};

  /* ---- DOM ---- */
  var ORJ=new WeakMap(),SONY=new WeakMap(),ATR=["placeholder","title","aria-label"];
  function atla(el){return!el||el.closest&&el.closest("#prn,#boot,[data-noi18n],script,style,textarea,[contenteditable=true],.dilSec")}
  function metin(n){var p=n.parentElement;if(atla(p))return;if(p.tagName==="OPTION"&&!p.hasAttribute("value"))return; /* değeri metni olan seçenek: çevirmek mantığı bozar */var cur=n.nodeValue;
    if(SONY.get(n)!==cur)ORJ.set(n,cur); /* uygulama yeni yazı yazdıysa o artık asıl metin */
    var o=ORJ.get(n);if(o==null)return;
    if(dil==="tr"){if(cur!==o){n.nodeValue=o;SONY.set(n,o)}return}
    var c=cevir(o);if(c==null){if(cur!==o){n.nodeValue=o}SONY.set(n,o);return}
    var lead=(o.match(/^\s*/)||[""])[0],tail=(o.match(/\s*$/)||[""])[0],v=lead+c+tail;if(cur!==v)n.nodeValue=v;SONY.set(n,v)}
  function oznitelik(el){if(!el||el.closest&&el.closest("#prn,#boot,[data-noi18n],.dilSec"))return;ATR.forEach(function(a){if(!el.hasAttribute(a))return;var cur=el.getAttribute(a),key="__dil_"+a,o=el[key],son=el[key+"_s"];
    if(son!==cur){o=cur;el[key]=o}if(dil==="tr"){if(cur!==o)el.setAttribute(a,o);el[key+"_s"]=o;return}
    var c=cevir(o),v=c==null?o:c;if(cur!==v)el.setAttribute(a,v);el[key+"_s"]=v})}
  function agac(kok){if(!kok)return;if(kok.nodeType===3)return metin(kok);if(kok.nodeType!==1)return;oznitelik(kok);if(atla(kok))return;var w=document.createTreeWalker(kok,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT,null),n;
    while(n=w.nextNode()){if(n.nodeType===3)metin(n);else if(n.hasAttribute&&(n.hasAttribute("placeholder")||n.hasAttribute("title")||n.hasAttribute("aria-label")))oznitelik(n)}}
  var kuyruk=new Set(),zm=null,mesgul=false;
  function isle(){zm=null;mesgul=true;try{kuyruk.forEach(function(n){if(n.isConnected!==false)agac(n)});kuyruk.clear()}finally{mesgul=false}}
  var gozlem=new MutationObserver(function(L){if(mesgul)return;L.forEach(function(m){if(m.type==="characterData")kuyruk.add(m.target);else if(m.type==="attributes")kuyruk.add(m.target);else m.addedNodes.forEach(function(n){kuyruk.add(n)})});
    if(!zm)zm=requestAnimationFrame(isle)});
  function yon(){var h=document.documentElement;h.setAttribute("lang",dil==="fa"?"fa-AF":dil);h.setAttribute("dir",RTL[dil]?"rtl":"ltr");document.body&&document.body.classList.toggle("rtl",!!RTL[dil])}
  function hepsi(){yon();mesgul=true;try{agac(document.body)}finally{mesgul=false}}
  function baslat(){yon();if(dil!=="tr")hepsi();gozlem.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATR});dugmeler()}

  /* ---- alert / confirm / prompt ---- */
  var cs=function(m){if(dil==="tr"||m==null)return m;return String(m).split("\n").map(function(l){var c=cevir(l);return c==null?l:c}).join("\n")};
  var A0=window.alert,C0=window.confirm,P0=window.prompt;
  window.alert=function(m){return A0.call(window,cs(m))};window.confirm=function(m){return C0.call(window,cs(m))};window.prompt=function(m,d){return P0.call(window,cs(m),d)};

  /* ---- dil seçici ---- */
  function sec(d){if(!IDX.hasOwnProperty(d)&&d!=="tr")return;dil=d;try{localStorage.setItem("dil",d)}catch(e){}hepsi();dugmeler();var x=document.getElementById("dDil");if(x&&x.open)x.close()}
  window.dilSec=sec;
  function pencere(){var d=document.getElementById("dDil");if(!d){d=document.createElement("dialog");d.id="dDil";d.className="dilSec";d.style.cssText="width:min(360px,92vw);border:0;border-radius:14px;padding:14px";document.body.appendChild(d)}
    d.innerHTML='<b style="font-size:18px;display:block;margin-bottom:8px">🌐 Dil · Language · اللغة · زبان · ژبه</b>'+DILLER.map(function(x){return'<button type="button" data-dl="'+x[0]+'" class="btn '+(x[0]===dil?"b3":"b6")+'" style="width:100%;margin:0 0 6px;font-size:18px;padding:12px">'+x[1]+(x[0]===dil?" ✓":"")+'</button>'}).join("")+'<button type="button" class="btn b6" data-dlx="1" style="width:100%;margin:0">✕</button>';
    d.querySelectorAll("[data-dl]").forEach(function(b){b.onclick=function(){sec(b.dataset.dl)}});d.querySelector("[data-dlx]").onclick=function(){d.close()};if(!d.open)d.showModal()}
  window.dilPencere=pencere;
  function dugmeler(){var ad=(DILLER.find(function(x){return x[0]===dil})||DILLER[0])[1];
    var bell=document.getElementById("bBell");if(bell&&!document.getElementById("bDil")){var b=document.createElement("button");b.className="btn b6 sm dilSec";b.id="bDil";b.type="button";b.onclick=pencere;bell.parentNode.insertBefore(b,bell)}
    var bd=document.getElementById("bDil");if(bd)bd.textContent="🌐 "+dil.toUpperCase();
    var lg=document.getElementById("vLogin");if(lg&&!document.getElementById("lDil")){var c=lg.querySelector("form,.box,.card,div")||lg,l=document.createElement("div");l.id="lDil";l.className="dilSec";l.style.cssText="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin:0 0 10px";c.insertBefore(l,c.firstChild)}
    var ld=document.getElementById("lDil");if(ld)ld.innerHTML=DILLER.map(function(x){return'<button type="button" data-ldl="'+x[0]+'" class="btn sm '+(x[0]===dil?"b3":"b6")+'" style="width:auto;margin:0;padding:6px 10px">'+x[1]+'</button>'}).join("");
    if(ld)ld.querySelectorAll("[data-ldl]").forEach(function(b){b.onclick=function(){sec(b.dataset.ldl)}});
    var mb=document.getElementById("mBell");if(mb&&!document.getElementById("mDil")){var m=document.createElement("button");m.className="btn b6 dilSec";m.id="mDil";m.type="button";m.onclick=pencere;mb.parentNode.insertBefore(m,mb)}
    var md=document.getElementById("mDil");if(md)md.textContent="🌐 Dil · Language · اللغة · زبان · ژبه — "+ad}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",baslat);else baslat();
})();
