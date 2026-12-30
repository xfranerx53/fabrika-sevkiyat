/* urunsorun.js — (v268) 📦 ÜRÜNDE SORUN VAR (sahibin isteği 28.12.2026)
   Üretim › «🔧 Arıza bildir» penceresinde iki seçenek: 🏭 Makinede sorun (mesaj.js) · 📦 Üründe sorun (burası).
   Operatör işi seçer (kendi çalışan işi hazır seçili gelir), sorunu resimli düğmeden seçer, en çok 3 fotoğraf ekler, iş durdu mu der, bildirir.
   · Yöneticinin telefonuna gider; «film / baskı bozuk geldi» denirse önceki bölüme de haber verilir. Cevap yazışması ✉️ Mesajlar'dadır (tur "urun").
   · İşin kartında ve fişinde «⚠️ Üründe sorun» yazar; yönetici ya da bildiren «✅ Çözüldü» deyince kalkar.
   Veri: urunSorun/{key} = {uid, k, z, as, isId, no, mu, tip, not, durdu, foto:{0..2}, durum: acik|giderildi, gz, gk} · isEmirleri/{id}/sorun = {s: key, tip, k, uid, z, durdu}
         mesajKutu …{tur:"urun", sk: key, …} (fotoğraf yalnız urunSorun'da durur, mesaj kutusu hafif kalır). */
(function(){
  const E=s=>esc(s==null?"":s),TS=()=>firebase.database.ServerValue.TIMESTAMP,ilk=s=>String(s||"?").replace(/\s*\([^)]*\)$/,"");
  const TIP={ekstruder:[["🕳️","Yırtık / delik"],["📏","Mikron tutmuyor"],["↔️","En / ölçü tutmuyor"],["🎨","Renk farklı"],["〰️","Kırışık / körük kayık"],["⚫","Leke / kir"],["⚡","Korona tutmuyor"],["❓","Diğer"]],
    baski:[["🎯","Baskı kayık"],["🎨","Renk tutmuyor"],["🧽","Baskı siliniyor"],["🔤","Yazı / klişe hatalı"],["⚫","Leke / kir"],["🧵","Film bozuk geldi","ekstruder"],["❓","Diğer"]],
    kesim:[["🔥","Kaynak açılıyor"],["📏","Boy / ölçü tutmuyor"],["🎯","Baskı ortada değil"],["🕳️","Yırtık / delik"],["🤝","Ağzı açılmıyor"],["🧵","Film bozuk geldi","ekstruder"],["🖨️","Baskı bozuk geldi","baski"],["❓","Diğer"]],
    depo:[["🔢","Miktar tutmuyor"],["📦","Paket / koli hatalı"],["🏷️","Etiket yanlış"],["🕳️","Yırtık / delik"],["🖨️","Baskı bozuk","baski"],["🔥","Kesim / kaynak bozuk","kesim"],["❓","Diğer"]]};
  let F={is:"",tip:-1,durdu:false,foto:[],not:""}; /* v274: seçili olana yeniden dokununca seçim kalkar (is "", tip -1, durdu null); F.bos: kişi işi kendisi kaldırdı, kendiliğinden yeniden seçilmez */
  const acikIs=()=>isE.filter(e=>!e.aktarildi&&!e.iptal&&["ekstruder","baski","kesim","depo","bitti"].includes(e.asama)&&(!opRol()||asamaYap(e.asama)||!!calisiyorMu(e,MK.benimAs())));
  function isler(){const L=acikIs().slice().sort((a,b)=>(+b.eklenmeTarihi||0)-(+a.eklenmeTarihi||0));return window.calUst?calUst(L):L}
  const asOf=e=>opRol()&&MK.benimAs()||(e.asama==="bitti"?"depo":e.asama),tipler=e=>TIP[e?asOf(e):"kesim"]||TIP.kesim,iz=e=>[e.no,e.musteri||"-",e.isAdi&&e.isAdi!=="-"?e.isAdi:""].filter(Boolean).join(" · ");

  /* ---------- bildirim formu (Arıza penceresinin içine çizilir) ---------- */
  function form(B){const L=isler();if(!L.length){B.innerHTML='<div class="mut" style="padding:10px 0">Bölümünüzde açık iş yok.</div>';return}
    if(!L.some(e=>e.id===F.is)){const b=F.bos?null:L.find(e=>(calisiyorMu(e,asOf(e))||{}).uid===user.uid)||(L.length===1?L[0]:null);F.is=b?b.id:"";F.tip=-1}
    const s=L.find(e=>e.id===F.is),U=L.slice(0,4);if(s&&!U.includes(s))U[3]=s;
    B.innerHTML='<b class="usH">1) Hangi iş?</b><div class="usI">'+U.map(e=>{const c=calisiyorMu(e,asOf(e));return'<button type="button" data-usi="'+E(e.id)+'" class="'+(e.id===F.is?"on":"")+'"><b>'+(e.id===F.is?"✓ ":"")+E(e.no)+(c?' <em>⚙️ çalışıyor</em>':"")+'</b><small data-ham>'+E([e.musteri,e.isAdi&&e.isAdi!=="-"?e.isAdi:""].filter(Boolean).join(" · ")||"-")+'</small></button>'}).join("")+'</div>'
      +(L.length>U.length?'<select id="usS"><option value="">Başka iş seç… ('+(L.length-U.length)+')</option>'+L.filter(e=>!U.includes(e)).map(e=>'<option data-ham value="'+E(e.id)+'">'+E(iz(e))+'</option>').join("")+'</select>':"")
      +(s?'<b class="usH">2) Sorun ne?</b><div class="usT">'+tipler(s).map((x,i)=>'<button type="button" data-ust="'+i+'" class="'+(i===F.tip?"on":"")+'"><i>'+x[0]+'</i>'+E(x[1])+'</button>').join("")+'</div>'
        +'<b class="usH">3) Fotoğraf <small>(en çok 3)</small></b><div class="usF">'+F.foto.map((f,i)=>'<span><img src="'+E(f)+'" alt=""><button type="button" data-usx="'+i+'" aria-label="Fotoğrafı sil">✕</button></span>').join("")+(F.foto.length<3?'<button type="button" data-usc="c">📷<small>Çek</small></button><button type="button" data-usc="g">🖼️<small>Galeriden</small></button>':"")+'</div><input type="file" id="usC" accept="image/*" capture="environment" class="hide"><input type="file" id="usG" accept="image/*" multiple class="hide">'
        +'<b class="usH">4) İş ne durumda?</b><div class="usD"><button type="button" data-usd="0" class="'+(F.durdu===false?"on":"")+'">⚙️ Devam ediyor</button><button type="button" data-usd="1" class="'+(F.durdu?"on kr":"")+'">🛑 İşi durdurdum</button></div>'
        +'<textarea id="usN" maxlength="300" rows="2" placeholder="Not (isteğe bağlı)">'+E(F.not)+'</textarea>'+(window.sesDugme?sesDugme("usN"):"")+'<div class="err" id="usE"></div><button type="button" class="btn b5" data-usok style="width:100%;margin-top:8px;font-size:17px;padding:14px">📦 Sorunu bildir</button>':"");
    B.onclick=ev=>tik(ev,B);const ss=$("usS");if(ss)ss.onchange=()=>{oku();F.is=ss.value;F.bos=!ss.value;F.tip=-1;form(B)};["usC","usG"].forEach(i=>{const f=$(i);if(f)f.onchange=()=>ekle(f,B)})}
  const oku=()=>{const n=$("usN");if(n)F.not=n.value};
  async function ekle(f,B){oku();const L=[...f.files].slice(0,3-F.foto.length);for(const x of L){const u=URL.createObjectURL(x),k=await kucult(u,1100);URL.revokeObjectURL(u);if(k&&k.length<390000)F.foto.push(k);else toast("Bu fotoğraf okunamadı, yeniden deneyin.")}if(B.isConnected)form(B)}
  async function tik(ev,B){const t=ev.target,b=a=>t.closest("["+a+"]");let x;
    if(x=b("data-usi")){oku();F.bos=F.is===x.dataset.usi;F.is=F.bos?"":x.dataset.usi;F.tip=-1;form(B)}else if(x=b("data-ust")){oku();F.tip=F.tip===+x.dataset.ust?-1:+x.dataset.ust;form(B)}else if(x=b("data-usd")){oku();const v=x.dataset.usd==="1";F.durdu=F.durdu===v?null:v;form(B)}
    else if(x=b("data-usx")){oku();F.foto.splice(+x.dataset.usx,1);form(B)}else if(x=b("data-usc"))$(x.dataset.usc==="c"?"usC":"usG").click();else if(x=b("data-usok"))await yolla(x)}
  async function yolla(b){oku();const H=$("usE"),e=isler().find(x=>x.id===F.is),t=e&&tipler(e)[F.tip],not=F.not.trim();if(!e)return;if(!t)return void(H.textContent="Sorunun ne olduğuna dokunun.");if(t[1]==="Diğer"&&!not)return void(H.textContent="Sorunu kısaca nota yazın.");if(F.durdu===null)return void(H.textContent="İş devam ediyor mu, durdu mu? Birine dokunun.");
    b.disabled=true;try{const key=db.ref("urunSorun").push().key,up={},as=asOf(e),k=String(rec.ad||"?").slice(0,100),o={uid:user.uid,k,z:TS(),as,isId:e.id,no:String(e.no||"").slice(0,20),mu:String(e.musteri||"-").slice(0,120),tip:t[1],durdu:F.durdu,durum:"acik"};if(not)o.not=not.slice(0,300);if(F.foto.length)o.foto=F.foto.reduce((a,x,i)=>(a[i]=x,a),{});
      up["urunSorun/"+key]=o;up["isEmirleri/"+e.id+"/sorun"]={s:key,tip:t[1],k,uid:user.uid,z:TS(),durdu:F.durdu};hrkEk(up,e.id,{tur:"sorun"});
      const c=calisiyorMu(e,as);if(F.durdu&&c&&c.uid===user.uid&&window.MK){MK.dilim(up,e,as,"b");up["isEmirleri/"+e.id+"/bas/"+as]=null}
      await yazG(db.ref().update(up));
      const kn=["yon"];if(t[2]&&t[2]!==as)kn.push("as_"+t[2]);
      try{await mesajYolla({tur:"urun",b:(e.no+" · "+t[1]).slice(0,110),m:[iz(e),not,F.durdu?"🛑 İş durduruldu":"Üretim devam ediyor",F.foto.length?"📷 "+F.foto.length+" fotoğraf":""].filter(Boolean).join("\n").slice(0,600),al:{yon:true},sk:key,as,durum:"acik",git:"is",r:o.no},kn)}catch(x){}
      F={is:"",tip:-1,durdu:false,foto:[],not:""};toast("✓ Yöneticiye bildirildi: "+e.no);const d=$("dMsjK");if(d&&d.open)d.close()}
    catch(x){H.textContent="Gönderilemedi: "+errText(x);b.disabled=false}}

  /* ---------- ayrıntı: kartta «Gör» ve mesajda ---------- */
  async function goster(key){let d=$("dUs");if(!d){d=document.createElement("dialog");d.id="dUs";document.body.appendChild(d)}d.innerHTML='<div class="mut">Yükleniyor…</div>';if(!d.open)d.showModal();
    let v=null;try{v=(await db.ref("urunSorun/"+key).once("value")).val()}catch(x){}if(!v){d.innerHTML='<p>Kayıt bulunamadı.</p><button type="button" class="btn b6" data-usk="x">Kapat</button>'}
    else{const F_=Object.values(v.foto||{}).map(safeImg).filter(Boolean),ac=v.durum==="acik";d.innerHTML='<div class="vpBas"><div><h3>'+(ac?"⚠️ ":"✅ ")+E(v.tip)+'</h3><small>'+E(v.no+" · "+v.mu)+'</small></div><button type="button" class="ynX" data-usk="x" aria-label="Kapat">✕</button></div>'
        +(F_.length?'<div class="usG">'+F_.map(f=>'<img src="'+f+'" alt="Sorunun fotoğrafı">').join("")+'</div>':"")+(v.not?'<p style="font-size:17px;margin:8px 0">📝 '+E(v.not)+'</p>':"")+'<p class="mut">'+E(ilk(v.k)+" bildirdi · "+new Date(+v.z).toLocaleString("tr-TR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}))+(v.durdu?" · <b style='color:#b91c1c'>🛑 iş durduruldu</b>":" · üretim devam ediyor")+(ac?"":"<br>✅ "+E(ilk(v.gk))+" çözüldü dedi")+'</p>'
        +(ac&&(isAdmin()||v.uid===user.uid)?'<button type="button" class="btn b3" data-usk="ok">✅ Çözüldü</button>':"")+'<button type="button" class="btn b6" data-usk="msj">✉️ Yazışmayı aç / cevap yaz</button>'}
    d.onclick=async ev=>{const b=ev.target.closest("[data-usk]");if(!b)return;const k=b.dataset.usk;if(k==="x")return d.close();
      if(k==="msj"){d.close();const m=mesajBul&&mesajBul(key);if(m)mesajGoster({git:"msj",r:m});else toast("Bu kaydın yazışması sizde yok.");return}
      b.disabled=true;try{if(await coz(key,v)===false)b.disabled=false;else d.close()}catch(x){b.disabled=false;toast("⚠️ "+errText(x))}}}
  /* v298: çözüldü denince «ne yapıldı» sorulur, arıza defterine yazılır (arizaKayit/{key}, fotoğrafı urunSorun'da) */
  async function coz(key,v){const c=await ADF.sor({t:"urun",m:v.tip+(v.not?" · "+v.not:""),alt:[v.no,v.mu].filter(Boolean).join(" · ")});if(!c)return false;
    const up={},now=Date.now(),eski=await taze("arizaKayit/"+key);ADF.kapanis(up,key,eski||null,{t:"urun",as:v.as,m:(v.tip+(v.not?" · "+v.not:"")).slice(0,400),durdu:!!v.durdu,no:String(v.no||"").slice(0,20),mu:String(v.mu||"").slice(0,120),isId:v.isId,uid:v.uid,k:v.k,z:Math.min(+v.z||now,now)},c,Math.min(1e6,(now-(+v.z||now))/6e4));
    const j=await taze("isEmirleri/"+v.isId+"/sorun"),a="urunSorun/"+key+"/",k=String(rec.ad||"?").slice(0,100);up[a+"durum"]="giderildi";up[a+"gz"]=TS();up[a+"gk"]=k;if(j&&j.s===key)up["isEmirleri/"+v.isId+"/sorun"]=null;hrkEk(up,v.isId,{tur:"sorunok"});await yazG(db.ref().update(up));await ADF.fotoYaz(key,c);
    if(window.mesajKapat)await mesajKapat(key).catch(()=>{});if(window.bil)bil([...new Set(["yon","u_"+v.uid,"as_"+v.as])],{t:"is",ik:"✅",b:"✅ "+v.no+": sorun çözüldü",m:v.tip+" · "+v.mu+(v.durdu?"\nİşe devam edilebilir.":""),git:"is",r:v.no});if(window.BKL)BKL.yaz("urs","ürün sorununu kapattı",v.no,v.tip+" · "+v.mu);toast("✓ Çözüldü: "+v.no)}
  document.addEventListener("click",ev=>{const b=ev.target.closest&&ev.target.closest("[data-usg],[data-usb]");if(!b)return;ev.preventDefault();ev.stopPropagation();["izDlg","qrDlg"].forEach(x=>{const d=$(x);if(d&&d.open)d.close()});if(b.dataset.usg)return void goster(b.dataset.usg);F={is:b.dataset.usb,tip:-1,durdu:false,foto:[],not:""};if(window.arizaAc)arizaAc("urun")},true);
  const var_=e=>!!(e&&e.sorun&&e.sorun.s&&!e.aktarildi&&!e.iptal);
  window.US={form,goster,coz,var:var_,sec:id=>{F.is=id},
    btn:e=>var_(e)||e.aktarildi||e.iptal||!["ekstruder","baski","kesim","depo"].includes(e.asama)||!asamaYap(e.asama)?"":'<button type="button" class="btn b6" data-usb="'+E(e.id)+'">⚠️ Üründe sorun var</button>',
    kart:e=>var_(e)?'<div class="usK"><span><b>⚠️ Üründe sorun: '+E(e.sorun.tip)+'</b><small>'+E(ilk(e.sorun.k))+(e.sorun.durdu?" · 🛑 iş durduruldu":"")+'</small></span><button type="button" class="btn b6 sm" data-usg="'+E(e.sorun.s)+'">📷 Gör</button></div>':"",
    etiket:e=>var_(e)?'<span class="ipR">⚠️ ÜRÜNDE SORUN</span>':""};
})();
