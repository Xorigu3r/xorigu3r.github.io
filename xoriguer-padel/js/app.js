// XORIGUER PÀDEL · interfície
'use strict';
(function () {
const VERSIO = '1.4.2';
const P = window.XPadel;
const $ = s => document.querySelector(s);
const L = window.XIDIOMA.L;
const CLAU = 'xoriguer-padel';
const nf = (v, d) => new Intl.NumberFormat(L, { maximumFractionDigits: d ?? 0, minimumFractionDigits: d ?? 0 }).format(v);
const signe = (v, d) => { const r = +v.toFixed(d ?? 0); return (r > 0 ? '+' : r < 0 ? '−' : '±') + nf(Math.abs(r), d); };
const nouId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
$('#versio').textContent = VERSIO;

// ------------------------------------------------------------------ dades (només en aquest aparell)
let D = carrega();
function buit() { return { v: 1, jugadors: [], tornejos: [], partits: [], actiu: null, marcador: null, club: null }; }
function carrega() {
  try { const d = JSON.parse(localStorage.getItem(CLAU)); if (d && d.v) return normalitza(d); } catch (e) { /* res */ }
  return buit();
}
// només enllaços web (http/https): res de javascript: ni altres protocols
function urlNeta(u) {
  u = String(u || '').trim(); if (!u) return '';
  if (!/^https?:\/\//i.test(u)) { if (/^[a-z][a-z0-9+.-]*:/i.test(u) && !/^[^:/]+:\d/.test(u)) return ''; u = 'https://' + u; }
  try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch (e) { return ''; }
}
// dades d'una còpia, d'una versió antiga o malmeses: sempre amb la forma que espera l'app
function normalitza(d) {
  const x = { ...buit(), ...d };
  for (const k of ['jugadors', 'tornejos', 'partits']) if (!Array.isArray(x[k])) x[k] = [];
  x.jugadors = x.jugadors.filter(j => j && typeof j.id === 'string' && typeof j.nom === 'string');
  for (const j of x.jugadors) {
    if (j.foto && !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(j.foto)) delete j.foto;
    if (j.soci && (typeof j.soci !== 'object' || Array.isArray(j.soci))) delete j.soci;
    if (j.soci && (typeof j.soci.quotes !== 'object' || !j.soci.quotes)) j.soci.quotes = {};
  }
  x.tornejos = x.tornejos.filter(t => t && Array.isArray(t.ids) && Array.isArray(t.rondes));
  for (const t of x.tornejos) t.rondes = t.rondes.filter(r => r && Array.isArray(r.partits));   // una ronda nul·la trencava la pestanya
  if (x.club && typeof x.club === 'object') {
    x.club = { nom: '', lloc: '', reserva: '', quota: 0, mesInici: 9, ...x.club };
    for (const k of ['activitats', 'avisos']) if (!Array.isArray(x.club[k])) x.club[k] = [];
    x.club.activitats = x.club.activitats.filter(a => a && typeof a.dia === 'string' && /^\d{4}-\d\d-\d\d$/.test(a.dia));
    x.club.reserva = urlNeta(x.club.reserva);
  } else x.club = null;
  return x;
}
// desa a l'aparell; torna fals (i avisa) si no hi cap
function desa() {
  try { localStorage.setItem(CLAU, JSON.stringify(D)); return true; }
  catch (e) { desa.mal = Date.now(); avis(T('No s\'ha pogut desar: l\'aparell no té espai. Treu fotos o esborra tornejos vells.'), true); return false; }
}

// ------------------------------------------------------------------ utilitats
function el(tag, attrs, ...fills) {
  const e = document.createElement(tag);
  for (const k in attrs || {}) {
    const v = attrs[k];
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e[k] = v;
    else if (k === 'style') e.style.cssText = v; else e.setAttribute(k, v === true ? '' : v);
  }
  for (const f of fills.flat()) if (f !== null && f !== undefined && f !== false) e.append(f);
  // files clicables (div.clic): també amb el teclat i el lector de pantalla
  if (tag !== 'button' && tag !== 'a' && attrs && attrs.onclick && e.classList.contains('clic')) {
    e.tabIndex = 0; e.setAttribute('role', 'button');
    e.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target === e) { ev.preventDefault(); e.click(); } });
  }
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
  return el('button', { class: 'b ' + (cls || ''), onclick: fer, type: 'button' }, icona ? ic(icona) : null, el('span', {}, text));
}
// com replaceChildren, però sense escriure «null» quan un fill opcional no hi és
function fills(n, ...f) { n.replaceChildren(...f.flat().filter(x => x !== null && x !== undefined && x !== false)); }
// si no s'ha pogut desar, aquest avís no el tapa cap altre durant 4 s (per exemple «Còpia recuperada.»)
function avis(t, fallada) { if (!fallada && Date.now() - (desa.mal || 0) < 4000) return; const a = $('#avis'); a.textContent = t; a.hidden = false; clearTimeout(avis.t); avis.t = setTimeout(() => { a.hidden = true; }, fallada ? 6000 : 2800); }
let nDialeg = 0;
function dialeg(titol, cos, botons) {
  return new Promise(ok => {
    const abans = document.activeElement;   // en tancar, el focus hi torna
    const id = 'dialeg-t' + (++nDialeg);
    const fons = el('div', { class: 'dialeg-fons' });
    const tanca = v => { document.removeEventListener('keydown', esc); fons.remove(); ok(v); if (abans && abans.isConnected && abans.focus) abans.focus(); };
    // Escape tanca el diàleg de més amunt (encara que el focus no hi sigui)
    const esc = e => { if (e.key === 'Escape' && [...document.querySelectorAll('.dialeg-fons')].pop() === fons) { e.preventDefault(); tanca(null); } };
    document.addEventListener('keydown', esc);
    fons.tanca = tanca;
    fons.onclick = e => { if (e.target === fons) tanca(null); };
    // Tab no surt del diàleg
    fons.onkeydown = e => {
      if (e.key !== 'Tab') return;
      const f = [...fons.querySelectorAll('button, [href], input, select, textarea, summary, [tabindex]:not([tabindex="-1"])')].filter(x => !x.disabled && !x.hidden && x.offsetParent !== null);
      if (!f.length) return;
      const pri = f[0], ult = f[f.length - 1];
      if (e.shiftKey && document.activeElement === pri) { e.preventDefault(); ult.focus(); }
      else if (!e.shiftKey && document.activeElement === ult) { e.preventDefault(); pri.focus(); }
    };
    const peu = el('div', { class: 'botons fi' }, (botons || [[T('D\'acord'), true]]).map(([t, v, cls]) => boto(t, null, () => tanca(typeof v === 'function' ? v() : v), cls || (v ? '' : 'sec'))));
    fons.append(el('div', { class: 'dialeg', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': id },
      el('div', { class: 'dialeg-cap' }, el('h3', { id }, titol), el('button', { class: 'boto-ic', type: 'button', onclick: () => tanca(null), 'aria-label': T('Tanca') }, ic('tanca'))),
      cos, peu));
    document.body.append(fons);
    const f = fons.querySelector('input:not([type=checkbox])');
    setTimeout(() => (f || peu.querySelector('button:last-child') || fons.querySelector('button')).focus(), 60);
  });
}
// etiqueta lligada al seu camp (el lector de pantalla llegeix l'etiqueta en entrar al camp)
let nCamp = 0;
function etiqueta(text, inp) {
  const c = inp && (inp.matches && inp.matches('input, select, textarea') ? inp : inp.querySelector && inp.querySelector('input, select, textarea'));
  if (!c) return el('label', {}, text);
  if (!c.id) c.id = 'camp-' + (++nCamp);
  return el('label', { for: c.id }, text);
}
const confirma = (titol, text, si, perill) => dialeg(titol, el('p', { class: 'ajuda' }, text), [[T('Cancel·la'), false], [si, true, perill ? 'perill' : '']]);
function comparteix(titol, text) {
  if (navigator.share) navigator.share({ title: titol, text }).catch(() => {});
  else if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => avis(T('Copiat: enganxa-ho al grup.')), () => {});
}
function baixa(dades, nom, tipus) {
  const url = URL.createObjectURL(new Blob([dades], { type: tipus }));
  const a = document.createElement('a'); a.href = url; a.download = nom; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
const data = t => new Date(t).toLocaleDateString(L, { day: 'numeric', month: 'short', year: 'numeric' });
// bloc de text amb format (traduccions a XIDIOMA.H)
const bloc = (k, ca) => el('p', { class: 'ajuda', html: L === 'ca' ? ca : (window.XIDIOMA.H[k]?.[['es', 'fr', 'en'].indexOf(L)] || ca) });
const dataCurta = t => new Date(t).toLocaleDateString(L, { day: 'numeric', month: 'numeric' });

// ------------------------------------------------------------------ jugadors i nivell
const jug = id => D.jugadors.find(j => j.id === id);
const nom = id => (jug(id) ? jug(id).nom : '?');
const parella = ids => T('{a} i {b}', { a: nom(ids[0]), b: nom(ids[1]) });
const inicials = n => n.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
const NIVELLS = [[1, 'Comença'], [1.5, 'Comença'], [2, 'Principiant'], [2.5, 'Principiant'], [3, 'Mitjà'], [3.5, 'Mitjà'], [4, 'Mitjà alt'],
  [4.5, 'Mitjà alt'], [5, 'Avançat'], [5.5, 'Avançat'], [6, 'Competició'], [6.5, 'Competició'], [7, 'Professional']];
function selNivell(v) {
  return el('select', {}, NIVELLS.map(([n, t]) => el('option', { value: n, selected: n === v }, nf(n, 1) + ' · ' + T(t))));
}
function nouJugador(n, nivell) {
  n = n.trim();
  if (!n) return null;
  const ja = D.jugadors.find(j => j.nom.toLowerCase() === n.toLowerCase());
  if (ja) return ja;
  const j = { id: nouId(), nom: n, nivellInicial: nivell ?? 3, creat: Date.now() };
  D.jugadors.push(j); desa();
  return j;
}
// tots els partits que compten per al nivell: els del marcador i els dels tornejos acabats
function partitsNivell() {
  const l = D.partits.map((p, i) => ({ ...p, ordre: i }));
  for (const t of D.tornejos) {
    if (!t.acabat || t.comptaNivell === false) continue;
    t.rondes.forEach((r, ri) => r.partits.forEach((p, pi) => {
      if (p.pa === null || p.pb === null || p.pa === '' || p.pb === '') return;
      const s = +p.pa + +p.pb;
      if (!s) return;
      l.push({ id: t.id + '-' + ri + '-' + pi, data: t.data + ri * 60000 + pi, a: p.a, b: p.b, fa: +p.pa / s, resultat: p.pa + '-' + p.pb, torneig: t.nom });
    }));
  }
  return l;
}
let NV = null;
function nivells() { NV = P.calculaNivells(D.jugadors, partitsNivell()); return NV; }

// ------------------------------------------------------------------ fotos: petites (240 px, ~15 KB) i només en aquest aparell
function triaFoto() {
  return new Promise(ok => {
    const inp = el('input', { type: 'file', accept: 'image/*' });
    inp.onchange = () => {
      const f = inp.files[0];
      if (!f) { ok(null); return; }
      const url = URL.createObjectURL(f), img = new Image();
      img.onload = () => {
        const w = img.naturalWidth, h = img.naturalHeight, c = Math.min(w, h), M = 240;
        const cv = document.createElement('canvas'); cv.width = cv.height = M;
        cv.getContext('2d').drawImage(img, (w - c) / 2, (h - c) * 0.3, c, c, 0, 0, M, M);
        URL.revokeObjectURL(url); ok(cv.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => { URL.revokeObjectURL(url); avis(T('No s\'ha pogut obrir la imatge.')); ok(null); };
      img.src = url;
    };
    inp.click();
  });
}
function editorFoto(actual, canvia) {
  let foto = actual || null;
  const cara = el('div', { class: 'foto-gran' });
  const treu = el('button', { class: 'enllac', type: 'button' }, T('Treu la foto'));
  const pinta = () => { cara.style.backgroundImage = foto ? `url(${foto})` : ''; cara.replaceChildren(...(foto ? [] : [ic('camera')])); treu.hidden = !foto; };
  treu.onclick = () => { foto = null; canvia(null); pinta(); };
  pinta();
  return el('div', { class: 'foto-editor' }, cara, el('div', { class: 'fe-botons' },
    boto(T('Foto'), 'camera', async () => { const f = await triaFoto(); if (f) { foto = f; canvia(f); pinta(); } }, 'sec petit'), treu,
    el('small', { class: 'gris' }, T('Només es guarda en aquest aparell.'))));
}
const FOTO_OK = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;   // res que pugui sortir del url(...) del CSS
const avatar = j => (j && j.foto && FOTO_OK.test(j.foto) ? el('div', { class: 'inicial foto', style: `background-image:url("${j.foto}")` }) : el('div', { class: 'inicial' }, inicials(j ? j.nom : '?')));

// ------------------------------------------------------------------ calendari de la lliga (.ics: Google Calendar, Outlook, iPhone...)
const icsText = t => String(t || '').replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/([,;])/g, '\\$1');
function plega(l) { const o = []; while (l.length > 73) { o.push(l.slice(0, 73)); l = ' ' + l.slice(73); } o.push(l); return o.join('\r\n'); }
const diaISO = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function diaRonda(t, ri) {
  if (!t.calendari) return null;
  const d = new Date(t.calendari.inici + 'T12:00');
  d.setDate(d.getDate() + ri * t.calendari.cada);
  return d;
}
function icsLliga(t) {
  const ara = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const lin = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Xoriguer//Padel//CA', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + icsText(t.nom)];
  t.rondes.forEach((r, ri) => {
    const d = diaRonda(t, ri);
    const desc = r.partits.map(x => parella(x.a) + ' – ' + parella(x.b)).concat(r.descansen.length ? [T('Descansen: {n}', { n: r.descansen.map(nom).join(', ') })] : []).join('\n');
    lin.push('BEGIN:VEVENT', 'UID:' + t.id + '-' + ri + '@padel.xoriguer.dev', 'DTSTAMP:' + ara,
      'DTSTART:' + diaISO(d).replace(/-/g, '') + 'T' + t.calendari.hora.replace(':', '') + '00', 'DURATION:PT' + t.calendari.durada + 'M',
      'SUMMARY:' + icsText(t.nom + ' · ' + T('Ronda {n}', { n: ri + 1 })), 'DESCRIPTION:' + icsText(desc));
    if (t.calendari.lloc) lin.push('LOCATION:' + icsText(t.calendari.lloc));
    lin.push('END:VEVENT');
  });
  lin.push('END:VCALENDAR');
  // cap salt de línia de veritat dins d'una línia (un id, una hora o un \r sol d'un enllaç o d'una còpia afegirien camps)
  return lin.map(l => plega(l.replace(/[\r\n]+/g, ' '))).join('\r\n') + '\r\n';
}
async function calendariLliga(t) {
  const c0 = t.calendari || { inici: diaISO(new Date()), hora: '19:00', cada: 7, durada: 90, lloc: '' };
  const c = (etiq, inp) => el('div', { class: 'camp' }, etiqueta(etiq, inp), inp);
  const inici = el('input', { type: 'date', value: c0.inici });
  const hora = el('input', { type: 'time', value: c0.hora });
  const cada = el('select', {}, [[7, T('Cada setmana')], [14, T('Cada dues setmanes')], [1, T('Cada dia')]].map(([n, tx]) => el('option', { value: n, selected: c0.cada === n }, tx)));
  const durada = el('select', {}, [60, 90, 120].map(n => el('option', { value: n, selected: c0.durada === n }, T('{m} min', { m: n }))));
  const lloc = el('input', { value: c0.lloc || '', maxlength: 60, placeholder: T('Club, pistes...') });
  const cos = el('div', {}, el('p', { class: 'ajuda' }, T('Posa una data a cada ronda i baixa-les en un fitxer que s\'obre amb el calendari del mòbil. També el pots enviar al grup.')),
    el('div', { class: 'camps' }, c(T('Primera ronda'), inici), c(T('Hora'), hora)), el('div', { class: 'camps' }, c(T('Rondes'), cada), c(T('Durada'), durada)), c(T('Lloc'), lloc));
  const r = await dialeg(T('Calendari de la lliga'), cos, [[T('Cancel·la'), false], [T('Desa les dates'), 'desa', 'sec'], [T('Baixa el calendari'), 'baixa']]);
  if (!r) return;
  t.calendari = { inici: inici.value || c0.inici, hora: hora.value || '19:00', cada: +cada.value, durada: +durada.value, lloc: lloc.value.trim() };
  desa(); pintaTorneig();
  if (r === 'baixa') baixa(icsLliga(t), (t.nom || 'lliga').replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase() + '.ics', 'text/calendar;charset=utf-8');
}

// ------------------------------------------------------------------ pestanyes
let vista = 'torneig';
const VISTES = { torneig: pintaTorneig, marcador: pintaMarcador, ranquing: pintaRanquing, club: () => pintaClub(), ajustos: () => pintaAjustClub() };
function mostra(v) {
  vista = v;
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  document.querySelectorAll('.vista').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
  VISTES[v]();
  window.scrollTo(0, 0);
  mantenPantalla(v === 'marcador' && D.marcador && D.marcador.m.acabat === null);
}
document.querySelectorAll('#nav button').forEach(b => { b.onclick = () => mostra(b.dataset.v); });

// ================================================================== TORNEIG
const MODES = { americana: 'Americana', mixta: 'Americana mixta', mexicana: 'Mexicana', rei: 'Rei de la pista', parelles: 'Parelles fixes' };
const dinamic = t => t.mode === 'mexicana' || t.mode === 'rei';      // les rondes es fan una a una, segons els resultats
const normals = t => t.rondes.filter(r => !r.fase);
const ronda1 = (t, ids, nv) => (t.mode === 'rei' ? P.reiRonda : P.mexicanaRonda)(ids, { pistes: t.pistes, llavor: t.llavor }, t.rondes, nv);
const grupDe = id => (jug(id) && jug(id).grup === 'B' ? 'B' : 'A');
// mixta: cada jugador triat, al grup A o al B (es recorda per a la propera vegada)
function triaGrups(ids, repinta) {
  const nA = ids.filter(id => grupDe(id) === 'A').length;
  return el('div', { class: 'grups' },
    el('p', { class: 'ajuda petit', style: 'margin:0 0 8px' }, T('Cada parella tindrà una persona del grup A i una del B (per exemple, nois i noies, o drive i revés).') + ' ' + T('Grup A: {a} · Grup B: {b}', { a: nA, b: ids.length - nA })),
    el('div', { class: 'llista' }, ids.map(id => el('div', { class: 'item' }, el('div', { class: 'cos' }, el('b', {}, nom(id))),
      el('div', { class: 'segments seg-grup' }, ['A', 'B'].map(g => el('button', { type: 'button', class: grupDe(id) === g ? 'on' : '',
        onclick: () => { jug(id).grup = g; desa(); repinta(); } }, g)))))));
}
const F = { mode: 'americana', sel: [], punts: 24, pistes: '', rondes: '', nom: '', minuts: '' };

function pintaTorneig() {
  const v = $('#v-torneig');
  const t = D.tornejos.find(x => x.id === D.actiu && !x.acabat);
  v.replaceChildren(t ? torneigActiu(t) : formulariTorneig(), anteriors());
}

function formulariTorneig() {
  F.sel = F.sel.filter(id => jug(id));
  const n = F.sel.length;
  const parelles = F.mode === 'parelles';
  const unitats = parelles ? Math.floor(n / 2) : n;
  const pistesAuto = parelles ? Math.max(1, Math.floor(unitats / 2)) : Math.max(1, Math.floor(n / 4));
  const pistes = +F.pistes || pistesAuto;
  const mixta = F.mode === 'mixta';
  const nA = F.sel.filter(id => grupDe(id) === 'A').length;
  const cMix = P.pistesUtils(n, pistes);
  const rondesAuto = F.mode === 'americana' ? P.rondesRecomanades(n, pistes)
    : mixta ? (cMix && cMix * 4 === n ? n / 2 : Math.min(n, 12))
      : F.mode === 'mexicana' || F.mode === 'rei' ? Math.max(3, Math.min(8, n - 1)) : 0;
  const rondes = +F.rondes || rondesAuto;
  const prou = parelles ? n >= 4 && n % 2 === 0 : mixta ? n >= 4 && nA * 2 === n : n >= 4;

  const segs = el('div', { class: 'segments modes' }, Object.entries(MODES).map(([k, t]) =>
    el('button', { class: F.mode === k ? 'on' : '', type: 'button', onclick: () => { F.mode = k; F.rondes = ''; F.pistes = ''; pintaTorneig(); } }, T(t))));
  const expl = {
    americana: T('Les parelles canvien a cada ronda: tothom juga amb tothom i contra tothom.'),
    mixta: T('Com l\'americana, però cada parella té sempre una persona de cada grup.'),
    rei: T('Els guanyadors pugen una pista i els perdedors en baixen una. A cada ronda es canvia de company.'),
    mexicana: T('Després de cada ronda, les parelles es fan segons la classificació: 1r i 4t contra 2n i 3r. Els partits són cada cop més igualats.'),
    parelles: T('Lliga de parelles: totes juguen contra totes. Les parelles es fan per ordre: 1a i 2a persona, 3a i 4a...'),
  }[F.mode];

  // jugadors
  const xips = el('div', { class: 'xips' }, D.jugadors.slice().sort((a, b) => a.nom.localeCompare(b.nom, L)).map(j => {
    const k = F.sel.indexOf(j.id);
    return el('button', { type: 'button', class: 'xip-tria' + (k >= 0 ? ' on' : ''), onclick: () => { if (k >= 0) F.sel.splice(k, 1); else F.sel.push(j.id); pintaTorneig(); } },
      k >= 0 && parelles ? el('i', {}, String(k + 1)) : null, j.nom);
  }));
  const nouNom = el('input', { placeholder: T('Nom del jugador'), maxlength: 30, enterkeyhint: 'done' });
  const afegeix = () => { const j = nouJugador(nouNom.value); if (j && !F.sel.includes(j.id)) F.sel.push(j.id); pintaTorneig(); };
  nouNom.onkeydown = e => { if (e.key === 'Enter') afegeix(); };

  const previParelles = parelles && n >= 2 ? el('div', { class: 'llista parelles-previ' },
    Array.from({ length: Math.floor(n / 2) }, (_, i) => el('div', { class: 'item' }, el('span', { class: 'xip taronja' }, String(i + 1)),
      el('div', { class: 'cos' }, el('b', {}, parella([F.sel[2 * i], F.sel[2 * i + 1]])))))) : null;

  const nomT = el('input', { value: F.nom, placeholder: T(MODES[F.mode]) + ' ' + dataCurta(Date.now()), maxlength: 40, oninput: e => { F.nom = e.target.value; } });
  const camp = (etiq, input, ajuda) => el('div', { class: 'camp' }, etiqueta(etiq, input), input, ajuda ? el('small', { class: 'gris' }, ajuda) : null);
  const inPunts = el('input', { type: 'number', min: 0, max: 99, value: F.punts, inputmode: 'numeric', onchange: e => { F.punts = Math.max(0, +e.target.value || 0); pintaTorneig(); } });
  const inPistes = el('input', { type: 'number', min: 1, max: 20, value: F.pistes, placeholder: String(pistesAuto), inputmode: 'numeric', onchange: e => { F.pistes = e.target.value; pintaTorneig(); } });
  const inRondes = F.mode === 'parelles' ? null : el('input', { type: 'number', min: 1, max: 40, value: F.rondes, placeholder: String(rondesAuto), inputmode: 'numeric', onchange: e => { F.rondes = e.target.value; pintaTorneig(); } });
  const inMinuts = el('input', { type: 'number', min: 0, max: 120, value: F.minuts, placeholder: T('Sense'), inputmode: 'numeric', onchange: e => { F.minuts = e.target.value; } });

  let resum = '';
  if (prou) {
    const juguen = parelles ? Math.min(pistes, Math.floor(unitats / 2)) * 2 : Math.min(pistes, Math.floor(n / 4)) * 4;
    const descansen = parelles ? (unitats - juguen) : n - juguen;
    resum = parelles
      ? T('{n} parelles · {p} pistes · {r} partits', { n: unitats, p: Math.min(pistes, Math.floor(unitats / 2)), r: unitats * (unitats - 1) / 2 })
      : T('{n} jugadors · {p} pistes · {r} rondes', { n, p: Math.min(pistes, Math.floor(n / 4)), r: rondes });
    if (descansen > 0) resum += ' · ' + (parelles ? T('descansen {d} parelles per ronda', { d: descansen }) : T('descansen {d} per ronda', { d: descansen }));
    if (F.mode === 'americana' && n % 4 === 0 && rondes === n - 1 && juguen === n) resum += ' · ' + T('tothom fa parella amb tothom un cop');
  }
  // descansos justos: avisa abans de començar si uns faran menys partits que els altres
  let avisDesc = null;
  if (prou && !parelles) {
    const rp = P.repartiment(n, Math.min(pistes, Math.floor(n / 4)), rondes);
    if (rp.menys) avisDesc = el('div', { class: 'avis-desc' }, ic('info'),
      el('div', {}, el('p', {}, T('Amb {r} rondes, {k} jugadors faran un partit menys ({a} en lloc de {b}).', { r: rondes, k: rp.menys, a: rp.partitsMax - 1, b: rp.partitsMax })),
        rp.igual.length ? el('div', { class: 'fila', style: 'gap:8px;margin-top:8px;flex-wrap:wrap' }, el('small', {}, T('Perquè tothom jugui igual:')),
          rp.igual.map(r => el('button', { type: 'button', class: 'xip-tria', onclick: () => { F.rondes = String(r); pintaTorneig(); } }, T('{n} rondes', { n: r })))) : null,
        el('small', { class: 'gris', style: 'display:block;margin-top:6px' }, T('Si no, a la classificació podreu mirar els punts per partit.'))));
  }

  return el('div', { class: 'form-torneig' }, el('div', { class: 'ft-col' },
    el('h2', {}, T('Torneig nou')),
    el('div', { class: 'targeta' }, segs, el('p', { class: 'ajuda', style: 'margin:10px 0 0' }, expl)),
    el('h2', {}, T('Qui juga'), n ? el('span', { class: 'compte' }, String(n)) : null),
    el('div', { class: 'targeta' },
      D.jugadors.length ? xips : el('p', { class: 'ajuda' }, T('Escriu els noms dels qui juguen. Es guarden per a la propera vegada.')),
      el('div', { class: 'fila', style: 'margin-top:10px' }, nouNom, boto(T('Afegeix'), 'mes', afegeix, 'sec')),
      parelles && n ? el('div', { class: 'fila', style: 'margin-top:12px;justify-content:space-between' },
        el('span', { class: 'etiq', style: 'margin:0' }, T('Parelles')),
        boto(T('Barreja'), 'barreja', () => { F.sel = P.barreja(F.sel, Math.random); pintaTorneig(); }, 'sec petit')) : null,
      previParelles,
      mixta && n ? triaGrups(F.sel, pintaTorneig) : null,
      parelles && n % 2 ?el('p', { class: 'ajuda petit', style: 'margin:8px 0 0' }, T('Falta un jugador per completar la darrera parella.')) : null)),
    el('div', { class: 'ft-col' },
    el('h2', {}, T('Com es juga')),
    el('div', { class: 'targeta' },
      el('div', { class: 'camps' },
        camp(T('Punts per partit'), inPunts, F.punts ? T('Es juga fins que les dues parelles sumen {p}', { p: F.punts }) : T('0 = a temps: s\'apunta el que hagi fet cadascú')),
        camp(T('Pistes'), inPistes),
        inRondes ? camp(T('Rondes'), inRondes) : null,
        camp(T('Minuts per ronda'), inMinuts, T('Compte enrere amb avís'))),
      camp(T('Nom del torneig'), nomT)),
    resum ? el('p', { class: 'resum' }, resum) : null,
    avisDesc,
    boto(T('Comença el torneig'), 'torneig', comencaTorneig, 'gran ample' + (prou ? '' : ' desactivat')),
    !prou ? el('p', { class: 'ajuda centre petit', style: 'margin-top:8px' }, parelles ? T('Calen almenys 2 parelles completes.') : n >= 4 && mixta ? T('A la mixta hi ha d\'haver els mateixos jugadors a cada grup.') : T('Calen almenys 4 jugadors.')) : null),
  );

  function comencaTorneig() {
    if (!prou) return;
    const t = { id: nouId(), nom: F.nom.trim() || (T(MODES[F.mode]) + ' ' + dataCurta(Date.now())), data: Date.now(), mode: F.mode, punts: F.punts,
      pistes, rondesTotal: rondes, ids: F.sel.slice(), parelles: null, rondes: [], acabat: false, comptaNivell: true, llavor: Math.floor(Math.random() * 1e9),
      minuts: Math.max(0, Math.min(120, +F.minuts || 0)), crono: null };
    if (F.mode === 'americana') t.rondes = P.americana(t.ids, { pistes, rondes, llavor: t.llavor });
    else if (mixta) { t.grup = Object.fromEntries(t.ids.map(id => [id, grupDe(id)])); t.rondes = P.americana(t.ids, { pistes, rondes, llavor: t.llavor, grup: t.grup }); }
    else if (dinamic(t)) { const nv = nivells(); const niv = Object.fromEntries(t.ids.map(id => [id, nv.jugadors[id]?.elo || 0])); t.rondes = [ronda1(t, t.ids, niv)]; }
    else { t.parelles = []; for (let i = 0; i + 1 < t.ids.length; i += 2) t.parelles.push([t.ids[i], t.ids[i + 1]]); t.rondes = P.lliga(t.parelles, { pistes }); t.rondesTotal = t.rondes.length; }
    D.tornejos.push(t); D.actiu = t.id; desa();
    F.nom = ''; F.rondes = '';
    vistaT = 'rondes';
    pintaTorneig();
    window.scrollTo(0, 0);
  }
}

let vistaT = 'rondes';
const complet = p => p.pa !== null && p.pb !== null && p.pa !== '' && p.pb !== '';
// partits fets i partits que hi haurà en total (a la mexicana i al rei de la pista, les rondes que falten encara no existeixen)
function compte(t) {
  const fets = t.rondes.reduce((s, r) => s + r.partits.filter(complet).length, 0);
  const nr = normals(t);
  let total = t.rondes.reduce((s, r) => s + r.partits.length, 0);
  if (dinamic(t)) total += Math.max(0, t.rondesTotal - nr.length) * (nr[nr.length - 1]?.partits.length || 0);
  return { fets, total };
}
function torneigActiu(t) {
  const { fets, total } = compte(t);
  const segs = el('div', { class: 'segments' }, [['rondes', T('Partits')], ['classif', T('Classificació')]].map(([k, tx]) =>
    el('button', { class: vistaT === k ? 'on' : '', type: 'button', onclick: () => { vistaT = k; pintaTorneig(); } }, tx)));
  const cap = el('div', { class: 'cap-torneig' },
    el('div', { class: 'ct-titol' },
      el('div', { class: 'cos' }, el('h3', {}, t.nom), el('small', {}, T(MODES[t.mode]) + ' · ' + (t.punts ? T('a {p} punts', { p: t.punts }) : T('a temps')) + ' · ' + T('{n} pistes', { n: t.pistes }))),
      el('div', { class: 'ct-progres' }, el('b', { id: 'progres' }, fets + '/' + total), el('small', {}, T('partits')))),
    el('div', { class: 'barra' }, el('i', { id: 'barra-progres', style: `width:${total ? 100 * fets / total : 0}%` })));
  return el('div', {}, cap, t.minuts ? cronoRonda(t) : null, segs, vistaT === 'rondes' ? rondesTorneig(t) : classifTorneig(t, true));
}

// compte enrere per ronda (pistes llogades per hores): sobreviu a tancar l'app perquè desa l'hora d'inici
let cronoInt = null;
function cronoRonda(t) {
  const total = t.minuts * 60000;
  const queda = () => { const c = t.crono; if (!c) return total; return total - c.fet - (c.inici ? Date.now() - c.inici : 0); };
  const xifra = el('b', { class: 'crono-xifra num' });
  const boto1 = el('button', { class: 'b petit', type: 'button' });
  const caixa = el('div', { class: 'crono' }, el('div', { class: 'cos' }, el('small', {}, T('Temps de ronda')), xifra), boto1,
    el('button', { class: 'boto-ic', type: 'button', 'aria-label': T('Torna a començar'), title: T('Torna a començar'), onclick: () => { t.crono = null; desa(); pinta(); } }, ic('desfes')));
  let avisat = false;
  const pinta = () => {
    const q = queda(), enMarxa = !!t.crono?.inici;
    const s = Math.ceil(Math.max(0, q) / 1000);
    xifra.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    caixa.classList.toggle('acabat', q <= 0); caixa.classList.toggle('poc', q > 0 && q <= 60000 && enMarxa);
    boto1.replaceChildren(ic(enMarxa ? 'pausa' : 'play'), el('span', {}, enMarxa ? T('Atura') : t.crono ? T('Continua') : T('Engega')));
    if (q <= 0 && enMarxa && !avisat) { avisat = true; t.crono = { fet: total, inici: null }; desa(); xiulet(); pinta(); }
  };
  boto1.onclick = () => {
    const c = t.crono || { fet: 0, inici: null };
    if (queda() <= 0) { t.crono = { fet: 0, inici: Date.now() }; avisat = false; }
    else if (c.inici) t.crono = { fet: c.fet + Date.now() - c.inici, inici: null };
    else t.crono = { fet: c.fet, inici: Date.now() };
    desa(); pinta();
  };
  pinta();
  clearInterval(cronoInt);
  cronoInt = setInterval(() => { if (!caixa.isConnected) { clearInterval(cronoInt); return; } pinta(); }, 500);
  return caixa;
}
// tres tocs de xiulet (sense fitxers d'àudio) i vibració
function xiulet() {
  if (navigator.vibrate) navigator.vibrate([400, 150, 400, 150, 700]);
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    [0, .45, .9].forEach((d, i) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'square'; o.frequency.value = i === 2 ? 1320 : 1760;
      g.gain.setValueAtTime(0, ac.currentTime + d); g.gain.linearRampToValueAtTime(.18, ac.currentTime + d + .02);
      g.gain.setValueAtTime(.18, ac.currentTime + d + (i === 2 ? .6 : .3)); g.gain.linearRampToValueAtTime(0, ac.currentTime + d + (i === 2 ? .65 : .35));
      o.connect(g).connect(ac.destination); o.start(ac.currentTime + d); o.stop(ac.currentTime + d + .7);
    });
    setTimeout(() => ac.close(), 2000);
  } catch (e) { /* sense àudio */ }
}

function rondesTorneig(t) {
  const caixa = el('div', { class: 'rondes' });
  const camp = campions(t);
  if (camp) caixa.append(el('div', { class: 'targeta campions' }, ic('torneig'), el('div', {}, el('small', {}, T('Guanyen la final')), el('b', {}, parella(camp)))));
  let num = 0;
  t.rondes.forEach((r, ri) => {
    const fet = r.partits.every(complet);
    const titol = r.fase === 'semis' ? T('Semifinals') : r.fase === 'final' ? T('Final') : T('Ronda {n}', { n: ++num });
    caixa.append(el('div', { class: 'targeta ronda' + (fet ? ' feta' : '') + (r.fase ? ' fase' : '') },
      el('div', { class: 'ronda-cap' }, el('b', {}, titol, !r.fase && diaRonda(t, ri) ? el('small', { class: 'ronda-dia' }, diaRonda(t, ri).toLocaleDateString(L, { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ' + t.calendari.hora) : null), el('span', { class: 'ronda-estat' }, ic('fet'), el('span', {}, estatRonda(t, ri)))),
      r.partits.map(p => partitFila(t, p)),
      r.descansen.length ? el('p', { class: 'descansen' }, T('Descansen: {n}', { n: r.descansen.map(nom).join(', ') })) : null));
  });
  const nr = normals(t);
  if (dinamic(t) && nr.length < t.rondesTotal && !t.rondes.some(r => r.fase)) {
    const llest = nr[nr.length - 1].partits.every(complet);
    caixa.append(boto(T('Fes la ronda {n} de {t}', { n: nr.length + 1, t: t.rondesTotal }), 'barreja', () => {
      if (!t.rondes[t.rondes.length - 1].partits.every(complet)) { avis(T('Primer apunta tots els resultats de la ronda.')); return; }
      t.rondes.push(ronda1(t, t.ids)); desa(); pintaTorneig();
      setTimeout(() => document.querySelectorAll('.ronda')[t.rondes.length - 1]?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    }, 'gran ample' + (llest ? '' : ' sec')));
  } else if (!camp) {
    // fase final: quan s'han jugat totes les rondes
    const semis = t.rondes.find(r => r.fase === 'semis'), fin = t.rondes.find(r => r.fase === 'final');
    const totes = nr.every(r => r.partits.every(complet));
    const pot = !fin && (semis ? semis.partits.every(complet) : totes && (t.mode === 'parelles' ? t.parelles.length >= 2 : t.ids.length >= 4));
    if (pot) caixa.append(boto(semis ? T('Fes la final') : t.mode === 'parelles' && t.parelles.length >= 4 ? T('Fes les semifinals') : T('Fes la final'), 'torneig', () => {
      let r;
      if (semis) { r = P.finalDeSemis(semis); if (!r) { avis(T('Les semifinals no poden acabar en empat.')); return; } }
      else {
        const cl = filesClassif(t);
        r = P.faseFinal(cl.map(f => (t.mode === 'parelles' ? f.id.split('+') : f.id)), t.mode);
      }
      if (!r) return;
      t.rondes.push(r); desa(); pintaTorneig();
      setTimeout(() => document.querySelectorAll('.ronda')[t.rondes.length - 1]?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    }, 'gran ample sec boto-final'));
  }
  const nadiu = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  caixa.append(el('div', { class: 'botons' },
    boto(T('Acaba el torneig'), 'torneig', async () => {
      const falten = t.rondes.reduce((s, r) => s + r.partits.filter(p => !complet(p)).length, 0);
      const cos = el('div', {},
        falten ? el('p', { class: 'ajuda' }, T('Encara falten {n} resultats. Els partits sense resultat no compten.', { n: falten })) : null,
        el('label', { class: 'check' }, el('input', { type: 'checkbox', checked: true, id: 'compta-nivell' }), el('span', {}, T('Compta per al nivell dels jugadors'))));
      const ok = await dialeg(T('Acaba el torneig'), cos, [[T('Cancel·la'), false], [T('Acaba'), () => ({ compta: cos.querySelector('#compta-nivell').checked })]]);
      if (!ok) return;
      t.acabat = true; t.comptaNivell = ok.compta; D.actiu = null; desa();
      pintaTorneig();
      obreTorneig(t, true);
    }),
    t.mode !== 'parelles' ? boto(T('Jugadors'), 'persona', () => canviaJugadors(t), 'sec') : null,
    boto(T('Comparteix'), 'comparteix', () => menuComparteix(t), 'sec'),
    boto(T('Pantalla gran'), 'marcador', () => modeTV(t), 'sec'),
    !nadiu ? boto(T('Imprimeix'), 'baixa', () => imprimeix(t), 'sec') : null,
    t.mode === 'parelles' ? boto(T('Calendari de la lliga'), 'calendari', () => calendariLliga(t), 'sec') : null,
    boto(T('Esborra'), 'paperera', async () => {
      if (await confirma(T('Esborra el torneig'), T('S\'esborraran tots els resultats de «{n}».', { n: t.nom }), T('Esborra'), true)) {
        D.tornejos = D.tornejos.filter(x => x !== t); D.actiu = null; desa(); pintaTorneig();
      }
    }, 'perill')));
  return caixa;
}
// qui ha guanyat la final (si s'ha jugat)
function campions(t) {
  const f = t.rondes.find(r => r.fase === 'final');
  return f && f.partits[0] ? P.guanyadorPartit(f.partits[0]) : null;
}

// canviar jugadors a mig torneig: algú arriba tard, se'n va o el substitueix un altre
async function canviaJugadors(t) {
  const sel = t.ids.slice();
  const mixta = t.mode === 'mixta';
  const cos = el('div', {});
  const nouNom = el('input', { placeholder: T('Nom del jugador'), maxlength: 30, enterkeyhint: 'done' });
  const afegeix = () => { const j = nouJugador(nouNom.value); nouNom.value = ''; if (j && !sel.includes(j.id)) sel.push(j.id); pinta(); };
  nouNom.onkeydown = e => { if (e.key === 'Enter') afegeix(); };
  const pinta = () => fills(cos, 
    el('p', { class: 'ajuda petit' }, dinamic(t) ? T('Els canvis compten a partir de la ronda següent. Els resultats ja apuntats no es toquen.')
      : T('Les rondes que encara no tenen cap resultat es tornaran a fer amb els jugadors nous. Els resultats ja apuntats no es toquen.')),
    el('div', { class: 'xips' }, D.jugadors.slice().sort((a, b) => a.nom.localeCompare(b.nom, L)).map(j => el('button', { type: 'button', class: 'xip-tria' + (sel.includes(j.id) ? ' on' : ''),
      onclick: () => { const k = sel.indexOf(j.id); if (k >= 0) sel.splice(k, 1); else sel.push(j.id); pinta(); } }, j.nom))),
    el('div', { class: 'fila', style: 'margin-top:10px' }, nouNom, boto(T('Afegeix'), 'mes', afegeix, 'sec')),
    mixta ? triaGrups(sel, pinta) : null,
    el('p', { class: 'resum' }, T('{n} jugadors', { n: sel.length })));
  pinta();
  const ok = await dialeg(T('Jugadors del torneig'), cos, [[T('Cancel·la'), false], [T('Desa'), true]]);
  if (!ok) return;
  const nous = sel.filter(id => jug(id));   // sense els jugadors esborrats
  if (nous.length < 4) { avis(T('Calen almenys 4 jugadors.')); return; }
  if (dinamic(t)) {
    const ult = t.rondes[t.rondes.length - 1];
    // si la ronda en joc encara no té cap resultat, es torna a fer amb la llista nova
    if (ult && !ult.fase && !ult.partits.some(complet)) {
      const nova = ronda1({ ...t, ids: nous }, nous);
      if (!nova) { avis(T('Calen almenys 4 jugadors.')); return; }
      t.rondes[t.rondes.length - 1] = nova;
    }
    t.ids = nous;
  } else {
    let k = t.rondes.length;
    while (k > 0 && !t.rondes[k - 1].fase && !t.rondes[k - 1].partits.some(p => complet(p))) k--;
    const queden = t.rondes.length - k;
    let grup;
    if (mixta) {
      grup = Object.fromEntries(nous.map(id => [id, grupDe(id)]));
      if (nous.filter(id => grup[id] === 'A').length * 2 !== nous.length) { avis(T('A la mixta hi ha d\'haver els mateixos jugadors a cada grup.')); return; }
    }
    const fetes = t.rondes.slice(0, k);
    const noves = queden ? P.americana(nous, { pistes: t.pistes, rondes: queden, llavor: t.llavor + k, grup }) : [];
    if (queden && !noves.length) { avis(T('Calen almenys 4 jugadors.')); return; }
    t.ids = nous; if (mixta) t.grup = grup;
    t.rondes = fetes.concat(noves);
  }
  desa(); pintaTorneig(); avis(T('Jugadors canviats.'));
}
// suplent en un partit concret: canvia qualsevol dels quatre
async function canviaPartit(t, p) {
  const ops = v => el('select', {}, D.jugadors.slice().sort((a, b) => a.nom.localeCompare(b.nom, L)).map(j => el('option', { value: j.id, selected: j.id === v }, j.nom)));
  const s = [...p.a, ...p.b].map(ops);
  const ok = await dialeg(T('Canvia jugadors del partit'), el('div', {},
    el('p', { class: 'ajuda petit' }, T('Per exemple, si algú no pot jugar aquest partit i el substitueix un altre.')),
    el('div', { class: 'etiq' }, T('Parella A')), el('div', { class: 'camps' }, s[0], s[1]),
    el('div', { class: 'etiq', style: 'margin-top:10px' }, T('Parella B')), el('div', { class: 'camps' }, s[2], s[3])), [[T('Cancel·la'), false], [T('Desa'), true]]);
  if (!ok) return;
  const ids = s.map(x => x.value);
  if (new Set(ids).size !== 4) { avis(T('Hi ha un jugador repetit.')); return; }
  const abans = [...p.a, ...p.b];
  p.a = ids.slice(0, 2); p.b = ids.slice(2);
  // qui surt del partit passa a descansar; qui hi entra deixa de descansar
  const r = t.rondes.find(x => x.partits.includes(p));
  if (r) {
    const juguen = new Set(r.partits.flatMap(x => [...x.a, ...x.b]));
    r.descansen = r.descansen.filter(id => !juguen.has(id)).concat(abans.filter(id => !juguen.has(id) && t.ids.includes(id) && !r.descansen.includes(id)));
  }
  desa(); pintaTorneig();
}

// el resultat es tria tocant: a punts, en triar el d'una parella el de l'altra surt sol (sense teclat)
function partitFila(t, p) {
  const bA = el('button', { class: 'punts', type: 'button', 'aria-label': T('Punts de {e}', { e: parella(p.a) }) });
  const bB = el('button', { class: 'punts', type: 'button', 'aria-label': T('Punts de {e}', { e: parella(p.b) }) });
  const fila = el('div', { class: 'partit' },
    el('span', { class: 'pista' }, T('Pista {n}', { n: p.pista })),
    el('div', { class: 'equip ea' }, el('span', {}, nom(p.a[0])), el('span', {}, nom(p.a[1]))),
    el('div', { class: 'resultat' }, bA, el('i', {}, '–'), bB),
    el('div', { class: 'equip eb' }, el('span', {}, nom(p.b[0])), el('span', {}, nom(p.b[1]))));
  const marca = () => {
    for (const [b, v] of [[bA, p.pa], [bB, p.pb]]) { b.textContent = v === null || v === undefined || v === '' ? '·' : String(v); b.classList.toggle('buida', b.textContent === '·'); }
    fila.classList.toggle('guanya-a', complet(p) && +p.pa > +p.pb);
    fila.classList.toggle('guanya-b', complet(p) && +p.pb > +p.pa);
  };
  const tria = async k => {
    const jo = k === 'pa' ? p.a : p.b, o = k === 'pa' ? 'pb' : 'pa';
    const max = t.punts || 40;
    const v = await triaPunts(T('Punts de {e}', { e: parella(jo) }), max, p[k], t.punts ? x => `${x}–${t.punts - x}` : null, t.mode !== 'parelles' && !t.acabat);
    if (v === null) return;
    if (v === 'canvia') { canviaPartit(t, p); return; }
    const abans = rondesAcabades(t);
    if (v === 'buida') { p.pa = null; p.pb = null; }
    else { p[k] = v; if (t.punts && v <= t.punts) p[o] = t.punts - v; }
    desa(); marca(); progres(t);
    // quan s'acaba la darrera ronda o la final, surten els botons nous (fase final, campions)
    if (rondesAcabades(t) !== abans) pintaTorneig();
  };
  bA.onclick = () => tria('pa'); bB.onclick = () => tria('pb');
  marca();
  return fila;
}
const rondesAcabades = t => t.rondes.filter(r => r.partits.every(complet)).length;
async function triaPunts(titol, max, actual, peu, canvia) {
  const hiHa = actual !== null && actual !== undefined && actual !== '';
  const graella = el('div', { class: 'graella-punts' }, Array.from({ length: max + 1 }, (_, i) => el('button', { type: 'button', class: 'gp' + (hiHa && i === +actual ? ' on' : ''),
    onclick: e => e.currentTarget.closest('.dialeg-fons').tanca(i) }, el('b', {}, String(i)), peu ? el('small', {}, peu(i).split('–')[1]) : null)));
  const v = await dialeg(titol, el('div', {}, peu ? el('p', { class: 'ajuda petit' }, T('A sota, els punts que queden per a l\'altra parella.')) : null, graella),
    [hiHa ? [T('Esborra el resultat'), 'buida', 'perill'] : null, canvia ? [T('Canvia jugadors'), 'canvia', 'sec'] : null, [T('Cancel·la'), false]].filter(Boolean));
  return v === false ? null : v;
}
function progres(t) {
  const { fets, total } = compte(t);
  const x = $('#progres'); if (x) x.textContent = fets + '/' + total;
  const b = $('#barra-progres'); if (b) b.style.width = (total ? 100 * fets / total : 0) + '%';
  document.querySelectorAll('.ronda').forEach((d, i) => {
    const r = t.rondes[i]; if (!r) return;
    const fet = r.partits.every(complet);
    d.classList.toggle('feta', fet);
    d.querySelector('.ronda-estat span').textContent = estatRonda(t, i);
  });
}
// «En joc» només la primera ronda sense acabar; les de després, «Pendent»
function estatRonda(t, ri) {
  if (t.rondes[ri].partits.every(complet)) return T('Acabada');
  return t.rondes.findIndex(r => !r.partits.every(complet)) === ri ? T('En joc') : T('Pendent');
}

// a la classificació hi surten els jugadors d'ara i també els qui han jugat i ja no hi són (o han fet de suplents)
function idsClassif(t) {
  const l = t.ids.slice();
  for (const r of t.rondes) if (!r.fase) for (const p of r.partits) if (complet(p)) for (const id of [...p.a, ...p.b]) if (!l.includes(id)) l.push(id);
  return l;
}
function filesClassif(t) {
  const pp = { perPartit: !!t.perPartit && partitsDesiguals(t) };
  return t.mode === 'parelles' ? P.classificacio(t.ids, t.rondes, 'parelles', t.parelles, pp) : P.classificacio(idsClassif(t), t.rondes, 'individual', null, pp);
}
// uns han jugat més partits que els altres (descansos que no surten iguals, partits sense resultat...)
function partitsDesiguals(t) {
  const pj = (t.mode === 'parelles' ? P.classificacio(t.ids, t.rondes, 'parelles', t.parelles) : P.classificacio(idsClassif(t), t.rondes, 'individual')).map(f => f.pj);
  return Math.max(...pj) > 0 && Math.max(...pj) !== Math.min(...pj);
}
const nomFila = (t, f) => (t.mode === 'parelles' ? parella(f.id.split('+')) : nom(f.id));
function classifTorneig(t, ambPodi) {
  const caixa = el('div', {});
  const pinta = () => {
    const desiguals = partitsDesiguals(t), pp = desiguals && !!t.perPartit;
    const cl = filesClassif(t);
    const valor = f => (pp ? T('{p} per partit', { p: nf(f.mitjana, 1) }) : T('{p} punts', { p: f.punts }));
    const podi = ambPodi && cl.some(f => f.pj) ? el('div', { class: 'podi' }, [1, 0, 2].map(i => cl[i] ? el('div', { class: 'grao g' + (i + 1) },
      t.mode === 'parelles' ? el('div', { class: 'inicial' }, String(i + 1)) : avatar(jug(cl[i].id)),
      el('b', {}, nomFila(t, cl[i])), el('small', {}, valor(cl[i])), el('div', { class: 'peana' }, String(i + 1))) : el('div'))) : null;
    const tria = desiguals ? el('div', { class: 'classif-tria' },
      el('small', { class: 'gris' }, T('No tothom ha jugat els mateixos partits. Ordena per:')),
      el('div', { class: 'segments' }, [[false, T('Punts totals')], [true, T('Punts per partit')]].map(([v, tx]) =>
        el('button', { type: 'button', class: pp === v ? 'on' : '', onclick: () => { t.perPartit = v; desa(); pinta(); } }, tx)))) : null;
    const dif = f => f.punts - f.contra;
    fills(caixa, tria, podi,
      el('div', { class: 'taula-emb' }, el('table', { class: 'taula' },
        el('thead', {}, el('tr', {}, el('th', {}, '#'), el('th', {}, t.mode === 'parelles' ? T('Parella') : T('Jugador')),
          el('th', { title: T('Partits jugats') }, T('PJ')), el('th', { title: T('Partits guanyats') }, T('PG')), el('th', {}, T('Punts')),
          pp ? el('th', { title: T('Punts per partit') }, T('Mitj.')) : null, el('th', { title: T('Diferència') }, '+/−'))),
        el('tbody', {}, cl.map((f, i) => el('tr', { class: i === 0 && f.pj ? 'primer' : '' },
          el('td', { class: 'pos' }, String(i + 1)), el('td', { class: 'nom' }, nomFila(t, f)), el('td', {}, String(f.pj)), el('td', {}, String(f.pg)),
          el('td', {}, pp ? String(f.punts) : el('b', {}, String(f.punts))), pp ? el('td', {}, el('b', {}, nf(f.mitjana, 1))) : null,
          el('td', { class: dif(f) > 0 ? 'puja' : dif(f) < 0 ? 'baixa' : '' }, (dif(f) > 0 ? '+' : '') + dif(f))))))));
  };
  pinta();
  return caixa;
}
function comparteixClassif(t) {
  const cl = filesClassif(t), pp = !!t.perPartit && partitsDesiguals(t);
  const text = t.nom + ' · ' + T(MODES[t.mode]) + '\n' + (campions(t) ? T('Guanyen la final') + ': ' + parella(campions(t)) + '\n' : '') + T('Classificació') + (pp ? ' (' + T('Punts per partit').toLowerCase() + ')' : '') + ':\n' +
    cl.map((f, i) => `${i + 1}. ${nomFila(t, f)} — ${pp ? T('{p} per partit', { p: nf(f.mitjana, 1) }) : T('{p} punts', { p: f.punts })} (${f.pg}/${f.pj})`).join('\n') + '\n\nXoriguer Pàdel';
  comparteix(t.nom, text);
}
// qui més ha pujat de nivell en aquest torneig (si compta per al nivell)
function mvp(t) {
  if (!t.acabat || t.comptaNivell === false) return null;
  const nv = nivells(), suma = {};
  nv.partits.filter(p => String(p.id).startsWith(t.id + '-')).forEach(p => { for (const id in p.canvis) suma[id] = (suma[id] || 0) + p.canvis[id]; });
  const millor = Object.entries(suma).filter(([id]) => jug(id)).sort((a, b) => b[1] - a[1])[0];
  if (!millor || millor[1] <= 0) return null;
  return el('p', { class: 'mvp' }, ic('amunt'), el('span', {}, T('Qui més ha pujat: {n}', { n: nom(millor[0]) }) + ' ', el('b', { class: 'puja' }, signe(millor[1] / 200, 2))));
}
function obreTorneig(t, nou) {
  dialeg(nou ? T('Torneig acabat') : t.nom, el('div', {},
    el('p', { class: 'ajuda' }, data(t.data) + ' · ' + T(MODES[t.mode]) + (t.comptaNivell === false ? ' · ' + T('no compta per al nivell') : '')),
    campions(t) ? el('div', { class: 'targeta campions' }, ic('torneig'), el('div', {}, el('small', {}, T('Guanyen la final')), el('b', {}, parella(campions(t))))) : null,
    mvp(t),
    classifTorneig(t, true)),
  [[T('Esborra'), 'esborra', 'perill'], [T('Reobre'), 'reobre', 'sec'], [T('Comparteix'), 'comparteix', 'sec'], [T('Tanca'), null]]).then(async r => {
    if (r === 'comparteix') menuComparteix(t);
    if (r === 'reobre') {
      // per corregir un resultat: el torneig torna a estar en joc (i deixa de comptar per al nivell fins que s'acabi)
      if (D.tornejos.some(x => x.id === D.actiu && !x.acabat)) { avis(T('Primer acaba el torneig que està en joc.')); return; }
      t.acabat = false; D.actiu = t.id; vistaT = 'rondes'; desa(); mostra('torneig');
      avis(T('Torneig reobert: toca un resultat per corregir-lo.'));
    }
    if (r === 'esborra' && await confirma(T('Esborra el torneig'), T('S\'esborraran tots els resultats de «{n}».', { n: t.nom }), T('Esborra'), true)) {
      D.tornejos = D.tornejos.filter(x => x !== t); desa(); pintaTorneig();
    }
  });
}
function anteriors() {
  const l = D.tornejos.filter(t => t.acabat).sort((a, b) => b.data - a.data);
  // tornejos sense acabar que no són el que està en joc (importats o deixats per un altre): es poden reprendre
  const pausa = D.tornejos.filter(t => !t.acabat && t.id !== D.actiu).sort((a, b) => b.data - a.data);
  if (!l.length && !pausa.length) return el('div');
  return el('div', {},
    pausa.length ? el('h2', {}, T('En pausa')) : null,
    pausa.length ? el('div', { class: 'llista' }, pausa.map(t => el('div', { class: 'item clic', onclick: () => { D.actiu = t.id; vistaT = 'rondes'; desa(); mostra('torneig'); } },
      ic('pausa', 'gris'),
      el('div', { class: 'cos' }, el('b', {}, t.nom), el('small', {}, data(t.data) + ' · ' + T(MODES[t.mode] || 'Americana') + ' · ' + T('{n} jugadors', { n: t.ids.length }))),
      el('span', { class: 'xip blau' }, T('Continua'))))) : null,
    l.length ? el('h2', {}, T('Tornejos acabats')) : null,
    el('div', { class: 'llista' }, l.map(t => {
      const cl = filesClassif(t);
      return el('div', { class: 'item clic', onclick: () => obreTorneig(t) },
        ic('torneig', 'gris'),
        el('div', { class: 'cos' }, el('b', {}, t.nom), el('small', {}, data(t.data) + ' · ' + T(MODES[t.mode]) + ' · ' + T('{n} jugadors', { n: t.ids.length }))),
        campions(t) ? el('span', { class: 'xip taronja' }, parella(campions(t))) : cl[0] ? el('span', { class: 'xip taronja' }, nomFila(t, cl[0])) : null);
    })));
}

// ================================================================== COMPARTIR: text, imatge, enllaç i QR, imprimir, pantalla gran
async function menuComparteix(t) {
  const r = await dialeg(T('Comparteix'), el('div', { class: 'llista menu-comp' },
    [['text', 'comparteix', T('Classificació en text'), T('Per enganxar al grup.')],
      ['imatge', 'camera', T('Classificació en imatge'), T('Llueix més al WhatsApp.')],
      ['enllac', 'puja', T('Enllaç i QR del torneig'), T('Un altre mòbil el pot obrir i continuar, sense compte ni servidor.')]].map(([v, i, tt, sub]) =>
      el('button', { type: 'button', class: 'item clic', onclick: e => e.currentTarget.closest('.dialeg-fons').tanca(v) }, ic(i), el('div', { class: 'cos' }, el('b', {}, tt), el('small', {}, sub))))),
  [[T('Tanca'), false]]);
  if (r === 'text') comparteixClassif(t);
  else if (r === 'imatge') imatgeClassif(t);
  else if (r === 'enllac') enllacTorneig(t);
}
const nomFitxer = t => (t.nom || 'torneig').replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase();
async function comparteixFitxer(blob, nomF, titol) {
  const f = new File([blob], nomF, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: titol }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  baixa(blob, nomF, blob.type);
}
// la classificació dibuixada en una imatge (1080 px d'ample, colors de l'app)
async function imatgeClassif(t) {
  try { await document.fonts.load('800 40px Montserrat'); } catch (e) { /* sense font */ }
  const cl = filesClassif(t).filter(f => f.pj || t.mode === 'parelles'), pp = !!t.perPartit && partitsDesiguals(t);
  const camp = campions(t);
  const W = 1080, fila = 78, cap = camp ? 390 : 300, H = cap + Math.max(1, cl.length) * fila + 130;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, '#24344A'); grad.addColorStop(1, '#1A2533');
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  const TIT = 'Montserrat, system-ui, sans-serif', TXT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  g.fillStyle = '#FFA82E'; g.font = `800 34px ${TIT}`; g.fillText('XORIGUER PÀDEL', 70, 96);
  g.fillStyle = '#F6EFE2'; g.font = `800 60px ${TIT}`;
  let titol = t.nom; while (g.measureText(titol).width > W - 140 && titol.length > 4) titol = titol.slice(0, -2);
  g.fillText(titol === t.nom ? titol : titol + '…', 70, 178);
  g.fillStyle = '#B9B2A5'; g.font = `500 32px ${TXT}`;
  g.fillText(data(t.data) + ' · ' + T(MODES[t.mode]) + (pp ? ' · ' + T('Punts per partit').toLowerCase() : ''), 70, 232);
  let y = 270;
  if (camp) {
    g.fillStyle = '#27354A'; rodo(g, 60, y, W - 120, 92, 18); g.fill();
    g.fillStyle = '#FFA82E'; g.fillRect(60, y, 8, 92);
    g.fillStyle = '#B9B2A5'; g.font = `600 26px ${TXT}`; g.fillText(T('Guanyen la final'), 96, y + 36);
    g.fillStyle = '#F6EFE2'; g.font = `800 34px ${TIT}`; g.fillText(parella(camp), 96, y + 76);
    y += 120;
  }
  cl.forEach((f, i) => {
    const yy = y + i * fila;
    g.fillStyle = i % 2 ? '#24344A' : '#27354A'; rodo(g, 60, yy, W - 120, fila - 8, 14); g.fill();
    g.fillStyle = i < 3 ? '#FFA82E' : '#B9B2A5'; g.font = `800 34px ${TIT}`; g.fillText(String(i + 1), 92, yy + 48);
    g.fillStyle = '#F6EFE2'; g.font = `${i < 3 ? 700 : 500} 34px ${TXT}`;
    let n = nomFila(t, f); while (g.measureText(n).width > 560 && n.length > 4) n = n.slice(0, -2);
    g.fillText(n, 160, yy + 48);
    g.textAlign = 'right';
    g.fillStyle = '#B9B2A5'; g.font = `500 28px ${TXT}`; g.fillText(f.pg + '/' + f.pj, W - 250, yy + 47);
    g.fillStyle = '#F6EFE2'; g.font = `800 36px ${TIT}`; g.fillText(pp ? nf(f.mitjana, 1) : String(f.punts), W - 92, yy + 49);
    g.textAlign = 'left';
  });
  g.fillStyle = '#B9B2A5'; g.font = `500 26px ${TXT}`; g.textAlign = 'right';
  g.fillText(T('PG/PJ') + ' · ' + (pp ? T('Punts per partit') : T('Punts')), W - 70, H - 60);
  g.textAlign = 'left';
  const blob = await new Promise(ok => cv.toBlob(ok, 'image/png'));
  comparteixFitxer(blob, nomFitxer(t) + '.png', t.nom);
}
function rodo(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

// imprimir: totes les rondes per pista i la classificació (fons blanc, per al paper)
function imprimeix(t) {
  document.getElementById('impressio')?.remove();
  let num = 0;
  const res = p => (complet(p) ? p.pa + ' – ' + p.pb : '____ – ____');
  const cl = filesClassif(t);
  const doc = el('div', { id: 'impressio' },
    el('h1', {}, t.nom), el('p', {}, data(t.data) + ' · ' + T(MODES[t.mode]) + ' · ' + (t.punts ? T('a {p} punts', { p: t.punts }) : T('a temps'))),
    el('div', { class: 'imp-rondes' }, t.rondes.map(r => el('div', { class: 'imp-ronda' },
      el('h3', {}, r.fase === 'semis' ? T('Semifinals') : r.fase === 'final' ? T('Final') : T('Ronda {n}', { n: ++num })),
      el('table', {}, el('tbody', {}, r.partits.map(p => el('tr', {}, el('td', { class: 'imp-pista' }, T('Pista {n}', { n: p.pista })),
        el('td', {}, parella(p.a)), el('td', { class: 'imp-res' }, res(p)), el('td', {}, parella(p.b)))))),
      r.descansen.length ? el('p', {}, T('Descansen: {n}', { n: r.descansen.map(nom).join(', ') })) : null))),
    el('h2', {}, T('Classificació')),
    el('table', { class: 'imp-classif' }, el('thead', {}, el('tr', {}, el('th', {}, '#'), el('th', {}, t.mode === 'parelles' ? T('Parella') : T('Jugador')), el('th', {}, T('PJ')), el('th', {}, T('PG')), el('th', {}, T('Punts')))),
      el('tbody', {}, cl.map((f, i) => el('tr', {}, el('td', {}, String(i + 1)), el('td', {}, nomFila(t, f)), el('td', {}, String(f.pj)), el('td', {}, String(f.pg)), el('td', {}, String(f.punts)))))),
    el('p', { class: 'imp-peu' }, 'Xoriguer Pàdel · xoriguer.dev'));
  document.body.append(doc);
  const treu = () => { doc.remove(); window.removeEventListener('afterprint', treu); };
  window.addEventListener('afterprint', treu);
  setTimeout(() => window.print(), 50);
}

// pantalla gran (tele del club, portàtil, tauleta): ronda en joc i classificació, a pantalla completa
function modeTV(t) {
  const fons = el('div', { class: 'tv-mode', role: 'dialog' });
  const tanca = () => { fons.remove(); clearInterval(fons.int); document.removeEventListener('keydown', tecla); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); mantenPantalla(false); };
  const tecla = e => { if (e.key === 'Escape') tanca(); };
  const pinta = () => {
    const ri = t.rondes.findIndex(r => !r.partits.every(complet));
    const idx = ri < 0 ? t.rondes.length - 1 : ri;
    const r = t.rondes[idx];
    const nr = normals(t).indexOf(r);
    const cl = filesClassif(t).slice(0, 10), pp = !!t.perPartit && partitsDesiguals(t);
    const camp = campions(t);
    fills(fons, 
      el('div', { class: 'tvm-cap' }, el('div', {}, el('small', {}, 'XORIGUER PÀDEL'), el('h2', {}, t.nom)),
        el('button', { class: 'boto-ic', type: 'button', 'aria-label': T('Tanca'), onclick: tanca }, ic('tanca'))),
      el('div', { class: 'tvm-cos' },
        el('div', { class: 'tvm-ronda' },
          camp ? el('div', { class: 'tvm-campions' }, el('small', {}, T('Guanyen la final')), el('b', {}, parella(camp))) : null,
          r ? el('h3', {}, r.fase === 'semis' ? T('Semifinals') : r.fase === 'final' ? T('Final') : T('Ronda {n}', { n: nr + 1 }) + (dinamic(t) ? '' : ' / ' + normals(t).length)) : null,
          r ? r.partits.map(p => el('div', { class: 'tvm-partit' + (complet(p) ? ' fet' : '') }, el('span', { class: 'tvm-pista' }, T('Pista {n}', { n: p.pista })),
            el('b', {}, parella(p.a)), el('span', { class: 'tvm-res' }, complet(p) ? p.pa + ' – ' + p.pb : T('vs')), el('b', {}, parella(p.b)))) : null,
          r && r.descansen.length ? el('p', { class: 'tvm-desc' }, T('Descansen: {n}', { n: r.descansen.map(nom).join(', ') })) : null),
        el('div', { class: 'tvm-classif' }, el('h3', {}, T('Classificació')),
          cl.map((f, i) => el('div', { class: 'tvm-fila' + (i < 3 ? ' tvm-podi' : '') }, el('span', {}, String(i + 1)), el('b', {}, nomFila(t, f)),
            el('span', { class: 'tvm-punts' }, pp ? nf(f.mitjana, 1) : String(f.punts)))))));
  };
  pinta();
  fons.int = setInterval(() => { if (!fons.isConnected) { clearInterval(fons.int); return; } pinta(); }, 3000);
  document.addEventListener('keydown', tecla);
  document.body.append(fons);
  fons.requestFullscreen?.().catch(() => {});
  mantenPantalla(true);
}

// ---------------------------------------------------------------- enllaç i QR: el torneig va dins de l'enllaç (comprimit), sense servidor
const WEB = /(^|\.)xoriguer\.dev$|xorigu3r\.github\.io$/.test(location.hostname) && location.protocol === 'https:' ? location.origin + location.pathname : 'https://xoriguer.dev/xoriguer-padel/';
const b64u = bytes => { let s = ''; bytes.forEach(b => { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const desb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
// màx: un enllaç de 300 KB descomprimia fins a 1 GB (penjava la pestanya); un torneig real no arriba a 1 MB
const MAX_ENLLAC = 4e6;
async function flux(bytes, Classe, max) {
  // a trossos de 4 KB: un tros comprimit de 64 KB ja es podia fer 64 MB abans de poder-lo tallar
  const z = new Classe('deflate-raw'), w = z.writable.getWriter(), r = z.readable.getReader();
  (async () => { for (let i = 0; i < bytes.length; i += 4096) await w.write(bytes.subarray(i, i + 4096)); await w.close(); })().catch(() => {});
  const trossos = []; let n = 0;
  for (;;) {
    const { done, value } = await r.read(); if (done) break;
    n += value.length; if (max && n > max) { r.cancel().catch(() => {}); w.abort().catch(() => {}); throw new Error('massa gran'); }
    trossos.push(value);
  }
  const out = new Uint8Array(n); let k = 0; for (const x of trossos) { out.set(x, k); k += x.length; }
  return out;
}
async function codifica(t) {
  const jj = [];
  const ix = id => { let k = jj.indexOf(id); if (k < 0) { jj.push(id); k = jj.length - 1; } return k; };
  t.ids.forEach(ix);
  const o = { v: 1, id: t.id, n: t.nom, d: t.data, m: t.mode, pu: t.punts, pi: t.pistes, rt: t.rondesTotal, mi: t.minuts || 0,
    ids: t.ids.map(ix), pa: t.parelles ? t.parelles.map(p => p.map(ix)) : null, g: t.grup ? t.ids.map(id => (t.grup[id] === 'B' ? 1 : 0)) : null, ac: t.acabat ? 1 : 0,
    r: t.rondes.map(r => [r.partits.map(p => [p.pista, ...p.a.map(ix), ...p.b.map(ix), p.pa ?? -1, p.pb ?? -1]), r.descansen.map(ix), r.fase || 0]) };
  o.j = jj.map(id => [nom(id), +(jug(id)?.nivellInicial ?? 3)]);
  const txt = new TextEncoder().encode(JSON.stringify(o));
  if (window.CompressionStream) { try { return 'z' + b64u(await flux(txt, CompressionStream)); } catch (e) { /* sense compressió */ } }
  return 'j' + b64u(txt);
}
async function descodifica(c) {
  c = String(c || '').trim();
  const m = c.match(/[#&?]t=([A-Za-z0-9_-]+)/); if (m) c = m[1];
  const bytes = desb64u(c.slice(1));
  const txt = c[0] === 'z' ? await flux(bytes, DecompressionStream, MAX_ENLLAC) : bytes;
  if (txt.length > MAX_ENLLAC) throw new Error('massa gran');
  const o = JSON.parse(new TextDecoder().decode(txt));
  if (!o || o.v !== 1 || !Array.isArray(o.r)) throw new Error('format');
  return o;
}
async function enllacTorneig(t) {
  const url = WEB + '#t=' + await codifica(t);
  const cos = el('div', { class: 'enllac-torneig' },
    el('p', { class: 'ajuda petit' }, T('Qui obri l\'enllaç o escanegi el QR veurà el torneig tal com està ara i el podrà continuar al seu mòbil. Si després hi ha resultats nous, torna a compartir-lo.')));
  try {
    const q = qrcode(0, 'L'); q.addData(url, 'Byte'); q.make();
    const n = q.getModuleCount(), mida = 8, marge = 4;
    const cv = document.createElement('canvas'); cv.width = cv.height = (n + 2 * marge) * mida;
    const g = cv.getContext('2d'); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#1E2A3B';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect((c + marge) * mida, (r + marge) * mida, mida, mida);
    cos.append(el('div', { class: 'qr-caixa' }, cv));
  } catch (e) { cos.append(el('p', { class: 'ajuda petit' }, T('El torneig és massa llarg per a un QR: fes servir l\'enllaç.'))); }
  const r = await dialeg(T('Enllaç i QR del torneig'), cos, [[T('Tanca'), false], [T('Copia l\'enllaç'), 'copia', 'sec'], [T('Envia'), 'envia']]);
  if (r === 'copia' && navigator.clipboard) navigator.clipboard.writeText(url).then(() => avis(T('Enllaç copiat.')), () => {});
  if (r === 'envia') { if (navigator.share) navigator.share({ title: t.nom, url }).catch(() => {}); else if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => avis(T('Enllaç copiat.')), () => {}); }
}
// importa un torneig d'un enllaç: els jugadors es busquen pel nom (si no hi són, es creen)
// comprova un torneig descodificat d'un enllaç: llança un error si no té la forma esperada (un enllaç es pot haver tallat o manipulat)
function validaEnllac(o) {
  const enter = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
  const err = () => { throw new Error('enllaç'); };
  if (!o || typeof o !== 'object' || typeof o.id !== 'string' || !o.id || o.id.length > 40) err();
  if (!Object.prototype.hasOwnProperty.call(MODES, o.m)) err();   // «constructor» o «__proto__» també són «MODES[o.m]»
  if (!Array.isArray(o.j) || o.j.length < 4 || o.j.length > 200) err();
  const noms = new Set();
  for (const x of o.j) {
    if (!Array.isArray(x) || typeof x[0] !== 'string' || !x[0].trim() || x[0].length > 30) err();
    const k = x[0].trim().toLowerCase(); if (noms.has(k)) err(); noms.add(k);
  }
  const N = o.j.length, ix = v => enter(v, 0, N - 1);
  if (!Array.isArray(o.ids) || o.ids.length < 4 || !o.ids.every(ix)) err();
  if (!enter(o.pu ?? 24, 1, 99) || !enter(o.pi ?? 1, 1, 50)) err();
  if (o.rt != null && !enter(o.rt, 0, 200)) err();
  if (o.mi != null && !enter(o.mi, 0, 600)) err();
  if (!Array.isArray(o.r) || o.r.length > 300) err();
  for (const ro of o.r) {
    if (!Array.isArray(ro) || !Array.isArray(ro[0]) || !Array.isArray(ro[1]) || !ro[1].every(ix)) err();
    for (const p of ro[0]) {
      if (!Array.isArray(p) || p.length < 7 || !enter(p[0], 1, 50)) err();
      const q = p.slice(1, 5);
      if (!q.every(ix) || new Set(q).size !== 4) err();
      if (!enter(p[5], -1, 999) || !enter(p[6], -1, 999)) err();
    }
  }
  if (o.pa != null && !(Array.isArray(o.pa) && o.pa.every(x => Array.isArray(x) && x.length === 2 && x.every(ix)))) err();
  if (o.g != null && !(Array.isArray(o.g) && o.g.length === o.ids.length)) err();
  return o;
}
async function importaTorneig(codi) {
  let o;
  try { o = validaEnllac(await descodifica(codi)); } catch (e) { avis(T('Aquest enllaç no és un torneig de Xoriguer Pàdel.')); return; }
  const nom0 = String(o.n || '').slice(0, 40) || T(MODES[o.m]);
  const ja = D.tornejos.find(x => x.id === o.id);
  const ok = await confirma(T('Importa el torneig'), (ja ? T('Ja tens «{n}» en aquest aparell: s\'actualitzarà amb els resultats de l\'enllaç.', { n: nom0 }) : T('«{n}»: {j} jugadors i {r} rondes. Es desarà en aquest aparell.', { n: nom0, j: o.ids.length, r: o.r.length })), T('Importa'));
  if (!ok) return;
  const vell = JSON.stringify(D);
  const ids = o.j.map(([n, nv]) => nouJugador(n, Math.min(7, Math.max(1, Number.isFinite(+nv) ? +nv : 3))).id);
  const t = { id: o.id, nom: nom0, data: Number.isFinite(o.d) ? o.d : Date.now(), mode: o.m, punts: o.pu ?? 24, pistes: o.pi ?? 1, rondesTotal: o.rt, minuts: o.mi, crono: null, llavor: Math.floor(Math.random() * 1e9),
    ids: o.ids.map(i => ids[i]), parelles: o.pa ? o.pa.map(p => p.map(i => ids[i])) : null, acabat: !!o.ac, comptaNivell: true,
    grup: o.g ? Object.fromEntries(o.ids.map((i, k) => [ids[i], o.g[k] ? 'B' : 'A'])) : undefined,
    rondes: o.r.map(([ps, ds, fase]) => ({ partits: ps.map(([pista, a0, a1, b0, b1, pa, pb]) => ({ pista, a: [ids[a0], ids[a1]], b: [ids[b0], ids[b1]], pa: pa < 0 ? null : pa, pb: pb < 0 ? null : pb })),
      descansen: ds.map(i => ids[i]), ...(fase === 'semis' || fase === 'final' ? { fase } : {}) })) };
  if (ja) {
    t.llavor = ja.llavor; t.calendari = ja.calendari; t.perPartit = ja.perPartit; t.comptaNivell = ja.comptaNivell;
    // barreja: els resultats que aquí ja hi són i l'enllaç encara no té (un enllaç vell) no es perden
    const mateix = (x, y) => [...x.a, ...x.b].join() === [...y.a, ...y.b].join();
    ja.rondes.forEach((rl, i) => {
      const re = t.rondes[i];
      if (!re) { t.rondes.push(rl); return; }
      re.partits.forEach((p, k) => { const q = rl.partits[k]; if (q && mateix(p, q) && (p.pa === null || p.pb === null) && q.pa !== null && q.pb !== null) { p.pa = q.pa; p.pb = q.pb; } });
    });
    D.tornejos[D.tornejos.indexOf(ja)] = t;
  } else D.tornejos.push(t);
  const altre = D.tornejos.find(x => x.id === D.actiu && !x.acabat && x.id !== t.id);
  if (!t.acabat && altre && await confirma(T('Ja tens un torneig en joc'), T('Vols obrir «{n}» ara? «{a}» quedarà en pausa i el podràs reprendre des de Torneig.', { n: t.nom, a: altre.nom }), T('Obre\'l'))) D.actiu = t.id;
  else if (!t.acabat && !altre) D.actiu = t.id;
  if (!desa()) { D = JSON.parse(vell); return; }
  vistaT = 'rondes'; mostra('torneig'); avis(t.acabat || D.actiu === t.id ? T('Torneig importat.') : T('Torneig importat: és a «En pausa».'));
}
$('#importa-boto').onclick = () => { const v = $('#importa-enllac').value; if (v.trim()) { importaTorneig(v); $('#importa-enllac').value = ''; } };

// ================================================================== MARCADOR
let pantalla = null;
async function mantenPantalla(si) {
  try {
    if (si && !pantalla && navigator.wakeLock) { pantalla = await navigator.wakeLock.request('screen'); pantalla.onrelease = () => { pantalla = null; }; }
    if (!si && pantalla) { await pantalla.release(); pantalla = null; }
  } catch (e) { pantalla = null; }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && vista === 'marcador') mantenPantalla(D.marcador && D.marcador.m.acabat === null); });

const MC = { a: ['', ''], b: ['', ''], sets: 3, puntOr: true, superTB: true };
function pintaMarcador() {
  const v = $('#v-marcador');
  v.replaceChildren(D.marcador ? marcadorViu() : marcadorNou());
}
function marcadorNou() {
  const opcions = sel => el('select', { onchange: e => { sel[0][sel[1]] = e.target.value; pintaMarcador(); } },
    el('option', { value: '' }, T('— Sense nom —')),
    D.jugadors.slice().sort((a, b) => a.nom.localeCompare(b.nom, L)).map(j => el('option', { value: j.id, selected: sel[0][sel[1]] === j.id }, j.nom)));
  const equip = (k, titol) => el('div', { class: 'targeta equip-tria t' + k }, el('b', { class: 'equip-titol' }, titol),
    el('div', { class: 'camps' }, opcions([MC[k], 0]), opcions([MC[k], 1])));
  const seg = (k, ops) => el('div', { class: 'segments' }, ops.map(([v, t]) => el('button', { type: 'button', class: MC[k] === v ? 'on' : '', onclick: () => { MC[k] = v; pintaMarcador(); } }, t)));
  // amb els quatre triats: què s'espera segons el nivell
  const quatre = [...MC.a, ...MC.b];
  let previsio = null;
  if (quatre.every(id => id && jug(id)) && new Set(quatre).size === 4) {
    const e = nivells().jugadors;
    const sim = P.simulaPartit(MC.a, MC.b, Object.fromEntries(quatre.map(id => [id, e[id].elo])), Object.fromEntries(quatre.map(id => [id, e[id].pj])));
    previsio = barraPrevisio(sim.pa, T('Parella A'), T('Parella B'));
    // simulador: què passaria amb el nivell de cadascú si guanya l'una o l'altra
    const rang = (ids, o) => { const v = ids.map(id => +o[id].toFixed(2)); return v[0] === v[1] ? signe(v[0], 2) : signe(Math.min(...v), 2) + ' / ' + signe(Math.max(...v), 2); };
    previsio.append(el('div', { class: 'simula' },
      el('div', {}, el('small', {}, T('Si guanya A')), el('span', { class: 'puja' }, 'A ' + rang(MC.a, sim.siA)), el('span', { class: 'baixa' }, 'B ' + rang(MC.b, sim.siA))),
      el('div', {}, el('small', {}, T('Si guanya B')), el('span', { class: 'baixa' }, 'A ' + rang(MC.a, sim.siB)), el('span', { class: 'puja' }, 'B ' + rang(MC.b, sim.siB)))));
  }
  return el('div', {},
    el('h2', {}, T('Partit nou')),
    equip('a', T('Parella A')), equip('b', T('Parella B')),
    previsio,
    D.jugadors.length >= 4 ? boto(T('Fes parelles equilibrades'), 'balanca', parellesEquilibrades, 'sec ample') : null,
    D.jugadors.length < 4 ? el('p', { class: 'ajuda petit' }, T('Afegeix els jugadors a la pestanya Nivell perquè el partit compti per al seu nivell.')) : null,
    el('h2', {}, T('Format')),
    el('div', { class: 'targeta' },
      seg('sets', [[1, T('1 set')], [3, T('Al millor de 3')]]),
      el('label', { class: 'check', style: 'margin-top:12px' }, el('input', { type: 'checkbox', checked: MC.puntOr, onchange: e => { MC.puntOr = e.target.checked; } }),
        el('span', {}, el('b', {}, T('Punt d\'or')), el('small', { class: 'gris', style: 'display:block' }, T('A 40-40, el punt següent guanya el joc.')))),
      MC.sets === 3 ? el('label', { class: 'check' }, el('input', { type: 'checkbox', checked: MC.superTB, onchange: e => { MC.superTB = e.target.checked; } }),
        el('span', {}, el('b', {}, T('Super tie-break al tercer set')), el('small', { class: 'gris', style: 'display:block' }, T('A 1-1, es juga un tie-break a 10 punts en lloc del set.')))) : null),
    boto(T('Comença el partit'), 'pilota', () => {
      const ids = [...MC.a, ...MC.b].filter(Boolean);
      if (new Set(ids).size !== ids.length) { avis(T('Hi ha un jugador repetit.')); return; }
      D.marcador = { a: MC.a.slice(), b: MC.b.slice(), m: P.nouMarcador({ sets: MC.sets, puntOr: MC.puntOr, superTB: MC.superTB }), hist: [], inici: Date.now() };
      desa(); pintaMarcador(); mantenPantalla(true);
    }, 'gran ample'));
}
// barra amb la probabilitat de guanyar de cada parella (segons el nivell)
function barraPrevisio(pa, ta, tb) {
  const a = Math.round(100 * pa);
  return el('div', { class: 'previsio' },
    el('div', { class: 'pv-text' }, el('span', {}, ta + ' ', el('b', {}, a + '%')), el('small', { class: 'gris' }, T('Segons el nivell')), el('span', {}, el('b', {}, (100 - a) + '%'), ' ' + tb)),
    el('div', { class: 'pv-barra' }, el('i', { style: `width:${a}%` })));
}
// tria 4 jugadors i proposa les parelles més igualades
async function parellesEquilibrades() {
  const tria = [...MC.a, ...MC.b].filter(id => id && jug(id)).filter((id, i, l) => l.indexOf(id) === i).slice(0, 4);
  const e = nivells().jugadors, elo = Object.fromEntries(Object.entries(e).map(([id, x]) => [id, x.elo]));
  const xips = el('div', { class: 'xips' });
  const opcions = el('div', { class: 'llista', style: 'margin-top:14px' });
  const pinta = () => {
    xips.replaceChildren(...D.jugadors.slice().sort((a, b) => a.nom.localeCompare(b.nom, L)).map(j => el('button', { type: 'button', class: 'xip-tria' + (tria.includes(j.id) ? ' on' : ''),
      onclick: () => { const k = tria.indexOf(j.id); if (k >= 0) tria.splice(k, 1); else if (tria.length < 4) tria.push(j.id); else { tria.shift(); tria.push(j.id); } pinta(); } },
    j.nom + ' · ' + nf(e[j.id].nivell, 1))));
    if (tria.length < 4) { opcions.replaceChildren(el('p', { class: 'ajuda petit' }, T('Tria els quatre que juguen ({n} de 4).', { n: tria.length }))); return; }
    opcions.replaceChildren(...P.parellesEquilibrades(tria, elo).map((o, i) => el('button', { type: 'button', class: 'item clic opcio-parelles' + (i === 0 ? ' millor' : ''),
      onclick: e2 => { MC.a = o.a.slice(); MC.b = o.b.slice(); e2.currentTarget.closest('.dialeg-fons').tanca(true); } },
    el('div', { class: 'cos' }, i === 0 ? el('small', { class: 'taronja' }, T('La més igualada')) : null,
      el('b', {}, parella(o.a) + ' – ' + parella(o.b)),
      barraPrevisio(o.pa, '', '')))));
  };
  pinta();
  const r = await dialeg(T('Parelles equilibrades'), el('div', {},
    el('p', { class: 'ajuda petit' }, T('Segons el nivell de cadascú, la probabilitat de guanyar de cada parella. Toca una opció per jugar-la.')), xips, opcions), [[T('Cancel·la'), false]]);
  if (r) pintaMarcador();
}

// ------------------------------------------------------------------ veu: canta el resultat (si el mòbil ho permet)
// a l'APK el WebView no té speechSynthesis: hi ha el TextToSpeech d'Android (XoriguerVeu, eines/XoriguerVeu.java)
const VEU_NATIVA = (() => { try { return !!(window.XoriguerVeu && window.XoriguerVeu.disponible()); } catch (e) { return false; } })();
const VEU = VEU_NATIVA || ('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window);
const LLENGUA_VEU = () => ({ ca: 'ca-ES', es: 'es-ES', fr: 'fr-FR', en: 'en-GB' }[L]);
function callaVeu() {
  try { if (VEU_NATIVA) window.XoriguerVeu.calla(); else if (VEU) window.speechSynthesis.cancel(); } catch (e) { /* res */ }
}
function parla(text) {
  if (!VEU) return;
  if (VEU_NATIVA) { try { window.XoriguerVeu.parla(text, LLENGUA_VEU()); } catch (e) { /* sense veu */ } return; }
  try {
    const s = window.speechSynthesis;
    s.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = LLENGUA_VEU();
    const v = s.getVoices().find(x => x.lang.replace('_', '-').toLowerCase().startsWith(L));
    if (v) u.voice = v;
    u.rate = 1.05;
    s.speak(u);
  } catch (e) { /* sense veu */ }
}
const eqParla = (ids, k) => (ids.every(Boolean) ? parella(ids) : nomEquip(ids, k));
function cantaResultat(M, m0, m1, canvi) {
  const eq = k => eqParla(k ? M.b : M.a, k);
  const aa = (x, y) => T('{a} a {b}', { a: x, b: y });
  const que = P.quePassa(m0, m1);
  let t;
  if (que === 'partit') t = T('Partit. Guanyen {e}.', { e: eq(m1.acabat) }) + ' ' + P.textResultat(m1).replace(/[()[\]]/g, ' ');
  else if (que === 'set') {
    const s = m1.sets[m1.sets.length - 1], k = (s.stb ? s.stb[0] > s.stb[1] : s.a > s.b) ? 0 : 1;
    const [x, y] = s.stb ? s.stb : [s.a, s.b];
    t = T('Set per a {e}.', { e: eq(k) }) + ' ' + aa(Math.max(x, y), Math.min(x, y)) +(P.esSuperTB(m1) ? '. ' + T('Super tie-break') : '');
  } else if (que === 'joc') {
    const k = m1.jocs[0] > m0.jocs[0] ? 0 : 1;
    t = T('Joc per a {e}.', { e: eq(k) }) + ' ' + aa(m1.jocs[k], m1.jocs[1 - k]) + (m1.tb ? '. ' + T('Tie-break') : '');
  } else {
    const s = m1.serveix, ps = m1.punts[s], pr = m1.punts[1 - s];
    const PA = [T('zero'), T('quinze'), T('trenta'), T('quaranta')];
    if (m1.tb || P.esSuperTB(m1)) t = aa(ps, pr);
    else if (ps >= 3 && pr >= 3) t = m1.opc.puntOr ? T('Punt d\'or') : ps === pr ? T('Iguals') : T('Avantatge per a {e}', { e: eq(ps > pr ? s : 1 - s) });
    else t = ps === pr ? T('{p} iguals', { p: PA[ps] }) : PA[ps] + ' ' + PA[pr];
  }
  return t + (canvi ? '. ' + T('Canvi de camp') : '');
}
const nomEquip = (ids, k) => (ids.some(Boolean) ? ids.map(id => (id ? nom(id) : '·')).join(' · ') : (k ? T('Parella B') : T('Parella A')));
function marcadorViu() {
  const M = D.marcador, m = M.m;
  const sg = P.setsGuanyats(m);
  const stb = P.esSuperTB(m);
  const estat = m.acabat !== null ? null : stb ? T('Super tie-break') : m.tb ? T('Tie-break') : P.puntOrEnJoc(m) ? T('Punt d\'or') : null;
  // marcador de televisió: una fila per parella, una columna per set i el punt en joc a la dreta
  const enJoc = m.acabat === null;
  const fila = k => {
    const ids = k ? M.b : M.a;
    const setsFets = m.sets.map(s => {
      const guanya = s.stb ? (s.stb[k] > s.stb[1 - k]) : ((k ? s.b : s.a) > (k ? s.a : s.b));
      return el('td', { class: 'tv-set' + (guanya ? ' guanya' : '') }, String(s.stb ? s.stb[k] : (k ? s.b : s.a)),
        s.tb !== undefined && !guanya ? el('sup', {}, String(s.tb)) : null);
    });
    return el('tr', { class: 'tv-fila t' + k + (m.acabat === k ? ' guanyador' : '') },
      el('td', { class: 'tv-serveix' }, enJoc && m.serveix === k ? el('i', { title: T('Serveix') }) : null),
      el('td', { class: 'tv-nom' }, nomEquip(ids, k)),
      setsFets,
      enJoc && !stb ? el('td', { class: 'tv-set actual' }, String(m.jocs[k])) : null,
      enJoc ? el('td', { class: 'tv-punt' }, P.textPunts(m, k)) : null);
  };
  const tauler = el('div', { class: 'tv' },
    el('div', { class: 'tv-cap' }, el('span', {}, m.opc.sets === 1 ? T('1 set') : T('Al millor de 3')), estat ? el('span', { class: 'tv-estat' }, estat) : null),
    el('table', {}, el('tbody', {}, fila(0), fila(1))));
  const punt = k => el('button', { class: 'tocar t' + k, type: 'button', disabled: !enJoc,
    onclick: () => {
      M.hist.push(m); if (M.hist.length > 400) M.hist.shift();
      const m1 = P.punt(m, k), canvi = P.canviCamp(m, m1);
      M.m = m1; desa(); pintaMarcador();
      if (D.veu) parla(cantaResultat(M, m, m1, canvi));
      if (canvi) { avis(T('Canvi de camp')); if (navigator.vibrate) navigator.vibrate([120, 80, 120]); } else if (navigator.vibrate) navigator.vibrate(18);
    } },
  el('small', {}, T('Punt per a')), el('b', {}, nomEquip(k ? M.b : M.a, k)));
  const final = m.acabat !== null ? el('div', { class: 'targeta destaca final' },
    el('h3', {}, T('Guanyen {e}', { e: nomEquip(m.acabat ? M.b : M.a, m.acabat) })),
    el('p', { class: 'resultat-final' }, P.textResultat(m)),
    (() => {
      const tots = [...M.a, ...M.b].every(Boolean);
      return el('div', {},
        tots ? el('p', { class: 'ajuda petit' }, T('Es desarà al nivell dels quatre jugadors.')) : el('p', { class: 'ajuda petit' }, T('Per comptar per al nivell, cal triar els quatre jugadors.')),
        el('div', { class: 'botons' },
          boto(T('Desa el partit'), 'baixa', () => {
            if (tots) D.partits.push({ id: nouId(), data: Date.now(), a: M.a.slice(), b: M.b.slice(), fa: P.fetMarcador(m), resultat: P.textResultat(m), sets: true });
            D.marcador = null; desa(); avis(tots ? T('Partit desat. Mira el nivell nou a la pestanya Nivell.') : T('Partit acabat.')); pintaMarcador(); mantenPantalla(false);
          }),
          boto(T('Descarta'), null, () => { D.marcador = null; desa(); pintaMarcador(); mantenPantalla(false); }, 'sec')));
    })()) : null;
  return el('div', { class: 'marcador' },
    tauler, final, enJoc ? el('div', { class: 'tocars' }, punt(0), punt(1)) : null,
    el('div', { class: 'botons m-botons' },
      boto(T('Desfés'), 'desfes', () => { if (!M.hist.length) return; M.m = M.hist.pop(); desa(); pintaMarcador(); }, 'sec' + (M.hist.length ? '' : ' desactivat')),
      VEU && enJoc ? boto(D.veu ? T('Veu activada') : T('Veu apagada'), D.veu ? 'veu' : 'muda', () => {
        D.veu = !D.veu; desa(); pintaMarcador();
        if (D.veu) parla(T('Cantaré el resultat després de cada punt.'));
        else callaVeu();
      }, 'sec boto-veu' + (D.veu ? ' on' : '')) : null,
      m.acabat === null ? boto(T('Abandona'), 'tanca', async () => {
        if (await confirma(T('Abandona el partit'), T('El partit no es desarà.'), T('Abandona'), true)) { D.marcador = null; desa(); pintaMarcador(); mantenPantalla(false); }
      }, 'sec') : null));
}

// ================================================================== NIVELL
function pintaRanquing() {
  const v = $('#v-ranquing');
  const nv = nivells();
  const llista = D.jugadors.map(j => ({ j, ...nv.jugadors[j.id] })).sort((a, b) => b.elo - a.elo);
  const nouNom = el('input', { placeholder: T('Nom del jugador'), maxlength: 30, enterkeyhint: 'done' });
  const nouNiv = selNivell(3);
  const afegeix = () => { if (!nouNom.value.trim()) return; nouJugador(nouNom.value, +nouNiv.value); pintaRanquing(); };
  nouNom.onkeydown = e => { if (e.key === 'Enter') afegeix(); };
  const partits = nv.partits.slice().reverse();
  fills(v, 
    el('div', { class: 'fila', style: 'justify-content:space-between;margin-top:22px' }, el('h2', { style: 'margin:0' }, T('Jugadors')),
      D.jugadors.length >= 2 ? boto(T('Estadístiques'), 'ranquing', estadistiquesDialeg, 'sec petit') : null),
    llista.length ? el('div', { class: 'llista ranquing' }, llista.map((r, i) => {
      const ult = r.hist[r.hist.length - 1];
      return el('div', { class: 'item clic', onclick: () => fitxa(r.j) },
        el('span', { class: 'pos' }, String(i + 1)),
        avatar(r.j),
        el('div', { class: 'cos' }, el('b', {}, r.j.nom), el('small', {}, r.pj ? T('{n} partits · {p}% guanyats', { n: r.pj, p: Math.round(100 * r.pg / r.pj) }) : T('Encara no ha jugat'))),
        el('div', { class: 'nivell' }, el('b', {}, nf(r.nivell, 2)), r.pj < 10 ? el('small', { class: 'provisional', title: T('Nivell provisional: fins als 10 partits es mou més de pressa.') }, T('provisional')) : null,
          ult ? el('small', { class: ult.d >= 0 ? 'puja' : 'baixa' }, signe(ult.d / 200, 2)) : null));
    })) : el('div', { class: 'buit' }, ic('persona'), T('Encara no hi ha cap jugador.')),
    el('div', { class: 'targeta', style: 'margin-top:12px' },
      el('div', { class: 'fila' }, nouNom, el('div', { style: 'flex:0 1 190px' }, nouNiv), boto(T('Afegeix'), 'mes', afegeix, 'sec')),
      el('p', { class: 'ajuda petit', style: 'margin:8px 0 0' }, T('El nivell inicial és el punt de partida. Després, el fan pujar o baixar els partits.'))),
    el('details', { class: 'targeta com' }, el('summary', {}, ic('info'), T('Com es calcula el nivell')),
      bloc('nv1', 'Cada parella té el nivell mitjà dels seus dos jugadors. Abans del partit es calcula què s\'espera: si una parella té mig punt més de nivell, s\'espera que faci el 64% dels punts.'),
      bloc('nv2', 'Després es mira què ha passat: en un torneig, la part dels punts que ha fet cada parella (13 de 24 = 54%); amb el marcador, guanyar és el 100% i perdre el 0%.'),
      bloc('nv3', 'El nivell canvia segons la diferència: <b>(fet − esperat) × 0,16</b> els 10 primers partits i <b>× 0,10</b> després. Per això perdre 11-13 contra uns de més nivell pot fer pujar, i guanyar per poc contra uns de menys nivell pot fer baixar.')),
    el('div', { class: 'fila', style: 'justify-content:space-between;margin-top:22px' }, el('h2', { style: 'margin:0' }, T('Partits')),
      D.jugadors.length >= 4 ? boto(T('Apunta un partit'), 'mes', () => apuntaPartit(), 'sec petit') : null),
    partits.length ? el('div', { class: 'llista' }, partits.slice(0, 40).map(p => partitHist(p))) : el('div', { class: 'buit' }, ic('pilota'), T('Els partits del marcador i dels tornejos acabats sortiran aquí.')));
}
function partitHist(p) {
  const canvi = id => el('span', { class: p.canvis[id] >= 0 ? 'puja' : 'baixa' }, nom(id) + ' ' + signe(p.canvis[id] / 200, 2));
  const guanyaA = p.fa > 0.5;
  return el('div', { class: 'item partit-hist' },
    el('div', { class: 'cos' },
      el('div', { class: 'ph-equips' }, el('b', { class: guanyaA ? 'guanya' : '' }, parella(p.a)), el('span', { class: 'ph-res' }, p.resultat || ''), el('b', { class: !guanyaA && p.fa < 0.5 ? 'guanya' : '' }, parella(p.b))),
      el('small', {}, (p.torneig ? p.torneig + ' · ' : '') + dataCurta(p.data) + ' · ' + T('s\'esperava {e}%, han fet {f}%', { e: Math.round(100 * p.ea), f: Math.round(100 * p.fa) })),
      el('div', { class: 'ph-canvis' }, [...p.a, ...p.b].map(canvi))),
    !p.torneig ? el('div', { class: 'ph-accions' },
      el('button', { class: 'boto-ic', 'aria-label': T('Corregeix el partit'), title: T('Corregeix el partit'), onclick: e => {
        e.stopPropagation();
        const orig = D.partits.find(x => x.id === p.id); if (orig) apuntaPartit(orig);
      } }, ic('llapis')),
      el('button', { class: 'boto-ic', 'aria-label': T('Esborra'), onclick: async e => {
        e.stopPropagation();
        if (await confirma(T('Esborra el partit'), T('El nivell es tornarà a calcular sense aquest partit.'), T('Esborra'), true)) { D.partits = D.partits.filter(x => x.id !== p.id); desa(); pintaRanquing(); }
      } }, ic('paperera'))) : null);
}
async function fitxa(j) {
  const nv = NV.jugadors[j.id];
  const inNom = el('input', { value: j.nom, maxlength: 30 });
  const inNiv = selNivell(j.nivellInicial ?? 3);
  const seus = NV.partits.filter(p => p.canvis[j.id] !== undefined).reverse();
  let foto = j.foto || null;
  const cos = el('div', {},
    editorFoto(foto, f => { foto = f; }),
    el('div', { class: 'xifres' },
      el('div', { class: 'xifra' }, el('small', {}, T('Nivell')), el('b', {}, nf(nv.nivell, 2)), nv.pj < 10 ? el('small', { class: 'provisional' }, T('provisional ({n}/10)', { n: nv.pj })) : null),
      el('div', { class: 'xifra' }, el('small', {}, T('Partits')), el('b', {}, String(nv.pj))),
      el('div', { class: 'xifra' }, el('small', {}, T('Guanyats')), el('b', {}, nv.pj ? Math.round(100 * nv.pg / nv.pj) + '%' : '—'))),
    seus.length > 1 ? grafNivell(j, nv) : null,
    companys(j, seus),
    el('div', { class: 'camp' }, etiqueta(T('Nom'), inNom), inNom),
    el('div', { class: 'camp' }, etiqueta(T('Nivell inicial'), inNiv), inNiv),
    seus.length ? el('h2', {}, T('Darrers partits')) : null,
    seus.length ? el('div', { class: 'llista' }, seus.slice(0, 12).map(p => {
      const meu = p.a.includes(j.id) ? 'a' : 'b';
      const company = (meu === 'a' ? p.a : p.b).find(x => x !== j.id);
      const rivals = meu === 'a' ? p.b : p.a;
      const e = meu === 'a' ? p.ea : 1 - p.ea, f = meu === 'a' ? p.fa : 1 - p.fa;
      return el('div', { class: 'item' }, el('div', { class: 'cos' },
        el('b', {}, T('Amb {c} contra {r}', { c: nom(company), r: parella(rivals) })),
        el('small', {}, (p.resultat ? p.resultat + ' · ' : '') + T('s\'esperava {e}%, heu fet {f}%', { e: Math.round(100 * e), f: Math.round(100 * f) }))),
      el('b', { class: p.canvis[j.id] >= 0 ? 'puja' : 'baixa' }, signe(p.canvis[j.id] / 200, 2)));
    })) : null);
  const r = await dialeg(j.nom, cos, [[T('Esborra'), 'esborra', 'perill'], [T('Desa'), 'desa']]);
  if (r === 'desa') {
    const n = inNom.value.trim();
    if (n) j.nom = n;
    if (foto) j.foto = foto; else delete j.foto;
    j.nivellInicial = +inNiv.value; desa(); pintaRanquing();
  } else if (r === 'esborra') {
    const usat = D.tornejos.some(t => t.ids.includes(j.id)) || D.partits.some(p => [...p.a, ...p.b].includes(j.id));
    if (await confirma(T('Esborra {n}', { n: j.nom }), usat ? T('Té partits apuntats: als tornejos sortirà com a «?» i els seus partits deixaran de comptar per al nivell.') : T('S\'esborrarà de la llista.'), T('Esborra'), true)) {
      D.jugadors = D.jugadors.filter(x => x !== j); desa(); pintaRanquing();
    }
  }
}
// amb qui guanya més i contra qui li costa més (mínim 2 partits junts; un partit a punts compta com a guanyat si en fa més de la meitat)
function companys(j, seus) {
  const amb = {}, contra = {};
  for (const p of seus) {
    const meu = p.a.includes(j.id) ? 'a' : 'b';
    const f = meu === 'a' ? p.fa : 1 - p.fa;
    const g = f > 0.5 ? 1 : 0;
    const c = (meu === 'a' ? p.a : p.b).find(x => x !== j.id);
    (amb[c] = amb[c] || { pj: 0, pg: 0 }).pj++; amb[c].pg += g;
    for (const r of meu === 'a' ? p.b : p.a) { (contra[r] = contra[r] || { pj: 0, pg: 0 }).pj++; contra[r].pg += g; }
  }
  const tria = (o, millor) => Object.entries(o).filter(([id, x]) => x.pj >= 2 && jug(id))
    .sort((x, y) => (millor ? 1 : -1) * (y[1].pg / y[1].pj - x[1].pg / x[1].pj) || y[1].pj - x[1].pj)[0];
  const bo = tria(amb, true), dur = tria(contra, false);
  if (!bo && !dur) return null;
  const linia = (etiq, r) => r ? el('div', { class: 'item' }, el('div', { class: 'cos' }, el('small', {}, etiq), el('b', {}, nom(r[0]))),
    el('span', { class: 'num gris' }, T('{g} de {n}', { g: r[1].pg, n: r[1].pj }))) : null;
  return el('div', { class: 'llista', style: 'margin-bottom:14px' },
    linia(T('Amb qui guanya més'), bo), linia(T('Contra qui li costa més'), dur));
}
function grafNivell(j, nv) {
  const punts = [P.nivellAElo(j.nivellInicial ?? 3), ...nv.hist.map(h => h.elo)].map(P.eloANivell);
  const W = 320, H = 90, mn = Math.min(...punts) - 0.05, mx = Math.max(...punts) + 0.05;
  const x = i => 6 + (W - 12) * i / (punts.length - 1), y = v => H - 8 - (H - 16) * (v - mn) / (mx - mn || 1);
  const d = punts.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(v).toFixed(1)).join('');
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.setAttribute('class', 'graf-nivell');
  s.innerHTML = `<path d="${d}L${x(punts.length - 1)},${H}L${x(0)},${H}Z" fill="rgba(255,168,46,.14)"/><path d="${d}" fill="none" stroke="#FFA82E" stroke-width="2.2" stroke-linejoin="round"/>` +
    `<circle cx="${x(punts.length - 1)}" cy="${y(punts[punts.length - 1])}" r="4" fill="#FFA82E"/>`;
  return el('div', { class: 'graf-caixa' }, s);
}
// apunta un partit a mà o en corregeix un de desat (p0). El resultat en sets («6-4 3-6 10-8») tria sol qui guanya.
// estadístiques de temporada: per període, amb ratxes, tornejos guanyats i cara a cara
async function estadistiquesDialeg() {
  let periode = 'tot';
  const cos = el('div', {});
  const tots = partitsNivell();
  const pinta = () => {
    const des = periode === 'any' ? new Date(new Date().getFullYear(), 0, 1).getTime() : periode === 'mes' ? Date.now() - 30 * 864e5 : 0;
    const ps = tots.filter(p => (p.data || 0) >= des);
    const st = P.estadistiques(D.jugadors.map(j => j.id), ps).filter(x => x.pj);
    // tornejos guanyats: la final o, si no n'hi ha, el primer de la classificació
    const guanyats = {};
    D.tornejos.filter(t => t.acabat && t.data >= des).forEach(t => {
      const c = campions(t) || (() => { const f = filesClassif(t)[0]; return f && f.pj ? (t.mode === 'parelles' ? f.id.split('+') : [f.id]) : []; })();
      c.forEach(id => { guanyats[id] = (guanyats[id] || 0) + 1; });
    });
    st.sort((a, b) => (b.pj >= 3) - (a.pj >= 3) || b.pg / b.pj - a.pg / a.pj || b.pj - a.pj);
    const sx = el('select', {}, D.jugadors.map(j => el('option', { value: j.id }, j.nom)));
    const sy = el('select', {}, D.jugadors.map((j, i) => el('option', { value: j.id, selected: i === 1 }, j.nom)));
    const cara = el('div', { class: 'cara' });
    const pintaCara = () => {
      const x = sx.value, y = sy.value;
      if (x === y) { cara.replaceChildren(el('p', { class: 'ajuda petit' }, T('Tria dos jugadors diferents.'))); return; }
      const r = P.caraACara(x, y, ps);
      cara.replaceChildren(
        el('div', { class: 'item' }, el('div', { class: 'cos' }, el('small', {}, T('Un contra l\'altre')),
          el('b', {}, r.contra.pj ? `${nom(x)} ${r.contra.gx} – ${r.contra.gy} ${nom(y)}` : T('Encara no han jugat l\'un contra l\'altre.')))),
        el('div', { class: 'item' }, el('div', { class: 'cos' }, el('small', {}, T('Junts')),
          el('b', {}, r.junts.pj ? T('{g} de {n} guanyats', { g: r.junts.pg, n: r.junts.pj }) : T('Encara no han jugat junts.')))));
    };
    sx.onchange = sy.onchange = pintaCara;
    pintaCara();
    const ratxa = x => (x.ratxa > 0 ? el('span', { class: 'puja', title: T('{n} guanyats', { n: x.ratxa }) }, '+' + x.ratxa) : x.ratxa < 0 ? el('span', { class: 'baixa', title: T('{n} perduts', { n: -x.ratxa }) }, '−' + -x.ratxa) : '—');
    fills(cos, 
      el('div', { class: 'segments' }, [['tot', T('Sempre')], ['any', T('Aquest any')], ['mes', T('30 dies')]].map(([k, tx]) =>
        el('button', { type: 'button', class: periode === k ? 'on' : '', onclick: () => { periode = k; pinta(); } }, tx))),
      st.length ? el('div', { class: 'taula-emb', style: 'margin-top:12px' }, el('table', { class: 'taula' },
        el('thead', {}, el('tr', {}, el('th', {}, T('Jugador')), el('th', { title: T('Partits jugats') }, T('PJ')), el('th', {}, '%'), el('th', {}, T('Ratxa')), el('th', { title: T('Millor ratxa de victòries') }, T('Millor')), el('th', { title: T('Tornejos guanyats') }, T('Torn.')))),
        el('tbody', {}, st.map((x, i) => el('tr', { class: i === 0 && x.pj >= 3 ? 'primer' : '' }, el('td', { class: 'nom' }, nom(x.id)), el('td', {}, String(x.pj)),
          el('td', {}, el('b', {}, Math.round(100 * x.pg / x.pj) + '%')), el('td', {}, ratxa(x)), el('td', {}, String(x.millorRatxa)), el('td', {}, String(guanyats[x.id] || 0)))))))
        : el('p', { class: 'ajuda', style: 'margin-top:12px' }, T('No hi ha partits en aquest període.')),
      el('p', { class: 'ajuda petit' }, T('Primer els qui han jugat 3 partits o més, pel percentatge de victòries.')),
      el('h2', {}, T('Cara a cara')),
      el('div', { class: 'camps' }, sx, sy), cara);
  };
  pinta();
  await dialeg(T('Estadístiques'), cos, [[T('Tanca'), null]]);
}
async function apuntaPartit(p0) {
  const ops = () => el('select', {}, D.jugadors.slice().sort((a, b) => a.nom.localeCompare(b.nom, L)).map(j => el('option', { value: j.id }, j.nom)));
  const s = [ops(), ops(), ops(), ops()];
  const abans = p0 ? [...p0.a, ...p0.b] : [];
  s.forEach((x, i) => { if (abans[i] && jug(abans[i])) x.value = abans[i]; else x.selectedIndex = i; });
  const res = el('input', { placeholder: '6-4 6-3', maxlength: 30, value: p0 ? p0.resultat || '' : '' });
  let guanya = p0 && p0.fa < 0.5 ? 'b' : 'a';
  const marcaSeg = () => seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === guanya));
  const seg = el('div', { class: 'segments' }, [['a', T('Guanya A')], ['b', T('Guanya B')]].map(([k, t]) => el('button', { type: 'button', 'data-k': k,
    onclick: () => { guanya = k; marcaSeg(); } }, t)));
  marcaSeg();
  res.oninput = () => { const g = P.llegeixResultat(res.value).guanya; if (g) { guanya = g; marcaSeg(); } };
  const cos = el('div', {},
    el('div', { class: 'etiq' }, T('Parella A')), el('div', { class: 'camps' }, s[0], s[1]),
    el('div', { class: 'etiq', style: 'margin-top:10px' }, T('Parella B')), el('div', { class: 'camps' }, s[2], s[3]),
    el('div', { class: 'camp', style: 'margin-top:14px' }, etiqueta(T('Resultat (opcional)'), res), res,
      el('small', { class: 'gris' }, T('Escriu els sets de la parella A primer: «6-4 3-6 10-8». Qui guanya es marca sol.'))),
    el('div', { style: 'margin:12px 0 4px' }, seg));
  const ok = await dialeg(p0 ? T('Corregeix el partit') : T('Apunta un partit'), cos, [[T('Cancel·la'), false], [T('Desa'), true]]);
  if (!ok) return;
  const ids = s.map(x => x.value);
  if (new Set(ids).size !== 4) { avis(T('Hi ha un jugador repetit.')); return; }
  const nou = { a: ids.slice(0, 2), b: ids.slice(2), fa: guanya === 'a' ? 1 : 0, resultat: res.value.trim() };
  if (p0) { Object.assign(p0, nou); avis(T('Partit corregit. El nivell s\'ha tornat a calcular.')); }
  else D.partits.push({ id: nouId(), data: Date.now(), ...nou, sets: true, nivell: true });
  desa(); pintaRanquing();
}

// ================================================================== CLUB (socis, quotes, avisos i calendari)
// Dades: D.club = { nom, lloc, reserva, quota, mesInici, activitats, avisos, off }; cada soci és un jugador amb j.soci = { alta, telefon, nota, quotes: { temporada: { dia, import } }, baixa }.
// Les reserves de pista es fan amb l'app de l'Ajuntament: aquí només se'n guarda l'enllaç.
const clubActiu = () => !!(D.club && !D.club.off);
const TEMP = () => P.temporadaDe(new Date(), D.club.mesInici || 9);
const eur = v => new Intl.NumberFormat(L, { style: 'currency', currency: 'EUR', maximumFractionDigits: v % 1 ? 2 : 0, minimumFractionDigits: v % 1 ? 2 : 0 }).format(v || 0);
const socis = () => D.jugadors.filter(j => j.soci && !j.soci.baixa).sort((a, b) => a.nom.localeCompare(b.nom, L));
const avui = () => P.diaISO(new Date());
const diaLlarg = (dia, hora) => P.dataDe(dia).toLocaleDateString(L, { weekday: 'long', day: 'numeric', month: 'long' }) + (hora ? ' · ' + hora : '');
const telNet = t => String(t || '').replace(/[^\d+]/g, '');
const campC = (etiq, inp, ajuda) => el('div', { class: 'camp' }, etiqueta(etiq, inp), inp, ajuda ? el('small', { class: 'gris' }, ajuda) : null);
function navClub() {
  $('#nav-club').hidden = !clubActiu();
  if (!clubActiu() && vista === 'club') mostra('ajustos');
}
async function editaClub() {
  const c = D.club || {};
  const nomI = el('input', { value: c.nom || '', placeholder: T('Club de pàdel'), maxlength: 40 });
  const llocI = el('input', { value: c.lloc || '', placeholder: T('Pistes municipals'), maxlength: 60 });
  const resI = el('input', { value: c.reserva || '', placeholder: 'https://', type: 'url', inputmode: 'url', autocomplete: 'off' });
  const quotaI = el('input', { value: c.quota || '', type: 'number', min: 0, step: 'any', inputmode: 'decimal', placeholder: '0' });
  const mesI = el('select', {}, [[9, T('De setembre a agost')], [1, T('De gener a desembre')]].map(([n, t]) => el('option', { value: n, selected: (c.mesInici || 9) === n }, t)));
  const r = await dialeg(D.club ? T('Dades del club') : T('Activa el club'), el('div', {},
    campC(T('Nom del club'), nomI), campC(T('On jugueu'), llocI),
    campC(T('Enllaç per reservar pista'), resI, T('L\'app o la web de l\'Ajuntament. A la pestanya Club sortirà un botó per obrir-la.')),
    el('div', { class: 'camps' }, campC(T('Quota de soci (€)'), quotaI), campC(T('Temporada'), mesI))),
  [[T('Cancel·la'), false], [T('Desa'), true]]);
  if (!r) return;
  D.club = { activitats: [], avisos: [], ...c, off: false, nom: nomI.value.trim() || T('Club de pàdel'), lloc: llocI.value.trim(),
    reserva: urlNeta(resI.value), quota: Math.max(0, +quotaI.value || 0), mesInici: +mesI.value };
  // si canvia el tipus de temporada, les quotes ja pagades de la temporada en curs passen a la nova (si no, tothom sortiria «Per pagar»)
  if (c.mesInici && c.mesInici !== D.club.mesInici) {
    const abans = P.temporadaDe(new Date(), c.mesInici), ara = P.temporadaDe(new Date(), D.club.mesInici);
    let n = 0;
    for (const j of D.jugadors) if (j.soci && j.soci.quotes && j.soci.quotes[abans] && !j.soci.quotes[ara]) { j.soci.quotes[ara] = { ...j.soci.quotes[abans] }; n++; }
    if (n) avis(T('Les {n} quotes pagades de la temporada {a} ara compten per a la {b}.', { n, a: abans, b: ara }));
  }
  desa(); navClub();
  if (vista === 'club') pintaClub(); else mostra('club');
}
function rajola(icona, gran, text, fer) {
  return el('button', { type: 'button', class: 'rajola', onclick: fer }, el('span', { class: 'bombo' }, ic(icona)), el('b', { class: 'raj-gran' }, gran), el('small', {}, text));
}
const baixaA = id => { const e = document.getElementById(id); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

function pintaClub() {
  const v = $('#v-club');
  if (!clubActiu()) { fills(v, el('div', { class: 'buit' }, ic('club'), T('El club no està activat.')), boto(T('Activa el club'), 'club', editaClub)); return; }
  const C = D.club, tmp = TEMP(), q = P.resumQuotes(D.jugadors, tmp, C.quota);
  const prop = P.properes(C.activitats, new Date(), 60);
  const vistes = new Set();
  const targetes = prop.filter(x => { const ap = ((x.a.apuntats || {})[x.dia] || []).length; if (vistes.has(x.a) && !ap) return false; vistes.add(x.a); return true; }).slice(0, 12);
  const altres = C.activitats.filter(a => !prop.some(x => x.a === a)).sort((x, y) => y.dia.localeCompare(x.dia));
  const despres = a => prop.filter(x => x.a === a && !targetes.includes(x)).slice(0, 4).map(x => P.dataDe(x.dia).toLocaleDateString(L, { day: 'numeric', month: 'short' }));
  const ss = socis();
  const avisos = C.avisos.slice().sort((a, b) => (b.fixat ? 1 : 0) - (a.fixat ? 1 : 0) || b.data - a.data);
  const nv = nivells();
  const assis = P.assistencia(C.activitats, ss.map(j => j.id), avui());
  const top = ss.map(j => ({ j, ...nv.jugadors[j.id] })).filter(r => r.elo !== undefined).sort((a, b) => b.elo - a.elo).slice(0, 8);
  fills(v,
    el('div', { class: 'club-cap' },
      el('div', { class: 'cos' }, el('h2', {}, C.nom), C.lloc ? el('small', {}, C.lloc) : null),
      el('div', { class: 'botons' },
        urlNeta(C.reserva) ? el('a', { class: 'b', href: urlNeta(C.reserva), target: '_blank', rel: 'noopener noreferrer' }, ic('enllac'), el('span', {}, T('Reserva pista'))) : null,
        boto(T('Edita'), 'llapis', editaClub, 'sec'))),
    el('div', { class: 'rajoles' },
      rajola('grup', String(q.socis), T('Socis'), () => baixaA('club-socis')),
      rajola('moneda', q.socis ? q.pagats + '/' + q.socis : '—', T('Quotes pagades {t}', { t: tmp }), () => baixaA('club-socis')),
      rajola('calendari', prop[0] ? (prop[0].dia === avui() ? T('Avui') : dataCurta(P.dataDe(prop[0].dia))) : '—', prop[0] ? prop[0].a.titol : T('Cap activitat'), () => baixaA('club-calendari')),
      rajola('campana', String(C.avisos.length), T('Avisos'), () => baixaA('club-avisos'))),

    // avisos
    el('div', { class: 'bloc-cap', id: 'club-avisos' }, el('h2', {}, T('Avisos')), boto(T('Nou avís'), 'mes', () => editaAvis(), 'sec petit')),
    avisos.length ? el('div', { class: 'avisos-club' }, avisos.map(a => el('div', { class: 'avis-quadre' + (a.fixat ? ' fixat' : '') },
      ic('campana'),
      el('div', { class: 'cos' }, el('p', {}, a.text), el('small', {}, data(a.data) + (a.fixat ? ' · ' + T('Fixat') : ''))),
      el('div', { class: 'acc' },
        el('button', { class: 'boto-ic', type: 'button', title: T('Comparteix'), 'aria-label': T('Comparteix'), onclick: () => comparteix(C.nom, C.nom + ': ' + a.text) }, ic('comparteix')),
        el('button', { class: 'boto-ic', type: 'button', title: T('Edita'), 'aria-label': T('Edita'), onclick: () => editaAvis(a) }, ic('llapis'))))))
      : el('p', { class: 'ajuda petit' }, T('Escriu aquí el que ha de saber tothom: canvis d\'horari, pistes tancades, sopars...')),

    // calendari
    el('div', { class: 'bloc-cap', id: 'club-calendari' }, el('h2', {}, T('Calendari')),
      el('div', { class: 'botons' }, C.activitats.length ? boto(T('.ics'), 'calendari', () => baixa(P.icsClub(C.nom, C.activitats), C.nom.replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase() + '.ics', 'text/calendar;charset=utf-8'), 'sec petit') : null,
        boto(T('Nova activitat'), 'mes', () => editaActivitat(), 'sec petit'))),
    targetes.length ? el('div', { class: 'graella' }, targetes.map(x => targetaActivitat(x, despres(x.a))))
      : el('div', { class: 'buit' }, ic('calendari'), T('Afegeix la partida de cada setmana, els tornejos o el sopar del club.')),
    altres.length ? el('details', { class: 'targeta altres-act' }, el('summary', {}, T('Activitats passades o anul·lades ({n})', { n: altres.length })),
      el('div', { class: 'llista' }, altres.map(a => el('button', { type: 'button', class: 'item clic', onclick: () => editaActivitat(a) },
        ic('calendari', 'gris'), el('div', { class: 'cos' }, el('b', {}, a.titol), el('small', {}, diaLlarg(a.dia, a.hora) + (a.setmanal ? ' · ' + T('Cada setmana') : ''))))))) : null,

    // socis
    el('div', { class: 'bloc-cap', id: 'club-socis' }, el('h2', {}, T('Socis')),
      el('div', { class: 'botons' }, boto(T('CSV'), 'baixa', menuCsv, 'sec petit'), boto(T('Afegeix'), 'mes', afegeixSoci, 'sec petit'))),
    q.pendents && C.quota ? el('div', { class: 'avis-quadre vermell' }, ic('moneda'),
      el('div', { class: 'cos' }, el('p', {}, T('{n} socis encara no han pagat la quota {t}: falten {e}.', { n: q.pendents, t: tmp, e: eur(q.pendent) })),
        el('small', {}, T('Cobrat: {e}', { e: eur(q.cobrat) }))),
      el('div', { class: 'acc' }, boto(T('Recorda-ho'), 'comparteix', () => recordaQuota(q, tmp), 'sec petit'))) : null,
    ss.length ? el('div', { class: 'llista socis' }, ss.map(j => {
      const pag = P.quotaPagada(j, tmp);
      return el('div', { class: 'item clic', onclick: () => fitxaSoci(j) }, avatar(j),
        el('div', { class: 'cos' }, el('b', {}, j.nom), el('small', {}, [j.soci.telefon, j.soci.alta ? T('Soci des de {d}', { d: data(P.dataDe(j.soci.alta)) }) : ''].filter(Boolean).join(' · ') || T('Sense telèfon'))),
        el('span', { class: 'xip ' + (pag ? 'blau' : 'groc') }, pag ? T('Pagada') : T('Per pagar')));
    })) : el('div', { class: 'buit' }, ic('grup'), T('Encara no hi ha cap soci. Pots fer socis els jugadors que ja tens.')),

    // rànquing del club
    top.length >= 2 ? el('div', { class: 'bloc-cap' }, el('h2', {}, T('Rànquing del club'))) : null,
    top.length >= 2 ? el('div', { class: 'llista ranquing' }, top.map((r, i) => el('div', { class: 'item clic', onclick: () => fitxa(r.j) },
      el('span', { class: 'pos' }, String(i + 1)), avatar(r.j),
      el('div', { class: 'cos' }, el('b', {}, r.j.nom), el('small', {}, T('{n} partits', { n: r.pj }) + ' · ' + ((assis[r.j.id] || 0) === 1 ? T('ha vingut 1 vegada') : assis[r.j.id] ? T('ha vingut {a} vegades', { a: assis[r.j.id] }) : T('encara no ha vingut')))),
      el('div', { class: 'nivell' }, el('b', {}, nf(r.nivell, 2)))))) : null);
}

// ------------------------------------------------------------------ avisos
async function editaAvis(a) {
  const txt = el('textarea', { rows: 4, maxlength: 600, placeholder: T('Dimarts la pista 2 està tancada...') }, a ? a.text : '');
  const fix = el('input', { type: 'checkbox', checked: !!(a && a.fixat) });
  const bot = [[T('Cancel·la'), false]];
  if (a) bot.push([T('Esborra'), 'esborra', 'perill']);
  bot.push([T('Desa'), 'desa']);
  const r = await dialeg(a ? T('Edita l\'avís') : T('Nou avís'), el('div', {}, txt, el('label', { class: 'check' }, fix, el('span', {}, T('Fixa\'l a dalt de tot')))), bot);
  if (r === 'esborra') D.club.avisos = D.club.avisos.filter(x => x !== a);
  else if (r === 'desa' && txt.value.trim()) {
    if (a) { a.text = txt.value.trim(); a.fixat = fix.checked; }
    else D.club.avisos.push({ id: nouId(), data: Date.now(), text: txt.value.trim(), fixat: fix.checked });
  } else return;
  desa(); pintaClub();
}

// ------------------------------------------------------------------ calendari: activitats (un dia o cada setmana) i qui hi va
function targetaActivitat({ a, dia }, seg) {
  const ap = ((a.apuntats || {})[dia] || []).filter(id => jug(id));
  const d = P.dataDe(dia);
  const falten = ap.length % 4 ? 4 - ap.length % 4 : 0;
  return el('div', { class: 'targeta activitat' },
    el('div', { class: 'act-cap' },
      el('div', { class: 'act-dia' }, el('b', {}, String(d.getDate())), el('small', {}, d.toLocaleDateString(L, { month: 'short' }))),
      el('div', { class: 'cos' }, el('b', {}, a.titol),
        el('small', {}, diaLlarg(dia, a.hora) + (a.lloc ? ' · ' + a.lloc : '')),
        a.setmanal ? el('span', { class: 'xip blau' }, T('Cada setmana')) : null),
      el('button', { class: 'boto-ic', type: 'button', title: T('Edita'), 'aria-label': T('Edita'), onclick: () => editaActivitat(a, dia) }, ic('llapis'))),
    a.nota ? el('p', { class: 'ajuda petit' }, a.nota) : null,
    el('p', { class: 'act-venen' }, ap.length ? T('Venen {n}: {noms}', { n: ap.length, noms: ap.map(nom).join(', ') }) + (falten ? ' · ' + T('en falten {f} per a una pista', { f: falten }) : '')
      : T('Encara no s\'hi ha apuntat ningú.')),
    el('div', { class: 'botons' },
      boto(T('Qui ve'), 'grup', () => quiVe(a, dia), 'sec petit'),
      boto(T('Convoca'), 'comparteix', () => convoca(a, dia), 'sec petit'),
      ap.length >= 4 ? boto(T('Fes un torneig'), 'torneig', () => { F.sel = ap.slice(); F.nom = a.titol; mostra('torneig'); }, 'petit') : null),
    seg && seg.length ? el('p', { class: 'act-seg' }, T('Després: {l}', { l: seg.join(', ') })) : null);
}
async function quiVe(a, dia) {
  const ap = new Set(((a.apuntats || {})[dia] || []).filter(id => jug(id)));
  const ss = socis(), altres = D.jugadors.filter(j => !ss.includes(j)).sort((x, y) => x.nom.localeCompare(y.nom, L));
  const caixa = el('div', {});
  const pinta = () => fills(caixa,
    el('p', { class: 'ajuda petit' }, T('Toca els qui vindran ({n}).', { n: ap.size })),
    [[T('Socis'), ss], [T('Altres jugadors'), altres]].filter(([, l]) => l.length).map(([t, l]) => el('div', {},
      el('div', { class: 'etiq' }, t),
      el('div', { class: 'xips' }, l.map(j => el('button', { type: 'button', class: 'xip-tria' + (ap.has(j.id) ? ' on' : ''),
        onclick: () => { if (ap.has(j.id)) ap.delete(j.id); else ap.add(j.id); pinta(); } }, j.nom))))),
    !D.jugadors.length ? el('p', { class: 'ajuda' }, T('Encara no hi ha cap jugador.')) : null);
  pinta();
  if (!await dialeg(a.titol + ' · ' + P.dataDe(dia).toLocaleDateString(L, { day: 'numeric', month: 'short' }), caixa, [[T('Cancel·la'), false], [T('Desa'), true]])) return;
  a.apuntats = a.apuntats || {};
  if (ap.size) a.apuntats[dia] = [...ap]; else delete a.apuntats[dia];
  desa(); pintaClub();
}
function convoca(a, dia) {
  const ap = ((a.apuntats || {})[dia] || []).filter(id => jug(id));
  const falten = ap.length % 4 ? 4 - ap.length % 4 : (ap.length ? 0 : 4);
  const lin = [D.club.nom + ' · ' + a.titol, diaLlarg(dia, a.hora) + (a.lloc ? ' · ' + a.lloc : '')];
  if (a.nota) lin.push(a.nota);
  if (ap.length) lin.push(T('Venen {n}: {noms}', { n: ap.length, noms: ap.map(nom).join(', ') }));
  if (falten) lin.push(T('En falten {f}. Qui s\'apunta?', { f: falten }));
  comparteix(a.titol, lin.join('\n'));
}
async function editaActivitat(a, dia) {
  const titol = el('input', { value: a ? a.titol : T('Partida del club'), maxlength: 50 });
  const diaI = el('input', { type: 'date', value: a ? a.dia : avui() });
  const hora = el('input', { type: 'time', value: a ? a.hora || '' : '19:00' });
  const minuts = el('select', {}, [60, 90, 120, 180, 240].map(m => el('option', { value: m, selected: (a ? a.minuts || 90 : 90) === m }, T('{m} min', { m }))));
  const lloc = el('input', { value: a ? a.lloc || '' : D.club.lloc || '', maxlength: 60, placeholder: T('Pistes municipals') });
  const nota = el('input', { value: a ? a.nota || '' : '', maxlength: 120, placeholder: T('Porteu pilotes noves') });
  const setm = el('input', { type: 'checkbox', checked: !!(a && a.setmanal) });
  const fins = el('input', { type: 'date', value: a ? a.fins || '' : '' });
  const finsC = campC(T('Fins al (opcional)'), fins);
  finsC.hidden = !setm.checked; setm.onchange = () => { finsC.hidden = !setm.checked; };
  const bot = [[T('Cancel·la'), false]];
  if (a) bot.push([T('Esborra'), 'esborra', 'perill']);
  if (a && a.setmanal && dia) bot.push([T('Anul·la aquest dia'), 'anulla', 'sec']);
  bot.push([T('Desa'), 'desa']);
  const r = await dialeg(a ? T('Edita l\'activitat') : T('Nova activitat'), el('div', {},
    campC(T('Què'), titol), el('div', { class: 'camps' }, campC(T('Dia'), diaI), campC(T('Hora'), hora)),
    el('div', { class: 'camps' }, campC(T('Durada'), minuts), campC(T('Lloc'), lloc)), campC(T('Nota'), nota),
    el('label', { class: 'check' }, setm, el('span', {}, T('Es repeteix cada setmana'))), finsC), bot);
  if (r === 'esborra') {
    if (!await confirma(T('Esborra l\'activitat'), a.setmanal ? T('S\'esborraran tots els dies d\'aquesta activitat.') : T('S\'esborrarà aquesta activitat.'), T('Esborra'), true)) return;
    D.club.activitats = D.club.activitats.filter(x => x !== a);
  } else if (r === 'anulla') {
    a.anullats = [...new Set([...(a.anullats || []), dia])];
    avis(T('Anul·lada la del {d}.', { d: P.dataDe(dia).toLocaleDateString(L, { day: 'numeric', month: 'short' }) }));
  } else if (r === 'desa') {
    if (!titol.value.trim() || !/^\d{4}-\d\d-\d\d$/.test(diaI.value)) { avis(T('Cal posar què és i quin dia.')); return; }
    const n = { titol: titol.value.trim(), dia: diaI.value, hora: hora.value, minuts: +minuts.value, lloc: lloc.value.trim(), nota: nota.value.trim(),
      setmanal: setm.checked, fins: setm.checked && fins.value ? fins.value : '' };
    if (a && !n.setmanal) n.anullats = (a.anullats || []).filter(x => x !== n.dia);   // d'un sol dia: que no quedi anul·lat sense voler
    if (a) Object.assign(a, n); else D.club.activitats.push({ id: nouId(), apuntats: {}, anullats: [], ...n });
  } else return;
  desa(); pintaClub();
}

// ------------------------------------------------------------------ socis i quotes
async function afegeixSoci() {
  const tria = new Set();
  const nous = D.jugadors.filter(j => !j.soci || j.soci.baixa).sort((x, y) => x.nom.localeCompare(y.nom, L));
  const nomI = el('input', { placeholder: T('Nom del jugador'), maxlength: 30 });
  const tel = el('input', { type: 'tel', placeholder: T('Telèfon (opcional)'), maxlength: 20, inputmode: 'tel' });
  const caixa = el('div', {});
  const pinta = () => fills(caixa,
    nous.length ? el('div', {}, el('div', { class: 'etiq' }, T('Jugadors que ja tens')),
      el('div', { class: 'xips' }, nous.map(j => el('button', { type: 'button', class: 'xip-tria' + (tria.has(j.id) ? ' on' : ''),
        onclick: () => { if (tria.has(j.id)) tria.delete(j.id); else tria.add(j.id); pinta(); } }, j.nom)))) : null,
    el('div', { class: 'etiq', style: 'margin-top:12px' }, T('O un soci nou')),
    el('div', { class: 'camps' }, nomI, tel));
  pinta();
  if (!await dialeg(T('Afegeix socis'), caixa, [[T('Cancel·la'), false], [T('Afegeix'), true]])) return;
  const fes = (j, telefon) => {
    j.soci = { quotes: {}, ...(j.soci || {}), alta: j.soci && !j.soci.baixa ? j.soci.alta : avui() };
    delete j.soci.baixa;
    if (telefon) j.soci.telefon = telefon;
  };
  for (const id of tria) fes(jug(id));
  if (nomI.value.trim()) fes(nouJugador(nomI.value, 3), tel.value.trim());
  desa(); pintaClub();
}
async function fitxaSoci(j) {
  const tmp = TEMP(), s = j.soci;
  const tel = el('input', { type: 'tel', value: s.telefon || '', maxlength: 20, inputmode: 'tel', placeholder: T('Telèfon') });
  const alta = el('input', { type: 'date', value: s.alta || '' });
  const nota = el('input', { value: s.nota || '', maxlength: 120, placeholder: T('Talla de samarreta, al·lèrgies...') });
  const pag = el('input', { type: 'checkbox', checked: P.quotaPagada(j, tmp) });
  const imp = el('input', { type: 'number', min: 0, step: 'any', inputmode: 'decimal', value: s.quotes[tmp] && typeof s.quotes[tmp].import === 'number' ? s.quotes[tmp].import : D.club.quota || '' });
  const t = telNet(s.telefon);
  const r = await dialeg(j.nom, el('div', {},
    t ? el('div', { class: 'botons', style: 'margin-bottom:12px' },
      el('a', { class: 'b sec petit', href: 'tel:' + t }, ic('telefon'), el('span', {}, T('Truca'))),
      el('a', { class: 'b sec petit', href: 'https://wa.me/' + t.replace(/^\+/, '').replace(/^(?=[67]\d{8}$)/, '34'), target: '_blank', rel: 'noopener noreferrer' }, ic('comparteix'), el('span', {}, 'WhatsApp'))) : null,
    el('div', { class: 'camps' }, campC(T('Telèfon'), tel), campC(T('Soci des de'), alta)),
    campC(T('Nota'), nota),
    el('div', { class: 'quota-soci' }, el('label', { class: 'check' }, pag, el('span', {}, T('Quota {t} pagada', { t: tmp }))), campC(T('Import (€)'), imp)),
    Object.keys(s.quotes).filter(k => k !== tmp).length ? el('p', { class: 'ajuda petit' }, T('Altres temporades pagades: {l}', { l: Object.keys(s.quotes).filter(k => k !== tmp).sort().join(', ') })) : null),
  [[T('Cancel·la'), false], [T('Dona de baixa'), 'baixa', 'perill'], [T('Desa'), 'desa']]);
  if (r === 'baixa') {
    if (!await confirma(T('Dona de baixa'), T('{n} deixarà de sortir als socis. Es manté com a jugador, amb el nivell i els partits.', { n: j.nom }), T('Dona de baixa'), true)) return;
    s.baixa = avui();
  } else if (r === 'desa') {
    s.telefon = tel.value.trim(); s.alta = alta.value; s.nota = nota.value.trim();
    if (pag.checked) s.quotes[tmp] = { dia: (s.quotes[tmp] && s.quotes[tmp].dia) || avui(), import: imp.value === '' ? +D.club.quota || 0 : Math.max(0, +imp.value || 0) };
    else delete s.quotes[tmp];
  } else return;
  desa(); pintaClub();
}
function recordaQuota(q, tmp) {
  const lin = [T('{c}: quota de soci {t}', { c: D.club.nom, t: tmp }) + (D.club.quota ? ' · ' + eur(D.club.quota) : ''),
    T('Encara falta que la pagueu: {noms}', { noms: q.llistaPendents.map(nom).join(', ') })];
  comparteix(D.club.nom, lin.join('\n'));
}
async function menuCsv() {
  const r = await dialeg(T('Socis en CSV'), el('p', { class: 'ajuda' }, T('El CSV s\'obre amb l\'Excel o el Google Sheets. Per importar, la primera columna ha de ser el nom i la segona el telèfon.')),
    [[T('Importa'), 'importa', 'sec'], [T('Baixa el CSV'), 'baixa']]);
  if (r === 'baixa') {
    const tmp = TEMP(), nv = nivells(), as = P.assistencia(D.club.activitats, socis().map(j => j.id), avui());
    const files = [[T('Nom'), T('Telèfon'), T('Soci des de'), T('Quota {t}', { t: tmp }), T('Import (€)'), T('Nivell'), T('Assistència'), T('Nota')]];
    for (const j of socis()) {
      const qq = j.soci.quotes[tmp];
      files.push([j.nom, j.soci.telefon || '', j.soci.alta || '', qq ? qq.dia : '', qq ? qq.import : '', nv.jugadors[j.id] ? nf(nv.jugadors[j.id].nivell, 2) : '', as[j.id] || 0, j.soci.nota || '']);
    }
    baixa(P.csv(files), 'socis-' + avui() + '.csv', 'text/csv;charset=utf-8');
  } else if (r === 'importa') {
    const inp = el('input', { type: 'file', accept: '.csv,text/csv' });
    inp.onchange = async () => {
      const f = inp.files[0]; if (!f) return;
      const files = P.llegeixCsv(await f.text());
      const vell = JSON.stringify(D);
      if (files.length && /^(nom|nombre|name)$/i.test((files[0][0] || '').trim())) files.shift();
      let n = 0;
      for (const fila of files) {
        const nn = (fila[0] || '').replace(/^'/, '').trim().slice(0, 30);
        if (!nn) continue;
        const j = nouJugador(nn, 3);
        j.soci = { quotes: {}, alta: avui(), ...(j.soci || {}) }; delete j.soci.baixa;
        if (fila[1] && fila[1].trim()) j.soci.telefon = fila[1].replace(/^'/, '').trim().slice(0, 20);
        n++;
      }
      if (!desa()) { D = normalitza(JSON.parse(vell)); pintaClub(); return; }
      pintaClub(); avis(T('{n} socis importats.', { n }));
    };
    inp.click();
  }
}
function pintaAjustClub() {
  const c = $('#club-ajust');
  fills(c, clubActiu()
    ? [el('p', { class: 'ajuda' }, T('La pestanya Club és activa: {n}.', { n: D.club.nom })),
      el('div', { class: 'botons' }, boto(T('Dades del club'), 'llapis', editaClub, 'sec'),
        boto(T('Amaga la pestanya'), 'tanca', () => { D.club.off = true; desa(); navClub(); pintaAjustClub(); }, 'sec'))]
    : [el('p', { class: 'ajuda' }, T('Si jugueu com a club, activa la pestanya Club: socis, quotes, avisos i calendari de les partides. Les reserves de pista es continuen fent amb l\'app de l\'Ajuntament; aquí en pots guardar l\'enllaç.')),
      boto(D.club ? T('Torna a mostrar el club') : T('Activa el club'), 'club', () => { if (D.club) { D.club.off = false; desa(); navClub(); mostra('club'); } else editaClub(); })]);
}

// ================================================================== AJUSTOS
$('#desa-copia').onclick = () => baixa(JSON.stringify({ app: 'xoriguer-padel', versio: VERSIO, data: new Date().toISOString(), dades: D }, null, 1),
  'xoriguer-padel-' + new Date().toISOString().slice(0, 10) + '.json', 'application/json');
$('#obre-copia').onchange = async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  try {
    const j = JSON.parse(await f.text());
    const d = j.dades || j;
    if (!d || !Array.isArray(d.jugadors) || !Array.isArray(d.tornejos)) throw new Error('format');
    if (!await confirma(T('Recupera la còpia'), T('Es canviarà tot el que hi ha ara per la còpia: {j} jugadors i {t} tornejos.', { j: d.jugadors.length, t: d.tornejos.length }), T('Recupera'))) return;
    const vell = D;
    D = normalitza(d);
    if (!desa()) { D = vell; return; }   // no hi cap: es queda tot com estava (i ja ha sortit l'avís)
    navClub(); pintaAjustClub(); avis(T('Còpia recuperada.'));
  } catch (err) { avis(T('Aquest fitxer no és una còpia de Xoriguer Pàdel.')); }
};
$('#esborra-tot').onclick = async () => {
  if (await confirma(T('Esborra-ho tot'), T('S\'esborraran tots els jugadors, tornejos i partits d\'aquest aparell. No es pot desfer.'), T('Esborra-ho tot'), true)) {
    D = buit(); desa(); navClub(); pintaAjustClub(); avis(T('Tot esborrat.'));
  }
};

// ------------------------------------------------------------------ inici
navClub();
if (D.marcador && D.marcador.m.acabat === null) mostra('marcador'); else mostra('torneig');
if (/^#t=/.test(location.hash)) { const c = location.hash; history.replaceState(null, '', location.pathname + location.search); importaTorneig(c); }
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
window.XActualitza?.inicia({ app: 'padel', versio: VERSIO });
})();
