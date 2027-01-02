// Xoriguer Escàner · funcionament sense connexió de la web publicada (l'app de Windows i la d'Android ja porten els fitxers).
// Versió nova: canvia CACHE (i VERSIO de js/app.js).
const CACHE = 'xoriguer-escaner-1.3.0';
const FITXERS = ['./', 'index.html', 'js/xoriguer-tema.js', 'css/tema-grafit.css', 'manifest.json', 'css/app.css', 'marca/marca.css', 'marca/Montserrat-ExtraBold.ttf',
  'js/traduccions.js', 'js/idioma.js', 'js/motor.js', 'js/contingut.js', 'js/escaner.js', 'js/generador.js', 'js/fitxers.js', 'js/excel.js', 'js/ocr.js', 'js/app.js',
  'xoriguer-actualitza.js', 'vendor/zxing/zxing-full.js', 'vendor/zxing/zxing_full.wasm', 'vendor/pdfjs/pdf.min.mjs', 'vendor/pdfjs/pdf.worker.min.mjs',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/simbol.png', 'icons/favicon-64.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FITXERS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  // només les memòries cau d'aquesta app (el domini és compartit amb altres apps Xoriguer)
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('xoriguer-escaner-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  // només el que és d'aquesta app: ni altres orígens, ni altres carpetes del domini, ni /versions/
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope) || u.pathname.includes('/versions/')) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
