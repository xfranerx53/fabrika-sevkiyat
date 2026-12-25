/* musfis.js — (v263) 📤 MÜŞTERİYE SİPARİŞ FİŞİ: İş Emirleri › «Müşteriye sipariş fişi gönder». Müşterinin firma adı ve önceki işleri bağlantıya konur (veritabanına yazılmaz, sunucuya gitmez: # kısmı);
   müşteri siparis-fisi.html'de doldurup WhatsApp'tan geri yollar. Fişin biçimi: siparis-fisi.js başı.
   Müşteriye gitmeyen bilgiler: formül, kalsit/granür, mikron, korona, fiyat, iç notlar. Yalnız ürün türü, malzeme, ölçü, işin adı ve iş no gider.
   İLERİDE: gelen fişten iş emri açma (window.SIPFIS.coz ile okunur); sahibi isteyince yapılacak. */
(function(){
  const $=i=>document.getElementById(i),E=s=>esc(s==null?"":s),ADRES="https://sevkiyat-fc22b.web.app/siparis-fisi.html",kat=s=>String(s||"").toLocaleUpperCase("tr").replace(/\s+/g," ").trim();
  let D=null,L=[],SEC=new Set(),kodYuk=null;
  const fisJs=()=>window.SIPFIS?Promise.resolve():kodYuk||(kodYuk=new Promise((ok,no)=>{const s=document.createElement("script");s.src="siparis-fisi.js";s.onload=ok;s.onerror=()=>{kodYuk=null;no(new Error("Bağlantı hazırlanamadı, internetinizi kontrol edin."))};document.head.appendChild(s)}));
  /* stok adından tür: «KA.HDPE BASKILI ATLET POŞET» → atlet */
  const tur=(st,ur)=>{const s=kat(st)+" "+kat(ur);return/ÇÖP/.test(s)?"cop":/RULO/.test(s)?"rulo":/STREÇ|STRECH/.test(s)?"strec":/KULPLU|ÇANTA/.test(s)?"kulplu":/EL ?GEÇME|TAKVİYE/.test(s)?"elgec":/ATLET/.test(s)?"atlet":/TORBA|NAYLON/.test(s)?"torba":"diger"};
  const sayi=s=>String(s||"").replace(/T\.?\s*AÇIK|KAPALI|CM/gi,"").replace(/\s*[*xX×]\s*/g,"+").replace(/\s+/g," ").trim().replace(/^-$/,"");
  function gecmis(m){const K=kat(m),v=new Set(),R=[];if(!K)return R;
    isE.filter(e=>kat(e.musteri)===K).sort((a,b)=>(+b.eklenmeTarihi||0)-(+a.eklenmeTarihi||0)).forEach(e=>icols(e).forEach(c=>{const en=sayi(c.en),by=sayi(c.boy),k=tur(e.stok,c.urunAdi),a=/^-?$/.test(String(e.isAdi||"").trim())?"":String(e.isAdi).trim(),o=[en,by].filter(Boolean).join(" × ")+(en||by?" cm":""),z=[k,kat(a),o].join("|");
      if((!o&&!a)||v.has(z))return;v.add(z);const x={k,r:String(e.no||"")||"önceki iş",a,o},ml=/LDPE/.test(kat(e.stok))?"l":/HDPE/.test(kat(e.stok))?"h":"";if(ml)x.m=ml;R.push(x)}));return R.slice(0,15)}
  const AD={rulo:"Rulo poşet",atlet:"Atlet poşet",elgec:"El geçme poşet",kulplu:"Kulplu çanta",torba:"Torba",cop:"Çöp torbası",strec:"Streç film",diger:"Diğer ürün"};
  function listele(){L=gecmis($("mfM").value);SEC=new Set(L.map((x,i)=>i).slice(0,8));
    $("mfL").innerHTML=L.length?'<div class="mut" style="font-size:14px;margin:4px 0 6px">Fişte «önceki siparişleriniz» olarak çıkacaklar (müşteri yalnız miktarı yazar):</div>'+L.map((x,i)=>'<label class="vpC" style="margin:6px 0"><input type="checkbox" data-mf="'+i+'"'+(SEC.has(i)?" checked":"")+'><span><b>'+E(AD[x.k]+(x.a?" · "+x.a:""))+'</b><small>'+E([x.o,x.r].filter(Boolean).join(" · "))+'</small></span></label>').join(""):$("mfM").value.trim()?'<div class="mut" style="font-size:14px;margin:4px 0">Bu ad için önceki iş yok; müşteri ürünlerini kendisi seçer.</div>':""}
  function ac(){if(!canIsAc())return toast("Sipariş fişini muhasebe, depo görevlisi ve yönetici gönderebilir.");
    if(!D){D=document.createElement("dialog");D.id="dMf";D.innerHTML='<h3 style="margin-bottom:4px">📤 Müşteriye sipariş fişi</h3><p class="mut" style="font-size:14px;margin-bottom:8px">Müşteri bağlantıyı açar, siparişini doldurur ve WhatsApp’tan bize geri yollar.</p>'
      +'<label for="mfM">Müşteri <span class="mut">(boş bırakılabilir)</span></label><input id="mfM" list="mfD" maxlength="120" autocomplete="off" placeholder="Firma adı"><datalist id="mfD"></datalist><div id="mfL"></div>'
      +'<button type="button" class="btn b3" data-mfy="wa">📤 WhatsApp’tan gönder</button><div style="display:flex;gap:8px"><button type="button" class="btn b6" data-mfy="kop">🔗 Bağlantıyı kopyala</button><button type="button" class="btn b6" data-mfy="gor">👁 Müşteri ne görecek?</button></div><button type="button" class="btn b6" data-mfy="bos">🖨️ Boş fiş (kâğıda elle doldurmak için)</button>'
      +'<details class="ynKu" style="margin-top:10px"><summary>📥 Müşteriden gelen fişi aç</summary><textarea id="mfG" rows="3" placeholder="WhatsApp’tan gelen mesajı buraya yapıştırın" style="margin-top:6px"></textarea><button type="button" class="btn b1" data-mfy="ac">Fişi aç</button></details><div class="err" id="mfE"></div><button type="button" class="btn b7" data-mfy="kapat">Kapat</button>';
      document.body.appendChild(D);$("mfM").addEventListener("input",listele);D.addEventListener("change",e=>{const c=e.target;if(c.dataset.mf!=null)c.checked?SEC.add(+c.dataset.mf):SEC.delete(+c.dataset.mf)});D.addEventListener("click",tikla)}
    $("mfD").innerHTML=[...new Set(isE.filter(e=>!(window.SU&&SU.stokMu(e))).map(e=>String(e.musteri||"").trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"tr")).map(a=>'<option value="'+E(a)+'">').join("");$("mfM").value="";$("mfG").value="";$("mfE").textContent="";listele();D.showModal();fisJs().catch(()=>{})}
  async function baglanti(){const f=$("mfM").value.trim().slice(0,120),u=L.filter((x,i)=>SEC.has(i));if(!f&&!u.length)return ADRES;await fisJs();const o={v:1};if(f)o.f=f;if(u.length)o.u=u;return ADRES+"#m="+await SIPFIS.kodla(o)}
  const mesaj=b=>"Merhaba, siparişinizi aşağıdaki bağlantıdan doldurup bize iletebilirsiniz:\n"+b+"\n\nMAG AMBALAJ\nTel: 0212 652 66 45 · WhatsApp: 0530 695 97 67";
  async function tikla(e){const b=e.target.closest("[data-mfy]"),y=b&&b.dataset.mfy;if(!y)return;$("mfE").textContent="";
    if(y==="kapat")return D.close();if(y==="bos")return void window.open(ADRES+"#bos","_blank","noopener");
    if(y==="ac"){const m=/#f=([01][A-Za-z0-9_-]{4,12000})/.exec($("mfG").value);if(!m)return void($("mfE").textContent="Mesajda fiş bağlantısı bulunamadı. Mesajın tamamını yapıştırın.");return void window.open(ADRES+"#f="+m[1],"_blank","noopener")}
    try{if(y==="wa"||y==="gor"){const w=window.open("","_blank"),l=await baglanti(),u=y==="gor"?l:"https://wa.me/?text="+encodeURIComponent(mesaj(l));if(w){w.opener=null;w.location.href=u}else location.href=u}
      else if(y==="kop"){const l=await baglanti();await navigator.clipboard.writeText(l);toast("✓ Bağlantı kopyalandı")}}catch(x){$("mfE").textContent=errText(x)}}
  $("iMusF").onclick=ac;
  const gor=()=>{let g=false;try{g=canIsAc()}catch(e){}$("iMusF").classList.toggle("hide",!g)};(window.menuIs=window.menuIs||[]).push(gor);setInterval(gor,3000);gor();
})();
