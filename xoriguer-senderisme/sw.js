// Xoriguer Senderisme — només per a la versió web: guarda l'app per poder-la obrir sense connexió (els mapes van a part, a IndexedDB).
const CACHE = 'xsender-1.5.0';
const FITXERS = ['./', 'index.html', 'xoriguer-tema.js', 'tema-grafit.css', 'idioma-inici.js', 'style.css', 'app.js', 'calcul.js', 'db.js', 'natiu.js', 'i18n.js', 'traduccions.js', 'rutes.js', 'mapes.js', 'osm.js',
  'comunitat.js', 'descobreix.js', 'fitxa.js', 'planifica.js', 'grava.js', 'meves.js', 'inici.js', 'xoriguer-actualitza.js', 'capacitor.js',
  'lib/leaflet.js', 'lib/leaflet.css', 'fonts/Montserrat-ExtraBold.ttf', 'icons/favicon.png', 'icons/icon-192.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FITXERS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('xsender-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  const base = new URL('./', self.registration.scope).pathname;
  if (u.origin !== location.origin || e.request.method !== 'GET' || !u.pathname.startsWith(base) || u.pathname.includes('/versions/')) return;
  e.respondWith(fetch(e.request).then((r) => { if (!r.ok) return r; const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
