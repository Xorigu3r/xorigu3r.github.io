/* Xoriguer Senderisme — Descobreix: mapa + llista de rutes de la zona (comunitat i senders senyalitzats d'OSM),
 * cerca de llocs i de senders, filtres per activitat, distància, desnivell, dificultat i forma. */
'use strict';

let mapaDesc = null, capaDesc = null, DESC = { items: [], zona: null, sel: null, act: '' }, DET = new Map();

function iniciaDescobreix() {
  if (mapaDesc) return;
  mapaDesc = nouMapa('mapa-desc');
  const p = llegeix('darreraPos', null);
  mapaDesc.setView(p || [41.95, 1.75], p ? 12 : 8);
  capaDesc = L.layerGroup().addTo(mapaDesc);
  mapaDesc.on('moveend', () => { if (DESC.zona && !dinsZona()) $('#b-cerca-aqui').hidden = false; });
  $('#xips-act').innerHTML = `<button class="xip actiu" data-act="">${esc(T_('Totes'))}</button>` + RUTA.ACTIVITATS.map((a) => `<button class="xip" data-act="${a.id}">${a.icona} ${esc(T_(a.nom))}</button>`).join('');
  if (p) cercaZona();
  else posicio(600000).then((x) => { mapaDesc.setView([x.lat, x.lon], 12); cercaZona(); }).catch(() => cercaZona());
}
EN_VISTA['v-descobreix'] = () => { iniciaDescobreix(); setTimeout(() => mapaDesc.invalidateSize(), 80); };

function dinsZona() {
  const b = mapaDesc.getBounds(), z = DESC.zona;
  return b.getSouth() >= z[0] - 0.01 && b.getWest() >= z[1] - 0.01 && b.getNorth() <= z[2] + 0.01 && b.getEast() <= z[3] + 0.01 && mapaDesc.getZoom() >= DESC.zoom - 1;
}

/** Cerca rutes a la zona que es veu al mapa. */
async function cercaZona() {
  $('#b-cerca-aqui').hidden = true;
  if (mapaDesc.getZoom() < 9) { DESC.items = []; pintaDesc(T_('Apropa\'t al mapa per veure les rutes de la zona.')); return; }
  const b = mapaDesc.getBounds();
  const z = [b.getSouth(), b.getWest(), b.getNorth(), b.getEast()];
  DESC.zona = z; DESC.zoom = mapaDesc.getZoom();
  const centre = mapaDesc.getCenter();
  DESC.centre = [centre.lat, centre.lng];
  $('#desc-estat').innerHTML = `<span class="carregant">${esc(T_('Buscant rutes…'))}</span>`;
  const f = AJ.filtres || {};
  const [com, osm] = await Promise.allSettled([
    f.origen === 'osm' ? Promise.resolve([]) : COM.cerca(...z, DESC.act),
    f.origen === 'com' || (DESC.act && !['senderisme', 'passeig', 'trail'].includes(DESC.act)) ? Promise.resolve([]) : sendersZona(...z),
  ]);
  if (DESC.zona !== z) return;   // ja s'ha fet una altra cerca
  const items = [];
  if (com.status === 'fulfilled') for (const r of com.value) if (!estaAmagat(r.aid)) items.push(Object.assign({ font: 'com', clau: 'com:' + r.id }, r, { dific: dificEf(r) }));
  if (osm.status === 'fulfilled') {
    for (const s of osm.value) {
      if (s.grup === 'INT') continue;   // els europeus (E4, E7…) són de milers de km
      const d = DET.get(s.id);
      items.push(Object.assign({ font: 'osm', clau: 'osm:' + s.id, id: s.id, nom: s.nom, ref: s.ref, grup: s.grup, act: 'senderisme' }, d ? resumOsm(d) : {}));
    }
  }
  DESC.items = items;
  DESC.errCom = com.status === 'rejected';
  DESC.errOsm = osm.status === 'rejected';
  pintaDesc();
  carregaDetalls();
}
function resumOsm(d) {
  const x = RUTA.xifres(d.pts, 'senderisme', AJ.ritme);
  return { m: x.m, pos: d.pos || null, neg: d.neg || null, min: d.pos != null ? d.min : x.min, circ: x.circular, prev: prevDe(d.pts), lat: d.pts[0][0], lon: d.pts[0][1], dific: d.dific || null };
}
const prevDe = (pts) => RUTA.limita(pts, 80).map((p) => [p[0], p[1]]);

/** Baixa el recorregut dels senders de la llista (els locals i petits primer), 3 alhora. */
let carregantDet = false;
async function carregaDetalls() {
  if (carregantDet) return; carregantDet = true;
  try {
    const ordre = { LOC: 0, REG: 1, NAT: 2 };
    const pend = DESC.items.filter((i) => i.font === 'osm' && !DET.has(i.id)).sort((a, b) => (ordre[a.grup] ?? 3) - (ordre[b.grup] ?? 3)).slice(0, 30);
    let k = 0, canvis = 0, tPinta = null;
    const zona = DESC.zona;
    async function tr() {
      while (k < pend.length && DESC.zona === zona) {
        const it = pend[k++];
        try {
          const d = await senderDetall(it.id);
          if (!d.pts || d.pts.length < 2) continue;
          DET.set(it.id, d);
          const x = DESC.items.find((i) => i.clau === it.clau);
          if (x) Object.assign(x, resumOsm(d));
          canvis++;
          clearTimeout(tPinta); tPinta = setTimeout(() => pintaDesc(), 250);
        } catch (e) { /* aquest no */ }
      }
    }
    await Promise.all([tr(), tr(), tr()]);
    if (canvis) pintaDesc();
  } finally { carregantDet = false; }
}

function passaFiltres(i) {
  const f = AJ.filtres || {};
  if (DESC.act && i.font === 'com' && i.act !== DESC.act) return false;
  if (i.m != null && f.dist < 60 && i.m > f.dist * 1000) return false;
  if (i.pos != null && f.desn < 3000 && i.pos > f.desn) return false;
  if (f.dific && i.dific && i.dific > f.dific) return false;
  if (f.forma === 'circ' && i.circ === false) return false;
  if (f.forma === 'lin' && i.circ === true) return false;
  if (f.origen === 'com' && i.font !== 'com') return false;
  if (f.origen === 'osm' && i.font !== 'osm') return false;
  return true;
}
function ordena(llista) {
  const o = $('#ordre').value, c = DESC.centre || [0, 0];
  const dc = (i) => (i.lat != null ? RUTA.dist(c[0], c[1], i.lat, i.lon) : 1e9);
  const k = {
    prop: (i) => dc(i) + (i.m == null ? 5e8 : 0),
    valor: (i) => -((i.est || 0) * Math.min(1, (i.vots || 0) / 3) + (i.fetes || 0) / 100) + (i.font === 'osm' ? 0.5 : 0),
    curta: (i) => (i.m == null ? 1e9 : i.m), llarga: (i) => (i.m == null ? 1e9 : -i.m), desn: (i) => (i.pos == null ? 1e9 : i.pos),
  }[o] || ((i) => dc(i));
  return llista.sort((a, b) => k(a) - k(b));
}

function filaRuta(i, extra = '') {
  const a = RUTA.activitat(i.act);
  const xif = [
    i.m != null ? `<span>↔ ${fDist(i.m)} ${uDist()}</span>` : '',
    i.pos ? `<span>↗ ${fAlt(i.pos)} ${uAlt()}</span>` : '',
    i.min ? `<span>⏱ ${fDur(i.min)}</span>` : '',
  ].join('');
  const meta = [
    i.font === 'osm' ? `<span class="etiqueta osm">${esc(i.ref || T_(GRUP[i.grup] || 'Sender'))}</span>` : i.font === 'com' ? `<span class="etiqueta com">${esc(T_('Comunitat'))}</span>` : '',
    i.dific ? `<span class="etiqueta d${i.dific}">${esc(nomDific(i.dific))}</span>` : '',
    i.circ === true ? `<span>⟲ ${esc(T_('Circular'))}</span>` : '',
    i.nota && i.nota.estat !== 'be' && Date.now() - i.nota.creada < 45 * 864e5 ? `<span class="etiqueta ${i.nota.estat === 'tallat' ? 'd4' : 'd3'}">${i.nota.estat === 'tallat' ? '⛔ ' + esc(T_('Camí tallat')) : '⚠ ' + esc(T_('Avís recent'))}</span>` : '',
    i.vots ? `<span>★ ${num(i.est, 1)} (${i.vots})</span>` : '',
    i.fetes ? `<span>✓ ${num(i.fetes)}</span>` : '',
    i.autor ? `<span>${esc(i.autor)}</span>` : '',
  ].filter(Boolean).join('');
  return `<button class="ruta-fila${DESC.sel === i.clau ? ' sel' : ''}" data-ruta="${esc(i.clau)}">${i.prev ? RUTA.miniatura(i.prev.map((p) => [p[0], p[1]])) : `<svg viewBox="0 0 74 74"><text x="37" y="45" font-size="26" text-anchor="middle">${a.icona}</text></svg>`}
    <span class="rf-cos"><b>${esc(i.nom || i.ref || T_('Sense nom'))}</b><span class="rf-xifres">${xif || `<span class="suau">${esc(T_('Carregant el recorregut…'))}</span>`}</span><span class="rf-meta">${meta}</span>${extra}</span></button>`;
}

/** Ajunta les rutes gairebé iguals: es veu la primera (segons l'ordre triat) amb «+N semblants»; les altres, en obrir-ho. */
let cauRep = { k: null, grups: [] };
function agrupaRepetides(llista) {
  const k = llista.map((i) => i.clau + (i.prev ? i.prev.length : 0)).join('|');
  if (cauRep.k === k) return cauRep.grups;
  const reps = [];
  for (const i of llista) {
    i._semblants = [];
    const c = i.prev && i.prev.length > 1 ? RUTA.caixa(i.prev) : null;
    const g = c && reps.find((r) => {
      if (!r._caixa || (i.m && r.m && Math.abs(i.m - r.m) > 0.2 * Math.max(i.m, r.m))) return false;
      if (Math.abs(r._caixa[0] - c[0]) > 0.01 || Math.abs(r._caixa[2] - c[2]) > 0.01 || Math.abs(r._caixa[1] - c[1]) > 0.014 || Math.abs(r._caixa[3] - c[3]) > 0.014) return false;
      return RUTA.repetida(r.prev, r.m, i.prev, i.m);
    });
    if (g) g._semblants.push(i); else { i._caixa = c; reps.push(i); }
  }
  cauRep = { k, grups: reps };
  return reps;
}
function pintaDesc(missatge) {
  const totes = ordena(DESC.items.filter(passaFiltres));
  const llista = agrupaRepetides(totes);
  const obertes = DESC.obertes || (DESC.obertes = new Set());
  const visibles = llista.flatMap((i) => [i].concat(obertes.has(i.clau) ? i._semblants : []));
  capaDesc.clearLayers();
  for (const i of visibles) {
    if (!i.prev) continue;
    const sel = DESC.sel === i.clau;
    const l = L.polyline(i.prev, { color: i.font === 'com' ? '#FFA82E' : '#6FB7FF', weight: sel ? 6 : 4, opacity: sel ? 1 : 0.75 });
    l.on('click', () => seleccionaDesc(i.clau, true));
    capaDesc.addLayer(l);
    if (sel) l.bringToFront();
  }
  const n = totes.length;
  $('#desc-titol').textContent = n ? T_('{n} rutes a la zona', { n }) : T_('Rutes a la zona');
  const avisos = [];
  if (DESC.errCom && DESC.errOsm) avisos.push(T_('Sense connexió: no es poden buscar rutes noves. Les teves rutes són a «Les meves».'));
  else if (DESC.errCom && (AJ.filtres || {}).origen !== 'osm') avisos.push(T_('Ara no es pot connectar amb la comunitat; només surten els senders oficials.'));
  $('#desc-estat').textContent = missatge || avisos.join(' ') || (DESC.items.length && !n ? T_('Cap ruta compleix els filtres.') : '');
  $('#desc-llista').innerHTML = llista.slice(0, 80).map((i) => {
    const ns = i._semblants.length, obert = obertes.has(i.clau);
    const tag = ns ? `<span class="rf-semblants" data-semblants="${esc(i.clau)}">${obert ? '▾' : '▸'} ${esc(T_('Gairebé iguals: {n}', { n: ns }))}</span>` : '';
    return filaRuta(i, tag) + (obert ? i._semblants.map((s) => filaRuta(s).replace('class="ruta-fila', 'class="ruta-fila semblant')).join('') : '');
  }).join('')
    || (DESC.zona && !missatge ? `<div class="buit">${esc(T_('No hi ha rutes en aquesta zona. Mou el mapa o grava la primera!'))}</div>` : '');
}
function seleccionaDesc(clau, desDelMapa) {
  DESC.sel = clau;
  pintaDesc();
  const el = $(`[data-ruta="${CSS.escape(clau)}"]`);
  if (el && desDelMapa) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// ---------- Esdeveniments ----------
document.addEventListener('click', (e) => {
  const sm = e.target.closest('#desc-llista [data-semblants]');
  if (sm) {
    const k = sm.dataset.semblants, o = DESC.obertes || (DESC.obertes = new Set());
    if (o.has(k)) o.delete(k); else o.add(k);
    pintaDesc(); return;
  }
  const b = e.target.closest('#desc-llista [data-ruta]');
  if (b) {
    const i = DESC.items.find((x) => x.clau === b.dataset.ruta); if (!i) return;
    obreFitxa({ font: i.font, id: i.id });
    return;
  }
  const a = e.target.closest('#xips-act [data-act]');
  if (a) {
    DESC.act = a.dataset.act;
    $$('#xips-act .xip').forEach((x) => x.classList.toggle('actiu', x === a));
    cercaZona();
  }
});
$('#ordre').addEventListener('change', () => pintaDesc());

let tCerca = null;
$('#cerca').addEventListener('input', () => {
  clearTimeout(tCerca);
  const q = $('#cerca').value.trim();
  if (q.length < 3) { $('#cerca-res').hidden = true; return; }
  tCerca = setTimeout(() => cercaText(q), 400);
});
$('#cerca').addEventListener('keydown', (e) => { if (e.key === 'Enter') { clearTimeout(tCerca); const q = $('#cerca').value.trim(); if (q) cercaText(q); } });
async function cercaText(q) {
  const res = $('#cerca-res');
  res.hidden = false; res.innerHTML = `<div class="suau petit carregant" style="padding:10px 14px">${esc(T_('Buscant…'))}</div>`;
  const senseXarxa = !navigator.onLine;
  const [ll, ss, lc] = await Promise.allSettled([senseXarxa ? Promise.reject(new Error('xarxa')) : cercaLlocs(q),
    !senseXarxa && (/\b(gr|pr|sl|gr-|pr-c|sl-c)\s*-?\s*\d/i.test(q) || q.length > 4) ? cercaSenders(q) : Promise.resolve([]), cercaLocal(q)]);
  if ($('#cerca').value.trim() !== q) return;
  const llocs = ll.status === 'fulfilled' ? ll.value : [], senders = ss.status === 'fulfilled' ? ss.value.filter((s) => s.grup !== 'INT').slice(0, 5) : [];
  // el que ja és al mòbil (funciona sense cobertura): sense connexió, tot; amb connexió, només les rutes i el que no surt a la cerca
  let locals = lc.status === 'fulfilled' ? lc.value : [];
  const fora = ll.status === 'rejected';
  if (!fora) locals = locals.filter((x) => x.tipus === 'ruta' || (x.tipus === 'sender' && !senders.some((s) => s.id === x.src.id))).slice(0, 4);
  const fitxes = [];
  const ico = { ruta: '⭐', sender: '🥾', lloc: '📍' };
  const htmlLocal = locals.map((x) => {
    if (x.tipus === 'lloc') { llocs.push(x); return `<button data-lloc="${llocs.length - 1}">${ico.lloc} <b>${esc(x.nom)}</b><small>${esc(x.lloc)}</small></button>`; }
    fitxes.push(x.src); return `<button data-fitxa="${fitxes.length - 1}">${ico[x.tipus]} <b>${esc(x.nom)}</b><small>${esc(x.lloc)}</small></button>`;
  }).join('');
  res.innerHTML = (fora && locals.length ? `<div class="suau petit" style="padding:8px 14px 0">${esc(T_('Sense connexió: resultats del que ja tens al mòbil.'))}</div>` : '')
    + (fora ? htmlLocal : '')
    + senders.map((s) => `<button data-sender="${s.id}">🥾 <b>${esc(s.ref ? s.ref + ' · ' : '')}${esc(s.nom)}</b><small>${esc(T_(GRUP[s.grup] || 'Sender'))}</small></button>`).join('')
    + (fora ? '' : htmlLocal)
    + llocs.filter((l) => !l.tipus).map((l) => `<button data-lloc="${llocs.indexOf(l)}">📍 <b>${esc(l.nom)}</b><small>${esc(l.lloc)}</small></button>`).join('')
    || `<div class="suau petit" style="padding:10px 14px">${esc(fora ? T_('Sense connexió, i no hi ha res amb aquest nom al mòbil. Baixa el mapa d\'una zona per poder-hi buscar sense cobertura.') : T_('No s\'ha trobat res.'))}</div>`;
  res._llocs = llocs; res._fitxes = fitxes;
}
$('#cerca-res').addEventListener('click', (e) => {
  const s = e.target.closest('[data-sender]');
  if (s) { $('#cerca-res').hidden = true; obreFitxa({ font: 'osm', id: +s.dataset.sender }); return; }
  const fx = e.target.closest('[data-fitxa]');
  if (fx) { const src = $('#cerca-res')._fitxes[+fx.dataset.fitxa]; $('#cerca-res').hidden = true; if (src) obreFitxa(src); return; }
  const l = e.target.closest('[data-lloc]'); if (!l) return;
  const x = $('#cerca-res')._llocs[+l.dataset.lloc];
  $('#cerca-res').hidden = true; $('#cerca').blur();
  if (x.ext) mapaDesc.fitBounds([[x.ext[3], x.ext[0]], [x.ext[1], x.ext[2]]], { maxZoom: 13 });
  else mapaDesc.setView([x.lat, x.lon], x.z || 13);
  setTimeout(cercaZona, 400);
});

// ---------- Filtres ----------
function pintaFiltreValors() {
  const d = +$('#fl-dist').value, h = +$('#fl-desn').value;
  $('#fl-dist-v').textContent = d >= 60 ? T_('qualsevol') : `${fDist(d * 1000)} ${uDist()}`;
  $('#fl-desn-v').textContent = h >= 3000 ? T_('qualsevol') : `${fAlt(h)} ${uAlt()}`;
}
$('#fl-dist').addEventListener('input', pintaFiltreValors);
$('#fl-desn').addEventListener('input', pintaFiltreValors);
Object.assign(ACCIONS, {
  filtres() {
    const f = AJ.filtres;
    $('#fl-dist').value = f.dist; $('#fl-desn').value = f.desn;
    omplSelectDific($('#fl-dific'), f.dific, 'Qualsevol');
    $('#fl-forma').value = f.forma || ''; $('#fl-origen').value = f.origen || '';
    pintaFiltreValors();
    obreModal('m-filtres');
  },
  filtresAplica() {
    const vell = AJ.filtres.origen;
    AJ.filtres = { dist: +$('#fl-dist').value, desn: +$('#fl-desn').value, dific: +$('#fl-dific').value, forma: $('#fl-forma').value, origen: $('#fl-origen').value };
    desaAj(); tancaModal();
    if (vell !== AJ.filtres.origen) cercaZona(); else pintaDesc();
  },
  filtresReset() { AJ.filtres = { dist: 60, desn: 3000, dific: 0, forma: '', origen: '' }; desaAj(); tancaModal(); cercaZona(); },
  cercaAqui() { cercaZona(); },
  async onSoc() {
    try {
      const p = await posicio(10000);
      mapaDesc.setView([p.lat, p.lon], Math.max(13, mapaDesc.getZoom()));
      if (mapaDesc._jo) mapaDesc._jo.setLatLng([p.lat, p.lon]); else mapaDesc._jo = L.marker([p.lat, p.lon], { icon: icJo(), interactive: false }).addTo(mapaDesc);
      setTimeout(cercaZona, 300);
    } catch (e) { diu(T_('No es pot saber on ets: activa la ubicació.')); }
  },
});
