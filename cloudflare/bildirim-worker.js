/* =====================================================================================
   MAG AMBALAJ — TELEFON BİLDİRİM SUNUCUSU (Cloudflare Worker, ücretsiz plan)  · v301
   -------------------------------------------------------------------------------------
   Ne yapar: Uygulama KAPALIYKEN de telefona bildirim gönderir (standart Web Push; Firebase
   Blaze / FCM gerekmez). Bu dosyanın TAMAMI Cloudflare > Worker > «Edit code» ekranına yapıştırılır.
   Gereken tek ayar: Worker'a «KV» adında bir KV namespace bağlamak (Settings > Bindings).
   Gizli anahtar girmeye gerek yok: bildirim imza anahtarları (VAPID) ilk çalışmada kendiliğinden
   üretilip KV'de saklanır.

   Uç noktalar (uygulama bildirim.js çağırır):
     GET  /          -> "çalışıyor" yazısı (kurulumu denemek için tarayıcıda açın)
     GET  /vapid     -> herkese açık imza anahtarı (telefon abone olurken kullanır)
     POST /konum     -> (v137) giriş yapmış kullanıcı; {u:[harita linkleri]} -> {konum:{link:{lat,lon}|null}} — sevkiyat rotası için
     GET  /kur       -> (v129) TCMB günlük kur (USD, EUR; döviz + efektif satış), 1 saat önbellekli — Adet & Maliyet bölümü kullanır
     POST /abone     -> bu telefonu kaydet   {sub, cihaz, kapat:[...]}       (Firebase giriş jetonu gerekir)
     POST /sil       -> bu telefonun kaydını sil {endpoint}                  (Firebase giriş jetonu gerekir)
     POST /gonder    -> bildirimi ilgili telefonlara gönder {kanallar:[...], b, m, ik, git, key, t}
     POST /yardim    -> (v207) ❓ program yardım asistanı {soru, dil, rol, ekran, gecmis, hatalar} -> {cevap, yonetim}. Gemini anahtarı
                        sunucuda okunur (okumaAyar, hizmet hesabıyla) — çalışanın telefonuna anahtar gitmez. Kılavuz: site/yardim-kilavuz.txt.
                        Kişi başı günde 60, toplam 1500 soru (KV sayacı).
     GET  /yedek-liste, /yedek-indir -> (v209) ofis bilgisayarının günlük yedek indirmesi (X-Yedek anahtarı; ayrıntı yedekUc üstünde)
     POST /sina      -> kendi telefonlarıma deneme bildirimi; yönetici {herkes:true} ile TÜM telefonlara
     POST /alindi    -> (giriş gerekmez) telefon bildirimi aldığında haber verir {endpoint, test}; «ulaştı» zamanı tutulur
     POST /liste     -> (yalnız yönetici) kimin kaç telefonu kayıtlı, son bildirim ne zaman ulaştı
     POST /benim     -> (v277) girişi yapan kişinin bildirimi açık cihaz sayısı {n}
     POST /sayim     -> (v222, yalnız yönetici) stok sayımı hatırlatmasını hemen gönderir. Otomatiği «scheduled» (15 dk'da bir) yapar.
     POST /ozet      -> (v231, yalnız yönetici) gün özetini yalnız isteyene hemen gönderir. Otomatiği «scheduled» yapar (ayarlar/gunOzet).
     POST /sifre-unuttum -> (v231, giriş gerekmez) {k}: yöneticilere «şifresini unuttu» bildirimi; hep {ok:true} döner.
     POST /hesap-ac  -> (v191, yalnız yönetici) Firebase giriş hesabı açar {k, sifre}; yönetici başına GÜNDE EN ÇOK 3, toplam 10 (KV sayacı). Kayıt (kullanicilar/<uid>) uygulamada yazılır.
     POST /kisi-gir  -> (v259, yalnız ANA yönetici) {uid}: çalışanın hesabını açmak için 5 dk geçerli giriş jetonu; denetim kaydı yazar.
     POST /uye-sil   -> (v191, yalnız yönetici) {uid, bild?}: üyeliği kaldırılan kişinin telefon bildirimlerini keser; kullanıcı KAYDI artık yoksa giriş hesabını da siler. ANA YÖNETİCİ ASLA.
     POST /sifre     -> (v134, yalnız yönetici) başka kullanıcının şifresini sıfırlar {uid, sifre}; eski oturumlarını kapatır.
                        Gizli değişken FB_SA = Firebase hizmet hesabı JSON'u (GitHub «Yönetim» → bildirim-yayinla koyar). Ücretli Cloud Functions GEREKMEZ.
   Güvenlik: her istekte Firebase giriş jetonu (ID token) Google'ın açık anahtarlarıyla doğrulanır;
   kişinin hangi kanalları alabileceği SUNUCUDA, kişinin kendi kullanıcı kaydı okunarak hesaplanır
   (uygulamadaki YETKI tablosu ve rules.json ile aynı mantık). Onaysız/engelli hesap gönderemez, alamaz.
   ===================================================================================== */
const PROJE = "sevkiyat-fc22b";
const DB_URL = "https://sevkiyat-fc22b-default-rtdb.firebaseio.com";
const IZINLI_SITELER = ["https://sevkiyat-fc22b.web.app", "https://magambalaj.web.app","https://sevkiyat-fc22b.firebaseapp.com", "https://xfranerx53.github.io"];
const VAPID_SUB = "mailto:xfranerxx@gmail.com";
const ASAMALAR = ["etiket", "ekstruder", "baski", "kesim", "depo"];
/* v191: ana yönetici (ÖMER BOSTAN @mag) — şifresi sıfırlanamaz, hesabı silinemez. rules.json ve app.js ANA_UID ile AYNI. */
const ANA_UID = "ejEWsJWKvwakvYJ1bK3akWC6utJ2";
const MAIL_ALAN = "@mag-fabrika.invalid", HESAP_GUNLUK = 3, HESAP_GENEL = 10;
const trGun = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
/* app.js YETKI tablosunun kopyası — rol/izin değişirse BURASI da güncellenir */
const YETKI = {
  "Depo Görevlisi":      { mod: ["is", "uretim", "stok", "sevk"], asama: ["etiket", "depo"] },
  "Sevkiyat Sorumlusu":  { mod: ["sevk"], asama: [] },
  "Ekstruder Operatörü": { mod: ["uretim"], asama: ["ekstruder"] },
  "Matbaa Operatörü":    { mod: ["uretim"], asama: ["baski"] },
  "Kesim Operatörü":     { mod: ["uretim"], asama: ["kesim"] },
  "Muhasebe":            { mod: ["is", "uretim", "stok", "sevk", "rap", "tah", "granul"], asama: ["etiket", "depo"] }
};

/* ---------------- yardımcılar ---------------- */
const enc = new TextEncoder();
function b64u(buf) { const b = new Uint8Array(buf); let s = ""; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function b64uDec(s) { s = String(s).replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; const t = atob(s), o = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) o[i] = t.charCodeAt(i); return o; }
function birlestir(...p) { const n = p.reduce((a, x) => a + x.length, 0), o = new Uint8Array(n); let i = 0; for (const x of p) { o.set(x, i); i += x.length; } return o; }
async function hmac(anahtar, veri) { const k = await crypto.subtle.importKey("raw", anahtar, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return new Uint8Array(await crypto.subtle.sign("HMAC", k, veri)); }
function cors(origin) {
  const ok = IZINLI_SITELER.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin || "");
  return { "Access-Control-Allow-Origin": ok ? origin : IZINLI_SITELER[0], "Access-Control-Allow-Methods": "GET,POST,OPTIONS", "Access-Control-Allow-Headers": "Authorization,Content-Type", "Access-Control-Max-Age": "86400", "Vary": "Origin" };
}
function cevap(veri, durum, origin) { return new Response(typeof veri === "string" ? veri : JSON.stringify(veri), { status: durum || 200, headers: Object.assign({ "Content-Type": typeof veri === "string" ? "text/plain; charset=utf-8" : "application/json" }, cors(origin)) }); }

/* ---------------- Firebase giriş jetonu doğrulama ---------------- */
let JWKS = null, JWKS_T = 0;
async function anahtarlar() {
  if (JWKS && Date.now() - JWKS_T < 3600e3) return JWKS;
  const r = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com");
  if (!r.ok) throw new Error("Google anahtarları alınamadı");
  JWKS = (await r.json()).keys || []; JWKS_T = Date.now(); return JWKS;
}
async function jetonDogrula(jeton) {
  const p = String(jeton || "").split(".");
  if (p.length !== 3) throw new Error("jeton yok");
  const bas = JSON.parse(new TextDecoder().decode(b64uDec(p[0]))), yuk = JSON.parse(new TextDecoder().decode(b64uDec(p[1])));
  if (bas.alg !== "RS256") throw new Error("jeton türü");
  const jwk = (await anahtarlar()).find(k => k.kid === bas.kid);
  if (!jwk) { JWKS = null; throw new Error("jeton anahtarı bulunamadı"); }
  const k = await crypto.subtle.importKey("jwk", { kty: "RSA", n: jwk.n, e: jwk.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", k, b64uDec(p[2]), enc.encode(p[0] + "." + p[1]));
  const simdi = Math.floor(Date.now() / 1000);
  if (!ok || yuk.aud !== PROJE || yuk.iss !== "https://securetoken.google.com/" + PROJE || !(yuk.exp > simdi) || yuk.iat > simdi + 300 || !yuk.sub) throw new Error("jeton geçersiz");
  return yuk.sub;
}
/* v259: 👁 «Hesabına gir». Ana yöneticiye, seçtiği çalışanın hesabı için 5 dakika geçerli tek giriş jetonu üretir; jetonda giren yöneticinin
   kimliği (yon) durur. yon taşıyan jetonla telefon aboneliği, şifre, hesap ve yeniden «hesabına gir» işlemleri yapılamaz. */
const jetonYon = jeton => { try { return JSON.parse(new TextDecoder().decode(b64uDec(String(jeton).split(".")[1]))).yon || ""; } catch (e) { return "?"; } };
async function kisiJeton(env, hedef, yon) {
  const sa = JSON.parse(env.FB_SA), simdi = Math.floor(Date.now() / 1000), pem = String(sa.private_key).replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const k = await crypto.subtle.importKey("pkcs8", b64uDec(pem.replace(/\+/g, "-").replace(/\//g, "_")), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const m = b64u(enc.encode(JSON.stringify({ alg: "RS256", typ: "JWT" }))) + "." + b64u(enc.encode(JSON.stringify({ iss: sa.client_email, sub: sa.client_email, aud: "https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit", iat: simdi, exp: simdi + 300, uid: hedef, claims: { yon } })));
  return m + "." + b64u(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", k, enc.encode(m)));
}
/* v134: Firebase hizmet hesabıyla Google erişim jetonu (yalnız /sifre için; 50 dk önbellek) */
let SA_JETON = null, SA_T = 0;
async function saJeton(env) {
  if (SA_JETON && Date.now() - SA_T < 50 * 60e3) return SA_JETON;
  const sa = JSON.parse(env.FB_SA), simdi = Math.floor(Date.now() / 1000);
  const pem = String(sa.private_key).replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const k = await crypto.subtle.importKey("pkcs8", b64uDec(pem.replace(/\+/g, "-").replace(/\//g, "_")), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const bas = b64u(enc.encode(JSON.stringify({ alg: "RS256", typ: "JWT" }))), yuk = b64u(enc.encode(JSON.stringify({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/identitytoolkit https://www.googleapis.com/auth/cloud-platform", aud: "https://oauth2.googleapis.com/token", iat: simdi, exp: simdi + 3600 })));
  const imza = b64u(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", k, enc.encode(bas + "." + yuk)));
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=" + encodeURIComponent("urn:ietf:params:oauth:grant-type:jwt-bearer") + "&assertion=" + bas + "." + yuk + "." + imza });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error("Google erişim jetonu alınamadı");
  SA_JETON = j.access_token; SA_T = Date.now(); return SA_JETON;
}
/* kişinin kendi kaydı, kendi jetonuyla okunur (rules: kullanicilar/$uid kendisi okuyabilir) */
async function kayitOku(uid, jeton) {
  const r = await fetch(DB_URL + "/kullanicilar/" + encodeURIComponent(uid) + ".json?auth=" + encodeURIComponent(jeton));
  if (!r.ok) throw new Error("kullanıcı kaydı okunamadı");
  return await r.json();
}
/* bildirim.js kanallarim() ve rules.json bildirim okuma kuralıyla AYNI */
function kanallar(uid, k) {
  if (!k || k.onay !== true) return [];
  if (k.yonetici === true) return ["u_" + uid, "genel", "yon", "sevk", "sor", "muh", "stok", "granul"].concat(ASAMALAR.map(a => "as_" + a));
  const y = YETKI[k.rol] || { mod: [], asama: [] }, iz = x => (k.izin && typeof k.izin[x] === "boolean") ? k.izin[x] : undefined;
  const mod = m => iz(m) !== undefined ? iz(m) : y.mod.includes(m);
  const K = ["u_" + uid, "genel"];
  ASAMALAR.forEach(a => { const v = iz("a_" + a); if (v !== undefined ? v : y.asama.includes(a)) K.push("as_" + a); });
  if (mod("sevk")) K.push("sevk");
  if (k.rol === "Sevkiyat Sorumlusu") K.push("sor");
  if (mod("tah")) K.push("muh");
  if (mod("stok")) K.push("stok");
  if (mod("granul")) K.push("granul");
  return K;
}

/* ---------------- VAPID anahtarları (KV'de, ilk seferde üretilir) ---------------- */
let VAPID = null;
async function vapid(env) {
  if (VAPID) return VAPID;
  let v = await env.KV.get("vapid", "json");
  if (!v) {
    const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const jwk = await crypto.subtle.exportKey("jwk", kp.privateKey), raw = await crypto.subtle.exportKey("raw", kp.publicKey);
    v = { jwk, pub: b64u(raw) };
    await env.KV.put("vapid", JSON.stringify(v));
  }
  VAPID = { pub: v.pub, key: await crypto.subtle.importKey("jwk", v.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]) };
  return VAPID;
}
async function vapidBaslik(env, endpoint) {
  const V = await vapid(env), u = new URL(endpoint);
  const bas = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const yuk = b64u(enc.encode(JSON.stringify({ aud: u.protocol + "//" + u.host, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: VAPID_SUB })));
  const imza = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, V.key, enc.encode(bas + "." + yuk));
  return "vapid t=" + bas + "." + yuk + "." + b64u(imza) + ", k=" + V.pub;
}

/* ---------------- Web Push şifreleme (RFC 8291, aes128gcm) ---------------- */
/* sabit: test için (RFC 8291 Ek A örneğiyle doğrulandı); gerçek kullanımda boş -> rastgele */
async function sifrele(sub, metin, sabit) {
  sabit = sabit || {};
  const uaPub = b64uDec(sub.keys.p256dh), auth = b64uDec(sub.keys.auth);
  let asPriv, asPub;
  if (sabit.asPriv) {
    asPub = b64uDec(sabit.asPub);
    asPriv = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", d: sabit.asPriv, x: b64u(asPub.slice(1, 33)), y: b64u(asPub.slice(33, 65)), ext: true }, { name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]);
  } else {
    const kp = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
    asPriv = kp.privateKey; asPub = new Uint8Array(await crypto.subtle.exportKey("raw", kp.publicKey));
  }
  const uaKey = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, asPriv, 256));
  const salt = sabit.salt ? b64uDec(sabit.salt) : crypto.getRandomValues(new Uint8Array(16));
  const prkKey = await hmac(auth, ecdh);
  const ikm = await hmac(prkKey, birlestir(enc.encode("WebPush: info\0"), uaPub, asPub, new Uint8Array([1])));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, birlestir(enc.encode("Content-Encoding: aes128gcm\0"), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, birlestir(enc.encode("Content-Encoding: nonce\0"), new Uint8Array([1])))).slice(0, 12);
  const k = await crypto.subtle.importKey("raw", cek, { name: "AES-GCM" }, false, ["encrypt"]);
  const sif = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, k, birlestir(enc.encode(metin), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]); /* 4096 */
  return birlestir(salt, rs, new Uint8Array([asPub.length]), asPub, sif);
}
async function pushGonder(env, sub, veri) {
  const govde = await sifrele(sub, JSON.stringify(veri));
  const r = await fetch(sub.endpoint, { method: "POST", body: govde, headers: { "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", "TTL": "86400", "Urgency": "high", "Authorization": await vapidBaslik(env, sub.endpoint) } });
  return r.status;
}

async function kisaAd(e) { const h = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(e))); return Array.from(h.slice(0, 10)).map(x => x.toString(16).padStart(2, "0")).join(""); }
/* ---------------- abone listesi (v231): veritabanında pushAbone/{adres özeti} = {uid, sub, kanallar, kapat, cihaz, z} (yalnız sunucu okur/yazar) ----------------
   Önceden KV'de TEK kayıttı: iki telefon aynı dakikada kaydolunca biri diğerininkini siliyordu. Artık her telefon kendi satırında.
   İlk çalışmada eski KV listesi kendiliğinden taşınır. */
async function dbIste(env, yol, yontem, veri) {
  const r = await fetch(DB_URL + "/" + yol + ".json?" + (yontem ? "print=silent&" : "") + "access_token=" + encodeURIComponent(await dbJeton(env)), yontem ? { method: yontem, headers: { "Content-Type": "application/json" }, body: veri === undefined ? undefined : JSON.stringify(veri) } : undefined);
  if (!r.ok) throw new Error("veritabanına ulaşılamadı (" + r.status + ")");
  return yontem ? null : r.json();
}
async function aboneOku(env) {
  if (!env.FB_SA) return (await env.KV.get("abone", "json")) || {};
  let P = await dbIste(env, "pushAbone");
  if (!P) {
    const E = (await env.KV.get("abone", "json")) || {}; P = {};
    for (const e of Object.keys(E)) if (E[e] && E[e].sub) P[await kisaAd(e)] = E[e];
    if (Object.keys(P).length) { await dbIste(env, "pushAbone", "PATCH", P); await env.KV.put("abone-eski", JSON.stringify(E)); await env.KV.delete("abone"); }
  }
  const A = {}; Object.keys(P).forEach(h => { const a = P[h]; if (a && a.sub && a.sub.endpoint) A[a.sub.endpoint] = a; }); return A;
}
async function aboneEkle(env, a) {
  if (env.FB_SA) { await aboneOku(env); return dbIste(env, "pushAbone/" + await kisaAd(a.sub.endpoint), "PUT", a); }
  const A = await aboneOku(env); A[a.sub.endpoint] = a; await env.KV.put("abone", JSON.stringify(A));
}
async function aboneSil(env, adresler) {
  if (!adresler.length) return;
  if (env.FB_SA) { const up = {}; for (const e of adresler) up[await kisaAd(e)] = null; return dbIste(env, "pushAbone", "PATCH", up); }
  const A = await aboneOku(env); adresler.forEach(e => delete A[e]); await env.KV.put("abone", JSON.stringify(A));
}
const gecerliSub = s => s && typeof s.endpoint === "string" && /^https:\/\//.test(s.endpoint) && s.endpoint.length < 1000 && s.keys && typeof s.keys.p256dh === "string" && typeof s.keys.auth === "string";

async function dagit(env, liste, veri, kok, A) {
  A = A || await aboneOku(env); let silinecek = [], n = 0;
  if (kok) veri = Object.assign({ cb: kok }, veri); /* telefon «aldım» haberini buraya yollar */
  await Promise.all(liste.map(async e => {
    try { const d = await pushGonder(env, A[e].sub, veri); if (d === 404 || d === 410) silinecek.push(e); else if (d < 300) n++; } catch (x) { }
  }));
  try { await aboneSil(env, silinecek); } catch (e) { }
  return n;
}

/* ---------------- TCMB kuru (v129) ---------------- */
function tcmbCoz(xml) {
  const t = (xml.match(/Tarih="([^"]+)"/) || [])[1] || "";
  const al = kod => { const m = xml.match(new RegExp('<Currency[^>]*Kod="' + kod + '"[\\s\\S]*?</Currency>')); if (!m) return null;
    const v = ad => { const x = m[0].match(new RegExp("<" + ad + ">([^<]*)</" + ad + ">")); const s = x ? x[1].trim() : ""; return s ? parseFloat(s.replace(",", ".")) : 0; };
    return { doviz: v("ForexSelling"), efektif: v("BanknoteSelling") || v("ForexSelling") }; };
  const USD = al("USD"), EUR = al("EUR");
  if (!USD || !EUR || !USD.doviz || !EUR.doviz) throw new Error("TCMB yanıtı çözülemedi");
  return { ok: true, tarih: t, USD, EUR };
}
async function tcmbKur(env) {
  const c = await env.KV.get("kur", "json");
  if (c && Date.now() - c.z < 3600e3) return c.v;
  try {
    const r = await fetch("https://www.tcmb.gov.tr/kurlar/today.xml", { headers: { "User-Agent": "Mozilla/5.0 (MAG AMBALAJ)" }, cf: { cacheTtl: 600 } });
    if (!r.ok) throw new Error("TCMB " + r.status);
    const v = tcmbCoz(await r.text());
    await env.KV.put("kur", JSON.stringify({ z: Date.now(), v }));
    return v;
  } catch (e) {
    if (c) return Object.assign({}, c.v, { eski: true });
    return { ok: false, hata: String(e.message || e) };
  }
}

/* ---------------- v137: 🗺 harita linkinden konum (sevkiyat rotası için) ----------------
   Telefondan paylaşılan kısa Google Maps linklerinde (maps.app.goo.gl/…) koordinat yazmaz. Bu uç nokta linki
   Google'a sorup yönlendirmeyi izler, sayfadaki pin koordinatını bulur. YALNIZ Google harita adresleri açılır.
   Sonuç KV'de 60 gün saklanır (bulunamazsa 1 gün). */
function koordBul(s) {
  s = String(s || "");
  try { s = decodeURIComponent(s); } catch (e) { }
  const ok = (a, b) => { const la = +a, lo = +b; return isFinite(la) && isFinite(lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180 && (la || lo) ? { lat: la, lon: lo } : null; };
  let m = s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/); if (m) return ok(m[1], m[2]);
  m = s.match(/[?&](?:q|query|ll|destination|daddr|center|sll)=(?:loc:)?(-?\d{1,2}\.\d+)\s*(?:,|%2C)\s*(-?\d{1,3}\.\d+)/i); if (m) return ok(m[1], m[2]);
  m = s.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/); if (m) return ok(m[1], m[2]);
  m = s.match(/\/(-?\d{1,2}\.\d{3,}),\s*(-?\d{1,3}\.\d{3,})(?:[\/?#]|$)/); if (m) return ok(m[1], m[2]);
  m = s.match(/^\s*(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})\s*$/); if (m) return ok(m[1], m[2]);
  return null;
}
const TRK = k => k && k.lat > 35.5 && k.lat < 42.3 && k.lon > 25.5 && k.lon < 45;
function sayfaKoord(t) {
  let m = t.match(/staticmap\?[^"']*?center=(-?\d{1,2}\.\d+)(?:%2C|,)(-?\d{1,3}\.\d+)/); if (m) return { lat: +m[1], lon: +m[2] };
  m = t.match(/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/); if (m) return { lat: +m[1], lon: +m[2] };
  /* v138: APP_INITIALIZATION_STATE yalnız haritanın varsayılan görünümü olabiliyor (yanlış); yalnız Türkiye içindeki yer koordinatı alınır */
  const re = /\[null,null,(-?\d{1,2}\.\d{4,}),(-?\d{1,3}\.\d{4,})\]/g; while ((m = re.exec(t))) { const k = { lat: +m[1], lon: +m[2] }; if (TRK(k)) return k; }
  return null;
}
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
  if (typeof IZW !== "undefined" && IZW) IZW.push("ara " + r.status); if (!r.ok) return null; const t = (await r.text()).slice(0, 400000); if (typeof IZW !== "undefined" && IZW) IZW.push("ara boy " + t.length + " " + t.slice(0, 80)); const re = /\[null,null,(-?\d{1,2}\.\d{3,}),(-?\d{1,3}\.\d{3,})\]/g; let m;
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

const HARITA_HOST = /^(maps\.app\.goo\.gl|goo\.gl|g\.co|maps\.google\.[a-z.]+|(www\.)?google\.[a-z.]+|consent\.google\.[a-z.]+)$/i;
let IZW = null;
async function konumCoz(u) {
  let cur = String(u || "");
  for (let i = 0; i < 7; i++) {
    let x; try { x = new URL(cur); } catch (e) { return null; }
    if (!/^https?:$/.test(x.protocol) || !HARITA_HOST.test(x.hostname)) return null;
    const k = koordBul(cur); if (k) { const y = yerYazi(cur); if (y) k.yer = y; return k; }
    if (/^consent\./i.test(x.hostname)) return koordBul(x.searchParams.get("continue") || "");
    /* v143: Cloudflare'den google.com/maps ve aramaya Google «sorry/429» veriyor → yer linkinde durulur: S2 bölge noktası (yaklaşık) + yer yazısı.
       Tam konumu GitHub'daki yönetim işi «adres-konum» 10 dakikada bir tamamlar; rota yer yazısıyla zaten tam yere götürür. */
    if (/(^|\.)google\./i.test(x.hostname) && /\/maps\/place\//.test(x.pathname)) { const kb = ftidKonum(decodeURIComponent(cur)), y = yerYazi(cur); return kb ? { lat: kb.lat, lon: kb.lon, yer: y, yaklasik: true } : null; }
    const r = await fetch(cur, { redirect: "manual", headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36", "Accept-Language": "tr-TR,tr;q=0.9", "Cookie": "CONSENT=YES+cb; SOCS=CAI" } });
    const loc = intentAc(r.headers.get("location") || ""); if (IZW) IZW.push(r.status + " " + cur.slice(0, 120) + " -> " + loc.slice(0, 160));
    if (r.status >= 300 && r.status < 400 && loc) { cur = new URL(loc, cur).href; continue; }
    if (r.ok) { const y = await yerKonum(cur); if (y) return y; return sayfaKoord((await r.text()).slice(0, 2000000)); }
    return null;
  }
  return null;
}
async function konumlar(env, liste, iz) {
  if (iz) { IZW = []; let v = null; try { v = await konumCoz(String(liste[0])); } catch (e) { IZW.push("hata " + e.message); } const t = IZW; IZW = null; return { ok: true, v, iz: t }; }
  const L = (Array.isArray(liste) ? liste : []).map(String).filter(u => /^https?:\/\//i.test(u) && u.length <= 600).slice(0, 25), o = {};
  for (const u of L) {
    const anahtar = "konum2:" + await kisaAd(u), c = await env.KV.get(anahtar, "json");
    if (c && ((c.v && TRK(c.v)) || (!c.v && Date.now() - c.z < 864e5))) { o[u] = c.v || null; continue; }
    let v = null; try { v = await konumCoz(u); } catch (e) { v = null; } if (v && !TRK(v)) v = null;
    o[u] = v;
    await env.KV.put(anahtar, JSON.stringify({ z: Date.now(), v }), { expirationTtl: v ? 60 * 864e2 : 864e2 });
  }
  return { ok: true, konum: o };
}

/* ---------------- v207: ❓ YARDIM ASİSTANI ---------------- */
let DBJ = null, DBJ_T = 0, KLV = null, KLV_T = 0, GKEY = null, GKEY_T = 0, GMOD = "", GMOD_L = null, GMOD_T = 0;
async function dbJeton(env) {
  if (DBJ && Date.now() - DBJ_T < 50 * 60e3) return DBJ;
  const sa = JSON.parse(env.FB_SA), simdi = Math.floor(Date.now() / 1000);
  const pem = String(sa.private_key).replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const k = await crypto.subtle.importKey("pkcs8", b64uDec(pem.replace(/\+/g, "-").replace(/\//g, "_")), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const bas = b64u(enc.encode(JSON.stringify({ alg: "RS256", typ: "JWT" }))), yuk = b64u(enc.encode(JSON.stringify({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email", aud: "https://oauth2.googleapis.com/token", iat: simdi, exp: simdi + 3600 })));
  const imza = b64u(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", k, enc.encode(bas + "." + yuk)));
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=" + encodeURIComponent("urn:ietf:params:oauth:grant-type:jwt-bearer") + "&assertion=" + bas + "." + yuk + "." + imza });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error("veritabanı erişim jetonu alınamadı");
  DBJ = j.access_token; DBJ_T = Date.now(); return DBJ;
}
async function geminiAyar(env) {
  if (GKEY && Date.now() - GKEY_T < 3600e3) return GKEY;
  const r = await fetch(DB_URL + "/okumaAyar.json?access_token=" + encodeURIComponent(await dbJeton(env)));
  const v = r.ok ? await r.json() : null;
  if (!v || !v.anahtar) throw new Error("yapay zekâ anahtarı yok");
  GKEY = { anahtar: String(v.anahtar), model: String(v.model || "") }; GKEY_T = Date.now(); return GKEY;
}
async function kilavuz() {
  if (KLV && Date.now() - KLV_T < 600e3) return KLV;
  try { const r = await fetch(IZINLI_SITELER[0] + "/yardim-kilavuz.txt?t=" + Math.floor(Date.now() / 600e3), { cf: { cacheTtl: 300 } }); if (r.ok) { KLV = (await r.text()).slice(0, 60000); KLV_T = Date.now(); } } catch (e) { }
  return KLV || "";
}
const DILAD = { tr: "Türkçe", en: "English", ar: "العربية (Modern Standard Arabic, simple words)", fa: "دری (Afghan Dari Persian, simple words)", ps: "پښتو (Pashto, simple words)" };
async function yardim(env, uid, kayit, g) {
  const gun = trGun(), a1 = "yardim:" + uid + ":" + gun, a2 = "yardim:*:" + gun;
  const n1 = +(await env.KV.get(a1)) || 0, n2 = +(await env.KV.get(a2)) || 0;
  if (n1 >= 60 || n2 >= 1500) return { ok: false, hata: "kota", yonetim: true };
  const soru = String(g.soru || "").trim().slice(0, 600); if (!soru) return { ok: false, hata: "soru yok" };
  const dil = DILAD[g.dil] ? g.dil : "tr", klv = await kilavuz();
  /* v238: yönetici olduğunu açıkça söyle (rolü «Depo Görevlisi» yazdığı için «yetkiniz yok» deniyordu); kişiye özel izinler de iletilir */
  const yon = kayit.yonetici === true, IZAD = { isAc: "yeni iş emri açma", isDuzenle: "iş emri düzenleme", geriAl: "aşama geri alma", isSil: "iş emri silme", fiyat: "iş emrinde fiyat", sevk: "Sevkiyat bölümü", stok: "Stok bölümü", rap: "Raporlar", tah: "Tahsilat", granul: "Granül", a_etiket: "etiket aşaması", a_ekstruder: "ekstruder aşaması", a_baski: "baskı aşaması", a_kesim: "kesim aşaması", a_depo: "depo aşaması" };
  const iz = v => Object.keys(kayit.izin || {}).filter(k => IZAD[k] && kayit.izin[k] === v).map(k => IZAD[k]).join(", ");
  const ctx = [yon ? "Kullanıcı: YÖNETİCİ. Programın BÜTÜN bölümlerine ve BÜTÜN işlemlerine yetkilidir (silme, geri alma, onaylama, ayarlar dahil)." : "Kullanıcı rolü: " + String(kayit.rol || "?"),
    !yon && iz(true) ? "Bu kişiye ayrıca açılmış yetkiler: " + iz(true) : "", !yon && iz(false) ? "Bu kişiye kapatılmış yetkiler: " + iz(false) : "", "Açık bölümleri: " + String(g.bolum || "").slice(0, 200), "Şu an ekranı: " + String(g.ekran || "").slice(0, 200),
    (Array.isArray(g.hatalar) && g.hatalar.length ? "Son hata mesajları (telefonunda): " + g.hatalar.slice(0, 4).map(x => String(x).slice(0, 160)).join(" | ") : "")].filter(Boolean).join("\n");
  const sistem = "Sen MAG AMBALAJ fabrikasının 'Fabrika Stok & Sevkiyat' programının YARDIM ASİSTANISIN. Fabrika çalışanlarına programın NASIL KULLANILACAĞINI anlatırsın.\n" +
    "KURALLAR:\n1) YALNIZ aşağıdaki KILAVUZ'a dayan. Kılavuzda olmayan bir düğme, ekran ya da özellik UYDURMA.\n2) Cevabı MUTLAKA şu dilde yaz: " + DILAD[dil] + ". Çok basit kelimeler, kısa cümleler kullan (okuma yazması az olabilir).\n" +
    "3) Adım adım yaz (1, 2, 3 …), en çok 6 adım. Her düğmenin başındaki SİMGEYİ (emoji) mutlaka yaz (örn. 🔧, ✉️, 🔁, 🗑, ✓) — kullanıcı düğmeyi simgeden bulur. Düğme adını kullanıcının dilinde yaz.\n" +
    (yon ? "4) Soran kişi YÖNETİCİDİR: 'yetkiniz yok', 'yöneticinize sorun', 'bunu yönetici yapar' ASLA deme. Kılavuzda 'yönetici yapar' yazan işi ona KENDİSİ yapacak biçimde adım adım anlat.\n5) Program dışı soru ise kibarca bunun programla ilgili olmadığını söyle.\n" +
      "6) Cevap kılavuzda yoksa bunu açıkça söyle; [YONETIM] yazma.\n7)"
      : "4) Kullanıcının rolünü dikkate al: rolünün göremediği bölümü önerme; yetkisi yoksa 'bunu yönetici yapar' de.\n5) Program dışı soru (maaş, izin, kişisel konu, makine tamiri tekniği) ise kibarca 'bunu yöneticinize sorun' de.\n" +
      "6) Cevabı bilmiyorsan ya da kullanıcının sorunu programla çözülemiyorsa sonuna tek başına bir satır olarak [YONETIM] yaz (yönetime sor düğmesi çıkar).\n7)") + " Şifre, anahtar, başka kişinin bilgisi gibi şeyleri asla verme.\n\nKILAVUZ:\n" + klv;
  const icerik = [];
  (Array.isArray(g.gecmis) ? g.gecmis.slice(-6) : []).forEach(x => { if (x && (x.r === "user" || x.r === "model") && x.t) icerik.push({ role: x.r, parts: [{ text: String(x.t).slice(0, 800) }] }); });
  icerik.push({ role: "user", parts: [{ text: ctx + "\n\nSORU: " + soru }] });
  const A = await geminiAyar(env);
  /* v208: sabit model adları Google'da kaldırılabiliyor → çalışan modeli Google'ın listesinden seç (6 saat önbellek) */
  let M = [GMOD, A.model, "gemini-flash-latest", "gemini-2.5-flash"].filter((m, i, a) => m && a.indexOf(m) === i);
  if (!GMOD_L || Date.now() - GMOD_T > 6 * 3600e3) {
    try { const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": A.anahtar } }), j = await r.json();
      GMOD_L = (j.models || []).filter(x => (x.supportedGenerationMethods || []).includes("generateContent") && /flash/i.test(x.name) && !/image|tts|audio|live|thinking|exp|preview|embed/i.test(x.name)).map(x => x.name.replace(/^models\//, ""))
        .sort((a, b) => (/latest/.test(b) - /latest/.test(a)) || (/lite/.test(a) - /lite/.test(b)) || b.localeCompare(a, "en", { numeric: true })); GMOD_T = Date.now(); } catch (e) { GMOD_L = GMOD_L || []; }
  }
  M = M.concat(GMOD_L || []).filter((m, i, a) => m && a.indexOf(m) === i).slice(0, 6);
  let son = "", denenen = [];
  for (const m of M) {
    denenen.push(m);
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(m) + ":generateContent", { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": A.anahtar },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: sistem }] }, contents: icerik, generationConfig: { temperature: 0.2, maxOutputTokens: 900 } }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { son = (j.error && j.error.message) || ("HTTP " + r.status); if (r.status === 400 || r.status === 403 || r.status === 404 || r.status === 429 || r.status >= 500 || /not found|quota|overload|no longer available|not supported/i.test(son)) continue; break; }
    const t = (((j.candidates || [])[0] || {}).content || {}).parts || [], metin = t.map(p => p.text || "").join("").trim();
    if (!metin) { son = "boş cevap"; continue; }
    await env.KV.put(a1, String(n1 + 1), { expirationTtl: 2 * 864e2 }); await env.KV.put(a2, String(n2 + 1), { expirationTtl: 2 * 864e2 });
    GMOD = m; const yonetim = !yon && /\[YONETIM\]/.test(metin);
    return { ok: true, cevap: metin.replace(/\s*\[YONETIM\]\s*/g, "\n").trim(), yonetim, model: m };
  }
  return { ok: false, hata: "yapay zekâ cevap vermedi (" + denenen.join(", ") + "): " + String(son).slice(0, 160), yonetim: true };
}

/* v209: 🗄 BİLGİSAYARA GÜNLÜK YEDEK. Yedekler özel GitHub deposunun (mag-yonetim) «yedek-YYYY-AA» sürüm eklerinde durur
   (git geçmişini şişirmez, ücretsiz). Ofis bilgisayarındaki zamanlanmış görev X-Yedek başlığında anahtarıyla sorar;
   sunucu yalnız anahtarın SHA-256 özetini bilir. GH_YEDEK = GitHub okuma jetonu (bildirim-yayinla koyar).
     GET /yedek-liste           -> {dosyalar:[{ad, id, boyut}]}
     GET /yedek-indir?id=<ek>   -> {url} (GitHub'ın birkaç dakika geçerli indirme adresi)
     GET /yedek-tamam?yeni=&var=&eksik= -> ayarlar/yedekDurum/pc (v229: son kontrol zamanı ve klasördeki PDF sayısı) */
const YEDEK_OZET = "ecc11c0d9558431140c00601fb2685bb62c60158c8113a2b0e22488c50099974";
/* v252: Google Drive görevi (magambalajas hesabındaki Apps Script, mag-yonetim/araclar/drive-yedek) kendi anahtarıyla sorar;
   yalnız pdf-*.zip paketlerini ve (v256) «drive-yedek» sürümündeki program yedeğini görür ve indirir. Durumu ayarlar/yedekDurum/drive'a yazılır. */
const DRIVE_AD = /^(pdf-[\d-]+\.zip|veri-\d{4}-\d\d\.json\.gz(\.\d+)?|program\.zip|oku\.txt)$/;
const DRIVE_OZET = "2339cd8344b1ca3264ae83c44c6e2bc5d0830ad734d33877922421811da04e71";
const YEDEK_DEPO = "xfranerx53/mag-yonetim";
async function yedekUc(req, env, yol, url, origin) {
  const k = req.headers.get("X-Yedek") || "";
  const oz = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(k)))).map(b => b.toString(16).padStart(2, "0")).join("");
  const drive = !!DRIVE_OZET && oz === DRIVE_OZET;
  if (!k || (oz !== YEDEK_OZET && !drive)) return cevap({ hata: "yetkisiz" }, 403, origin);
  if (!env.GH_YEDEK) return cevap({ hata: "Sunucuda GitHub okuma jetonu yok (GH_YEDEK)." }, 501, origin);
  const H = { Authorization: "Bearer " + env.GH_YEDEK, "User-Agent": "mag-bildirim", Accept: "application/vnd.github+json" };
  if (yol === "/yedek-liste") {
    const L = [];
    for (let s = 1; s <= 10; s++) {
      const r = await fetch("https://api.github.com/repos/" + YEDEK_DEPO + "/releases?per_page=100&page=" + s, { headers: H });
      if (!r.ok) return cevap({ hata: "GitHub listesi okunamadı (" + r.status + ")" }, 502, origin);
      const R = await r.json();
      for (const x of R) if (/^yedek-/.test(x.tag_name || "") || (drive && x.tag_name === "drive-yedek")) for (const a of x.assets || []) if (!drive || DRIVE_AD.test(a.name)) L.push({ ad: a.name, id: a.id, boyut: a.size });
      if (R.length < 100) break;
    }
    return cevap({ ok: true, dosyalar: L }, 200, origin);
  }
  if (yol === "/yedek-tamam") { /* v229: ofis bilgisayarı işini bitirince haber verir -> Yönetici Paneli › Yedek durumu */
    const s = a => Math.max(0, Math.min(1e6, parseInt(url.searchParams.get(a), 10) || 0));
    const r = await fetch(DB_URL + "/ayarlar/yedekDurum/" + (drive ? "drive" : "pc") + ".json?print=silent&access_token=" + encodeURIComponent(await dbJeton(env)), { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.assign({ z: { ".sv": "timestamp" }, yeni: s("yeni"), var: s("var"), eksik: s("eksik") }, drive ? { dolu: Math.min(100, s("dolu")) } : {})) });
    return cevap({ ok: r.ok }, r.ok ? 200 : 502, origin);
  }
  const id =String(url.searchParams.get("id") || "");
  if (!/^\d{1,15}$/.test(id)) return cevap({ hata: "geçersiz id" }, 400, origin);
  if (drive) { const b = await fetch("https://api.github.com/repos/" + YEDEK_DEPO + "/releases/assets/" + id, { headers: H }), j = b.ok ? await b.json() : {}; if (!DRIVE_AD.test(j.name || "")) return cevap({ hata: "yetkisiz" }, 403, origin); }
  const r = await fetch("https://api.github.com/repos/" + YEDEK_DEPO + "/releases/assets/" + id, { headers: { ...H, Accept: "application/octet-stream" }, redirect: "manual" });
  const yer = r.headers.get("Location");
  if (!yer) return cevap({ hata: "indirme adresi alınamadı (" + r.status + ")" }, 502, origin);
  return cevap({ ok: true, url: yer }, 200, origin);
}

/* ---------------- v261: 🕘 VARDİYA (vardiya.js / vardiyaplan.js ile AYNI hesap) ----------------
   vardiya/ayar {sablon/{id}:{ad,bas,bit}, sessiz, haftalik} · vardiya/plan/{uid} {g:"12345", d1..d3, r:"ilk haftanın pazartesisi", o/{tarih}:"izin"|vardiya}.
   Saatler Türkiye saatidir (+03:00, yaz saati yok). */
const GUN_MS = 864e5, dkS = s => +s.slice(0, 2) * 60 + +s.slice(3), trIso = t => new Date(t + 3 * 3600e3).toISOString().slice(0, 10), trBas = iso => Date.parse(iso + "T00:00:00+03:00"), haftaG = D => new Date(D + 3 * 3600e3).getUTCDay() || 7;
const HMR = /^([01]\d|2[0-3]):[0-5]\d$/;
function vrdGirdi(ay, e) {
  if (!e) return null; const m = /^(\d\d:\d\d)-(\d\d:\d\d)$/.exec(e), s = m ? { ad: m[1] + "–" + m[2], bas: m[1], bit: m[2] } : ay && ay.sablon && ay.sablon[e];
  return s && HMR.test(s.bas || "") && HMR.test(s.bit || "") ? { ad: String(s.ad || e), b: dkS(s.bas), t: dkS(s.bit), bas: s.bas, bit: s.bit } : null;
}
/* D = o günün 00:00'ı (ms). O gün başlayan vardiya ya da null */
function vrdGun(plan, ay, D) {
  if (!plan) return null; const o = plan.o && plan.o[trIso(D)];
  if (o) return o === "izin" ? null : vrdGirdi(ay, o);
  const h = haftaG(D); if (!String(plan.g || "").includes(String(h))) return null;
  const L = [plan.d1, plan.d2, plan.d3].filter(Boolean); if (!L.length) return null;
  const pz = x => x - (haftaG(x) - 1) * GUN_MS, r = trBas(plan.r || ""), w = Math.round((pz(D) - pz(r || D)) / (7 * GUN_MS));
  return vrdGirdi(ay, L[((w % L.length) + L.length) % L.length]);
}
/* t anında vardiyada mı? pay = vardiya başlamadan, son = bittikten sonra kaç dk daha «vardiyada» sayılsın (mesai esneyebilir) */
function vrdOnda(plan, ay, t, pay, son) {
  const g0 = trBas(trIso(t));
  for (const D of [g0 - GUN_MS, g0, g0 + GUN_MS]) { const v = vrdGun(plan, ay, D); if (v && t >= D + (v.b - (pay || 0)) * 60e3 && t < D + (v.t + (v.t <= v.b ? 1440 : 0) + (son || 0)) * 60e3) return true; }
  return false;
}
/* v267: gece sayımının geçerli olduğu süre, t1'i içine alan gece vardiyasının BAŞLANGICINDAN sonradır (19:15); bulunamazsa t1'den 2 saat önce */
function geceBas(ay, t1) {
  const g0 = trBas(trIso(t1)); let en = 0;
  Object.keys((ay && ay.sablon) || {}).forEach(id => { const v = vrdGirdi(ay, id); if (!v || v.t > v.b) return; for (const D of [g0 - GUN_MS, g0]) { const b = D + v.b * 60e3; if (b <= t1 && t1 < D + (v.t + 1440) * 60e3 && b > en) en = b; } });
  return en || t1 - 2 * 3600e3;
}
let VRD = null, VRD_T = 0;
async function vrdOku(env) {
  if (VRD && Date.now() - VRD_T < 60e3) return VRD;
  const [ay, plan] = await Promise.all([dbIste(env, "vardiya/ayar"), dbIste(env, "vardiya/plan")]);
  VRD = { ay: ay || {}, plan: plan || {} }; VRD_T = Date.now(); return VRD;
}
const vrdIk = v => (v.b >= 17 * 60 || v.b < 5 * 60 ? "🌙 " : "☀️ ") + v.ad + " " + v.bas + "–" + v.bit;
const GUN_AD = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
/* pz haftasında kişinin vardiyası: «🌙 Gece 19:00–07:00 (Pzt–Cum)» */
function vrdHafta(plan, ay, pz) {
  const G = {}, sira = []; for (let i = 0; i < 7; i++) { const v = vrdGun(plan, ay, pz + i * GUN_MS); if (!v) continue; const k = vrdIk(v); if (!G[k]) { G[k] = []; sira.push(k); } G[k].push(i); }
  const gy = L => L.length > 2 && L[L.length - 1] - L[0] === L.length - 1 ? GUN_AD[L[0]] + "–" + GUN_AD[L[L.length - 1]] : L.map(i => GUN_AD[i]).join(", ");
  return sira.map(k => k + " (" + gy(G[k]) + ")").join(" · ");
}
/* v268: 📅 HAFTALIK VARDİYA (sahibin isteği 28.12.2026) — vardiya/ayar/haftalik === false ise hiçbiri gönderilmez.
   1) Yöneticiye «gelecek haftayı ayarlayın»: Cuma 10:00, 14:00, 18:00 · Cumartesi 10:00, 13:00, 15:30. vardiya/onay.h = gelecek Pazartesi ise (onaylandıysa) susar.
   2) Vardiyası olan herkese Cumartesi 16:00'da gelecek haftaki vardiyası. Onay yoksa 18:00'e kadar beklenir, sonra şimdiki haliyle gider.
   3) Pazar 18:00: 2'den sonra vardiyası değiştirilene yeni hali. */
const VRD_HAT = [[5, 600], [5, 840], [5, 1080], [6, 600], [6, 780], [6, 930]], URE_ROL = ["Ekstruder Operatörü", "Matbaa Operatörü", "Kesim Operatörü"];
const trGunAy = D => { const d = new Date(D + 3 * 3600e3); return d.getUTCDate() + " " + ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"][d.getUTCMonth()]; };
/* şimdi yapılacak iş: {pz: gelecek Pazartesi, h: "YYYY-AA-GG", hat: hatırlatma sırası | -1, git: "" | "onayli" (yalnız onaylıysa) | "kesin" | "degisen"} */
function vrdSira(simdi) {
  const D = trBas(trIso(simdi)), g = haftaG(D), dk = Math.floor((simdi - D) / 60e3), pz = D + (8 - g) * GUN_MS;
  return { pz, h: trIso(pz), hat: VRD_HAT.findIndex(x => x[0] === g && dk >= x[1] && dk < x[1] + 45),
    git: g === 6 && dk >= 1080 ? "kesin" : g === 6 && dk >= 960 ? "onayli" : g === 7 && dk >= 1080 && dk < 1260 ? "degisen" : "" };
}
/* hatırlatma metni: vardiya vardiya adlar + vardiyasız üretim çalışanı */
function vrdListe(K, plan, ay, pz) {
  const G = {}, yok = [], ilk = k => String(k.ad || "?").split(/\s+/)[0];
  Object.keys(K).forEach(u => { const k = K[u]; if (!k || k.onay !== true || k.kullanici === "magajan") return; if (!plan[u]) { if (URE_ROL.includes(k.rol) && k.yonetici !== true) yok.push(ilk(k)); return; }
    let v = null; for (let i = 0; i < 7 && !v; i++) v = vrdGun(plan[u], ay, pz + i * GUN_MS); const a = v ? (v.b >= 1020 || v.b < 300 ? "🌙 " : "☀️ ") + v.ad : "🏖 Çalışmıyor"; (G[a] = G[a] || []).push(ilk(k)); });
  return Object.keys(G).sort((a, b) => (a[0] === "☀" ? 0 : 1) - (b[0] === "☀" ? 0 : 1)).map(a => a + ": " + G[a].join(", ")).concat(yok.length ? ["⚠️ Vardiyası seçilmemiş: " + yok.join(", ")] : []).join("\n");
}
async function vrdZaman(env) {
  const s = vrdSira(Date.now()); if (s.hat < 0 && !s.git) return;
  const y = "vrdh:" + s.h + ":", bir = async (ad, f) => { const im = y + ad; if (await env.KV.get(im)) return; await env.KV.put(im, "1", { expirationTtl: 10 * 86400 }); try { await f(); } catch (e) { await env.KV.delete(im); throw e; } };
  const { ay, plan } = await vrdOku(env); if (ay.haftalik === false) return;
  const onayli = async () => { const o = await dbIste(env, "vardiya/onay"); return !!(o && o.h === s.h); };
  if (s.hat >= 0) await bir("y" + s.hat, async () => {
    if (await onayli()) return; const K = (await dbIste(env, "kullanicilar")) || {}, son = s.hat === VRD_HAT.length - 1;
    await yonBildir(env, K, "vrdh-" + s.h + "-" + s.hat, { t: "vardiya", ik: "📅", git: "vrd", b: (s.hat ? "⏰ " : "📅 ") + "Gelecek haftanın vardiyasını ayarlayın", m: trGunAy(s.pz) + " haftası şu an böyle:\n" + vrdListe(K, plan, ay, s.pz) + "\nDeğişmeyecekse «✓ Böyle kalsın»a dokunun." + (son ? " Onaylamazsanız 18:00’de çalışanlara bu haliyle bildirilir." : "") });
  });
  if ((s.git === "onayli" || s.git === "kesin") && !await env.KV.get(y + "c") && (s.git === "kesin" || await onayli())) await bir("c", () => vrdDagit(env, ay, plan, s, null));
  if (s.git === "degisen") await bir("d", async () => { const e = await env.KV.get(y + "m"); await vrdDagit(env, ay, plan, s, e ? JSON.parse(e) : {}); });
}
/* eski = null: herkese · nesne {uid: metin}: yalnız metni değişene */
async function vrdDagit(env, ay, plan, s, eski) {
  const K = (await dbIste(env, "kullanicilar")) || {}, M = {}, up = {}, L = [], key = "vardiya-" + s.h + (eski ? "-d" : "");
  Object.keys(plan).forEach(u => { const k = K[u]; if (!k || k.onay !== true) return; const b = vrdHafta(plan[u], ay, s.pz) || "Çalışma yok (izinlisiniz)", a = vrdHafta(plan[u], ay, s.pz - 7 * GUN_MS) || "Çalışma yok (izinlisiniz)"; M[u] = b; if (eski && eski[u] === b) return;
    const v = { t: "vardiya", ik: "🕘", b: eski ? "⚠️ Vardiyanız değişti: " + trGunAy(s.pz) + " haftası" : (a === b ? "🕘" : "⇄") + " " + trGunAy(s.pz) + " haftası vardiyanız", m: b + (eski ? "" : a === b ? "\nBu haftayla aynı." : "\nBu haftadan farklı.") };
    up["bildirim/u_" + u + "/" + key] = Object.assign({ git: "", k: "Vardiya", ku: "sistem", z: { ".sv": "timestamp" } }, v); L.push([u, v]); });
  if (!L.length) return; await env.KV.put("vrdh:" + s.h + ":m", JSON.stringify(M), { expirationTtl: 10 * 86400 }); await dbIste(env, "", "PATCH", up); const A = await aboneOku(env);
  for (const [u, v] of L) { const E = Object.keys(A).filter(e => A[e].uid === u); if (E.length) await dagit(env, E, Object.assign({ git: "", r: "", key }, v), "https://bildirim.magambalaj.com", A); }
}
/* v288: 🙋 «Vardiyaya geldim» HATIRLATMASI — çalışanlar düğmeye saatler sonra basıyordu, takip ekranı da geç gösteriyordu.
   Vardiya başladıktan 10–55 dk sonra (15 dk'lık tur), üretimde o vardiyada olup henüz basmayana BİR kez gider. Resmî tatilde gitmez (fabrika çalışıyor mu bilinmez). Kapatma: vardiya/ayar/gelHat === false (Vardiyalar › 🔔). */
const TATIL = ["01-01", "04-23", "05-01", "05-19", "07-15", "08-30", "10-29"];
function gelEksik(K, V, geldi, gelis, simdi) {
  const L = []; [0, 1].forEach(i => { const D = trBas(trIso(simdi)) - i * GUN_MS, gun = trIso(D); if (TATIL.includes(gun.slice(5))) return;
    Object.keys(K || {}).forEach(u => { const k = K[u]; if (!k || k.onay !== true || k.yonetici === true || !URE_ROL.includes(k.rol)) return;
      const w = vrdGun(V.plan[u], V.ay, D); if (!w) return; const b0 = D + w.b * 60e3, dk = (simdi - b0) / 60e3; if (dk < 10 || dk >= 55) return;
      if (((gelis || {})[gun] || {})[u] || +((geldi || {})[u] || {}).z >= b0 - 4 * 3600e3) return; L.push({ u, dilim: gun + ":" + w.b }); }); });
  return L;
}
async function gelZaman(env) {
  const simdi = Date.now(), V = await vrdOku(env); if (V.ay.gelHat === false || !Object.keys(V.plan).some(u => [0, 1].some(i => { const D = trBas(trIso(simdi)) - i * GUN_MS, w = vrdGun(V.plan[u], V.ay, D), dk = w ? (simdi - D) / 60e3 - w.b : -1; return dk >= 10 && dk < 55; }))) return;
  const [K, geldi, gelis] = await Promise.all([dbIste(env, "kullanicilar"), dbIste(env, "vardiya/geldi"), dbIste(env, "vardiya/gelis/" + trIso(simdi))]), L = gelEksik(K, V, geldi, { [trIso(simdi)]: gelis || {} }, simdi); if (!L.length) return;
  const im = "gelh:" + L[0].dilim; if (await env.KV.get(im)) return; await env.KV.put(im, "1", { expirationTtl: 3 * 86400 });
  try {
    const key = "geldim-" + trIso(simdi).replace(/-/g, "") + "-" + L[0].dilim.split(":")[1], v = { t: "vardiya", ik: "🙋", b: "🙋 Vardiyanız başladı", m: "Geldiyseniz programı açıp en üstteki yeşil «Vardiyaya geldim» düğmesine bir kez dokunun." }, up = {}, U = L.map(x => x.u);
    U.forEach(u => { up["bildirim/u_" + u + "/" + key] = Object.assign({ git: "", k: "Otomatik hatırlatma", ku: "sistem", z: { ".sv": "timestamp" } }, v); }); await dbIste(env, "", "PATCH", up);
    const A = await aboneOku(env), E = Object.keys(A).filter(e => U.includes(A[e].uid)); if (E.length) await dagit(env, E, Object.assign({ git: "", r: "", key }, v), "https://bildirim.magambalaj.com", A);
  } catch (e) { await env.KV.delete(im); throw e; }
}
/* v313: ⏸ SEÇİLMEYEN MAKİNE BEKLEMEYE ALINIR (sahibin isteği 31.12.2026: «gececiler geldi, makinelerini seçti; seçilmeyenler otomatik beklemeye alınsın»).
   v315 (sahip, 31.12.2026: «vardiya saatleriyle oto beklet varsa iptal et, vardiyaya geldim sistemi var»): SAATE BAĞLI bekletme YOK. Yalnız /vardiya-bekle isteğiyle, yani biri makinesini
   seçtiği anda bakılır: o vardiyada çalışacak HERKES makinesini seçtiyse kimsenin almadığı işler bekletilir. Gelmeyen ya da «Henüz belli değil» diyen (vardiya/geldi/{uid}.b) varsa hiçbir şey yapılmaz.
   Vardiya başı (b0) yalnız hangi ekibin geldiğini bulmak içindir: b0'dan 30 dk önce – 4 saat sonra. Bekletilen: b0'dan ÖNCE başlatılmış ve gelenlerden kimsenin devralmadığı çalışan iş.
   Giden kişinin dilimi b0'da (daha erkense o anda) biter. Aynı başlama (id+z) ikinci kez bekletilmez: biri geri alırsa sunucu üstüne gitmez. */
const URE_AS = { "Ekstruder Operatörü": "ekstruder", "Matbaa Operatörü": "baski", "Kesim Operatörü": "kesim" }, BEK_SON = 4 * 3600e3, BEK_ON = 30 * 60e3;
/* {as: {b0, U: [vardiyadakiler], var: Set(gelenler), tam}} — bekletme zamanı gelmiş bölümler */
function bekBolum(K, V, geldi, simdi, yalniz) {
  const G = {}, g = u => (geldi || {})[u] || {};
  [0, 1].forEach(i => { const D = trBas(trIso(simdi)) - i * GUN_MS;
    Object.keys(K || {}).forEach(u => { const k = K[u], as = k && URE_AS[k.rol]; if (!as || k.onay !== true || k.yonetici === true || (yalniz && as !== yalniz)) return;
      const w = vrdGun(V.plan[u], V.ay, D); if (!w) return; const b0 = D + w.b * 60e3; if (simdi < b0 - BEK_ON || simdi >= b0 + BEK_SON) return;
      if (!G[as] || b0 > G[as].b0) G[as] = { b0, U: [] }; if (G[as].b0 === b0) G[as].U.push(u); }); });
  Object.keys(G).forEach(as => { const x = G[as], gel = u => +g(u).z >= x.b0 - (x.U.includes(u) ? 4 * 3600e3 : 0) && +g(u).z <= simdi + 60e3; /* öbür vardiyadan olan yalnız b0'dan sonra bastıysa sayılır (geç basan gündüzcü «gece geldi» sanılmasın) */
    x.var = new Set(Object.keys(K).filter(u => K[u] && URE_AS[K[u].rol] === as && gel(u))); x.tam = x.U.every(u => gel(u) && g(u).b !== true);
    if (!x.var.size || !x.tam) delete G[as]; });
  return G;
}
/* bölümde bekletilecek işler: [{id, e, as, bas}] (fabrika.js calisiyorMu ile aynı «çalışıyor» tanımı) */
function bekIs(IS, as, x) {
  return Object.keys(IS || {}).map(id => { const e = IS[id], b = e && e.bas && e.bas[as], l = e && e.log && e.log[as]; if (!b || !b.uid || e.aktarildi || e.iptal || !(+b.z > 0) || (l && +l.zaman >= +b.z)) return null;
    if (!(e.asama === as || b.er === true) || +b.z >= x.b0 || x.var.has(b.uid)) return null; return { id, e, as, bas: b }; }).filter(Boolean);
}
async function vardiyaBekle(env, yalniz) {
  const simdi = Date.now(), V = await vrdOku(env), gercek = o => Object.fromEntries(Object.entries(o || {}).filter(x => !x[0].startsWith("zz-"))), yakin = Object.keys(V.plan).some(u => [0, 1].some(i => { const D = trBas(trIso(simdi)) - i * GUN_MS, w = vrdGun(V.plan[u], V.ay, D), f = w ? simdi - D - w.b * 60e3 : -1; return f >= -BEK_ON && f < BEK_SON; }));
  if (!yakin) return { ok: true, n: 0 };
  const [K, geldi] = await Promise.all([dbIste(env, "kullanicilar"), dbIste(env, "vardiya/geldi")]), G = bekBolum(gercek(K), V, geldi, simdi, yalniz) /* zz- = canlı sınama hesapları, karara karışmaz */, AS = Object.keys(G); if (!AS.length) return { ok: true, n: 0 };
  const j = encodeURIComponent(await dbJeton(env)), IS = {}; /* erken başlamış iş önceki aşamada durur: üç aşama da okunur */
  await Promise.all(["ekstruder", "baski", "kesim"].map(async a => { const r = await fetch(DB_URL + "/isEmirleri.json?orderBy=" + encodeURIComponent('"asama"') + "&equalTo=" + encodeURIComponent('"' + a + '"') + "&access_token=" + j); if (!r.ok) throw new Error("isEmirleri okunamadı (" + r.status + ")"); Object.assign(IS, await r.json() || {}); }));
  let n = 0; const ilk = k => String(k || "?").replace(/\s*\([^)]*\)$/, "").split(/\s+/)[0];
  for (const as of AS) { const x = G[as], L = [];
    for (const q of bekIs(IS, as, x)) {
      const im = "vbek:" + q.id + ":" + as + ":" + q.bas.z; if (await env.KV.get(im)) continue;
      const t = await dbIste(env, "isEmirleri/" + q.id + "/bas/" + as); if (!t || +t.z !== +q.bas.z || t.uid !== q.bas.uid) continue; /* arada devralındı */
      await env.KV.put(im, "1", { expirationTtl: 3 * 86400 });
      const key = "-V" + (+q.bas.z).toString(36) + "-" + as, up = {}, /* anahtar başlamaya bağlı: iki istek aynı anda gelirse üst üste yazılır, çift kayıt olmaz */ dil = { z0: +q.bas.z, z1: Math.min(simdi, x.b0), uid: q.bas.uid, k: String(q.bas.k || "?").slice(0, 100), n: "b" }; if (q.bas.v) dil.v = q.bas.v;
      up["isEmirleri/" + q.id + "/bas/" + as] = null; up["isEmirleri/" + q.id + "/calis/" + as + "/" + key] = dil; up["isHareket/" + q.id + "/" + key] = { tur: "kapali", kim: "Otomatik (vardiya değişimi)", uid: "sistem", zaman: { ".sv": "timestamp" } };
      try { await dbIste(env, "", "PATCH", up); } catch (er) { await env.KV.delete(im); throw er; } L.push(q); n++;
    }
    if (!L.length) continue;
    /* 🔔 listelerine yazılır, telefon çaldırılmaz (her vardiya değişiminde olabilir) */
    const M = L.map(q => { const m = MAK_AD[(q.e.mak || {})[as]]; return (m ? m[1] + ": " : "") + (q.e.no || "?") + " · " + (q.e.musteri || "-") + " (" + ilk(q.bas.k) + ")"; }).join("\n"), key = "vbek-" + trIso(simdi).replace(/-/g, "") + "-" + as + "-" + Math.floor(simdi / 60e3), up = {};
    up["bildirim/yon/" + key] = { t: "vardiya", ik: "⏸", git: "uretim", b: "⏸ Seçilmeyen makine beklemeye alındı", m: M, k: "Otomatik", ku: "sistem", z: { ".sv": "timestamp" } };
    [...new Set(L.map(q => q.bas.uid))].filter(u => K[u] && K[u].onay === true && K[u].yonetici !== true).forEach(u => { up["bildirim/u_" + u + "/" + key] = { t: "vardiya", ik: "⏸", git: "uretim", b: "⏸ Seçilmeyen makine beklemeye alındı", m: "Makine hâlâ çalışıyorsa programda işe dokunup «▶ Başladım» deyin.", k: "Otomatik", ku: "sistem", z: { ".sv": "timestamp" } }; });
    await dbIste(env, "", "PATCH", up);
  }
  return { ok: true, n };
}
/* v316: 🌙 ARKADAN GELEN YOKSA (sahip, 01.01.2027: «izin vermiştik, vardiyaya gelen olmadığı için açık bırakıp gitmişler; çare bul»).
   v315'teki kural durur: bölümde BİRİ geldiyse saate bakıp iş bekletilmez. Burası yalnız bölüme HİÇ KİMSE gelmediği durumdur. İşi yürüten kişinin vardiyası e1'de bittiyse:
   a) e1'den 20–5 dk önce, arkadan vardiya yoksa (hafta sonu, izin, resmî tatil) çalışana «giderken makineyi kapatıp ⏸ Beklet» hatırlatması.
   b) e1'den sonra kimse gelmediyse iş beklemeye alınır: planda kimse yoksa 30 dk, resmî tatilse 1 saat, planda olup gelen yoksa 2 saat sonra. Dilim e1'de (kişi mesaiye kalıp işaret koyduysa son işaretinde) biter.
   c) biri geldi ama bu makineyi kimse almadıysa (gelmeyen biri de varsa) bekletilmez; 2 saat sonra yöneticinin 🔔 listesine bir kez yazılır.
   «Geldi» = bölümden biri «Vardiyaya geldim» dedi ya da başka biri e1'den sonra iş başlattı. */
const SON_ON = [20, 5], SON_ARA = 5 * 3600e3;
/* kişinin t'den önce biten son vardiyasının bitişi ve t'de vardiyada mı: {e1, sonra: süren vardiyanın bitişi | 0} */
function vrdBit(plan, ay, t) {
  const g0 = trBas(trIso(t)); let e1 = 0, sonra = 0;
  for (let i = 0; i <= 4; i++) { const D = g0 - i * GUN_MS, w = vrdGun(plan, ay, D); if (!w) continue; const a = D + w.b * 60e3, b = D + (w.t + (w.t <= w.b ? 1440 : 0)) * 60e3; if (b <= t) e1 = Math.max(e1, b); else if (a <= t) sonra = b; }
  return { e1, sonra };
}
/* e1'de işi devralması beklenenler: {bek: [planı olan], tatil: [resmî tatile denk gelen]} */
function arkadan(K, V, as, e1) {
  const bek = [], tatil = [], g0 = trBas(trIso(e1));
  Object.keys(K).forEach(u => { const k = K[u]; if (!k || URE_AS[k.rol] !== as || k.onay !== true || k.yonetici === true) return;
    for (const D of [g0 - GUN_MS, g0]) { const w = vrdGun(V.plan[u], V.ay, D); if (w && Math.abs(D + w.b * 60e3 - e1) <= 3 * 3600e3) return void (TATIL.includes(trIso(D).slice(5)) ? tatil : bek).push(u); } });
  return { bek, tatil };
}
const calisanMi = (e, as) => { const b = e && e.bas && e.bas[as], l = e && e.log && e.log[as]; return b && b.uid && +b.z > 0 && !e.aktarildi && !e.iptal && !(l && +l.zaman >= +b.z) && (e.asama === as || b.er === true) ? b : null; };
/* [{is:"hatirlat"|"beklet"|"sor", id, e, as, bas, z1}] */
function sonIs(K, V, geldi, IS, simdi) {
  const R = [], g = u => +((geldi || {})[u] || {}).z || 0;
  Object.keys(IS || {}).forEach(id => Object.values(URE_AS).forEach(as => {
    const e = IS[id], b = calisanMi(e, as); if (!b || !V.plan[b.uid]) return; const { e1, sonra } = vrdBit(V.plan[b.uid], V.ay, simdi), q = { id, e, as, bas: b };
    if (sonra) { const k = (sonra - simdi) / 60e3; if (k <= SON_ON[0] && k > SON_ON[1] && !arkadan(K, V, as, sonra).bek.length) R.push(Object.assign({ is: "hatirlat", z1: sonra }, q)); return; } /* kendisi şu an vardiyada */
    if (!e1 || +b.z >= e1 || simdi >= e1 + SON_ARA || g(b.uid) > e1) return;
    const A = arkadan(K, V, as, e1), X = A.bek.concat(A.tatil), yeni = Object.values(IS).some(x => { const c = x && x.bas && x.bas[as]; return c && c.uid !== b.uid && +c.z >= e1; });
    const geldiMi = yeni || Object.keys(K).some(u => u !== b.uid && K[u] && URE_AS[K[u].rol] === as && g(u) >= e1 - (X.includes(u) ? 4 * 3600e3 : 0));
    const t = e.tik && e.tik[as], son = Math.max(e1, ...Object.values(t || {}).map(x => (x && +x.zaman) || 0)), gec = simdi - son;
    if (geldiMi) { if (gec >= 2 * 3600e3) R.push(Object.assign({ is: "sor", z1: e1 }, q)); return; }
    if (gec >= (A.bek.length ? 120 : A.tatil.length ? 60 : 30) * 60e3) R.push(Object.assign({ is: "beklet", z1: Math.min(simdi, son) }, q));
  }));
  return R;
}
async function sonZaman(env) {
  const simdi = Date.now(), V = await vrdOku(env), gercek = o => Object.fromEntries(Object.entries(o || {}).filter(x => !x[0].startsWith("zz-")));
  if (!Object.values(V.plan).some(p => { const { e1, sonra } = vrdBit(p, V.ay, simdi), k = (sonra - simdi) / 60e3; return (e1 && simdi >= e1 + 30 * 60e3 && simdi < e1 + SON_ARA) || (sonra && k <= SON_ON[0] && k > SON_ON[1]); })) return;
  const j = encodeURIComponent(await dbJeton(env)), IS = {};
  await Promise.all(["ekstruder", "baski", "kesim"].map(async a => { const r = await fetch(DB_URL + "/isEmirleri.json?orderBy=" + encodeURIComponent('"asama"') + "&equalTo=" + encodeURIComponent('"' + a + '"') + "&access_token=" + j); if (!r.ok) throw new Error("isEmirleri okunamadı (" + r.status + ")"); Object.assign(IS, await r.json() || {}); }));
  if (!Object.values(IS).some(e => Object.values(URE_AS).some(as => calisanMi(e, as)))) return;
  const [K0, geldi] = await Promise.all([dbIste(env, "kullanicilar"), dbIste(env, "vardiya/geldi")]), K = gercek(K0), ilk = k => String(k || "?").replace(/\s*\([^)]*\)$/, "").split(/\s+/)[0], gun = trIso(simdi).replace(/-/g, "");
  const satir = q => { const m = MAK_AD[(q.e.mak || {})[q.as]]; return (m ? m[1] + ": " : "") + (q.e.no || "?") + " · " + (q.e.musteri || "-") + " (" + ilk(q.bas.k) + ")"; }, B = [], S = [], H = {};
  for (const q of sonIs(K, V, geldi, IS, simdi)) {
    const im = (q.is === "beklet" ? "vbek:" : q.is + ":") + q.id + ":" + q.as + ":" + q.bas.z + (q.is === "hatirlat" ? ":" + q.z1 : ""); if (await env.KV.get(im)) continue;
    if (q.is === "beklet") {
      const t = await dbIste(env, "isEmirleri/" + q.id + "/bas/" + q.as); if (!t || +t.z !== +q.bas.z || t.uid !== q.bas.uid) continue;
      await env.KV.put(im, "1", { expirationTtl: 5 * 86400 }); const key = "-V" + (+q.bas.z).toString(36) + "-" + q.as, up = {}, dil = { z0: +q.bas.z, z1: q.z1, uid: q.bas.uid, k: String(q.bas.k || "?").slice(0, 100), n: "b" }; if (q.bas.v) dil.v = q.bas.v;
      up["isEmirleri/" + q.id + "/bas/" + q.as] = null; up["isEmirleri/" + q.id + "/calis/" + q.as + "/" + key] = dil; up["isHareket/" + q.id + "/" + key] = { tur: "kapali", kim: "Otomatik (vardiyaya gelen yok)", uid: "sistem", zaman: { ".sv": "timestamp" } };
      try { await dbIste(env, "", "PATCH", up); } catch (er) { await env.KV.delete(im); throw er; } B.push(q);
    } else { await env.KV.put(im, "1", { expirationTtl: 5 * 86400 }); if (q.is === "sor") S.push(q); else (H[q.bas.uid] = H[q.bas.uid] || []).push(q); }
  }
  const up = {}, dk = Math.floor(simdi / 60e3), yaz = (yol, v) => up["bildirim/" + yol] = Object.assign({ t: "vardiya", git: "uretim", k: "Otomatik", ku: "sistem", z: { ".sv": "timestamp" } }, v);
  if (B.length) { yaz("yon/vson-" + gun + "-" + dk, { ik: "⏸", b: "⏸ Vardiyaya gelen yok, iş beklemeye alındı", m: B.map(satir).join("\n") });
    [...new Set(B.map(q => q.bas.uid))].filter(u => K[u] && K[u].onay === true && K[u].yonetici !== true).forEach(u => yaz("u_" + u + "/vson-" + gun + "-" + dk, { ik: "⏸", b: "⏸ İşiniz beklemeye alındı", m: "Sizden sonra gelen olmadı. Makine hâlâ çalışıyorsa programda işe dokunup «▶ Başladım» deyin." })); }
  if (S.length) yaz("yon/vsor-" + gun + "-" + dk, { ik: "❓", b: "❓ Bu makineyi kimse devralmadı", m: S.map(satir).join("\n") + "\nMakine kapalıysa işe dokunup «⏸ Beklet» deyin." });
  const U = Object.keys(H).filter(u => K[u] && K[u].onay === true), key = "vgit-" + gun + "-" + dk, hv = u => ({ t: "vardiya", ik: "🌙", git: "uretim", b: "🌙 Çıkarken makineyi açık bırakmayın", m: "Sizden sonra vardiya görünmüyor. Makineyi kapatınca programda «⏸ Beklet» deyin: " + H[u].map(q => q.e.no || "?").join(", ") });
  U.forEach(u => yaz("u_" + u + "/" + key, hv(u))); if (Object.keys(up).length) await dbIste(env, "", "PATCH", up);
  if (U.length) { const A = await aboneOku(env); for (const u of U) { const E = Object.keys(A).filter(e => A[e].uid === u); if (E.length) await dagit(env, E, Object.assign({ r: "", key }, hv(u)), "https://bildirim.magambalaj.com", A); } }
}
/* yöneticilerin 🔔 listesine yazar ve telefonlarına yollar */
async function yonBildir(env, K, key, v) {
  await dbIste(env, "bildirim/yon/" + key, "PUT", Object.assign({ k: "Otomatik hatırlatma", ku: "sistem", z: { ".sv": "timestamp" } }, v));
  const A = await aboneOku(env), E = Object.keys(A).filter(e => { const k = K[A[e].uid]; return k && k.onay === true && k.yonetici === true; });
  if (E.length) await dagit(env, E, { b: v.b, m: v.m.slice(0, 900), ik: v.ik, git: v.git, r: "", key, t: v.t }, "https://bildirim.magambalaj.com", A);
}

/* ---------------- v269: 📋 İŞ PLANI BOŞ (isplan.js) — hafta içi 17:00, yalnız yöneticilere ----------------
   isPlan/mak/{makine}/{vardiya}=uid. Kişi verilmiş ama sırasında hiç açık iş olmayan makineler sayılır. Plan hiç kullanılmıyorsa gönderilmez. */
const MAK_AD = { "eks-kunghsing-yeni": ["ekstruder", "Yeni Kung Hsing"], "eks-kunghsing-eski": ["ekstruder", "Eski Kung Hsing"], "eks-f2-ldpe": ["ekstruder", "F2 LDPE"], "eks-adaplasmak-aba": ["ekstruder", "Adaplasmak ABA"], "matbaa-buyuk": ["baski", "Büyük Matbaa"], "matbaa-kucuk": ["baski", "Küçük Matbaa"], "kesim-rollomatic-atlet": ["kesim", "Roll-o-matic"], "kesim-eminis-atlet": ["kesim", "Eminiş"], "kesim-esmak-torba": ["kesim", "Esmak"], "kesim-hemingstone-kulplu": ["kesim", "Hemingstone"] };
function planBos(PM, IS, K) {
  const SR = ["etiket", "ekstruder", "baski", "kesim"], ilk = u => String((K[u] || {}).ad || "?").split(/\s+/)[0];
  return Object.keys(PM || {}).filter(m => MAK_AD[m]).map(m => { const as = MAK_AD[m][0], U = [...new Set(Object.values(PM[m] || {}))].filter(u => K[u] && K[u].onay === true);
    const var_ = Object.values(IS || {}).some(e => e && !e.aktarildi && !e.iptal && e.mak && e.mak[as] === m && SR.indexOf(e.asama) >= 0 && SR.indexOf(e.asama) <= SR.indexOf(as)); return U.length && !var_ ? MAK_AD[m][1] + " (" + U.map(ilk).join(", ") + ")" : ""; }).filter(Boolean);
}
async function planZaman(env) {
  const gun = trGun(), D = trBas(gun), dk = Math.floor((Date.now() - D) / 60e3); if (haftaG(D) > 5 || dk < 1020 || dk > 1080) return;
  const im = "planbos:" + gun; if (await env.KV.get(im)) return; await env.KV.put(im, "1", { expirationTtl: 3 * 86400 });
  try {
    const PM = await dbIste(env, "isPlan/mak"); if (!PM) return; const j = encodeURIComponent(await dbJeton(env)), r = await fetch(DB_URL + "/isEmirleri.json?orderBy=" + encodeURIComponent('"eklenmeTarihi"') + "&limitToLast=300&access_token=" + j); if (!r.ok) throw new Error("isEmirleri okunamadı (" + r.status + ")");
    const K = (await dbIste(env, "kullanicilar")) || {}, L = planBos(PM, await r.json(), K); if (!L.length) return;
    await yonBildir(env, K, "planbos-" + gun, { t: "is", ik: "📋", git: "plan", b: "📋 " + L.length + " makinenin iş planı boş", m: "Sırada iş yok: " + L.join(", ") + ".\nGece vardiyası gelmeden iş sırasını yazmak için dokunun." });
  } catch (e) { await env.KV.delete(im); throw e; }
}

/* ---------------- v268: ⚙️ UNUTULMASIN — ayarlanması / karar verilmesi gerekenler (yalnız yöneticilere) ----------------
   Hafta içi 10:30'da, yalnız eksik varsa. Pazartesi haftalık olanlar da eklenir. Program tarafındaki karşılığı: eksik.js (Yönetici Paneli › Özet). Hepsi tamamsa bildirim gitmez. */
function ekListe(v, simdi, pzt) {
  const K = v.kul || {}, P = v.plan || {}, L = [], ad = k => String(k.ad || "?").split(/\s+/)[0], kis = U => U.slice(0, 5).map(u => ad(K[u])).join(", ") + (U.length > 5 ? "…" : ""), U = Object.keys(K).filter(u => K[u] && K[u].kullanici !== "magajan");
  const o = U.filter(u => K[u].onay !== true); if (o.length) L.push("👤 " + o.length + " yeni hesap onayınızı bekliyor: " + kis(o));
  const ip = Object.values(v.ipt || {}).filter(e => e && e.iptalIst && !e.iptal && !e.aktarildi && simdi - (+e.iptalIst.z || 0) > 3600e3); if (ip.length) L.push("❌ " + ip.length + " iptal bildirimi kararınızı bekliyor: " + ip.slice(0, 4).map(e => e.no).join(", "));
  const vy = U.filter(u => K[u].onay === true && URE_ROL.includes(K[u].rol) && K[u].yonetici !== true && !P[u]); if (vy.length) L.push("🕘 Vardiyası seçilmemiş: " + kis(vy));
  const ts = Object.values(v.ur || {}).filter(u => u && u.durum === "sevk_edildi" && simdi - (+u.irsaliyeTarihi || simdi) > GUN_MS); if (ts.length) L.push("✅ " + ts.length + " teslim bir günden uzun süredir onayınızı bekliyor");
  if (pzt) {
    const T = new Set(v.tel || []), ty = U.filter(u => K[u].onay === true && !T.has(u)); if (ty.length) L.push("📵 Telefonunda bildirim açık değil: " + kis(ty));
    const S = Object.values(v.stk || {}).filter(Boolean); if (S.length && !S.some(x => x.min && Object.values(x.min).some(n => +n > 0))) L.push("📦 Stokta kritik seviye girilmemiş; malzeme azalınca uyarı gelmez");
    if (!v.bak) L.push("🛠 Makinelerin bakım listesi eklenmemiş");
    const O = v.otr || {}, sn = u => Math.max(0, ...Object.values(O[u] || {}).map(x => (x && +x.son) || 0)), gy = U.filter(u => K[u].onay === true && simdi - sn(u) > 5 * GUN_MS); if (gy.length) L.push("📱 5 gündür programı açmayan: " + kis(gy));
    const bk = Object.values(v.is || {}).filter(e => e && !e.aktarildi && !e.iptal && ["ekstruder", "baski", "kesim", "depo"].includes(e.asama)).map(e => [e.no, Math.floor((simdi - Math.max(+e.asamaT || 0, +e.eklenmeTarihi || 0, ...Object.values(e.log || {}).map(l => (l && +l.zaman) || 0))) / GUN_MS)]).filter(x => x[1] >= 7).sort((a, b) => b[1] - a[1]); if (bk.length) L.push("⏳ " + bk.length + " iş bir haftadan uzundur aynı bölümde (en eski " + bk[0][0] + ", " + bk[0][1] + " gün)");
  }
  return L;
}
async function ekZaman(env) {
  const simdi = Date.now(), gun = trGun(), D = trBas(gun), g = haftaG(D), dk = Math.floor((simdi - D) / 60e3); if (g > 5 || dk < 630 || dk > 690) return;
  const im = "eksik:" + gun; if (await env.KV.get(im)) return;
  if (((await dbIste(env, "ayarlar/sabahOzet")) || {}).acik !== false) return; /* v281: aynı liste sabah özetinin içinde; yalnız sabah özeti kapalıysa ayrıca gider */
  await env.KV.put(im, "1", { expirationTtl: 3 * 86400 });
  try {
    const j = encodeURIComponent(await dbJeton(env)), q = async (y, p) => { const r = await fetch(DB_URL + "/" + y + ".json?" + p + "&access_token=" + j); if (!r.ok) throw new Error(y + " okunamadı (" + r.status + ")"); return r.json(); };
    const pzt = g === 1, [kul, V, ipt, ur, A, stk, bak, otr, is] = await Promise.all([dbIste(env, "kullanicilar"), vrdOku(env), q("isEmirleri", "orderBy=" + encodeURIComponent('"iptalIst/z"') + "&startAt=1"), dbIste(env, "urunler"), pzt ? aboneOku(env) : null, pzt ? dbIste(env, "stokKalem") : null, pzt ? q("makineBakim", "shallow=true") : null, pzt ? dbIste(env, "oturum") : null, pzt ? q("isEmirleri", "orderBy=" + encodeURIComponent('"eklenmeTarihi"') + "&limitToLast=300") : null]);
    const L = ekListe({ kul, plan: V.plan, ipt, ur, tel: A ? Object.values(A).map(a => a.uid) : [], stk, bak, otr, is }, simdi, pzt); if (!L.length) return;
    await yonBildir(env, kul || {}, "eksik-" + gun, { t: "eksik", ik: "⚙️", git: "pano", b: "⚙️ Unutulmasın: " + L.length + " konu sizi bekliyor", m: L.join("\n") });
  } catch (e) { await env.KV.delete(im); throw e; }
}

/* ---------------- v222: 📋 STOK SAYIMI HATIRLATMASI ----------------
   Cloudflare zamanlayıcısı 15 dakikada bir «scheduled» çağırır (bildirim-yayinla kurar). Ayar: ayarlar/stokSayim
   {acik, gun:"5" (1 Pzt … 7 Paz, birden çok olabilir «15»), saat:"09:00", tekrar:"15:00" ya da ""}; yoksa Cuma 09:00 / 15:00.
   v261: gece:{acik, gun:"5", saat:"22:00", tekrar:"02:00"} ikinci dilim (gece vardiyası); ikinci saat birinciden küçükse ERTESİ güne sayılır.
   v266: fabrika Pazartesi 08:00 – Cumartesi 08:00 çalışır → gece sayımı CUMA 22:00, tekrar Cumartesi 02:00.
   Dilim: sl "g" gündüz · "n" gece. Gece sayımı, gece vardiyasının başlangıcından (geceBas) sonra yapılırsa geçerlidir (gündüz yapılan sayım geceyi kapatmaz).
   tur 1 = ilk bildirim (herkese) · 2 = ikinci hatırlatma (yalnız saymayan bölümün çalışanları + ofise özet) · 3 = yönetici «Şimdi hatırlat» dedi.
   Vardiyası tanımlı kişiye YALNIZ o anda vardiyadaysa gider.
   Kişinin programındaki 🔔 listesine (bildirim/u_<uid>) yazılır; kayıtlı telefonu varsa telefona da gider. Anahtar güne bağlı: iki kez çalışsa da tek bildirim. */
const SAY_ROL = { "Ekstruder Operatörü": "ekstruder", "Matbaa Operatörü": "baski", "Kesim Operatörü": "kesim", "Sevkiyat Sorumlusu": "sevk" };
const SAY_AD = { ekstruder: "Ekstruder", baski: "Matbaa", kesim: "Kesim", sevk: "Sevkiyat", yon: "Yönetici (hammadde)" }; /* v243: hammaddeyi (granül) YALNIZ yönetici sayar */
const SAY_NE = { sevk: "Streç filmleri, boş streç kolilerini ve masuraları" }; /* v276: satış ürünlerindeki STREÇ FİLM de sevkiyatın sayımında (sahibin isteği 28.12.2026) */
const SAY_GECE = ["ekstruder", "baski", "kesim"]; /* vardiya planı girilmemişse gece sayması beklenen bölümler */
const SAY_GEC = 3 * 60; /* saat kaçarsa en çok bu kadar dakika sonra yine gönderilir */
function sayAyar(v) {
  v = v || {}; const hm = (s, y) => HMR.test(s || "") ? s : y, gn = (g, y) => /^[1-7]{1,7}$/.test(g || "") ? g : y, n = v.gece;
  return { acik: v.acik !== false, gun: gn(v.gun, "5"), saat: hm(v.saat, "09:00"), tekrar: v.tekrar === "" ? "" : hm(v.tekrar, "15:00"),
    gece: n && n.acik !== false && gn(n.gun, "") && hm(n.saat, "") ? { gun: n.gun, saat: n.saat, tekrar: hm(n.tekrar, "") } : null };
}
/* bugün ve dün başlayan sayım dilimleri */
function sayDilim(a, simdi) {
  const g0 = trBas(trIso(simdi)), L = []; if (!a.acik) return L;
  [["g", a], ["n", a.gece]].forEach(([sl, x]) => { if (!x) return;
    [0, 1].forEach(i => { const D = g0 - i * GUN_MS; if (!x.gun.includes(String(haftaG(D)))) return;
      const s = dkS(x.saat), t = x.tekrar ? dkS(x.tekrar) : null, t1 = D + s * 60e3; L.push({ sl, gun: trIso(D), bas: sl === "n" ? t1 - 2 * 3600e3 : D, t1, t2: t === null ? 0 : D + (t + (t <= s ? 1440 : 0)) * 60e3 }); }); });
  return L;
}
/* şimdi gönderilmesi gerekenler: [{…dilim, tur}] */
function sayTur(a, simdi) {
  const G = SAY_GEC * 60e3;
  return sayDilim(a, simdi).map(d => Object.assign({ tur: d.t2 && simdi >= d.t2 ? (simdi < d.t2 + G ? 2 : 0) : simdi >= d.t1 && simdi < d.t1 + G ? 1 : 0 }, d)).filter(d => d.tur);
}
/* kime ne yazılacak: {L:[{uidler, b, m, ik, tel}], bek:[beklenen bölümler]} — K kullanicilar, S stokSayim (bölümün son sayımı), d dilim, V vardiya {ay, plan} */
function sayPlan(tur, K, S, d, V, simdi) {
  S = S || {}; d = d || {}; V = V || {}; const n = d.sl === "n", P = V.plan || {}, onda = u => !P[u] || vrdOnda(P[u], V.ay, simdi, 0);
  const bas = n && d.t1 ? geceBas(V.ay, d.t1) : d.bas, bitti = b => !!(S[b] && +S[b].z >= bas), G = {};
  Object.keys(K || {}).forEach(u => {
    const k = K[u]; if (!k || k.onay !== true || k.kullanici === "magajan") return;
    const iz = (k.izin && typeof k.izin.stok === "boolean") ? k.izin.stok : undefined, b = k.yonetici === true ? null : SAY_ROL[k.rol];
    const t = b ? (iz === false ? "" : b) : k.yonetici === true ? "yon" : iz === false ? "" : (iz === true || ["Depo Görevlisi", "Muhasebe"].includes(k.rol)) ? "ofis" : "";
    if (t) (G[t] = G[t] || []).push(u);
  });
  /* vardiya süzgeci: planı olan yalnız vardiyadaysa. Gece, bölümde vardiyası tanımlı biri varsa tanımsızlara gitmez. «Şimdi hatırlat»ta o an kimse yoksa bölümün hepsine. */
  Object.keys(G).forEach(t => { if (t === "yon") return; const hep = G[t], tanimli = hep.some(u => P[u]);
    let L = hep.filter(onda); if (n && tanimli) L = L.filter(u => P[u]);
    /* v265: sayım gecesi kimsenin «çalıştığı gün» değilse (sayım, vardiyası olmayan bir geceye konmuşsa) o haftanın gececilerine gider; izinli olana gitmez */
    if (n && tanimli && !L.length) L = hep.filter(u => P[u] && vrdOnda(Object.assign({}, P[u], { g: "1234567" }), V.ay, simdi, 0)); if (n && !tanimli && !SAY_GECE.includes(t)) L = []; if (tur === 3 && !L.length && (!n || SAY_GECE.includes(t))) L = hep; G[t] = L; });
  const bek = Object.keys(SAY_AD).filter(b => n ? b !== "yon" && (G[b] || []).length : true), eksik = bek.filter(b => !bitti(b));
  const L = [], ek = (t, b, m, ik, tel) => { if (G[t] && G[t].length) L.push({ uidler: G[t], b, m, ik, tel: tel !== false }); }, bu = n ? "bu geceki" : "bugünkü";
  eksik.forEach(b => {
    if (b === "yon") return;
    if (tur === 1) ek(b, n ? "🌙 Bu gece stok sayımı var" : "📋 Bugün stok sayımı günü", (SAY_NE[b] || SAY_AD[b] + " bölümünün malzemelerini") + " sayıp programa yazın. Buraya dokununca sayım açılır.", n ? "🌙" : "📋");
    else ek(b, "⏰ Stok sayımı bekleniyor", (SAY_NE[b] ? (n ? "Bu geceki" : "Bugünkü") + " streç malzemesi sayımı" : SAY_AD[b] + " bölümünün " + bu + " sayımı") + " henüz yapılmadı. Buraya dokununca sayım açılır.", "⏰");
  });
  const adL = eksik.map(b => SAY_AD[b]).join(", "), sayan = bek.filter(bitti).map(b => SAY_AD[b] + (S[b].kim ? " (" + String(S[b].kim).replace(/\s*\([^)]*\)$/, "") + ")" : "")).join(", ");
  if (n) { /* gece: ofise ve yöneticiye telefon çalmaz; yalnız ikinci turda programdaki 🔔 listesine özet yazılır */
    if (tur === 2 && bek.length) ek("yon", eksik.length ? "⏰ Gece sayımı eksik: " + adL : "✅ Gece sayımı tamamlandı", (sayan ? "Sayan: " + sayan + ". " : "") + (eksik.length ? "Vardiyadakilere yeniden hatırlatıldı." : ""), eksik.length ? "⏰" : "✅", false);
  } else if (tur === 1) {
    ["ofis", "yon"].forEach(t => ek(t, "📋 Bugün stok sayımı günü", (t === "yon" && !bitti("yon") ? "Hammadde (granül) sayımı sizde: buraya dokununca açılır. " : "") + (eksik.length ? "Sayımı beklenenler: " + adL + ". " : "Bütün bölümler bugün saydı ✓ ") + "Bölümü olmayan kalemleri ofis ve depo sayar.", "📋"));
  } else if (tur === 3) { if (!bitti("yon")) ek("yon", "⏰ Hammadde (granül) sayımı bekleniyor", "Bu sayımı yalnız yöneticiler yapar. Buraya dokununca sayım açılır.", "⏰"); }
  else if (tur === 2) ["ofis", "yon"].forEach(t => ek(t, eksik.length ? "⏰ Stok sayımı eksik: " + adL : "✅ Stok sayımı tamamlandı", (sayan ? "Sayan: " + sayan + ". " : "") + (eksik.length ? "Saymayan bölümün çalışanlarına yeniden hatırlatıldı." : "") + (t === "yon" && !bitti("yon") ? " Hammadde (granül) sayımı sizde." : ""), eksik.length ? "⏰" : "✅"));
  return { L, bek };
}
async function sayHatirlat(env, tur, kim, yalniz, d) {
  const simdi = Date.now(), gun0 = trGun();
  const [K0, S, V, ayar] = await Promise.all([dbIste(env, "kullanicilar"), dbIste(env, "stokSayim"), vrdOku(env), d ? null : dbIste(env, "ayarlar/stokSayim")]);
  /* elle hatırlatma / deneme: sürmekte olan dilim, yoksa bugün */
  if (!d) d = sayDilim(sayAyar(ayar), simdi).filter(x => simdi >= x.bas && simdi < (x.sl === "n" ? x.t1 + 12 * 3600e3 : x.bas + GUN_MS)).sort((a, b) => b.bas - a.bas)[0] || { sl: "g", gun: gun0, bas: trBas(gun0) };
  const K = yalniz ? (K0[yalniz] ? { [yalniz]: Object.assign({}, K0[yalniz], { kullanici: "deneme" }) } : {}) : K0, { L, bek } = sayPlan(tur, K, S, d, yalniz ? {} : V, simdi);
  const key = "sayim-" + d.gun.replace(/-/g, "") + "-" + (tur === 3 ? "e" + Math.floor(simdi / 1000) : (d.sl === "n" ? "n" : "") + tur), up = {}; let kisi = 0, tel = 0;
  L.forEach(x => x.uidler.forEach(u => { kisi++; up["bildirim/u_" + u + "/" + key] = { t: "sayim", b: x.b, m: x.m, ik: x.ik, git: "sayim", k: kim || "Otomatik hatırlatma", ku: "sistem", z: { ".sv": "timestamp" } }; }));
  if (kisi) {
    await dbIste(env, "", "PATCH", up);
    const A = await aboneOku(env);
    for (const x of L) { const E = x.tel ? Object.keys(A).filter(e => x.uidler.includes(A[e].uid)) : []; if (E.length) tel += await dagit(env, E, { b: x.b, m: x.m, ik: x.ik, git: "sayim", r: "", key, t: "sayim" }, "https://bildirim.magambalaj.com"); }
  }
  if (!yalniz) await dbIste(env, "ayarlar/stokSayim/son", "PUT", { z: simdi, tur, kisi, tel, sl: d.sl, gun: d.gun, bek: bek.join(",") }).catch(() => { });
  return { ok: true, kisi, tel };
}
async function sayZaman(env) {
  const v = await dbIste(env, "ayarlar/stokSayim");
  if (v && v.dene) { await sayHatirlat(env, 1, "Deneme", String(v.dene)); await dbIste(env, "ayarlar/stokSayim/dene", "DELETE"); return; } /* canlı sınama: yalnız bu kişiye, bir kez */
  for (const d of sayTur(sayAyar(v), Date.now())) {
    const im = "sayim:" + d.gun + ":" + (d.sl === "n" ? "n" : "") + d.tur; if (await env.KV.get(im)) continue;
    await env.KV.put(im, "1", { expirationTtl: 3 * 86400 });
    try { await sayHatirlat(env, d.tur, "", "", d); } catch (e) { await env.KV.delete(im); throw e; } /* olmadıysa 15 dk sonra yeniden dener */
  }
}

/* ---------------- v231: 🌙 GÜN ÖZETİ (yalnız yöneticilere) ----------------
   Ayar: ayarlar/gunOzet {acik, saat:"18:30"}; yoksa her gün 18:30. O gün hiç hareket yoksa gönderilmez (tatil).
   🔔 listesine (bildirim/yon) yazılır, yöneticilerin kayıtlı telefonlarına da gider. */
const para = n => Math.round(+n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
function ozSay(v, gb, gun) {
  const L = o => Object.values(o || {}).filter(x => x && typeof x === "object"), bug = z => +z >= gb;
  const I = L(v.is), U = L(v.ur), D = L(v.dos), T = L(v.tah).concat(D.filter(d => d.kaynak === "tahsilat"));
  const sip = e => L(e.siparis).filter(c => !c._bos).reduce((t, c) => t + (+c.kg || 0), 0), top = (A, f) => A.reduce((t, x) => t + (+f(x) || 0), 0), log = (e, a) => (e.log && e.log[a]) || {};
  const acik = I.filter(e => !e.aktarildi && e.asama !== "bitti"), o = { as: [] };
  o.yeni = I.filter(e => bug(e.eklenmeTarihi)); o.yeniKg = top(o.yeni, sip); o.yeni = o.yeni.length;
  [["ekstruder", "Ekstruder"], ["baski", "Baskı"], ["kesim", "Kesim"]].forEach(([a, ad]) => { const B = I.filter(e => bug(log(e, a).zaman)); if (B.length) o.as.push(ad + " " + B.length + " iş (" + para(top(B, sip)) + " kg)"); });
  const DP = I.filter(e => bug(log(e, "depo").zaman)); o.depo = DP.length; o.depoKg = top(DP, e => log(e, "depo").kg);
  o.acik = acik.length; o.gec = acik.filter(e => /^\d{4}-\d\d-\d\d$/.test(e.termin || "") && e.termin < gun).length;
  const TS = U.filter(u => u.durum === "sevk_edildi" && bug(u.irsaliyeTarihi)).concat(D.filter(d => !d.kaynak && bug(d.irsaliyeTarihi))); o.tes = TS.length; o.tesKg = top(TS, u => u.kg);
  const H = U.filter(u => u.durum === "hazir"); o.haz = H.length; o.hazKg = top(H, u => u.kg); o.yol = U.filter(u => u.durum === "sevk_edilecek").length;
  const TH = T.filter(t => (t.durum === "alindi" || t.kaynak) && bug(t.alinmaZaman)); o.tah = TH.length; o.tahTL = top(TH, t => (+t.nakit || 0) + (+t.cek || 0));
  const AR = {}; Object.values(v.msj || {}).forEach(k => Object.keys(k || {}).forEach(a => { if (k[a] && k[a].tur === "ariza") AR[a] = k[a]; }));
  o.arBug = Object.values(AR).filter(a => bug(a.z)).length; o.arAcik = Object.values(AR).filter(a => a.durum === "acik").length;
  const K = Object.keys(v.kul || {}).filter(u => v.kul[u] && v.kul[u].onay === true && v.kul[u].kullanici !== "magajan");
  o.kisi = K.length; o.giren = K.filter(u => L((v.otr || {})[u]).some(x => bug(x.son) || x.on === true)).length;
  o.hareket = o.yeni + o.as.length + o.depo + o.tes + o.tah + o.arBug;
  return o;
}
function ozYaz(o) {
  const s = [];
  if (o.yeni) s.push("🆕 Yeni iş emri: " + o.yeni + (o.yeniKg ? " (" + para(o.yeniKg) + " kg)" : ""));
  if (o.as.length) s.push("🏭 Biten aşama: " + o.as.join(" · "));
  s.push("📦 Depoya giren: " + (o.depo ? o.depo + " iş, " + para(o.depoKg) + " kg" : "yok"));
  s.push("🚚 Teslim edilen: " + (o.tes ? o.tes + " sevk, " + para(o.tesKg) + " kg" : "yok"));
  if (o.haz || o.yol) s.push("⏳ Sevk bekleyen: " + o.haz + " hazır (" + para(o.hazKg) + " kg)" + (o.yol ? " · " + o.yol + " araca verildi" : ""));
  if (o.tah) s.push("💰 Tahsilat: " + o.tah + " kayıt, " + para(o.tahTL) + " ₺");
  s.push("📋 Üretimde açık iş: " + o.acik + (o.gec ? " · ⏰ " + o.gec + " geciken" : ""));
  if (o.arBug || o.arAcik) s.push("🔧 Arıza: bugün " + o.arBug + (o.arAcik ? " · " + o.arAcik + " hâlâ açık" : ""));
  s.push("👥 Bugün programı açan: " + o.giren + " / " + o.kisi + " kişi");
  return s.join("\n");
}
async function ozGonder(env, yalniz) {
  const gun = trGun(), gb = Date.parse(gun + "T00:00:00+03:00"), J = s => encodeURIComponent(JSON.stringify(s));
  const j = encodeURIComponent(await dbJeton(env)), oku = async (y, q) => { const r = await fetch(DB_URL + "/" + y + ".json?" + (q ? q + "&" : "") + "access_token=" + j); if (!r.ok) throw new Error(y + " okunamadı (" + r.status + ")"); return r.json(); };
  const [is, ur, dos, tah, msj, kul, otr, geldi, gelis, V] = await Promise.all([oku("isEmirleri", "orderBy=" + J("eklenmeTarihi") + "&limitToLast=800"), oku("urunler"), oku("dosyalar", "orderBy=" + J("onayTarihi") + "&startAt=" + gb), oku("tahsilatlar"), oku("mesajKutu"), oku("kullanicilar"), oku("oturum"), oku("vardiya/geldi"), oku("vardiya/gelis", "orderBy=" + J("$key") + "&limitToLast=3"), vrdOku(env)]);
  const o = ozSay({ is, ur, dos, tah, msj, kul, otr }, gb, gun); if (!yalniz && !o.hareket) return { ok: true, bos: true };
  const p = gun.split("-"), b = "🌙 Gün özeti · " + p[2] + "." + p[1] + "." + p[0], gl = gelYaz({ kul, geldi, gelis, ay: V.ay, plan: V.plan }, Date.now(), false), m = ozYaz(o) + (gl ? "\n🙋 Gündüz geliş: " + gl : ""), key = "ozet-" + gun.replace(/-/g, "") + (yalniz ? "-" + Math.floor(Date.now() / 1000) : "");
  await dbIste(env, "bildirim/" + (yalniz ? "u_" + yalniz : "yon") + "/" + key, "PUT", { t: "ozet", b, m, ik: "🌙", git: "pano", k: "Otomatik özet", ku: "sistem", z: { ".sv": "timestamp" } });
  const A = await aboneOku(env), Y = yalniz ? [yalniz] : Object.keys(kul || {}).filter(u => kul[u] && kul[u].onay === true && kul[u].yonetici === true);
  const E = Object.keys(A).filter(e => Y.includes(A[e].uid)); /* v242: konu kapatma kaldırıldı; özet ⚙️ Ayarlar › 🌙 Gün özeti'nden kapatılır */
  return { ok: true, tel: E.length ? await dagit(env, E, { b, m: m.slice(0, 900), ik: "🌙", git: "pano", r: "", key, t: "ozet" }, "https://bildirim.magambalaj.com", A) : 0, m };
}
async function ozZaman(env) {
  const v = (await dbIste(env, "ayarlar/gunOzet")) || {};
  if (v.dene) { await ozGonder(env, String(v.dene)); return dbIste(env, "ayarlar/gunOzet/dene", "DELETE"); } /* canlı sınama: yalnız bu kişiye, bir kez */
  if (v.acik === false) return;
  const hm = /^([01]\d|2[0-3]):[0-5]\d$/.test(v.saat || "") ? v.saat : "18:30", d = new Date(Date.now() + 3 * 3600e3), dk = d.getUTCHours() * 60 + d.getUTCMinutes(), h = +hm.slice(0, 2) * 60 + +hm.slice(3);
  if (dk < h || dk > h + 180) return;
  const im = "ozet:" + trGun(); if (await env.KV.get(im)) return;
  await env.KV.put(im, "1", { expirationTtl: 3 * 86400 });
  try { await ozGonder(env); } catch (e) { await env.KV.delete(im); throw e; }
}

/* ---------------- v281: 🌅 SABAH ÖZETİ (yalnız yöneticilere, hafta içi) ----------------
   Ayar: ayarlar/sabahOzet {acik, saat:"08:45"}; yoksa her iş günü 08:45. Dokununca programdaki «📋 Sizden beklenenler» listesi (beklenen.js) açılır; metin o listenin üstünde de durur.
   10:30'daki «Unutulmasın» listesi buna eklendi (sabah özeti kapatılırsa 10:30'da eskisi gibi tek başına gider).
   Programın sağlık kontrolünü her sabah Claude yapar, sonucunu ayarlar/sabahKontrol {z, durum:"tamam"|"sorun", metin}'e yazar (yonetim.mjs «sabah-yaz»). */
/* fabrikanın çalıştığı süre (Cumartesi 08:00 – Pazartesi 08:00 arası sayılmaz; app.js calisMs ile aynı) */
function isMs(a, b) { let t = Math.max(0, b - a); for (let D = trBas(trIso(a)) - (haftaG(trBas(trIso(a))) % 7 + 1) * GUN_MS; D < b; D += GUN_MS) if (haftaG(D) === 6) { const x = D + 8 * 3600e3, y = x + 48 * 3600e3; t -= Math.max(0, Math.min(b, y) - Math.max(a, x)); } return t; }
/* v286: «Vardiyaya geldim» saatleri: "Ad 08:10, Ad 08:32 · geldim demeyen: Ad". gece = dün akşam başlayan gece vardiyası, değilse bugünün gündüzü. Vardiyasından 4 saat önceye kadar basan gelmiş sayılır; saat, ilk basıştır (vardiya/gelis; takip.js ile aynı) */
function gelYaz(v, simdi, gece) {
  const D = trBas(trIso(simdi)) - (gece ? GUN_MS : 0), V = [], Y = [];
  Object.keys(v.kul || {}).forEach(u => {
    const k = v.kul[u]; if (!k || k.onay !== true || k.yonetici === true || !URE_ROL.includes(k.rol)) return;
    const w = vrdGun((v.plan || {})[u], v.ay, D); if (!w || (w.b >= 1020 || w.b < 300) !== gece) return;
    const b0 = D + w.b * 60e3, z = +(((v.gelis || {})[trIso(D)] || {})[u] || {}).z || +((v.geldi || {})[u] || {}).z || 0, ad = String(k.ad || "?").split(/\s+/)[0]; if (simdi < b0 + 20 * 60e3) return;
    if (z >= b0 - 4 * 3600e3 && z < b0 + 16 * 3600e3) V.push([z, ad + " " + new Date(z + 3 * 3600e3).toISOString().slice(11, 16)]); else Y.push(ad);
  });
  return [V.sort((a, b) => a[0] - b[0]).map(x => x[1]).join(", "), Y.length ? "geldim demeyen: " + Y.join(", ") : ""].filter(Boolean).join(" · ");
}
const SA_AS = { etiket: "Etiket", ekstruder: "Ekstruder", baski: "Matbaa", kesim: "Kesim", depo: "Depo" };
function saYaz(v, simdi) {
  const gun = trIso(simdi), D = trBas(gun), g = haftaG(D), L = o => Object.values(o || {}).filter(x => x && typeof x === "object"), s = [], ilk = u => String(((v.kul || {})[u] || {}).ad || "?").split(/\s+/)[0];
  const o = ozSay(v, D - (g === 1 ? 3 : 1) * GUN_MS, gun), A = Object.entries(v.is || {}).filter(([, e]) => e && !e.aktarildi && !e.iptal && SA_AS[e.asama]), bk = v.bak || {}, sus = k => !!(bk[k] && +bk[k].er > simdi);
  s.push("✅ " + (g === 1 ? "Cumadan" : "Dünden") + " beri: " + (o.as.concat(o.tes ? ["teslim " + o.tes + " sevk (" + para(o.tesKg) + " kg)"] : []).join(" · ") || "biten iş ya da teslim yok"));
  const bt = A.filter(([, e]) => e.termin === gun).length, bu = []; if (o.yol) bu.push(o.yol + " sevk araca verildi"); if (o.haz) bu.push(o.haz + " hazır ürün sevk bekliyor"); if (bt) bu.push(bt + " işin teslim günü"); s.push("🚚 Bugün: " + (bu.join(" · ") || "sevk listesi boş"));
  /* takılan: teslim tarihi geçmiş ya da 5 iş günüdür aynı bölümde kıpırdamamış (o an çalışan sayılmaz) */
  const T = A.map(([id, e]) => { const c = e.bas && e.bas[e.asama], z = Math.max(+e.asamaT || 0, +e.eklenmeTarihi || 0, ...L(e.log).map(l => +l.zaman || 0)); return { id, no: e.no, as: e.asama, gn: Math.floor(isMs(z, simdi) / GUN_MS), gc: /^\d{4}-\d\d-\d\d$/.test(e.termin || "") && e.termin < gun, c: !!(c && c.uid) }; }).filter(x => !x.c && (x.gc || x.gn >= 5)).sort((a, b) => (b.gc ? 1 : 0) - (a.gc ? 1 : 0) || b.gn - a.gn), Y = {}; A.forEach(([, e]) => { Y[e.asama] = (Y[e.asama] || 0) + 1; });
  const cok = Object.keys(Y).sort((a, b) => Y[b] - Y[a])[0]; if (T.length || cok) s.push("⏳ Takılan: " + (T.length ? T.length + " iş (" + T.slice(0, 3).map(x => x.no + (x.gc ? " teslim günü geçti" : " " + x.gn + " gün")).join(", ") + ")" : "yok") + (cok ? " · en çok iş: " + SA_AS[cok] + " (" + Y[cok] + ")" : ""));
  /* v286: dün gece ve bu sabah kim kaçta «Vardiyaya geldim» dedi, kim demedi */
  { const a = gelYaz(v, simdi, true), b = gelYaz(v, simdi, false); if (a) s.push("🌙 Dün gece geliş: " + a); if (b) s.push("🙋 Bu sabah geliş: " + b); }
  const M = {}; Object.values(v.msj || {}).forEach(k => Object.keys(k || {}).forEach(a => { if (k[a] && k[a].tur === "ariza" && k[a].durum === "acik") M[a] = 1; }));
  const n = [[A.filter(([id, e]) => e.iptalIst && !sus("ipt_" + id)).length, "iptal isteği"], [Object.keys(v.ur || {}).filter(id => v.ur[id] && v.ur[id].durum === "sevk_edildi" && !sus("tes_" + id)).length, "teslim onayı"], [Object.keys(M).filter(a => !sus("arz_" + a)).length, "arıza"], [A.filter(([, e]) => e.sorun && e.sorun.s && !sus("urs_" + e.sorun.s)).length, "ürün sorunu"], [T.filter(x => !sus("gec_" + x.id)).length, "geciken iş"]].filter(x => x[0]);
  s.push("📋 Sizden beklenen: " + (n.map(x => x[0] + " " + x[1]).join(" · ") || "yok"));
  const yd = new Set(); L(v.sip).filter(x => x.durum === "bekliyor").forEach(x => L(x.satirlar).forEach(y => { if ((+y.miktar || 0) > (+y.gelen || 0)) yd.add(y.kalemId); }));
  const az = Object.keys(v.stk || {}).filter(id => { const k = v.stk[id]; return k && k.min && !yd.has(id) && Object.keys(k.min).some(u => +k.min[u] > 0 && k.mik && u in k.mik && (+k.mik[u] || 0) <= +k.min[u]); }).map(id => String(v.stk[id].tedarikci || "").trim());
  if (az.length) s.push("🛒 Azalan malzeme: " + az.length + " kalem, " + new Set(az).size + " tedarikçi. Sipariş formu hazır");
  ekListe(Object.assign({}, v, { bak: v.bakim }), simdi, g === 1).filter(x => !/^(❌|✅|⏳)/.test(x)).forEach(x => s.push(x));
  const kn = v.kon; if (kn && +kn.z && trIso(+kn.z) === gun) s.push(kn.durum === "tamam" ? "🩺 Program kontrolü: sorun yok" : "🩺 Program kontrolü: " + String(kn.metin || "bakılması gereken bir konu var").slice(0, 160));
  return s.join("\n");
}
async function saGonder(env, yalniz) {
  const simdi = Date.now(), gun = trGun(), D = trBas(gun), g = haftaG(D), gb = D - (g === 1 ? 3 : 1) * GUN_MS, J = x => encodeURIComponent(JSON.stringify(x));
  const j = encodeURIComponent(await dbJeton(env)), oku = async (y, q) => { const r = await fetch(DB_URL + "/" + y + ".json?" + (q ? q + "&" : "") + "access_token=" + j); if (!r.ok) throw new Error(y + " okunamadı (" + r.status + ")"); return r.json(); };
  const [V, is, ur, dos, tah, msj, kul, otr, geldi, gelis, bak, sip, stk, kon, mb, A] = await Promise.all([vrdOku(env), oku("isEmirleri", "orderBy=" + J("eklenmeTarihi") + "&limitToLast=800"), oku("urunler"), oku("dosyalar", "orderBy=" + J("onayTarihi") + "&startAt=" + gb), oku("tahsilatlar"), oku("mesajKutu"), oku("kullanicilar"), oku("oturum"), oku("vardiya/geldi"), oku("vardiya/gelis", "orderBy=" + J("$key") + "&limitToLast=3"), oku("yonBak"), oku("siparisler"), oku("stokKalem"), oku("ayarlar/sabahKontrol"), oku("makineBakim", "shallow=true"), aboneOku(env)]);
  const m = saYaz({ is, ur, dos, tah, msj, kul, otr, geldi, gelis, sip, stk, kon, ay: V.ay, plan: V.plan, bak: bak || {}, bakim: mb, tel: Object.values(A).map(a => a.uid) }, simdi), p = gun.split("-"), b = "🌅 Sabah özeti · " + p[2] + "." + p[1] + " " + GUN_AD[g - 1], key = "sabah-" + gun.replace(/-/g, "") + (yalniz ? "-" + Math.floor(simdi / 1000) : "");
  await dbIste(env, "bildirim/" + (yalniz ? "u_" + yalniz : "yon") + "/" + key, "PUT", { t: "ozet", b, m, ik: "🌅", git: "bek", k: "Otomatik özet", ku: "sistem", z: { ".sv": "timestamp" } });
  const Y = yalniz ? [yalniz] : Object.keys(kul || {}).filter(u => kul[u] && kul[u].onay === true && kul[u].yonetici === true), E = Object.keys(A).filter(e => Y.includes(A[e].uid));
  return { ok: true, tel: E.length ? await dagit(env, E, { b, m: m.slice(0, 900), ik: "🌅", git: "bek", r: "", key, t: "ozet" }, "https://bildirim.magambalaj.com", A) : 0, m };
}
async function saZaman(env) {
  const v = (await dbIste(env, "ayarlar/sabahOzet")) || {};
  if (v.dene) { await saGonder(env, String(v.dene)); return dbIste(env, "ayarlar/sabahOzet/dene", "DELETE"); } /* canlı sınama: yalnız bu kişiye, bir kez */
  if (v.acik === false) return;
  const gun = trGun(), D = trBas(gun), h = dkS(HMR.test(v.saat || "") ? v.saat : "08:45"), dk = Math.floor((Date.now() - D) / 60e3); if (haftaG(D) > 5 || dk < h || dk > h + 180) return;
  const im = "sabah:" + gun; if (await env.KV.get(im)) return; await env.KV.put(im, "1", { expirationTtl: 3 * 86400 });
  try { await saGonder(env); } catch (e) { await env.KV.delete(im); throw e; }
}

/* ---------------- v231: 🔑 «Şifremi unuttum» (giriş gerekmez) ----------------
   Yalnız yöneticilere haber verir; şifreyi yönetici değiştirir. Kullanıcı adının var olup olmadığı dışarıya SÖYLENMEZ (hep aynı cevap).
   Sınır: aynı ad 30 dakikada bir, toplam günde 20. */
async function sifreUnuttu(env, k) {
  k = String(k || "").trim().toLowerCase(); if (!/^[a-z0-9._-]{3,20}$/.test(k)) return;
  const a1 = "sfu:" + k, a2 = "sfu:*:" + trGun(), n = +(await env.KV.get(a2)) || 0;
  if (n >= 20 || await env.KV.get(a1)) return;
  const K = (await dbIste(env, "kullanicilar")) || {}, u = Object.keys(K).find(x => K[x] && K[x].onay === true && String(K[x].kullanici || "").toLowerCase() === k);
  await env.KV.put(a2, String(n + 1), { expirationTtl: 172800 }); await env.KV.put(a1, "1", { expirationTtl: 1800 });
  if (!u) return;
  const b = "🔑 " + String(K[u].ad || k).slice(0, 60) + " şifresini unuttu", m = "Giriş ekranından yazdı (kullanıcı adı: " + k + "). Yeni şifre vermek için dokunun: Yönetici Paneli › Kişiler › 🔑 Yeni şifre ver. Sonra şifreyi kendisine söyleyin.", key = "sifre-" + k.replace(/\./g, "_") + "-" + Math.floor(Date.now() / 1000);
  await dbIste(env, "bildirim/yon/" + key, "PUT", { t: "hesap", b, m, ik: "🔑", git: "kul", k: String(K[u].ad || k).slice(0, 100), ku: u, z: { ".sv": "timestamp" } });
  const A = await aboneOku(env), E = Object.keys(A).filter(e => (K[A[e].uid] || {}).yonetici === true && K[A[e].uid].onay === true && A[e].uid !== u);
  if (E.length) await dagit(env, E, { b, m, ik: "🔑", git: "kul", r: "", key, t: "hesap" }, "https://bildirim.magambalaj.com", A);
}

export default {
  async scheduled(olay, env, ctx) { if (env.KV && env.FB_SA) { ctx.waitUntil(sayZaman(env)); ctx.waitUntil(ozZaman(env)); ctx.waitUntil(saZaman(env)); ctx.waitUntil(vrdZaman(env)); ctx.waitUntil(ekZaman(env)); ctx.waitUntil(planZaman(env)); ctx.waitUntil(gelZaman(env)); ctx.waitUntil(sonZaman(env)); } }, /* v316: sonZaman yalnız bölüme HİÇ KİMSE gelmediyse · v315: vardiyaBekle zamanlayıcıdan ÇIKARILDI (sahip: «vardiya saatleriyle oto beklet yapmasın») */
  async fetch(req, env, ctx) {
    const origin = req.headers.get("Origin") || "", url = new URL(req.url), yol = url.pathname.replace(/\/+$/, "") || "/";
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
    try {
      if (!env.KV) return cevap("KV bağlı değil: Worker > Settings > Bindings > KV namespace ekleyin, değişken adı: KV", 500, origin);
      if (req.method === "GET" && yol === "/") return cevap("MAG AMBALAJ bildirim sunucusu çalışıyor ✓", 200, origin); /* v257: girişsiz istek veritabanını okutmaz, telefon sayısı söylenmez */
      if (+(req.headers.get("Content-Length") || 0) > 200000) return cevap({ hata: "istek çok büyük" }, 413, origin);
      if (req.method === "GET" && yol === "/vapid") return cevap({ pub: (await vapid(env)).pub }, 200, origin);
      if (req.method === "GET" && yol === "/kur") return cevap(await tcmbKur(env), 200, origin);
      if (req.method === "GET" && (yol === "/yedek-liste" || yol === "/yedek-indir" || yol === "/yedek-tamam")) return await yedekUc(req, env, yol, url, origin);
      if (req.method !== "POST") return cevap("bulunamadı", 404, origin);
      if (yol === "/alindi") {
        /* telefonun sw.js'i bildirimi gösterince çağırır. Yalnız kayıtlı aboneliklerin zamanı yazılır; KV yazma sınırı için
           deneme bildiriminde her zaman, diğerlerinde en çok 6 saatte bir yazılır. */
        const g0 = JSON.parse(await req.text().catch(() => "{}") || "{}"), h0 = g0 && typeof g0.endpoint === "string" ? await kisaAd(g0.endpoint) : "";
        if (h0 && (env.FB_SA ? await dbIste(env, "pushAbone/" + h0 + "/uid") : (await aboneOku(env))[g0.endpoint])) {
          const k = "son:" + h0, eski = +(await env.KV.get(k)) || 0;
          if (g0.test || Date.now() - eski > 6 * 3600e3) await env.KV.put(k, String(Date.now()), { metadata: { t: Date.now() } });
        }
        return cevap({ ok: true }, 200, origin);
      }

      if (yol === "/sifre-unuttum") {
        const gs = JSON.parse(await req.text().catch(() => "{}") || "{}");
        /* v257: aynı internet adresinden günde en çok 6 istek (dışarıdan biri yöneticileri bildirimle boğamasın, günlük hakkı bitiremesin) */
        const ip = "sfi:" + (await kisaAd("sfu" + (req.headers.get("CF-Connecting-IP") || "?"))) + ":" + trGun(), ni = +(await env.KV.get(ip)) || 0;
        if (env.FB_SA && ni < 6) { await env.KV.put(ip, String(ni + 1), { expirationTtl: 172800 }); ctx.waitUntil(sifreUnuttu(env, gs && gs.k).catch(() => { })); }
        return cevap({ ok: true }, 200, origin);
      }

      const jeton = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
      const uid = await jetonDogrula(jeton);
      const kayit = await kayitOku(uid, jeton);
      if (!kayit || kayit.onay !== true) return cevap({ hata: "hesap onaylı değil" }, 403, origin);
      const g = await req.json().catch(() => ({}));
      if (jetonYon(jeton) && ["/abone", "/sil", "/sina", "/sifre", "/hesap-ac", "/uye-sil", "/kisi-gir"].includes(yol)) return cevap({ hata: "Başkasının hesabındayken bu işlem yapılamaz. Önce kendi hesabınıza dönün." }, 403, origin);
      if (yol === "/kisi-gir") { /* v259: yalnız ana yönetici */
        if (uid !== ANA_UID) return cevap({ hata: "Bu işlemi yalnız ana yönetici yapabilir." }, 403, origin);
        const hedef = String(g.uid || ""); if (!/^[\w-]{10,128}$/.test(hedef) || hedef === uid) return cevap({ hata: "Geçersiz bilgi." }, 400, origin);
        if (!env.FB_SA) return cevap({ hata: "Sunucuda Firebase hizmet anahtarı yok (FB_SA)." }, 501, origin);
        const H = await dbIste(env, "kullanicilar/" + hedef); if (!H || H.onay !== true) return cevap({ hata: "Bu hesap açık değil." }, 400, origin);
        const j = await kisiJeton(env, hedef, uid), ad = String(H.ad || "?").slice(0, 80);
        await dbIste(env, "denetim", "POST", { tur: "kullanici", baslik: ad, detay: "👁 Ana yönetici bu kişinin hesabını açtı", kim: String(kayit.ad || "").slice(0, 100), uid, yol: "kullanicilar", id: hedef, zaman: { ".sv": "timestamp" } });
        return cevap({ ok: true, jeton: j, ad, rol: String(H.rol || "") }, 200, origin);
      }
      if (yol === "/benim") { /* v277: kendi hesabımda bildirimi açık kaç cihaz var (bilizin.js: bilgisayarda gereksiz sormamak için). Yalnız sayı döner */
        const A = await aboneOku(env); return cevap({ n: Object.values(A).filter(a => a && a.uid === uid).length }, 200, origin);
      }
      if (yol === "/vardiya-bekle") { /* v313: operatör makinesini seçince; yalnız kendi bölümüne bakılır, karar sunucudadır */
        const as = URE_AS[kayit.rol]; if (!as || !env.FB_SA || jetonYon(jeton)) return cevap({ ok: true, n: 0 }, 200, origin);
        return cevap(await vardiyaBekle(env, as), 200, origin);
      }
      if (yol === "/konum") return cevap(await konumlar(env, g.u, g.iz === 1), 200, origin);
      if (yol === "/yardim") { if (!env.FB_SA) return cevap({ ok: false, hata: "Sunucuda Firebase hizmet anahtarı yok (FB_SA).", yonetim: true }, 200, origin); try { return cevap(await yardim(env, uid, kayit, g), 200, origin); } catch (e) { return cevap({ ok: false, hata: String(e.message || e).slice(0, 160), yonetim: true }, 200, origin); } }
      if (yol === "/sifre") {
        if (kayit.yonetici !== true) return cevap({ hata: "Bu işlem için yönetici olmalısınız." }, 403, origin);
        const hedef = String(g.uid || ""), sifre = String(g.sifre || "");
        if (!/^[\w-]{10,128}$/.test(hedef) || sifre.length < 6 || sifre.length > 128 || sifre.endsWith("#magfs")) return cevap({ hata: "Geçersiz bilgi (şifre en az 6 karakter)." }, 400, origin);
        if (hedef === ANA_UID && uid !== ANA_UID) return cevap({ hata: "Ana yönetici hesabında değişiklik yapılamaz." }, 403, origin);
        if (hedef === uid) return cevap({ hata: "Kendi şifrenizi «Şifremi değiştir» ile değiştirin." }, 400, origin);
        if (!env.FB_SA) return cevap({ hata: "Sunucuda Firebase hizmet anahtarı yok (FB_SA)." }, 501, origin);
        const t = await saJeton(env);
        const r = await fetch("https://identitytoolkit.googleapis.com/v1/projects/" + PROJE + "/accounts:update", { method: "POST", headers: { Authorization: "Bearer " + t, "Content-Type": "application/json" },
          body: JSON.stringify({ localId: hedef, password: sifre, validSince: String(Math.floor(Date.now() / 1000)) }) });
        if (!r.ok) { const m = ((await r.json().catch(() => ({}))).error || {}).message || r.status; return cevap({ hata: /USER_NOT_FOUND/.test(m) ? "Kullanıcı bulunamadı." : /WEAK_PASSWORD/.test(m) ? "Şifre çok zayıf (en az 6 karakter)." : "Şifre değiştirilemedi (" + m + ")" }, 400, origin); }
        return cevap({ ok: true }, 200, origin);
      }
      if (yol === "/hesap-ac") {
        if (kayit.yonetici !== true) return cevap({ hata: "Bu işlem için yönetici olmalısınız." }, 403, origin);
        const k = String(g.k || "").toLowerCase(), sifre = String(g.sifre || "");
        if (!/^[a-z0-9._-]{3,20}$/.test(k) || sifre.length < 6 || sifre.length > 128) return cevap({ hata: "Geçersiz bilgi (kullanıcı adı 3-20 harf/rakam, şifre en az 6 karakter)." }, 400, origin);
        if (!env.FB_SA) return cevap({ hata: "Sunucuda Firebase hizmet anahtarı yok (FB_SA)." }, 501, origin);
        const gun = trGun(), a1 = "hesap:" + uid + ":" + gun, a2 = "hesap:*:" + gun;
        const n1 = +(await env.KV.get(a1)) || 0, n2 = +(await env.KV.get(a2)) || 0;
        if (n1 >= HESAP_GUNLUK) return cevap({ hata: "Güvenlik sınırı: bir yönetici günde en çok " + HESAP_GUNLUK + " hesap açabilir (bugün " + n1 + " açıldı). Yarın tekrar deneyin.", kota: true }, 429, origin);
        if (n2 >= HESAP_GENEL) return cevap({ hata: "Güvenlik sınırı: bugün toplam " + HESAP_GENEL + " hesap açıldı. Yarın tekrar deneyin.", kota: true }, 429, origin);
        const t = await saJeton(env);
        const r = await fetch("https://identitytoolkit.googleapis.com/v1/projects/" + PROJE + "/accounts", { method: "POST", headers: { Authorization: "Bearer " + t, "Content-Type": "application/json" }, body: JSON.stringify({ email: k + MAIL_ALAN, password: sifre, emailVerified: false }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.localId) { const m = (j.error || {}).message || r.status, var_ = /EMAIL_EXISTS/.test(m); return cevap({ hata: var_ ? "Bu kullanıcı adı zaten var." : /WEAK_PASSWORD/.test(m) ? "Şifre çok zayıf (en az 6 karakter)." : "Hesap açılamadı (" + m + ")", kod: var_ ? "var" : "" }, var_ ? 409 : 400, origin); }
        await env.KV.put(a1, String(n1 + 1), { expirationTtl: 172800 }); await env.KV.put(a2, String(n2 + 1), { expirationTtl: 172800 });
        return cevap({ ok: true, uid: j.localId, kalan: HESAP_GUNLUK - n1 - 1 }, 200, origin);
      }
      if (yol === "/uye-sil") {
        if (kayit.yonetici !== true) return cevap({ hata: "Bu işlem için yönetici olmalısınız." }, 403, origin);
        const hedef = String(g.uid || "");
        if (!/^[\w-]{10,128}$/.test(hedef)) return cevap({ hata: "Geçersiz bilgi." }, 400, origin);
        if (hedef === ANA_UID || hedef === uid) return cevap({ hata: "Bu hesap silinemez." }, 403, origin);
        /* telefon bildirim kayıtları: engellenen/çıkarılan kişiye fabrika bildirimi gitmesin */
        const A = await aboneOku(env);
        await aboneSil(env, Object.keys(A).filter(e => A[e] && A[e].uid === hedef));
        if (g.bild) return cevap({ ok: true }, 200, origin);
        /* giriş hesabı YALNIZ kullanıcı kaydı artık yoksa silinir (kayıtlı bir üyenin hesabı bu yolla gitmez) */
        const kr = await fetch(DB_URL + "/kullanicilar/" + encodeURIComponent(hedef) + ".json?auth=" + encodeURIComponent(jeton));
        if (!kr.ok) return cevap({ hata: "Kullanıcı kaydı okunamadı." }, 500, origin);
        if ((await kr.json()) !== null) return cevap({ hata: "Önce üyelik kaldırılmalı (kullanıcı kaydı hâlâ var)." }, 409, origin);
        if (!env.FB_SA) return cevap({ hata: "Sunucuda Firebase hizmet anahtarı yok (FB_SA)." }, 501, origin);
        const t = await saJeton(env);
        const r = await fetch("https://identitytoolkit.googleapis.com/v1/projects/" + PROJE + "/accounts:delete", { method: "POST", headers: { Authorization: "Bearer " + t, "Content-Type": "application/json" }, body: JSON.stringify({ localId: hedef }) });
        if (!r.ok) { const m = ((await r.json().catch(() => ({}))).error || {}).message || r.status; if (!/USER_NOT_FOUND/.test(m)) return cevap({ hata: "Hesap silinemedi (" + m + ")" }, 400, origin); }
        return cevap({ ok: true }, 200, origin);
      }

      if (yol === "/abone") {
        if (!gecerliSub(g.sub)) return cevap({ hata: "abonelik bilgisi hatalı" }, 400, origin);
        const a = { uid, sub: { endpoint: g.sub.endpoint, keys: { p256dh: g.sub.keys.p256dh, auth: g.sub.keys.auth } }, kanallar: kanallar(uid, kayit), cihaz: String(g.cihaz || "").slice(0, 80), z: Date.now() };
        await aboneEkle(env, a);
        return cevap({ ok: true, kanallar: a.kanallar }, 200, origin);
      }
      if (yol === "/sil") {
        const A = await aboneOku(env);
        if (g.endpoint && A[g.endpoint] && A[g.endpoint].uid === uid) await aboneSil(env, [g.endpoint]);
        return cevap({ ok: true }, 200, origin);
      }
      if (yol === "/sina") {
        const herkes = g.herkes === true && kayit.yonetici === true;
        const A = await aboneOku(env), L = Object.keys(A).filter(e => herkes || A[e].uid === uid);
        if (!L.length) return cevap({ ok: false, hata: herkes ? "Hiç kayıtlı telefon yok" : "Bu hesap için kayıtlı telefon yok" }, 200, origin);
        const n = await dagit(env, L, { b: "🔔 Deneme bildirimi", m: herkes ? "Yönetici bildirimleri deniyor. Bu bildirimi gördüyseniz telefonunuz hazır ✓" : "Telefon bildirimleri çalışıyor. Uygulama kapalıyken de gelir.", ik: "🔔", key: "sina-" + Date.now(), git: "", test: 1 }, url.origin);
        return cevap({ ok: n > 0, gonderilen: n, kayitli: L.length }, 200, origin);
      }
      if (yol === "/liste") {
        if (kayit.yonetici !== true) return cevap({ hata: "yalnız yönetici" }, 403, origin);
        const A = await aboneOku(env), S = {};
        let c; do { const r = await env.KV.list({ prefix: "son:", cursor: c }); r.keys.forEach(x => { S[x.name.slice(4)] = (x.metadata && x.metadata.t) || 0; }); c = r.list_complete ? null : r.cursor; } while (c);
        const L = [];
        for (const e of Object.keys(A)) { const a = A[e]; L.push({ uid: a.uid, cihaz: a.cihaz || "", z: a.z || 0, son: S[await kisaAd(e)] || 0, kanallar: a.kanallar || [] }); }
        return cevap({ ok: true, liste: L }, 200, origin);
      }
      if (yol === "/sayim") { /* v222: yönetici «Şimdi hatırlat» — yalnız bugün saymamış bölümlere */
        if (kayit.yonetici !== true) return cevap({ hata: "yalnız yönetici" }, 403, origin);
        if (!env.FB_SA) return cevap({ hata: "Sunucuda Firebase hizmet anahtarı yok (FB_SA)." }, 501, origin);
        return cevap(await sayHatirlat(env, 3, String(kayit.ad || "").slice(0, 100)), 200, origin);
      }
      if (yol === "/ozet") { /* v231: yönetici «Bana şimdi gönder» */
        if (kayit.yonetici !== true) return cevap({ hata: "yalnız yönetici" }, 403, origin);
        if (!env.FB_SA) return cevap({ hata: "Sunucuda Firebase hizmet anahtarı yok (FB_SA)." }, 501, origin);
        return cevap(await ozGonder(env, uid), 200, origin);
      }
      if (yol === "/sabah") { /* v281: sabah özetini «Bana şimdi gönder» */
        if (kayit.yonetici !== true) return cevap({ hata: "yalnız yönetici" }, 403, origin);
        if (!env.FB_SA) return cevap({ hata: "Sunucuda Firebase hizmet anahtarı yok (FB_SA)." }, 501, origin);
        return cevap(await saGonder(env, uid), 200, origin);
      }
      if (yol === "/gonder") {
        const K = Array.isArray(g.kanallar) ? g.kanallar.map(String).slice(0, 20) : [];
        if (!K.length || !g.b) return cevap({ hata: "eksik bilgi" }, 400, origin);
        const veri = { b: String(g.b).slice(0, 120), m: String(g.m || "").slice(0, 400), ik: String(g.ik || "").slice(0, 8), git: String(g.git || "").slice(0, 20), r: String(g.r || "").slice(0, 100), key: String(g.key || "").slice(0, 40), t: String(g.t || "").slice(0, 12) };
        const A = await aboneOku(env);
        let L = Object.keys(A).filter(e => { const a = A[e]; return a.uid !== uid && (a.kanallar || []).some(k => K.includes(k)); });
        /* v261: iş bildirimi vardiyası dışındaki kişinin TELEFONUNU çaldırmaz (programdaki 🔔 listesinde durur). Yönetici, kişiye özel bildirim ve vardiyası tanımsız olan etkilenmez. */
        if (L.length && env.FB_SA && ["is", "asama", "stok"].includes(veri.t)) try { const V = await vrdOku(env), t = Date.now();
          if (V.ay.sessiz !== false) L = L.filter(e => { const a = A[e]; return !V.plan[a.uid] || (a.kanallar || []).includes("yon") || K.includes("u_" + a.uid) || vrdOnda(V.plan[a.uid], V.ay, t, 60, 60); }); } catch (e) { }
        if (!L.length) return cevap({ ok: true, gonderilen: 0 }, 200, origin);
        ctx.waitUntil(dagit(env, L, veri, url.origin));
        return cevap({ ok: true, kuyruk: L.length }, 200, origin);
      }
      return cevap("bulunamadı", 404, origin);
    } catch (e) {
      return cevap({ hata: String((e && e.message) || e) }, /jeton|token/i.test(String(e && e.message)) ? 401 : 500, origin);
    }
  }
};
