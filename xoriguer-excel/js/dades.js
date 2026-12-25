// Eines de dades: filtres a les capçaleres, neteja d'un toc i comparar amb un altre fitxer.
import { MAXC, desplaca, adreca } from './formules.js';
import { textCel, valorCel, invalidaEixos, textEditable } from './graella.js';

let A = null;   // API de l'app (app.js la passa a inicia)
export function inicia(api) { A = api; }
const T_ = (s, v) => A.T_(s, v);

// ======================================================================
// Filtres
// ======================================================================
export function aplicaFiltre(f) {
  const fl = f.filtre;
  if (!fl) { f._ocultes = null; invalidaEixos(f); return 0; }
  const oc = new Set();
  const crits = Object.entries(fl.crit || {});
  if (crits.length) {
    for (let r = fl.r1 + 1; r <= fl.r2; r++) {
      for (const [c, cr] of crits) {
        const t = textCel(f, r, +c);
        if (cr.vals && !cr.vals.includes(t)) { oc.add(r); break; }
      }
    }
  }
  f._ocultes = oc;
  invalidaEixos(f);
  return oc.size;
}
/** Botó «Filtre»: el posa a la taula de la cel·la activa o el treu. */
export function commutaFiltre() {
  const f = A.full();
  A.abansLleu();
  if (f.filtre) { f.filtre = null; aplicaFiltre(f); A.despres({ recalc: false }); A.avis(T_('Filtre tret: es tornen a veure totes les files.')); return; }
  const s = A.S.sel;
  let q = s.r1 !== s.r2 || s.c1 !== s.c2 ? A.rangUtil() : A.regioActual(s.r, s.c);
  if (q.r2 <= q.r1) { A.S.hist.pop(); A.avis(T_('Posa la cel·la activa dins d\'una taula amb títols a la primera fila.'), 4500); return; }
  f.filtre = { r1: q.r1, c1: q.c1, r2: q.r2, c2: q.c2, crit: {} };
  aplicaFiltre(f);
  A.despres({ recalc: false });
  A.avis(T_('Toca les fletxes de la fila de títols per filtrar.'), 4000);
}
/** Menú d'una columna del filtre: ordenar, cercar i triar quins valors es veuen. */
export async function menuFiltre(c) {
  const f = A.full(), fl = f.filtre;
  if (!fl) return;
  // la taula pot haver crescut per sota
  let r2 = fl.r2;
  const ple = (r) => { for (let cc = fl.c1; cc <= fl.c2; cc++) { const x = f.cel.get(r * MAXC + cc); if (x && (x.f || (x.v !== null && x.v !== ''))) return true; } return false; };
  while (r2 < f.ext.r && ple(r2 + 1)) r2++;
  if (r2 !== fl.r2) fl.r2 = r2;
  const comptes = new Map();
  for (let r = fl.r1 + 1; r <= fl.r2; r++) { const t = textCel(f, r, c); comptes.set(t, (comptes.get(t) || 0) + 1); }
  const vals = [...comptes.keys()].sort((a, b) => (a === '' ? 1 : b === '' ? -1 : a.localeCompare(b, A.llengua(), { numeric: true })));
  const actuals = fl.crit[c] ? new Set(fl.crit[c].vals) : null;
  const titol = textCel(f, fl.r1, c) || adreca(fl.r1, c);
  const llista = vals.slice(0, 2000).map((v, i) => `<label class="xec fil" data-t="${A.esc(v.toLowerCase())}"><input type="checkbox" data-i="${i}" ${!actuals || actuals.has(v) ? 'checked' : ''}> <span>${v === '' ? `<i>${T_('(Buides)')}</i>` : A.esc(v)}</span> <small>${comptes.get(v)}</small></label>`).join('');
  const r = await A.dialeg({
    titol: T_('Filtre: {t}', { t: titol }),
    html: `<div class="fila-btn"><button type="button" data-valor="az">${T_('Ordena de A a Z')}</button><button type="button" data-valor="za">${T_('Ordena de Z a A')}</button></div>
      <input class="cerca-filtre" placeholder="${T_('Cerca…')}" autocomplete="off">
      <label class="xec"><input type="checkbox" class="tots" ${!actuals ? 'checked' : ''}> <b>${T_('Selecciona-ho tot')}</b></label>
      <div class="llista-filtre">${llista}</div>`,
    obert: (d) => {
      const bs = [...d.querySelectorAll('[data-i]')];
      d.querySelector('.tots').onchange = (e) => bs.forEach((b) => { if (!b.closest('.fil').hidden) b.checked = e.target.checked; });
      d.querySelector('.cerca-filtre').oninput = (e) => {
        const q = e.target.value.toLowerCase();
        d.querySelectorAll('.fil').forEach((l) => { l.hidden = q && !l.dataset.t.includes(q); });
        if (q) bs.forEach((b) => { b.checked = !b.closest('.fil').hidden; });
      };
    },
    ambCamps: false,
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('Treu el filtre de la columna'), valor: 'treu' }, { text: T_("D'acord"), valor: 'ok', primari: true }],
    recull: (d) => [...d.querySelectorAll('[data-i]')].filter((b) => b.checked).map((b) => vals[+b.dataset.i]),
  });
  const valor = r && r.valor;
  if (!valor) return;
  if (valor === 'az' || valor === 'za') { A.ordenaRang({ r1: fl.r1 + 1, c1: fl.c1, r2: fl.r2, c2: fl.c2 }, c, valor === 'za'); aplicaFiltre(A.full()); A.G.dibuixa(); return; }
  A.abansLleu();
  const crit = { ...fl.crit };
  if (valor === 'treu' || r.recollit.length === vals.length) delete crit[c];
  else crit[c] = { vals: r.recollit };
  f.filtre = { ...fl, crit };
  const n = aplicaFiltre(f);
  A.despres({ recalc: false });
  A.avis(n ? T_('{n} files amagades pel filtre', { n }) : T_('Es veuen totes les files'));
}

// ======================================================================
// Neteja de dades
// ======================================================================
const buit = (x) => !x || (!x.f && (x.v === null || x.v === undefined || x.v === ''));
function zona() {
  const s = A.S.sel;
  return s.r1 !== s.r2 || s.c1 !== s.c2 ? A.rangUtil() : A.regioActual(s.r, s.c);
}
function teCapcalera(f, q) {
  if (q.r2 <= q.r1) return false;
  let text = 0;
  for (let c = q.c1; c <= q.c2; c++) { const x = f.cel.get(q.r1 * MAXC + c); if (x && typeof valorCel(f, q.r1 * MAXC + c, x) === 'string') text++; }
  return text === q.c2 - q.c1 + 1;
}
/** Mou les files del bloc perquè quedin només les que diu «queda» (en ordre), i buida les de sota. */
function compacta(f, q, queda) {
  const dades = queda.map((r) => { const fila = []; for (let c = q.c1; c <= q.c2; c++) fila.push(f.cel.get(r * MAXC + c)); return { r, fila }; });
  for (let r = q.r1; r <= q.r2; r++) for (let c = q.c1; c <= q.c2; c++) f.cel.delete(r * MAXC + c);
  dades.forEach((d, i) => d.fila.forEach((cel, j) => { if (cel) f.cel.set((q.r1 + i) * MAXC + q.c1 + j, cel.f ? { ...cel, f: desplaca(cel.f, q.r1 + i - d.r, 0) } : cel); }));
}
const ACCIONS = [
  ['duplicats', 'Treu les files repetides', 'Deixa només la primera de cada fila igual.'],
  ['buides', 'Treu les files buides', 'Ajunta les files de la taula.'],
  ['espais', 'Treu els espais de més', 'Al principi, al final i dobles.'],
  ['nombres', 'Converteix el text en nombres i dates', '«1.234,50» o «03/05/2026» escrits com a text.'],
  ['separa', 'Separa una columna en diverses', 'Per comes, punt i coma, espais...'],
  ['omple', 'Omple les cel·les buides amb la de dalt', 'Per a llistes amb grups.'],
  ['maj', 'MAJÚSCULES', ''], ['min', 'minúscules', ''], ['prop', 'Primera Lletra En Majúscula', ''],
];
export async function neteja() {
  const v = await A.dialeg({
    titol: T_('Neteja les dades'),
    html: `<p class="suau petit">${T_('Treballa amb la selecció o, si només hi ha una cel·la, amb la taula on és. Es pot desfer amb Ctrl+Z.')}</p>
      <div class="llista-opcions">${ACCIONS.map(([k, n, d]) => `<button type="button" data-valor="${k}"><span><b>${T_(n)}</b>${d ? `<small>${T_(d)}</small>` : ''}</span></button>`).join('')}</div>`,
    accions: [{ text: T_('Tanca'), valor: null }],
  });
  if (!v) return;
  const f = A.full(), q = zona();
  if (v === 'separa') return separa(f);
  A.abansCels();
  let n = 0;
  const cap = teCapcalera(f, q);
  const ini = cap ? q.r1 + 1 : q.r1;
  if (v === 'duplicats' || v === 'buides') {
    const vist = new Set(), queda = [];
    for (let r = ini; r <= q.r2; r++) {
      const parts = []; for (let c = q.c1; c <= q.c2; c++) parts.push(textCel(f, r, c));
      const k = parts.join('\u0001');
      if (v === 'buides' ? parts.every((p) => p === '') : vist.has(k)) { n++; continue; }
      vist.add(k); queda.push(r);
    }
    if (n) compacta(f, { ...q, r1: ini }, queda);
  } else {
    for (let r = ini; r <= q.r2; r++) for (let c = q.c1; c <= q.c2; c++) {
      const k = r * MAXC + c, cel = f.cel.get(k);
      if (v === 'omple') {
        if (!buit(cel) || r === ini) continue;
        const dalt = f.cel.get((r - 1) * MAXC + c);
        if (buit(dalt)) continue;
        f.cel.set(k, dalt.f ? { ...dalt, f: desplaca(dalt.f, 1, 0) } : { ...dalt }); n++;
        continue;
      }
      if (!cel || cel.f || typeof cel.v !== 'string') continue;
      let nou = cel.v;
      if (v === 'espais') nou = nou.replace(/[   ]/g, ' ').replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim();
      else if (v === 'maj') nou = nou.toLocaleUpperCase(A.llengua());
      else if (v === 'min') nou = nou.toLocaleLowerCase(A.llengua());
      else if (v === 'prop') nou = nou.toLocaleLowerCase(A.llengua()).replace(/(^|[^\p{L}'’])(\p{L})/gu, (m, a, b) => a + b.toLocaleUpperCase(A.llengua()));
      else if (v === 'nombres') {
        const x = A.interpreta(nou.trim(), { ...cel, z: undefined });
        if (typeof x.v === 'number') { f.cel.set(k, { ...cel, v: x.v, ...(x.z && !cel.z ? { z: x.z } : {}) }); n++; }
        continue;
      }
      if (nou !== cel.v) { f.cel.set(k, { ...cel, v: nou }); n++; }
    }
  }
  A.despres();
  A.avis(n ? T_('Fet: {n} canvis.', { n }) : T_('No hi havia res a canviar.'), 3500);
}
async function separa(f) {
  const s = A.S.sel, c = s.c;
  const q = s.r1 !== s.r2 ? { r1: s.r1, r2: Math.min(s.r2, f.ext.r) } : (() => { const z = A.regioActual(s.r, s.c); return { r1: z.r1, r2: z.r2 }; })();
  const r = await A.dialeg({
    titol: T_('Separa la columna {c}', { c: adreca(0, c).replace(/\d+$/, '') }), ambCamps: true,
    html: `<label class="camp"><span>${T_('Separador')}</span><select name="sep">
      <option value=",">${T_('Coma')} ( , )</option><option value=";">${T_('Punt i coma')} ( ; )</option><option value="\t">${T_('Tabulador')}</option>
      <option value=" ">${T_('Espai')}</option><option value="-">${T_('Guió')} ( - )</option><option value="/">${T_('Barra')} ( / )</option><option value="|">|</option><option value="altre">${T_('Un altre…')}</option></select></label>
      <label class="camp"><span>${T_('Un altre separador')}</span><input name="altre" maxlength="5"></label>`,
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('Separa'), valor: 'ok', primari: true }],
  });
  if (r.valor !== 'ok') return;
  const sep = r.camps.sep === 'altre' ? r.camps.altre : r.camps.sep;
  if (!sep) return;
  const parts = [];
  let max = 1;
  for (let rr = q.r1; rr <= q.r2; rr++) { const t = textCel(f, rr, c); const p = t ? t.split(sep).map((x) => x.trim()) : null; parts.push(p); if (p) max = Math.max(max, p.length); }
  if (max < 2) { A.avis(T_('Cap cel·la no té aquest separador.')); return; }
  // si a la dreta hi ha dades, s'hi fa lloc
  let ocupat = false;
  for (let rr = q.r1; rr <= q.r2 && !ocupat; rr++) for (let cc = c + 1; cc < c + max; cc++) if (!buit(f.cel.get(rr * MAXC + cc))) { ocupat = true; break; }
  if (ocupat) A.insereix('c', c + 1, max - 1);
  A.abansCels();
  parts.forEach((p, i) => { if (p) p.forEach((t, j) => A.posaCel(A.full(), q.r1 + i, c + j, t)); });
  A.despres();
  A.avis(T_('Separat en {n} columnes.', { n: max }));
}

// ======================================================================
// Comparar amb un altre fitxer
// ======================================================================
export async function compara() {
  const fs = await A.triaFitxers();
  if (!fs[0]) return;
  A.carregant(true);
  let altre;
  try { altre = (await A.llegeixFitxer(fs[0].dades, fs[0].nom)).llibre; } catch (e) { A.avis(T_("No s'ha pogut obrir el fitxer."), 4000); return; } finally { A.carregant(false); }
  const ll = A.S.ll, dif = [], perFull = new Map();
  ll.fulls.forEach((f, fi) => {
    const g = altre.fulls.find((x) => x.nom.toLowerCase() === f.nom.toLowerCase()) || altre.fulls[fi];
    if (!g) return;
    const claus = new Set([...f.cel.keys(), ...g.cel.keys()]);
    const marcades = new Set();
    for (const k of claus) {
      const r = Math.floor(k / MAXC), c = k % MAXC;
      const a = textCel(f, r, c), b = textCel(g, r, c);
      if (a !== b) { marcades.add(k); if (dif.length < 400) dif.push({ fi, r, c, a, b }); }
    }
    perFull.set(fi, marcades);
  });
  const total = [...perFull.values()].reduce((s, x) => s + x.size, 0);
  // marques al full actiu (i en canviar de full, al que toqui)
  A.S.diffs = perFull;
  A.S.diff = perFull.has(ll.actiu) ? { fi: ll.actiu, claus: perFull.get(ll.actiu) } : null;
  A.G.dibuixa();
  if (!total) { A.avis(T_('Els dos fitxers tenen les mateixes dades.'), 4000); A.S.diff = null; return; }
  const v = await A.dialeg({
    titol: T_('{n} cel·les diferents', { n: total }), ample: true,
    html: `<p class="suau petit">${T_('Comparat amb «{n}». Les cel·les diferents queden marcades en groc. Toca una línia per anar-hi.', { n: A.esc(fs[0].nom) })}</p>
      <div class="llista-difs">${dif.map((d, i) => `<button type="button" data-valor="d${i}"><b>${A.esc(ll.fulls[d.fi].nom)}!${adreca(d.r, d.c)}</b>
        <span class="vell">${A.esc(d.b) || '<i>—</i>'}</span> → <span class="nou">${A.esc(d.a) || '<i>—</i>'}</span></button>`).join('')}
      ${total > dif.length ? `<p class="suau petit">${T_('… i {n} més.', { n: total - dif.length })}</p>` : ''}</div>`,
    accions: [{ text: T_('Treu les marques'), valor: 'treu' }, { text: T_("D'acord"), valor: 'ok', primari: true }],
  });
  if (v === 'treu') { A.S.diff = null; A.S.diffs = null; A.G.dibuixa(); return; }
  if (v && v[0] === 'd') { const d = dif[+v.slice(1)]; A.vesA(d.fi, d.r, d.c); }
}
export { textEditable };
