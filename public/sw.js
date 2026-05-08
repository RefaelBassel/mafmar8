// Service worker for the Gemara Study PWA.
//
// Two responsibilities:
//   1. Provide a `fetch` event listener — Chrome refuses to surface the
//      "Install app" prompt unless one exists. The listener can be a no-op
//      passthrough (which is what we do for most requests).
//   2. Cache the app shell so the offline page works after first visit.
//
// We intentionally skip caching API responses (`/api/*`) — those must always
// hit the network so progress is fresh and the database is the source of
// truth.

const CACHE = 'gemara-shell-v1';
const SHELL_ASSETS = [
  '/',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/icon-512.png',
  '/icon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      cache.addAll(SHELL_ASSETS).catch(() => {
        /* tolerate single-asset failures during dev */
      })
    )
  );
  // Activate this SW immediately on next page load
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  // Drop old shell caches when version bumps
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Only handle GET requests
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // API routes: always go to the network. No caching.
  if (url.pathname.startsWith('/api/')) {
    return; // passthrough
  }

  // Same-origin static assets and pages: stale-while-revalidate.
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        const networkPromise = fetch(req)
          .then((res) => {
            if (res.ok && res.type === 'basic') cache.put(req, res.clone());
            return res;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    );
  }
  // Cross-origin (Google Fonts etc.): let the browser handle it.
});
