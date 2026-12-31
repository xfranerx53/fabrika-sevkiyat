// Bariyer Alarm bildirim sunucusunu (ayrı Worker: bariyer-bildirim) Cloudflare'e yayınlar.
// Kaynak: xfranerx53/bariyer-alarm deposu, cloudflare/bariyer-bildirim.js. Fabrika programına dokunmaz.
const A = process.env.CF_ACCOUNT, H = { Authorization: "Bearer " + process.env.CF_TOKEN };
const log = (...a) => console.log(...a);
const cf = async (p, o = {}) => { const r = await fetch("https://api.cloudflare.com/client/v4/" + p, { ...o, headers: { ...H, ...(o.headers || {}) } }); const j = await r.json().catch(() => ({})); return { ok: !!j.success, r: j.result, h: (j.errors || []).map(e => e.code + " " + e.message).join("; ") || r.status }; };
if (!A || !process.env.CF_TOKEN) { log("❌ Cloudflare bilgisi yok"); process.exit(1); }
const kod = await fetch("https://raw.githubusercontent.com/xfranerx53/bariyer-alarm/main/cloudflare/bariyer-bildirim.js?t=" + Date.now()).then(r => r.ok ? r.text() : "");
if (!/bariyer-alarm/.test(kod)) { log("❌ Sunucu kodu alınamadı"); process.exit(1); }
// KV
let ns = await cf(`accounts/${A}/storage/kv/namespaces?per_page=100`);
let kv = ns.ok && ns.r.find(x => x.title === "bariyer-bildirim");
if (!kv) { const c = await cf(`accounts/${A}/storage/kv/namespaces`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: "bariyer-bildirim" }) }); if (!c.ok) { log("❌ KV açılamadı:", c.h); process.exit(1); } kv = c.r; log("✅ KV açıldı"); }
else log("ℹ KV mevcut");
// Worker
const fd = new FormData();
fd.append("metadata", new Blob([JSON.stringify({ main_module: "worker.js", compatibility_date: "2024-09-01", bindings: [{ type: "kv_namespace", name: "KV", namespace_id: kv.id }] })], { type: "application/json" }));
fd.append("worker.js", new Blob([kod], { type: "application/javascript+module" }), "worker.js");
const p = await cf(`accounts/${A}/workers/scripts/bariyer-bildirim`, { method: "PUT", body: fd });
if (!p.ok) { log("❌ Yayın hatası:", p.h); process.exit(1); }
log("✅ bariyer-bildirim yayında");
// Zamanlayıcı: dakikada bir (otomatik güvenlik açma)
const sc = await cf(`accounts/${A}/workers/scripts/bariyer-bildirim/schedules`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify([{ cron: "* * * * *" }]) });
log(sc.ok ? "✅ Zamanlayıcı kuruldu (dakikada bir)" : "❌ Zamanlayıcı kurulamadı: " + sc.h);
const s = await cf(`accounts/${A}/workers/scripts/bariyer-bildirim/subdomain`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enabled: true }) });
log(s.ok ? "✅ workers.dev adresi açık" : "⚠ workers.dev açılamadı: " + s.h);
const sd = await cf(`accounts/${A}/workers/subdomain`);
if (sd.ok && sd.r && sd.r.subdomain) {
  const u = `https://bariyer-bildirim.${sd.r.subdomain}.workers.dev`;
  for (let i = 0; i < 10; i++) { const t = await fetch(u + "/").then(async x => x.status + " " + (await x.text()).slice(0, 60)).catch(() => "yok"); if (/^200/.test(t)) { log("✅ Cevap:", t); break; } await new Promise(r => setTimeout(r, 6000)); if (i === 9) log("⚠ Henüz cevap yok:", t); }
  log("ADRES=" + u.replace(sd.r.subdomain, "<alt>"));
  log("ALT_UZUNLUK=" + sd.r.subdomain.length);
}
