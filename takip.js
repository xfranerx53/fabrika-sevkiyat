/* takip.js — 👷 KİM NE ZAMAN BAŞLADI (v286, sahibin isteği 29.12.2026: «kim işe ne zaman başladı görebileyim… takip gerektiren ne varsa ayarla, karmaşık olmasın»)
   Yalnız yönetici görür. Çalışan fazladan HİÇBİR ŞEY yapmaz; ekran var olan kayıtlardan kurulur.
   Girişler: Üretim › «👷 Kim ne zaman başladı» · Yönetici Paneli › Özet'teki kart · 🏭 Makineler › Verim › «Saatleri gör». Ana menüye bir şey eklenmedi (sahibin kuralı).
   1) GÜN: vardiya vardiya kişiler: «Vardiyaya geldim» saati, geç kaldıysa kaç dk, şu an hangi iş. Kişiye dokununca o günün dökümü (hangi işe kaçta başladı, kaçta bitirdi, arada ne kadar boş, sorun, vardiya notu, sayım).
      Sevkiyatçıda teslim, talimat, tahsilat; muhasebede iş emri, etiket, depo girişi saatleri.
   2) SON 30 GÜN: kaç gün geldi, kaç gün geç, kaç iş bitirdi / kaç teslim.
   Veri: vardiya/gelis/{YYYY-AA-GG}/{uid} {z, k, p} (gün = vardiyanın BAŞLADIĞI gün, p = vardiya başlangıcı; vardiyagel.js yazar, ilk basış kalır),
   vardiya/geldi (son basış), isEmirleri bas/calis/log (MK.basla/dilim), urunler + dosyalar, sevkTalimat, tahsilatlar, vardiyaTeslim, stokSayim.
   Saat, düğmeye basılan andır; geç basan geç görünür (ekranda yazar). */
(function(){
  const $=i=>document.getElementById(i),E=s=>esc(s==null?"":s),DK=6e4,SA=36e5,GMS=864e5,GEC=15,BOS=45,AS=["ekstruder","baski","kesim"],ROLB={"Ekstruder Operatörü":"Ekstruder","Matbaa Operatörü":"Matbaa","Kesim Operatörü":"Kesim"};
  const GA=["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"],AY=["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
  const pad=n=>String(n).padStart(2,"0"),g0=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d},ekle=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n),key=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate()),sa=z=>{const d=new Date(+z);return pad(d.getHours())+":"+pad(d.getMinutes())};
  const sure=ms=>{const d=Math.max(0,Math.round(ms/DK));return d<60?d+" dk":Math.floor(d/60)+" sa"+(d%60?" "+d%60+" dk":"")},yalin=k=>String(k||"").replace(/\s*\([^)]*\)$/,"").trim(),gunAd=d=>d.getDate()+" "+AY[d.getMonth()]+" "+GA[d.getDay()],topla=(a,f)=>a.reduce((t,x)=>t+(+f(x)||0),0);
  const oku=q=>q.once("value").then(s=>s.val()||{},()=>({})),dizi=o=>Object.keys(o||{}).map(k=>o[k]).filter(x=>x&&typeof x==="object");
  let G=null,sek="gun",V=null,VT=0,VK="",ac_=new Set(),mes=false,OZ=null,OZT=0;

  /* ---------- veri ---------- */
  /* v288: iş listesi yalnız Üretim'e girilince yükleniyordu; ekran menüden ya da panelden açılınca herkese «işaretli işi yok» yazıyordu → liste yüklenene kadar beklenir */
  async function isHazir(){try{if(!iRef)isYukle();const ok=()=>["etiket","ekstruder","baski","kesim","depo"].every(k=>iAkt[k]!==undefined);for(let i=0;i<60&&!ok();i++)await new Promise(r=>setTimeout(r,150))}catch(e){}}
  async function temel(){const[K,gl]=await Promise.all([oku(db.ref("kullanicilar")),oku(db.ref("vardiya/geldi"))]);return{K,gl}}
  async function veri(ilk,son){const a=+ilk-GMS,b=+son+2*GMS;await isHazir();
    const[T,ge,dos,tal,tah,vt,say]=await Promise.all([temel(),oku(db.ref("vardiya/gelis").orderByKey().startAt(key(ekle(ilk,-1))).endAt(key(ekle(son,1)))),oku(db.ref("dosyalar").orderByChild("onayTarihi").startAt(a).endAt(b+7*GMS)),
      oku(db.ref("sevkTalimat").orderByChild("zaman").limitToLast(150)),oku(db.ref("tahsilatlar").orderByChild("zaman").limitToLast(150)),oku(db.ref("vardiyaTeslim").orderByChild("z").startAt(a).endAt(b)),oku(db.ref("stokSayim"))]);
    const ur=typeof urunler!=="undefined"&&Array.isArray(urunler)?urunler:dizi(await oku(db.ref("urunler")));
    return Object.assign(T,{ge,sev:dizi(dos).filter(x=>!x.kaynak).concat(ur.filter(u=>u&&u.durum==="sevk_edildi")),tal:dizi(tal),tah:dizi(tah).concat(dizi(dos).filter(x=>x.kaynak==="tahsilat")),vt:dizi(vt),say:Object.keys(say||{}).map(k=>Object.assign({b:k},say[k]))})}
  const plan=u=>{const T=window.VP&&VP.tum&&VP.tum();return T&&T[u]||null};
  /* D günü başlayan vardiyası {pb,pt,gece,ad} */
  function vard(u,D){const v=plan(u)&&VP.gun(plan(u),D);if(!v)return null;return{pb:+new Date(D.getFullYear(),D.getMonth(),D.getDate(),0,v.b),pt:+new Date(D.getFullYear(),D.getMonth(),D.getDate()+(v.t<=v.b?1:0),0,v.t),gece:v.b>=17*60||v.b<5*60,ad:VP.saatli(v)}}
  function gelis(u,D,w){const k=(V.ge[key(D)]||{})[u];if(k&&+k.z>0)return+k.z;const z=+((V.gl[u]||{}).z)||0;return w&&z>=w.pb-4*SA&&z<w.pt?z:0}

  /* ---------- kişinin a–b arasındaki işleri: [{no, mu, mk, z0, z1|null, son:"bitti"|"ara"|"devir"|"surer"}] ---------- */
  function isler(u,ad,a,b){const L=[],J=typeof isE!=="undefined"?isE:[];J.forEach(e=>AS.forEach(T=>{
      const D=dizi((e.calis||{})[T]).filter(x=>x.uid===u&&+x.z0>0).map(x=>({z0:+x.z0,z1:+x.z1,son:x.n==="d"?"devir":"ara"})),bs=(e.bas||{})[T],l=(e.log||{})[T],lz=l&&+l.zaman||0,ben=l&&yalin(l.kim)===ad;let bb=false;
      if(bs&&bs.uid===u&&+bs.z>0){if(lz>=+bs.z){D.push({z0:+bs.z,z1:lz,son:ben?"bitti":"baska",kim:yalin(l.kim)});bb=ben}else if(window.calisiyorMu&&calisiyorMu(e,T))D.push({z0:+bs.z,z1:null,son:"surer"})}
      D.sort((x,y)=>x.z0-y.z0);const M=[];D.forEach(x=>{const s=M[M.length-1];if(s&&s.z1&&x.z0-s.z1<2*DK){s.z1=x.z1;s.son=x.son;s.kim=x.kim}else M.push(Object.assign({},x))});
      if(ben&&!bb&&lz>=a&&lz<b){const s=M[M.length-1];if(s&&s.z1&&Math.abs(s.z1-lz)<2*DK)s.son="bitti";else M.push({z0:0,z1:lz,son:"bitti",kim:bs&&bs.uid!==u&&+bs.z<=lz?yalin(bs.k):""})}
      const m=window.MK&&MK.isMak?MK.isMak(e,T):"",mk=(MK.mBul&&MK.mBul(m)||{}).ad||"";
      /* başkasının bitirdiği iş yalnız başladığı günde görünür (bitişi onun çalışması değildir) */
      M.forEach(x=>{if((x.z0||x.z1)<b&&(x.son==="baska"?x.z0:x.z1===null?Date.now():x.z1)>=a)L.push(Object.assign(x,{no:e.no,mu:e.musteri||"",mk}))})}));
    return L.sort((x,y)=>(x.z0||x.z1)-(y.z0||y.z1))}

  /* ---------- bir kişinin günü ---------- */
  function operator(u,k,D,w){const ad=yalin(k.ad),n=Date.now(),a=w.pb-4*SA,b=w.pt+4*SA,I=isler(u,ad,a,b),z=gelis(u,D,w),S=I.filter(x=>x.son==="surer"),Bt=I.filter(x=>x.son==="bitti"),ilk=z||(I.find(x=>x.z0)||{}).z0||0,surer=n<w.pt,basladi=n>=w.pb,gc=z?Math.round((z-w.pb)/DK):0,o=[];
    if(z)o.push({t:z,i:"🙋",m:"Vardiyaya geldi"+(gc>GEC?" · "+sure(gc*DK)+" geç":"")});let uc=z||0;
    I.forEach(x=>{const t=x.z0||x.z1;if(x.z0){if(uc&&x.z0-uc>=BOS*DK)o.push({t:uc,i:"⏸",m:sure(x.z0-uc)+" işaretli iş yok",s:1});o.push({t,i:"▶",m:x.no+" · "+x.mu+(x.mk?" · "+x.mk:""),e:x.son==="baska"?"başladı · "+sa(x.z1)+" "+(x.kim||"arkadaşı")+" bitirdi":x.z1?sa(x.z0)+" – "+sa(x.z1)+" · "+sure(x.z1-x.z0)+" · "+{bitti:"✓ bitirdi",ara:"⏸ ara verdi",devir:"arkadaşına geçti"}[x.son]:"başladı, sürüyor · "+sure(n-x.z0),y:x.son==="bitti"||x.son==="surer"})}else o.push({t,i:"✓",m:x.no+" · "+x.mu+" bitirdi",e:x.kim?x.kim+" başlatmıştı":"«Başladım» denmemiş",y:1});uc=Math.max(uc,x.son==="baska"?Math.min(x.z1,w.pt):x.z1||n)});
    if(uc&&surer&&basladi&&!S.length&&n-uc>=BOS*DK)o.push({t:uc,i:"⏸",m:"Şu ana kadar "+sure(n-uc)+" işaretli iş yok",s:1});
    ortak(u,ad,a,b,o);
    let m,r="b";const mk=[...new Set(S.map(x=>x.mk).filter(Boolean))];
    if(S.length&&n>=w.pt+SA){m="⚠️ "+S.map(x=>x.no).join(", ")+" hâlâ çalışıyor görünüyor; «Bitti» ya da «Beklet» denmemiş";r="s"}
    else if(S.length){m="▶ "+S.map(x=>x.no).join(", ")+(mk.length===1?" · "+mk[0]:mk.length?" · "+mk.length+" makinede":"")+" · "+sa(S[S.length-1].z0)+" başladı";r="y"}
      else if(!basladi&&!ilk){m="Vardiya başlangıcı "+sa(w.pb)}
      else if(!ilk&&!I.length){m=n<w.pb+20*DK?"Henüz basmadı":"«Vardiyaya geldim» demedi, iş başlatmadı";r=n<w.pb+20*DK?"b":"k"}
      else if(surer){m="Şu an işaretli işi yok"+(Bt.length?" · "+Bt.length+" iş bitirdi":"");r="s"}else m=Bt.length?Bt.length+" iş bitirdi":I.length?I.length+" işte çalıştı":"İş işaretlememiş";
    if(S.length&&Bt.length)m+=" · "+Bt.length+" iş bitirdi";
    return{u,ad:k.ad,bol:ROLB[k.rol],z,ilk,gc:z&&gc>GEC?gc:0,m,r,o,yok:r==="k",surer:S.length}}
  function ortak(u,ad,a,b,o){const ic=z=>+z>=a&&+z<b;
    V.vt.forEach(x=>{if(x.uid===u&&ic(x.z))o.push({t:+x.z,i:"🔁",m:"Vardiya notu yazdı"+(x.isNo?" · "+x.isNo:"")})});V.say.forEach(x=>{if(x.uid===u&&ic(x.z))o.push({t:+x.z,i:"📋",m:"Stok sayımı yaptı"+(+x.n?" · "+x.n+" kalem":"")})})}
  /* v288: ofis çalışanının gününü bütün işlemlerinden okur (etiket şablonu, sipariş, stok, talimat, granül… iş emri/etiket/depo dışında kalan iş görünmüyor, «kaydı yok» yazıyordu) */
  let ISG={};async function islemYukle(D){const k=key(D),n=Date.now();if(!window.islemGun||ISG[k]&&n-ISG[k].t<(+D===+g0(n)?6e4:36e5))return;ISG[k]={t:n,L:(ISG[k]||{}).L||[]};try{ISG[k].L=await islemGun(+D,+ekle(D,1))}catch(e){}}
  function digeri(u,k,D){const ad=yalin(k.ad),a=+D,b=+ekle(D,1),ic=z=>+z>=a&&+z<b,o=[],s=[],sy=(n,t)=>{if(n)s.push(n+" "+t)};
    if(k.rol==="Sevkiyat Sorumlusu"){const T=V.sev.filter(x=>ic(x.irsaliyeTarihi)&&yalin(x.irsaliyeCeken||x.teslimEden)===ad);T.forEach(x=>o.push({t:+x.irsaliyeTarihi,i:"🚚",m:"Teslim etti: "+(x.musteri||"-"),e:(x.kg?fmt(x.kg)+" kg":"")+(x.isEmriNo?" · "+x.isEmriNo:""),y:1}));sy(T.length,"teslim"+(T.length?" ("+fmt(Math.round(topla(T,x=>x.kg)))+" kg)":""));
      const L=V.tal.filter(x=>x.yapanUid===u&&ic(x.yapilmaZaman));L.forEach(x=>o.push({t:+x.yapilmaZaman,i:"📋",m:"Talimatı yaptı: "+String(x.metin||x.adresAd||"").slice(0,70),y:1}));sy(L.length,"talimat");
      const H=V.tah.filter(x=>x.alanUid===u&&ic(x.alinmaZaman));H.forEach(x=>o.push({t:+x.alinmaZaman,i:"💰",m:"Tahsilat aldı: "+(x.cari||"-"),y:1}));sy(H.length,"tahsilat")}
    else{const J=typeof isE!=="undefined"?isE:[],Y=J.filter(e=>ic(e.eklenmeTarihi)&&yalin(e.ekleyen)===ad),lg=t=>J.filter(e=>{const l=(e.log||{})[t];return l&&ic(l.zaman)&&yalin(l.kim)===ad}),Et=lg("etiket").filter(e=>!e.etiketsiz),Dp=lg("depo"),yz=(L,i,m,z)=>L.forEach(e=>o.push({t:+z(e),i,m:m+": "+e.no+" · "+(e.musteri||"-"),y:1}));
      yz(Y,"📋","İş emri açtı",e=>e.eklenmeTarihi);yz(Et,"🏷️","Etiketi bitirdi",e=>e.log.etiket.zaman);yz(Dp,"📦","Depo girişi yaptı",e=>e.log.depo.zaman);sy(Y.length,"iş emri");sy(Et.length,"etiket");sy(Dp.length,"depo girişi");
      const HL=((ISG[key(D)]||{}).L||[]).filter(x=>x.u===u);if(HL.length){o.length=0;HL.forEach(x=>o.push({t:x.z,i:"•",m:x.m,y:1}));sy(HL.length,"işlem")}}
    if(k.rol==="Sevkiyat Sorumlusu"||!((ISG[key(D)]||{}).L||[]).some(x=>x.u===u))ortak(u,ad,a,b,o);o.sort((x,y)=>x.t-y.t);if(!s.length&&o.length)s.push(o.length+" işlem");
    return{u,ad:k.ad,bol:"",z:0,ilk:o.length?o[0].t:0,m:s.length?s.join(" · ")+(o.length>1?" · son "+sa(o[o.length-1].t):""):"Bu gün kaydı yok",r:s.length?"y":"b",o}}

  /* ---------- gün ekranı ---------- */
  const calisan=()=>Object.keys(V.K).filter(u=>{const k=V.K[u];return k&&k.onay===true&&k.yonetici!==true&&k.kullanici!=="magajan"&&k.kullanici!=="deneme"});
  function bolum(D,gece){const L=[];calisan().forEach(u=>{const k=V.K[u];if(!ROLB[k.rol])return;const w=vard(u,D);if(w&&w.gece===gece)L.push(operator(u,k,D,w))});const s=["Ekstruder","Matbaa","Kesim"];return L.sort((a,b)=>s.indexOf(a.bol)-s.indexOf(b.bol)||(a.ilk||9e15)-(b.ilk||9e15))}
  const simdiki=()=>{const n=Date.now(),B=g0(n);return{n,B,sa:(n-B)/SA}};
  /* bugün bakılırken akşam 17:00'ye kadar «dün gece», sonra «bu gece» gösterilir; geçmiş günde o günün gündüzü ve gecesi */
  function bolumler(){const S=simdiki(),bug=+G===+S.B,dun=ekle(G,-1),ert=ekle(G,1);
    const gnd={ad:"☀️ Gündüz",L:()=>bolum(G,false)},gc=D=>({ad:"🌙 Gece · "+D.getDate()+" → "+ekle(D,1).getDate()+" "+AY[ekle(D,1).getMonth()],L:()=>bolum(D,true)});
    if(!bug)return[gnd,gc(G)];if(S.sa<8)return[Object.assign(gc(dun),{ad:"🌙 Bu gece (sürüyor)"})];if(S.sa<17)return[gnd,Object.assign(gc(dun),{ad:"🌙 Dün gece"})];return S.sa<19.5?[gnd,Object.assign(gc(G),{ad:"🌙 Bu gece"})]:[Object.assign(gc(G),{ad:"🌙 Bu gece"}),gnd]}
  function satir(x,D){const a=ac_.has(x.u+key(D)),st=x.z||x.ilk;
    return'<div class="tkK"><button type="button" class="tkR" data-tka="'+E(x.u)+key(D)+'" aria-expanded="'+a+'"><i class="tkN '+x.r+'"></i><span class="tkO"><b>'+E(x.ad)+'</b>'+(x.bol?' <small>'+E(x.bol)+'</small>':'')+'<em>'+E(x.m)+'</em></span><span class="tkS">'+(st?'<b>'+sa(st)+'</b><small'+(x.gc?' class="g"':'')+'>'+(x.gc?sure(x.gc*DK)+' geç':x.z?'geldi':'ilk işlem')+'</small>':'<b>—</b>')+'</span></button>'+
      (a?'<div class="tkD">'+(x.o.length?x.o.map(o=>'<div class="'+(o.s?"s":"")+'"><time>'+sa(o.t)+'</time><i>'+o.i+'</i><span>'+E(o.m)+(o.e?'<small'+(o.y?' class="y"':'')+'>'+E(o.e)+'</small>':'')+'</span></div>').join(""):'<p>Bu gün için kayıt yok.</p>')+'<button type="button" class="btn b6 sm" data-tkg="'+E(x.u)+'" style="width:auto;margin:8px 0 0">🕘 Programdaki bütün işlemleri</button></div>':'')+'</div>'}
  function baslik(ad,L){const g=L.filter(x=>x.z).length,yk=L.filter(x=>x.yok),gc=L.filter(x=>x.gc).length;return'<h3>'+E(ad)+(L.length?'<small>'+[g+" / "+L.length+" geldi dedi",gc?gc+" geç":"",yk.length?"demeyen: "+yk.map(x=>String(x.ad).split(/\s+/)[0]).join(", "):""].filter(Boolean).map(E).join(" · ")+'</small>':'')+'</h3>'}
  function gunCiz(){let h="";bolumler().forEach(b=>{const L=b.L();if(!L.length)return;const D=/Dün gece|sürüyor/.test(b.ad)?ekle(G,-1):G;h+=baslik(b.ad,L)+L.map(x=>satir(x,D)).join("")});
    const S=[],O=[];calisan().forEach(u=>{const k=V.K[u];if(k.rol==="Sevkiyat Sorumlusu")S.push(digeri(u,k,G));else if(!ROLB[k.rol])O.push(digeri(u,k,G))});
    if(S.length)h+="<h3>🚚 Sevkiyat</h3>"+S.map(x=>satir(x,G)).join("");if(O.length)h+="<h3>🧾 Muhasebe ve ofis</h3>"+O.map(x=>satir(x,G)).join("");
    return h||'<p class="mut">Bu gün için kayıt yok.</p>'}

  /* ---------- son 30 gün ---------- */
  function ayCiz(){const S=simdiki(),bas=ekle(S.B,-29),ilkG=Object.keys(V.ge).sort()[0]||key(S.B),J=typeof isE!=="undefined"?isE:[],U=[],s=["Ekstruder","Matbaa","Kesim"];
    calisan().forEach(u=>{const k=V.K[u],ad=yalin(k.ad);
      if(ROLB[k.rol]){let gn=0,gc=0,gt=0,yk=0;for(let D=new Date(Math.max(+bas,+new Date(ilkG+"T00:00:00")));+D<=S.n;D=ekle(D,1)){const w=vard(u,D),z=gelis(u,D,w),kz=(V.ge[key(D)]||{})[u];if(z){gn++;const p=kz&&+kz.p||w&&w.pb,g=p?Math.round((z-p)/DK):0;if(g>GEC){gc++;gt+=g}}else if(w&&S.n>w.pb+SA&&!isler(u,ad,w.pb-4*SA,w.pt+4*SA).length)yk++}
        const bt=J.reduce((t,e)=>t+AS.filter(T=>{const l=(e.log||{})[T];return l&&+l.zaman>=+bas&&yalin(l.kim)===ad}).length,0);
        U.push({s:s.indexOf(ROLB[k.rol]),ad:k.ad,b:ROLB[k.rol],y:[gn+" gün geldi dedi",gc?"<u>"+gc+" gün geç</u> (ort. "+sure(gt/gc*DK)+")":"",yk?"<u>"+yk+" gün kaydı yok</u>":"",bt+" iş bitirdi"]})}
      else if(k.rol==="Sevkiyat Sorumlusu"){const T=V.sev.filter(x=>+x.irsaliyeTarihi>=+bas&&yalin(x.irsaliyeCeken||x.teslimEden)===ad);U.push({s:5,ad:k.ad,b:"Sevkiyat",y:[T.length+" teslim",T.length?fmt(Math.round(topla(T,x=>x.kg)))+" kg":"",V.tal.filter(x=>x.yapanUid===u&&+x.yapilmaZaman>=+bas).length+" talimat"]})}
      else{const Y=J.filter(e=>+e.eklenmeTarihi>=+bas&&yalin(e.ekleyen)===ad).length,Dp=J.filter(e=>{const l=(e.log||{}).depo;return l&&+l.zaman>=+bas&&yalin(l.kim)===ad}).length;U.push({s:6,ad:k.ad,b:"Muhasebe",y:[Y+" iş emri",Dp+" depo girişi"]})}});
    const g1=new Date(ilkG+"T00:00:00");return'<div class="tkA">'+U.sort((a,b)=>a.s-b.s||String(a.ad).localeCompare(b.ad,"tr")).map(x=>'<div><b>'+E(x.ad)+'</b> <small>'+E(x.b)+'</small><span>'+x.y.filter(Boolean).join(" · ")+'</span></div>').join("")+'</div>'+(+g1>+bas?'<p class="mut">Geliş saatleri '+g1.getDate()+" "+AY[g1.getMonth()]+' tarihinden beri tutuluyor.</p>':"")}

  /* ---------- pencere ---------- */
  function dlg(){let d=$("dTkp");if(d)return d;d=document.createElement("dialog");d.id="dTkp";d.innerHTML='<div class="tkH"><b>👷 Kim ne zaman başladı</b><button type="button" data-tkx aria-label="Kapat">✕</button></div><div class="tkT" id="tkT"></div><div id="tkB"></div>';document.body.appendChild(d);
    d.addEventListener("click",ev=>{const q=s=>ev.target.closest(s);let b;if(q("[data-tkx]")){d.close();return}
      if(b=q("[data-tks]")){sek=b.dataset.tks;ciz(true);return}if(b=q("[data-tkn]")){const y=ekle(G,+b.dataset.tkn);if(+y<=+g0(Date.now())){G=y;ac_.clear();ciz(true)}return}
      if(b=q("[data-tka]")){const k=b.dataset.tka;ac_.has(k)?ac_.delete(k):ac_.add(k);yaz();return}
      if(b=q("[data-tkg]")){d.close();if(window.yonAc)yonAc("gec",b.dataset.tkg)}});return d}
  function ust(){const bug=+G===+g0(Date.now());$("tkT").innerHTML='<div class="tkSk"><button type="button" data-tks="gun" class="'+(sek==="gun"?"on":"")+'">Gün gün</button><button type="button" data-tks="ay" class="'+(sek==="ay"?"on":"")+'">Son 30 gün</button></div>'+(sek==="gun"?'<div class="tkG"><button type="button" data-tkn="-1" aria-label="Önceki gün">◀</button><b>'+(bug?"Bugün · ":"")+E(gunAd(G))+'</b><button type="button" data-tkn="1" aria-label="Sonraki gün"'+(bug?" disabled":"")+'>▶</button></div>':"")}
  function yaz(){const B=$("tkB"),y=B.scrollTop,d=$("dTkp");ust();if(!V)return;B.innerHTML=(sek==="gun"?gunCiz():ayCiz())+'<p class="mut tkNt">Saatler çalışanın düğmeye bastığı andır; geç basan geç görünür. '+GEC+' dakikaya kadar gecikme yazılmaz.</p>';if(d.open)B.scrollTop=y}
  async function ciz(yeni){if(!$("dTkp"))return;const k=sek+(sek==="gun"?key(G):"");ust();if(!yeni&&V&&VK===k&&Date.now()-VT<6e4)return yaz();if(VK!==k){V=null;$("tkB").innerHTML='<p class="mut">Yükleniyor…</p>'}if(mes===k)return;mes=k;
    try{const S=g0(Date.now()),v=(sek==="gun"?await Promise.all([veri(G,G),islemYukle(G)]):[await veri(ekle(S,-29),S)])[0];if(k!==sek+(sek==="gun"?key(G):""))return;V=v;VT=Date.now();VK=k;yaz()}catch(x){$("tkB").innerHTML='<p class="err">Okunamadı: '+E(errText(x))+'</p>'}finally{if(mes===k)mes=false}}
  function ac(){if(!isAdmin())return;const d=dlg();G=g0(Date.now());sek="gun";ac_.clear();V=null;VK="";if(!d.open)d.showModal();ciz(true)}
  setInterval(()=>{const d=$("dTkp");if(d&&d.open&&!document.hidden)ciz()},6e4);

  /* ---------- özet yazısı (Üretim düğmesi, panel kartı): «Gündüz: 3 / 5 geldi dedi · demeyen: …» ---------- */
  async function ozet(){if(!isAdmin()||!window.VP||!VP.tum||!VP.tum()||!VP.hazir())return null;if(OZ&&Date.now()-OZT<12e4)return OZ;let eV;
    try{const[t,ge]=await Promise.all([temel(),oku(db.ref("vardiya/gelis").orderByKey().limitToLast(2)),isHazir()]);eV=V;const n=Date.now(),B=g0(n),A={g:[],y:[],gc:0,ad:"",bas:0};V=Object.assign({ge,vt:[],say:[],sev:[],tal:[],tah:[]},t);
      calisan().forEach(u=>{const k=V.K[u];if(!ROLB[k.rol])return;[ekle(B,-1),B].forEach(D=>{const w=vard(u,D);if(!w||n<w.pb-DK*30||n>=w.pt)return;A.bas=A.bas||w.pb;A.ad=w.gece?"Gece":"Gündüz";const x=operator(u,k,D,w);if(x.z)A.g.push(x);else A.y.push(x);if(x.gc)A.gc++})});
      OZ=A;OZT=n;return A}catch(e){return null}finally{if(eV!==undefined)V=eV}}
  const ozYazi=A=>{if(!A||!(A.g.length+A.y.length))return"Geliş saatleri, kim hangi işte, son 30 gün";const y=Date.now()>A.bas+20*DK?A.y.filter(x=>x.yok):[];return A.ad+": "+A.g.length+" / "+(A.g.length+A.y.length)+" geldi dedi"+(A.gc?" · "+A.gc+" geç":"")+(y.length?" · demeyen: "+y.map(x=>String(x.ad).split(/\s+/)[0]).join(", "):"")};
  function dugme(){const b0=$("uTkp");if(!(typeof user!=="undefined"&&user&&typeof rec!=="undefined"&&rec&&rec.onay===true&&isAdmin())){if(b0)b0.remove();return}
    const w=$("fabBtn"),p=$("uPlan");let b=b0;if(w&&!b){b=document.createElement("button");b.id="uTkp";b.type="button";b.className="btn big";b.innerHTML="👷 Kim ne zaman başladı <small></small>";b.onclick=ac;w.insertBefore(b,p?p.nextSibling:w.firstChild)}
    if(b&&(typeof panel==="undefined"||panel==="uretim"))ozet().then(A=>{const s=b.querySelector("small"),y=ozYazi(A);if(s.textContent!==y)s.textContent=y})}
  /* Yönetici Paneli › Özet kartı (pano.js çizer, burada doldurulur) */
  function panoCiz(){const e=$("pnTkp");if(!e||!isAdmin())return;if(!e.firstChild){e.innerHTML='<button type="button" class="tkPn"><i>👷</i><span><b>Kim ne zaman başladı</b><small></small></span><em>›</em></button>';e.firstChild.onclick=ac}ozet().then(A=>{const s=e.querySelector("small");if(s)s.textContent=ozYazi(A)})}
  window.TKP={ac,panoCiz,ozet,isler,sifirla:()=>{OZ=null;V=null;VK=""}};
  (window.menuIs=window.menuIs||[]).push(dugme);setInterval(dugme,5000);
})();
