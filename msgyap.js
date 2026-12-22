/* msgyap.js — (v217) Outlook ileti dosyası (.msg) üretir: açılınca Outlook'un kendi YAZMA penceresi gelir (kime, konu, renkli yazı, resimler, PDF eki hazır).
   Outlook 2003'ten bugüne bütün klasik Outlook'lar .msg'yi doğrudan açar (.eml Outlook 2007'de düzgün açılmıyordu).
   Biçim: MS-OXMSG (özellik akışları) + MS-CFB v3 (birleşik dosya). msgYap({kime, konu, duz, html, ekler:[{ad, tur, veri:Uint8Array, cid?}]}) → Blob */
(function(){
  var ENC=new TextEncoder();
  var u16=function(s){var b=new Uint8Array(s.length*2);for(var i=0;i<s.length;i++){var c=s.charCodeAt(i);b[2*i]=c&255;b[2*i+1]=c>>8}return b};
  var bir=function(L){var n=0,o=0;L.forEach(function(x){n+=x.length});var r=new Uint8Array(n);L.forEach(function(x){r.set(x,o);o+=x.length});return r};
  var hex8=function(n){return("0000000"+(n>>>0).toString(16).toUpperCase()).slice(-8)};
  var klasor=function(ad,cocuk){return{ad:ad,c:cocuk}},akis=function(ad,veri){return{ad:ad,v:veri}};

  /* ---- özellikler → __substg1.0_* akışları + __properties_version1.0 ---- */
  function ozellik(P,baslik){var C=[],E=[];
    P.forEach(function(p){var id=p[0],tip=p[1],d=p[2],e=new Uint8Array(16),w=new DataView(e.buffer);w.setUint16(0,tip,true);w.setUint16(2,id,true);w.setUint32(4,6,true);
      if(tip===0x3)w.setInt32(8,d,true);else if(tip===0xB)w.setUint16(8,d?1:0,true);else if(tip===0x40){var t=BigInt(d)*10000n+116444736000000000n;w.setBigUint64(8,t,true)}
      else{var b=tip===0x1F?u16(d):d;w.setUint32(8,b.length+(tip===0x1F?2:0),true);C.push(akis("__substg1.0_"+hex8(id*65536+tip),b))}
      E.push([id*65536+tip,e])});
    E.sort(function(a,b){return a[0]-b[0]});C.push(akis("__properties_version1.0",bir([baslik].concat(E.map(function(x){return x[1]})))));return C}
  /* v218: HTML, Outlook'un kendi sakladığı biçimde yazılır: RTF içinde HTML (MS-OXRTFEX, \\fromhtml1) + PR_RTF_IN_SYNC.
     Yalnız PR_HTML konunca Outlook 2016 maili «Düz Metin» açıyordu (renk ve resim yok). Etiketler \\*\\htmltag içinde, yazı dışarıda \\uN. */
  function rtf(h){var kac=function(x){return x.replace(/[\\{}]/g,"\\$&").replace(/\r?\n/g," ")},uni=function(x){return kac(x).replace(/[^\x20-\x7e]/g,function(c){var n=c.charCodeAt(0);return"\\u"+(n>32767?n-65536:n)+"?"})},ent=function(x){return x.replace(/[^\x00-\x7f]/gu,function(c){return"&#"+c.codePointAt(0)+";"})};
    var g=h.replace(/\u00a0/g,"&nbsp;").split(/(<[^>]*>|&[#\w]+;)/).map(function(x,i){return!x?"":i%2?"{\\*\\htmltag"+(x[0]==="&"?"84":"0")+" "+kac(ent(x))+"}":uni(x)}).join("");
    var b=ENC.encode("{\\rtf1\\ansi\\ansicpg1252\\fromhtml1 \\deff0{\\fonttbl\r\n{\\f0\\fswiss Arial;}}\r\n{\\colortbl;\\red0\\green0\\blue0;}\r\n\\uc1\\pard\\plain\\deftab360 \\f0\\fs24 "+g+"}"),o=new Uint8Array(b.length+16),w=new DataView(o.buffer);
    w.setUint32(0,b.length+12,true);w.setUint32(4,b.length,true);w.setUint32(8,0x414C454D,true);w.setUint32(12,0,true);o.set(b,16);return o}
  function msg(m){var S=0x1F,I=0x3,B=0x102,L=0xB,T=0x40,now=Date.now(),bos=function(n){return new Uint8Array(n)};
    var kok=new Uint8Array(32),kw=new DataView(kok.buffer);[8,16].forEach(function(o){kw.setUint32(o,1,true)});kw.setUint32(12,m.ekler.length,true);kw.setUint32(20,m.ekler.length,true);
    var C=ozellik([[0x001A,S,"IPM.Note"],[0x0037,S,m.konu],[0x0070,S,m.konu],[0x0E1D,S,m.konu],[0x0E04,S,m.kime],[0x1000,S,m.duz],[0x1009,B,rtf(m.html)],[0x0E1F,L,true],[0x3FDE,I,65001],[0x5909,I,2],
      [0x0E07,I,8|(m.ekler.length?16:0)],[0x0E1B,L,m.ekler.length>0],[0x340D,I,0x50E79],[0x0017,I,1],[0x0FFE,I,5],[0x3007,T,now],[0x3008,T,now]],kok);
    var oneoff=bir([bos(4),new Uint8Array([0x81,0x2B,0x1F,0xA4,0xBE,0xA3,0x10,0x19,0x9D,0x6E,0x00,0xDD,0x01,0x0F,0x54,0x02,0,0,0x01,0x90]),u16(m.kime+"\0SMTP\0"+m.kime+"\0")]);
    C.push(klasor("__recip_version1.0_#00000000",ozellik([[0x3000,I,0],[0x0C15,I,1],[0x0FFE,I,6],[0x3900,I,0],[0x3001,S,m.kime],[0x5FF6,S,m.kime],[0x3002,S,"SMTP"],[0x3003,S,m.kime],[0x39FE,S,m.kime],[0x0FFF,B,oneoff],[0x300B,B,ENC.encode("SMTP:"+m.kime.toUpperCase()+"\0")],[0x3A40,L,false]],bos(8))));
    m.ekler.forEach(function(x,i){var uz=/\.[^.]+$/.exec(x.ad)[0],P=[[0x0E21,I,i],[0x3705,I,1],[0x0FFE,I,7],[0x370B,I,-1],[0x0E20,I,x.veri.length],[0x3701,B,x.veri],[0x3707,S,x.ad],[0x3704,S,"EK"+(i+1)+uz.slice(0,4)],[0x3703,S,uz],[0x3001,S,x.ad],[0x370E,S,x.tur],[0x0FF9,B,new Uint8Array([i+1,0,0,0])]];
      if(x.cid)P.push([0x3712,S,x.cid],[0x3714,I,4],[0x7FFE,L,true]);
      C.push(klasor("__attach_version1.0_#"+hex8(i),ozellik(P,bos(8))))});
    C.push(klasor("__nameid_version1.0",[akis("__substg1.0_00020102",bos(0)),akis("__substg1.0_00030102",bos(0)),akis("__substg1.0_00040102",bos(0))]));
    return cfb(C)}

  /* ---- birleşik dosya (CFB v3, 512 bayt sektör) ---- */
  function cfb(C){var D=[{ad:"Root Entry",tip:5,sol:-1,sag:-1,alt:-1,renk:1}],YOK=-1;
    var sira=function(a,b){return a.ad.length-b.ad.length||(a.ad.toUpperCase()<b.ad.toUpperCase()?-1:1)};
    /* dengeli arama ağacı: en alt eksik kat kırmızı, diğerleri siyah (geçerli kırmızı-siyah ağaç) */
    function ekle(L,baba){L=L.slice().sort(sira);var ids=L.map(function(x){var e={ad:x.ad,tip:x.c?1:2,sol:YOK,sag:YOK,alt:YOK,renk:1,v:x.v};D.push(e);return D.length-1});var tam=Math.floor(Math.log2(L.length+1));
      (function kur(a,b,kat,yaz){if(a>b)return;var m=(a+b)>>1,e=D[ids[m]];yaz(ids[m]);e.renk=kat>=tam?0:1;kur(a,m-1,kat+1,function(i){e.sol=i});kur(m+1,b,kat+1,function(i){e.sag=i})})(0,ids.length-1,0,function(i){D[baba].alt=i});
      L.forEach(function(x,i){if(x.c)ekle(x.c,ids[i])})}
    ekle(C,0);
    var SON=-2,fat=[],mfat=[],sek=[],mini=[],pad=function(b,n){var r=new Uint8Array(Math.ceil(b.length/n)*n);r.set(b);return r};
    var zincir=function(F,n){var b=F.length;for(var i=0;i<n;i++)F.push(i===n-1?SON:b+i+1);return n?b:SON};
    var koy=function(b){var p=pad(b,512),n=p.length/512;sek.push(p);return zincir(fat,n)};
    D.forEach(function(e){if(e.tip!==2)return;e.boy=e.v.length;if(!e.boy){e.bas=SON;return}
      if(e.boy<4096){var p=pad(e.v,64);mini.push(p);e.bas=zincir(mfat,p.length/64)}else e.bas=koy(e.v)});
    var mb=bir(mini);D[0].boy=mb.length;D[0].bas=mb.length?koy(mb):SON;D.forEach(function(e){if(e.tip===1){e.bas=0;e.boy=0}});
    var i32=function(A,dol){var n=Math.ceil(A.length/128)*128,r=new Int32Array(n).fill(dol);r.set(A);return new Uint8Array(r.buffer)};
    var mfb=mfat.length?i32(mfat,-1):bos0(),mfBas=mfat.length?koy(mfb):SON;
    while(D.length%4)D.push(null);
    var db=new Uint8Array(D.length*128),dw=new DataView(db.buffer);D.forEach(function(e,i){var o=i*128;if(!e){[68,72,76].forEach(function(k){dw.setInt32(o+k,-1,true)});return}
      db.set(u16(e.ad),o);dw.setUint16(o+64,(e.ad.length+1)*2,true);db[o+66]=e.tip;db[o+67]=e.renk;dw.setInt32(o+68,e.sol,true);dw.setInt32(o+72,e.sag,true);dw.setInt32(o+76,e.alt,true);
      if(!i)db.set([0x0B,0x0D,0x02,0,0,0,0,0,0xC0,0,0,0,0,0,0,0x46],o+80);dw.setInt32(o+116,e.bas,true);dw.setUint32(o+120,e.boy,true)});
    var dBas=koy(db),nf=1;while((fat.length+nf)>nf*128)nf++;if(nf>109)throw new Error("Ek çok büyük");
    var fBas=fat.length;for(var i=0;i<nf;i++)fat.push(-3);
    var h=new Uint8Array(512),w=new DataView(h.buffer);h.set([0xD0,0xCF,0x11,0xE0,0xA1,0xB1,0x1A,0xE1]);w.setUint16(24,0x3E,true);w.setUint16(26,3,true);w.setUint16(28,0xFFFE,true);w.setUint16(30,9,true);w.setUint16(32,6,true);
    w.setUint32(44,nf,true);w.setInt32(48,dBas,true);w.setUint32(56,4096,true);w.setInt32(60,mfBas,true);w.setUint32(64,mfb.length/512,true);w.setInt32(68,SON,true);w.setUint32(72,0,true);
    for(i=0;i<109;i++)w.setInt32(76+4*i,i<nf?fBas+i:-1,true);
    return new Blob([h].concat(sek,[i32(fat,-1)]),{type:"application/vnd.ms-outlook"})}
  var bos0=function(){return new Uint8Array(0)};
  window.msgYap=msg;
})();
