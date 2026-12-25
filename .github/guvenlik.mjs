// v257: güvenlik sınaması (yonetim.mjs › islem=guvenlik). Dışarıdaki birinin ve onaysız hesabın ne yapabildiğini DENER; geçici hesabı kendisi siler.
// Ayrıntı yalnız ./teshis/guvenlik.json (özel depo). Herkese açık günlükte yalnız «kaç kontrol, kaç sorun».
import fs from "node:fs"; import admin from "firebase-admin";
export default async function guvenlik({ sa, DB, KEY, SITE, log }) {
  const R = [], ok = (ad, iyi, ek) => R.push({ ad, iyi: !!iyi, ek: ek === undefined ? null : ek }), db = DB.replace(/\/$/, "");
  const J = async (u, o) => { let r; for (let i = 0; i < 7; i++) { r = await fetch(u, o).catch(e => ({ status: 0, headers: new Headers(), json: async () => ({ hata: e.message }) })); if (r.status !== 429 || !u.startsWith(db)) break; await new Promise(b => setTimeout(b, 4000 * (i + 1))); } /* 429: çok hızlı soruldu, bekle */ return { s: r.status, h: r.headers, j: await r.json().catch(() => ({})) }; };
  const P = (yol, g) => J("https://identitytoolkit.googleapis.com/v1/accounts:" + yol + "?key=" + KEY, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(g) });
  const t = (await admin.app().options.credential.getAccessToken()).access_token, H = { Authorization: "Bearer " + t, "Content-Type": "application/json" };
  /* giriş ayarları */
  const kk = `https://identitytoolkit.googleapis.com/admin/v2/projects/${sa.project_id}/`, c = (await J(kk + "config", { headers: H })).j, idp = (await J(kk + "defaultSupportedIdpConfigs", { headers: H })).j, se = (c.notification || {}).sendEmail || {};
  const ayar = { signIn: { ...c.signIn, hashConfig: undefined }, client: (c.client || {}).permissions, gizlilik: c.emailPrivacyConfig, posta: { yontem: se.method, geri: se.callbackUri, smtp: (se.smtp || {}).host }, alanlar: c.authorizedDomains, parola: c.passwordPolicyConfig, tur: c.subtype, saglayici: (idp.defaultSupportedIdpConfigs || []).map(x => [x.name.split("/").pop(), x.enabled]) };
  /* 1) girişsiz */
  const D = Object.keys((await J(db + "/.json?shallow=true", { headers: H })).j || {}), kotu = [];
  if ((await J(db + "/.json?shallow=true")).s !== 401) kotu.push("/");
  /* sunucu yetkisiz okumayı 401 ile (bazı bölümlerde kural hatası olarak 400/403 ile) reddeder; önemli olan verinin gelmemesi */
  const kod = {}; for (const k of D) { const r = await J(db + "/" + k + ".json?shallow=true"), red = [400, 401, 403].includes(r.s) && r.j && typeof r.j.error === "string" && Object.keys(r.j).length === 1; const a = r.s + " " + String((r.j || {}).error || "").slice(0, 60); kod[a] = (kod[a] || 0) + 1; if (!red) kotu.push([k, r.s]); }
  ayar.girissizKodlar = kod;
  ok("Girişsiz hiçbir bölüm okunamıyor (" + D.length + " bölüm)", !kotu.length, kotu);
  const y0 = []; for (const k of ["zz_sinama", ...D]) if ((await J(db + "/" + k + "/zz_guvenlik.json", { method: "PUT", body: '"x"' })).s !== 401) y0.push(k);
  ok("Girişsiz hiçbir bölüme yazılamıyor", !y0.length, y0);
  const z = await P("signUp", { email: "zzdisari" + Date.now() + "@example.com", password: "SinamaSifre-12345", returnSecureToken: true });
  ok("Dışarıdan hesap açılamıyor", z.s === 400 && !z.j.localId, (z.j.error || {}).message); if (z.j.localId) await admin.auth().deleteUser(z.j.localId);
  const an = await P("signUp", { returnSecureToken: true }); ok("İsimsiz (anonim) giriş kapalı", !an.j.localId, (an.j.error || {}).message); if (an.j.localId) await admin.auth().deleteUser(an.j.localId);
  /* 2) onaysız hesap: giriş yapmış ama kaydı yok */
  const alan = process.env.GUV_ALAN || "mag-fabrika.invalid", ad = "zzguv" + Math.random().toString(36).slice(2, 8), sifre = "Guv-" + Math.random().toString(36).slice(2) + "9A";
  const u = await admin.auth().createUser({ email: ad + "@" + alan, password: sifre }), eposta = async () => (await admin.auth().getUser(u.uid)).email;
  try {
    const g = await P("signInWithPassword", { email: ad + "@" + alan, password: sifre, returnSecureToken: true }), T = "?auth=" + g.j.idToken; ok("Sınama hesabıyla giriş", !!g.j.idToken);
    const o1 = [], o2 = [];
    for (const k of D) if ((await J(db + "/" + k + ".json" + T + "&shallow=true")).s !== 401) o1.push(k);
    for (const k of D) if ((await J(db + "/" + k + "/zz_guvenlik.json" + T, { method: "PUT", body: '"x"' })).s !== 401) o2.push(k);
    ok("Onaysız hesap hiçbir bölümü okuyamıyor", !o1.length, o1); ok("Onaysız hesap hiçbir bölüme yazamıyor", !o2.length, o2);
    const k1 = await J(db + "/kullanicilar/" + u.uid + ".json" + T, { method: "PUT", body: JSON.stringify({ ad: "x", kullanici: ad, rol: "Muhasebe", onay: true, yonetici: true }) });
    ok("Onaysız hesap kendini onaylayamıyor / yönetici yapamıyor", k1.s === 401, k1.s);
    const w = String((await admin.database().ref("ayarlar/push/url").once("value")).val() || "").replace(/\/+$/, ""), W = (y, a) => J(w + y, { method: "POST", headers: { "Content-Type": "application/json", ...(a ? { Authorization: "Bearer " + a } : {}) }, body: "{}" });
    const w1 = [], w2 = [];
    for (const y of ["/gonder", "/sina", "/liste", "/sayim", "/ozet", "/sifre", "/hesap-ac", "/uye-sil", "/abone", "/yardim", "/konum"]) { const a = (await W(y)).s, b = (await W(y, g.j.idToken)).s; if (a !== 401) w1.push([y, a]); if (b !== 403) w2.push([y, b]); }
    ok("Bildirim sunucusu girişsiz isteği reddediyor", !w1.length, w1); ok("Bildirim sunucusu onaysız hesabı reddediyor", !w2.length, w2);
    /* v259 «Hesabına gir»: yalnız ana yönetici; jetonla telefon aboneliği/şifre işi yapılamaz. Hedef: ajan hesabı; sınamanın geçmiş kaydı silinir */
    const K = (await admin.database().ref("kullanicilar").once("value")).val() || {}, ANA = "ejEWsJWKvwakvYJ1bK3akWC6utJ2", ajan = Object.keys(K).find(x => K[x].kullanici === "magajan"), diger = Object.keys(K).find(x => K[x].yonetici === true && x !== ANA), bas = Date.now() - 5000;
    const tok = async (x, ham) => (await P("signInWithCustomToken", { token: ham || await admin.auth().createCustomToken(x), returnSecureToken: true })).j.idToken, G = (y, a, b) => J(w + y, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + a }, body: JSON.stringify(b) });
    const h1 = await G("/kisi-gir", await tok(diger), { uid: ajan }), h2 = await G("/kisi-gir", await tok(ANA), { uid: ajan }), kt = h2.j.jeton ? await tok(null, h2.j.jeton) : "", yk = kt ? JSON.parse(Buffer.from(kt.split(".")[1], "base64url").toString()) : {};
    ok("Hesabına gir: başka yönetici yapamıyor", h1.s === 403, h1.s); ok("Hesabına gir: ana yönetici girebiliyor, jetonda girenin kimliği var", yk.user_id === ajan && yk.yon === ANA, [h2.s, h2.j.hata]);
    const h3 = await G("/abone", kt, {}), h4 = await G("/kisi-gir", kt, { uid: diger }), h5 = await J(db + "/kullanicilar.json?shallow=true&auth=" + kt); ok("Hesabına gir: o modda abonelik ve yeniden girme kapalı, yönetici verisi okunamıyor", h3.s === 403 && h4.s === 403 && h5.s === 401, [h3.s, h4.s, h5.s]);
    const DN = (await admin.database().ref("denetim").orderByChild("zaman").startAt(bas).once("value")).val() || {}, sd = Object.keys(DN).filter(k => DN[k].id === ajan && /hesabını açtı/.test(DN[k].detay || "")); ok("Hesabına gir: geçmişe yazılıyor", sd.length === 1, sd.length); for (const k of sd) await admin.database().ref("denetim/" + k).remove();
    ok("Yedekler anahtarsız indirilemiyor", (await J(w + "/yedek-liste")).s === 403);
    /* giriş adresinin alan adı: hangi ad kabul ediliyor, değişince açık oturum sürüyor mu */
    for (const a of (process.env.GUV_DENE || "").split(",").filter(Boolean)) {
      try {
        const g1 = await P("signInWithPassword", { email: await eposta(), password: sifre, returnSecureToken: true });
        await admin.auth().updateUser(u.uid, { email: ad + "@" + a });
        const yn = await J("https://securetoken.googleapis.com/v1/token?key=" + KEY, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(g1.j.refreshToken) }), g2 = await P("signInWithPassword", { email: ad + "@" + a, password: sifre });
        ayar["alan_" + a] = { kabul: true, oturumSuruyor: yn.s === 200, yenileme: (yn.j.error || {}).message, giris: g2.s };
      } catch (e) { ayar["alan_" + a] = { kabul: false, hata: e.code || e.message }; }
    }
    const s0 = await P("sendOobCode", { requestType: "PASSWORD_RESET", email: await eposta() }); ayar.sifirlama = { s: s0.s, m: (s0.j.error || {}).message || "kabul" };
    const e1 = await P("signInWithPassword", { email: "yok" + ad + "@" + alan, password: "yanlis-sifre" }), e2 = await P("signInWithPassword", { email: await eposta(), password: "yanlis-sifre" }), m1 = (e1.j.error || {}).message, m2 = (e2.j.error || {}).message;
    ok("Kullanıcı adının var olup olmadığı dışarıya söylenmiyor", m1 === m2, [m1, m2]);
  } finally { await admin.auth().deleteUser(u.uid).catch(() => { }); }
  const h = (await J(SITE + "/")).h; ayar.basliklar = Object.fromEntries(["x-frame-options", "x-content-type-options", "referrer-policy", "x-robots-tag", "content-security-policy", "strict-transport-security"].map(k => [k, h.get(k)]));
  for (const f of ["rules.json", ".github/yonetim.mjs", "CLAUDE.md", "PROJE-NOTLARI.md", "firebase.json"]) { const r = await fetch(SITE + "/" + f); ok("Sitede açıkta değil: " + f, r.status === 404, r.status); }
  const E = await admin.auth().listUsers(1000); ayar.hesap = { n: E.users.length, alan: E.users.reduce((a, x) => { const k = String(x.email || "-").split("@")[1] || "-"; a[k] = (a[k] || 0) + 1; return a; }, {}) };
  ok("Sıfırlama postası başkasına gidemez (giriş adresleri sahipsiz alan adında değil)", E.users.every(x => !x.email || /\.invalid$/.test(x.email)), ayar.hesap.alan);
  for (const [k, v] of [["x-frame-options", "DENY"], ["x-content-type-options", "nosniff"], ["x-robots-tag", "noindex, nofollow"]]) ok("Site başlığı: " + k, ayar.basliklar[k] === v, ayar.basliklar[k]);
  /* dış kütüphaneler: bütünlük özeti (SRI) */
  const cr = await import("node:crypto"), app = ["app.js", "adrtam.js", "index.html"].map(f => fs.readFileSync(f, "utf8")).join("\n"), U = [...new Set(app.match(/https:\/\/(?:cdnjs\.cloudflare\.com\/ajax|www\.gstatic\.com\/firebasejs)\/[\w./-]+\.(?:js|css)/g))]; ayar.sri = {};
  for (const x of U) { const r = await fetch(x); ayar.sri[x] = r.ok ? "sha384-" + cr.createHash("sha384").update(Buffer.from(await r.arrayBuffer())).digest("base64") : r.status; }
  ok("Dış kütüphaneler değiştirilmemiş (özetleri programdakiyle aynı)", U.filter(x => /cdnjs/.test(x)).every(x => app.includes(ayar.sri[x])), U.length);
  fs.mkdirSync("teshis", { recursive: true }); fs.writeFileSync("teshis/guvenlik.json", JSON.stringify({ z: new Date().toISOString(), R, ayar }, null, 1));
  const so = R.filter(x => !x.iyi).length; log(`🛡 Güvenlik sınaması: ${R.length} kontrol, ${so} sorun (ayrıntı özel depoda)`); return so;
}
