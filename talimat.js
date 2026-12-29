/* ===================== SEVKİYAT TALİMATLARI =====================
   Yönetici / Depo Görevlisi / Muhasebe sevkiyat sorumlularına iş (talimat) verir: "A fabrikasından masura alınacak".
   Sevkiyat sorumlusu kendine verilenleri (veya "herkese" verilenleri) görür ve "Yaptım" der.
   v282 (sahibin isteği 28.12.2026): «Yaptım» derken fotoğraf eklenebilir (isteğe bağlı, en çok 6) → sevkTalimat/{id}/yapFoto; talimatla birlikte Dosyalar'a (dosyaFoto/{id}/yapFoto) ve PDF'e geçer.
   Veri yolu: sevkTalimat/{id}  (app.js'teki db, user, rec, isAdmin, $, esc, toast, errText ortak kullanılır) */
(function(){
  var ref=null,yuk=false,L=[],FM=6,TF=[],sek="bek";
  var rolSor=function(){return !!(rec&&rec.rol==="Sevkiyat Sorumlusu")};
  var canAta=function(){return !!(rec&&rec.onay&&(isAdmin()||rec.rol==="Depo Görevlisi"||rec.rol==="Muhasebe"))}; /* rules.json sevkTalimat ile aynı */
  var benim=function(x){return x.hedefUid==="*"||(user&&x.hedefUid===user.uid)};
  var gorunur=function(x){return canAta()||isAdmin()||!rolSor()||benim(x)};
  var yapabilir=function(x){return isAdmin()||(rolSor()&&benim(x))};
  var silebilir=function(x){return isAdmin()||(user&&x.atayanUid===user.uid&&canAta())};
  var zm=function(t){return t?new Date(+t).toLocaleString("tr-TR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit",timeZone:"Europe/Istanbul"}):""};
  var hedefTxt=function(x){return x.hedefUid==="*"?"Tüm sevkiyat sorumluları":(x.hedefAd||"?")};

  var fl=function(x,y){var v=y?x.yapFoto:x.fotolar;return(Array.isArray(v)?v:Object.values(v||{})).filter(function(s){return typeof s==="string"&&s.indexOf("data:image/jpeg;base64,")===0})};
  function fotoHtml(x,y){var f=fl(x,y);return f.length?(y?'<div class="sub" style="margin-top:6px;font-weight:700;color:#16a34a">📷 Yapınca çekilen</div>':"")+'<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:6px">'+f.map(function(s,i){return '<div class="fth"><img src="'+s+'" alt="Foto '+(i+1)+'" data-z="'+i+'"'+(y?' data-yf="1"':"")+' data-id="'+esc(x.id)+'" style="height:80px"></div>'}).join("")+'</div>':""}
  function adrHtml(x){if(!x.adres&&!x.haritaUrl)return"";
    return '<div class="sub" style="font-size:15px;color:#334155;margin-top:4px">📍 '+(x.adresAd?'<b>'+esc(x.adresAd)+'</b> · ':"")+esc(x.adres||"")+'</div><button class="btn b7 sm" style="width:auto;margin:4px 0 0" data-a="harita" data-id="'+esc(x.id)+'">🗺️ Harita / Yol tarifi</button>'}
  var yas=function(x){return Math.floor((Date.now()-x.zaman)/864e5)};
  function kart(x,bitti){
    var b="";
    if(!bitti&&yapabilir(x))b+='<button class="btn b3 sm" style="width:auto;margin:6px 6px 0 0" data-a="yap" data-id="'+esc(x.id)+'">✓ Yaptım</button>';
    if(bitti&&yapabilir(x)&&(isAdmin()||x.yapanUid===(user&&user.uid)))b+='<button class="btn bgeri sm" style="width:auto;margin:6px 6px 0 0" data-a="geri" data-id="'+esc(x.id)+'">↩ Geri al</button>';
    if(bitti&&isAdmin())b+='<button class="btn b4 sm" style="width:auto;margin:6px 6px 0 0" data-a="dosya" data-id="'+esc(x.id)+'">📁 Dosyalara ekle</button>';
    if(silebilir(x))b+='<button class="btn b7 sm" style="width:auto;margin:6px 6px 0 0" data-a="duzenle" data-id="'+esc(x.id)+'">✏ Düzenle</button>';
    if(silebilir(x))b+='<button class="btn b5 sm" style="width:auto;margin:6px 0 0" data-a="sil" data-id="'+esc(x.id)+'">🗑 Sil</button>';
    return '<div class="item c" style="border-left-color:'+(bitti?"#16a34a":"#f59e0b")+'">'+
      '<b style="font-size:17px;white-space:pre-wrap">'+(bitti?"✓ ":"")+esc(x.metin)+'</b>'+
      '<div class="sub">yazan: '+esc(x.atayan||"-")+' · '+esc(zm(x.zaman))+(!bitti&&yas(x)>1?' · <b style="color:#dc2626">'+yas(x)+' gündür bekliyor</b>':"")+'</div>'+adrHtml(x)+fotoHtml(x)+
      (bitti?'<div class="sub" style="color:#16a34a;font-weight:700">Yapan: '+esc(x.yapan||"-")+' · '+esc(zm(x.yapilmaZaman))+'</div>'+fotoHtml(x,1):'')+
      (b?'<div>'+b+'</div>':'')+'</div>';
  }
  function ciz(){
    var k=$("talKart");if(!k)return;
    var V=L.filter(gorunur),acik=V.filter(function(x){return x.durum!=="yapildi"}).sort(function(a,b){return a.zaman-b.zaman}),
        bit=V.filter(function(x){return x.durum==="yapildi"}).sort(function(a,b){return (b.yapilmaZaman||b.zaman)-(a.yapilmaZaman||a.zaman)});
    $("talYeni").classList.toggle("hide",!canAta());
    $("talH").textContent="📋 TALİMATLAR"+(acik.length?" ("+acik.length+" bekliyor)":"");
    $("vtT").innerHTML='<i class="em">📋 </i>TALİMAT'+(acik.length?" ("+acik.length+")":"");
    $("talTB").textContent="⏳ BEKLEYENLER"+(acik.length?" ("+acik.length+")":"");
    $("talTA").textContent="✓ TAMAMLANANLAR"+(bit.length?" ("+bit.length+")":"");
    $("talTB").classList.toggle("on",sek==="bek");$("talTA").classList.toggle("on",sek==="bit");
    $("talList").innerHTML=sek==="bek"
      ?(acik.length?acik.map(function(x){return kart(x,false)}).join(""):'<div class="sub" style="padding:10px 0;text-align:center">Bekleyen talimat yok.</div>')
      :(bit.length?bit.map(function(x){return kart(x,true)}).join(""):'<div class="sub" style="padding:10px 0;text-align:center">Tamamlanan talimat yok.</div>');
  }
  window.talSek=function(s){sek=s==="bit"?"bit":"bek";ciz()}; /* bildirimden: «talimat yapıldı» → Tamamlananlar */
  $("talTB").onclick=function(){sek="bek";ciz()};
  $("talTA").onclick=function(){sek="bit";ciz()};
  window.talBaslat=function(){
    window.talDurdur();
    if(!rec||!rec.onay||!tahGor())return; /* sevkiyat yetkisi veya "tah" izni (Muhasebe) */
    ref=db.ref("sevkTalimat").orderByChild("zaman").limitToLast(150);
    ref.on("value",function(s){var v=s.val()||{};L=Object.keys(v).map(function(k){return Object.assign({id:k},v[k])});yuk=true;ciz();if(window.panoYenile)window.panoYenile()},
      function(e){toast("Talimatlar okunamadı: "+errText(e)+" (Firebase kuralını güncellediniz mi?)")});
  };
  /* yönetici panosu (pano.js): bekleyen talimatlar; veri henüz gelmediyse null */
  window.talOzet=function(){return(rec&&rec.onay&&yuk)?L.filter(gorunur).filter(function(x){return x.durum!=="yapildi"}).sort(function(a,b){return a.zaman-b.zaman}):null};
  window.talDurdur=function(){if(ref){ref.off();ref=null}L=[];yuk=false;var l=$("talList");if(l)l.innerHTML="";var v=$("vtT");if(v)v.innerHTML='<i class="em">📋 </i>TALİMAT'};

  $("talList").onclick=async function(e){
    var im=e.target.closest("img[data-z]");
    if(im){var t=L.find(function(y){return y.id===im.dataset.id});if(t&&window.fvAc)window.fvAc(fl(t,im.dataset.yf)[+im.dataset.z]);return}
    var b=e.target.closest("button[data-a]");if(!b)return;
    var id=b.dataset.id,x=L.find(function(y){return y.id===id});if(!x)return;
    try{
      if(b.dataset.a==="harita"){haritaAc(safeUrl(x.haritaUrl||""),x.adres||x.adresAd||"")}
      else if(b.dataset.a==="duzenle"){ac(x)}
      else if(b.dataset.a==="yap"){
        if(!yapabilir(x))return;
        yapId=id;$("talOnMetin").textContent=x.metin||"";YF=fl(x,1).slice(0,FM);yfCiz();$("talOnE").textContent="";$("dTalOn").showModal(); /* onay ekranı: «Evet, yaptım» denmeden kayıt yazılmaz */
      }else if(b.dataset.a==="dosya"){
        if(!isAdmin())return;
        if(confirm("Bu talimat Dosyalar bölümüne taşınsın mı?\n(Tamamlananlar listesinden kalkar, Dosyalar'da görünür; yönetici geri çıkarabilir)"))await kayitDosyala("sevkTalimat",x,"talimat");
      }else if(b.dataset.a==="geri"){
        var g={};g["sevkTalimat/"+id+"/durum"]="bekliyor";await durBak("sevkTalimat/"+id,"yapildi");g["sevkTalimat/"+id+"/yapan"]=null;g["sevkTalimat/"+id+"/yapanUid"]=null;g["sevkTalimat/"+id+"/yapilmaZaman"]=null;
        await db.ref().update(g);
        if(window.bil)bil(["u_"+(x.atayanUid||"")],{t:"talimat",ik:"↩️",b:"↩️ Talimat tekrar bekliyor (geri alındı)",m:String(x.metin||"").slice(0,200),git:"tal"});
      }else if(b.dataset.a==="sil"&&confirm("Bu talimat silinsin mi?\n(Çöp kutusuna taşınır; yönetici geri yükleyebilir)")){
        /* v122: talimat da çöp kutusuna gider (önceden doğrudan siliniyordu) */
        var cp=false;try{cp=await silCop("sevkTalimat",id,"📋 "+String(x.metin||"").split("\n")[0].slice(0,100))}catch(er){await db.ref("sevkTalimat/"+id).remove()} /* kural yayınlanmadıysa eski yol */
        toast(cp?"Talimat silindi (Çöp kutusuna alındı)":"Talimat silindi");
        if(x.durum!=="yapildi")if(window.bil)bil(["sor"],{t:"talimat",ik:"🗑️",b:"🗑️ Talimat iptal edildi",m:String(x.metin||"").slice(0,200),git:"tal"});
      }
    }catch(err){toast(errText(err))}
  };

  /* «Yaptım» onay penceresi (dTalOn) */
  var yapId=null,YF=[],yfOku=0; /* YF: yapınca çekilen fotoğraflar; «geri al»dan sonra yeniden «Yaptım» denirse öncekiler hazır gelir */
  function yfCiz(){$("talOnFG").innerHTML=YF.map(function(s,i){return '<div class="fth"><img src="'+s+'" alt="Foto '+(i+1)+'" data-z="'+i+'"><button type="button" class="fx" data-x="'+i+'" aria-label="Kaldır">✖</button></div>'}).join("");
    $("talOnFS").textContent=yfOku>0?"Fotoğraf hazırlanıyor…":YF.length?YF.length+"/"+FM+" fotoğraf":"";$("talOnOk").disabled=yfOku>0;$("talOnOk").textContent=YF.length?"✓ Evet, yaptım (📷 "+YF.length+")":"✓ Evet, yaptım"}
  async function kucSig(u,B){for(var i=0;i<B.length;i++){var d=await kucult(u,B[i]);if(!d||d.length<290000)return d}return""} /* kural: bir fotoğraf en çok 300.000 karakter */
  function yfEkle(ev){var id=yapId,F=[].slice.call(ev.target.files);ev.target.value="";
    F.forEach(function(f){yfOku++;var bit=function(d){yfOku--;if(id===yapId){if(d){if(YF.length<FM)YF.push(d);else toast("En fazla "+FM+" fotoğraf eklenebilir.")}else toast("Bu fotoğraf okunamadı, yeniden deneyin.")}yfCiz()};
      var u=URL.createObjectURL(f);kucSig(u,[1100,900,720,560]).then(function(d){URL.revokeObjectURL(u);bit(d)},function(){URL.revokeObjectURL(u);bit("")})});yfCiz()}
  ["talOnCam","talOnGal"].forEach(function(i){$(i).onchange=yfEkle});
  $("talOnFG").onclick=function(e){var x=e.target.closest("[data-x]");if(x){YF.splice(+x.dataset.x,1);return yfCiz()}var z=e.target.closest("[data-z]");if(z&&window.fvAc)window.fvAc(YF[+z.dataset.z])};
  $("talOnX").onclick=function(){yapId=null;$("dTalOn").close()};
  $("talOnOk").onclick=async function(){
    var id=yapId,x=L.find(function(y){return y.id===id}),bt=$("talOnOk");
    if(!x||x.durum==="yapildi"||!yapabilir(x)){yapId=null;$("dTalOn").close();return}
    bt.disabled=true;$("talOnX").disabled=true;$("talOnE").textContent="";
    try{
      var F=YF.slice(0,FM);if(F.length)bt.textContent="Kaydediliyor…";await durBak("sevkTalimat/"+id,"bekliyor","yapan");F=F.length?await fotoHazirla(F):null;
      var u={};u["sevkTalimat/"+id+"/durum"]="yapildi";u["sevkTalimat/"+id+"/yapFoto"]=F;u["sevkTalimat/"+id+"/yapan"]=String((rec&&rec.ad)||"?").slice(0,100);u["sevkTalimat/"+id+"/yapanUid"]=user.uid;u["sevkTalimat/"+id+"/yapilmaZaman"]=firebase.database.ServerValue.TIMESTAMP; /* sunucu saati */
      await durBak("sevkTalimat/"+id,"bekliyor","yapan");await db.ref().update(u);
      yapId=null;$("dTalOn").close();toast("✓ Talimat yapıldı olarak işaretlendi");
      if(window.bil)bil(["u_"+(x.atayanUid||""),"yon"],{t:"talimat",ik:"✅",b:"✅ Talimat yapıldı — "+String((rec&&rec.ad)||""),m:String(x.metin||"").slice(0,200)+(F?" · 📷 "+F.length+" fotoğraf":""),git:"tal",r:"bit"});
    }catch(err){$("talOnE").textContent=errText(err)}
    $("talOnX").disabled=false;yfCiz();
  };

  function fCiz(){
    $("talFG").innerHTML=TF.map(function(s,i){return '<div class="fth"><img src="'+s+'" alt="Foto '+(i+1)+'" data-z="'+i+'"><button type="button" class="fx" data-x="'+i+'" aria-label="Kaldır">✖</button></div>'}).join("");
    $("talFS").textContent=TF.length?TF.length+"/"+FM+" fotoğraf":"";
  }
  $("talFG").onclick=function(e){
    var x=e.target.closest("[data-x]");if(x){TF.splice(+x.dataset.x,1);fCiz();return}
    var z=e.target.closest("[data-z]");if(z&&window.fvAc)window.fvAc(TF[+z.dataset.z])};
  function fEkle(files){
    Array.prototype.forEach.call(files,function(f){
      var r=new FileReader();
      r.onload=function(){sikistir(r.result,function(d){
        if(TF.length>=FM){toast("En fazla "+FM+" fotoğraf eklenebilir.");return}
        TF.push(d);fCiz()},640)};
      r.readAsDataURL(f)})}
  $("talGal").onchange=function(e){fEkle(e.target.files);e.target.value=""};
  $("talCam").onchange=function(e){fEkle(e.target.files);e.target.value=""};
  /* adres bloğu: ortak adrsec.js (kayıtlı adreslerden seç / link / açık adres / haritada seç) */
  var AS=adrSecKur("talAdrBox","tal"),mevcut=null;window.talAS=AS;
  function ac(x){
    mevcut=x||null;
    $("talE").textContent="";$("talMetin").value=x?x.metin:"";TF=[];fCiz();AS.doldur(x||{});
    $("talDH").textContent=x?"✏ Talimatı düzenle":"📋 Yeni Talimat";
    $("talFW").classList.toggle("hide",!!x); /* düzenlemede fotoğraf alanı yok: metin ve adres düzeltilir */
    $("dTal").dataset.tsk=x?x.id:"yeni";$("dTal").showModal();$("talMetin").focus();
  }
  if(window.taslakEk)taslakEk("dTal",{ad:"talimat",dugme:"talYeni",ozet:function(v){return v.f.talMetin&&v.f.talMetin[1]},al:function(){return TF.slice()},koy:function(v){TF=(v||[]).slice(0,FM);fCiz()}});
  $("talYeni").onclick=function(){ac(null)};
  $("talX").onclick=function(){$("dTal").close()};
  $("talOk").onclick=async function(){
    var m=$("talMetin").value.trim();
    if(!m){$("talE").textContent="Talimat metnini yazın.";return}
    var b=$("talOk");b.disabled=true;
    try{
      var adr=AS.oku();
      if(mevcut){
        /* düzenleme: metin + adres (silinen adres alanları kayıttan kalkar) */
        var p="sevkTalimat/"+mevcut.id+"/",u={};
        u[p+"metin"]=m.slice(0,500);
        ["adres","haritaUrl","adresAd"].forEach(function(f){u[p+f]=adr[f]!==undefined?adr[f]:null});
        if(m===mevcut.metin&&["adres","haritaUrl","adresAd"].every(function(f){return (adr[f]||"")===(mevcut[f]||"")})){$("talE").textContent="Değişiklik yapmadınız.";b.disabled=false;return}
        await durBak("sevkTalimat/"+mevcut.id);await db.ref().update(u);
        if(mevcut.durum!=="yapildi")if(window.bil)bil(["sor"],{t:"talimat",ik:"✏️",b:"✏️ Talimat değişti",m:m.slice(0,200)+(adr.adresAd||adr.adres?" · 📍 "+(adr.adresAd||adr.adres):""),git:"tal"});
        $("dTal").close();toast("✓ Talimat düzeltildi");b.disabled=false;return;
      }
      var o={metin:m.slice(0,500),hedefUid:"*",hedefAd:"Tümü",atayanUid:user.uid,atayan:String((rec&&rec.ad)||"?").slice(0,100),zaman:firebase.database.ServerValue.TIMESTAMP,durum:"bekliyor"}; /* sunucu saati: telefon saati yanlış olsa da doğru güne düşer */
      /* liste için küçük önizleme kayıtta, tam boy fotoğraf fotoTam'da (Sevkiyat ile aynı yöntem) */
      if(TF.length)o.fotolar=await fotoHazirla(TF.slice(0,FM));
      Object.assign(o,adr);
      await db.ref("sevkTalimat").push(o);
      $("dTal").close();toast("✓ Talimat verildi");
      if(window.bil)bil(["sor"],{t:"talimat",ik:"📋",b:"📋 Yeni talimat",m:m.slice(0,200)+(o.adresAd||o.adres?" · 📍 "+(o.adresAd||o.adres):"")+(TF.length?" · 📷 "+TF.length+" fotoğraf":""),git:"tal"});
    }catch(err){$("talE").textContent=errText(err)}
    b.disabled=false;
  };
})();
