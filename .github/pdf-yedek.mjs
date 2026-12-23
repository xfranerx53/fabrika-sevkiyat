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
const D = tam.dosyalar || {}, F = tam.dosyaFoto || {}, FT = tam.fotoTam || {};
const ozet = id => crypto.createHash("sha256").update(JSON.stringify(sirala([D[id], F[id] || null]))).digest("hex").slice(0, 20);
/* v229: «Foto temizle» yapılmış kaydın fotoğraflı PDF'i zaten alınmışsa yeniden yapılmaz (yoksa fotoğrafsızı üstüne yazılırdı) */
const degisen = Object.keys(D).filter(id => D[id] && typeof D[id] === "object" && (!durum[id] || (durum[id].o !== ozet(id) && !D[id].fotoTemiz)));
console.log(`📄 Dosyalar: ${Object.keys(D).length} kayıt, PDF gereken (yeni/değişen): ${degisen.length}`);
if (!degisen.length) process.exit(0);
/* yedek-damga.mjs okur: iş yarıda kalırsa hepsi «yapılamadı» sayılır, bitince gerçek sayılar yazılır */
const sonuc = (n, hata) => fs.writeFileSync("pdf-sonuc.json", JSON.stringify({ n, hata }));
sonuc(0, degisen.length);

const TIP = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html; charset=utf-8", ".png": "image/png", ".json": "application/json", ".webmanifest": "application/manifest+json" };
const sunucu = http.createServer((q, r) => {
  const f = path.join(KOK, path.normalize(decodeURIComponent(q.url.split("?")[0])).replace(/^\/$/, "/index.html"));
  if (!f.startsWith(KOK) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "Content-Type": TIP[path.extname(f)] || "application/octet-stream" }); r.end(fs.readFileSync(f));
});
await new Promise(ok => sunucu.listen(0, "127.0.0.1", ok));
const ADRES = `http://127.0.0.1:${sunucu.address().port}/`;

const tarayici = await chromium.launch({ args: ["--no-sandbox"], executablePath: process.env.CHROMIUM || undefined });
const baglam = await tarayici.newContext({ viewport: { width: 1400, height: 900 }, locale: "tr-TR", timezoneId: "Europe/Istanbul", serviceWorkers: "block" });
/* dış dünyaya yalnız PDF kütüphaneleri (cdnjs) açık; Firebase yerine sahtesi */
await baglam.route(u => !u.href.startsWith(ADRES) && u.protocol !== "data:" && u.protocol !== "blob:", route => {
  const u = route.request().url();
  if (/firebase-app\.js/.test(u)) return route.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(KOK, "test-fakefb.js"), "utf8") });
  if (/firebase-(auth|database)\.js/.test(u)) return route.fulfill({ contentType: "text/javascript", body: "" });
  if (u.startsWith("https://cdnjs.cloudflare.com/")) {
    const yerel = process.env.KUTUPHANE && path.join(process.env.KUTUPHANE, path.basename(u));
    return yerel && fs.existsSync(yerel) ? route.fulfill({ contentType: "text/javascript", body: fs.readFileSync(yerel) }) : route.continue();
  }
  return route.abort();
});
const sayfa = await baglam.newPage();
await sayfa.goto(ADRES, { waitUntil: "load" });
await sayfa.evaluate(() => pdfHazir());

/* ad: sitedeki pdfAdi; başka kaydın adıyla çakışırsa (2), (3)… Windows yol sınırı için kısaltılır */
const kullanilan = new Set(Object.entries(durum).map(([, x]) => x.ad.toLowerCase()));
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
        return { veri, klasor: TUR_KLASOR[turKey(d)] || "Diğer", ad: pdfAdi(d) };
      } finally { kutu.remove(); }
    }, { d, foto, buyuk });
    const govde = s.klasor + "/" + s.ad.slice(0, 100).replace(/[. ]+$/, "");
    let ad = durum[id] && durum[id].ad;
    if (!ad || !ad.startsWith(govde)) { ad = govde + ".pdf"; for (let i = 2; kullanilan.has(ad.toLowerCase()); i++) ad = `${govde} (${i}).pdf`; }
    /* bozuk / yarım PDF yedeğe girmesin; fotoğraf varsa PDF'te de olmalı */
    const pdf = Buffer.from(s.veri, "base64"), fotoN = [...JSON.stringify(foto || {}).matchAll(/"data:image\//g)].length;
    if (pdf.subarray(0, 5).toString() !== "%PDF-" || !pdf.subarray(-1024).includes("%%EOF")) throw new Error("bozuk PDF");
    if (fotoN && (pdf.toString("latin1").match(/\/Type\s*\/Page\b/g) || []).length < 2) throw new Error("fotoğraf sayfası yok");
    kullanilan.add(ad.toLowerCase());
    fs.mkdirSync(path.join(CIKTI, "pdf", s.klasor), { recursive: true });
    fs.writeFileSync(path.join(CIKTI, "pdf", ad), pdf);
    durum[id] = { o: ozet(id), ad }; n++;
  } catch (e) { hata++; console.log("⚠ Bir kaydın PDF'i yapılamadı:", e.name, /^(bozuk PDF|fotoğraf sayfası yok)$/.test(e.message) ? e.message : ""); }
}
await tarayici.close(); sunucu.close();

if (n) {
  const z = new Date(Date.now() + 3 * 3600e3).toISOString(), zip = `pdf-${z.slice(0, 10)}-${z.slice(11, 13)}${z.slice(14, 16)}.zip`;
  /* Python zipfile Türkçe adları UTF-8 işaretiyle yazar (Windows doğru açar) */
  execFileSync("python3", ["-c", "import sys,os,zipfile\nk,h=sys.argv[1:]\nwith zipfile.ZipFile(h,'w') as z:\n for r,_,fs in os.walk(k):\n  for f in fs: z.write(os.path.join(r,f),os.path.relpath(os.path.join(r,f),k))", path.join(CIKTI, "pdf"), path.join(CIKTI, zip)]);
  fs.writeFileSync(path.join(CIKTI, "pdf-durum.json"), JSON.stringify(durum));
}
sonuc(n, hata);
console.log(`📄 PDF hazır: ${n}${hata ? `, yapılamayan: ${hata} (sonraki yedekte yeniden denenir)` : ""}`);
if (hata) process.exitCode = n ? 0 : 1;
