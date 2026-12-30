/* qrtara.js — 📷 KAREKOD OKUTMA (v303; sahip, 30.12.2026: «bazı telefonlar okutamıyor, benim kameram daha iyi olduğu hâlde okutmadı»)
   Eskiden yalnız telefonun kendi okuyucusu (BarcodeDetector) vardı. iPhone'da hiç yok; bazı Android'lerde var görünüp hiç okumuyor, program da bunu söylemeden bekliyordu.
   İyi telefonların büyük merceği 15-20 cm'den yakını netleyemez; uzaktan tutunca da 13 mm'lik karekod görüntüde küçük kalıyordu. Şimdi:
     1) Programın kendi okuyucusu da çalışır (lib/zxing-reader: her telefonda aynı; bulanık, eğik, küçük kodu da okur). İlk kullanımda bir kez iner (~1 MB), telefonda kalır.
     2) Görüntü en yüksek çözünürlükte istenir, telefon izin veriyorsa 2 kat yakınlaştırılmış açılır → telefon uzakta (net) tutulur, kod yine büyük görünür.
     3) 1x/2x/3x · 🔦 ışık · 🔄 öteki kamera (seçim telefonda hatırlanır).
     4) 📸 Fotoğraf çekip okut: telefonun kendi kamera uygulaması; her telefonda çalışır.
   Okunamadan kapatılırsa nedeni bulunabilsin diye kamera bilgisi (mercek adı, çözünürlük, okuyucu) hata kaydına yazılır; görüntü saklanmaz. */
(function(){
  const S={st:null,tr:null,cp:{},det:null,no:0,say:0,t0:0,okundu:0,zoom:0,isik:0,kam:[],zx:null,hz:0,foto:0},v=$("qtV"),IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1),TEL=IOS||/Android/.test(navigator.userAgent);
  const ls=(k,x)=>{try{if(x===undefined)return localStorage.getItem(k);x===null?localStorage.removeItem(k):localStorage.setItem(k,x)}catch(e){return null}},yaz=m=>{const h=$("qtH");if(h&&h.innerHTML!==m)h.innerHTML=m};
  /* ---------- okuyucu ---------- */
  const zxYukle=()=>S.zx||(S.zx=new Promise((ok,no)=>{const s=document.createElement("script");s.src="lib/zxing-reader-3.1.9.js";s.onerror=()=>no(new Error("okuyucu inmedi"));
    s.onload=()=>{ZXingWASM.prepareZXingModule({overrides:{locateFile:p=>/\.wasm$/.test(p)?new URL("lib/zxing-reader-3.1.9.wasm",document.baseURI).href:p},fireImmediately:true}).then(()=>{S.hz=1;ok(1)},no)};document.head.appendChild(s)}).catch(e=>{S.zx=null;throw e}));
  const C=document.createElement("canvas"),X=C.getContext("2d",{willReadFrequently:true});
  async function zxOku(img){const L=await ZXingWASM.readBarcodes(img,{formats:["QRCode"],tryHarder:true,maxNumberOfSymbols:4});return sec(L.filter(x=>x.isValid!==false).map(x=>x.text))}
  /* birden çok karekod görünüyorsa bizimki seçilir */
  const sec=L=>L.find(t=>/[?&]is=/.test(t||""))||L.find(Boolean)||"";
  /* hafif bulanık görüntüyü keskinleştirir (gri) */
  function keskin(I){const w=I.width,h=I.height,d=I.data,g=new Float32Array(w*h),o=new Float32Array(w*h),r=4,n=2*r+1;for(let i=0;i<g.length;i++)g[i]=d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11;
    for(let y=0;y<h;y++){let s=0,q=y*w;for(let x=-r;x<=r;x++)s+=g[q+Math.min(w-1,Math.max(0,x))];for(let x=0;x<w;x++){o[q+x]=s/n;s+=g[q+Math.min(w-1,x+r+1)]-g[q+Math.max(0,x-r)]}}
    for(let x=0;x<w;x++){let s=0;for(let y=-r;y<=r;y++)s+=o[Math.min(h-1,Math.max(0,y))*w+x];for(let y=0;y<h;y++){const q=y*w+x,b=s/n,k=g[q]+3*(g[q]-b);s+=o[Math.min(h-1,y+r+1)*w+x]-o[Math.max(0,y-r)*w+x];d[q*4]=d[q*4+1]=d[q*4+2]=k<0?0:k>255?255:k}}return I}
  /* kaynağın ortasından pay kadar kare alır, en çok mx noktaya küçültür */
  function kes(k,W,H,pay,mx){const a=Math.min(W,Math.max(W,H)*pay),b=Math.min(H,Math.max(W,H)*pay),o=Math.min(1,mx/Math.max(a,b));C.width=Math.round(a*o);C.height=Math.round(b*o);X.drawImage(k,(W-a)/2,(H-b)/2,a,b,0,0,C.width,C.height);return X.getImageData(0,0,C.width,C.height)}
  /* ---------- kamera ---------- */
  function dur(){S.no++;clearTimeout(S.tm);if(S.st){S.st.getTracks().forEach(t=>t.stop());S.st=null;S.tr=null}try{v.srcObject=null}catch(e){}}
  const arka=L=>L.filter(d=>d.kind==="videoinput"&&!/front|ön |ön$|facetime|user|selfie/i.test(d.label));
  async function ac(id){
    dur();const no=S.no,md=navigator.mediaDevices,az=navigator.deviceMemory&&navigator.deviceMemory<4,iste=x=>md.getUserMedia({audio:false,video:Object.assign({width:{ideal:az?1920:3840},height:{ideal:az?1080:2160}},x)});
    let st=null;if(id)try{st=await iste({deviceId:{exact:id}})}catch(e){ls("qrKam",null)}if(!st)st=await iste({facingMode:{ideal:"environment"}});
    if(no!==S.no||!$("qrTara").open){st.getTracks().forEach(t=>t.stop());return}
    /* iPhone Pro: üç mercekli kamera yakında kendiliğinden geniş merceğe geçer (yakını netler) */
    try{S.kam=arka(await md.enumerateDevices())}catch(e){S.kam=[]}
    if(IOS&&!id&&!S.ios){S.ios=1;const u=S.kam.find(d=>/triple|üçlü/i.test(d.label))||S.kam.find(d=>/dual wide|çift geniş/i.test(d.label)),su=st.getVideoTracks()[0].getSettings().deviceId;if(u&&u.deviceId&&u.deviceId!==su){st.getTracks().forEach(t=>t.stop());return ac(u.deviceId)}}
    S.st=st;S.tr=st.getVideoTracks()[0];try{S.cp=S.tr.getCapabilities?S.tr.getCapabilities():{}}catch(e){S.cp={}}
    v.srcObject=st;await v.play().catch(()=>{});
    if(S.cp.focusMode&&S.cp.focusMode.includes("continuous"))await S.tr.applyConstraints({advanced:[{focusMode:"continuous"}]}).catch(()=>{});
    const z=S.cp.zoom&&S.cp.zoom.max>=1.5?Math.min(S.cp.zoom.max,+ls("qrZoom")||2):0;if(z)await yakin(z);else S.zoom=0;S.isik=0;dugme();if(no===S.no)dongu(no)}
  async function yakin(z){try{await S.tr.applyConstraints({advanced:[{zoom:Math.max(S.cp.zoom.min||1,z)}]});S.zoom=z}catch(e){S.zoom=0}}
  function dugme(){const Z=S.cp.zoom&&S.cp.zoom.max>=1.5?[1,2,3].filter(z=>z<=S.cp.zoom.max+.01):[];
    $("qtK").innerHTML=(Z.length>1?'<span class="qtZ">'+Z.map(z=>'<button type="button" data-qz="'+z+'" class="'+(Math.round(S.zoom)===z?"on":"")+'">'+z+'x</button>').join("")+'</span>':"")+(S.cp.torch?'<button type="button" data-qi="1" class="'+(S.isik?"on":"")+'">🔦 Işık</button>':"")+(S.kam.length>1?'<button type="button" data-qk="1">🔄 Öteki kamera</button>':"")}
  $("qtK").onclick=async e=>{const b=e.target.closest("button");if(!b||!S.tr)return;
    if(b.dataset.qz){await yakin(+b.dataset.qz);ls("qrZoom",b.dataset.qz);dugme()}
    else if(b.dataset.qi){S.isik=S.isik?0:1;await S.tr.applyConstraints({advanced:[{torch:!!S.isik}]}).catch(()=>{S.isik=0});dugme()}
    else if(b.dataset.qk){const su=S.tr.getSettings().deviceId,i=S.kam.findIndex(d=>d.deviceId===su),y=S.kam[(i+1)%S.kam.length];if(!y)return;b.disabled=true;ls("qrKam",y.deviceId);S.t0=Date.now();try{await ac(y.deviceId)}catch(x){hataGoster(x)}}};
  /* görüntüye dokununca yeniden netler */
  v.addEventListener("click",()=>{const f=S.cp.focusMode;if(S.tr&&f&&f.includes("single-shot"))S.tr.applyConstraints({advanced:[{focusMode:"single-shot"}]}).then(()=>setTimeout(()=>{if(S.tr&&f.includes("continuous"))S.tr.applyConstraints({advanced:[{focusMode:"continuous"}]}).catch(()=>{})},1500)).catch(()=>{})});
  /* ---------- okuma döngüsü: telefonun okuyucusu ile programınki sırayla ---------- */
  async function dongu(no){if(no!==S.no)return;S.say++;
    if(v.readyState>=2&&v.videoWidth&&!document.hidden){const W=v.videoWidth,H=v.videoHeight,a=S.say%4;let t="";
      if(S.det)try{t=sec((await S.det.detect(v)).map(x=>x.rawValue))}catch(e){if(++S.dh>4)S.det=null}
      if(!t&&S.hz&&no===S.no)try{t=await zxOku(a===0?kes(v,W,H,1,1600):a===2?keskin(kes(v,W,H,.42,900)):kes(v,W,H,.55,1300))}catch(e){S.zh=(S.zh||0)+1}
      if(no!==S.no)return;if(t)return bitti(t)}
    const g=(Date.now()-S.t0)/1000;
    yaz(!S.hz&&!S.det?"Okuyucu hazırlanıyor…":g<5?"Karekodu çerçeveye alın. Telefonu <b>bir karış uzakta</b> tutun.":g<10?"Yazı bulanıksa telefonu <b>biraz uzaklaştırın</b>, görüntüye bir kez dokunun.":"Okumadıysa aşağıdaki <b>📸 Fotoğraf çekip okut</b>a basın.");$("qtF").classList.toggle("qtP",g>=10);
    S.tm=setTimeout(()=>dongu(no),S.det?90:60)}
  function bitti(t){S.okundu=1;dur();$("qrTara").close();if(navigator.vibrate)navigator.vibrate(60);qrIsle(t)}
  function hataGoster(e){v.classList.add("hide");$("qtC").classList.add("hide");$("qtK").innerHTML="";yaz("");$("qtF").classList.add("qtP");
    $("qtE").textContent=e&&(e.name==="NotAllowedError"||e.name==="SecurityError")?"Kamera izni verilmemiş. «📸 Fotoğraf çekip okut» izin istemeden çalışır.":"Kamera burada açılamadı. «📸 Fotoğraf çekip okut»a basın ya da numarayı yazın.";S.ha=e&&e.name||"?"}
  window.qrTaraAc=async function(){const d=$("qrTara");Object.assign(S,{say:0,okundu:0,dh:0,zh:0,ha:"",foto:0,t0:Date.now()});$("qtE").textContent="";$("qtM").value="";v.classList.remove("hide");$("qtC").classList.remove("hide");$("qtK").innerHTML="";$("qtF").classList.remove("qtP");yaz("Kamera açılıyor…");if(!d.open)d.showModal();
    zxYukle().catch(()=>{S.zh=-1});
    S.det=null;try{if("BarcodeDetector"in window&&(await BarcodeDetector.getSupportedFormats()).includes("qr_code"))S.det=new BarcodeDetector({formats:["qr_code"]})}catch(e){S.det=null}
    if(!d.open)return;if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return hataGoster();
    try{await ac(ls("qrKam"))}catch(e){hataGoster(e)}};
  /* ---------- 📸 fotoğraf çekip okut ---------- */
  $("qtF").onclick=()=>{dur();S.foto=1;$("qtFi").value="";$("qtFi").click()};
  $("qtFi").addEventListener("cancel",()=>{if($("qrTara").open&&!S.ha){S.t0=Date.now();ac(ls("qrKam")).catch(hataGoster)}});
  $("qtFi").onchange=async()=>{const f=$("qtFi").files&&$("qtFi").files[0];if(!f)return;$("qtE").textContent="";yaz("⏳ Fotoğraf okunuyor…");
    try{await zxYukle();const b=await resim(f),W=b.width,H=b.height;let t="";for(const [p,m,k] of [[1,2600,0],[1,1500,0],[.6,1800,0],[.35,1400,0],[1,1100,1],[.5,1100,1],[1,4000,0]]){const I=kes(b,W,H,p,m);t=await zxOku(k?keskin(I):I);if(t)break;await new Promise(r=>setTimeout(r))}
      if(b.close)b.close();if(!$("qrTara").open)return;if(t)return bitti(t);
      yaz("");$("qtE").textContent="Fotoğrafta karekod okunamadı. Karekod net ve tamamı görünecek şekilde, bir karış uzaktan yeniden çekin."}
    catch(e){yaz("");$("qtE").textContent="Fotoğraf okunamadı ("+(e&&e.message||e)+"). Yeniden deneyin ya da numarayı yazın."}};
  async function resim(f){try{return await createImageBitmap(f)}catch(e){return await new Promise((ok,no)=>{const i=new Image(),u=URL.createObjectURL(f);i.onload=()=>{URL.revokeObjectURL(u);ok(i)};i.onerror=()=>no(new Error("resim açılamadı"));i.src=u})}}
  /* ---------- pencere ---------- */
  $("qrTara").addEventListener("close",()=>{const g=Math.round((Date.now()-S.t0)/1000);if(!S.okundu&&(g>=8||S.ha)&&!S.yazildi&&window.hataKaydet){const s=S.tr&&S.tr.getSettings?S.tr.getSettings():{};
      hataKaydet("qr","Karekod okunmadan kapatıldı · "+[g+" sn","mercek: "+(S.tr?S.tr.label:"-"),(s.width||0)+"x"+(s.height||0),"yakınlaştırma "+(S.cp.zoom?S.zoom+"/"+S.cp.zoom.max:"yok"),"odak "+((S.cp.focusMode||[]).join("+")||"yok"),"kamera sayısı "+S.kam.length,"telefon okuyucusu "+(S.det?"var":"yok"),"program okuyucusu "+(S.hz?"hazır":"yok"),"kare "+S.say,S.ha?"hata "+S.ha:"",S.foto?"fotoğraf denendi":""].filter(Boolean).join(" · "))}dur()});
  $("qtX").onclick=()=>$("qrTara").close();
  const git=()=>{const t=$("qtM").value;if(!qrNo(t)){$("qtE").textContent="Seri no yazın.";return}S.okundu=1;$("qrTara").close();qrIsle(t)};
  $("qtOk").onclick=git;$("qtM").addEventListener("keydown",ev=>{if(ev.key==="Enter"){ev.preventDefault();git()}});
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&$("qrTara").open&&S.st)dur();else if(!document.hidden&&$("qrTara").open&&!S.st&&!S.ha&&!S.foto&&!v.classList.contains("hide"))ac(ls("qrKam")).catch(hataGoster)});
  $("mQr").onclick=()=>qrTaraAc();
  /* üst çubukta «Nasıl?»ın yanında (sahip, 30.12.2026); iş emirlerini görmeyen (şoför) kişide çıkmaz */
  {const c=$("bReh")||$("bBell");if(c&&!$("bQr")){const b=document.createElement("button");b.type="button";b.id="bQr";b.className="btn b6 sm"+($("mQr").classList.contains("hide")?" hide":"");b.textContent="📷";b.title="QR okut";b.setAttribute("aria-label","QR okut");b.onclick=()=>qrTaraAc();c.parentNode.insertBefore(b,c.id==="bReh"?c.nextSibling:c)}}
  /* okuyucu telefonda hazır beklesin: açılıştan yarım dakika sonra bir kez iner (sonra telefondan gelir) */
  if(TEL)setTimeout(()=>{const n=navigator.connection||{};if(n.saveData||/2g/.test(n.effectiveType||"")||!navigator.onLine||$("mQr").classList.contains("hide"))return;["js","wasm"].forEach(x=>fetch("lib/zxing-reader-3.1.9."+x).catch(()=>{}))},30000);
  window.QRT={S,zxOku,zxYukle};
})();
