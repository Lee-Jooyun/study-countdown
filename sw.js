const CACHE = 'study-countdown-v3-offline';
const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';

const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  ...[
    'firebase-app.js',
    'firebase-auth.js',
    'firebase-firestore.js'
  ].map(x => SDK + x)
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k =>
          k.startsWith('study-countdown-') &&
          k !== CACHE
        ).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;

  const u = new URL(r.url);
  const scope = new URL(self.registration.scope);

  const local =
    u.origin === scope.origin &&
    u.pathname.startsWith(scope.pathname);

  const sdk = u.href.startsWith(SDK);

  if (!local && !sdk) return;

  e.respondWith((async () => {
    const c = await caches.open(CACHE);

    try {
      const res = await fetch(r);
      if (res.ok) await c.put(r, res.clone());
      return res;
    } catch (err) {
      return await c.match(r) ||
        (r.mode === 'navigate'
          ? await c.match('./index.html')
          : undefined) ||
        Response.error();
    }
  })());
});
