/* etiketbol.js — (v294) 🏷️ ETİKET BÖLÜMÜ (sahibin isteği 29.12.2026: «iş emirleri ve etiketi ayıracağız; etiketi yapılmayanlar burada görünecek, yapılanlar da ayrı görünecek,
   iş formu BİTEN'e düşene kadar bu etiketler kalacak; oluştur dendiği anda iş ekstrudere düşecek»).
   Etiket artık bir AŞAMA DEĞİL: iş emri doğrudan EKSTRUDER'e açılır, etiket üretimle aynı anda hazırlanır. Durum: isEmirleri/{id}/etiketYapildi === true, kim / ne zaman: log/etiket.
   Buradan kendiliğinden çıkar: aşama «bitti» olunca, iş sevkiyata / stoğa aktarılınca ya da iptal edilince. Geri alınan iş yeniden görünür.
   Dışa: ETB.ciz() · ETB.bekler(e): etiketi yapılmamış açık iş mi · ETB.acil(e): kesime / depoya etiketsiz gelmiş mi · ETB.durum(e): fişteki satır */
(function(){
  const E=s=>esc(s==null?"":s),TS=()=>firebase.database.ServerValue.TIMESTAMP;
  const acik=e=>!!e&&!!e.asama&&e.asama!=="bitti"&&!e.aktarildi&&!e.iptal,tamam=e=>e.etiketYapildi===true,bekler=e=>acik(e)&&!tamam(e),acil=e=>bekler(e)&&(e.asama==="kesim"||e.asama==="depo");
  const GR=[["acil","🔴 Önce bunlar: iş kesimde ya da kilo bekliyor, etiketi yok"],["baski","🖨️ Matbaada"],["ekstruder","🏭 Ekstruderde"]],grup=e=>acil(e)?"acil":e.asama==="baski"?"baski":"ekstruder";
  const lz=e=>+(((e.log||{}).etiket||{}).zaman)||0,kg=e=>icols(e).reduce((t,c)=>t+cKg(c),0);
  let T="yok";
  const eslesir=(e,W)=>{const t=trn([e.no,e.spNo,e.musteri,e.isAdi,e.stok,e.urunAdi,...icols(e).flatMap(c=>[c.en,c.boy,c.urunAdi])].filter(Boolean).join(" "));return W.every(w=>t.includes(w))};
  /* önce «Önce bu» denenler, sonra teslim günü geçen / yaklaşan, sonra en eski açılan */
  const sirala=L=>{const o=e=>window.ONC&&ONC.var(e)?1:0,g=e=>{const x=terminGun(e);return x===null?-999:x};return L.sort((a,b)=>o(b)-o(a)||g(b)-g(a)||(+a.eklenmeTarihi||0)-(+b.eklenmeTarihi||0))};
  function kart(e){const id=E(e.id),ok=tamam(e),K=e.etiket||{},C=icols(e),l=(e.log||{}).etiket||{},ad_=Object.values(K).reduce((t,x)=>t+(+(x&&x.adet)||0),0),bas=C.filter((c,i)=>K["k"+i]).length;
    const S=C.map((c,i)=>'<li'+(ok||K["k"+i]?' class="ok"':"")+'><i>'+(ok||K["k"+i]?"✓":"")+'</i>'+E([c.urunAdi||e.urunAdi||"",c.en?"en "+c.en:"",c.boy?"boy "+c.boy:"",cMik(c)].filter(Boolean).join(" · ")||"Ölçü yazılmamış")+'</li>').join("");
    return'<div class="item etK'+(acil(e)?" ac":ok?" ok":"")+'"><div class="etB"><span><b>'+E(e.no)+'</b> '+E(e.musteri||"-")+'</span><span class="badge badge-sevk">'+E(ASL[e.asama]||e.asama)+'</span></div>'
      +(e.isAdi&&e.isAdi!=="-"||e.stok?'<div class="etU">'+E([e.isAdi&&e.isAdi!=="-"?e.isAdi:"",e.stok].filter(Boolean).join(" · "))+'</div>':"")+(S?'<ul class="etO">'+S+'</ul>':"")
      +(ok?'<div class="etT">✅ Etiketi yapıldı'+(lz(e)?" · "+E(zamanTR(lz(e))):"")+(l.kim?" · "+E(l.kim):"")+(ad_?" · "+E(fmt(ad_))+" etiket basıldı":"")+'</div>'
        :(bas?'<div class="etN">'+bas+" / "+C.length+' ölçünün etiketi basıldı</div>':"")+(terminGun(e)!==null?terminRozet(e):""))
      +'<div class="acts">'+(ok?'<button type="button" class="btn b7" data-et="bas" data-id="'+id+'">🖨️ Yeniden bas</button><button type="button" class="btn b6" data-et="fis" data-id="'+id+'">🧾 Fişi gör</button><button type="button" class="btn b6 etG" data-et="geri" data-id="'+id+'">↩ Yapılmadı olarak işaretle</button>'
        :'<button type="button" class="btn b7 big" data-et="bas" data-id="'+id+'">🏷️ Etiket hazırla</button><button type="button" class="btn b3" data-et="tamam" data-id="'+id+'">✓ Etiketi yapıldı</button><button type="button" class="btn b6" data-et="fis" data-id="'+id+'">🧾 Fişi gör</button>')+'</div></div>'}
  /* v295 (sahip, 29.12.2026): Üretim'deki gibi «Liste» ve «Fişler» görünümü; ilk açılışta aynı kural: yöneticide fişler, ötekilerde liste */
  const listeMi=()=>{const p=window.EKR&&EKR.pc();let v=null;try{v=localStorage.getItem(p?"etGorPc":"etGor")}catch(x){}return v?v==="liste":p||!isAdmin()};
  const dg=(a,t,c,id)=>'<button type="button" class="btn '+c+'" data-et="'+a+'" data-id="'+id+'">'+t+'</button>';
  function fis(e){const id=E(e.id),ok=tamam(e),l=(e.log||{}).etiket||{},n=icols(e).length,b=icols(e).filter((c,i)=>(e.etiket||{})["k"+i]).length;
    return'<div class="etF'+(acil(e)?" ac":ok?" ok":"")+'"><div class="izgK" data-et="fis" data-id="'+id+'" title="'+E(e.no+" · "+(e.musteri||""))+'">'+izgaraIc(e)+'</div>'
      +(ok?'<div class="etT">✅ '+E([lz(e)?zamanTR(lz(e)):"Etiketi yapıldı",l.kim].filter(Boolean).join(" · "))+'</div>':b?'<div class="etN">'+b+" / "+n+' ölçünün etiketi basıldı</div>':"")
      +'<div class="etFb">'+(ok?dg("bas","🖨️ Yeniden bas","b7",id)+dg("geri","↩ Yapılmadı","b6",id):dg("bas","🏷️ Etiket hazırla","b7",id)+dg("tamam","✓ Yapıldı","b3",id))+'</div></div>'}
  const ciz1=L=>listeMi()?L.map(kart).join(""):L.length?'<div class="izg etI">'+L.map(fis).join("")+'</div>':"";
  const gorBar=()=>{const l=listeMi(),G=(on,d,t)=>'<button type="button" class="gorS'+(on?" on":"")+'" data-eg="'+d+'" aria-pressed="'+on+'">'+GORIK[d==="liste"?"kisa":"form"]+'<span>'+t+'</span></button>';return'<div class="gorW iki">'+G(l,"liste","Liste")+G(!l,"fis","Fişler")+'</div>'+(l?"":'<div class="gorB"><b>Fişler <small>· büyütmek için dokunun</small></b></div>')};
  const bas_=(t,n,c)=>'<h4 class="etH'+(c?" "+c:"")+'">'+t+' <span>('+n+')</span></h4>';
  function ciz(){if(panel!=="etiket")return;const K=$("eList");if(!K)return;const W=trn($("eq").value.trim()).split(/\s+/).filter(Boolean),A=isE.filter(acik),Y=sirala(A.filter(e=>!tamam(e))),O=A.filter(tamam).sort((a,b)=>lz(b)-lz(a));
    $("eTabs").innerHTML=[["yok","⏳ YAPILMAYANLAR",Y.length],["var","✅ YAPILANLAR",O.length]].map(([k,t,n])=>'<button type="button" data-t="'+k+'" class="'+(k===T&&!W.length?"on":"")+'">'+t+" ("+n+")</button>").join("");
    const gr=L=>GR.map(([k,t])=>{const G=L.filter(e=>grup(e)===k);return G.length?bas_(t,G.length,k==="acil"?"ac":"")+ciz1(G):""}).join("");let h;const gb=gorBar(),GB=$("eGor");if(GB._h!==gb){GB._h=gb;GB.innerHTML=gb}
    if(W.length){const y=Y.filter(e=>eslesir(e,W)),o=O.filter(e=>eslesir(e,W));h=(y.length?bas_("⏳ Etiketi yapılmayan",y.length)+ciz1(y):"")+(o.length?bas_("✅ Etiketi yapılan",o.length)+ciz1(o):"")||'<div class="empty">Aramaya uygun açık iş yok. Biten işin etiketi: İş Emirleri’nde arayın › iş kartı › «⋯ Diğer işlemler» › «🏷️ Etiket».</div>'}
    else if(T==="yok")h=gr(Y)||'<div class="empty">🎉 Etiketi bekleyen iş yok.</div>';
    else h=O.length?'<div class="mut etM">Yeni yapılan üstte. İşin kilosu yazılınca buradan kendiliğinden kalkar.</div>'+ciz1(O):'<div class="empty">Etiketi yapılmış açık iş yok.</div>';
    if(K._h!==h){K._h=h;K.innerHTML=h}isfSigdir()}
  /* fişte ve üretim kartında tek satır */
  function durum(e){const g=e.etiketsiz&&lz(e)?" · "+E(zamanTR(lz(e))):"";
    if(!acik(e))return e.etiketsiz?'<div class="who">⚠️ Etiketsiz devam edildi'+g+'</div>':"";
    return tamam(e)?'<div class="who" style="color:#0f766e;font-weight:800">🏷️ Etiketi hazır ✅</div>':'<div class="note" style="margin-top:6px">🏷️ Etiketi henüz yapılmadı'+(e.etiketsiz?" (etiketsiz devam edildi"+g+")":"")+'</div>'}
  /* tek dokunuş: 15 sn «↩ Geri al» (geri.js yazGeri eski değerleri geri yazar) */
  async function isaret(e,ok){if(!asamaYap("etiket"))return toast("Etiket işlemi için yetkiniz yok.");const y="isEmirleri/"+e.id+"/",up={},a=await taze(y+"asama");if(a===null||a==="bitti")return toast(e.no+(a===null?" silinmiş.":" bitmiş; etiketi artık burada değil."));
    if(ok){up[y+"etiketYapildi"]=true;up[y+"etiketsiz"]=null;up[y+"log/etiket"]={kg:null,kim:ad(),zaman:TS()}}else{up[y+"etiketYapildi"]=null;up[y+"log/etiket"]=null;up[y+"etiket"]=null}
    hrkEk(up,e.id,{tur:ok?"etiketok":"etiketyok"});await yazGeri(up,e.no+(ok?": etiketi yapıldı":": etiketi yapılmadı olarak işaretlendi"),e.id)}
  let mesgul=false;
  function kur(){const K=$("eList");if(!K)return;$("eTabs").onclick=ev=>{const b=ev.target.closest("[data-t]");if(!b)return;T=b.dataset.t;$("eq").value="";ciz();window.scrollTo(0,0)};$("eq").oninput=ciz;
    $("eGor").onclick=ev=>{const b=ev.target.closest("[data-eg]");if(!b)return;try{localStorage.setItem(window.EKR&&EKR.pc()?"etGorPc":"etGor",b.dataset.eg)}catch(x){}ciz()};
    K.onclick=async ev=>{const b=ev.target.closest("[data-et]");if(!b||mesgul)return;const e=isBulId(b.dataset.id),a=b.dataset.et;if(!e)return toast("Bu iş artık listede değil.");
      if(a==="fis")return void izgaraAcG(e.id);if(a==="bas"){if(!asamaYap("etiket"))return toast("Etiket işlemi için yetkiniz yok.");return void etiketAc(e)}
      mesgul=true;b.disabled=true;try{await isaret(e,a==="tamam")}catch(x){toast(errText(x))}finally{mesgul=false;b.disabled=false}}}
  kur();window.ETB={ciz:ciz,bekler:bekler,acil:acil,durum:durum};
})();
