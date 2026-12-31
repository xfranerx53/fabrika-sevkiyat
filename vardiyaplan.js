/* vardiyaplan.js — (v261) 🕘 VARDİYALAR: kim gündüz, kim gece (sahibin isteği 25.12.2026)
   Veri: vardiya/ayar {sablon/{id}:{ad,bas,bit}, sessiz, haftalik} · vardiya/plan/{uid} (biçim: vardiya.js başı). Hesap vardiya.js'teki vrdT ile yapılır; bildirim sunucusu aynı hesabı kullanır.
   1) Yönetici: tahta (Yönetici Paneli › Ayarlar › Vardiyalar): hafta hafta, bölüm bölüm; tek dokunuşla gündüz/gece, haftalık değişim, izin, saatler, «kendilerine bildir».
      Bu haftada seçim KALICI düzendir. v268: GELECEK haftada seçim Pazartesi'den itibaren kalıcıdır (bu haftanın kalan günleri eski vardiyayla plan.o'ya yazılır); daha ileri haftalarda yalnız o haftayı değiştirir.
      Her hafta onay ve hatırlatmalar: vardiyahafta.js.
   2) Çalışan: Üretim / Sevkiyat ekranında «Vardiyanız» satırı; vardiya bitmeden 1 saat önce «not bırakın» şeridi.
   3) window.VP: sayım hatırlatması (sayim.js), Makineler (fabrika.js) ve Kişiler (yonetim.js) buradan sorar.
   Vardiyası tanımlanmamış kişi hiçbir şeyden etkilenmez. Oturum açık/kapalı takibi (vardiya/ayar/acik) ayrı bir konudur: vardiya.js. */
(function(){
  const $=i=>document.getElementById(i),DK=60000,GMS=864e5,GN=["Pzt","Sal","Çar","Per","Cum","Cmt","Paz"],AY=["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
  const BL=[["ekstruder","Ekstruder","Ekstruder Operatörü"],["baski","Matbaa","Matbaa Operatörü"],["kesim","Kesim","Kesim Operatörü"],["sevk","Sevkiyat","Sevkiyat Sorumlusu"],["ofis","Ofis, depo ve yönetim",null]];
  const P={ay:null,ben:undefined,tum:null},T=()=>window.vrdT,pad=n=>String(n).padStart(2,"0"),E=s=>esc(s==null?"":s);
  const gunB=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d},ekle=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n),pzt=d=>ekle(d,-((d.getDay()+6)%7)),key=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
  const hm=n=>pad(Math.floor(n/60)%24)+":"+pad(n%60),ikon=v=>v.b>=17*60||v.b<5*60?"🌙":"☀️",saatli=v=>ikon(v)+" "+(/^\d/.test(v.ad)?v.ad:v.ad+" "+hm(v.b)+"–"+hm(v.t)),kisa=v=>ikon(v)+" "+v.ad;
  const gun=(p,d)=>p&&P.ay?T().vardiyaGun(p,P.ay,d):null;
  /* t anındaki vardiya {ad,b,t,pb,pt} ya da null; pay = başlamadan kaç dk önce sayılsın */
  function simdiki(p,t,pay){if(!p||!P.ay)return null;const b=gunB(t);for(const i of[-1,0,1]){const D=ekle(b,i),v=gun(p,D);if(!v)continue;const pb=+new Date(D.getFullYear(),D.getMonth(),D.getDate(),0,v.b),pt=+new Date(D.getFullYear(),D.getMonth(),D.getDate()+(v.t<=v.b?1:0),0,v.t);if(t>=pb-(pay||0)*DK&&t<pt)return Object.assign({pb,pt},v)}return null}
  /* bir haftanın özeti: [{v,g:[0..6]}] */
  function hafta(p,pz){const L=[];for(let i=0;i<7;i++){const v=gun(p,ekle(pz,i));if(!v)continue;const x=L.find(y=>y.v.ad===v.ad&&y.v.b===v.b);x?x.g.push(i):L.push({v,g:[i]})}return L}
  const gunYaz=g=>g.length>2&&g[g.length-1]-g[0]===g.length-1?GN[g[0]]+"–"+GN[g[g.length-1]]:g.map(i=>GN[i]).join(", ");
  const haftaYaz=(p,pz)=>hafta(p,pz).map(x=>saatli(x.v)+" ("+gunYaz(x.g)+")").join(" · ");
  const duzen=p=>[p.d1,p.d2,p.d3].filter(Boolean),sira=(p,pz)=>{const L=duzen(p),m=/^(\d+)-(\d+)-(\d+)$/.exec(p.r||""),r=pzt(m?new Date(+m[1],m[2]-1,+m[3]):pz);return L.length?((Math.round((pz-r)/(7*GMS))%L.length)+L.length)%L.length:0};
  const sab=()=>Object.entries((P.ay&&P.ay.sablon)||{}).map(([id,s])=>{const v=T().girdi(P.ay,id);return v?{id,v,s}:null}).filter(Boolean).sort((a,b)=>(ikon(a.v)==="🌙")-(ikon(b.v)==="🌙")||a.v.b-b.v.b);
  /* haftalık değişimde karşılığı: gündüz ↔ gece */
  const karsi=id=>{const S=sab(),x=S.find(s=>s.id===id);if(!x)return null;const y=S.find(s=>s.id!==id&&ikon(s.v)!==ikon(x.v))||S.find(s=>s.id!==id);return y?y.id:null};

  /* ====================== DİNLEME ====================== */
  let kim=null,refs=[];
  function dur(){refs.forEach(r=>r.off());refs=[];P.ay=null;P.ben=undefined;P.tum=null;kim=null;["vpBen","vpSon"].forEach(i=>{const e=$(i);if(e)e.remove()})}
  function dinle(){const u=typeof user!=="undefined"&&user&&rec&&rec.onay===true?user.uid:null;if(u!==kim){dur();if(u){kim=u;
      const d=(y,f)=>{const r=db.ref(y);refs.push(r);r.on("value",s=>{f(s.val());serit();if(window.sayimCiz)sayimCiz();tahtaCiz()},()=>{})};
      d("vardiya/ayar",v=>P.ay=v||{});d("vardiya/plan/"+u,v=>P.ben=v);if(isAdmin()){d("vardiya/plan",v=>P.tum=v||{});db.ref("kullanicilar").once("value").then(s=>{const v=s.val()||{},A={};Object.keys(v).forEach(k=>{if(v[k]&&v[k].ad)A[v[k].ad]=k});P.adlar=A}).catch(()=>{})}}}
    if(u)serit()}
  const adPlan=kim=>{const u=kim&&P.adlar&&P.tum&&P.adlar[String(kim).replace(/\s*\([^)]*\)$/,"")];return u&&P.tum[u]};
  window.VP={/* v285: şu anki vardiyamın başladığı an (4 saat önceden sayılır; v288: 05:10'da basan 08:15'çinin düğmesi yeniden çıkıyordu); vardiyam yoksa ya da mesai dışıysa 0 */ benimBas:()=>{const s=P.ben&&P.ay?simdiki(P.ben,Date.now(),240):null;return s?s.pb:0},/* v268: giriş yapanın vardiyası (mesai esnek: 3 saat pay) */ benimId:()=>{const p=P.ben;if(!p||!P.ay)return null;const t=Date.now(),s=simdiki(p,t,180)||simdiki(p,t-180*DK)||gun(p,gunB(t)),x=sab().find(z=>s?z.v.ad===s.ad:z.id===p.d1);return x?x.id:null},
    /* kişinin t anındaki vardiyasının başladığı an */ basi:(t,kim)=>{const p=adPlan(kim),w=p&&(simdiki(p,t,60)||simdiki(p,t-60*DK));return w?w.pb:null},
    benim:()=>P.ay&&P.ben?P.ben:null,hazir:()=>!!P.ay&&P.ben!==undefined,onda:(p,t,pay)=>!!simdiki(p,t,pay),simdiki,gun,tum:()=>P.tum,saatli,kisa,sab,haftaYaz,kisi:u=>kisiAc(u,pzt(gunB(Date.now()))),
    /* Kişiler sayfası satırı */ kisiYaz:u=>{const p=P.tum&&P.tum[u];if(!p||!P.ay)return"Vardiyasız";return haftaYaz(p,pzt(gunB(Date.now())))||"Bu hafta çalışmıyor"},
    /* bir kayıt saatinin vardiyası (verim ayrımı) */ saatin:(t,kim)=>{const u=kim&&P.adlar&&P.tum&&P.adlar[String(kim).replace(/\s*\([^)]*\)$/,"")],w=u&&P.tum[u]&&(simdiki(P.tum[u],t,60)||simdiki(P.tum[u],t-60*DK)),z=w&&sab().find(s=>s.v.ad===w.ad);if(z)return z.id;const d=new Date(t),m=d.getHours()*60+d.getMinutes(),x=sab().find(s=>s.v.t>s.v.b?m>=s.v.b&&m<s.v.t:m>=s.v.b||m<s.v.t);return x?x.id:null},
    /* şu an vardiyada olanlar */ simdi:async()=>{if(!isAdmin()||!P.tum||!P.ay)return"";const[K,GL,GE]=(await Promise.all([db.ref("kullanicilar").once("value"),db.ref("vardiya/geldi").once("value").catch(()=>null),db.ref("vardiya/gelis").orderByKey().limitToLast(2).once("value").catch(()=>null)])).map(y=>(y&&y.val())||{}),t=Date.now(),G={},/* v288: 👷 takip ekranıyla aynı: vardiyadaki İLK basış */gl=u=>{const s=simdiki(P.tum[u],t),e=s&&(GE[key(new Date(s.pb))]||{})[u],z=+(e&&e.z)||GL[u]&&+GL[u].z;return z&&t-z<16*36e5?" ("+new Date(z).toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"})+" geldi)":""};let ad="";
      Object.keys(P.tum).forEach(u=>{const k=K[u],v=k&&k.onay===true&&simdiki(P.tum[u],t);if(!v)return;ad=saatli(v);const b=(BL.find(x=>x[2]===k.rol)||BL[4])[1];(G[b]=G[b]||[]).push((k.ad||"?")+gl(u))});
      return Object.keys(G).length?"<b>🕘 Şu an vardiyada"+(ad?" · "+E(ad):"")+"</b><br>"+BL.filter(b=>G[b[1]]).map(b=>E(b[1])+": <b>"+E(G[b[1]].join(", "))+"</b>").join(" · "):Object.keys(P.tum).length?"🕘 Şu an vardiyada kimse görünmüyor.":""}};

  /* ====================== ÇALIŞANIN EKRANI ====================== */
  const LB=()=>"vpBen_"+kim;
  function benYaz(){const p=P.ben;if(!p||!P.ay)return"";const t=Date.now(),b=gunB(t),pz=pzt(b),s=simdiki(p,t,60),v=s||gun(p,b),o=p.o&&p.o[key(b)],bu=hafta(p,pz),y=hafta(p,ekle(pz,7)),ay=L=>L.map(x=>saatli(x.v)).join(" / ");
    let h="🕘 "+(v?"Vardiyanız: <b>"+E(saatli(v))+"</b>":o==="izin"?"Bugün <b>izinlisiniz</b>":"Bugün çalışma gününüz değil"+(bu.length?" · bu hafta <b>"+E(ay(bu))+"</b>":""));
    if(y.length&&ay(y)!==ay(bu))h+=" · gelecek hafta <b>"+E(ay(y))+"</b>";return h}
  let notBak=0,notVar=false;
  function sonYaz(){const p=P.ben;if(!p||!opRol()||window.KISI)return"";const t=Date.now(),v0=simdiki(p,t),v1=v0&&v0.pt-t<=60*DK?null:simdiki(p,t-60*DK),v=v1&&v1.pt<=t?v1:v0; /* v267: mesai uzayabilir → şerit bitişten sonra 1 saat daha durur */if(!v||v.pt-t>60*DK){notVar=false;notBak=0;return""}
    if(t-notBak>4*DK){notBak=t;db.ref("vardiyaTeslim").orderByChild("z").startAt(v.pb).once("value").then(s=>{const x=s.val()||{};notVar=Object.keys(x).some(k=>x[k]&&x[k].uid===kim);serit()}).catch(()=>{});if(!notVar)return""}
    return notVar?"":'<div class="srt mavi"><div><b>Vardiyanızın bitişi: '+hm(v.t)+"</b><br>Sonraki vardiyaya makinenin durumunu yazın.</div><button type=\"button\" class=\"btn b2 sm\" data-vpnot=\"1\">🔁 Not yaz</button></div>"}
  window.vpNot=()=>{notVar=true;serit()};
  function serit(){if(!kim)return;const yer=opRol()?$("pUr"):sofor()?$("pSevk"):null;if(!yer)return;
    let h=P.ay&&P.ben!==undefined?benYaz():"";if(P.ay&&P.ben!==undefined)try{h?localStorage.setItem(LB(),h):localStorage.removeItem(LB())}catch(e){}else try{h=localStorage.getItem(LB())||""}catch(e){}
    const koy=(id,cls,ic)=>{let e=$(id);if(!ic){if(e)e.remove();return}if(!e){e=document.createElement("div");e.id=id;if(cls)e.className=cls;yer.insertBefore(e,yer.firstChild)}else if(e.parentNode!==yer)yer.insertBefore(e,yer.firstChild);if(e._h!==ic){e._h=ic;e.innerHTML=ic}};
    koy("vpSon","",sonYaz());koy("vpBen","vpBen",h)}
  document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("[data-vpnot]")){const b=$("uTeslim");if(b)b.click()}});
  window.vpTahtaCiz=()=>tahtaCiz();
  window.vrdOzet=()=>benYaz().replace(/<[^>]+>/g,"");

  /* ====================== YÖNETİCİ: TAHTA ====================== */
  let KUL={},W=null,kap=null,acik=false;
  const LD="vpDeg",deg=()=>{try{return JSON.parse(localStorage.getItem(LD)||"[]")}catch(e){return[]}},degYaz=L=>{try{L.length?localStorage.setItem(LD,JSON.stringify(L)):localStorage.removeItem(LD)}catch(e){}},degEkle=u=>{const L=deg();if(!L.includes(u)){L.push(u);degYaz(L)}};
  const adi=u=>(KUL[u]&&(KUL[u].ad||KUL[u].kullanici))||"?",buHafta=()=>pzt(gunB(Date.now())),ileri=()=>+W>+buHafta(),gelecek=()=>+W===+ekle(buHafta(),7);
  const hAd=d=>{const s=ekle(d,6);return d.getDate()+(d.getMonth()!==s.getMonth()?" "+AY[d.getMonth()]:"")+"–"+s.getDate()+" "+AY[s.getMonth()]};
  const hEk=()=>{const n=Math.round((W-buHafta())/(7*GMS));return n===0?"Bu hafta":n===1?"Gelecek hafta":n+" hafta sonra"};
  window.vardiyaTahta=async function(K){if(!isAdmin()||!K)return;kap=K;W=ekle(buHafta(),window.vpHafta?7:0);window.vpHafta=0;acik=true;K.innerHTML='<div class="mut" style="padding:6px">Yükleniyor…</div>';
    try{KUL=(await db.ref("kullanicilar").once("value")).val()||{};if(!P.tum)P.tum=(await db.ref("vardiya/plan").once("value")).val()||{};
      if(!P.ay||!sab().length){const S={gunduz:{ad:"Gündüz",bas:"08:15",bit:"19:15"},gece:{ad:"Gece",bas:"19:15",bit:"08:15"}};await db.ref("vardiya/ayar/sablon").set(S);P.ay=Object.assign({},P.ay,{sablon:S})}}
    catch(e){K.innerHTML='<div class="err">Yüklenemedi: '+E(errText(e))+'</div>';return}
    K.innerHTML='<div class="vpH"><button type="button" class="ynB" data-vp="hg" aria-label="Önceki hafta">◀</button><div id="vpW"></div><button type="button" class="ynB" data-vp="hi" aria-label="Sonraki hafta">▶</button></div><div id="vpA"></div><div id="vpD"></div><div id="vpL"></div>'
      +'<details class="ynKu" id="vpSaat"><summary>⏰ Vardiya saatleri <small id="vpSaO"></small></summary><div id="vpSaI"></div></details>'
      +'<details class="ynKu"><summary>🔔 Vardiyaya göre bildirim</summary><label class="vpC"><input type="checkbox" data-vpa="sessiz"><span><b>Vardiyada olmayanın telefonu iş bildirimiyle çalmasın</b><small>Bildirim silinmez, programdaki 🔔 listesinde durur. Mesaj, arıza ve duyuru her zaman gider.</small></span></label><label class="vpC"><input type="checkbox" data-vpa="haftalik"><span><b>Haftalık vardiya bildirimleri</b><small>Size: Cuma 10:00, 14:00, 18:00 ve Cumartesi 10:00, 13:00, 15:30’da «gelecek haftayı ayarlayın» (onaylayınca susar). Çalışanlara: Cumartesi 16:00’da kendi vardiyası.</small></span></label><label class="vpC"><input type="checkbox" data-vpa="gelHat"><span><b>«Vardiyaya geldim» hatırlatması</b><small>Vardiya başladıktan 15 dakika sonra, düğmeye henüz basmamış operatöre bir kez gider.</small></span></label></details>';
    saatCiz();tahtaCiz()};
  function ozet(u){const p=P.tum[u];if(!p)return'<i>Vardiyasız</i>';const L=hafta(p,W),s=[];
    if(!L.length)s.push("Bu hafta çalışmıyor");else if(L.length===1)s.push(gunYaz(L[0].g));else s.push(L.map(x=>ikon(x.v)+" "+gunYaz(x.g)).join(" · "));
    const iz=[];for(let i=0;i<7;i++)if(p.o&&p.o[key(ekle(W,i))]==="izin")iz.push(GN[i]);if(iz.length)s.push("🏖 "+iz.join(", ")+" izinli");
    const D=duzen(p);if(D.length>1){const n=T().girdi(P.ay,D[sira(p,ekle(W,7))]);if(n)s.push("🔁 sonraki hafta "+E(kisa(n)))}else{const n=hafta(p,ekle(W,7));if(n.length&&L.length&&n.map(x=>x.v.ad).join()!==L.map(x=>x.v.ad).join())s.push("⇄ gelecek hafta "+E(n.map(x=>kisa(x.v)).join(" / ")))}return s.join(" · ")}
  function tahtaCiz(){const K=kap;if(!K||!K.isConnected||!$("vpL")||!P.tum||!P.ay)return;const S=sab();
    $("vpW").innerHTML="<b>"+hAd(W)+"</b><small>"+hEk()+"</small>";K.querySelector('[data-vp="hg"]').disabled=!ileri();
    $("vpA").innerHTML='<p class="ynAc">'+(gelecek()?"Kişinin vardiyasına dokunun: <b>Pazartesi’den itibaren</b> geçerli olur, siz yeniden değiştirene kadar öyle kalır. Seçili olana yeniden dokunursanız kişi o hafta çalışmaz.":ileri()?"⚠️ Burada yaptığınız seçim <b>yalnız bu haftayı</b> değiştirir. Seçili olana yeniden dokunursanız kişi o hafta çalışmaz.":"Kişinin vardiyasına dokunun, hemen kaydedilir ve kalıcı olur. <b>Seçili olana yeniden dokunursanız vardiyası kalkar</b> (vardiyasız kişi her bildirimi alır). İzin, çalışma günü ve haftalık değişim için adına dokunun.")+"</p>";
    if(window.VH&&(gelecek()||[5,6,0].includes(new Date().getDay())))$("vpA").innerHTML+=VH.html(1);
    const dg=deg().filter(u=>KUL[u]);$("vpD").innerHTML=dg.length?'<div class="srt sari"><div><b>'+dg.length+" kişinin vardiyası değişti</b><br>"+E(dg.slice(0,4).map(adi).join(", "))+(dg.length>4?"…":"")+'</div><button type="button" class="btn b2 sm" data-vp="bil">📣 Kendilerine bildir</button><button type="button" class="srtX" data-vp="bilx" aria-label="Bildirme">✕</button></div>':"";
    const say=L=>S.map(s=>[s,L.filter(u=>P.tum[u]&&hafta(P.tum[u],W).some(x=>x.v.ad===s.v.ad)).length]).filter(x=>x[1]).map(x=>ikon(x[0].v)+" "+x[1]).join(" · ");
    const HU=Object.keys(KUL).filter(u=>KUL[u]&&KUL[u].onay===true&&KUL[u].kullanici!=="magajan");
    $("vpL").innerHTML=BL.map(b=>{const L=HU.filter(u=>(BL.find(x=>x[2]===KUL[u].rol&&!KUL[u].yonetici)||BL[4])===b).sort((a,c)=>adi(a).localeCompare(adi(c),"tr"));if(!L.length)return"";
      const don=(!ileri()||gelecek())&&S.length>1&&b[2]&&L.some(yerOlur);
      const ic=L.map(u=>{const h=P.tum[u]?hafta(P.tum[u],W).map(x=>x.v.ad):[];return'<div class="vpK"><button type="button" class="vpN" data-vp="ac" data-u="'+E(u)+'"><b>'+E(adi(u))+' <span>›</span></b><small>'+ozet(u)+'</small></button><div class="vpS">'+S.map(s=>'<button type="button" data-vp="sec" data-u="'+E(u)+'" data-s="'+E(s.id)+'" aria-pressed="'+h.includes(s.v.ad)+'" class="'+(h.includes(s.v.ad)?"on "+(ikon(s.v)==="🌙"?"ge":"gu"):"")+'">'+E(kisa(s.v))+'</button>').join("")+'</div></div>'}).join("");
      const bas='<b>'+E(b[1])+'</b> <small>'+(say(L)||"kimse seçilmedi")+'</small>';
      return b[2]?'<section class="vpB"><header><div>'+bas+'</div>'+(don?'<button type="button" class="ynB" data-vp="yer" data-b="'+b[0]+'">⇄ Yer değiştir</button>':"")+'</header>'+ic+'</section>':'<details class="vpB" id="vpOf"'+($("vpOf")&&$("vpOf").open?" open":"")+'><summary>'+bas+' <small>(isteğe bağlı)</small></summary>'+ic+'</details>'}).join("");
    K.querySelectorAll("[data-vpa]").forEach(c=>{c.checked=P.ay[c.dataset.vpa]!==false});$("vpSaO").textContent=S.map(s=>saatli(s.v)).join(" · ")}
  function saatCiz(){const S=sab();$("vpSaI").innerHTML='<p class="ynAc">Bitiş başlangıçtan küçükse vardiya gece yarısını geçer (19:15–08:15 gibi). Mesai uzarsa sorun olmaz: kişi, vardiyasından 1 saat önce ve 1 saat sonra da çalışıyor sayılır. Vardiya eklerseniz (üç vardiya, ofis saati…) kişilerin yanında o da çıkar.</p>'+S.map(s=>satir(s.id,s.s)).join("")+'<div class="ynHz"><button type="button" class="ynB" data-vp="sEkle">＋ Vardiya ekle</button><button type="button" class="ynB ana" data-vp="sKay">💾 Saatleri kaydet</button></div><div class="err" id="vpSaE"></div>'}
  const satir=(id,s)=>'<div class="vpSr" data-sid="'+E(id)+'"><input data-f="ad" maxlength="20" value="'+E(s.ad)+'" aria-label="Vardiya adı"><input type="time" data-f="bas" value="'+E(s.bas)+'" aria-label="Başlangıç"><input type="time" data-f="bit" value="'+E(s.bit)+'" aria-label="Bitiş"><button type="button" class="ynB kr" data-vp="sSil" aria-label="Vardiyayı sil">🗑</button></div>';
  async function saatKay(){const o={},H=$("vpSaE");H.textContent="";
    for(const r of document.querySelectorAll("#vpSaI .vpSr")){const f=n=>r.querySelector('[data-f="'+n+'"]').value.trim().slice(0,n==="ad"?20:5),s={ad:f("ad"),bas:f("bas"),bit:f("bit")};
      if(!s.ad)return void(H.textContent="Her vardiyanın adı olmalı.");if(!s.bas||!s.bit||s.bas===s.bit)return void(H.textContent="«"+s.ad+"» için başlangıç ve bitiş saatini yazın.");if(Object.values(o).some(x=>x.ad===s.ad))return void(H.textContent="İki vardiyanın adı aynı olamaz: "+s.ad);o[r.dataset.sid]=s}
    if(!Object.keys(o).length)return void(H.textContent="En az bir vardiya olmalı.");
    const kul=Object.keys(P.tum).filter(u=>{const p=P.tum[u];return duzen(p).concat(Object.values(p.o||{})).some(x=>x!=="izin"&&!/^\d/.test(x)&&!o[x])});if(kul.length)return void(H.textContent="Sildiğiniz vardiyada kişi var: "+kul.map(adi).join(", ")+". Önce onların vardiyasını değiştirin.");
    try{await db.ref("vardiya/ayar/sablon").set(o);iz("Vardiya saatleri",Object.values(o).map(s=>s.ad+" "+s.bas+"–"+s.bit).join(" · "));toast("✓ Vardiya saatleri kaydedildi");saatCiz()}catch(e){H.textContent=errText(e)}}
  const iz=(b,d,u)=>{try{denetimYaz("vardiya",b,d,"vardiya",u)}catch(e){}};
  /* planı yaz: eski tek günlük değişiklikler (2 haftadan eski) temizlenir */
  async function yaz(u,p,ne){const es=key(ekle(buHafta(),-14)),o={};Object.keys(p.o||{}).forEach(d=>{if(d>=es)o[d]=p.o[d]});
    const v={g:p.g,d1:p.d1,r:p.r,kim:ad().slice(0,100),zaman:firebase.database.ServerValue.TIMESTAMP};if(p.d2)v.d2=p.d2;if(p.d3)v.d3=p.d3;if(Object.keys(o).length)v.o=o;
    await db.ref("vardiya/plan/"+u).set(v);P.tum[u]=Object.assign({},v,{zaman:Date.now()});degEkle(u);iz(adi(u),ne||haftaYaz(P.tum[u],W||buHafta()),u);tahtaCiz()}
  /* v265: seçili düğmeye yeniden basınca boşa alınır (bu hafta: plan silinir, kişi vardiyasız olur · ileri hafta: yalnız o hafta çalışmaz). SON: silinen plan; yanlışlıkla basıldıysa yeniden seçince günleri, izinleri ve haftalık değişimi geri gelir. */
  const SON={};
  async function kaldir(u){const p=P.tum[u];await db.ref("vardiya/plan/"+u).remove();SON[u]=p;delete P.tum[u];degYaz(deg().filter(x=>x!==u));iz(adi(u),"vardiyası kaldırıldı",u);tahtaCiz()}
  async function sec(u,s,bosa){let p=P.tum[u];
    if(!p){if(ileri()&&!gelecek())return toast("Önce «Bu hafta» ya da «Gelecek hafta» sayfasından vardiyasını seçin.");p=SON[u];delete SON[u];if(!p||!duzen(p).every(x=>T().girdi(P.ay,x)))return yaz(u,{g:"12345",d1:s,r:key(buHafta())})}
    if(bosa&&!ileri())return kaldir(u);
    const o=Object.assign({},p.o),gunler=[0,1,2,3,4,5,6].map(i=>key(ekle(W,i)));
    /* haftanın bütün çalışma günleri izinliyse (boşa alınmış hafta) yeni seçim izinleri de kaldırır */
    const cg=gunler.filter((d,i)=>String(p.g).includes(String(i+1)));if(!bosa&&cg.length&&cg.every(d=>o[d]==="izin"))cg.forEach(d=>delete o[d]);
    if(bosa){gunler.forEach(d=>delete o[d]);cg.forEach(d=>o[d]="izin");return yaz(u,Object.assign({},p,{o}))}
    /* v268: gelecek hafta → Pazartesi'den itibaren kalıcı */
    if(gelecek()&&duzen(p).length===1&&p.d1!==s){const es=p.d1;[0,1,2,3,4,5,6].map(i=>key(ekle(buHafta(),i))).forEach((d,i)=>{const cal=String(p.g).includes(String(i+1));if(o[d]==="izin")return;if(!o[d]&&cal)o[d]=es;if(o[d]===s&&cal)delete o[d]});gunler.forEach(d=>{if(o[d]&&o[d]!=="izin")delete o[d]});return yaz(u,{g:p.g,d1:s,r:key(W),o})}
    if(ileri()){const L=duzen(p),as=L[sira(p,W)];gunler.forEach((d,i)=>{const cal=String(p.g).includes(String(i+1));if(o[d]==="izin"||!cal&&!o[d])return;if(as===s&&cal)delete o[d];else o[d]=s});return yaz(u,Object.assign({},p,{o}))}
    gunler.forEach(d=>{if(o[d]&&o[d]!=="izin")delete o[d]});
    let L=duzen(p);const i=sira(p,W);L=L.slice(i).concat(L.slice(0,i));if(L.length>1&&L.includes(s)){const j=L.indexOf(s);L=L.slice(j).concat(L.slice(0,j))}else L[0]=s;
    return yaz(u,{g:p.g,d1:L[0],d2:L[1],d3:L[2],r:key(W),o})}
  /* v267: ⇄ YER DEĞİŞTİR (sahibi: vardiyalar düzenli dönmüyor, bazen 2 haftada bir değişiyor). Bölümde gündüz ↔ gece bir dokunuşla yer değişir ve yeniden değiştirilene kadar öyle kalır.
     «Pazartesi'den»: bu haftanın kalan günleri eski vardiyayla plan.o'ya yazılır, kalıcı düzen (d1) yenisi olur; sunucu ve çalışan ekranı ek bir şey bilmeden doğru hesaplar.
     Her hafta kendiliğinden dönmesini isteyen, kişinin penceresindeki «🔁 Her hafta sırayla değişsin»i açar. */
  const yerOlur=u=>{const p=P.tum&&P.tum[u];return!!p&&duzen(p).length===1&&!!karsi(p.d1)};
  let YB=null;
  function yerAc(b){const bl=BL.find(x=>x[0]===b),L=Object.keys(P.tum).filter(u=>KUL[u]&&KUL[u].onay===true&&!KUL[u].yonetici&&KUL[u].rol===bl[2]&&yerOlur(u)).sort((a,c)=>adi(a).localeCompare(adi(c),"tr"));if(!L.length)return;YB=L;
    let d=$("dVpY");if(!d){d=document.createElement("dialog");d.id="dVpY";document.body.appendChild(d)}const ad_=id=>{const v=T().girdi(P.ay,id);return v?E(kisa(v)):"?"},pt=ekle(buHafta(),7);
    d.innerHTML='<h3 style="margin-bottom:6px">⇄ '+E(bl[1])+': gündüz ↔ gece</h3><div class="vpYl">'+L.map(u=>'<div><b>'+E(adi(u))+'</b><span>'+ad_(P.tum[u].d1)+" → "+ad_(karsi(P.tum[u].d1))+'</span></div>').join("")+'</div><p class="ynAc">Yeniden değiştirene kadar böyle kalır.</p>'
      +'<button type="button" class="btn b3" data-vp="yerP">📅 Pazartesi’den itibaren ('+pt.getDate()+" "+AY[pt.getMonth()]+')</button><button type="button" class="btn b2" data-vp="yerH">Hemen, bu haftadan itibaren</button><button type="button" class="btn b6" data-vp="yerX">Vazgeç</button>';if(!d.open)d.showModal()}
  async function yerYap(pazartesi){const bu=buHafta(),G=[0,1,2,3,4,5,6].map(i=>key(ekle(bu,i)));
    for(const u of YB||[]){const p=P.tum[u];if(!yerOlur(u))continue;const es=p.d1,ye=karsi(es),o=Object.assign({},p.o);
      G.forEach((d,i)=>{const cal=String(p.g).includes(String(i+1));if(o[d]==="izin")return;if(!pazartesi){delete o[d];return}if(!o[d]&&cal)o[d]=es;if(o[d]===ye&&cal)delete o[d]});
      await yaz(u,{g:p.g,d1:ye,r:key(pazartesi?ekle(bu,7):bu),o})}toast(pazartesi?"✓ Pazartesi'den itibaren yer değişecek":"✓ Yer değişti")}
  async function bildir(){const L=deg().filter(u=>KUL[u]&&P.tum[u]&&u!==user.uid);if(!L.length){degYaz([]);return tahtaCiz()}
    L.forEach(u=>{const p=P.tum[u],a=haftaYaz(p,buHafta()),b=haftaYaz(p,ekle(buHafta(),7));bil(["u_"+u],{t:"vardiya",ik:"🕘",b:"🕘 Vardiyanız belirlendi",m:"Bu hafta: "+(a||"çalışma yok")+(b!==a?"\nGelecek hafta: "+(b||"çalışma yok"):"")})});
    degYaz([]);tahtaCiz();toast("✓ "+L.length+" kişiye vardiyası bildirildi")}

  /* ---------- kişi penceresi: haftalık değişim, günler, izin ---------- */
  let F=null;
  async function kisiAc(u,pz){if(!isAdmin())return;if(!KUL[u])KUL=(await db.ref("kullanicilar").once("value")).val()||{};if(!P.tum||!sab().length)return toast("Vardiyalar yükleniyor, birazdan yeniden deneyin.");
    const p=P.tum[u],i=p?sira(p,pz):0;let L=p?duzen(p):[];L=L.slice(i).concat(L.slice(0,i));F={u,pz,L,g:p?String(p.g):"12345",o:Object.assign({},p&&p.o),var:!!p};
    let d=$("dVpK");if(!d){d=document.createElement("dialog");d.id="dVpK";document.body.appendChild(d);d.addEventListener("click",tikla);d.addEventListener("change",degis)}kisiCiz();if(!d.open)d.showModal();d.scrollTop=0}
  const Fp=()=>({g:F.g,d1:F.L[0],d2:F.L[1],d3:F.L[2],r:key(F.pz),o:F.o});
  function kisiCiz(){const S=sab(),k=KUL[F.u]||{},chip=(a,t,on,c)=>'<button type="button" '+a+' aria-pressed="'+!!on+'" class="'+(on?"on "+(c||"gu"):"")+'">'+t+'</button>',ge=v=>ikon(v)==="🌙"?"ge":"gu",don=F.L.length>1;
    $("dVpK").innerHTML='<div class="vpBas"><div><h3>'+E(k.ad||"?")+'</h3><small>'+E(k.rol||"")+(k.yonetici?" · Yönetici":"")+'</small></div><button type="button" class="ynX" data-fk="kapat" aria-label="Kapat">✕</button></div>'
      +'<b class="vpE">'+(don?hAd(F.pz)+" haftası":"Vardiyası")+(F.L.length?"":" <small>yok (boşta)</small>")+'</b><div class="vpS gen">'+S.map(s=>chip('data-fv="'+E(s.id)+'"',E(saatli(s.v)),F.L[0]===s.id,ge(s.v))).join("")+'</div>'
      +(S.length>1&&F.L.length?'<label class="vpC"><input type="checkbox" data-fd="1"'+(don?" checked":"")+'><span><b>🔁 Her hafta sırayla değişsin</b><small>'+(don?"Hafta hafta kendiliğinden döner.":"Bir hafta gündüz, bir hafta gece gibi.")+'</small></span></label>'+(don?[1,2].filter(i=>i<=F.L.length&&(i<2||S.length>2)).map(i=>'<label class="vpSl"><span>'+(i+1)+'. hafta</span><select data-fs="'+i+'">'+(i>1?'<option value="">— yok —</option>':"")+S.map(s=>'<option value="'+E(s.id)+'"'+(F.L[i]===s.id?" selected":"")+'>'+E(saatli(s.v))+'</option>').join("")+'</select></label>').join(""):""):"")
      +(F.L.length?'<b class="vpE">Çalıştığı günler</b><div class="vpG">'+GN.map((n,i)=>chip('data-fg="'+(i+1)+'"',n,F.g.includes(String(i+1)))).join("")+'</div><p class="ynAc" style="margin:6px 0 0">Gün, vardiyanın BAŞLADIĞI gündür: Cuma gecesi Cumartesi 08:15’te biter, «Cmt» açmak gerekmez.</p>':'<p class="ynAc">Vardiyası olmayan kişi hiçbir şeyden etkilenmez: iş bildirimleri her saatte gelir.</p>')
      +(F.L.length?'<b class="vpE">Tek günlük değişiklik <small>'+hAd(F.pz)+'</small></b><p class="ynAc">Güne dokundukça değişir: çalışıyor → izinli → öteki vardiya.</p><div class="vpG iki">'+GN.map((n,i)=>{const D=ekle(F.pz,i),x=F.o[key(D)],v=gun(Fp(),D);return'<button type="button" data-fo="'+i+'" class="'+(x?"oz ":"")+(v?"on "+ge(v):"")+'">'+n+' '+D.getDate()+'<small>'+(x==="izin"?"🏖 izinli":v?E(kisa(v)):"—")+'</small></button>'}).join("")+'</div>':"")
      +'<div class="err" id="vpKE"></div><button type="button" class="btn b3" data-fk="kay">💾 Kaydet</button>'+(F.var&&F.L.length?'<button type="button" class="btn b6 sm" data-fk="sil">Vardiyasını kaldır</button>':"")}
  function degis(e){const t=e.target;if(t.dataset.fd){F.L=t.checked?[F.L[0],karsi(F.L[0])]:[F.L[0]];kisiCiz()}else if(t.dataset.fs){const i=+t.dataset.fs;t.value?F.L[i]=t.value:F.L.splice(i);kisiCiz()}}
  async function tikla(e){const t=e.target,B=a=>t.closest("["+a+"]");let b;
    if(b=B("data-fv")){if(F.L[0]===b.dataset.fv)F.L=[];else F.L[0]=b.dataset.fv;if(F.L.length===2&&F.L[1]===F.L[0])F.L[1]=karsi(F.L[0]);kisiCiz()}
    else if(b=B("data-fg")){const x=b.dataset.fg;F.g=F.g.includes(x)?F.g.replace(x,""):(F.g+x).split("").sort().join("");kisiCiz()}
    else if(b=B("data-fo")){const i=+b.dataset.fo,k=key(ekle(F.pz,i)),cal=F.g.includes(String(i+1)),as=duzen(Fp())[sira(Fp(),F.pz)],dg=(cal?[undefined,"izin"]:[undefined]).concat(sab().map(s=>s.id).filter(x=>!cal||x!==as)),n=dg[(dg.indexOf(F.o[k])+1)%dg.length];n?F.o[k]=n:delete F.o[k];kisiCiz()}
    else if(b=B("data-fk")){const d=$("dVpK"),H=$("vpKE");if(b.dataset.fk==="kapat")return d.close();
      if(b.dataset.fk==="sil"||!F.L[0]){if(!F.var)return d.close();b.disabled=true;try{await kaldir(F.u);d.close();toast("✓ "+adi(F.u)+" artık vardiyasız")}catch(x){b.disabled=false;H.textContent=errText(x)}return}
      if(!F.g)return void(H.textContent="En az bir çalışma günü seçin.");b.disabled=true;
      try{await yaz(F.u,Fp());d.close();toast("✓ Kaydedildi: "+adi(F.u));if(window.ynKul&&KUL)try{$("ulist")._h=""}catch(x){}}catch(x){b.disabled=false;H.textContent=errText(x)}}}

  document.addEventListener("click",async e=>{const b=e.target.closest&&e.target.closest("[data-vp]");if(!b||b.disabled)return;const k=b.dataset.vp;
    try{if(k==="hi"){if(W-buHafta()<8*7*GMS)W=ekle(W,7);tahtaCiz()}else if(k==="hg"){if(ileri())W=ekle(W,-7);tahtaCiz()}
      else if(k==="sec"){const bosa=b.classList.contains("on")&&b.parentNode.querySelectorAll(".on").length===1;b.disabled=true;await sec(b.dataset.u,b.dataset.s,bosa)}
      else if(k==="ac")kisiAc(b.dataset.u,W);else if(k==="yer")yerAc(b.dataset.b);else if(k==="yerP"||k==="yerH"){b.disabled=true;await yerYap(k==="yerP");$("dVpY").close()}else if(k==="yerX")$("dVpY").close();else if(k==="bil")await bildir();else if(k==="bilx"){degYaz([]);tahtaCiz()}
      else if(k==="sEkle"){b.parentNode.insertAdjacentHTML("beforebegin",satir("v"+Date.now().toString(36),{ad:"",bas:"08:00",bit:"16:00"}))}else if(k==="sSil")b.closest(".vpSr").remove();else if(k==="sKay")await saatKay()}
    catch(x){b.disabled=false;toast("⚠️ "+errText(x))}});
  document.addEventListener("change",e=>{const c=e.target;if(!c.dataset||!c.dataset.vpa)return;db.ref("vardiya/ayar").update({[c.dataset.vpa]:c.checked,kim:ad().slice(0,100),zaman:firebase.database.ServerValue.TIMESTAMP}).then(()=>toast(c.checked?"✓ Açıldı":"✓ Kapatıldı")).catch(x=>{c.checked=!c.checked;toast(errText(x))})});

  (window.menuIs=window.menuIs||[]).push(dinle);setInterval(dinle,3000);
})();
