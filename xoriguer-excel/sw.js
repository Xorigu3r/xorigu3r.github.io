// Xoriguer Excel · service worker (només a la web amb https): l'app funciona sense connexió.
const CACHE = 'xoriguer-excel-1.2.1-mirall';
const FITXERS = ['./', 'index.html', 'style.css', 'i18n.js', 'traduccions.js', 'xoriguer-actualitza.js', 'manifest.webmanifest',
  'js/app.js', 'js/estat.js', 'js/fitxers.js', 'js/formules.js', 'js/graella.js', 'js/plataforma.js', 'js/util.js', 'js/codis.js', 'js/grafics.js', 'js/dades.js', 'js/fitxa.js', 'js/autodesa.js', 'js/imprimeix.js', 'js/ocr.js',
  'vendor/xlsx.full.min.js', 'vendor/exceljs.min.js', 'fonts/Montserrat-ExtraBold.ttf', 'fonts/barres/LibreBarcode39-Regular.ttf', 'fonts/barres/LibreBarcode128-Regular.ttf', 'icons/simbol.png', 'icons/icon-192.png', 'icons/favicon.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FITXERS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // xarxa primer (sempre la darrera versió); sense connexió, la còpia
  e.respondWith(fetch(e.request).then((r) => { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
