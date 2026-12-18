/* gemini-model.js — (v208) Google eski model adlarını kaldırabiliyor («no longer available»). Sabit listeye ek olarak,
   anahtarın erişebildiği güncel «flash» modelleri Google'dan okunur (cihazda 1 gün önbellek). yzmesaj.js ve sesasistan.js kullanır.
   Kullanım: var M=await gmModeller(anahtar,[tercih…]) → denenecek sıra (en çok 5). */
(function(){
  window.gmModeller=async function(anahtar,sabit){var L=[];try{var c=JSON.parse(localStorage.getItem("gmListe")||"null");if(c&&Date.now()-c.z<864e5)L=c.l||[]}catch(e){}
    if(!L.length&&anahtar){try{var r=await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200",{headers:{"x-goog-api-key":anahtar}}),j=await r.json();
      L=(j.models||[]).filter(function(x){return(x.supportedGenerationMethods||[]).indexOf("generateContent")>=0&&/flash/i.test(x.name)&&!/image|tts|audio|live|thinking|exp|preview|embed/i.test(x.name)}).map(function(x){return x.name.replace(/^models\//,"")})
        .sort(function(a,b){return(/latest/.test(b)-/latest/.test(a))||(/lite/.test(a)-/lite/.test(b))||b.localeCompare(a,"en",{numeric:true})});
      if(L.length)try{localStorage.setItem("gmListe",JSON.stringify({z:Date.now(),l:L}))}catch(e){}}catch(e){L=[]}}
    var S=(sabit||[]).filter(Boolean),o=[];S.forEach(function(m){if(o.indexOf(m)<0&&(!L.length||L.indexOf(m)>=0||m===S[0]))o.push(m)});L.forEach(function(m){if(o.indexOf(m)<0)o.push(m)});
    if(!o.length)o=S;return o.slice(0,5)};
})();
