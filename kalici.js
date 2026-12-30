/* kalici.js — 📴 İNTERNETSİZ KAYIT KAYBOLMAZ (v231)
   Firebase, internet yokken yapılan kaydı yalnız BELLEKTE tutar: uygulama kapanırsa kayıt (örn. şoförün imzalı irsaliye fotoğrafı) kaybolurdu.
   Burada sunucuya 1,5 sn içinde ulaşmayan her kayıt (set / update / remove) telefonun kendi deposuna (IndexedDB) da yazılır; ulaşınca silinir.
   Uygulama kapanıp açılırsa: aynı kişi girip internet gelince bekleyenler SIRAYLA yeniden gönderilir.
   Güvenlik: her yolun ESKİ değeri de saklanır. Sunucudaki değer o arada başkası tarafından değişmişse kayıt YAZILMAZ, kişiye söylenir.
   Sunucuda zaten varsa (cevap yolda kaybolmuş) sessizce silinir. Başka pencerede hâlâ açık olan oturumun kayıtlarına dokunulmaz.
   baglanti.js her kayıtta kalici.hazirla / kalici.izle çağırır; islem.js eski değerleri window.__eskiD ile verir. */
(function(){
  var SES=Math.random().toString(36).slice(2)+Date.now().toString(36),DEPO="bekleyen",dbP=null,sayi=0,izlenen=0,uyardi=0; /* izlenen: sunucuyu bekleyen önemli kayıt; sayi: bunlardan telefona yazılmış olan */
  var ATLA=/^(oturum|bildirim|bildirimOku|hata|islemler|ai|aiTaslak|denetim|mikroOzet|adresOneri|yardimSoru|vardiya)(\/|$)/;
  if(!window.indexedDB)return;
  function ac(){if(dbP)return dbP;dbP=new Promise(function(ok,no){var r=indexedDB.open("magKalici",1);
    r.onupgradeneeded=function(){r.result.createObjectStore(DEPO,{keyPath:"id",autoIncrement:true})};r.onsuccess=function(){ok(r.result)};r.onerror=function(){no(r.error)}});dbP.catch(function(){dbP=null});return dbP}
  function is(mod,f){return ac().then(function(d){return new Promise(function(ok,no){var t=d.transaction(DEPO,mod),q=f(t.objectStore(DEPO));t.oncomplete=function(){ok(q&&q.result)};t.onerror=t.onabort=function(){no(t.error)}})})}
  var ekle=function(v){return is("readwrite",function(s){return s.add(v)})},sil=function(id){return is("readwrite",function(s){return s.delete(id)})},hepsi=function(){return is("readonly",function(s){return s.getAll()})};
  try{if(navigator.locks)navigator.locks.request("magSes-"+SES,function(){return new Promise(function(){})})}catch(e){}
  function canli(){try{return navigator.locks.query().then(function(q){var o={};(q.held||[]).forEach(function(l){o[l.name]=1});return o},function(){return{}})}catch(e){return Promise.resolve({})}}

  var yolu=function(r){try{var u=r.toString(),b=r.root.toString();return decodeURIComponent(u.slice(b.length)).replace(/^\/+|\/+$/g,"")}catch(e){return ""}};
  function etiket(p){var s=p.split("/"),x;try{
    if(s[0]==="isEmirleri"||s[0]==="isFiyat"){x=(typeof isE!=="undefined"?isE:[]).find(function(j){return j.id===s[1]});return"İş emri"+(x?" "+x.no:"")}
    if(s[0]==="urunler"){x=(typeof urunler!=="undefined"?urunler:[]).find(function(u){return u.id===s[1]});return"Sevkiyat"+(x&&x.musteri?": "+x.musteri:"")}}catch(e){}
    return{tahsilatlar:"Tahsilat",sevkTalimat:"Talimat",stokKalem:"Stok",stokHareket:"Stok",siparisler:"Sipariş",granulKayit:"Granül",mesajKutu:"Mesaj",vardiyaTeslim:"Vardiya notu",arizaKayit:"Arıza",arizaFoto:"Fotoğraf",sevkAdresleri:"Adres",fotoTam:"Fotoğraf"}[s[0]]||"Kayıt"}

  function hazirla(op,ref,args){try{
    if(typeof user==="undefined"||!user)return null;if(op==="transaction")return ATLA.test(yolu(ref))?null:{tx:1};
    var p=yolu(ref),D=[],E={};(window.__eskiD||[]).forEach(function(x){E[x.p]=x.o});
    if(op==="update"){var v=args[0]||{};Object.keys(v).forEach(function(k){D.push([(p?p+"/":"")+String(k).replace(/^\/+|\/+$/g,""),v[k]])})}
    else D.push([p,op==="remove"?null:args[0]]);
    D=D.filter(function(x){return x[0]&&!ATLA.test(x[0])});if(!D.length)return null;
    return{v:{ses:SES,u:user.uid,z:Date.now(),d:D.map(function(x){return{p:x[0],s:JSON.stringify(x[1]===undefined?null:x[1]),o:E[x[0]]}})},id:0,bitti:false}}catch(e){return null}}
  function izle(k,p){if(!k||!p||!p.then)return;izlenen++;var az=function(){izlenen=Math.max(0,izlenen-1)};p.then(az,az);if(k.tx)return;var B=window.bagDurum&&bagDurum();
    var tm=setTimeout(function(){if(k.bitti)return;k.v.ad=etiket((k.v.d.find(function(x){return!/^fotoTam/.test(x.p)})||k.v.d[0]).p);
      ekle(k.v).then(function(id){k.id=id;if(k.bitti){sil(id).catch(function(){});return}sayi++;if(window.bagCiz)bagCiz();
        if(Date.now()-uyardi>15000&&window.bagDurum&&!bagDurum().bagli){uyardi=Date.now();if(typeof toast==="function")toast("📴 İnternet yok. Kaydınız telefonda saklandı; internet gelince kendiliğinden gönderilir.")}},function(){})},B&&!B.bagli?0:1500);
    var son=function(){if(k.bitti)return;k.bitti=true;clearTimeout(tm);if(k.id){sayi=Math.max(0,sayi-1);sil(k.id).catch(function(){});if(window.bagCiz)bagCiz()}};
    p.then(son,son)}

  /* ---------- yeniden gönderme ---------- */
  function duz(v){if(v===null||v===undefined)return null;if(typeof v!=="object")return v;if(v[".sv"])return v;var o={},n=0;Object.keys(v).sort().forEach(function(k){var x=duz(v[k]);if(x!==null){o[k]=x;n++}});return n?o:null}
  /* sv: yeni değerde sunucu saati varsa sunucudaki sayı kaydın yapıldığı andan sonraysa aynı kabul edilir */
  function esit(c,s,z){c=duz(c);s=duz(s);if(s&&typeof s==="object"&&s[".sv"])return typeof c==="number"&&c>=z-60000;if(c===null||s===null||typeof c!=="object"||typeof s!=="object")return c===s;
    var a=Object.keys(c),b=Object.keys(s);return a.length===b.length&&b.every(function(k){return k in c&&esit(c[k],s[k],z)})}
  var oku=function(p){return firebase.database().ref(p).once("value").then(function(s){return{v:s.val()}},function(){return null})};
  /* karar: "yaz" (up dolu) · "var" (zaten sunucuda) · "cakisma" */
  function karar(x,C){var up={},cak=false,n=0;x.d.forEach(function(d,i){var s=JSON.parse(d.s),c=C[i];
      if(c&&esit(c.v,s,x.z))return;
      if(s&&s[".sv"]&&typeof s[".sv"]==="object"&&x.d.some(function(q,j){return/^stokHareket\//.test(q.p)&&C[j]&&C[j].v!==null}))return; /* v264: artırma/azaltma; hareket satırı sunucudaysa miktar da işlenmiştir (hepsi tek seferde yazılır) */
      if(/^(fotoTam|dosyaFoto)\//.test(d.p)){if(!c||c.v===null){up[d.p]=s;n++}return}
      var bil=d.o!==undefined&&d.o!==null&&!/^§/.test(d.o);
      if(c&&(bil?!esit(c.v,JSON.parse(d.o),0):c.v!==null)){cak=true;return}
      up[d.p]=s;n++});
    return{k:cak?"cakisma":n?"yaz":"var",up:up}}
  var mesgul=false;
  async function gonder(){if(mesgul||typeof user==="undefined"||!user||typeof rec==="undefined"||!rec||rec.onay!==true||!window.bagDurum||!bagDurum().bagli)return;mesgul=true;
    try{var L=await hepsi(),K=await canli(),u=user.uid;L=(L||[]).filter(function(x){return x.ses!==SES&&x.u===u&&!K["magSes-"+x.ses]});if(!L.length)return;
      var ok=0,cak=[],red=[];
      for(var i=0;i<L.length;i++){var x=L[i];if(!user||user.uid!==u||!bagDurum().bagli)break;
        if(Date.now()-x.z>7*864e5){await sil(x.id);continue}
        var r=karar(x,await Promise.all(x.d.map(function(d){return oku(d.p)})));
        if(r.k==="cakisma"){cak.push(x);await sil(x.id);continue}
        if(r.k==="yaz"){try{await firebase.database().ref().update(r.up);if(!x.d.every(function(d){return/^fotoTam\//.test(d.p)}))ok++}catch(e){red.push(x)}}
        await sil(x.id)}
      if(ok)toast("✓ İnternet yokken yaptığınız "+ok+" kayıt şimdi gönderildi.");
      var S=cak.concat(red);if(S.length){var ad=S.map(function(x){return"• "+(x.ad||"Kayıt")+" ("+new Date(x.z).toLocaleString("tr-TR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})+")"}).join("\n");
        alert("İnternet yokken yaptığınız "+S.length+" kayıt gönderilemedi, çünkü o arada bu kayıt başkası tarafından değiştirilmiş:\n\n"+ad+"\n\nLütfen bakıp gerekiyorsa yeniden yapın.")}
    }catch(e){}finally{mesgul=false}}
  setInterval(gonder,5000);
  window.kalici={hazirla:hazirla,izle:izle,gonder:gonder,hepsi:hepsi,karar:karar,sayi:function(){return sayi},hepsiSakli:function(){return sayi>=izlenen},SES:SES};
})();
