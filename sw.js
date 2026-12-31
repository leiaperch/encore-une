// Jeu disponible hors ligne. Réseau d'abord (pour recevoir les mises à jour), cache sinon.
const CACHE = 'encore-une-v2';
const FILES = ['./', 'css/style.css', 'manifest.webmanifest', 'fonts/spicy-rice.woff2', 'fonts/grandstander.woff2', 'icons/icone-192.png', 'icons/icone-180.png',
  'vendor/three.min.js', ...['main', 'game', 'house', 'items', 'levels', 'audio', 'kit', 'objets', 'perso', 'papier', 'maison', 'studio', 'vue', 'affiche'].map((f) => `src/${f}.js`)];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('encore-une-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
