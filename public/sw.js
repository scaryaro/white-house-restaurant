/* White House service worker: offline fallback + menu caching. Never touches admin, POSTs or order APIs. */
const VERSION = 'wh-v2';
const SHELL = `${VERSION}-shell`, RUNTIME = `${VERSION}-runtime`, STATIC = `${VERSION}-static`;
// Only lightweight assets are precached. Pre-rendering / and /menu during install competes with
// live traffic (it once delayed a login POST by ~20s), so those pages are cached at runtime instead.
const PRECACHE = ['/offline', '/icons/photo_2026-12-13_22-07-32.jpg'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => Promise.allSettled(PRECACHE.map((u) => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const staleWhileRevalidate = async (req, cacheName) => {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req);
  const net = fetch(req).then((res) => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => hit);
  return hit || net;
};

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.startsWith('/admin') || url.pathname.startsWith('/api/v1/admin') || url.pathname.startsWith('/api/v1/orders') || url.pathname.startsWith('/api/v1/files') || url.pathname === '/checkout' || url.pathname === '/track') return;

  if (url.pathname === '/api/v1/menu' || url.pathname === '/api/v1/settings') return e.respondWith(staleWhileRevalidate(req, RUNTIME));
  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/') || url.pathname.startsWith('/api/v1/media/')) return e.respondWith(staleWhileRevalidate(req, STATIC));

  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((res) => { const copy = res.clone(); if (res.ok) caches.open(SHELL).then((c) => c.put(req, copy)); return res; })
      .catch(async () => (await caches.match(req)) || (await caches.match('/offline')) || Response.error()));
  }
});
