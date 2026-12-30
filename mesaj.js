/* mesaj.js — ✉️ MESAJLAR + 🔧 ARIZA BİLDİRİMİ (v203, v204)
   Herkeste «✉️» (üst çubuk) ve menüde «✉️ Mesajlar · 🔧 Arıza bildir»; operatörlerde Üretim ekranında «🔧 Makine arızası bildir».
   • Yönetici: herkese / seçilen kişilere mesaj; isteğe bağlı program içi BAĞLANTI (sevkiyat sekmesi, araç rotası, iş emri, web adresi…).
   • Çalışan: yönetime mesaj yazar, gelen mesaja CEVAP verir, makine arızasını FOTOĞRAFTAN seçip bildirir (rolüne göre makineler).
   • Arıza «açık» kalır; yönetici ya da bildiren «✅ Giderildi» deyince duruş süresi hesaplanır ve uretimOlay'a (tur:ariza) yazılır
     (gece ajanının duruş istatistiği bu kayıttan beslenir). Fire kaydı fire.js'te kaldı; arıza oradan kaldırıldı (v204).
   Veri: mesajKutu/{uid}/{key} — her katılımcıya AYNI anahtarla kopya (fan-out). {tur:mesaj|cevap|ariza, b, m, ku, k, z, al:{uid|genel|yon:true},
         ust:konuşmanın ilk anahtarı, git, r (bağlantı), mk/mad/as/durdu/durum/gz/gk (arıza)}. Okuma: yalnız kutunun sahibi.
         Yazma: yönetici her kutuya; çalışan kendi kutusuna ve yöneticilerin kutusuna (rules.json). yoneticiListe/{uid}={ad}: yönetici
         girişte yazar, çalışanlar mesajın kime gideceğini buradan bilir. Bildirim: bildirim.js bil() t:"mesaj", git:"msj", r:key. */
(function(){
  var GIT=[["","— Bağlantı yok —"],["sev:hazir","🚚 Sevkiyat · Hazır ürünler"],["sev:sevk_edilecek","🚚 Sevkiyat · Sevk edilecekler"],["sev:sevk_edildi","🚚 Sevkiyat · Sevk edilenler"],
    ["rota:isuzu","🗺 Isuzu Kamyon rotası"],["rota:ford","🗺 Ford Minibüs rotası"],["isno","📄 Belirli bir iş emri (numara yazın)"],["is","📋 İş emirleri"],["uretim","🏭 Üretim"],
    ["stok","📦 Stok & sipariş"],["sip","🛒 Siparişler"],["granul","♻️ Granül"],["dos","📁 Dosyalar"],["tal","📋 Talimatlar"],["tah","💰 Tahsilat"],["rap","📊 Raporlar"],["yz","🤖 Yapay zekâ (iş sırası)"],["hes","⚙️ Ayarlar"],["url","🌐 Web adresi (link yapıştırın)"]];
  var GAD={};GIT.forEach(function(x){GAD[x[0]]=x[1]});
  /* makineler: fotoğraflar makine/ klasöründe (sahibin masaüstündeki magfabfoto'dan küçültüldü) */
  var MAK=[
    {id:"eks-kunghsing-yeni",ad:"Yeni Kung Hsing Ekstruder",as:"ekstruder"},{id:"eks-kunghsing-eski",ad:"Eski Kung Hsing Ekstruder",as:"ekstruder"},{id:"eks-f2-ldpe",ad:"F2 LDPE Ekstruder",as:"ekstruder"},{id:"eks-adaplasmak-aba",ad:"Adaplasmak ABA Ekstruder",as:"ekstruder"},
    {id:"matbaa-buyuk",ad:"Büyük Matbaa",as:"baski"},{id:"matbaa-kucuk",ad:"Küçük Matbaa",as:"baski"},
    {id:"kesim-rollomatic-atlet",ad:"Roll-o-matic Atlet Kesim",as:"kesim"},{id:"kesim-eminis-atlet",ad:"Eminiş Atlet Kesim",as:"kesim"},{id:"kesim-esmak-torba",ad:"Esmak Torba Kesim",as:"kesim"},{id:"kesim-hemingstone-kulplu",ad:"Hemingstone Kulplu Kesim",as:"kesim"}];
  var ASAD={ekstruder:"🧵 Ekstruder",baski:"🖨 Matbaa",kesim:"✂️ Kesim"};
  var ROLAS={"Ekstruder Operatörü":"ekstruder","Matbaa Operatörü":"baski","Kesim Operatörü":"kesim"};
  var NEDEN=["Mekanik arıza","Elektrik arızası","Isıtıcı / rezistans","Bıçak / kaynak","Motor / redüktör","Hava / pnömatik","Elektrik kesintisi","Hammadde yok","Ayar sorunu"],NIK=["⚙️","⚡","🔥","🔪","🔄","💨","🔌","📦","🎚️"]; /* v249: simgeler yalnız ekranda; kayda yazı gider */
  window.MAKINELER=MAK;
  var e=function(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})};
  var TS=function(){return firebase.database.ServerValue.TIMESTAMP};
  var zf=function(t){return new Date(+t||0).toLocaleString("tr-TR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})};
  var sure=function(dk){dk=Math.max(0,Math.round(dk));return dk>=60?Math.floor(dk/60)+" sa "+(dk%60)+" dk":dk+" dk"};
  function el(id){return document.getElementById(id)}
  function adm(){return typeof isAdmin==="function"&&isAdmin()}
  function me(){return typeof user!=="undefined"&&user&&user.uid}
  function benAd(){return String((typeof rec!=="undefined"&&rec&&rec.ad)||"?").slice(0,100)}
  function hata(er){return typeof errText==="function"?errText(er):String(er&&er.message||er)}
  var K={},YON={},KUTU={},kRef=null,yRef=null,kUid=null,sekme="yeni",secMak=null,durdu=true,neDe="mak"; /* v268: neDe = "mak" makine arızası | "urun" ürün sorunu (urunsorun.js) */

  /* ---------------- canlı kutu + yönetici listesi ---------------- */
  function basla(){var u=me();if(!u||typeof rec==="undefined"||!rec||rec.onay!==true){if(kRef){kRef.off();kRef=null;kUid=null;KUTU={}}if(yRef){yRef.off();yRef=null}return}
    if(kUid===u)return;if(kRef)kRef.off();if(yRef)yRef.off();kUid=u;KUTU={};
    kRef=db.ref("mesajKutu/"+u).orderByChild("z").limitToLast(80);
    kRef.on("value",function(s){var n0=acikUrun().length;KUTU=s.val()||{};rozet();if(adm()){if(window.panoTaze&&acikUrun().length!==n0)panoTaze();if(window.BKL)BKL.ciz()}var d=el("dMsjK");if(d&&d.open&&(sekme==="kutu"||sekme==="ariza"))ciz();var t=el("dMsjOku");if(t&&t.open&&t.dataset.ust)konusma(t.dataset.ust)},function(){KUTU={}});
    yRef=db.ref("yoneticiListe");yRef.on("value",function(s){YON=s.val()||{}},function(){YON={}});
    if(adm())setTimeout(yonYaz,4000)}
  async function yonYaz(){try{var v=(await db.ref("kullanicilar").once("value")).val()||{},o={};K=v;
      Object.keys(v).forEach(function(k){var x=v[k];if(x&&x.onay===true&&x.yonetici===true)o[k]={ad:String(x.ad||x.kullanici||"?").slice(0,100)}});
      if(Object.keys(o).length&&JSON.stringify(o)!==JSON.stringify(YON))await db.ref("yoneticiListe").set(o)}catch(er){}}
  function liste(){return Object.keys(KUTU).map(function(k){return Object.assign({key:k},KUTU[k])}).filter(function(x){return x&&x.b})}
  function acikArizalar(){return liste().filter(function(x){return x.tur==="ariza"&&x.durum==="acik"})}
  function acikUrun(){return liste().filter(function(x){return x.tur==="urun"&&x.durum==="acik"})}
  function rozet(){var n=acikArizalar().length+acikUrun().length;["bMsj","mMsj"].forEach(function(i){var b=el(i);if(!b)return;var r=b.querySelector(".mrz");if(!r){r=document.createElement("span");r.className="mrz";r.style.cssText="margin-left:6px;background:#dc2626;color:#fff;border-radius:99px;padding:0 7px;font-size:12px;font-weight:800";b.appendChild(r)}
    r.textContent="🔧"+n;r.style.display=n?"":"none"})}

  /* ---------------- gönderme (fan-out) ---------------- */
  async function yolla(uidler,o,kanallar,ek){var key=db.ref("mesajKutu").push().key,up={},S={};(uidler||[]).concat([me()]).forEach(function(u){if(u)S[u]=1});
    var v=Object.assign({ku:me(),k:benAd(),z:TS()},o);Object.keys(v).forEach(function(k){if(v[k]===""||v[k]==null)delete v[k]});
    Object.keys(S).forEach(function(u){up["mesajKutu/"+u+"/"+key]=v});if(ek)ek(up,key);
    await yazG(db.ref().update(up));
    var gov=o.tur==="mesaj"?String(o.m||"").slice(String(o.b).length).trim():String(o.m||"");
    if(window.bil)bil(kanallar,{t:"mesaj",ik:o.tur==="ariza"?"🔧":o.tur==="urun"?"⚠️":o.tur==="cevap"?"↩️":"✉️",b:(o.tur==="ariza"?"🔧 ":o.tur==="urun"?"⚠️ Üründe sorun: ":o.tur==="cevap"?"↩️ ":"✉️ ")+o.b,m:gov||(o.git?"➡️ dokunun":""),git:"msj",r:key});
    return key}
  function yonUidler(){return Object.keys(YON).filter(function(u){return u!==me()})}

  /* ---------------- pencere ---------------- */
  function dlg(){var d=el("dMsjK");if(d)return d;d=document.createElement("dialog");d.id="dMsjK";d.style.cssText="width:min(540px,96vw);border:0;border-radius:14px;padding:0";
    d.innerHTML='<div style="padding:12px 16px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e5e7eb"><b style="font-size:18px">✉️ Mesajlar</b><button type="button" id="msjX" style="font-size:20px;background:none;border:0;cursor:pointer">✕</button></div>'+
      '<div style="display:flex;gap:6px;padding:10px 16px 0"><button type="button" class="btn sm" data-ms="yeni" style="margin:0;flex:1;padding:8px 4px">✏️ Yaz</button><button type="button" class="btn sm" data-ms="ariza" style="margin:0;flex:1;padding:8px 4px">🔧 Arıza bildir</button><button type="button" class="btn sm" data-ms="kutu" style="margin:0;flex:1;padding:8px 4px">📥 Mesajlarım</button></div>'+
      '<div id="msjB" style="padding:10px 16px 16px;max-height:76vh;overflow:auto"></div>';
    document.body.appendChild(d);el("msjX").onclick=function(){d.close()};
    d.querySelectorAll("[data-ms]").forEach(function(b){b.onclick=function(){sekme=b.dataset.ms;ciz()}});return d}
  async function ac(s){basla();var d=dlg();sekme=s||(adm()?"yeni":"kutu");if(!d.open)d.showModal();el("msjB").textContent="Yükleniyor…";
    if(adm())try{K=(await db.ref("kullanicilar").once("value")).val()||{}}catch(er){K={}}ciz()}
  function ciz(){document.querySelectorAll("#dMsjK [data-ms]").forEach(function(b){b.className="btn sm "+(b.dataset.ms===sekme?"b2":"b6")});
    if(sekme==="ariza")return arizaCiz();if(sekme==="kutu")return kutuCiz();return adm()?yeniYon():yeniCal()}
  function kisiler(){return Object.keys(K).filter(function(k){var v=K[k];return v&&v.onay===true&&k!==me()&&!/^🤖/.test(v.ad||"")})
    .sort(function(a,b){var x=K[a],y=K[b];return String(x.rol||"").localeCompare(String(y.rol||""),"tr")||String(x.ad||"").localeCompare(String(y.ad||""),"tr")})}
  function kisiAd(u){var x=K[u]||YON[u];return x?(x.ad||x.kullanici||"?"):"?"}

  /* ---- yönetici: yeni mesaj ---- */
  function yeniYon(){var B=el("msjB"),L=kisiler(),roller={};
    L.forEach(function(k){var r=K[k].yonetici?"Yönetici":(K[k].rol||"Diğer");(roller[r]=roller[r]||[]).push(k)});
    B.innerHTML='<label style="font-weight:800">Kime</label>'+
      '<label style="display:flex;gap:8px;align-items:center;padding:8px 10px;margin:4px 0;border-radius:10px;background:#eff6ff;cursor:pointer;font-weight:800"><input type="checkbox" id="msjHep" style="width:20px;height:20px"> 👥 Herkes</label>'+
      '<div id="msjKisi">'+Object.keys(roller).map(function(r){return'<div style="margin-top:6px"><button type="button" class="btn b6 sm" data-rol="'+e(r)+'" style="margin:0 0 2px;padding:4px 10px">'+e(r)+' ('+roller[r].length+') — hepsini seç</button>'+
        roller[r].map(function(k){return'<label style="display:flex;gap:8px;align-items:center;padding:5px 4px;cursor:pointer"><input type="checkbox" data-uid="'+e(k)+'" style="width:20px;height:20px;flex:none"> '+e(kisiAd(k))+'</label>'}).join("")+'</div>'}).join("")+'</div>'+
      metinHtml()+
      '<label for="msjG" style="font-weight:800;margin-top:10px;display:block">Dokununca açılsın (isteğe bağlı)</label><select id="msjG">'+GIT.map(function(x){return'<option value="'+x[0]+'">'+e(x[1])+'</option>'}).join("")+'</select>'+
      '<input id="msjR" class="hide" maxlength="300" style="margin-top:6px"><div class="err" id="msjE" style="margin-top:6px"></div>'+
      '<button type="button" class="btn b2" id="msjGon" style="width:100%;margin-top:8px">📨 Gönder</button>';
    var hep=el("msjHep"),kut=function(){return[].slice.call(B.querySelectorAll("[data-uid]"))};
    hep.onchange=function(){el("msjKisi").style.opacity=hep.checked?".4":"1";kut().forEach(function(c){c.disabled=hep.checked})};
    B.querySelectorAll("[data-rol]").forEach(function(b){b.onclick=function(){var l=roller[b.dataset.rol]||[],cs=kut().filter(function(c){return l.indexOf(c.dataset.uid)>=0}),hepsi=cs.every(function(c){return c.checked});cs.forEach(function(c){c.checked=!hepsi})}});
    metinBagla();
    el("msjG").onchange=function(){var g=el("msjG").value,r=el("msjR");r.classList.toggle("hide",g!=="isno"&&g!=="url");r.value="";r.placeholder=g==="url"?"https://…":"İş emri no (örn. MG-1035)";if(!r.classList.contains("hide"))r.focus()};
    el("msjGon").onclick=async function(){var E=el("msjE"),m=el("msjM").value.trim(),g=el("msjG").value,r=el("msjR").value.trim(),hp=el("msjHep").checked;
      var A=hp?L.slice():kut().filter(function(c){return c.checked}).map(function(c){return c.dataset.uid});
      if(!A.length){E.textContent="Kime gönderileceğini seçin.";return}if(!m){E.textContent="Mesaj yazın.";return}
      if(g==="isno"&&!r){E.textContent="İş emri numarasını yazın.";return}
      if(g==="url"&&!/^https?:\/\/\S+$/i.test(r)){E.textContent="Geçerli bir web adresi yapıştırın (https:// ile başlamalı).";return}
      var al={};if(hp)al.genel=true;else A.forEach(function(u){al[u]=true});
      var b=el("msjGon");b.disabled=true;
      try{await yolla(A,{tur:"mesaj",b:m.split("\n")[0].slice(0,110),m:m.slice(0,600),al:al,git:g==="isno"?"is":g,r:(g==="isno"||g==="url")?r.slice(0,300):""},hp?["genel"]:A.map(function(u){return"u_"+u}));
        toast("✓ Mesaj gönderildi ("+(hp?"herkese":A.length+" kişiye")+")");if(window.taslakAlanSil)taslakAlanSil("mesaj");sekme="kutu";ciz()}
      catch(er){b.disabled=false;E.textContent="Gönderilemedi: "+hata(er)}}}
  function metinHtml(ph){return'<label for="msjM" style="font-weight:800;margin-top:10px;display:block">Mesaj</label><textarea id="msjM" maxlength="600" rows="4" placeholder="'+e(ph||"Mesajınızı yazın (ilk satır başlık olur)")+'"></textarea><small id="msjSay" style="color:#667085">0 / 600 · klavyedeki 🎤 ile sesle de yazabilirsiniz</small>'}
  function metinBagla(){el("msjM").oninput=function(){el("msjSay").textContent=el("msjM").value.length+" / 600"};if(window.taslakAlan)taslakAlan(el("msjM"),"mesaj")}

  /* ---- çalışan: yönetime yaz ---- */
  function yeniCal(){var B=el("msjB"),Y=yonUidler();
    B.innerHTML='<div style="background:#eff6ff;border-radius:10px;padding:8px 10px;font-weight:700">Kime: 🛡 Yönetim ('+(Y.length?Y.map(function(u){return e(kisiAd(u))}).join(", "):"yönetici listesi yükleniyor…")+')</div>'+
      metinHtml("Ne yazmak istiyorsunuz?")+'<div class="err" id="msjE" style="margin-top:6px"></div><button type="button" class="btn b2" id="msjGon" style="width:100%;margin-top:8px">📨 Gönder</button>'+
      '<div style="font-size:13px;color:#667085;margin-top:8px">Makine arızası için «🔧 Arıza bildir» sekmesini kullanın.</div>';
    metinBagla();
    el("msjGon").onclick=async function(){var E=el("msjE"),m=el("msjM").value.trim(),Y2=yonUidler();if(!m){E.textContent="Mesaj yazın.";return}
      if(!Y2.length){E.textContent="Yönetici listesi henüz yok; bir yönetici programı açınca dolar. Biraz sonra tekrar deneyin.";return}
      var b=el("msjGon");b.disabled=true;
      try{await yolla(Y2,{tur:"mesaj",b:m.split("\n")[0].slice(0,110),m:m.slice(0,600),al:{yon:true}},["yon"]);toast("✓ Yönetime gönderildi");if(window.taslakAlanSil)taslakAlanSil("mesaj");sekme="kutu";ciz()}
      catch(er){b.disabled=false;E.textContent="Gönderilemedi: "+hata(er)}}}

  /* ---- arıza bildir (makine fotoğrafından) ---- */
  function arizaCiz(){var B=el("msjB"),r=(typeof rec!=="undefined"&&rec&&rec.rol)||"",bas=ROLAS[r],gor=adm()||!bas?["ekstruder","baski","kesim"]:[bas];
    var tx=el("arM")?el("arM").value:"";
    if(secMak&&gor.indexOf((MAK.find(function(x){return x.id===secMak})||{}).as)<0)secMak=null;
    var ac_=acikArizalar();
    var secH='<div class="usN"><button type="button" data-nd="mak" class="'+(neDe==="mak"?"on":"")+'"><i>🏭</i>Makinede sorun</button><button type="button" data-nd="urun" class="'+(neDe==="urun"?"on":"")+'"><i>📦</i>Üründe sorun</button></div>',bagla=function(){B.querySelectorAll("[data-nd]").forEach(function(b){b.onclick=function(){neDe=b.dataset.nd;arizaCiz()}})};
    if(window.US&&neDe==="urun"){B.innerHTML=secH+'<div id="usB"></div>';bagla();US.form(el("usB"));return}
    var h=(window.US?secH:"")+(ac_.length?'<div style="background:#fef2f2;border:1px solid #fecaca;border-radius:10px;padding:8px 10px;margin-bottom:8px"><b style="color:#b91c1c">🔧 Açık arıza: '+ac_.length+'</b>'+ac_.map(function(x){return'<button type="button" class="btn b6 sm" data-kon="'+e(x.ust||x.key)+'" style="display:block;width:100%;text-align:left;margin:6px 0 0">'+e(x.mad||"Makine")+' — '+sure((Date.now()-(+x.z||0))/6e4)+' · '+e(x.k||"")+'</button>'}).join("")+'</div>':"");
    h+=(window.ADF?'<button type="button" class="btn b6" id="arDf" style="width:100%;margin:0 0 10px">📖 Eski arızalar ve çözümleri</button>':"")+'<div style="font-weight:800;margin-bottom:6px">1) Hangi makine?</div>';
    gor.forEach(function(a){h+=(gor.length>1?'<div style="font-weight:700;color:#475569;margin:8px 0 4px">'+ASAD[a]+'</div>':'')+'<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'+
      MAK.filter(function(x){return x.as===a}).map(function(x){var s=x.id===secMak;return'<button type="button" data-mk="'+x.id+'" style="padding:0;border-radius:12px;overflow:hidden;cursor:pointer;background:#fff;border:'+(s?'4px solid #dc2626':'2px solid #e2e8f0')+';text-align:center"><img src="makine/'+x.id+'.jpg" alt="" loading="lazy" style="width:100%;height:110px;object-fit:contain;background:#f8fafc;display:block"><div style="padding:6px 4px;font-weight:800;font-size:14px;color:'+(s?'#b91c1c':'#0f172a')+'">'+(s?'✓ ':'')+e(x.ad)+'</div></button>'}).join("")+'</div>'});
    h+='<div style="font-weight:800;margin:12px 0 6px">2) Makine durumu</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px"><button type="button" class="btn '+(durdu?'b5':'b6')+'" data-dr="1" style="margin:0">🛑 Makine DURDU</button><button type="button" class="btn '+(durdu===false?'b1':'b6')+'" data-dr="0" style="margin:0">⚠️ Çalışıyor, sorunlu</button></div>'+
      '<div style="font-weight:800;margin:12px 0 6px">3) Ne oldu? <span style="font-weight:400;color:#667085">(dokunun, konuşun ya da yazın)</span></div><div id="arCh" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:6px">'+NEDEN.map(function(n,q){return'<button type="button" class="btn b6 sm arN" data-n="'+e(n)+'"><i>'+NIK[q]+'</i>'+e(n)+'</button>'}).join("")+'</div>'+
      '<textarea id="arM" maxlength="400" rows="2" placeholder="Kısaca açıklayın"></textarea>'+(window.sesDugme?sesDugme("arM"):"")+'<div id="arEs"></div><div class="err" id="arE" style="margin-top:6px"></div>'+
      '<button type="button" class="btn b5" id="arOk" style="width:100%;margin-top:8px;font-size:17px;padding:14px">🔧 Arızayı bildir</button>';
    B.innerHTML=h;el("arM").value=tx;bagla();
    B.querySelectorAll("[data-mk]").forEach(function(b){b.onclick=function(){secMak=secMak===b.dataset.mk?null:b.dataset.mk;arizaCiz()}});
    B.querySelectorAll("[data-dr]").forEach(function(b){b.onclick=function(){var v=b.dataset.dr==="1";durdu=durdu===v?null:v;arizaCiz()}});
    B.querySelectorAll("[data-kon]").forEach(function(b){b.onclick=function(){konusma(b.dataset.kon)}});
    el("arCh").onclick=function(ev){var b=ev.target.closest("[data-n]");if(!b)return;var t=el("arM");var L=t.value.split(",").map(function(x){return x.trim()}).filter(Boolean),q=L.indexOf(b.dataset.n);if(q>=0)L.splice(q,1);else L.push(b.dataset.n);t.value=L.join(", ");nedIs()};
    /* v274: seçili nedenin işareti her zaman yazıdan hesaplanır (makine seçince ekran yeniden çizilir, işaret kayboluyordu; elle silinince de kalıyordu) */
    function nedIs(){var L=el("arM").value.split(",").map(function(x){return x.trim()});el("arCh").querySelectorAll("[data-n]").forEach(function(b){b.classList.toggle("on",L.indexOf(b.dataset.n)>=0)})}
    el("arM").addEventListener("input",nedIs);nedIs();
    /* v298: seçilen makinede daha önce ne olmuş, nasıl çözülmüş (yazdıkça en benzeyen üste gelir) */
    var esT=0,esk=function(){if(secMak&&window.ADF)ADF.benzer(el("arEs"),{t:"mak",mk:secMak,m:el("arM").value})};esk();el("arM").addEventListener("input",function(){clearTimeout(esT);esT=setTimeout(esk,400)});el("arCh").addEventListener("click",function(){setTimeout(esk,0)});
    var df=el("arDf");if(df)df.onclick=function(){ADF.ac({mk:secMak||""})};
    el("arOk").onclick=async function(){var E=el("arE"),mk=MAK.find(function(x){return x.id===secMak}),m=el("arM").value.trim(),Y=yonUidler();
      if(!mk){E.textContent="Önce arızalı makineye dokunun.";return}if(!m){E.textContent="Ne olduğunu kısaca yazın ya da bir nedene dokunun.";return}if(durdu===null){E.textContent="Makine durdu mu, çalışıyor mu? Birine dokunun.";return}
      if(!Y.length&&!adm()){E.textContent="Yönetici listesi henüz yok; birazdan tekrar deneyin.";return}
      var b=el("arOk");b.disabled=true;
      try{await yolla(Y,{tur:"ariza",b:(durdu?"DURDU: ":"Sorunlu: ")+mk.ad,m:m.slice(0,400),al:{yon:true},mk:mk.id,mad:mk.ad,as:mk.as,durdu:durdu,durum:"acik"},["yon"],function(up,key){up["arizaKayit/"+key]={t:"mak",mk:mk.id,mad:mk.ad,as:mk.as,m:m.slice(0,400),durdu:durdu,uid:me(),k:benAd(),z:TS(),durum:"acik"}});
        toast("✓ Arıza bildirildi — yönetime iletildi");secMak=null;durdu=true;el("arM").value="";sekme="kutu";ciz()}
      catch(er){b.disabled=false;E.textContent="Gönderilemedi: "+hata(er)}}}

  /* ---- kutu: konuşmalar ---- */
  function konular(){var G={};liste().forEach(function(x){var u=x.ust||x.key;(G[u]=G[u]||[]).push(x)});
    return Object.keys(G).map(function(u){var l=G[u].sort(function(a,b){return(+a.z||0)-(+b.z||0)});return{ust:u,l:l,ilk:l[0],son:l[l.length-1]}}).sort(function(a,b){return(+b.son.z||0)-(+a.son.z||0)})}
  var sbl=function(t){return window.dilSablon?dilSablon(t):t}; /* v306: mesajı yazan kişinin yazısı çevrilmez (data-ham) */
  function kutuCiz(){var B=el("msjB"),T=konular();
    if(!T.length){B.innerHTML='<p class="mut">Henüz mesaj yok.</p>';return}
    B.innerHTML=T.map(function(t){var i=t.ilk,s=t.son,ur=i.tur==="urun",ar=i.tur==="ariza"||ur,acik=ar&&i.durum==="acik";
      var kim=i.ku===me()?"Siz → "+(i.al&&i.al.genel?"Herkes":i.al&&i.al.yon?"Yönetim":Object.keys(i.al||{}).map(function(u){return e(kisiAd(u))}).join(", ")):e(i.k||"?");
      return'<div class="msR"><button type="button" data-kon="'+e(t.ust)+'" style="display:block;flex:1;min-width:0;text-align:left;cursor:pointer;border:1.5px solid '+(acik?'#fecaca':ar?'#bbf7d0':'#ddd6fe')+';border-left:5px solid '+(acik?'#dc2626':ar?'#16a34a':'#7c3aed')+';border-radius:10px;padding:9px 10px;margin:0;background:'+(acik?'#fef2f2':ar?'#f0fdf4':'#faf5ff')+';font:inherit;color:#0f172a">'+
        '<div style="display:flex;justify-content:space-between;gap:6px"><b>'+(ur?(acik?"⚠️ ÜRÜNDE SORUN · ":"✅ Çözüldü · "):ar?(acik?"🔧 AÇIK ARIZA · ":"✅ Giderildi · "):"")+'<bdi data-ham>'+e(sbl(ar&&!ur?i.mad||i.b:i.b))+'</bdi></b><small style="color:#667085;white-space:nowrap">'+e(zf(s.z))+'</small></div>'+
        '<div style="font-size:13px;color:#475569;margin-top:2px">'+kim+(t.l.length>1?' · 💬 '+(t.l.length-1)+' cevap':'')+'</div>'+
        '<div data-ham style="font-size:14px;margin-top:3px;color:#334155;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+(s.key!==i.key?e(s.k||"")+": ":"")+e(sbl(s.m||s.b))+'</div></button>'+(acik?'':'<button type="button" class="msS" data-ksil="'+e(t.ust)+'" aria-label="Sil" title="Sil">🗑️</button>')+'</div>'}).join("")
      +(silinir(T).length>1?'<button type="button" class="btn b6 sm" id="msjTum" style="width:100%;margin:4px 0 0">🗑️ Hepsini sil ('+silinir(T).length+')</button>':'');
    B.querySelectorAll("[data-ksil]").forEach(function(b){b.onclick=function(){sil(b.dataset.ksil)}});if(el("msjTum"))el("msjTum").onclick=tumSil;
    B.querySelectorAll("[data-kon]").forEach(function(b){b.onclick=function(){konusma(b.dataset.kon)}})}
  /* v301 (sahip, 30.12.2026: «mesajlar silinebilir olsun»): herkes KENDİ kutusundaki kopyayı siler; yönetici isterse herkesin kutusundan siler. Açık arıza / ürün sorunu silinmez (önce kapatılır).
     Arıza defteri (arizaKayit), duruş süresi (uretimOlay) ve ürün sorunu (urunSorun) ayrı yerde durur, bundan etkilenmez. */
  function silinir(T){return T.filter(function(t){return t.ilk.durum!=="acik"})}
  function konuL(ust){return liste().filter(function(x){return(x.ust||x.key)===ust})}
  async function sil(ust){var L=konuL(ust),i=L.find(function(x){return x.key===ust})||L[0];if(!i)return;
    if(L.some(function(x){return x.durum==="acik"})){toast("Açık arıza silinemez, önce kapatın.");return}
    var kayit=i.tur==="ariza"||i.tur==="urun",y=adm(),c=await sor({v:'<span style="font-size:46px">🗑️</span>',b:"Bu mesaj silinsin mi?",a:(i.tur==="ariza"?i.mad||i.b:i.b)+(L.length>1?" · "+(L.length-1)+" cevabıyla":""),u:["Silinen mesaj geri gelmez."].concat(kayit?["Arıza kaydı Dosyalar › «Arıza ve sorun kayıtları»nda kalır."]:[]).concat(y?[]:["Karşı tarafta durur."]),y:y?"🗑️ Herkesten sil":"",e:y?"Yalnız benden sil":"Sil",h:"Vazgeç",kr:1});
    if(!c)return;
    try{var U=[me()];if(c==="yan"){var V=K;if(!Object.keys(V).length)V=(await db.ref("kullanicilar").once("value")).val()||{};U=Object.keys(V).concat(U)}
      var up={};U.forEach(function(u){L.forEach(function(x){up["mesajKutu/"+u+"/"+x.key]=null})});await yazG(db.ref().update(up));
      var o=el("dMsjOku");if(o&&o.open&&o.dataset.ust===ust)o.close();toast(c==="yan"?"✓ Herkesten silindi":"✓ Silindi")}
    catch(er){toast("⚠️ Silinemedi: "+hata(er))}}
  async function tumSil(){var T=silinir(konular());if(!T.length)return;
    if(!await sor({v:'<span style="font-size:46px">🗑️</span>',b:T.length+" konuşmanın hepsi silinsin mi?",u:["Silinen mesajlar geri gelmez.","Yalnız sizin kutunuzdan silinir, karşı tarafta durur.","Açık arızalar silinmez."],e:"Hepsini sil",h:"Vazgeç",kr:1}))return;
    try{var up={};T.forEach(function(t){konuL(t.ust).forEach(function(x){up["mesajKutu/"+me()+"/"+x.key]=null})});await yazG(db.ref().update(up));toast("✓ "+T.length+" konuşma silindi")}catch(er){toast("⚠️ Silinemedi: "+hata(er))}}
  async function okunduHtml(i){if(!adm()||i.ku!==me()||i.tur==="ariza")return"";
    var al=i.al&&i.al.genel?kisiler():Object.keys(i.al||{}).filter(function(u){return u!=="yon"&&u!=="genel"});if(!al.length)return"";
    var OK={};await Promise.all(al.map(function(u){return db.ref("bildirimOku/"+u+"/son").once("value").then(function(s){OK[u]=+s.val()||0},function(){OK[u]=-1})}));
    if(al.some(function(u){return OK[u]<0}))return"";var ok=al.filter(function(u){return OK[u]>=(+i.z||0)});
    return'<div style="font-size:13px;margin:6px 0"><span style="color:#16a34a">✓ Okudu '+ok.length+'/'+al.length+'</span>'+(ok.length<al.length?' <span style="color:#b45309">· Okumadı: '+al.filter(function(u){return ok.indexOf(u)<0}).map(function(u){return e(kisiAd(u))}).join(", ")+'</span>':'')+'</div>'}
  function okuDlg(){var d=el("dMsjOku");if(!d){d=document.createElement("dialog");d.id="dMsjOku";d.style.cssText="width:min(480px,95vw);border:0;border-radius:14px;padding:0";document.body.appendChild(d);d.addEventListener("close",function(){d.dataset.ust=""})}return d}
  async function konusma(ust){var d=okuDlg(),L=liste().filter(function(x){return(x.ust||x.key)===ust}).sort(function(a,b){return(+a.z||0)-(+b.z||0)});
    if(!L.length){try{var v=(await db.ref("mesajKutu/"+me()+"/"+ust).once("value")).val();if(v)L=[Object.assign({key:ust},v)]}catch(er){}}
    if(!L.length){toast("Mesaj bulunamadı (silinmiş olabilir).");return}
    var tx=d.open&&el("kCv")?el("kCv").value:"";
    var i=L[0],ar=i.tur==="ariza",acik=ar&&i.durum==="acik",mk=ar&&MAK.find(function(x){return x.id===i.mk});
    var ur=i.tur==="urun",urA=ur&&i.durum==="acik";
    var bas=ur?(urA?"⚠️ ÜRÜNDE SORUN":"✅ Sorun çözüldü"):ar?(acik?"🔧 AÇIK ARIZA":"✅ Arıza giderildi"):"✉️ <bdi data-ham>"+e(sbl(i.b))+"</bdi>",renk=ar||ur?(acik||urA?"#dc2626":"#16a34a"):"#7c3aed";
    var h='<div style="padding:12px 16px;background:'+renk+';color:#fff;border-radius:14px 14px 0 0;display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:17px">'+bas+'</b><span style="display:flex;gap:14px;flex:none">'+(acik||urA?'':'<button type="button" id="kSil" aria-label="Sil" title="Sil" style="background:none;border:0;color:#fff;font-size:20px;cursor:pointer;padding:0;width:auto">🗑️</button>')+'<button type="button" id="kKap" style="background:none;border:0;color:#fff;font-size:20px;cursor:pointer;width:auto">✕</button></span></div><div style="padding:12px 16px;max-height:72vh;overflow:auto">';
    if(ar)h+='<div style="display:flex;gap:10px;align-items:center;margin-bottom:8px">'+(mk?'<img src="makine/'+mk.id+'.jpg" alt="" style="width:110px;height:80px;object-fit:contain;background:#f8fafc;border-radius:8px;flex:none">':'')+'<div><b style="font-size:17px">'+e(i.mad||"Makine")+'</b><br>'+(i.durdu?'<span style="color:#b91c1c;font-weight:800">🛑 Makine durdu</span>':'<span style="color:#b45309;font-weight:800">⚠️ Çalışıyor, sorunlu</span>')+'<br><small style="color:#667085">'+(acik?'Açık: '+sure((Date.now()-(+i.z||0))/6e4):'Duruş: '+sure(((+i.gz||0)-(+i.z||0))/6e4)+(i.gk?' · gideren: '+e(i.gk):''))+'</small></div></div>';
    h+=L.map(function(x){var ben=x.ku===me();return'<div style="margin:6px 0;display:flex;'+(ben?'justify-content:flex-end':'')+'"><div style="max-width:88%;padding:8px 10px;border-radius:12px;background:'+(ben?'#ede9fe':'#f1f5f9')+'"><div style="font-size:12px;color:#667085">'+(ben?"Siz":e(x.k||"?"))+' · '+e(zf(x.z))+'</div><div data-ham dir="auto" style="white-space:pre-wrap;font-size:15px">'+e(sbl(x.m||x.b))+'</div></div></div>'}).join("");
    if(ur&&i.sk)h+='<button type="button" class="btn '+(urA?"b3":"b6")+'" id="kUs" style="width:100%;margin:6px 0;font-size:16px">📷 Fotoğrafa bak'+(urA?" · ✅ Çözüldü":"")+'</button>';
    if(acik)h+='<div id="kEski"></div>';h+='<div id="kOkundu"></div>';
    var lnk=i.git&&i.git!=="msj";
    if(lnk)h+='<button type="button" class="btn b2" id="kGit" style="width:100%;margin:6px 0">➡️ '+e((GAD[i.git==="is"&&i.r?"isno":i.git]||"Aç").replace(/^\S+\s/,""))+(i.git==="is"&&i.r?" "+e(i.r):"")+'</button>';
    if(acik&&(adm()||i.ku===me()))h+='<button type="button" class="btn b3" id="kGid" style="width:100%;margin:6px 0;font-size:16px">✅ Arıza giderildi</button>';
    h+='<div style="display:flex;gap:6px;margin-top:8px"><textarea id="kCv" rows="2" maxlength="600" placeholder="Cevap yazın…" style="flex:1"></textarea><button type="button" class="btn b2" id="kCvOk" style="width:auto;margin:0">↩️ Gönder</button></div><div class="err" id="kMsjE"></div></div>';
    d.innerHTML=h;d.dataset.ust=ust;el("kCv").value=tx;
    d.querySelector("#kKap").onclick=function(){d.close()};if(d.querySelector("#kSil"))d.querySelector("#kSil").onclick=function(){sil(ust)};
    if(lnk)d.querySelector("#kGit").onclick=function(){d.close();var x=el("dMsjK");if(x&&x.open)x.close();if(window.bilGit)bilGit({git:i.git,r:i.r,_ac:1})};
    var ub=d.querySelector("#kUs");if(ub)ub.onclick=function(){d.close();if(window.US)US.goster(i.sk)};
    var gb=d.querySelector("#kGid");if(gb)gb.onclick=function(){gider(i,gb)};
    d.querySelector("#kCvOk").onclick=function(){cevapla(i,this)};
    if(!d.open)d.showModal();if(acik&&window.ADF)ADF.benzer(d.querySelector("#kEski"),{t:"mak",mk:i.mk,m:i.m,key:i.key});
    okunduHtml(i).then(function(x){var o=d.querySelector("#kOkundu");if(o&&d.dataset.ust===ust)o.innerHTML=x}).catch(function(){})}
  function katilimcilar(i){/* konuşmadaki kişiler (ben hariç) */var S={};if(i.ku)S[i.ku]=1;var al=i.al||{};
    if(al.yon)yonUidler().forEach(function(u){S[u]=1});Object.keys(al).forEach(function(u){if(u!=="yon"&&u!=="genel")S[u]=1});delete S[me()];return Object.keys(S)}
  function cevapYaz(i,m,A){return yolla(A,{tur:"cevap",b:String(i.tur==="ariza"?(i.mad||"Arıza"):i.b).slice(0,110),m:m.slice(0,600),ust:i.ust||i.key,al:A.reduce(function(o,u){o[u]=true;return o},{})},A.map(function(u){return"u_"+u}))}
  async function cevapla(i,b){var t=el("kCv"),m=t.value.trim(),E=el("kMsjE");if(!m){E.textContent="Cevap yazın.";return}
    /* herkese giden duyuruya cevap yalnız gönderene gider; diğerlerinde konuşmadaki herkese */
    var A=i.al&&i.al.genel?(i.ku!==me()?[i.ku]:[]):katilimcilar(i);
    if(!adm())A=A.filter(function(u){return YON[u]});
    if(!A.length){E.textContent=i.al&&i.al.genel?"Herkese giden duyuruya cevaplar size gelir; buradan yeni mesaj yazın.":"Cevap gidecek kimse yok.";return}
    b.disabled=true;
    try{await cevapYaz(i,m,A);
      t.value="";toast("✓ Cevap gönderildi")}
    catch(er){E.textContent="Gönderilemedi: "+hata(er)}b.disabled=false}
  async function gider(i,b,liste_){
    /* v298 (sahip, 30.12.2026): kapatırken «ne yapıldı, nasıl çözüldü» sorulur; arıza defterine (arizaKayit) yazılır */
    var c=await ADF.sor({t:"mak",mk:i.mk,mad:i.mad||"Makine",m:i.m||i.b});if(!c)return false;b.disabled=true;
    try{var A=katilimcilar(i).concat([me()]),r=await taze("arizaKayit/"+i.key),up={},now=Date.now(),dk=Math.max(1,Math.min(4320,Math.round((now-(+i.z||now))/6e4)));
      ADF.kapanis(up,i.key,r===undefined||r,{t:"mak",mk:i.mk||"",mad:String(i.mad||"Makine").slice(0,60),as:i.as||"diger",m:String(i.m||i.b||"Arıza").slice(0,400),durdu:!!i.durdu,uid:i.ku||me(),k:String(i.k||"?").slice(0,100),z:Math.min(+i.z||now,now)},c,dk);
      if(!i.eksik)A.forEach(function(u){if(adm()||YON[u]||u===me()){up["mesajKutu/"+u+"/"+i.key+"/durum"]="giderildi";up["mesajKutu/"+u+"/"+i.key+"/gz"]=now;up["mesajKutu/"+u+"/"+i.key+"/gk"]=benAd()}});
      await yazG(db.ref().update(up));await ADF.fotoYaz(i.key,c);
      try{await db.ref("uretimOlay").push().set({tur:"ariza",asama:i.as||"diger",makine:String(i.mad||"").slice(0,40),dk:dk,sebep:String(i.m||"").slice(0,300),kim:String(i.k||"").slice(0,100),uid:me(),zaman:TS()})}catch(er){}
      if(window.bil)bil(A.filter(function(u){return u!==me()}).map(function(u){return"u_"+u}),{t:"mesaj",ik:"✅",b:"✅ Arıza giderildi: "+(i.mad||""),m:[c.yap||c.coz?"Yapılan: "+[c.yap,c.coz].filter(Boolean).join(" · ").slice(0,140):"","Duruş "+sure(dk)+" · "+benAd()].filter(Boolean).join("\n"),git:"msj",r:i.key});
      if(window.BKL)BKL.yaz("arz","arızayı kapattı","",(i.mad||"")+" · duruş "+sure(dk));toast(c.sonra?"✓ Arıza kapatıldı ("+sure(dk)+"). Nasıl çözüldüğünü yazmayı unutmayın.":"✓ Arıza kapatıldı ("+sure(dk)+"), çözümü deftere yazıldı");if(!liste_)konusma(i.ust||i.key);return true}
    catch(er){b.disabled=false;alert("Kaydedilemedi: "+hata(er))}}

  /* ---- 🔔'den gelen: bildirim.js git() buraya yönlendirir ---- */
  window.mesajGoster=function(x){if(x.git==="msj"&&x.r){basla();return konusma(x.r)}
    /* v203 eski biçim (bağlantı bildirimin içinde) */
    var d=okuDlg(),lnk=x.git&&x.git!=="mesaj";
    d.innerHTML='<div style="padding:14px 16px;background:#7c3aed;color:#fff;border-radius:14px 14px 0 0"><div style="font-size:13px;opacity:.85">✉️ '+e(x.k||"Yönetici")+' · '+e(zf(x.z))+'</div><b data-ham style="font-size:18px">'+e(String(x.b||"").replace(/^✉️\s*/,""))+'</b></div>'+
      '<div style="padding:14px 16px">'+(x.m&&!/^➡️/.test(x.m)?'<div data-ham dir="auto" style="white-space:pre-wrap;font-size:16px;margin-bottom:10px">'+e(x.m)+'</div>':'')+
      (lnk?'<button type="button" class="btn b2" id="msjGit" style="width:100%;margin:0 0 8px">➡️ Aç</button>':'')+'<button type="button" class="btn b6" id="msjTm" style="width:100%;margin:0">Tamam</button></div>';
    d.querySelector("#msjTm").onclick=function(){d.close()};if(lnk)d.querySelector("#msjGit").onclick=function(){d.close();if(window.bilGit)bilGit(Object.assign({},x,{_ac:1}))};
    d.dataset.ust="";d.showModal()};
  /* v268: ürün sorunu (urunsorun.js) bu kutuyu kullanır */
  window.mesajYolla=function(o,kn){var Y=yonUidler();if(!Y.length&&!adm())throw new Error("Yönetici listesi henüz yok");return yolla(Y,o,kn)};
  window.mesajBul=function(sk){var x=liste().find(function(y){return y.sk===sk});return x&&(x.ust||x.key)};
  window.mesajKapat=async function(sk){var i=liste().find(function(y){return y.sk===sk});if(!i)return;var up={},now=Date.now();katilimcilar(i).concat([me()]).forEach(function(u){if(adm()||YON[u]||u===me()){var p="mesajKutu/"+u+"/"+i.key+"/";up[p+"durum"]="giderildi";up[p+"gz"]=now;up[p+"gk"]=benAd()}});await yazG(db.ref().update(up))};
  /* v281: «Sizden beklenenler» listesi (beklenen.js) */
  window.mesajAcik=acikArizalar;window.yonKisiler=function(){return YON};
  window.mesajHizli=async function(k,m){var i=liste().find(function(x){return x.key===k||x.sk===k});if(!i)throw new Error("Bu kaydın yazışması sizde yok.");var A=katilimcilar(i);if(A.length)await cevapYaz(i,m,A)};
  window.arizaGider=async function(k,b){var i=liste().find(function(x){return x.key===k&&x.tur==="ariza"});
    if(i&&i.durum!=="acik")throw new Error("Bu arıza az önce kapatılmış.");
    if(!i){var r=await taze("arizaKayit/"+k);if(!r||r.durum!=="acik")throw new Error("Bu arıza az önce kapatılmış.");i=Object.assign({},r,{key:k,ku:r.uid,tur:"ariza",al:{yon:true},eksik:1})}
    return gider(i,b||{},1)};
  window.mesajBolum=async function(as,o){var v=(await db.ref("kullanicilar").once("value")).val()||{};K=v;var A=Object.keys(v).filter(function(u){var x=v[u];return x&&x.onay===true&&u!==me()&&x.kullanici!=="magajan"&&(as==="depo"?x.rol==="Depo Görevlisi"&&!x.yonetici:as==="etiket"?x.rol==="Muhasebe"&&!x.yonetici:ROLAS[x.rol]===as)});
    if(!A.length)throw new Error("Bu bölümde kayıtlı çalışan yok.");await yolla(A,Object.assign({tur:"mesaj",al:A.reduce(function(s,u){s[u]=true;return s},{})},o),A.map(function(u){return"u_"+u}));return A.length};
  window.mesajAc=ac;window.arizaAc=function(n){if(durdu===null)durdu=true;neDe=n==="urun"?"urun":"mak";ac("ariza")};
  /* v207: yardım asistanından «Yönetime sor» */
  window.yonetimeYaz=async function(m){basla();var Y=yonUidler();if(!Y.length){await new Promise(function(r){setTimeout(r,1500)});Y=yonUidler()}
    if(!Y.length&&!adm())throw new Error("Yönetici listesi henüz yok; birazdan tekrar deneyin.");
    m=String(m||"").trim().slice(0,600);return yolla(Y,{tur:"mesaj",b:m.split("\n")[0].slice(0,110),m:m,al:{yon:true}},["yon"])};

  /* ---------------- düğmeler ---------------- */
  function dugme(){if(el("bMsj"))return;var bell=el("bBell");if(!bell)return;var b=document.createElement("button");b.className="btn b6 sm";b.id="bMsj";b.type="button";b.textContent="✉️";b.title="Mesajlar · Arıza bildir";b.onclick=function(){ac()};bell.parentNode.insertBefore(b,bell);
    var mb=el("mBell");if(mb){var m=document.createElement("button");m.className="btn b7";m.id="mMsj";m.type="button";m.textContent="✉️ Mesajlar · 🔧 Arıza bildir";m.onclick=function(){ac()};mb.parentNode.insertBefore(m,mb)}
    var u=el("pUr"),q=el("uq");if(q&&q.closest(".fbAra"))q=q.closest(".fbAra");if(u&&q&&!el("uAriza")){var a=document.createElement("button");a.id="uAriza";a.type="button";a.className="btn big";a.style.cssText="background:#b91c1c;margin:0 0 8px";a.textContent="🔧 Makine arızası bildir";a.onclick=function(){ac("ariza")};u.insertBefore(a,q)}}
  function tik(){basla();var a=el("uAriza");if(a){var r=(typeof rec!=="undefined"&&rec&&rec.rol)||"";a.style.display=ROLAS[r]&&!adm()?"":"none"}}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",dugme);else dugme();
  (window.menuIs=window.menuIs||[]).push(dugme,tik);
  setInterval(tik,2000);
})();
