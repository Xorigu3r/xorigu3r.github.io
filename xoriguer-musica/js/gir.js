// Xoriguer Música — passar de pàgina com al launcher Full (Gir.java): el full d'abans es doblega per una cantonada
// i se'n va; a sota ja hi ha la pàgina nova. Mateix angle, mateixa durada (0,9 s) i mateixes llums que el launcher.
// El full no es fotografia: es mouen els elements de la pàgina vella a una capa que es retalla amb clip-path, i el dors es pinta en un canvas.
import { $, llegeix } from './util.js';

const TAN = 0.24, DURADA = 900;
const Y0 = 0.214, K = 0.55;      // el doblec del fons (en amplades de pantalla): iguals que a eines/genera_full.py i tema-full.css
let viu = null;

const reduit = matchMedia('(prefers-reduced-motion: reduce)');
const estret = matchMedia('(max-width: 599px)');
export const esFull = () => document.documentElement.dataset.tema === 'grafit';
const esMat = () => esFull() && 'mat' in document.documentElement.dataset;
const pot = () => !document.hidden && !reduit.matches && llegeix('opcions', {}).gir !== false && !document.body.classList.contains('mode-mini');

/** Contorn del full: a l'estil del launcher, la corba del doblec; si no, el rectangle de la pàgina. */
function contorn(W, H) {
  const r = $('principal').getBoundingClientRect();
  if (!(esFull() && estret.matches)) return [[r.left, r.top], [r.right, r.top], [r.right, H], [r.left, H]];
  if (esMat()) {      // la planxa llisa de tema-mat.css: cantons rodons i comença 10,5 vw abans del final de la capçalera
    const y = $('lateral').getBoundingClientRect().bottom - 0.105 * W, R = 26, q = [];
    for (let i = 0; i <= 6; i++) { const a = Math.PI / 12 * i; q.push([R - R * Math.cos(a), y + R - R * Math.sin(a)]); }
    return [...q, ...q.map(([a, b]) => [W - a, b]).reverse(), [W, H], [0, H]];
  }
  const p = [], b = [[0, 0], [0.25, 0.12], [0.72, 0.17], [1, 0.34]], dalt = $('app').getBoundingClientRect().top;
  for (let i = 0; i <= 20; i++) {
    const t = i / 20, u = 1 - t, f = (k) => u * u * u * b[0][k] + 3 * u * u * t * b[1][k] + 3 * u * t * t * b[2][k] + t * t * t * b[3][k];
    p.push([f(0) * W, dalt + (Y0 + f(1) * K) * W]);
  }
  p.push([W, H], [0, H]);
  return p;
}
/** El tros del polígon que queda al costat s (-1: abans del plec; 1: després). dist = distància amb signe a la ratlla del plec. */
function talla(pol, dist, s) {
  const out = [];
  for (let i = 0; i < pol.length; i++) {
    const a = pol[i], b = pol[(i + 1) % pol.length], da = dist(a) * s, db = dist(b) * s;
    if (da >= 0) out.push(a);
    if ((da > 0 && db < 0) || (da < 0 && db > 0)) { const k = da / (da - db); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
  }
  return out;
}

/** Acaba de cop el gir que hi hagi en marxa. */
export function acaba() { if (viu) { cancelAnimationFrame(viu.raf); viu.capa.remove(); viu.cv.remove(); viu = null; } }

/**
 * Agafa la pàgina que hi ha a `cont` (la buida) i torna la funció que engega el gir cap a d (1: endavant, -1: enrere).
 * null si no s'ha de girar (moviments desactivats, app al fons...): aleshores no toca res.
 */
export function agafa(cont, d) {
  acaba();
  if (!d || !pot() || !cont.firstChild) return null;
  const W = innerWidth, H = innerHeight, r = cont.getBoundingClientRect(), scroll = cont.scrollTop, pol = contorn(W, H);
  const capa = document.createElement('div'), full = document.createElement('div'), cv = document.createElement('canvas');
  capa.className = 'gir-capa'; full.className = 'contingut gir-full'; cv.className = 'gir-dors';
  capa.setAttribute('aria-hidden', 'true'); capa.inert = true;
  full.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
  const tros = document.createDocumentFragment();
  while (cont.firstChild) tros.append(cont.firstChild);
  full.append(tros); capa.append(full); $('app').append(capa, cv);
  full.scrollTop = scroll;
  const ppp = Math.min(devicePixelRatio || 1, 1.5);
  cv.width = Math.round(W * ppp); cv.height = Math.round(H * ppp);
  const jo = viu = { capa, cv, raf: 0 };
  const n = Math.hypot(1, TAN), nx = d / n, ny = TAN / n, cau = (H - Math.min(...pol.map((q) => q[1]))) * TAN;
  const x = cv.getContext('2d'), grafit = esFull(), mat = esMat();
  const dors = mat ? '#3A3E44' : grafit ? '#7C8184' : '#4A5B77';
  const cami = (p) => { x.beginPath(); p.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.closePath(); };
  const pinta = (t) => {
    const px = d > 0 ? W - t * (W + cau) : t * (W + cau), dist = (q) => (q[0] - px) * nx + (q[1] - H) * ny;
    const queda = talla(pol, dist, -1), fora = talla(pol, dist, 1);
    capa.style.clipPath = queda.length > 2 ? `polygon(${queda.map((q) => q[0].toFixed(1) + 'px ' + q[1].toFixed(1) + 'px').join(',')})` : 'polygon(0 0,0 0,0 0)';
    x.setTransform(ppp, 0, 0, ppp, 0, 0); x.clearRect(0, 0, W, H);
    if (fora.length < 3) return;
    x.save(); x.beginPath(); x.rect(r.left, 0, W - r.left, H); x.clip();      // a l'ordinador, la barra lateral no es tapa
    const o = 0.15 * W, g = x.createLinearGradient(px, H, px + nx * o, H + ny * o);      // ombra a la pàgina nova
    g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); cami(fora); x.fillStyle = g; x.fill();
    const rev = fora.map((q) => { const k = 2 * dist(q); return [q[0] - k * nx, q[1] - k * ny]; });      // el dors, girat pel plec
    cami(rev); x.fillStyle = dors; x.fill();
    const a = 0.42 * W, h = x.createLinearGradient(px, H, px - nx * a, H - ny * a);
    h.addColorStop(0, 'rgba(0,0,0,.6)'); h.addColorStop(0.1, 'rgba(0,0,0,.1)'); h.addColorStop(0.24, mat ? 'rgba(255,255,255,.09)' : 'rgba(255,255,255,.5)'); h.addColorStop(0.5, mat ? 'rgba(255,255,255,.03)' : 'rgba(255,255,255,.08)'); h.addColorStop(1, 'rgba(0,0,0,.3)');
    x.fillStyle = h; x.fill(); x.restore();
  };
  pinta(0);
  return () => {
    let t0 = 0;
    const pas = (ara) => {
      if (viu !== jo) return;
      t0 ||= ara;      // compta des del primer fotograma: dibuixar la pàgina nova no es menja el principi
      const p = Math.min(1, (ara - t0) / DURADA);
      if (p >= 1) { acaba(); return; }
      pinta((1 - Math.cos(Math.PI * p)) / 2);
      jo.raf = requestAnimationFrame(pas);
    };
    jo.raf = requestAnimationFrame(pas);
    setTimeout(() => { if (viu === jo) acaba(); }, DURADA + 900);      // si les animacions s'aturen (pantalla apagada), fora igualment
  };
}

/** Lliscar amb el dit: passa(1) cap a la pàgina següent, passa(-1) cap a l'anterior. Com al launcher: 44 px i més de costat que amunt o avall. */
export function lliscar(el, passa) {
  let x0 = 0, y0 = 0, fet = true;
  el.addEventListener('touchstart', (e) => {
    fet = e.touches.length !== 1 || !!e.target.closest('input, .nansa, .menu');
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
  }, { passive: true });
  el.addEventListener('touchmove', (e) => {
    if (fet) return;
    const dx = e.touches[0].clientX - x0, dy = e.touches[0].clientY - y0;
    if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) { fet = true; return; }      // ja es mou amunt o avall: no és un canvi de pàgina
    if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    fet = true;
    passa(dx < 0 ? 1 : -1);
  }, { passive: true });
}
