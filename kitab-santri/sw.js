/* KITAB SANTRI service worker: pembukaan berikutnya langsung dari cache HP,
   tidak mengunduh ulang JS/CSS/data. Naikkan versi cache ini setiap app berubah. */
var CACHE = 'kitab-santri-20270102c';
var INTI = [
  './',
  'app/app-20270102b.css',
  'app/app-20270102c.js',
  'data/katalog-20270102c.json'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(INTI); })
      .then(function () { return self.skipWaiting(); })
      .catch(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;

  /* Halaman utama: ambil versi terbaru dulu, cache hanya cadangan offline. */
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        var salin = res.clone();
        caches.open(CACHE).then(function (c) { c.put('./', salin); });
        return res;
      }).catch(function () {
        return caches.match('./');
      })
    );
    return;
  }

  /* Berkas berversi nama (app/, data/, font): cache dulu, unduh sekali saja. */
  if (/\/(app|data|data-full)\//.test(url.pathname) || /\.ttf$/.test(url.pathname)) {
    e.respondWith(
      caches.match(req, { ignoreSearch: true }).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res.ok) {
            var salin = res.clone();
            caches.open(CACHE).then(function (c) { c.put(req, salin); });
          }
          return res;
        });
      })
    );
  }
});
