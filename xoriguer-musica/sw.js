// Xoriguer Música — funcionament sense connexió (només a la web; l'app d'Android i l'escriptori no en fan servir).
const CACHE = 'xoriguer-musica-v1.0.10-mirall';
const FITXERS = ['./', 'index.html', 'style.css', 'i18n.js', 'traduccions.js', 'manifest.webmanifest', 'xoriguer-actualitza.js',
  'js/app.js', 'js/util.js', 'js/plataforma.js', 'js/reproductor.js', 'js/biblioteca.js', 'js/vistes.js',
  'fonts/Montserrat-ExtraBold.ttf', 'icons/simbol.png', 'icons/favicon.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FITXERS)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.protocol === 'blob:') return;
  e.respondWith(fetch(e.request).then((resp) => {
    if (resp.ok && resp.type === 'basic') { const cp = resp.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); }
    return resp;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});
