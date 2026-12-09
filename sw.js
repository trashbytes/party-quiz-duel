// GitHub Pages answers every file with `cache-control: max-age=600`, so a deploy stayed
// invisible for up to ten minutes — index.html and the modules came straight out of the
// browser cache. This worker sits in front of the app and fetches with `no-store`: what the
// page shows is always what the server has right now. The cache below only exists so the app
// still opens when the network is gone.
const RUNTIME = 'pqd-runtime-v1';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => event.waitUntil((async () => {
  // No versioned shell, nothing to migrate: drop every old copy and take over at once.
  for (const key of await caches.keys()) if (key !== RUNTIME) await caches.delete(key);
  await self.clients.claim();
})()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    try {
      const response = await fetch(request, { cache: 'no-store' });
      if (response.ok) {
        const copy = response.clone();
        caches.open(RUNTIME).then((cache) => cache.put(request, copy)).catch(() => {});
      }
      return response;
    } catch (error) {
      const cached = await caches.match(request);
      if (cached) return cached;
      throw error;
    }
  })());
});
