/* Xoriguer Senderisme — fitxa d'una ruta: mapa, xifres, perfil enllaçat amb el mapa, avisos (posta de sol, neu, llargada),
 * temps previst, punts d'interès, valoracions i accions (seguir, desar, baixar el mapa, compartir, exportar, publicar…). */
'use strict';

let mapaFitxa = null, capaFitxa = null, FITXA = null, cursorFitxa = null;

/** Carrega una ruta: { font: 'meva'|'osm'|'com', id } -> objecte ruta amb pts. */
async function carregaRuta(src) {
  if (src.font === 'meva') return DB.agafa('rutes', src.id);
  const desada = await DB.agafa('rutes', src.font + ':' + src.id).catch(() => null);
  if (desada) return desada;
  if (src.font === 'osm') {
    const d = await senderDetall(src.id);
    return { id: 'osm:' + src.id, font: 'osm', osm: src.id, nom: d.nom, ref: d.ref, desc: d.desc, grup: d.grup, simbol: d.simbol, web: d.web, operador: d.operador,
      from: d.from, to: d.to, act: 'senderisme', pts: d.pts, pois: [], altOk: !!d.altOk };
  }
  const j = await cau('com:' + src.id, 0, () => COM.ruta(src.id));   // sempre del servidor si n'hi ha; si no, la darrera
  return { id: 'com:' + src.id, font: 'com', idRemot: src.id, nom: j.nom, desc: j.desc, act: j.act, dific: j.dific, pts: j.pts,
    pois: (j.pois || []).map((p, i) => Object.assign({ id: 'p' + i }, p, { fotoUrl: p.foto ? COM.fotoUrl(p.foto) : null, foto: null })),
    autor: j.autor, aid: j.aid, creada: j.creada, est: j.est, vots: j.vots, fetes: j.fetes, dg: j.dg, dgv: j.dgv, altOk: true };
}

async function obreFitxa(src, senseHist) {
  mostra('v-fitxa', senseHist);
  $('#f-nom').textContent = T_('Carregant…');
  for (const id of ['f-origen', 'f-xifres', 'f-perfil', 'f-avisos', 'f-pois']) $('#' + id).innerHTML = '';
  for (const id of ['f-valora', 'f-notes', 'f-desc', 'f-temps', 'f-fonts', 'f-propers']) $('#' + id).hidden = true;
  if (!mapaFitxa) { mapaFitxa = nouMapa('mapa-fitxa', { zoomControl: true }); capaFitxa = L.layerGroup().addTo(mapaFitxa); }
  capaFitxa.clearLayers();
  setTimeout(() => mapaFitxa.invalidateSize(), 60);
  let r;
  try { r = await carregaRuta(src); } catch (e) { r = null; FITXA = null; $('#f-nom').textContent = src.font === 'com' ? errText(e) : T_('No s\'ha pogut carregar la ruta. Tens connexió?'); return; }
  if (!r) { $('#f-nom').textContent = T_('Aquesta ruta ja no existeix.'); return; }
  FITXA = { r, src, notes: [] };
  pintaFitxa();
  apuntaVista(r, src);
  autoBaixa(r, r.desada || r.font === 'meva' ? 'desada' : 'vista');
  // altitud dels senders d'OSM (no en porten): del model del terreny, una vegada
  if (!r.altOk && !r.pts.some((p) => p[2] != null)) {
    try {
      r.pts = await RUTA.omplAltitud(r.pts);
      r.altOk = true;
      if (r.font === 'osm') {
        const c = await DB.agafa('cau', 'wmt-r:' + r.osm);
        if (c) { c.v.pts = r.pts; c.v.altOk = true; const x = RUTA.xifres(r.pts); Object.assign(c.v, { pos: x.pos, neg: x.neg, min: x.min, dific: x.dific }); DB.posa('cau', c); DET.set(r.osm, c.v); }
        const it = DESC.items.find((i) => i.clau === 'osm:' + r.osm); if (it) { Object.assign(it, resumOsm(DET.get(r.osm) || r)); }
      }
      if (r.desada || r.font === 'meva') await DB.posa('rutes', r);
      if (FITXA && FITXA.r === r) pintaFitxa(true);
    } catch (e) { /* sense altitud */ }
  }
}

function pintaFitxa(nomesDades) {
  const r = FITXA.r, x = RUTA.xifres(r.pts, r.act, AJ.ritme);
  FITXA.x = x;
  $('#f-nom').textContent = r.nom || r.ref || T_('Sense nom');
  const orig = r.font === 'osm' ? [T_('Sender senyalitzat'), r.ref, r.simbol ? T_('senyal: {s}', { s: r.simbol }) : '', r.operador].filter(Boolean)
    : r.font === 'com' ? [T_('Comunitat'), r.autor ? T_('per {a}', { a: r.autor }) : '', r.creada ? dataCurta(r.creada) : ''].filter(Boolean)
      : [r.origen === 'gravada' ? T_('Gravada el {d}', { d: dataCurta(r.creada) }) : r.origen === 'planificada' ? T_('Planificada') : T_('Importada'), r.idRemot ? T_('publicada') : ''].filter(Boolean);
  $('#f-origen').textContent = RUTA.activitat(r.act).icona + ' ' + orig.join(' · ');
  // mapa
  capaFitxa.clearLayers();
  dibuixaRuta(capaFitxa, r.pts, { kms: true, d: x.d });
  for (const p of r.pois || []) capaFitxa.addLayer(L.marker([p.lat, p.lon], { icon: icPoi(p.tipus) }).bindPopup(() => popupPoi(p)));
  cursorFitxa = L.circleMarker(r.pts[0], { radius: 7, color: '#fff', weight: 2, fillColor: '#6FB7FF', fillOpacity: 1, interactive: false });
  if (!nomesDades) { const b = RUTA.caixa(r.pts); mapaFitxa.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding: [24, 24] }); }
  // xifres
  const dific = r.font === 'com' ? dificEf(r, x.dific) : r.dific || x.dific;
  const xf = (t, v, u) => `<div class="xifra"><small>${esc(t)}</small><b>${esc(v)}${u ? `<i>${esc(u)}</i>` : ''}</b></div>`;
  $('#f-xifres').innerHTML = [
    xf(T_('Distància'), fDist(x.m), uDist()),
    x.teAlt ? xf(T_('Desnivell +'), fAlt(x.pos), uAlt()) : '',
    x.teAlt ? xf(T_('Desnivell −'), fAlt(x.neg), uAlt()) : '',
    xf(T_('Durada estimada'), fDur(x.min)),
    x.teAlt ? xf(T_('Alt. màxima'), fAlt(x.amax), uAlt()) : '',
    x.teAlt ? xf(T_('Alt. mínima'), fAlt(x.amin), uAlt()) : '',
    xf(T_('Dificultat'), nomDific(dific), r.font === 'com' && r.dgv >= 2 ? T_('segons {n} persones', { n: r.dgv }) : ''),
    xf(T_('Tipus'), x.circular ? T_('Circular') : x.anada ? T_('Anada i tornada') : T_('Lineal')),
  ].join('');
  // perfil
  const pf = x.teAlt ? RUTA.perfil(r.pts, x.d, { fDist: (m) => fDist(m), fAlt: (a) => (MI() ? a * 3.28084 : a) }) : null;
  $('#f-perfil').hidden = !pf;
  if (pf) { $('#f-perfil').innerHTML = pf.svg + '<div class="p-info" hidden></div>'; enllacaPerfil($('#f-perfil'), pf, r.pts, x.d, mapaFitxa, () => cursorFitxa); }
  pintaAvisos(r, x);
  $('#f-b-desa').textContent = r.font === 'meva' ? T_('✎ Edita') : r.desada ? T_('★ Desada') : T_('☆ Desa');
  $('#f-b-baixa').textContent = r.baixada || AUTO_RUTES.has(r.id) ? T_('✓ Sense connexió') : T_('⤓ Sense connexió');
  if (nomesDades) return;
  // descripció
  const desc = [r.desc, r.from && r.to ? T_('De {a} a {b}.', { a: r.from, b: r.to }) : ''].filter(Boolean).join('\n\n');
  $('#f-desc').hidden = !desc && !r.web;
  $('#f-desc').innerHTML = `<h3 style="margin-top:0">${esc(T_('Descripció'))}</h3><p class="desc-text">${esc(desc)}</p>${r.web && /^https?:\/\//.test(r.web) ? `<p><a href="${esc(r.web)}" target="_blank" rel="noopener noreferrer">${esc(T_('Web del sender'))}</a></p>` : ''}`;
  // punts d'interès
  const pois = (r.pois || []);
  $('#f-pois').innerHTML = pois.length ? `<div class="targeta"><h3 style="margin-top:0">${esc(T_('Punts d\'interès'))} (${pois.length})</h3>${pois.map((p, i) => `<div class="poi-fila" data-poi="${i}">`
    + `${p.fotoUrl || p.foto ? `<img alt="" data-foto="${esc(p.foto || '')}" src="${p.fotoUrl ? esc(p.fotoUrl) : ''}">` : `<span class="poi-ic">${RUTA.tipusPoi(p.tipus).icona}</span>`}`
    + `<span class="espai"><b>${esc(p.nom || T_(RUTA.tipusPoi(p.tipus).nom))}</b><small>${esc(T_(RUTA.tipusPoi(p.tipus).nom))}${p.desc ? ' · ' + esc(p.desc) : ''}</small></span></div>`).join('')}</div>` : '';
  carregaFotosLocals($('#f-pois'));
  // valoració (comunitat)
  pintaValora();
  pintaNotes();
  temps(r);
  pintaFontsRuta();
}
async function carregaFotosLocals(el) {
  for (const img of $$('img[data-foto]', el)) {
    if (img.getAttribute('src') || !img.dataset.foto) continue;
    const f = await DB.agafa('fotos', img.dataset.foto).catch(() => null);
    if (f && f.blob) img.src = URL.createObjectURL(f.blob);
  }
}
function popupPoi(p) {
  const d = document.createElement('div');
  d.innerHTML = `<b>${RUTA.tipusPoi(p.tipus).icona} ${esc(p.nom || T_(RUTA.tipusPoi(p.tipus).nom))}</b>${p.desc ? `<br>${esc(p.desc)}` : ''}${p.fotoUrl ? `<img alt="" src="${esc(p.fotoUrl)}">` : p.foto ? `<img alt="" data-foto="${esc(p.foto)}">` : ''}`;
  carregaFotosLocals(d);
  return d;
}
document.addEventListener('click', (e) => {
  const f = e.target.closest('#f-pois [data-poi]'); if (!f || !FITXA) return;
  const p = FITXA.r.pois[+f.dataset.poi];
  mapaFitxa.setView([p.lat, p.lon], 16); window.scrollTo({ top: 0, behavior: 'smooth' });
});

/** Perfil ↔ mapa: en passar el dit pel perfil, el punt es mou pel mapa. */
function enllacaPerfil(el, pf, pts, d, mapa, cursor) {
  const svg = el.querySelector('svg'), info = el.querySelector('.p-info'), linia = svg.querySelector('.p-cursor');
  const mou = (ev) => {
    const r = svg.getBoundingClientRect(), xx = ((ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left) / r.width * pf.W;
    const m = Math.max(0, Math.min(pf.tot, (xx - pf.PE) / (pf.W - pf.PE - pf.PD) * pf.tot));
    const i = RUTA.idxDist(d, m), a = pf.alt[i];
    const j = RUTA.idxDist(d, Math.min(pf.tot, m + 100)), k = RUTA.idxDist(d, Math.max(0, m - 100));
    const pend = d[j] > d[k] && pf.alt[j] != null && pf.alt[k] != null ? (pf.alt[j] - pf.alt[k]) / (d[j] - d[k]) * 100 : 0;
    linia.setAttribute('x1', pf.X(m)); linia.setAttribute('x2', pf.X(m)); linia.setAttribute('visibility', 'visible');
    info.hidden = false; info.textContent = `${fDist(m)} ${uDist()} · ${a != null ? fAlt(a) + ' ' + uAlt() : ''} · ${num(pend)} %`;
    const c = cursor(); if (c) { c.setLatLng([pts[i][0], pts[i][1]]); if (!mapa.hasLayer(c)) c.addTo(mapa); }
  };
  const surt = () => { linia.setAttribute('visibility', 'hidden'); info.hidden = true; const c = cursor(); if (c) c.remove(); };
  svg.addEventListener('pointermove', mou); svg.addEventListener('pointerdown', mou); svg.addEventListener('touchmove', mou, { passive: true });
  svg.addEventListener('pointerleave', surt); svg.addEventListener('touchend', surt);
}

/** Avisos útils abans de sortir. */
function pintaAvisos(r, x) {
  const av = [], ara = Date.now(), p0 = r.pts[0];
  const s = RUTA.sol(ara, p0[0], p0[1]);
  if (s && AJ.fosc !== false && x.min < 14 * 60) {
    const fi = ara + x.min * 60000;
    if (ara < s.posta && fi > s.posta) av.push(['', T_('Si surts ara, arribaràs cap a les {h}, i el sol es pon a les {p}. Porta frontal o surt més d\'hora.', { h: fHora(fi), p: fHora(s.posta) })]);
    else if (ara > s.posta || ara < s.surt) av.push(['', T_('Avui el sol surt a les {a} i es pon a les {p}.', { a: fHora(s.surt), p: fHora(s.posta) })]);
  }
  const mes = new Date().getMonth();
  if (x.amax > 1800 && (mes >= 10 || mes <= 4)) av.push(['', T_('Arriba a {a} m: en aquesta època hi pot haver neu o gel. Informa\'t de l\'estat abans de sortir.', { a: num(x.amax) })]);
  if (x.min > 8 * 60) av.push(['vermell', T_('És una ruta molt llarga (més de 8 hores). Potser és millor fer-la en diverses etapes.')]);
  if (r.font === 'osm' && !x.circular && !x.anada && x.m > 3000) av.push(['', T_('És lineal: el final és lluny de l\'inici. Pensa com tornaràs.')]);
  $('#f-avisos').innerHTML = av.map(([c, t]) => `<div class="avis-targeta ${c}">${esc(t)}</div>`).join('');
  avisNota();
  if (FITXA && FITXA.fonts && FITXA.fonts.r === r) pintaFontsRuta();
}

/** Fonts d'aigua a menys de 150 m del camí, amb el quilòmetre on hi passes i l'estat que diu la gent. */
async function pintaFontsRuta() {
  const r = FITXA && FITXA.r, el = $('#f-fonts');
  if (!r || !FITXA.x || AJ.fonts === false) { el.hidden = true; return; }
  let ff;
  try { ff = FITXA.fonts && FITXA.fonts.r === r ? FITXA.fonts.ll : await fontsRuta(r.pts, FITXA.x.d); } catch (e) { ff = null; }
  if (!FITXA || FITXA.r !== r) return;
  if (!ff || (ff.incomplet && !ff.length)) { el.hidden = true; return; }   // sense dades: millor no dir res que dir «no n'hi ha»
  FITXA.fonts = { r, ll: ff };
  if (ff.length) await estatFonts(ff.map((f) => f.id));
  if (!FITXA || FITXA.r !== r) return;
  const bones = ff.filter((f) => f.potable !== false && (ESTAT_FONTS.get(f.id) || {}).estat !== 'seca');
  el.innerHTML = `<h3 style="margin-top:0">${esc(T_('💧 Aigua a la ruta'))}${ff.length ? ` (${ff.length})` : ''}</h3>`
    + (ff.length ? ff.map((f, i) => {
      const e = ESTAT_FONTS.get(f.id) || {};
      const det = [f.potable === true ? T_('potable') : f.potable === false ? T_('no potable') : '', textEstatFont(e), f.m > 40 ? T_('a {m} m del camí', { m: f.m }) : '', f.estacional ? T_('pot quedar seca') : ''].filter(Boolean).join(' · ');
      return `<div class="poi-fila" data-fes="fitxaFont" data-i="${i}"><span class="poi-ic ${classeFont(f, e)}">💧</span><span class="espai"><b>${esc(`${fDist(f.km)} ${uDist()}`)} · ${esc(f.nom || T_(MENA_FONT[f.mena]))}</b><small>${esc(det)}</small></span></div>`;
    }).join('') : `<p class="suau petit" style="margin:0">${esc(T_('No hi ha cap font coneguda a prop del camí. Porta tota l\'aigua que necessitis.'))}</p>`)
    + `<p class="suau petit" style="margin:8px 0 0">${esc(T_('Fonts d\'OpenStreetMap. Si hi passes, digues com estava: ajudes la gent que hi vagi després.'))}</p>`;
  el.hidden = false;
  // ruta llarga sense aigua segura: avís a dalt
  const vell = $('#f-avisos .avis-aigua'); if (vell) vell.remove();
  if (FITXA.x.m > 8000 && !bones.length && !ff.incomplet) {
    const d = document.createElement('div'); d.className = 'avis-targeta avis-aigua';
    d.textContent = T_('No hi ha cap font segura a la ruta: porta prou aigua (mig litre per hora, més si fa calor).');
    $('#f-avisos').append(d);
  }
}

/** Temps previst al punt d'inici (Open-Meteo), 4 dies. */
const ICONES_TEMPS = { 0: '☀️', 1: '🌤️', 2: '⛅', 3: '☁️', 45: '🌫️', 48: '🌫️', 51: '🌦️', 53: '🌦️', 55: '🌧️', 61: '🌧️', 63: '🌧️', 65: '🌧️', 66: '🌨️', 67: '🌨️', 71: '🌨️', 73: '❄️', 75: '❄️', 77: '❄️', 80: '🌦️', 81: '🌧️', 82: '⛈️', 85: '🌨️', 86: '❄️', 95: '⛈️', 96: '⛈️', 99: '⛈️' };
async function temps(r) {
  const p = r.pts[0], el = $('#f-temps');
  try {
    const j = await cau(`temps:${p[0].toFixed(2)},${p[1].toFixed(2)}`, 3 * 3600e3, () => fetchJson(`https://api.open-meteo.com/v1/forecast?latitude=${p[0].toFixed(3)}&longitude=${p[1].toFixed(3)}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max&timezone=auto&forecast_days=4`, {}, 10000));
    if (!FITXA || FITXA.r !== r) return;
    const d = j.daily;
    el.innerHTML = `<h3 style="margin-top:0">${esc(T_('Temps a l\'inici'))}</h3><div class="temps-dies">${d.time.map((t, i) => `<div><small>${esc(i === 0 ? T_('Avui') : new Date(t + 'T12:00').toLocaleDateString(LL, { weekday: 'short' }))}</small><b>${ICONES_TEMPS[d.weather_code[i]] || '·'}</b>`
      + `${Math.round(d.temperature_2m_max[i])}° / ${Math.round(d.temperature_2m_min[i])}°<small>💧 ${d.precipitation_probability_max[i] ?? '–'} % · 💨 ${Math.round(d.wind_speed_10m_max[i])}</small></div>`).join('')}</div>`
      + (d.wind_speed_10m_max[0] > 50 ? `<p class="avis-targeta vermell" style="margin-top:10px">${esc(T_('Avui hi haurà vent fort. A la carena pot ser perillós.'))}</p>` : '');
    el.hidden = false;
  } catch (e) { el.hidden = true; }
}

function pintaValora() {
  const r = FITXA.r, el = $('#f-valora');
  if (r.font !== 'com') { el.hidden = true; return; }
  const meu = llegeix('vots', {})[r.idRemot] || 0, feta = llegeix('fetes', {})[r.idRemot];
  el.hidden = false;
  el.innerHTML = `<div class="barra"><span class="espai"><small>${esc(T_('Valoració'))}</small><b>${r.vots ? `★ ${num(r.est, 1)} · ${esc(T_('{n} vots', { n: r.vots }))}` : esc(T_('Encara sense vots'))}</b>`
    + `<small>${esc(T_('{n} persones l\'han feta', { n: r.fetes || 0 }))}</small></span></div>`
    + `<div class="estrelles" role="group" aria-label="${esc(T_('La teva valoració'))}">${[1, 2, 3, 4, 5].map((n) => `<button data-fes="valora" data-n="${n}" class="${n <= meu ? 'on' : ''}" aria-label="${n}">★</button>`).join('')}</div>`
    + `<div class="botons"><button data-fes="lHeFeta" ${feta ? 'disabled' : ''}>${feta ? '✓ ' + esc(T_('L\'has feta')) : esc(T_('L\'he feta'))}</button><button class="discret" data-fes="denuncia">⚑ ${esc(T_('Denuncia'))}</button></div>`
    + (feta ? `<small>${esc(T_('Com l\'has trobada?'))}</small><div class="dific-gent">${[1, 2, 3, 4, 5].map((n) => `<button class="etiqueta d${n}${llegeix('dificVots', {})[r.idRemot] === n ? ' on' : ''}" data-fes="votaDific" data-n="${n}">${esc(nomDific(n))}</button>`).join('')}</div>` : '');
}

/** Estat del camí: notes curtes i amb data de qui l'ha fet fa poc (camí tallat, neu, font seca…). */
async function pintaNotes() {
  const r = FITXA.r, el = $('#f-notes');
  if (r.font !== 'com' || !r.idRemot) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = `<h3 style="margin-top:0">${esc(T_('Estat del camí'))}</h3><p class="suau petit carregant">${esc(T_('Carregant…'))}</p>`;
  let notes = [];
  try { notes = (await COM.notes(r.idRemot)).filter((n) => !estaAmagat(n.aid)); } catch (e) { notes = null; }
  if (!FITXA || FITXA.r !== r) return;
  FITXA.notes = notes || [];
  const IC = { be: '✅', compte: '⚠️', tallat: '⛔' }, meves = llegeix('mevesNotes', []);
  el.innerHTML = `<h3 style="margin-top:0">${esc(T_('Estat del camí'))}</h3>`
    + (notes == null ? `<p class="suau petit">${esc(T_('No es pot connectar amb el servidor de la comunitat. Torna-ho a provar més tard.'))}</p>`
      : notes.length ? notes.slice(0, 8).map((n) => `<div class="nota"><span class="ic">${IC[n.estat] || '•'}</span><span class="espai"><p class="desc-text">${esc(n.text || T_('El camí està bé.'))}</p>`
        + `<small>${esc([n.autor || T_('Anònim'), dataCurta(n.creada)].join(' · '))}</small></span><button class="icona" data-fes="notaMenu" data-id="${esc(n.id)}"${meves.includes(n.id) ? ' data-meva="1"' : ''} aria-label="${esc(T_('Opcions'))}">⋯</button></div>`).join('')
        : `<p class="suau petit">${esc(T_('Encara ningú no ha explicat com estava. Si l\'has feta fa poc, ajuda els altres.'))}</p>`)
    + `<div class="botons"><button data-fes="notaNova">＋ ${esc(T_('Explica com estava'))}</button></div>`;
  avisNota();
}
/** Avís a dalt si la darrera nota (de fa menys de 45 dies) diu que hi ha un problema. */
function avisNota() {
  const vell = $('#f-avisos .avis-nota'); if (vell) vell.remove();
  const n = FITXA && (FITXA.notes || [])[0];
  if (!n || n.estat === 'be' || Date.now() - n.creada > 45 * 864e5) return;
  const d = document.createElement('div');
  d.className = 'avis-targeta avis-nota' + (n.estat === 'tallat' ? ' vermell' : '');
  d.textContent = T_('Avís del {d}: {t}', { d: dataCurta(n.creada), t: n.text || '' });
  $('#f-avisos').prepend(d);
}

// ---------------- Accions ----------------
async function desaComMeva(r, extra = {}) {
  r.desada = true; r.desadaEl = r.desadaEl || Date.now();
  Object.assign(r, extra);
  await DB.posa('rutes', r);
  autoBaixa(r, 'desada');
}
/** Les 5 darreres rutes que has mirat (de Descobreix): surten a «Les meves» i el seu mapa es baixa sol. */
function apuntaVista(r, src) {
  if (r.font === 'meva' || r.desada || !src || src.font === 'meva') return;
  const x = FITXA.x || RUTA.xifres(r.pts, r.act, AJ.ritme);
  const v = (llegeix('vistes', []) || []).filter((y) => y.id !== r.id);
  v.unshift({ id: r.id, src: { font: src.font, id: src.id }, nom: r.nom || r.ref || '', act: r.act, m: x.m, pos: x.teAlt ? x.pos : null, min: x.min, dific: r.dific || x.dific,
    circ: x.circular, prev: RUTA.limita(r.pts, 60).map((p) => [+p[0].toFixed(5), +p[1].toFixed(5)]), t: Date.now() });
  guarda('vistes', v.slice(0, AUTO_VISTES));
}
Object.assign(ACCIONS, {
  fitxaFont(b) {
    const f = FITXA && FITXA.fonts && FITXA.fonts.ll[+b.dataset.i]; if (!f) return;
    $('#mapa-fitxa').scrollIntoView({ behavior: 'smooth', block: 'center' });
    mapaFitxa.setView([f.lat, f.lon], Math.max(mapaFitxa.getZoom(), 16));
    L.popup({ maxWidth: 260 }).setLatLng([f.lat, f.lon]).setContent(htmlFont(f)).openOn(mapaFitxa);
  },
  fitxaSegueix() {
    if (!FITXA) return;
    triaRutaPerSeguir(FITXA.r);
    mostra('v-grava');
  },
  async fitxaDesa() {
    if (!FITXA) return;
    const r = FITXA.r;
    if (r.font === 'meva') { obreDesa(r, 'edita'); return; }
    if (r.desada) {
      if (!(await confirma(T_('Vols treure aquesta ruta de les teves desades?'), T_('Treu-la'), T_('No')))) return;
      await DB.treu('rutes', r.id); r.desada = false; diu(T_('Treta de les desades'));
    } else { await desaComMeva(r); diu(T_('Desada a «Les meves»')); }
    pintaFitxa(true);
  },
  async fitxaBaixa() {
    if (!FITXA) return;
    const r = FITXA.r;
    if (r.baixada) { diu(T_('El mapa d\'aquesta ruta ja és al mòbil.')); return; }
    if (AUTO_RUTES.has(r.id)) {   // ja s'ha baixat sol: només cal desar la ruta
      await desaComMeva(r, { baixada: AUTO_RUTES.get(r.id) });
      diu(T_('El mapa d\'aquesta ruta ja és al mòbil. La ruta s\'ha desat a «Les meves».'), 3500);
      pintaFitxa(true); return;
    }
    const llista = tessellesRuta(r.pts, 8, 16);
    const mb = num(Math.max(1, mbTesselles(llista.length)), 0);
    if (!(await confirma(T_('Es baixarà el mapa al voltant de la ruta (uns {mb} MB) perquè la puguis seguir sense cobertura. La ruta es desarà a «Les meves».', { mb }), T_('Baixa'), T_('Ara no')))) return;
    const b = $('#f-b-baixa'); b.disabled = true;
    try {
      const res = await baixaTesselles(r.nom || T_('Ruta'), llista, { ruta: r.id }, (f, t) => { b.textContent = `⤓ ${Math.round(f / t * 100)} %`; });
      if (r.font === 'meva') { r.baixada = res.id; await DB.posa('rutes', r); } else await desaComMeva(r, { baixada: res.id });
      diu(res.errors ? T_('Fet. {n} trossos no s\'han pogut baixar.', { n: res.errors }) : T_('Mapa baixat: la pots seguir sense cobertura.'), 3500);
    } catch (e) { diu(e.message, 3500); }
    b.disabled = false;
    pintaFitxa(true);
  },
  async fitxaComparteix() {
    if (!FITXA) return;
    const r = FITXA.r;
    const enllac = r.font === 'osm' ? `https://xoriguer.dev/xoriguer-senderisme/#osm=${r.osm}` : r.idRemot ? `https://xoriguer.dev/xoriguer-senderisme/#r=${r.idRemot}` : null;
    if (enllac) { await comparteixText(`${r.nom} · ${fDist(FITXA.x.m)} ${uDist()}, ↗ ${fAlt(FITXA.x.pos)} ${uAlt()}\n${enllac}`, r.nom); return; }
    await comparteixFitxer(nomFitxer(r.nom) + '.gpx', RUTA.aGpx(r), 'application/gpx+xml', r.nom);
  },
  fitxaMenu() {
    if (!FITXA) return;
    const r = FITXA.r, op = [];
    op.push(['exportaGpx', '⤴ ' + T_('Exporta GPX')], ['exportaKml', '⤴ ' + T_('Exporta KML (Google Earth)')], ['inverteix', '⇄ ' + T_('Fes-la al revés')]);
    if (r.font === 'meva') {
      op.push(['publica', r.idRemot ? '☁ ' + T_('Actualitza la publicació') : '☁ ' + T_('Publica-la a la comunitat')]);
      if (r.idRemot) op.push(['retira', '⊘ ' + T_('Retira-la de la comunitat')]);
      op.push(['esborra', '🗑 ' + T_('Esborra-la')]);
    }
    if (r.font === 'com') op.push(['denuncia', '⚑ ' + T_('Denuncia-la')]);
    if (r.font === 'com' && r.aid) op.push(['amagaAutor', '🙈 ' + T_('No em mostris res de {a}', { a: r.autor || T_('aquest usuari') })]);
    llistaModal(r.nom, op.map(([f, t]) => `<button class="fila-boto${f === 'esborra' || f === 'denuncia' ? ' perill' : ''}" data-fes="${f}">${esc(t)}</button>`).join(''));
  },
  exportaGpx() { tancaModal(); comparteixFitxer(nomFitxer(FITXA.r.nom) + '.gpx', RUTA.aGpx(FITXA.r), 'application/gpx+xml', FITXA.r.nom); },
  exportaKml() { tancaModal(); comparteixFitxer(nomFitxer(FITXA.r.nom) + '.kml', RUTA.aKml(FITXA.r), 'application/vnd.google-earth.kml+xml', FITXA.r.nom); },
  inverteix() {
    tancaModal();
    const r = FITXA.r;
    FITXA.r = Object.assign({}, r, { pts: r.pts.slice().reverse(), nom: r.nom + ' ' + T_('(al revés)'), invertida: !r.invertida });
    if (r.font === 'meva' || r.desada) FITXA.r = Object.assign(FITXA.r, { id: 'r' + Date.now(), font: 'meva', origen: 'planificada', desada: false, idRemot: null, creada: Date.now() });
    pintaFitxa();
    diu(T_('Ara la veus al revés. Si la vols seguir així, prem «Segueix-la».'), 3500);
  },
  async publica() {
    tancaModal();
    const r = FITXA.r;
    if (!(await confirma(T_('Es publicarà el recorregut, el nom, la descripció i els punts d\'interès amb les fotos, perquè altres la puguin trobar i seguir. Continuo?')
      + (r.origen === 'gravada' ? ' ' + T_('Per protegir on vius, no es publiquen els primers ni els darrers 200 m.') : ''), T_('Publica'), T_('No')))) return;
    if (!(await comprovaRepetida(r))) return;
    diu(T_('Publicant…'), 8000);
    try { r.idRemot = await COM.publica(r); await DB.posa('rutes', r); diu(T_('Publicada. Gràcies per compartir-la!'), 3500); pintaFitxa(true); }
    catch (e) { diu(errText(e), 4500); }
  },
  async retira() {
    tancaModal();
    const r = FITXA.r;
    if (!(await confirma(T_('La ruta deixarà de sortir a la comunitat (al teu mòbil es queda). Continuo?'), T_('Retira-la'), T_('No')))) return;
    try { await COM.esborra(r.idRemot); r.idRemot = null; await DB.posa('rutes', r); diu(T_('Retirada de la comunitat')); pintaFitxa(true); }
    catch (e) { diu(errText(e), 4500); }
  },
  async esborra() {
    tancaModal();
    const r = FITXA.r;
    if (!(await confirma(r.idRemot ? T_('S\'esborrarà del mòbil i també de la comunitat. No es pot desfer. Continuo?') : T_('S\'esborrarà la ruta del mòbil. No es pot desfer. Continuo?'), T_('Esborra'), T_('No')))) return;
    if (r.idRemot) { try { await COM.esborra(r.idRemot); } catch (e) { if (e.status !== 404) { diu(errText(e), 4500); return; } } }
    for (const p of r.pois || []) if (p.foto) await DB.treu('fotos', p.foto).catch(() => {});
    if (r.baixada) await esborraZona(r.baixada).catch(() => {});
    await DB.treu('rutes', r.id);
    diu(T_('Ruta esborrada'));
    mostra('v-meves');
  },
  async valora(b) {
    const r = FITXA.r, n = +b.dataset.n;
    try {
      const j = await COM.vota(r.idRemot, n);
      const v = llegeix('vots', {}); v[r.idRemot] = n; guarda('vots', v);
      if (j && j.est != null) { r.est = j.est; r.vots = j.vots; }
      pintaValora(); diu(T_('Gràcies per valorar-la!'));
    } catch (e) { diu(errText(e), 4000); }
  },
  async lHeFeta() {
    const r = FITXA.r;
    try {
      const j = await COM.feta(r.idRemot);
      const f = llegeix('fetes', {}); f[r.idRemot] = Date.now(); guarda('fetes', f);
      if (j && j.fetes != null) r.fetes = j.fetes;
      pintaValora();
    } catch (e) { diu(errText(e), 4000); }
  },
  async votaDific(b) {
    const r = FITXA.r, n = +b.dataset.n;
    try {
      const j = await COM.dificultat(r.idRemot, n);
      const v = llegeix('dificVots', {}); v[r.idRemot] = n; guarda('dificVots', v);
      Object.assign(r, { dg: j.dg, dgv: j.dgv });
      pintaFitxa(true); pintaValora(); diu(T_('Gràcies! Així la dificultat serà més fiable.'));
    } catch (e) { diu(e && e.message === 'no-feta' ? T_('Primer marca «L\'he feta».') : errText(e), 4000); }
  },
  async amagaAutor() {
    tancaModal();
    const r = FITXA.r;
    if (!(await confirma(T_('No veuràs més rutes ni notes de {a} en aquest mòbil. Ho pots desfer a Ajustos.', { a: r.autor || T_('aquest usuari') }), T_('Amaga'), T_('No')))) return;
    amagaUsuari(r.aid, r.autor);
    DESC.items = DESC.items.filter((i) => i.aid !== r.aid);
    diu(T_('Fet. Ja no el veuràs.'));
    history.back();
  },
  notaNova() {
    if (!FITXA) return;
    FITXA.notaEstat = 'be';
    llistaModal(T_('Com estava el camí?'), `<div class="estats-nota">${[['be', '✅', 'Bé'], ['compte', '⚠️', 'Compte'], ['tallat', '⛔', 'Tallat']].map(([e, ic, t]) => `<button data-fes="notaEstat" data-e="${e}" class="${e === 'be' ? 'on' : ''}">${ic}<br>${esc(T_(t))}</button>`).join('')}</div>`
      + `<label>${esc(T_('Explica-ho en poques paraules'))}<textarea id="nota-text" maxlength="500" rows="3" placeholder="${esc(T_('Per exemple: hi ha neu a partir dels 2.200 m, la font està seca, un arbre talla el camí…'))}"></textarea></label>`
      + `<div class="botons"><button class="primari" data-fes="notaEnvia">${esc(T_('Envia'))}</button></div>`);
  },
  notaEstat(b) { FITXA.notaEstat = b.dataset.e; $$('.estats-nota button').forEach((x) => x.classList.toggle('on', x === b)); },
  async notaEnvia() {
    const r = FITXA.r, text = ($('#nota-text').value || '').trim().slice(0, 500), estat = FITXA.notaEstat || 'be';
    if (!text && estat !== 'be') { diu(T_('Explica què passa, perquè els altres ho sàpiguen.')); return; }
    try {
      const j = await COM.nota(r.idRemot, estat, text);
      const m = llegeix('mevesNotes', []); m.push(j.nota.id); guarda('mevesNotes', m.slice(-300));
      tancaModal(); diu(T_('Gràcies! Ara els altres sabran com està.')); pintaNotes();
    } catch (e) { diu(errText(e), 4000); }
  },
  notaMenu(b) {
    const n = (FITXA.notes || []).find((x) => x.id === b.dataset.id);
    if (!n) return;
    FITXA.notaSel = n;
    llistaModal(T_('Nota'), (b.dataset.meva ? [['notaEsborra', '🗑 ' + T_('Esborra-la')]] : [['notaDenuncia', '⚑ ' + T_('Denuncia-la')], ['notaAmaga', '🙈 ' + T_('No em mostris res de {a}', { a: n.autor || T_('aquest usuari') })]])
      .map(([f, t]) => `<button class="fila-boto perill" data-fes="${f}">${esc(t)}</button>`).join(''));
  },
  async notaEsborra() { tancaModal(); try { await COM.notaEsborra(FITXA.notaSel.id); diu(T_('Nota esborrada')); pintaNotes(); } catch (e) { diu(errText(e), 4000); } },
  async notaDenuncia() { tancaModal(); try { await COM.notaDenuncia(FITXA.notaSel.id); diu(T_('Gràcies. La revisarem.'), 3000); } catch (e) { diu(errText(e), 4000); } },
  async notaAmaga() {
    tancaModal();
    const n = FITXA.notaSel;
    if (!(await confirma(T_('No veuràs més rutes ni notes de {a} en aquest mòbil. Ho pots desfer a Ajustos.', { a: n.autor || T_('aquest usuari') }), T_('Amaga'), T_('No')))) return;
    amagaUsuari(n.aid, n.autor); pintaNotes();
  },
  async denuncia() {
    if (MODAL) tancaModal();
    const r = FITXA.r;
    const motiu = prompt(T_('Per què la denuncies? (per exemple: passa per una propietat privada, és perillosa, té fotos o textos ofensius, és publicitat)'));
    if (motiu == null) return;
    try { await COM.denuncia(r.idRemot, motiu.slice(0, 300)); diu(T_('Gràcies. La revisarem.'), 3000); }
    catch (e) { diu(errText(e), 4000); }
  },
});
