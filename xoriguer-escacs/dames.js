// Regles de les dames, sense pantalla. Quatre modalitats amb els mateixos càlculs. Casella = fila*n + columna (fila 0 = la de
// les blanques). Peces: 1 peó, 2 dama (negatives = negres). Matar és sempre obligatori.
export const VARIANTS = {
  // Espanyoles: el peó només mata endavant, dama voladora, cal matar el màxim i, si és igual, les que tinguin més dames.
  esp: { n: 8, files: 3, enrere: false, vola: true, max: 2, corona: false, primer: 1, par: 1, limit: 50 },
  // Internacionals: 10 × 10, el peó mata endavant i enrere, dama voladora i cal matar el màxim.
  int: { n: 10, files: 4, enrere: true, vola: true, max: 1, corona: false, primer: 1, par: 0, limit: 50 },
  // Angleses: la dama només va d'una en una, sense obligació de matar el màxim; comencen les fosques.
  ang: { n: 8, files: 3, enrere: false, vola: false, max: 0, corona: false, primer: -1, par: 0, limit: 80 },
  // Russes: com les internacionals però en 8 × 8, sense màxim, i el peó que corona matant continua com a dama.
  rus: { n: 8, files: 3, enrere: true, vola: true, max: 0, corona: true, primer: 1, par: 0, limit: 30 },
};
let sem = 0x51ED27;
const rnd = () => { sem ^= sem << 13; sem ^= sem >>> 17; sem ^= sem << 5; return sem | 0; };
const Z1 = Int32Array.from({ length: 500 }, rnd), Z2 = Int32Array.from({ length: 500 }, rnd), ZT1 = rnd(), ZT2 = rnd();

export class Dames {
  constructor(variant = 'esp') {
    this.v = VARIANTS[variant] || VARIANTS.esp; this.variant = variant;
    const n = this.n = this.v.n;
    this.t = new Int8Array(n * n); this.torn = this.v.primer; this.mig = 0; this.pila = []; this.h1 = this.h2 = 0;
    // veïnes[casella][direcció]: 0-1 cap a munt, 2-3 cap avall; -1 fora
    this.vei = [];
    for (let s = 0; s < n * n; s++) { const r = Math.floor(s / n), c = s % n; this.vei.push([[1, -1], [1, 1], [-1, -1], [-1, 1]].map(([a, b]) => (r + a < 0 || r + a >= n || c + b < 0 || c + b >= n ? -1 : (r + a) * n + c + b))); }
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (this.jugable(r, c)) { if (r < this.v.files) this.posa(r * n + c, 1); else if (r >= n - this.v.files) this.posa(r * n + c, -1); }
  }
  jugable(r, c) { return (r + c) % 2 === this.v.par; }
  posa(s, p) { this.t[s] = p; const i = (p + 2) * 100 + s; this.h1 ^= Z1[i]; this.h2 ^= Z2[i]; }
  treu(s) { const p = this.t[s]; this.t[s] = 0; const i = (p + 2) * 100 + s; this.h1 ^= Z1[i]; this.h2 ^= Z2[i]; return p; }
  buida() { this.t.fill(0); this.h1 = this.h2 = 0; this.pila = []; this.mig = 0; if (this.torn < 0) { this.h1 ^= ZT1; this.h2 ^= ZT2; } }

  /** Posició com a text: «b|12:1,33:-2» (qui juga | casella:peça). */
  text() { return (this.torn > 0 ? 'b' : 'n') + '|' + [...this.t].map((p, s) => (p ? s + ':' + p : '')).filter(Boolean).join(); }
  llegeix(x) { const [g, l] = x.split('|'); this.torn = g === 'n' ? -1 : 1; this.buida(); for (const q of l.split(',')) { const [s, p] = q.split(':').map(Number); this.posa(s, p); } }

  /** Jugades legals: { de, a, cami: [caselles], caps: [caselles matades], cor: el peó corona }. */
  legals() {
    const t = this.t, g = this.torn, v = this.v, V = this.vei, n = this.n;
    let caps = [];
    const ultima = (s) => (g > 0 ? s >= n * (n - 1) : s < n);
    const morts = [];
    const origen = { s: 0 };
    const segueix = (s, dama, cami) => {
      // salts possibles des de s: [casella matada, aterratges]
      let algun = false;
      for (let d = 0; d < 4; d++) {
        if (!dama && !v.enrere && (g > 0 ? d > 1 : d < 2)) continue;
        let x = V[s][d];
        if (dama && v.vola) while (x >= 0 && !t[x]) x = V[x][d];
        if (x < 0 || t[x] * g >= 0 || morts.includes(x)) continue;
        let y = V[x][d]; if (y < 0 || t[y]) continue;
        algun = true;
        morts.push(x);
        const llocs = [y];
        if (dama && v.vola) for (y = V[y][d]; y >= 0 && !t[y]; y = V[y][d]) llocs.push(y);
        // si des d'algun aterratge es pot continuar matant, cal triar-ne un d'aquests
        const res = [];
        for (const l of llocs) {
          const cor = !dama && ultima(l), nova = cor && v.corona;
          cami.push(l);
          const abans = caps.length;
          const mes = cor && !v.corona && !v.enrere ? false : segueix(l, dama || nova, cami);
          if (!mes) res.push({ de: origen.s, a: l, cami: cami.slice(), caps: morts.slice() });
          else res.push(null);
          cami.pop();
          void abans;
        }
        if (res.every((r) => r)) caps.push(...res);
        morts.pop();
      }
      return algun;
    };
    for (let s = 0; s < t.length; s++) if (t[s] * g > 0) { const p = t[s]; origen.s = s; t[s] = 0; segueix(s, Math.abs(p) === 2, [s]); t[s] = p; }
    if (caps.length) {
      if (v.max) {
        const m = Math.max(...caps.map((c) => c.caps.length)); caps = caps.filter((c) => c.caps.length === m);
        if (v.max === 2) { const q = (c) => c.caps.reduce((k, x) => k + (Math.abs(t[x]) === 2 ? 1 : 0), 0), mq = Math.max(...caps.map(q)); caps = caps.filter((c) => q(c) === mq); }
      }
      // camins diferents que maten les mateixes peces i acaben igual són la mateixa jugada
      const vist = new Set();
      return caps.filter((c) => { c.cor = this.corona(c); const k = c.de + '|' + c.a + '|' + c.caps.slice().sort((x, y) => x - y).join(); if (vist.has(k)) return false; vist.add(k); return true; });
    }
    const out = [];
    for (let s = 0; s < t.length; s++) {
      const p = t[s] * g; if (p <= 0) continue;
      for (let d = 0; d < 4; d++) {
        if (p === 1 && (g > 0 ? d > 1 : d < 2)) continue;
        for (let x = V[s][d]; x >= 0 && !t[x]; x = V[x][d]) { out.push({ de: s, a: x, cami: [s, x], caps: [], cor: p === 1 && ultima(x) }); if (p === 1 || !v.vola) break; }
      }
    }
    return out;
  }
  corona(m) {
    if (Math.abs(this.t[m.de]) !== 1) return false;
    const n = this.n, u = (s) => (this.torn > 0 ? s >= n * (n - 1) : s < n);
    return this.v.corona ? m.cami.some(u) : u(m.a);
  }
  fes(m) {
    const g = this.torn, p = this.t[m.de];
    this.pila.push({ m, p, morts: m.caps.map((s) => this.t[s]), mig: this.mig, h1: this.h1, h2: this.h2 });
    this.treu(m.de); for (const s of m.caps) this.treu(s);
    this.posa(m.a, m.cor ? 2 * g : p);
    this.mig = m.caps.length || p === g ? 0 : this.mig + 1;
    this.torn = -g; this.h1 ^= ZT1; this.h2 ^= ZT2;
    return true;
  }
  desfes() {
    const { m, p, morts, mig, h1, h2 } = this.pila.pop();
    this.t[m.a] = 0; this.t[m.de] = p; m.caps.forEach((s, i) => { this.t[s] = morts[i]; });
    this.mig = mig; this.torn = -this.torn; this.h1 = h1; this.h2 = h2;
  }
  repetides() { let r = 0; for (let k = this.pila.length - 2, f = Math.max(0, this.pila.length - this.mig); k >= f; k -= 2) if (this.pila[k].h1 === this.h1 && this.pila[k].h2 === this.h2) r++; return r; }
  compte() { const c = { b: [0, 0], n: [0, 0] }; for (const p of this.t) if (p) (p > 0 ? c.b : c.n)[Math.abs(p) - 1]++; return c; }
  /** Jugades seguides (de tots dos) sense matar ni moure cap peó que fan taules. */
  limit() {
    if (this.variant !== 'int') return this.v.limit;
    const { b, n } = this.compte(), sol = (x) => x[0] === 0 && x[1] === 1, tot = b[0] + b[1] + n[0] + n[1];
    if ((sol(b) && n[1]) || (sol(n) && b[1])) { if (tot <= 3) return 10; if (tot === 4) return 32; }
    return this.v.limit;
  }
  final() {
    if (!this.legals().length) return { g: -this.torn, m: this.t.some((p) => p * this.torn > 0) ? 'bloquejat' : 'sensepeces' };
    if (this.repetides() >= 2) return { g: 0, m: 'repeticio' };
    if (this.mig >= this.limit()) return { g: 0, m: 'senseprogres' };
    return null;
  }
  nomCasella(s) {
    const n = this.n, r = Math.floor(s / n), c = s % n;
    return this.variant === 'rus' ? 'abcdefgh'[c] + (r + 1) : String((n - 1 - r) * (n / 2) + Math.floor(c / 2) + 1);
  }
  id(m) { return m.cami.join('.'); }
  san(m) { return m.caps.length ? this.nomCasella(m.de) + 'x' + this.nomCasella(m.a) : this.nomCasella(m.de) + '-' + this.nomCasella(m.a); }
}
export function perft(j, d) { let n = 0; for (const m of j.legals()) { if (d === 1) { n++; continue; } j.fes(m); n += perft(j, d - 1); j.desfes(); } return n; }
