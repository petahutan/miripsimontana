/* sw.js - Service Worker Mirip Simontana
   Naikkan VERSI setiap kali Anda mengubah berkas frontend agar semua perangkat memperbarui cache. */
const VERSI = 'mirip-simontana-v23';
const STATIS = ['./', './index.html', './css/style.css', './js/config.js', './js/i18n.js', './js/app.js', './manifest.json', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './ikon-data.txt'];
// API Google Apps Script dan tile peta TIDAK pernah disimpan di cache (selalu data terbaru dari jaringan)
const LEWATI = /(script\.google\.com|googleusercontent\.com|arcgisonline\.com|opentopomap\.org|kehutanan\.go\.id|menlhk\.go\.id)$/;

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSI).then(function (c) { return Promise.all(STATIS.map(function (u) { return c.add(u).catch(function () {}); })); }));
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VERSI; }).map(function (k) { return caches.delete(k); })); }));
  self.clients.claim();
});

// Berkas statis: tampil instan dari cache, lalu diperbarui diam-diam di latar belakang (stale-while-revalidate)
self.addEventListener('fetch', function (e) {
  const r = e.request;
  if (r.method !== 'GET') return;
  if (LEWATI.test(new URL(r.url).hostname)) return;
  e.respondWith((async function () {
    const c = await caches.open(VERSI), lama = await c.match(r);
    const baru = fetch(r).then(function (res) { if (res && (res.ok || res.type === 'opaque')) c.put(r, res.clone()); return res; }).catch(function () { return lama; });
    e.waitUntil(baru.catch(function () {}));
    return lama || baru;
  })());
});
