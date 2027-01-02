// Xoriguer Arxius — funcionament sense connexió de la demostració web.
const CACHE = 'xoriguer-arxius-v1.7.0';
const FITXERS = ['./', 'index.html', 'xoriguer-tema.js', 'tema-grafit.css', 'style.css', 'estil-full.css', 'estil-mat.css', 'full/plans.webp', 'full/metall.webp', 'full/mascara.svg', 'full/corba.svg', 'fonts/Jost-Regular.ttf', 'fonts/Jost-Medium.ttf', 'js/gir.js', 'i18n.js', 'traduccions.js', 'manifest.webmanifest', 'js/app.js', 'js/fs.js', 'js/util.js', 'js/visors.js', 'js/guia.js', 'js/ui.js', 'js/eines.js', 'vendor/qrcode.js',
  'fonts/Montserrat-ExtraBold.ttf', 'icons/simbol.png', 'icons/favicon.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FITXERS)).then(() => self.skipWaiting())));
// només les memòries velles d'AQUESTA app (el domini xoriguer.dev el comparteixen altres apps Xoriguer)
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('xoriguer-arxius-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // només les peticions de la carpeta d'aquesta app (ni altres orígens, ni altres apps, ni /versions/)
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.href.startsWith(self.registration.scope) || url.pathname.includes('/versions/')) return;
  e.respondWith(fetch(e.request).then((resp) => {
    if (resp.ok && resp.type === 'basic') { const cp = resp.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); }
    return resp;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});
