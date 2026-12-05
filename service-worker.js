const CACHE = 'entrena-activida-__CACHE_VERSION__';
const RECURSOS = __PRECACHE__;

self.addEventListener('install', (evento) => {
  evento.waitUntil(caches.open(CACHE).then((cache) => cache.addAll([...new Set(RECURSOS)])));
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil((async () => {
    const claves = await caches.keys();
    await Promise.all(claves.filter((clave) => clave.startsWith('entrena-activida-') && clave !== CACHE)
      .map((clave) => caches.delete(clave)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (evento) => {
  const ruta = new URL(evento.request.url);
  if (evento.request.method !== 'GET' || ruta.origin !== self.location.origin || ruta.pathname.startsWith('/api/')) return;
  if (evento.request.mode === 'navigate') {
    evento.respondWith(fetch(evento.request).catch(() => caches.open(CACHE).then((cache) => cache.match('/index.html'))));
  } else if (RECURSOS.includes(ruta.pathname)) {
    evento.respondWith(caches.open(CACHE).then(async (cache) => (await cache.match(ruta.pathname)) ?? fetch(evento.request)));
  }
});
