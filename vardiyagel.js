/* vardiyagel.js — (v268) 🙋 VARDİYAYA GELDİM (sahibin isteği 28.12.2026)
   Vardiya değişince iş makinede kalır, başındaki kişi değişir. Eskiden giden «Beklet», gelen «Başladım» demek zorundaydı.
   Operatör Üretim'e girince en üstte tek düğme görür; dokununca bölümünde ÖNCEKİ vardiyadan çalışan iş onun üzerine geçer (fabrika.js bas/calis).
   · Saate bakılmaz (mesai esnek, vardiyalar düzensiz değişir): düğme, kişi en son 16 saatten eski bir zamanda bastıysa görünür.
   · v277 (sahip, 28.12.2026: «kesimde aynı kişi farklı makinelere bakıyor; gündüz Esmak çalıştı, gece kapatılacak, Rulo çalışacak»): çalışan iş körlemesine devredilmez.
     KESİM'de her zaman, öteki bölümlerde birden çok makine çalışıyorsa iki kısa soru sorulur:
       1) Bu vardiyada hangi makinedesiniz? (bölümün bütün makineleri; iş planındaki makinesi, ekstruder/matbaada çalışanlar hazır seçili)
       2) Seçmediği ama önceki vardiyadan çalışır görünen makine: ⏸ Kapalı (iş beklemeye alınır, giden kişinin süresi yazılır) / ⚙️ Çalışıyor (dokunulmaz, başkası devralır). Boş bırakılabilir.
     Ekstruder ve matbaada tek makine çalışıyorsa eskisi gibi tek dokunuş yeter.
   · v313 (sahip, 31.12.2026: «gececiler geldi, makinelerini seçti; seçilmeyenler otomatik beklemeye alınsın»): 2. soru artık SORULMAZ. Bölümde o vardiyada çalışacak herkes makinesini seçince
     kimsenin almadığı işleri bildirim sunucusu beklemeye alır (yalnız POST /vardiya-bekle; v315: saate bağlı bekletme yok). Gelmeyen ya da «Henüz belli değil» diyen (geldi.b) varsa hiçbir şey bekletilmez.
     Vardiyası tanımlı olmayan kişide eski 2. soru durur (sunucu kimi bekleyeceğini bilemez).
   · Aynı vardiyadaki arkadaşının işi önerilmez (bas.v = vardiya). Karttaki «🙋 Bu işi devral» ile yine alınabilir.
   · Basmayı unutursa sorun olmaz: işi kim bitirdiyse, kg onun vardiyasının başından itibaren ona yazılır (fabrika.js pay).
   · Giden kişi hiçbir şey yapmaz. Altta 15 sn «↩ Geri al».
   Veri: vardiya/geldi/{uid} = {z, k} */
(function(){
  const E=s=>esc(s==null?"":s),TS=()=>firebase.database.ServerValue.TIMESTAMP,SA=36e5,TAZE=16*SA;
  let kim=null,ref=null,G,SON=null,mesgul=false;
  const kisa=s=>String(s||"").replace(/\s*\([^)]*\)$/,"").split(/\s+/)[0]||"?",vr=()=>typeof opRol==="function"&&opRol()&&MK.benimAs();
  const yuklu=()=>typeof iAkt!=="undefined"&&iAkt[MK.benimAs()]!==undefined;
  /* v285: dün akşamüstü ilk kez «Başladım» diyen, ertesi sabah (16 saat dolmadan) gelmiş sayılıyor, düğmesi çıkmıyordu → vardiyası belliyse o vardiyanın başından (3 saat pay) önceki basış sayılmaz */
  const geldiMi=()=>{if(!(G&&+G.z>0&&Date.now()-G.z<TAZE))return false;const b=window.VP&&VP.benimBas?VP.benimBas():0;return!b||+G.z>=b-4*SA};
  const mk=j=>MK.mBul(MK.isMak(j,vr()));
  /* bölümde çalışan işler: ben değil, bu vardiyadaki arkadaşım da değil → önceki vardiyadan kalan */
  const ayni=b=>{const v=window.VP&&VP.benimId?VP.benimId():null;return!!(b.v&&v&&b.v===v&&calisMs(+b.z)<14*SA)};
  function kalan(){const as=vr();if(!as)return[];return isE.filter(j=>{const b=calisiyorMu(j,as);return!!b&&b.uid!==kim&&!ayni(b)}).sort((a,b)=>+MK.basl(a,as).z-+MK.basl(b,as).z)}
  /* iş planında makinesi varsa yalnız o makineler (v269) */
  function aday(){const as=vr(),M=window.PLN?PLN.makinem():[];return kalan().filter(j=>!M.length||M.includes(MK.isMak(j,as)))}
  const sorMu=()=>{const K=kalan();return K.length>0&&(vr()==="kesim"||new Set(K.map(j=>MK.isMak(j,vr())||j.id)).size>1||aday().length!==K.length)};
  /* bu yazımla birlikte «geldi» de işlenir (▶ Başladım diyen zaten gelmiştir) */
  function isaretle(up,b){const k=String(rec&&rec.ad||"?").slice(0,100);if(!vr())return;if(!geldiMi())up["vardiya/geldi/"+user.uid]=Object.assign({z:TS(),k},b?{b:true}:{});else if(G.b&&!b)up["vardiya/geldi/"+user.uid]={z:+G.z,k}}
  /* vardiyası belli mi: belliyse seçilmeyen makineleri sunucu bekletir */
  const oto=()=>!!(window.VP&&VP.benimBas&&VP.benimBas()>0);
  let bkT=null;function bekleSor(){clearTimeout(bkT);if(!oto()||window.KISI||!window.bilIstek)return;bkT=setTimeout(()=>{Promise.resolve(bilIstek("/vardiya-bekle",{})).then(r=>{if(r&&r.n)toast("⏸ Seçilmeyen "+r.n+" makinedeki iş beklemeye alındı")}).catch(()=>{})},1500)}
  /* v286: 👷 geliş saatinin kalıcı kaydı: vardiya/gelis/{vardiyanın başladığı gün}/{uid} {z,k,p}. «geldi» sunucuya işlendikten sonra AYRI yazılır (işi durdurmasın); o günün İLK basışı kalır. takip.js okur */
  let gzT=null,gzY="",gzS=null;
  function gunu(z){const p=window.VP&&VP.benim&&VP.benim(),d0=new Date(z);let en=null;if(p)for(const i of[-1,0,1]){const D=new Date(d0.getFullYear(),d0.getMonth(),d0.getDate()+i),v=VP.gun(p,D);if(!v)continue;const pb=+new Date(D.getFullYear(),D.getMonth(),D.getDate(),0,v.b),pt=+new Date(D.getFullYear(),D.getMonth(),D.getDate()+(v.t<=v.b?1:0),0,v.t);if(z>=pb-4*SA&&z<pt&&(!en||Math.abs(z-pb)<Math.abs(z-en.p)))en={D,p:pb}}
    const D=en?en.D:new Date(z-5*SA),q=n=>String(n).padStart(2,"0");return{g:D.getFullYear()+"-"+q(D.getMonth()+1)+"-"+q(D.getDate()),p:en&&en.p}}
  function gelisSonra(){clearTimeout(gzT);gzT=setTimeout(async()=>{const u=kim,z=G&&+G.z;if(!u||window.KISI||!(z>0)||Date.now()-z>20*SA||gzY===u+z||!window.VP||!VP.hazir()||window.bagDurum&&!bagDurum().bagli)return;
    try{const x=gunu(z),r=db.ref("vardiya/gelis/"+x.g+"/"+u),s=await r.once("value");if(kim!==u||!G||+G.z!==z)return;gzY=u+z;if(s.exists())return;const o={z,k:String(rec.ad||"?").slice(0,100)};if(x.p)o.p=x.p;await r.set(o);gzS={r,z}}catch(e){gzY=""}},4000)}
  async function al(L,as,KP,mks,belirsiz){as=as||vr();KP=KP||[];if(mesgul)return;mesgul=true;
    try{const up={},Y=[],eskiG=G||null,once=!geldiMi();
      for(const j of L){const b=calisiyorMu(j,as);if(!b)continue;const t=await taze("isEmirleri/"+j.id+"/bas/"+as);if(t===null||t&&t.uid===user.uid||t&&+t.z!==+b.z)continue;
        const seg=MK.dilim(up,j,as,"d");up["isEmirleri/"+j.id+"/bas/"+as]=MK.basYeni(Object.assign({ilk:+b.ilk||+b.z,o:b.uid},b.er&&j.asama!==as?{er:true}:{}));hrkEk(up,j.id,{tur:"devral"});
        const e={z:+b.z,uid:b.uid,k:b.k};["v","ilk","o","er"].forEach(x=>{if(b[x])e[x]=b[x]});Y.push({id:j.id,no:j.no,mu:j.musteri||"",as,eski:e,seg})}
      /* ⏸ makine kapatıldı: iş beklemeye alınır, giden kişinin çalışması dilim olarak kalır */
      const Z=[];for(const j of KP){const b=calisiyorMu(j,as);if(!b)continue;const t=await taze("isEmirleri/"+j.id+"/bas/"+as);if(t===null||t&&+t.z!==+b.z)continue;const seg=MK.dilim(up,j,as,"b");up["isEmirleri/"+j.id+"/bas/"+as]=null;hrkEk(up,j.id,{tur:"kapali"});const e={z:+b.z,uid:b.uid,k:b.k};["v","ilk","o","er"].forEach(x=>{if(b[x])e[x]=b[x]});Z.push({id:j.id,no:j.no,as,eski:e,seg,kapali:1})}
      isaretle(up,belirsiz);if(!Object.keys(up).length){toast(L.length?"Bu işi az önce başkası aldı ya da iş bitti.":"✓ Hoş geldiniz");return}
      await yazG(db.ref().update(up));bekleSor();SON=Y.length||Z.length?{t:Date.now(),L:Y.concat(Z),g:once?eskiG:undefined}:null;if(SON&&window.geriCubuk)geriCubuk([Y.length?"✓ "+Y.map(x=>x.no).join(", ")+" artık sizde":"",Z.length?"⏸ "+Z.map(x=>x.no).join(", ")+" beklemede":""].filter(Boolean).join(" · "),geri);
      if(mks&&mks.length&&MK.makinemYaz){MK.makinemYaz(as,mks.length===1?mks[0]:"");isListele()}
      if(Y.length)MK.ustGoster(Y[0].id);else if(mks&&mks.length===1&&bekleyen(mks[0]))MK.ustGoster(bekleyen(mks[0]).id);else if(!Z.length)toast(L.length?"Seçtiğiniz işi az önce başkası aldı ya da iş bitti.":(()=>{const s=window.PLN&&PLN.sonraki();return s?"✓ Hoş geldiniz. Sıradaki işiniz: "+s.no+" · "+(s.musteri||"-"):"✓ Hoş geldiniz. İşinizi seçip «▶ Başladım» deyin."})())}
    catch(x){toast("⚠️ "+errText(x))}finally{mesgul=false;ciz()}}
  async function geri(){if(!SON||mesgul)return;mesgul=true;
    try{const up={};for(const x of SON.L){const t=await taze("isEmirleri/"+x.id+"/bas/"+x.as);if(x.kapali?t!==null&&t!==undefined:!t||t.uid!==user.uid)continue;up["isEmirleri/"+x.id+"/bas/"+x.as]=x.eski;if(x.seg)up[x.seg]=null;hrkEk(up,x.id,{tur:x.kapali?"vazgec":"devralx"})}
      if(SON.g!==undefined){up["vardiya/geldi/"+user.uid]=SON.g;clearTimeout(gzT)}if(Object.keys(up).length)await yazG(db.ref().update(up));if(SON.g!==undefined&&gzS&&Date.now()-gzS.z<15*6e4){gzS.r.remove().catch(()=>{});gzS=null}SON=null;toast("↩ Geri alındı")}
    catch(x){toast("⚠️ "+errText(x))}finally{mesgul=false;ciz()}}

  /* ---------- 1) hangi makinedesiniz? → 2) kalan makineler ne durumda? ---------- */
  /* makinede sırada bekleyen iş (yarım kalan önce) */
  function bekleyen(m){const as=vr(),L=isE.filter(j=>j.asama===as&&!j.aktarildi&&!j.iptal&&!(j.fason&&j.fason.aktif)&&MK.isMak(j,as)===m&&!calisiyorMu(j,as)),s=j=>(j.calis&&j.calis[as]?0:1e6)+(+((j.plan||{})[as]||{}).s||1e3);return L.sort((a,b)=>s(a)-s(b))[0]}
  const dlg=()=>{let d=$("dVg");if(!d){d=document.createElement("dialog");d.id="dVg";document.body.appendChild(d)}return d},ac=d=>{if(!d.open)d.showModal();d.scrollTop=0},kn=j=>kisa((MK.basl(j,vr())||{}).k);
  function secAc(){const as=vr(),d=dlg(),M=(window.MAKINELER||[]).filter(x=>x.as===as),K0=kalan(),P=window.PLN?PLN.makinem():[],S=new Set(P.length?P:as==="kesim"?[]:K0.map(j=>MK.isMak(j,as)||"?"+j.id));
    const c=()=>{const K=kalan(),bos=K.filter(j=>!MK.isMak(j,as)),kt=(id,img,ad,L,kp)=>'<button type="button" data-vgs="'+E(id)+'" class="'+(S.has(id)?"on":"")+(kp?" kp":"")+'" aria-pressed="'+S.has(id)+'"'+(kp?" disabled":"")+'>'+img+'<b>'+(S.has(id)?"✓ ":"")+E(ad)+'</b>'+L.map(x=>'<small>'+x+'</small>').join("")+'</button>';
      d.innerHTML='<h3>Bu vardiyada hangi makinedesiniz?</h3><p class="mut" style="margin:2px 0 0">Çalışacağınız makineye dokunun. Birden çok seçebilirsiniz.'+(oto()?" Kimsenin seçmediği makine kendiliğinden beklemeye alınır.":"")+'</p><div class="vgG">'+M.map(x=>{const J=isE.filter(j=>MK.isMak(j,as)===x.id&&calisiyorMu(j,as)),o=J.find(j=>!K.includes(j)&&MK.basl(j,as).uid!==kim),b=bekleyen(x.id);if(o)S.delete(x.id);
        return kt(x.id,'<img src="makine/'+x.id+'.jpg" alt="">',x.ad,o?["👤 "+E(kn(o))+" bu makinede"]:J.length?J.map(j=>"⚙️ "+E(j.no+" · "+kn(j))+" çalıştırıyordu"):[b?"⏸ Bekleyen: "+E(b.no):"Şu an çalışmıyor"],!!o)}).join("")
        +bos.map(j=>kt("?"+j.id,'<i>🏭</i>',"Makine seçilmemiş",["⚙️ "+E(j.no+" · "+kn(j))+" çalıştırıyordu"])).join("")+'</div>'
        +'<button type="button" class="btn b3" data-vgt="1"'+(S.size?"":" disabled")+'>✓ Devam'+(S.size>1?" ("+S.size+" makine)":"")+'</button><button type="button" class="btn b6" data-vgt="0">Henüz belli değil</button>'};
    d.onclick=ev=>{const s=ev.target.closest("[data-vgs]"),t=ev.target.closest("[data-vgt]");if(s&&!s.disabled){S.has(s.dataset.vgs)?S.delete(s.dataset.vgs):S.add(s.dataset.vgs);const y=d.scrollTop;c();d.scrollTop=y}
      else if(t&&!t.disabled){const bz=t.dataset.vgt==="0";if(bz)S.clear();const K=kalan(),B=K.filter(j=>S.has(MK.isMak(j,as)||"?"+j.id));const son=Z=>al(B,as,Z,[...S].filter(x=>x[0]!=="?"),bz);if(oto()){d.close();son([])}else durumAc(K.filter(j=>!B.includes(j)),son)}};c();ac(d)}
  /* 2) kimsenin seçmediği, çalışır görünen makineler */
  function durumAc(K,son){const d=dlg();if(!K.length){if(d.open)d.close();return son([])}const D={};
    const c=()=>{d.innerHTML='<h3>'+(K.length>1?"Şu makineler":"Şu makine")+' ne durumda?</h3><p class="mut" style="margin:2px 0 0">Kapalıysa iş beklemeye alınır, önceki arkadaşınızın çalışması kaydedilir. Bilmiyorsanız boş bırakın.</p>'+K.map(j=>{const m=mk(j);return'<div class="vgD">'+(m?'<img src="makine/'+m.id+'.jpg" alt="">':'<i>🏭</i>')+'<div><b>'+E(m?m.ad:"Makine seçilmemiş")+'</b><small>'+E(j.no+" · "+(j.musteri||"-"))+'</small><small>'+E(kn(j))+' çalıştırıyordu</small></div><div class="vgE"><button type="button" data-vgd="k" data-id="'+E(j.id)+'" class="'+(D[j.id]==="k"?"on kr":"")+'">⏸ Kapalı</button><button type="button" data-vgd="c" data-id="'+E(j.id)+'" class="'+(D[j.id]==="c"?"on":"")+'">⚙️ Çalışıyor</button></div></div>'}).join("")+'<button type="button" class="btn b3" data-vgt="2">✓ Tamam</button>'};
    d.onclick=ev=>{const b=ev.target.closest("[data-vgd]"),t=ev.target.closest('[data-vgt="2"]');if(b){const i=b.dataset.id,v=b.dataset.vgd;D[i]===v?delete D[i]:D[i]=v;const y=d.scrollTop;c();d.scrollTop=y}else if(t){d.close();son(K.filter(j=>D[j.id]==="k"))}};c();ac(d)}
  /* «Vardiyaya geldim» demeden ▶ Başladım diyen kesimciye yalnız 2. soru sorulur (fabrika.js basla) */
  function basladi(){if(oto())return bekleSor();if(vr()!=="kesim")return;const K=kalan();if(K.length)durumAc(K,Z=>{if(Z.length)al([],"kesim",Z)})}

  function html(){if(!kim||!vr())return"";let h="";
    if(G===undefined||geldiMi()||!yuklu())return h;
    const C=aday(),q=sorMu(),m=!q&&C.length===1&&mk(C[0]);
    return h+'<button type="button" class="vgB" data-vg="gel">'+(m?'<img src="makine/'+m.id+'.jpg" alt="">':'<i>🙋</i>')+'<span><b>'+(m?"🙋 ":"")+'Vardiyaya geldim</b><small>'+(q?"<em>"+kalan().length+" makine</em> çalışıyor. Dokunun, bu vardiyada hangi makinede olduğunuzu seçin.":C.length===1?"<em>"+E(C[0].no)+"</em> çalışıyor ("+E(kisa(MK.basl(C[0],vr()).k))+"). Dokunun, iş sizin üzerinize geçsin.":"Vardiyaya gelince bir kez dokunun.")+'</small></span></button>'}
  function ciz(){const u=$("pUr"),h=html();let e=$("vgK");if(!h){if(e)e.remove();return}if(!u)return;if(!e){e=document.createElement("div");e.id="vgK"}if(u.firstChild!==e&&!(e.parentNode===u&&$("vpBen")))u.insertBefore(e,u.firstChild);if(e._h!==h){e._h=h;e.innerHTML=h}}
  document.addEventListener("click",ev=>{const b=ev.target.closest&&ev.target.closest("[data-vg]");if(!b||b.disabled)return;ev.preventDefault();ev.stopPropagation();const k=b.dataset.vg;
    if(k==="geri")return void geri();if(k==="kart"){const j=isBulId(b.dataset.id);if(j)al([j],b.dataset.t||(calisiyorMu(j)?j.asama:vr()));return}
    sorMu()?secAc():al(aday())},true);
  function dinle(){const u=typeof user!=="undefined"&&user&&typeof rec!=="undefined"&&rec&&rec.onay===true&&window.MK&&vr()?user.uid:null;
    if(u!==kim){if(ref){ref.off();ref=null}kim=u;G=undefined;SON=null;clearTimeout(gzT);if(u){ref=db.ref("vardiya/geldi/"+u);ref.on("value",s=>{G=s.val()||null;ciz();gelisSonra()},()=>{G=undefined})}}ciz()}
  window.VG={isaretle,ciz,aday,geldiMi,basladi};
  (window.menuIs=window.menuIs||[]).push(dinle);setInterval(dinle,3000);
})();
