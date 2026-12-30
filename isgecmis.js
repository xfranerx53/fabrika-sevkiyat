/* isgecmis.js — (v301) 🕘 FİŞİN ALTINDA «KİM, NE ZAMAN, NE YAPTI» (sahibin isteği 30.12.2026: «üretim iş takip formunu kimin ne zaman yazdığı da görünsün, tam takır, tarihi saati dakikası ile»)
   Kaynak: isHareket/{iş} (her işlem zaten oraya yazılıyor) + başlama/ara (bas, calis) + irsaliye ve teslim onayı (urunler / dosyalar). Yeni veri YAZMAZ.
   isgHtml(e): isKart içinde, formun hemen altında. Kayıt ilk açılışta bir kez okunur; iş değişince yeniden okunur. Hareketi okuma izni olmayan (şoför) işin kendi üstündeki bilgileri görür.
   hrkAc («⋯ Diğer işlemler › 🕘 Geçmiş») de aynı listeyi (isgTopla) kullanır. */
(function(){
  var H={}; /* iş → {im: işin son hâli, v: hareketler, s: sevk kayıtları, y: okunuyor} */
  var E=function(x){return esc(x==null?"":x)},AD=function(k){return String(ASL[k]||(k==="bitti"?"BİTEN":k)||"").replace(/^[^\p{L}\p{N}]+/u,"")};
  window.isgTopla=function(e,v,S){
    var L=Object.keys(v||{}).map(function(k){return v[k]}).filter(function(x){return x&&x.tur});
    if(!L.some(function(x){return x.tur==="olustur"})&&e.eklenmeTarihi)L.push({tur:"olustur",kim:e.ekleyen,zaman:e.eklenmeTarihi,eski:1});
    if(!L.some(function(x){return x.tur==="ileri"})){var o=asOrd(e),V=L.slice();Object.keys(e.log||{}).forEach(function(k){var g=e.log[k]||{};
      if(V.some(function(x){return x.kimden===k&&Math.abs((x.zaman||0)-(g.zaman||0))<6e4}))return; /* aynı işlem «gönderdi / etiketsiz verdi» diye zaten yazılı */
      L.push({tur:"ileri",kimden:k,kime:o[o.indexOf(k)+1]||"",kg:g.kg,paket:g.paket,kim:g.kim,zaman:g.zaman,eski:1})})}
    if(e.aktarildi&&!e.stokG&&!L.some(function(x){return x.tur==="aktar"||x.tur==="elden"}))L.push({tur:"aktar",zaman:e.aktarTarih,kim:"",eski:1});
    /* kim ne zaman başladı / ara verdi. Devralma ve bitiş hareketlerde yazar */
    ["ekstruder","baski","kesim"].forEach(function(T){var D=Object.values((e.calis||{})[T]||{}).filter(function(x){return x&&+x.z0>0}).map(function(x){return{z0:+x.z0,z1:+x.z1,k:x.k,n:x.n}}),b=(e.bas||{})[T];
      if(b&&+b.z>0)D.push({z0:+b.z,z1:0,k:b.k});D.sort(function(x,y){return x.z0-y.z0});
      D.forEach(function(x,i){var o=D[i-1],s=D[i+1];if(!o||x.z0-o.z1>12e4)L.push({tur:"isBas",kimden:T,kim:x.k,zaman:x.z0});if(x.n==="b"&&x.z1&&(!s||s.z0-x.z1>12e4))L.push({tur:"isAra",kimden:T,kim:x.k,zaman:x.z1})})});
    (S||[]).forEach(function(u){if(u.irsaliyeTarihi&&u.teslimTur!=="elden")L.push({tur:"_tes",kim:u.irsaliyeCeken||u.teslimEden,zaman:u.irsaliyeTarihi,kg:u.kg,paket:u.paket});if(u.onayTarihi&&u.teslimTur!=="elden")L.push({tur:"_onay",kim:u.onaylayan,zaman:u.onayTarihi})});
    return L.sort(function(a,b){return(a.zaman||0)-(b.zaman||0)})};
  function ne(x){var a=AD(x.kimden),k=AD(x.kime),t=x.tur;
    return t==="olustur"?"📝 Üretim iş takip formunu yazdı":t==="duzenle"?"✏️ Formu düzeltti"+(k&&k!==a?" → "+k:""):t==="isBas"?"▶ "+a+" başladı":t==="isAra"?"⏸ "+a+" ara verdi":t==="_tes"?"🚚 Teslim etti, irsaliyeyi yükledi":t==="_onay"?"✔️ Teslimi onayladı"
      :t==="ileri"?(x.kimden==="depo"?"📦 Depoya girişini yaptı":"✅ "+a+" bitti"+(k?" → "+k:"")):(HT[t]||t)+(k&&k!==a?" → "+k:"")}
  window.isgNe=ne;
  function satir(x){var m=[x.kg!=null&&+x.kg?fmt(x.kg)+" kg":"",x.paket?fmt(x.paket)+" paket":"",x.adet?x.adet+" etiket":""].filter(Boolean).join(" · "),k=String(x.kim||"").trim(),r=k.match(/^(.*?)\s*\((.*)\)$/);
    return'<li'+(x.tur==="olustur"?' class="ilk"':"")+'><span><b>'+E(ne(x))+'</b>'+(m?' <i>'+E(m)+'</i>':"")+'<small>'+(r?E(r[1])+' <em>'+E(r[2])+'</em>':E(k||"—"))+'</small></span><time>'+(x.zaman?E(zamanTR(x.zaman)).replace(" ","<br>"):"—")+'</time></li>'}
  var imza=function(e){var o=Object.assign({},e);delete o._t;return JSON.stringify(o)};
  function sevkOf(e){var L=[];try{L=urunler.concat(dosya).filter(function(u){return u&&u.isEmriId===e.id})}catch(x){}return L}
  function oku(e){var id=e.id,h=H[id]=H[id]||{},im=imza(e);if(h.im===im||h.y)return;h.y=1;
    setTimeout(function(){var bit=function(v,S){h.y=0;h.im=im;if(v)h.v=v;h.s=S;var n=document.querySelectorAll('[data-isg="'+CSS.escape(id)+'"]');if(n.length){var t=html(e);n.forEach(function(x){if(x.outerHTML!==t)x.outerHTML=t})}};
      var yer=sevkOf(e),var_={};yer.forEach(function(u){var_[u.id]=1});
      var eksik=e.aktarildi?Object.keys(e.aktarKeys||{}).filter(function(k){return e.aktarKeys[k]!=="stok"&&!var_[k]}):[];
      Promise.all([db.ref("isHareket/"+id).once("value").then(function(s){return s.val()||{}}).catch(function(){return null})].concat(eksik.map(function(k){return db.ref("dosyalar/"+k).once("value").then(function(s){return s.val()}).catch(function(){return null})})))
        .then(function(R){bit(R[0],yer.concat(R.slice(1).filter(Boolean)))})},0)}
  function html(e){var h=H[e.id]||{},L=window.isgTopla(e,h.v,h.s),d=e.log&&e.log.depo&&Array.isArray(e.log.depo.kalem)?e.log.depo.kalem:null;
    return'<section class="isg" data-isg="'+E(e.id)+'"><h4>🕘 Kim, ne zaman, ne yaptı</h4><ol>'+L.map(satir).join("")+'</ol>'+(d&&d.length>1?'<p>Depoya giren: '+d.map(function(x,i){var c=icols(e)[i]||{};return E([i+1,c.en,c.boy].filter(function(v){return v!=null&&String(v).trim()!==""}).join(" - "))+": "+E(fmt(x&&x.kg))+" kg · "+E(fmt(x&&x.paket))+" paket"}).join("<br>")+'</p>':"")+'</section>'}
  window.isgHtml=function(e){if(!e||!e.id)return"";try{oku(e);return html(e)}catch(x){return typeof isLogHtml==="function"?isLogHtml(e):""}};
})();
