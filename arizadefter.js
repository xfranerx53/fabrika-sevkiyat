/* arizadefter.js — (v298) 📖 ARIZA DEFTERİ: ne bozuldu, nasıl çözüldü (sahibin isteği 30.12.2026: «ileride aynı problem yaşandığında yazıp bularak çözmek için»)
   · Arıza (mesaj.js) ve üründe sorun (urunsorun.js) kapatılırken «Ne yapıldı, nasıl çözüldü?» sorulur; sonra da yazılabilir (yz:true → «Sizden beklenenler»de durur).
   · Aynı makine yeniden bozulunca bildiren ve yönetici eski çözümü kendiliğinden görür (ADF.benzer). Makinenin bakımları da buraya düşer (fabrika.js).
   · Yeri: Dosyalar › «🔧 Arıza ve sorun kayıtları» sekmesi; herkes için ✉️ › Arıza bildir › «📖 Eski arızalar ve çözümleri».
   · Otomatik indirme: kapanan kayıtlar günlük yedekte PDF olur (.github/pdf-yedek.mjs) → ofis PC'si ve Google Drive, klasör «Arıza ve sorun kayıtları».
   Veri: arizaKayit/{key} = {t: mak|urun|bakim, mk, mad, as, m: ne oldu, durdu, no, mu, isId, uid, k, z, durum: acik|giderildi, gz, gk, dk: duruş, yap, coz, parca, fn, yz, dz, dk2}
         (key: makine arızasında mesajKutu, üründe sorunda urunSorun anahtarı) · arizaFoto/{key}/{0..2}. Fotoğraf yalnız kayıt açılınca iner.
   Dışa: ADF.sor · ADF.kapanis · ADF.duz · ADF.benzer · ADF.ciz · ADF.ac · ADF.dosya · ADF.foto · ADF.pdf */
(function(){
  const E=s=>esc(s==null?"":s),TS=()=>firebase.database.ServerValue.TIMESTAMP,ilk=s=>String(s||"?").replace(/\s*\([^)]*\)$/,""),ben=()=>String((rec&&rec.ad)||"?").slice(0,100);
  const sure=dk=>{dk=Math.max(0,Math.round(+dk||0));return dk>=1440?Math.floor(dk/1440)+" gün "+Math.floor(dk%1440/60)+" sa":dk>=60?Math.floor(dk/60)+" sa "+(dk%60)+" dk":dk+" dk"};
  const TUR={mak:["🔧","Makine arızası"],urun:["📦","Üründe sorun"],bakim:["🛠","Bakım"]};
  const YAP={mak:[["🔩","Parça değişti"],["🧽","Temizlendi"],["🎚️","Ayar yapıldı"],["🔧","Tamir edildi"],["🛢️","Yağlandı"],["⚡","Elektrik onarıldı"],["👨‍🔧","Dışarıdan usta geldi"],["🔄","Kapatıp açıldı"],["📦","Malzeme geldi"]],
    urun:[["🎚️","Ayar yapıldı"],["🔧","Makine düzeltildi"],["🔁","Yeniden üretildi"],["🗑️","Hatalı kısım ayrıldı"],["🎨","Renk / boya düzeltildi"],["🧵","Önceki bölüm düzeltti"],["👍","Müşteri kabul etti"],["🔄","Kapatıp açıldı"],["❓","Diğer"]]};
  /* arama: büyük/küçük harf, ı/i, ş/s farkı aranmaz */
  const duz=s=>String(s==null?"":s).toLocaleLowerCase("tr").replace(/ı/g,"i").replace(/ş/g,"s").replace(/ğ/g,"g").replace(/ç/g,"c").replace(/ö/g,"o").replace(/ü/g,"u").replace(/â/g,"a").replace(/[^a-z0-9]+/g," ").trim();
  const BOS=new Set("ve ile bir bu da de icin var yok oldu olmuyor makine makinede ariza arizasi sorun sorunu calisiyor durdu cok gibi".split(" ")),kel=s=>duz(s).split(" ").filter(x=>x.length>2&&!BOS.has(x)).map(x=>x.slice(0,5));
  let D={},hazir=false,son=0,bek=null,lim=400;

  /* ====================== VERİ ====================== */
  function oku(zorla){if(!zorla&&hazir&&Date.now()-son<6e4)return Promise.resolve(D);if(bek)return bek;
    bek=db.ref("arizaKayit").orderByChild("z").limitToLast(lim).once("value").then(s=>{D=s.val()||{};hazir=true;son=Date.now();bek=null;return D},e=>{bek=null;throw e});return bek}
  const dizi=()=>Object.keys(D).map(k=>Object.assign({key:k},D[k])).filter(x=>x.m),zam=x=>+x.gz||+x.z||0;
  const cozum=x=>[x.yap,x.coz,x.parca?"Parça: "+x.parca:""].filter(Boolean).join(" · ");
  /* aynı makinede (ürün sorununda aynı bölüm ve sorunda) çözümü yazılmış eski kayıtlar; yazılana en çok benzeyen üstte */
  function benzerleri(o){const K=kel(o.m),L=dizi().filter(x=>x.key!==o.key&&x.t===(o.t||"mak")&&x.durum==="giderildi"&&cozum(x)&&(x.t==="mak"?x.mk===o.mk:x.as===o.as));
    return L.map(x=>{const q=new Set(kel(x.m+" "+(x.coz||"")));return{x,p:K.filter(y=>q.has(y)).length}}).filter(y=>x_(o)?y.p>0:true).sort((a,b)=>b.p-a.p||zam(b.x)-zam(a.x)).slice(0,o.n||3).map(y=>y.x)}
  const x_=o=>o.t==="urun";
  /* kutuya «daha önce nasıl çözülmüş» yazar; kayıt yoksa kutu boş kalır */
  async function benzer(B,o){if(!B)return;try{await oku()}catch(x){return}if(!B.isConnected)return;const L=benzerleri(o);
    B.innerHTML=L.length?'<div class="adB"><b>💡 Daha önce böyle çözülmüş</b>'+L.map(x=>'<button type="button" data-adk="'+E(x.key)+'"><span>'+E(x.m)+'</span><b>✅ '+E(cozum(x))+'</b><small>'+E(dTam(zam(x)).slice(0,10)+" · "+ilk(x.gk))+'</small></button>').join("")+'</div>':""}

  /* ====================== «NASIL ÇÖZÜLDÜ?» PENCERESİ ======================
     o: {t, mk, mad, m, alt, coz, yap, parca, fn, key, duz:1 (var olan kaydı düzeltme)} → null (vazgeçti) | {sonra:1} | {yap, coz, parca, foto:[…]|null} */
  function sor_(o){return new Promise(ok=>{const t=YAP[o.t]?o.t:"mak",d=document.createElement("dialog");d.id="dArzC";let S=new Set(String(o.yap||"").split(", ").filter(Boolean)),F=null,bit=null;
    const kapa=v=>{bit=v;d.close()};d.addEventListener("close",()=>{d.remove();ok(bit)});document.body.appendChild(d);
    d.innerHTML='<div class="vpBas"><div><h3>'+(o.duz?"📝 Nasıl çözüldü?":"✅ "+(t==="urun"?"Sorun çözüldü":"Arıza giderildi"))+'</h3><small>'+E(o.mad||o.alt||"")+'</small></div><button type="button" class="ynX" data-adu="x" aria-label="Kapat">✕</button></div>'
      +'<div class="adO">'+(o.mk?'<img src="makine/'+E(o.mk)+'.jpg" alt="">':"")+'<div><small>Ne olmuştu?</small><b>'+E(o.m)+'</b></div></div>'
      +'<b class="usH">1) Ne yapıldı? <small>(dokunun, birden çok olabilir)</small></b><div class="usT" id="adY"></div>'
      +'<div id="adPs"><b class="usH">Değişen parça <small>(adı, ölçüsü, kodu)</small></b><input id="adP" maxlength="200" placeholder="Örn. 220V 1500W rezistans" value="'+E(o.parca||"")+'"></div>'
      +'<b class="usH">2) Nasıl çözüldü? <small>(aynı arıza yine olursa bu yazı bulunacak)</small></b><textarea id="adN" rows="3" maxlength="1000" placeholder="Örn. Alt çenenin rezistansı yanmış. Yenisi takıldı, ısı 180 dereceye ayarlandı.">'+E(o.coz||"")+'</textarea>'+(window.sesDugme?sesDugme("adN"):"")
      +'<b class="usH">3) Fotoğraf <small>(isteğe bağlı, en çok 3)</small></b><div class="usF" id="adF"></div><input type="file" id="adC" accept="image/*" capture="environment" class="hide"><input type="file" id="adG" accept="image/*" multiple class="hide">'
      +'<div class="err" id="adE"></div><button type="button" class="btn b3" data-adu="ok" style="margin-top:10px;font-size:17px;padding:14px">'+(o.duz?"💾 Kaydet":"✅ Kaydet ve kapat")+'</button>'
      +(o.duz?"":'<button type="button" class="btn b6" data-adu="sonra">🕘 '+(t==="urun"?"Çözüldü":"Makine çalışıyor")+', bunu sonra yazacağım</button>');
    const cY=()=>{$("adY").innerHTML=YAP[t].map((x,i)=>'<button type="button" data-ady="'+i+'" class="'+(S.has(x[1])?"on":"")+'"><i>'+x[0]+'</i>'+E(x[1])+'</button>').join("");$("adPs").classList.toggle("hide",!S.has("Parça değişti")&&!$("adP").value)};
    const cF=()=>{const n=F?F.length:+o.fn||0;$("adF").innerHTML=(F||[]).map((f,i)=>'<span><img src="'+E(f)+'" alt=""><button type="button" data-adx="'+i+'" aria-label="Fotoğrafı sil">✕</button></span>').join("")+(!F&&n?'<small style="align-self:center">📷 '+n+' fotoğraf kayıtlı; yeni çekerseniz onların yerine geçer.</small>':"")+((F?F.length:0)<3?'<button type="button" data-adu="c">📷<small>Çek</small></button><button type="button" data-adu="g">🖼️<small>Galeriden</small></button>':"")};
    const ekle=async f=>{F=F||[];for(const x of [...f.files].slice(0,3-F.length)){const u=URL.createObjectURL(x),k=await kucult(u,1100);URL.revokeObjectURL(u);if(k&&k.length<390000)F.push(k);else toast("Bu fotoğraf okunamadı, yeniden deneyin.")}f.value="";if(!F.length)F=null;if(d.open)cF()};
    ["adC","adG"].forEach(i=>{$(i).onchange=ev=>ekle(ev.target)});cY();cF();
    d.onclick=ev=>{const b=ev.target.closest("button");if(!b)return;const a=b.dataset.adu;
      if(b.dataset.ady!=null){const x=YAP[t][+b.dataset.ady][1];S.has(x)?S.delete(x):S.add(x);cY();if(x==="Parça değişti"&&S.has(x))$("adP").focus();return}
      if(b.dataset.adx!=null){F.splice(+b.dataset.adx,1);if(!F.length)F=null;return cF()}
      if(a==="x")return kapa(null);if(a==="c")return $("adC").click();if(a==="g")return $("adG").click();if(a==="sonra")return kapa({sonra:1});
      if(a==="ok"){const coz=$("adN").value.trim(),yap=YAP[t].map(x=>x[1]).filter(x=>S.has(x)).join(", ");if(!coz&&!yap)return void($("adE").textContent="Ne yapıldığına dokunun ya da kısaca yazın.");kapa({yap,coz,parca:$("adP").value.trim(),foto:F})}};
    d.showModal()})}
  /* kapanış alanları: up["arizaKayit/{key}/…"]. r: sunucudaki kayıt (yoksa tam yazılır), c: sor_ sonucu */
  function kapanis(up,key,r,tam,c,dk){const a="arizaKayit/"+key,g={durum:"giderildi",gz:TS(),gk:ben(),dk:Math.max(0,Math.round(+dk||0))};if(c.sonra)g.yz=true;else{if(c.yap)g.yap=c.yap.slice(0,300);if(c.coz)g.coz=c.coz.slice(0,1000);if(c.parca)g.parca=c.parca.slice(0,200);if(c.foto)g.fn=c.foto.length}
    if(r)Object.keys(g).forEach(k=>up[a+"/"+k]=g[k]);else up[a]=Object.assign({},tam,g);son=0;return up}
  async function fotoYaz(key,c){if(c&&c.foto&&c.foto.length)try{await yazG(db.ref("arizaFoto/"+key).set(c.foto.reduce((a,x,i)=>(a[i]=x,a),{})))}catch(x){toast("Kayıt tamam ama fotoğraf eklenemedi: "+errText(x))}}
  /* sonradan yazma / düzeltme */
  async function duzelt(key){const x=await taze("arizaKayit/"+key);if(!x)return toast(x===null?"Bu kayıt silinmiş.":"İnternet yok; bağlanınca yeniden deneyin.");if(!isAdmin()&&x.uid!==user.uid)return toast("Çözümü yönetici ya da arızayı bildiren yazar.");
    const c=await sor_({t:x.t,mk:x.mk,mad:x.mad,m:x.m,alt:[x.no,x.mu].filter(Boolean).join(" · "),coz:x.coz,yap:x.yap,parca:x.parca,fn:x.fn,duz:1});if(!c)return false;
    const a="arizaKayit/"+key+"/",up={};up[a+"yap"]=c.yap||null;up[a+"coz"]=c.coz||null;up[a+"parca"]=c.parca||null;up[a+"yz"]=null;up[a+"dz"]=TS();up[a+"dk2"]=ben();if(c.foto)up[a+"fn"]=c.foto.length;
    await yazG(db.ref().update(up));await fotoYaz(key,c);son=0;toast("✓ Kaydedildi");await tazele();return true}

  /* ====================== LİSTE (Dosyalar sekmesi ve pencere) ====================== */
  let F={q:"",t:"",mk:""},ac_=new Set(),H=null,FT={};
  function suz(){const K=duz(F.q).split(" ").filter(Boolean);return dizi().filter(x=>(!F.t||x.t===F.t)&&(!F.mk||x.mk===F.mk)&&(!K.length||(m=>K.every(y=>m.includes(y)))(duz([x.mad,x.m,x.yap,x.coz,x.parca,x.no,x.mu,x.k,x.gk,ASL[x.as],TUR[x.t]&&TUR[x.t][1],dTam(x.z)].join(" "))))).sort((a,b)=>(a.durum==="acik"?0:1)-(b.durum==="acik"?0:1)||zam(b)-zam(a))}
  function satir(x){const o=ac_.has(x.key),ak=x.durum==="acik",c=cozum(x),T=TUR[x.t]||TUR.mak;
    return'<button type="button" class="dfile '+(ak?"di":x.yz||!c&&x.t!=="bakim"?"dg":"adY")+'" data-adk="'+E(x.key)+'"><span class="dz">'+T[0]+'</span><div class="dm"><div class="dn">'+E(x.mad||[x.no,x.mu].filter(Boolean).join(" · ")||T[1])+'</div><div class="dd adW">'+E(x.m)+'</div><div class="dd adW adC">'+(ak?'<b style="color:#b91c1c">AÇIK</b> · henüz çözülmedi':x.t==="bakim"?"✓ Yapıldı · "+E(ilk(x.gk)):c?"✅ "+E(c):'<b style="color:#b45309">📝 Nasıl çözüldüğü yazılmadı</b>')+'</div><div class="dd">'+E(dTam(zam(x)))+(x.dk&&x.t==="mak"&&!ak?" · duruş "+E(sure(x.dk)):"")+'</div></div><span class="chev">'+(o?"▲":"▼")+'</span></button>'+(o?detay(x):"")}
  function detay(x){const s=(a,b)=>b?'<div class="info full"><small>'+a+'</small><b style="white-space:pre-wrap">'+E(b)+'</b></div>':"",ak=x.durum==="acik",yz=isAdmin()||x.uid===user.uid,f=FT[x.key];
    return'<div class="ddet"><div class="grid">'+s("Ne oldu?",x.m)+s("Ne yapıldı?",x.yap)+s("Nasıl çözüldü?",x.coz)+s("Değişen parça",x.parca)+s("İş",[x.no,x.mu].filter(Boolean).join(" · "))+'</div>'
      +(+x.fn||x.t==="urun"?'<div class="usG" data-adf="'+E(x.key)+'">'+(f?f.map(y=>'<img src="'+E(y)+'" alt="Kayıt fotoğrafı" data-adb="1">').join("")||(+x.fn?'<small>Fotoğraf bulunamadı.</small>':""):'<small>Fotoğraflar yükleniyor…</small>')+'</div>':"")
      +(x.t==="mak"?'<div class="who">'+(x.durdu?"🛑 Makine durmuştu":"⚠️ Çalışıyordu, sorunluydu")+(ak?"":" · süre "+E(sure(x.dk)))+'</div>':"")
      +'<div class="who">'+(x.t==="bakim"?"Yapan: ":"Bildiren: ")+E(ilk(x.k))+" · "+E(dTam(x.z))+'</div>'+(ak||x.t==="bakim"?"":'<div class="who" style="color:#16a34a;font-weight:700">Kapatan: '+E(ilk(x.gk))+" · "+E(dTam(x.gz))+'</div>')+(x.dz?'<div class="who">✎ Çözümü yazan / düzelten: '+E(ilk(x.dk2))+" · "+E(dTam(x.dz))+'</div>':"")
      +'<div class="acts">'+(!ak&&yz&&x.t!=="bakim"?'<button type="button" class="btn '+(cozum(x)?"b6":"b3")+'" data-ada="duz" data-k="'+E(x.key)+'">'+(cozum(x)?"✏️ Çözümü düzelt":"📝 Nasıl çözüldüğünü yaz")+'</button>':"")+(ak&&x.t==="mak"&&yz?'<button type="button" class="btn b3" data-ada="kapat" data-k="'+E(x.key)+'">✅ Arıza giderildi</button>':"")+(isAdmin()&&!ak?'<button type="button" class="btn b5" data-ada="sil" data-k="'+E(x.key)+'">🗑️ Sil</button>':"")+'</div></div>'}
  function liste(){if(!H||!H.isConnected)return;const L=suz(),B=H.querySelector(".adL"),n={};dizi().forEach(x=>{if(!F.mk||x.mk===F.mk)n[x.t]=(n[x.t]||0)+1});
    H.querySelector(".adT").innerHTML=[["","Hepsi"],["mak","🔧 Makine"],["urun","📦 Ürün"],["bakim","🛠 Bakım"]].filter(x=>!x[0]||x[0]===F.t||n[x[0]]).map(x=>'<button type="button" class="btn sm '+(F.t===x[0]?"b2":"b6")+'" data-adt="'+x[0]+'">'+x[1]+(x[0]?" "+(n[x[0]]||0):"")+'</button>').join("");
    H.querySelector(".adS").textContent=L.length+" kayıt"+(L.some(x=>x.durum==="acik")?" · "+L.filter(x=>x.durum==="acik").length+" açık":"");H.querySelectorAll("[data-adi]").forEach(b=>b.disabled=!L.some(x=>x.durum!=="acik"));
    B.innerHTML=!hazir?'<div class="empty">Yükleniyor…</div>':L.length?L.map(satir).join("")+(Object.keys(D).length>=lim?'<button type="button" class="btn b6" data-ada="eski">Daha eski kayıtları yükle</button>':""):'<div class="empty">'+(Object.keys(D).length?"Aradığınız gibi bir kayıt yok. Daha kısa yazmayı deneyin (örn. rezistans).":"Henüz kayıt yok. Makine arızası ya da üründe sorun kapatılırken yazılan çözümler burada birikir.")+'</div>'}
  async function tazele(){if(!H||!H.isConnected)return;try{await oku(1)}catch(x){H.querySelector(".adL").innerHTML='<div class="err">Okunamadı: '+E(errText(x))+'</div>';return}liste()}
  function ciz(B,o){o=o||{};H=B;F={q:"",t:"",mk:o.mk||""};ac_=new Set(o.key?[o.key]:[]);const M=window.MAKINELER||[];
    B.innerHTML='<div class="filter"><label>🔍 Eski arızalarda ara</label><input class="adQ" type="search" placeholder="Ne oldu, ne yapıldı, parça, makine…" autocomplete="off"><select class="adM"><option value="">Bütün makineler</option>'+M.map(m=>'<option value="'+E(m.id)+'"'+(F.mk===m.id?" selected":"")+'>'+E(m.ad)+'</option>').join("")+'</select><div class="adT"></div></div>'
      +'<div class="shd adU"><span class="adS"></span>'+(o.dos?'<span><button type="button" class="btn b6 sm" data-adi="pdf">PDF</button><button type="button" class="btn b6 sm" data-adi="xl">Excel</button></span>':"")+'</div>'+(o.dos?'<div class="mut adN">Kapanan her kayıt PDF olarak ofis bilgisayarına ve Drive’a her gün kendiliğinden iner.</div>':"")+'<div class="adL"></div>';
    B.querySelector(".adQ").oninput=e=>{F.q=e.target.value;liste()};B.querySelector(".adM").onchange=e=>{F.mk=e.target.value;liste()};B.onclick=tik;liste();tazele().then(()=>{if(!o.key)return;fotoAc(o.key);const s=B.querySelector('[data-adk="'+o.key+'"]');if(s)s.scrollIntoView({block:"start"})})}
  async function fotoAc(k){const x=D[k];if(!x||FT[k]||!(+x.fn||x.t==="urun"))return;try{FT[k]=await foto(Object.assign({key:k},x))}catch(e){FT[k]=[]}if(ac_.has(k))liste()}
  async function tik(ev){const t=ev.target,b=a=>t.closest("["+a+"]");let x;
    if(x=b("data-adb"))return void(window.fvAc&&fvAc(x.src));if(x=b("data-adt")){F.t=x.dataset.adt;return liste()}
    if(x=b("data-adi")){x.disabled=true;try{await(x.dataset.adi==="pdf"?pdfZipIndir(suz().filter(y=>y.durum!=="acik").map(dosya)):excel())}catch(e){toast(errText(e))}x.disabled=false;return}
    if(x=b("data-ada")){ev.stopPropagation();const a=x.dataset.ada,k=x.dataset.k;x.disabled=true;try{if(a==="duz")await duzelt(k);else if(a==="kapat"){if(await arizaGider(k,x)!==false)await tazele()}else if(a==="eski"){lim+=400;await tazele()}
        else if(a==="sil"&&await sor({v:'<span style="font-size:44px">🗑️</span>',b:"Bu kayıt silinsin mi?",a:(D[k]||{}).m||"",kr:1})){await yazG(db.ref().update({["arizaKayit/"+k]:null,["arizaFoto/"+k]:null}));ac_.delete(k);toast("Silindi");await tazele()}}catch(e){toast("⚠️ "+errText(e))}x.disabled=false;return}
    if(x=b("data-adk")){ev.stopPropagation();const k=x.dataset.adk;if(ac_.has(k))ac_.delete(k);else{ac_.add(k);fotoAc(k)}liste()}}
  /* pencere: operatör, mesaj ve makine ekranından */
  function pencere(o){let d=$("dArzD");if(!d){d=document.createElement("dialog");d.id="dArzD";document.body.appendChild(d)}d.innerHTML='<div class="vpBas"><div><h3>📖 Arıza defteri</h3><small>Ne bozuldu, nasıl çözüldü</small></div><button type="button" class="ynX" aria-label="Kapat">✕</button></div><div class="adG"></div>';d.querySelector(".ynX").onclick=()=>d.close();if(!d.open)d.showModal();ciz(d.querySelector(".adG"),o)}

  /* ====================== DOSYA: PDF, EXCEL, OTOMATİK YEDEK ====================== */
  const dosya=x=>Object.assign({},x,{id:x.key||x.id,kaynak:"ariza",yapilmaZaman:zam(x)});
  async function foto(x){const s=await db.ref("arizaFoto/"+(x.key||x.id)).once("value"),L=Object.values(s.val()||{}).map(safeImg).filter(Boolean);
    if(x.t==="urun"){const u=await db.ref("urunSorun/"+(x.key||x.id)+"/foto").once("value");return Object.values(u.val()||{}).map(safeImg).filter(Boolean).concat(L)}return L}
  function pdf(d,not){const s=(k,v)=>v?'<tr><th>'+k+'</th><td style="white-space:pre-wrap">'+E(v)+'</td></tr>':"",T=TUR[d.t]||TUR.mak,b=d.mad||[d.no,d.mu].filter(Boolean).join(" · ")||"";
    return'<div class="pdfp"><div class="pdtag">'+E(TUR_AD.ariza)+'</div><div class="pdh">'+E(T[1].toLocaleUpperCase("tr")+" — "+b)+'</div><table class="pdt">'+s("Bölüm",String(ASL[d.as]||"").replace(/^\S+\s/,""))+s("İş",[d.no,d.mu].filter(Boolean).join(" · "))+s(d.t==="bakim"?"Yapılan bakım":"Ne oldu",d.m)+(d.t==="mak"?s("Makine",d.durdu?"Durdu":"Çalışıyordu, sorunluydu")+s("Süre",sure(d.dk)):"")
      +(d.t==="bakim"?"":s("Ne yapıldı",d.yap)+s("Nasıl çözüldü",d.coz||(d.yap?"":"(yazılmadı)"))+s("Değişen parça",d.parca)+s("Bildiren",ilk(d.k)+" · "+dTam(d.z)))+s(d.t==="bakim"?"Yapan":"Kapatan",ilk(d.gk)+" · "+dTam(d.gz))+'</table>'+(not||"")+'</div>'}
  function excel(){const L=suz().filter(x=>x.durum!=="acik"),s=xlsxYaz.sayfa("Arıza defteri",[17,16,28,44,30,54,26,14,20,20],"ARIZA VE SORUN KAYITLARI",L.length+" kayıt · "+dTam(Date.now()));s.baslikSatir(["Tarih","Tür","Makine / iş","Ne oldu","Ne yapıldı","Nasıl çözüldü","Değişen parça","Süre","Bildiren","Kapatan"]);
    L.forEach(x=>s.satir([dTam(zam(x)),(TUR[x.t]||TUR.mak)[1],x.mad||[x.no,x.mu].filter(Boolean).join(" · "),x.m,x.yap||"",x.coz||"",x.parca||"",x.t==="mak"?sure(x.dk):"",ilk(x.k),ilk(x.gk)].map(v=>({v:String(v||""),s:"txt"}))));xlsxYaz.indir("ariza-defteri_"+dKey(Date.now()),[s]);toast("✓ Excel dosyası indirildi")}

  /* Dosyalar'daki iki sekme */
  let sek="dos";
  function sekme(s){sek=s;const T=$("dTabs");if(!T)return;T.querySelectorAll("button").forEach(b=>b.classList.toggle("on",b.dataset.d===s));$("vDos").classList.toggle("hide",s!=="dos");$("vArz").classList.toggle("hide",s!=="arz");if(s==="arz")ciz($("vArz"),{dos:1})}
  document.addEventListener("click",ev=>{const t=ev.target.closest&&ev.target.closest("#dTabs [data-d],[data-adac],.adB [data-adk]");if(!t)return;ev.preventDefault();if(t.dataset.d)return sekme(t.dataset.d);if(t.dataset.adk)return pencere({key:t.dataset.adk,mk:(D[t.dataset.adk]||{}).mk});pencere({mk:t.dataset.adac})});
  window.ADF={sor:sor_,kapanis,fotoYaz,duz:duzelt,benzer,benzerleri,oku,cozum,ciz,ac:pencere,sekme,dosya,foto,pdf,sure};
})();
