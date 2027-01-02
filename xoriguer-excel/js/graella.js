// La graella: dibuix amb <canvas> (només el que es veu, per anar molt ràpid amb fulls enormes),
// selecció amb ratolí, teclat i dit, edició damunt de la cel·la, nansa d'omplir i redimensionar columnes/files.
import { S, full } from './estat.js';
import { MAXR, MAXC, adreca, nomCol, esErr, Codi } from './formules.js';
import { AMPLE, ALT } from './fitxers.js';
import { $ } from './util.js';
import { pintaCodi } from './codis.js';
import { pintaGrafic } from './grafics.js';
import { efectiu } from './estils.js';

const HC = 24;                 // alçada de la capçalera de columnes
let HR = 44;                   // amplada de la capçalera de files (depèn dels dígits)
const PAPER = '#FFFFFF', GRAELLA = '#E2E5EA';
// capçaleres de files i columnes: segueixen l'estil (blau pissarra o grafit)
let VORA_CAP, CAP_FONS, CAP_SEL, CAP_TOT, CAP_TEXT, CAP_TEXT_SEL;
function colorsCap() {
  [VORA_CAP, CAP_FONS, CAP_SEL, CAP_TOT, CAP_TEXT, CAP_TEXT_SEL] = typeof document !== 'undefined' && document.documentElement.dataset.tema === 'grafit'
    ? ['#535B64', '#31373E', '#4A525B', '#5C656F', '#C3C9CF', '#F5B26B']
    : ['#41506A', '#27354A', '#3A4B66', '#4A5D7E', '#B9B2A5', '#FFA82E'];
}
colorsCap();
if (typeof window !== 'undefined') window.addEventListener('xoriguer-tema', () => { colorsCap(); window.dispatchEvent(new Event('resize')); });
const SEL_FONS = 'rgba(255,168,46,0.13)', SEL_VORA = '#F2650F';
const FONT = 'Calibri, Carlito, "Segoe UI", Roboto, Arial, sans-serif';

let cv, ctx, sc, mida, editor, nansa, caixa;
let CB = {};
let pendent = false;
let vw = 0, vh = 0, dpr = 1;
let fmtCau = new Map();

// ---------- eixos (posicions amb mides variables) ----------
class Eix {
  constructor(m, def) {
    this.m = m; this.def = def;
    this.k = [...m.keys()].sort((a, b) => a - b);
    this.acc = []; let s = 0;
    for (const k of this.k) { this.acc.push(s); s += m.get(k) - def; }
    this.tot = s;
  }
  mida(i) { const v = this.m.get(i); return v === undefined ? this.def : v; }
  pos(i) {
    let lo = 0, hi = this.k.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (this.k[m] < i) lo = m + 1; else hi = m; }
    return i * this.def + (lo < this.k.length ? this.acc[lo] : this.tot);
  }
  index(px, max) {
    if (px <= 0) return 0;
    let lo = 0, hi = max - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (this.pos(m) <= px) lo = m; else hi = m - 1; }
    return lo;
  }
}
/** Alçades de les files, amb les amagades pel filtre a 0. */
function mapaFiles(f) {
  if (!f._ocultes || !f._ocultes.size) return f.files;
  if (!f._mf || f._mf.base !== f.files || f._mf.oc !== f._ocultes) {
    const m = new Map(f.files); for (const r of f._ocultes) m.set(r, 0);
    f._mf = { base: f.files, oc: f._ocultes, m };
  }
  return f._mf.m;
}
export function eixos(f = full()) {
  if (!f._ec || f._ec.m !== f.cols) f._ec = new Eix(f.cols, f.ampleDef || AMPLE);
  const mf = mapaFiles(f);
  if (!f._ef || f._ef.m !== mf) f._ef = new Eix(mf, f.altDef || ALT);
  return [f._ec, f._ef];
}
export function invalidaEixos(f = full()) { f._ec = null; f._ef = null; f._mf = null; }

// ---------- geometria de pantalla ----------
function geo() {
  const f = full(), [EC, EF] = eixos(f), z = S.z;
  const Fc = f.fixa.c, Fr = f.fixa.r;
  const FW = EC.pos(Fc) * z, FH = EF.pos(Fr) * z;
  return { f, EC, EF, z, Fc, Fr, FW, FH, sx: sc.scrollLeft, sy: sc.scrollTop, HR, HC, vw, vh };
}
function xCol(g, c) { return c < g.Fc ? g.HR + g.EC.pos(c) * g.z : g.HR + g.FW + (g.EC.pos(c) - g.EC.pos(g.Fc)) * g.z - g.sx; }
function yFila(g, r) { return r < g.Fr ? g.HC + g.EF.pos(r) * g.z : g.HC + g.FH + (g.EF.pos(r) - g.EF.pos(g.Fr)) * g.z - g.sy; }
function colA(g, x) {
  if (x < HR + g.FW) return g.EC.index(Math.max(0, x - HR) / g.z, MAXC);
  return g.EC.index(g.EC.pos(g.Fc) + (x - HR - g.FW + g.sx) / g.z, MAXC);
}
function filaA(g, y) {
  if (y < HC + g.FH) return g.EF.index(Math.max(0, y - HC) / g.z, MAXR);
  return g.EF.index(g.EF.pos(g.Fr) + (y - HC - g.FH + g.sy) / g.z, MAXR);
}
/** Rectangle en pantalla d'una cel·la (o de la combinació que la conté). */
export function rectCel(r, c, g = geo()) {
  const m = fusioDe(g.f, r, c);
  const r1 = m ? m.r1 : r, c1 = m ? m.c1 : c, r2 = m ? m.r2 : r, c2 = m ? m.c2 : c;
  const x = xCol(g, c1), y = yFila(g, r1);
  return { x, y, w: xCol(g, c2 + 1) - x, h: yFila(g, r2 + 1) - y, r1, c1, r2, c2 };
}
export function fusioDe(f, r, c) {
  for (const m of f.fusions) if (r >= m.r1 && r <= m.r2 && c >= m.c1 && c <= m.c2) return m;
  return null;
}
/** Amplia un rang perquè contingui sencers els rangs combinats que toca. */
export function ampliaAmbFusions(s) {
  const f = full(); let canvi = true;
  while (canvi) {
    canvi = false;
    for (const m of f.fusions) {
      if (m.r2 < s.r1 || m.r1 > s.r2 || m.c2 < s.c1 || m.c1 > s.c2) continue;
      if (m.r1 < s.r1) { s.r1 = m.r1; canvi = true; } if (m.c1 < s.c1) { s.c1 = m.c1; canvi = true; }
      if (m.r2 > s.r2) { s.r2 = m.r2; canvi = true; } if (m.c2 > s.c2) { s.c2 = m.c2; canvi = true; }
    }
  }
  return s;
}

// ---------- text que es mostra ----------
const DEC_COMA = () => ['ca', 'es', 'fr'].includes(window.I18N?.llengua || 'ca');
export function valorCel(f, k, cel) {
  if (!cel.f) return cel.v;
  if (f.calc.has(k)) return f.calc.get(k);
  // fins que no es toca res, el resultat que porta el fitxer
  if (!S.ll.viu && cel.v !== null && cel.v !== undefined) return cel.v;
  return S.calc.valorDe(S.ll.fulls.indexOf(f), k, cel);
}
// formats integrats de l'Excel que depenen de l'idioma (ExcelJS els dona en format americà)
const LOCALS = { 'mm-dd-yy': 'data', 'm/d/yy': 'data', 'm/d/yy h:mm': 'datahora', 'mm-dd-yy h:mm': 'datahora' };
function zLocal(z) {
  const t = LOCALS[z];
  if (!t) return z;
  const en = (window.I18N?.llengua || 'ca') === 'en';
  return t === 'data' ? (en ? 'm/d/yyyy' : 'dd/mm/yyyy') : (en ? 'm/d/yyyy h:mm' : 'dd/mm/yyyy hh:mm');
}
// noms de mesos i dies: SheetJS els dona en anglès; es posen en l'idioma de l'app (com fa l'Excel amb el del sistema)
const EN_NOMS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December',
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
let nomsCau = null;
function nomsLocals(l) {
  if (nomsCau && nomsCau.l === l) return nomsCau;
  const m = new Map();
  try {
    const fm = (o) => new Intl.DateTimeFormat(l, { ...o, timeZone: 'UTC' });
    const ml = fm({ month: 'long' }), ms = fm({ month: 'short' }), dl = fm({ weekday: 'long' }), ds = fm({ weekday: 'short' });
    const net = (t) => t.replace(/\.$/, '');
    for (let i = 0; i < 12; i++) {
      const d = new Date(Date.UTC(2023, i, 15));
      m.set(EN_NOMS[i], ml.format(d)); m.set(EN_NOMS[i].slice(0, 3), net(ms.format(d)));
    }
    for (let i = 0; i < 7; i++) {
      const d = new Date(Date.UTC(2023, 0, 1 + i)); // 01/01/2023 és diumenge
      m.set(EN_NOMS[12 + i], dl.format(d)); m.set(EN_NOMS[12 + i].slice(0, 3), net(ds.format(d)));
    }
  } catch { /* sense Intl: en anglès */ }
  nomsCau = { l, m, re: new RegExp('\\b(' + [...m.keys()].sort((a, b) => b.length - a.length).join('|') + ')\\b', 'g') };
  return nomsCau;
}
function ambNoms(t, z) {
  const l = window.I18N?.llengua || 'ca';
  if (l === 'en' || !z) return t;
  const net = z.replace(/"[^"]*"|\\./g, '');
  if (!/m{3}|d{3}/i.test(net)) return t;
  const n = nomsLocals(l);
  return n.m.size ? t.replace(n.re, (x) => n.m.get(x) || x) : t;
}
export function formata(v, z) {
  z = zLocal(z);
  if (v === null || v === undefined || v === '') return '';
  if (esErr(v)) return v.c;
  if (v instanceof Codi) return v.text;
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (typeof v === 'number') {
    const clau = (z || 'G') + '|' + v + '|' + (window.I18N?.llengua || '');
    let t = fmtCau.get(clau);
    if (t === undefined) {
      const X = window.XLSX;
      try { t = X ? X.SSF.format(z || 'General', v) : String(v); } catch { t = String(+v.toPrecision(11)); }
      if (X && z && X.SSF.is_date(z)) t = ambNoms(t, z);
      else if (DEC_COMA()) t = t.replace(/[.,]/g, (ch) => (ch === '.' ? ',' : '.'));
      if (fmtCau.size > 50000) fmtCau.clear();
      fmtCau.set(clau, t);
    }
    return t;
  }
  if (z === '@' || !z) return String(v);
  try { return window.XLSX ? window.XLSX.SSF.format(z, String(v)) : String(v); } catch { return String(v); }
}
export function oblidaFormats() { fmtCau = new Map(); }
export function textCel(f, r, c) {
  const k = r * MAXC + c, cel = f.cel.get(k);
  if (!cel) return '';
  return formata(valorCel(f, k, cel), cel.z);
}

// ---------- fonts i imatges ----------
const fontsDemanades = new Set();
/** Les fonts web (codis de barres) es carreguen la primera vegada que surten: llavors es torna a dibuixar. */
function demanaFont(fn) {
  if (fontsDemanades.has(fn) || !document.fonts) return;
  fontsDemanades.add(fn);
  document.fonts.load(`20px "${fn}"`).then((l) => { if (l.length) dibuixa(); }).catch(() => {});
}
const imatgesCau = new WeakMap();
function imatgeDe(im) {
  let el = imatgesCau.get(im);
  if (!el) {
    el = new Image();
    el.onload = () => dibuixa();
    el.src = URL.createObjectURL(new Blob([im.dades], { type: 'image/' + (im.ext === 'jpg' ? 'jpeg' : im.ext) }));
    imatgesCau.set(im, el);
  }
  return el.complete && el.naturalWidth ? el : null;
}
export function rectObjecte(g, o) {
  const x = posX(g, o.tl.c), y = posY(g, o.tl.r);
  return { x, y, w: o.br ? posX(g, o.br.c) - x : o.mida.w * g.z, h: o.br ? posY(g, o.br.r) - y : o.mida.h * g.z };
}
function posX(g, cf) { const c = Math.floor(cf); return xCol(g, c) + (cf - c) * g.EC.mida(c) * g.z; }
function posY(g, rf) { const r = Math.floor(rf); return yFila(g, r) + (rf - r) * g.EF.mida(r) * g.z; }
function pintaImatges(g) {
  for (const im of g.f.imatges || []) {
    const el = imatgeDe(im); if (!el) continue;
    const x = posX(g, im.tl.c), y = posY(g, im.tl.r);
    const w = im.br ? posX(g, im.br.c) - x : im.mida.w * g.z, h = im.br ? posY(g, im.br.r) - y : im.mida.h * g.z;
    if (x > g.vw || y > g.vh || x + w < 0 || y + h < 0) continue;
    ctx.drawImage(el, x, y, w, h);
    if (!g.imprimint && S.grafSel && S.grafSel === im.id) {
      ctx.strokeStyle = SEL_VORA; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = SEL_VORA; ctx.fillRect(x + w - 7, y + h - 7, 12, 12);
    }
  }
}

/** Lletra base: la del llibre (si és «Aptos Narrow» i no hi és, l'Arial Narrow s'hi assembla). */
function fontBase() {
  const n = S.ll && S.ll.fontDef && S.ll.fontDef.nom;
  if (!n || /^calibri$/i.test(n)) return FONT;
  return `"${n}", ${/narrow/i.test(n) ? '"Arial Narrow", ' : ''}${FONT}`;
}

// ---------- dibuix ----------
export function dibuixa() {
  if (pendent) return;
  pendent = true;
  requestAnimationFrame(() => { pendent = false; pinta(); });
}

function midesLlenc() {
  const r = caixa.getBoundingClientRect();
  dpr = window.devicePixelRatio || 1;
  vw = Math.max(1, Math.round(r.width)); vh = Math.max(1, Math.round(r.height));
  if (cv.width !== Math.round(vw * dpr) || cv.height !== Math.round(vh * dpr)) {
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
    cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
  }
}

function actualitzaMida(g) {
  const f = g.f;
  const ultC = colA(g, vw), ultR = filaA(g, vh);
  const nc = Math.min(MAXC, Math.max(f.ext.c + 30, ultC + 12, f.fixa.c + 30));
  const nr = Math.min(MAXR, Math.max(f.ext.r + 80, ultR + 60, f.fixa.r + 80));
  const w = Math.ceil(HR + g.EC.pos(nc) * g.z), h = Math.ceil(HC + g.EF.pos(nr) * g.z);
  if (mida._w !== w) { mida.style.width = w + 'px'; mida._w = w; }
  if (mida._h !== h) { mida.style.height = h + 'px'; mida._h = h; }
}

function pinta() {
  if (!S.ll || !cv) return;
  midesLlenc();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  let g = geo();
  // amplada de la capçalera de files segons els dígits de la darrera fila visible
  const ultR = filaA(g, vh);
  ctx.font = `12px ${FONT}`;
  const nouHR = Math.max(40, Math.ceil(ctx.measureText(String(ultR + 1)).width) + 18);
  if (nouHR !== HR) { HR = nouHR; g = geo(); }
  g.vw = vw; g.vh = vh;
  actualitzaMida(g);
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, vw, vh);

  // regions: [files, columnes] fixes o amb desplaçament
  const filesFix = [], filesSc = [], colsFix = [], colsSc = [];
  for (let r = 0; r < g.Fr; r++) { const y = yFila(g, r), h = g.EF.mida(r) * g.z; if (h > 0) filesFix.push({ r, y, h }); }
  for (let c = 0; c < g.Fc; c++) { const x = xCol(g, c), w = g.EC.mida(c) * g.z; if (w > 0) colsFix.push({ c, x, w }); }
  for (let r = filaA(g, HC + g.FH); r < MAXR; r++) { const y = yFila(g, r); if (y > vh) break; const h = g.EF.mida(r) * g.z; if (h > 0) filesSc.push({ r, y, h }); }
  for (let c = colA(g, HR + g.FW); c < MAXC; c++) { const x = xCol(g, c); if (x > vw) break; const w = g.EC.mida(c) * g.z; if (w > 0) colsSc.push({ c, x, w }); }

  const zones = [
    [filesSc, colsSc, HR + g.FW, HC + g.FH, vw, vh],
    [filesSc, colsFix, HR, HC + g.FH, HR + g.FW, vh],
    [filesFix, colsSc, HR + g.FW, HC, vw, HC + g.FH],
    [filesFix, colsFix, HR, HC, HR + g.FW, HC + g.FH],
  ];
  for (const [fs, cs, x0, y0, x1, y1] of zones) {
    if (!fs.length || !cs.length || x1 <= x0 || y1 <= y0) continue;
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
    pintaZona(g, fs, cs);
    ctx.restore();
  }
  // separadors dels panells fixos
  ctx.fillStyle = '#7E8BA0';
  if (g.Fr) ctx.fillRect(0, HC + g.FH - 1, vw, 2);
  if (g.Fc) ctx.fillRect(HR + g.FW - 1, 0, 2, vh);
  pintaCapcaleres(g, [...colsFix, ...colsSc], [...filesFix, ...filesSc]);
  colocaNansa(g);
  if (S.ed) colocaEditor(g);
  CB.despresDibuix?.();
}

function pintaZona(g, fs, cs) {
  const f = g.f, z = g.z;
  const rMin = fs[0].r, rMax = fs[fs.length - 1].r, cMin = cs[0].c, cMax = cs[cs.length - 1].c;
  const xs = cs[0].x, xe = cs[cs.length - 1].x + cs[cs.length - 1].w, ys = fs[0].y, ye = fs[fs.length - 1].y + fs[fs.length - 1].h;
  const fus = f.fusions.filter((m) => !(m.r2 < rMin || m.r1 > rMax || m.c2 < cMin || m.c1 > cMax));
  const dinsFusio = fus.length ? (r, c) => { for (const m of fus) if (r >= m.r1 && r <= m.r2 && c >= m.c1 && c <= m.c2) return m; return null; } : () => null;

  // estil final de cada cel·la: taula + cel·la + formats condicionals (es calcula un sol cop per dibuix)
  const fi = S.ll.fulls.indexOf(f);
  const simple = !(f.taules && f.taules.length) && !(f.condicionals && f.condicionals.length);
  const memo = new Map();
  const EF = (r, c) => {
    const k = r * MAXC + c, cel = f.cel.get(k);
    if (simple) return cel && cel.s ? { s: cel.s, barra: null } : null;
    let e = memo.get(k);
    if (e === undefined) { e = efectiu(f, fi, r, c, cel, k); if (!e.s && !e.barra) e = null; memo.set(k, e); }
    return e;
  };
  const ST = (r, c) => { const e = EF(r, c); return (e && e.s) || null; };
  const fontBaseTxt = fontBase();
  const midaDef = (S.ll.fontDef && S.ll.fontDef.mida) || 11;

  // 1. fons de les cel·les (i barres de dades)
  for (const F of fs) for (const C of cs) {
    const e = EF(F.r, C.c);
    if (!e || dinsFusio(F.r, C.c)) continue;
    if (e.s && e.s.bg) { ctx.fillStyle = e.s.bg; ctx.fillRect(C.x, F.y, C.w, F.h); }
    if (e.barra && e.barra.pct > 0) {
      const g2 = ctx.createLinearGradient(C.x, 0, C.x + C.w, 0);
      g2.addColorStop(0, e.barra.color); g2.addColorStop(1, '#FFFFFF');
      ctx.fillStyle = g2; ctx.fillRect(C.x + 2, F.y + 2, Math.max(1, (C.w - 4) * e.barra.pct), F.h - 5);
    }
  }
  // 1b. diferències (comparar amb un altre fitxer)
  if (!g.imprimint && S.diff && S.diff.fi === S.ll.actiu) {
    ctx.fillStyle = 'rgba(255,214,0,.45)';
    for (const F of fs) for (const C of cs) if (S.diff.claus.has(F.r * MAXC + C.c)) ctx.fillRect(C.x, F.y, C.w, F.h);
  }
  // 2. línies de la graella (si el fitxer les té amagades, no es dibuixen, com a l'Excel)
  if (g.imprimint ? g.graella : !f.senseGraella) {
    ctx.fillStyle = g.imprimint ? '#C9CED6' : GRAELLA;
    for (const C of cs) ctx.fillRect(Math.round(C.x + C.w) - 1, ys, 1, ye - ys);
    for (const F of fs) ctx.fillRect(xs, Math.round(F.y + F.h) - 1, xe - xs, 1);
  }
  // 3. combinacions: tapen les línies interiors
  for (const m of fus) {
    const x = xCol(g, m.c1), y = yFila(g, m.r1), w = xCol(g, m.c2 + 1) - x, h = yFila(g, m.r2 + 1) - y;
    const sm = ST(m.r1, m.c1);
    ctx.fillStyle = (sm && sm.bg) || PAPER;
    ctx.fillRect(x, y, w - 1, h - 1);
  }
  // 4. selecció
  const s = S.sel;
  if (!g.imprimint && !(s.r2 < rMin || s.r1 > rMax || s.c2 < cMin || s.c1 > cMax) && (s.r1 !== s.r2 || s.c1 !== s.c2)) {
    const x = xCol(g, s.c1), y = yFila(g, s.r1);
    ctx.fillStyle = SEL_FONS; ctx.fillRect(x, y, xCol(g, s.c2 + 1) - x, yFila(g, s.r2 + 1) - y);
  }
  // 5. text
  ctx.textBaseline = 'middle';
  const pintaText = (r, c, x, y, w, h, m) => {
    const k = r * MAXC + c, cel = f.cel.get(k);
    if (!cel) return;
    const v = valorCel(f, k, cel);
    if (v === null || v === undefined || v === '') return;
    if (v instanceof Codi) { pintaCodi(ctx, v, x, y, w, h, z, dibuixa); return; }
    const st = ST(r, c) || {};
    let t = formata(v, st.z || cel.z);
    if (t === '') return;
    if (st.fn) demanaFont(st.fn);
    const mida = (st.fs || midaDef) * 4 / 3 * z;
    ctx.font = `${st.i ? 'italic ' : ''}${st.b ? 'bold ' : ''}${mida.toFixed(1)}px ${st.fn ? `"${st.fn}", ` : ''}${fontBaseTxt}`;
    const numeric = typeof v === 'number';
    let al = st.h || (numeric ? 'right' : typeof v === 'boolean' || esErr(v) ? 'center' : 'left');
    if (al === 'fill' || al === 'justify' || al === 'distributed') al = 'left';
    if (al === 'centerContinuous') al = 'center';
    const pad = 3 * z + (st.ind || 0) * 9 * z;
    ctx.fillStyle = st.fc || (esErr(v) ? '#C0392B' : '#1B1F24');
    // enllaç: blau i subratllat només si la cel·la no porta format propi (com l'estil «Hipervincle» de l'Excel)
    const enllac = cel.l && !cel.s;
    if (enllac) ctx.fillStyle = '#1F5FBF';
    // línies (ajusta el text)
    let linies;
    if (st.wr) {
      linies = [];
      for (const par of t.split('\n')) {
        let act = '';
        for (const p of par.split(/(\s+)/)) {
          const prova = act + p;
          if (ctx.measureText(prova).width > w - 2 * pad && act.trim()) { linies.push(act.trimEnd()); act = p.trimStart(); } else act = prova;
        }
        linies.push(act);
      }
    } else linies = [t.replace(/\n/g, ' ')];
    const lh = mida * 1.22;
    const altT = lh * linies.length;
    let y0 = st.va === 'top' ? y + 2 * z + lh / 2 : st.va === 'center' || st.va === 'middle' ? y + h / 2 - altT / 2 + lh / 2 : y + h - 3 * z - altT + lh / 2;
    if (!st.wr && altT <= h) y0 = st.va === 'top' ? y + lh / 2 + 1 : st.va === 'center' || st.va === 'middle' ? y + h / 2 : y + h - lh / 2 - 2 * z;
    // una sola línia en una fila més baixa que la lletra: centrada (si no, les lletres sortirien tallades per dalt)
    else if (!st.wr && linies.length === 1) y0 = y + h / 2 + (st.va === 'top' ? 0 : mida * 0.04);
    // desbordament cap a la dreta (text a l'esquerra, sense ajustar) si les cel·les del costat són buides
    // (dreta: cap a l'esquerra; centrat: cap als dos costats), com l'Excel
    let wClip = w, xClip = x;
    if (!st.wr && !m && !numeric) {
      const tw = ctx.measureText(linies[0]).width + 2 * pad;
      const buida = (cc) => { const alt = f.cel.get(r * MAXC + cc); return !((alt && (alt.f || (alt.v !== null && alt.v !== undefined && alt.v !== ''))) || dinsFusio(r, cc)); };
      if (al === 'left') {
        let cc = c + 1, xx = x + w;
        while (tw > wClip && cc < MAXC && xx < g.vw && buida(cc)) { const ww = g.EC.mida(cc) * z; wClip += ww; xx += ww; cc++; }
      } else if (al === 'right') {
        let cc = c - 1;
        while (tw > wClip && cc >= 0 && xClip > 0 && buida(cc)) { const ww = g.EC.mida(cc) * z; wClip += ww; xClip -= ww; cc--; }
      } else if (al === 'center' && tw > w) {
        const falta = (tw - w) / 2;
        let ce = c - 1, cd = c + 1, esq = 0, dre = 0;
        while (esq < falta && ce >= 0 && buida(ce)) { esq += g.EC.mida(ce) * z; ce--; }
        while (dre < falta && cd < MAXC && buida(cd)) { dre += g.EC.mida(cd) * z; cd++; }
        xClip -= esq; wClip += esq + dre;
      }
    }
    if (numeric && !st.wr && ctx.measureText(t).width > w - 2 * pad + 1 && !(cel.z && /@/.test(cel.z))) {
      linies = ['#'.repeat(Math.max(1, Math.floor((w - 2 * pad) / ctx.measureText('#').width)))];
    }
    ctx.save(); ctx.beginPath(); ctx.rect(xClip, y, wClip - 1, h - 1); ctx.clip();
    ctx.textAlign = al;
    const xt = al === 'right' ? x + w - pad - 1 : al === 'center' ? x + w / 2 : x + pad;
    linies.forEach((l, i) => {
      const yy = y0 + i * lh;
      ctx.fillText(l, xt, yy);
      if (st.u || st.st || enllac) {
        const tw = ctx.measureText(l).width, xl = al === 'right' ? xt - tw : al === 'center' ? xt - tw / 2 : xt;
        if (st.u || enllac) ctx.fillRect(xl, yy + mida * 0.42, tw, Math.max(1, z));
        if (st.st) ctx.fillRect(xl, yy, tw, Math.max(1, z));
      }
    });
    ctx.restore();
  };
  for (const F of fs) for (const C of cs) { if (!dinsFusio(F.r, C.c)) pintaText(F.r, C.c, C.x, F.y, C.w, F.h, null); }
  for (const m of fus) {
    const x = xCol(g, m.c1), y = yFila(g, m.r1);
    pintaText(m.r1, m.c1, x, y, xCol(g, m.c2 + 1) - x, yFila(g, m.r2 + 1) - y, m);
  }
  // 6. vores
  for (const F of fs) for (const C of cs) {
    const cel = f.cel.get(F.r * MAXC + C.c);
    const st = ST(F.r, C.c);
    if (!st || !(st.bt || st.bb || st.bl || st.br)) continue;
    const m = dinsFusio(F.r, C.c);
    let x = C.x, y = F.y, w = C.w, h = F.h;
    if (m) { if (F.r !== m.r1 || C.c !== m.c1) continue; x = xCol(g, m.c1); y = yFila(g, m.r1); w = xCol(g, m.c2 + 1) - x; h = yFila(g, m.r2 + 1) - y; }
    const vora = (def, x0, y0, ww, hh) => {
      if (!def) return;
      const [tipus, col] = def.split(' ');
      const gr = /thick/.test(tipus) ? 3 : /medium/.test(tipus) ? 2 : 1;
      ctx.fillStyle = col || '#1B1F24';
      ctx.fillRect(x0, y0, ww || gr, hh || gr);
    };
    vora(st.bt, x - 1, y - 1, w + 1, 0); vora(st.bb, x - 1, y + h - 1, w + 1, 0);
    vora(st.bl, x - 1, y - 1, 0, h + 1); vora(st.br, x + w - 1, y - 1, 0, h + 1);
  }
  // 6a. notes (comentaris): triangle vermell a la cantonada
  for (const F of fs) for (const C of cs) {
    const cel = f.cel.get(F.r * MAXC + C.c);
    if (!cel || !cel.n) continue;
    const m = Math.min(7 * z + 1, F.h / 2), x1 = C.x + C.w - 1, y0 = F.y;
    ctx.fillStyle = '#D93025'; ctx.beginPath(); ctx.moveTo(x1 - m, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + m); ctx.fill();
  }
  // 6b. imatges (logos, mostres...) i gràfics
  if (f.imatges && f.imatges.length) pintaImatges(g);
  for (const gr of f.grafics || []) {
    const r = rectObjecte(g, gr);
    if (r.x > g.vw || r.y > g.vh || r.x + r.w < 0 || r.y + r.h < 0) continue;
    pintaGrafic(ctx, gr, f, r.x, r.y, r.w, r.h, z);
    if (!g.imprimint && S.grafSel === gr.id) {
      ctx.strokeStyle = SEL_VORA; ctx.lineWidth = 2; ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.fillStyle = SEL_VORA; ctx.fillRect(r.x + r.w - 7, r.y + r.h - 7, 12, 12);
    }
  }
  if (g.imprimint) return;
  // fletxes del filtre
  const fl = f.filtre;
  if (fl && fl.r1 >= rMin && fl.r1 <= rMax) {
    const F = fs.find((x) => x.r === fl.r1);
    if (F) for (const C of cs) {
      if (C.c < fl.c1 || C.c > fl.c2) continue;
      const mida = Math.min(18, F.h - 4), bx = C.x + C.w - mida - 3, by = F.y + (F.h - mida) / 2;
      const actiu = fl.crit && fl.crit[C.c];
      ctx.fillStyle = actiu ? '#FFE2B8' : '#F1F3F6'; ctx.strokeStyle = actiu ? '#F2650F' : '#9AA4B4'; ctx.lineWidth = 1;
      ctx.fillRect(bx, by, mida, mida); ctx.strokeRect(bx + 0.5, by + 0.5, mida - 1, mida - 1);
      ctx.fillStyle = actiu ? '#F2650F' : '#41506A';
      ctx.beginPath(); ctx.moveTo(bx + mida * 0.28, by + mida * 0.4); ctx.lineTo(bx + mida * 0.72, by + mida * 0.4); ctx.lineTo(bx + mida / 2, by + mida * 0.68); ctx.fill();
    }
  }
  // 7. vora de la selecció i cel·la activa
  const ra = rectCel(s.r, s.c, g);
  if (!(s.r2 < rMin || s.r1 > rMax || s.c2 < cMin || s.c1 > cMax)) {
    const x = xCol(g, s.c1), y = yFila(g, s.r1), w = xCol(g, s.c2 + 1) - x, h = yFila(g, s.r2 + 1) - y;
    ctx.strokeStyle = SEL_VORA; ctx.lineWidth = 2;
    ctx.strokeRect(x - 0.5, y - 0.5, w, h);
    if (s.r1 !== s.r2 || s.c1 !== s.c2) { ctx.lineWidth = 1; ctx.strokeRect(ra.x + 1, ra.y + 1, ra.w - 3, ra.h - 3); }
  }
  // còpia pendent (formigues)
  if (S.clip && S.clip.full === S.ll.actiu && S.clip.marca) {
    const q = S.clip.rang, x = xCol(g, q.c1), y = yFila(g, q.r1);
    ctx.setLineDash([5, 4]); ctx.strokeStyle = '#2F7DD3'; ctx.lineWidth = 2;
    ctx.strokeRect(x, y, xCol(g, q.c2 + 1) - x - 1, yFila(g, q.r2 + 1) - y - 1); ctx.setLineDash([]);
  }
  // omplint amb la nansa
  if (arr && arr.tipus === 'omple' && arr.desti) {
    const q = arr.desti, x = xCol(g, q.c1), y = yFila(g, q.r1);
    ctx.setLineDash([4, 3]); ctx.strokeStyle = '#5A6B86'; ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, xCol(g, q.c2 + 1) - x - 1, yFila(g, q.r2 + 1) - y - 1); ctx.setLineDash([]);
  }
  // referència que s'està triant dins d'una fórmula
  if (S.ed && S.ed.pickRang) {
    const q = S.ed.pickRang, x = xCol(g, q.c1), y = yFila(g, q.r1);
    ctx.setLineDash([5, 3]); ctx.strokeStyle = '#2F7DD3'; ctx.lineWidth = 2;
    ctx.strokeRect(x, y, xCol(g, q.c2 + 1) - x - 1, yFila(g, q.r2 + 1) - y - 1); ctx.setLineDash([]);
  }
}

/** Dibuixa el rang q en un altre llenç (impressió i PDF): z = píxels per píxel de pantalla, (ox, oy) = cantonada. */
export function pintaPagina(c2, f, q, { z = 1, ox = 0, oy = 0, graella = false } = {}) {
  const [EC, EF] = eixos(f);
  const g = { f, EC, EF, z, Fc: 0, Fr: 0, FW: 0, FH: 0, sx: EC.pos(q.c1) * z, sy: EF.pos(q.r1) * z, HR: ox, HC: oy, imprimint: true, graella };
  g.vw = ox + (EC.pos(q.c2 + 1) - EC.pos(q.c1)) * z; g.vh = oy + (EF.pos(q.r2 + 1) - EF.pos(q.r1)) * z;
  const fs = [], cs = [];
  for (let r = q.r1; r <= q.r2; r++) { const h = EF.mida(r) * z; if (h > 0) fs.push({ r, y: yFila(g, r), h }); }
  for (let c = q.c1; c <= q.c2; c++) { const w = EC.mida(c) * z; if (w > 0) cs.push({ c, x: xCol(g, c), w }); }
  if (!fs.length || !cs.length) return;
  const vell = ctx; ctx = c2;
  try { ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, g.vw - ox, g.vh - oy); ctx.clip(); pintaZona(g, fs, cs); ctx.restore(); }
  finally { ctx = vell; }
}

function pintaCapcaleres(g, cols, files) {
  const s = S.sel, z = g.z;
  ctx.fillStyle = CAP_FONS; ctx.fillRect(0, 0, vw, HC); ctx.fillRect(0, 0, HR, vh);
  ctx.font = `600 12px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const totesF = s.r1 === 0 && s.r2 === MAXR - 1, totesC = s.c1 === 0 && s.c2 === MAXC - 1;
  for (const C of cols) {
    if (C.x + C.w < HR) continue;
    const sel = C.c >= s.c1 && C.c <= s.c2;
    if (sel) { ctx.fillStyle = totesF ? CAP_TOT : CAP_SEL; ctx.fillRect(C.x, 0, C.w, HC); }
    ctx.fillStyle = VORA_CAP; ctx.fillRect(Math.round(C.x + C.w) - 1, 0, 1, HC);
    if (C.w > 14) { ctx.fillStyle = sel ? CAP_TEXT_SEL : CAP_TEXT; ctx.fillText(nomCol(C.c), C.x + C.w / 2, HC / 2 + 1); }
  }
  for (const F of files) {
    if (F.y + F.h < HC) continue;
    const sel = F.r >= s.r1 && F.r <= s.r2;
    if (sel) { ctx.fillStyle = totesC ? CAP_TOT : CAP_SEL; ctx.fillRect(0, F.y, HR, F.h); }
    ctx.fillStyle = VORA_CAP; ctx.fillRect(0, Math.round(F.y + F.h) - 1, HR, 1);
    if (F.h > 9) { ctx.fillStyle = sel ? CAP_TEXT_SEL : CAP_TEXT; ctx.fillText(String(F.r + 1), HR / 2, F.y + F.h / 2 + 1); }
  }
  ctx.fillStyle = CAP_FONS; ctx.fillRect(0, 0, HR, HC);
  ctx.fillStyle = VORA_CAP; ctx.fillRect(0, HC - 1, vw, 1); ctx.fillRect(HR - 1, 0, 1, vh);
  // triangle de «selecciona-ho tot»
  ctx.fillStyle = '#5A6B86'; ctx.beginPath(); ctx.moveTo(HR - 5, HC - 5); ctx.lineTo(HR - 5, HC - 15); ctx.lineTo(HR - 15, HC - 5); ctx.fill();
  void z;
}

function colocaNansa(g) {
  const s = S.sel;
  const x = xCol(g, s.c2 + 1), y = yFila(g, s.r2 + 1);
  const visible = !S.ed && x > HR && y > HC && x < vw + 4 && y < vh + 4 && !(s.r2 === MAXR - 1 && s.c2 === MAXC - 1);
  nansa.hidden = !visible;
  if (visible) { nansa.style.transform = `translate(${x}px, ${y}px)`; }
}

// ---------- moure la selecció ----------
export function selecciona(r, c, amplia = false, r2, c2) {
  const s = S.sel;
  r = Math.max(0, Math.min(MAXR - 1, r)); c = Math.max(0, Math.min(MAXC - 1, c));
  if (amplia) {
    const n = ampliaAmbFusions({ r1: Math.min(s.r, r), c1: Math.min(s.c, c), r2: Math.max(s.r, r), c2: Math.max(s.c, c) });
    Object.assign(s, n);
    s._cap = { r, c };
  } else {
    const m = fusioDe(full(), r, c);
    if (m) { r = m.r1; c = m.c1; }
    const n = ampliaAmbFusions({ r1: Math.min(r, r2 ?? r), c1: Math.min(c, c2 ?? c), r2: Math.max(r, r2 ?? r), c2: Math.max(c, c2 ?? c) });
    Object.assign(s, { r, c }, n);
    s._cap = { r: r2 ?? r, c: c2 ?? c };
  }
  dibuixa();
  CB.seleccio?.();
}
export function selTot() { Object.assign(S.sel, { r1: 0, c1: 0, r2: MAXR - 1, c2: MAXC - 1 }); dibuixa(); CB.seleccio?.(); }

export function mostra(r, c) {
  const g = geo();
  if (c >= g.Fc) {
    const x = xCol(g, c), w = g.EC.mida(c) * g.z;
    if (x < HR + g.FW) sc.scrollLeft -= HR + g.FW - x;
    else if (x + w > vw) sc.scrollLeft += Math.min(x + w - vw + 2, x - HR - g.FW);
  }
  if (r >= g.Fr) {
    const y = yFila(g, r), h = g.EF.mida(r) * g.z;
    if (y < HC + g.FH) sc.scrollTop -= HC + g.FH - y;
    else if (y + h > vh) sc.scrollTop += Math.min(y + h - vh + 2, y - HC - g.FH);
  }
  dibuixa();
}

/** Ctrl+fletxa: salta a la vora de les dades. */
function salta(r, c, dr, dc) {
  const f = full();
  const ple = (rr, cc) => { const x = f.cel.get(rr * MAXC + cc); return !!x && (x.f || (x.v !== null && x.v !== undefined && x.v !== '')); };
  const maxR = Math.max(f.ext.r, r), maxC = Math.max(f.ext.c, c);
  let rr = r, cc = c;
  const dins = (a, b) => a >= 0 && b >= 0 && a <= maxR + 1 && b <= maxC + 1;
  const seg = () => [rr + dr, cc + dc];
  const [nr, nc] = seg();
  if (!dins(nr, nc)) return [Math.max(0, Math.min(nr, MAXR - 1)), Math.max(0, Math.min(nc, MAXC - 1))];
  if (ple(rr, cc) && ple(nr, nc)) {
    while (true) { const [a, b] = seg(); if (!dins(a, b) || !ple(a, b)) break; rr = a; cc = b; }
    return [rr, cc];
  }
  while (true) {
    const [a, b] = seg();
    if (!dins(a, b)) return [dr > 0 ? Math.min(MAXR - 1, Math.max(r, maxR)) : dr < 0 ? 0 : rr, dc > 0 ? Math.min(MAXC - 1, Math.max(c, maxC)) : dc < 0 ? 0 : cc];
    rr = a; cc = b;
    if (ple(rr, cc)) return [rr, cc];
  }
}

export function mou(dr, dc, amplia = false, saltant = false) {
  const s = S.sel;
  let r, c;
  if (amplia) {
    const cap = s._cap || { r: s.r, c: s.c };
    [r, c] = saltant ? salta(cap.r, cap.c, dr, dc) : [cap.r + dr, cap.c + dc];
    selecciona(r, c, true);
  } else {
    // sortir d'una combinació per la vora
    const m = fusioDe(full(), s.r, s.c);
    const br = m ? (dr > 0 ? m.r2 : m.r1) : s.r, bc = m ? (dc > 0 ? m.c2 : m.c1) : s.c;
    [r, c] = saltant ? salta(br, bc, dr, dc) : [br + dr, bc + dc];
    // saltar files/columnes amagades
    const [EC, EF] = eixos();
    while (dr && r > 0 && r < MAXR - 1 && EF.mida(r) === 0) r += dr;
    while (dc && c > 0 && c < MAXC - 1 && EC.mida(c) === 0) c += dc;
    selecciona(r, c);
  }
  const cap = S.sel._cap || S.sel;
  mostra(Math.max(0, Math.min(MAXR - 1, cap.r)), Math.max(0, Math.min(MAXC - 1, cap.c)));
}
/** Enter/Tab dins d'un rang seleccionat: es mou per dins del rang. */
export function mouDinsRang(dr, dc) {
  const s = S.sel;
  if (s.r1 === s.r2 && s.c1 === s.c2) { mou(dr, dc); return; }
  let r = s.r + dr, c = s.c + dc;
  if (dc) { if (c > s.c2) { c = s.c1; r++; } if (c < s.c1) { c = s.c2; r--; } if (r > s.r2) r = s.r1; if (r < s.r1) r = s.r2; }
  if (dr) { if (r > s.r2) { r = s.r1; c++; } if (r < s.r1) { r = s.r2; c--; } if (c > s.c2) c = s.c1; if (c < s.c1) c = s.c2; }
  s.r = r; s.c = c; mostra(r, c); CB.seleccio?.();
}
export function pagina(dir, amplia) {
  const g = geo();
  const files = Math.max(1, Math.floor((vh - HC - g.FH) / (ALT * g.z)) - 1);
  sc.scrollTop += dir * files * ALT * g.z;
  mou(dir * files, 0, amplia);
}

// ---------- edició ----------
export function editant() { return !!S.ed; }
export function comencaEdicio(mode, text, des = 'cel') {
  const s = S.sel, f = full();
  const cel = f.cel.get(s.r * MAXC + s.c);
  const orig = textEditable(cel);
  S.ed = { r: s.r, c: s.c, mode, orig, des };
  editor.value = text !== undefined ? text : orig;
  editor.classList.remove('sink');
  mostra(s.r, s.c);
  colocaEditor(geo());
  CB.edicio?.(true, editor.value);
  if (des === 'cel') {
    editor.focus({ preventScroll: true });
    const n = editor.value.length; editor.setSelectionRange(n, n);
  }
  nansa.hidden = true;
}
export function textEditable(cel) {
  if (!cel) return '';
  if (cel.f) return '=' + cel.f;
  const v = cel.v;
  if (v === null || v === undefined) return '';
  if (esErr(v)) return v.c;
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (typeof v === 'number') {
    const X = window.XLSX;
    if (cel.z && X && X.SSF.is_date(cel.z)) {
      const ordre = (window.I18N?.llengua || 'ca') === 'en' ? 'm/d/yyyy' : 'dd/mm/yyyy';
      return X.SSF.format(v % 1 ? ordre + ' hh:mm:ss' : ordre, v).replace(/ 00:00:00$/, '');
    }
    if (cel.z && /%/.test(cel.z)) return fmtNum(v * 100) + '%';
    return fmtNum(v);
  }
  if (typeof v === 'string' && cel.z !== '@' && /^[\d=+\-]/.test(v) && /^[=+\-]|^-?[\d.,]+%?$/.test(v)) return "'" + v;
  return String(v);
}
function fmtNum(n) { const t = String(+n.toPrecision(15)); return DEC_COMA() ? t.replace('.', ',') : t; }

export function textEditor() { return editor.value; }
export function posaTextEditor(t, cursor) {
  editor.value = t;
  if (cursor !== undefined) editor.setSelectionRange(cursor, cursor);
  colocaEditor(geo());
}

function colocaEditor(g) {
  if (!S.ed) return;
  const rc = rectCel(S.ed.r, S.ed.c, g);
  const f = g.f, cel = f.cel.get(S.ed.r * MAXC + S.ed.c), st = (cel && cel.s) || {};
  const mida = (st.fs || 11) * 4 / 3 * g.z;
  editor.style.font = `${st.i ? 'italic ' : ''}${st.b ? 'bold ' : ''}${mida.toFixed(1)}px ${FONT}`;
  editor.style.left = Math.max(HR, rc.x) + 'px';
  editor.style.top = Math.max(HC, rc.y) + 'px';
  editor.style.minWidth = Math.max(40, rc.w + 1) + 'px';
  editor.style.minHeight = Math.max(18, rc.h + 1) + 'px';
  editor.style.maxWidth = Math.max(80, vw - Math.max(HR, rc.x) - 4) + 'px';
  editor.style.textAlign = st.h === 'center' || st.h === 'right' ? st.h : 'left';
  // creix amb el text
  editor.style.width = '0px'; editor.style.height = '0px';
  editor.style.width = Math.min(Math.max(rc.w + 1, editor.scrollWidth + 12), vw - Math.max(HR, rc.x) - 4) + 'px';
  editor.style.height = Math.max(rc.h + 1, editor.scrollHeight) + 'px';
}
export function acabaEdicio(desar = true) {
  if (!S.ed) return false;
  const ed = S.ed; S.ed = null;
  const txt = editor.value;
  editor.classList.add('sink'); editor.value = '';
  editor.style.width = editor.style.height = editor.style.minWidth = editor.style.minHeight = '';
  editor.blur();
  CB.edicio?.(false);
  if (desar && txt !== ed.orig) CB.escriu?.(ed.r, ed.c, txt);
  focus();
  dibuixa();
  return true;
}
const TACTIL = matchMedia('(pointer: coarse)').matches;
/** Sense editar, el teclat va a l'editor amagat (escriptori: IME, accents, dictat) o a la graella (mòbil: sense teclat a la pantalla). */
export function focus() { if (S.ed) return; if (TACTIL) sc.focus({ preventScroll: true }); else { editor.value = ''; editor.focus({ preventScroll: true }); } }
export const teFocus = () => !S.ed && (document.activeElement === sc || document.activeElement === editor);

// ---------- referències dins de fórmules (clicar cel·les mentre s'escriu «=») ----------
function potTriarRef() {
  if (!S.ed) return false;
  const t = editor.value;
  if (!t.startsWith('=')) return false;
  if (S.ed.pick && editor.selectionStart === S.ed.pick.b) return true;
  const abans = t.slice(0, editor.selectionStart).trimEnd();
  return /[=(,;+\-*/^&<>:]$/.test(abans);
}
function posaRef(r1, c1, r2, c2) {
  const ed = S.ed; const t = editor.value;
  const ref = r1 === r2 && c1 === c2 ? adreca(r1, c1) : adreca(Math.min(r1, r2), Math.min(c1, c2)) + ':' + adreca(Math.max(r1, r2), Math.max(c1, c2));
  const a = ed.pick && editor.selectionStart === ed.pick.b ? ed.pick.a : editor.selectionStart;
  const b = ed.pick && editor.selectionStart === ed.pick.b ? ed.pick.b : editor.selectionEnd;
  editor.value = t.slice(0, a) + ref + t.slice(b);
  ed.pick = { a, b: a + ref.length };
  ed.pickRang = { r1: Math.min(r1, r2), c1: Math.min(c1, c2), r2: Math.max(r1, r2), c2: Math.max(c1, c2) };
  editor.setSelectionRange(ed.pick.b, ed.pick.b);
  CB.edicio?.(true, editor.value);
  colocaEditor(geo()); dibuixa();
}

// ---------- ratolí i dit ----------
let arr = null;   // arrossegament en curs

function punt(e) { const r = caixa.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
function zonaDe(x, y) {
  if (x < HR && y < HC) return 'tot';
  if (y < HC) return 'col';
  if (x < HR) return 'fila';
  return 'cel';
}
function voraCol(g, x) {
  // a prop de la vora dreta d'una columna (capçalera): redimensionar
  const c = colA(g, x);
  const xd = xCol(g, c + 1), xe = xCol(g, c);
  if (Math.abs(x - xd) <= 4) return c;
  if (Math.abs(x - xe) <= 4 && c > 0) { let k = c - 1; const [EC] = eixos(); while (k > 0 && EC.mida(k) === 0) k--; return k; }
  return -1;
}
function voraFila(g, y) {
  const r = filaA(g, y);
  if (Math.abs(y - yFila(g, r + 1)) <= 3) return r;
  if (Math.abs(y - yFila(g, r)) <= 3 && r > 0) return r - 1;
  return -1;
}

function baixa(e) {
  if (e.button === 2) return;
  const p = punt(e), g = geo(), zona = zonaDe(p.x, p.y);
  const tactil = e.pointerType === 'touch' || e.pointerType === 'pen';
  if (tactil) {
    arr = { tipus: 'toc', x: p.x, y: p.y, t: Date.now(), id: e.pointerId, zona };
    clearTimeout(baixa.llarg);
    baixa.llarg = setTimeout(() => {
      if (arr && arr.tipus === 'toc' && !arr.mogut) { arr.llarg = true; tocaCel(arr, false); CB.menuContext?.(e.clientX, e.clientY, zona); }
    }, 520);
    return;
  }
  // redimensionar columnes / files
  if (zona === 'col') { const c = voraCol(g, p.x); if (c >= 0) { e.preventDefault(); arr = { tipus: 'ampleCol', c, x0: p.x, w0: g.EC.mida(c) }; CB.abansCanvi?.(); sc.setPointerCapture(e.pointerId); return; } }
  if (zona === 'fila') { const r = voraFila(g, p.y); if (r >= 0) { e.preventDefault(); arr = { tipus: 'altFila', r, y0: p.y, h0: g.EF.mida(r) }; CB.abansCanvi?.(); sc.setPointerCapture(e.pointerId); return; } }
  const r = filaA(g, p.y), c = colA(g, p.x);
  if (zona === 'cel' && !S.ed) {
    const ob = objecteA(g, p.x, p.y);
    if (ob) {
      e.preventDefault();
      S.grafSel = ob.gr.id; dibuixa();
      const r0 = rectObjecte(g, ob.gr);
      arr = { tipus: ob.cantonada ? 'midaGrafic' : 'mouGrafic', gr: ob.gr, x0: p.x, y0: p.y, r0, abans: false };
      sc.setPointerCapture(e.pointerId); setTimeout(focus, 0);
      return;
    }
    if (filtreA(g, r, c, p.x)) { e.preventDefault(); CB.menuFiltre?.(c, e.clientX, e.clientY); return; }
  }
  if (S.grafSel) { S.grafSel = null; dibuixa(); }
  if (S.ed) {
    if (zona === 'cel' && potTriarRef()) { e.preventDefault(); arr = { tipus: 'ref', r, c }; posaRef(r, c, r, c); sc.setPointerCapture(e.pointerId); return; }
    acabaEdicio(true);
  }
  setTimeout(focus, 0);
  if (zona === 'tot') { selTot(); return; }
  if (zona === 'col') { if (e.shiftKey) selecciona(0, c, true); else { selecciona(0, c); Object.assign(S.sel, { r1: 0, r2: MAXR - 1 }); S.sel._cap = { r: MAXR - 1, c }; } arr = { tipus: 'cols', c0: e.shiftKey ? S.sel.c : c }; }
  else if (zona === 'fila') { if (e.shiftKey) selecciona(r, 0, true); else { selecciona(r, 0); Object.assign(S.sel, { c1: 0, c2: MAXC - 1 }); S.sel._cap = { r, c: MAXC - 1 }; } arr = { tipus: 'files', r0: e.shiftKey ? S.sel.r : r }; }
  else { if (e.shiftKey) selecciona(r, c, true); else selecciona(r, c); arr = { tipus: 'sel' }; }
  dibuixa(); CB.seleccio?.();
  sc.setPointerCapture(e.pointerId);
}
/** Gràfic sota el punt (l'últim dibuixat és el de sobre). */
function objecteA(g, x, y) {
  const gs = [...(g.f.imatges || []).filter((i) => i.id), ...(g.f.grafics || [])];
  for (let i = gs.length - 1; i >= 0; i--) {
    const r = rectObjecte(g, gs[i]);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { gr: gs[i], cantonada: x > r.x + r.w - 14 && y > r.y + r.h - 14 };
  }
  return null;
}
function filtreA(g, r, c, x) {
  const fl = g.f.filtre;
  return fl && r === fl.r1 && c >= fl.c1 && c <= fl.c2 && x >= xCol(g, c + 1) - 22;
}
function mouPunter(e) {
  const p = punt(e), g = geo();
  if (!arr) {
    if (e.pointerType === 'mouse') {
      const zona = zonaDe(p.x, p.y);
      const ob = zona === 'cel' && objecteA(g, p.x, p.y);
      if (ob) { sc.style.cursor = ob.cantonada ? 'nwse-resize' : 'move'; return; }
      sc.style.cursor = zona === 'col' && voraCol(g, p.x) >= 0 ? 'col-resize' : zona === 'fila' && voraFila(g, p.y) >= 0 ? 'row-resize' : zona === 'col' ? 's-resize' : zona === 'fila' ? 'e-resize' : 'cell';
    }
    return;
  }
  if (arr.tipus === 'toc') { if (Math.hypot(p.x - arr.x, p.y - arr.y) > 8) { arr.mogut = true; clearTimeout(baixa.llarg); } return; }
  if (arr.tipus === 'mouGrafic' || arr.tipus === 'midaGrafic') {
    const dx = (p.x - arr.x0) / g.z, dy = (p.y - arr.y0) / g.z;
    if (!arr.abans && Math.hypot(dx, dy) > 3) { arr.abans = true; CB.abansCanvi?.(); }
    if (!arr.abans) return;
    CB.mouGrafic?.(arr.gr.id, arr.tipus === 'mouGrafic' ? { x: arr.r0.x + p.x - arr.x0, y: arr.r0.y + p.y - arr.y0 } : null,
      arr.tipus === 'midaGrafic' ? { w: Math.max(120, (arr.r0.w + p.x - arr.x0) / g.z), h: Math.max(90, (arr.r0.h + p.y - arr.y0) / g.z) } : null, (x, y) => ({ c: colFrac(g, x), r: filaFrac(g, y) }));
    return;
  }
  if (arr.tipus === 'ampleCol') { const w = Math.max(0, Math.round(arr.w0 + (p.x - arr.x0) / g.z)); CB.posaAmple?.(arr.c, w, true); return; }
  if (arr.tipus === 'altFila') { const h = Math.max(0, Math.round(arr.h0 + (p.y - arr.y0) / g.z)); CB.posaAlt?.(arr.r, h, true); return; }
  // desplaçament automàtic a les vores
  if (p.x > vw - 16) sc.scrollLeft += 24; else if (p.x < HR + g.FW + 4 && sc.scrollLeft > 0 && arr.tipus !== 'files') sc.scrollLeft -= 24;
  if (p.y > vh - 16) sc.scrollTop += 24; else if (p.y < HC + g.FH + 4 && sc.scrollTop > 0 && arr.tipus !== 'cols') sc.scrollTop -= 24;
  const r = filaA(g, Math.max(HC + 1, p.y)), c = colA(g, Math.max(HR + 1, p.x));
  if (arr.tipus === 'sel' || arr.tipus === 'estén') selecciona(r, c, true);
  else if (arr.tipus === 'cols') { const a = Math.min(arr.c0, c), b = Math.max(arr.c0, c); Object.assign(S.sel, { c1: a, c2: b, r1: 0, r2: MAXR - 1 }); S.sel._cap = { r: MAXR - 1, c }; dibuixa(); CB.seleccio?.(); }
  else if (arr.tipus === 'files') { const a = Math.min(arr.r0, r), b = Math.max(arr.r0, r); Object.assign(S.sel, { r1: a, r2: b, c1: 0, c2: MAXC - 1 }); S.sel._cap = { r, c: MAXC - 1 }; dibuixa(); CB.seleccio?.(); }
  else if (arr.tipus === 'ref') posaRef(arr.r, arr.c, r, c);
  else if (arr.tipus === 'omple') {
    const s = S.sel; let d;
    const fora = (r > s.r2 ? r - s.r2 : r < s.r1 ? s.r1 - r : 0), foraC = (c > s.c2 ? c - s.c2 : c < s.c1 ? s.c1 - c : 0);
    if (!fora && !foraC) d = null;
    else if (fora >= foraC) d = r > s.r2 ? { r1: s.r2 + 1, r2: r, c1: s.c1, c2: s.c2 } : { r1: r, r2: s.r1 - 1, c1: s.c1, c2: s.c2 };
    else d = c > s.c2 ? { r1: s.r1, r2: s.r2, c1: s.c2 + 1, c2: c } : { r1: s.r1, r2: s.r2, c1: c, c2: s.c1 - 1 };
    arr.desti = d; dibuixa();
  }
}
function colFrac(g, x) { const c = colA(g, x); return c + Math.max(0, Math.min(0.999, (x - xCol(g, c)) / Math.max(1, g.EC.mida(c) * g.z))); }
function filaFrac(g, y) { const r = filaA(g, y); return r + Math.max(0, Math.min(0.999, (y - yFila(g, r)) / Math.max(1, g.EF.mida(r) * g.z))); }
function tocaCel(a, edita) {
  const g = geo(), r = filaA(g, a.y), c = colA(g, a.x);
  if (a.zona === 'cel' && !S.ed) {
    const ob = objecteA(g, a.x, a.y);
    if (ob) { if (S.grafSel === ob.gr.id && edita) CB.editaGrafic?.(ob.gr.id); S.grafSel = ob.gr.id; dibuixa(); return; }
    if (filtreA(g, r, c, a.x)) { const rc = caixa.getBoundingClientRect(); CB.menuFiltre?.(c, rc.left + a.x, rc.top + a.y); return; }
  }
  if (S.grafSel) { S.grafSel = null; dibuixa(); }
  if (a.zona === 'tot') { selTot(); return; }
  if (a.zona === 'col') { selecciona(0, c); Object.assign(S.sel, { r1: 0, r2: MAXR - 1 }); dibuixa(); CB.seleccio?.(); return; }
  if (a.zona === 'fila') { selecciona(r, 0); Object.assign(S.sel, { c1: 0, c2: MAXC - 1 }); dibuixa(); CB.seleccio?.(); return; }
  if (S.ed && potTriarRef()) { posaRef(r, c, r, c); return; }
  const mateixa = !S.ed && S.sel.r === r && S.sel.c === c && S.sel.r1 === S.sel.r2 && S.sel.c1 === S.sel.c2;
  if (S.ed) acabaEdicio(true);
  if (mateixa && edita) { comencaEdicio('edita'); return; }
  selecciona(r, c);
}
function amunt(e) {
  clearTimeout(baixa.llarg);
  const a = arr; arr = null;
  if (!a) return;
  try { sc.releasePointerCapture(e.pointerId); } catch { /* res */ }
  if (a.tipus === 'toc') { if (!a.mogut && !a.llarg) tocaCel(a, true); return; }
  if (a.tipus === 'ampleCol' || a.tipus === 'altFila') { CB.despresCanvi?.(); return; }
  if (a.tipus === 'mouGrafic' || a.tipus === 'midaGrafic') { if (a.abans) CB.despresCanvi?.(); return; }
  if (a.tipus === 'omple') { if (a.desti) CB.omple?.(a.desti); dibuixa(); return; }
  if (a.tipus === 'ref') { editor.focus({ preventScroll: true }); return; }
}
function dobleClic(e) {
  const p = punt(e), g = geo(), zona = zonaDe(p.x, p.y);
  if (zona === 'col') { const c = voraCol(g, p.x); if (c >= 0) { CB.autoAmple?.(c); return; } }
  if (zona === 'fila') { const r = voraFila(g, p.y); if (r >= 0) { CB.autoAlt?.(r); return; } }
  if (zona === 'cel' && e.pointerType !== 'touch') {
    const ob = objecteA(g, p.x, p.y);
    if (ob) { CB.editaGrafic?.(ob.gr.id); return; }
    if (S.ed) return; comencaEdicio('edita');
  }
}

// nansa: amb ratolí omple; amb el dit amplia la selecció
function baixaNansa(e) {
  e.preventDefault(); e.stopPropagation();
  if (S.ed) acabaEdicio(true);
  arr = { tipus: e.pointerType === 'mouse' ? 'omple' : 'estén', desti: null };
  nansa.setPointerCapture(e.pointerId);
}

export function inicia(cb) {
  CB = cb;
  caixa = $('graella'); cv = $('llenc'); ctx = cv.getContext('2d', { alpha: false });
  sc = $('desplaca'); mida = $('mida'); editor = $('editor'); nansa = $('nansa');
  sc.addEventListener('scroll', () => { dibuixa(); }, { passive: true });
  sc.addEventListener('pointerdown', baixa);
  sc.addEventListener('pointermove', mouPunter);
  sc.addEventListener('pointerup', amunt);
  sc.addEventListener('pointercancel', (e) => { clearTimeout(baixa.llarg); if (arr && arr.tipus === 'toc') arr = null; else amunt(e); });
  sc.addEventListener('dblclick', dobleClic);
  sc.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (e.pointerType === 'touch' || (arr && arr.llarg)) return;
    const p = punt(e), g = geo(), zona = zonaDe(p.x, p.y);
    const r = filaA(g, p.y), c = colA(g, p.x), s = S.sel;
    const dins = r >= s.r1 && r <= s.r2 && c >= s.c1 && c <= s.c2;
    if (!dins && zona === 'cel') selecciona(r, c);
    if (!dins && zona === 'col') { selecciona(0, c); Object.assign(S.sel, { r1: 0, r2: MAXR - 1 }); }
    if (!dins && zona === 'fila') { selecciona(r, 0); Object.assign(S.sel, { c1: 0, c2: MAXC - 1 }); }
    dibuixa();
    CB.menuContext?.(e.clientX, e.clientY, zona);
  });
  sc.addEventListener('wheel', (e) => {
    if (e.ctrlKey) { e.preventDefault(); CB.zoom?.(e.deltaY < 0 ? 1.1 : 1 / 1.1); }
  }, { passive: false });
  nansa.addEventListener('pointerdown', baixaNansa);
  nansa.addEventListener('pointermove', mouPunter);
  nansa.addEventListener('pointerup', amunt);
  nansa.addEventListener('pointercancel', amunt);
  nansa.addEventListener('dblclick', () => CB.ompleAvallAuto?.());
  editor.addEventListener('input', () => {
    if (!S.ed) { if (editor.value) comencaEdicio('entra', editor.value); return; }   // text que arriba sense tecla (IME, dictat)
    S.ed.pick = null; S.ed.pickRang = null; colocaEditor(geo()); CB.edicio?.(true, editor.value);
  });
  new ResizeObserver(() => dibuixa()).observe(caixa);
  window.addEventListener('resize', () => dibuixa());
  // pessic amb dos dits per fer zoom
  let dits = new Map(), dist0 = 0, z0 = 1;
  caixa.addEventListener('touchstart', (e) => { if (e.touches.length === 2) { dist0 = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); z0 = S.z; } }, { passive: true });
  caixa.addEventListener('touchmove', (e) => {
    if (e.touches.length === 2 && dist0) {
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      CB.posaZoom?.(z0 * d / dist0); e.preventDefault();
    }
  }, { passive: false });
  caixa.addEventListener('touchend', () => { dist0 = 0; }, { passive: true });
  void dits;
}

export function reinicia() { sc.scrollLeft = 0; sc.scrollTop = 0; oblidaFormats(); dibuixa(); }
export const elDesplaca = () => sc;
export const elEditor = () => editor;
