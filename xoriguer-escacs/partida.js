// Una partida (escacs o dames) amb la mateixa cara per a la pantalla, el bot i el servidor. Les caselles són sempre
// fila*n + columna (fila 0 = la de les blanques). Cada jugada té un `id` de text (escacs «e2e4», «e7e8q»; dames «40.33»).
import { Escacs, de, a, corona, tipus, EP, ROC } from './escacs.js';
import { Dames, VARIANTS } from './dames.js';

const pla = (s) => (s >> 4) * 8 + (s & 7);
export class Partida {
  /** `ini`: posició de sortida (FEN als escacs, Dames.text() a les dames); buit = la normal. */
  constructor(joc = 'escacs', variant = '', ids = [], ini = '') {
    this.joc = joc === 'dames' ? 'dames' : 'escacs';
    this.variant = this.joc === 'dames' ? (VARIANTS[variant] ? variant : 'esp') : '';
    this.pos = this.joc === 'dames' ? new Dames(this.variant) : new Escacs();
    this.ini = ini; if (ini) this.pos.llegeix(ini);
    this.n = this.joc === 'dames' ? this.pos.n : 8;
    this.ids = []; this.san = []; this._l = null;
    for (const id of ids) if (!this.fes(id)) throw new Error('Jugada no vàlida: ' + id);
  }
  get torn() { return this.pos.torn; }
  get primer() { return this.joc === 'dames' ? this.pos.v.primer : 1; }
  jugable(s) { return this.joc === 'dames' ? this.pos.jugable(Math.floor(s / this.n), s % this.n) : true; }
  fosca(s) { return this.joc === 'dames' ? this.jugable(s) : (Math.floor(s / 8) + s % 8) % 2 === 0; }
  /** [{ id, de, a, cami, caps, cor }] */
  legals() {
    if (this._l) return this._l;
    const j = this.pos;
    if (this.joc === 'dames') return this._l = j.legals().map((m) => ({ id: j.id(m), m, de: m.de, a: m.a, cami: m.cami, caps: m.caps, cor: m.cor ? 2 : 0 }));
    return this._l = j.legals().map((m) => {
      const f = de(m), x = a(m), r = { id: j.id(m), m, de: pla(f), a: pla(x), cami: [pla(f), pla(x)], caps: [], cor: corona(m) };
      if (tipus(m) === EP) r.caps = [pla(x - 16 * j.torn)]; else if (j.t[x]) r.caps = [pla(x)];
      if (tipus(m) === ROC) r.roc = x > f ? { de: pla(x + 1), a: pla(x - 1) } : { de: pla(x - 2), a: pla(x + 1) };
      return r;
    });
  }
  /** Fa la jugada i la torna (amb `san`), o null si no és legal. */
  fes(id) {
    const l = this.legals().find((x) => x.id === id); if (!l) return null;
    const peca = this.peca(l.de), morts = l.caps.map((s) => this.peca(s));
    l.san = this.pos.san(l.m); this.pos.fes(l.m);
    this.ids.push(id); this.san.push(l.san); this._l = null;
    return { ...l, peca, morts };
  }
  desfes(n = 1) { while (n-- > 0 && this.ids.length) { this.pos.desfes(); this.ids.pop(); this.san.pop(); } this._l = null; }
  peca(s) { return this.joc === 'dames' ? this.pos.t[s] : this.pos.t[Math.floor(s / 8) * 16 + s % 8]; }
  peces() { const r = []; for (let s = 0; s < this.n * this.n; s++) { const p = this.peca(s); if (p) r.push({ s, p }); } return r; }
  final() { return this.pos.final(); }
  /** Casella del rei en escac, o -1. */
  escac() { return this.joc === 'escacs' && this.pos.escac() ? pla(this.pos.rei[this.torn > 0 ? 0 : 1]) : -1; }
  /** A `g` se li ha acabat el temps: perd, tret que el rival només tingui el rei (escacs). */
  temps(g) { return this.joc === 'escacs' && this.pos.nomesRei(-g) ? { g: 0, m: 'tempsmaterial' } : { g: -g, m: 'temps' }; }
  /** Peces mortes de cada color: { b: [peces], n: [peces] }, de més a menys valor. */
  mortes() {
    const r = { b: [], n: [] };
    if (this.joc === 'dames') { const c = this.pos.compte(), tot = this.pos.v.files * this.n / 2; r.b = Array(tot - c.b[0] - c.b[1]).fill(1); r.n = Array(tot - c.n[0] - c.n[1]).fill(-1); return r; }
    const q = [0, 8, 2, 2, 2, 1, 0], te = { 1: [...q], '-1': [...q] };
    for (const { p } of this.peces()) te[Math.sign(p)][Math.abs(p)]--;
    for (const g of [1, -1]) {   // les coronades surten de menys: són peons que falten
      for (let k = 2; k <= 5; k++) if (te[g][k] < 0) { te[g][1] += te[g][k]; te[g][k] = 0; }
      for (let k = 5; k >= 1; k--) for (let i = 0; i < te[g][k]; i++) (g > 0 ? r.b : r.n).push(k * g);
    }
    return r;
  }
  pgn(o = {}) {
    const num = []; this.san.forEach((s, i) => { if (i % 2 === 0) num.push(`${i / 2 + 1}. ${s}`); else num[num.length - 1] += ' ' + s; });
    const cap = Object.entries(o).map(([k, v]) => `[${k} "${String(v).replace(/["\\]/g, '')}"]`).join('\n');
    return cap + '\n\n' + num.join(' ') + ' ' + (o.Result || '*') + '\n';
  }
}

/** Rellotge de partida: { base, inc } en ms; base 0 = sense temps. No corre fins a la primera jugada. */
export class Rellotge {
  constructor(base = 0, inc = 0, primer = 1) { this.base = base; this.inc = inc; this.t = { 1: base, '-1': base }; this.torn = primer; this.des = 0; }
  get actiu() { return this.base > 0; }
  queda(g, ara = Date.now()) { return Math.max(0, this.t[g] - (this.des && this.torn === g ? ara - this.des : 0)); }
  /** Ha jugat el que tenia el torn. */
  prem(ara = Date.now()) {
    if (!this.actiu) return;
    if (this.des) this.t[this.torn] = this.queda(this.torn, ara) + this.inc;
    this.torn = -this.torn; this.des = ara;
  }
  atura(ara = Date.now()) { if (this.des) { this.t[this.torn] = this.queda(this.torn, ara); this.des = 0; } }
  engega(ara = Date.now()) { if (this.actiu && !this.des) this.des = ara; }
}
