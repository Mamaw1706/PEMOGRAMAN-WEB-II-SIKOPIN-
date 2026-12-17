/* ==========================================================================
   KopKita - Service worker (PWA offline shell)
   Strategi:
   - Navigasi: network-first, fallback ke cache lalu 404.html offline.
   - Aset statis (JS/CSS/SVG): stale-while-revalidate.
   Tidak pernah menyimpan respons POST atau data sensitif.
   ========================================================================== */

const CACHE_NAME = 'kopkita-v4';
const CORE_ASSETS = [
  './',
  './index.html',
  './404.html',
  './manifest.webmanifest',
  './assets/css/style.css',
  './assets/img/logo-kopkita.svg',
  './assets/js/app.js',
  './assets/js/data.js',
  './assets/js/ledger.js',
  './assets/js/seed.js',
  './assets/js/ui.js',
  './assets/js/charts.js',
  './assets/js/runner.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match('./404.html')))
    );
    return;
  }

  if (/\.(js|css|svg|png|webmanifest)$/.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const network = fetch(request)
          .then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
            }
            return response;
          })
          .catch(() => cached);
        return cached || network;
      })
    );
  }
});
