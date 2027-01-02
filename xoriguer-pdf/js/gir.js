// Girar full: a la vista «Pàgina» (i a la presentació) el full es doblega per la cantonada i se'n va, com al launcher «Full»
// (../Full-Launcher, Gir.java; la tècnica de peces que només es mouen amb transform és la de Xoriguer-Trucades/www/gir.js).
// Amb el dit, el plec el segueix. Només és dibuix: la pàgina de debò ja ha canviat a sota i, si res falla, el canvi es fa igualment.
import { E } from './estat.js';
import { $, llegeix } from './util.js';

const DURADA = 420, TAN = 0.24, N = Math.sqrt(1 + TAN * TAN), LLINDAR = 3;
let ara = null;      // el gir que es veu: { acaba() }

const quiet = () => document.hidden || llegeix('giraFull', true) === false || matchMedia('(prefers-reduced-motion: reduce)').matches;
const enPagina = () => !!E.doc && !!E.viewer?.pagesCount && E.viewer.scrollMode === E.viewerMod.ScrollMode.PAGE;
const nou = (c) => { const x = document.createElement('div'); x.className = c; return x; };
const M = (a, b, c, d, e, f) => new DOMMatrix([a, b, c, d, e, f]);
const posaM = (el, m) => { el.style.transform = m.toString(); };
const canvia = (d) => (d > 0 ? E.viewer.nextPage() : E.viewer.previousPage());
const potAnar = (d) => { const n = E.viewer.currentPageNumber + d; return n >= 1 && n <= E.viewer.pagesCount; };

/** Còpia del que es veu de la pàgina (dibuix, anotacions i camps omplerts); el text seleccionable no cal. */
function copia(div) {
  const fora = nou('pdfViewer gir-copia'), pag = nou('page');
  fora.setAttribute('style', $('visor-pdf').getAttribute('style') || '');
  pag.setAttribute('style', div.getAttribute('style') || '');
  fora.style.transform = ''; fora.style.padding = '0';
  const r0 = div.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  for (const fill of div.children) {
    if (fill.classList.contains('canvasWrapper')) {
      const w = nou('canvasWrapper');
      for (const cv of fill.querySelectorAll('canvas')) {
        const r = cv.getBoundingClientRect();
        if (!cv.width || !r.width) continue;
        const k = Math.min(1, r.width * dpr / cv.width), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(cv.width * k)); c.height = Math.max(1, Math.round(cv.height * k));
        c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height);
        c.style.cssText = `position:absolute;left:${r.left - r0.left}px;top:${r.top - r0.top}px;width:${r.width}px;height:${r.height}px`;
        w.appendChild(c);
      }
      pag.appendChild(w);
    } else if (!fill.classList.contains('textLayer')) {
      const c = fill.cloneNode(true), a = fill.querySelectorAll('input, textarea, select'), b = c.querySelectorAll('input, textarea, select');
      a.forEach((x, i) => { b[i].value = x.type === 'file' ? '' : x.value; if ('checked' in x) b[i].checked = x.checked; b[i].removeAttribute('name'); b[i].removeAttribute('id'); });
      pag.appendChild(c);
    }
  }
  fora.appendChild(pag);
  return fora;
}

/** Prepara el full d'ara a sobre de tot i canvia la pàgina a sota. Torna { pinta(t), treu() } o null si no es pot dibuixar. */
function munta(d) {
  const zona = $('zona-doc'), cont = $('contenidor'), vista = E.viewer.getPageView(E.viewer.currentPageNumber - 1);
  const Z = zona.getBoundingClientRect(), C = cont.getBoundingClientRect(), R = vista?.div?.getBoundingClientRect();
  if (!R || !R.width) return null;
  // el tros de full que es veu
  const esq = Math.max(R.left, C.left), dalt = Math.max(R.top, C.top), W = Math.min(R.right, C.left + cont.clientWidth) - esq, H = Math.min(R.bottom, C.bottom) - dalt;
  if (W < 60 || H < 60) return null;

  const capa = nou('gir'), marc = nou('gir-marc'), tall = nou('gir-tall'), full = nou('gir-full'), dors = nou('gir-dors'), brill = nou('gir-brill'), ombra = nou('gir-ombra');
  capa.setAttribute('aria-hidden', 'true'); capa.inert = true;
  const cau = H * TAN, nx = d / N, ny = TAN / N, U = W + cau + 40, V = 2.4 * (W + H), r = 0.42 * W, x0 = esq - Z.left, y0 = dalt - Z.top;
  const mida = `width:${W}px;height:${H}px`;
  full.style.cssText = dors.style.cssText = mida;
  marc.style.cssText = `left:${x0}px;top:${y0}px;${mida}`;
  tall.style.cssText = `width:${U}px;height:${V}px`;
  brill.style.cssText = `width:${U}px;background:linear-gradient(270deg,rgba(0,0,0,.5),rgba(0,0,0,.08) ${r * 0.1}px,rgba(255,255,255,.55) ${r * 0.24}px,rgba(255,255,255,.1) ${r * 0.5}px,rgba(0,0,0,.22) ${r}px)`;
  ombra.style.width = `${0.15 * W}px`;
  const c = copia(vista.div);
  c.style.position = 'absolute'; c.style.left = `${R.left - esq}px`; c.style.top = `${R.top - dalt}px`; c.style.width = `${R.width}px`;
  full.appendChild(c); dors.appendChild(brill); tall.append(full, dors); marc.appendChild(ombra); capa.append(marc, tall);

  const origen = M(1, 0, 0, 1, x0, y0);
  function pinta(t) {
    const x = d > 0 ? W - t * (W + cau) : t * (W + cau), P = x * nx + H * ny;
    const A = M(nx, ny, -ny, nx, x - U * nx + V / 2 * ny, H - U * ny - V / 2 * nx), I = A.inverse();   // (u, v) de la finestra girada -> full; u = U és el plec
    const Q = M(1 - 2 * nx * nx, -2 * nx * ny, -2 * nx * ny, 1 - 2 * ny * ny, 2 * nx * P, 2 * ny * P);   // reflexió pel plec
    posaM(tall, origen.multiply(A)); posaM(full, I); posaM(dors, I.multiply(Q));
    posaM(brill, Q.inverse().multiply(A).scale(1, V / 10));
    posaM(ombra, A.translate(U, 0).scale(1, V / 10));
  }
  pinta(0);
  zona.appendChild(capa);
  return { pinta, treu: () => capa.remove(), W };
}

/** Mou el plec de t0 a t1 i després crida fi(). */
function anima(g, t0, t1, ms, corba, fi) {
  let viu = true, abans = 0, k = 0, n = 0;
  const jo = { acaba() { if (!viu) return; viu = false; if (ara === jo) ara = null; fi(); g.treu(); } };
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

/** Passa pàgina: d = 1 endavant, -1 enrere. */
export function passa(d) {
  ara?.acaba();
  if (!enPagina() || quiet() || !potAnar(d)) { canvia(d); return; }
  let g = null;
  try { g = munta(d); } catch (e) { console.warn('gir', e); }
  canvia(d);
  if (g) anima(g, 0, 1, DURADA, suau, () => {});
}

/** El dit: lliscar de costat gira el full. Amb la pàgina ampliada, el dit la mou (no gira). */
export function iniciaGir() {
  const c = $('contenidor');
  let p = null;
  const solta = (torna) => {
    if (!p) return;
    const q = p; p = null;
    if (!q.d) return;
    if (!q.g) { if (!torna && Math.abs(q.dx) > 44) canvia(q.d); return; }
    const va = !torna && (q.t > 0.3 || q.v > 0.35);
    anima(q.g, q.t, va ? 1 : 0, Math.max(140, DURADA * (va ? 1 - q.t : q.t)), frena, () => { if (!va) E.viewer.currentPageNumber = q.pag; });
  };
  c.addEventListener('touchstart', (e) => {
    if (e.touches.length > 1) { solta(true); return; }
    p = null;
    if (!enPagina() || !['selecciona-text', 'ma'].includes(E.eina) || c.scrollWidth > c.clientWidth + 2) return;
    if (e.target.closest?.('input, textarea, select, .text-editor') || !(getSelection()?.isCollapsed ?? true)) return;
    const t = e.touches[0];
    p = { x: t.clientX, y: t.clientY, d: 0, dx: 0, t: 0, v: 0, ux: t.clientX, ut: e.timeStamp };
  }, { passive: true });
  const mou = (e) => {
    if (!p || e.touches.length !== 1) return;
    const t = e.touches[0]; p.dx = t.clientX - p.x;
    if (!p.d) {
      const dy = t.clientY - p.y;
      if (Math.hypot(p.dx, dy) < LLINDAR) return;      // es decideix al primer moviment: si no s'atura, Android se'l queda com a desplaçament
      const d = p.dx < 0 ? 1 : -1;
      if (Math.abs(p.dx) < Math.abs(dy) * 1.3 || !e.cancelable || !potAnar(d) || !getSelection()?.isCollapsed) { p = null; return; }
      ara?.acaba();
      if (!potAnar(d)) { p = null; return; }
      p.d = d; p.pag = E.viewer.currentPageNumber; p.x = t.clientX; p.dx = 0;
      if (!quiet()) { try { p.g = munta(d); } catch (x) { console.warn('gir', x); } if (p.g) canvia(d); }
    }
    e.preventDefault();
    const dt = e.timeStamp - p.ut;
    if (dt > 0) { p.v = 0.6 * (-p.d * (t.clientX - p.ux) / dt) + 0.4 * p.v; p.ux = t.clientX; p.ut = e.timeStamp; }
    if (!p.g) return;
    p.t = Math.max(0, Math.min(1, -p.d * p.dx / (p.g.W * 0.9)));
    if (!p.pinta) p.pinta = requestAnimationFrame(() => { if (p?.g) { p.pinta = 0; p.g.pinta(p.t); } });
  };
  const fi = (e) => { if (!e.touches.length) solta(false); }, cancela = () => solta(true);
  const escolta = (el) => { el.addEventListener('touchmove', mou, { passive: false }); el.addEventListener('touchend', fi); el.addEventListener('touchcancel', cancela); };
  const deixa = (el) => { el.removeEventListener('touchmove', mou); el.removeEventListener('touchend', fi); el.removeEventListener('touchcancel', cancela); };
  // En canviar la pàgina, l'element que toca el dit surt del document i els seus avisos ja no arriben al contenidor: s'escolten a l'element mateix.
  let tocat = null;
  c.addEventListener('touchstart', (e) => { if (e.touches.length > 1) return; if (tocat) deixa(tocat); tocat = e.target; escolta(tocat); }, { passive: true });
  // un oient fix al contenidor: sense ell, Android pot començar a desplaçar abans d'avisar
  c.addEventListener('touchmove', () => {}, { passive: false });
}
