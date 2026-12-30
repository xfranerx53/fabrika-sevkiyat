/* kurcizim.js — (v248) 🖐️ YAZISIZ RESİMLİ KURULUM ANLATIMI (sahibin isteği 24.12.2026: çalışanların çoğu Türkçe okumuyor ya da teknolojiye uzak)
   Her adım bir telefon çizimi: kırmızı halka = basılacak yer, el = parmak. Aynı çizimler kur.js ekranında (oynayan), duvar kâğıdında ve WhatsApp resimlerinde kullanılır.
   kurSahne(ad, dur)  → svg metni (dur=1: hareketsiz, kâğıt/resim için)
   KUR_ADIM[tur]      → o telefonun sahne sırası. iPhone'da Paylaş'ın yeri Safari sürümüne göre değişir:
      ios27: adres satırının SOLUNDAKİ ≡ · ios26: adres satırının SAĞINDAKİ ••• · ios18 ve eskisi: alt çubuğun ortasındaki ⬆ · iosc (iPhone'da Chrome): üstte sağdaki ⬆
   kurOynat(el, tur)  → adımları sırayla oynatan kutu (dokununca sonraki adım) */
(function(){
  var K="#e11d48",N=0,
  F='font-family="Arial,Helvetica,sans-serif"',
  ci=function(x,y,r,f,e){return'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" '+(e||"")+'/>'},
  di=function(x,y,w,h,r,f,e){return'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+f+'" '+(e||"")+'/>'},
  yz=function(x,y,s,t,f,e){return'<text x="'+x+'" y="'+y+'" font-size="'+s+'" fill="'+(f||"#0f172a")+'" '+F+' '+(e||"")+'>'+t+'</text>'},
  yo=function(d,c,w,e){return'<path d="'+d+'" fill="none" stroke="'+(c||"#0f172a")+'" stroke-width="'+(w||3)+'" stroke-linecap="round" stroke-linejoin="round" '+(e||"")+'/>'},
  sim=function(x,y,s){var id="ks"+(++N);return'<clipPath id="'+id+'"><rect x="'+x+'" y="'+y+'" width="'+s+'" height="'+s+'" rx="'+(s*.22)+'"/></clipPath><image href="icon-192.png" x="'+x+'" y="'+y+'" width="'+s+'" height="'+s+'" clip-path="url(#'+id+')"/>'},
  /* simgeler: merkez x,y */
  I={
    paylas:function(x,y,c,o){o=o||1;return'<g transform="translate('+x+','+y+') scale('+o+')">'+yo("M0 5V-10M-5 -5.5L0 -10.5L5 -5.5M-4.5 -3H-8V11H8V-3H4.5",c,2.6)+'</g>'},
    arti:function(x,y,c,o){o=o||1;return'<g transform="translate('+x+','+y+') scale('+o+')">'+di(-10,-10,20,20,5,"none",'stroke="'+c+'" stroke-width="2.6"')+yo("M0 -5V5M-5 0H5",c,2.6)+'</g>'},
    uc:function(x,y,c,dik){return[-7,0,7].map(function(k){return ci(dik?x:x+k,dik?y+k:y,2.6,c)}).join("")},
    cizgi:function(x,y,c){return yo("M"+(x-9)+" "+(y-6)+"h18M"+(x-9)+" "+y+"h18M"+(x-9)+" "+(y+6)+"h11",c,2.8)},
    asagi:function(x,y,c){return yo("M"+(x-7)+" "+(y-3)+"l7 7l7 -7",c,3.4)},
    geri:function(x,y,c){return yo("M"+(x+3)+" "+(y-7)+"l-7 7l7 7",c,3)},
    sekme:function(x,y,c){return di(x-9,y-5,13,13,3,"none",'stroke="'+c+'" stroke-width="2.4"')+yo("M"+(x-4)+" "+(y-9)+"h9a4 4 0 0 1 4 4v9",c,2.4)},
    indir:function(x,y,c,o){return'<g transform="translate('+x+','+y+') scale('+(o||1)+')">'+di(-9,-15,18,30,4,"none",'stroke="'+c+'" stroke-width="2.8"')+yo("M0 -8V6M-4.500 1.500L0 6L4.500 1.500",c,2.8)+'</g>'},
    tamam:function(x,y,c,o){return'<g transform="translate('+x+','+y+') scale('+(o||1)+')">'+yo("M-8 0L-2.500 6L8 -6",c,4)+'</g>'},
    carpi:function(x,y,c,o){return'<g transform="translate('+x+','+y+') scale('+(o||1)+')">'+yo("M-6 -6L6 6M6 -6L-6 6",c,3.4)+'</g>'},
    zil:function(x,y,o){return'<g transform="translate('+x+','+y+') scale('+o+')"><path d="M0 -20c-9 0-13 7-13 15c0 10-5 13-5 16h36c0-3-5-6-5-16c0-8-4-15-13-15z" fill="#fbbf24" stroke="#0f172a" stroke-width="2.600" stroke-linejoin="round"/><path d="M-5 14a5 5 0 0 0 10 0z" fill="#0f172a"/></g>'},
    kisi:function(x,y,c){return ci(x,y-4,4.6,c)+'<path d="M'+(x-8)+' '+(y+9)+'a8 7 0 0 1 16 0z" fill="'+c+'"/>'},
    kilit:function(x,y,c){return di(x-7,y-2,14,11,2.5,c)+yo("M"+(x-4)+" "+(y-2)+"v-4a4 4 0 0 1 8 0v4",c,2.4)}
  };
  /* parmak: ucu (0,0); r derece döner (0 = aşağıdan yukarı gösterir, 180 = yukarıdan aşağı) */
  function el(x,y,r){var S='<rect x="-9" y="0" width="18" height="52" rx="9"/><rect x="8" y="25" width="15" height="32" rx="7.500"/><rect x="21" y="29" width="14" height="30" rx="7"/><rect x="-14" y="38" width="49" height="42" rx="17"/><rect x="-27" y="36" width="15" height="36" rx="7.500" transform="rotate(-32 -20 54)"/>';
    return'<g transform="translate('+x+','+y+') rotate('+(r||0)+')"><circle class="kDal" r="15" fill="none" stroke="'+K+'" stroke-width="5"/><g class="kEl"><rect x="-13" y="74" width="47" height="26" rx="6" fill="#2563eb" stroke="#0f172a" stroke-width="3.500"/><g fill="#0f172a" stroke="#0f172a" stroke-width="7" stroke-linejoin="round">'+S+'</g><g fill="#ffd8a8">'+S+'</g></g></g>'}
  var hal=function(x,y,w,h,r){return'<rect class="kHal" x="'+(x-w/2)+'" y="'+(y-h/2)+'" width="'+w+'" height="'+h+'" rx="'+(r==null?h/2:r)+'" fill="none" stroke="'+K+'" stroke-width="6"/>'};
  var bas=function(x,y,w,h,r,px){return hal(x,y,w,h,r)+el(px||x,y+h/2+2)},basU=function(x,y,w,h,r,px,d){return hal(x,y,w,h,r)+el(px||x,y-h/2-2,d||180)};
  var cizgi=function(y,w,x){return di(x||34,y,w,9,4.500,"#dbe2ea")};
  var sayfa=function(){return sim(88,64,64)+cizgi(146,150,45)+cizgi(166,120,60)+di(40,196,160,54,12,"#eef2f7")+di(40,262,160,54,12,"#eef2f7")};
  function telefon(ic,ios,zem){var id="kc"+(++N);return'<defs><clipPath id="'+id+'"><rect x="14" y="14" width="212" height="432" rx="28"/></clipPath></defs>'+di(4,4,232,452,38,"#111827")+'<g clip-path="url(#'+id+')">'+di(14,14,212,432,28,zem||"#fff")+ic[0]+'</g>'+(ios?di(86,23,68,18,9,"#111827"):ci(120,31,6.5,"#111827"))+(ic[1]||"")}
  var karart=di(14,14,212,432,0,"rgba(15,23,42,.38)"),mavi="#2563eb",gri="#94a3b8";

  /* ---------- iPhone çubukları ---------- */
  var cub27=ci(38,410,17,"#eef2f7")+I.geri(38,410,"#475569")+di(60,392,124,36,18,"#eef2f7")+I.cizgi(80,410,"#0f172a")+cizgi(406,54,100)+ci(206,410,17,"#eef2f7")+I.sekme(206,410,"#475569"),
      cub26=ci(38,410,17,"#eef2f7")+I.geri(38,410,"#475569")+di(60,392,122,36,18,"#eef2f7")+cizgi(406,70,86)+ci(204,410,17,"#eef2f7")+I.uc(204,410,"#0f172a"),
      cub18=di(14,350,212,96,0,"#f1f5f9")+di(28,358,184,30,10,"#fff")+cizgi(369,90,75)+I.geri(40,412,mavi)+yo("M76 405l7 7l-7 7","#cbd5e1",3)+I.paylas(120,411,mavi,1.15)+yo("M152 403h9v17h-9zM161 403h9v17h-9z",mavi,2.4)+I.sekme(204,411,mavi);
  var menu=function(x,y,w){return karart+di(x,y,w,196,18,"#fff")+I.paylas(x+26,y+28,mavi,1.1)+yz(x+48,y+34,17,"Paylaş","#0f172a",'font-weight="700"')+[74,114,154].map(function(k){return ci(x+26,y+k,8,"#e2e8f0")+cizgi(y+k-4,w-76,x+48)}).join("")};
  var kagit=function(y,ic){return karart+di(14,y,212,460-y,22,"#f8fafc")+ic},ust=function(y){return sim(30,y,40)+cizgi(y+8,90,82)+cizgi(y+24,60,82)};
  var liste=function(y){return di(26,y,188,156,14,"#fff")+ci(46,y+22,8,"#e2e8f0")+cizgi(y+18,100,66)+ci(46,y+58,8,"#e2e8f0")+cizgi(y+54,80,66)+I.arti(46,y+96,"#0f172a",1)+yz(66,y+101,14.5,"Ana Ekrana Ekle","#0f172a",'font-weight="700"')+ci(46,y+134,8,"#e2e8f0")+cizgi(y+130,90,66)};
  var evde=function(){var s="",k=0;for(var r=0;r<4;r++)for(var c=0;c<4;c++){var x=30+c*47,y=62+r*68;if(r===2&&c===1)continue;s+=di(x,y,38,38,10,["#cbd5e1","#94a3b8","#b6c2d1"][k++%3])+di(x+6,y+43,26,5,2.5,"#e2e8f0")}
    return s+sim(71,192,50)+yz(96,256,11,"MAG AMBALAJ","#fff",'font-weight="700" text-anchor="middle"')+di(26,372,188,60,22,"rgba(255,255,255,.28)")+[0,1,2,3].map(function(i){return di(38+i*44,383,38,38,10,"#cbd5e1")}).join("")};

  var S={
    /* ortak: karekod okutma */
    okut:function(){var q="",P=[[0,0],[0,1],[0,2],[1,0],[1,2],[2,0],[2,1],[2,2],[5,0],[5,1],[5,2],[6,0],[6,2],[7,0],[7,1],[7,2],[0,5],[0,6],[0,7],[1,5],[1,7],[2,5],[2,6],[2,7],[4,4],[4,6],[5,5],[6,4],[6,6],[7,5],[7,7],[4,1],[3,4],[1,4],[4,2],[6,7]];P.forEach(function(p){q+=di(68+p[1]*13,146+p[0]*13,13.4,13.4,0,"#0f172a")});
      return[di(14,14,212,432,0,"#334155")+di(56,134,128,128,6,"#fff")+q+yo("M44 158V122H80M160 122H196V158M196 238V274H160M80 274H44V238","#facc15",6)+ci(120,402,22,"#fff",'stroke="#94a3b8" stroke-width="5"'),'<rect class="kTar" x="50" y="140" width="140" height="5" rx="2" fill="'+K+'"/>']},
    baglanti:function(){return[di(14,14,212,432,0,"#334155")+di(56,104,128,128,6,"#fff")+di(68,116,104,104,0,"#cbd5e1")+di(36,262,168,42,21,"#facc15")+yo("M58 287l10 -10M60 280l-3 3a6 6 0 0 0 8 8l3 -3M66 284l3 -3a6 6 0 0 0 -8 -8l-3 3","#0f172a",2.4)+yz(83,288,15,"magambalaj…","#0f172a",'font-weight="700"')+ci(120,402,22,"#fff",'stroke="#94a3b8" stroke-width="5"'),bas(120,283,186,58,29,130)]},
    /* Android */
    a_bekle:function(){return[sayfa(),di(40,196,160,54,14,"#cbd5e1")+'<g transform="translate(120,223)">'+yo("M-8 -12H8M-8 12H8M-6 -12c0 8 12 16 12 24M6 -12c0 8 -12 16 -12 24","#475569",3)+'</g>'+el(120,300)]},
    a_yukle:function(){return[sayfa(),di(36,192,168,62,16,"#15803d")+I.indir(120,223,"#fff",1.25)+bas(120,223,190,84,24,132)]},
    a_onay:function(){return[sayfa()+karart+di(24,196,192,156,20,"#fff")+sim(42,214,48)+yz(100,235,14.5,"MAG AMBALAJ","#0f172a",'font-weight="700"')+cizgi(246,70,102)+di(38,284,76,46,23,"#e2e8f0")+I.carpi(76,307,"#64748b")+di(124,284,80,46,23,mavi)+yz(164,313,18,"Yükle","#fff",'font-weight="700" text-anchor="middle"'),bas(164,307,98,64,32,160)]},
    e_uc:function(){return[di(14,14,212,64,0,"#f1f5f9")+di(28,46,150,26,13,"#fff")+cizgi(55,90,44)+I.uc(204,59,"#0f172a",1)+'<g transform="translate(0,30)">'+sayfa()+'</g>',bas(204,59,40,44,20,200)]},
    e_ekle:function(){return[sayfa()+karart+di(66,34,154,300,14,"#fff")+[58,94,130,226,262,298].map(function(y){return ci(88,y,7,"#e2e8f0")+cizgi(y-4,84,106)}).join("")+I.indir(88,178,mavi,.82)+yz(106,175,13.5,"Ana ekrana","#0f172a",'font-weight="700"')+yz(106,191,13.5,"ekle","#0f172a",'font-weight="700"'),bas(143,178,160,50,14,160)]},
    ev_a:function(){return[evde(),bas(96,217,72,72,20,102)]},
    ev_i:function(){return[evde(),bas(96,217,72,72,20,102)]},
    /* iPhone */
    i27_1:function(){return[sayfa()+cub27,basU(80,410,44,44,22,80,180)]},
    i27_2:function(){return[sayfa()+menu(26,176,176),bas(114,204,184,46,16,130)]},
    i26_1:function(){return[sayfa()+cub26,basU(204,410,46,46,23,202,195)]},
    i26_2:function(){return[sayfa()+menu(42,176,172),bas(128,204,180,46,16,140)]},
    i18_1:function(){return[sayfa()+cub18,basU(120,411,48,46,23,120,180)]},
    ic_1:function(){return[di(14,14,212,72,0,"#f1f5f9")+di(26,48,188,30,15,"#fff")+cizgi(58,90,50)+I.paylas(194,62,mavi,1)+'<g transform="translate(0,30)">'+sayfa()+'</g>',bas(194,62,42,42,21,192)]},
    i_asagi:function(){return[sayfa()+kagit(150,ust(166)+[0,1,2,3].map(function(i){return ci(48+i*48,244,18,"#dbe2ea")}).join("")+[0,1,2].map(function(i){return ci(48+i*48,308,18,"#fff",'stroke="#dbe2ea" stroke-width="2"')+di(39+i*48,304,18,8,4,"#dbe2ea")}).join("")+ci(192,308,18,"#fff",'stroke="#94a3b8" stroke-width="2"')+I.asagi(192,309,"#0f172a")),bas(192,308,50,50,25,188)]},
    i_ekle:function(){return[sayfa()+kagit(150,ust(166)+liste(222)),bas(120,318,204,46,14,150)]},
    i_kaydir:function(){return[sayfa()+kagit(150,ust(166)+liste(222)),'<g class="kKay">'+yo("M208 300V200M194 216L208 200L222 216",K,8)+'</g>'+bas(116,318,196,46,14,140)]},
    i_tamam:function(){return[di(14,14,212,432,0,"#eef2f7")+ci(44,72,17,"#fff")+I.carpi(44,72,"#475569",.9)+di(154,54,58,36,18,mavi)+yz(183,78,17,"Ekle","#fff",'font-weight="700" text-anchor="middle"')+di(28,120,184,76,16,"#fff")+sim(40,132,52)+yz(101,162,14.5,"MAG AMBALAJ","#0f172a",'font-weight="700"')+di(28,212,184,52,16,"#fff")+cizgi(234,90,44)+di(160,224,40,26,13,"#22c55e")+ci(187,237,11,"#fff"),bas(183,72,76,54,27,182)]},
    /* kurduktan sonra */
    giris:function(){return[sim(88,62,64)+di(32,152,176,50,12,"#fff",'stroke="#94a3b8" stroke-width="2.5"')+I.kisi(54,177,"#475569")+yz(74,184,18,"A b c","#94a3b8")+di(32,214,176,50,12,"#fff",'stroke="#94a3b8" stroke-width="2.5"')+I.kilit(54,239,"#475569")+yz(74,247,22,"• • • •","#475569")+di(32,282,176,56,14,"#2563eb")+I.tamam(120,310,"#fff",1.2),bas(120,310,194,74,22,132)]},
    bildirim:function(){return[sayfa()+karart+di(26,128,188,196,22,"#fff")+I.zil(120,186,1.35)+cizgi(226,110,65)+di(40,258,72,46,23,"#e2e8f0")+I.carpi(76,281,"#64748b")+di(124,258,78,46,23,"#15803d")+I.tamam(163,281,"#fff",1.2),bas(163,281,96,64,32,170)]}
  };
  window.KC={ci:ci,di:di,yz:yz,yo:yo,sim:sim,I:I,el:el,hal:hal,bas:bas,basU:basU,cizgi:cizgi,sayfa:sayfa,karart:karart,S:S}; /* iscizim.js bunlarla çizer */
  ["giris","bildirim","okut","baglanti"].forEach(function(a){S[a+"_a"]=S[a]}); /* aynı sahne, Android gövdesiyle */
  var IOS=/^(i\w+|ev_i|giris|bildirim|okut|baglanti)$/;
  window.kurSahne=function(ad,dur){var f=S[ad];if(!f)return"";return'<svg class="kSah'+(dur?" dur":"")+'" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 460" role="img" aria-hidden="true">'+telefon(f(),IOS.test(ad),/^ev_/.test(ad)?"#1e3a5f":"")+'</svg>'};
  /* sahnenin bir parçası (kâğıtta üç ayrı iPhone çubuğu için) */
  window.kurKirp=function(ad,x,y,w,h){return kurSahne(ad,1).replace('viewBox="0 0 240 460"','viewBox="'+[x,y,w,h].join(" ")+'"')};
  /* bağımsız duran, basmayı gösteren el (gerçek düğmenin altına konur) */
  window.kurEl=function(){return'<svg class="kSah kElT" viewBox="-40 -24 90 130" aria-hidden="true">'+el(0,0)+'</svg>'};
  window.kurOkSvg=function(){return'<svg viewBox="0 0 60 70" aria-hidden="true"><path d="M30 5V52M9 33L30 57L51 33" fill="none" stroke="#fff" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/><path d="M30 5V52M9 33L30 57L51 33" fill="none" stroke="'+K+'" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg>'};
  window.KUR_ADIM={android:["a_bekle","a_yukle","a_onay","ev_a"],elle:["e_uc","e_ekle","a_onay","ev_a"],ios27:["i27_1","i27_2","i_asagi","i_ekle","i_tamam","ev_i"],ios26:["i26_1","i26_2","i_asagi","i_ekle","i_tamam","ev_i"],ios18:["i18_1","i_kaydir","i_tamam","ev_i"],iosc:["ic_1","i_kaydir","i_tamam","ev_i"]};
  /* bu iPhone hangi düzende? (Safari 26+ işletim sistemi numarasını dondurur; gerçek sürüm «Version/27.x»te) */
  window.kurIosTur=function(u){if(/CriOS|FxiOS|EdgiOS|OPiOS|OPT\//.test(u))return"iosc";var m=/Version\/(\d+)/.exec(u),v=m?+m[1]:0;return v>=27?"ios27":v===26?"ios26":"ios18"};

  /* ---------- oynatıcı ---------- */
  var tm=null;
  window.kurDur=function(){clearInterval(tm);tm=null};
  window.kurOynat=function(kutu,tur,basla){var L=KUR_ADIM[tur]||[],i=basla||0;if(!kutu||!L.length)return;kurDur();
    kutu.innerHTML='<div class="kOyS"></div><div class="kOyN">'+L.map(function(x,k){return'<button type="button" data-kad="'+k+'" aria-label="'+(k+1)+'. adım">'+(k+1)+'</button>'}).join("")+'</div>';
    var s=kutu.querySelector(".kOyS"),B=kutu.querySelectorAll("[data-kad]");
    var git=function(k){i=(k+L.length)%L.length;s.innerHTML='<b class="kNo">'+(i+1)+'</b>'+kurSahne(L[i]);[].forEach.call(B,function(b,j){b.className=j===i?"on":j<i?"ge":""})},don=function(ms){clearInterval(tm);tm=setInterval(function(){if(!document.body.contains(kutu)||!kutu.offsetParent)return kurDur();git(i+1)},ms)};
    git(i);don(3200);
    kutu.onclick=function(e){var b=e.target.closest&&e.target.closest("[data-kad]");git(b?+b.dataset.kad:i+1);don(b?9000:5000)}};
  window.kurSerit=function(L,dur,bas){return'<div class="kSer">'+L.map(function(a,k){return'<div><b class="kNo">'+(k+(bas||1))+'</b>'+kurSahne(a,dur)+'</div>'}).join('<i class="kOk"></i>')+'</div>'};
})();
