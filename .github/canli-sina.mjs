// CANLI SİNAMA (v199) — gerçek siteye test hesaplarıyla girer, teslim akışlarını gerçek arayüz + gerçek kurallarla dener, SONRA KENDİ KAYITLARINI SİLER.
// DİKKAT: Depo herkese açık → log'a yalnız sınama adları ve ✅/❌ yazılır; müşteri/kişi bilgisi ASLA yazdırılmaz. Ekran görüntüsü/yükleme yapılmaz.
// Gerçek çalışanlara bildirim gitmesin diye: bildirim/ yazmaları ve bildirim sunucusu (workers.dev) çağrıları sayfada ENGELLENİR.
// Kullanım: node canli-sina.mjs [sina|temizle]   (sina her zaman sonunda temizler)
import admin from "firebase-admin";
import { chromium } from "playwright";

const env = k => (process.env[k] || "").trim();
const MOD = process.argv[2] || "sina";
const SITE = env("SITE") || "https://sevkiyat-fc22b.web.app/";
const DB_URL = env("DB_URL") || "https://sevkiyat-fc22b-default-rtdb.firebaseio.com";
const ISARET = "ZZ SINAMA";                  // tüm test kayıtlarının müşteri adı bununla başlar
const UID = { adm: "zz-sina-adm", dep: "zz-sina-dep", eks: "zz-sina-eks", sof: "zz-sina-sof" };
const TUM_UID = Object.values(UID);
const RUN = Date.now().toString(36);
const log = (...a) => console.log(...a);
let bad = 0, say = 0;
const ok = (t, c, ek) => { say++; if (!c) bad++; log((c ? "✅ " : "❌ ") + t + (c || !ek ? "" : " → " + ek)); };

const sa = JSON.parse(env("SA"));
admin.initializeApp({ credential: admin.credential.cert(sa), databaseURL: DB_URL });
const D = admin.database();
const get = async p => (await D.ref(p).once("value")).val();
const bekle = ms => new Promise(r => setTimeout(r, ms));
async function poll(f, sn = 12) { for (let i = 0; i < sn * 2; i++) { try { const v = await f(); if (v) return v; } catch (e) { } await bekle(500); } return null; }

/* ------------------------------ TEMİZLİK ------------------------------ */
async function temizle() {
  let n = { is: 0, urun: 0, dosya: 0, diger: 0, kul: 0 };
  const zz = m => typeof m === "string" && m.startsWith(ISARET);
  const sil = async (yol, say) => { await D.ref(yol).remove(); n[say]++; };
  // son kayıtları tara (test kayıtları en yenidir)
  const iss = (await D.ref("isEmirleri").orderByKey().limitToLast(300).once("value")).val() || {};
  for (const [k, v] of Object.entries(iss)) if (k.startsWith("zz-") || (v && zz(v.musteri))) await sil("isEmirleri/" + k, "is"); /* v280: yarım kalan (müşterisiz) sınama kaydı da silinir */
  for (const kok of ["urunler", "dosyalar"]) {
    const v = (await D.ref(kok).orderByKey().limitToLast(400).once("value")).val() || {};
    for (const [k, r] of Object.entries(v)) if (r && zz(r.musteri)) { await sil(kok + "/" + k, kok === "urunler" ? "urun" : "dosya"); for (const f of ["dosyaFoto", "fotoTam", "fotolar"]) await D.ref(f + "/" + k).remove().catch(() => { }); }
  }
  for (const kok of ["isHareket", "islemler", "cop", "uretimOlay", "yardimSoru", "yonKarar", "yonBak", "sevkTalimat", "arizaKayit"]) {
    const v = (await D.ref(kok).orderByKey().limitToLast(500).once("value")).val() || {};
    for (const [k, r] of Object.entries(v)) {
      const s = JSON.stringify(r || {});
      // isHareket iç içedir ({işId}/{push}: {uid,kim,...}) → üst nesnede uid yok; test işlerinin anahtarı «zz-» ile başlar (v200 sabah kontrolü bulgusu)
      const ic = kok === "isHareket" && r && typeof r === "object" && (k.startsWith("zz-") || Object.values(r).some(h => h && TUM_UID.includes(h.uid)));
      if (r && (ic || TUM_UID.includes(r.uid) || TUM_UID.includes(r.u) || TUM_UID.includes(r.ku) || s.includes(ISARET))) await sil(kok + "/" + k, "diger");
    }
  }
  /* v285: sınama hesaplarının (bilerek denenen yasak işlemler) hata kayıtları gerçek hataları gölgelemesin */
  { const v = (await D.ref("hata").orderByKey().limitToLast(1000).once("value")).val() || {}, up = {}; for (const [k, r] of Object.entries(v)) if (r && TUM_UID.includes(r.u)) { up[k] = null; n.diger++; } if (Object.keys(up).length) await D.ref("hata").update(up); }
  const b = (await D.ref("bildirim").once("value")).val() || {};
  for (const [kn, ic] of Object.entries(b)) for (const [k, r] of Object.entries(ic || {})) if (r && TUM_UID.includes(r.ku)) await sil(`bildirim/${kn}/${k}`, "diger");
  { const g = (await D.ref("vardiya/gelis").orderByKey().limitToLast(5).once("value")).val() || {}; for (const gn of Object.keys(g)) for (const u of TUM_UID) if (g[gn][u]) { await D.ref(`vardiya/gelis/${gn}/${u}`).remove(); n.diger++; } } /* v286 */
  for (const u of TUM_UID) {
    for (const y of ["kullanicilar/", "oturum/", "bildirimOku/", "vardiya/", "vardiya/geldi/", "vardiya/plan/", "sevkSorumlulari/", "yoneticiListe/", "mesajKutu/", "mailImza/", "bildirim/u_"]) await D.ref(y + u).remove().catch(() => { });
    await admin.auth().deleteUser(u).then(() => n.kul++, () => { });
  }
  log(`🧹 Temizlik: iş emri ${n.is}, hazır ürün ${n.urun}, dosya ${n.dosya}, diğer kayıt ${n.diger}, test hesabı ${n.kul}`);
  return n;
}

if (MOD === "temizle") { await temizle(); process.exit(0); }

/* ------------------------------ HAZIRLIK ------------------------------ */
const KUL = {
  adm: { ad: "SINAMA (Claude) Yönetici", kullanici: "zzsinaadm", onay: true, rol: "Depo Görevlisi", yonetici: true },
  dep: { ad: "SINAMA (Claude) Depo", kullanici: "zzsinadep", onay: true, rol: "Depo Görevlisi", yonetici: false },
  eks: { ad: "SINAMA (Claude) Ekstruder", kullanici: "zzsinaeks", onay: true, rol: "Ekstruder Operatörü", yonetici: false },
  sof: { ad: "SINAMA (Claude) Şoför", kullanici: "zzsinasof", onay: true, rol: "Sevkiyat Sorumlusu", yonetici: false },
};
const IS = (no, asama, extra = {}) => ({
  no, musteri: `${ISARET} ${RUN}`, asama, baskiVar: false, isAdi: "SINAMA", urunAdi: "SINAMA", stok: "SINAMA", formul: "SINAMA", fx: "X-PEŞİN",
  renk: "", notB: "", notU: "", spNo: "", spTarih: "2026-12-17", ekleyen: KUL.adm.ad, ekleyenUid: UID.adm, eklenmeTarihi: Date.now(),
  siparis: [{ en: "10", boy: "10", mikron: "1", korona: "BOMSUZ", kg: 100, urunAdi: "SINAMA" }],
  log: { etiket: { kim: "x", zaman: Date.now() - 3600e3 } }, ...extra,
});
const J = { j1: "zz-j1-" + RUN, j2: "zz-j2-" + RUN, j3: "zz-j3-" + RUN, j4: "zz-j4-" + RUN, j5: "zz-j5-" + RUN, j6: "zz-j6-" + RUN, j7: "zz-j7-" + RUN };
const NO = { j1: "ZZ-1" + RUN, j2: "ZZ-2" + RUN, j3: "ZZ-3" + RUN, j4: "ZZ-4" + RUN, j5: "ZZ-5" + RUN, j6: "ZZ-6" + RUN, j7: "ZZ-7" + RUN };

let tarayici;
try {
  await temizle();                      // önceki yarım kalmış sınama varsa
  for (const [r, u] of Object.entries(UID)) await D.ref("kullanicilar/" + u).set(KUL[r]);
  await D.ref("isEmirleri/" + J.j1).set(IS(NO.j1, "depo"));
  await D.ref("isEmirleri/" + J.j2).set(IS(NO.j2, "depo"));
  await D.ref("isEmirleri/" + J.j6).set(IS(NO.j6, "depo"));
  await D.ref("isEmirleri/" + J.j3).set(IS(NO.j3, "ekstruder"));
  await D.ref("isEmirleri/" + J.j4).set(IS(NO.j4, "ekstruder"));
  await D.ref("isEmirleri/" + J.j5).set(IS(NO.j5, "bitti", { bekleAktar: true, log: { depo: { kalem: [{ kg: 100, paket: 5 }], kg: 100, paket: 5, kim: "x", zaman: Date.now() - 86400e3 * 4 } } }));
  log(`🧪 Hazırlık tamam: ${TUM_UID.length} test hesabı, 6 test işi (sürüm denetimi aşağıda)`);

  tarayici = await chromium.launch({ args: ["--no-sandbox"] });

  async function giris(rol, mobil = true) {
    const ctx = await tarayici.newContext({ viewport: mobil ? { width: 390, height: 844 } : { width: 1200, height: 900 }, serviceWorkers: "block" });
    const pg = await ctx.newPage();
    pg.hatalar = []; pg.on("pageerror", e => pg.hatalar.push(String(e.message).slice(0, 120)));
    pg.wsBayt = 0; pg.on("websocket", ws => ws.on("framereceived", f => { pg.wsBayt += Buffer.byteLength(f.payload || ""); }));
    pg.on("dialog", d => d.accept().catch(() => { }));
    await pg.addInitScript(() => { new MutationObserver(() => { const b = !window.__sorEl && document.querySelector("#dSor[open] [data-sor=evet]"); if (b) b.click(); const t = document.querySelector("#dTeslimOku[open]"); if (t) t.close(); /* v297: gerçek vardiya notu sınamayı durdurmasın; okundu yazılmaz */ }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["open"] }); }); // v249: resimli soru (sor.js)
    await pg.route(/workers\.dev|bildirim\.magambalaj\.com/, r => /\/(yardim|konum|vapid)$/.test(new URL(r.request().url()).pathname) ? r.continue() : r.abort()); // push sunucusu çağrılmaz (yardım/konum serbest)
    await pg.goto(SITE, { waitUntil: "domcontentloaded" });
    await pg.waitForFunction(() => window.firebase && firebase.apps && firebase.apps.length, null, { timeout: 30000 });
    // izin reddi alan okumaları yol adıyla topla (yalnız teşhis; davranışı değiştirmez)
    await pg.evaluate(() => { window.__izin = []; const Q = firebase.database.Query.prototype, on = Q.on, once = Q.once, yol = q => { try { return decodeURIComponent(String(q.ref).replace(/^https?:\/\/[^/]+/, "")); } catch (e) { return "?"; } };
      Q.on = function (ev, cb, c, x) { const y = yol(this); const c2 = e => { window.__izin.push("on " + y); if (typeof c === "function") return c.call(x, e); }; return typeof c === "function" ? on.call(this, ev, cb, c2, x) : on.call(this, ev, cb, c2, c); };
      Q.once = function () { const y = yol(this); const p = once.apply(this, arguments); p.catch(() => window.__izin.push("once " + y)); return p; }; });
    const tok = await admin.auth().createCustomToken(UID[rol]);
    await pg.evaluate(t => firebase.auth().signInWithCustomToken(t), tok);
    await pg.waitForFunction(() => window.rec !== undefined ? true : !!document.querySelector("#vApp:not(.hide), #vMenu:not(.hide)"), null, { timeout: 30000 });
    // bildirim yazmalarını sayfada sustur
    await pg.evaluate(() => { const R = firebase.database.Reference.prototype, s = R.set; R.set = function () { if (String(this).indexOf("/bildirim/") > -1) return Promise.resolve(); return s.apply(this, arguments); }; });
    return pg;
  }
  const isHazir = async (pg, no) => {
    await pg.evaluate(() => { try { if (window.modSec) modSec("uretim"); } catch (e) { } });
    return pg.waitForFunction(n => window.isE && isE.some(e => e.no === n), no, { timeout: 25000 }).then(() => true, () => false);
  };
  const E = (pg, no, ifade) => pg.evaluate(([n, f]) => { const e = window.isE.find(x => x.no === n); return eval(f); }, [no, ifade]);
  const dosyaBul = async () => { const v = (await D.ref("dosyalar").orderByKey().limitToLast(50).once("value")).val() || {}; return Object.entries(v).filter(([, r]) => r && r.musteri === `${ISARET} ${RUN}`); };
  const urunBul = async () => { const v = (await D.ref("urunler").orderByKey().limitToLast(50).once("value")).val() || {}; return Object.entries(v).filter(([, r]) => r && r.musteri === `${ISARET} ${RUN}`); };
  const jpg = "/tmp/sina.jpg";
  { const px = await tarayici.newPage(); const b64 = await px.evaluate(() => { const c = document.createElement("canvas"); c.width = 300; c.height = 200; const x = c.getContext("2d"); x.fillStyle = "#888"; x.fillRect(0, 0, 300, 200); x.fillStyle = "#fff"; x.font = "30px sans-serif"; x.fillText("SINAMA", 20, 110); return c.toDataURL("image/jpeg", 0.8).split(",")[1]; }); (await import("node:fs")).writeFileSync(jpg, Buffer.from(b64, "base64")); await px.close(); }

  if (MOD !== "sofor") {
  /* ===== 0) VERİ TÜKETİMİ (v201): her rol uygulamayı açınca veritabanından kaç KB indiriyor — ücretsiz 10 GB/ay kotası tahmini ===== */
  {
    const olc = {};
    for (const r of ["adm", "dep", "eks"]) { const pg = await giris(r); await bekle(25000); olc[r] = Math.round(pg.wsBayt / 1024); const iz = await pg.evaluate(() => [...new Set(window.__izin || [])]); if (iz.length) log(`   ⚠️ izin reddi (${r}): ${iz.join(" • ")}`); await pg.context().close(); }
    const ay = kb => Math.round(kb * 25 * 22 / 1048576 * 10) / 10;
    log(`📶 Açılışta indirilen veri: yönetici ${olc.adm} KB • depo ${olc.dep} KB • ekstruder ${olc.eks} KB`);
    log(`📶 Kaba aylık tahmin (25 kişi × günde 1 tam açılış × 22 gün, yönetici değerinde): ${ay(olc.adm)} GB / 10 GB — her yeniden açılış (sayfa yenileme, uygulamayı kapatıp açma) bir açılış daha sayılır`);
  }

  /* ===== A) YÖNETİCİ ===== */
  log("— A) Yönetici (ana ekran + kurallar canlıda) —");
  const A = await giris("adm");
  const surum = await A.evaluate(() => { const s = document.querySelector('script[src*="teslim.js"]'); return s ? s.getAttribute("src") : "YOK"; });
  ok("Canlı sitede teslim.js yayında (" + surum + ")", /teslim\.js\?v=\d+/.test(surum));
  ok("Yönetici işleri ekranda görüyor", await isHazir(A, NO.j1));
  /* v304: bilgisayarda PC modu (yönetici), şoförde her zaman telefon modu */
  { const P = await giris("adm", false); await P.evaluate(() => document.querySelector('[data-go="is"]').click()); const t = await poll(() => P.evaluate(() => EKR.pc() && getComputedStyle(document.getElementById("yan")).display === "flex" && document.querySelectorAll("#iList .pcR[data-iz]").length > 0));
    ok("Bilgisayarda PC modu: sol çubuk ve iş tablosu (v304)", t); await P.evaluate(() => EKR.sec("tel")); ok("Telefon moduna dönülüyor (v304)", await P.evaluate(() => !EKR.pc() && !document.querySelector(".pcT")));
    ok("PC modunda ekran hatası yok (v304)", !P.hatalar.length, P.hatalar.join(" | ")); await P.context().close(); }
  /* v303: programın kendi karekod okuyucusu canlı adresten iniyor ve okuyor mu */
  ok("Karekod okuyucusu iniyor ve okuyor (v303)", await A.evaluate(async () => { try { await QRT.zxYukle(); const q = isQrMat("ZZ-9"), n = q.getModuleCount(), m = 6, c = document.createElement("canvas"); c.width = c.height = (n + 8) * m; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.fillStyle = "#000"; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + 4) * m, (r + 4) * m, m, m); return /is=ZZ-9/.test(await QRT.zxOku(x.getImageData(0, 0, c.width, c.height))); } catch (e) { return false; } }));

  // A1 depo + elden, KISMİ (100 → 40 kg) + foto
  await A.evaluate(n => { depoAc(window.isE.find(e => e.no === n)); return 1; }, NO.j1); await bekle(500);
  await A.fill('#dpRows [data-f="kg"]', "100"); await A.fill('#dpRows [data-f="paket"]', "5"); await A.click("#dpOk");
  /* v302: BİTEN yok; kilosu yazılan iş doğrudan HAZIR ÜRÜN'e düşer, müşteri malı oradan alır */
  const aldi = async (pg, kg) => { const u = await poll(async () => (await urunBul()).find(([, r]) => r.durum === "hazir" && r.kg === kg)); if (u) await pg.evaluate(o => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); eldenUrun(o); return 1; }, { id: u[0] }); return u; };
  ok("Kilosu yazılan iş doğrudan HAZIR ÜRÜN'de (100 kg)", !!(await aldi(A, 100)));
  ok("Müşteri kendisi aldı penceresi açıldı", await A.waitForSelector("#dElden[open]", { timeout: 10000 }).then(() => true, () => false));
  await A.fill('#elRows [data-f="kg"]', "40"); await A.fill('#elRows [data-f="paket"]', "2");
  await A.selectOption("#elTur", { index: 1 }); await A.fill("#elKim", "Sinama Alici"); await A.fill("#elTel", "5550000000"); await A.fill("#elPlaka", "34 ZZ 000");
  await A.setInputFiles("#elFoto", jpg); await bekle(1200); await A.click("#elOk");
  const d1 = await poll(async () => (await dosyaBul())[0]);
  ok("Kısmi elden teslim → Dosyalar'a yazıldı (40 kg, kısmi)", !!d1 && d1[1].kg === 40 && d1[1].kismi === true, d1 ? JSON.stringify({ kg: d1[1].kg, kismi: d1[1].kismi }) : "kayıt yok");
  ok("Teslim alan bilgisi (tel/plaka) kaydedildi", !!d1 && d1[1].teslimAlanTel === "5550000000" && d1[1].teslimPlaka === "34 ZZ 000");
  const f1 = d1 && await poll(async () => await get("dosyaFoto/" + d1[0] + "/irsaliye"), 8);
  ok("İrsaliye fotoğrafı yazıldı", !!f1);
  const j1 = await get("isEmirleri/" + J.j1);
  ok("İş kapandı, aldığı parça «elden» yazıldı", !!j1 && j1.aktarildi === true && !!d1 && (j1.aktarKeys || {})[d1[0]] === "elden", JSON.stringify(j1 && j1.aktarKeys));

  // A2 kalan 60 kg
  ok("Kalan 60 kg HAZIR ÜRÜN'de duruyor", !!(await aldi(A, 60))); await A.waitForSelector("#dElden[open]", { timeout: 10000 }).catch(() => { });
  const kalan = await A.inputValue('#elRows [data-f="kg"]').catch(() => "?");
  ok("İkinci teslimde kalan 60 kg hazır geliyor", String(kalan) === "60", String(kalan));
  await A.click("#elOk");
  ok("Dosyalar'da 2 teslim kaydı, HAZIR ÜRÜN'de mal kalmadı", !!(await poll(async () => (await dosyaBul()).length === 2 && !(await urunBul()).some(([, r]) => r.isEmriId === J.j1))));

  // A3 iade
  const dk = (await dosyaBul())[0];
  await A.evaluate(o => { iadeAl(o); return 1; }, Object.assign({ id: dk[0] }, dk[1])); await bekle(500);
  await A.fill('dialog[open] [data-k="kg"]', "5"); await A.selectOption('dialog[open] [data-k="neden"]', { index: 0 }); await A.click("dialog[open] [data-ok]");
  const iade = await poll(async () => (await urunBul()).find(([, r]) => r.iade === true));
  ok("İade → hazır ürünlere yeni kayıt (5 kg)", !!iade && iade[1].kg === 5 && iade[1].durum === "hazir");
  const iadeler = await get("dosyalar/" + dk[0] + "/iadeler");
  ok("İade dosya kaydına not düştü", !!iadeler && Object.keys(iadeler).length === 1);

  // A4 iptal / iptali kaldır
  await isHazir(A, NO.j4);
  await A.evaluate(n => { tAks("iptal", window.isE.find(e => e.no === n)); return 1; }, NO.j4); await bekle(500);
  await A.selectOption('dialog[open] [data-k="neden"]', { index: 0 }); await A.click("dialog[open] [data-ok]");
  ok("İptal yazıldı", !!(await poll(async () => (await get("isEmirleri/" + J.j4 + "/iptal")))));
  await A.evaluate(n => { tAks("iptalgeri", window.isE.find(e => e.no === n)); return 1; }, NO.j4);
  ok("İptal geri alındı", !!(await poll(async () => (await get("isEmirleri/" + J.j4 + "/iptal")) === null)));

  // A5 ödeme bekleyen
  await A.evaluate(n => { tAks("odeme", window.isE.find(e => e.no === n)); return 1; }, NO.j5); await bekle(500);
  await A.fill('dialog[open] [data-k="not"]', "sinama"); await A.click("dialog[open] [data-ok]");
  ok("Ödeme bekliyor işareti yazıldı", !!(await poll(async () => { const o = await get("isEmirleri/" + J.j5 + "/odeme"); return o && o.bekle === true; })));
  await A.evaluate(n => { tAks("odemealindi", window.isE.find(e => e.no === n)); return 1; }, NO.j5);
  ok("Ödeme alındı", !!(await poll(async () => { const o = await get("isEmirleri/" + J.j5 + "/odeme"); return o && o.bekle === false; })));
  /* v281: 📋 Sizden beklenenler — teslim onayı tek dokunuş + ↩ geri al + karar kaydı; 🌅 sabah özeti sunucuda hazırlanıyor mu (metin herkese açık günlüğe YAZILMAZ) */
  { const T1 = "zz-t1-" + RUN; await D.ref("urunler/" + T1).set({ musteri: `${ISARET} ${RUN}`, urun: "SINAMA", kg: 7, paket: 1, durum: "sevk_edildi", teslimEden: KUL.sof.ad, irsaliyeTarihi: Date.now(), ekleyen: KUL.adm.ad, ekleyenUid: UID.adm, eklenmeTarihi: Date.now() });
    await A.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); BKL.ac(); return 1; });
    const bas = () => A.evaluate(k => { const b = document.querySelector('#dBek [data-bk="tes"][data-k="tes_' + k + '"]'); if (!b) return false; b.click(); return true; }, T1);
    const b1 = await poll(bas, 10), b2 = await poll(async () => (await get("urunler/" + T1)) === null && !!(await get("dosyalar/" + T1)), 10);
    ok("📋 Sizden beklenenler: teslim tek dokunuşla onaylandı", b1 === true && b2 === true, JSON.stringify([b1, b2]));
    const kr = await poll(async () => Object.values((await get("yonKarar")) || {}).some(x => x.uid === UID.adm && x.t === "tes"), 8); ok("Karar kaydı yazıldı (öteki yöneticiler görür)", kr === true, String(kr));
    const g1 = await A.evaluate(() => { const b = document.querySelector("#gaB.on [data-ga]"); if (!b) return false; b.click(); return true; }), g2 = await poll(async () => { const v = await get("urunler/" + T1); return !!v && v.durum === "sevk_edildi" && (await get("dosyalar/" + T1)) === null; }, 10);
    ok("↩ Teslim onayı geri alındı", g1 && g2 === true, JSON.stringify([g1, g2])); await D.ref("urunler/" + T1).remove();
    /* sınama tarayıcısı bildirim sunucusuna istek atmaz (kimseye bildirim gitmesin diye kapalı); özet yalnız sınama hesabına hazırlanır, istek buradan yapılır */
    let sb = { ok: false }; try { const jt = await A.evaluate(() => firebase.auth().currentUser.getIdToken()), ur = await get("ayarlar/push/url"), r = await fetch(String(ur).replace(/\/+$/, "") + "/sabah", { method: "POST", headers: { Authorization: "Bearer " + jt, "Content-Type": "application/json" }, body: "{}" }), v = await r.json(), m = String(v.m || "");
      sb = { ok: r.ok && !!v.ok, s: ["beri:", "Bugün:", "Sizden beklenen:"].every(x => m.includes(x)), satir: m.split("\n").length }; } catch (e) { sb.h = String(e.message).slice(0, 80); }
    ok("🌅 Sabah özeti sunucuda hazırlanıyor", sb.ok && sb.s, JSON.stringify(sb)); await A.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); return 1; }); }
  ok("Yönetici sayfasında JS hatası yok", A.hatalar.length === 0, A.hatalar.join(" | "));

  /* ===== B) YÖNETİCİ OLMAYAN DEPO GÖREVLİSİ ===== */
  log("— B) Yönetici olmayan depo görevlisi (kurallar!) —");
  const B = await giris("dep");
  ok("Depo görevlisi işi görüyor", await isHazir(B, NO.j2));
  await B.evaluate(n => { depoAc(window.isE.find(e => e.no === n)); return 1; }, NO.j2); await bekle(500);
  await B.fill('#dpRows [data-f="kg"]', "80"); await B.fill('#dpRows [data-f="paket"]', "4"); await B.click("#dpOk"); await aldi(B, 80);
  await B.waitForSelector("#dElden[open]", { timeout: 10000 }).catch(() => { });
  await B.fill('#elRows [data-f="kg"]', "30"); await B.fill('#elRows [data-f="paket"]', "2"); await B.selectOption("#elTur", { index: 1 });
  await B.setInputFiles("#elFoto", jpg); await bekle(1200); await B.click("#elOk");
  const u2 = await poll(async () => (await urunBul()).find(([, r]) => r.kismi === true && r.kg === 30));
  ok("Kısmi elden → Sevk edilenler'e (yönetici onayı bekler) yazıldı", !!u2);
  const irs = u2 && await poll(async () => await get("urunler/" + u2[0] + "/irsaliye"), 10);
  ok("Fotoğraf kayıttan SONRA yazıldı (kural yolu)", !!irs);
  const j2 = await get("isEmirleri/" + J.j2);
  ok("Depo görevlisi teslimi işe yazabildi (elden)", !!(await poll(async () => { const j = await get("isEmirleri/" + J.j2); return !!(j && u2 && (j.aktarKeys || {})[u2[0]] === "elden"); }, 8)), JSON.stringify(j2 && j2.aktarKeys));
  /* v224: depo girişi tek adımda sevkiyata hazır (kendiliğinden seçili) */
  await B.evaluate(n => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); depoAc(window.isE.find(e => e.no === n)); return 1; }, NO.j6); await bekle(400);
  await B.fill('#dpRows [data-f="kg"]', "95"); await B.fill('#dpRows [data-f="paket"]', "5"); await B.click("#dpOk");
  const u6 = await poll(async () => (await urunBul()).find(([, r]) => r.durum === "hazir" && r.kg === 95)), j6 = await get("isEmirleri/" + J.j6);
  ok("Kilo yazma tek adımda Sevkiyat › HAZIR ÜRÜN'e düştü", !!u6 && !!j6 && j6.asama === "bitti" && j6.aktarildi === true, JSON.stringify([!!u6, j6 && j6.asama, j6 && j6.aktarildi]));
  if (u6) { /* v302: sevk günü yazılabiliyor (depo görevlisi) + yönetici HAZIR ÜRÜN'deki kiloyu düzeltebiliyor */
    const sg = await B.evaluate(id => firebase.database().ref("urunler/" + id).update({ sevkT: "2027-01-04" }).then(() => "YAZILDI", e => "RED"), u6[0]); ok("Sevk günü yazılabiliyor (kurallar)", sg === "YAZILDI", sg);
    await A.evaluate(o => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); mod = "sevk"; return kgDuz(o).then(() => 1, e => String(e)); }, Object.assign({ id: u6[0] }, u6[1])); await bekle(500);
    const es = await A.inputValue('#dpRows [data-f="kg"]').catch(() => "?"); await A.fill('#dpRows [data-f="kg"]', "96"); await A.click("#dpOk");
    ok("HAZIR ÜRÜN'deki kilo düzeltildi (95 → 96)", es === "95" && !!(await poll(async () => { const L = (await urunBul()).filter(([, r]) => r.isEmriId === J.j6); return L.length === 1 && L[0][1].kg === 96 && L[0][1].durum === "hazir"; })), es); }
  const sil = await B.evaluate(id => firebase.database().ref("isEmirleri/" + id + "/iptal").set({ neden: "x" }).then(() => "YAZILDI", e => "RED"), J.j2);
  ok("Yönetici olmayan iptal YAZAMIYOR (canlı kural)", sil === "RED", sil);
  const dos = await B.evaluate(id => firebase.database().ref("dosyalar/" + id).set({ musteri: "x" }).then(() => "YAZILDI", e => "RED"), "zz-izinsiz-" + RUN);
  ok("Yönetici olmayan dosyalar'a YAZAMIYOR (canlı kural)", dos === "RED", dos);
  if (dos === "YAZILDI") await D.ref("dosyalar/zz-izinsiz-" + RUN).remove();
  ok("Depo görevlisi sayfasında JS hatası yok", B.hatalar.length === 0, B.hatalar.join(" | "));

  /* ===== C) EKSTRUDER OPERATÖRÜ ===== */
  log("— C) Ekstruder operatörü (fason + yetki sınırı) —");
  const C = await giris("eks", true);
  ok("Operatör işi görüyor", await isHazir(C, NO.j3));
  await C.evaluate(n => { tAks("fason", window.isE.find(e => e.no === n)); return 1; }, NO.j3); await bekle(500);
  await C.fill('dialog[open] [data-k="firma"]', "Sinama Fason"); await C.click("dialog[open] [data-ok]");
  ok("Fasona gönderildi (operatör yazabildi)", !!(await poll(async () => { const f = await get("isEmirleri/" + J.j3 + "/fason"); return f && f.aktif === true; })));
  await C.evaluate(n => { tAks("fasongeldi", window.isE.find(e => e.no === n)); return 1; }, NO.j3);
  ok("Fasondan geldi", !!(await poll(async () => { const f = await get("isEmirleri/" + J.j3 + "/fason"); return f && f.aktif === false; })));
  /* v231: ▶ Başladım (makine seçimiyle birlikte) */
  await C.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); localStorage.setItem("isKisa", "1"); isListele(); return 1; }); await bekle(800);
  const basBt = await C.evaluate(id => { const b = document.querySelector('[data-bas="' + id + '"]'); if (!b) return false; b.click(); return true; }, J.j3); await bekle(500);
  if (basBt) await C.evaluate(() => { const m = document.querySelector('#dMakSec[open] [data-ms="eks-kunghsing-eski"]') || document.querySelector("#dMakSec[open] [data-ms]"); if (m) m.click(); return 1; });
  const bs = await poll(async () => await get("isEmirleri/" + J.j3 + "/bas/ekstruder"), 8), mk = await get("isEmirleri/" + J.j3 + "/mak/ekstruder");
  ok("▶ Başladım → iş «çalışıyor» oldu, makine yazıldı", basBt && !!bs && bs.uid === UID.eks && !!mk, JSON.stringify([basBt, bs, mk]));
  /* v271: ↩ geri al (başla → geri al → yeniden başla → bitti → geri al) */
  /* v286: geliş saati kalıcı yazılıyor mu (canlı kural), yönetici «Kim ne zaman başladı»yı açabiliyor mu */
  { const gl = await poll(async () => { const g = (await D.ref("vardiya/gelis").orderByKey().limitToLast(3).once("value")).val() || {}, z = await get("vardiya/geldi/" + UID.eks + "/z"), x = Object.values(g).map(d => d[UID.eks]).find(Boolean); return x && x.z === z ? x : null; }, 20); ok("Geliş saati kalıcı yazıldı (canlı kural)", !!gl, JSON.stringify(gl)); }
  { const t = await A.evaluate(async () => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); TKP.ac(); for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 500)); if (document.querySelector("#tkB .tkR,#tkB .err")) break; } const e = document.querySelector("#tkB .err"), n = document.querySelectorAll("#tkB .tkR").length; document.getElementById("dTkp").close(); return { n, e: e && e.innerText }; }); ok("👷 Kim ne zaman başladı açılıyor", t.n > 0 && !t.e, JSON.stringify(t)); }
  ok("Operatörde yalnız «Fişler» görünümü, düğmeler fişin altında (v307)", await C.evaluate(() => !document.querySelector("#uList [data-gor]") && !!document.querySelector("#uList .opF .isf") && !document.querySelector("#uList > .item")));
  ok("Operatörde iş listesi açık (sade ekran yok)", await C.evaluate(() => { const l = document.getElementById("uList"); return !document.getElementById("sade") && !!l && l.offsetHeight > 0; }));
  const ga = () => C.evaluate(() => { const b = document.querySelector("#gaB.on [data-ga]"); if (!b) return false; b.click(); return true; });
  const g1 = await ga(), g1s = await poll(async () => (await get("isEmirleri/" + J.j3 + "/bas/ekstruder")) === null, 8);
  ok("↩ Geri al: başlatma geri alındı (canlı kural)", g1 && g1s === true, JSON.stringify([g1, g1s]));
  await C.evaluate(id => { const b = document.querySelector('[data-bas="' + id + '"]'); if (b) b.click(); return 1; }, J.j3); await bekle(600);
  await C.evaluate(() => { const m = document.querySelector('#dMakSec[open] [data-ms="eks-kunghsing-eski"]') || document.querySelector("#dMakSec[open] [data-ms]"); if (m) m.click(); return 1; });
  await poll(async () => await get("isEmirleri/" + J.j3 + "/bas/ekstruder"), 8);
  const as0 = await get("isEmirleri/" + J.j3 + "/asama");
  await C.evaluate(id => { const b = document.querySelector('[data-a="ileri"][data-id="' + id + '"]'); if (b) b.click(); return 1; }, J.j3); await bekle(700);
  await C.evaluate(() => { const b = document.querySelector("#dSor[open] [data-sor=evet]"); if (b) b.click(); return 1; });
  const as1 = await poll(async () => { const a = await get("isEmirleri/" + J.j3 + "/asama"); return a !== as0 && a; }, 8); await bekle(600);
  const g2 = as1 ? await ga() : false, as2 = await poll(async () => (await get("isEmirleri/" + J.j3 + "/asama")) === as0, 8);
  ok("↩ Geri al: «Bitti» geri alındı, iş yine operatörde (canlı kural)", !!as1 && g2 && as2 === true, JSON.stringify([as0, as1, g2, as2]));
  ok("Geri alınan iş «çalışıyor» görünüyor", await C.evaluate(id => !!calisiyorMu(isE.find(e => e.id === id)), J.j3));
  /* v298: malın tamamı «kısmi» yazılınca sorar; kısmi sevk kartından iptal edilir; arıza defteri (çözümü yönetici yazar) */
  { await D.ref("isEmirleri/" + J.j7).set(IS(NO.j7, "depo")); await isHazir(A, NO.j7);
    await A.evaluate(n => { window.__sorEl = 1; document.querySelectorAll("dialog[open]").forEach(d => d.close()); tAks("kismi", isE.find(e => e.no === n)); return 1; }, NO.j7); await bekle(500);
    await A.fill('#dKismi [data-f="kg"]', "98"); await A.fill('#dKismi [data-f="paket"]', "5"); await A.click("#dKismi [data-ok]");
    const s1 = await A.waitForSelector('#dSor[open] [data-sor="yan"]', { timeout: 6000 }).then(() => true, () => false); if (s1) await A.click('#dSor [data-sor="yan"]');
    const k1 = await poll(async () => { const t = await get("isEmirleri/" + J.j7 + "/teslimK"); return !!(t && t[0] && t[0].kg === 98); }, 10);
    ok("Kısmi sevk: tamamı yazılınca soruyor, sonra yazıldı", s1 && k1 === true, JSON.stringify([s1, k1]));
    await bekle(800); await A.evaluate(n => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); tAks("ksiptal", isE.find(e => e.no === n)); return 1; }, NO.j7);
    const s2 = await A.waitForSelector("#dKsIp [data-ksi]", { timeout: 6000 }).then(() => true, () => false); if (s2) await A.click("#dKsIp [data-ksi]");
    const k2 = await poll(async () => (await get("isEmirleri/" + J.j7 + "/teslimK")) === null && !(await urunBul()).some(([, r]) => r.kg === 98), 10);
    ok("↩ Kısmi sevk iptal edildi: sevkiyattan kalktı, miktar işe döndü", s2 && k2 === true, JSON.stringify([s2, k2]));
    const ak = "zz-a-" + RUN, a1 = await C.evaluate(([k, u]) => { const T = firebase.database.ServerValue.TIMESTAMP; return firebase.database().ref("arizaKayit/" + k).set({ t: "mak", mk: "eks-f2-ldpe", mad: "ZZ SINAMA", as: "ekstruder", m: "ZZ sinama rezistans", durdu: false, uid: u, k: "x", z: T, durum: "giderildi", gz: T, gk: "x" }).then(() => "YAZILDI", () => "RED"); }, [ak, UID.eks]);
    await A.evaluate(k => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); ADF.duz(k); return 1; }, ak);
    const s3 = await A.waitForSelector("#dArzC[open] #adN", { timeout: 6000 }).then(() => true, () => false); if (s3) { await A.click("#adY button"); await A.fill("#adN", "sinama cozumu"); await A.click('#dArzC [data-adu="ok"]'); }
    const a2 = await poll(async () => { const x = await get("arizaKayit/" + ak); return x && x.coz === "sinama cozumu" && !!x.yap; }, 10);
    const a3 = await C.evaluate(async () => { await ADF.oku(1); return ADF.benzerleri({ t: "mak", mk: "eks-f2-ldpe", m: "rezistans", n: 9 }).some(x => x.coz === "sinama cozumu"); }).catch(() => false);
    ok("🔧 Arıza defteri: kayıt, çözüm ve «daha önce böyle çözülmüş» çalışıyor", a1 === "YAZILDI" && s3 && a2 === true && a3, JSON.stringify([a1, s3, a2, a3]));
    await D.ref("arizaKayit/" + ak).remove(); await A.evaluate(() => { window.__sorEl = 0; document.querySelectorAll("dialog[open]").forEach(d => d.close()); return 1; }); }
  /* v238: ❓ yardım asistanı yöneticiye «yetkiniz yok» demez, operatöre fiyat/silme yetkisi varmış gibi anlatmaz */
  const yrd = pg => pg.evaluate(async () => { try { const t = await firebase.auth().currentUser.getIdToken(), r = await sunucuIste("/yardim", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + t }, body: JSON.stringify({ soru: "yanlış girilen ürünü geri alma", dil: "tr", bolum: "", ekran: "", gecmis: [] }) }); return await r.json(); } catch (e) { return { hata: String(e.message || e) }; } });
  const y1 = await yrd(A); if (y1 && y1.hata) console.log("⚠ yardım asistanı cevap vermedi: " + y1.hata);
  else { ok("❓ Yardım yöneticiye «yetkiniz yok / yöneticinize sorun» demiyor", !!(y1 && y1.cevap) && !/yetkiniz (yok|dışında)|yetkinizin dışında|yöneticini(z|ze)|yönetici(niz)? yapar/i.test(y1.cevap) && !y1.yonetim, String(y1 && y1.cevap).slice(0, 300)); console.log("   yardım cevabı: " + String(y1.cevap).replace(/\s+/g, " ").slice(0, 500)); }
  const tk = await C.evaluate(id => firebase.database().ref("isEmirleri/" + id + "/teslimK").set({ 0: 1 }).then(() => "YAZILDI", e => "RED"), J.j3);
  ok("Operatör teslimK YAZAMIYOR (canlı kural)", tk === "RED", tk);
  const od = await C.evaluate(id => firebase.database().ref("isEmirleri/" + id + "/odeme").set({ bekle: true }).then(() => "YAZILDI", e => "RED"), J.j3);
  ok("Operatör ödeme işareti YAZAMIYOR (canlı kural)", od === "RED", od);
  /* v238: fiyat operatörün telefonuna inmez */
  const fyt = await C.evaluate(id => firebase.database().ref("isFiyat/" + id).once("value").then(() => "OKUDU", e => "RED"), J.j3);
  ok("Operatör iş emri fiyatını OKUYAMIYOR (canlı kural)", fyt === "RED", fyt);
  ok("Operatörün telefonundaki işlerde fiyat yok", await C.evaluate(() => isE.length > 0 && isE.every(e => !("fiyat" in e) && !("fiyatS" in e))));
  ok("Operatör sayfasında JS hatası yok", C.hatalar.length === 0, C.hatalar.join(" | "));

  globalThis.C_ = C;
  }
  /* ===== C2) ŞOFÖR: İNTERNETSİZ TESLİM (v231 kalici.js) — fotoğraf çevrimdışı çekilir, uygulama kapanır, internet gelince açılınca gönderilir ===== */
  log("— C2) Şoför, internetsiz teslim —");
  const uid2 = "zz-u-" + RUN;
  await D.ref("urunler/" + uid2).set({ musteri: `${ISARET} ${RUN}`, urun: "SINAMA", kg: 12, paket: 1, durum: "sevk_edilecek", arac: "isuzu", sevkSorumluUid: UID.sof, sevkSorumlu: KUL.sof.ad, ekleyen: KUL.adm.ad, ekleyenUid: UID.adm, eklenmeTarihi: Date.now(), tarih: "2026-12-23" });
  const S1 = await giris("sof", true), sctx = S1.context();
  ok("Şoför kendisine verilen sevki görüyor", await S1.waitForFunction(id => { try { modSec("sevk"); } catch (e) { } return urunler.some(u => u.id === id); }, uid2, { timeout: 20000 }).then(() => true, () => false));
  await sctx.setOffline(true); await bekle(4500);
  await S1.evaluate(id => { const c = document.createElement("canvas"); c.width = 900; c.height = 700; const x = c.getContext("2d"); x.fillStyle = "#cde"; x.fillRect(0, 0, 900, 700); x.fillStyle = "#000"; x.font = "60px sans-serif"; x.fillText("SINAMA IRSALIYE", 60, 200); sevkTur = { tur: "irsaliye", not: "" }; irsKaydet(urunler.find(u => u.id === id), c.toDataURL("image/jpeg", 0.8)); return 1; }, uid2);
  const sak = await poll(() => S1.evaluate(async () => { const L = await kalici.hepsi(); return L.some(x => x.d.some(d => /\/durum$/.test(d.p))) ? L.length : 0; }), 12);
  if (!sak) log("   teşhis: " + JSON.stringify(await S1.evaluate(async () => ({ bag: bagDurum(), onLine: navigator.onLine, n: (await kalici.hepsi().catch(e => ["HATA " + e.message])).map(x => x.d ? x.d.map(d => d.p.replace(/[^/]{12,}/g, "…")).join(",") : x), sakli: kalici.hepsiSakli(), sayi: kalici.sayi(), serit: (document.getElementById("bagBanner") || {}).innerText, tost: (document.getElementById("toast") || {}).innerText, durum: (urunler.find(u => /^zz-u-/.test(u.id)) || {}).durum })).catch(e => e.message)));
  ok("İnternet yokken teslim telefonda saklandı", !!sak, String(sak));
  ok("Sunucuda henüz teslim değil", (await get("urunler/" + uid2 + "/durum")) === "sevk_edilecek");
  await S1.close(); await sctx.setOffline(false);
  const S2 = await sctx.newPage(); S2.hatalar = []; S2.on("pageerror", e => S2.hatalar.push(String(e.message).slice(0, 120))); S2.on("dialog", d => { log("   uyarı: " + d.message().slice(0, 80).replace(/\s+/g, " ")); d.accept().catch(() => { }); });
  await S2.route(/workers\.dev|bildirim\.magambalaj\.com/, r => r.abort()); await S2.goto(SITE, { waitUntil: "domcontentloaded" });
  const gon = await poll(async () => { const v = await get("urunler/" + uid2); return v && v.durum === "sevk_edildi" ? v : null; }, 40);
  ok("Uygulama yeniden açılınca teslim kendiliğinden gönderildi", !!gon && /#[\w-]{20}$/.test(gon.irsaliye || ""), gon ? "foto yok" : "gönderilmedi");
  const fk = gon && String(gon.irsaliye).split("#")[1];
  ok("İrsaliyenin tam boy fotoğrafı da ulaştı", !!fk && !!(await poll(async () => await get("fotoTam/" + fk), 10)));
  if (fk) await D.ref("fotoTam/" + fk).remove();
  ok("Telefondaki bekleyenler temizlendi", await poll(() => S2.evaluate(async () => (await kalici.hepsi()).length === 0), 10) === true);
  /* v282: talimatta «Yaptım» derken fotoğraf (yalnız sınama şoförüne verilmiş talimat) */
  { const T = "zz-tal-" + RUN; await D.ref("sevkTalimat/" + T).set({ metin: `${ISARET} ${RUN}`, hedefUid: UID.sof, hedefAd: KUL.sof.ad, atayanUid: UID.sof, atayan: KUL.adm.ad, zaman: Date.now(), durum: "bekliyor" });
    const ac = await poll(() => S2.evaluate(k => { try { modSec("sevk"); vTabSet("tal"); talSek("bek"); } catch (e) { } document.querySelectorAll("dialog[open]").forEach(d => d.close()); const b = document.querySelector('[data-a="yap"][data-id="' + k + '"]'); if (!b) return false; b.click(); return true; }, T), 15);
    if (ac === true) { await S2.setInputFiles("#talOnGal", jpg); await poll(() => S2.evaluate(() => document.querySelectorAll("#talOnFG .fth").length === 1), 10); await S2.evaluate(() => { document.getElementById("talOnOk").click(); return 1; }); }
    const v = await poll(async () => { const x = await get("sevkTalimat/" + T); return x && x.durum === "yapildi" ? x : null; }, 20), f = v && String(Object.values(v.yapFoto || {})[0] || "");
    ok("Talimat «Yaptım» fotoğrafla kaydedildi (canlı kural)", ac === true && !!v && f.startsWith("data:image/jpeg"), JSON.stringify([ac, !!v, (f || "").length]));
    const k = f && f.split("#")[1]; if (k) await D.ref("fotoTam/" + k).remove(); await D.ref("sevkTalimat/" + T).remove(); }
  ok("Şoför sayfasında JS hatası yok", S1.hatalar.length + S2.hatalar.length === 0, S1.hatalar.concat(S2.hatalar).join(" | "));
  await sctx.close();

  if (MOD !== "sofor") {
  const C = globalThis.C_;
  /* ===== D) ❓ YARDIM ASİSTANI (gerçek sunucu + yapay zekâ; Türkçe) ===== */
  /* v287: 📖 Nasıl? › 📘 Kılavuz canlıda yükleniyor mu (kilavuz.js sonradan yüklenir) */
  await C.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); rehberAc(); const b = document.querySelector('#dReh [data-rs="kv"]'); if (b) b.click(); return 1; });
  { const kv = await poll(() => C.evaluate(() => { const k = document.querySelectorAll("#dReh .kvK").length; return k > 8 ? k : null; }), 20); ok("📘 Bölüm kılavuzu açılıyor", !!kv, String(kv)); await C.evaluate(() => { document.getElementById("dReh").close(); return 1; }); }
  log("— D) Yardım asistanı —");
  for (const u of ["https://bildirim.magambalaj.com", "https://mag-bildirim.xfranerxx.workers.dev"]) { const r = await fetch(u + "/sifre-unuttum", { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ k: "zz.olmayan" }) }).then(x => x.json(), e => ({ hata: e.message })); ok("«Şifremi unuttum» ucu cevap veriyor (" + new URL(u).hostname.split(".")[0] + ")", r && r.ok === true, JSON.stringify(r)); }
  const ham = await C.evaluate(async () => { try { const u = String((await firebase.database().ref("ayarlar/push/url").once("value")).val() || "").replace(/\/+$/, ""); const t = await firebase.auth().currentUser.getIdToken();
    const r = await fetch(u + "/yardim", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + t }, body: JSON.stringify({ soru: "Fire nasıl kaydedilir?", dil: "tr" }) }); return r.status + " " + (await r.text()).slice(0, 300); } catch (e) { return "HATA " + e.message; } });
  log("   sunucu ham cevap: " + String(ham).replace(/\s+/g, " ").slice(0, 300));
  for (const [dl, soru, harf] of [["tr", "Vardiya teslim notunu nasıl yazarım?", /[a-zçğıöşü]/i], ["ar", "كيف أكتب ملاحظة تسليم الوردية؟", /[\u0600-\u06FF]{3}/]]) {
    if (dl !== "tr") { /* v306: 🌐 dil — operatör Arapça seçer; ekran çevrilir, fiş ve veri Türkçe kalır, sonra geri dönülür */
      await C.evaluate(d => { DIL.sec(d); return 1; }, dl);
      const v = await poll(() => C.evaluate(() => document.documentElement.dir === "rtl" && DIL.dil() === "ar" ? { yazi: (document.body.innerText.match(/[\u0600-\u06FF]+/g) || []).length, fis: [...document.querySelectorAll(".isf")].some(f => /[\u0600-\u06FF]/.test(f.innerText)) } : null), 15);
      ok("🌐 Operatör Arapça seçince ekran çevriliyor, fiş Türkçe kalıyor", !!v && v.yazi > 20 && !v.fis, JSON.stringify(v)); }
    await C.evaluate(d => { localStorage.removeItem("yardimGecmis_" + firebase.auth().currentUser.uid); return 1; }, dl);
    await C.evaluate(q => { yardimAc(); document.getElementById("ydS").value = q; document.getElementById("ydOk").click(); return 1; }, soru);
    const cev = await poll(() => C.evaluate(() => { const b = [...document.querySelectorAll("#ydL [data-noi18n]")]; return b.length >= 2 && !/⏳/.test(document.getElementById("ydL").innerText) ? b[b.length - 1].innerText : null; }), 45);
    const yedek = cev && /(لا يستطيع المساعد|Asistan şu an cevap veremiyor|Cevap gecikti)/.test(cev);
    ok(`Yardım asistanı cevap verdi (${dl})`, !!cev && !yedek && harf.test(cev), String(cev || "cevap yok").slice(0, 160));
    log(`   ${dl}: ${String(cev || "").replace(/\s+/g, " ").slice(0, 220)}`);
    await C.evaluate(() => { document.getElementById("dYardim").close(); return 1; });
  }
  { await C.evaluate(() => { DIL.sec("tr"); return 1; }); await bekle(800); const v = await C.evaluate(() => ({ d: document.documentElement.dir, n: (document.body.innerText.replace(document.getElementById("bDil").innerText, "").match(/[\u0600-\u06FF]+/g) || []).length })); ok("🌐 Türkçeye dönünce ekran yeniden Türkçe", v.d !== "rtl" && !v.n, JSON.stringify(v)); }
  }
} catch (e) {
  bad++; log("❌ Sınama durdu: " + String(e.message).split("\n")[0].slice(0, 200));
  /* v296: durduğu anda açık pencereler ve tıklamayı neyin engellediği (yalnız kimlik/sınıf; kişi ya da müşteri adı yazılmaz) */
  try { for (const l of String(e.message).split("\n").slice(1, 40)) if (/intercepts|not visible|not enabled|outside|waiting for|resolved to|detached/.test(l)) log("   · " + l.replace(/>[^<]*</g, "><").replace(/(value|title|alt|aria-label)="[^"]*"/g, "").slice(0, 220)); } catch (x) { }
  try { for (const c of tarayici.contexts()) for (const g of c.pages()) log("   · pencereler: " + JSON.stringify(await g.evaluate(() => [...document.querySelectorAll("dialog[open]")].map(d => (d.id || "adsız") + (d.querySelector("[data-ok]") ? "+ok" : ""))))); } catch (x) { }
} finally {
  try { if (tarayici) await tarayici.close(); } catch (e) { }
  try { await temizle(); await bekle(6000); await temizle(); /* v280: son anda bir çalışanın telefonu sınama işine yazdıysa */ } catch (e) { bad++; log("❌ TEMİZLİK HATASI (elle bak): " + String(e.message).slice(0, 160)); }
}
{ const S = (await D.ref("sevkSorumlulari").once("value")).val() || {}, kal = Object.keys(S).filter(k => TUM_UID.includes(k)).length; if (kal) { bad++; log("❌ Deneme şoförü sorumlu listesinde kaldı"); } else log("🧹 Sorumlu listesinde deneme kaydı yok (" + Object.keys(S).length + " gerçek sorumlu)"); }
log(`\nSONUÇ: ${say} kontrol, ${bad} sorun`);
process.exit(bad ? 1 : 0);
