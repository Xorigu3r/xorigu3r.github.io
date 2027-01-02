// Tauler 3D (three.js): peces tornejades, ombres i reflexos. Només pinta quan canvia alguna cosa (bateria).
// Mateixos mètodes que taula2d.js: posa, mou, marca, gira, vista, mides, destrueix.
import * as T from './lib/three.module.min.js';
import { PERFIL, contornCavall, TORRE, DAMA, REI } from './perfils.js';
import { TEMES, PECES, MARC, material, dibuixaTauler } from './fusta.js';

const cache = {};
/** Ajunta geometries (posició, normal i un UV pla per a la veta). */
function ajunta(gs) {
  let nv = 0, ni = 0; for (const g of gs) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const p = new Float32Array(nv * 3), q = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), ix = new Uint32Array(ni); let v = 0, i = 0;
  for (const g of gs) {
    const a = g.attributes.position, b = g.attributes.normal, n = a.count;
    p.set(a.array.subarray(0, n * 3), v * 3); q.set(b.array.subarray(0, n * 3), v * 3);
    if (g.index) for (let k = 0; k < g.index.count; k++) ix[i++] = g.index.array[k] + v; else for (let k = 0; k < n; k++) ix[i++] = k + v;
    v += n; g.dispose();
  }
  for (let k = 0; k < nv; k++) { uv[k * 2] = p[k * 3 + 1] * .55; uv[k * 2 + 1] = p[k * 3] * .8 + p[k * 3 + 2] * .35 + .5; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(q, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(ix, 1));
  g.computeBoundingSphere(); return g;
}
const torn = (pts, s = 40) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), s);

/** Cap de cavall esculpit: superfície implícita (contorn inflat amb crinera, ull, narius i boca) triangulada amb surface nets. */
function capCavall() {
  const C = contornCavall(), h = .021, X0 = -.33, Y0 = .13, Z0 = -.24, nx = 35, ny = 46, nz = 24;
  const F = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k), suau = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const x = X0 + i * h, y = Y0 + j * h; let d = 9, dins = false;
    for (let a = 0, b = C.length - 1; a < C.length; b = a++) {
      const [x1, y1] = C[a], [x2, y2] = C[b], ex = x2 - x1, ey = y2 - y1, t = Math.max(0, Math.min(1, ((x - x1) * ex + (y - y1) * ey) / (ex * ex + ey * ey || 1)));
      d = Math.min(d, Math.hypot(x - x1 - ex * t, y - y1 - ey * t));
      if ((y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) dins = !dins;
    }
    if (!dins) d = -d;
    let G = .205 - .075 * suau(.2, .52, y) + .012 * suau(.6, .8, y) - .045 * suau(.14, .34, x) * suau(.4, .5, y);
    // crinera: solcs inclinats a la part del darrere del coll
    const cr = suau(.4, .5, y) * (1 - suau(.045, .085, d)) * (x < .0 ? 1 : 0); G *= 1 - cr * (.2 + .13 * Math.sin((y * 1.2 - x) * 62));
    const D = .125, e = 1 - Math.min(1, d / D);
    for (let k = 0; k < nz; k++) {
      const z = Z0 + k * h * .91 + .0; let f = e * e + (z / G) * (z / G) - 1;
      const az = Math.abs(z), cava = (cx, cy, cz, r) => { const q = r - Math.hypot(x - cx, y - cy, az - cz); if (q * 14 > f) f = q * 14; };
      cava(.125, .8, .128, .032); cava(.315, .585, .085, .02);
      if (y > .9) f = Math.max(f, (.03 - az) * 14 * suau(.93, 1.0, y));   // separació de les orelles
      if (x > .2 && x < .4 && Math.abs(y - (.545 + (x - .2) * .02)) < .009) f = Math.max(f, (az - .062) * 9);   // boca
      F[id(i, j, k)] = f;
    }
  }
  const pos = [], ix = [], vi = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let n = 0, sx = 0, sy = 0, sz = 0;
    const v = (c) => F[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2 & 1))];
    for (let c = 0; c < 8; c++) for (const b of [1, 2, 4]) if (!(c & b)) { const p = v(c), q = v(c | b); if ((p < 0) !== (q < 0)) { const t = p / (p - q); n++; sx += (c & 1) + (b === 1 ? t : 0); sy += (c >> 1 & 1) + (b === 2 ? t : 0); sz += (c >> 2 & 1) + (b === 4 ? t : 0); } }
    if (n) { vi[id(i, j, k)] = pos.length / 3; pos.push(X0 + (i + sx / n) * h, Y0 + (j + sy / n) * h, Z0 + (k + sz / n) * h * .91); }
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = F[id(i, j, k)] < 0;
    for (const [q, u, w] of [[id(i + 1, j, k), nx, nx * ny], [id(i, j + 1, k), nx * ny, 1], [id(i, j, k + 1), 1, nx]]) {
      if (a === (F[q] < 0)) continue;
      const o = id(i, j, k), A = vi[o], B = vi[o - u], Cc = vi[o - u - w], E = vi[o - w]; if (A < 0 || B < 0 || Cc < 0 || E < 0) continue;
      if (a) ix.push(A, B, Cc, A, Cc, E); else ix.push(A, Cc, B, A, E, Cc);
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function geoEscacs(p) {
  if (cache[p]) return cache[p];
  const gs = [torn(PERFIL[p], p === 1 ? 32 : 44)];
  if (p === 2) gs.push(capCavall());
  if (p === 4) for (let i = 0; i < TORRE.n; i++) {
    const a = i / TORRE.n * 6.2832, b = a + 6.2832 / TORRE.n * .66, s = new T.Shape(); s.absarc(0, 0, TORRE.r1, a, b, false); s.absarc(0, 0, TORRE.r0, b, a, true);
    gs.push(new T.ExtrudeGeometry(s, { depth: TORRE.y1 - TORRE.y0, bevelEnabled: false, curveSegments: 6 }).rotateX(-Math.PI / 2).translate(0, TORRE.y0, 0));
  }
  if (p === 5) for (let i = 0; i < DAMA.n; i++) { const a = i / DAMA.n * 6.2832; gs.push(new T.SphereGeometry(DAMA.b, 10, 8).translate(Math.cos(a) * DAMA.r, DAMA.y, Math.sin(a) * DAMA.r)); }
  if (p === 3) gs.push(new T.TorusGeometry(.1, .012, 6, 28).rotateX(Math.PI / 2 - .75).translate(.045, .9, 0));
  if (p === 6) {
    const s = new T.Shape(), w = REI.w / 2, h = REI.h, t = REI.g / 2, c = REI.cy - REI.y;   // creu de braços eixamplats
    [[-t, 0], [-t * .8, c - t], [-w, c - t * 1.5], [-w, c + t * 1.5], [-t * .8, c + t], [-t * 1.5, h], [t * 1.5, h], [t * .8, c + t], [w, c + t * 1.5], [w, c - t * 1.5], [t * .8, c - t], [t, 0]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    gs.push(new T.ExtrudeGeometry(s, { depth: .03, bevelEnabled: true, bevelSize: .007, bevelThickness: .007, bevelSegments: 2 }).translate(0, REI.y, -.015));
  }
  return cache[p] = ajunta(gs);
}
function geoDama(p) {
  const k = 'd' + p; if (cache[k]) return cache[k];
  const disc = (y) => [[0, y], [.385, y], [.405, y + .02], [.405, y + .06], [.395, y + .075], [.405, y + .09], [.405, y + .13], [.385, y + .152], [.33, y + .155], [.315, y + .138], [.27, y + .138], [.255, y + .15], [.2, y + .15], [.185, y + .134], [.09, y + .134], [.07, y + .146], [0, y + .148]];
  return cache[k] = ajunta(p === 2 ? [torn(disc(0), 56), torn(disc(.158), 56)] : [torn(disc(0), 56)]);
}
const ease = (t) => (t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));

export class Taula3D {
  constructor(host, o) {
    this.host = host; this.o = o; this.n = o.n; this.dames = o.joc === 'dames'; this.g = 1; this.peces = new Map(); this.anims = new Set(); this.viu = true;
    const r = this.r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.02;
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    host.append(r.domElement); r.domElement.className = 'taula-3d';
    const e = this.e = new T.Scene(); this.c = new T.PerspectiveCamera(26, 1, .5, 120);
    this.ambient();
    const l = this.llum = new T.DirectionalLight('#FFE9CC', 2.5), m = this.n / 2 + 1.6; l.position.set(-this.n * .55, this.n * 1.25, this.n * .35); l.castShadow = true; l.shadow.mapSize.set(2048, 2048);
    Object.assign(l.shadow.camera, { left: -m, right: m, top: m, bottom: -m, near: 1, far: 40 }); l.shadow.bias = -.0006; l.shadow.normalBias = .02; l.shadow.radius = 5; l.shadow.intensity = .92; e.add(l);
    this.grup = new T.Group(); this.marques = new T.Group(); e.add(this.grup, this.marques);
    this.q = 0; this.lent = []; if (o.qualitat) this.qualitat(o.qualitat);
    this.inclina = o.inclina ?? .98; this.volta = 0;
    this.estil(o.tema, o.peces); this.gestos();
    this.ro = new ResizeObserver(() => this.mides()); this.ro.observe(host); this.mides();
    r.domElement.addEventListener('webglcontextlost', (ev) => ev.preventDefault()); r.domElement.addEventListener('webglcontextrestored', () => { this.ambient(); this.pinta(); });
  }
  ambient() {   // una habitació amb finestra i llum càlida, només per als reflexos
    const s = new T.Scene(), caixa = (col, i, w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); s.add(m); };
    caixa('#5D6B80', .55, 20, 12, 20, 0, 4, 0); caixa('#FFF1DA', 9, 4.5, 4, .1, -5, 6, -9.5); caixa('#FFF1DA', 7, .1, 4, 5, -9.6, 6, 3); caixa('#FFD9A8', 6, 5, .1, 5, 3, 9.7, 2); caixa('#7A5C42', .5, 20, .1, 20, 0, -1.9, 0);
    const p = new T.PMREMGenerator(this.r); this.e.environment?.dispose?.(); this.e.environment = p.fromScene(s, .03).texture; this.e.environmentIntensity = .62; p.dispose();
  }
  estil(tema = 'fusta', peces = 'classic') {
    const t = TEMES[tema] || TEMES.fusta, p = PECES[peces] || PECES.classic, n = this.n, m = n + 2 * MARC;
    if (this.taula) { this.e.remove(this.taula); this.taula.traverse((x) => { x.geometry?.dispose(); x.material?.map?.dispose(); x.material?.dispose(); }); }
    const tex = (c) => { const x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; x.anisotropy = Math.min(8, this.r.capabilities.getMaxAnisotropy()); return x; };
    const G = this.taula = new T.Group();
    const dalt = new T.Mesh(new T.PlaneGeometry(m, m), new T.MeshStandardMaterial({ map: tex(dibuixaTauler(n, this.o.fosca, tema, this.o.etiquetes, 1536)), roughness: t.brill, metalness: 0 }));
    dalt.rotation.x = -Math.PI / 2; dalt.receiveShadow = true;
    const costat = new T.Mesh(new T.BoxGeometry(m + .06, .42, m + .06), new T.MeshStandardMaterial({ map: tex(material(512, 64, t.marc, t.mena, 8)), roughness: .5, emissive: t.marc[0], emissiveIntensity: .38 })); costat.position.y = -.215; costat.castShadow = true;
    const terra = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial({ opacity: .38, color: '#0E1826' })); terra.rotation.x = -Math.PI / 2; terra.position.y = -.43; terra.receiveShadow = true;
    G.add(dalt, costat, terra); this.e.add(G);
    this.mat?.b.map.dispose(); this.mat?.n.map.dispose();
    const fes = (a, b, k) => { const x = tex(material(256, 256, [a, b], 'fusta', k)); x.wrapS = x.wrapT = T.RepeatWrapping; return new T.MeshPhysicalMaterial({ map: x, roughness: .46, clearcoat: this.q > 1 ? 0 : .55, clearcoatRoughness: .22 }); };
    this.mat = { b: fes(p.b, p.bf, 3), n: fes(p.n, p.nf, 4) };
    for (const q of this.peces.values()) q.material = q.p > 0 ? this.mat.b : this.mat.n;
    this.pinta();
  }
  /** 0 = tot; 1 = menys píxels; 2 = a més, ombres senzilles i sense vernís (mòbils lents). */
  qualitat(q) {
    this.q = q; this.r.setPixelRatio(Math.min(q > 1 ? 1 : q ? 1.35 : 2, window.devicePixelRatio || 1));
    if (q > 1) { this.r.shadowMap.type = T.PCFShadowMap; this.llum.shadow.mapSize.set(1024, 1024); this.llum.shadow.map?.dispose(); this.llum.shadow.map = null; }
    if (this.mat) { for (const m of [this.mat.b, this.mat.n]) { m.clearcoat = q > 1 ? 0 : .55; m.needsUpdate = true; } this.mides(); }
  }
  xz(s) { const f = Math.floor(s / this.n), c = s % this.n, m = (this.n - 1) / 2; return [c - m, m - f]; }
  malla(p) {
    const k = Math.abs(p), m = new T.Mesh(this.dames ? geoDama(k) : geoEscacs(k), p > 0 ? this.mat.b : this.mat.n); m.p = p; m.castShadow = m.receiveShadow = true;
    if (!this.dames && k === 2) this.orienta(m);
    return m;
  }
  orienta(m) { m.rotation.y = (this.g > 0 ? 0 : Math.PI) + (m.p * this.g > 0 ? 2.75 : -2.75); }   // gairebé de perfil, girats una mica cap al rival
  posa(peces) {
    this.acaba();
    const nou = new Map();
    for (const { s, p } of peces) { let m = this.peces.get(s); if (m && m.p === p) this.peces.delete(s); else { m = this.malla(p); this.grup.add(m); } const [x, z] = this.xz(s); m.position.set(x, 0, z); nou.set(s, m); }
    for (const m of this.peces.values()) this.grup.remove(m);
    this.peces = nou; this.pinta();
  }
  /** Anima una jugada; `d.peces` és com queda el tauler. `cop(tipus)` avisa quan toca fer soroll. */
  async mou(d, cop = () => {}, rapid = false) {
    this.acaba(); const clau = this.tanda = {};
    const m = this.peces.get(d.de); if (!m) { this.posa(d.peces); return; }
    const morts = d.caps.map((s) => this.peces.get(s)).filter(Boolean), alt = this.dames ? (morts.length ? .75 : .28) : (Math.abs(d.peca) === 2 ? 1.15 : morts.length ? .8 : .42);
    const fora = (x) => { const [px, pz] = [x.position.x, x.position.z], dx = px < 0 ? -1 : 1; return this.anima(300, (t) => { x.position.set(px + dx * t * 1.2, Math.sin(t * 1.9) * 1.1, pz); x.scale.setScalar(Math.max(.01, 1 - t * t)); }, () => this.grup.remove(x)); };
    const vola = (x, de, a, ms, h) => { const [x0, z0] = this.xz(de), [x1, z1] = this.xz(a); return this.anima(ms, (t) => { const k = ease(t); x.position.set(x0 + (x1 - x0) * k, Math.sin(Math.PI * Math.min(1, k)) * h, z0 + (z1 - z0) * k); }); };
    if (!rapid) {
      for (let i = 1; i < d.cami.length; i++) {
        const [x0, z0] = this.xz(d.cami[i - 1]), [x1, z1] = this.xz(d.cami[i]), l = Math.hypot(x1 - x0, z1 - z0);
        if (!this.dames && morts[0]) setTimeout(() => { if (this.tanda === clau) { fora(morts[0]); } }, 150);
        await vola(m, d.cami[i - 1], d.cami[i], 230 + l * 38, alt); if (this.tanda !== clau) return;
        cop(d.caps.length ? 'mata' : 'mou');
      }
    } else cop(d.caps.length ? 'mata' : 'mou');
    if (this.dames || rapid) await Promise.all(morts.map((x) => fora(x)));
    if (d.roc) { const t = this.peces.get(d.roc.de); if (t) { await vola(t, d.roc.de, d.roc.a, rapid ? 180 : 320, .9); cop('mou'); } }
    if (this.tanda !== clau) return;
    this.posa(d.peces);
  }
  anima(ms, pas, fi) { return new Promise((ok) => { const a = { t0: performance.now(), ms, pas, ok: () => { fi && fi(); ok(); } }; this.anims.add(a); this.pinta(); }); }
  acaba() { this.tanda = null; for (const a of this.anims) { a.pas(1); a.ok(); } this.anims.clear(); if (this.arr) { this.arr = null; } }
  marca(k = {}) {
    for (const x of [...this.marques.children]) { this.marques.remove(x); x.geometry.dispose(); x.material.dispose(); }
    const pla = (s, geo, col, op, y = .004) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, toneMapped: false })), [x, z] = this.xz(s); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 1; this.marques.add(m); };
    const q = () => new T.PlaneGeometry(1, 1);
    for (const s of k.penultima || []) pla(s, q(), '#4F9BFF', .34);
    for (const s of k.ultima || []) pla(s, q(), '#FFA82E', .36);
    if (k.pista) for (const s of k.pista) pla(s, q(), '#4FC38A', .5);
    if (k.escac >= 0) pla(k.escac, new T.CircleGeometry(.5, 40), '#F03A22', .62, .006);
    if (k.sel >= 0) pla(k.sel, q(), '#FFD35C', .6, .005);
    for (const s of k.obligades || []) pla(s, new T.RingGeometry(.43, .49, 40), '#FFD35C', .95, .006);
    for (const { s, cap } of k.punts || []) pla(s, cap ? new T.RingGeometry(.38, .48, 40) : new T.CircleGeometry(.15, 28), cap ? '#F2650F' : '#F6EFE2', cap ? .95 : .78, .007);
    this.pinta();
  }
  gira(g) { if (this.g === g) return; this.g = g; for (const m of this.peces.values()) if (!this.dames && Math.abs(m.p) === 2) this.orienta(m); this.volta = 0; this.enquadra(); }
  vista(a) { this.inclina = a; this.volta = 0; this.enquadra(); }
  mides() { const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return; this.r.setSize(w, h); this.c.aspect = w / h; this.enquadra(); }
  /** Posa la càmera perquè el tauler (i les peces del fons) càpiga just. */
  enquadra() {
    const c = this.c, m = this.n / 2 + MARC + .05, az = (this.g > 0 ? 0 : Math.PI) + this.volta, el = this.inclina, y1 = this.dames ? .3 : 1.0;
    const dir = new T.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), ob = new T.Vector3(0, 0, 0), v = new T.Vector3();
    c.up.set(-Math.sin(az), 0, -Math.cos(az)); if (el < 1.5) c.up.set(0, 1, 0);
    let d = 30; c.updateProjectionMatrix();
    for (let i = 0; i < 14; i++) {
      c.position.copy(ob).addScaledVector(dir, d); c.lookAt(ob); c.updateMatrixWorld();
      let x = 0, a = 9, b = -9;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const y of [-.2, y1]) { v.set(sx * (m - (y > 0 ? .7 : 0)), y, sz * (m - (y > 0 ? .7 : 0))).project(c); x = Math.max(x, Math.abs(v.x)); a = Math.min(a, v.y); b = Math.max(b, v.y); }
      const k = Math.max(x, (b - a) / 2) / .985;
      const puja = new T.Vector3(0, 1, 0).applyQuaternion(c.quaternion); ob.addScaledVector(puja, (a + b) / 2 * d * Math.tan(c.fov * Math.PI / 360) * .9);
      d *= k;
    }
    this.pinta();
  }
  pinta() { if (this.raf || !this.viu) return; this.raf = requestAnimationFrame((t) => { this.raf = 0; this.fotograma(performance.now()); void t; }); }
  fotograma(t) {
    if (this.anims.size && this.abans) {   // si les animacions van a batzegades, baixa la qualitat (i es recorda)
      this.lent.push(Math.min(400, t - this.abans));
      if (this.lent.length >= 14) { const m = this.lent.sort((a, b) => a - b)[7]; this.lent = []; if (m > 42 && this.q < 2) { this.qualitat(this.q + 1); this.o.qualitatCanviada?.(this.q); } }
    }
    this.abans = this.anims.size ? t : 0;
    for (const a of [...this.anims]) { const k = Math.min(1, (t - a.t0) / a.ms); a.pas(k); if (k >= 1) { this.anims.delete(a); a.ok(); } }
    this.r.render(this.e, this.c); if (this.anims.size) this.pinta();
  }
  raig(e) { const b = this.r.domElement.getBoundingClientRect(), r = new T.Raycaster(); r.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), this.c); return r; }
  casella(p) { const m = this.n / 2, c = Math.floor(p.x + m), f = Math.floor(m - p.z); return c < 0 || f < 0 || c >= this.n || f >= this.n ? -1 : f * this.n + c; }
  /** Caselles possibles d'un toc: la de la peça que es toca i la del pla. */
  toc(e) {
    const r = this.raig(e), v = new T.Vector3(), pla = r.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), v) ? this.casella(v) : -1, h = r.intersectObjects([...this.peces.values()], false)[0];
    let s = -1; if (h) for (const [k, m] of this.peces) if (m === h.object) s = k;
    return [s, pla];
  }
  gestos() {
    const el = this.r.domElement; el.style.touchAction = 'none'; let p = null;
    el.addEventListener('pointerdown', (e) => { if (p) return; const t = this.toc(e); p = { id: e.pointerId, x: e.clientX, y: e.clientY, t, de: t.find((s) => s >= 0 && this.o.agafa(s)) ?? -1, i: this.inclina, v: this.volta }; try { el.setPointerCapture(e.pointerId); } catch { /* ja no hi és */ } });
    el.addEventListener('pointermove', (e) => {
      if (!p || e.pointerId !== p.id) return; const dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (!p.mou && Math.hypot(dx, dy) < 9) return;
      if (!p.mou) { p.mou = true; if (p.de >= 0) { this.o.comenca(p.de); this.arr = this.peces.get(p.de); } }
      if (p.de >= 0) { if (!this.arr) return; const v = new T.Vector3(); if (this.raig(e).ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -.35), v)) { const q = this.n / 2 + .4; this.arr.position.set(Math.max(-q, Math.min(q, v.x)), .4, Math.max(-q, Math.min(q, v.z))); this.pinta(); } } else { this.volta = Math.max(-.7, Math.min(.7, p.v - dx * .006)); this.inclina = Math.max(.5, Math.min(1.5, p.i + dy * .005)); this.enquadra(); }
    });
    const fi = (e) => {
      if (!p || e.pointerId !== p.id) return; const q = p; p = null;
      if (!q.mou) { if (e.type === 'pointerup') this.o.toca(q.t); return; }
      if (q.de < 0) { this.o.vistaCanviada?.(this.inclina); return; }
      const m = this.arr; this.arr = null; if (!m) return;
      const s = e.type === 'pointerup' ? this.casella(new T.Vector3(m.position.x, 0, m.position.z)) : -1;
      if (!this.o.deixa(q.de, s)) { const [x, z] = this.xz(q.de); m.position.set(x, 0, z); this.pinta(); }
    };
    el.addEventListener('pointerup', fi); el.addEventListener('pointercancel', fi);
  }
  destrueix() {
    this.viu = false; cancelAnimationFrame(this.raf); this.acaba(); this.ro.disconnect(); this.marca();
    this.taula.traverse((x) => { x.geometry?.dispose(); x.material?.map?.dispose(); x.material?.dispose(); });
    for (const m of [this.mat.b, this.mat.n]) { m.map.dispose(); m.dispose(); } this.e.environment.dispose();
    for (const k of Object.keys(cache)) { cache[k].dispose(); }
    this.r.dispose(); this.r.forceContextLoss?.(); this.r.domElement.remove();
  }
}
