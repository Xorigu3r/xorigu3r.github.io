// Xoriguer Futbol · funcionament sense connexió
// Quan canviïs l'app, puja el número de versió perquè els aparells agafin la nova.
const VERSION = "xoriguerfutbol-v36";
const APP = [
  "./", "index.html", "js/xoriguer-tema.js", "css/tema-grafit.css", "manifest.json", "css/app.css", "css/futbol.css", "marca/marca.css", "marca/Montserrat-ExtraBold.ttf",
  "js/idioma.js", "js/partit.js", "js/club.js", "js/gestio.js", "js/exercicis.js", "js/privacitat.js", "js/pont.js", "js/app.js", "xoriguer-actualitza.js",
  "icons/simbol.png", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png", "icons/favicon-64.png",
  "entrenador/", "entrenador/index.html", "entrenador/manifest.json", "icons/entrenador-192.png", "vendor/qrcode.js", "vendor/jsQR.js"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(APP)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    // només les versions velles d'AQUESTA app (el domini el comparteixen altres apps Xoriguer)
    .then(keys => Promise.all(keys.filter(k => k.startsWith("xoriguerfutbol-") && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// avisos al mòbil (els envia el servidor del club; arriben xifrats i només aquest aparell els pot llegir)
const TXT = {
  ca: ["Convocatòria", "Una família ha respost a la convocatòria."], es: ["Convocatoria", "Una familia ha respondido a la convocatoria."],
  fr: ["Convocation", "Une famille a répondu à la convocation."], en: ["Call-up", "A family has replied to the call-up."],
};
// 2.18: el text dels avisos arriba xifrat (x) amb la clau d'avisos (k); l'app en desa les claus a IndexedDB
const NOU = { ca: "Tens un avís nou del club.", es: "Tienes un aviso nuevo del club.", fr: "Vous avez un nouvel avis du club.", en: "You have a new notice from your club." };
const deB64 = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
function clausAvisos() {
  return new Promise(ok => {
    try {
      const r = indexedDB.open("xoriguer-futbol-avisos", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("claus");
      r.onerror = () => ok({});
      r.onsuccess = () => { try { const q = r.result.transaction("claus").objectStore("claus").get("claus"); q.onsuccess = () => { ok(q.result || {}); r.result.close(); }; q.onerror = () => ok({}); } catch (err) { ok({}); } };
    } catch (err) { ok({}); }
  });
}
async function obre(m) {
  try {
    const k = (await clausAvisos())[m.k];
    if (!k) return null;
    const [, iv, c] = m.x.split(".");
    const clau = await crypto.subtle.importKey("raw", deB64(k), "AES-GCM", false, ["decrypt"]);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: deB64(iv), additionalData: new TextEncoder().encode(m.k) }, clau, deB64(c))));
  } catch (err) { return null; }
}
self.addEventListener("push", e => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch (err) { m = {}; }
  const l = (self.navigator.language || "ca").slice(0, 2), t = TXT[l] || TXT.ca;
  e.waitUntil((m.x && m.k ? obre(m) : Promise.resolve(null)).then(o => {
  const titol = m.t === "resposta" ? t[0] : o ? o.titol : m.x ? "Xoriguer Futbol" : (m.titol || "Xoriguer Futbol");
  const cos = m.t === "resposta" ? t[1] : o ? o.text : m.x ? (NOU[l] || NOU.ca) : (m.text || "");
  return self.registration.showNotification(titol, { body: cos, icon: "icons/icon-192.png", badge: "icons/favicon-64.png", tag: "xf-" + (m.p || m.t || "avis"), data: { v: m.v || (m.t === "resposta" ? "calendari" : "familia") } });
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(l => {
    const c = l.find(x => x.url.includes("/xoriguer-futbol/"));
    if (c) return c.focus();
    return self.clients.openWindow("./");
  }));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.includes("/versions/") || url.pathname.includes("/servidor/")) return;
  // primer la xarxa (així surten els canvis), i si no n'hi ha, el que hi ha guardat
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(req, cp)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true })));
});
