/* acilis.js — 🛟 PROGRAM YARIM AÇILIRSA KENDİNİ KURTARIR (v285)
   26.12 gecesi iki iPhone'da program dosyası inmeden açılış durdu; sayfa telefonun belleğinde öyle kaldı, 28.12 akşamı programa dönen çalışanın önüne yine o ölü sayfa geldi.
   Bu dosya EN ÖNCE çalışır (Firebase'den de önce) ve başka hiçbir dosyaya güvenmez:
   1) Açılışta inmeyen dosyaları sayar. 2) app.js sonuna kadar çalıştıysa window.__acildi = 1 olur.
   3) Program açılmadıysa 2, 4, 8, 16 sn arayla, sonra dakikada bir yeniden dener; programa geri dönülünce ve internet gelince HEMEN dener. Ekranda «Yeniden dene» düğmesi durur.
   4) Program açıldı ama bir parçası inmediyse aynı aralıklarla en çok 4 kez dener; olmazsa altta «Program eksik açıldı» şeridi çıkar (yazılan bir şey varsa kendiliğinden yenilemez). */
(function(){
  var EK=[],yuklendi=false,tm=null,t0=Date.now(),K="acDene";
  function oku(){try{return+sessionStorage.getItem(K)||0}catch(e){return 9}}
  function yaz(n){try{n?sessionStorage.setItem(K,n):sessionStorage.removeItem(K)}catch(e){}}
  function el(i){return document.getElementById(i)}
  window.addEventListener("error",function(e){var t=e.target;if(yuklendi||!t||t===window||t.tagName!=="SCRIPT"||!t.src||t.src.indexOf(location.origin)!==0)return;
    var ad=t.src.split("/").pop().split("?")[0];EK.push(ad)},true);
  function olu(){return !window.__acildi}
  /* giriş yanıtı hiç gelmediyse de (ekranda hâlâ açılış yazısı) geri dönüşte yeniden denenir */
  function takili(){var b=el("boot");return!!b&&!b.classList.contains("hide")&&Date.now()-t0>20000}
  function yenile(){clearTimeout(tm);yaz(oku()+1);location.reload()}
  function mesgul(){var a=document.activeElement;return!!document.querySelector("dialog[open]")||!!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.value)}
  function ekran(){var b=el("boot");if(!b)return;["vLogin","vWait","vMenu","vApp"].forEach(function(x){var v=el(x);if(v)v.classList.add("hide")});b.classList.remove("hide","yuk");
    b.innerHTML='<b>Program açılıyor…</b><br><br>'+(navigator.onLine===false?"İnternet yok. İnternet gelince kendiliğinden açılacak.":"İnternet zayıf, program yeniden deneniyor. Beklemek istemezseniz düğmeye basın.")+'<br><br><button type="button" class="btn b3" id="acYen" style="font-size:18px;padding:14px">↻ Yeniden dene</button>';
    el("acYen").onclick=yenile}
  function serit(){if(el("acSer")||!document.body)return;var d=document.createElement("div");d.id="acSer";d.style.cssText="position:fixed;left:8px;right:8px;bottom:8px;z-index:9999;background:#b45309;color:#fff;border-radius:12px;padding:10px 12px;display:flex;gap:10px;align-items:center;justify-content:space-between;font-size:15px";
    d.innerHTML='<span>⚠️ Program eksik açıldı.</span><button type="button" class="btn b6" style="width:auto;margin:0">↻ Yeniden aç</button>';d.querySelector("button").onclick=yenile;document.body.appendChild(d)}
  function bak(){var n=oku();
    if(window.hataKaydet&&(EK.length||olu()))hataKaydet("dosya",EK.length?"Açılışta inmeyen dosya: "+EK.slice(0,6).join(", ")+(EK.length>6?" +"+(EK.length-6):""):"Program açılışta durdu","deneme "+n);
    if(olu()){ekran();tm=setTimeout(function(){if(document.hidden){return}yenile()},n<4?2000*Math.pow(2,n):60000);return}
    if(EK.length){if(n<4)tm=setTimeout(function(){mesgul()?serit():yenile()},2000*Math.pow(2,n));else serit();return}
    yaz(0)}
  window.addEventListener("load",function(){yuklendi=true;setTimeout(bak,0)});
  function don(){if(document.hidden||!yuklendi||Date.now()-t0<5000)return;if(olu()||takili())yenile()}
  document.addEventListener("visibilitychange",don);window.addEventListener("online",don);window.addEventListener("pageshow",function(e){if(e.persisted)don()});
  window.ACILIS={eksik:EK,olu:olu,takili:takili};
})();
