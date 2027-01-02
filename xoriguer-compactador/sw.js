// Xoriguer Compactador — funcionament sense connexió i recepció de fitxers compartits (share_target).
const CACHE = 'xoriguer-compactador-v1.3.0';
const FITXERS = ['./', 'index.html', 'xoriguer-tema.js', 'tema-grafit.css', 'style.css', 'i18n.js', 'traduccions.js', 'app.js', 'motor.js', 'manifest.webmanifest',
  'vendor/7zz.es6.js', 'vendor/7zz.wasm', 'fonts/Montserrat-ExtraBold.ttf',
  'icons/simbol.png', 'icons/favicon.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FITXERS)).then(() => self.skipWaiting())));
// només les memòries velles d'AQUESTA app (el domini xoriguer.dev el comparteixen altres apps Xoriguer)
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('xoriguer-compactador-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));

async function rebCompartits(req) {
  try {
    const fd = await req.formData();
    const c = await caches.open('xc-compartits');
    let i = 0;
    for (const f of fd.getAll('fitxers')) {
      if (!(f instanceof File)) continue;
      await c.put(new Request('./compartit/' + Date.now() + '-' + (i++)), new Response(f, { headers: { 'X-Nom': encodeURIComponent(f.name) } }));
    }
  } catch (e) { /* res */ }
  return Response.redirect('./?compartit=1', 303);
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // només les peticions de la carpeta d'aquesta app (ni altres orígens, ni altres apps, ni /versions/)
  if (url.origin !== location.origin || !url.href.startsWith(self.registration.scope) || url.pathname.includes('/versions/')) return;
  if (e.request.method === 'POST' && url.pathname.endsWith('/compartit')) { e.respondWith(rebCompartits(e.request)); return; }
  if (e.request.method !== 'GET') return;
  // primer la xarxa (versió al dia); sense connexió, la memòria cau
  e.respondWith(fetch(e.request).then((resp) => {
    if (resp.ok && resp.type === 'basic') { const cp = resp.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); }
    return resp;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});
