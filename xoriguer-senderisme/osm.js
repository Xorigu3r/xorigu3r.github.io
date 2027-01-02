/* Xoriguer Senderisme — dades d'OpenStreetMap (ODbL):
 *   senders senyalitzats (GR, PR, SL…) de l'API de Waymarked Trails, amb el recorregut ordenat
 *   fonts d'aigua, refugis, cims i miradors d'Overpass (diversos servidors, el primer que respongui)
 *   cerca de llocs i nom d'un lloc amb Photon (Komoot). Tot es guarda a la memòria cau (DB 'cau'). */
'use strict';

const WMT = 'https://hiking.waymarkedtrails.org/api/v1';
const OVERPASS = ['https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass-api.de/api/interpreter'];
const merc = (lon, lat) => [lon * 20037508.34 / 180, Math.log(Math.tan((90 + lat) * Math.PI / 360)) * 20037508.34 / Math.PI];
const demerc = (x, y) => [Math.atan(Math.exp(y * Math.PI / 20037508.34)) * 360 / Math.PI - 90, x * 180 / 20037508.34];   // -> [lat, lon]

async function fetchJson(u, opt = {}, ms = 20000) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(u, Object.assign({ signal: ctl.signal }, opt));
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}
async function cau(id, maxEdat, fes) {
  const c = await DB.agafa('cau', id).catch(() => null);
  if (c && Date.now() - c.t < maxEdat) return c.v;
  try {
    const v = await fes();
    DB.posa('cau', { id, t: Date.now(), v }).catch(() => {});
    return v;
  } catch (e) { if (c) return c.v; throw e; }   // sense connexió: el que hi havia
}
const DIA = 864e5;

// ---------------- Senders senyalitzats ----------------
const GRUP = { INT: 'Internacional', NAT: 'Gran recorregut', REG: 'Petit recorregut', LOC: 'Sender local' };
/** Senders d'una zona (sense recorregut): [{ id, ref, nom, grup, circular }] */
function sendersZona(s, w, n, e) {
  const [x0, y0] = merc(w, s), [x1, y1] = merc(e, n);
  const k = [s, w, n, e].map((v) => v.toFixed(2)).join(',');
  return cau('wmt-z:' + k, 7 * DIA, async () => {
    const j = await fetchJson(`${WMT}/list/by_area?bbox=${x0.toFixed(0)},${y0.toFixed(0)},${x1.toFixed(0)},${y1.toFixed(0)}&limit=80`);
    return (j.results || []).map((r) => ({ id: r.id, ref: r.ref || '', nom: r.name || r.ref || '', grup: r.group, circular: r.linear === 'no' ? null : r.linear !== 'yes' }));
  });
}
/** Cerca de senders pel nom o la referència (p. ex. «GR 11», «Cavalls del Vent»). */
function cercaSenders(q) {
  return cau('wmt-q:' + q.toLowerCase(), 7 * DIA, async () => {
    const j = await fetchJson(`${WMT}/list/search?query=${encodeURIComponent(q)}&limit=20`);
    return (j.results || []).map((r) => ({ id: r.id, ref: r.ref || '', nom: r.name || r.ref || '', grup: r.group }));
  });
}
/** Recorregut i dades d'un sender: { id, nom, ref, desc, pts, grup, web, from, to } */
function senderDetall(id) {
  return cau('wmt-r:' + id, 30 * DIA, async () => {
    const j = await fetchJson(`${WMT}/details/relation/${id}`, {}, 40000);
    const trams = [];
    (function recull(x) {
      if (!x) return;
      if (Array.isArray(x)) { x.forEach(recull); return; }
      if (x.geometry && x.geometry.type === 'LineString') { trams.push(x.geometry.coordinates.map(([a, b]) => demerc(a, b))); return; }
      if (x.ways) recull(x.ways);
      if (x.main) recull(x.main);
    })(j.route && j.route.main);
    // uneix els trams en l'ordre que venen, girant-los si cal perquè quedin seguits
    const pts = [], dd = (a, b) => RUTA.dist(a[0], a[1], b[0], b[1]);
    let primer = true;
    for (const t of trams) {
      if (!t.length) continue;
      if (pts.length) {
        let u = pts[pts.length - 1];
        const fins = Math.min(dd(u, t[0]), dd(u, t[t.length - 1]));
        // el primer tram potser anava al revés: si el segon enganxa millor pel seu inici, el girem
        if (primer && fins > 30 && Math.min(dd(pts[0], t[0]), dd(pts[0], t[t.length - 1])) < fins) { pts.reverse(); u = pts[pts.length - 1]; }
        primer = false;
        if (dd(u, t[t.length - 1]) < dd(u, t[0])) t.reverse();
        if (dd(u, t[0]) < 1) t.shift();
      }
      for (const p of t) pts.push([+p[0].toFixed(6), +p[1].toFixed(6), null]);
    }
    const tg = j.tags || {}, ll = LL;
    return {
      id: 'osm' + id, osm: id, ref: j.ref || '', nom: tg['name:' + ll] || j.name || j.ref || '', grup: j.group, pts: RUTA.limita(pts, 4000),
      desc: tg['description:' + ll] || tg.description || '', web: tg.website || '', from: tg.from || '', to: tg.to || '', simbol: j.symbol_description || '',
      operador: tg.operator || '', circular: j.linear === 'no' ? null : undefined,
    };
  });
}

// ---------------- Refugis, cims, miradors… (Overpass); les fonts van a part, més avall ----------------
const OSM_POIS = [
  ['tourism=alpine_hut', 'refugi'], ['tourism=wilderness_hut', 'refugi'],
  ['amenity=shelter', 'refugi'], ['natural=peak', 'cim'], ['tourism=viewpoint', 'mirador'], ['natural=cave_entrance', 'cova'],
];
async function overpass(q, ms = 30000) {
  let err;
  for (const s of OVERPASS) {
    try { return await fetchJson(s, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }, ms); }
    catch (e) { err = e; }
  }
  throw err;
}
/** Punts d'interès d'una zona petita: [{ lat, lon, tipus, nom, ele }] (arrodoneix la zona per aprofitar la memòria). */
function puntsZona(s, w, n, e) {
  const r = (v, f) => Math[f](v * 20) / 20;
  s = r(s, 'floor'); w = r(w, 'floor'); n = r(n, 'ceil'); e = r(e, 'ceil');
  const bb = `${s},${w},${n},${e}`;
  return cau('pois2:' + bb, 30 * DIA, async () => {
    const q = `[out:json][timeout:25];(${OSM_POIS.map(([k]) => `node[${k.replace('=', '="')}"](${bb});`).join('')});out 400;`;
    const j = await overpass(q);
    return (j.elements || []).map((el) => {
      const tg = el.tags || {};
      const t = OSM_POIS.find(([k]) => { const [a, b] = k.split('='); return tg[a] === b; });
      return { lat: el.lat, lon: el.lon, tipus: t ? t[1] : 'foto', nom: tg['name:' + LL] || tg.name || '', ele: tg.ele ? Math.round(+tg.ele) : null, aigua: tg.drinking_water };
    });
  });
}
let capaPunts = new WeakMap();
/** Capa de punts d'OSM en un mapa (si AJ.puntsOsm i zoom >= 13). */
function puntsOsmCapa(m) {
  const vella = capaPunts.get(m); if (vella) { vella.remove(); capaPunts.delete(m); }
  if (m._oientPunts) { m.off('moveend', m._oientPunts); m._oientPunts = null; }
  if (!AJ.puntsOsm) return;
  const g = L.layerGroup().addTo(m); capaPunts.set(m, g);
  const fes = () => {
    clearTimeout(m._puntsTimer);
    m._puntsTimer = setTimeout(async () => {
      if (m.getZoom() < 13) { g.clearLayers(); return; }
      const b = m.getBounds();
      try {
        const pp = await puntsZona(b.getSouth(), b.getWest(), b.getNorth(), b.getEast());
        g.clearLayers();
        for (const p of pp) {
          const t = RUTA.tipusPoi(p.tipus);
          L.marker([p.lat, p.lon], { icon: L.divIcon({ className: '', html: `<div class="pin-osm">${t.icona}</div>`, iconSize: [22, 22], iconAnchor: [11, 11] }) })
            .bindPopup(`<b>${esc(p.nom || T_(t.nom))}</b>${p.ele ? `<br>${esc(fAlt(p.ele))} ${uAlt()}` : ''}${p.aigua === 'no' ? `<br>${esc(T_('Aigua no potable'))}` : ''}`).addTo(g);
        }
      } catch (e) { /* sense servei: res */ }
    }, 500);
  };
  m._oientPunts = fes; m.on('moveend', fes); fes();
}

// ---------------- Fonts d'aigua (Overpass + l'estat que diu la gent) ----------------
// Es guarden per cel·les de 0,1° a la memòria cau (DB 'cau', 30 dies): així funcionen sense connexió on ja s'han vist o baixat.
const FONTS_SEL = ['["natural"="spring"]', '["amenity"="drinking_water"]', '["man_made"="water_tap"]', '["amenity"="water_point"]',
  '["amenity"="fountain"]["drinking_water"="yes"]', '["man_made"="water_well"]["drinking_water"="yes"]'];
const MENA_FONT = { natural: 'Font natural', potable: 'Font d\'aigua potable', aixeta: 'Aixeta', punt: 'Punt d\'aigua', pou: 'Pou', brollador: 'Brollador' };
function fontDeOsm(el) {
  const tg = el.tags || {}, dw = tg.drinking_water;
  const mena = tg.natural === 'spring' ? 'natural' : tg.amenity === 'drinking_water' ? 'potable' : tg.man_made === 'water_tap' ? 'aixeta'
    : tg.amenity === 'water_point' ? 'punt' : tg.man_made === 'water_well' ? 'pou' : 'brollador';
  const potable = dw === 'yes' || dw === 'treated' ? true : dw === 'no' ? false : mena === 'potable' && dw !== 'conditional' ? true : null;
  const c = el.center || el;
  return { id: el.type[0] + el.id, lat: c.lat, lon: c.lon, nom: tg['name:' + LL] || tg.name || '', ele: tg.ele && isFinite(+tg.ele) ? Math.round(+tg.ele) : null,
    mena, potable, estacional: (tg.seasonal && tg.seasonal !== 'no') || tg.intermittent === 'yes' };
}
let fontsSenseApi = 0;
/** Fonts d'una zona: [{ id, lat, lon, nom, ele, mena, potable, estacional }]. null si la zona és massa gran (més de `max` cel·les). */
async function fontsZona(s, w, n, e, max = 30) {
  const la0 = Math.floor(s * 10), la1 = Math.floor(n * 10), lo0 = Math.floor(w * 10), lo1 = Math.floor(e * 10);
  if ((la1 - la0 + 1) * (lo1 - lo0 + 1) > max) return null;
  const cel = {}, falten = [];
  for (let la = la0; la <= la1; la++) for (let lo = lo0; lo <= lo1; lo++) {
    const k = `fonts1:${la}:${lo}`, c = await DB.agafa('cau', k).catch(() => null);
    if (c) cel[k] = c.v;
    if (!c || Date.now() - c.t > 30 * DIA) falten.push([la, lo]);
  }
  // 1r: el servidor de la comunitat (les guarda un mes per a tothom); 2n: Overpass directament
  const desa = (k, v) => { cel[k] = v; DB.posa('cau', { id: k, t: Date.now(), v }).catch(() => {}); };
  if (falten.length && Date.now() > fontsSenseApi) {
    const cua = falten.slice(), queden = [];
    const treballa = async () => {
      while (cua.length) {
        const [la, lo] = cua.shift();
        if (Date.now() < fontsSenseApi) { queden.push([la, lo]); continue; }
        try {
          const j = await fetchJson(`${API}/fonts-cel?c=${la}:${lo}`, {}, 25000);
          desa(`fonts1:${la}:${lo}`, (j.e || []).map(fontDeOsm).filter((f) => f.lat != null));
        } catch (e) {
          // no hi arribem (sense cobertura o bloquejos): Overpass directament, i 10 min sense provar el servidor.
          // Si el servidor respon que Overpass falla, ara no ho tornem a provar nosaltres.
          if (e.name === 'AbortError' || /fetch|network|load failed/i.test(e.message)) { queden.push([la, lo]); fontsSenseApi = Date.now() + 600000; }
        }
      }
    };
    await Promise.all([treballa(), treballa(), treballa(), treballa()]);
    falten.length = 0; falten.push(...queden);
  }
  if (falten.length) {
    // una sola consulta amb el rectangle que cobreix les cel·les que falten
    const fs = Math.min(...falten.map((x) => x[0])), fn = Math.max(...falten.map((x) => x[0])) + 1, fw = Math.min(...falten.map((x) => x[1])), fe = Math.max(...falten.map((x) => x[1])) + 1;
    const bb = `${fs / 10},${fw / 10},${fn / 10},${fe / 10}`;
    try {
      const j = await overpass(`[out:json][timeout:25];(${FONTS_SEL.map((x) => `nwr${x}(${bb});`).join('')});out center tags 2000;`, 15000);
      const nous = {};
      for (let la = fs; la < fn; la++) for (let lo = fw; lo < fe; lo++) nous[`fonts1:${la}:${lo}`] = [];
      for (const el of j.elements || []) {
        const f = fontDeOsm(el); if (f.lat == null) continue;
        const k = `fonts1:${Math.floor(f.lat * 10)}:${Math.floor(f.lon * 10)}`;
        if (nous[k]) nous[k].push(f);
      }
      for (const [k, v] of Object.entries(nous)) desa(k, v);
    } catch (err) { if (!Object.keys(cel).length) throw err; }   // sense servei: el que hi havia
  }
  const vist = new Set(), out = [];
  for (const v of Object.values(cel)) for (const f of v) if (!vist.has(f.id)) { vist.add(f.id); out.push(f); }
  out.incomplet = Object.keys(cel).length < (la1 - la0 + 1) * (lo1 - lo0 + 1);   // alguna zona sense dades (sense servei)
  return out;
}
/** Fonts a menys de `maxM` metres d'una ruta, ordenades pel punt de la ruta on hi passes: [{ ...font, km, m }] */
async function fontsRuta(pts, d, maxM = 150) {
  if (!pts || pts.length < 2) return [];
  const b = RUTA.caixa(pts), marg = 0.003;
  const ff = await fontsZona(b[0] - marg, b[1] - marg, b[2] + marg, b[3] + marg, 80);
  if (!ff) return null;
  const kx = 111320 * Math.cos(pts[0][0] * Math.PI / 180), ky = 110540, out = [];
  for (const f of ff) {
    if (f.lat < b[0] - marg || f.lat > b[2] + marg || f.lon < b[1] - marg || f.lon > b[3] + marg) continue;
    let mi = Infinity, ii = 0;
    for (let i = 0; i < pts.length; i++) {
      const dx = (pts[i][1] - f.lon) * kx, dy = (pts[i][0] - f.lat) * ky, q = dx * dx + dy * dy;
      if (q < mi) { mi = q; ii = i; }
    }
    if (mi <= maxM * maxM) out.push(Object.assign({}, f, { km: d[ii], m: Math.round(Math.sqrt(mi)) }));
  }
  out.sort((a, c) => a.km - c.km);
  out.incomplet = !!ff.incomplet;
  return out;
}

// estat segons la gent (memòria de 10 minuts)
const ESTAT_FONTS = new Map();
async function estatFonts(ids) {
  const ara = Date.now(), cal = ids.filter((id) => { const x = ESTAT_FONTS.get(id); return !x || ara - x.llegit > 600000; });
  if (cal.length && typeof COM !== 'undefined') {
    try {
      for (let i = 0; i < cal.length; i += 250) {
        const tros = cal.slice(i, i + 250), r = await COM.fonts(tros);
        for (const id of tros) ESTAT_FONTS.set(id, Object.assign({ llegit: ara }, r[id] || {}));
      }
    } catch (e) { /* sense servidor: sense estat */ }
  }
  return Object.fromEntries(ids.map((id) => [id, ESTAT_FONTS.get(id) || {}]));
}
const quanFa = (t) => { const n = Math.floor((Date.now() - t) / DIA); return n <= 0 ? T_('avui') : n === 1 ? T_('ahir') : T_('fa {n} dies', { n }); };
function textEstatFont(e) {
  if (!e || !e.estat) return '';
  const q = quanFa(e.t);
  return e.estat === 'seca' ? T_('🚫 Estava seca ({q})', { q }) : e.estat === 'poca' ? T_('💧 Rajava poc ({q})', { q }) : T_('💧 Rajava ({q})', { q });
}
function classeFont(f, e) {
  return (e && e.estat === 'seca') || f.potable === false ? 'pin-font no' : f.potable ? 'pin-font si' : 'pin-font';
}
const icFont = (f, e) => L.divIcon({ className: '', html: `<div class="${classeFont(f, e)}">💧</div>`, iconSize: [24, 24], iconAnchor: [12, 12] });
function htmlFont(f) {
  const e = ESTAT_FONTS.get(f.id) || {};
  const pot = f.potable === true ? T_('✅ Aigua potable') : f.potable === false ? T_('⛔ Aigua no potable') : T_('❔ No se sap si és potable');
  const est = textEstatFont(e);
  return `<div class="popup-font"><b>${esc(f.nom || T_(MENA_FONT[f.mena]))}</b><br><small>${esc([f.nom ? T_(MENA_FONT[f.mena]) : '', f.ele ? `${fAlt(f.ele)} ${uAlt()}` : ''].filter(Boolean).join(' · '))}</small>`
    + `<div>${esc(pot)}</div>${f.estacional ? `<div>${esc(T_('⚠ Pot quedar seca en època seca'))}</div>` : ''}${est ? `<div class="font-estat ${e.estat}">${esc(est)}</div>` : ''}`
    + `<div class="font-vots"><small>${esc(T_('Com estava quan hi has passat?'))}</small><span>`
    + `<button data-font="${esc(f.id)}" data-font-estat="raja">${esc(T_('Raja'))}</button><button data-font="${esc(f.id)}" data-font-estat="poca">${esc(T_('Poca'))}</button>`
    + `<button data-font="${esc(f.id)}" data-font-estat="seca">${esc(T_('Seca'))}</button></span></div></div>`;
}
const FONTS_VISTES = new Map();   // id -> marcador (per refrescar la icona i la finestra en votar)
function marcaFont(g, f) {
  const mk = L.marker([f.lat, f.lon], { icon: icFont(f, ESTAT_FONTS.get(f.id)), zIndexOffset: -100 }).bindPopup(() => htmlFont(f), { maxWidth: 260 });
  mk.on('popupopen', async () => { await estatFonts([f.id]); if (mk.isPopupOpen()) mk.setPopupContent(htmlFont(f)); mk.setIcon(icFont(f, ESTAT_FONTS.get(f.id))); });
  mk._font = f;
  const l = FONTS_VISTES.get(f.id) || new Set(); l.add(mk); FONTS_VISTES.set(f.id, l);
  mk.on('remove', () => l.delete(mk));
  return mk.addTo(g);
}
document.addEventListener('click', async (ev) => {
  const b = ev.target.closest('[data-font-estat]'); if (!b) return;
  const id = b.dataset.font, estat = b.dataset.fontEstat;
  b.disabled = true;
  try {
    const r = await COM.fontEstat(id, estat);
    ESTAT_FONTS.set(id, { estat: r.estat, t: r.t, n: 1, llegit: Date.now() });
    for (const mk of FONTS_VISTES.get(id) || []) { mk.setIcon(icFont(mk._font, ESTAT_FONTS.get(id))); if (mk.isPopupOpen()) mk.setPopupContent(htmlFont(mk._font)); }
    diu(T_('Gràcies! Ho veurà tothom qui passi per aquí.'));
    if (typeof pintaFontsRuta === 'function' && typeof FITXA !== 'undefined' && FITXA) pintaFontsRuta();
  } catch (e) { b.disabled = false; diu(errText(e), 4000); }
});
let capaFonts = new WeakMap();
/** Capa de fonts d'aigua en un mapa (si AJ.fonts i zoom >= 12). */
function fontsCapa(m) {
  const vella = capaFonts.get(m); if (vella) { vella.remove(); capaFonts.delete(m); }
  if (m._oientFonts) { m.off('moveend', m._oientFonts); m._oientFonts = null; }
  if (AJ.fonts === false) return;
  const g = L.layerGroup().addTo(m); capaFonts.set(m, g);
  let clauVista = '';
  const fes = () => {
    clearTimeout(m._fontsTimer);
    m._fontsTimer = setTimeout(async () => {
      const seq = (m._fontsSeq = (m._fontsSeq || 0) + 1);
      if (m.getZoom() < 12) { g.clearLayers(); clauVista = ''; return; }
      const b = m.getBounds();
      try {
        const ff = await fontsZona(b.getSouth(), b.getWest(), b.getNorth(), b.getEast());
        if (!ff || seq !== m._fontsSeq || capaFonts.get(m) !== g) return;   // ja s'ha mogut el mapa
        const vis = ff.filter((f) => b.pad(0.2).contains([f.lat, f.lon]));
        const k = vis.map((f) => f.id).join(',');
        if (k === clauVista) return;
        clauVista = k;
        g.clearLayers();
        for (const f of vis) marcaFont(g, f);
        // l'estat de la gent (seca, raja) canvia el color de la icona
        if (vis.length) {
          await estatFonts(vis.map((f) => f.id));
          g.eachLayer((mk) => { if (mk._font) mk.setIcon(icFont(mk._font, ESTAT_FONTS.get(mk._font.id))); });
        }
      } catch (e) { /* sense servei: res */ }
    }, 500);
  };
  m._oientFonts = fes; m.on('moveend', fes); fes();
}

// ---------------- Cerca sense connexió ----------------
/** Pobles i paratges d'una zona (Overpass), per poder-los buscar sense cobertura: [{ lat, lon, nom, tipus }] */
function poblesZona(s, w, n, e) {
  const r = (v, f) => Math[f](v * 10) / 10;
  s = r(s, 'floor'); w = r(w, 'floor'); n = r(n, 'ceil'); e = r(e, 'ceil');
  const bb = `${s},${w},${n},${e}`;
  return cau('pobles:' + bb, 90 * DIA, async () => {
    const j = await overpass(`[out:json][timeout:25];node["place"~"^(city|town|village|hamlet|locality|isolated_dwelling)$"]["name"](${bb});out 3000;`);
    return (j.elements || []).map((el) => ({ lat: el.lat, lon: el.lon, nom: (el.tags || {})['name:' + LL] || (el.tags || {}).name, tipus: (el.tags || {}).place })).filter((x) => x.nom);
  });
}
const sensAccents = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[·'’`-]/g, ' ');
/** Busca al que ja hi ha al mòbil (pobles, cims, refugis, fonts, senders i rutes): funciona sense cobertura.
 *  [{ tipus: 'lloc' | 'sender' | 'ruta', nom, lloc, lat, lon, z, src }] */
async function cercaLocal(q, max = 8) {
  const paraules = sensAccents(q).split(/\s+/).filter(Boolean);
  if (!paraules.length) return [];
  const casa = (nom) => { const t = ' ' + sensAccents(nom); return paraules.every((p) => t.includes(' ' + p) || t.includes(p)); };
  const punt = (nom) => { const t = sensAccents(nom); return t.startsWith(paraules[0]) ? 0 : t.includes(' ' + paraules[0]) ? 1 : 2; };
  const out = [], vist = new Set();
  const afegeix = (x, ordre) => { const k = x.tipus + ':' + sensAccents(x.nom) + ':' + (x.lat ? x.lat.toFixed(2) : x.src && x.src.id); if (vist.has(k)) return; vist.add(k); out.push(Object.assign(x, { ordre: ordre * 10 + punt(x.nom) })); };
  // les meves rutes
  for (const r of await DB.llista('rutes').catch(() => [])) if (r.nom && casa(r.nom)) afegeix({ tipus: 'ruta', nom: r.nom, lloc: T_('Les meves'), src: r.font !== 'meva' && r.font ? { font: r.font, id: r.font === 'osm' ? r.osm : r.idRemot } : { font: 'meva', id: r.id } }, 0);
  const NOM_POI = { cim: 'Cim', refugi: 'Refugi', mirador: 'Mirador', cova: 'Cova' };
  for (const c of await DB.llista('cau').catch(() => [])) {
    const id = String(c.id || ''), v = c.v;
    if (!v) continue;
    if (id.startsWith('pobles:') && Array.isArray(v)) { for (const p of v) if (casa(p.nom)) afegeix({ tipus: 'lloc', nom: p.nom, lloc: T_('Poble o paratge'), lat: p.lat, lon: p.lon, z: 14 }, 1); }
    else if (id.startsWith('pois2:') && Array.isArray(v)) { for (const p of v) if (p.nom && casa(p.nom)) afegeix({ tipus: 'lloc', nom: p.nom, lloc: [T_(NOM_POI[p.tipus] || 'Punt d\'interès'), p.ele ? `${fAlt(p.ele)} ${uAlt()}` : ''].filter(Boolean).join(' · '), lat: p.lat, lon: p.lon, z: 15 }, 2); }
    else if (id.startsWith('fonts1:') && Array.isArray(v)) { for (const f of v) if (f.nom && casa(f.nom)) afegeix({ tipus: 'lloc', nom: f.nom, lloc: T_(MENA_FONT[f.mena] || 'Font'), lat: f.lat, lon: f.lon, z: 16 }, 3); }
    else if (id.startsWith('lloc:') && typeof v === 'string' && casa(v)) { const [la, lo] = id.slice(5).split(',').map(Number); afegeix({ tipus: 'lloc', nom: v, lloc: T_('Poble o paratge'), lat: la, lon: lo, z: 14 }, 1); }
    else if (id.startsWith('wmt-r:') && v.nom && casa(v.nom + ' ' + (v.ref || ''))) afegeix({ tipus: 'sender', nom: (v.ref && !v.nom.startsWith(v.ref) ? v.ref + ' · ' : '') + v.nom, lloc: T_(GRUP[v.grup] || 'Sender'), src: { font: 'osm', id: +id.slice(6) } }, 0);
    else if (id.startsWith('com:') && v.nom && casa(v.nom)) afegeix({ tipus: 'ruta', nom: v.nom, lloc: T_('Comunitat'), src: { font: 'com', id: id.slice(4) } }, 0);
  }
  return out.sort((a, b) => a.ordre - b.ordre).slice(0, max);
}

// ---------------- Llocs ----------------
/** Cerca de llocs (pobles, cims, refugis…) amb Photon. */
async function cercaLlocs(q) {
  const ll = ['fr', 'en', 'de'].includes(LL) ? LL : 'default';
  const c = llegeix('darreraPos', null);
  const j = await fetchJson(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=8${ll !== 'default' ? '&lang=' + ll : ''}${c ? `&lat=${c[0]}&lon=${c[1]}` : ''}`, {}, 10000);
  return (j.features || []).map((f) => {
    const p = f.properties || {}, [lon, lat] = f.geometry.coordinates;
    const lloc = [p.city || p.town || p.village, p.county, p.state, p.country].filter(Boolean).filter((x, i, a) => a.indexOf(x) === i && x !== p.name).slice(0, 2).join(', ');
    return { lat, lon, nom: p.name || lloc, lloc, tipus: p.osm_value, ext: p.extent };
  });
}
/** Nom curt d'un lloc (poble o paratge) per posar nom a les rutes i als mapes baixats. */
async function nomLloc(lat, lon) {
  const k = 'lloc:' + lat.toFixed(3) + ',' + lon.toFixed(3);
  return cau(k, 90 * DIA, async () => {
    const j = await fetchJson(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lon}&limit=1`, {}, 8000);
    const p = (j.features && j.features[0] && j.features[0].properties) || {};
    return p.village || p.town || p.city || p.locality || p.name || p.county || '';
  });
}
