// Xoriguer PDF — funcionament sense connexió i recepció de fitxers compartits (share_target).
const CACHE = 'xoriguer-pdf-v1.5.0';
const FITXERS = ['./', 'index.html', 'xoriguer-tema.js', 'tema-grafit.css', 'estil-full.css', 'estil-mat.css', 'full/plans.webp', 'full/metall.webp', 'full/mascara.svg', 'full/corba.svg', 'fonts/Jost-Regular.ttf', 'fonts/Jost-Medium.ttf', 'style.css', 'i18n.js', 'traduccions.js', 'manifest.webmanifest',
  'js/principal.js', 'js/estat.js', 'js/util.js', 'js/visor.js', 'js/gir.js', 'js/anotacions.js', 'js/historial.js', 'js/document.js',
  'js/escriptura.js', 'js/panells.js', 'js/pagines.js', 'js/eines.js', 'js/signatura.js', 'js/plataforma.js', 'js/guia.js',
  'vendor/pdfjs/pdf.min.mjs', 'vendor/pdfjs/pdf.worker.min.mjs', 'vendor/pdfjs/pdf_viewer.mjs', 'vendor/pdfjs/pdf_viewer.css',
  'vendor/pdf-lib.esm.min.js', 'fonts/Montserrat-ExtraBold.ttf',
  'icons/simbol.png', 'icons/favicon.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FITXERS)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('xoriguer-pdf-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));

async function rebCompartits(req) {
  try {
    const fd = await req.formData();
    const c = await caches.open('xp-compartits');
    let i = 0;
    for (const f of fd.getAll('fitxers')) {
      if (!(f instanceof File)) continue;
      await c.put(new Request('./compartit/' + Date.now() + '-' + (i++)), new Response(f, { headers: { 'X-Nom': encodeURIComponent(f.name), 'Content-Type': f.type } }));
    }
  } catch (e) { /* res */ }
  return Response.redirect('./?compartit=1', 303);
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // només el que és d'aquesta app (el domini el comparteixen altres apps Xoriguer)
  if (url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  if (e.request.method === 'POST' && url.pathname.endsWith('/compartit')) { e.respondWith(rebCompartits(e.request)); return; }
  if (e.request.method !== 'GET' || url.pathname.includes('/versions/')) return;
  // primer la xarxa (versió al dia); sense connexió, la memòria cau (cmaps, fonts i wasm es desen quan es fan servir)
  e.respondWith(fetch(e.request).then((resp) => {
    if (resp.ok && resp.type === 'basic') { const cp = resp.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); }
    return resp;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});
