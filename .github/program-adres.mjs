// v301 (sahibin isteği 30.12.2026): çalışanlara gönderilen adreste GitHub kullanıcı adı görünmesin → program.magambalaj.com = Firebase Hosting (sevkiyat-fc22b).
// Eski adresler (github.io, web.app) çalışmaya devam eder: kurulu telefonların oturumu ve bildirimi adrese bağlıdır, yönlendirme YAPILMAZ.
// yap=false: yalnız okur. yap=true: Firebase'e alan adını ekler, Cloudflare'e yalnız bu alt adresin eksik kaydını yazar; var olan kayıtlara dokunmaz.
export default async function ({ admin, env, log, yap }) {
  const AD = "program.magambalaj.com", KOK = "https://firebasehosting.googleapis.com/v1beta1/projects/sevkiyat-fc22b/sites/sevkiyat-fc22b/customDomains";
  const tok = (await admin.app().options.credential.getAccessToken()).access_token, GH = { Authorization: "Bearer " + tok, "Content-Type": "application/json" };
  const gg = async (u, o) => { const r = await fetch(u, { headers: GH, ...o }), j = await r.json().catch(() => ({})); return { ok: r.ok, r: j, h: (j.error && (j.error.status + " " + j.error.message)) || r.status }; };
  const CH = { Authorization: "Bearer " + env("CF_TOKEN"), "Content-Type": "application/json" };
  const cf = async (p, o) => { const r = await fetch("https://api.cloudflare.com/client/v4/" + p, { headers: CH, ...o }), j = await r.json().catch(() => ({})); return { ok: !!j.success, r: j.result, h: (j.errors || []).map(e => e.code + " " + e.message).join("; ") || r.status }; };
  const z = await cf("zones?name=magambalaj.com"); log("ℹ Alan adı (Cloudflare):", z.ok ? (z.r[0] ? z.r[0].status : "bu hesapta görünmüyor") : "okunamadı " + z.h);
  const Z = z.ok && z.r[0] && z.r[0].id, kayit = async () => Z ? await cf(`zones/${Z}/dns_records?name=${AD}`) : { ok: false, h: "alan adı yok" };
  let k = await kayit(); log("ℹ Alt adresin DNS kaydı:", k.ok ? k.r.map(x => x.type + (x.proxied ? " (vekil)" : "")).join(", ") || "yok" : "okunamadı " + k.h);
  if (Z) { const p = await cf(`zones/${Z}`); log("ℹ Anahtarın yetkisi:", p.ok ? (p.r.permissions || []).filter(x => /dns|zone/.test(x)).join(" ") || "-" : p.h); }
  const d = await cf(`accounts/${env("CF_ACCOUNT")}/workers/domains`); log("ℹ Sunucuya bağlı alt adresler:", d.ok ? d.r.map(x => x.hostname + "→" + x.service).join(", ") || "-" : d.h);
  let c = await gg(KOK + "/" + AD); log("ℹ Firebase'de alan adı:", c.ok ? [c.r.hostState, c.r.ownershipState, c.r.cert && c.r.cert.state].join(" / ") : c.h);
  const l = await gg(KOK); log("ℹ Firebase alan adı listesi okunuyor mu:", l.ok ? "evet, " + (l.r.customDomains || []).length + " kayıt" : l.h);
  if (!yap) return 0;
  if (!c.ok) { const y = await gg(KOK + "?customDomainId=" + AD, { method: "POST", body: "{}" }); if (!y.ok) { log("❌ Firebase'e eklenemedi:", y.h); return 1; } log("✅ Firebase'e eklendi"); await new Promise(r => setTimeout(r, 6000)); c = await gg(KOK + "/" + AD); }
  const IST = ((c.r.requiredDnsUpdates && c.r.requiredDnsUpdates.desired) || []).flatMap(x => x.records || []).filter(x => x.requiredAction === "ADD");
  log("ℹ Firebase'in istediği kayıt:", IST.map(x => x.type + " " + x.rdata).join(" | ") || "yok");
  let hata = 0; const V = k.ok ? k.r : [];
  for (const x of IST) { if (String(x.domainName).replace(/\.$/, "") !== AD) { log("⚠ Başka ad istendi, atlandı"); continue; }
    if (V.some(y => y.type === x.type && y.content === x.rdata)) continue;
    const y = await cf(`zones/${Z}/dns_records`, { method: "POST", body: JSON.stringify({ type: x.type, name: AD, content: x.rdata, proxied: false, ttl: 1, comment: "Fabrika programı (Firebase Hosting)" }) }); if (y.ok) log("✅ DNS kaydı yazıldı:", x.type); else { hata++; log("❌ DNS kaydı yazılamadı:", y.h); } }
  for (let i = 0; i < 20; i++) { c = await gg(KOK + "/" + AD); const s = [c.r.hostState, c.r.ownershipState, c.r.cert && c.r.cert.state].join(" / "), t = await fetch("https://" + AD + "/").then(r => r.status, () => 0); if (t === 200) { log("✅ Adres açıldı:", s); return hata; } if (i % 5 === 0) log("… bekleniyor:", s, t || ""); await new Promise(r => setTimeout(r, 30000)); }
  log("⚠ Adres henüz açılmadı; sertifika birkaç saat sürebilir."); return hata;
}
