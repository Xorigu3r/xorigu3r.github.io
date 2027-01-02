// Regles dels escacs, sense pantalla. Tauler 0x88 (casella = fila*16 + columna, fila 0 = la de les blanques), amb fer/desfer
// ràpid perquè també el fa servir el bot. Peces: 1 peó, 2 cavall, 3 alfil, 4 torre, 5 dama, 6 rei (negatives = negres).
// La valoració (taules PeSTO, mig joc i final) es porta al dia a cada jugada.
export const PEO = 1, CAVALL = 2, ALFIL = 3, TORRE = 4, DAMA = 5, REI = 6;
const LLETRA = ' PNBRQK';
const DIR = { 2: [14, 18, 31, 33, -14, -18, -31, -33], 3: [15, 17, -15, -17], 4: [1, 16, -1, -16], 5: [1, 16, -1, -16, 15, 17, -15, -17], 6: [1, 16, -1, -16, 15, 17, -15, -17] };
export const EP = 1, ROC = 2, DOBLE = 3;
export const de = (m) => m & 127, a = (m) => (m >> 7) & 127, corona = (m) => (m >> 14) & 7, tipus = (m) => (m >> 17) & 3;
const fesM = (d, x, p, f) => d | (x << 7) | (p << 14) | (f << 17);

// ---- Taules PeSTO (Ronald Friederich, domini públic), vistes des de les blanques: la primera fila és la 8 ----
const MGV = [0, 82, 337, 365, 477, 1025, 0], EGV = [0, 94, 281, 297, 512, 936, 0], FASE = [0, 0, 1, 1, 2, 4, 0];
const MG = [null,
  [0,0,0,0,0,0,0,0, 98,134,61,95,68,126,34,-11, -6,7,26,31,65,56,25,-20, -14,13,6,21,23,12,17,-23, -27,-2,-5,12,17,6,10,-25, -26,-4,-4,-10,3,3,33,-12, -35,-1,-20,-23,-15,24,38,-22, 0,0,0,0,0,0,0,0],
  [-167,-89,-34,-49,61,-97,-15,-107, -73,-41,72,36,23,62,7,-17, -47,60,37,65,84,129,73,44, -9,17,19,53,37,69,18,22, -13,4,16,13,28,19,21,-8, -23,-9,12,10,19,17,25,-16, -29,-53,-12,-3,-1,18,-14,-19, -105,-21,-58,-33,-17,-28,-19,-23],
  [-29,4,-82,-37,-25,-42,7,-8, -26,16,-18,-13,30,59,18,-47, -16,37,43,40,35,50,37,-2, -4,5,19,50,37,37,7,-2, -6,13,13,26,34,12,10,4, 0,15,15,15,14,27,18,10, 4,15,16,0,7,21,33,1, -33,-3,-14,-21,-13,-12,-39,-21],
  [32,42,32,51,63,9,31,43, 27,32,58,62,80,67,26,44, -5,19,26,36,17,45,61,16, -24,-11,7,26,24,35,-8,-20, -36,-26,-12,-1,9,-7,6,-23, -45,-25,-16,-17,3,0,-5,-33, -44,-16,-20,-9,-1,11,-6,-71, -19,-13,1,17,16,7,-37,-26],
  [-28,0,29,12,59,44,43,45, -24,-39,-5,1,-16,57,28,54, -13,-17,7,8,29,56,47,57, -27,-27,-16,-16,-1,17,-2,1, -9,-26,-9,-10,-2,-4,3,-3, -14,2,-11,-2,-5,2,14,5, -35,-8,11,2,8,15,-3,1, -1,-18,-9,10,-15,-25,-31,-50],
  [-65,23,16,-15,-56,-34,2,13, 29,-1,-20,-7,-8,-4,-38,-29, -9,24,2,-16,-20,6,22,-22, -17,-20,-12,-27,-30,-25,-14,-36, -49,-1,-27,-39,-46,-44,-33,-51, -14,-14,-22,-46,-44,-30,-15,-27, 1,7,-8,-64,-43,-16,9,8, -15,36,12,-54,8,-28,24,14]];
const EG = [null,
  [0,0,0,0,0,0,0,0, 178,173,158,134,147,132,165,187, 94,100,85,67,56,53,82,84, 32,24,13,5,-2,4,17,17, 13,9,-3,-7,-7,-8,3,-1, 4,7,-6,1,0,-5,-1,-8, 13,8,8,10,13,0,2,-7, 0,0,0,0,0,0,0,0],
  [-58,-38,-13,-28,-31,-27,-63,-99, -25,-8,-25,-2,-9,-25,-24,-52, -24,-20,10,9,-1,-9,-19,-41, -17,3,22,22,22,11,8,-18, -18,-6,16,25,16,17,4,-18, -23,-3,-1,15,10,-3,-20,-22, -42,-20,-10,-5,-2,-20,-23,-44, -29,-51,-23,-15,-22,-18,-50,-64],
  [-14,-21,-11,-8,-7,-9,-17,-24, -8,-4,7,-12,-3,-13,-4,-14, 2,-8,0,-1,-2,6,0,4, -3,9,12,9,14,10,3,2, -6,3,13,19,7,10,-3,-9, -12,-3,8,10,13,3,-7,-15, -14,-18,-7,-1,4,-9,-15,-27, -23,-9,-23,-5,-9,-16,-5,-17],
  [13,10,18,15,12,12,8,5, 11,13,13,11,-3,3,8,3, 7,7,7,5,4,-3,-5,-3, 4,3,13,1,2,1,-1,2, 3,5,8,4,-5,-6,-8,-11, -4,0,-5,-1,-7,-12,-8,-16, -6,-6,0,2,-9,-9,-11,-3, -9,2,3,-1,-5,-13,4,-20],
  [-9,22,22,27,27,19,10,20, -17,20,32,41,58,25,30,0, -20,6,9,49,47,35,19,9, 3,22,24,45,57,40,57,36, -18,28,19,47,31,34,39,23, -16,-27,15,6,9,17,10,5, -22,-23,-30,-16,-16,-23,-36,-32, -33,-28,-22,-43,-5,-32,-20,-41],
  [-74,-35,-18,-18,-11,15,4,-17, -12,17,14,17,17,38,23,11, 10,17,23,15,20,45,44,13, -8,22,24,27,26,33,26,3, -18,-4,21,24,27,23,9,-11, -19,-3,11,21,23,16,7,-9, -27,-11,4,13,14,4,-5,-17, -53,-34,-21,-11,-28,-14,-24,-43]];
const TMG = [], TEG = [];   // [peça+6][casella] ja amb el valor i el signe
for (let p = -6; p <= 6; p++) {
  const m = new Int16Array(128), e = new Int16Array(128), t = Math.abs(p);
  if (t) for (let s = 0; s < 128; s++) if (!(s & 0x88)) {
    const r = s >> 4, c = s & 7, i = (p > 0 ? 7 - r : r) * 8 + c, g = p > 0 ? 1 : -1;
    m[s] = g * (MGV[t] + MG[t][i]); e[s] = g * (EGV[t] + EG[t][i]);
  }
  TMG.push(m); TEG.push(e);
}
// ---- Zobrist (dues meitats de 32 bits, sempre iguals) ----
let sem = 0x2F6E2B1;
const rnd = () => { sem ^= sem << 13; sem ^= sem >>> 17; sem ^= sem << 5; return sem | 0; };
const taula = (n) => { const x = new Int32Array(n); for (let i = 0; i < n; i++) x[i] = rnd(); return x; };
const Z1 = taula(13 * 128), Z2 = taula(13 * 128), ZR1 = taula(16), ZR2 = taula(16), ZE1 = taula(128), ZE2 = taula(128), ZT1 = rnd(), ZT2 = rnd();
const MROC = new Uint8Array(128).fill(15); MROC[4] = 12; MROC[0] = 13; MROC[7] = 14; MROC[0x74] = 3; MROC[0x70] = 7; MROC[0x77] = 11;

export const INICIAL = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const S = 9;   // enters que es desen per jugada

export class Escacs {
  constructor(fen = INICIAL) {
    this.t = new Int8Array(128);
    this.pila = new Int32Array(S * 4096); this.n = 0;
    this.llegeix(fen);
  }
  llegeix(fen) {
    const [pos, torn, roc, ep, mig, num] = fen.trim().split(/\s+/);
    this.t.fill(0); this.h1 = this.h2 = this.mg = this.eg = this.fase = 0; this.n = 0; this.rei = [-1, -1];
    pos.split('/').forEach((f, i) => { let c = 0; for (const x of f) { if (/\d/.test(x)) c += +x; else { const k = LLETRA.indexOf(x.toUpperCase()); this.posa((7 - i) * 16 + c++, x === x.toLowerCase() ? -k : k); } } });
    this.torn = torn === 'b' ? -1 : 1;
    this.roc = 0; for (const x of roc || '') { const k = 'KQkq'.indexOf(x); if (k >= 0) this.roc |= 1 << k; }
    this.ep = ep && ep !== '-' ? nomASq(ep) : -1; this.mig = +mig || 0; this.num = +num || 1;
    this.h1 ^= ZR1[this.roc]; this.h2 ^= ZR2[this.roc];
    if (this.ep >= 0) { this.h1 ^= ZE1[this.ep]; this.h2 ^= ZE2[this.ep]; }
    if (this.torn < 0) { this.h1 ^= ZT1; this.h2 ^= ZT2; }
  }
  fen() {
    let r = '';
    for (let f = 7; f >= 0; f--) { let b = 0; for (let c = 0; c < 8; c++) { const p = this.t[f * 16 + c]; if (!p) b++; else { if (b) r += b; b = 0; const l = LLETRA[Math.abs(p)]; r += p > 0 ? l : l.toLowerCase(); } } if (b) r += b; if (f) r += '/'; }
    return `${r} ${this.torn > 0 ? 'w' : 'b'} ${[...'KQkq'].filter((x, i) => this.roc >> i & 1).join('') || '-'} ${this.ep < 0 ? '-' : sqANom(this.ep)} ${this.mig} ${this.num}`;
  }
  posa(s, p) { this.t[s] = p; const i = (p + 6) * 128 + s; this.h1 ^= Z1[i]; this.h2 ^= Z2[i]; this.mg += TMG[p + 6][s]; this.eg += TEG[p + 6][s]; this.fase += FASE[p < 0 ? -p : p]; if (p === 6) this.rei[0] = s; else if (p === -6) this.rei[1] = s; }
  treu(s) { const p = this.t[s]; this.t[s] = 0; const i = (p + 6) * 128 + s; this.h1 ^= Z1[i]; this.h2 ^= Z2[i]; this.mg -= TMG[p + 6][s]; this.eg -= TEG[p + 6][s]; this.fase -= FASE[p < 0 ? -p : p]; return p; }

  /** El bàndol `g` (1 blanques, -1 negres) ataca la casella s? */
  atacat(s, g) {
    const t = this.t;
    let x = s - 15 * g; if (!(x & 0x88) && t[x] === g) return true;
    x = s - 17 * g; if (!(x & 0x88) && t[x] === g) return true;
    const cav = DIR[2]; for (let i = 0; i < 8; i++) { x = s + cav[i]; if (!(x & 0x88) && t[x] === 2 * g) return true; }
    const d = DIR[5];
    for (let i = 0; i < 8; i++) {
      const v = d[i], recte = i < 4; x = s + v;
      if (x & 0x88) continue;
      if (t[x] === 6 * g) return true;
      while (!(x & 0x88)) { const p = t[x]; if (p) { if (p === 5 * g || p === (recte ? 4 : 3) * g) return true; break; } x += v; }
    }
    return false;
  }
  escac() { return this.atacat(this.rei[this.torn > 0 ? 0 : 1], -this.torn); }

  /** Jugades pseudolegals (poden deixar el rei en escac: fes() torna false i cal desfer). */
  genera(nomesCaptures = false, out = []) {
    const t = this.t, g = this.torn;
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = t[s] * g; if (p <= 0) continue;
      if (p === 1) {
        const cor = (s >> 4) === (g > 0 ? 6 : 1), x = s + 16 * g;
        if (!t[x]) {
          if (cor) { out.push(fesM(s, x, 5, 0)); if (!nomesCaptures) out.push(fesM(s, x, 2, 0), fesM(s, x, 4, 0), fesM(s, x, 3, 0)); }
          else if (!nomesCaptures) { out.push(fesM(s, x, 0, 0)); if ((s >> 4) === (g > 0 ? 1 : 6) && !t[x + 16 * g]) out.push(fesM(s, x + 16 * g, 0, DOBLE)); }
        }
        for (let k = 15; k <= 17; k += 2) {
          const y = s + k * g; if (y & 0x88) continue;
          if (t[y] * g < 0) { if (cor) { out.push(fesM(s, y, 5, 0)); if (!nomesCaptures) out.push(fesM(s, y, 2, 0), fesM(s, y, 4, 0), fesM(s, y, 3, 0)); } else out.push(fesM(s, y, 0, 0)); }
          else if (y === this.ep) out.push(fesM(s, y, 0, EP));
        }
      } else {
        const d = DIR[p], llisca = p >= 3 && p <= 5;
        for (let i = 0; i < d.length; i++) {
          let x = s + d[i];
          while (!(x & 0x88)) {
            const q = t[x] * g;
            if (q > 0) break;
            if (q < 0) { out.push(fesM(s, x, 0, 0)); break; }
            if (!nomesCaptures) out.push(fesM(s, x, 0, 0));
            if (!llisca) break;
            x += d[i];
          }
        }
        if (p === 6 && !nomesCaptures) {
          const b = g > 0 ? 0 : 2, r = g > 0 ? 4 : 0x74;
          if (s === r && this.roc >> b & 3 && !this.atacat(r, -g)) {
            if (this.roc >> b & 1 && !t[r + 1] && !t[r + 2] && !this.atacat(r + 1, -g)) out.push(fesM(r, r + 2, 0, ROC));
            if (this.roc >> b & 2 && !t[r - 1] && !t[r - 2] && !t[r - 3] && !this.atacat(r - 1, -g)) out.push(fesM(r, r - 2, 0, ROC));
          }
        }
      }
    }
    return out;
  }
  /** Fa la jugada. Torna false si és il·legal (el rei queda en escac): llavors ja està desfeta. */
  fes(m) {
    const f = de(m), x = a(m), k = tipus(m), g = this.torn, P = this.pila;
    let i = this.n * S; if (i + S > P.length) { this.pila = new Int32Array(P.length * 2); this.pila.set(P); }
    const Q = this.pila;
    Q[i] = m; Q[i + 2] = this.roc; Q[i + 3] = this.ep; Q[i + 4] = this.mig; Q[i + 5] = this.h1; Q[i + 6] = this.h2; Q[i + 7] = 0; this.n++;
    let cap = 0;
    if (k === EP) cap = this.treu(x - 16 * g); else if (this.t[x]) cap = this.treu(x);
    Q[i + 1] = cap;
    const p = this.treu(f);
    this.posa(x, corona(m) ? corona(m) * g : p);
    if (k === ROC) { if (x > f) this.posa(x - 1, this.treu(x + 1)); else this.posa(x + 1, this.treu(x - 2)); }
    if (this.ep >= 0) { this.h1 ^= ZE1[this.ep]; this.h2 ^= ZE2[this.ep]; }
    this.ep = -1;
    if (k === DOBLE) {   // només compta si un peó rival la pot fer servir (si no, dues posicions iguals no ho semblarien)
      const l = x - 1, r = x + 1;
      if ((!(l & 0x88) && this.t[l] === -g) || (!(r & 0x88) && this.t[r] === -g)) { this.ep = x - 16 * g; this.h1 ^= ZE1[this.ep]; this.h2 ^= ZE2[this.ep]; }
    }
    const nr = this.roc & MROC[f] & MROC[x];
    if (nr !== this.roc) { this.h1 ^= ZR1[this.roc] ^ ZR1[nr]; this.h2 ^= ZR2[this.roc] ^ ZR2[nr]; this.roc = nr; }
    this.mig = cap || p === g ? 0 : this.mig + 1;
    if (g < 0) this.num++;
    this.torn = -g; this.h1 ^= ZT1; this.h2 ^= ZT2;
    if (this.atacat(this.rei[g > 0 ? 0 : 1], -g)) { this.desfes(); return false; }
    return true;
  }
  desfes() {
    const Q = this.pila, i = --this.n * S, m = Q[i], f = de(m), x = a(m), k = tipus(m), g = -this.torn;
    this.torn = g; if (g < 0) this.num--;
    let p = this.treu(x); if (corona(m)) p = g;
    this.posa(f, p);
    if (k === ROC) { if (x > f) this.posa(x + 1, this.treu(x - 1)); else this.posa(x - 2, this.treu(x + 1)); }
    if (Q[i + 1]) this.posa(k === EP ? x - 16 * g : x, Q[i + 1]);
    this.roc = Q[i + 2]; this.ep = Q[i + 3]; this.mig = Q[i + 4]; this.h1 = Q[i + 5]; this.h2 = Q[i + 6];
  }
  fesNul() {
    const Q = this.pila, i = this.n++ * S;
    Q[i] = 0; Q[i + 3] = this.ep; Q[i + 4] = this.mig; Q[i + 5] = this.h1; Q[i + 6] = this.h2;
    if (this.ep >= 0) { this.h1 ^= ZE1[this.ep]; this.h2 ^= ZE2[this.ep]; this.ep = -1; }
    this.mig = 0; this.torn = -this.torn; this.h1 ^= ZT1; this.h2 ^= ZT2;
  }
  desfesNul() { const Q = this.pila, i = --this.n * S; this.torn = -this.torn; this.ep = Q[i + 3]; this.mig = Q[i + 4]; this.h1 = Q[i + 5]; this.h2 = Q[i + 6]; }

  legals() { return this.genera().filter((m) => { if (!this.fes(m)) return false; this.desfes(); return true; }); }
  /** Quantes vegades ha sortit abans aquesta posició. */
  repetides() {
    let r = 0; const Q = this.pila;
    for (let k = this.n - 2, fi = Math.max(0, this.n - this.mig); k >= fi; k -= 2) if (Q[k * S + 5] === this.h1 && Q[k * S + 6] === this.h2) r++;
    return r;
  }
  /** Material insuficient per fer mat (rei sol, rei i una peça menor, o alfils tots del mateix color). */
  insuficient() {
    let men = 0, cav = 0, col = 0;
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = Math.abs(this.t[s]);
      if (p === 1 || p === 4 || p === 5) return false;
      if (p === 2) { cav++; men++; } else if (p === 3) { men++; col |= ((s >> 4) + (s & 7)) & 1 ? 1 : 2; }
    }
    return men <= 1 || (!cav && col !== 3);
  }
  nomesRei(g) { for (let s = 0; s < 120; s++) if (!(s & 0x88) && this.t[s] * g > 0 && this.t[s] !== 6 * g) return false; return true; }
  /** null si la partida continua, o { g: 1 | -1 | 0, m: motiu }. */
  final() {
    if (!this.legals().length) return this.escac() ? { g: -this.torn, m: 'mat' } : { g: 0, m: 'ofegat' };
    if (this.insuficient()) return { g: 0, m: 'material' };
    if (this.repetides() >= 2) return { g: 0, m: 'repeticio' };
    if (this.mig >= 100) return { g: 0, m: 'cinquanta' };
    return null;
  }
  id(m) { return sqANom(de(m)) + sqANom(a(m)) + (corona(m) ? LLETRA[corona(m)].toLowerCase() : ''); }
  /** Notació algebraica (abans de fer la jugada). */
  san(m) {
    const f = de(m), x = a(m), p = Math.abs(this.t[f]);
    let r;
    if (tipus(m) === ROC) r = x > f ? 'O-O' : 'O-O-O';
    else {
      const cap = this.t[x] || tipus(m) === EP;
      if (p === 1) r = (cap ? sqANom(f)[0] + 'x' : '') + sqANom(x) + (corona(m) ? '=' + LLETRA[corona(m)] : '');
      else {
        const altres = this.legals().filter((y) => y !== m && a(y) === x && Math.abs(this.t[de(y)]) === p);
        let q = '';
        if (altres.length) { const n = sqANom(f); q = altres.every((y) => (de(y) & 7) !== (f & 7)) ? n[0] : altres.every((y) => de(y) >> 4 !== f >> 4) ? n[1] : n; }
        r = LLETRA[p] + q + (cap ? 'x' : '') + sqANom(x);
      }
    }
    this.fes(m);
    if (this.escac()) r += this.legals().length ? '+' : '#';
    this.desfes();
    return r;
  }
}
export const sqANom = (s) => 'abcdefgh'[s & 7] + ((s >> 4) + 1);
export const nomASq = (n) => (n.charCodeAt(1) - 49) * 16 + n.charCodeAt(0) - 97;
export function perft(j, d) { let n = 0; for (const m of j.genera()) if (j.fes(m)) { n += d > 1 ? perft(j, d - 1) : 1; j.desfes(); } return n; }
