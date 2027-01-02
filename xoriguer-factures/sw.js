// Xoriguer Factures — funcionament sense connexió (la interfície; el correu sempre necessita Internet).
const CACHE = 'xoriguer-factures-v1.5.0';
const FITXERS = ['./', 'index.html', 'xoriguer-tema.js', 'tema-grafit.css', 'style.css', 'factures.css', 'i18n.js', 'traduccions.js', 'manifest.webmanifest',
  'js/principal.js', 'js/util.js', 'js/plataforma.js', 'js/compte.js', 'js/graph.js', 'js/demo.js', 'js/analisi.js', 'js/cerca.js',
  'js/enviament.js', 'js/resum.js', 'js/zip.js', 'js/visor.js', 'js/tiquets.js', 'js/recordatori.js', 'js/guia.js',
  'vendor/pdfjs/pdf.min.mjs', 'vendor/pdfjs/pdf.worker.min.mjs', 'vendor/pdf-lib.esm.min.js', 'fonts/Montserrat-ExtraBold.ttf',
  'icons/simbol.png', 'icons/favicon.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FITXERS)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('xoriguer-factures-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // només el que és d'aquesta app (el domini el comparteixen altres apps Xoriguer)
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.href.startsWith(self.registration.scope) || url.pathname.includes('/versions/')) return;
  e.respondWith(fetch(e.request).then((resp) => {
    if (resp.ok && resp.type === 'basic') { const cp = resp.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); }
    return resp;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});
