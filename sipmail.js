/* sipmail.js — (v216) SİPARİŞ MAİLİ: tedarikçiye giden sabit taslak (sahibin Outlook'tan attığı mailin aynısı: renkli maddeler, logo, imza, gizlilik yazısı).
   ✉️ Outlook: .eml (X-Unsent) iner; açınca kime/konu/yazı/imza/PDF EKİ hazır «gönder» penceresi gelir.
   Gmail: biçimli yazı panoya kopyalanır + PDF iner + Gmail yazma penceresi açılır (Ctrl+V, PDF'i ekle).
   Telefon: PDF + düz yazı paylaşılır. Sabit yazılar ayarlar/siparisForm/mail {govde, ad, imza, uyari} (cep telefonu yalnız veritabanında; kodda YOK).
   Yazı işaretleri: satır başı «!» kırmızı, «!!» büyük kırmızı, [köşeli] sarı zemin. Hitap tedarikciler/{id}/hitap. */
(function(){
  var ILK={govde:"Ekte bulunan siparişimizi işleme almanızı gramajlara dikkat etmenizi ve\n[onaylı halini irsaliye ile birlikte] tarafımıza iletmenizi rica ederim.\nİrsaliye ve Faturalara sipariş yazılmasını rica ederiz.\n!Baskısız kolilerde kapakların üstüne koli ölçüsünü baskı yapalım!!!\n!!Palet yüksekliklerini maksimum düzeyde tutalım.\nKolilerin baskılarına yapışmasına ve çapraz olmamasına özen gösterelim.\nFiyat onayı almadan siparişleri işleme almayınız.",
    ad:"",imza:"Cumhuriyet Mah. Meclis Cad. No:62 (E-5 Üzeri)\nSilivri, İstanbul Turkey\n\nwww.magambalaj.com",
    uyari:"Gizlilik Uyarısı: Bu ileti ve ekleri, gizlilik arz eden bilgiler içerebilir ve yalnızca iletinin gönderildiği kişi/kişiler veya kuruluşlara özeldir. Bu iletinin tarafınıza yanlışlıkla ulaşmış olması halinde, lütfen iletiyi gizli tutunuz ve göndereni derhal uyararak ileti ve eklerini okumadan ve kopyalamadan sisteminizden siliniz.\n\nConfidentiality Disclaimer: This communication, including its attachments, may contain confidential information and is intended solely for the individual(s) or entit(ies)y stated in this communication. If this email is received in error, please keep it confidential and notify the sender immediately and promptly delete this email from your system, including any of its attachments, without reading or saving them in any manner."};
  var IMG={logo:["mail-logo.png",264,63],dunya:["mail-dunya.jpg",198,73],ef:["mail-efatura.png",75,34],ei:["mail-eirsaliye.png",72,37]};
  var ay=null,o=null,t={},telefon=function(){return matchMedia("(pointer:coarse)").matches&&!!navigator.canShare};
  var T=function(k){return ay&&ay[k]?ay[k]:ILK[k]};
  var F="font-family:Arial,Helvetica,sans-serif;";
  var bas=function(s){return String(s||"").toLocaleLowerCase("tr").replace(/(^|\s)(\S)/g,function(m,a,b){return a+b.toLocaleUpperCase("tr")})};
  function hitapBul(){if(t.hitap)return t.hitap;var n=bas(String((o.ilgili!=null?o.ilgili:t.yetkili)||"").replace(/\(.*?\)/g,"").split("\n")[0].trim());if(!n)return"";var m=n.match(/^(\S+).*\s(Bey|Hanım|Abi)$/);return m?m[1]+" "+m[2]:"Sayın "+n}
  function satir(l){var st="margin:0 0 13px;"+F+"font-size:13px;font-weight:bold;color:#365f91",m=/^(!{1,2})(?!!)\s*(.*)$/.exec(l);
    if(m){l=m[2];st=st.replace("#365f91","#ee0000");if(m[1].length===2)st=st.replace("13px;font-weight","16px;font-weight")}
    return'<p style="'+st+'">'+esc(l).replace(/\[([^\]]+)\]/g,'<span style="background-color:#ffff00">$1</span>')+'</p>'}
  var bag=function(s){return esc(s).replace(/([\w.+-]+@[\w.-]+\.\w+)|(www\.[\w.-]+\.\w+)/g,function(x,m,w){return'<a href="'+(m?"mailto:"+m:"http://"+w)+'" style="color:#0563c1">'+x+'</a>'})};
  var im=function(k,alt){var g=IMG[k];return'<img src="'+new URL("siparis/"+g[0],location.href).href.split("?")[0]+'" width="'+g[1]+'" height="'+g[2]+'" alt="'+alt+'" style="width:'+g[1]+'px;height:'+g[2]+'px;border:0;vertical-align:middle">'};
  function html(hitap){var ad=T("ad")||o.veren||"",p=function(s,x){return'<p style="margin:0 0 '+(x||0)+'px;'+F+'font-size:13px;color:#000">'+s+'</p>'};
    return'<div style="'+F+'font-size:13px;color:#000;max-width:760px">'+
      '<p style="margin:0 0 34px;'+F+'font-size:13px;font-weight:bold;color:#365f91">'+esc((hitap?hitap+" ":"")+"Merhaba,")+'</p>'+
      T("govde").split("\n").filter(function(x){return x.trim()}).map(function(x){return satir(x.trim())}).join("")+
      '<table cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 0 25px;border-collapse:collapse"><tr><td colspan="2" style="padding:0 0 40px"><b style="'+F+'font-size:19px;color:#1f497d">İyi çalışmalar...</b></td></tr>'+
      '<tr><td colspan="2" style="padding:0 0 34px">'+im("logo","mag ambalaj")+'</td></tr>'+
      (ad?'<tr><td colspan="2" style="padding:0 0 30px"><b style="'+F+'font-size:24px;color:#1f497d">'+esc(ad)+'</b></td></tr>':"")+
      '<tr><td style="padding:0 42px 0 0;vertical-align:top"><p style="margin:0;'+F+'font-size:16px;font-weight:bold;color:#ee0000">MAG AMBALAJ A.Ş.</p>'+T("imza").split("\n").map(function(x){return x.trim()?p(bag(x.trim())):'<p style="margin:0;font-size:12px;line-height:13px">&nbsp;</p>'}).join("")+
      '<p style="margin:14px 0 0;'+F+'font-size:13px;font-style:italic;color:#7f7f7f">Firmamız '+im("ef","e-Fatura")+' ve '+im("ei","e-İrsaliye")+' sistemine tabidir.</p></td><td style="vertical-align:middle">'+im("dunya","")+'</td></tr></table>'+
      '<div style="margin:44px 0 0">'+T("uyari").split("\n").map(function(x){return x.trim()?'<p style="margin:0;'+F+'font-size:10px;line-height:15px;color:#333">'+esc(x.trim())+'</p>':'<p style="margin:0;font-size:10px;line-height:15px">&nbsp;</p>'}).join("")+'</div></div>'}
  var dosyaAd=function(){return((o.no||"")+"-SİPARİŞ FORMU "+(o.firma||"")).replace(/[\\\/:*?"<>|#%&]+/g," ").replace(/\s+/g," ").trim()+".pdf"};
  var el=function(q){return $("dSml").querySelector(q)},kime=function(){return $("mlK").value.trim()},govde=function(){return $("mlB").innerHTML};
  var duz=function(){return $("mlB").innerText.replace(/\u00a0/g," ").replace(/\n{3,}/g,"\n\n").trim()};
  var PDF=null,pdf=function(){return PDF||(PDF=sfPdf(o))};
  function indir(b,ad){var a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=ad;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},60000)}
  /* --- .eml --- */
  var b64=function(u8){var s="",i=0;for(;i<u8.length;i+=8190)s+=btoa(String.fromCharCode.apply(null,u8.subarray(i,i+8190)));return s.replace(/.{76}/g,"$&\r\n")};
  var yb=function(s){return b64(new TextEncoder().encode(s))},yaz=function(s){var o2=[],p="";Array.from(s).forEach(function(c){if(new TextEncoder().encode(p+c).length>42){o2.push(p);p=""}p+=c});o2.push(p);return o2.map(function(x){return"=?UTF-8?B?"+yb(x)+"?="}).join("\r\n ")};
  async function eml(){var b=await pdf(),g=govde(),N="\r\n",A="mag_a_"+Date.now(),R="mag_r_"+Date.now(),al="mag_t_"+Date.now(),res="";
    for(var k in IMG){var f=IMG[k][0],u=await fetch("siparis/"+f);if(!u.ok)throw new Error("resim okunamadı");
      g=g.replace(new RegExp('src="[^"]*siparis/'+f.replace(".","\\.")+'[^"]*"',"g"),'src="cid:'+k+'@mag"');
      res+="--"+R+N+"Content-Type: image/"+(/png$/.test(f)?"png":"jpeg")+'; name="'+f+'"'+N+"Content-Transfer-Encoding: base64"+N+"Content-ID: <"+k+"@mag>"+N+'Content-Disposition: inline; filename="'+f+'"'+N+N+b64(new Uint8Array(await u.arrayBuffer()))+N}
    var da=dosyaAd();
    return new Blob(["To: "+kime()+N+"Subject: "+yaz($("mlS").value.trim())+N+"X-Unsent: 1"+N+"MIME-Version: 1.0"+N+'Content-Type: multipart/mixed; boundary="'+A+'"'+N+N+
      "--"+A+N+'Content-Type: multipart/related; type="multipart/alternative"; boundary="'+R+'"'+N+N+"--"+R+N+'Content-Type: multipart/alternative; boundary="'+al+'"'+N+N+
      "--"+al+N+"Content-Type: text/plain; charset=utf-8"+N+"Content-Transfer-Encoding: base64"+N+N+yb(duz())+N+
      "--"+al+N+"Content-Type: text/html; charset=utf-8"+N+"Content-Transfer-Encoding: base64"+N+N+yb('<html><head><meta charset="utf-8"></head><body>'+g+"</body></html>")+N+"--"+al+"--"+N+res+"--"+R+"--"+N+
      "--"+A+N+'Content-Type: application/pdf; name="'+yaz(da)+'"'+N+"Content-Transfer-Encoding: base64"+N+"Content-Disposition: attachment; filename*=UTF-8''"+encodeURIComponent(da)+N+N+b64(new Uint8Array(await b.arrayBuffer()))+N+"--"+A+"--"+N],{type:"message/rfc822"})}
  function hitapSakla(){var h=$("mlH").value.trim();if(o.tedId&&h&&h!==(t.hitap||"")&&h!==hitapBul())db.ref("tedarikciler/"+o.tedId+"/hitap").set(h.slice(0,60)).catch(function(){})}
  function kontrol(){if(/^\S+@\S+\.\S+$/.test(kime()))return true;toast("Önce tedarikçinin e-posta adresini yazın.");$("mlK").focus();return false}
  var IS={
    outlook:async function(){if(!kontrol())return;toast("Mail hazırlanıyor…");var b=await eml();hitapSakla();indir(b,dosyaAd().replace(/\.pdf$/,".eml"));toast("✓ İndi — inen dosyayı açın, PDF ekli mail hazır; «Gönder» deyin")},
    gmail:async function(){if(!kontrol())return;var h=govde();await navigator.clipboard.write([new ClipboardItem({"text/html":new Blob([h],{type:"text/html"}),"text/plain":new Blob([duz()],{type:"text/plain"})})]);
      window.open("https://mail.google.com/mail/?view=cm&fs=1&to="+encodeURIComponent(kime())+"&su="+encodeURIComponent($("mlS").value.trim()),"_blank","noopener");hitapSakla();
      indir(await pdf(),dosyaAd());toast("✓ Gmail açıldı: yazı alanında Ctrl+V yapın, inen PDF'i ekleyin")},
    paylas:async function(){toast("PDF hazırlanıyor…");var f=new File([await pdf()],dosyaAd(),{type:"application/pdf"}),v={files:[f],title:$("mlS").value.trim(),text:duz()};hitapSakla();
      if(navigator.canShare&&navigator.canShare(v)){try{await navigator.share(v)}catch(e){if(e.name==="NotAllowedError")toast("PDF hazır — bir kez daha dokunun");else if(e.name!=="AbortError")throw e}}else{indir(f,f.name);toast("PDF indirildi — maile ekleyin")}},
    ayar:function(){ayar()},x:function(){$("dSml").close()}};
  window.sipMailAc=async function(sip){o=sip;t=sTed.find(function(x){return x.id===o.tedId})||{};PDF=null;
    try{ay=(await db.ref("ayarlar/siparisForm/mail").once("value")).val()||{}}catch(e){ay={}}
    var d=$("dSml");if(!d){d=document.createElement("dialog");d.id="dSml";document.body.appendChild(d);
      d.addEventListener("click",function(e){var b=e.target.closest("[data-ml]");if(!b){if(e.target.closest("#mlB a"))e.preventDefault();return}b.disabled=true;Promise.resolve().then(function(){return IS[b.dataset.ml]()}).catch(function(er){toast("Olmadı: "+errText(er))}).then(function(){b.disabled=false})})}
    var mob=telefon();
    d.innerHTML='<div class="sfUst"><b>✉️ Sipariş maili '+esc(o.no||"")+'</b><button type="button" class="btn b6 sm" data-ml="x" style="width:auto;margin:0">✕ Kapat</button></div>'+
      '<div class="mlU"><label for="mlK">Kime</label><input id="mlK" type="email" autocomplete="off" placeholder="tedarikçinin e-postası"><label for="mlS">Konu</label><input id="mlS" maxlength="150"><label for="mlH">Hitap</label><input id="mlH" maxlength="60" placeholder="Örn: Samet Bey"></div>'+
      '<div class="mlD">'+(mob?'<button type="button" class="btn b1" data-ml="paylas">📤 Maile ekle ve gönder (PDF + yazı)</button>':'<button type="button" class="btn b1" data-ml="outlook">✉️ Outlook ile gönder<small>PDF ekli, hazır açılır</small></button><button type="button" class="btn b3" data-ml="gmail">✉️ Gmail ile gönder<small>Ctrl+V + inen PDF\'i ekleyin</small></button>')+'</div>'+
      '<div class="mut" style="font-size:13px;margin:0 0 4px">📎 '+esc(dosyaAd())+' · Yazıya dokunup bu maile özel düzeltebilirsiniz.</div><div id="mlB" contenteditable="true" spellcheck="false"></div>'+(isAdmin()?'<button type="button" class="btn b6" data-ml="ayar" style="margin:8px 0 0">⚙️ Sabit taslağı değiştir (yazı, imza)</button>':"");
    $("mlK").value=/^\S+@\S+\.\S+$/.test(o.irtibat||"")?o.irtibat:t.mail||"";$("mlS").value="MAG AMBALAJ A.Ş. SİPARİŞ "+(o.no||"");$("mlH").value=hitapBul();
    var ciz=function(){$("mlB").innerHTML=html($("mlH").value.trim())};ciz();
    $("mlH").oninput=function(){var p=$("mlB").querySelector("p");if(p)p.textContent=(this.value.trim()?this.value.trim()+" ":"")+"Merhaba,"};
    if(!d.open)d.showModal();d.scrollTop=0;pdf().catch(function(){PDF=null})};
  function ayar(){var d=$("dSmA");if(!d){d=document.createElement("dialog");d.id="dSmA";document.body.appendChild(d)}
    d.innerHTML='<h3 style="margin-bottom:6px">⚙️ Sabit mail taslağı</h3><label for="sma1">Yazı</label><div class="mut" style="font-size:13px">Satır başına <b>!</b> koyarsanız kırmızı, <b>!!</b> koyarsanız büyük kırmızı olur. <b>[köşeli]</b> içine yazılan sarı işaretlenir.</div><textarea id="sma1" rows="9" maxlength="3000"></textarea><label for="sma2" style="margin-top:8px">İmzadaki isim (boşsa siparişi veren)</label><input id="sma2" maxlength="80"><label for="sma3" style="margin-top:8px">İmza bilgileri (adres, telefon, e-posta)</label><textarea id="sma3" rows="7" maxlength="800"></textarea><label for="sma4" style="margin-top:8px">Gizlilik yazısı</label><textarea id="sma4" rows="6" maxlength="3000"></textarea><div class="err" id="smaE" style="margin-top:6px"></div><div style="display:flex;gap:8px"><button type="button" class="btn b6" id="smaX">Vazgeç</button><button type="button" class="btn b1" id="smaK">Kaydet</button></div>';
    [["sma1","govde"],["sma2","ad"],["sma3","imza"],["sma4","uyari"]].forEach(function(x){$(x[0]).value=T(x[1])});$("smaX").onclick=function(){d.close()};
    $("smaK").onclick=async function(){try{await db.ref("ayarlar/siparisForm/mail").set({govde:$("sma1").value.trim(),ad:$("sma2").value.trim(),imza:$("sma3").value.trim(),uyari:$("sma4").value.trim()});d.close();toast("Kaydedildi");sipMailAc(o)}catch(e){$("smaE").textContent=errText(e)}};d.showModal()}
})();
