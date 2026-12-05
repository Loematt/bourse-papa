// Service worker de l'espace admin (v1.4) : rend la page installable, sans rien garder en cache.
// Les pages sont toujours redemandées au serveur (pas de cache navigateur), pour voir la dernière version.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request.url, {cache: 'no-store'}).catch(() => fetch(e.request)));
});
