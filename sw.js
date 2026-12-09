// Copyright Reserved A Sairam Kumar Patro
// ClearFX Reconciler - PWA Offline App-Shell Service Worker (sw.js)

const CACHE_NAME = 'clearfx-pwa-spatial-v31';
const APP_SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.svg',
  './icons/icon-512.svg',
  './icons/og-banner.svg'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(APP_SHELL_ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys
          .filter(function (k) { return k !== CACHE_NAME; })
          .map(function (k) { return caches.delete(k); })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', function (event) {
  const req = event.request;

  // Never intercept POST API calls to Google Apps Script or dynamic FX calls cleanly when online
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Network-first with cache fallback for Live Global 165+ Spot & Historical FX APIs
  if (
    url.hostname.indexOf('frankfurter.dev') !== -1 ||
    url.hostname.indexOf('open.er-api.com') !== -1 ||
    url.hostname.indexOf('jsdelivr.net') !== -1 ||
    url.hostname.indexOf('currency-api.pages.dev') !== -1
  ) {
    event.respondWith(
      fetch(req)
        .then(function (res) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(function (c) { c.put(req, clone); });
          return res;
        })
        .catch(function () {
          return caches.match(req);
        })
    );
    return;
  }

  // Network-first for static PWA App Shell so UI/CSS updates appear immediately on reload!
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then(function (res) {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then(function (c) { c.put(req, clone); });
          }
          return res;
        })
        .catch(function () {
          return caches.match(req);
        })
    );
  }
});
