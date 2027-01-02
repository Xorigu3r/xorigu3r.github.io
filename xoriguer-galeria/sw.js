// Xoriguer Galeria — funcionament sense connexió (només a la web de demostració; l'app d'Android no en fa servir).
const CACHE = 'xoriguer-galeria-v1.6.0';
const FITXERS = ['./', 'index.html', 'xoriguer-tema.js', 'tema-grafit.css', 'style.css', 'i18n.js', 'traduccions.js', 'manifest.webmanifest', 'xoriguer-actualitza.js',
  'js/app.js', 'js/util.js', 'js/plataforma.js', 'js/graella.js', 'js/gir.js', 'js/partida.js', 'estil-full.css', 'estil-mat.css', 'fonts/Jost-Regular.ttf', 'fonts/Jost-Medium.ttf', 'full/metall.webp', 'full/plans.webp', 'full/mascara.svg', 'full/corba.svg', 'js/visor.js', 'js/editor.js',
  'fonts/Montserrat-ExtraBold.ttf', 'icons/simbol.png', 'icons/favicon.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FITXERS)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('xoriguer-galeria-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // només el que és d'aquesta app (el domini el comparteixen altres apps Xoriguer)
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)
    || url.pathname.includes('/_xgaleria_/') || url.pathname.includes('/versions/')) return;
  e.respondWith(fetch(e.request).then((resp) => {
    if (resp.ok && resp.type === 'basic') { const cp = resp.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); }
    return resp;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});
