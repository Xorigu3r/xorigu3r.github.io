// Xoriguer Pàdel · funcionament sense connexió
// Quan canviïs l'app, puja el número de versió perquè els aparells agafin la nova.
const VERSION = "xoriguerpadel-v15";
const APP = [
  "./", "index.html", "js/xoriguer-tema.js", "css/tema-grafit.css", "manifest.json", "css/app.css", "css/padel.css", "marca/marca.css", "marca/Montserrat-ExtraBold.ttf",
  "js/idioma.js", "js/torneig.js", "js/app.js", "xoriguer-actualitza.js", "js/qrcode.js",
  "icons/simbol.png", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png", "icons/favicon-64.png"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(APP)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    // només les versions velles d'AQUESTA app (el domini el comparteixen altres apps Xoriguer)
    .then(keys => Promise.all(keys.filter(k => k.startsWith("xoriguerpadel-") && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.includes("/versions/")) return;
  // primer la xarxa (així surten els canvis); si no respon en 3 s (cobertura dolenta a la pista) o falla, el que hi ha guardat
  const xarxa = fetch(req).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(req, cp)); }
    return res;
  });
  const guardat = () => caches.match(req, { ignoreSearch: true });
  e.respondWith(new Promise(ok => {
    let fet = false;
    const dona = r => { if (!fet && r) { fet = true; ok(r); } };
    const t = setTimeout(() => guardat().then(dona), 3000);
    xarxa.then(r => { clearTimeout(t); dona(r); }, () => { clearTimeout(t); guardat().then(r => { if (r) dona(r); else { fet = true; ok(Response.error()); } }); });
    // si al cap de 3 s no hi havia res guardat, s'espera la xarxa igualment
  }));
});
