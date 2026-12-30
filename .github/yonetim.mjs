// Claude yönetim aracı — GitHub'da çalışır, anahtarlar GitHub gizli değişkenlerinden gelir.
// DİKKAT: Depo herkese açık; bu betik ASLA müşteri/kişi bilgisi yazdırmaz, yalnızca sayılar ve ayar adları.
import fs from "node:fs";
import admin from "firebase-admin";
const env = k => (process.env[k] || "").trim();
const islem = env("ISLEM") || "saglik";
const log = (...a) => console.log(...a);
const sirala = o => Array.isArray(o) ? o.map(sirala) : o && typeof o === "object" ? Object.fromEntries(Object.keys(o).sort().map(k => [k, sirala(o[k])])) : o;
let hata = 0;

/* ---------------- Firebase ---------------- */
if (env("SA")) {
  let sa; try { sa = JSON.parse(env("SA")); } catch (e) { log("❌ Firebase anahtarı (JSON) okunamadı — GitHub secret'ına dosyanın TAMAMI yapıştırılmalı"); process.exit(1); }
  const DB = env("DB_URL");
  log(`🔥 Firebase projesi: ${sa.project_id} • hesap: ${String(sa.client_email).replace(/^(.{6}).*(@.*)$/, "$1…$2")}`);
  admin.initializeApp({ credential: admin.credential.cert(sa), databaseURL: DB });
  const tok = (await admin.app().options.credential.getAccessToken()).access_token;
  const sig = async p => { const r = await fetch(DB.replace(/\/$/, "") + "/" + p + ".json?shallow=true", { headers: { Authorization: "Bearer " + tok } }); if (!r.ok) throw new Error("okuma " + r.status); return (await r.json()) || {}; };
  try {
    const kok = env("KOK") ? env("KOK") + "/" : "";
    const ust = Object.keys(await sig(env("KOK") || ""));
    log(`✅ Veritabanına erişim var. Ana bölümler (${ust.length}): ${ust.join(", ")}`);
    if (islem === "saglik") for (const k of ust) { try { const n = Object.keys(await sig(kok + k)).length; log(`   • ${k}: ${n} kayıt`); } catch (e) { log(`   • ${k}: okunamadı`); } }
  } catch (e) { hata++; log("❌ Veritabanı okunamadı:", e.message, "— hizmet hesabının 'Firebase Realtime Database Admin' rolü var mı?"); }

  /* 🔐 ajan hesabının izinlerini en aza indir (yalnız Fabrika Sevkiyat): rol Muhasebe + yalnız "sevk" izni */
  if (islem === "ajan-izin" && env("AJAN_KUL")) {
    const K = (await admin.database().ref("kullanicilar").once("value")).val() || {};
    const e = Object.entries(K).find(([, u]) => u && u.kullanici === env("AJAN_KUL"));
    if (!e) { hata++; log("❌ Ajan hesabı bulunamadı"); }
    else { const [uid, u] = e, once = Object.keys(u.izin || {}).filter(k => u.izin[k]).join(", ") || "-";
      await admin.database().ref("kullanicilar/" + uid + "/izin").set({ sevk: true, a_depo: false, geriAl: false, isSil: false }); /* v213: Muhasebe rolü genişledi, ajan genişlemesin */
      if (u.rol !== "Muhasebe") await admin.database().ref("kullanicilar/" + uid + "/rol").set("Muhasebe");
      await admin.database().ref("denetim").push({ tur: "izin", baslik: "Ajan hesabı izinleri azaltıldı: " + env("AJAN_KUL"), detay: (once + " → sevk").slice(0, 200), kim: "Claude (yönetim)", uid: "claude", yol: "kullanicilar/" + uid + "/izin", zaman: admin.database.ServerValue.TIMESTAMP }).catch(() => { });
      log(`✅ Ajan hesabı izinleri: ${once} → sevk (rol: Muhasebe)`); }
  }

  /* 🩺 teşhis: tüm veriyi (fotoğraf ve gizli anahtarlar HARİÇ) ./teshis/ klasörüne yazar; iş akışı bunu ÖZEL depoya (mag-yonetim) gönderir.
     Herkese açık kayda (log) yalnız sayılar yazılır. 30 günden eski hata kayıtları silinir. */
  /* v238: iş emri fiyatı ayrı yerde (isFiyat/{id}; yalnız fiyat yetkisi okur). Eski sürüm telefonların isEmirleri'ne yazdığı fiyat buraya taşınır.
     Her gece teşhisten önce çalışır; elle: islem=fiyat-tasi. Log'a yalnız sayılar. */
  if ((islem === "teshis" || islem === "fiyat-tasi") && !env("KOK")) try {
    const D = admin.database(), FIY = ["fiyat", "fiyatS", "kdvDahil", "paraBirimi"], up = {};
    const J = (await D.ref("isEmirleri").once("value")).val() || {}, eski = Object.keys((await D.ref("isFiyat").once("value")).val() || {}).length; let tas = 0, bos = 0;
    for (const [id, e] of Object.entries(J)) {
      if (!e || !FIY.some(k => e[k] !== undefined && e[k] !== null)) continue;
      const S = Object.fromEntries(Object.entries(e.fiyatS || {}).filter(([, x]) => +x > 0)), sv = Object.keys(S).length > 0;
      if (+e.fiyat > 0 || sv) {
        const o = {}; if (+e.fiyat > 0) o.fiyat = +e.fiyat; if (sv) o.fiyatS = S;
        if (typeof e.kdvDahil === "boolean") o.kdvDahil = e.kdvDahil; if (e.paraBirimi) o.paraBirimi = String(e.paraBirimi).slice(0, 3);
        up["isFiyat/" + id] = o; tas++;
      } else bos++;
      FIY.forEach(k => { if (e[k] !== undefined && e[k] !== null) up["isEmirleri/" + id + "/" + k] = null; });
    }
    if (Object.keys(up).length) await D.ref().update(up);
    const son = Object.keys((await D.ref("isFiyat").once("value")).val() || {}).length;
    log(`💰 İş emri fiyatı: ${tas} fiyat ayrı bölüme taşındı • ${bos} fiyatsız kayıt temizlendi • ayrı bölümde önce ${eski}, şimdi ${son}`);
  } catch (e) { log("⚠ Fiyat taşıma yapılamadı:", e.message); if (islem === "fiyat-tasi") process.exit(1); }
  /* v285: 🖼 FOTOĞRAF HAVUZU. Büyük fotoğraflar (fotoTam/{anahtar}) bir kez yazılır, sonra değişmez. Eskiden her yedekte hepsi baştan iniyordu; fotoğraf arttıkça
     Firebase'in aylık 10 GB ücretsiz indirme hakkı dolar, program ay sonuna kadar dururdu. Artık yalnız YENİ fotoğraf iner, eskisi foto-havuz.json.gz'den (özel depo sürüm eki) gelir.
     Havuz okunamazsa ya da eksikse hepsi yeniden iner; yedeğin içeriği eskisiyle aynıdır (fotoğraflar dahil). */
  async function fotoHavuz(on) {
    const { gzipSync, gunzipSync } = await import("node:zlib"), K = Object.keys(await sig(on + "fotoTam")); let H = {};
    try { if (fs.existsSync("foto-havuz.json.gz")) H = JSON.parse(gunzipSync(fs.readFileSync("foto-havuz.json.gz")).toString()) || {}; } catch (e) { log("⚠ Fotoğraf havuzu okunamadı, hepsi yeniden indirilecek"); H = {}; }
    const eksik = K.filter(k => typeof H[k] !== "string" || !H[k]), o = {}; let ind = 0;
    for (let i = 0; i < eksik.length; i += 20) await Promise.all(eksik.slice(i, i + 20).map(async k => { const v = (await admin.database().ref(on + "fotoTam/" + k).once("value")).val(); if (v !== null) { H[k] = v; ind += Buffer.byteLength(JSON.stringify(v)); } }));
    for (const k of K) { if (H[k] === undefined) { if ((await admin.database().ref(on + "fotoTam/" + k).once("value")).exists()) throw new Error("fotoğraf okunamadı"); continue; } o[k] = H[k]; }
    if (eksik.length) { fs.writeFileSync("foto-havuz-yeni.json.gz", gzipSync(JSON.stringify(H))); }
    log(`🖼 Fotoğraf: ${K.length} • yeni indirilen ${eksik.length} (${(ind / 1048576).toFixed(1)} MB), kalanı havuzdan`);
    return o;
  }
  if (islem === "teshis") {
    const kok = env("KOK"), HARIC = new Set(env("HARIC").split(",").map(x => x.trim()).filter(Boolean));
    const temizle = v => { if (typeof v === "string") return /^data:/.test(v) ? "[dosya]" : v.length > 4000 ? v.slice(0, 4000) + "…[kesildi]" : v; if (Array.isArray(v)) return v.map(temizle); if (v && typeof v === "object") { const o = {}; for (const k in v) o[k] = HARIC.has(k) ? "[gizli/hariç]" : temizle(v[k]); return o; } return v; };
    const ust = Object.keys(await sig(kok || "")), cikti = {}, say = {}, ham = {}; /* ham: v285, her bölüm BİR kez indirilir; tam yedek de bundan yapılır (eskiden bütün veritabanı iki kez iniyordu) */
    for (const k of ust) { if (HARIC.has(k)) { cikti[k] = "[hariç]"; continue; } try { const v = (await admin.database().ref((kok ? kok + "/" : "") + k).once("value")).val(); ham[k] = v; cikti[k] = temizle(v); say[k] = v && typeof v === "object" ? Object.keys(v).length : 1; } catch (e) { cikti[k] = "[okunamadı: " + e.message + "]"; } }
    const hy = (kok ? kok + "/" : "") + "hata", H = cikti.hata && typeof cikti.hata === "object" ? cikti.hata : {};
    let silinen = 0; for (const [id, h] of Object.entries(H)) if (h && h.t && Date.now() - h.t > 30 * 864e5) { await admin.database().ref(hy + "/" + id).remove().catch(() => { }); delete H[id]; silinen++; }
    fs.mkdirSync("teshis", { recursive: true });
    fs.writeFileSync("teshis/veri.json", JSON.stringify(sirala(cikti), null, 1));
    /* v201: GÜNLÜK TAM YEDEK (geri yüklenebilir: fotoğraflar dahil, kesme yok). Yalnız şifre/anahtar alanları çıkarılır.
       Özel depoda yedek/fabrika/fabrika-YYYY-MM-DD.json.gz olarak durur, son 30 gün tutulur. Geri yükleme: Claude «komut» ile. */
    try {
      const on = kok ? kok + "/" : "", tam = {};
      for (const k of ust) if (k in ham) tam[k] = ham[k]; else if (k !== "fotoTam") tam[k] = (await admin.database().ref(on + k).once("value")).val(); /* okunamayan bölüm varsa burada hata verir: eksik yedek yazılmaz */
      if (ust.includes("fotoTam")) tam.fotoTam = await fotoHavuz(on);
      for (const k of ust) if (tam[k] === undefined || tam[k] === null) throw new Error("bölüm eksik okundu: " + k);
      const sil = v => { if (Array.isArray(v)) return v.map(sil); if (v && typeof v === "object") { const o = {}; for (const k in v) if (k !== "sifre" && k !== "anahtar") o[k] = sil(v[k]); return o; } return v; };
      const g = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" });
      fs.mkdirSync("teshis-yedek", { recursive: true });
      const veri = (await import("node:zlib")).gzipSync(JSON.stringify(sil(tam)));
      fs.writeFileSync(`teshis-yedek/fabrika-${g}.json.gz`, veri);
      log(`🗄 Günlük yedek hazır: ${Object.keys(tam).length} bölüm, ${(veri.length / 1048576).toFixed(2)} MB (sıkıştırılmış)`);
      /* «Dosyalar» PDF'leri sonraki adımda (pdf-yedek.mjs) bu kopyadan üretilir; depoya yazılmaz. */
      fs.mkdirSync("teshis-tam", { recursive: true });
      fs.writeFileSync("teshis-tam/tam.json", JSON.stringify(sil(tam)));
    } catch (e) { log("⚠ Günlük yedek alınamadı:", e.message); }
    const hl = Object.values(H).filter(Boolean).sort((a, b) => b.t - a.t);
    const md = [`# Teşhis — ${sa.project_id} — ${new Date().toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })}`, "", "## Kayıt sayıları", ...Object.entries(say).map(([k, n]) => `- ${k}: ${n}`), "",
      `## Son hatalar (${hl.length}, 30 günden eskiler silindi: ${silinen})`, ...hl.slice(0, 80).map(h => `- ${new Date(h.t).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })} • ${h.tur || ""}${h.n > 1 ? " ×" + h.n : ""} • ${h.v || ""} • ${h.ekran || ""} • ${h.cihaz || ""} • u:${h.u || ""}\n  ${h.m}${h.s ? "\n  ```\n  " + String(h.s).split("\n").slice(0, 4).join("\n  ") + "\n  ```" : ""}`)];
    fs.writeFileSync("teshis/OZET.md", md.join("\n") + "\n");
    log(`🩺 Teşhis hazır: ${Object.keys(say).length} bölüm, ${hl.length} hata kaydı (${silinen} eski silindi). İçerik yalnız özel depoya gider.`);
  }

  if (/^kural/.test(islem) || islem === "saglik") {
    let hedef = null;
    if (env("KURAL_DOSYA")) hedef = JSON.parse(fs.readFileSync(env("KURAL_DOSYA"), "utf8"));
    else if (env("KURAL_HTML")) { // Mag Pazar: kurallar index.html'deki rulesText() ile üretilir (sahip uid'i ayardan)
      const h = fs.readFileSync(env("KURAL_HTML"), "utf8"), a = h.indexOf("function rulesText("), b = h.indexOf("\nfunction ", a + 10);
      const rulesText = new Function("return " + h.slice(a, b))();
      const own = (await admin.database().ref("mag_pazar/ayar/ownerUid").once("value")).val();
      if (!own) log("⚠ ayar.ownerUid bulunamadı; kural yalnız yönetici rolüne göre üretilecek");
      hedef = JSON.parse(rulesText(own || "yok"));
    }
    try {
      const simdi = await admin.database().getRulesJSON();
      const ayni = JSON.stringify(sirala(simdi)) === JSON.stringify(sirala(hedef));
      log(hedef ? (ayni ? "✅ Yayındaki kurallar depodaki kurallarla AYNI" : "⚠ Yayındaki kurallar depodakinden FARKLI") : "ℹ Karşılaştırılacak kural dosyası yok");
      if (islem === "kural-yayinla" && hedef && !ayni) { await admin.database().setRules(JSON.stringify(hedef, null, 2)); log("✅ Yeni kurallar YAYINLANDI"); }
      else if (islem === "kural-yayinla") log("ℹ Yayınlamaya gerek yok");
    } catch (e) { hata++; log("❌ Kurallara erişilemedi:", e.message, "— hizmet hesabına 'Firebase Realtime Database Admin' rolü verilmeli"); }
  }
  /* ===== v191: depolama ölçümü, yetim hesap temizliği, kayıt-kapatma, canlı sınama (herkese açık kayda yalnız sayılar) ===== */
  const KOKY = env("KOK") ? env("KOK") + "/" : "", GB = 1024 * 1024 * 1024, MB = v => Math.round(v / 1048576 * 10) / 10;
  async function depolamaOlc(yaz) {
    const ust = Object.keys(await sig(env("KOK") || "")), boy = {}; let top = 0;
    for (const k of ust) { try {
      /* v285: fotoğraflar indirilmez; 25 örneğin ortalamasından hesaplanır */
      if (k === "fotoTam") { const A = Object.keys(await sig(KOKY + k)), n = Math.min(25, A.length), or = []; for (let i = 0; i < n; i++) or.push(Buffer.byteLength(JSON.stringify((await admin.database().ref(KOKY + k + "/" + A[Math.floor(i * A.length / n)]).once("value")).val() || ""))); boy[k] = n ? Math.round(or.reduce((a, b) => a + b, 0) / n * A.length) : 0; top += boy[k]; continue; }
      const v = (await admin.database().ref(KOKY + k).once("value")).val(); const b = Buffer.byteLength(JSON.stringify(v === undefined ? null : v)); boy[k] = b; top += b; } catch (e) { boy[k] = 0; } }
    const sirali = Object.entries(boy).sort((a, b) => b[1] - a[1]), oran = Math.round(top / GB * 1000) / 1000;
    log(`💾 Veritabanı: ${MB(top)} MB / 1024 MB ücretsiz sınır (%${Math.round(oran * 1000) / 10}). En büyük bölümler: ${sirali.slice(0, 6).map(([k, b]) => k + " " + MB(b) + " MB").join(" • ")}`);
    if (oran >= 0.85) log("🚨 Depolama %85'i aştı — fotoğraf/eski kayıt temizliği gerekli"); else if (oran >= 0.6) log("⚠ Depolama %60'ı aştı — izlenmeli");
    if (yaz) await admin.database().ref(KOKY + "ayarlar/depolama").set({ mb: MB(top), oran, zaman: Date.now(), buyuk: sirali.slice(0, 4).map(([k, b]) => k + " " + MB(b) + " MB").join(" • ") });
    return { top, oran };
  }
  /* v201: aylık İNDİRME kotası (ücretsiz planda 10 GB/ay; aşılırsa veritabanı ay sonuna kadar durur). Google Cloud Monitoring'den son 30 gün. */
  async function indirmeOlc(yaz) {
    const t = (await admin.app().options.credential.getAccessToken()).access_token, son = new Date(), bas = new Date(Date.now() - 30 * 864e5);
    const q = new URLSearchParams({ filter: 'metric.type="firebasedatabase.googleapis.com/network/sent_bytes_count"', "interval.startTime": bas.toISOString(), "interval.endTime": son.toISOString(), "aggregation.alignmentPeriod": "86400s", "aggregation.perSeriesAligner": "ALIGN_SUM", "aggregation.crossSeriesReducer": "REDUCE_SUM" });
    const r = await fetch(`https://monitoring.googleapis.com/v3/projects/${sa.project_id}/timeSeries?${q}`, { headers: { Authorization: "Bearer " + t } }), j = await r.json().catch(() => ({}));
    if (!r.ok) { log(`⚠ İndirme kotası okunamadı (HTTP ${r.status}): ${String((j.error || {}).message || "").slice(0, 160)}`); return null; }
    const gun = ((j.timeSeries || [])[0] || {}).points || [], B = gun.map(p => Number(p.value.int64Value || p.value.doubleValue || 0)), top = B.reduce((a, b) => a + b, 0);
    const gb = Math.round(top / 1073741824 * 100) / 100, gunluk = gun.length ? Math.round(top / gun.length / 1048576) : 0, enCok = Math.round(Math.max(0, ...B) / 1048576);
    log(`📶 İndirme (son ${gun.length} gün): ${gb} GB / 10 GB ücretsiz aylık sınır • günlük ortalama ${gunluk} MB, en yoğun gün ${enCok} MB • 22 iş günlük tahmin ${Math.round(gunluk * 22 / 1024 * 10) / 10} GB`);
    if (gb >= 8) log("🚨 İndirme 8 GB'ı aştı — ay sonundan önce kota dolabilir"); else if (gunluk * 30 / 1024 >= 7) log("⚠ Bu hızla ay sonunda 7 GB'ı geçer — izlenmeli");
    if (yaz) await admin.database().ref(KOKY + "ayarlar/indirme").set({ gb30: gb, gunlukMB: gunluk, enCokMB: enCok, zaman: Date.now() });
    return gb;
  }
  async function authHepsi() { const o = []; let t; do { const r = await admin.auth().listUsers(1000, t); o.push(...r.users); t = r.pageToken; } while (t); return o; }
  async function yetimTemizle(uygula) {
    const K = (await admin.database().ref(KOKY + "kullanicilar").once("value")).val() || {}, kayitli = new Set(Object.keys(K));
    if (kayitli.size < 3) { log("⚠ Güvenlik: kullanıcı kaydı 3'ten az görünüyor — temizlik YAPILMADI"); return; }
    const U = await authHepsi(), simdi = Date.now();
    const yetim = U.filter(u => !kayitli.has(u.uid) && simdi - Date.parse(u.metadata.creationTime) > 2 * 3600e3);
    log(`👥 Giriş hesabı: ${U.length} • kayıtlı üye: ${kayitli.size} • kaydı olmayan (2 saatten eski): ${yetim.length}`);
    if (yetim.length > Math.max(10, U.length / 2)) { log("⚠ Güvenlik: yetim sayısı olağandışı yüksek — silinmedi, elle bakılmalı"); return; }
    if (uygula && yetim.length) { const r = await admin.auth().deleteUsers(yetim.map(u => u.uid)); log(`🧹 Silinen yetim giriş hesabı: ${r.successCount} (hata: ${r.failureCount})`); }
    let art = 0;
    for (const dal of ["oturum", "bildirimOku"]) { const ks = Object.keys(await sig(KOKY + dal).catch(() => ({}))).filter(k => !kayitli.has(k)).slice(0, 200); for (const k of ks) { if (uygula) await admin.database().ref(KOKY + dal + "/" + k).remove().catch(() => { }); art++; } }
    log(`🧹 Kaydı olmayan kişilere ait ${art} artık düğüm ${uygula ? "temizlendi" : "bulundu"}`);
  }
  async function kayitAyar(kapat) {
    const t = (await admin.app().options.credential.getAccessToken()).access_token, u = `https://identitytoolkit.googleapis.com/admin/v2/projects/${sa.project_id}/config`;
    let r = await fetch(u, { headers: { Authorization: "Bearer " + t } }), j = await r.json().catch(() => ({}));
    log(`🔐 Kimlik doğrulama ayarı okundu (HTTP ${r.status}): dışarıdan hesap açma ${j.client && j.client.permissions && j.client.permissions.disabledUserSignup ? "KAPALI ✅" : "AÇIK"}`);
    if (!r.ok) { log("   ayrıntı:", JSON.stringify((j.error || {}).message || j).slice(0, 200)); return; }
    if (kapat) {
      r = await fetch(u + "?updateMask=client.permissions.disabledUserSignup", { method: "PATCH", headers: { Authorization: "Bearer " + t, "Content-Type": "application/json" }, body: JSON.stringify({ client: { permissions: { disabledUserSignup: true } } }) });
      j = await r.json().catch(() => ({}));
      log(r.ok ? "✅ Dışarıdan (herkese açık) hesap açma KAPATILDI — hesapları artık yalnız yönetici sunucu üzerinden açar" : `❌ Kapatılamadı (HTTP ${r.status}): ${JSON.stringify((j.error || {}).message || j).slice(0, 200)}`);
      if (!r.ok) hata++;
    }
  }
  /* v257: giriş adreslerini posta alamayan alan adına taşır (şifreler ve açık oturumlar aynı kalır). Yalnız sayılar yazılır. */
  if (islem === "giris-adres") try {
    const YENI = "@mag-fabrika.invalid", say = L => L.filter(x => x.email && !x.email.endsWith(YENI)).length, oku = async () => (await admin.auth().listUsers(1000)).users;
    const L = await oku(), al = new Set(L.map(x => x.email)), T = L.filter(x => /@mag-sevkiyat\.com$/.test(x.email || "")); let n = 0, h = 0;
    log(`🔑 Önce: ${L.length} hesap, eski adreste ${T.length}, yeni adreste ${L.length - say(L) - L.filter(x => !x.email).length}`);
    for (const x of T) { const y = x.email.split("@")[0] + YENI; if (al.has(y)) { h++; continue; } try { await admin.auth().updateUser(x.uid, { email: y }); n++; } catch (e) { h++; log("   ⚠ taşınamadı:", e.code || "hata"); } }
    const S = await oku(); log(`✅ Taşınan: ${n} · taşınamayan: ${h} · Sonra: ${S.length} hesap, başka adreste ${say(S)}`); if (h || say(S)) hata++;
  } catch (e) { hata++; log("❌ Giriş adresi taşınamadı:", e.message); }
  if (islem === "guvenlik") { try { hata += await (await import("./guvenlik.mjs")).default({ sa, DB, KEY: env("WEB_KEY"), SITE: "https://sevkiyat-fc22b.web.app", log }); } catch (e) { hata++; log("❌ Güvenlik sınaması durdu:", e.message); } } /* v257 */
  if (islem === "teshis") {
    try { await depolamaOlc(true); } catch (e) { log("⚠ Depolama ölçülemedi:", e.message); }
    try { await indirmeOlc(true); } catch (e) { log("⚠ İndirme ölçülemedi:", e.message); }
    try { await yetimTemizle(true); } catch (e) { log("⚠ Yetim hesap temizliği yapılamadı:", e.message); }
  }
  if (islem === "kota-durum") {
    try { await depolamaOlc(true); } catch (e) { hata++; log("❌ Depolama ölçülemedi:", e.message); }
    try { await indirmeOlc(false); } catch (e) { log("⚠ İndirme ölçülemedi:", e.message); }
    try { await yetimTemizle(false); } catch (e) { hata++; log("❌ Hesap sayımı yapılamadı:", e.message); }
    try { await kayitAyar(false); } catch (e) { hata++; log("❌ Kimlik ayarı okunamadı:", e.message); }
  }
  if (islem === "hesap-temizle") { try { await yetimTemizle(true); } catch (e) { hata++; log("❌", e.message); } }
  if (islem === "kayit-kapat") { try { await kayitAyar(true); } catch (e) { hata++; log("❌", e.message); } }
  /* canlı sınama: yönetici (patron) adına jeton üretilir → sunucudan test hesabı açılır/silinir; ana yönetici koruması denenir. Hiçbir kişi bilgisi yazdırılmaz. */
  if (islem === "hesap-sina") {
    try {
      const D = admin.database(), U = (await D.ref("kullanicilar").once("value")).val() || {}, yon = Object.keys(U).find(k => U[k] && U[k].kullanici === "patron" && U[k].yonetici === true), ANA = "ejEWsJWKvwakvYJ1bK3akWC6utJ2";
      if (!yon) throw new Error("sınama için yönetici bulunamadı");
      const ct = await admin.auth().createCustomToken(yon), x = await (await fetch("https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=" + env("WEB_KEY"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: ct, returnSecureToken: true }) })).json();
      if (!x.idToken) throw new Error("sınama jetonu alınamadı");
      const wu = String((await D.ref("ayarlar/push/url").once("value")).val() || "").replace(/\/+$/, "");
      const cagri = async (yol, g) => { const r = await fetch(wu + yol, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + x.idToken }, body: JSON.stringify(g) }); return { s: r.status, j: await r.json().catch(() => ({})) }; };
      const ad = "zzsina" + Math.random().toString(36).slice(2, 8);
      const a = await cagri("/hesap-ac", { k: ad, sifre: "SinamaSifre-12345" });
      log(`1) sunucudan hesap açma: HTTP ${a.s} ${a.j.ok ? "✅ açıldı" : "❌ " + String(a.j.hata || "").slice(0, 120)} (kalan hak: ${a.j.kalan})`);
      if (!a.j.ok) hata++;
      if (a.j.uid) {
        const var1 = await admin.auth().getUser(a.j.uid).then(() => true, () => false);
        log(`2) giriş hesabı gerçekten oluştu: ${var1 ? "✅" : "❌"}`); if (!var1) hata++;
        const gir = await (await fetch("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" + env("WEB_KEY"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: ad + "@mag-fabrika.invalid", password: "SinamaSifre-12345", returnSecureToken: true }) })).json();
        log(`3) yeni hesapla giriş yapılabiliyor: ${gir.idToken ? "✅" : "❌"}`); if (!gir.idToken) hata++;
        const sil = await cagri("/uye-sil", { uid: a.j.uid });
        const yok = await admin.auth().getUser(a.j.uid).then(() => false, () => true);
        log(`4) üyelik silme (kaydı olmayan hesap): HTTP ${sil.s} ${sil.j.ok && yok ? "✅ silindi" : "❌ " + String(sil.j.hata || "")}`); if (!(sil.j.ok && yok)) hata++;
      }
      const b = await cagri("/sifre", { uid: ANA, sifre: "Deneme12345" }), c = await cagri("/uye-sil", { uid: ANA });
      log(`5) ana yöneticinin şifresini sıfırlama denemesi: HTTP ${b.s} ${b.s === 403 ? "✅ reddedildi" : "❌ REDDEDİLMEDİ"}`); if (b.s !== 403) hata++;
      log(`6) ana yönetici hesabını silme denemesi: HTTP ${c.s} ${c.s === 403 ? "✅ reddedildi" : "❌ REDDEDİLMEDİ"}`); if (c.s !== 403) hata++;
      const z = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=" + env("WEB_KEY"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "zzdisari" + Math.random().toString(36).slice(2, 8) + "@mag-fabrika.invalid", password: "SinamaSifre-12345", returnSecureToken: true }) });
      const zj = await z.json().catch(() => ({}));
      log(`7) dışarıdan (herkese açık) hesap açma: HTTP ${z.status} ${z.ok ? "AÇIK (hesap açıldı, siliniyor)" : "KAPALI ✅ (" + String((zj.error || {}).message || "").slice(0, 60) + ")"}`);
      if (z.ok && zj.localId) await admin.auth().deleteUser(zj.localId).catch(() => { });
    } catch (e) { hata++; log("❌ Sınama durdu:", e.message); }
  }
}

/* ---------------- Cloudflare ---------------- */
if (env("CF_TOKEN")) {
  const H = { Authorization: "Bearer " + env("CF_TOKEN") }, A = env("CF_ACCOUNT");
  const cf = async p => { const r = await fetch("https://api.cloudflare.com/client/v4/" + p, { headers: H }); const j = await r.json().catch(() => ({})); if (!j.success) throw new Error((j.errors && j.errors[0] && j.errors[0].message) || "yanıt " + r.status); return j.result; };
  try {
    const v = await cf("user/tokens/verify"); log(`☁ Cloudflare anahtarı: ${v.status}`);
    if (!A) { hata++; log("❌ CLOUDFLARE_ACCOUNT_ID yok"); }
    else {
      const w = await cf(`accounts/${A}/workers/scripts`); log(`✅ Worker'lar (${w.length}): ${w.map(x => x.id).join(", ") || "-"}`);
      const kv = await cf(`accounts/${A}/storage/kv/namespaces`); log(`✅ KV alanları (${kv.length}): ${kv.map(x => x.title).join(", ") || "-"}`);
      try { const s = await cf(`accounts/${A}/workers/subdomain`); log(`   adres kökü: ${s.subdomain}.workers.dev`); } catch (e) { }
    }
  } catch (e) { hata++; log("❌ Cloudflare:", e.message); }
}
/* ---------------- 🔔 Bildirim sunucusu (mag-bildirim) yayını + Firebase hizmet anahtarı (v134: /sifre için) ----------------
   Yayındaki kodun sürümüne bakar: depodakinden YENİ bir sürüm yayındaysa (biri elle güncellemiş) üzerine YAZMAZ.
   Bağlı KV ve gizli değişkenler korunur (keep_bindings). FB_SA = GitHub'daki FIREBASE_SERVICE_ACCOUNT; log'a yazılmaz. */
if (islem === "bildirim-yayinla") {
  const A = env("CF_ACCOUNT"), CT = env("CF_TOKEN");
  if (!A || !CT || !env("SA")) { log("❌ Cloudflare anahtarları ya da Firebase anahtarı yok"); process.exit(1); }
  const u = `https://api.cloudflare.com/client/v4/accounts/${A}/workers/scripts/mag-bildirim`, H = { Authorization: "Bearer " + CT };
  const yeni = fs.readFileSync("cloudflare/bildirim-worker.js", "utf8"), sv = s => +((String(s).match(/BİLDİRİM SUNUCUSU[^\n]*·\s*v(\d+)/) || [])[1] || 0);
  let r = await fetch(u + "/content/v2", { headers: H }); let eski = r.ok ? await r.text() : "";
  if (!eski) { r = await fetch(u, { headers: H }); eski = r.ok ? await r.text() : ""; }
  const ys = sv(eski), ds = sv(yeni);
  log(`ℹ Yayındaki bildirim sunucusu: ${ys ? "v" + ys : "sürümü okunamadı"} • depodaki: v${ds}`);
  if (ys > ds) { log("❌ Yayındaki sürüm depodakinden yeni — üzerine yazılmadı"); process.exit(1); }
  if (eski && !/KV/.test(eski)) { log("❌ Yayındaki kod beklenen bildirim sunucusuna benzemiyor — üzerine yazılmadı"); process.exit(1); }
  r = await fetch(u + "/settings", { headers: H }); const st = ((await r.json().catch(() => ({}))).result) || {};
  log("ℹ Bağlantılar:", (st.bindings || []).map(b => b.type + ":" + b.name).join(", ") || "-");
  if (!(st.bindings || []).some(b => b.type === "kv_namespace" && b.name === "KV")) { log("❌ KV bağlantısı bulunamadı — yayın durduruldu"); process.exit(1); }
  const fd = new FormData();
  fd.append("metadata", new Blob([JSON.stringify({ main_module: "worker.js", compatibility_date: st.compatibility_date || "2024-09-01", keep_bindings: ["kv_namespace", "secret_text", "plain_text"] })], { type: "application/json" }));
  fd.append("worker.js", new Blob([yeni], { type: "application/javascript+module" }), "worker.js");
  r = await fetch(u, { method: "PUT", headers: H, body: fd }); let j = await r.json().catch(() => ({}));
  if (!j.success) { log("❌ Bildirim sunucusu yüklenemedi:", JSON.stringify(j.errors || r.status).slice(0, 300)); process.exit(1); }
  r = await fetch(u + "/secrets", { method: "PUT", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ name: "FB_SA", text: env("SA"), type: "secret_text" }) }); j = await r.json().catch(() => ({}));
  if (!j.success) { log("❌ Hizmet anahtarı sunucuya konamadı:", JSON.stringify(j.errors || r.status).slice(0, 200)); process.exit(1); }
  /* v209: bilgisayara yedek indirme ucu için GitHub okuma jetonu (özel depo mag-yonetim sürüm ekleri) */
  if (env("YONETIM_TOKEN")) { r = await fetch(u + "/secrets", { method: "PUT", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ name: "GH_YEDEK", text: env("YONETIM_TOKEN"), type: "secret_text" }) }); j = await r.json().catch(() => ({}));
    log(j.success ? "✅ Yedek indirme jetonu sunucuda" : "⚠ Yedek indirme jetonu konamadı: " + JSON.stringify(j.errors || r.status).slice(0, 200)); }
  r = await fetch(u + "/settings", { headers: H }); const st2 = ((await r.json().catch(() => ({}))).result) || {};
  log("✅ Bildirim sunucusu v" + ds + " yayında • bağlantılar: " + (st2.bindings || []).map(b => b.type + ":" + b.name).join(", "));
  /* v222: stok sayımı hatırlatması için 15 dakikalık zamanlayıcı (worker «scheduled»). Yalnız bu worker'ın zamanlaması yazılır. */
  r = await fetch(u + "/schedules", { method: "PUT", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify([{ cron: "*/15 * * * *" }]) }); j = await r.json().catch(() => ({}));
  if (!j.success) { log("❌ Zamanlayıcı kurulamadı:", JSON.stringify(j.errors || r.status).slice(0, 300)); hata++; } else log("✅ Zamanlayıcı: 15 dakikada bir (stok sayımı hatırlatması)");
  const sd = await fetch(`https://api.cloudflare.com/client/v4/accounts/${A}/workers/subdomain`, { headers: H }).then(x => x.json()).catch(() => ({}));
  if (sd.result && sd.result.subdomain) { const t = await fetch(`https://mag-bildirim.${sd.result.subdomain}.workers.dev/`).then(x => x.text()).catch(e => "ulaşılamadı"); log("ℹ Sunucu cevabı:", String(t).replace(/\d+\)/, "…)").slice(0, 80)); }
}

/* ---------------- 🌐 bildirim.magambalaj.com → mag-bildirim (v216; sahibin onayıyla). Yalnız bu alt adres eklenir; var olan kayıtlara dokunulmaz. ---------------- */
if (islem === "alt-adres") {
  const A = env("CF_ACCOUNT"), H = { Authorization: "Bearer " + env("CF_TOKEN"), "Content-Type": "application/json" }, AD = "bildirim.magambalaj.com";
  const cf = async (p, o) => { const r = await fetch("https://api.cloudflare.com/client/v4/" + p, { headers: H, ...o }); const j = await r.json().catch(() => ({})); return { ok: !!j.success, r: j.result, h: (j.errors || []).map(e => e.code + " " + e.message).join("; ") || r.status }; };
  const d0 = await cf(`accounts/${A}/workers/domains`); log("ℹ Bağlı alt adresler:", d0.ok ? d0.r.map(x => x.hostname + "→" + x.service).join(", ") || "-" : "okunamadı " + d0.h);
  const z = await cf("zones?name=magambalaj.com"); log("ℹ Alan adı:", z.ok ? (z.r[0] ? z.r[0].status : "bu hesapta görünmüyor") : "okunamadı " + z.h);
  if (!(d0.ok && d0.r.some(x => x.hostname === AD))) {
    const g = { hostname: AD, service: "mag-bildirim", environment: "production" }; if (z.ok && z.r[0]) g.zone_id = z.r[0].id; else g.zone_name = "magambalaj.com";
    const y = await cf(`accounts/${A}/workers/domains`, { method: "PUT", body: JSON.stringify(g) });
    if (!y.ok) { log("❌ Alt adres açılamadı:", y.h); process.exit(1); } log("✅ Alt adres açıldı:", y.r.hostname);
  } else log("✅ Alt adres zaten var");
  for (let i = 0; i < 12; i++) { const t = await fetch("https://" + AD + "/").then(async x => x.status + " " + (await x.text()).slice(0, 40)).catch(e => "henüz yok"); if (/^200/.test(t)) { log("✅ Cevap veriyor:", t); break; } if (i === 11) log("⚠ Henüz cevap yok:", t); await new Promise(r => setTimeout(r, 10000)); }
}

/* ---------------- 🌐 program.magambalaj.com → programın kendisi (v301): "program-adres-bak" yalnız okur, "program-adres" açar ---------------- */
if (islem === "program-adres" || islem === "program-adres-bak") { try { hata += await (await import("./program-adres.mjs")).default({ admin, env, log, yap: islem === "program-adres" }); } catch (e) { hata++; log("❌ Adres:", String(e.message).slice(0, 160)); } }

/* ---------------- 🧪 Granül defteri: Excel aktarımı (veri ÖZEL depo mag-yonetim/aktar/'tan okunur, log'a sayıdan başka bir şey yazılmaz) ---------------- */
if (islem === "granul-aktar") {
  const T = env("YONETIM_TOKEN"); if (!T || !env("SA")) { log("❌ YONETIM_TOKEN ya da Firebase anahtarı yok"); process.exit(1); }
  const r = await fetch("https://api.github.com/repos/xfranerx53/mag-yonetim/contents/aktar/granul-zekeriya.json", { headers: { Authorization: "Bearer " + T, Accept: "application/vnd.github.raw", "User-Agent": "mag-yonetim" } });
  if (!r.ok) { log("❌ Aktarım dosyası okunamadı:", r.status); process.exit(1); }
  const A = await r.json(), D = admin.database(), trn = s => String(s || "").toLocaleUpperCase("tr").replace(/\s+/g, "");
  const G = (await D.ref("granulcular").once("value")).val() || {}, gid = Object.keys(G).find(k => trn(G[k].ad) === trn(A.granulcu));
  if (!gid) { log("❌ Granülcü bulunamadı"); process.exit(1); }
  const K = (await D.ref("granulKayit").orderByChild("gid").equalTo(gid).once("value")).val() || {};
  const anah = x => [x.tarih, +x.giden || 0, +x.gelen || 0, +x.satis || 0, +x.fire || 0, +x.fiyat || 0, +x.kdv || 0, +x.odeme || 0, (x.aciklama || "").trim()].join("|");
  const var_ = new Set(Object.values(K).map(anah)), yeni = A.satirlar.filter(x => !var_.has(anah(x)));
  const U = (await D.ref("kullanicilar").once("value")).val() || {}, aj = Object.keys(U).find(k => U[k] && U[k].kullanici === "magajan") || "magajan";
  const up = {};
  for (const x of yeni) { const k = D.ref("granulKayit").push().key, n = { gid, tarih: x.tarih, ekleyen: "🤖 Claude (Excel aktarımı)", ekleyenUid: aj, zaman: admin.database.ServerValue.TIMESTAMP };
    if (x.sn) n.sn = String(x.sn).slice(0, 20); if (x.aciklama) n.aciklama = String(x.aciklama).slice(0, 200);
    for (const a of ["giden", "gelen", "satis", "fire", "fiyat", "kdv", "odeme"]) if (+x[a]) n[a] = +x[a];
    up["granulKayit/" + k] = n; }
  if (yeni.length) { up["denetim/" + D.ref("denetim").push().key] = { tur: "granul-aktar", baslik: A.granulcu, detay: yeni.length + " satır Excel'den alındı", yol: "granulKayit", id: "", kim: "🤖 Claude (Excel aktarımı)", uid: aj, zaman: admin.database.ServerValue.TIMESTAMP }; await D.ref().update(up); }
  const H = Object.values((await D.ref("granulKayit").orderByChild("gid").equalTo(gid).once("value")).val() || {}), S = k => Math.round(H.reduce((a, x) => a + (+x[k] || 0), 0) * 100) / 100;
  const top = H.reduce((a, x) => a + (+x.gelen || 0) * (+x.fiyat || 0), 0), sfy = H.reduce((a, x) => a + (+x.satis || 0) * (+x.fiyat || 0), 0);
  const kalan = Math.round((S("giden") - S("gelen") - S("fire")) * 100) / 100, bakiye = Math.round((top + S("kdv") - sfy - S("odeme")) * 100) / 100;
  log(`✅ Granül aktarımı: ${yeni.length} yeni satır (${A.satirlar.length - yeni.length} zaten vardı) • defterde ${H.length} satır • kalan ${kalan} kg • bakiye ${bakiye} ₺`);
  if (kalan !== A.beklenen.kalan || bakiye !== A.beklenen.bakiye) { hata++; log(`❌ Excel'le uyuşmuyor (beklenen kalan ${A.beklenen.kalan}, bakiye ${A.beklenen.bakiye})`); }
  else log("✅ Excel'deki TOPLAM satırıyla birebir aynı");
}

/* ---------------- 🎯 KOMUT: Claude'un sahibin talimatını doğrudan uygulaması ----------------
   Talimat ÖZEL depo mag-yonetim/komut/<PROJE_AD>.json'dadır: {aciklama, islemler:[{tur:"yaz"|"birlestir"|"sil", yol, deger}]}
   Önce eski değerler komut/yedek/'e yedeklenir (geri alınabilir), sonra tek seferde uygulanır, Fabrika'da denetim kaydına düşülür.
   Herkese açık log'a YALNIZ sayılar yazılır (açıklama, isim, değer yazılmaz). Değerdeki "{SUNUCU_ZAMANI}" sunucu saatine çevrilir. */
if (islem === "komut") {
  const T = env("YONETIM_TOKEN"), PRJ = env("PROJE_AD"), KOKK = env("KOK");
  if (!T || !env("SA") || !PRJ) { log("❌ YONETIM_TOKEN / Firebase anahtarı / PROJE_AD yok"); process.exit(1); }
  const API = "https://api.github.com/repos/xfranerx53/mag-yonetim/contents/komut/", HH = { Authorization: "Bearer " + T, "User-Agent": "mag-yonetim", Accept: "application/vnd.github+json" };
  const r = await fetch(API + PRJ + ".json", { headers: HH });
  if (r.status === 404) log("ℹ Bekleyen komut yok");
  else if (!r.ok) { log("❌ Komut dosyası okunamadı:", r.status); process.exit(1); }
  else {
    const meta = await r.json(), K = JSON.parse(Buffer.from(meta.content, "base64").toString("utf8")), D = admin.database();
    const SZ = v => v === "{SUNUCU_ZAMANI}" ? admin.database.ServerValue.TIMESTAMP : v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).map(([a, b]) => [a, SZ(b)])) : Array.isArray(v) ? v.map(SZ) : v;
    let atla = 0; const up = {}, yedek = { t: Date.now(), proje: PRJ, aciklama: K.aciklama || "", once: {} };
    for (const x of K.islemler || []) {
      const p = String(x.yol || "").replace(/^\/+|\/+$/g, "");
      if (!p || /[.#$\[\]]/.test(p) || p.split("/").some(s => !s)) { log("❌ Geçersiz yol, komut uygulanmadı"); process.exit(1); }
      if (KOKK && p !== KOKK && !p.startsWith(KOKK + "/")) { log("❌ Yol programın kök düğümü dışında, komut uygulanmadı"); process.exit(1); }
      yedek.once[p] = (await D.ref(p).once("value")).val();
      if (x.tur === "sil") up[p] = null;
      /* v219: arada silinmiş kayda yazıp boş «hayalet» kayıt oluşturma (yeni düğüm açmak istenirse yeni:true) */
      else if (x.tur === "birlestir" && yedek.once[p] === null && !x.yeni) { atla++; continue; }
      else if (x.tur === "birlestir") for (const [a, b] of Object.entries(x.deger || {})) up[p + "/" + a] = SZ(b);
      else if (x.tur === "yaz") up[p] = SZ(x.deger);
      else { log("❌ Bilinmeyen işlem türü, komut uygulanmadı"); process.exit(1); }
    }
    const ts = new Date().toISOString().replace(/[:.]/g, "-"), b64 = o => Buffer.from(JSON.stringify(o, null, 1)).toString("base64");
    const yr = await fetch(API + "yedek/" + PRJ + "-" + ts + ".json", { method: "PUT", headers: HH, body: JSON.stringify({ message: "komut yedeği " + PRJ, content: b64(yedek) }) });
    if (!yr.ok) { log("❌ Yedek alınamadı, komut UYGULANMADI:", yr.status); process.exit(1); }
    if (Object.keys(up).length) await D.ref().update(up);
    if (PRJ === "fabrika") await D.ref("denetim").push({ tur: "claude", baslik: String(K.aciklama || "Claude talimatı").slice(0, 120), detay: Object.keys(up).length + " değişiklik (sahibin talimatıyla)", yol: "", id: "", kim: "🤖 Claude (sahibin talimatı)", uid: "claude", zaman: admin.database.ServerValue.TIMESTAMP }).catch(() => { });
    await fetch(API + PRJ + ".json", { method: "DELETE", headers: HH, body: JSON.stringify({ message: "komut uygulandı " + PRJ, sha: meta.sha }) });
    await fetch(API + "sonuc-" + PRJ + ".json", { method: "GET", headers: HH }).then(x => x.ok ? x.json() : null).then(o => fetch(API + "sonuc-" + PRJ + ".json", { method: "PUT", headers: HH, body: JSON.stringify({ message: "komut sonucu", content: b64({ t: Date.now(), degisiklik: Object.keys(up).length, yedek: "yedek/" + PRJ + "-" + ts + ".json" }), ...(o && o.sha ? { sha: o.sha } : {}) }) }));
    if (atla) log(`ℹ ${atla} kayıt artık yok, atlandı`);
    log(`✅ Komut uygulandı: ${Object.keys(up).length} değişiklik • eski hali yedeklendi`);
  }
}

/* ---------------- 🩺 SABAH KONTROLÜNÜN SONUCU (v281) ----------------
   Her sabah Claude'un «MAG sabah kontrolü» görevi sonucu ÖZEL depoya yazar: mag-yonetim/fabrika-sevkiyat/sabah-kontrol.json {gun:"YYYY-AA-GG", durum:"tamam"|"sorun", metin}.
   Bu işlem YALNIZ ayarlar/sabahKontrol'ü yazar (başka hiçbir yola dokunamaz); sabah özeti (bildirim sunucusu saYaz) ve «Sizden beklenenler» listesi gösterir. Herkese açık log'a metin yazılmaz. */
if (islem === "sabah-yaz") {
  const T = env("YONETIM_TOKEN"); if (!T || !env("SA")) { log("❌ YONETIM_TOKEN / Firebase anahtarı yok"); process.exit(1); }
  const r = await fetch("https://api.github.com/repos/xfranerx53/mag-yonetim/contents/fabrika-sevkiyat/sabah-kontrol.json", { headers: { Authorization: "Bearer " + T, "User-Agent": "mag-yonetim", Accept: "application/vnd.github+json" } });
  if (!r.ok) { log("❌ sabah-kontrol.json okunamadı:", r.status); process.exit(1); }
  const v = JSON.parse(Buffer.from((await r.json()).content, "base64").toString("utf8")), bugun = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
  if (v.gun !== bugun || !["tamam", "sorun"].includes(v.durum)) { log("❌ sabah-kontrol.json bugüne ait değil ya da durum yanlış (tamam | sorun)"); process.exit(1); }
  await admin.database().ref("ayarlar/sabahKontrol").set({ z: admin.database.ServerValue.TIMESTAMP, durum: v.durum, metin: String(v.metin || "").replace(/\s+/g, " ").slice(0, 200) });
  log("✅ Sabah kontrolü sonucu programa yazıldı");
}

/* ---------------- 📍 Harita linkinden konum (v137/v138) — fabrika-konum ve adres-konum ortak ---------------- */
const koordBul = s => { s = String(s || ""); try { s = decodeURIComponent(s); } catch (e) { }
  const ok = (a, b) => (isFinite(+a) && isFinite(+b) && Math.abs(+a) <= 90 && Math.abs(+b) <= 180 && (+a || +b)) ? { lat: +a, lon: +b } : null; let m;
  if ((m = s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/))) return ok(m[1], m[2]);
  if ((m = s.match(/[?&](?:q|query|ll|destination|daddr|center|sll)=(?:loc:)?(-?\d{1,2}\.\d+)\s*(?:,|%2C)\s*(-?\d{1,3}\.\d+)/i))) return ok(m[1], m[2]);
  if ((m = s.match(/staticmap\?[^"']*?center=(-?\d{1,2}\.\d+)(?:%2C|,)(-?\d{1,3}\.\d+)/))) return ok(m[1], m[2]);
  if ((m = s.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/))) return ok(m[1], m[2]);
  if ((m = s.match(/^\s*(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})\s*$/))) return ok(m[1], m[2]);
  return null; };
/* Google harita «yer» linklerindeki 1s0x…:0x… kimliğinin ilk yarısı yerin S2 hücre numarasıdır → enlem/boylam (S2 kütüphanesinden uyarlama) */
var S2LK=null;
function s2Tablo(){if(S2LK)return S2LK;var L=new Array(1024),PIJ=[[0,1,3,2],[0,2,3,1],[3,2,0,1],[3,1,0,2]],POR=[1,0,0,3];
  function ini(lv,i,j,oo,pos,or){if(lv===4){L[(pos<<2)+oo]=(((i<<4)+j)<<2)+or;return}lv++;i<<=1;j<<=1;pos<<=2;var r=PIJ[or];for(var x=0;x<4;x++)ini(lv,i+(r[x]>>1),j+(r[x]&1),oo,pos+x,or^POR[x])}
  for(var o=0;o<4;o++)ini(0,0,0,o,0,o);return S2LK=L}
function s2Konum(hex){try{var id=BigInt(hex);if(id<=0n)return null;var L=s2Tablo(),face=Number(id>>61n),bits=face&1,i=0,j=0;
  for(var k=7;k>=0;k--){var nb=k===7?2:4;bits+=Number((id>>BigInt(k*8+1))&BigInt((1<<(2*nb))-1))<<2;bits=L[bits];i+=(bits>>6)<<(k*4);j+=((bits>>2)&15)<<(k*4);bits&=3}
  var lsb=id&-id,d=lsb===1n?1:((i^Number((id>>2n)&0xffffffffn))&1)?2:0,uv=function(s){return s>=0.5?(1/3)*(4*s*s-1):(1/3)*(1-4*(1-s)*(1-s))},u=uv((2*i+d)/2147483648),v=uv((2*j+d)/2147483648),p;
  p=[[1,u,v],[-u,1,v],[-u,-v,1],[-1,-v,-u],[v,-1,-u],[v,u,-1]][face];if(!p)return null;
  return{lat:Math.round(Math.atan2(p[2],Math.sqrt(p[0]*p[0]+p[1]*p[1]))*180/Math.PI*1e6)/1e6,lon:Math.round(Math.atan2(p[1],p[0])*180/Math.PI*1e6)/1e6}}catch(e){return null}}
function ftidKonum(s){var m=String(s||"").match(/(?:!1s|ftid=|\/data=[^ ]*?1s)(0x[0-9a-f]{6,16}):0x[0-9a-f]+/i);return m?s2Konum(m[1]):null}

/* v143 — Google «yer» linki çözümü: kısa link → yönlendirme. URL'de koordinat (!3d/@) varsa kesin. Yoksa (telefondan paylaşılan yer linki):
   /maps/place/<ad, adres>/ yazısı + 1s0x kimliğinin S2 hücresi (≈5-10 km, yalnız bölge doğrulaması için) → OpenStreetMap Nominatim ile adres aranır,
   S2 bölgesine 30 km'den yakınsa kabul; değilse S2 noktası «yaklaşık». «yer» yazısı her zaman döner: navigasyonda Google bu yazıyla firmayı tam bulur. */
function yerYazi(u) { u = String(u || ""); let m = u.match(/\/maps\/place\/([^\/@?#]+)/) || u.match(/[?&]q=([^&#]+)/); if (!m) return ""; try { const y = decodeURIComponent(m[1].replace(/\+/g, " ")).trim().slice(0, 200); return /^-?\d+\.\d+\s*,\s*-?\d+\.\d+$/.test(y) ? "" : y; } catch (e) { return ""; } }
/* v143: Android tarayıcı kimliğine Google «intent://…S.browser_fallback_url=…» döner — gerçek adres o parametrede */
function intentAc(loc) { if (!/^intent:/i.test(loc)) return loc; const m = String(loc).match(/S\.browser_fallback_url=([^;]+)/); if (!m) return ""; try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; } }
function kmF(a, b) { const t = Math.PI / 180, x = Math.pow(Math.sin((b.lat - a.lat) * t / 2), 2) + Math.cos(a.lat * t) * Math.cos(b.lat * t) * Math.pow(Math.sin((b.lon - a.lon) * t / 2), 2); return 12742 * Math.asin(Math.sqrt(x)); }
async function nominatim(q) { try { const r = await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=3&countrycodes=tr&accept-language=tr&q=" + encodeURIComponent(q), { headers: { "User-Agent": "MAG-Sevkiyat/1.0 (+https://xfranerx53.github.io/fabrika-sevkiyat/)" } }); if (!r.ok) return []; return (await r.json()) || []; } catch (e) { return []; } }
/* v143: Google Haritalar aramasının (tbm=map) cevabında yerin tam koordinatı [null,null,enlem,boylam] olarak gelir — en doğru yol */
async function googleAra(q) { try { const r = await fetch("https://www.google.com/search?tbm=map&hl=tr&gl=tr&q=" + encodeURIComponent(q), { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36", "Accept-Language": "tr-TR,tr;q=0.9", Cookie: "CONSENT=YES+cb; SOCS=CAI" } });
  if (!r.ok) return null; const t = (await r.text()).slice(0, 400000), re = /\[null,null,(-?\d{1,2}\.\d{3,}),(-?\d{1,3}\.\d{3,})\]/g; let m;
  while ((m = re.exec(t))) { const k = { lat: Math.round(+m[1] * 1e6) / 1e6, lon: Math.round(+m[2] * 1e6) / 1e6 }; if (k.lat > 35.5 && k.lat < 42.3 && k.lon > 25.5 && k.lon < 45) return k; } return null; } catch (e) { return null; } }
async function yerKonum(sonUrl) {
  const yer = yerYazi(sonUrl), kaba = ftidKonum(decodeURIComponent(sonUrl)); if (!yer && !kaba) return null;
  if (yer) { const g = await googleAra(yer); if (g && (!kaba || kmF(g, kaba) <= 40)) return { lat: g.lat, lon: g.lon, yer }; }
  const P = yer.split(",").map(x => x.trim()).filter(Boolean), Q = [];
  const noSiz = x => x.replace(/\bNo\s*:?\s*[\d\/\-A-Za-z]+/gi, " ").replace(/\s+/g, " ").trim();
  if (P.length > 1) { Q.push(P.slice(1).join(", ")); Q.push(noSiz(P.slice(1).join(", "))); Q.push(P.slice(-2).join(", ")); } if (yer) Q.push(yer);
  for (const q of Q) { const L = await nominatim(q); for (const x of L) { const k = { lat: +x.lat, lon: +x.lon }; if (isFinite(k.lat) && (!kaba || kmF(k, kaba) <= 30)) return { lat: Math.round(k.lat * 1e6) / 1e6, lon: Math.round(k.lon * 1e6) / 1e6, yer, yaklasik: !/\bNo\b|\d+\/|\d+\s*$/i.test(q) }; } await new Promise(r => setTimeout(r, 1100)); }
  return kaba ? { lat: kaba.lat, lon: kaba.lon, yer, yaklasik: true } : null;
}

const IZ = [];
/* Google yer sayfası: APP_INITIALIZATION_STATE=[[[mesafe,boylam,enlem]…  ya da [null,null,enlem,boylam] */
const TR = k => k && k.lat > 35.5 && k.lat < 42.3 && k.lon > 25.5 && k.lon < 45; /* müşterilerin hepsi Türkiye'de: dışı = yanlış (ör. sunucunun ABD'deki varsayılan görünümü) */
const sayfaCift = t => { const re = /\[null,null,(-?\d{1,2}\.\d{4,}),(-?\d{1,3}\.\d{4,})\]/g; let m;
  while ((m = re.exec(t))) { const k = { lat: +m[1], lon: +m[2] }; if (TR(k)) return k; }
  return null; };
async function haritaKonum(link) {
  let cur = String(link || "").trim(), k = koordBul(cur), adim = 0; const iz = { link: cur, yol: [] }; IZ.push(iz);
  if (!/^https?:\/\//i.test(cur)) return k;
  while (!k && cur && adim++ < 8) {
    let r; try { r = await fetch(cur, { redirect: "manual", headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36", "Accept-Language": "tr-TR,tr;q=0.9", Cookie: "CONSENT=YES+cb; SOCS=CAI" } }); } catch (e) { return null; }
    const loc = intentAc(r.headers.get("location") || ""); iz.yol.push(r.status + " " + (loc || "").slice(0, 400));
    if (r.status >= 300 && r.status < 400 && loc) { cur = new URL(loc, cur).href; k = koordBul(cur); if (!k && /consent\./.test(cur)) { const c = new URL(cur).searchParams.get("continue"); k = koordBul(c); } continue; }
    if (r.ok) { k = await yerKonum(cur); if (!k) { const t = (await r.text()).slice(0, 2000000); k = koordBul(t) || sayfaCift(t); } }
    break;
  }
  if (k && !k.yer) { const y = yerYazi(cur); if (y) k.yer = y; }
  return k && TR(k) ? Object.assign({ lat: Math.round(k.lat * 1e6) / 1e6, lon: Math.round(k.lon * 1e6) / 1e6 }, k.yer ? { yer: k.yer } : {}, k.yaklasik ? { yaklasik: true } : {}) : null;
}

/* fabrika-konum: .github/yonetim-istek.txt 2. satırdaki Google Maps linkini çözüp ayarlar/fabrika'ya yazar (firmanın kendi açık adresi; log'a yazılır) */
if (islem === "fabrika-konum") {
  const link = (fs.readFileSync(".github/yonetim-istek.txt", "utf8").split(/\r?\n/)[1] || "").trim(), k = await haritaKonum(link);
  if (!link) { hata++; log("❌ yonetim-istek.txt 2. satırda link yok"); }
  else if (!k) { hata++; log("❌ Linkten konum çıkarılamadı"); }
  else {
    await admin.database().ref("ayarlar/fabrika").set({ lat: k.lat, lon: k.lon, url: link.slice(0, 500), z: admin.database.ServerValue.TIMESTAMP });
    await admin.database().ref("denetim").push({ tur: "claude", baslik: "Fabrika konumu girildi (sevkiyat rotası)", detay: k.lat + ", " + k.lon, yol: "ayarlar/fabrika", id: "", kim: "🤖 Claude (sahibin talimatı)", uid: "claude", zaman: admin.database.ServerValue.TIMESTAMP }).catch(() => { });
    log(`✅ Fabrika konumu kaydedildi: ${k.lat}, ${k.lon}`); }
}

/* adres-konum (v138): kayıtlı sevk adreslerinin harita linklerini (çoğu kısa link) bir kere koordinata çevirir → sevkAdresleri/{id}/konum {lat,lon,u}.
   u = çözülen link; link sonradan değişirse uygulama eski konumu kullanmaz. Adres metnine/adına DOKUNULMAZ. Log'a yalnız sayılar. */
if (islem === "adres-konum" || islem === "teshis") { /* teşhis her sabah çalışır → konumu eksik/yaklaşık adresler her gece kendiliğinden tamamlanır */
  const D = admin.database(), A = (await D.ref("sevkAdresleri").once("value")).val() || {}, up = {};
  let n = 0, bul = 0, yok = 0, yak = 0;
  for (const [id, a] of Object.entries(A)) {
    const u = a && a.haritaUrl; if (!u) continue;
    const simdi = Date.now();
    if (a.konum && a.konum.u === u && isFinite(+a.konum.lat) && TR(a.konum) && (!a.konum.yaklasik || (a.konum.dz && simdi - a.konum.dz < 864e5))) continue;
    if (!a.konum && a.konumDeneme && a.konumDeneme.u === u && simdi - a.konumDeneme.z < 864e5) continue;
    if (a.konum && !TR(a.konum)) up["sevkAdresleri/" + id + "/konum"] = null; /* v138 düzeltme: Türkiye dışı (yanlış) konumu sil */
    n++; const k = await haritaKonum(u);
    if (k) { bul++; up["sevkAdresleri/" + id + "/konum"] = Object.assign({ lat: k.lat, lon: k.lon, u }, k.yer ? { yer: k.yer } : {}, k.yaklasik ? { yaklasik: true, dz: simdi } : {}); up["sevkAdresleri/" + id + "/konumDeneme"] = null; if (k.yaklasik) yak++; } else { yok++; up["sevkAdresleri/" + id + "/konumDeneme"] = { u, z: simdi }; }
    await new Promise(r => setTimeout(r, 400));
  }
  if (Object.keys(up).length) await D.ref().update(up);
  log(`✅ Adres konumları: ${n} link denendi • ${bul} konum bulundu (${yak} yaklaşık) • ${yok} bulunamadı`);
  if (n) { fs.mkdirSync("teshis", { recursive: true }); fs.writeFileSync("teshis/adres-konum.json", JSON.stringify(IZ.filter(x => x.yol.length), null, 1)); }
}

/* cari-aktar (v138): ÖZEL depo mag-yonetim/aktar/cariler.json (Mikro: hareketli cariler + adres fihristi + risk) → cariler/ ve cariBakiye/ (tamamı yenilenir).
   Log'a yalnız sayılar yazılır. */
/* mikro-maliyet (v165): SAHİBİN ONAYIYLA («1 ve 2'yi yap») ADET & MALİYET hammadde fiyatları = Mikro alış faturaları son 3 ay ağırlıklı ort. (KDV hariç; mikroOzet/ham)
   + gider kaynağı «son 3 tam ayın ortalaması». Eski değerler denetim kaydına yazılır (geri alınabilir). */
if (islem === "mikro-maliyet") {
  if (!env("SA")) { log("❌ Firebase anahtarı yok"); process.exit(1); }
  const D = admin.database(), M = (await D.ref("mikroOzet/ham").once("value")).val() || {}, H = (await D.ref("maliyet/hammadde").once("value")).val() || {};
  const ES = [["LLDPE", m => /LLDPE/.test(m)], ["HDPE", m => /HDPE/.test(m) && !/LLDPE/.test(m)], ["LDPE", m => /AYPE|LDPE/.test(m) && !/LLDPE|HDPE/.test(m)], ["KALS", m => /KALS/.test(m)]];
  const deg = [];
  for (const [id, h] of Object.entries(H)) {
    const ad = String(h.ad || "").toLocaleUpperCase("tr-TR"), e = ES.find(x => ad.includes(x[0]) && (x[0] !== "LDPE" || !/LLDPE|HDPE/.test(ad)) && (x[0] !== "HDPE" || !/LLDPE/.test(ad)));
    if (!e) continue; const k = Object.keys(M).find(m => e[1](m.toLocaleUpperCase("tr-TR"))); if (!k) continue;
    const m = M[k], u = m.USD || m.TL, pb = m.USD ? "USD" : "TRY"; if (!u || !(u.fiyat > 0)) continue;
    deg.push(`${h.ad}: ${h.fiyat} ${h.pb}${h.kdvDahil ? " (KDV dahil)" : ""} → ${u.fiyat} ${pb} (KDV hariç, Mikro ${k})`);
    await D.ref("maliyet/hammadde/" + id).update({ fiyat: u.fiyat, pb, kdvDahil: false, mikro: { kaynak: k, kg: u.kg || 0, son: u.son || "", eski: { fiyat: h.fiyat, pb: h.pb, kdvDahil: !!h.kdvDahil } }, z: admin.database.ServerValue.TIMESTAMP });
  }
  await D.ref("maliyet/ayar/giderKaynak").set("ort3");
  await D.ref("denetim").push({ tur: "claude", baslik: "Maliyet: hammadde fiyatları Mikro alışlarına göre güncellendi", detay: deg.join(" · ").slice(0, 900) + " · gider kaynağı: son 3 tam ayın ortalaması", yol: "maliyet", id: "", kim: "🤖 Claude (sahibin onayıyla)", uid: "claude", zaman: admin.database.ServerValue.TIMESTAMP }).catch(() => { });
  log(`✅ Hammadde: ${deg.length} fiyat güncellendi • gider kaynağı = son 3 ay`); deg.forEach(x => log("   " + x));
}

if (islem === "cari-aktar") {
  const T = env("YONETIM_TOKEN"); if (!T || !env("SA")) { log("❌ YONETIM_TOKEN ya da Firebase anahtarı yok"); process.exit(1); }
  const r = await fetch("https://api.github.com/repos/xfranerx53/mag-yonetim/contents/aktar/cariler.json", { headers: { Authorization: "Bearer " + T, Accept: "application/vnd.github.raw", "User-Agent": "mag-yonetim" } });
  if (!r.ok) { log("❌ Aktarım dosyası okunamadı:", r.status); process.exit(1); }
  const J = await r.json(), D = admin.database(), C = J.cariler || {}, B = J.bakiye || {};
  if (Object.keys(C).length < 20) { log("❌ Cari listesi beklenenden kısa, aktarılmadı"); process.exit(1); }
  await D.ref("cariler").set(C); await D.ref("cariBakiye").set(B);
  /* v159: Mikro muhasebe özeti (satış/tahsilat/çek/yaşlandırma/sipariş/gider/demirbaş) → mikroOzet; mizandan aylık giderler → maliyet/gider/{ay} (elle girilmiş ay EZİLMEZ, yalnız «mikro» alt alanı yazılır) */
  const r2 = await fetch("https://api.github.com/repos/xfranerx53/mag-yonetim/contents/aktar/mikro-ozet.json", { headers: { Authorization: "Bearer " + T, Accept: "application/vnd.github.raw", "User-Agent": "mag-yonetim" } });
  if (r2.ok) {
    const O = await r2.json(); await D.ref("mikroOzet").set(Object.assign({}, O, { z: admin.database.ServerValue.TIMESTAMP }));
    let gy = 0;
    for (const [ay, k] of Object.entries(O.gider || {})) {
      if (!/^\d{4}-\d\d$/.test(ay)) continue;
      const kg = Math.round(((O.satisAy || {})[ay] || {}).kg || 0), ref = D.ref("maliyet/gider/" + ay), v = (await ref.once("value")).val();
      const mk = { k, kgMikro: kg, kaynak: "Mikro mizanı (borç) + Mikro satış kg'ı", z: admin.database.ServerValue.TIMESTAMP };
      if (!v) { await ref.set({ k, kgMikro: kg, mikro: mk, z: admin.database.ServerValue.TIMESTAMP }); gy++; } else await ref.child("mikro").set(mk);
    }
    log(`✅ Mikro özeti aktarıldı • ${Object.keys(O.gider || {}).length} ay gider (${gy} yeni ay)`);
  } else log("ℹ️ mikro-ozet.json yok:", r2.status);
  await D.ref("ayarlar/cariAktar").set({ z: admin.database.ServerValue.TIMESTAMP, n: Object.keys(C).length, kaynak: String(J.kaynak || "").slice(0, 200) });
  await D.ref("denetim").push({ tur: "claude", baslik: "Mikro cari listesi aktarıldı", detay: Object.keys(C).length + " cari, " + Object.keys(B).length + " bakiye", yol: "cariler", id: "", kim: "🤖 Claude (Mikro aktarımı)", uid: "claude", zaman: admin.database.ServerValue.TIMESTAMP }).catch(() => { });
  log(`✅ Cari aktarımı: ${Object.keys(C).length} cari • ${Object.keys(B).length} bakiye`);
}

/* etiket-aktar (v190): ÖZEL depo mag-yonetim/aktar/etiketler.json (masaüstü «etiketler» klasöründeki GoLabel .ezpx dosyalarından çözülen etiketler) → etiketSablon/{müşteri}/{ürün|ebat}.
   Aynı yolda kayıt VARSA dokunulmaz (kullanıcının kaydı ezilmez). Herkese açık kayda YALNIZ sayılar yazılır. */
if (islem === "etiket-aktar") {
  const T = env("YONETIM_TOKEN"); if (!T || !env("SA")) { log("❌ YONETIM_TOKEN ya da Firebase anahtarı yok"); process.exit(1); }
  const r = await fetch("https://api.github.com/repos/xfranerx53/mag-yonetim/contents/aktar/etiketler.json", { headers: { Authorization: "Bearer " + T, Accept: "application/vnd.github.raw", "User-Agent": "mag-yonetim" } });
  if (!r.ok) { log("❌ Aktarım dosyası okunamadı:", r.status); process.exit(1); }
  const J = await r.json(), D = admin.database(), L = Array.isArray(J.kayit) ? J.kayit : [];
  const trn = x => String(x == null ? "" : x).toLocaleLowerCase("tr-TR").replace(/ı/g, "i").replace(/ş/g, "s").replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ö/g, "o").replace(/ü/g, "u").normalize("NFD").replace(/[̀-ͯ]/g, "");
  const slug = v => trn(v).replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 60) || "x";
  let yeni = 0, var_ = 0, hatali = 0, tasindi = 0, guncel = 0, gizli = 0;
  const IMP = "GoLabel arşivi (Claude)";
  /* v192: kaydın tasarımı (tip: buyuk|kucuk, mag: 1 logolu / 0 logosuz). «Baskılı büyük» = eski düz anahtar; diğerleri anahtara _b0/_k1/_k0 eklenir (istemci `kaydet` ile aynı kural) */
  const gzk = (o, tip, mg) => { const k = (trn(o.urun) + "|" + trn(o.ebat) + "|" + (+o.kg || 0) + "|" + trn(o.isAdi)).replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "x"; return tip === "buyuk" && mg === 1 ? k.slice(0, 150) : k.slice(0, 146) + "_" + (tip === "kucuk" ? "k" : "b") + mg; };
  for (const o of L) {
    if (!o || !o.musteri || !(o.urun || o.ebat)) { hatali++; continue; }
    const tip = o.tip === "kucuk" ? "kucuk" : "buyuk", mg = o.mag === 0 ? 0 : (o.mag === 1 ? 1 : (tip === "kucuk" ? 0 : 1));
    const baz = "etiketSablon/" + slug(o.musteri) + "/" + slug(String(o.urun || "") + "|" + String(o.ebat || ""));
    const yol = baz + (tip === "buyuk" && mg === 1 ? "" : "__" + (tip === "kucuk" ? "k" : "b") + mg);
    const kayit = { musteri: String(o.musteri).slice(0, 100), isAdi: String(o.isAdi || "").slice(0, 60), urun: String(o.urun || "").slice(0, 60), ebat: String(o.ebat || "").slice(0, 40), kg: +o.kg || 0, tip, mag: mg, qr: o.qr === 1 ? 1 : 0, rot: o.rot === 1 ? 1 : 0, ekleyen: IMP, ekleyenUid: "claude", zaman: admin.database.ServerValue.TIMESTAMP };
    const hid = async () => (await D.ref("etiketGizli/" + gzk(o, tip, mg)).once("value")).exists() || (await D.ref("etiketGizli/" + gzk(o, "buyuk", 1)).once("value")).exists();
    const sn = await D.ref(yol).once("value");
    if (sn.exists()) {
      const e = sn.val() || {};
      if (!e.tip && e.ekleyen === IMP) { await D.ref(yol).update({ tip, mag: mg, qr: kayit.qr, rot: kayit.rot }); guncel++ } else var_++;
      continue;
    }
    if (await hid()) { gizli++; continue; }
    /* tasarımı «Baskılı büyük» olmayan, eskiden düz anahtarla yazılmış içe aktarım kaydı → yeni anahtara taşı (kullanıcının kendi kaydına dokunulmaz) */
    if (yol !== baz) {
      const eb = await D.ref(baz).once("value");
      if (eb.exists() && (eb.val() || {}).ekleyen === IMP && !(eb.val() || {}).tip) {
        const old = eb.val(); await D.ref(yol).set({ ...kayit, zaman: old.zaman || kayit.zaman }); await D.ref(baz).remove(); tasindi++; continue;
      }
    }
    await D.ref(yol).set(kayit); yeni++;
  }
  await D.ref("denetim").push({ tur: "claude", baslik: "GoLabel etiketleri aktarıldı", detay: yeni + " yeni, " + guncel + " tasarımı işlendi, " + tasindi + " yeni bölüme taşındı, " + var_ + " zaten kayıtlı, " + gizli + " silinmiş olduğundan atlandı, " + hatali + " hatalı", yol: "etiketSablon", id: "", kim: "🤖 Claude (masaüstü etiketler klasörü)", uid: "claude", zaman: admin.database.ServerValue.TIMESTAMP }).catch(() => { });
  log(`✅ Etiket aktarımı: ${yeni} yeni • ${guncel} tasarımı işlendi • ${tasindi} yeni bölüme taşındı • ${var_} zaten kayıtlı • ${gizli} silinmiş (atlandı) • ${hatali} hatalı (toplam ${L.length})`);
}

/* etiket-yon (v194): «Baskısız küçük etiket» kayıtlarının TAMAMI yatay yazım (rot=1) + ortak ayara küçük etiket yönü (ayarlar/etiket/krot=1). Log'a yalnız sayılar. */
if (islem === "etiket-yon") {
  const D = admin.database(), sn = await D.ref("etiketSablon").once("value"), up = {};
  let n = 0, zaten = 0;
  Object.entries(sn.val() || {}).forEach(([m, v]) => Object.entries(v || {}).forEach(([k, o]) => { if (o && o.tip === "kucuk" && o.mag === 0) { if (o.rot === 1) zaten++; else { up["etiketSablon/" + m + "/" + k + "/rot"] = 1; n++ } } }));
  if (n) await D.ref().update(up);
  await D.ref("ayarlar/etiket").update({ krot: 1 });
  await D.ref("denetim").push({ tur: "claude", baslik: "Baskısız küçük etiketler yatay yapıldı", detay: n + " kayıt yatay yapıldı, " + zaten + " zaten yataydı; küçük etiket ortak yönü: Yatay", yol: "etiketSablon", id: "", kim: "🤖 Claude", uid: "claude", zaman: admin.database.ServerValue.TIMESTAMP }).catch(() => { });
  log(`✅ Baskısız küçük etiketler: ${n} kayıt yatay yapıldı • ${zaten} zaten yataydı • ortak ayarda küçük etiket yönü = Yatay`);
}

/* oneri-aktar (v139): ÖZEL depo mag-yonetim/aktar/wp-adresler.json (WhatsApp «Mag Adresler» grubu: ad + harita linki) → adresOneri/{id}.
   Kayıtlı adreslerde aynı link varsa atlanır. Linkten konum çıkarılabiliyorsa (Türkiye içi) eklenir. Adres defterine KAYDETMEZ:
   kullanıcı Adres tamamlama › «WhatsApp'tan» sekmesinde tek tek onaylar. Log'a yalnız sayılar. */
if (islem === "oneri-aktar") {
  const T = env("YONETIM_TOKEN"); if (!T || !env("SA")) { log("❌ YONETIM_TOKEN ya da Firebase anahtarı yok"); process.exit(1); }
  const r = await fetch("https://api.github.com/repos/xfranerx53/mag-yonetim/contents/aktar/wp-adresler.json", { headers: { Authorization: "Bearer " + T, Accept: "application/vnd.github.raw", "User-Agent": "mag-yonetim" } });
  if (!r.ok) { log("❌ Aktarım dosyası okunamadı:", r.status); process.exit(1); }
  const J = await r.json(), D = admin.database(), A = (await D.ref("sevkAdresleri").once("value")).val() || {}, var_ = {}, O = {};
  Object.values(A).forEach(a => { if (a && a.haritaUrl) var_[String(a.haritaUrl).trim()] = 1; });
  let n = 0, kon = 0, atla = 0;
  for (const o of (J.oneri || [])) {
    if (!o || !o.link) continue; if (var_[o.link]) { atla++; continue; }
    const k = await haritaKonum(o.link); if (k) kon++;
    const id = D.ref("adresOneri").push().key;
    O[id] = { ad: String(o.ad || "").slice(0, 100), link: String(o.link).slice(0, 500), z: String(o.z || "").slice(0, 10), kim: String(o.kim || "").slice(0, 30), kaynak: "WhatsApp " + (o.kay === "Sevkiyat" ? "Sevkiyat" : "Adresler") + " grubu" };
    if (k) O[id].konum = { lat: k.lat, lon: k.lon, u: O[id].link };
    n++; if (!k) await new Promise(r => setTimeout(r, 300));
  }
  await D.ref("adresOneri").set(O);
  await D.ref("denetim").push({ tur: "claude", baslik: "WhatsApp adres önerileri aktarıldı", detay: n + " öneri (" + kon + " konumlu), " + atla + " zaten kayıtlı", yol: "adresOneri", id: "", kim: "🤖 Claude (sahibin gönderdiği sohbet)", uid: "claude", zaman: admin.database.ServerValue.TIMESTAMP }).catch(() => { });
  log(`✅ Öneriler: ${n} aktarıldı • ${kon} konumlu • ${atla} zaten kayıtlı`);
}

/* oneri-kaydet (v141): SAHİBİN TALİMATIYLA («WhatsApp'tan tamamını ekle») adresOneri/ → sevkAdresleri/.
   Aynı (çekirdek) ada sahip öneriler tek adres olur (konumlu ve en yeni seçilir); adres defterinde aynı çekirdek ad varsa EKLENMEZ («zaten kayıtlı»).
   Adsız öneriler öneri olarak kalır. Mikro carisinin çekirdek adı birebir aynıysa cariKod bağlanır. Rapor ÖZEL depoya (teshis/oneri-kaydet.json). */
if (islem === "oneri-kaydet") {
  const D = admin.database(), A = (await D.ref("sevkAdresleri").once("value")).val() || {}, O = (await D.ref("adresOneri").once("value")).val() || {}, C = (await D.ref("cariler").once("value")).val() || {};
  const trn = x => String(x == null ? "" : x).toLocaleLowerCase("tr-TR").replace(/ı/g, "i").replace(/ş/g, "s").replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ö/g, "o").replace(/ü/g, "u").normalize("NFD").replace(/[̀-ͯ]/g, "");
  const nrm = x => trn(x).replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  const GN = /\b(ltd|sti|a s|as|tic|san|ve|ins|paz|sanayi|ticaret|limited|sirketi|anonim|ith|ihr|dis|mam|gida|ambalaj|plastik|unlu|mamulleri|insaat|pazarlama|tekstil|ekmek|firin|kuruyemis|matbaacilik|konumu|konum|adresi|adres)\b/g;
  const cek = x => nrm(x).replace(GN, " ").replace(/\b\d+\b/g, " ").replace(/\s+/g, " ").trim();
  const kayitli = {}; Object.values(A).forEach(a => { const k = cek(a && a.ad); if (k && !kayitli[k]) kayitli[k] = a.ad; });
  const cariK = {}; Object.values(C).forEach(c => { if (c && c.tur === "m") { const k = cek(c.ad); if (k && !cariK[k]) cariK[k] = c.kod; } });
  const grup = {}, R = { eklendi: [], zatenKayitli: [], tekrar: [], adsiz: 0 };
  for (const [id, o] of Object.entries(O)) { if (!o || !String(o.ad || "").trim()) { R.adsiz++; continue; } const k = cek(o.ad) || nrm(o.ad); (grup[k] = grup[k] || []).push([id, o]); }
  const up = {}, ts = admin.database.ServerValue.TIMESTAMP;
  for (const [k, L] of Object.entries(grup)) {
    L.sort((x, y) => (!!y[1].konum - !!x[1].konum) || String(y[1].z || "").localeCompare(String(x[1].z || "")));
    if (kayitli[k]) { R.zatenKayitli.push(L[0][1].ad + " → " + kayitli[k]); L.forEach(([id]) => up["adresOneri/" + id] = null); continue; }
    const [, o] = L[0], nid = D.ref("sevkAdresleri").push().key;
    const x = { ad: String(o.ad).trim().slice(0, 100), haritaUrl: String(o.link).slice(0, 500), sehir: "", tel: "", adres: "", yetkili: "", tel2: "",
      not: (o.kaynak || "WhatsApp") + "ndan" + (o.z ? " (" + o.z.split("-").reverse().join(".") + ")" : ""), ekleyen: "🤖 Claude (sahibin talimatı, WhatsApp yedeği)", ekleyenUid: "claude", eklenmeTarihi: ts };
    if (o.konum && isFinite(+o.konum.lat)) x.konum = { lat: +o.konum.lat, lon: +o.konum.lon, u: x.haritaUrl };
    if (cariK[k]) x.cariKod = cariK[k];
    up["sevkAdresleri/" + nid] = x; L.forEach(([id]) => up["adresOneri/" + id] = null); kayitli[k] = x.ad;
    R.eklendi.push({ ad: x.ad, konum: !!x.konum, cari: !!x.cariKod, kaynak: o.kaynak || "" }); if (L.length > 1) R.tekrar.push(x.ad + " (" + L.length + " link)");
  }
  if (Object.keys(up).length) await D.ref().update(up);
  await D.ref("denetim").push({ tur: "claude", baslik: "WhatsApp adresleri adres defterine eklendi", detay: R.eklendi.length + " adres (" + R.eklendi.filter(x => x.konum).length + " konumlu), " + R.zatenKayitli.length + " zaten kayıtlı", yol: "sevkAdresleri", id: "", kim: "🤖 Claude (sahibin talimatı)", uid: "claude", zaman: ts }).catch(() => { });
  fs.mkdirSync("teshis", { recursive: true }); fs.writeFileSync("teshis/oneri-kaydet.json", JSON.stringify(R, null, 1));
  log(`✅ Eklendi: ${R.eklendi.length} adres (${R.eklendi.filter(x => x.konum).length} konumlu, ${R.eklendi.filter(x => x.cari).length} Mikro'ya bağlı) • zaten kayıtlı ${R.zatenKayitli.length} • adsız öneri ${R.adsiz}`);
}

/* link-coz (v143, teşhis): yonetim-istek.txt 2.+ satırlardaki harita linklerinin yönlendirme zinciri, !3d/@ koordinatı ve 1s0x (S2) koordinatı → ÖZEL depo teshis/link-coz.json */
if (islem === "link-coz") {
  const L = fs.readFileSync(".github/yonetim-istek.txt", "utf8").split(/\r?\n/).slice(1).map(x => x.trim()).filter(Boolean), out = [];
  for (const l of L) { let cur = l; const o = { link: l, yol: [] };
    for (let i = 0; i < 8; i++) { const r = await fetch(cur, { redirect: "manual", headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36", "Accept-Language": "tr-TR,tr;q=0.9" } });
      const loc = r.headers.get("location"); o.yol.push(r.status + " " + (loc || "")); if (r.status >= 300 && r.status < 400 && loc) { cur = new URL(loc, cur).href; continue; } break; }
    const t = decodeURIComponent(o.yol.join(" ")); o.koord = koordBul(t); o.ftid = ftidKonum(t); o.sonuc = await haritaKonum(l); out.push(o); }
  /* worker /konum uçtan uca: ajan hesabıyla jeton → POST /konum */
  try { const D = admin.database(), U = (await D.ref("kullanicilar").once("value")).val() || {}, aj = Object.keys(U).find(k => U[k] && U[k].kullanici === "magajan");
    const ct = await admin.auth().createCustomToken(aj), x = await (await fetch("https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=AIzaSyA_ZyOtWAvaYQvU8KaJnAJZK1s4Qd80FtU", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: ct, returnSecureToken: true }) })).json();
    const wu = String((await D.ref("ayarlar/push/url").once("value")).val() || "").replace(/\/+$/, ""), r = await fetch(wu + "/konum", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + x.idToken }, body: JSON.stringify({ u: L, iz: 1 }) });
    out.push({ worker: r.status, cevap: await r.text() }); } catch (e) { out.push({ worker: "hata " + e.message }); }
  fs.mkdirSync("teshis", { recursive: true }); fs.writeFileSync("teshis/link-coz.json", JSON.stringify(out, null, 1)); log("✅ link-coz: " + out.length + " link");
}

process.exit(hata ? 1 : 0);
