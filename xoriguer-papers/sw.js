// Service worker: l'app funciona sense connexió. Canvia VERSIO quan publiquis canvis.
const VERSIO = 'pdc-v19-opcions';
const FITXERS = [
  './',
  'index.html', 'js/xoriguer-tema.js', 'css/tema-grafit.css',
  'manifest.webmanifest',
  'css/styles.css',
  'marca/marca.css',
  'marca/Montserrat-ExtraBold.ttf',
  'js/app.js',
  'js/i18n.js',
  'js/i18n-es.js',
  'js/i18n-fr.js',
  'js/i18n-en.js',
  'js/nomina/calc.js',
  'js/nomina/textos.js',
  'js/nomina/vistes.js',
  'js/nomina/model145.js',
  'js/nomina/exemple.js',
  'js/nomina/llegeix-pdf.js',
  'js/nomina/vista-pdf.js',
  'js/llum/calc.js',
  'js/llum/textos.js',
  'js/llum/vistes.js',
  'js/llum/exemple.js',
  'js/llum/llegeix-pdf.js',
  'js/llum/vista-pdf.js',
  'js/pdf-text.js',
  'js/pdf-ui.js',
  'js/punts.js',
  'js/historial.js',
  'js/informe.js',
  'js/ocr.js',
  'js/llum/bo-social.js',
  'js/llum/vista-bo-social.js',
  'data/index.json',
  'data/nomina-2026.json',
  'data/llum-2026.json',
  'icons/icon-64.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/nomina.svg',
];

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(VERSIO).then((c) => c.addAll(FITXERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil(
    caches.keys()
      // només les memòries cau d'aquesta app (prefix pdc-): el domini és compartit amb altres apps Xoriguer
      .then((claus) => Promise.all(claus.filter((k) => k.startsWith('pdc-') && k !== VERSIO).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Xarxa primer (per tenir sempre les dades actualitzades), memòria cau si no hi ha connexió.
self.addEventListener('fetch', (ev) => {
  if (ev.request.method !== 'GET') return;
  // només el que és d'aquesta app: ni altres orígens, ni altres carpetes del domini, ni /versions/
  const url = new URL(ev.request.url);
  if (url.origin !== location.origin || !url.href.startsWith(self.registration.scope) || url.pathname.includes('/versions/')) return;
  ev.respondWith(
    // cache: 'no-cache' → sempre pregunta al servidor si hi ha versió nova (dades de l'any, codi)
    fetch(ev.request, { cache: 'no-cache' })
      .then((resp) => {
        if (!resp.ok) return resp;
        const copia = resp.clone();
        caches.open(VERSIO).then((c) => c.put(ev.request, copia));
        return resp;
      })
      .catch(() => caches.match(ev.request, { ignoreSearch: true }).then((r) => r || Response.error())),
  );
});
