/* sevkgun.js — (v302) 📅 SEVK GÜNÜ (sahibin isteği 30.12.2026: «sevk listesine al derken tarih seçebileyim, yarının siparişini şimdiden hazırlamak için»)
   Veri: urunler/{id}/sevkT = "YYYY-AA-GG" (yalnız SEVK EDİLECEK kayıtta; Hazır ürünlere dönünce silinir). Boşsa ya da günü geçmişse BUGÜN sayılır.
   SEVK EDİLECEK sekmesi güne göre ayrılır: araç yükü, rota ve liste seçili günündür. Gün düğmeleri yalnız ileri tarihli sevk varsa çıkar.
   SG.sec(kutu, değer) gün seçtirir → SG.oku(kutu) · SG.gun(u) kaydın günü ("" = bugün) · SG.ad(g) «YARIN» · SG.uzun(g) «31.12.2026 Perşembe» · SG.bar(L) düğmeler · SG.sz(L) seçili günün kayıtları */
(function(){
  const D=["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"],ekle=n=>{const t=new Date(bugun()+"T12:00:00Z");t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)};
  const gn=g=>D[new Date(g+"T12:00:00Z").getUTCDay()],ok=g=>/^\d{4}-\d\d-\d\d$/.test(g||"");
  let sec="";
  const gun=u=>u&&ok(u.sevkT)&&u.sevkT>bugun()?u.sevkT:"";
  const ad=g=>!g||g===bugun()?"BUGÜN":g===ekle(1)?"YARIN":trDate(g).slice(0,5)+" "+gn(g).toLocaleUpperCase("tr"),uzun=g=>trDate(g||bugun())+" "+gn(g||bugun());
  const gunler=L=>[...new Set(L.map(gun))].sort();
  const secili=L=>{const G=gunler(L);if(!G.includes(sec))sec=G.includes("")||!G.length?"":G[0];return sec};
  const kg=L=>L.reduce((t,u)=>t+(+u.kg||0),0);
  document.addEventListener("click",e=>{const t=e.target.closest&&e.target;if(!t)return;
    const b=t.closest("[data-sgun]");if(b){sec=b.dataset.sgun;listele();return}
    const s=t.closest("[data-sgs]");if(s){const k=s.closest(".sgK"),i=k.querySelector("input");if(s.dataset.sgs==="d"){i.classList.remove("hide");if(!i.value||i.value<=ekle(1))i.value=ekle(2);try{i.showPicker()}catch(x){i.focus()}isaret(k,"d")}else{i.value=s.dataset.sgs;i.classList.add("hide");isaret(k,s.dataset.sgs)}k.dispatchEvent(new Event("sg"))}});
  const isaret=(k,v)=>k.querySelectorAll("[data-sgs]").forEach(b=>b.classList.toggle("on",b.dataset.sgs===v));
  window.SG={gun,ad,uzun,secili,
    sz:L=>{const g=secili(L);return L.filter(u=>gun(u)===g)},
    bar:L=>{const G=gunler(L);if(G.length<2&&!G[0])return"";const s=secili(L);return'<div class="sgB">'+(G.includes("")?G:[""].concat(G)).map(g=>{const A=L.filter(u=>gun(u)===g);return'<button type="button" data-sgun="'+g+'" class="'+(g===s?"on":"")+'"><b>'+ad(g)+'</b><small>'+A.length+" sevk · "+esc(fmt(Math.round(kg(A))))+' kg</small></button>'}).join("")+"</div>"},
    sec:(k,v)=>{const b=bugun(),y=ekle(1);v=ok(v)&&v>b?v:b;k.classList.add("sgK");k.innerHTML='<div class="sgS"><button type="button" data-sgs="'+b+'"><b>Bugün</b><small>'+esc(uzun(b).replace(/\.\d{4}/,""))+'</small></button><button type="button" data-sgs="'+y+'"><b>Yarın</b><small>'+esc(uzun(y).replace(/\.\d{4}/,""))+'</small></button><button type="button" data-sgs="d"><b>📅 Başka gün</b><small>seçin</small></button></div><input type="date" min="'+b+'" value="'+v+'" class="'+(v>y?"":"hide")+'" aria-label="Sevk günü">';isaret(k,v>y?"d":v);k.querySelector("input").onchange=()=>k.dispatchEvent(new Event("sg"))},
    oku:k=>{const v=k&&k.querySelector("input")?k.querySelector("input").value:"";return ok(v)&&v>=bugun()?v:bugun()},
    /* kartta: gününü yazar; günü geçmiş ama gitmemişse kırmızı */
    rozet:u=>{if(!u||u.durum!=="sevk_edilecek"||!ok(u.sevkT))return"";const gec=u.sevkT<bugun();return'<div class="sgR'+(gec?" gec":gun(u)?" ile":"")+'">'+(gec?"⏰ "+esc(uzun(u.sevkT))+" günü gidecekti":"📅 Sevk günü: <b>"+ad(u.sevkT)+"</b> · "+esc(uzun(u.sevkT)))+"</div>"},
    bil:g=>g&&g>bugun()?" · 📅 "+ad(g)+(g===ekle(1)?" ("+uzun(g)+")":""):""};
})();
