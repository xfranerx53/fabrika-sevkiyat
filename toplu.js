/* toplu.js — (v236) ☑ TOPLU SEÇİM: listelerde birden çok kaydı işaretleyip tek seferde işlem (yönetici + muhasebe).
   Bölümler: Sevkiyat, Stok kalemleri, Siparişler, Tedarikçiler, Adresler, Tahsilat, Granül. İş emirleri / Üretim'in seçimi app.js'te (izBar / izToplu);
   oranın «⚖️ Kilosunu yaz» ve «🚚 Sevkiyata hazır yap» pencereleri burada (depoToplu, hazirToplu).
   YETKİ: bir kayıtta işlem ancak o kaydın KENDİ KARTINDA aynı düğme varsa yapılır (tek tek yapamadığını toplu da yapamaz). Asıl kilit rules.json.
   Yeni bölüm eklemek: aşağıdaki B tablosuna bir satır. */
(function(){
  const S={};                 /* bölüm → seçili id'ler */
  let acik="";                /* seçim modu açık bölüm */
  const $q=(s,k)=>[...(k||document).querySelectorAll(s)];
  const var_=(c,a)=>!!c.querySelector('button[data-a="'+a+'"]');
  const topKg=L=>Math.round(L.reduce((t,u)=>t+(+u.kg||0),0)*10)/10;
  const adlar=(L,f)=>L.slice(0,15).map(x=>"• "+f(x)).join("\n")+(L.length>15?"\n… ve "+(L.length-15)+" tane daha":"");
  const sil=(ok,soru,ad,yap)=>({k:"sil",t:"🗑 Sil",c:"b2",ok,yap:L=>confirm(L.length+" "+soru+" silinsin mi?\n(Çöp kutusuna gider, yönetici geri yükleyebilir)\n\n"+adlar(L,ad))&&sirala(L,yap,"silindi",ad)});
  const uAd=u=>(u.musteri||"-")+" · "+fmt(u.kg)+" kg",durumB=to=>c=>!!c.querySelector('button[data-a="durum"][data-to="'+to+'"]');

  const B={
    sev:{kok:["liste"],kart:".item",bul:id=>urunler.find(x=>x.id===id),kg:true,gor:()=>mod==="sevk"&&sevForm(),is:[
      {k:"sevk",t:"➡️ Sevk listesine al",c:"b3",ok:(c,u)=>u.durum==="hazir",yap:L=>{const o=L.filter(u=>u.kendiAl||u.odemeB);if(o.length&&!confirm("Dikkat: "+o.length+" kayıtta «müşteri kendi alacak» ya da «ödeme bekliyor» yazıyor.\nYine de sevk listesine alınsın mı?\n\n"+adlar(o,uAd)))return;return sevkPen(L)}},
      {k:"elden",t:"🤝 Müşteri kendisi aldı",c:"b7",ok:c=>var_(c,"eldenu"),yap:L=>{const o=L.filter(u=>u.odemeB);if(o.length)return alert("💰 Ödeme bekleyen "+o.length+" kayıt var, onları tek tek kapatın:\n\n"+adlar(o,uAd));return confirm(L.length+" kaydın TAMAMINI müşteri kendisi mi aldı?\n(Şoföre verilmez"+(isAdmin()?", Dosyalar’a geçer":", yönetici onayına düşer")+")\n\n"+adlar(L,uAd))&&sirala(L,u=>eldenHizli(u).then(()=>true),"müşteriye teslim edildi",uAd)}},
      {k:"arac",t:"🚚 Araç / sorumlu / gün değiştir",c:"b7",ok:c=>var_(c,"arac"),yap:L=>sevkPen(L)},
      {k:"onay",t:"✅ Onayla (Dosyalara)",c:"b3",ok:c=>var_(c,"onay"),yap:L=>confirm(L.length+" teslim onaylansın ve Dosyalar'a taşınsın mı?\n\n"+adlar(L,uAd))&&sirala(L,async u=>{await durBak("urunler/"+u.id,"sevk_edildi");let y=u;if(u.geri&&!u.geri.tam){await geriDepoya(u);const s=await db.ref("urunler/"+u.id).once("value");y=Object.assign({id:u.id},s.val())}await dosyayaTasi(y)},"onaylandı",uAd)},
      {k:"iptal",t:"↩️ Hazır ürünlere geri al",c:"bgeri",ok:(c,u)=>u.durum==="sevk_edilecek"&&durumB("hazir")(c),yap:L=>confirm(L.length+" sevkiyat İPTAL edilip Hazır ürünlere dönsün mü?\n\n"+adlar(L,uAd))&&durumYaz(L,"hazir")},
      {k:"tgeri",t:"↩️ Teslimi geri al",c:"bgeri",ok:(c,u)=>u.durum==="sevk_edildi"&&durumB("sevk_edilecek")(c),yap:L=>confirm(L.length+" TESLİM geri alınsın mı? (Sevk edilecek'e döner)\n\n"+adlar(L,uAd))&&durumYaz(L,"sevk_edilecek")},
      sil(c=>var_(c,"del"),"sevkiyat kaydı (ve bağlı iş emri)",u=>uAd(u)+(stkMi(u)?" → stoğa geri konur":""),u=>urunSil(u))]},
    stok:{kok:["sList"],kart:".item",bul:id=>sKalem.find(x=>x.id===id),hep:()=>stokTam()&&sKalem.length>0,gor:()=>stokTam(),not:"Kategorileri açıp ürünlere dokunun.",is:[
      {k:"sip",t:"🧾 Seçilenlerden sipariş oluştur",c:"b3",ok:()=>true,yap:sipYap},
      sil(c=>var_(c,"del"),"stok kalemi",k=>k.ad+(k.ebat?" · "+k.ebat:""),k=>silCop("stokKalem",k.id,k.ad,isAdmin()?["fiyatlar/stok/"+k.id]:[]))]},
    sip:{kok:["oList"],kart:".item",bul:id=>sSip.find(x=>x.id===id),gor:()=>stokTam()&&oView!=="kat",is:[
      {k:"gel",t:"✅ Geldi — Stokta",c:"b3",ok:(c,o)=>o.durum==="bekliyor",yap:L=>confirm(L.length+" siparişin KALAN miktarının TAMAMI geldi olarak stoğa eklensin mi?\n(Eksik gelen varsa onu tek tek girin)\n\n"+adlar(L,sAd))&&sirala(L,async o=>{const r=await sipGeldi(o,satirlar(o).map(kalanQ),false);if(r.hata.length)throw new Error("stoğa eklenemeyen: "+r.hata.join(", "))},"stoğa eklendi",sAd).then(r=>{if(L.length===1&&window.sipIrsSor)sipIrsSor(sSip.find(x=>x.id===L[0].id)||L[0],1);else if(L.length>1)toast("📷 Gelen irsaliyelerin fotoğrafını sipariş kartlarından ekleyin.");return r})},
      sil(c=>var_(c,"del"),"sipariş",sAd,o=>silCop("siparisler",o.id,"Sipariş: "+String(o.tedAd||o.tedarikci||o.firma||o.no||o.id),isAdmin()?["fiyatlar/siparis/"+o.id]:[]))]},
    ted:{kok:["tList"],kart:".item",bul:id=>sTed.find(x=>x.id===id),gor:()=>stokTam(),is:[sil(c=>var_(c,"del"),"tedarikçi",t=>t.firma,t=>silCop("tedarikciler",t.id,t.firma))]},
    adr:{kok:["aList"],kart:".item",bul:id=>sAdr.find(x=>x.id===id),gor:()=>sevForm(),is:[sil(c=>var_(c,"del"),"adres",a=>a.ad,a=>silCop("sevkAdresleri",a.id,a.ad))]},
    tah:{kok:["tahList"],kart:".item",bul:id=>window.tahBul&&tahBul(id),gor:()=>true,is:[
      {k:"dosya",t:"📁 Dosyalara ekle",c:"b4",ok:c=>var_(c,"dosya"),yap:L=>confirm(L.length+" tahsilat Dosyalar'a taşınsın mı?\n\n"+adlar(L,x=>x.cari))&&sirala(L,x=>kayitDosyala("tahsilatlar",x,"tahsilat"),"Dosyalar'a taşındı",x=>x.cari)},
      sil(c=>var_(c,"sil"),"tahsilat kaydı",x=>x.cari,x=>tahSil(x))]},
    gra:{kok:["grKart","grTb"],kart:".item,tr",bul:id=>window.granBul&&granBul(id),gor:()=>true,is:[sil(c=>var_(c,"sil"),"granül kaydı",x=>x.tarih+(x.aciklama?" · "+String(x.aciklama).slice(0,40):""),x=>granSil(x))]}
  };
  function sAd(o){return(o.no?o.no+" · ":"")+(o.firma||"-")}

  /* ---------- görünüm ---------- */
  const kartlar=b=>b.kok.flatMap(i=>{const k=$(i);return k&&k.offsetParent!==null?$q(b.kart,k):[]}).map(c=>{const d=c.querySelector("[data-id]");return d?{c,id:d.dataset.id}:null}).filter(Boolean);
  const secili=(n,is)=>{const b=B[n],g=new Set(),L=[];kartlar(b).forEach(x=>{if(!S[n].has(x.id)||g.has(x.id))return;g.add(x.id);const u=b.bul(x.id);if(u&&(!is||is.ok(x.c,u)))L.push(u)});return L};
  function ciz(n){
    const b=B[n],ilk=$(b.kok[0]);if(!ilk)return;S[n]=S[n]||new Set();
    let br=$("tp_"+n);if(!br){br=document.createElement("div");br.id="tp_"+n;br.className="tpBar";br.onclick=ev=>bas(n,ev);ilk.parentNode.insertBefore(br,ilk)}
    let K=[];try{if(typeof user!=="undefined"&&user&&topluYap()&&b.gor())K=kartlar(b)}catch(e){}
    const say=new Map();K.forEach(x=>{const u=b.bul(x.id);if(u)b.is.forEach(i=>{if(i.ok(x.c,u))say.set(i.k,1)})});
    let her=false;try{her=!!(b.hep&&user&&topluYap()&&b.hep())}catch(e){}
    if(!say.size&&!her&&acik!==n){br.innerHTML="";return}
    const on=acik===n;
    if(!on){if(br.dataset.h!=="0"||!br.firstChild){br.dataset.h="0";br.innerHTML='<button type="button" class="btn b6 sm" data-tp="ac">☑ Toplu seçim</button>'}K.forEach(x=>x.c.classList.remove("tpK","tpS"));return}
    const G=new Set(K.map(x=>x.id));[...S[n]].forEach(id=>{if(!G.has(id))S[n].delete(id)}); /* ekranda olmayan (süzülen, sekmesi değişen) kayıt seçili kalmaz */
    K.forEach(x=>{x.c.classList.add("tpK");x.c.classList.toggle("tpS",S[n].has(x.id))});
    const L=secili(n);br.dataset.h="1";
    br.innerHTML='<div class="izBar"><b>'+S[n].size+" seçili"+(b.kg&&L.length?" · "+esc(fmt(topKg(L)))+" kg":"")+'</b><button type="button" class="btn b6 sm" data-tp="hep">☑ Tümünü seç</button><button type="button" class="btn b6 sm" data-tp="kapat">✖ Seçimi kapat</button>'+
      b.is.filter(i=>say.has(i.k)).map(i=>{const m=S[n].size?secili(n,i).length:0;return'<button type="button" class="btn '+i.c+' sm" data-tp="'+i.k+'"'+(m?"":" disabled")+">"+i.t+(m&&m<S[n].size?" ("+m+")":"")+"</button>"}).join("")+"</div>"+(S[n].size?"":'<div class="sub" style="margin:0 0 6px">'+(b.not||"Kayıtlara dokunarak işaretleyin.")+"</div>");
  }
  const cizHep=()=>Object.keys(B).forEach(ciz);
  async function bas(n,ev){
    const d=ev.target.closest("[data-tp]");if(!d||d.disabled)return;const k=d.dataset.tp;
    if(k==="ac"){acik=n;S[n].clear();cizHep();return}
    if(k==="kapat"){kapat();return}
    if(k==="hep"){const K=kartlar(B[n]),hep=K.length&&K.every(x=>S[n].has(x.id));K.forEach(x=>hep?S[n].delete(x.id):S[n].add(x.id));ciz(n);return}
    const i=B[n].is.find(x=>x.k===k);if(!i)return;const L=secili(n,i);if(!L.length)return;
    try{await i.yap(L)}catch(e){toast(errText(e))}ciz(n)}
  function kapat(){const n=acik;acik="";if(n&&S[n])S[n].clear();cizHep()}
  /* işlem sırayla yapılır; biri olmazsa diğerleri sürer, sonunda hangisinin neden olmadığı yazılır */
  let calisiyor=false;
  async function sirala(L,f,fiil,ad){
    if(calisiyor)return;calisiyor=true;const H=[];let n=0;const bek=document.createElement("dialog");bek.className="tpBek";bek.oncancel=e=>e.preventDefault();document.body.appendChild(bek);bek.showModal();
    try{for(const x of L){bek.textContent="⏳ "+(n+H.length+1)+" / "+L.length+" işleniyor…";try{if(await f(x)===false)H.push(ad(x)+": kayıt bulunamadı (silinmiş)");else n++}catch(e){H.push(ad(x)+": "+errText(e))}}}
    finally{calisiyor=false;bek.close();bek.remove()}
    if(acik&&S[acik])S[acik].clear();
    if(H.length)alert((n?"✓ "+n+" kayıt "+fiil+".\n\n":"")+"⚠️ "+H.length+" kayıt yapılamadı:\n"+H.slice(0,12).join("\n"));else toast("✓ "+n+" kayıt "+fiil);
    cizHep();return n}

  /* ---------- sevkiyat ---------- */
  const durumYaz=(L,to)=>sirala(L,async u=>{const up={durum:to,teslimEden:null};if(to==="hazir")Object.assign(up,{geri:null,arac:null,sevkSorumlu:null,sevkSorumluUid:null,rotaSira:null,sevkT:null});
    await durBak("urunler/"+u.id,u.durum,"teslimEden");await db.ref("urunler/"+u.id).update(up);
    if(window.bil&&u.sevkSorumluUid)bil(["u_"+u.sevkSorumluUid,"yon"],{t:"sevk",ik:"↩️",b:to==="hazir"?"↩️ Sevkiyat iptal edildi (hazır ürünlere döndü): "+(u.musteri||"-"):"↩️ Teslim geri alındı: "+(u.musteri||"-"),m:fmt(u.kg)+" kg · "+fmt(u.paket)+" adet",git:"sev:"+to})},"geri alındı",uAd);
  function pencere(html){const d=document.createElement("dialog");d.className="tpPen";d.innerHTML=html;document.body.appendChild(d);d.addEventListener("close",()=>d.remove());d.querySelector("[data-x]").onclick=()=>d.close();d.showModal();return d}
  async function sevkPen(L){
    const kg=topKg(L),yeni=L[0].durum==="hazir",ids=new Set(L.map(u=>u.id));
    const d=pencere('<h3>'+(yeni?"➡️ "+L.length+" ürünü sevk listesine al":"🚚 "+L.length+" sevkiyatın araç / sorumlu / gününü değiştir")+'</h3><div class="tpOz">'+L.map(u=>"<b>"+esc(u.musteri||"-")+"</b> · "+esc(fmt(u.kg))+" kg").join("<br>")+"<br><b>Toplam: "+esc(fmt(kg))+' kg</b></div><label>HANGİ GÜN GİDECEK?</label><div data-g></div><label style="margin-top:8px">SEVKİYAT SORUMLUSU</label><select data-s><option value="">Yükleniyor…</option></select><label style="margin-top:8px">ARAÇ</label><select data-r><option value="">Araç seçin</option>'+Object.keys(ARACLAR).map(a=>'<option value="'+esc(a)+'">'+esc(ARACLAR[a])+"</option>").join("")+'</select><div data-y></div><div class="err" data-e></div><div class="tpAlt"><button type="button" class="btn b6" data-x>Vazgeç</button><button type="button" class="btn b3" data-ok>✓ Kaydet</button></div>');
    const g=a=>d.querySelector("[data-"+a+"]"),hata=m=>{g("e").textContent=m};SG.sec(g("g"),L.every(u=>u.sevkT===L[0].sevkT)?L[0].sevkT:"");
    const yuk=()=>{g("y").innerHTML=Object.keys(ARAC_KAP).map(a=>{const v=urunler.filter(x=>x.durum==="sevk_edilecek"&&x.arac===a&&!ids.has(x.id)&&(SG.gun(x)||bugun())===SG.oku(g("g"))).reduce((t,x)=>t+(+x.kg||0),0)+(a===g("r").value?kg:0);return'<div style="margin-top:6px;padding:6px 8px;border-radius:10px;background:'+(a===g("r").value?"#f0fdf4":"#f8fafc")+'"><b style="font-size:13px">'+esc(ARACLAR[a])+"</b>"+yukBar(v,ARAC_KAP[a])+"</div>"}).join("")};
    g("r").onchange=yuk;g("g").addEventListener("sg",yuk);yuk();let R=[];
    g("ok").onclick=async()=>{const x=R.find(y=>y.uid===g("s").value),ar=g("r").value;if(!x)return hata("Sevkiyat sorumlusunu seçin.");if(!ARACLAR[ar])return hata("Aracı seçin.");const gT=SG.oku(g("g"));d.close();let ys=0,ykg=0;
      await sirala(L,async u=>{
        const c=await durBak("urunler/"+u.id,u.durum,"sevkSorumlu");if(c&&(+c.kg||0)!==(+u.kg||0))throw new Error("miktarı değişmiş (şu an "+fmt(c.kg)+" kg)");
        const mt=(!u.adres&&!u.haritaUrl&&window.musteriTeslimAlan)?musteriTeslimAlan(u.musteri):{},ayni=u.durum==="sevk_edilecek"&&u.sevkSorumluUid===x.uid&&u.arac===ar&&(SG.gun(u)||bugun())===gT;
        await db.ref("urunler/"+u.id).update(Object.assign({durum:"sevk_edilecek",teslimEden:null,arac:ar,sevkSorumlu:x.ad,sevkSorumluUid:x.uid,sevkT:gT,geri:null},!ayni||u.durum!=="sevk_edilecek"?{rotaSira:null}:{},mt.haritaUrl||mt.adres?mt:{}));
        if(!ayni){ys++;ykg+=+u.kg||0}
        if(window.bil&&u.durum==="sevk_edilecek"&&u.sevkSorumluUid&&u.sevkSorumluUid!==x.uid)bil(["u_"+u.sevkSorumluUid],{t:"sevk",ik:"↪️",b:"↪️ Sevkiyat sizden alındı: "+(u.musteri||"-"),m:"Yeni sorumlu: "+x.ad,git:"sev:sevk_edilecek"})
      },yeni?"sevk listesine alındı":"değiştirildi",uAd);
      if(ys&&window.bil)bil(["u_"+x.uid],{t:"sevk",ik:"🚚",b:"🚚 Size "+ys+" sevkiyat verildi",m:fmt(Math.round(ykg*10)/10)+" kg · "+ARACLAR[ar]+SG.bil(gT),git:"sev:sevk_edilecek"})}; /* şoföre tek bildirim */
    try{const v=(await db.ref("sevkSorumlulari").once("value")).val()||{};R=Object.keys(v).map(k=>({uid:k,ad:String((v[k]&&v[k].ad)||"?")})).sort((a,b)=>a.ad.localeCompare(b.ad,"tr"));
      const t=L.every(u=>u.sevkSorumluUid===L[0].sevkSorumluUid)?L[0].sevkSorumluUid:"";g("s").innerHTML='<option value="">Sevkiyat sorumlusu seçin</option>'+R.map(x=>'<option value="'+esc(x.uid)+'"'+(x.uid===t?" selected":"")+">"+esc(x.ad)+"</option>").join("")}
    catch(e){g("s").innerHTML='<option value="">Liste okunamadı</option>';hata(errText(e))}}

  /* ---------- stok: seçilen kalemlerle sipariş formu ---------- */
  function sipYap(L){const f=[...new Set(L.map(k=>(k.tedarikci||"").trim()).filter(Boolean))],t=f.length===1?sTed.find(x=>(x.firma||"").trim()===f[0]):null;
    if(f.length>1&&!confirm("Seçilen ürünlerin tedarikçileri farklı:\n"+f.join(", ")+"\n\nHepsi TEK siparişe yazılsın mı?"))return;
    kapat();oAc(null,t?t.id:"",L.map(k=>({kalemId:k.id,birim:Object.keys(norm(k).mik)[0]||"",miktar:""})))}

  /* ---------- iş emirleri: depoya giriş ve sevkiyata hazır (app.js izToplu çağırır) ---------- */
  const eAd=e=>e.no+" · "+(e.musteri||"-");
  const sessiz=async f=>{const w=window.waOner;window.waOner=()=>{};try{return await f()}finally{window.waOner=w}}; /* her iş için ayrı WhatsApp önerisi açılmasın */
  const bitir=()=>{if(typeof izSec!=="undefined")izSec.clear();isListele()};
  window.hazirToplu=async function(L){
    const ok=L.filter(e=>!(window.SU&&SU.stokMu(e))&&!e.kendiAl&&e.asama==="bitti"&&e.bekleAktar&&!e.aktarildi&&!e.iptal&&!odemeBekle(e)&&depoKalem(e).some(x=>x.kg>0||x.paket>0)),at=L.length-ok.length;
    if(!ok.length){alert("Seçilenlerin hiçbiri sevkiyata hazır yapılamıyor.\n\nUygun iş: kilosu yazılmış, henüz sevkiyata verilmemiş ve ödeme beklemeyen iş. (Müşterisi STOK olan işler kendi kartından «📥 Stoğa ekle» ile girer; «müşteri kendi alacak» işaretli iş sevkiyata toplu verilmez.)");return}
    if(!confirm(ok.length+" iş Sevkiyat › HAZIR ÜRÜN listesine aktarılsın mı?\n\n"+adlar(ok,eAd)+(at?"\n\nAtlanacak: "+at+" (uygun değil)":"")))return;
    await sessiz(()=>sirala(ok,e=>hazirYap(e).then(()=>true),"sevkiyata hazır",eAd));bitir()};
  window.depoToplu=function(L){
    const ok=L.filter(e=>e.asama==="depo"&&!(e.fason&&e.fason.aktif)),at=L.length-ok.length;
    if(!ok.length){alert("Seçilenlerin hiçbiri KG ALINMAMIŞ bölümünde değil.");return}
    if(!asamaYap("depo")){toast("Kilo yazma yetkiniz yok.");return}
    const sv=modGor("sevk"),K=ok.map(e=>{const C=icols(e);return C.length?C:[{}]});
    const d=pencere('<h3>⚖️ '+ok.length+' işin kilosunu yaz</h3><div class="sub">Her satıra tartılan kg’yi ve paketi yazın. <b>Boş bırakılan iş değişmez.</b>'+(at?"<br>"+at+" iş KG ALINMAMIŞ’ta olmadığı için atlandı.":"")+'</div><button type="button" class="btn b6 sm" data-dol style="width:auto;margin:8px 0">✍️ Boş kg\'lara sipariş miktarını yaz</button><div class="tpDep">'+
      ok.map((e,i)=>'<div class="tpIs"><b>'+esc(e.no)+"</b> "+esc(e.musteri||"-")+(e.teslimK?' <span style="color:#b45309;font-weight:700">kısmi sevk yapılmış: yalnız KALANI yazın</span>':"")+K[i].map((c,j)=>{const t=(e.teslimK||{})[j]||{},kl=Math.max(0,Math.round(((+c.kg||0)-(+t.kg||0))*1000)/1000);return'<div class="tpSt"><span>'+esc([c.en,c.boy].filter(Boolean).join(" × ")||"Ürün")+(cMik(c)?"<small>sipariş "+esc(cMik(c))+(+t.kg>0?" · kalan "+esc(fmt(kl)):"")+"</small>":"")+'</span><input type="number" inputmode="decimal" min="0" step="any" placeholder="Kg" data-i="'+i+'" data-j="'+j+'" data-f="kg" data-k="'+(kl||"")+'"><input type="number" inputmode="numeric" min="0" step="1" placeholder="Paket" data-i="'+i+'" data-j="'+j+'" data-f="paket"></div>'}).join("")+"</div>").join("")+
      "</div>"+(sv?'<div class="note" style="margin-top:6px">🚚 Kaydedince hepsi <b>Sevkiyat › HAZIR ÜRÜN</b>’e düşer.</div>':"")+'<div class="err" data-e></div><div class="tpAlt"><button type="button" class="btn b6" data-x>Vazgeç</button><button type="button" class="btn b3" data-ok>✓ Kaydet</button></div>');
    d.querySelector("[data-dol]").onclick=()=>$q('input[data-f="kg"]',d).forEach(x=>{if(!x.value&&x.dataset.k)x.value=x.dataset.k});
    d.querySelector("[data-ok]").onclick=async()=>{
      const oku=(i,j,f)=>+String(d.querySelector('input[data-i="'+i+'"][data-j="'+j+'"][data-f="'+f+'"]').value).replace(",",".")||0,G=[];let eksi=false;
      ok.forEach((e,i)=>{const P=K[i].map((c,j)=>({kg:oku(i,j,"kg"),paket:Math.floor(oku(i,j,"paket"))}));if(P.some(x=>x.kg<0||x.paket<0))eksi=true;if(P.some(x=>x.kg>0||x.paket>0))G.push({e,P})});
      const err=m=>{d.querySelector("[data-e]").textContent=m};if(eksi)return err("Değerler 0 veya daha büyük olmalı.");if(!G.length)return err("En az bir işe kg veya paket yazın.");
      /* v298: aynı malın ikinci kez yazılması durdurulur, yazım yanlışı sorulur */
      const ik=G.filter(x=>x.e.teslimK&&ayniMal(x.e,x.P));if(ik.length)return err(ik.map(x=>x.e.no).join(", ")+": kısmi sevkte verilen miktarın aynısını yazdınız. Aynı malsa buradan boş bırakın; kartındaki «⚖️ Kilosunu yaz»ı açıp boş kaydedin, iş kapanır.");
      const UY=[];G.forEach(x=>miktarUyari(x.e,x.P).forEach(m=>UY.push(x.e.no+": "+m)));if(UY.length&&!await sor({v:'<span style="font-size:44px">⚖️</span>',b:"Şu miktarlara bir daha bakın",u:UY.slice(0,8),e:"Doğru, kaydet",h:"Düzelteyim"}))return;
      const r3=x=>Math.round(x*1000)/1000;let stk=0;d.close();
      await sessiz(()=>sirala(G,async({e,P})=>{
        await isTaze(e,"depo");const TS=firebase.database.ServerValue.TIMESTAMP,TK=e.teslimK||{},m=Math.max(P.length,...Object.keys(TK).map(i=>+i+1)),
          KT=Array.from({length:m},(_,i)=>{const k=P[i]||{kg:0,paket:0},t=TK[i]||{};return{kg:r3(k.kg+(+t.kg||0)),paket:k.paket+(+t.paket||0)}}),dp={kg:r3(KT.reduce((a,x)=>a+x.kg,0)),paket:KT.reduce((a,x)=>a+x.paket,0),kalem:KT},up={},y="isEmirleri/"+e.id+"/";
        up[y+"asama"]="bitti";up[y+"bekleAktar"]=true;up[y+"log/depo"]=Object.assign({kim:ad(),zaman:TS},dp);
        hrkEk(up,e.id,{tur:"ileri",kimden:"depo",kime:"bitti",kg:r3(P.reduce((a,x)=>a+x.kg,0)),paket:P.reduce((a,x)=>a+x.paket,0)});
        await db.ref().update(up);if(window.ileriNot)ileriNot(e,"depo","bitti");
        const e2=Object.assign({},e,{asama:"bitti",bekleAktar:true,log:Object.assign({},e.log,{depo:Object.assign({kim:ad(),zaman:Date.now()},dp)})});
        if(window.SU&&SU.stokMu(e2)){stk++;return}
        if(sv)await hazirYap(e2)},"kaydedildi, HAZIR ÜRÜN’de",x=>eAd(x.e)));
      bitir();if(stk)alert("📥 "+stk+" işin müşterisi STOK: KG ALINMAMIŞ bölümünde bekliyor. Kartındaki «📥 Stoğa ekle» ile stoğa alın.")}};

  /* ---------- canlı listeler yeniden çizilince işaretler korunur ---------- */
  function kur(){Object.keys(B).forEach(n=>{ciz(n);let tm=0;const ci=()=>{if(!tm)tm=requestAnimationFrame(()=>{tm=0;ciz(n)})};
    B[n].kok.forEach(i=>{const k=$(i);if(!k)return;new MutationObserver(ci).observe(k,{childList:true});if(window.ResizeObserver)new ResizeObserver(ci).observe(k);
      k.addEventListener("click",ev=>{if(acik!==n)return;const c=ev.target.closest(B[n].kart),x=c&&k.contains(c)&&c.querySelector("[data-id]");if(!x)return;ev.preventDefault();ev.stopImmediatePropagation();const id=x.dataset.id;S[n].has(id)?S[n].delete(id):S[n].add(id);ciz(n)},true)})})}
  kur();
})();
