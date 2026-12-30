// Günlük yedek: «Dosyalar»ın yeni/değişen kayıtlarını sitedeki 📄 PDF düğmesinin AYNISIYLA (app.js pdfKayit) PDF yapar.
// Site gizli tarayıcıda sahte Firebase (test-fakefb.js) ile açılır: canlı veritabanına bağlanmaz, ek indirme yapmaz;
// veri, teşhisin aldığı tam yedekten gelir. Çıktı: teshis-pdf/<zip> + teshis-pdf/pdf-durum.json. Günlükte yalnız sayılar.
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";

const KOK = process.cwd(), CIKTI = "teshis-pdf";
const [tamDosya = "teshis-tam/tam.json", durumDosya = "pdf-durum.json"] = process.argv.slice(2);
const tam = JSON.parse(fs.readFileSync(tamDosya, "utf8"));
const durum = fs.existsSync(durumDosya) ? JSON.parse(fs.readFileSync(durumDosya, "utf8")) : {};
const sirala = o => Array.isArray(o) ? o.map(sirala) : o && typeof o === "object" ? Object.fromEntries(Object.keys(o).sort().map(k => [k, sirala(o[k])])) : o;
const D = { ...(tam.dosyalar || {}) }, F = { ...(tam.dosyaFoto || {}) }, FT = tam.fotoTam || {};
/* v298: 🔧 ARIZA DEFTERİ (arizaKayit): kapanan arıza, ürün sorunu ve bakımlar da PDF olur → «Arıza ve sorun kayıtları» klasörü. Çözümü sonradan yazılırsa aynı PDF yenilenir */
let arz = 0;
for (const [k, x] of Object.entries(tam.arizaKayit || {})) {
  if (!x || typeof x !== "object" || x.durum !== "giderildi") continue;
  const foto = [...Object.values((x.t === "urun" && tam.urunSorun && tam.urunSorun[k] && tam.urunSorun[k].foto) || {}), ...Object.values((tam.arizaFoto || {})[k] || {})].filter(y => typeof y === "string");
  D["arz-" + k] = { ...x, kaynak: "ariza", yapilmaZaman: +x.gz || +x.z || 0 }; if (foto.length) F["arz-" + k] = { fotolar: foto }; arz++;
}
const ozet = id => crypto.createHash("sha256").update(JSON.stringify(sirala([D[id], F[id] || null]))).digest("hex").slice(0, 20);
/* v229: «Foto temizle» yapılmış kaydın fotoğraflı PDF'i zaten alınmışsa yeniden yapılmaz (yoksa fotoğrafsızı üstüne yazılırdı) */
/* v252: yol = Bölüm / ay / gün / ad.pdf (4 parça). Eski düzendeki (Bölüm/ad.pdf) kayıtlar bir kez yeni yerine üretilir */
/* v254: ay klasörü sayısız («2026-Ekim»). Eski ad burada çevrilir; PC ve Drive klasörün adını kendileri değiştirir, PDF yeniden üretilmez */
for (const x of Object.values(durum)) if (x && x.ad) x.ad = x.ad.replace(/^([^/]+\/\d{4})-\d\d ([^/]+\/)/, "$1-$2");
const yeniYer = a => String(a || "").split("/").length === 4;
const degisen = Object.keys(D).filter(id => D[id] && typeof D[id] === "object" && (!durum[id] || ((durum[id].o !== ozet(id) || !yeniYer(durum[id].ad)) && !D[id].fotoTemiz)));
/* v256: GRANÜL defteri — her granülcünün Excel tablosu, YALNIZ kaydı değiştiyse. Granül/2026-Aralık/25.12.2026/AD GRANÜL TAKİP - 25.12.2026.xlsx (aynı gün yeniden değişirse aynı dosya güncellenir) */
const GK = tam.granulKayit || {}, granul = Object.entries(tam.granulcular || {}).filter(([, g]) => g && g.ad).map(([gid, g]) => {
  const L = Object.entries(GK).filter(([, x]) => x && x.gid === gid).map(([id, x]) => ({ id, ...x }));
  return { gid, g: { ...g, id: gid }, L, o: crypto.createHash("sha256").update(JSON.stringify(sirala([g.ad, L.sort((a, b) => a.id < b.id ? -1 : 1)]))).digest("hex").slice(0, 20) };
}).filter(x => x.L.length && (!durum["granul-" + x.gid] || durum["granul-" + x.gid].o !== x.o));
console.log(`📄 Dosyalar: ${Object.keys(D).length - arz} kayıt + 🔧 arıza defteri: ${arz} kayıt, PDF gereken (yeni/değişen): ${degisen.length} · 🌾 Granül defteri değişen: ${granul.length}`);
if (!degisen.length && !granul.length) process.exit(0);
/* yedek-damga.mjs okur: iş yarıda kalırsa hepsi «yapılamadı» sayılır, bitince gerçek sayılar yazılır */
const sonuc = (n, hata) => fs.writeFileSync("pdf-sonuc.json", JSON.stringify({ n, hata }));
sonuc(0, degisen.length + granul.length);

const TIP = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html; charset=utf-8", ".png": "image/png", ".json": "application/json", ".webmanifest": "application/manifest+json" };
const sunucu = http.createServer((q, r) => {
  const f = path.join(KOK, path.normalize(decodeURIComponent(q.url.split("?")[0])).replace(/^\/$/, "/index.html"));
  if (!f.startsWith(KOK) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
  /* v285: Firebase v268'den beri sitenin kendi lib/ klasöründen gelir; burada da GERÇEĞİ yerine sahtesi verilir (yoksa PDF yapılamıyor, canlı veritabanına bağlanmaya çalışıyordu) */
  const fb = /\/lib\/firebase-(app|auth|database)-[\d.]+\.js$/.exec("/" + path.relative(KOK, f).split(path.sep).join("/"));
  if (fb) { r.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8" }); return r.end(fb[1] === "app" ? fs.readFileSync(path.join(KOK, "test-fakefb.js")) : ""); }
  r.writeHead(200, { "Content-Type": TIP[path.extname(f)] || "application/octet-stream" }); r.end(fs.readFileSync(f));
});
await new Promise(ok => sunucu.listen(0, "127.0.0.1", ok));
const ADRES = `http://127.0.0.1:${sunucu.address().port}/`;

const tarayici = await chromium.launch({ args: ["--no-sandbox"], executablePath: process.env.CHROMIUM || undefined });
const baglam = await tarayici.newContext({ viewport: { width: 1400, height: 900 }, locale: "tr-TR", timezoneId: "Europe/Istanbul", serviceWorkers: "block" });
/* dış dünyaya yalnız PDF kütüphaneleri (cdnjs) açık; Firebase yerine sahtesi */
await baglam.route(u => !u.href.startsWith(ADRES) && u.protocol !== "data:" && u.protocol !== "blob:", route => {
  const u = route.request().url();
  if (u.startsWith("https://cdnjs.cloudflare.com/")) {
    const yerel = process.env.KUTUPHANE && path.join(process.env.KUTUPHANE, path.basename(u));
    return yerel && fs.existsSync(yerel) ? route.fulfill({ contentType: "text/javascript", body: fs.readFileSync(yerel) }) : route.continue();
  }
  return route.abort();
});
if (baglam.routeWebSocket) await baglam.routeWebSocket(/firebaseio\.com/, w => w.close()); /* canlı veritabanına asla bağlanma */
const sayfa = await baglam.newPage();
await sayfa.goto(ADRES, { waitUntil: "load" });
if (degisen.length) await sayfa.evaluate(() => pdfHazir());

/* ad: sitedeki pdfAdi; başka kaydın adıyla çakışırsa (2), (3)… Windows yol sınırı için kısaltılır */
const kullanilan = new Set(Object.entries(durum).map(([, x]) => x.ad.toLowerCase())), liste = [];
fs.rmSync(CIKTI, { recursive: true, force: true });
fs.mkdirSync(path.join(CIKTI, "pdf"), { recursive: true });
let n = 0, hata = 0;
for (const id of degisen) {
  try {
    const d = { ...D[id], id }, foto = F[id] || null;
    const anahtarlar = [...JSON.stringify(foto || {}).matchAll(/#([A-Za-z0-9_-]{20})"/g)].map(m => m[1]);
    const buyuk = Object.fromEntries(anahtarlar.filter(k => FT[k]).map(k => [k, FT[k]]));
    const s = await sayfa.evaluate(async ({ d, foto, buyuk }) => {
      await db.ref("dosyaFoto").set(foto ? { [d.id]: foto } : null);
      await db.ref("fotoTam").set(buyuk);
      const kutu = document.createElement("div"); kutu.className = "pdfk"; document.body.appendChild(kutu);
      try {
        const blob = await pdfKayit(d, kutu);
        const veri = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.readAsDataURL(blob); });
        return { veri, klasor: pdfKlasor(d), ad: pdfAdi(d) };
      } finally { kutu.remove(); }
    }, { d, foto, buyuk });
    /* kaydın önceki dosya adı (varsa) korunur; yalnız klasörü değişebilir */
    const temel = s.ad.slice(0, 100).replace(/[. ]+$/, ""), eski = durum[id] && durum[id].ad, eskiAd = eski && eski.split("/").pop();
    let ad = s.klasor + "/" + (eskiAd && eskiAd.startsWith(temel) ? eskiAd : temel + ".pdf");
    for (let i = 2; ad !== eski && kullanilan.has(ad.toLowerCase()); i++) ad = `${s.klasor}/${temel} (${i}).pdf`;
    /* bozuk / yarım PDF yedeğe girmesin; fotoğraf varsa PDF'te de olmalı */
    const pdf = Buffer.from(s.veri, "base64"), fotoN = [...JSON.stringify(foto || {}).matchAll(/"data:image\//g)].length;
    if (pdf.subarray(0, 5).toString() !== "%PDF-" || !pdf.subarray(-1024).includes("%%EOF")) throw new Error("bozuk PDF");
    if (fotoN && (pdf.toString("latin1").match(/\/Type\s*\/Page\b/g) || []).length < 2) throw new Error("fotoğraf sayfası yok");
    kullanilan.add(ad.toLowerCase());
    fs.mkdirSync(path.join(CIKTI, "pdf", s.klasor), { recursive: true });
    fs.writeFileSync(path.join(CIKTI, "pdf", ad), pdf);
    liste.push({ id, ad, boyut: pdf.length, ...(eski && eski !== ad ? { eski } : {}) });
    durum[id] = { o: ozet(id), ad }; n++;
  } catch (e) { hata++; console.log("⚠ Bir kaydın PDF'i yapılamadı:", e.name, /^(bozuk PDF|fotoğraf sayfası yok)$/.test(e.message) ? e.message : (/permission_denied|timeout|is not defined|not a function|undefined/i.exec(e.message) || [""])[0]); }
}
for (const x of granul) {
  try {
    const v = await sayfa.evaluate(async ({ g, L }) => { await xlsxHazir(); return XLSX.write(granulKitap(g, L), { type: "base64", bookType: "xlsx" }); }, x);
    const xl = Buffer.from(v, "base64"); if (xl.subarray(0, 2).toString() !== "PK") throw new Error("bozuk Excel");
    const [y, a, gn] = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10).split("-"), gt = `${gn}.${a}.${y}`;
    const ay = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"][a - 1];
    const ad = `Granül/${y}-${ay}/${gt}/${x.g.ad.toLocaleUpperCase("tr-TR").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").trim().slice(0, 60)} GRANÜL TAKİP - ${gt}.xlsx`;
    fs.mkdirSync(path.join(CIKTI, "pdf", path.dirname(ad)), { recursive: true }); fs.writeFileSync(path.join(CIKTI, "pdf", ad), xl);
    liste.push({ id: `granul-${x.gid}-${y}${a}${gn}`, ad, boyut: xl.length }); durum["granul-" + x.gid] = { o: x.o, ad }; n++;
  } catch (e) { hata++; console.log("⚠ Bir granül defteri yapılamadı:", e.name); }
}
await tarayici.close(); sunucu.close();

if (n) {
  const z = new Date(Date.now() + 3 * 3600e3).toISOString(), kok = `pdf-${z.slice(0, 10)}-${z.slice(11, 13)}${z.slice(14, 16)}`;
  /* paketler en çok ~20 MB (Google Drive görevi 50 MB'den büyüğünü alamaz). İlk dosya «_liste.json»: {dosyalar:[{id, ad, boyut, eski?}]} zip'teki sırayla;
     Drive kaydı id'sinden tanır (aynı kayıt iki kez olmaz), PC «eski» yerdeki dosyayı yeni yerine taşır */
  const paket = [[]]; let b = 0;
  for (const x of liste) { if (b && b + x.boyut > 20e6) { paket.push([]); b = 0; } paket.at(-1).push(x); b += x.boyut; }
  paket.forEach((dosyalar, k) => {
    fs.writeFileSync(path.join(CIKTI, "_liste.json"), JSON.stringify({ dosyalar }));
    /* Python zipfile Türkçe adları UTF-8 işaretiyle yazar (Windows doğru açar) */
    execFileSync("python3", ["-c", "import sys,os,json,zipfile\nk,h=sys.argv[1:]\nL=json.load(open(os.path.join(k,'_liste.json'),encoding='utf-8'))['dosyalar']\nwith zipfile.ZipFile(h,'w') as z:\n z.write(os.path.join(k,'_liste.json'),'_liste.json')\n for x in L: z.write(os.path.join(k,'pdf',x['ad']),x['ad'])", CIKTI, path.join(CIKTI, `${kok}${k ? "-" + (k + 1) : ""}.zip`)]);
  });
  fs.writeFileSync(path.join(CIKTI, "pdf-durum.json"), JSON.stringify(durum));
}
sonuc(n, hata);
console.log(`📄 PDF hazır: ${n}${hata ? `, yapılamayan: ${hata} (sonraki yedekte yeniden denenir)` : ""}`);
if (hata) process.exitCode = n ? 0 : 1;
