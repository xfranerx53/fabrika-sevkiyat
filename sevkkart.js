/* sevkkart.js — (v302; sahibin isteği 30.12.2026) SEVKİYAT KARTININ GÖVDESİ
   sevkForm(u): iş takip formu + işin KENDİ SÜTUNUNUN altında AĞIRLIK, onun altında PAKET/ADET (isForm'un 4. girdisi) + altında «hangi bölümü kim, ne zaman yaptı» satırları.
   sevkMiktar(u): formu olmayan kayıt (elle girilen, stoktan satış, iade) için aynı düzende küçük tablo.
   sevkNot(u): 🤝 müşteri kendi alacak · 💰 ödeme bekliyor · ⏳ kaç gündür bekliyor.   elBtn(u): 🤝 Müşteri kendisi aldı (teslim.js eldenUrun).   sevkSor(u): sevk listesine alırken uyarı. */
(function(){
  const E=s=>esc(s==null?"":s),r3=x=>Math.round((+x||0)*1000)/1000;
  /* kaydın kalemleri: [{n: işteki sıra (1..), ad, kg, paket}] */
  const kalemler=window.sevkKalem=u=>{const no=a=>{const m=/^(\d+)(?=\s*(-|$|:))/.exec(String(a||"").trim());return m?+m[1]:0};
    const KL=u.kalem&&typeof u.kalem==="object"?Object.values(u.kalem).filter(Boolean):[];if(KL.length>1)return KL.map(k=>({n:no(k&&k.ad),ad:String(k&&k.ad||""),kg:+(k&&k.kg)||0,paket:+(k&&k.paket)||0}));
    const L=String(u.urun||"").split("\n"),a=u.isEmriNo&&L.length===2&&/:/.test(L[1])?L[1].slice(0,L[1].lastIndexOf(":")).trim():"";return[{n:no(a),ad:a,kg:+u.kg||0,paket:+u.paket||0}]};
  /* kalemleri formun sütunlarına yerleştirir; yerleşmezse null */
  function sutun(u,e){const T=icolsTum(e),D=T.map((c,i)=>c._bos?-1:i).filter(i=>i>=0),ag={};if(!D.length)return null;
    for(const k of kalemler(u)){const i=D[k.n?k.n-1:0];if(i===undefined||i>2)return null;const o=ag[i]||{kg:0,paket:0};ag[i]={kg:r3(o.kg+k.kg),paket:o.paket+k.paket}}return ag}
  const toplam=u=>kalemler(u).length>1?'<div class="sgT">Toplam: '+[+u.kg?'<b>'+E(fmt(u.kg))+' kg</b>':"",+u.paket?'<b>'+E(fmt(u.paket))+' adet</b>':""].filter(Boolean).join(" · ")+'</div>':"";
  function yapan(u,e){const c=typeof isE!=="undefined"&&isE.find(x=>x.id===u.isEmriId),G=(c&&c.log)||e.log||{},L=[];
    Object.keys(G).forEach(k=>{const v=G[k]||{};if(k==="depo"){if(!u.kismiK)L.push({b:"⚖️ KG ALINDI",m:[v.kg!=null?fmt(v.kg)+" kg":"",v.paket?fmt(v.paket)+" adet":""].filter(Boolean).join(" · "),kim:v.kim||u.ekleyen,z:+v.zaman||+u.eklenmeTarihi||0})}else L.push({b:ASL[k]||k,kim:v.kim,z:+v.zaman||0})});
    if(u.kismiK)L.push({b:"📦 KISMİ SEVKE VERDİ",m:fmt(u.kg)+" kg · "+fmt(u.paket)+" adet",kim:u.ekleyen,z:+u.eklenmeTarihi||0});
    else if(u.isEmriId&&!u.iade&&!G.depo)L.push({b:"⚖️ KG ALINDI",m:fmt(u.kg)+" kg · "+fmt(u.paket)+" adet",kim:u.ekleyen,z:+u.eklenmeTarihi||0});
    if(!L.length)return"";L.sort((a,b)=>a.z-b.z);
    return'<section class="isg sgL"><ol>'+L.map(x=>{const r=String(x.kim||"").match(/^(.*?)\s*\((.*)\)$/);return'<li><span><b>'+E(x.b)+'</b>'+(x.m?' <i>'+E(x.m)+'</i>':"")+'<small>'+(r?E(r[1])+' <em>'+E(r[2])+'</em>':E(x.kim||"—"))+'</small></span><time>'+(x.z?E(zamanTR(x.z)).replace(" ","<br>"):"—")+'</time></li>'}).join("")+'</ol></section>'}
  /* v314 (sahip, 31.12.2026): birden çok ürün yan yana değil ALT ALTA; ekrandan taşmaz */
  window.sevkMiktar=u=>{const K=kalemler(u);if(K.length<2){const k=K[0];return'<div class="sgM"><table><tr><th>AĞIRLIK</th><td>'+E(fmt(k.kg))+' KG</td></tr><tr><th>PAKET / ADET</th><td>'+E(fmt(k.paket))+'</td></tr></table></div>'}
    const S=Array.isArray(u.stk)?u.stk:Object.values(u.stk||{}),kgV=K.some(k=>k.kg>0),br=k=>{const x=S.find(y=>y.ad===k.ad);return x&&x.pb?String(UL[x.pb]||x.pb).toLocaleLowerCase("tr"):"adet"};
    return'<ol class="sgL2">'+K.map(k=>'<li><b>'+E(k.ad||"-")+'</b><span>'+(k.paket?'<em>'+E(fmt(k.paket))+' <small>'+E(br(k))+'</small></em>':"")+(kgV&&k.kg?'<em>'+E(fmt(k.kg))+' <small>kg</small></em>':"")+'</span></li>').join("")+'</ol>'+toplam(u)};
  window.sevkForm=u=>{const e=isFormBul(u);if(!e)return"";try{const ag=sutun(u,e);return'<div class="isf">'+isForm(e,islemYap("fiyat"),false,ag)+'</div>'+(ag?toplam(u):sevkMiktar(u))+yapan(u,e)}catch(x){return""}};
  window.sevkNot=u=>{let h="";if(mod!=="sevk")return h;
    if(u.kendiAl&&u.durum==="hazir")h+='<div class="sgR ken">🤝 MÜŞTERİ KENDİ ALACAK · şoföre vermeyin, müşterinin gelmesi beklenir</div>';
    if(u.odemeB&&u.durum!=="sevk_edildi")h+='<div class="sgR gec">💰 ÖDEME BEKLİYOR — teslim etmeyin'+(typeof u.odemeB==="string"?" · "+E(u.odemeB):"")+(sevForm()?'<br><button type="button" class="btn b3 sm" style="width:auto;margin:6px 0 0" data-a="odeal" data-id="'+E(u.id)+'">✅ Ödeme alındı</button>':"")+'</div>';
    if(u.durum==="hazir"&&+u.eklenmeTarihi){const g=Math.floor(calisMs(+u.eklenmeTarihi)/864e5);if(g>=2)h+='<div class="who" style="font-weight:800;color:'+(g>=7?"#b91c1c":"#b45309")+'">⏳ '+g+' gündür hazır bekliyor</div>'}
    return h};
  window.elBtn=u=>mod==="sevk"&&u.durum==="hazir"&&sevForm()&&!u.iptalStok?'<button type="button" class="btn" style="grid-column:span 2;background:#0e7490;color:#fff" data-a="eldenu" data-id="'+E(u.id)+'">🤝 Müşteri kendisi aldı</button>':"";
  window.sevkSor=u=>!(u.kendiAl&&!confirm("🤝 "+(u.isEmriNo||u.musteri||"")+": iş emrinde «müşteri kendi alacak» işaretli.\nYine de sevk listesine alınsın mı?"))&&!(u.odemeB&&!confirm("💰 "+(u.isEmriNo||u.musteri||"")+" ÖDEME BEKLİYOR.\nYine de sevk listesine alınsın mı?"));
})();
