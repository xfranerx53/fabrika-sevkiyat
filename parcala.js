/* parcala.js — (v215) GERÇEK HAYAT DÜZELTMELERİ
   ✂️ Hazır ürünü böl: araca sığan kısım gider, kalan Hazır ürünler'de kalır (aracAc penceresi).
   ↩️ Eksik teslim / teslim edilemedi: şoför geri geleni yazar (urunler/{id}/geri {kg,paket,k[],neden,kim,zaman,tam}); ofis tek düğmeyle depoya alır.
   ↩ Yanlış bastım: «Bitti» diyen kişi 10 dk içinde kendisi geri alır (rules.json isEmirleri asama: log/{aşama}/zaman < 10 dk).
   📋 Stok sayımı: kategori seç, sayılanları yaz, tek seferde kaydet (stokHareket'e «Sayım» notlu giriş/çıkış düşer). */
(function(){
  var r3=function(x){return Math.round((+x||0)*1000)/1000};
  var TS=function(){return firebase.database.ServerValue.TIMESTAMP};
  /* ---------- kalem okuma / yazma ---------- */
  function kalemler(u){
    if(Array.isArray(u.kalem)&&u.kalem.length>1)return u.kalem.map(function(k){return{ad:String(k&&k.ad||""),kg:+(k&&k.kg)||0,paket:+(k&&k.paket)||0}});
    var L=String(u.urun||"").split("\n"),ad_=L.length===2&&/:/.test(L[1])?L[1].slice(0,L[1].lastIndexOf(":")).trim():"";
    return[{ad:ad_,kg:+u.kg||0,paket:+u.paket||0}]}
  function miktarAlan(u,K){var D=K.filter(function(k){return k.kg>0||k.paket>0}),o={kg:r3(D.reduce(function(a,k){return a+k.kg},0)),paket:D.reduce(function(a,k){return a+k.paket},0)};
    o.kalem=D.length>1?D:null;
    if((u.isEmriNo||u.stk)&&D.every(function(k){return k.ad}))o.urun=(u.urunAd||String(u.urun||"").split("\n")[0])+"\n"+D.map(function(k){return k.ad+": "+[k.kg>0?fmt(k.kg)+" kg":"",k.paket>0?k.paket+" paket":""].filter(Boolean).join(" · ")}).join("\n");
    return o}
  function kkYap(K){var o={};K.forEach(function(k){if(!(k.kg>0||k.paket>0))return;var m=/^(\d+)/.exec(k.ad),i=m?+m[1]-1:0,x=o[i]||{kg:0,paket:0};o[i]={kg:r3(x.kg+k.kg),paket:x.paket+k.paket}});return o}
  /* u kaydından A (kalem sırasıyla {kg,paket}) kadarını AYIRIP yeni «hazir» kayıt yapar; up'a yazar, yeni anahtarı döner */
  async function bol(up,u,A,not){
    var K=kalemler(u),kal=K.map(function(k,i){var a=A[i]||{};return{ad:k.ad,kg:r3(k.kg-(+a.kg||0)),paket:k.paket-(+a.paket||0)}}),ayr=K.map(function(k,i){var a=A[i]||{};return{ad:k.ad,kg:r3(a.kg),paket:+a.paket||0}});
    if(kal.concat(ayr).some(function(k){return k.kg<0||k.paket<0}))throw new Error("Kayıttaki miktardan fazla yazılamaz.");
    var key=db.ref("urunler").push().key,Y=Object.assign({},u),M1=miktarAlan(u,kal),M2=miktarAlan(u,ayr),b="urunler/"+u.id+"/";
    ["id","irsaliye","irsEkler","irsTur","irsNot","irsaliyeCeken","irsaliyeTarihi","teslimEden","arac","sevkSorumlu","sevkSorumluUid","rotaSira","sevkT","geri","farkKg","farkNot","duzenleyen"].forEach(function(k){delete Y[k]});
    var sade=function(x){return typeof x==="string"?x.split("#")[0]:x};if(Y.foto)Y.foto=sade(Y.foto);if(Y.fotolar)Y.fotolar=(Array.isArray(Y.fotolar)?Y.fotolar:Object.values(Y.fotolar)).filter(Boolean).map(sade);
    Object.assign(Y,M2,{durum:"hazir",tarih:bugun(),ekleyen:ad(),ekleyenUid:user.uid,eklenmeTarihi:TS(),not:[not,u.not].filter(Boolean).join(" · ").slice(0,300)});
    Object.keys(M1).forEach(function(k){up[b+k]=M1[k]});if(u.farkKg!=null)up[b+"farkKg"]=null;
    if(u.isEmriId&&!u.iptalStok&&!u.iade){
      var s=await db.ref("isEmirleri/"+u.isEmriId).once("value"),e=s.val();
      if(e){var is="isEmirleri/"+u.isEmriId+"/",dk=e.log&&e.log.depo&&e.log.depo.kalem;
        if(e.teslimK||dk){up[b+"kismi"]=true;up[b+"kismiK"]=kkYap(kal);Y.kismi=true;Y.kismiK=kkYap(ayr);
          if(!e.teslimK){var tk={};(Array.isArray(dk)?dk:Object.values(dk)).forEach(function(k,i){if(k&&(+k.kg>0||+k.paket>0))tk[i]={kg:r3(k.kg),paket:+k.paket||0}});up[is+"teslimK"]=tk}}
        up[is+"aktarKeys/"+key]=(e.aktarKeys||{})[u.id]||"kismi"}}
    if(isAdmin()){var f=(fyat.sevk||{})[u.id];if(f&&f.esas!=="toplam")up["fiyatlar/sevk/"+key]=f}
    up["urunler/"+key]=Y;return key}
  window.urunBol=bol;
  function satirHtml(u,deg,ek){return kalemler(u).map(function(k,i){return'<div style="border:1.5px solid #e2e8f0;border-radius:8px;padding:8px;margin-bottom:6px"><b style="font-size:15px">'+esc(k.ad||u.urunAd||String(u.urun||"Ürün").split("\n")[0])+'</b> <span class="mut" style="font-size:13px">'+(ek||"kayıtta")+' '+esc(fmt(k.kg))+' kg · '+esc(fmt(k.paket))+' paket</span><div class="grid" style="margin-top:4px"><input data-bi="'+i+'" data-f="kg" type="number" inputmode="decimal" min="0" step="any" placeholder="Kg" value="'+(deg?k.kg:"")+'"><input data-bi="'+i+'" data-f="paket" type="number" inputmode="numeric" min="0" step="1" placeholder="Paket / koli" value="'+(deg?k.paket:"")+'"></div></div>'}).join("")}
  function satirOku(kok){var o=[];kok.querySelectorAll("[data-bi]").forEach(function(x){var i=+x.dataset.bi;o[i]=o[i]||{};o[i][x.dataset.f]=x.dataset.f==="kg"?r3(parseFloat(String(x.value).replace(",","."))||0):parseInt(x.value)||0});return o}
  var top=function(A,f){return r3(A.reduce(function(a,x){return a+(+x[f]||0)},0))};

  /* ---------- ✂️ araca sığan kısım (dArac penceresi) ---------- */
  window.bolCiz=function(u){var w=$("aracBol");if(!w){w=document.createElement("div");w.id="aracBol";$("aracE").insertAdjacentElement("beforebegin",w)}
    w.innerHTML=(+u.kg>0||+u.paket>0)?'<label class="chip" style="margin-top:10px"><input type="checkbox" id="bolC">✂️ Hepsi gitmiyor, bir kısmı yüklenecek</label><div id="bolR" class="hide" style="margin-top:8px"><div class="mut" style="font-size:13px;margin-bottom:6px">Araca <b>yüklenecek</b> miktarı yazın; kalanı Hazır ürünler\'de kalır.</div>'+satirHtml(u,true,"toplam")+'</div>':"";
    var c=$("bolC");if(c)c.onchange=function(){$("bolR").classList.toggle("hide",!c.checked)}};
  /* dönen: null = hepsi gidiyor; dizi = Hazır'da KALACAK miktarlar */
  window.bolOku=function(u){var c=$("bolC");if(!c||!c.checked)return null;var Y=satirOku($("bolR")),K=kalemler(u);
    if(Y.some(function(y,i){return y.kg<0||y.paket<0||y.kg>K[i].kg+0.0005||y.paket>K[i].paket}))throw new Error("Kayıttaki miktardan fazla yazılamaz.");
    if(!Y.some(function(y){return y.kg>0||y.paket>0}))throw new Error("Yüklenecek miktarı yazın.");
    var A=K.map(function(k,i){return{kg:r3(k.kg-Y[i].kg),paket:k.paket-Y[i].paket}});return A.some(function(a){return a.kg>0||a.paket>0})?A:null};

  /* ---------- ↩️ eksik teslim / teslim edilemedi ---------- */
  var NEDEN=["Müşteri yerinde yoktu","Müşteri fazla / istemedi","Hasarlı veya hatalı mal","Yanlış ürün yüklenmiş","Ödeme yapmadı","Diğer"];
  window.geriAc=function(u){var d=document.createElement("dialog");d.id="dGeri";d.style.cssText="width:94vw;max-width:460px;max-height:92vh;overflow:auto;margin:auto";
    d.innerHTML='<h3 style="margin-bottom:4px">↩️ Mal geri geldi</h3><div class="note" style="margin-bottom:8px"><b>'+esc(u.musteri||"-")+'</b> · '+esc(fmt(u.kg))+' kg</div>'
      +'<label for="ggN">Neden?</label><select id="ggN">'+NEDEN.map(function(x,q){return'<option value="'+esc(x)+'">'+["🚪","🙅","💥","🔀","💰","❓"][q]+" "+esc(x)+'</option>'}).join("")+'</select><input id="ggT" maxlength="80" placeholder="Açıklama (isteğe bağlı)" style="margin-top:6px">'
      +'<button type="button" class="btn b5" data-tam style="margin:10px 0 6px;padding:14px;font-size:17px;width:100%">❌ Hiç teslim edilemedi (hepsi geri)</button>'
      +'<div style="font-weight:800;margin:8px 0 6px">ya da yalnız bir kısmı geri geldiyse:</div>'+satirHtml(u,false,"yüklü")+'<div class="err" data-e></div><div style="display:flex;gap:8px;margin-top:8px"><button type="button" class="btn b6" data-x>Vazgeç</button><button type="button" class="btn b3" data-ok>📸 Kalanı teslim ettim → fotoğraf</button></div>';
    var h=function(m){d.querySelector("[data-e]").textContent=m},neden=function(){return($("ggN").value+($("ggT").value.trim()?": "+$("ggT").value.trim():"")).slice(0,120)};
    d.querySelector("[data-x]").onclick=function(){d.close()};d.addEventListener("close",function(){d.remove()});
    d.querySelector("[data-tam]").onclick=async function(){var bt=this;if(!await sor({v:sorResim("",[["↩️",u.musteri||"-",fmt(u.kg)+" kg","du"]]),b:"Malın HEPSİ geri mi geldi?",a:"Ofise haber gider.",kr:1}))return;bt.disabled=true;
      try{await db.ref("urunler/"+u.id+"/geri").set({kg:+u.kg||0,paket:+u.paket||0,neden:neden(),kim:ad().slice(0,100),zaman:TS(),tam:true});haber(u,"❌ Teslim edilemedi: ",neden());d.close();toast("Kaydedildi — ofise haber verildi")}catch(er){h(errText(er));this.disabled=false}};
    d.querySelector("[data-ok]").onclick=function(){var A=satirOku(d),K=kalemler(u);
      if(A.some(function(a,i){return a.kg<0||a.paket<0||a.kg>K[i].kg+0.0005||a.paket>K[i].paket}))return h("Yüklü miktardan fazla yazılamaz.");
      if(!A.some(function(a){return a.kg>0||a.paket>0}))return h("Geri gelen kg ya da paketi yazın.");
      if(A.every(function(a,i){return K[i].kg>0?a.kg>=K[i].kg-0.0005:a.paket>=K[i].paket}))return h("Hepsi geri geldiyse kırmızı düğmeye basın.");
      sevkTur={tur:"irsaliye",not:"",geri:{kg:top(A,"kg"),paket:top(A,"paket"),k:A,neden:neden(),kim:ad().slice(0,100),zaman:TS()}};d.close();irsaliyeAc(u)};
    document.body.appendChild(d);d.dataset.tsk=u.id;d.showModal()};
  function haber(u,b,m){if(window.bil)bil(["yon","u_"+(u.ekleyenUid||"")],{t:"sevk",ik:"↩️",b:b+(u.musteri||"-"),m:m,git:"sev:"+u.durum})}
  window.geriHaber=function(u,g){haber(u,"↩️ Mal geri geldi: ",fmt(g.kg)+" kg · "+g.neden)};
  window.geriRozet=function(u){var g=u.geri;if(!g||u.durum==="hazir")return"";
    return'<div class="note" style="background:#fef2f2;border-color:#e71d36;color:#991b1b;margin-top:8px"><b>'+(g.tam?"❌ TESLİM EDİLEMEDİ":"↩️ "+esc(fmt(g.kg))+" kg"+(+g.paket>0?" · "+esc(fmt(g.paket))+" paket":"")+" GERİ GELDİ")+'</b> — '+esc(g.neden||"")+'<br><small>'+esc(g.kim||"")+'</small>'
      +(!g.tam&&u.durum==="sevk_edildi"&&sevForm()?'<button type="button" class="btn b3" style="width:100%;margin:8px 0 0" data-a="gerial" data-id="'+esc(u.id)+'">📥 Geri geleni depoya al (Hazır ürünler)</button>':g.tam&&sevForm()?'<br>Yeniden gönderilecekse «Araç / sorumlu değiştir», gönderilmeyecekse «Sevki iptal et».':"")+'</div>'};
  window.geriDepoya=async function(u){var s=await db.ref("urunler/"+u.id).once("value");if(!s.exists())throw new Error("Kayıt bulunamadı.");u=Object.assign({id:u.id},s.val());var g=u.geri;if(!g||g.tam)throw new Error("Geri gelen mal kaydı yok (başkası almış olabilir).");
    var A=Array.isArray(g.k)?g.k:Object.values(g.k||{}),up={};if(!A.length)A=[{kg:g.kg,paket:g.paket}];await bol(up,u,A,"↩️ GERİ GELDİ: "+(g.neden||""));up["urunler/"+u.id+"/geri"]=null;
    up["urunler/"+u.id+"/irsNot"]=(fmt(g.kg)+" kg geri geldi: "+(g.neden||"")).slice(0,190);await db.ref().update(up);toast("✓ "+fmt(g.kg)+" kg Hazır ürünler'e geri alındı")};

  /* ---------- ↩ yanlış bastım ---------- */
  var son=null,SURE=6e5;
  window.ileriNot=function(e,kimden,kime){son={id:e.id,no:e.no,kimden:kimden,kime:kime,t:Date.now()};setTimeout(function(){if(typeof isListele==="function")isListele()},SURE+500)};
  window.yanlisBar=function(){if(!son||Date.now()-son.t>SURE||document.body.classList.contains("gaV"))return"";var e=isBulId(son.id); /* v271: alttaki «↩ Geri al» çubuğu açıkken ikinci düğme gösterilmez */if(!e||e.asama!==son.kime||e.aktarildi)return"";
    return'<div class="note" style="display:flex;align-items:center;gap:8px;margin:0 0 8px;background:#f0fdf4;border-color:#16a34a;color:#166534"><span style="flex:1"><b>✓ '+esc(son.no)+'</b> → '+esc(ASL[son.kime]||son.kime)+'</span><button type="button" class="btn b6 sm" style="width:auto;margin:0" data-a="yanlis" data-id="'+esc(son.id)+'">↩ Yanlış bastım</button></div>'};
  window.yanlisGeri=async function(e){if(!son||son.id!==e.id)return;if(!await sorAsama(e,e.asama,son.kimden,{geri:1})||!sorSon(e)||!son)return;
    var up={};up["isEmirleri/"+e.id+"/asama"]=son.kimden;if(window.MK)MK.surdur(up,e,son.kimden);hrkEk(up,e.id,{tur:"geri",kimden:e.asama,kime:son.kimden});await db.ref().update(up);toast("↩ "+e.no+" geri alındı");son=null};

  /* ---------- 📋 stok sayımı ---------- */
  var say={gun:"",ids:{}};
  function sayDur(b){var K=sKalem.filter(function(k){return(sBolum(k)||"ofis")===b});return{n:K.filter(function(k){return say.ids[k.id]}).length,top:K.length}}
  function sayBitir(b){return db.ref("stokSayim/"+b).set({kim:ad().slice(0,100),uid:user.uid,z:TS(),n:sayDur(b).n})}
  function bitCiz(sb){var e=$("syB");if(!e)return;var L=Object.keys(sb||{}).filter(function(b){var x=sayDur(b);return b!=="ofis"&&x.n<x.top});
    e.innerHTML=L.map(function(b){var x=sayDur(b);return'<div class="srt sari" style="margin:8px 0 0"><div><b>'+esc(SBOLUM[b])+': '+x.n+' / '+x.top+' kalem yazıldı</b><br>Kalanların miktarı değişmediyse sayımı bitirin.</div><button type="button" class="btn b3 sm" data-syb="'+b+'">✓ Sayım bitti</button></div>'}).join("");
    e.querySelectorAll("[data-syb]").forEach(function(t){t.onclick=async function(){t.disabled=true;try{await sayBitir(t.dataset.syb);t.closest(".srt").remove();toast("✓ "+SBOLUM[t.dataset.syb]+" sayımı tamamlandı")}catch(er){t.disabled=false;toast(errText(er))}}})}
  function sayimAc(){var bg=new Date().toDateString()+(user&&user.uid);if(say.gun!==bg)say={gun:bg,ids:{}};var d=$("dSay");if(!d){d=document.createElement("dialog");d.id="dSay";d.style.cssText="width:min(720px,98vw);max-width:98vw;max-height:94vh;overflow:auto;margin:auto";document.body.appendChild(d)}
    var tam=stokTam(),bl=!tam&&stokBolum(),SK=function(){return isAdmin()?sKalem:sKalem.filter(function(k){return sBolum(k)!=="yon"})},K0=function(k){return(k.kategori||"").trim()||"Kategorisiz"},yn=isAdmin()?sKalem.filter(function(k){return sBolum(k)==="yon"}).length:0,grp=function(g){return[...new Set(SK().filter(function(k){return bl||sGrup(k)===g}).map(K0))].sort(function(a,b){return a.localeCompare(b,"tr")})},
      op=function(L){return L.map(function(c){return'<option value="'+esc(c)+'">'+esc(c)+'</option>'}).join("")};
    if(!SK().length)return toast("Sayılacak stok kalemi yok.");
    /* v308 (sahip, 31.12.2026): yönetici BÜTÜN stokları sayabilir; hammadde en üstte ve hazır seçili (cuma görevi yalnız o), ötekiler düğmelerle */
    var yS=function(v,k){return v==="*"||(v==="#satis"?sGrup(k)==="satis":sBolum(k)===v.slice(1))},yG=isAdmin()?[["#yon","🧪","Hammadde (granül)"],["*","📦","Bütün stoklar"],["#ekstruder","🎨","Ekstruder: boya"],["#baski","🖨️","Matbaa: mürekkep, vernik, alkol"],["#kesim","✂️","Kesim: koli, masura, palet"],["#sevk","🚚","Sevkiyat: streç, boş koli"],["#satis","🛒","Satış ürünleri"]].map(function(g){return g.concat(sKalem.filter(function(k){return yS(g[0],k)}).length)}).filter(function(g){return g[3]}):[];
    d.innerHTML='<h3 style="margin-bottom:4px">📋 Stok sayımı'+(bl?" — "+esc(SBOLUM[bl]):"")+'</h3><p class="mut" style="font-size:14px;margin-bottom:8px">Saydığınız miktarı yazın ya da + ya basın. Boş bıraktığınız değişmez.'+(window.stokFoto&&SK().some(stokFoto)?" Resme dokununca büyür.":"")+(tam?" «Kritik» yazarsanız altına düşünce uyarır.":"")+'</p>'+(yG.length?'<div class="syY">'+yG.map(function(g){return'<button type="button" data-syg="'+g[0]+'"'+(g[0]==="#yon"?' class="ana"':'')+'><i>'+g[1]+'</i><span>'+g[2]+(g[0]==="#yon"?'<small>her cuma siz sayarsınız · '+g[3]+' kalem</small>':'<small>'+g[3]+' kalem</small>')+'</span></button>'}).join("")+'</div>':"")+'<select id="syK">'+(bl?'<option value="*">Bölümümün hepsi ('+sKalem.length+' kalem)</option>'+op(grp()):(isAdmin()?yG.map(function(g){return'<option value="'+g[0]+'">'+g[1]+' '+g[2]+' ('+g[3]+' kalem)</option>'}).join(""):"")+'<optgroup label="SARF MALZEME">'+op(grp("sarf"))+'</optgroup><optgroup label="SATIŞ ÜRÜNLERİ">'+op(grp("satis"))+'</optgroup>')+'</select><div id="syL" style="margin-top:8px"></div><div class="syAlt"><div class="err" id="syE"></div><div id="syB"></div><div style="display:flex;gap:8px;margin-top:8px"><button type="button" class="btn b6" id="syX">Kapat</button><button type="button" class="btn b3" id="syO">💾 Kaydet</button></div></div>';
    /* v243: yazılanlar bu cihazda saklanır (gün sonuna kadar): bölüm değişse, pencere ya da program kapansa da durur; «Kaydet» HEPSİNİ kaydeder */
    var TK="say-"+new Date().toDateString(),TV=window.taslakOku&&taslakOku(TK)||{},tk=function(x){return x.dataset.sk+"|"+x.dataset.u+"|"+x.dataset.f},
      TB=window.taslakOku&&taslakOku(TK+"-b")||{},simdi=function(k){var s=k.split("|"),x=sKalem.find(function(y){return y.id===s[0]});return x?+norm(x).mik[s[1]]||0:null},
      tyaz=function(){if(window.taslakYaz){Object.keys(TB).forEach(function(k){if(!(k in TV))delete TB[k]});taslakYaz(TK,TV);taslakYaz(TK+"-b",TB)}var n={};Object.keys(TV).forEach(function(k){n[k.split("|")[0]]=1});d.querySelectorAll("[data-sys]").forEach(function(x){x.classList.toggle("ok",!!n[x.dataset.sys])});n=Object.keys(n).length;$("syO").textContent="💾 Kaydet"+(n?" ("+n+(bl?" / "+SK().length:"")+")":"")};
    Object.keys(TV).forEach(function(k){if(!SK().some(function(x){return x.id===k.split("|")[0]}))delete TV[k]});
    Object.keys(TV).forEach(function(k){var s=k.split("|"),x=sKalem.find(function(y){return y.id===s[0]});if(x&&!(s[1] in norm(x).mik)){delete TV[k];delete TB[k]}}); /* v254: birimi değişen kalemin (kg → adet) eski yazısı atılır */
    /* v245: sayım yazılıp kaydedilmeden durduysa ve o arada o malzemeye giriş/çıkış yapıldıysa eski sayı yanlış olur → çıkarılır, yeniden sayılması istenir (TB = yazıldığı andaki stok) */
    var eskiS=[];Object.keys(TV).forEach(function(k){if(/\|m$/.test(k)&&TB[k]!=null&&TB[k]!==simdi(k)){var x=sKalem.find(function(y){return y.id===k.split("|")[0]});delete TV[k];if(eskiS.indexOf(x.ad)<0)eskiS.push(x.ad)}});
    if(eskiS.length)$("syE").textContent="⚠️ Siz yazdıktan sonra stoğu değişen "+eskiS.length+" kalem çıkarıldı, yeniden sayın: "+eskiS.slice(0,6).join(", ")+(eskiS.length>6?"…":"");
    /* v254: telefon için — «1 adet = 25 kg» kalemlerde yazılan adedin kg'si */
    var kgYaz=function(x){var s=x.closest(".syS"),g=s&&s.querySelector(".syG");if(g&&x.dataset.u===g.dataset.gu&&x.dataset.f==="m"){var v=parseFloat(x.value);g.textContent=v>0?"= "+fmt(Math.round(v*g.dataset.g*100)/100)+" "+g.dataset.gb:""}};
    $("syL").onclick=function(e){var b=e.target.closest("[data-syd]");if(b){var x=b.parentNode.querySelector('[data-f="m"]'),v=parseFloat(x.value);x.value=v>=0?Math.max(0,r3(v+ +b.dataset.syd)):b.dataset.syd>0?1:0;try{navigator.vibrate&&navigator.vibrate(12)}catch(er){}x.dispatchEvent(new Event("input",{bubbles:true}));return}
      if(e.target.classList.contains("syI")&&window.fvAc)fvAc(e.target.src)};
    $("syL").onkeydown=function(e){if(e.key!=="Enter"||!e.target.dataset.sk)return;e.preventDefault();var L=[].slice.call(d.querySelectorAll('[data-f="'+e.target.dataset.f+'"]')),y=L[L.indexOf(e.target)+1];if(y){y.focus();y.scrollIntoView({block:"center"})}else e.target.blur()};
    $("syL").addEventListener("focusin",function(e){if(e.target.dataset.sk&&e.target.value)try{e.target.select()}catch(er){}});
    $("syL").oninput=function(e){var x=e.target;if(!x.dataset||!x.dataset.sk)return;kgYaz(x);if(x.value==="")delete TV[tk(x)];else{TV[tk(x)]=x.value;if(x.dataset.f==="m")TB[tk(x)]=simdi(tk(x))}tyaz()};
    var ek=function(k,u){return birEk(k,u[0])};
    var ciz=function(){var son="",v=$("syK").value;d.querySelectorAll("[data-syg]").forEach(function(b){b.classList.toggle("on",b.dataset.syg===v)});$("syL").innerHTML=SK().filter(function(k){return v==="*"||v[0]==="#"?yS(v,k):K0(k)===v}).sort(function(a,b){return(yG.length?(sBolum(b)==="yon")-(sBolum(a)==="yon"):0)||K0(a).localeCompare(K0(b),"tr")||kSirala(a,b)}).map(function(k,i,A){var n=norm(k),h=(v==="*"||v[0]==="#")&&K0(k)!==son?'<div style="background:#eff6ff;color:#1e3a8a;font-weight:800;padding:6px 8px;border-radius:8px;margin-top:8px">'+esc(K0(k))+'</div>':"";h+=renkBas(k,A[i-1]);son=K0(k);
      return h+'<div class="syS" data-sys="'+esc(k.id)+'">'+stokResim(k)+'<div><b data-ham>'+esc(k.ad)+'</b>'+([k.kalite,!(+k.adKg>0||+k.koAd>0)&&k.ebat].filter(Boolean).length?' <small class="mut" data-ham>'+esc([k.kalite,!(+k.adKg>0||+k.koAd>0)&&k.ebat].filter(Boolean).join(" · "))+'</small>':'')+UN.filter(function(u){return u[0] in n.mik}).map(function(u){var st=u[0]!=="kg"&&u[0]!=="metre",dg=function(n,t,a){return st?'<button type="button" class="syD" data-syd="'+n+'" aria-label="'+a+'">'+t+'</button>':""},gir=' data-sk="'+esc(k.id)+'" data-u="'+u[0]+'" type="number" inputmode="decimal" enterkeyhint="next" min="0" step="any"';
        return'<div class="syU'+(st?" st":"")+(tam?" kr":"")+'"><span>'+esc(u[1])+(ek(k,u)?' <small class="mut">· '+esc(u[0]==="koli"?"içi "+fmt(k.koAd)+" "+(k.koBr||"adet"):k.ebat||fmt(k.adKg)+" kg")+'</small>':"")+'</span>'+dg(-1,"−","Azalt")+'<input'+gir+' data-f="m" placeholder="şu an '+esc(fmt(n.mik[u[0]]))+'">'+dg(1,"+","Artır")+(tam?'<input'+gir+' data-f="n" class="syN" placeholder="kritik '+(+n.min[u[0]]>0?esc(fmt(n.min[u[0]])):"-")+'">':"")+'</div>'+(ek(k,u)?'<div class="syG" data-gu="'+u[0]+'" data-g="'+ek(k,u).c+'" data-gb="'+esc(ek(k,u).b)+'"></div>':"")}).join("")+'</div></div>'}).join("");d.querySelectorAll("[data-sk]").forEach(function(x){var y=TV[tk(x)];if(y!=null){x.value=y;kgYaz(x)}});tyaz()};
    var dolu=function(){return Object.keys(TV).length>0};ciz();
    $("syK").onchange=ciz;d.querySelectorAll("[data-syg]").forEach(function(b){b.onclick=function(){$("syK").value=b.dataset.syg;ciz()}});
    $("syX").onclick=function(){if(dolu()){if(!window.taslakYaz&&!confirm("Kaydedilmemiş sayım var. Kapatılsın mı?"))return;if(window.taslakYaz)toast("📝 Yazdıklarınız duruyor (kaydedilmedi). Sayımı yeniden açınca devam edersiniz.")}d.close()};
    $("syO").onclick=async function(){var bt=this,G={},h=0;[].forEach.call(d.querySelectorAll("[data-sk]"),function(x){if(x.value!=="")TV[tk(x)]=x.value});Object.keys(TV).forEach(function(k){var s=k.split("|"),v=parseFloat(TV[k]);if(!(v>=0)){h=1;return}var kl=sKalem.find(function(x){return x.id===s[0]});if(kl&&!(s[1] in norm(kl).mik))return; /* v274: birimi değişmiş kalemin eski taslağı yazılmaz */var g=G[s[0]]=G[s[0]]||{m:{},n:{}};g[s[2]][s[1]]=r3(v)});
      if(h)return void($("syE").textContent="Miktarlar 0 veya daha büyük olmalı.");var ids=Object.keys(G);if(!ids.length)return void($("syE").textContent="Önce miktar yazın.");
      bt.disabled=true;$("syE").textContent="";var n=0,hata=[],azl=[],sb={};
      for(var i=0;i<ids.length;i++){var id=ids[i],k=sKalem.find(function(x){return x.id===id}),g=G[id];if(!k)continue;
        try{var up={},b="stokKalem/"+id+"/";
          if(Object.keys(g.m).length){var esk=null,taban=norm(k).mik,r=await db.ref(b+"mik").transaction(function(c){esk=Object.assign({},c||taban);return Object.assign({},esk,g.m)});if(!r.committed)throw new Error("yazılamadı");
            var art={},az={};Object.keys(g.m).forEach(function(u){var f=r3(g.m[u]-(+(esk||{})[u]||0));if(f>0)art[u]=f;else if(f<0)az[u]=-f});
            var H=function(tip,mik){return db.ref("stokHareket").push().set({kalemId:id,ad:k.ad||"",tip:tip,mik:mik,kalan:r.snapshot.val(),not:"📋 Sayım",kullanici:ad(),uid:user.uid,zaman:TS()})};
            sb[sBolum(k)||"ofis"]=1;say.ids[id]=1;
            var k2=Object.assign({},k,{mik:r.snapshot.val(),min:norm(k).min,hk:true}),d1=dur(k2);if((d1==="lo"||d1==="no")&&d1!==dur(k))azl.push("• "+(k.ad||"-")+": "+mevTxt(k2)+(d1==="no"?" (TÜKENDİ)":""));
            if(Object.keys(art).length)await H("giris",art);if(Object.keys(az).length)await H("cikis",az);if(!k.hk)up[b+"hk"]=true}
          Object.keys(g.n).forEach(function(u){up[b+"min/"+u]=g.n[u]>0?g.n[u]:null});if(Object.keys(up).length)await db.ref().update(up);n++;Object.keys(TV).forEach(function(y){if(y.split("|")[0]===id)delete TV[y]});if(window.taslakYaz)taslakYaz(TK,TV)}
        catch(er){hata.push(k.ad+": "+errText(er))}}
      /* v220: bölümün son sayımı + azalan/tükenen çıktıysa ofise tek bildirim */
      /* v222: bölümün bütün kalemleri yazıldıysa sayım bitti; eksik varsa «kalanlar değişmedi mi?» sorulur (yarım sayım «yapıldı» görünmesin) */
      try{for(var q in sb){var D1=sayDur(q);if(D1.n>=D1.top||q==="ofis")await sayBitir(q)}}catch(er){}
      if(azl.length&&window.bil)bil(["stok","yon"],{t:"stok",ik:"⚠️",b:"⚠️ Sayımda "+azl.length+" kalem azaldı / tükendi",m:azl.slice(0,8).join("\n"),git:"stok"});
      bt.disabled=false;setTimeout(ciz,200);bitCiz(sb);toast("✓ "+n+" kalem sayıldı");if(hata.length)$("syE").textContent="Kaydedilemeyen: "+hata.join(" · ")};
    d.showModal()}
  window.sayimAc=sayimAc;var sb=$("sSay");if(sb)sb.onclick=sayimAc;
})();
