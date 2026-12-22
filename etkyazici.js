/* etkyazici.js (v187) — Direkt etiket basımı.
   Etiket, girilen mm ölçüsünde bitmap'e çevrilir ve Windows sürücüsü atlanarak yazıcının kendi diliyle
   (Godex EZPL, Zebra ZPL, TSC TSPL) PC'deki küçük "MAG Etiket Yazıcı Yardımcısı"na (http://127.0.0.1:9187) gönderilir.
   Yardımcı yoksa / kapalıysa eski Chrome yazdırması kullanılır (etiket.js). Ölçü sürücüden değil programdan gelir. */
(function(){
  var BASE="http://127.0.0.1:9187",SK="lblYz";
  var DEF={mod:"direkt",printer:"",lang:"ezpl",dpi:203,dark:8,speed:4,gap:3,ox:0,oy:0,inv:0,th:128,rowEnd:"cr"};
  var X=window.EtYz={};

  /* ---- Ayarlar (bu PC'de saklanır; hepsinin varsayılanı Godex G300 + 203 dpi) ---- */
  X.cfg=function(){var c={},k;for(k in DEF)c[k]=DEF[k];
    try{var s=JSON.parse(localStorage.getItem(SK)||"{}");for(k in DEF)if(s[k]!==undefined&&s[k]!==null&&s[k]!=="")c[k]=s[k]}catch(e){}
    ["dpi","dark","speed","gap","ox","oy","inv","th"].forEach(function(n){c[n]=Number(c[n]);if(!isFinite(c[n]))c[n]=DEF[n]});
    if(c.dpi<100||c.dpi>1200)c.dpi=203;return c};
  X.cfgSet=function(p){var c=X.cfg(),k;for(k in p)c[k]=p[k];try{localStorage.setItem(SK,JSON.stringify(c))}catch(e){}return c};
  X.dpmm=function(c){return(c||X.cfg()).dpi/25.4};

  /* ---- Yardımcı ile konuşma ---- */
  function tmo(ms){var ac=window.AbortController?new AbortController():null;if(ac)setTimeout(function(){ac.abort()},ms);return ac?ac.signal:undefined}
  function fx(path,opt,ms){opt=opt||{};opt.signal=tmo(ms||4000);opt.targetAddressSpace="loopback";opt.mode="cors";
    return fetch(BASE+path,opt).then(function(r){return r.json()})}
  /* İlk kullanımda Chrome "yerel ağa erişim" izni sorabilir: kullanıcı yanıtlayana kadar uzun bekle, sonra kısa */
  var OK="lblYzOk";
  function okBilgi(){try{return localStorage.getItem(OK)==="1"}catch(e){return false}}
  X.ping=function(){return fx("/ping",{},okBilgi()?1800:15000).then(function(j){if(j&&j.ok){try{localStorage.setItem(OK,"1")}catch(e){}return j}return null}).catch(function(){return null})};
  X.printers=function(){return fx("/printers",{},8000).then(function(j){return(j&&j.printers)||[]}).catch(function(){return[]})};
  X.raw=function(printer,bytes,doc){
    return fx("/raw?printer="+encodeURIComponent(printer)+"&doc="+encodeURIComponent(doc||"MAG etiket"),{method:"POST",headers:{"Content-Type":"application/octet-stream"},body:bytes},30000)};
  /* gdi: PNG'yi yardımcı, Windows sürücüsüne özel kağıt boyutuyla verir (RAW dili tutmazsa ikinci yol) */
  X.gdi=function(printer,cv,wmm,hmm,copies){
    return new Promise(function(ok,no){cv.toBlob(function(b){if(!b)return no(new Error("Görüntü oluşmadı"));
      fx("/gdi?printer="+encodeURIComponent(printer)+"&w="+wmm+"&h="+hmm+"&copies="+(copies||1),{method:"POST",headers:{"Content-Type":"image/png"},body:b},30000).then(ok,no)},"image/png")})};
  var LAB=/godex|zebra|zdesigner|tsc|label|etiket|argox|datamax|gprinter|xprinter|g300|g500|zt\d|gk\d|ttp/i;
  X.tahmin=function(list){var a=list.filter(function(p){return LAB.test(p.n)||LAB.test(p.d||"")});return(a[0]||{}).n||""};

  /* ---- Etiket DOM'u → 1 bit bitmap ---- */
  var CSSRE=/(^|[^\w-])\.(lb|qrc|qt|ls|lsr|lso|lhb|lhr|lbi|lbo)([^\w-]|$)/;
  function css(){var out=[];
    for(var i=0;i<document.styleSheets.length;i++){var rs;try{rs=document.styleSheets[i].cssRules}catch(e){continue}
      for(var j=0;j<rs.length;j++){var r=rs[j];
        if(r.type!==1)continue;var s=r.selectorText||"";
        if(s==="*"||(CSSRE.test(s)&&s.indexOf("#")<0))out.push(r.cssText)}}
    return out.join("\n").replace(/&/g,"&amp;").replace(/</g,"&lt;")}
  function toBits(cv,th,blackIs1){
    var w=cv.width,h=cv.height,d=cv.getContext("2d").getImageData(0,0,w,h).data,bpr=Math.ceil(w/8),b=new Uint8Array(bpr*h),x,y,i,l;
    if(!blackIs1)b.fill(255);
    for(y=0;y<h;y++)for(x=0;x<w;x++){i=(y*w+x)*4;l=(d[i]*299+d[i+1]*587+d[i+2]*114)/1000;
      if(l<th){if(blackIs1)b[y*bpr+(x>>3)]|=0x80>>(x&7);else b[y*bpr+(x>>3)]&=~(0x80>>(x&7))}}
    return{w:w,h:h,bpr:bpr,b:b}}
  function blank(wd,hd){var cv=document.createElement("canvas");cv.width=wd;cv.height=hd;var cx=cv.getContext("2d");cx.fillStyle="#fff";cx.fillRect(0,0,wd,hd);return cv}
  /* html: etiket.js'de fit() uygulanmış tek etiket HTML'i (.lb kökü) */
  X.canvasOf=function(html,wmm,hmm,c){
    c=c||X.cfg();var k=X.dpmm(c),wd=Math.round(wmm*k),hd=Math.round(hmm*k),pw=wmm*96/25.4,ph=hmm*96/25.4;
    var host=document.createElement("div");host.innerHTML=html;var el=host.firstElementChild;
    var xml=new XMLSerializer().serializeToString(el);
    var svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+wd+'" height="'+hd+'" viewBox="0 0 '+pw+' '+ph+'"><foreignObject x="0" y="0" width="'+pw+'" height="'+ph+'">'+
      '<div xmlns="http://www.w3.org/1999/xhtml" style="width:'+pw+'px;height:'+ph+'px;background:#fff;overflow:hidden"><style>'+css()+'</style>'+xml+'</div></foreignObject></svg>';
    return new Promise(function(ok,no){
      var im=new Image();im.onload=function(){var cv=blank(wd,hd);cv.getContext("2d").drawImage(im,Math.round(c.ox*k),Math.round(c.oy*k),wd,hd);ok(cv)};
      im.onerror=function(){no(new Error("Etiket görüntüsü oluşturulamadı"))};
      im.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg)})};

  /* ---- Yazıcı dilleri ---- */
  function A(s){var a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i)&255;return a}
  function cat(parts){var n=0,i,o,p;for(i=0;i<parts.length;i++)n+=parts[i].length;o=new Uint8Array(n);n=0;for(i=0;i<parts.length;i++){o.set(parts[i],n);n+=parts[i].length}return o}
  function hex(b){var t="",H="0123456789ABCDEF";for(var i=0;i<b.length;i++)t+=H[b[i]>>4]+H[b[i]&15];return t}
  /* r: toBits sonucu. wmm/hmm etiket ölçüsü (mm). copies: aynı etiketten kaç tane */
  X.encode=function(r,wmm,hmm,copies,c){
    c=c||X.cfg();copies=Math.max(1,Math.min(999,copies|0||1));var lang=c.lang,CR="\r",i,p;
    if(lang==="zpl"){
      return A("^XA"+CR+"^PW"+r.w+CR+"^LL"+r.h+CR+"^LH0,0"+CR+"^PR"+Math.max(1,c.speed|0)+CR+"~SD"+Math.round(c.dark*30/19)+CR+"^FO0,0^GFA,"+r.b.length+","+r.b.length+","+r.bpr+","+hex(r.b)+"^FS"+CR+"^PQ"+copies+CR+"^XZ"+CR)}
    if(lang==="tspl"){
      var h=A("SIZE "+wmm+" mm,"+hmm+" mm"+CR+"GAP "+c.gap+" mm,0 mm"+CR+"DENSITY "+Math.round(c.dark*15/19)+CR+"SPEED "+c.speed+CR+"DIRECTION 0"+CR+"REFERENCE 0,0"+CR+"CLS"+CR+"BITMAP 0,0,"+r.bpr+","+r.h+",0,");
      return cat([h,r.b,A(CR+"PRINT 1,"+copies+CR)])}
    /* EZPL (Godex): ^Q boy,boşluk ; ^W en ; ~G grafik kipinde her satır "G"+bayt sayısı+veri ; E = bas */
    var rowEnd=c.rowEnd==="crlf"?"\r\n":(c.rowEnd==="yok"?"":"\r");
    var head=A("^Q"+Math.round(hmm)+","+c.gap+",0"+CR+"^W"+Math.round(wmm)+CR+"^H"+c.dark+CR+"^S"+c.speed+CR+"^P1"+CR+"^C"+copies+CR+"^R0"+CR+"~Q+0"+CR+"~G"+CR);
    var parts=[head],re=A(rowEnd);
    for(i=0;i<r.h;i++){p=new Uint8Array(2+r.bpr+re.length);p[0]=71;p[1]=r.bpr;p.set(r.b.subarray(i*r.bpr,(i+1)*r.bpr),2);p.set(re,2+r.bpr);parts.push(p)}
    parts.push(A("E"+CR));return cat(parts)};
  /* siyah=1: EZPL ve ZPL (varsayılan). TSPL'de siyah=0. "inv" ters çevirir. */
  X.blackIs1=function(c){var base=c.lang!=="tspl";return c.inv?!base:base};

  /* ---- Bir etiket → baytlar ---- */
  X.job=function(html,wmm,hmm,copies,c){c=c||X.cfg();
    return X.canvasOf(html,wmm,hmm,c).then(function(cv){var r=toBits(cv,c.th,X.blackIs1(c));return{bytes:X.encode(r,wmm,hmm,copies,c),cv:cv,r:r}})};

  /* ---- Test etiketi (ölçü: wmm×hmm, bölme: sütun sayısı) ---- */
  X.testCanvas=function(wmm,hmm,cols,c){
    c=c||X.cfg();var k=X.dpmm(c),wd=Math.round(wmm*k),hd=Math.round(hmm*k),cv=blank(wd,hd),x=cv.getContext("2d"),i,cw=wd/cols;
    x.fillStyle="#000";x.strokeStyle="#000";x.lineWidth=Math.max(2,Math.round(0.5*k));
    for(i=0;i<cols;i++){var L=i*cw;
      x.strokeRect(L+x.lineWidth,x.lineWidth,cw-2*x.lineWidth,hd-2*x.lineWidth);
      x.fillRect(L+x.lineWidth*2,x.lineWidth*2,Math.round(Math.min(cw,hd)*0.25),Math.round(Math.min(cw,hd)*0.25));
      x.beginPath();x.moveTo(L+cw,hd);x.lineTo(L+cw*0.5,hd*0.45);x.stroke();
      x.font="900 "+Math.max(10,Math.round(cw*0.16))+"px Arial";x.textAlign="center";x.textBaseline="middle";
      x.fillText("TEST",L+cw*0.6,hd*0.18);x.fillText(Math.round(wmm/cols*10)/10+"×"+hmm,L+cw/2,hd*0.34)}
    return cv};
  X.test=function(wmm,hmm,cols,c){c=c||X.cfg();
    var cv=X.testCanvas(wmm,hmm,cols,c),r=toBits(cv,c.th,X.blackIs1(c));return{bytes:X.encode(r,wmm,hmm,1,c),cv:cv,r:r}};
  X._toBits=toBits;

  /* ---- Yazıcıyı bul: seçili / otomatik tahmin ---- */
  function yaziciBul(c){
    if(c.printer)return Promise.resolve(c.printer);
    return X.printers().then(function(l){var t=X.tahmin(l);if(t)X.cfgSet({printer:t});return t})}
  function gonder(pr,cv,bytes,wmm,hmm,n,c){
    var p=c.lang==="gdi"?X.gdi(pr,cv,wmm,hmm,n):X.raw(pr,bytes,"MAG etiket");
    return p.then(function(r){if(!r||!r.ok)throw new Error((r&&r.err)||"Yazıcı yanıt vermedi");return r})}

  /* items:[{h:"<div class=lb…>",n:adet}] — wmm×hmm etiket (sayfa) ölçüsü.
     Dönüş: {ok:true,n} | {ok:false,fallback:true} (yardımcı yok → Chrome ile bas) | {ok:false,err} (yardımcı var ama yazdıramadı) */
  X.bas=function(items,wmm,hmm){
    var c=X.cfg();if(c.mod!=="direkt")return Promise.resolve({ok:false,fallback:true,why:"mod"});
    return X.ping().then(function(p){
      if(!p)return{ok:false,fallback:true,why:"yardimci"};
      return yaziciBul(c).then(function(pr){
        if(!pr)return{ok:false,err:"Yazıcı seçilmedi. 'Yazıcı ayarı' bölümünden yazıcıyı seçin."};
        var seq=Promise.resolve(),n=0;
        items.forEach(function(it){seq=seq.then(function(){var k=Math.max(1,it.n|0);
          return X.job(it.h,wmm,hmm,k,c).then(function(j){return gonder(pr,j.cv,j.bytes,wmm,hmm,k,c)}).then(function(){n++})})});
        return seq.then(function(){return{ok:true,n:n,printer:pr}})
      })
    }).catch(function(e){return{ok:false,err:(e&&e.message)||String(e)}})};

  /* Test baskısı: sz={w,h,sm} (etiket.js cfgRead). Küçükte 3 sütun, büyükte 1. */
  X.testBas=function(sz){
    var c=X.cfg(),w=sz.w,h=sz.h,cols=sz.sm?3:1;
    return X.ping().then(function(p){
      if(!p)throw new Error("Yardımcı çalışmıyor (kurulu değil ya da kapalı).");
      return yaziciBul(c)}).then(function(pr){
      if(!pr)throw new Error("Yazıcı seçilmedi.");
      var t=X.test(w,h,cols,c);return gonder(pr,t.cv,t.bytes,w,h,1,c)})};

  /* ---- Arayüz (index.html #lbYz) ---- */
  X.ui=function(){
    var d=document.getElementById("lbYz");if(!d)return;
    var st=document.getElementById("lbYzSt"),pr=document.getElementById("lbYzPr"),ms=document.getElementById("lbYzMsg");
    function doldur(){var c=X.cfg();d.querySelectorAll("[data-yz]").forEach(function(e){e.value=String(c[e.dataset.yz])})}
    function yaz(t,ren){st.textContent=t;st.style.color=ren||""}
    function liste(l){var c=X.cfg(),sec=c.printer||X.tahmin(l);
      pr.innerHTML='<option value="">— seçin —</option>'+l.map(function(p){return'<option value="'+String(p.n).replace(/&/g,"&amp;").replace(/"/g,"&quot;")+'">'+String(p.n).replace(/&/g,"&amp;").replace(/</g,"&lt;")+'</option>'}).join("");
      if(sec){pr.value=sec;if(pr.value!==sec)pr.value="";else if(!c.printer)X.cfgSet({printer:sec})}}
    X.durum=function(){doldur();var c=X.cfg();
      if(c.mod!=="direkt"){yaz("· Chrome yazdırma","#64748b");return Promise.resolve()}
      yaz("· kontrol ediliyor…","#64748b");
      return X.ping().then(function(p){
        var ind=document.getElementById("lbYzIn");
        if(!p){yaz("· ⚠️ bu bilgisayarda yardımcı kurulu değil (Chrome ile basılır)","#b45309");
        /* v224: ayar bölümü yalnız Windows bilgisayarda ve günde bir kez kendiliğinden açılır (telefonda yazıcı yardımcısı zaten kurulmaz) */
        var bgn=new Date().toDateString(),acl=false;try{acl=/Windows/.test(navigator.userAgent)&&localStorage.getItem("etkYrdGun")!==bgn;if(acl)localStorage.setItem("etkYrdGun",bgn)}catch(e){}
        if(acl){d.open=true;var po=d.parentElement&&d.parentElement.closest("details");if(po)po.open=true}ind.style.outline="3px solid #f59e0b";ms.textContent="Bu bilgisayara bir kez kurmak için ⬇️ Yardımcıyı indir'e basın, inen dosyayı çift tıklayın. Kurulana kadar Chrome yazdırması kullanılır.";return}
        ind.style.outline="";ms.textContent="";return X.printers().then(function(l){liste(l);var c2=X.cfg();yaz(c2.printer?"· ✅ hazır ("+c2.printer+")":"· ⚠️ yazıcı seçin",c2.printer?"#16a34a":"#b45309")})})};
    if(!d.dataset.bagli){d.dataset.bagli="1";
      d.addEventListener("change",function(ev){var e=ev.target;
        if(e.id==="lbYzMod"){X.cfgSet({mod:e.value});X.durum();return}
        if(e.id==="lbYzPr"){X.cfgSet({printer:e.value});X.durum();return}
        if(e.dataset&&e.dataset.yz){var v=e.value,k=e.dataset.yz;if(e.type==="number"||/^(dpi|dark|speed|gap|ox|oy|inv|th)$/.test(k))v=Number(String(v).replace(",","."));var o={};o[k]=v;X.cfgSet(o)}});
      document.getElementById("lbYzYenile").onclick=function(){X.durum()};
      document.getElementById("lbYzIn").onclick=function(){
        ms.textContent="⬇️ Hazırlanıyor…";
        fetch("yazici/kur.json?t="+Date.now(),{cache:"no-store"}).then(function(r){return r.json()}).then(function(j){
          var b=new Blob([j.icerik],{type:"application/octet-stream"}),a=document.createElement("a");
          a.href=URL.createObjectURL(b);a.download=j.ad;document.body.appendChild(a);a.click();
          setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},4000);
          ms.textContent="⬇️ "+j.ad+" indi. Chrome 'tehlikeli olabilir' derse «Sakla»ya basın; sonra dosyayı çift tıklayın (Windows 'korudu' derse «Ek bilgi» → «Yine de çalıştır»)."
        }).catch(function(e){ms.textContent="⚠️ İndirilemedi: "+((e&&e.message)||e)})};
      document.getElementById("lbYzTest").onclick=function(){
        var sz=window.etiketBoyut&&window.etiketBoyut();if(!sz)return;
        ms.textContent="🖨️ Test gönderiliyor…";
        X.testBas(sz).then(function(){ms.textContent="✅ Test yazıcıya gönderildi ("+sz.w+" × "+sz.h+" mm). Çıkan etiketi kontrol edin."},function(e){ms.textContent="⚠️ "+((e&&e.message)||e)})}}
    X.durum()};
})();
