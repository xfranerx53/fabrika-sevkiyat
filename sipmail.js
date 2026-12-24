/* sipmail.js — (v216, v217) SİPARİŞ MAİLİ: tedarikçiye giden sabit taslak (renkli maddeler, logo, imza, gizlilik yazısı).
   ✉️ Outlook: .msg iner (msgyap.js); açınca Outlook'un yazma penceresi kime/konu/yazı/imza/PDF EKİ hazır gelir. Outlook 2007 dahil.
   Gmail: önce 3 adımlı kısa anlatım çıkar (yapıştırma unutulup mail BOŞ gidiyordu) → yazı panoda, PDF inmiş, Gmail açılır.
   Outlook açılmazsa yedek yol: mailto (her sürüm/program) + PDF iner. Telefon: PDF + düz yazı paylaşılır.
   Ortak yazılar ayarlar/siparisForm/mail {govde, imza (firma satırları; {cep} {mail} kişiden gelir), uyari} — yönetici.
   KİŞİYE ÖZEL İMZA: mailImza/{uid} {ad, cep, mail} — herkes kendisininkini yazar; başkasınınkini yalnız yönetici okur. Kişi bilgisi kodda YOK.
   Yazı işaretleri: satır başı «!» kırmızı, «!!» büyük kırmızı, [köşeli] sarı zemin. Hitap tedarikciler/{id}/hitap. */
(function(){
  var ILK={govde:"Ekte bulunan siparişimizi işleme almanızı gramajlara dikkat etmenizi ve\n[onaylı halini irsaliye ile birlikte] tarafımıza iletmenizi rica ederim.\nİrsaliye ve Faturalara sipariş yazılmasını rica ederiz.\n!Baskısız kolilerde kapakların üstüne koli ölçüsünü baskı yapalım!!!\n!!Palet yüksekliklerini maksimum düzeyde tutalım.\nKolilerin baskılarına yapışmasına ve çapraz olmamasına özen gösterelim.\nFiyat onayı almadan siparişleri işleme almayınız.",
    imza:"Cumhuriyet Mah. Meclis Cad. No:62 (E-5 Üzeri)\n\nSilivri, İstanbul Turkey\n\nGsm.{cep}\nwww.magambalaj.com –\n{mail}",
    uyari:"Gizlilik Uyarısı: Bu ileti ve ekleri, gizlilik arz eden bilgiler içerebilir ve yalnızca iletinin gönderildiği kişi/kişiler veya kuruluşlara özeldir. Bu iletinin tarafınıza yanlışlıkla ulaşmış olması halinde, lütfen iletiyi gizli tutunuz ve göndereni derhal uyararak ileti ve eklerini okumadan ve kopyalamadan sisteminizden siliniz.\n\nConfidentiality Disclaimer: This communication, including its attachments, may contain confidential information and is intended solely for the individual(s) or entit(ies)y stated in this communication. If this email is received in error, please keep it confidential and notify the sender immediately and promptly delete this email from your system, including any of its attachments, without reading or saving them in any manner."};
  var IMG={logo:["mail-logo.png",264,63],dunya:["mail-dunya.jpg",198,73],ef:["mail-efatura.png",75,34],ei:["mail-eirsaliye.png",72,37]};
  var ay=null,im_=null,o=null,t={},telefon=function(){return matchMedia("(pointer:coarse)").matches&&!!navigator.canShare};
  var T=function(k){return ay&&ay[k]?ay[k]:ILK[k]};
  /* kişinin imzası: kayıtlı değilse hesabındaki ad */
  var benim=function(){return{ad:(im_&&im_.ad)||bas(String((rec&&rec.ad)||"").replace(/\(.*?\)/g,"").trim()).replace(/(\S+)$/,function(x){return/\s/.test(String(rec.ad).trim())?x.toLocaleUpperCase("tr"):x}),cep:(im_&&im_.cep)||"",mail:(im_&&im_.mail)||""}};
  var imzaYaz=function(){var b=benim(),x=T("imza");if(!b.cep)x=x.replace(/^.*\{cep\}.*\n?/m,"");if(!b.mail)x=x.replace(/\s*[–-]?\s*\{mail\}/,"");return x.replace("{cep}",b.cep).replace("{mail}",b.mail).trim()};
  var F="font-family:Arial,Helvetica,sans-serif;";
  var bas=function(s){return String(s||"").toLocaleLowerCase("tr").replace(/(^|\s)(\S)/g,function(m,a,b){return a+b.toLocaleUpperCase("tr")})};
  function hitapBul(){if(t.hitap)return t.hitap;var n=bas(String((o.ilgili!=null?o.ilgili:t.yetkili)||"").replace(/\(.*?\)/g,"").split("\n")[0].trim());if(!n)return"";var m=n.match(/^(\S+).*\s(Bey|Hanım|Abi)$/);return m?m[1]+" "+m[2]:"Sayın "+n}
  function satir(l){var st="margin:0 0 13px;"+F+"font-size:13px;font-weight:bold;color:#365f91",m=/^(!{1,2})(?!!)\s*(.*)$/.exec(l);
    if(m){l=m[2];st=st.replace("#365f91","#ee0000");if(m[1].length===2)st=st.replace("13px;font-weight","16px;font-weight")}
    return'<p style="'+st+'">'+esc(l).replace(/\[([^\]]+)\]/g,'<span style="background-color:#ffff00">$1</span>')+'</p>'}
  var bag=function(s){return esc(s).replace(/([\w.+-]+@[\w.-]+\.\w+)|(www\.[\w.-]+\.\w+)/g,function(x,m,w){return'<a href="'+(m?"mailto:"+m:"http://"+w)+'" style="color:#0563c1">'+x+'</a>'})};
  var im=function(k,alt){var g=IMG[k];return'<img src="'+new URL("siparis/"+g[0],location.href).href.split("?")[0]+'" width="'+g[1]+'" height="'+g[2]+'" alt="'+alt+'" style="width:'+g[1]+'px;height:'+g[2]+'px;border:0;vertical-align:middle">'};
  function html(hitap){var ad=benim().ad,p=function(s,x){return'<p style="margin:0 0 '+(x||0)+'px;'+F+'font-size:13px;color:#000">'+s+'</p>'};
    return'<div style="'+F+'font-size:13px;color:#000;max-width:760px">'+
      '<p style="margin:0 0 34px;'+F+'font-size:13px;font-weight:bold;color:#365f91"><b><span style="'+F+'font-size:13px;color:#365f91">'+esc((hitap?hitap+" ":"")+"Merhaba,")+'</span></b></p>'+
      T("govde").split("\n").filter(function(x){return x.trim()}).map(function(x){return satir(x.trim())}).join("")+
      '<table cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 0 25px;border-collapse:collapse"><tr><td colspan="2" style="padding:0 0 40px"><b style="'+F+'font-size:19px;color:#1f497d">İyi çalışmalar...</b></td></tr>'+
      '<tr><td colspan="2" style="padding:0 0 34px">'+im("logo","mag ambalaj")+'</td></tr>'+
      (ad?'<tr><td colspan="2" style="padding:0 0 30px"><b style="'+F+'font-size:24px;color:#1f497d">'+esc(ad)+'</b></td></tr>':"")+
      '<tr><td style="padding:0 42px 0 0;vertical-align:top"><p style="margin:0;'+F+'font-size:16px;font-weight:bold;color:#ee0000">MAG AMBALAJ A.Ş.</p>'+imzaYaz().split("\n").map(function(x){return x.trim()?p(bag(x.trim())):'<p style="margin:0;font-size:12px;line-height:13px">&nbsp;</p>'}).join("")+
      '<p style="margin:14px 0 0;'+F+'font-size:13px;font-style:italic;color:#7f7f7f">Firmamız '+im("ef","e-Fatura")+' ve '+im("ei","e-İrsaliye")+' sistemine tabidir.</p></td><td style="vertical-align:middle">'+im("dunya","")+'</td></tr></table>'+
      '<div style="margin:44px 0 0">'+T("uyari").split("\n").map(function(x){return x.trim()?'<p style="margin:0;'+F+'font-size:10px;line-height:15px;color:#333">'+esc(x.trim())+'</p>':'<p style="margin:0;font-size:10px;line-height:15px">&nbsp;</p>'}).join("")+'</div></div>'}
  var dosyaAd=function(){return((o.no||"")+"-SİPARİŞ FORMU "+(o.firma||"")).replace(/[\\\/:*?"<>|#%&]+/g," ").replace(/\s+/g," ").trim()+".pdf"};
  var el=function(q){return $("dSml").querySelector(q)},kime=function(){return $("mlK").value.trim()},govde=function(){return $("mlB").innerHTML};
  var duz=function(){return $("mlB").innerText.replace(/\u00a0/g," ").replace(/\n{3,}/g,"\n\n").trim()};
  var PDF=null,pdf=function(){return PDF||(PDF=sfPdf(o))};
  function indir(b,ad){var a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=ad;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},60000)}
  async function msg(){var b=await pdf(),g=govde(),E=[{ad:dosyaAd(),tur:"application/pdf",veri:new Uint8Array(await b.arrayBuffer())}];
    for(var k in IMG){var f=IMG[k][0],u=await fetch("siparis/"+f);if(!u.ok)throw new Error("resim okunamadı");
      g=g.replace(new RegExp('src="[^"]*siparis/'+f.replace(".","\\.")+'[^"]*"',"g"),'src="cid:'+k+'@mag"');E.push({ad:f,tur:/png$/.test(f)?"image/png":"image/jpeg",veri:new Uint8Array(await u.arrayBuffer()),cid:k+"@mag"})}
    return msgYap({kime:kime(),konu:$("mlS").value.trim(),duz:duz().replace(/\n/g,"\r\n"),html:'<html><head><meta http-equiv="Content-Type" content="text/html; charset=utf-8"></head><body>'+g+"</body></html>",ekler:E})}
  function hitapSakla(){var h=$("mlH").value.trim();if(o.tedId&&h&&h!==(t.hitap||"")&&h!==hitapBul())db.ref("tedarikciler/"+o.tedId+"/hitap").set(h.slice(0,60)).catch(function(){})}
  function kontrol(){if(/^\S+@\S+\.\S+$/.test(kime()))return true;toast("Önce tedarikçinin e-posta adresini yazın.");$("mlK").focus();return false}
  var IS={
    outlook:async function(){if(!kontrol())return;toast("Outlook maili hazırlanıyor…");var b=await msg();hitapSakla();indir(b,dosyaAd().replace(/\.pdf$/,".msg"));
      adim("✉️ Outlook maili hazır",["Sağ üstte inen <b>.msg</b> dosyasına tıklayın: Outlook'un yazma penceresi açılır.","Kime, konu, yazı, imza ve <b>PDF eki</b> hazırdır. Bakın, <b>Gönder</b>'e basın."],"💡 Bir kez ayarlayın: Chrome'da inen dosyanın yanındaki ⋮ (veya sağ tık) › «Bu tür dosyaları her zaman aç». Sonra bu düğme Outlook'u doğrudan açar.","Açılmadı mı? Düz yazıyla aç",async function(){
        /* yedek yol: hangi mail programı/sürümü olursa olsun mailto çalışır (biçimsiz yazı, PDF ayrıca iner) */
        var u="mailto:"+encodeURIComponent(kime()).replace("%40","@")+"?subject="+encodeURIComponent($("mlS").value.trim())+"&body=",m=duz().split(/\n\s*Gizlilik Uyarısı/)[0].trim();while(encodeURIComponent(m).length>1700)m=m.slice(0,-20);
        indir(await pdf(),dosyaAd());location.href=u+encodeURIComponent(m.replace(/\n/g,"\r\n"));toast("Mail programı açılıyor — inen PDF'i ekleyin")})},
    gmail:async function(){if(!kontrol())return;toast("PDF hazırlanıyor…");var h=govde(),dz=duz(),b=await pdf(),u="https://mail.google.com/mail/?view=cm&fs=1&to="+encodeURIComponent(kime())+"&su="+encodeURIComponent($("mlS").value.trim());hitapSakla();
      adim("✉️ Gmail ile gönder",["Aşağıdaki düğmeye basın: yazı kopyalanır, PDF iner, Gmail açılır.","Gmail'de yazı alanına tıklayıp <b>Ctrl + V</b> yapın. <b>Yapmazsanız mail boş gider.</b>","İnen <b>PDF</b>'i mailin üstüne sürükleyin, sonra <b>Gönder</b>."],"","📋 Kopyala ve Gmail'i aç",async function(){
        await navigator.clipboard.write([new ClipboardItem({"text/html":new Blob([h],{type:"text/html"}),"text/plain":new Blob([dz],{type:"text/plain"})})]);indir(b,dosyaAd());window.open(u,"_blank","noopener")})},
    paylas:async function(){toast("PDF hazırlanıyor…");var f=new File([await pdf()],dosyaAd(),{type:"application/pdf"}),v={files:[f],title:$("mlS").value.trim(),text:duz()};hitapSakla();
      if(navigator.canShare&&navigator.canShare(v)){try{await navigator.share(v)}catch(e){if(e.name==="NotAllowedError")toast("PDF hazır — bir kez daha dokunun");else if(e.name!=="AbortError")throw e}}else{indir(f,f.name);toast("PDF indirildi — maile ekleyin")}},
    imza:function(){imza()},ayar:function(){ayar()},x:function(){$("dSml").close()}};
  function adim(bas_,L,not,dg,is){var d=$("dSmB");if(!d){d=document.createElement("dialog");d.id="dSmB";d.style.cssText="width:min(480px,94vw);margin:auto";document.body.appendChild(d)}
    d.innerHTML='<h3 style="margin-bottom:8px">'+bas_+'</h3><ol style="margin:0 0 10px;padding-left:24px;font-size:16px;line-height:1.5">'+L.map(function(x){return"<li>"+x+"</li>"}).join("")+'</ol>'+(not?'<div class="note" style="margin:0 0 10px;font-size:14px">'+not+'</div>':"")+'<div style="display:flex;gap:8px"><button type="button" class="btn b6" id="smbX">Kapat</button>'+(dg?'<button type="button" class="btn b1" id="smbO">'+dg+'</button>':"")+'</div>';
    $("smbX").onclick=function(){d.close()};if(dg)$("smbO").onclick=function(){is().catch(function(e){toast("Olmadı: "+errText(e))})};d.showModal()}
  function imza(){var d=$("dSmI"),b=benim();if(!d){d=document.createElement("dialog");d.id="dSmI";d.style.cssText="width:min(460px,94vw);margin:auto";document.body.appendChild(d)}
    d.innerHTML='<h3 style="margin-bottom:4px">✍️ İmzam</h3><p class="mut" style="font-size:14px;margin-bottom:8px">Yalnız sizin gönderdiğiniz maillerde çıkar. Firma adresi ve logolar herkeste aynıdır.</p><label for="smi1">Ad soyad</label><input id="smi1" maxlength="80"><label for="smi2" style="margin-top:8px">Cep telefonu (isteğe bağlı)</label><input id="smi2" type="tel" maxlength="30" placeholder="+90 5.. ... .. .."><label for="smi3" style="margin-top:8px">E-posta (isteğe bağlı)</label><input id="smi3" type="email" maxlength="80"><div class="err" id="smiE" style="margin-top:6px"></div><div style="display:flex;gap:8px"><button type="button" class="btn b6" id="smiX">Vazgeç</button><button type="button" class="btn b1" id="smiK">Kaydet</button></div>';
    $("smi1").value=b.ad;$("smi2").value=b.cep;$("smi3").value=b.mail;$("smiX").onclick=function(){d.close()};
    $("smiK").onclick=async function(){var v={ad:$("smi1").value.trim(),cep:$("smi2").value.trim(),mail:$("smi3").value.trim()};if(!v.ad)return void($("smiE").textContent="Ad soyad yazın.");if(v.mail&&!/^\S+@\S+\.\S+$/.test(v.mail))return void($("smiE").textContent="E-posta adresi geçersiz görünüyor.");
      try{await db.ref("mailImza/"+user.uid).set(v);im_=v;d.close();toast("✓ İmzanız kaydedildi");sipMailAc(o)}catch(e){$("smiE").textContent=errText(e)}};d.showModal()}
  window.sipMailAc=async function(sip){o=sip;t=sTed.find(function(x){return x.id===o.tedId})||{};PDF=null;
    try{ay=(await db.ref("ayarlar/siparisForm/mail").once("value")).val()||{}}catch(e){ay={}}
    try{im_=(await db.ref("mailImza/"+user.uid).once("value")).val()}catch(e){im_=null}
    var d=$("dSml");if(!d){d=document.createElement("dialog");d.id="dSml";document.body.appendChild(d);
      d.addEventListener("click",function(e){var b=e.target.closest("[data-ml]");if(!b){if(e.target.closest("#mlB a"))e.preventDefault();return}b.disabled=true;Promise.resolve().then(function(){return IS[b.dataset.ml]()}).catch(function(er){toast("Olmadı: "+errText(er))}).then(function(){b.disabled=false})})}
    var mob=telefon();
    d.innerHTML='<div class="sfUst"><b>✉️ Sipariş maili '+esc(o.no||"")+'</b><button type="button" class="btn b6 sm" data-ml="x" style="width:auto;margin:0">✕ Kapat</button></div>'+
      '<div class="mlU"><label for="mlK">Kime</label><input id="mlK" type="email" autocomplete="off" placeholder="tedarikçinin e-postası"><label for="mlS">Konu</label><input id="mlS" maxlength="150"><label for="mlH">Hitap</label><input id="mlH" maxlength="60" placeholder="Örn: Samet Bey"></div>'+
      '<div class="mlD">'+(mob?'<button type="button" class="btn b1" data-ml="paylas">📤 Maile ekle ve gönder (PDF + yazı)</button>':'<button type="button" class="btn b1" data-ml="outlook">✉️ Outlook ile gönder<small>Outlook açılır, PDF ekli hazır</small></button><button type="button" class="btn b3" data-ml="gmail">✉️ Gmail ile gönder<small>kısa anlatımla açılır</small></button>')+'</div>'+
      (im_?"":'<div class="note" style="margin:0 0 8px">✍️ İmzanız henüz kayıtlı değil. «İmzam»a basıp cep ve e-postanızı bir kez yazın.</div>')+'<div class="mut" style="font-size:13px;margin:0 0 4px">📎 '+esc(dosyaAd())+' · Yazıya dokunup bu maile özel düzeltebilirsiniz.</div><div id="mlB" contenteditable="true" spellcheck="false"></div><div style="display:flex;gap:8px;margin-top:8px"><button type="button" class="btn b7" data-ml="imza" style="margin:0">✍️ İmzam</button>'+(isAdmin()?'<button type="button" class="btn b6" data-ml="ayar" style="margin:0">⚙️ Ortak yazıyı değiştir</button>':"")+'</div>';
    $("mlK").value=/^\S+@\S+\.\S+$/.test(o.irtibat||"")?o.irtibat:t.mail||"";$("mlS").value="MAG AMBALAJ A.Ş. SİPARİŞ "+(o.no||"");$("mlH").value=hitapBul();
    var ciz=function(){$("mlB").innerHTML=html($("mlH").value.trim())};ciz();
    $("mlH").oninput=function(){var p=$("mlB").querySelector("p span");if(p)p.textContent=(this.value.trim()?this.value.trim()+" ":"")+"Merhaba,"};
    if(!d.open)d.showModal();d.scrollTop=0;pdf().catch(function(){PDF=null})};
  window.sipMailAyar=async function(){try{ay=(await db.ref("ayarlar/siparisForm/mail").once("value")).val()||{}}catch(e){ay={}}ayar()}; /* v243: Yönetici Paneli › Ayarlar */
  function ayar(){var d=$("dSmA");if(!d){d=document.createElement("dialog");d.id="dSmA";document.body.appendChild(d)}
    d.innerHTML='<h3 style="margin-bottom:6px">⚙️ Sabit mail taslağı</h3><label for="sma1">Yazı</label><div class="mut" style="font-size:13px">Satır başına <b>!</b> koyarsanız kırmızı, <b>!!</b> koyarsanız büyük kırmızı olur. <b>[köşeli]</b> içine yazılan sarı işaretlenir.</div><textarea id="sma1" rows="9" maxlength="3000"></textarea><label for="sma3" style="margin-top:8px">İmzadaki firma satırları</label><div class="mut" style="font-size:13px"><b>{cep}</b> ve <b>{mail}</b> yerine gönderen kişinin kendi bilgisi gelir.</div><textarea id="sma3" rows="7" maxlength="800"></textarea><label for="sma4" style="margin-top:8px">Gizlilik yazısı</label><textarea id="sma4" rows="6" maxlength="3000"></textarea><div class="err" id="smaE" style="margin-top:6px"></div><div style="display:flex;gap:8px"><button type="button" class="btn b6" id="smaX">Vazgeç</button><button type="button" class="btn b1" id="smaK">Kaydet</button></div>';
    [["sma1","govde"],["sma3","imza"],["sma4","uyari"]].forEach(function(x){$(x[0]).value=T(x[1])});$("smaX").onclick=function(){d.close()};
    $("smaK").onclick=async function(){try{await db.ref("ayarlar/siparisForm/mail").set({govde:$("sma1").value.trim(),imza:$("sma3").value.trim(),uyari:$("sma4").value.trim()});d.close();toast("Kaydedildi");if(o&&$("dSml")&&$("dSml").open)sipMailAc(o)}catch(e){$("smaE").textContent=errText(e)}};d.showModal()}
})();
