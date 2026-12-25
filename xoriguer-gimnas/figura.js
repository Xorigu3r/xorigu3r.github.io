/* Xoriguer Gimnàs — la figura 3D que fa els exercicis (Three.js). Cos fet de peces arrodonides amb articulacions,
 * peus a terra calculats, cinta elàstica que s'estira i es fa prima, porta, estoreta i càmera que es pot girar. */
import * as THREE from './lib/three.module.js';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { clone as clonaAmbEsquelet } from './lib/SkeletonUtils.js';

const { MIDES: M } = window.POSA;
const R = Math.PI / 180;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const V4 = new THREE.Quaternion();

// ---------------- Materials ----------------
const mat = (color, rough = 0.7, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });
const MAT = {
  pell: mat(0xD9A27E, 0.62),
  samarreta: mat(0xF07A2A, 0.85),
  malles: mat(0x3A4150, 0.8),
  pantalo: mat(0x2F3644, 0.85),
  sabata: mat(0xEDE6D8, 0.55),
  sola: mat(0x8E949E, 0.7),
  cabell: mat(0x3A281C, 0.9),
  ulls: mat(0x2A1E18, 0.4),
};
const CINTES = { verda: 0x4CC38A, vermella: 0xE5533D, blava: 0x4A90E2, groga: 0xF2C94C, negra: 0x3B3F47 };

/** Peça arrodonida que surt de l'articulació cap avall (-Y). perfil: [[t (0..1 al llarg), radi], ...]. */
function peca(L, perfil, material, escalaZ = 1, segs = 28) {
  const corba = new THREE.CatmullRomCurve3(perfil.map(([t, r]) => V(r, -t * L, 0)));
  const pts = [];
  const r0 = perfil[0][1], r1 = perfil[perfil.length - 1][1];
  // tap de dalt (mitja esfera)
  for (let i = 0; i <= 6; i++) { const a = (Math.PI / 2) * (1 - i / 6); pts.push(new THREE.Vector2(r0 * Math.cos(a), r0 * 0.8 * Math.sin(a))); }
  for (let i = 1; i < 30; i++) { const p = corba.getPoint(i / 30); pts.push(new THREE.Vector2(Math.max(0.001, p.x), p.y)); }
  for (let i = 0; i <= 6; i++) { const a = (Math.PI / 2) * (i / 6); pts.push(new THREE.Vector2(r1 * Math.cos(a), -L - r1 * 0.8 * Math.sin(a))); }
  pts.reverse();
  const geo = new THREE.LatheGeometry(pts, segs);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, material);
  m.scale.z = escalaZ;
  m.castShadow = true;
  return m;
}
function esfera(r, material, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), material);
  m.scale.set(sx, sy, sz); m.castShadow = true; return m;
}
const grup = (pare, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); pare.add(g); return g; };

// ---------------- La figura ----------------
class Cos {
  constructor() {
    this.arrel = new THREE.Group();
    this.arrel.rotation.order = 'YXZ';
    this.mostres = [];            // [objecte, posició local, radi, grup] per saber què toca a terra
    this.punts = {};              // punts on va la cinta
    const A = this.arrel;
    const mostra = (obj, p, r, gr) => this.mostres.push([obj, p, r, gr]);

    // Pelvis
    const pelvis = esfera(0.135, MAT.pantalo, 1.05, 0.72, 0.78); pelvis.position.y = -0.01; A.add(pelvis);
    mostra(A, V(0, -0.02, -0.08), 0.07, 'cul'); mostra(A, V(0.07, -0.04, -0.06), 0.06, 'cul'); mostra(A, V(-0.07, -0.04, -0.06), 0.06, 'cul');
    mostra(A, V(0, 0, 0.08), 0.06, 'panxa');

    // Columna: lumbar → abdomen, dorsal → pit
    // pivots a les mateixes alçades que els ossos del model (spine_01, spine_03, neck_01)
    this.lum = grup(A, 0, 0.123, 0.036); this.lum.rotation.order = 'YZX';
    const abd = peca(0.2, [[0, 0.135], [0.5, 0.125], [1, 0.14]], MAT.samarreta, 0.72); abd.rotation.x = Math.PI; this.lum.add(abd);
    mostra(this.lum, V(0, 0.027, -0.12), 0.05, 'esquena'); mostra(this.lum, V(0, 0.027, 0.05), 0.05, 'panxa');
    this.tor = grup(this.lum, 0, 0.239, -0.03); this.tor.rotation.order = 'YZX';
    const pit = peca(0.3, [[0, 0.14], [0.35, 0.16], [0.7, 0.165], [1, 0.12]], MAT.samarreta, 0.68); pit.rotation.x = Math.PI; this.tor.add(pit);
    mostra(this.tor, V(0, 0.008, -0.07), 0.06, 'esquena'); mostra(this.tor, V(0, 0.128, -0.06), 0.06, 'esquena');
    mostra(this.tor, V(0.1, 0.108, -0.04), 0.06, 'esquena'); mostra(this.tor, V(-0.1, 0.108, -0.04), 0.06, 'esquena');
    mostra(this.tor, V(0, 0.068, 0.13), 0.06, 'pit');

    // Coll i cap
    this.coll = grup(this.tor, 0, 0.209, -0.048); this.coll.rotation.order = 'YZX';
    const coll = peca(0.09, [[0, 0.05], [1, 0.045]], MAT.pell); coll.rotation.x = Math.PI; coll.position.y = -0.02; this.coll.add(coll);
    const cap = grup(this.coll, 0, 0.17, 0.01);
    cap.add(esfera(0.1, MAT.pell, 0.9, 1.12, 1.0));
    const cabell = esfera(0.104, MAT.cabell, 0.93, 1.06, 1.02); cabell.position.set(0, 0.025, -0.012); cap.add(cabell);
    const nas = esfera(0.018, MAT.pell, 0.8, 1.2, 1); nas.position.set(0, -0.005, 0.098); cap.add(nas);
    for (const s of [1, -1]) {
      const orella = esfera(0.022, MAT.pell, 0.5, 1, 0.8); orella.position.set(s * 0.09, 0, 0); cap.add(orella);
      const ull = esfera(0.011, MAT.ulls); ull.position.set(s * 0.034, 0.02, 0.087); cap.add(ull);
    }
    mostra(cap, V(0, 0, 0), 0.105, 'cap');

    // Braços
    this.esp = {}; this.col = {}; this.ma = {}; this.esp0 = {};
    for (const [c, s] of [['E', 1], ['D', -1]]) {
      const e = grup(this.tor, s * M.espatlla, 0.144, -0.072); e.rotation.order = 'XZY'; this.esp[c] = e; this.esp0[c] = e.position.clone();
      e.add(esfera(0.062, MAT.samarreta, 1, 0.95, 1));
      e.add(peca(M.braç, [[0, 0.052], [0.35, 0.05], [1, 0.04]], MAT.pell));
      const manega = peca(0.11, [[0, 0.064], [1, 0.059]], MAT.samarreta); e.add(manega);
      mostra(e, V(0, -0.15, 0), 0.048, 'bracos');
      const cz = grup(e, 0, -M.braç, 0); cz.rotation.order = 'XZY'; this.col[c] = cz;
      cz.add(peca(M.avantbraç, [[0, 0.041], [0.3, 0.043], [1, 0.03]], MAT.pell));
      mostra(cz, V(0, 0, -0.01), 0.042, 'colzes');
      mostra(cz, V(0, -0.13, 0), 0.04, 'avantbr'); mostra(cz, V(0, -0.02, 0), 0.042, 'avantbr');
      const ma = grup(cz, 0, -M.avantbraç, 0); ma.rotation.order = 'XZY'; this.ma[c] = ma;
      const palmell = esfera(0.045, MAT.pell, 0.62, 1.15, 1.0); palmell.position.y = -0.045; ma.add(palmell);
      const dit = esfera(0.022, MAT.pell, 1, 0.7, 1); dit.position.set(s * 0.025, -0.03, 0.02); ma.add(dit);
      mostra(ma, V(0, -0.05, 0), 0.04, 'mans' + c);
      this.punts['ma' + c] = [ma, V(0, -0.05, 0.005)];
      this.punts['colze' + c] = [cz, V(0, 0, 0)];
    }

    // Cames
    this.mal = {}; this.gen = {}; this.tur = {};
    for (const [c, s] of [['E', 1], ['D', -1]]) {
      const h = grup(A, s * M.maluc, 0.022, 0.007); h.rotation.order = 'XZY'; this.mal[c] = h;
      h.add(peca(M.cuixa, [[0, 0.088], [0.25, 0.085], [0.75, 0.065], [1, 0.054]], MAT.malles));
      mostra(h, V(0, -0.2, 0), 0.075, 'cuixes'); mostra(h, V(0, -0.2, -0.02), 0.075, 'cul');
      const gn = grup(h, 0, -M.cuixa, 0); gn.rotation.order = 'XZY'; this.gen[c] = gn;
      gn.add(peca(M.cama, [[0, 0.054], [0.25, 0.058], [0.55, 0.046], [1, 0.034]], MAT.malles));
      mostra(gn, V(0, 0.0, 0.02), 0.055, 'genolls' + c);
      mostra(gn, V(0, -0.2, 0), 0.05, 'cames');
      const t = grup(gn, 0, -M.cama, 0); t.rotation.order = 'XZY'; this.tur[c] = t;
      const peu = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.17, 6, 16), MAT.sabata);
      peu.rotation.x = Math.PI / 2; peu.scale.set(1, 1, 0.8); peu.position.set(0, -0.045, 0.06); peu.castShadow = true; t.add(peu);
      const sola = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.018, 0.25), MAT.sola);
      sola.position.set(0, -M.turmell + 0.008, 0.065); sola.castShadow = true; t.add(sola);
      mostra(t, V(0, -M.turmell + 0.012, -0.04), 0.012, 'peus' + c); mostra(t, V(0, -M.turmell + 0.012, 0.17), 0.012, 'peus' + c);
      mostra(t, V(0, -0.02, 0.18), 0.03, 'puntes'); mostra(t, V(0, -0.03, -0.045), 0.03, 'talons');
      this.punts['peu' + c] = [t, V(0, -M.turmell, 0.07)];
      this.punts['punta' + c] = [t, V(0, -M.turmell, 0.17)];   // sola del peu: punta i taló (per a l'esglaó)
      this.punts['talo' + c] = [t, V(0, -M.turmell, -0.04)];
      this.punts['genoll' + c] = [gn, V(0, 0.07, 0)];
      this.punts['cuixaF' + c] = [h, V(s * 0.07, -0.36, 0.045)];
      this.punts['cuixaR' + c] = [h, V(s * 0.07, -0.36, -0.045)];
      this.punts['cuixaI' + c] = [h, V(-s * 0.035, -0.36, 0)];
      this.punts['turmF' + c] = [t, V(s * 0.05, 0.03, 0.05)];   // cinta en rodó als turmells
      this.punts['turmR' + c] = [t, V(s * 0.05, 0.03, -0.05)];
    }
    this.punts.pit = [this.tor, V(0, 0.2, 0.13)];
    this.punts.espatlles = [this.tor, V(0, 0.27, -0.15)];
    this.punts.lumbar = [this.lum, V(0, 0.05, -0.14)];
    this.punts.coll = [this.coll, V(0, 0.02, -0.05)];
    this.punts.maluc = [A, V(0, 0, 0.12)];
    this._q = new THREE.Quaternion(); this._q2 = new THREE.Quaternion(); this._v = V();
  }

  /** Posa els angles de la postura (sense moure el cos de lloc). */
  angles(p) {
    const A = this.arrel;
    A.rotation.set(p.arrel[0] * R, p.arrel[1] * R, p.arrel[2] * R);
    const col = (o, [f, l, r]) => o.rotation.set(f * R, r * R, -l * R);
    col(this.lum, p.lum); col(this.tor, p.tor); col(this.coll, p.cap);
    for (const [c, s] of [['E', 1], ['D', -1]]) {
      const e = p['e' + c], h = p['h' + c];
      this.esp[c].rotation.set(-e[0] * R, s * e[2] * R, s * e[1] * R);
      this.col[c].rotation.set(-p['c' + c] * R, 0, 0);
      const m = p['m' + c] || [0, 0], o = p['o' + c] || [0, 0];
      this.ma[c].rotation.set(-m[0] * R, 0, -s * m[1] * R);
      this.esp[c].position.set(this.esp0[c].x, this.esp0[c].y + o[0] / 100, this.esp0[c].z + o[1] / 100);
      this.mal[c].rotation.set(-h[0] * R, s * h[2] * R, s * h[1] * R);
      this.gen[c].rotation.set(p['g' + c] * R, 0, 0);
      this.tur[c].rotation.set(-p['t' + c] * R, 0, 0);
    }
    A.updateMatrixWorld(true);
    this.braçosFora();
    this.plans(p);
  }

  /** Els braços no poden travessar el cos: si un tros del braç, l'avantbraç o la mà entra al tronc, a la pelvis o al cap,
   *  l'espatlla gira el mínim perquè en surti (es manté el colze i el canell). Les formes són les del model mesurades en
   *  repòs (17/12/2026), en el sistema de cada peça del Cos. Torna quant hi entrava (m) abans de corregir. */
  braçosFora() {
    const SH = this._sh || (this._sh = [
      // [peça, y0, y1, semieix x, centre z, semieix z]   (el·lipse en el pla horitzontal de la peça)
      [this.arrel, -0.05, 0.14, 0.15, 0.018, 0.118],
      [this.lum, -0.02, 0.24, 0.148, 0.015, 0.1],
      [this.tor, -0.03, 0.15, 0.165, 0.018, 0.142],
      [this.tor, 0.15, 0.24, 0.15, -0.008, 0.112],
    ]);
    const v = this._v, w = V(), n = V(), q = this._q, q2 = this._q2;
    let pitjor = 0;
    for (const c of ['E', 'D']) {
      const e = this.esp[c], cz = this.col[c], ma = this.ma[c];
      // mostres del braç: [peça, punt local, radi]
      const M = [[e, V(0, -0.15, 0), 0.045], [e, V(0, -0.22, 0), 0.042], [cz, V(0, -0.06, 0), 0.038], [cz, V(0, -0.14, 0), 0.036],
        [cz, V(0, -0.22, 0), 0.032], [ma, V(0, -0.05, 0), 0.03]];
      for (let it = 0; it < 10; it++) {
        let fons = 0, on = null, nor = null;
        for (const [o, pl, rr] of M) {
          const pw = v.copy(pl).applyMatrix4(o.matrixWorld);
          for (const [peca, y0, y1, rx, czc, rz] of SH) {
            const l = w.copy(pw); peca.worldToLocal(l);
            if (l.y < y0 || l.y > y1) continue;
            const m = rr * 0.55, ax = rx + m, az = rz + m, dx = l.x, dz = l.z - czc;
            const d = Math.hypot(dx / ax, dz / az);
            if (d >= 1) continue;
            const rad = Math.hypot(dx, dz), prof = d < 1e-4 ? Math.min(ax, az) : rad * (1 / d - 1);
            if (prof > fons) {
              fons = prof; on = pw.clone();
              // cap a fora en el pla de la peça (si és just al mig, cap al costat de l'espatlla)
              n.set(rad < 1e-4 ? (c === 'E' ? 1 : -1) : dx, 0, rad < 1e-4 ? 0 : dz).normalize();
              nor = n.clone().transformDirection(peca.matrixWorld);
            }
          }
        }
        if (it === 0) pitjor = Math.max(pitjor, fons);
        if (fons < 0.002) break;
        const S = e.getWorldPosition(V()), braç = on.sub(S), L = braç.length();
        const eix = braç.clone().cross(nor); if (eix.lengthSq() < 1e-10) break;
        q.setFromAxisAngle(eix.normalize(), Math.min(0.5, (fons + 0.004) / L));
        e.getWorldQuaternion(q2); q2.premultiply(q);
        e.quaternion.copy(e.parent.getWorldQuaternion(V4).invert().multiply(q2));
        e.updateMatrixWorld(true);
      }
    }
    this.entrava = pitjor;
    return pitjor;
  }
  plans(p) {
    if (!p.pla) return;
    for (const c of ['E', 'D']) { const v = p.pla === true ? 0 : p.pla[c]; if (v != null) this.peuPla(c, v); }
  }
  /** El peu queda pla respecte del terra (mirant cap on mira el cos, amb la rotació del maluc). */
  peuPla(c, punta = 0) {
    const t = this.tur[c];
    t.rotation.set(0, 0, 0); t.updateMatrixWorld(true);
    const qPare = t.parent.getWorldQuaternion(this._q);
    // direcció del peu: la de la cama projectada a terra
    const davant = V(0, 0, 1).applyQuaternion(qPare); davant.y = 0;
    if (davant.lengthSq() < 1e-6) davant.set(0, 0, 1).applyQuaternion(this.arrel.quaternion);
    const yaw = Math.atan2(davant.x, davant.z);
    const qVol = this._q2.setFromEuler(new THREE.Euler(punta * R, yaw, 0, 'YXZ'));
    t.quaternion.copy(qPare.invert().multiply(qVol));
    t.updateMatrixWorld(true);
  }
  /** Punt més baix d'un grup de mostres (o de totes). */
  baix(grups, nomesObj, llevaObj) {
    let m = Infinity;
    for (const [o, p, r, g] of this.mostres) {
      if (grups && !grups.includes(g)) continue;
      if (nomesObj && o !== nomesObj) continue;
      if (llevaObj && o === llevaObj) continue;
      if (!grups && this._ign && this._ign.includes(g)) continue;
      const y = this._v.copy(p).applyMatrix4(o.matrixWorld).y - r;
      if (y < m) m = y;
    }
    return m;
  }
  punt(nom, out = V()) { const [o, p] = this.punts[nom]; return out.copy(p).applyMatrix4(o.matrixWorld); }
  /** Centre d'un grup de mostres (per ancorar-lo i que no rellisqui). */
  centre(grups) {
    const s = V(); let n = 0;
    for (const [o, p, , g] of this.mostres) if (grups.includes(g)) { s.add(this._v.copy(p).applyMatrix4(o.matrixWorld)); n++; }
    return n ? s.divideScalar(n) : s;
  }

  /** Postura completa: angles, inclinació perquè toquin els dos grups, a terra i al seu lloc. */
  posa(p, ancora) {
    this.arrel.position.set(0, 0, 0);
    this._ign = p.ignora || null;   // grups que poden quedar una mica per sota del terra (la panxa, que és tova)
    this.angles(p);
    if (p.toca) {
      const [a, b] = p.toca.map(GRUPS);
      const ix = p.tocaEix === 'z' ? 2 : 0, eix = ix ? 'z' : 'x';   // tocaEix 'z': el cos s'inclina de costat (planxa lateral)
      const f = (d) => { this.arrel.rotation[eix] = (p.arrel[ix] + d) * R; this.arrel.updateMatrixWorld(true); this.plans(p); return this.baix(a) - this.baix(b); };
      let lo = -50, hi = 50, flo = f(lo), fhi = f(hi);
      if (flo * fhi < 0) {
        for (let i = 0; i < 22; i++) { const mig = (lo + hi) / 2, fm = f(mig); if (fm * flo > 0) { lo = mig; flo = fm; } else hi = mig; }
        f((lo + hi) / 2);
      } else f(0);
    }
    if (p.punta) {
      // l'alçada la dona la resta del cos; després el turmell s'estira fins que la punta toca a terra
      const t = this.tur[p.punta];
      this.arrel.position.y = -this.baix(null, null, t) + (p.salt || 0);
      this.arrel.updateMatrixWorld(true);
      const f = (a) => { t.rotation.set(-a * R, 0, 0); t.updateMatrixWorld(true); return this.baix(null, t); };
      let lo = -88, hi = 10;
      if (f(lo) < 0 && f(hi) > 0) { for (let i = 0; i < 20; i++) { const mig = (lo + hi) / 2; if (f(mig) < 0) lo = mig; else hi = mig; } f((lo + hi) / 2); } else f(lo);
    } else {
      this.arrel.position.y = -this.baix() + (p.salt || 0);
      this.arrel.updateMatrixWorld(true);
    }
    if (p.anc && ancora) {
      const c = this.centre(GRUPS(p.anc));
      this.arrel.position.x += ancora.x - c.x; this.arrel.position.z += ancora.z - c.z;
      this.arrel.updateMatrixWorld(true);
    }
  }
}
function GRUPS(nom) {
  if (Array.isArray(nom)) return nom.flatMap(GRUPS);
  return ({ peus: ['peusE', 'peusD'], mans: ['mansE', 'mansD'], genolls: ['genollsE', 'genollsD'] })[nom] || [nom];
}

// ---------------- La persona (model 3D de Quaternius, CC0) ----------------
/* El Cos de dalt fa tots els càlculs (angles, terra, cinta) però no es veu: cada frame se'n copia el gir de cada
 * articulació a l'os del model. Les mides del Cos són les de l'esquelet del model (vegeu MIDES a poses.js). */
const MODELS = {};
function carregaModel(nom) {
  if (!MODELS[nom]) {
    const L = new GLTFLoader(), base = new URL('./model/', import.meta.url).href;
    MODELS[nom] = Promise.all([L.loadAsync(base + nom + '.gltf'), L.loadAsync(base + 'cabell-' + nom + '.gltf')])
      .then(([c, h]) => ({ cos: c.scene, cabell: h.scene }));
  }
  return MODELS[nom];
}
const COSTATS = [['E', '_l'], ['D', '_r']];
// os del model ← objecte del Cos (en aquest ordre: cada os després del seu pare)
const MAPA = [['pelvis', (c) => c.arrel], ['spine_01', (c) => c.lum], ['spine_03', (c) => c.tor], ['neck_01', (c) => c.coll],
  ...COSTATS.flatMap(([c, s]) => [['upperarm' + s, (k) => k.esp[c]], ['lowerarm' + s, (k) => k.col[c]], ['hand' + s, (k) => k.ma[c]],
    ['thigh' + s, (k) => k.mal[c]], ['calf' + s, (k) => k.gen[c]], ['foot' + s, (k) => k.tur[c]]])];
const DITS = ['index', 'middle', 'ring', 'pinky'];

/** Roba pintada sobre el cos (el model només porta roba interior): samarreta, malles i sabatilles segons l'alçada
 *  del vèrtex en repòs. Es manté el mapa de normals: la roba és ajustada, d'esport. */
function vesteix(material, colors) {
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { cSamarreta: { value: new THREE.Color(colors.samarreta) }, cMalles: { value: new THREE.Color(colors.malles) }, cSabata: { value: new THREE.Color(colors.sabata) } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRepos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRepos = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vRepos; uniform vec3 cSamarreta; uniform vec3 cMalles; uniform vec3 cSabata;
float rRoba = 0.0;`).replace('#include <map_fragment>', `#include <map_fragment>
{
  float y = vRepos.y, ax = abs(vRepos.x);
  // coll rodó: fora la part que és a prop del coll (més avall per davant que per darrere)
  float dc = length(vec2(vRepos.x, (vRepos.z + 0.02) * 0.9));
  float escot = ${colors.coll.toFixed(3)} - 0.06 * smoothstep(-0.02, 0.1, vRepos.z);
  float collOut = (1.0 - smoothstep(${colors.radiColl.toFixed(3)}, ${colors.radiColl.toFixed(3)} + 0.015, dc)) * smoothstep(escot - 0.006, escot + 0.006, y);
  float sam = smoothstep(${colors.cintura.toFixed(3)} - 0.01, ${colors.cintura.toFixed(3)} + 0.01, y) * (1.0 - collOut) * (1.0 - smoothstep(1.62, 1.63, y)) * (1.0 - smoothstep(${colors.manega.toFixed(3)} - 0.008, ${colors.manega.toFixed(3)} + 0.008, ax));
  float mal = (1.0 - smoothstep(${colors.cintura.toFixed(3)} + 0.015, ${colors.cintura.toFixed(3)} + 0.035, y)) * smoothstep(0.115, 0.13, y);
  float sab = 1.0 - smoothstep(0.115, 0.13, y);
  vec3 c = cSamarreta * sam + cMalles * mal * (1.0 - sam) + cSabata * sab;
  float m = clamp(sam + mal * (1.0 - sam) + sab, 0.0, 1.0);
  if (sab > 0.5 && y < 0.03) c = vec3(0.45, 0.47, 0.5);                                  // sola
  diffuseColor.rgb = mix(diffuseColor.rgb, c, m);
  rRoba = m;
}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.82, rRoba);')
      // la roba no marca tant els músculs: el relleu del mapa de normals es suavitza
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, nonPerturbedNormal, rRoba * 0.75));');
  };
  material.customProgramCacheKey = () => 'roba-' + colors.coll + '-' + colors.radiColl;
  material.needsUpdate = true;
}
const ROBA = {
  home: { samarreta: 0xF07A2A, malles: 0x2F3644, sabata: 0xEDE6D8, cintura: 1.0, coll: 1.52, radiColl: 0.09, manega: 0.34, cabell: 0x5A3A24 },
  dona: { samarreta: 0x3FA7A0, malles: 0x2F3644, sabata: 0xEDE6D8, cintura: 0.99, coll: 1.45, radiColl: 0.125, manega: 0.28, cabell: 0x3B2518 },
};

class Persona {
  constructor(dades, nom, cos) {
    this.cos = cos;
    const o = this.obj = clonaAmbEsquelet(dades.cos);
    this.os = {}; this.repos = {};
    o.traverse((x) => {
      if (x.isBone) { this.os[x.name] = x; this.repos[x.name] = { q: x.quaternion.clone(), p: x.position.clone() }; }
      if (x.isMesh) {
        x.castShadow = true; x.frustumCulled = false;
        x.material = x.material.clone();
        if (/Superhero/.test(x.material.name)) vesteix(x.material, ROBA[nom]);
        if (/Hair/.test(x.material.name)) x.material.color.setHex(ROBA[nom].cabell);   // la textura és gris: el color el posa el material
      }
    });
    o.updateMatrixWorld(true);
    // cabell: la malla és a l'origen del model; penja del cap amb la inversa de la seva posició en repòs
    const cap = this.os.Head, cab = dades.cabell.clone(true);
    cab.traverse((x) => { if (x.isMesh) { x.castShadow = true; x.material = x.material.clone(); x.material.color.setHex(ROBA[nom].cabell); } });
    const inv = cap.matrixWorld.clone().invert(); inv.decompose(cab.position, cab.quaternion, cab.scale); cap.add(cab);
    this.dits(false);
    // calibratge: el Cos en la mateixa postura que el model en repòs (T: braços en creu, cames rectes)
    const P = window.POSA.P({ e: [0, 90, 0], c: 0, h: [0, 0, 0], g: 0, t: 0, pla: false, toca: null, anc: null });
    cos.arrel.position.set(0, 0, 0); cos.angles(P);
    this.desfasa = {};
    for (const [n, f] of MAPA) {
      const qc = f(cos).getWorldQuaternion(new THREE.Quaternion()), qo = this.os[n].getWorldQuaternion(new THREE.Quaternion());
      this.desfasa[n] = qc.invert().multiply(qo);
    }
    this._q = new THREE.Quaternion(); this._q2 = new THREE.Quaternion(); this._v = V(); this._v2 = V();
  }
  /** Dits: puny tancat (per agafar la cinta) o mà relaxada. */
  dits(puny) {
    if (this.puny === puny) return; this.puny = puny;
    const eix = V(1, 0, 0), q = new THREE.Quaternion();
    for (const [, s] of COSTATS) for (const d of DITS) for (const n of ['01', '02', '03']) {
      const b = this.os[`${d}_${n}${s}`]; if (!b) continue;
      const a = puny ? (n === '01' ? 75 : 88) : (n === '01' ? 22 : 32);
      b.quaternion.copy(this.repos[b.name].q).multiply(q.setFromAxisAngle(eix, a * R));
    }
    const p = this.os.thumb_02_l && [this.os.thumb_02_l, this.os.thumb_02_r, this.os.thumb_03_l, this.os.thumb_03_r];
    if (p) p.forEach((b) => b.quaternion.copy(this.repos[b.name].q).multiply(q.setFromAxisAngle(eix, (puny ? 30 : 10) * R)));
    this.obj.updateMatrixWorld(true);
  }
  /** Copia la postura del Cos (ja posat amb posa()) als ossos del model. */
  segueix() {
    const c = this.cos, q = this._q, q2 = this._q2;
    for (const [n, f] of MAPA) {
      const b = this.os[n], src = f(c);
      src.getWorldQuaternion(q).multiply(this.desfasa[n]);
      b.parent.getWorldQuaternion(q2);
      b.quaternion.copy(q2.invert().multiply(q));
      if (n === 'pelvis') { src.getWorldPosition(this._v); b.position.copy(b.parent.worldToLocal(this._v)); }
      if (n.startsWith('upperarm')) {
        // espatlles amunt/endavant (camp o): es mou l'articulació respecte de la clavícula
        const cs = n.endsWith('_l') ? 'E' : 'D', d = c.esp[cs].position, d0 = c.esp0[cs];
        this._v.set(0, d.y - d0.y, d.z - d0.z).applyQuaternion(c.tor.getWorldQuaternion(q2));
        b.parent.getWorldQuaternion(q2).invert(); this._v.applyQuaternion(q2);
        b.position.copy(this.repos[n].p).add(this._v);
      }
      b.updateMatrixWorld(true);
    }
  }
}

// ---------------- La cinta elàstica ----------------
class Cinta {
  constructor(escena) {
    this.escena = escena; this.trams = []; this.nusos = [];
    this.mat = mat(CINTES.verda, 0.45, { transparent: true, opacity: 0.96 });
    this.geoT = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true);
    this.geoN = new THREE.SphereGeometry(1, 12, 10);
  }
  color(nom) { this.mat.color.setHex(CINTES[nom] || CINTES.verda); }
  /** Dibuixa la cinta passant pels punts; repos = llargada sense estirar. */
  dibuixa(pts, repos, tancada) {
    const segs = [];
    for (let i = 0; i < pts.length - 1; i++) segs.push([pts[i], pts[i + 1]]);
    if (tancada) segs.push([pts[pts.length - 1], pts[0]]);
    const L = segs.reduce((s, [a, b]) => s + a.distanceTo(b), 0);
    const r = 0.011 * Math.min(1.15, Math.max(0.55, Math.sqrt(repos / Math.max(L, 0.01))));
    while (this.trams.length < segs.length) {
      const t = new THREE.Mesh(this.geoT, this.mat); t.castShadow = true; this.escena.add(t); this.trams.push(t);
      const n = new THREE.Mesh(this.geoN, this.mat); this.escena.add(n); this.nusos.push(n);
    }
    const amunt = V(0, 1, 0);
    this.trams.forEach((t, i) => {
      const n = this.nusos[i];
      if (i >= segs.length) { t.visible = n.visible = false; return; }
      const [a, b] = segs[i], d = b.clone().sub(a), l = d.length();
      t.visible = n.visible = true;
      t.position.copy(a).addScaledVector(d, 0.5);
      t.quaternion.setFromUnitVectors(amunt, d.normalize());
      t.scale.set(r * 1.6, l, r * 0.7);
      n.position.copy(a); n.scale.setScalar(r * 1.2);
    });
    return L / repos;
  }
  amaga() { for (const t of this.trams) t.visible = false; for (const n of this.nusos) n.visible = false; }
}

// ---------------- Escena ----------------
function textura(fn, w = 256, h = 256) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Figura {
  constructor(canvas, opcions = {}) {
    this.canvas = canvas;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    const E = this.escena = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.05, 50);

    E.add(new THREE.HemisphereLight(0xEAF2FF, 0x3A4458, 1.25));
    const sol = new THREE.DirectionalLight(0xFFF3E2, 2.1);
    sol.position.set(2.2, 4.5, 3); sol.castShadow = true;
    sol.shadow.mapSize.set(1024, 1024); sol.shadow.radius = 4; sol.shadow.bias = -0.0005;
    Object.assign(sol.shadow.camera, { left: -1.8, right: 1.8, top: 2.4, bottom: -1.2, near: 0.5, far: 12 });
    E.add(sol); E.add(sol.target); this.sol = sol;
    const contra = new THREE.DirectionalLight(0xA9C8FF, 0.7); contra.position.set(-2.5, 2.5, -3); E.add(contra);

    // terra: rodona que es fon amb el fons + ombra
    const terra = new THREE.Mesh(new THREE.CircleGeometry(2.6, 64), new THREE.MeshBasicMaterial({
      transparent: true, depthWrite: false,
      map: textura((x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(70,88,118,0.95)'); g.addColorStop(0.55, 'rgba(55,72,100,0.6)'); g.addColorStop(1, 'rgba(40,55,78,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }),
    }));
    terra.rotation.x = -Math.PI / 2; E.add(terra);
    const ombra = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShadowMaterial({ opacity: 0.32 }));
    ombra.rotation.x = -Math.PI / 2; ombra.position.y = 0.001; ombra.receiveShadow = true; E.add(ombra);

    // estoreta i porta (es mostren quan l'exercici les fa servir)
    this.estoreta = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.008, 1.8), mat(0x3E8C78, 0.9));
    this.estoreta.position.y = 0.004; this.estoreta.receiveShadow = true; E.add(this.estoreta);
    this.porta = this._porta(); E.add(this.porta);
    this.cadira = this._cadira(); E.add(this.cadira);
    this.esglao = this._esglao(); E.add(this.esglao);
    this.taula = this._taula(); E.add(this.taula);
    this.paret = this._paret(); E.add(this.paret);
    this.ampolles = [this._ampolla(), this._ampolla()]; for (const a of this.ampolles) E.add(a);

    this.cos = new Cos(); E.add(this.cos.arrel);
    this.persona = null;
    this.llest = this.canviaModel(opcions.model || 'home');
    this.cinta = new Cinta(E);

    // càmera que gira amb el dit
    this.vista = { az: 30, el: 10, dist: 4.4, y: 0.95 };
    this.vistaObj = { ...this.vista };
    this.objectiu = V(0, 0.95, 0);
    this._dits(canvas);
    this.t0 = performance.now(); this.temps = 0; this.pausat = false; this.ritme = opcions.ritme || 1;
    this.ex = null; this.voltaAnt = -1; this.onVolta = null;
    this._mida = new ResizeObserver(() => this.mida()); this._mida.observe(canvas);
    this.mida();
    this._bucle = this._bucle.bind(this);
    this.viu = true; requestAnimationFrame(this._bucle);
  }

  /** Posa el model de persona (home o dona). Mentre es carrega es veu el ninot de peces. */
  canviaModel(nom) {
    this.nomModel = nom;
    return carregaModel(nom).then((dades) => {
      if (this.nomModel !== nom) return;
      if (this.persona) this.escena.remove(this.persona.obj);
      this.persona = new Persona(dades, nom, this.cos);
      this.escena.add(this.persona.obj);
      this.persona.dits(!!(this.ex && (this.ex.cinta || this.ex.ampolles)));
      this.cos.arrel.traverse((x) => { if (x.isMesh) x.visible = false; });
      if (this.ex) this._fotograma(true);
    }).catch((e) => { console.warn('No s\'ha pogut carregar el model', e); });
  }

  _porta() {
    const g = new THREE.Group(), fusta = mat(0xC9B79C, 0.8), marc = mat(0xE8E1D4, 0.7);
    const fulla = new THREE.Mesh(new THREE.BoxGeometry(0.82, 2.03, 0.04), fusta); fulla.position.set(0, 1.015, 0); fulla.castShadow = true; g.add(fulla);
    for (const x of [-0.45, 0.45]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.1, 0.12), marc); p.position.set(x, 1.05, 0); g.add(p); }
    const dalt = new THREE.Mesh(new THREE.BoxGeometry(0.97, 0.07, 0.12), marc); dalt.position.set(0, 2.1, 0); g.add(dalt);
    const pom = esfera(0.03, mat(0xB0B4BC, 0.3, { metalness: 0.7 })); pom.position.set(0.3, 1.0, 0.04); g.add(pom);
    g.visible = false; return g;
  }
  _cadira() {
    const g = new THREE.Group(), m = mat(0xB98A5E, 0.75);
    const seient = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.04, 0.42), m); seient.position.y = 0.45; seient.castShadow = true; g.add(seient);
    for (const [x, z] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.45, 0.035), m); p.position.set(x, 0.225, z); p.castShadow = true; g.add(p); }
    const resp = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.42, 0.03), m); resp.position.set(0, 0.68, -0.2); resp.castShadow = true; g.add(resp);
    g.visible = false; return g;
  }

  _esglao() {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1, 0.26), mat(0x8A97A8, 0.85)); b.position.set(0, 0.5, 0.13);
    b.castShadow = true; b.receiveShadow = true; g.add(b); g.visible = false; return g;
  }
  _taula() {
    // l'alçada de la taula és 0.76 (el grup es baixa o s'apuja perquè les mans quedin damunt)
    const g = new THREE.Group(), m = mat(0xB98A5E, 0.7), cames = mat(0x9C7550, 0.75);
    const tauler = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.035, 0.66), m); tauler.position.set(0, 0.7425, 0.33);
    tauler.castShadow = true; tauler.receiveShadow = true; g.add(tauler);
    for (const [x, z] of [[-0.5, 0.05], [0.5, 0.05], [-0.5, 0.61], [0.5, 0.61]]) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.9, 0.045), cames); c.position.set(x, 0.725 - 0.45, z); c.castShadow = true; g.add(c);
    }
    g.visible = false; return g;
  }
  _paret() {
    const m = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 0.08), mat(0xD9D2C3, 0.95));
    m.geometry.translate(0, 1.2, 0.04); m.receiveShadow = true; m.visible = false; return m;
  }
  /** Ampolla d'aigua de 50 cl (19/12/2026: pes de casa per als braços). */
  _ampolla() {
    const g = new THREE.Group(), cos = mat(0x6FB6E8, 0.25, { transparent: true, opacity: 0.85 }), tap = mat(0x2E6FD0, 0.5);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.17, 20), cos); c.castShadow = true; g.add(c);
    const coll = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.03, 0.035, 16), cos); coll.position.y = 0.1; g.add(coll);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.02, 12), tap); t.position.y = 0.125; g.add(t);
    g.visible = false; return g;
  }
  /** Col·loca la cadira, l'esglaó o la taula on toca segons una postura de l'exercici (conf.postura, per defecte la 1a). */
  _moble(ex) {
    const seq = ex.seq, pos = (c) => seq[Math.min(c.postura || 0, seq.length - 1)][0];
    const yawCos = () => { const d = V(0, 0, 1).applyQuaternion(this.cos.arrel.quaternion); return Math.atan2(d.x, d.z); };
    this.esglao.visible = !!ex.esglao;
    if (ex.esglao) {
      const c = ex.esglao, alt = c.alt || 0.09, peu = c.peu || 'E';
      this.cos.posa(pos(c), this.ancora);
      if (c.sobre) {
        // tot el peu a sobre de l'esglaó (pujar a l'esglaó): l'esglaó es posa sota el peu
        const ta = this.cos.punt('talo' + peu), pu = this.cos.punt('punta' + peu), dir = pu.clone().sub(ta); dir.y = 0; dir.normalize();
        const m = ta.clone().lerp(pu, 0.5);
        this.esglao.position.set(m.x - dir.x * 0.17, 0, m.z - dir.z * 0.17); this.esglao.rotation.y = Math.atan2(dir.x, dir.z);
        this.esglao.scale.set(1, alt, 1.35);
      } else {
      const ta = this.cos.punt('talo' + peu), pu = this.cos.punt('punta' + peu);
      // la sola puja del taló (a terra) a la punta: l'esglaó comença on la sola és a l'alçada `alt`
      const u = Math.max(0, Math.min(1, (alt - ta.y) / Math.max(0.01, pu.y - ta.y)));
      const vora = ta.clone().lerp(pu, u), dir = pu.clone().sub(ta); dir.y = 0; dir.normalize();
      this.esglao.position.set(vora.x, 0, vora.z); this.esglao.rotation.y = Math.atan2(dir.x, dir.z);
      this.esglao.scale.set(1, alt, 1);
      }
    }
    this.taula.visible = !!ex.taula;
    if (ex.taula) {
      const c = ex.taula;
      this.cos.posa(pos(c), this.ancora);
      const a = this.cos.punt('maE'), b = this.cos.punt('maD'), m = a.add(b).multiplyScalar(0.5);
      const yaw = yawCos(), dir = V(Math.sin(yaw), 0, Math.cos(yaw));
      this.taula.position.set(m.x - dir.x * (c.vora ?? 0.08), m.y - 0.035 - 0.76, m.z - dir.z * (c.vora ?? 0.08));
      this.taula.rotation.y = yaw;
    }
    this.paret.visible = !!ex.paret;
    if (ex.paret) {
      // lloc 'mans': les mans hi recolzen al davant; 'esquena': l'esquena hi recolza; 'ma': una mà al costat (ma: 'E' | 'D')
      const c = ex.paret;
      this.cos.posa(pos(c), this.ancora);
      const yaw = yawCos(), dir = V(Math.sin(yaw), 0, Math.cos(yaw)), costat = V(Math.cos(yaw), 0, -Math.sin(yaw));
      if (c.lloc === 'esquena') {
        const e = this.cos.centre(['esquena']);
        this.paret.position.set(e.x - dir.x * (c.vora ?? 0.13), 0, e.z - dir.z * (c.vora ?? 0.13)); this.paret.rotation.y = yaw;
      } else if (c.lloc === 'ma') {
        const m = this.cos.punt('ma' + (c.ma || 'E')), sg = (c.ma || 'E') === 'E' ? 1 : -1;
        this.paret.position.set(m.x + costat.x * sg * 0.035, 0, m.z + costat.z * sg * 0.035); this.paret.rotation.y = yaw + sg * Math.PI / 2;
      } else {
        const m = this.cos.punt('maE').add(this.cos.punt('maD')).multiplyScalar(0.5);
        this.paret.position.set(m.x + dir.x * (c.vora ?? 0.03), 0, m.z + dir.z * (c.vora ?? 0.03)); this.paret.rotation.y = yaw + Math.PI;
      }
    }
    if (ex.cadira && (ex.cadira.mans || ex.cadira.respatller)) {
      // mans: les mans a la vora del seient, amb la cadira darrere (fons de tríceps); respatller: dret darrere la cadira, agafat al respatller
      const c = ex.cadira;
      this.cos.posa(pos(c), this.ancora);
      const m = this.cos.punt('maE').add(this.cos.punt('maD')).multiplyScalar(0.5);
      const yaw = yawCos(), dir = V(Math.sin(yaw), 0, Math.cos(yaw));
      if (c.mans) this.cadira.position.set(m.x - dir.x * 0.19, Math.max(-0.12, Math.min(0.1, m.y - 0.47)), m.z - dir.z * 0.19);
      else this.cadira.position.set(m.x + dir.x * 0.2, Math.max(-0.12, Math.min(0.1, m.y - 0.89)), m.z + dir.z * 0.2);
      this.cadira.rotation.y = yaw;
    }
    if (ex.cadira && ex.cadira.sota) {
      const c = ex.cadira;
      this.cos.posa(pos(c), this.ancora);
      const cul = this.cos.centre(['cul']), baix = this.cos.baix(['cul']);
      const yaw = yawCos(), dir = V(Math.sin(yaw), 0, Math.cos(yaw));
      // el cul seu a la meitat de darrere del seient (centre del seient una mica enrere)
      this.cadira.position.set(cul.x - dir.x * (c.enrere ?? 0.06), Math.max(-0.12, Math.min(0.1, baix - 0.47)), cul.z - dir.z * (c.enrere ?? 0.06));
      this.cadira.rotation.y = yaw;
    }
  }

  _dits(c) {
    const pts = new Map(); let dist0 = 0, vista0 = null;
    c.style.touchAction = 'none';
    c.addEventListener('pointerdown', (e) => { c.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); vista0 = { ...this.vistaObj }; if (pts.size === 2) dist0 = this._d(pts); this.tocat = performance.now(); });
    c.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return;
      const ant = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 1) {
        this.vistaObj.az -= (e.clientX - ant[0]) * 0.45;
        this.vistaObj.el = Math.max(-5, Math.min(70, this.vistaObj.el + (e.clientY - ant[1]) * 0.3));
      } else if (pts.size === 2 && dist0) this.vistaObj.dist = Math.max(2, Math.min(8, vista0.dist * dist0 / this._d(pts)));
      this.tocat = performance.now();
    });
    const fi = (e) => { pts.delete(e.pointerId); if (pts.size < 2) dist0 = 0; };
    c.addEventListener('pointerup', fi); c.addEventListener('pointercancel', fi);
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.vistaObj.dist = Math.max(2, Math.min(8, this.vistaObj.dist * (1 + Math.sign(e.deltaY) * 0.1))); }, { passive: false });
  }
  _d(pts) { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }

  mida() {
    const w = this.canvas.clientWidth || 300, h = this.canvas.clientHeight || 300;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  /** Canvia d'exercici. ex: { seq, cinta, porta, estoreta, cadira, vista } */
  exercici(ex, colorCinta) {
    this.ex = ex; this.temps = 0; this.voltaAnt = -1;
    if (this.persona) this.persona.dits(!!(ex.cinta || ex.ampolles));
    if (colorCinta) this.cinta.color(colorCinta);
    const p0 = ex.seq[0][0];
    this.ancora = V(0, 0, 0);
    // L'ancoratge és on queda el grup a la primera postura amb el cos centrat
    this.cos.posa(p0, null);
    const c = p0.anc ? this.cos.centre(GRUPS(p0.anc)) : V();
    const centre = this.cos.centre(['cul', 'esquena', 'cap', 'peusE', 'peusD']);
    this.ancora.set(c.x - centre.x, 0, c.z - centre.z);
    this.estoreta.visible = !!ex.estoreta;
    if (ex.estoreta) { this.estoreta.rotation.y = (ex.estoreta.gir || 0) * R; this.estoreta.position.set(ex.estoreta.x || 0, 0.004, ex.estoreta.z || 0); }
    this.porta.visible = !!ex.porta;
    if (ex.porta) { this.porta.position.set(ex.porta.x || 0, 0, ex.porta.z); this.porta.rotation.y = (ex.porta.gir || 0) * R; }
    this.cadira.visible = !!ex.cadira;
    if (ex.cadira) { this.cadira.position.set(ex.cadira.x || 0, 0, ex.cadira.z || 0); this.cadira.rotation.y = (ex.cadira.gir || 0) * R; }
    this._moble(ex);
    const v = ex.vista || {};
    this.vistaObj = { az: v.az ?? 30, el: v.el ?? 10, dist: v.dist ?? 4.4, y: v.y ?? null };
    this.reposCinta = null;
    this._fotograma(true);
  }

  _fotograma(primer) {
    const ex = this.ex; if (!ex) return;
    let { p, volta } = window.POSA.aTemps(ex.seq, this.temps, ex.lineal);
    if (!this._quiet) p = this._viva(p);
    this.cos.posa(p, this.ancora);
    if (this.persona) this.persona.segueix();
    if (volta !== this.voltaAnt) { if (this.voltaAnt >= 0 && this.onVolta) this.onVolta(volta); this.voltaAnt = volta; }
    // cinta
    if (ex.cinta) {
      const pts = ex.cinta.punts.map((n) => (n === 'porta' ? this._ancPorta() : this.cos.punt(n)));
      if (ex.cinta.sota) for (const pt of pts) pt.y = Math.max(pt.y, 0.012);
      if (this.reposCinta == null) { let L = 0; for (let i = 0; i < pts.length - 1; i++) L += pts[i].distanceTo(pts[i + 1]); if (ex.cinta.tancada) L += pts[pts.length - 1].distanceTo(pts[0]); this.reposCinta = L * (ex.cinta.folgat || 0.9); }
      this.cinta.dibuixa(pts, this.reposCinta, ex.cinta.tancada);
    } else this.cinta.amaga();
    for (let i = 0; i < 2; i++) {
      const a = this.ampolles[i]; a.visible = !!ex.ampolles;
      if (!ex.ampolles) continue;
      const c = i ? 'D' : 'E', m = this.cos.punt('ma' + c), cz = this.cos.punt('colze' + c);
      const avb = m.clone().sub(cz).normalize(), yaw = Math.atan2(...(() => { const d = V(0, 0, 1).applyQuaternion(this.cos.arrel.quaternion); return [d.x, d.z]; })());
      let eix = V(Math.cos(yaw), 0, -Math.sin(yaw));   // de costat a costat, com quan agafes una ampolla
      eix.sub(avb.clone().multiplyScalar(eix.dot(avb))); if (eix.lengthSq() < 1e-4) eix = V(0, 1, 0); eix.normalize();
      a.position.copy(m).add(avb.multiplyScalar(0.035));
      a.quaternion.setFromUnitVectors(V(0, 1, 0), eix);
    }
    // la càmera segueix el centre del cos, a poc a poc
    const c = this.cos.centre(['cul', 'esquena', 'cap', 'peusE', 'peusD']);
    const yObj = this.vistaObj.y ?? Math.max(0.35, Math.min(1.05, c.y + 0.05));
    const k = primer ? 1 : 0.06;
    this.objectiu.x += (c.x - this.objectiu.x) * k; this.objectiu.z += (c.z - this.objectiu.z) * k; this.objectiu.y += (yObj - this.objectiu.y) * k;
    for (const q of ['az', 'el', 'dist']) this.vista[q] += (this.vistaObj[q] - this.vista[q]) * (primer ? 1 : 0.12);
  }
  /** Una mica de vida: respira (el pit i les espatlles pugen i baixen) i, dreta, el pes va d'una cama a l'altra. */
  _viva(p) {
    const t = this.temps, r = Math.sin(t * 2 * Math.PI / 4.2), b = Math.sin(t * 2 * Math.PI / 7.5);
    const q = { ...p, tor: [p.tor[0] - 0.8 * r, p.tor[1], p.tor[2]], cap: [p.cap[0] + 0.6 * r, p.cap[1], p.cap[2]],
      oE: [(p.oE ? p.oE[0] : 0) + 0.25 * r, p.oE ? p.oE[1] : 0], oD: [(p.oD ? p.oD[0] : 0) + 0.25 * r, p.oD ? p.oD[1] : 0] };
    const dreta = p.pla === true && p.anc === 'peus' && Math.abs(p.arrel[0]) < 20 && !p.toca && !p.salt;
    if (dreta) { q.lum = [p.lum[0], p.lum[1] + 0.7 * b, p.lum[2]]; q.cap = [q.cap[0], q.cap[1] - 0.5 * b, q.cap[2]]; }
    return q;
  }
  _ancPorta() {
    const pp = this.ex.porta; const h = pp.alt ?? 1.0;
    const a = V(pp.ancX ?? 0, h, 0.03).applyEuler(new THREE.Euler(0, (pp.gir || 0) * R, 0));
    return a.add(V(pp.x || 0, 0, pp.z));
  }

  _bucle(ara) {
    if (!this.viu) return;
    requestAnimationFrame(this._bucle);
    const dt = Math.min(0.1, (ara - (this._ant || ara)) / 1000); this._ant = ara;
    if (document.hidden || !this.canvas.isConnected || this.canvas.offsetParent === null) return;
    if (!this.pausat) this.temps += dt * this.ritme;
    this._fotograma(false);
    this._pinta();
  }
  _pinta() {
    const { az, el } = this.vista, o = this.objectiu, dist = this.vista.dist * (this.camera.aspect < 0.75 ? 1.12 : 1);
    this.camera.position.set(o.x + dist * Math.cos(el * R) * Math.sin(az * R), o.y + dist * Math.sin(el * R), o.z + dist * Math.cos(el * R) * Math.cos(az * R));
    this.camera.lookAt(o);
    this.sol.position.set(o.x + 2.2, 4.5, o.z + 3); this.sol.target.position.copy(o);
    this.renderer.render(this.escena, this.camera);
  }
  /** Per fer vídeos: atura el rellotge de la pàgina i dibuixa l'exercici al temps t (segons de la figura) a la mida w×h. */
  perVideo(w, h) { this.viu = false; this._mida.disconnect(); this.renderer.setPixelRatio(1); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  pintaA(t) { this.temps = t; this._fotograma(false); this._pinta(); }
  reinicia() { this.temps = 0; this.voltaAnt = -1; }
  /** Foto d'una postura concreta (per a les miniatures). */
  foto(ex, t, mida = 240) {
    const pausat = this.pausat; this.pausat = true; this._quiet = true;
    this.exercici(ex); this.temps = t; this._fotograma(true); this._quiet = false;
    const { az, el } = this.vista, o = this.objectiu, dist = this.vista.dist * (this.camera.aspect < 0.75 ? 1.12 : 1);
    this.camera.position.set(o.x + dist * Math.cos(el * R) * Math.sin(az * R), o.y + dist * Math.sin(el * R), o.z + dist * Math.cos(el * R) * Math.cos(az * R));
    this.camera.lookAt(o);
    this.renderer.render(this.escena, this.camera);
    const url = this.canvas.toDataURL('image/webp', 0.85);
    this.pausat = pausat; return url;
  }
  tanca() { this.viu = false; this._mida.disconnect(); this.renderer.dispose(); }
}
window.Figura = Figura;
