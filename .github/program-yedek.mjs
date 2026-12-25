// program-yedek.sh çağırır: node program-yedek.mjs <kod sürümü> <yönetim özeti> <çıktı klasörü>
// Tam veri değiştiyse veri-YYYY-AA.json.gz yazar (40 MB'den büyükse .1 .2 … parçaları), kod değiştiyse program.istek bırakır.
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { gzipSync } from "node:zlib";
const [kod, yon, D] = process.argv.slice(2), durum = JSON.parse(fs.readFileSync("drive-durum.json", "utf8"));
const tam = JSON.parse(fs.readFileSync(process.env.TAM || "teshis-tam/tam.json", "utf8"));
/* kendiliğinden değişen günlükler «değişiklik» sayılmaz (yedeğin içinde yine vardır) */
const GUNLUK = new Set(["islemler", "hata", "bildirim", "bildirimOku", "oturum", "denetim", "pushAbone", "yardimSoru", "mesajGiden", "ai"]);
const sirala = o => Array.isArray(o) ? o.map(sirala) : o && typeof o === "object" ? Object.fromEntries(Object.keys(o).sort().map(k => [k, sirala(o[k])])) : o;
const { yedek, yedekDurum, depolama, ...ayar } = tam.ayarlar || {};
const oz = crypto.createHash("sha256").update(JSON.stringify(sirala({ ...Object.fromEntries(Object.entries(tam).filter(([k]) => !GUNLUK.has(k))), ayarlar: ayar }))).digest("hex").slice(0, 20);
const ay = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 7);
if (durum.veri !== oz || durum.ay !== ay) {
  const z = gzipSync(JSON.stringify(tam), { level: 9 }), P = 40e6, n = Math.ceil(z.length / P);
  /* kendini doğrula: açılıp bölüm sayıları tutmalı */
  const { gunzipSync } = await import("node:zlib"), geri = JSON.parse(gunzipSync(z).toString());
  for (const k of Object.keys(tam)) if (Object.keys(geri[k] || {}).length !== Object.keys(tam[k] || {}).length) throw new Error("yedek doğrulanamadı");
  for (let i = 0; i < n; i++) fs.writeFileSync(path.join(D, `veri-${ay}.json.gz${n > 1 ? "." + (i + 1) : ""}`), z.subarray(i * P, (i + 1) * P));
  Object.assign(durum, { veri: oz, ay }); console.log(`🗄 Program verisi değişmiş: ${Object.keys(tam).length} bölüm, ${(z.length / 1048576).toFixed(2)} MB, ${n} parça`);
}
if (durum.kod !== kod || durum.yon !== yon) { fs.writeFileSync(path.join(D, "program.istek"), "1"); Object.assign(durum, { kod, yon }); console.log("📦 Program kodu değişmiş"); }
fs.writeFileSync(path.join(D, "drive-durum.json"), JSON.stringify(durum));
