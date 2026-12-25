// Estil que es veu a cada cel·la: el de la «taula» (Dar formato como tabla) + el de la cel·la + els formats condicionals.
// La graella el fa servir per dibuixar i fitxers.js per desar-lo tal com es veu.
import { S } from './estat.js';
import { MAXC, desplaca, esErr, Codi } from './formules.js';
import { valorCel, formata } from './graella.js';
import { estilTaulaIntegrat } from './ooxml.js';

const buit = (v) => v === null || v === undefined || v === '';

/** Prepara les parts de l'estil integrat de cada taula (es crida en obrir, amb el tema del fitxer ja posat). */
export function preparaTaules(f) {
  for (const t of f.taules || []) t.parts = t.estil ? estilTaulaIntegrat(t.estil) : null;
}

/** Estil que la taula dona a la cel·la (r, c), o null si no és dins de cap taula. */
export function estilTaula(f, r, c) {
  const ts = f.taules;
  if (!ts || !ts.length) return null;
  for (const t of ts) {
    if (r < t.r1 || r > t.r2 || c < t.c1 || c > t.c2) continue;
    const P = t.parts || {};
    const cap = t.cap && r < t.r1 + t.cap, total = t.total && r > t.r2 - t.total;
    let s = {};
    if (cap) Object.assign(s, P.cap, t.dxfCap);
    else if (total) Object.assign(s, P.total, t.dxfTotal);
    else {
      const i = r - t.r1 - t.cap;
      if (t.bandes && P.banda) Object.assign(s, i % 2 === 0 ? P.banda : P.banda2 || {});
      if (t.bandesCol && P.banda && !t.bandes) Object.assign(s, (c - t.c1) % 2 === 0 ? P.banda : P.banda2 || {});
      if (t.primeraCol && c === t.c1) s.b = true;
      if (t.ultimaCol && c === t.c2) s.b = true;
      Object.assign(s, t.dxfDades, t.columnes && t.columnes[c - t.c1] && t.columnes[c - t.c1].dxf);
      if (P.horitzontals) { s.bt = s.bt || P.horitzontals; s.bb = s.bb || P.horitzontals; }
      if (P.interiors) { s.bt = s.bt || P.interiors; s.bb = s.bb || P.interiors; s.bl = s.bl || P.interiors; s.br = s.br || P.interiors; }
    }
    // vora de tota la taula
    const v = P.vora;
    if (v) { if (r === t.r1) s.bt = s.bt || v; if (r === t.r2) s.bb = s.bb || v; if (c === t.c1) s.bl = s.bl || v; if (c === t.c2) s.br = s.br || v; }
    if (P.voraBaix && r === t.r2) s.bb = s.bb || P.voraBaix;
    return s;
  }
  return null;
}

// ---------- formats condicionals ----------
const cau = new WeakMap();   // regla -> {clau, ...estadístiques del rang}
function valorsDe(f, cf) {
  const out = [];
  for (const q of cf.rangs) {
    const r2 = Math.min(q.r2, f.ext.r), c2 = Math.min(q.c2, f.ext.c);
    for (let r = q.r1; r <= r2; r++) for (let c = q.c1; c <= c2; c++) {
      const k = r * MAXC + c, cel = f.cel.get(k);
      out.push(cel ? valorCel(f, k, cel) : null);
    }
  }
  return out;
}
function estadistiques(f, cf, regla) {
  const clau = (S.versio || 0) + ':' + S.ll.fulls.indexOf(f);
  let e = cau.get(regla);
  if (e && e.clau === clau) return e;
  const vals = valorsDe(f, cf);
  const nums = vals.filter((v) => typeof v === 'number').sort((a, b) => a - b);
  const comptes = new Map();
  for (const v of vals) if (!buit(v)) { const k = typeof v === 'string' ? v.toLowerCase() : String(v); comptes.set(k, (comptes.get(k) || 0) + 1); }
  const mitjana = nums.length ? nums.reduce((s, x) => s + x, 0) / nums.length : 0;
  const desv = nums.length > 1 ? Math.sqrt(nums.reduce((s, x) => s + (x - mitjana) ** 2, 0) / (nums.length - 1)) : 0;
  e = { clau, nums, comptes, mitjana, desv };
  cau.set(regla, e);
  return e;
}
function punt(p, e, fi) {
  const n = e.nums;
  if (!n.length) return 0;
  const min = n[0], max = n[n.length - 1];
  switch (p.t) {
    case 'min': return min;
    case 'max': return max;
    case 'num': return +p.v;
    case 'percent': return min + ((max - min) * +p.v) / 100;
    case 'percentile': { const i = Math.max(0, Math.min(n.length - 1, ((n.length - 1) * +p.v) / 100)); const a = Math.floor(i); return n[a] + (n[Math.min(n.length - 1, a + 1)] - n[a]) * (i - a); }
    case 'formula': { const v = S.calc.avalua(p.v, fi); return typeof v === 'number' ? v : min; }
    default: return min;
  }
}
const hex2 = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function barreja(a, b, t) {
  const x = hex2(a), y = hex2(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
function avaluaFormula(fx, fi, dr, dc) {
  const g = dr || dc ? desplaca(fx, dr, dc) : fx;
  return S.calc.avalua(g, fi);
}
const veritat = (v) => (typeof v === 'boolean' ? v : typeof v === 'number' ? v !== 0 : typeof v === 'string' ? v.toUpperCase() === 'TRUE' : false);
function compara(a, b) {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  const x = String(a ?? '').toLowerCase(), y = String(b ?? '').toLowerCase();
  return x < y ? -1 : x > y ? 1 : 0;
}
function compleix(f, fi, cf, regla, r, c, v) {
  const q = cf.rangs[0], dr = r - q.r1, dc = c - q.c1;
  const text = () => (v instanceof Codi ? v.text : formata(v, null)).toLowerCase();
  switch (regla.tipus) {
    case 'cellIs': {
      if (buit(v) && !/equal/i.test(regla.op || '')) return false;
      const a = avaluaFormula(regla.formules[0] || '0', fi, dr, dc);
      const b = regla.formules[1] !== undefined ? avaluaFormula(regla.formules[1], fi, dr, dc) : null;
      const k = compara(v, a);
      switch (regla.op) {
        case 'greaterThan': return k > 0; case 'lessThan': return k < 0; case 'greaterThanOrEqual': return k >= 0; case 'lessThanOrEqual': return k <= 0;
        case 'equal': return k === 0; case 'notEqual': return k !== 0;
        case 'between': return compara(v, Math.min(a, b)) >= 0 && compara(v, Math.max(a, b)) <= 0;
        case 'notBetween': return compara(v, Math.min(a, b)) < 0 || compara(v, Math.max(a, b)) > 0;
      }
      return false;
    }
    case 'expression': return regla.formules[0] ? veritat(avaluaFormula(regla.formules[0], fi, dr, dc)) : false;
    case 'containsText': return !!regla.text && text().includes(regla.text.toLowerCase());
    case 'notContainsText': return !!regla.text && !text().includes(regla.text.toLowerCase());
    case 'beginsWith': return !!regla.text && text().startsWith(regla.text.toLowerCase());
    case 'endsWith': return !!regla.text && text().endsWith(regla.text.toLowerCase());
    case 'containsBlanks': return buit(v) || (typeof v === 'string' && !v.trim());
    case 'notContainsBlanks': return !(buit(v) || (typeof v === 'string' && !v.trim()));
    case 'containsErrors': return esErr(v);
    case 'notContainsErrors': return !esErr(v);
    case 'duplicateValues': case 'uniqueValues': {
      if (buit(v)) return false;
      const n = estadistiques(f, cf, regla).comptes.get(typeof v === 'string' ? v.toLowerCase() : String(v)) || 0;
      return regla.tipus === 'duplicateValues' ? n > 1 : n === 1;
    }
    case 'top10': {
      if (typeof v !== 'number') return false;
      const n = estadistiques(f, cf, regla).nums;
      let k = +(regla.rank || 10);
      if (regla.percent === '1') k = Math.max(1, Math.floor((n.length * k) / 100));
      const baix = regla.bottom === '1';
      const llindar = baix ? n[Math.min(n.length - 1, k - 1)] : n[Math.max(0, n.length - k)];
      return baix ? v <= llindar : v >= llindar;
    }
    case 'aboveAverage': {
      if (typeof v !== 'number') return false;
      const e = estadistiques(f, cf, regla);
      const sobre = regla.aboveAverage !== '0', igual = regla.equalAverage === '1';
      const ll = e.mitjana + (regla.stdDev ? (sobre ? 1 : -1) * +regla.stdDev * e.desv : 0);
      return sobre ? (igual ? v >= ll : v > ll) : (igual ? v <= ll : v < ll);
    }
  }
  return false;
}

/**
 * Estil final d'una cel·la per dibuixar-la: {s, barra}. s = estil fusionat (taula < cel·la < condicional),
 * barra = {pct, color, neg} si té una barra de dades.
 */
export function efectiu(f, fi, r, c, cel, k) {
  const t = estilTaula(f, r, c);
  let s = cel && cel.s ? (t ? { ...t, ...cel.s } : cel.s) : t;
  let barra = null;
  const cfs = f.condicionals;
  if (cfs && cfs.length) {
    let v;
    let calgut = false;
    const regles = [];
    for (const cf of cfs) {
      for (const q of cf.rangs) if (r >= q.r1 && r <= q.r2 && c >= q.c1 && c <= q.c2) { for (const rg of cf.regles) regles.push([cf, rg]); break; }
    }
    if (regles.length) {
      regles.sort((a, b) => a[1].prioritat - b[1].prioritat);
      v = cel ? valorCel(f, k, cel) : null;
      const afegit = {};
      for (const [cf, rg] of regles) {
        try {
          if (rg.tipus === 'colorScale' && rg.escala) {
            if (typeof v !== 'number' || afegit.bg) continue;
            const e = estadistiques(f, cf, rg), p = rg.escala.punts.map((x) => punt(x, e, fi)), cols = rg.escala.colors;
            let col;
            if (p.length >= 3 && cols.length >= 3) col = v <= p[1] ? barreja(cols[0], cols[1], p[1] > p[0] ? Math.max(0, Math.min(1, (v - p[0]) / (p[1] - p[0]))) : 0) : barreja(cols[1], cols[2], p[2] > p[1] ? Math.max(0, Math.min(1, (v - p[1]) / (p[2] - p[1]))) : 1);
            else if (cols.length >= 2) col = barreja(cols[0], cols[1], p[1] > p[0] ? Math.max(0, Math.min(1, (v - p[0]) / (p[1] - p[0]))) : 0);
            if (col) afegit.bg = col;
            continue;
          }
          if (rg.tipus === 'dataBar' && rg.barra) {
            if (typeof v !== 'number' || barra) continue;
            const e = estadistiques(f, cf, rg), p = rg.barra.punts.map((x) => punt(x, e, fi));
            const min = Math.min(p[0] ?? 0, 0), max = p[1] ?? 1;
            barra = { pct: max > min ? Math.max(0, Math.min(1, (v - min) / (max - min))) : 0, color: rg.barra.color };
            continue;
          }
          if (!rg.estil) continue;
          if (compleix(f, fi, cf, rg, r, c, v)) {
            for (const [kk, vv] of Object.entries(rg.estil)) if (!(kk in afegit)) afegit[kk] = vv;
            calgut = true;
            if (rg.atura) break;
          }
        } catch { /* una regla que no s'entén no fa res */ }
      }
      if (calgut || afegit.bg) s = { ...(s || {}), ...afegit };
    }
  }
  return { s: s || null, barra };
}
