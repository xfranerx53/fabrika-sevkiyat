var LG_A="data:image/png;base64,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",LG_B="data:image/png;base64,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";
(function(){
  var g=function(id){return document.getElementById(id)};
  var serbest=false,CK="lblCfg",SK="lblSm",RK="lblRot",RKS="lblRotS",cur=null,shared=null,eRef=null,tpl={},tplKey="",hist=[],tok=0;
  /* Ortak etiket ölçüsü: ayarlar/etiket (herkes için aynı) */
  window.etAyarBaslat=function(){window.etAyarDurdur();eRef=db.ref("ayarlar/etiket");
    eRef.on("value",function(sn){shared=sn.val()||null;if(g("lbDlg").open)ortGuncelle()},function(){})};
  window.etAyarDurdur=function(){if(eRef){eRef.off();eRef=null}shared=null};
  var SZK="lblSmSz",DK="lblSmDes";
  function cfgGet(){var d={w:100,h:80,mag:1,qr:1,kw:30,kh:50,smMag:0,rot:0,krot:0};try{var s=JSON.parse(localStorage.getItem(CK)||"{}");if(s.w>0)d.w=s.w;if(s.h>0)d.h=s.h;if(s.mag===0||s.mag===1)d.mag=s.mag;if(s.qr===0||s.qr===1)d.qr=s.qr}catch(e){}
    try{var z=JSON.parse(localStorage.getItem(SZK)||"{}");if(z.kw>=10)d.kw=z.kw;if(z.kh>=10)d.kh=z.kh}catch(e){}
    try{var sd=JSON.parse(localStorage.getItem(DK)||"{}");if(sd.mag===1)d.smMag=1}catch(e){}
    try{d.rot=localStorage.getItem(RK)==="1"?1:0;d.krot=localStorage.getItem(RKS)==="1"?1:0}catch(e){}
    if(shared&&(shared.rot===0||shared.rot===1))d.rot=shared.rot;
    if(shared&&(shared.krot===0||shared.krot===1))d.krot=shared.krot;
    if(shared&&shared.w>=20&&shared.h>=20){d.w=shared.w;d.h=shared.h;d.mag=shared.mag===0?0:1}
    if(shared&&shared.kw>=10&&shared.kh>=10){d.kw=shared.kw;d.kh=shared.kh}return d}
  function smGet(){try{return localStorage.getItem(SK)==="1"?1:0}catch(e){return 0}}
  function cfgSet(c){try{localStorage.setItem(SK,c.sm?"1":"0");localStorage.setItem(c.sm?RKS:RK,c.rot?"1":"0");if(c.sm){localStorage.setItem(SZK,JSON.stringify({kw:c.kw,kh:c.h}));localStorage.setItem(DK,JSON.stringify({mag:c.mag?1:0}))}else localStorage.setItem(CK,JSON.stringify(c))}catch(e){}}
  function num(id){return parseFloat(String(g(id).value).replace(",","."))}
  function cfgRead(){var rot=g("lbRot").value==="1"?1:0,qr=g("lbQr").value==="0"?0:1,w=num("lbW"),h=num("lbH");
    if(g("lbSm").value==="1"){var kw=w>=10?Math.min(w,150):30,kh=h>=10?Math.min(h,300):50;return{w:kw*3,h:kh,kw:kw,mag:g("lbMag").value==="1"?1:0,qr:g("lbQr").value==="1"?1:0,sm:1,rot:rot}}
    return{w:w>=20?Math.min(w,300):100,h:h>=20?Math.min(h,300):100,mag:g("lbMag").value==="0"?0:1,qr:qr,sm:0,rot:rot}}
  var T=function(s){return String(s==null?"":s).trim().toLocaleUpperCase("tr-TR")};
  var X=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
  var N=function(n){return Number(n||0).toLocaleString("tr-TR",{maximumFractionDigits:3})};
  var cols=function(e){return Object.values((e&&e.siparis)||{}).filter(function(c){return c&&!c._bos})}; /* v164: _bos (yalnız notlu) sütun etikete girmez */
  var nCol=function(e){return Math.max(cols(e).length,1)};
  var live=function(){return(window.isE||[]).find(function(x){return cur&&x.id===cur.id})||cur};

  /* ---- Etiket: işin adı / ÜRÜN / EBAT / KG ---- */
  function row(t,k,n){return '<div class="lbr">'+(k?'<div class="lbc lbk" data-g="k"><span>'+k+'</span></div>':"")+'<div class="lbc" data-w="'+(n?1:0.8)+'"><span>'+X(T(t))+'</span></div></div>'}
  /* QR: etiketi okutan telefon / okuyucu uygulamayı bu iş emriyle açar */
  var qrMemo={};
  function qrUrl(no){return location.href.split(/[?#]/)[0].replace(/index\.html$/,"")+"?is="+encodeURIComponent(no)}
  /* İş emrine bağlı etiket: QR = iş emri bağlantısı. «Yeni etiket» (iş emri yok): QR = etiketin kendi yazısı (işin adı, ürün, ebat, kg) — yazı değişince QR de güncellenir */
  function qrVeri(o){if(cur&&cur.no)return qrUrl(cur.no);
    var kg=o&&o.kg>0?N(o.kg)+" KG":"",L=[];
    if(!o||!(T(o.isAdi)||T(o.urun)||T(o.ebat)))return"";
    if(T(o.isAdi))L.push(T(o.isAdi));if(T(o.urun))L.push("ÜRÜN: "+T(o.urun));if(T(o.ebat))L.push("EBAT: "+T(o.ebat));if(kg)L.push("KG: "+kg);
    return L.join("\n")}
  function qrSvg(t){if(qrMemo[t])return qrMemo[t];
    var n0=0;for(var k0 in qrMemo)n0++;if(n0>150)qrMemo={};
    var q=new window.QRLib(-1,0);q.addData(unescape(encodeURIComponent(t)));q.make();var n=q.getModuleCount(),m=2,d="";
    for(var r=0;r<n;r++){var c=0;while(c<n){if(q.isDark(r,c)){var s=c;while(c<n&&q.isDark(r,c))c++;d+="M"+(s+m)+" "+(r+m)+"h"+(c-s)+"v1h-"+(c-s)+"z"}else c++}}
    var z=n+2*m;return qrMemo[t]='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+z+' '+z+'" shape-rendering="crispEdges" preserveAspectRatio="xMidYMid meet"><rect width="'+z+'" height="'+z+'" fill="#fff"/><path d="'+d+'" fill="#000"/></svg>'}
  function qrRow(c,o){var v=c.qr?qrVeri(o):"";if(!v)return"";
    return'<div class="lbq"><div class="qrc">'+qrSvg(v)+'</div><div class="qt"><div class="lbc qa" data-w="1"><span>'+X(T(o.isAdi))+'</span></div></div></div>'}
  function lblSmall(o,c){
    var kg=o.kg>0?N(o.kg)+" KG":"",rows=row(o.isAdi,"",1)+row(o.urun,"")+row(o.ebat,"")+row(kg,""),qv=c.qr?qrVeri(o):"",q=!!qv,one,
      lg=c.mag?'<div class="lbc blk lgs"><img src="'+LG_B+'" alt=""></div>':"";
    if(c.rot){/* yatay yazım: 50×30 mm tasarım, 90° döndürülüp 30×50 hücreye oturur */
      one='<div class="ls lso"><div class="lsr"><div class="lbx lh">'+lg+row(o.isAdi,"",1)+'<div class="lhb">'+(q?'<div class="lbq sq"><div class="qrc">'+qrSvg(qv)+'</div></div>':"")+'<div class="lhr">'+row(o.urun,"")+row(o.ebat,"")+row(kg,"")+'</div></div></div></div></div>';
      return'<div class="lb sm3" style="width:'+c.w+'mm;height:'+(c.h-0.3)+'mm;--cw:'+(c.w/3)+'mm;--ch:'+c.h+'mm">'+one+one+one+'</div>';
    }
    one='<div class="ls"><div class="lbx">'+lg;
    if(q)one+='<div class="lbq sq"><div class="qrc">'+qrSvg(qv)+'</div></div>';
    one+=rows+'</div></div>';
    return'<div class="lb sm3" style="width:'+c.w+'mm;height:'+(c.h-0.3)+'mm;--cw:'+(c.w/3)+'mm;--ch:'+c.h+'mm">'+one+one+one+'</div>';
  }
  function lblHtml(o,c){
    if(c.sm)return lblSmall(o,c);
    if(!c.rot)return lblBig(o,c);
    /* yatay yazım: etiket h×w olarak tasarlanıp 90° döndürülür */
    var inner=lblBig(o,{w:c.h,h:c.w,mag:c.mag,qr:c.qr}).replace('<div class="lb" style="','<div class="lb lbi" style="position:absolute;left:0;top:0;transform-origin:0 0;transform:translateX('+c.w+'mm) rotate(90deg);');
    return'<div class="lb lbo" style="width:'+c.w+'mm;height:'+(c.h-0.3)+'mm">'+inner+'</div>';
  }
  function lblBig(o,c){
    var kg=o.kg>0?N(o.kg)+" KG":"";
    var h='<div class="lb" style="width:'+c.w+'mm;height:'+(c.h-0.3)+'mm">';
    if(c.mag)h+='<div class="lbh"><div class="lbc blk"><img src="'+LG_A+'" alt=""></div><div class="lbhm"><div class="lbc" data-g="h"><span>MAG AMBALAJ</span></div><div class="lbc" data-g="h"><span>A.Ş.</span></div></div><div class="lbc blk"><img src="'+LG_B+'" alt=""></div></div>';
    var qrOn=!!(c.qr&&qrVeri(o));
    h+='<div class="lbx">'+qrRow(c,o)+(qrOn?"":row(o.isAdi,"",1))+row(o.urun,"ÜRÜN")+row(o.ebat,"EBAT")+row(kg,"KG")+'</div>';
    if(c.mag)h+='<div class="lbf"><div class="lbc" data-g="f"><span>Cumhuriyet Mahallesi Meclis Caddesi No:62 Silivri/İSTANBUL</span></div><div class="lbc" data-g="f"><span>info@magambalaj.com</span></div><div class="lbc" data-g="f"><span>www.magambalaj.com</span></div></div>';
    return h+'</div>';
  }
  /* v186/v239: yazı, kelimelerden bölünebilir → hücreye sığan EN BÜYÜK yazı boyutu (ikili arama) */
  function fitWrap(c,s,ust){
    var ah=c.clientHeight*0.95;if(c.clientWidth<=6||ah<=0)return; /* 0.95: «İ» noktası / «Ş» çengeli çizgiye değmesin */
    s.style.whiteSpace="normal";s.style.display="block";s.style.width="100%";s.style.textAlign="center";s.style.lineHeight="1.04";
    var lo=5,hi=Math.max(6,Math.floor(c.clientHeight*(ust||0.82))),best=5;
    while(lo<=hi){var m=(lo+hi)>>1;s.style.fontSize=m+"px";
      if(s.scrollHeight<=ah+0.5&&s.scrollWidth<=s.clientWidth){best=m;lo=m+1}else hi=m-1}
    s.style.fontSize=best+"px";
    /* kelime hücreden uzunsa (yazı okunmayacak kadar küçülürse) harften böl */
    if(best<9&&s.style.overflowWrap!=="anywhere"&&/\S{12,}/.test(s.textContent)){s.style.overflowWrap="anywhere";fitWrap(c,s,ust)}}
  function fit1(root){
    root.querySelectorAll(".lbc").forEach(function(c){
      var s=c.firstElementChild;if(!s||s.tagName==="IMG")return;
      if(c.dataset.w){fitWrap(c,s,+c.dataset.w<1?+c.dataset.w:0);return}
      var av=c.clientWidth-parseFloat(getComputedStyle(c).paddingLeft)*2;
      var sz=Math.max(6,Math.floor(c.clientHeight*(c.dataset.g==="f"?0.85:c.dataset.g==="k"?0.76:(c.dataset.g==="q"||c.classList.contains("qn")?0.7:0.82))));
      s.style.fontSize=sz+"px";var w=s.offsetWidth;
      if(w>av&&w>0){sz=Math.max(5,Math.floor(sz*av/w));s.style.fontSize=sz+"px";var n=0;while(s.offsetWidth>av&&sz>5&&n++<40){sz--;s.style.fontSize=sz+"px"}}
    });
    ["k","f","h","q"].forEach(function(gr){
      var a=[].slice.call(root.querySelectorAll('[data-g="'+gr+'"]'));if(!a.length)return;
      var m=Math.min.apply(null,a.map(function(c){return parseFloat(c.firstElementChild.style.fontSize)}));
      a.forEach(function(c){c.firstElementChild.style.fontSize=m+"px"});
    });
  }
  /* v239: ölçü, kutuların SON boyuna göre alınmalı (bir yazı küçülünce komşu kutu değişebilir) → iki geçiş + son denetim: taşan yazı kalmaz */
  function fit(root){fit1(root);fit1(root);
    root.querySelectorAll(".lbc").forEach(function(c){var s=c.firstElementChild,n=0;if(!s||s.tagName==="IMG")return;
      var av=c.clientWidth-parseFloat(getComputedStyle(c).paddingLeft)*2;
      while(n++<60&&(s.scrollHeight>c.clientHeight+1||(c.dataset.w?s.scrollWidth>s.clientWidth+1:s.offsetWidth>av+1))){var z=parseFloat(s.style.fontSize);if(!(z>4))break;s.style.fontSize=(z-1)+"px"}})}
  function temizle(){var s=g("lbPage");if(s)s.remove();document.body.classList.remove("lblp");var p=g("lprn");p.innerHTML="";p.className=""}

  /* ---- Varsayılanlar (iş emrinden) ---- */
  function defs(e,i){
    var c=cols(e)[i]||{},sv=(e.etiket&&e.etiket["k"+i])||null;
    if(sv)return{isAdi:sv.isAdi||"",urun:sv.urun||"",ebat:sv.ebat||"",kg:sv.kg>0?sv.kg:20,adet:sv.adet>1?Math.min(999,sv.adet|0):1,yapildi:true};
    /* Etikette sadece rakam: "30CM T.AÇIK" -> 30, "22,5 CM" -> 22,5, "30+5 CM" -> 30+5 (iş emri / yazdırma formu etkilenmez) */
    var tmz=function(v){v=String(v||"");var m=v.match(/\d+(?:[.,]\d+)?(?:\s*[+x×*]\s*\d+(?:[.,]\d+)?)*/i);return m?m[0].replace(/\s+/g,""):v.replace(/KAPALI|KAPAL[Iİı]|T\.?\s*A[ÇC]IK|\bCM\b/gi,"").replace(/\s+/g," ").trim()};
    var en=tmz(c.en),boy=tmz(c.boy),kg=20;
    return{isAdi:T(e.isAdi)||T(e.musteri),urun:T(e.urunAdi)||T(e.stok).replace(/^(OR\.?|ORJ\.?)\s*/,"").replace(/^(LDPE|HDPE|LLDPE|PP)\s*/,""),
      ebat:en&&boy?en+" X "+boy:(en||boy),kg:kg,adet:1,yapildi:false};
  }

  /* Küçük etiket: ölçü TEK etiketin eni × boyu (varsayılan 30×50 mm); sayfa = 3 × en, yan yana 3'lü */
  var lastSm=null,mem={};
  function smUi(){var sm=g("lbSm").value==="1"?1:0;
    if(lastSm!==null&&lastSm!==sm)mem[lastSm]=[g("lbW").value,g("lbH").value,g("lbMag").value,g("lbQr").value,g("lbRot").value];
    var c=cfgGet(),m=mem[sm];
    if(m){g("lbW").value=m[0];g("lbH").value=m[1];if(m[2]!=null)g("lbMag").value=m[2];if(m[3]!=null)g("lbQr").value=m[3];if(m[4]!=null)g("lbRot").value=m[4]}
    else if(sm){g("lbW").value=c.kw;g("lbH").value=c.kh;g("lbMag").value=String(c.smMag);g("lbQr").value="0";g("lbRot").value=String(c.krot)}
    else{g("lbW").value=c.w;g("lbH").value=c.h;g("lbMag").value=String(c.mag);g("lbQr").value=String(c.qr);g("lbRot").value=String(c.rot)}
    lastSm=sm;tipUi();desUi();var nt=g("lbSmNot");if(nt)nt.classList.toggle("hide",!sm);pgBilgi()}
  function tipUi(){var v=g("lbSm").value;g("lbTip").querySelectorAll("button").forEach(function(b){b.classList.toggle("on",b.dataset.tip===v)})}
  function desUi(){var v=g("lbMag").value==="0"?"0":"1";g("lbDes").querySelectorAll("button").forEach(function(b){b.classList.toggle("on",b.dataset.des===v)})}
  g("lbDes").addEventListener("click",function(ev){var b=ev.target.closest("button[data-des]");if(!b||g("lbMag").value===b.dataset.des)return;g("lbMag").value=b.dataset.des;g("lbMag").dispatchEvent(new Event("change",{bubbles:true}))});
  g("lbMag").addEventListener("change",desUi);
  g("lbTip").addEventListener("click",function(ev){var b=ev.target.closest("button[data-tip]");if(!b||g("lbSm").value===b.dataset.tip)return;g("lbSm").value=b.dataset.tip;g("lbSm").dispatchEvent(new Event("change",{bubbles:true}))});
  /* Yazıcıya giden sayfa: EN = rulo genişliği yönü, BOY = yazıcıdan çıkış (besleme) yönü. Küçükte 3 etiket yan yana: sayfa = 3×en × boy */
  function pgBilgi(){var t=g("lbPg");if(!t)return;var c=cfgRead();
    t.textContent=c.sm?"🖨️ Yazıcıya giden sayfa: "+N(c.w)+" × "+N(c.h)+" mm  (3 etiket yan yana, her biri "+N(c.kw)+" × "+N(c.h)+" mm)":"🖨️ Yazıcıya giden sayfa: "+N(c.w)+" × "+N(c.h)+" mm  (tek etiket)"}
  g("lbSm").addEventListener("change",function(){smUi();prevAll();ortGuncelle();pgBilgi()});
  /* ---- Adet: sipariş kg ÷ koli kg (yukarı yuvarlanır); elle değiştirilebilir ---- */
  function sipKg(x){var v=parseFloat(String(x&&x.kg!=null?x.kg:"").replace(",","."));return v>0?v:0}
  function adetOto(sip,kg){return sip>0&&kg>0?Math.min(999,Math.max(1,Math.ceil(sip/kg-1e-9))):1}
  function rowKg(r){return parseFloat(String(r.querySelector('[data-f="kg"]').value).replace(",","."))||0}
  function rowAdet(r){var a=parseInt(r.querySelector('[data-f="adet"]').value,10);return a>0?Math.min(999,a):1}
  function adetHint(r){var h=r.querySelector(".lbAh");if(!h)return;
    var sip=parseFloat(r.dataset.sip)||0,kg=rowKg(r),a=rowAdet(r),sm=g("lbSm").value==="1",t=[],o=adetOto(sip,kg);
    if(sip>0&&kg>0)t.push("Sipariş "+N(sip)+" kg ÷ "+N(kg)+" kg = "+o+" etiket"+(r.dataset.am==="1"&&a!==o?" (siz "+a+" yaptınız)":" (otomatik)"));
    else t.push("Sipariş miktarı yok: adedi kendiniz yazın.");
    if(sm)t.push(Math.ceil(a/3)+" sayfa × 3'lü"+(a%3?" (son sayfada "+(a%3)+" etiket)":""));
    if(a>100)t.unshift("⚠️ "+a+" etiket basılacak!");
    h.textContent=t.join(" · ");h.style.color=a>100?"#dc2626":"";h.style.fontWeight=a>100?"800":""}
  /* elle yazılmadıysa adedi kg'a göre yeniden hesapla */
  function adetGuncelle(r){if(r.dataset.am!=="1")r.querySelector('[data-f="adet"]').value=adetOto(parseFloat(r.dataset.sip)||0,rowKg(r));adetHint(r)}
  g("lbRows").addEventListener("input",function(ev){var t=ev.target,r=t.closest&&t.closest(".lbrow");if(!r||!t.dataset)return;
    if(t.dataset.f==="adet"){if(String(t.value).trim()==="")delete r.dataset.am;else r.dataset.am="1";adetHint(r)}
    else if(t.dataset.f==="kg")adetGuncelle(r)});
  g("lbRows").addEventListener("change",function(ev){var t=ev.target,r=t.closest&&t.closest(".lbrow");if(!r||!t.dataset||t.dataset.f!=="adet")return;
    if(String(t.value).trim()===""||!(parseInt(t.value,10)>0)){delete r.dataset.am;adetGuncelle(r)}else{t.value=rowAdet(r);adetHint(r)}});
  function rowHtml(e,i,C){var h="";

        var d=defs(e,i),x=C[i]||{},sipv=sipKg(x),ad0=(d.yapildi&&d.adet>1)?d.adet:adetOto(sipv,d.kg),lab=e.id==="__serbest"?"Etiket "+(i+1):[i+1+". sütun",x.en,x.boy].filter(function(v){return v!==undefined&&v!==null&&String(v).trim()!==""}).join(" · ");
        h+='<div class="lbrow" data-i="'+i+'" data-y="'+(d.yapildi?1:0)+'" data-sip="'+sipv+'"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:16px">'+X(lab)+(x.kg?' · sipariş '+X(N(x.kg))+' kg':'')+'</b><span class="ok" style="font-size:13px;font-weight:800;color:#16a34a">'+(d.yapildi?"✅ hazırlandı":"")+'</span></div>'+
        '<div class="lbGK"><button type="button" class="btn b7" data-gt>📋 Getir</button><button type="button" class="btn b6" data-sk>💾 Kaydet</button></div>'+
        '<label class="s">İşin adı</label><input data-f="isAdi" maxlength="60" value="'+X(d.isAdi)+'">'+
        '<label class="s">Ürün</label><input data-f="urun" maxlength="60" value="'+X(d.urun)+'">'+
        '<label class="s">Ebat</label><input data-f="ebat" maxlength="40" value="'+X(d.ebat)+'">'+
        '<div class="g2"><div><label class="s">KG (koli / paket)</label><input data-f="kg" type="number" inputmode="decimal" min="0" step="any" value="'+d.kg+'"></div><div><label class="s">ADET (kaç etiket)</label><input data-f="adet" type="number" inputmode="numeric" min="1" max="999" step="1" value="'+ad0+'"></div></div>'+
        '<div class="chips"><button type="button" data-kg="15">15</button><button type="button" data-kg="20">20</button><button type="button" data-kg="25">25</button><button type="button" data-kg="30">30</button></div><div class="lbAh mut" style="font-size:13px;margin:4px 0 0"></div>'+
        '<div class="lbPW"><div class="lbPv"></div></div><div class="qrWarn err"></div>'+
        '<button class="btn b3 lbOne" type="button" style="margin-top:0">🖨️ Bu etiketi bas</button></div>';
      
      return h}
  window.etiketAc=function(e){
    try{
      temizle();cur=e;serbest=e.id==="__serbest";var c=cfgGet(),n=nCol(e),C=cols(e);
      g("lbT").textContent=serbest?"🏷️ Yeni etiket (iş emrinden bağımsız)":"🏷️ Etiket hazırla — "+(e.no||"");g("lbPlus").classList.toggle("hide",!serbest);g("lbHint").textContent=serbest?"Boş etiket: işin adı, ürün, ebat ve kg yazın ya da 📋 Getir ile eskisini çağırın. İş emrine kaydedilmez, sadece basılır.":"Her sipariş sütunu için ayrı etiket. Bilgiler iş emrinden doldu; 📋 Getir ile eski bir etiketi çağırabilir, 💾 Kaydet ile saklayabilirsiniz.";g("lbE").textContent="";
      g("lbW").value=c.w;g("lbH").value=c.h;g("lbMag").value=String(c.mag);g("lbQr").value=String(c.qr);g("lbSm").value=String(smGet());lastSm=null;mem={};smUi();
      var h="";
      for(var i=0;i<n;i++)h+=rowHtml(e,i,C);
      g("lbRows").innerHTML=h;g("lbDlg").showModal();prevAll();ortGuncelle();ekYukle(e);try{window.EtYz&&window.EtYz.ui()}catch(_){}
    }catch(err){console.error("etiket:",err)}
  };
  /* Bağımsız (iş emrine bağlı olmayan) yeni etiket */
  window.etiketSerbest=function(){window.etiketAc({id:"__serbest",no:"",musteri:"",isAdi:"",siparis:{s0:{}}})};
  g("lbPlus").onclick=function(){if(!serbest||!cur)return;var n=nCol(cur);cur.siparis["s"+n]={};
    g("lbRows").insertAdjacentHTML("beforeend",rowHtml(cur,n,cols(cur)));prevAll();
    var son=g("lbRows").lastElementChild;if(son)son.scrollIntoView({block:"nearest"})};
  function readRow(r){var v=function(f){return r.querySelector('[data-f="'+f+'"]').value};
    return{isAdi:v("isAdi").trim(),urun:v("urun").trim(),ebat:v("ebat").trim(),kg:parseFloat(String(v("kg")).replace(",","."))||0,adet:rowAdet(r)}}
  function prevRow(r){
    var c=cfgRead(),o=readRow(r),P=r.querySelector(".lbPv"),W=r.querySelector(".lbPW");
    P.style.transform="none";P.innerHTML=lblHtml(o,c);fit(P);
    var pw=c.w*96/25.4,ph=c.h*96/25.4,s=Math.min(1,(W.clientWidth-16)/pw);
    P.style.transform="scale("+s+")";P.style.width=pw+"px";P.style.height=ph+"px";W.style.height=(ph*s+16)+"px";
    var qc=P.querySelector(".qrc"),qw=r.querySelector(".qrWarn");
    adetHint(r);
    if(qw){var mm=qc?Math.min(qc.offsetHeight,qc.offsetWidth)*25.4/96:99;/* en az ~22 mm (test: 15 mm okunmuyor) */qw.style.display=qc&&mm<22?"block":"none";if(qc&&mm<22)qw.textContent="⚠️ QR çok küçük kalıyor (≈"+Math.round(mm)+" mm). Okunmayabilir: etiket boyunu büyütün veya QR'ı kapatın."}
  }
  function prevAll(){g("lbRows").querySelectorAll(".lbrow").forEach(prevRow)}
  g("lbDlg").addEventListener("input",function(ev){var r=ev.target.closest(".lbrow");clearTimeout(prevAll.h);prevAll.h=setTimeout(function(){r&&!ev.target.closest("#lbMag,#lbW,#lbH")?prevRow(r):prevAll()},120)});
  g("lbDlg").addEventListener("change",function(ev){if(ev.target.closest("#lbMag,#lbQr,#lbRot"))prevAll()});
  g("lbRows").addEventListener("click",function(ev){
    var b=ev.target.closest("button");if(!b)return;var r=b.closest(".lbrow");if(!r)return;
    if(b.dataset.kg){var k=r.querySelector('[data-f="kg"]');k.value=b.dataset.kg;adetGuncelle(r);prevRow(r)}
    else if(b.classList.contains("lbOne"))bas([+r.dataset.i]);
  });
  g("lbNo").onclick=function(){g("lbDlg").close()};
  g("lbAll").onclick=function(){var a=[];for(var i=0;i<nCol(cur);i++)a.push(i);bas(a)};

  /* ---- Yazdır + Firebase'e "etiket hazırlandı" kaydı ---- */
  function bas(idx){
    var c=cfgRead(),err=g("lbE"),rows=g("lbRows").querySelectorAll(".lbrow"),L=[];
    idx.forEach(function(i){var o=readRow(rows[i]);o.i=i;L.push(o)});
    for(var k=0;k<L.length;k++){var o=L[k];
      if(!o.urun&&!o.ebat&&!o.isAdi){err.textContent=(o.i+1)+". sütun etiketi boş.";return}
    }
    err.textContent="";cfgSet(c);
    var P=g("lprn"),out="",parts=[],toplam=0,sayfa=0;P.className="meas";
    /* Küçük etiket: bir sayfada 3 yan yana → adet/3 sayfa; son sayfada artan hücreler boş kalır */
    function bosHucre(h,k){var d=document.createElement("div");d.innerHTML=h;d.querySelectorAll(".ls").forEach(function(e,i){if(i>=k)e.style.visibility="hidden"});return d.innerHTML}
    L.forEach(function(x){P.innerHTML=lblHtml(x,c);fit(P);var h=P.innerHTML,a=Math.max(1,x.adet|0);toplam+=a;
      if(c.sm){var tam=Math.floor(a/3),art=a%3;if(tam>0)parts.push({h:h,n:tam});if(art>0)parts.push({h:bosHucre(h,art),n:1})}
      else parts.push({h:h,n:a})});
    parts.forEach(function(s){sayfa+=s.n;for(var i=0;i<s.n;i++)out+=s.h});
    P.innerHTML=out;P.className="";
    /* Firebase'e "etiket hazırlandı" kaydı + satır işaretleri (baskı yoluna bağlı değil) */
    function kayit(){
      if(!serbest){
        var e=live(),up={},sv=(e&&e.etiket)||{},n=nCol(e),done=0;
        L.forEach(function(x){up["etiket/k"+x.i]={isAdi:x.isAdi,urun:x.urun,ebat:x.ebat,kg:x.kg,adet:x.adet,tasarim:tsr(c),kim:ad(),zaman:firebase.database.ServerValue.TIMESTAMP}});
        for(var i=0;i<n;i++)if(sv["k"+i]||L.some(function(x){return x.i===i}))done++;
        up.etiketYapildi=done>=n;up.etiketsiz=null;
        db.ref("isEmirleri/"+cur.id).update(up).catch(function(er){toast(errText(er))});
        hrkYaz(cur.id,{tur:"etiket",adet:L.length}).catch(function(){});
        L.forEach(function(x){var gid=gzk(Object.assign({},x,{tip:c.sm?"kucuk":"buyuk",mag:c.mag?1:0}));if(gGiz)delete gGiz[gid];db.ref("etiketGizli/"+gid).remove().catch(function(){})});
        L.forEach(function(x){db.ref("etiketGecmis/"+cur.id).push().set({i:x.i,isAdi:x.isAdi,urun:x.urun,ebat:x.ebat,kg:x.kg,tasarim:tsr(c),w:c.w,h:c.h,kim:ad(),uid:user.uid,zaman:firebase.database.ServerValue.TIMESTAMP}).catch(function(){})});
      }
      rows.forEach(function(r,i){if(L.some(function(x){return x.i===i}))r.querySelector(".ok").textContent="✅ hazırlandı"});
    }
    /* Eski yol: Chrome yazdırma penceresi (ölçü Windows sürücüsündeki kağıt tanımına bağlı) */
    function chromeBas(){
      var st=document.createElement("style");st.id="lbPage";st.textContent="@media print{@page{size:"+c.w+"mm "+c.h+"mm;margin:0}}";document.body.appendChild(st);
      document.body.classList.add("lblp");g("lbDlg").close();
      var t=document.title;document.title=(cur.no||"etiket")+" - etiket";
      window.onafterprint=function(){document.title=t;temizle();window.onafterprint=null};
      setTimeout(function(){window.print()},200);
    }
    var yz=window.EtYz;
    if(!yz||yz.cfg().mod!=="direkt"){kayit();chromeBas();return}
    /* Direkt yol: ölçü programdan, yazıcıya yardımcı üzerinden gider; yardımcı yoksa Chrome'a düşer */
    if(basiyor)return;basiyor=true;
    err.textContent="🖨️ Yazıcıya gönderiliyor…";
    yz.bas(parts,c.w,c.h).then(function(r){
      basiyor=false;
      if(r.ok){err.textContent="";kayit();temizle();g("lbDlg").close();toast("🖨️ Yazıcıya gönderildi — "+toplam+" etiket"+(c.sm?" ("+sayfa+" sayfa, 3'lü)":""))}
      else if(r.fallback){err.textContent="";kayit();chromeBas()}
      else err.textContent="⚠️ Yazıcıya gönderilemedi: "+r.err+" — 'Yazıcı ayarı'ndan 🧪 Test baskısı deneyin ya da Basım yolunu Chrome yapın."
    });
  }
  var basiyor=false;
  window.etiketBoyut=function(){return cfgRead()};

  /* ---- Şablon / geçmiş / ortak ölçü ---- */
  var slug=function(v){return trn(v).replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"").slice(0,60)||"x"};
  function setRow(r,o){["isAdi","urun","ebat"].forEach(function(f){if(o[f]!=null&&(f!=="isAdi"||String(o[f]).trim()!==""))r.querySelector('[data-f="'+f+'"]').value=o[f]});
    if(o.kg>0)r.querySelector('[data-f="kg"]').value=o.kg;adetGuncelle(r);prevRow(r)}
  function sablonListe(){}
  function gecmisListe(){}
  /* Henüz basılmamış sütunlarda, ebadı şablonla aynıysa şablonu otomatik uygula */
  function sablonUygula(){g("lbRows").querySelectorAll('.lbrow[data-y="0"]').forEach(function(r){if(r.dataset.touched)return;
    var eb=trn(r.querySelector('[data-f="ebat"]').value);if(!eb)return;
    var m=Object.keys(tpl).map(function(k){return tpl[k]}).filter(function(t){return trn(t.ebat)===eb}).sort(function(a,b){return(b.zaman||0)-(a.zaman||0)})[0];
    if(m){setRow(r,{isAdi:m.isAdi||null,urun:m.urun,ebat:m.ebat,kg:m.kg});r.querySelector(".ok").textContent="📋 şablondan"}})}
  function ekYukle(e){var my=++tok;if(e.id==="__serbest"){tpl={};hist=[];tplKey="genel";sablonListe();gecmisListe();return}tpl={};hist=[];tplKey=slug(e.musteri||"genel");sablonListe();gecmisListe();
    db.ref("etiketSablon/"+tplKey).once("value").then(function(sn){if(my!==tok)return;tpl=sn.val()||{};sablonListe();sablonUygula()}).catch(function(){});
    db.ref("etiketGecmis/"+e.id).once("value").then(function(sn){if(my!==tok)return;var v=sn.val()||{};
      hist=Object.keys(v).map(function(k){return v[k]}).sort(function(a,b){return(b.zaman||0)-(a.zaman||0)}).slice(0,60);gecmisListe()}).catch(function(){})}
  function ortGuncelle(){var t=g("lbOrt"),b=g("lbOrtBtn");if(!t)return;var sm=g("lbSm").value==="1",o=shared&&shared.w>=20&&shared.h>=20?shared:null;
    var yn=function(v){return v===1?" · Yatay":(v===0?" · Dikey":"")};
    var kb=o?"Büyük: "+N(o.w)+" × "+N(o.h)+" mm · "+(o.mag===0?"Sade":"Markalı")+yn(o.rot):"Büyük: kayıtlı değil",ks=shared&&shared.kw>=10&&shared.kh>=10?"Küçük: "+N(shared.kw)+" × "+N(shared.kh)+" mm (tek etiket)"+yn(shared.krot):"Küçük: kayıtlı değil";
    t.textContent="💾 Kayıtlı ölçü — "+kb+" · "+ks+(o&&o.kim?" (kaydeden: "+o.kim+")":"");
    b.textContent=sm?"💾 Küçük etiket ölçü ve yazım yönünü kaydet":"💾 Büyük etiket ölçü ve yazım yönünü kaydet";b.classList.remove("hide")}
  ["input","change"].forEach(function(t){g("lbDlg").addEventListener(t,function(ev){
    if(ev.target.closest("#lbMag,#lbW,#lbH,#lbRot"))ortGuncelle();if(ev.target.closest("#lbW,#lbH"))pgBilgi();
    var r=ev.target.closest(".lbrow");if(r&&t==="input"&&ev.target.closest("[data-f]"))r.dataset.touched="1";
    if(t==="change"&&ev.target.matches("[data-t]")&&r){var m=tpl[ev.target.value];if(m){setRow(r,m);r.dataset.touched="1"}}})});
  g("lbOrtBtn").onclick=function(){var c=cfgRead(),base=cfgGet(),sm=!!c.sm,up={kim:ad(),zaman:firebase.database.ServerValue.TIMESTAMP};
    if(sm){up.kw=c.kw;up.kh=c.h;up.w=base.w;up.h=base.h;up.mag=base.mag;up.krot=c.rot?1:0}else{up.w=c.w;up.h=c.h;up.mag=c.mag;up.rot=c.rot?1:0}
    try{if(sm)localStorage.setItem(SZK,JSON.stringify({kw:c.kw,kh:c.h}));else localStorage.setItem(CK,JSON.stringify(c));localStorage.setItem(sm?RKS:RK,c.rot?"1":"0")}catch(e){}
    db.ref("ayarlar/etiket").update(up).then(function(){toast("💾 "+(sm?"Küçük":"Büyük")+" etiket ölçüsü ve yazım yönü ("+(c.rot?"Yatay":"Dikey")+") kaydedildi: bir sonraki yazımda kullanılacak")}).catch(function(er){toast(errText(er))})};
  /* Kaydet: etiketi (işin adı, ürün, ebat, kg) isimle saklar; Getir'de herkes bulur */
  function kaydet(r){var o=readRow(r);
    if(!o.urun&&!o.ebat)return toast("Önce ürün veya ebat yazın.");
    var c=cfgRead(),ds={tip:c.sm?"kucuk":"buyuk",mag:c.mag?1:0,qr:c.qr?1:0,rot:c.rot?1:0};
    var mus=(cur&&!serbest&&String(cur.musteri||"").trim())||o.isAdi||"Genel",tk=slug(mus),key=slug(o.urun+"|"+o.ebat)+(ds.tip==="buyuk"&&ds.mag===1?"":"__"+(ds.tip==="kucuk"?"k":"b")+ds.mag),path="etiketSablon/"+tk+"/"+key;
    db.ref(path).once("value").then(function(sn){var old=sn.val()||{};
      var rec={musteri:mus,isAdi:o.isAdi,urun:o.urun,ebat:o.ebat,kg:o.kg,tip:ds.tip,mag:ds.mag,qr:ds.qr,rot:ds.rot,ekleyen:old.ekleyen||ad(),ekleyenUid:old.ekleyenUid||user.uid,zaman:firebase.database.ServerValue.TIMESTAMP};
      return db.ref(path).set(rec).then(function(){
        var loc=Object.assign({},rec,{zaman:Date.now()});if(tk===tplKey)tpl[key]=loc;if(gSab){gSab[tk]=gSab[tk]||{};gSab[tk][key]=loc}
        var gid=gzk(rec);if(gGiz)delete gGiz[gid];db.ref("etiketGizli/"+gid).remove().catch(function(){});r.querySelector(".ok").textContent="💾 kaydedildi";toast("💾 Kaydedildi — «"+secAd(ds.tip,ds.mag)+"» bölümüne. 📋 Getir ile bulabilirsiniz")})}).catch(function(er){toast(errText(er))})}
  g("lbRows").addEventListener("click",function(ev){
    var b=ev.target.closest("button");if(!b)return;var r=b.closest(".lbrow");if(!r)return;
    if(b.dataset.kg){var k=r.querySelector('[data-f="kg"]');k.value=b.dataset.kg;adetGuncelle(r);prevRow(r)}
    else if(b.classList.contains("lbOne"))bas([+r.dataset.i]);
    else if(b.hasAttribute("data-sk"))kaydet(r);
    else if(b.hasAttribute("data-gt"))getirAc(r);
  });

  /* ---- 📋 Getir: kayıtlı etiketler + daha önce basılanlar (tüm müşteriler), küçük önizlemeli; arayıp dokununca satıra dolar; her biri silinebilir ---- */
  var gRow=null,gSab=null,gTz=0,gIt=[],gGiz=null,gIO=null;
  /* v192: etiketin TASARIMI (büyük/küçük × logolu/logosuz) kayıtla birlikte tutulur; Getir'de 4 bölüm.
     Baskılı = logolu (Markalı), Baskısız = logosuz (Sade). Tasarımı olmayan eski kayıtlar «Baskılı büyük» sayılır. */
  var SEC=[["buyuk",1],["buyuk",0],["kucuk",1],["kucuk",0]];
  function secAd(tip,mag){return(mag?"Baskılı ":"Baskısız ")+(tip==="kucuk"?"küçük":"büyük")+" etiket"}
  function tsr(c){return c.sm?(c.mag?"kucuk_logo":"kucuk"):(c.mag?"markali":"sade")}
  function dzT(t){return t==="kucuk"?{tip:"kucuk",mag:0}:t==="kucuk_logo"?{tip:"kucuk",mag:1}:t==="sade"?{tip:"buyuk",mag:0}:{tip:"buyuk",mag:1}}
  function dsn(o){var t=o.tip==="kucuk"||o.tip==="buyuk"?o.tip:null;
    if(t===null&&o.tasarim){var x=dzT(o.tasarim);return{tip:x.tip,mag:x.mag}}
    t=t||"buyuk";return{tip:t,mag:o.mag===0?0:(o.mag===1?1:(t==="kucuk"?0:1)),qr:o.qr===0||o.qr===1?o.qr:undefined,rot:o.rot===0||o.rot===1?o.rot:undefined}}
  /* v190: aynı etiketin (ürün|ebat|kg|iş adı) tüm kopyalarını tek anahtar gizler; v192: «Baskılı büyük» dışındaki tasarımlara ek (_b0/_k1/_k0) */
  function gzk(o){var k=(trn(o.urun)+"|"+trn(o.ebat)+"|"+(+o.kg||0)+"|"+trn(o.isAdi)).replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"")||"x",d=dsn(o);
    return d.tip==="buyuk"&&d.mag===1?k.slice(0,150):k.slice(0,146)+"_"+(d.tip==="kucuk"?"k":"b")+d.mag}
  function gKaynak(){
    var out=[],seen={},cm=cur&&!serbest?trn(cur.musteri||""):"";
    function ekle(o,tur,m,k){if(!(o.urun||o.ebat))return;var d=dsn(o);
      var key=trn(o.urun)+"|"+trn(o.ebat)+"|"+(+o.kg||0)+"|"+trn(o.isAdi)+"|"+d.tip+d.mag;if(seen[key])return;seen[key]=1;
      var e={isAdi:o.isAdi||"",urun:o.urun||"",ebat:o.ebat||"",kg:+o.kg||0,tip:d.tip,mag:d.mag,qr:d.qr,rot:d.rot,musteri:o.musteri||"",zaman:+o.zaman||0,tur:tur,m:m,k:k,no:o.no||"",ayni:!!cm&&trn(o.musteri||"")===cm};
      if(gGiz&&gGiz[gzk(e)])return;out.push(e)}
    if(gSab)Object.keys(gSab).forEach(function(m){var v=gSab[m]||{};Object.keys(v).forEach(function(k){ekle(v[k],"s",m,k)})});
    (window.isE||[]).forEach(function(e){var sv=e.etiket||{};Object.keys(sv).forEach(function(k){var x=sv[k]||{};ekle({musteri:e.musteri,isAdi:x.isAdi,urun:x.urun,ebat:x.ebat,kg:x.kg,tasarim:x.tasarim,zaman:x.zaman||e.eklenmeTarihi,no:e.no},"b")})});
    hist.forEach(function(h){ekle({musteri:cur&&cur.musteri,isAdi:h.isAdi,urun:h.urun,ebat:h.ebat,kg:h.kg,tasarim:h.tasarim,zaman:h.zaman,no:cur&&cur.no},"b")});
    return out.sort(function(a,b){return(b.ayni-a.ayni)||(b.zaman-a.zaman)})}
  /* Kaydın kendi tasarımına göre önizleme ayarı (QR önizlemede hep kapalı: QR bastığın işe aittir); ölçü: o tipin güncel ölçüsü */
  function dCfg(o){var b=cfgGet(),r=cfgRead(),sm=o.tip==="kucuk"?1:0,rot=o.rot===1?1:0;
    if(sm){var kw=r.sm?r.kw:b.kw,kh=r.sm?r.h:b.kh;return{w:kw*3,h:kh,kw:kw,mag:o.mag?1:0,qr:0,sm:1,rot:rot}}
    return{w:r.sm?b.w:r.w,h:r.sm?b.h:r.h,mag:o.mag===0?0:1,qr:0,sm:0,rot:rot}}
  /* Getir: pencere kaydın tasarımına geçer (tüm sütunlar aynı tasarımla basılır); kullanıcı sonra istediğini değiştirebilir */
  function tasUygula(o){var sm=o.tip==="kucuk"?"1":"0";
    if(g("lbSm").value!==sm){g("lbSm").value=sm;smUi()}
    g("lbMag").value=o.mag===0?"0":"1";
    if(o.qr===0||o.qr===1)g("lbQr").value=String(o.qr);
    if(o.rot===0||o.rot===1)g("lbRot").value=String(o.rot);
    desUi();ortGuncelle();pgBilgi();prevAll()}
  /* küçük önizleme: etiket gerçek ölçüsünde çizilip (fit ile yazılar sığdırılıp) kutuya sığacak kadar küçültülür; yalnız ekrana gelenler çizilir */
  /* küçük etiket 3'lü şerit basılır; önizlemede tek etiketi (ilk hücre) gösterilir */
  function gBoyut(c){var dw=Math.min(560,window.innerWidth*0.96),mx=Math.max(110,Math.min(170,dw*0.36)),pw=c.w*96/25.4,ph=c.h*96/25.4,vw=c.sm?pw/3:pw,k=Math.min(1,(mx-8)/vw,142/ph);return{pw:pw,ph:ph,s:k,w:Math.round(vw*k+8),h:Math.round(ph*k+8)}}
  function gOnizle(el){if(el.dataset.d)return;var o=gIt[+el.dataset.gp];if(!o)return;el.dataset.d="1";
    var c=dCfg(o),P=el.firstElementChild,b=gBoyut(c);
    P.style.transform="none";P.style.width="";P.style.height="";P.innerHTML=lblHtml(o,c);try{fit(P)}catch(x){}
    P.style.transform="scale("+b.s+")";P.style.width=b.pw+"px";P.style.height=b.ph+"px"}
  function gOnizleKur(){
    if(gIO){gIO.disconnect();gIO=null}
    var els=[].slice.call(g("lbGl").querySelectorAll("[data-gp]"));if(!els.length)return;
    if(typeof IntersectionObserver!=="function"){els.forEach(function(el,i){setTimeout(function(){gOnizle(el)},i*30)});return}
    gIO=new IntersectionObserver(function(en){en.forEach(function(x){if(x.isIntersecting){gIO.unobserve(x.target);gOnizle(x.target)}})},{rootMargin:"160px"});
    els.forEach(function(el){gIO.observe(el)})}
  var gKap={};
  function gCiz(){
    var w=trn(g("lbGq").value).split(/\s+/).filter(Boolean);
    gIt=gKaynak().filter(function(o){var h=trn([o.musteri,o.isAdi,o.urun,o.ebat,o.kg].join(" "));return w.every(function(k){return h.indexOf(k)>-1})});
    var tarih=function(z){return z?new Date(z).toLocaleString("tr-TR",{day:"2-digit",month:"2-digit",year:"2-digit",hour:"2-digit",minute:"2-digit"}):""};
    var MAX=200,shown=0;
    g("lbGs").textContent=gIt.length+" etiket"+(gIt.length>MAX?" (ilk "+MAX+" gösteriliyor, aramayı daraltın)":"")+(cur&&!serbest&&cur.musteri?" · yeşil kutular bu müşterinin":"");
    function satir(o,i){var bz=gBoyut(dCfg(o));
      return'<div class="lbGi'+(o.ayni?" cur":"")+'" data-gi="'+i+'"><div class="lbGp" data-gp="'+i+'" style="width:'+bz.w+'px;height:'+bz.h+'px"><div class="lbPv"></div></div><div class="lbGt"><b>'+X([o.urun,o.ebat,o.kg>0?N(o.kg)+" kg":""].filter(Boolean).join(" · "))+'</b>'+(o.isAdi?'<span>'+X(o.isAdi)+'</span>':'')+
        '<small>'+X([o.musteri&&o.musteri!==o.isAdi?o.musteri:"",o.tur==="s"?"💾 kayıtlı":"🏷️ basıldı"+(o.no?" ("+o.no+")":""),tarih(o.zaman)].filter(Boolean).join(" · "))+'</small></div><button type="button" data-gd="'+i+'" aria-label="Sil" title="Listeden sil">🗑</button></div>'}
    var say=SEC.map(function(s){return gIt.filter(function(o){return o.tip===s[0]&&o.mag===s[1]}).length});
    g("lbGl").innerHTML='<div class="lbGj">'+SEC.map(function(s,si){return'<button type="button" data-gj="'+si+'">'+secAd(s[0],s[1]).replace(" etiket","")+' <b>'+say[si]+'</b></button>'}).join("")+'</div>'+SEC.map(function(s,si){var h="",n=0;
      gIt.forEach(function(o,i){if(o.tip!==s[0]||o.mag!==s[1])return;n++;if(shown<MAX){shown++;h+=satir(o,i)}});
      if(!n)h='<div class="mut" style="padding:8px 4px">'+(w.length?"Aramaya uygun kayıt yok.":"Bu bölümde henüz kayıt yok.")+'</div>';
      return'<details class="lbGs" data-sec="'+si+'"'+(gKap[si]?"":" open")+'><summary><b>'+secAd(s[0],s[1])+'</b><span>('+(s[1]?"logolu":"logosuz")+')</span><em>'+n+'</em></summary>'+h+'</details>'}).join("");
    gOnizleKur()}
  g("lbGl").addEventListener("click",function(ev){var j=ev.target.closest("[data-gj]");if(!j)return;var d=g("lbGl").querySelector('[data-sec="'+j.dataset.gj+'"]');if(!d)return;d.open=true;d.scrollIntoView({block:"start",behavior:"smooth"})});
  g("lbGl").addEventListener("toggle",function(ev){var d=ev.target;if(d&&d.dataset&&d.dataset.sec!=null)gKap[d.dataset.sec]=!d.open},true);
  function getirAc(r){gRow=r;g("lbGq").value="";gCiz();g("lbGet").showModal();
    if(!gSab||!gGiz||Date.now()-gTz>300000){g("lbGs").textContent="Kayıtlı etiketler yükleniyor…";
      var p1=db.ref("etiketSablon").once("value").then(function(sn){return sn.val()||{}},function(){return gSab||{}});
      var p2=db.ref("etiketGizli").once("value").then(function(sn){return sn.val()||{}},function(){return gGiz||{}});
      Promise.all([p1,p2]).then(function(v){gSab=v[0];gGiz=v[1];gTz=Date.now();if(g("lbGet").open)gCiz()})}}
  g("lbGq").addEventListener("input",gCiz);
  g("lbGx").onclick=function(){g("lbGet").close()};
  /* Silme: etiket HERKES için listeden kalkar (gizleme işareti). «Kayıtlı» ise ayrıca kaydın kendisi de (yetki varsa) çöp kutusuna taşınır; basılmış iş emirleri etkilenmez. */
  function gSil(o){
    var id=gzk(o),hata=null;
    var gizle=db.ref("etiketGizli/"+id).set(firebase.database.ServerValue.TIMESTAMP).then(function(){return true},function(er){hata=er;return false});
    var sb=o.tur==="s"&&gSab&&gSab[o.m]&&gSab[o.m][o.k];
    var gercek=o.tur==="s"&&(isAdmin()||sb&&sb.ekleyenUid===user.uid)?silCop("etiketSablon/"+o.m,o.k,"Etiket şablonu").then(function(){return true},function(er){hata=hata||er;return false}):Promise.resolve(false);
    return Promise.all([gizle,gercek]).then(function(r){
      if(!r[0]&&!r[1])throw hata||new Error("Silinemedi");
      gGiz=gGiz||{};gGiz[id]=1;
      if(o.tur==="s"){if(gSab&&gSab[o.m])delete gSab[o.m][o.k];if(o.m===tplKey)delete tpl[o.k]}})}
  g("lbGl").addEventListener("click",function(ev){
    var d=ev.target.closest("[data-gd]");
    if(d){ev.stopPropagation();var o=gIt[+d.dataset.gd];if(!o)return;if(!confirm("Bu etiket listeden silinsin mi?\n"+[o.urun,o.ebat,o.kg>0?N(o.kg)+" kg":""].filter(Boolean).join(" · ")+"\n\n(Daha önce basılmış iş emirleri etkilenmez.)"))return;
      d.disabled=true;gSil(o).then(function(){gCiz();toast("🗑 Silindi")}).catch(function(er){d.disabled=false;toast(errText(er))});return}
    var it=ev.target.closest("[data-gi]");if(!it||!gRow)return;var o2=gIt[+it.dataset.gi];if(!o2)return;
    tasUygula(o2);setRow(gRow,o2);gRow.dataset.touched="1";gRow.querySelector(".ok").textContent="📋 getirildi";g("lbGet").close();toast("📋 Getirildi: "+[o2.urun,o2.ebat].filter(Boolean).join(" · ")+" — "+secAd(o2.tip,o2.mag))});
  (function(){var d=g("lbGet"),dn=false,out=function(ev){var r=d.getBoundingClientRect();return ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom};
    d.addEventListener("pointerdown",function(ev){dn=ev.target===d&&out(ev)});d.addEventListener("click",function(ev){if(dn&&ev.target===d&&out(ev))d.close();dn=false})})();

  /* ---- ETİKET → EKSTRUDER geçişi ---- */
  var wE=null;
  /* Etiket aşaması tamamlandı kaydı (bildirim için); kural henüz yayınlanmadıysa sessizce atlanır */
  function etLog(id){try{db.ref("isEmirleri/"+id+"/log/etiket").set({kg:null,kim:ad(),zaman:firebase.database.ServerValue.TIMESTAMP}).catch(function(){})}catch(x){}}
  window.etiketIleri=function(e){
    if(e.etiketYapildi){if(!confirm(e.no+" ("+(e.musteri||"-")+")\nETİKET → EKSTRUDER aşamasına geçirilsin mi?"))return;var u1={};u1["isEmirleri/"+e.id+"/asama"]="ekstruder";hrkEk(u1,e.id,{tur:"ileri",kimden:"etiket",kime:"ekstruder"});db.ref().update(u1).then(function(){etLog(e.id)}).catch(function(er){toast(errText(er))});return}
    wE=e;var C=cols(e),sv=e.etiket||{},eks=[];
    for(var i=0;i<nCol(e);i++)if(!sv["k"+i]){var x=C[i]||{};eks.push([i+1+".",x.en,x.boy].filter(function(v){return v!==undefined&&v!==null&&String(v).trim()!==""}).join(" "))}
    g("lbWT").textContent="Bu iş emri için etiket yapılmadı"+(eks.length?" ("+eks.join(", ")+" sütun)":"")+". Etiket yapmadan Ekstruder'e geçmek istiyor musunuz?";
    g("lbWarn").showModal();
  };
  g("lbWY").onclick=function(){g("lbWarn").close();if(wE)window.etiketAc(wE)};
  g("lbWX").onclick=function(){g("lbWarn").close()};
  /* Dışarı dokununca kapat */
  ["iDlg","lbDlg","lbWarn"].forEach(function(id){
    var d=document.getElementById(id);if(!d)return;var dn=false;
    var out=function(ev){var r=d.getBoundingClientRect();return ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom};
    d.addEventListener("pointerdown",function(ev){dn=ev.target===d&&out(ev)});
    d.addEventListener("click",function(ev){if(dn&&ev.target===d&&out(ev))d.close();dn=false});
  });
  g("lbWS").onclick=function(){
    g("lbWarn").close();if(!wE)return;
    var u2={};u2["isEmirleri/"+wE.id+"/asama"]="ekstruder";u2["isEmirleri/"+wE.id+"/etiketsiz"]=true;hrkEk(u2,wE.id,{tur:"etiketsiz",kimden:"etiket",kime:"ekstruder"});
    db.ref().update(u2).then(function(){etLog(wE.id)}).catch(function(er){toast(errText(er))});
  };
})();
