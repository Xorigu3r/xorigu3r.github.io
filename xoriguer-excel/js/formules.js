// Xoriguer Excel · motor de fórmules propi (ràpid i sense dependències).
// Les fórmules es desen en «forma canònica» (noms anglesos i comes), com dins dels fitxers .xlsx.
// En escriure s'accepten també noms en català, castellà i francès i el punt i coma (=SUMA(A1:A3;2)).
// Si una fórmula fa servir una funció que no coneixem, es manté el valor que portava el fitxer.

export const MAXR = 1048576, MAXC = 16384;

// ---------- adreces ----------
export function nomCol(c) { let s = ''; c++; while (c > 0) { const m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = (c - 1 - m) / 26; } return s; }
export function colDe(s) { let c = 0; for (const ch of s.toUpperCase()) c = c * 26 + (ch.charCodeAt(0) - 64); return c - 1; }
export const adreca = (r, c) => nomCol(c) + (r + 1);
export function llegeixAdreca(s) {
  const m = /^\$?([A-Za-z]{1,3})\$?(\d{1,7})$/.exec(String(s).trim());
  if (!m) return null;
  const r = +m[2] - 1, c = colDe(m[1]);
  return r >= 0 && r < MAXR && c >= 0 && c < MAXC ? { r, c } : null;
}

// ---------- errors ----------
export class Err { constructor(c) { this.c = c; } toString() { return this.c; } }
const E = { DIV: new Err('#DIV/0!'), VAL: new Err('#VALUE!'), REF: new Err('#REF!'), NAME: new Err('#NAME?'), NA: new Err('#N/A'), NUM: new Err('#NUM!'), NUL: new Err('#NULL!') };
const ERRS = Object.fromEntries(Object.values(E).map((e) => [e.c, e]));
export const esErr = (v) => v instanceof Err;
/** Codi de barres o QR que es dibuixa dins la cel·la (=CODIBARRES(A2), =QR(A2)). Es desa com a text. */
export class Codi { constructor(text, format) { this.text = text; this.format = format || null; } toString() { return this.text; } }
class NoSuportada extends Error {}

// ---------- tokens ----------
const RE_REF = /^(\$?[A-Za-z]{1,3}\$?\d{1,7})(?::(\$?[A-Za-z]{1,3}\$?\d{1,7}))?/;
const RE_COLS = /^(\$?[A-Za-z]{1,3}):(\$?[A-Za-z]{1,3})(?![\w(])/;
const RE_FILES = /^(\$?\d{1,7}):(\$?\d{1,7})(?![\w(])/;

function tokens(src) {
  const out = []; let i = 0;
  const n = src.length;
  while (i < n) {
    const ch = src[i];
    if (ch === ' ' || ch === '\n' || ch === '\t' || ch === '\r') { i++; continue; }
    const rest = src.slice(i);
    if (ch === '"') {
      let j = i + 1, s = '';
      for (;;) {
        if (j >= n) throw new Error('cometes');
        if (src[j] === '"') { if (src[j + 1] === '"') { s += '"'; j += 2; continue; } break; }
        s += src[j++];
      }
      out.push({ t: 's', v: s, a: i, b: j + 1 }); i = j + 1; continue;
    }
    if (ch === '#') {
      const m = /^#(DIV\/0!|VALUE!|REF!|NAME\?|N\/A|NUM!|NULL!)/i.exec(rest);
      if (m) { out.push({ t: 'e', v: ERRS[m[0].toUpperCase()], a: i, b: i + m[0].length }); i += m[0].length; continue; }
    }
    // full: 'Nom amb espais'!A1 o Full1!A1
    // referència estructurada d'una taula: Nom[...] o [...] (claudàtors niats)
    {
      const mt = /^([A-Za-z_\\À-ÿ][\w.À-ÿ]*)?\[/.exec(rest);
      if (mt) {
        let j = i + mt[0].length, prof = 1;
        while (j < n && prof > 0) { if (src[j] === "'") { j += 2; continue; } if (src[j] === '[') prof++; else if (src[j] === ']') prof--; j++; }
        if (prof === 0) { out.push({ t: 'taula', nom: mt[1] || null, spec: src.slice(i + mt[0].length, j - 1), a: i, b: j }); i = j; continue; }
      }
    }
    let full = null, lon = 0;
    let m = /^'((?:[^']|'')+)'!/.exec(rest);
    if (m) { full = m[1].replace(/''/g, "'"); lon = m[0].length; }
    else if ((m = /^([A-Za-z_À-ÿ][\w.À-ÿ]*)!/.exec(rest))) { full = m[1]; lon = m[0].length; }
    const r2 = rest.slice(lon);
    if ((m = RE_COLS.exec(r2))) {
      out.push({ t: 'rang', full, txt: m[0], a: i, b: i + lon + m[0].length, c1: m[1], c2: m[2], tipus: 'cols' }); i += lon + m[0].length; continue;
    }
    if ((m = RE_FILES.exec(r2))) {
      out.push({ t: 'rang', full, txt: m[0], a: i, b: i + lon + m[0].length, f1: m[1], f2: m[2], tipus: 'files' }); i += lon + m[0].length; continue;
    }
    if ((m = RE_REF.exec(r2)) && !/^[\w(]/.test(r2.slice(m[0].length))) {
      out.push({ t: m[2] ? 'rang' : 'ref', full, txt: m[0], a: i, b: i + lon + m[0].length, x1: m[1], x2: m[2] }); i += lon + m[0].length; continue;
    }
    if (full) throw new Error('ref');
    if ((m = /^\d+(\.\d+)?([eE][+-]?\d+)?|^\.\d+([eE][+-]?\d+)?/.exec(rest))) { out.push({ t: 'n', v: parseFloat(m[0]), a: i, b: i + m[0].length }); i += m[0].length; continue; }
    if ((m = /^([A-Za-z_À-ÿ][\w.À-ÿ]*)\s*\(/.exec(rest))) { out.push({ t: 'fn', v: m[1].toUpperCase(), a: i, b: i + m[1].length }); i += m[0].length; continue; }
    if ((m = /^(TRUE|FALSE)(?![\w(])/i.exec(rest))) { out.push({ t: 'b', v: m[1].toUpperCase() === 'TRUE', a: i, b: i + m[0].length }); i += m[0].length; continue; }
    if ((m = /^[A-Za-z_][\w.]*/.exec(rest))) { out.push({ t: 'nom', v: m[0], a: i, b: i + m[0].length }); i += m[0].length; continue; }
    if ((m = /^(<>|<=|>=)/.exec(rest))) { out.push({ t: 'op', v: m[0], a: i, b: i + 2 }); i += 2; continue; }
    if ('+-*/^&=<>%(),;:'.includes(ch)) { out.push({ t: 'op', v: ch, a: i, b: i + 1 }); i++; continue; }
    throw new Error('caràcter ' + ch);
  }
  return out;
}

// ---------- anàlisi (Pratt) ----------
function parse(src) {
  const tk = tokens(src); let p = 0;
  const mira = () => tk[p]; const pren = () => tk[p++];
  const esOp = (v) => tk[p] && tk[p].t === 'op' && tk[p].v === v;
  const PREC = { '=': 1, '<>': 1, '<': 1, '>': 1, '<=': 1, '>=': 1, '&': 2, '+': 3, '-': 3, '*': 4, '/': 4, '^': 5 };
  function primari() {
    const t = pren();
    if (!t) throw new Error('final');
    if (t.t === 'n' || t.t === 's' || t.t === 'b' || t.t === 'e') return { t: t.t, v: t.v };
    if (t.t === 'ref') { const a = llegeixAdreca(t.x1); return { t: 'ref', full: t.full, r: a.r, c: a.c }; }
    if (t.t === 'rang') {
      if (t.tipus === 'cols') return { t: 'rang', full: t.full, r1: 0, c1: colDe(t.c1.replace('$', '')), r2: MAXR - 1, c2: colDe(t.c2.replace('$', '')) };
      if (t.tipus === 'files') return { t: 'rang', full: t.full, r1: +t.f1.replace('$', '') - 1, c1: 0, r2: +t.f2.replace('$', '') - 1, c2: MAXC - 1 };
      const a = llegeixAdreca(t.x1), b = llegeixAdreca(t.x2);
      return { t: 'rang', full: t.full, r1: Math.min(a.r, b.r), c1: Math.min(a.c, b.c), r2: Math.max(a.r, b.r), c2: Math.max(a.c, b.c) };
    }
    if (t.t === 'fn') {
      const args = [];
      if (esOp(')')) { p++; return { t: 'fn', n: t.v, a: args }; }
      for (;;) {
        if (esOp(',') || esOp(';')) args.push({ t: 'buit' });
        else if (esOp(')')) { args.push({ t: 'buit' }); }
        else args.push(expr(0));
        if (esOp(',') || esOp(';')) { p++; continue; }
        if (esOp(')')) { p++; break; }
        throw new Error('falta )');
      }
      return { t: 'fn', n: t.v, a: args };
    }
    if (t.t === 'nom') return { t: 'nom', v: t.v };
    if (t.t === 'taula') return { t: 'taula', nom: t.nom, spec: t.spec };
    if (t.t === 'op' && t.v === '(') { const e = expr(0); if (!esOp(')')) throw new Error('falta )'); p++; return e; }
    if (t.t === 'op' && t.v === '-') return { t: 'neg', a: expr(6) };
    if (t.t === 'op' && t.v === '+') return expr(6);
    throw new Error('inesperat ' + t.v);
  }
  function expr(min) {
    let e = primari();
    for (;;) {
      const t = mira();
      if (!t || t.t !== 'op') break;
      if (t.v === '%') { p++; e = { t: 'pct', a: e }; continue; }
      const pr = PREC[t.v];
      if (!pr || pr < min) break;
      p++;
      const d = expr(pr + 1);
      e = { t: 'op', o: t.v, a: e, b: d };
    }
    return e;
  }
  const arrel = expr(0);
  if (p < tk.length) throw new Error('sobra');
  return arrel;
}

const CAU = new Map();
export function analitza(f) {
  let a = CAU.get(f);
  if (a === undefined) {
    try { a = parse(f); } catch { a = null; }
    if (CAU.size > 20000) CAU.clear();
    CAU.set(f, a);
  }
  return a;
}

// ---------- reescriure referències (copiar, omplir, inserir files...) ----------
/** Aplica fn a cada referència: fn({full, r, c, absR, absC}) -> {r,c} | null (null = #REF!). */
export function reescriu(f, fn, gira = false) {
  let tk;
  try { tk = tokens(f); } catch { return f; }
  let out = '', ult = 0;
  const unaRef = (txt, full, rol) => {
    const m = /^(\$?)([A-Za-z]{1,3})(\$?)(\d{1,7})$/.exec(txt);
    const x = fn({ full, r: +m[4] - 1, c: colDe(m[2]), absC: !!m[1], absR: !!m[3], rol });
    if (!x || x.r < 0 || x.c < 0 || x.r >= MAXR || x.c >= MAXC) return null;
    return m[1] + nomCol(x.c) + m[3] + (x.r + 1);
  };
  for (const t of tk) {
    if (t.t !== 'ref' && t.t !== 'rang') continue;
    const pref = f.slice(t.a, t.b - t.txt.length);
    let nou;
    if (t.t === 'ref') nou = unaRef(t.x1, t.full);
    else if (t.tipus === 'cols') {
      const a = fn({ full: t.full, r: 0, c: colDe(t.c1.replace('$', '')), absC: t.c1[0] === '$', absR: true, nomesC: true, rol: 'a' });
      const b = fn({ full: t.full, r: 0, c: colDe(t.c2.replace('$', '')), absC: t.c2[0] === '$', absR: true, nomesC: true, rol: 'b' });
      nou = a && b && a.c >= 0 && b.c >= a.c ? (t.c1[0] === '$' ? '$' : '') + nomCol(a.c) + ':' + (t.c2[0] === '$' ? '$' : '') + nomCol(b.c) : null;
    } else if (t.tipus === 'files') {
      const a = fn({ full: t.full, r: +t.f1.replace('$', '') - 1, c: 0, absR: t.f1[0] === '$', absC: true, nomesR: true, rol: 'a' });
      const b = fn({ full: t.full, r: +t.f2.replace('$', '') - 1, c: 0, absR: t.f2[0] === '$', absC: true, nomesR: true, rol: 'b' });
      nou = a && b && a.r >= 0 && b.r >= a.r ? (t.f1[0] === '$' ? '$' : '') + (a.r + 1) + ':' + (t.f2[0] === '$' ? '$' : '') + (b.r + 1) : null;
    } else {
      const a = unaRef(t.x1, t.full, 'a'), b = unaRef(t.x2, t.full, 'b');
      const pa = a && llegeixAdreca(a), pb = b && llegeixAdreca(b);
      // rang girat: en copiar (A1:$B$2 -> B3:$B$2) s'endreça com fa Excel; en eliminar files, vol dir que ha desaparegut
      if (pa && pb && gira && pa.r >= pb.r && pa.c >= pb.c && (pa.r > pb.r || pa.c > pb.c)) nou = b + ':' + a;
      else if (pa && pb && gira && (pa.r > pb.r || pa.c > pb.c)) {
        const ma = /^(\$?)([A-Z]+)(\$?)(\d+)$/i.exec(a), mb = /^(\$?)([A-Z]+)(\$?)(\d+)$/i.exec(b);
        const [c1, c2] = pa.c <= pb.c ? [ma, mb] : [mb, ma], [r1, r2] = pa.r <= pb.r ? [ma, mb] : [mb, ma];
        nou = c1[1] + c1[2] + r1[3] + r1[4] + ':' + c2[1] + c2[2] + r2[3] + r2[4];
      } else nou = pa && pb && pa.r <= pb.r && pa.c <= pb.c ? a + ':' + b : null;
    }
    out += f.slice(ult, t.a) + (nou ? pref + nou : '#REF!');
    ult = t.b;
  }
  return out + f.slice(ult);
}
/** Mou les referències relatives dr files i dc columnes (copiar/enganxar, omplir). */
export const desplaca = (f, dr, dc) => (dr || dc ? reescriu(f, (x) => ({ r: x.absR || x.nomesC ? x.r : x.r + dr, c: x.absC || x.nomesR ? x.c : x.c + dc }), true) : f);

// ---------- traduir el que escriu la persona a la forma canònica ----------
const ALIES = {
  // català
  SUMA: 'SUM', MITJANA: 'AVERAGE', COMPTA: 'COUNT', COMPTAA: 'COUNTA', SI: 'IF', 'SI.ERROR': 'IFERROR', SIERROR: 'IFERROR', I: 'AND', O: 'OR', NO: 'NOT',
  ARRODONEIX: 'ROUND', 'ARRODONEIX.AMUNT': 'ROUNDUP', 'ARRODONEIX.AVALL': 'ROUNDDOWN', ENTER: 'INT', ABSOLUT: 'ABS', RESIDU: 'MOD', POTENCIA: 'POWER', ARREL: 'SQRT',
  'SUMA.SI': 'SUMIF', 'SUMA.SI.CONJUNT': 'SUMIFS', 'COMPTA.SI': 'COUNTIF', 'COMPTA.SI.CONJUNT': 'COUNTIFS', 'MITJANA.SI': 'AVERAGEIF',
  CERCAV: 'VLOOKUP', CERCAH: 'HLOOKUP', CERCAX: 'XLOOKUP', INDEX: 'INDEX', COINCIDEIX: 'MATCH', TRIA: 'CHOOSE', CONCATENA: 'CONCATENATE',
  ESQUERRA: 'LEFT', DRETA: 'RIGHT', MIG: 'MID', LLARG: 'LEN', MAJUSC: 'UPPER', MINUSC: 'LOWER', RETALLA: 'TRIM', SUBSTITUEIX: 'SUBSTITUTE', TROBA: 'FIND', CERCA: 'SEARCH',
  TEXT: 'TEXT', VALOR: 'VALUE', AVUI: 'TODAY', ARA: 'NOW', DATA: 'DATE', ANY: 'YEAR', MES: 'MONTH', DIA: 'DAY', 'DIA.SETMANA': 'WEEKDAY',
  PRODUCTE: 'PRODUCT', MEDIANA: 'MEDIAN', 'ES.BUIT': 'ISBLANK', 'ES.NUMERO': 'ISNUMBER', 'ES.TEXT': 'ISTEXT', 'ES.ERROR': 'ISERROR', FILA: 'ROW', COLUMNA: 'COLUMN',
  'SUMA.PRODUCTE': 'SUMPRODUCT', 'GRAN': 'LARGE', 'PETIT': 'SMALL', 'JERARQUIA': 'RANK', ALEATORI: 'RAND', 'ALEATORI.ENTRE': 'RANDBETWEEN', PAGAMENT: 'PMT',
  // castellà
  PROMEDIO: 'AVERAGE', CONTAR: 'COUNT', CONTARA: 'COUNTA', 'CONTAR.SI': 'COUNTIF', 'CONTAR.SI.CONJUNTO': 'COUNTIFS', 'SUMAR.SI': 'SUMIF', 'SUMAR.SI.CONJUNTO': 'SUMIFS',
  'PROMEDIO.SI': 'AVERAGEIF', Y: 'AND', REDONDEAR: 'ROUND', 'REDONDEAR.MAS': 'ROUNDUP', 'REDONDEAR.MENOS': 'ROUNDDOWN', ENTERO: 'INT', RESIDUO: 'MOD', RAIZ: 'SQRT',
  BUSCARV: 'VLOOKUP', BUSCARH: 'HLOOKUP', BUSCARX: 'XLOOKUP', INDICE: 'INDEX', COINCIDIR: 'MATCH', ELEGIR: 'CHOOSE', CONCATENAR: 'CONCATENATE', IZQUIERDA: 'LEFT',
  DERECHA: 'RIGHT', EXTRAE: 'MID', LARGO: 'LEN', MAYUSC: 'UPPER', MINUSC_: 'LOWER', ESPACIOS: 'TRIM', SUSTITUIR: 'SUBSTITUTE', ENCONTRAR: 'FIND', HALLAR: 'SEARCH',
  HOY: 'TODAY', AHORA: 'NOW', FECHA: 'DATE', 'AÑO': 'YEAR', 'DIASEM': 'WEEKDAY', PRODUCTO: 'PRODUCT', ESBLANCO: 'ISBLANK', ESNUMERO: 'ISNUMBER', ESTEXTO: 'ISTEXT',
  ESERROR: 'ISERROR', COLUMNA_: 'COLUMN', SUMAPRODUCTO: 'SUMPRODUCT', 'K.ESIMO.MAYOR': 'LARGE', 'K.ESIMO.MENOR': 'SMALL', 'ALEATORIO': 'RAND', 'ALEATORIO.ENTRE': 'RANDBETWEEN', PAGO: 'PMT',
  // francès
  SOMME: 'SUM', MOYENNE: 'AVERAGE', NB: 'COUNT', NBVAL: 'COUNTA', 'NB.SI': 'COUNTIF', 'NB.SI.ENS': 'COUNTIFS', 'SOMME.SI': 'SUMIF', 'SOMME.SI.ENS': 'SUMIFS',
  'MOYENNE.SI': 'AVERAGEIF', ET: 'AND', OU: 'OR', NON: 'NOT', ARRONDI: 'ROUND', 'ARRONDI.SUP': 'ROUNDUP', 'ARRONDI.INF': 'ROUNDDOWN', ENT: 'INT', RACINE: 'SQRT',
  RECHERCHEV: 'VLOOKUP', RECHERCHEH: 'HLOOKUP', RECHERCHEX: 'XLOOKUP', EQUIV: 'MATCH', CHOISIR: 'CHOOSE', CONCATENER: 'CONCATENATE', GAUCHE: 'LEFT', DROITE: 'RIGHT',
  STXT: 'MID', NBCAR: 'LEN', MAJUSCULE: 'UPPER', MINUSCULE: 'LOWER', SUPPRESPACE: 'TRIM', SUBSTITUE: 'SUBSTITUTE', TROUVE: 'FIND', CHERCHE: 'SEARCH', TEXTE: 'TEXT', CNUM: 'VALUE',
  AUJOURDHUI: 'TODAY', MAINTENANT: 'NOW', ANNEE: 'YEAR', MOIS: 'MONTH', JOUR: 'DAY', JOURSEM: 'WEEKDAY', PRODUIT: 'PRODUCT', MEDIANE: 'MEDIAN', ESTVIDE: 'ISBLANK',
  ESTNUM: 'ISNUMBER', ESTTEXTE: 'ISTEXT', ESTERREUR: 'ISERROR', LIGNE: 'ROW', COLONNE: 'COLUMN', SOMMEPROD: 'SUMPRODUCT', 'ALEA': 'RAND', 'ALEA.ENTRE.BORNES': 'RANDBETWEEN', VPM: 'PMT', SIERREUR: 'IFERROR',
};
Object.assign(ALIES, { CODIBARRES: 'BARCODE', 'CODI.BARRES': 'BARCODE', CODIGOBARRAS: 'BARCODE', 'CODIGO.BARRAS': 'BARCODE', CODEBARRE: 'BARCODE', 'CODE.BARRE': 'BARCODE',
  QR: 'QRCODE', CODIQR: 'QRCODE', 'CODI.QR': 'QRCODE', CODIGOQR: 'QRCODE', 'CODIGO.QR': 'QRCODE' });
ALIES.MINUSC = 'LOWER'; ALIES['ESBLANCO'] = 'ISBLANK';
const ALIES_N = Object.fromEntries(Object.entries(ALIES).map(([k, v]) => [k.normalize('NFD').replace(/[\u0300-\u036f]/g, ''), v]));

export function canonica(txt) {
  // txt sense el «=» inicial
  let s = txt, enStr = false, out = '';
  const ambPunticoma = (() => { let st = false; for (const ch of s) { if (ch === '"') st = !st; else if (ch === ';' && !st) return true; } return false; })();
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '"') { enStr = !enStr; out += ch; continue; }
    if (enStr) { out += ch; continue; }
    if (ambPunticoma && ch === ';') { out += ','; continue; }
    if (ambPunticoma && ch === ',' && /\d/.test(s[i - 1] || '') && /\d/.test(s[i + 1] || '')) { out += '.'; continue; }
    out += ch;
  }
  // noms de funció
  return out.replace(/("(?:[^"]|"")*")|([A-Za-zÀ-ÿ_][\wÀ-ÿ.]*)(\s*\()/g, (m, str, nom, par) => {
    if (str) return str;
    const N = nom.toUpperCase();
    const k = N.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const can = FUNCS[N] ? N : ALIES[N] || ALIES_N[k] || N;
    return can + par;
  });
}

// ---------- valors ----------
const DIA0 = Date.UTC(1899, 11, 30);
export const serialDe = (d) => (d.getTime() - DIA0) / 864e5;
export const dataDe = (n) => new Date(DIA0 + Math.round(n * 864e5));
const avuiSerial = () => { const d = new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - DIA0) / 864e5); };

function num(v) {
  if (esErr(v)) throw v;
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (v == null || v === '') return 0;
  const n = Number(String(v).replace(',', '.'));
  if (Number.isNaN(n)) throw E.VAL;
  return n;
}
function str(v) {
  if (esErr(v)) throw v;
  if (v instanceof Codi) return v.text;
  if (v == null) return '';
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (typeof v === 'number') return String(+v.toPrecision(15));
  return String(v);
}
function bool(v) {
  if (esErr(v)) throw v;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  if (v == null || v === '') return false;
  const s = String(v).toUpperCase();
  if (s === 'TRUE') return true; if (s === 'FALSE') return false;
  throw E.VAL;
}

/** Un rang ja resolt: llegeix cel·les a demanda. */
class Rang {
  constructor(ctx, fi, r1, c1, r2, c2) {
    const ext = ctx.extensio(fi);
    this.ctx = ctx; this.fi = fi; this.r1 = r1; this.c1 = c1;
    this.r2 = Math.min(r2, Math.max(r1, ext.r)); this.c2 = Math.min(c2, Math.max(c1, ext.c));
    this.rFull = r2; this.cFull = c2;
  }
  get files() { return this.r2 - this.r1 + 1; }
  get cols() { return this.c2 - this.c1 + 1; }
  val(i, j) { return this.ctx.valor(this.fi, this.r1 + i, this.c1 + j); }
  *valors() { for (let r = this.r1; r <= this.r2; r++) for (let c = this.c1; c <= this.c2; c++) yield this.ctx.valor(this.fi, r, c); }
}
/** Llista de valors plana a partir d'arguments (rangs, matrius, valors). */
function* plana(args, ambText = false) {
  for (const a of args) {
    if (a instanceof Rang) { for (const v of a.valors()) yield { v, deRang: true }; }
    else if (Array.isArray(a)) { for (const fila of a) for (const v of fila) yield { v, deRang: true }; }
    else yield { v: a, deRang: false };
  }
}
function nums(args) {
  const out = [];
  for (const { v, deRang } of plana(args)) {
    if (esErr(v)) throw v;
    if (deRang) { if (typeof v === 'number') out.push(v); }
    else if (v !== null && v !== undefined && v !== '') out.push(num(v));
  }
  return out;
}
function matriu(a) {
  if (a instanceof Rang) { const m = []; for (let i = 0; i < a.files; i++) { const f = []; for (let j = 0; j < a.cols; j++) f.push(a.val(i, j)); m.push(f); } return m; }
  if (Array.isArray(a)) return a;
  return [[a]];
}

// criteris de SUMIF/COUNTIF: ">5", "<>x", "a*", 3...
function criteri(c) {
  if (typeof c === 'number' || typeof c === 'boolean') return (v) => v === c || (typeof v === 'string' && v !== '' && Number(v) === c);
  let s = str(c), op = '=';
  const m = /^(<=|>=|<>|<|>|=)/.exec(s);
  if (m) { op = m[1]; s = s.slice(m[1].length); }
  const n = s !== '' && !Number.isNaN(Number(s)) ? Number(s) : null;
  if (n !== null) {
    return (v) => {
      if (typeof v !== 'number') return op === '<>' ? true : false;
      return op === '=' ? v === n : op === '<>' ? v !== n : op === '<' ? v < n : op === '>' ? v > n : op === '<=' ? v <= n : v >= n;
    };
  }
  const comodi = /[*?]/.test(s);
  const re = comodi ? new RegExp('^' + s.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/~\*/g, '\u0001').replace(/\*/g, '.*').replace(/\?/g, '.').replace(/\u0001/g, '\\*') + '$', 'i') : null;
  const sl = s.toLowerCase();
  const igual = (v) => (re ? re.test(str(v)) : (v == null ? '' : str(v)).toLowerCase() === sl);
  if (op === '=') return (v) => (s === '' ? v == null || v === '' : igual(v));
  if (op === '<>') return (v) => (s === '' ? !(v == null || v === '') : !igual(v));
  return (v) => { if (typeof v !== 'string') return false; const a = v.toLowerCase(); return op === '<' ? a < sl : op === '>' ? a > sl : op === '<=' ? a <= sl : a >= sl; };
}
function condicions(args, desde) {
  const parells = [];
  for (let i = desde; i + 1 < args.length; i += 2) parells.push([args[i], criteri(args[i + 1])]);
  return (i, j) => parells.every(([r, f]) => f(r instanceof Rang ? r.val(i, j) : matriu(r)[i]?.[j]));
}

function compara(a, b) {
  // ordre d'Excel: nombres < text < booleans
  const tip = (v) => (typeof v === 'number' ? 0 : typeof v === 'string' ? 1 : typeof v === 'boolean' ? 2 : -1);
  if (a == null || a === '') a = typeof b === 'string' ? '' : 0;
  if (b == null || b === '') b = typeof a === 'string' ? '' : 0;
  const ta = tip(a), tb = tip(b);
  if (ta !== tb) return ta - tb;
  if (ta === 1) { const x = a.toLowerCase(), y = b.toLowerCase(); return x < y ? -1 : x > y ? 1 : 0; }
  return a < b ? -1 : a > b ? 1 : 0;
}
function cercaEnLlista(vals, x, tipus) {
  // tipus 0: exacte; 1: el més gran <= (ordenat); -1: el més petit >= (ordenat desc)
  if (tipus === 0) {
    const f = typeof x === 'string' ? criteri(x.replace(/^([<>=])/, '=$1')) : null;
    for (let i = 0; i < vals.length; i++) {
      const v = vals[i];
      if (f ? f(v) : compara(v, x) === 0 && v !== null && v !== '') return i;
    }
    return -1;
  }
  let res = -1;
  for (let i = 0; i < vals.length; i++) {
    const v = vals[i]; if (v == null || v === '') continue;
    const k = compara(v, x);
    if (tipus === 1) { if (k <= 0) res = i; else break; } else { if (k >= 0) res = i; else break; }
  }
  return res;
}

const arrod = (x, d) => { const f = Math.pow(10, d); return Math.round((x + (x >= 0 ? 1 : -1) * Number.EPSILON * Math.abs(x)) * f) / f; };
function partsData(n) { const d = dataDe(Math.floor(num(n))); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), dw: d.getUTCDay() }; }
const serialYMD = (y, m, d) => (Date.UTC(y, m - 1, d) - DIA0) / 864e5;

// Funcions: reben els arguments ja avaluats (els rangs com a Rang). Les «mandroses» reben l'AST.
const MANDROSES = new Set(['IF', 'IFERROR', 'IFNA', 'IFS', 'AND', 'OR', 'CHOOSE', 'SWITCH', 'ROW', 'COLUMN', 'ROWS', 'COLUMNS', 'ISREF']);
export const FUNCS = {
  SUM: (a) => nums(a).reduce((s, x) => s + x, 0),
  AVERAGE: (a) => { const n = nums(a); if (!n.length) throw E.DIV; return n.reduce((s, x) => s + x, 0) / n.length; },
  AVERAGEA: (a) => { const n = [...plana(a)].map(({ v }) => (typeof v === 'number' ? v : typeof v === 'boolean' ? +v : v == null || v === '' ? null : 0)).filter((x) => x !== null); if (!n.length) throw E.DIV; return n.reduce((s, x) => s + x, 0) / n.length; },
  MIN: (a) => { const n = nums(a); return n.length ? Math.min(...n) : 0; },
  MAX: (a) => { const n = nums(a); return n.length ? Math.max(...n) : 0; },
  COUNT: (a) => { let k = 0; for (const { v, deRang } of plana(a)) if (typeof v === 'number' || (!deRang && v !== '' && v != null && !esErr(v) && !Number.isNaN(Number(v)))) k++; return k; },
  COUNTA: (a) => { let k = 0; for (const { v } of plana(a)) if (v !== null && v !== undefined && v !== '') k++; return k; },
  COUNTBLANK: (a) => { let k = 0; for (const { v } of plana(a)) if (v === null || v === undefined || v === '') k++; return k; },
  PRODUCT: (a) => nums(a).reduce((s, x) => s * x, 1),
  MEDIAN: (a) => { const n = nums(a).sort((x, y) => x - y); if (!n.length) throw E.NUM; const m = n.length >> 1; return n.length % 2 ? n[m] : (n[m - 1] + n[m]) / 2; },
  MODE: (a) => { const n = nums(a), k = new Map(); let best = null, bk = 1; for (const x of n) { const c = (k.get(x) || 0) + 1; k.set(x, c); if (c > bk) { bk = c; best = x; } } if (best === null) throw E.NA; return best; },
  'STDEV': (a) => Math.sqrt(FUNCS.VAR(a)), 'STDEV.S': (a) => Math.sqrt(FUNCS.VAR(a)), 'STDEV.P': (a) => Math.sqrt(FUNCS.VARP(a)), STDEVP: (a) => Math.sqrt(FUNCS.VARP(a)),
  VAR: (a) => { const n = nums(a); if (n.length < 2) throw E.DIV; const m = n.reduce((s, x) => s + x, 0) / n.length; return n.reduce((s, x) => s + (x - m) ** 2, 0) / (n.length - 1); },
  VARP: (a) => { const n = nums(a); if (!n.length) throw E.DIV; const m = n.reduce((s, x) => s + x, 0) / n.length; return n.reduce((s, x) => s + (x - m) ** 2, 0) / n.length; },
  'VAR.S': (a) => FUNCS.VAR(a), 'VAR.P': (a) => FUNCS.VARP(a),
  LARGE: ([r, k]) => { const n = nums([r]).sort((x, y) => y - x); const i = Math.floor(num(k)) - 1; if (i < 0 || i >= n.length) throw E.NUM; return n[i]; },
  SMALL: ([r, k]) => { const n = nums([r]).sort((x, y) => x - y); const i = Math.floor(num(k)) - 1; if (i < 0 || i >= n.length) throw E.NUM; return n[i]; },
  RANK: ([x, r, o]) => { const v = num(x), n = nums([r]); if (!n.includes(v)) throw E.NA; return (o && num(o) ? n.filter((y) => y < v) : n.filter((y) => y > v)).length + 1; },
  'RANK.EQ': (a) => FUNCS.RANK(a),
  SUMPRODUCT: (a) => { const ms = a.map(matriu); let s = 0; const f = ms[0].length, c = ms[0][0].length; for (const m of ms) if (m.length !== f || m[0].length !== c) throw E.VAL; for (let i = 0; i < f; i++) for (let j = 0; j < c; j++) { let p = 1; for (const m of ms) { const v = m[i][j]; p *= typeof v === 'number' ? v : 0; } s += p; } return s; },
  SUMIF: ([r, c, s]) => { const f = criteri(c), rs = s || r; let t = 0; for (let i = 0; i < r.files; i++) for (let j = 0; j < r.cols; j++) if (f(r.val(i, j))) { const v = rs instanceof Rang ? rs.ctx.valor(rs.fi, rs.r1 + i, rs.c1 + j) : rs; if (typeof v === 'number') t += v; } return t; },
  SUMIFS: (a) => { const s = a[0], ok = condicions(a, 1); let t = 0; for (let i = 0; i < s.files; i++) for (let j = 0; j < s.cols; j++) if (ok(i, j)) { const v = s.val(i, j); if (typeof v === 'number') t += v; } return t; },
  COUNTIF: ([r, c]) => { const f = criteri(c); let k = 0; for (const v of (r instanceof Rang ? r.valors() : [r])) if (f(v)) k++; return k; },
  COUNTIFS: (a) => { const r = a[0], ok = condicions(a, 0); let k = 0; for (let i = 0; i < r.files; i++) for (let j = 0; j < r.cols; j++) if (ok(i, j)) k++; return k; },
  AVERAGEIF: ([r, c, s]) => { const f = criteri(c), rs = s || r; let t = 0, k = 0; for (let i = 0; i < r.files; i++) for (let j = 0; j < r.cols; j++) if (f(r.val(i, j))) { const v = rs instanceof Rang ? rs.ctx.valor(rs.fi, rs.r1 + i, rs.c1 + j) : rs; if (typeof v === 'number') { t += v; k++; } } if (!k) throw E.DIV; return t / k; },
  AVERAGEIFS: (a) => { const s = a[0], ok = condicions(a, 1); let t = 0, k = 0; for (let i = 0; i < s.files; i++) for (let j = 0; j < s.cols; j++) if (ok(i, j)) { const v = s.val(i, j); if (typeof v === 'number') { t += v; k++; } } if (!k) throw E.DIV; return t / k; },
  MAXIFS: (a) => { const s = a[0], ok = condicions(a, 1); let m = null; for (let i = 0; i < s.files; i++) for (let j = 0; j < s.cols; j++) if (ok(i, j)) { const v = s.val(i, j); if (typeof v === 'number' && (m === null || v > m)) m = v; } return m ?? 0; },
  MINIFS: (a) => { const s = a[0], ok = condicions(a, 1); let m = null; for (let i = 0; i < s.files; i++) for (let j = 0; j < s.cols; j++) if (ok(i, j)) { const v = s.val(i, j); if (typeof v === 'number' && (m === null || v < m)) m = v; } return m ?? 0; },
  // matemàtiques
  ABS: ([x]) => Math.abs(num(x)), INT: ([x]) => Math.floor(num(x)), SIGN: ([x]) => Math.sign(num(x)), SQRT: ([x]) => { const v = num(x); if (v < 0) throw E.NUM; return Math.sqrt(v); },
  MOD: ([a, b]) => { const d = num(b); if (d === 0) throw E.DIV; const n = num(a); return n - d * Math.floor(n / d); },
  POWER: ([a, b]) => Math.pow(num(a), num(b)), EXP: ([x]) => Math.exp(num(x)), LN: ([x]) => { const v = num(x); if (v <= 0) throw E.NUM; return Math.log(v); },
  LOG: ([x, b]) => { const v = num(x); if (v <= 0) throw E.NUM; return Math.log(v) / Math.log(b === undefined ? 10 : num(b)); }, LOG10: ([x]) => Math.log10(num(x)),
  PI: () => Math.PI, RAND: () => Math.random(), RANDBETWEEN: ([a, b]) => { const x = Math.ceil(num(a)), y = Math.floor(num(b)); return x + Math.floor(Math.random() * (y - x + 1)); },
  ROUND: ([x, d]) => arrod(num(x), d === undefined ? 0 : Math.trunc(num(d))),
  ROUNDUP: ([x, d]) => { const f = Math.pow(10, d === undefined ? 0 : Math.trunc(num(d))), v = num(x); return (v >= 0 ? Math.ceil(+(v * f).toPrecision(15)) : Math.floor(+(v * f).toPrecision(15))) / f; },
  ROUNDDOWN: ([x, d]) => { const f = Math.pow(10, d === undefined ? 0 : Math.trunc(num(d))); return Math.trunc(+(num(x) * f).toPrecision(15)) / f; },
  TRUNC: ([x, d]) => FUNCS.ROUNDDOWN([x, d]),
  CEILING: ([x, s]) => { const v = num(x), p = s === undefined ? 1 : num(s); return p === 0 ? 0 : Math.ceil(v / p) * p; }, 'CEILING.MATH': (a) => FUNCS.CEILING(a),
  FLOOR: ([x, s]) => { const v = num(x), p = s === undefined ? 1 : num(s); if (p === 0) throw E.DIV; return Math.floor(v / p) * p; }, 'FLOOR.MATH': (a) => FUNCS.FLOOR(a),
  MROUND: ([x, m]) => { const p = num(m); return p === 0 ? 0 : Math.round(num(x) / p) * p; },
  EVEN: ([x]) => { const v = num(x); const r = Math.ceil(Math.abs(v) / 2) * 2; return v < 0 ? -r : r; }, ODD: ([x]) => { const v = num(x); let r = Math.ceil(Math.abs(v)); if (r % 2 === 0) r++; return v < 0 ? -r : r; },
  QUOTIENT: ([a, b]) => { const d = num(b); if (d === 0) throw E.DIV; return Math.trunc(num(a) / d); },
  FACT: ([x]) => { let n = Math.floor(num(x)), r = 1; if (n < 0) throw E.NUM; while (n > 1) r *= n--; return r; },
  GCD: (a) => nums(a).reduce((x, y) => { x = Math.abs(Math.floor(x)); y = Math.abs(Math.floor(y)); while (y) [x, y] = [y, x % y]; return x; }, 0),
  LCM: (a) => nums(a).reduce((x, y) => { const g = FUNCS.GCD([x, y]); return g ? Math.abs(x * y) / g : 0; }, 1),
  SIN: ([x]) => Math.sin(num(x)), COS: ([x]) => Math.cos(num(x)), TAN: ([x]) => Math.tan(num(x)), ASIN: ([x]) => Math.asin(num(x)), ACOS: ([x]) => Math.acos(num(x)), ATAN: ([x]) => Math.atan(num(x)),
  ATAN2: ([x, y]) => Math.atan2(num(y), num(x)), RADIANS: ([x]) => (num(x) * Math.PI) / 180, DEGREES: ([x]) => (num(x) * 180) / Math.PI,
  SUMSQ: (a) => nums(a).reduce((s, x) => s + x * x, 0),
  // lògica
  NOT: ([x]) => !bool(x), TRUE: () => true, FALSE: () => false,
  XOR: (a) => { let k = 0; for (const { v } of plana(a)) if (v !== null && v !== '' && bool(v)) k++; return k % 2 === 1; },
  // text
  CONCATENATE: (a) => a.map(str).join(''),
  CONCAT: (a) => { let s = ''; for (const { v } of plana(a)) s += str(v); return s; },
  TEXTJOIN: ([sep, buits, ...a]) => { const out = []; const ign = bool(buits); for (const { v } of plana(a)) { const s = str(v); if (!(ign && s === '')) out.push(s); } return out.join(str(sep)); },
  LEFT: ([s, n]) => str(s).slice(0, n === undefined ? 1 : num(n)),
  RIGHT: ([s, n]) => { const t = str(s), k = n === undefined ? 1 : num(n); return k ? t.slice(-k) : ''; },
  MID: ([s, a, n]) => str(s).substr(num(a) - 1, num(n)),
  LEN: ([s]) => str(s).length, UPPER: ([s]) => str(s).toUpperCase(), LOWER: ([s]) => str(s).toLowerCase(),
  PROPER: ([s]) => str(s).toLowerCase().replace(/(^|[^\p{L}])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()),
  TRIM: ([s]) => str(s).trim().replace(/ {2,}/g, ' '),
  CLEAN: ([s]) => str(s).replace(/[\x00-\x1f]/g, ''),
  SUBSTITUTE: ([s, a, b, n]) => { const t = str(s), x = str(a), y = str(b); if (!x) return t; if (n === undefined) return t.split(x).join(y); let k = num(n), i = -1; while (k-- > 0) { i = t.indexOf(x, i + 1); if (i < 0) return t; } return t.slice(0, i) + y + t.slice(i + x.length); },
  REPLACE: ([s, a, n, b]) => { const t = str(s), i = num(a) - 1; return t.slice(0, i) + str(b) + t.slice(i + num(n)); },
  FIND: ([x, s, a]) => { const i = str(s).indexOf(str(x), (a === undefined ? 1 : num(a)) - 1); if (i < 0) throw E.VAL; return i + 1; },
  SEARCH: ([x, s, a]) => { const pat = str(x).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.'); const re = new RegExp(pat, 'i'); const st = (a === undefined ? 1 : num(a)) - 1; const m = re.exec(str(s).slice(st)); if (!m) throw E.VAL; return m.index + st + 1; },
  REPT: ([s, n]) => str(s).repeat(Math.max(0, num(n))), EXACT: ([a, b]) => str(a) === str(b),
  VALUE: ([s]) => { if (typeof s === 'number') return s; const t = str(s).trim().replace(/\s/g, ''); const pct = t.endsWith('%'); const n = Number((pct ? t.slice(0, -1) : t).replace(',', '.')); if (t === '' || Number.isNaN(n)) throw E.VAL; return pct ? n / 100 : n; },
  NUMBERVALUE: (a) => FUNCS.VALUE(a),
  T: ([v]) => (typeof v === 'string' ? v : ''), N: ([v]) => (typeof v === 'number' ? v : typeof v === 'boolean' ? +v : 0),
  CHAR: ([n]) => String.fromCharCode(num(n)), CODE: ([s]) => { const t = str(s); if (!t) throw E.VAL; return t.charCodeAt(0); },
  UNICHAR: ([n]) => String.fromCodePoint(num(n)), UNICODE: ([s]) => str(s).codePointAt(0),
  TEXT: ([v, f]) => (globalThis.XLSX ? globalThis.XLSX.SSF.format(str(f), typeof v === 'number' ? v : num(v)) : str(v)),
  FIXED: ([v, d]) => num(v).toFixed(d === undefined ? 2 : num(d)),
  DOLLAR: ([v, d]) => num(v).toFixed(d === undefined ? 2 : num(d)),
  // dates
  TODAY: () => avuiSerial(), NOW: () => { const d = new Date(); return (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()) - DIA0) / 864e5; },
  DATE: ([y, m, d]) => { let a = Math.floor(num(y)); if (a < 1900) a += 1900; return serialYMD(a, Math.floor(num(m)), Math.floor(num(d))); },
  TIME: ([h, m, s]) => (num(h) * 3600 + num(m) * 60 + num(s)) / 86400 % 1,
  YEAR: ([n]) => partsData(n).y, MONTH: ([n]) => partsData(n).m, DAY: ([n]) => partsData(n).d,
  HOUR: ([n]) => Math.floor(((num(n) % 1) * 24) + 1e-9), MINUTE: ([n]) => Math.floor(((num(n) * 1440) % 60) + 1e-9), SECOND: ([n]) => Math.round((num(n) * 86400) % 60) % 60,
  WEEKDAY: ([n, t]) => { const dw = partsData(n).dw, k = t === undefined ? 1 : num(t); return k === 2 ? ((dw + 6) % 7) + 1 : k === 3 ? (dw + 6) % 7 : dw + 1; },
  WEEKNUM: ([n]) => { const d = partsData(n); const ini = serialYMD(d.y, 1, 1); const dwIni = partsData(ini).dw; return Math.floor((Math.floor(num(n)) - ini + dwIni) / 7) + 1; },
  ISOWEEKNUM: ([n]) => { const d = dataDe(Math.floor(num(n))); const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); const dn = (t.getUTCDay() + 6) % 7; t.setUTCDate(t.getUTCDate() - dn + 3); const f = new Date(Date.UTC(t.getUTCFullYear(), 0, 4)); return 1 + Math.round(((t - f) / 864e5 - 3 + ((f.getUTCDay() + 6) % 7)) / 7); },
  DAYS: ([a, b]) => Math.floor(num(a)) - Math.floor(num(b)),
  EDATE: ([n, m]) => { const d = partsData(n); const t = new Date(Date.UTC(d.y, d.m - 1 + Math.trunc(num(m)), 1)); const ult = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate(); return serialYMD(t.getUTCFullYear(), t.getUTCMonth() + 1, Math.min(d.d, ult)); },
  EOMONTH: ([n, m]) => { const d = partsData(n); return (Date.UTC(d.y, d.m + Math.trunc(num(m)), 0) - DIA0) / 864e5; },
  DATEDIF: ([a, b, u]) => {
    const x = partsData(a), y = partsData(b), U = str(u).toUpperCase(); const na = Math.floor(num(a)), nb = Math.floor(num(b));
    if (nb < na) throw E.NUM;
    let mesos = (y.y - x.y) * 12 + (y.m - x.m); if (y.d < x.d) mesos--;
    if (U === 'D') return nb - na; if (U === 'M') return mesos; if (U === 'Y') return Math.floor(mesos / 12);
    if (U === 'YM') return mesos % 12; if (U === 'MD') { let dd = y.d - x.d; if (dd < 0) dd += new Date(Date.UTC(y.y, y.m - 1, 0)).getUTCDate(); return dd; }
    if (U === 'YD') { let s = serialYMD(y.y, x.m, x.d); if (s > nb) s = serialYMD(y.y - 1, x.m, x.d); return nb - s; }
    throw E.NUM;
  },
  NETWORKDAYS: ([a, b, fest]) => {
    let x = Math.floor(num(a)), y = Math.floor(num(b)), sig = 1; if (y < x) { [x, y] = [y, x]; sig = -1; }
    const f = new Set(fest ? nums([fest]).map(Math.floor) : []); let k = 0;
    for (let d = x; d <= y; d++) { const dw = partsData(d).dw; if (dw !== 0 && dw !== 6 && !f.has(d)) k++; } return k * sig;
  },
  WORKDAY: ([a, n, fest]) => { let d = Math.floor(num(a)), k = Math.trunc(num(n)); const f = new Set(fest ? nums([fest]).map(Math.floor) : []); const p = k < 0 ? -1 : 1; while (k !== 0) { d += p; const dw = partsData(d).dw; if (dw !== 0 && dw !== 6 && !f.has(d)) k -= p; } return d; },
  DATEVALUE: ([s]) => { const v = interpretaData(str(s)); if (v === null) throw E.VAL; return Math.floor(v); },
  YEARFRAC: ([a, b]) => Math.abs(num(b) - num(a)) / 365,
  // informació
  ISBLANK: ([v]) => v === null || v === undefined, ISNUMBER: ([v]) => typeof v === 'number', ISTEXT: ([v]) => typeof v === 'string' && !esErr(v),
  ISNONTEXT: ([v]) => typeof v !== 'string', ISLOGICAL: ([v]) => typeof v === 'boolean', ISERROR: ([v]) => esErr(v), ISERR: ([v]) => esErr(v) && v !== E.NA, ISNA: ([v]) => v === E.NA,
  ISEVEN: ([v]) => Math.floor(num(v)) % 2 === 0, ISODD: ([v]) => Math.abs(Math.floor(num(v))) % 2 === 1,
  NA: () => E.NA,
  // cerca
  VLOOKUP: ([x, t, col, aprox]) => {
    if (esErr(x)) throw x; const m = matriu(t), c = Math.floor(num(col)) - 1;
    if (c < 0 || (m[0] && c >= m[0].length)) throw E.REF;
    const i = cercaEnLlista(m.map((f) => f[0]), x, aprox === undefined || bool(aprox) ? 1 : 0);
    if (i < 0) throw E.NA; return m[i][c];
  },
  HLOOKUP: ([x, t, fil, aprox]) => {
    if (esErr(x)) throw x; const m = matriu(t), r = Math.floor(num(fil)) - 1;
    if (r < 0 || r >= m.length) throw E.REF;
    const i = cercaEnLlista(m[0], x, aprox === undefined || bool(aprox) ? 1 : 0);
    if (i < 0) throw E.NA; return m[r][i];
  },
  MATCH: ([x, t, tipus]) => { if (esErr(x)) throw x; const m = matriu(t); const vals = m.length === 1 ? m[0] : m.map((f) => f[0]); const i = cercaEnLlista(vals, x, tipus === undefined ? 1 : Math.sign(num(tipus))); if (i < 0) throw E.NA; return i + 1; },
  XLOOKUP: ([x, b, r, siNo, mode]) => {
    if (esErr(x)) throw x; const mb = matriu(b), mr = matriu(r); const vert = mb.length > 1 || mb[0].length === 1;
    const vals = vert ? mb.map((f) => f[0]) : mb[0];
    let i = cercaEnLlista(vals, x, 0);
    const md = mode === undefined ? 0 : num(mode);
    if (i < 0 && md !== 0) { let best = -1; vals.forEach((v, k) => { if (typeof v !== typeof x) return; const c = compara(v, x); if ((md === -1 && c < 0 && (best < 0 || compara(v, vals[best]) > 0)) || (md === 1 && c > 0 && (best < 0 || compara(v, vals[best]) < 0))) best = k; }); i = best; }
    if (i < 0) { if (siNo !== undefined) return siNo; throw E.NA; }
    return vert ? (mr[i] ? (mr[i].length === 1 ? mr[i][0] : mr[i]) : E.REF) : mr.length === 1 ? mr[0][i] : mr.map((f) => [f[i]]);
  },
  LOOKUP: ([x, b, r]) => { const mb = matriu(b); const vert = mb.length > 1; const vals = vert ? mb.map((f) => f[0]) : mb[0]; const i = cercaEnLlista(vals, x, 1); if (i < 0) throw E.NA; if (!r) return vals[i]; const mr = matriu(r); return mr.length > 1 ? mr[i][0] : mr[0][i]; },
  INDEX: ([t, f, c]) => {
    if (t instanceof Rang) {
      let i = f === undefined ? 0 : Math.floor(num(f)) - 1, j = c === undefined ? 0 : Math.floor(num(c)) - 1;
      if (t.rFull - t.r1 === 0 && c === undefined) { j = i; i = 0; }
      if (i < 0 || j < 0 || t.r1 + i > t.rFull || t.c1 + j > t.cFull) throw E.REF;
      return t.ctx.valor(t.fi, t.r1 + i, t.c1 + j);
    }
    const m = matriu(t); let i = f === undefined ? 0 : num(f) - 1, j = c === undefined ? 0 : num(c) - 1;
    if (m.length === 1 && c === undefined) { j = i; i = 0; }
    if (!m[i] || m[i][j] === undefined) throw E.REF; return m[i][j];
  },
  TRANSPOSE: ([t]) => { const m = matriu(t); return m[0].map((_, j) => m.map((f) => f[j])); },
  // finances
  PMT: ([r, n, pv, fv, t]) => { const i = num(r), k = num(n), p = num(pv), f = fv === undefined ? 0 : num(fv), ty = t === undefined ? 0 : num(t); if (i === 0) return -(p + f) / k; const q = Math.pow(1 + i, k); return -(i * (p * q + f)) / ((1 + i * ty) * (q - 1)); },
  FV: ([r, n, pmt, pv, t]) => { const i = num(r), k = num(n), p = num(pmt), v = pv === undefined ? 0 : num(pv), ty = t === undefined ? 0 : num(t); if (i === 0) return -(v + p * k); const q = Math.pow(1 + i, k); return -(v * q + (p * (1 + i * ty) * (q - 1)) / i); },
  PV: ([r, n, pmt, fv, t]) => { const i = num(r), k = num(n), p = num(pmt), f = fv === undefined ? 0 : num(fv), ty = t === undefined ? 0 : num(t); if (i === 0) return -(f + p * k); const q = Math.pow(1 + i, k); return -(f + (p * (1 + i * ty) * (q - 1)) / i) / q; },
  NPV: ([r, ...a]) => { const i = num(r); return nums(a).reduce((s, x, k) => s + x / Math.pow(1 + i, k + 1), 0); },
  NPER: ([r, pmt, pv, fv]) => { const i = num(r), p = num(pmt), v = num(pv), f = fv === undefined ? 0 : num(fv); if (i === 0) return -(v + f) / p; return Math.log((p - f * i) / (p + v * i)) / Math.log(1 + i); },
  IRR: ([a, g]) => { const v = nums([a]); let x = g === undefined ? 0.1 : num(g); for (let k = 0; k < 100; k++) { let f = 0, d = 0; v.forEach((c, t) => { f += c / Math.pow(1 + x, t); d -= (t * c) / Math.pow(1 + x, t + 1); }); const nx = x - f / d; if (Math.abs(nx - x) < 1e-10) return nx; x = nx; } throw E.NUM; },
  // matrius dinàmiques senzilles
  UNIQUE: ([t]) => { const m = matriu(t), vist = new Set(), out = []; for (const f of m) { const k = JSON.stringify(f); if (!vist.has(k)) { vist.add(k); out.push(f); } } return out; },
  SORT: ([t, idx, ord]) => { const m = matriu(t).map((f) => [...f]); const c = idx === undefined ? 0 : num(idx) - 1, o = ord === undefined ? 1 : num(ord); return m.sort((a, b) => compara(a[c], b[c]) * o); },
  BARCODE: ([t, f]) => { const x = str(t); if (!x) return ''; return new Codi(x, f === undefined ? null : str(f)); },
  QRCODE: ([t]) => { const x = str(t); if (!x) return ''; return new Codi(x, 'QRCode'); },
  SEQUENCE: ([f, c, ini, pas]) => { const nf = num(f), nc = c === undefined ? 1 : num(c), a = ini === undefined ? 1 : num(ini), p = pas === undefined ? 1 : num(pas); const out = []; for (let i = 0; i < nf; i++) { const fila = []; for (let j = 0; j < nc; j++) fila.push(a + (i * nc + j) * p); out.push(fila); } return out; },
};
FUNCS['_XLFN.XLOOKUP'] = FUNCS.XLOOKUP; FUNCS['_XLFN.CONCAT'] = FUNCS.CONCAT; FUNCS['_XLFN.TEXTJOIN'] = FUNCS.TEXTJOIN; FUNCS['_XLFN.IFS'] = null;
for (const k of MANDROSES) FUNCS[k] = FUNCS[k] || true;
export const NOMS_FUNCIONS = Object.keys(FUNCS).filter((k) => !k.startsWith('_')).sort();

// ---------- avaluació ----------
const opNum = (o, a, b) => {
  const x = num(a), y = num(b);
  switch (o) {
    case '+': return x + y; case '-': return x - y; case '*': return x * y;
    case '/': if (y === 0) throw E.DIV; return x / y;
    case '^': { const r = Math.pow(x, y); if (Number.isNaN(r)) throw E.NUM; return r; }
  }
};
const unic = (v) => (v instanceof Rang ? (v.files === 1 && v.cols === 1 ? v.val(0, 0) : v.val(0, 0)) : Array.isArray(v) ? v[0][0] : v);

class Profund extends Error {}
export class Calculadora {
  /** llibre: { fulls: [{nom, cel: Map, calc: Map, ext:{r,c}}] } */
  constructor(llibre) { this.ll = llibre; this.estat = new Set(); this.prof = 0; }
  full(nom, fi) {
    if (nom == null) return fi;
    const k = this.ll.fulls.findIndex((f) => f.nom.toLowerCase() === nom.toLowerCase());
    if (k < 0) throw E.REF; return k;
  }
  extensio(fi) { return this.ll.fulls[fi].ext; }
  /** Taula pel nom (o, sense nom, la que conté la cel·la de la fórmula). */
  taula(nom, fi, r0, c0) {
    if (!nom) {
      const f = this.ll.fulls[fi];
      const t = (f.taules || []).find((x) => r0 >= x.r1 && r0 <= x.r2 && c0 >= x.c1 && c0 <= x.c2);
      return t ? { fi, t } : null;
    }
    const nl = nom.toLowerCase();
    for (let i = 0; i < this.ll.fulls.length; i++) {
      const t = (this.ll.fulls[i].taules || []).find((x) => String(x.nom).toLowerCase() === nl);
      if (t) return { fi: i, t };
    }
    return null;
  }
  /** Rang d'una referència estructurada: [#All], [#Data], [#Headers], [#Totals], [@Col], [Col], [Col1]:[Col2]. */
  areaTaula({ fi, t }, spec, fiForm, r0) {
    const items = [];
    let prof = 0, act = '';
    for (const ch of String(spec || '')) {
      if (ch === '[') { prof++; if (prof === 1) continue; }
      if (ch === ']') { prof--; if (prof === 0) continue; }
      if (ch === ',' && prof === 0) { items.push(act.trim()); act = ''; continue; }
      act += ch;
    }
    if (act.trim() || !items.length) items.push(act.trim());
    const dades = { r1: t.r1 + (t.cap || 0), r2: t.r2 - (t.total || 0) };
    let files = null, cols = null;
    const nomCol = (x) => x.replace(/'(.)/g, '$1').trim().toLowerCase();
    const colDeNom = (x) => { const k = (t.columnes || []).findIndex((c) => String(c.nom).toLowerCase() === nomCol(x)); if (k < 0) throw E.REF; return t.c1 + k; };
    for (let it of items) {
      if (!it) continue;
      if (it.startsWith('@')) { files = { r1: r0, r2: r0 }; it = it.slice(1).replace(/^\[|\]$/g, ''); if (!it) continue; }
      const lc = it.toLowerCase();
      if (lc === '#all') files = { r1: t.r1, r2: t.r2 };
      else if (lc === '#data') files = files || dades;
      else if (lc === '#headers') files = { r1: t.r1, r2: t.r1 };
      else if (lc === '#totals') files = { r1: t.r2, r2: t.r2 };
      else if (lc === '#this row') files = { r1: r0, r2: r0 };
      else {
        const parts = it.split(/\]\s*:\s*\[|:/);
        const a = colDeNom(parts[0]), b = parts[1] !== undefined ? colDeNom(parts[1]) : a;
        cols = { c1: Math.min(a, b), c2: Math.max(a, b) };
      }
    }
    files = files || dades; cols = cols || { c1: t.c1, c2: t.c2 };
    if (files.r1 === files.r2 && cols.c1 === cols.c2) return this.valor(fi, files.r1, cols.c1);
    return new Rang(this, fi, files.r1, cols.c1, files.r2, cols.c2);
  }
  valor(fi, r, c) {
    const f = this.ll.fulls[fi], k = r * MAXC + c, cel = f.cel.get(k);
    if (!cel) return null;
    if (!cel.f) return cel.v ?? null;
    if (f.calc.has(k)) return f.calc.get(k);
    return this.avaluaCel(fi, k, cel);
  }
  avaluaCel(fi, k, cel) {
    const f = this.ll.fulls[fi];
    const id = fi + ':' + k;
    if (this.estat.has(id)) return E.REF;   // referència circular
    if (this.prof > 900) throw new Profund();
    this.estat.add(id); this.prof++;
    let v;
    try {
      const ast = analitza(cel.f);
      if (!ast) v = cel.v ?? (this.ll.viu ? E.NAME : '');
      else {
        v = this.av(ast, fi, Math.floor(k / MAXC), k % MAXC);
        v = unic(v);
        if (v === undefined || v === null) v = 0;
        if (typeof v === 'number' && !Number.isFinite(v)) v = E.NUM;
      }
    } catch (e) {
      if (e instanceof Profund) { this.estat.delete(id); this.prof--; throw e; }
      if (e instanceof Err) v = e;
      else if (e instanceof NoSuportada) v = cel.v ?? E.NAME;
      else { v = cel.v ?? E.VAL; }
    }
    this.estat.delete(id); this.prof--;
    f.calc.set(k, v);
    return v;
  }
  /** Valor d'una fórmula quan cal (per dibuixar): calcula només el que es necessita. */
  valorDe(fi, k, cel) {
    const f = this.ll.fulls[fi];
    if (f.calc.has(k)) return f.calc.get(k);
    try { return this.avaluaCel(fi, k, cel); } catch (e) {
      if (!(e instanceof Profund)) throw e;
      // cadena molt llarga de dependències: tot el llibre en ordre (així cada pas és curt)
      this.estat.clear(); this.prof = 0;
      this.recalcula(false);
      return f.calc.has(k) ? f.calc.get(k) : cel.v;
    }
  }
  /** Oblida els resultats: es tornen a calcular quan calguin. */
  invalida() { for (const f of this.ll.fulls) f.calc = new Map(); }
  /** Calcula totes les fórmules del llibre (per desar). */
  recalcula(nou = true) {
    if (nou) this.invalida();
    this.estat.clear(); this.prof = 0;
    this.ll.fulls.forEach((f, fi) => {
      const claus = [...f.cel.keys()].filter((k) => f.cel.get(k).f && !f.calc.has(k)).sort((a, b) => a - b);
      const pendents = [];
      for (const k of claus) { if (f.calc.has(k)) continue; try { this.avaluaCel(fi, k, f.cel.get(k)); } catch (e) { if (!(e instanceof Profund)) throw e; this.estat.clear(); this.prof = 0; pendents.push(k); } }
      // cadenes de baix a dalt: a l'inrevés
      for (const k of pendents.reverse()) { if (f.calc.has(k)) continue; try { this.avaluaCel(fi, k, f.cel.get(k)); } catch { this.estat.clear(); this.prof = 0; f.calc.set(k, f.cel.get(k).v ?? E.REF); } }
    });
  }
  av(n, fi, r0, c0) {
    switch (n.t) {
      case 'n': case 's': case 'b': return n.v;
      case 'e': return n.v;
      case 'buit': return undefined;
      case 'ref': { const f = this.full(n.full, fi); return this.valor(f, n.r, n.c); }
      case 'rang': { const f = this.full(n.full, fi); return new Rang(this, f, n.r1, n.c1, n.r2, n.c2); }
      case 'nom': { const tr = this.taula(n.v, fi, r0, c0); if (tr) return this.areaTaula(tr, '', fi, r0); throw new NoSuportada(); }
      case 'taula': { const tr = this.taula(n.nom, fi, r0, c0); if (!tr) throw E.REF; return this.areaTaula(tr, n.spec, fi, r0); }
      case 'neg': return -num(unic(this.av(n.a, fi, r0, c0)));
      case 'pct': return num(unic(this.av(n.a, fi, r0, c0))) / 100;
      case 'op': {
        const a = unic(this.av(n.a, fi, r0, c0)), b = unic(this.av(n.b, fi, r0, c0));
        if (esErr(a)) throw a; if (esErr(b)) throw b;
        if (n.o === '&') return str(a) + str(b);
        if ('+-*/^'.includes(n.o)) return opNum(n.o, a, b);
        const k = compara(a, b);
        switch (n.o) { case '=': return k === 0; case '<>': return k !== 0; case '<': return k < 0; case '>': return k > 0; case '<=': return k <= 0; case '>=': return k >= 0; }
        throw E.VAL;
      }
      case 'fn': return this.crida(n, fi, r0, c0);
    }
    throw E.VAL;
  }
  crida(n, fi, r0, c0) {
    const nom = n.n.replace(/^_XLFN\./, '').replace(/^_XLWS\./, '');
    const av = (x) => this.av(x, fi, r0, c0);
    const avU = (x) => unic(av(x));
    switch (nom) {
      case 'IF': { const c = bool(avU(n.a[0])); const x = c ? n.a[1] : n.a[2]; return x === undefined ? c : x.t === 'buit' ? 0 : av(x); }
      case 'IFERROR': { let v; try { v = avU(n.a[0]); } catch (e) { if (e instanceof Err) v = e; else throw e; } return esErr(v) ? av(n.a[1]) : v; }
      case 'IFNA': { let v; try { v = avU(n.a[0]); } catch (e) { if (e instanceof Err) v = e; else throw e; } return v === E.NA ? av(n.a[1]) : v; }
      case 'IFS': { for (let i = 0; i + 1 < n.a.length; i += 2) if (bool(avU(n.a[i]))) return av(n.a[i + 1]); throw E.NA; }
      case 'SWITCH': { const x = avU(n.a[0]); let i = 1; for (; i + 1 < n.a.length; i += 2) if (compara(x, avU(n.a[i])) === 0) return av(n.a[i + 1]); if (i < n.a.length) return av(n.a[i]); throw E.NA; }
      case 'AND': case 'OR': {
        let res = nom === 'AND', vist = false;
        for (const x of n.a) {
          const v = av(x);
          for (const { v: y, deRang } of plana([v])) {
            if (esErr(y)) throw y;
            if (deRang && typeof y !== 'boolean' && typeof y !== 'number') continue;
            vist = true; const b = bool(y);
            if (nom === 'AND' && !b) res = false; if (nom === 'OR' && b) res = true;
          }
        }
        if (!vist) throw E.VAL; return res;
      }
      case 'CHOOSE': { const i = Math.floor(num(avU(n.a[0]))); if (i < 1 || i >= n.a.length) throw E.VAL; return av(n.a[i]); }
      case 'ROW': return n.a.length && n.a[0].t !== 'buit' ? (n.a[0].r ?? n.a[0].r1) + 1 : r0 + 1;
      case 'COLUMN': return n.a.length && n.a[0].t !== 'buit' ? (n.a[0].c ?? n.a[0].c1) + 1 : c0 + 1;
      case 'ROWS': { const x = n.a[0]; return x.t === 'rang' ? x.r2 - x.r1 + 1 : x.t === 'ref' ? 1 : matriu(av(x)).length; }
      case 'COLUMNS': { const x = n.a[0]; return x.t === 'rang' ? x.c2 - x.c1 + 1 : x.t === 'ref' ? 1 : matriu(av(x))[0].length; }
      case 'ISREF': return n.a[0] && (n.a[0].t === 'ref' || n.a[0].t === 'rang');
    }
    const fn = FUNCS[nom];
    if (typeof fn !== 'function') throw new NoSuportada();
    const args = n.a.map((x) => (x.t === 'buit' ? undefined : av(x)));
    // els arguments simples: si és un rang d'una cel·la i la funció espera valor, ja ho resol cada funció amb unic()
    const simples = !AGREGADES.has(nom);
    return fn(simples ? args.map((v, i) => (v instanceof Rang && !RANG_ARG[nom]?.includes(i) ? unic(v) : v)) : args);
  }
  /** Avalua una fórmula solta (barra d'estat, proves). */
  avalua(f, fi = 0) {
    const ast = analitza(f);
    if (!ast) return E.NAME;
    try { return unic(this.av(ast, fi, 0, 0)); } catch (e) { if (e instanceof Err) return e; return E.NAME; }
  }
}
// funcions que reben els rangs sencers
const AGREGADES = new Set(['SUM', 'AVERAGE', 'AVERAGEA', 'MIN', 'MAX', 'COUNT', 'COUNTA', 'COUNTBLANK', 'PRODUCT', 'MEDIAN', 'MODE', 'STDEV', 'STDEV.S', 'STDEV.P', 'STDEVP', 'VAR', 'VARP', 'VAR.S', 'VAR.P',
  'SUMPRODUCT', 'SUMIFS', 'COUNTIFS', 'AVERAGEIFS', 'MAXIFS', 'MINIFS', 'CONCAT', 'TEXTJOIN', 'XOR', 'GCD', 'LCM', 'SUMSQ', 'NPV', 'UNIQUE', 'SORT', 'TRANSPOSE']);
const RANG_ARG = {
  SUMIF: [0, 2], COUNTIF: [0], AVERAGEIF: [0, 2], VLOOKUP: [1], HLOOKUP: [1], MATCH: [1], XLOOKUP: [1, 2], LOOKUP: [1, 2], INDEX: [0], LARGE: [0], SMALL: [0], RANK: [1], 'RANK.EQ': [1],
  NETWORKDAYS: [2], WORKDAY: [2], IRR: [0],
};

// ---------- interpretar el que s'escriu a una cel·la ----------
/** Data escrita: d/m/a (ca, es, fr) o m/d/a (en). Retorna el número de sèrie o null. */
export function interpretaData(s, ordreMDA = false) {
  let m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(s.trim());
  let y, mo, d, h = 0, mi = 0, se = 0;
  if (m) {
    [d, mo] = ordreMDA ? [+m[2], +m[1]] : [+m[1], +m[2]]; y = +m[3]; if (y < 100) y += y < 50 ? 2000 : 1900;
    h = +(m[4] || 0); mi = +(m[5] || 0); se = +(m[6] || 0);
  } else if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(s.trim()))) {
    y = +m[1]; mo = +m[2]; d = +m[3]; h = +(m[4] || 0); mi = +(m[5] || 0); se = +(m[6] || 0);
  } else return null;
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59 || se > 59) return null;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCMonth() !== mo - 1) return null;
  return serialYMD(y, mo, d) + (h * 3600 + mi * 60 + se) / 86400;
}
