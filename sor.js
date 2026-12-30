/* sor.js — (v249) 🖐️ RESİMLİ SORU: yazılı «Tamam / İptal» yerine iki büyük düğme (✕ Hayır · ✓ Evet) ve resim
   Neden: çalışanların çoğu Türkçe okumuyor; tarayıcının yazılı sorusu okunmadan geçiliyordu (ör. AS-7061). Operatör ve şoförün gördüğü sorular buradan geçer.
   if(!await sor({v:resim, b:başlık, a:açıklama, u:[uyarı satırları], kr:1 kırmızı}))return;      Esc / geri / dışına dokunma = Hayır
   sorAsama(e,"kesim","depo",{u,geri}) → «✂️ KESİM ➜ 📦 DEPO»      sorResim(foto,[satırlar])
   window.stokResim(k) → sayımda kalemin resmi: kayıtlı fotoğrafı, yoksa rengi (masterbatch, mürekkep) ya da koli/masura/palet çizimi */
(function(){
  window.sor=function(o){return new Promise(function(res){var d=document.createElement("dialog"),c=false;d.id="dSor";
    if(!d.showModal)return res(confirm([o.b,o.a].concat(o.u||[]).filter(Boolean).join("\n")));
    d.innerHTML=(o.v?'<div class="soV">'+o.v+'</div>':'')+(o.b?'<div class="soB">'+esc(o.b)+'</div>':'')+(o.a?'<div class="soA"'+(o.ham?" data-ham":"")+'>'+esc(o.a)+'</div>':'')
      +(o.u&&o.u.length?'<div class="soU"><b>⚠️ '+esc(o.ub||"Dikkat")+'</b>'+o.u.map(function(x){return'<span'+(o.ham?" data-ham":"")+'>☐ '+esc(x)+'</span>'}).join("")+'</div>':'')
      +(o.y?'<button type="button" class="btn b2 soY" data-sor="yan">'+esc(o.y)+'</button>':'') /* v284: üçüncü seçenek → "yan" döner */
      +'<div class="soD"><button type="button" class="btn b6" data-sor="hayir"><i>✕</i>'+esc(o.h||"Hayır")+'</button><button type="button" class="btn '+(o.kr?"b5":"soE")+'" data-sor="evet"><i>✓</i>'+esc(o.e||"Evet")+'</button></div>';
    d.onclick=function(ev){var b=ev.target.closest&&ev.target.closest("[data-sor]");if(!b)return;c=b.dataset.sor==="yan"?"yan":b.dataset.sor==="evet";d.close()};
    d.addEventListener("close",function(){d.remove();res(c)});document.body.appendChild(d);d.showModal()})};
  var par=function(k){var t=String((typeof ASL!=="undefined"&&ASL[k])||k),i=t.indexOf(" ");return i>0?[t.slice(0,i),t.slice(i+1)]:["📋",t]};
  var kutu=function(k,s){var p=par(k);return'<div class="soK'+(s?" "+s:"")+'"><i>'+p[0]+'</i><b>'+esc(p[1])+'</b></div>'};
  window.sorAsama=function(e,k1,k2,o){o=o||{};return sor({v:kutu(k1)+'<span class="soOk'+(o.geri?" gr":"")+'">'+(o.geri?"↩":"➜")+'</span>'+kutu(k2,"he"),b:e.no,a:e.musteri||"",ham:1,u:o.u,ub:"Tik konmamış",e:o.e,h:o.h})};
  window.sorResim=function(foto,L){return(foto?'<img class="soF" src="'+foto+'" alt="">':'')+(L&&L.length?'<div class="soL">'+L.map(function(x){return'<div class="'+(x[3]||"")+'"><i>'+x[0]+'</i><span><b>'+esc(x[1])+'</b><small data-ham>'+esc(x[2]||"")+'</small></span></div>'}).join("")+'</div>':'')};

  /* ---------- 📋 sayımda kalemin resmi ---------- */
  var RENK=[[/ALTIN/,"linear-gradient(135deg,#8a6414,#f6dd8c 45%,#b8861b 70%,#f3d57a)"],[/GÜMÜŞ/,"linear-gradient(135deg,#7b838c,#f3f5f7 45%,#9aa2ab 70%,#e3e6ea)"],[/BAKIR/,"linear-gradient(135deg,#7a3b16,#e9a878 45%,#a3542a 70%,#dd9562)"],
    [/BORDO/,"#8e1230"],[/LACİVERT/,"#14235c"],[/MAGENTA/,"#d6007a"],[/TURUNCU|ORANJ/,"#f97316"],[/FİLDİŞİ/,"#f6eeda"],[/KREM/,"#fbe9bf"],[/BEJ/,"#dcc49b"],[/KAHVE/,"#5b3417"],[/KIRMIZI/,"#d31a1a"],[/YEŞİL/,"#15803d"],[/MAVİ/,"#1557c0"],[/SARI/,"#facc15"],[/SİYAH/,"#111111"],[/BEYAZ/,"#ffffff"]];
  var svg=function(x){return'<svg viewBox="0 0 56 56" aria-hidden="true">'+x+'</svg>'},yz=function(x,y,s,t,f){return'<text x="'+x+'" y="'+y+'" font-size="'+s+'" font-weight="800" text-anchor="middle" fill="'+(f||"#0f172a")+'" font-family="Arial,Helvetica,sans-serif">'+esc(t)+'</text>'};
  document.addEventListener("error",function(e){var t=e.target;if(t&&t.classList&&t.classList.contains("syI"))t.remove()},true);
  window.stokResim=function(k,cizim){var ad=String(k.ad||"").toLocaleUpperCase("tr-TR"),kt=String(k.kategori||"").toLocaleUpperCase("tr-TR"),h=ad+" "+kt,f=window.stokFoto?stokFoto(k):"";
    /* v254: fotoğraf çizimin üstüne biner; inmezse (internetsiz ilk açılış) alttaki renk/çizim görünür */
    if(f&&!cizim)return'<span class="syF">'+window.stokResim(k,1)+'<img class="syI" loading="lazy" decoding="async" src="'+f+'" alt=""></span>';
    if(/MASTERBATCH|MÜREKKEP/.test(h)){for(var i=0;i<RENK.length;i++)if(RENK[i][0].test(ad)){var e=[(/%\s?\d+/.exec(ad)||[])[0],/ÖRTÜCÜ/.test(ad)?"ÖRTÜCÜ":""].filter(Boolean); /* aynı renkte iki kalem karışmasın */
      return'<span class="syR rn" style="background:'+RENK[i][1]+'">'+e.map(function(x){return'<em>'+esc(x)+'</em>'}).join("")+'</span>'}}
    if(/MASURA/.test(h)){var n=(/^\s*(\d+)/.exec(ad)||[])[1]||"";return'<span class="syR ci">'+svg('<path d="M12 14v28a16 6 0 0 0 32 0V14z" fill="#c99b62" stroke="#0f172a" stroke-width="2"/><ellipse cx="28" cy="14" rx="16" ry="6" fill="#e3bd88" stroke="#0f172a" stroke-width="2"/><ellipse cx="28" cy="14" rx="8" ry="3" fill="#5b3417"/>'+(n?yz(28,38,18,n,"#fff"):""))+'</span>'}
    if(/PALET/.test(h)&&!/KOLİ|STRE/.test(h)){var o=(/(\d+)\s*[X×*]\s*(\d+)/.exec(ad)||[]);return'<span class="syR ci">'+svg('<g fill="#d6a566" stroke="#0f172a" stroke-width="1.800"><path d="M4 12h48v6H4zM4 32h48v6H4z"/><path d="M6 18h9v14H6zM23.500 18h9v14h-9zM41 18h9v14h-9z"/></g>'+(/EPAL/.test(ad)?'<rect x="9" y="19" width="38" height="13" rx="2" fill="#1557c0" stroke="#0f172a" stroke-width="1.500"/>'+yz(28,29.500,11,"EPAL","#fff"):"")+(o[1]?yz(28,52,12,o[1]+"×"+o[2]):""))+'</span>'}
    if(/KOLİ|KRAFT/.test(h)){var b=/KÜÇÜK/.test(ad)?.72:/ORTA/.test(ad)?.86:1,w=44*b,y=34*b,x0=28-w/2,y0=42-y,mr=/EKO/.test(ad)?["#15803d","EKO"]:/ROLLO/.test(ad)?["#1557c0","ROLLO"]:/MAGPACK/.test(ad)?["#c82333","mag"]:null,m=(/\d+(?:[.,]\d+)?\s?(?:KG|GR)|\d+\s?[X×]\s?\d+/.exec(ad)||[])[0]||(/ÇÖP/.test(ad)?"ÇÖP":/ÇANTA/.test(ad)?"ÇANTA":/İHRACAT/.test(ad)?"İHR.":/POŞET/.test(ad)?"POŞET":/30LUK/.test(ad)?"30":"");
      return'<span class="syR ci">'+svg('<rect x="'+x0+'" y="'+y0+'" width="'+w+'" height="'+y+'" rx="2" fill="#d9ac73" stroke="#0f172a" stroke-width="2"/><path d="M'+x0+' '+(y0+y*.26)+'h'+w+'" stroke="#0f172a" stroke-width="1.500"/>'+(mr?'<rect x="'+(x0+1)+'" y="'+(y0+y*.42)+'" width="'+(w-2)+'" height="'+(y*.36)+'" fill="'+mr[0]+'"/>'+yz(28,y0+y*.69,10*b,mr[1],"#fff"):'')+(m?yz(28,53,10.500,m):""))+'</span>'}
    return'<span class="syR em">'+(/VERNİK/.test(h)?"🧴":/ALKOL|SOLVENT|GLİKOL|KİMYA/.test(h)?"🧪":/HAMMADDE|GRANÜL/.test(h)?"⚪":/BANT/.test(h)?"🩹":/STRE/.test(h)?"🎞️":"📦")+'</span>'};
})();
