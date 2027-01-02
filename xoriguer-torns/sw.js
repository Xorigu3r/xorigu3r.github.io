// Xoriguer Torns: funciona sense connexió (primer la xarxa, si no la memòria cau).
// El domini el comparteixen altres apps Xoriguer: només s'esborren les memòries d'aquesta app i només es respon dins la seva carpeta.
const CACHE = 'xtorns-1.3.0';
const FITXERS = ['./', 'index.html', 'xoriguer-tema.js', 'tema-grafit.css', 'style.css', 'inici.js', 'app.js', 'torns.js', 'taula.js', 'pdf.js', 'informes.js', 'i18n.js', 'traduccions.js', 'xoriguer-actualitza.js', 'manifest.webmanifest', 'fonts/Montserrat-ExtraBold.ttf', 'icons/icon-192.png'];
const ABAST = new URL('./', self.location).pathname;
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FITXERS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('xtorns-') && x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || !u.pathname.startsWith(ABAST) || u.pathname.includes('/versions/')) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request)));
});
