// Yedek GitHub'a YÜKLENDİKTEN sonra çalışır: ayarlar/yedek = son yedek zamanı → Yönetici Paneli «✓ Son yedek» yazar.
import fs from "node:fs"; import admin from "firebase-admin";
try {
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.SA)), databaseURL: process.env.DB_URL });
  const b = fs.readdirSync("teshis-yedek").reduce((t, f) => t + fs.statSync("teshis-yedek/" + f).size, 0);
  await admin.database().ref("ayarlar/yedek").set({ zaman: admin.database.ServerValue.TIMESTAMP, kim: "Otomatik (her gün)", boyut: (b / 1048576).toFixed(2) + " MB" });
  console.log("✅ Yedek zamanı programa yazıldı");
} catch (e) { console.log("⚠ Yedek zamanı yazılamadı:", e.message); }
process.exit(0);
