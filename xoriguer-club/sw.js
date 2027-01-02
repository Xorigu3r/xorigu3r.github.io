// Xoriguer Club · funcionament sense connexió
// Quan canviïs l'app, puja el número de versió perquè els aparells agafin la nova.
const VERSION = "xoriguerclub-v14";
const APP = [
  "./", "index.html", "js/xoriguer-tema.js", "css/tema-grafit.css", "manifest.json", "css/app.css", "marca/marca.css", "marca/Montserrat-ExtraBold.ttf",
  "js/idioma.js", "js/club.js", "js/caixa.js", "js/sinc.js", "js/pont.js", "js/gestio.js", "servidor/worker.js", "js/qrcode.js", "js/app.js", "xoriguer-actualitza.js",
  "icons/simbol.png", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png", "icons/favicon-64.png"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(APP)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    // només les versions velles d'AQUESTA app (el domini el comparteixen altres apps Xoriguer)
    .then(keys => Promise.all(keys.filter(k => k.startsWith("xoriguerclub-") && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// avisos al mòbil (els envia el servidor del club; arriben xifrats i només aquest aparell els pot llegir)
const TXT = {
  ca: ["Sortida", "Un soci ha respost a una sortida."], es: ["Salida", "Un socio ha respondido a una salida."],
  fr: ["Sortie", "Un membre a répondu à une sortie."], en: ["Ride", "A member has replied to a ride."],
};
self.addEventListener("push", e => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch (err) { m = {}; }
  const t = TXT[(self.navigator.language || "ca").slice(0, 2)] || TXT.ca;
  const titol = m.t === "resposta" ? t[0] : (m.titol || "Xoriguer Club");
  const cos = m.t === "resposta" ? t[1] : (m.text || "");
  e.waitUntil(self.registration.showNotification(titol, { body: cos, icon: "icons/icon-192.png", badge: "icons/favicon-64.png", tag: "xc-" + (m.p || m.tipus || m.t || "avis") }));
});
// en tocar l'avís: l'app (si ja és oberta, al davant)
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(l => {
    const c = l.find(x => x.url.includes("/xoriguer-club/"));
    if (c) return c.focus();
    return self.clients.openWindow("./");
  }));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.includes("/versions/") || url.pathname.includes("/manual/")) return;
  // primer la xarxa (així surten els canvis), i si no n'hi ha, el que hi ha guardat
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(req, cp)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true })));
});
