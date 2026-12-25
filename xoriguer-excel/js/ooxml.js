// Detalls de format dels .xlsx de l'Excel de Microsoft que ExcelJS no dona bé: llegits directament de l'XML del fitxer.
//  - el tema de colors del fitxer (l'Office 2023 té uns altres colors que el de 2013)
//  - les «taules» (Dar formato como tabla): estil integrat o formats propis (dxf) de capçalera, dades i columnes
//  - els formats condicionals (valor, fórmula, text, buides, duplicats, escales de color, barres de dades)
//  - l'amplada i l'alçada per defecte, la graella amagada i el zoom de cada full
// Tot es converteix a estils de l'app ({b, i, u, st, fc, bg, bt, bb, bl, br}).

const TEMA_2013 = ['FFFFFF', '000000', 'E7E6E6', '44546A', '4472C4', 'ED7D31', 'A5A5A5', 'FFC000', '5B9BD5', '70AD47'];
const INDEXATS = ['000000', 'FFFFFF', 'FF0000', '00FF00', '0000FF', 'FFFF00', 'FF00FF', '00FFFF', '000000', 'FFFFFF', 'FF0000', '00FF00', '0000FF', 'FFFF00', 'FF00FF', '00FFFF',
  '800000', '008000', '000080', '808000', '800080', '008080', 'C0C0C0', '808080', '9999FF', '993366', 'FFFFCC', 'CCFFFF', '660066', 'FF8080', '0066CC', 'CCCCFF',
  '000080', 'FF00FF', 'FFFF00', '00FFFF', '800080', '800000', '008080', '0000FF', '00CCFF', 'CCFFFF', 'CCFFCC', 'FFFF99', '99CCFF', 'FF99CC', 'CC99FF', 'FFCC99',
  '3366FF', '33CCCC', '99CC00', 'FFCC00', 'FF9900', 'FF6600', '666699', '969696', '003366', '339966', '003300', '333300', '993300', '993366', '333399', '333333'];

let TEMA = TEMA_2013.slice();
export const tema = () => TEMA;
export function posaTema(t) { TEMA = t && t.length >= 10 ? t : TEMA_2013.slice(); }

export function tint(hex, t) {
  if (!t) return hex;
  const c = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)).map((x) => Math.round(t > 0 ? x + (255 - x) * t : x * (1 + t)));
  return c.map((x) => Math.max(0, Math.min(255, x)).toString(16).padStart(2, '0')).join('').toUpperCase();
}
/** Color d'ExcelJS o de l'XML ({argb | rgb | theme | indexed, tint}) -> '#RRGGBB' o undefined. */
export function colorDe(c) {
  if (!c) return undefined;
  let h;
  if (c.argb) h = String(c.argb).slice(-6);
  else if (c.rgb) h = String(c.rgb).slice(-6);
  else if (c.theme !== undefined && c.theme !== null && c.theme !== '') h = TEMA[+c.theme];
  else if (c.indexed !== undefined && c.indexed !== null && c.indexed !== '') h = +c.indexed === 64 ? undefined : INDEXATS[+c.indexed];
  if (!h || !/^[0-9a-f]{6}$/i.test(h)) return undefined;
  return '#' + tint(h, +c.tint || 0).toUpperCase();
}

// ---------- lectura del zip ----------
const els = (el, nom) => (el ? [...el.getElementsByTagNameNS('*', nom)] : []);
const el1 = (el, nom) => els(el, nom)[0] || null;
const fills = (el, nom) => (el ? [...el.children].filter((x) => x.localName === nom) : []);
const atr = (el, a) => (el ? el.getAttribute(a) : null);
function colorXml(el) {
  if (!el) return undefined;
  return colorDe({ rgb: atr(el, 'rgb') || undefined, theme: atr(el, 'theme') ?? undefined, indexed: atr(el, 'indexed') ?? undefined, tint: atr(el, 'tint') || 0 });
}
function camiRel(base, target) {
  if (target.startsWith('/')) return target.slice(1);
  const parts = base.split('/'); parts.pop();
  for (const p of target.split('/')) { if (p === '..') parts.pop(); else if (p !== '.') parts.push(p); }
  return parts.join('/');
}
function rels(llegeixXml, cami) {
  const d = cami.split('/'); const nom = d.pop();
  const x = llegeixXml([...d, '_rels', nom + '.rels'].join('/'));
  const out = {};
  for (const r of els(x, 'Relationship')) out[atr(r, 'Id')] = { target: camiRel(cami, atr(r, 'Target')), type: atr(r, 'Type') || '' };
  return out;
}
function rang(ref) {
  const m = /^\$?([A-Z]+)\$?(\d+)(?::\$?([A-Z]+)\$?(\d+))?$/i.exec(String(ref || '').trim());
  if (!m) return null;
  const col = (x) => [...x.toUpperCase()].reduce((s, ch) => s * 26 + ch.charCodeAt(0) - 64, 0) - 1;
  const r1 = +m[2] - 1, c1 = col(m[1]), r2 = m[4] ? +m[4] - 1 : r1, c2 = m[3] ? col(m[3]) : c1;
  return { r1: Math.min(r1, r2), c1: Math.min(c1, c2), r2: Math.max(r1, r2), c2: Math.max(c1, c2) };
}

// ---------- estils diferencials (dxf) ----------
function dxfDe(el) {
  if (!el) return null;
  const s = {};
  const fo = el1(el, 'font');
  if (fo) {
    const b = el1(fo, 'b'), i = el1(fo, 'i'), u = el1(fo, 'u'), st = el1(fo, 'strike');
    if (b) s.b = atr(b, 'val') !== '0' && atr(b, 'val') !== 'false' ? true : undefined;
    if (i) s.i = atr(i, 'val') !== '0' && atr(i, 'val') !== 'false' ? true : undefined;
    if (u && atr(u, 'val') !== 'none') s.u = 1;
    if (st && atr(st, 'val') !== '0') s.st = true;
    const c = colorXml(el1(fo, 'color'));
    if (c) s.fc = c;
  }
  const nf = el1(el, 'numFmt');
  if (nf && atr(nf, 'formatCode')) s.z = atr(nf, 'formatCode');
  const pf = el1(el, 'patternFill');
  if (pf && atr(pf, 'patternType') !== 'none') {
    // als dxf el color de fons sol anar a bgColor; si el patró és sòlid sense bgColor, a fgColor
    const bg = colorXml(el1(pf, 'bgColor')) || colorXml(el1(pf, 'fgColor'));
    if (bg) s.bg = bg;
  }
  const gf = el1(el, 'gradientFill');
  if (gf) { const c = colorXml(el1(el1(gf, 'stop'), 'color')); if (c) s.bg = c; }
  const bo = el1(el, 'border');
  if (bo) for (const [k, n] of [['bt', 'top'], ['bb', 'bottom'], ['bl', 'left'], ['br', 'right']]) {
    const x = fills(bo, n)[0];
    const estil = atr(x, 'style');
    if (estil) s[k] = estil + (colorXml(el1(x, 'color')) ? ' ' + colorXml(el1(x, 'color')) : '');
  }
  for (const k of Object.keys(s)) if (s[k] === undefined) delete s[k];
  return Object.keys(s).length ? s : null;
}

// ---------- estils de taula integrats (aproximació fidel dels de l'Office) ----------
/** Colors d'un estil «TableStyleMedium2» etc. Torna {cap, total, banda, vora, primeraCol, ultimaCol}. */
export function estilTaulaIntegrat(nom) {
  const m = /^TableStyle(Light|Medium|Dark)(\d+)$/i.exec(nom || '');
  if (!m) return null;
  const tipus = m[1].toLowerCase(), n = +m[2];
  const k = (n - 1) % 7;                  // 0 = gris/negre, 1..6 = accent 1..6
  const grup = Math.floor((n - 1) / 7);
  const acc = k === 0 ? '000000' : TEMA[3 + k];
  const A = (t) => '#' + tint(acc, t);
  const gris = (t) => '#' + tint('000000', t);
  const ac = (t) => (k === 0 ? gris(t) : A(t));
  const BL = '#FFFFFF';
  const r = { cap: {}, total: {}, banda: null, vora: null, horitzontals: null };
  if (tipus === 'light') {
    if (grup === 0) { r.cap = { b: true, bb: 'thin ' + ac(0), bt: 'thin ' + ac(0) }; r.banda = { bg: ac(k === 0 ? 0.85 : 0.8) }; r.total = { b: true, bt: 'thin ' + ac(0), bb: 'thin ' + ac(0) }; r.voraBaix = 'thin ' + ac(0); }
    else if (grup === 1) { r.cap = { b: true, bg: ac(0), fc: BL }; r.vora = 'thin ' + ac(0); r.total = { b: true, bt: 'double ' + ac(0) }; r.horitzontals = 'thin ' + ac(0); }
    else { r.cap = { b: true, bb: 'thin ' + ac(0) }; r.vora = 'thin ' + ac(0); r.banda = { bg: ac(0.8) }; r.total = { b: true, bt: 'double ' + ac(0) }; r.interiors = 'thin ' + ac(0); }
  } else if (tipus === 'medium') {
    if (grup === 0) { r.cap = { b: true, bg: ac(0), fc: BL }; r.banda = { bg: ac(k === 0 ? 0.85 : 0.8) }; r.horitzontals = 'thin ' + ac(0.4); r.total = { b: true, bt: 'double ' + ac(0) }; }
    else if (grup === 1) { r.cap = { b: true, bg: '#000000', fc: BL }; r.banda = { bg: ac(k === 0 ? 0.65 : 0.6) }; r.banda2 = { bg: ac(k === 0 ? 0.85 : 0.8) }; r.horitzontals = 'thin #FFFFFF'; r.total = { b: true, bg: ac(k === 0 ? 0.85 : 0.8), bt: 'double #000000' }; }
    else if (grup === 2) { r.cap = { b: true, bg: ac(0), fc: BL }; r.banda = { bg: gris(0.85) }; r.banda2 = { bg: gris(0.95) }; r.total = { b: true, bt: 'double #000000' }; }
    else { r.cap = { b: true, bg: ac(k === 0 ? 0.5 : 0.4) }; r.banda = { bg: ac(k === 0 ? 0.75 : 0.6) }; r.banda2 = { bg: ac(k === 0 ? 0.85 : 0.8) }; r.vora = 'thin ' + ac(0); r.total = { b: true, bt: 'double ' + ac(0) }; }
  } else {
    if (k <= 6 && n <= 7) { r.cap = { b: true, bg: '#000000', fc: BL }; r.banda = { bg: k === 0 ? gris(0.25) : '#' + tint(acc, -0.25), fc: BL }; r.banda2 = { bg: k === 0 ? gris(0.35) : '#' + tint(acc, -0.5), fc: BL }; r.total = { b: true, bg: '#000000', fc: BL }; }
    else { r.cap = { b: true, bg: '#000000', fc: BL }; r.banda = { bg: gris(0.75) }; r.banda2 = { bg: gris(0.85) }; r.total = { b: true, bt: 'double #000000' }; }
  }
  return r;
}

// ---------- formats condicionals ----------
function regleDe(el, dxfs) {
  const r = { tipus: atr(el, 'type'), prioritat: +(atr(el, 'priority') || 99), op: atr(el, 'operator') || null, atura: atr(el, 'stopIfTrue') === '1',
    formules: els(el, 'formula').map((x) => x.textContent), text: atr(el, 'text'), dxf: atr(el, 'dxfId') !== null ? +atr(el, 'dxfId') : null };
  r.estil = r.dxf !== null ? dxfs[r.dxf] || null : null;
  for (const a of ['rank', 'percent', 'bottom', 'aboveAverage', 'equalAverage', 'stdDev', 'timePeriod']) if (atr(el, a) !== null) r[a] = atr(el, a);
  const cs = el1(el, 'colorScale');
  if (cs) r.escala = { punts: els(cs, 'cfvo').map((x) => ({ t: atr(x, 'type'), v: atr(x, 'val') })), colors: els(cs, 'color').map(colorXml) };
  const db = el1(el, 'dataBar');
  if (db) r.barra = { punts: els(db, 'cfvo').map((x) => ({ t: atr(x, 'type'), v: atr(x, 'val') })), color: colorXml(el1(db, 'color')) || '#638EC6' };
  return r;
}

/**
 * Llegeix els detalls de format d'un .xlsx. Torna null si no es pot.
 * {tema, fontDef: {nom, mida}, fulls: {nom: {ampleDef, altDef, senseGraella, zoom, taules: [...], condicionals: [...]}}}
 */
export function llegeixExtres(bytes) {
  const X = window.XLSX;
  if (!X || !X.CFB) return null;
  let cfb;
  try { cfb = X.CFB.read(bytes, { type: 'array' }); } catch { return null; }
  const llegeixText = (p) => { const e = X.CFB.find(cfb, '/' + p) || X.CFB.find(cfb, p); return e && e.content ? new TextDecoder('utf-8').decode(e.content) : null; };
  const llegeixXml = (p) => { const t = llegeixText(p); return t ? new DOMParser().parseFromString(t, 'application/xml') : null; };
  const out = { tema: null, fontDef: null, fulls: {} };
  const relWb = rels(llegeixXml, 'xl/workbook.xml');
  // tema
  const temaRel = Object.values(relWb).find((x) => /\/theme$/.test(x.type));
  const temaXml = llegeixXml(temaRel ? temaRel.target : 'xl/theme/theme1.xml');
  const esq = el1(temaXml, 'clrScheme');
  if (esq) {
    const c = (n) => { const e = fills(esq, n)[0]; const s = el1(e, 'srgbClr'), y = el1(e, 'sysClr'); return (atr(s, 'val') || atr(y, 'lastClr') || '').toUpperCase(); };
    const t = [c('lt1'), c('dk1'), c('lt2'), c('dk2'), c('accent1'), c('accent2'), c('accent3'), c('accent4'), c('accent5'), c('accent6')];
    if (t.every((x) => /^[0-9A-F]{6}$/.test(x))) out.tema = t;
  }
  posaTema(out.tema);
  // estils: font per defecte i dxf
  const estilsRel = Object.values(relWb).find((x) => /\/styles$/.test(x.type));
  const st = llegeixXml(estilsRel ? estilsRel.target : 'xl/styles.xml');
  const f0 = el1(el1(st, 'fonts'), 'font');
  if (f0) out.fontDef = { nom: atr(el1(f0, 'name'), 'val'), mida: +atr(el1(f0, 'sz'), 'val') || 11 };
  const dxfs = els(el1(st, 'dxfs'), 'dxf').map(dxfDe);
  // fulls
  const wbXml = llegeixXml('xl/workbook.xml');
  for (const sh of els(wbXml, 'sheet')) {
    const nom = atr(sh, 'name');
    const rid = sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || atr(sh, 'r:id');
    const cami = relWb[rid] && relWb[rid].target;
    if (!cami) continue;
    const x = llegeixXml(cami);
    if (!x) continue;
    const info = { taules: [], condicionals: [] };
    const fp = el1(x, 'sheetFormatPr');
    if (fp) {
      const dw = atr(fp, 'defaultColWidth'), bw = atr(fp, 'baseColWidth'), dh = atr(fp, 'defaultRowHeight');
      if (dw) info.ampleDef = Math.round(+dw * 7 + 5);
      else if (bw) info.ampleDef = Math.round((+bw + 0.71) * 7 + 5);
      if (dh && +dh > 0) info.altDef = Math.round((+dh * 4) / 3);
    }
    const sv = el1(x, 'sheetView');
    if (sv) {
      if (atr(sv, 'showGridLines') === '0' || atr(sv, 'showGridLines') === 'false') info.senseGraella = true;
      const z = +atr(sv, 'zoomScale');
      if (z && z !== 100) info.zoom = z / 100;
    }
    // formats condicionals
    for (const cf of els(x, 'conditionalFormatting')) {
      const rangs = (atr(cf, 'sqref') || '').split(/\s+/).map(rang).filter(Boolean);
      if (!rangs.length) continue;
      const regles = els(cf, 'cfRule').map((r) => regleDe(r, dxfs)).filter((r) => r.tipus);
      if (regles.length) info.condicionals.push({ rangs, regles });
    }
    // taules i notes
    const rs = rels(llegeixXml, cami);
    const cm = Object.values(rs).find((x) => /\/comments$/.test(x.type));
    if (cm) {
      const cx = llegeixXml(cm.target);
      info.notes = {};
      for (const c of els(cx, 'comment')) {
        const t = els(c, 't').map((x) => x.textContent).join('').trim();
        if (t) info.notes[atr(c, 'ref')] = t;
      }
    }
    for (const tp of els(x, 'tablePart')) {
      const id = tp.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || atr(tp, 'r:id');
      const tx = rs[id] && llegeixXml(rs[id].target);
      const t = el1(tx, 'table');
      if (!t) continue;
      const q = rang(atr(t, 'ref'));
      if (!q) continue;
      const si = el1(t, 'tableStyleInfo');
      const d = (a) => (atr(t, a) !== null ? dxfs[+atr(t, a)] || null : null);
      out.fulls[nom] = out.fulls[nom] || info;
      info.taules.push({
        nom: atr(t, 'displayName') || atr(t, 'name'), ...q,
        cap: atr(t, 'headerRowCount') === '0' ? 0 : 1, total: +(atr(t, 'totalsRowCount') || 0),
        estil: atr(si, 'name') || null, bandes: atr(si, 'showRowStripes') === '1', bandesCol: atr(si, 'showColumnStripes') === '1',
        primeraCol: atr(si, 'showFirstColumn') === '1', ultimaCol: atr(si, 'showLastColumn') === '1',
        dxfCap: d('headerRowDxfId'), dxfDades: d('dataDxfId'), dxfTotal: d('totalsRowDxfId'),
        voraCap: d('headerRowBorderDxfId'), voraTaula: d('tableBorderDxfId'),
        columnes: els(t, 'tableColumn').map((c) => ({ nom: atr(c, 'name'), dxf: atr(c, 'dataDxfId') !== null ? dxfs[+atr(c, 'dataDxfId')] || null : null })),
        filtre: !!el1(t, 'autoFilter'),
      });
    }
    out.fulls[nom] = info;
  }
  return out;
}

/** Còpia del fitxer sense notes antigues (VML) ni taules: ExcelJS es penja amb algunes. Les llegeix llegeixExtres. */
export function senseNotes(bytes) {
  const X = window.XLSX;
  const cfb = X.CFB.read(bytes, { type: 'array' });
  const treure = [];
  for (const p of cfb.FullPaths) {
    const rel = p.replace(/^Root Entry\//, '');
    if (/^xl\/(comments[^/]*\.xml|comments\/.*|drawings\/[^/]*\.vml|drawings\/vmlDrawing[^/]*|tables\/.*)$/i.test(rel)) treure.push(rel);
  }
  for (const p of cfb.FullPaths) {
    const rel = p.replace(/^Root Entry\//, '');
    const e = X.CFB.find(cfb, '/' + rel);
    if (!e || !e.content || !e.content.length) continue;
    if (/^xl\/worksheets\/_rels\/.*\.rels$/i.test(rel)) {
      const t = new TextDecoder().decode(e.content).replace(/<Relationship [^>]*Type="[^"]*\/(comments|vmlDrawing|table)"[^>]*\/>/g, '');
      X.CFB.utils.cfb_add(cfb, '/' + rel, new TextEncoder().encode(t));
    } else if (/^xl\/worksheets\/[^/]*\.xml$/i.test(rel)) {
      const t = new TextDecoder().decode(e.content).replace(/<legacyDrawing [^>]*\/>/g, '').replace(/<tableParts[\s\S]*?<\/tableParts>|<tableParts[^>]*\/>/g, '');
      X.CFB.utils.cfb_add(cfb, '/' + rel, new TextEncoder().encode(t));
    }
  }
  for (const r of treure) { try { X.CFB.utils.cfb_del(cfb, '/' + r); } catch { /* res */ } }
  const out = X.CFB.write(cfb, { fileType: 'zip', type: 'array' });
  return out instanceof Uint8Array ? out : new Uint8Array(out);
}
