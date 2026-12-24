// «Mis tickets»: abre sin conexión y recibe fotos desde «Compartir» en Android.
const C = 'tickets-app-13', BASE = ['./', 'app.js', 'leer.js', 'cuentas.js', 'extracto.js', 'icono-192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  // Solo las copias viejas de esta app: en esta dirección hay otras webs con las suyas.
  for (const k of await caches.keys()) if (k.startsWith('tickets-app-') && k !== C) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method === 'POST' && u.pathname.endsWith('/compartir')) {
    e.respondWith((async () => {
      const c = await caches.open('tickets-compartidos'), f = (await e.request.formData()).getAll('fotos');
      for (let i = 0; i < f.length; i++) await c.put(`compartido-${Date.now()}-${i}`, new Response(f[i], { headers: { 'Content-Type': f[i].type } }));
      return Response.redirect('./#subir', 303);
    })());
    return;
  }
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // «no-cache»: GitHub deja guardar cada archivo 10 minutos, y se vería la versión vieja.
  // Primero la red, para tener siempre la última versión; sin conexión, la copia.
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))); } return r; }).catch(async () => (await (await caches.open(C)).match(e.request, { ignoreSearch: true })) || Response.error()));
});
