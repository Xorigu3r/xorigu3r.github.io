// Xoriguer Gimnàs — només per a la versió web: guarda l'app per poder-la obrir sense connexió.
const CACHE = 'xgimnas-1.4.0';
const FITXERS = ['./', 'index.html', 'xoriguer-tema.js', 'tema-grafit.css', 'idioma-inici.js', 'style.css', 'app.js', 'figura.js', 'poses.js', 'exercicis.js', 'rutines.js', 'i18n.js', 'traduccions.js', 'pdf.js', 'video.js', 'lib/qrcode.js',
  'xoriguer-actualitza.js', 'capacitor.js', 'lib/three.module.js', 'lib/three.core.js', 'lib/GLTFLoader.js', 'lib/SkeletonUtils.js', 'lib/BufferGeometryUtils.js',
  'model/home.gltf', 'model/home.bin', 'model/cabell-home.gltf', 'model/cabell-home.bin', 'model/T_Superhero_Male.jpg', 'model/T_Superhero_Male_Normal.jpg',
  'model/T_Superhero_Male_Roughness.jpg', 'model/T_Hair_1.jpg', 'model/T_Hair_1_Normal.jpg',
  'model/dona.gltf', 'model/dona.bin', 'model/cabell-dona.gltf', 'model/cabell-dona.bin', 'model/T_Superhero_Female.jpg', 'model/T_Superhero_Female_Normal.jpg',
  'model/T_Superhero_Female_Roughness.jpg', 'model/T_Hair_2.jpg', 'model/T_Hair_2_Normal.jpg', 'model/T_Eye_Brown.jpg', 'model/T_Eye_Normal.jpg', 'fonts/Montserrat-ExtraBold.ttf', 'icons/favicon.png', 'icons/icon-192.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FITXERS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('xgimnas-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  const base = new URL('./', self.registration.scope).pathname;
  if (u.origin !== location.origin || e.request.method !== 'GET' || !u.pathname.startsWith(base) || u.pathname.includes('/versions/')) return;
  e.respondWith(fetch(e.request).then((r) => { if (!r.ok) return r; const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
