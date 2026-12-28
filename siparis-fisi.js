/* siparis-fisi.js — (v263) MÜŞTERİNİN DOLDURDUĞU SİPARİŞ FİŞİ (siparis-fisi.html). Giriş yok, veritabanı yok: müşterinin yazdığı yalnız kendi cihazında durur, gönderince WhatsApp mesajı + PDF olarak gelir.
   Adresin # kısmı sunucuya gitmez:
     #m=KOD  fabrikanın müşteriye gönderdiği bağlantı (firma adı + önceki işleri; musfis.js üretir)
     #f=KOD  doldurulmuş fiş (salt okunur). WhatsApp mesajının sonundaki bağlantı, PDF'teki karekod ve PDF'in «keywords» alanı budur.
     #bos    kâğıda elle doldurulacak boş fiş
   KOD = "1"+base64url(deflate-raw(JSON)) ya da sıkıştırma yoksa "0"+base64url(JSON).
   FİŞ (v:1): {v,no,z(sn),f firma,y yetkili,t telefon,sp müşterinin sipariş no,ter YYYY-AA-GG,tes 0 adrese|1 fabrikadan|2 ambara,adr,n not,u:[ürün]}
   ÜRÜN: {k tür kodu,r önceki iş no (MG-…; doluysa «aynısı»),a işin adı,o ölçü yazısı (önceki işten),mr marka,by boy,m h|l|"" malzeme,c renk,e en,g körük (her yan),b boy,mk mikron,s çeşit,bs 0 baskısız|1 önceki baskının aynısı|2 yeni baskı,br renk sayısı,bc renkler,bm baskıdaki yazı,q miktar,qb kg|adet|koli,n not}
   İş emrine çevirme karşılığı (ileride): stok ← tür+malzeme+baskı · en ← e*g*g · boy ← b · mikron ← mk · siparis.kg ← q (qb kg) · isAdi ← bm|a · renk ← bs1 «N.AYNISI», bs2 «Y.KLİŞE» · termin ← ter · spNo ← sp. Formül, kalsit ve korona fabrikada belirlenir; müşteriye GÖSTERİLMEZ. */
(function(){
  "use strict";
  const $=i=>document.getElementById(i),E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const WA="905306959767",TELY="0212 652 66 45",WAY="0530 695 97 67",CDN={"https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js":"sha384-ZZ1pncU3bQe8y31yfZdMFdSpttDoPmOZg2wguVK9almUodir1PghgT0eY7Mrty8H","https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js":"sha384-JcnsjUPPylna1s1fvi1u12X5qjY5OL56iySh75FdtrwhO/SWXgMjoVqcKyIIWOLk"};
  /* ---- ürün türleri: [ad, alanlar, birim, çizim] ---- */
  const c='fill="none" stroke="#1f2937" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"',S=x=>'<svg viewBox="0 0 48 48" aria-hidden="true"><g '+c+'>'+x+'</g></svg>',R="#c8102e";
  const TUR={
    rulo:["Rulo poşet","mr by","koli",S('<ellipse cx="11" cy="24" rx="5" ry="10"/><path d="M11 14h26c3 0 5 4 5 10s-2 10-5 10H11"/><circle cx="11" cy="24" r="2" fill="'+R+'" stroke="none"/><path d="M20 34v7h16v-7"/>')],
    atlet:["Atlet poşet","olc3 m c mk bs","kg",S('<path d="M10 8h7v9c0 4 14 4 14 0V8h7v33H10z"/><path d="M16 23v18M32 23v18" stroke="'+R+'" stroke-dasharray="2 4"/>')],
    elgec:["El geçme poşet","olc3 m c mk bs","kg",S('<path d="M9 8h30v33H9z"/><rect x="18" y="13" width="12" height="5" rx="2.5" stroke="'+R+'"/>')],
    kulplu:["Kulplu çanta","olc3 m c mk bs","kg",S('<path d="M8 17h32v24H8z"/><path d="M16 17V11c0-6 16-6 16 0v6" stroke="'+R+'"/>')],
    torba:["Torba, naylon","olc3 m c mk bs","kg",S('<path d="M12 7h24v34H12z"/><path d="M12 37h24" stroke="'+R+'"/>')],
    cop:["Çöp torbası","olc2 c mk","koli",S('<path d="M18 10c-10 8-12 31 6 31s16-23 6-31z"/><path d="M17 10h14M21 6l3 4 3-4" stroke="'+R+'"/>')],
    strec:["Streç film","s","koli",S('<ellipse cx="24" cy="10" rx="9" ry="4"/><path d="M15 10v28c0 5 18 5 18 0V10"/><circle cx="24" cy="10" r="2" fill="'+R+'" stroke="none"/>')],
    diger:["Diğer ürün","tarif","kg",S('<circle cx="24" cy="24" r="16"/><path d="M24 17v14M17 24h14" stroke="'+R+'"/>')]};
  const MR=["magpack","EKO magpack","Markasız","Kendi baskımız"],BY=["Küçük boy","Orta boy","Büyük boy"],MZ=[["h","Hışır (HDPE)"],["l","Naylon (LDPE)"],["","Siz önerin"]],RK=["Şeffaf","Beyaz","Krem","Siyah","Diğer"],BS=["Baskısız","Önceki baskının aynısı","Yeni baskı"],BR=[["kg","Kg"],["adet","Adet"],["koli","Koli"]],
    ST=["17 mic 1,750 kg","17 mic 2 kg","17 mic 300 metre","23 mic 2 kg","23 mic 300 metre","35 mic Superpower","Endüstriyel 50 cm","Gıda streç 45×1500 8 mic","Gıda streç 45×1500 9 mic"],TES=["Adresimize gelsin","Fabrikadan alacağız","Ambara verilsin"];
  const say=(x,mx)=>{const n=parseFloat(String(x==null?"":x).replace(/\s/g,"").replace(",","."));return isFinite(n)&&n>0?Math.min(n,mx||1e7):0},yz=(x,n)=>String(x==null?"":x).replace(/[\u0000-\u001f\u007f]+/g," ").trim().slice(0,n),fm=n=>(+n||0).toLocaleString("tr-TR",{maximumFractionDigits:3});
  /* gelen kod dışarıdandır: yalnız tanınan alanlar, sınırlı uzunlukla alınır */
  function temizU(x){x=x&&typeof x==="object"?x:{};const u={k:Object.prototype.hasOwnProperty.call(TUR,x.k)?x.k:"diger"};[["r",30],["a",80],["o",60],["mr",20],["by",20],["c",40],["s",40],["bc",80],["bm",120],["n",200]].forEach(([k,n])=>{const v=yz(x[k],n);if(v)u[k]=v});if(x.m==="h"||x.m==="l")u.m=x.m;
    [["e",1e3],["g",500],["b",1e5],["mk",1e3],["q",1e7]].forEach(([k,mx])=>{const v=say(x[k],mx);if(v)u[k]=v});if([0,1,2].includes(x.bs))u.bs=x.bs;if([1,2,3,4].includes(x.br))u.br=x.br;u.qb=BR.some(b=>b[0]===x.qb)?x.qb:TUR[u.k][2];return u}
  function temiz(x){x=x&&typeof x==="object"?x:{};return{v:1,no:yz(x.no,20),z:say(x.z,4e9)|0,f:yz(x.f,120),y:yz(x.y,80),t:yz(x.t,24),sp:yz(x.sp,40),ter:/^\d{4}-\d\d-\d\d$/.test(x.ter||"")?x.ter:"",tes:[0,1,2].includes(x.tes)?x.tes:0,adr:yz(x.adr,300),n:yz(x.n,500),u:(Array.isArray(x.u)?x.u:[]).slice(0,30).map(temizU)}}
  /* ---- kod ---- */
  const b64=b=>{let s="";b.forEach(x=>s+=String.fromCharCode(x));return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")},un64=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),x=>x.charCodeAt(0));
  const gec=async(b,A)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new A("deflate-raw"))).arrayBuffer());
  async function kodla(o){const b=new TextEncoder().encode(JSON.stringify(o));try{if(window.CompressionStream&&window.DecompressionStream)return"1"+b64(await gec(b,CompressionStream))}catch(e){}return"0"+b64(b)}
  async function coz(k){if(!/^[01][A-Za-z0-9_-]{4,12000}$/.test(k||""))throw new Error("kod");let b=un64(k.slice(1));if(k[0]==="1")b=await gec(b,DecompressionStream);if(b.length>6e4)throw new Error("uzun");return JSON.parse(new TextDecoder().decode(b))}
  const sade=o=>{const r={};Object.keys(o).forEach(k=>{const v=o[k];if(v===""||v===0&&k!=="bs"&&k!=="tes"||v==null)return;r[k]=Array.isArray(v)?v.map(sade):v});return r};
  window.SIPFIS={kodla,coz,temiz,TUR,urunYaz:u=>urunYaz(u)};
  if(!$("form"))return;

  /* ---- yazıya dökme ---- */
  const olcu=u=>u.o||[u.e?fm(u.e)+(u.g?"+"+fm(u.g)+"+"+fm(u.g):""):"",u.b?fm(u.b):""].filter(Boolean).join(" × ")+(u.e||u.b?" cm":"");
  const baski=u=>u.r?"":u.bs===2?"Yeni baskı"+(u.br?", "+u.br+" renk":"")+(u.bc?" ("+u.bc+")":"")+(u.bm?": "+u.bm:""):u.bs===1?"Önceki baskının aynısı"+(u.bm?": "+u.bm:""):u.bs===0?"Baskısız":"";
  const malz=u=>[u.m==="h"?"Hışır (HDPE)":u.m==="l"?"Naylon (LDPE)":"",u.c||""].filter(Boolean).join(", ");
  const cesit=u=>[u.mr,u.by,u.s].filter(Boolean).join(" ");
  const birim=u=>(BR.find(b=>b[0]===u.qb)||BR[0])[1].toLocaleLowerCase("tr");
  function urunYaz(u){return[TUR[u.k][0]+(cesit(u)?" "+cesit(u):""),u.r?"önceki işin aynısı ("+u.r+")":"",u.a,olcu(u),malz(u),u.mk?fm(u.mk)+" mikron":"",baski(u)].filter(Boolean).join(", ")}
  const trT=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(s||"");return m?m[3]+"."+m[2]+"."+m[1]:""},zT=z=>new Date(z*1000).toLocaleDateString("tr-TR",{day:"2-digit",month:"2-digit",year:"numeric"});

  /* ---- form ---- */
  let F=temiz({}),GEC=[],son=null;const LS="sipFis1";
  const kaydet=()=>{try{localStorage.setItem(LS,JSON.stringify(F))}catch(e){}},ust=["f","y","t","sp","ter","adr","n"];
  const SB={mr:"Çeşit",by:"Boy",s:"Çeşit",m:"Malzeme",c:"Renk",bs:"Baskı"},sec=(ad,L,v,i)=>'<p class="gy">'+SB[ad]+'</p><div class="sc" data-s="'+ad+'" data-i="'+i+'">'+L.map(x=>{const[a,b]=Array.isArray(x)?x:[x,x];return'<button type="button" data-v="'+E(a)+'" aria-pressed="'+(v===a)+'">'+E(b)+'</button>'}).join("")+'</div>';
  const kutu=(i,k,y,v,o)=>'<label class="a"><span>'+y+'</span><input data-i="'+i+'" data-k="'+k+'" value="'+E(v==null?"":v)+'" '+(o||"")+'></label>',SY='inputmode="decimal" autocomplete="off" maxlength="9"';
  const vr=n=>n?String(n).replace(".",","):"";
  function kart(u,i){const A=TUR[u.k][1].split(" "),v=x=>A.includes(x);let h='<div class="ur" data-kart="'+i+'"><header>'+TUR[u.k][3]+'<h3>'+E(TUR[u.k][0])+(u.r?'<small>'+E([u.a,olcu(u),cesit(u)].filter(Boolean).join(", "))+' · '+E(u.r)+' ile aynı</small>':"")+'</h3><button type="button" class="sil" data-sil="'+i+'">Çıkar</button></header>';
    if(!u.r){
      if(v("mr"))h+=sec("mr",MR,u.mr,i)+sec("by",BY,u.by,i)+(u.mr==="Kendi baskımız"?kutu(i,"bm","Baskıda yazacak marka",u.bm,'maxlength="120"'):"");
      if(v("s"))h+=sec("s",ST,u.s,i);
      if(v("tarif"))h+='<label class="a"><span>Ürünü anlatın</span><textarea data-i="'+i+'" data-k="n" maxlength="200" placeholder="Cinsi, ölçüsü, rengi, kalınlığı">'+E(u.n||"")+'</textarea></label>';
      if(v("olc3"))h+='<div class="i3">'+kutu(i,"e","En (cm)",vr(u.e),SY)+kutu(i,"g","Yan körük (cm)",vr(u.g),SY+' placeholder="yoksa boş"')+kutu(i,"b","Boy (cm)",vr(u.b),SY)+'</div>';
      if(v("olc2"))h+='<div class="i2">'+kutu(i,"e","En (cm)",vr(u.e),SY)+kutu(i,"b","Boy (cm)",vr(u.b),SY)+'</div>';
      if(v("m"))h+=sec("m",MZ,u.m||"",i);
      if(v("c")){const dg=u.c!=null&&u.c!==""&&!RK.slice(0,4).includes(u.c)||u._dc;h+=sec("c",RK,dg?"Diğer":u.c,i)+(dg?kutu(i,"c","Hangi renk?",u.c||"",'maxlength="40"'):"")}
      if(v("mk"))h+=kutu(i,"mk",'Kalınlık (mikron) <i>(bilmiyorsanız boş bırakın)</i>',vr(u.mk),SY);
      if(v("bs"))h+=sec("bs",BS.map((b,j)=>[String(j),b]),u.bs==null?"":String(u.bs),i)+(u.bs===2?'<div class="i2">'+'<label class="a"><span>Kaç renk?</span><select data-i="'+i+'" data-k="br"><option value="">Seçin</option>'+[1,2,3,4].map(n=>'<option'+(u.br===n?" selected":"")+'>'+n+'</option>').join("")+'</select></label>'+kutu(i,"bc","Hangi renkler?",u.bc,'maxlength="80"')+'</div>'+kutu(i,"bm","Baskıda yazacak marka",u.bm,'maxlength="120"')+'<p class="ip">Baskı görselinizi fişi gönderdiğiniz WhatsApp sohbetine ekleyin.</p>':"")}
    h+='<div class="i2">'+kutu(i,"q","Miktar",vr(u.q),SY)+'<label class="a"><span>Birim</span><select data-i="'+i+'" data-k="qb">'+BR.map(b=>'<option value="'+b[0]+'"'+(u.qb===b[0]?" selected":"")+'>'+b[1]+'</option>').join("")+'</select></label></div><p class="uy'+(uyar(u)?"":" gz")+'" data-uy="'+i+'">Baskılı ürünlerde en az sipariş miktarımız 200 kg’dır. Daha az miktar için sizi arayıp bilgi veririz.</p>';
    if(!v("tarif")||u.r)h+=kutu(i,"n","Not <i>(isteğe bağlı)</i>",u.n,'maxlength="200"');return h+'</div>'}
  const uyar=u=>(u.bs===1||u.bs===2)&&u.qb==="kg"&&u.q>0&&u.q<200;
  function ciz(){$("urL").innerHTML=F.u.map(kart).join("");$("tpY").textContent=F.u.length?"Başka ürün eklemek için seçin.":"Eklemek istediğiniz ürünü seçin.";
    const G=GEC.map((g,i)=>[g,i]).filter(([g])=>!F.u.some(u=>u.r===g.r&&u.o===g.o));$("gec").classList.toggle("gz",!G.length);
    $("gecL").innerHTML=G.map(([g,i])=>'<button type="button" class="es" data-gec="'+i+'">'+TUR[g.k][3]+'<span><b>'+E(TUR[g.k][0]+(g.a?" · "+g.a:""))+'</b><small>'+E([olcu(g),cesit(g),malz(g)].filter(Boolean).join(", ")||g.r)+'</small></span><b class="ek">Aynısından ekle</b></button>').join("");
    document.querySelectorAll("#tes button").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.v===F.tes));$("adrW").classList.toggle("gz",F.tes===1);$("adrY").textContent=F.tes===2?"Ambar adı ve varış şehri":"Teslim adresi";kaydet()}
  function yerlestir(){ust.forEach(k=>$(k).value=F[k]||"")}
  const git=i=>{const k=document.querySelector('[data-kart="'+i+'"]');if(k)k.scrollIntoView({behavior:"smooth",block:"start"})};
  $("tp").innerHTML=Object.keys(TUR).map(k=>'<button type="button" data-tur="'+k+'">'+TUR[k][3]+E(TUR[k][0])+'</button>').join("");
  $("form").addEventListener("click",e=>{const t=e.target.closest("button");if(!t)return;const d=t.dataset,k=t.parentNode.dataset;$("hata").classList.add("gz");
    if(d.tur){F.u.push(temizU({k:d.tur}));ciz();git(F.u.length-1)}
    else if(d.gec!=null){const g=Object.assign({},GEC[+d.gec]);F.u.push(g);ciz();git(F.u.length-1)}
    else if(d.sil!=null){const u=F.u[+d.sil];if((u.q||u.e||u.n)&&!confirm(TUR[u.k][0]+" fişten çıkarılsın mı?"))return;F.u.splice(+d.sil,1);ciz()}
    else if(t.closest("#tes")){F.tes=+d.v;ciz()}
    else if(k.s){const u=F.u[+k.i],v=d.v;if(k.s==="bs"){if(u.bs===+v)delete u.bs;else u.bs=+v}else if(k.s==="c"){const on=t.getAttribute("aria-pressed")==="true";u._dc=!on&&v==="Diğer";u.c=on||u._dc?"":v}else u[k.s]=u[k.s]===v?"":v;ciz()}});
  $("form").addEventListener("input",e=>{const t=e.target,d=t.dataset;t.classList.remove("hatali");if(ust.includes(t.id))F[t.id]=t.value;
    else if(d.k){const u=F.u[+d.i];u[d.k]=["e","g","b","mk","q"].includes(d.k)?say(t.value):d.k==="br"?+t.value||undefined:t.value;const w=document.querySelector('[data-uy="'+d.i+'"]');if(w)w.classList.toggle("gz",!uyar(u))}kaydet()});
  function eksik(){const H=[],w=(el,m)=>{if(el)el.classList.add("hatali");H.push([el,m])};
    if(!F.f.trim())w($("f"),"Firma adını yazın.");if(!F.y.trim())w($("y"),"Yetkili adını yazın.");if(F.t.replace(/\D/g,"").length<10)w($("t"),"Telefon numaranızı yazın.");
    if(!F.u.length)w($("tpW"),"En az bir ürün ekleyin.");
    F.u.forEach((u,i)=>{const q=k=>document.querySelector('[data-kart="'+i+'"] [data-k="'+k+'"]'),s=k=>document.querySelector('[data-kart="'+i+'"] [data-s="'+k+'"]'),ad=TUR[u.k][0]+": ",A=TUR[u.k][1];
      if(!u.r){if(/olc/.test(A)){if(!u.e)w(q("e"),ad+"eni yazın.");if(!u.b)w(q("b"),ad+"boyu yazın.")}if(/mr/.test(A)&&!u.mr)w(s("mr"),ad+"çeşidini seçin.");if(/by/.test(A)&&!u.by)w(s("by"),ad+"boyunu seçin.");if(A==="s"&&!u.s)w(s("s"),ad+"çeşidini seçin.");if(A==="tarif"&&!(u.n||"").trim())w(q("n"),"Diğer ürün: ne istediğinizi yazın.");if(/bs/.test(A)&&u.bs==null)w(s("bs"),ad+"baskılı mı, baskısız mı seçin.")}
      if(!u.q)w(q("q"),ad+"miktarı yazın.")});
    if(F.tes===0&&!F.adr.trim())w($("adr"),"Teslim adresini yazın.");return H}
  $("hazir").onclick=async()=>{const H=eksik(),h=$("hata");if(H.length){h.textContent=H[0][1]+(H.length>1?" ("+H.length+" eksik var)":"");h.classList.remove("gz");const el=H[0][0];if(el){el.scrollIntoView({behavior:"smooth",block:"center"});if(el.focus)setTimeout(()=>el.focus({preventScroll:true}),350)}return}
    const T=temiz(F);T.z=Math.floor(Date.now()/1000);T.no=F.no||noYap();F.no=T.no;kaydet();goster(T,true)};
  const noYap=()=>{const d=new Date(),p=n=>String(n).padStart(2,"0"),H="ABCDEFGHJKLMNPRSTUVYZ23456789",r=crypto.getRandomValues(new Uint8Array(3));return"SF-"+String(d.getFullYear()).slice(2)+p(d.getMonth()+1)+p(d.getDate())+"-"+[...r].map(x=>H[x%H.length]).join("")};

  /* ---- A4 fiş ---- */
  function qr(t){try{const q=new window.QRLib(-1,1);q.addData(t);q.make();const n=q.getModuleCount();let d="";for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c)){const b=c;while(c<n&&q.isDark(r,c))c++;d+="M"+(b+2)+" "+(r+2)+"h"+(c-b)+"v1h-"+(c-b)+"z"}return'<svg viewBox="0 0 '+(n+4)+' '+(n+4)+'" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="'+d+'"/></svg>'}catch(e){return""}}
  function fisHtml(T,url){const B=!T,sat=[],bos=n=>"&nbsp;".repeat(n||1),Z=x=>'<span class="cz"></span>'+x;T=T||temiz({});
    T.u.forEach((u,i)=>sat.push('<tr><td class="o1">'+(i+1)+'</td><td><b>'+E(TUR[u.k][0])+'</b>'+(cesit(u)?"<br>"+E(cesit(u)):"")+(u.r?"<br>"+E(u.r)+" ile aynı":"")+(u.a?"<br><small>"+E(u.a)+"</small>":"")+'</td><td>'+E(olcu(u))+'</td><td>'+(u.mk?E(fm(u.mk))+" µ":"")+'</td><td>'+E(malz(u))+'</td><td>'+E(baski(u)||(u.bm||""))+'</td><td class="mk">'+E(fm(u.q))+" "+E(birim(u))+'</td><td>'+E(u.n||"")+'</td></tr>'));
    while(sat.length<(B?8:5))sat.push("<tr>"+"<td>&nbsp;</td>".repeat(8)+"</tr>");
    return'<div class="fs"><div class="h"><img src="siparis/logo-mag.png" alt="MAG AMBALAJ"><div class="o">SİPARİŞ FİŞİ</div><div class="q">'+(url?qr(url):"")+'</div></div>'
      +'<table class="bl"><tr><td>Firma</td><td colspan="3">'+E(T.f)+'</td></tr><tr><td>Yetkili</td><td>'+E(T.y)+'</td><td>Telefon</td><td>'+E(T.t)+'</td></tr><tr><td>Fiş no</td><td>'+E(T.no)+'</td><td>Tarih</td><td>'+(T.z?E(zT(T.z)):"")+'</td></tr><tr><td>Sizin sipariş no</td><td>'+E(T.sp)+'</td><td>İstenen teslim</td><td>'+E(trT(T.ter))+'</td></tr></table>'
      +'<table class="kl"><colgroup><col style="width:4.5%"><col style="width:20%"><col style="width:14%"><col style="width:8.5%"><col style="width:13%"><col style="width:16%"><col style="width:11%"><col style="width:13%"></colgroup><tr><th>No</th><th>Ürün</th><th>Ölçü (en, körük, boy)</th><th>Kalınlık</th><th>Malzeme, renk</th><th>Baskı</th><th>Miktar</th><th>Not</th></tr>'+sat.join("")+'</table>'
      +'<table class="bl"><tr><td>Teslimat</td><td colspan="3">'+(B?TES.map(Z).join(bos(6)):E(TES[T.tes])+(T.adr&&T.tes!==1?": "+E(T.adr):""))+'</td></tr>'+(B?'<tr><td>Adres</td><td colspan="3"></td></tr>':"")+'<tr><td>Not</td><td colspan="3" style="height:'+(B?70:40)+'px">'+E(T.n)+'</td></tr></table>'
      +'<div class="im"><div><b>Siparişi veren (ad soyad, kaşe, imza)</b>'+E(T.y)+'</div><div><b>MAG AMBALAJ doldurur</b>İş emri no:<br>Onay:</div></div>'
      +'<div class="dn">Bu fiş sipariş talebidir; fiyat ve teslim tarihi MAG AMBALAJ onayıyla kesinleşir.'+(B?" Ürün türü: rulo, atlet, el geçme, kulplu, torba, çöp torbası, streç. Baskı: baskısız, önceki baskının aynısı ya da yeni baskı.":"")+'<br><b>MAG AMBALAJ</b> · Cumhuriyet Mah. Meclis Cad. No: 62, Silivri / İstanbul · Tel: '+TELY+' · WhatsApp: '+WAY+' · magambalaj.com</div></div>'}
  function olcekle(){const k=$("kg"),i=$("kgI").firstElementChild;if(!i||!k.offsetWidth)return;const s=Math.min(1,k.clientWidth/794);$("kgI").style.transform="scale("+s+")";$("kgI").style.width="794px";k.style.height=Math.ceil(i.offsetHeight*s)+"px"}
  window.addEventListener("resize",olcekle);
  const adres=()=>location.origin+location.pathname;
  function mesaj(T,url){return["*MAG AMBALAJ SİPARİŞ FİŞİ*","Fiş no: "+T.no,"Firma: "+T.f,"Yetkili: "+T.y+", "+T.t,T.sp?"Sizin sipariş no: "+T.sp:"",""].filter((x,i)=>x||i===5).concat(T.u.map((u,i)=>(i+1)+") "+urunYaz(u)+" → *"+fm(u.q)+" "+birim(u)+"*"+(u.n&&!(u.k==="diger"&&!u.r)?" (not: "+u.n+")":u.n?": "+u.n:"")),["","Teslimat: "+TES[T.tes]+(T.adr&&T.tes!==1?", "+T.adr:""),T.ter?"İstenen teslim: "+trT(T.ter):null,T.n?"Not: "+T.n:null,"","Fişin tamamı:",url].filter(x=>x!==null)).join("\n")}
  async function goster(T,yeni){const url=adres()+"#f="+await kodla(sade(T));son={T,url};
    $("form").classList.add("gz");$("alt").classList.add("gz");$("son").classList.remove("gz");$("ust").textContent=yeni?"Kontrol edin ve gönderin.":T.f+" · "+T.no;$("sonH").textContent=yeni?"Fişiniz hazır. Göndermek için yeşil düğmeye dokunun.":"";$("sonH").classList.toggle("gz",!yeni);
    $("kgI").innerHTML=fisHtml(T,url.length<1500?url:"");$("sonB").innerHTML=(yeni?'<button type="button" class="b ye" data-y="wa">WhatsApp ile MAG AMBALAJ’a gönder</button>':"")+'<button type="button" class="b ik" data-y="pdf">PDF olarak paylaş ya da indir</button><button type="button" class="b gr" data-y="yaz">Yazdır</button>'+(yeni?'<button type="button" class="b gr" data-y="don">Geri dön ve düzelt</button><button type="button" class="b gr" data-y="sifir">Yeni fiş doldur</button>':"");olcekle();window.scrollTo(0,0);
    const im=$("kgI").querySelector("img");if(im&&!im.complete)im.onload=olcekle}
  const betik=u=>new Promise((ok,no)=>{const s=document.createElement("script");s.src=u;s.integrity=CDN[u];s.crossOrigin="anonymous";s.onload=ok;s.onerror=()=>no(new Error("yüklenemedi"));document.head.appendChild(s)});
  async function pdf(b){const y=b.textContent;b.disabled=true;b.textContent="PDF hazırlanıyor…";let k;
    try{if(!window.html2canvas||!window.jspdf)await Promise.all(Object.keys(CDN).map(betik));k=document.createElement("div");k.style.cssText="position:absolute;left:-10000px;top:0;width:794px";k.innerHTML=$("kgI").innerHTML;document.body.appendChild(k);
      const cv=await html2canvas(k.firstElementChild,{scale:2.4,backgroundColor:"#fff",logging:false}),d=new window.jspdf.jsPDF({unit:"mm",format:"a4",compress:true}),oran=Math.min(210/cv.width,297/cv.height);d.addImage(cv.toDataURL("image/jpeg",.9),"JPEG",(210-cv.width*oran)/2,0,cv.width*oran,cv.height*oran);
      const T=son&&son.T,ad=("Siparis Fisi "+(T?T.no+" "+T.f:"bos")).replace(/[^\wğüşöçıİĞÜŞÖÇ .-]+/g," ").slice(0,70).trim()+".pdf";d.setProperties({title:"MAG AMBALAJ Sipariş Fişi"+(T?" "+T.no:""),subject:T?"MAGSIPFIS1":"",keywords:T?son.url.split("#f=")[1]:""});
      const f=new File([d.output("blob")],ad,{type:"application/pdf"});if(/Android|iPhone|iPad/i.test(navigator.userAgent)&&navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:ad})}catch(e){if(e.name!=="AbortError")indir(f)}}else indir(f)}
    catch(e){alert("PDF hazırlanamadı. İnternetinizi kontrol edip yeniden deneyin ya da «Yazdır»ı kullanın.")}if(k)k.remove();b.disabled=false;b.textContent=y}
  const indir=f=>{const a=document.createElement("a");a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)};
  $("sonB").addEventListener("click",e=>{const b=e.target.closest("button"),y=b&&b.dataset.y;if(!y)return;
    if(y==="wa"){window.open("https://wa.me/"+WA+"?text="+encodeURIComponent(mesaj(son.T,son.url)),"_blank","noopener");$("sonH").textContent="WhatsApp açıldı. Mesajı orada gönderince siparişiniz bize ulaşır."+(son.T.u.some(u=>u.bs===2)?" Baskı görselinizi de aynı sohbete ekleyin.":"")}
    else if(y==="pdf")pdf(b);else if(y==="yaz")window.print();
    else if(y==="don"){$("son").classList.add("gz");$("form").classList.remove("gz");$("alt").classList.remove("gz");$("ust").textContent="Doldurun, bize gönderin."}
    else if(y==="sifir"){if(!confirm("Yeni bir fiş açılsın mı? Bu fişteki ürünler silinir, firma bilgileriniz kalır."))return;F=temiz({f:F.f,y:F.y,t:F.t,adr:F.adr,tes:F.tes});yerlestir();ciz();$("son").classList.add("gz");$("form").classList.remove("gz");$("alt").classList.remove("gz");$("ust").textContent="Doldurun, bize gönderin.";window.scrollTo(0,0)}});

  /* ---- açılış ---- */
  async function ac(){const h=location.hash;
    if(h==="#bos"){son=null;$("form").classList.add("gz");$("alt").classList.add("gz");$("son").classList.remove("gz");$("sonH").classList.add("gz");$("ust").textContent="Yazdırıp elle doldurmak için";$("kgI").innerHTML=fisHtml(null,adres());$("sonB").innerHTML='<button type="button" class="b" data-y="yaz">Yazdır</button><button type="button" class="b ik" data-y="pdf">PDF olarak paylaş ya da indir</button>';olcekle();return}
    const m=/^#([mf])=(.+)$/.exec(h);
    if(m&&m[1]==="f"){try{return await goster(temiz(await coz(m[2])),false)}catch(e){$("form").classList.add("gz");$("alt").classList.add("gz");$("son").classList.remove("gz");$("sonH").classList.remove("iy");$("sonH").textContent="Fiş açılamadı. Bağlantı eksik kopyalanmış olabilir; mesajdaki bağlantının tamamını açın.";return}}
    try{const s=JSON.parse(localStorage.getItem(LS)||"null");if(s)F=temiz(s)}catch(e){}
    if(m)try{const g=temiz(await coz(m[2]));GEC=g.u.filter(u=>u.r);if(g.f&&F.f&&F.f!==g.f&&F.u.length)F=temiz({});["f","y","t"].forEach(k=>{if(g[k]&&!F[k])F[k]=g[k]})}catch(e){}
    yerlestir();ciz()}
  window.addEventListener("hashchange",()=>location.reload());ac();
})();
