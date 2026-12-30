// v301 (sahibin isteği 30.12.2026): çalışanlara gönderilen adreste GitHub kullanıcı adı görünmesin → aynı Firebase projesinde ikinci adres (magambalaj.web.app).
// Eski adresler (github.io, sevkiyat-fc22b.web.app) çalışmaya devam eder: kurulu telefonun oturumu ve bildirimi adrese bağlıdır.
// ac=false: yalnız bakar (validateOnly). ac=true: boş olan ilk adı açar. İçeriği yayinla.yml koyar.
export default async function ({ admin, log, ac }) {
  const K = "https://firebasehosting.googleapis.com/v1beta1/projects/sevkiyat-fc22b/sites", tok = (await admin.app().options.credential.getAccessToken()).access_token;
  const g = async (u, o) => { const r = await fetch(u, { headers: { Authorization: "Bearer " + tok, "Content-Type": "application/json" }, ...o }), j = await r.json().catch(() => ({})); return { ok: r.ok, r: j, h: (j.error && (j.error.status + " " + j.error.message)) || r.status }; };
  const l = await g(K); if (!l.ok) { log("❌ Adres listesi okunamadı:", l.h); return 1; }
  const var_ = (l.r.sites || []).map(x => x.name.split("/").pop()); log("ℹ Projedeki adresler:", var_.join(", "));
  for (const ad of ["magambalaj", "mag-ambalaj"]) {
    if (var_.includes(ad)) { log("✅ Zaten açık: https://" + ad + ".web.app"); return 0; }
    const y = await g(`${K}?siteId=${ad}${ac ? "" : "&validateOnly=true"}`, { method: "POST", body: "{}" });
    log(y.ok ? (ac ? "✅ Açıldı: " : "✅ Boşta: ") + ad + ".web.app" : "ℹ Alınamıyor: " + ad + " — " + String(y.h).slice(0, 160)); if (y.ok) return 0;
  }
  return 1;
}
