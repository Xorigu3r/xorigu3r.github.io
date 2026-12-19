/* Xoriguer Senderisme — mapes: capes (ICGC, IGN, OpenTopoMap, Esri), senders senyalitzats (Waymarked Trails),
 * mapes sense connexió (tessel·les a IndexedDB) i la finestra per triar el mapa. Depèn de app.js (AJ, T_, $, diu…). */
'use strict';

const CAPES = {
  icgc: { mb: 0.1, nom: 'Topogràfic ICGC', desc: 'Catalunya, molt detallat', url: 'https://geoserveis.icgc.cat/servei/catalunya/mapa-base/wmts/topografic/MON3857NW/{z}/{x}/{y}.png', o: { maxZoom: 19, maxNativeZoom: 18, attribution: '© ICGC' } },
  ign: { mb: 0.04, nom: 'Topogràfic IGN', desc: 'Espanya (MTN)', url: 'https://www.ign.es/wmts/mapa-raster?layer=MTN&style=default&tilematrixset=GoogleMapsCompatible&Service=WMTS&Request=GetTile&Version=1.0.0&Format=image/jpeg&TileMatrix={z}&TileCol={x}&TileRow={y}', o: { maxZoom: 19, maxNativeZoom: 17, attribution: '© IGN' } },
  otm: { mb: 0.035, nom: 'OpenTopoMap', desc: 'Tot el món, corbes de nivell', url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', o: { maxZoom: 18, maxNativeZoom: 17, subdomains: 'abc', attribution: '© OpenTopoMap · © OpenStreetMap' } },
  esri: { mb: 0.03, nom: 'Topogràfic Esri', desc: 'Tot el món', url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', o: { maxZoom: 19, attribution: '© Esri' } },
  orto: { mb: 0.06, nom: 'Ortofoto ICGC', desc: 'Foto aèria de Catalunya', url: 'https://geoserveis.icgc.cat/servei/catalunya/mapa-base/wmts/orto/MON3857NW/{z}/{x}/{y}.png', o: { maxZoom: 19, maxNativeZoom: 19, attribution: '© ICGC' } },
  satel: { mb: 0.035, nom: 'Satèl·lit', desc: 'Tot el món', url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', o: { maxZoom: 19, maxNativeZoom: 18, attribution: '© Esri' } },
};
const SENDERS_URL = 'https://tile.waymarkedtrails.org/hiking/{z}/{x}/{y}.png';
const capaActual = () => (CAPES[AJ.mapa] ? AJ.mapa : 'icgc');
/** MB aproximats d'una llista de tessel·les amb la capa actual (i els senders si es veuen). */
const mbTesselles = (n) => n * (CAPES[capaActual()].mb + (AJ.senders ? 0.005 : 0));

// ---------------- Tessel·les sense connexió ----------------
let MDB = null, HI_HA_MAPES = llegeix('hiHaMapes', false);
function mapesDb() {
  if (MDB) return MDB;
  MDB = new Promise((ok, ko) => {
    const r = indexedDB.open('xoriguer-senderisme-mapes', 1);
    r.onupgradeneeded = () => { const db = r.result; db.createObjectStore('tessel'); db.createObjectStore('zones', { keyPath: 'id' }); };
    r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
  });
  return MDB;
}
async function mtx(m, mode, fes) {
  const db = await mapesDb();
  return new Promise((ok, ko) => {
    const t = db.transaction(m, mode); let res;
    Promise.resolve(fes(t.objectStore(m))).then((x) => { res = x; });
    t.oncomplete = () => ok(res); t.onerror = () => ko(t.error); t.onabort = () => ko(t.error);
  });
}
const preq = (q) => new Promise((ok, ko) => { q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); });
const tessela = (k) => mtx('tessel', 'readonly', (s) => preq(s.get(k))).catch(() => null);

/** Capa que fa servir les tessel·les baixades si n'hi ha; si no, Internet. */
function capaTessel(id, url, opt) {
  const C = L.TileLayer.extend({
    createTile(coords, done) {
      const img = document.createElement('img');
      img.alt = ''; img.setAttribute('role', 'presentation');
      img.onload = () => { if (img._u) URL.revokeObjectURL(img._u); done(null, img); };
      img.onerror = (e) => done(e, img);
      const xarxa = () => { img.src = this.getTileUrl(coords); };
      if (!HI_HA_MAPES) { xarxa(); return img; }
      tessela(`${id}/${coords.z}/${coords.x}/${coords.y}`).then((b) => { if (b) { img._u = URL.createObjectURL(b); img.src = img._u; } else xarxa(); });
      return img;
    },
  });
  return new C(url, opt);
}
function urlTessela(id, z, x, y) {
  const c = id === 'senders' ? { url: SENDERS_URL, o: {} } : CAPES[id];
  const s = (c.o.subdomains || 'abc')[(x + y) % 3];
  return c.url.replace('{z}', z).replace('{x}', x).replace('{y}', y).replace('{s}', s);
}

// ---------------- Mapes ----------------
const MAPES = new Set();
function nouMapa(el, opc = {}) {
  const m = L.map(el, Object.assign({ zoomControl: false, attributionControl: true, worldCopyJump: true }, opc));
  m.attributionControl.setPrefix('');
  m._capes = {};
  posaCapes(m);
  MAPES.add(m);
  return m;
}
function posaCapes(m) {
  if (m._capes.base) m._capes.base.remove();
  if (m._capes.senders) { m._capes.senders.remove(); m._capes.senders = null; }
  const id = capaActual(), c = CAPES[id];
  m._capes.base = capaTessel(id, c.url, c.o).addTo(m);
  if (AJ.senders && !m.options.senseSenders) m._capes.senders = capaTessel('senders', SENDERS_URL, { maxZoom: 19, maxNativeZoom: 18, opacity: 0.75, attribution: '© Waymarked Trails', zIndex: 5 }).addTo(m);
  if (typeof puntsOsmCapa === 'function') puntsOsmCapa(m);
  if (typeof fontsCapa === 'function' && !m.options.senseFonts) fontsCapa(m);
}
function refrescaCapes() { for (const m of MAPES) posaCapes(m); }

const icJo = () => L.divIcon({ className: '', html: '<div class="jo"></div>', iconSize: [18, 18], iconAnchor: [9, 9] });
const icPin = (c) => L.divIcon({ className: '', html: `<div class="${c}"></div>`, iconSize: [16, 16], iconAnchor: [8, 8] });
const icPoi = (t) => L.divIcon({ className: '', html: `<div class="pin-poi">${RUTA.tipusPoi(t).icona}</div>`, iconSize: [30, 30], iconAnchor: [15, 15] });
const icKm = (k) => L.divIcon({ className: '', html: `<div class="pin-km">${k}</div>`, iconSize: [22, 14], iconAnchor: [11, 7] });

/** Dibuixa una ruta en un mapa (ombra + línia + inici i final). Retorna el grup. */
function dibuixaRuta(m, pts, opt = {}) {
  const ll = pts.map((p) => [p[0], p[1]]);
  const g = L.layerGroup([
    L.polyline(ll, { color: '#1A2533', weight: (opt.gruix || 5) + 4, opacity: 0.55, interactive: false }),
    L.polyline(ll, { color: opt.color || '#FFA82E', weight: opt.gruix || 5, opacity: 1, interactive: !!opt.clic }),
  ]);
  if (opt.clic) g.getLayers()[1].on('click', opt.clic);
  if (!opt.senseExtrems && ll.length > 1) {
    g.addLayer(L.marker(ll[ll.length - 1], { icon: icPin('pin-fi'), interactive: false }));
    g.addLayer(L.marker(ll[0], { icon: icPin('pin-ini'), interactive: false }));
  }
  if (opt.kms) {
    const d = opt.d || RUTA.xifres(pts).d, tot = d[d.length - 1], pas = [1000, 2000, 5000, 10000, 20000, 50000].find((p) => tot / p <= 10) || 100000;
    for (let k = pas; k < tot - pas / 3; k += pas) { const i = RUTA.idxDist(d, k); g.addLayer(L.marker(ll[i], { icon: icKm(Math.round(k / 1000)), interactive: false })); }
  }
  return g.addTo(m);
}

// ---------------- Finestra «Tipus de mapa» ----------------
function obreCapes() {
  $('#capes-llista').innerHTML = Object.entries(CAPES).map(([id, c]) => `<button data-capa="${id}" class="${id === capaActual() ? 'actiu' : ''}"><b>${esc(T_(c.nom))}</b><small>${esc(T_(c.desc))}</small></button>`).join('');
  $('#capa-senders').checked = !!AJ.senders;
  $('#capa-punts').checked = !!AJ.puntsOsm;
  $('#capa-fonts').checked = AJ.fonts !== false;
  obreModal('m-capa');
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-capa]'); if (!b) return;
  AJ.mapa = b.dataset.capa; desaAj();
  $$('#capes-llista button').forEach((x) => x.classList.toggle('actiu', x === b));
  $('#aj-mapa').value = AJ.mapa;
  refrescaCapes();
});

// ---------------- Baixar mapes ----------------
const lon2x = (lon, z) => Math.floor((lon + 180) / 360 * 2 ** z);
const lat2y = (lat, z) => { const r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z); };
function tessellesZona(s, w, n, e, z0, z1) {
  const out = [];
  for (let z = z0; z <= z1; z++) {
    const x0 = lon2x(w, z), x1 = lon2x(e, z), y0 = lat2y(n, z), y1 = lat2y(s, z);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) out.push([z, x, y]);
  }
  return out;
}
/** Tessel·les al voltant d'una ruta (una franja d'uns 600 m a cada banda al detall màxim). */
function tessellesRuta(pts, z0, z1) {
  const set = new Set(), out = [];
  const [s, w, n, e] = RUTA.caixa(pts);
  for (let z = z0; z <= z1; z++) {
    if (z <= 12) { for (const t of tessellesZona(s, w, n, e, z, z)) { const k = t.join('/'); if (!set.has(k)) { set.add(k); out.push(t); } } continue; }
    const r = z >= 16 ? 2 : 1;
    let px = null, py = null;
    for (const p of pts) {
      const x = lon2x(p[1], z), y = lat2y(p[0], z);
      if (x === px && y === py) continue; px = x; py = y;
      for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) { const k = z + '/' + (x + dx) + '/' + (y + dy); if (!set.has(k)) { set.add(k); out.push([z, x + dx, y + dy]); } }
    }
  }
  return out;
}
/** [s, w, n, e] que cobreix una llista de tessel·les. */
function caixaTesselles(llista) {
  let s = 90, w = 180, n = -90, e = -180;
  for (const [z, x, y] of llista) {
    const k = 2 ** z, lat = (yy) => Math.atan(Math.sinh(Math.PI * (1 - 2 * yy / k))) * 180 / Math.PI;
    w = Math.min(w, x / k * 360 - 180); e = Math.max(e, (x + 1) / k * 360 - 180);
    n = Math.max(n, lat(y)); s = Math.min(s, lat(y + 1));
  }
  return [s, w, n, e];
}
const MAX_TESSELLES = 6000;
let BAIXANT = false;
/** Baixa una llista de tessel·les de la capa actual (i dels senders si es veuen). progres(fets, total). */
async function baixaTesselles(nom, llista, extra = {}, progres = () => {}) {
  if (BAIXANT) throw new Error(T_('Ja hi ha una baixada en marxa.'));
  if (llista.length > MAX_TESSELLES) throw new Error(T_('Massa gran: {n} trossos de mapa. Apropa-t\'hi més o tria menys detall.', { n: llista.length }));
  BAIXANT = true;
  // les fonts d'aigua de la zona també queden guardades (en segon pla; si falla, el mapa es baixa igual)
  if (AJ.fonts !== false && typeof fontsZona === 'function') {
    const cb = extra.caixa || caixaTesselles(llista);
    fontsZona(cb[0], cb[1], cb[2], cb[3], 400).catch(() => {});
  }
  // noms de pobles, cims i refugis de la zona: per poder-los buscar sense cobertura
  if (typeof poblesZona === 'function' && !extra.auto) {
    const cb = extra.caixa || caixaTesselles(llista);
    poblesZona(cb[0], cb[1], cb[2], cb[3]).catch(() => {});
    puntsZona(cb[0], cb[1], cb[2], cb[3]).catch(() => {});
  }
  const capes = [capaActual()].concat(AJ.senders ? ['senders'] : []);
  const feina = capes.flatMap((c) => llista.map((t) => [c, ...t]));
  const id = extra.id || 'z' + Date.now(), claus = [];
  let fets = 0, mida = 0, errors = 0, k = 0;
  const fx = window.CapacitorWebFetch || fetch;
  async function treballador() {
    while (k < feina.length) {
      const [c, z, x, y] = feina[k++];
      const clau = `${c}/${z}/${x}/${y}`;
      try {
        let b = await tessela(clau);
        if (!b) {
          const r = await fx(urlTessela(c, z, x, y));
          if (!r.ok) throw new Error(r.status);
          b = await r.blob();
          await mtx('tessel', 'readwrite', (s) => { s.put(b, clau); });
        }
        claus.push(clau); mida += b.size || 0;
      } catch (e) { errors++; }
      fets++; if (fets % 10 === 0) progres(fets, feina.length);
    }
  }
  try {
    progres(0, feina.length);
    await Promise.all([1, 2, 3, 4, 5, 6].map(treballador));
    await mtx('zones', 'readwrite', (s) => { s.put(Object.assign({ id, nom, capa: capes[0], n: claus.length, mida, data: Date.now(), claus }, extra)); });
    HI_HA_MAPES = true; guarda('hiHaMapes', true);
  } finally { BAIXANT = false; }
  return { errors, mida, id };
}
const zonesBaixades = () => mtx('zones', 'readonly', (s) => preq(s.getAll())).catch(() => []);
async function esborraZona(id) {
  const zs = await zonesBaixades();
  const z = zs.find((x) => x.id === id); if (!z) return;
  const altres = new Set(zs.filter((x) => x.id !== id).flatMap((x) => x.claus || []));
  await mtx('tessel', 'readwrite', (s) => { for (const k of z.claus || []) if (!altres.has(k)) s.delete(k); });
  await mtx('zones', 'readwrite', (s) => { s.delete(id); });
  if (zs.length === 1) { HI_HA_MAPES = false; guarda('hiHaMapes', false); }
}
// ---------------- Mapes que es baixen sols ----------------
// El mapa de les rutes que deses i de les 5 darreres que mires es baixa en segon pla (fins al zoom 15),
// perquè les puguis seguir sense cobertura encara que t'hagis oblidat de baixar-lo. Per defecte, només amb Wi-Fi.
const AUTO_Z = 15, AUTO_MAX = 3000, AUTO_VISTES = 5;
const cuaAuto = [];
let fentAuto = false;
const AUTO_RUTES = new Map();   // id de la ruta -> id de la zona baixada (per a la fitxa)
zonesBaixades().then((zs) => { for (const z of zs) if (z.ruta) AUTO_RUTES.set(z.ruta, z.id); }).catch(() => {});
function potAutoBaixar() {
  if (AJ.autoBaixa === false || !navigator.onLine) return false;
  const c = navigator.connection;
  if (c && c.saveData) return false;
  if (AJ.autoWifi !== false && c && c.type === 'cellular') return false;
  return true;
}
/** Posa una ruta a la cua. tipus: 'desada' (es queda) o 'vista' (només les 5 darreres). */
function autoBaixa(r, tipus) {
  if (!r || !r.pts || r.pts.length < 2 || (r.baixada && tipus !== 'desada') || r.origen === 'gravada') return;
  const ja = cuaAuto.find((x) => x.r.id === r.id);
  if (ja) { if (tipus === 'desada') ja.tipus = 'desada'; return; }
  cuaAuto.push({ r, tipus });
  setTimeout(fesAuto, 3000);
}
async function fesAuto() {
  if (fentAuto) return;
  fentAuto = true;
  try {
    while (cuaAuto.length) {
      if (!potAutoBaixar()) { cuaAuto.length = 0; break; }
      if (BAIXANT) { await new Promise((ok) => setTimeout(ok, 5000)); continue; }
      const { r, tipus } = cuaAuto.shift();
      const zs = await zonesBaixades();
      let z = zs.find((x) => x.ruta === r.id);
      if (!z) {
        const llista = tessellesRuta(r.pts, 8, AUTO_Z);
        if (llista.length > AUTO_MAX) continue;
        const res = await baixaTesselles(r.nom || T_('Ruta'), llista, { ruta: r.id, auto: tipus }).catch(() => null);
        if (!res) continue;
        if (res.errors > llista.length / 4) { await esborraZona(res.id); continue; }   // s'ha tallat la connexió
        z = { id: res.id, auto: tipus };
      } else if (tipus === 'desada' && z.auto === 'vista') {
        z.auto = 'desada';
        await mtx('zones', 'readwrite', (s) => { s.put(z); });
      }
      AUTO_RUTES.set(r.id, z.id);
      if (tipus === 'desada') { const rr = await DB.agafa('rutes', r.id).catch(() => null); if (rr && !rr.baixada) { rr.baixada = z.id; await DB.posa('rutes', rr); } }
      await netejaAutoVistes();
      if (typeof FITXA !== 'undefined' && FITXA && FITXA.r && FITXA.r.id === r.id) pintaFitxa(true);
    }
  } finally { fentAuto = false; }
}
/** De les zones baixades soles per haver mirat una ruta, només es queden les 5 darreres. */
async function netejaAutoVistes() {
  const vistes = (await zonesBaixades()).filter((z) => z.auto === 'vista').sort((a, b) => b.data - a.data);
  for (const z of vistes.slice(AUTO_VISTES)) {
    const r = z.ruta && await DB.agafa('rutes', z.ruta).catch(() => null);
    if (r && r.desada) { z.auto = 'desada'; await mtx('zones', 'readwrite', (st) => { st.put(z); }); continue; }   // l'has desada: es queda
    await esborraZona(z.id); AUTO_RUTES.delete(z.ruta);
  }
}

async function pintaZones() {
  const zs = (await zonesBaixades()).sort((a, b) => b.data - a.data);
  $('#zones-llista').innerHTML = zs.length ? zs.map((z) => `<div class="fila"><span class="espai"><b>${esc(z.nom)}</b><small>${esc([dataCurta(z.data), num(z.mida / 1048576, 1) + ' MB', z.auto ? T_('baixat sol') : ''].filter(Boolean).join(' · '))}</small></span>`
    + `<button class="discret" data-esborrazona="${esc(z.id)}" aria-label="${esc(T_('Esborra'))}">🗑</button></div>`).join('') : `<p class="suau petit">${esc(T_('Encara no has baixat cap mapa.'))}</p>`;
  $('#zones-total').textContent = zs.length ? T_('Total: {mb} MB', { mb: num(zs.reduce((a, z) => a + z.mida, 0) / 1048576, 1) }) : '';
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-esborrazona]'); if (!b) return;
  if (!(await confirma(T_('Vols esborrar aquest mapa del mòbil?'), T_('Esborra'), T_('No')))) return;
  const id = b.dataset.esborrazona;
  await esborraZona(id);
  // si era el mapa d'una ruta, la ruta ja no està baixada
  for (const r of await DB.llista('rutes')) if (r.baixada === id) { r.baixada = null; await DB.posa('rutes', r); }
  pintaZones();
});

let mapaBaixa = null;
function estimaZona() {
  if (!mapaBaixa) return;
  const zmax = +$('#bz-zoom').value, z0 = Math.min(zmax, Math.max(8, mapaBaixa.getZoom() - 3));
  const b = requadre();
  const n = tessellesZona(b.s, b.w, b.n, b.e, z0, zmax).length;
  $('#bz-estima').textContent = n > MAX_TESSELLES ? T_('Massa gran: {n} trossos de mapa. Apropa-t\'hi més o tria menys detall.', { n }) : T_('{n} trossos de mapa · uns {mb} MB', { n, mb: num(mbTesselles(n), 0) });
}
function requadre() {
  const b = mapaBaixa.getBounds(), dl = (b.getNorth() - b.getSouth()) * 0.12, dw = (b.getEast() - b.getWest()) * 0.12;
  return { s: b.getSouth() + dl, n: b.getNorth() - dl, w: b.getWest() + dw, e: b.getEast() - dw };
}
Object.assign(ACCIONS, {
  triaCapa: obreCapes,
  obreBaixaZona() {
    $('#m-baixa').hidden = false; $('#bz-progres').textContent = '';
    history.pushState({ modal: 'm-baixa' }, '');
    if (!mapaBaixa) { mapaBaixa = nouMapa('mapa-baixa', { zoomControl: true }); mapaBaixa.setView(llegeix('darreraPos', [42.1, 1.8]), 12); mapaBaixa.on('moveend', estimaZona); }
    setTimeout(() => { mapaBaixa.invalidateSize(); estimaZona(); }, 80);
  },
  tancaBaixa() { history.back(); },
  async baixaZona() {
    const zmax = +$('#bz-zoom').value, z0 = Math.min(zmax, Math.max(8, mapaBaixa.getZoom() - 3)), b = requadre();
    const llista = tessellesZona(b.s, b.w, b.n, b.e, z0, zmax);
    const c = mapaBaixa.getCenter();
    const nom = await nomLloc(c.lat, c.lng).catch(() => '') || T_('Zona {n}', { n: new Date().toLocaleDateString(LL) });
    try {
      const r = await baixaTesselles(nom, llista, { caixa: [b.s, b.w, b.n, b.e] }, (f, t) => { $('#bz-progres').textContent = T_('Baixant… {a} de {b}', { a: f, b: t }); });
      $('#bz-progres').textContent = r.errors ? T_('Fet. {n} trossos no s\'han pogut baixar.', { n: r.errors }) : T_('Fet: ja el pots fer servir sense connexió.');
      diu(T_('Mapa baixat'));
      pintaZones();
    } catch (err) { $('#bz-progres').textContent = err.message; }
  },
});
$('#bz-zoom') && $('#bz-zoom').addEventListener('change', estimaZona);
