/* teslim.js — v199: teslim ve istisna durumları
   🤝 Elden teslim (kısmi teslim, eksik/fazla farkı, teslim alan bilgisi + fotoğraf, numune / hediye / iç kullanım, toplu elden teslim)
   ❌ Müşteri vazgeçti / iptal (üretilen mal stoğa)   ↩️ İade (Dosyalar'dan depoya geri)
   🏭 Fason (dışarıda baskı/kesim)   💰 Ödeme bekleyen iş   ✏️ Yanlış depo girişini düzeltme   ⏳ Depoda bekleyen mal uyarısı
   Kancalar: app.js isKart/isKisa (tRozet, tBtn), isAksiyon (tAks), isListele (tBar), dDetay (tDetay), izToplu (eldenToplu), dosya düğmesi (iadeAl). */
(function(){
"use strict";
var r3=function(x){return Math.round((+x||0)*1000)/1000};
var gunFark=function(ts){return ts?Math.max(0,Math.floor((Date.now()-ts)/864e5)):null};
var sipKg=function(e){return r3(icols(e).reduce(function(a,c){return a+(+c.kg||0)},0))};
var teslimKg=function(e){return r3(Object.values(e.teslimK||{}).reduce(function(a,x){return a+(+(x&&x.kg)||0)},0))};
var odemeBekle=function(e){return !!(e&&e.odeme&&e.odeme.bekle)};window.odemeBekle=odemeBekle; /* toplu.js de kullanır */
var odemeYetki=function(){return isAdmin()||modGor("rap")||(modGor("sevk")&&(modGor("is")||modGor("uretim")))}; /* kural: isHareket yazabilen + odeme alanına yazabilen */
var kalemEt=function(x){return [x.i+1,x.c&&x.c.en,x.c&&x.c.boy].filter(function(v){return v!==undefined&&v!==null&&String(v).trim()!==""}).join(" - ")};

/* ------------------------------------------------------------------ ortak küçük form penceresi */
function tForm(o){return new Promise(function(res){
  var d=document.createElement("dialog");d.style.cssText="width:92vw;max-width:440px;max-height:92vh;overflow:auto;border:0;border-radius:14px;padding:14px;margin:auto;inset:0";
  var A=o.alan.filter(Boolean),dl="";
  d.innerHTML='<h3 style="margin:0 0 6px;font-size:19px">'+esc(o.t)+'</h3>'+(o.oz?'<div class="note" style="margin-bottom:8px">'+o.oz+'</div>':'')+A.map(function(a){
    if(a.tip==="check")return '<label style="display:flex;gap:8px;align-items:flex-start;margin:8px 0;font-size:15px"><input type="checkbox" data-k="'+a.k+'" '+(a.val?"checked":"")+' style="width:auto;margin-top:3px"><span>'+esc(a.l)+'</span></label>';
    if(a.tip==="select")return '<label class="s">'+esc(a.l)+'</label><select data-k="'+a.k+'">'+a.opts.map(function(x){return '<option>'+esc(x)+'</option>'}).join("")+'</select>';
    if(a.opts&&a.opts.length){dl+='<datalist id="tfl_'+a.k+'">'+a.opts.map(function(x){return '<option value="'+esc(x)+'">'}).join("")+'</datalist>'}
    return '<label class="s">'+esc(a.l)+'</label><input data-k="'+a.k+'" type="'+(a.tip||"text")+'"'+(a.tip==="number"?' inputmode="decimal" step="any" min="0"':'')+' maxlength="'+(a.max||80)+'" placeholder="'+esc(a.ph||"")+'" value="'+esc(a.val==null?"":String(a.val))+'"'+(a.opts&&a.opts.length?' list="tfl_'+a.k+'"':'')+'>'}).join("")
    +dl+'<div class="err" data-e style="margin-top:6px"></div><div style="display:flex;gap:8px;margin-top:8px"><button type="button" class="btn b6" data-x>Vazgeç</button><button type="button" class="btn b3" data-ok>'+esc(o.ok||"Tamam")+'</button></div>';
  var bit=false,son=function(v){if(bit)return;bit=true;try{d.close()}catch(e){}d.remove();res(v)};
  d.querySelector("[data-x]").onclick=function(){son(null)};d.oncancel=function(){son(null)};
  d.querySelector("[data-ok]").onclick=function(){
    var V={},hata="";
    A.forEach(function(a){var el=d.querySelector('[data-k="'+a.k+'"]');if(!el)return;
      if(a.tip==="check"){V[a.k]=el.checked;return}
      var t=String(el.value||"").trim();
      if(a.tip==="number"){var n=parseFloat(t.replace(",","."));if(t&&!(n>=0)){hata=a.l+": geçerli bir sayı yazın.";return}V[a.k]=t?n:null;if(a.req&&!(n>0))hata=hata||a.l+" yazın.";if(a.maxN!=null&&n>a.maxN)hata=hata||a.l+" en çok "+fmt(a.maxN)+" olabilir."}
      else{V[a.k]=t;if(a.req&&!t)hata=hata||a.l+" yazın."}});
    if(hata){d.querySelector("[data-e]").textContent=hata;return}son(V)};
  document.body.appendChild(d);d.showModal()})}

/* ------------------------------------------------------------------ 🤝 ELDEN TESLİM */
var eldenE=null,eldenP=null,eldenT=null,eldenFoto="";
function dosyaOku(f){return new Promise(function(ok){var r=new FileReader();r.onload=function(){ok(String(r.result||""))};r.onerror=function(){ok("")};r.readAsDataURL(f)})}
async function fotoHazir(f){var u=await dosyaOku(f);if(!u)return"";var k=await kucult(u,1100);if(k&&k.length>280000)k=await kucult(u,800);return k&&k.length<290000&&safeImg(k)?k:""}
function elSay(){ /* pencerede girilen teslim miktarlarını okur */
  var rows=[],bos=false;
  (eldenP||[]).forEach(function(x,j){
    var kg=parseFloat(String($("elRows").querySelector('[data-j="'+j+'"][data-f="kg"]').value).replace(",","."))||0,pk=parseInt($("elRows").querySelector('[data-j="'+j+'"][data-f="paket"]').value)||0;
    rows.push({i:x.i,kg:r3(kg),paket:pk,c:x.c,ust:x})});
  return rows}
function elHesap(){
  if(eldenT||!eldenE)return;
  var e=eldenE,P=eldenP,R=elSay(),hata="";
  var tkg=r3(R.reduce(function(a,x){return a+x.kg},0)),kalan=0,tam=true;
  R.forEach(function(x){var u=x.ust;if(x.kg<0||x.paket<0||x.kg>u.kg+0.0005||x.paket>u.paket)hata="Eldeki miktardan fazla yazılamaz.";var rk=r3(u.kg-x.kg);kalan+=Math.max(0,rk);if(u.kg>0?rk>0.0005:x.paket<u.paket)tam=false});
  kalan=r3(kalan);
  var ks=$("elKis");
  if(hata){ks.className="note";ks.style.cssText="background:#fef2f2;border-color:#e71d36;color:#991b1b";ks.textContent="⚠️ "+hata}
  else if(!tam){ks.className="note";ks.style.cssText="background:#fffbeb;border-color:#f59e0b";ks.innerHTML="📦 <b>Kısmi teslim</b>: "+esc(fmt(tkg))+" kg teslim edilir, <b>"+esc(fmt(kalan))+" kg elde kalır</b> (kalanı sonra teslim edebilir ya da sevkiyata verebilirsiniz)."}
  else ks.className="note hide";
  /* eksik / fazla farkı: yalnız son (tam) teslimde */
  var sip=sipKg(e),cum=r3(teslimKg(e)+tkg),fk=tam&&sip>0?r3(cum-sip):0,tol=Math.max(1,sip*0.02);
  $("elFarkW").classList.toggle("hide",!(tam&&sip>0&&Math.abs(fk)>tol));
  if(tam&&sip>0)$("elFarkT").innerHTML="⚖️ Sipariş: <b>"+esc(fmt(sip))+" kg</b> · toplam teslim: <b>"+esc(fmt(cum))+" kg</b> · fark: <b>"+(fk>0?"+":"")+esc(fmt(fk))+" kg</b> ("+(fk>0?"fazla":"eksik")+")"}
var eldenU=null; /* v302: Sevkiyat › HAZIR ÜRÜN kartından teslim edilen kayıt */
function eldenAc(e,P){
  eldenE=e;eldenP=P;eldenT=null;eldenU=null;eldenFoto="";
  var k=urunKaydi(e,P,false),sip=sipKg(e),onc=teslimKg(e);
  $("elT").textContent="🤝 "+e.no+" — elden teslim";
  $("elOz").innerHTML="<b>"+esc(e.musteri||"-")+"</b>"+(e.stok?"<br>"+esc(e.stok):"")+(sip?"<br>Sipariş: "+esc(fmt(sip))+" kg":"")+(onc?" · daha önce teslim: "+esc(fmt(onc))+" kg":"")+"<br>Elde: <b>"+esc(fmt(k.tkg))+" kg · "+esc(fmt(k.tpk))+" paket</b>"+(isAdmin()?"":"<br><span class='mut' style='font-size:13px'>Yönetici onaylayınca Dosyalar'a geçer (şimdilik «Sevk edilenler»de görünür).</span>");
  var od=odemeBekle(e);
  $("elOde").classList.toggle("hide",!(od||(/PEŞİN/i.test(e.fx||"")&&!(e.odeme&&e.odeme.alindi))));
  $("elOde").innerHTML=od?"💰 <b>ÖDEME BEKLİYOR</b>"+(e.odeme.not?" — "+esc(e.odeme.not):"")+"<br>Ödeme gelmeden teslim etmeyin.":"💵 <b>Peşin iş</b> — teslimden önce ödemenin alındığından emin olun.";
  if(!od)$("elOde").style.cssText="background:#fffbeb;border-color:#f59e0b;color:#92400e;margin-bottom:8px";else $("elOde").style.cssText="background:#fef2f2;border-color:#e71d36;color:#991b1b;margin-bottom:8px";
  $("elOdeW").classList.toggle("hide",!od);$("elOdeOk").checked=false;
  $("elRowsW").classList.remove("hide");$("elFotoW").classList.remove("hide");$("elAlanW").classList.remove("hide");
  $("elRows").innerHTML=P.map(function(x,j){return '<div style="border:1.5px solid #e2e8f0;border-radius:8px;padding:8px;margin-bottom:6px"><b style="font-size:15px">'+esc(kalemEt(x))+'</b> <span class="mut" style="font-size:13px">elde '+esc(fmt(x.kg))+' kg · '+esc(fmt(x.paket))+' paket</span><div class="grid" style="margin-top:4px"><input data-j="'+j+'" data-f="kg" type="number" inputmode="decimal" min="0" step="any" value="'+x.kg+'" placeholder="Kg"><input data-j="'+j+'" data-f="paket" type="number" inputmode="numeric" min="0" step="1" value="'+x.paket+'" placeholder="Paket"></div></div>'}).join("");
  $("elTur").selectedIndex=0;$("elFark").selectedIndex=0;$("elKim").value="";$("elTel").value="";$("elPlaka").value="";$("elNot").value="";$("elE").textContent="";$("elOk").disabled=false;$("elFoto").value="";$("elFotoT").textContent="";
  $("elFarkW").classList.add("hide");$("elKis").className="note hide";elHesap();
  $("elOk").textContent="🤝 Teslim edildi → Dosyalar";$("dElden").dataset.tsk=e.id;$("dElden").showModal()}
if(window.taslakEk){taslakEk("dElden",{ad:"elden teslim",sonra:function(){elHesap()}});taslakEk("dKismi",{ad:"kısmi sevk"});taslakEk("dGeri",{ad:"geri gelen mal"})}
window.eldenAc=eldenAc;
window.eldenToplu=function(L){
  if(!topluYap()||!modGor("sevk")){toast("Toplu elden teslim yönetici ve muhasebede.");return}
  var ok=[],at=[];
  L.forEach(function(e){var P=depoKalem(e);if(e.asama==="bitti"&&e.bekleAktar&&!e.aktarildi&&!e.iptal&&!odemeBekle(e)&&P.length&&!P.every(function(x){return x.kg<=0&&x.paket<=0}))ok.push({e:e,P:P});else at.push(e)});
  if(!ok.length){alert("Seçilenlerin hiçbiri toplu elden teslime uygun değil.\n\nUygun iş: kilosu yazılmış, henüz sevkiyata verilmemiş ve ödeme beklemeyen iş.");return}
  eldenT=ok;eldenE=null;eldenP=null;eldenU=null;eldenFoto="";
  var tk=r3(ok.reduce(function(a,x){return a+x.P.reduce(function(b,y){return b+y.kg},0)},0));
  $("elT").textContent="🤝 "+ok.length+" iş — toplu elden teslim";
  $("elOz").innerHTML=ok.map(function(x){return "<b>"+esc(x.e.no)+"</b> · "+esc(x.e.musteri||"-")+" · "+esc(fmt(x.P.reduce(function(b,y){return b+y.kg},0)))+" kg"}).join("<br>")+"<br><b>Toplam: "+esc(fmt(tk))+" kg</b>"+(at.length?"<br><span style='color:#991b1b;font-size:13px'>Atlanan "+at.length+" iş (uygun değil): "+esc(at.map(function(e){return e.no}).join(", "))+"</span>":"")+"<br><span class='mut' style='font-size:13px'>Her işin eldeki TAMAMI teslim edilir; aşağıdaki bilgiler hepsine yazılır.</span>";
  $("elOde").classList.add("hide");$("elOdeW").classList.add("hide");$("elRowsW").classList.add("hide");$("elFotoW").classList.add("hide");$("elFarkW").classList.add("hide");
  $("elTur").selectedIndex=0;$("elKim").value="";$("elTel").value="";$("elPlaka").value="";$("elNot").value="";$("elE").textContent="";$("elOk").disabled=false;
  $("elOk").textContent="🤝 "+ok.length+" işi teslim et"+(isAdmin()?" → Dosyalar":"");$("dElden").dataset.tsk="";$("dElden").showModal()};
$("elNo").onclick=function(){$("dElden").close()};
$("elRows").addEventListener("input",elHesap);
$("elFoto").onchange=async function(){var f=this.files&&this.files[0];eldenFoto="";if(!f){$("elFotoT").textContent="";return}
  $("elFotoT").textContent="Fotoğraf hazırlanıyor…";eldenFoto=await fotoHazir(f);$("elFotoT").textContent=eldenFoto?"✓ Fotoğraf eklendi ("+Math.round(eldenFoto.length/1024)+" KB)":"⚠️ Fotoğraf okunamadı, fotoğrafsız devam edebilirsiniz."};
function elOku(){var op=$("elTur").options[$("elTur").selectedIndex];
  return {tur:$("elTur").value,satis:op&&op.dataset.s||"",kisi:$("elKim").value.trim(),tel:$("elTel").value.trim(),plaka:$("elPlaka").value.trim(),not:$("elNot").value.trim(),farkNot:$("elFark").value}}
/* tek iş emri için kayıt (Dosyalar'a ya da yönetici değilse Sevk edilenler'e) — up: çok yollu güncelleme nesnesi */
function elKayit(up,e,Pd,o,tam,foto){
  var TS=firebase.database.ServerValue.TIMESTAMP,k=urunKaydi(e,Pd,false),rec=k.rec,key=db.ref("urunler").push().key;
  var tk=JSON.parse(JSON.stringify(e.teslimK||{}));
  Pd.forEach(function(x){var t=tk[x.i]||{kg:0,paket:0};tk[x.i]={kg:r3((+t.kg||0)+x.kg),paket:(+t.paket||0)+x.paket}});
  var cum=r3(Object.values(tk).reduce(function(a,x){return a+(+(x&&x.kg)||0)},0));
  Object.assign(rec,{durum:"sevk_edildi",teslimEden:(o.tur+(o.kisi?" — "+o.kisi:"")).slice(0,100),irsaliyeTarihi:TS,irsTur:"diger",irsNot:("Elden teslim"+(o.not?": "+o.not:" (sevkiyatsız)")+(tam?"":" · KISMİ TESLİM")).slice(0,190),teslimTur:"elden",toplamTeslimKg:cum});
  if(o.tel)rec.teslimAlanTel=o.tel.slice(0,20);if(o.plaka)rec.teslimPlaka=o.plaka.slice(0,14);if(o.satis)rec.satisTur=o.satis;
  if(foto)rec.irsaliyeCeken=ad();
  delete rec.farkKg;
  if(!tam)rec.kismi=true;
  else if(rec.siparisKg){var fk=r3(cum-rec.siparisKg);rec.farkKg=fk;if(Math.abs(fk)>Math.max(1,rec.siparisKg*0.02)&&o.farkNot)rec.farkNot=o.farkNot}
  var base="isEmirleri/"+e.id+"/";
  up[base+"teslimK"]=tk;up[base+"aktarKeys/"+key]="elden";
  if(tam){up[base+"aktarildi"]=true;up[base+"aktarTarih"]=TS}
  if(isAdmin()){up["dosyalar/"+key]=Object.assign({},rec,{fotoVar:false,irsVar:!!foto,fotoSayi:0,onayTarihi:TS,onaylayan:ad()});if(foto)up["dosyaFoto/"+key+"/irsaliye"]=foto}
  else up["urunler/"+key]=rec;
  hrkEk(up,e.id,{tur:"elden",kg:k.tkg,paket:k.tpk});
  return {key:key,tkg:k.tkg,tpk:k.tpk}}
$("elOk").onclick=async function(){
  var bt=$("elOk");if(bt.disabled)return;var hata=function(m){$("elE").textContent=m};$("elE").textContent="";
  try{
    var o=elOku();
    if(eldenT){ /* ---- toplu ---- */
      if(!topluYap()||!modGor("sevk")){hata("Toplu elden teslim yönetici ve muhasebede.");return}
      bt.disabled=true;for(var z=0;z<eldenT.length;z++){try{await isTaze(eldenT[z].e)}catch(er){throw new Error((eldenT[z].e.no||"")+": "+er.message)}}
      var up={},n=0,tk=0;
      eldenT.forEach(function(x){var r=elKayit(up,x.e,x.P,o,true,"");n++;tk+=r.tkg});
      await db.ref().update(up);$("dElden").close();if(typeof izSec!=="undefined")izSec.clear();
      toast("✓ "+n+" iş elden teslim edildi ("+fmt(r3(tk))+" kg) — "+(isAdmin()?"Dosyalar'a alındı":"yönetici onayı bekliyor"));eldenT=null;return}
    var e=eldenE,P=eldenP;if(!e||!P)return;
    if(odemeBekle(e)&&!$("elOdeOk").checked){hata("Bu iş ÖDEME BEKLİYOR. Teslim edilecekse kutuyu işaretleyin.");return}
    if(!$("elFarkW").classList.contains("hide")&&!$("elFark").value){hata("Sipariş ile teslim arasındaki farkın nedenini seçin.");return}
    var R=elSay(),Pd=[],tam=true;
    for(var j=0;j<R.length;j++){var x=R[j],u=x.ust;
      if(x.kg<0||x.paket<0||x.kg>u.kg+0.0005||x.paket>u.paket){hata("«"+kalemEt(u)+"»: eldeki miktardan fazla yazılamaz.");return}
      if(x.kg>0||x.paket>0)Pd.push({i:x.i,kg:x.kg,paket:x.paket,c:x.c});
      if(u.kg>0?r3(u.kg-x.kg)>0.0005:x.paket<u.paket)tam=false}
    if(!Pd.length){hata("En az bir kalemde teslim miktarı yazın.");return}
    if(eldenU){bt.disabled=true;await elUrunYaz(eldenU,R.map(function(x){return{kg:r3(x.ust.kg-x.kg),paket:x.ust.paket-x.paket}}),tam,o,eldenFoto,e);$("dElden").close();return}
    bt.disabled=true;await isTaze(e);
    var up2={},r=elKayit(up2,e,Pd,o,tam,eldenFoto);
    await db.ref().update(up2);
    if(eldenFoto&&!isAdmin()){try{await db.ref("urunler/"+r.key+"/irsaliye").set(eldenFoto)}catch(er){toast("Kayıt yapıldı ama fotoğraf eklenemedi: "+errText(er))}}
    $("dElden").close();
    toast((tam?"✓ Elden teslim kaydedildi":"✓ Kısmi teslim kaydedildi, kalan bekliyor")+(isAdmin()?" — Dosyalar'a alındı":" — Sevk edilenler'de yönetici onayı bekliyor"))
  }catch(er){hata(errText(er))}
  finally{bt.disabled=false}};

/* ------------------------------------------------------------------ v302 (sahip, 30.12.2026: «biteni kaldır, kilosu alınınca direkt hazır ürünlere»): 🤝 müşteri malı HAZIR ÜRÜN'den kendisi alır */
window.eldenUrun=async function(u0){
  if(!modGor("sevk")||!sevForm()){toast("Bu işlem için sevkiyat yetkisi gerekir.");return}
  var c=await durBak("urunler/"+u0.id,"hazir"),u=Object.assign({id:u0.id},c||u0),e=u.isEmriId?await taze("isEmirleri/"+u.isEmriId):null,s=u.isFormu||{};
  var E=Object.assign({},s,e||{},{id:u.isEmriId||"",no:u.isEmriNo||"",musteri:u.musteri||"",stok:u.urunAd||s.stok||String(u.urun||"").split("\n")[0]});
  if(!e||!e.aktarildi)E.siparis=[]; /* iş sürüyor: sipariş farkı sorulmaz */
  if(u.kismiK){var tk={};Object.keys(E.teslimK||{}).forEach(function(i){var a=E.teslimK[i]||{},b=u.kismiK[i]||{};tk[i]={kg:Math.max(0,r3((+a.kg||0)-(+b.kg||0))),paket:Math.max(0,(+a.paket||0)-(+b.paket||0))}});E.teslimK=tk}
  var C=icols(e||s);eldenAc(E,sevkKalem(u).map(function(k,j){var i=k.n?k.n-1:j;return{i:i,kg:k.kg,paket:k.paket,c:C[i]||{en:k.ad||u.urunAd||""}}}));eldenU=u;
  $("elT").textContent="🤝 "+(u.isEmriNo?u.isEmriNo+" — ":"")+"müşteri kendisi aldı"};
/* kal: elde kalan miktarlar (kalem sırasıyla); tam değilse kalan HAZIR ÜRÜN'de ayrı kayıt olur */
async function elUrunYaz(u,kal,tam,o,foto,e){
  var TS=firebase.database.ServerValue.TIMESTAMP,up={};await durBak("urunler/"+u.id,"hazir");
  if(!tam){await urunBol(up,u,kal,"Kalan kısım");await db.ref().update(up);u=Object.assign({id:u.id},(await db.ref("urunler/"+u.id).once("value")).val())}
  var cum=r3((e?teslimKg(e):0)+(+u.kg||0)),sip=e?sipKg(e):0,F={durum:"sevk_edildi",teslimEden:(o.tur+(o.kisi?" — "+o.kisi:"")).slice(0,100),irsaliyeTarihi:TS,irsTur:"diger",irsNot:("Elden teslim"+(o.not?": "+o.not:" (sevkiyatsız)")+(tam?"":" · KISMİ TESLİM")).slice(0,190),teslimTur:"elden",toplamTeslimKg:cum,kendiAl:null,odemeB:null};
  if(o.tel)F.teslimAlanTel=o.tel.slice(0,20);if(o.plaka)F.teslimPlaka=o.plaka.slice(0,14);if(o.satis)F.satisTur=o.satis;if(foto)F.irsaliyeCeken=ad();
  if(!tam)F.kismi=true;else if(sip>0){F.farkKg=r3(cum-sip);if(o.farkNot&&Math.abs(F.farkKg)>Math.max(1,sip*.02))F.farkNot=o.farkNot}
  if(isAdmin()){var y=Object.assign({},u,F);Object.keys(y).forEach(function(k){if(y[k]===null)delete y[k]});if(foto)y.irsaliye=foto;await dosyayaTasi(y)}
  else{await db.ref("urunler/"+u.id).update(F);if(foto)try{await db.ref("urunler/"+u.id+"/irsaliye").set(foto)}catch(er){toast("Kayıt yapıldı ama fotoğraf eklenemedi: "+errText(er))}}
  if(u.isEmriId&&(await taze("isEmirleri/"+u.isEmriId+"/no"))){var up3={};up3["isEmirleri/"+u.isEmriId+"/aktarKeys/"+u.id]="elden";hrkEk(up3,u.isEmriId,{tur:"elden",kg:+u.kg||0,paket:+u.paket||0});await db.ref().update(up3)}
  toast((tam?"✓ Müşteri aldı":"✓ Bir kısmını aldı, kalan HAZIR ÜRÜN’de")+(isAdmin()?" — Dosyalar'a alındı":" — Sevk edilenler'de yönetici onayı bekliyor"))}
/* toplu: bilgi sorulmadan hepsi «müşteri kendisi aldı» */
window.eldenHizli=async function(u){var e=u.isEmriId?await taze("isEmirleri/"+u.isEmriId):null;if(e)e=Object.assign({id:u.isEmriId},e);if(e&&u.kismiK)e=null;await elUrunYaz(Object.assign({},u),[],true,{tur:"Müşteri kendisi aldı"},"",e)};
window.odemeAlindiU=async function(u){
  if(!sevForm()||!confirm((u.isEmriNo||u.musteri||"")+" — ödeme alındı olarak işaretlensin mi?"))return;var up={};up["urunler/"+u.id+"/odemeB"]=null;
  if(u.isEmriId&&odemeYetki()){up["isEmirleri/"+u.isEmriId+"/odeme"]={bekle:false,alindi:firebase.database.ServerValue.TIMESTAMP,kim:ad()};hrkEk(up,u.isEmriId,{tur:"odemealdi"})}
  await db.ref().update(up);toast("✅ Ödeme alındı")};
/* HAZIR ÜRÜN'deki malın yanlış yazılan kilosu: aynı pencere eski miktarlarla açılır, kaydedince mal yeni kiloyla yeniden HAZIR ÜRÜN'e yazılır */
window.kgDuzOlur=function(u){return mod==="sevk"&&u.durum==="hazir"&&!!u.isEmriId&&!u.kismiK&&!u.kismi&&!u.iade&&!u.iptalStok&&!u.stk&&dpDuzYetki()};
window.kgDuz=async function(u){
  if(!kgDuzOlur(u))return toast("Kiloyu muhasebe ya da yönetici düzeltir.");
  var e=(await db.ref("isEmirleri/"+u.isEmriId).once("value")).val();if(!e||e.asama!=="bitti"||(e.aktarKeys||{})[u.id]!==true)throw new Error("Bu işin kilosu buradan düzeltilemiyor (iş değişmiş).");
  e=Object.assign({id:u.isEmriId},e,{asama:"depo",aktarildi:null});var o=(e.log||{}).depo||{},T=e.teslimK||{},K=o.kalem?Object.values(o.kalem):[{kg:o.kg,paket:o.paket}];
  depoAc(e,false,K.map(function(x,i){var t=T[i]||{};return{i:i,kg:r3((+(x&&x.kg)||0)-(+t.kg||0)),paket:(+(x&&x.paket)||0)-(+t.paket||0)}}));depoYeni=u;
  $("dpT").textContent=e.no+" — kilosunu DÜZELT";$("dpNe").innerHTML="Kaydedince HAZIR ÜRÜN’deki mal yeni kiloyla yazılır."};

/* ------------------------------------------------------------------ 📦 KISMİ SEVK (v214): iş bitmeden çıkan kısım sevkiyata verilir, iş emri AÇIK kalır.
   Her parça urunler/{key} (kismi:true, kismiK:{kalemNo:{kg,paket}}) olur; toplamı isEmirleri/{id}/teslimK'de birikir, aktarKeys/{key}="kismi".
   Son depo girişinde yalnız KALAN yazılır (depoAc teslimK'yi kendisi ekler). Parça geri alınır/silinirse miktar işe döner (parcaGeri). */
var KS_AS=["ekstruder","baski","kesim","depo"];
var ksOlur=function(e){return !(window.SU&&SU.stokMu(e))&&modGor("sevk")&&sevForm()&&!e.aktarildi&&!e.iptal&&!(e.fason&&e.fason.aktif)&&(KS_AS.indexOf(e.asama)>-1||(e.asama==="bitti"&&!!e.bekleAktar))};
function kismiSevk(e0){
  if(!ksOlur(e0)){toast("Bu iş kısmi sevke uygun değil ya da yetkiniz yok.");return Promise.resolve()}
  var bit=e0.asama==="bitti",C=icols(e0),tk=e0.teslimK||{},DP=bit?depoKalem(e0):null,sip=sipKg(e0),onc=teslimKg(e0);
  var L=bit?DP.filter(function(x){return x.kg>0||x.paket>0}):(C.length?C:[{}]).map(function(c,i){return{i:i,c:c}});
  if(!L.length){toast("Elde kalan mal yok.");return Promise.resolve()}
  var d=document.createElement("dialog");d.id="dKismi";d.style.cssText="width:94vw;max-width:480px;max-height:92vh;overflow:auto;border:0;border-radius:14px;padding:14px;margin:auto;inset:0";
  d.innerHTML='<h3 style="margin:0 0 6px;font-size:19px">📦 '+esc(e0.no)+' — kısmi sevk</h3><div class="note" style="margin-bottom:8px"><b>'+esc(e0.musteri||"-")+'</b>'+(sip?'<br>Sipariş: <b>'+esc(fmt(sip))+' kg</b>'+(onc?' · daha önce verilen: <b>'+esc(fmt(onc))+' kg</b> · kalan: <b>'+esc(fmt(Math.max(0,r3(sip-onc))))+' kg</b>':''):'')+'<br>Şimdi sevkiyata verilecek miktarı yazın. <b>İş emri açık kalır</b>, üretim sürer.</div>'
    +L.map(function(x){var o=tk[x.i]||{},c=x.c||{},k=Math.max(0,r3((+c.kg||0)-(+o.kg||0)));return '<div style="border:1.5px solid #e2e8f0;border-radius:8px;padding:8px;margin-bottom:6px"><b style="font-size:15px">'+esc(kalemEt(x))+'</b> <span class="mut" style="font-size:13px">'+(bit?'depoda '+esc(fmt(x.kg))+' kg · '+esc(fmt(x.paket))+' paket':(cMik(c)?'sipariş '+esc(cMik(c)):'')+(+o.kg>0?' · verilen '+esc(fmt(o.kg))+(+c.kg>0?' · kalan '+esc(fmt(k)):''):''))+'</span><div class="grid" style="margin-top:4px"><input data-i="'+x.i+'" data-f="kg" type="number" inputmode="decimal" min="0" step="any" placeholder="Kg"><input data-i="'+x.i+'" data-f="paket" type="number" inputmode="numeric" min="0" step="1" placeholder="Paket / koli"></div></div>'}).join("")
    +'<div id="ksO" class="who" style="font-weight:800"></div><div class="err" data-e style="margin-top:6px"></div><div style="display:flex;gap:8px;margin-top:8px"><button type="button" class="btn b6" data-x>Vazgeç</button><button type="button" class="btn b3" data-ok>📦 Hazır ürünlere ver</button></div>';
  var oku=function(){return L.map(function(x){var g=function(f){return d.querySelector('[data-i="'+x.i+'"][data-f="'+f+'"]').value};return{i:x.i,c:x.c||{},kg:r3(parseFloat(String(g("kg")).replace(",","."))||0),paket:parseInt(g("paket"))||0,ust:x}})};
  var hata=function(m){d.querySelector("[data-e]").textContent=m};
  d.addEventListener("input",function(){var t=r3(oku().reduce(function(a,x){return a+x.kg},0)),k=r3(sip-onc-t);d.querySelector("#ksO").textContent=t>0&&sip?"Bu parça "+fmt(t)+" kg · siparişten kalan "+fmt(Math.max(0,k))+" kg"+(k<0?" ("+fmt(-k)+" kg fazla)":""):""});
  d.querySelector("[data-x]").onclick=function(){d.close()};d.addEventListener("close",function(){d.remove()});
  d.querySelector("[data-ok]").onclick=async function(){
    var bt=this,H=oku();hata("");
    if(H.some(function(x){return x.kg<0||x.paket<0}))return hata("Değerler 0 veya daha büyük olmalı.");
    var P=H.filter(function(x){return x.kg>0||x.paket>0});if(!P.length)return hata("En az bir satıra kg veya paket yazın.");
    if(bit&&P.some(function(x){return x.kg>x.ust.kg+0.0005||x.paket>x.ust.paket}))return hata("Eldeki miktardan fazla yazılamaz.");
    var t=r3(P.reduce(function(a,x){return a+x.kg},0));
    if(bit&&sip>0&&onc+t>sip*1.1&&!confirm("Toplam sevk ("+fmt(r3(onc+t))+" kg) siparişten ("+fmt(sip)+" kg) fazla. Doğru mu?"))return;
    /* v298: malın TAMAMI yanlışlıkla «kısmi sevk» yazılıyor, sonra aynı kilo depo girişine bir daha giriliyordu (MG-1001, MG-1027) → olmayan mal «depoda kalan» görünüyordu */
    var O=bit?null:sipOl(e0),oS=O?O.t:0,oO=O?topla(e0.teslimK,O.f):0,oT=O?topla(P,O.f):0,oB=O?" "+O.b:"";
    if(!bit&&oS>0&&oO+oT>=oS*0.9){
      var c=await sor({v:'<span style="font-size:44px">📦</span>',b:"Bu, işin bütün malı mı?",a:"Sipariş "+fmt(oS)+oB+" · "+(oO?"daha önce "+fmt(oO)+oB+" verildi, şimdi ":"yazdığınız ")+fmt(oT)+oB+". Kısmi sevk yalnız malın DEVAMI GELECEKSE kullanılır.",u:oO+oT>oS*1.1?["Toplam, siparişten "+fmt(r3(oO+oT-oS))+oB+" fazla."]:null,e:"Evet, hepsi bu",y:"📦 Hayır, devamı gelecek",h:"Vazgeç"});
      if(!c)return;
      if(c!=="yan"){if(e0.asama!=="depo"||!asamaYap("depo"))return hata("Bu iş şu an "+(ASL[e0.asama]||e0.asama)+" bölümünde. Mal bittiyse kısmi sevk yazmayın: önce iş KG ALINMAMIŞ bölümüne gelsin, sonra kartta «⚖️ Kilosunu yaz» deyin.");
        d.close();depoAc(e0,false,H);toast("Miktarlar hazır geldi: «✓ Kaydet» deyin, iş kapanır.");return}}
    bt.disabled=true;
    try{var son=await kismiYaz(e0.id,P);d.close();ksCubuk(e0,t,son)}
    catch(er){hata(errText(er));bt.disabled=false}};
  document.body.appendChild(d);d.dataset.tsk=e0.id;d.showModal();return Promise.resolve()}
/* parçayı yazar; dönen: iş kapandı mı. Sunucudaki güncel iş emrinden hesaplar (iki kişi aynı anda verirse miktar kaybolmasın) */
async function kismiYaz(id,P){
  var s=await db.ref("isEmirleri/"+id).once("value");if(!s.exists())throw new Error("İş emri bulunamadı (silinmiş olabilir).");
  var e=Object.assign({id:id},s.val());if(!ksOlur(e))throw new Error("İş emrinin durumu değişmiş. Pencereyi kapatıp tekrar deneyin.");
  var TS=firebase.database.ServerValue.TIMESTAMP,tk=JSON.parse(JSON.stringify(e.teslimK||{})),kk={},up={},base="isEmirleri/"+id+"/",bit=e.asama==="bitti",tam=false;
  if(bit){var D={};depoKalem(e).forEach(function(x){D[x.i]=x});
    if(P.some(function(x){var u=D[x.i];return!u||x.kg>u.kg+0.0005||x.paket>u.paket}))throw new Error("Depoda bu kadar kalmamış. Pencereyi kapatıp tekrar deneyin.");
    tam=Object.keys(D).every(function(i){var u=D[i],x=P.find(function(y){return String(y.i)===String(i)})||{kg:0,paket:0};return u.kg>0?r3(u.kg-x.kg)<=0.0005:x.paket>=u.paket})}
  P.forEach(function(x){var o=tk[x.i]||{};kk[x.i]={kg:x.kg,paket:x.paket};tk[x.i]={kg:r3((+o.kg||0)+x.kg),paket:(+o.paket||0)+x.paket}});
  var k=urunKaydi(e,P,true),rec=k.rec,key=db.ref("urunler").push().key,cum=r3(Object.values(tk).reduce(function(a,x){return a+(+(x&&x.kg)||0)},0)),sip=sipKg(e);
  delete rec.farkKg;if(tam&&sip>0)rec.farkKg=r3(cum-sip);
  Object.assign(rec,{durum:"hazir",kismi:true,kismiK:kk,toplamTeslimKg:cum});
  rec.not=((tam?"SON PARÇA":"KISMİ SEVK")+(sip?" · toplam "+fmt(cum)+" / "+fmt(sip)+" kg":"")+" · "+(rec.not||"")).slice(0,300);
  up["urunler/"+key]=rec;up[base+"teslimK"]=tk;up[base+"aktarKeys/"+key]="kismi";
  if(tam){up[base+"aktarildi"]=true;up[base+"aktarTarih"]=TS}
  hrkEk(up,id,{tur:"kismi",kg:k.tkg,paket:k.tpk});await db.ref().update(up);kismiYaz.son={id:id,key:key};
  waOner("📦 Sevke hazır (kısmi)","📦 *Sevke hazır — "+(tam?"son parça":"KISMİ")+"*\nMüşteri: "+(e.musteri||"-")+"\nİş emri: "+e.no+"\n"+k.lines.join("\n")+"\nBu parça: "+fmt(k.tkg)+" kg · "+fmt(k.tpk)+" paket"+(sip?"\nToplam: "+fmt(cum)+" / "+fmt(sip)+" kg":""));
  return tam}
window.kismiYaz=kismiYaz;
/* parça kaydı geri alınınca/silinince miktarı işe geri ekler. up'a yazar; iş emri yoksa false */
window.parcaGeri=async function(up,isId,key,kk){
  var s=await db.ref("isEmirleri/"+isId).once("value");if(!s.exists())return false;var e=s.val(),base="isEmirleri/"+isId+"/",tk=e.teslimK||{},yeni={};
  Object.keys(tk).forEach(function(i){var a=tk[i]||{},b=(kk||{})[i]||{},kg=Math.max(0,r3((+a.kg||0)-(+b.kg||0))),pk=Math.max(0,(+a.paket||0)-(+b.paket||0));if(kg>0||pk>0)yeni[i]={kg:kg,paket:pk}});
  up[base+"teslimK"]=Object.keys(yeni).length?yeni:null;up[base+"aktarKeys/"+key]=null;
  if(e.aktarildi){up[base+"aktarildi"]=null;up[base+"aktarTarih"]=null}
  var gk=0,gp=0;Object.values(kk||{}).forEach(function(x){gk+=+(x&&x.kg)||0;gp+=+(x&&x.paket)||0});hrkEk(up,isId,{tur:"kismigeri",kg:r3(gk),paket:gp}); /* v298: işin geçmişinde görünsün */
  return e.no||true};

/* ------------------------------------------------------------------ v298 (sahip, 30.12.2026): KISMİ SEVKİ İPTAL + MİKTAR DENETİMİ */
var ksIpYetki=function(){return modGor("sevk")&&sevForm()&&(isAdmin()||islemYap("geriAl"))};
var dpDuzYetki=function(){return isAdmin()||(asamaYap("depo")&&islemYap("geriAl"))};
var topla=function(K,f){return r3(Object.values(K||{}).reduce(function(a,x){return a+(+(x&&x[f])||0)},0))};
/* şimdi yazılan, daha önce kısmi verilenin aynısı mı (aynı mal ikinci kez mi yazılıyor)? */
/* v300: karşılaştırma birimi. kg siparişi kg ile, koli siparişi yazılan paket / koli sayısıyla; adet siparişinde karşılaştırma yapılmaz (depoda adet yazılmıyor) */
var sipOl=function(e){var b=isBr(e);if(b==="adet")return null;if(b==="koli")return{f:"paket",b:"koli",t:r3(icols(e).reduce(function(a,c){return a+(+c.mik||0)},0))};return{f:"kg",b:"kg",t:sipKg(e)}};
window.ayniMal=function(e,K){var o=teslimKg(e),s=topla(K,"kg"),sip=sipKg(e);return o>0&&s>0&&Math.abs(s-o)<=Math.max(1,o*.02)&&(!sip||o+s>sip*1.1)};
/* yazım yanlışları: engellemez, sorar */
window.miktarUyari=function(e,K){var U=[],O=sipOl(e),sip=O?O.t:0,top=O?r3(topla(K,O.f)+topla(e.teslimK,O.f)):0,bb=O?" "+O.b:"";
  Object.values(K||{}).forEach(function(x){if(x&&+x.kg>=10&&+x.kg===+x.paket)U.push("Kg ile paket aynı: "+fmt(x.kg)+" kg / "+fmt(x.paket)+" paket. Biri yanlış olabilir.")});
  if(sip>0&&top>sip*1.25)U.push("Sipariş "+fmt(sip)+bb+", toplam "+fmt(top)+bb+" oluyor ("+fmt(r3(top-sip))+bb+" fazla).");
  else if(sip>0&&top>0&&top<sip*.5)U.push("Sipariş "+fmt(sip)+bb+", yazılan "+fmt(top)+bb+" ("+fmt(r3(sip-top))+bb+" eksik).");
  return U};
window.miktarAz=function(e,K){var O=sipOl(e);return!!O&&O.t>0&&topla(K,O.f)+topla(e.teslimK,O.f)<O.t*.5};
window.ksOlur=ksOlur;
/* parçayı sevkiyattan kaldırır, miktarı işe geri yazar */
async function ksSil(isId,key){
  var u=(await db.ref("urunler/"+key).once("value")).val();
  if(!u)throw new Error("Bu parça artık Sevkiyat'ta yok. Listeye yeniden bakın.");
  if(u.durum!=="hazir")throw new Error("Bu parça sevk listesine alınmış. Önce Sevkiyat'ta Hazır ürünler'e geri alın.");
  var up={};await parcaGeri(up,isId,key,u.kismiK);up["urunler/"+key]=null;await db.ref().update(up);return u}
function ksCubuk(e,t,son){var x=kismiYaz.son,m=son?"✓ Kalan mal da verildi, iş emri kapandı":"✓ "+e.no+": "+fmt(t)+" kg kısmi sevk verildi, iş açık";
  if(!x||x.id!==e.id||!window.geriCubuk)return toast(m);
  geriCubuk(m,async function(){await ksSil(x.id,x.key);toast("↩ Kısmi sevk geri alındı")})}
window.ksCubuk=ksCubuk;
/* depo girişinden sonra 15 sn «↩ Geri al»: sevkiyata düşen kayıt kalkar, iş DEPO'ya döner */
window.depoGeri=async function(id,sessiz){
  var e=(await db.ref("isEmirleri/"+id).once("value")).val();if(!e||e.asama!=="bitti")throw new Error("Bu iş az önce değişti, geri alınamadı.");
  var up={},b="isEmirleri/"+id+"/",K=Object.keys(e.aktarKeys||{}).filter(function(k){return e.aktarKeys[k]===true});
  for(var i=0;i<K.length;i++){var u=(await db.ref("urunler/"+K[i]).once("value")).val();if(!u||u.durum!=="hazir")throw new Error("Mal sevk listesine alınmış; geri alınamadı.");up["urunler/"+K[i]]=null;up[b+"aktarKeys/"+K[i]]=null}
  if(e.aktarildi){if(!K.length)throw new Error("Bu iş kapanmış, geri alınamadı.");up[b+"aktarildi"]=null;up[b+"aktarTarih"]=null}
  up[b+"asama"]="depo";hrkEk(up,id,{tur:"geri",kimden:"bitti",kime:"depo"});await db.ref().update(up);if(!sessiz)toast("↩ "+e.no+" yeniden KG ALINMAMIŞ bölümünde")};
/* kartta «↩ Kısmi sevki iptal et»: parçalar tarih, kişi ve miktarıyla listelenir */
async function ksIptal(e0){
  if(!ksIpYetki()){toast("Kısmi sevki muhasebe ya da yönetici iptal eder.");return}
  var id=e0.id,d=document.createElement("dialog");d.id="dKsIp";d.style.cssText="width:94vw;max-width:480px;max-height:92vh;overflow:auto;border:0;border-radius:14px;padding:14px;margin:auto;inset:0";
  document.body.appendChild(d);d.addEventListener("close",function(){d.remove()});
  async function ciz(){
    var e=(await db.ref("isEmirleri/"+id).once("value")).val()||{},K=Object.keys(e.aktarKeys||{}).filter(function(k){return e.aktarKeys[k]==="kismi"}),L=[];
    for(var i=0;i<K.length;i++){var u=(await db.ref("urunler/"+K[i]).once("value")).val();L.push({k:K[i],u:u})}
    if(!L.length){d.close();return}
    d.innerHTML='<h3 style="margin:0 0 6px;font-size:19px">↩ '+esc(e.no||"")+' — kısmi sevki iptal et</h3><div class="note" style="margin-bottom:8px">İptal edilen mal <b>Sevkiyat’tan kalkar</b>, miktarı işe geri döner. İş emri silinmez.</div>'
      +L.map(function(x){var u=x.u,hz=u&&u.durum==="hazir";return'<div style="border:1.5px solid #e2e8f0;border-radius:10px;padding:10px;margin-bottom:8px"><b style="font-size:17px">'+(u?esc(fmt(u.kg))+" kg · "+esc(fmt(u.paket))+" paket":"Teslim edilmiş parça")+'</b>'
        +(u?'<div class="who">'+esc(dTam(u.eklenmeTarihi))+" · "+esc(u.ekleyen||"")+'</div>':"")
        +(hz?'<button type="button" class="btn b5" data-ksi="'+esc(x.k)+'" style="margin:8px 0 0">↩ Bu kısmi sevki iptal et</button>':'<div class="mut" style="margin-top:4px">'+(u?(u.durum==="sevk_edildi"?"🚚 Müşteriye gitmiş, buradan iptal edilmez.":"🚚 Sevk listesinde. Önce Sevkiyat’ta Hazır ürünler’e geri alın."):"📁 Dosyalar’a taşınmış, buradan iptal edilmez.")+'</div>')+'</div>'}).join("")
      +'<div class="err" data-e></div><button type="button" class="btn b6" data-x>Kapat</button>';
    d.querySelector("[data-x]").onclick=function(){d.close()};
    d.querySelectorAll("[data-ksi]").forEach(function(b){b.onclick=async function(){b.disabled=true;
      try{var u=await ksSil(id,b.dataset.ksi);toast("✓ Kısmi sevk iptal edildi: "+fmt(u.kg)+" kg işe geri döndü");await ksMukerrer(id,u);if(d.open)await ciz()}
      catch(er){b.disabled=false;d.querySelector("[data-e]").textContent=errText(er)}}})}
  d.innerHTML='<div class="mut">Yükleniyor…</div>';d.showModal();await ciz()}
/* aynı mal depo girişine de yazılmışsa toplamı düzeltir (sorar) */
async function ksMukerrer(id,u){
  if(!dpDuzYetki())return;var e=Object.assign({id:id},(await db.ref("isEmirleri/"+id).once("value")).val()),o=e.log&&e.log.depo;if(e.asama!=="bitti"||e.aktarildi||!o)return;
  var t=+o.kg||0,p=+u.kg||0,sip=sipKg(e),kal=r3(t-p);
  if(!(kal>0.5)||kal<teslimKg(e)||!(Math.abs(kal-p)<=Math.max(1,p*.02)&&(!sip||t>sip*1.1)||(sip>0&&t>sip*1.25)))return;
  var c=await sor({v:'<span style="font-size:44px">⚖️</span>',b:"Aynı mal kilo yazarken de yazılmış mı?",a:"Yazılan kilo "+fmt(t)+" kg görünüyor"+(sip?", sipariş "+fmt(sip)+" kg":"")+". Aynı mal iki kez yazıldıysa toplam "+fmt(kal)+" kg’ye düşer.",e:"Evet, düzelt",h:"Hayır, doğru"});if(c!==true)return;
  var KK=u.kismiK||{},K=(Array.isArray(o.kalem)?o.kalem:Object.values(o.kalem||{0:{kg:t,paket:o.paket}})).map(function(x,i){var y=KK[i]||{};return{kg:Math.max(0,r3((+(x&&x.kg)||0)-(+y.kg||0))),paket:Math.max(0,(+(x&&x.paket)||0)-(+y.paket||0))}}),up={},TS=firebase.database.ServerValue.TIMESTAMP;
  up["isEmirleri/"+id+"/log/depo"]={kg:topla(K,"kg"),paket:topla(K,"paket"),kalem:K,kim:o.kim||ad(),zaman:o.zaman||TS,duz:{kg:t,paket:+o.paket||0,kim:ad(),zaman:TS}};hrkEk(up,id,{tur:"depoduz",kg:topla(K,"kg"),paket:topla(K,"paket")});
  await db.ref().update(up);toast("✓ Kilo düzeltildi: "+fmt(topla(K,"kg"))+" kg")}

/* ------------------------------------------------------------------ v299 (sahip, 30.12.2026: «neden sadece aradığımda gözüküyor»): sevkiyata verilmiş işin malı ŞU AN nerede?
   k: hazir | sevk_edilecek | sevk_edildi | dosya · y: yazı · g: gidilecek ekran · u: sevkiyat kaydı */
window.malYeri=function(e){
  if(!e||e.asama!=="bitti"||!e.aktarildi)return null;
  if(e.iptal)return{y:"❌ İPTAL"};if(e.stokG)return{y:"📥 STOĞA ALINDI"};
  if(!modGor("sevk")||opRol()||!["hazir","sevk_edilecek","sevk_edildi"].every(function(d){return uAkt[d]}))return{y:"🚚 SEVKİYATA VERİLDİ"};
  var U=urunler.filter(function(u){return u.isEmriId===e.id}),b=function(d){return U.find(function(u){return u.durum===d})},u;
  if(u=b("hazir"))return{k:"hazir",y:"🚚 SEVKİYATTA · HAZIR ÜRÜN",g:"sev:hazir",u:u};
  if(u=b("sevk_edilecek"))return{k:"sevk_edilecek",y:"🚚 ŞOFÖRDE"+(u.sevkSorumlu?": "+String(u.sevkSorumlu).replace(/\s*\(.*$/,""):""),g:"sev:sevk_edilecek",u:u};
  if(u=b("sevk_edildi"))return{k:"sevk_edildi",y:"✅ TESLİM EDİLDİ, ONAY BEKLİYOR",g:"sev:sevk_edildi",u:u};
  return{k:"dosya",y:Object.values(e.aktarKeys||{}).indexOf("elden")>-1?"🤝 MÜŞTERİ ALDI · DOSYALAR’DA":"📁 TESLİM EDİLDİ · DOSYALAR’DA",g:"dos"}};
window.malYeriRozet=function(e){var m=malYeri(e);return m?'<span class="myR '+(m.k||"")+'">'+esc(m.y)+'</span>':""};
async function malGit(e){var m=malYeri(e);if(!m||!m.g){toast("Bu işin malı "+(m?m.y:"sevkiyata verilmeyi bekliyor"));return}
  document.querySelectorAll("dialog[open]").forEach(function(d){d.close()});bilGit({git:m.g,_ac:1});if(!m.u)return;
  for(var i=0;i<20;i++){await new Promise(function(r){setTimeout(r,150)});var b=document.querySelector('#liste [data-id="'+m.u.id+'"]'),k=b&&b.closest(".item");if(k&&k.offsetParent){k.scrollIntoView({block:"center"});k.classList.add("myV");setTimeout(function(){k.classList.remove("myV")},4000);return}}}

/* ------------------------------------------------------------------ kartlarda görünenler */
function bekleGun(e){var z=+((e.log||{}).depo||{}).zaman||0;return z?Math.floor(calisMs(z)/864e5):null}
window.tRozet=function(e){
  var h="",ST=function(c){return 'margin-top:6px;font-weight:800;'+c};
  if(window.ONC)h+=ONC.rozet(e);if(window.US)h+=US.kart(e);if(window.IPT)h+=IPT.kart(e);
  if(e.iptal)h+='<div class="note" style="'+ST("background:#fef2f2;border-color:#e71d36;color:#991b1b")+'">❌ İPTAL — '+esc(e.iptal.neden||"müşteri vazgeçti")+(e.iptal.not?" · "+esc(e.iptal.not):"")+(e.iptal.kim?' <span style="font-weight:400">('+esc(e.iptal.kim)+')</span>':"")+(e.iptal.stok?"<br><span style='font-weight:400'>📦 Üretilen mal stoğa alındı (Sevkiyat › Hazır ürünler)</span>":"")+'</div>';
  var f=e.fason;
  if(f&&f.aktif){var g=gunFark(f.giden),gec=f.donusTarih&&f.donusTarih<bugun();
    h+='<div class="note" style="'+ST("background:#fff7ed;border-color:#f97316;color:#9a3412")+'">🏭 FASONDA: '+esc(f.firma||"?")+" — "+(g==null?"":g===0?"bugün gitti":g+" gündür dışarıda")+(f.donusTarih?" · dönüş "+esc(trDate(f.donusTarih))+(gec?" ⏰ GEÇTİ":""):"")+(f.not?'<br><span style="font-weight:400">'+esc(f.not)+"</span>":"")+'</div>'}
  else if(f&&f.donen)h+='<div class="who">🏭 Fason: '+esc(f.firma||"")+" ("+esc(ASL[f.asama]||f.asama||"")+") — "+Math.max(0,Math.round((f.donen-f.giden)/864e5))+" gün dışarıda kaldı</div>";
  if(odemeBekle(e))h+='<div class="note" style="'+ST("background:#fef2f2;border-color:#e71d36;color:#991b1b")+'">💰 ÖDEME BEKLİYOR — teslim etmeyin'+(e.odeme.not?'<br><span style="font-weight:400">'+esc(e.odeme.not)+"</span>":"")+(e.odeme.kim?' <span style="font-weight:400">('+esc(e.odeme.kim)+")</span>":"")+'</div>';
  else if(e.odeme&&e.odeme.alindi)h+='<div class="who">💰 Ödeme alındı'+(e.odeme.kim?" ("+esc(e.odeme.kim)+")":"")+(+e.odeme.alindi>1e11?" · "+esc(dTam(e.odeme.alindi)):"")+"</div>";
  if(e.teslimK&&!e.aktarildi&&e.asama!=="bitti"){var sk=sipKg(e),vk=teslimKg(e),yz=sk>0?Math.min(100,Math.round(vk/sk*100)):0;
    h+='<div class="note" style="margin-top:6px;background:#ecfeff;border-color:#0891b2;color:#155e75">📦 <b>KISMİ SEVK:</b> '+esc(fmt(vk))+(sk?' / '+esc(fmt(sk)):'')+' kg sevkiyata verildi'+(sk?' · <b>kalan '+esc(fmt(Math.max(0,r3(sk-vk))))+' kg</b><div style="height:7px;background:#cffafe;border-radius:9px;margin-top:5px"><i style="display:block;height:7px;border-radius:9px;background:#0891b2;width:'+yz+'%"></i></div>':'')+ksIpBtn(e)+'</div>'}
  if(e.asama==="bitti"&&e.bekleAktar&&!e.aktarildi){
    var gun=bekleGun(e);
    if(gun!=null)h+='<div class="who" style="'+(gun>=7?"color:#b91c1c;font-weight:800":gun>=3?"color:#b45309;font-weight:800":"")+'">⏳ '+(gun===0?"Kilosu bugün yazıldı":gun+" gündür bekliyor")+", sevkiyata verilmedi"+(+((e.log||{}).depo||{}).zaman?" · "+esc(dTam(e.log.depo.zaman)):"")+"</div>";
    if(e.teslimK){var rem=depoKalem(e).reduce(function(a,x){return a+x.kg},0);h+='<div class="note" style="margin-top:6px">📦 <b>Kısmi:</b> '+esc(fmt(teslimKg(e)))+" kg verildi — <b>kalan "+esc(fmt(r3(rem)))+" kg bekliyor</b>"+ksIpBtn(e)+"</div>"}
    var dz=(e.log&&e.log.depo&&e.log.depo.duz);if(dz)h+='<div class="who">✏️ Kilo düzeltildi: eskisi '+esc(fmt(dz.kg))+" kg"+(dz.kim?" · "+esc(dz.kim):"")+(+dz.zaman?" · "+esc(dTam(dz.zaman)):"")+"</div>"}
  /* v289: iş emrinde «müşteri kendi alacak» işaretli (operatörü ilgilendirmez, ofis ve depo görür) */
  if(e.kendiAl&&!e.aktarildi&&!e.iptal&&!opRol())h+='<div class="note" style="margin-top:6px;background:#ecfeff;border-color:#0e7490;color:#155e75;font-weight:800">🤝 MÜŞTERİ KENDİ ALACAK'+(e.asama==="bitti"&&e.bekleAktar?" · mal hazır, gelmesi bekleniyor":" · sevkiyata verilmeyecek")+'</div>';
  if(e.kesimYok&&!e.aktarildi)h+='<div class="who">✂️ Kesimsiz iş (kesim aşaması atlanır)</div>';
  return h};
function ksIpBtn(e){return ksIpYetki()&&!opRol()&&Object.values(e.aktarKeys||{}).indexOf("kismi")>-1?'<button type="button" class="btn b6 sm" style="margin:8px 0 0;width:auto" data-a="ksiptal" data-id="'+esc(e.id)+'">↩ Kısmi sevki iptal et</button>':""}
window.ksBtn=function(e){return ksOlur(e)?'<button type="button" class="btn b4" style="grid-column:span 2;padding:12px;font-size:16px;margin:0" data-a="kismi" data-id="'+esc(e.id)+'">'+(e.asama==="bitti"?"📦 Bir kısmını sevkiyata ver":"📦 Bir kısmını ver, devamı gelecek (kısmi sevk)")+'</button>':""};
window.tBtn=function(e){
  var id=esc(e.id),B=function(c,a,t){return '<button type="button" class="btn '+c+'" data-a="'+a+'" data-id="'+id+'">'+t+'</button>'},L=[];
  if(e.asama==="bitti"&&e.bekleAktar&&!e.aktarildi&&dpDuzYetki())L.push(B("b6","depoduz","✏️ Kilosunu düzelt"));
  if(!e.aktarildi&&e.asama!=="bitti"&&["ekstruder","baski","kesim"].indexOf(e.asama)>-1&&(asamaYap(e.asama)||isAdmin()))L.push(e.fason&&e.fason.aktif?B("b3","fasongeldi","📥 Fasondan geldi"):B("b6","fason","🏭 Fasona gönder"));
  if(!e.aktarildi&&!e.iptal&&odemeYetki())L.push(odemeBekle(e)?B("b3","odemealindi","✅ Ödeme alındı"):B("b6","odeme","💰 Ödeme bekliyor"));
  if(window.US)L.unshift(US.btn(e));if(window.ONC)L.unshift(ONC.btn(e));if(window.IPT)L.push(IPT.btn(e));
  if(isAdmin()){if(e.iptal)L.push(B("b6","iptalgeri","↩ İptali kaldır"));else if(!e.aktarildi)L.push(B("b5","iptal","❌ Müşteri vazgeçti / iptal"))}
  L=L.filter(Boolean);return L.length?'<div class="acts" style="margin-top:6px">'+L.join("")+'</div>':""};
/* Üretim listelerinin üstündeki özet çubukları: fasonda, ödeme bekleyen, depoda bekleyen mal */
window.tBar=function(T){
  var h=window.yanlisBar?yanlisBar():"",ok=function(e){return !e.aktarildi&&(typeof asamaGor!=="function"||asamaGor(e.asama))};
  var F=isE.filter(function(e){return e.fason&&e.fason.aktif&&ok(e)});
  if(F.length)h+='<div class="note" style="background:#fff7ed;border-color:#f97316;margin:0 0 8px"><b>🏭 '+F.length+' iş fasonda</b>'+F.slice(0,6).map(function(e){var g=gunFark(e.fason.giden);return '<div style="font-size:14px">'+esc(e.no)+' · '+esc(e.musteri||"-")+' · '+esc(e.fason.firma||"?")+' · <b>'+(g==null?"":g+" gün")+'</b></div>'}).join("")+'</div>';
  var O=isE.filter(function(e){return odemeBekle(e)&&ok(e)});
  if(O.length)h+='<div class="note" style="background:#fef2f2;border-color:#e71d36;color:#991b1b;margin:0 0 8px"><b>💰 '+O.length+' iş ÖDEME bekliyor (teslim etmeyin)</b>'+O.slice(0,6).map(function(e){return '<div style="font-size:14px">'+esc(e.no)+' · '+esc(e.musteri||"-")+' · '+esc(ASL[e.asama]||e.asama)+'</div>'}).join("")+'</div>';
  return h};

/* ------------------------------------------------------------------ eylemler */
async function depoDuzelt(e){
  if(!dpDuzYetki()){toast("Kiloyu muhasebe ya da yönetici düzeltir.");return}
  if(e.aktarildi){toast("Bu işin malı Sevkiyat’ta; HAZIR ÜRÜN’deki kartta «✏️ Kilosunu düzelt» deyin.");return}
  if(e.asama!=="bitti"){toast("Yalnız kilosu yazılmış işte düzeltilir.");return}
  depoAc(e,true)}
async function iptalEt(e){
  if(!isAdmin()){toast("İptal yalnız yöneticide.");return}
  if(e.aktarildi){toast("Bu iş zaten aktarılmış / teslim edilmiş.");return}
  var P=(e.asama==="bitti"&&e.bekleAktar)?depoKalem(e):[],stokVar=P.length&&P.some(function(x){return x.kg>0||x.paket>0});
  var f=await tForm({t:"❌ "+e.no+" — iptal / müşteri vazgeçti",oz:"<b>"+esc(e.musteri||"-")+"</b> · "+esc(ASL[e.asama]||e.asama)+(stokVar?"<br>Depoda: <b>"+esc(fmt(r3(P.reduce(function(a,x){return a+x.kg},0))))+" kg</b> üretilmiş mal var.":"")+"<br><span class='mut' style='font-size:13px'>İş listelerden kalkar; geri alınabilir («↩ İptali kaldır»).</span>",
    alan:[{k:"neden",l:"Neden?",tip:"select",opts:["Müşteri vazgeçti","Müşteri ödeme yapmadı","Yanlış / mükerrer sipariş","Üretim sorunu","Diğer"]},{k:"not",l:"Not (isteğe bağlı)",max:120},stokVar?{k:"stok",tip:"check",l:"📦 Üretilen mal stoğa alınsın (Sevkiyat › Hazır ürünler'de durur; başka müşteriye satılınca kaydı düzenleyip müşteriyi değiştirin)",val:true}:["ekstruder","baski","kesim","depo"].indexOf(e.asama)>-1?{k:"elde",l:"Üretilmiş, elde kalan mal varsa kg (stoğa alınır)",tip:"number",ph:"Yoksa boş bırakın",val:(e.iptalIst&&e.iptalIst.elde)||""}:null],ok:"❌ İptal et"});
  if(!f)return;await iptalYap(e,f)}
/* v267: iptali yazan ortak yer (yöneticinin formu ve tek dokunuşla onay). f {neden, not, stok, elde}. İşin bölümüne, işi açana ve iptali bildirene haber gider. */
async function iptalYap(e,f){
  {var c=await taze("isEmirleri/"+e.id);if(c===null)throw new Error("Bu iş emri silinmiş.");if(c&&c.aktarildi)throw new Error("Bu iş az önce kapatılmış ya da iptal edilmiş.")}
  var P=(e.asama==="bitti"&&e.bekleAktar)?depoKalem(e):[],stokVar=!!(P.length&&P.some(function(x){return x.kg>0||x.paket>0}));
  if(!stokVar&&f.elde>0){P=[{i:0,kg:r3(f.elde),paket:0,c:icols(e)[0]||{}}];stokVar=true;f.stok=true}
  var TS=firebase.database.ServerValue.TIMESTAMP,up={},base="isEmirleri/"+e.id+"/";
  up[base+"iptal"]={neden:f.neden,not:f.not||"",kim:ad(),zaman:TS,stok:!!(stokVar&&f.stok)};if(e.iptalIst){up[base+"iptal"].bildiren=String(e.iptalIst.kim||"").slice(0,100);up[base+"iptalIst"]=null}
  up[base+"aktarildi"]=true;up[base+"aktarTarih"]=TS;
  if(stokVar&&f.stok){var k=urunKaydi(e,P,false),key=db.ref("urunler").push().key;
    up["urunler/"+key]=Object.assign({durum:"hazir"},k.rec,{musteri:("📦 STOK — iptal ("+(e.musteri||"-")+")").slice(0,100),not:("İPTAL: "+f.neden+(f.not?" · "+f.not:"")+" · iş emri "+e.no).slice(0,190),iptalStok:true});
    up[base+"aktarKeys/"+key]="stok"}
  hrkEk(up,e.id,{tur:"iptal"});
  await db.ref().update(up);toast("❌ "+e.no+" iptal edildi"+(stokVar&&f.stok?" — mal stoğa alındı":""));
  if(window.bil)bil(["as_"+(e.asama==="bitti"?"depo":e.asama),"u_"+(e.ekleyenUid||""),"u_"+((e.iptalIst&&e.iptalIst.uid)||"")].filter(function(x,i,l){return l.indexOf(x)===i}),{t:"is",ik:"❌",b:"❌ "+e.no+" İPTAL EDİLDİ, bu işi yapmayın",m:[e.musteri,e.isAdi,"Neden: "+f.neden].filter(function(x){return x&&x!=="-"}).join(" · "),git:"is",r:e.no})}
window.iptalYap=iptalYap;window.iptalGeriYap=function(e){return iptalGeri(e,1)};
async function iptalGeri(e,sessiz){
  if(!isAdmin()||!e.iptal)return;
  if(!sessiz&&!confirm(e.no+" iptali kaldırılsın mı? İş emri kaldığı aşamada tekrar görünür."+(e.iptal.stok?"\n(Stoğa alınan mal kaydı Hazır ürünlerden silinir.)":"")))return;
  var up={},base="isEmirleri/"+e.id+"/";
  for(var k of Object.keys(e.aktarKeys||{})){
    if(e.aktarKeys[k]!=="stok")continue;
    var x=await db.ref("urunler/"+k).once("value");
    if(x.exists()){if(x.val().durum!=="hazir"){toast("Stoğa alınan mal sevk sürecine girmiş; iptal kaldırılamaz.");return}up["urunler/"+k]=null}
    up[base+"aktarKeys/"+k]=null}
  up[base+"iptal"]=null;up[base+"aktarildi"]=null;up[base+"aktarTarih"]=null;
  hrkEk(up,e.id,{tur:"iptalgeri"});await db.ref().update(up);if(!sessiz){toast("↩ İptal kaldırıldı: "+e.no);if(window.bil)bil(["as_"+(e.asama==="bitti"?"depo":e.asama),"u_"+(e.ekleyenUid||"")],{t:"is",ik:"↩️",b:"↩️ "+e.no+": iptal kaldırıldı, iş sürüyor",m:[e.musteri,e.isAdi].filter(function(x){return x&&x!=="-"}).join(" · "),git:"is",r:e.no})}return true}
async function fasonGonder(e){
  var firmalar=[],S={};isE.forEach(function(x){if(x.fason&&x.fason.firma&&!S[x.fason.firma]){S[x.fason.firma]=1;firmalar.push(x.fason.firma)}});
  var f=await tForm({t:"🏭 "+e.no+" — fasona gönder",oz:"<b>"+esc(e.musteri||"-")+"</b> · şu an "+esc(ASL[e.asama]||e.asama)+" aşamasında; iş dışarıda yapılacak.",
    alan:[{k:"firma",l:"Fason firma",req:true,max:60,opts:firmalar,ph:"Örn: ABC Matbaa"},{k:"donus",l:"Tahmini dönüş tarihi (isteğe bağlı)",tip:"date"},{k:"not",l:"Not (isteğe bağlı)",max:120}],ok:"🏭 Fasona gönderildi"});
  if(!f)return;
  /* v265/v267: iptal olan iş buradan «firma: İptal edildi» diye işaretlenmişti; iş fasonda görünüp takılıyordu → iptal penceresi açılır */
  if(/iptal|vazge[cç]|yap[ıi]lma/i.test(f.firma.toLocaleLowerCase("tr"))){
    if(isAdmin()){if(confirm("«"+f.firma+"» bir firma değil; iş fasona gönderilmedi.\n\n"+e.no+" iptal mi edilecek?"))await iptalEt(e)}else if(window.IPT)IPT.ac(e,f.not);
    return}
  var up={},TS=firebase.database.ServerValue.TIMESTAMP,o={aktif:true,asama:e.asama,firma:f.firma,giden:TS,kim:ad()};
  if(f.donus)o.donusTarih=f.donus;if(f.not)o.not=f.not;
  up["isEmirleri/"+e.id+"/fason"]=o;hrkEk(up,e.id,{tur:"fason",kimden:e.asama,kime:f.firma.slice(0,20)});
  await db.ref().update(up);toast("🏭 "+e.no+" fasona gönderildi: "+f.firma)}
async function fasonGeldi(e){
  var f=e.fason;if(!f||!f.aktif)return;
  if(!confirm(e.no+" fasondan ("+(f.firma||"?")+") geldi mi?\nİş "+(ASL[e.asama]||e.asama)+" aşamasında kalır; «Bitti» denebilir."))return;
  var up={},base="isEmirleri/"+e.id+"/fason/";
  up[base+"aktif"]=false;up[base+"donen"]=firebase.database.ServerValue.TIMESTAMP;up[base+"donenKim"]=ad();
  hrkEk(up,e.id,{tur:"fasondan",kimden:e.asama,kime:String(f.firma||"").slice(0,20)});
  await db.ref().update(up);toast("📥 "+e.no+" fasondan geldi")}
async function odemeIsaretle(e){
  var f=await tForm({t:"💰 "+e.no+" — ödeme bekleniyor",oz:"<b>"+esc(e.musteri||"-")+"</b><br><span class='mut' style='font-size:13px'>İşaretlenince kartta kırmızı uyarı çıkar; teslim / aktarma sırasında ödeme sorulur.</span>",
    alan:[{k:"not",l:"Not (örn: «tahsilat gelince teslim», «çek bekleniyor»)",max:120}],ok:"💰 İşaretle"});
  if(!f)return;
  var up={};up["isEmirleri/"+e.id+"/odeme"]={bekle:true,not:f.not||"",kim:ad(),zaman:firebase.database.ServerValue.TIMESTAMP};
  hrkEk(up,e.id,{tur:"odeme"});await db.ref().update(up);toast("💰 Ödeme bekleniyor olarak işaretlendi")}
async function odemeAlindi(e){
  if(!confirm(e.no+" — ödeme alındı olarak işaretlensin mi?"))return;
  var up={};up["isEmirleri/"+e.id+"/odeme"]={bekle:false,alindi:firebase.database.ServerValue.TIMESTAMP,kim:ad()};
  hrkEk(up,e.id,{tur:"odemealdi"});await db.ref().update(up);toast("✅ Ödeme alındı")}
window.tAks=function(a,e){
  if((a==="ileri"||a==="gonder"||a==="kismi")&&window.IPT&&IPT.bekler(e)&&!confirm("❌ "+e.no+" için iptal bildirilmiş, yönetici onayı bekleniyor.\nYine de devam edilsin mi?"))return true; /* v267 */
  if(e.stokG&&["geri","gonder","aktar","elden","kismi","iptal","depoduz"].indexOf(a)>-1){toast("Bu iş stoğa eklenmiş. Önce «↩ Stok girişini geri al» deyin.");return true} /* v264 */
  if(a==="ileri"&&e.fason&&e.fason.aktif){toast("🏭 Bu iş şu an FASONDA ("+(e.fason.firma||"?")+"). Önce «📥 Fasondan geldi» deyin.");return true}
  if((a==="aktar"||a==="kismi")&&e.kendiAl&&!confirm("🤝 "+e.no+": iş emrinde «müşteri kendi alacak» işaretli.\nYine de sevkiyata verilsin mi?"))return true; /* v289 */
  if(a==="aktar"&&odemeBekle(e)&&!confirm("💰 "+e.no+" ÖDEME BEKLİYOR"+(e.odeme.not?" ("+e.odeme.not+")":"")+".\nYine de hazır ürünlere aktarılsın mı?"))return true;
  if(a==="kismi"&&odemeBekle(e)&&!confirm("💰 "+e.no+" ÖDEME BEKLİYOR"+(e.odeme.not?" ("+e.odeme.not+")":"")+".\nYine de sevkiyata verilsin mi?"))return true;
  var M={yanlis:yanlisGeri,kismi:kismiSevk,ksiptal:ksIptal,malgit:malGit,depoduz:depoDuzelt,iptal:iptalEt,iptalgeri:iptalGeri,fason:fasonGonder,fasongeldi:fasonGeldi,odeme:odemeIsaretle,odemealindi:odemeAlindi};
  if(!M[a])return false;
  M[a](e).catch(function(er){toast(errText(er))});return true};

/* ------------------------------------------------------------------ Dosyalar: detay satırları ve iade */
window.tDetay=function(d){
  var h="";
  if(d.satisTur)h+='<div class="note" style="background:#f5f3ff;border-color:#8b5cf6">'+({numune:"🧪 <b>Numune</b>",hediye:"🎁 <b>Ücretsiz / hediye</b>",ic:"🏭 <b>Fabrika iç kullanımı</b>"}[d.satisTur]||"")+" — satış değildir (fatura kesilmez)</div>";
  if(d.teslimAlanTel||d.teslimPlaka)h+='<div class="who">'+(d.teslimAlanTel?"📞 "+esc(d.teslimAlanTel):"")+(d.teslimAlanTel&&d.teslimPlaka?" · ":"")+(d.teslimPlaka?"🚛 "+esc(d.teslimPlaka):"")+"</div>";
  if(d.kismi)h+='<div class="who" style="font-weight:700">🤝 Kısmi teslim — bu iş emrinin toplam teslimi: '+esc(fmt(d.toplamTeslimKg||d.kg))+" kg"+(d.siparisKg?" / sipariş "+esc(fmt(d.siparisKg))+" kg":"")+"</div>";
  else if(d.siparisKg&&Math.abs(+d.farkKg||0)>=0.5)h+='<div class="note" style="background:#fffbeb;border-color:#f59e0b">⚖️ Sipariş <b>'+esc(fmt(d.siparisKg))+" kg</b> → teslim <b>"+esc(fmt(d.toplamTeslimKg||d.kg))+" kg</b> ("+(d.farkKg>0?"+":"")+esc(fmt(d.farkKg))+" kg "+(d.farkKg>0?"fazla":"eksik")+")"+(d.farkNot?" · "+esc(d.farkNot):"")+"</div>";
  var I=Object.values(d.iadeler||{});
  I.forEach(function(x){h+='<div class="note" style="background:#ecfeff;border-color:#06b6d4">↩️ <b>İade:</b> '+esc(fmt(x.kg))+" kg"+(x.paket?" · "+esc(fmt(x.paket))+" paket":"")+" — "+esc(x.neden||"")+'<br><span class="who">'+esc(x.kim||"")+(x.zaman?" · "+esc(dTam(x.zaman)):"")+" · depoya (Hazır ürünler) geri alındı</span></div>"});
  if(isAdmin()&&!d.kaynak)h+='<div class="acts s"><button type="button" class="btn b6" data-a="diade" data-id="'+esc(d.id)+'">↩️ İade al (depoya geri)</button></div>';
  return h};
window.iadeAl=async function(d){
  var onc=Object.values(d.iadeler||{}).reduce(function(a,x){return a+(+x.kg||0)},0),kalan=r3((+d.kg||0)-onc);
  if(kalan<=0){toast("Bu dosyanın tamamı zaten iade alınmış.");return}
  var f=await tForm({t:"↩️ İade al — "+(d.isEmriNo||"")+" "+(d.musteri||""),oz:"Müşteriden geri gelen mal <b>Sevkiyat › Hazır ürünler</b>'e yeni kayıt olarak girer; yeniden sevk edilebilir ya da silinebilir. Dosya kaydı değişmez, üzerine iade notu düşer.<br>Teslim edilen: <b>"+esc(fmt(d.kg))+" kg</b>"+(onc?" · önceki iade: "+esc(fmt(onc))+" kg":""),
    alan:[{k:"kg",l:"İade edilen kg",tip:"number",req:true,val:kalan,maxN:kalan},{k:"paket",l:"Paket / koli (isteğe bağlı)",tip:"number",val:d.paket||""},{k:"neden",l:"İade nedeni",tip:"select",opts:["Ürün kusurlu","Yanlış ölçü / ürün","Fazla geldi","Müşteri vazgeçti","Diğer"]},{k:"not",l:"Not (isteğe bağlı)",max:100}],ok:"↩️ İadeyi kaydet"});
  if(!f)return;
  var TS=firebase.database.ServerValue.TIMESTAMP,key=db.ref("urunler").push().key,ik=db.ref("dosyalar/"+d.id+"/iadeler").push().key,up={};
  var rec={musteri:d.musteri||"Etikete Bakınız",urun:d.urun||"Etikete Bakınız",kg:r3(f.kg),paket:+f.paket||0,tarih:bugun(),not:("↩️ İADE"+(d.isEmriNo?" ("+d.isEmriNo+")":"")+": "+f.neden+(f.not?" · "+f.not:"")).slice(0,190),adres:d.adres||"",haritaUrl:d.haritaUrl||"",ekleyen:ad(),ekleyenUid:user.uid,eklenmeTarihi:TS,durum:"hazir",iade:true,iadeKaynak:d.id};
  ["adresAd","urunAd"].forEach(function(k){if(d[k])rec[k]=d[k]});
  if(d.isEmriNo)rec.isEmriNo=d.isEmriNo;
  if(Array.isArray(d.stk)&&d.stk.length===1)rec.stk=d.stk; /* v264: stoktan satılan mal iade gelince «Stoğa geri koy» yapılabilsin */
  up["urunler/"+key]=rec;up["dosyalar/"+d.id+"/iadeler/"+ik]={kg:r3(f.kg),paket:+f.paket||0,neden:f.neden+(f.not?" · "+f.not:""),kim:ad(),zaman:TS,urun:key};
  await db.ref().update(up);
  if(d.isEmriId){try{await hrkYaz(d.isEmriId,{tur:"iade",kg:r3(f.kg)})}catch(er){}}
  toast("↩️ İade kaydedildi — "+fmt(r3(f.kg))+" kg Hazır ürünler'e alındı")};
HT.iade="↩️ İade aldı";
})();
