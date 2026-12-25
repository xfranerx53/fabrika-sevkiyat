/* kisi.js — (v259) 👁 HESABINA GİR: ana yönetici, kendi hesabından çıkmadan ve şifre bilmeden bir çalışanın hesabını açar (Yönetici Paneli › Kişiler › kişi).
   Nasıl: sunucu (/kisi-gir) 5 dakikalık giriş jetonu verir → sessionStorage.kisiMod → sayfa yeniden açılır → app.js bu sekmede «kisi» adlı AYRI Firebase uygulamasını kullanır.
   Asıl oturum tarayıcıda olduğu gibi durur; geri dönmek için kisiMod silinip sayfa yenilenir. Yalnız o sekmeyi etkiler, en çok 2 saat sürer.
   Bu moddayken: kayıtlarda «ÖMER BOSTAN ➜ EMEL …» yazar (app.js ad()); oturum/çevrimiçi, vardiya, telefon aboneliği, «okundu» bilgisi, ilk giriş anlatımı ÇALIŞMAZ
   (çalışanın kendi kayıtları bozulmasın) — ilgili dosyalarda window.KISI denetimi. Ad ve şifre değiştirme gizlidir. */
(function(){
  const SURE=2*36e5,S=sessionStorage;
  const bekleyen=()=>{try{return+(window.bagDurum&&bagDurum().bekleyen)||0}catch(e){return 0}};
  const git=()=>{location.href=location.pathname+"?t="+Date.now()};
  window.kisiCik=async function(zorla){
    if(!zorla&&bekleyen()&&!confirm("Gönderilmemiş "+bekleyen()+" kayıt var. İnternet gelince gider; şimdi dönerseniz kaybolabilir.\n\nYine de kendi hesabınıza dönülsün mü?"))return;
    try{S.removeItem("kisiMod");S.setItem("kisiDon","1")}catch(e){}
    try{await Promise.race([auth.signOut(),new Promise(r=>setTimeout(r,2500))])}catch(e){}git()};
  window.kisiGir=async function(uid,adi){
    if(!isAdmin()||user.uid!==ANA_UID||uid===user.uid||window.KISI)return;
    if(bekleyen())return toast("Önce gönderilmemiş kayıtların gitmesini bekleyin.");
    if(!await sor({v:'<span style="font-size:56px">👁</span>',b:adi+" hesabına girilsin mi?",a:"Program onun gördüğü gibi açılır. Kendi hesabınızdan çıkmazsınız. Orada yaptığınız iş gerçektir ve sizin adınızla birlikte yazılır.",e:"Gir",h:"Vazgeç"}))return;
    try{toast("Açılıyor…");const c=await bilIstek("/kisi-gir",{uid});if(!c||!c.jeton)throw new Error("sunucu cevap vermedi");
      S.setItem("kisiMod",JSON.stringify({uid,ad:c.ad||adi,rol:c.rol||"",j:c.jeton,z:Date.now(),yon:String(rec.ad||"Yönetici").slice(0,40)}));git()}
    catch(e){toast("Açılamadı: "+(e&&e.message||e))}};
  if(window.KISI){
    document.documentElement.classList.add("kisiMod");
    const b=document.createElement("div");b.id="kisiSer";b.innerHTML='<span>👁 <b>'+esc(KISI.ad)+'</b><small>'+esc(KISI.rol)+' hesabındasınız</small></span><button type="button">↩ Hesabıma dön</button>';
    b.querySelector("button").onclick=()=>kisiCik();document.body.appendChild(b);
    /* «Çıkış» da kendi hesabına döndürür; bildirim.js'in «bu telefonun aboneliğini kaldır» işi çalışmadan önce yakalanır */
    window.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("[data-out]")){e.stopImmediatePropagation();e.preventDefault();kisiCik()}},true);
    const say=()=>{if(Date.now()-KISI.z>SURE)kisiCik(true)};say();setInterval(say,60000)}
  else if(S.getItem("kisiDon")){S.removeItem("kisiDon");let n=0;const t=setInterval(()=>{if(++n>40)return clearInterval(t);if(!isAdmin()||$("vMenu").classList.contains("hide"))return;clearInterval(t);if(window.yonAc)yonAc("kisi")},250)}
})();
