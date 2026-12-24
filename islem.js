/* ===================== v184: İŞLEM GEÇMİŞİ + GERİ AL (yalnız yönetici görür) =====================
   Programdaki HER kayıt işlemi (set / update / remove / transaction) burada yakalanır: hangi yol, ESKİ değer, YENİ değer,
   kim, ne zaman, hangi ekranda. Kayıt sunucuya ulaşınca "islemler/{anahtar}" altına bir satır yazılır.
   Yönetici ⚙️ Ayarlar › 🕘 İşlem geçmişi'nden herkesin işlemlerini görür ve istediğini tek tuşla geri alır.

   Eski değer nasıl alınır: yol telefonda zaten yüklüyse (ekranda dinleniyorsa) Firebase eski değeri ANINDA verir; kayıt hiç
   bekletilmez. Yüklü değilse önce okunur (en çok 2,5 sn), sonra kayıt yapılır; bu sırada sonraki kayıtlar sıraya girer
   (sıra bozulmaz). Okunamazsa (internet yok) işlem yine yapılır, yalnız «eski değer bilinmiyor» diye işaretlenir.

   Geri alma: grubun değişiklikleri SONDAN BAŞA eski değerlerine yazılır. Önce şu anki değer kontrol edilir; kayıt o işlemden
   sonra başkası tarafından değiştirildiyse yönetici uyarılır. Geri alma da bir işlem olarak kaydedilir (o da geri alınabilir).
   Kaydedilmeyenler: oturum/heartbeat, bildirimler, okundu bilgisi, denetim/hareket günlükleri, hata kayıtları, büyük fotoğraf
   dosyaları (fotoTam, dosyaFoto, dosyaPdf — bunların silinmesi zaten çöp kutusundan geri alınır). */
(function(){
  var RP;try{RP=firebase.database.Reference.prototype}catch(e){return}
  if(RP.__islem)return;RP.__islem=1;
  var HARIC=/^(islemler|oturum|bildirim|bildirimOku|denetim|isHareket|hata|ai|aiTaslak|adresOneri|fotoTam|dosyaFoto|dosyaPdf|mikroOzet|cariler|cariBakiye)(\/|$)/;
  var BUYUK=150000,BILINMEZ="§?";
  var oSet=RP.set,oUpd=RP.update,oRem=RP.remove,oTr=RP.transaction;
  var yolu=function(r){try{var u=r.toString(),b=r.root.toString();return decodeURIComponent(u.slice(b.length)).replace(/^\/+|\/+$/g,"")}catch(e){return ""}};
  var js=function(v){if(v===undefined)v=null;try{var s=JSON.stringify(v);return s.length>BUYUK?"§büyük":s}catch(e){return BILINMEZ}};
  /* kullanıcı eylemi grubu: aynı kişinin 2 sn içindeki kayıtları tek işlem sayılır */
  var gSay=0,gSon=0,gOn=Math.random().toString(36).slice(2,7),gZorla=null;
  function grup(){var n=Date.now();if(gZorla)return gZorla;if(n-gSon>2000)gSay++;gSon=n;return gOn+"-"+gSay}
  /* v185: ekran = açık bölüm (panel); eskiden «mod» (hep sevk/stok) yazılıyordu */
  function ekran(){var s="";try{if(typeof panel!=="undefined"&&panel)s=String(panel);else if(typeof mod!=="undefined"&&mod)s=String(mod)}catch(e){}
    try{var t=s==="is"?(typeof iTab!=="undefined"?iTab:""):s==="uretim"?(typeof uTab!=="undefined"?uTab:""):"";if(t)s+="/"+t}catch(e){}return s.slice(0,40)}
  /* yolun şu anki değeri: önbellekte varsa ANINDA (senkron) döner */
  function aninda(p){var v,ok=false;try{var q=firebase.database().ref(p).once("value",function(s){v=s.val();ok=true},function(){});if(q&&q.catch)q.catch(function(){}) /* v212: okuma izni yoksa sessiz (yazma yine yapılır) */}catch(e){}return ok?{v:v}:null}
  function okuBekle(p){return new Promise(function(res){var bitti=false;var t=setTimeout(function(){if(!bitti){bitti=true;res(null)}},2500);
    try{firebase.database().ref(p).once("value").then(function(s){if(!bitti){bitti=true;clearTimeout(t);res({v:s.val()})}},function(){if(!bitti){bitti=true;clearTimeout(t);res(null)}})}catch(e){bitti=true;clearTimeout(t);res(null)}})}
  function gunlukYaz(D,g,ek){
    try{if(!D.length||typeof user==="undefined"||!user)return;
      /* tek kayıt çok büyümesin (toplam ~1,5 MB): en büyük değerler «büyük» diye işaretlenir (o kısım geri alınamaz) */
      var top=0;D.forEach(function(x){top+=(x.o||"").length+(x.s||"").length});
      if(top>1500000){var L=[];D.forEach(function(x,i){L.push([i,"o",(x.o||"").length],[i,"s",(x.s||"").length])});L.sort(function(a,b){return b[2]-a[2]});
        for(var j=0;j<L.length&&top>1500000;j++){top-=L[j][2];D[L[j][0]][L[j][1]]="§büyük"}}
      var o={u:user.uid,k:String((typeof ad==="function"?ad():"")||"").slice(0,100),z:firebase.database.ServerValue.TIMESTAMP,g:g,e:ekran(),d:D.slice(0,400)};
      if(ek)Object.keys(ek).forEach(function(k){o[k]=ek[k]});
      var r=firebase.database().ref("islemler").push();oSet.call(r,o).catch(function(){})}catch(e){}}
  /* sıra: önbellekte olmayan bir yol okunurken sonraki kayıtlar bekler */
  var kuyruk=Promise.resolve(),bekleyen=0;
  function yakala(ref,degisim,calistir,ek){
    var D=degisim.filter(function(x){return x.p&&!HARIC.test(x.p)});
    if(!D.length||ek&&ek.atla)return calistir();
    var g=grup();
    var hepsi=function(){return D.every(function(x){var a=aninda(x.p);if(a){x.o=js(a.v);return true}return false})};
    var yaz=function(){var p;window.__eskiD=D;try{p=calistir()}finally{window.__eskiD=null} /* v231: kalici.js eski değerleri buradan alır */var son=D.map(function(x){return {p:x.p,o:x.o==null?BILINMEZ:x.o,s:x.s}});
      try{p.then(function(){gunlukYaz(son,g,ek&&ek.gunluk)},function(){})}catch(e){}return p};
    if(!bekleyen&&hepsi())return yaz();
    bekleyen++;
    D.forEach(function(x){x.o=null}); /* sırası gelince yeniden okunur (önceki bekleyen kayıtlar uygulanmış olur) */
    var sonuc=kuyruk.then(function(){
      return Promise.all(D.map(function(x){if(x.o!=null)return null;var a=aninda(x.p);if(a){x.o=js(a.v);return null}
        return okuBekle(x.p).then(function(r){x.o=r?js(r.v):BILINMEZ})}))}).then(function(){return{p:yaz()}}); /* v232: sıra, önceki kaydın sunucuya ULAŞMASINI beklemez (yola çıkması yeter; Firebase sırayı korur). Eskiden internetsizken ilk kayıt takılınca arkasındaki hiçbir kayıt yapılamıyordu. */
    kuyruk=sonuc.then(function(){},function(){}).then(function(){bekleyen--});
    return sonuc.then(function(x){return x.p})}
  RP.set=function(v){var r=this,a=arguments,p=yolu(r);return yakala(r,[{p:p,s:js(v)}],function(){return oSet.apply(r,a)})};
  RP.remove=function(){var r=this,a=arguments,p=yolu(r);return yakala(r,[{p:p,s:"null"}],function(){return oRem.apply(r,a)})};
  RP.update=function(v){var r=this,a=arguments,p=yolu(r);
    if(!v||typeof v!=="object")return oUpd.apply(r,a);
    var D=Object.keys(v).map(function(k){return {p:(p?p+"/":"")+String(k).replace(/^\/+|\/+$/g,""),s:js(v[k])}});
    return yakala(r,D,function(){return oUpd.apply(r,a)})};
  RP.transaction=function(fn){var r=this,a=Array.prototype.slice.call(arguments),p=yolu(r),son;
    if(HARIC.test(p)||typeof fn!=="function")return oTr.apply(r,a);
    var g=grup();a[0]=function(cur){son=cur;return fn(cur)};
    var pr=oTr.apply(r,a);
    try{pr.then(function(res){if(res&&res.committed)gunlukYaz([{p:p,o:js(son),s:js(res.snapshot.val())}],g)},function(){})}catch(e){}
    return pr};

  /* ====================== YÖNETİCİ EKRANI ====================== */
  var ETK={isEmirleri:"İş emri",isFiyat:"İş emri fiyatı",urunler:"Ürün",sevkAdresleri:"Adres",stokKalem:"Stok kalemi",stokHareket:"Stok hareketi",siparisler:"Sipariş",
    tahsilatlar:"Tahsilat",sevkTalimat:"Talimat",kullanicilar:"Kullanıcı",ayarlar:"Ayar",dosyalar:"Dosya",cop:"Çöp kutusu",maliyet:"Maliyet",
    granulKayit:"Granül kaydı",granulcular:"Granülcü",uretimOlay:"Üretim olayı",tedarikciler:"Tedarikçi",sevkSorumlulari:"Sevk sorumlusu",
    okumaAyar:"Okuma ayarı",fiyatlar:"Fiyat",etiketSablon:"Etiket şablonu",etiketGecmis:"Etiket geçmişi",musteriler:"Müşteri",
    musteriGorusme:"Müşteri görüşmesi",adresGizle:"Adres gizleme"};
  var ALAN={asama:"aşama",musteri:"müşteri",isAdi:"işin adı",siparis:"ölçüler",kg:"kg",en:"en",boy:"boy",mikron:"mikron",fiyat:"fiyat",fiyatS:"ölçü fiyatı",
    termin:"termin",spNo:"SP no",durum:"durum",not:"not",notU:"not",notB:"not",urunAdi:"ürün adı",formul:"formül",tik:"tik",log:"aşama kaydı",
    adet:"adet",paket:"paket",ad:"ad",rol:"rol",onay:"onay",yonetici:"yönetici",izin:"izin",baskiVar:"baskı",fx:"F/X",korona:"korona",renk:"renk"};
  var J=function(s){if(s==null||s===BILINMEZ||s==="§büyük")return undefined;try{return JSON.parse(s)}catch(e){return undefined}};
  function kisa(v){if(v===undefined)return"?";if(v===null)return"(yok)";if(typeof v==="boolean")return v?"evet":"hayır";
    if(typeof v==="number"){if(v>1e12&&v<2e12)try{return new Date(v).toLocaleString("tr-TR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}catch(e){}return String(v)}
    if(typeof v==="string"){var t=(typeof ASL!=="undefined"&&ASL[v])?ASL[v]:v;return t.length>40?t.slice(0,38)+"…":t}
    if(v&&v[".sv"])return"(saat)";var n=Object.keys(v).length;return "{"+n+" alan}"}
  function duz(v,on,out,d){if(v&&typeof v==="object"&&!v[".sv"]&&d<6){Object.keys(v).forEach(function(k){duz(v[k],on?on+"/"+k:k,out,d+1)});if(!Object.keys(v).length)out[on]=v}else out[on]=v;return out}
  function farklar(x){var o=J(x.o),s=J(x.s);
    if(x.o===BILINMEZ)return[{a:"",t:"eski değer bilinmiyor → "+kisa(s)}];
    if(o==null&&s!=null)return[{a:"",t:"➕ yeni kayıt"}];if(s==null&&o!=null)return[{a:"",t:"🗑 silindi"}];
    var A=duz(o,"",{},0),B=duz(s,"",{},0),L=[];
    Object.keys(Object.assign({},A,B)).forEach(function(k){if(JSON.stringify(A[k])!==JSON.stringify(B[k]))L.push({a:k,t:kisa(A[k])+" → "+kisa(B[k])})});return L}
  function kimlik(p,x){var sg=p.split("/"),n=sg[0],id=sg[1]||"",etk=ETK[n]||n,ad_="";
    var v=J(x.o)||J(x.s);
    try{if(n==="isEmirleri"||n==="isFiyat"){var e=(typeof isBulId==="function"&&isBulId(id))||{};ad_=e.no||(sg.length===2&&v&&v.no)||"";
        if(!ad_){var c=aninda("isEmirleri/"+id+"/no");ad_=(c&&c.v)||id}}
      else if(sg.length===2&&v&&typeof v==="object")ad_=v.no||v.ad||v.adi||v.musteri||v.cari||v.unvan||v.urunAdi||id;
      else ad_=id}catch(e){ad_=id}
    return {etk:etk,ad:ad_,alan:sg.slice(2).join("/")}}
  function alanAd(a){var sg=a.split("/"),o=[];sg.forEach(function(x,i){if(/^\d+$/.test(x)){if(sg[i-1]==="siparis"){o.pop();o.push((+x+1)+". ölçü")}else o.push((+x+1)+".")}else o.push(ALAN[x]||x)});return o.join(" › ")}
  function satirlar(gr){var L=[];gr.D.forEach(function(x){var k=kimlik(x.p,x);farklar(x).slice(0,10).forEach(function(f){
    var al=[k.alan,f.a].filter(Boolean).join("/");L.push("<b>"+esc(k.etk)+" "+esc(k.ad)+"</b>"+(al?" · "+esc(alanAd(al)):"")+": "+esc(f.t))})});return L}
  function ozet(gr){var S={};gr.D.forEach(function(x){var k=kimlik(x.p,x);S[k.etk+" "+k.ad]=1});var a=Object.keys(S);return a.slice(0,3).join(", ")+(a.length>3?" +"+(a.length-3):"")}
  var ham={},kisiler={};
  function gruplar(){var G={};Object.keys(ham).forEach(function(key){var r=ham[key];var id=r.u+"|"+(r.g||key);
    var g=G[id]||(G[id]={id:id,u:r.u,k:r.k,z:r.z,e:r.e,keys:[],D:[],ga:null,gc:r.gc||null});
    g.keys.push(key);g.z=Math.max(g.z||0,r.z||0);if(r.ga)g.ga=r.ga;if(r.gc)g.gc=r.gc;
    (Array.isArray(r.d)?r.d:Object.values(r.d||{})).forEach(function(x){g.D.push({p:x.p,o:x.o,s:x.s,zz:r.z,key:key})})});
    return Object.keys(G).map(function(k){var g=G[k];g.D.sort(function(a,b){return(a.zz||0)-(b.zz||0)});return g}).sort(function(a,b){return b.z-a.z})}
  var gun=3,secKisi="",ara="",ciziliyor=false;
  async function yukle(){var w=document.getElementById("igL");if(!w)return;w.innerHTML='<div class="mut">Yükleniyor…</div>';
    try{var s=await firebase.database().ref("islemler").orderByChild("z").startAt(Date.now()-gun*864e5).limitToLast(3000).once("value");ham=s.val()||{}}
    catch(e){w.innerHTML='<div class="mut">Okunamadı: '+esc(errText(e))+'</div>';return}
    kisiler={};Object.keys(ham).forEach(function(k){var r=ham[k];if(r&&r.u)kisiler[r.u]=r.k||r.u});
    var sel=document.getElementById("igKisi");if(sel){var v=sel.value;sel.innerHTML='<option value="">Herkes</option>'+Object.keys(kisiler).sort(function(a,b){return String(kisiler[a]).localeCompare(String(kisiler[b]),"tr")}).map(function(u){return '<option value="'+esc(u)+'">'+esc(kisiler[u])+'</option>'}).join("");sel.value=v}
    ciz();temizle()}
  function ciz(){var w=document.getElementById("igL");if(!w)return;var G=gruplar().filter(function(g){if(secKisi&&g.u!==secKisi)return false;
      if(ara){var t=(g.k+" "+ozet(g)+" "+satirlar(g).join(" ")).toLocaleLowerCase("tr");if(t.indexOf(ara)<0)return false}return true});
    if(!G.length){w.innerHTML='<div class="mut" style="padding:8px 0">Bu aralıkta işlem yok.</div>';return}
    var tarihOnce="";
    w.innerHTML=G.slice(0,400).map(function(g){var d=new Date(g.z||0),gt=d.toLocaleDateString("tr-TR",{weekday:"long",day:"2-digit",month:"long"}),
        st=d.toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit",second:"2-digit"}),L=satirlar(g),bil=g.D.some(function(x){return x.o===BILINMEZ||x.o==="§büyük"});
      var bas=gt!==tarihOnce?'<div class="igT">'+esc(gt)+'</div>':"";tarihOnce=gt;
      return bas+'<div class="igK'+(g.ga?" ga":"")+'"><div class="igU"><b>'+esc(st)+'</b> · <b>'+esc(g.k||"?")+'</b>'+(g.e?' <span class="mut">('+esc(g.e)+')</span>':"")+(g.gc?' <span class="igE">↩ geri alma işlemi</span>':"")+'</div>'
        +'<div class="igD">'+L.slice(0,3).join("<br>")+'</div>'
        +(L.length>3?'<details><summary>+'+(L.length-3)+' değişiklik daha</summary><div class="igD">'+L.slice(3,60).join("<br>")+(L.length>60?"<br>…":"")+'</div></details>':"")
        +(g.ga?'<div class="igE">✓ Geri alındı — '+esc(g.ga.k||"")+' · '+esc(new Date(g.ga.z||0).toLocaleString("tr-TR"))+'</div>'
          :'<button type="button" class="btn sm b2" data-igga="'+esc(g.id)+'">↩ Geri al</button>'+(bil?'<span class="mut" style="font-size:12px"> · bir kısmının eski değeri bilinmiyor</span>':""))+'</div>'}).join("")
      +(G.length>400?'<div class="mut">İlk 400 işlem gösteriliyor; kişi ya da arama ile daraltın.</div>':"")}
  function esit(a,b){if(b&&typeof b==="object"&&b[".sv"])return typeof a==="number";
    if(a&&b&&typeof a==="object"&&typeof b==="object"){var k=Object.keys(Object.assign({},a,b));return k.every(function(x){return esit(a[x]==null?null:a[x],b[x]==null?null:b[x])})}
    return (a==null?null:a)===(b==null?null:b)}
  async function geriAl(id){
    var g=gruplar().find(function(x){return x.id===id});if(!g||g.ga)return;
    var D=g.D.filter(function(x){return x.o!==BILINMEZ&&x.o!=="§büyük"}),atl=g.D.length-D.length;
    if(!D.length){alert("Bu işlemin eski değerleri kaydedilemediği için geri alınamıyor.");return}
    /* çakışma: her yolun şu anki değeri bu işlemin bıraktığı değerle aynı mı? */
    var sonS={};D.forEach(function(x){sonS[x.p]=x.s});var ck=[];
    for(var p in sonS){var cur;try{cur=(await firebase.database().ref(p).once("value")).val()}catch(e){cur=undefined}
      if(cur===undefined||!esit(cur,J(sonS[p])))ck.push(p)}
    var msg=g.k+" — "+new Date(g.z).toLocaleString("tr-TR")+"\n"+ozet(g)+"\n\nBu işlem geri alınsın mı? ("+D.length+" değişiklik eski haline döner)";
    if(atl)msg+="\n\n⚠ "+atl+" değişikliğin eski değeri bilinmiyor; onlar olduğu gibi kalır.";
    if(ck.length)msg+="\n\n⚠ DİKKAT: Bu kayıtlar o işlemden SONRA tekrar değiştirilmiş:\n"+ck.slice(0,6).map(function(p){var k=kimlik(p,{});return "• "+k.etk+" "+k.ad+(k.alan?" › "+alanAd(k.alan):"")}).join("\n")+"\nGeri alınırsa sonraki değişiklikler de kaybolur.";
    if(!confirm(msg))return;
    gZorla="ga-"+Date.now().toString(36);var hata=null;
    try{for(var i=D.length-1;i>=0;i--){var v=J(D[i].o);await firebase.database().ref(D[i].p).set(v===undefined?null:v)}}
    catch(e){hata=e}
    var gz=gZorla;setTimeout(function(){if(gZorla===gz)gZorla=null},2500);
    if(hata){alert("⚠ Geri alma yarıda kaldı: "+errText(hata)+"\nYapılan kısım İşlem geçmişinde «geri alma işlemi» olarak görünür.");gZorla=null;yukle();return}
    var up={};g.keys.forEach(function(k){up["islemler/"+k+"/ga"]={k:String(ad()).slice(0,100),z:firebase.database.ServerValue.TIMESTAMP}});
    try{await oUpd.call(firebase.database().ref(),up)}catch(e){}
    try{denetimYaz("geriAl",ozet(g),g.k+" kişisinin "+new Date(g.z).toLocaleString("tr-TR")+" işlemi geri alındı","islemler",g.keys[0])}catch(e){}
    gZorla=null;toast("↩ Geri alındı");setTimeout(yukle,600)}
  /* geri alma kayıtlarını işaretle: aynı grup kimliği "ga-" ile başlar */
  var oGunluk=gunlukYaz;gunlukYaz=function(D,g,ek){if(String(g).indexOf("ga-")===0){ek=Object.assign({},ek||{},{gc:1})}return oGunluk(D,g,ek)};
  /* 90 günden eski kayıtları temizle (yönetici açtığında, günde bir) */
  async function temizle(){try{var k="igTem",n=Date.now();if(+(localStorage.getItem(k)||0)>n-864e5)return;localStorage.setItem(k,String(n));
    var s=await firebase.database().ref("islemler").orderByChild("z").endAt(n-90*864e5).limitToFirst(500).once("value"),up={};
    s.forEach(function(c){up["islemler/"+c.key]=null});if(Object.keys(up).length)await oUpd.call(firebase.database().ref(),up)}catch(e){}}
  /* Ayarlar'a bölüm */
  function kur(){var d=document.getElementById("dAyar");if(!d||document.getElementById("igW"))return;
    var s=document.createElement("details");s.className="ayB ayAdm";s.dataset.ay="ig";s.id="igW";
    s.innerHTML='<summary>🕘 İşlem geçmişi ve geri al</summary><div class="ayI">'
      +'<div class="mut" style="font-size:13px;margin-bottom:8px">Herkesin yaptığı her kayıt işlemi burada. Yanlış yapılan bir işlemi «↩ Geri al» ile eski haline döndürebilirsiniz. Kayıtlar 90 gün saklanır.</div>'
      +'<div class="igF"><select id="igKisi"><option value="">Herkes</option></select><select id="igGun"><option value="1">Son 1 gün</option><option value="3" selected>Son 3 gün</option><option value="7">Son 7 gün</option><option value="30">Son 30 gün</option><option value="90">Son 90 gün</option></select></div>'
      +'<input id="igAra" placeholder="Ara: kişi, MG no, müşteri, alan…" style="margin:6px 0">'
      +'<button type="button" class="btn sm b6" id="igYen" style="margin:0 0 8px">⟳ Yenile</button><div id="igL"></div></div>';
    var yer=d.querySelector('[data-ay="kul"]');if(yer)yer.before(s);else d.appendChild(s);
    s.addEventListener("toggle",function(){if(s.open)yukle()});
    s.querySelector("#igKisi").onchange=function(){secKisi=this.value;ciz()};
    s.querySelector("#igGun").onchange=function(){gun=+this.value||3;yukle()};
    var tm;s.querySelector("#igAra").oninput=function(){var v=this.value;clearTimeout(tm);tm=setTimeout(function(){ara=v.trim().toLocaleLowerCase("tr");ciz()},250)};
    s.querySelector("#igYen").onclick=yukle;
    s.addEventListener("click",function(e){var b=e.target.closest("[data-igga]");if(b){b.disabled=true;geriAl(b.dataset.igga).finally(function(){b.disabled=false})}});
    if(window.ayarAc){var o=window.ayarAc;window.ayarAc=function(k){o(k==="ig"?null:k);if(k==="ig"){s.open=true;try{s.scrollIntoView({block:"start"})}catch(e){}}}}}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",kur);else kur();
  window.islemGecmisi={yukle:yukle};
})();
