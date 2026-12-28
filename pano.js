/* ===================== YÖNETİCİ PANOSU — GÜNÜN ÖZETİ (v81) =====================
   Yönetici girişte menünün üstünde tek ekranda görür:
   geciken iş emirleri · bugün termini olanlar · sevk edilecekler · bekleyen tahsilat · bekleyen talimat ·
   onay bekleyen kullanıcılar · kritik stok · yedek durumu.
   v243: pencere tam ekran YÖNETİCİ PANELİ oldu (kabuk, kişiler, oturumlar, geçmiş, ayarlar, arama: yonetim.js). Burası «Özet» sayfası.
   Her kartın "git" düğmesi ilgili bölümü açar. Veriler:
   - iş emirleri: isEmirleri (asama indeksi, yalnız açık aşamalar) · sevk edilecek: urunler (durum indeksi)
   - tahsilat / talimat: tahsilat.js ve talimat.js'in zaten açık olan canlı dinleyicileri (ek okuma yok)
   - kullanıcılar: kullanicilar (yalnız yönetici okur) · stok: stokKalem · yedek: ayarlar/yedek
   Ortak şeyler (app.js): $, esc, fmt, db, isAdmin, terminGun, ASL, ARACLAR, dur, mevTxt, errText, toast, modSec, vTabSet, show */
(function(){
  var S={is:null,urun:null,stok:null,kul:null,yedek:0,yedekKim:"",yedekBoyut:"",yd:null,hata:{}};
  var ydRef=null,yedekRef=null,kulRef=null,tm=null,sonYuk=0,obs=null,yukluyor=false,LIM=5;
  var TRZ="Europe/Istanbul";
  var zm=function(t){return t?new Date(+t).toLocaleString("tr-TR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit",timeZone:TRZ}):""};
  var menuAcik=function(){var m=$("vMenu");return !!m&&!m.classList.contains("hide")};
  var penAcik=function(){var d=$("dPano");return !!(d&&d.open)};
  var gorunuyor=function(){return menuAcik()||penAcik()}; /* menüde rozet ya da pencere açıkken yenile */
  var kes=function(s,n){s=String(s||"");return s.length>n?s.slice(0,n-1)+"…":s};
  var liste=function(v){return Object.keys(v||{}).map(function(k){return Object.assign({id:k},v[k])})};

  /* ---------- veri ---------- */
  function yukle(zorla){
    if(!isAdmin())return;
    var t=Date.now();
    if(yukluyor&&t-sonYuk<20000)return;
    if(!zorla&&t-sonYuk<30000){ciz();return}
    sonYuk=t;yukluyor=true;
    var bt=$("pnYn");if(bt)bt.disabled=true;
    var asm=["etiket","ekstruder","baski","kesim","depo"];
    var p1=Promise.all(asm.map(function(a){return db.ref("isEmirleri").orderByChild("asama").equalTo(a).once("value")}))
      .then(function(r){var l=[];r.forEach(function(s){l=l.concat(liste(s.val()))});S.is=l;delete S.hata.is})
      .catch(function(e){S.hata.is=errText(e)});
    var p2=db.ref("urunler").orderByChild("durum").equalTo("sevk_edilecek").once("value")
      .then(function(s){S.urun=liste(s.val());delete S.hata.urun})
      .catch(function(e){S.hata.urun=errText(e)});
    var p3=db.ref("stokKalem").once("value")
      .then(function(s){S.stok=liste(s.val());delete S.hata.stok})
      .catch(function(e){S.hata.stok=errText(e)});
    return Promise.all([p1,p2,p3]).then(function(){
      yukluyor=false;if(bt)bt.disabled=false;
      var z=$("pnZaman");if(z)z.textContent="Güncelleme: "+new Date().toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit",timeZone:TRZ});
      ciz();
    });
  }

  /* ---------- görünüm ---------- */
  function kart(o){
    var bas='<span>'+o.ik+' '+esc(o.baslik)+'</span>';
    if(o.hata)return '<div class="pnK" data-r="tu"><div class="pnT">'+bas+'</div><div class="sub">Okunamadı: '+esc(o.hata)+'</div></div>';
    if(o.n===null)return '<div class="pnK" data-r="gr"><div class="pnT">'+bas+'</div><div class="sub">Yükleniyor…</div></div>';
    if(!o.n)return '<div class="pnOk">✓ '+esc(o.bos)+'</div>';
    var h='<div class="pnK" data-r="'+o.renk+'"><div class="pnT">'+bas+'<b class="pnN">'+o.n+'</b></div>';
    o.satir.slice(0,LIM).forEach(function(x){h+='<div class="pnR'+(x.r||x.k?" tik":"")+'"'+(x.r?' data-is="'+esc(x.r)+'"':"")+(x.k?' data-kisi="'+esc(x.k)+'"':"")+'><div>'+esc(x.a)+'</div><small>'+esc(x.b||"")+'</small></div>'});
    if(o.satir.length>LIM)h+='<div class="pnR"><small>+ '+(o.satir.length-LIM)+' tane daha…</small></div>';
    return h+'<button type="button" class="pnG" data-g="'+o.git+'">'+esc(o.gitTxt)+' ›</button></div>';
  }

  /* v229: PDF yedeği (GitHub) ve ofis bilgisayarına iniş — ayarlar/yedekDurum {pdf:{z,n,top,hata}, pc:{z,yeni,var,eksik}, drive:{z,yeni,var,eksik,dolu} (v252: Google Drive görevi)} (yönetim işi ve bildirim sunucusu yazar) */
  function gunF(t){return Math.floor((Date.now()-t)/864e5)}
  function ydEk(p){return Math.max((+p.top||0)-(+p.n||0),+p.hata||0)} /* PDF'i eksik ya da yenilenemeyen kayıt */
  function ydSorun(){var d=S.yd;if(!d)return false;var p=d.pdf,c=d.pc,v=d.drive;return!!(p&&(ydEk(p)>0||gunF(+p.z)>=2)||c&&(gunF(+c.z)>=4||+c.eksik>0)||v&&(gunF(+v.z)>=2||+v.dolu>=85))}
  function ydSatir(){var d=S.yd||{},p=d.pdf,c=d.pc,h="",sat=function(k,m){h+='<div style="font-size:14px;margin-top:4px">'+k+" "+m+"</div>"};
    if(p){var ek=ydEk(p),g0=gunF(+p.z);sat(ek>0||g0>=2?"⚠":"✓","Dosyalar PDF (GitHub): "+(+p.n||0)+" / "+(+p.top||0)+" kayıt · "+esc(zm(+p.z))+(ek>0?" · "+ek+" kaydın PDF'i eksik, kendiliğinden yeniden denenir":"")+(g0>=2?" · "+g0+" gündür alınmadı":""))}
    if(c){var g=gunF(+c.z);sat(g>=4||+c.eksik>0?"⚠":"✓","Ofis bilgisayarı: "+(+c.var||0)+" PDF klasörde · son kontrol "+esc(zm(+c.z))+(+c.eksik>0?" · "+(+c.eksik)+" PDF yazılamadı (açık olabilir), yeniden denenir":"")+(g>=4?" · "+g+" gündür bağlanmadı, bilgisayar açık mı?":""))}
    else if(p)sat("•","Ofis bilgisayarı: henüz haber gelmedi (açıkken 09:30, 14:00 ve 18:00'de kendiliğinden iner)");
    var v=d.drive;if(v){var gv=gunF(+v.z);sat(gv>=2||+v.dolu>=85?"⚠":"✓","Google Drive: "+(+v.var||0)+" belge + programın tam yedeği · son kontrol "+esc(zm(+v.z))+(+v.dolu?" · doluluk %"+(+v.dolu):"")+(+v.dolu>=85?" · yer açın":"")+(gv>=2?" · "+gv+" gündür çalışmadı":""))}
    return h}
  function yedekKart(){
    var t=+S.yedek||0,g=t?Math.floor((Date.now()-t)/864e5):null,renk,mesaj;
    if(!t){renk="kr";mesaj="⚠ Henüz kayıtlı bir yedek yok. Yedek alın."}
    else if(g>=7){renk="kr";mesaj="⚠ Son yedek "+g+" gün önce ("+zm(t)+"). Yeni yedek alın."}
    else if(g>=3){renk="tu";mesaj="Son yedek "+g+" gün önce ("+zm(t)+"). Yakında yenileyin."}
    else{renk="ye";mesaj="✓ Son yedek: "+zm(t)+(g?" ("+g+" gün önce)":" (bugün)")}
    if(renk==="ye"&&ydSorun())renk="tu";
    var kim=(t&&S.yedekKim)?" · "+S.yedekKim+(S.yedekBoyut?" · "+S.yedekBoyut:""):"";
    return '<div class="pnK" data-r="'+renk+'"><div class="pnT"><span>💾 Yedek durumu</span></div><div class="sub" style="font-size:14px">'+esc(mesaj+kim)+'</div>'+
      ydSatir()+
      '<div class="pnBt"><button type="button" class="pnG" data-y="1">⬇ Yedek al (fotoğraflı)</button><button type="button" class="pnG" data-y="0">⬇ Hızlı (fotoğrafsız)</button></div>'+
      '<small class="pnIp">Her gün kendiliğinden yedek alınır ve ofis bilgisayarına da iner. İsterseniz ayrıca buradan da alabilirsiniz.</small></div>';
  }

  /* v243: üstte sayı kutuları + üretim akışı, altında yalnız DİKKAT isteyenler; sorunsuz konular tek satırda («✓ Yolunda») */
  var ASM=["etiket","ekstruder","baski","kesim","depo"],BEK=3; /* aynı aşamada bu kadar gün bekleyen iş dikkat listesine girer */
  var isKg=function(e){return icols(e).reduce(function(t,c){return t+(+c.kg||0)},0)};
  var topKg=function(L,f){return fmt(Math.round(L.reduce(function(t,x){return t+(f?f(x):+x.kg||0)},0)))};
  function kutu(o){return '<button type="button" class="pnS'+(o.n&&o.dik?" dik":"")+'" data-g="'+o.g+'"><b>'+(o.n===null?"…":o.n)+(o.u?'<i>'+o.u+'</i>':"")+'</b><span>'+esc(o.b)+'</span><small>'+esc(o.a||"")+'</small></button>'}
  function akis(isl){var A=ASM.map(function(a){var L=isl.filter(function(e){return e.asama===a});return{a:a,L:L,kg:L.reduce(function(t,e){return t+isKg(e)},0),g:L.reduce(function(m,e){return Math.max(m,bekGun(e)||0)},0)}}),mx=Math.max.apply(null,A.map(function(x){return x.kg}).concat(1));
    return '<div class="pnB"><div class="pnBt0">Üretim akışı <small>en çok yük nerede</small></div><div class="pnAk">'+A.map(function(x){return '<button type="button" data-g="as:'+x.a+'"><span>'+esc(String(ASL[x.a]||x.a))+'</span><b>'+x.L.length+' <i>iş</i></b><small>'+fmt(Math.round(x.kg))+' kg'+(x.L.length&&x.g>=BEK?' · <em>en eski '+x.g+' gün</em>':"")+'</small><u style="width:'+Math.max(3,Math.round(x.kg/mx*100))+'%"></u></button>'}).join("")+'</div></div>'}
  function ciz(){
    var box=$("pnBody");if(!box||!isAdmin())return;
    var isl=S.is||[],gec=[],bug=[];
    isl.forEach(function(e){var g=terminGun(e);if(g===null)return;if(g>0)gec.push({e:e,g:g});else if(g===0)bug.push({e:e,g:g})});
    gec.sort(function(a,b){return b.g-a.g});
    var bek=isl.map(function(e){return{e:e,g:bekGun(e)||0}}).filter(function(x){return x.g>=BEK}).sort(function(a,b){return b.g-a.g});
    var isSatir=function(x){return{r:x.e.no,a:(x.e.no||"-")+" · "+(x.e.musteri||"-"),b:(x.g>0?x.g+" gün gecikti":"bugün teslim")+" · "+(ASL[x.e.asama]||x.e.asama)+(x.e.isAdi?" · "+kes(x.e.isAdi,28):"")}};
    var tah=window.tahOzet?window.tahOzet():null,tal=window.talOzet?window.talOzet():null;
    var kulH=S.kul?S.kul.filter(function(k){return k.kullanici!=="magajan"}):null,kul=S.kul?S.kul.filter(function(k){return k.onay!==true}):null;
    var stk=S.stok?S.stok.filter(azMi).sort(function(a,b){var x=dur(a)==="no"?0:1,y=dur(b)==="no"?0:1;return x-y||String(a.ad||"").localeCompare(String(b.ad||""),"tr")}):null;
    var ur=S.urun?S.urun.slice().sort(function(a,b){return (+a.eklenmeTarihi||0)-(+b.eklenmeTarihi||0)}):null;
    var on=typeof urunler!=="undefined"?urunler.filter(function(u){return u.durum==="sevk_edildi"}):[];
    var cal=S.is&&window.calisanOzet?calisanOzet(isl):null;
    /* v243: elle bakılması gereken fişler: baskı aşaması unutulmuş, «çalışıyor»da unutulmuş, ölçüsüz */
    var sup=[];isl.forEach(function(e){var w=baskiSup(e);if(w)sup.push({e:e,m:w+" ama baskı aşaması yok (matbaaya uğramaz)"});if(!icols(e).length)sup.push({e:e,m:"Ölçüsü yok"})});
    (cal||[]).forEach(function(x){var s=calisMs(x.z,null,1)/36e5;if(s>14)sup.push({e:x.j,m:Math.round(s)+" saattir «çalışıyor» görünüyor; durduysa «Beklet» ya da «Bitti» denmeli"})});
    var yedekEski=!(+S.yedek)||(Date.now()-(+S.yedek))>=7*864e5||ydSorun();

    var dikkat=(gec.length?1:0)+(sup.length?1:0)+(bek.length?1:0)+(on.length?1:0)+(tah&&tah.length?1:0)+(tal&&tal.length?1:0)+(kul&&kul.length?1:0)+(stk&&stk.length?1:0)+(yedekEski?1:0)+(window.IPT&&IPT.say()?1:0)+(window.EKS&&EKS.say()?1:0)+(window.US&&isl.some(US.var)?1:0);if(window.EKS)EKS.yukle();
    var ms=$("mPanoS");if(ms)ms.textContent=dikkat?"⚠ "+dikkat+" konu dikkatinizi bekliyor":"Özet, kişiler, geçmiş, ayarlar";
    if(window.ynRozet)ynRozet({kisi:kul?kul.length:0,ozet:dikkat});
    if(!penAcik())return; /* pencere kapalıyken yalnız menüdeki yazı güncellenir */
    var cev=window.otrYon?otrYon.cevrimSay():null,H="",YOL=[];
    H+=(window.IPT?IPT.html():"")+(window.VH?VH.html():"");
    H+='<div class="pnSs">'+
      kutu({g:"is",n:S.is?isl.length:null,b:"Üretimdeki iş",a:S.is?topKg(isl,isKg)+" kg":""})+
      kutu({g:"sevk",n:ur?ur.length:null,b:"Sevk edilecek",a:ur&&ur.length?topKg(ur)+" kg":"liste boş"})+
      kutu({g:"onay",n:on.length,b:"Onay bekleyen teslim",a:on.length?topKg(on)+" kg":"hepsi onaylı",dik:1})+
      kutu({g:"tah",n:tah?tah.length:null,b:"Bekleyen tahsilat",a:tah&&tah.length?"dokunun":"yok",dik:1})+
      kutu({g:"stok",n:stk?stk.length:null,b:"Azalan / biten stok",a:stk&&stk.length?stk.filter(function(k){return dur(k)==="no"}).length+" kalem tükendi":"yeterli",dik:1})+
      kutu({g:"yk",n:cev==null?null:cev,u:kulH?" / "+kulH.filter(function(k){return k.onay===true}).length:"",b:"Şu an programda",a:"kişileri gör"})+'</div>';
    H+=S.is?akis(isl):"";
    /* dikkat kartları: sorunlu olan kart, sorunsuz olan «Yolunda» satırına */
    var K=function(o){if(o.n===0&&!o.hata){YOL.push(o.kisa===undefined?o.baslik:o.kisa);return ""}return kart(o)};
    var D=window.EKS?EKS.html():"";
    D+=K({ik:"👤",baslik:"Onay bekleyen kullanıcılar",hata:S.hata.kul,n:kul?kul.length:null,renk:"kr",git:"yk",gitTxt:"Rolünü seçip onayla",
      satir:(kul||[]).map(function(k){return{k:k.uid,a:(k.ad||"-")+" · "+(k.rol||"-"),b:"@"+(k.kullanici||"-")}})});
    var usr=window.US?isl.filter(US.var):[];
    D+=K({ik:"⚠️",baslik:"Üründe sorun bildirilen işler",kisa:"",hata:S.hata.is,n:S.is?usr.length:null,renk:"kr",git:"is",gitTxt:"İş emirlerine git",satir:usr.map(function(e){return{r:e.no,a:(e.no||"-")+" · "+(e.musteri||"-"),b:e.sorun.tip+" · "+(e.sorun.k||"")+(e.sorun.durdu?" · 🛑 iş durduruldu":"")}})});
    var trm=isl.filter(function(e){return!!e.termin}).length; /* termin hiç yazılmadıysa «gecikme yok» demek yanıltıcı olur */
    D+=!gec.length&&isl.length&&!trm?"":K({ik:"⏰",baslik:"Geciken iş emirleri",hata:S.hata.is,n:S.is?gec.length:null,renk:"kr",git:"is",gitTxt:"İş emirlerine git",satir:gec.map(isSatir)});
    D+=K({ik:"🔎",baslik:"Kontrol edilecek fişler",hata:S.hata.is,n:S.is?sup.length:null,renk:"kr",git:"is",gitTxt:"İş emirlerine git",
      satir:sup.map(function(x){return{r:x.e.no,a:(x.e.no||"-")+" · "+(x.e.musteri||"-"),b:String(ASL[x.e.asama]||x.e.asama)+" · "+x.m}})});
    D+=K({ik:"⏳",baslik:BEK+" günden uzun aynı aşamada bekleyenler",kisa:"Uzun süre bekleyen iş",hata:S.hata.is,n:S.is?bek.length:null,renk:"tu",git:"is",gitTxt:"İş emirlerine git",
      satir:bek.map(function(x){return{r:x.e.no,a:(x.e.no||"-")+" · "+(x.e.musteri||"-"),b:x.g+" gündür "+String(ASL[x.e.asama]||x.e.asama)+" aşamasında · "+fmt(isKg(x.e))+" kg"}})});
    D+=K({ik:"✅",baslik:"Onayınızı bekleyen teslimler",hata:"",n:on.length,renk:"tu",git:"onay",gitTxt:"Onaylamaya git",
      satir:on.map(function(u){return{a:(u.musteri||"-")+" · "+fmt(u.kg)+" kg",b:"Teslim eden: "+(u.teslimEden||"-")+(u.irsaliyeTarihi?" · "+zm(u.irsaliyeTarihi):"")+(u.geri?" · ↩️ geri gelen mal var":"")}})});
    D+=K({ik:"💰",baslik:"Bekleyen tahsilat",n:tah?tah.length:null,renk:"tu",git:"tah",gitTxt:"Tahsilata git",
      satir:(tah||[]).map(function(x){return{a:x.cari||"-",b:(x.not?kes(x.not,50)+" · ":"")+zm(x.zaman)}})});
    D+=K({ik:"📋",baslik:"Bekleyen talimat",n:tal?tal.length:null,renk:"tu",git:"tal",gitTxt:"Talimatlara git",
      satir:(tal||[]).map(function(x){return{a:kes(x.metin,60),b:"→ "+(x.hedefUid==="*"?"Tüm sorumlular":(x.hedefAd||"?"))+" · "+zm(x.zaman)}})});
    D+=K({ik:"⚠️",baslik:"Kritik stok",hata:S.hata.stok,n:stk?stk.length:null,renk:"kr",git:"stok",gitTxt:"Stoğa git",
      satir:(stk||[]).map(function(k){return{a:(k.ad||"-")+(k.ebat?" · "+k.ebat:""),b:mevTxt(k)+" — "+(dur(k)==="no"?"TÜKENDİ":"azalıyor")}})});
    if(yedekEski)D+=yedekKart();else YOL.push("Yedek (son: "+zm(S.yedek)+")");
    var G="";
    G+=K({ik:"⚙️",baslik:"Şu an çalışan işler",kisa:"",hata:S.hata.is,n:cal?cal.length:null,renk:"ye",git:"mak",gitTxt:"Makinelere git",
      satir:(cal||[]).map(function(x){return{r:x.j.no,a:(x.j.no||"-")+" · "+(x.j.musteri||"-"),b:String(MK.ASAD[x.as]||"")+" · "+x.ad+" · "+x.sure+(x.k?" · "+x.k:"")+(x.er?" · ⏩ önceki bölüm bitmeden başladı":"")}})});
    G+=K({ik:"📅",baslik:"Bugün termini olan işler",kisa:trm?"Bugün termini olan işler":"",hata:S.hata.is,n:S.is?bug.length:null,renk:"ma",git:"is",gitTxt:"İş emirlerine git",satir:bug.map(isSatir)});
    G+=K({ik:"🚚",baslik:"Sevk edilecekler",kisa:"",hata:S.hata.urun,n:ur?ur.length:null,renk:"ma",git:"sevk",gitTxt:"Sevkiyata git",
      satir:(ur||[]).map(function(u){return{a:(u.musteri||"-")+" · "+fmt(u.kg)+" kg",b:(ARACLAR[u.arac]||"araç seçilmedi")+(u.sevkSorumlu?" · "+u.sevkSorumlu:"")}})});
    H+='<div class="pnBas">'+(dikkat?"Dikkatinizi bekleyen "+dikkat+" konu":"✓ Dikkat isteyen bir konu yok")+'</div>'+(D?'<div class="pnGr">'+D+'</div>':"");
    YOL=YOL.filter(Boolean);if(YOL.length)H+='<div class="pnYol"><b>✓ Yolunda:</b> '+YOL.map(esc).join(" · ")+'</div>';
    if(S.is&&isl.length&&trm<isl.length/2)H+='<div class="pnYol gri">ℹ️ Üretimdeki '+isl.length+' işin '+(trm?"yalnız "+trm+" tanesinde":"hiçbirinde")+' termin yazılı'+(trm?"":" değil")+'. Gecikme uyarısı yalnız termini yazılan işlerde çalışır.</div>';
    if(G)H+='<div class="pnBas">Şu an</div><div class="pnGr">'+G+'</div>';
    H+='<div class="pnBas">Yedek ve program durumu</div><div class="pnGr">'+(yedekEski?"":yedekKart())+'<div id="pnMz"></div><div id="pnMus"></div><div id="pnKur"></div></div>';
    if(box._h!==H){box._h=H;box.innerHTML=H;if(window.mikroPanoCiz)mikroPanoCiz($("pnMz"));if(window.musteriPanoCiz)musteriPanoCiz($("pnMus"));if(window.kurulumCiz)kurulumCiz($("pnKur"))}
  }

  /* ---------- gezinme ---------- */
  window.panoAc=function(){if(window.yonAc)yonAc("ozet");else acPano()};
  function acPano(){var d=$("dPano");if(!d||!isAdmin())return;if(!d.open)d.showModal();ciz();yukle(false)}
  window.panoCiz=ciz;
  function git(k){
    if(k==="usr"||k==="yk"){if(window.yonAc)yonAc("kisi");return}
    var d=$("dPano");if(d&&d.open)d.close();
    menuOk=true;
    if(k==="mak"){if(window.makPanelAc)makPanelAc();return}
    if(k.indexOf("as:")===0){k=k.slice(3);if(k==="etiket")modSec("is");else{modSec("uretim");uTab=k;isListele()}}
    else if(k==="is")modSec("is");
    else if(k==="onay"){modSec("sevk");vTabSet("sev");var o=document.querySelector('#tabs button[data-t="sevk_edildi"]');if(o)o.click()}
    else if(k==="sevk"){modSec("sevk");vTabSet("sev")}
    else if(k==="tal"){modSec("sevk");vTabSet("tal")}
    else if(k==="tah"){modSec("sevk");vTabSet("tah")}
    else if(k==="stok")modSec("stok");
    show("vApp");window.scrollTo(0,0);
  }
  function yedekAl(foto){var c=$("bkFoto"),b=$("bkJson");if(!b)return;if(c)c.checked=!!foto;b.click();var d=$("pnBkDurum");if(d)d.classList.remove("hide")}

  /* ---------- yaşam döngüsü (app.js bildBaslat / bildDurdur çağırır) ---------- */
  window.panoBaslat=function(){
    window.panoDurdur();
    var mp=$("mPano");if(!mp)return;
    if(!isAdmin()){mp.classList.add("hide");return}
    mp.classList.remove("hide");
    try{
      kulRef=db.ref("kullanicilar");
      kulRef.on("value",function(s){var v=s.val()||{};S.kul=Object.keys(v).map(function(k){var x=v[k]||{};return{uid:k,ad:x.ad,kullanici:x.kullanici,rol:x.rol,onay:x.onay}});delete S.hata.kul;if(window.ynKul)ynKul(v);ciz()},
        function(e){S.hata.kul=errText(e);ciz()});
      yedekRef=db.ref("ayarlar/yedek");
      yedekRef.on("value",function(s){var v=s.val()||{};S.yedek=+v.zaman||0;S.yedekKim=v.kim||"";S.yedekBoyut=v.boyut||"";window.bkDbT=S.yedek;
        try{if(typeof bkSonGoster==="function")bkSonGoster()}catch(e){}ciz()},function(){});
      ydRef=db.ref("ayarlar/yedekDurum");ydRef.on("value",function(s){S.yd=s.val()||{};ciz()},function(){});
    }catch(e){}
    var bd=$("bkDurum");
    if(bd&&window.MutationObserver){obs=new MutationObserver(function(){var d=$("pnBkDurum");if(d){d.innerHTML=bd.innerHTML;d.classList.toggle("hide",!bd.textContent)}});obs.observe(bd,{childList:true,characterData:true,subtree:true})}
    tm=setInterval(function(){if(gorunuyor()&&!document.hidden)yukle(true)},120000);
    ciz();yukle(true);
  };
  window.panoDurdur=function(){
    if(kulRef){kulRef.off();kulRef=null}if(yedekRef){yedekRef.off();yedekRef=null}if(ydRef){ydRef.off();ydRef=null}
    if(tm){clearInterval(tm);tm=null}if(obs){obs.disconnect();obs=null}
    S={is:null,urun:null,stok:null,kul:null,yedek:0,yedekKim:"",yedekBoyut:"",yd:null,hata:{}};sonYuk=0;yukluyor=false;
    var d=$("dPano");if(d&&d.open)d.close();var mp=$("mPano");if(mp)mp.classList.add("hide");var ms=$("mPanoS");if(ms)ms.textContent="Özet, kişiler, geçmiş, ayarlar";var b=$("pnBody");if(b){b.innerHTML="";b._h=""}
  };
  window.panoGoster=function(){if(isAdmin())yukle(false)};   /* menüye dönülünce */
  window.panoYenile=function(){if(isAdmin())ciz()}; /* tahsilat / talimat canlı güncellemesi */

  document.addEventListener("click",function(e){
    if(e.target.closest("#mPano")){panoAc();return}
    var box=$("dPano");
    /* pencerenin dışına (arka plandaki boşluğa) basınca kapat */
    if(box&&box.open&&e.target===box){var r=box.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){box.close();return}}
    if(!box||!box.contains(e.target))return;
    if(e.target.closest("#pnKapat")){box.close();return}
    var is=e.target.closest("[data-is]");if(is){box.close();qrIsle(is.dataset.is,1);return}
    var ks=e.target.closest("#pnBody [data-kisi]");if(ks){if(window.yonAc)yonAc("kisi",ks.dataset.kisi);return}
    var y=e.target.closest("[data-y]");if(y){yedekAl(y.dataset.y==="1");return}
    var g=e.target.closest("[data-g]");if(g){git(g.dataset.g);return}
    if(e.target.closest("#pnYn"))yukle(true);
  });
  document.addEventListener("visibilitychange",function(){if(!document.hidden&&gorunuyor()&&isAdmin())yukle(false)});
})();
