// Xoriguer Excel · app principal.
import { S, full } from './estat.js';
import { $, T_, esc, avis, dialeg, demana, confirma, llegeix, desa as desaPref } from './util.js';
import { MAXR, MAXC, Calculadora, canonica, desplaca, reescriu, adreca, llegeixAdreca, nomCol, interpretaData, esErr, NOMS_FUNCIONS } from './formules.js';
import { llibreNou, fullNou, recalculaExt, estil, llegeix as llegeixFitxer, escriu, csvDe, tipusDe, AMPLE, ALT } from './fitxers.js';
import * as G from './graella.js';
import { ESC, NATIU, PLATAFORMA, triaFitxers, desaDoc, comparteix, potCompartir, recents, desaRecent, treuRecent, dadesRecent, deB64 } from './plataforma.js';
import { Codi } from './formules.js';
import * as D from './dades.js';
import * as FX from './fitxa.js';
import * as AD from './autodesa.js';
import { escaneja, escanejant, tancaEscaneig, pngCodi } from './codis.js';
import { TIPUS as TIPUS_GRAFIC, pngGrafic } from './grafics.js';
import { dialegImpressio, dialegEtiquetes } from './imprimeix.js';
import { taulaDeFoto } from './ocr.js';

export const VERSIO = '1.4.1';
const URL_VERSIONS = 'https://xoriguer.dev/versions/excel/versio.json';
const WEB = 'https://xoriguer.dev/';
const DEC_COMA = () => ['ca', 'es', 'fr'].includes(window.I18N?.llengua || 'ca');

// ---------- llibreries (ExcelJS només quan cal) ----------
let pExcelJS = null;
function carregaExcelJS() {
  if (window.ExcelJS) return Promise.resolve(window.ExcelJS);
  if (!pExcelJS) pExcelJS = new Promise((ok, ko) => {
    const s = document.createElement('script'); s.src = 'vendor/exceljs.min.js';
    s.onload = () => ok(window.ExcelJS); s.onerror = () => { pExcelJS = null; ko(new Error('ExcelJS')); };
    document.head.appendChild(s);
  });
  return pExcelJS;
}
function esperaXLSX() {
  if (window.XLSX) return Promise.resolve();
  return new Promise((ok) => { const t = setInterval(() => { if (window.XLSX) { clearInterval(t); ok(); } }, 20); });
}

// ---------- idioma ----------
function aplicaIdioma() {
  const l = window.I18N.posa(llegeix('idioma', ''));
  document.documentElement.lang = l;
  window.I18N.tradueix(document.body);
  G.oblidaFormats();
}

// ======================================================================
// Document: obrir, nou, desar, tancar
// ======================================================================
function posaLlibre(ll, doc) {
  S.ll = ll; S.doc = doc; S.calc = new Calculadora(ll); S.versio = 0; S.diff = null; S.diffs = null; S.grafSel = null;
  for (const f of ll.fulls) if (f.filtre) D.aplicaFiltre(f);
  S.hist = []; S.refer = []; S.clip = null;
  S.sel = { r: 0, c: 0, r1: 0, c1: 0, r2: 0, c2: 0 };
  $('inici').hidden = true; $('doc').hidden = false;
  pintaPestanyes(); pintaTitol();
  G.reinicia();
  G.selecciona(0, 0);
  G.focus();
  desaPref('obert', true);
}
let comptador = 1;
async function nouLlibre() {
  if (!(await potDescartar())) return;
  await esperaXLSX();
  const nom = T_('Llibre') + (comptador > 1 ? ' ' + comptador : '') + '.xlsx';
  comptador++;
  posaLlibre(llibreNou(T_('Full') + '1'), { id: 'nou-' + Date.now(), nom, tipus: 'xlsx', modificat: false });
}

async function obreDades(dades, { nom = 'Llibre.xlsx', cami, handle } = {}) {
  if (!(await potDescartar())) return;
  carregant(true);
  try {
    await esperaXLSX();
    await new Promise((r) => setTimeout(r, 30));   // que es vegi el «Obrint…»
    const { llibre, tipus } = await llegeixFitxer(dades, nom, carregaExcelJS);
    if (!/\.[a-z0-9]{2,5}$/i.test(nom)) nom += '.' + tipus;
    const id = cami || nom + ':' + dades.length;
    posaLlibre(llibre, { id, nom, tipus, cami, handle, modificat: false });
    desaRecent({ id, nom, cami, mida: dades.length, dades: cami && ESC ? undefined : dades });
  } catch (e) {
    console.error(e);
    avis(T_("No s'ha pogut obrir el fitxer.") + ' ' + (e.message || ''), 6000);
  } finally { carregant(false); }
}
function carregant(v, text) { $('carregant').hidden = !v; $('carregant').querySelector('span').textContent = text || T_('Obrint…'); }

async function obre() {
  const fs = await triaFitxers();
  if (fs[0]) await obreDades(fs[0].dades, fs[0]);
}

const ESCRIPTIBLES = ['xlsx', 'xlsm', 'xlsb', 'xls', 'ods', 'fods', 'csv', 'txt', 'html'];
/** En desar .xlsx: els codis i els gràfics també com a imatges (l'Excel de Microsoft no sap dibuixar-los) i la definició dels gràfics. */
async function extres() {
  const generades = {}, meta = { versio: 1, grafics: {}, generades: {} };
  let hiHa = false;
  for (const f of S.ll.fulls) {
    const llista = [];
    const [EC, EF] = G.eixos(f);
    let n = 0;
    for (const [k, cel] of f.cel) {
      if (!cel.f || n > 2000) continue;
      const v = G.valorCel(f, k, cel);
      if (!(v instanceof Codi)) continue;
      const r = Math.floor(k / MAXC), c = k % MAXC, m = G.fusioDe(f, r, c);
      const r2 = m ? m.r2 : r, c2 = m ? m.c2 : c;
      const w = EC.pos(c2 + 1) - EC.pos(c), h = EF.pos(r2 + 1) - EF.pos(r);
      const png = await pngCodi(v, w, h);
      if (png) { llista.push({ dades: png, ext: 'png', tl: { c: c + 0.02, r: r + 0.04 }, br: { c: c2 + 0.98, r: r2 + 0.96 } }); n++; }
    }
    for (const gr of f.grafics || []) llista.push({ dades: await pngGrafic(gr, f), ext: 'png', tl: { ...gr.tl }, mida: { ...gr.mida } });
    if (llista.length) { generades[f.nom] = llista; meta.generades[f.nom] = llista.map((x) => x.tl); hiHa = true; }
    if ((f.grafics || []).length) { meta.grafics[f.nom] = f.grafics; hiHa = true; }
  }
  return hiHa ? { generades, meta } : null;
}
async function desaDocument(com = false) {
  if (!S.ll) return false;
  if (S.ed) G.acabaEdicio(true);
  let tipus = S.doc.tipus;
  let nom = S.doc.nom;
  if (!ESCRIPTIBLES.includes(tipus)) { com = true; tipus = 'xlsx'; nom = nom.replace(/\.[^.]+$/, '') + '.xlsx'; }
  if (!com && (tipus === 'csv' || tipus === 'txt') && S.ll.fulls.length > 1) {
    const v = await dialeg({
      titol: T_('Aquest llibre té diversos fulls'),
      html: `<p>${T_('Un fitxer {t} només guarda el full actiu. Vols desar-lo com a Excel (.xlsx) per no perdre res?', { t: tipus.toUpperCase() })}</p>`,
      accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('Només el full actiu'), valor: 'csv' }, { text: T_('Desa com a .xlsx'), valor: 'xlsx', primari: true }],
    });
    if (!v) return false;
    if (v === 'xlsx') { com = true; tipus = 'xlsx'; nom = nom.replace(/\.[^.]+$/, '') + '.xlsx'; }
  }
  if (!com && (tipus === 'xls' || tipus === 'xlsb') && S.ll.fulls.some((f) => { for (const c of f.cel.values()) if (c.f) return true; return false; })) {
    const v = await dialeg({
      titol: T_('Aquest format no guarda les fórmules'),
      html: `<p>${T_('Un fitxer {t} es desarà amb els resultats, però sense les fórmules. Vols desar-lo com a Excel (.xlsx) per conservar-les?', { t: '.' + tipus })}</p>`,
      accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('Només els resultats'), valor: 'res' }, { text: T_('Desa com a .xlsx'), valor: 'xlsx', primari: true }],
    });
    if (!v) return false;
    if (v === 'xlsx') { com = true; tipus = 'xlsx'; nom = nom.replace(/\.[^.]+$/, '') + '.xlsx'; }
  }
  if (com) {
    const r = await triaFormat(nom, tipus);
    if (!r) return false;
    ({ nom, tipus } = r);
  }
  carregant(true);
  try {
    if (S.ll.viu) S.calc.recalcula();
    const dades = await escriu(S.ll, tipus, carregaExcelJS, { sepDecimalComa: DEC_COMA(), extres });
    const res = await desaDoc(dades, nom, { com: com || !(S.doc.cami || S.doc.handle), cami: com ? undefined : S.doc.cami, handle: com ? undefined : S.doc.handle });
    if (!res) return false;
    Object.assign(S.doc, { nom: res.nom || nom, tipus, cami: res.cami ?? (com ? undefined : S.doc.cami), handle: res.handle ?? (com ? undefined : S.doc.handle) });
    const vellId = S.doc.id;
    S.doc.id = S.doc.cami || S.doc.nom + ':' + dades.length;
    if (vellId !== S.doc.id && String(vellId).startsWith('nou-')) treuRecent(vellId);
    desaRecent({ id: S.doc.id, nom: S.doc.nom, cami: S.doc.cami, mida: dades.length, dades: S.doc.cami && ESC ? undefined : dades });
    modificat(false);
    AD.oblida();
    if (!NATIU) avis(T_('Desat: {n}', { n: S.doc.nom }));
    return true;
  } catch (e) {
    console.error(e); avis(T_("No s'ha pogut desar.") + ' ' + (e.message || ''), 6000); return false;
  } finally { carregant(false); }
}

const FORMATS = [
  ['xlsx', 'Excel (.xlsx)', 'Recomanat: es veu bé a tot arreu i guarda els formats.'],
  ['xls', 'Excel 97-2003 (.xls)', 'Per a programes antics. Desa els resultats, no les fórmules.'],
  ['xlsm', 'Excel amb macros (.xlsm)', 'Manté les macros que portava el fitxer.'],
  ['xlsb', 'Excel binari (.xlsb)', 'Fitxers molt grans. Desa els resultats, no les fórmules.'],
  ['ods', 'OpenDocument (.ods)', 'LibreOffice i OpenOffice.'],
  ['csv', 'CSV (.csv)', 'Només dades del full actiu, sense formats.'],
  ['html', 'Pàgina web (.html)', 'Per veure-ho en un navegador.'],
];
async function triaFormat(nom, tipus) {
  const base = nom.replace(/\.[^.]+$/, '');
  const r = await dialeg({
    titol: T_('Desa com a…'), ambCamps: true,
    html: `<label class="camp"><span>${T_('Nom')}</span><input name="nom" value="${esc(base)}" autocomplete="off" spellcheck="false"></label>
      <label class="camp"><span>${T_('Format')}</span><select name="tipus">${FORMATS.map(([k, n]) => `<option value="${k}" ${k === (ESCRIPTIBLES.includes(tipus) ? tipus : 'xlsx') ? 'selected' : ''}>${esc(T_(n))}</option>`).join('')}</select></label>
      <p class="suau petit" id="desc-format"></p>`,
    obert: (d) => {
      const sel = d.querySelector('select'), p = d.querySelector('#desc-format');
      const posa = () => { p.textContent = T_(FORMATS.find((x) => x[0] === sel.value)[2]); };
      sel.onchange = posa; posa();
    },
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('Desa'), valor: 'ok', primari: true }],
  });
  if (r.valor !== 'ok') return null;
  const n = (r.camps.nom || base).trim().replace(/[\\/:*?"<>|]/g, '_') || 'Llibre';
  return { nom: n + '.' + r.camps.tipus, tipus: r.camps.tipus };
}

function modificat(v) {
  if (!S.doc) return;
  S.doc.modificat = v;
  $('punt-canvis').hidden = !v;
  ESC?.posaModificat?.(v);
}
function pintaTitol() {
  $('titol-doc').textContent = S.doc.nom;
  document.title = S.doc.nom + ' · Xoriguer Excel';
  modificat(S.doc.modificat);
}
async function potDescartar() {
  if (!S.ll || !S.doc?.modificat) return true;
  if (S.ed) G.acabaEdicio(true);
  const v = await dialeg({
    titol: T_('Vols desar els canvis?'),
    html: `<p>${T_('«{n}» té canvis sense desar.', { n: esc(S.doc.nom) })}</p>`,
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('No desis'), valor: 'no', perill: true }, { text: T_('Desa'), valor: 'si', primari: true }],
  });
  if (v === 'si') return desaDocument(false);
  if (v === 'no') AD.oblida();
  return v === 'no';
}
async function tancaDocument() {
  if (!(await potDescartar())) return false;
  S.ll = null; S.doc = null; S.ed = null;
  $('doc').hidden = true; $('inici').hidden = false;
  document.title = 'Xoriguer Excel';
  desaPref('obert', false);
  ESC?.posaModificat?.(false);
  pintaRecents();
  return true;
}

// ======================================================================
// Desfer / refer
// ======================================================================
function clona(f) {
  return { ...f, cel: new Map(f.cel), cols: new Map(f.cols), files: new Map(f.files), fusions: f.fusions.map((m) => ({ ...m })), fixa: { ...f.fixa }, ext: { ...f.ext }, _ec: null, _ef: null };
}
/** lleu: sense copiar les cel·les (canvis d'amplades, fulls, combinacions...). */
function instantania(lleu = false) {
  return { fulls: S.ll.fulls.map((f) => (lleu ? { ...f, cols: new Map(f.cols), files: new Map(f.files), fusions: f.fusions.map((m) => ({ ...m })), fixa: { ...f.fixa }, ext: { ...f.ext }, _ec: null, _ef: null } : clona(f))),
    actiu: S.ll.actiu, sel: { ...S.sel } };
}
function afegeixHist(e) {
  S.hist.push(e);
  const n = S.ll.fulls.reduce((s, f) => s + f.cel.size, 0);
  const max = n > 300000 ? 12 : n > 50000 ? 40 : 100;
  // les instantànies completes pesen: se'n guarden poques amb fulls grans
  let completes = 0;
  for (let i = S.hist.length - 1; i >= 0; i--) if (S.hist[i].t === 'snap' && !S.hist[i].lleu && ++completes > max / 4) { S.hist.splice(0, i + 1); break; }
  while (S.hist.length > max) S.hist.shift();
  S.refer = [];
}
/** Abans d'un canvi d'estructura (inserir/eliminar files, fulls...): còpia de tot. */
function abans() { tancaRegistre(); afegeixHist({ t: 'snap', st: instantania(false), lleu: false }); }
function abansLleu() { tancaRegistre(); afegeixHist({ t: 'snap', st: instantania(true), lleu: true }); }
/** Abans de canviar cel·les del full actiu: només es guarden les que canvien (ràpid amb fulls enormes). */
let reg = null;
function abansCels() {
  tancaRegistre();
  const f = full(), vells = new Map();
  const set = Map.prototype.set, del = Map.prototype.delete;
  f.cel.set = function (k, v) { if (!vells.has(k)) vells.set(k, this.get(k)); return set.call(this, k, v); };
  f.cel.delete = function (k) { if (!vells.has(k)) vells.set(k, this.get(k)); return del.call(this, k); };
  reg = { f, fi: S.ll.actiu, vells, sel: { ...S.sel } };
}
function tancaRegistre() {
  if (!reg) return null;
  delete reg.f.cel.set; delete reg.f.cel.delete;
  const r = reg; reg = null; return r;
}
function despres({ recalc = true, totsFulls = false, ext = false } = {}) {
  const r = tancaRegistre();
  if (r && r.vells.size) {
    afegeixHist({ t: 'diff', fi: r.fi, vells: r.vells, sel: r.sel });
    for (const k of r.vells.keys()) if (r.f.cel.has(k)) { const rr = Math.floor(k / MAXC), cc = k % MAXC; if (rr > r.f.ext.r) r.f.ext.r = rr; if (cc > r.f.ext.c) r.f.ext.c = cc; }
  }
  for (const f of totsFulls ? S.ll.fulls : [full()]) { if (totsFulls || ext) recalculaExt(f); G.invalidaEixos(f); }
  if (recalc) { S.ll.viu = true; S.calc.invalida(); }
  S.versio = (S.versio || 0) + 1;
  modificat(true);
  G.dibuixa(); actualitzaBarra(); estatSeleccio();
}
function restaura(st) {
  S.ll.fulls = st.fulls; S.ll.actiu = Math.min(st.actiu, st.fulls.length - 1); S.sel = { ...st.sel };
  for (const f of S.ll.fulls) recalculaExt(f);
}
function aplicaDiff(e) {
  const f = S.ll.fulls[e.fi], ara = new Map();
  for (const [k, v] of e.vells) { ara.set(k, f.cel.get(k)); if (v === undefined) f.cel.delete(k); else f.cel.set(k, v); }
  const tornada = { t: 'diff', fi: e.fi, vells: ara, sel: { ...S.sel } };
  S.ll.actiu = e.fi; S.sel = { ...e.sel };
  recalculaExt(f);
  return tornada;
}
function desfesRefes(de, a) {
  if (S.ed) G.acabaEdicio(false);
  tancaRegistre();
  if (!de.length) return;
  const e = de.pop();
  if (e.t === 'diff') a.push(aplicaDiff(e));
  else { a.push({ t: 'snap', st: instantania(e.lleu), lleu: e.lleu }); restaura(e.st); }
  S.ll.viu = true; S.calc.invalida(); S.versio = (S.versio || 0) + 1;
  for (const f of S.ll.fulls) if (f.filtre) D.aplicaFiltre(f);
  posicions.clear();
  pintaPestanyes(); modificat(true);
  G.dibuixa(); G.mostra(S.sel.r, S.sel.c); actualitzaBarra(); estatSeleccio();
}
function desfes() { if (S.ed) { G.acabaEdicio(false); return; } desfesRefes(S.hist, S.refer); }
function refes() { desfesRefes(S.refer, S.hist); }

// ======================================================================
// Escriure a les cel·les
// ======================================================================
const VERITAT = { TRUE: true, FALSE: false, VERTADER: true, FALS: false, VERDADERO: true, FALSO: false, VRAI: true, FAUX: false };
/** Interpreta el que s'escriu: nombre, data, percentatge, fórmula, text... */
export function interpreta(txt, ant) {
  const t = String(txt);
  if (t === '') return { v: null };
  if (t[0] === '=' && t.length > 1) return { f: canonica(t.slice(1)), v: null };
  if (t[0] === "'") return { v: t.slice(1), z: ant?.z === '@' ? '@' : undefined, text: true };
  if (ant && ant.z === '@') return { v: t };
  const s = t.trim();
  const coma = DEC_COMA();
  let m;
  // percentatge
  if ((m = /^([-+]?[\d.,\s]+)\s*%$/.exec(s))) { const n = nombre(m[1], coma); if (n !== null) return { v: n / 100, z: /[.,]\d/.test(m[1]) ? '0.00%' : '0%' }; }
  // moneda
  if ((m = /^([-+]?[\d.,\s]+)\s*€$/.exec(s)) || (m = /^€\s*([-+]?[\d.,\s]+)$/.exec(s))) { const n = nombre(m[1], coma); if (n !== null) return { v: n, z: '#,##0.00 "€"' }; }
  if ((m = /^\$\s*([-+]?[\d.,\s]+)$/.exec(s))) { const n = nombre(m[1], coma); if (n !== null) return { v: n, z: '"$"#,##0.00' }; }
  const n = nombre(s, coma);
  if (n !== null) return { v: n, z: /\d[.,]\d{3}([.,]|$)/.test(s) && ((coma && s.includes('.')) || (!coma && s.includes(','))) ? (/[.,]\d{1,2}$/.test(s) && !/[.,]\d{3}$/.test(s) ? '#,##0.00' : '#,##0') : undefined };
  // hora
  if ((m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(s)) && +m[1] < 24 && +m[2] < 60) return { v: (+m[1] * 3600 + +m[2] * 60 + +(m[3] || 0)) / 86400, z: m[3] ? 'hh:mm:ss' : 'hh:mm' };
  // data
  const d = interpretaData(s, (window.I18N?.llengua || 'ca') === 'en');
  if (d !== null) {
    const X = window.XLSX;
    const jaData = ant && ant.z && X && X.SSF.is_date(ant.z);
    const ordre = (window.I18N?.llengua || 'ca') === 'en' ? 'm/d/yyyy' : 'dd/mm/yyyy';
    return { v: d, z: jaData ? ant.z : d % 1 ? ordre + ' hh:mm' : ordre };
  }
  const up = s.toUpperCase();
  if (up in VERITAT) return { v: VERITAT[up] };
  return { v: t };
}
function nombre(s, coma) {
  s = s.replace(/\s/g, '');
  if (!s) return null;
  if (/^[-+]?\d+(\.\d+)?[eE][-+]?\d+$/.test(s)) return Number(s);
  const mil = coma ? '.' : ',', dec = coma ? ',' : '.';
  const reMil = new RegExp(`^[-+]?\\d{1,3}(\\${mil}\\d{3})+(\\${dec}\\d+)?$`);
  const reSimple = new RegExp(`^[-+]?(\\d+(\\${dec}\\d*)?|\\${dec}\\d+)$`);
  if (reMil.test(s)) return Number(s.split(mil).join('').replace(dec, '.'));
  if (reSimple.test(s)) return Number(s.replace(dec, '.'));
  // l'altre separador com a decimal (12.5 en català): ho acceptem si no pot ser de milers
  const alt = new RegExp(`^[-+]?\\d+\\${mil}\\d+$`);
  if (alt.test(s) && !/\d{3}$/.test(s.split(mil)[1] || '')) return Number(s.replace(mil, '.'));
  if (alt.test(s) && /^[-+]?0\D/.test(s)) return Number(s.replace(mil, '.'));
  return null;
}
function celNova(ant, x) {
  const c = {};
  if (ant) { if (ant.s) c.s = ant.s; if (ant.z) c.z = ant.z; if (ant.l) c.l = ant.l; }
  c.v = x.v ?? null;
  if (x.f) c.f = x.f;
  if (x.z && (!c.z || c.z === 'General' || x.z.includes('%') || x.z.includes('€') || x.z.includes('$') || /[dmyh]/.test(x.z))) c.z = x.z;
  if (x.text && c.z && c.z !== '@' && x.z === undefined) { /* text forçat: deixem el format */ }
  return c;
}
function posaCel(f, r, c, txt) {
  const k = r * MAXC + c, ant = f.cel.get(k);
  const x = interpreta(txt, ant);
  const nova = celNova(ant, x);
  if (nova.v === null && !nova.f && !nova.s && !nova.z) f.cel.delete(k); else f.cel.set(k, nova);
}
function escriuCel(r, c, txt) {
  abansCels();
  posaCel(full(), r, c, txt);
  // formula amb la funció mal escrita: avís
  despres();
  const cel = full().cel.get(r * MAXC + c);
  if (cel && cel.f) {
    const v = G.valorCel(full(), r * MAXC + c, cel);
    if (esErr(v) && v.c === '#NAME?') avis(T_('Hi ha un nom que no conec a la fórmula.'), 3500);
  }
}

/** Itera les claus de les cel·les existents dins d'un rang (ràpid amb rangs enormes). */
function* clausDins(f, q) {
  const area = (q.r2 - q.r1 + 1) * (q.c2 - q.c1 + 1);
  if (area <= f.cel.size * 2 && area < 400000) {
    for (let r = q.r1; r <= q.r2; r++) for (let c = q.c1; c <= q.c2; c++) { const k = r * MAXC + c; if (f.cel.has(k)) yield k; }
  } else {
    for (const k of [...f.cel.keys()]) { const r = Math.floor(k / MAXC), c = k % MAXC; if (r >= q.r1 && r <= q.r2 && c >= q.c1 && c <= q.c2) yield k; }
  }
}
/** El rang seleccionat, retallat a la zona amb dades (per a columnes/files senceres). */
function rangUtil(q = S.sel) {
  const f = full();
  return { r1: q.r1, c1: q.c1, r2: Math.min(q.r2, Math.max(q.r1, f.ext.r)), c2: Math.min(q.c2, Math.max(q.c1, f.ext.c)) };
}

function esborraContingut() {
  const f = full(); abansCels();
  for (const k of clausDins(f, S.sel)) {
    const c = f.cel.get(k);
    if (c.s || c.z) f.cel.set(k, { v: null, s: c.s, z: c.z }); else f.cel.delete(k);
  }
  despres();
}
function esborraTot() {
  const f = full(); abans();
  for (const k of clausDins(f, S.sel)) f.cel.delete(k);
  f.fusions = f.fusions.filter((m) => !(m.r1 >= S.sel.r1 && m.r2 <= S.sel.r2 && m.c1 >= S.sel.c1 && m.c2 <= S.sel.c2));
  despres({ ext: true });
}

// ======================================================================
// Formats
// ======================================================================
function celActiva() { return full().cel.get(S.sel.r * MAXC + S.sel.c); }
function modificaEstil(fn, { crea = true } = {}) {
  const f = full(); abansCels();
  const q = rangUtil();
  const fes = (k) => { const c = f.cel.get(k) || { v: null }; const s = fn({ ...(c.s || {}) }, c); f.cel.set(k, { ...c, s: estil(s) }); if (f.cel.get(k).s === undefined) { const x = { ...f.cel.get(k) }; delete x.s; if (x.v === null && !x.f && !x.z) f.cel.delete(k); else f.cel.set(k, x); } };
  if (crea && (q.r2 - q.r1 + 1) * (q.c2 - q.c1 + 1) <= 300000) { for (let r = q.r1; r <= q.r2; r++) for (let c = q.c1; c <= q.c2; c++) fes(r * MAXC + c); }
  else for (const k of clausDins(f, q)) fes(k);
  despres({ recalc: false });
}
function commuta(prop) {
  const act = celActiva(), nou = !(act && act.s && act.s[prop]);
  modificaEstil((s) => { s[prop] = nou || undefined; return s; });
}
const FONTS = ['Calibri', 'Arial', 'Aptos', 'Cambria', 'Candara', 'Comic Sans MS', 'Consolas', 'Courier New', 'Georgia', 'Segoe UI', 'Tahoma',
  'Times New Roman', 'Trebuchet MS', 'Verdana', 'Libre Barcode 39', 'Libre Barcode 39 Text', 'Libre Barcode 39 Extended', 'Libre Barcode 39 Extended Text',
  'Libre Barcode 128', 'Libre Barcode 128 Text', 'Libre Barcode EAN13 Text'];
const MIDES = [6, 7, 8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 32, 36, 40, 44, 48, 54, 60, 66, 72, 80, 96];
function omplenaSelect(sel, valors, actual) {
  const llista = valors.includes(actual) ? valors : [...valors, actual].sort((a, b) => (typeof a === 'number' ? a - b : 0));
  if (sel._llista !== llista.join('|')) {
    sel.innerHTML = llista.map((v) => `<option value="${esc(v)}">${esc(v)}</option>`).join('');
    sel._llista = llista.join('|');
  }
  sel.value = String(actual);
}
function posaFont(fn) { modificaEstil((s) => { s.fn = fn === 'Calibri' ? undefined : fn; return s; }); }
function posaMida(fs) {
  if (!(fs >= 1 && fs <= 409)) return;
  modificaEstil((s) => { s.fs = fs === 11 ? undefined : fs; return s; });
  // com Excel: la fila es fa més alta si la lletra no hi cap (només les files sense alçada triada)
  const f = full(), q = rangUtil(), [, EF] = G.eixos(f), cal = Math.ceil(fs * 4 / 3 * 1.3 + 4);
  let canvi = false;
  for (let r = q.r1; r <= Math.min(q.r2, q.r1 + 5000); r++) if (!f.files.has(r) && cal > EF.mida(r)) { f.files.set(r, cal); canvi = true; }
  if (canvi) { G.invalidaEixos(f); G.dibuixa(); }
}
function alinea(h) {
  const act = celActiva(), igual = act && act.s && act.s.h === h;
  modificaEstil((s) => { s.h = igual ? undefined : h; return s; });
}
function posaFormat(z) {
  const f = full(); abansCels();
  const q = rangUtil();
  const area = (q.r2 - q.r1 + 1) * (q.c2 - q.c1 + 1);
  const fes = (k) => { const c = f.cel.get(k) || { v: null }; const x = { ...c }; if (z && z !== 'General') x.z = z; else delete x.z; if (x.v === null && !x.f && !x.s && !x.z) f.cel.delete(k); else f.cel.set(k, x); };
  if (area <= 300000) { for (let r = q.r1; r <= q.r2; r++) for (let c = q.c1; c <= q.c2; c++) fes(r * MAXC + c); } else for (const k of clausDins(f, q)) fes(k);
  despres({ recalc: false }); actualitzaEines();
}
function decimals(d) {
  const act = celActiva();
  let z = (act && act.z) || 'General';
  let v = act ? G.valorCel(full(), S.sel.r * MAXC + S.sel.c, act) : 0;
  if (z === 'General') {
    const t = typeof v === 'number' ? String(v) : '';
    const n = t.includes('.') ? t.split('.')[1].length : 0;
    z = n ? '0.' + '0'.repeat(n) : '0';
  }
  const m = /(0+)?(\.(0+))?/.exec(z.replace(/"[^"]*"/g, '').replace(/[^0.#,%]/g, (x) => x));
  // canvia el primer grup de decimals
  if (d > 0) z = /\.0+/.test(z) ? z.replace(/\.(0+)/, (x, z0) => '.' + z0 + '0') : z.replace(/0(?![^"]*")/, '0.0');
  else z = /\.0(?!0)/.test(z) ? z.replace(/\.0(?!0)/, '') : z.replace(/\.(0+)0/, (x, z0) => '.' + z0);
  void m;
  posaFormat(z);
}
const FORMATS_NUM = [
  ['General', 'General'], ['#,##0.00', 'Nombre'], ['#,##0', 'Nombre sense decimals'], ['#,##0.00 "€"', 'Moneda (€)'], ['"$"#,##0.00', 'Moneda ($)'],
  ['0%', 'Percentatge'], ['0.00%', 'Percentatge amb decimals'], ['dd/mm/yyyy', 'Data'], ['d mmmm yyyy', 'Data llarga'], ['dd/mm/yyyy hh:mm', 'Data i hora'], ['hh:mm', 'Hora'],
  ['0.00E+00', 'Científic'], ['# ?/?', 'Fracció'], ['@', 'Text'],
];

const PALETA = ['#000000', '#434343', '#7F7F7F', '#BFBFBF', '#FFFFFF', '#C00000', '#FF0000', '#FFA82E', '#F2650F', '#FFD966', '#FFFF00', '#92D050', '#00B050', '#00B0F0', '#0070C0', '#002060', '#7030A0',
  '#F4CCCC', '#FCE5CD', '#FFF2CC', '#D9EAD3', '#D0E0E3', '#CFE2F3', '#D9D2E9', '#EAD1DC', '#E2EFDA', '#DDEBF7', '#FFF0E0'];
async function triaColor(titol, actual) {
  return new Promise((ok) => {
    const html = `<div class="paleta">${PALETA.map((c) => `<button type="button" class="mostra" data-c="${c}" style="background:${c}" title="${c}"></button>`).join('')}</div>
      <div class="fila-btn"><button type="button" data-c="">${T_('Sense color')}</button><label class="color-lliure">${T_('Un altre…')} <input type="color" value="${actual || '#FFA82E'}"></label></div>`;
    let triat;
    dialeg({
      titol, html, accions: [{ text: T_('Cancel·la'), valor: null }],
      obert: (d) => {
        d.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { triat = b.dataset.c; d.close(); }));
        d.querySelector('input[type=color]').onchange = (e) => { triat = e.target.value.toUpperCase(); d.close(); };
      },
    }).then(() => ok(triat));
  });
}
async function colorText() { const c = await triaColor(T_('Color del text'), celActiva()?.s?.fc); if (c === undefined) return; modificaEstil((s) => { s.fc = c || undefined; return s; }); }
async function colorFons() { const c = await triaColor(T_('Color de fons'), celActiva()?.s?.bg); if (c === undefined) return; modificaEstil((s) => { s.bg = c || undefined; return s; }); }

async function vores() {
  const v = await dialeg({
    titol: T_('Vores'),
    html: `<div class="graella-opcions">
      <button type="button" data-valor="totes">${T_('Totes')}</button><button type="button" data-valor="fora">${T_('De fora')}</button>
      <button type="button" data-valor="sota">${T_('A sota')}</button><button type="button" data-valor="gruixuda">${T_('A sota gruixuda')}</button>
      <button type="button" data-valor="cap">${T_('Cap')}</button></div>`,
    accions: [{ text: T_('Cancel·la'), valor: null }],
  });
  if (v) aplicaVores(v);
}
function aplicaVores(tipus) {
  const q = rangUtil();
  if ((q.r2 - q.r1 + 1) * (q.c2 - q.c1 + 1) > 300000) { avis(T_('El rang és massa gran.')); return; }
  const f = full(); abansCels();
  for (let r = q.r1; r <= q.r2; r++) for (let c = q.c1; c <= q.c2; c++) {
    const k = r * MAXC + c, cel = f.cel.get(k) || { v: null }, s = { ...(cel.s || {}) };
    if (tipus === 'cap') { delete s.bt; delete s.bb; delete s.bl; delete s.br; }
    else if (tipus === 'totes') { s.bt = s.bb = s.bl = s.br = 'thin'; }
    else if (tipus === 'fora') { if (r === q.r1) s.bt = 'thin'; if (r === q.r2) s.bb = 'thin'; if (c === q.c1) s.bl = 'thin'; if (c === q.c2) s.br = 'thin'; }
    else if (tipus === 'sota') { if (r === q.r2) s.bb = 'thin'; }
    else if (tipus === 'gruixuda') { if (r === q.r2) s.bb = 'medium'; }
    const st = estil(s);
    const x = { ...cel, s: st }; if (!st) delete x.s;
    if (x.v === null && !x.f && !x.s && !x.z) f.cel.delete(k); else f.cel.set(k, x);
  }
  despres({ recalc: false });
}

function combina() {
  const f = full(), s = S.sel;
  const m = G.fusioDe(f, s.r, s.c);
  if (m && m.r1 === s.r1 && m.c1 === s.c1 && m.r2 === s.r2 && m.c2 === s.c2) {
    abansLleu(); f.fusions = f.fusions.filter((x) => x !== m); despres({ recalc: false }); return;
  }
  if (s.r1 === s.r2 && s.c1 === s.c2) return;
  if ((s.r2 - s.r1 + 1) * (s.c2 - s.c1 + 1) > 100000) { avis(T_('El rang és massa gran per combinar-lo.')); return; }
  abans();
  f.fusions = f.fusions.filter((x) => x.r2 < s.r1 || x.r1 > s.r2 || x.c2 < s.c1 || x.c1 > s.c2);
  f.fusions.push({ r1: s.r1, c1: s.c1, r2: s.r2, c2: s.c2 });
  // només queda el valor de dalt a l'esquerra
  for (const k of [...clausDins(f, s)]) {
    if (k === s.r1 * MAXC + s.c1) continue;
    const c = f.cel.get(k); if (c.s) f.cel.set(k, { v: null, s: c.s }); else f.cel.delete(k);
  }
  const k0 = s.r1 * MAXC + s.c1, c0 = f.cel.get(k0) || { v: null };
  f.cel.set(k0, { ...c0, s: estil({ ...(c0.s || {}), h: (c0.s && c0.s.h) || 'center' }) });
  S.sel.r = s.r1; S.sel.c = s.c1;
  despres();
}

// ======================================================================
// Files i columnes
// ======================================================================
function insereix(eix, at, n) {
  const fi = S.ll.actiu, f = full();
  if (eix === 'r' && f.ext.r + n >= MAXR) { avis(T_("No hi caben més files.")); return; }
  abans();
  desplacaFull(f, eix, at, n);
  ajustaFormules(fi, eix, at, n);
  despres({ totsFulls: true });
}
function elimina(eix, at, n) {
  const fi = S.ll.actiu, f = full();
  abans();
  desplacaFull(f, eix, at, -n);
  ajustaFormules(fi, eix, at, -n);
  despres({ totsFulls: true });
}
function desplacaFull(f, eix, at, n) {
  const nou = new Map();
  for (const [k, cel] of f.cel) {
    let r = Math.floor(k / MAXC), c = k % MAXC;
    const p = eix === 'r' ? r : c;
    if (n < 0 && p >= at && p < at - n) continue;
    const np = p >= at ? p + n : p;
    if (np < 0 || np >= (eix === 'r' ? MAXR : MAXC)) continue;
    if (eix === 'r') r = np; else c = np;
    nou.set(r * MAXC + c, cel);
  }
  f.cel = nou;
  const mou = (m) => { const out = new Map(); for (const [i, v] of m) { if (n < 0 && i >= at && i < at - n) continue; out.set(i >= at ? i + n : i, v); } return out; };
  if (eix === 'r') f.files = mou(f.files); else f.cols = mou(f.cols);
  if (f.imatges && f.imatges.length) {
    const k = eix === 'r' ? 'r' : 'c';
    const mou1 = (p) => (p >= at ? Math.max(at, p + n) : p);
    f.imatges = f.imatges.map((im) => ({ ...im, tl: { ...im.tl, [k]: mou1(im.tl[k]) }, br: im.br ? { ...im.br, [k]: mou1(im.br[k]) } : null }));
  }
  if (f.filtre) {
    const fl = { ...f.filtre }, a = eix === 'r' ? 'r1' : 'c1', b = eix === 'r' ? 'r2' : 'c2';
    const mou1 = (p, rol) => (n > 0 ? (p >= at ? p + n : p) : p < at ? p : p >= at - n ? p + n : rol === 'a' ? at : at - 1);
    fl[a] = mou1(fl[a], 'a'); fl[b] = mou1(fl[b], 'b');
    if (eix === 'c') { const cr = {}; for (const [c, v] of Object.entries(fl.crit || {})) { const nc = mou1(+c, 'a'); if (n > 0 || +c < at || +c >= at - n) cr[nc] = v; } fl.crit = cr; }
    f.filtre = fl[b] > fl[a] || eix === 'c' ? fl : null;
    if (f.filtre && f.filtre.c2 < f.filtre.c1) f.filtre = null;
  }
  // taules i formats condicionals: els rangs es mouen amb les files i columnes
  const mouRang = (q) => {
    const a = eix === 'r' ? 'r1' : 'c1', b = eix === 'r' ? 'r2' : 'c2', x = { ...q };
    if (n > 0) { if (x[a] >= at) x[a] += n; if (x[b] >= at) x[b] += n; }
    else { const fi = at - n; const m = (p, rol) => (p < at ? p : p >= fi ? p + n : rol === 'a' ? at : at - 1); x[a] = m(x[a], 'a'); x[b] = m(x[b], 'b'); }
    return x[a] <= x[b] ? x : null;
  };
  if (f.taules && f.taules.length) f.taules = f.taules.map((t) => { const q = mouRang(t); return q ? { ...t, ...q } : null; }).filter(Boolean);
  if (f.condicionals && f.condicionals.length) f.condicionals = f.condicionals.map((cf) => ({ ...cf, rangs: cf.rangs.map(mouRang).filter(Boolean) })).filter((cf) => cf.rangs.length);
  if (f.grafics && f.grafics.length) {
    const k = eix === 'r' ? 'r' : 'c', a = eix === 'r' ? 'r1' : 'c1', b = eix === 'r' ? 'r2' : 'c2';
    const mou1 = (p) => (p >= at ? Math.max(at, p + n) : p);
    f.grafics = f.grafics.map((g) => ({ ...g, tl: { ...g.tl, [k]: mou1(g.tl[k]) }, rang: { ...g.rang, [a]: mou1(g.rang[a]), [b]: Math.max(mou1(g.rang[a]), mou1(g.rang[b] + 1) - 1) } }));
  }
  f.fusions = f.fusions.map((m) => {
    const a = eix === 'r' ? 'r1' : 'c1', b = eix === 'r' ? 'r2' : 'c2', x = { ...m };
    if (n > 0) { if (x[a] >= at) x[a] += n; if (x[b] >= at) x[b] += n; }
    else { const fi = at - n; const map = (p, rol) => (p < at ? p : p >= fi ? p + n : rol === 'a' ? at : at - 1); x[a] = map(x[a], 'a'); x[b] = map(x[b], 'b'); }
    return x;
  }).filter((x) => x.r1 <= x.r2 && x.c1 <= x.c2 && (x.r1 !== x.r2 || x.c1 !== x.c2));
  if (f.filtre) D.aplicaFiltre(f);
  G.invalidaEixos(f);
}
function ajustaFormules(fiMod, eix, at, n) {
  const nomMod = S.ll.fulls[fiMod].nom.toLowerCase();
  S.ll.fulls.forEach((f, fi) => {
    for (const [k, cel] of f.cel) {
      if (!cel.f) continue;
      const nf = reescriu(cel.f, (x) => {
        const toca = x.full ? x.full.toLowerCase() === nomMod : fi === fiMod;
        if (!toca) return { r: x.r, c: x.c };
        if ((eix === 'r' && x.nomesC) || (eix === 'c' && x.nomesR)) return { r: x.r, c: x.c };
        let p = eix === 'r' ? x.r : x.c;
        if (n > 0) { if (p >= at) p += n; }
        else {
          const fi2 = at - n;
          if (p >= fi2) p += n;
          else if (p >= at) { if (!x.rol) return null; p = x.rol === 'a' ? at : at - 1; }
        }
        return eix === 'r' ? { r: p, c: x.c } : { r: x.r, c: p };
      });
      if (nf !== cel.f) f.cel.set(k, { ...cel, f: nf });
    }
  });
}
function insereixFiles() { const s = S.sel; insereix('r', s.r1, s.c1 === 0 && s.c2 === MAXC - 1 ? s.r2 - s.r1 + 1 : 1); }
function insereixCols() { const s = S.sel; insereix('c', s.c1, s.r1 === 0 && s.r2 === MAXR - 1 ? s.c2 - s.c1 + 1 : 1); }
function eliminaFiles() { const s = S.sel; elimina('r', s.r1, s.r2 - s.r1 + 1); G.selecciona(s.r1, s.c); }
function eliminaCols() { const s = S.sel; elimina('c', s.c1, s.c2 - s.c1 + 1); G.selecciona(s.r, s.c1); }

function posaAmple(c, w, viu) {
  const f = full(), s = S.sel;
  const cols = s.r1 === 0 && s.r2 === MAXR - 1 && c >= s.c1 && c <= s.c2 ? [...Array(s.c2 - s.c1 + 1).keys()].map((i) => s.c1 + i) : [c];
  for (const x of cols) { if (w === AMPLE) f.cols.delete(x); else f.cols.set(x, w); }
  G.invalidaEixos(f); G.dibuixa();
  if (!viu) despres({ recalc: false });
}
function posaAlt(r, h, viu) {
  const f = full(), s = S.sel;
  const files = s.c1 === 0 && s.c2 === MAXC - 1 && r >= s.r1 && r <= s.r2 ? [...Array(Math.min(5000, s.r2 - s.r1 + 1)).keys()].map((i) => s.r1 + i) : [r];
  for (const x of files) { if (h === ALT) f.files.delete(x); else f.files.set(x, h); }
  G.invalidaEixos(f); G.dibuixa();
  if (!viu) despres({ recalc: false });
}
const mesura = (() => { const c = document.createElement('canvas').getContext('2d'); return (t, st) => { c.font = `${st?.i ? 'italic ' : ''}${st?.b ? 'bold ' : ''}${((st?.fs || 11) * 4 / 3).toFixed(1)}px Calibri, Carlito, "Segoe UI", sans-serif`; return c.measureText(t).width; }; })();
function autoAmple(c) {
  const f = full(); let w = 0;
  for (const [k, cel] of f.cel) { if (k % MAXC !== c) continue; const t = G.textCel(f, Math.floor(k / MAXC), c); if (t) w = Math.max(w, mesura(t, cel.s)); }
  abansLleu(); posaAmple(c, w ? Math.min(600, Math.ceil(w + 12)) : AMPLE, true); despres({ recalc: false });
}
function autoAlt(r) { abansLleu(); full().files.delete(r); G.invalidaEixos(); despres({ recalc: false }); }

async function ampleColumna() {
  const s = S.sel, [EC] = G.eixos();
  const v = await demana(T_('Amplada de la columna'), String(EC.mida(s.c)), T_('Píxels'));
  if (v === null) return; const n = parseInt(v, 10); if (Number.isNaN(n)) return;
  abansLleu(); Object.assign(S.sel, { r1: 0, r2: MAXR - 1 }); posaAmple(s.c, Math.max(0, Math.min(2000, n)), true); despres({ recalc: false });
}
async function altFila() {
  const s = S.sel, [, EF] = G.eixos();
  const v = await demana(T_("Alçada de la fila"), String(EF.mida(s.r)), T_('Píxels'));
  if (v === null) return; const n = parseInt(v, 10); if (Number.isNaN(n)) return;
  abansLleu(); Object.assign(S.sel, { c1: 0, c2: MAXC - 1 }); posaAlt(s.r, Math.max(0, Math.min(800, n)), true); despres({ recalc: false });
}
function amaga(eix, mostra) {
  const f = full(), s = S.sel; abansLleu();
  if (eix === 'c') { for (let c = s.c1; c <= Math.min(s.c2, s.c1 + 2000); c++) { if (mostra) { if (f.cols.get(c) === 0) f.cols.delete(c); } else f.cols.set(c, 0); } }
  else { for (let r = s.r1; r <= Math.min(s.r2, s.r1 + 20000); r++) { if (mostra) { if (f.files.get(r) === 0) f.files.delete(r); } else f.files.set(r, 0); } }
  despres({ recalc: false });
}

// ======================================================================
// Ordenar, omplir, suma automàtica
// ======================================================================
/** La zona de dades contigua al voltant d'una cel·la. */
function regioActual(r, c) {
  const f = full();
  const ple = (rr, cc) => { const x = f.cel.get(rr * MAXC + cc); return !!x && (x.f || (x.v !== null && x.v !== '')); };
  let q = { r1: r, c1: c, r2: r, c2: c }, canvi = true;
  while (canvi) {
    canvi = false;
    const prova = (rr, cc) => rr >= 0 && cc >= 0 && ple(rr, cc);
    for (let cc = q.c1 - 1; cc <= q.c2 + 1; cc++) { if (prova(q.r1 - 1, cc)) { q.r1--; canvi = true; break; } }
    for (let cc = q.c1 - 1; cc <= q.c2 + 1; cc++) { if (prova(q.r2 + 1, cc)) { q.r2++; canvi = true; break; } }
    for (let rr = q.r1 - 1; rr <= q.r2 + 1; rr++) { if (prova(rr, q.c1 - 1)) { q.c1--; canvi = true; break; } }
    for (let rr = q.r1 - 1; rr <= q.r2 + 1; rr++) { if (prova(rr, q.c2 + 1)) { q.c2++; canvi = true; break; } }
    if (q.r2 - q.r1 > 1000000) break;
  }
  return q;
}
function comparaOrdre(a, b) {
  const buit = (v) => v === null || v === undefined || v === '';
  if (buit(a) && buit(b)) return 0; if (buit(a)) return 1; if (buit(b)) return -1;
  const ta = typeof a === 'number' ? 0 : typeof a === 'string' ? 1 : 2, tb = typeof b === 'number' ? 0 : typeof b === 'string' ? 1 : 2;
  if (ta !== tb) return ta - tb;
  if (ta === 1) return a.localeCompare(b, window.I18N?.llengua || 'ca', { numeric: true, sensitivity: 'base' });
  return a < b ? -1 : a > b ? 1 : 0;
}
function ordenaRang(q, col, desc) {
  const f = full();
  const v = (r, c) => G.valorCel(f, r * MAXC + c, f.cel.get(r * MAXC + c) || { v: null });
  abansCels();
  const files = [];
  for (let r = q.r1; r <= q.r2; r++) { const fila = []; for (let c = q.c1; c <= q.c2; c++) fila.push(f.cel.get(r * MAXC + c)); files.push({ r, fila, clau: v(r, col) }); }
  files.sort((a, b) => { const k = comparaOrdre(a.clau, b.clau); if (k === 0) return a.r - b.r; const buitA = a.clau === null || a.clau === undefined || a.clau === '', buitB = b.clau === null || b.clau === undefined || b.clau === ''; if (buitA || buitB) return k; return desc ? -k : k; });
  files.forEach((x, i) => {
    const r = q.r1 + i;
    x.fila.forEach((cel, j) => {
      const k = r * MAXC + q.c1 + j;
      if (!cel) f.cel.delete(k);
      else f.cel.set(k, cel.f ? { ...cel, f: desplaca(cel.f, r - x.r, 0) } : cel);
    });
  });
  despres();
  avis(desc ? T_('Ordenat de Z a A') : T_('Ordenat de A a Z'));
}
function ordena(desc) {
  const f = full(), s = S.sel;
  let q = s.r1 === s.r2 && s.c1 === s.c2 ? regioActual(s.r, s.c) : rangUtil();
  if (q.r1 === q.r2) { avis(T_('No hi ha res per ordenar.')); return; }
  const col = s.c >= q.c1 && s.c <= q.c2 ? s.c : q.c1;
  // capçalera: la primera fila és text i la de sota té algun nombre, o és en negreta
  const v = (r, c) => G.valorCel(f, r * MAXC + c, f.cel.get(r * MAXC + c) || { v: null });
  const c0 = f.cel.get(q.r1 * MAXC + col);
  const capcalera = (s.r1 === s.r2 && s.c1 === s.c2) && ((c0 && c0.s && c0.s.b) || (typeof v(q.r1, col) === 'string' && typeof v(q.r1 + 1, col) !== 'string'));
  if (capcalera) q = { ...q, r1: q.r1 + 1 };
  if (f.fusions.some((m) => !(m.r2 < q.r1 || m.r1 > q.r2 || m.c2 < q.c1 || m.c1 > q.c2))) { avis(T_('No es pot ordenar un rang amb cel·les combinades.'), 4000); return; }
  abansCels();
  const files = [];
  for (let r = q.r1; r <= q.r2; r++) { const fila = []; for (let c = q.c1; c <= q.c2; c++) fila.push(f.cel.get(r * MAXC + c)); files.push({ r, fila, clau: v(r, col) }); }
  files.sort((a, b) => { const k = comparaOrdre(a.clau, b.clau); if (k === 0) return a.r - b.r; const buitA = a.clau === null || a.clau === undefined || a.clau === '', buitB = b.clau === null || b.clau === undefined || b.clau === ''; if (buitA || buitB) return k; return desc ? -k : k; });
  files.forEach((x, i) => {
    const r = q.r1 + i;
    x.fila.forEach((cel, j) => {
      const k = r * MAXC + q.c1 + j;
      if (!cel) f.cel.delete(k);
      else f.cel.set(k, cel.f ? { ...cel, f: desplaca(cel.f, r - x.r, 0) } : cel);
    });
  });
  despres();
  avis(desc ? T_('Ordenat de Z a A') : T_('Ordenat de A a Z'));
}

/** Omplir (nansa, Ctrl+D, Ctrl+R): sèries de nombres i dates, text amb número, fórmules. */
function omple(desti) {
  const f = full(), s = { r1: S.sel.r1, c1: S.sel.c1, r2: S.sel.r2, c2: Math.min(S.sel.c2, f.ext.c + 1) };
  if (S.sel.r2 === MAXR - 1) s.r2 = Math.max(s.r1, f.ext.r);
  const vertical = desti.c1 === s.c1 && desti.c2 === s.c2;
  abansCels();
  const lin = vertical ? s.c2 - s.c1 + 1 : s.r2 - s.r1 + 1;
  const llarg = vertical ? s.r2 - s.r1 + 1 : s.c2 - s.c1 + 1;
  const enrere = vertical ? desti.r1 < s.r1 : desti.c1 < s.c1;
  const nDest = vertical ? desti.r2 - desti.r1 + 1 : desti.c2 - desti.c1 + 1;
  for (let i = 0; i < lin; i++) {
    const font = [];
    for (let j = 0; j < llarg; j++) { const r = vertical ? s.r1 + j : s.r1 + i, c = vertical ? s.c1 + i : s.c1 + j; font.push({ r, c, cel: f.cel.get(r * MAXC + c) }); }
    const nums = font.map((x) => (x.cel && !x.cel.f && typeof x.cel.v === 'number' ? x.cel.v : null));
    const totsNum = nums.every((x) => x !== null);
    let pas = null;
    if (totsNum && font.length >= 2) pas = (nums[nums.length - 1] - nums[0]) / (nums.length - 1);
    else if (totsNum && font.length === 1 && font[0].cel?.z && window.XLSX?.SSF.is_date(font[0].cel.z)) pas = 1;
    const textNum = font.length === 1 && font[0].cel && typeof font[0].cel.v === 'string' && /^(.*?)(\d+)$/.exec(font[0].cel.v);
    for (let k = 0; k < nDest; k++) {
      const idx = enrere ? (llarg - 1 - (k % llarg) + llarg) % llarg : k % llarg;
      const src = font[enrere ? llarg - 1 - (k % llarg) : k % llarg];
      void idx;
      const pos = enrere ? -(k + 1) : llarg + k;   // posició relativa al primer de la font
      const r = vertical ? (enrere ? s.r1 - 1 - k : s.r2 + 1 + k) : s.r1 + i;
      const c = vertical ? s.c1 + i : enrere ? s.c1 - 1 - k : s.c2 + 1 + k;
      const kk = r * MAXC + c;
      if (!src.cel) { f.cel.delete(kk); continue; }
      let nova = { ...src.cel };
      if (src.cel.f) nova.f = desplaca(src.cel.f, r - src.r, c - src.c);
      else if (pas !== null) nova.v = nums[0] + pas * pos;
      else if (textNum) { const n = +textNum[2] + (enrere ? -(k + 1) : k + 1); nova.v = textNum[1] + (n < 0 ? 0 : String(n).padStart(textNum[2].length, '0')); }
      f.cel.set(kk, nova);
    }
  }
  const nou = { r1: Math.min(s.r1, desti.r1), c1: Math.min(s.c1, desti.c1), r2: Math.max(s.r2, desti.r2), c2: Math.max(s.c2, desti.c2) };
  despres();
  G.selecciona(S.sel.r, S.sel.c, false, nou.r2 === S.sel.r ? nou.r1 : nou.r2, nou.c2 === S.sel.c ? nou.c1 : nou.c2);
  Object.assign(S.sel, nou); G.dibuixa();
}
function ompleAvall() {
  const s = S.sel;
  if (s.r1 === s.r2) { if (s.r1 === 0) return; Object.assign(S.sel, { r1: s.r1 - 1 }); omple({ r1: s.r2 + 1, r2: s.r2 + 1, c1: s.c1, c2: s.c2 }); return; }
  const font = { ...s }; Object.assign(S.sel, { r2: s.r1 }); omple({ r1: font.r1 + 1, r2: font.r2, c1: font.c1, c2: font.c2 }); Object.assign(S.sel, font);
}
function ompleDreta() {
  const s = S.sel;
  if (s.c1 === s.c2) { if (s.c1 === 0) return; Object.assign(S.sel, { c1: s.c1 - 1 }); omple({ r1: s.r1, r2: s.r2, c1: s.c2 + 1, c2: s.c2 + 1 }); return; }
  const font = { ...s }; Object.assign(S.sel, { c2: s.c1 }); omple({ r1: font.r1, r2: font.r2, c1: font.c1 + 1, c2: font.c2 }); Object.assign(S.sel, font);
}
/** Doble clic a la nansa: omple avall fins on arriben les dades de la columna del costat. */
function ompleAvallAuto() {
  const f = full(), s = S.sel;
  const ple = (r, c) => { const x = f.cel.get(r * MAXC + c); return !!x && (x.f || (x.v !== null && x.v !== '')); };
  const vei = s.c1 > 0 && ple(s.r2 + 1, s.c1 - 1) ? s.c1 - 1 : ple(s.r2 + 1, s.c2 + 1) ? s.c2 + 1 : -1;
  if (vei < 0) return;
  let r = s.r2 + 1; while (ple(r + 1, vei)) r++;
  omple({ r1: s.r2 + 1, r2: r, c1: s.c1, c2: s.c2 });
}

function sumaAuto() {
  const f = full(), s = S.sel;
  const num = (r, c) => { const k = r * MAXC + c, x = f.cel.get(k); return x && typeof G.valorCel(f, k, x) === 'number'; };
  // rang seleccionat amb nombres: suma a sota de cada columna
  if (s.r1 !== s.r2 && s.c2 - s.c1 < 200 && s.r2 < MAXR - 1) {
    abansCels();
    for (let c = s.c1; c <= s.c2; c++) posaCel(f, s.r2 + 1, c, `=SUM(${adreca(s.r1, c)}:${adreca(s.r2, c)})`);
    despres(); return;
  }
  let r = s.r - 1;
  while (r >= 0 && num(r, s.c)) r--;
  if (r < s.r - 1) { escriuCel(s.r, s.c, `=SUM(${adreca(r + 1, s.c)}:${adreca(s.r - 1, s.c)})`); return; }
  let c = s.c - 1;
  while (c >= 0 && num(s.r, c)) c--;
  if (c < s.c - 1) { escriuCel(s.r, s.c, `=SUM(${adreca(s.r, c + 1)}:${adreca(s.r, s.c - 1)})`); return; }
  G.comencaEdicio('entra', '=SUM()');
  const ed = G.elEditor(); ed.setSelectionRange(5, 5);
}

// ======================================================================
// Copiar, retallar, enganxar
// ======================================================================
function textSeleccio(q) {
  const f = full(), out = [];
  for (let r = q.r1; r <= q.r2; r++) {
    const fila = [];
    for (let c = q.c1; c <= q.c2; c++) { let t = G.textCel(f, r, c); if (/[\t\n"]/.test(t)) t = '"' + t.replace(/"/g, '""') + '"'; fila.push(t); }
    out.push(fila.join('\t'));
  }
  return out.join('\r\n');
}
function preparaCopia(tall) {
  const f = full(), q = rangUtil();
  if ((q.r2 - q.r1 + 1) * (q.c2 - q.c1 + 1) > 2000000) { avis(T_('La selecció és massa gran.')); return null; }
  const cels = [];
  for (let r = q.r1; r <= q.r2; r++) { const fila = []; for (let c = q.c1; c <= q.c2; c++) fila.push(f.cel.get(r * MAXC + c) || null); cels.push(fila); }
  const tsv = textSeleccio(q);
  S.clip = { full: S.ll.actiu, rang: q, cels, tsv, tall, marca: true };
  G.dibuixa();
  return tsv;
}
function htmlTaula(q) {
  const f = full(); let h = '<table>';
  for (let r = q.r1; r <= q.r2; r++) {
    h += '<tr>';
    for (let c = q.c1; c <= q.c2; c++) {
      const cel = f.cel.get(r * MAXC + c), s = (cel && cel.s) || {};
      const st = [s.b ? 'font-weight:bold' : '', s.i ? 'font-style:italic' : '', s.fc ? 'color:' + s.fc : '', s.bg ? 'background:' + s.bg : '', s.h ? 'text-align:' + s.h : '',
        s.fn ? `font-family:'${s.fn}'` : '', s.fs ? `font-size:${s.fs}pt` : ''].filter(Boolean).join(';');
      h += `<td${st ? ` style="${st}"` : ''}>${esc(G.textCel(f, r, c))}</td>`;
    }
    h += '</tr>';
  }
  return h + '</table>';
}
function llegeixTSV(t) {
  const files = []; let fila = [], camp = '', cometes = false;
  t = t.replace(/\r\n?/g, '\n');
  if (t.endsWith('\n')) t = t.slice(0, -1);
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (cometes) { if (ch === '"') { if (t[i + 1] === '"') { camp += '"'; i++; } else cometes = false; } else camp += ch; continue; }
    if (ch === '"' && camp === '') { cometes = true; continue; }
    if (ch === '\t') { fila.push(camp); camp = ''; continue; }
    if (ch === '\n') { fila.push(camp); files.push(fila); fila = []; camp = ''; continue; }
    camp += ch;
  }
  fila.push(camp); files.push(fila);
  return files;
}
function enganxa(text) {
  const f = full(), s = S.sel;
  if (S.clip && (text === undefined || text === null || text.replace(/\r/g, '') === S.clip.tsv.replace(/\r/g, ''))) return enganxaIntern();
  if (!text) return;
  const files = llegeixTSV(text);
  if (s.r + files.length > MAXR) return;
  abansCels();
  files.forEach((fila, i) => fila.forEach((t, j) => posaCel(f, s.r + i, s.c + j, t)));
  S.sel = { r: s.r, c: s.c, r1: s.r, c1: s.c, r2: s.r + files.length - 1, c2: s.c + Math.max(...files.map((x) => x.length)) - 1 };
  despres();
}
function enganxaIntern() {
  const cl = S.clip, f = full(), s = S.sel;
  const nf = cl.cels.length, nc = cl.cels[0].length;
  // si la selecció és un múltiple de la còpia, la repeteix (com Excel)
  const repR = (s.r2 - s.r1 + 1) % nf === 0 && s.r2 - s.r1 + 1 > nf ? (s.r2 - s.r1 + 1) / nf : 1;
  const repC = (s.c2 - s.c1 + 1) % nc === 0 && s.c2 - s.c1 + 1 > nc ? (s.c2 - s.c1 + 1) / nc : 1;
  const r0 = repR > 1 || repC > 1 ? s.r1 : s.r, c0 = repR > 1 || repC > 1 ? s.c1 : s.c;
  if (cl.tall && cl.full !== S.ll.actiu) abans(); else abansCels();
  const origen = S.ll.fulls[cl.full];
  if (cl.tall) for (let i = 0; i < nf; i++) for (let j = 0; j < nc; j++) origen.cel.delete((cl.rang.r1 + i) * MAXC + cl.rang.c1 + j);
  for (let a = 0; a < repR; a++) for (let b = 0; b < repC; b++) {
    cl.cels.forEach((fila, i) => fila.forEach((cel, j) => {
      const r = r0 + a * nf + i, c = c0 + b * nc + j;
      if (r >= MAXR || c >= MAXC) return;
      const k = r * MAXC + c;
      if (!cel) { f.cel.delete(k); return; }
      f.cel.set(k, cel.f && !cl.tall ? { ...cel, f: desplaca(cel.f, r - (cl.rang.r1 + i), c - (cl.rang.c1 + j)) } : cel);
    }));
  }
  S.sel = { r: r0, c: c0, r1: r0, c1: c0, r2: r0 + nf * repR - 1, c2: c0 + nc * repC - 1 };
  if (cl.tall) S.clip = null;
  despres({ totsFulls: true });
}
async function copiaBoto(tall) {
  const tsv = preparaCopia(tall); if (tsv === null) return;
  try { await navigator.clipboard.writeText(tsv); } catch { /* el porta-retalls intern ja ho té */ }
  avis(tall ? T_('Retallat') : T_('Copiat'));
}
async function enganxaBoto() {
  let t = null;
  try { t = await navigator.clipboard.readText(); } catch { /* sense permís */ }
  if (t === null && !S.clip) { avis(T_('Fes servir Ctrl+V per enganxar.')); return; }
  enganxa(t);
}

// ======================================================================
// Fulls (pestanyes)
// ======================================================================
function pintaPestanyes() {
  const cont = $('pestanyes');
  cont.innerHTML = '';
  S.ll.fulls.forEach((f, i) => {
    if (f.amagat) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'pestanya' + (i === S.ll.actiu ? ' activa' : '');
    b.textContent = f.nom; b.title = f.nom;
    b.onclick = () => activaFull(i);
    b.ondblclick = () => renomenaFull(i);
    b.oncontextmenu = (e) => { e.preventDefault(); menuFull(i, e.clientX, e.clientY); };
    let t; b.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') t = setTimeout(() => menuFull(i, e.clientX, e.clientY), 520); });
    b.addEventListener('pointerup', () => clearTimeout(t)); b.addEventListener('pointerleave', () => clearTimeout(t));
    cont.appendChild(b);
  });
  const amagats = S.ll.fulls.filter((f) => f.amagat).length;
  $('b-fulls-amagats').hidden = !amagats;
  cont.querySelector('.activa')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
const posicions = new Map();
function activaFull(i) {
  if (S.ed) G.acabaEdicio(true);
  if (i === S.ll.actiu) return;
  posicions.set(S.ll.actiu, { sel: { ...S.sel }, x: G.elDesplaca().scrollLeft, y: G.elDesplaca().scrollTop });
  S.ll.actiu = i;
  S.diff = S.diffs && S.diffs.has(i) ? { fi: i, claus: S.diffs.get(i) } : null;
  S.grafSel = null;
  const p = posicions.get(i);
  S.sel = p ? { ...p.sel } : { r: 0, c: 0, r1: 0, c1: 0, r2: 0, c2: 0 };
  const sc = G.elDesplaca(); sc.scrollLeft = p ? p.x : 0; sc.scrollTop = p ? p.y : 0;
  pintaPestanyes(); G.dibuixa(); actualitzaBarra(); estatSeleccio();
}
function nomLliure(base) { let n = 1; const noms = new Set(S.ll.fulls.map((f) => f.nom.toLowerCase())); while (noms.has((base + n).toLowerCase())) n++; return base + n; }
function afegeixFull() {
  abansLleu();
  S.ll.fulls.splice(S.ll.actiu + 1, 0, fullNou(nomLliure(T_('Full'))));
  despres({ recalc: false });
  activaFull(S.ll.actiu + 1);
}
async function renomenaFull(i) {
  const f = S.ll.fulls[i];
  const nou = (await demana(T_('Canvia el nom del full'), f.nom))?.trim();
  if (!nou || nou === f.nom) return;
  if (/[\\/?*[\]:]/.test(nou) || nou.length > 31) { avis(T_('El nom no pot tenir \\ / ? * [ ] : ni més de 31 lletres.'), 4000); return; }
  if (S.ll.fulls.some((x, j) => j !== i && x.nom.toLowerCase() === nou.toLowerCase())) { avis(T_('Ja hi ha un full amb aquest nom.')); return; }
  abans();
  const vell = f.nom;
  // actualitza les fórmules que hi apunten
  const re = new RegExp(`(^|[^\\w'])('?)${vell.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/'/g, "''")}\\2!`, 'gi');
  const cita = /^[A-Za-z_][\w.]*$/.test(nou) ? nou : `'${nou.replace(/'/g, "''")}'`;
  for (const g of S.ll.fulls) for (const [k, cel] of g.cel) if (cel.f && cel.f.toLowerCase().includes(vell.toLowerCase())) g.cel.set(k, { ...cel, f: cel.f.replace(re, (m, a) => a + cita + '!') });
  S.ll.fulls[i] = { ...f, nom: nou };
  despres({ totsFulls: true });
  pintaPestanyes();
}
async function eliminaFull(i) {
  if (S.ll.fulls.filter((f) => !f.amagat).length <= 1) { avis(T_("Un llibre ha de tenir com a mínim un full.")); return; }
  const f = S.ll.fulls[i];
  if (f.cel.size && !(await confirma(T_('Vols eliminar el full «{n}»?', { n: f.nom }), T_('Es pot desfer amb Ctrl+Z.'), T_('Elimina'), true))) return;
  abansLleu();
  S.ll.fulls.splice(i, 1);
  S.ll.actiu = Math.max(0, Math.min(S.ll.actiu >= i ? S.ll.actiu - 1 : S.ll.actiu, S.ll.fulls.length - 1));
  if (S.ll.fulls[S.ll.actiu].amagat) S.ll.actiu = S.ll.fulls.findIndex((x) => !x.amagat);
  posicions.clear();
  despres({ totsFulls: true });
  pintaPestanyes();
}
function duplicaFull(i) {
  abansLleu();
  const f = S.ll.fulls[i];
  let base = f.nom.replace(/ \(\d+\)$/, ''), n = 2;
  while (S.ll.fulls.some((x) => x.nom.toLowerCase() === `${base} (${n})`.toLowerCase())) n++;
  S.ll.fulls.splice(i + 1, 0, { ...clona(f), nom: `${base} (${n})`.slice(0, 31), calc: new Map() });
  despres({ totsFulls: true });
  activaFull(i + 1);
}
function mouFull(i, d) {
  const j = i + d; if (j < 0 || j >= S.ll.fulls.length) return;
  abansLleu();
  const [f] = S.ll.fulls.splice(i, 1); S.ll.fulls.splice(j, 0, f);
  if (S.ll.actiu === i) S.ll.actiu = j; else if (S.ll.actiu === j) S.ll.actiu = i;
  posicions.clear();
  despres({ recalc: false }); pintaPestanyes();
}
function amagaFull(i) {
  if (S.ll.fulls.filter((f) => !f.amagat).length <= 1) return;
  abansLleu(); S.ll.fulls[i] = { ...S.ll.fulls[i], amagat: true };
  if (S.ll.actiu === i) S.ll.actiu = S.ll.fulls.findIndex((f) => !f.amagat);
  despres({ recalc: false }); pintaPestanyes(); G.dibuixa();
}
function menuFull(i, x, y) {
  obreMenuFlotant(x, y, [
    [T_('Canvia el nom'), () => renomenaFull(i)],
    [T_('Duplica'), () => duplicaFull(i)],
    [T_('Mou a l\'esquerra'), () => mouFull(i, -1), i === 0],
    [T_('Mou a la dreta'), () => mouFull(i, 1), i === S.ll.fulls.length - 1],
    [T_('Amaga'), () => amagaFull(i)],
    null,
    [T_('Elimina el full'), () => eliminaFull(i), false, true],
  ]);
}

// ======================================================================
// Menús flotants i menú contextual
// ======================================================================
function obreMenuFlotant(x, y, items) {
  const m = $('menu-flotant');
  m.innerHTML = '';
  for (const it of items) {
    if (!it) { m.appendChild(Object.assign(document.createElement('hr'), {})); continue; }
    const [text, fn, desactivat, perill, drecera] = it;
    const b = document.createElement('button');
    b.type = 'button'; b.disabled = !!desactivat; if (perill) b.className = 'perill';
    b.innerHTML = `<span>${esc(text)}</span>${drecera ? `<kbd>${esc(drecera)}</kbd>` : ''}`;
    b.onclick = () => { tancaMenus(); fn(); };
    m.appendChild(b);
  }
  m.hidden = false;
  const w = m.offsetWidth, h = m.offsetHeight;
  m.style.left = Math.max(6, Math.min(x, innerWidth - w - 6)) + 'px';
  m.style.top = Math.max(6, Math.min(y, innerHeight - h - 6)) + 'px';
}
function tancaMenus() { $('menu-flotant').hidden = true; $('menu').hidden = true; }
function menuContext(x, y, zona) {
  const s = S.sel;
  const colsSenceres = s.r1 === 0 && s.r2 === MAXR - 1, filesSenceres = s.c1 === 0 && s.c2 === MAXC - 1;
  const items = [
    [T_('Retalla'), () => copiaBoto(true), false, false, 'Ctrl+X'],
    [T_('Copia'), () => copiaBoto(false), false, false, 'Ctrl+C'],
    [T_('Enganxa'), () => enganxaBoto(), false, false, 'Ctrl+V'],
    null,
  ];
  if (zona === 'col' || colsSenceres) items.push([T_('Insereix columnes'), insereixCols], [T_('Elimina columnes'), eliminaCols, false, true], [T_('Amplada de la columna…'), ampleColumna], [T_('Amaga les columnes'), () => amaga('c')], [T_('Mostra les columnes'), () => amaga('c', true)]);
  else if (zona === 'fila' || filesSenceres) items.push([T_('Insereix files'), insereixFiles], [T_('Elimina files'), eliminaFiles, false, true], [T_("Alçada de la fila…"), altFila], [T_('Amaga les files'), () => amaga('r')], [T_('Mostra les files'), () => amaga('r', true)]);
  else items.push([T_('Insereix una fila'), insereixFiles], [T_('Insereix una columna'), insereixCols], [T_('Elimina la fila'), eliminaFiles, false, true], [T_('Elimina la columna'), eliminaCols, false, true]);
  items.push(null,
    [T_('Esborra el contingut'), esborraContingut, false, false, 'Supr'],
    [T_('Esborra-ho tot (i el format)'), esborraTot],
    null,
    [T_('Ordena de A a Z'), () => ordena(false)], [T_('Ordena de Z a A'), () => ordena(true)],
    [T_('Omple avall'), ompleAvall, false, false, 'Ctrl+D'], [T_('Omple a la dreta'), ompleDreta, false, false, 'Ctrl+R'],
    [T_('Combina / separa cel·les'), combina]);
  obreMenuFlotant(x, y, items);
}

// ======================================================================
// Barra de fórmules, quadre de nom, barra d'estat
// ======================================================================
function actualitzaBarra() {
  if (!S.ll) return;
  const s = S.sel, f = full();
  const multi = s.r1 !== s.r2 || s.c1 !== s.c2;
  const nomRang = s.r1 === 0 && s.r2 === MAXR - 1 && s.c1 === 0 && s.c2 === MAXC - 1 ? T_('Tot') : s.r1 === 0 && s.r2 === MAXR - 1 ? nomCol(s.c1) + ':' + nomCol(s.c2) : s.c1 === 0 && s.c2 === MAXC - 1 ? (s.r1 + 1) + ':' + (s.r2 + 1) : multi ? adreca(s.r1, s.c1) + ':' + adreca(s.r2, s.c2) : adreca(s.r, s.c);
  if (document.activeElement !== $('nomcel')) $('nomcel').value = multi && !G.fusioDe(f, s.r, s.c) ? nomRang : adreca(s.r, s.c);
  if (!S.ed) $('fx').value = G.textEditable(f.cel.get(s.r * MAXC + s.c));
  actualitzaEines();
}
function actualitzaEines() {
  const c = celActiva(), s = (c && c.s) || {};
  for (const [id, on] of [['b-negreta', s.b], ['b-cursiva', s.i], ['b-subratllat', s.u], ['b-ratllat', s.st], ['b-esq', s.h === 'left'], ['b-centre', s.h === 'center'], ['b-dreta', s.h === 'right'], ['b-ajusta', s.wr]]) {
    $(id)?.classList.toggle('on', !!on);
  }
  omplenaSelect($('tria-font'), FONTS, s.fn || 'Calibri');
  omplenaSelect($('tria-mida'), MIDES, s.fs || 11);
  $('b-desfes').disabled = !S.hist.length; $('b-refes').disabled = !S.refer.length;
  const sel = $('format-num');
  const z = (c && c.z) || 'General';
  if (sel) { const o = [...sel.options].find((x) => x.value === z); sel.value = o ? z : '__altre'; sel.querySelector('[value=__altre]').hidden = !!o; }
}
let tEstat = 0;
function estatSeleccio() {
  clearTimeout(tEstat);
  tEstat = setTimeout(() => {
    const el = $('estat-sel');
    if (!S.ll) return;
    const s = S.sel, f = full();
    if (s.r1 === s.r2 && s.c1 === s.c2) { el.textContent = ''; return; }
    let suma = 0, n = 0, k = 0;
    for (const kk of clausDins(f, s)) { const cel = f.cel.get(kk), v = G.valorCel(f, kk, cel); if (v === null || v === '' || v === undefined) continue; k++; if (typeof v === 'number') { suma += v; n++; } }
    const fm = (x) => new Intl.NumberFormat(window.I18N?.llengua || 'ca', { maximumFractionDigits: 4 }).format(x);
    el.textContent = n ? `${T_('Suma')}: ${fm(suma)}   ${T_('Mitjana')}: ${fm(suma / n)}   ${T_('Recompte')}: ${k}` : k ? `${T_('Recompte')}: ${k}` : '';
  }, 60);
}
function vesA(txt) {
  txt = txt.trim();
  let fi = S.ll.actiu, ref = txt;
  const m = /^(?:'([^']+)'|([^!]+))!(.+)$/.exec(txt);
  if (m) { fi = S.ll.fulls.findIndex((f) => f.nom.toLowerCase() === (m[1] || m[2]).toLowerCase()); ref = m[3]; if (fi < 0) { avis(T_('No trobo aquest full.')); return; } }
  const [a, b] = ref.toUpperCase().split(':');
  const pa = llegeixAdreca(a), pb = b ? llegeixAdreca(b) : pa;
  if (!pa || !pb) { avis(T_('Escriu una cel·la, com ara B12 o A1:C5.')); return; }
  activaFull(fi);
  G.selecciona(pa.r, pa.c, false, pb.r, pb.c);
  G.mostra(pa.r, pa.c); G.focus();
}

// ---------- autocompletar funcions ----------
function suggereix(text, el) {
  const llista = $('suggeriments');
  const m = /(?:^=|[=(,;+\-*/^&<>\s])([A-Za-z][\w.]*)$/.exec(text.slice(0, el.selectionStart ?? text.length));
  if (!text.startsWith('=') || !m || m[1].length < 1) { llista.hidden = true; return; }
  const pre = m[1].toUpperCase();
  const op = NOMS_FUNCIONS.filter((n) => n.startsWith(pre)).slice(0, 8);
  if (!op.length || (op.length === 1 && op[0] === pre)) { llista.hidden = true; return; }
  llista.innerHTML = op.map((n, i) => `<button type="button" class="${i === 0 ? 'act' : ''}" data-n="${n}">${n}</button>`).join('');
  llista.hidden = false;
  const r = el.getBoundingClientRect();
  llista.style.left = Math.min(r.left, innerWidth - 220) + 'px';
  llista.style.top = r.bottom + 2 + 'px';
  llista._el = el; llista._pre = m[1];
  llista.querySelectorAll('button').forEach((b) => b.onpointerdown = (e) => { e.preventDefault(); completa(b.dataset.n); });
}
function completa(nom) {
  const llista = $('suggeriments'), el = llista._el; if (!el) return;
  const pos = el.selectionStart, t = el.value;
  const ini = pos - llista._pre.length;
  const nou = t.slice(0, ini) + nom + '(' + t.slice(pos);
  el.value = nou; el.setSelectionRange(ini + nom.length + 1, ini + nom.length + 1);
  llista.hidden = true;
  if (el.id === 'fx') G.posaTextEditor(nou, ini + nom.length + 1); else { $('fx').value = nou; el.dispatchEvent(new Event('input')); }
}
function teclaSuggeriments(e) {
  const llista = $('suggeriments');
  if (llista.hidden) return false;
  const bs = [...llista.querySelectorAll('button')];
  let i = bs.findIndex((b) => b.classList.contains('act'));
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { bs[i]?.classList.remove('act'); i = (i + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length; bs[i].classList.add('act'); e.preventDefault(); return true; }
  if (e.key === 'Tab' || (e.key === 'Enter' && i >= 0 && llista._forçat)) { e.preventDefault(); completa(bs[Math.max(0, i)].dataset.n); return true; }
  if (e.key === 'Escape') { llista.hidden = true; e.preventDefault(); return true; }
  return false;
}

// ======================================================================
// Cercar i substituir
// ======================================================================
function obreCerca(subst = false) {
  $('cerca').hidden = false;
  $('cerca-subst').hidden = !subst; $('b-cerca-mes').classList.toggle('on', subst);
  const i = $('cerca-text'); i.focus(); i.select();
}
function tancaCerca() { $('cerca').hidden = true; G.focus(); }
function coincideix(f, k, cel, q) {
  const t = (G.textCel(f, Math.floor(k / MAXC), k % MAXC) || '').toLowerCase();
  return t.includes(q) || (cel.f && ('=' + cel.f).toLowerCase().includes(q));
}
function cerca(dir = 1) {
  const q = $('cerca-text').value.toLowerCase();
  if (!q) return;
  const tots = [];
  S.ll.fulls.forEach((f, fi) => { if (f.amagat) return; for (const [k, cel] of f.cel) if (coincideix(f, k, cel, q)) tots.push({ fi, k }); });
  if (!tots.length) { $('cerca-res').textContent = T_('Cap resultat'); return; }
  tots.sort((a, b) => a.fi - b.fi || a.k - b.k);
  const act = S.ll.actiu * 1e12 + S.sel.r * MAXC + S.sel.c;
  let i = dir > 0 ? tots.findIndex((x) => x.fi * 1e12 + x.k > act) : tots.findLastIndex((x) => x.fi * 1e12 + x.k < act);
  if (i < 0) i = dir > 0 ? 0 : tots.length - 1;
  const x = tots[i];
  activaFull(x.fi);
  G.selecciona(Math.floor(x.k / MAXC), x.k % MAXC);
  G.mostra(Math.floor(x.k / MAXC), x.k % MAXC);
  $('cerca-res').textContent = `${i + 1} / ${tots.length}`;
}
function substitueix(tots) {
  const q = $('cerca-text').value, per = $('cerca-per').value;
  if (!q) return;
  const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  const f = full();
  abansCels();
  let n = 0;
  const fes = (k) => {
    const cel = f.cel.get(k); if (!cel) return;
    if (cel.f) { if (re.test(cel.f)) { re.lastIndex = 0; f.cel.set(k, { ...cel, f: canonica(cel.f.replace(re, per)) }); n++; } re.lastIndex = 0; return; }
    if (typeof cel.v === 'string' && re.test(cel.v)) { re.lastIndex = 0; f.cel.set(k, { ...cel, v: cel.v.replace(re, per) }); n++; }
    re.lastIndex = 0;
  };
  if (tots) for (const k of [...f.cel.keys()]) fes(k);
  else fes(S.sel.r * MAXC + S.sel.c);
  if (!n) { tancaRegistre(); if (!tots) cerca(1); else $('cerca-res').textContent = T_('Cap resultat'); return; }
  despres();
  $('cerca-res').textContent = T_('{n} canvis', { n });
  if (!tots) cerca(1);
}

// ======================================================================
// Panells fixos, zoom, imprimir
// ======================================================================
async function fixaPanells() {
  const f = full(), s = S.sel;
  const v = await dialeg({
    titol: T_('Fixa files i columnes'),
    html: `<p class="suau petit">${T_('Les files i columnes fixades no es mouen quan et desplaces.')}</p><div class="llista-opcions">
      <button type="button" data-valor="fila">${T_('Fixa la primera fila')}</button>
      <button type="button" data-valor="col">${T_('Fixa la primera columna')}</button>
      <button type="button" data-valor="cel">${T_('Fixa per sobre i a l\'esquerra de {a}', { a: adreca(s.r, s.c) })}</button>
      <button type="button" data-valor="cap" ${f.fixa.r || f.fixa.c ? '' : 'disabled'}>${T_('No fixis res')}</button></div>`,
    accions: [{ text: T_('Cancel·la'), valor: null }],
  });
  const triat = v;
  if (!triat) return;
  abansLleu();
  const fx = triat === 'fila' ? { r: 1, c: 0 } : triat === 'col' ? { r: 0, c: 1 } : triat === 'cel' ? { r: s.r, c: s.c } : { r: 0, c: 0 };
  S.ll.fulls[S.ll.actiu] = { ...f, fixa: fx };
  G.elDesplaca().scrollTop = 0; G.elDesplaca().scrollLeft = 0;
  despres({ recalc: false });
}
/** Lupa: menú amb les mides habituals i «que hi càpiga». */
function obreLupa(el) {
  const r = el.getBoundingClientRect();
  const act = Math.round(S.z * 100);
  const items = [50, 75, 90, 100, 125, 150, 200, 300].map((p) => [`${p === act ? '✓ ' : ''}${p} %`, () => posaZoom(p / 100)]);
  items.push(null, [T_("Ajusta a l'amplada de les dades"), () => ajustaZoom(false)], [T_('Ajusta a la selecció'), () => ajustaZoom(true)]);
  obreMenuFlotant(r.left, r.top - 10 - 32 * items.length, items);
  const m = $('menu-flotant');
  m.style.top = Math.max(6, r.top - m.offsetHeight - 6) + 'px';
  m.querySelectorAll('button').forEach((b) => b.classList.toggle('zoom-actual', b.textContent.startsWith('✓')));
}
function ajustaZoom(seleccio) {
  if (!S.ll) return;
  const f = full(), [EC, EF] = G.eixos(f), caixa = $('graella');
  const q = seleccio && (S.sel.r1 !== S.sel.r2 || S.sel.c1 !== S.sel.c2) ? rangUtil() : { r1: 0, c1: 0, r2: f.ext.r, c2: f.ext.c };
  const w = EC.pos(q.c2 + 1) - EC.pos(q.c1), h = EF.pos(q.r2 + 1) - EF.pos(q.r1);
  const zw = (caixa.clientWidth - 60) / Math.max(1, w);
  const zh = seleccio ? (caixa.clientHeight - 40) / Math.max(1, h) : zw;
  posaZoom(Math.min(zw, zh));
  const sc = G.elDesplaca(); sc.scrollLeft = EC.pos(q.c1) * S.z; sc.scrollTop = seleccio ? EF.pos(q.r1) * S.z : sc.scrollTop;
  G.dibuixa();
}
function posaZoom(z) {
  S.z = Math.max(0.4, Math.min(3, Math.round(z * 100) / 100));
  $('zoom-txt').textContent = Math.round(S.z * 100) + '%';
  desaPref('zoom', S.z);
  G.dibuixa();
}
function imprimeix() {
  const f = full();
  const q = S.sel.r1 !== S.sel.r2 || S.sel.c1 !== S.sel.c2 ? rangUtil() : { r1: 0, c1: 0, r2: f.ext.r, c2: f.ext.c };
  const fr = document.createElement('iframe');
  fr.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px';
  document.body.appendChild(fr);
  const [EC] = G.eixos();
  let cols = ''; for (let c = q.c1; c <= q.c2; c++) cols += `<col style="width:${EC.mida(c)}px">`;
  const taula = htmlTaula(q).replace('<table>', `<table><colgroup>${cols}</colgroup>`);
  fr.contentDocument.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(S.doc.nom)}</title><style>
    ${[...document.styleSheets].flatMap((x) => { try { return [...x.cssRules]; } catch { return []; } }).filter((r) => r instanceof CSSFontFaceRule).map((r) => r.cssText.replace(/url\("?([^")]+)"?\)/g, (m, u) => `url("${new URL(u, location.href).href}")`)).join(' ')}
    body{font:11pt Calibri,Carlito,'Segoe UI',sans-serif;margin:0} table{border-collapse:collapse;table-layout:fixed}
    td{border:1px solid #ccc;padding:2px 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} @page{margin:12mm}</style></head><body>${taula}</body></html>`);
  fr.contentDocument.close();
  const imprimeixAra = () => { fr.contentWindow.focus(); fr.contentWindow.print(); setTimeout(() => fr.remove(), 2000); };
  // espera les fonts (codis de barres) perquè surtin a la impressió
  Promise.race([fr.contentDocument.fonts.ready, new Promise((r) => setTimeout(r, 3000))]).then(() => setTimeout(imprimeixAra, 150));
}

// ======================================================================
// Teclat
// ======================================================================
function teclatGraella(e) {
  const ctrl = e.ctrlKey || e.metaKey, sh = e.shiftKey, k = e.key;
  const fet = () => { e.preventDefault(); e.stopPropagation(); };
  if (ctrl && !e.altKey) {
    const kl = k.toLowerCase();
    if (kl === 'z' && !sh) { fet(); desfes(); return; }
    if ((kl === 'y') || (kl === 'z' && sh)) { fet(); refes(); return; }
    if (kl === 'b' || kl === 'n' && sh) { fet(); commuta('b'); return; }
    if (kl === 'i') { fet(); commuta('i'); return; }
    if (kl === 'u') { fet(); commuta('u'); return; }
    if (kl === '5') { fet(); commuta('st'); return; }
    if (kl === 'a') { fet(); G.selTot(); return; }
    if (kl === 'd') { fet(); ompleAvall(); return; }
    if (kl === 'r') { fet(); ompleDreta(); return; }
    if (kl === 'f') { fet(); obreCerca(false); return; }
    if (kl === 'h') { fet(); obreCerca(true); return; }
    if (kl === 'g') { fet(); $('nomcel').focus(); $('nomcel').select(); return; }
    if (kl === ';' || kl === ',') { fet(); const d = new Date(); escriuCel(S.sel.r, S.sel.c, `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`.replace(/^(\d+)\/(\d+)/, (m, a, b) => (window.I18N.llengua === 'en' ? `${b}/${a}` : m))); return; }
    if (k === '+' || k === '=') { fet(); const s = S.sel; if (s.c1 === 0 && s.c2 === MAXC - 1) insereixFiles(); else if (s.r1 === 0 && s.r2 === MAXR - 1) insereixCols(); else insereixFiles(); return; }
    if (k === '-') { fet(); const s = S.sel; if (s.r1 === 0 && s.r2 === MAXR - 1) eliminaCols(); else eliminaFiles(); return; }
    if (k === ' ') { fet(); Object.assign(S.sel, { r1: 0, r2: MAXR - 1 }); G.dibuixa(); actualitzaBarra(); return; }
    if (k === 'PageDown') { fet(); const i = S.ll.fulls.findIndex((f, j) => j > S.ll.actiu && !f.amagat); if (i >= 0) activaFull(i); return; }
    if (k === 'PageUp') { fet(); const i = S.ll.fulls.findLastIndex((f, j) => j < S.ll.actiu && !f.amagat); if (i >= 0) activaFull(i); return; }
    if (k === 'Home') { fet(); G.selecciona(sh ? 0 : 0, 0, sh); G.mostra(0, 0); return; }
    if (k === 'End') { fet(); const f = full(); G.selecciona(f.ext.r, f.ext.c, sh); G.mostra(f.ext.r, f.ext.c); return; }
  }
  if (sh && k === ' ' && !ctrl) { fet(); Object.assign(S.sel, { c1: 0, c2: MAXC - 1 }); G.dibuixa(); actualitzaBarra(); return; }
  if (e.altKey && (k === '=' || k === '0')) { fet(); sumaAuto(); return; }
  switch (k) {
    case 'ArrowUp': fet(); G.mou(-1, 0, sh, ctrl); return;
    case 'ArrowDown': fet(); G.mou(1, 0, sh, ctrl); return;
    case 'ArrowLeft': fet(); G.mou(0, -1, sh, ctrl); return;
    case 'ArrowRight': fet(); G.mou(0, 1, sh, ctrl); return;
    case 'Enter': fet(); enter(sh); return;
    case 'Tab': fet(); tab(sh); return;
    case 'PageDown': fet(); G.pagina(1, sh); return;
    case 'PageUp': fet(); G.pagina(-1, sh); return;
    case 'Home': fet(); G.selecciona(S.sel.r, 0, sh); G.mostra(S.sel.r, 0); return;
    case 'F2': fet(); G.comencaEdicio('edita'); return;
    case 'Delete': fet(); if (S.grafSel) { eliminaGrafic(S.grafSel); return; } esborraContingut(); return;
    case 'Backspace': fet(); G.comencaEdicio('entra', ''); return;
    case 'Escape': if (S.clip?.marca) { S.clip.marca = false; G.dibuixa(); } $('suggeriments').hidden = true; return;
  }
  if (k.length === 1 && (!ctrl || e.altKey) && !e.metaKey) {
    G.comencaEdicio('entra', '');   // el caràcter el rep l'editor
  }
}
// Tab, Tab, Tab i Enter: torna a la columna on es va començar (com Excel)
let tabIni = null;
function tab(sh) {
  const s = S.sel;
  if (s.r1 === s.r2 && s.c1 === s.c2 && !sh) { if (!tabIni || tabIni.r !== s.r) tabIni = { r: s.r, c: s.c }; } else tabIni = null;
  G.mouDinsRang(0, sh ? -1 : 1);
}
function enter(sh) {
  const s = S.sel;
  if (!sh && tabIni && tabIni.r === s.r && s.r1 === s.r2 && s.c1 === s.c2) { const c = tabIni.c; tabIni = null; G.selecciona(s.r + 1, c); G.mostra(s.r + 1, c); return; }
  tabIni = null;
  G.mouDinsRang(sh ? -1 : 1, 0);
}
function teclatEditor(e) {
  if (teclaSuggeriments(e)) return;
  const k = e.key, sh = e.shiftKey;
  const ed = S.ed; if (!ed) return;
  if (k === 'Enter' && !e.altKey) { e.preventDefault(); $('suggeriments').hidden = true; G.acabaEdicio(true); enter(sh); return; }
  if (k === 'Enter' && e.altKey) { e.preventDefault(); const el = e.target, p = el.selectionStart; el.setRangeText('\n', p, el.selectionEnd, 'end'); el.dispatchEvent(new Event('input')); return; }
  if (k === 'Tab') { e.preventDefault(); $('suggeriments').hidden = true; G.acabaEdicio(true); tab(sh); return; }
  if (k === 'Escape') { e.preventDefault(); $('suggeriments').hidden = true; G.acabaEdicio(false); actualitzaBarra(); return; }
  if (k === 'F2') { e.preventDefault(); ed.mode = ed.mode === 'entra' ? 'edita' : 'entra'; return; }
  if (ed.mode === 'entra' && ed.des === 'cel' && /^Arrow/.test(k) && !G.textEditor().startsWith('=')) {
    e.preventDefault(); G.acabaEdicio(true);
    G.mou(k === 'ArrowUp' ? -1 : k === 'ArrowDown' ? 1 : 0, k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0);
    return;
  }
  if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 's') { e.preventDefault(); desaDocument(false); }
}

// ======================================================================
// Inici, recents
// ======================================================================
function quanFa(t) {
  const d = (Date.now() - t) / 1000;
  if (d < 60) return T_('ara mateix');
  if (d < 3600) return T_('fa {n} min', { n: Math.floor(d / 60) });
  if (d < 86400) return T_('fa {n} h', { n: Math.floor(d / 3600) });
  return new Date(t).toLocaleDateString(window.I18N.llengua);
}
const mida = (b) => (b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
async function pintaRecents() {
  const l = await recents();
  const cont = $('recents');
  $('recents-cap').hidden = !l.length;
  cont.innerHTML = l.map((r) => {
    const ext = (r.nom.split('.').pop() || '').toLowerCase();
    return `<li><button type="button" class="recent" data-id="${esc(r.id)}"><span class="ext ext-${esc(ext)}">${esc(ext.toUpperCase().slice(0, 4))}</span>
      <span class="nom">${esc(r.nom)}</span><small>${quanFa(r.t)}${r.mida ? ' · ' + mida(r.mida) : ''}${r.cami ? ' · ' + esc(r.cami) : ''}</small></button>
      <button type="button" class="ic-boto treu" data-treu="${esc(r.id)}" aria-label="${esc(T_('Treu de la llista'))}" title="${esc(T_('Treu de la llista'))}"><svg class="ic"><use href="#i-x"/></svg></button></li>`;
  }).join('');
  cont.querySelectorAll('[data-id]').forEach((b) => (b.onclick = async () => {
    const r = l.find((x) => x.id === b.dataset.id);
    const d = await dadesRecent(r);
    if (!d) { avis(T_("No trobo el fitxer. Potser s'ha mogut o esborrat."), 4000); return; }
    obreDades(d, { nom: r.nom, cami: r.cami });
  }));
  cont.querySelectorAll('[data-treu]').forEach((b) => (b.onclick = async () => { await treuRecent(b.dataset.treu); pintaRecents(); }));
}

// ======================================================================
// Menú principal, idioma, quant a, actualitzacions
// ======================================================================
async function obreFitxer() {
  const p = $('fitxer');
  if (S.ed) G.acabaEdicio(true);
  p.querySelectorAll('.nomes-doc').forEach((x) => (x.hidden = !S.ll));
  p.querySelectorAll('[data-m=comparteix]').forEach((x) => (x.hidden = !S.ll || !potCompartir()));
  $('fitxer-titol').textContent = S.ll ? S.doc.nom : 'Xoriguer Excel';
  // recents
  const l = await recents(), ul = $('fitxer-recents');
  ul.innerHTML = l.slice(0, 8).map((r) => `<li><button type="button" class="recent" data-id="${esc(r.id)}"><span class="ext ext-${esc((r.nom.split('.').pop() || '').toLowerCase())}">${esc((r.nom.split('.').pop() || '').toUpperCase().slice(0, 4))}</span>
    <span class="nom">${esc(r.nom)}</span><small>${quanFa(r.t)}${r.cami ? ' · ' + esc(r.cami) : ''}</small></button></li>`).join('');
  ul.querySelectorAll('[data-id]').forEach((b) => (b.onclick = async () => {
    const r = l.find((x) => x.id === b.dataset.id); const d = await dadesRecent(r);
    if (!d) { avis(T_("No trobo el fitxer. Potser s'ha mogut o esborrat."), 4000); return; }
    tancaFitxer(); obreDades(d, { nom: r.nom, cami: r.cami });
  }));
  p.hidden = false;
}
function tancaFitxer() { $('fitxer').hidden = true; if (S.ll) G.focus(); }
function obreMenu() { obreFitxer(); }
function obreMenuVell() {
  const m = $('menu');
  m.hidden = !m.hidden;
  if (m.hidden) return;
  m.querySelector('[data-m=comparteix]').hidden = !potCompartir();
  m.querySelector('[data-m=imprimeix]').hidden = NATIU;
  m.querySelector('[data-m=tanca]').hidden = !S.ll;
  m.querySelectorAll('.nomes-doc').forEach((x) => (x.hidden = !S.ll));
}
async function accioMenu(a) {
  tancaMenus();
  $('fitxer').hidden = true;
  amagaAjuda();
  switch (a) {
    case 'nou': return nouLlibre();
    case 'obre': return obre();
    case 'desa': return desaDocument(false);
    case 'desacom': return desaDocument(true);
    case 'comparteix': {
      if (S.ed) G.acabaEdicio(true);
      const t = ESCRIPTIBLES.includes(S.doc.tipus) && S.doc.tipus !== 'html' ? S.doc.tipus : 'xlsx';
      if (S.ll.viu) S.calc.recalcula();
      const d = await escriu(S.ll, t, carregaExcelJS, { sepDecimalComa: DEC_COMA(), extres });
      return comparteix(d, S.doc.nom.replace(/\.[^.]+$/, '') + '.' + t).catch((e) => avis(String(e.message || e)));
    }
    case 'imprimeix': return dialegImpressio(apiImpressio());
    case 'etiquetes': return dialegEtiquetes({ ...apiImpressio(), regio: () => { const s = S.sel; return s.r1 !== s.r2 || s.c1 !== s.c2 ? rangUtil() : regioActual(s.r, s.c); }, esc });
    case 'neteja': return D.neteja();
    case 'compara': return D.compara();
    case 'foto': return fotoTaula();
    case 'escaneja': return escanejaAlFull();
    case 'fitxa': return FX.obre();
    case 'grafic': return nouGrafic();
    case 'codi': return insereixCodi();
    case 'imatge': return insereixImatge();
    case 'tanca-panell': return tancaFitxer();
    case 'fixa': return fixaPanells();
    case 'cerca': return obreCerca(true);
    case 'idioma': return triaIdioma();
    case 'dreceres': return dreceres();
    case 'versio': return buscaActualitzacio(true);
    case 'quant': return quantA();
    case 'tanca': return tancaDocument();
  }
}
async function triaIdioma() {
  const act = llegeix('idioma', '');
  const r = await dialeg({
    titol: T_('Idioma'), ambCamps: true,
    html: `<label class="camp"><select name="l">
      <option value="" ${!act ? 'selected' : ''}>${T_('Automàtic (el del sistema)')}</option>
      <option value="ca" ${act === 'ca' ? 'selected' : ''}>Català</option><option value="es" ${act === 'es' ? 'selected' : ''}>Español</option>
      <option value="fr" ${act === 'fr' ? 'selected' : ''}>Français</option><option value="en" ${act === 'en' ? 'selected' : ''}>English</option></select></label>`,
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_("D'acord"), valor: 'ok', primari: true }],
  });
  if (r.valor !== 'ok') return;
  desaPref('idioma', r.camps.l);
  location.reload();
}
function nomPlataforma() { return ESC ? (PLATAFORMA === 'windows' ? 'Windows' : PLATAFORMA === 'mac' ? 'Mac' : 'Linux') : NATIU ? 'Android' : 'Web'; }
async function quantA() {
  await dialeg({
    titol: 'Xoriguer Excel',
    html: `<p>${T_('Crea, obre i edita fulls de càlcul: Excel (.xlsx, .xls, .xlsm, .xlsb), OpenDocument (.ods), CSV i més. Gratuït, sense anuncis i sense pujar res a Internet.')}</p>
      <p class="suau petit">${T_('Fórmules: més de 150 funcions (SUMA, SI, CERCAV, COMPTA.SI...). En escriure-les pots fer servir noms en català, castellà, francès o anglès.')}</p>
      <p class="suau petit">${T_('Els gràfics, les imatges i les taules dinàmiques dels fitxers no es mostren i es perden si es desa per sobre.')}</p>
      <p class="suau petit" data-no-t>Xoriguer Excel ${VERSIO} · ${esc(nomPlataforma())}<br>SheetJS (Apache 2.0) · ExcelJS (MIT) · ZXing-C++ / zxing-wasm (Apache 2.0, MIT) · Tesseract.js (Apache 2.0) · pdf-lib (MIT) · Libre Barcode (OFL)</p>`,
    accions: [{ text: T_('Tanca'), valor: 'ok', primari: true }],
  });
}
async function dreceres() {
  const d = [
    ['Ctrl+N', 'Llibre nou'], ['Ctrl+O', 'Obre'], ['Ctrl+S', 'Desa'], ['Ctrl+Maj+S', 'Desa com a…'], ['Ctrl+Z / Ctrl+Y', 'Desfés / Refés'],
    ['Ctrl+C / X / V', 'Copia / Retalla / Enganxa'], ['Ctrl+B / I / U', 'Negreta / Cursiva / Subratllat'], ['F2', 'Edita la cel·la'], ['Supr', 'Esborra el contingut'],
    ['Ctrl+fletxa', 'Salta a la vora de les dades'], ['Maj+fletxa', 'Amplia la selecció'], ['Ctrl+D / Ctrl+R', 'Omple avall / a la dreta'], ['Alt+=', 'Suma automàtica'],
    ['Ctrl+F / Ctrl+H', 'Cerca / Substitueix'], ['Ctrl+G', 'Ves a una cel·la'], ['Ctrl+;', "Data d'avui"], ['Ctrl++ / Ctrl+-', 'Insereix / elimina files'],
    ['Alt+Enter', 'Salt de línia dins la cel·la'], ['Ctrl+AvPàg / RePàg', 'Full següent / anterior'], ['Ctrl+roda', 'Zoom'],
  ];
  await dialeg({ titol: T_('Dreceres de teclat'), ample: true, html: `<table class="dreceres">${d.map(([k, t]) => `<tr><td><kbd>${esc(k)}</kbd></td><td>${esc(T_(t))}</td></tr>`).join('')}</table>`, accions: [{ text: T_('Tanca'), valor: 'ok', primari: true }] });
}

function versioMesNova(a, b) {
  const pa = String(a).split(/[.\s-]/).map((x) => parseInt(x, 10) || 0), pb = String(b).split(/[.\s-]/).map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  return false;
}
let mirantVersio = false;
/** Es mira cada cop que s'obre l'app (i en tornar-hi al cap d'una hora). «Més tard» només val fins a la propera obertura. */
async function buscaActualitzacio(manual) {
  if (NATIU && window.XActualitza?.natiu) { await window.XActualitza.comprova(manual, manual ? (t) => t && avis(t, 4000) : undefined); return; }
  if (!ESC && !NATIU) {
    if (manual) { avis(T_("La web s'actualitza sola: quan l'obres amb connexió ja tens la darrera versió."), 5000); navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {}); }
    return;
  }
  if (mirantVersio) return;
  mirantVersio = true;
  if (manual) avis(T_('Comprovant…'));
  try {
    const txt = ESC ? await ESC.busca(URL_VERSIONS + '?t=' + Date.now()) : await (await fetch(URL_VERSIONS + '?t=' + Date.now(), { cache: 'no-store' })).text();
    const j = JSON.parse(txt);
    const enllac = NATIU ? j.apk : PLATAFORMA === 'linux' ? (j.linux || j.url) : PLATAFORMA === 'mac' ? (j.mac || WEB) : j.url;
    if (!j.versio || !versioMesNova(j.versio, VERSIO) || !/^https:\/\//.test(enllac || '')) { if (manual) avis(T_('Ja tens la darrera versió ({v}).', { v: VERSIO }), 4000); return; }
    const v = await dialeg({
      titol: T_('Hi ha una actualització'),
      html: `<p>${T_('Hi ha la versió {v} de Xoriguer Excel (tu tens la {a}).', { v: esc(j.versio), a: VERSIO })}</p><p class="suau petit">${T_('Baixa-la i instal·la-la per sobre: no es perd res.')}</p>`,
      accions: [{ text: T_('Més tard'), valor: 'tard' }, { text: T_('Baixa la versió nova'), valor: 'ok', primari: true }],
    });
    if (v === 'ok') { if (ESC) ESC.obreExtern(enllac); else window.open(enllac, '_blank'); }
  } catch { if (manual) avis(T_("No s'ha pogut comprovar. Tens connexió a Internet?"), 4000); }
  finally { mirantVersio = false; darreraVersio = Date.now(); }
}
let darreraVersio = 0;

// ======================================================================
// Integració amb el sistema (obrir amb..., tancar, botó enrere)
// ======================================================================
function integraSistema() {
  if (ESC) {
    ESC.onObre((fitxers) => { const f = fitxers[0]; if (f) obreDades(new Uint8Array(f.dades), { nom: f.nom, cami: f.cami }); });
    ESC.onVolTancar?.(async () => { if (await potDescartar()) ESC.tanca(); });
    ESC.llest();
  }
  if (NATIU) {
    const App = window.Capacitor.Plugins.App, FS = window.Capacitor.Plugins.Filesystem;
    const obreUrl = async (url) => {
      if (!url || !/^(content|file):/.test(url)) return;
      try {
        carregant(true);
        const r = await FS.readFile({ path: url });
        const u8 = deB64(r.data);
        let nom = decodeURIComponent(url.split('/').pop().split('?')[0]) || 'Llibre';
        if (!/\.[a-z0-9]{2,5}$/i.test(nom)) nom = T_('Llibre') + '.' + tipusDe(u8, '');
        carregant(false);
        await obreDades(u8, { nom });
      } catch (e) { carregant(false); avis(T_("No s'ha pogut obrir el fitxer."), 4000); console.warn(e); }
    };
    App.addListener('appUrlOpen', (d) => obreUrl(d.url));
    App.getLaunchUrl().then((d) => obreUrl(d?.url)).catch(() => {});
    App.addListener('backButton', async () => {
      const d = document.querySelector('dialog[open]'); if (d) { d.close(); return; }
      if (!$('menu').hidden || !$('menu-flotant').hidden) { tancaMenus(); return; }
      if (!$('cerca').hidden) { tancaCerca(); return; }
      if (!$('fitxer').hidden) { tancaFitxer(); return; }
      if (escanejant()) { tancaEscaneig(); return; }
      if (FX.obert()) { FX.tanca(); return; }
      if (S.ed) { G.acabaEdicio(false); actualitzaBarra(); return; }
      if (S.ll) { await tancaDocument(); return; }
      App.exitApp();
    });
  }
  if ('launchQueue' in window) {
    window.launchQueue.setConsumer(async (p) => {
      const h = p.files?.[0]; if (!h) return;
      const f = await h.getFile();
      await obreDades(new Uint8Array(await f.arrayBuffer()), { nom: f.name, handle: h });
    });
  }
  // arrossegar fitxers a la finestra
  window.addEventListener('dragover', (e) => { if (e.dataTransfer?.types?.includes('Files')) { e.preventDefault(); document.body.classList.add('deixant'); } });
  window.addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('deixant'); });
  window.addEventListener('drop', async (e) => {
    document.body.classList.remove('deixant');
    const f = e.dataTransfer?.files?.[0]; if (!f) return;
    e.preventDefault();
    await obreDades(new Uint8Array(await f.arrayBuffer()), { nom: f.name, cami: ESC?.camiDe?.(f) });
  });
  window.addEventListener('beforeunload', (e) => { if (!ESC && !NATIU && S.doc?.modificat) { e.preventDefault(); e.returnValue = ''; } });
  // tornar a l'app al cap d'una hora: torna a mirar si hi ha versió nova
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && ESC && Date.now() - darreraVersio > 3600e3) buscaActualitzacio(false); });
}

// ======================================================================
// Lligar la interfície
// ======================================================================
function lliga() {
  G.inicia({
    escriu: escriuCel,
    seleccio: () => { actualitzaBarra(); estatSeleccio(); notaSeleccio(); },
    edicio: (on, txt) => { document.body.classList.toggle('editant', !!on); if (on) { $('fx').value = txt; suggereix(txt, document.activeElement === $('fx') ? $('fx') : G.elEditor()); } else { $('suggeriments').hidden = true; actualitzaBarra(); } },
    menuContext, omple, ompleAvallAuto,
    abansCanvi: abansLleu, despresCanvi: () => despres({ recalc: false }),
    menuFiltre: (c) => D.menuFiltre(c),
    editaGrafic: (id) => editaGrafic(id),
    mouGrafic: (id, pos, mida, conv) => {
      const f = full();
      const mou = (g) => {
        if (g.id !== id) return g;
        const n = { ...g };
        if (pos) n.tl = conv(Math.max(0, pos.x), Math.max(0, pos.y));
        if (mida) { n.mida = { w: Math.round(mida.w), h: Math.round(mida.h) }; n.br = null; }
        if (pos && n.br) { const dc = n.br.c - g.tl.c, dr = n.br.r - g.tl.r; n.br = { c: n.tl.c + dc, r: n.tl.r + dr }; }
        return n;
      };
      f.grafics = (f.grafics || []).map(mou);
      f.imatges = (f.imatges || []).map(mou);
      G.dibuixa();
    },
    posaAmple, posaAlt, autoAmple, autoAlt,
    zoom: (k) => posaZoom(S.z * k), posaZoom,
  });
  const sc = G.elDesplaca(), ed = G.elEditor();
  sc.addEventListener('keydown', (e) => { if (S.ll && !S.ed) teclatGraella(e); });
  ed.addEventListener('keydown', (e) => { if (!S.ll) return; if (S.ed) teclatEditor(e); else teclatGraella(e); });
  // porta-retalls del sistema (Ctrl+C/X/V)
  document.addEventListener('copy', (e) => { if (!S.ll || !G.teFocus()) return; const t = preparaCopia(false); if (t === null) return; e.clipboardData.setData('text/plain', t); e.clipboardData.setData('text/html', htmlTaula(rangUtil())); e.preventDefault(); });
  document.addEventListener('cut', (e) => { if (!S.ll || !G.teFocus()) return; const t = preparaCopia(true); if (t === null) return; e.clipboardData.setData('text/plain', t); e.preventDefault(); });
  document.addEventListener('paste', (e) => { if (!S.ll || !G.teFocus()) return; e.preventDefault(); enganxa(e.clipboardData.getData('text/plain')); });
  // dreceres globals
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]')) return;
    const ctrl = e.ctrlKey || e.metaKey, kl = e.key.toLowerCase();
    if (ctrl && kl === 's') { e.preventDefault(); if (S.ll) desaDocument(e.shiftKey); return; }
    if (ctrl && kl === 'o') { e.preventDefault(); obre(); return; }
    if (ctrl && kl === 'p') { e.preventDefault(); if (S.ll) accioMenu('imprimeix'); return; }
    if (e.key === 'Escape' && !$('fitxer').hidden) { tancaFitxer(); return; }
    if (ctrl && kl === 'n' && !e.shiftKey) { e.preventDefault(); nouLlibre(); return; }
    if (e.key === 'Escape') { tancaMenus(); if (!$('cerca').hidden && document.activeElement?.closest('#cerca')) tancaCerca(); }
    if (S.ll && !S.ed && document.activeElement === document.body && /^(Arrow|Page|Home|End|Enter|Tab|F2|Delete)/.test(e.key)) { G.focus(); teclatGraella(e); }
  });
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('#menu, #b-menu')) $('menu').hidden = true;
    if (!e.target.closest('#menu-flotant')) $('menu-flotant').hidden = true;
    if (!e.target.closest('#suggeriments')) $('suggeriments').hidden = true;
  });

  // cinta: pestanyes, plegar, accions del menú, ajudes
  const cinta = $('cinta');
  const posaPestanya = (p) => {
    if (p === 'fitxer') { obreFitxer(); return; }
    cinta.classList.remove('plegada'); desaPref('plegada', false);
    cinta.querySelectorAll('.cinta-pestanyes [data-pest]').forEach((b) => b.classList.toggle('activa', b.dataset.pest === p));
    cinta.querySelectorAll('.cinta-panell').forEach((x) => (x.hidden = x.dataset.pest !== p));
    desaPref('pestanya', p);
  };
  cinta.querySelectorAll('.cinta-pestanyes [data-pest]').forEach((b) => (b.onclick = () => posaPestanya(b.dataset.pest)));
  posaPestanya(llegeix('pestanya', 'inici') === 'fitxer' ? 'inici' : llegeix('pestanya', 'inici'));
  if (llegeix('plegada', false)) cinta.classList.add('plegada');
  $('b-plega').onclick = () => { const p = !cinta.classList.contains('plegada'); cinta.classList.toggle('plegada', p); desaPref('plegada', p); G.dibuixa(); };
  document.querySelectorAll('#cinta [data-m], #fitxer [data-m], #b-imprimeix-cap').forEach((b) => (b.onclick = () => accioMenu(b.dataset.m)));
  $('fitxer').querySelector('[data-fm=tanca-panell]').onclick = tancaFitxer;
  cinta.querySelectorAll('[data-acc]').forEach((b) => (b.onclick = () => {
    if (S.ed) G.acabaEdicio(true);
    const a = b.dataset.acc;
    if (a === 'az') ordena(false); else if (a === 'za') ordena(true); else if (a === 'filtre') D.commutaFiltre();
    else if (a === 'lupa') { obreLupa(b); return; }
    else if (a === 'zoom+') posaZoom(S.z + 0.1); else if (a === 'zoom-') posaZoom(S.z - 0.1); else if (a === 'zoom1') posaZoom(1);
    G.focus();
  }));
  preparaAjudes();
  // inici
  $('b-nou').onclick = nouLlibre;
  $('b-obre').onclick = obre;
  // capçalera del document
  $('b-inici').onclick = tancaDocument;
  $('b-desa').onclick = () => desaDocument(false);
  $('b-desfes').onclick = desfes; $('b-refes').onclick = refes;
  $('b-menu').onclick = obreMenu; $('b-menu-inici').onclick = obreMenu;
  $('menu').querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => accioMenu(b.dataset.m)));
  $('titol-doc').onclick = async () => {
    const ext = S.doc.nom.includes('.') ? '.' + S.doc.nom.split('.').pop() : '';
    const n = await demana(T_('Nom del document'), S.doc.nom.replace(/\.[^.]+$/, ''));
    if (!n || !n.trim()) return;
    S.doc.nom = n.trim().replace(/[\\/:*?"<>|]/g, '_') + ext; S.doc.cami = undefined; S.doc.handle = undefined;
    pintaTitol(); modificat(true);
  };
  // barra d'eines
  const accions = {
    'b-negreta': () => commuta('b'), 'b-cursiva': () => commuta('i'), 'b-subratllat': () => commuta('u'), 'b-ratllat': () => commuta('st'),
    'b-esq': () => alinea('left'), 'b-centre': () => alinea('center'), 'b-dreta': () => alinea('right'), 'b-ajusta': () => commuta('wr'),
    'b-color': colorText, 'b-fons': colorFons, 'b-vores': vores, 'b-combina': combina, 'b-suma': sumaAuto,
    'b-mes-dec': () => decimals(1), 'b-menys-dec': () => decimals(-1),
    'b-az': () => ordena(false), 'b-za': () => ordena(true),
    'b-ins-fila': insereixFiles, 'b-ins-col': insereixCols, 'b-del-fila': eliminaFiles, 'b-del-col': eliminaCols,
    'b-cerca': () => obreCerca(false), 'b-fixa': fixaPanells,
    'b-filtre': () => D.commutaFiltre(), 'b-imatge': insereixImatge, 'b-grafic': nouGrafic, 'b-codi': insereixCodi, 'b-escaneja': escanejaAlFull, 'b-fitxa': () => FX.obre(),
    'b-copia': () => copiaBoto(false), 'b-retalla': () => copiaBoto(true), 'b-enganxa': enganxaBoto,
    'b-zoom-mes': () => posaZoom(S.z + 0.1), 'b-zoom-menys': () => posaZoom(S.z - 0.1), 'b-lupa': () => obreLupa($('b-lupa')),
  };
  for (const [id, fn] of Object.entries(accions)) { const b = $(id); if (b) b.addEventListener('click', () => { if (S.ed) G.acabaEdicio(true); fn(); if (!/cerca|fixa|color|fons|vores|filtre|grafic|codi|escaneja|fitxa|imatge/.test(id)) G.focus(); }); }
  $('tria-font').onchange = (e) => { if (S.ed) G.acabaEdicio(true); posaFont(e.target.value); G.focus(); };
  $('tria-mida').onchange = (e) => { if (S.ed) G.acabaEdicio(true); posaMida(Number(e.target.value)); G.focus(); };
  const fsel = $('format-num');
  fsel.innerHTML = FORMATS_NUM.map(([z, n]) => `<option value="${esc(z)}">${esc(T_(n))}</option>`).join('') + `<option value="__altre" hidden>${esc(T_('Personalitzat'))}</option><option value="__nou">${esc(T_('Un altre format…'))}</option>`;
  fsel.onchange = async () => {
    if (fsel.value === '__nou') { const z = await demana(T_('Format de nombre'), celActiva()?.z || '0.00', T_('Codi de format (com a Excel)')); if (z) posaFormat(z); else actualitzaEines(); return; }
    if (fsel.value !== '__altre') posaFormat(fsel.value);
    G.focus();
  };
  // barra de fórmules
  const fx = $('fx');
  fx.addEventListener('focus', () => { if (S.ll && !S.ed) G.comencaEdicio('edita', undefined, 'barra'); });
  fx.addEventListener('input', () => { if (!S.ed) G.comencaEdicio('edita', fx.value, 'barra'); else G.posaTextEditor(fx.value); suggereix(fx.value, fx); });
  fx.addEventListener('keydown', (e) => {
    if (teclaSuggeriments(e)) return;
    if (e.key === 'Enter') { e.preventDefault(); G.acabaEdicio(true); G.mouDinsRang(e.shiftKey ? -1 : 1, 0); }
    else if (e.key === 'Escape') { e.preventDefault(); G.acabaEdicio(false); actualitzaBarra(); }
    else if (e.key === 'Tab') { e.preventDefault(); G.acabaEdicio(true); G.mouDinsRang(0, e.shiftKey ? -1 : 1); }
  });
  fx.addEventListener('blur', () => { setTimeout(() => { if (S.ed && S.ed.des === 'barra' && document.activeElement !== G.elEditor() && !document.activeElement?.closest('#graella')) G.acabaEdicio(true); }, 0); });
  $('b-fx').onclick = () => { if (!S.ll) return; if (!S.ed) G.comencaEdicio('edita', '=', 'barra'); fx.focus(); fx.setSelectionRange(fx.value.length, fx.value.length); suggereix(fx.value, fx); };
  $('b-confirma').onclick = () => { if (S.ed) { G.acabaEdicio(true); } };
  $('b-cancel').onclick = () => { if (S.ed) { G.acabaEdicio(false); actualitzaBarra(); } };
  const nc = $('nomcel');
  nc.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); vesA(nc.value); } if (e.key === 'Escape') { actualitzaBarra(); G.focus(); } });
  nc.addEventListener('focus', () => nc.select());
  // pestanyes
  $('b-full-nou').onclick = afegeixFull;
  $('b-fulls-amagats').onclick = async () => {
    const am = S.ll.fulls.map((f, i) => [f, i]).filter(([f]) => f.amagat);
    obreMenuFlotant($('b-fulls-amagats').getBoundingClientRect().left, $('b-fulls-amagats').getBoundingClientRect().top - 10 - am.length * 40,
      am.map(([f, i]) => [T_('Mostra «{n}»', { n: f.nom }), () => { abansLleu(); S.ll.fulls[i] = { ...f, amagat: false }; despres({ recalc: false }); pintaPestanyes(); }]));
  };
  // cerca
  $('cerca-text').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); cerca(e.shiftKey ? -1 : 1); } if (e.key === 'Escape') tancaCerca(); });
  $('cerca-text').addEventListener('input', () => { $('cerca-res').textContent = ''; });
  $('cerca-per').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); substitueix(false); } if (e.key === 'Escape') tancaCerca(); });
  $('b-cerca-seg').onclick = () => cerca(1); $('b-cerca-ant').onclick = () => cerca(-1);
  $('b-cerca-tanca').onclick = tancaCerca;
  $('b-cerca-mes').onclick = () => { const v = $('cerca-subst').hidden; $('cerca-subst').hidden = !v; $('b-cerca-mes').classList.toggle('on', v); };
  $('b-subst').onclick = () => substitueix(false); $('b-subst-tot').onclick = () => substitueix(true);
}

// ======================================================================
// Gràfics, codis, escàner, foto de taula
// ======================================================================
async function dialegGrafic(g) {
  const r = await dialeg({
    titol: g.id ? T_('Gràfic') : T_('Gràfic nou'), ambCamps: true,
    html: `<div class="tria-grafic">${TIPUS_GRAFIC.map(([k, n]) => `<label class="opcio-grafic"><input type="radio" name="tipus" value="${k}" ${k === g.tipus ? 'checked' : ''}><span>${esc(T_(n))}</span></label>`).join('')}</div>
      <label class="camp"><span>${T_('Títol')}</span><input name="titol" value="${esc(g.titol || '')}" autocomplete="off"></label>
      <label class="camp"><span>${T_('Dades')}</span><input name="rang" value="${esc(adreca(g.rang.r1, g.rang.c1) + ':' + adreca(g.rang.r2, g.rang.c2))}" autocomplete="off" spellcheck="false"></label>
      <p class="suau petit">${T_('La primera columna (si és text) són les etiquetes i la primera fila, els noms de les sèries.')}</p>`,
    accions: [...(g.id ? [{ text: T_('Elimina'), valor: 'elimina', perill: true }] : []), { text: T_('Cancel·la'), valor: null }, { text: T_("D'acord"), valor: 'ok', primari: true }],
  });
  if (r.valor === 'elimina') return 'elimina';
  if (r.valor !== 'ok') return null;
  const [a, b] = String(r.camps.rang).toUpperCase().replace(/\$/g, '').split(':');
  const pa = llegeixAdreca(a), pb = llegeixAdreca(b || a);
  return { ...g, tipus: r.camps.tipus || g.tipus, titol: r.camps.titol.trim(), rang: pa && pb ? { r1: Math.min(pa.r, pb.r), c1: Math.min(pa.c, pb.c), r2: Math.max(pa.r, pb.r), c2: Math.max(pa.c, pb.c) } : g.rang };
}
async function nouGrafic() {
  const s = S.sel, f = full();
  const q = s.r1 !== s.r2 || s.c1 !== s.c2 ? rangUtil() : regioActual(s.r, s.c);
  if (q.r1 === q.r2 && q.c1 === q.c2 && !f.cel.get(q.r1 * MAXC + q.c1)) { avis(T_('Selecciona primer les dades del gràfic.'), 4000); return; }
  const titol = q.r2 > q.r1 ? G.textCel(f, q.r1, q.c2 > q.c1 ? q.c1 + 1 : q.c1) : '';
  const g = await dialegGrafic({ id: null, tipus: 'barres', titol, rang: q, tl: { c: q.c2 + 1.3, r: q.r1 + 0.2 }, mida: { w: 480, h: 300 } });
  if (!g || g === 'elimina') return;
  abansLleu();
  g.id = 'g' + Date.now().toString(36);
  f.grafics = [...(f.grafics || []), g];
  S.grafSel = g.id;
  despres({ recalc: false });
  G.mostra(Math.floor(g.tl.r), Math.floor(g.tl.c));
}
async function editaGrafic(id) {
  const f = full(), g = (f.grafics || []).find((x) => x.id === id);
  if (!g) {
    if ((f.imatges || []).some((x) => x.id === id) && await confirma(T_('Imatge'), T_('Es pot moure arrossegant-la i canviar-ne la mida per la cantonada.'), T_('Elimina la imatge'), true)) eliminaGrafic(id);
    return;
  }
  const n = await dialegGrafic(g);
  if (!n) return;
  if (n === 'elimina') { eliminaGrafic(id); return; }
  abansLleu();
  f.grafics = f.grafics.map((x) => (x.id === id ? n : x));
  despres({ recalc: false });
}
function eliminaGrafic(id) {
  const f = full();
  abansLleu();
  f.grafics = (f.grafics || []).filter((x) => x.id !== id);
  f.imatges = (f.imatges || []).filter((x) => x.id !== id);
  S.grafSel = null;
  despres({ recalc: false });
}

async function insereixImatge() {
  const fitxer = await new Promise((ok) => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/png,image/jpeg,image/gif';
    inp.onchange = () => ok(inp.files[0] || null);
    inp.addEventListener('cancel', () => ok(null));
    inp.click();
  });
  if (!fitxer) return;
  let dades = new Uint8Array(await fitxer.arrayBuffer());
  let ext = /png/i.test(fitxer.type) ? 'png' : /gif/i.test(fitxer.type) ? 'gif' : 'jpeg';
  const b = await createImageBitmap(fitxer).catch(() => null);
  if (!b) { avis(T_("No s'ha pogut obrir la imatge.")); return; }
  // fotos enormes del mòbil: es redueixen (el fitxer no s'infla)
  let w = b.width, h = b.height;
  if (Math.max(w, h) > 1600) {
    const k = 1600 / Math.max(w, h), c = document.createElement('canvas');
    c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
    dades = await new Promise((ok) => c.toBlob(async (bl) => ok(new Uint8Array(await bl.arrayBuffer())), 'image/jpeg', 0.88));
    ext = 'jpeg'; w = c.width; h = c.height;
  }
  const k = Math.min(1, 320 / Math.max(w, h));
  const s = S.sel, f = full();
  abansLleu();
  const id = 'i' + Date.now().toString(36);
  f.imatges = [...(f.imatges || []), { id, dades, ext, tl: { c: s.c + 0.05, r: s.r + 0.1 }, br: null, mida: { w: Math.round(w * k), h: Math.round(h * k) } }];
  S.grafSel = id;
  despres({ recalc: false });
  avis(T_('Arrossega la imatge per moure-la; la cantonada, per canviar-ne la mida.'), 4000);
}
async function insereixCodi() {
  const s = S.sel, f = full();
  const esquerra = s.c > 0 ? adreca(s.r, s.c - 1) : '';
  const r = await dialeg({
    titol: T_('Codi de barres o QR'), ambCamps: true,
    html: `<p class="suau petit">${T_('Es dibuixa dins la cel·la i es refà sol quan canvia el text. També es pot escriure: =CODIBARRES(A2) o =QR(A2).')}</p>
      <label class="camp"><span>${T_('Text o cel·la')}</span><input name="font" value="${esc(esquerra)}" autocomplete="off" spellcheck="false"></label>
      <label class="camp"><span>${T_('Tipus')}</span><select name="tipus"><option value="">${T_('Automàtic (EAN-13 si són 13 xifres, si no Code 128)')}</option>
        <option value="QR">QR</option><option value="CODE128">Code 128</option><option value="EAN13">EAN-13</option><option value="CODE39">Code 39</option>
        <option value="EAN8">EAN-8</option><option value="UPCA">UPC-A</option><option value="ITF">ITF</option><option value="DATAMATRIX">Data Matrix</option></select></label>
      <label class="xec"><input type="checkbox" name="avall"> ${T_('Omple avall tota la columna (una fila per codi)')}</label>`,
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('Insereix'), valor: 'ok', primari: true }],
  });
  if (r.valor !== 'ok') return;
  let font = String(r.camps.font || '').trim();
  if (!font) return;
  const ref = llegeixAdreca(font.toUpperCase().replace(/\$/g, ''));
  const arg = ref ? adreca(ref.r, ref.c) : '"' + font.replace(/"/g, '""') + '"';
  const tipus = r.camps.tipus;
  const formula = tipus === 'QR' ? `=QRCODE(${arg})` : `=BARCODE(${arg}${tipus ? `,"${tipus}"` : ''})`;
  abansCels();
  posaCel(f, s.r, s.c, formula);
  let fins = s.r;
  if (r.camps.avall && ref) {
    // fins on arriben les dades de la columna de la referència
    while (fins < f.ext.r) { const x = f.cel.get((fins + 1 - s.r + ref.r) * MAXC + ref.c); if (!x || (x.v === null && !x.f)) break; fins++; }
    const cel = f.cel.get(s.r * MAXC + s.c);
    for (let rr = s.r + 1; rr <= fins; rr++) f.cel.set(rr * MAXC + s.c, { ...cel, f: desplaca(cel.f, rr - s.r, 0) });
  }
  // que hi càpiga: columna i files més grans si cal
  const dosD = tipus === 'QR' || tipus === 'DATAMATRIX';
  const [EC, EF] = G.eixos(f);
  if (EC.mida(s.c) < (dosD ? 90 : 170)) f.cols.set(s.c, dosD ? 90 : 170);
  for (let rr = s.r; rr <= fins; rr++) if (EF.mida(rr) < (dosD ? 90 : 60)) f.files.set(rr, dosD ? 90 : 60);
  G.invalidaEixos(f);
  despres();
}

function escanejaAlFull() {
  if (S.ed) G.acabaEdicio(true);
  escaneja({
    T_, avis,
    tancat: () => G.focus(),
    escriuEscaneig: (text, mode) => {
      const f = full(), s = S.sel;
      // els codis numèrics amb zeros al davant o molt llargs, com a text
      const txt = /^\d+$/.test(text) && (text[0] === '0' || text.length > 15) ? "'" + text : text;
      if (mode === 'inventari') {
        const q = regioActual(s.r, s.c);
        for (let r = q.r1; r <= Math.max(q.r2, s.r); r++) {
          if (G.textCel(f, r, s.c) === text) {
            const k = r * MAXC + s.c + 1, cel = f.cel.get(k), n = (cel && typeof cel.v === 'number' ? cel.v : 0) + 1;
            escriuCel(r, s.c + 1, String(n));
            G.mostra(r, s.c);
            return `${text} · ${T_('quantitat')}: ${n}`;
          }
        }
        let r = Math.max(q.r2 + 1, s.r);
        while (f.cel.get(r * MAXC + s.c)) r++;
        abansCels(); posaCel(f, r, s.c, txt); posaCel(f, r, s.c + 1, '1'); despres();
        G.selecciona(r, s.c); G.mostra(r, s.c);
        return `${text} · ${T_('nou')} (1)`;
      }
      escriuCel(s.r, s.c, txt);
      const a = adreca(s.r, s.c);
      G.mou(1, 0);
      return `${a}: ${text}`;
    },
  });
}

async function fotoTaula() {
  const triat = await new Promise((ok) => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = () => ok(inp.files[0] || null);
    inp.addEventListener('cancel', () => ok(null));
    inp.click();
  });
  if (!triat) return;
  carregant(true, T_('Llegint la foto… (la primera vegada triga una mica)'));
  let files;
  try {
    files = await taulaDeFoto(triat, (m) => { if (m.status === 'recognizing text') $('carregant').querySelector('span').textContent = T_('Llegint la foto… {p} %', { p: Math.round((m.progress || 0) * 100) }); });
  } catch (e) { console.error(e); avis(T_("No s'ha pogut llegir la foto."), 4000); return; } finally { carregant(false); }
  if (!files.length) { avis(T_("No s'hi ha trobat text. Prova una foto més de prop i amb més llum."), 5000); return; }
  abans();
  const nom = nomLliure(T_('Foto'));
  const f = fullNou(nom);
  files.forEach((fila, r) => fila.forEach((t, c) => { if (t) posaCel(f, r, c, t); }));
  // amplades segons el text
  for (let c = 0; c < Math.max(...files.map((x) => x.length)); c++) {
    const w = Math.max(...files.map((x) => mesura(x[c] || '', null)));
    if (w + 14 > AMPLE) f.cols.set(c, Math.min(400, Math.ceil(w + 14)));
  }
  recalculaExt(f);
  S.ll.fulls.splice(S.ll.actiu + 1, 0, f);
  despres({ totsFulls: true });
  activaFull(S.ll.actiu + 1);
  avis(T_('Taula llegida: {f} files i {c} columnes. Revisa-la: la lectura pot tenir errors.', { f: files.length, c: Math.max(...files.map((x) => x.length)) }), 6000);
}

function apiImpressio() {
  return {
    T_, dialeg, avis, carregant, esc, full, sel: () => S.sel, nom: () => S.doc.nom, potImprimir: !NATIU,
    esperaFonts: () => (document.fonts ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]) : Promise.resolve()),
    sortidaPdf: async (bytes, nom) => { const r = await desaDoc(bytes, nom, { com: true }); if (r && !NATIU) avis(T_('Desat: {n}', { n: r.nom || nom })); },
  };
}
function api() {
  return {
    T_, esc, avis, dialeg, confirma, S, G, full, abans, abansLleu, abansCels, despres, posaCel, escriuCel, rangUtil, regioActual, interpreta,
    insereix, elimina, ordenaRang, triaFitxers, carregant, llengua: () => window.I18N?.llengua || 'ca', nomCol,
    llegeixFitxer: (d, n) => llegeixFitxer(d, n, carregaExcelJS),
    vesA: (fi, r, c) => { activaFull(fi); G.selecciona(r, c); G.mostra(r, c); G.focus(); },
  };
}
async function ofereixRecuperar() {
  const d = await AD.pendent();
  if (!d || !d.fulls) return;
  const min = Math.max(1, Math.round((Date.now() - d.t) / 60000));
  const v = await dialeg({
    titol: T_('Hi ha canvis sense desar'),
    html: `<p>${T_('«{n}» es va tancar amb canvis sense desar (fa {m} min). Els vols recuperar?', { n: esc(d.doc.nom), m: min })}</p>`,
    accions: [{ text: T_('Descarta-ho'), valor: 'no', perill: true }, { text: T_('Recupera'), valor: 'si', primari: true }],
  });
  if (v === 'no') { AD.oblida(); return; }
  if (v !== 'si') return;
  await esperaXLSX();
  const ll = AD.desserialitza(d, fullNou, recalculaExt);
  posaLlibre(ll, { ...d.doc, cami: d.doc.cami || undefined, modificat: true });
  modificat(true);
  avis(T_('Recuperat. Recorda desar-lo.'), 4000);
}

// ======================================================================
// Ajudes: en passar el ratolí per sobre d'un botó (o mantenint-lo premut amb el dit) diu per a què serveix
// ======================================================================
let tAjuda = 0, ajudaVista = false;
/** En seleccionar una cel·la amb nota (comentari), es veu al costat. */
let notaVista = false;
function notaSeleccio() {
  const a = $('ajuda'); if (!a || !S.ll) return;
  const cel = full().cel.get(S.sel.r * MAXC + S.sel.c);
  if (!cel || !cel.n || S.sel.r1 !== S.sel.r2 || S.sel.c1 !== S.sel.c2) { if (notaVista) { a.hidden = true; notaVista = false; } return; }
  const rc = G.rectCel(S.sel.r, S.sel.c), caixa = $('graella').getBoundingClientRect();
  a.innerHTML = `<b>${esc(T_('Nota'))}</b>${esc(cel.n).replace(/\n/g, '<br>')}`;
  a.hidden = false; notaVista = true;
  const w = a.offsetWidth, h = a.offsetHeight;
  let x = caixa.left + rc.x + rc.w + 6, y = caixa.top + rc.y;
  if (x + w > innerWidth - 6) x = Math.max(6, caixa.left + rc.x - w - 6);
  a.style.left = x + 'px'; a.style.top = Math.min(y, innerHeight - h - 6) + 'px';
}
function amagaAjuda() { clearTimeout(tAjuda); const a = $('ajuda'); if (a) a.hidden = true; }
function mostraAjuda(el) {
  const a = $('ajuda');
  const titol = el.dataset.titol || '', text = el.dataset.ajuda || '';
  if (!titol && !text) return;
  const m = /^(.*?)\s*\(([^)]*(Ctrl|Alt|Maj)[^)]*)\)$/.exec(titol);
  a.innerHTML = `<b>${esc(m ? m[1] : titol)}</b>${esc(text)}${m ? ` <kbd>${esc(m[2])}</kbd>` : ''}`;
  a.hidden = false;
  const r = el.getBoundingClientRect(), w = a.offsetWidth, h = a.offsetHeight;
  let x = r.left + r.width / 2 - w / 2, y = r.bottom + 8;
  if (y + h > innerHeight - 6) y = r.top - h - 8;
  a.style.left = Math.max(6, Math.min(x, innerWidth - w - 6)) + 'px';
  a.style.top = Math.max(6, y) + 'px';
  ajudaVista = true;
}
function preparaAjudes() {
  // el títol natiu del navegador surt tard i petit: es fa servir el nostre
  document.querySelectorAll('[data-ajuda]').forEach((el) => { if (el.title) { el.dataset.titol = el.title; el.removeAttribute('title'); } });
  document.addEventListener('pointerover', (e) => {
    const el = e.target.closest?.('[data-ajuda]');
    if (e.pointerType !== 'mouse') return;
    clearTimeout(tAjuda);
    if (!el) { amagaAjuda(); return; }
    tAjuda = setTimeout(() => mostraAjuda(el), ajudaVista ? 120 : 450);
  });
  document.addEventListener('pointerdown', (e) => {
    amagaAjuda();
    const el = e.target.closest?.('[data-ajuda]');
    if (!el || e.pointerType === 'mouse') { ajudaVista = false; return; }
    // amb el dit: mantenir premut mostra l'ajuda (i no fa el clic)
    tAjuda = setTimeout(() => {
      mostraAjuda(el); el._nomesAjuda = true; navigator.vibrate?.(20);
      setTimeout(amagaAjuda, 3500);
    }, 500);
  });
  document.addEventListener('pointerup', () => clearTimeout(tAjuda));
  document.addEventListener('pointercancel', () => clearTimeout(tAjuda));
  document.addEventListener('click', (e) => {
    const el = e.target.closest?.('[data-ajuda]');
    if (el && el._nomesAjuda) { el._nomesAjuda = false; e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
  document.addEventListener('scroll', amagaAjuda, true);
}

// ---------- arrencada ----------
async function arrenca() {
  aplicaIdioma();
  $('versio-inici').textContent = `Xoriguer Excel ${VERSIO} · ${nomPlataforma()}`;
  S.z = llegeix('zoom', matchMedia('(pointer: coarse)').matches ? 1.15 : 1);
  $('zoom-txt').textContent = Math.round(S.z * 100) + '%';
  lliga();
  pintaRecents();
  integraSistema();
  D.inicia(api()); FX.inicia(api()); AD.inicia(api());
  setTimeout(() => { if (!S.ll) ofereixRecuperar(); }, 600);
  // actualitzacions: cada cop que s'obre l'app
  window.XActualitza?.inicia({ app: 'excel', versio: VERSIO });
  if (!NATIU) setTimeout(() => buscaActualitzacio(false), 2500);
  if (!ESC && !NATIU && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  if (new URLSearchParams(location.search).has('nou')) nouLlibre();
}
arrenca().catch((e) => { console.error(e); avis(String(e.message || e), 10000); });
window.__xe = { S, obreDades, nouLlibre, desaDocument, escriuCel, interpreta, escriu: (t) => { if (S.ll.viu) S.calc.recalcula(); return escriu(S.ll, t, carregaExcelJS, { extres }); }, G };
void csvDe; void MAXR;
