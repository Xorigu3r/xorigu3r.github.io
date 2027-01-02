/* Service worker: l'app funciona sense connexió (el mapa necessita xarxa). */
const VERSIO = 'xa-1.1.0-opcions';
const FITXERS = [
  './', 'index.html', 'xoriguer-tema.js', 'tema-grafit.css', 'app.css', 'marca/marca.css', 'marca/Montserrat-ExtraBold.ttf', 'app.js', 'i18n.js', 'traduccions.js', 'manifest.webmanifest',
  'icons/simbol.png', 'icons/falco.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/favicon.png', 'icons/apple-touch-icon.png',
  'vendor/leaflet/leaflet.css', 'vendor/leaflet/leaflet.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSIO).then((c) => c.addAll(FITXERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    // només les memòries cau d'Aparcament (prefix xa-): el domini és compartit amb altres apps
    .then((claus) => Promise.all(claus.filter((k) => k.startsWith('xa-') && k !== VERSIO && k !== VERSIO + '-mapa').map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Rajoles del mapa: xarxa primer, i si no n'hi ha, el que hi hagi a la memòria cau.
  if (url.protocol === 'https:' && url.hostname === 'tile.openstreetmap.org') {
    e.respondWith(fetch(e.request).then((r) => {
      if (r.ok || r.type === 'opaque') {
        const copia = r.clone();
        caches.open(VERSIO + '-mapa').then((c) => c.put(e.request, copia));
      }
      return r;
    }).catch(() => caches.match(e.request)));
    return;
  }
  // La resta, només el que és d'aquesta app (el domini és compartit amb altres apps Xoriguer).
  if (url.origin !== location.origin || !url.href.startsWith(self.registration.scope) || url.pathname.includes('/versions/')) return;
  // Memòria cau primer, i actualització en segon pla.
  e.respondWith(caches.match(e.request).then((guardat) => {
    const xarxa = fetch(e.request).then((r) => {
      if (r.ok) {
        const copia = r.clone();
        caches.open(VERSIO).then((c) => c.put(e.request, copia));
      }
      return r;
    }).catch(() => guardat || Response.error());
    return guardat || xarxa;
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((cl) => cl.length ? cl[0].focus() : self.clients.openWindow('./')));
});
