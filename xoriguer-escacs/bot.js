// El bot: cerca alfa-beta amb aprofundiment iteratiu, per als escacs i per a les dames. Funciona sense connexió.
// tria(partida, nivell 1..8, ms) -> { id, punts } (punts des de qui juga; ±MAT = mat).
import { de, a, corona, tipus, EP } from './escacs.js';

const INF = 1e6; export const MAT = 100000;
/** Nivells: profunditat màxima, temps, soroll (centèsimes de peó) i probabilitat de badar. */
export const NIVELLS = [null,
  { p: 1, ms: 200, soroll: 220, bada: 0.28 }, { p: 1, ms: 200, soroll: 110, bada: 0.12 }, { p: 2, ms: 300, soroll: 70, bada: 0.05 },
  { p: 3, ms: 500, soroll: 35, bada: 0.015 }, { p: 4, ms: 800, soroll: 15, bada: 0 }, { p: 6, ms: 1200, soroll: 0, bada: 0 },
  { p: 10, ms: 1800, soroll: 0, bada: 0 }, { p: 40, ms: 3500, soroll: 0, bada: 0 },
  { p: 40, ms: 300, soroll: 0, bada: 0 }];   // 9 = anàlisi: sempre dona la puntuació (sense obertures)
class Prou extends Error {}

// ---- Taula de transposicions compartida ----
const TT = 1 << 19, tk = new Int32Array(TT), tk1 = new Int32Array(TT), tm = new Int32Array(TT), ts = new Int32Array(TT), td = new Int16Array(TT);   // td = prof*4 + tipus

// =================== Escacs ===================
const VAL = [0, 100, 320, 330, 500, 950, 20000];
const PASSAT_M = [0, 5, 8, 15, 30, 55, 95, 0], PASSAT_E = [0, 12, 18, 35, 65, 115, 180, 0];
const fp = [new Int8Array(10), new Int8Array(10)], fmin = [new Int8Array(10), new Int8Array(10)];
function valoraEscacs(j) {
  const t = j.t; let mg = j.mg, eg = j.eg;
  const pB = fp[0], pN = fp[1], mB = fmin[0], mN = fmin[1];   // peons per columna; fila del peó més endarrerit (blanques) / més alt (negres)
  pB.fill(0); pN.fill(0); mB.fill(9); mN.fill(-1);
  let aB = 0, aN = 0;
  for (let s = 0; s < 120; s++) {
    if (s & 0x88) { s += 7; continue; }
    const p = t[s]; if (!p) continue;
    const c = (s & 7) + 1, r = s >> 4;
    if (p === 1) { pB[c]++; if (r < mB[c]) mB[c] = r; } else if (p === -1) { pN[c]++; if (r > mN[c]) mN[c] = r; } else if (p === 3) aB++; else if (p === -3) aN++;
  }
  if (aB > 1) { mg += 25; eg += 45; } if (aN > 1) { mg -= 25; eg -= 45; }
  for (let s = 0; s < 120; s++) {
    if (s & 0x88) { s += 7; continue; }
    const p = t[s]; if (!p) continue;
    const c = (s & 7) + 1, r = s >> 4;
    if (p === 1) {
      if (pB[c] > 1) { mg -= 6; eg -= 12; }
      if (!pB[c - 1] && !pB[c + 1]) { mg -= 12; eg -= 14; }
      if (mN[c] <= r && mN[c - 1] <= r && mN[c + 1] <= r) { mg += PASSAT_M[r]; eg += PASSAT_E[r]; }
    } else if (p === -1) {
      if (pN[c] > 1) { mg += 6; eg += 12; }
      if (!pN[c - 1] && !pN[c + 1]) { mg += 12; eg += 14; }
      if (mB[c] >= r && mB[c - 1] >= r && mB[c + 1] >= r) { mg -= PASSAT_M[7 - r]; eg -= PASSAT_E[7 - r]; }
    } else if (p === 4) { if (!pB[c]) mg += pN[c] ? 12 : 24; } else if (p === -4) { if (!pN[c]) mg -= pB[c] ? 12 : 24; }
    else if (p === 3 || p === -3) {   // mobilitat dels alfils
      let k = 0; for (const d of [15, 17, -15, -17]) for (let x = s + d; !(x & 0x88); x += d) { k++; if (t[x]) break; }
      const v = (k - 6) * 4; if (p > 0) { mg += v; eg += v; } else { mg -= v; eg -= v; }
    } else if (p === 6) { if (r < 2) for (let k = -1; k <= 1; k++) if (c + k > 0 && c + k < 9 && t[s + 16 + k] !== 1) mg -= pB[c + k] ? 8 : 18; }
    else if (p === -6) { if (r > 5) for (let k = -1; k <= 1; k++) if (c + k > 0 && c + k < 9 && t[s - 16 + k] !== -1) mg += pN[c + k] ? 8 : 18; }
  }
  const f = Math.min(24, j.fase);
  let v = (mg * f + eg * (24 - f)) / 24;
  if (j.fase <= 4 && Math.abs(eg) > 250) {   // final guanyat: acosta els reis i empeny el rei que perd cap a la vora
    const g = eg > 0 ? 1 : -1, r1 = j.rei[g > 0 ? 0 : 1], r2 = j.rei[g > 0 ? 1 : 0];
    const dx = Math.abs((r1 & 7) - (r2 & 7)), dy = Math.abs((r1 >> 4) - (r2 >> 4)), vora = Math.max(Math.abs((r2 & 7) * 2 - 7), Math.abs((r2 >> 4) * 2 - 7));
    v += g * (vora * 8 + (14 - dx - dy) * 5);
  }
  return Math.round(v * j.torn) + 8;
}
class CercaEscacs {
  constructor(j) { this.j = j; this.nodes = 0; this.fi = Infinity; this.k1 = new Int32Array(256); this.k2 = new Int32Array(256); this.h = new Int32Array(128 * 128 * 2); }
  mira() { if ((++this.nodes & 1023) === 0 && performance.now() > this.fi) throw new Prou(); }
  ordena(l, tt, ply) {
    const t = this.j.t, h = this.h, o = this.j.torn > 0 ? 0 : 16384, k1 = this.k1[ply], k2 = this.k2[ply];
    const p = l.map((m) => {
      if (m === tt) return 1e9;
      const v = Math.abs(t[a(m)]);
      if (v || tipus(m) === EP) return 1e8 + (v || 1) * 1000 - Math.abs(t[de(m)]) + corona(m) * 5000;
      if (corona(m)) return 9e7 + corona(m);
      if (m === k1) return 8e7; if (m === k2) return 7.9e7;
      return h[o + de(m) * 128 + a(m)];
    });
    for (let i = 1; i < l.length; i++) { const m = l[i], x = p[i]; let k = i - 1; while (k >= 0 && p[k] < x) { p[k + 1] = p[k]; l[k + 1] = l[k]; k--; } p[k + 1] = x; l[k + 1] = m; }
    return l;
  }
  quieta(al, be, ply) {
    this.mira();
    const j = this.j, v = valoraEscacs(j);
    if (v >= be) return v; if (v > al) al = v;
    if (ply > 100) return v;
    let mil = v;
    for (const m of this.ordena(j.genera(true), 0, 255)) {
      if (!corona(m) && v + VAL[Math.abs(j.t[a(m)]) || 1] + 180 < al) continue;
      // no canvia una peça bona per una de dolenta si està defensada per un peó
      const val = Math.abs(j.t[de(m)]), cap = Math.abs(j.t[a(m)]);
      if (val > cap + 1 && cap && this.peoDefensa(a(m), -j.torn)) continue;
      if (!j.fes(m)) continue;
      const s = -this.quieta(-be, -al, ply + 1); j.desfes();
      if (s > mil) { mil = s; if (s > al) { al = s; if (s >= be) break; } }
    }
    return mil;
  }
  peoDefensa(s, g) { const t = this.j.t, x = s - 15 * g, y = s - 17 * g; return (!(x & 0x88) && t[x] === g) || (!(y & 0x88) && t[y] === g); }
  cerca(p, al, be, ply, nul) {
    const j = this.j;
    if (ply && (j.mig >= 100 || j.repetides() >= 1 || j.insuficient())) return 0;
    const esc = j.escac(); if (esc) p++;
    if (p <= 0) return this.quieta(al, be, ply);
    this.mira();
    if (ply > 90) return valoraEscacs(j);
    const pv = be - al > 1, i = j.h1 & (TT - 1); let tt = 0;
    if (tk[i] === j.h2 && tk1[i] === j.h1) {
      tt = tm[i];
      if (ply && !pv && td[i] >> 2 >= p) {
        let s = ts[i]; if (s > MAT - 500) s -= ply; else if (s < -MAT + 500) s += ply;
        const k = td[i] & 3; if (k === 0 || (k === 1 && s >= be) || (k === 2 && s <= al)) return s;
      }
    }
    if (!pv && !esc && ply) {
      const v = valoraEscacs(j);
      if (p <= 4 && v - 90 * p >= be && Math.abs(be) < MAT - 500) return v;
      if (nul && p >= 3 && v >= be && j.fase > 2) { j.fesNul(); const s = -this.cerca(p - 3 - (p >> 2), -be, -be + 1, ply + 1, false); j.desfesNul(); if (s >= be && s < MAT - 500) return s; }
    }
    let mil = -INF, mm = 0, n = 0; const al0 = al;
    for (const m of this.ordena(j.genera(), tt, ply)) {
      const quiet = !j.t[a(m)] && !corona(m) && tipus(m) !== EP;
      if (!j.fes(m)) continue;
      n++;
      let s;
      if (n === 1) s = -this.cerca(p - 1, -be, -al, ply + 1, true);
      else {
        let r = 0;
        if (quiet && !esc && p >= 3 && n > 3) { r = 1 + (n > 10 ? 1 : 0) + (p > 6 ? 1 : 0); if (pv) r--; }
        s = -this.cerca(p - 1 - r, -al - 1, -al, ply + 1, true);
        if (s > al && r > 0) s = -this.cerca(p - 1, -al - 1, -al, ply + 1, true);
        if (s > al && s < be) s = -this.cerca(p - 1, -be, -al, ply + 1, true);
      }
      j.desfes();
      if (s > mil) {
        mil = s; mm = m;
        if (s > al) { al = s; if (s >= be) { if (quiet) { if (this.k1[ply] !== m) { this.k2[ply] = this.k1[ply]; this.k1[ply] = m; } const q = (j.torn > 0 ? 0 : 16384) + de(m) * 128 + a(m); this.h[q] = Math.min(6e7, this.h[q] + p * p); } break; } }
      }
    }
    if (!n) return esc ? -MAT + ply : 0;
    let s = mil; if (s > MAT - 500) s += ply; else if (s < -MAT + 500) s -= ply;
    tk[i] = j.h2; tk1[i] = j.h1; tm[i] = mm; ts[i] = s; td[i] = p * 4 + (mil >= be ? 1 : mil <= al0 ? 2 : 0);
    return mil;
  }
}

// =================== Dames ===================
function valoraDames(j) {
  const t = j.t, n = j.n, g = j.torn, vola = j.v.vola, D = vola ? 330 : 150;
  let v = 0, pb = 0, pn = 0, db = 0, dn = 0;
  for (let s = 0; s < t.length; s++) {
    const p = t[s]; if (!p) continue;
    const r = (s / n) | 0, c = s % n, cen = Math.min(c, n - 1 - c);
    if (p === 1) { pb++; v += 100 + r * 3 + (r >= n - 3 ? (r - n + 4) * 8 : 0) + cen * 2; if (r === 0) v += 9; }
    else if (p === -1) { pn++; const q = n - 1 - r; v -= 100 + q * 3 + (q >= n - 3 ? (q - n + 4) * 8 : 0) + cen * 2; if (q === 0) v -= 9; }
    else if (p === 2) { db++; v += D + Math.min(cen, r, n - 1 - r) * 4; } else { dn++; v -= D + Math.min(cen, r, n - 1 - r) * 4; }
  }
  const tb = pb + db * 2.5, tn = pn + dn * 2.5;
  if (tb !== tn) v += (tb - tn) * 60 / Math.max(3, tb + tn);   // amb avantatge, interessa canviar peces
  if (!pb && !pn && db + dn <= 4 && Math.min(db, dn) === 1 && Math.abs(db - dn) < 2) v = v / 6;   // 1 contra 1-2 dames: gairebé sempre taules
  return Math.round(v * g) + 3;
}
class CercaDames {
  constructor(j) { this.j = j; this.nodes = 0; this.fi = Infinity; this.h = new Int32Array(100 * 100 * 2); }
  mira() { if ((++this.nodes & 255) === 0 && performance.now() > this.fi) throw new Prou(); }
  cerca(p, al, be, ply) {
    this.mira();
    const j = this.j;
    if (ply && (j.repetides() >= 1 || j.mig >= j.v.limit)) return 0;
    const l = j.legals();
    if (!l.length) return -MAT + ply;
    if (p <= 0 && (!l[0].caps.length || ply > 60)) return valoraDames(j);   // amb captures obligades no es para mai
    if (l.length === 1 && ply < 50) p++;
    const i = (j.h1 ^ 0x5A5A5) & (TT - 1); let tt = -1;
    if (tk[i] === j.h2 && tk1[i] === j.h1) {
      tt = tm[i];
      if (ply && td[i] >> 2 >= p) { let s = ts[i]; if (s > MAT - 500) s -= ply; else if (s < -MAT + 500) s += ply; const k = td[i] & 3; if (k === 0 || (k === 1 && s >= be) || (k === 2 && s <= al)) return s; }
    }
    const o = j.torn > 0 ? 0 : 10000, clau = (m) => m.de * 100 + m.a;
    if (l.length > 1) { for (const m of l) m.o = (clau(m) === tt ? 1e9 : 0) + m.caps.length * 1e7 + (m.cor ? 5e6 : 0) + this.h[o + clau(m)]; l.sort((x, y) => y.o - x.o); }
    let mil = -INF, mm = -1, n = 0; const al0 = al;
    for (const m of l) {
      n++; j.fes(m); let s;
      if (n === 1) s = -this.cerca(p - 1, -be, -al, ply + 1);
      else { const r = n > 4 && p >= 4 && !m.caps.length && !m.cor ? 1 : 0; s = -this.cerca(p - 1 - r, -al - 1, -al, ply + 1); if (s > al && (r || s < be)) s = -this.cerca(p - 1, -be, -al, ply + 1); }
      j.desfes();
      if (s > mil) { mil = s; mm = clau(m); if (s > al) { al = s; if (s >= be) { if (!m.caps.length) this.h[o + mm] = Math.min(4e6, this.h[o + mm] + p * p); break; } } }
    }
    let s = mil; if (s > MAT - 500) s += ply; else if (s < -MAT + 500) s -= ply;
    tk[i] = j.h2; tk1[i] = j.h1; tm[i] = mm; ts[i] = s; td[i] = Math.max(0, p) * 4 + (mil >= be ? 1 : mil <= al0 ? 2 : 0);
    return mil;
  }
}

// ---- Obertures (escacs): línies habituals; el bot en segueix una mentre la partida hi coincideix ----
const OBERTURES = `e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6 c2c3 e8g8
e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3 d7d6 e1g1 e8g8
e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8e7 e1g1 e8g8
e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6 d4c6 b7c6 e4e5 d8e7 d1e2 f6d5
e2e4 e7e5 g1f3 g8f6 f3e5 d7d6 e5f3 f6e4 d2d4 d6d5 f1d3
e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 c1e3 e7e5 d4b3
e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g8f6 b1c3 e7e5 d4b5 d7d6
e2e4 c7c5 g1f3 e7e6 d2d4 c5d4 f3d4 a7a6 f1d3 g8f6 e1g1
e2e4 c7c5 b1c3 b8c6 g2g3 g7g6 f1g2 f8g7 d2d3
e2e4 e7e6 d2d4 d7d5 b1c3 g8f6 c1g5 f8e7 e4e5 f6d7
e2e4 e7e6 d2d4 d7d5 e4e5 c7c5 c2c3 b8c6 g1f3 d8b6
e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5 e4g3 f5g6 h2h4 h7h6
e2e4 c7c6 d2d4 d7d5 e4e5 c8f5 g1f3 e7e6 f1e2
e2e4 d7d5 e4d5 d8d5 b1c3 d5a5 d2d4 g8f6 g1f3 c8f5
e2e4 d7d6 d2d4 g8f6 b1c3 g7g6 g1f3 f8g7 f1e2 e8g8
d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8 g1f3 h7h6 g5h4
d2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 e7e6 e2e3 b8d7 f1d3
d2d4 d7d5 c2c4 d5c4 g1f3 g8f6 e2e3 e7e6 f1c4 c7c5 e1g1
d2d4 d7d5 g1f3 g8f6 c1f4 e7e6 e2e3 f8d6 f4g3 e8g8
d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 e2e3 e8g8 f1d3 d7d5 g1f3 c7c5
d2d4 g8f6 c2c4 e7e6 g1f3 b7b6 g2g3 c8b7 f1g2 f8e7 e1g1 e8g8
d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8 f1e2 e7e5
d2d4 g8f6 c2c4 g7g6 b1c3 d7d5 c4d5 f6d5 e2e4 d5c3 b2c3 f8g7
c2c4 e7e5 b1c3 g8f6 g1f3 b8c6 g2g3 d7d5 c4d5 f6d5 f1g2
c2c4 c7c5 g1f3 g8f6 b1c3 b8c6 g2g3 g7g6 f1g2 f8g7
g1f3 d7d5 g2g3 g8f6 f1g2 e7e6 e1g1 f8e7 d2d3 e8g8`.split('\n').map((l) => l.split(' '));

/** Tria la jugada. `atzar` es pot canviar a les proves. */
export function tria(partida, nivell = 4, ms = 0, atzar = Math.random) {
  const N = NIVELLS[nivell] || NIVELLS[4], j = partida.pos, esc = partida.joc === 'escacs';
  const legals = partida.legals();
  if (!legals.length) return null;
  if (esc && nivell >= 3 && nivell < 9 && !partida.ini && partida.ids.length < 16) {
    const l = OBERTURES.filter((o) => o.length > partida.ids.length && partida.ids.every((x, i) => x === o[i])).map((o) => o[partida.ids.length]);
    if (l.length) return { id: l[Math.floor(atzar() * l.length)], punts: 0, prof: 0 };
  }
  if (legals.length === 1 && nivell < 9) return { id: legals[0].id, punts: null, prof: 0 };
  if (atzar() < N.bada) return { id: legals[Math.floor(atzar() * legals.length)].id, punts: null, prof: 0 };
  tk.fill(0); tk1.fill(0);
  const C = esc ? new CercaEscacs(j) : new CercaDames(j), t0 = performance.now(), limit = ms || N.ms;
  C.fi = t0 + limit;
  const n0 = esc ? j.n : j.pila.length;
  let arrel = legals.map((l) => ({ l, s: 0 })), millor = arrel[0], prof = 0;
  if (N.soroll || !esc) arrel = arrel.sort(() => atzar() - 0.5);
  try {
    for (let p = 1; p <= N.p + (esc ? 0 : 2); p++) {
      let al = -INF; const ara = [];
      for (const r of arrel) {
        j.fes(r.l.m);
        let s;
        // amb soroll cal la puntuació exacta de cada jugada; sense, n'hi ha prou de saber si millora
        if (N.soroll || !ara.length) s = -C.cerca(p - 1, -INF, INF, 1, true);
        else { s = -C.cerca(p - 1, -al - 1, -al, 1, true); if (s > al) s = -C.cerca(p - 1, -INF, -al, 1, true); }
        j.desfes();
        r.s = s; ara.push(r);
        if (s > al) { al = s; if (p > 1 && !N.soroll) millor = r; }
      }
      arrel.sort((x, y) => y.s - x.s); millor = arrel[0]; prof = p;
      if (Math.abs(millor.s) > MAT - 500 && p > MAT - Math.abs(millor.s)) break;
      if (performance.now() - t0 > limit * 0.55) break;
    }
  } catch (e) {
    if (!(e instanceof Prou)) throw e;
    while ((esc ? j.n : j.pila.length) > n0) { if (esc && !j.pila[(j.n - 1) * 9]) j.desfesNul(); else j.desfes(); }
  }
  if (N.soroll) {
    // les jugades que guanyen o perden de cop no es toquen: el soroll només barreja les semblants
    let mil = -Infinity; const u = () => (atzar() + atzar() + atzar() - 1.5) / 1.5;
    for (const r of arrel) { const v = r.s + (Math.abs(r.s) > MAT - 500 ? 0 : u() * N.soroll); if (v > mil) { mil = v; millor = r; } }
  }
  return { id: millor.l.id, punts: millor.s, prof, nodes: C.nodes };
}
