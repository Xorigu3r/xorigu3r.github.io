// Tauler 2D (vist des de dalt, amb les siluetes de les mateixes peces): més clar i gasta menys. Mateixos mètodes que taula3d.js.
import { PERFIL, contornCavall, TORRE, DAMA, REI } from './perfils.js';
import { PECES, MARC, dibuixaTauler } from './fusta.js';
const NS = 'http://www.w3.org/2000/svg';
const el = (t, a = {}, p) => { const x = document.createElementNS(NS, t); for (const k in a) x.setAttribute(k, a[k]); if (p) p.append(x); return x; };
const f = (x) => x.toFixed(2);
/** Dibuix d'una peça d'escacs dins d'una casella de 100 × 100. */
export function siluetaSVG(p) {
  const k = Math.abs(p), E = k === 1 ? 82 : k > 4 ? 63 : 74, AM = 1.28, X = (x) => f(50 + x * E * AM), Y = (y) => f(95 - y * E), mig = PERFIL[k].filter(([r]) => r > 0);
  let d = 'M' + mig.map(([r, y]) => X(r) + ' ' + Y(y)).join('L') + 'L' + mig.slice().reverse().map(([r, y]) => X(-r) + ' ' + Y(y)).join('L') + 'Z', mes = '';
  if (k === 2) { mes = `<path d="M${contornCavall().map(([x, y]) => X(-x) + ' ' + Y(y)).join('L')}Z"/><circle class="ull" cx="${X(-.125)}" cy="${Y(.8)}" r="2.3"/><path class="ratlla" d="M${X(.02)} ${Y(.86)}Q${X(.16)} ${Y(.66)} ${X(.16)} ${Y(.36)}"/>`; }
  if (k === 4) { const n = 3, w = TORRE.r1 * 2 / 5; for (let i = 0; i < n; i++) { const x = -TORRE.r1 + i * 2 * w; mes += `<path d="M${X(x)} ${Y(.72)}V${Y(TORRE.y1)}H${X(x + w)}V${Y(.72)}Z"/>`; } }
  if (k === 5) for (const a of [-1, -.52, 0, .52, 1]) mes += a ? `<circle cx="${X(DAMA.r * a * 1.08)}" cy="${Y(DAMA.y + .02)}" r="2.6"/>` : '';
  if (k === 6) mes = `<path d="M${X(-.028)} ${Y(1.27)}V${Y(1.37)}H${X(-.08)}V${Y(1.42)}H${X(-.028)}V${Y(1.485)}H${X(.028)}V${Y(1.42)}H${X(.08)}V${Y(1.37)}H${X(.028)}V${Y(1.27)}Z"/>`;
  const cols = { 1: [.45], 3: [.655], 5: [.838], 6: [.91], 4: [.66] }[k] || [];
  const r = { 1: .165, 3: .19, 5: .21, 6: .222, 4: .222 }[k];
  return `${mes}<path d="${d}"/>` + cols.map((y) => `<path class="ratlla" d="M${X(-r)} ${Y(y)}H${X(r)}"/>`).join('') + (k === 3 ? `<path class="ratlla" d="M${X(.02)} ${Y(.86)}L${X(.11)} ${Y(.97)}"/>` : '');
}
export function damaSVG(p) {
  return '<circle cx="50" cy="53" r="38" class="vora"/><circle cx="50" cy="50" r="38"/><circle cx="50" cy="50" r="29" class="ratlla"/><circle cx="50" cy="50" r="22" class="ratlla"/>' +
    (Math.abs(p) === 2 ? '<path class="corona" d="M33 62L30 40L41 49L50 34L59 49L70 40L67 62Z"/>' : '');
}
/** Definicions de color per a les peces d'un joc de peces. */
export const colorsPeces = (nom) => { const c = PECES[nom] || PECES.classic; return { b: { a: c.b, f: c.bf, v: '#4A3018' }, n: { a: c.n, f: c.nf, v: '#E9D8BC' } }; };
export function degradats(nom, id = '') {
  const c = colorsPeces(nom); let s = '';
  for (const k of ['b', 'n']) s += `<linearGradient id="g${k}${id}" x1="0" x2="1"><stop offset="0" stop-color="${c[k].f}"/><stop offset=".34" stop-color="${c[k].a}"/><stop offset=".62" stop-color="${c[k].a}"/><stop offset="1" stop-color="${c[k].f}"/></linearGradient>`;
  return s;
}

export class Taula2D {
  constructor(host, o) {
    this.host = host; this.o = o; this.n = o.n; this.dames = o.joc === 'dames'; this.g = 1; this.peces = new Map(); this.anims = new Set();
    this.caixa = document.createElement('div'); this.caixa.className = 'taula-2d'; host.append(this.caixa);
    const m = (this.n + 2 * MARC) * 100;
    this.svg = el('svg', { viewBox: `0 0 ${m} ${m}` }); this.defs = el('defs', {}, this.svg); this.gm = el('g', {}, this.svg); this.gp = el('g', {}, this.svg);
    this.estil(o.tema, o.peces); this.gestos(); this.ro = new ResizeObserver(() => this.mides()); this.ro.observe(host); this.mides();
  }
  estil(tema, peces) {
    this.caixa.replaceChildren(); this.fons = dibuixaTauler(this.n, this.o.fosca, tema || 'fusta', this.o.etiquetes, 1200); this.caixa.append(this.fons, this.svg);
    const c = colorsPeces(peces);
    this.defs.innerHTML = degradats(peces); this.svg.style.setProperty('--vb', c.b.v); this.svg.style.setProperty('--vn', c.n.v); this.svg.style.setProperty('--fb', c.b.f); this.svg.style.setProperty('--fn', c.n.f);
    this.gira(this.g, true);
  }
  mides() { const q = Math.min(this.host.clientWidth, this.host.clientHeight); this.caixa.style.width = this.caixa.style.height = q + 'px'; }
  xy(s) { let r = Math.floor(s / this.n), c = s % this.n; if (this.g < 0) { r = this.n - 1 - r; c = this.n - 1 - c; } return [(c + MARC) * 100, (this.n - 1 - r + MARC) * 100]; }
  situa(g, x, y, e = 1) { g.setAttribute('transform', e === 1 ? `translate(${f(x)} ${f(y)})` : `translate(${f(x + 50 - 50 * e)} ${f(y + 50 - 50 * e)}) scale(${f(e)})`); }
  peca(p) { const g = el('g', { class: 'peca ' + (p > 0 ? 'b' : 'n') }, this.gp); g.innerHTML = this.dames ? damaSVG(p) : siluetaSVG(p); g.p = p; return g; }
  posa(ps) {
    this.acaba(); const nou = new Map();
    for (const { s, p } of ps) { let g = this.peces.get(s); if (g && g.p === p) this.peces.delete(s); else g = this.peca(p); this.situa(g, ...this.xy(s)); nou.set(s, g); }
    for (const g of this.peces.values()) g.remove(); this.peces = nou;
  }
  async mou(d, cop = () => {}, rapid = false) {
    this.acaba(); const clau = this.tanda = {}, g = this.peces.get(d.de); if (!g) { this.posa(d.peces); return; }
    this.gp.append(g);
    const va = (x, a, b, ms) => { const [x0, y0] = this.xy(a), [x1, y1] = this.xy(b); return this.anima(ms, (t) => { const k = t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t); this.situa(x, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, 1 + Math.sin(Math.PI * t) * .12); }); };
    if (!rapid) for (let i = 1; i < d.cami.length; i++) { await va(g, d.cami[i - 1], d.cami[i], 230); if (this.tanda !== clau) return; cop(d.caps.length ? 'mata' : 'mou'); } else cop(d.caps.length ? 'mata' : 'mou');
    for (const s of d.caps) this.peces.get(s)?.setAttribute('opacity', '0');
    if (d.roc) { const t = this.peces.get(d.roc.de); if (t) await va(t, d.roc.de, d.roc.a, 220); }
    if (this.tanda === clau) this.posa(d.peces);
  }
  anima(ms, pas) { return new Promise((ok) => { const a = { pas, ok }; this.anims.add(a); const t0 = performance.now(), q = () => { if (!this.anims.has(a)) return; const t = Math.min(1, (performance.now() - t0) / ms); pas(t); if (t < 1) requestAnimationFrame(q); else { this.anims.delete(a); ok(); } }; requestAnimationFrame(q); }); }
  acaba() { this.tanda = null; for (const a of this.anims) { a.pas(1); a.ok(); } this.anims.clear(); }
  marca(k = {}) {
    this.km = k; this.gm.replaceChildren();
    const q = (s, col, o) => { const [x, y] = this.xy(s); el('rect', { x, y, width: 100, height: 100, fill: col, opacity: o }, this.gm); }, c = (s, r, a) => { const [x, y] = this.xy(s); el('circle', { cx: x + 50, cy: y + 50, r, ...a }, this.gm); };
    for (const s of k.penultima || []) q(s, '#4F9BFF', .4);
    for (const s of k.ultima || []) q(s, '#FFA82E', .42);
    for (const s of k.pista || []) q(s, '#4FC38A', .55);
    if (k.escac >= 0) c(k.escac, 49, { fill: '#F03A22', opacity: .65 });
    if (k.sel >= 0) q(k.sel, '#FFD35C', .6);
    for (const s of k.obligades || []) c(s, 45, { fill: 'none', stroke: '#FFD35C', 'stroke-width': 6 });
    for (const { s, cap } of k.punts || []) if (cap) c(s, 43, { fill: 'none', stroke: '#F2650F', 'stroke-width': 9 }); else c(s, 15, { fill: '#F6EFE2', stroke: '#1E2A3B', 'stroke-width': 3, opacity: .85 });
  }
  gira(g, forca) { if (this.g === g && !forca) return; this.g = g; this.fons.style.transform = g < 0 ? 'rotate(180deg)' : ''; for (const [s, x] of this.peces) this.situa(x, ...this.xy(s)); this.marca(this.km); }
  vista() {}
  casella(e) { const b = this.svg.getBoundingClientRect(), u = b.width / (this.n + 2 * MARC); let c = Math.floor((e.clientX - b.left) / u - MARC), r = this.n - 1 - Math.floor((e.clientY - b.top) / u - MARC); if (c < 0 || r < 0 || c >= this.n || r >= this.n) return -1; if (this.g < 0) { c = this.n - 1 - c; r = this.n - 1 - r; } return r * this.n + c; }
  gestos() {
    const v = this.svg; v.style.touchAction = 'none'; let p = null;
    v.addEventListener('pointerdown', (e) => { if (p) return; const s = this.casella(e); p = { id: e.pointerId, x: e.clientX, y: e.clientY, s, de: s >= 0 && this.o.agafa(s) ? s : -1 }; try { v.setPointerCapture(e.pointerId); } catch { /* ja no hi és */ } });
    v.addEventListener('pointermove', (e) => {
      if (!p || p.id !== e.pointerId || p.de < 0) return; if (!p.mou && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 8) return;
      if (!p.mou) { p.mou = true; this.o.comenca(p.de); this.gp.append(this.peces.get(p.de)); }
      const b = v.getBoundingClientRect(), u = b.width / (this.n + 2 * MARC), g = this.peces.get(p.de); if (g) this.situa(g, (e.clientX - b.left) / u * 100 - 50, (e.clientY - b.top) / u * 100 - 70, 1.25);
    });
    const fi = (e) => { if (!p || p.id !== e.pointerId) return; const q = p; p = null; if (!q.mou) { if (e.type === 'pointerup') this.o.toca([q.s, q.s]); return; } const s = e.type === 'pointerup' ? this.casella(e) : -1; if (!this.o.deixa(q.de, s)) { const g = this.peces.get(q.de); if (g) this.situa(g, ...this.xy(q.de)); } };
    v.addEventListener('pointerup', fi); v.addEventListener('pointercancel', fi);
  }
  destrueix() { this.acaba(); this.ro.disconnect(); this.caixa.remove(); }
}
