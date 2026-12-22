/* sipform.js — (v210) SİPARİŞ FORMU: tedarikçiye giden resmî form (sahibin Excel «SİPARİŞ FORMU»nun aynısı).
   Sipariş kaydından üretilir: önizleme → 🖨️ Yazdır · 📄 PDF · 📤 Paylaş (telefonda WhatsApp/e-posta) · ✉️ E-posta.
   Sipariş alanları (siparisler/{id}): no, veren, teslimIst (YYYY-AA-GG), odeme, yer, pb (TRY|USD|EUR), satirlar[].ozellik.
   Fiyatlar yalnız yöneticide (fiyatlar/siparis/{id}: f, kdv, kdvDahil, pb) → yönetici olmayanın formunda fiyat sütunları boş kalır.
   Sabit yazılar: ayarlar/siparisForm {ust, sart, alt} — yönetici önizlemedeki «⚙️ Form yazıları»ndan değiştirir. */
(function(){
  var A4W=794,A4H=1123,ay=null,acikId="";
  var ILK={ust:"MAG AMBALAJ A.Ş\nCUMHURİYET MAHALLESİ MECLİS CADDESİ NO:62\nSİLİVRİ / İSTANBUL",
    sart:["Döviz cinsi alımlarda fatura tarihindeki TCMB döviz satış kuru geçerlidir.","Sevk edilen ürünlere ait analiz sertifikası (Türkçe) gönderilecektir.","Sipariş numarasının sevkiyat esnasında irsaliye ve faturaya yazılmasını önemle rica ederiz.","Ambar mal alış saatlerimiz 08:30-12:00 / 14:00-17:00 arasındadır.","Belirtilen termin tarihinde teslim edilmeyen ürünlerden doğacak zararlar tedarikçi firmaya fatura edilir.","Ürüne ait ambalaj üzerinde Türkçe etiket bilgileri olacak. Oluşacak yasal sorunlarda üretici firma sorumlu olacaktır.","Ürünün nakliyesi esnasında oluşan zararlar tedarikçi firma tarafından karşılanır.","Kalite kontrolünden geçmeyen ürünler firmaya iade edilir.","Kanuni mücbir sebepler ve olağanüstü haller dışında teslim şartlarını tedarikçi firma taahhüt eder.","İhtilaf halinde İstanbul Mahkemeleri ve İcra Daireleri yetkilidir.","Yukarıdaki satış koşullarını ve siparişi aynen kabul ediyorum."].join("\n"),
    alt:"SİPARİŞ FORMUNU TESLİM TARİHİ BELİRTEREK LÜTFEN FAKS VEYA E-MAİL İLE İLETİNİZ.\n24 SAAT İÇİNDE ONAYI GELMEYEN SİPARİŞLER İPTAL EDİLECEKTİR."};
  var br=function(s){return esc(String(s==null?"":s).trim()).replace(/\n/g,"<br>")};
  var T=function(k){return ay&&ay[k]?ay[k]:ILK[k]};
  async function ayarOku(){if(ay)return;try{ay=(await db.ref("ayarlar/siparisForm").once("value")).val()||{}}catch(e){ay=null}}
  var bul=function(id){return sSip.find(function(x){return x.id===id})};
  var PAD={TRY:"TL",USD:"USD",EUR:"EUR"};
  var pr=function(n,pb){return(PB[pb]||"₺")+(+n||0).toLocaleString("tr-TR",{minimumFractionDigits:2,maximumFractionDigits:2})};

  function html(o){
    var t=sTed.find(function(x){return x.id===o.tedId})||{},pf=isAdmin()?(fyat.siparis||{})[o.id]:null,pb=o.pb||"TRY",L=satirlar(o),n=0,top=0,
      a={h:0,k:0,t:0};
    var R=L.map(function(x,i){var p=pf&&pf.f?pf.f[i]:null,q=+x.miktar||0;if(p!=null){n++;top+=p*q;var v=kdvHesap({tutar:+p,kdv:pf.kdv,kdvDahil:pf.kdvDahil},q);a.h+=v.h;a.k+=v.k;a.t+=v.t}
      return'<tr class="u"><td>'+br(String(x.ad||"").replace(/^((?:EKO )?magpack) (?=MARKALI)/,"$1\n"))+'</td><td>'+br(x.ozellik||x.ebat||"")+'</td><td>'+esc(fmt(q))+'</td><td>'+esc((UL[x.birim]||x.birim||"").toLocaleUpperCase("tr"))+'</td><td>'+(p!=null?esc(pr(p,pb)):"")+'</td><td class="r">'+(p!=null?esc(pr(p*q,pb)):"")+'</td></tr>'});
    while(R.length<5)R.push('<tr class="u"><td></td><td></td><td></td><td></td><td></td><td></td></tr>');
    var ts=function(l,v){return'<tr class="t"><td colspan="5" class="r"><b>'+l+'</b></td><td class="r">'+v+'</td></tr>'};
    var alt=!n?ts("TOPLAM",""):+pf.kdv>0?ts("ARA TOPLAM",esc(pr(a.h,pb)))+ts("KDV %"+esc(fmt(pf.kdv)),esc(pr(a.k,pb)))+ts("GENEL TOPLAM","<b>"+esc(pr(a.t,pb))+"</b>"):ts("TOPLAM","<b>"+esc(pr(top,pb))+"</b>");
    var irt=o.irtibat!=null?o.irtibat:(t.mail||t.tel||""),b2=function(l,v,l2,v2){return'<tr class="b"><td>'+l+'</td><td>'+v+'</td><td colspan="2">'+l2+'</td><td colspan="2">'+v2+'</td></tr>'};
    var veren=o.veren||String(o.ekleyen||"").replace(/\s*\([^)]*\)$/,"");
    return'<div class="spf"><table><colgroup><col style="width:28.4%"><col style="width:27.2%"><col style="width:10.8%"><col style="width:8%"><col style="width:10.6%"><col style="width:15%"></colgroup>'+
      '<tr><td colspan="6" class="ust"><div class="us"><img src="siparis/logo-mag.jpg" alt="mag ambalaj"><div>'+br(T("ust"))+'</div><img src="siparis/logo-magpack.jpg" alt="magpack"></div></td></tr>'+
      '<tr><td colspan="6" class="bas">SİPARİŞ FORMU</td></tr>'+
      b2("FİRMA :","<b>"+br(t.unvan||o.firma||"-")+"</b>","SİPARİŞ NO :","<b>"+esc(o.no||"-")+"</b>")+
      b2("İLGİLİ :",br((o.ilgili!=null?o.ilgili:t.yetkili)||"-"),"SİPARİŞ TARİHİ :",esc(tarih(o.eklenmeTarihi||Date.now())))+
      b2("İRTİBAT :",br(irt||"-"),"SİPARİŞİ VEREN :",esc(veren))+
      b2("TESLİM TARİHİ :",o.teslimIst?"<b>"+esc(trDate(o.teslimIst))+"</b>":"-","PARA BİRİMİ :",PAD[pb]||"TL")+
      '<tr class="h"><td>ÜRÜN / HİZMET ADI</td><td>ÖZELLİKLER</td><td>MİKTAR</td><td>BİRİM</td><td>BİRİM FİYAT</td><td>TUTAR</td></tr>'+R.join("")+alt+
      '<tr><td colspan="6" class="ara">TESLİMAT BİLGİLERİ</td></tr>'+
      '<tr class="b"><td>ÖDEME ŞEKLİ</td><td><b>'+(br(o.odeme)||"-")+'</b></td><td colspan="4" rowspan="'+(o.not?3:2)+'" class="fat"><b>FATURA BİLGİLERİ : '+br(T("ust"))+'</b></td></tr>'+
      '<tr class="b"><td>TESLİM YERİ</td><td><b>'+(br(o.yer)||"Fabrikamız")+'</b></td></tr>'+(o.not?'<tr class="b"><td>NOT</td><td>'+br(o.not)+'</td></tr>':'')+
      '<tr><td colspan="6" class="sart">'+T("sart").split("\n").filter(function(x){return x.trim()}).map(function(x){return"<div>"+esc(x)+"</div>"}).join("")+'</td></tr>'+
      '<tr><td colspan="6" class="son">'+br(T("alt"))+'</td></tr>'+
      '<tr class="im"><td colspan="2">SATIN ALMA SORUMLUSU</td><td colspan="4">TEDARİKÇİ FİRMA</td></tr>'+
      '<tr class="im2"><td colspan="2">'+esc(veren)+'</td><td colspan="4"></td></tr></table></div>'}

  function kutu(){var d=$("dSpf");if(d)return d;d=document.createElement("dialog");d.id="dSpf";
    d.innerHTML='<div class="sfUst"><b id="spT"></b><button type="button" class="btn b6 sm" data-sf="x" style="width:auto;margin:0">✕ Kapat</button></div>'+
      '<div class="sfBtn"><button type="button" class="btn b1" data-sf="paylas">📤 Paylaş</button><button type="button" class="btn b3" data-sf="pdf">📄 PDF indir</button><button type="button" class="btn b7" data-sf="yaz">🖨️ Yazdır</button><button type="button" class="btn b6" data-sf="mail">✉️ E-posta</button></div>'+
      '<div id="spU"></div><div id="spO"><div id="spI"></div></div><button type="button" class="btn b6 hide" data-sf="ayar" id="spA" style="margin:8px 0 0">⚙️ Form yazıları (adres, şartlar)</button>';
    document.body.appendChild(d);
    d.addEventListener("click",function(e){var b=e.target.closest("[data-sf]");if(!b)return;var k=b.dataset.sf;if(k==="x")return d.close();if(k==="ayar")return ayarAc2();
      b.disabled=true;Promise.resolve(({paylas:paylas,pdf:indir,yaz:yazdir,mail:mail})[k]()).catch(function(er){if(!er||er.name!=="AbortError")toast("Olmadı: "+errText(er))}).then(function(){b.disabled=false})});
    return d}
  function sigdir(){var o=$("spO"),i=$("spI");if(!o||!o.clientWidth)return;var k=Math.min(1,o.clientWidth/A4W);i.style.transform="scale("+k+")";o.style.height=Math.ceil(i.offsetHeight*k)+"px"}
  window.addEventListener("resize",sigdir);
  var epo=function(o){var t=sTed.find(function(x){return x.id===o.tedId})||{};return/^\S+@\S+\.\S+$/.test(o.irtibat||"")?o.irtibat:t.mail||""};
  window.sfAc=async function(id){var o=bul(id);if(!o)return toast("Sipariş bulunamadı.");await ayarOku();acikId=id;var d=kutu(),t=sTed.find(function(x){return x.id===o.tedId})||{};
    $("spT").textContent="🧾 Sipariş formu "+(o.no||"");$("spI").innerHTML=html(o);$("spA").classList.toggle("hide",!isAdmin());
    var pf=isAdmin()?(fyat.siparis||{})[id]:null,U=[];
    if(isAdmin()&&satirlar(o).some(function(x,i){return!pf||!pf.f||pf.f[i]==null}))U.push("Fiyatı yazılmamış ürün var.");
    if(!isAdmin())U.push("Fiyatları yalnız yönetici görür; bu formda fiyat sütunları boştur.");
    if(!epo(o))U.push("Tedarikçinin e-postası kayıtlı değil (Tedarikçiler › ✏️).");
    $("spU").innerHTML=U.length?'<div class="note" style="margin:0 0 8px">'+U.map(esc).join("<br>")+'</div>':"";
    if(!d.open)d.showModal();d.scrollTop=0;sigdir();[].forEach.call(d.querySelectorAll("img"),function(im){im.onload=sigdir})};

  var adi=function(o){return("Siparis "+(o.no||"")+" - "+(o.firma||"")).replace(/[\\\/:*?"<>|#%&]+/g," ").replace(/\s+/g," ").trim()+".pdf"};
  async function pdfYap(o){await pdfHazir();var k=document.createElement("div");k.style.cssText="position:absolute;left:-10000px;top:0;width:"+A4W+"px;background:#fff";k.innerHTML=html(o);document.body.appendChild(k);
    try{await Promise.all([].map.call(k.querySelectorAll("img"),function(i){return i.complete?0:new Promise(function(ok){i.onload=i.onerror=ok})}));
      var c=await html2canvas(k,{scale:2.5,backgroundColor:"#fff",logging:false}),pdf=new window.jspdf.jsPDF({orientation:"portrait",unit:"mm",format:"a4",compress:true}),
        s=Math.min(210/c.width,297/c.height),w=c.width*s,h=c.height*s;pdf.addImage(c.toDataURL("image/jpeg",.95),"JPEG",(210-w)/2,0,w,h);return pdf.output("blob")}
    finally{k.remove()}}
  window.sfPdf=pdfYap;
  function kaydet(b,ad){var a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=ad;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},60000)}
  async function indir(){var o=bul(acikId);toast("PDF hazırlanıyor…");kaydet(await pdfYap(o),adi(o));toast("✓ PDF indirildi")}
  async function paylas(){var o=bul(acikId);toast("PDF hazırlanıyor…");var b=await pdfYap(o),f=new File([b],adi(o),{type:"application/pdf"});
    if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:"Sipariş formu "+(o.no||"")});return}catch(e){if(e.name==="AbortError")return}}
    kaydet(b,f.name);toast("Bu cihaz doğrudan paylaşamıyor — PDF indirildi, WhatsApp'a ya da e-postaya ekleyin.")}
  async function mail(){var o=bul(acikId),t=sTed.find(function(x){return x.id===o.tedId})||{};if(!epo(o))return toast("Önce tedarikçiye e-posta ekleyin (Tedarikçiler › ✏️).");
    kaydet(await pdfYap(o),adi(o));toast("PDF indirildi — açılan e-postaya ekleyin.");
    location.href="mailto:"+encodeURIComponent(epo(o)).replace("%40","@")+"?subject="+encodeURIComponent("MAG AMBALAJ sipariş formu "+(o.no||""))+"&body="+encodeURIComponent("Merhaba"+(o.ilgili||t.yetkili?" "+(o.ilgili||t.yetkili):"")+",\n\n"+(o.no?o.no+" numaralı ":"")+"sipariş formumuz ektedir. Onayınızı ve teslim tarihini bildirmenizi rica ederiz.\n\n"+(o.veren||"")+"\nMAG AMBALAJ A.Ş")}
  function yazdir(){var o=bul(acikId),P=$("prn"),s=document.createElement("style"),t=document.title;s.textContent="@media print{@page{size:A4 portrait;margin:0}#prn{height:296mm!important;padding:0!important}#prn .spf{transform-origin:top left}}";
    document.head.appendChild(s);P.innerHTML=html(o);P.classList.add("meas");P.style.width=A4W+"px";var h=P.firstElementChild.offsetHeight;P.classList.remove("meas");P.style.width="";
    if(h>A4H-4)P.firstElementChild.style.transform="scale("+((A4H-4)/h)+")";
    document.title=adi(o).replace(/\.pdf$/,"");window.onafterprint=function(){document.title=t;P.innerHTML="";s.remove();window.onafterprint=null};setTimeout(function(){window.print()},300)}

  function ayarAc2(){var d=$("dSpfA");if(!d){d=document.createElement("dialog");d.id="dSpfA";document.body.appendChild(d)}
    d.innerHTML='<h3 style="margin-bottom:6px">⚙️ Form yazıları</h3><label for="sfa1">Firma başlığı ve fatura bilgileri</label><textarea id="sfa1" rows="5" maxlength="600"></textarea><label for="sfa2" style="margin-top:8px">Şartlar (her satır bir madde)</label><textarea id="sfa2" rows="11" maxlength="4000"></textarea><label for="sfa3" style="margin-top:8px">Alt uyarı</label><textarea id="sfa3" rows="3" maxlength="600"></textarea><div class="err" id="sfaE" style="margin-top:6px"></div><div style="display:flex;gap:8px"><button type="button" class="btn b6" id="sfaX">Vazgeç</button><button type="button" class="btn b1" id="sfaK">Kaydet</button></div>';
    $("sfa1").value=T("ust");$("sfa2").value=T("sart");$("sfa3").value=T("alt");$("sfaX").onclick=function(){d.close()};
    $("sfaK").onclick=async function(){var v={ust:$("sfa1").value.trim(),sart:$("sfa2").value.trim(),alt:$("sfa3").value.trim()};if(!v.ust)return void($("sfaE").textContent="Firma başlığı gerekli.");
      try{await db.ref("ayarlar/siparisForm").set(Object.assign({kim:String(rec.ad||"").slice(0,100),z:firebase.database.ServerValue.TIMESTAMP},v));ay=v;d.close();sfAc(acikId);toast("Kaydedildi")}catch(e){$("sfaE").textContent=errText(e)}};d.showModal()}

  /* sıradaki sipariş no: yıl (2 hane) + sıra (26004, 26005 …). Excel'de en son 26003 vardı. */
  window.sfNo=function(){var y=new Date().getFullYear()%100,m=y===26?26003:y*1000;sSip.forEach(function(o){var n=+o.no;if(Math.floor(n/1000)===y&&n>m)m=n});return String(m+1)};
})();
