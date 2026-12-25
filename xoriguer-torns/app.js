/* Xoriguer Torns — interfície. Lògica pura a torns.js (TORNS), PDF a pdf.js i informes.js. */
'use strict';
const VERSIO = '1.1.0';
const TO = window.TORNS;
const T_ = (s, v) => I18N.t(s, v);
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CAP = window.Capacitor;
const NATIU = !!(CAP && CAP.isNativePlatform && CAP.isNativePlatform());
const PL = (CAP && CAP.Plugins) || {};

const COLORS = ['#FFC857', '#FFB547', '#FF8A3D', '#E5533D', '#F2C94C', '#4CC38A', '#3E8E6B', '#3FC1C9', '#4FB3BF', '#7C93FF', '#6FB7FF', '#C38FE0', '#E58AD6', '#B9B2A5', '#8FA3BF'];
const ABS0 = [
  { id: 'vac', codi: 'V', nom: 'Vacances', color: '#4FB3BF', compta: true },
  { id: 'baixa', codi: 'B', nom: 'Baixa', color: '#E5533D', compta: true },
  { id: 'perm', codi: 'P', nom: 'Permís', color: '#C38FE0', compta: true },
  { id: 'ap', codi: 'AP', nom: 'Assumptes propis', color: '#E58AD6', compta: false },
];
const AJ0 = { idioma: '', festius: 'cat', primer: 1, vista: '' };

// ---------------- Dades ----------------
let D;
function carrega() {
  try { D = JSON.parse(localStorage.getItem('xtorns') || 'null'); } catch (e) { D = null; }
  if (!D || typeof D !== 'object') D = {};
  saneja(D);
}
/** Seguretat: les dades poden venir d'una còpia importada; només es deixa el que té forma vàlida. */
function saneja(d) {
  d.qs = (Array.isArray(d.qs) ? d.qs : []).map(TO.sanejaQuadrant).filter(Boolean);
  d.aj = Object.assign({}, AJ0, d.aj && typeof d.aj === 'object' ? d.aj : {});
  if (!['cat', 'esp', ''].includes(d.aj.festius)) d.aj.festius = 'cat';
  d.aj.primer = d.aj.primer === 0 ? 0 : 1;
  const pf = d.aj.pdf && typeof d.aj.pdf === 'object' ? d.aj.pdf : {};
  d.aj.pdf = { model: ['clasic', 'graella', 'planning', 'mes'].includes(pf.model) ? pf.model : 'graella', color: INFORMES.TEMES[pf.color] ? pf.color : 'granat',
    setmanes: pf.setmanes !== false, codi: !!pf.codi };
  d.abs = sanejaAbs(d.abs);
  d.jo = d.jo && typeof d.jo === 'object' ? d.jo : {};
  d.altres = (Array.isArray(d.altres) ? d.altres.slice(0, 30) : []).map(TO.sanejaQuadrant).filter(Boolean);
  d.coinc = (Array.isArray(d.coinc) ? d.coinc.slice(0, 30) : []).filter((r) => r && typeof r === 'object').map((r) => ({ q: String(r.q ?? '').slice(0, 40), p: String(r.p ?? '').slice(0, 40) }));
  if (!d.qs.some((q) => q.id === d.actiu)) d.actiu = d.qs.length ? d.qs[0].id : '';
}
function sanejaAbs(llista) {
  if (!Array.isArray(llista)) return null;
  const o = [];
  for (const a of llista.slice(0, 40)) {
    if (!a || typeof a !== 'object') continue;
    o.push({ id: String(a.id ?? TO.nouId()).replace(/[^\w-]/g, '').slice(0, 40) || TO.nouId(), codi: String(a.codi ?? '?').slice(0, 3), nom: String(a.nom ?? '?').slice(0, 40),
      color: TO.esColor(a.color) ? a.color : '#B9B2A5', compta: !!a.compta });
  }
  return o;
}
function desa() {
  try { localStorage.setItem('xtorns', JSON.stringify(D)); } catch (e) { diu(T_("No s'ha pogut desar")); }
}
carrega();
const idioma = I18N.posa(D.aj.idioma || '');
try { localStorage.setItem('idioma', idioma); } catch (e) {}
document.documentElement.lang = idioma;
const LOCALE = { ca: 'ca-ES', es: 'es-ES', fr: 'fr-FR', en: 'en-GB' }[idioma];
if (!D.abs) { D.abs = ABS0.map((a) => Object.assign({}, a, { nom: T_(a.nom) })); desa(); }

const Q = () => D.qs.find((q) => q.id === D.actiu) || null;
const TF = () => D.aj.festius;
const absDe = (id) => D.abs.find((a) => a.id === id) || null;

// ---------------- Format ----------------
const AVUI = () => TO.iso(new Date());
const fmt = (s, o) => TO.data(s).toLocaleDateString(LOCALE, o);
const nomMes = (a, m) => new Date(a, m, 1).toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' });
const nomMesCurt = (a, m) => new Date(a, m, 1).toLocaleDateString(LOCALE, { month: 'long' });
const lletraDia = (i) => new Date(2024, 0, 1 + i).toLocaleDateString(LOCALE, { weekday: 'short' }).replace('.', '').slice(0, 2); // 2024-01-01 és dilluns
const diaLlarg = (s) => fmt(s, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const persones = (n) => (n === 1 ? T_('1 persona') : T_('{n} persones', { n }));
const hm = (min) => (min / 60).toLocaleString(LOCALE, { maximumFractionDigits: 1 }) + ' h';
function horesTorn(t) {
  if (!t || !t.feina || !t.i) return '';
  return `${t.i}–${t.f}` + (t.i2 ? ` · ${t.i2}–${t.f2}` : '');
}
function contrast(c) { return PDF.contrast(c) === '#FFFFFF' ? '#FFFFFF' : '#1E2A3B'; }
const xip = (codi, color, extra = '') => `<span class="codi" style="background:${color};color:${contrast(color)}"${extra}>${esc(codi)}</span>`;
/** Com es pinta una casella: { color, codi, nom, hores }. */
function aspecte(q, c) {
  if (c.abs) { const a = absDe(c.abs); return a ? { color: a.color, codi: a.codi, nom: a.nom, hores: '' } : { color: '#8FA3BF', codi: '?', nom: '?', hores: '' }; }
  const t = TO.tornDe(q, c.torn);
  return t ? { color: t.color, codi: t.codi, nom: t.nom, hores: horesTorn(t) } : null;
}
const opcsPDF = () => ({ T: T_, tipusF: TF(), absTipus: D.abs, nomMes, nomMesCurt: (a, m) => { const s = nomMesCurt(a, m); return s.charAt(0).toUpperCase() + s.slice(1); }, lletraDia, primer: D.aj.primer });
const nomFitxer = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'torns';

// ---------------- Avís flotant i diàlegs ----------------
let tToast;
function diu(text, boto, fes) {
  $('#toast-text').textContent = text;
  const b = $('#toast-b');
  b.hidden = !boto; if (boto) { b.textContent = boto; b.onclick = () => { $('#toast').hidden = true; fes(); }; }
  $('#toast').hidden = false;
  clearTimeout(tToast); tToast = setTimeout(() => { $('#toast').hidden = true; }, boto ? 6000 : 2800);
}
let tancaDialeg = null;
function dialeg(html, botons) {
  return new Promise((ok) => {
    $('#dialeg-cos').innerHTML = html;
    const bb = $('#dialeg-botons'); bb.innerHTML = '';
    const tanca = (v) => { $('#dialeg').hidden = true; tancaDialeg = null; ok(v); };
    for (const [text, val, cls] of botons) {
      const b = document.createElement('button'); b.className = 'boto ' + (cls || ''); b.textContent = text;
      b.onclick = () => tanca(val); bb.appendChild(b);
    }
    tancaDialeg = () => tanca(null);
    $('#dialeg').hidden = false;
  });
}
const confirma = (text, si = T_('Sí'), cls = 'primari') => dialeg(`<p>${esc(text)}</p>`, [[T_('Cancel·la'), false], [si, true, cls]]);
/** Botons de tria (torns, absències, colors) dins d'un diàleg. */
function triaHTML(id, items, sel) {
  return `<div class="tria" id="${id}">${items.map((x) => `<button type="button" data-v="${esc(x.v)}" class="${x.v === sel ? 'on' : ''}" style="background:${x.color};color:${contrast(x.color)}" title="${esc(x.titol || '')}">${esc(x.codi)}${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</button>`).join('')}</div>`;
}
function lligaTria(id, fes) {
  $('#' + id).onclick = (e) => {
    const b = e.target.closest('[data-v]'); if (!b) return;
    $$('#' + id + ' button').forEach((x) => x.classList.toggle('on', x === b));
    fes(b.dataset.v);
  };
}
const colorsHTML = (sel) => triaHTML('d-colors', COLORS.map((c) => ({ v: c, color: c, codi: ' ' })), sel);

// ---------------- Navegació ----------------
let VACT = '';
let CUR = AVUI().slice(0, 8) + '01';
let ANY = +AVUI().slice(0, 4);
let PERIODE = 'mes';
let INI = { qui: 'enc', plant: '5t', pos: 0 };
let primerCop = true;

function posaVista(v) {
  if (!D.qs.length) v = 'inici';
  VACT = v;
  if (v !== 'inici') { D.aj.vista = v; desa(); }
  $$('.vista').forEach((s) => s.classList.toggle('activa', s.id === 'v-' + v));
  $$('.peu button').forEach((b) => b.classList.toggle('activa', b.dataset.vista === v));
  $('#peu').hidden = !D.qs.length;
  $('#barra-nav').hidden = !(v === 'quadrant' || v === 'recomptes');
  $('#tria-q').hidden = !D.qs.length;
  pinta();
  window.scrollTo(0, 0);
}
function pinta() {
  const q = Q();
  $('#nom-q').textContent = q ? q.nom : '';
  if (VACT === 'inici') pintaInici();
  else if (VACT === 'quadrant') pintaQuadrant();
  else if (VACT === 'meu') pintaMeu();
  else if (VACT === 'recomptes') pintaRecomptes();
  else if (VACT === 'equip') pintaEquip();
  else if (VACT === 'ajustos') pintaAjustos();
  else if (VACT === 'coinc') pintaCoinc();
}
function mou(dir) {
  if (VACT === 'recomptes' && PERIODE === 'any') CUR = `${+CUR.slice(0, 4) + dir}-${CUR.slice(5)}`;
  else { const d = TO.data(CUR); d.setMonth(d.getMonth() + dir); CUR = TO.iso(d); }
  pinta();
}
function titolNav() {
  const a = +CUR.slice(0, 4), m = +CUR.slice(5, 7) - 1;
  $('#titol-nav').textContent = VACT === 'recomptes' && PERIODE === 'any' ? String(a) : nomMes(a, m);
}

// ---------------- Primer cop: crear un quadrant ----------------
function pintaInici() {
  const P = TO.PLANTILLES.filter((p) => INI.qui === 'enc' || p.id !== 'ma');
  if (!P.some((p) => p.id === INI.plant)) INI.plant = P[0].id;
  const p = TO.PLANTILLES.find((x) => x.id === INI.plant);
  $('#i-qui').innerHTML = [['enc', T_("Sóc l'encarregat"), T_("Faig el quadrant de tot l'equip i hi apunto les absències.")], ['treb', T_('Sóc treballador'), T_('Només vull veure el meu torn de tot l\'any.')]]
    .map(([v, t, s]) => `<button class="opcio${INI.qui === v ? ' on' : ''}" data-qui="${v}"><b>${esc(t)}</b><small>${esc(s)}</small></button>`).join('');
  $('#i-plantilles').innerHTML = P.map((x) => `<button class="opcio${x.id === INI.plant ? ' on' : ''}" data-plant="${x.id}"><b>${esc(T_(x.nom))}</b><small>${esc(T_(x.desc))}</small></button>`).join('');
  const treb = INI.qui === 'treb';
  $('#i-inici-f').hidden = treb;
  $('#i-inici-ajuda').hidden = treb;
  if (!$('#i-inici').value) $('#i-inici').value = AVUI();
  // treballador: «Avui faig...» (posició dins del cicle); amb setmanes, «Aquesta setmana faig...»
  $('#i-equip-f').hidden = !treb || !p.cicle;
  if (treb && p.cicle) {
    const ops = opsAvui(p);
    if (INI.pos >= ops.length && !p.dilluns) INI.pos = 0;
    $('#i-equip-f').firstChild.textContent = T_('Què fas?') + ' ';
    $('#i-equip').innerHTML = ops.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('');
    if (ops.some(([v]) => v === INI.pos)) $('#i-equip').value = String(INI.pos);
    else INI.pos = ops[0][0];
  }
}
function creaQuadrant() {
  const p = TO.PLANTILLES.find((x) => x.id === INI.plant);
  const nom = $('#i-nom').value.trim();
  let q;
  if (INI.qui === 'treb') {
    const pos = +$('#i-equip').value || 0;
    q = TO.nouQuadrant(p.id, TO.sumaDies(AVUI(), p.cicle ? -pos : 0), nom, T_);
    const id = TO.nouId();
    q.persones.push({ id, nom: T_('Jo'), equip: q.equips.length ? q.equips[0].id : '', hores: 0 });
    D.jo[q.id] = id;
  } else q = TO.nouQuadrant(p.id, $('#i-inici').value || AVUI(), nom, T_);
  D.qs.push(q); D.actiu = q.id;
  $('#i-nom').value = '';
  desa();
  if (INI.qui === 'treb') posaVista('meu');
  else { posaVista('equip'); diu(T_('Quadrant creat. Ara afegeix-hi les persones.')); }
}

// ---------------- Quadrant del mes ----------------
function diesDelMes() {
  const a = +CUR.slice(0, 4), m = +CUR.slice(5, 7) - 1;
  return TO.dies(`${a}-${TO.pad(m + 1)}-01`, `${a}-${TO.pad(m + 1)}-${TO.pad(TO.diesMes(a, m))}`);
}
/** Persones agrupades per equip: [{ nom, persones }]. */
function grups(q) {
  const g = q.equips.map((e) => ({ nom: e.nom, persones: q.persones.filter((p) => p.equip === e.id) })).filter((x) => x.persones.length);
  const ma = q.persones.filter((p) => !q.equips.some((e) => e.id === p.equip));
  if (ma.length) g.push({ nom: q.equips.length ? T_('A mà') : '', persones: ma });
  return g;
}
function pintaQuadrant() {
  const q = Q(); if (!q) return;
  titolNav();
  const dies = diesDelMes(), avui = AVUI(), tf = TF();
  $('#q-buit').hidden = !!q.persones.length;
  $('#taula-caixa').hidden = !q.persones.length;
  const usT = new Set(), usA = new Set();
  const manc = {}, exces = {};
  for (const d of dies) {
    const m = TO.mancances(q, d, tf); if (m.length) manc[d] = m;
    const x = TO.excesAbs(q, d, tf); if (x.length) exces[d] = x;
  }
  const avisH = new Map(), avisS = [];
  for (const p of q.persones) for (const a of TO.descansos(q, p, dies[0], dies[dies.length - 1], tf)) {
    if (a.tipus === 'hores') avisH.set(p.id + '|' + a.dia, a); else avisS.push({ p, a });
  }
  let h = '<thead><tr><th class="nom"></th>';
  for (const d of dies) {
    const fe = TO.festiu(q, d, tf);
    const cls = [TO.diaSet(d) >= 5 ? 'cs' : '', fe ? 'festiu' : '', d === avui ? 'avui' : '', manc[d] || exces[d] ? 'falta' : ''].join(' ');
    h += `<th class="${cls}" title="${esc(fe ? T_(fe) : '')}">${esc(lletraDia(TO.diaSet(d)))}<b>${+d.slice(8)}</b></th>`;
  }
  h += '</tr></thead><tbody>';
  for (const g of grups(q)) {
    if (g.nom && q.equips.length > 1 || g.nom === T_('A mà')) h += `<tr class="eq-cap"><td colspan="${dies.length + 1}"><span>${esc(g.nom)}</span></td></tr>`;
    for (const p of g.persones) {
      h += `<tr><td class="nom" data-pers="${esc(p.id)}">${esc(p.nom)}</td>`;
      for (const d of dies) {
        const c = TO.casella(q, p, d, tf), a = aspecte(q, c);
        if (c.abs) usA.add(c.abs); else if (c.torn) usT.add(c.torn);
        const av = avisH.get(p.id + '|' + d);
        const cls = ['c', c.canvi ? 'canvi' : '', c.nota ? 'nota' : '', d === avui ? 'avui' : '', c.fora ? 'fora' : '', av ? 'avis' : ''].join(' ');
        const st = a ? ` style="background:${a.color};color:${contrast(a.color)}"` : '';
        const tit = [a ? a.nom + (a.hores ? ' ' + a.hores : '') : '', c.nota, c.fora ? T_('No hi treballa (alta o baixa)') : '',
          av ? T_('Només {h} h de descans des del torn anterior', { h: av.h.toLocaleString(LOCALE) }) : ''].filter(Boolean).join(' · ');
        h += `<td class="${cls}" data-p="${esc(p.id)}" data-d="${d}"${st} title="${esc(tit)}">${a ? esc(a.codi) : ''}</td>`;
      }
      h += '</tr>';
    }
  }
  // cobertura dels torns amb mínim
  for (const t of q.torns.filter((x) => q.minims[x.id] > 0)) {
    h += `<tr class="cob"><td class="nom">${esc(t.codi)} · ${esc(T_('mínim {n}', { n: q.minims[t.id] }))}</td>`;
    for (const d of dies) {
      const n = TO.cobertura(q, d, tf)[t.id] || 0, falta = (manc[d] || []).some((m) => m.torn === t.id && !m.funcio);
      h += `<td class="${falta ? 'falta' : ''}">${n}</td>`;
    }
    h += '</tr>';
  }
  $('#quadrant').innerHTML = h + '</tbody>';
  $('#q-llegenda').innerHTML = llegendaHTML(q, usT, usA);
  const llista = Object.entries(manc);
  $('#q-mancances').hidden = !llista.length;
  const nomF = (id) => (q.funcions.find((f) => f.id === id) || {}).nom || '?';
  const diaC = (d) => esc(fmt(d, { weekday: 'short', day: 'numeric' }));
  $('#q-mancances').innerHTML = `<h2>${esc(T_('Falta gent'))}</h2>` + llista.map(([d, ms]) => `<div class="mancanca"><b>${diaC(d)}</b> · ${ms.map((m) => esc(`${TO.tornDe(q, m.torn).nom}${m.funcio ? ' · ' + nomF(m.funcio) : ''}: ${m.n}/${m.min}`)).join(', ')}</div>`).join('');
  // avisos de descans i de massa gent de vacances
  const av = [];
  for (const [k, a] of avisH) { const p = q.persones.find((x) => x.id === k.split('|')[0]); av.push([a.dia, `<b>${diaC(a.dia)}</b> · ${esc(p.nom)}: ${esc(T_('només {h} h de descans des del torn anterior', { h: a.h.toLocaleString(LOCALE) }))}`]); }
  for (const { p, a } of avisS) av.push([a.dia, `<b>${diaC(a.dia)}</b> · ${esc(p.nom)}: ${esc(T_('{n} dies de festa en {d} dies', { n: a.n, d: q.festesEn }))}`]);
  const absL = D.abs.find((x) => q.limitAbs && x.id === q.limitAbs.abs);
  for (const [d, xs] of Object.entries(exces)) for (const x of xs) {
    const e = q.equips.find((y) => y.id === x.equip);
    av.push([d, `<b>${diaC(d)}</b> · ${esc(T_('{a}: {n} persones alhora (màxim {m})', { a: absL ? absL.nom : '?', n: x.n, m: x.max }))}${e ? ' · ' + esc(e.nom) : ''}`]);
  }
  av.sort((a, b) => a[0].localeCompare(b[0]));
  $('#q-avisos').hidden = !av.length;
  $('#q-avisos').innerHTML = `<h2>${esc(T_('Avisos'))}</h2>` + av.map(([, h]) => `<div class="mancanca">${h}</div>`).join('');
  if (primerCop && CUR.slice(0, 7) === avui.slice(0, 7)) {
    primerCop = false;
    requestAnimationFrame(() => { const th = $('#quadrant thead th.avui'); if (th) $('#taula-caixa').scrollLeft = Math.max(0, th.offsetLeft - 160); });
  }
}
function llegendaHTML(q, usT, usA) {
  const t = q.torns.filter((x) => usT.has(x.id)).map((x) => `<span>${xip(x.codi, x.color)} ${esc(x.nom)}${horesTorn(x) ? ' <small>' + esc(horesTorn(x)) + '</small>' : ''}</span>`);
  const a = D.abs.filter((x) => usA.has(x.id)).map((x) => `<span>${xip(x.codi, x.color)} ${esc(x.nom)}</span>`);
  return [...t, ...a].join('');
}

// ---------------- Canviar una casella ----------------
let DESFER = null;
function guardaDesfer(q) { DESFER = { id: q.id, canvis: JSON.stringify(q.canvis) }; }
function desfes() {
  const q = D.qs.find((x) => x.id === (DESFER && DESFER.id)); if (!q) return;
  q.canvis = JSON.parse(DESFER.canvis); DESFER = null; desa(); pinta();
}
async function editaCasella(pid, dia) {
  { const q0 = Q(), p0 = q0 && q0.persones.find((x) => x.id === pid);
    if (p0 && TO.fora(p0, dia)) { diu(T_('{p} no hi treballa aquest dia (mira l\'alta i la baixa a «Equip»).', { p: p0.nom })); return; } }
  const q = Q(); const p = q.persones.find((x) => x.id === pid); if (!p) return;
  const tf = TF(), c = TO.casella(q, p, dia, tf), patro = TO.tornDe(q, c.patro);
  let sel = c.abs ? 'a:' + c.abs : c.canvi && c.torn ? 't:' + c.torn : 'patro';
  const torns = q.torns.map((t) => ({ v: 't:' + t.id, color: t.color, codi: t.codi, sub: t.nom, titol: horesTorn(t) }));
  if (patro || !c.patro) torns.unshift({ v: 'patro', color: '#41506A', codi: patro ? '↺ ' + patro.codi : '∅', sub: patro ? T_('Com el patró') : T_('Res'), titol: '' });
  const abs = D.abs.map((a) => ({ v: 'a:' + a.id, color: a.color, codi: a.codi, sub: a.nom }));
  const altres = q.persones.filter((x) => x.id !== pid);
  const html = `<h2>${esc(p.nom)}</h2><p class="suau petit">${esc(diaLlarg(dia))}${patro ? ' · ' + esc(T_('pel patró: {t}', { t: patro.nom + (horesTorn(patro) ? ' ' + horesTorn(patro) : '') })) : ''}</p>
    <div class="camp">${esc(T_('Torn'))}</div>${triaHTML('d-torns', torns, sel)}
    <div class="camp">${esc(T_('Absència'))}</div>${triaHTML('d-abs', abs, sel)}
    <label class="camp">${esc(T_('Fins al (inclòs)'))}<input type="date" id="d-fins" value="${dia}" min="${dia}"></label>
    <label class="fila petit"><span>${esc(T_('Només el mateix dia de la setmana'))}</span><input type="checkbox" class="interruptor" id="d-cada7"></label>
    <label class="camp">${esc(T_('Nota'))}<input id="d-nota" maxlength="200" value="${esc(c.nota)}"></label>
    ${altres.length ? `<label class="camp">${esc(T_('O canvia el torn amb...'))}<select id="d-amb"><option value="">—</option>${altres.map((x) => { const a = aspecte(q, TO.casella(q, x, dia, tf)); return `<option value="${esc(x.id)}">${esc(x.nom)}${a ? ' (' + esc(a.codi) + ')' : ''}</option>`; }).join('')}</select></label>` : ''}`;
  const pr = dialeg(html, [[T_('Cancel·la'), null], [T_('Desa'), 'ok', 'primari']]);
  const marca = (v) => { sel = v; $$('#d-torns button, #d-abs button').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); };
  lligaTria('d-torns', marca); lligaTria('d-abs', marca);
  if ($('#d-amb')) $('#d-amb').onchange = (e) => { const off = !!e.target.value; ['#d-fins', '#d-cada7'].forEach((s) => { $(s).disabled = off; }); };
  if (await pr !== 'ok') return;
  const amb = $('#d-amb') ? $('#d-amb').value : '', fins = $('#d-fins').value && $('#d-fins').value >= dia ? $('#d-fins').value : dia;
  const cada7 = $('#d-cada7').checked, nota = $('#d-nota').value.trim();
  guardaDesfer(q);
  if (amb) {
    TO.intercanvia(q, p, q.persones.find((x) => x.id === amb), dia, tf);
    if (nota !== c.nota) TO.posaCanvi(q, p.id, dia, valorCasella(q, p, dia), nota);
  } else {
    const dies = TO.dies(dia, fins).filter((d, i) => !cada7 || i % 7 === 0).slice(0, 800);
    for (const d of dies) {
      let v = null;
      if (sel.startsWith('a:')) v = { a: sel.slice(2) };
      else if (sel.startsWith('t:') && sel.slice(2) !== TO.tornPatro(q, p, d, tf)) v = { t: sel.slice(2) };
      TO.posaCanvi(q, p.id, d, v, d === dia ? nota : undefined);
    }
  }
  desa(); pinta();
  diu(T_('Desat'), T_('Desfés'), desfes);
}
/** El canvi que té ara una casella (per tornar-lo a posar amb una altra nota). */
function valorCasella(q, p, d) { const c = q.canvis[p.id + '|' + d]; return c ? (c.a ? { a: c.a } : c.t ? { t: c.t } : null) : null; }

// ---------------- El meu torn ----------------
function persJo(q) {
  let id = D.jo[q.id];
  if (!q.persones.some((p) => p.id === id)) id = q.persones.length ? q.persones[0].id : '';
  return q.persones.find((p) => p.id === id) || null;
}
function pintaMeu() {
  const q = Q(); if (!q) return;
  const p = persJo(q), tf = TF();
  $('#m-pers').innerHTML = q.persones.map((x) => `<option value="${esc(x.id)}">${esc(x.nom)}</option>`).join('');
  if (!p) {
    $('#m-avui').innerHTML = `<div class="buit">${esc(T_('Encara no hi ha ningú al quadrant. Afegeix-hi persones a «Equip».'))}</div>`;
    ['#m-propers', '#m-calendari', '#m-llegenda', '#m-resum'].forEach((s) => { $(s).innerHTML = ''; });
    return;
  }
  $('#m-pers').value = p.id;
  const avui = AVUI();
  const ca = TO.casella(q, p, avui, tf), a = aspecte(q, ca);
  const dema = aspecte(q, TO.casella(q, p, TO.sumaDies(avui, 1), tf));
  $('#m-avui').innerHTML = `<div class="gros" style="background:${a ? a.color : '#31405A'};color:${a ? contrast(a.color) : '#F6EFE2'}">${esc(a ? a.codi : '–')}</div>
    <div><div class="s">${esc(T_('Avui'))}</div><div class="t">${esc(a ? a.nom : T_('Res'))}</div>
    <div class="s">${esc(a && a.hores ? a.hores : '')}${ca.nota ? ' · ' + esc(ca.nota) : ''}</div>
    <div class="s">${esc(T_('Demà'))}: ${esc(dema ? dema.nom + (dema.hores ? ' ' + dema.hores : '') : T_('Res'))}</div></div>`;
  let h = '';
  for (let i = 1; i <= 7; i++) {
    const d = TO.sumaDies(avui, i), x = aspecte(q, TO.casella(q, p, d, tf));
    h += `<div data-meu="${d}">${esc(lletraDia(TO.diaSet(d)))} ${+d.slice(8)}<br>${x ? xip(x.codi, x.color) : '–'}</div>`;
  }
  $('#m-propers').innerHTML = h;
  // calendari de l'any
  $('#m-any').textContent = ANY;
  const usT = new Set(), usA = new Set();
  const primer = D.aj.primer;
  let cal = '';
  for (let m = 0; m < 12; m++) {
    const d1 = `${ANY}-${TO.pad(m + 1)}-01`, des = (TO.diaSet(d1) - (primer === 0 ? 6 : 0) + 7) % 7;
    cal += `<div class="mes-mini"><h3>${esc(nomMesCurt(ANY, m))}</h3><div class="g">`;
    for (let k = 0; k < 7; k++) cal += `<span class="ds">${esc(lletraDia((k + (primer === 0 ? 6 : 0)) % 7))}</span>`;
    for (let k = 0; k < des; k++) cal += '<span class="buida"></span>';
    for (let i = 0; i < TO.diesMes(ANY, m); i++) {
      const d = TO.sumaDies(d1, i), c = TO.casella(q, p, d, tf), x = aspecte(q, c);
      if (c.abs) usA.add(c.abs); else if (c.torn) usT.add(c.torn);
      const cls = [TO.festiu(q, d, tf) ? 'festiu' : '', d === avui ? 'avui' : '', c.canvi ? 'canvi' : ''].join(' ');
      cal += `<span class="${cls}" data-meu="${d}"${x ? ` style="background:${x.color};color:${contrast(x.color)}"` : ''} title="${esc(x ? x.nom : '')}">${i + 1}</span>`;
    }
    cal += '</div></div>';
  }
  $('#m-calendari').innerHTML = cal;
  $('#m-llegenda').innerHTML = llegendaHTML(q, usT, usA);
  const r = TO.recompte(q, p, `${ANY}-01-01`, `${ANY}-12-31`, tf, D.abs);
  const fila = (t, v) => `<div class="resum-fila"><span>${esc(t)}</span><b>${esc(v)}</b></div>`;
  let res = `<h2>${esc(T_('Resum de {a}', { a: ANY }))}</h2>` + fila(T_('Hores de feina'), hm(r.min));
  if (r.justif) res += fila(T_('Hores justificades'), hm(r.justif));
  if (p.hores) { const dif = r.min + r.justif - p.hores * 60; res += fila(T_('Respecte al conveni ({n} h)', { n: p.hores }), (dif >= 0 ? '+' : '−') + hm(Math.abs(dif))); }
  res += fila(T_('Dies de feina'), r.dies) + fila(T_('Nits'), r.nits) + fila(T_('Caps de setmana'), r.capsSetm) + fila(T_('Festius treballats'), r.festius);
  for (const [id, n] of Object.entries(r.perAbs)) { const ab = absDe(id); res += fila(ab ? ab.nom : '?', n); }
  const s = TO.sobrers(q, p, ANY, tf, D.abs, 'ds');
  if (s && s.n < 0) res += fila(T_('Torns que falten per arribar al conveni'), -s.n);
  else if (s && (s.n || s.posats)) res += fila(T_('Dies sobrers'), s.n + (s.posats ? ' · ' + T_('{n} ja posats', { n: s.posats }) : ''));
  $('#m-resum').innerHTML = res;
}

// ---------------- Recomptes ----------------
function pintaRecomptes() {
  const q = Q(); if (!q) return;
  titolNav();
  $$('#r-periode .xip').forEach((b) => b.classList.toggle('on', b.dataset.periode === PERIODE));
  const a = +CUR.slice(0, 4), m = +CUR.slice(5, 7) - 1;
  const [desde, fins] = PERIODE === 'any' ? [`${a}-01-01`, `${a}-12-31`] : [`${a}-${TO.pad(m + 1)}-01`, `${a}-${TO.pad(m + 1)}-${TO.pad(TO.diesMes(a, m))}`];
  const tf = TF();
  const files = q.persones.map((p) => ({ p, r: TO.recompte(q, p, desde, fins, tf, D.abs) }));
  const tornsF = q.torns.filter((t) => t.feina && files.some((x) => x.r.perTorn[t.id]));
  const absU = D.abs.filter((ab) => files.some((x) => x.r.perAbs[ab.id]));
  const conveni = q.persones.some((p) => p.hores);
  let h = `<thead><tr><th>${esc(T_('Persona'))}</th><th>${esc(T_('Hores'))}</th><th>${esc(T_('Justif.'))}</th>${conveni ? `<th title="${esc(T_('Saldo acumulat des de l\'1 de gener fins al final del període, comparat amb les hores del conveni'))}">${esc(T_('Bossa d\'hores'))}</th>` : ''}<th>${esc(T_('Dies'))}</th><th>${esc(T_('Nits'))}</th><th>${esc(T_('Caps de setm.'))}</th><th>${esc(T_('Festius'))}</th>`;
  h += tornsF.map((t) => `<th>${xip(t.codi, t.color)}</th>`).join('') + absU.map((x) => `<th>${xip(x.codi, x.color)}</th>`).join('') + '</tr></thead><tbody>';
  for (const { p, r } of files) {
    h += `<tr><td>${esc(p.nom)}</td><td>${esc(hm(r.min))}</td><td>${r.justif ? esc(hm(r.justif)) : '–'}</td>`;
    if (conveni) {
      const b = p.hores ? TO.bossa(q, p, a, tf, D.abs, fins) : [];
      const dif = b.length ? b[b.length - 1].saldo : 0;
      h += p.hores ? `<td class="${dif >= 0 ? 'mes' : 'menys'} enllac" data-bossa="${esc(p.id)}">${dif >= 0 ? '+' : '−'}${esc(hm(Math.abs(dif)))}</td>` : '<td>–</td>';
    }
    h += `<td>${r.dies}</td><td>${r.nits}</td><td>${r.capsSetm}</td><td>${r.festius}</td>`;
    h += tornsF.map((t) => `<td>${r.perTorn[t.id] || ''}</td>`).join('') + absU.map((x) => `<td>${r.perAbs[x.id] || ''}</td>`).join('') + '</tr>';
  }
  if (!files.length) h += `<tr><td colspan="8" class="buit">${esc(T_('Encara no hi ha ningú al quadrant. Afegeix-hi persones a «Equip».'))}</td></tr>`;
  $('#recompte').innerHTML = h + '</tbody>';
}

/** Bossa d'hores d'una persona, mes a mes. */
async function mostraBossa(pid) {
  const q = Q(), p = q.persones.find((x) => x.id === pid); if (!p) return;
  const a = +CUR.slice(0, 4), b = TO.bossa(q, p, a, TF(), D.abs), avui = AVUI();
  const sg = (m) => (m >= 0 ? '+' : '−') + hm(Math.abs(m));
  const files = b.map((x) => {
    const futur = `${a}-${TO.pad(x.mes + 1)}-01` > avui;
    return `<tr class="${futur ? 'futur' : ''}"><td>${esc(nomMesCurt(a, x.mes))}</td><td>${esc(hm(x.fet))}</td><td>${esc(hm(x.toca))}</td><td class="${x.fet - x.toca >= 0 ? 'mes' : 'menys'}">${esc(sg(x.fet - x.toca))}</td><td class="${x.saldo >= 0 ? 'mes' : 'menys'}"><b>${esc(sg(x.saldo))}</b></td></tr>`;
  }).join('');
  await dialeg(`<h2>${esc(T_('Bossa d\'hores'))} · ${esc(p.nom)} · ${a}</h2>
    <p class="suau petit">${esc(T_('{h} h l\'any segons el conveni, repartides pels dies que hi treballa. Les vacances i baixes que compten hi sumen. En gris, els mesos que encara han de venir (com està previst ara).', { h: p.hores }))}</p>
    <div class="taula-caixa"><table class="recompte bossa"><thead><tr><th>${esc(T_('Mes'))}</th><th>${esc(T_('Fetes'))}</th><th>${esc(T_('Toquen'))}</th><th>${esc(T_('Del mes'))}</th><th>${esc(T_('Saldo'))}</th></tr></thead><tbody>${files}</tbody></table></div>`,
  [[T_("D'acord"), 'ok', 'primari']]);
}

// ---------------- Dies sobrers ----------------
/** Tipus d'absència dels dies sobrers (es crea el primer cop). No compta com a feina: és el dia que es deixa de fer. */
function absSobrer() {
  let a = absDe('ds');
  if (!a) { a = { id: 'ds', codi: 'DS', nom: T_('Dia sobrer'), color: '#F2C94C', compta: false }; D.abs.push(a); desa(); }
  return a;
}
const signeH = (m) => (m >= 0 ? '+' : '−') + hm(Math.abs(m));
function textSobrers(s) {
  if (!s) return '–';
  if (s.n > 0) return T_('en sobren {n}', { n: s.n });
  if (s.n < 0) return T_('en falten {n}', { n: -s.n });
  return T_('cap');
}
/** Taula de dies sobrers de l'any: hores previstes, conveni, i on posar els que sobren. Treballador: només la seva fila. */
async function diesSobrers() {
  const q = Q(); if (!q) return;
  const any = VACT === 'recomptes' ? +CUR.slice(0, 4) : ANY;
  const tf = TF(), ds = absSobrer();
  const jo = VACT === 'meu' ? persJo(q) : null;
  const llista = jo ? [jo] : q.persones;
  const files = llista.map((p) => ({ p, s: TO.sobrers(q, p, any, tf, D.abs, ds.id) }));
  const ambConveni = files.filter((f) => f.s);
  const pendents = ambConveni.filter((f) => f.s.n > 0);
  let h = `<h2>${esc(T_('Dies sobrers {a}', { a: any }))}</h2>
    <p class="suau petit">${esc(T_('Les hores que surten del quadrant (amb els canvis i les absències) comparades amb les del conveni. Si en sobren, són dies de feina que es poden fer de festa (dies sobrers); si en falten, són torns que caldrà fer de més.'))}</p>`;
  if (!ambConveni.length) {
    h += `<p>${esc(T_('Posa les hores l\'any del conveni a cada persona (a «Equip») i et dirà quants dies sobren o falten.'))}</p>`;
    await dialeg(h, [[T_("D'acord"), 'ok', 'primari']]);
    return;
  }
  h += `<div class="taula-caixa"><table class="recompte"><thead><tr><th>${esc(T_('Persona'))}</th><th>${esc(T_('Previstes'))}</th><th>${esc(T_('Conveni'))}</th><th>${esc(T_('Diferència'))}</th><th>${esc(T_('Dies sobrers'))}</th><th>${esc(T_('Ja posats'))}</th></tr></thead><tbody>`;
  for (const { p, s } of files) {
    if (!s) { h += `<tr><td>${esc(p.nom)}</td><td colspan="5" class="suau">${esc(T_('sense hores de conveni'))}</td></tr>`; continue; }
    h += `<tr><td>${esc(p.nom)}</td><td>${esc(hm(s.fet))}</td><td>${esc(hm(s.toca))}</td><td class="${s.dif >= 0 ? 'mes' : 'menys'}">${esc(signeH(s.dif))}</td><td><b>${esc(textSobrers(s))}</b></td><td>${s.posats || '–'}</td></tr>`;
  }
  h += `</tbody></table></div><p class="suau petit">${esc(T_('Un dia sobrer val el torn mitjà de cada persona. Els dies sobrers es marquen al quadrant com una absència («{a}») que no compta com a feina.', { a: ds.nom }))}</p>`;
  const any0 = any === +AVUI().slice(0, 4) ? AVUI() : `${any}-01-01`;
  if (any < +AVUI().slice(0, 4)) h += `<p class="suau petit">${esc(T_('Aquest any ja ha passat.'))}</p>`;
  const pot = pendents.length && any >= +AVUI().slice(0, 4);
  const r = await dialeg(h, pot ? [[T_('Tanca'), null], [T_('Proposa on posar-los'), 'proposa', 'primari']] : [[T_("D'acord"), 'ok', 'primari']]);
  if (r !== 'proposa') return;
  // proposta: una persona darrere l'altra, perquè la cobertura tingui en compte els que ja s'han posat
  const prova = JSON.parse(JSON.stringify(q));
  const prop = [];
  for (const { p, s } of pendents) {
    const pp = prova.persones.find((x) => x.id === p.id);
    const dd = TO.proposaSobrers(prova, pp, s.n, any0, `${any}-12-31`, tf);
    for (const d of dd) prova.canvis[p.id + '|' + d] = { a: ds.id };
    prop.push({ p, dies: dd, n: s.n });
  }
  const fmtD = (d) => fmt(d, { day: 'numeric', month: 'short' });
  const ok = await dialeg(`<h2>${esc(T_('On posar els dies sobrers'))}</h2>
    <p class="suau petit">${esc(T_('Repartits per l\'any, en dies que allarguen una festa i sense deixar cap torn per sota del mínim. Després els pots moure tocant la casella del quadrant.'))}</p>
    ${prop.map(({ p, dies, n }) => `<div class="resum-fila" style="display:block"><b>${esc(p.nom)}</b> <small class="suau">${esc(dies.length < n ? T_('{a} de {n} (no hi ha prou dies de feina)', { a: dies.length, n }) : dies.length === 1 ? T_('1 dia') : T_('{n} dies', { n: dies.length }))}</small><br><span class="petit">${esc(dies.map(fmtD).join(', ') || '–')}</span></div>`).join('')}`,
  [[T_('Cancel·la'), null], [T_('Posa\'ls al quadrant'), 'ok', 'primari']]);
  if (ok !== 'ok') return;
  guardaDesfer(q);
  let n = 0;
  for (const { p, dies } of prop) for (const d of dies) { q.canvis[p.id + '|' + d] = Object.assign({}, q.canvis[p.id + '|' + d], { a: ds.id }); delete q.canvis[p.id + '|' + d].t; n++; }
  desa(); pinta();
  diu(T_('{n} dies sobrers posats al quadrant', { n }), T_('Desfés'), desfes);
}

// ---------------- Comparador de sistemes ----------------
const METRIQUES = [
  ['equips', 'Equips (persones per cobrir un lloc)', null],
  ['min', 'Hores l\'any', 'h'],
  ['dif', 'Respecte al conveni', 'hs'],
  ['sobrers', 'Dies sobrers (o que falten)', 's'],
  ['dies', 'Dies de feina', ''],
  ['festa', 'Dies de festa', ''],
  ['nits', 'Nits', ''],
  ['dissDium', 'Dissabtes i diumenges treballats', ''],
  ['capsLliures', 'Caps de setmana sencers de festa', ''],
  ['festius', 'Festius treballats', ''],
  ['maxRatxa', 'Festa més llarga (dies seguits)', ''],
];
// quin valor és millor per al treballador (1: més és millor, -1: menys és millor)
const MILLOR = { min: -1, dies: -1, festa: 1, nits: -1, dissDium: -1, capsLliures: 1, festius: -1, maxRatxa: 1 };
function sistemesPerComparar() {
  const q = Q(), o = [];
  if (q && q.cicle.length) o.push({ id: 'q', nom: q.nom, q });
  for (const p of TO.PLANTILLES) if (p.cicle) o.push({ id: p.id, nom: T_(p.nom), q: TO.nouQuadrant(p.id, '2020-01-06', '', T_) });
  return o;
}
function valorMetrica(c, k, tipus) {
  if (k === 'equips') return { v: c.equips, t: String(c.equips) };
  const v = c.mitjana[k], [a, b] = c.rang[k];
  const f = (x) => tipus === 'h' ? hm(x) : tipus === 'hs' ? signeH(x) : String(Math.round(x));
  const r = Math.round(tipus && tipus !== 's' ? a / 60 : a) !== Math.round(tipus && tipus !== 's' ? b / 60 : b) ? `${f(a)} – ${f(b)}` : '';
  return { v, t: f(v), r };
}
/** Compara 2 o més sistemes de torns: hores, nits, caps de setmana, dies sobrers... (de mitjana per persona). */
async function comparaSistemes() {
  const sist = sistemesPerComparar();
  const q = Q();
  const hores0 = q ? (q.persones.map((p) => p.hores).filter(Boolean).sort((a, b) => q.persones.filter((p) => p.hores === b).length - q.persones.filter((p) => p.hores === a).length)[0] || '') : '';
  const sel = new Set([...(sist[0] && sist[0].id === 'q' ? ['q'] : []), ...['5t', '4t', '3t'].filter((id) => !(q && q.plantilla === id && sist[0] && sist[0].id === 'q'))].slice(0, 3));
  let any = VACT === 'recomptes' ? +CUR.slice(0, 4) : ANY, hores = +hores0 || 0;
  const pr = dialeg(`<h2>${esc(T_('Compara sistemes de torns'))}</h2>
    <p class="suau petit">${esc(T_('Què canvia per a cada persona si es passa d\'un sistema a un altre. Són mitjanes de tots els equips (entre parèntesis, el que menys i el que més), sense canvis ni absències.'))}</p>
    <div class="xips" id="d-sist">${sist.map((s) => `<button class="xip${sel.has(s.id) ? ' on' : ''}" data-sist="${esc(s.id)}">${esc(s.nom)}</button>`).join('')}</div>
    <label class="fila"><span>${esc(T_('Any'))}</span><input type="number" id="d-any" min="2000" max="2100" value="${any}"></label>
    <label class="fila"><span>${esc(T_('Hores l\'any del conveni'))}</span><input type="number" id="d-hores" min="0" max="3000" value="${hores || ''}" placeholder="1752"></label>
    <div class="taula-caixa"><table class="recompte compara" id="d-compara"></table></div>`,
  [[T_('Tanca'), null], [T_('📄 PDF'), 'pdf', 'primari']]);
  const calcula = () => {
    const tria = sist.filter((s) => sel.has(s.id));
    return tria.map((s) => ({ s, c: TO.comparaSistema(s.q, any, TF(), hores) }));
  };
  const pintaT = () => {
    const res = calcula();
    if (!res.length) { $('#d-compara').innerHTML = `<tbody><tr><td class="buit">${esc(T_('Tria almenys un sistema.'))}</td></tr></tbody>`; return; }
    let h = `<thead><tr><th></th>${res.map(({ s }) => `<th>${esc(s.nom)}</th>`).join('')}</tr></thead><tbody>`;
    for (const [k, nom, tipus] of METRIQUES) {
      if ((k === 'dif' || k === 'sobrers') && !hores) continue;
      const vals = res.map(({ c }) => valorMetrica(c, k, tipus));
      const dir = MILLOR[k];
      const best = dir && res.length > 1 ? (dir > 0 ? Math.max : Math.min)(...vals.map((x) => x.v)) : null;
      const sob = k === 'sobrers';
      h += `<tr><td>${esc(T_(nom))}</td>${vals.map((x, i) => `<td class="${best !== null && Math.abs(x.v - best) < 0.5 && vals.some((y) => Math.abs(y.v - best) >= 0.5) ? 'millor' : ''}">${esc(sob ? textSobrers({ n: Math.round(res[i].c.mitjana.sobrers) }) : x.t)}${x.r && !sob ? `<small>${esc(x.r)}</small>` : ''}</td>`).join('')}</tr>`;
    }
    $('#d-compara').innerHTML = h + '</tbody>';
  };
  $('#d-sist').onclick = (e) => { const b = e.target.closest('[data-sist]'); if (!b) return; e.preventDefault(); const id = b.dataset.sist; sel.has(id) ? sel.delete(id) : sel.add(id); b.classList.toggle('on', sel.has(id)); pintaT(); };
  $('#d-any').onchange = (e) => { const v = Math.round(+e.target.value); if (v >= 2000 && v <= 2100) { any = v; pintaT(); } };
  $('#d-hores').oninput = (e) => { hores = Math.max(0, Math.min(3000, Math.round(+e.target.value || 0))); pintaT(); };
  pintaT();
  if (await pr !== 'pdf') return;
  const res = calcula(); if (!res.length) return;
  const files = METRIQUES.filter(([k]) => hores || (k !== 'dif' && k !== 'sobrers')).map(([k, nom, tipus]) => [T_(nom), ...res.map(({ c }) => { if (k === 'sobrers') return textSobrers({ n: Math.round(c.mitjana.sobrers) }); const x = valorMetrica(c, k, tipus); return x.r ? `${x.t} (${x.r})` : x.t; })]);
  const sub = T_('Any {a}', { a: any }) + (hores ? ' · ' + T_('conveni de {h} h', { h: hores }) : '');
  desaFitxer(`torns-comparacio-${any}.pdf`, INFORMES.taulaPDF(T_('Comparació de sistemes de torns'), sub, ['', ...res.map(({ s }) => s.nom)], files,
    T_('Mitjanes per persona de tots els equips (entre parèntesis, el que menys i el que més). Sense canvis ni absències; amb els festius de l\'any.'), opcsPDF()), 'application/pdf');
}

// ---------------- Quan coincidim? ----------------
/** Quadrant i persona d'una referència { q, p } (dels meus quadrants o dels calendaris afegits). */
function resolRef(r) {
  const q = D.qs.find((x) => x.id === r.q) || D.altres.find((x) => x.id === r.q);
  const p = q && q.persones.find((x) => x.id === r.p);
  return p ? { q, p } : null;
}
function gentCoinc() {
  const q = Q(), jo = q && persJo(q);
  if (!jo) return [];
  const altres = D.coinc.map(resolRef).filter((x) => x && x.p !== jo);
  return [{ q, p: jo, jo: true }, ...altres];
}
function pintaCoinc() {
  const gent = gentCoinc();
  $('#c-gent').innerHTML = gent.map((g, i) => g.jo ? `<span class="xip on">${esc(g.p.nom)}</span>` : `<button class="xip" data-treucoinc="${i - 1}" title="${esc(T_('Treu'))}">${esc(g.p.nom)}${g.q.nom !== g.p.nom ? ` <small class="suau">${esc(g.q.nom)}</small>` : ''} ✕</button>`).join('');
  $('#c-any').textContent = ANY;
  if (gent.length < 2) {
    $('#c-resum').innerHTML = `<p class="suau">${esc(T_('Afegeix algú per veure quan coincidiu.'))}</p>`;
    $('#c-calendari').innerHTML = ''; $('#c-llegenda').innerHTML = '';
    return;
  }
  const tf = TF(), avui = AVUI();
  const cc = TO.coincidencies(gent, `${ANY}-01-01`, `${ANY}-12-31`, tf);
  const r = TO.resumCoinc(cc, avui);
  const fila = (t, v) => `<div class="resum-fila"><span>${esc(t)}</span><b>${esc(v)}</b></div>`;
  let h = `<h2>${esc(T_('Junts el {a}', { a: ANY }))}</h2>` + fila(T_('Dies de festa alhora'), r.festa) + fila(T_('Caps de setmana sencers'), r.caps) + fila(T_('Vespres lliures (a partir de les 16 h)'), r.vespre);
  if (r.max > 1) h += fila(T_('Festa més llarga junts'), T_('{n} dies, des del {d}', { n: r.max, d: fmt(r.maxDesde, { day: 'numeric', month: 'long' }) }));
  if (r.proper) h += fila(T_('Propera festa junts'), fmt(r.proper, { weekday: 'long', day: 'numeric', month: 'long' }));
  $('#c-resum').innerHTML = h;
  const tipus = Object.fromEntries(cc.map((c) => [c.dia, c.tipus]));
  const primer = D.aj.primer;
  let cal = '';
  for (let m = 0; m < 12; m++) {
    const d1 = `${ANY}-${TO.pad(m + 1)}-01`, des = (TO.diaSet(d1) - (primer === 0 ? 6 : 0) + 7) % 7;
    cal += `<div class="mes-mini"><h3>${esc(nomMesCurt(ANY, m))}</h3><div class="g">`;
    for (let k = 0; k < 7; k++) cal += `<span class="ds">${esc(lletraDia((k + (primer === 0 ? 6 : 0)) % 7))}</span>`;
    for (let k = 0; k < des; k++) cal += '<span class="buida"></span>';
    for (let i = 0; i < TO.diesMes(ANY, m); i++) {
      const d = TO.sumaDies(d1, i), t = tipus[d];
      const cls = [t === 'festa' ? 'cf' : t === 'vespre' ? 'cv' : '', TO.festiu(Q(), d, tf) ? 'festiu' : '', d === avui ? 'avui' : ''].join(' ');
      cal += `<span class="${cls}" data-coinc="${d}">${i + 1}</span>`;
    }
    cal += '</div></div>';
  }
  $('#c-calendari').innerHTML = cal;
  $('#c-llegenda').innerHTML = `<span><i class="mostra" style="background:#4CC38A"></i>${esc(T_('Festa tots'))}</span><span><i class="mostra" style="background:#2F6B52"></i>${esc(T_('Vespre lliure tots'))}</span>`;
}
async function diaCoinc(dia) {
  const tf = TF();
  const files = gentCoinc().map(({ q, p }) => {
    const c = TO.casella(q, p, dia, tf), a = aspecte(q, c);
    return `<div class="resum-fila"><span>${esc(p.nom)}</span><span>${a ? xip(a.codi, a.color) + ' ' + esc(a.nom) + (a.hores ? `<small>${esc(a.hores)}</small>` : '') : '–'}</span></div>`;
  }).join('');
  await dialeg(`<h2>${esc(diaLlarg(dia))}</h2><div class="coinc-dia">${files}</div>`, [[T_("D'acord"), 'ok', 'primari']]);
}
/** Opcions de «Què fa avui?» d'una plantilla: [[posició dins del cicle, text]]. */
function opsAvui(p) {
  const ops = [];
  if (!p.cicle) return ops;
  if (p.dilluns) {
    for (let k = 0; k * 7 < p.cicle.length; k++) {
      const l = [...p.cicle.slice(k * 7, k * 7 + 7)].find((x) => x !== 'F') || 'F';
      ops.push([k * 7 + TO.diaSet(AVUI()), T_('Aquesta setmana: {t}', { t: T_(TO.TORNS_BASE[l].nom) })]);
    }
  } else {
    let ant = '', n = 0;
    [...p.cicle].forEach((l, i) => { n = l === ant ? n + 1 : 1; ant = l; ops.push([i, T_('Avui: {t} (dia {n})', { t: T_(TO.TORNS_BASE[l].nom), n })]); });
  }
  return ops;
}
async function afegeixCoinc() {
  const gent = gentCoinc();
  const ja = new Set(gent.map((g) => g.q.id + '|' + g.p.id));
  const grupsQ = D.qs.map((q) => ({ q, pp: q.persones.filter((p) => !ja.has(q.id + '|' + p.id)) })).filter((x) => x.pp.length);
  const P = TO.PLANTILLES.filter((p) => p.cicle);
  const html = `<h2>${esc(T_('Afegeix algú'))}</h2>
    ${grupsQ.length ? `<label class="camp">${esc(T_('D\'un quadrant que tens'))}<select id="d-ref"><option value="">—</option>${grupsQ.map(({ q, pp }) => `<optgroup label="${esc(q.nom)}">${pp.map((p) => `<option value="${esc(q.id + '|' + p.id)}">${esc(p.nom)}</option>`).join('')}</optgroup>`).join('')}</select></label>
    <p class="suau petit centre">${esc(T_('o bé'))}</p>` : ''}
    <div class="camp">${esc(T_('Una persona que fa un altre sistema'))}</div>
    <label class="camp">${esc(T_('Nom'))}<input id="d-nom" maxlength="40" placeholder="${esc(T_('La meva parella'))}"></label>
    <label class="camp">${esc(T_('Sistema'))}<select id="d-plant">${P.map((p) => `<option value="${p.id}">${esc(T_(p.nom))}</option>`).join('')}</select></label>
    <label class="camp">${esc(T_('Què fa?'))}<select id="d-pos"></select></label>
    <p class="suau petit">${esc(T_('Si t\'ha passat el fitxer del seu quadrant, obre\'l a Ajustos (📂 Obre un fitxer) i després tria-la aquí dalt.'))}</p>`;
  const pr = dialeg(html, [[T_('Cancel·la'), null], [T_('Afegeix'), 'ok', 'primari']]);
  const posa = () => { const p = P.find((x) => x.id === $('#d-plant').value); $('#d-pos').innerHTML = opsAvui(p).map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join(''); };
  $('#d-plant').value = '5t'; posa();
  $('#d-plant').onchange = posa;
  if (await pr !== 'ok') return;
  const ref = $('#d-ref') ? $('#d-ref').value : '';
  if (ref) { const [q, p] = ref.split('|'); D.coinc.push({ q, p }); }
  else {
    const p = P.find((x) => x.id === $('#d-plant').value), pos = +$('#d-pos').value || 0;
    const nom = $('#d-nom').value.trim().slice(0, 40) || T_('Una altra persona');
    const q = TO.nouQuadrant(p.id, TO.sumaDies(AVUI(), -pos), nom, T_);
    const id = TO.nouId();
    q.persones.push({ id, nom, equip: q.equips[0].id, hores: 0 });
    D.altres.push(q);
    D.coinc.push({ q: q.id, p: id });
  }
  desa(); pinta();
}
function treuCoinc(i) {
  const r = D.coinc.filter((x) => resolRef(x) && resolRef(x).p !== persJo(Q()))[i];
  if (!r) return;
  D.coinc = D.coinc.filter((x) => x !== r);
  if (!D.coinc.some((x) => x.q === r.q)) D.altres = D.altres.filter((q) => q.id !== r.q);   // calendari afegit a mà: fora
  desa(); pinta();
}

// ---------------- Configuració del quadrant ----------------
function pintaEquip() {
  const q = Q(); if (!q) return;
  $('#q-nom').value = q.nom; $('#q-inici').value = q.inici; $('#q-festius').checked = q.festiusFesta;
  const setm = q.cicle.length % 7 === 0 && TO.diaSet(q.inici) === 0;
  $('#q-cicle').innerHTML = q.cicle.length ? q.cicle.map((id, i) => {
    const t = TO.tornDe(q, id) || { codi: '?', color: '#8FA3BF' };
    return `<button data-cicle="${i}" style="background:${t.color};color:${contrast(t.color)}">${esc(t.codi)}<small>${setm ? esc(lletraDia(i % 7)) : i + 1}</small></button>`;
  }).join('') : `<p class="suau petit">${esc(T_('Sense cicle: el quadrant es fa a mà.'))}</p>`;
  $('#q-torns').innerHTML = q.torns.map((t) => `<div class="llista-fila" data-torn="${esc(t.id)}">${xip(t.codi, t.color)}<span class="t">${esc(t.nom)}<small>${esc(t.feina ? horesTorn(t) + ' · ' + hm(TO.durada(t)) : T_('No és de feina'))}</small></span><span class="acc">›</span></div>`).join('');
  $('#q-equips').innerHTML = q.equips.map((e) => `<div class="llista-fila" data-equip="${esc(e.id)}"><span class="t">${esc(e.nom)}<small>${esc(T_('Desplaçament: {n} dies', { n: e.desf }))} · ${esc(persones(q.persones.filter((p) => p.equip === e.id).length))}</small></span><span class="acc">›</span></div>`).join('')
    || `<p class="suau petit">${esc(T_('Sense equips: cada persona va a mà.'))}</p>`;
  const nomF = (id) => (q.funcions.find((f) => f.id === id) || {}).nom;
  $('#q-funcions').innerHTML = q.funcions.map((f) => `<div class="llista-fila" data-funcio="${esc(f.id)}"><span class="t">${esc(f.nom)}<small>${esc(persones(q.persones.filter((p) => p.funcions.includes(f.id)).length))}</small></span><span class="acc">›</span></div>`).join('')
    || `<p class="suau petit">${esc(T_('Cap funció.'))}</p>`;
  const avui = AVUI();
  $('#q-persones').innerHTML = q.persones.map((p) => {
    const e = q.equips.find((x) => x.id === p.equip);
    const temp = p.alta || p.baixa ? (p.baixa && p.baixa < avui ? T_('ja no hi és') : p.alta && p.baixa ? `${fmt(p.alta, { day: 'numeric', month: 'short' })} – ${fmt(p.baixa, { day: 'numeric', month: 'short' })}` : p.alta ? T_('des del {d}', { d: fmt(p.alta, { day: 'numeric', month: 'short' }) }) : T_('fins al {d}', { d: fmt(p.baixa, { day: 'numeric', month: 'short' }) })) : '';
    const sub = [e ? e.nom : T_('A mà'), p.funcions.map(nomF).filter(Boolean).join(', '), temp, p.hores ? T_('{n} h l\'any', { n: p.hores }) : ''].filter(Boolean).join(' · ');
    return `<div class="llista-fila${p.baixa && p.baixa < avui ? ' apagat' : ''}" data-pers="${esc(p.id)}"><span class="t">${esc(p.nom)}${D.jo[q.id] === p.id ? ' · ' + esc(T_('tu')) : ''}<small>${esc(sub)}</small></span><span class="acc">›</span></div>`;
  }).join('') || `<p class="suau petit">${esc(T_('Encara no hi ha ningú.'))}</p>`;
  $('#q-minims').innerHTML = q.torns.filter((t) => t.feina).map((t) => `<div class="minim"><label class="fila"><span>${xip(t.codi, t.color)} ${esc(t.nom)}</span><input type="number" min="0" max="99" data-minim="${esc(t.id)}" value="${q.minims[t.id] || 0}"></label>`
    + (q.funcions.length ? `<div class="subs">${q.funcions.map((f) => `<label class="mf"><span>${esc(f.nom)}</span><input type="number" min="0" max="99" data-minimf="${esc(t.id)}|${esc(f.id)}" value="${(q.minimsF[t.id] || {})[f.id] || 0}"></label>`).join('')}</div>` : '') + '</div>').join('');
  $('#q-descansH').value = q.descansH; $('#q-festesN').value = q.festesN;
  $('#q-festesEn').innerHTML = [7, 14, 28].map((n) => `<option value="${n}"${q.festesEn === n ? ' selected' : ''}>${esc(T_('{n} dies', { n }))}</option>`).join('');
  $('#q-limitAbs').innerHTML = D.abs.map((a) => `<option value="${esc(a.id)}"${(q.limitAbs ? q.limitAbs.abs : 'vac') === a.id ? ' selected' : ''}>${esc(a.nom)}</option>`).join('');
  $('#q-limitN').value = q.limitAbs ? q.limitAbs.n : 0;
  $('#q-locals').innerHTML = q.locals.slice().sort((a, b) => a.dia.localeCompare(b.dia)).map((l) => `<div class="llista-fila" data-local="${l.dia}"><span class="t">${esc(l.nom || T_('Festa local'))}<small>${esc(diaLlarg(l.dia))}</small></span><span class="acc">✕</span></div>`).join('')
    || `<p class="suau petit">${esc(T_('Cap festa local.'))}</p>`;
}
function lligaEquip() {
  $('#q-nom').addEventListener('change', (e) => { const q = Q(); q.nom = e.target.value.trim().slice(0, 60) || q.nom; desa(); pinta(); });
  $('#q-inici').addEventListener('change', (e) => { const q = Q(); if (TO.esData(e.target.value)) { q.inici = e.target.value; desa(); pinta(); } });
  $('#q-festius').addEventListener('change', (e) => { Q().festiusFesta = e.target.checked; desa(); });
  $('#q-minims').addEventListener('change', (e) => {
    const q = Q(), v = Math.max(0, Math.min(99, Math.round(+e.target.value || 0)));
    const i = e.target.closest('[data-minim]');
    if (i) { if (v) q.minims[i.dataset.minim] = v; else delete q.minims[i.dataset.minim]; desa(); return; }
    const f = e.target.closest('[data-minimf]'); if (!f) return;
    const [t, fn] = f.dataset.minimf.split('|');
    const m = (q.minimsF[t] = q.minimsF[t] || {});
    if (v) m[fn] = v; else { delete m[fn]; if (!Object.keys(m).length) delete q.minimsF[t]; }
    desa();
  });
  const num = (id, min, max) => Math.max(min, Math.min(max, Math.round(+$(id).value || 0)));
  $('#q-descansH').addEventListener('change', () => { Q().descansH = num('#q-descansH', 0, 24); desa(); });
  $('#q-festesN').addEventListener('change', () => { Q().festesN = num('#q-festesN', 0, 28); desa(); });
  $('#q-festesEn').addEventListener('change', (e) => { Q().festesEn = +e.target.value; desa(); });
  const limit = () => { const n = num('#q-limitN', 0, 99); Q().limitAbs = n ? { abs: $('#q-limitAbs').value, n } : null; desa(); };
  $('#q-limitAbs').addEventListener('change', limit);
  $('#q-limitN').addEventListener('change', limit);
}
async function editaCicle(i) {
  const q = Q();
  let v = q.cicle[i];
  const pr = dialeg(`<h2>${esc(T_('Dia {n} del cicle', { n: i + 1 }))}</h2>${triaHTML('d-t', q.torns.map((t) => ({ v: t.id, color: t.color, codi: t.codi, sub: t.nom })), v)}`, [[T_('Cancel·la'), null], [T_('Desa'), 'ok', 'primari']]);
  lligaTria('d-t', (x) => { v = x; });
  if (await pr !== 'ok') return;
  q.cicle[i] = v; desa(); pinta();
}
async function triaPlantilla() {
  const q = Q();
  let sel = q.plantilla || '';
  const pr = dialeg(`<h2>${esc(T_('Canvia de plantilla'))}</h2><p class="suau petit">${esc(T_('Es canvien el cicle, els torns de base i els equips. Les persones, els torns especials i els canvis es queden.'))}</p>
    <div class="opcions" id="d-pl">${TO.PLANTILLES.map((p) => `<button class="opcio${p.id === sel ? ' on' : ''}" data-plant="${p.id}"><b>${esc(T_(p.nom))}</b><small>${esc(T_(p.desc))}</small></button>`).join('')}</div>`,
  [[T_('Cancel·la'), null], [T_('Aplica'), 'ok', 'primari']]);
  $('#d-pl').onclick = (e) => { const b = e.target.closest('[data-plant]'); if (!b) return; sel = b.dataset.plant; $$('#d-pl .opcio').forEach((x) => x.classList.toggle('on', x === b)); };
  if (await pr !== 'ok' || !sel) return;
  const n = TO.nouQuadrant(sel, q.inici, q.nom, T_);
  const base = new Set(Object.keys(TO.TORNS_BASE));
  const especials = q.torns.filter((t) => !base.has(t.id));
  const vells = Object.fromEntries(q.torns.map((t) => [t.id, t]));
  q.torns = [...n.torns.map((t) => vells[t.id] || t), ...especials];
  q.cicle = n.cicle; q.equips = n.equips; q.inici = n.inici; q.plantilla = sel; q.festiusFesta = n.festiusFesta;
  for (const p of q.persones) if (!q.equips.some((e) => e.id === p.equip)) p.equip = q.equips.length ? q.equips[0].id : '';
  desa(); pinta();
}
async function editaTorn(id) {
  const q = Q(), t = id ? TO.tornDe(q, id) : null;
  const x = t ? { ...t } : { id: TO.nouId(), codi: '', nom: '', color: COLORS[(q.torns.length + 4) % COLORS.length], i: '09:00', f: '17:00', i2: '', f2: '', feina: true };
  const html = `<h2>${esc(t ? T_('Torn') : T_('Torn especial'))}</h2>
    <div class="dues"><label class="camp">${esc(T_('Nom'))}<input id="d-nom" maxlength="40" value="${esc(x.nom)}" placeholder="${esc(T_('Per exemple: Partit, Guàrdia, Reforç'))}"></label>
    <label class="camp">${esc(T_('Codi'))}<input id="d-codi" maxlength="3" value="${esc(x.codi)}" placeholder="P"></label></div>
    <label class="fila"><span>${esc(T_('És de feina (compta hores)'))}</span><input type="checkbox" class="interruptor" id="d-feina"${x.feina ? ' checked' : ''}></label>
    <div id="d-hores"><div class="dues"><label class="camp">${esc(T_('Entrada'))}<input type="time" id="d-i" value="${esc(x.i)}"></label><label class="camp">${esc(T_('Sortida'))}<input type="time" id="d-f" value="${esc(x.f)}"></label></div>
    <p class="suau petit">${esc(T_('Torn partit: segon tram (si no n\'hi ha, deixa-ho buit).'))}</p>
    <div class="dues"><label class="camp">${esc(T_('Entrada'))}<input type="time" id="d-i2" value="${esc(x.i2)}"></label><label class="camp">${esc(T_('Sortida'))}<input type="time" id="d-f2" value="${esc(x.f2)}"></label></div></div>
    <div class="camp">${esc(T_('Color'))}</div>${colorsHTML(x.color)}`;
  const bt = [[T_('Cancel·la'), null]];
  if (t && q.torns.length > 1) bt.push([T_('Esborra'), 'esb', 'perill']);
  bt.push([T_('Desa'), 'ok', 'primari']);
  const pr = dialeg(html, bt);
  lligaTria('d-colors', (c) => { x.color = c; });
  const mostra = () => { $('#d-hores').hidden = !$('#d-feina').checked; };
  $('#d-feina').onchange = mostra; mostra();
  const r = await pr;
  if (r === 'esb') {
    const usat = q.cicle.includes(t.id);
    const n = Object.values(q.canvis).filter((c) => c.t === t.id).length;
    if (usat) { diu(T_('Aquest torn és al cicle: canvia primer els dies del cicle.')); return; }
    if (!(await confirma(n ? T_("S'esborrarà el torn «{t}» i els {n} dies que el tenen posat.", { t: t.nom, n }) : T_("S'esborrarà el torn «{t}».", { t: t.nom }), T_('Esborra'), 'perill'))) return;
    q.torns = q.torns.filter((y) => y !== t);
    for (const [k, c] of Object.entries(q.canvis)) if (c.t === t.id) { delete c.t; if (!c.n) delete q.canvis[k]; }
    delete q.minims[t.id];
  } else if (r === 'ok') {
    x.nom = $('#d-nom').value.trim().slice(0, 40) || T_('Torn');
    x.codi = $('#d-codi').value.trim().slice(0, 3) || x.nom.slice(0, 1).toUpperCase();
    x.feina = $('#d-feina').checked;
    for (const k of ['i', 'f', 'i2', 'f2']) { const v = $('#d-' + k).value; x[k] = x.feina && TO.esHora(v) ? v : ''; }
    if (!x.i2 || !x.f2) x.i2 = x.f2 = '';
    if (x.feina && !(x.i && x.f)) { diu(T_("Posa l'hora d'entrada i de sortida")); return; }
    if (t) Object.assign(t, x); else q.torns.push(x);
  } else return;
  desa(); pinta();
}
async function editaEquip(id) {
  const q = Q(), e = id ? q.equips.find((x) => x.id === id) : null;
  const html = `<h2>${esc(e ? T_('Equip') : T_('Equip nou'))}</h2>
    <label class="camp">${esc(T_('Nom'))}<input id="d-nom" maxlength="30" value="${esc(e ? e.nom : T_('Equip {e}', { e: String.fromCharCode(65 + q.equips.length) }))}"></label>
    <label class="camp">${esc(T_('Desplaçament dins del cicle (dies)'))}<input type="number" id="d-desf" min="0" max="999" value="${e ? e.desf : 0}"></label>
    <p class="suau petit">${esc(T_('Amb 0, l\'equip fa el dia 1 del cicle el dia que comença. Amb 2, el fa dos dies més tard.'))}</p>`;
  const bt = [[T_('Cancel·la'), null]];
  if (e) bt.push([T_('Esborra'), 'esb', 'perill']);
  bt.push([T_('Desa'), 'ok', 'primari']);
  const r = await dialeg(html, bt);
  if (r === 'esb') {
    if (!(await confirma(T_("S'esborrarà l'equip «{e}». Les seves persones passaran a anar a mà.", { e: e.nom }), T_('Esborra'), 'perill'))) return;
    q.equips = q.equips.filter((x) => x !== e);
    for (const p of q.persones) if (p.equip === e.id) p.equip = '';
  } else if (r === 'ok') {
    const nom = $('#d-nom').value.trim().slice(0, 30) || '?', desf = Math.max(0, Math.round(+$('#d-desf').value || 0)) % 1000;
    if (e) Object.assign(e, { nom, desf }); else q.equips.push({ id: TO.nouId(), nom, desf });
  } else return;
  desa(); pinta();
}
async function editaPersona(id) {
  const q = Q(), p = id ? q.persones.find((x) => x.id === id) : null;
  const html = `<h2>${esc(p ? p.nom : T_('Persona nova'))}</h2>
    <label class="camp">${esc(T_('Nom'))}<input id="d-nom" maxlength="50" value="${esc(p ? p.nom : '')}"></label>
    <label class="camp">${esc(T_('Equip'))}<select id="d-eq">${q.equips.map((e) => `<option value="${esc(e.id)}">${esc(e.nom)}</option>`).join('')}<option value="">${esc(T_('A mà (sense patró)'))}</option></select></label>
    ${q.funcions.length ? `<div class="camp">${esc(T_('Funcions'))}</div><div class="xips" id="d-fn">${q.funcions.map((f) => `<button class="xip${p && p.funcions.includes(f.id) ? ' on' : ''}" data-fn="${esc(f.id)}">${esc(f.nom)}</button>`).join('')}</div>` : ''}
    <label class="camp">${esc(T_("Hores l'any segons el conveni (opcional)"))}<input type="number" id="d-hores" min="0" max="4000" value="${p && p.hores ? p.hores : ''}" placeholder="1760"></label>
    <div class="dues"><label class="camp">${esc(T_('Alta (opcional)'))}<input type="date" id="d-alta" value="${p ? p.alta : ''}"></label>
    <label class="camp">${esc(T_('Baixa (opcional)'))}<input type="date" id="d-baixa" value="${p ? p.baixa : ''}"></label></div>
    <p class="suau petit">${esc(T_('Per a temporals, de campanya o d\'ETT: abans de l\'alta i després de la baixa no surt al quadrant.'))}</p>
    <label class="camp">${esc(T_('Telèfon (opcional, per al full del dia)'))}<input type="tel" id="d-tel" maxlength="30" value="${esc(p ? p.tel : '')}"></label>
    <label class="fila"><span>${esc(T_('Sóc jo (per a «El meu torn»)'))}</span><input type="checkbox" class="interruptor" id="d-jo"${p && D.jo[q.id] === p.id ? ' checked' : ''}></label>`;
  const bt = [[T_('Cancel·la'), null]];
  if (p) bt.push([T_('Esborra'), 'esb', 'perill']);
  bt.push([T_('Desa'), 'ok', 'primari']);
  const pr = dialeg(html, bt);
  $('#d-eq').value = p ? p.equip : (q.equips[q.persones.length % Math.max(1, q.equips.length)] || { id: '' }).id;
  if (!p) setTimeout(() => $('#d-nom').focus(), 50);
  const fns = new Set(p ? p.funcions : []);
  if ($('#d-fn')) $('#d-fn').onclick = (e) => { const b = e.target.closest('[data-fn]'); if (!b) return; e.preventDefault(); const id = b.dataset.fn; if (fns.has(id)) fns.delete(id); else fns.add(id); b.classList.toggle('on', fns.has(id)); };
  const r = await pr;
  if (r === 'esb') {
    if (!(await confirma(T_("S'esborrarà {p} del quadrant, amb les seves absències i canvis.", { p: p.nom }), T_('Esborra'), 'perill'))) return;
    q.persones = q.persones.filter((x) => x !== p);
    for (const k of Object.keys(q.canvis)) if (k.startsWith(p.id + '|')) delete q.canvis[k];
    if (D.jo[q.id] === p.id) delete D.jo[q.id];
  } else if (r === 'ok') {
    const nom = $('#d-nom').value.trim().slice(0, 50);
    if (!nom) { diu(T_('Posa-hi un nom')); return; }
    const alta = TO.esData($('#d-alta').value) ? $('#d-alta').value : '', baixa = TO.esData($('#d-baixa').value) ? $('#d-baixa').value : '';
    if (alta && baixa && baixa < alta) { diu(T_("La baixa no pot ser abans de l'alta")); return; }
    const v = { nom, equip: $('#d-eq').value, hores: Math.max(0, Math.min(4000, Math.round(+$('#d-hores').value || 0))),
      funcions: q.funcions.map((f) => f.id).filter((id) => fns.has(id)), alta, baixa, tel: $('#d-tel').value.replace(/[^\d+ ()-]/g, '').slice(0, 30) };
    let pp = p;
    if (p) Object.assign(p, v); else { pp = Object.assign({ id: TO.nouId() }, v); q.persones.push(pp); }
    if ($('#d-jo').checked) D.jo[q.id] = pp.id; else if (D.jo[q.id] === pp.id) delete D.jo[q.id];
  } else return;
  desa(); pinta();
}
async function editaFuncio(id) {
  const q = Q(), f = id ? q.funcions.find((x) => x.id === id) : null;
  const bt = [[T_('Cancel·la'), null]];
  if (f) bt.push([T_('Esborra'), 'esb', 'perill']);
  bt.push([T_('Desa'), 'ok', 'primari']);
  const pr = dialeg(`<h2>${esc(f ? T_('Funció') : T_('Funció nova'))}</h2><label class="camp">${esc(T_('Nom'))}<input id="d-nom" maxlength="30" value="${esc(f ? f.nom : '')}" placeholder="${esc(T_('Per exemple: Carretoner, Cap de torn'))}"></label>`, bt);
  if (!f) setTimeout(() => $('#d-nom').focus(), 50);
  const r = await pr;
  if (r === 'esb') {
    if (!(await confirma(T_("S'esborrarà la funció «{f}» de totes les persones i dels mínims.", { f: f.nom }), T_('Esborra'), 'perill'))) return;
    q.funcions = q.funcions.filter((x) => x !== f);
    for (const p of q.persones) p.funcions = p.funcions.filter((x) => x !== f.id);
    for (const t of Object.keys(q.minimsF)) { delete q.minimsF[t][f.id]; if (!Object.keys(q.minimsF[t]).length) delete q.minimsF[t]; }
  } else if (r === 'ok') {
    const nom = $('#d-nom').value.trim().slice(0, 30);
    if (!nom) { diu(T_('Posa-hi un nom')); return; }
    if (f) f.nom = nom; else q.funcions.push({ id: TO.nouId(), nom });
  } else return;
  desa(); pinta();
}
/** Persones d'un Excel o CSV: les mostra i, si es confirma, les afegeix (o n'actualitza les que ja hi són pel nom). */
async function importaPersones(f) {
  const q = Q();
  let files;
  try {
    files = /\.xlsx$/i.test(f.name) ? await TAULA.llegeixXlsx(await f.arrayBuffer()) : TO.llegeixTaula(await f.text());
  } catch (e) { diu(T_("No s'ha pogut llegir el fitxer")); return; }
  const { persones, funcionsNoves } = TO.personesDeTaula(files, q);
  if (!persones.length) { diu(T_('No hi ha cap nom al fitxer')); return; }
  const norm = (s) => s.trim().toLowerCase();
  const ja = new Map(q.persones.map((p) => [norm(p.nom), p]));
  const noves = persones.filter((p) => !ja.has(norm(p.nom))).length;
  // qui és nou i no porta equip va als equips per torn
  let i = q.persones.length;
  for (const n of persones) if (!ja.has(norm(n.nom)) && !n.equip && q.equips.length) n.equip = q.equips[i++ % q.equips.length].id;
  const nomE = (id) => (q.equips.find((e) => e.id === id) || {}).nom || T_('A mà');
  const totesF = [...q.funcions, ...funcionsNoves];
  const mostra = persones.slice(0, 8).map((p) => `<div class="llista-fila"><span class="t">${esc(p.nom)}<small>${esc([nomE(p.equip), p.funcions.map((id) => (totesF.find((x) => x.id === id) || {}).nom).join(', '), p.alta || p.baixa ? `${p.alta || '…'} – ${p.baixa || '…'}` : ''].filter(Boolean).join(' · '))}</small></span></div>`).join('');
  const ok = await dialeg(`<h2>${esc(T_('Importa persones'))}</h2>
    <p>${esc(T_('{n} persones noves i {m} que ja hi eren (se n\'actualitzaran les dades).', { n: noves, m: persones.length - noves }))}</p>
    ${funcionsNoves.length ? `<p class="suau petit">${esc(T_('Funcions noves: {f}', { f: funcionsNoves.map((x) => x.nom).join(', ') }))}</p>` : ''}
    ${mostra}${persones.length > 8 ? `<p class="suau petit">${esc(T_('i {n} més', { n: persones.length - 8 }))}</p>` : ''}
    ${q.equips.length ? `<p class="suau petit">${esc(T_("Qui no té equip al fitxer va a l'equip que toqui per torn (o a mà si no hi ha equips)."))}</p>` : ''}`,
  [[T_('Cancel·la'), false], [T_('Importa'), true, 'primari']]);
  if (!ok) return;
  q.funcions.push(...funcionsNoves);
  for (const n of persones) {
    const p = ja.get(norm(n.nom));
    if (p) {
      for (const k of ['equip', 'hores', 'alta', 'baixa', 'tel']) if (n[k]) p[k] = n[k];
      p.funcions = [...new Set([...p.funcions, ...n.funcions])];
    } else q.persones.push(Object.assign({ id: TO.nouId() + (i++) }, n));
  }
  desa(); pinta();
  diu(T_('{n} persones importades', { n: persones.length }));
}
async function fullDia() {
  const q = Q();
  const r = await dialeg(`<h2>${esc(T_('Full del dia'))}</h2><p class="suau petit">${esc(T_('Qui hi ha a cada torn, amb la funció i el telèfon, per al cap de torn.'))}</p>
    <label class="camp">${esc(T_('Dia'))}<input type="date" id="d-dia" value="${AVUI()}"></label>`, [[T_('Cancel·la'), null], [T_('Fes el PDF'), 'ok', 'primari']]);
  if (r !== 'ok') return;
  const dia = TO.esData($('#d-dia').value) ? $('#d-dia').value : AVUI();
  desaFitxer(`torns-${nomFitxer(q.nom)}-${dia}.pdf`, INFORMES.fullDia(q, dia, Object.assign(opcsPDF(), { diaLlarg })), 'application/pdf');
}
const MODELS = [
  ['graella', 'Graella de l\'any', 'Els 12 mesos en un full apaïsat, amb el dia pintat del color del torn i el número de setmana (com les plantilles d\'Excel).'],
  ['planning', 'Planning anual', 'Una fila per mes i una columna per dia, amb les hores de cada mes. Per penjar a la paret.'],
  ['mes', 'Mes a mes', 'Una pàgina per mes amb caselles grans: el torn, les hores, els festius i les notes.'],
  ['clasic', 'Clàssic', 'Els 12 mesos en un full vertical, amb el codi del torn a cada dia i el resum de l\'any.'],
];
/** PDF del calendari de l'any: tria el model, el color i per a qui. */
async function triaCalendari() {
  const q = Q(), p = persJo(q); if (!p) return;
  const op = { ...D.aj.pdf };
  let qui = 'jo';
  const html = `<h2>${esc(T_('Calendari de l\'any {a}', { a: ANY }))}</h2>
    <div class="opcions" id="d-model">${MODELS.map(([id, nom, desc]) => `<button class="opcio${op.model === id ? ' on' : ''}" data-model="${id}"><b>${esc(T_(nom))}</b><small>${esc(T_(desc))}</small></button>`).join('')}</div>
    <div id="d-opc">
      <div class="camp">${esc(T_('Color'))}</div>
      <div class="xips colors-pdf" id="d-tema">${Object.entries(INFORMES.TEMES).map(([id, c]) => `<button class="color${op.color === id ? ' on' : ''}" data-tema="${id}" style="background:${c}" aria-label="${esc(id)}"></button>`).join('')}</div>
      <label class="fila" id="d-fs"><span>${esc(T_('Número de setmana'))}</span><input type="checkbox" class="interruptor" id="d-setm"${op.setmanes ? ' checked' : ''}></label>
      <label class="fila" id="d-fc"><span>${esc(T_('Codi del torn sota el dia'))}</span><input type="checkbox" class="interruptor" id="d-codi"${op.codi ? ' checked' : ''}></label>
    </div>
    ${q.persones.length > 1 ? `<label class="camp">${esc(T_('De qui'))}<select id="d-qui"><option value="jo">${esc(p.nom)}</option><option value="tots">${esc(T_('Tothom (una pàgina per persona)'))}</option></select></label>` : ''}`;
  const pr = dialeg(html, [[T_('Cancel·la'), null], [T_('Fes el PDF'), 'ok', 'primari']]);
  const mostra = () => { $('#d-opc').hidden = op.model === 'clasic'; $('#d-fs').hidden = $('#d-fc').hidden = op.model !== 'graella'; };
  const marca = (sel, b) => { for (const x of document.querySelectorAll(sel)) x.classList.toggle('on', x === b); };
  $('#d-model').onclick = (e) => { const b = e.target.closest('[data-model]'); if (!b) return; e.preventDefault(); op.model = b.dataset.model; marca('#d-model .opcio', b); mostra(); };
  $('#d-tema').onclick = (e) => { const b = e.target.closest('[data-tema]'); if (!b) return; e.preventDefault(); op.color = b.dataset.tema; marca('#d-tema .color', b); };
  if ($('#d-qui')) $('#d-qui').onchange = (e) => { qui = e.target.value; };
  mostra();
  if (await pr !== 'ok') return;
  op.setmanes = $('#d-setm').checked; op.codi = $('#d-codi').checked;
  D.aj.pdf = op; desa();
  const llista = qui === 'tots' ? q.persones.filter((x) => !(x.baixa && x.baixa < `${ANY}-01-01`) && !(x.alta && x.alta > `${ANY}-12-31`)) : [p];
  const nom = qui === 'tots' ? q.nom : p.nom;
  desaFitxer(`torns-${nomFitxer(nom)}-${ANY}.pdf`, INFORMES.calendari(q, llista, ANY, opcsPDF(), op), 'application/pdf');
}
async function nouLocal() {
  const r = await dialeg(`<h2>${esc(T_('Festa local'))}</h2><label class="camp">${esc(T_('Dia'))}<input type="date" id="d-dia" value="${AVUI()}"></label>
    <label class="camp">${esc(T_('Nom'))}<input id="d-nom" maxlength="40" placeholder="${esc(T_('Festa major'))}"></label>`, [[T_('Cancel·la'), null], [T_('Afegeix'), 'ok', 'primari']]);
  if (r !== 'ok') return;
  const dia = $('#d-dia').value; if (!TO.esData(dia)) return;
  const q = Q();
  q.locals = q.locals.filter((l) => l.dia !== dia);
  q.locals.push({ dia, nom: $('#d-nom').value.trim().slice(0, 40) || T_('Festa local') });
  desa(); pinta();
}

// ---------------- Ajustos ----------------
function pintaAjustos() {
  $('#aj-idioma').value = D.aj.idioma; $('#aj-festius').value = D.aj.festius; $('#aj-primer').value = String(D.aj.primer);
  $('#versio').textContent = VERSIO;
  $('#t-actualitza').hidden = !((window.XActualitza && window.XActualitza.natiu) || window.xoriguerEscriptori);
  $('#aj-abs').innerHTML = D.abs.map((a) => `<div class="llista-fila" data-abs="${esc(a.id)}">${xip(a.codi, a.color)}<span class="t">${esc(a.nom)}<small>${esc(a.compta ? T_('Compta com a feta') : T_('No compta hores'))}</small></span><span class="acc">›</span></div>`).join('');
}
function lligaAjustos() {
  const posa = (id, k, conv) => $(id).addEventListener('change', (e) => {
    D.aj[k] = conv ? conv(e.target.value) : e.target.value; desa();
    if (k === 'idioma') { location.reload(); return; }
  });
  posa('#aj-idioma', 'idioma'); posa('#aj-festius', 'festius'); posa('#aj-primer', 'primer', Number);
}
async function editaAbs(id) {
  const a = id ? absDe(id) : null;
  const x = a ? { ...a } : { id: TO.nouId(), codi: '', nom: '', color: COLORS[(D.abs.length + 7) % COLORS.length], compta: false };
  const html = `<h2>${esc(a ? T_("Tipus d'absència") : T_("Tipus d'absència nou"))}</h2>
    <div class="dues"><label class="camp">${esc(T_('Nom'))}<input id="d-nom" maxlength="40" value="${esc(x.nom)}" placeholder="${esc(T_('Per exemple: Formació'))}"></label>
    <label class="camp">${esc(T_('Codi'))}<input id="d-codi" maxlength="3" value="${esc(x.codi)}"></label></div>
    <label class="fila"><span>${esc(T_('Compta com a feta'))}</span><input type="checkbox" class="interruptor" id="d-compta"${x.compta ? ' checked' : ''}></label>
    <div class="camp">${esc(T_('Color'))}</div>${colorsHTML(x.color)}`;
  const bt = [[T_('Cancel·la'), null]];
  if (a && D.abs.length > 1) bt.push([T_('Esborra'), 'esb', 'perill']);
  bt.push([T_('Desa'), 'ok', 'primari']);
  const pr = dialeg(html, bt);
  lligaTria('d-colors', (c) => { x.color = c; });
  const r = await pr;
  if (r === 'esb') {
    let n = 0; for (const q of D.qs) for (const c of Object.values(q.canvis)) if (c.a === a.id) n++;
    if (!(await confirma(n ? T_("S'esborrarà «{a}» i els {n} dies que el tenen posat.", { a: a.nom, n }) : T_("S'esborrarà «{a}».", { a: a.nom }), T_('Esborra'), 'perill'))) return;
    for (const q of D.qs) for (const [k, c] of Object.entries(q.canvis)) if (c.a === a.id) { delete c.a; if (!c.n) delete q.canvis[k]; }
    D.abs = D.abs.filter((y) => y !== a);
  } else if (r === 'ok') {
    x.nom = $('#d-nom').value.trim().slice(0, 40) || '?';
    x.codi = $('#d-codi').value.trim().slice(0, 3) || x.nom.slice(0, 1).toUpperCase();
    x.compta = $('#d-compta').checked;
    if (a) Object.assign(a, x); else D.abs.push(x);
  } else return;
  desa(); pinta();
}

// ---------------- Fitxers ----------------
function base64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
/** Desa o comparteix un fitxer. dades: text o Uint8Array. */
async function desaFitxer(nom, dades, mime) {
  const bin = dades instanceof Uint8Array;
  if (NATIU && PL.Filesystem && PL.Share) {
    try {
      const o = { path: nom, data: bin ? base64(dades) : dades, directory: 'CACHE' };
      if (!bin) o.encoding = 'utf8';
      const r = await PL.Filesystem.writeFile(o);
      await PL.Share.share({ title: nom, files: [r.uri] });
    } catch (e) { if (!/cancel/i.test(String(e && e.message))) diu(T_("No s'ha pogut compartir el fitxer")); }
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([dades], { type: mime })); a.download = nom;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function importaFitxer(f) {
  if (f.size > 20e6) { diu(T_('El fitxer no és vàlid')); return; }
  let j; try { j = JSON.parse(await f.text()); } catch (e) { diu(T_('El fitxer no és vàlid')); return; }
  if (j && j.app === 'xoriguer-torns' && Array.isArray(j.qs)) {
    if (!(await confirma(T_('La còpia substituirà tots els quadrants d\'aquest dispositiu ({n} a la còpia).', { n: j.qs.length }), T_('Restaura')))) return;
    const idi = D.aj.idioma;
    D = { qs: j.qs, abs: j.abs, aj: j.aj, jo: j.jo, actiu: j.actiu, altres: j.altres, coinc: j.coinc };
    saneja(D);
    if (!D.abs) D.abs = ABS0.map((a) => Object.assign({}, a, { nom: T_(a.nom) }));
    desa(); diu(T_('Còpia restaurada'));
    if (D.aj.idioma !== idi) { setTimeout(() => location.reload(), 600); return; }
    posaVista(D.aj.vista || 'quadrant'); return;
  }
  if (j && j.app === 'xoriguer-torns-quadrant' && j.q) {
    const q = TO.sanejaQuadrant(j.q);
    if (!q) { diu(T_('El fitxer no és vàlid')); return; }
    for (const a of sanejaAbs(j.abs) || []) if (!absDe(a.id)) D.abs.push(a);
    const i = D.qs.findIndex((x) => x.id === q.id);
    if (i >= 0) D.qs[i] = q; else D.qs.push(q);
    D.actiu = q.id;
    desa();
    diu(i >= 0 ? T_('Quadrant actualitzat') : T_('Quadrant afegit'));
    if (!q.persones.some((p) => p.id === D.jo[q.id]) && q.persones.length) await quiEts(q);
    posaVista(D.jo[q.id] ? 'meu' : 'quadrant');
    return;
  }
  diu(T_('El fitxer no és vàlid'));
}
async function quiEts(q) {
  const r = await dialeg(`<h2>${esc(T_('Qui ets?'))}</h2><p class="suau petit">${esc(T_('Així «El meu torn» et mostra el teu calendari.'))}</p>
    <select id="d-jo">${q.persones.map((p) => `<option value="${esc(p.id)}">${esc(p.nom)}</option>`).join('')}</select>`, [[T_('Ara no'), null], [T_("D'acord"), 'ok', 'primari']]);
  if (r === 'ok') { D.jo[q.id] = $('#d-jo').value; desa(); }
}
async function triaQuadrant() {
  const r = await dialeg(`<h2>${esc(T_('Quadrants'))}</h2><div class="opcions">${D.qs.map((q) => `<button class="opcio${q.id === D.actiu ? ' on' : ''}" data-q="${esc(q.id)}"><b>${esc(q.nom)}</b><small>${esc(persones(q.persones.length))}</small></button>`).join('')}</div>`,
    [[T_('Tanca'), null], [T_('＋ Un altre quadrant'), 'nou']]);
  if (r === 'nou') nouQuadrantInici();
}
function nouQuadrantInici() { INI = { qui: 'enc', plant: '5t', pos: 0 }; posaVista('inici'); $('#peu').hidden = false; }

// ---------------- Accions ----------------
const ACC = {
  anterior: () => mou(-1), seguent: () => mou(1),
  avui: () => { CUR = AVUI().slice(0, 8) + '01'; primerCop = true; pinta(); },
  anyAnterior: () => { ANY--; pinta(); }, anySeguent: () => { ANY++; pinta(); },
  triaQuadrant: () => triaQuadrant(),
  creaQuadrant: () => creaQuadrant(),
  importa: () => $('#fitxer').click(),
  cicleMes: () => { const q = Q(); q.cicle.push(q.cicle.length ? q.cicle[q.cicle.length - 1] : (TO.festaDe(q) || q.torns[0]).id); desa(); pinta(); },
  cicleMenys: () => { const q = Q(); if (q.cicle.length) { q.cicle.pop(); desa(); pinta(); } },
  plantilla: () => triaPlantilla(),
  nouTorn: () => editaTorn(null),
  nouEquip: () => editaEquip(null),
  novaPersona: () => editaPersona(null),
  novaFuncio: () => editaFuncio(null),
  importaPersones: () => $('#fitxer-taula').click(),
  fullDia: () => fullDia(),
  diesSobrers: () => diesSobrers(),
  comparaSistemes: () => comparaSistemes(),
  afegeixCoinc: () => afegeixCoinc(),
  nouLocal: () => nouLocal(),
  nouQuadrant: () => nouQuadrantInici(),
  esborraQuadrant: async () => {
    const q = Q();
    if (!(await confirma(T_("S'esborrarà el quadrant «{q}» amb totes les seves persones i absències. No es pot desfer.", { q: q.nom }), T_('Esborra'), 'perill'))) return;
    D.qs = D.qs.filter((x) => x !== q); delete D.jo[q.id];
    D.actiu = D.qs.length ? D.qs[0].id : '';
    desa(); posaVista('quadrant');
  },
  novaAbs: () => editaAbs(null),
  pdfQuadrant: () => {
    const q = Q(), a = +CUR.slice(0, 4), m = +CUR.slice(5, 7) - 1;
    desaFitxer(`torns-${nomFitxer(q.nom)}-${a}-${TO.pad(m + 1)}.pdf`, INFORMES.quadrantMes(q, a, m, opcsPDF()), 'application/pdf');
  },
  pdfAny: () => triaCalendari(),
  icsPersona: () => {
    const q = Q(), p = persJo(q); if (!p) return;
    desaFitxer(`torns-${nomFitxer(p.nom)}-${ANY}.ics`, TO.aICS(q, p, `${ANY}-01-01`, `${ANY}-12-31`, TF(), D.abs), 'text/calendar');
  },
  compartQuadrant: async () => {
    const q = Q();
    await dialeg(`<h2>${esc(T_('Passa el quadrant'))}</h2><p>${esc(T_("Es farà un fitxer amb el quadrant. Envia'l a l'equip (WhatsApp, correu...): l'obren a Xoriguer Torns, trien qui són i veuen el seu torn. Si hi fas canvis, torna a enviar-lo."))}</p>`, [[T_("D'acord"), 'ok', 'primari']]);
    desaFitxer(`torns-${nomFitxer(q.nom)}.json`, JSON.stringify({ app: 'xoriguer-torns-quadrant', versio: VERSIO, q: { ...q, persones: q.persones.map((p) => ({ ...p, tel: '' })) }, abs: D.abs }), 'application/json');
  },
  exportaCopia: () => desaFitxer(`xoriguer-torns-copia-${AVUI()}.json`, JSON.stringify({ app: 'xoriguer-torns', versio: VERSIO, ...D }), 'application/json'),
  buscaActualitzacio: async () => {
    const diu2 = (s) => { $('#act-res').textContent = s || ''; };
    if (window.xoriguerEscriptori) { window.xoriguerEscriptori.busca(idioma); return; }   // programa de Windows (Tauri)
    if (window.XActualitza && window.XActualitza.natiu) { await window.XActualitza.comprova(true, diu2); return; }
    diu2(T_("La versió web s'actualitza sola quan hi ha connexió."));
  },
};

document.addEventListener('click', (e) => {
  const t = e.target;
  const b = t.closest('[data-fes]'); if (b) { e.preventDefault(); ACC[b.dataset.fes](b); return; }
  const v = t.closest('[data-vista]'); if (v) { posaVista(v.dataset.vista); return; }
  const qq = t.closest('[data-q]'); if (qq) { D.actiu = qq.dataset.q; desa(); if (tancaDialeg) tancaDialeg(); posaVista(VACT === 'inici' ? 'quadrant' : VACT); return; }
  if (t.closest('#dialeg')) { if (t.id === 'dialeg' && tancaDialeg) tancaDialeg(); return; }
  const c = t.closest('td.c[data-p]'); if (c) { editaCasella(c.dataset.p, c.dataset.d); return; }
  const qui = t.closest('[data-qui]'); if (qui) { INI.qui = qui.dataset.qui; pintaInici(); return; }
  const pl = t.closest('[data-plant]'); if (pl && VACT === 'inici') { INI.plant = pl.dataset.plant; INI.pos = 0; pintaInici(); return; }
  const meu = t.closest('[data-meu]'); if (meu) { const p = persJo(Q()); if (p) editaCasella(p.id, meu.dataset.meu); return; }
  const per = t.closest('[data-periode]'); if (per) { PERIODE = per.dataset.periode; pinta(); return; }
  const ci = t.closest('[data-cicle]'); if (ci) { editaCicle(+ci.dataset.cicle); return; }
  const to = t.closest('[data-torn]'); if (to) { editaTorn(to.dataset.torn); return; }
  const eq = t.closest('[data-equip]'); if (eq) { editaEquip(eq.dataset.equip); return; }
  const pe = t.closest('[data-pers]'); if (pe) { editaPersona(pe.dataset.pers); return; }
  const fu = t.closest('[data-funcio]'); if (fu) { editaFuncio(fu.dataset.funcio); return; }
  const co = t.closest('[data-coinc]'); if (co) { diaCoinc(co.dataset.coinc); return; }
  const tc = t.closest('[data-treucoinc]'); if (tc) { treuCoinc(+tc.dataset.treucoinc); return; }
  const bo = t.closest('[data-bossa]'); if (bo) { mostraBossa(bo.dataset.bossa); return; }
  const lo = t.closest('[data-local]'); if (lo) {
    const q = Q(), l = q.locals.find((x) => x.dia === lo.dataset.local);
    confirma(T_("Treure «{f}» de les festes locals?", { f: l.nom }), T_('Treu')).then((ok) => { if (ok) { q.locals = q.locals.filter((x) => x !== l); desa(); pinta(); } });
    return;
  }
  const ab = t.closest('[data-abs]'); if (ab) { editaAbs(ab.dataset.abs); return; }
});
$('#i-equip').addEventListener('change', (e) => { INI.pos = +e.target.value; });
$('#m-pers').addEventListener('change', (e) => { D.jo[Q().id] = e.target.value; desa(); pinta(); });
$('#fitxer-taula').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) importaPersones(f); });
$('#fitxer').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) importaFitxer(f); });

// Botó enrere d'Android: tanca el diàleg o torna a la vista principal
if (NATIU && PL.App) {
  PL.App.addListener('backButton', () => {
    if (tancaDialeg) { tancaDialeg(); return; }
    const casa = D.aj.vista === 'meu' ? 'meu' : 'quadrant';
    if (VACT !== casa && D.qs.length) { posaVista(casa); return; }
    PL.App.exitApp();
  });
}

// ---------------- Inici ----------------
I18N.tradueix(document.body);
document.title = 'Xoriguer ' + T_('Torns');
$('#marca-sub').textContent = T_('Torns').toUpperCase();
lligaEquip();
lligaAjustos();
posaVista(D.qs.length ? (['quadrant', 'meu', 'recomptes', 'equip', 'ajustos'].includes(D.aj.vista) ? D.aj.vista : 'quadrant') : 'inici');
window.XActualitza?.inicia({ app: 'torns', versio: VERSIO });   // a l'APK: comprova sola en obrir-se
if (!NATIU && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
