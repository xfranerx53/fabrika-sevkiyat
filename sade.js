/* sade.js — (v271) SADE EKRAN + ↩ GERİ AL (sahibin isteği 28.12.2026: «program gün geçtikçe karmaşıklaşıyor, çok daha basit olmalı, hataların önüne geçilmeli»)
   1) OPERATÖR: Üretim'de tek soru sorulur: «şimdi ne yapıyorum?». En üstte ya «🙋 Vardiyaya geldim», ya yaptığı iş (tek büyük «✓ BİTTİ»), ya da sıradaki iş (tek büyük «▶ BAŞLA»).
      Altında sıradaki işler tek satır tek satır; dokununca fişi açılır. En altta üç düğme (sorun, vardiya notu, sayım). Arama, sekmeler, görünüm seçimi, bütün işler «🔍 Bütün işler ve arama»nın arkasında.
   2) HERKES: işi değiştiren her tek dokunuştan sonra ekranın altında 15 sn «↩ Geri al» çubuğu durur (başla, beklet, devral, bitti). window.geriCubuk(yazı, geriAlan) · window.yazGeri(up, yazı): yazar ve eski haline döndürmeyi hazırlar.
   Yeni özellik eklerken kural: operatör ekranına yeni düğme KOYMA; ya büyük düğmenin yerine geçsin ya da işin fişinin içine girsin. */
(function(){
  const E=s=>esc(s==null?"":s),TS=()=>firebase.database.ServerValue.TIMESTAMP,SURE=15000;
  /* ====================== ↩ GERİ AL ÇUBUĞU ====================== */
  let ct=0,cf=null;
  function kapat(){clearTimeout(ct);cf=null;const e=$("gaB");if(!e)return;e.classList.remove("on");document.body.classList.remove("gaV");try{if(e.matches(":popover-open"))e.hidePopover()}catch(x){}}
  window.geriCubuk=function(m,f){let e=$("gaB");if(!e){e=document.createElement("div");e.id="gaB";if(e.showPopover)e.setAttribute("popover","manual");document.body.appendChild(e);e.addEventListener("click",async ev=>{if(!ev.target.closest("[data-ga]"))return;const g=cf;kapat();if(g)try{await g()}catch(x){toast("⚠️ "+errText(x))}})}
    clearTimeout(ct);cf=f;e.innerHTML="<span>"+E(m)+'</span><button type="button" data-ga="1">↩ Geri al</button>';try{if(e.showPopover){if(e.matches(":popover-open"))e.hidePopover();e.showPopover()}}catch(x){}e.classList.add("on");document.body.classList.add("gaV");ct=setTimeout(kapat,SURE)};
  const oku=p=>{const s=p.split("/");if(s[0]!=="isEmirleri")return;let o=isBulId(s[1]);for(const k of s.slice(2)){if(o==null)return null;o=o[k]}return o===undefined?null:JSON.parse(JSON.stringify(o))};
  /* iş emri yollarına yazar; «↩ Geri al» aynı yolları eski değerine döndürür (makine, bekletilen öteki iş, çalışma dilimi dahil) */
  window.yazGeri=async function(up,m,id){const T={},iz=p=>{const v=oku(p);return/\/bas\/[a-z]+$/.test(p)?(v&&v.uid)||"":""},asm=x=>(isBulId(x)||{}).asama;Object.keys(up).forEach(p=>{const v=oku(p);if(v!==undefined)T[p]=v});await yazG(db.ref().update(up));
    const S={},A=asm(id);Object.keys(T).forEach(p=>{S[p]=/\/bas\/[a-z]+$/.test(p)?(up[p]&&up[p].uid)||"":""}); /* arada başkası değiştirdiyse üstüne yazılmaz */
    geriCubuk(m,async()=>{if(asm(id)!==A||Object.keys(T).some(p=>iz(p)!==S[p]))return toast("Bu iş az önce değişti, geri alınamadı.");const r=Object.assign({},T);hrkEk(r,id,{tur:"vazgec"});await yazG(db.ref().update(r));toast("↩ Geri alındı")})};
  /* «Bitti»den dönüş: aşama eski haline gelir, iş kaldığı yerden çalışır görünür; iki bölüme de haber gider. log/{aşama} SİLİNMEZ: kural, iş aşamadan çıkınca operatöre o kaydı yazdırmaz (v271 canlı sınamasında yakalandı); yeniden «Bitti» denince üstüne yazılır */
  window.ileriGeri=async function(id,kimden,kime){const e=isBulId(id);if(!e||e.asama!==kime||e.aktarildi)return toast("Bu iş az önce değişti, geri alınamadı. Yöneticinize söyleyin.");const up={};up["isEmirleri/"+id+"/asama"]=kimden;if(window.MK)MK.surdur(up,e,kimden);hrkEk(up,id,{tur:"geri",kimden:kime,kime:kimden});await yazG(db.ref().update(up));toast("↩ "+e.no+" geri alındı, iş yine sizde")};

  /* ====================== OPERATÖR: SADE EKRAN ====================== */
  let tam=false,hepsi=false;
  const as=()=>window.MK&&MK.benimAs(),yuklu=()=>typeof iAkt!=="undefined"&&iAkt[as()]!==undefined,mk=j=>MK.mBul(MK.isMak(j,as()));
  const kg=j=>Math.round(icols(j).reduce((t,c)=>t+(+c.kg||0),0)),oz=j=>[kg(j)?fmt(kg(j))+" kg":"",j.isAdi&&j.isAdi!=="-"?j.isAdi:j.stok||""].filter(Boolean).join(" · "),ilk=s=>String(s||"?").replace(/\s*\([^)]*\)$/,"").split(/\s+/)[0];
  /* ürün satırları: birden çok ölçü varsa her satır dokununca tiklenir (Bitti'den önce hangisi bitti) */
  function olcu(j,bilgi){const a=as(),C=icolsTum(j).map((c,i)=>[c,i]).filter(x=>x[0]&&!x[0]._bos&&(+x[0].kg>0||x[0].en)),tk=!bilgi&&C.length>1&&j.asama===a&&TIKAS.includes(a),T=(j.tik||{})[a]||{},bas=a!=="ekstruder";
    return C.map(([c,i])=>{const n=String((bas?c.notB:c.notU)||"").trim(),t='<b>'+(c.kg?E(fmt(c.kg))+" kg":"")+'</b> '+[c.urunAdi||j.urunAdi,c.en?"en "+c.en:"",c.mikron?c.mikron+" µ":"",c.boy?"boy "+c.boy:"",bas?c.renk||j.renk:c.korona].filter(x=>x&&x!=="-").map(E).join(" · ")+(n&&n!=="-"?'<em>📝 '+E(n)+'</em>':"");
      return tk?'<button type="button" class="sdO tk'+(T[i]?" ok":"")+'" data-a="tik" data-i="'+i+'" data-id="'+E(j.id)+'"><i>'+(T[i]?"✅":"⬜")+'</i><span>'+t+'</span></button>':'<div class="sdO"><span>'+t+'</span></div>'}).join("")}
  const uyari=j=>(window.ONC&&ONC.var(j)?ONC.rozet(j):"")+(window.US?US.kart(j):"")+(window.IPT?IPT.kart(j):"")+(j.termin?terminRozet(j):"")+(j.fason&&j.fason.aktif?'<div class="note">🏭 Bu iş fasonda</div>':"");
  const bas=(j,s)=>{const m=mk(j);return'<div class="sdB">'+(m?'<img src="makine/'+m.id+'.jpg" alt="">':"")+'<div><small>'+s+'</small>'+(m?'<b>'+E(m.ad)+'</b>':"")+'</div></div><div class="sdN">'+E(j.no)+' <span>'+E(j.musteri||"-")+'</span></div>'+(j.formul?'<div class="sdF">'+E(j.formul)+'</div>':"")};
  function calisan(j){const a=as(),c=calisiyorMu(j,a),er=j.asama!==a,id=E(j.id),o=asOrd(j);
    return'<section class="sdK cal">'+bas(j,"⚙️ Şu an yaptığınız iş · "+E(MK.gecen(c.ilk||c.z)))+uyari(j)+olcu(j)
      +(er?'<div class="note">'+E(ASL[j.asama]||j.asama)+' bu işi henüz bitirmedi.</div><button type="button" class="sdG" data-erb="'+id+'" data-t="'+a+'">✓ BİTTİ</button>':'<button type="button" class="sdG" data-a="ileri" data-id="'+id+'">✓ BİTTİ<small>'+E(String(ASL[o[o.indexOf(a)+1]]||"").replace(/^\S+ /,""))+' bölümüne geçer</small></button>')
      +'<div class="sdA"><button type="button" '+(er?'data-erd="'+id+'" data-t="'+a+'"':'data-bdur="'+id+'"')+'>⏸<small>Beklet</small></button><button type="button" data-usb="'+id+'">⚠️<small>Sorun var</small></button><button type="button" data-yol="'+id+'">🧾<small>Fişi aç</small></button></div></section>'}
  const baslat=(j,s)=>'<section class="sdK">'+bas(j,s)+uyari(j)+olcu(j,1)+'<button type="button" class="sdG bs" data-bas="'+E(j.id)+'">▶ BAŞLA'+(mk(j)?"":"<small>sonra makineyi seçin</small>")+'</button><div class="sdA bir"><button type="button" data-yol="'+E(j.id)+'">🧾<small>Fişi aç</small></button></div></section>';
  /* sıra: iş planı → «önce bu» → kalanlar (ofisin sırasıyla) */
  function sira(){const a=as(),P=window.PLN?PLN.benimL():[],R=isE.filter(j=>j.asama===a&&!j.aktarildi&&!j.iptal).sort(isYeniSira),D=window.ONC?ONC.sirala(R):R,S=new Set(P.map(j=>j.id));return P.concat(D.filter(j=>!S.has(j.id)))}
  function durum(j){if(window.IPT&&IPT.bekler(j))return IPT.etiket(j);if(j.fason&&j.fason.aktif)return"<em>🏭 fasonda</em>";const a=as(),c=calisiyorMu(j,a),p=(j.plan&&j.plan[a])||{};if(c)return'<em class="ca">⚙️ '+E(ilk(c.k))+' yapıyor</em>';if(p.u&&p.u!==user.uid)return'<em>👤 '+E(ilk(p.k))+' yapacak</em>';if(j.asama!==a)return'<em>'+(calisiyorMu(j)?"⏩ ":"⏳ ")+E(String(ASL[j.asama]||j.asama).replace(/^\S+ /,""))+(calisiyorMu(j)?" çalışıyor":" bekliyor")+'</em>';return""}
  function html(){const a=as(),L=sira(),ben=isE.filter(j=>{const c=calisiyorMu(j,a);return c&&c.uid===user.uid}).sort((x,y)=>+MK.basl(y,a).z-+MK.basl(x,a).z),gel=!!document.querySelector("#vgK .vgB");let h=window.yanlisBar?yanlisBar():"",ust=null;
    if(ben.length)h+=ben.map(calisan).join("");
    else{ust=L.find(j=>{const p=(j.plan&&j.plan[a])||{};return j.asama===a&&!calisiyorMu(j,a)&&!(p.u&&p.u!==user.uid)&&!(j.fason&&j.fason.aktif)&&!(window.IPT&&IPT.bekler(j))});if(ust&&!gel)h+=baslat(ust,"👉 Sıradaki işiniz");else if(!ust&&!gel)h+='<div class="sdBos">✓ Bölümünüzde bekleyen iş yok.</div>'}
    const B=new Set(ben.map(j=>j.id));if(ust&&!gel)B.add(ust.id);const Q=L.filter(j=>!B.has(j.id)),N=hepsi?Q:Q.slice(0,5);
    const sat=(j,i)=>'<button type="button" data-yol="'+E(j.id)+'"><i>'+(i+1)+'</i><span><b>'+(window.ONC&&ONC.var(j)?"🔴 ":"")+E(j.no)+'</b> '+E(j.musteri||"-")+'<small>'+E(oz(j))+'</small></span>'+durum(j)+'<u>›</u></button>';
    if(Q.length)h+='<section class="sdS"><b>Sırada '+Q.length+' iş</b>'+N.map(sat).join("")+(Q.length>5?'<button type="button" class="ipL" data-sd="hep">'+(hepsi?"▲ Kısalt":"▼ "+(Q.length-5)+" iş daha göster")+'</button>':"")+'</section>';
    /* önceki bölümde şu an çıkan işler: ilk mal gelince fişinden «▶ İlk mal geldi, başladım» denir */
    const O=isE.filter(j=>!B.has(j.id)&&!Q.includes(j)&&MK.erkenOlur(j,a)&&calisiyorMu(j));if(O.length)h+='<section class="sdS on"><b>⏩ Önceki bölümde şu an yapılıyor</b>'+O.slice(0,3).map((j,i)=>sat(j,i)).join("")+'</section>';
    return h}
  function ciz(){const u=$("pUr");if(!u)return;const op=typeof opRol==="function"&&opRol()&&!!as(),sd=op&&!tam;u.classList.toggle("sade",sd);let e=$("sade"),d=$("sdGeri"),t=$("sdTam");
    if(!op){[e,d,t].forEach(x=>x&&x.remove());return}
    if(!d){d=document.createElement("button");d.id="sdGeri";d.type="button";d.className="btn b2";d.dataset.sd="sade";d.textContent="‹ Sade ekrana dön";u.insertBefore(d,u.firstChild)}
    if(!e){e=document.createElement("div");e.id="sade";e.onclick=ev=>{if(ev.target.closest("button[data-a]"))isListTik(ev)}}
    if(!t){t=document.createElement("button");t.id="sdTam";t.type="button";t.className="btn b6";t.dataset.sd="tam";t.textContent="🔍 Bütün işler ve arama"}
    const f=$("fabBtn");if(f&&(e.nextElementSibling!==f)){u.insertBefore(e,f)}if(f&&f.nextElementSibling!==t)f.insertAdjacentElement("afterend",t);
    if(!sd)return;if(!yuklu()){if(!e._h)e.innerHTML='<div class="mut" style="padding:14px 0">Yükleniyor…</div>';return}const h=html();if(e._h!==h){e._h=h;e.innerHTML=h}}
  document.addEventListener("click",ev=>{const b=ev.target.closest&&ev.target.closest("[data-sd]");if(!b)return;const k=b.dataset.sd;if(k==="hep")hepsi=!hepsi;else{tam=k==="tam";window.scrollTo(0,0);isListele()}ciz()});
  window.SADE={ciz,acik:()=>!tam&&typeof opRol==="function"&&opRol()};
  (window.menuIs=window.menuIs||[]).push(ciz);setInterval(()=>{if(!document.hidden&&panel==="uretim")ciz()},3000);
})();
