// Anotacions pròpies: es dibuixen en un SVG damunt de cada pàgina i es desen al PDF com a anotacions estàndard (escriptura.js).
// Coordenades sempre en l'espai del PDF (punts, origen a baix a l'esquerra), així no depenen del zoom ni de la rotació.
import { E, on, emet } from './estat.js';
import { $, T_, uid, llegeix, desa, dialeg, esc, avis } from './util.js';
import { guarda } from './historial.js';

const NS = 'http://www.w3.org/2000/svg';
export const COLORS = ['#FFE14D', '#7CE38B', '#5CC8FF', '#FF8AD8', '#FF5A4F', '#FFA82E', '#1F3BB3', '#000000'];
const INTERLINIA = 1.18;

// estil per defecte de cada eina
const PER_DEFECTE = {
  ressalta: { color: '#FFE14D', opac: 1 },
  subratlla: { color: '#1F8F4E', opac: 1 },
  ratlla: { color: '#E5484D', opac: 1 },
  llapis: { color: '#E5484D', gruix: 2, opac: 1 },
  text: { color: '#1F3BB3', mida: 12 },
  data: { color: '#1F3BB3', mida: 11 },
  nota: { color: '#FFE14D' },
  rect: { color: '#E5484D', gruix: 2, opac: 1, farcit: false },
  cercle: { color: '#E5484D', gruix: 2, opac: 1, farcit: false },
  linia: { color: '#E5484D', gruix: 2, opac: 1 },
  fletxa: { color: '#E5484D', gruix: 2, opac: 1 },
  'marca-check': { color: '#1F3BB3', mida: 14, gruix: 2 },
  'marca-creu': { color: '#1F3BB3', mida: 14, gruix: 2 },
  'marca-punt': { color: '#1F3BB3', mida: 8 },
  imatge: { opac: 1 },
};
// quines propietats mostra cada eina / tipus
const PROPS = {
  ressalta: ['color', 'opac'], subratlla: ['color', 'opac'], ratlla: ['color', 'opac'],
  llapis: ['color', 'gruix', 'opac'], text: ['color', 'mida'], data: ['color', 'mida'], nota: ['color'],
  rect: ['color', 'gruix', 'opac', 'farcit'], cercle: ['color', 'gruix', 'opac', 'farcit'],
  linia: ['color', 'gruix', 'opac'], fletxa: ['color', 'gruix', 'opac'],
  'marca-check': ['color', 'mida'], 'marca-creu': ['color', 'mida'], 'marca-punt': ['color', 'mida'],
  imatge: ['opac'], tapa: [],
};
const DIBUIX = new Set(['llapis', 'rect', 'cercle', 'linia', 'fletxa', 'tapa', 'text', 'nota', 'marca-check', 'marca-creu', 'marca-punt', 'data', 'col·loca']);
const MARCATGE = new Set(['ressalta', 'subratlla', 'ratlla']);

let estils = { ...PER_DEFECTE, ...llegeix('estils', {}) };
const estil = (e) => ({ ...(PER_DEFECTE[e] || {}), ...(estils[e] || {}) });
export let pendent = null; // imatge per col·locar {src, ratio, ample, nom}

// ---------- geometria ----------
function vpDe(i) {
  const pv = E.viewer?.getPageView(i);
  return pv?.viewport ? pv.viewport.clone({ scale: 1 }) : null;
}
const v2 = (vp, x, y) => vp.convertToViewportPoint(x, y);
const p2 = (vp, x, y) => vp.convertToPdfPoint(x, y);
function rectVista(vp, r) {
  const [ax, ay] = v2(vp, r[0], r[1]); const [bx, by] = v2(vp, r[2], r[3]);
  return [Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by)];
}
function rectPdf(vp, vx1, vy1, vx2, vy2) {
  const [ax, ay] = p2(vp, vx1, vy1); const [bx, by] = p2(vp, vx2, vy2);
  return [Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by)];
}
function puntsDe(a) {
  if (a.quads) return a.quads.flatMap((q) => [[q[0], q[1]], [q[2], q[3]]]);
  if (a.traços) return a.traços.flat();
  if (a.p) return [[a.p[0], a.p[1]], [a.p[2], a.p[3]]];
  if (a.rect) return [[a.rect[0], a.rect[1]], [a.rect[2], a.rect[3]]];
  return [];
}
export function bboxPdf(a) {
  const pts = puntsDe(a);
  const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]);
  const m = a.gruix ? a.gruix / 2 : 0;
  return [Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m];
}
function mou(a, dx, dy) {
  if (a.quads) a.quads = a.quads.map((q) => [q[0] + dx, q[1] + dy, q[2] + dx, q[3] + dy]);
  if (a.traços) a.traços = a.traços.map((t) => t.map((p) => [p[0] + dx, p[1] + dy]));
  if (a.p) a.p = [a.p[0] + dx, a.p[1] + dy, a.p[2] + dx, a.p[3] + dy];
  if (a.rect) a.rect = [a.rect[0] + dx, a.rect[1] + dy, a.rect[2] + dx, a.rect[3] + dy];
}

// ---------- text: mesura i salts de línia ----------
const mesurador = document.createElement('canvas').getContext('2d');
export function liniesText(text, mida, ample) {
  mesurador.font = `${mida}px Helvetica, Arial, sans-serif`;
  const out = [];
  for (const par of String(text).split('\n')) {
    if (!ample) { out.push(par); continue; }
    let lin = '';
    for (const mot of par.split(/(\s+)/)) {
      const prova = lin + mot;
      if (lin && mesurador.measureText(prova.trimEnd()).width > ample) { out.push(lin.trimEnd()); lin = mot.trimStart(); } else lin = prova;
    }
    out.push(lin);
  }
  return out;
}
const amplada = (l, mida) => { mesurador.font = `${mida}px Helvetica, Arial, sans-serif`; return Math.max(...l.map((x) => mesurador.measureText(x).width), mida * 0.6); };
/** Recalcula línies i rectangle d'un text (ancorat a dalt a l'esquerra). */
export function maquetaText(a) {
  const pad = a.mida * 0.25;
  a.linies = liniesText(a.text, a.mida, a.ample || 0);
  const w = (a.ample || amplada(a.linies, a.mida)) + pad * 2;
  const h = a.linies.length * a.mida * INTERLINIA + pad * 2;
  const x1 = a.rect[0]; const y2 = a.rect[3];
  a.rect = [x1, y2 - h, x1 + w, y2];
}

// ---------- dibuix SVG ----------
function el(nom, attrs, pare) {
  const e = document.createElementNS(NS, nom);
  for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
  if (pare) pare.appendChild(e);
  return e;
}
function camiSuau(pts) {
  if (!pts.length) return '';
  if (pts.length < 3) return 'M' + pts.map((p) => p.join(' ')).join(' L');
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2; const my = (pts[i][1] + pts[i + 1][1]) / 2;
    d += ` Q${pts[i][0]} ${pts[i][1]} ${mx} ${my}`;
  }
  const u = pts[pts.length - 1]; d += ` L${u[0]} ${u[1]}`;
  return d;
}
export function capDeFletxa(x1, y1, x2, y2, g) {
  const ang = Math.atan2(y2 - y1, x2 - x1); const L = Math.max(8, g * 4.5); const ob = Math.PI / 7;
  return [[x2, y2], [x2 - L * Math.cos(ang - ob), y2 - L * Math.sin(ang - ob)], [x2 - L * Math.cos(ang + ob), y2 - L * Math.sin(ang + ob)]];
}
const ICONA_NOTA = 'M2 2h16v12H8l-4 4v-4H2z';

function dibuixaAnot(svg, vp, a) {
  const g = el('g', { class: 'an', 'data-id': a.id, opacity: a.opac ?? 1 }, svg);
  const rot = vp.rotation;
  const traç = { stroke: a.color, 'stroke-width': a.gruix || 1, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  const toca = (d) => el('path', { d, stroke: 'transparent', 'stroke-width': Math.max(10, (a.gruix || 1) + 8), fill: 'none', 'pointer-events': 'stroke' }, g);
  switch (a.tipus) {
    case 'ressalta': case 'subratlla': case 'ratlla': {
      for (const q of a.quads) {
        const pol = [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]].map(([x, y]) => v2(vp, x, y));
        if (a.tipus === 'ressalta') el('polygon', { points: pol.map((p) => p.join(',')).join(' '), fill: a.color }, g);
        else {
          const h = q[3] - q[1]; const y = a.tipus === 'ratlla' ? q[1] + h * 0.45 : q[1] + h * 0.06;
          const [ax, ay] = v2(vp, q[0], y); const [bx, by] = v2(vp, q[2], y);
          el('line', { x1: ax, y1: ay, x2: bx, y2: by, stroke: a.color, 'stroke-width': Math.max(0.8, h * 0.07) }, g);
          el('polygon', { points: pol.map((p) => p.join(',')).join(' '), fill: 'transparent' }, g);
        }
      }
      g.classList.add('ple');
      break;
    }
    case 'llapis': {
      for (const t of a.traços) {
        const d = camiSuau(t.map(([x, y]) => v2(vp, x, y)));
        el('path', { d, ...traç }, g); toca(d);
      }
      break;
    }
    case 'rect': case 'cercle': case 'tapa': {
      const [x1, y1, x2, y2] = rectVista(vp, a.rect);
      const omple = a.tipus === 'tapa' ? '#000' : a.farcit ? a.color : 'none';
      const attrs = a.tipus === 'tapa' ? { fill: '#000', stroke: '#E5484D', 'stroke-width': 1, 'stroke-dasharray': '4 3' } : { ...traç, fill: omple };
      if (a.tipus === 'cercle') el('ellipse', { cx: (x1 + x2) / 2, cy: (y1 + y2) / 2, rx: Math.max(0.5, (x2 - x1) / 2), ry: Math.max(0.5, (y2 - y1) / 2), ...attrs }, g);
      else el('rect', { x: x1, y: y1, width: x2 - x1, height: y2 - y1, ...attrs }, g);
      if (omple === 'none') toca(a.tipus === 'cercle'
        ? `M${x1} ${(y1 + y2) / 2}a${(x2 - x1) / 2} ${(y2 - y1) / 2} 0 1 0 ${x2 - x1} 0a${(x2 - x1) / 2} ${(y2 - y1) / 2} 0 1 0 ${x1 - x2} 0`
        : `M${x1} ${y1}H${x2}V${y2}H${x1}Z`);
      else g.classList.add('ple');
      break;
    }
    case 'linia': case 'fletxa': {
      const [ax, ay] = v2(vp, a.p[0], a.p[1]); const [bx, by] = v2(vp, a.p[2], a.p[3]);
      el('line', { x1: ax, y1: ay, x2: bx, y2: by, ...traç }, g);
      if (a.tipus === 'fletxa') el('polygon', { points: capDeFletxa(ax, ay, bx, by, a.gruix).map((p) => p.join(',')).join(' '), fill: a.color, stroke: a.color, 'stroke-width': a.gruix * 0.5, 'stroke-linejoin': 'round' }, g);
      toca(`M${ax} ${ay}L${bx} ${by}`);
      break;
    }
    case 'text': {
      const [ax, ay] = v2(vp, a.rect[0], a.rect[3]);
      const pad = a.mida * 0.25;
      const w = a.rect[2] - a.rect[0]; const h = a.rect[3] - a.rect[1];
      const gr = el('g', { transform: `translate(${ax} ${ay}) rotate(${rot})` }, g);
      el('rect', { x: 0, y: 0, width: w, height: h, fill: 'transparent' }, gr);
      const t = el('text', { x: pad, y: pad, fill: a.color, 'font-size': a.mida, 'font-family': 'Helvetica, Arial, sans-serif', 'xml:space': 'preserve' }, gr);
      a.linies.forEach((l, i) => { const ts = el('tspan', { x: pad, y: pad + i * a.mida * INTERLINIA + a.mida * 0.82 }, t); ts.textContent = l || ' '; });
      g.classList.add('ple');
      break;
    }
    case 'nota': {
      const [x1, y1, x2] = rectVista(vp, a.rect);
      const s = (x2 - x1) / 20;
      el('path', { d: ICONA_NOTA, transform: `translate(${x1} ${y1}) scale(${s})`, fill: a.color, stroke: '#5a4a00', 'stroke-width': 1.2, 'stroke-linejoin': 'round' }, g);
      g.classList.add('ple', 'nota');
      break;
    }
    case 'imatge': {
      const [x1, y1, x2, y2] = rectVista(vp, a.rect);
      const cx = (x1 + x2) / 2; const cy = (y1 + y2) / 2;
      const w = a.rect[2] - a.rect[0]; const h = a.rect[3] - a.rect[1];
      el('image', { href: a.src, x: cx - w / 2, y: cy - h / 2, width: w, height: h, preserveAspectRatio: 'none', transform: rot ? `rotate(${rot} ${cx} ${cy})` : null }, g);
      el('rect', { x: x1, y: y1, width: x2 - x1, height: y2 - y1, fill: 'transparent' }, g);
      g.classList.add('ple');
      break;
    }
    default: break;
  }
  return g;
}

function capaDe(pv, mult = false) {
  const cls = mult ? 'capa-mult' : 'capa-dalt';
  let svg = pv.div.querySelector(`:scope > svg.${cls}`);
  if (!svg) {
    svg = el('svg', { class: `capa-anot ${cls}` });
    svg.dataset.pag = pv.id - 1;
    if (mult) pv.div.insertBefore(svg, pv.div.querySelector(':scope > svg.capa-dalt')); else pv.div.appendChild(svg);
    lligaCapa(svg);
  }
  if (!mult) { svg.classList.toggle('dibuixa', DIBUIX.has(E.eina)); svg.classList.toggle('goma', E.eina === 'goma'); }
  return svg;
}

export function dibuixaPagina(i) {
  const pv = E.viewer?.getPageView(i);
  if (!pv?.div || !pv.viewport) return;
  const vp = vpDe(i);
  const svg = capaDe(pv); const mult = capaDe(pv, true);
  for (const s of [svg, mult]) { s.setAttribute('viewBox', `0 0 ${vp.width} ${vp.height}`); s.replaceChildren(); }
  for (const a of E.anots) {
    if (a.pag !== i || a._amagat) continue;
    try { dibuixaAnot(a.tipus === 'ressalta' ? mult : svg, vp, a); } catch (e) { console.warn('anotació', a, e); }
  }
  const sel = E.anots.find((a) => a.id === E.seleccio && a.pag === i);
  if (sel) dibuixaSeleccio(svg, vp, sel);
}
export function redibuixa() {
  if (!E.viewer?.pagesCount) return;
  document.querySelectorAll('#visor-pdf .page').forEach((d) => {
    const i = +d.dataset.pageNumber - 1;
    if (d.querySelector('.canvasWrapper') || d.querySelector('svg.capa-anot')) dibuixaPagina(i);
  });
}

function teAnses(a) { return ['rect', 'cercle', 'text', 'imatge', 'tapa'].includes(a.tipus); }
function dibuixaSeleccio(svg, vp, a) {
  if (a.tipus === 'linia' || a.tipus === 'fletxa') {
    const pts = [v2(vp, a.p[0], a.p[1]), v2(vp, a.p[2], a.p[3])];
    pts.forEach(([x, y], k) => el('circle', { class: 'ansa', cx: x, cy: y, r: 4.5, 'data-ansa': 'p' + k }, svg));
    return;
  }
  const [x1, y1, x2, y2] = rectVista(vp, bboxPdf(a));
  const m = 3;
  el('rect', { class: 'sel-caixa', x: x1 - m, y: y1 - m, width: x2 - x1 + 2 * m, height: y2 - y1 + 2 * m }, svg);
  if (teAnses(a)) {
    [[x1, y1, 'nw'], [x2, y1, 'ne'], [x2, y2, 'se'], [x1, y2, 'sw']].forEach(([x, y, k]) =>
      el('rect', { class: 'ansa', x: x - 4.5, y: y - 4.5, width: 9, height: 9, 'data-ansa': k, style: `cursor:${k === 'nw' || k === 'se' ? 'nwse' : 'nesw'}-resize` }, svg));
  }
}

// ---------- eines i interacció ----------
export function posaEina(e) {
  E.eina = e;
  if (e !== 'col·loca') pendent = null;
  document.querySelectorAll('.tira [data-eina]').forEach((b) => b.classList.toggle('activa', b.dataset.eina === e));
  $('contenidor').classList.toggle('ma-activa', e === 'ma');
  document.querySelectorAll('svg.capa-dalt').forEach((s) => { s.classList.toggle('dibuixa', DIBUIX.has(e)); s.classList.toggle('goma', e === 'goma'); });
  if (!['selecciona', 'goma'].includes(e)) treuSeleccio(false);
  props();
}
export function treuSeleccio(redib = true) {
  const ant = E.anots.find((a) => a.id === E.seleccio);
  E.seleccio = null;
  if (redib && ant) dibuixaPagina(ant.pag);
  props();
}
export function selecciona(id) {
  const ant = E.anots.find((a) => a.id === E.seleccio);
  E.seleccio = id;
  if (ant) dibuixaPagina(ant.pag);
  const a = E.anots.find((x) => x.id === id);
  if (a) dibuixaPagina(a.pag);
  props();
}
export const anotacio = (id) => E.anots.find((a) => a.id === id);

function nova(tipus, pag, camps) {
  const s = estil(tipus);
  return { id: uid(), tipus, pag, color: s.color || '#000000', opac: s.opac ?? 1, gruix: s.gruix, farcit: s.farcit,
    autor: llegeix('autor', ''), t: Date.now(), comentari: '', ...camps };
}
export function afegeix(a, { sel = false } = {}) {
  guarda();
  E.anots.push(a);
  if (sel) E.seleccio = a.id;
  dibuixaPagina(a.pag);
  emet('anots');
  return a;
}
export function esborra(id) {
  const a = anotacio(id); if (!a) return;
  guarda();
  E.anots = E.anots.filter((x) => x.id !== id);
  if (E.seleccio === id) E.seleccio = null;
  dibuixaPagina(a.pag);
  props(); emet('anots');
}

/** Punt del ratolí → coordenades de vista (escala 1) i del PDF */
function punt(svg, e, vp) {
  const r = svg.getBoundingClientRect();
  const vx = (e.clientX - r.left) * vp.width / r.width; const vy = (e.clientY - r.top) * vp.height / r.height;
  const [px, py] = p2(vp, vx, vy);
  return { vx, vy, px, py };
}

function lligaCapa(svg) {
  svg.addEventListener('pointerdown', (e) => enPrem(svg, e));
  svg.addEventListener('dblclick', (e) => {
    const g = e.target.closest('.an'); if (!g) return;
    const a = anotacio(g.dataset.id);
    if (a?.tipus === 'text') editaText(a);
    else if (a) editaComentari(a);
  });
  svg.addEventListener('click', (e) => {
    const g = e.target.closest('.an.nota');
    if (g && !['selecciona', 'goma'].includes(E.eina) && !DIBUIX.has(E.eina)) editaComentari(anotacio(g.dataset.id));
  });
}

let gest = null; // gest en curs
function enPrem(svg, e) {
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  const pag = +svg.dataset.pag;
  const vp = vpDe(pag); if (!vp) return;
  const pt = punt(svg, e, vp);
  const ansa = e.target.closest('.ansa');
  const g = e.target.closest('.an');

  if (E.eina === 'goma' && g) { e.preventDefault(); esborra(g.dataset.id); return; }

  if (ansa && E.seleccio) {
    e.preventDefault(); e.stopPropagation();
    const a = anotacio(E.seleccio);
    gest = { tipus: 'ansa', svg, vp, a, ansa: ansa.dataset.ansa, orig: JSON.stringify(a), r0: rectVista(vp, a.rect || bboxPdf(a)), guardat: false };
    svg.setPointerCapture(e.pointerId);
    return;
  }
  if (g && !DIBUIX.has(E.eina) && E.mode !== 'llegeix') {
    const a = anotacio(g.dataset.id);
    if (!a) return;
    e.preventDefault();
    if (a.tipus === 'nota' && E.eina !== 'selecciona') { editaComentari(a); return; }
    selecciona(a.id);
    gest = { tipus: 'mou', svg, vp, a, ini: pt, ultim: pt, guardat: false };
    svg.setPointerCapture(e.pointerId);
    return;
  }
  if (!DIBUIX.has(E.eina)) {
    if (E.seleccio) treuSeleccio();
    return;
  }
  e.preventDefault();
  svg.setPointerCapture(e.pointerId);
  const eina = E.eina;
  if (eina === 'text') { creaText(pag, pt); return; }
  if (eina === 'data') {
    const s = estil('data');
    const txt = new Date().toLocaleDateString(window.I18N?.llengua || 'ca', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const a = nova('text', pag, { text: txt, mida: s.mida, color: s.color, rect: [pt.px, pt.py, pt.px, pt.py + s.mida * 0.6], ample: 0 });
    maquetaText(a); afegeix(a); return;
  }
  if (eina === 'nota') {
    const a = nova('nota', pag, { rect: [pt.px - 2, pt.py - 18, pt.px + 18, pt.py + 2] });
    afegeix(a); editaComentari(a, true); return;
  }
  if (eina.startsWith('marca-')) { creaMarca(eina, pag, pt); return; }
  if (eina === 'col·loca' && pendent) { colocaImatge(pag, pt, vp); return; }
  gest = { tipus: 'dibuixa', eina, svg, vp, pag, ini: pt, pts: [[pt.px, pt.py]], previa: null };
}

window.addEventListener('pointermove', (e) => {
  if (!gest) return;
  const { svg, vp } = gest;
  const pt = punt(svg, e, vp);
  if (gest.tipus === 'mou') {
    const dx = pt.px - gest.ultim.px; const dy = pt.py - gest.ultim.py;
    if (!gest.guardat && Math.hypot(pt.vx - gest.ini.vx, pt.vy - gest.ini.vy) < 2) return;
    if (!gest.guardat) { guarda(); gest.guardat = true; }
    mou(gest.a, dx, dy); gest.ultim = pt;
    dibuixaPagina(gest.a.pag);
    return;
  }
  if (gest.tipus === 'ansa') {
    if (!gest.guardat) { guarda(); gest.guardat = true; }
    redimensiona(gest, pt);
    dibuixaPagina(gest.a.pag);
    return;
  }
  if (gest.tipus === 'dibuixa') previaDibuix(gest, pt, e.shiftKey);
});
window.addEventListener('pointerup', (e) => { if (gest) acabaGest(e); });
window.addEventListener('pointercancel', () => { if (gest?.previa) gest.previa.remove(); gest = null; });

function redimensiona(g, pt) {
  const a = g.a;
  if (g.ansa === 'p0' || g.ansa === 'p1') {
    const k = g.ansa === 'p0' ? 0 : 2; a.p[k] = pt.px; a.p[k + 1] = pt.py; return;
  }
  let [x1, y1, x2, y2] = g.r0;
  if (g.ansa.includes('w')) x1 = pt.vx; if (g.ansa.includes('e')) x2 = pt.vx;
  if (g.ansa.includes('n')) y1 = pt.vy; if (g.ansa.includes('s')) y2 = pt.vy;
  if (a.tipus === 'imatge') { // conserva la proporció
    const ratio = (g.r0[2] - g.r0[0]) / (g.r0[3] - g.r0[1]);
    const w = Math.abs(x2 - x1); const h = w / ratio;
    if (g.ansa.includes('n')) y1 = y2 - h; else y2 = y1 + h;
  }
  if (Math.abs(x2 - x1) < 4 || Math.abs(y2 - y1) < 4) return;
  const r = rectPdf(g.vp, x1, y1, x2, y2);
  if (a.tipus === 'text') {
    const pad = a.mida * 0.25;
    a.ample = Math.max(a.mida, r[2] - r[0] - pad * 2);
    a.rect = [r[0], a.rect[1], r[2], r[3]];
    maquetaText(a);
  } else a.rect = r;
}

function previaDibuix(g, pt, shift) {
  const { svg, vp, eina } = g;
  if (eina === 'llapis') g.pts.push([pt.px, pt.py]);
  g.fi = pt;
  g.previa?.remove();
  const s = estil(eina);
  const a = { id: 'previa', tipus: eina === 'tapa' ? 'tapa' : eina, color: s.color, gruix: s.gruix, opac: s.opac, farcit: s.farcit };
  if (eina === 'llapis') a.traços = [g.pts];
  else if (eina === 'linia' || eina === 'fletxa') {
    let { px, py } = pt;
    if (shift) { // angles de 45°
      const dx = px - g.ini.px; const dy = py - g.ini.py; const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4); const L = Math.hypot(dx, dy);
      px = g.ini.px + L * Math.cos(ang); py = g.ini.py + L * Math.sin(ang);
    }
    a.p = [g.ini.px, g.ini.py, px, py];
  } else {
    let { vx, vy } = pt;
    if (shift) { const d = Math.max(Math.abs(vx - g.ini.vx), Math.abs(vy - g.ini.vy)); vx = g.ini.vx + Math.sign(vx - g.ini.vx) * d; vy = g.ini.vy + Math.sign(vy - g.ini.vy) * d; }
    a.rect = rectPdf(vp, g.ini.vx, g.ini.vy, vx, vy);
  }
  g.a = a;
  g.previa = dibuixaAnot(svg, vp, a);
  g.previa.classList.add('previa-traç');
}

function acabaGest() {
  const g = gest; gest = null;
  if (g.tipus === 'mou' || g.tipus === 'ansa') { if (g.guardat) { emet('anots'); } dibuixaPagina(g.a.pag); return; }
  g.previa?.remove();
  if (!g.a) return;
  const dist = g.fi ? Math.hypot(g.fi.vx - g.ini.vx, g.fi.vy - g.ini.vy) : 0;
  if (dist < 3) return;
  const { id, ...camps } = g.a;
  if (g.eina === 'llapis') camps.traços = [simplifica(g.pts, 0.35)];
  const a = nova(camps.tipus, g.pag, camps);
  afegeix(a);
}

/** Ramer–Douglas–Peucker */
function simplifica(pts, tol) {
  if (pts.length < 3) return pts;
  const d2 = (p, a, b) => {
    const dx = b[0] - a[0]; const dy = b[1] - a[1]; const L = dx * dx + dy * dy;
    if (!L) return Math.hypot(p[0] - a[0], p[1] - a[1]);
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L));
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  };
  let max = 0; let idx = 0;
  for (let i = 1; i < pts.length - 1; i++) { const d = d2(pts[i], pts[0], pts[pts.length - 1]); if (d > max) { max = d; idx = i; } }
  if (max <= tol) return [pts[0], pts[pts.length - 1]];
  return [...simplifica(pts.slice(0, idx + 1), tol).slice(0, -1), ...simplifica(pts.slice(idx), tol)];
}

function creaMarca(eina, pag, pt) {
  const s = estil(eina); const m = s.mida || 14; const k = m / 14; const { px: x, py: y } = pt;
  let a;
  if (eina === 'marca-punt') a = nova('cercle', pag, { rect: [x - m / 2, y - m / 2, x + m / 2, y + m / 2], farcit: true, gruix: 0.5, color: s.color });
  else if (eina === 'marca-check') a = nova('llapis', pag, { traços: [[[x - 6 * k, y + 0.5 * k], [x - 2 * k, y - 4.5 * k], [x + 7 * k, y + 6 * k]]], gruix: Math.max(1.5, 2.2 * k), color: s.color });
  else a = nova('llapis', pag, { traços: [[[x - 5 * k, y + 5 * k], [x + 5 * k, y - 5 * k]], [[x - 5 * k, y - 5 * k], [x + 5 * k, y + 5 * k]]], gruix: Math.max(1.5, 2.2 * k), color: s.color });
  a.mida = m;
  afegeix(a);
}

// ---------- imatges, signatures i segells ----------
export function preparaImatge(src, ratio, ample = 160) {
  pendent = { src, ratio, ample };
  posaEina('col·loca');
  avis(T_('Toca la pàgina on la vols posar'), 2600);
}
function colocaImatge(pag, pt, vp) {
  const { src, ratio, ample } = pendent;
  const w = Math.min(ample, vp.width * 0.9); const h = w / ratio;
  const a = nova('imatge', pag, { src, rect: [pt.px - w / 2, pt.py - h / 2, pt.px + w / 2, pt.py + h / 2], opac: 1 });
  pendent = null;
  afegeix(a, { sel: true });
  posaEina('selecciona');
  selecciona(a.id);
}

// ---------- text ----------
function creaText(pag, pt) {
  const s = estil('text');
  const a = nova('text', pag, { text: '', mida: s.mida, color: s.color, rect: [pt.px, pt.py - s.mida, pt.px + 10, pt.py], ample: 0 });
  editaText(a, true);
}
let editorObert = null;
export function editaText(a, nou = false) {
  tancaEditor();
  const pv = E.viewer.getPageView(a.pag); if (!pv?.div) return;
  const vp = vpDe(a.pag);
  const f = pv.div.getBoundingClientRect().width / vp.width;
  const [vx, vy] = v2(vp, a.rect[0], a.rect[3]);
  const ta = document.createElement('textarea');
  ta.className = 'text-editor';
  ta.value = a.text;
  Object.assign(ta.style, { left: vx * f + 'px', top: vy * f + 'px', fontSize: a.mida * f + 'px', color: a.color, padding: a.mida * 0.25 * f + 'px' });
  if (a.ample) ta.style.width = (a.ample + a.mida * 0.5) * f + 'px';
  const ajusta = () => {
    if (!a.ample) { ta.style.width = '0'; ta.style.width = Math.max(60, ta.scrollWidth + 4) + 'px'; }
    ta.style.height = '0'; ta.style.height = ta.scrollHeight + 2 + 'px';
  };
  ta.addEventListener('input', ajusta);
  ta.addEventListener('pointerdown', (e) => e.stopPropagation());
  ta.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); ta.blur(); }
  });
  ta.addEventListener('blur', () => desaEditor());
  pv.div.appendChild(ta);
  editorObert = { ta, a, nou };
  if (!nou) { a._amagat = true; dibuixaPagina(a.pag); }
  ajusta();
  setTimeout(() => { ta.focus(); if (!nou) ta.select(); }, 0);
}
function desaEditor() {
  const ed = editorObert; if (!ed) return;
  editorObert = null;
  const { ta, a, nou } = ed;
  const text = ta.value.replace(/\s+$/, '');
  ta.remove();
  delete a._amagat;
  if (nou) {
    if (text) { a.text = text; maquetaText(a); afegeix(a); posaEina('selecciona'); selecciona(a.id); }
  } else if (text !== a.text) {
    guarda();
    if (!text) { E.anots = E.anots.filter((x) => x.id !== a.id); E.seleccio = null; } else { a.text = text; maquetaText(a); }
    emet('anots');
  }
  dibuixaPagina(a.pag);
}
export function tancaEditor() { if (editorObert) editorObert.ta.blur(); }

// ---------- comentaris ----------
export async function editaComentari(a, nou = false) {
  if (!a) return;
  const v = await dialeg({
    titol: a.tipus === 'nota' ? T_('Nota') : T_('Comentari'),
    html: `${a.text && a.tipus !== 'text' ? `<p class="suau petit">«${esc(a.text.slice(0, 200))}»</p>` : ''}
      <label class="camp"><span>${T_('Text del comentari')}</span><textarea id="com-text" rows="5">${esc(a.comentari || '')}</textarea></label>
      <p class="suau petit">${esc(a.autor || '')}${a.autor ? ' · ' : ''}${new Date(a.t).toLocaleString()}</p>`,
    accions: [{ text: T_('Esborra'), valor: 'esborra', perill: true }, { text: T_('Cancel·la'), valor: null }, { text: T_('Desa'), valor: 'ok', primari: true }],
  });
  if (v === 'ok') {
    const t = document.getElementById('com-text').value.trim();
    if (t !== (a.comentari || '')) { if (!nou) guarda(); a.comentari = t; emet('anots'); }
  } else if (v === 'esborra') esborra(a.id);
}

// ---------- ressaltar / subratllar / ratllar text seleccionat ----------
let iniMarcatge = null;
document.addEventListener('pointerdown', (e) => {
  if (!MARCATGE.has(E.eina)) return;
  const pag = e.target.closest?.('#visor-pdf .page');
  iniMarcatge = pag ? { x: e.clientX, y: e.clientY, pag: +pag.dataset.pageNumber - 1 } : null;
}, true);
document.addEventListener('pointerup', (e) => {
  if (!MARCATGE.has(E.eina) || !iniMarcatge) return;
  const ini = iniMarcatge; iniMarcatge = null;
  const eina = E.eina; const fi = { clientX: e.clientX, clientY: e.clientY };
  setTimeout(() => {
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && sel.rangeCount) { marcaSeleccio(eina); return; }
    // sense text (document escanejat): rectangle
    if (Math.abs(fi.clientX - ini.x) > 8 && Math.abs(fi.clientY - ini.y) > 6) marcaArea(ini, fi, eina);
  }, 10);
}, true);

export function marcaSeleccio(tipus) {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed) return false;
  const text = sel.toString().trim();
  const rects = [];
  for (let i = 0; i < sel.rangeCount; i++) rects.push(...sel.getRangeAt(i).getClientRects());
  const pagines = [...document.querySelectorAll('#visor-pdf .page')].map((d) => ({ d, r: d.getBoundingClientRect(), i: +d.dataset.pageNumber - 1 }));
  const bons = [...rects].filter((r) => r.width > 0.5 && r.height > 0.5);
  if (!bons.length) return false;
  const alts = bons.map((r) => r.height).sort((a, b) => a - b); const med = alts[Math.floor(alts.length / 2)];
  const perPag = new Map();
  for (const r of bons) {
    if (r.height > med * 2.5) continue;
    const cx = r.left + r.width / 2; const cy = r.top + r.height / 2;
    const p = pagines.find((q) => cx >= q.r.left && cx <= q.r.right && cy >= q.r.top && cy <= q.r.bottom);
    if (!p) continue;
    if (!perPag.has(p.i)) perPag.set(p.i, []);
    perPag.get(p.i).push(r);
  }
  if (!perPag.size) return false;
  guarda();
  const s = estil(tipus);
  for (const [i, rs] of perPag) {
    const vp = vpDe(i); const pr = pagines.find((q) => q.i === i).r;
    const k = vp.width / pr.width;
    const linies = uneix(rs.map((r) => [r.left - pr.left, r.top - pr.top, r.right - pr.left, r.bottom - pr.top].map((v) => v * k)));
    const quads = linies.map(([x1, y1, x2, y2]) => rectPdf(vp, x1, y1, x2, y2));
    const a = nova(tipus, i, { quads, color: s.color, opac: s.opac, text });
    E.anots.push(a);
    dibuixaPagina(i);
  }
  sel.removeAllRanges();
  emet('anots');
  return true;
}
/** Uneix els rectangles d'una mateixa línia */
function uneix(rs) {
  rs.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const out = [];
  for (const r of rs) {
    const u = out.find((o) => {
      const sol = Math.min(o[3], r[3]) - Math.max(o[1], r[1]);
      return sol > 0.5 * Math.min(o[3] - o[1], r[3] - r[1]) && r[0] <= o[2] + (o[3] - o[1]) * 1.2 && r[2] >= o[0] - (o[3] - o[1]) * 1.2;
    });
    if (u) { u[0] = Math.min(u[0], r[0]); u[1] = Math.min(u[1], r[1]); u[2] = Math.max(u[2], r[2]); u[3] = Math.max(u[3], r[3]); } else out.push([...r]);
  }
  return out;
}
function marcaArea(ini, e, eina) {
  const pv = E.viewer.getPageView(ini.pag); if (!pv?.div) return;
  const vp = vpDe(ini.pag); const r = pv.div.getBoundingClientRect(); const k = vp.width / r.width;
  const x1 = (ini.x - r.left) * k; const y1 = (ini.y - r.top) * k; const x2 = (e.clientX - r.left) * k; const y2 = (e.clientY - r.top) * k;
  const s = estil(eina);
  const q = rectPdf(vp, Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2));
  afegeix(nova(eina, ini.pag, { quads: [q], color: s.color, opac: s.opac }));
}

// ---------- barra de propietats ----------
function propsActives() {
  const a = anotacio(E.seleccio);
  if (a) {
    const clau = a.tipus === 'llapis' && a.mida ? 'marca-check' : a.tipus;
    return { llista: PROPS[clau] || [], vals: a, a };
  }
  return { llista: PROPS[E.eina] || null, vals: estil(E.eina), a: null };
}
export function props() {
  const bar = $('props');
  const enEdicio = ['anota', 'signa', 'eines'].includes(E.mode);
  const { llista, vals, a } = propsActives();
  const tapa = E.eina === 'tapa' || a?.tipus === 'tapa' || E.anots.some((x) => x.tipus === 'tapa');
  bar.hidden = !enEdicio || (!llista && !a && !(tapa && E.mode === 'eines'));
  if (bar.hidden) return;
  const l = llista || [];
  $('props-colors').hidden = !l.includes('color');
  $('prop-gruix').hidden = !l.includes('gruix');
  $('prop-mida').hidden = !l.includes('mida');
  $('prop-opac').hidden = !l.includes('opac');
  $('prop-farcit').hidden = !l.includes('farcit');
  $('props-sel').hidden = !a;
  $('props-tapa').hidden = !(tapa && E.mode === 'eines');
  if (l.includes('color')) pintaColors(vals.color);
  const posa = (k, v, fmt) => { $('p-' + k).value = v; $('p-' + k + '-v').textContent = fmt(v); };
  if (vals.gruix != null) posa('gruix', vals.gruix, (v) => (+v).toFixed(1));
  if (vals.mida != null) posa('mida', vals.mida, (v) => Math.round(v));
  posa('opac', vals.opac ?? 1, (v) => Math.round(v * 100) + '%');
  $('p-farcit').checked = !!vals.farcit;
}
function pintaColors(actual) {
  const c = $('props-colors'); c.innerHTML = '';
  for (const col of COLORS) {
    const b = document.createElement('button');
    b.className = 'color' + (col.toLowerCase() === String(actual).toLowerCase() ? ' activa' : '');
    b.style.background = col; b.title = col; b.type = 'button';
    b.onclick = () => canviaProp('color', col);
    c.appendChild(b);
  }
  const p = document.createElement('label'); p.className = 'color color-personal'; p.title = T_('Un altre color');
  const inp = document.createElement('input'); inp.type = 'color'; inp.value = /^#[0-9a-f]{6}$/i.test(actual) ? actual : '#ff0000';
  inp.oninput = () => canviaProp('color', inp.value, true);
  inp.onchange = () => canviaProp('color', inp.value);
  p.appendChild(inp); c.appendChild(p);
}
let guardatProp = 0;
export function canviaProp(k, v, continu = false) {
  const a = anotacio(E.seleccio);
  if (a) {
    if (Date.now() - guardatProp > 800) guarda();
    guardatProp = continu ? Date.now() : 0;
    a[k] = v;
    if (a.tipus === 'text' && k === 'mida') maquetaText(a);
    if (k === 'mida' && a.tipus === 'llapis' && a.mida) { // marques: torna a fer la forma a la mida nova
      const [x1, y1, x2, y2] = bboxPdf({ ...a, gruix: 0 }); const c = [(x1 + x2) / 2, (y1 + y2) / 2]; const ant = a.mida; const f = v / ant;
      a.traços = a.traços.map((t) => t.map(([x, y]) => [c[0] + (x - c[0]) * f, c[1] + (y - c[1]) * f]));
    }
    if (k === 'mida' && a.tipus === 'cercle' && a.farcit && a.mida) { const c = [(a.rect[0] + a.rect[2]) / 2, (a.rect[1] + a.rect[3]) / 2]; a.rect = [c[0] - v / 2, c[1] - v / 2, c[0] + v / 2, c[1] + v / 2]; }
    dibuixaPagina(a.pag);
    if (!continu) emet('anots');
  } else if (E.eina in PER_DEFECTE) {
    estils[E.eina] = { ...estil(E.eina), [k]: v };
    desa('estils', estils);
  }
  props();
}

on('pagina-render', (pv) => { if (pv?.id) dibuixaPagina(pv.id - 1); });
on('escala', () => tancaEditor());
