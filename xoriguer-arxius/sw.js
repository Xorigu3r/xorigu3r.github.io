// Xoriguer Arxius — funcionament sense connexió de la demostració web.
const CACHE = 'xoriguer-arxius-v1.3.0-relleu3d-mirall';
const FITXERS = ['./', 'index.html', 'style.css', 'i18n.js', 'traduccions.js', 'manifest.webmanifest', 'js/app.js', 'js/fs.js', 'js/util.js', 'js/visors.js', 'js/guia.js', 'js/ui.js', 'js/eines.js', 'vendor/qrcode.js',
  'fonts/Montserrat-ExtraBold.ttf', 'icons/simbol.png', 'icons/favicon.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FITXERS)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((resp) => {
    if (resp.ok && resp.type === 'basic') { const cp = resp.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); }
    return resp;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});
