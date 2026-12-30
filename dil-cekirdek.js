/* dil-cekirdek.js — 🌐 ÇEVİRİ ÇEKİRDEĞİ (v306). Hem sayfada (dil.js) hem telefon bildiriminde (sw.js) kullanılır; ekrana dokunmaz, yalnız yazı çevirir.
   Sözlük: dil-sozluk.txt, her satır  Türkçe|English|العربية|دری   («//» ile başlayan satır açıklama)
     #    sayı (12 · 3,5 · 08:15 · 30.12.2026)            {*}  veri: müşteri, iş no, kişi, makine… HİÇ çevrilmez
     {+}  kendisi de sözlükten çevrilecek parça           {1} {2}  çeviride parçaların sırası değişecekse
     [[düğme adı]]  çeviride: o düğmenin bu sözlükteki karşılığı, «» içinde
     ~    satır başında: «A · B — C» gibi birleşik yazının parçası olarak da çevrilebilir (işaretsizler yalnız TEK BAŞINA çevrilir; müşteri adı yanlışlıkla çevrilmesin)
   Baştaki simge / «1)» ve sondaki «:» «·» «→» «…» yazılmaz, kendiliğinden korunur. Sözlükte olmayan yazı OLDUĞU GİBİ kalır. */
(function(G){
"use strict";
  const SIRA={en:0,ar:1,fa:2},RTL={ar:1,fa:1},SAY=/\d+(?:[.,:]\d+)*/g,BAS=/^(?:\d+\)\s*|[^\p{L}\p{N}«(“"+]+)+/u,SON=/[\s:·→›,…\-—]+$/;
  const nrm=t=>String(t).replace(/[\s\u00a0]+/g," ").trim(),kac=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  let dil="tr",T=new Map(),P=[],ON=new Map();
  function kur(metin,d){dil=d in SIRA?d:"tr";T=new Map();P=[];ON=new Map();if(dil==="tr")return;
  String(metin).split(/\r?\n/).forEach(l=>{if(!l.trim()||l.startsWith("//"))return;const par=l[0]==="~",a=(par?l.slice(1):l).split("|"),k=nrm(a[0]),v=a[SIRA[dil]+1];if(!k||v==null)return;const e={v:v.trim(),par};
    if(/\{[*+]\}/.test(k)){const tip=[];const re=k.split(/(\{\*\}|\{\+\}|#)/).map(p=>p==="#"?(tip.push("#"),"(\\d+(?:[.,:]\\d+)*)"):p==="{*}"?(tip.push("*"),"((?:(?! [·•] ).)+?)"):p==="{+}"?(tip.push("+"),"(.+?)"):kac(p)).join("");
      P.push({nk:/ · /.test(k),art:k.includes("{*}")?0:1,uz:k.replace(/\{[*+]\}|#/g,"").length,re:new RegExp("^"+re+"$","u"),tip,e,az:k.split(/\{\*\}|\{\+\}|#/).sort((x,y)=>y.length-x.length)[0]})}
    else T.set(k,e)});P.sort((x,y)=>y.uz-x.uz||y.art-x.art)}
  const doldur=(v,L)=>{if(/\{\d\}/.test(v))return v.replace(/\{(\d)\}/g,(m,i)=>L[i-1]==null?"":L[i-1]);let j=0;return v.replace(/#|\{\*\}|\{\+\}/g,()=>{const x=L[j++];return x==null?"":x})};
  const yalit=x=>RTL[dil]?"\u2068"+x+"\u2069":x;
/* tam: yazı (sayılar # sayılarak) sözlükte aynen var mı · kalip: {*} / {+} / # içeren satırlar; {+} çevrilemiyorsa o satır uymaz. par: yalnız «~» işaretliler */
  function tam(x,par){let e=T.get(x);if(e&&(!par||e.par))return e.v;const s=[],k=x.replace(SAY,m=>(s.push(m),"#"));if(!s.length)return null;e=T.get(k);return e&&(!par||e.par)?doldur(e.v,s):null}
  function kalip(x,par){const nk=/ [·•] /.test(x);for(const p of P){if(par&&!p.e.par||nk&&!p.nk||!x.includes(p.az))continue;const m=x.match(p.re);if(!m)continue;let ok=true;const L=m.slice(1).map((c,i)=>{if(p.tip[i]==="#")return c;if(p.tip[i]==="*")return yalit(c);if(!/\p{L}/u.test(c))return c;const y=tek(c,false)??parcali(c);if(y==null)ok=false;return y});if(ok)return doldur(p.e.v,L)}return null}
/* baştaki simge («1) », 🏭, ✓) ve sondaki «:» «…» çevrilmeden korunur */
  function tek(x,par){let r=tam(x,par);if(r!=null)return r;const b0=(x.match(BAS)||[""])[0],g=x.slice(b0.length),b=RTL[dil]?b0.replace("→","←"):b0;if(!g)return null;const s=(g.match(SON)||[""])[0],o=g.slice(0,g.length-s.length),so=RTL[dil]?s.replace("→","←"):s;
  if(b&&(r=tam(g,par))!=null)return b+r;if(s&&o){if((r=tam(o,par))!=null)return b+r+so;if(b&&(r=tam(b0.trimStart()+o,par))!=null)return r+so}
  if((r=kalip(g,par))!=null)return b+r;if(s&&o&&(r=kalip(o,par))!=null)return b+r+so;return b?kalip(x,par):null}
/* Arapçada 3-10 arası sayıdan sonra çoğul gelir */
  const COGUL={"يوم":"أيام","عمل":"أعمال","ماكينة":"ماكينات","صنف":"أصناف","كرتونة":"كراتين","رزمة":"رزم","قطعة":"قطع","صورة":"صور","سجل":"سجلات","إشعار":"إشعارات","محادثة":"محادثات","رد":"ردود","ملصق":"ملصقات","ساعة":"ساعات","دقيقة":"دقائق","ثانية":"ثوانٍ"},COK=new RegExp("(?<![\\d.,:/])([3-9]|10) ("+Object.keys(COGUL).join("|")+")(?![\\p{L}])","gu");
  const AYR=/( · | • | — | › | → | \/ )/;
  function parcali(x){if(!AYR.test(x))return null;let ok=false;const r=x.split(AYR).map((p,i)=>{if(i%2)return p;const c=p&&tek(p.trim(),true);if(c!=null&&c!==""){ok=true;return c}return p?yalit(p):p}).join("");return ok?ok2(r):null}
/* sağdan sola yazıda ok ters döner */
  const ok2=r=>RTL[dil]?r.replace(/ → /g," ← "):r;
  function satir(t){const x=nrm(t);if(!x||!/\p{L}/u.test(x))return null;let c=ON.get(x);if(c!==undefined)return c;c=tek(x,false);if(c==null)c=parcali(x);if(c!=null&&c.includes("[["))c=c.replace(/\[\[(.+?)\]\]/g,(m,a)=>"«"+(tek(a,false)??a)+"»");if(c!=null&&dil==="ar")c=c.replace(COK,(m,n,k)=>n+" "+COGUL[k]);if(ON.size>4000)ON.clear();ON.set(x,c);return c}
/* çevrilemezse null */
  function cevir(t){if(dil==="tr"||t==null)return null;t=String(t);if(!t.includes("\n"))return satir(t);let ok=false,hep=true;const r=t.split("\n").map(l=>{const c=satir(l);if(c!=null){ok=true;return c}if(/\p{L}/u.test(l))hep=false;return l}).join("\n");if(ok&&hep)return r;return satir(t)??(ok?r:null)}
G.DILC={kur,cevir,dil:()=>dil,rtl:d=>!!RTL[d||dil],var:d=>d in SIRA,say:()=>T.size+P.length};
})(typeof self!=="undefined"?self:window);
