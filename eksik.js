/* eksik.js — (v268) ⚙️ AYARLANMASI GEREKENLER (yalnız yönetici; sahibin isteği 28.12.2026: «ayarlanması şart olanlar unutulmasın»)
   Yönetici Paneli › Özet'te kart: eksik olan ayar tek dokunuşla açılır; tamamlanınca satır kendiliğinden kaybolur. Aynı liste hafta içi 10:30'da bildirim olarak da gider (bildirim sunucusu, ekZaman).
   Ayrıca «📦 Kritik seviyeler»: bütün malzemeler tek listede, «bu kadarın altına inince haber ver» sayısı yazılır (stokKalem/{id}/min/{birim}). */
(function(){
  const E=s=>esc(s==null?"":s),URE=["Ekstruder Operatörü","Matbaa Operatörü","Kesim Operatörü"],ilk=s=>String(s||"?").split(/\s+/)[0];
  let D=null,z=0,yuk=false;
  async function yukle(){if(yuk||Date.now()-z<3e5||!isAdmin())return;yuk=true;z=Date.now();
    try{const g=p=>db.ref(p).once("value").then(s=>s.val()),[K,S,B,O,T]=await Promise.all([g("kullanicilar"),g("stokKalem"),g("makineBakim").catch(()=>undefined),g("oturum").catch(()=>undefined),window.bilIstek?bilIstek("/liste",{}).then(j=>j&&j.liste).catch(()=>null):null]);D={K:K||{},S:S||{},B,O,T:Array.isArray(T)?new Set(T.map(x=>x.uid)):null}}catch(e){z=0}
    yuk=false;if(window.panoCiz)try{panoCiz()}catch(x){}}
  function liste(){if(!D)return[];const L=[],P=window.VP&&VP.tum(),U=Object.keys(D.K).filter(u=>D.K[u]&&D.K[u].onay===true&&D.K[u].kullanici!=="magajan"),ad=A=>A.slice(0,6).map(u=>ilk(D.K[u].ad)).join(", ")+(A.length>6?"…":"");
    if(P){const v=U.filter(u=>URE.includes(D.K[u].rol)&&!D.K[u].yonetici&&!P[u]);if(v.length)L.push({g:"vrd",ik:"🕘",a:"Vardiyası seçilmemiş "+v.length+" çalışan",b:ad(v)})}
    const S=Object.values(D.S).filter(Boolean),m=S.filter(k=>k.min&&typeof k.min==="object"&&Object.values(k.min).some(n=>+n>0)).length;
    if(S.length&&!m)L.push({g:"krt",ik:"📦",a:"Stokta kritik seviye girilmemiş",b:"Girilmezse malzeme azalınca program haber veremez"});
    if(D.B===null)L.push({g:"bak",ik:"🛠",a:"Makinelerin bakım listesi yok",b:"Hazır listeyi tek dokunuşla ekleyin; zamanı gelince operatöre çıkar"});
    if(D.T){const t=U.filter(u=>!D.T.has(u));if(t.length)L.push({g:"tel",ik:"📵",a:t.length+" kişinin telefonunda bildirim kapalı",b:ad(t)+" · programı açınca bildirimi açmadan devam edemez"})}
    if(D.O){const sn=u=>Math.max(0,...Object.values(D.O[u]||{}).map(x=>x&&+x.son||0)),y=U.filter(u=>Date.now()-sn(u)>5*864e5);if(y.length)L.push({g:"tel",ik:"📱",a:y.length+" kişi 5 gündür programı açmadı",b:ad(y)})}
    return L}
  function html(){const L=liste();return L.length?'<div class="pnK" data-r="tu"><div class="pnT"><span>⚙️ Ayarlanması gerekenler</span><b class="pnN">'+L.length+'</b></div>'+L.map(x=>'<button type="button" class="ekS" data-ek="'+x.g+'"><i>'+x.ik+'</i><span><b>'+E(x.a)+'</b><small>'+E(x.b)+'</small></span><em>›</em></button>').join("")+'</div>':""}
  document.addEventListener("click",ev=>{const b=ev.target.closest&&ev.target.closest("[data-ek]");if(!b)return;ev.preventDefault();ev.stopPropagation();z=0;const k=b.dataset.ek;
    if(k==="vrd"){if(window.yonAc)yonAc("ayar","vrd")}else if(k==="krt")kritikAc();else if(k==="bak"){if(window.makPanelAc)makPanelAc("bakim")}else if(k==="tel"){if(window.yonAc)yonAc("kisi")}},true);

  /* ---------- 📦 kritik seviyeler: hepsi tek listede ---------- */
  async function kritikAc(){if(!isAdmin())return;let d=$("dKrt");if(!d){d=document.createElement("dialog");d.id="dKrt";document.body.appendChild(d)}d.innerHTML='<div class="mut">Yükleniyor…</div>';if(!d.open)d.showModal();
    let S;try{S=(await db.ref("stokKalem").once("value")).val()||{}}catch(e){d.innerHTML='<div class="err">'+E(errText(e))+'</div><button type="button" class="btn b6" onclick="this.closest(\'dialog\').close()">Kapat</button>';return}
    const G={};Object.keys(S).forEach(id=>{const k=S[id];if(!k||!k.mik||typeof k.mik!=="object")return;const us=Object.keys(k.mik).filter(u=>UL[u]);if(!us.length)return;const u=us.slice().sort((a,b)=>(+k.mik[b]>0)-(+k.mik[a]>0)||((+((k.min||{})[b])||0)>0)-((+((k.min||{})[a])||0)>0))[0];(G[k.kategori||"Diğer"]=G[k.kategori||"Diğer"]||[]).push({id,u,ad:k.ad,eb:k.ebat,m:+k.mik[u]||0,n:+((k.min||{})[u])||0})});
    d.innerHTML='<div class="vpBas"><div><h3>📦 Kritik seviyeler</h3><small>Kaçın altına inince haber verilsin? Boş = uyarı yok.</small></div><button type="button" class="ynX" data-kr="x" aria-label="Kapat">✕</button></div><button type="button" class="btn b6 sm" data-kr="oner">✨ Boşları öner (şimdiki miktarın yarısı)</button>'
      +Object.keys(G).sort((a,b)=>a.localeCompare(b,"tr")).map(g=>'<details class="krG"'+(G[g].some(x=>x.m>0)?" open":"")+'><summary>'+E(g)+' <small>'+G[g].length+' kalem</small></summary>'+G[g].sort((a,b)=>String(a.ad).localeCompare(String(b.ad),"tr")).map(x=>'<label class="krS"><span><b>'+E(x.ad)+(x.eb?" · "+E(x.eb):"")+'</b><small>şu an '+E(fmt(x.m))+' '+E(UL[x.u])+'</small></span><input type="number" inputmode="decimal" min="0" step="any" data-id="'+E(x.id)+'" data-u="'+E(x.u)+'" data-m="'+x.m+'" data-e="'+(x.n||"")+'" value="'+(x.n||"")+'" aria-label="'+E(x.ad)+' kritik seviye"></label>').join("")+'</details>').join("")
      +'<div class="err" id="krE"></div><button type="button" class="btn b3" data-kr="kay">💾 Kaydet</button>';
    d.onclick=async ev=>{const b=ev.target.closest("[data-kr]");if(!b)return;const I=[...d.querySelectorAll("input[data-id]")];if(b.dataset.kr==="x")return d.close();
      if(b.dataset.kr==="oner"){let n=0;I.forEach(i=>{if(!i.value&&+i.dataset.m>0){i.value=Math.max(1,Math.round(+i.dataset.m/2));i.classList.add("on");n++}});return toast(n?"✨ "+n+" kalem için öneri yazıldı. Bakın, sonra kaydedin.":"Öneri yazılacak boş kalem yok.")}
      const up={};let n=0;for(const i of I){if(i.value===i.dataset.e)continue;const v=i.value===""?null:parseFloat(i.value);if(v!==null&&!(v>=0))return void($("krE").textContent="Sayılar 0 ya da daha büyük olmalı.");up["stokKalem/"+i.dataset.id+"/min/"+i.dataset.u]=v||null;n++}
      if(!n)return d.close();b.disabled=true;try{await yazG(db.ref().update(up));d.close();toast("✓ "+n+" kalemin kritik seviyesi kaydedildi");z=0;yukle()}catch(x){b.disabled=false;$("krE").textContent=errText(x)}}}
  window.EKS={html,say:()=>liste().length,yukle,kritikAc};
})();
