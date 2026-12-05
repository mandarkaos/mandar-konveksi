/* MANDAR KONVEKSI — service worker
   Cangkang aplikasi disimpan agar terbuka instan; data selalu dari server (Apps Script tidak pernah di-cache).
   NAIKKAN VERSI setiap rilis agar pengguna melihat "Versi baru tersedia — muat ulang". */
var VERSI = 'mandar-v1.1.2';
var CANGKANG = ['./', './index.html', './manifest.webmanifest', './css/style.css', './fonts/ikon.woff2', './js/config.js', './js/vendor/qrcode.js', './js/vendor/chart.umd.min.js',
  './js/app.js', './js/struk.js', './js/beranda.js', './js/pesanan.js', './js/stok.js', './js/produksi.js', './js/keuangan.js', './js/laporan.js', './js/pengaturan.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(CANGKANG.map(function (u) { return new Request(u, { cache: 'reload' }); })); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VERSI && k !== 'mandar-font'; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('message', function (e) { if (e.data === 'LEWATI_TUNGGU') self.skipWaiting(); });

self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  /* data server: selalu jaringan langsung */
  if (/script\.google(usercontent)?\.com$/.test(url.hostname) || /googleusercontent\.com$/.test(url.hostname)) return;
  /* font Google: simpan setelah dimuat pertama */
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.open('mandar-font').then(function (c) {
      return c.match(req).then(function (hit) {
        var net = fetch(req).then(function (r) { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(function () { return hit; });
        return hit || net;
      });
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  /* navigasi: cangkang dari cache (instan), diperbarui di latar */
  if (req.mode === 'navigate') {
    e.respondWith(caches.open(VERSI).then(function (c) {
      return c.match('./index.html').then(function (hit) {
        var net = fetch(req).then(function (r) { if (r.ok) c.put('./index.html', r.clone()); return r; }).catch(function () { return hit; });
        return hit || net;
      });
    }));
    return;
  }
  /* aset sendiri: cache dulu, segarkan di latar (stale-while-revalidate) */
  e.respondWith(caches.open(VERSI).then(function (c) {
    return c.match(req, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(req).then(function (r) { if (r.ok) c.put(req, r.clone()); return r; }).catch(function () { return hit; });
      return hit || net;
    });
  }));
});
