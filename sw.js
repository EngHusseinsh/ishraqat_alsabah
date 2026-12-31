const CACHE='ishraq-offline-v7';
const ASSETS=[
  './',
  './index.html',
  './style.css',
  './app.js',
  './manifest.json',
  './icon.svg',
  './fajr-192.png',
  './fajr-512.png',
  './fajr-maskable-512.png',
  './fajr-apple-180.png',
  './badge-96.png',
  './tajawal-400.woff2',
  './tajawal-700.woff2',
  './el-messiri-700.woff2',
  './amiri-400.woff2'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // الشبكة أولاً حتى تصل التحديثات، والنسخة المحفوظة عند انقطاع أو بطء الإنترنت.
  if (url.origin !== self.location.origin) return;
  const network = (async () => {
    const response = await fetch(request, {cache: 'no-cache'});
    if (response.ok) {
      const cache = await caches.open(CACHE);
      await cache.put(request, response.clone());
    }
    return response;
  })();
  event.waitUntil(network.catch(() => {}));
  event.respondWith((async () => {
    const cached = (await caches.match(request)) ||
      (request.mode === 'navigate' ? await caches.match('./index.html') : undefined);
    if (!cached) return network;
    const slow = new Promise(resolve => setTimeout(() => resolve(cached), 3000));
    return Promise.race([network.then(r => r.ok ? r : cached).catch(() => cached), slow]);
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({type:'window', includeUncontrolled:true}).then(list => {
      for (const client of list) {
        if ('focus' in client) return client.focus();
      }
      return clients.openWindow('./index.html');
    })
  );
});
