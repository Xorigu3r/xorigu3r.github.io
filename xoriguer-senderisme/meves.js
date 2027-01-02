/* Xoriguer Senderisme — Les meves: rutes gravades, desades, planificades i importades; importar GPX/KML/GeoJSON. */
'use strict';

let MEVES_FILTRE = 'totes';
async function pintaMeves() {
  const rs = (await DB.llista('rutes')).sort((a, b) => (b.desadaEl || b.creada || 0) - (a.desadaEl || a.creada || 0));
  const f = MEVES_FILTRE;
  const llista = rs.filter((r) => f === 'totes' || (f === 'gravada' && r.origen === 'gravada') || (f === 'desada' && r.desada)
    || (f === 'planificada' && (r.origen === 'planificada' || r.origen === 'importada')) || (f === 'baixada' && r.baixada));
  const grav = rs.filter((r) => r.origen === 'gravada');
  const km = grav.reduce((a, r) => a + (r.gravacio ? r.gravacio.m : RUTA.xifres(r.pts).m), 0);
  const desn = grav.reduce((a, r) => a + RUTA.xifres(r.pts).pos, 0);
  $('#meves-resum').innerHTML = `<div><b>${num(grav.length)}</b><small>${esc(T_('gravades'))}</small></div><div><b>${fDist(km)}</b><small>${esc(uDist())}</small></div><div><b>${fAlt(desn)}</b><small>${esc(T_('{u} de pujada', { u: uAlt() }))}</small></div><div><b>${num(rs.length)}</b><small>${esc(T_('rutes en total'))}</small></div>`;
  $('#meves-llista').innerHTML = llista.map((r) => {
    const x = RUTA.xifres(r.pts, r.act, AJ.ritme);
    const i = { clau: 'meva:' + r.id, act: r.act, nom: r.nom, m: x.m, pos: x.teAlt ? x.pos : null, min: r.gravacio ? r.gravacio.moviment / 60000 : x.min, dific: r.dific || x.dific, circ: x.circular, prev: RUTA.limita(r.pts, 80) };
    const etiq = [r.origen === 'gravada' ? T_('Gravada el {d}', { d: dataCurta(r.creada) }) : r.desada ? (r.font === 'osm' ? T_('Sender oficial desat') : T_('Desada de la comunitat')) : r.origen === 'planificada' ? T_('Planificada') : T_('Importada'),
      r.baixada ? '⤓ ' + T_('sense connexió') : '', r.idRemot && r.font === 'meva' ? '☁ ' + T_('publicada') : ''].filter(Boolean).join(' · ');
    return filaRuta(i, `<small>${esc(etiq)}</small>`).replace('data-ruta=', `data-meva="${esc(r.id)}" data-ruta=`);
  }).join('') || `<div class="buit">${esc(rs.length ? T_('Cap ruta en aquest grup.') : T_('Encara no tens rutes. Grava\'n una, desa\'n de «Descobreix», planifica-la o importa un fitxer GPX.'))}</div>`;
  // les darreres que has mirat (sense desar): el mapa es baixa sol
  const desades = new Set(rs.map((r) => r.id));
  const vistes = (llegeix('vistes', []) || []).filter((v) => !desades.has(v.id) && (f === 'totes' || (f === 'baixada' && AUTO_RUTES.has(v.id))));
  if (vistes.length) {
    $('#meves-llista').insertAdjacentHTML('beforeend', `<h3 class="meves-sub">🕘 ${esc(T_('Vistes fa poc'))}</h3>` + vistes.map((v, k) => {
      const etiq = [T_('Vista el {d}', { d: dataCurta(v.t) }), AUTO_RUTES.has(v.id) ? '⤓ ' + T_('sense connexió') : ''].filter(Boolean).join(' · ');
      return filaRuta(Object.assign({ clau: 'vista:' + v.id }, v), `<small>${esc(etiq)}</small>`).replace('data-ruta=', `data-vista="${k}" data-ruta=`);
    }).join(''));
    MEVES_VISTES = vistes;
  }
}
let MEVES_VISTES = [];
EN_VISTA['v-meves'] = pintaMeves;
document.addEventListener('click', (e) => {
  const vv = e.target.closest('#meves-llista [data-vista]');
  if (vv) { const v = MEVES_VISTES[+vv.dataset.vista]; if (v) obreFitxa(v.src); return; }
  const b = e.target.closest('#meves-llista [data-meva]');
  if (b) { const id = b.dataset.meva; DB.agafa('rutes', id).then((r) => obreFitxa(r && r.font !== 'meva' ? { font: r.font, id: r.font === 'osm' ? r.osm : r.idRemot } : { font: 'meva', id })); return; }
  const f = e.target.closest('#meves-filtre [data-filtre]');
  if (f) { MEVES_FILTRE = f.dataset.filtre; $$('#meves-filtre .xip').forEach((x) => x.classList.toggle('actiu', x === f)); pintaMeves(); }
});

// ---------------- Importar ----------------
ACCIONS.importa = () => { $('#fitxer').value = ''; $('#fitxer').click(); };
$('#fitxer').addEventListener('change', async (e) => {
  const fs = [...e.target.files]; if (!fs.length) return;
  let ok = 0, darrer = null;
  for (const f of fs) {
    try {
      if (f.size > 30 * 1048576) throw new Error('mida');
      const r = RUTA.llegeixFitxer(await f.text(), f.name);
      if (!r) throw new Error('buit');
      const id = 'r' + Date.now() + '-' + ok;
      darrer = { id, font: 'meva', origen: 'importada', creada: Date.now(), act: r.act || AJ.act, nom: (r.nom || f.name).slice(0, 80), desc: (r.desc || '').slice(0, 4000),
        pts: RUTA.limita(r.pts.filter((p) => isFinite(p[0]) && isFinite(p[1]) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180), 6000),
        pois: (r.pois || []).slice(0, 200).map((p, i) => ({ id: 'p' + Date.now() + i, lat: p.lat, lon: p.lon, tipus: p.tipus, nom: (p.nom || '').slice(0, 60), desc: (p.desc || '').slice(0, 500), foto: null })) };
      if (darrer.pts.length < 2) throw new Error('buit');
      await DB.posa('rutes', darrer);
      ok++;
    } catch (err) { diu(T_('No s\'ha pogut llegir {f}. Ha de ser un GPX, KML o GeoJSON amb un recorregut.', { f: f.name }), 4000); }
  }
  if (!ok) return;
  diu(ok === 1 ? T_('Ruta importada') : T_('{n} rutes importades', { n: ok }));
  if (ok === 1) obreFitxa({ font: 'meva', id: darrer.id });
  else { mostra('v-meves'); }
  // altitud del terreny si el fitxer no en porta
  for (const r of await DB.llista('rutes')) if (r.origen === 'importada' && !r.altOk && !r.pts.some((p) => p[2] != null)) {
    try { r.pts = await RUTA.omplAltitud(r.pts); r.altOk = true; await DB.posa('rutes', r); if (FITXA && FITXA.r.id === r.id) { FITXA.r = r; pintaFitxa(true); } } catch (e2) { break; }
  }
});

// ---------------- El meu mapa de calor: tots els camins gravats ----------------
let mapaCalor = null, capaCalor = null;
ACCIONS.obreCalor = () => mostra('v-calor');
EN_VISTA['v-calor'] = async () => {
  // sense la capa de senders: només els teus camins
  if (!mapaCalor) { mapaCalor = nouMapa('mapa-calor', { zoomControl: true, senseSenders: true, senseFonts: true }); capaCalor = L.layerGroup().addTo(mapaCalor); }
  setTimeout(() => mapaCalor.invalidateSize(), 80);
  capaCalor.clearLayers();
  const grav = (await DB.llista('rutes')).filter((r) => r.origen === 'gravada' && r.pts && r.pts.length > 1);
  let km = 0, s = 90, w = 180, n = -90, e = -180;
  for (const r of grav) {
    const pts = RUTA.limita(r.pts, 1500).map((p) => [p[0], p[1]]);
    km += r.gravacio ? r.gravacio.m : RUTA.xifres(r.pts).m;
    for (const p of pts) { s = Math.min(s, p[0]); n = Math.max(n, p[0]); w = Math.min(w, p[1]); e = Math.max(e, p[1]); }
    L.polyline(pts, { color: '#F2650F', weight: 9, opacity: 0.18, interactive: false }).addTo(capaCalor);
    L.polyline(pts, { color: '#FFA82E', weight: 3, opacity: 0.55 }).bindPopup(() => esc(r.nom) + '<br><small>' + esc(dataCurta(r.creada)) + '</small>').addTo(capaCalor);
  }
  $('#calor-resum').textContent = grav.length ? T_('{n} rutes gravades · {d} {u}', { n: num(grav.length), d: fDist(km), u: uDist() }) : T_('Encara no has gravat cap ruta. Quan en gravis, sortiran aquí.');
  if (grav.length) mapaCalor.fitBounds([[s, w], [n, e]], { padding: [20, 20] });
  else { const p = llegeix('darreraPos', null); mapaCalor.setView(p || [41.95, 1.75], p ? 11 : 8); }
};
