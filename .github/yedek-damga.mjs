// Yedek GitHub'a YÜKLENDİKTEN sonra çalışır, sonucu programa yazar (Yönetici Paneli › Yedek durumu).
//   node yedek-damga.mjs       → ayarlar/yedek = son tam yedek zamanı
//   node yedek-damga.mjs pdf   → ayarlar/yedekDurum/pdf = {z, n: PDF'i alınmış kayıt, top: Dosyalar'daki kayıt, hata}
//                                + dosyaPdf/{id} (programdaki «📄 PDF indirildi» işareti; elle indirilenlere dokunmaz)
import fs from "node:fs"; import admin from "firebase-admin";
const TS = admin.database.ServerValue.TIMESTAMP, oku = f => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null;
try {
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.SA)), databaseURL: process.env.DB_URL });
  const db = admin.database();
  if (process.argv[2] === "pdf") {
    const tam = oku("teshis-tam/tam.json"); if (!tam) throw new Error("veri kopyası yok");
    /* yükleme tamamlandıysa yeni durum, değilse (yüklenemedi) eski durum geçerlidir */
    const durum = (fs.existsSync("pdf-yuklendi") && oku("teshis-pdf/pdf-durum.json")) || oku("pdf-durum.json") || {};
    const ids = Object.keys(tam.dosyalar || {}), alinan = ids.filter(id => durum[id]), P = tam.dosyaPdf || {}, up = {};
    alinan.filter(id => !P[id]).forEach(id => { up["dosyaPdf/" + id] = { z: TS, kim: "Otomatik yedek", uid: "otomatik" }; });
    /* hata: hiç alınamayan ya da değiştiği hâlde yenilenemeyen kayıt sayısı (yükleme olmadıysa bu tur yapılanlar da sayılır) */
    const s = oku("pdf-sonuc.json") || { n: 0, hata: 0 }, hata = Math.max(ids.length - alinan.length, s.hata + (fs.existsSync("pdf-yuklendi") ? 0 : s.n));
    up["ayarlar/yedekDurum/pdf"] = { z: TS, n: alinan.length, top: ids.length, hata };
    await db.ref().update(up);
    console.log(`✅ PDF yedek durumu programa yazıldı: ${alinan.length} / ${ids.length}${hata ? `, sorunlu: ${hata}` : ""}`);
  } else {
    const b = fs.readdirSync("teshis-yedek").reduce((t, f) => t + fs.statSync("teshis-yedek/" + f).size, 0);
    await db.ref("ayarlar/yedek").set({ zaman: TS, kim: "Otomatik (her gün)", boyut: (b / 1048576).toFixed(2) + " MB" });
    console.log("✅ Yedek zamanı programa yazıldı");
  }
} catch (e) { console.log("⚠ Yedek durumu programa yazılamadı:", e.message); }
process.exit(0);
