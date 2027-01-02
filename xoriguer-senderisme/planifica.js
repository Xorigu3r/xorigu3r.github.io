/* Xoriguer Senderisme — Planifica: toca el mapa per posar punts; la ruta segueix els camins (BRouter, perfil de muntanya,
 * amb altitud; si no respon, OSRM a peu) o va en línia recta. Els punts es poden arrossegar. */
'use strict';

let mapaPl = null, capaPl = null, PL = { wps: [], segs: [], modes: [], marques: [] };

function iniciaPlanifica() {
  if (mapaPl) return;
  mapaPl = nouMapa('mapa-pl', { zoomControl: true });
  const c = mapaDesc ? mapaDesc.getCenter() : null, p = llegeix('darreraPos', null);
  mapaPl.setView(c ? [c.lat, c.lng] : p || [42.1, 1.8], c ? Math.max(13, mapaDesc.getZoom()) : 13);
  capaPl = L.layerGroup().addTo(mapaPl);
  mapaPl.on('click', (e) => afegeixWp([e.latlng.lat, e.latlng.lng]));
  const desat = llegeix('planificant', null);
  if (desat && desat.wps && desat.wps.length) { PL.wps = desat.wps; PL.segs = desat.segs || []; PL.modes = desat.modes || PL.segs.map((g) => (g.length === 2 ? 'recta' : 'cami')); pintaPl(); }
  else pintaPl();
}
EN_VISTA['v-planifica'] = () => { iniciaPlanifica(); setTimeout(() => mapaPl.invalidateSize(), 80); };

const perfilRuta = () => (AJ.act === 'btt' ? 'trekking' : 'hiking-mountain');
/** Tram en línia recta (fora de camí): un punt cada 40 m amb l'altitud del terreny, perquè surti el desnivell. */
async function recta(a, b) {
  const n = Math.max(1, Math.min(200, Math.ceil(RUTA.dist(a[0], a[1], b[0], b[1]) / 40))), pts = [];
  for (let i = 0; i <= n; i++) pts.push([+(a[0] + (b[0] - a[0]) * i / n).toFixed(6), +(a[1] + (b[1] - a[1]) * i / n).toFixed(6), null]);
  try { return await RUTA.omplAltitud(pts); } catch (e) { return pts; }
}
const modeAra = () => ($('#pl-camins').checked ? 'cami' : 'recta');
/** Camí entre dos punts: [[lat, lon, ele]...]. mode 'recta': sense seguir camins (cada tram recorda el seu). */
async function cami(a, b, mode = 'cami') {
  if (mode === 'recta') return recta(a, b);
  try {
    const j = await fetchJson(`https://brouter.de/brouter?lonlats=${a[1].toFixed(6)},${a[0].toFixed(6)}|${b[1].toFixed(6)},${b[0].toFixed(6)}&profile=${perfilRuta()}&alternativeidx=0&format=geojson`, {}, 15000);
    const c = j.features[0].geometry.coordinates;
    if (c.length >= 2) return c.map((p) => [+p[1].toFixed(6), +p[0].toFixed(6), p[2] != null ? Math.round(p[2] * 10) / 10 : null]);
  } catch (e) { /* prova OSRM */ }
  try {
    const j = await fetchJson(`https://routing.openstreetmap.de/routed-foot/route/v1/foot/${a[1]},${a[0]};${b[1]},${b[0]}?overview=full&geometries=geojson`, {}, 15000);
    const c = j.routes[0].geometry.coordinates;
    if (c.length >= 2) return c.map((p) => [+p[1].toFixed(6), +p[0].toFixed(6), null]);
  } catch (e) { /* línia recta */ }
  diu(T_('No s\'ha trobat cap camí: aquest tros va en línia recta.'), 3000);
  return recta(a, b);
}
let plOcupat = Promise.resolve();
function afegeixWp(ll) {
  plOcupat = plOcupat.then(async () => {
    PL.wps.push(ll);
    if (PL.wps.length > 1) { const m = modeAra(); pintaPl(true); PL.segs.push(await cami(PL.wps[PL.wps.length - 2], ll, m)); PL.modes.push(m); }
    desaPl(); pintaPl();
  });
  return plOcupat;
}
async function mouWp(i, ll) {
  plOcupat = plOcupat.then(async () => {
    PL.wps[i] = ll;
    if (i > 0) PL.segs[i - 1] = await cami(PL.wps[i - 1], ll, PL.modes[i - 1]);
    if (i < PL.wps.length - 1) PL.segs[i] = await cami(ll, PL.wps[i + 1], PL.modes[i]);
    desaPl(); pintaPl();
  });
}
const desaPl = () => guarda('planificant', { wps: PL.wps, segs: PL.segs, modes: PL.modes });
function ptsPl() {
  const out = [];
  PL.segs.forEach((s, k) => { for (let i = k ? 1 : 0; i < s.length; i++) out.push(s[i]); });
  return out;
}
function pintaPl(calculant) {
  capaPl.clearLayers();
  const pts = ptsPl();
  if (pts.length > 1) dibuixaRuta(capaPl, pts, { senseExtrems: true, kms: true });
  PL.segs.forEach((g, k) => { if (PL.modes[k] === 'recta') L.polyline(g.map((p) => [p[0], p[1]]), { color: '#F6EFE2', weight: 2, dashArray: '6 8', interactive: false }).addTo(capaPl); });
  PL.wps.forEach((w, i) => {
    const m = L.marker(w, { draggable: true, icon: icPin(i === 0 ? 'pin-ini' : i === PL.wps.length - 1 ? 'pin-fi' : 'pin-wp') }).addTo(capaPl);
    m.on('dragend', () => { const p = m.getLatLng(); mouWp(i, [p.lat, p.lng]); });
  });
  $('#pl-ajuda').textContent = calculant ? T_('Buscant el camí…') : PL.wps.length ? T_('Toca el mapa per afegir més punts. Arrossega un punt per moure\'l. Treu «Pels camins» per fer trams en línia recta, fora de camí.') : T_('Toca el mapa per posar punts. La ruta segueix els camins sola.');
  if (pts.length < 2) { $('#pl-xifres').innerHTML = `<p class="suau petit">${esc(T_('Posa almenys dos punts.'))}</p>`; $('#pl-perfil').hidden = true; return; }
  const x = RUTA.xifres(pts, AJ.act, AJ.ritme);
  $('#pl-xifres').innerHTML = `<div class="rf-xifres"><span>↔ <b>${fDist(x.m)} ${uDist()}</b></span>${x.teAlt ? `<span>↗ <b>${fAlt(x.pos)} ${uAlt()}</b></span><span>↘ <b>${fAlt(x.neg)} ${uAlt()}</b></span>` : ''}<span>⏱ <b>${fDur(x.min)}</b></span><span class="etiqueta d${x.dific}">${esc(nomDific(x.dific))}</span>${x.circular ? `<span>⟲ ${esc(T_('Circular'))}</span>` : ''}</div>`;
  const pf = x.teAlt ? RUTA.perfil(pts, x.d, { alt: 110, fDist: (m) => fDist(m), fAlt: (a) => (MI() ? a * 3.28084 : a) }) : null;
  $('#pl-perfil').hidden = !pf;
  if (pf) {
    $('#pl-perfil').innerHTML = pf.svg + '<div class="p-info" hidden></div>';
    const c = L.circleMarker(pts[0], { radius: 7, color: '#fff', weight: 2, fillColor: '#6FB7FF', fillOpacity: 1, interactive: false });
    enllacaPerfil($('#pl-perfil'), pf, pts, x.d, mapaPl, () => c);
  }
}
Object.assign(ACCIONS, {
  plDesfes() { plOcupat = plOcupat.then(() => { if (!PL.wps.length) return; PL.wps.pop(); if (PL.segs.length >= PL.wps.length) { PL.segs.pop(); PL.modes.pop(); } desaPl(); pintaPl(); }); },
  plTanca() { if (PL.wps.length > 1) afegeixWp(PL.wps[0].slice()); },
  plInverteix() { plOcupat = plOcupat.then(() => { PL.wps.reverse(); PL.segs = PL.segs.reverse().map((s) => s.slice().reverse()); PL.modes.reverse(); desaPl(); pintaPl(); }); },
  async plEsborra() { if (PL.wps.length && await confirma(T_('Vols començar la ruta de nou?'), T_('Sí'), T_('No'))) { PL.wps = []; PL.segs = []; PL.modes = []; desaPl(); pintaPl(); } },
  async onSocPl() { try { const p = await posicio(10000); mapaPl.setView([p.lat, p.lon], 15); } catch (e) { diu(T_('No es pot saber on ets: activa la ubicació.')); } },
  async plDesa() {
    await plOcupat;
    let pts = ptsPl();
    if (pts.length < 2) { diu(T_('Posa almenys dos punts.')); return; }
    if (pts.filter((p) => p[2] != null).length < pts.length * 0.8) { diu(T_('Buscant les altituds…'), 5000); try { pts = await RUTA.omplAltitud(pts); } catch (e) { /* sense altitud */ } }
    const nom = await nomLloc(pts[0][0], pts[0][1]).catch(() => '');
    obreDesa({ id: 'r' + Date.now(), font: 'meva', origen: 'planificada', creada: Date.now(), act: AJ.act, nom: nom ? T_('Ruta per {l}', { l: nom }) : T_('Ruta planificada'), desc: '', pts: RUTA.limita(pts, 5000), pois: [] }, 'planificada');
  },
});
