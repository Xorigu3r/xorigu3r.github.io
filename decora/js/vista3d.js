/* Decora · Xoriguer · vista 3D amb Three.js (js/three.min.js, r158). 1 unitat = 1 cm.
   Pla (x, y) del motor -> 3D (x, z), amb y cap amunt. Les parets que queden entre la càmera i l'habitació s'amaguen. */
(function () {
'use strict';
let L = {}, R = null, scene, camera, renderer, canvas, walls = [], raf = 0, orbit = { th: -0.9, ph: 0.95, d: 0, cx: 0, cz: 0 }, need = true;
// passejada: ulls a 1,60 m; yaw 0 = mirant cap a +x; joy = joystick {x gira, y endavant}
const EYE = 160, RAD = 22, SPEED = 130, TURN = 1.8;
let walk = null, solids = [], ceils = [], tPrev = 0;
// planta: habitacions {ox, oz, w, l} (cantonada interior a la planta), passos de porta entre habitacions, casa de nines (parets baixes)
let ROOMS3 = [], PASS = [], FLOOR = false, START = null, TOURCB = null;

function mat(hex, o) { return new THREE.MeshStandardMaterial(Object.assign({ color: new THREE.Color(hex), roughness: 0.8, metalness: 0 }, o || {})); }
function box(w, h, d, m, x, y, z) {
  const g = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  g.position.set(x + w / 2, y + h / 2, z + d / 2); g.castShadow = true; g.receiveShadow = true; return g;
}
function cyl(r1, r2, h, m, x, y, z, seg) {
  const g = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg || 20), m);
  g.position.set(x, y + h / 2, z); g.castShadow = true; g.receiveShadow = true; return g;
}
function sph(r, m, x, y, z) { const g = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m); g.position.set(x, y, z); g.castShadow = true; return g; }
function shade(hex, a) {
  const c = new THREE.Color(hex);
  if (a > 0) c.lerp(new THREE.Color('#ffffff'), a); else c.multiplyScalar(1 + a);
  return '#' + c.getHexString();
}

/* ---------- mobles (coordenades locals: x = amplada W, z = fondària D des de l'esquena, y = alçada) ---------- */
function legs(g, W, D, h, r, m, ins) {
  ins = ins == null ? 4 : ins;
  for (const [x, z] of [[ins, ins], [W - ins, ins], [ins, D - ins], [W - ins, D - ins]]) g.add(cyl(r, r, h, m, x, 0, z, 10));
}
function furniture(it, pal) {
  const g = new THREE.Group(), W = it.W, D = it.D, H = it.H;
  const M = {
    wood: mat(pal.wood, { roughness: 0.65 }), woodDk: mat(shade(pal.wood, -0.3), { roughness: 0.6 }), tela: mat(pal.tela, { roughness: 0.95 }),
    telaDk: mat(shade(pal.tela, -0.18), { roughness: 0.95 }), telaLt: mat(shade(pal.tela, 0.15), { roughness: 0.95 }),
    blanc: mat(pal.blanc, { roughness: 0.5 }), metall: mat(pal.metall, { roughness: 0.4, metalness: 0.6 }), det: mat(pal.det, { roughness: 0.9 }),
    acc: mat(pal.acc, { roughness: 0.95 }), white: mat('#FAF8F3', { roughness: 0.9 }), black: mat('#1B1B1B', { roughness: 0.3 }),
    green: mat('#4F8A4E', { roughness: 0.9 }), green2: mat('#3D7040', { roughness: 0.9 }), pot: mat('#C98B63', { roughness: 0.85 }),
    glow: new THREE.MeshStandardMaterial({ color: '#FFE9B0', emissive: '#FFD27A', emissiveIntensity: 0.7, roughness: 0.8 })
  };
  const k = it.k;
  if (k === 'llit2' || k === 'llit1' || k === 'llitInf') {
    const fh = 28;
    g.add(box(W, fh, D, M.wood, 0, 0, 0));
    g.add(box(W, Math.min(H, 105), 8, M.woodDk, 0, 0, 0));
    g.add(box(W - 8, 20, D - 14, M.white, 4, fh, 9));
    g.add(box(W - 4, 7, D * 0.62, M.tela, 2, fh + 18, D * 0.38 - 2));
    g.add(box(W * 0.3, 3, D * 0.5, M.det, W * 0.62, fh + 25, D * 0.42));
    const n = k === 'llit2' ? 2 : 1, pw = (W - 14 - (n - 1) * 6) / n;
    for (let i = 0; i < n; i++) g.add(box(pw, 12, 28, M.white, 7 + i * (pw + 6), fh + 20, 12));
  } else if (k === 'tauleta') {
    g.add(box(W, H - 6, D, M.wood, 0, 6, 0)); legs(g, W, D, 6, 1.5, M.woodDk);
    g.add(box(W - 4, 1, 1, M.woodDk, 2, H * 0.55, D));
    g.add(cyl(4, 5, 2, M.metall, W / 2, H, D / 2)); g.add(cyl(1, 1, 22, M.metall, W / 2, H + 2, D / 2)); g.add(cyl(7, 10, 13, M.glow, W / 2, H + 20, D / 2));
  } else if (k === 'armari') {
    g.add(box(W, H, D, M.blanc, 0, 0, 0));
    const n = Math.max(1, Math.round(W / 50));
    for (let i = 1; i < n; i++) g.add(box(0.6, H - 6, 0.6, M.woodDk, W * i / n, 3, D));
    for (let i = 0; i < n; i++) g.add(box(1.5, 18, 1.5, M.metall, W * (i + 0.5) / n + (i % 2 ? -W / n / 2 + 4 : W / n / 2 - 6), H * 0.45, D));
  } else if (k === 'comoda' || k === 'aparador') {
    g.add(box(W, H - 12, D, M.wood, 0, 12, 0)); legs(g, W, D, 12, 1.6, M.metall);
    for (const f of [0.38, 0.62, 0.86]) g.add(box(W - 6, 0.6, 0.6, M.woodDk, 3, 12 + (H - 12) * f, D));
    if (k === 'aparador') { g.add(cyl(6, 5, 14, M.pot, W * 0.25, H, D / 2)); g.add(sph(10, M.green, W * 0.25, H + 20, D / 2)); }
  } else if (k === 'prestatge') {
    g.add(box(2, H, D, M.wood, 0, 0, 0)); g.add(box(2, H, D, M.wood, W - 2, 0, 0)); g.add(box(W, H, 1, M.woodDk, 0, 0, 0));
    const n = 5, cs = [M.det, M.acc, M.telaDk, M.woodDk, M.blanc];
    for (let i = 0; i <= n; i++) {
      const y = i * (H - 2) / n; g.add(box(W - 4, 2, D, M.wood, 2, y, 0));
      if (i < n) for (let u = 4, j = i; u < W - 10; u += 6, j++) if ((j * 7) % 5 !== 0) g.add(box(4, 18 + (j % 3) * 4, D * 0.7, cs[j % 5], u, y + 2, 2));
    }
  } else if (k === 'escriptori') {
    g.add(box(W, 3, D, M.wood, 0, H - 3, 0)); legs(g, W, D, H - 3, 1.6, M.metall, 3);
    g.add(box(W * 0.36, 26, 2, M.black, W * 0.32, H + 8, 6)); g.add(cyl(1.5, 1.5, 8, M.metall, W / 2, H, 8));
    g.add(box(W * 0.3, 1.2, 14, M.white, W * 0.35, H, D * 0.45));
  } else if (k === 'cadira') {
    g.add(cyl(26, 26, 2, M.metall, W / 2, 0, D / 2, 5)); g.add(cyl(2, 2, 42, M.metall, W / 2, 2, D / 2));
    g.add(box(W - 8, 8, D - 10, M.tela, 4, 44, 6)); g.add(box(W - 10, 46, 6, M.telaDk, 5, 50, 2));
  } else if (k === 'cadiraM') {
    legs(g, W, D, 45, 1.4, M.woodDk, 3); g.add(box(W, 4, D - 4, M.wood, 0, 45, 4)); g.add(box(W, 38, 3, M.wood, 0, 47, 1));
  } else if (k === 'sofa' || k === 'sofaLlit' || k === 'butaca') {
    const a = k === 'butaca' ? 14 : 16, sh = 42;
    legs(g, W, D, 10, 1.8, M.woodDk, 6);
    g.add(box(W, sh - 10, D, M.telaDk, 0, 10, 0));
    g.add(box(W, H - 10, 20, M.telaDk, 0, 10, 0));
    g.add(box(a, 60 - 10, D, M.telaDk, 0, 10, 0)); g.add(box(a, 60 - 10, D, M.telaDk, W - a, 10, 0));
    const n = k === 'butaca' ? 1 : Math.max(2, Math.round((W - 2 * a) / 70)), cw = (W - 2 * a) / n;
    for (let i = 0; i < n; i++) { g.add(box(cw - 2, 12, D - 24, M.tela, a + i * cw + 1, sh, 21)); g.add(box(cw - 4, 36, 14, M.telaLt, a + i * cw + 2, sh + 10, 18)); }
    if (k !== 'butaca') { g.add(box(36, 32, 10, M.det, a + 6, sh + 12, 30)); g.add(box(36, 32, 10, M.acc, W - a - 42, sh + 12, 30)); }
  } else if (k === 'centre') {
    g.add(box(W, 4, D, M.wood, 0, H - 4, 0)); legs(g, W, D, H - 4, 1.8, M.metall, 5);
    g.add(box(W - 10, 2, D - 10, M.woodDk, 5, 10, 5));
    g.add(box(W * 0.25, 4, D * 0.35, M.det, W * 0.15, H, D * 0.3)); g.add(cyl(5, 4, 10, M.pot, W * 0.7, H, D / 2)); g.add(sph(7, M.green, W * 0.7, H + 15, D / 2));
  } else if (k === 'tv' || k === 'tvPetit') {
    g.add(box(W, H - 10, D, M.wood, 0, 10, 0)); legs(g, W, D, 10, 1.6, M.metall, 5);
    const tw = Math.min(W * 0.8, 140), th = tw * 0.57;
    g.add(box(tw, th, 3, M.black, (W - tw) / 2, H + 6, 6)); g.add(box(20, 6, 14, M.metall, W / 2 - 10, H, 3));
  } else if (k === 'taula' || k === 'taulaPetita') {
    const round = k === 'taulaPetita' && W === D;
    if (round) { g.add(cyl(W / 2, W / 2, 4, M.wood, W / 2, H - 4, D / 2, 40)); g.add(cyl(4, 4, H - 4, M.woodDk, W / 2, 0, D / 2)); g.add(cyl(22, 22, 2, M.woodDk, W / 2, 0, D / 2)); }
    else { g.add(box(W, 4, D, M.wood, 0, H - 4, 0)); legs(g, W, D, H - 4, 2.2, M.woodDk, 6); }
    g.add(cyl(6, 5, 12, M.pot, W / 2, H, D / 2)); g.add(sph(8, M.green, W / 2, H + 18, D / 2));
  } else if (k === 'llum') {
    g.add(cyl(14, 14, 2, M.metall, W / 2, 0, D / 2)); g.add(cyl(1.2, 1.2, H - 30, M.metall, W / 2, 2, D / 2));
    g.add(cyl(14, 20, 28, M.glow, W / 2, H - 30, D / 2));
  } else if (k === 'planta') {
    g.add(cyl(W * 0.36, W * 0.28, 34, M.pot, W / 2, 0, D / 2));
    g.add(cyl(1.5, 1.5, 40, M.woodDk, W / 2, 34, D / 2));
    for (let i = 0; i < 7; i++) { const a = i * 0.9, r = 9 + (i % 3) * 3; g.add(sph(13 + (i % 2) * 4, i % 2 ? M.green : M.green2, W / 2 + Math.cos(a) * r, 70 + (i % 4) * 12, D / 2 + Math.sin(a) * r)); }
  } else if (k === 'caixa') {
    g.add(box(W, H - 4, D, M.det, 0, 0, 0)); g.add(box(W + 2, 4, D + 2, M.woodDk, -1, H - 4, -1));
  } else if (k === 'banc') {
    legs(g, W, D, 30, 1.6, M.woodDk, 4); g.add(box(W, H - 30, D, M.tela, 0, 30, 0));
  } else if (k === 'joc') {
    g.add(box(W, 1.5, D, mat(shade(pal.acc, 0.4)), 0, 0, 0));
    const cs = ['#F2C21B', '#2F7DE1', '#E0393E', '#2FA84F'];
    for (let i = 0; i < 5; i++) g.add(box(10, 10, 10, mat(cs[i % 4]), W * (0.2 + 0.15 * i), 1.5, D * (0.3 + 0.1 * (i % 3))));
    g.add(sph(9, mat('#E0393E'), W * 0.75, 10.5, D * 0.7));
  } else if (k === 'esport') {
    g.add(box(W * 0.62, 1, D * 0.95, mat(shade(pal.det, 0.3)), W * 0.19, 0, D * 0.025));
  } else if (k === 'penjar' || k === 'escombres') {
    // carcassa oberta (penjar) o amb porta (escombres)
    const mb = M.blanc;
    g.add(box(2, H, D, mb, 0, 0, 0)); g.add(box(2, H, D, mb, W - 2, 0, 0)); g.add(box(W, 2, D, mb, 0, H - 2, 0)); g.add(box(W, 6, D, mb, 0, 0, 0)); g.add(box(W, H, 1, mb, 0, 0, 0));
    if (k === 'escombres') g.add(box(W - 2, H - 4, 2, mb, 1, 2, D - 2));
    else {
      g.add(box(W - 4, 2, D, mb, 2, H - 32, 0));
      const barra = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, W - 6, 10), M.metall); barra.rotation.z = Math.PI / 2; barra.position.set(W / 2, H - 46, D / 2); g.add(barra);
      const cs = [M.det, M.acc, M.telaDk, M.blanc, M.tela];
      for (let u = 5, i = 0; u < W - 8; u += 7, i++) g.add(box(4, 60 + (i % 3) * 18, D * 0.7, cs[i % 5], u, H - 50 - (60 + (i % 3) * 18), D * 0.15));
    }
  } else if (k === 'calaixos' || k === 'illa') {
    const mb = k === 'illa' ? M.wood : M.blanc, h0 = k === 'illa' ? H : 90;
    g.add(box(W, h0, D, mb, 0, 0, 0));
    for (const f of [0.3, 0.55, 0.8]) g.add(box(W - 6, 0.6, 0.6, M.woodDk, 3, h0 * f, D));
    if (k === 'calaixos') { g.add(box(2, H, D, mb, 0, 0, 0)); g.add(box(2, H, D, mb, W - 2, 0, 0)); g.add(box(W, 2, D, mb, 0, H - 2, 0)); g.add(box(W, H, 1, mb, 0, 0, 0));
      for (const y of [120, 160]) g.add(box(W - 4, 2, D, mb, 2, y, 0));
      for (let u = 6, i = 0; u < W - 12; u += 14, i++) g.add(box(10, 24, D * 0.6, [M.det, M.acc, M.tela][i % 3], u, 122, D * 0.2)); }
  } else if (k === 'sabater' || k === 'metall' || k === 'caixesM') {
    const mb = k === 'metall' ? M.metall : k === 'caixesM' ? M.tela : M.wood;
    if (k === 'caixesM') { for (let i = 0; i < 3; i++) g.add(box(W, H / 3 - 2, D, i % 2 ? M.telaDk : M.tela, 0, i * H / 3, 0)); }
    else {
      for (const [x0, z0] of [[0, 0], [W - 3, 0], [0, D - 3], [W - 3, D - 3]]) g.add(box(3, H, 3, mb, x0, 0, z0));
      const n = k === 'metall' ? 5 : 4;
      for (let i = 0; i < n; i++) {
        const y = 4 + i * (H - 8) / (n - 1); g.add(box(W, 2, D, k === 'metall' ? mat('#C9CDD2', { metalness: 0.5, roughness: 0.4 }) : M.wood, 0, y, 0));
        if (i < n - 1) for (let u = 4, j = i; u < W - 16; u += 18, j++) if (j % 3 !== 2) g.add(box(14, k === 'metall' ? 22 : 10, D * 0.75, [M.det, M.acc, M.telaDk, M.blanc][j % 4], u, y + 2, D * 0.12));
      }
    }
  } else if (k === 'mirall') {
    g.add(box(W, H, 2, M.metall, 0, 2, 0));
    const gl = new THREE.Mesh(new THREE.BoxGeometry(W - 6, H - 6, 1), new THREE.MeshStandardMaterial({ color: '#D7E8F2', emissive: '#9FB8C8', emissiveIntensity: 0.25, metalness: 0.1, roughness: 0.12 }));
    gl.position.set(W / 2, H / 2 + 2, 2.5); g.add(gl);
  } else if (k === 'puf') {
    g.add(cyl(W / 2, W / 2, H, M.det, W / 2, 0, D / 2, 24));
  } else if (k === 'congelador') {
    g.add(box(W, H, D, mat('#F4F4F2', { roughness: 0.35 }), 0, 0, 0)); g.add(box(W - 10, 2, 3, M.metall, 5, H - 12, D));
  } else if (k === 'vater' || k === 'bidet') {
    const cer = mat('#FBFBFA', { roughness: 0.15 }), t0 = k === 'vater' ? Math.min(18, D * 0.3) : 2;
    if (k === 'vater') { g.add(box(W * 0.92, 38, t0, cer, W * 0.04, 40, 0)); g.add(box(W * 0.95, 2, t0 + 2, cer, W * 0.025, 78, -1)); }
    g.add(box(W * 0.5, 30, (D - t0) * 0.6, cer, W * 0.25, 0, t0));
    const bowl = cyl(W / 2, W * 0.42, 12, cer, W / 2, 30, 0, 24);
    bowl.scale.z = (D - t0) / W; bowl.position.z = t0 + (D - t0) / 2; g.add(bowl);
    if (k === 'vater') { const tap = cyl(W / 2, W / 2, 2, mat('#F1F1EF', { roughness: 0.3 }), W / 2, 42, 0, 24); tap.scale.z = (D - t0) / W; tap.position.z = t0 + (D - t0) / 2; g.add(tap); }
    else g.add(cyl(1.2, 1.2, 6, M.metall, W / 2, 42, t0 + 4));
  } else if (k === 'pica') {
    const cer = mat('#FBFBFA', { roughness: 0.15 }), n = W >= 110 ? 2 : 1;
    g.add(box(W, 55, D - 1, M.wood, 0, 24, 0));
    g.add(box(W - 4, 0.6, 0.6, M.woodDk, 2, 52, D - 1));
    g.add(box(W, 6, D, cer, 0, 79, 0));
    for (let i = 0; i < n; i++) {
      const cx = W * (i + 0.5) / n;
      const b = cyl(Math.min(W * 0.35 / n, 22), Math.min(W * 0.3 / n, 18), 1, mat('#DDE6EA', { roughness: 0.2 }), cx, 85, D * 0.55, 24); b.scale.z = 0.7; g.add(b);
      g.add(cyl(1.3, 1.3, 14, M.metall, cx, 85, 6)); g.add(box(2, 2, 10, M.metall, cx - 1, 97, 5));
      // mirall a sobre
      const mr = new THREE.Mesh(new THREE.BoxGeometry(Math.min(W / n - 10, 70), 70, 1.5), new THREE.MeshStandardMaterial({ color: '#D7E8F2', emissive: '#9FB8C8', emissiveIntensity: 0.25, metalness: 0.1, roughness: 0.12 }));
      mr.position.set(cx, 140, 1); g.add(mr);
    }
  } else if (k === 'dutxa') {
    const glass = new THREE.MeshStandardMaterial({ color: '#CFE6F0', transparent: true, opacity: 0.28, roughness: 0.05 });
    g.add(box(W, 4, D, mat('#F4F6F7', { roughness: 0.3 }), 0, 0, 0));
    g.add(cyl(3, 3, 0.5, mat('#7A8798'), W / 2, 4, D / 2, 16));
    const sc = box(W * 0.6, H - 6, 1, glass, 0, 4, D - 1); sc.castShadow = false; g.add(sc);
    g.add(box(W * 0.6, 2, 1.5, M.metall, 0, H - 4, D - 1.5));
    g.add(cyl(1, 1, 190, M.metall, W - 12, 4, 3, 10)); g.add(cyl(9, 9, 1.5, M.metall, W - 12, 192, 12, 20)); g.add(box(1.5, 1.5, 10, M.metall, W - 12.75, 192, 3));
  } else if (k === 'banyera') {
    const cer = mat('#FBFBFA', { roughness: 0.15 });
    g.add(box(W, H, D, cer, 0, 0, 0));
    g.add(box(W - 14, 1, D - 14, mat('#CFE3EC', { roughness: 0.1 }), 7, H, 7));
    g.add(cyl(1.4, 1.4, 12, M.metall, W - 8, H, D / 2)); g.add(box(8, 2, 2, M.metall, W - 16, H + 10, D / 2 - 1));
  } else if (k === 'rentadora') {
    g.add(box(W, H, D, mat('#F4F4F2', { roughness: 0.35 }), 0, 0, 0));
    const dr = cyl(W * 0.3, W * 0.3, 2, mat('#9DB3C0', { roughness: 0.1, metalness: 0.3 }), W / 2, 0, D, 28); dr.rotation.x = Math.PI / 2; dr.position.y = 40; g.add(dr);
    g.add(box(W - 10, 8, 1, mat('#D9DCDF'), 5, H - 12, D));
  } else if (k === 'picaC' || k === 'foc' || k === 'rentaplats' || k === 'baix' || k === 'illaC') {
    const top = mat(shade(pal.wood, 0.15), { roughness: 0.45 }), dark = mat('#2A2C30', { roughness: 0.2 });
    g.add(box(W, 8, D - 6, mat(shade(pal.metall, 0.3)), 0, 0, k === 'illaC' ? 3 : 0));
    g.add(box(W - 0.6, 78, D - 2, M.blanc, 0.3, 8, k === 'illaC' ? 1 : 0));
    g.add(box(W, 4, k === 'illaC' ? D : D + 1, top, 0, 86, 0));
    if (k === 'illaC') g.add(box(W, 4, 25, top, 0, 86, D - 1));   // volada per seure
    if (k === 'baix' || k === 'illaC') for (const f of [0.35, 0.7]) g.add(box(W - 6, 0.6, 0.6, M.woodDk, 3, 8 + 78 * f, k === 'illaC' ? D - 1 : D - 2));
    if (k === 'picaC') {
      const n = W >= 95 ? 2 : 1, bw = Math.min((W - 14) / n - 4, 44);
      for (let i = 0; i < n; i++) g.add(box(bw, 1, D * 0.55, mat('#C9D2D7', { roughness: 0.2, metalness: 0.5 }), W * (i + 0.5) / n - bw / 2, 90, D * 0.2));
      g.add(cyl(1.4, 1.4, 26, M.metall, W / 2, 90, 6)); g.add(box(2.4, 2.4, 16, M.metall, W / 2 - 1.2, 114, 5));
    } else if (k === 'foc') {
      g.add(box(W - 8, 0.8, D - 14, dark, 4, 90, 6));
      g.add(box(W - 8, 46, 0.8, dark, 4, 30, D - 1.5)); g.add(box(W - 14, 1.5, 1.5, M.metall, 7, 72, D));
      // campana extractora a 65 cm del foc
      g.add(box(W, 8, 50, mat('#BFC4C8', { roughness: 0.3, metalness: 0.6 }), 0, 155, 0)); g.add(box(26, 70, 22, mat('#BFC4C8', { roughness: 0.3, metalness: 0.6 }), W / 2 - 13, 163, 0));
    } else if (k === 'rentaplats') g.add(box(W - 14, 1.5, 1.5, M.metall, 7, 78, D - 1));
    // armaris de paret
    if (k === 'baix' || k === 'rentaplats') { g.add(box(W - 0.6, 72, 35, M.blanc, 0.3, 145, 0)); g.add(box(0.6, 66, 0.6, M.woodDk, W / 2, 148, 35)); }
  } else if (k === 'nevera' || k === 'forn' || k === 'rebost') {
    g.add(box(W - 0.6, H, D - 2, k === 'nevera' ? mat('#EEF0F1', { roughness: 0.3, metalness: 0.2 }) : M.blanc, 0.3, 0, 0));
    if (k === 'nevera') { g.add(box(W - 2, 0.6, 0.8, mat('#B8C2C8'), 1, H * 0.62, D - 2)); g.add(box(1.5, 40, 2, M.metall, W - 6, H * 0.66, D - 1)); g.add(box(1.5, 30, 2, M.metall, W - 6, H * 0.4, D - 1)); }
    else if (k === 'forn') { g.add(box(W - 8, 55, 0.8, mat('#2A2C30', { roughness: 0.2 }), 4, 95, D - 2)); g.add(box(W - 14, 1.5, 1.5, M.metall, 7, 145, D - 1)); }
    else g.add(box(0.6, H - 10, 0.6, M.woodDk, W / 2, 5, D - 2));
  } else if (k === 'columna') {
    g.add(box(W, H - 15, D, M.wood, 0, 15, 0)); legs(g, W, D, 15, 1.2, M.metall);
    g.add(box(0.6, H - 20, 0.6, M.woodDk, W / 2, 17, D));
  } else if (k === 'catifa') {
    g.add(box(W, 0.8, D, mat(pal.acc, { roughness: 1 }), 0, 0, 0));
    g.add(box(W - 16, 0.9, D - 16, mat(shade(pal.acc, 0.25), { roughness: 1 }), 8, 0, 8));
  } else {
    g.add(box(W, H, D, M.wood, 0, 0, 0));
  }
  // posició i gir (igual que la transformació del plànol)
  const { x, y, f } = it;
  const piv = f === 0 ? [x, y] : f === 1 ? [x + D, y] : f === 2 ? [x + W, y + D] : [x, y + W];
  g.position.set(piv[0], 0, piv[1]);
  g.rotation.y = -[0, Math.PI / 2, Math.PI, Math.PI * 1.5][f];
  return g;
}

/* ---------- habitació ---------- */
function buildRoom(room, p) {
  const pal = p.pal, T = 10, H = room.h;
  const g = new THREE.Group();
  const floorM = mat(pal.floor, { roughness: 0.75 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(room.w, room.l), floorM);
  fl.rotation.x = -Math.PI / 2; fl.position.set(room.w / 2, 0, room.l / 2); fl.receiveShadow = true; g.add(fl);
  // làmines del parquet
  const lm = new THREE.LineBasicMaterial({ color: shade(pal.floor, -0.12), transparent: true, opacity: 0.5 });
  const pts = []; for (let z = 18; z < room.l; z += 18) { pts.push(new THREE.Vector3(0, 0.2, z), new THREE.Vector3(room.w, 0.2, z)); }
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), lm));
  for (let k = 0; k < 4; k++) {
    const len = k % 2 === 0 ? room.w : room.l;
    const wm = mat(k === p.accWall ? pal.acc : pal.wall, { roughness: 0.95 });
    // forats: portes i finestres d'aquesta paret
    const holes = [];
    for (const d of room.doors) if (d.wall === k) holes.push([d.pos, d.pos + d.width, 0, 210]);
    for (const v of room.wins) if (v.wall === k) { const s = v.sill || 0; holes.push([v.pos, v.pos + v.width, s, Math.min(H - 15, s > 15 ? s + 120 : 220)]); }
    for (const o of room.opens || []) if (o.wall === k) holes.push([o.pos, o.pos + o.width, 0, H + 1, 'obert']);   // costat obert: sense paret
    holes.sort((a, b) => a[0] - b[0]);
    const wg = new THREE.Group();
    const ext = k % 2 === 0 ? T : 0;   // les parets A i C tanquen les cantonades
    let u = -ext;
    const seg = (u1, u2, y1, y2) => { if (u2 - u1 > 0.5 && y2 - y1 > 0.5) wg.add(box(u2 - u1, y2 - y1, T, wm, u1, y1, -T)); };
    for (const [a, b, y1, y2, tipus] of holes) {
      seg(u, a, 0, H); seg(a, b, 0, y1); seg(a, b, y2, H); u = Math.max(u, b);
      if (tipus === 'obert') { if (!wg.userData.oberts) wg.userData.oberts = []; wg.userData.oberts.push([a, b]); continue; }
      {
        // vidre i marc (finestres i balconeres) o marc de porta
        if (y1 > 0 || room.wins.some(v => v.wall === k && v.pos === a && (v.sill || 0) <= 15)) {
          const glass = new THREE.Mesh(new THREE.BoxGeometry(b - a, y2 - y1, 1), new THREE.MeshStandardMaterial({ color: '#BFE3FF', transparent: true, opacity: 0.35, roughness: 0.1 }));
          glass.position.set((a + b) / 2, (y1 + y2) / 2, -T / 2); wg.add(glass);
          const fm = mat('#F4F2EE');
          wg.add(box(b - a, 3, T + 2, fm, a, y1 - 1, -T - 1)); wg.add(box(b - a, 3, T + 2, fm, a, y2 - 2, -T - 1));
          wg.add(box(3, y2 - y1, T + 2, fm, a, y1, -T - 1)); wg.add(box(3, y2 - y1, T + 2, fm, b - 3, y1, -T - 1)); wg.add(box(3, y2 - y1, T, fm, (a + b) / 2 - 1.5, y1, -T));
        } else {
          const fm = mat(shade(pal.wood, -0.2));
          wg.add(box(4, y2, T + 4, fm, a - 4, 0, -T - 2)); wg.add(box(4, y2, T + 4, fm, b, 0, -T - 2)); wg.add(box(b - a + 8, 4, T + 4, fm, a - 4, y2, -T - 2));
        }
      }
    }
    seg(u, len + ext, 0, H);
    // sòcol
    { let u0 = 0; for (const [a, b] of (wg.userData.oberts || [])) { if (a - u0 > 1) wg.add(box(a - u0, 8, 1.5, mat(pal.blanc), u0, 0, 0)); u0 = b; } if (len - u0 > 1) wg.add(box(len - u0, 8, 1.5, mat(pal.blanc), u0, 0, 0)); }
    // radiadors
    for (const r of room.rads) if (r.wall === k) wg.add(box(r.width, 55, 8, mat('#F1EFEA', { roughness: 0.4 }), r.pos, 15, 2));
    // desguàs: un tub curt a la paret
    for (const a of room.aigua || []) if (a.wall === k) wg.add(box(a.width || 20, 12, 3, mat('#C9D4DC', { roughness: 0.4 }), a.pos, 0, 0));
    // x local = al llarg de la paret (sentit de «pos»), z local = cap a dins. Les parets 2 i 3 són un mirall (Three.js ho gestiona).
    if (k === 1) { wg.position.set(room.w, 0, 0); wg.rotation.y = -Math.PI / 2; }
    else if (k === 2) { wg.position.set(0, 0, room.l); wg.scale.z = -1; }
    else if (k === 3) { wg.rotation.y = -Math.PI / 2; wg.scale.z = -1; }
    wg.userData.k = k; wg.userData.rm = room;
    g.add(wg); walls.push(wg);
  }
  // pilars i entrants
  for (const o of room.obs) {
    const k = o.kind || 'pilar';
    if (k === 'baixant') { g.add(cyl(Math.min(o.w, o.h) / 2, Math.min(o.w, o.h) / 2, H, mat('#D6D9DD', { roughness: 0.5 }), o.x + o.w / 2, 0, o.y + o.h / 2)); continue; }
    if (k === 'xemeneia') {
      g.add(box(o.w, 110, o.h, mat('#B9876A'), o.x, 0, o.y));
      g.add(box(o.w * 0.6, 55, 3, mat('#2E2420'), o.x + o.w * 0.2, 10, o.y + o.h - 2));
      g.add(box(o.w + 6, 6, o.h + 6, mat(shade(pal.wood, -0.25)), o.x - 3, 110, o.y - 3));
      g.add(box(o.w * 0.7, H - 116, o.h * 0.7, mat(pal.wall), o.x + o.w * 0.15, 116, o.y + o.h * 0.15));
      continue;
    }
    g.add(box(o.w, H, o.h, mat(k === 'encastat' ? shade(pal.blanc, -0.05) : pal.wall), o.x, 0, o.y));
  }
  // sostre: només a la passejada (no fa ombra perquè el sol entri igual)
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(room.w + 2 * T, room.l + 2 * T), mat(shade(pal.wall, 0.2), { roughness: 1, emissive: new THREE.Color(shade(pal.wall, 0.1)), emissiveIntensity: 0.55 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(room.w / 2, H, room.l / 2); ceil.visible = false; g.add(ceil); ceils.push(ceil);
  // llum de sostre
  g.add(cyl(0.6, 0.6, 40, mat('#333'), room.w / 2, H - 40, room.l / 2));
  g.add(cyl(8, 22, 18, new THREE.MeshStandardMaterial({ color: pal.det, emissive: '#FFD27A', emissiveIntensity: 0.25, side: THREE.DoubleSide }), room.w / 2, H - 58, room.l / 2));
  return g;
}
function show(cv, room, p) { showMany(cv, [{ room, p, ox: 0, oz: 0 }], {}); }
// list: [{room, p, ox, oz}] en cm de la planta; opts: {floor: casa de nines, pass: [{x,y,w,h}] passos entre habitacions, start: {x,z,yaw}}
function showMany(cv, list, opts) {
  stop();
  opts = opts || {};
  canvas = cv; FLOOR = !!opts.floor; PASS = opts.pass || []; START = opts.start || null;
  ROOMS3 = list.map(e => ({ ox: e.ox, oz: e.oz, w: e.room.w, l: e.room.l, h: e.room.h, room: e.room }));
  const x0 = Math.min(...ROOMS3.map(r => r.ox)), z0 = Math.min(...ROOMS3.map(r => r.oz));
  const x1 = Math.max(...ROOMS3.map(r => r.ox + r.w)), z1 = Math.max(...ROOMS3.map(r => r.oz + r.l));
  R = { x0, z0, w: x1, l: z1, h: Math.max(...ROOMS3.map(r => r.h)), cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, S: Math.max(x1 - x0, z1 - z0), first: list[0].room };
  const w = cv.clientWidth || 800, h = cv.clientHeight || 600;
  renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(w, h, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  scene = new THREE.Scene(); scene.background = new THREE.Color('#31405A');
  camera = new THREE.PerspectiveCamera(45, w / h, 5, 20000);
  L.hemi = new THREE.HemisphereLight('#FFF6E8', '#6B5B4B', 1.1); scene.add(L.hemi);
  const sun = L.sun = new THREE.DirectionalLight('#FFF1DD', 1.5), S = R.S;
  sun.position.set(R.cx - S * 0.3, R.h * 2.4 + S * 0.4, R.cz - S * 1.1); sun.target.position.set(R.cx, 0, R.cz);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 10, far: S * 6 + 1000 });
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.6;
  scene.add(sun); scene.add(sun.target);
  walls = []; ceils = []; solids = []; L.small = []; L.lamps = [];
  for (const e of list) {
    const room = e.room, p = e.p, rg = new THREE.Group();
    rg.position.set(e.ox, 0, e.oz);
    rg.add(buildRoom(room, p));
    for (const it of p.items) rg.add(furniture(it, p.pal));
    scene.add(rg);
    const lamp = new THREE.PointLight('#FFD9A0', list.length > 1 ? 0.35 : 0.6, 0, 0); lamp.position.set(e.ox + room.w / 2, room.h - 70, e.oz + room.l / 2); scene.add(lamp); L.lamps.push(lamp);
    // el que no es pot travessar caminant (les catifes i les zones de joc sí)
    for (const it of p.items) if (!it.rug && !it.floor && (it.H || 0) > 3) solids.push({ x: it.r.x + e.ox, y: it.r.y + e.oz, w: it.r.w, h: it.r.h });
    for (const o of room.obs || []) solids.push({ x: +o.x + e.ox, y: +o.y + e.oz, w: +o.w, h: +o.h });
    // llums de peu i de tauleta: s'encenen de nit
    for (const it of p.items) if (it.k === 'llum' || it.k === 'tauleta') {
      const pl = new THREE.PointLight('#FFC978', 0, 380, 1.6);
      pl.position.set(e.ox + it.r.x + it.r.w / 2, it.k === 'llum' ? it.H - 15 : it.H + 25, e.oz + it.r.y + it.r.h / 2);
      scene.add(pl); L.small.push(pl);
    }
  }
  L.lamp = L.lamps[0];
  walk = null;
  orbit.cx = R.cx; orbit.cz = R.cz; orbit.d = S * (FLOOR ? 1.25 : 1.55) + 150;
  // de primer, com si entressis per la porta: la càmera darrere la paret de la porta, una mica de biaix
  const r0 = list[0].room, dw = r0.doors.length ? r0.doors[0].wall : 2;
  orbit.th = [-Math.PI / 2, 0, Math.PI / 2, Math.PI][dw] + 0.55; orbit.ph = FLOOR ? 0.75 : 0.95;
  bind(cv);
  need = true; loop();
}
function place() {
  if (walk) {
    camera.position.set(walk.x, EYE, walk.z);
    const cp = Math.cos(walk.pitch);
    camera.lookAt(walk.x + Math.cos(walk.yaw) * cp * 100, EYE + Math.sin(walk.pitch) * 100, walk.z + Math.sin(walk.yaw) * cp * 100);
    for (const wg of walls) { wg.visible = true; wg.scale.y = 1; }
    return;
  }
  const { th, ph, d, cx, cz } = orbit;
  camera.position.set(cx + d * Math.sin(ph) * Math.cos(th), Math.max(40, d * Math.cos(ph)), cz + d * Math.sin(ph) * Math.sin(th));
  camera.lookAt(cx, Math.min(80, R.h * 0.3), cz);
  // planta: casa de nines (parets baixes); una habitació: amagar les parets que tapen
  const c = camera.position;
  for (const wg of walls) {
    if (FLOOR) { wg.visible = true; wg.scale.y = 0.36; continue; }
    const k = wg.userData.k;
    wg.visible = !(k === 0 && c.z < 0 || k === 1 && c.x > R.w || k === 2 && c.z > R.l || k === 3 && c.x < 0);
  }
}
function loop(t) {
  raf = requestAnimationFrame(loop);
  const dt = Math.min(0.05, ((t || 0) - tPrev) / 1000); tPrev = t || 0;
  if (walk && dt > 0) step(dt);
  if (!need) return;
  need = false; place(); renderer.render(scene, camera);
}
function bind(cv) {
  const pts = new Map(); let pinch = 0;
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) pinch = dist2(); };
  const dist2 = () => { const [a, b] = Array.from(pts.values()); return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  cv.onpointermove = e => {
    if (!pts.has(e.pointerId)) return;
    const [px, py] = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1 && walk) { walk.yaw += (e.clientX - px) * 0.006; walk.pitch = Math.max(-1.1, Math.min(1.1, walk.pitch - (e.clientY - py) * 0.005)); }
    else if (pts.size === 1) { orbit.th += (e.clientX - px) * 0.008; orbit.ph = Math.max(0.12, Math.min(1.45, orbit.ph - (e.clientY - py) * 0.006)); }
    else if (pts.size === 2) { const d = dist2(); if (pinch) zoom(pinch / d); pinch = d; }
    need = true;
  };
  cv.onpointerup = cv.onpointercancel = e => { pts.delete(e.pointerId); pinch = 0; };
  cv.onwheel = e => { e.preventDefault(); if (walk) { move(e.deltaY > 0 ? -25 : 25, 0); need = true; return; } zoom(e.deltaY > 0 ? 1.1 : 0.9); need = true; };
}
function zoom(f) { const S = R.S || Math.max(R.w, R.l); orbit.d = Math.max(S * 0.35, Math.min(S * 4, orbit.d * f)); need = true; }
/* ---------- passejada en primera persona ---------- */
const KEYS = new Set();
function onKey(e) {
  if (!walk) return;
  const tg = e.target && e.target.tagName;
  if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT') return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (!['w', 'a', 's', 'd', 'q', 'e', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) return;
  e.preventDefault();
  if (e.type === 'keydown') KEYS.add(k); else KEYS.delete(k);
}
window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey);
window.addEventListener('blur', () => KEYS.clear());
// el punt (x, z) és lliure? (radi de la persona RAD)
function inRooms(x, z, m) { return ROOMS3.some(r => x >= r.ox + m && x <= r.ox + r.w - m && z >= r.oz + m && z <= r.oz + r.l - m) || PASS.some(p => x >= p.x && x <= p.x + p.w && z >= p.y && z <= p.y + p.h); }
function freeAt(x, z) {
  if (!inRooms(x, z, RAD)) return false;
  for (const r of solids) if (x > r.x - RAD && x < r.x + r.w + RAD && z > r.y - RAD && z < r.y + r.h + RAD) return false;
  return true;
}
// avançar (fw) i anar de costat (st) en cm; si xoca, llisca per la paret
function move(fw, st) {
  const c = Math.cos(walk.yaw), sn = Math.sin(walk.yaw);
  const dx = c * fw - sn * st, dz = sn * fw + c * st;
  const free0 = freeAt(walk.x, walk.z);   // si comença dins d'un moble, que en pugui sortir
  if (freeAt(walk.x + dx, walk.z + dz) || (!free0 && inRooms(walk.x + dx, walk.z + dz, 2))) { walk.x += dx; walk.z += dz; }
  else if (freeAt(walk.x + dx, walk.z)) walk.x += dx;
  else if (freeAt(walk.x, walk.z + dz)) walk.z += dz;
}
function step(dt) {
  let fw = 0, st = 0, tu = 0;
  if (KEYS.has('w') || KEYS.has('ArrowUp')) fw += 1;
  if (KEYS.has('s') || KEYS.has('ArrowDown')) fw -= 1;
  if (KEYS.has('a')) st -= 1;
  if (KEYS.has('d')) st += 1;
  if (KEYS.has('ArrowLeft') || KEYS.has('q')) tu -= 1;
  if (KEYS.has('ArrowRight') || KEYS.has('e')) tu += 1;
  fw += -walk.joy.y; tu += walk.joy.x;
  if (walk.tour) {
    if (fw || st || tu) { const cb = TOURCB; walk.tour = null; if (cb && cb.onEnd) cb.onEnd(true); }   // l'usuari agafa el control
    else { tourStep(dt); return; }
  }
  if (!fw && !st && !tu) return;
  walk.yaw += tu * TURN * dt;
  if (fw || st) move(fw * SPEED * dt, st * SPEED * dt);
  need = true;
}
/* ---------- visita guiada: camí per una graella de 10 cm entre els punts lliures ---------- */
const GC = 10;
function plan(from, to) {
  const nx = Math.ceil((R.w - R.x0) / GC) + 1, nz = Math.ceil((R.l - R.z0) / GC) + 1, N = nx * nz;
  const cx = i => R.x0 + i * GC, cz = j => R.z0 + j * GC;
  const ok = new Uint8Array(N); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) ok[j * nx + i] = freeAt(cx(i), cz(j)) ? 1 : 0;
  const cell = (x, z) => { let bi = -1, bd = 1e9; const i0 = Math.round((x - R.x0) / GC), j0 = Math.round((z - R.z0) / GC);
    for (let j = Math.max(0, j0 - 8); j <= Math.min(nz - 1, j0 + 8); j++) for (let i = Math.max(0, i0 - 8); i <= Math.min(nx - 1, i0 + 8); i++) { const q = j * nx + i; if (ok[q]) { const d = Math.hypot(cx(i) - x, cz(j) - z); if (d < bd) { bd = d; bi = q; } } }
    return bi; };
  const s0 = cell(from[0], from[1]); if (s0 < 0) return null;
  const prev = new Int32Array(N).fill(-2); prev[s0] = -1; const qu = [s0];
  for (let h = 0; h < qu.length; h++) {
    const q = qu[h], i = q % nx, j = (q - i) / nx;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
      const r = b * nx + a; if (!ok[r] || prev[r] !== -2) continue;
      if (di && dj && (!ok[j * nx + a] || !ok[b * nx + i])) continue;
      prev[r] = q; qu.push(r);
    }
  }
  // el punt accessible més proper al destí
  let best = -1, bd = 1e9;
  for (const q of qu) { const i = q % nx, j = (q - i) / nx, d = Math.hypot(cx(i) - to[0], cz(j) - to[1]); if (d < bd) { bd = d; best = q; } }
  if (best < 0 || bd > 160) return null;
  const path = []; for (let q = best; q >= 0; q = prev[q]) { const i = q % nx; path.push([cx(i), cz((q - i) / nx)]); }
  path.reverse();
  // allisar: saltar punts quan es veu el següent sense xocar
  const los = (a, b) => { const n = Math.ceil(d2(a, b) / 5); for (let k = 1; k < n; k++) if (!freeAt(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)) return false; return true; };
  const out = [path[0]];
  for (let k = 1; k < path.length; k++) if (k === path.length - 1 || !los(out[out.length - 1], path[k + 1])) out.push(path[k]);
  return out;
}
const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function angTo(a, b) { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }
// targets: [{x, z, name}]; cb: {onRoom(name, i), onEnd(stopped)}
function tour(targets, cb) {
  if (!walk) setWalk(true);
  TOURCB = cb || {};
  walk.tour = { targets: targets.slice(), path: null, i: 0, mode: 'look', t: 0, name: '' };
  nextTarget();
}
function nextTarget() {
  const T = walk.tour;
  while (T.targets.length) {
    const g = T.targets.shift(), pth = plan([walk.x, walk.z], [g.x, g.z]);
    if (!pth) continue;
    Object.assign(T, { path: pth, i: 1, mode: 'go', name: g.name });
    return;
  }
  walk.tour = null; if (TOURCB.onEnd) TOURCB.onEnd(false);
}
function tourStep(dt) {
  const T = walk.tour;
  if (T.mode === 'go') {
    const p = T.path[T.i];
    if (!p) { T.mode = 'look'; T.t = 0; if (TOURCB.onRoom) TOURCB.onRoom(T.name); need = true; return; }
    const d = d2([walk.x, walk.z], p);
    if (d < 6) { T.i++; return; }
    const want = Math.atan2(p[1] - walk.z, p[0] - walk.x), da = angTo(walk.yaw, want);
    walk.yaw += Math.sign(da) * Math.min(Math.abs(da), 2.4 * dt);
    walk.pitch += (-0.08 - walk.pitch) * Math.min(1, dt * 3);
    const v = Math.min(d, 95 * dt * Math.max(0.15, Math.cos(da)));
    walk.x += (p[0] - walk.x) / d * v; walk.z += (p[1] - walk.z) / d * v;
  } else {
    // mirar al voltant (uns 290°) i passar a la següent habitació
    T.t += dt; walk.yaw += 0.9 * dt;
    if (T.t > 5.6) nextTarget();
  }
  need = true;
}
function stopTour() { if (walk && walk.tour) { walk.tour = null; } }
// on comença: just entrant per la porta (o pel costat obert), mirant cap a dins
function startPos() {
  if (START) return { x: START.x, z: START.z, yaw: START.yaw, pitch: -0.08, joy: { x: 0, y: 0 } };
  const R = Object.assign({}, ROOMS3[0], ROOMS3[0].room);
  const e = (R.doors || []).concat(R.opens || [])[0];
  let x = R.w / 2, z = R.l / 2, yaw = -Math.PI / 2;
  if (e) {
    const m = e.pos + e.width / 2, d = 45;
    if (e.wall === 0) { x = m; z = d; yaw = Math.PI / 2; } else if (e.wall === 2) { x = m; z = R.l - d; yaw = -Math.PI / 2; }
    else if (e.wall === 1) { x = R.w - d; z = m; yaw = Math.PI; } else { x = d; z = m; yaw = 0; }
    // mira cap al centre de l'habitació (si la porta és en un racó, no mira la paret)
    yaw = Math.atan2(R.l / 2 - z, R.w / 2 - x);
  }
  // si hi ha un moble, busca el punt lliure més proper
  if (!freeAt(x + R.ox, z + R.oz)) {
    let best = null;
    for (let r = 10; r < Math.max(R.w, R.l) && !best; r += 10) for (let a = 0; a < 16 && !best; a++) {
      const px = x + r * Math.cos(a * Math.PI / 8), pz = z + r * Math.sin(a * Math.PI / 8);
      if (freeAt(px + R.ox, pz + R.oz)) best = [px, pz];
    }
    if (best) [x, z] = best;
  }
  return { x: x + R.ox, z: z + R.oz, yaw, pitch: -0.08, joy: { x: 0, y: 0 } };
}
function setWalk(on) {
  if (!camera) return;
  walk = on ? startPos() : null;
  KEYS.clear();
  camera.fov = on ? 68 : 45; camera.near = on ? 2 : 5; camera.updateProjectionMatrix();
  for (const c of ceils) c.visible = !!on;
  if (canvas) canvas.style.cursor = on ? 'crosshair' : '';
  need = true;
}
function joy(x, y) { if (walk) { walk.joy.x = x; walk.joy.y = y; } }
function walkPos() { return walk ? { x: walk.x, z: walk.z, yaw: walk.yaw } : null; }
function stop() {
  cancelAnimationFrame(raf); raf = 0; walk = null; KEYS.clear();
  if (renderer) { renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); renderer = null; }
  if (scene) scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  scene = null;
}
function resize() {
  if (!renderer || !canvas) return;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); need = true;
}
function snapshot() { if (!renderer) return null; place(); renderer.render(scene, camera); return canvas.toDataURL('image/png'); }

// de nit: poca llum de fora, s'encenen els llums (el fons queda blau pissarra, mai negre)
function night(on) {
  if (!scene || !L.hemi) return;
  L.hemi.intensity = on ? 0.18 : 1.1;
  L.sun.intensity = on ? 0.05 : 1.5;
  for (const lp of L.lamps || [L.lamp]) lp.intensity = on ? 1.6 : (L.lamps.length > 1 ? 0.35 : 0.6);
  for (const pl of L.small) pl.intensity = on ? 1.4 : 0;
  scene.background = new THREE.Color(on ? '#24344A' : '#31405A');
  need = true;
}
// sol: (dx, dz) = cap on és el sol al pla; alt = alçada en graus (sota l'horitzó, quasi fosc)
function sun(dx, dz, alt) {
  if (!scene || !L.sun) return;
  const a = alt * Math.PI / 180, D2 = R.S * 2 + 400, k = Math.max(0, Math.sin(a));
  L.sun.position.set(R.cx + dx * Math.cos(a) * D2, Math.max(20, Math.sin(a) * D2), R.cz + dz * Math.cos(a) * D2);
  L.sun.intensity = alt > 0 ? 0.4 + 1.6 * Math.min(1, k * 1.8) : 0.03;
  L.sun.color.set(alt < 12 ? '#FFC58A' : '#FFF1DD');
  L.hemi.intensity = alt > 0 ? 0.55 + 0.6 * Math.min(1, k * 2) : 0.25;
  scene.background = new THREE.Color(alt > 0 ? '#31405A' : '#24344A');
  need = true;
}
window.Vista3D = { sun, show, showMany, stop, resize, snapshot, night, walk: setWalk, joy, walkPos, tour, stopTour };
})();
