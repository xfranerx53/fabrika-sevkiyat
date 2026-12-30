/* fabrika.js — (v205) FABRİKA İŞLEYİŞİ
   1) MAKİNE PLANI: iş emri her üretim aşamasında bir makineye atanır (isEmirleri/{id}/mak/{asama} = makine id). Operatör Üretim'de
      «Makinem»i seçer; liste önce kendi makinesinin işleri, sonra atanmamışlar. Kartta «🏭 Makine seç» / «➕ Makineme al».
   2) VARDİYA TESLİMİ: vardiyaTeslim/{id} {uid,k,as,mk,mad,isNo,kalan,durum,not,z,oku:{uid:true}}. Operatör vardiya biterken yazar;
      aynı bölümün sonraki operatörü Üretim'i açınca okumadan geçemez («✓ Okudum»).
   3) MAKİNE VERİMİ: 🏭 MAKİNELER (yönetici + depo): makine başına iş, kg, duruş (uretimOlay ariza).
   4) BAKIM: makineBakim/{mk}/{id} {ad,gun,son,kim}. Zamanı gelen bakım operatörün Üretim ekranında «✓ Yapıldı» ile kapanır.
   5) HAMMADDE: açık işlerin (etiket+ekstruder) ihtiyacı formüle göre granül kalemleriyle karşılaştırılır.
   (v216: fire kaydı/hedefi ve depo kalite kontrolü sahibin isteğiyle ŞİMDİLİK kaldırıldı; eski kod git geçmişinde v215, eski veriler uretimOlay / isEmirleri/{id}/kalite'de durur.)
   Makine listesi mesaj.js (window.MAKINELER) ile ortak; fotoğraflar makine/. */
(function(){
  var e=function(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})};
  var el=function(i){return document.getElementById(i)};
  var TS=function(){return firebase.database.ServerValue.TIMESTAMP};
  var adm=function(){return typeof isAdmin==="function"&&isAdmin()};
  var R=function(){return(typeof rec!=="undefined"&&rec)||{}};
  var me=function(){return typeof user!=="undefined"&&user&&user.uid};
  var benAd=function(){return String(R().ad||"?").slice(0,100)};
  var hata=function(er){return typeof errText==="function"?errText(er):String(er&&er.message||er)};
  var nf=function(n){return Math.round(+n||0).toLocaleString("tr-TR")};
  var MAK=function(){return window.MAKINELER||[]};
  var mBul=function(id){return MAK().find(function(x){return x.id===id})};
  var ASAD={ekstruder:"🧵 Ekstruder",baski:"🖨 Matbaa",kesim:"✂️ Kesim"},URAS=["ekstruder","baski","kesim"];
  var ROLAS={"Ekstruder Operatörü":"ekstruder","Matbaa Operatörü":"baski","Kesim Operatörü":"kesim"};
  var benimAs=function(){return ROLAS[R().rol]||null};
  var yonDepo=function(){return adm()||R().rol==="Depo Görevlisi"};
  function atayabilir(as){var r=R(),iz=r.izin||{};return adm()||r.rol==="Depo Görevlisi"||(r.rol==="Muhasebe"&&planYetki())||ROLAS[r.rol]===as||iz["a_"+as]===true}
  var isMak=function(j,as){return(j&&j.mak&&j.mak[as])||""};
  var kgIs=function(j){var s=j&&j.siparis||{};return Object.keys(s).reduce(function(t,k){var c=s[k];return t+(c&&!c._bos?cKg(c):0)},0)};
  var gunOnce=function(t){return t?Math.floor((Date.now()-(+t))/864e5):null};
  function dlg(id,w){var d=el(id);if(d)return d;d=document.createElement("dialog");d.id=id;d.style.cssText="width:"+(w||"min(560px,96vw)")+";border:0;border-radius:14px;padding:0";document.body.appendChild(d);return d}
  function baslik(t,kap){return'<div style="padding:12px 16px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e5e7eb;position:sticky;top:0;background:#fff;z-index:1"><b style="font-size:18px">'+t+'</b><button type="button" data-kapat="'+kap+'" style="font-size:20px;background:none;border:0;cursor:pointer">✕</button></div>'}
  document.addEventListener("click",function(ev){var k=ev.target.closest&&ev.target.closest("[data-kapat]");if(k){var d=el(k.dataset.kapat);if(d)d.close()}});

  /* ================= 1) MAKİNE PLANI ================= */
  /* v231: ▶ BAŞLADIM — isEmirleri/{id}/bas/{aşama} = {z, uid, k}. İsteğe bağlı: operatör işe başlayınca basar (makine de aynı anda seçilir);
     herkes hangi işin hangi makinede ne zamandır çalıştığını görür. Bir makinede tek iş çalışır (v284: aynı ölçüdeki işler birlikte de çalışabilir). «Bitti» denince kayıt durur (başlama saati).
     Aşama geri alınırsa: o aşama başlamadan SONRA bitirilmişse artık «çalışıyor» sayılmaz.
     v268: vardiya değişince iş makinede kalır, başındaki kişi değişir (vardiyagel.js). bas = {z: bu kişinin başladığı an, uid, k, v: vardiyası, ilk: işin ilk başladığı an, o: kimden devraldı}.
     Kapanan her çalışma dilimi isEmirleri/{id}/calis/{aşama}/{anahtar} = {z0, z1, uid, k, v, n: "d" devredildi | "b" bekletildi} olarak durur (Verim kg'yi süreye göre paylaştırır). */
  var basl=function(j,as){var b=j&&j.bas&&j.bas[as],l=j&&j.log&&j.log[as];return b&&+b.z>0&&!(l&&+l.zaman>=+b.z)?b:null};
  /* v268: ⏩ İKİ BÖLÜM AYNI ANDA (sahibi: «matbaa basarken kesimci kesmeye başladı, nasıl göreceğiz»). İş hâlâ önceki bölümdeyken sonraki bölüm «▶ İlk mal geldi, başladım» der:
     bas/{sonraki aşama} = {…, er:true}. İşin aşaması DEĞİŞMEZ; önceki bölüm «Bitti» deyince iş zaten çalışır halde sonraki bölüme geçer. er olmayan kayıt (aşaması geri alınmış iş) çalışıyor sayılmaz. */
  var sirada=function(j,T){var o=asOrd(j);return o.indexOf(T)-o.indexOf(j.asama)};
  window.calisiyorMu=function(j,T){if(!j||j.aktarildi||j.iptal)return null;T=T||j.asama;if(URAS.indexOf(T)<0)return null;var b=basl(j,T);return b&&(T===j.asama||b.er===true&&asOrd(j).indexOf(T)>0&&sirada(j,T)>0)?b:null};
  var calAs=function(j){return URAS.filter(function(a){return window.calisiyorMu(j,a)})};
  /* T bölümü bu işe önceki bitmeden başlayabilir mi: hemen önceki bölümde ya da önceki bölüm de erken başlamış */
  var erkenOlur=function(j,T){if(!j||j.aktarildi||j.iptal||URAS.indexOf(j.asama)<0||URAS.indexOf(T)<0||window.calisiyorMu(j,T)||j.fason&&j.fason.aktif)return false;var n=sirada(j,T),o=asOrd(j);return o.indexOf(T)>0&&(n===1||n>1&&!!window.calisiyorMu(j,o[o.indexOf(T)-1]))};
  var gecen=function(z){var d=Math.max(0,Math.round(calisMs(+z||0,null,1)/6e4));return d<1?"şimdi başladı":d<60?d+" dk":d<2880?Math.floor(d/60)+" sa"+(d<600&&d%60?" "+d%60+" dk":""):Math.floor(d/1440)+" gün"};
  window.calisanOzet=function(L){return(L||[]).reduce(function(t,j){return t.concat(calAs(j).map(function(a){return[j,a]}))},[]).map(function(q){var j=q[0],a=q[1],b=basl(j,a),m=mBul(isMak(j,a));return{j:j,m:m,as:a,er:a!==j.asama,ad:m?m.ad:"Makine seçilmemiş",sure:gecen(b.ilk||b.z),k:b.k||"",z:+b.z,uid:b.uid}}).sort(function(a,b){return a.z-b.z})};
  function basYeni(ek){var o={z:TS(),uid:me(),k:benAd()},v=window.VP&&VP.benimId&&VP.benimId();if(v)o.v=v;return Object.assign(o,ek||{})}
  function dilim(up,j,T,n){var b=basl(j,T);if(!b||!b.uid)return null;var o={z0:+b.z,z1:TS(),uid:b.uid,k:String(b.k||"?").slice(0,100),n:n},y="isEmirleri/"+j.id+"/calis/"+T+"/"+db.ref("isEmirleri/"+j.id+"/calis/"+T).push().key;if(b.v)o.v=b.v;up[y]=o;return y}
  /* v273: «Bitti» geri alınınca iş kaldığı yerden çalışır görünsün: bitiş kaydı (log) silinemediği için başlama ondan sonraya taşınır, ilk başlama saati ve geçen süre korunur */
  function surdur(up,j,T){var b=j.bas&&j.bas[T];if(!b||!b.uid||!(+b.z>0))return;var o={z0:+b.z,z1:TS(),uid:b.uid,k:String(b.k||"?").slice(0,100),n:"b"};if(b.v)o.v=b.v;var y="isEmirleri/"+j.id+"/";up[y+"calis/"+T+"/"+db.ref(y+"calis/"+T).push().key]=o;up[y+"bas/"+T]=Object.assign({},b,{z:TS(),ilk:+b.ilk||+b.z})}
  /* v284 (sahip, 28.12.2026): makine bir kazana / ene ayarlıyken aynı ölçüdeki işler BİRLİKTE çalışabilir. bir=1 → makinedeki iş bekletilmez. Ölçü aynıysa (PLN.ayni) soruda üçüncü düğme çıkar */
  async function basla(j,m,T0,bir){var T=T0||j.asama,X=(window.isE||[]).filter(function(o){return o.id!==j.id&&isMak(o,T)===m&&window.calisiyorMu(o,T)}),x=X[0],up={},p="isEmirleri/"+j.id+"/",ma=(mBul(m)||{}).ad||"",adL=X.map(function(o){return o.no}).join(" ve ");
    if(x&&!bir){var ay=window.PLN&&PLN.ayni?PLN.ayni(x,j,T):"",c=await sor({v:sorResim("makine/"+m+".jpg",X.map(function(o){return[ay?"⚙️":"⏸",o.no,o.musteri,ay?"ok":"du"]}).concat([["▶",j.no,j.musteri,"ok"]])),b:ma,a:ay?"İkisi de "+ay+". Nasıl çalışacak?":adL+" beklesin, "+j.no+" başlasın mı?",y:ay?"⏩ Birlikte çalışıyor":"",e:ay?adL+" beklesin":"",h:ay?"Vazgeç":""});if(!c)return;if(c==="yan")bir=1}
    if(!bir)X.forEach(function(o){up["isEmirleri/"+o.id+"/bas/"+T]=null;dilim(up,o,T,"b")});if(x&&bir)hrkEk(up,j.id,{tur:"birlikte"});if(isMak(j,T)!==m)up[p+"mak/"+T]=m;up[p+"bas/"+T]=basYeni(T!==j.asama?{er:true}:null);if(T!==j.asama)hrkEk(up,j.id,{tur:"erken",kime:T});var ilkMi=window.VG&&VG.geldiMi&&!VG.geldiMi();if(window.VG)VG.isaretle(up);
    try{await yazGeri(up,"▶ "+j.no+(x&&bir?" birlikte":"")+" başladı"+(ma?" · "+ma:""),j.id);ustGoster(j.id);if(ilkMi)setTimeout(VG.basladi,900)}catch(er){toast(hata(er))}}
  async function durdur(j,T0){var T=T0||j.asama;if(!await sor({v:sorResim(isMak(j,T)?"makine/"+isMak(j,T)+".jpg":"",[["⏸",j.no,j.musteri,"du"]]),a:"Bu iş beklesin mi?"}))return;var up={};up["isEmirleri/"+j.id+"/bas/"+T]=null;dilim(up,j,T,"b");try{await yazGeri(up,"⏸ "+j.no+" beklemeye alındı",j.id)}catch(er){toast(hata(er))}}
  function secili(as){try{return localStorage.getItem("makinem_"+as)||""}catch(x){return""}}
  function seciliYaz(as,v){try{localStorage.setItem("makinem_"+as,v)}catch(x){}}
  /* v231/v253: ÇALIŞAN İŞ EN ÜSTTE, kalanların sırası hiç değişmez. Çalışanlar arasında: önce benim başlattığım, sonra benim aşamam, benim makinem; eşitse en son başlatılan üstte.
     Kısa liste, Fişler ve Tüm fişler aynı kuralı kullanır (app.js isListele, izgaraHtml). */
  /* v268: 🔴 «Önce bu» denen işler çalışanların hemen altında; önce işaretlenen önce */
  var acilUst=function(L){L=window.ONC?ONC.sirala(L):L;return window.PLN?PLN.sirala(L):L};
  window.calUst=function(L){var C=[],S=[];L.forEach(function(j){(window.calisiyorMu(j)?C:S).push(j)});if(!C.length)return acilUst(L);
    var p=function(j){var s=secili(j.asama);return(basl(j,j.asama).uid===me()?4:0)+(benimAs()===j.asama?2:0)+(s&&isMak(j,j.asama)===s?1:0)};
    return C.sort(function(a,b){return p(b)-p(a)||(+basl(b,b.asama).z-+basl(a,a.asama).z)}).concat(acilUst(S))};
  window.makSirala=function(L,T){return URAS.indexOf(T)<0?L:window.calUst(makSirala0(L,T))};
  /* v253: iş başlayınca liste başa kaydırılır; yoksa kart üste çıkar ama ekran aşağıda kalır, operatör «iş kayboldu» sanır */
  function ustGoster(id){setTimeout(function(){var L=el("uList"),b=L&&L.offsetParent&&(L.querySelector('.izgK[data-iz="'+id+'"]')||L.querySelector('[data-id="'+id+'"]')),c=b&&(b.closest(".izgK")||b.closest(".item"));if(!c)return;
    c.classList.add("yeniU");window.scrollTo({top:Math.max(0,c.getBoundingClientRect().top+window.scrollY-12),behavior:"smooth"})},150)}
  function makSirala0(L,T){var m=secili(T);if(!m)return L;
    var a=L.filter(function(j){return isMak(j,T)===m}),b=L.filter(function(j){return!isMak(j,T)}),c=L.filter(function(j){var x=isMak(j,T);return x&&x!==m});
    return a.concat(b,c)}
  window.makBar=function(T){if(URAS.indexOf(T)<0)return"";var M=MAK().filter(function(x){return x.as===T});if(!M.length)return"";
    var J=(window.isE||[]).filter(function(j){return j.asama===T&&!j.aktarildi}),s=secili(T),say=function(id){return J.filter(function(j){return isMak(j,T)===id}).length},bos=J.filter(function(j){return!isMak(j,T)}).length;
    if(!s&&bos===J.length)return""; /* v224: hiçbir işte makine seçili değilse çubuk gereksiz */
    var op=function(id,t){return'<option value="'+e(id)+'"'+(s===id?' selected':'')+'>'+t+'</option>'};
    return'<label class="makSec'+(s?' ak':'')+(benimAs()===T&&!adm()?' op':'')+'">🏭 <span>'+(benimAs()===T&&!adm()?'Makinem':'Makine')+'</span><select data-makbar="'+T+'">'+op("","Hepsi")+M.map(function(x){return op(x.id,e(x.ad)+' ('+say(x.id)+')')}).join("")+'</select></label>'};
  document.addEventListener("change",function(ev){var t=ev.target;if(!t||!t.dataset||!t.dataset.makbar)return;seciliYaz(t.dataset.makbar,t.value);if(typeof isListele==="function")isListele()});
  /* v209: üretime almadan önce makine planı (iş emri formu + «Etiket» aşamasındaki fiş). Boş = makinesiz. */
  var planAs=function(bv,ky){return URAS.filter(function(a){return(a!=="baski"||bv)&&(a!=="kesim"||!ky)})};
  function secimHtml(a,cur){return'<label style="flex:1;min-width:170px;font-weight:700">'+ASAD[a]+'<select data-maks="'+a+'" style="margin-top:4px"><option value="">— Makinesiz —</option>'+MAK().filter(function(x){return x.as===a}).map(function(x){return'<option value="'+e(x.id)+'"'+(x.id===cur?' selected':'')+'>'+e(x.ad)+'</option>'}).join("")+'</select></label>'}
  function planYetki(){return yonDepo()||(typeof canIsAc==="function"&&canIsAc())}
  window.makFormCiz=function(j){var k=el("iMak");if(!k)return;if(!planYetki()){k.innerHTML="";return}
    k.innerHTML='<div style="font-weight:800;margin:10px 0 4px">🏭 MAKİNE <span style="font-weight:400;color:#667085">(isteğe bağlı)</span></div><div style="display:flex;gap:8px;flex-wrap:wrap">'+URAS.map(function(a){return secimHtml(a,isMak(j,a))}).join("")+'</div>';makFormGoster()};
  function makFormGoster(){var k=el("iMak");if(!k)return;var G=planAs(el("iBv").checked,el("iKy").checked);k.querySelectorAll("[data-maks]").forEach(function(s){s.parentNode.style.display=G.indexOf(s.dataset.maks)<0?"none":""})}
  window.makFormTazele=makFormGoster;
  document.addEventListener("change",function(ev){var t=ev.target;if(t&&(t.id==="iBv"||t.id==="iKy"))makFormGoster()});
  /* formdan yalnız değişen seçimler: {aşama: makine id | null} */
  window.makFormOku=function(j){var k=el("iMak"),o={};if(!k)return o;k.querySelectorAll("[data-maks]").forEach(function(s){var a=s.dataset.maks,v=s.parentNode.style.display==="none"?"":s.value;if(v!==isMak(j,a))o[a]=v||null});return o};
  function planSec(id){var j=(window.isE||[]).find(function(x){return x.id===id});if(!j)return;var d=dlg("dMakSec","min(460px,95vw)");
    d.innerHTML=baslik("🏭 "+e(j.no)+" — makine seç","dMakSec")+'<div style="padding:12px 16px;display:grid;gap:10px">'+planAs(j.baskiVar,j.kesimYok).map(function(a){return secimHtml(a,isMak(j,a))}).join("")+'<button type="button" class="btn b2" id="mpOk" style="width:100%;margin:0">Kaydet</button></div>';
    el("mpOk").onclick=async function(){var up={};d.querySelectorAll("[data-maks]").forEach(function(s){var a=s.dataset.maks;if(s.value!==isMak(j,a))up["isEmirleri/"+id+"/mak/"+a]=s.value||null});d.close();if(!Object.keys(up).length)return;try{await yazG(db.ref().update(up));toast("✓ Makine seçimi kaydedildi")}catch(er){toast(hata(er))}};d.showModal()}
  function planRozet(j){var A=planAs(j.baskiVar,j.kesimYok).map(function(a){var x=mBul(isMak(j,a));return x?e(x.ad):""}).filter(Boolean);
    return'<div style="margin-top:6px;display:flex;gap:6px;align-items:center;flex-wrap:wrap"><span style="font-weight:800;color:'+(A.length?'#0f766e':'#667085')+'">🏭 '+(A.length?A.join(" · "):'Makinesiz')+'</span>'+(planYetki()?'<button type="button" class="btn b6 sm" data-makplan="'+e(j.id)+'" style="width:auto;margin:0;padding:5px 10px">'+(A.length?'Değiştir':'Makine seç')+'</button>':'')+'</div>'}
  /* v271: durum=true → yalnız bilgi (yönetici/ofis listesinde operatör düğmesi yok; düğmeler fişin içinde) */
  window.makRozet=function(j,durum){var T=j.asama;if(T==="etiket"&&!j.aktarildi)return durum?"":planRozet(j);if(URAS.indexOf(T)<0)return"";var m=isMak(j,T),x=m&&mBul(m),s=secili(T),sx=s&&mBul(s),can=atayabilir(T);
    var b=!j.aktarildi&&basl(j,T),op=typeof opRol==="function"&&opRol(),K=function(cls,d,t){return'<button type="button" class="btn '+cls+' sm" '+d+' style="width:auto;margin:0;padding:7px 11px">'+t+'</button>'};
    var ben=op&&benimAs();
    var h='<div style="margin-top:6px;display:flex;gap:6px;align-items:center;flex-wrap:wrap">'+calAs(j).filter(function(a){return a!==T}).map(function(a){return'<span class="mkCal er">⏩ '+ASAD[a]+' de başladı · '+e(gecen(basl(j,a).ilk||basl(j,a).z))+' · '+e(basl(j,a).k||"")+'</span>'}).join("")+(ben&&ben!==T&&erkenOlur(j,ben)?K("b7",'data-er="'+e(j.id)+'" data-t="'+ben+'"','▶ İlk mal geldi, başladım'):'')+(b?'<span class="mkCal">⚙️ ÇALIŞIYOR · '+e(gecen(b.ilk||b.z))+(b.k?' · '+e(b.k):'')+'</span>':'')+
      (window.PLN?PLN.rozet(j):'')+(x||!op?'<span style="font-weight:800;color:'+(x?'#0f766e':'#b45309')+'">🏭 '+(x?e(x.ad):'Makine seçilmemiş')+'</span>':'');
    if(can&&!j.aktarildi&&!durum){h+='<div class="mkDg">'; /* v288: düğmeler kendi satırında, yan yana (makine adının yanına sıkışıp alt satıra düşmüyordu) */
      if(!op)h+=calAs(j).filter(function(a){return a!==T}).map(function(a){return K("b6",'data-erd="'+e(j.id)+'" data-t="'+a+'"','⏸ '+ASAD[a].replace(/^\S+ /,"")+' başlamadı, işareti kaldır')}).join("");
      if(b)h+=(op&&b.uid!==me()?K("b2",'data-vg="kart" data-id="'+e(j.id)+'"','🙋 Bu işi devral'):"")+K("b6",'data-bdur="'+e(j.id)+'"','⏸ Beklet');
      else h+=K("b7",'data-bas="'+e(j.id)+'"',op?(x?'▶ Başladım':'▶ Başladım (makineyi seç)'):'▶ Başladı');
      if(sx&&m!==s&&!b)h+=K("b3",'data-makal="'+e(j.id)+'" data-m="'+e(s)+'"','➕ '+e(sx.ad)+"'e al");
      if(x||!op)h+=K("b6",'data-makata="'+e(j.id)+'"',x?'Değiştir':'Makine seç');h+='</div>'}
    return h+'</div>'};
  /* v239: «Fişler» görünümünde fişin başlığında çalışan iş */
  window.makKisa=function(j){return calAs(j).map(function(a){var b=basl(j,a),x=mBul(isMak(j,a));if(a!==j.asama)return'<span class="izgC er">⏩ '+ASAD[a]+' de başladı · '+e(gecen(b.ilk||b.z))+'</span>';return'<span class="izgC">⚙️ '+(x?e(x.ad)+' · ':'Çalışıyor · ')+e(gecen(b.ilk||b.z))+'</span>'}).join("")};
  /* ⏩ T bölümünün listesinin üstü: önceki bölüm bitmeden başlanan işler + önceki bölümde şu an çalışan (hemen başlanabilecek) işler */
  window.erkenDugme=function(j,T){return erkenOlur(j,T)&&atayabilir(T)?'<button type="button" class="btn b7 sm" data-er="'+e(j.id)+'" data-t="'+T+'">▶ İlk mal geldi</button>':""};
  window.erkenHtml=function(T){if(URAS.indexOf(T)<0)return"";var op=typeof opRol==="function"&&opRol(),can=op&&atayabilir(T),L=(window.isE||[]).filter(function(j){return j.asama!==T&&window.calisiyorMu(j,T)}), /* v271: başlatma / bekletme düğmeleri yalnız operatörde; yönetici bilgiyi görür, düzeltmesi fişin içinde */N=can?(window.isE||[]).filter(function(j){return erkenOlur(j,T)&&calAs(j).length}):[],
      oz=function(j){return[eMik(j),j.isAdi&&j.isAdi!=="-"?j.isAdi:j.urunAdi].filter(Boolean).join(" · ")},onc=function(j){var o=asOrd(j);return o[o.indexOf(T)-1]},
      bol=function(j,a){var b=window.calisiyorMu(j,a),x=mBul(isMak(j,a));return'<span class="mkCal'+(b?'':' yok')+'">'+ASAD[a]+': '+(b?'⚙️ '+e(gecen(b.ilk||b.z))+' · '+e(b.k||"")+(x?' · '+e(x.ad):''):'henüz «Bitti» demedi')+'</span>'},
      B=function(c,d,t){return'<button type="button" class="btn '+c+' sm" '+d+' style="width:auto;margin:0;padding:8px 11px">'+t+'</button>'};
    return L.map(function(j){var b=basl(j,T),o=onc(j);return'<div class="erK"><div class="erB">⏩ İki bölüm aynı anda</div><b data-ham class="erN">'+e(j.no)+' <span>'+e(j.musteri||"-")+'</span></b><small data-ham>'+e(oz(j))+'</small><div class="erS">'+bol(j,o)+bol(j,T)+'</div><div class="erS">'
        +(can?(op&&b.uid!==me()?B("b2",'data-vg="kart" data-id="'+e(j.id)+'" data-t="'+T+'"','🙋 Bu işi devral'):'')+B("b6",'data-erd="'+e(j.id)+'" data-t="'+T+'"','⏸ Beklet')+B("b3",'data-erb="'+e(j.id)+'" data-t="'+T+'"','✓ Biz bitirdik'):'')+B("b6",'data-yol="'+e(j.id)+'"','🧾 Formu aç')+'</div></div>'}).join("")
      +(N.length?'<div class="erK yeni"><div class="erB">⏭ Önceki bölümde şu an çalışıyor</div>'+N.slice(0,5).map(function(j){return'<div class="erR"><span><bdi data-ham><b>'+e(j.no)+'</b> '+e(j.musteri||"-")+'</bdi><small>'+e(ASAD[onc(j)])+' · <bdi data-ham>'+e(oz(j))+'</bdi></small></span>'+B("b7",'data-er="'+e(j.id)+'" data-t="'+T+'"','▶ İlk mal geldi, başladım')+'</div>'}).join("")+'</div>':"")};
  async function erkenBitti(j,T){var o=asOrd(j),a=o[o.indexOf(T)-1];if(j.asama===T)return;if(!await sor({v:sorResim("",[["✓",ASAD[T].replace(/^\S+ /,"")+" bitirdi",j.no,"ok"],["🔔",ASAD[a].replace(/^\S+ /,"")+" «Bitti» desin","","du"]]),a:ASAD[a].replace(/^\S+ /,"")+" henüz «Bitti» demedi. Haber verilsin mi?"}))return;
    if(window.bil)bil(["as_"+a],{t:"asama",ik:"🔔",b:"🔔 "+j.no+": "+ASAD[T].replace(/^\S+ /,"")+" işi bitirdi, siz de «Bitti»ye basın",m:(j.musteri||"-")+" · "+benAd()+"\nSizin bölümünüzde bitmediyse bir şey yapmayın.",git:"is",r:j.no});toast("🔔 "+ASAD[a].replace(/^\S+ /,"")+" bölümüne haber verildi. Onlar «Bitti» deyince iş size geçer, siz de «Bitti» dersiniz.")}
  document.addEventListener("click",function(ev){var t=ev.target.closest&&ev.target.closest("[data-er],[data-erd],[data-erb]");if(!t)return;ev.preventDefault();ev.stopPropagation();var d=t.dataset,j=(window.isE||[]).find(function(x){return x.id===(d.er||d.erd||d.erb)});if(!j)return;
    if(d.erd)return durdur(j,d.t);if(d.erb)return erkenBitti(j,d.t);if(!erkenOlur(j,d.t))return j.asama===d.t?toast("Bu iş zaten bölümünüze geçti."):void 0;var m=isMak(j,d.t);return m?basla(j,m,d.t):makSec(j.id,1,d.t)},true);
  async function makYaz(id,as,m){try{await db.ref("isEmirleri/"+id+"/mak/"+as).set(m||null);toast(m?"✓ "+(mBul(m)||{}).ad+" makinesine alındı":"Makine kaldırıldı")}catch(er){toast(hata(er))}}
  function makSec(id,bas,T0){var j=(window.isE||[]).find(function(x){return x.id===id});if(!j)return;var T=T0||j.asama,M=MAK().filter(function(x){return x.as===T}),d=dlg("dMakSec","min(460px,95vw)"),cur=isMak(j,T);
    d.innerHTML=baslik(bas?"▶ "+e(j.no)+" — hangi makinede?":"🏭 "+e(j.no)+" — makine seç","dMakSec")+'<div style="padding:12px 16px;display:grid;grid-template-columns:1fr 1fr;gap:8px">'+M.map(function(x){var on=x.id===cur;return'<button type="button" data-ms="'+x.id+'" style="padding:0;border-radius:12px;overflow:hidden;cursor:pointer;background:#fff;border:'+(on?'4px solid #0f766e':'2px solid #e2e8f0')+'"><img src="makine/'+x.id+'.jpg" alt="" style="width:100%;height:96px;object-fit:contain;background:#f8fafc;display:block"><div style="padding:6px 4px;font-weight:800;font-size:14px">'+(on?'✓ ':'')+e(x.ad)+'</div></button>'}).join("")+'</div>'+
      (cur&&!bas?'<div style="padding:0 16px 14px"><button type="button" class="btn b6" data-ms="" style="width:100%;margin:0">Makineyi kaldır</button></div>':'');
    d.querySelectorAll("[data-ms]").forEach(function(b){b.onclick=function(){d.close();if(bas)basla(j,b.dataset.ms,T);else makYaz(id,T,b.dataset.ms)}});d.showModal()}
  document.addEventListener("click",async function(ev){var t=ev.target.closest&&ev.target.closest("[data-makal],[data-makata],[data-makplan],[data-bas],[data-bdur]");if(!t)return;ev.preventDefault();ev.stopPropagation();
    if(t.dataset.bas||t.dataset.bdur){var y=(window.isE||[]).find(function(o){return o.id===(t.dataset.bas||t.dataset.bdur)});if(!y)return;if(t.dataset.bdur)return durdur(y);if(!(typeof opRol==="function"&&opRol())&&!await sor({v:sorResim("",[["▶",y.no,y.musteri,"ok"]]),a:String(ASAD[y.asama]||"").replace(/^\S+ /,"")+" bu işe başladı mı? Bunu normalde operatör işaretler."}))return;var my=isMak(y,y.asama);return my?basla(y,my):makSec(y.id,1)}
    if(t.dataset.makal){var j=(window.isE||[]).find(function(x){return x.id===t.dataset.makal});if(j)makYaz(j.id,j.asama,t.dataset.m);return}
    if(t.dataset.makata)makSec(t.dataset.makata);if(t.dataset.makplan)planSec(t.dataset.makplan)},true);

  /* ================= 2) VARDİYA TESLİMİ ================= */
  var teslimBakildi={};
  function teslimAc(){var as=benimAs()||"ekstruder",d=dlg("dTeslim","min(520px,96vw)"),secM="",durum="iyi";
    var ciz=function(){var M=MAK().filter(function(x){return x.as===as}),J=(window.isE||[]).filter(function(j){return j.asama===as&&!j.aktarildi}).sort(function(a,b){return String(a.no).localeCompare(String(b.no))});
      var tx={is:el("vtIs")?el("vtIs").value:"",kal:el("vtKal")?el("vtKal").value:"",not:el("vtNot")?el("vtNot").value:""};
      d.innerHTML=baslik("🔁 Vardiya teslim notu","dTeslim")+'<div style="padding:12px 16px">'+
        (benimAs()&&!adm()?'':'<label style="font-weight:800">Bölüm</label><select id="vtAs">'+URAS.map(function(a){return'<option value="'+a+'"'+(a===as?' selected':'')+'>'+ASAD[a]+'</option>'}).join("")+'</select>')+
        '<div style="font-weight:800;margin:8px 0 6px">1) Makine</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">'+M.map(function(x){var on=x.id===secM;return'<button type="button" data-tm="'+x.id+'" style="padding:0;border-radius:10px;overflow:hidden;cursor:pointer;background:#fff;border:'+(on?'4px solid #0f766e':'2px solid #e2e8f0')+'"><img src="makine/'+x.id+'.jpg" alt="" style="width:100%;height:70px;object-fit:contain;background:#f8fafc;display:block"><div style="padding:4px 2px;font-weight:800;font-size:12px">'+(on?'✓ ':'')+e(x.ad)+'</div></button>'}).join("")+'</div>'+
        '<div style="font-weight:800;margin:10px 0 4px">2) Makinede şu an hangi iş var?</div><select id="vtIs"><option value="">— Makine boş / iş yok —</option>'+J.map(function(j){return'<option data-ham value="'+e(j.no)+'">'+e(j.no+" · "+(j.musteri||"-"))+'</option>'}).join("")+'</select>'+
        '<div style="font-weight:800;margin:10px 0 4px">3) Bu işten kalan yaklaşık kg</div><input id="vtKal" type="number" inputmode="decimal" min="0" placeholder="Örn. 120">'+
        '<div style="font-weight:800;margin:10px 0 4px">4) Makine durumu</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px"><button type="button" class="btn '+(durum==="iyi"?"b3":"b6")+'" data-td="iyi" style="margin:0">✅ Sorunsuz</button><button type="button" class="btn '+(durum==="dikkat"?"b5":"b6")+'" data-td="dikkat" style="margin:0">⚠️ Dikkat edilecek var</button></div>'+
        '<div style="font-weight:800;margin:10px 0 4px">5) Not <span style="font-weight:400;color:#667085">(ayar, malzeme, yarım kalan iş…)</span></div><textarea id="vtNot" rows="3" maxlength="400" placeholder="Sonraki vardiyanın bilmesi gerekenler"></textarea>'+
        '<div class="err" id="vtE" style="margin-top:6px"></div><button type="button" class="btn b2" id="vtOk" style="width:100%;margin-top:8px">💾 Teslim notunu kaydet</button></div>';
      el("vtIs").value=tx.is;el("vtKal").value=tx.kal;el("vtNot").value=tx.not;
      var a=el("vtAs");if(a)a.onchange=function(){as=a.value;secM="";ciz()};
      d.querySelectorAll("[data-tm]").forEach(function(b){b.onclick=function(){secM=b.dataset.tm;var c=J.find(function(j){return isMak(j,as)===secM&&basl(j,as)});ciz();if(c)el("vtIs").value=c.no}});
      d.querySelectorAll("[data-td]").forEach(function(b){b.onclick=function(){durum=b.dataset.td;ciz()}});
      el("vtOk").onclick=async function(){var E=el("vtE"),m=mBul(secM),not=el("vtNot").value.trim(),kal=parseFloat(String(el("vtKal").value).replace(",","."))||0;
        if(!m){E.textContent="Makineyi seçin.";return}if(durum==="dikkat"&&!not){E.textContent="Dikkat edilecek şeyi nota yazın.";return}
        var o={uid:me(),k:benAd(),as:as,mk:m.id,mad:m.ad,durum:durum,z:TS()};if(el("vtIs").value)o.isNo=el("vtIs").value.slice(0,20);if(kal>0)o.kalan=Math.min(kal,100000);if(not)o.not=not.slice(0,400);
        this.disabled=true;try{await yazG(db.ref("vardiyaTeslim").push().set(o));d.close();if(window.vpNot)vpNot();toast("✓ Vardiya teslim notu kaydedildi")}catch(er){this.disabled=false;E.textContent=hata(er)}}};
    d.innerHTML=""; /* v243: kaydedilmiş eski not bir sonraki açılışta geri gelmesin */
    d._tskEk={ad:"vardiya notu",al:function(){return[secM,durum]},koy:function(v){secM=v[0];durum=v[1];ciz()}};d.dataset.tsk="yeni-"+as;
    ciz();d.showModal()}
  async function teslimKontrol(){var as=benimAs();if(!as||adm()||teslimBakildi[me()])return;teslimBakildi[me()]=1;
    try{var b16=Date.now()-16*36e5;if(calisMs(b16)<16*36e5)b16-=16*36e5-calisMs(b16)+48*36e5; /* v266: Pazartesi sabahı, Cuma gecesinin notu da görünür (arada fabrika kapalıydı) */
      var v=(await db.ref("vardiyaTeslim").orderByChild("z").startAt(b16).once("value")).val()||{};
      var L=Object.keys(v).map(function(k){return Object.assign({id:k},v[k])}).filter(function(x){return x.as===as&&x.uid!==me()&&calisMs(+x.z)<=16*36e5&&!(x.oku&&x.oku[me()])}).sort(function(a,b){return(+b.z||0)-(+a.z||0)});
      if(!L.length)return;
      /* v297: çalışan o sırada başka pencerede yazıyorsa üstüne açılmaz; o pencere kapanınca gelir */
      var kim_=me();await new Promise(function(r){(function b(){document.querySelector("dialog[open]")?setTimeout(b,1500):r()})()});if(me()!==kim_)return;
      var d=dlg("dTeslimOku","min(500px,95vw)");
      d.innerHTML='<div style="padding:12px 16px;background:#0f766e;color:#fff;border-radius:14px 14px 0 0"><b style="font-size:18px">🔁 Önceki vardiyadan teslim</b><div style="font-size:13px;opacity:.9">İşe başlamadan önce okuyun</div></div><div style="padding:12px 16px;max-height:70vh;overflow:auto">'+L.map(tsKart).join("")+
        '<button type="button" class="btn b3" id="vtOkudum" style="width:100%;margin-top:8px;font-size:17px;padding:14px">✓ Okudum, işe başlıyorum</button></div>';
      d.addEventListener("cancel",function(ev){ev.preventDefault()});
      el("vtOkudum").onclick=async function(){var up={};L.forEach(function(x){up["vardiyaTeslim/"+x.id+"/oku/"+me()]=true});if(!window.KISI)try{await yazG(db.ref().update(up))}catch(er){}d.close()};
      d.showModal()}catch(er){teslimBakildi[me()]=0}}
  function tsKart(x){var m=mBul(x.mk);return'<div style="display:flex;gap:10px;padding:8px;border:1.5px solid '+(x.durum==="dikkat"?'#fecaca':'#e2e8f0')+';border-radius:10px;margin-bottom:8px;background:'+(x.durum==="dikkat"?'#fef2f2':'#fff')+'">'+(m?'<img src="makine/'+m.id+'.jpg" alt="" style="width:70px;height:56px;object-fit:contain;background:#f8fafc;border-radius:6px;flex:none">':'')+
    '<div style="flex:1"><b>'+e(x.mad||"")+'</b> '+(x.durum==="dikkat"?'<b style="color:#b91c1c">⚠️ Dikkat</b>':'<span style="color:#16a34a">✅ Sorunsuz</span>')+'<div style="font-size:14px">'+(x.isNo?'İş: <b>'+e(x.isNo)+'</b>':'Makine boş')+(x.kalan?' · kalan ≈ <b>'+nf(x.kalan)+' kg</b>':'')+'</div>'+(x.not?'<div style="white-space:pre-wrap;margin-top:2px">📝 '+e(x.not)+'</div>':'')+'<div style="font-size:12px;color:#667085">'+e(x.k||"")+' · '+e(new Date(+x.z||0).toLocaleString("tr-TR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}))+'</div></div></div>'}

  /* ================= 4) BAKIM ================= */
  var DEF={ekstruder:[["Rezistans ve termokupl kontrolü",30],["Vida / kovan / kalıp temizliği",90],["Hava halkası ve fan temizliği",14],["Yağlama (rulman, zincir)",7]],
    baski:[["Anilox ve klişe silindiri temizliği",7],["Mürekkep pompası ve hortum kontrolü",30],["Rakle (doktor bıçağı) kontrolü",14],["Yağlama (rulman, dişli)",7]],
    kesim:[["Bıçak bileme / değişimi",14],["Kaynak teflonu ve rezistans kontrolü",30],["Fotosel ve sensör temizliği",14],["Yağlama (zincir, rulman)",7]]};
  var BK=null,bkRef=null,bkKim="";
  function bkDinle(){if(bkRef&&bkKim!==me()){try{bkRef.off()}catch(x){}bkRef=null;BK=null}if(bkRef||!me())return;bkKim=me();bkRef=db.ref("makineBakim");bkRef.on("value",function(s){BK=s.val()||{};banner()},function(){BK={}})}
  function bkGec(b){var g=gunOnce(b.son);return g==null?999:g-(+b.gun||0)} /* >=0 → zamanı geldi */
  function bkDue(asList){var o=[];Object.keys(BK||{}).forEach(function(mk){var m=mBul(mk);if(!m||(asList&&asList.indexOf(m.as)<0))return;var v=BK[mk]||{};Object.keys(v).forEach(function(id){var b=v[id];if(b&&b.ad&&bkGec(b)>=0)o.push({mk:mk,m:m,id:id,b:b})})});return o.sort(function(a,b){return bkGec(b.b)-bkGec(a.b)})}
  async function bkYapildi(mk,id,b){b.disabled=true;try{await db.ref("makineBakim/"+mk+"/"+id).update({son:Date.now(),kim:benAd()});
      /* v298: makinenin geçmişinde (arıza defteri) bakımlar da görünsün */
      var m=MAK().find(function(x){return x.id===mk}),bk=((BK||{})[mk]||{})[id];if(m&&bk&&bk.ad)db.ref("arizaKayit").push().set({t:"bakim",mk:mk,mad:m.ad,as:m.as,m:String(bk.ad).slice(0,400),uid:me(),k:benAd(),z:firebase.database.ServerValue.TIMESTAMP,durum:"giderildi",gz:firebase.database.ServerValue.TIMESTAMP,gk:benAd()}).catch(function(){});
      toast("✓ Bakım yapıldı olarak kaydedildi")}catch(er){b.disabled=false;toast(hata(er))}}

  /* ---- Üretim ekranı: düğmeler + uyarı şeridi ---- */
  function uretimKur(){var u=el("pUr"),q=el("uq");if(q&&q.closest(".fbAra"))q=q.closest(".fbAra");if(!u||!q||el("fabBan"))return;
    var w=document.createElement("div");w.id="fabBtn";w.style.cssText="display:grid;grid-template-columns:1fr;gap:0";
    var b=document.createElement("button");b.type="button";b.id="uTeslim";b.className="btn big";b.style.cssText="background:#0f766e;margin:0 0 8px";b.textContent="🔁 Vardiya teslim notu";b.onclick=teslimAc;w.appendChild(b);
    var b3=document.createElement("button");b3.type="button";b3.id="uStok";b3.className="btn big";b3.style.cssText="background:#2563eb;margin:0 0 8px;display:none";b3.innerHTML='📦 Bölümümün stoğu ve sayımı<small id="uStokS" style="display:block;font-weight:500;font-size:13px"></small>';b3.onclick=function(){modSec("stok");window.scrollTo(0,0)};w.appendChild(b3);
    var ban=document.createElement("div");ban.id="fabBan";u.insertBefore(ban,q);u.insertBefore(w,ban)}
  function banner(){var B=el("fabBan");if(!B)return;var as=benimAs(),L=bkDue(adm()?null:as?[as]:[]);if(!as&&!adm()){B.innerHTML="";return}
    if(adm()&&L.length>3){B.innerHTML='<div class="note" style="margin:0 0 8px;background:#fffbeb;border-color:#f59e0b">🛠 <b>'+L.length+' bakımın zamanı geldi</b> — <button type="button" class="btn b6 sm" data-makpanel="bakim" style="width:auto;margin:0;padding:4px 10px">Makineler › Bakım</button></div>';return}
    B.innerHTML=L.slice(0,4).map(function(x){var g=bkGec(x.b);return'<div style="display:flex;gap:8px;align-items:center;padding:8px;margin:0 0 6px;border-radius:10px;background:#fffbeb;border:1.5px solid #fcd34d"><img src="makine/'+x.m.id+'.jpg" alt="" style="width:54px;height:42px;object-fit:contain;background:#fff;border-radius:6px;flex:none"><div style="flex:1;font-size:14px"><b>🛠 '+e(x.b.ad)+'</b><br>'+e(x.m.ad)+' · <span style="color:#b45309">'+(x.b.son?(g>0?g+" gün geçti":"bugün"):"hiç yapılmadı")+'</span></div><button type="button" class="btn b3 sm" data-bky="'+x.mk+'|'+x.id+'" style="width:auto;margin:0;padding:8px 10px">✓ Yapıldı</button></div>'}).join("");
    B.querySelectorAll("[data-bky]").forEach(function(b){b.onclick=function(){var p=b.dataset.bky.split("|");bkYapildi(p[0],p[1],b)}})}
  document.addEventListener("click",function(ev){var t=ev.target.closest&&ev.target.closest("[data-makpanel]");if(t)panelAc(t.dataset.makpanel)});

  /* ================= 3-7) 🏭 MAKİNELER PANELİ ================= */
  var psek="verim",pgun=7,VERI=null;
  async function veriOku(){var j=(await db.ref("isEmirleri").orderByChild("eklenmeTarihi").limitToLast(800).once("value")).val()||{},o=(await db.ref("uretimOlay").orderByChild("zaman").startAt(Date.now()-31*864e5).once("value")).val()||{};
    VERI={J:Object.keys(j).map(function(k){return Object.assign({id:k},j[k])}),O:Object.keys(o).map(function(k){return o[k]}).filter(Boolean),t:Date.now()};return VERI}
  /* v268: biten bir işin kg'si kime / hangi vardiyaya yazılır: [{w: pay (toplam 1), k: ad, v: vardiya id}], sonuncusu bitiren.
     Dilim yoksa hepsi bitirene. Dilimler varsa çalışılan süreye göre. Devralma düğmesine basılmadan başkası bitirdiyse, bitirenin vardiyası ne zaman başladıysa oradan bölünür. */
  var yalin=function(k){return String(k||"").replace(/\s*\([^)]*\)$/,"")};
  function pay(j,a){var l=j.log[a],z=+l.zaman,son=yalin(l.kim),vd=function(t,k){return window.VP?VP.saatin(t,k):null},c=j.calis&&j.calis[a]||{},D=Object.keys(c).map(function(k){return c[k]}).filter(function(x){return x&&+x.z1>+x.z0&&+x.z0<z}).map(function(x){return{z0:+x.z0,z1:Math.min(+x.z1,z),k:x.k,v:x.v}}),b=j.bas&&j.bas[a];
    if(b&&+b.z>0&&+b.z<z){var bk=yalin(b.k);if(!son||bk===son)D.push({z0:+b.z,z1:z,k:bk||son,v:b.v});else{var s=window.VP&&VP.basi?VP.basi(z,son):null;if(s&&s>+b.z&&s<z){D.push({z0:+b.z,z1:s,k:bk,v:b.v});D.push({z0:s,z1:z,k:son})}else D.push({z0:+b.z,z1:z,k:son})}}
    var G={},T=0;D.sort(function(x,y){return x.z0-y.z0}).forEach(function(x){var m=calisMs(x.z0,x.z1),v=x.v||vd((x.z0+x.z1)/2,x.k),y=x.k+"|"+v;if(!(m>0))return;T+=m;var g=G[y]||(G[y]={w:0,k:x.k,v:v,z:0});g.w+=m;g.z=x.z1});
    if(!T)return[{w:1,k:son,v:vd(z,l.kim)}];return Object.keys(G).map(function(y){G[y].w/=T;return G[y]}).sort(function(x,y){return x.z-y.z})}
  window.isPay=pay;
  function verim(V,gun){var bas=Date.now()-gun*864e5,M={},Sa={},add=function(k,f,n){(M[k]=M[k]||{is:0,kg:0,dk:0,ar:0})[f]+=n};
    URAS.forEach(function(a){Sa[a]={kg:0,v:{},k:{}}});
    V.J.forEach(function(j){URAS.forEach(function(a){var l=j.log&&j.log[a];if(!l||!(+l.zaman>=bas))return;var kg=(j.log.depo&&+j.log.depo.kg)||kgIs(j),k=isMak(j,a)||"_"+a;add(k,"is",1);add(k,"kg",kg);Sa[a].kg+=kg;pay(j,a).forEach(function(x,i,P){if(x.v){var q=Sa[a].v[x.v]=Sa[a].v[x.v]||{is:0,kg:0};q.kg+=kg*x.w;if(i===P.length-1)q.is++}if(x.k){var y=Sa[a].k[x.k]=Sa[a].k[x.k]||{is:0,kg:0,pay:0};y.kg+=kg*x.w;y.is++;if(x.w<1)y.pay=1}})})});
    var adId={};MAK().forEach(function(m){adId[m.ad]=m.id});
    V.O.forEach(function(x){if(!(+x.zaman>=bas))return;var k=adId[x.makine]||(x.asama?"_"+x.asama:"_");if(x.tur==="ariza"){add(k,"dk",+x.dk||0);add(k,"ar",1)}});
    return{M:M,Sa:Sa}}
  function hamIhtiyac(V){var H=[["HIŞIR","HDPE"],["HISIR","HDPE"],["F-2","F2"],["F2","F2"],["LLDPE","LLDPE"],["KALS","KALSIT"],["MDPE","MDPE"],["MIDYUM","MDPE"],["BOREAL","BOREALIS"]],G={},B={};
    V.J.forEach(function(j){if(j.aktarildi||!(j.asama==="etiket"||j.asama==="ekstruder"))return;var f=String(j.formul||"").toLocaleUpperCase("tr-TR"),kg=kgIs(j),t=(H.find(function(h){return f.indexOf(h[0])>=0})||[0,"Diğer"])[1];
      G[t]=G[t]||{kg:0,is:0,f:{}};G[t].kg+=kg;G[t].is++;G[t].f[j.formul||"-"]=1});
    V.J.forEach(function(j){if(j.aktarildi||!j.baskiVar||["etiket","ekstruder","baski"].indexOf(j.asama)<0)return;
      /* v288: renk kutusuna «N.AYNISI», «Y.KLİŞE», «17/12 TERMİN», «BÜYÜK BOY» gibi not yazılıyor; mürekkep rengi sanılmasın. Her ölçü kendi rengine kendi kg’siyle eklenir */
      var C=(typeof icols==="function"?icols(j):[]);(C.length?C:[{kg:kgIs(j),renk:j.renk}]).forEach(function(c,i){var r=String(c.renk||(i===0?j.renk:"")||"").toLocaleUpperCase("tr").replace(/^[NY]\.?\s*(AYN[IİŞS]+[IİŞS]*|KL[İI]ŞE)\s*[-:\/]*\s*/,"").trim();
        if(!r||/^-+$|TERM[İI]N|\bBOY\b|NUMUNE|AYNI|KL[İI]ŞE|\d/.test(r))r="Renk yazılmamış (numunenin aynısı ya da yeni klişe)";if(cKg(c))B[r]=(B[r]||0)+cKg(c)})});
    return{G:G,B:B}}
  var stokEsle={HDPE:/HDPE|HIŞIR|HISIR/i,F2:/F2/i,LLDPE:/LLDPE/i,KALSIT:/KALS/i,MDPE:/MDPE|MIDYUM/i,BOREALIS:/BOREAL/i};
  async function hamStok(){var v=(await db.ref("stokKalem").once("value")).val()||{},o={};Object.keys(v).forEach(function(k){var x=v[k];if(!x||!/Hammadde|Granül/i.test(x.kategori||""))return;Object.keys(stokEsle).forEach(function(t){if(stokEsle[t].test(x.ad||""))o[t]=(o[t]||0)+(+(x.mik&&x.mik.kg)||0)})});return o}

  async function panelAc(s){if(!yonDepo()){toast("Bu bölüm yönetici ve depo içindir.");return}psek=s||psek;var d=dlg("dMakP","min(760px,97vw)");
    d.innerHTML=baslik("🏭 Makineler","dMakP")+'<div style="display:flex;gap:6px;padding:10px 16px 0;flex-wrap:wrap" id="mpT">'+[["verim","📊 Verim"],["bakim","🛠 Bakım"],["ham","🧪 Hammadde"],["teslim","🔁 Vardiya notları"]].concat(adm()?[["plan","📋 İş planı"]]:[]).map(function(x){return'<button type="button" class="btn sm" data-mp="'+x[0]+'" style="width:auto;margin:0;padding:7px 10px">'+x[1]+'</button>'}).join("")+'</div><div id="mpB" style="padding:12px 16px 16px;max-height:76vh;overflow:auto">Yükleniyor…</div>';
    d.querySelectorAll("[data-mp]").forEach(function(b){b.onclick=function(){if(b.dataset.mp==="plan"){d.close();if(window.PLN)PLN.ac();return}psek=b.dataset.mp;pCiz()}});if(!d.open)d.showModal();bkDinle();pCiz()}
  window.makPanelAc=panelAc;
  async function pCiz(){document.querySelectorAll("#mpT [data-mp]").forEach(function(b){b.className="btn sm "+(b.dataset.mp===psek?"b2":"b6")});var B=el("mpB");B.textContent="Yükleniyor…";
    try{if(!VERI||Date.now()-VERI.t>120000)await veriOku();
      if(psek==="verim")return vCiz(B);if(psek==="bakim")return bCiz(B);if(psek==="ham")return hCiz(B);if(psek==="teslim")return tCiz(B);}
    catch(er){B.innerHTML='<div class="err">Okunamadı: '+e(hata(er))+'</div>'}}
  function suAn(){var C=window.calisanOzet(VERI.J),by={};C.forEach(function(x){if(x.m)by[x.m.id]=x});
    return'<h3 style="margin:0 0 6px">⚙️ Şu an</h3><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:6px;margin-bottom:12px">'+MAK().map(function(m){var x=by[m.id];return'<div style="padding:8px 10px;border-radius:10px;border:1.5px solid '+(x?'#16a34a':'#e2e8f0')+';background:'+(x?'#f0fdf4':'#fff')+';font-size:14px"><b>'+(x?'🟢':'⚪')+' '+e(m.ad)+'</b><br>'+(x?'<b>'+e(x.j.no)+'</b> '+e(x.j.musteri||"-")+'<br><span style="color:#166534">'+e(x.sure)+(x.k?' · '+e(x.k):'')+'</span>':'<span style="color:#667085">İşaretli iş yok</span>')+'</div>'}).join("")+'</div>'}
  /* v261: aynı işler hangi vardiyada bitti (iş, bittiği saatin vardiyasına yazılır) */
  function vAyir(v){var L=window.VP?VP.sab().filter(function(s){return v[s.id]}):[];if(!L.length)return"";var t=L.reduce(function(a,s){return a+v[s.id].kg},0);
    return'<div style="display:flex;gap:6px;flex-wrap:wrap;margin:0 0 8px">'+L.map(function(s){var x=v[s.id];return'<span style="flex:1 1 140px;border:1px solid #e2e8f0;border-radius:10px;padding:7px 10px;font-size:14px;background:#f8fafc"><b>'+e(VP.kisa(s.v))+'</b><br>'+x.is+' iş · <b>'+nf(x.kg)+' kg</b>'+(t?' · %'+Math.round(x.kg/t*100):'')+'</span>'}).join("")+'</div>'}
  /* v268: kim ne kadar üretti (aynı kg, kişilere göre). Devredilen işte kg çalışılan süreye göre paylaştırıldığı için «≈» yazar. */
  function kAyir(k){var L=Object.keys(k).sort(function(a,b){return k[b].kg-k[a].kg});if(!L.length)return"";return'<div class="mkKi">'+L.map(function(a){var x=k[a];return'<span>👤 <b>'+e(a)+'</b> '+(x.pay?"≈ ":"")+nf(x.kg)+' kg · '+x.is+' iş</span>'}).join("")+'</div>'}
  function vCiz(B){var r=verim(VERI,pgun),h='<div id="mpVr" style="font-size:15px;line-height:1.5"></div>'+suAn()+'<div style="display:flex;gap:6px;margin-bottom:8px">'+[7,30].map(function(g){return'<button type="button" class="btn sm '+(g===pgun?"b3":"b6")+'" data-pg="'+g+'" style="width:auto;margin:0">Son '+g+' gün</button>'}).join("")+'</div>';
    URAS.forEach(function(a){var S=r.Sa[a];h+='<h3 style="margin:12px 0 6px">'+ASAD[a]+' <span style="font-size:14px;font-weight:400;color:#667085">· toplam '+nf(S.kg)+' kg'+'</span></h3>'+vAyir(S.v)+kAyir(S.k);
      var satir=function(id,ad,img){var x=r.M[id]||{is:0,kg:0,dk:0,ar:0};return'<div style="display:flex;gap:10px;align-items:center;padding:8px;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:6px">'+(img?'<img src="makine/'+id+'.jpg" alt="" style="width:64px;height:48px;object-fit:contain;background:#f8fafc;border-radius:6px;flex:none">':'<span style="width:64px;text-align:center;font-size:24px">❔</span>')+
        '<div style="flex:1"><b>'+e(ad)+'</b><div style="font-size:14px;display:flex;gap:12px;flex-wrap:wrap"><span>📦 <b>'+x.is+'</b> iş</span><span>⚖️ <b>'+nf(x.kg)+'</b> kg</span><span style="color:'+(x.dk?'#b91c1c':'#16a34a')+'">🔧 '+(x.ar?x.ar+' arıza, '+(Math.round(x.dk/6)/10)+' sa duruş':'arıza yok')+'</span></div></div>'+(img&&window.ADF?'<button type="button" class="btn b6 sm" data-adac="'+id+'" style="width:auto;margin:0" aria-label="Arıza geçmişi">📖 Geçmişi</button>':'')+'</div>'};
      h+=MAK().filter(function(m){return m.as===a}).map(function(m){return satir(m.id,m.ad,true)}).join("");if(r.M["_"+a])h+=satir("_"+a,"Makine seçilmeden yapılan işler",false)});
    h+='<div style="font-size:13px;color:#667085;margin-top:8px">Kg: işin depo girişi (yoksa sipariş kg). İşi birden çok kişi çalıştıysa kg, çalıştıkları süreye göre paylaştırılır (≈). Duruş: «✅ Arıza giderildi» denen arızalar. «Şu an»: Üretim ekranında «▶ Başladım» denen işler. Makine seçimi de oradan yapılır.</div>';
    B.innerHTML=h;if(window.VP)VP.simdi().then(function(x){var y=el("mpVr");if(y&&x){y.innerHTML=x+(window.TKP&&adm()?' <button type="button" class="btn b6 sm" data-tkac style="width:auto;margin:6px 0 0;display:block">👷 Saatleri gör</button>':"");var tb=y.querySelector("[data-tkac]");if(tb)tb.onclick=function(){el("dMakP").close();TKP.ac()};y.style.cssText+=";background:#f1f5f9;border-radius:10px;padding:8px 12px;margin:0 0 12px"}}).catch(function(){});B.querySelectorAll("[data-pg]").forEach(function(b){b.onclick=function(){pgun=+b.dataset.pg;pCiz()}})}
  function bCiz(B){var h='',bos=!Object.keys(BK||{}).length;
    if(bos)h+='<div class="note" style="margin:0 0 10px">Henüz bakım listesi yok. <button type="button" class="btn b3 sm" id="bkVars" style="width:auto;margin:0 0 0 6px">✨ Önerilen bakım listesini ekle</button><div style="font-size:13px;color:#667085;margin-top:4px">Her makineye türüne göre 4 bakım maddesi eklenir (bugün yapılmış sayılır). Sonra düzenleyebilirsiniz.</div></div>';
    MAK().forEach(function(m){var v=(BK||{})[m.id]||{},ids=Object.keys(v).filter(function(i){return v[i]&&v[i].ad});
      h+='<div style="border:1px solid #e2e8f0;border-radius:12px;padding:8px;margin-bottom:8px"><div style="display:flex;gap:8px;align-items:center"><img src="makine/'+m.id+'.jpg" alt="" style="width:56px;height:44px;object-fit:contain;background:#f8fafc;border-radius:6px"><b style="flex:1">'+e(m.ad)+'</b>'+(adm()?'<button type="button" class="btn b6 sm" data-bkek="'+m.id+'" style="width:auto;margin:0;padding:5px 9px">＋ Madde</button>':'')+'</div>'+
        ids.map(function(id){var b=v[id],g=bkGec(b),dur=g>=0?'<b style="color:#b91c1c">'+(b.son?(g>0?g+' gün geçti':'bugün'):'hiç yapılmadı')+'</b>':'<span style="color:#16a34a">'+(-g)+' gün var</span>';
          return'<div style="display:flex;gap:6px;align-items:center;padding:6px 0;border-top:1px dashed #e2e8f0;font-size:14px"><div style="flex:1">'+e(b.ad)+' <span style="color:#667085">· '+(+b.gun||0)+' günde bir</span><br>'+dur+(b.son?' <span style="color:#667085">· son: '+e(new Date(+b.son).toLocaleString("tr-TR",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}))+(b.kim?' ('+e(b.kim)+')':'')+'</span>':'')+'</div><button type="button" class="btn b3 sm" data-bky="'+m.id+'|'+id+'" style="width:auto;margin:0;padding:6px 9px">✓ Yapıldı</button>'+(adm()?'<button type="button" class="btn b6 sm" data-bksil="'+m.id+'|'+id+'" style="width:auto;margin:0;padding:6px 9px">🗑</button>':'')+'</div>'}).join("")+'</div>'});
    B.innerHTML=h;
    var vb=el("bkVars");if(vb)vb.onclick=async function(){if(!adm())return;vb.disabled=true;var up={},now=Date.now();MAK().forEach(function(m){(DEF[m.as]||[]).forEach(function(x){up["makineBakim/"+m.id+"/"+db.ref("makineBakim").push().key]={ad:x[0],gun:x[1],son:now,kim:benAd()}})});
      try{await yazG(db.ref().update(up));toast("✓ Bakım listesi eklendi")}catch(er){vb.disabled=false;toast(hata(er))}};
    B.querySelectorAll("[data-bky]").forEach(function(b){b.onclick=function(){var p=b.dataset.bky.split("|");bkYapildi(p[0],p[1],b).then(function(){setTimeout(pCiz,400)})}});
    B.querySelectorAll("[data-bksil]").forEach(function(b){b.onclick=async function(){if(!confirm("Bu bakım maddesi silinsin mi?"))return;var p=b.dataset.bksil.split("|");try{await db.ref("makineBakim/"+p[0]+"/"+p[1]).remove();setTimeout(pCiz,300)}catch(er){toast(hata(er))}}});
    B.querySelectorAll("[data-bkek]").forEach(function(b){b.onclick=async function(){var ad=prompt("Bakım maddesi (örn. Bıçak değişimi):");if(!ad)return;var g=parseInt(prompt("Kaç günde bir?","14"),10);if(!(g>0))return;
      try{await db.ref("makineBakim/"+b.dataset.bkek).push({ad:ad.trim().slice(0,80),gun:Math.min(g,730),son:Date.now(),kim:benAd()});setTimeout(pCiz,300)}catch(er){toast(hata(er))}}})}
  async function hCiz(B){var I=hamIhtiyac(VERI),S=await hamStok(),ks=Object.keys(I.G).sort(function(a,b){return I.G[b].kg-I.G[a].kg});
    var h='<div style="font-size:14px;color:#667085;margin-bottom:8px">Henüz ekstruderden geçmemiş açık işlerin (etiket + ekstruder) granül ihtiyacı. Stok: Stok › Hammadde (Granül) kalemleri.</div>';
    if(!ks.length)h+='<p class="mut">Ekstruder bekleyen iş yok.</p>';
    h+=ks.map(function(t){var g=I.G[t],st=S[t],eks=st!=null&&st<g.kg;return'<div style="padding:10px;border:1.5px solid '+(eks?'#fecaca':'#e2e8f0')+';border-radius:10px;margin-bottom:8px;background:'+(eks?'#fef2f2':'#fff')+'"><div style="display:flex;justify-content:space-between;gap:6px"><b>'+e(t)+'</b><span>Gereken <b>'+nf(g.kg)+' kg</b> · '+g.is+' iş</span></div>'+
      '<div style="font-size:14px">'+(st==null?'<span style="color:#b45309">Stok kalemi bulunamadı</span>':st<=0?'<span style="color:#b45309">Stok girilmemiş (0 kg) — Stok bölümünden giriş yapılırsa uyarı çalışır</span>':'Stokta <b>'+nf(st)+' kg</b> '+(eks?'<b style="color:#b91c1c">⚠️ '+nf(g.kg-st)+' kg EKSİK — sipariş verin</b>':'<span style="color:#16a34a">✓ yeterli</span>'))+'</div><div style="font-size:12px;color:#667085">'+e(Object.keys(g.f).slice(0,4).join(" · "))+'</div></div>'}).join("");
    var bk=Object.keys(I.B).sort(function(a,b){return I.B[b]-I.B[a]});if(bk.length)h+='<h3 style="margin:12px 0 6px">🖨 Baskı bekleyen işler (mürekkep)</h3>'+bk.map(function(r){return'<div style="font-size:14px">• '+e(r)+': <b>'+nf(I.B[r])+' kg</b> iş</div>'}).join("");
    B.innerHTML=h}
  async function tCiz(B){var v=(await db.ref("vardiyaTeslim").orderByChild("z").limitToLast(40).once("value")).val()||{},L=Object.keys(v).map(function(k){return v[k]}).filter(Boolean).sort(function(a,b){return(+b.z||0)-(+a.z||0)});
    B.innerHTML=L.length?L.map(function(x){return tsKart(x)+(x.oku?'<div style="font-size:12px;color:#16a34a;margin:-4px 0 8px">✓ okuyan: '+Object.keys(x.oku).length+' kişi</div>':'')}).join(""):'<p class="mut">Henüz vardiya teslim notu yok.</p>'}
  /* ---- yöneticiye günlük hatırlatma (bildirim.js hatirlatmalar) ---- */
  window.fabHatirlat=async function(){var H=[];if(!yonDepo())return H;
    try{bkDinle();if(BK){var d=bkDue(null);if(d.length)H.push({ik:"🛠",b:d.length+" makine bakımının zamanı geldi",m:d.slice(0,4).map(function(x){return"• "+x.m.ad+": "+x.b.ad}).join("\n"),git:"mak"})}}catch(er){}
    try{if(adm()){if(!VERI||Date.now()-VERI.t>600000)await veriOku();
      var I=hamIhtiyac(VERI),S2=await hamStok(),ek=Object.keys(I.G).filter(function(t){return S2[t]>0&&S2[t]<I.G[t].kg});
      if(ek.length)H.push({ik:"🧪",b:"Hammadde yetmeyecek",m:ek.map(function(t){return"• "+t+": gereken "+nf(I.G[t].kg)+" kg, stok "+nf(S2[t])+" kg"}).join("\n"),git:"mak"})}}catch(er){}
    return H};

  /* ================= başlat ================= */
  function menuKur(){if(el("mMak"))return;var ref=document.querySelector('.menuBtn[data-go="tah"]');if(!ref)return; /* v229: iş akışı (iş emri→üretim→sevkiyat→dosyalar) bölünmesin */var b=document.createElement("button");b.className="menuBtn";b.id="mMak";b.type="button";b.style.background="#334155";
    b.innerHTML='<span class="ic">🏭</span><div>MAKİNELER<small>Verim, bakım, hammadde, vardiya notları</small></div>';b.onclick=function(){panelAc()};ref.insertAdjacentElement("beforebegin",b)}
  function tik(){uretimKur();menuKur();var m=el("mMak");if(m)m.style.display=yonDepo()?"":"none";var t=el("uTeslim");if(t)t.style.display=benimAs()&&!adm()?"":"none";var st=el("uStok");if(st){var sg=opRol()&&modGor("stok");st.style.display=sg?"":"none";if(sg&&window.sayimBilgi)sayimBilgi()}
    if(me()&&R().onay===true){bkDinle();var u=el("pUr");if(u&&!u.classList.contains("hide")&&u.offsetParent!==null){banner();teslimKontrol()}}}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",tik);else tik();
  (window.menuIs=window.menuIs||[]).push(tik);
  setInterval(tik,2500);
  setTimeout(function(){try{if(typeof isListele==="function")isListele()}catch(x){}},1500); /* liste bu dosyadan önce çizildiyse makine çubuğu için yeniden çiz */
  window.vardiyaTeslimAc=teslimAc;
  window.MK={basla:basla,makinemYaz:seciliYaz,surdur:surdur,calAs:calAs,ASAD:ASAD,basl:basl,mBul:mBul,isMak:isMak,gecen:gecen,basYeni:basYeni,dilim:dilim,benimAs:benimAs,atayabilir:atayabilir,ustGoster:ustGoster};
})();
