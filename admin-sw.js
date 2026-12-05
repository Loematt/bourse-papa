// Service worker de l'espace admin : rend la page installable, sans rien garder en cache.
// L'admin voit toujours les données à jour (réseau uniquement).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
