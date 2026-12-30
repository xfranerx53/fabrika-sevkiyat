const CACHE = 'fabrika-v306';
const V = '?v=306';
const STOK = 'stok-resim-1';
try { importScripts('./dil-cekirdek.js' + V); } catch (x) {} // v306: bildirim çevirisi (yalnız dil seçen operatörde)
const LIB = 'lib-1'; // v268: Firebase dosyaları (lib/, sürüm numarası adında) bir kez iner, telefonda kalır
const ASSETS = ['./', './index.html', './manifest.webmanifest',
  './style.css'+V, './acilis.js'+V, './raporlar.js'+V, './xlsx-yaz.js'+V, './logo.js'+V, './app.js'+V, './taslak.js'+V, './hatakayit.js'+V, './yz.js'+V, './adrtam.js'+V, './yzmesaj.js'+V, './kurulum.js'+V, './musteri.js'+V, './musterikrm.js'+V, './oturum.js'+V, './vardiya.js'+V, './vardiyaplan.js'+V, './musfis.js'+V, './stokuret.js'+V, './iptal.js'+V, './vardiyagel.js'+V, './vardiyahafta.js'+V, './oncelik.js'+V, './beklenen.js'+V, './takip.js'+V, './eksik.js'+V, './urunsorun.js'+V, './isplan.js'+V, './geri.js'+V, './isgecmis.js'+V, './qrtara.js'+V, './ekran.js'+V, './dil-cekirdek.js'+V, './dil.js'+V, './dil-sozluk.txt'+V, './sevkgun.js'+V, './sevkkart.js'+V, './bilizin.js'+V, './sesyaz.js'+V, './ayarlar.js'+V, './yonetim.js'+V, './islem.js'+V, './yzcek.js'+V, './foto-onizleme.js'+V, './saat.js'+V, './sor.js'+V, './diyalog.js'+V,
  './qr.js'+V, './etkyazici.js'+V, './etiket.js'+V, './etiketbol.js'+V, './arizadefter.js'+V, './arama.js'+V, './teslim.js'+V, './toplu.js'+V, './israpor.js'+V, './fotookut.js'+V, './adrsec.js'+V, './talimat.js'+V, './tahsilat.js'+V, './bildirim.js'+V, './surum.js'+V, './maliyet.js'+V, './granul.js'+V, './pano.js'+V, './sipform.js'+V, './msgyap.js'+V, './sipmail.js'+V, './parcala.js'+V, './sayim.js'+V, './kolay.js'+V, './kisi.js'+V, './kurcizim.js'+V, './iscizim.js'+V, './kur.js'+V, './kalici.js'+V, './rehber.js'+V, './kilavuz.js'+V, './siparis/logo-mag.png', './siparis/logo-magpack.png', './baglanti.js'+V, './sw-kayit.js'+V, './yazi.js'+V, './hesap.js'+V, './mesaj.js'+V, './fabrika.js'+V, './yardim.js'+V, './gemini-model.js'+V,
  './icon-192.png', './icon-512.png', './apple-touch-icon.png', './favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(Promise.all([caches.open(CACHE).then(c => c.addAll(ASSETS)), caches.open(LIB).then(c => Promise.all(['./lib/firebase-app-8.10.1.js', './lib/firebase-auth-8.10.1.js', './lib/firebase-database-8.10.1.js'].map(u => c.match(u).then(r => r || c.add(u)))))]).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== STOK && k !== LIB && k !== 'dil').map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

let sonKopma = 0; // v201: son başarısız yeniden denemenin zamanı
// Sadece kendi dosyalarımızı yönet; Firebase (veritabanı/giriş) istekleri aynen ağa gider.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // Ağ öncelikli: güncel sürüm gelsin, internet yoksa önbellekten aç.
  // v201: (1) yalnız başarılı yanıt önbelleğe girer; (2) ağ başarısızsa önce önbelleğe bakılır, orada YOKSA (örn. yeni
  // sürümün dosyası) 0,7 sn sonra bir kez daha ağdan denenir; (3) index.html yedeği YALNIZ sayfa açılışında verilir —
  // eskiden .js isteğine de HTML veriliyordu, güncellemeden hemen sonra bağlantı kopunca «Unexpected token '<'» hataları
  // çıkıyor, uygulama açılmıyordu (16.12 kayıtları).
  // v254: stok ürün resimleri (stok/*.jpg) sürümden bağımsız saklanır, önce telefondakine bakılır; resim değişince dosya adı değişir.
  if (/\/stok\/[a-z0-9-]+\.jpg$/.test(url.pathname)) {
    e.respondWith(caches.open(STOK).then(c => c.match(req).then(r => r || fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }))));
    return;
  }
  if (/\/lib\/(firebase-[a-z]+|zxing-reader)-[\d.]+\.(js|wasm)$/.test(url.pathname)) { // v303: karekod okuyucusu da bir kez iner
    e.respondWith(caches.open(LIB).then(c => c.match(req).then(r => r || fetch(req).catch(() => new Promise(z => setTimeout(z, 700)).then(() => fetch(req))).then(res => { if (res.ok) c.put(req, res.clone()); return res; }))));
    return;
  }
  const sayfa = req.mode === 'navigate';
  // v257: sürüm numaralı dosyalar (?v=…) önce telefondaki kopyadan açılır (açılış hızlı), arkadan tazelenir. Yeni sürümün numarası farklı olduğu için eskisi verilmez.
  if (url.search === V) {
    e.respondWith(caches.open(CACHE).then(c => c.match(req).then(r => {
      const yeni = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; });
      if (r) { e.waitUntil(yeni.catch(() => {})); return r; }
      return yeni.catch(() => new Promise(z => setTimeout(z, 700)).then(() => fetch(req))).catch(() => Response.error());
    })));
    return;
  }
  const ag = () => fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  });
  const tekrar = () => (sayfa || Date.now() - sonKopma < 5000) ? Promise.reject()
    : new Promise(z => setTimeout(z, 700)).then(ag).catch(x => { sonKopma = Date.now(); throw x; });
  e.respondWith(
    ag().catch(() => caches.match(req).then(r => r || tekrar()
      .catch(() => (sayfa ? caches.match('./index.html') : undefined))
      .then(r2 => r2 || Response.error())))
  );
});

// Telefon bildirimine dokununca: açık uygulama penceresini öne getir (yoksa aç) ve hangi bildirime dokunulduğunu bildir
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const k = (e.notification.data && e.notification.data.k) || '';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) {
      if ('focus' in c) { try { c.postMessage({ bil: k }); } catch (x) {} return c.focus(); }
    }
    return self.clients.openWindow(self.registration.scope + '#bil=' + encodeURIComponent(k));
  }));
});

// v123: Uygulama KAPALIYKEN gelen bildirim (Cloudflare bildirim sunucusu -> standart Web Push)
// v125: bildirim gösterilince sunucuya «aldım» haberi gider (yönetici «Kimlerde çalışıyor?» listesinde görür)
// v306: operatör programda başka dil seçtiyse (dil.js «dil» önbelleğine yazar) telefona düşen bildirimin program yazısı da o dilde; veri ve yönetimin yazdığı mesaj aynen kalır
async function cevirBildirim(d) {
  try {
    if (/^(✉️|↩️|📢|⚠️ Üründe)/u.test(d.b || '') || !(await caches.has('dil'))) return;
    const r = await (await caches.open('dil')).match("./__dil"), dl = r && await r.text(); if (!dl || dl === 'tr' || !self.DILC) return;
    if (DILC.dil() !== dl) { const y = './dil-sozluk.txt' + V, s = (await caches.match(y)) || (await fetch(y)); DILC.kur(await s.text(), dl); }
    (/^📋 İş planınız/u.test(d.b || '') ? ['b'] : ['b', 'm']).forEach(k => { const c = d[k] && DILC.cevir(d[k]); if (c != null) d[k] = c; });
  } catch (x) {}
}
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { b: e.data ? e.data.text() : '' }; }
  const o = { body: d.m || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: d.key || 'fabrika', renotify: true, data: { k: d.key || '' }, vibrate: [200, 100, 200] };
  const goster = cevirBildirim(d).then(() => { o.body = d.m || ''; return self.clients.matchAll({ type: 'window', includeUncontrolled: true }); }).then(cs => {
    // uygulama ekranda açıksa sessiz göster (uygulama kendi uyarısını çıkarıyor); deneme bildirimi her zaman sesli
    if (!d.test && cs.some(c => c.visibilityState === 'visible')) o.silent = true;
    return self.registration.showNotification(d.b || 'MAG AMBALAJ', o);
  });
  const haber = (typeof d.cb === 'string' && /^https:\/\/[^\s]+$/.test(d.cb))
    ? self.registration.pushManager.getSubscription().then(s => s && fetch(d.cb + '/alindi', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ endpoint: s.endpoint, test: !!d.test }) })).catch(() => {})
    : Promise.resolve();
  e.waitUntil(Promise.all([goster, haber]));
});
