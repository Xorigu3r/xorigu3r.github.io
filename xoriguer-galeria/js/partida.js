// Pantalla partida, com la pàgina d'inici del launcher «Full»: a dalt els plans grisos amb el plec en diagonal, al mig la corba de metall amb el botó rodó
// i a baix, sobre el metall raspallat, la graella. La part de dalt és la capçalera (#cap) a sobre de la graella; en lliscar les fotos s'encongeix fins a una franja.
// Només hi ha transformacions i un clip-path (res de mask ni filter), perquè vagi fi mentre es llisca.
import { $ } from './util.js';

const PRIM = 30;                                   // alçada de la corba quan la part de dalt està recollida
const E = { H: 0, C: 0, G: 0, W: 0, p: 0, el: null, actiu: false };
const cap = () => $('cap');
/** Estil «Mat»: una ratlla plana a l'alçada del botó rodó, en lloc del plec de metall. */
const mat = () => 'mat' in document.documentElement.dataset;
const entre = (x) => Math.max(0, Math.min(1, x));
const escrivint = () => /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '');

let darrer = false;
/** Hi ha pantalla partida? Estil «Full» i mòbil dret (amb el teclat obert val el que hi havia). */
export function potPartir() {
  if (document.documentElement.dataset.full === undefined || innerWidth >= 900) return (darrer = false);
  if (escrivint()) return darrer;
  return (darrer = innerHeight > innerWidth * 1.15);
}

export function posaPartida(on) {
  E.actiu = on; E.el = null; E.p = 0;
  cap().classList.toggle('partida', on);
  cap().classList.remove('recollida');
  document.body.classList.toggle('partida', on);
  if (on) mides(); else neteja();
}
function neteja() {
  cap().style.top = '';
  for (const x of cap().querySelectorAll('.cap-fila, .plec, .dalt, .dalt-fons, .dalt-boto')) x.style.transform = x.style.opacity = x.style.clipPath = '';
}
/** Calcula les mides (en girar el mòbil o canviar la finestra). */
export function mides() {
  if (!E.actiu) return;
  const c = cap(), st = document.documentElement.style;
  E.W = innerWidth;
  E.G = Math.round(Math.min(E.W * 0.38, innerHeight * 0.2));
  E.H = Math.round(Math.max(innerHeight * 0.52, E.G + 190));
  st.setProperty('--cap-h', E.H + 'px');
  st.setProperty('--plec-g', E.G + 'px');
  st.setProperty('--pla-h', innerHeight + 'px');
  st.setProperty('--tall-x', 0.744 * E.W * (1 - (E.H - E.G + 4) / innerHeight) + 'px');     // on és el plec en diagonal al peu de la tira
  E.C = Math.round(c.querySelector('.cap-fila').offsetHeight + PRIM);
  aplica();
}
/** Alçada que es veu ara de la part de dalt (0 si no n'hi ha) i alçada mínima. */
export const altDalt = () => (E.actiu ? E.H - E.p : 0);
/** «Mat»: on comença la planxa de baix, des de dalt de la pantalla (0 si no n'hi ha). */
export const liniaMat = () => (E.actiu && mat() ? E.linia - E.p : 0);
export const altMin = () => (E.actiu ? E.C : 0);

/** Lliga la part de dalt a una llista que es desplaça. */
export function segueix(el) {
  E.el = el;
  if (!E.actiu) return;
  el.classList.add('sota-cap');
  el.addEventListener('scroll', () => { if (E.el === el) aplica(); }, { passive: true });
  aplica();
}
export function aplica() {
  if (!E.actiu) return;
  const c = cap(), R = Math.max(1, E.H - E.C), p = E.p = Math.max(0, Math.min(R, E.el ? E.el.scrollTop : 0)), q = p / R;
  const b = E.G + (PRIM - E.G) * q, y = E.H - b, W = E.W, k = b / 430;
  const q1 = (s) => c.querySelector(s);
  c.style.top = -p + 'px';
  const l = E.linia = Math.round(y + b * 0.535), M = mat();
  q1('.plec').style.transform = M ? `translateY(${l}px)` : `scaleY(${b / E.G})`;
  // els plans acaben just a la vora de dalt de la corba
  q1('.dalt-fons').style.clipPath = M ? `path("M0 0H${W}V${l + 28}A28 28 0 0 0 ${W - 28} ${l}H0Z")` : `path("M0 0H${W}V${y + 380 * k}C${W * 0.72} ${y + 197 * k} ${W * 0.25} ${y + 143 * k} 0 ${y + 13 * k}Z")`;
  q1('.dalt').style.opacity = entre(1 - q * 1.7);
  const f = q1('.cap-fila');
  f.style.transform = `translateY(${p}px)`; f.style.opacity = entre((q - 0.6) / 0.35);
  q1('.dalt-boto').style.transform = `translate(-50%, -50%) translateY(${y + b * 0.535}px) scale(${1 - 0.48 * q})`;
  c.classList.toggle('recollida', q > 0.62);
}

/** El dit amunt i avall sobre la part de dalt també desplaça la graella (amb inèrcia). */
export function iniciaDitDalt() {
  const c = cap();
  let y = 0, x = 0, t = 0, v = 0, mode = 0, raf = 0;
  const para = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
  c.addEventListener('touchstart', (e) => { para(); mode = 0; if (!E.actiu || !E.el || e.touches.length !== 1) { mode = -1; return; } x = e.touches[0].clientX; y = e.touches[0].clientY; t = e.timeStamp; v = 0; }, { passive: true });
  c.addEventListener('touchmove', (e) => {
    if (mode < 0) return;
    const q = e.touches[0], dy = y - q.clientY, dx = x - q.clientX;
    if (!mode) { if (Math.hypot(dx, dy) < 6) return; mode = Math.abs(dy) > Math.abs(dx) * 1.1 ? 1 : -1; if (mode < 0) return; }
    if (e.cancelable) e.preventDefault();
    E.el.scrollTop += dy;
    const dt = e.timeStamp - t;
    if (dt > 0) v = 0.7 * dy / dt + 0.3 * v;
    y = q.clientY; t = e.timeStamp;
  }, { passive: false });
  const fi = (e) => {
    if (mode !== 1 || e.timeStamp - t > 80) { mode = -1; return; }
    mode = -1;
    let a = performance.now();
    const el = E.el;
    const pas = (n) => { const dt = Math.min(40, n - a); a = n; v *= Math.pow(0.997, dt); if (Math.abs(v) < 0.03 || E.el !== el) { raf = 0; return; } el.scrollTop += v * dt; raf = requestAnimationFrame(pas); };
    raf = requestAnimationFrame(pas);
  };
  c.addEventListener('touchend', fi, { passive: true });
  c.addEventListener('touchcancel', () => { mode = -1; }, { passive: true });
  c.addEventListener('wheel', (e) => { if (E.actiu && E.el && Math.abs(e.deltaY) > Math.abs(e.deltaX)) E.el.scrollTop += e.deltaY; }, { passive: true });
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) aplica(); });
