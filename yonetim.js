/* yonetim.js — (v243) 🛡️ YÖNETİCİ PANELİ: tam ekran, tek yerden yönetim (yalnız yönetici)
   Kabuk index.html #dPano içinde. Sayfalar:
     Özet (pano.js) · Kişiler (burada: arama, süzgeç, kişi kartı) · Oturumlar (veri: oturum.js) · Geçmiş (islem.js + çöp kutusu + denetim: app.js) · Ayarlar (kartlar: ayarlar.js)
   Üstteki arama kutusu her şeyi arar: kişi, iş emri, müşteri, stok, bölüm, ayar.
   yonAc(sayfa, arg): "ozet" | "kisi" (arg: uid) | "otr" | "gec" (arg: "cop" | "den" | uid) | "ayar" (arg: kart adı).
   Kişi kartındaki düğme ve kutuların işi app.js'te (#ulist üzerinden: data-u, data-iz, data-izreset) ve oturum.js'tedir (data-otrk, data-otrh). */
(function(){
  const d=$("dPano");if(!d)return;
  const q$=(s,k)=>(k||d).querySelector(s),qa=(s,k)=>[...(k||d).querySelectorAll(s)],kc=s=>String(s==null?"":s).toLocaleLowerCase("tr").trim();
  let say="ozet",K={},sec="",kF="hepsi",oF="hepsi",BL=null,blZ=0;

  /* ---------- kabuk ---------- */
  function goster(s){say=s;qa("[data-ys]").forEach(x=>x.classList.toggle("hide",x.dataset.ys!==s));qa("[data-yp]").forEach(b=>{const on=b.dataset.yp===s;b.classList.toggle("on",on);b.setAttribute("aria-current",on?"page":"false")});
    $("ynG").scrollTop=0;$("pnZaman").classList.toggle("hide",s!=="ozet");$("pnYn").classList.toggle("hide",s!=="ozet")}
  window.yonAc=function(s,arg){if(!isAdmin())return;s=s||"ozet";
    if(window.taslakIptal)taslakIptal();document.querySelectorAll("dialog[open]").forEach(x=>{if(x!==d)try{x.close()}catch(e){}});
    if(!d.open){d.showModal();try{document.activeElement&&document.activeElement.blur()}catch(e){}}
    otrYon.izle();araKapat();goster(s);
    if(s==="ozet"){if(window.panoCiz)panoCiz();if(window.panoGoster)panoGoster()}
    if(s==="kisi"){if(arg){const sz=arg[0]==="#";sec=sz?"":arg;kF=sz?arg.slice(1):"hepsi";$("ynKQ").value="";$("ynKR").value=""}else if(matchMedia("(max-width:900px)").matches)sec="";kisiler_();kullanicilar();bildirimler()}
    if(s==="otr")oturumlar();
    if(s==="gec"){const alt=arg==="cop"||arg==="den"?arg:"is";gecSec(alt,alt==="is"?arg:null)}
    if(s==="ayar")ayarSec(arg||null)};
  d.addEventListener("close",()=>{otrYon.birak();araKapat()});
  d.addEventListener("click",e=>{const t=e.target,b=t.closest("[data-yp]");if(b){yonAc(b.dataset.yp);return}
    const h=t.closest("[data-yd]");if(h){if(h.dataset.yd==="duy")$("bdDuy").click();else mesajYaz();return}
    if(!t.closest(".ynQ"))araKapat()});
  window.ynRozet=o=>{Object.keys(o).forEach(k=>{const r=q$('[data-ynr="'+k+'"]');if(r)r.textContent=o[k]||""})};
  async function mesajYaz(uid){if(!window.mesajAc)return;await mesajAc("yeni");if(!uid)return;const c=document.querySelector('#msjKisi [data-uid="'+uid+'"]');if(c){document.querySelectorAll("#msjKisi [data-uid]").forEach(x=>x.checked=false);c.checked=true;c.closest("label").scrollIntoView({block:"center"});const m=$("msjM");if(m)m.focus()}}

  /* ---------- 👥 KİŞİLER ---------- */
  const RENK={"Ekstruder Operatörü":"#b45309","Matbaa Operatörü":"#7c3aed","Kesim Operatörü":"#0e7490","Sevkiyat Sorumlusu":"#ca8a04","Depo Görevlisi":"#15803d","Muhasebe":"#2563eb"};
  const bas=a=>String(a||"?").replace(/[^\p{L}\p{N} ]/gu,"").trim().split(/\s+/).slice(0,2).map(x=>x[0]||"").join("").toLocaleUpperCase("tr")||"?";
  const ajan=k=>k.kullanici==="magajan",g7=7*864e5;
  const durum=u=>{const k=K[u]||{};if(k.onay!==true)return{t:"Onay bekliyor",c:"kr"};if(otrYon.acikMi(u))return{t:"Şu an açık",c:"ye"};const s=otrYon.sonGor(u);return s?{t:otrYon.zm(s),c:Date.now()-s>g7?"tu":""}:{t:"Hiç girmedi",c:"tu"}};
  async function bildirimler(){if(BL&&Date.now()-blZ<120000)return;try{const x=await bilIstek("/liste",{});BL=new Set((x.liste||[]).map(a=>a.uid));blZ=Date.now();kisiler_()}catch(e){}}
  const SUZ=[["hepsi","Hepsi",()=>true],["onay","Onay bekleyen",(k)=>k.onay!==true],["cev","Şu an açık",(k,u)=>otrYon.acikMi(u)],["yon","Yöneticiler",k=>k.yonetici===true],["yok","7 gündür girmeyen",(k,u)=>k.onay===true&&!ajan(k)&&Date.now()-otrYon.sonGor(u)>g7],["kur","Telefonuna kurmamış",(k,u)=>k.onay===true&&!ajan(k)&&!!window.kurTelefonda&&!kurTelefonda(otrYon.liste(u))],["bil","Telefon bildirimi kapalı",(k,u)=>k.onay===true&&!ajan(k)&&!!BL&&!BL.has(u)]];
  window.ynKul=v=>{K=v||{};if(d.open){if(say==="kisi")kisiler_();if(say==="otr")oturumlar()}};
  window.ynOtr=()=>{if(!d.open)return;if(say==="kisi")kisiler_();else if(say==="otr")oturumlar();else if(say==="ozet"&&window.panoCiz)panoCiz()};
  function kisiler_(){const ids=Object.keys(K);
    {const r=$("ynKR"),v=r.value,h='<option value="">Bütün roller</option>'+ROLLER.map(x=>`<option${x===v?" selected":""}>${esc(x)}</option>`).join("");if(r._h!==h){r._h=h;r.innerHTML=h}}
    const kf=SUZ.filter(s=>s[0]==="hepsi"||s[0]===kF||ids.some(u=>s[2](K[u],u)));
    $("ynKF").innerHTML=kf.map(s=>{const n=ids.filter(u=>s[2](K[u],u)).length;return`<button type="button" data-kf="${s[0]}" class="${s[0]===kF?"on":""}${s[0]==="onay"&&n?" kr":""}">${s[1]} <b>${n}</b></button>`}).join("");
    const q=kc($("ynKQ").value),r=$("ynKR").value,f=SUZ.find(s=>s[0]===kF)[2];
    const L=ids.filter(u=>f(K[u],u)&&(!r||K[u].rol===r)&&(!q||q.split(/\s+/).every(w=>kc([K[u].ad,K[u].kullanici,K[u].rol,K[u].yonetici?"yönetici":""].join(" ")).includes(w))))
      .sort((a,b)=>(K[a].onay===true?1:0)-(K[b].onay===true?1:0)||(otrYon.acikMi(b)?1:0)-(otrYon.acikMi(a)?1:0)||String(K[a].ad||"").localeCompare(String(K[b].ad||""),"tr"));
    $("ynKL").innerHTML=L.map(u=>{const k=K[u],x=durum(u),n=otrYon.liste(u).length;
      return`<button type="button" class="ynK${u===sec?" on":""}" data-kisi="${esc(u)}"><span class="ynAv" style="background:${RENK[k.rol]||"#475569"}">${esc(bas(k.ad))}</span><span class="ynKa"><b>${esc(k.ad||"?")}</b><small>${esc(k.rol||"Rol yok")}${k.yonetici?" · 🛡️ Yönetici":""}${u===user.uid?" · siz":""}</small></span><span class="ynKd ${x.c}"><i class="ynD${x.c==="ye"?" on":""}"></i>${esc(x.t)}<small>${n?"📱 "+n:""}${BL&&!ajan(k)&&k.onay===true?(BL.has(u)?" 🔔":" 🔕"):""}</small></span></button>`}).join("")||'<p class="ynBos">Aramaya uyan kişi yok.</p>';
    if(sec&&!K[sec])sec="";if(!sec&&!matchMedia("(max-width:900px)").matches&&L.length)sec=L[0],q$('[data-kisi="'+CSS.escape(sec)+'"]',$("ynKL")).classList.add("on");
    $("yn2").classList.toggle("acik",!!sec);kart()}
  const acik=new Set();
  /* kişi kartı: #ulist içinde tek .uw; açık bölümler ve odak korunur */
  function kart(){const ul=$("ulist"),u=sec,k=K[u];if(!k){ul.innerHTML='<p class="ynBos">Soldan bir kişi seçin.</p>';ul._h="";return}
    const self=u===user.uid,ana=u===ANA_UID,kor=ana&&!self,x=durum(u),L=otrYon.liste(u),da=`data-u="${esc(u)}" data-ad="${esc(k.ad||"")}"`;
    const rol=(ROLLER.includes(k.rol)?ROLLER:[k.rol].concat(ROLLER)).filter(Boolean).map(r=>`<option${r===k.rol?" selected":""}>${esc(r)}</option>`).join("");
    const bl=(t,ad,ic)=>`<details class="ynBl" data-bl="${t}"${acik.has(t)?" open":""}><summary>${ad}</summary><div>${ic}</div></details>`;
    let h=`<div class="uw" data-uid="${esc(u)}"><button type="button" class="ynB ynGeri" data-kisigeri="1">‹ Kişiler</button>
      <div class="ynKb"><span class="ynAv b" style="background:${RENK[k.rol]||"#475569"}">${esc(bas(k.ad))}</span><div><h3>${esc(k.ad||"?")}</h3><small>@${esc(k.kullanici||"-")} · ${esc(k.rol||"Rol yok")}${k.yonetici?" · 🛡️ Yönetici":""}${ana?" · 👑 Ana yönetici":""}</small><small class="ynKd ${x.c}"><i class="ynD${x.c==="ye"?" on":""}"></i>${k.onay===true?(x.c==="ye"?"Şu an programda":"Son görülme: "+esc(x.t)):"Onay bekliyor"}${BL&&!ajan(k)&&k.onay===true?(BL.has(u)?" · 🔔 telefonuna bildirim gidiyor":" · 🔕 telefon bildirimi kapalı"):""}${window.kurTelefonda&&!ajan(k)&&k.onay===true?(kurTelefonda(L)?" · 📲 telefonunda kurulu":" · 📲 telefonuna kurmamış"):""}</small></div></div>`;
    if(k.onay!==true)h+=`<div class="ynOn"><b>Bu kişi onayınızı bekliyor</b><label>Rolü<select ${da} data-f="rol">${rol}</select></label><div><button class="ynB ana" ${da} data-f="onay" data-v="true">✓ Onayla</button><button class="ynB kr" ${da} data-kul="${esc(k.kullanici||"")}" data-f="uyelik">Reddet ve sil</button></div></div>`;
    if(self)h+='<p class="ynAc">Bu sizin hesabınız. Ad, şifre ve bildirim ayarınız ⚙️ Ayarlar › Hesabım bölümünde.</p><button type="button" class="ynB" data-kisihes="1">👤 Hesabım</button>';
    else if(kor)h+='<p class="ynAc">🔒 Ana yönetici hesabı korumalıdır; rolü, şifresi ve yöneticiliği değiştirilemez.</p>';
    if(!self&&k.onay===true)h+=`<div class="ynHz">${user.uid===ANA_UID&&!window.KISI&&!kor?`<button type="button" class="ynB ana" data-kisigir="${esc(u)}">👁 Hesabına gir</button>`:""}<button type="button" class="ynB" data-kisimsj="${esc(u)}">✉️ Mesaj yaz</button>${kor?"":`<button type="button" class="ynB" data-davet="${esc(k.kullanici||"")}" data-dad="${esc(k.ad||"")}">📲 WhatsApp'tan davet et</button><button type="button" class="ynB" ${da} data-f="sifre">🔑 Yeni şifre ver</button>`}<button type="button" class="ynB" data-kisigec="${esc(u)}">🕘 Ne yaptı?</button></div>`;
    if(k.onay===true&&!ajan(k)&&window.VP)h+=`<button type="button" class="ynB" data-kisivrd="${esc(u)}" style="width:100%;text-align:left;margin:0 0 10px">🕘 Vardiya: <b>${esc(VP.kisiYaz(u))}</b> ›</button>`;
    if(!self&&!kor&&k.onay===true)h+=`<label class="ynRl">Rolü<select ${da} data-f="rol">${rol}</select></label>`;
    if(!self&&k.yonetici!==true&&k.onay===true)h+=izHtml(u,k);
    h+=bl("otr",`📱 Açık oturumlar <span>${L.length} cihaz</span>`,(L.length?L.map(([s,o])=>otrYon.satir(u,s,o,k.ad||"",false)).join(""):'<p class="ynAc">Kayıtlı cihaz yok.</p>')+(self||kor||!L.length?"":`<button type="button" class="ynB kr" data-otrh="${esc(u)}" data-ad="${esc(k.ad||"")}">🚪 Tüm cihazlardan çıkar</button><p class="ynAc">Şifresi değişmez. Kişi işten ayrıldıysa aşağıdan «Engelle» deyin.</p>`));
    if(!self&&!kor&&k.onay===true)h+=bl("hsp","⚠️ Hesap işlemleri",`<div class="ynHz"><button class="ynB" ${da} data-f="yonetici" data-v="${!k.yonetici}">${k.yonetici?"Yöneticiliği al":"🛡️ Yönetici yap"}</button><button class="ynB kr" ${da} data-f="onay" data-v="false">⛔ Engelle</button><button class="ynB kr" ${da} data-kul="${esc(k.kullanici||"")}" data-f="uyelik">🗑 Üyeliği kaldır</button></div><p class="ynAc">Engellenen kişi giremez, «Onayla» diyene kadar kapalı kalır. Üyelik kaldırılırsa hesap silinir; yaptığı kayıtlar durur.</p>`);
    h+="</div>";
    if(ul._h===h)return;if(ul._u===u&&ul.contains(document.activeElement)&&document.activeElement.tagName==="SELECT")return;ul._h=h;ul._u=u;ul.innerHTML=h}
  $("ulist").addEventListener("toggle",e=>{const t=e.target.dataset&&e.target.dataset.bl;if(t){e.target.open?acik.add(t):acik.delete(t);$("ulist")._h=""}},true);
  $("ulist").addEventListener("change",()=>{$("ulist")._h=""});
  $("ynKQ").oninput=$("ynKR").onchange=()=>kisiler_();
  d.addEventListener("click",e=>{const t=e.target,B=s=>t.closest(s);let b;
    if(b=B("[data-kf]")){kF=b.dataset.kf;kisiler_()}
    else if(b=B("#ynKL [data-kisi]")){sec=b.dataset.kisi;kisiler_();if(matchMedia("(max-width:900px)").matches)$("ynG").scrollTop=0;else q$(".ynSag").scrollTop=0}
    else if(b=B("[data-kisigir]")){kisiGir(b.dataset.kisigir,(K[b.dataset.kisigir]||{}).ad||"")}
    else if(b=B("[data-kisivrd]"))VP.kisi(b.dataset.kisivrd);
    else if(B("[data-kisigeri]")){sec="";kisiler_()}
    else if(B("[data-kisihes]"))ayarAc2("hes");
    else if(b=B("[data-kisimsj]"))mesajYaz(b.dataset.kisimsj);
    else if(b=B("[data-kisigec]"))yonAc("gec",b.dataset.kisigec);
    else if(b=B("[data-of]")){oF=b.dataset.of;oturumlar()}
    else if(b=B("[data-yg]"))gecSec(b.dataset.yg);
    else if(b=B("[data-yk]")){const k=b.dataset.yk;if(k==="spf")sipFormAyar();else if(k==="sml")sipMailAyar();else{d.close();if(k==="adr")adrTamAc();else if(k==="mak")makPanelAc();else if(k==="grn")bilGit({git:"granul"});else if(k==="yz")yzAc()}}
    else if(B("#ynAG"))ayarSec(null)});
  function ayarAc2(k){d.close();ayarAc(k)}

  /* ---------- 📱 OTURUMLAR ---------- */
  function oturumlar(){const T=[];Object.keys(otrYon.hepsi()).forEach(u=>otrYon.liste(u).forEach(([s,o])=>T.push({u,s,o,ad:(K[u]||{}).ad||"(silinmiş kişi)"})));
    const esk=x=>!otrYon.cevrim(x.o)&&(+x.o.son||0)<Date.now()-30*864e5,F=[["hepsi","Bütün cihazlar",()=>true],["ac","Şu an açık",x=>otrYon.cevrim(x.o)],["esk","30 gündür kullanılmayan",esk]];
    const ne=T.filter(esk).length;$("ynOF").innerHTML=F.map(f=>`<button type="button" data-of="${f[0]}" class="${f[0]===oF?"on":""}">${f[1]} <b>${T.filter(f[2]).length}</b></button>`).join("")+(ne?`<button type="button" class="kr" data-otreski="30">🧹 Eskileri kapat (${ne})</button>`:"");
    const q=kc($("ynOQ").value),L=T.filter(x=>F.find(f=>f[0]===oF)[2](x)&&(!q||q.split(/\s+/).every(w=>kc(x.ad+" "+(x.o.cihaz||"")+" "+((K[x.u]||{}).rol||"")).includes(w)))).sort((a,b)=>(otrYon.cevrim(b.o)?1:0)-(otrYon.cevrim(a.o)?1:0)||(+b.o.son||0)-(+a.o.son||0));
    $("ynOL").innerHTML=L.map(x=>otrYon.satir(x.u,x.s,x.o,x.ad,true)).join("")||'<p class="ynBos">Oturum yok.</p>'}
  $("ynOQ").oninput=oturumlar;

  /* ---------- 🕘 GEÇMİŞ ---------- */
  function gecSec(a,kisi){qa("[data-yg]").forEach(b=>b.classList.toggle("on",b.dataset.yg===a));$("ynGecmis").classList.toggle("hide",a!=="is");$("ynCop").classList.toggle("hide",a!=="cop");$("ynDen").classList.toggle("hide",a!=="den");
    if(a==="is"&&window.islemGecmisi)islemGecmisi.sayfa(kisi||"",kisi&&K[kisi]?K[kisi].ad:"");if(a==="cop")copListele();if(a==="den")denListele()}

  /* ---------- ⚙️ AYARLAR ---------- */
  function ayarSec(k){const L=$("ynAyL");L.querySelectorAll(".ynC").forEach(c=>{c.open=c.dataset.ay===k});L.classList.toggle("tek",!!k);$("ynAG").classList.toggle("hide",!k);$("ynAF").classList.toggle("hide",!!k);$("ynKisa").classList.toggle("hide",!!k);$("ynG").scrollTop=0;
    if(!k){$("ynAQ").value="";ayarSuz();durumlar()}}
  $("ynAyL").addEventListener("click",e=>{const s=e.target.closest("summary");if(!s||!s.parentNode.classList.contains("ynC"))return;e.preventDefault();const c=s.parentNode;ayarSec(c.open?null:c.dataset.ay)});
  $("ynAyL").addEventListener("toggle",e=>{const c=e.target;if(c.open&&c.classList.contains("ynC")&&window.ayarYukle)ayarYukle(c)},true);
  function ayarSuz(){const q=kc($("ynAQ").value);$("ynAyL").querySelectorAll(".ynC").forEach(c=>c.classList.toggle("hide",!!q&&!q.split(/\s+/).every(w=>c.dataset.ara.includes(w))))}
  $("ynAQ").oninput=ayarSuz;
  async function durumlar(){const g=p=>db.ref(p).once("value").then(s=>s.val()).catch(()=>null),[s,o,v,y,sb]=await Promise.all([g("ayarlar/stokSayim"),g("ayarlar/gunOzet"),g("vardiya/plan"),g("ayarlar/yedek"),g("ayarlar/sabahOzet")]);
    const yaz=(k,t,c)=>{const e=q$('[data-ay="'+k+'"] [data-dur]');if(e){e.textContent=t;e.className=c||""}};
    yaz("say",window.sayimOzet?sayimOzet(s):"",s&&s.acik===false?"":"ye");yaz("ozs",sb&&sb.acik===false?"Kapalı":"Hafta içi "+((sb&&sb.saat)||"08:45"),sb&&sb.acik===false?"":"ye");yaz("ozt",o&&o.acik===false?"Kapalı":"Her akşam "+((o&&o.saat)||"18:30"),o&&o.acik===false?"":"ye");
    {const n=Object.keys(v||{}).length;yaz("vrd",n?n+" kişi tanımlı":"Henüz tanımlanmadı",n?"ye":"kr")}yaz("yed",y&&y.zaman?"Son: "+otrYon.zm(+y.zaman):"Yedek yok",y&&y.zaman?"ye":"kr");if(BL)yaz("sun",BL.size+" kişinin telefonunda çalışıyor","ye")}

  /* ---------- 🔍 HER ŞEYİ ARA ---------- */
  let IS=null,ST=null,isZ=0;
  const BOL=[["is","İş emirleri","fiş yeni iş"],["etiket","Etiket","etiketi yapılmayan yapılan bas"],["uretim","Üretim","ekstruder matbaa baskı kesim depo"],["sev","Sevkiyat","hazır ürün araç şoför teslim"],["dos","Dosyalar","onaylanan irsaliye arşiv"],["tah","Tahsilat","para çek ödeme"],["tal","Talimatlar",""],["stok","Stok & sipariş","malzeme tedarikçi"],["granul","Granül","granülcü"],["rap","Raporlar","excel"],["mak","Makineler","arıza bakım verim"],["yz","Yapay zekâ","rota öneri"]];
  const SYF=[["ozet",null,"Özet","günün durumu"],["kisi",null,"Kişiler","kullanıcı hesap rol izin şifre davet"],["otr",null,"Oturumlar","cihaz telefon çıkış"],["gec",null,"İşlem geçmişi","geri al kim ne yaptı"],["gec","cop","Çöp kutusu","silinen geri yükle"],["gec","den","Denetim kaydı","silme şifre"]];
  async function veri(){if(IS&&Date.now()-isZ<120000)return;isZ=Date.now();try{const[a,b]=await Promise.all([db.ref("isEmirleri").once("value"),db.ref("stokKalem").once("value")]);IS=a.val()||{};ST=b.val()||{};ara()}catch(e){IS=IS||{};ST=ST||{}}}
  function ara(){const el=$("ynQR"),q=kc($("ynQ").value);if(!q){araKapat();return}
    const W=q.split(/\s+/),u=(...a)=>{const t=kc(a.join(" "));return W.every(w=>t.includes(w))},G=[];
    const ek=(b,L,f)=>{if(L.length)G.push(`<div class="ynQb">${b}${L.length>6?" · ilk 6 / "+L.length:""}</div>`+L.slice(0,6).map(f).join(""))},sat=(v,ik,a,b)=>`<button type="button" data-ara='${esc(JSON.stringify(v))}'><i>${ik}</i><span><b>${esc(a)}</b><small>${esc(b||"")}</small></span></button>`;
    ek("Kişiler",Object.keys(K).filter(x=>u(K[x].ad,K[x].kullanici,K[x].rol)),x=>sat(["kisi",x],"👤",K[x].ad||"?",(K[x].rol||"")+" · "+durum(x).t));
    if(IS)ek("İş emirleri",Object.keys(IS).filter(x=>IS[x]&&u(IS[x].no,IS[x].musteri,IS[x].isAdi,IS[x].stok)).sort((a,b)=>(IS[a].aktarildi?1:0)-(IS[b].aktarildi?1:0)||(+IS[b].eklenmeTarihi||0)-(+IS[a].eklenmeTarihi||0)),x=>{const e=IS[x];return sat(["is",e.no],"📋",(e.no||"-")+" · "+(e.musteri||"-"),(e.iptal?"İptal":e.aktarildi?"Sevkiyata geçti / Dosyalarda":String(ASL[e.asama]||e.asama))+(e.isAdi&&e.isAdi!=="-"?" · "+e.isAdi:""))});
    else G.push('<div class="ynQb">İş emirleri aranıyor…</div>');
    try{if(window.musteriListe)ek("Müşteriler",musteriListe().filter(x=>u(x.ad)),x=>sat(["mus",x.key],"🏢",x.ad,"Müşteri kartını aç"))}catch(e){}
    if(ST)ek("Stok",Object.keys(ST).filter(x=>ST[x]&&u(ST[x].ad,ST[x].kategori,ST[x].ebat,ST[x].kalite)),x=>sat(["stok",ST[x].ad],"📦",ST[x].ad+(ST[x].ebat?" · "+ST[x].ebat:""),(ST[x].kategori||"")+" · "+mevTxt(Object.assign({id:x},ST[x]))));
    const AY=qa("#ynAyL .ynC").filter(c=>u(c.dataset.ara,"ayar")).map(c=>["ayar",c.dataset.ay,q$("summary b",c).textContent,q$("summary small",c).textContent]);
    ek("Panel ve ayarlar",SYF.filter(s=>u(s[2],s[3])).concat(AY),s=>sat(["syf",s[0],s[1]],s[0]==="ayar"?"⚙️":"🛡️",s[2],s[3]));
    ek("Bölümler",BOL.filter(b=>u(b[1],b[2])),b=>sat(["bol",b[0]],"➡️",b[1],"Bölüme git"));
    el.innerHTML=G.join("")||'<div class="ynQb">«'+esc($("ynQ").value.trim())+'» bulunamadı</div>';el.classList.remove("hide")}
  function araKapat(){$("ynQR").classList.add("hide")}
  $("ynQ").onfocus=()=>{veri();if($("ynQ").value.trim())ara()};
  $("ynQ").oninput=ara;
  $("ynQ").onkeydown=e=>{const L=qa("#ynQR button");if(e.key==="Escape"&&$("ynQ").value){e.preventDefault();e.stopPropagation();$("ynQ").value="";araKapat()}else if(e.key==="Enter"&&L.length){e.preventDefault();L[0].click()}else if(e.key==="ArrowDown"&&L.length){e.preventDefault();L[0].focus()}};
  $("ynQR").onkeydown=e=>{if(e.key!=="ArrowDown"&&e.key!=="ArrowUp")return;const L=qa("#ynQR button"),i=L.indexOf(document.activeElement);e.preventDefault();const n=i+(e.key==="ArrowDown"?1:-1);if(n<0)$("ynQ").focus();else if(L[n])L[n].focus()};
  $("ynQR").onclick=e=>{const b=e.target.closest("[data-ara]");if(!b)return;const v=JSON.parse(b.dataset.ara);araKapat();$("ynQ").value="";
    if(v[0]==="kisi")return yonAc("kisi",v[1]);if(v[0]==="syf")return yonAc(v[1],v[2]);
    d.close();
    if(v[0]==="is")qrIsle(v[1],1);
    else if(v[0]==="mus"){musAc();setTimeout(()=>musteriDetay(v[1]),350)}
    else if(v[0]==="stok"){bilGit({git:"stok"});const y=()=>{sTabSet("kal");const k=sKalem.find(x=>x.ad===v[1]);if(k){const g=$("sGrs").querySelector('[data-g="'+sGrup(k)+'"]');if(g)g.click()}$("sq").value=v[1];stokListele()};setTimeout(y,900)}
    else bilGit({git:v[1]})};
})();
