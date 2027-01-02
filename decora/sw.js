// Decora · Xoriguer · funcionament sense connexió de la web (https://xoriguer.dev/decora/)
// empaquetar/prepara_web.py hi posa la versió. Totes les apps Xoriguer comparteixen l'origen xoriguer.dev:
// aquest fitxer NOMÉS toca les memòries cau que comencen per "decora-".
const VERSION = "decora-v1.5.0-r2";   // -r2: revisió del sw.js dins la mateixa versió de l'app (CSP, 12/12/2026)
const APP = ["./", "index.html", "js/xoriguer-tema.js", "tema-grafit.css", "manifest.webmanifest", "xoriguer-actualitza.js",
  "js/motor.js", "js/textos.js", "js/guia.js", "js/app.js", "js/foto.js", "js/pis.js", "js/extres.js", "js/vista3d.js", "js/three.min.js",
  "img/logo.png", "img/icona.png", "img/icona-512.png", "img/apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(APP)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("decora-") && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;            // altres orígens no els toquem
  if (!url.pathname.startsWith(new URL("./", self.registration.scope).pathname)) return;
  // pàgina i codi: primer internet (versions noves); sense connexió, la còpia guardada
  if (req.mode === "navigate" || /\.(html|js|webmanifest)$/.test(url.pathname) || url.pathname.endsWith("/")) {
    e.respondWith(
      fetch(req).then(res => { if (res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(req, cp)); } return res; })
        .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match("index.html")))
    );
    return;
  }
  // imatges: primer la còpia guardada
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res && res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(req, cp)); }
    return res;
  })));
});
