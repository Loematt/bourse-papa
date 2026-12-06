// Garde l'application disponible hors connexion (cache d'abord, réseau ensuite).
// Les fichiers sont toujours relus sur le réseau à l'installation (cache:'reload') ; merci-papa.js porte la version dans son adresse.
const C='bourse-papa-v1.18' /* = VERSION de index.html */,F=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png','favicon.svg','favicon-32.png','merci-papa.js?v=1.18'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==C).map(n=>caches.delete(n)))));self.clients.claim()});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
 const u=new URL(e.request.url);
 // Jamais de cache pour Supabase, les CDN ou l'espace admin : seulement les fichiers de l'appli voyageurs
 if(u.origin!==location.origin||/\/admin(\.html|-[^/]*)?$/.test(u.pathname)||u.pathname.includes('/admin-'))return;
 // La page elle-même : réseau d'abord (pour recevoir chaque livraison), cache si hors connexion
 if(e.request.mode==='navigate'||u.pathname.endsWith('/index.html')){
  e.respondWith(fetch(e.request,{cache:'no-store'}).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put('index.html',cp)).catch(()=>{});return res}).catch(()=>caches.match('index.html').then(r=>r||caches.match('./'))));return}
 e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(e.request,cp)).catch(()=>{});return res}).catch(()=>caches.match('index.html'))))});
