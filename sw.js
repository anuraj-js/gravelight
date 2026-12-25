const PREFIX = 'gravelight-';
const CACHE = `${PREFIX}v3`;

const ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './manifest.json',
  './images/icon-192.png',
  './images/icon-512.png',
  './js/main.js',
  './js/config.js',
  './js/core/canvas.js',
  './js/core/input.js',
  './js/core/loop.js',
  './js/core/storage.js',
  './js/entities/player.js',
  './js/entities/monster.js',
  './js/world/chunks.js',
  './js/world/path.js',
  './js/world/collision.js',
  './js/world/items.js',
  './js/world/events.js',
  './js/world/shopData.js',
  './js/render/effects.js',
  './js/render/background.js',
  './js/audio/sound.js',
  './js/ui/screens.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      // 'reload' skips the browser's HTTP cache, so we store fresh files
      .then((c) => c.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      // only delete old Gravelight caches, not other apps on the same domain
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  const cachePromise = caches.open(CACHE);

  // check the internet and update the cache
  const network = cachePromise.then(async (cache) => {
    const res = await fetch(req, { cache: 'no-cache' });
    if (res.ok) await cache.put(req, res.clone()).catch(() => {});
    return res;
  });

  // keep the worker alive until the update finishes; ignore offline errors
  e.waitUntil(network.catch(() => {}));

  // cached copy first, network only if it isn't cached
  e.respondWith(
    cachePromise
      .then((cache) => cache.match(req, { ignoreSearch: req.mode === 'navigate' }))
      .then((cached) => cached || network)
  );
});