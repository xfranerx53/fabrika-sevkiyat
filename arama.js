(function(){
  var g=function(i){return document.getElementById(i)};
  var low=function(x){return String(x==null?"":x).toLocaleLowerCase("tr-TR")};
  var done=function(e){return e.asama==="bitti"||e.aktarildi};
  function hay(e){var c="";try{c=icols(e).map(function(x){x=x&&typeof x==="object"?x:{};return[x.en,x.boy,x.mikron,x.korona,x.kg,x.mik].join(" ")}).join(" ")}catch(z){}
    return low([e.no,e.musteri,e.isAdi,e.stok,e.urunAdi,e.fx,e.formul,e.renk,c].join(" "))}
  /* v173: Getir — müşterinin geçmişteki HER AYRI EBADI ayrı satır; tikleyerek (en çok 3) seçilenler yeni iş emrine sütun olarak gelir */
  var SEC=[],EB=[],TUM=null,TZ=0; /* TUM: geçmişin tamamı (ekran yalnız son 300 iş emrini tutar) — Getir açılınca bir kez okunur, 10 dk saklanır */
  var T=function(v){return v==null||typeof v==="object"?"":String(v)};
  var nk=function(v){return low(T(v)).replace(/\s+/g,"").replace(/[×x]/g,"*")};
  function ebatlar(L){var M={};
    L.forEach(function(e){var C=[];try{C=icols(e)}catch(z){}C.forEach(function(c){c=c&&typeof c==="object"?c:{};if(!T(c.en)&&!(+c.kg>0)&&!(+c.mik>0))return;
      var k=[nk(e.musteri),nk(c.en),nk(c.boy),nk(c.mikron),nk(c.korona),nk(c.urunAdi||e.urunAdi),nk(e.formul),nk(c.renk||e.renk),nk(e.stok)].join("|");
      var t=e.spTarih||"",z=+e.eklenmeTarihi||0,o=M[k];
      if(!o)M[k]=o={k:k,n:0,e:e,c:c,t:t,z:z};o.n++;if(t>o.t||(t===o.t&&z>o.z)){o.e=e;o.c=c;o.t=t;o.z=z}})});
    return Object.keys(M).map(function(k){return M[k]}).sort(function(a,b){return low(a.e.musteri).localeCompare(low(b.e.musteri),"tr")||(b.t>a.t?1:b.t<a.t?-1:b.z-a.z)})}
  function satir(o,i){var e=o.e,c=o.c,on=SEC.indexOf(o.k)>-1;
    var eb=[T(c.en),T(c.boy)].filter(Boolean).join(" · boy ");
    var ek=[T(c.mikron)?T(c.mikron)+" µ":"",T(c.korona),T(c.urunAdi||e.urunAdi),T(c.renk||e.renk)].filter(Boolean).join(" · ");
    return '<label data-i="'+i+'" style="display:flex;gap:10px;align-items:flex-start;margin:6px 0;padding:8px 10px;border:1.5px solid '+(on?'#2563eb':'#cbd5e1')+';border-radius:10px;background:'+(on?'#eff6ff':'#fff')+';cursor:pointer;text-transform:none">'+
      '<input type="checkbox" data-k="'+esc(o.k)+'"'+(on?" checked":"")+' style="width:24px;height:24px;margin-top:2px;flex:0 0 auto">'+
      '<div style="min-width:0"><b style="font-size:17px">'+esc(eb||"(ebat yok)")+'</b>'+(ek?' <span style="font-weight:700">· '+esc(ek)+'</span>':'')+
      '<div style="font-size:13px;color:#475569;margin-top:2px">'+esc(T(e.musteri)||"-")+(T(e.formul)?" · "+esc(T(e.formul)):"")+(T(e.stok)?" · "+esc(T(e.stok)):"")+'</div>'+
      '<div style="font-size:12px;color:#64748b">son: '+esc(T(e.no))+(o.t?" · "+esc(o.t.split("-").reverse().join(".")):"")+(cMik(c)?" · "+cMik(c):"")+(o.n>1?" · <b>"+o.n+" kez</b> yazılmış":"")+'</div></div></label>'}
  function liste(){
    var w=low(g("gQ").value).split(/\s+/).filter(Boolean),a=g("gD1").value,b=g("gD2").value;
    var L=(TUM||window.isE||[]).filter(function(e){var h=hay(e),t=e.spTarih||"";return w.every(function(k){return h.indexOf(k)>-1})&&(!a||t>=a)&&(!b||t<=b)});
    EB=ebatlar(L);
    ozet();
    try{g("gtL").innerHTML=EB.length?EB.slice(0,150).map(satir).join(""):'<div class="empty">'+(w.length?"Aramaya uygun ebat yok.":"Müşteri adı yazın (ör. güneli).")+'</div>'}catch(x){g("gtL").innerHTML='<div class="empty">Liste gösterilemedi.</div>'}
    ozet();
  }
  function ozet(){g("gSum").innerHTML=EB.length+" ayrı ebat"+(EB.length>150?" (ilk 150 gösteriliyor, aramayı daraltın)":"")+' <span style="color:#2563eb">· '+SEC.length+' seçili (en çok 3)</span>';
    var bt=g("gOk");if(bt){bt.disabled=!SEC.length;bt.textContent=SEC.length?"📋 Seçilen "+SEC.length+" ebadı getir":"Ebat seçin"}}
  g("iGet").onclick=function(){g("gQ").value="";g("gD1").value="";g("gD2").value="";SEC=[];liste();g("gDlg").showModal();
    if(!TUM||Date.now()-TZ>600000){g("gSum").textContent="Geçmiş iş emirleri yükleniyor…";db.ref("isEmirleri").once("value").then(function(x){var o=x.val()||{};TUM=Object.keys(o).map(function(k){return Object.assign({id:k},window.fiyEk?fiyEk(k,o[k]):o[k])});TZ=Date.now();liste()}).catch(function(){liste()})}};
  ["gQ","gD1","gD2"].forEach(function(i){g(i).addEventListener("input",liste);if(i!=="gQ")g(i).addEventListener("change",liste)});
  g("gX").onclick=function(){g("gDlg").close()};
  g("gtL").addEventListener("change",function(ev){var x=ev.target.closest("input[data-k]");if(!x)return;var k=x.dataset.k,p=SEC.indexOf(k);
    if(x.checked&&p<0){if(SEC.length>=3){x.checked=false;toast("Bir iş emrine en çok 3 ebat sığar.");return}SEC.push(k)}else if(!x.checked&&p>-1)SEC.splice(p,1);
    var lb=x.closest("label");if(lb){lb.style.borderColor=x.checked?"#2563eb":"#cbd5e1";lb.style.background=x.checked?"#eff6ff":"#fff"}ozet()});
  g("gOk").onclick=function(){
    var S=SEC.map(function(k){return EB.find(function(o){return o.k===k})}).filter(Boolean);if(!S.length)return;
    var src=S[0].e,c={};["musteri","isAdi","stok","fx","formul","baskiVar","urunAdi","renk","fiyat","kdvDahil","paraBirimi"].forEach(function(k){if(src[k]!==undefined)c[k]=src[k]});
    c.siparis=S.map(function(o){var x={};Object.keys(o.c).forEach(function(k){if(k!=="_bos")x[k]=o.c[k]});if(!x.urunAdi&&o.e.urunAdi)x.urunAdi=o.e.urunAdi;if(!x.renk&&o.e.renk&&o.e===src)x.renk=o.e.renk;return x});
    var fark=S.some(function(o){return nk(o.e.musteri)!==nk(src.musteri)||nk(o.e.formul)!==nk(src.formul)});
    g("gDlg").close();if(window.taslakTasi)taslakTasi("iDlg");g("iDlg").close();
    iAc(c);iEdit=null;
    g("iT").textContent="Yeni iş emri";g("iGet").style.display="";
    g("iNo").value=iNext();g("iTr").value=bugun();iQrGuncelle();
    toast("Getirildi: "+S.length+" ebat"+(fark?" — ⚠ seçilenlerin müşterisi/formülü farklı, üst bilgiler ilk seçilenden":""));
  };
  var d=g("gDlg"),dn=false,out=function(ev){var r=d.getBoundingClientRect();return ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom};
  d.addEventListener("pointerdown",function(ev){dn=ev.target===d&&out(ev)});
  d.addEventListener("click",function(ev){if(dn&&ev.target===d&&out(ev))d.close();dn=false});
})();
