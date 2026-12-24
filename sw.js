/* imsad.lol app mode: always tries the network first so changes show up straight away,
   and falls back to the last saved copy when offline. */
const CACHE = 'imsad-v6';
const CORE = ['/', '/img/avatar.jpg?v=2', '/img/swag.jpg', '/img/bg.jpg', '/img/moon.jpg', '/img/moon-blood.jpg', '/img/santa-hat.webp', '/img/santa-tail.webp', '/img/ghost.webp', '/img/masked-tab-icon.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).catch(() => {}));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  // leave audio range requests, other methods and other sites alone
  if (req.method !== 'GET' || req.headers.has('range')) return;
  if (new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then(hit => hit || (req.mode === 'navigate' ? caches.match('/') : undefined)))
  );
});
