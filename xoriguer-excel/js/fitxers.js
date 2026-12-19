// Llegir i escriure fulls de càlcul.
//  - .xlsx (i .xltx): ExcelJS, que manté formats (negreta, colors, vores, alineació, combinacions, amplades, panells fixos).
//  - La resta (xls, xlsb, xlsm amb macros, ods, csv, numbers, dbf, html...): SheetJS.
// Model intern:
//   Llibre { fulls: [Full], actiu }
//   Full { nom, cel: Map<k, Cel>, calc: Map, ext:{r,c}, cols: Map<c,px>, files: Map<r,px>, fusions:[{r1,c1,r2,c2}], fixa:{r,c}, amagat }
//   Cel { v, f?, z?, s?, l? }   (k = r * MAXC + c; s = estil compartit)
import { MAXC, Err, esErr, serialDe, adreca, Codi } from './formules.js';

export const AMPLE = 72, ALT = 21;   // mides per defecte en píxels (Excel: 64 x 20)

// ---------- estils compartits (poca memòria amb fulls grans) ----------
const ESTILS = new Map();
export function estil(o) {
  if (!o) return undefined;
  const net = {};
  for (const k of Object.keys(o).sort()) if (o[k] !== undefined && o[k] !== null && o[k] !== false && o[k] !== '') net[k] = o[k];
  const clau = JSON.stringify(net);
  if (clau === '{}') return undefined;
  let s = ESTILS.get(clau);
  if (!s) { s = Object.freeze(net); ESTILS.set(clau, s); }
  return s;
}

export function fullNou(nom) {
  return { nom, cel: new Map(), calc: new Map(), ext: { r: 0, c: 0 }, cols: new Map(), files: new Map(), fusions: [], fixa: { r: 0, c: 0 }, amagat: false, imatges: [], grafics: [], filtre: null };
}
export function llibreNou(nomFull = 'Full1') { return { fulls: [fullNou(nomFull)], actiu: 0 }; }
export function recalculaExt(f) {
  let r = 0, c = 0;
  for (const k of f.cel.keys()) { const rr = Math.floor(k / MAXC), cc = k % MAXC; if (rr > r) r = rr; if (cc > c) c = cc; }
  for (const m of f.fusions) { if (m.r2 > r) r = m.r2; if (m.c2 > c) c = m.c2; }
  f.ext = { r, c };
}

export const FULL_META = '_XoriguerExcel';   // full molt amagat amb els gràfics i les imatges generades
const quasi = (a, b) => Math.abs(a - b) < 0.02;

// ---------- detectar format ----------
export function tipusDe(bytes, nom = '') {
  const ext = (nom.split('.').pop() || '').toLowerCase();
  const zip = bytes[0] === 0x50 && bytes[1] === 0x4b;
  if (zip) {
    // noms dels fitxers del zip: el directori central és al final
    const cua = new TextDecoder('latin1').decode(bytes.subarray(Math.max(0, bytes.length - 262144)));
    const cap = new TextDecoder('latin1').decode(bytes.subarray(0, Math.min(bytes.length, 4000)));
    if (cap.includes('application/vnd.oasis.opendocument.spreadsheet') || (cua.includes('content.xml') && cua.includes('META-INF/manifest.xml'))) return 'ods';
    if (cua.includes('Index/Document.iwa') || ext === 'numbers') return 'numbers';
    if (cua.includes('xl/workbook.bin')) return 'xlsb';
    if (cua.includes('xl/vbaProject.bin') || ext === 'xlsm' || ext === 'xltm') return 'xlsm';
    if (cua.includes('xl/workbook.xml') || cua.includes('[Content_Types].xml')) return 'xlsx';
    return ext || 'xlsx';
  }
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) return 'xls';
  return ext || 'csv';
}

// ---------- colors ----------
const TEMA = ['FFFFFF', '000000', 'E7E6E6', '44546A', '4472C4', 'ED7D31', 'A5A5A5', 'FFC000', '5B9BD5', '70AD47'];
const INDEXATS = ['000000', 'FFFFFF', 'FF0000', '00FF00', '0000FF', 'FFFF00', 'FF00FF', '00FFFF', '000000', 'FFFFFF', 'FF0000', '00FF00', '0000FF', 'FFFF00', 'FF00FF', '00FFFF',
  '800000', '008000', '000080', '808000', '800080', '008080', 'C0C0C0', '808080', '9999FF', '993366', 'FFFFCC', 'CCFFFF', '660066', 'FF8080', '0066CC', 'CCCCFF',
  '000080', 'FF00FF', 'FFFF00', '00FFFF', '800080', '800000', '008080', '0000FF', '00CCFF', 'CCFFFF', 'CCFFCC', 'FFFF99', '99CCFF', 'FF99CC', 'CC99FF', 'FFCC99',
  '3366FF', '33CCCC', '99CC00', 'FFCC00', 'FF9900', 'FF6600', '666699', '969696', '003366', '339966', '003300', '333300', '993300', '993366', '333399', '333333'];
function tint(hex, t) {
  if (!t) return hex;
  const c = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)).map((x) => Math.round(t > 0 ? x + (255 - x) * t : x * (1 + t)));
  return c.map((x) => Math.max(0, Math.min(255, x)).toString(16).padStart(2, '0')).join('').toUpperCase();
}
function colorDe(c) {
  if (!c) return undefined;
  let h;
  if (c.argb) h = String(c.argb).slice(-6);
  else if (c.rgb) h = String(c.rgb).slice(-6);
  else if (c.theme !== undefined) h = TEMA[c.theme];
  else if (c.indexed !== undefined) h = c.indexed === 64 ? undefined : INDEXATS[c.indexed];
  if (!h || !/^[0-9a-f]{6}$/i.test(h)) return undefined;
  return '#' + tint(h, c.tint).toUpperCase();
}

// ---------- LLEGIR ----------
export async function llegeix(bytes, nom, carregaExcelJS) {
  const tipus = tipusDe(bytes, nom);
  if ((tipus === 'xlsx') && bytes.length < 25 * 1024 * 1024) {
    try {
      const ExcelJS = await carregaExcelJS();
      return { llibre: await llegeixExcelJS(ExcelJS, bytes), tipus };
    } catch (e) { console.warn('ExcelJS no ha pogut, provo SheetJS', e); }
  }
  return { llibre: llegeixSheetJS(bytes, tipus), tipus };
}

function llegeixSheetJS(bytes, tipus) {
  const X = window.XLSX;
  const opts = { type: 'array', cellFormula: true, cellNF: true, cellStyles: true, cellDates: false, dense: true, bookVBA: tipus === 'xlsm' || tipus === 'xlsb' };
  if (tipus === 'csv' || tipus === 'txt' || tipus === 'tsv') {
    // text: UTF-8 (amb BOM o sense) i, si no ho és, Windows-1252
    let txt;
    try { txt = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { txt = new TextDecoder('windows-1252').decode(bytes); }
    txt = txt.replace(/^﻿/, '');
    const primera = txt.split(/\r?\n/, 1)[0] || '';
    const n = (ch) => primera.split(ch).length - 1;
    const FS = n('\t') > n(';') && n('\t') > n(',') ? '\t' : n(';') > n(',') ? ';' : ',';
    const wb = X.read(txt, { type: 'string', dense: true, FS, raw: false, cellDates: false });
    // amb «;», els decimals solen anar amb coma: «12,5» -> 12.5
    if (FS === ';') for (const nomF of wb.SheetNames) for (const fila of wb.Sheets[nomF]['!data'] || []) for (const c of fila || []) {
      if (c && c.t === 's' && /^-?\d{1,3}(\.\d{3})*(,\d+)?$|^-?\d+(,\d+)?$/.test(c.v.trim())) { c.t = 'n'; c.v = Number(c.v.trim().replace(/\./g, '').replace(',', '.')); }
    }
    return deSheetJS(wb);
  }
  const wb = X.read(bytes, opts);
  const ll = deSheetJS(wb);
  if (wb.vbaraw) ll.vba = wb.vbaraw;
  return ll;
}

function deSheetJS(wb) {
  const ll = { fulls: [], actiu: 0 };
  wb.SheetNames.forEach((nom, i) => {
    const ws = wb.Sheets[nom];
    const f = fullNou(nom);
    f.amagat = !!(wb.Workbook && wb.Workbook.Sheets && wb.Workbook.Sheets[i] && wb.Workbook.Sheets[i].Hidden);
    const dades = ws['!data'] || [];
    for (let r = 0; r < dades.length; r++) {
      const fila = dades[r]; if (!fila) continue;
      for (let c = 0; c < fila.length; c++) {
        const x = fila[c]; if (!x) continue;
        const cel = {};
        if (x.t === 'e') cel.v = new Err(x.w || '#N/A');
        else if (x.t === 'd') cel.v = serialDe(x.v);
        else if (x.t === 'z') cel.v = null;
        else cel.v = x.v;
        if (x.f) cel.f = x.f;
        if (x.z && x.z !== 'General') cel.z = x.z;
        if (x.l && x.l.Target) cel.l = x.l.Target;
        const s = x.s;
        if (s) {
          const bg = s.patternType === 'solid' ? colorDe(s.fgColor) : undefined;
          const st = estil({ bg: bg && bg !== '#FFFFFF' ? bg : undefined, b: s.bold || undefined });
          if (st) cel.s = st;
        }
        if (cel.v === null && !cel.f && !cel.s) continue;
        if (cel.v === undefined) cel.v = null;
        f.cel.set(r * MAXC + c, cel);
      }
    }
    for (const m of ws['!merges'] || []) f.fusions.push({ r1: m.s.r, c1: m.s.c, r2: m.e.r, c2: m.e.c });
    (ws['!cols'] || []).forEach((c, i) => {
      if (!c) return;
      if (c.hidden) f.cols.set(i, 0);
      else if (c.wpx) f.cols.set(i, Math.round(c.wpx));
      else if (c.wch) f.cols.set(i, Math.round(c.wch * 7 + 5));
      else if (c.width) f.cols.set(i, Math.round(c.width * 7 + 5));
    });
    (ws['!rows'] || []).forEach((r, i) => {
      if (!r) return;
      if (r.hidden) f.files.set(i, 0);
      else if (r.hpx) f.files.set(i, Math.round(r.hpx));
      else if (r.hpt) f.files.set(i, Math.round(r.hpt * 4 / 3));
    });
    recalculaExt(f);
    ll.fulls.push(f);
  });
  if (!ll.fulls.length) ll.fulls.push(fullNou('Full1'));
  ll.actiu = Math.max(0, ll.fulls.findIndex((f) => !f.amagat));
  return ll;
}

async function llegeixExcelJS(ExcelJS, bytes) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  const ll = { fulls: [], actiu: 0 };
  let meta = null;
  wb.eachSheet((ws) => {
    if (ws.name === FULL_META) {
      try { let t = ''; ws.getColumn(1).eachCell((c) => { t += c.value || ''; }); meta = JSON.parse(t); } catch { /* res */ }
      return;
    }
    const f = fullNou(ws.name);
    // filtre automàtic
    try {
      const af = ws.autoFilter;
      if (af) {
        const t = typeof af === 'string' ? af : af.ref || (af.from && af.to ? null : null);
        let r1, c1, r2, c2;
        if (t) { const m = /^\$?([A-Z]+)\$?(\d+):\$?([A-Z]+)\$?(\d+)$/i.exec(t); if (m) { const col = (x) => [...x.toUpperCase()].reduce((s, ch) => s * 26 + ch.charCodeAt(0) - 64, 0) - 1; c1 = col(m[1]); r1 = +m[2] - 1; c2 = col(m[3]); r2 = +m[4] - 1; } }
        else if (af.from && af.to) { const v = (x) => (typeof x === 'object' ? x : null); const a = v(af.from), b = v(af.to); if (a && b) { r1 = a.row - 1; c1 = a.column - 1; r2 = b.row - 1; c2 = b.column - 1; } }
        if (r1 !== undefined && r2 > r1) f.filtre = { r1, c1, r2, c2, crit: {} };
      }
    } catch { /* res */ }
    f.amagat = ws.state === 'hidden' || ws.state === 'veryHidden';
    const v = (ws.views || [])[0];
    if (v && v.state === 'frozen') f.fixa = { r: v.ySplit || 0, c: v.xSplit || 0 };
    // combinacions
    try {
      for (const m of Object.values(ws._merges || {})) { const x = m.model || m; f.fusions.push({ r1: x.top - 1, c1: x.left - 1, r2: x.bottom - 1, c2: x.right - 1 }); }
    } catch { /* res */ }
    // columnes
    const ncols = ws.columnCount || 0;
    for (let c = 1; c <= Math.max(ncols, (ws._columns || []).length); c++) {
      const col = ws._columns && ws._columns[c - 1];
      if (!col) continue;
      if (col.hidden) f.cols.set(c - 1, 0);
      else if (col.width) f.cols.set(c - 1, Math.round(col.width * 7 + 5));
    }
    ws.eachRow({ includeEmpty: false }, (row, rn) => {
      const r = rn - 1;
      if (row.hidden) f.files.set(r, 0);
      else if (row.height) f.files.set(r, Math.round(row.height * 4 / 3));
      row.eachCell({ includeEmpty: false }, (cell, cn) => {
        const c = cn - 1;
        if (cell.isMerged && cell.master !== cell) {
          const st = estilDe(cell); if (st) f.cel.set(r * MAXC + c, { v: null, s: st });
          return;
        }
        const cel = valorDe(cell);
        const st = estilDe(cell);
        if (st) cel.s = st;
        const z = cell.numFmt;
        if (z && z !== 'General') cel.z = z;
        if (cel.v === null && !cel.f && !cel.s) return;
        f.cel.set(r * MAXC + c, cel);
      });
    });
    // imatges (es mostren i es tornen a desar en .xlsx)
    try {
      for (const i of ws.getImages()) {
        const im = wb.getImage(Number(i.imageId));
        const rg = i.range || {};
        if (!im || !im.buffer || !/^(png|jpe?g|gif)$/i.test(im.extension || '') || !rg.tl || (!rg.br && !rg.ext)) continue;
        f.imatges.push({
          id: 'i' + f.imatges.length + '-' + Date.now().toString(36), dades: new Uint8Array(im.buffer), ext: im.extension.toLowerCase(),
          tl: { c: rg.tl.col, r: rg.tl.row },
          br: rg.br ? { c: rg.br.col, r: rg.br.row } : null,
          mida: rg.ext ? { w: rg.ext.width, h: rg.ext.height } : null,
        });
      }
    } catch (e) { console.warn('imatges', e); }
    recalculaExt(f);
    ll.fulls.push(f);
  });
  if (!ll.fulls.length) throw new Error('sense fulls');
  if (meta) aplicaMeta(ll, meta);
  const act = wb.views && wb.views[0] && wb.views[0].activeTab;
  ll.actiu = act !== undefined && ll.fulls[act] && !ll.fulls[act].amagat ? act : Math.max(0, ll.fulls.findIndex((f) => !f.amagat));
  return ll;
}

/** Gràfics de Xoriguer Excel i treure les imatges que s'hi van posar perquè l'Excel de Microsoft els vegi. */
function aplicaMeta(ll, meta) {
  for (const f of ll.fulls) {
    const g = (meta.grafics || {})[f.nom];
    if (Array.isArray(g)) f.grafics = g;
    const gen = (meta.generades || {})[f.nom] || [];
    if (gen.length) f.imatges = f.imatges.filter((im) => !gen.some((a) => quasi(a.c, im.tl.c) && quasi(a.r, im.tl.r)));
  }
}
function simple(x) {
  if (x === null || x === undefined) return null;
  if (x instanceof Date) return serialDe(x);
  if (typeof x === 'object') {
    if (x.error) return new Err(x.error);
    if (x.richText) return x.richText.map((t) => t.text).join('');
    if (x.text !== undefined) return typeof x.text === 'object' ? simple(x.text) : x.text;
    return null;
  }
  return x;
}
function valorDe(cell) {
  const x = cell.value;
  const cel = { v: null };
  if (x && typeof x === 'object' && !(x instanceof Date)) {
    if (x.formula || x.sharedFormula) {
      let f = null;
      try { f = cell.formula; } catch { /* res */ }
      cel.f = f || x.formula;
      cel.v = simple(x.result);
      if (!cel.f) delete cel.f;
      return cel;
    }
    if (x.hyperlink) cel.l = x.hyperlink;
  }
  cel.v = simple(x);
  return cel;
}
function estilDe(cell) {
  const s = cell.style || {};
  const fo = s.font || {}, al = s.alignment || {}, fi = s.fill, bo = s.border || {};
  let bg;
  if (fi && fi.type === 'pattern' && fi.pattern && fi.pattern !== 'none') bg = colorDe(fi.fgColor) || colorDe(fi.bgColor);
  else if (fi && fi.type === 'gradient' && fi.stops && fi.stops[0]) bg = colorDe(fi.stops[0].color);
  let fc = colorDe(fo.color);
  if (fc === '#000000') fc = undefined;
  const vora = (b) => (b && b.style ? b.style + (b.color && colorDe(b.color) ? ' ' + colorDe(b.color) : '') : undefined);
  return estil({
    b: fo.bold || undefined, i: fo.italic || undefined, u: fo.underline ? 1 : undefined, st: fo.strike || undefined,
    fs: fo.size && fo.size !== 11 ? fo.size : undefined, fn: fo.name && !/^(Calibri|Aptos( Narrow)?)$/i.test(fo.name) ? fo.name : undefined,
    fc, bg: bg && bg !== '#FFFFFF' ? bg : undefined,
    h: al.horizontal && al.horizontal !== 'general' ? al.horizontal : undefined,
    va: al.vertical && al.vertical !== 'bottom' ? al.vertical : undefined, wr: al.wrapText || undefined, ind: al.indent || undefined,
    bt: vora(bo.top), bb: vora(bo.bottom), bl: vora(bo.left), br: vora(bo.right),
  });
}

// ---------- ESCRIURE ----------
export const FORMATS_DESA = ['xlsx', 'xlsm', 'xlsb', 'xls', 'ods', 'csv', 'html'];

/** Retorna Uint8Array. tipus: xlsx | xlsm | xlsb | xls | ods | fods | csv | txt | html */
export async function escriu(ll, tipus, carregaExcelJS, { sepDecimalComa = false, extres = null } = {}) {
  if (tipus === 'xlsx' || tipus === 'xltx') {
    try { return await escriuExcelJS(await carregaExcelJS(), ll, extres ? await extres() : null); } catch (e) { console.warn('ExcelJS no ha pogut desar, provo SheetJS', e); }
  }
  const X = window.XLSX;
  if (tipus === 'csv' || tipus === 'txt') {
    const f = ll.fulls[ll.actiu];
    const sep = tipus === 'txt' ? '\t' : sepDecimalComa ? ';' : ',';
    const txt = '﻿' + csvDe(f, sep, sepDecimalComa);
    return new TextEncoder().encode(txt);
  }
  const wb = aSheetJS(ll);
  if (ll.vba && (tipus === 'xlsm' || tipus === 'xlsb')) wb.vbaraw = ll.vba;
  const bookType = tipus === 'xls' ? 'biff8' : tipus;
  const out = X.write(wb, { bookType, type: 'array', compression: true, bookVBA: !!wb.vbaraw, cellStyles: true });
  return out instanceof Uint8Array ? out : new Uint8Array(out);
}

function valorPerDesar(f, k, cel) {
  if (!cel.f) return cel.v;
  const v = f.calc.has(k) ? f.calc.get(k) : cel.v;
  return v instanceof Codi ? v.text : v;
}

function aSheetJS(ll) {
  const X = window.XLSX;
  const wb = X.utils.book_new();
  wb.Workbook = { Sheets: [], WBProps: {} };
  for (const f of ll.fulls) {
    const ws = {};
    for (const [k, cel] of f.cel) {
      const r = Math.floor(k / MAXC), c = k % MAXC;
      const v = valorPerDesar(f, k, cel);
      const x = {};
      if (esErr(v)) { x.t = 'e'; x.v = ({ '#NULL!': 0, '#DIV/0!': 7, '#VALUE!': 15, '#REF!': 23, '#NAME?': 29, '#NUM!': 36, '#N/A': 42 })[v.c] ?? 42; x.w = v.c; }
      else if (typeof v === 'number') { x.t = 'n'; x.v = v; }
      else if (typeof v === 'boolean') { x.t = 'b'; x.v = v; }
      else if (v === null || v === undefined || v === '') { if (!cel.f) { if (!cel.s) continue; x.t = 'z'; } else { x.t = 's'; x.v = ''; } }
      else { x.t = 's'; x.v = String(v); }
      if (cel.f) x.f = cel.f;
      if (cel.z) x.z = cel.z;
      if (cel.l) x.l = { Target: cel.l };
      if (cel.s && cel.s.bg) x.s = { patternType: 'solid', fgColor: { rgb: cel.s.bg.slice(1) } };
      ws[adreca(r, c)] = x;
    }
    ws['!ref'] = 'A1:' + adreca(Math.max(0, f.ext.r), Math.max(0, f.ext.c));
    if (f.fusions.length) ws['!merges'] = f.fusions.map((m) => ({ s: { r: m.r1, c: m.c1 }, e: { r: m.r2, c: m.c2 } }));
    if (f.cols.size) { const cols = []; for (const [c, px] of f.cols) cols[c] = px === 0 ? { hidden: true } : { wpx: px }; ws['!cols'] = cols; }
    if (f.files.size) { const rows = []; for (const [r, px] of f.files) rows[r] = px === 0 ? { hidden: true } : { hpx: px }; ws['!rows'] = rows; }
    X.utils.book_append_sheet(wb, ws, f.nom.slice(0, 31));
    wb.Workbook.Sheets.push({ name: f.nom.slice(0, 31), Hidden: f.amagat ? 1 : 0 });
  }
  return wb;
}

function argb(hex) { return hex ? { argb: 'FF' + hex.replace('#', '').toUpperCase() } : undefined; }
async function escriuExcelJS(ExcelJS, ll, extres) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Xoriguer Excel';
  wb.created = new Date();
  for (const f of ll.fulls) {
    const ws = wb.addWorksheet(f.nom.slice(0, 31), {
      state: f.amagat ? 'hidden' : 'visible',
      views: f.fixa.r || f.fixa.c ? [{ state: 'frozen', xSplit: f.fixa.c, ySplit: f.fixa.r }] : [],
    });
    for (const [c, px] of f.cols) { const col = ws.getColumn(c + 1); if (px === 0) col.hidden = true; else col.width = Math.max(0.5, (px - 5) / 7); }
    for (const [r, px] of f.files) { const row = ws.getRow(r + 1); if (px === 0) row.hidden = true; else row.height = px * 0.75; }
    for (const [k, cel] of f.cel) {
      const r = Math.floor(k / MAXC), c = k % MAXC;
      const cell = ws.getRow(r + 1).getCell(c + 1);
      const v = valorPerDesar(f, k, cel);
      const val = esErr(v) ? { error: v.c } : v === undefined ? null : v;
      if (cel.f) cell.value = { formula: cel.f, result: val ?? undefined };
      else if (cel.l && val !== null) cell.value = { text: String(val), hyperlink: cel.l };
      else cell.value = val;
      if (cel.z) cell.numFmt = cel.z;
      const s = cel.s;
      if (s) {
        if (s.b || s.i || s.u || s.st || s.fc || s.fs || s.fn) cell.font = { bold: !!s.b, italic: !!s.i, underline: !!s.u, strike: !!s.st, color: argb(s.fc), size: s.fs || 11, name: s.fn || 'Calibri' };
        if (s.bg) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: argb(s.bg) };
        if (s.h || s.va || s.wr || s.ind) cell.alignment = { horizontal: s.h, vertical: s.va, wrapText: !!s.wr, indent: s.ind };
        if (s.bt || s.bb || s.bl || s.br) {
          const b = (x) => { if (!x) return undefined; const [style, col] = x.split(' '); return { style, color: col ? argb(col) : undefined }; };
          cell.border = { top: b(s.bt), bottom: b(s.bb), left: b(s.bl), right: b(s.br) };
        }
      }
    }
    for (const m of f.fusions) { try { ws.mergeCells(m.r1 + 1, m.c1 + 1, m.r2 + 1, m.c2 + 1); } catch { /* res */ } }
    // files amagades pel filtre i el filtre mateix
    for (const r of f._ocultes || []) ws.getRow(r + 1).hidden = true;
    if (f.filtre) { try { ws.autoFilter = adreca(f.filtre.r1, f.filtre.c1) + ':' + adreca(f.filtre.r2, f.filtre.c2); } catch { /* res */ } }
    const generades = (extres && extres.generades[f.nom]) || [];
    for (const im of [...(f.imatges || []), ...generades]) {
      try {
        const id = wb.addImage({ buffer: im.dades, extension: im.ext === 'jpg' ? 'jpeg' : im.ext });
        ws.addImage(id, im.br ? { tl: { col: im.tl.c, row: im.tl.r }, br: { col: im.br.c, row: im.br.r } }
          : { tl: { col: im.tl.c, row: im.tl.r }, ext: { width: im.mida.w, height: im.mida.h } });
      } catch (e) { console.warn('imatge', e); }
    }
  }
  if (extres && extres.meta) {
    const ws = wb.addWorksheet(FULL_META, { state: 'veryHidden' });
    const t = JSON.stringify(extres.meta);
    for (let i = 0, r = 1; i < t.length; i += 30000, r++) ws.getCell(r, 1).value = t.slice(i, i + 30000);
  }
  wb.views = [{ activeTab: ll.actiu, firstSheet: 0, visibility: 'visible' }];
  const buf = await wb.xlsx.writeBuffer();
  return new Uint8Array(buf);
}

/** Text d'una cel·la tal com es mostra (per a CSV i porta-retalls). */
export function csvDe(f, sep, decimalComa, rang) {
  const r1 = rang ? rang.r1 : 0, c1 = rang ? rang.c1 : 0, r2 = rang ? rang.r2 : f.ext.r, c2 = rang ? rang.c2 : f.ext.c;
  const out = [];
  for (let r = r1; r <= r2; r++) {
    const fila = [];
    for (let c = c1; c <= c2; c++) {
      const k = r * MAXC + c, cel = f.cel.get(k);
      let v = cel ? valorPerDesar(f, k, cel) : '';
      if (esErr(v)) v = v.c;
      else if (typeof v === 'number') { v = String(+v.toPrecision(15)); if (decimalComa) v = v.replace('.', ','); }
      else if (typeof v === 'boolean') v = v ? 'TRUE' : 'FALSE';
      else v = v == null ? '' : String(v);
      if (v.includes(sep) || v.includes('"') || v.includes('\n')) v = '"' + v.replace(/"/g, '""') + '"';
      fila.push(v);
    }
    out.push(fila.join(sep));
  }
  return out.join('\r\n');
}
