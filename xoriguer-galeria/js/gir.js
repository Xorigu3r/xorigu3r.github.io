// Passar full (còpia adaptada de Xoriguer-Arxius/www/js/gir.js): en canviar de pestanya (Fotos, Àlbums, Preferides) o entrar i sortir d'un àlbum,
// el full de metall es doblega per la cantonada i se'n va, com al launcher «Full» (../Full-Launcher, Gir.java). Amb el dit, el plec el segueix.
// Els elements de la vista vella passen al full que gira (no se'n fa cap còpia) i, si es deixa anar aviat, hi tornen.
// Dins del visor, passar d'una foto a l'altra continua sent lliscar (el visor no és aquí).
import { $ } from './util.js';
import { liniaMat } from './partida.js';

const DURADA = 420, TAN = 0.24, N = Math.sqrt(1 + TAN * TAN), LLINDAR = 3;
let ara = null;                    // el gir que es veu: { acaba() }
let permes = () => true;           // l'opció de l'app
export const posaPermes = (f) => { permes = f; };
export const acabaGir = () => ara?.acaba();

// sense gir: l'opció treta, les animacions del sistema tretes, o la pantalla ampla (a l'ordinador la capçalera és a la barra lateral)
const quiet = () => document.hidden || !permes() || matchMedia('(prefers-reduced-motion: reduce)').matches || innerWidth >= 900;
const nou = (c) => { const x = document.createElement('div'); x.className = c; return x; };
const M = (a, b, c, d, e, f) => new DOMMatrix([a, b, c, d, e, f]);
const posaM = (el, m) => { el.style.transform = m.toString(); };
const entre = (x) => Math.max(0, Math.min(1, x));
const senseIds = (el) => { el.removeAttribute('id'); el.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id')); return el; };

// alçada que es veu de la capçalera (amb la pantalla partida, recollida o no: js/partida.js)
const alt = (cap) => cap.offsetHeight + (parseFloat(cap.style.top) || 0);

/** Passa el que es veu a «el» al full que gira. Després cal canviar la vista i cridar llest(). */
function munta(el, d) {
  const cap = $('cap'), R = el.getBoundingClientRect(), W = window.innerWidth, hv = alt(cap), lm = liniaMat(), plec = lm ? hv - lm : cap.querySelector('.plec')?.getBoundingClientRect().height || 0;
  const y0 = hv - plec, H = window.innerHeight - y0, dalt = el.scrollTop;
  if (W < 60 || H < 60 || !R.width) return null;

  const capa = nou('gir'), marc = nou('gir-marc'), tall = nou('gir-tall'), full = nou('gir-full'), dors = nou('gir-dors'), brill = nou('gir-brill'), ombra = nou('gir-ombra'), fons = nou('gir-fons');
  capa.setAttribute('aria-hidden', 'true'); capa.inert = true;
  const cau = H * TAN, nx = d / N, ny = TAN / N, U = W + cau + 40, V = 2.4 * (W + H), r = 0.42 * W;
  const mides = `width:${W}px;height:${H}px;`;
  // la vora de dalt del full és la corba del doblec de metall (o, en «Mat», la planxa amb la cantonada rodona)
  const vora = lm ? `clip-path:path("M0 0H${W - 28}A28 28 0 0 1 ${W} 28V${H}H0Z")` : plec ? `clip-path:path("M0 0C${W * 0.25} ${plec * 0.302} ${W * 0.72} ${plec * 0.428} ${W} ${plec * 0.853}V${H}H0Z")` : '';
  full.style.cssText = dors.style.cssText = mides + vora;
  marc.style.cssText = `left:0;top:${y0}px;${mides}${vora}`;
  tall.style.cssText = `width:${U}px;height:${V}px`;
  fons.style.cssText = `top:${-y0}px;width:${W}px;height:${window.innerHeight}px`;
  brill.style.cssText = `width:${U}px;background:linear-gradient(270deg,rgba(0,0,0,.55),rgba(0,0,0,.08) ${r * 0.1}px,rgba(255,255,255,.5) ${r * 0.24}px,rgba(255,255,255,.08) ${r * 0.5}px,rgba(0,0,0,.28) ${r}px)`;
  ombra.style.width = `${0.15 * W}px`;
  full.appendChild(fons);
  const vista = nou('vista');
  vista.style.cssText = `position:absolute;left:${R.left}px;top:${R.top - y0}px;width:${R.width}px;height:${R.height}px;overflow:hidden`;
  const copiaCap = senseIds(cap.cloneNode(true));
  // els nodes que es mouen perden el desplaçament: es guarda i es torna a posar (la graella, les tires de records i col·leccions)
  const desp = [...el.querySelectorAll('.desplaca, .records, .colleccions')].map((x) => [x, x.scrollTop, x.scrollLeft]);
  copiaCap.classList.add('gir-cap'); copiaCap.setAttribute('aria-hidden', 'true'); copiaCap.inert = true; copiaCap.style.height = `${cap.offsetHeight}px`;
  full.appendChild(vista); dors.appendChild(brill); tall.append(full, dors); marc.appendChild(ombra); capa.append(marc, tall);
  document.body.append(capa, copiaCap);
  const tira = cap.querySelector('.tira'), tiraC = copiaCap.querySelector('.tira');
  if (tira) tiraC.scrollLeft = tira.scrollLeft;
  vista.append(...el.childNodes); vista.scrollTop = dalt;
  for (const [x, t, l] of desp) { x.scrollTop = t; x.scrollLeft = l; }

  const origen = M(1, 0, 0, 1, 0, y0), files = [...copiaCap.querySelectorAll('.cap-titol')];
  let hn = hv;
  function pinta(t) {
    const x = d > 0 ? W - t * (W + cau) : t * (W + cau), P = x * nx + H * ny;
    const A = M(nx, ny, -ny, nx, x - U * nx + V / 2 * ny, H - U * ny - V / 2 * nx), I = A.inverse();     // (u, v) de la finestra girada -> full; u = U és el plec
    const Q = M(1 - 2 * nx * nx, -2 * nx * ny, -2 * nx * ny, 1 - 2 * ny * ny, 2 * nx * P, 2 * ny * P);   // reflexió pel plec
    posaM(tall, origen.multiply(A)); posaM(full, I); posaM(dors, I.multiply(Q));
    posaM(brill, Q.inverse().multiply(A).scale(1, V / 10));
    posaM(ombra, A.translate(U, 0).scale(1, V / 10));
    // la capçalera: l'alta (inici) puja o baixa; si són iguals, només canvien les lletres
    if (hv > hn) { copiaCap.style.transform = `translateY(${-(hv - hn) * entre(t / 0.9)}px)`; copiaCap.style.opacity = 1 - entre((t - 0.65) / 0.3); }
    else if (hv < hn) { cap.style.transform = `translateY(${-(hn - hv) * (1 - entre(t / 0.9))}px)`; cap.style.opacity = entre(t / 0.25); if (cap.classList.contains('partida')) copiaCap.style.opacity = 1 - entre(t / 0.3); }
    else { copiaCap.style.opacity = 1 - entre(t / 0.5); files.forEach((f) => { f.style.transform = `translateX(${-d * 60 * t}px)`; }); }
  }
  const neteja = () => { capa.remove(); copiaCap.remove(); cap.style.transform = cap.style.opacity = ''; };
  return {
    W, pinta,
    llest() { hn = alt(cap); copiaCap.style.zIndex = hv < hn ? 19 : 22; pinta(0); },
    treu: neteja,
    /** El dit s'ha fet enrere: els elements tornen a la llista. */
    torna() { el.replaceChildren(...vista.childNodes); neteja(); el.scrollTop = dalt; for (const [x, t, l] of desp) { x.scrollTop = t; x.scrollLeft = l; } },
  };
}

/** Mou el plec de t0 a t1 i després crida fi(). */
function anima(g, t0, t1, ms, corba, fi) {
  let viu = true, abans = 0, k = 0, n = 0;
  const jo = { acaba() { if (!viu) return; viu = false; if (ara === jo) ara = null; fi(); } };
  ara = jo;
  (function pas(ts) {
    if (!viu) return;
    if (ts) { if (++n > 1) k = Math.min(1, k + Math.min(40, ts - abans) / ms); abans = ts; }   // si el mòbil s'encalla un moment, el full espera en lloc de saltar
    try { g.pinta(t0 + (t1 - t0) * corba(k)); } catch { jo.acaba(); return; }
    if (k < 1) requestAnimationFrame(pas); else jo.acaba();
  })(0);
  setTimeout(jo.acaba, ms * 2.5 + 300);      // passi el que passi, que no quedi res a sobre
}
const suau = (k) => (1 - Math.cos(Math.PI * k)) / 2;
const frena = (k) => 1 - (1 - k) ** 2;

/** Canvia la vista d'«el» passant full: d = 1 endavant, -1 enrere. canvi() ha de pintar la vista nova. */
export function passa(el, d, canvi) {
  ara?.acaba();
  let g = null;
  if (d && !quiet()) try { g = munta(el, d); } catch (e) { console.warn('gir', e); }
  const r = canvi();
  if (g) { g.llest(); anima(g, 0, 1, DURADA, suau, g.treu); }
  return r;
}

/** El dit, de costat. prepara(d) torna null (no es pot) o { viu, canvia(), desfes(), confirma(), directe() }. */
export function iniciaDit(el, prepara) {
  let p = null, tocat = null;
  const solta = (torna) => {
    if (!p) return;
    const q = p; p = null;
    if (!q.d) return;
    if (!q.g) { if (!torna && Math.abs(q.dx) > 44) q.a.directe(); return; }
    const va = !torna && (q.t > 0.3 || q.v > 0.35);
    anima(q.g, q.t, va ? 1 : 0, Math.max(140, DURADA * (va ? 1 - q.t : q.t)), frena, () => {
      if (va) { q.g.treu(); q.a.confirma(); } else { q.a.desfes(() => q.g.torna()); }
    });
  };
  const mou = (e) => {
    if (!p || e.touches.length !== 1) return;
    const t = e.touches[0]; p.dx = t.clientX - p.x;
    if (!p.d) {
      const dy = t.clientY - p.y;
      if (Math.hypot(p.dx, dy) < LLINDAR) return;      // es decideix al primer moviment: si no s'atura, Android se'l queda com a desplaçament
      const d = p.dx < 0 ? 1 : -1;
      if (Math.abs(p.dx) < Math.abs(dy) * 1.3 || !e.cancelable) { p = null; return; }
      ara?.acaba();
      const a = prepara(d);
      if (!a) { p = null; return; }
      p.d = d; p.a = a; p.x = t.clientX; p.dx = 0;
      if (a.viu && !quiet()) {
        try { p.g = munta(el, d); } catch (x) { console.warn('gir', x); }
        if (p.g) { a.canvia(); p.g.llest(); }
      }
    }
    e.preventDefault();
    const dt = e.timeStamp - p.ut;
    if (dt > 0) { p.v = 0.6 * (-p.d * (t.clientX - p.ux) / dt) + 0.4 * p.v; p.ux = t.clientX; p.ut = e.timeStamp; }
    if (!p.g) return;
    p.t = entre(-p.d * p.dx / (p.g.W * 0.9));
    if (!p.pinta) p.pinta = requestAnimationFrame(() => { if (p?.g) { p.pinta = 0; p.g.pinta(p.t); } });
  };
  const fi = (e) => { if (!e.touches.length) solta(false); }, cancela = () => solta(true);
  const posa = (x, f) => { x[f]('touchmove', mou, { passive: false }); x[f]('touchend', fi); x[f]('touchcancel', cancela); };
  el.addEventListener('touchstart', (e) => {
    if (e.touches.length > 1) { solta(true); return; }
    // l'element que toca el dit passa al full que gira i els seus avisos ja no arriben a la llista: s'escolten a l'element mateix
    if (tocat) posa(tocat, 'removeEventListener');
    tocat = e.target; posa(tocat, 'addEventListener');
    p = null;
    // les tires que es desplacen de costat, la barra ràpida i els camps d'escriure van a la seva
    if (e.target.closest('input, textarea, select, video, audio, .records, .colleccions, .suggeriments, .rapid, [data-no-gir]')) return;
    const t = e.touches[0];
    p = { x: t.clientX, y: t.clientY, d: 0, dx: 0, t: 0, v: 0, ux: t.clientX, ut: e.timeStamp };
  }, { passive: true });
  el.addEventListener('touchmove', () => {}, { passive: false });   // sense un oient fix, Android pot començar a desplaçar abans d'avisar
}
window.addEventListener('resize', acabaGir);
