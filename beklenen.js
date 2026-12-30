/* beklenen.js — (v281) 📋 SİZDEN BEKLENENLER (yalnız yönetici; sahibin isteği 28.12.2026: «hepsi tek yerde, tek dokunuşla cevaplansın»)
   Tek liste: ❌ iptal isteği · ✅ teslim onayı · 🔧 makine arızası · 📦 üründe sorun · ⏰ geciken iş · 🛒 azalan malzeme (tedarikçi tedarikçi, sipariş formu hazır).
   Ana menüde ve Yönetici Paneli › Özet'te tek şerit; dokununca liste açılır. Kendi başına veri tutmaz, kayıtları yerinden okur: iş bitince satır kendiliğinden kaybolur.
   👥 YÖNETİCİLER ARASINDA İŞ BÖLÜMÜ:
     yonBak/{tür_id} = {uid, k, z, c: ne dedi, er: ne zaman yeniden listeye çıksın} → satır herkeste «İlgilenilenler»e iner, altında kimin ne dediği yazar; süre dolunca iş hâlâ açıksa geri çıkar.
     yonKarar/{key} = {t, ne, no, oz, uid, k, z} → «Son cevaplananlar»: «Muhammed · iptali onayladı». 30 günden eskisi silinir.
     ayarlar/isBolumu/{tür} = uid → «Kim neye baksın?». Boşsa herkes. Sorumlusu BEKLE saat cevaplamazsa herkese çıkar (iş aksamasın).
   Dışa: BKL.ac() · BKL.ciz() · BKL.say() · BKL.yaz(tür, ne, no, özet) · BKL.kimdi(tür, no) */
(function(){
  const E=s=>esc(s==null?"":s),TS=()=>firebase.database.ServerValue.TIMESTAMP,SA=36e5,GUN=864e5,BEKLE=4*SA,GECG=5,ILKN=5;
  const T={ipt:["❌","İptal isteği","iptal"],tes:["✅","Teslim onayı","teslim onayı"],arz:["🔧","Makine arızası","arıza"],urs:["📦","Üründe sorun","ürün sorunu"],gec:["⏰","Geciken iş","geciken iş"],stk:["🛒","Azalan malzeme","azalan malzeme"]},SIRA=Object.keys(T);
  const ilk=s=>String(s||"?").replace(/\s*\([^)]*\)$/,"").split(/\s+/)[0],saat=z=>{if(!+z)return"";const d=new Date(+z),b=d.toDateString()===new Date().toDateString();return(b?"":d.toLocaleDateString("tr-TR",{day:"2-digit",month:"2-digit"})+" ")+d.toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"})};
  const sureY=z=>{const s=Math.max(0,Date.now()-z);return s<SA?Math.max(1,Math.round(s/6e4))+" dk":s<GUN?Math.round(s/SA)+" saat":Math.round(s/GUN)+" gün"};
  let kim=null,R=[],YAZ={},defter=0,TES={},BAK={},KAR=[],BOL={},SOZ=null,SIP=null,sipZ=0,hepsi=false,ayar=false,mesgul=false;
  const V=()=>window.panoVeri?panoVeri():{},isl=()=>V().is||[],bolumAd=a=>String(ASL[a]||a).replace(/^\S+\s/,"");
  const isOz=e=>[e.musteri,e.isAdi&&e.isAdi!=="-"?e.isAdi:""].filter(Boolean).join(" · ");
  const anah=s=>String(s).replace(/[^\w-]/g,"_").slice(0,60)||"x";

  /* ====================== NELER BEKLİYOR ====================== */
  function azalan(){const S=(V().stok||[]).filter(k=>azMi(k)&&lowUnits(k).some(l=>l.min>0));if(!S.length)return[];
    if(Date.now()-sipZ>3e5){sipZ=Date.now();db.ref("siparisler").once("value").then(s=>{SIP=s.val()||{};ciz()}).catch(()=>{SIP=SIP||{}})}if(!SIP)return[];
    const yolda=new Set();Object.values(SIP).forEach(o=>{if(o&&o.durum==="bekliyor")satirlar(o).forEach(x=>{if(kalanQ(x)>0)yolda.add(x.kalemId)})});
    const G={};S.filter(k=>!yolda.has(k.id)).forEach(k=>{const t=(k.tedarikci||"").trim();(G[t]=G[t]||[]).push(k)});
    return Object.keys(G).sort((a,b)=>(a?0:1)-(b?0:1)||a.localeCompare(b,"tr")).map(t=>({t:"stk",id:anah(t||"yok"),ted:t,z:0,b:t||"Tedarikçisi yazılmamış",n:G[t].length,a:G[t].length+" kalem azaldı: "+G[t].slice(0,3).map(k=>(k.ad||"-")+(k.ebat?" "+k.ebat:"")).join(", ")+(G[t].length>3?"…":""),
      dug:[["form","📝 Sipariş formunu aç","b3"],["ert7","😴 1 hafta sonra","b6"]]}))}
  function topla(){if(!kim)return[];const L=[];
    if(window.IPT)IPT.liste().forEach(e=>L.push({t:"ipt",id:e.id,z:+e.iptalIst.z||0,no:e.no,b:e.no+" iptal edilsin mi?",a:isOz(e)+" · "+bolumAd(e.asama),n2:["Neden: "+[e.iptalIst.neden,e.iptalIst.not].filter(Boolean).join(" · "),IPT.mal(e)].filter(Boolean).join("\n"),kim:e.iptalIst.k||e.iptalIst.kim,ip:1}));
    Object.keys(TES).forEach(id=>{const u=TES[id];if(!u||u.durum!=="sevk_edildi")return;const g=u.geri&&!u.geri.tam;L.push({t:"tes",id,z:+u.irsaliyeTarihi||0,no:u.isEmriNo,b:(u.musteri||"-")+" · "+fmt(u.kg)+" kg teslim edildi",a:String(u.urunAd||u.urun||"").split("\n")[0].slice(0,60),n2:g?"↩️ "+fmt(u.geri.kg)+" kg geri gelmiş; Hazır ürünler'e alınır":safeImg(u.irsaliye)?"":"⚠️ İrsaliye fotoğrafı yok",kim:u.teslimEden,dug:[["tes","✅ Onayla","b3"],safeImg(u.irsaliye)?["irs","📄 İrsaliyeyi gör","b6"]:["tesg","🚚 Sevkiyatta gör","b6"]]})});
    /* v298: açık arızada aynı makinenin eski çözümü; kapatılmış ama çözümü yazılmamış kayıt da burada bekler */
    const acA=window.mesajAcik?mesajAcik():[],esk=x=>{const l=window.ADF?ADF.benzerleri({t:"mak",mk:x.mk,m:x.m,key:x.key,n:1}):[];return l.length?"💡 Daha önce böyle çözülmüş: "+ADF.cozum(l[0]).slice(0,160):""};
    if(acA.length&&!defter&&window.ADF){defter=1;ADF.oku().then(ciz).catch(()=>{})}
    acA.forEach(x=>L.push({t:"arz",id:x.key,z:+x.z||0,b:(x.mad||"Makine")+(x.durdu?" DURDU":" sorunlu çalışıyor"),a:x.m||"",n2:esk(x),kr:!!x.durdu,kim:x.k,dug:[["arzb","👍 İlgileniyorum","b2"],["arzg","✅ Giderildi","b3"],["msj","✉️ Yaz","b6"]]}));
    Object.keys(YAZ).forEach(k=>{const x=YAZ[k];if(x&&x.yz&&x.durum==="giderildi")L.push({t:"arz",id:"c_"+k,z:+x.gz||0,b:(x.mad||[x.no,x.mu].filter(Boolean).join(" · ")||"Arıza")+": nasıl çözüldü?",a:x.m||"",n2:"📝 Kapatılmış ama ne yapıldığı yazılmamış. Yazın ki aynısı olunca bulunsun.",kim:x.gk,dug:[["arcy","📝 Yaz","b3"],["arcg","Gerek yok","b6"]]})});
    isl().forEach(e=>{if(window.US&&US.var(e))L.push({t:"urs",id:e.sorun.s,is:e.id,z:+e.sorun.z||0,no:e.no,b:e.no+": "+e.sorun.tip,a:isOz(e)+" · "+bolumAd(e.asama),kr:!!e.sorun.durdu,n2:e.sorun.durdu?"🛑 İş durduruldu, cevabınızı bekliyor":"",kim:e.sorun.k,dug:[["urs","📷 Gör","b6"],["ursd","▶ Devam edin","b3"],["ursx","🛑 Durdurun","b5"],["ursc","✅ Çözüldü","b2"]]})});
    /* geciken: teslim tarihi geçmiş ya da GECG iş günüdür aynı bölümde kıpırdamamış; o an çalışan iş gecikmiş sayılmaz */
    const g=[];isl().forEach(e=>{if(e.aktarildi||e.iptal||(window.calisiyorMu&&["ekstruder","baski","kesim"].includes(e.asama)&&calisiyorMu(e,e.asama)))return;const tg=terminGun(e),bg=bekGun(e)||0;if(!(tg>0)&&bg<GECG)return;g.push({s:(tg>0?1e3+tg:0)+bg,t:"gec",id:e.id,z:0,no:e.no,b:e.no+" · "+(tg>0?"teslim tarihi "+tg+" gün geçti":bg+" gündür "+bolumAd(e.asama)+" bölümünde bekliyor"),a:isOz(e),dug:[[ONC&&ONC.var(e)?"":"onc","🔴 Önce bu","b5"],["sor","📣 Bölüme sor","b2"],["ert3","😴 3 gün sonra","b6"]].filter(x=>x[0])})});
    g.sort((a,b)=>b.s-a.s).forEach(x=>L.push(x));return L.concat(azalan())}
  /* ust: benden beklenen · alt: başkası ilgileniyor / ertelendi / başkasının sorumluluğunda */
  function ayir(){const n=Date.now(),ust=[],alt=[];topla().forEach(x=>{x.key=x.t+"_"+x.id;const b=BAK[x.key],s=BOL[x.t];
      if(b&&+b.er>n)return void alt.push(Object.assign(x,{bak:b}));
      if(s&&s!==kim&&YAD(s)){const gec=x.z?n-x.z>BEKLE:false;if(!gec)return void alt.push(Object.assign(x,{sor:YAD(s)}));x.uy="⏰ "+ilk(YAD(s))+" "+Math.round(BEKLE/SA)+" saattir cevaplamadı"}
      ust.push(x)});ust.sort((a,b)=>SIRA.indexOf(a.t)-SIRA.indexOf(b.t)||(b.kr?1:0)-(a.kr?1:0));return{ust,alt}}
  const YON=()=>window.yonKisiler?yonKisiler():{},YAD=u=>(YON()[u]||{}).ad||"";

  /* ====================== EKRAN ====================== */
  const dg=(x,a,t,c)=>x.ip?'<button type="button" class="btn '+c+'" data-ip="'+a+'" data-id="'+E(x.id)+'">'+t+'</button>':'<button type="button" class="btn '+c+'" data-bk="'+a+'" data-k="'+E(x.key)+'">'+t+'</button>';
  function satir(x,kucuk){const d=x.ip?[["onay","✓ Onayla, iptal et","b5"],["red","✕ Reddet, sürsün","b6"]]:x.dug;
    return'<div class="bkS'+(x.kr?" kr":"")+(kucuk?" kc":"")+'" data-t="'+x.t+'"><button type="button" class="bkB"'+(x.no?' data-bk="is" data-k="'+E(x.key)+'"':" disabled")+'><i>'+T[x.t][0]+'</i><span><b>'+E(x.b)+'</b>'+(x.a?'<small>'+E(x.a)+'</small>':"")+(x.n2?'<small class="n2">'+E(x.n2)+'</small>':"")+(x.kim||x.z?'<small class="km">'+E([x.kim?ilk(x.kim):"",x.z?sureY(x.z)+" önce":""].filter(Boolean).join(" · "))+'</small>':"")+(x.uy?'<small class="uy">'+E(x.uy)+'</small>':"")+'</span>'+(x.no?"<em>›</em>":"")+'</button>'
      +(x.bak?'<div class="bkK">👤 <b>'+E(x.bak.uid===kim?"Siz":ilk(x.bak.k))+'</b>: '+E(x.bak.c||"ilgileniyor")+' <small>'+E(saat(x.bak.z))+'</small></div>':x.sor?'<div class="bkK">👤 Bu işlere <b>'+E(ilk(x.sor))+'</b> bakıyor</div>':"")
      +'<div class="bkD">'+(kucuk&&x.bak?dg({key:x.key},"geri","↩ Listeye al","b6"):"")+d.map(y=>dg(x,y[0],y[1],y[2])).join("")+'</div>'+(kucuk||x.t==="stk"||YSAY()<2?"":'<button type="button" class="bkL" data-bk="ben" data-k="'+E(x.key)+'">👤 Ben bakıyorum</button>')+'</div>'}
  const YSAY=()=>Object.keys(YON()).length;
  function ozet(L){const n={};L.forEach(x=>n[x.t]=(n[x.t]||0)+1);return SIRA.filter(t=>n[t]).map(t=>T[t][0]+" "+n[t]+" "+T[t][2]).join(" · ")}
  function serit(){const{ust}=ayir(),k=ust.some(x=>x.kr);return'<button type="button" class="bkM'+(ust.length?(k?" kr":""):" bos")+'" data-bkac="1"><i>'+(ust.length?"📋":"✓")+'</i><span><b>'+(ust.length?"Sizden beklenenler":"Sizden beklenen bir şey yok")+'</b><small>'+E(ust.length?ozet(ust):"Son cevaplananlar ve sabah özeti için dokunun")+'</small></span>'+(ust.length?'<em>'+ust.length+'</em>':"")+'</button>'}
  function govde(){const{ust,alt}=ayir();let H="";
    if(SOZ)H+='<details class="bkO"><summary>🌅 '+E(String(SOZ.b||"Sabah özeti").replace(/^🌅\s*/,""))+'</summary><div>'+E(SOZ.m||"").replace(/\n/g,"<br>")+'</div></details>';
    H+=window.IPT?IPT.sonHtml():"";
    if(!ust.length)H+='<div class="bkBos">✓ Şu an sizden beklenen bir şey yok</div>';
    SIRA.forEach(t=>{const L=ust.filter(x=>x.t===t);if(!L.length)return;const G=t==="gec"&&!hepsi?L.slice(0,ILKN):L;
      H+='<h4 class="bkH">'+T[t][0]+" "+T[t][1]+' <em>'+L.length+'</em>'+(t==="tes"&&L.filter(x=>!/geri gelmiş/.test(x.n2||"")).length>1?'<button type="button" class="btn b3 sm" data-bk="teshep">✅ Hepsini onayla</button>':"")+'</h4>'+G.map(x=>satir(x)).join("")+(G.length<L.length?'<button type="button" class="btn b6" data-bk="hep">＋ '+(L.length-G.length)+' iş daha göster</button>':"")});
    if(alt.length)H+='<details class="bkO"'+(ust.length?"":" open")+'><summary>👤 İlgilenilenler ve ertelenenler ('+alt.length+')</summary>'+alt.map(x=>satir(x,1)).join("")+'</details>';
    const K=KAR.filter(x=>Date.now()-(+x.z||0)<3*GUN).slice(0,15);
    H+='<details class="bkO" data-son="1" open><summary>🕘 Son cevaplananlar</summary>'+(K.length?K.map(x=>'<div class="bkR"><span>'+((T[x.t]||["•"])[0])+'</span><div><b>'+E(x.uid===kim?"Siz":ilk(x.k))+'</b> '+E(x.ne)+(x.no?" · <b>"+E(x.no)+"</b>":"")+(x.oz?'<small>'+E(x.oz)+'</small>':"")+'</div><small>'+E(saat(x.z))+'</small></div>').join(""):'<div class="mut" style="padding:8px 0">Son 3 günde cevaplanan yok.</div>')+'</details>';
    if(YSAY()>1)H+='<button type="button" class="btn b6" data-bk="bol">👥 Kim neye baksın?</button>'+(ayar?'<div class="bkA"><p>Seçtiğiniz konular o yöneticinin listesinde durur, diğerlerinde aşağıya iner. '+Math.round(BEKLE/SA)+' saat cevap gelmezse herkese çıkar. Bildirimler yine hepinize gelir.</p>'+SIRA.map(t=>'<label><span>'+T[t][0]+" "+T[t][1]+'</span><select data-bol="'+t+'"><option value="">Herkes</option>'+Object.keys(YON()).map(u=>'<option value="'+E(u)+'"'+(BOL[t]===u?" selected":"")+'>'+E(ilk(YAD(u)))+'</option>').join("")+'</select></label>').join("")+'</div>':"");
    return H}
  function ciz(){if(!kim){const e=$("bkM");if(e)e.remove();return}
    let h="";try{h=serit()}catch(x){return}
    const mw=document.querySelector("#vMenu .menuWrap");if(mw){let e=$("bkM");if(!e){e=document.createElement("div");e.id="bkM";mw.insertBefore(e,mw.querySelector(".menuBtn")||mw.firstChild)}if(e._h!==h){e._h=h;e.innerHTML=h}}
    const p=$("pnBek");if(p&&p._h!==h){p._h=h;p.innerHTML=h}
    const d=$("dBek");if(d&&d.open){const b=$("bkG"),g=govde();if(b._h!==g&&!(document.activeElement&&document.activeElement.tagName==="SELECT"&&b.contains(document.activeElement))){const ac=[...b.querySelectorAll("details")].map(x=>[x.querySelector("summary").textContent.slice(0,6),x.open]);b._h=g;b.innerHTML=g;b.querySelectorAll("details").forEach(x=>{const o=ac.find(y=>y[0]===x.querySelector("summary").textContent.slice(0,6));if(o)x.open=o[1]})}}}
  function ac(){if(!kim)return;let d=$("dBek");if(!d){d=document.createElement("dialog");d.id="dBek";document.body.appendChild(d);d.innerHTML='<div class="vpBas"><div><h3>📋 Sizden beklenenler</h3><small>Tek dokunuşla cevaplayın. Biri cevaplayınca diğer yöneticilerde de kalkar.</small></div><button type="button" class="ynX" data-bk="x" aria-label="Kapat">✕</button></div><div id="bkG"></div>';d.addEventListener("change",bolKaydet);d.addEventListener("click",ev=>{if(ev.target===d)d.close()})}
    hepsi=false;ayar=false;if(!d.open)d.showModal();$("bkG")._h="";ciz();d.scrollTop=0;if(window.panoTaze)panoTaze();sabah()}
  async function sabah(){try{const s=(await db.ref("bildirim/yon").orderByChild("z").limitToLast(30).once("value")).val()||{},k=Object.keys(s).filter(x=>/^sabah-/.test(x)).sort((a,b)=>(+s[b].z||0)-(+s[a].z||0))[0];SOZ=k&&Date.now()-(+s[k].z||0)<20*SA?s[k]:null;ciz()}catch(x){}}

  /* ====================== CEVAPLAR ====================== */
  const bakYaz=(key,c,sure)=>yazG(db.ref("yonBak/"+key).set({uid:user.uid,k:ad().slice(0,100),z:TS(),c:c.slice(0,80),er:Date.now()+sure}));
  function yaz(t,ne,no,oz){if(!isAdmin()||!T[t])return;try{const o={t,ne:String(ne).slice(0,80),uid:user.uid,k:ad().slice(0,100),z:TS()};if(no)o.no=String(no).slice(0,30);if(oz)o.oz=String(oz).slice(0,140);db.ref("yonKarar").push().set(o).catch(()=>{});
      /* eskileri azar azar sil (veritabanı şişmesin) */
      db.ref("yonKarar").orderByChild("z").limitToFirst(4).once("value").then(s=>{const v=s.val()||{},up={};Object.keys(v).forEach(k=>{if(Date.now()-(+v[k].z||0)>31*GUN)up["yonKarar/"+k]=null});Object.keys(BAK).forEach(k=>{if(Date.now()-(+BAK[k].er||0)>7*GUN)up["yonBak/"+k]=null});if(Object.keys(up).length)return db.ref().update(up)}).catch(()=>{})}catch(x){}}
  const kimdi=(t,no)=>{const x=KAR.find(y=>y.t===t&&y.no===no&&y.uid!==kim&&Date.now()-(+y.z||0)<GUN);return x?ilk(x.k)+" az önce "+x.ne+".":""};
  async function tesOnay(id,sus){const s=await db.ref("urunler/"+id).once("value"),v=s.val();if(!v||v.durum!=="sevk_edildi")throw new Error(kimdi("tes",(TES[id]||{}).isEmriNo||"")||"Bu teslim az önce başka biri tarafından işlendi.");let u=Object.assign({id},v);
    if(u.geri&&!u.geri.tam){if(sus)return false;if(!await sor({v:sorResim("",[["🚚",u.musteri||"-",fmt(u.kg)+" kg","ok"],["↩️",fmt(u.geri.kg)+" kg geri gelmiş","Hazır ürünler'e alınır","du"]]),a:"Teslim edilen kısım onaylansın mı?"}))return false;await geriDepoya(u);u=Object.assign({id},(await db.ref("urunler/"+id).once("value")).val())}
    await dosyayaTasi(u);if(!sus)geriCubuk("✅ "+(u.musteri||"-")+" teslimi onaylandı",async()=>{const d=(await db.ref("dosyalar/"+id).once("value")).val();if(!d)throw new Error("Kayıt bulunamadı, geri alınamadı.");await dosyaGeri(Object.assign({id},d));yaz("tes","onayını geri aldı",u.isEmriNo,u.musteri)});return true}
  async function sipHaz(x){$("dBek").close();menuOk=true;modSec("stok");show("vApp");window.scrollTo(0,0);for(let i=0;i<50&&!(sKalem.length&&sTed.length);i++)await new Promise(r=>setTimeout(r,200));
    if(!sTed.length){toast("Önce tedarikçiyi ekleyin.");return sTabSet("ted")}
    const L=tasAday().filter(a=>a.min>0&&!a.bek&&(a.k.tedarikci||"").trim()===x.ted).map(a=>({kalemId:a.k.id,ad:a.k.ad||"",ebat:a.k.ebat||"",birim:a.u,miktar:a.sug}));if(!L.length)return toast("Bu tedarikçide azalan kalem kalmamış.");
    const f=x.ted.toLocaleLowerCase("tr"),t=f&&sTed.find(y=>(y.firma||"").trim().toLocaleLowerCase("tr")===f);oAc(null,t?t.id:"",L);toast(t?"📝 Form hazır: miktarları kontrol edip kaydedin":"📝 Kalemler hazır: tedarikçiyi seçin")}
  async function yap(a,x,b){const e=x&&(x.is||x.t==="gec")?isl().find(y=>y.id===(x.is||x.id)):null,oz=x?x.a||x.b:"";
    if(a==="is"){$("dBek").close();return void qrIsle(x.no,1)}
    if(a==="tes")return void await tesOnay(x.id);
    if(a==="irs"){const f=safeImg((TES[x.id]||{}).irsaliye);if(f&&window.fvAc)fvAc(f);return}
    if(a==="tesg"){$("dBek").close();return void bilGit({git:"sev:sevk_edildi"})}
    if(a==="msj"){return void mesajGoster({git:"msj",r:x.id})}
    if(a==="arzg")return void await arizaGider(x.id,b);
    if(a==="arcy")return void await ADF.duz(x.id.slice(2));
    if(a==="arcg"){await yazG(db.ref("arizaKayit/"+x.id.slice(2)+"/yz").remove());return toast("✓ Listeden kalktı")}
    if(a==="arzb"){await mesajHizli(x.id,"👍 Gördüm, ilgileniyorum.");await bakYaz(x.key,"İlgileniyorum",8*SA);yaz("arz","arızayla ilgileniyor","",x.b);return toast("✓ "+ilk(x.kim)+"’e «ilgileniyorum» yazıldı")}
    if(a==="urs")return void US.goster(x.id);
    if(a==="ursc"){const v=(await db.ref("urunSorun/"+x.id).once("value")).val();if(!v)throw new Error("Kayıt bulunamadı.");await US.coz(x.id,v);return void(window.panoTaze&&panoTaze())}
    if(a==="ursd"||a==="ursx"){const m=a==="ursd"?"▶ Devam edin.":"🛑 İşi durdurun, bekleyin.";await mesajHizli(x.id,m);await bakYaz(x.key,m.replace(/\.$/,""),GUN);yaz("urs",a==="ursd"?"«devam edin» dedi":"«durdurun» dedi",x.no,oz);return toast("✓ "+ilk(x.kim)+"’e bildirildi: "+m)}
    if(a==="onc"){if(!e)throw new Error("Bu iş az önce ilerledi.");await ONC.hizli(e);await bakYaz(x.key,"Önce bu yapılsın",2*GUN);return geriCubuk("🔴 "+x.no+" listenin üstüne alındı",async()=>{await ONC.kaldir(e);await db.ref("yonBak/"+x.key).remove();if(window.panoTaze)panoTaze()})}
    if(a==="sor"){if(!e)throw new Error("Bu iş az önce ilerledi.");const n=await mesajBolum(e.asama,{b:e.no+" ne durumda?",m:(e.no+" ne durumda?\n"+isOz(e)+"\nNeden beklediğini kısaca yazar mısınız?").slice(0,600),git:"is",r:String(e.no)});await bakYaz(x.key,bolumAd(e.asama)+" bölümüne sordu",GUN);yaz("gec","bölüme sordu",x.no,oz);return toast("✓ "+bolumAd(e.asama)+" bölümünden "+n+" kişiye soruldu; cevap ✉️ Mesajlar’a gelir")}
    if(a==="ert3"||a==="ert7"){const g=a==="ert3"?3:7;await bakYaz(x.key,g+" gün sonra yeniden sorulsun",g*GUN);yaz(x.t,g+" gün erteledi",x.no,x.t==="stk"?x.b:oz);return geriCubuk("😴 "+(x.no||x.b)+" "+g+" gün sonra yeniden çıkar",()=>db.ref("yonBak/"+x.key).remove())}
    if(a==="ben"){await bakYaz(x.key,"Ben bakıyorum",GUN);yaz(x.t,"«ben bakıyorum» dedi",x.no,x.no?oz:x.b);return toast("✓ Diğer yöneticiler sizin baktığınızı görecek")}
    if(a==="geri")return void await yazG(db.ref("yonBak/"+x.key).remove());
    if(a==="form")return void await sipHaz(x)}
  async function bolKaydet(ev){const s=ev.target.closest("[data-bol]");if(!s)return;const v=s.value||null;s.blur();try{await yazG(db.ref("ayarlar/isBolumu/"+s.dataset.bol).set(v));toast("✓ "+T[s.dataset.bol][1]+": "+(v?ilk(YAD(v))+" bakacak":"herkes bakar"))}catch(x){toast("⚠️ "+errText(x));$("bkG")._h="";ciz()}}
  document.addEventListener("click",async ev=>{const t=ev.target.closest&&ev.target.closest("[data-bkac],[data-bk]");if(!t)return;ev.preventDefault();ev.stopPropagation();if(t.dataset.bkac){const p=$("dPano");if(p&&p.open)p.close();return ac()}
    const a=t.dataset.bk;if(a==="x")return $("dBek").close();if(a==="hep"){hepsi=true;return ciz()}if(a==="bol"){ayar=!ayar;ciz();const k=document.querySelector("#dBek .bkA");if(k)k.scrollIntoView({block:"nearest"});return}
    if(mesgul)return;mesgul=true;t.disabled=true;
    try{if(a==="teshep"){const L=ayir().ust.filter(x=>x.t==="tes"&&!/geri gelmiş/.test(x.n2||""));if(await sor({v:sorResim("",[["✅",L.length+" teslim",fmt(L.reduce((s,x)=>s+(+(TES[x.id]||{}).kg||0),0))+" kg","ok"],["📁","Dosyalar'a taşınır","","ok"]]),a:"Hepsi onaylansın mı?"})){let n=0;for(const x of L)if(await tesOnay(x.id,1).catch(()=>false))n++;toast("✓ "+n+" teslim onaylandı")}}
      else{const S=ayir(),x=S.ust.concat(S.alt).find(y=>y.key===t.dataset.k);if(!x)toast(kimdi((t.dataset.k||"").slice(0,3),"")||"Bu iş az önce cevaplandı.");else await yap(a,x,t)}}
    catch(x){toast("⚠️ "+errText(x))}finally{mesgul=false;t.disabled=false;ciz()}},true);

  /* ====================== CANLI DİNLEME ====================== */
  function dinle(){const u=typeof user!=="undefined"&&user&&typeof rec!=="undefined"&&rec&&rec.onay===true&&isAdmin()?user.uid:null;if(u===kim)return u?ciz():undefined;R.forEach(r=>r.off());R=[];kim=u;YAZ={};defter=0;TES={};BAK={};KAR=[];BOL={};SOZ=null;SIP=null;sipZ=0;const d=$("dBek");if(d&&d.open)d.close();ciz();if(!u)return;
    const on=(r,f)=>{R.push(r);r.on("value",s=>{f(s.val()||{});ciz()},()=>{})};
    on(db.ref("urunler").orderByChild("durum").equalTo("sevk_edildi"),v=>TES=v);on(db.ref("yonBak"),v=>BAK=v);on(db.ref("arizaKayit").orderByChild("yz").equalTo(true),v=>YAZ=v);on(db.ref("ayarlar/isBolumu"),v=>BOL=v);
    on(db.ref("yonKarar").orderByChild("z").limitToLast(25),v=>KAR=Object.values(v).sort((a,b)=>(+b.z||0)-(+a.z||0)))}
  (window.menuIs=window.menuIs||[]).push(dinle);setInterval(dinle,3000);
  window.BKL={ac,ciz,yaz,kimdi,say:()=>kim?ayir().ust.length:0,_:()=>ayir()};
})();
