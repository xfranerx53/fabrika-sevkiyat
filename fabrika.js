/* fabrika.js — (v205) FABRİKA İŞLEYİŞİ
   1) MAKİNE PLANI: iş emri her üretim aşamasında bir makineye atanır (isEmirleri/{id}/mak/{asama} = makine id). Operatör Üretim'de
      «Makinem»i seçer; liste önce kendi makinesinin işleri, sonra atanmamışlar. Kartta «🏭 Makine seç» / «➕ Makineme al».
   2) VARDİYA TESLİMİ: vardiyaTeslim/{id} {uid,k,as,mk,mad,isNo,kalan,durum,not,z,oku:{uid:true}}. Operatör vardiya biterken yazar;
      aynı bölümün sonraki operatörü Üretim'i açınca okumadan geçemez («✓ Okudum»).
   3) MAKİNE VERİMİ: 🏭 MAKİNELER (yönetici + depo): makine başına iş, kg, duruş (uretimOlay ariza), fire (uretimOlay fire).
   4) BAKIM: makineBakim/{mk}/{id} {ad,gun,son,kim}. Zamanı gelen bakım operatörün Üretim ekranında «✓ Yapıldı» ile kapanır.
   5) HAMMADDE: açık işlerin (etiket+ekstruder) ihtiyacı formüle göre granül kalemleriyle karşılaştırılır.
   6) FİRE HEDEFİ: fabAyar/fireHedef {ekstruder,baski,kesim} (%). Son 7 gün fire oranı hedefi aşarsa yöneticiye hatırlatma.
   7) KALİTE KONTROL: Depo girişinde 4 madde (ebat/mikron, baskı, kaynak/kesim, temiz paket) ya da «Sorun var» + not → isEmirleri/{id}/kalite.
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
  function atayabilir(as){var r=R(),iz=r.izin||{};return adm()||r.rol==="Depo Görevlisi"||ROLAS[r.rol]===as||iz["a_"+as]===true}
  var isMak=function(j,as){return(j&&j.mak&&j.mak[as])||""};
  var kgIs=function(j){var s=j&&j.siparis||{};return Object.keys(s).reduce(function(t,k){var c=s[k];return t+(c&&!c._bos?(+c.kg||0):0)},0)};
  var gunOnce=function(t){return t?Math.floor((Date.now()-(+t))/864e5):null};
  function dlg(id,w){var d=el(id);if(d)return d;d=document.createElement("dialog");d.id=id;d.style.cssText="width:"+(w||"min(560px,96vw)")+";border:0;border-radius:14px;padding:0";document.body.appendChild(d);return d}
  function baslik(t,kap){return'<div style="padding:12px 16px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e5e7eb;position:sticky;top:0;background:#fff;z-index:1"><b style="font-size:18px">'+t+'</b><button type="button" data-kapat="'+kap+'" style="font-size:20px;background:none;border:0;cursor:pointer">✕</button></div>'}
  document.addEventListener("click",function(ev){var k=ev.target.closest&&ev.target.closest("[data-kapat]");if(k){var d=el(k.dataset.kapat);if(d)d.close()}});

  /* ================= 1) MAKİNE PLANI ================= */
  function secili(as){try{return localStorage.getItem("makinem_"+as)||""}catch(x){return""}}
  function seciliYaz(as,v){try{localStorage.setItem("makinem_"+as,v)}catch(x){}}
  window.makSirala=function(L,T){var m=secili(T);if(!m||URAS.indexOf(T)<0)return L;
    var a=L.filter(function(j){return isMak(j,T)===m}),b=L.filter(function(j){return!isMak(j,T)}),c=L.filter(function(j){var x=isMak(j,T);return x&&x!==m});
    return a.concat(b,c)};
  window.makBar=function(T){if(URAS.indexOf(T)<0)return"";var M=MAK().filter(function(x){return x.as===T});if(!M.length)return"";
    var J=(window.isE||[]).filter(function(j){return j.asama===T&&!j.aktarildi}),s=secili(T),say=function(id){return J.filter(function(j){return isMak(j,T)===id}).length},bos=J.filter(function(j){return!isMak(j,T)}).length;
    var ch=function(id,t,n){var on=s===id;return'<button type="button" data-makch="'+e(id)+'" data-as="'+T+'" class="btn sm '+(on?"b3":"b6")+'" style="width:auto;margin:0;padding:6px 10px">'+t+(n!=null?' <b>('+n+')</b>':'')+'</button>'};
    return'<div style="margin:0 0 8px;padding:8px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0"><div style="font-weight:800;margin-bottom:6px">🏭 '+(benimAs()===T&&!adm()?'Makinem':'Makine')+' <span style="font-weight:400;color:#667085;font-size:13px">— seçince o makinenin işleri en üstte</span></div><div style="display:flex;gap:6px;flex-wrap:wrap">'+
      ch("","Hepsi",null)+M.map(function(x){return ch(x.id,e(x.ad),say(x.id))}).join("")+(bos?'<span style="align-self:center;font-size:13px;color:#b45309">· atanmamış '+bos+'</span>':'')+'</div></div>'};
  /* v209: üretime almadan önce makine planı (iş emri formu + «Etiket» aşamasındaki fiş). Boş = makinesiz. */
  var planAs=function(bv,ky){return URAS.filter(function(a){return(a!=="baski"||bv)&&(a!=="kesim"||!ky)})};
  function secimHtml(a,cur){return'<label style="flex:1;min-width:170px;font-weight:700">'+ASAD[a]+'<select data-maks="'+a+'" style="margin-top:4px"><option value="">— Makinesiz —</option>'+MAK().filter(function(x){return x.as===a}).map(function(x){return'<option value="'+e(x.id)+'"'+(x.id===cur?' selected':'')+'>'+e(x.ad)+'</option>'}).join("")+'</select></label>'}
  function planYetki(){return yonDepo()||(typeof canIsAc==="function"&&canIsAc())}
  window.makFormCiz=function(j){var k=el("iMak");if(!k)return;if(!planYetki()){k.innerHTML="";return}
    k.innerHTML='<div style="font-weight:800;margin:10px 0 4px">🏭 MAKİNE <span style="font-weight:400;color:#667085">(isteğe bağlı)</span></div><div style="display:flex;gap:8px;flex-wrap:wrap">'+URAS.map(function(a){return secimHtml(a,isMak(j,a))}).join("")+'</div>';makFormGoster()};
  function makFormGoster(){var k=el("iMak");if(!k)return;var G=planAs(el("iBv").checked,el("iKy").checked);k.querySelectorAll("[data-maks]").forEach(function(s){s.parentNode.style.display=G.indexOf(s.dataset.maks)<0?"none":""})}
  document.addEventListener("change",function(ev){var t=ev.target;if(t&&(t.id==="iBv"||t.id==="iKy"))makFormGoster()});
  /* formdan yalnız değişen seçimler: {aşama: makine id | null} */
  window.makFormOku=function(j){var k=el("iMak"),o={};if(!k)return o;k.querySelectorAll("[data-maks]").forEach(function(s){var a=s.dataset.maks,v=s.parentNode.style.display==="none"?"":s.value;if(v!==isMak(j,a))o[a]=v||null});return o};
  function planSec(id){var j=(window.isE||[]).find(function(x){return x.id===id});if(!j)return;var d=dlg("dMakSec","min(460px,95vw)");
    d.innerHTML=baslik("🏭 "+e(j.no)+" — makine seç","dMakSec")+'<div style="padding:12px 16px;display:grid;gap:10px">'+planAs(j.baskiVar,j.kesimYok).map(function(a){return secimHtml(a,isMak(j,a))}).join("")+'<button type="button" class="btn b2" id="mpOk" style="width:100%;margin:0">Kaydet</button></div>';
    el("mpOk").onclick=async function(){var up={};d.querySelectorAll("[data-maks]").forEach(function(s){var a=s.dataset.maks;if(s.value!==isMak(j,a))up["isEmirleri/"+id+"/mak/"+a]=s.value||null});d.close();if(!Object.keys(up).length)return;try{await db.ref().update(up);toast("✓ Makine seçimi kaydedildi");var z=el("izDlg");if(z&&z.open&&typeof izgaraAc==="function")setTimeout(function(){izgaraAc(id)},200)}catch(er){toast(hata(er))}};d.showModal()}
  function planRozet(j){var A=planAs(j.baskiVar,j.kesimYok).map(function(a){var x=mBul(isMak(j,a));return x?e(x.ad):""}).filter(Boolean);
    return'<div style="margin-top:6px;display:flex;gap:6px;align-items:center;flex-wrap:wrap"><span style="font-weight:800;color:'+(A.length?'#0f766e':'#667085')+'">🏭 '+(A.length?A.join(" · "):'Makinesiz')+'</span>'+(planYetki()?'<button type="button" class="btn b6 sm" data-makplan="'+e(j.id)+'" style="width:auto;margin:0;padding:5px 10px">'+(A.length?'Değiştir':'Makine seç')+'</button>':'')+'</div>'}
  window.makRozet=function(j){var T=j.asama;if(T==="etiket"&&!j.aktarildi)return planRozet(j);if(URAS.indexOf(T)<0)return"";var m=isMak(j,T),x=m&&mBul(m),s=secili(T),sx=s&&mBul(s),can=atayabilir(T);
    var h='<div style="margin-top:6px;display:flex;gap:6px;align-items:center;flex-wrap:wrap"><span style="font-weight:800;color:'+(x?'#0f766e':'#b45309')+'">🏭 '+(x?e(x.ad):'Makine seçilmemiş')+'</span>';
    if(can&&sx&&m!==s)h+='<button type="button" class="btn b3 sm" data-makal="'+e(j.id)+'" data-m="'+e(s)+'" style="width:auto;margin:0;padding:5px 10px">➕ '+e(sx.ad)+'\'e al</button>';
    if(can)h+='<button type="button" class="btn b6 sm" data-makata="'+e(j.id)+'" style="width:auto;margin:0;padding:5px 10px">'+(x?'Değiştir':'Makine seç')+'</button>';
    return h+'</div>'};
  async function makYaz(id,as,m){try{await db.ref("isEmirleri/"+id+"/mak/"+as).set(m||null);toast(m?"✓ "+(mBul(m)||{}).ad+" makinesine alındı":"Makine kaldırıldı")}catch(er){toast(hata(er))}}
  function makSec(id){var j=(window.isE||[]).find(function(x){return x.id===id});if(!j)return;var T=j.asama,M=MAK().filter(function(x){return x.as===T}),d=dlg("dMakSec","min(460px,95vw)"),cur=isMak(j,T);
    d.innerHTML=baslik("🏭 "+e(j.no)+" — makine seç","dMakSec")+'<div style="padding:12px 16px;display:grid;grid-template-columns:1fr 1fr;gap:8px">'+M.map(function(x){var on=x.id===cur;return'<button type="button" data-ms="'+x.id+'" style="padding:0;border-radius:12px;overflow:hidden;cursor:pointer;background:#fff;border:'+(on?'4px solid #0f766e':'2px solid #e2e8f0')+'"><img src="makine/'+x.id+'.jpg" alt="" style="width:100%;height:96px;object-fit:contain;background:#f8fafc;display:block"><div style="padding:6px 4px;font-weight:800;font-size:14px">'+(on?'✓ ':'')+e(x.ad)+'</div></button>'}).join("")+'</div>'+
      (cur?'<div style="padding:0 16px 14px"><button type="button" class="btn b6" data-ms="" style="width:100%;margin:0">Makineyi kaldır</button></div>':'');
    d.querySelectorAll("[data-ms]").forEach(function(b){b.onclick=function(){d.close();makYaz(id,T,b.dataset.ms)}});d.showModal()}
  document.addEventListener("click",function(ev){var t=ev.target.closest&&ev.target.closest("[data-makch],[data-makal],[data-makata],[data-makplan]");if(!t)return;ev.preventDefault();ev.stopPropagation();
    if(t.dataset.makch!==undefined){seciliYaz(t.dataset.as,t.dataset.makch);if(typeof isListele==="function")isListele();return}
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
        '<div style="font-weight:800;margin:10px 0 4px">2) Makinede şu an hangi iş var?</div><select id="vtIs"><option value="">— Makine boş / iş yok —</option>'+J.map(function(j){return'<option value="'+e(j.no)+'">'+e(j.no+" · "+(j.musteri||"-"))+'</option>'}).join("")+'</select>'+
        '<div style="font-weight:800;margin:10px 0 4px">3) Bu işten kalan yaklaşık kg</div><input id="vtKal" type="number" inputmode="decimal" min="0" placeholder="Örn. 120">'+
        '<div style="font-weight:800;margin:10px 0 4px">4) Makine durumu</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px"><button type="button" class="btn '+(durum==="iyi"?"b3":"b6")+'" data-td="iyi" style="margin:0">✅ Sorunsuz</button><button type="button" class="btn '+(durum==="dikkat"?"b5":"b6")+'" data-td="dikkat" style="margin:0">⚠️ Dikkat edilecek var</button></div>'+
        '<div style="font-weight:800;margin:10px 0 4px">5) Not <span style="font-weight:400;color:#667085">(ayar, malzeme, yarım kalan iş…)</span></div><textarea id="vtNot" rows="3" maxlength="400" placeholder="Sonraki vardiyanın bilmesi gerekenler"></textarea>'+
        '<div class="err" id="vtE" style="margin-top:6px"></div><button type="button" class="btn b2" id="vtOk" style="width:100%;margin-top:8px">💾 Teslim notunu kaydet</button></div>';
      el("vtIs").value=tx.is;el("vtKal").value=tx.kal;el("vtNot").value=tx.not;
      var a=el("vtAs");if(a)a.onchange=function(){as=a.value;secM="";ciz()};
      d.querySelectorAll("[data-tm]").forEach(function(b){b.onclick=function(){secM=b.dataset.tm;ciz()}});
      d.querySelectorAll("[data-td]").forEach(function(b){b.onclick=function(){durum=b.dataset.td;ciz()}});
      el("vtOk").onclick=async function(){var E=el("vtE"),m=mBul(secM),not=el("vtNot").value.trim(),kal=parseFloat(String(el("vtKal").value).replace(",","."))||0;
        if(!m){E.textContent="Makineyi seçin.";return}if(durum==="dikkat"&&!not){E.textContent="Dikkat edilecek şeyi nota yazın.";return}
        var o={uid:me(),k:benAd(),as:as,mk:m.id,mad:m.ad,durum:durum,z:TS()};if(el("vtIs").value)o.isNo=el("vtIs").value.slice(0,20);if(kal>0)o.kalan=Math.min(kal,100000);if(not)o.not=not.slice(0,400);
        this.disabled=true;try{await db.ref("vardiyaTeslim").push().set(o);d.close();toast("✓ Vardiya teslim notu kaydedildi")}catch(er){this.disabled=false;E.textContent=hata(er)}}};
    ciz();d.showModal()}
  async function teslimKontrol(){var as=benimAs();if(!as||adm()||teslimBakildi[me()])return;teslimBakildi[me()]=1;
    try{var v=(await db.ref("vardiyaTeslim").orderByChild("z").startAt(Date.now()-16*36e5).once("value")).val()||{};
      var L=Object.keys(v).map(function(k){return Object.assign({id:k},v[k])}).filter(function(x){return x.as===as&&x.uid!==me()&&!(x.oku&&x.oku[me()])}).sort(function(a,b){return(+b.z||0)-(+a.z||0)});
      if(!L.length)return;var d=dlg("dTeslimOku","min(500px,95vw)");
      d.innerHTML='<div style="padding:12px 16px;background:#0f766e;color:#fff;border-radius:14px 14px 0 0"><b style="font-size:18px">🔁 Önceki vardiyadan teslim</b><div style="font-size:13px;opacity:.9">İşe başlamadan önce okuyun</div></div><div style="padding:12px 16px;max-height:70vh;overflow:auto">'+L.map(tsKart).join("")+
        '<button type="button" class="btn b3" id="vtOkudum" style="width:100%;margin-top:8px;font-size:17px;padding:14px">✓ Okudum, işe başlıyorum</button></div>';
      d.addEventListener("cancel",function(ev){ev.preventDefault()});
      el("vtOkudum").onclick=async function(){var up={};L.forEach(function(x){up["vardiyaTeslim/"+x.id+"/oku/"+me()]=true});try{await db.ref().update(up)}catch(er){}d.close()};
      d.showModal()}catch(er){teslimBakildi[me()]=0}}
  function tsKart(x){var m=mBul(x.mk);return'<div style="display:flex;gap:10px;padding:8px;border:1.5px solid '+(x.durum==="dikkat"?'#fecaca':'#e2e8f0')+';border-radius:10px;margin-bottom:8px;background:'+(x.durum==="dikkat"?'#fef2f2':'#fff')+'">'+(m?'<img src="makine/'+m.id+'.jpg" alt="" style="width:70px;height:56px;object-fit:contain;background:#f8fafc;border-radius:6px;flex:none">':'')+
    '<div style="flex:1"><b>'+e(x.mad||"")+'</b> '+(x.durum==="dikkat"?'<b style="color:#b91c1c">⚠️ Dikkat</b>':'<span style="color:#16a34a">✅ Sorunsuz</span>')+'<div style="font-size:14px">'+(x.isNo?'İş: <b>'+e(x.isNo)+'</b>':'Makine boş')+(x.kalan?' · kalan ≈ <b>'+nf(x.kalan)+' kg</b>':'')+'</div>'+(x.not?'<div style="white-space:pre-wrap;margin-top:2px">📝 '+e(x.not)+'</div>':'')+'<div style="font-size:12px;color:#667085">'+e(x.k||"")+' · '+e(new Date(+x.z||0).toLocaleString("tr-TR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}))+'</div></div></div>'}

  /* ================= 4) BAKIM ================= */
  var DEF={ekstruder:[["Rezistans ve termokupl kontrolü",30],["Vida / kovan / kalıp temizliği",90],["Hava halkası ve fan temizliği",14],["Yağlama (rulman, zincir)",7]],
    baski:[["Anilox ve klişe silindiri temizliği",7],["Mürekkep pompası ve hortum kontrolü",30],["Rakle (doktor bıçağı) kontrolü",14],["Yağlama (rulman, dişli)",7]],
    kesim:[["Bıçak bileme / değişimi",14],["Kaynak teflonu ve rezistans kontrolü",30],["Fotosel ve sensör temizliği",14],["Yağlama (zincir, rulman)",7]]};
  var BK=null,bkRef=null;
  function bkDinle(){if(bkRef||!me())return;bkRef=db.ref("makineBakim");bkRef.on("value",function(s){BK=s.val()||{};banner()},function(){BK={}})}
  function bkGec(b){var g=gunOnce(b.son);return g==null?999:g-(+b.gun||0)} /* >=0 → zamanı geldi */
  function bkDue(asList){var o=[];Object.keys(BK||{}).forEach(function(mk){var m=mBul(mk);if(!m||(asList&&asList.indexOf(m.as)<0))return;var v=BK[mk]||{};Object.keys(v).forEach(function(id){var b=v[id];if(b&&b.ad&&bkGec(b)>=0)o.push({mk:mk,m:m,id:id,b:b})})});return o.sort(function(a,b){return bkGec(b.b)-bkGec(a.b)})}
  async function bkYapildi(mk,id,b){b.disabled=true;try{await db.ref("makineBakim/"+mk+"/"+id).update({son:Date.now(),kim:benAd()});toast("✓ Bakım yapıldı olarak kaydedildi")}catch(er){b.disabled=false;toast(hata(er))}}

  /* ---- Üretim ekranı: düğmeler + uyarı şeridi ---- */
  function uretimKur(){var u=el("pUr"),q=el("uq");if(!u||!q||el("fabBan"))return;
    var w=document.createElement("div");w.id="fabBtn";w.style.cssText="display:grid;grid-template-columns:1fr;gap:0";
    var b=document.createElement("button");b.type="button";b.id="uTeslim";b.className="btn big";b.style.cssText="background:#0f766e;margin:0 0 8px";b.textContent="🔁 Vardiya teslim notu";b.onclick=teslimAc;w.appendChild(b);
    var ban=document.createElement("div");ban.id="fabBan";u.insertBefore(ban,q);u.insertBefore(w,ban)}
  function banner(){var B=el("fabBan");if(!B)return;var as=benimAs(),L=bkDue(adm()?null:as?[as]:[]);if(!as&&!adm()){B.innerHTML="";return}
    if(adm()&&L.length>3){B.innerHTML='<div class="note" style="margin:0 0 8px;background:#fffbeb;border-color:#f59e0b">🛠 <b>'+L.length+' bakımın zamanı geldi</b> — <button type="button" class="btn b6 sm" data-makpanel="bakim" style="width:auto;margin:0;padding:4px 10px">Makineler › Bakım</button></div>';return}
    B.innerHTML=L.slice(0,4).map(function(x){var g=bkGec(x.b);return'<div style="display:flex;gap:8px;align-items:center;padding:8px;margin:0 0 6px;border-radius:10px;background:#fffbeb;border:1.5px solid #fcd34d"><img src="makine/'+x.m.id+'.jpg" alt="" style="width:54px;height:42px;object-fit:contain;background:#fff;border-radius:6px;flex:none"><div style="flex:1;font-size:14px"><b>🛠 '+e(x.b.ad)+'</b><br>'+e(x.m.ad)+' · <span style="color:#b45309">'+(x.b.son?(g>0?g+" gün geçti":"bugün"):"hiç yapılmadı")+'</span></div><button type="button" class="btn b3 sm" data-bky="'+x.mk+'|'+x.id+'" style="width:auto;margin:0;padding:8px 10px">✓ Yapıldı</button></div>'}).join("");
    B.querySelectorAll("[data-bky]").forEach(function(b){b.onclick=function(){var p=b.dataset.bky.split("|");bkYapildi(p[0],p[1],b)}})}
  document.addEventListener("click",function(ev){var t=ev.target.closest&&ev.target.closest("[data-makpanel]");if(t)panelAc(t.dataset.makpanel)});

  /* ================= 3-7) 🏭 MAKİNELER PANELİ ================= */
  var FH0={ekstruder:3,baski:2,kesim:4},FH=null,psek="verim",pgun=7,VERI=null;
  async function fhOku(){if(FH)return FH;try{FH=Object.assign({},FH0,(await db.ref("fabAyar/fireHedef").once("value")).val()||{})}catch(er){FH=Object.assign({},FH0)}return FH}
  async function veriOku(){var j=(await db.ref("isEmirleri").orderByChild("eklenmeTarihi").limitToLast(800).once("value")).val()||{},o=(await db.ref("uretimOlay").orderByChild("zaman").startAt(Date.now()-31*864e5).once("value")).val()||{};
    VERI={J:Object.keys(j).map(function(k){return Object.assign({id:k},j[k])}),O:Object.keys(o).map(function(k){return o[k]}).filter(Boolean),t:Date.now()};return VERI}
  function verim(V,gun){var bas=Date.now()-gun*864e5,M={},Sa={},add=function(k,f,n){(M[k]=M[k]||{is:0,kg:0,dk:0,fire:0,ar:0})[f]+=n};
    URAS.forEach(function(a){Sa[a]={kg:0,fire:0}});
    V.J.forEach(function(j){URAS.forEach(function(a){var l=j.log&&j.log[a];if(!l||!(+l.zaman>=bas))return;var kg=(j.log.depo&&+j.log.depo.kg)||kgIs(j),k=isMak(j,a)||"_"+a;add(k,"is",1);add(k,"kg",kg);Sa[a].kg+=kg})});
    var adId={};MAK().forEach(function(m){adId[m.ad]=m.id});
    V.O.forEach(function(x){if(!(+x.zaman>=bas))return;var k=adId[x.makine]||(x.asama?"_"+x.asama:"_");if(x.tur==="ariza"){add(k,"dk",+x.dk||0);add(k,"ar",1)}else if(x.tur==="fire"){add(k,"fire",+x.kg||0);if(Sa[x.asama])Sa[x.asama].fire+=+x.kg||0}});
    return{M:M,Sa:Sa}}
  function hamIhtiyac(V,fh){var H=[["HIŞIR","HDPE"],["HISIR","HDPE"],["F-2","F2"],["F2","F2"],["LLDPE","LLDPE"],["KALS","KALSIT"],["MDPE","MDPE"],["MIDYUM","MDPE"],["BOREAL","BOREALIS"]],G={},B={};
    V.J.forEach(function(j){if(j.aktarildi||!(j.asama==="etiket"||j.asama==="ekstruder"))return;var f=String(j.formul||"").toLocaleUpperCase("tr-TR"),kg=kgIs(j)*(1+(+fh.ekstruder||0)/100),t=(H.find(function(h){return f.indexOf(h[0])>=0})||[0,"Diğer"])[1];
      G[t]=G[t]||{kg:0,is:0,f:{}};G[t].kg+=kg;G[t].is++;G[t].f[j.formul||"-"]=1});
    V.J.forEach(function(j){if(j.aktarildi||!j.baskiVar||["etiket","ekstruder","baski"].indexOf(j.asama)<0)return;var r=String(j.renk||"Renk yazılmamış").trim()||"Renk yazılmamış";B[r]=(B[r]||0)+kgIs(j)});
    return{G:G,B:B}}
  var stokEsle={HDPE:/HDPE|HIŞIR|HISIR/i,F2:/F2/i,LLDPE:/LLDPE/i,KALSIT:/KALS/i,MDPE:/MDPE|MIDYUM/i,BOREALIS:/BOREAL/i};
  async function hamStok(){var v=(await db.ref("stokKalem").once("value")).val()||{},o={};Object.keys(v).forEach(function(k){var x=v[k];if(!x||!/Hammadde|Granül/i.test(x.kategori||""))return;Object.keys(stokEsle).forEach(function(t){if(stokEsle[t].test(x.ad||""))o[t]=(o[t]||0)+(+(x.mik&&x.mik.kg)||0)})});return o}

  async function panelAc(s){if(!yonDepo()){toast("Bu bölüm yönetici ve depo içindir.");return}psek=s||psek;var d=dlg("dMakP","min(760px,97vw)");
    d.innerHTML=baslik("🏭 Makineler","dMakP")+'<div style="display:flex;gap:6px;padding:10px 16px 0;flex-wrap:wrap" id="mpT">'+[["verim","📊 Verim"],["bakim","🛠 Bakım"],["fire","🎯 Fire hedefi"],["ham","🧪 Hammadde"],["teslim","🔁 Vardiya notları"],["kalite","✅ Kalite"]].map(function(x){return'<button type="button" class="btn sm" data-mp="'+x[0]+'" style="width:auto;margin:0;padding:7px 10px">'+x[1]+'</button>'}).join("")+'</div><div id="mpB" style="padding:12px 16px 16px;max-height:76vh;overflow:auto">Yükleniyor…</div>';
    d.querySelectorAll("[data-mp]").forEach(function(b){b.onclick=function(){psek=b.dataset.mp;pCiz()}});if(!d.open)d.showModal();bkDinle();pCiz()}
  window.makPanelAc=panelAc;
  async function pCiz(){document.querySelectorAll("#mpT [data-mp]").forEach(function(b){b.className="btn sm "+(b.dataset.mp===psek?"b2":"b6")});var B=el("mpB");B.textContent="Yükleniyor…";
    try{var fh=await fhOku();if(!VERI||Date.now()-VERI.t>120000)await veriOku();
      if(psek==="verim")return vCiz(B,fh);if(psek==="bakim")return bCiz(B);if(psek==="fire")return fCiz(B,fh);if(psek==="ham")return hCiz(B,fh);if(psek==="teslim")return tCiz(B);if(psek==="kalite")return kCiz(B)}
    catch(er){B.innerHTML='<div class="err">Okunamadı: '+e(hata(er))+'</div>'}}
  function vCiz(B,fh){var r=verim(VERI,pgun),h='<div style="display:flex;gap:6px;margin-bottom:8px">'+[7,30].map(function(g){return'<button type="button" class="btn sm '+(g===pgun?"b3":"b6")+'" data-pg="'+g+'" style="width:auto;margin:0">Son '+g+' gün</button>'}).join("")+'</div>';
    URAS.forEach(function(a){var S=r.Sa[a],oran=S.kg?S.fire/S.kg*100:0;h+='<h3 style="margin:12px 0 6px">'+ASAD[a]+' <span style="font-size:14px;font-weight:400;color:#667085">· toplam '+nf(S.kg)+' kg · fire %'+oran.toFixed(1)+' (hedef %'+(+fh[a]||0)+')'+(oran>(+fh[a]||0)&&S.kg?' <b style="color:#b91c1c">⚠️ aşıldı</b>':'')+'</span></h3>';
      var satir=function(id,ad,img){var x=r.M[id]||{is:0,kg:0,dk:0,fire:0,ar:0};return'<div style="display:flex;gap:10px;align-items:center;padding:8px;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:6px">'+(img?'<img src="makine/'+id+'.jpg" alt="" style="width:64px;height:48px;object-fit:contain;background:#f8fafc;border-radius:6px;flex:none">':'<span style="width:64px;text-align:center;font-size:24px">❔</span>')+
        '<div style="flex:1"><b>'+e(ad)+'</b><div style="font-size:14px;display:flex;gap:12px;flex-wrap:wrap"><span>📦 <b>'+x.is+'</b> iş</span><span>⚖️ <b>'+nf(x.kg)+'</b> kg</span><span style="color:'+(x.dk?'#b91c1c':'#16a34a')+'">🔧 '+(x.ar?x.ar+' arıza, '+(Math.round(x.dk/6)/10)+' sa duruş':'arıza yok')+'</span><span>🗑 '+nf(x.fire)+' kg fire</span></div></div></div>'};
      h+=MAK().filter(function(m){return m.as===a}).map(function(m){return satir(m.id,m.ad,true)}).join("");if(r.M["_"+a])h+=satir("_"+a,"Makine seçilmeden yapılan işler",false)});
    h+='<div style="font-size:13px;color:#667085;margin-top:8px">Kg: işin depo girişi (yoksa sipariş kg). Duruş: «✅ Arıza giderildi» denen arızalar. Makine seçimi Üretim ekranında iş kartından yapılır.</div>';
    B.innerHTML=h;B.querySelectorAll("[data-pg]").forEach(function(b){b.onclick=function(){pgun=+b.dataset.pg;pCiz()}})}
  function bCiz(B){var h='',bos=!Object.keys(BK||{}).length;
    if(bos)h+='<div class="note" style="margin:0 0 10px">Henüz bakım listesi yok. <button type="button" class="btn b3 sm" id="bkVars" style="width:auto;margin:0 0 0 6px">✨ Önerilen bakım listesini ekle</button><div style="font-size:13px;color:#667085;margin-top:4px">Her makineye türüne göre 4 bakım maddesi eklenir (bugün yapılmış sayılır). Sonra düzenleyebilirsiniz.</div></div>';
    MAK().forEach(function(m){var v=(BK||{})[m.id]||{},ids=Object.keys(v).filter(function(i){return v[i]&&v[i].ad});
      h+='<div style="border:1px solid #e2e8f0;border-radius:12px;padding:8px;margin-bottom:8px"><div style="display:flex;gap:8px;align-items:center"><img src="makine/'+m.id+'.jpg" alt="" style="width:56px;height:44px;object-fit:contain;background:#f8fafc;border-radius:6px"><b style="flex:1">'+e(m.ad)+'</b>'+(adm()?'<button type="button" class="btn b6 sm" data-bkek="'+m.id+'" style="width:auto;margin:0;padding:5px 9px">＋ Madde</button>':'')+'</div>'+
        ids.map(function(id){var b=v[id],g=bkGec(b),dur=g>=0?'<b style="color:#b91c1c">'+(b.son?(g>0?g+' gün geçti':'bugün'):'hiç yapılmadı')+'</b>':'<span style="color:#16a34a">'+(-g)+' gün var</span>';
          return'<div style="display:flex;gap:6px;align-items:center;padding:6px 0;border-top:1px dashed #e2e8f0;font-size:14px"><div style="flex:1">'+e(b.ad)+' <span style="color:#667085">· '+(+b.gun||0)+' günde bir</span><br>'+dur+(b.son?' <span style="color:#667085">· son: '+e(new Date(+b.son).toLocaleDateString("tr-TR"))+(b.kim?' ('+e(b.kim)+')':'')+'</span>':'')+'</div><button type="button" class="btn b3 sm" data-bky="'+m.id+'|'+id+'" style="width:auto;margin:0;padding:6px 9px">✓ Yapıldı</button>'+(adm()?'<button type="button" class="btn b6 sm" data-bksil="'+m.id+'|'+id+'" style="width:auto;margin:0;padding:6px 9px">🗑</button>':'')+'</div>'}).join("")+'</div>'});
    B.innerHTML=h;
    var vb=el("bkVars");if(vb)vb.onclick=async function(){if(!adm())return;vb.disabled=true;var up={},now=Date.now();MAK().forEach(function(m){(DEF[m.as]||[]).forEach(function(x){up["makineBakim/"+m.id+"/"+db.ref("makineBakim").push().key]={ad:x[0],gun:x[1],son:now,kim:benAd()}})});
      try{await db.ref().update(up);toast("✓ Bakım listesi eklendi")}catch(er){vb.disabled=false;toast(hata(er))}};
    B.querySelectorAll("[data-bky]").forEach(function(b){b.onclick=function(){var p=b.dataset.bky.split("|");bkYapildi(p[0],p[1],b).then(function(){setTimeout(pCiz,400)})}});
    B.querySelectorAll("[data-bksil]").forEach(function(b){b.onclick=async function(){if(!confirm("Bu bakım maddesi silinsin mi?"))return;var p=b.dataset.bksil.split("|");try{await db.ref("makineBakim/"+p[0]+"/"+p[1]).remove();setTimeout(pCiz,300)}catch(er){toast(hata(er))}}});
    B.querySelectorAll("[data-bkek]").forEach(function(b){b.onclick=async function(){var ad=prompt("Bakım maddesi (örn. Bıçak değişimi):");if(!ad)return;var g=parseInt(prompt("Kaç günde bir?","14"),10);if(!(g>0))return;
      try{await db.ref("makineBakim/"+b.dataset.bkek).push({ad:ad.trim().slice(0,80),gun:Math.min(g,730),son:Date.now(),kim:benAd()});setTimeout(pCiz,300)}catch(er){toast(hata(er))}}})}
  function fCiz(B,fh){var r7=verim(VERI,7),r1=verim(VERI,1),h='<div style="font-size:14px;color:#667085;margin-bottom:8px">Fire oranı = fire kg ÷ o bölümde biten işlerin kg\'ı. Hedef aşılırsa yöneticilere günün hatırlatmasında uyarı çıkar.</div>';
    URAS.forEach(function(a){var o7=r7.Sa[a].kg?r7.Sa[a].fire/r7.Sa[a].kg*100:0,o1=r1.Sa[a].kg?r1.Sa[a].fire/r1.Sa[a].kg*100:0,hd=+fh[a]||0;
      h+='<div style="display:flex;gap:10px;align-items:center;padding:10px;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:8px"><div style="flex:1"><b>'+ASAD[a]+'</b><div style="font-size:14px">Bugün: <b style="color:'+(o1>hd?'#b91c1c':'#16a34a')+'">%'+o1.toFixed(1)+'</b> · Son 7 gün: <b style="color:'+(o7>hd?'#b91c1c':'#16a34a')+'">%'+o7.toFixed(1)+'</b> <span style="color:#667085">('+nf(r7.Sa[a].fire)+' / '+nf(r7.Sa[a].kg)+' kg)</span></div></div>'+
        '<label style="font-size:13px;text-align:center">Hedef %<br><input data-fh="'+a+'" type="number" min="0" max="50" step="0.5" value="'+hd+'" style="width:80px;text-align:center"'+(adm()?'':' disabled')+'></label></div>'});
    if(adm())h+='<button type="button" class="btn b2" id="fhKay" style="width:100%">💾 Hedefleri kaydet</button>';
    B.innerHTML=h;var k=el("fhKay");if(k)k.onclick=async function(){var o={};B.querySelectorAll("[data-fh]").forEach(function(i){var v=parseFloat(i.value);o[i.dataset.fh]=isFinite(v)&&v>=0&&v<=50?v:FH0[i.dataset.fh]});
      try{await db.ref("fabAyar/fireHedef").set(o);FH=Object.assign({},o);toast("✓ Fire hedefleri kaydedildi")}catch(er){toast(hata(er))}}}
  async function hCiz(B,fh){var I=hamIhtiyac(VERI,fh),S=await hamStok(),ks=Object.keys(I.G).sort(function(a,b){return I.G[b].kg-I.G[a].kg});
    var h='<div style="font-size:14px;color:#667085;margin-bottom:8px">Henüz ekstruderden geçmemiş açık işlerin (etiket + ekstruder) granül ihtiyacı, ekstruder fire hedefi (%'+(+fh.ekstruder||0)+') eklenerek. Stok: Stok › Hammadde (Granül) kalemleri.</div>';
    if(!ks.length)h+='<p class="mut">Ekstruder bekleyen iş yok.</p>';
    h+=ks.map(function(t){var g=I.G[t],st=S[t],eks=st!=null&&st<g.kg;return'<div style="padding:10px;border:1.5px solid '+(eks?'#fecaca':'#e2e8f0')+';border-radius:10px;margin-bottom:8px;background:'+(eks?'#fef2f2':'#fff')+'"><div style="display:flex;justify-content:space-between;gap:6px"><b>'+e(t)+'</b><span>Gereken <b>'+nf(g.kg)+' kg</b> · '+g.is+' iş</span></div>'+
      '<div style="font-size:14px">'+(st==null?'<span style="color:#b45309">Stok kalemi bulunamadı</span>':st<=0?'<span style="color:#b45309">Stok girilmemiş (0 kg) — Stok bölümünden giriş yapılırsa uyarı çalışır</span>':'Stokta <b>'+nf(st)+' kg</b> '+(eks?'<b style="color:#b91c1c">⚠️ '+nf(g.kg-st)+' kg EKSİK — sipariş verin</b>':'<span style="color:#16a34a">✓ yeterli</span>'))+'</div><div style="font-size:12px;color:#667085">'+e(Object.keys(g.f).slice(0,4).join(" · "))+'</div></div>'}).join("");
    var bk=Object.keys(I.B).sort(function(a,b){return I.B[b]-I.B[a]});if(bk.length)h+='<h3 style="margin:12px 0 6px">🖨 Baskı bekleyen işler (mürekkep)</h3>'+bk.map(function(r){return'<div style="font-size:14px">• '+e(r)+': <b>'+nf(I.B[r])+' kg</b> iş</div>'}).join("");
    B.innerHTML=h}
  async function tCiz(B){var v=(await db.ref("vardiyaTeslim").orderByChild("z").limitToLast(40).once("value")).val()||{},L=Object.keys(v).map(function(k){return v[k]}).filter(Boolean).sort(function(a,b){return(+b.z||0)-(+a.z||0)});
    B.innerHTML=L.length?L.map(function(x){return tsKart(x)+(x.oku?'<div style="font-size:12px;color:#16a34a;margin:-4px 0 8px">✓ okuyan: '+Object.keys(x.oku).length+' kişi</div>':'')}).join(""):'<p class="mut">Henüz vardiya teslim notu yok.</p>'}
  function kCiz(B){var L=VERI.J.filter(function(j){return j.kalite&&+j.kalite.z>Date.now()-30*864e5}).sort(function(a,b){return(+b.kalite.z)-(+a.kalite.z)}),S=L.filter(function(j){return j.kalite.sorun});
    B.innerHTML='<div style="font-size:14px;margin-bottom:8px">Son 30 gün: <b>'+L.length+'</b> kontrol · <b style="color:'+(S.length?'#b91c1c':'#16a34a')+'">'+S.length+' sorunlu</b></div>'+
      (S.length?S.map(function(j){return'<div style="padding:8px;border:1.5px solid #fecaca;border-radius:10px;margin-bottom:6px;background:#fef2f2"><b>'+e(j.no)+'</b> · '+e(j.musteri||"-")+'<div style="white-space:pre-wrap">⚠️ '+e(j.kalite.not||"")+'</div><div style="font-size:12px;color:#667085">'+e(j.kalite.kim||"")+' · '+e(new Date(+j.kalite.z).toLocaleString("tr-TR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}))+'</div></div>'}).join(""):'<p class="mut">Sorunlu kontrol yok.</p>')}

  /* ---- yöneticiye günlük hatırlatma (bildirim.js hatirlatmalar) ---- */
  window.fabHatirlat=async function(){var H=[];if(!yonDepo())return H;
    try{bkDinle();if(BK){var d=bkDue(null);if(d.length)H.push({ik:"🛠",b:d.length+" makine bakımının zamanı geldi",m:d.slice(0,4).map(function(x){return"• "+x.m.ad+": "+x.b.ad}).join("\n"),git:"mak"})}}catch(er){}
    try{if(adm()){var fh=await fhOku();if(!VERI||Date.now()-VERI.t>600000)await veriOku();var r=verim(VERI,7),as=URAS.filter(function(a){var S=r.Sa[a];return S.kg>=200&&S.fire/S.kg*100>(+fh[a]||0)});
      if(as.length)H.push({ik:"🎯",b:"Fire hedefi aşıldı (son 7 gün)",m:as.map(function(a){var S=r.Sa[a];return"• "+ASAD[a].replace(/^\S+\s/,"")+": %"+(S.fire/S.kg*100).toFixed(1)+" (hedef %"+fh[a]+")"}).join("\n"),git:"mak"});
      var I=hamIhtiyac(VERI,fh),S2=await hamStok(),ek=Object.keys(I.G).filter(function(t){return S2[t]>0&&S2[t]<I.G[t].kg});
      if(ek.length)H.push({ik:"🧪",b:"Hammadde yetmeyecek",m:ek.map(function(t){return"• "+t+": gereken "+nf(I.G[t].kg)+" kg, stok "+nf(S2[t])+" kg"}).join("\n"),git:"mak"})}}catch(er){}
    return H};

  /* ================= 7) KALİTE KONTROL (Depo girişi) ================= */
  var KM=[["ebat","📏 Ebat ve mikron doğru"],["baski","🎨 Baskı / renk düzgün"],["kaynak","✂️ Kaynak / kesim sağlam"],["paket","📦 Temiz ve düzgün paketlendi"]];
  function kaliteKur(){var d=el("dDepo"),E=el("dpE");if(!d||!E||el("klW"))return;var w=document.createElement("div");w.id="klW";w.style.cssText="border:1.5px solid #bbf7d0;background:#f0fdf4;border-radius:10px;padding:8px 10px;margin:4px 0 6px";
    w.innerHTML='<b>✅ Kalite kontrol</b> <span style="font-size:13px;color:#667085">— hepsini işaretleyin ya da «Sorun var» deyin</span>'+KM.map(function(x){return'<label style="display:flex;gap:8px;align-items:center;padding:4px 0;font-size:15px;cursor:pointer"><input type="checkbox" data-kl="'+x[0]+'" style="width:22px;height:22px;flex:none"> '+x[1]+'</label>'}).join("")+
      '<label style="display:flex;gap:8px;align-items:center;padding:4px 0;font-size:15px;color:#b91c1c;font-weight:700;cursor:pointer"><input type="checkbox" id="klSor" style="width:22px;height:22px;flex:none"> ⚠️ Sorun var</label><textarea id="klNot" class="hide" rows="2" maxlength="300" placeholder="Sorun nedir? (yöneticiye bildirim gider)"></textarea>';
    d.insertBefore(w,E);el("klSor").onchange=function(){el("klNot").classList.toggle("hide",!this.checked)}}
  window.kaliteSifirla=function(duz){kaliteKur();var w=el("klW");if(!w)return;w.classList.toggle("hide",!!duz);w.querySelectorAll("input").forEach(function(i){i.checked=false});el("klNot").value="";el("klNot").classList.add("hide")};
  window.kaliteOku=function(){var w=el("klW");if(!w||w.classList.contains("hide"))return{};var ok={},hep=true;KM.forEach(function(x){var c=w.querySelector('[data-kl="'+x[0]+'"]').checked;ok[x[0]]=c;if(!c)hep=false});
    var sor=el("klSor").checked,not=el("klNot").value.trim();
    if(sor&&!not)return{hata:"Kalite sorununu kısaca yazın."};if(!sor&&!hep)return{hata:"Kalite kontrol: 4 maddeyi de işaretleyin ya da «Sorun var» deyip yazın."};
    var v={ok:ok,kim:benAd(),uid:me(),z:TS()};if(sor){v.sorun=true;v.not=not.slice(0,300)}return{v:v}};
  window.kaliteBildir=function(j,v){if(v&&v.sorun&&window.bil)bil(["yon"],{t:"is",ik:"⚠️",b:"⚠️ Kalite sorunu: "+(j.no||""),m:(j.musteri||"-")+" · "+v.not,git:"is",r:j.no||""})};

  /* ================= başlat ================= */
  function menuKur(){if(el("mMak"))return;var ref=document.querySelector('.menuBtn[data-go="uretim"]');if(!ref)return;var b=document.createElement("button");b.className="menuBtn";b.id="mMak";b.type="button";b.style.background="#334155";
    b.innerHTML='<span class="ic">🏭</span><div>MAKİNELER<small>Verim, bakım, fire hedefi, hammadde, vardiya notları, kalite</small></div>';b.onclick=function(){panelAc()};ref.insertAdjacentElement("afterend",b)}
  function tik(){uretimKur();menuKur();var m=el("mMak");if(m)m.style.display=yonDepo()?"":"none";var t=el("uTeslim");if(t)t.style.display=(benimAs()||adm())?"":"none";
    if(me()&&R().onay===true){bkDinle();var u=el("pUr");if(u&&!u.classList.contains("hide")&&u.offsetParent!==null){banner();teslimKontrol()}}}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",tik);else tik();
  setInterval(tik,2500);
  setTimeout(function(){try{if(typeof isListele==="function")isListele()}catch(x){}},1500); /* liste bu dosyadan önce çizildiyse makine çubuğu için yeniden çiz */
  window.vardiyaTeslimAc=teslimAc;
})();
