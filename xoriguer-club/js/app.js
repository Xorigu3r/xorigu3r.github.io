// XORIGUER CLUB · interfície
// Les dades són en aquest aparell, xifrades (js/caixa.js). Amb el club sincronitzat (js/sinc.js), també al servidor del club, xifrades.
// Fora d'això només surten cap a Internet: la previsió del temps
// (Open-Meteo, amb les coordenades del punt de trobada), les tessel·les del mapa (OpenStreetMap) i la consulta de versió nova.
'use strict';
(function () {
const VERSIO = '1.4.2';
const XC = window.XClub;
const $ = s => document.querySelector(s);
const L = window.XIDIOMA.L;
const CLAU = 'xoriguer-club';
const WEB = 'https://xoriguer.dev/xoriguer-club/';
const nf = (v, d) => new Intl.NumberFormat(L, { maximumFractionDigits: d ?? 0, minimumFractionDigits: d ?? 0 }).format(v);
const nouId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const avuiISO = () => XC.diaISO(new Date());
document.querySelectorAll('.versio').forEach(e => { e.textContent = 'Xoriguer Club ' + VERSIO + ' · beta'; });

// ================================================================== dades
let D;
function grupsPerDefecte() {
  return [
    { id: 'a', nom: T('Grup A'), mitjana: 30, color: '#E5484D', desc: T('Ritme alegre, relleus'), reagrupa: true, noDeixar: true },
    { id: 'b', nom: T('Grup B'), mitjana: 27, color: '#FFA82E', desc: T('Ritme mitjà'), reagrupa: true, noDeixar: true },
    { id: 'c', nom: T('Grup C'), mitjana: 23, color: '#4CC38A', desc: T('Ritme tranquil, ningú es queda enrere'), reagrupa: true, noDeixar: true },
  ];
}
const NORMES = () => [
  T('Casc sempre cordat. Sense casc no es surt.'),
  T('Llums davant i darrere, també de dia.'),
  T('Com a molt dos de costat; en fila d\'un quan hi hagi trànsit, revolts o carretera estreta.'),
  T('Avisa amb la mà i la veu: forats, frenades, girs i vehicles.'),
  T('Reagrupaments a dalt dels ports i després de cada punxada.'),
  T('Ningú torna sol: l\'escombra es queda amb qui despenja.'),
  T('El cap de grup marca el ritme i el camí; l\'escombra va l\'últim i no avança ningú.'),
  T('Respecta el codi de circulació: semàfors, stops i prioritats.'),
  T('Porta recanvi, bomba o CO₂, menjar, aigua i el mòbil carregat.'),
];
const REVISIO = () => [
  T('Pneumàtics: pressió i sense talls'), T('Frens: frenen bé i les pastilles no estan gastades'), T('Cadena neta i greixada'),
  T('Rodes ben tancades (blocatges o eixos)'), T('Llums carregats'), T('Casc, guants i ulleres'), T('Càmera de recanvi, desmuntables i bomba'),
  T('Aigua i menjar'), T('Mòbil carregat i llicència a sobre'), T('Contacte d\'emergència al mòbil'),
];
function buit() {
  return { v: 1, club: { nom: '', sigles: '', poble: '', lat: null, lon: null, trobada: '', hora: '08:00', web: '', correu: '', telefon: '', logo: '' },
    grups: grupsPerDefecte(), socis: [], rutes: [], sortides: [], avisos: [], comandes: [], normes: NORMES(), repte: 3000,
    enquestes: [], comptes: [], accidents: [], firmes: [], resp: {} };
}
// les dades es guarden xifrades (js/caixa.js); es carreguen a arrenca()
function desa() {
  if (MODE_SOCI) return true;
  if (S) programaSinc(1500);
  XCaixa.desa('', D).catch(() => avis(T('No s\'ha pogut desar: l\'aparell no té espai. Esborra alguna ruta.')));
  return true;
}
D = buit();
// la temporada: comença el mes que tria el club (D.club.mesTemporada; per defecte gener). La clau és l'any en què comença.
const mesTmp = (Dd = D) => (Dd && Dd.club && Dd.club.mesTemporada) || 1;
const temporada = (dia, Dd = D) => XC.temporadaDe(dia || new Date(), mesTmp(Dd));
const nomTmp = (t, Dd = D) => XC.nomTemporada(t || temporada(null, Dd), mesTmp(Dd));
const config = (k, def) => { const v = D.club && D.club[k]; return v === undefined || v === null || v === '' ? def : v; };
const gracia = () => +config('graciaQuotes', 60);
const limitConvidat = () => Math.max(1, +config('limitConvidat', 3));
// la modalitat d'un grup de la sortida: la de la seva ruta (carretera si no en té)
const modalitat = g => ((g && ruta(g.ruta)) || {}).tipus || 'carretera';
const tempsGrup = (g, G) => XC.tempsPrevist(g.km, g.desn, (G || {}).mitjana, modalitat(g));
const soci = id => D.socis.find(s => s.id === id);
const grup = id => D.grups.find(g => g.id === id);
const ruta = id => D.rutes.find(r => r.id === id);
const nomSoci = id => (soci(id) || {}).nom || '';
// qui s'hi ha apuntat: el que ha posat el club i el que han respost els socis des del seu enllaç (D.resp 'rs:<soci>:<sortida>').
// Les respostes dels socis només compten amb un grup que existeix (XC.apuntats: sense prototip, «__proto__» no fa res).
const grupsValids = (s, Dd = D) => [...(s.grups || []).map(g => g && g.id), ...(Dd.grups || []).map(g => g && g.id)].filter(x => typeof x === 'string');
const apuntatsDe = (s, Dd = D) => XC.apuntats(s, Dd.resp, grupsValids(s, Dd));

// ================================================================== utilitats d'interfície
function el(tag, attrs, ...fills) {
  const e = document.createElement(tag);
  for (const k in attrs || {}) {
    const v = attrs[k];
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className = v; else if (k.startsWith('on')) e[k] = v;
    else if (k === 'style') e.style.cssText = v; else if (k === 'html') e.innerHTML = v; else e.setAttribute(k, v === true ? '' : v);
  }
  for (const f of fills.flat()) if (f !== null && f !== undefined && f !== false) e.append(f);
  return e;
}
function ic(nom, cls) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('class', 'ic' + (cls ? ' ' + cls : ''));
  const u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  u.setAttribute('href', '#i-' + nom); s.append(u);
  return s;
}
function boto(text, icona, fer, cls) {
  return el('button', { class: 'b ' + (cls || ''), onclick: fer, type: 'button' }, icona ? ic(icona) : null, text ? el('span', {}, text) : null);
}
function fills(n, ...f) { n.replaceChildren(...f.flat().filter(x => x !== null && x !== undefined && x !== false)); }
function avis(t) { const a = $('#avis'); a.textContent = t; a.hidden = false; clearTimeout(avis.t); avis.t = setTimeout(() => { a.hidden = true; }, 3000); }
function dialeg(titol, cos, botons, opc) {
  opc = opc || {};
  return new Promise(ok => {
    const fons = el('div', { class: 'dialeg-fons' });
    const tanca = v => { fons.remove(); document.removeEventListener('keydown', tecla); ok(v); };
    const tecla = e => { if (e.key === 'Escape' && [...document.querySelectorAll('.dialeg-fons')].pop() === fons) { e.stopImmediatePropagation(); tanca(null); } };
    document.addEventListener('keydown', tecla);
    fons.tanca = tanca;
    fons.onmousedown = e => { if (e.target === fons) tanca(null); };
    const peu = botons === null ? null : el('div', { class: 'botons fi' }, (botons || [[T('D\'acord'), true]]).map(([t, v, cls]) =>
      boto(t, null, () => { const r = typeof v === 'function' ? v() : v; if (r !== undefined) tanca(r); }, cls || (v ? '' : 'sec'))));
    const d = el('div', { class: 'dialeg' + (opc.ample ? ' ample' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': titol },
      el('div', { class: 'dialeg-cap' }, el('h3', {}, titol), el('button', { class: 'boto-ic', type: 'button', onclick: () => tanca(null), 'aria-label': T('Tanca') }, ic('tanca'))),
      cos, peu);
    fons.append(d);
    document.body.append(fons);
    if (opc.obert) opc.obert(fons);
    const f = d.querySelector('input:not([type=checkbox]):not([type=file]),textarea'); if (f && !opc.senseFocus) setTimeout(() => f.focus(), 60);
  });
}
const confirma = (titol, text, si, perill) => dialeg(titol, el('p', { class: 'ajuda' }, text), [[T('Cancel·la'), false], [si, true, perill ? 'perill' : '']]);
function baixa(text, nom, tipus) {
  const url = URL.createObjectURL(new Blob([text], { type: tipus }));
  const a = document.createElement('a'); a.href = url; a.download = nom; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
function comparteixText(titol, text) {
  if (navigator.share) { navigator.share({ title: titol, text }).catch(() => {}); return; }
  dialeg(titol, el('div', {}, el('p', { class: 'ajuda' }, T('Copia aquest text i enganxa\'l al grup del club.')),
    el('textarea', { rows: 10, readonly: true }, text)), [[T('Tanca'), false], [T('Copia'), () => { copia(text); return true; }]]);
}
function copia(t) { if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => avis(T('Copiat.')), () => avis(T('No s\'ha pogut copiar.'))); }
const camp = (etiq, ctrl, ajuda) => el('div', { class: 'camp' }, el('label', {}, etiq), ctrl, ajuda ? el('small', {}, ajuda) : null);
const entrada = (valor, attrs) => el('input', { value: valor ?? '', autocomplete: 'off', ...(attrs || {}) });
function selector(opcions, valor) {
  return el('select', {}, opcions.map(([v, t]) => el('option', { value: v, selected: String(v) === String(valor ?? '') }, t)));
}
const inicials = n => String(n || '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
function avatar(s) {
  const a = el('div', { class: 'inicial' }, s && s.foto ? '' : inicials(s && s.nom));
  if (s && s.foto) a.style.backgroundImage = 'url("' + s.foto + '")';
  return a;
}
const xip = (t, cls, icona) => el('span', { class: 'xip ' + (cls || '') }, icona ? ic(icona) : null, t);
const colorBo = c => (/^#[0-9a-f]{6}$/i.test(c) ? c : '#8E99AA');
const puntGrup = g => el('span', { class: 'punt-grup', style: 'background:' + colorBo(g && g.color) });
// imatge petita (logo o foto de soci) a partir d'un fitxer: JPEG de M px, retallada quadrada
function llegeixImatge(f, M) {
  return new Promise((ok, ko) => {
    const url = URL.createObjectURL(f), img = new Image();
    img.onload = () => {
      const w = img.naturalWidth, h = img.naturalHeight, c = Math.min(w, h);
      const cv = document.createElement('canvas'); cv.width = cv.height = M;
      const g = cv.getContext('2d'); g.fillStyle = '#27354A'; g.fillRect(0, 0, M, M);
      g.drawImage(img, (w - c) / 2, (h - c) * 0.35, c, c, 0, 0, M, M);
      URL.revokeObjectURL(url); ok(cv.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); ko(new Error('img')); };
    img.src = url;
  });
}

// dates
const fmt = (dia, o) => new Intl.DateTimeFormat(L, o).format(XC.dataDe(dia));
const diaLlarg = dia => fmt(dia, { weekday: 'long', day: 'numeric', month: 'long' });
const diaCurt = dia => fmt(dia, { weekday: 'short', day: 'numeric', month: 'short' });
function quanFalta(dia, hora) {
  const d = XC.diesFins(dia);
  if (d === 0) {
    const h = (XC.dataDe(dia, hora) - Date.now()) / 36e5;
    return h > 0 ? { n: h < 1 ? '<1' : nf(Math.floor(h)), u: T('hores'), t: T('Avui') } : { n: '0', u: T('hores'), t: T('Avui') };
  }
  return { n: nf(d), u: d === 1 ? T('dia') : T('dies'), t: d === 1 ? T('Demà') : '' };
}
const hores = h => { if (h === null || h === undefined) return '–'; const m = Math.round(h * 60); return Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0'); };
const TIPUS_SORTIDA = () => [['sortida', T('Sortida del club')], ['marxa', T('Marxa cicloturista')], ['cursa', T('Cursa')], ['escola', T('Escola / iniciació')], ['social', T('Trobada social')]];
const nomTipus = t => (TIPUS_SORTIDA().find(x => x[0] === t) || [, T('Sortida del club')])[1];
const TIPUS_RUTA = () => [['carretera', T('Carretera')], ['gravel', T('Gravel')], ['btt', T('BTT')]];
const nomTipusRuta = t => (TIPUS_RUTA().find(x => x[0] === t) || [, T('Carretera')])[1];
const TIPUS_SOCI = () => [['ciclista', T('Ciclista')], ['collaborador', T('Col·laborador')], ['juvenil', T('Juvenil')], ['familiar', T('Familiar')]];
const nomTipusSoci = t => (TIPUS_SOCI().find(x => x[0] === t) || [, T('Ciclista')])[1];
const TIPUS_LLIC = () => [['fcc', T('FCC activitat física / cicloturisme')], ['fcc-comp', T('FCC competició')], ['rfec', 'RFEC'], ['altra', T('Una altra federació')],
  ['altreclub', T('Tramitada per un altre club')], ['targeta', T('Targeta Bici')], ['cap', T('Cap')]];
const nomTipusLlic = t => (TIPUS_LLIC().find(x => x[0] === t) || [, ''])[1];
const METODES = () => [['efectiu', T('Efectiu')], ['transferencia', T('Transferència')], ['bizum', 'Bizum'], ['domiciliacio', T('Domiciliació')], ['targeta', T('Targeta')], ['altre', T('Altres')]];
const COBERTURES = () => [['llicencia', T('Té llicència (federat)')], ['dia', T('Llicència de dia')], ['sense', T('Sense cobertura')]];
const nomCobertura = c => (COBERTURES().find(x => x[0] === c) || [, T('Sense cobertura')])[1];
const AVIS_TARGETA = () => T('La Targeta Bici no cobreix l\'assistència sanitària ni les marxes.');

// ================================================================== navegació
let vista = 'inici';
const VISTES = { inici: pintaInici, sortides: pintaSortides, rutes: pintaRutes, socis: pintaSocis, ranquing: pintaRanquing, equipacio: pintaEquipacio,
  seguretat: pintaSeguretat, club: pintaClub, ajustos: pintaAjustos, mes: pintaMes, compartit: () => {},
  enquestes: pintaEnquestes, comptes: pintaComptes, soci: () => pintaSoci(),
  marxa: () => GX && GX.pintaMarxa(), assemblea: () => GX && GX.pintaAssemblea() };
function mostra(v) {
  if (!VISTES[v]) v = 'inici';
  if (MODE_SOCI) v = 'soci';
  vista = v;
  document.querySelectorAll('.vista').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
  const mesV = ['ranquing', 'equipacio', 'seguretat', 'club', 'ajustos', 'mes', 'enquestes', 'comptes', 'marxa', 'assemblea'].includes(v);
  document.querySelectorAll('#menu .opcio').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  document.querySelectorAll('#barra button').forEach(b => b.classList.toggle('on', b.dataset.v === v || (b.dataset.v === 'mes' && mesV)));
  VISTES[v]();
  window.scrollTo({ top: 0 });
}
document.querySelectorAll('#menu .opcio, #barra button').forEach(b => { b.onclick = () => mostra(b.dataset.v); });
$('#mobil-ajustos').onclick = () => mostra('ajustos');
$('#menu-club').onclick = () => mostra('club');
function pintaMenuClub() {
  const c = D.club, e = el('div', { class: 'escut' }, c.logo ? '' : (c.sigles || inicials(c.nom) || 'C').slice(0, 3));
  if (c.logo) e.style.backgroundImage = 'url("' + c.logo + '")';
  fills($('#menu-club'), e, el('div', { style: 'min-width:0' }, el('b', {}, c.nom || T('El meu club')), el('small', {}, c.poble || T('Configura el club'))));
}
const titolVista = (t, sub, ...accions) => el('div', { class: 'titol-vista' }, el('h1', {}, t, sub ? el('span', { class: 'sub' }, sub) : null), ...accions);
function refresca() { pintaMenuClub(); VISTES[vista](); }

// ================================================================== temps (Open-Meteo)
const TEMPS = new Map();
function coordsSortida(s) {
  if (s && isFinite(s.lat) && isFinite(s.lon) && s.lat !== null) return [s.lat, s.lon];
  if (isFinite(D.club.lat) && D.club.lat !== null) return [D.club.lat, D.club.lon];
  return null;
}
async function previsio(lat, lon) {
  const k = lat.toFixed(2) + ',' + lon.toFixed(2), ara = Date.now(), c = TEMPS.get(k);
  if (c && ara - c.t < 3600e3) return c.h;
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat.toFixed(3) + '&longitude=' + lon.toFixed(3)
    + '&hourly=temperature_2m,precipitation_probability,wind_speed_10m,wind_gusts_10m,wind_direction_10m,weather_code&timezone=auto&forecast_days=16';
  const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 9000);
  try {
    const r = await fetch(url, { signal: ac.signal });
    if (!r.ok) throw new Error('temps');
    const h = (await r.json()).hourly;
    TEMPS.set(k, { t: ara, h });
    return h;
  } finally { clearTimeout(tm); }
}
// omple `cap` amb el temps previst per a una sortida (si és d'aquí a 15 dies com a molt)
async function pintaTemps(cap, s) {
  const xy = coordsSortida(s), d = XC.diesFins(s.dia);
  if (!xy || d < 0 || d > 15) {
    if (!xy && d >= 0 && d <= 15) fills(cap, el('p', { class: 'ajuda petit', style: 'margin:10px 0 0' }, T('Posa la població del club a «El club» per veure el temps previst.')));
    return;
  }
  fills(cap, el('p', { class: 'ajuda petit', style: 'margin:10px 0 0' }, T('Mirant el temps...')));
  try {
    const t = XC.tempsALHora(await previsio(xy[0], xy[1]), s.dia, s.hora);
    if (!t) { fills(cap); return; }
    const [icona, text] = XC.cel(t.codi);
    const fletxa = ic('fletxa', 'fletxa-vent'); fletxa.style.transform = 'rotate(' + ((t.dir + 180) % 360) + 'deg)';
    fills(cap, el('div', { class: 'temps' },
      el('div', { class: 'cel' }, ic(icona), el('span', {}, T(text))),
      el('div', { class: 'dada' }, el('small', {}, T('Temperatura')), el('b', {}, t.temp + '° / ' + t.tempMax + '°')),
      el('div', { class: 'dada' }, el('small', {}, T('Pluja')), el('b', {}, t.pluja + '%')),
      el('div', { class: 'dada' }, el('small', {}, T('Vent')), el('b', {}, fletxa, ' ', T(XC.puntCardinal(t.dir)) + ' ' + t.vent + ' km/h')),
      el('div', { class: 'dada' }, el('small', {}, T('Ratxes')), el('b', {}, t.ratxa + ' km/h'))),
    XC.avisosTemps(t).map(a => el('p', { class: 'avis-temps' }, ic('alerta'), T(a))));
  } catch (e) { fills(cap, el('p', { class: 'ajuda petit', style: 'margin:10px 0 0' }, T('No s\'ha pogut consultar el temps (cal connexió).'))); }
}

// ================================================================== dibuix: perfil i mapa
function prepara(cv) {
  const r = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
  const x = cv.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0);
  return { x, w, h };
}
function perfil(punts, mini) {
  const cv = el('canvas', { class: 'perfil' + (mini ? ' mini' : '') });
  const dibuixa = () => {
    if (!cv.isConnected || !cv.clientWidth) return;
    const { x, w, h } = prepara(cv);
    const dist = [0]; for (let i = 1; i < punts.length; i++) dist.push(dist[i - 1] + XC.distancia(punts[i - 1], punts[i]));
    const els = punts.map(p => p[2]).filter(e => e !== null && e !== undefined);
    x.clearRect(0, 0, w, h);
    if (els.length < 2) { if (!mini) { x.fillStyle = '#8E99AA'; x.font = '13px system-ui'; x.fillText(T('Aquesta ruta no té alçades.'), 12, 24); } return; }
    let mn = Math.min(...els), mx = Math.max(...els); if (mx - mn < 50) mx = mn + 50;
    const ml = mini ? 0 : 34, mb = mini ? 2 : 18, mt = mini ? 2 : 12, W = w - ml - (mini ? 0 : 8), H = h - mb - mt, tot = dist[dist.length - 1] || 1;
    const X = d => ml + d / tot * W, Y = e => mt + H - (e - mn) / (mx - mn) * H;
    if (!mini) {
      x.strokeStyle = 'rgba(185,178,165,.12)'; x.fillStyle = '#8E99AA'; x.font = '11px system-ui'; x.lineWidth = 1;
      for (let k = 0; k <= 2; k++) { const e = mn + (mx - mn) * k / 2, y = Y(e); x.beginPath(); x.moveTo(ml, y); x.lineTo(w - 8, y); x.stroke(); x.fillText(Math.round(e) + '', 2, y + 4); }
      const pas = [5, 10, 20, 25, 50][[5, 10, 20, 25, 50].findIndex(p => tot / 1000 / p <= 8)] || 100;
      for (let k = pas; k < tot / 1000; k += pas) x.fillText(k + '', X(k * 1000) - 6, h - 4);
    }
    const g = x.createLinearGradient(0, mt, 0, mt + H); g.addColorStop(0, 'rgba(255,168,46,.55)'); g.addColorStop(1, 'rgba(242,101,15,.04)');
    x.beginPath(); let primer = true;
    punts.forEach((p, i) => { if (p[2] === null || p[2] === undefined) return; if (primer) { x.moveTo(X(dist[i]), Y(p[2])); primer = false; } else x.lineTo(X(dist[i]), Y(p[2])); });
    x.strokeStyle = '#FFA82E'; x.lineWidth = mini ? 1.5 : 2; x.lineJoin = 'round'; x.stroke();
    x.lineTo(X(tot), mt + H); x.lineTo(X(0), mt + H); x.closePath(); x.fillStyle = g; x.fill();
  };
  requestAnimationFrame(dibuixa);
  new ResizeObserver(() => dibuixa()).observe(cv);
  return cv;
}
// mapa amb tessel·les d'OpenStreetMap: arrossega per moure, roda o botons per apropar
const TESSELLES = new Map();
const merc = (la, lo) => { const s = Math.sin(la * Math.PI / 180); return [(lo + 180) / 360, 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)]; };
function mapa(punts) {
  const cv = el('canvas', { class: 'mapa', 'aria-label': T('Mapa de la ruta') });
  const M = punts.map(p => merc(p[0], p[1]));
  const x0 = Math.min(...M.map(m => m[0])), x1 = Math.max(...M.map(m => m[0])), y0 = Math.min(...M.map(m => m[1])), y1 = Math.max(...M.map(m => m[1]));
  let V = null, pend = 0;
  const torna = () => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; dibuixa(); }); };
  const encabeix = (w, h) => ({ cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, z: Math.max(3, Math.min(16, Math.log2(Math.min((w - 50) / (Math.max(x1 - x0, 1e-7) * 256), (h - 50) / (Math.max(y1 - y0, 1e-7) * 256))))) });
  function tessella(z, tx, ty) {
    const n = 2 ** z, xx = ((tx % n) + n) % n, k = z + '/' + xx + '/' + ty;
    let t = TESSELLES.get(k);
    if (!t) {
      t = new Image(); t.decoding = 'async'; t.referrerPolicy = 'strict-origin-when-cross-origin';
      t.onload = torna; t.onerror = () => { t.dolenta = true; };
      t.src = 'https://tile.openstreetmap.org/' + k + '.png';
      TESSELLES.set(k, t); if (TESSELLES.size > 500) TESSELLES.delete(TESSELLES.keys().next().value);
    }
    return t.complete && !t.dolenta && t.naturalWidth ? t : null;
  }
  function dibuixa() {
    if (!cv.isConnected || !cv.clientWidth) return;
    const { x, w, h } = prepara(cv);
    if (!V) V = encabeix(w, h);
    const esc = 256 * 2 ** V.z, P = (mx, my) => [w / 2 + (mx - V.cx) * esc, h / 2 + (my - V.cy) * esc];
    x.fillStyle = '#E8E4DC'; x.fillRect(0, 0, w, h);
    const tz = Math.max(0, Math.min(19, Math.round(V.z))), n = 2 ** tz, mida = 256 * 2 ** (V.z - tz), [ox, oy] = P(0, 0);
    for (let ty = Math.max(0, Math.floor(-oy / mida)); ty <= Math.min(n - 1, Math.floor((h - oy) / mida)); ty++)
      for (let tx = Math.floor(-ox / mida); tx <= Math.floor((w - ox) / mida); tx++) {
        const im = tessella(tz, tx, ty); if (im) x.drawImage(im, ox + tx * mida, oy + ty * mida, mida + .5, mida + .5);
      }
    x.lineJoin = x.lineCap = 'round';
    for (const [c, lw] of [['rgba(30,42,59,.85)', 7], ['#FF8A1F', 4]]) {
      x.beginPath(); M.forEach((m, i) => { const [a, b] = P(m[0], m[1]); if (i) x.lineTo(a, b); else x.moveTo(a, b); });
      x.strokeStyle = c; x.lineWidth = lw; x.stroke();
    }
    const fita = (m, col) => { const [a, b] = P(m[0], m[1]); x.beginPath(); x.arc(a, b, 7, 0, 7); x.fillStyle = col; x.fill(); x.lineWidth = 2.5; x.strokeStyle = '#fff'; x.stroke(); };
    fita(M[M.length - 1], '#E5484D'); fita(M[0], '#2FA36B');
  }
  let ar = null;
  cv.onpointerdown = e => { ar = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; };
  cv.onpointermove = e => { if (!ar || !V) return; const esc = 256 * 2 ** V.z; V.cx -= (e.clientX - ar.x) / esc; V.cy -= (e.clientY - ar.y) / esc; ar = { x: e.clientX, y: e.clientY }; torna(); };
  cv.onpointerup = cv.onpointercancel = () => { ar = null; cv.style.cursor = ''; };
  cv.onwheel = e => { if (!V) return; e.preventDefault(); V.z = Math.max(3, Math.min(18, V.z - Math.sign(e.deltaY) * 0.5)); torna(); };
  requestAnimationFrame(dibuixa);
  new ResizeObserver(() => torna()).observe(cv);
  const zoom = d => { if (V) { V.z = Math.max(3, Math.min(18, V.z + d)); torna(); } };
  return el('div', {}, cv,
    el('div', { class: 'fila', style: 'justify-content:space-between;margin-top:6px' },
      el('div', { class: 'fila' }, boto('', 'afegeix', () => zoom(1), 'sec petit'), el('button', { class: 'b sec petit', type: 'button', onclick: () => zoom(-1), 'aria-label': T('Allunya') }, '−'),
        boto(T('Centra'), null, () => { V = null; torna(); }, 'pla petit')),
      el('div', { class: 'atribucio' }, '© ', el('a', { href: 'https://www.openstreetmap.org/copyright', target: '_blank', rel: 'noopener' }, 'OpenStreetMap'))));
}
function barresDificultat(km, desn, mod) {
  const d = XC.dificultat(km, desn, mod);
  return el('span', { class: 'dificultat', title: T(d.nom) }, [0, 1, 2, 3].map(i => el('i', { class: i <= d.nivell ? 'on' : '' })));
}

// ================================================================== INICI
function properes() { const a = avuiISO(); return D.sortides.filter(s => s.dia >= a && s.estat !== 'anullada').sort((x, y) => (x.dia + x.hora).localeCompare(y.dia + y.hora)); }
function pintaInici() {
  const v = $('#v-inici');
  setTimeout(() => { const a = avisExemple(); if (a && !v.querySelector('.avis-quadre.exemple')) v.insertBefore(a, v.children[1] || null); }, 0);
  const c = D.club;
  const salutacio = el('div', { class: 'titol-vista' }, el('h1', {}, c.nom || T('Benvingut a Xoriguer Club'),
    el('span', { class: 'sub' }, new Intl.DateTimeFormat(L, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()))));
  if (!c.nom && !D.socis.length && !D.sortides.length) {
    fills(v, salutacio, el('div', { class: 'heroi' }, ic('roda', 'roda'),
      el('div', { class: 'etiqueta' }, T('Comencem')),
      el('h2', {}, T('L\'app del teu club ciclista')),
      el('p', { class: 'ajuda', style: 'max-width:560px' }, T('Calendari de sortides per grups amb el temps previst, rutes GPX amb perfil i mapa, socis amb llicències i quotes, classificació de quilòmetres i el protocol de seguretat. Tot queda en aquest aparell: sense compte i sense anuncis.')),
      el('div', { class: 'botons' }, boto(T('Configura el club'), 'club', () => mostra('club'), 'gran'), boto(T('Prova-ho amb un club d\'exemple'), 'bici', carregaExemple, 'sec gran'))),
      el('div', { class: 'rajoles' },
        rajola('sortides', T('Sortides'), T('Grups per ritme, cap i escombra'), () => mostra('sortides')),
        rajola('ruta', T('Rutes'), T('Importa GPX o TCX'), () => mostra('rutes')),
        rajola('socis', T('Socis'), T('Llicències, quotes i emergències'), () => mostra('socis')),
        rajola('escut', T('Seguretat'), T('Normes, revisió i accidents'), () => mostra('seguretat'))));
    return;
  }
  const seg = properes()[0];
  const heroi = el('div', { class: 'heroi' }, ic('roda', 'roda'));
  if (seg) {
    const q = quanFalta(seg.dia, seg.hora), temps = el('div');
    heroi.append(el('div', { class: 'etiqueta' }, q.t || T('Propera sortida')),
      el('div', { class: 'heroi-cos' },
        el('div', {}, el('h2', {}, seg.titol || nomTipus(seg.tipus)),
          el('div', { class: 'quan' }, diaLlarg(seg.dia) + ' · ' + seg.hora + (seg.trobada ? ' · ' + seg.trobada : '')),
          el('div', { class: 'xips' }, (seg.grups || []).map(g => { const G = grup(g.id); return G ? xip([puntGrup(G), ' ' + G.nom + (g.km ? ' · ' + nf(g.km) + ' km' : '')]) : null; }))),
        el('div', { class: 'compte-enrere' }, el('b', {}, q.n), el('small', {}, q.u))),
      temps,
      el('div', { class: 'botons' }, boto(T('Obre la sortida'), 'sortides', () => obreSortida(seg)), boto(T('Comparteix'), 'comparteix', () => comparteixSortida(seg), 'sec')));
    pintaTemps(temps, seg);
  } else {
    heroi.append(el('div', { class: 'etiqueta' }, T('Calendari')), el('h2', {}, T('No hi ha cap sortida prevista')),
      el('div', { class: 'botons' }, boto(T('Nova sortida'), 'afegeix', () => editaSortida(null))));
  }
  // avisos de llicències i quotes
  const caduc = D.socis.filter(s => s.actiu !== false && XC.necessitaLlicencia(s) && ['caducada', 'aviat'].includes(XC.estatLlicencia(s)));
  // quotes: només passats els dies de gràcia des de l'inici de la temporada (El club)
  const sense = D.socis.filter(s => XC.quotaVencuda(s, temporada(), new Date(), mesTmp(), gracia()));
  const ren = XC.renovacions(D, new Date(), mesTmp());
  const alertes = el('div', {}, GX ? GX.avisosInici() : null,
    ren.finestra && ren.pendents.length ? el('div', { class: 'avis-quadre clic', onclick: () => { filtreSocis = 'renovacions'; mostra('socis'); } }, ic('carnet'),
      el('span', {}, T('Renovació de llicències {t}: {f} renovades, {p} pendents.', { t: nomTmp(ren.temporada), f: ren.fetes.length, p: ren.pendents.length }))) : null,
    caduc.length ? el('div', { class: 'avis-quadre vermell clic', onclick: () => { filtreSocis = 'llicencia'; mostra('socis'); } }, ic('carnet'),
      el('span', {}, T('{n} socis amb la llicència caducada o a punt de caducar.', { n: caduc.length }))) : null,
    sense.length ? el('div', { class: 'avis-quadre clic', onclick: () => { filtreSocis = 'quota'; mostra('socis'); } }, ic('euro'),
      el('span', {}, T('{n} socis no han pagat la quota del {t}.', { n: sense.length, t: nomTmp() }))) : null);
  const E = XC.estadistiques(D, temporada(), new Date(), mesTmp());
  const xifres = el('div', { class: 'xifres' },
    xifra(T('Socis actius'), nf(D.socis.filter(s => s.actiu !== false).length), '', 'socis'),
    xifra(T('Sortides fetes'), nf(E.fetes), '', 'sortides'),
    xifra(T('Km del club'), nf(E.kmClub), 'km', 'ruta'),
    xifra(T('Mitjana per sortida'), nf(E.mitjana, 1), T('ciclistes'), 'bici'));
  // repte del mes
  const ara = new Date(), kmMes = XC.kmDelMes(D, ara.getFullYear(), ara.getMonth() + 1), obj = +D.repte || 0;
  const repte = el('div', { class: 'targeta' }, el('h3', {}, ic('copa'), T('Repte del mes')),
    el('p', { class: 'ajuda', style: 'margin-bottom:8px' }, T('{k} de {o} km entre tots aquest mes.', { k: nf(kmMes), o: nf(obj) })),
    el('div', { class: 'barra' }, el('i', { style: 'width:' + Math.min(100, obj ? kmMes / obj * 100 : 0).toFixed(1) + '%' })),
    el('p', { class: 'ajuda petit', style: 'margin:8px 0 0' }, T('Compten els quilòmetres del grup de cada soci que ha vingut a les sortides.')));
  // top 5
  const top = el('div', { class: 'targeta' }, el('h3', {}, ic('copa'), T('Més quilòmetres')),
    E.ranquing.length ? el('div', {}, E.ranquing.slice(0, 5).map((r, i) => el('div', { class: 'item', style: 'padding:8px 0' },
      i < 3 ? el('span', { class: 'medalla m' + (i + 1) }, i + 1) : el('span', { class: 'medalla', style: 'color:var(--gris)' }, i + 1),
      el('div', { class: 'cos' }, el('b', {}, nomSoci(r.id))), el('b', {}, nf(r.km) + ' km'))))
      : el('p', { class: 'ajuda' }, T('Encara no hi ha cap sortida amb llista passada.')),
    boto(T('Classificació'), 'dreta', () => mostra('ranquing'), 'pla petit'));
  // taulell d'avisos
  const avisos = el('div', { class: 'targeta' }, el('h3', {}, ic('avis'), T('Taulell d\'avisos')),
    D.avisos.length ? D.avisos.slice().sort((a, b) => b.data - a.data).slice(0, 6).map(a => el('div', { class: 'item', style: 'padding:9px 0' },
      el('div', { class: 'cos' }, el('span', { style: 'white-space:pre-wrap' }, a.text), el('small', {}, new Intl.DateTimeFormat(L, { day: 'numeric', month: 'short' }).format(new Date(a.data)))),
      el('button', { class: 'boto-ic', type: 'button', 'aria-label': T('Esborra'), onclick: () => { D.avisos = D.avisos.filter(x => x !== a); desa(); pintaInici(); } }, ic('paperera'))))
      : el('p', { class: 'ajuda' }, T('Avisos per al club: canvis d\'horari, sopar de final de temporada, comandes de roba...')),
    el('div', { class: 'botons' }, boto(T('Nou avís'), 'afegeix', nouAvis, 'sec petit')));
  // properes 3
  const llista = properes().slice(1, 4);
  fills(v, salutacio, heroi, alertes, xifres,
    el('div', { class: 'graella' }, repte, top, avisos,
      llista.length ? el('div', { class: 'targeta' }, el('h3', {}, ic('sortides'), T('També al calendari')), el('div', {}, llista.map(itemSortida)),
        boto(T('Totes les sortides'), 'dreta', () => mostra('sortides'), 'pla petit')) : null));
}
function xifra(et, valor, unitat, icona) {
  return el('div', { class: 'xifra' }, ic(icona, 'fons'), el('small', {}, et), el('b', {}, valor, unitat ? el('i', {}, unitat) : null));
}
function rajola(icona, titol, text, fer) {
  return el('button', { class: 'rajola', type: 'button', onclick: fer }, el('span', { class: 'bombo' }, ic(icona)), el('b', {}, titol), el('small', {}, text));
}
async function nouAvis() {
  const t = el('textarea', { rows: 4, maxlength: 600, placeholder: T('Escriu l\'avís') });
  const ok = await dialeg(T('Nou avís'), camp(T('Text'), t), [[T('Cancel·la'), false], [T('Desa'), true]]);
  if (!ok || !t.value.trim()) return;
  const a = { id: nouId(), data: Date.now(), text: t.value.trim() };
  D.avisos.push(a); desa(); pintaInici();
  if (v2()) avisaSocis('avis', T('Avís del club'), a.text.length > 200 ? a.text.slice(0, 199) + '…' : a.text, a.id);
}

// ================================================================== SORTIDES
let filtreSortides = 'properes';
function itemSortida(s) {
  const a = avuiISO(), cls = s.estat === 'anullada' ? ' anullada' : s.dia < a ? ' feta' : '';
  const nApunt = Object.keys(apuntatsDe(s)).length, nAss = Object.keys(s.assistencia || {}).length;
  return el('div', { class: 'item clic sortida' + cls, onclick: () => obreSortida(s) },
    el('div', { class: 'dia-full' }, el('small', {}, fmt(s.dia, { month: 'short' }).replace('.', '')), el('b', {}, fmt(s.dia, { day: 'numeric' })), el('i', {}, fmt(s.dia, { weekday: 'short' }).replace('.', ''))),
    el('div', { class: 'cos' }, el('b', {}, s.titol || nomTipus(s.tipus)),
      el('small', {}, s.hora + (s.trobada ? ' · ' + s.trobada : '') + (s.estat === 'anullada' ? ' · ' + T('Anul·lada') : '')),
      el('div', { class: 'xips', style: 'margin-top:5px' }, (s.grups || []).map(g => { const G = grup(g.id); return G ? xip([puntGrup(G), ' ' + G.nom + (g.km ? ' ' + nf(g.km) + ' km' : '')]) : null; }),
        s.tipus && s.tipus !== 'sortida' ? xip(nomTipus(s.tipus), 'blau') : null)),
    s.dia < a && s.estat !== 'anullada' ? xip(nAss ? T('{n} hi van anar', { n: nAss }) : T('Sense llista'), nAss ? 'verd' : '') : nApunt ? xip(T('{n} apuntats', { n: nApunt }), 'taronja') : null);
}
function pintaSortides() {
  const v = $('#v-sortides'), a = avuiISO();
  let ll = D.sortides.slice();
  if (filtreSortides === 'properes') ll = ll.filter(s => s.dia >= a && s.estat !== 'anullada').sort((x, y) => (x.dia + x.hora).localeCompare(y.dia + y.hora));
  else if (filtreSortides === 'fetes') ll = ll.filter(s => s.dia < a && s.estat !== 'anullada').sort((x, y) => (y.dia + y.hora).localeCompare(x.dia + x.hora));
  else ll = ll.filter(s => s.estat === 'anullada').sort((x, y) => y.dia.localeCompare(x.dia));
  const seg = el('div', { class: 'segments' }, [['properes', T('Properes')], ['fetes', T('Fetes')], ['anullades', T('Anul·lades')]].map(([k, t]) =>
    el('button', { type: 'button', class: filtreSortides === k ? 'on' : '', onclick: () => { filtreSortides = k; pintaSortides(); } }, t)));
  const blocs = [];
  let mesAct = '';
  let actual = null;
  for (const s of ll) {
    const m = s.dia.slice(0, 7);
    if (m !== mesAct) { mesAct = m; blocs.push(el('div', { class: 'mes' }, fmt(s.dia, { month: 'long', year: 'numeric' }))); actual = el('div', { class: 'llista' }); blocs.push(actual); }
    actual.append(itemSortida(s));
  }
  fills(v, titolVista(T('Sortides'), T('{n} previstes', { n: properes().length }),
    boto(T('Calendari'), 'baixa', baixaCalendari, 'sec'), boto(T('Nova sortida'), 'afegeix', () => editaSortida(null))),
  seg, blocs.length ? blocs : el('div', { class: 'buit', style: 'margin-top:14px' }, ic('sortides'),
    el('p', {}, filtreSortides === 'properes' ? T('No hi ha cap sortida prevista.') : T('Aquí no hi ha res.')),
    filtreSortides === 'properes' ? boto(T('Nova sortida'), 'afegeix', () => editaSortida(null)) : null));
}
function dadesIcs(s) {
  const g = (s.grups || []).map(x => { const G = grup(x.id); return G ? G.nom + (x.km ? ' ' + nf(x.km) + ' km' : '') + (x.desn ? ' +' + nf(x.desn) + ' m' : '') : ''; }).filter(Boolean).join('\n');
  const h = Math.max(0, ...(s.grups || []).map(x => tempsGrup(x, grup(x.id) || { mitjana: 25 }) || 0));
  return { id: s.id, dia: s.dia, hora: s.hora, titol: (D.club.nom ? D.club.nom + ' · ' : '') + (s.titol || nomTipus(s.tipus)), lloc: s.trobada,
    desc: [g, s.cafe ? T('Parada: {c}', { c: s.cafe }) : '', s.nota || ''].filter(Boolean).join('\n'), hores: (h || 3) + 0.5, anullada: s.estat === 'anullada' };
}
function baixaCalendari() {
  const ll = D.sortides.filter(s => s.dia >= avuiISO());
  if (!ll.length) { avis(T('No hi ha cap sortida prevista.')); return; }
  baixa(XC.ics(D.club.nom || 'Xoriguer Club', ll.map(dadesIcs)), 'sortides-' + (D.club.sigles || 'club').toLowerCase().replace(/[^a-z0-9]+/g, '') + '.ics', 'text/calendar');
  avis(T('Obre el fitxer per afegir les sortides al calendari.'));
}

async function editaSortida(s0, base) {
  const s = s0 ? JSON.parse(JSON.stringify(s0)) : { id: nouId(), tipus: 'sortida', dia: '', hora: D.club.hora || '08:00', titol: '', trobada: D.club.trobada || '',
    grups: D.grups.map(g => ({ id: g.id, km: '', desn: '', ruta: '', cap: '', escombra: '' })), cafe: '', nota: '', apuntats: {}, assistencia: {}, cotxes: [], convidats: [], ...(base || {}) };
  if (!s.dia) { const d = new Date(); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7)); s.dia = XC.diaISO(d); }   // el proper dissabte
  const titol = entrada(s.titol, { placeholder: T('Ex.: Volta pel Montseny'), maxlength: 80 });
  const tipus = selector(TIPUS_SORTIDA(), s.tipus);
  const dia = entrada(s.dia, { type: 'date' }), hora = entrada(s.hora, { type: 'time' });
  const trobada = entrada(s.trobada, { placeholder: T('Ex.: Plaça de l\'Ajuntament'), maxlength: 120 });
  const cafe = entrada(s.cafe, { placeholder: T('Ex.: Bar de la plaça de Viladrau'), maxlength: 100 });
  const nota = el('textarea', { rows: 3, maxlength: 1000 }, s.nota || '');
  // avís al mòbil dels socis (servidor del club de la versió 2)
  const avisa = el('input', { type: 'checkbox', checked: true });
  const repeteix = selector([[0, T('No')], [4, T('Cada setmana, 4 setmanes')], [8, T('Cada setmana, 8 setmanes')], [12, T('Cada setmana, 12 setmanes')]], 0);
  // les de la mateixa sèrie («Repeteix») que vénen després d'aquesta
  const seguents = s0 && s0.serie ? D.sortides.filter(x => x !== s0 && x.serie === s0.serie && x.dia > s0.dia) : [];
  const aplicaSeg = el('input', { type: 'checkbox' });
  const opSocis = [['', '–']].concat(D.socis.filter(x => x.actiu !== false).sort((a, b) => a.nom.localeCompare(b.nom, L)).map(x => [x.id, x.nom]));
  const opRutes = [['', T('Sense ruta (escriu els km)')]].concat(D.rutes.map(r => [r.id, r.nom + ' · ' + nf(r.km) + ' km · ' + nomTipusRuta(r.tipus)]));
  const files = D.grups.map(G => {
    const g = s.grups.find(x => x.id === G.id);
    const on = el('input', { type: 'checkbox', checked: !!g });
    const r = selector(opRutes, g && g.ruta), km = entrada(g && g.km, { type: 'number', min: 0, max: 400, step: 1, inputmode: 'decimal' }), de = entrada(g && g.desn, { type: 'number', min: 0, max: 8000, step: 10, inputmode: 'numeric' });
    const cap = selector(opSocis, g && g.cap), esc = selector(opSocis, g && g.escombra);
    // les normes del grup: les de la sortida (si ja en té) o les del grup (El club)
    const rg = el('input', { type: 'checkbox', checked: XC.normaGrup(s0, g, G, 'reagrupa') });
    const nd = el('input', { type: 'checkbox', checked: XC.normaGrup(s0, g, G, 'noDeixar') });
    r.onchange = () => { const R = ruta(r.value); if (R) { km.value = Math.round(R.km); de.value = R.desn; } };
    const cos = el('div', { style: 'padding-left:34px' + (g ? '' : ';display:none') },
      camp(T('Ruta'), r), el('div', { class: 'camps' }, camp(T('Quilòmetres'), km), camp(T('Desnivell (m)'), de), camp(T('Cap de grup'), cap), camp(T('Escombra'), esc)),
      el('label', { class: 'check' }, rg, el('span', {}, T('Reagrupaments a dalt dels ports'))),
      el('label', { class: 'check' }, nd, el('span', {}, T('Ningú torna sol (l\'escombra es queda amb qui despenja)'))));
    on.onchange = () => { cos.style.display = on.checked ? '' : 'none'; };
    return { G, on, r, km, de, cap, esc, rg, nd, node: el('div', { class: 'targeta', style: 'background:var(--camp);box-shadow:none;padding:10px 14px' },
      el('label', { class: 'check', style: 'margin:4px 0 8px' }, on, el('span', {}, el('b', {}, puntGrup(G), ' ', G.nom), el('small', {}, G.mitjana + ' km/h · ' + (G.desc || '')))), cos) };
  });
  const cos = el('div', {},
    el('div', { class: 'camps dos' }, camp(T('Tipus'), tipus), camp(T('Títol'), titol), camp(T('Dia'), dia), camp(T('Hora de sortida'), hora)),
    camp(T('Punt de trobada'), trobada),
    el('div', { class: 'etiq' }, T('Grups')), files.map(f => f.node),
    camp(T('Parada (cafè o avituallament)'), cafe),
    camp(T('Notes'), nota),
    s0 ? null : camp(T('Repeteix'), repeteix, T('Cada sortida que es crea és independent: si després en canvies una, les altres no canvien. En editar-ne una, podràs aplicar el canvi a les següents.')),
    seguents.length ? el('label', { class: 'check' }, aplicaSeg, el('span', {}, T('Aplica també a les següents ({n})', { n: seguents.length }),
      el('small', {}, T('Les sortides que es van crear amb «Repeteix» després d\'aquesta: s\'hi copien el títol, el tipus, l\'hora, el lloc, els grups i les notes (no el dia).')))) : null,
    v2() && (!s0 || (s0.dia >= avuiISO() && s0.estat !== 'anullada')) ? el('label', { class: 'check' }, avisa, el('span', {}, s0 ? T('Avisa els socis si canvia el dia, l\'hora, el lloc o el recorregut') : T('Avisa els socis al mòbil'),
      el('small', {}, T('Els que tenen els avisos activats.')))) : null);
  const ok = await dialeg(s0 ? T('Edita la sortida') : T('Nova sortida'), cos, [[T('Cancel·la'), false], [T('Desa'), () => {
    if (!dia.value) { avis(T('Posa el dia.')); return undefined; }
    if (!files.some(f => f.on.checked) && tipus.value !== 'social') { avis(T('Tria almenys un grup.')); return undefined; }
    return true;
  }]], { ample: true });
  if (!ok) return;
  Object.assign(s, { titol: titol.value.trim(), tipus: tipus.value, dia: dia.value, hora: hora.value || '08:00', trobada: trobada.value.trim(), cafe: cafe.value.trim(),
    nota: nota.value.trim(),
    grups: files.filter(f => f.on.checked).map(f => ({ id: f.G.id, ruta: f.r.value, km: +f.km.value || 0, desn: +f.de.value || 0, cap: f.cap.value, escombra: f.esc.value,
      reagrupa: f.rg.checked, noDeixar: f.nd.checked })) });
  // el valor d'abans, per a tota la sortida, ja és a cada grup
  delete s.noDeixar;
  const canvis = s0 ? canvisSortida(s0, s) : '';
  if (s0) { delete s0.noDeixar; Object.assign(s0, s); }
  if (s0 && aplicaSeg.checked) {
    for (const x of seguents) Object.assign(x, { titol: s.titol, tipus: s.tipus, hora: s.hora, trobada: s.trobada, cafe: s.cafe, nota: s.nota, grups: JSON.parse(JSON.stringify(s.grups)) });
    avis(T('Canvis aplicats també a {n} sortides més.', { n: seguents.length }));
  }
  if (avisa.checked && v2()) {
    const n = Math.max(1, +repeteix.value);
    if (!s0) avisaSocis('sortida', T('Sortida nova: {t}', { t: nomSortida(s) }), n > 1 ? T('{d} a les {h}, i cada setmana fins a {n} sortides.', { d: diaCurt(s.dia), h: s.hora, n }) : T('{d} a les {h}. Apunta-t\'hi des de l\'app.', { d: diaCurt(s.dia), h: s.hora }), s.id);
    else if (canvis && s.dia >= avuiISO() && s0.estat !== 'anullada') avisaSocis('canvi', T('Canvi a la sortida: {t}', { t: nomSortida(s) }), canvis + ' (' + quanSortida(s) + ')', s.id);
  }
  if (!s0) {
    const n = +repeteix.value;
    if (n > 1) s.serie = s.id;
    D.sortides.push(s);
    for (let k = 1; k < n; k++) {
      const d = XC.dataDe(s.dia); d.setDate(d.getDate() + 7 * k);
      D.sortides.push({ ...JSON.parse(JSON.stringify(s)), id: nouId(), dia: XC.diaISO(d), apuntats: {}, assistencia: {}, cotxes: [], convidats: [], llistaDia: {} });
    }
    if (n > 1) avis(T('{n} sortides creades. Són independents: si en canvies una, les altres no canvien.', { n }));
  }
  desa(); refresca();
  if (!s0) obreSortida(s);
}

// xips de les normes d'un grup a la sortida
function xipsNormes(s, g) {
  const G = grup(g.id);
  return [XC.normaGrup(s, g, G, 'reagrupa') ? xip(T('Reagrupa als ports'), 'verd', 'muntanya') : null, XC.normaGrup(s, g, G, 'noDeixar') ? xip(T('Ningú torna sol'), 'verd', 'cor') : null];
}
async function obreSortida(s) {
  const fons = { tanca: () => {} };
  const pinta = () => {
    const a = avuiISO(), passada = s.dia <= a;
    const temps = el('div');
    const csoc = XC.convidatsSocis(s, D.resp);
    const grups = (s.grups || []).map(g => {
      const G = grup(g.id) || { nom: '?', mitjana: 25 }, R = ruta(g.ruta);
      const ap = Object.entries(apuntatsDe(s)).filter(([, gr]) => gr === g.id).map(([id]) => id).filter(soci);
      const cv = (s.convidats || []).filter(c => c.grup === g.id);
      const t = tempsGrup(g, G);
      return el('div', { class: 'grup-fila', style: 'grid-template-columns:1fr auto' },
        el('div', {},
          el('div', { class: 'nom' }, puntGrup(G), G.nom, el('span', { class: 'gris2', style: 'font-weight:600' }, '· ' + G.mitjana + ' km/h'), g.km ? barresDificultat(g.km, g.desn, modalitat(g)) : null),
          el('small', {}, [g.km ? nf(g.km) + ' km' : null, g.desn ? '+' + nf(g.desn) + ' m' : null, t ? '≈ ' + hores(t) : null, R ? R.nom + (R.tipus && R.tipus !== 'carretera' ? ' (' + nomTipusRuta(R.tipus) + ')' : '') : null].filter(Boolean).join(' · ') || T('Sense recorregut')),
          (g.cap || g.escombra) ? el('small', {}, [g.cap ? T('Cap: {n}', { n: nomSoci(g.cap) }) : null, g.escombra ? T('Escombra: {n}', { n: nomSoci(g.escombra) }) : null].filter(Boolean).join(' · ')) : null,
          el('div', { class: 'xips', style: 'margin-top:4px' }, xipsNormes(s, g)),
          el('div', { class: 'apuntats' }, ap.map(id => el('span', { class: 'persona' + (s.assistencia && s.assistencia[id] ? ' on' : ' vinc') }, nomSoci(id))),
            cv.map(c => el('span', { class: 'persona convidat' + (c.vingut ? ' on' : ' vinc'), title: T('Convidat') }, c.nom + ' · ' + T('convidat'))),
            csoc.filter(x => x.grup === g.id).map(x => el('span', { class: 'persona convidat vinc' }, T('+{n} de {s}', { n: x.n, s: nomSoci(x.soci) || '?' }) + (x.nom ? ' (' + x.nom + ')' : ''))))),
        R ? boto(T('Ruta'), 'ruta', () => obreRuta(R), 'sec petit') : el('span'));
    });
    const nAp = Object.keys(apuntatsDe(s)).length, nAs = Object.keys(s.assistencia || {}).length;
    const nCv = (s.convidats || []).length, nCvV = (s.convidats || []).filter(c => c.vingut).length;
    const cotxes = (s.cotxes || []).map((c, i) => el('div', { class: 'item', style: 'padding:8px 0' }, ic('cotxe'),
      el('div', { class: 'cos' }, el('b', {}, c.conductor || T('Cotxe')), el('small', {}, T('{o} de {p} places', { o: (c.ocupants || '').split(',').filter(x => x.trim()).length, p: c.places }) + (c.ocupants ? ' · ' + c.ocupants : ''))),
      el('button', { class: 'boto-ic', type: 'button', 'aria-label': T('Esborra'), onclick: () => { s.cotxes.splice(i, 1); desa(); repinta(); } }, ic('paperera'))));
    const convidats = (s.convidats || []).map(c => {
      const n = XC.sortidesConvidat(D, c, temporada(s.dia), mesTmp(), new Date());
      return el('div', { class: 'item', style: 'padding:8px 0' }, el('div', { class: 'inicial' }, inicials(c.nom)),
        el('div', { class: 'cos' }, el('b', {}, c.nom), el('small', {}, [(grup(c.grup) || {}).nom, c.per ? T('convidat per {n}', { n: nomSoci(c.per) }) : null, nomCobertura(c.cobertura)].filter(Boolean).join(' · '))),
        el('div', { class: 'xips' }, c.cobertura === 'sense' ? xip(T('Sense cobertura d\'accidents'), 'vermell') : null,
          n >= limitConvidat() ? xip(T('{n} sortides: proposa-li fer-se soci', { n }), 'taronja') : xip(T('Sortida de prova {n} de {l}', { n: n || 1, l: limitConvidat() }))),
        el('button', { class: 'boto-ic', type: 'button', 'aria-label': T('Edita'), onclick: () => editaConvidat(s, c).then(repinta) }, ic('llapis')));
    });
    const cos = el('div', {},
      el('div', { class: 'xips', style: 'margin-bottom:8px' }, xip(nomTipus(s.tipus), 'blau'), s.estat === 'anullada' ? xip(T('Anul·lada'), 'vermell') : null),
      el('p', { style: 'margin:0 0 4px;font-weight:700;font-size:1.05rem' }, diaLlarg(s.dia) + ' · ' + s.hora),
      s.trobada ? el('p', { class: 'ajuda', style: 'margin:0 0 4px;display:flex;gap:6px;align-items:center' }, ic('lloc'), s.trobada) : null,
      s.cafe ? el('p', { class: 'ajuda', style: 'margin:0 0 4px;display:flex;gap:6px;align-items:center' }, ic('cafe'), s.cafe) : null,
      s.estat === 'anullada' && s.motiu ? el('div', { class: 'avis-quadre vermell' }, ic('alerta'), el('span', {}, s.motiu)) : null,
      s.nota ? el('p', { class: 'ajuda', style: 'white-space:pre-wrap;margin-top:8px' }, s.nota) : null,
      temps,
      GX ? GX.extraSortida(s, () => fons.tanca(null)) : null,
      el('h2', {}, T('Grups'), el('span', { class: 'compte' }, passada ? T('{n} hi van anar', { n: nAs + nCvV }) : T('{n} apuntats', { n: nAp + nCv }))),
      el('div', { class: 'targeta', style: 'background:var(--camp);box-shadow:none' }, grups.length ? grups : el('p', { class: 'ajuda' }, T('Sense grups.'))),
      el('div', { class: 'botons' }, boto(T('Llista del dia'), 'llista', () => llistaDelDia(s).then(repinta), passada ? '' : 'sec'),
        boto(T('Apunta socis'), 'socis', () => apunta(s, false).then(repinta), 'sec petit'),
        boto(T('Passa llista'), 'fet', () => apunta(s, true).then(repinta), 'sec petit'),
        boto(T('+ Convidat'), 'persona', () => editaConvidat(s).then(repinta), 'sec petit')),
      el('h2', {}, T('Convidats'), el('span', { class: 'compte' }, nf(nCv))),
      convidats.length ? el('div', {}, convidats) : el('p', { class: 'ajuda' }, T('Qui ve a provar-ho: nom, telèfon, contacte d\'emergència i si té cobertura. Com a molt {n} sortides de prova per temporada.', { n: limitConvidat() })),
      el('h2', {}, T('Cotxes compartits')),
      cotxes.length ? el('div', {}, cotxes) : el('p', { class: 'ajuda' }, T('Per a les sortides que comencen lluny: qui porta cotxe i quantes places té.')),
      el('div', { class: 'botons' }, boto(T('Afegeix un cotxe'), 'cotxe', () => afegeixCotxe(s).then(repinta), 'sec petit')),
      el('h2', {}, T('Accions')),
      el('div', { class: 'botons' },
        boto(T('Comparteix'), 'comparteix', () => comparteixSortida(s)),
        boto(T('Enllaç i QR'), 'qr', () => enllacSortida(s), 'sec'),
        boto(T('Al calendari'), 'sortides', () => baixa(XC.ics(D.club.nom || 'Xoriguer Club', [dadesIcs(s)]), 'sortida-' + s.dia + '.ics', 'text/calendar'), 'sec'),
        boto(T('Edita'), 'llapis', () => { fons.tanca(null); editaSortida(s); }, 'sec'),
        boto(T('Duplica'), 'copia', () => { fons.tanca(null); const d = XC.dataDe(s.dia); d.setDate(d.getDate() + 7); const { serie, ...sx } = JSON.parse(JSON.stringify(s)); editaSortida(null, { ...sx, id: nouId(), dia: XC.diaISO(d), apuntats: {}, assistencia: {}, cotxes: [], convidats: [], llistaDia: {}, estat: '' }); }, 'sec'),
        s.estat === 'anullada' ? boto(T('Torna-la a activar'), 'desfes', () => { s.estat = ''; s.motiu = ''; desa(); repinta(); refresca(); }, 'sec')
          : boto(T('Anul·la'), 'alerta', () => anulla(s).then(repinta), 'sec'),
        boto(T('Esborra'), 'paperera', async () => {
          if (!await confirma(T('Esborra la sortida'), T('S\'esborrarà la sortida i la llista d\'assistència. No es pot desfer.'), T('Esborra'), true)) return;
          D.sortides = D.sortides.filter(x => x !== s); desa(); fons.tanca(null); refresca();
        }, 'perill')));
    pintaTemps(temps, s);
    return cos;
  };
  let caixa = el('div', {}, pinta());
  const repinta = () => { fills(caixa, pinta()); };
  await dialeg(s.titol || nomTipus(s.tipus), caixa, null, { ample: true, senseFocus: true, obert: f => { fons.tanca = f.tanca; } });
  refresca();
}
// xip de la cobertura d'un soci el dia de la sortida (avisa, no bloqueja)
function xipCobertura(so, dia) {
  const c = XC.cobertura(so, dia);
  if (c === 'no') return xip(T('Sense cobertura d\'accidents'), 'vermell', 'alerta');
  if (c === 'targeta') return el('span', { title: AVIS_TARGETA() }, xip(T('Targeta Bici'), 'taronja'));
  return null;
}
// apuntar socis (abans) o passar llista (el dia de la sortida o després): cada soci al grup on va
async function apunta(s, llista) {
  if (llista && s.dia > avuiISO()) { avis(T('Encara no és el dia de la sortida: la llista es passa el mateix dia o després.')); return; }
  // passar llista comença buit (o amb el que ja s'havia passat): «Copia els apuntats» hi posa els que s'hi havien apuntat
  const sel = JSON.parse(JSON.stringify(llista ? (s.assistencia || {}) : apuntatsDe(s)));
  const vinguts = new Set((s.convidats || []).filter(c => c.vingut).map(c => c.id));
  const grups = (s.grups || []).map(g => grup(g.id)).filter(Boolean);
  if (!grups.length) { avis(T('Aquesta sortida no té grups.')); return; }
  if (!D.socis.length && !llista) { avis(T('Primer afegeix socis.')); mostra('socis'); return; }
  const cerca = entrada('', { placeholder: T('Cerca un soci'), type: 'search' });
  const llistaEl = el('div', { class: 'llista', style: 'box-shadow:none;background:var(--camp);max-height:52vh;overflow:auto' });
  const conv = el('div');
  const pinta = () => {
    const q = cerca.value.trim().toLowerCase();
    fills(llistaEl, D.socis.filter(x => x.actiu !== false && (!q || x.nom.toLowerCase().includes(q))).sort((a, b) => a.nom.localeCompare(b.nom, L)).map(x =>
      el('div', { class: 'item', style: 'padding:8px 12px;flex-wrap:wrap' }, avatar(x), el('div', { class: 'cos' }, el('b', {}, x.nom),
        llista && sel[x.id] ? el('div', { class: 'xips' }, xipCobertura(x, s.dia)) : null),
        el('div', { class: 'segments' }, [['', '–']].concat(grups.map(G => [G.id, G.nom])).map(([id, t]) =>
          el('button', { type: 'button', class: (sel[x.id] || '') === id ? 'on' : '', onclick: () => { if (id) sel[x.id] = id; else delete sel[x.id]; pinta(); } }, t))))));
    if (llista) fills(conv, (s.convidats || []).length ? el('div', {}, el('div', { class: 'etiq' }, T('Convidats')), (s.convidats || []).map(c => {
      const ch = el('input', { type: 'checkbox', checked: vinguts.has(c.id) });
      ch.onchange = () => { if (ch.checked) vinguts.add(c.id); else vinguts.delete(c.id); };
      return el('label', { class: 'check' }, ch, el('span', {}, c.nom + ' · ' + ((grup(c.grup) || {}).nom || ''), el('small', {}, nomCobertura(c.cobertura))));
    })) : null);
  };
  cerca.oninput = pinta;
  const cos = el('div', {}, el('p', { class: 'ajuda' }, llista ? T('Marca qui ha vingut i amb quin grup.') : T('Qui hi ve i amb quin grup.')),
    llista ? el('p', { class: 'ajuda petit' }, T('Per a la classificació compten els quilòmetres previstos del grup de cadascú.')) : null,
    cerca, el('div', { style: 'height:10px' }), llistaEl, conv,
    el('div', { class: 'botons' },
      llista ? boto(T('Copia els apuntats'), 'copia', () => { Object.assign(sel, apuntatsDe(s)); for (const c of s.convidats || []) vinguts.add(c.id); pinta(); }, 'sec petit')
        : boto(T('Tothom al seu grup'), 'socis', () => {
          for (const x of D.socis) if (x.actiu !== false && !sel[x.id] && grups.some(G => G.id === x.grup)) sel[x.id] = x.grup; pinta();
        }, 'sec petit'),
      llista ? boto(T('+ Convidat'), 'persona', async () => { const c = await editaConvidat(s); if (c) { vinguts.add(c.id); pinta(); } }, 'sec petit') : null,
      boto(T('Treu-los tots'), 'tanca', () => { for (const k in sel) delete sel[k]; vinguts.clear(); pinta(); }, 'pla petit')));
  pinta();
  const ok = await dialeg(llista ? T('Passa llista') : T('Apunta socis'), cos, [[T('Cancel·la'), false], [T('Desa'), true]], { senseFocus: true });
  if (!ok) return;
  if (llista) {
    s.assistencia = sel;
    for (const c of s.convidats || []) c.vingut = vinguts.has(c.id);
  } else {
    s.apuntats = sel;
    // si un soci havia respost des del seu enllaç, mana el que acaba de posar el club
    D.resp = D.resp || {};
    for (const k of Object.keys(D.resp)) {
      if (!k.startsWith('rs:') || !k.endsWith(':' + s.id)) continue;
      const sid = k.split(':')[1];
      if ((D.resp[k] || {}).va !== (sel[sid] || false)) D.resp[k] = { ...(D.resp[k] || {}), va: sel[sid] || false, quan: Date.now(), club: true };
    }
  }
  desa();
}
// un convidat a la sortida (o el que ja hi és, c0). Torna el convidat o null.
async function editaConvidat(s, c0, pre) {
  const t = temporada(s.dia);
  const reg = XC.registreConvidats(D, t, mesTmp(), new Date(), limitConvidat());
  const c = c0 ? JSON.parse(JSON.stringify(c0)) : { id: nouId(), nom: '', tel: '', emergencia: { nom: '', tel: '' }, cobertura: 'dia', per: '', grup: ((s.grups || [])[0] || {}).id || '', vingut: false, ...(pre || {}) };
  const llistaId = 'conv-' + nouId();
  const nom = entrada(c.nom, { maxlength: 60, list: llistaId, placeholder: T('Nom i cognoms') }), tel = entrada(c.tel, { type: 'tel', maxlength: 30 });
  const enom = entrada(c.emergencia && c.emergencia.nom, { maxlength: 60 }), etel = entrada(c.emergencia && c.emergencia.tel, { type: 'tel', maxlength: 30 });
  const cob = selector(COBERTURES(), c.cobertura);
  const per = selector([['', '–']].concat(D.socis.filter(x => x.actiu !== false).sort((a, b) => a.nom.localeCompare(b.nom, L)).map(x => [x.id, x.nom])), c.per);
  const gr = selector((s.grups || []).map(g => [g.id, (grup(g.id) || {}).nom || '?']), c.grup);
  const estat = el('div');
  const mira = () => {
    const n = XC.sortidesConvidat(D, { nom: nom.value, tel: tel.value }, t, mesTmp(), new Date(), s.id) + 1;
    fills(estat, n > limitConvidat() ? el('div', { class: 'avis-quadre vermell' }, ic('alerta'), el('span', {}, T('Seria la sortida {n} d\'aquesta temporada i el límit de prova és {l}: proposa-li fer-se soci.', { n, l: limitConvidat() })))
      : n === limitConvidat() ? el('div', { class: 'avis-quadre' }, ic('info'), el('span', {}, T('És la darrera sortida de prova ({n} de {l}): proposa-li fer-se soci.', { n, l: limitConvidat() })))
        : el('p', { class: 'ajuda petit' }, T('Sortida de prova {n} de {l} aquesta temporada.', { n, l: limitConvidat() })),
    cob.value === 'sense' ? el('div', { class: 'avis-quadre vermell' }, ic('alerta'), el('span', {}, T('Sense cobertura d\'accidents: si cau, no té assegurança. Proposa-li una llicència de dia.'))) : null);
  };
  nom.oninput = () => { const r = reg.find(x => x.nom === nom.value); if (r && !tel.value) tel.value = r.tel; if (r && r.cobertura) cob.value = r.cobertura; mira(); };
  tel.oninput = mira; cob.onchange = mira;
  mira();
  const r = await dialeg(c0 ? c0.nom : T('Convidat'), el('div', {}, el('datalist', { id: llistaId }, reg.map(x => el('option', { value: x.nom }))),
    el('div', { class: 'camps dos' }, camp(T('Nom'), nom), camp(T('Telèfon'), tel), camp(T('Contacte d\'emergència'), enom), camp(T('Telèfon d\'emergència'), etel),
      camp(T('Cobertura'), cob), camp(T('Qui el convida'), per), camp(T('Grup'), gr)), estat,
    el('p', { class: 'ajuda petit' }, T('Els convidats no surten mai als enllaços dels socis ni a la vista pública.'))),
  [...(c0 ? [[T('Treu-lo'), 'treu', 'perill']] : []), [T('Cancel·la'), false], [T('Desa'), () => (nom.value.trim() ? true : (avis(T('Posa el nom.')), undefined))]], { ample: true });
  if (r === 'treu') { s.convidats = (s.convidats || []).filter(x => x.id !== c0.id); desa(); return null; }
  if (!r) return null;
  Object.assign(c, { nom: nom.value.trim(), tel: tel.value.trim(), emergencia: { nom: enom.value.trim(), tel: etel.value.trim() }, cobertura: cob.value, per: per.value, grup: gr.value });
  s.convidats = s.convidats || [];
  if (c0) Object.assign(c0, c); else s.convidats.push(c);
  desa();
  return c0 || c;
}
// LLISTA DEL DIA: per grup, qui hi va (socis i convidats), a qui trucar si passa res, la salut (amb consentiment), la llicència,
// qui ha sortit i qui ha arribat. Funciona sense connexió (tot és a l'aparell); el cap de grup també la té.
// L'estat es guarda a la sortida (s.llistaDia: {id: 's' ha sortit | 'a' ha arribat}); en confirmar-la, passa llista.
async function llistaDelDia(s) {
  const grups = (s.grups || []).map(g => ({ g, G: grup(g.id) })).filter(x => x.G);
  if (!grups.length) { avis(T('Aquesta sortida no té grups.')); return; }
  s.llistaDia = s.llistaDia || {};
  let gSel = grups[0].g.id;
  const escola = s.tipus === 'escola', tmp = temporada(s.dia);
  const cos = el('div');
  const persones = gid => {
    const ap = apuntatsDe(s), out = [];
    const ids = new Set([...Object.keys(ap).filter(id => ap[id] === gid), ...Object.keys(s.assistencia || {}).filter(id => s.assistencia[id] === gid)]);
    for (const id of ids) { const so = soci(id); if (so) out.push({ id, so }); }
    out.sort((x, y) => x.so.nom.localeCompare(y.so.nom, L));
    for (const c of (s.convidats || []).filter(c => c.grup === gid)) out.push({ id: c.id, c });
    return out;
  };
  const telBoto = (t, text) => t ? el('a', { class: 'b sec petit', href: 'tel:' + t.replace(/[^\d+]/g, '') }, ic('telefon'), el('span', {}, text)) : null;
  const pinta = () => {
    const P = persones(gSel), sortit = P.filter(p => s.llistaDia[p.id]).length, arribat = P.filter(p => s.llistaDia[p.id] === 'a').length;
    const csoc = XC.convidatsSocis(s, D.resp).filter(x => x.grup === gSel);
    fills(cos,
      grups.length > 1 ? el('div', { class: 'segments', style: 'margin-bottom:10px' }, grups.map(({ g, G }) => el('button', { type: 'button', class: gSel === g.id ? 'on' : '', onclick: () => { gSel = g.id; pinta(); } }, G.nom))) : null,
      el('div', { class: 'xifres', style: 'margin:0 0 10px' }, xifra(T('Han sortit'), nf(sortit), '', 'bici'), xifra(T('Arribats'), arribat + '/' + sortit, '', 'fet')),
      P.length ? el('div', { class: 'llista', style: 'box-shadow:none;background:var(--camp)' }, P.map(p => {
        const so = p.so, c = p.c, st = s.llistaDia[p.id] || '';
        const menor = so && XC.esMenor(so), consSalut = so && XC.consentiments(so, D.resp).salut;
        // a les sortides d'escola, el contacte d'emergència dels menors és el tutor
        const tut = so && (so.tutors || []).find(t => t && t.tel);
        const em = c ? c.emergencia || {} : escola && menor && tut ? { nom: tut.nom + ' (' + T('tutor') + ')', tel: tut.tel } : so.emergencia || {};
        const autor = so && menor ? autoritzacioDe(so.id, tmp) : null;
        const salut = so && so.salut && !(consSalut.quan && !consSalut.si);
        return el('div', { class: 'item', style: 'padding:8px 12px;flex-wrap:wrap' }, so ? avatar(so) : el('div', { class: 'inicial' }, inicials(c.nom)),
          el('div', { class: 'cos' }, el('b', {}, so ? so.nom : c.nom),
            el('small', {}, c ? T('Convidat') + (c.per ? ' · ' + T('convidat per {n}', { n: nomSoci(c.per) }) : '') : em.nom ? T('Avisa: {n}', { n: em.nom }) : T('No té contacte d\'emergència.')),
            el('div', { class: 'xips', style: 'margin-top:4px' },
              so ? xipCobertura(so, s.dia) : c.cobertura === 'sense' ? xip(T('Sense cobertura d\'accidents'), 'vermell', 'alerta') : xip(nomCobertura(c.cobertura)),
              menor ? xip(T('Menor'), 'blau') : null,
              escola && menor && !autor ? xip(T('Falta l\'autorització del tutor'), 'vermell') : null,
              escola && menor && so.recull ? xip(T('Recull: {n}', { n: so.recull })) : null,
              salut ? el('button', { class: 'xip vermell', type: 'button', style: 'border:0;cursor:pointer', onclick: () => dialeg(so.nom, el('div', {}, el('div', { class: 'etiq' }, T('Informació mèdica')), el('p', { style: 'white-space:pre-wrap' }, so.salut)), [[T('Tanca'), false]]) }, ic('cor'), T('Salut')) : null)),
          telBoto(em.tel, T('Truca')),
          el('div', { class: 'segments' }, [['', '–'], ['s', T('Ha sortit')], ['a', T('Arribat')]].map(([k, t]) =>
            el('button', { type: 'button', class: st === k ? 'on' : '', onclick: () => { if (k) s.llistaDia[p.id] = k; else delete s.llistaDia[p.id]; desa(); pinta(); } }, t))));
      })) : el('p', { class: 'ajuda' }, T('Ningú no s\'ha apuntat a aquest grup.')),
      csoc.length ? el('div', { class: 'avis-quadre', style: 'margin-top:10px' }, ic('persona'), el('span', {}, csoc.map(x => T('{s} porta {n} convidats', { s: nomSoci(x.soci) || '?', n: x.n }) + (x.nom ? ' (' + x.nom + ')' : '')).join(' · ') + '. ' + T('Afegeix-los amb «+ Convidat» per tenir-ne el telèfon i la cobertura.'))) : null,
      el('div', { class: 'botons' },
        boto(T('Tots han sortit'), 'bici', () => { for (const p of P) if (!s.llistaDia[p.id]) s.llistaDia[p.id] = 's'; desa(); pinta(); }, 'sec petit'),
        boto(T('+ Convidat'), 'persona', async () => { await editaConvidat(s, null, { grup: gSel }); pinta(); }, 'sec petit'),
        boto(T('Afegeix un soci'), 'afegeix', async () => {
          const sel = selector([['', T('Tria un soci')]].concat(D.socis.filter(x => x.actiu !== false && !P.some(p => p.id === x.id)).sort((a, b) => a.nom.localeCompare(b.nom, L)).map(x => [x.id, x.nom])), '');
          if (!await dialeg(T('Afegeix un soci'), sel, [[T('Cancel·la'), false], [T('Afegeix'), true]]) || !sel.value) return;
          s.apuntats = s.apuntats || {}; s.apuntats[sel.value] = gSel; s.llistaDia[sel.value] = 's'; desa(); pinta();
        }, 'pla petit')),
      el('p', { class: 'ajuda petit' }, T('Funciona sense connexió. En confirmar-la, qui ha sortit compta com a assistència (passa llista).')));
  };
  pinta();
  const r = await dialeg(T('Llista del dia'), cos, [[T('Tanca'), false], [T('Confirma la llista'), true]], { ample: true, senseFocus: true });
  if (!r) { desa(); return; }
  if (s.dia > avuiISO()) { avis(T('Encara no és el dia de la sortida: la llista es passa el mateix dia o després.')); return; }
  s.assistencia = s.assistencia || {};
  for (const { g } of grups) for (const p of persones(g.id)) {
    const fet = !!s.llistaDia[p.id];
    if (p.c) p.c.vingut = fet;
    else if (fet) s.assistencia[p.id] = g.id; else delete s.assistencia[p.id];
  }
  desa(); avis(T('Llista passada.'));
}
async function afegeixCotxe(s) {
  const c = entrada('', { placeholder: T('Qui condueix'), maxlength: 60 }), p = entrada(4, { type: 'number', min: 1, max: 8 }), o = entrada('', { placeholder: T('Noms separats per comes'), maxlength: 200 });
  const ok = await dialeg(T('Afegeix un cotxe'), el('div', {}, camp(T('Conductor'), c), camp(T('Places lliures'), p), camp(T('Qui hi va'), o)), [[T('Cancel·la'), false], [T('Desa'), true]]);
  if (!ok) return;
  (s.cotxes = s.cotxes || []).push({ conductor: c.value.trim(), places: +p.value || 4, ocupants: o.value.trim() }); desa();
}
async function anulla(s) {
  const m = el('select', {}, [T('Mal temps'), T('Previsió de pluja'), T('Vent fort'), T('Poca gent'), T('Coincideix amb una marxa'), T('Altres')].map(x => el('option', {}, x)));
  const t = entrada('', { placeholder: T('Detalls (opcional)'), maxlength: 120 });
  const ok = await dialeg(T('Anul·la la sortida'), el('div', {}, camp(T('Motiu'), m), t), [[T('Cancel·la'), false], [T('Anul·la'), true, 'perill']]);
  if (!ok) return;
  s.estat = 'anullada'; s.motiu = m.value + (t.value.trim() ? ': ' + t.value.trim() : ''); desa(); refresca();
  if (v2() && s.dia >= avuiISO()) avisaSocis('anullada', T('Sortida anul·lada: {t}', { t: nomSortida(s) }), quanSortida(s) + '. ' + T('Motiu: {m}', { m: s.motiu }), s.id);
  if (await confirma(T('Avisa el grup'), T('Vols enviar l\'avís al grup del club?'), T('Comparteix'))) comparteixSortida(s);
}
function textSortida(s) {
  const lin = [];
  if (s.estat === 'anullada') lin.push(T('SORTIDA ANUL·LADA') + (s.motiu ? ' (' + s.motiu + ')' : ''));
  lin.push((D.club.nom ? D.club.nom + ' · ' : '') + (s.titol || nomTipus(s.tipus)));
  lin.push(diaLlarg(s.dia) + ' · ' + s.hora);
  if (s.trobada) lin.push(T('Trobada: {t}', { t: s.trobada }));
  for (const g of s.grups || []) {
    const G = grup(g.id); if (!G) continue;
    const t = tempsGrup(g, G), mod = modalitat(g);
    const nor = [XC.normaGrup(s, g, G, 'reagrupa') ? T('reagrupa als ports') : null, XC.normaGrup(s, g, G, 'noDeixar') ? T('ningú torna sol') : null].filter(Boolean).join(', ');
    lin.push('• ' + G.nom + ' (' + G.mitjana + ' km/h)' + (g.km ? ': ' + nf(g.km) + ' km' : '') + (mod !== 'carretera' ? ' ' + nomTipusRuta(mod) : '') + (g.desn ? ', +' + nf(g.desn) + ' m' : '') + (t ? ', ≈ ' + hores(t) : '')
      + (g.cap ? ' · ' + T('Cap: {n}', { n: nomSoci(g.cap) }) : '') + (nor ? ' · ' + nor : ''));
  }
  if (s.cafe) lin.push(T('Parada: {c}', { c: s.cafe }));
  if (s.nota) lin.push('', s.nota);
  lin.push('', T('Casc obligatori; llums, norma del club.'));
  return lin.join('\n');
}
function comparteixSortida(s) { comparteixText(s.titol || nomTipus(s.tipus), textSortida(s)); }
// enllaç sense servidor: la sortida (i el recorregut, reduït) dins de l'enllaç
async function codiSortida(s, ambRuta) {
  const rutes = [], ixRuta = {};
  const g = (s.grups || []).map(g => {
    const G = grup(g.id) || {}, R = ambRuta ? ruta(g.ruta) : null;
    if (R && !(R.id in ixRuta)) { ixRuta[R.id] = rutes.length; rutes.push({ n: R.nom, p: XC.simplifica(R.punts, 160, 60) }); }
    return { n: G.nom, m: G.mitjana, c: G.color, km: g.km, de: g.desn, cap: nomSoci(g.cap), esc: nomSoci(g.escombra), r: R ? ixRuta[R.id] : -1,
      mo: modalitat(g), rg: XC.normaGrup(s, g, grup(g.id), 'reagrupa'), nd: XC.normaGrup(s, g, grup(g.id), 'noDeixar') };
  });
  // nd (de tota la sortida) es manté per als enllaços que obri una versió d'abans
  const o = { v: 1, c: D.club.nom || '', s: { id: s.id, t: s.titol, ti: s.tipus, d: s.dia, h: s.hora, tr: s.trobada, ca: s.cafe, n: s.nota, nd: g.some(x => x.nd),
    an: s.estat === 'anullada' ? (s.motiu || '-') : '', xy: coordsSortida(s), g, rs: rutes } };
  return XC.codifica(o);
}
async function enllacSortida(s) {
  const url = WEB + '#s=' + await codiSortida(s, true);
  // el QR ha de ser fàcil d'escanejar: si l'enllaç és llarg, el QR va sense el recorregut
  const curt = url.length > 1400 ? WEB + '#s=' + await codiSortida(s, false) : url;
  const cos = el('div', {}, el('p', { class: 'ajuda petit' }, T('Qui obri l\'enllaç o escanegi el QR veurà la sortida, els grups, el recorregut i el temps, i la podrà afegir al seu calendari. No porta noms de socis ni telèfons (només el cap i l\'escombra).')));
  try {
    const q = qrcode(0, 'L'); q.addData(curt, 'Byte'); q.make();
    const n = q.getModuleCount(), mida = 6, marge = 4;
    const cv = document.createElement('canvas'); cv.width = cv.height = (n + 2 * marge) * mida;
    const g = cv.getContext('2d'); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#1E2A3B';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect((c + marge) * mida, (r + marge) * mida, mida, mida);
    cos.append(el('div', { class: 'qr-caixa' }, cv));
    if (curt !== url) cos.append(el('p', { class: 'ajuda petit centre' }, T('El QR no porta el mapa del recorregut (seria massa dens); l\'enllaç sí.')));
  } catch (e) { cos.append(el('p', { class: 'ajuda petit' }, T('La sortida és massa llarga per a un QR: fes servir l\'enllaç.'))); }
  const r = await dialeg(T('Enllaç i QR de la sortida'), cos, [[T('Tanca'), false], [T('Copia l\'enllaç'), 'copia', 'sec'], [T('Envia'), 'envia']]);
  if (r === 'copia') copia(url);
  if (r === 'envia') { if (navigator.share) navigator.share({ title: s.titol || nomTipus(s.tipus), url }).catch(() => {}); else copia(url); }
}
// qui obre un enllaç de sortida
async function mostraCompartit(codi) {
  let o;
  try { o = await XC.descodifica(codi); if (!o || o.v !== 1 || !o.s) throw new Error('format'); }
  catch (e) { avis(T('Aquest enllaç no és una sortida de Xoriguer Club.')); mostra('inici'); return; }
  const s = o.s, v = $('#v-compartit'), temps = el('div');
  // el recorregut que porta l'enllaç: només punts [lat, lon, altitud] de números dins del món (com a molt 20.000)
  const puntsBons = p => (Array.isArray(p) ? p.slice(0, 20000) : []).map(x => Array.isArray(x) ? [+x[0], +x[1], x[2] == null ? null : +x[2]] : null)
    .filter(x => x && Number.isFinite(x[0]) && Number.isFinite(x[1]) && Math.abs(x[0]) <= 90 && Math.abs(x[1]) <= 180 && (x[2] === null || Number.isFinite(x[2])));
  for (const r of Array.isArray(s.rs) ? s.rs : []) if (r && typeof r === 'object' && !r.id) r.p = puntsBons(r.p);
  const rutaDe = g => { const r = Array.isArray(s.rs) && Number.isInteger(g.r) ? s.rs[g.r] : null; return r && Array.isArray(r.p) && r.p.length > 1 ? r : null; };
  document.querySelectorAll('.vista').forEach(x => x.classList.toggle('on', x.id === 'v-compartit'));
  const sx = { dia: s.d, hora: s.h, lat: s.xy ? s.xy[0] : null, lon: s.xy ? s.xy[1] : null };
  const ics = () => baixa(XC.ics(o.c || 'Xoriguer Club', [{ id: s.id, dia: s.d, hora: s.h, titol: (o.c ? o.c + ' · ' : '') + (s.t || nomTipus(s.ti)), lloc: s.tr,
    desc: s.g.map(g => g.n + (g.km ? ' ' + g.km + ' km' : '')).join('\n'), hores: 4, anullada: !!s.an }]), 'sortida-' + s.d + '.ics', 'text/calendar');
  const hiVaig = async () => {
    const g = selector(s.g.map((x, i) => [i, x.n]), 0), nom = entrada('', { placeholder: T('El teu nom'), maxlength: 40 });
    const ok = await dialeg(T('Hi vaig'), el('div', {}, camp(T('Nom'), nom), s.g.length > 1 ? camp(T('Grup'), g) : null), [[T('Cancel·la'), false], [T('Envia'), true]]);
    if (!ok) return;
    comparteixText(T('Hi vaig'), T('Hi vaig! {s} · {d} · grup {g}', { s: s.t || nomTipus(s.ti), d: diaCurt(s.d) + ' ' + s.h, g: (s.g[+g.value] || {}).n || '' }) + (nom.value.trim() ? ' — ' + nom.value.trim() : ''));
  };
  const desaLa = async () => {
    if (D.sortides.some(x => x.id === s.id)) { avis(T('Ja tens aquesta sortida.')); return; }
    if (typeof s.id !== 'string' || !/^[A-Za-z0-9_-]{1,40}$/.test(s.id) || !Array.isArray(s.g) || s.g.some(g => !g || typeof g.n !== 'string' || g.n.length > 40)) { avis(T('Aquest enllaç no és una sortida de Xoriguer Club.')); return; }
    const grups = s.g.map(g => {
      let G = D.grups.find(x => x.nom === g.n);
      if (!G) { G = { id: nouId(), nom: g.n, mitjana: Number.isFinite(+g.m) && +g.m > 0 && +g.m < 80 ? +g.m : 25, color: colorBo(g.c), desc: '' }; D.grups.push(G); }
      let r = '';
      const rr = rutaDe(g);
      if (rr) { if (!rr.id) { const res = XC.resumRuta(rr.p); rr.id = nouId(); D.rutes.push({ id: rr.id, nom: rr.n || s.t, tipus: ['gravel', 'btt'].includes(g.mo) ? g.mo : 'carretera', punts: rr.p, km: res.km, desn: res.desn, nota: '' }); } r = rr.id; }
      return { id: G.id, km: g.km, desn: g.de, ruta: r, cap: '', escombra: '', reagrupa: typeof g.rg === 'boolean' ? g.rg : !!s.nd, noDeixar: typeof g.nd === 'boolean' ? g.nd : !!s.nd };
    });
    D.sortides.push({ id: s.id, tipus: s.ti, titol: s.t, dia: s.d, hora: s.h, trobada: s.tr, cafe: s.ca, nota: s.n, lat: sx.lat, lon: sx.lon,
      estat: s.an ? 'anullada' : '', motiu: s.an && s.an !== '-' ? s.an : '', grups, apuntats: {}, assistencia: {}, cotxes: [], convidats: [] });
    if (desa()) { avis(T('Sortida desada en aquest aparell.')); history.replaceState(null, '', location.pathname + location.search); mostra('sortides'); }
  };
  fills(v, titolVista(s.t || nomTipus(s.ti), (o.c ? o.c + ' · ' : '') + T('Sortida compartida')),
    el('div', { class: 'heroi' }, ic('roda', 'roda'),
      s.an ? el('div', { class: 'avis-quadre vermell' }, ic('alerta'), el('span', {}, T('Sortida anul·lada') + (s.an !== '-' ? ': ' + s.an : ''))) : null,
      el('div', { class: 'etiqueta' }, nomTipus(s.ti)),
      el('h2', {}, diaLlarg(s.d) + ' · ' + s.h),
      s.tr ? el('div', { class: 'quan' }, s.tr) : null, s.ca ? el('div', { class: 'quan' }, T('Parada: {c}', { c: s.ca })) : null,

      temps,
      el('div', { class: 'botons' }, boto(T('Hi vaig'), 'fet', hiVaig, 'verd'), boto(T('Al calendari'), 'sortides', ics, 'sec'), boto(T('Desa-la'), 'baixa', desaLa, 'sec'))),
    s.n ? el('div', { class: 'targeta' }, el('p', { style: 'white-space:pre-wrap;margin:0' }, s.n)) : null,
    s.g.map(g => el('div', { class: 'targeta' },
      el('h3', {}, puntGrup({ color: g.c }), g.n, el('span', { class: 'gris2 petit' }, g.m + ' km/h')),
      el('p', { class: 'ajuda' }, [g.km ? nf(g.km) + ' km' : null, g.mo && g.mo !== 'carretera' ? nomTipusRuta(g.mo) : null, g.de ? '+' + nf(g.de) + ' m' : null, XC.tempsPrevist(g.km, g.de, g.m, g.mo) ? '≈ ' + hores(XC.tempsPrevist(g.km, g.de, g.m, g.mo)) : null,
        g.cap ? T('Cap: {n}', { n: g.cap }) : null, g.esc ? T('Escombra: {n}', { n: g.esc }) : null].filter(Boolean).join(' · ')),
      el('div', { class: 'xips' }, (typeof g.rg === 'boolean' ? g.rg : s.nd) ? xip(T('Reagrupa als ports'), 'verd', 'muntanya') : null, (typeof g.nd === 'boolean' ? g.nd : s.nd) ? xip(T('Ningú torna sol'), 'verd', 'cor') : null),
      rutaDe(g) ? el('div', {}, mapa(rutaDe(g).p), perfil(rutaDe(g).p)) : null)),
    el('p', { class: 'peu' }, boto(T('Obre el meu Xoriguer Club'), 'inici', () => { history.replaceState(null, '', location.pathname + location.search); mostra('inici'); }, 'pla')));
  pintaTemps(temps, sx);
}

// ================================================================== RUTES
async function importaRutes(fitxers) {
  let n = 0, errors = 0;
  for (const f of fitxers) {
    try {
      if (f.size > 30e6) throw new Error('gran');
      const r = XC.llegeixRuta(await f.text());
      const punts = XC.simplifica(r.punts, 1200, 15), res = XC.resumRuta(r.punts);
      D.rutes.push({ id: nouId(), nom: r.nom || f.name.replace(/\.(gpx|tcx)$/i, ''), tipus: 'carretera', punts, km: res.km, desn: res.desn, nota: '', creada: Date.now() });
      n++;
    } catch (e) { errors++; }
  }
  if (n && !desa()) { D.rutes.splice(D.rutes.length - n, n); return; }
  avis(errors ? T('{n} rutes importades; {e} fitxers no s\'han pogut llegir.', { n, e: errors }) : T('{n} rutes importades.', { n }));
  if (vista === 'rutes') pintaRutes();
}
function pintaRutes() {
  const v = $('#v-rutes');
  const fitxer = el('input', { type: 'file', accept: '.gpx,.tcx,application/gpx+xml', multiple: true, hidden: true, onchange: e => { importaRutes([...e.target.files]); e.target.value = ''; } });
  const imp = el('label', { class: 'b' }, ic('puja'), el('span', {}, T('Importa GPX o TCX')), fitxer);
  const ll = D.rutes.slice().sort((a, b) => a.nom.localeCompare(b.nom, L));
  fills(v, titolVista(T('Rutes'), T('{n} rutes del club', { n: D.rutes.length }), imp),
    ll.length ? el('div', { class: 'llista' }, ll.map(r => el('div', { class: 'item clic', onclick: () => obreRuta(r) },
      el('div', { class: 'inicial' }, ic('ruta')),
      el('div', { class: 'cos' }, el('b', {}, r.nom), el('small', {}, nf(r.km, 1) + ' km · +' + nf(r.desn) + ' m · ' + nomTipusRuta(r.tipus)),
        el('div', { class: 'xips', style: 'margin-top:4px' }, barresDificultat(r.km, r.desn, r.tipus), el('span', { class: 'gris2 petit' }, T(XC.dificultat(r.km, r.desn, r.tipus).nom)))),
      perfil(r.punts, true))))
      : el('div', { class: 'buit' }, ic('ruta'), el('p', {}, T('Importa les rutes del club des de Strava, Komoot, Garmin Connect o Wikiloc (exporta-les en GPX).')), el('label', { class: 'b' }, ic('puja'), el('span', {}, T('Importa GPX o TCX')), fitxer.cloneNode())),
    el('p', { class: 'ajuda petit', style: 'margin-top:14px' }, T('També pots arrossegar els fitxers a la finestra.')));
  const fc = v.querySelector('.buit input[type=file]'); if (fc) fc.onchange = fitxer.onchange;
}
function obreRuta(r) {
  const dist = [0]; for (let i = 1; i < r.punts.length; i++) dist.push(dist[i - 1] + XC.distancia(r.punts[i - 1], r.punts[i]));
  const res = XC.resumRuta(r.punts), port = XC.portMesDur(r.punts, dist), dif = XC.dificultat(r.km, r.desn, r.tipus);
  const nom = entrada(r.nom, { maxlength: 80 }), tipus = selector(TIPUS_RUTA(), r.tipus), nota = el('textarea', { rows: 2, maxlength: 500, placeholder: T('Ex.: carretera amb molt de trànsit els diumenges') }, r.nota || '');
  const cos = el('div', {},
    mapa(r.punts),
    perfil(r.punts),
    el('div', { class: 'xifres', style: 'margin-top:12px' },
      xifra(T('Distància'), nf(r.km, 1), 'km', 'ruta'), xifra(T('Desnivell'), '+' + nf(r.desn), 'm', 'muntanya'),
      xifra(T('Alçada màxima'), res.max === null ? '–' : nf(res.max), 'm', 'muntanya'), xifra(T('Dificultat'), T(dif.nom), '', 'copa')),
    port ? el('div', { class: 'avis-quadre' }, ic('muntanya'), el('span', {}, T('Port més dur: {m} m en {k} km ({p}% de mitjana), al km {d}.', { m: nf(port.m), k: nf(port.km, 1), p: nf(port.pct, 1), d: nf(port.des, 0) }))) : null,
    el('div', { class: 'targeta', style: 'background:var(--camp);box-shadow:none' }, el('h3', {}, ic('rellotge'), T('Temps previst per grup')),
      D.grups.map(G => el('div', { class: 'item', style: 'padding:6px 0' }, puntGrup(G), el('div', { class: 'cos' }, G.nom + ' · ' + G.mitjana + ' km/h'), el('b', {}, hores(XC.tempsPrevist(r.km, r.desn, G.mitjana, r.tipus))))),
      r.tipus && r.tipus !== 'carretera' ? el('p', { class: 'ajuda petit', style: 'margin:6px 0 0' }, T('En {m}, la dificultat i el temps compten cada quilòmetre com {f} de carretera.', { m: nomTipusRuta(r.tipus), f: nf(XC.factorModalitat(r.tipus), 1) })) : null),
    MODE_SOCI ? (r.nota ? el('p', { class: 'ajuda' }, r.nota) : null) : el('div', {}, el('div', { class: 'camps dos' }, camp(T('Nom'), nom), camp(T('Tipus'), tipus)), camp(T('Notes'), nota)),
    el('div', { class: 'botons' },
      MODE_SOCI ? null : boto(T('Fes-ne una sortida'), 'sortides', () => { desaCanvis(); f.tanca(null); editaSortida(null, { titol: r.nom, grups: D.grups.map(g => ({ id: g.id, ruta: r.id, km: Math.round(r.km), desn: r.desn, cap: '', escombra: '' })) }); }),
      boto(T('Baixa el GPX'), 'baixa', () => baixa(XC.gpx(r.nom, r.punts), r.nom.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') + '.gpx', 'application/gpx+xml'), 'sec'),
      el('a', { class: 'b sec', href: 'https://www.google.com/maps/dir/?api=1&destination=' + r.punts[0][0] + ',' + r.punts[0][1], target: '_blank', rel: 'noopener' }, ic('lloc'), el('span', {}, T('Com arribar a l\'inici'))),
      MODE_SOCI ? null : boto(T('Esborra'), 'paperera', async () => {
        if (!await confirma(T('Esborra la ruta'), T('Les sortides que la fan servir es quedaran sense recorregut.'), T('Esborra'), true)) return;
        D.rutes = D.rutes.filter(x => x !== r); desa(); f.tanca(null); refresca();
      }, 'perill')));
  const desaCanvis = () => { if (MODE_SOCI) return; r.nom = nom.value.trim() || r.nom; r.tipus = tipus.value; r.nota = nota.value.trim(); desa(); };
  const f = {};
  dialeg(r.nom, cos, [[T('Tanca'), () => { desaCanvis(); return false; }, 'sec']], { ample: true, senseFocus: true, obert: x => { f.tanca = x.tanca; } }).then(() => { desaCanvis(); refresca(); });
}
// arrossegar fitxers a la finestra
window.addEventListener('dragover', e => { if ([...(e.dataTransfer.types || [])].includes('Files')) e.preventDefault(); });
window.addEventListener('drop', e => {
  const fs = [...(e.dataTransfer.files || [])].filter(f => /\.(gpx|tcx)$/i.test(f.name));
  if (!fs.length) return;
  e.preventDefault(); importaRutes(fs).then(() => mostra('rutes'));
});

// ================================================================== SOCIS
let filtreSocis = 'tots', cercaSocis = '';
function pintaSocis() {
  const v = $('#v-socis'), tmp = temporada();
  const ren = XC.renovacions(D, new Date(), mesTmp());
  const filtres = [['tots', T('Tots')], ['llicencia', T('Llicència')], ['renovacions', T('Renovacions')], ['quota', T('Quota pendent')], ['convidats', T('Convidats')], ['baixa', T('De baixa')]];
  const passa = s => {
    if (cercaSocis && !(s.nom + ' ' + (s.telefon || '') + ' ' + (s.llicencia && s.llicencia.num || '')).toLowerCase().includes(cercaSocis.toLowerCase())) return false;
    if (filtreSocis === 'baixa') return s.actiu === false;
    if (s.actiu === false) return false;
    // els col·laboradors i els que no en volen («cap») no necessiten llicència
    if (filtreSocis === 'llicencia') return XC.necessitaLlicencia(s) && XC.estatLlicencia(s) !== 'ok';
    if (filtreSocis === 'renovacions') return XC.necessitaLlicencia(s);
    if (filtreSocis === 'quota') return !XC.quotaPagada(s, tmp);
    return true;
  };
  const ll = D.socis.filter(passa).sort((a, b) => a.nom.localeCompare(b.nom, L));
  if (filtreSocis === 'renovacions') ll.sort((a, b) => (ren.fetes.includes(a) - ren.fetes.includes(b)) || a.nom.localeCompare(b.nom, L));
  const cerca = el('div', { class: 'cerca' }, ic('cerca'), entrada(cercaSocis, { type: 'search', placeholder: T('Cerca per nom, telèfon o llicència') }));
  const inp = cerca.querySelector('input');
  inp.oninput = () => { cercaSocis = inp.value; const p = inp.selectionStart; pintaSocis(); const n = $('#v-socis .cerca input'); n.focus(); n.setSelectionRange(p, p); };
  const csv = el('input', { type: 'file', accept: '.csv,text/csv', hidden: true, onchange: async e => { const f = e.target.files[0]; e.target.value = ''; if (f && f.size > MIDA_MAX) { avis(T('El fitxer és massa gran.')); return; } if (f) importaSocis(await f.text()); } });
  const E = XC.estadistiques(D, tmp, new Date(), mesTmp());
  const seg = el('div', { class: 'segments' }, filtres.map(([k, t]) => el('button', { type: 'button', class: filtreSocis === k ? 'on' : '', onclick: () => { filtreSocis = k; pintaSocis(); } },
    t, k === 'renovacions' && ren.finestra && ren.pendents.length ? ' (' + ren.pendents.length + ')' : '')));
  const titol = titolVista(T('Socis'), T('{n} actius', { n: D.socis.filter(s => s.actiu !== false).length }),
    el('label', { class: 'b sec' }, ic('puja'), el('span', {}, T('Importa CSV')), csv), boto(T('Exporta'), 'baixa', exportaSocis, 'sec'), boto(T('Nou soci'), 'afegeix', () => editaSoci(null)));
  if (filtreSocis === 'convidats') { fills(v, titol, el('div', { class: 'fila', style: 'margin-bottom:12px' }, seg), cosConvidats()); return; }
  fills(v, titol,
  targetaCanvisPendents(),
  el('div', { class: 'fila', style: 'margin-bottom:12px' }, cerca, seg),
  filtreSocis === 'renovacions' ? el('div', { class: 'avis-quadre', style: 'margin-bottom:12px' }, ic('carnet'),
    el('span', {}, T('Llicències de la temporada {t} (han de ser vàlides fins al {d}): {f} renovades, {p} pendents.', { t: nomTmp(ren.temporada), d: new Date(ren.fi + 'T12:00').toLocaleDateString(L), f: ren.fetes.length, p: ren.pendents.length }))) : null,
  ll.length ? el('div', { class: 'llista' }, ll.map(s => {
    const G = grup(s.grup), lc = XC.estatLlicencia(s), q = XC.quotaPagada(s, tmp), e = E.per[s.id], cal = XC.necessitaLlicencia(s), tl = XC.tipusLlicencia(s);
    return el('div', { class: 'item clic', onclick: () => editaSoci(s) }, avatar(s),
      el('div', { class: 'cos' }, el('b', {}, s.nom), el('small', {}, [G ? G.nom : null, e && e.sortides ? T('{k} km · {n} sortides', { k: nf(e.km), n: e.sortides }) : null, s.telefon || null].filter(Boolean).join(' · '))),
      el('div', { class: 'xips' },
        s.tipus && s.tipus !== 'ciclista' ? xip(nomTipusSoci(s.tipus), 'blau') : null,
        XC.esMenor(s) ? xip(T('Menor'), 'blau') : null,
        filtreSocis === 'renovacions' ? (ren.fetes.includes(s) ? xip(T('Renovada'), 'verd', 'fet') : xip(T('Per renovar'), 'taronja'))
          : !cal ? null : lc === 'caducada' ? xip(T('Llicència caducada'), 'vermell') : lc === 'aviat' ? xip(T('Caduca aviat'), 'taronja') : lc === 'cap' ? xip(T('Sense llicència'), '') : null,
        cal && tl === 'targeta' && lc !== 'cap' ? el('span', { title: AVIS_TARGETA() }, xip(T('Targeta Bici'), 'taronja')) : null,
        q ? xip(T('Quota'), 'verd', 'fet') : xip(T('Quota pendent'), 'taronja')));
  })) : el('div', { class: 'buit' }, ic('socis'), el('p', {}, D.socis.length ? T('Cap soci coincideix.') : T('Afegeix els socis del club o importa\'ls d\'un full de càlcul (CSV).')),
    D.socis.length ? null : boto(T('Nou soci'), 'afegeix', () => editaSoci(null))));
}
// el registre de convidats de la temporada: quantes sortides de prova porta cadascú
function cosConvidats() {
  const tmp = temporada(), reg = XC.registreConvidats(D, tmp, mesTmp(), new Date(), limitConvidat());
  return el('div', {},
    el('p', { class: 'ajuda' }, T('Els convidats de les sortides de la temporada {t}. Com a molt {n} sortides de prova (es canvia a «El club»); després, proposa\'ls fer-se socis.', { t: nomTmp(tmp), n: limitConvidat() })),
    reg.length ? el('div', { class: 'llista' }, reg.map(x => el('div', { class: 'item clic', onclick: async () => {
      const r = await dialeg(x.nom, el('div', {}, el('p', { class: 'ajuda' }, [x.tel, nomCobertura(x.cobertura), x.per ? T('convidat per {n}', { n: nomSoci(x.per) }) : null].filter(Boolean).join(' · ')),
        el('p', { class: 'ajuda' }, T('Sortides: {d}', { d: x.dies.map(d => diaCurt(d)).join(', ') }))), [[T('Tanca'), false], [T('Fes-lo soci'), true]]);
      if (r) editaSoci(null, { nom: x.nom, telefon: x.tel });
    } }, el('div', { class: 'inicial' }, inicials(x.nom)),
      el('div', { class: 'cos' }, el('b', {}, x.nom), el('small', {}, [x.tel, x.per ? T('convidat per {n}', { n: nomSoci(x.per) }) : null].filter(Boolean).join(' · '))),
      el('div', { class: 'xips' }, x.cobertura === 'sense' ? xip(T('Sense cobertura'), 'vermell') : null,
        x.alLimit ? xip(T('{n} sortides: proposa-li fer-se soci', { n: x.sortides }), x.passat ? 'vermell' : 'taronja') : xip(T('{n} de {l} sortides de prova', { n: x.sortides, l: limitConvidat() }))))))
      : el('div', { class: 'buit' }, ic('persona'), el('p', {}, T('Encara no hi ha cap convidat aquesta temporada. S\'afegeixen a cada sortida amb «+ Convidat».'))));
}
// la quota de la temporada a Comptes: el moviment de cada soci i temporada (categoria quotes). Torna l'id del moviment o ''.
function movimentQuota(s, t, q) {
  D.comptes = D.comptes || [];
  const i = D.comptes.findIndex(m => m.soci === s.id && m.quota === t);
  if (!q || !(q.import > 0)) { if (i >= 0) D.comptes.splice(i, 1); return ''; }
  const m = i >= 0 ? D.comptes[i] : { id: nouId(), soci: s.id, quota: t, categoria: 'quotes' };
  Object.assign(m, { data: q.data || avuiISO(), concepte: T('Quota {t}: {n}', { t: nomTmp(t), n: s.nom }), categoria: 'quotes', import: Math.round(q.import * 100) / 100,
    nota: (METODES().find(x => x[0] === q.metode) || [, ''])[1] });
  if (i < 0) D.comptes.push(m);
  return m.id;
}
const CONS_TEXT = () => ({ info: T('Ha llegit la informació bàsica de protecció de dades'), salut: T('Dades de salut (per a una urgència)'), fotos: T('Fotos i xarxes socials'), ranq: T('Sortir a la classificació que veuen els socis') });
async function editaSoci(s0, pre) {
  if (!esJunta()) { if (s0) fitxaEmergencia(s0); return; }
  const s = s0 ? JSON.parse(JSON.stringify(s0)) : { id: nouId(), nom: '', tipus: 'ciclista', telefon: '', correu: '', grup: (D.grups[1] || D.grups[0] || {}).id || '', alta: avuiISO(),
    llicencia: { tipus: 'fcc', num: '', federacio: '', caduca: '', club: true }, quotes: {}, talla: '', emergencia: { nom: '', tel: '' }, salut: '', actiu: true, nota: '', foto: '',
    naixement: '', tutors: [], recull: '', consent: {}, ...(pre || {}) };
  const tmp = temporada(), lic = s.llicencia || {};
  const num = entrada(s.num || '', { maxlength: 12 });
  const nom = entrada(s.nom, { maxlength: 80, placeholder: T('Nom i cognoms') }), tel = entrada(s.telefon, { type: 'tel', maxlength: 30 }), cor = entrada(s.correu, { type: 'email', maxlength: 80 });
  const tipus = selector(TIPUS_SOCI(), s.tipus || 'ciclista');
  const gr = selector(D.grups.map(g => [g.id, g.nom + ' · ' + g.mitjana + ' km/h']), s.grup);
  const alta = entrada(s.alta, { type: 'date' }), naix = entrada(s.naixement || '', { type: 'date' });
  const ltip = selector([['', '–']].concat(TIPUS_LLIC()), XC.tipusLlicencia(s));
  const lnum = entrada(lic.num, { maxlength: 30 }), lfed = entrada(lic.federacio, { maxlength: 60, placeholder: T('Ex.: FCC, RFEC, FFC') }), lcad = entrada(lic.caduca, { type: 'date' });
  const lclub = el('input', { type: 'checkbox', checked: lic.club !== false });
  const avisLic = el('div');
  const pintaLic = () => fills(avisLic, ltip.value === 'targeta' ? el('div', { class: 'avis-quadre' }, ic('alerta'), el('span', {}, AVIS_TARGETA()))
    : ltip.value === 'cap' && tipus.value !== 'collaborador' ? el('div', { class: 'avis-quadre vermell' }, ic('alerta'), el('span', {}, T('Sense llicència no té cobertura d\'accidents a les sortides.'))) : null);
  ltip.onchange = pintaLic; pintaLic();
  // quota: {import, data, metode}; en marcar-la es crea el moviment a Comptes (i en desmarcar-la, s'esborra)
  const qv = XC.dadesQuota(s, tmp), preus = config('preus', {});
  const quota = el('input', { type: 'checkbox', checked: !!qv });
  const qimp = entrada(qv && qv.import !== null ? qv.import : (preus[s.tipus || 'ciclista'] || ''), { type: 'number', min: 0, step: '0.01', inputmode: 'decimal' });
  const qdata = entrada((qv && qv.data) || avuiISO(), { type: 'date' }), qmet = selector(METODES(), (qv && qv.metode) || 'transferencia');
  let quotaTocada = false;
  [qimp, qdata, qmet].forEach(x => { x.oninput = x.onchange = () => { quotaTocada = true; }; });
  tipus.onchange = () => { if (!qv && !quotaTocada && preus[tipus.value] !== undefined) qimp.value = preus[tipus.value]; pintaLic(); };
  const qcamps = el('div', { class: 'camps', style: quota.checked ? '' : 'display:none' }, camp(T('Import (€)'), qimp), camp(T('Data'), qdata), camp(T('Mètode'), qmet));
  quota.onchange = () => { qcamps.style.display = quota.checked ? '' : 'none'; quotaTocada = true; };
  const talla = selector([['', '–'], ['XS', 'XS'], ['S', 'S'], ['M', 'M'], ['L', 'L'], ['XL', 'XL'], ['XXL', 'XXL'], ['3XL', '3XL']], s.talla);
  const enom = entrada(s.emergencia && s.emergencia.nom, { maxlength: 60 }), etel = entrada(s.emergencia && s.emergencia.tel, { type: 'tel', maxlength: 30 });
  // consentiments (RGPD): els del club i els que el soci ha donat amb el seu enllaç; mana el més recent
  const C = XC.consentiments(s, D.resp);
  const cons = {};
  const consNode = el('div', {}, XC.CONSENTIMENTS.map(k => {
    const ch = el('input', { type: 'checkbox', checked: C[k].si });
    cons[k] = ch;
    const quan = C[k].quan ? new Date(C[k].quan).toLocaleDateString(L) + (C[k].via === 'soci' ? ' · ' + T('des del seu enllaç') + (C[k].tutor ? ' (' + C[k].tutor + ')' : '') : '') : T('sense data');
    return el('label', { class: 'check' }, ch, el('span', {}, CONS_TEXT()[k], el('small', {}, quan)));
  }));
  const salut = el('textarea', { rows: 2, maxlength: 400, placeholder: T('Al·lèrgies, medicació, grup sanguini...') }, s.salut || '');
  const avisSalut = el('small');
  const pintaSalut = () => {
    salut.disabled = !cons.salut.checked;
    avisSalut.textContent = cons.salut.checked ? T('Dada de salut: no surt mai en els enllaços compartits ni al CSV. Amb el club sincronitzat, la veuen (xifrada) la junta i els caps de grup, per si hi ha una urgència.')
      : s.salut ? T('Falta el consentiment de salut: marca\'l (a «Protecció de dades») o la dada no es podrà canviar. Si el soci el retira, s\'esborra.') : T('Cal el consentiment de salut (a «Protecció de dades») per apuntar-la.');
  };
  cons.salut.addEventListener('change', pintaSalut); pintaSalut();
  // menors: naixement, tutors, qui el pot recollir i l'autorització del tutor (per temporada)
  const tutors = [0, 1].map(i => { const t = (s.tutors || [])[i] || {}; return { nom: entrada(t.nom, { maxlength: 60 }), tel: entrada(t.tel, { type: 'tel', maxlength: 30 }), cor: entrada(t.correu, { type: 'email', maxlength: 80 }) }; });
  const recull = entrada(s.recull || '', { maxlength: 160, placeholder: T('Ex.: la mare, l\'avi Joan o ell sol') });
  const edatT = el('small', { class: 'gris' });
  const menorNode = el('div');
  const pintaMenor = () => {
    const e = XC.edat(naix.value), menor = e !== null && e < 18;
    edatT.textContent = e === null ? '' : T('{n} anys', { n: e }) + (menor ? ' · ' + T('Menor') : '');
    menorNode.style.display = menor ? '' : 'none';
    consNode.querySelectorAll('small.tutor').forEach(x => x.remove());
    if (e !== null && e < 14) consNode.prepend(el('small', { class: 'tutor gris', style: 'display:block;margin-bottom:6px' }, T('Té menys de 14 anys: els consentiments els dona el tutor.')));
  };
  naix.onchange = pintaMenor;
  const autor = s0 ? autoritzacioDe(s0.id, tmp) : null;
  fills(menorNode, el('h2', {}, ic('persona'), T('Menor: tutors i autorització')),
    tutors.map((t, i) => el('div', { class: 'camps' }, camp(T('Tutor {n}', { n: i + 1 }), t.nom), camp(T('Telèfon'), t.tel), camp(T('Correu'), t.cor))),
    camp(T('Qui el pot recollir'), recull),
    el('p', { class: 'ajuda' }, autor ? T('Autorització del tutor {t}: signada el {d}.', { t: nomTmp(tmp), d: new Date(autor.quan).toLocaleDateString(L) }) + (autor.per ? ' ' + T('presencial, recollida per {u}', { u: autor.per }) : '')
      : T('Falta l\'autorització del tutor per a la temporada {t}.', { t: nomTmp(tmp) })),
    s0 && !autor ? el('div', { class: 'botons' }, boto(T('Signa l\'autorització'), 'llapis', async () => { const f = await signaAutoritzacio(s0); if (f) avis(T('Autorització desada.')); }, 'sec petit')) : null);
  // baixa: data i motiu
  const actiu = el('input', { type: 'checkbox', checked: s.actiu !== false });
  const bdata = entrada((s.baixa && s.baixa.data) || avuiISO(), { type: 'date' }), bmotiu = selector([['', '–'], ['voluntaria', T('Voluntària')], ['impagament', T('Impagament')], ['trasllat', T('Canvi de club o de poble')], ['salut', T('Salut')], ['altres', T('Altres')]], (s.baixa && s.baixa.motiu) || '');
  const bnota = entrada((s.baixa && s.baixa.nota) || '', { maxlength: 120, placeholder: T('Detalls (opcional)') });
  const baixaNode = el('div', { class: 'camps', style: actiu.checked ? 'display:none' : '' }, camp(T('Data de baixa'), bdata), camp(T('Motiu'), bmotiu), camp(T('Detalls'), bnota));
  actiu.onchange = () => { baixaNode.style.display = actiu.checked ? 'none' : ''; };
  const nota = el('textarea', { rows: 2, maxlength: 500 }, s.nota || '');
  const sepa = GX ? GX.campsSepa(s) : null;   // IBAN i mandat (privats)
  let foto = s.foto || '';
  const fav = avatar(s); fav.style.width = fav.style.height = '64px';
  const ffoto = el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { foto = await llegeixImatge(f, 200); fav.textContent = ''; fav.style.backgroundImage = 'url("' + foto + '")'; } catch (err) { avis(T('No s\'ha pogut obrir la imatge.')); }
  } });
  const E = XC.estadistiques(D, tmp, new Date(), mesTmp()).per[s.id];
  const cos = el('div', {},
    el('div', { class: 'fila', style: 'margin-bottom:12px;gap:14px' }, fav, el('label', { class: 'b sec petit' }, ic('puja'), el('span', {}, T('Foto')), ffoto),
      E && E.sortides ? el('span', { class: 'gris petit' }, T('{k} km · {n} sortides', { k: nf(E.km), n: E.sortides }) + ' (' + nomTmp(tmp) + ')') : null),
    el('div', { class: 'camps dos' }, camp(T('Nom'), nom), camp(T('Tipus de soci'), tipus), camp(T('Telèfon'), tel), camp(T('Correu'), cor), camp(T('Grup habitual'), gr),
      camp(T('Data de naixement'), naix, edatT)),
    el('h2', {}, ic('carnet'), T('Llicència')),
    el('div', { class: 'camps' }, camp(T('Tipus de llicència'), ltip), camp(T('Número de llicència'), lnum), camp(T('Federació'), lfed), camp(T('Caduca el'), lcad)),
    el('label', { class: 'check' }, lclub, el('span', {}, T('Tramitada pel club'))), avisLic,
    el('h2', {}, ic('euro'), T('Soci i quota')),
    el('div', { class: 'camps' }, camp(T('Número de soci'), num), camp(T('Data d\'alta'), alta), camp(T('Talla d\'equipació'), talla)),
    el('label', { class: 'check' }, quota, el('span', {}, T('Quota del {t} pagada', { t: nomTmp(tmp) }), el('small', {}, T('En marcar-la es crea l\'ingrés a Comptes (categoria Quotes); si la desmarques, s\'esborra.')))), qcamps,
    sepa ? sepa.node : null,
    el('h2', {}, ic('cor'), T('Emergències')),
    el('div', { class: 'camps dos' }, camp(T('Contacte d\'emergència'), enom), camp(T('Telèfon d\'emergència'), etel)),
    camp(T('Informació mèdica'), salut, avisSalut),
    menorNode,
    el('h2', {}, ic('cadenat'), T('Protecció de dades')), consNode,
    el('div', { class: 'botons' }, boto(T('Llegeix la clàusula'), 'info', () => dialeg(T('Protecció de dades'), el('p', { class: 'ajuda', style: 'white-space:pre-wrap' }, clausula()), [[T('Tanca'), false]]), 'pla petit')),
    el('label', { class: 'check' }, actiu, el('span', {}, T('Soci actiu'), el('small', {}, T('Els socis de baixa no surten a les llistes però es conserven els seus quilòmetres.')))), baixaNode,
    camp(T('Notes'), nota),
    s0 ? el('div', { class: 'botons' }, boto(T('Fitxa d\'emergència'), 'cor', () => fitxaEmergencia(s0), 'sec'), boto(T('Carnet'), 'carnet', () => mostraCarnet(s0), 'sec'),
      S && esJunta() ? boto(T('Enllaç del soci'), 'comparteix', () => enllacosSocis(s0), 'sec') : null,
      boto(T('Esborra el soci'), 'paperera', async () => {
        if (!await confirma(T('Esborra el soci'), T('S\'esborrarà {n} i la seva assistència a les sortides. Si només ha plegat, millor desmarca «Soci actiu».', { n: s0.nom }), T('Esborra'), true)) return;
        D.socis = D.socis.filter(x => x !== s0);
        for (const x of D.sortides) { delete (x.apuntats || {})[s0.id]; delete (x.assistencia || {})[s0.id]; }
        desa(); document.querySelector('.dialeg-fons')?.tanca(null); refresca();
        retiraEnllacosDe(s0.id);
      }, 'perill')) : null);
  pintaMenor();
  const ok = await dialeg(s0 ? s0.nom : T('Nou soci'), cos, [[T('Cancel·la'), false], [T('Desa'), () => !nom.value.trim() ? (avis(T('Posa el nom.')), undefined) : sepa && !sepa.valida() ? undefined : true]], { ample: true });
  if (!ok) return;
  const ara = Date.now(), qui = S ? (S.nom || S.login) : (D.club.nom || T('el club'));
  // consentiments: només els que han canviat (amb la data d'ara)
  const consent = { ...(s.consent || {}) };
  for (const k of XC.CONSENTIMENTS) if (cons[k].checked !== C[k].si) consent[k] = { si: cons[k].checked, quan: ara, per: qui, ...(XC.menor14({ naixement: naix.value }) ? { tutor: true } : {}) };
  // la salut: amb consentiment es pot canviar; si se'l retira, s'esborra
  let sal = s.salut || '';
  if (cons.salut.checked) sal = salut.value.trim(); else if (C.salut.si) sal = '';
  Object.assign(s, { num: num.value.trim(), nom: nom.value.trim(), tipus: tipus.value, telefon: tel.value.trim(), correu: cor.value.trim(), grup: gr.value, alta: alta.value, naixement: naix.value,
    llicencia: { tipus: ltip.value, num: lnum.value.trim(), federacio: lfed.value.trim(), caduca: lcad.value, club: lclub.checked }, talla: talla.value,
    emergencia: { nom: enom.value.trim(), tel: etel.value.trim() }, salut: sal, actiu: actiu.checked, nota: nota.value.trim(), foto, consent,
    tutors: tutors.map(t => ({ nom: t.nom.value.trim(), tel: t.tel.value.trim(), correu: t.cor.value.trim() })).filter(t => t.nom || t.tel || t.correu), recull: recull.value.trim() });
  if (s.naixement && !XC.esMenor(s)) { s.tutors = []; delete s.recull; }
  if (!actiu.checked) s.baixa = { data: bdata.value || avuiISO(), motiu: bmotiu.value, nota: bnota.value.trim() }; else delete s.baixa;
  // la quota d'aquesta temporada
  s.quotes = s.quotes || {};
  const vella = s.quotes[tmp];
  if (!quota.checked) { delete s.quotes[tmp]; movimentQuota(s, tmp, null); }
  else if (!(vella === true && !quotaTocada)) {   // una quota d'abans (true) que no s'ha tocat es deixa com era (sense moviment nou)
    const q = { import: qimp.value === '' ? 0 : Math.max(0, +qimp.value || 0), data: qdata.value || avuiISO(), metode: qmet.value };
    q.mov = movimentQuota(s, tmp, q);
    s.quotes[tmp] = q;
  }
  if (sepa) sepa.aplica(s, s0);
  if (s0) Object.assign(s0, s); else D.socis.push(s);
  desa(); refresca();
  // de baixa: fora els seus enllaços (i amb ells, les subscripcions d'avisos)
  if (s.actiu === false) retiraEnllacosDe(s.id);
}
// retira els enllaços d'un soci al servidor del club; si ara no es pot (sense connexió), es torna a provar en sincronitzar
async function retiraEnllacosDe(sid) {
  if (!S || !esJunta()) return;
  S.perRetirar = [...new Set([...(S.perRetirar || []), sid])];
  if (S.enllacos) delete S.enllacos[sid];
  await desaS();
  await retiraPendents();
}
async function retiraPendents() {
  if (!S || !esJunta() || !(S.perRetirar || []).length) return;
  for (const sid of [...S.perRetirar]) {
    try { await XSinc.retiraEnllacos(S, sid); S.perRetirar = S.perRetirar.filter(x => x !== sid); } catch (e) { if (e.estat !== 403) break; S.perRetirar = S.perRetirar.filter(x => x !== sid); }
  }
  await desaS();
}
// la pòlissa del soci (pel tipus de llicència) -> {nom, tel, num, dies, ...} o null
const polissa = s => XC.polissaDe(D.club.polisses, XC.tipusLlicencia(s));
function fitxaEmergencia(s) {
  const tel = (t, cls) => t ? el('a', { class: 'b ' + (cls || 'gran') + ' ample', href: 'tel:' + t.replace(/[^\d+]/g, '') }, ic('telefon'), el('span', {}, t)) : null;
  const p = polissa(s), C = XC.consentiments(s, D.resp), menor = XC.esMenor(s);
  // la salut surt si hi ha consentiment (o si és d'abans de la 1.2.0 i ningú no l'ha retirat)
  const salut = s.salut && !(C.salut.quan && !C.salut.si);
  dialeg(T('Fitxa d\'emergència'), el('div', {},
    el('div', { class: 'fila', style: 'gap:14px;margin-bottom:14px' }, avatar(s), el('div', {}, el('b', { style: 'font-size:1.2rem' }, s.nom),
      el('div', { class: 'gris' }, [s.llicencia && s.llicencia.num ? T('Llicència {n}', { n: s.llicencia.num }) : '', nomTipusLlic(XC.tipusLlicencia(s)), menor ? T('Menor') + ' (' + T('{n} anys', { n: XC.edat(s.naixement) }) + ')' : ''].filter(Boolean).join(' · ')))),
    s.emergencia && s.emergencia.tel ? el('div', {}, el('div', { class: 'etiq' }, T('Avisa: {n}', { n: s.emergencia.nom || '' })), tel(s.emergencia.tel)) : el('p', { class: 'avis-quadre' }, ic('alerta'), el('span', {}, T('No té contacte d\'emergència.'))),
    menor ? (s.tutors || []).filter(t => t.tel).map(t => el('div', { style: 'margin-top:10px' }, el('div', { class: 'etiq' }, T('Tutor: {n}', { n: t.nom || '' })), tel(t.tel, 'sec'))) : null,
    salut ? el('div', { class: 'targeta', style: 'margin-top:14px;background:var(--camp)' }, el('div', { class: 'etiq' }, T('Informació mèdica')), el('p', { style: 'white-space:pre-wrap;margin:0' }, s.salut)) : null,
    el('div', { style: 'margin-top:14px' }, el('a', { class: 'b sos ample', href: 'tel:112' }, ic('telefon'), el('span', {}, T('Truca al 112')))),
    el('div', { style: 'margin-top:12px' }, el('div', { class: 'etiq' }, T('Assistència de l\'assegurança (no urgent)')),
      p && p.tel ? tel(p.tel, 'sec') : el('p', { class: 'ajuda petit' }, T('Posa el telèfon d\'assistència de la pòlissa a «El club» → Assegurances.')),
      el('p', { class: 'ajuda petit', style: 'margin:6px 0 0' }, [p ? p.nom + (p.num ? ' · ' + T('pòlissa {n}', { n: p.num }) : '') : null, s.llicencia && s.llicencia.num ? T('Llicència {n}', { n: s.llicencia.num }) : null,
        XC.tipusLlicencia(s) === 'targeta' ? AVIS_TARGETA() : null].filter(Boolean).join(' · ')))), [[T('Tanca'), false]]);
}
// CSV: mai la salut ni les dades dels menors (naixement, tutors)
const CAPS_CSV = ['nom', 'tipus', 'telefon', 'correu', 'grup', 'tipus_llicencia', 'llicencia', 'federacio', 'caducitat', 'quota', 'talla', 'contacte_emergencia', 'telefon_emergencia', 'alta', 'actiu', 'baixa'];
function exportaSocis() {
  const tmp = temporada();
  const files = [CAPS_CSV].concat(D.socis.map(s => [s.nom, nomTipusSoci(s.tipus), s.telefon, s.correu, (grup(s.grup) || {}).nom || '', nomTipusLlic(XC.tipusLlicencia(s)), s.llicencia && s.llicencia.num, s.llicencia && s.llicencia.federacio,
    s.llicencia && s.llicencia.caduca, XC.quotaPagada(s, tmp) ? T('sí') : T('no'), s.talla, s.emergencia && s.emergencia.nom, s.emergencia && s.emergencia.tel, s.alta, s.actiu === false ? T('no') : T('sí'),
    s.actiu === false && s.baixa ? s.baixa.data : '']));
  baixa(XC.csv(files), 'socis-' + avuiISO() + '.csv', 'text/csv');
  avis(T('La informació mèdica i les dades dels menors no s\'exporten.'));
}
async function importaSocis(text) {
  const files = XC.llegeixCsv(text);
  if (files.length < 2) { avis(T('El fitxer és buit.')); return; }
  const cap = files[0].map(c => c.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z_]/g, ''));
  const col = (...noms) => cap.findIndex(c => noms.some(n => c.startsWith(n)));
  const iNom = col('nom', 'name', 'nombre'), iTel = col('telefon', 'phone', 'mobil', 'movil'), iCor = col('correu', 'email', 'mail', 'correo'), iGr = col('grup', 'group', 'grupo');
  const iLl = col('llicencia', 'licencia', 'license', 'licence'), iFed = col('federacio', 'federacion'), iCad = col('caducitat', 'caducidad', 'expir'), iQ = col('quota', 'cuota', 'fee');
  const iTa = col('talla', 'size'), iEn = col('contacte', 'contacto', 'emergency'), iEt = col('telefon_emergencia', 'telefono_emergencia', 'emergency_phone'), iAl = col('alta');
  if (iNom < 0) { avis(T('Cal una columna «nom».')); return; }
  const v = (f, i) => (i >= 0 ? (f[i] || '').trim() : '');
  const data = t => { const m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/); return m ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : ''; };
  const nous = files.slice(1).filter(f => v(f, iNom)).map(f => {
    const G = D.grups.find(g => g.nom.toLowerCase() === v(f, iGr).toLowerCase() || g.id === v(f, iGr).toLowerCase());
    return { id: nouId(), nom: v(f, iNom), telefon: v(f, iTel), correu: v(f, iCor), grup: G ? G.id : (D.grups[1] || D.grups[0] || {}).id, alta: data(v(f, iAl)) || avuiISO(),
      llicencia: { num: v(f, iLl), federacio: v(f, iFed), caduca: data(v(f, iCad)) }, quotes: /^(si|sí|yes|oui|1|x|pagada)$/i.test(v(f, iQ)) ? { [temporada()]: true } : {},
      talla: v(f, iTa).toUpperCase(), emergencia: { nom: v(f, iEn), tel: v(f, iEt) }, salut: '', actiu: true, nota: '', foto: '' };
  });
  const repetits = nous.filter(n => D.socis.some(s => s.nom.toLowerCase() === n.nom.toLowerCase()));
  if (!await confirma(T('Importa socis'), T('S\'afegiran {n} socis.', { n: nous.length - repetits.length }) + (repetits.length ? ' ' + T('{r} ja hi eren i no es tocaran.', { r: repetits.length }) : ''), T('Importa'))) return;
  D.socis.push(...nous.filter(n => !repetits.includes(n))); desa(); refresca();
}

// ================================================================== CLASSIFICACIÓ
let ordreRanq = 'km', tempRanq = null;
function pintaRanquing() {
  const v = $('#v-ranquing');
  const anys = [...new Set(D.sortides.map(s => temporada(s.dia)).concat([temporada()]))].sort().reverse();
  tempRanq = tempRanq && anys.includes(tempRanq) ? tempRanq : temporada();
  const E = XC.estadistiques(D, tempRanq, new Date(), mesTmp());
  const ll = E.ranquing.slice().sort((a, b) => (b[ordreRanq] - a[ordreRanq]) || (b.km - a.km));
  const tSel = selector(anys.map(a => [a, nomTmp(a)]), tempRanq); tSel.style.width = 'auto'; tSel.onchange = () => { tempRanq = tSel.value; pintaRanquing(); };
  const obj = entrada(D.repte, { type: 'number', min: 0, step: 100, style: 'width:120px' });
  obj.onchange = () => { D.repte = Math.max(0, +obj.value || 0); desa(); };
  const nCons = D.socis.filter(x => XC.consent(x, D.resp, 'ranq')).length;
  fills(v, titolVista(T('Classificació'), T('Temporada {t}', { t: nomTmp(tempRanq) }), tSel),
    el('p', { class: 'ajuda petit' }, D.club.ranqPublic === false ? T('Els socis no la veuen al seu enllaç (es pot activar a «El club»).')
      : T('Al seu enllaç, els socis només hi veuen els que han consentit sortir-hi ({n}).', { n: nCons })),
    el('div', { class: 'xifres' }, xifra(T('Km del club'), nf(E.kmClub), 'km', 'ruta'), xifra(T('Sortides fetes'), nf(E.fetes), '', 'sortides'),
      xifra(T('Ciclistes'), nf(E.ranquing.length), '', 'socis'), xifra(T('Mitjana per sortida'), nf(E.mitjana, 1), '', 'bici')),
    el('div', { class: 'segments', style: 'margin-bottom:12px' }, [['km', T('Quilòmetres')], ['sortides', T('Sortides')], ['desn', T('Desnivell')]].map(([k, t]) =>
      el('button', { type: 'button', class: ordreRanq === k ? 'on' : '', onclick: () => { ordreRanq = k; pintaRanquing(); } }, t))),
    ll.length ? el('div', { class: 'taula-emb' }, el('table', { class: 'taula' },
      el('thead', {}, el('tr', {}, el('th', {}, '#'), el('th', {}, T('Soci')), el('th', {}, T('Km')), el('th', {}, T('Sortides')), el('th', {}, T('Desnivell')))),
      el('tbody', {}, ll.map((r, i) => el('tr', {},
        el('td', { class: 'pos' }, i < 3 ? el('span', { class: 'medalla m' + (i + 1) }, i + 1) : i + 1),
        el('td', { class: 'nom' }, nomSoci(r.id)), el('td', {}, nf(r.km)), el('td', {}, nf(r.sortides)), el('td', {}, nf(r.desn) + ' m'))))))
      : el('div', { class: 'buit' }, ic('copa'), el('p', {}, T('Passa llista a les sortides i aquí sortiran els quilòmetres de cadascú.'))),
    el('h2', {}, ic('copa'), T('Repte del mes')),
    el('div', { class: 'targeta' }, el('p', { class: 'ajuda' }, T('Un objectiu de quilòmetres entre tots els socis cada mes. Motiva i fa venir gent a les sortides.')),
      el('div', { class: 'fila' }, el('span', {}, T('Objectiu')), obj, el('span', { class: 'gris' }, T('km al mes')))));
}

// ================================================================== EQUIPACIÓ
function pintaEquipacio() {
  const v = $('#v-equipacio');
  const totals = {};
  let cobrat = 0, pendent = 0;
  for (const c of D.comandes) {
    const k = c.peca + ' · ' + c.talla; totals[k] = (totals[k] || 0) + (+c.quantitat || 1);
    const imp = (+c.preu || 0) * (+c.quantitat || 1); if (c.pagat) cobrat += imp; else pendent += imp;
  }
  const eur = x => new Intl.NumberFormat(L, { style: 'currency', currency: 'EUR' }).format(x);
  fills(v, titolVista(T('Equipació'), T('Comandes de roba del club'),
    D.comandes.length ? boto(T('Exporta'), 'baixa', () => baixa(XC.csv([[T('Soci'), T('Peça'), T('Talla'), T('Quantitat'), T('Preu'), T('Pagat'), T('Lliurat')]].concat(
      D.comandes.map(c => [nomSoci(c.soci) || c.nom, c.peca, c.talla, c.quantitat, c.preu, c.pagat ? T('sí') : T('no'), c.lliurat ? T('sí') : T('no')]))), 'comandes-' + avuiISO() + '.csv', 'text/csv'), 'sec') : null,
    boto(T('Nova comanda'), 'afegeix', () => editaComanda(null))),
  D.comandes.length ? el('div', {},
    el('div', { class: 'xifres' }, xifra(T('Peces'), nf(Object.values(totals).reduce((a, b) => a + b, 0)), '', 'samarreta'), xifra(T('Cobrat'), eur(cobrat), '', 'euro'), xifra(T('Pendent'), eur(pendent), '', 'euro')),
    el('div', { class: 'graella' },
      el('div', { class: 'targeta' }, el('h3', {}, ic('llista'), T('Per demanar al proveïdor')),
        Object.entries(totals).sort().map(([k, n]) => el('div', { class: 'item', style: 'padding:6px 0' }, el('div', { class: 'cos' }, k), el('b', {}, '× ' + n)))),
      el('div', { class: 'llista' }, D.comandes.map(c => el('div', { class: 'item clic', onclick: () => editaComanda(c) },
        el('div', { class: 'cos' }, el('b', {}, nomSoci(c.soci) || c.nom || '?'), el('small', {}, (c.quantitat || 1) + ' × ' + c.peca + ' · ' + c.talla + (c.preu ? ' · ' + eur(c.preu * (c.quantitat || 1)) : ''))),
        el('div', { class: 'xips' }, c.pagat ? xip(T('Pagat'), 'verd') : xip(T('Pendent'), 'taronja'), c.lliurat ? xip(T('Lliurat'), 'blau') : null))))))
    : el('div', { class: 'buit' }, ic('samarreta'), el('p', {}, T('Apunta qui vol cada peça i quina talla, i sabràs què has de demanar al proveïdor i qui ha pagat.')), boto(T('Nova comanda'), 'afegeix', () => editaComanda(null))));
}
async function editaComanda(c0) {
  const c = c0 || { id: nouId(), soci: '', nom: '', peca: '', talla: 'M', quantitat: 1, preu: '', pagat: false, lliurat: false };
  const sociSel = selector([['', '–']].concat(D.socis.filter(s => s.actiu !== false).sort((a, b) => a.nom.localeCompare(b.nom, L)).map(s => [s.id, s.nom])), c.soci);
  const peces = [T('Mallot'), T('Culot'), T('Culot llarg'), T('Jaqueta'), T('Armilla'), T('Maneguins'), T('Mitjons'), T('Guants')];
  const peca = entrada(c.peca || peces[0], { list: 'peces', maxlength: 40 });
  const talla = selector(['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'].map(t => [t, t]), c.talla);
  sociSel.onchange = () => { const s = soci(sociSel.value); if (s && s.talla) talla.value = s.talla; };
  const q = entrada(c.quantitat, { type: 'number', min: 1, max: 20 }), preu = entrada(c.preu, { type: 'number', min: 0, step: 0.5, inputmode: 'decimal' });
  const pagat = el('input', { type: 'checkbox', checked: c.pagat }), lliurat = el('input', { type: 'checkbox', checked: c.lliurat });
  const cos = el('div', {}, el('datalist', { id: 'peces' }, peces.map(p => el('option', { value: p }))),
    el('div', { class: 'camps dos' }, camp(T('Soci'), sociSel), camp(T('Peça'), peca), camp(T('Talla'), talla), camp(T('Quantitat'), q), camp(T('Preu per peça (€)'), preu)),
    el('label', { class: 'check' }, pagat, el('span', {}, T('Pagat'))), el('label', { class: 'check' }, lliurat, el('span', {}, T('Lliurat'))));
  const r = await dialeg(c0 ? T('Comanda') : T('Nova comanda'), cos, [[T('Cancel·la'), false]].concat(c0 ? [[T('Esborra'), 'esborra', 'perill']] : []).concat([[T('Desa'), true]]));
  if (r === 'esborra') { D.comandes = D.comandes.filter(x => x !== c0); desa(); refresca(); return; }
  if (!r) return;
  Object.assign(c, { soci: sociSel.value, peca: peca.value.trim() || peces[0], talla: talla.value, quantitat: Math.max(1, +q.value || 1), preu: +preu.value || 0, pagat: pagat.checked, lliurat: lliurat.checked });
  if (!c0) D.comandes.push(c);
  desa(); refresca();
}

// ================================================================== SEGURETAT
let revisat = new Set();
function pintaSeguretat() {
  const v = $('#v-seguretat');
  const rev = REVISIO();
  const fitxes = D.socis.filter(s => s.actiu !== false).sort((a, b) => a.nom.localeCompare(b.nom, L));
  fills(v, titolVista(T('Seguretat'), T('Normes del grup, revisió i què fer si hi ha un accident')),
    el('div', { class: 'graella' },
      el('div', { class: 'targeta destaca' }, el('h3', {}, ic('alerta'), T('Si hi ha un accident')),
        el('div', { class: 'pas' }, el('span', { class: 'lletra' }, 'P'), el('div', {}, el('b', {}, T('Protegeix')), el('p', {}, T('Atura el grup, senyalitza la zona i treu la gent de la calçada. No moguis el ferit si no hi ha perill.')))),
        el('div', { class: 'pas' }, el('span', { class: 'lletra' }, 'A'), el('div', {}, el('b', {}, T('Avisa')), el('p', {}, T('Truca al 112: digues on sou (carretera i quilòmetre, o la ubicació del mòbil), què ha passat i quants ferits hi ha.')),
          el('p', {}, T('Si no és una urgència vital, truca primer a l\'asseguradora de la llicència: et dirà a quin centre concertat anar (si no, l\'assistència pot no quedar coberta).')))),
        el('div', { class: 'pas' }, el('span', { class: 'lletra' }, 'S'), el('div', {}, el('b', {}, T('Socorre')), el('p', {}, T('Si respira, no li treguis el casc. Abriga\'l i no li donis res per beure. Busca la seva fitxa d\'emergència.')))),
        el('div', { class: 'botons' }, el('a', { class: 'b sos', href: 'tel:112' }, ic('telefon'), el('span', {}, T('Truca al 112'))),
          fitxes.length ? boto(T('Fitxes d\'emergència'), 'cor', triaFitxa, 'sec') : null)),
      el('div', { class: 'targeta' }, el('h3', {}, ic('llista'), T('Revisió abans de sortir')),
        el('div', { class: 'revisio' }, rev.map((t, i) => {
          const c = el('input', { type: 'checkbox', checked: revisat.has(i) });
          const l = el('label', { class: 'check' + (revisat.has(i) ? ' fet' : '') }, c, el('span', {}, t));
          c.onchange = () => { if (c.checked) revisat.add(i); else revisat.delete(i); l.classList.toggle('fet', c.checked); if (revisat.size === rev.length) avis(T('Tot a punt. Bona sortida!')); };
          return l;
        })),
        el('div', { class: 'botons' }, boto(T('Torna a començar'), 'desfes', () => { revisat = new Set(); pintaSeguretat(); }, 'pla petit'))),
      el('div', { class: 'targeta' }, el('h3', {}, ic('escut'), T('Normes del grup')),
        el('ol', { class: 'normes' }, (D.normes || []).map(n => el('li', {}, n))),
        el('div', { class: 'botons' }, esJunta() ? boto(T('Edita les normes'), 'llapis', editaNormes, 'sec petit') : null, boto(T('Comparteix'), 'comparteix', () => comparteixText(T('Normes del grup'), (D.club.nom ? D.club.nom + ' · ' : '') + T('Normes del grup') + '\n\n' + D.normes.map((n, i) => (i + 1) + '. ' + n).join('\n')), 'pla petit'))),
      targetaAccidents(),
      targetaSignatures(),
      el('div', { class: 'targeta' }, el('h3', {}, ic('bici'), T('Senyals del grup')),
        [[T('Mà avall, a un costat'), T('Forat, pedres o obstacle a terra')], [T('Braç estirat'), T('Gir a aquella banda')], [T('Mà oberta amunt'), T('Aturada o frenada')],
          [T('Palmell avall, movent-lo amunt i avall'), T('Reduïm')],
          [T('Mà a l\'esquena assenyalant un costat'), T('Aparta\'t: obstacle en aquest costat')], [T('«Cotxe!»'), T('Vehicle que ve: fila d\'un')], [T('Colze movent-se'), T('Relleu: passa al davant')],
          [T('Braç amunt'), T('Punxada o problema mecànic')]].map(([a, b]) =>
          el('div', { class: 'item', style: 'padding:8px 0' }, el('div', { class: 'cos' }, el('b', {}, a), el('small', {}, b)))))));
}
async function triaFitxa() {
  const cerca = entrada('', { type: 'search', placeholder: T('Cerca un soci') });
  const ll = el('div', { class: 'llista', style: 'box-shadow:none;background:var(--camp);max-height:55vh;overflow:auto' });
  const pinta = () => fills(ll, D.socis.filter(s => s.actiu !== false && s.nom.toLowerCase().includes(cerca.value.toLowerCase())).sort((a, b) => a.nom.localeCompare(b.nom, L)).map(s =>
    el('div', { class: 'item clic', onclick: () => { document.querySelector('.dialeg-fons')?.tanca(null); fitxaEmergencia(s); } }, avatar(s), el('div', { class: 'cos' }, el('b', {}, s.nom), el('small', {}, s.emergencia && s.emergencia.tel ? s.emergencia.nom + ' · ' + s.emergencia.tel : T('Sense contacte d\'emergència'))))));
  cerca.oninput = pinta; pinta();
  dialeg(T('Fitxes d\'emergència'), el('div', {}, cerca, el('div', { style: 'height:10px' }), ll), [[T('Tanca'), false]]);
}
async function editaNormes() {
  const t = el('textarea', { rows: 12 }, (D.normes || []).join('\n'));
  const r = await dialeg(T('Normes del grup'), camp(T('Una norma per línia'), t), [[T('Per defecte'), 'def', 'pla'], [T('Cancel·la'), false], [T('Desa'), true]]);
  if (r === 'def') D.normes = NORMES(); else if (r) D.normes = t.value.split('\n').map(x => x.trim()).filter(Boolean); else return;
  desa(); pintaSeguretat();
}

// ================================================================== EL CLUB
function pintaClub() {
  const v = $('#v-club'), c = D.club;
  const nom = entrada(c.nom, { maxlength: 80, placeholder: T('Ex.: Club Ciclista Xoriguer') }), sigles = entrada(c.sigles, { maxlength: 6, placeholder: T('Ex.: CCX') });
  const poble = entrada(c.poble, { maxlength: 80, placeholder: T('Ex.: Vic') }), trobada = entrada(c.trobada, { maxlength: 120, placeholder: T('Ex.: Plaça Major') });
  const hora = entrada(c.hora, { type: 'time' }), web = entrada(c.web, { type: 'url', maxlength: 120, placeholder: 'https://' }), correu = entrada(c.correu, { type: 'email', maxlength: 80 }), tel = entrada(c.telefon, { type: 'tel', maxlength: 30 });
  const coords = el('small', {}, c.lat !== null && c.lat !== undefined ? T('Temps previst per a {p} ({a}, {b}).', { p: c.poble, a: c.lat.toFixed(3), b: c.lon.toFixed(3) }) : T('Escriu la població i prem «Cerca» perquè l\'app pugui mirar el temps previst.'));
  const logo = el('div', { class: 'escut', style: 'width:72px;height:72px;border-radius:18px;background:var(--fons3) center/cover;display:grid;place-items:center;font:800 1.4rem var(--xm-titol);color:var(--taronja);box-shadow:0 4px 0 #18212F' }, c.logo ? '' : (c.sigles || 'C'));
  if (c.logo) logo.style.backgroundImage = 'url("' + c.logo + '")';
  const flogo = el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { c.logo = await llegeixImatge(f, 256); desa(); refresca(); } catch (err) { avis(T('No s\'ha pogut obrir la imatge.')); }
  } });
  const desaClub = () => {
    Object.assign(c, { nom: nom.value.trim(), sigles: sigles.value.trim().toUpperCase(), trobada: trobada.value.trim(), hora: hora.value || '08:00', web: web.value.trim(), correu: correu.value.trim(), telefon: tel.value.trim() });
    if (poble.value.trim() !== c.poble) { c.poble = poble.value.trim(); c.lat = c.lon = null; }
    desa(); pintaMenuClub();
  };
  [nom, sigles, trobada, hora, web, correu, tel, poble].forEach(i => { i.onchange = desaClub; });
  const cercaPoble = async () => {
    desaClub();
    if (!c.poble) { avis(T('Escriu la població.')); return; }
    try {
      const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=5&language=' + L + '&name=' + encodeURIComponent(c.poble));
      const res = (await r.json()).results || [];
      if (!res.length) { avis(T('No s\'ha trobat cap població amb aquest nom.')); return; }
      let tria = res[0];
      if (res.length > 1) {
        const sel = selector(res.map((x, i) => [i, [x.name, x.admin2 || x.admin1, x.country].filter(Boolean).join(', ')]), 0);
        const ok = await dialeg(T('Quina és?'), sel, [[T('Cancel·la'), false], [T('Tria'), true]]);
        if (!ok) return; tria = res[+sel.value];
      }
      c.lat = tria.latitude; c.lon = tria.longitude; desa(); pintaClub(); avis(T('Població desada.'));
    } catch (e) { avis(T('No s\'ha pogut cercar: cal connexió.')); }
  };
  fills(v, titolVista(T('El club'), T('Fitxa, grups i punt de trobada')),
    el('div', { class: 'graella' },
      el('div', { class: 'targeta' }, el('h3', {}, ic('club'), T('Fitxa del club')),
        el('div', { class: 'fila', style: 'gap:14px;margin-bottom:14px' }, logo, el('label', { class: 'b sec petit' }, ic('puja'), el('span', {}, T('Escut o logo')), flogo),
          c.logo ? boto('', 'paperera', () => { c.logo = ''; desa(); refresca(); }, 'pla petit') : null),
        el('div', { class: 'camps dos' }, camp(T('Nom del club'), nom), camp(T('Sigles'), sigles)),
        el('div', { class: 'camps dos' }, camp(T('Correu'), correu), camp(T('Telèfon'), tel)), camp(T('Web'), web)),
      el('div', { class: 'targeta' }, el('h3', {}, ic('lloc'), T('On i quan sortim')),
        camp(T('Població'), el('div', { class: 'fila' }, poble, boto(T('Cerca'), 'cerca', cercaPoble, 'sec')), null), coords,
        el('div', { style: 'height:12px' }),
        el('div', { class: 'camps dos' }, camp(T('Punt de trobada habitual'), trobada), camp(T('Hora habitual'), hora))),
      esJunta() ? targetesConfig() : null),
    el('h2', {}, T('Grups per ritme'), el('span', { class: 'compte' }, nf(D.grups.length)), el('span', { class: 'dreta' }, boto(T('Nou grup'), 'afegeix', () => editaGrup(null), 'sec petit'))),
    el('p', { class: 'ajuda' }, T('Cada sortida pot tenir un recorregut per a cada grup. La mitjana serveix per calcular quant es trigarà.')),
    el('div', { class: 'llista' }, D.grups.map(G => el('div', { class: 'item clic', onclick: () => editaGrup(G) },
      el('span', { class: 'inicial', style: 'background:' + colorBo(G.color) + ';color:#1E2A3B' }, String(G.nom || '').slice(-1).toUpperCase()),
      el('div', { class: 'cos' }, el('b', {}, G.nom), el('small', {}, G.mitjana + ' km/h' + (G.desc ? ' · ' + G.desc : '')),
        el('div', { class: 'xips', style: 'margin-top:4px' }, G.reagrupa !== false ? xip(T('Reagrupa als ports'), 'verd', 'muntanya') : null, G.noDeixar !== false ? xip(T('Ningú torna sol'), 'verd', 'cor') : null)),
      xip(T('{n} socis', { n: D.socis.filter(s => s.grup === G.id && s.actiu !== false).length }))))));
}
// ---- configuració del club (junta): temporada i quotes, convidats, assegurances i protecció de dades
const MESOS = () => Array.from({ length: 12 }, (_, i) => [i + 1, new Intl.DateTimeFormat(L, { month: 'long' }).format(new Date(2026, i, 1))]);
function targetesConfig() {
  const c = D.club;
  const desaRepinta = () => { desa(); pintaClub(); };
  const mes = selector(MESOS(), mesTmp()); mes.onchange = () => { c.mesTemporada = +mes.value; desaRepinta(); };
  const gr = entrada(gracia(), { type: 'number', min: 0, max: 365, step: 1, style: 'width:90px' }); gr.onchange = () => { c.graciaQuotes = Math.max(0, Math.min(365, +gr.value || 0)); desa(); };
  const preus = { ...(c.preus || {}) };
  const inPreus = TIPUS_SOCI().map(([k, t]) => { const i = entrada(preus[k] ?? '', { type: 'number', min: 0, step: '0.01', inputmode: 'decimal' }); i.onchange = () => { const p = { ...(c.preus || {}) }; if (i.value === '') delete p[k]; else p[k] = Math.max(0, +i.value || 0); c.preus = p; desa(); }; return camp(t + ' (€)', i); });
  const lim = entrada(limitConvidat(), { type: 'number', min: 1, max: 20, step: 1, style: 'width:90px' }); lim.onchange = () => { c.limitConvidat = Math.max(1, Math.min(20, +lim.value || 3)); desa(); };
  const term = entrada(+config('terminiAccident', 7), { type: 'number', min: 1, max: 60, step: 1, style: 'width:90px' }); term.onchange = () => { c.terminiAccident = Math.max(1, Math.min(60, +term.value || 7)); desa(); };
  const rq = el('input', { type: 'checkbox', checked: c.ranqPublic !== false }); rq.onchange = () => { c.ranqPublic = rq.checked; desa(); };
  const pol = (c.polisses || []).filter(p => p && typeof p === 'object');
  const t = nomTmp();
  return [
    el('div', { class: 'targeta' }, el('h3', {}, ic('euro'), T('Temporada i quotes')),
      el('div', { class: 'camps dos' }, camp(T('La temporada comença el'), mes, T('Ara: temporada {t}.', { t })), camp(T('Dies de gràcia de les quotes'), gr, T('Abans d\'avisar de les quotes pendents.'))),
      el('div', { class: 'etiq' }, T('Quota per tipus de soci')), el('div', { class: 'camps' }, inPreus),
      el('p', { class: 'ajuda petit' }, T('En marcar una quota com a pagada, es crea l\'ingrés a Comptes amb aquest import.'))),
    el('div', { class: 'targeta' }, el('h3', {}, ic('persona'), T('Convidats')),
      el('div', { class: 'fila' }, el('span', {}, T('Sortides de prova per temporada')), lim),
      el('p', { class: 'ajuda petit' }, T('Passat el límit, l\'app avisa que li proposis fer-se soci. Els convidats no surten mai als enllaços dels socis.'))),
    el('div', { class: 'targeta' }, el('h3', {}, ic('escut'), T('Assegurances')),
      pol.length ? el('div', {}, pol.map(p => el('div', { class: 'item clic', style: 'padding:8px 0', onclick: () => editaPolissa(p) },
        el('div', { class: 'cos' }, el('b', {}, p.nom || T('Pòlissa')), el('small', {}, [p.asseguradora, p.tel ? T('Assistència: {t}', { t: p.tel }) : null, T('{n} dies per comunicar un accident', { n: p.dies || 7 })].filter(Boolean).join(' · '))),
        p.exemple ? xip(T('Exemple'), 'taronja') : null)))
        : el('p', { class: 'ajuda' }, T('Posa-hi la pòlissa de cada llicència: telèfon d\'assistència, número, correu de sinistres i termini per comunicar un accident. A Catalunya, la de la FCC és a {l}.', { l: 'ciclisme.cat' })),
      el('div', { class: 'fila' }, el('span', {}, T('Termini per defecte per comunicar un accident (dies)')), term),
      el('div', { class: 'botons' }, boto(T('Afegeix una pòlissa'), 'afegeix', () => editaPolissa(null), 'sec petit'),
        el('a', { class: 'b pla petit', href: 'https://www.ciclisme.cat/', target: '_blank', rel: 'noopener' }, ic('dreta'), el('span', {}, 'ciclisme.cat')))),
    el('div', { class: 'targeta' }, el('h3', {}, ic('cadenat'), T('Protecció de dades')),
      el('p', { class: 'ajuda' }, T('La clàusula informativa (responsable, finalitat i drets) que veu cada soci al seu enllaç, on també pot donar o retirar els consentiments.')),
      el('label', { class: 'check' }, rq, el('span', {}, T('Classificació als enllaços dels socis'), el('small', {}, T('Només hi surten els que han consentit sortir-hi.')))),
      el('div', { class: 'botons' }, boto(T('Edita la clàusula'), 'llapis', editaClausula, 'sec petit'))),
    GX ? GX.targetaSepaClub() : null,
  ];
}
// la clàusula informativa de protecció de dades (el club la pot canviar)
function clausula(Dd = D) {
  const c = (Dd && Dd.club) || {};
  if (c.clausula) return c.clausula;
  return T('Responsable: {c}{x}.', { c: c.nom || T('el club'), x: c.correu ? ' (' + c.correu + ')' : '' }) + '\n'
    + T('Finalitat: portar l\'activitat del club (sortides, llicències, quotes, assegurances i seguretat) i, només si hi consents, guardar dades de salut per a una urgència, publicar fotos a la web i a les xarxes del club i sortir a la classificació que veuen els socis.') + '\n'
    + T('Legitimació: la teva relació de soci i, per al que és opcional, el teu consentiment, que pots retirar quan vulguis des del teu enllaç o demanant-ho al club.') + '\n'
    + T('Destinataris: la federació i l\'asseguradora quan cal per a la llicència o per a un accident. Ningú més.') + '\n'
    + T('Conservació: mentre siguis soci i, després, el temps que demani la llei.') + '\n'
    + T('Drets: accés, rectificació, supressió, oposició, limitació i portabilitat, escrivint al club. També pots reclamar a l\'autoritat de protecció de dades (a Espanya, l\'AEPD: aepd.es).') + '\n'
    + T('Els menors de 14 anys: els consentiments els dona el pare, la mare o el tutor.');
}
async function editaClausula() {
  const t = el('textarea', { rows: 12, maxlength: 4000 }, clausula());
  const r = await dialeg(T('Protecció de dades'), camp(T('Clàusula informativa'), t, T('Responsable, finalitat, legitimació, destinataris, conservació i drets.')), [[T('Per defecte'), 'def', 'pla'], [T('Cancel·la'), false], [T('Desa'), true]], { ample: true });
  if (r === 'def') D.club.clausula = ''; else if (r) D.club.clausula = t.value.trim() === clausula({ club: { ...D.club, clausula: '' } }) ? '' : t.value.trim(); else return;
  desa(); pintaClub();
}
async function editaPolissa(p0) {
  const p = p0 ? JSON.parse(JSON.stringify(p0)) : { id: nouId(), nom: '', asseguradora: '', tel: '', num: '', correu: '', dies: 7, protocol: '', llicencies: [] };
  const nom = entrada(p.nom, { maxlength: 60, placeholder: T('Ex.: Llicència FCC') }), aseg = entrada(p.asseguradora, { maxlength: 60 }), tel = entrada(p.tel, { type: 'tel', maxlength: 30 });
  const num = entrada(p.num, { maxlength: 40 }), cor = entrada(p.correu, { type: 'email', maxlength: 80 }), dies = entrada(p.dies || 7, { type: 'number', min: 1, max: 60 });
  const prot = entrada(p.protocol, { type: 'url', maxlength: 200, placeholder: 'https://' });
  const llic = TIPUS_LLIC().filter(([k]) => k !== 'cap').map(([k, t]) => { const ch = el('input', { type: 'checkbox', checked: (p.llicencies || []).includes(k) }); ch.dataset.k = k; return el('label', { class: 'check' }, ch, el('span', {}, t)); });
  const r = await dialeg(p0 ? p0.nom || T('Pòlissa') : T('Afegeix una pòlissa'), el('div', {},
    p.exemple ? el('div', { class: 'avis-quadre' }, ic('info'), el('span', {}, T('És un exemple: posa-hi les dades de la pòlissa de veritat (les diu la federació o l\'asseguradora).'))) : null,
    el('div', { class: 'camps dos' }, camp(T('Nom'), nom), camp(T('Asseguradora'), aseg), camp(T('Telèfon d\'assistència'), tel), camp(T('Número de pòlissa'), num),
      camp(T('Correu de sinistres'), cor), camp(T('Dies per comunicar un accident'), dies)),
    camp(T('Enllaç al protocol'), prot, T('La pàgina de la federació o de l\'asseguradora que explica què cal fer.')),
    el('div', { class: 'etiq' }, T('Llicències que cobreix')), llic),
  [...(p0 ? [[T('Esborra'), 'esborra', 'perill']] : []), [T('Cancel·la'), false], [T('Desa'), true]], { ample: true });
  if (r === 'esborra') { D.club.polisses = (D.club.polisses || []).filter(x => x.id !== p.id); desa(); pintaClub(); return; }
  if (!r) return;
  Object.assign(p, { nom: nom.value.trim() || T('Pòlissa'), asseguradora: aseg.value.trim(), tel: tel.value.trim(), num: num.value.trim(), correu: cor.value.trim(), dies: Math.max(1, Math.min(60, +dies.value || 7)),
    protocol: /^https:\/\//.test(prot.value.trim()) ? prot.value.trim() : '', llicencies: llic.map(l => l.querySelector('input')).filter(x => x.checked).map(x => x.dataset.k) });
  delete p.exemple;
  D.club.polisses = (D.club.polisses || []).filter(x => x.id !== p.id).concat([p]);
  desa(); pintaClub();
}
async function editaGrup(G0) {
  const G = G0 || { id: nouId(), nom: '', mitjana: 25, color: '#8FB3E0', desc: '', reagrupa: true, noDeixar: true };
  const nom = entrada(G.nom, { maxlength: 30, placeholder: T('Ex.: Grup D') }), mit = entrada(G.mitjana, { type: 'number', min: 10, max: 45, step: 0.5 }), col = entrada(G.color, { type: 'color' });
  const desc = entrada(G.desc, { maxlength: 80, placeholder: T('Ex.: Ritme tranquil, ningú es queda enrere') });
  const rg = el('input', { type: 'checkbox', checked: G.reagrupa !== false }), nd = el('input', { type: 'checkbox', checked: G.noDeixar !== false });
  const r = await dialeg(G0 ? G0.nom : T('Nou grup'), el('div', {}, el('div', { class: 'camps dos' }, camp(T('Nom'), nom), camp(T('Mitjana en pla (km/h)'), mit)), camp(T('Color'), col), camp(T('Descripció'), desc),
    el('label', { class: 'check' }, rg, el('span', {}, T('Reagrupaments a dalt dels ports'))),
    el('label', { class: 'check' }, nd, el('span', {}, T('Ningú torna sol (l\'escombra es queda amb qui despenja)'), el('small', {}, T('Valor per defecte de les sortides noves; a cada sortida es pot canviar.'))))),
    [[T('Cancel·la'), false]].concat(G0 && D.grups.length > 1 ? [[T('Esborra'), 'esborra', 'perill']] : []).concat([[T('Desa'), true]]));
  if (r === 'esborra') {
    if (!await confirma(T('Esborra el grup'), T('Els socis d\'aquest grup es quedaran sense grup habitual.'), T('Esborra'), true)) return;
    D.grups = D.grups.filter(x => x !== G0); desa(); refresca(); return;
  }
  if (!r) return;
  Object.assign(G, { nom: nom.value.trim() || G.nom || T('Grup'), mitjana: Math.max(10, Math.min(45, +mit.value || 25)), color: /^#[0-9a-f]{6}$/i.test(col.value) ? col.value : G.color, desc: desc.value.trim(),
    reagrupa: rg.checked, noDeixar: nd.checked });
  if (!G0) D.grups.push(G);
  desa(); refresca();
}

// ================================================================== MÉS (mòbil)
function pintaMes() {
  fills($('#v-mes'), titolVista(T('Més')),
    el('div', { class: 'rajoles' },
      rajola('copa', T('Classificació'), T('Km, sortides i repte del mes'), () => mostra('ranquing')),
      rajola('llista', T('Enquestes'), T('Que voti el club'), () => mostra('enquestes')),
      esJunta() ? rajola('euro', T('Comptes'), T('Ingressos i despeses'), () => mostra('comptes')) : null,
      esJunta() ? rajola('samarreta', T('Equipació'), T('Comandes, talles i pagaments'), () => mostra('equipacio')) : null,
      rajola('marxa', T('Marxa organitzada'), T('Tràmits, voluntaris i inscrits'), () => mostra('marxa')),
      esJunta() ? rajola('acta', T('Assemblea'), T('Convocatòria, votacions i llibre d\'actes'), () => mostra('assemblea')) : null,
      rajola('escut', T('Seguretat'), T('Accidents, revisió i normes'), () => mostra('seguretat')),
      rajola('club', T('El club'), T('Fitxa, grups i població'), () => mostra('club')),
      rajola('ajustos', T('Ajustos'), T('Club sincronitzat, contrasenya, còpies i versió'), () => mostra('ajustos'))),
    el('p', { class: 'peu versio' }, 'Xoriguer Club ' + VERSIO + ' · beta'));
}

// ================================================================== AJUSTOS
function pintaAjustos() {
  const v = $('#v-ajustos');
  const idioma = selector(window.XIDIOMA.IDIOMES, L); idioma.onchange = () => window.XIDIOMA.canvia(idioma.value);
  const obre = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    if (f.size > MIDA_MAX) { avis(T('El fitxer és massa gran.')); return; }
    try {
      let j = JSON.parse(await f.text());
      if (XCaixa.esCopiaXifrada(j)) {
        const pw = await demanaContrasenya(T('Contrasenya de la còpia'), T('Aquesta còpia va xifrada. Escriu la contrasenya que s\'hi va posar en desar-la.'));
        if (pw === null) return;
        const x = await XCaixa.llegeixCopia(pw, j);
        if (!x) { avis(T('La contrasenya no és bona.')); return; }
        j = { app: j.app, dades: x };
      }
      const d = j.dades || j;
      if (j.app !== 'xoriguer-club' || !d || !Array.isArray(d.socis) || !Array.isArray(d.sortides)) throw new Error('format');
      if (!await confirma(T('Recupera la còpia'), T('Es canviarà tot el que hi ha ara per la còpia: {s} socis, {o} sortides i {r} rutes.', { s: d.socis.length, o: d.sortides.length, r: (d.rutes || []).length }), T('Recupera'))) return;
      D = { ...buit(), ...d }; delete D.pin; desa(); avis(T('Còpia recuperada.')); refresca();
    } catch (err) { avis(T('Aquest fitxer no és una còpia de Xoriguer Club.')); }
  } });
  const enllac = entrada('', { placeholder: T('Enganxa l\'enllaç d\'una sortida') });
  const estat = el('span', { class: 'gris petit', id: 'quant-estat' });
  fills(v, titolVista(T('Ajustos')),
    el('div', { class: 'graella' },
      targetaClubSinc(),
      S ? targetaAvisos('club') : null,
      el('div', { class: 'targeta' }, el('h3', {}, ic('info'), T('Idioma')), idioma),
      el('div', { class: 'targeta' }, el('h3', {}, ic('cadenat'), T('Dades xifrades')),
        el('p', { class: 'ajuda' }, T('Les dades d\'aquest aparell es guarden xifrades (AES-256). Sense contrasenya, la clau és dins l\'aparell: qui el pugui obrir (o en copiï el perfil sencer del navegador) podria llegir-les.')),
        el('p', { class: 'ajuda' }, XCaixa.ambContrasenya() ? T('Amb contrasenya: sense ella no s\'obren ni en aquest aparell.') : T('Si el mòbil o l\'ordinador el fa servir més gent, posa una contrasenya: sense ella no es podran obrir les dades.')),
        el('div', { class: 'botons' }, XCaixa.ambContrasenya() ? [boto(T('Canvia la contrasenya'), 'cadenat', posaPin, 'sec'), boto(T('Treu la contrasenya'), 'cadenat', treuPin, 'pla')] : boto(T('Posa una contrasenya'), 'cadenat', posaPin, 'sec'))),
      el('div', { class: 'targeta' }, el('h3', {}, ic('baixa'), T('Còpia de seguretat')),
        el('p', { class: 'ajuda' }, T('Tot es guarda només en aquest aparell. Desa una còpia sovint (per exemple, al Drive) per no perdre-ho si canvies de mòbil, o per passar-ho a l\'ordinador.')),
        el('div', { class: 'botons' }, boto(T('Desa una còpia'), 'baixa', desaCopia), S ? null : el('label', { class: 'b sec' }, ic('puja'), el('span', {}, T('Recupera una còpia')), obre))),
      el('div', { class: 'targeta' }, el('h3', {}, ic('comparteix'), T('Obre una sortida compartida')),
        el('p', { class: 'ajuda' }, T('Si t\'han passat l\'enllaç d\'una sortida, enganxa\'l aquí.')),
        el('div', { class: 'fila' }, enllac, boto(T('Obre'), 'dreta', () => { const m = enllac.value.match(/#s=([\w-]+)/); if (m) mostraCompartit(m[1]); else avis(T('Aquest enllaç no és una sortida de Xoriguer Club.')); }, 'sec'))),
      el('div', { class: 'targeta' }, el('h3', {}, ic('actualitza'), T('Quant a')),
        el('p', { style: 'margin:0 0 6px' }, el('b', {}, 'Xoriguer Club ' + VERSIO), el('span', { class: 'beta' }, 'Beta')),
        el('p', { class: 'ajuda' }, T('Plataforma: {p}. S\'actualitza sola: cada vegada que s\'obre mira si hi ha una versió nova.', { p: plataforma() })),
        el('div', { class: 'botons' }, boto(T('Busca actualitzacions'), 'actualitza', () => buscaActualitzacio(true), 'sec'), estat),
        el('p', { class: 'ajuda', style: 'margin-top:12px' }, T('El manual explica pas a pas com funciona tot el programa.')),
        el('div', { class: 'botons' }, enllacManual())),
      el('div', { class: 'targeta' }, el('h3', {}, ic('info'), T('Explicació en obrir l\'app')),
        el('label', { class: 'intro-no' }, (() => { const c = el('input', { type: 'checkbox' }); c.checked = introActiva(); c.onchange = () => localStorage.setItem(INTRO, c.checked ? '1' : '0'); return c; })(),
          el('span', {}, T('Mostra l\'explicació cada vegada que s\'obre l\'app'))),
        el('div', { class: 'botons' }, boto(T('Mira l\'explicació'), 'info', async () => { await mostraIntro(false); pintaAjustos(); }, 'sec'))),
      el('div', { class: 'targeta' }, el('h3', {}, ic('escut'), T('Privacitat')),
        el('p', { class: 'ajuda' }, T('Xoriguer Club no té servidor propi ni comptes: les dades dels socis són en aquest aparell, xifrades. Si el club es connecta a un servidor, és el del club (al seu compte de Cloudflare) i les dades hi van xifrades: Xoriguer no les rep mai. Per al temps s\'envien a Open-Meteo les coordenades de la població; el mapa es baixa d\'OpenStreetMap. Sense anuncis ni seguiment.')),
        el('p', { class: 'ajuda' }, T('El club és el responsable de les dades dels socis: demana\'ls permís i no apuntis dades de salut si no cal.'))),
      S ? null : esExemple() ? el('div', { class: 'targeta' }, el('h3', {}, ic('bici'), T('Club d\'exemple')),
        el('p', { class: 'ajuda' }, T('Estàs mirant el club d\'exemple. En sortir-ne, tornaràs a les dades que tenies abans (o a l\'app buida).')),
        el('div', { class: 'botons' }, boto(T('Surt de l\'exemple'), 'desfes', surtExemple)))
        : el('div', { class: 'targeta' }, el('h3', {}, ic('bici'), T('Dades d\'exemple')),
        el('p', { class: 'ajuda' }, T('Carrega un club inventat amb socis, rutes i sortides per provar l\'app. Les teves dades es guarden i hi tornes en sortir de l\'exemple.')),
        el('div', { class: 'botons' }, boto(T('Carrega l\'exemple'), 'bici', carregaExemple, 'sec'))),
      S || esExemple() ? null : el('div', { class: 'targeta' }, el('h3', {}, ic('paperera'), T('Esborra-ho tot')),
        el('p', { class: 'ajuda' }, T('Esborra el club, els socis, les rutes i les sortides d\'aquest aparell.')),
        el('div', { class: 'botons' }, boto(T('Esborra-ho tot'), 'paperera', esborraTotHoClub, 'perill')))),
    el('p', { class: 'peu privat' }, ic('cadenat'), el('span', {}, T('Sense compte, sense anuncis i amb les dades a l\'aparell.'))),
    el('p', { class: 'peu' }, 'Xoriguer Club ' + VERSIO + ' · beta · ', el('a', { href: 'https://xoriguer.dev/', target: '_blank', rel: 'noopener' }, 'xoriguer.dev')));
}

// «Esborra-ho tot» en un club de veritat: proposa una còpia abans i demana escriure el nom del club (o ESBORRA).
async function esborraTotHoClub() {
  if (!teDades(D)) { D = buit(); desa(); refresca(); return; }
  const paraula = (D.club.nom || '').trim() || T('ESBORRA');
  const n = { socis: D.socis.length, sortides: D.sortides.length, rutes: D.rutes.length };
  const ent = entrada('', { autocomplete: 'off', spellcheck: 'false' });
  let copia = false;
  const bCopia = boto(T('Desa una còpia abans'), 'baixa', async () => { if (await desaCopia()) { copia = true; bCopia.disabled = true; bCopia.querySelector('span') && (bCopia.querySelector('span').textContent = T('Còpia desada')); } }, 'sec');
  const ok = await dialeg(T('Esborra-ho tot'), el('div', {},
    el('div', { class: 'avis-quadre vermell' }, ic('alerta'), el('span', {}, T('S\'esborrarà el club «{c}» d\'aquest aparell: {s} socis, {o} sortides i {r} rutes. Sense una còpia, no es podrà recuperar.', { c: D.club.nom || '—', s: n.socis, o: n.sortides, r: n.rutes }))),
    el('div', { class: 'botons' }, bCopia),
    camp(T('Per confirmar-ho, escriu: {p}', { p: paraula }), ent)),
    [[T('Cancel·la'), false], [T('Esborra-ho tot'), () => {
      if (ent.value.trim().toLocaleLowerCase() !== paraula.toLocaleLowerCase()) { avis(T('El text no coincideix: no s\'ha esborrat res.')); return undefined; }
      return true;
    }, 'perill']]);
  if (!ok) return;
  D = buit(); desa(); XCaixa.desa('abans-exemple', null).catch(() => {});
  avis(copia ? T('Tot esborrat. Tens la còpia per si la necessites.') : T('Tot esborrat.')); refresca();
}

// Contrasenya: xifra la clau de les dades (js/caixa.js). Sense ella no es poden llegir ni en aquest aparell.
async function posaPin() {
  const a = entrada('', { type: 'password', maxlength: 64, autocomplete: 'new-password' }), b = entrada('', { type: 'password', maxlength: 64, autocomplete: 'new-password' });
  const ok = await dialeg(T('Contrasenya de l\'app'), el('div', {}, camp(T('Contrasenya'), a, T('Mínim 8 caràcters.')), camp(T('Repeteix-la'), b),
    el('p', { class: 'ajuda petit' }, T('Si l\'oblides, no hi ha manera de recuperar les dades d\'aquest aparell: hauràs d\'esborrar-ho tot i recuperar una còpia (o tornar a entrar al club).'))), [[T('Cancel·la'), false], [T('Desa'), () => {
    if (a.value.length < 8) { avis(T('La contrasenya ha de tenir almenys 8 caràcters.')); return undefined; }
    if (a.value !== b.value) { avis(T('Les dues contrasenyes no coincideixen.')); return undefined; }
    return true;
  }]]);
  if (!ok) return;
  await XCaixa.posaContrasenya(a.value); avis(T('Contrasenya desada.')); pintaAjustos();
}
async function treuPin() {
  if (!await confirma(T('Treu la contrasenya'), T('L\'app s\'obrirà sense demanar-la. Les dades continuen xifrades amb la clau d\'aquest aparell.'), T('Treu-la'))) return;
  await XCaixa.treuContrasenya(); avis(T('Contrasenya treta.')); pintaAjustos();
}
async function demanaContrasenya(titol, text) {
  const inp = entrada('', { type: 'password', maxlength: 64, autocomplete: 'current-password' });
  const ok = await dialeg(titol, el('div', {}, el('p', { class: 'ajuda' }, text), inp), [[T('Cancel·la'), false], [T('D\'acord'), true]]);
  return ok ? inp.value : null;
}
// les còpies es xifren amb una contrasenya (només a la vista: l'app, la data i la versió)
async function desaCopia() {
  const a = entrada('', { type: 'password', maxlength: 64, autocomplete: 'new-password' }), b = entrada('', { type: 'password', maxlength: 64, autocomplete: 'new-password' });
  const ok = await dialeg(T('Desa una còpia'), el('div', {}, el('p', { class: 'ajuda' }, T('La còpia es xifra amb una contrasenya: sense ella no es pot obrir. Apunta-la en un lloc segur.')),
    camp(T('Contrasenya de la còpia (mínim 6 caràcters)'), a), camp(T('Repeteix-la'), b)), [[T('Cancel·la'), false], [T('Desa'), () => {
    if (a.value.length < 6) { avis(T('La contrasenya ha de tenir almenys 6 caràcters.')); return undefined; }
    if (a.value !== b.value) { avis(T('Les dues contrasenyes no coincideixen.')); return undefined; }
    return true;
  }]]);
  if (!ok) return;
  const { pin, ...d } = D;
  baixa(await XCaixa.xifraCopia(a.value, d, { app: 'xoriguer-club', versio: VERSIO, data: new Date().toISOString() }), 'xoriguer-club-' + avuiISO() + '.json', 'application/json');
  avis(T('Còpia desada.'));
  return true;
}
// d'abans (1.0.0): el PIN (4-8 xifres) era massa curt per xifrar. Després d'entrar-hi, es demana una contrasenya nova
// (mínim 8 caràcters); si no se'n vol posar, les dades queden xifrades amb la clau d'aquest aparell.
async function contrasenyaEnLlocDelPin() {
  const a = entrada('', { type: 'password', maxlength: 64, autocomplete: 'new-password' }), b = entrada('', { type: 'password', maxlength: 64, autocomplete: 'new-password' });
  const r = await dialeg(T('Contrasenya nova'), el('div', {},
    el('p', { class: 'ajuda' }, T('El PIN ja no es fa servir: és massa curt per protegir les dades. Posa una contrasenya de com a mínim 8 caràcters per obrir l\'app.')),
    el('p', { class: 'ajuda' }, T('Si no en vols posar cap, l\'app s\'obrirà sense demanar res i les dades quedaran xifrades amb la clau d\'aquest aparell. Ho pots canviar quan vulguis a Ajustos.')),
    camp(T('Contrasenya'), a, T('Mínim 8 caràcters.')), camp(T('Repeteix-la'), b)),
  [[T('Sense contrasenya'), 'no', 'sec'], [T('Desa'), () => {
    if (a.value.length < 8) { avis(T('La contrasenya ha de tenir almenys 8 caràcters.')); return undefined; }
    if (a.value !== b.value) { avis(T('Les dues contrasenyes no coincideixen.')); return undefined; }
    return 'si';
  }]], { senseFocus: true });
  if (r === 'si') { await XCaixa.posaContrasenya(a.value); avis(T('Contrasenya desada.')); }
  else avis(T('Les dades queden xifrades amb la clau d\'aquest aparell.'));
}
// pantalla d'entrada: obre la caixa amb la contrasenya (o, si ve d'abans, el PIN antic)
function bloqueja(pinVell) {
  return new Promise(ok => {
    const inp = entrada('', { type: 'password', maxlength: 64, autocomplete: 'current-password', 'aria-label': T('Contrasenya') });
    let intents = 0;
    const prova = async () => {
      const bo = pinVell ? await XC.hashPin(pinVell.sal, inp.value) === pinVell.h : await XCaixa.obre(inp.value);
      if (bo) { capa.remove(); ok(inp.value); return; }
      intents++; inp.value = ''; avis(pinVell ? T('PIN incorrecte.') : T('La contrasenya no és bona.'));
      if (intents >= 5) { inp.disabled = true; setTimeout(() => { inp.disabled = false; intents = 0; inp.focus(); }, 30000); avis(T('Massa intents: espera 30 segons.')); }
    };
    inp.onkeydown = e => { if (e.key === 'Enter') prova(); };
    const capa = el('div', { class: 'bloqueig' }, el('div', { class: 'caixa' }, el('img', { src: 'icons/simbol.png', alt: '' }),
      el('h1', {}, 'Xoriguer Club'), el('p', { class: 'ajuda' }, pinVell ? T('Escriu el PIN per entrar.') : T('Escriu la contrasenya per obrir les dades.')), inp, boto(T('Entra'), 'cadenat', prova, 'gran ample')));
    document.body.append(capa); setTimeout(() => inp.focus(), 80);
  });
}

// ================================================================== manual (PDF a la web, en 4 idiomes)
const fitxerManual = () => 'Manual-Xoriguer-Club' + (L === 'ca' ? '' : '-' + L) + '.pdf';
const enllacManual = (cls = 'sec') => el('a', { class: 'b ' + cls, href: WEB + 'manual/' + fitxerManual(), target: '_blank', rel: 'noopener', download: fitxerManual() }, ic('baixa'), el('span', {}, T('Manual') + ' (PDF)'));

// ================================================================== explicació en obrir l'app
// localStorage 'xoriguer-club-intro' = '0': no es mostra en obrir (es torna a activar a Ajustos)
const INTRO = 'xoriguer-club-intro';
const introActiva = () => localStorage.getItem(INTRO) !== '0';
function passosIntro(modeSoci) {
  if (modeSoci) return [
    ['bici', T('El calendari del teu club'), T('Aquí veus les properes sortides del club: el recorregut de cada grup, el mapa, el perfil i el temps que farà a l\'hora de sortir.')],
    ['fet', T('Digues si hi vas'), T('Toca «Hi vaig», tria el grup i ja està: el cap de grup sabrà qui hi va. Si no hi pots anar, toca «No hi vaig».')],
    ['carnet', T('El teu carnet'), T('A «Carnet» tens el carnet de soci amb la llicència i un QR. També hi pots signar les normes del club de la temporada.')],
    ['cadenat', T('Privat'), T('L\'enllaç és només teu: no el passis. Les dades viatgen xifrades i el club el pot retirar quan vulgui.')],
  ];
  return [
    ['bici', T('Benvingut/da a Xoriguer Club'), T('L\'app per portar un club ciclista: sortides, rutes, socis, seguretat i classificació. Gratuïta, sense anuncis i sense compte.')],
    ['sortides', T('Sortides per grups de ritme'), T('Crea una sortida i posa un recorregut a cada grup (A, B, C...), amb cap de grup i escombra. L\'app mostra el temps a l\'hora de sortir i avisa si hi ha pluja, gel, calor o vent.')],
    ['ruta', T('Rutes'), T('Importa els GPX o TCX de Strava, Komoot, Garmin o Wikiloc: mapa, perfil, port més dur, dificultat i temps previst per a cada grup.')],
    ['socis', T('Socis i classificació'), T('Llicències (avisa quan caduquen), quotes, talles i fitxa d\'emergència. Passa llista a cada sortida: els km compten per a la classificació i el repte del mes.')],
    ['comparteix', T('Comparteix i apunta-us'), T('Envia cada sortida pel grup de WhatsApp amb un enllaç o un QR. Amb el club sincronitzat, cada soci té el seu enllaç per apuntar-se, votar i signar les normes.')],
    ['club', T('Club sincronitzat'), T('La junta i els caps de grup poden treballar des de diversos mòbils i ordinadors amb les mateixes dades. El servidor és del club (Cloudflare, gratuït) i tot hi va xifrat.')],
    ['cadenat', T('Dades xifrades'), T('Les dades es guarden xifrades a l\'aparell. Pots posar una contrasenya a Ajustos i desar còpies xifrades. El manual complet és a Ajustos → Quant a.')],
  ];
}
function mostraIntro(modeSoci) {
  return new Promise(ok => {
    const P = passosIntro(modeSoci);
    let i = 0;
    const no = el('input', { type: 'checkbox' });
    no.checked = !introActiva();
    const cos = el('div', { class: 'intro' });
    const pinta = () => {
      const [icona, titol, text] = P[i];
      fills(cos,
        el('div', { class: 'intro-ic' }, ic(icona)),
        el('h2', {}, titol), el('p', {}, text),
        el('div', { class: 'intro-punts' }, P.map((x, k) => el('button', { type: 'button', class: k === i ? 'on' : '', 'aria-label': String(k + 1), onclick: () => { i = k; pinta(); } }))),
        el('label', { class: 'intro-no' }, no, el('span', {}, T('No ho tornis a mostrar en obrir l\'app'))),
        el('div', { class: 'botons fi' },
          i > 0 ? boto(T('Enrere'), null, () => { i--; pinta(); }, 'sec') : boto(T('Salta'), null, () => fons.tanca(true), 'pla'),
          i < P.length - 1 ? boto(T('Següent'), 'dreta', () => { i++; pinta(); }) : boto(T('Som-hi!'), 'fet', () => fons.tanca(true), 'verd')));
    };
    let fons = null;
    pinta();
    dialeg(T('Com funciona'), cos, null, { senseFocus: true, obert: f => { fons = f; } }).then(() => {
      localStorage.setItem(INTRO, no.checked ? '0' : '1');
      ok();
    });
  });
}

// ================================================================== actualitzacions (web i Windows; l'APK ho fa amb XActualitza)
const esEscriptori = !!window.xoriguerEscriptori, esApk = !!(window.XActualitza && window.XActualitza.natiu);
const plataforma = () => (esApk ? 'Android' : esEscriptori ? 'Windows' : T('Web'));
const mesNova = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
let miratWeb = 0;
async function buscaActualitzacio(manual) {
  const e = document.getElementById('quant-estat');
  // a l'APK, en obrir-la ja ho mira XActualitza.inicia (i en tornar-hi al cap d'una hora)
  if (esApk) { if (manual) await window.XActualitza.comprova(true, e ? s => { e.textContent = s; } : undefined); return; }
  if (esEscriptori) { if (manual) window.xoriguerEscriptori.busca(L); return; }   // a Windows ho fa el programa en obrir-se (xoriguer-actualitza-escriptori.js)
  if (!manual && Date.now() - miratWeb < 3600e3) return;
  miratWeb = Date.now();
  let j = null;
  for (const b of ['https://xoriguer.dev/', 'https://xorigu3r.github.io/']) {
    try {
      const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 8000);
      const r = await fetch(b + 'versions/club/versio.json?t=' + Date.now(), { cache: 'no-store', signal: ac.signal });
      clearTimeout(tm); if (r.ok) { j = await r.json(); break; }
    } catch (err) { /* el mirall */ }
  }
  if (!j) { if (manual) avis(T('No s\'ha pogut comprovar: no hi ha connexió.')); return; }
  if (!j.web || !mesNova(j.web, VERSIO)) { if (manual) avis(T('Ja tens la darrera versió ({v}).', { v: VERSIO })); return; }
  if (document.querySelector('.dialeg-fons') && !manual) return;
  const r = await dialeg(T('Hi ha una actualització'), el('p', { class: 'ajuda' }, T('Versió {v} (ara tens la {a}).', { v: j.web, a: VERSIO })), [[T('Més tard'), false], [T('Actualitza'), true]]);
  if (!r) return;
  try {
    const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
    if (reg) await reg.update().catch(() => {});
    if (window.caches) for (const k of await caches.keys()) if (k.startsWith('xoriguerclub-')) await caches.delete(k);
  } catch (err) { /* res */ }
  location.reload();
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') buscaActualitzacio(false); });

// ================================================================== permisos (club sincronitzat)
// Sense club sincronitzat: tot. Amb el club: l'administrador i la junta, tot; el cap de grup (capita), sortides, rutes,
// avisos, enquestes i accidents (no toca socis, quotes, comptes ni equipació).
const esJunta = () => !S || XSinc.tot(S);
const esAdmin = () => !!S && S.rol === 'admin';
function aplicaPermisos() {
  document.querySelectorAll('.nomes-junta').forEach(e => { e.hidden = !esJunta(); });
}
const eur = v => new Intl.NumberFormat(L, { style: 'currency', currency: 'EUR' }).format(v || 0);

// ================================================================== COMPTES (junta)
const CATEG = () => [['quotes', T('Quotes')], ['llicencies', T('Llicències')], ['equipacio', T('Equipació')], ['patrocini', T('Patrocini')],
  ['subvencio', T('Subvencions')], ['marxa', T('Marxes i curses')], ['material', T('Material')], ['assegurances', T('Assegurances')],
  ['activitats', T('Sopars i activitats')], ['altres', T('Altres')]];
const nomCateg = c => (CATEG().find(x => x[0] === c) || [, T('Altres')])[1];
let anyComptes = null;
function pintaComptes() {
  const v = $('#v-comptes');
  if (!esJunta()) { fills(v, titolVista(T('Comptes')), el('p', { class: 'ajuda' }, T('Només la junta veu els comptes del club.'))); return; }
  D.comptes = D.comptes || [];
  // els comptes van per any natural (no per temporada)
  const anyAra = String(new Date().getFullYear()), a = anyComptes || anyAra;
  const anys = [...new Set(D.comptes.map(m => String(m.data).slice(0, 4)).concat([anyAra, a]))].sort().reverse();
  const mov = D.comptes.filter(m => String(m.data).startsWith(a)).sort((x, y) => String(y.data).localeCompare(String(x.data)));
  const ing = mov.filter(m => m.import > 0).reduce((t, m) => t + m.import, 0), desp = mov.filter(m => m.import < 0).reduce((t, m) => t - m.import, 0);
  const saldo = D.comptes.reduce((t, m) => t + (+m.import || 0), 0);
  const perCat = {};
  for (const m of mov) { const k = m.categoria || 'altres'; perCat[k] = (perCat[k] || 0) + m.import; }
  const tria = selector(anys.map(x => [x, x]), a); tria.onchange = () => { anyComptes = tria.value; pintaComptes(); };
  fills(v, titolVista(T('Comptes'), T('Ingressos i despeses del club'), boto(T('Ingrés'), 'afegeix', () => editaMoviment(null, 1), 'verd'), boto(T('Despesa'), 'afegeix', () => editaMoviment(null, -1), 'sec'),
      GX ? boto(T('Remesa de quotes'), 'baixa', () => GX.remesa(), 'sec') : null),
    el('div', { class: 'fila', style: 'margin-bottom:14px' }, el('span', { class: 'gris' }, T('Any')), tria,
      boto(T('Exporta CSV'), 'baixa', () => {
        baixa(XC.csv([[T('Data'), T('Concepte'), T('Categoria'), T('Import'), T('Notes')]].concat(mov.map(m => [m.data, m.concepte, nomCateg(m.categoria), String(m.import).replace('.', ','), m.nota || '']))), 'comptes-' + a + '.csv', 'text/csv');
      }, 'pla petit')),
    el('div', { class: 'xifres' }, xifra(T('Ingressos'), eur(ing), '', 'puja'), xifra(T('Despeses'), eur(desp), '', 'baixa'), xifra(T('Resultat de l\'any'), eur(ing - desp), '', 'euro'), xifra(T('Saldo total'), eur(saldo), '', 'euro')),
    Object.keys(perCat).length ? el('div', { class: 'targeta' }, el('h3', {}, ic('llista'), T('Per categoria')),
      Object.entries(perCat).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).map(([k, t]) => el('div', { class: 'item', style: 'padding:6px 0' }, el('div', { class: 'cos' }, nomCateg(k)), el('b', { style: 'color:' + (t < 0 ? 'var(--vermell)' : 'var(--verd)') }, eur(t))))) : null,
    mov.length ? el('div', { class: 'llista' }, mov.map(m => el('div', { class: 'item clic', onclick: () => editaMoviment(m) },
      el('div', { class: 'cos' }, el('b', {}, m.concepte || nomCateg(m.categoria)), el('small', {}, new Date(m.data + 'T12:00').toLocaleDateString(L) + ' · ' + nomCateg(m.categoria))),
      el('b', { style: 'color:' + (m.import < 0 ? 'var(--vermell)' : 'var(--verd)') }, eur(m.import)))))
      : el('div', { class: 'buit' }, ic('euro'), el('p', {}, T('Encara no hi ha cap moviment aquest any.'))));
}
async function editaMoviment(m0, signe) {
  const m = m0 ? { ...m0 } : { id: nouId(), data: avuiISO(), concepte: '', categoria: signe > 0 ? 'quotes' : 'material', import: 0, nota: '' };
  let sg = m0 ? (m0.import < 0 ? -1 : 1) : signe;
  const tipus = el('div', { class: 'segments' }, [[1, T('Ingrés')], [-1, T('Despesa')]].map(([k, t]) => el('button', { type: 'button', class: sg === k ? 'on' : '', onclick: e => { sg = k; tipus.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === e.target)); } }, t)));
  const data = entrada(m.data, { type: 'date' }), conc = entrada(m.concepte, { maxlength: 100 }), imp = entrada(Math.abs(m.import) || '', { type: 'number', min: 0, step: '0.01', inputmode: 'decimal' });
  const cat = selector(CATEG(), m.categoria), nota = el('textarea', { rows: 2, maxlength: 400 }, m.nota || '');
  const r = await dialeg(m0 ? T('Moviment') : sg > 0 ? T('Nou ingrés') : T('Nova despesa'), el('div', {}, tipus, el('div', { style: 'height:10px' }),
    el('div', { class: 'camps dos' }, camp(T('Data'), data), camp(T('Import (€)'), imp), camp(T('Concepte'), conc), camp(T('Categoria'), cat)), camp(T('Notes'), nota)),
  [...(m0 ? [[T('Esborra'), 'esborra', 'perill']] : []), [T('Cancel·la'), false], [T('Desa'), () => (+imp.value > 0 ? true : (avis(T('Posa l\'import.')), undefined))]]);
  if (r === 'esborra') { if (await confirma(T('Esborra el moviment'), T('No es podrà recuperar.'), T('Esborra'), true)) { D.comptes = D.comptes.filter(x => x.id !== m.id); desa(); pintaComptes(); } return; }
  if (!r) return;
  Object.assign(m, { data: data.value || avuiISO(), concepte: conc.value.trim(), categoria: cat.value, import: Math.round(sg * +imp.value * 100) / 100, nota: nota.value.trim() });
  if (m0) Object.assign(m0, m); else D.comptes.push(m);
  anyComptes = m.data.slice(0, 4);
  desa(); pintaComptes();
}

// ================================================================== ENQUESTES
// Els socis voten des del seu enllaç (D.resp 'vt:<soci>:<enquesta>'); la junta també pot apuntar vots a mà (D.club.vm,
// àmbit club: el cap de grup no els pot tocar). En tancar-se, el resultat es congela (D.club.tancades): els vots que
// arribin després no compten. Ho fa un aparell de la junta (endrecaEnquestes).
const enquestaOberta = e => !e.tancada && (!e.tanca || e.tanca >= avuiISO());
const resultats = (e, Dd = D) => XC.resultats(Dd, e);
// passa els vots a mà d'abans (e.manual) a D.club.vm, congela les enquestes tancades i treu el que ja no cal -> si ha canviat
function endrecaEnquestes() {
  if (!esJunta() || MODE_SOCI || (S && S.inicial)) return false;
  const c = D.club, ll = D.enquestes || [];
  let canvi = false;
  if (!c.vmFet) {
    c.vm = c.vm || {};
    for (const e of ll) if (e.manual && Object.keys(e.manual).length) { c.vm[e.id] = { ...e.manual, ...(c.vm[e.id] || {}) }; delete e.manual; }
    c.vmFet = true; canvi = true;
  }
  c.tancades = c.tancades || {};
  for (const e of ll) {
    const ob = enquestaOberta(e);
    if (!ob && !c.tancades[e.id]) { c.tancades[e.id] = { v: { ...XC.resultats({ ...D, club: { ...c, tancades: {} } }, e).v }, quan: Date.now() }; canvi = true; }
    else if (ob && c.tancades[e.id]) { delete c.tancades[e.id]; canvi = true; }
  }
  const ids = new Set(ll.map(e => e.id));
  for (const k of ['tancades', 'vm']) for (const id of Object.keys(c[k] || {})) if (!ids.has(id)) { delete c[k][id]; canvi = true; }
  return canvi;
}
function barresEnquesta(e, R, meu) {
  const max = Math.max(1, ...R.n);
  return el('div', { class: 'enq' }, e.opcions.map((o, i) => el('div', { class: 'enq-op' + (R.n[i] === max && R.total ? ' guanya' : '') + (meu === i ? ' meu' : '') },
    el('div', { class: 'enq-text' }, el('span', {}, o), el('b', {}, R.total ? Math.round(R.n[i] / R.total * 100) + '% · ' + R.n[i] : '0')),
    el('div', { class: 'enq-barra' }, el('i', { style: 'width:' + (R.total ? R.n[i] / R.total * 100 : 0) + '%' })))));
}
function pintaEnquestes() {
  const v = $('#v-enquestes');
  D.enquestes = D.enquestes || [];
  if (endrecaEnquestes()) desa();
  const ll = [...D.enquestes].sort((a, b) => (b.creada || 0) - (a.creada || 0));
  fills(v, titolVista(T('Enquestes'), T('Dates, recorreguts, equipació... que decideixi el club'), boto(T('Nova enquesta'), 'afegeix', () => editaEnquesta())),
    !S ? el('p', { class: 'avis-quadre' }, ic('info'), el('span', {}, T('Amb el club sincronitzat, els socis voten des del seu enllaç. Si no, pots apuntar els vots a mà.'))) : null,
    ll.length ? el('div', { class: 'graella' }, ll.map(e => {
      const R = resultats(e), ob = enquestaOberta(e);
      return el('div', { class: 'targeta' }, el('h3', {}, ic('llista'), e.titol),
        el('div', { class: 'fila', style: 'margin:-4px 0 10px' }, xip(ob ? T('Oberta') : T('Tancada'), ob ? 'verd' : ''), xip(T('{n} vots', { n: R.total })), e.tanca ? el('span', { class: 'gris petit' }, T('Fins al {d}', { d: new Date(e.tanca + 'T12:00').toLocaleDateString(L) })) : null),
        barresEnquesta(e, R),
        el('div', { class: 'botons' }, ob && esJunta() ? boto(T('Apunta un vot'), 'fet', () => votaAMa(e), 'sec petit') : null, boto(T('Qui ha votat'), 'socis', () => quiHaVotat(e), 'pla petit'),
          boto(T('Comparteix'), 'comparteix', () => comparteixText(e.titol, (D.club.nom ? D.club.nom + ' · ' : '') + e.titol + '\n\n' + e.opcions.map((o, i) => '- ' + o + ': ' + R.n[i]).join('\n')), 'pla petit'),
          boto(T('Edita'), 'llapis', () => editaEnquesta(e), 'pla petit')));
    })) : el('div', { class: 'buit' }, ic('llista'), el('p', {}, T('Encara no hi ha cap enquesta. Fes-ne una per decidir la data del sopar, el recorregut de la marxa o el color del mallot.'))));
}
async function editaEnquesta(e0) {
  const e = e0 ? JSON.parse(JSON.stringify(e0)) : { id: nouId(), titol: '', opcions: ['', ''], tanca: '', creada: Date.now(), tancada: false };
  const titol = entrada(e.titol, { maxlength: 120, placeholder: T('Ex.: Quin dia fem el sopar de final de temporada?') });
  const ops = el('textarea', { rows: 5, maxlength: 800, placeholder: T('Una opció per línia') }, e.opcions.filter(Boolean).join('\n'));
  const tanca = entrada(e.tanca, { type: 'date' });
  const tancada = el('input', { type: 'checkbox', checked: !!e.tancada });
  const ambVots = e0 && resultats(e0).total;
  const r = await dialeg(e0 ? T('Edita l\'enquesta') : T('Nova enquesta'), el('div', {}, camp(T('Pregunta'), titol), camp(T('Opcions'), ops, ambVots ? T('Ja hi ha vots: si canvies l\'ordre de les opcions, els vots aniran a una altra.') : null),
    camp(T('Es tanca el'), tanca, T('Opcional.')), e0 ? el('label', { class: 'check' }, tancada, el('span', {}, T('Tancada'))) : null),
  [...(e0 ? [[T('Esborra'), 'esborra', 'perill']] : []), [T('Cancel·la'), false], [T('Desa'), () => {
    if (!titol.value.trim()) { avis(T('Escriu la pregunta.')); return undefined; }
    if (ops.value.split('\n').filter(x => x.trim()).length < 2) { avis(T('Posa almenys dues opcions.')); return undefined; }
    return true;
  }]]);
  if (r === 'esborra') { if (await confirma(T('Esborra l\'enquesta'), T('S\'esborraran l\'enquesta i els vots.'), T('Esborra'), true)) { D.enquestes = D.enquestes.filter(x => x.id !== e.id); desa(); pintaEnquestes(); } return; }
  if (!r) return;
  Object.assign(e, { titol: titol.value.trim(), opcions: ops.value.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 12), tanca: tanca.value, tancada: tancada.checked });
  if (e0) Object.assign(e0, e); else D.enquestes.push(e);
  endrecaEnquestes();
  desa(); pintaEnquestes();
  if (!e0 && v2()) avisaSocis('enquesta', T('Enquesta nova'), T('«{t}»: vota des de l\'app.', { t: e.titol }) + (e.tanca ? ' ' + T('Es tanca el {d}.', { d: new Date(e.tanca + 'T12:00').toLocaleDateString(L) }) : ''), e.id);
}
async function votaAMa(e) {
  if (!esJunta() || !enquestaOberta(e)) return;
  const s = selector([['', T('Tria un soci')]].concat(D.socis.filter(x => x.actiu !== false).sort((a, b) => a.nom.localeCompare(b.nom, L)).map(x => [x.id, x.nom])), '');
  const o = selector([['', '–']].concat(e.opcions.map((x, i) => [String(i), x])), '');
  if (!await dialeg(T('Apunta un vot'), el('div', {}, camp(T('Soci'), s), camp(T('Vot'), o), el('p', { class: 'ajuda petit' }, T('Per als socis que t\'ho diuen de paraula. Si després voten amb el seu enllaç, compta el seu vot.'))), [[T('Cancel·la'), false], [T('Desa'), true]])) return;
  if (!s.value) return;
  endrecaEnquestes();
  const vm = D.club.vm = D.club.vm || {};
  vm[e.id] = vm[e.id] || {};
  if (o.value === '') delete vm[e.id][s.value]; else vm[e.id][s.value] = +o.value;
  desa(); pintaEnquestes();
}
function quiHaVotat(e) {
  const R = resultats(e);
  const no = D.socis.filter(x => x.actiu !== false && R.v[x.id] === undefined);
  dialeg(e.titol, el('div', {}, e.opcions.map((o, i) => el('div', { style: 'margin-bottom:10px' }, el('b', {}, o + ' (' + R.n[i] + ')'),
    el('div', { class: 'apuntats' }, Object.entries(R.v).filter(([, x]) => x === i).map(([id]) => el('span', { class: 'persona on' }, nomSoci(id) || '?'))))),
    el('b', { class: 'gris' }, T('Encara no han votat ({n})', { n: no.length })), el('div', { class: 'apuntats' }, no.map(x => el('span', { class: 'persona' }, x.nom)))), [[T('Tanca'), false]]);
}

// ================================================================== REGISTRE D'ACCIDENTS (Seguretat)
// el termini per comunicar un accident: el de la pòlissa del ferit (o el del club, per defecte 7 dies)
const terminiAccident = a => { const p = a && soci(a.soci) ? polissa(soci(a.soci)) : null; return +(p && p.dies) || +config('terminiAccident', 7); };
function xipTermini(a) {
  if (a.asseguranca) return xip(T('Comunicat'), 'verd');
  const q = XC.diesPerComunicar(a.dia, terminiAccident(a), new Date());
  return q < 0 ? xip(T('Termini passat ({n} dies)', { n: -q }), 'vermell') : xip(q === 1 ? T('Queda 1 dia per comunicar-ho') : T('Queden {n} dies per comunicar-ho', { n: q }), q <= 2 ? 'vermell' : 'taronja');
}
async function editaAccident(a0) {
  const ara = new Date();
  const a = a0 ? JSON.parse(JSON.stringify(a0)) : { id: nouId(), dia: avuiISO(), hora: String(ara.getHours()).padStart(2, '0') + ':' + String(ara.getMinutes()).padStart(2, '0'),
    sortida: '', soci: '', lloc: '', lat: null, lon: null, que: '', lesions: '', testimonis: '', trucat112: false, hospital: '', asseguranca: false, segellat: false, nota: '' };
  const dia = entrada(a.dia, { type: 'date' }), hora = entrada(a.hora, { type: 'time' });
  const sortides = D.sortides.filter(s => s.dia <= avuiISO()).sort((x, y) => y.dia.localeCompare(x.dia)).slice(0, 15);
  const sort = selector([['', '–']].concat(sortides.map(s => [s.id, new Date(s.dia + 'T12:00').toLocaleDateString(L) + ' · ' + (s.titol || nomTipus(s.tipus))])), a.sortida);
  const soc = selector([['', T('Algú que no és soci')]].concat([...D.socis].sort((x, y) => x.nom.localeCompare(y.nom, L)).map(s => [s.id, s.nom])), a.soci);
  const lloc = entrada(a.lloc, { maxlength: 160, placeholder: T('Carretera i quilòmetre, o on era') });
  let lat = a.lat, lon = a.lon;
  const coord = el('small', { class: 'gris' }, lat !== null ? lat.toFixed(5) + ', ' + lon.toFixed(5) : '');
  const gps = boto(T('Ubicació actual'), 'lloc', () => {
    if (!navigator.geolocation) { avis(T('Aquest aparell no dona la ubicació.')); return; }
    navigator.geolocation.getCurrentPosition(p => { lat = p.coords.latitude; lon = p.coords.longitude; coord.textContent = lat.toFixed(5) + ', ' + lon.toFixed(5); },
      () => avis(T('No s\'ha pogut saber la ubicació.')), { enableHighAccuracy: true, timeout: 15000 });
  }, 'sec petit');
  const que = el('textarea', { rows: 3, maxlength: 1500, placeholder: T('Com ha passat: caiguda, xoc, animal, vehicle...') }, a.que || '');
  const les = el('textarea', { rows: 2, maxlength: 800 }, a.lesions || '');
  const tes = entrada(a.testimonis, { maxlength: 300, placeholder: T('Noms i telèfons') });
  const t112 = el('input', { type: 'checkbox', checked: !!a.trucat112 }), hosp = entrada(a.hospital, { maxlength: 120 }), aseg = el('input', { type: 'checkbox', checked: !!a.asseguranca });
  const seg = el('input', { type: 'checkbox', checked: !!a.segellat });
  const nota = el('textarea', { rows: 2, maxlength: 800 }, a.nota || '');
  // quants dies queden (segons la pòlissa del ferit)
  const termini = el('div');
  const pintaTermini = () => {
    const x = { ...a, dia: dia.value || avuiISO(), soci: soc.value }, n = terminiAccident(x), q = XC.diesPerComunicar(x.dia, n, new Date()), p = x.soci ? polissa(soci(x.soci)) : null;
    fills(termini, el('div', { class: 'avis-quadre' + (!aseg.checked && q <= 2 ? ' vermell' : '') }, ic(aseg.checked ? 'fet' : 'rellotge'),
      el('span', {}, aseg.checked ? T('Comunicat enviat.') : q < 0 ? T('El termini de {n} dies per comunicar-ho a l\'assegurança ha passat fa {d} dies.', { n, d: -q })
        : q === 1 ? T('Queda 1 dia per comunicar-ho a l\'assegurança (termini de {n} dies).', { n }) : T('Queden {d} dies per comunicar-ho a l\'assegurança (termini de {n} dies).', { d: q, n }),
      p && (p.correu || p.tel) ? ' ' + [p.nom, p.correu, p.tel].filter(Boolean).join(' · ') : '')));
  };
  [dia, soc, aseg].forEach(x => { x.addEventListener('change', pintaTermini); });
  pintaTermini();
  const r = await dialeg(a0 ? T('Accident') : T('Registra un accident'), el('div', {},
    el('p', { class: 'ajuda' }, T('Apunta-ho com més aviat millor: l\'assegurança de la llicència demana el comunicat en un termini curt (per defecte, {n} dies).', { n: +config('terminiAccident', 7) })),
    termini,
    el('div', { class: 'camps' }, camp(T('Dia'), dia), camp(T('Hora'), hora), camp(T('Sortida'), sort), camp(T('Ferit'), soc)),
    camp(T('Lloc'), lloc), el('div', { class: 'fila', style: 'margin:-4px 0 10px' }, gps, coord),
    camp(T('Què ha passat'), que), camp(T('Lesions'), les), camp(T('Testimonis'), tes),
    el('label', { class: 'check' }, t112, el('span', {}, T('S\'ha trucat al 112'))), camp(T('Centre mèdic o hospital'), hosp),
    el('label', { class: 'check' }, seg, el('span', {}, T('Comunicat signat i segellat pel club'))),
    el('label', { class: 'check' }, aseg, el('span', {}, T('Comunicat enviat a l\'assegurança'))), camp(T('Notes'), nota)),
  [...(a0 ? [[T('Esborra'), 'esborra', 'perill']] : []), [T('Cancel·la'), false], [T('Desa'), true]], { ample: true, senseFocus: true });
  if (r === 'esborra') { if (await confirma(T('Esborra l\'accident'), T('No es podrà recuperar.'), T('Esborra'), true)) { D.accidents = D.accidents.filter(x => x.id !== a.id); desa(); pintaSeguretat(); } return; }
  if (!r) return;
  Object.assign(a, { dia: dia.value || avuiISO(), hora: hora.value, sortida: sort.value, soci: soc.value, lloc: lloc.value.trim(), lat, lon, que: que.value.trim(), lesions: les.value.trim(),
    testimonis: tes.value.trim(), trucat112: t112.checked, hospital: hosp.value.trim(), asseguranca: aseg.checked, segellat: seg.checked, nota: nota.value.trim() });
  D.accidents = D.accidents || [];
  if (a0) Object.assign(a0, a); else D.accidents.push(a);
  desa(); pintaSeguretat();
}
// el comunicat, amb l'ordre del part d'accident de l'assegurança de la llicència
function textAccident(a) {
  const s = D.sortides.find(x => x.id === a.sortida), so = soci(a.soci), p = so ? polissa(so) : null, c = D.club;
  const l = so && so.llicencia || {};
  const sec = t => ['', '— ' + t.toUpperCase() + ' —'];
  return [(c.nom || 'Xoriguer Club') + ' · ' + T('Comunicat d\'accident'),
    ...sec(T('Entitat')),
    T('Club') + ': ' + (c.nom || '–') + (c.sigles ? ' (' + c.sigles + ')' : ''),
    c.telefon || c.correu ? T('Contacte') + ': ' + [c.telefon, c.correu].filter(Boolean).join(' · ') : null,
    p ? T('Pòlissa') + ': ' + [p.nom, p.asseguradora, p.num ? T('núm. {n}', { n: p.num }) : ''].filter(Boolean).join(' · ') : null,
    ...sec(T('Lesionat')),
    T('Nom') + ': ' + (so ? so.nom : '–'),
    so && so.naixement ? T('Data de naixement') + ': ' + new Date(so.naixement + 'T12:00').toLocaleDateString(L) : null,
    so ? T('Llicència') + ': ' + [nomTipusLlic(XC.tipusLlicencia(so)), l.num, l.federacio, l.caduca ? T('fins al {d}', { d: new Date(l.caduca + 'T12:00').toLocaleDateString(L) }) : ''].filter(Boolean).join(' · ') : null,
    so && so.telefon ? T('Telèfon') + ': ' + so.telefon : null,
    ...sec(T('Accident')),
    T('Dia') + ': ' + new Date(a.dia + 'T12:00').toLocaleDateString(L) + (a.hora ? ' ' + a.hora : ''),
    T('Activitat') + ': ' + (s ? nomTipus(s.tipus) + ' · ' + (s.titol || '') : T('Sortida del club')),
    T('Lloc') + ': ' + (a.lloc || '–') + (a.lat !== null && a.lat !== undefined ? ' (' + a.lat.toFixed(5) + ', ' + a.lon.toFixed(5) + ')' : ''),
    T('Què ha passat') + ': ' + (a.que || '–'),
    T('Lesions') + ': ' + (a.lesions || '–'),
    a.testimonis ? T('Testimonis') + ': ' + a.testimonis : null,
    ...sec(T('Assistència')),
    T('S\'ha trucat al 112') + ': ' + (a.trucat112 ? T('Sí') : T('No')),
    T('Centre mèdic o hospital') + ': ' + (a.hospital || '–'),
    '', T('Comunicat signat i segellat pel club') + ': ' + (a.segellat ? T('Sí') : T('No')),
    T('Data del comunicat') + ': ' + new Date().toLocaleDateString(L)].filter(x => x !== null).join('\n');
}
function targetaAccidents() {
  const ll = [...(D.accidents || [])].sort((x, y) => (y.dia + y.hora).localeCompare(x.dia + x.hora));
  return el('div', { class: 'targeta' }, el('h3', {}, ic('avis'), T('Registre d\'accidents')),
    ll.length ? el('div', {}, ll.slice(0, 8).map(a => el('div', { class: 'item clic', style: 'padding:8px 0', onclick: () => editaAccident(a) },
      el('div', { class: 'cos' }, el('b', {}, nomSoci(a.soci) || T('Accident')), el('small', {}, new Date(a.dia + 'T12:00').toLocaleDateString(L) + (a.lloc ? ' · ' + a.lloc : ''))),
      xipTermini(a),
      el('button', { class: 'boto-ic', type: 'button', 'aria-label': T('Comparteix'), onclick: ev => { ev.stopPropagation(); comparteixText(T('Comunicat d\'accident'), textAccident(a)); } }, ic('comparteix')))))
      : el('p', { class: 'ajuda' }, T('Apunta-hi els accidents: dia, lloc, què ha passat i lesions. Et servirà per al comunicat a l\'assegurança de la llicència.')),
    el('div', { class: 'botons' }, boto(T('Registra un accident'), 'afegeix', () => editaAccident(), 'sec')));
}

// ================================================================== NORMES SIGNADES (una vegada per temporada)
const DESCARREC = () => T('Declaro que conec i accepto les normes del club, que estic en condicions físiques de participar en les sortides, que porto la bicicleta en bon estat i casc, i que circulo sota la meva responsabilitat respectant el codi de circulació.');
// La del soci (amb el seu enllaç) va a 'sg:<soci>:<temporada>' i només l'escriu ell. La que recull el personal en persona
// («Signa aquí») va a D.firmes (fp:, àmbit act) i diu qui l'ha recollida: «presencial, recollida per ...».
const clauFirma = (sid, any) => 'sg:' + sid + ':' + (any || temporada());
// les normes (sense tipus) i l'autorització del tutor d'un menor (tipus 'tutor'; la del seu enllaç va a 'sg:<soci>:t<temporada>')
const firmaPresencial = (sid, any, Dd = D, tipus) => (Dd.firmes || []).filter(f => f && f.soci === sid && f.any === (any || temporada(null, Dd)) && (f.tipus || '') === (tipus || '')).sort((x, y) => (y.quan || 0) - (x.quan || 0))[0] || null;
const firmaDe = (sid, any) => (D.resp || {})[clauFirma(sid, any)] || firmaPresencial(sid, any);
const autoritzacioDe = (sid, any, Dd = D) => (Dd.resp || {})['sg:' + sid + ':t' + (any || temporada(null, Dd))] || firmaPresencial(sid, any, Dd, 'tutor');
const TEXT_AUTORITZACIO = () => T('Com a pare, mare o tutor legal, autoritzo el menor a participar en les sortides i activitats del club aquesta temporada, sota la supervisió dels responsables del club, i declaro que les dades de contacte i de salut que he donat són correctes.');
// l'autorització del tutor, signada en persona (al mòbil del club)
async function signaAutoritzacio(so) {
  if (S && (SINC.versio || 0) < 3) { avis(T('Per recollir signatures aquí cal actualitzar el servidor del club (Ajustos).')); return null; }
  const tut = (so.tutors || [])[0] || {};
  const nom = entrada(tut.nom || '', { maxlength: 80 }), pad = padFirma();
  const ok = await dialeg(T('Autorització del tutor {t}', { t: nomTmp() }), el('div', {}, el('p', {}, el('b', {}, so.nom)), el('p', { class: 'ajuda' }, TEXT_AUTORITZACIO()),
    camp(T('Nom del tutor'), nom), pad.node),
  [[T('Cancel·la'), false], [T('Signa'), () => (!nom.value.trim() ? (avis(T('Escriu el nom.')), undefined) : pad.buit() ? (avis(T('Falta la firma.')), undefined) : true)]], { ample: true, senseFocus: true });
  if (!ok) return null;
  const f = { id: nouId(), soci: so.id, any: temporada(), tipus: 'tutor', nom: nom.value.trim(), firma: pad.png(), quan: Date.now(), per: S ? (S.nom || S.login) : (D.club.nom || T('el club')) };
  D.firmes = D.firmes || []; D.firmes.push(f); desa();
  return f;
}
const textFirma = f => T('Signat el {d}', { d: new Date(f.quan).toLocaleDateString(L) }) + (f.per ? ' · ' + T('presencial, recollida per {u}', { u: f.per }) : f.club ? ' · ' + T('presencial') : '');
function padFirma() {
  const cv = el('canvas', { width: 500, height: 180, class: 'firma' });
  const ctx = cv.getContext('2d');
  let tracant = false, buit = true, ult = null;
  const neteja = () => { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, cv.width, cv.height); buit = true; };
  neteja();
  ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1E2A3B';
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); tracant = true; ult = pos(e); e.preventDefault(); };
  cv.onpointermove = e => { if (!tracant) return; const p = pos(e); ctx.beginPath(); ctx.moveTo(ult[0], ult[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); ult = p; buit = false; };
  cv.onpointerup = cv.onpointercancel = () => { tracant = false; };
  return { node: el('div', { class: 'firma-caixa' }, cv, el('div', { class: 'fila' }, el('small', { class: 'gris' }, T('Signa amb el dit o el ratolí')), boto(T('Esborra'), 'desfes', neteja, 'pla petit'))),
    buit: () => buit, png: () => cv.toDataURL('image/png') };
}
// el text que se signa
const textNormes = (normes, descarrec) => el('div', { class: 'targeta', style: 'background:var(--camp);box-shadow:none' },
  el('ol', { class: 'normes' }, (normes || []).map(n => el('li', {}, n))), el('p', { style: 'margin:10px 0 0;font-weight:600' }, descarrec));
// formulari de signatura -> {nom, firma, quan} o null
async function signa(nomInicial, normes, descarrec) {
  const nom = entrada(nomInicial || '', { maxlength: 80 }), pad = padFirma();
  const ok = await dialeg(T('Signa les normes {t}', { t: nomTmp() }), el('div', {}, textNormes(normes, descarrec), camp(T('Nom i cognoms'), nom), pad.node),
    [[T('Cancel·la'), false], [T('Signa'), () => (!nom.value.trim() ? (avis(T('Escriu el nom.')), undefined) : pad.buit() ? (avis(T('Falta la firma.')), undefined) : true)]], { ample: true, senseFocus: true });
  return ok ? { nom: nom.value.trim(), firma: pad.png(), quan: Date.now() } : null;
}
function signatures() {
  const act = D.socis.filter(s => s.actiu !== false).sort((a, b) => a.nom.localeCompare(b.nom, L));
  const cos = el('div');
  const pinta = () => fills(cos, el('p', { class: 'ajuda' }, T('Cada temporada, els socis signen que coneixen les normes i el descàrrec de responsabilitat. Ho poden fer des del seu enllaç o aquí mateix, al teu mòbil.')),
    el('div', { class: 'llista', style: 'box-shadow:none;background:var(--camp);max-height:55vh;overflow:auto' }, act.map(s => {
      const f = firmaDe(s.id);
      return el('div', { class: 'item', style: 'padding:8px 12px' }, avatar(s), el('div', { class: 'cos' }, el('b', {}, s.nom), el('small', {}, f ? textFirma(f) : T('Encara no ha signat'))),
        f ? boto(T('Mira'), 'carnet', () => dialeg(s.nom, el('div', {}, el('p', {}, f.nom + ' · ' + new Date(f.quan).toLocaleString(L)), f.per || f.club ? el('p', { class: 'ajuda petit' }, textFirma(f)) : null,
          /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(f.firma || '') ? el('img', { src: f.firma, alt: '', class: 'firma-img' }) : null), [[T('Tanca'), false]]), 'pla petit')
          : boto(T('Signa aquí'), 'llapis', async () => {
            if (S && (SINC.versio || 0) < 3) { avis(T('Per recollir signatures aquí cal actualitzar el servidor del club (Ajustos).')); return; }
            const r = await signa(s.nom, D.normes, D.club.descarrec || DESCARREC());
            if (r) { D.firmes = D.firmes || []; D.firmes.push({ id: nouId(), soci: s.id, any: temporada(), ...r, per: S ? (S.nom || S.login) : (D.club.nom || T('el club')) }); desa(); pinta(); }
          }, 'sec petit'));
    })));
  pinta();
  dialeg(T('Signatures de les normes {t}', { t: nomTmp() }), cos, [[T('Tanca'), false]], { ample: true, senseFocus: true }).then(() => { if (vista === 'seguretat') pintaSeguretat(); });
}
async function editaDescarrec() {
  const t = el('textarea', { rows: 6, maxlength: 2000 }, D.club.descarrec || DESCARREC());
  const r = await dialeg(T('Text que signen els socis'), camp(T('Descàrrec de responsabilitat'), t, T('Va després de les normes del grup.')), [[T('Per defecte'), 'def', 'pla'], [T('Cancel·la'), false], [T('Desa'), true]]);
  if (r === 'def') D.club.descarrec = ''; else if (r) D.club.descarrec = t.value.trim(); else return;
  desa(); pintaSeguretat();
}
function targetaSignatures() {
  const act = D.socis.filter(s => s.actiu !== false), fets = act.filter(s => firmaDe(s.id)).length;
  return el('div', { class: 'targeta' }, el('h3', {}, ic('llapis'), T('Normes signades {t}', { t: nomTmp() })),
    el('div', { class: 'xifres', style: 'margin:0 0 8px' }, xifra(T('Han signat'), fets + ' / ' + act.length, '', 'fet')),
    el('div', { class: 'botons' }, boto(T('Signatures'), 'llapis', signatures, 'sec petit'), esJunta() ? boto(T('Edita el text'), 'llapis', editaDescarrec, 'pla petit') : null));
}

// ================================================================== CARNET DE SOCI
function qrCanvas(text, nivell, mida) {
  const cv = document.createElement('canvas');
  try {
    const q = qrcode(0, nivell || 'M'); q.addData(text, 'Byte'); q.make();
    const n = q.getModuleCount(), marge = 2;
    cv.width = cv.height = (n + 2 * marge) * mida;
    const g = cv.getContext('2d'); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#1E2A3B';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect((c + marge) * mida, (r + marge) * mida, mida, mida);
  } catch (e) { cv.width = cv.height = 1; }
  return cv;
}
// fitxa del carnet: la calcula la junta i, amb el club sincronitzat, arriba al soci pel seu enllaç ('fs:<soci>')
function fitxaSoci(Dd, s) {
  if (!s || s.actiu === false) return null;
  const tmp = temporada(null, Dd), E = XC.estadistiques(Dd, tmp, new Date(), mesTmp(Dd)).per[s.id] || { km: 0, sortides: 0 };
  const G = Dd.grups.find(g => g.id === s.grup) || {};
  const tl = XC.tipusLlicencia(s), p = XC.polissaDe(Dd.club.polisses, tl), menor = XC.esMenor(s);
  // només el que el soci ha de veure de si mateix: res de la salut, ni la data de naixement ni els tutors
  return { id: s.id, club: Dd.club.nom || '', sigles: Dd.club.sigles || '', nom: s.nom, num: s.num || '', grup: G.nom || '', color: G.color || '',
    tipus: s.tipus || 'ciclista',
    llicencia: { num: (s.llicencia || {}).num || '', federacio: (s.llicencia || {}).federacio || '', caduca: (s.llicencia || {}).caduca || '', tipus: tl },
    quota: XC.quotaPagada(s, tmp), temporada: tmp, nomTemporada: nomTmp(tmp, Dd), km: Math.round(E.km || 0), sortides: E.sortides || 0, foto: s.foto || '',
    firma: (firmaPresencial(s.id, tmp, Dd) || {}).quan || 0,
    menor, menor14: XC.menor14(s), autoritzacio: menor ? (firmaPresencial(s.id, tmp, Dd, 'tutor') || {}).quan || 0 : 0,
    consent: Object.fromEntries(Object.entries(XC.consentiments({ id: s.id, consent: s.consent }, null)).map(([k, v]) => [k, { si: v.si, quan: v.quan }])),
    assistencia: p && p.tel ? { nom: p.nom || '', tel: p.tel } : null };
}
function targetaCarnet(c) {
  const lic = c.llicencia || {}, est = lic.caduca ? XC.estatLlicencia({ llicencia: lic }) : 'cap';
  const text = [c.club, T('Soci') + (c.num ? ' ' + c.num : '') + ': ' + c.nom, lic.num ? T('Llicència {n}', { n: lic.num }) + (lic.federacio ? ' (' + lic.federacio + ')' : '') + (lic.caduca ? ' · ' + T('fins al {d}', { d: lic.caduca }) : '') : '',
    T('Quota {t}', { t: c.nomTemporada || c.temporada }) + ': ' + (c.quota ? T('pagada') : T('pendent'))].filter(Boolean).join('\n');
  const qr = el('div', { class: 'carnet-qr' }, qrCanvas(text, 'M', 3));
  const av = el('div', { class: 'avatar carnet-foto' }, c.foto ? '' : inicials(c.nom));
  if (c.foto) av.style.backgroundImage = 'url("' + c.foto + '")';
  return el('div', { class: 'carnet' },
    el('div', { class: 'carnet-cap' }, el('b', {}, c.club || 'Xoriguer Club'), el('span', {}, T('Carnet de soci') + ' ' + (c.nomTemporada || c.temporada))),
    el('div', { class: 'carnet-cos' }, av,
      el('div', { class: 'carnet-dades' }, el('div', { class: 'carnet-nom' }, c.nom), c.num ? el('div', {}, T('Soci núm. {n}', { n: c.num })) : null,
        c.grup ? el('div', {}, el('span', { class: 'punt-grup', style: 'background:' + (/^#[0-9a-f]{6}$/i.test(c.color) ? c.color : '#8E99AA') }), ' ', c.grup) : null,
        lic.num ? el('div', {}, T('Llicència {n}', { n: lic.num }) + (lic.federacio ? ' · ' + lic.federacio : '')) : el('div', { class: 'gris2' }, T('Sense llicència')),
        lic.caduca ? el('div', { class: est === 'caducada' ? 'vermell' : est === 'aviat' ? 'taronja' : '' }, T('Vàlida fins al {d}', { d: new Date(lic.caduca + 'T12:00').toLocaleDateString(L) })) : null),
      qr),
    el('div', { class: 'carnet-peu' }, el('span', { class: c.quota ? 'ok' : 'pend' }, c.quota ? T('Quota {t} pagada', { t: c.nomTemporada || c.temporada }) : T('Quota {t} pendent', { t: c.nomTemporada || c.temporada })),
      el('span', {}, T('{k} km · {n} sortides', { k: nf(c.km || 0), n: c.sortides || 0 }))));
}
function mostraCarnet(s) {
  const c = fitxaSoci(D, s);
  if (!c) { avis(T('Els socis de baixa no tenen carnet.')); return; }
  dialeg(T('Carnet de soci'), el('div', {}, targetaCarnet(c)), [[T('Tanca'), false]]);
}

// ================================================================== CLUB SINCRONITZAT (servidor del club, js/sinc.js)
// Cada club té el seu servidor al SEU compte de Cloudflare (gratuït). Les dades hi van xifrades: ni Cloudflare ni Xoriguer
// no les poden llegir. La sessió (S) es desa xifrada a l'aparell ('xoriguer-club-sessio').
let S = null;
const SINC = { motor: null, error: null, darrera: 0, inter: null, t: null, forca: false };
const ERRORS = {
  xarxa: 'No hi ha connexió amb el servidor del club.', contrasenya: 'L\'usuari o la contrasenya no són bons.', bloquejat: 'Massa intents: espera 10 minuts.',
  'sessio-caducada': 'La sessió s\'ha tancat: torna a entrar.', 'sense-sessio': 'La sessió s\'ha tancat: torna a entrar.', 'usuari-desactivat': 'El club ha desactivat aquest usuari.',
  'acces-retirat': 'El club ha retirat aquest enllaç.', 'ja-iniciat': 'Aquest servidor ja té un club. Entra-hi amb el teu usuari.', 'login-repetit': 'Ja hi ha un usuari amb aquest nom.',
  'darrer-admin': 'Ha de quedar almenys un administrador.', 'nomes-admin': 'Només ho pot fer un administrador.', 'massa-intents': 'Massa peticions: espera una estona.',
  'contrasenya-vella': 'La contrasenya d\'ara no és bona.', vell: 'Escriu la contrasenya d\'ara.',
  'usuari-esborrat': 'El club ha esborrat aquest usuari.', 'nomes-junta': 'Només ho pot fer la junta.', 'massa-respostes': 'Massa respostes: parla amb el club.',
};
const textError = e => { const c = (e && (e.codi || e.message)) || e; return ERRORS[c] ? T(ERRORS[c]) : T('Error: {e}', { e: String(c || '?') }); };
const nomRol = r => ({ admin: T('Administrador'), junta: T('Junta'), capita: T('Cap de grup') })[r] || r;
const ocupat = () => !SINC.forca && !!document.querySelector('.dialeg-fons');
const desaS = () => XCaixa.desa('sessio', S);
const MIDA_MAX = 25e6;   // còpies .json i CSV: com a molt 25 MB
function programaSinc(ms) { if (!S || !SINC.motor) return; clearTimeout(SINC.t); SINC.t = setTimeout(sincronitza, ms); }
async function sincronitza() {
  if (!S || !SINC.motor) return;
  if (ocupat()) { programaSinc(4000); return; }
  let canvi = false;
  try {
    const r = await SINC.motor.sincronitza();
    canvi = !!r.baixats; SINC.error = null; SINC.darrera = Date.now();
    pontsAlDia();
    if (!SINC.versio || Date.now() - (SINC.vistVersio || 0) > 6 * 3600000) { SINC.vistVersio = Date.now(); await miraServidor(); }
    enviaCua(); programaRecordatoris();
    if (endrecaEnquestes()) desa();
    retiraPendents().catch(() => {});
  } catch (e) {
    SINC.error = e.codi || e.message;
    if (SINC.error === 'usuari-desactivat') { await surtDelClub(true); dialeg(T('Accés retirat'), el('p', { class: 'ajuda' }, T('El club ha desactivat el teu usuari. Les dades del club s\'han esborrat d\'aquest aparell.'))); return; }
    if (SINC.error === 'usuari-esborrat') { await surtDelClub(true); dialeg(T('Accés retirat'), el('p', { class: 'ajuda' }, T('El club ha esborrat el teu usuari. Les dades del club s\'han esborrat d\'aquest aparell.'))); return; }
  }
  XCaixa.desa('', D);
  aplicaPermisos();
  if (canvi && !ocupat()) refresca(); else pintaSinc();
}
function engegaClub() {
  if (!S || SINC.motor) return;
  SINC.motor = XSinc.motor({ S: () => S, dades: () => D, ocupat, desa: desaS, pub: vistaPublica, fitxa: fitxaSoci, aplicat: () => pontsAlDia(),
    error: e => console.warn('Xoriguer Club: no s\'ha pogut preparar el que veuen els socis', e) });
  pontsAlDia();
  sincronitza();
  // cada 30 s; pel pont (el servidor del club no respon), cada 2 minuts (Apps Script té un límit de crides al dia)
  SINC.inter = setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    if (XSinc.estatPont(S.url) && Date.now() - SINC.darrera < 115000) return;
    sincronitza();
  }, 30000);
}
function aturaClub() { clearInterval(SINC.inter); clearTimeout(SINC.t); SINC.motor = null; SINC.error = null; }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') programaSinc(300); });
window.addEventListener('online', () => programaSinc(300));
function textSinc() {
  if (!S) return '';
  if (SINC.error) return T('No sincronitzat: {e}', { e: textError(SINC.error) });
  if (!SINC.darrera) return T('Sincronitzant...');
  return T('Sincronitzat a les {h}', { h: new Date(SINC.darrera).toLocaleTimeString(L, { hour: '2-digit', minute: '2-digit' }) }) + (XSinc.estatPont(S.url) ? ' · ' + T('pel pont') : '');
}
function pintaSinc() {
  document.querySelectorAll('.sinc-estat').forEach(e => { e.textContent = textSinc(); e.classList.toggle('error', !!SINC.error); e.hidden = !S; });
}
// el que veuen els socis amb el seu enllaç ('pb'): les sortides de les properes setmanes, les rutes que hi surten, avisos,
// enquestes obertes, normes, la clàusula de protecció de dades i (si el club vol) la classificació, només amb els socis
// que hi han consentit. Mai telèfons, correus, quotes, dades de salut, dades de menors ni convidats.
function vistaPublica(Dd) {
  const a = avuiISO(), dsum = n => { const d = new Date(); d.setDate(d.getDate() + n); return XC.diaISO(d); };
  const des = dsum(-14), fins = dsum(70);
  const nom = id => (Dd.socis.find(x => x.id === id) || {}).nom || '';
  const sortides = Dd.sortides.filter(s => s.dia >= des && s.dia <= fins).sort((x, y) => (x.dia + x.hora).localeCompare(y.dia + y.hora)).map(s => {
    const perGrup = XC.perGrup(apuntatsDe(s, Dd), nom);
    const grups = (s.grups || []).map(g => { const G = (Dd.grups || []).find(x => x.id === g.id);
      return { id: g.id, km: g.km || '', desn: g.desn || '', ruta: g.ruta || '', cap: nom(g.cap), escombra: nom(g.escombra), reagrupa: XC.normaGrup(s, g, G, 'reagrupa'), noDeixar: XC.normaGrup(s, g, G, 'noDeixar') }; });
    return { id: s.id, tipus: s.tipus, titol: s.titol || '', dia: s.dia, hora: s.hora, trobada: s.trobada || '', cafe: s.cafe || '', nota: s.nota || '', noDeixar: grups.some(g => g.noDeixar),
      estat: s.estat || '', motiu: s.motiu || '', lat: s.lat ?? null, lon: s.lon ?? null,
      grups,
      apuntats: perGrup, cotxes: (s.cotxes || []).map(c => ({ conductor: c.conductor || '', places: c.places || 0, ocupants: c.ocupants || '' })) };
  });
  const usades = new Set(sortides.flatMap(s => s.grups.map(g => g.ruta)).filter(Boolean));
  const rutes = Dd.rutes.filter(r => usades.has(r.id)).map(r => ({ id: r.id, nom: r.nom, tipus: r.tipus, km: r.km, desn: r.desn, nota: r.nota || '', punts: XC.simplifica(r.punts, 500) }));
  const c = Dd.club;
  const tmp = temporada(null, Dd), est = Dd.club.ranqPublic === false ? null : XC.estadistiques(Dd, tmp, new Date(), mesTmp(Dd)).per;
  // només els que han consentit sortir a la classificació
  const vol = id => { const so = Dd.socis.find(x => x.id === id); return !!so && XC.consent(so, Dd.resp, 'ranq'); };
  const ranq = est ? Object.entries(est).filter(([id]) => vol(id)).map(([id, e]) => ({ nom: nom(id), km: Math.round(e.km || 0), n: e.sortides || 0 })).filter(x => x.nom && x.km > 0).sort((x, y) => y.km - x.km).slice(0, 40) : null;
  const enq = (Dd.enquestes || []).filter(e => enquestaOberta(e)).map(e => { const R = resultats(e, Dd); return { id: e.id, titol: e.titol, opcions: e.opcions, tanca: e.tanca || '', n: R.n, total: R.total }; });
  return { v: 1, temporada: tmp, nomTemporada: nomTmp(tmp, Dd), clausula: clausula(Dd), limitConvidat: Math.max(1, +Dd.club.limitConvidat || 3), club: { nom: c.nom || '', sigles: c.sigles || '', poble: c.poble || '', lat: c.lat ?? null, lon: c.lon ?? null, trobada: c.trobada || '', hora: c.hora || '', web: c.web || '', correu: c.correu || '', telefon: c.telefon || '', logo: c.logo || '', pont: c.pont || '' },
    grups: Dd.grups, normes: Dd.normes || [], descarrec: c.descarrec || '', sortides, rutes,
    avisos: [...(Dd.avisos || [])].sort((x, y) => (y.data || 0) - (x.data || 0)).slice(0, 10).map(x => ({ id: x.id, data: x.data, text: x.text })), enquestes: enq, ranquing: ranq, repte: Dd.repte || 0 };
}
// ---- crear el servidor
const passos = l => el('ol', { class: 'passos' }, l.map(x => el('li', { html: x })));
const enllacExt = (url, text) => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;
function transportCF(token) {
  if (window.XEscriptori && window.XEscriptori.cf) return (m, r, c) => window.XEscriptori.cf(m, r, c, token);
  const cap = window.Capacitor, H = cap && cap.Plugins && cap.Plugins.CapacitorHttp;
  if (H && cap.isNativePlatform && cap.isNativePlatform()) {
    return async (m, r, c) => {
      const res = await H.request({ url: 'https://api.cloudflare.com/client/v4' + r, method: m, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, data: c });
      return typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
    };
  }
  return null;
}
function campsAdmin() {
  const nomA = entrada('', { maxlength: 60, placeholder: T('Nom i cognom'), autocomplete: 'name' });
  const login = entrada('', { maxlength: 40, placeholder: T('p. ex. presidencia'), autocapitalize: 'none', autocomplete: 'username' });
  const pw = entrada('', { type: 'password', autocomplete: 'new-password' }), pw2 = entrada('', { type: 'password', autocomplete: 'new-password' });
  return {
    nodes: [el('h2', {}, ic('persona'), T('El teu usuari (administrador del club)')), el('div', { class: 'camps dos' }, camp(T('Nom'), nomA), camp(T('Usuari'), login)),
      el('div', { class: 'camps dos' }, camp(T('Contrasenya'), pw, T('Mínim 8 caràcters.')), camp(T('Repeteix-la'), pw2))],
    valors: () => {
      const l = login.value.trim().toLowerCase();
      if (!/^[a-z0-9._-]{2,40}$/.test(l)) { avis(T('L\'usuari només pot tenir lletres sense accents, números, punts i guions.')); return null; }
      if (pw.value.length < 8) { avis(T('La contrasenya ha de tenir almenys 8 caràcters.')); return null; }
      if (pw.value !== pw2.value) { avis(T('Les dues contrasenyes no coincideixen.')); return null; }
      return { login: l, nom: nomA.value.trim() || l, contrasenya: pw.value };
    },
  };
}
function progres(titol) {
  const txt = el('p', { class: 'ajuda' }, T('Un moment...'));
  const fons = el('div', { class: 'dialeg-fons' }, el('div', { class: 'dialeg', role: 'dialog' }, el('div', { class: 'dialeg-cap' }, el('h3', {}, titol)), el('div', { class: 'progres-club' }, el('span', { class: 'roda' }), txt)));
  document.body.append(fons);
  return { diu: t => { txt.textContent = t; }, tanca: () => fons.remove() };
}
async function codiServidor() { return (await fetch('servidor/worker.js', { cache: 'no-store' })).text(); }
async function creaServidor() {
  const tokenI = entrada('', { type: 'password', placeholder: T('Enganxa aquí el token'), spellcheck: 'false' });
  const adm = campsAdmin(), pot = !!transportCF('x');
  let aMa = false;
  const cos = el('div', { class: 'guia-club' },
    el('p', { class: 'ajuda' }, T('El servidor del club és vostre: va al compte de Cloudflare del club (gratuït). Hi van les dades xifrades: ni Cloudflare ni Xoriguer no les poden llegir.')),
    passos([
      T('Crea un compte gratuït a {l} amb el <b>correu del club</b> (no el personal: les juntes canvien) i confirma el correu.', { l: enllacExt('https://dash.cloudflare.com/sign-up', 'cloudflare.com') }),
      T('Ves a {l} i toca <b>Create Token</b>.', { l: enllacExt('https://dash.cloudflare.com/profile/api-tokens', 'My Profile → API Tokens') }),
      T('A la plantilla <b>Edit Cloudflare Workers</b>, toca <b>Use template</b>.'),
      T('A <b>Permissions</b>, toca <b>+ Add more</b> i afegeix: <b>Account · D1 · Edit</b>.'),
      T('A <b>Account Resources</b> tria el compte del club; a <b>Zone Resources</b>, <b>All zones</b>.'),
      T('<b>Continue to summary</b> → <b>Create Token</b>. Copia el token i enganxa\'l aquí:'),
    ]),
    pot ? camp(T('Token de Cloudflare'), tokenI, T('Només es fa servir ara, per crear el servidor; no es guarda.'))
      : el('p', { class: 'avis-quadre' }, ic('info'), el('span', {}, T('Des de la web no es pot parlar amb Cloudflare: fes aquest pas amb l\'app de Windows o la d\'Android, o instal·la el servidor a mà. Després, la resta de persones ja poden fer servir la web.'))),
    ...adm.nodes,
    el('p', { class: 'ajuda petit' }, el('button', { class: 'enllac', type: 'button', onclick: () => { aMa = true; document.querySelector('.dialeg-fons')?.tanca(null); } }, T('Prefereixo instal·lar-lo a mà'))));
  const ok = await dialeg(T('Crea el servidor del club'), cos, [[T('Cancel·la'), false], ...(pot ? [[T('Crea el servidor'), true]] : [])], { ample: true, senseFocus: true });
  if (aMa) { servidorAMa(); return; }
  if (!ok) return;
  const token = tokenI.value.trim();
  if (!token) { avis(T('Enganxa el token de Cloudflare.')); return; }
  const a = adm.valors();
  if (!a) return;
  const pr = progres(T('Creant el servidor del club'));
  const PASSOS = { compte: 'Mirant el compte de Cloudflare...', subdomini: 'Preparant l\'adreça workers.dev...', base: 'Creant la base de dades...', worker: 'Instal·lant el servidor...', espera: 'Esperant que respongui (pot trigar un parell de minuts el primer cop)...' };
  try {
    const inst = await XSinc.installa(transportCF(token), await codiServidor(), p => pr.diu(T(PASSOS[p] || p)));
    pr.diu(T('Pujant les dades del club (xifrades)...'));
    await iniciaAmb(inst.url, inst.inici, a);
    pr.tanca();
    await dialeg(T('Club a punt'), el('div', {}, el('p', { class: 'ajuda' }, T('El servidor del club funciona i les dades ja hi són. Ara crea els usuaris de la junta i dels caps de grup, i els enllaços dels socis.')),
      el('p', { class: 'ajuda' }, T('Adreça del club:'), ' ', el('b', { class: 'trenca' }, inst.url))));
    pintaAjustos();
  } catch (e) {
    pr.tanca();
    const msg = e.message === 'no-respon' ? T('El servidor s\'ha creat però encara no respon. Espera uns minuts i torna-ho a provar amb el mateix token: no es duplicarà res.')
      : /auth|token|10000|9109|6003|6111|header|permission/i.test(e.message + (e.codis || []).join(' ')) ? T('Cloudflare no accepta el token. Revisa que tingui els permisos «Workers Scripts · Edit» i «D1 · Edit».')
        : textError(e) + (e.message && !ERRORS[e.codi] ? ' (' + e.message + ')' : '');
    await dialeg(T('No s\'ha pogut crear'), el('p', { class: 'ajuda' }, msg));
  }
}
async function iniciaAmb(url, inici, a) {
  S = await XSinc.iniciaClub(url, inici, a);
  await desaS();
  engegaClub();
  await sincronitzaJa();
}
async function sincronitzaJa() {
  SINC.forca = true;
  try { await SINC.motor.sincronitza(); await SINC.motor.sincronitza(); SINC.error = null; SINC.darrera = Date.now(); } catch (e) { SINC.error = e.codi || e.message; } finally { SINC.forca = false; }
  XCaixa.desa('', D); aplicaPermisos();
}
async function servidorAMa() {
  const url = entrada('', { placeholder: 'https://xoriguer-club-servidor.el-vostre-club.workers.dev', autocapitalize: 'none', spellcheck: 'false' });
  const adm = campsAdmin();
  const cos = el('div', { class: 'guia-club' },
    passos([
      T('Entra al compte de Cloudflare del club ({l}).', { l: enllacExt('https://dash.cloudflare.com', 'dash.cloudflare.com') }),
      T('<b>Storage & Databases → D1 → Create</b>: base de dades amb el nom <b>xoriguer-club-servidor</b>.'),
      T('<b>Compute → Workers & Pages → Create → Start with Hello World</b>, posa-li de nom <b>xoriguer-club-servidor</b> i <b>Deploy</b>.'),
      T('<b>Edit code</b>: esborra el que hi ha, enganxa el codi del servidor i <b>Deploy</b>.'),
      T('<b>Settings → Bindings → Add → D1 database</b>: nom de la variable <b>DB</b> i la base de dades d\'abans.'),
      T('Copia l\'adreça <b>…workers.dev</b> del Worker i enganxa-la aquí.'),
    ]),
    el('div', { class: 'botons' }, boto(T('Copia el codi del servidor'), 'copia', async () => { try { await navigator.clipboard.writeText(await codiServidor()); avis(T('Codi copiat.')); } catch (e) { avis(T('No s\'ha pogut copiar.')); } }, 'sec petit'),
      boto(T('Baixa el codi'), 'baixa', async () => baixa(await codiServidor(), 'worker.js', 'text/javascript'), 'pla petit')),
    el('p', { class: 'avis-quadre' }, ic('alerta'), el('span', {}, T('Connecta l\'app just després del Deploy: fins que el club no té administrador, qualsevol que conegui l\'adreça del Worker se\'n podria fer administrador. Si l\'app diu que aquest servidor ja té un club i no l\'has iniciat tu, esborra el Worker i la base de dades i torna a començar.'))),
    camp(T('Adreça del servidor'), url), ...adm.nodes);
  if (!await dialeg(T('Instal·la el servidor a mà'), cos, [[T('Cancel·la'), false], [T('Connecta'), true]], { ample: true, senseFocus: true })) return;
  const u = XSinc.adreca(url.value), a = adm.valors();
  if (!u) { avis(T('Posa l\'adreça del servidor.')); return; }
  if (!a) return;
  const pr = progres(T('Connectant amb el servidor'));
  try {
    const r = await XSinc.info(u);
    if (!r || r.app !== 'xoriguer-club-servidor') throw new Error('no-es-servidor');
    if (r.iniciat) { const e = new Error('ja-iniciat'); e.codi = 'ja-iniciat'; throw e; }
    pr.diu(T('Pujant les dades del club (xifrades)...'));
    await iniciaAmb(u, undefined, a);
    pr.tanca(); avis(T('Club a punt.')); pintaAjustos();
  } catch (e) {
    pr.tanca();
    await dialeg(T('No s\'ha pogut connectar'), el('p', { class: 'ajuda' }, e.message === 'no-es-servidor' ? T('En aquesta adreça no hi ha el servidor de Xoriguer Club.') : textError(e)));
  }
}
// ---- entrar i sortir
async function entraClub(pre) {
  const url = entrada((pre && pre.url) || '', { placeholder: 'https://xoriguer-club-servidor.…workers.dev', autocapitalize: 'none', spellcheck: 'false' });
  const login = entrada((pre && pre.u) || '', { autocapitalize: 'none', autocomplete: 'username', maxlength: 40 });
  const pw = entrada('', { type: 'password', autocomplete: 'current-password' });
  const hiHaDades = D.socis.length || D.sortides.length;
  const cos = el('div', {}, el('p', { class: 'ajuda' }, T('L\'adreça i l\'usuari te\'ls dona l\'administrador del club; la contrasenya, també (a part).')),
    camp(T('Adreça del club'), url), el('div', { class: 'camps dos' }, camp(T('Usuari'), login), camp(T('Contrasenya'), pw)),
    hiHaDades ? el('p', { class: 'avis-quadre' }, ic('info'), el('span', {}, T('Les dades que hi ha ara en aquest aparell es canviaran per les del club. Si les vols guardar, desa abans una còpia.'))) : null);
  if (!await dialeg(T('Entra al club'), cos, [[T('Cancel·la'), false], [T('Entra'), true]])) return;
  const u = XSinc.adreca(url.value);
  if (!u || !login.value.trim() || !pw.value) { avis(T('Omple l\'adreça, l\'usuari i la contrasenya.')); return; }
  const pr = progres(T('Entrant al club'));
  // la invitació pot portar el pont del club: així s'hi pot entrar encara que el servidor estigui bloquejat
  const pont = pre && pre.url && XSinc.adreca(pre.url) === u ? XSinc.netPont(pre.p) : '';
  if (pont) XSinc.posaPont(u, pont);
  try {
    const nou = await XSinc.entra(u, login.value, pw.value);
    if (pont) nou.pont = pont;
    pr.diu(T('Baixant les dades del club...'));
    aturaClub();
    D = buit(); S = nou;
    await desaS();
    engegaClub();
    await sincronitzaJa();
    pr.tanca();
    avis(T('Benvingut/da al club, {n}.', { n: S.nom || S.login }));
    mostra('inici'); pintaMenuClub();
  } catch (e) { pr.tanca(); await dialeg(T('No s\'ha pogut entrar'), el('p', { class: 'ajuda' }, textError(e))); }
}
async function tornaAEntrar() {
  const pw = entrada('', { type: 'password', autocomplete: 'current-password' });
  if (!await dialeg(T('Torna a entrar'), el('div', {}, el('p', { class: 'ajuda' }, T('Usuari: {u}', { u: S.login })), camp(T('Contrasenya'), pw)), [[T('Cancel·la'), false], [T('Entra'), true]])) return;
  try {
    const nou = await XSinc.entra(S.url, S.login, pw.value);
    Object.assign(S, { sessio: nou.sessio, uk: nou.uk, id: nou.id, rol: nou.rol });
    await desaS(); SINC.error = null; await sincronitza(); avis(T('Sessió oberta.')); pintaAjustos();
  } catch (e) { avis(textError(e)); }
}
async function canviaContrasenyaClub() {
  const vella = entrada('', { type: 'password', autocomplete: 'current-password' });
  const pw = entrada('', { type: 'password', autocomplete: 'new-password' }), pw2 = entrada('', { type: 'password', autocomplete: 'new-password' });
  if (!await dialeg(T('Canvia la contrasenya del club'), el('div', {}, camp(T('Contrasenya d\'ara'), vella), el('div', { class: 'camps dos' }, camp(T('Contrasenya nova'), pw, T('Mínim 8 caràcters.')), camp(T('Repeteix-la'), pw2))), [[T('Cancel·la'), false], [T('Canvia-la'), true]])) return;
  if (!vella.value) { avis(T('Escriu la contrasenya d\'ara.')); return; }
  if (pw.value.length < 8) { avis(T('La contrasenya ha de tenir almenys 8 caràcters.')); return; }
  if (pw.value !== pw2.value) { avis(T('Les dues contrasenyes no coincideixen.')); return; }
  try { await XSinc.canviaContrasenya(S, pw.value, vella.value); await desaS(); avis(T('Contrasenya canviada.')); } catch (e) { avis(textError(e)); }
}
async function surtDelClub(sensePreguntar) {
  if (!sensePreguntar && !await confirma(T('Surt del club'), T('Les dades del club s\'esborraran d\'aquest aparell; al servidor del club hi continuen. Per tornar-hi, entra amb el teu usuari.'), T('Surt'), true)) return;
  aturaClub();
  S = null; await XCaixa.desa('sessio', null);
  D = buit(); await XCaixa.desa('', D);
  aplicaPermisos(); refresca(); avis(T('Has sortit del club.'));
}
// ---- usuaris (administradors)
async function gestionaUsuaris() {
  const cos = el('div');
  const pinta = async () => {
    fills(cos, el('p', { class: 'ajuda' }, T('Carregant...')));
    let ll;
    try { ll = await XSinc.usuaris(S); } catch (e) { fills(cos, el('p', { class: 'ajuda' }, textError(e))); return; }
    fills(cos, el('p', { class: 'ajuda' }, T('Administrador: usuaris i tot el club. Junta: tot el club (socis, quotes, comptes). Cap de grup: sortides, rutes, avisos, passar llista i accidents.')),
      el('div', { class: 'llista', style: 'box-shadow:none;background:var(--camp)' }, ll.map(u => el('div', { class: 'item clic', style: 'padding:8px 12px', onclick: async () => { if (await editaUsuari(u)) pinta(); } },
        el('div', { class: 'avatar' }, inicials(u.nom || u.login)), el('div', { class: 'cos' }, el('b', {}, u.nom || u.login), el('small', {}, u.login + ' · ' + nomRol(u.rol) + (u.actiu ? '' : ' · ' + T('desactivat')))),
        u.darrer ? el('small', { class: 'gris' }, new Date(u.darrer).toLocaleDateString(L)) : null))),
      el('div', { class: 'botons' }, boto(T('Nou usuari'), 'afegeix', async () => { if (await editaUsuari(null)) pinta(); })));
  };
  pinta();
  await dialeg(T('Usuaris del club'), cos, [[T('Tanca'), false]], { ample: true, senseFocus: true });
}
async function editaUsuari(u) {
  const nou = !u;
  u = u || { login: '', nom: '', rol: 'capita', actiu: true };
  const nom = entrada(u.nom, { maxlength: 60 }), login = entrada(u.login, { maxlength: 40, autocapitalize: 'none' });
  const rol = selector([['capita', T('Cap de grup')], ['junta', T('Junta')], ['admin', T('Administrador')]], u.rol);
  const pw = entrada('', { type: 'password', autocomplete: 'new-password', placeholder: nou ? '' : T('Deixa-ho en blanc per no canviar-la') });
  const actiu = el('input', { type: 'checkbox', checked: u.actiu !== false });
  const r = await dialeg(nou ? T('Nou usuari') : u.nom || u.login, el('div', {}, el('div', { class: 'camps dos' }, camp(T('Nom'), nom), camp(T('Usuari'), login)), camp(T('Rol'), rol),
    camp(nou ? T('Contrasenya') : T('Contrasenya nova'), pw, T('Mínim 8 caràcters. Dona-la a la persona a part (no pel mateix missatge que l\'enllaç).')),
    nou ? null : el('label', { class: 'check' }, actiu, el('span', {}, T('Actiu'), el('small', {}, T('Un usuari desactivat no pot entrar i, en el proper intent, s\'esborren les dades del club del seu aparell.'))))),
  [...(nou || u.id === S.id ? [] : [[T('Esborra'), 'esborra', 'perill']]), [T('Cancel·la'), false], [T('Desa'), true]]);
  if (r === 'esborra') {
    if (!await confirma(T('Esborra l\'usuari'), T('{n} ja no podrà entrar al club.', { n: u.nom || u.login }), T('Esborra'), true)) return false;
    try { await XSinc.esborraUsuari(S, u.id); proposaRenovar(u); return true; } catch (e) { avis(textError(e)); return false; }
  }
  if (!r) return false;
  const l = login.value.trim().toLowerCase();
  if (!/^[a-z0-9._-]{2,40}$/.test(l)) { avis(T('L\'usuari només pot tenir lletres sense accents, números, punts i guions.')); return false; }
  if ((nou || pw.value) && pw.value.length < 8) { avis(T('La contrasenya ha de tenir almenys 8 caràcters.')); return false; }
  const pr = progres(T('Desant l\'usuari'));
  try {
    await XSinc.desaUsuari(S, { id: u.id, login: l, nom: nom.value.trim(), rol: rol.value, actiu: actiu.checked, contrasenya: pw.value || undefined });
    pr.tanca();
    // desactivat, o surt de la junta: sabia les claus (1.3.0)
    if (!nou && u.actiu !== false && (!actiu.checked || (u.rol !== 'capita' && rol.value === 'capita'))) proposaRenovar(u);
    if (nou) {
      const enll = XSinc.enllacInvitacio(WEB, S.url, l, D.club.pont);
      const txt = T('Et convido a {c} a Xoriguer Club. Obre aquest enllaç i entra amb el teu usuari ({u}); la contrasenya te la dono a part.', { c: D.club.nom || T('el club'), u: l }) + '\n' + enll;
      await dialeg(T('Usuari creat'), el('div', {}, el('p', { class: 'ajuda' }, T('Envia-li aquest enllaç (la contrasenya, a part):')), el('p', { class: 'trenca' }, el('b', {}, enll)),
        el('div', { class: 'botons' }, boto(T('Comparteix'), 'comparteix', () => comparteixText('Xoriguer Club', txt), 'sec'), boto(T('Copia'), 'copia', () => copia(txt), 'pla'))), [[T('Fet'), true]]);
    }
    return true;
  } catch (e) { pr.tanca(); avis(textError(e)); return false; }
}
// ---- còpies del servidor (administradors): una al dia, les 10 darreres
async function copiesServidor() {
  const cos = el('div');
  const pinta = async () => {
    let ll;
    try { ll = await XSinc.copies(S); } catch (e) { fills(cos, el('p', { class: 'ajuda' }, textError(e))); return; }
    fills(cos, el('p', { class: 'ajuda' }, T('El servidor fa una còpia cada dia (xifrada, com les dades) i en guarda les 10 darreres. Si algú esborra el que no tocava, torna a una còpia: tots els aparells tornaran a les dades d\'aquell dia.')),
      el('div', { class: 'llista', style: 'box-shadow:none;background:var(--camp)' }, ll.map(c => el('div', { class: 'item', style: 'padding:8px 12px' },
        el('div', { class: 'cos' }, el('b', {}, new Date(c.id).toLocaleString(L)), el('small', {}, nf((c.mida || 0) / 1024) + ' kB')),
        boto(T('Torna-hi'), 'desfes', async () => {
          if (!await confirma(T('Torna a aquesta còpia'), T('Les dades del club tornaran a ser les del {d}. El que s\'ha fet després es perdrà (abans es fa una còpia d\'ara). Els usuaris i els enllaços dels socis no canvien: els que s\'han esborrat o retirat després no tornen.', { d: new Date(c.id).toLocaleString(L) }), T('Torna-hi'), true)) return;
          const pr = progres(T('Tornant a la còpia'));
          try { await XSinc.restauraCopia(S, { id: c.id }); S.des = 0; S.h = {}; S.inicial = true; await desaS(); await sincronitzaJa(); pr.tanca(); avis(T('Fet.')); refresca(); } catch (e) { pr.tanca(); avis(textError(e)); }
        }, 'sec petit')))),
      el('div', { class: 'botons' }, boto(T('Fes una còpia ara'), 'baixa', async () => { try { await XSinc.fesCopia(S); pinta(); } catch (e) { avis(textError(e)); } }, 'sec')));
  };
  fills(cos, el('p', { class: 'ajuda' }, T('Carregant...')));
  pinta();
  await dialeg(T('Còpies del servidor'), cos, [[T('Tanca'), false]], { senseFocus: true });
}
// ---- enllaços dels socis
const numWa = t => { let n = String(t || '').replace(/[^\d+]/g, ''); if (n.startsWith('+')) return n.slice(1); if (n.startsWith('00')) return n.slice(2); return n.length === 9 ? '34' + n : n; };
function textEnllac(s, url) {
  return T('Hola, {n}! Aquest és el teu enllaç de {c} a Xoriguer Club: hi veuràs les sortides i t\'hi podràs apuntar, votar les enquestes, signar les normes i portar el carnet de soci. És personal: no el passis.', { n: s.nom.split(' ')[0], c: D.club.nom || T('el club') }) + '\n' + url;
}
async function enllacosSocis(nomesUn) {
  if (!S) { avis(T('Primer connecta el club a un servidor (Ajustos → Club sincronitzat).')); return; }
  if (!esJunta()) { avis(T('Només ho pot fer la junta.')); return; }
  S.enllacos = S.enllacos || {};
  const cos = el('div');
  let acc = [];
  const crea = async s => {
    const pr = progres(T('Creant l\'enllaç'));
    try {
      for (const a of acc.filter(x => x.soci === s.id)) await XSinc.esborraAcces(S, a.id);
      const a = await XSinc.creaAcces(S, s.id);
      S.enllacos[s.id] = XSinc.enllacSoci(WEB, S.url, a, D.club.pont); await desaS();
      pr.tanca(); await carrega(); comparteixEnllac(s);
    } catch (e) { pr.tanca(); avis(textError(e)); }
  };
  const retira = async s => {
    if (!await confirma(T('Retira l\'enllaç'), T('{n} ja no podrà entrar amb el seu enllaç.', { n: s.nom }), T('Retira'), true)) return;
    try { for (const a of acc.filter(x => x.soci === s.id)) await XSinc.esborraAcces(S, a.id); delete S.enllacos[s.id]; await desaS(); await carrega(); } catch (e) { avis(textError(e)); }
  };
  const comparteixEnllac = s => {
    const url = S.enllacos[s.id];
    if (!url) { avis(T('Aquest aparell no té l\'enllaç: crea\'n un de nou (l\'anterior deixarà de funcionar).')); return; }
    const txt = textEnllac(s, url);
    const qr = el('div', { class: 'qr-caixa' }, qrCanvas(url, 'L', 5));
    dialeg(s.nom, el('div', {}, el('p', { class: 'ajuda' }, T('Envia-li l\'enllaç o que escanegi el QR amb el mòbil.')), qr,
      el('div', { class: 'botons' }, s.telefon ? el('a', { class: 'b verd', href: 'https://wa.me/' + numWa(s.telefon) + '?text=' + encodeURIComponent(txt), target: '_blank', rel: 'noopener' }, ic('comparteix'), el('span', {}, 'WhatsApp')) : null,
        boto(T('Comparteix'), 'comparteix', () => comparteixText('Xoriguer Club', txt), 'sec'), boto(T('Copia'), 'copia', () => copia(txt), 'pla'))), [[T('Tanca'), false]], { senseFocus: true });
  };
  const carrega = async () => {
    try { acc = await XSinc.accessos(S); } catch (e) { fills(cos, el('p', { class: 'ajuda' }, textError(e))); return; }
    const ll = (nomesUn ? [nomesUn] : D.socis.filter(s => s.actiu !== false)).sort((a, b) => a.nom.localeCompare(b.nom, L));
    fills(cos, el('p', { class: 'ajuda' }, T('Cada soci té el seu enllaç: hi veu les sortides i s\'hi apunta, vota les enquestes, signa les normes i porta el carnet. No necessita usuari ni contrasenya. Si el perd o deixa el club, retira-li.')),
      el('div', { class: 'llista', style: 'box-shadow:none;background:var(--camp);max-height:56vh;overflow:auto' }, ll.map(s => {
        const a = acc.filter(x => x.soci === s.id).sort((x, y) => y.creat - x.creat)[0];
        return el('div', { class: 'item', style: 'padding:8px 12px;flex-wrap:wrap' }, avatar(s), el('div', { class: 'cos' }, el('b', {}, s.nom),
          el('small', {}, a ? (a.darrer ? T('Darrera visita: {d}', { d: new Date(a.darrer).toLocaleDateString(L) }) : T('Encara no l\'ha obert')) : T('Sense enllaç'))),
          a && S.enllacos[s.id] ? boto(T('Envia'), 'comparteix', () => comparteixEnllac(s), 'sec petit') : boto(a ? T('Enllaç nou') : T('Crea l\'enllaç'), 'afegeix', () => crea(s), 'sec petit'),
          a ? el('button', { class: 'boto-ic', type: 'button', 'aria-label': T('Retira l\'enllaç'), onclick: () => retira(s) }, ic('tanca')) : null);
      })));
  };
  fills(cos, el('p', { class: 'ajuda' }, T('Carregant...')));
  carrega();
  await dialeg(nomesUn ? T('Enllaç de {n}', { n: nomesUn.nom }) : T('Enllaços dels socis'), cos, [[T('Tanca'), false]], { ample: true, senseFocus: true });
}
function targetaClubSinc() {
  if (!S) return el('div', { class: 'targeta destaca' }, el('h3', {}, ic('club'), T('Club sincronitzat')),
    el('p', { class: 'ajuda' }, T('Ara les dades són només en aquest aparell. Connecta el club a un servidor perquè la junta i els caps de grup treballin des de diversos mòbils i ordinadors, i perquè cada soci tingui el seu enllaç per apuntar-se a les sortides.')),
    el('p', { class: 'ajuda petit' }, T('El servidor és del club (Cloudflare, gratuït) i tot hi va xifrat: ni Cloudflare ni Xoriguer no poden llegir res.')),
    el('div', { class: 'botons' }, boto(T('Crea el servidor del club'), 'club', creaServidor), boto(T('Entra al club'), 'persona', () => entraClub(), 'sec')));
  return el('div', { class: 'targeta destaca' }, el('h3', {}, ic('club'), T('Club sincronitzat')),
    el('p', { class: 'ajuda' }, T('Connectat com a {n} ({r}).', { n: S.nom || S.login, r: nomRol(S.rol) })),
    el('p', { class: 'ajuda petit trenca' }, S.url),
    el('p', { class: 'sinc-estat ajuda petit' }, textSinc()),
    esAdmin() && SINC.versio && SINC.versio < VERSIO_SERVIDOR ? el('div', { class: 'avis-quadre' }, ic('info'),
      el('span', {}, SINC.versio < 2 ? T('Hi ha una versió nova del servidor del club: avisos al mòbil i recordatoris automàtics. Mentre no l\'actualitzis, tot continua funcionant sense avisos.')
        : T('Hi ha una versió nova del servidor del club, més segura. Actualitza\'l com més aviat millor.')),
      boto(T('Actualitza el servidor'), 'puja', actualitzaServidor, 'petit')) : null,
    avisosClaus(),
    el('div', { class: 'botons' }, boto(T('Sincronitza ara'), 'actualitza', async () => { await sincronitza(); avis(SINC.error ? textError(SINC.error) : T('Sincronitzat.')); }, 'sec'),
      ['sessio-caducada', 'sense-sessio'].includes(SINC.error) ? boto(T('Torna a entrar'), 'persona', tornaAEntrar) : null,
      esJunta() ? boto(T('Enllaços dels socis'), 'comparteix', () => enllacosSocis(), 'sec') : null,
      esAdmin() ? boto(T('Usuaris'), 'socis', gestionaUsuaris, 'sec') : null,
      esAdmin() ? boto(T('Còpies del servidor'), 'baixa', copiesServidor, 'pla') : null,
      esAdmin() ? boto(T('Renova les claus del club'), 'cadenat', () => renovaClausClub(false), 'pla') : null,
      esAdmin() ? boto(D.club.pont ? T('Pont contra bloquejos') + ' ✓' : T('Pont contra bloquejos'), 'escut', editaPont, 'pla') : null,
      boto(T('Canvia la contrasenya'), 'cadenat', canviaContrasenyaClub, 'pla'),
      boto(T('Surt del club'), 'tanca', () => surtDelClub(), 'pla')));
}

// ================================================================== 1.2.0: AVISOS AL MÒBIL I PONT CONTRA BLOQUEJOS
// ------------------------------------------------------------------ versió del servidor del club
// Servidor versió 2: avisos, preferències i recordatoris. Amb un servidor de la versió 1 tot continua funcionant, sense avisos;
// l'administrador veu a Ajustos que el pot actualitzar (amb un token de Cloudflare o a mà).
// Versió 3: seguretat (enllaços dels socis només per a la junta, límits, signatures recollides en persona a fp:...).
// Versió 4: els socis donen els consentiments de protecció de dades des del seu enllaç (cs:). Sense canvis a la base de dades.
// Versió 5 (1.3.0): canvi de claus quan algú surt de la junta i propostes de dades dels socis (pd:). Taules noves amb MIGRA.
const VERSIO_SERVIDOR = 6;
const v2 = () => !!S && (SINC.versio || 0) >= 2;
async function miraServidor() {
  if (!S) return;
  try { SINC.versio = (await XSinc.info(S.url)).versio || 1; } catch (e) { /* sense connexió: ja ho mirarà */ }
  if (vista === 'ajustos' && !ocupat()) pintaAjustos();
}
async function actualitzaServidor() {
  const tokenI = entrada('', { type: 'password', placeholder: T('Enganxa aquí el token'), spellcheck: 'false' });
  const pot = !!transportCF('x');
  const cos = el('div', { class: 'guia-club' },
    el('p', { class: 'ajuda' }, (SINC.versio || 1) < 2 ? T('La versió nova del servidor porta els avisos al mòbil (sortides noves, canvis, anul·lacions, avisos i enquestes) i els recordatoris automàtics. Les dades no es toquen.')
      : (SINC.versio || 1) < 3 ? T('La versió nova del servidor és més segura (permisos, límits i còpies de seguretat). Les dades no es toquen.')
        : (SINC.versio || 1) < 4 ? T('La versió nova del servidor deixa que els socis donin els consentiments de protecció de dades des del seu enllaç. Les dades no es toquen.')
          : T('La versió nova del servidor permet renovar les claus del club quan algú surt de la junta, i que els socis proposin canvis a les seves dades. Les dades no es toquen.')),
    pot ? el('div', {}, el('p', { class: 'ajuda' }, T('Amb un token de Cloudflare (el mateix tipus que per crear-lo) s\'actualitza sol:')), camp(T('Token de Cloudflare'), tokenI, T('Només es fa servir ara; no es guarda.'))) : null,
    el('p', { class: 'ajuda petit' }, pot ? T('O bé, a mà:') : T('A mà, des del tauler de Cloudflare:')),
    passos([
      T('Entra al compte de Cloudflare del club ({l}).', { l: enllacExt('https://dash.cloudflare.com', 'dash.cloudflare.com') }),
      T('<b>Compute → Workers & Pages → xoriguer-club-servidor → Edit code</b>.'),
      T('Esborra el que hi ha, enganxa el codi nou i toca <b>Deploy</b>.'),
      T('A <b>Settings → Trigger Events → Cron Triggers</b>, posa <b>7,37 * * * *</b> (cada mitja hora: recordatoris i còpia de seguretat).'),
    ]),
    el('div', { class: 'botons' }, boto(T('Copia el codi del servidor'), 'copia', async () => { try { await navigator.clipboard.writeText(await codiServidor()); avis(T('Codi copiat.')); } catch (e) { avis(T('No s\'ha pogut copiar.')); } }, 'sec petit'),
      boto(T('Baixa el codi'), 'baixa', async () => baixa(await codiServidor(), 'worker.js', 'text/javascript'), 'pla petit')));
  const r = await dialeg(T('Actualitza el servidor del club'), cos, [[T('Tanca'), false], ...(pot ? [[T('Actualitza\'l'), true]] : [])], { ample: true, senseFocus: true });
  if (r) {
    const token = tokenI.value.trim();
    if (!token) { avis(T('Enganxa el token de Cloudflare.')); return; }
    const pr = progres(T('Actualitzant el servidor'));
    try { await XSinc.installa(transportCF(token), await codiServidor(), p => pr.diu(T(p === 'espera' ? 'Esperant que respongui (pot trigar un parell de minuts el primer cop)...' : 'Instal·lant el servidor...'))); pr.tanca(); }
    catch (e) { pr.tanca(); await dialeg(T('No s\'ha pogut actualitzar'), el('p', { class: 'ajuda' }, textError(e) + (e.message && !ERRORS[e.codi] ? ' (' + e.message + ')' : ''))); return; }
  }
  await miraServidor();
  if ((SINC.versio || 0) >= VERSIO_SERVIDOR) avis(T('Servidor actualitzat.'));
}

// ------------------------------------------------------------------ el pont del club (bloquejos de Cloudflare)
// Cada club el fa amb el seu compte de Google a Apps Script, o amb pont.php a la seva web (js/pont.js). L'adreça es desa a la
// fitxa del club (D.club.pont, registre «club»): arriba a tots els aparells del club i als socis (dins de «pb» i als enllaços nous).
const GUIA_PONT = () => WEB + 'manual/Guia-Pont' + (L === 'ca' ? '' : '-' + L) + '.pdf';
function pontsAlDia() {
  try {
    if (S) XSinc.posaPont(S.url, pontAcceptat(S, D.club.pont !== undefined ? D.club.pont : S.pont, desaS));
    if (F) XSinc.posaPont(F.url, pontAcceptat(F, F.pb && F.pb.club && F.pb.club.pont !== undefined ? F.pb.club.pont : F.pont, desaF));
    // l'avís de l'APK en segon pla (AvisosJob) també ha de saber el pont de cada servidor
    if (AC() && AC().posaPont) {
      const l = busties();
      let canvi = false;
      for (const b of l) {
        const p = XSinc.pontDe(b.url);
        if ((b.pont || '') !== p) { b.pont = p; canvi = true; AC().posaPont({ url: b.url, pont: p }).catch(() => {}); }
      }
      if (canvi) desaBusties(l);
    }
  } catch (e) { /* res */ }
}
const ERR_PONT = {
  'pont-xarxa': 'No s\'ha pogut obrir el pont. Mira que l\'adreça sigui la de l\'aplicació web (acaba en /exec) i que l\'accés sigui per a «Qualsevol», o la del fitxer pont.php a la web del club.',
  'pont-altre': 'Aquesta adreça no és el pont d\'aquest club. Copia el codi un altre cop (porta l\'adreça del servidor del club) i torna-ho a provar.',
  'pont-servidor': 'El pont funciona, però no arriba al servidor del club. Torna-ho a provar d\'aquí a una estona.',
  'pont-cloudflare': 'Aquest allotjament té Cloudflare al davant: el pont quedaria bloquejat igual que el servidor. Feu-lo a Google Apps Script.',
};
// El pont que arriba sincronitzat (registre «club» o «pb») no es fa servir sense preguntar si canvia: les peticions hi passen
// (xifrades, però amb la sessió) i només l'ha de canviar l'administrador. El primer cop i treure'l no es pregunten.
let pontPreguntant = false;
function pontAcceptat(X, p, desar) {
  p = p || '';
  if (X.pontOk === undefined || p === '' || p === X.pontOk) { if (X.pontOk !== p) { X.pontOk = p; delete X.pontNo; desar(); } return p; }
  if (X.pontNo !== p && !pontPreguntant) {
    pontPreguntant = true;
    let host = p; try { host = new URL(p).host; } catch (e) { /* tal qual */ }
    setTimeout(async () => {
      const ok = await confirma(T('El pont del club ha canviat'), T('L\'adreça del pont del club ara és {h}. Només la pot canviar l\'administrador del club: fes-la servir només si saps que l\'ha canviada ell.', { h: host }), T('Fes-la servir'), false);
      if (ok) { X.pontOk = p; delete X.pontNo; } else X.pontNo = p;
      await desar(); pontPreguntant = false; pontsAlDia();
    }, 300);
  }
  return X.pontOk;
}
async function editaPont() {
  const ara = D.club.pont || '';
  const url = entrada(ara, { placeholder: 'https://script.google.com/macros/s/…/exec', autocapitalize: 'none', spellcheck: 'false' });
  const cos = el('div', { class: 'guia-club' },
    el('p', { class: 'ajuda' }, T('Els caps de setmana de futbol es bloquegen adreces de Cloudflare i pot ser que el servidor del club no respongui, just quan el club surt. Amb un pont al compte de Google del club (Google Apps Script, gratuït i fora de Cloudflare), l\'app hi arriba igualment.')),
    el('p', { class: 'ajuda petit' }, ic('cadenat'), ' ', T('El pont és del club i només porta al vostre servidor. Les dades hi passen xifrades i no s\'hi guarden: no passen per cap compte de Xoriguer.')),
    ara ? el('p', { class: 'avis-quadre' }, ic('fet'), el('span', {}, XSinc.estatPont(S.url) ? T('Pont actiu. Ara mateix l\'app hi passa, perquè el servidor del club no respon.') : T('Pont actiu. L\'app només hi passa si el servidor del club no respon.'))) : null,
    passos([
      T('Entra a {l} amb el compte de Google del club i toca <b>Nou projecte</b> (<i>New project</i>).', { l: enllacExt('https://script.google.com', 'script.google.com') }),
      T('Esborra el que hi ha a <b>Code.gs</b>, enganxa el codi del pont i desa\'l.'),
      T('<b>Implementa → Implementació nova</b> (<i>Deploy → New deployment</i>), tipus <b>Aplicació web</b> (<i>Web app</i>). «Executa com a»: <b>Jo</b> (<i>Me</i>); «Qui hi té accés»: <b>Qualsevol</b> (<i>Anyone</i>). Toca <b>Implementa</b>.'),
      T('Autoritza l\'accés. Google avisa que l\'aplicació no està verificada perquè és vostra: <b>Opcions avançades</b> → <b>Ves a… (no segur)</b> → <b>Permet</b>.'),
      T('Copia l\'<b>URL de l\'aplicació web</b> (acaba en <b>/exec</b>) i enganxa-la aquí.'),
    ]),
    el('div', { class: 'botons' }, boto(T('Copia el codi del pont'), 'copia', async () => {
      try { await navigator.clipboard.writeText(XPont.codi(S.url)); avis(T('Codi copiat.')); } catch (e) { avis(T('No s\'ha pogut copiar.')); }
    }, 'sec petit'), el('a', { class: 'b pla petit', href: GUIA_PONT(), target: '_blank', rel: 'noopener' }, ic('baixa'), el('span', {}, T('Guia del pont') + ' (PDF)'))),
    el('p', { class: 'ajuda petit' }, T('Si el club té la web en un allotjament amb PHP que no sigui a Cloudflare, també hi podeu posar el pont: baixeu el fitxer, pugeu-lo a la web i enganxeu aquí la seva adreça (p. ex. https://elvostreclub.cat/pont.php).')),
    el('div', { class: 'botons' }, boto(T('Baixa pont.php'), 'baixa', () => baixa(XPont.codiPhp(S.url), 'pont.php', 'text/plain'), 'sec petit')),
    camp(T('Adreça del pont'), url, T('Tots els aparells del club el tindran en la propera sincronització, i els enllaços nous dels socis ja el portaran.')));
  const r = await dialeg(T('Pont contra bloquejos'), cos, [[T('Tanca'), false], ...(ara ? [[T('Treu el pont'), 'treu', 'sec']] : []), [T('Desa'), 'desa']], { ample: true, senseFocus: true });
  if (r === 'treu') {
    if (!await confirma(T('Treu el pont'), T('Si el servidor del club queda bloquejat, l\'app no hi podrà arribar fins que s\'acabi el bloqueig.'), T('Treu-lo'), true)) return;
    D.club.pont = ''; if (S) { S.pontOk = ''; desaS(); } desa(); pontsAlDia(); avis(T('Pont tret.')); pintaAjustos(); return;
  }
  if (r !== 'desa') return;
  const p = XSinc.netPont(url.value);
  if (!p) { avis(T('Enganxa l\'adreça del pont (comença per https://).')); return; }
  const pr = progres(T('Comprovant el pont...'));
  try { await XSinc.provaPont(S.url, p); pr.tanca(); }
  catch (e) { pr.tanca(); await dialeg(T('El pont no funciona'), el('p', { class: 'ajuda' }, T(ERR_PONT[e.codi] || ERR_PONT['pont-xarxa']))); return; }
  D.club.pont = p; if (S) { S.pontOk = p; delete S.pontNo; desaS(); } desa(); pontsAlDia();
  avis(T('Pont desat. Funciona i porta al servidor del club.'));
  pintaAjustos();
}

// ------------------------------------------------------------------ avisos al mòbil
// Web: Web Push (sw.js els mostra). App d'Android i de Windows: «bústia» al servidor del club amb un testimoni secret; a
// l'Android la mira l'app sola cada 15 minuts (AvisosClub/AvisosJob, encara que estigui tancada); a Windows, mentre és oberta.
// L'app només demana permís quan es toca «Activa els avisos», mai sola.
const esNatiu = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const potAvisos = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && location.protocol === 'https:' && !window.XEscriptori && !esNatiu();
const AC = () => (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AvisosClub) || null;
const potBustia = () => !potAvisos() && (!!AC() || !!window.XEscriptori);
const potAvisosAra = () => potAvisos() || potBustia();
const CLAU_BUS = 'xoriguer-club-busties', CLAU_ACT = 'xoriguer-club-avisos';
const busties = () => { try { return JSON.parse(localStorage.getItem(CLAU_BUS)) || []; } catch (e) { return []; } };
const desaBusties = l => { try { localStorage.setItem(CLAU_BUS, JSON.stringify(l)); } catch (e) { /* res */ } };
// on s'han activat en aquest aparell: {'club|<url>': true, 'soci|<url>': true}
const activats = () => { try { return JSON.parse(localStorage.getItem(CLAU_ACT)) || {}; } catch (e) { return {}; } };
const actiuA = (qui, url) => !!activats()[qui + '|' + url];
const marcaActiu = (qui, url, si) => { const a = activats(); if (si) a[qui + '|' + url] = true; else delete a[qui + '|' + url]; try { localStorage.setItem(CLAU_ACT, JSON.stringify(a)); } catch (e) { /* res */ } };
const b64aBytes = t => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((t.length + 3) % 4)); return Uint8Array.from(s, c => c.charCodeAt(0)); };
async function subscripcioPush(url) {
  if (await Notification.requestPermission() !== 'granted') throw new Error('permis');
  const reg = await navigator.serviceWorker.ready;
  const clau = await XSinc.clauPush(url);
  const vella = await reg.pushManager.getSubscription();
  if (vella) {
    const k = vella.options && vella.options.applicationServerKey ? new Uint8Array(vella.options.applicationServerKey) : null;
    const nova = b64aBytes(clau);
    if (k && k.length === nova.length && k.every((x, i) => x === nova[i])) return vella;
    await vella.unsubscribe();
  }
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64aBytes(clau) });
}
async function subscripcioBustia(url) {
  if (AC()) { if ((await AC().permis()).permis !== 'granted') throw new Error('permis'); }
  else if ('Notification' in window && Notification.permission !== 'granted' && await Notification.requestPermission() !== 'granted') throw new Error('permis');
  const l = busties();
  let b = l.find(x => x.url === url);
  if (!b) { b = { url, endpoint: XSinc.testimoniBustia() }; l.push(b); }
  b.pont = XSinc.pontDe(url); desaBusties(l);
  return { endpoint: b.endpoint };
}
const subscripcio = url => (potAvisos() ? subscripcioPush(url) : subscripcioBustia(url));
const textErrorAvisos = e => (e && e.message === 'permis' ? T('Aquest aparell no deixa mostrar avisos: dona permís a l\'app (o al lloc web) a la configuració.') : textError(e));
const TXT_RESPOSTA = () => [T('Sortida'), T('Un soci ha respost a una sortida.')];
async function miraBustia() {
  for (const b of busties()) {
    try {
      for (const m of await XSinc.bustia(b.url, b.endpoint)) {
        const [t, x] = m.t === 'resposta' ? TXT_RESPOSTA() : [m.titol || 'Xoriguer Club', m.text || ''];
        try { const n = new Notification(t, { body: x, icon: 'icons/icon-192.png', tag: 'xc-' + (m.p || m.tipus || m.t || 'avis') }); n.onclick = () => window.focus(); } catch (e) { /* res */ }
      }
    } catch (e) { if (e.codi === 'sense-subscripcio') desaBusties(busties().filter(y => y.endpoint !== b.endpoint)); }
  }
}
let bustiaInter = null;
function engegaBustia() {
  if (!busties().length) return;
  if (AC()) { AC().ara().catch(() => {}); return; }      // l'Android ho fa sol, també amb l'app tancada
  if (!window.XEscriptori || bustiaInter) return;
  miraBustia();
  bustiaInter = setInterval(miraBustia, 3 * 60000);
}
// els tipus d'avís que cadascú pot triar
const TIPUS_AVIS = () => [
  ['sortida', T('Sortides noves')], ['canvi', T('Canvis d\'hora, lloc o recorregut')], ['anullada', T('Sortides anul·lades')],
  ['avis', T('Avisos del taulell')], ['enquesta', T('Enquestes')], ['recordatori', T('Recordatori la vespra de cada sortida')],
  ['llicencia', T('Llicència a punt de caducar')]];
// activa els avisos en aquest aparell: com a usuari del club (qui = 'club') o com a soci (qui = 'soci')
async function activaAvisos(qui) {
  const url = qui === 'soci' ? F.url : S.url;
  const pr = progres(T('Activant els avisos'));
  try {
    const sub = await subscripcio(url);
    if (qui === 'soci') await XSinc.subscriuSoci(F, sub); else await XSinc.subscriuUsuari(S, sub);
    // l'app d'Android o de Windows: ara que el servidor ja té la bústia, s'hi pot anar a mirar
    if (!potAvisos()) { if (AC()) await AC().activa({ url, endpoint: sub.endpoint, pont: XSinc.pontDe(url) }); engegaBustia(); }
    marcaActiu(qui, url, true);
    pr.tanca(); avis(T('Avisos activats en aquest aparell.'));
  } catch (e) { pr.tanca(); avis(textErrorAvisos(e)); }
}
async function desactivaAvisos(qui) {
  const url = qui === 'soci' ? F.url : S.url;
  try {
    const b = busties().find(x => x.url === url);
    let endpoint = b && b.endpoint;
    if (!endpoint && potAvisos()) { const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); endpoint = s && s.endpoint; }
    if (endpoint) await XSinc.treuSubscripcio(url, endpoint);
    if (b) { desaBusties(busties().filter(x => x.endpoint !== b.endpoint)); if (AC()) AC().treu({ endpoint: b.endpoint }).catch(() => {}); }
  } catch (e) { /* el servidor ja la treurà quan falli */ }
  marcaActiu(qui, url, false);
  avis(T('Avisos desactivats en aquest aparell.'));
}
// quins avisos vol rebre (es desa al servidor: val per a tots els aparells d'aquesta persona)
async function triaAvisos(qui) {
  const llista = TIPUS_AVIS().concat(qui === 'club' ? [['resposta', T('Quan un soci respon a una sortida')]] : []);
  let no;
  try { no = qui === 'soci' ? await XSinc.llegeixPreferenciesSoci(F) : await XSinc.llegeixPreferenciesUsuari(S); } catch (e) { avis(textError(e)); return; }
  const caixes = llista.map(([k, t]) => { const i = el('input', { type: 'checkbox', checked: !no.includes(k) }); return [k, i, el('label', { class: 'check' }, i, el('span', {}, t))]; });
  const ok = await dialeg(T('Quins avisos vols rebre?'), el('div', {}, el('p', { class: 'ajuda' }, T('Tria què t\'ha d\'arribar al mòbil. Els avisos no porten mai noms, telèfons ni dades de salut.')), caixes.map(x => x[2])),
    [[T('Cancel·la'), false], [T('Desa'), true]], { senseFocus: true });
  if (!ok) return;
  const nou = caixes.filter(x => !x[1].checked).map(x => x[0]);
  try { if (qui === 'soci') await XSinc.preferenciesSoci(F, nou); else await XSinc.preferenciesUsuari(S, nou); avis(T('Desat.')); } catch (e) { avis(textError(e)); }
}
// la targeta d'Ajustos (usuari del club) o de «Més» (soci)
function targetaAvisos(qui) {
  const url = qui === 'soci' ? F.url : S.url;
  const v = qui === 'soci' ? (F.v || 0) >= 2 : v2();
  const actiu = actiuA(qui, url);
  const cos = !v ? el('p', { class: 'ajuda' }, qui === 'soci' ? T('El servidor del club encara no envia avisos.') : esAdmin() ? T('Per enviar avisos, cal actualitzar el servidor del club (a «Club sincronitzat»).') : T('Per enviar avisos, l\'administrador del club ha d\'actualitzar el servidor.'))
    : !potAvisosAra() ? el('p', { class: 'ajuda' }, T('Aquest navegador no pot rebre avisos. Instal·la l\'app d\'Android o obre la web amb Chrome, Edge, Firefox o Safari.'))
      : el('div', {}, el('p', { class: 'ajuda' }, actiu ? T('Activats en aquest aparell.') : qui === 'soci' ? T('Rep un avís quan hi hagi una sortida nova, un canvi o una anul·lació, i un recordatori la vespra.') : T('Rep els avisos del club en aquest aparell: sortides, canvis, avisos, enquestes i llicències que caduquen.')),
        el('div', { class: 'botons' }, actiu ? boto(T('Desactiva\'ls'), 'tanca', async () => { await desactivaAvisos(qui); repinta(); }, 'pla')
          : boto(T('Activa els avisos'), 'avis', async () => { await activaAvisos(qui); repinta(); }),
          boto(T('Quins avisos?'), 'llista', () => triaAvisos(qui), 'sec')));
  const repinta = () => (qui === 'soci' ? pintaSoci() : pintaAjustos());
  return el('div', { class: 'targeta' }, el('h3', {}, ic('avis'), T('Avisos al mòbil')), cos);
}

// ------------------------------------------------------------------ avisos que envia el personal ara mateix
// Es posen a la cua i s'envien després de sincronitzar (així el soci que l'obre ja troba la sortida al servidor).
const CLAU_CUA = 'xoriguer-club-cua-avisos';
const cuaAvisos = () => { try { return JSON.parse(localStorage.getItem(CLAU_CUA)) || []; } catch (e) { return []; } };
function avisaSocis(tipus, titol, text, p) {
  if (!S) return;
  const l = cuaAvisos().filter(x => !(x.p && x.p === p && x.tipus === tipus));
  l.push({ tipus, titol: String(titol).slice(0, 80), text: String(text || '').slice(0, 240), p: p || null, url: S.url, quan: Date.now() });
  try { localStorage.setItem(CLAU_CUA, JSON.stringify(l.slice(-20))); } catch (e) { /* res */ }
  programaSinc(800);
}
let cuaEnMarxa = false;
async function enviaCua() {
  if (!S || cuaEnMarxa) return;
  const l = cuaAvisos();
  if (!l.length) return;
  cuaEnMarxa = true;
  const queden = [];
  try {
    for (const m of l) {
      // d'un altre club, de fa més d'un dia o amb un servidor sense avisos: fora
      if (m.url !== S.url || m.quan < Date.now() - 86400000 || !v2()) continue;
      try { await XSinc.avisa(S, { tipus: m.tipus, titol: m.titol, text: m.text, p: m.p }); }
      catch (e) { if (e.codi === 'xarxa') queden.push(m); }
    }
  } finally {
    try { localStorage.setItem(CLAU_CUA, JSON.stringify(queden)); } catch (e) { /* res */ }
    cuaEnMarxa = false;
  }
}
const nomSortida = s => s.titol || nomTipus(s.tipus);
const quanSortida = s => diaCurt(s.dia) + ' · ' + s.hora;
// què ha canviat d'una sortida (hora, dia, lloc o recorregut) -> text, o '' si res d'això
function canvisSortida(a, b) {
  const c = [];
  if (a.dia !== b.dia) c.push(T('Dia: {d}', { d: diaCurt(b.dia) }));
  if (a.hora !== b.hora) c.push(T('Hora: {h}', { h: b.hora }));
  if ((a.trobada || '') !== (b.trobada || '')) c.push(T('Lloc: {l}', { l: b.trobada || '–' }));
  const rec = g => JSON.stringify((g || []).map(x => [x.id, x.ruta || '', +x.km || 0, +x.desn || 0]));
  if (rec(a.grups) !== rec(b.grups)) c.push(T('Recorregut nou'));
  return c.join(' · ');
}

// ------------------------------------------------------------------ recordatoris que envia el servidor del club
// L'app els calcula (XC.recordatoris) i els desa al servidor després de cada sincronització, només si han canviat.
// El servidor els envia a l'hora encara que ningú no obri l'app. Sense noms: títol, dia, hora i el temps previst.
const CLAU_REC = 'xoriguer-club-recordatoris';
const hashCurt = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + t.length; };
function tempsCurt(s) {
  const xy = coordsSortida(s);
  if (!xy) return '';
  const c = TEMPS.get(xy[0].toFixed(2) + ',' + xy[1].toFixed(2));
  const t = c && XC.tempsALHora(c.h, s.dia, s.hora);
  if (!t) return '';
  return T('Temps previst: {c}, {t}°, pluja {p}%.', { c: T(XC.cel(t.codi)[1]).toLowerCase(), t: t.temp, p: t.pluja });
}
const TEXTOS_REC = () => ({
  vespra: (s, temps) => ({ titol: T('Demà: {t}', { t: nomSortida(s) }), text: T('Sortida demà, {d}, a les {h}.', { d: diaCurt(s.dia), h: s.hora }) + (temps ? ' ' + temps : '') }),
  senseResposta: s => ({ titol: T('Encara no has dit si vens'), text: T('{t}: demà, {d}, a les {h}. Digues si hi vas des de l\'app.', { t: nomSortida(s), d: diaCurt(s.dia), h: s.hora }) }),
  llicencia: c => ({ titol: T('La llicència caduca aviat'), text: T('La teva llicència caduca el {d}. Renova-la a temps.', { d: new Date(c + 'T12:00').toLocaleDateString(L) }) }),
  llicenciesJunta: n => ({ titol: T('Llicències a punt de caducar'), text: n === 1 ? T('Una llicència caduca d\'aquí a 30 dies.') : T('{n} llicències caduquen d\'aquí a 30 dies.', { n }) }),
  enquesta: e => ({ titol: T('L\'enquesta es tanca demà'), text: T('«{t}»: encara no has votat.', { t: e.titol }) }),
});
let recEnCurs = false;
async function programaRecordatoris() {
  // només els aparells de la junta (els caps de grup no tenen totes les dades i pujarien una llista diferent)
  if (!v2() || recEnCurs || !['admin', 'junta'].includes(S.rol)) return;
  recEnCurs = true;
  try {
    // el temps previst de les sortides de demà i demà passat (si es pot)
    for (const s of properes().filter(x => XC.diesFins(x.dia) <= 2)) { const xy = coordsSortida(s); if (xy) { try { await previsio(xy[0], xy[1]); } catch (e) { /* sense temps */ } } }
    const llista = XC.recordatoris(D, Date.now(), { textos: TEXTOS_REC(), temps: tempsCurt });
    let fets = {};
    try { fets = JSON.parse(localStorage.getItem(CLAU_REC)) || {}; } catch (e) { fets = {}; }
    const h = hashCurt(JSON.stringify(llista)), f = fets[S.url];
    // si no ha canviat, només de tant en tant (per si un altre aparell n'ha pujat una de més vella)
    if (f && f.h === h && f.q > Date.now() - 6 * 3600000) return;
    await XSinc.desaRecordatoris(S, llista);
    fets[S.url] = { h, q: Date.now() };
    localStorage.setItem(CLAU_REC, JSON.stringify(fets));
  } catch (e) { /* ja es farà a la propera sincronització */ }
  finally { recEnCurs = false; }
}

// ================================================================== 1.3.0: CANVI DE CLAUS I DADES QUE PROPOSA EL SOCI (servidor versió 5)
// ------------------------------------------------------------------ canvi de claus (XSinc.renovaClaus)
// Qui surt de la junta o deixa de ser cap de grup sap les claus del club. L'administrador en fa de noves: tot es torna a xifrar,
// els aparells del personal les reben sols i els enllaços dels socis (porten la clau dels socis) es tornen a fer.
// Si es talla a mitges, S.rotant ho recorda i «Continua» ho reprèn; mentrestant el club funciona com sempre.
Object.assign(ERRORS, {
  'claus-noves': 'Les claus del club han canviat: torna a sincronitzar.', 'servidor-vell': 'Cal actualitzar el servidor del club (Ajustos).',
  'copia-claus-velles': 'Aquesta còpia és d\'abans del canvi de claus: ja no es pot fer servir.', 'sense-mestra': 'Aquest aparell no té la clau mestra del club.',
});
const v5 = () => !!S && (SINC.versio || 0) >= 5;
// en esborrar o desactivar algú del personal, o en treure algú de la junta
async function proposaRenovar(u) {
  if (!esAdmin()) return;
  const r = await dialeg(T('Renova les claus del club'), el('div', {},
    el('p', { class: 'ajuda' }, T('{n} sabia les claus del club. Si les renoves, el que es desi a partir d\'ara no ho podrà llegir encara que en tingui una còpia.', { n: u.nom || u.login })),
    el('p', { class: 'ajuda petit' }, T('Els enllaços dels socis s\'hauran de tornar a enviar.'))),
  [[T('Més tard'), false], [T('Renova les claus'), true]]);
  if (r) renovaClausClub(true);
}
async function renovaClausClub(jaDit) {
  if (!S || !esAdmin()) { avis(T('Només ho pot fer un administrador.')); return; }
  if (!v5()) {
    await miraServidor();
    if (!v5()) {
      const r = await dialeg(T('Renova les claus del club'), el('p', { class: 'ajuda' }, T('Per renovar les claus cal la versió nova del servidor del club.')), [[T('Tanca'), false], [T('Actualitza el servidor'), true]]);
      if (r) actualitzaServidor();
      return;
    }
  }
  if (!jaDit && !S.rotant && !await dialeg(T('Renova les claus del club'), el('div', {},
    el('p', { class: 'ajuda' }, T('Fes-ho quan algú surti de la junta o deixi de ser cap de grup: es fan claus noves i es torna a xifrar tot el club. Qui ja no hi és no les rebrà.')),
    el('p', { class: 'ajuda' }, T('Els aparells de la junta i dels caps de grup reben les claus noves sols en sincronitzar, sense perdre res.')),
    el('p', { class: 'ajuda' }, T('Els enllaços dels socis deixaran de funcionar: en acabar, en faràs de nous i els els tornaràs a enviar.')),
    el('p', { class: 'ajuda petit' }, T('No tanquis l\'app fins que acabi. Si es talla la connexió, torna-hi: continuarà on era.'))),
  [[T('Cancel·la'), false], [T('Renova les claus'), true]], { ample: true })) return;
  aturaClub();
  const pr = progres(T('Renovant les claus del club'));
  const FASES = { claus: () => T('Preparant les claus noves...'), dades: n => T('Tornant a xifrar les dades ({n})...', { n }), acaba: () => T('Canviant les claus...') };
  let res = null;
  try {
    res = await XSinc.renovaClaus(S, { progres: (f, n) => pr.diu((FASES[f] || (() => ''))(n || 0)), desa: desaS });
    S.enllacos = {};
    S.perReenviar = res.socis.filter(id => soci(id) && soci(id).actiu !== false);
    await desaS();
  } catch (e) {
    await desaS();
    pr.tanca(); engegaClub();
    await dialeg(T('No s\'han pogut renovar les claus'), el('p', { class: 'ajuda' }, (e.codi === 'xarxa' ? T('S\'ha tallat la connexió.') : textError(e)) + ' ' + T('El club continua com estava. Torna-hi quan vulguis: continuarà on era.')));
    pintaAjustos();
    return;
  }
  pr.tanca(); engegaClub();
  await sincronitzaJa();
  const n = (S.perReenviar || []).length;
  const r = await dialeg(T('Claus renovades'), el('div', {}, el('p', { class: 'ajuda' }, T('Les claus del club són noves. Els aparells de la junta i dels caps de grup les rebran sols.')),
    n ? el('p', { class: 'ajuda' }, T('{n} socis tenien enllaç: ara els cal l\'enllaç nou (els d\'abans ja no funcionen).', { n })) : null),
  n ? [[T('Més tard'), false], [T('Torna a enviar els enllaços'), true]] : [[T('D\'acord'), false]]);
  pintaAjustos();
  if (r) refesEnllacos();
}
// els enllaços nous dels socis que en tenien (després de renovar les claus)
async function refesEnllacos() {
  if (!S || !esJunta()) return;
  S.enllacos = S.enllacos || {};
  const ids = [...(S.perReenviar || [])];
  const pr = progres(T('Creant els enllaços nous'));
  try {
    for (const id of ids) {
      const s = soci(id);
      if (s && s.actiu !== false) { const a = await XSinc.creaAcces(S, id); S.enllacos[id] = XSinc.enllacSoci(WEB, S.url, a, D.club.pont); }
      S.perReenviar = S.perReenviar.filter(x => x !== id);
      await desaS();
    }
  } catch (e) { pr.tanca(); avis(textError(e)); pintaAjustos(); return; }
  pr.tanca();
  delete S.perReenviar; await desaS();
  pintaAjustos();
  enllacosSocis();
}
// a Ajustos (Club sincronitzat): un canvi de claus a mig fer o enllaços per tornar a enviar
function avisosClaus() {
  if (!S) return null;
  if (S.rotant && esAdmin()) return el('div', { class: 'avis-quadre' }, ic('cadenat'), el('span', {}, T('Hi ha un canvi de claus a mig fer. Mentre no s\'acabi, el club funciona amb les claus d\'abans.')),
    boto(T('Continua'), 'cadenat', () => renovaClausClub(true), 'petit'));
  if ((S.perReenviar || []).length && esJunta()) return el('div', { class: 'avis-quadre' }, ic('comparteix'), el('span', {}, T('Falten els enllaços nous de {n} socis (les claus s\'han renovat).', { n: S.perReenviar.length })),
    boto(T('Torna a enviar els enllaços'), 'comparteix', refesEnllacos, 'petit'));
  return null;
}

// ------------------------------------------------------------------ dades que proposa el soci ('pd:<soci>:dades')
// El soci, des del seu enllaç, proposa canvis (només el que vol canviar); la junta veu «Canvis pendents» a Socis i els accepta
// o els rebutja: llavors la proposta es substitueix per {estat, quan} (el soci veu què n'ha dit la junta). El capità no les rep.
const CAMPS_PD = () => [['telefon', T('Telèfon')], ['correu', T('Correu')], ['emergencia', T('Contacte d\'emergència')], ['talla', T('Talla')],
  ['salut', T('Informació mèdica')], ['tutors', T('Tutors')], ['recull', T('Qui el pot recollir')]];
const textPd = (k, v) => {
  if (v === undefined || v === null || v === '') return '–';
  if (k === 'emergencia') return [v.nom, v.tel].filter(Boolean).join(' · ') || '–';
  if (k === 'tutors') return (v || []).map(t => [t.nom, t.tel, t.correu].filter(Boolean).join(' · ')).filter(Boolean).join('\n') || '–';
  return String(v);
};
const propostesPendents = () => (!S || !esJunta() || !D.resp) ? [] : Object.keys(D.resp)
  .filter(c => c.startsWith('pd:') && D.resp[c] && !D.resp[c].estat && soci(c.split(':')[1])).map(c => ({ c, s: soci(c.split(':')[1]), p: D.resp[c] }));
function targetaCanvisPendents() {
  const l = propostesPendents();
  if (!l.length) return null;
  return el('div', { class: 'avis-quadre clic', style: 'margin-bottom:12px', onclick: revisaPropostes }, ic('llapis'),
    el('span', {}, T('Canvis pendents ({n})', { n: l.length }) + ': ' + T('alguns socis han proposat canvis a les seves dades.')), boto(T('Revisa'), 'llapis', null, 'petit'));
}
function revisaPropostes() {
  const cos = el('div');
  const pinta = () => {
    const l = propostesPendents();
    if (!l.length) { fills(cos, el('p', { class: 'ajuda' }, T('No hi ha cap canvi pendent.'))); return; }
    fills(cos, el('p', { class: 'ajuda' }, T('Els socis els han proposat des del seu enllaç. Revisa\'ls abans d\'acceptar-los.')),
      l.map(({ c, s, p }) => {
        const salutOk = XC.consentiments(s, D.resp).salut.si;
        const files = CAMPS_PD().filter(([k]) => k in p || (k === 'salut' && p.treuSalut)).map(([k, nom]) => {
          const nou = k === 'salut' && p.treuSalut ? '' : p[k];
          return el('div', { style: 'margin:6px 0' }, el('div', { class: 'etiq' }, nom),
            el('div', { class: 'gris', style: 'text-decoration:line-through;white-space:pre-wrap' }, textPd(k, k === 'salut' ? s.salut : s[k])),
            el('div', { style: 'font-weight:650;white-space:pre-wrap' }, textPd(k, nou)),
            k === 'salut' && !salutOk ? el('small', { class: 'vermell' }, T('Sense consentiment de salut: no s\'aplicarà.')) : null);
        });
        return el('div', { class: 'targeta', style: 'margin-top:12px;background:var(--camp)' }, el('h3', { style: 'margin:0' }, ic('persona'), s.nom),
          el('small', { class: 'gris' }, new Date(p.quan || 0).toLocaleString(L)), files,
          el('div', { class: 'botons' }, boto(T('Accepta'), 'fet', () => { decidePd(c, s, p, true); pinta(); }, 'verd petit'),
            boto(T('Rebutja'), 'tanca', () => { decidePd(c, s, p, false); pinta(); }, 'sec petit')));
      }));
  };
  pinta();
  dialeg(T('Canvis pendents'), cos, [[T('Tanca'), false]], { ample: true, senseFocus: true }).then(() => refresca());
}
function decidePd(c, s, p, accepta) {
  if (accepta) {
    const net = (v, n) => String(v || '').trim().slice(0, n);
    if ('telefon' in p) s.telefon = net(p.telefon, 30);
    if ('correu' in p) s.correu = net(p.correu, 80);
    if ('talla' in p) s.talla = net(p.talla, 5);
    if (p.emergencia) s.emergencia = { nom: net(p.emergencia.nom, 60), tel: net(p.emergencia.tel, 30) };
    if (XC.consentiments(s, D.resp).salut.si) { if (p.treuSalut) s.salut = ''; else if ('salut' in p) s.salut = net(p.salut, 400); }
    if (XC.esMenor(s)) {
      if (Array.isArray(p.tutors)) s.tutors = p.tutors.slice(0, 2).map(t => ({ nom: net(t.nom, 60), tel: net(t.tel, 30), correu: net(t.correu, 80) })).filter(t => t.nom || t.tel || t.correu);
      if ('recull' in p) s.recull = net(p.recull, 160);
    }
  }
  D.resp[c] = { estat: accepta ? 'acceptat' : 'rebutjat', quan: Date.now() };
  desa();
  avis(accepta ? T('Canvis aplicats.') : T('Canvis rebutjats.'));
}
// la vista del soci: «Les meves dades» (pestanya Carnet)
function targetaDadesSoci() {
  const fs = F.fs;
  if (!fs || !F.v || F.v < 5) return null;
  const r = respSoci('pd', 'dades');
  const quan = r && r.quan ? new Date(r.quan).toLocaleDateString(L) : '';
  const estat = !r ? T('Si ha canviat el teu telèfon, el correu, el contacte d\'emergència o la talla, digues-ho aquí: la junta ho revisarà.')
    : !r.estat ? T('Has enviat canvis el {d}: la junta encara els ha de revisar.', { d: quan })
      : r.estat === 'acceptat' ? T('La junta ha acceptat els canvis ({d}).', { d: quan }) : T('La junta no ha acceptat els canvis ({d}). Si cal, parla-hi.', { d: quan });
  return el('div', { class: 'targeta', style: 'margin-top:16px' }, el('h3', {}, ic('persona'), T('Les meves dades')),
    el('p', { class: 'ajuda' }, r && r.estat === 'acceptat' ? ic('fet') : null, r && r.estat === 'acceptat' ? ' ' : null, estat),
    el('div', { class: 'botons' }, boto(r && !r.estat ? T('Canvia la proposta') : T('Proposa canvis'), 'llapis', () => editaDadesSoci(r && !r.estat ? r : {}), 'sec'),
      r && !r.estat ? boto(T('Retira-la'), 'tanca', () => respon('pd', 'dades', null), 'pla') : null));
}
async function editaDadesSoci(p) {
  const fs = F.fs, salutOk = XC.consentiments({ id: F.soci || fs.id, consent: fs.consent }, F.resp).salut.si;
  const tel = entrada(p.telefon, { type: 'tel', maxlength: 20 }), cor = entrada(p.correu, { type: 'email', maxlength: 80 });
  const enom = entrada((p.emergencia || {}).nom, { maxlength: 60 }), etel = entrada((p.emergencia || {}).tel, { type: 'tel', maxlength: 20 });
  const talla = selector([['', '–'], ...['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'].map(t => [t, t])], p.talla || '');
  const salut = el('textarea', { rows: 2, maxlength: 400, placeholder: T('Al·lèrgies, medicació, grup sanguini...') }, p.salut || '');
  const treu = el('input', { type: 'checkbox', checked: !!p.treuSalut });
  const tutors = [0, 1].map(i => { const t = (p.tutors || [])[i] || {}; return { nom: entrada(t.nom, { maxlength: 60 }), tel: entrada(t.tel, { type: 'tel', maxlength: 20 }), cor: entrada(t.correu, { type: 'email', maxlength: 80 }) }; });
  const recull = entrada(p.recull, { maxlength: 120 });
  const cos = el('div', {},
    el('p', { class: 'ajuda' }, T('Escriu només el que vulguis canviar: el que deixis en blanc no es toca. La junta ho revisarà abans d\'aplicar-ho.')),
    el('div', { class: 'camps dos' }, camp(T('Telèfon'), tel), camp(T('Correu'), cor)),
    el('div', { class: 'camps dos' }, camp(T('Contacte d\'emergència'), enom), camp(T('Telèfon d\'emergència'), etel)),
    camp(T('Talla'), talla),
    salutOk ? el('div', {}, camp(T('Informació mèdica'), salut, T('Només la veuen la junta i els caps de grup, per si hi ha una urgència. No surt mai a la resta de socis.')),
      el('label', { class: 'check' }, treu, el('span', {}, T('Treu la informació mèdica que hi ha')))) : null,
    fs.menor ? el('div', {}, el('h3', {}, T('Tutors')), tutors.map((t, i) => el('div', { class: 'camps' }, camp(T('Tutor {n}', { n: i + 1 }), t.nom), camp(T('Telèfon'), t.tel), camp(T('Correu'), t.cor))),
      camp(T('Qui el pot recollir'), recull)) : null);
  const ok = await dialeg(T('Les meves dades'), cos, [[T('Cancel·la'), false], [T('Envia-ho a la junta'), true]], { ample: true, senseFocus: true });
  if (!ok) return;
  const v = x => x.value.trim(), o = {};
  if (v(tel)) { if (!/^[+\d][\d\s.()-]{5,19}$/.test(v(tel))) { avis(T('El telèfon no és vàlid.')); return; } o.telefon = v(tel); }
  if (v(cor)) { if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v(cor))) { avis(T('El correu no és vàlid.')); return; } o.correu = v(cor); }
  if (v(enom) || v(etel)) o.emergencia = { nom: v(enom), tel: v(etel) };
  if (talla.value) o.talla = talla.value;
  if (salutOk && treu.checked) o.treuSalut = true; else if (salutOk && v(salut)) o.salut = v(salut).slice(0, 400);
  if (fs.menor) {
    const tt = tutors.map(t => ({ nom: v(t.nom), tel: v(t.tel), correu: v(t.cor) })).filter(t => t.nom || t.tel || t.correu);
    if (tt.length) o.tutors = tt;
    if (v(recull)) o.recull = v(recull);
  }
  if (!Object.keys(o).length) { avis(T('No has canviat res.')); return; }
  await respon('pd', 'dades', o);
}

// ================================================================== VISTA DEL SOCI (amb el seu enllaç: #soci=...)
// F (desat xifrat a 'xoriguer-club-soci'): {url, sessio, k, des, pb, fs, resp}. El soci no té cap dada del club a l'aparell
// fora del que el club li ensenya ('pb') i la seva fitxa ('fs').
let F = null, MODE_SOCI = false, pestSoci = 'sortides', errSoci = null;
const desaF = () => XCaixa.desa('soci', F);
async function sincSoci() {
  if (!F) return;
  pontsAlDia();
  try {
    const c = await XSinc.sincSoci(F); errSoci = null;
    pontsAlDia();
    // la versió del servidor (avisos: versió 2), de tant en tant
    if (!F.v || F.v < 2 || Date.now() - (F.vq || 0) > 86400000) { try { F.v = (await XSinc.info(F.url)).versio || 1; F.vq = Date.now(); await desaF(); } catch (e) { /* res */ } }
    if (c) await desaF();
  }
  catch (e) {
    errSoci = e.codi || e.message;
    if (errSoci === 'acces-retirat') { await XCaixa.desa('soci', null); F = null; dialeg(T('Enllaç retirat'), el('p', { class: 'ajuda' }, T('El club ha retirat aquest enllaç. Demana-li un enllaç nou.'))); }
  }
  if (!ocupat()) pintaSoci();
}
// les dades del club que calen per pintar (temps, mapa, grups) surten de 'pb'
function carregaPub() {
  const pb = F && F.pb;
  if (!pb) return;
  Object.assign(D.club, pb.club || {});
  D.grups = pb.grups || D.grups; D.normes = pb.normes || []; D.rutes = pb.rutes || [];
}
const respSoci = (tipus, id) => (F && F.resp ? F.resp[tipus + ':' + F.soci + ':' + id] : null) || null;
async function respon(tipus, id, valor) {
  try { await XSinc.respon(F, tipus, id, valor); await desaF(); pintaSoci(); avis(T('Fet. El club ja ho sap.')); }
  catch (e) { avis(textError(e)); }
}
function pintaSoci() {
  const v = $('#v-soci');
  if (!F) { fills(v, el('div', { class: 'buit' }, ic('club'), el('p', {}, T('Aquest aparell no té cap enllaç de soci.')))); return; }
  carregaPub(); pintaMenuClub();
  const pb = F.pb, fs = F.fs;
  const seg = el('div', { class: 'segments ample' }, [['sortides', T('Sortides')], ['carnet', T('Carnet')], ['club', T('Club')], ['mes', T('Més')]].map(([k, t]) =>
    el('button', { type: 'button', class: pestSoci === k ? 'on' : '', onclick: () => { pestSoci = k; pintaSoci(); } }, t)));
  const cap = el('div', { class: 'soci-cap' }, el('h1', {}, (pb && pb.club.nom) || 'Xoriguer Club'), fs ? el('p', { class: 'gris' }, T('Hola, {n}!', { n: fs.nom.split(' ')[0] })) : null,
    errSoci ? el('p', { class: 'avis-quadre' }, ic('alerta'), el('span', {}, textError(errSoci))) : null);
  if (!pb) { fills(v, cap, el('div', { class: 'buit' }, ic('actualitza'), el('p', {}, errSoci ? T('No s\'han pogut baixar les dades del club.') : T('Baixant les dades del club...')), boto(T('Torna-ho a provar'), 'actualitza', sincSoci, 'sec'))); return; }
  let cos;
  if (pestSoci === 'carnet') cos = cosCarnetSoci();
  else if (pestSoci === 'club') cos = cosClubSoci();
  else if (pestSoci === 'mes') cos = cosMesSoci();
  else cos = cosSortidesSoci();
  fills(v, cap, seg, cos);
}
function cosSortidesSoci() {
  const pb = F.pb, a = avuiISO();
  const ll = pb.sortides.filter(s => s.dia >= a);
  if (!ll.length) return el('div', { class: 'buit' }, ic('sortides'), el('p', {}, T('No hi ha cap sortida prevista.')));
  return el('div', { class: 'graella una' }, ll.map(s => {
    const r = respSoci('rs', s.id), meu = r ? r.va : undefined, anul = s.estat === 'anullada';
    const temps = el('div');
    if (!anul) pintaTemps(temps, s);
    const grups = s.grups.map(g => {
      const G = D.grups.find(x => x.id === g.id) || { nom: '?', mitjana: 25 }, R = D.rutes.find(x => x.id === g.ruta), mod = (R && R.tipus) || 'carretera', t = XC.tempsPrevist(g.km, g.desn, G.mitjana, mod);
      const noms = (s.apuntats[g.id] || []);
      const rg = typeof g.reagrupa === 'boolean' ? g.reagrupa : s.noDeixar, nd = typeof g.noDeixar === 'boolean' ? g.noDeixar : s.noDeixar;
      return el('div', { class: 'grup-fila' + (meu === g.id ? ' meu' : ''), style: 'grid-template-columns:1fr auto' },
        el('div', {}, el('div', { class: 'nom' }, puntGrup(G), G.nom, el('span', { class: 'gris2', style: 'font-weight:600' }, '· ' + G.mitjana + ' km/h'), g.km ? barresDificultat(g.km, g.desn, mod) : null),
          el('small', {}, [g.km ? nf(g.km) + ' km' : null, mod !== 'carretera' ? nomTipusRuta(mod) : null, g.desn ? '+' + nf(g.desn) + ' m' : null, t ? '≈ ' + hores(t) : null, R ? R.nom : null].filter(Boolean).join(' · ') || T('Sense recorregut')),
          (g.cap || g.escombra) ? el('small', {}, [g.cap ? T('Cap: {n}', { n: g.cap }) : null, g.escombra ? T('Escombra: {n}', { n: g.escombra }) : null].filter(Boolean).join(' · ')) : null,
          rg || nd ? el('div', { class: 'xips', style: 'margin-top:4px' }, rg ? xip(T('Reagrupa als ports'), 'verd', 'muntanya') : null, nd ? xip(T('Ningú torna sol'), 'verd', 'cor') : null) : null,
          noms.length ? el('div', { class: 'apuntats' }, noms.map(n => el('span', { class: 'persona vinc' }, n))) : null),
        el('div', { class: 'botons', style: 'margin:0;flex-direction:column' }, R ? boto(T('Ruta'), 'ruta', () => obreRuta(R), 'sec petit') : null,
          anul ? null : boto(T('Hi vaig'), 'fet', () => respon('rs', s.id, { va: g.id, quan: Date.now(), ...(r && r.va === g.id && r.conv ? { conv: r.conv, cn: r.cn || '' } : {}) }), meu === g.id ? 'verd petit' : 'petit')));
    });
    // «Hi porto un convidat»: només el nombre (i el nom, si vol); el club n'apuntarà el telèfon i la cobertura el dia de la sortida
    const portaConvidat = async () => {
      const n = selector([[0, T('Cap')], [1, '1'], [2, '2'], [3, '3']], (r && r.conv) || 1), nom = entrada((r && r.cn) || '', { maxlength: 40, placeholder: T('Opcional') });
      const ok = await dialeg(T('Hi porto un convidat'), el('div', {}, el('p', { class: 'ajuda' }, T('El club li demanarà el telèfon, un contacte d\'emergència i si té llicència (o una de dia). Com a molt {n} sortides de prova per temporada.', { n: F.pb.limitConvidat || 3 })),
        el('div', { class: 'camps dos' }, camp(T('Quants'), n), camp(T('Nom'), nom))), [[T('Cancel·la'), false], [T('Envia'), true]]);
      if (!ok) return;
      respon('rs', s.id, { va: meu, quan: Date.now(), ...(+n.value ? { conv: +n.value, cn: nom.value.trim().slice(0, 40) } : {}) });
    };
    return el('div', { class: 'targeta' + (anul ? ' anullada' : '') },
      el('div', { class: 'fila', style: 'justify-content:space-between' }, el('h3', { style: 'margin:0' }, ic('sortides'), s.titol || nomTipus(s.tipus)),
        anul ? xip(T('Anul·lada'), 'vermell') : meu ? xip(T('Hi vas'), 'verd', 'fet') : meu === false ? xip(T('No hi vas')) : null),
      el('p', { class: 'gris', style: 'margin:6px 0' }, new Date(s.dia + 'T12:00').toLocaleDateString(L, { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + s.hora + (s.trobada ? ' · ' + s.trobada : '')),
      anul && s.motiu ? el('p', { class: 'avis-quadre' }, ic('alerta'), el('span', {}, s.motiu)) : null,
      temps, grups,
      s.cafe ? el('p', { class: 'ajuda petit' }, ic('cafe'), ' ', T('Parada: {c}', { c: s.cafe })) : null,
      s.nota ? el('p', { class: 'ajuda petit', style: 'white-space:pre-wrap' }, s.nota) : null,
      r && r.conv && meu ? el('p', { class: 'ajuda petit' }, ic('persona'), ' ', T('Hi portes {n} convidats', { n: r.conv }) + (r.cn ? ' (' + r.cn + ')' : '') + '.') : null,
      el('div', { class: 'botons' }, !anul && meu ? boto(r && r.conv ? T('Canvia els convidats') : T('Hi porto un convidat'), 'persona', portaConvidat, 'sec petit') : null,
        !anul && meu !== false ? boto(T('No hi vaig'), 'tanca', () => respon('rs', s.id, { va: false, quan: Date.now() }), 'pla petit') : null,
        boto(T('Afegeix al calendari'), 'baixa', () => baixa(XC.ics(pb.club.nom || 'Xoriguer Club', [dadesIcs(s)]), 'sortida-' + s.dia + '.ics', 'text/calendar'), 'pla petit')));
  }));
}
function cosCarnetSoci() {
  const fs = F.fs, pb = F.pb;
  if (!fs) return el('div', { class: 'buit' }, ic('carnet'), el('p', {}, T('El club encara no ha preparat el teu carnet.')));
  const f = respSoci('sg', pb.temporada) || (fs.firma && fs.temporada === pb.temporada ? { quan: fs.firma } : null);
  return el('div', {}, targetaCarnet(fs),
    el('div', { class: 'targeta', style: 'margin-top:16px' }, el('h3', {}, ic('llapis'), T('Normes del club {t}', { t: pb.nomTemporada || pb.temporada })),
      f ? el('p', { class: 'ajuda' }, ic('fet'), ' ', T('Les vas signar el {d}.', { d: new Date(f.quan).toLocaleDateString(L) }))
        : el('p', { class: 'ajuda' }, T('El club demana que cada temporada llegeixis i signis les normes del grup.')),
      el('div', { class: 'botons' }, boto(f ? T('Torna-les a llegir') : T('Llegeix i signa'), 'llapis', async () => {
        if (f) { dialeg(T('Normes del club'), textNormes(pb.normes, pb.descarrec || DESCARREC()), [[T('Tanca'), false]], { ample: true }); return; }
        const r = await signa(fs.nom, pb.normes, pb.descarrec || DESCARREC());
        if (r) respon('sg', pb.temporada, r);
      }, f ? 'sec' : ''))),
    fs.menor ? targetaAutoritzacioSoci() : null,
    targetaConsentSoci(),
    targetaDadesSoci(),
    el('div', { class: 'botons', style: 'margin-top:14px' }, el('a', { class: 'b sos ample', href: 'tel:112' }, ic('telefon'), el('span', {}, T('Truca al 112')))),
    fs.assistencia && fs.assistencia.tel ? el('div', { style: 'margin-top:10px' }, el('div', { class: 'etiq' }, T('Assistència de l\'assegurança (no urgent)')),
      el('a', { class: 'b sec ample', href: 'tel:' + fs.assistencia.tel.replace(/[^\d+]/g, '') }, ic('telefon'), el('span', {}, fs.assistencia.tel)),
      el('p', { class: 'ajuda petit' }, T('Si no és una urgència vital, truca-hi primer: et diran a quin centre concertat has d\'anar.') + (fs.llicencia && fs.llicencia.num ? ' ' + T('Llicència {n}', { n: fs.llicencia.num }) : ''))) : null);
}
// consentiments de protecció de dades des de l'enllaç del soci ('cs:<soci>:<temporada>'; servidor del club versió 4)
function targetaConsentSoci() {
  const fs = F.fs, pb = F.pb;
  const C = XC.consentiments({ id: F.soci || fs.id, consent: fs.consent }, F.resp);
  const fet = C.info.si;
  return el('div', { class: 'targeta', style: 'margin-top:16px' }, el('h3', {}, ic('cadenat'), T('Protecció de dades')),
    el('p', { class: 'ajuda' }, fet ? T('Has llegit la informació. Pots canviar quan vulguis el que hi consents.') : T('Llegeix com fa servir el club les teves dades i tria a què hi consents.')),
    el('div', { class: 'xips', style: 'margin-bottom:8px' }, XC.CONSENTIMENTS.filter(k => k !== 'info').map(k => xip(CONS_TEXT()[k], C[k].si ? 'verd' : '', C[k].si ? 'fet' : null))),
    el('div', { class: 'botons' }, boto(fet ? T('Revisa-ho') : T('Llegeix i tria'), 'cadenat', async () => {
      if ((F.v || 1) < 4) { avis(T('El club ha d\'actualitzar el seu servidor per poder-ho fer des d\'aquí. Mentrestant, digues-ho al club.')); return; }
      const ch = {}; const tutor = entrada('', { maxlength: 80 });
      const cos = el('div', {}, el('div', { class: 'targeta', style: 'background:var(--camp);box-shadow:none;white-space:pre-wrap;max-height:40vh;overflow:auto' }, pb.clausula || clausula()),
        XC.CONSENTIMENTS.filter(k => k !== 'info').map(k => { ch[k] = el('input', { type: 'checkbox', checked: C[k].si }); return el('label', { class: 'check' }, ch[k], el('span', {}, CONS_TEXT()[k])); }),
        fs.menor14 ? camp(T('Nom del pare, la mare o el tutor que dona els consentiments'), tutor, T('Tens menys de 14 anys: els consentiments els ha de donar el teu tutor.')) : null);
      const ok = await dialeg(T('Protecció de dades'), cos, [[T('Cancel·la'), false], [T('He llegit la informació i ho accepto'), () => (fs.menor14 && !tutor.value.trim() ? (avis(T('Escriu el nom del tutor.')), undefined) : true)]], { ample: true, senseFocus: true });
      if (!ok) return;
      respon('cs', pb.temporada, { info: true, salut: ch.salut.checked, fotos: ch.fotos.checked, ranq: ch.ranq.checked, ...(fs.menor14 ? { tutor: tutor.value.trim().slice(0, 80) } : {}) });
    }, fet ? 'sec' : '')));
}
// l'autorització del tutor d'un menor (per temporada): la signa el tutor al mòbil del soci ('sg:<soci>:t<temporada>')
function targetaAutoritzacioSoci() {
  const fs = F.fs, pb = F.pb;
  const f = respSoci('sg', 't' + pb.temporada) || (fs.autoritzacio && fs.temporada === pb.temporada ? { quan: fs.autoritzacio } : null);
  return el('div', { class: 'targeta', style: 'margin-top:16px' }, el('h3', {}, ic('persona'), T('Autorització del tutor {t}', { t: pb.nomTemporada || pb.temporada })),
    f ? el('p', { class: 'ajuda' }, ic('fet'), ' ', T('Signada el {d}.', { d: new Date(f.quan).toLocaleDateString(L) }))
      : el('p', { class: 'ajuda' }, T('Per sortir amb el club, el pare, la mare o el tutor ha de signar l\'autorització de la temporada.')),
    f ? null : el('div', { class: 'botons' }, boto(T('Signa l\'autorització'), 'llapis', async () => {
      const nom = entrada('', { maxlength: 80 }), pad = padFirma();
      const ok = await dialeg(T('Autorització del tutor {t}', { t: pb.nomTemporada || pb.temporada }), el('div', {}, el('p', {}, el('b', {}, fs.nom)), el('p', { class: 'ajuda' }, TEXT_AUTORITZACIO()),
        camp(T('Nom del tutor'), nom), pad.node),
      [[T('Cancel·la'), false], [T('Signa'), () => (!nom.value.trim() ? (avis(T('Escriu el nom.')), undefined) : pad.buit() ? (avis(T('Falta la firma.')), undefined) : true)]], { ample: true, senseFocus: true });
      if (ok) respon('sg', 't' + pb.temporada, { nom: nom.value.trim(), firma: pad.png(), tutor: true });
    })));
}
function cosClubSoci() {
  const pb = F.pb;
  const enq = pb.enquestes.map(e => {
    const r = respSoci('vt', e.id), meu = r ? r.op : undefined;
    return el('div', { class: 'targeta' }, el('h3', {}, ic('llista'), e.titol),
      el('div', { class: 'enq' }, e.opcions.map((o, i) => el('button', { type: 'button', class: 'enq-vot' + (meu === i ? ' on' : ''), onclick: () => respon('vt', e.id, { op: i, quan: Date.now() }) },
        el('span', {}, o), meu === i ? ic('fet') : null))),
      el('p', { class: 'ajuda petit' }, meu !== undefined ? T('Ja has votat. Pots canviar el vot fins que es tanqui.') : T('Toca una opció per votar.'), e.total ? ' ' + T('{n} vots fins ara.', { n: e.total }) : ''));
  });
  return el('div', {},
    pb.avisos.length ? el('div', { class: 'targeta' }, el('h3', {}, ic('avis'), T('Avisos')), pb.avisos.map(x => el('div', { class: 'item', style: 'padding:8px 0' },
      el('div', { class: 'cos' }, el('p', { style: 'margin:0;white-space:pre-wrap' }, x.text), el('small', {}, new Date(x.data).toLocaleDateString(L)))))) : null,
    enq.length ? el('div', { class: 'graella', style: 'margin-top:14px' }, enq) : null,
    pb.ranquing ? el('div', { class: 'targeta', style: 'margin-top:14px' }, el('h3', {}, ic('copa'), T('Classificació {t}', { t: pb.nomTemporada || pb.temporada })),
      pb.ranquing.map((x, i) => el('div', { class: 'item' + (F.fs && x.nom === F.fs.nom ? ' meu' : ''), style: 'padding:6px 0' }, el('b', { style: 'width:2em' }, (i + 1) + '.'), el('div', { class: 'cos' }, x.nom),
        el('span', { class: 'gris' }, T('{n} sortides', { n: x.n })), el('b', {}, nf(x.km) + ' km')))) : null,
    el('div', { class: 'targeta', style: 'margin-top:14px' }, el('h3', {}, ic('escut'), T('Normes del grup')), el('ol', { class: 'normes' }, (pb.normes || []).map(n => el('li', {}, n)))),
    el('div', { class: 'targeta', style: 'margin-top:14px' }, el('h3', {}, ic('club'), pb.club.nom || T('El club')),
      pb.club.poble ? el('p', { class: 'ajuda' }, pb.club.poble + (pb.club.trobada ? ' · ' + pb.club.trobada : '')) : null,
      el('div', { class: 'botons' }, pb.club.telefon ? el('a', { class: 'b sec petit', href: 'tel:' + pb.club.telefon.replace(/[^\d+]/g, '') }, ic('telefon'), el('span', {}, pb.club.telefon)) : null,
        pb.club.correu ? el('a', { class: 'b sec petit', href: 'mailto:' + pb.club.correu }, ic('avis'), el('span', {}, pb.club.correu)) : null,
        /^https?:\/\//.test(pb.club.web || '') ? el('a', { class: 'b pla petit', href: pb.club.web, target: '_blank', rel: 'noopener' }, ic('dreta'), el('span', {}, T('Web del club'))) : null)));
}
function cosMesSoci() {
  const idioma = selector(window.XIDIOMA.IDIOMES, L); idioma.onchange = () => window.XIDIOMA.canvia(idioma.value);
  return el('div', { class: 'graella' },
    targetaAvisos('soci'),
    el('div', { class: 'targeta' }, el('h3', {}, ic('info'), T('Idioma')), idioma),
    el('div', { class: 'targeta' }, el('h3', {}, ic('actualitza'), T('Actualitza')), el('p', { class: 'ajuda' }, T('Les dades es posen al dia soles cada vegada que obres l\'app.')),
      el('div', { class: 'botons' }, boto(T('Actualitza ara'), 'actualitza', async () => { await sincSoci(); avis(errSoci ? textError(errSoci) : T('Al dia.')); }, 'sec'),
        boto(T('Busca actualitzacions'), 'actualitza', () => buscaActualitzacio(true), 'pla'))),
    el('div', { class: 'targeta' }, el('h3', {}, ic('info'), T('Explicació en obrir l\'app')),
      el('label', { class: 'intro-no' }, (() => { const c = el('input', { type: 'checkbox' }); c.checked = introActiva(); c.onchange = () => localStorage.setItem(INTRO, c.checked ? '1' : '0'); return c; })(),
        el('span', {}, T('Mostra l\'explicació cada vegada que s\'obre l\'app'))),
      el('div', { class: 'botons' }, boto(T('Mira l\'explicació'), 'info', () => mostraIntro(true), 'sec'), enllacManual('pla'))),
    el('div', { class: 'targeta' }, el('h3', {}, ic('cadenat'), T('Privacitat')),
      el('p', { class: 'ajuda' }, T('El teu enllaç és personal. Les dades viatgen xifrades entre el servidor del club i aquest aparell, i s\'hi guarden xifrades.')),
      el('div', { class: 'botons' }, boto(T('Deixa d\'usar aquest enllaç'), 'tanca', async () => {
        if (!await confirma(T('Deixa d\'usar aquest enllaç'), T('S\'esborraran les dades del club d\'aquest aparell. Per tornar-hi, obre l\'enllaç un altre cop.'), T('D\'acord'), true)) return;
        F = null; await XCaixa.desa('soci', null); location.hash = ''; location.reload();
      }, 'pla'))),
    el('p', { class: 'peu versio' }, 'Xoriguer Club ' + VERSIO + ' · beta'));
}
async function entraModeSoci() {
  MODE_SOCI = true;
  document.body.classList.add('mode-soci');
  VISTES.soci = pintaSoci;
  mostra('soci');
  sincSoci();
  setInterval(() => { if (document.visibilityState === 'visible') sincSoci(); }, 120000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sincSoci(); });
  if (introActiva()) { await mostraIntro(true); pintaSoci(); }
}

// ================================================================== dades d'exemple
// ================================================================== gestió (js/gestio.js, 1.3.0): vent sobre el recorregut, remesa SEPA,
// marxa organitzada i assemblea amb el llibre d'actes. Les eines d'aquí que fa servir:
const GX = window.XGestioUI ? window.XGestioUI({ get D() { return D; }, S: () => S, MODE_SOCI: () => MODE_SOCI, L, desa, refresca, mostra, el, ic, boto, fills, avis, dialeg, confirma,
  baixa, camp, entrada, selector, xip, titolVista, nf, eur, nouId, diaLlarg, grup, ruta, nomSoci, puntGrup, perfil, temporada, nomTmp, esJunta, padFirma, comparteixText,
  movimentQuota, nomCateg, avisaSocis: (...a) => { if (v2()) avisaSocis(...a); } }) : null;
// Club d'exemple: el que hi havia es guarda (xifrat, «xoriguer-club-abans-exemple») i «Surt de l'exemple» ho torna a posar.
const esExemple = () => !!D.exemple;
const teDades = d => !!(d && (d.club?.nom || d.socis?.length || d.sortides?.length || d.rutes?.length));
async function surtExemple() {
  if (!esExemple()) return;
  let abans = null;
  try { abans = await XCaixa.llegeix('abans-exemple'); } catch (e) { abans = null; }
  D = abans && typeof abans === 'object' ? { ...buit(), ...abans } : buit();
  delete D.exemple;
  desa(); XCaixa.desa('abans-exemple', null).catch(() => {});
  avis(teDades(D) ? T('Has tornat a les teves dades.') : T('Has sortit del club d\'exemple.'));
  mostra('inici'); pintaMenuClub();
}
const avisExemple = () => esExemple() ? el('div', { class: 'avis-quadre exemple' }, ic('bici'),
  el('span', {}, el('b', {}, T('Estàs mirant el club d\'exemple.')), ' ', T('Res del que hi ha és de veritat. Quan acabis, surt-ne i tornaràs a com estaves.')),
  boto(T('Surt de l\'exemple'), 'desfes', surtExemple, 'sec')) : null;
function carregaExemple() {
  const fer = async () => {
    // si hi havia un club (i no era l'exemple), es guarda per tornar-hi en sortir de l'exemple
    if (!esExemple() && teDades(D)) { try { await XCaixa.desa('abans-exemple', D); } catch (e) { avis(T('No s\'han pogut guardar les dades d\'ara.')); return; } }
    else if (!esExemple()) XCaixa.desa('abans-exemple', null).catch(() => {});
    D = buit();
    D.exemple = true;
    Object.assign(D.club, { nom: 'Club Ciclista Falcó', sigles: 'CCF', poble: 'Vic', lat: 41.930, lon: 2.254, trobada: T('Plaça Major'), hora: '08:00', correu: 'club@example.com',
      mesTemporada: 1, graciaQuotes: 60, limitConvidat: 3, terminiAccident: 7, preus: { ciclista: 60, juvenil: 30, familiar: 90, collaborador: 20 },
      // una pòlissa d'exemple: sense cap telèfon inventat; les dades de veritat les diu la federació
      polisses: [{ id: 'polexem1', exemple: true, nom: T('Exemple: llicència FCC'), asseguradora: T('La que indiqui la federació'), tel: '', num: '', correu: '', dies: 7,
        protocol: 'https://www.ciclisme.cat/', llicencies: ['fcc', 'fcc-comp'] }] });
    const noms = ['Marta Puig', 'Jordi Vila', 'Anna Serra', 'Pere Soler', 'Laia Font', 'Oriol Roca', 'Núria Camps', 'Xavier Riera', 'Montse Pujol', 'Albert Costa', 'Clara Vidal', 'Marc Ferrer'];
    const avui = new Date(), tmp = temporada(), ara = Date.now();
    const tots = { info: { si: true, quan: ara }, salut: { si: true, quan: ara }, fotos: { si: true, quan: ara }, ranq: { si: true, quan: ara } };
    D.socis = noms.map((n, i) => {
      const cad = new Date(avui); cad.setDate(cad.getDate() + (i === 2 ? -10 : i === 5 ? 20 : 200));
      return { id: 'soci' + i, nom: n, tipus: i === 11 ? 'collaborador' : 'ciclista', telefon: '600 000 0' + String(i).padStart(2, '0'), correu: '', grup: ['a', 'b', 'c'][i % 3], alta: '2024-01-15',
        llicencia: i === 11 ? { tipus: 'cap', num: '', federacio: '', caduca: '' } : { tipus: i === 7 ? 'targeta' : i === 4 ? 'fcc-comp' : 'fcc', num: 'C-' + (10234 + i), federacio: 'FCC', caduca: XC.diaISO(cad), club: true },
        quotes: i % 5 === 4 ? {} : { [tmp]: { import: i === 11 ? 20 : 60, data: XC.diaISO(new Date(avui.getFullYear(), 0, 10 + i)) <= avuiISO() ? XC.diaISO(new Date(avui.getFullYear(), 0, 10 + i)) : avuiISO(), metode: i % 2 ? 'bizum' : 'transferencia' } },
        talla: ['S', 'M', 'L', 'M', 'S', 'XL'][i % 6], emergencia: { nom: T('Parella'), tel: '600 111 1' + String(i).padStart(2, '0') }, salut: i === 1 ? T('Al·lèrgic a la penicil·lina') : '', actiu: true, nota: '', foto: '',
        // els consentiments: la majoria, tots; dos encara no han dit res
        consent: i === 3 || i === 9 ? {} : i === 6 ? { info: { si: true, quan: ara }, ranq: { si: false, quan: ara } } : tots };
    });
    // un menor de l'escola, amb tutors i l'autorització d'aquesta temporada
    const naix = new Date(avui); naix.setFullYear(naix.getFullYear() - 12); naix.setMonth(2, 15);
    D.socis.push({ id: 'soci12', nom: 'Pol Puig', tipus: 'juvenil', telefon: '', correu: '', grup: 'c', alta: '2025-09-20', naixement: XC.diaISO(naix),
      llicencia: { tipus: 'fcc', num: 'C-10246', federacio: 'FCC', caduca: XC.diaISO(new Date(avui.getFullYear(), 11, 31)), club: true }, quotes: { [tmp]: { import: 30, data: avuiISO(), metode: 'efectiu' } },
      talla: 'XS', emergencia: { nom: 'Marta Puig', tel: '600 000 000' }, salut: '', actiu: true, nota: '', foto: '',
      tutors: [{ nom: 'Marta Puig', tel: '600 000 000', correu: '' }, { nom: 'Joan Puig', tel: '600 222 333', correu: '' }], recull: T('La mare o el pare'),
      consent: { info: { si: true, quan: ara, tutor: true }, fotos: { si: false, quan: ara, tutor: true }, ranq: { si: true, quan: ara, tutor: true } } });
    // un de baixa
    D.socis.push({ id: 'soci13', nom: 'Jaume Rius', tipus: 'ciclista', telefon: '600 000 013', correu: '', grup: 'b', alta: '2023-02-01', llicencia: { tipus: 'fcc', num: '', federacio: 'FCC', caduca: '' },
      quotes: {}, talla: 'L', emergencia: { nom: '', tel: '' }, salut: '', actiu: false, baixa: { data: avuiISO(), motiu: 'trasllat', nota: '' }, nota: '', foto: '' });
    D.firmes = [{ id: 'fptutor1', soci: 'soci12', any: tmp, tipus: 'tutor', nom: 'Marta Puig', firma: '', quan: ara, per: T('Junta') }];
    D.comptes = [];
    for (const so of D.socis) { const q = so.quotes && so.quotes[tmp]; if (q) q.mov = movimentQuota(so, tmp, q); }
    // ruta d'exemple: una volta amb un port (punts generats)
    const punts = [];
    for (let k = 0; k <= 400; k++) {
      const t = k / 400 * 2 * Math.PI;
      const ele = 480 + 520 * Math.max(0, Math.sin(t * 1.0 - 0.6)) ** 2 + 40 * Math.sin(t * 7);
      punts.push([+(41.93 + 0.17 * Math.sin(t) + 0.03 * Math.sin(3 * t)).toFixed(5), +(2.254 + 0.22 * (1 - Math.cos(t)) + 0.02 * Math.sin(5 * t)).toFixed(5), Math.round(ele)]);
    }
    const res = XC.resumRuta(punts);
    D.rutes = [{ id: 'ruta1', nom: T('Volta pel Montseny'), tipus: 'carretera', punts: XC.simplifica(punts, 1200, 15), km: res.km, desn: res.desn, nota: '', creada: Date.now() }];
    const dia = d => { const x = new Date(avui); x.setDate(x.getDate() + d); return XC.diaISO(x); };
    const conv = (nom, tel, grup, per, vingut) => ({ id: nouId(), nom, tel, emergencia: { nom: T('Parella'), tel: '600 999 ' + tel.slice(-3) }, cobertura: 'dia', per, grup, vingut });
    const passada = (d, km, convidats) => ({ id: nouId(), tipus: 'sortida', titol: T('Sortida de dissabte'), dia: dia(d), hora: '08:00', trobada: T('Plaça Major'), cafe: '', nota: '',
      grups: [{ id: 'a', km: km + 20, desn: 1400, ruta: '', reagrupa: true, noDeixar: true }, { id: 'b', km, desn: 1000, ruta: '', reagrupa: true, noDeixar: true }, { id: 'c', km: km - 25, desn: 600, ruta: '', reagrupa: true, noDeixar: true }],
      apuntats: {}, assistencia: Object.fromEntries(D.socis.filter((s, i) => i < 12 && (i + d) % 4).map(s => [s.id, s.grup])), cotxes: [], convidats: convidats || [] });
    D.sortides = [passada(-21, 85, [conv('Toni Mas', '600 555 101', 'b', 'soci1', true)]), passada(-14, 90, [conv('Toni Mas', '600 555 101', 'b', 'soci1', true)]), passada(-7, 80, [conv('Toni Mas', '600 555 101', 'b', 'soci1', true)]),
      { id: nouId(), tipus: 'sortida', titol: T('Volta pel Montseny'), dia: dia((6 - avui.getDay() + 7) % 7 || 7), hora: '08:00', trobada: T('Plaça Major'), cafe: T('Bar de la plaça de Viladrau'),
        nota: T('Portem armilla: a dalt farà fresca.'),
        grups: [{ id: 'a', km: Math.round(res.km) + 18, desn: res.desn + 250, ruta: 'ruta1', cap: 'soci0', escombra: 'soci3', reagrupa: true, noDeixar: true }, { id: 'b', km: Math.round(res.km), desn: res.desn, ruta: 'ruta1', cap: 'soci1', escombra: 'soci4', reagrupa: true, noDeixar: true },
          { id: 'c', km: Math.round(res.km) - 30, desn: Math.round(res.desn * 0.6), ruta: '', cap: 'soci2', escombra: 'soci5', reagrupa: true, noDeixar: true }],
        apuntats: Object.fromEntries(D.socis.slice(0, 8).map(s => [s.id, s.grup])), assistencia: {}, cotxes: [],
        convidats: [conv('Toni Mas', '600 555 101', 'b', 'soci1', false), { ...conv('Sílvia Roig', '600 555 202', 'c', 'soci4', false), cobertura: 'sense' }] },
      { id: nouId(), tipus: 'escola', titol: T('Escola: tècnica de baixada'), dia: dia(((6 - avui.getDay() + 7) % 7 || 7) + 1), hora: '10:00', trobada: T('Parc del Castell'), cafe: '', nota: T('Porteu aigua i guants.'),
        grups: [{ id: 'c', km: 15, desn: 150, ruta: '', cap: 'soci2', escombra: 'soci5', reagrupa: true, noDeixar: true }], apuntats: { soci12: 'c', soci8: 'c' }, assistencia: {}, cotxes: [], convidats: [] },
      { id: nouId(), tipus: 'marxa', titol: T('Marxa cicloturista de tardor'), dia: dia(24), hora: '07:30', trobada: T('Sortida de la marxa'), cafe: '', nota: '',
        grups: [{ id: 'a', km: 140, desn: 2600, ruta: '', reagrupa: false, noDeixar: false }, { id: 'b', km: 105, desn: 1700, ruta: '', reagrupa: false, noDeixar: true }], apuntats: {}, assistencia: {}, cotxes: [{ conductor: 'Jordi Vila', places: 4, ocupants: 'Anna, Pere' }], convidats: [] }];
    D.accidents = [{ id: 'accexem1', dia: dia(-5), hora: '10:40', sortida: '', soci: 'soci6', lloc: T('Carretera de Collsuspina, km 12'), lat: null, lon: null,
      que: T('Caiguda en un revolt amb grava.'), lesions: T('Rascades al genoll i al colze.'), testimonis: '', trucat112: false, hospital: T('CAP de Vic'), asseguranca: false, segellat: false, nota: '' }];
    D.avisos = [{ id: nouId(), data: Date.now(), text: T('Dissabte que ve fem el sopar de final de temporada. Apunteu-vos-hi abans de dijous!') }];
    D.comandes = [{ id: nouId(), soci: 'soci0', peca: T('Mallot'), talla: 'S', quantitat: 1, preu: 55, pagat: true, lliurat: false },
      { id: nouId(), soci: 'soci1', peca: T('Culot'), talla: 'M', quantitat: 1, preu: 70, pagat: false, lliurat: false }];
    if (window.XGestio) exempleGestio(dia);
    desa(); avis(T('Club d\'exemple carregat.')); mostra('inici'); pintaMenuClub();
  };
  if (!esExemple() && teDades(D)) confirma(T('Carrega l\'exemple'), T('Les teves dades es guarden: quan surtis de l\'exemple, hi tornaràs.'), T('Carrega-ho'), false).then(ok => { if (ok) fer(); });
  else fer();
}

// dades d'exemple de la gestió (1.3.0): IBAN ficticis però vàlids (banc 9999, que no existeix), una marxa i una assemblea
function exempleGestio(dia) {
  const XG = window.XGestio;
  const iban = n => { const b = '99990000' + '00' + String(n).padStart(10, '0'); for (let k = 2; k < 99; k++) { const t = 'ES' + String(k).padStart(2, '0') + b; if (XG.ibanValid(t)) return t; } return ''; };
  D.club.sepa = { nom: 'Club Ciclista Falco', id: XG.idCreditor('G00000000'), iban: iban(1), bic: '' };
  [0, 1, 2, 4, 9].forEach(i => { const so = D.socis[i]; so.sepa = { titular: '', iban: iban(100 + i), ref: 'XCSOCI' + i, data: '2025-01-15', ...(i < 3 ? { usat: '2025-01-20' } : {}) }; });
  const org = { fcc: true, tasques: XG.tasquesMarxa(true), places: 300,
    punts: [{ id: 'pcexem01', nom: T('Cruïlla de Collsuspina'), km: 18, hora: '08:20', socis: ['soci6', 'soci8'] }, { id: 'pcexem02', nom: T('Avituallament del coll'), km: 52, hora: '09:30', socis: ['soci10'] }],
    inscrits: [['Joan Prat', 'Llarg', 'federat', true], ['Rosa Bosch', 'Curt', 'dia', true], ['Toni Mas', 'Llarg', 'dia', false], ['Eva Grau', 'Curt', 'federat', true]].map(([nom, recorregut, llicencia, pagat], i) => ({ id: 'insexem' + i, nom, recorregut, llicencia, pagat })) };
  for (const t of org.tasques) { if (t.k === 'ajuntaments') { t.estat = 'fet'; t.resp = 'soci0'; } if (t.k === 'sct') { t.estat = 'encurs'; t.resp = 'soci1'; t.nota = T('Falta el plànol del recorregut.'); } if (t.k === 'rc') t.resp = 'soci3'; }
  D.sortides.push({ id: 'marxaexem1', tipus: 'marxa', titol: T('Marxa del Falcó'), dia: dia(75), hora: '08:00', trobada: T('Plaça Major'), cafe: '', nota: '', grups: [], apuntats: {}, assistencia: {}, cotxes: [], convidats: [], org });
  const as = Object.fromEntries(D.socis.slice(0, 9).filter(so => XC.quotaPagada(so, temporada(dia(-60)))).map(so => [so.id, { p: 'present', per: '' }]));
  if (as.soci1) as.soci1 = { p: 'representat', per: 'soci0' };
  const vots = k => Object.fromEntries(Object.keys(as).map((id, i) => [id, k && i === 2 ? 'abst' : 'si']));
  D.club.assemblees = [{ id: 'assexem01', tipus: 'ordinaria', data: dia(-60), hora: '19:30', lloc: T('Local del club'), assistents: as,
    ordre: [T('Lectura i aprovació de l\'acta anterior'), T('Estat de comptes de l\'exercici'), T('Calendari de la temporada'), T('Precs i preguntes')],
    votacions: [{ id: 'vtexem01', text: T('Aprovació dels comptes de l\'exercici'), vots: vots(false) }, { id: 'vtexem02', text: T('Quota de 60 € per a la temporada vinent'), vots: vots(true) }],
    acords: T('S\'aproven els comptes i la quota. Es farà la marxa del club a la primavera.'),
    acta: { num: 1, tancada: true, quan: Date.now(), secretari: { nom: 'Anna Serra', firma: '' }, president: { nom: 'Marta Puig', firma: '' } } },
  { id: 'assexem02', tipus: 'extraordinaria', data: dia(12), hora: '20:00', lloc: T('Local del club'), assistents: {}, votacions: [], acords: '', ordre: [T('Organització de la marxa del club'), T('Precs i preguntes')], acta: {} }];
}

// ================================================================== inici
async function arrenca() {
  // les dades, xifrades
  if (XCaixa.ambContrasenya()) await bloqueja(); else await XCaixa.obre();
  D = { ...buit(), ...((await XCaixa.llegeix()) || {}) };
  // d'abans (1.0.0): el PIN només bloquejava; després d'entrar-hi, contrasenya nova (o la clau de l'aparell)
  if (D.pin && D.pin.h) { await bloqueja(D.pin); delete D.pin; await XCaixa.desa('', D); await contrasenyaEnLlocDelPin(); }
  S = await XCaixa.llegeix('sessio');
  F = await XCaixa.llegeix('soci');
  // l'enllaç personal d'un soci: …/xoriguer-club/#soci=<servidor>&f=<accés>&k=<clau>
  if (/^#soci=/.test(location.hash)) {
    const nou = XSinc.llegeixEnllacSoci(location.hash);
    history.replaceState(null, '', location.pathname + location.search);
    if (nou && (!F || F.sessio !== nou.sessio || F.url !== nou.url)) {
      // ja n'hi havia un altre: es pregunta, i es diu de quin servidor és el nou
      const canvia = !F || await confirma(T('Enllaç de soci nou'), T('Aquest aparell ja té un enllaç de soci ({a}). Vols fer servir el nou, del servidor {h}? Fes-ho només si te l\'ha enviat el teu club.', { a: new URL(F.url).host, h: new URL(nou.url).host }), T('Fes servir el nou'));
      if (canvia) { F = nou; await desaF(); }
    }
    else if (nou && nou.pont && F && F.pont !== nou.pont) { F.pont = nou.pont; await desaF(); }
  }
  // la invitació d'un usuari del club: #club=<servidor>&u=<usuari>
  let invitacio = null;
  if (/^#club=/.test(location.hash)) {
    const h = new URLSearchParams(location.hash.slice(1));
    invitacio = { url: h.get('club'), u: h.get('u') || '', p: h.get('p') || '' };
    history.replaceState(null, '', location.pathname + location.search);
  }
  if (F && !S && !invitacio) { await entraModeSoci(); arrencaComu(); return; }
  if (!S) endrecaEnquestes();
  if (!MODE_SOCI) await XCaixa.desa('', D);
  aplicaPermisos();
  pintaMenuClub();
  if (S) engegaClub();
  if (/^#s=/.test(location.hash)) mostraCompartit(location.hash.slice(3));
  else { mostra('inici'); if (introActiva() && !invitacio) await mostraIntro(false); }
  if (invitacio && !(S && XSinc.adreca(invitacio.url) === S.url)) entraClub(invitacio);
  arrencaComu();
}
function arrencaComu() {
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  pontsAlDia();
  engegaBustia();
  if (window.XActualitza) window.XActualitza.inicia({ app: 'club', versio: VERSIO });
  setTimeout(() => buscaActualitzacio(false), 2500);
}
window.addEventListener('hashchange', () => { if (/^#s=/.test(location.hash)) mostraCompartit(location.hash.slice(3)); else if (/^#(soci|club)=/.test(location.hash)) location.reload(); });
arrenca();
})();
