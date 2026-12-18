/* mesaj.js — ✉️ YÖNETİCİ MESAJLARI (v203)
   Üst çubuktaki «✉️ Mesaj» (yalnız yönetici): herkese ya da seçilen kişilere mesaj gönderir. Mesaja isteğe bağlı bir BAĞLANTI eklenir;
   alan kişi dokununca programın o bölümüne gider (sevkiyat sekmesi, belirli iş emri, araç rotası, stok…) ya da web adresi açılır.
   Gönderim mevcut bildirim altyapısıyla (bildirim.js bil(): 🔔 listesi + telefon bildirimi) t:"mesaj" olarak yapılır.
   Gönderilenlerin kopyası mesajGiden/{key} (yalnız yönetici); «kim okudu» = alıcının bildirimOku/{uid}/son ≥ mesaj zamanı.
   Alan taraf: 🔔 listesinde mor kart; dokununca mesaj tam metniyle açılır, bağlantı varsa «➡️ Aç» düğmesi. */
(function(){
  var GIT=[["","— Bağlantı yok —"],["sev:hazir","🚚 Sevkiyat · Hazır ürünler"],["sev:sevk_edilecek","🚚 Sevkiyat · Sevk edilecekler"],["sev:sevk_edildi","🚚 Sevkiyat · Sevk edilenler"],
    ["rota:isuzu","🗺 Isuzu Kamyon rotası"],["rota:ford","🗺 Ford Minibüs rotası"],["isno","📄 Belirli bir iş emri (numara yazın)"],["is","📋 İş emirleri & etiket"],["uretim","🏭 Üretim"],
    ["stok","📦 Stok"],["sip","🛒 Siparişler"],["granul","♻️ Granül"],["dos","📁 Dosyalar"],["tal","📋 Talimatlar"],["tah","💰 Tahsilat"],["rap","📊 Raporlar"],["yz","🤖 Yapay zekâ (iş sırası)"],["hes","⚙️ Ayarlar"],["url","🌐 Web adresi (link yapıştırın)"]];
  var GAD={};GIT.forEach(function(x){GAD[x[0]]=x[1]});
  var e=function(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})};
  var K={},sekme="yeni";
  function adm(){return typeof isAdmin==="function"&&isAdmin()}
  function el(id){return document.getElementById(id)}
  function dlg(){var d=el("dMsj");if(d)return d;d=document.createElement("dialog");d.id="dMsj";d.style.cssText="width:min(520px,95vw);border:0;border-radius:14px;padding:0";
    d.innerHTML='<div style="padding:12px 16px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e5e7eb"><b style="font-size:18px">✉️ Mesaj</b><button type="button" id="msjX" style="font-size:20px;background:none;border:0;cursor:pointer">✕</button></div>'+
      '<div style="display:flex;gap:6px;padding:10px 16px 0"><button type="button" class="btn sm" data-ms="yeni" style="margin:0;flex:1">✏️ Yeni mesaj</button><button type="button" class="btn sm" data-ms="giden" style="margin:0;flex:1">📤 Gönderilenler</button></div>'+
      '<div id="msjB" style="padding:10px 16px 16px;max-height:76vh;overflow:auto"></div>';
    document.body.appendChild(d);el("msjX").onclick=function(){d.close()};
    d.querySelectorAll("[data-ms]").forEach(function(b){b.onclick=function(){sekme=b.dataset.ms;ciz()}});return d}
  function sekmeRenk(){document.querySelectorAll("#dMsj [data-ms]").forEach(function(b){b.className="btn sm "+(b.dataset.ms===sekme?"b2":"b6")})}
  async function ac(){if(!adm())return;var d=dlg();sekme="yeni";d.showModal();el("msjB").textContent="Yükleniyor…";
    try{K=(await db.ref("kullanicilar").once("value")).val()||{}}catch(er){K={}}ciz()}
  function kisiler(){var ben=user&&user.uid;return Object.keys(K).filter(function(k){var v=K[k];return v&&v.onay===true&&k!==ben&&!/^🤖/.test(v.ad||"")})
    .sort(function(a,b){var x=K[a],y=K[b];return String(x.rol||"").localeCompare(String(y.rol||""),"tr")||String(x.ad||"").localeCompare(String(y.ad||""),"tr")})}
  function ciz(){sekmeRenk();if(sekme==="giden")return gidenCiz();var B=el("msjB"),L=kisiler(),roller={};
    L.forEach(function(k){var r=K[k].yonetici?"Yönetici":(K[k].rol||"Diğer");(roller[r]=roller[r]||[]).push(k)});
    var h='<label style="font-weight:800">Kime</label>'+
      '<label style="display:flex;gap:8px;align-items:center;padding:8px 10px;margin:4px 0;border-radius:10px;background:#eff6ff;cursor:pointer;font-weight:800"><input type="checkbox" id="msjHep" style="width:20px;height:20px"> 👥 Herkes</label>'+
      '<div id="msjKisi">'+Object.keys(roller).map(function(r){return'<div style="margin-top:6px"><button type="button" class="btn b6 sm" data-rol="'+e(r)+'" style="margin:0 0 2px;padding:4px 10px">'+e(r)+' ('+roller[r].length+') — hepsini seç</button>'+
        roller[r].map(function(k){return'<label style="display:flex;gap:8px;align-items:center;padding:5px 4px;cursor:pointer"><input type="checkbox" data-uid="'+e(k)+'" style="width:20px;height:20px;flex:none"> '+e(K[k].ad||K[k].kullanici||"?")+'</label>'}).join("")+'</div>'}).join("")+'</div>'+
      '<label for="msjM" style="font-weight:800;margin-top:10px;display:block">Mesaj</label><textarea id="msjM" maxlength="400" rows="4" placeholder="Mesajınızı yazın (ilk satır başlık olur)"></textarea><small id="msjSay" style="color:#667085">0 / 400</small>'+
      '<label for="msjG" style="font-weight:800;margin-top:10px;display:block">Dokununca açılsın (isteğe bağlı)</label><select id="msjG">'+GIT.map(function(x){return'<option value="'+x[0]+'">'+e(x[1])+'</option>'}).join("")+'</select>'+
      '<input id="msjR" class="hide" maxlength="300" style="margin-top:6px">'+
      '<div class="err" id="msjE" style="margin-top:6px"></div>'+
      '<button type="button" class="btn b2" id="msjOk" style="width:100%;margin-top:8px">📨 Gönder</button>';
    B.innerHTML=h;
    var hep=el("msjHep"),kut=function(){return[].slice.call(B.querySelectorAll("[data-uid]"))};
    hep.onchange=function(){el("msjKisi").style.opacity=hep.checked?".4":"1";kut().forEach(function(c){c.disabled=hep.checked})};
    B.querySelectorAll("[data-rol]").forEach(function(b){b.onclick=function(){var l=roller[b.dataset.rol]||[],cs=kut().filter(function(c){return l.indexOf(c.dataset.uid)>=0}),hepsi=cs.every(function(c){return c.checked});cs.forEach(function(c){c.checked=!hepsi})}});
    el("msjM").oninput=function(){el("msjSay").textContent=el("msjM").value.length+" / 400"};
    el("msjG").onchange=function(){var g=el("msjG").value,r=el("msjR");r.classList.toggle("hide",g!=="isno"&&g!=="url");r.value="";r.placeholder=g==="url"?"https://…":"İş emri no (örn. MG-1035)";if(!r.classList.contains("hide"))r.focus()};
    el("msjOk").onclick=gonder}
  async function gonder(){var E=el("msjE"),m=el("msjM").value.trim(),g=el("msjG").value,r=el("msjR").value.trim(),hep=el("msjHep").checked;
    var A=hep?[]:[].slice.call(document.querySelectorAll("#msjKisi [data-uid]:checked")).map(function(c){return c.dataset.uid});
    if(!hep&&!A.length){E.textContent="Kime gönderileceğini seçin.";return}
    if(!m){E.textContent="Mesaj yazın.";return}
    if(g==="isno"&&!r){E.textContent="İş emri numarasını yazın.";return}
    if(g==="url"&&!/^https?:\/\/\S+$/i.test(r)){E.textContent="Geçerli bir web adresi yapıştırın (https:// ile başlamalı).";return}
    var git=g==="isno"?"is":g,bas=m.split("\n")[0].slice(0,110),gov=m.length>bas.length?m.slice(bas.length).trim():"";
    var b=el("msjOk");b.disabled=true;
    try{var key=window.bil&&bil(hep?["genel"]:A.map(function(u){return"u_"+u}),{t:"mesaj",ik:"✉️",b:"✉️ "+bas,m:gov||(git?"➡️ "+(GAD[g]||"").replace(/^\S+\s/,""):""),git:git,r:(g==="isno"||g==="url")?r:""});
      if(!key)throw new Error("gönderilemedi (bağlantı?)");
      var al={};if(hep)al.genel=true;else A.forEach(function(u){al[u]=true});
      await db.ref("mesajGiden/"+key).set({b:bas,m:m.slice(0,400),git:git||"",r:(g==="isno"||g==="url")?r.slice(0,300):"",al:al,k:String((rec&&rec.ad)||"?").slice(0,100),z:firebase.database.ServerValue.TIMESTAMP});
      toast("✓ Mesaj gönderildi ("+(hep?"herkese":A.length+" kişiye")+")");sekme="giden";ciz()}
    catch(er){b.disabled=false;E.textContent="Gönderilemedi: "+(typeof errText==="function"?errText(er):er)}}
  async function gidenCiz(){var B=el("msjB");B.textContent="Yükleniyor…";
    try{var v=(await db.ref("mesajGiden").orderByChild("z").limitToLast(30).once("value")).val()||{},L=Object.keys(v).map(function(k){return Object.assign({key:k},v[k])}).sort(function(a,b){return(+b.z||0)-(+a.z||0)});
      if(!L.length){B.innerHTML='<p class="mut">Henüz mesaj gönderilmedi.</p>';return}
      var tum=kisiler(),uidler={};L.forEach(function(x){(x.al&&x.al.genel?tum:Object.keys(x.al||{})).forEach(function(u){uidler[u]=1})});
      var OK={};await Promise.all(Object.keys(uidler).map(function(u){return db.ref("bildirimOku/"+u+"/son").once("value").then(function(s){OK[u]=+s.val()||0},function(){OK[u]=null})}));
      B.innerHTML=L.map(function(x){var al=x.al&&x.al.genel?tum:Object.keys(x.al||{}),ok=al.filter(function(u){return OK[u]&&OK[u]>=(+x.z||0)}),bil_=al.some(function(u){return OK[u]===null});
        var ad=function(u){return e((K[u]&&(K[u].ad||K[u].kullanici))||"?")};
        return'<div style="border:1.5px solid #ddd6fe;border-left:5px solid #7c3aed;border-radius:10px;padding:10px;margin-bottom:8px;background:#faf5ff"><div style="display:flex;justify-content:space-between;gap:6px"><b>'+e(x.b)+'</b><small style="color:#667085;white-space:nowrap">'+e(new Date(+x.z||0).toLocaleString("tr-TR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}))+'</small></div>'+
          (x.m&&x.m!==x.b?'<div style="white-space:pre-wrap;margin-top:4px;color:#334155">'+e(x.m.slice(x.b.length).trim())+'</div>':'')+
          (x.git?'<div style="margin-top:4px;font-size:13px;color:#6d28d9">🔗 '+e(GAD[x.git==="is"&&x.r?"isno":x.git]||x.git)+(x.r?' — '+e(x.r):'')+'</div>':'')+
          '<div style="margin-top:6px;font-size:13px">Kime: <b>'+(x.al&&x.al.genel?"Herkes":al.map(ad).join(", "))+'</b></div>'+
          (bil_?'':'<div style="font-size:13px;margin-top:2px"><span style="color:#16a34a">✓ Okudu '+ok.length+'/'+al.length+'</span>'+(ok.length<al.length?' <span style="color:#b45309">· Okumadı: '+al.filter(function(u){return ok.indexOf(u)<0}).map(ad).join(", ")+'</span>':'')+'</div>')+'</div>'}).join("")}
    catch(er){B.innerHTML='<div class="err">Okunamadı: '+e(typeof errText==="function"?errText(er):er)+'</div>'}}
  /* ---- alan taraf: mesaj kartı (bildirim.js git() buradan geçer) ---- */
  window.mesajGoster=function(x,git){var d=el("dMsjOku");if(!d){d=document.createElement("dialog");d.id="dMsjOku";d.style.cssText="width:min(460px,94vw);border:0;border-radius:14px;padding:0";document.body.appendChild(d)}
    var bas=String(x.b||"").replace(/^✉️\s*/,""),lnk=x.git&&x.git!=="mesaj";
    d.innerHTML='<div style="padding:14px 16px;background:#7c3aed;color:#fff;border-radius:14px 14px 0 0"><div style="font-size:13px;opacity:.85">✉️ '+e(x.k||"Yönetici")+' · '+e(new Date(+x.z||0).toLocaleString("tr-TR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}))+'</div><b style="font-size:18px">'+e(bas)+'</b></div>'+
      '<div style="padding:14px 16px">'+(x.m&&!/^➡️/.test(x.m)?'<div style="white-space:pre-wrap;font-size:16px;margin-bottom:10px">'+e(x.m)+'</div>':'')+
      (lnk?'<button type="button" class="btn b2" id="msjGit" style="width:100%;margin:0 0 8px">➡️ '+e((GAD[x.git==="is"&&x.r?"isno":x.git]||"Aç").replace(/^\S+\s/,""))+(x.git==="is"&&x.r?" "+e(x.r):"")+'</button>':'')+
      '<button type="button" class="btn b6" id="msjTm" style="width:100%;margin:0">Tamam</button></div>';
    d.querySelector("#msjTm").onclick=function(){d.close()};
    if(lnk)d.querySelector("#msjGit").onclick=function(){d.close();git(x)};
    d.showModal()};
  window.mesajGitAd=GAD;
  function dugme(){if(el("bMsj"))return;var bell=el("bBell");if(!bell)return;var b=document.createElement("button");b.className="btn b6 sm hide";b.id="bMsj";b.type="button";b.textContent="✉️ Mesaj";b.onclick=ac;bell.parentNode.insertBefore(b,bell);
    var mb=el("mBell");if(mb){var m=document.createElement("button");m.className="btn b7 hide";m.id="mMsj";m.type="button";m.textContent="✉️ Mesaj gönder (çalışanlara)";m.onclick=ac;mb.parentNode.insertBefore(m,mb)}}
  function goster(){["bMsj","mMsj"].forEach(function(i){var b=el(i);if(b)b.classList.toggle("hide",!adm())})}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",dugme);else dugme();
  setInterval(goster,1500);
  window.mesajAc=ac;
})();
