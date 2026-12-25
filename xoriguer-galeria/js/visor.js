// Xoriguer Galeria — visor de fotos i vídeos: lliscar, zoom (dos dits, doble toc, roda), lliscar avall per tancar,
// presentació, informació (EXIF i mapa) i les accions de cada foto.
import * as PL from './plataforma.js';
import * as ED from './editor.js';
import { $, T_, esc, ic, textData, textHora, mida, durada, capa, dialeg, menu, avis, llegeix } from './util.js';

let V = null;   // estat del visor obert

/**
 * obre(items, i, o)  o: {nomAlbum(it), esFav(k), commutaFav(it), paperera(items) -> Promise<bool>, elimina(items), mou(items, copia),
 *                        reanomena(it), veuAlbum(it), onTanca(i), extern: bool}
 */
export function obre(items, i, o = {}) {
  if (V) tanca(true);
  const el = $('visor');
  V = { items, i, o, W: innerWidth, H: innerHeight, diapos: new Map(), net: false, pres: null };
  el.hidden = false;
  el.classList.remove('net', 'presentant');
  el.classList.toggle('extern', !!o.extern);
  $('visor-fons').style.opacity = 1;
  for (const id of ['v-cor', 'v-paperera', 'v-edita', 'v-comparteix']) $(id).hidden = !!o.extern && id !== 'v-edita';
  $('v-presentacio').hidden = !!o.extern || items.length < 2;
  V.treuCapa = capa(() => tanca());
  munta();
  el.animate([{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 160, easing: 'ease-out' });
}

export const obert = () => !!V;
export const llista = () => V?.items || null;

export function tanca(rapid) {
  if (!V) return;
  aturaPres();
  const v = V;
  V = null;
  v.treuCapa?.();
  for (const d of v.diapos.values()) { const vid = d.querySelector('video'); if (vid) { vid.pause(); vid.removeAttribute('src'); vid.load(); } }
  PL.pantallaCompleta(false);
  const el = $('visor');
  const fi = () => { el.hidden = true; $('visor-pista').innerHTML = ''; el.querySelector('.barra-pres')?.remove(); };
  if (rapid) fi();
  else el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140 }).onfinish = fi;
  v.o.onTanca?.(v.i);
}

/** La llista ha canviat (p. ex. una foto a la paperera): es manté a la mateixa posició. */
export function actualitzaLlista(items) {
  if (!V) return;
  const k = V.items[V.i]?.k;
  V.items = items;
  let i = items.findIndex((x) => x.k === k);
  if (i < 0) i = Math.min(V.i, items.length - 1);
  if (i < 0) { tanca(); return; }
  V.i = i;
  munta();
}

// ---------------- diapositives ----------------
function munta() {
  const pista = $('visor-pista');
  const vells = V.diapos;
  V.diapos = new Map();
  for (const off of [-1, 0, 1]) {
    const it = V.items[V.i + off];
    if (!it) continue;
    let d = null;
    for (const [k, e] of vells) if (k === it.k) { d = e; vells.delete(k); break; }
    if (!d) { d = creaDiapo(it); pista.appendChild(d); }
    d.dataset.off = off;
    V.diapos.set(it.k, d);
  }
  for (const e of vells.values()) { const vid = e.querySelector('video'); if (vid) { vid.pause(); vid.removeAttribute('src'); vid.load(); } e.remove(); }
  posiciona(0, false);
  actualitzaUI();
  for (const d of V.diapos.values()) {
    const vid = d.querySelector('video');
    if (!vid) continue;
    if (+d.dataset.off === 0) { if (!V.pres) vid.play().catch(() => {}); } else vid.pause();
  }
}

function creaDiapo(it) {
  const d = document.createElement('div');
  d.className = 'diapo';
  d.dataset.k = it.k;
  if (it.t === 'v') {
    const src = it.uri ? PL.uriExtern(it.uri, false) : PL.orig(it);
    if (src) {
      d.innerHTML = `<video playsinline controls preload="metadata" ${it.uri ? '' : `poster="${esc(PL.mini(it, 512))}"`} src="${esc(src)}"></video>`;
      d.querySelector('video').onerror = () => { d.innerHTML = `<div class="err">${ic('video')}${esc(T_('No es pot reproduir aquest vídeo.'))}</div>`; };
    } else {
      d.innerHTML = `<img class="zoom" alt="" draggable="false" src="${esc(PL.mini(it, 512))}"><button class="boto-play" title="${esc(T_('Reprodueix'))}">${ic('play')}</button>`;
      d.querySelector('.boto-play').onclick = () => avis(T_('A la demostració els vídeos no es reprodueixen.'));
      preparaImg(d, it, true);
    }
    return d;
  }
  d.innerHTML = '<img class="zoom" alt="" draggable="false">';
  preparaImg(d, it);
  return d;
}

function preparaImg(d, it, nomesMini) {
  const img = d.querySelector('img');
  const z = { s: 1, x: 0, y: 0, fw: 0, fh: 0, nw: it.w || 4, nh: it.h || 3, r: 0 };
  d._z = z;
  const encaixa = () => {
    const W = V?.W || innerWidth, H = V?.H || innerHeight;
    const k = Math.min(W / z.nw, H / z.nh);
    z.fw = z.nw * k; z.fh = z.nh * k;
    img.style.width = z.fw + 'px';
    img.style.height = z.fh + 'px';
    z.s = sMinDe(z, W, H); z.x = (W - z.fw * z.s) / 2; z.y = (H - z.fh * z.s) / 2;
    aplica(d);
  };
  d._encaixa = encaixa;
  img.onerror = () => { if (!img.dataset.prova) { img.dataset.prova = 1; return; } d.innerHTML = `<div class="err">${ic('fotos')}${esc(T_('No es pot mostrar aquesta foto.'))}</div>`; };
  const mostraGran = () => {
    if (nomesMini) return;
    const g = new Image();
    g.decoding = 'async';
    g.src = it.uri ? PL.uriExtern(it.uri, true) : PL.gran(it);
    const fet = () => {
      if (!d.isConnected && !V) return;
      const r = g.naturalWidth && g.naturalHeight ? g.naturalWidth / g.naturalHeight : 0;
      img.src = g.src;
      if (r && Math.abs(r - z.nw / z.nh) > 0.02 && !ampliada(z)) { z.nw = g.naturalWidth; z.nh = g.naturalHeight; encaixa(); }
      z.nat = g.naturalWidth;
    };
    (g.decode ? g.decode() : new Promise((ok, ko) => { g.onload = ok; g.onerror = ko; })).then(fet).catch(() => {
      if (it.uri) return;
      // l'original no es pot mostrar (format estrany): la versió descodificada
      const u = `/_xgaleria_/gran/${it.id}?m=3072`;
      if (g.src.includes('/gran/') || !PL.NATIU) return;
      g.src = u;
      g.decode().then(fet).catch(() => {});
    });
  };
  if (it.uri) { encaixa(); mostraGran(); return; }
  img.src = PL.mini(it, 256);
  const ini = new Image();
  ini.src = img.src;
  if (ini.complete && ini.naturalWidth) { z.nw = ini.naturalWidth; z.nh = ini.naturalHeight; }
  else img.addEventListener('load', function una() {
    img.removeEventListener('load', una);
    if (img.naturalWidth && !ampliada(z) && !z.nat) {
      const r = img.naturalWidth / img.naturalHeight;
      if (Math.abs(r - z.nw / z.nh) > 0.05) { z.nw = img.naturalWidth; z.nh = img.naturalHeight; encaixa(); }
    }
  });
  encaixa();
  mostraGran();
}

function aplica(d) {
  const z = d._z, img = d.querySelector('img');
  if (!z || !img) return;
  // el gir es fa al voltant del centre de la foto
  img.style.transform = `translate(${z.x}px, ${z.y}px) scale(${z.s})` +
    (z.r ? ` translate(${z.fw / 2}px, ${z.fh / 2}px) rotate(${z.r}deg) translate(${-z.fw / 2}px, ${-z.fh / 2}px)` : '');
}

/** Mida que ocupa la foto girada (sense ampliar). */
function caixaGir(z) {
  const a = (z.r * Math.PI) / 180, c = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a));
  return [z.fw * c + z.fh * sn, z.fw * sn + z.fh * c];
}
/** Escala perquè la foto girada hi càpiga sencera. */
function sMinDe(z, W = V?.W || innerWidth, H = V?.H || innerHeight) {
  if (!z.r) return 1;
  const [vw, vh] = caixaGir(z);
  return Math.min(W / vw, H / vh);
}
const ampliada = (z) => z.s > sMinDe(z) * 1.01;

function limita(z) {
  const W = V.W, H = V.H;
  const [bw, bh] = caixaGir(z);
  const vw = bw * z.s, vh = bh * z.s;
  let cx = z.x + (z.s * z.fw) / 2, cy = z.y + (z.s * z.fh) / 2;
  cx = vw <= W ? W / 2 : Math.min(vw / 2, Math.max(W - vw / 2, cx));
  cy = vh <= H ? H / 2 : Math.min(vh / 2, Math.max(H - vh / 2, cy));
  z.x = cx - (z.s * z.fw) / 2;
  z.y = cy - (z.s * z.fh) / 2;
}

function zoomA(d, k, px, py, anima) {
  const z = d._z;
  if (!z) return;
  const maxS = Math.max(4, z.nat ? (z.nat / z.fw) * 2 : 4);
  const s = Math.max(z.girant ? 0.25 : sMinDe(z), Math.min(maxS, z.s * k));
  const kk = s / z.s;
  z.x = px - (px - z.x) * kk;
  z.y = py - (py - z.y) * kk;
  z.s = s;
  limita(z);
  const img = d.querySelector('img');
  if (anima) { img.style.transition = 'transform .22s ease-out'; setTimeout(() => { img.style.transition = ''; }, 240); }
  aplica(d);
}

function posiciona(dx, anima) {
  for (const d of V.diapos.values()) {
    d.style.transition = anima ? 'transform .26s cubic-bezier(.2,.8,.3,1)' : '';
    d.style.transform = `translateX(${+d.dataset.off * (V.W + 24) + dx}px)`;
  }
}

function actual() { return V && V.diapos.get(V.items[V.i]?.k); }

function ves(dir) {
  const j = V.i + dir;
  if (j < 0 || j >= V.items.length) { posiciona(0, true); return false; }
  const cur = actual();
  cur?.querySelector('video')?.pause();
  posiciona(-dir * (V.W + 24), true);
  V.i = j;
  setTimeout(() => { if (V) munta(); }, 200);
  return true;
}

function actualitzaUI() {
  const it = V.items[V.i];
  if (!it) return;
  $('v-titol').textContent = it.d ? textData(it.d) : it.n || '';
  const alb = V.o.nomAlbum?.(it);
  $('v-sub').textContent = [it.d ? textHora(it.d) : '', alb].filter(Boolean).join(' · ');
  const fav = V.o.esFav?.(it.k);
  const b = $('v-cor');
  b.classList.toggle('on', !!fav);
  b.innerHTML = ic(fav ? 'cor-ple' : 'cor');
  $('visor-pos').textContent = V.items.length > 1 ? `${(V.i + 1).toLocaleString()} / ${V.items.length.toLocaleString()}` : '';
  $('v-edita').hidden = it.t === 'v' && !it.uri;
  barraGir();
}

function commutaUI(forca) {
  if (!V) return;
  V.net = forca != null ? forca : !V.net;
  $('visor').classList.toggle('net', V.net);
  PL.pantallaCompleta(V.net);
}

// ---------------- girar amb dos dits ----------------
const angle = (a, b) => (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
const graus = (z) => (((Math.round(z.r / 90) * 90) % 360) + 360) % 360;

/** En deixar anar: el gir s'ajusta al quart de volta més proper i la foto s'encaixa a la pantalla. */
function ajustaGir(d) {
  const z = d?._z;
  if (!z) return;
  z.girant = false;
  z.r = Math.round(z.r / 90) * 90;
  z.s = sMinDe(z);
  limita(z);
  const img = d.querySelector('img');
  img.style.transition = 'transform .25s ease-out';
  aplica(d);
  setTimeout(() => { img.style.transition = ''; }, 270);
  barraGir();
}

/** Barra «Girada 90° · Desfés · Desa» mentre la foto actual està girada i sense desar. */
function barraGir() {
  const b = $('v-gir');
  if (!b || !V) return;
  const d = actual(), z = d?._z;
  const gr = z ? graus(z) : 0;
  b.hidden = !gr || !!V.o.extern;
  if (!b.hidden && !b.dataset.desant) b.querySelector('span').textContent = T_('Girada {g}°', { g: gr });
}

function desfesGir() {
  const d = actual(), z = d?._z;
  if (!z) return;
  z.r = Math.round(z.r / 360) * 360;     // el camí curt cap a 0
  z.s = sMinDe(z);
  limita(z);
  const img = d.querySelector('img');
  img.style.transition = 'transform .25s ease-out';
  aplica(d);
  setTimeout(() => { img.style.transition = ''; z.r = 0; aplica(d); }, 270);
  $('v-gir').hidden = true;
}

function desaGir(boto, mode) {
  const it = V.items[V.i], d = actual(), z = d?._z;
  if (!z || !graus(z)) return;
  const g = graus(z), b = $('v-gir');
  b.dataset.desant = 1;
  b.querySelector('span').textContent = T_('Desant…');
  for (const x of b.querySelectorAll('button')) x.disabled = true;
  const o = V.o;
  ED.desaGir(it, g, mode).then((r) => {
    delete b.dataset.desant;
    for (const x of b.querySelectorAll('button')) x.disabled = false;
    if (!r || !r.ok) { barraGir(); if (!(r && r.cancelat)) avis(T_('No s’ha pogut desar la foto.')); return; }
    b.hidden = true;
    avis(mode === 'copia' ? T_('Desada una còpia girada') : T_('Foto girada'));
    o.onDesat?.({ mode, id: r.id }, it);
  }).catch(() => {
    delete b.dataset.desant;
    for (const x of b.querySelectorAll('button')) x.disabled = false;
    barraGir();
    avis(T_('No s’ha pogut desar la foto.'));
  });
}

function triaDesaGir(boto) {
  const it = V.items[V.i];
  const pot = PL.potSubstituir(it);
  menu(boto, [
    pot && { text: T_("Substitueix l'original"), ic: 'desa', fes: () => desaGir(boto, 'substitueix') },
    { text: T_('Desa una còpia'), ic: 'copia', fes: () => desaGir(boto, 'copia') },
  ], { cap: T_('Desa la foto girada'), sub: pot ? T_('Amb una còpia, l’original es queda com era.') : T_('Aquest format només es pot desar com a còpia (JPG).') });
}

// ---------------- gestos ----------------
let ptrs = new Map(), g = null, darrerTap = 0, tTap = 0;

function iniciaGestos() {
  const el = $('visor');
  el.addEventListener('pointerdown', (e) => {
    if (!V || e.target.closest('.visor-dalt, .visor-baix, button')) return;
    const vid = e.target.closest('video');
    if (vid && e.clientY > vid.getBoundingClientRect().bottom - 90) return;   // controls del vídeo (pugen quan es veuen els botons de baix)
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { el.setPointerCapture(e.pointerId); } catch { /* res */ }
    const d = actual();
    if (ptrs.size === 1) {
      g = { x0: e.clientX, y0: e.clientY, t0: performance.now(), mode: null, d, zx: d?._z?.x, zy: d?._z?.y, lx: e.clientX, ly: e.clientY, lt: performance.now(), vx: 0, vy: 0 };
      if (V.pres) aturaPres();
    } else if (ptrs.size === 2 && d?._z) {
      const [a, b] = [...ptrs.values()];
      g = { mode: 'pinch', d, dist: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2,
        ang: angle(a, b), rot: 0, girant: false };
      posiciona(0, false);
    }
  });
  el.addEventListener('pointermove', (e) => {
    if (!V || !ptrs.has(e.pointerId) || !g) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const d = g.d;
    if (g.mode === 'pinch' && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      const z = d._z;
      // girar amb dos dits: només quan el gir és clar (si no, cada pessic giraria una mica la foto)
      const ang = angle(a, b);
      let da = ang - g.ang;
      if (da > 180) da -= 360; else if (da < -180) da += 360;
      g.ang = ang;
      g.rot += da;
      if (!g.girant && Math.abs(g.rot) > 18 && !d.querySelector('video')) { g.girant = true; z.girant = true; z.r += g.rot; }
      else if (g.girant) z.r += da;
      z.x += cx - g.cx; z.y += cy - g.cy;
      zoomA(d, dist / g.dist, cx, cy);
      g.dist = dist; g.cx = cx; g.cy = cy;
      return;
    }
    const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    const ara = performance.now(), dt = Math.max(1, ara - g.lt);
    g.vx = (e.clientX - g.lx) / dt; g.vy = (e.clientY - g.ly) / dt; g.lx = e.clientX; g.ly = e.clientY; g.lt = ara;
    if (!g.mode) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      const z = d?._z;
      if (z && ampliada(z)) g.mode = 'pan';
      else if (Math.abs(dx) > Math.abs(dy)) g.mode = 'llisca';
      else if (dy > 0) g.mode = 'baixa';
      else g.mode = 'res';
    }
    if (g.mode === 'pan') {
      const z = d._z;
      const W = V.W, w = z.fw * z.s;
      z.x = g.zx + dx; z.y = g.zy + dy;
      const xAbans = z.x;
      limita(z);
      aplica(d);
      // a la vora de la foto ampliada: passa a la següent
      if (Math.abs(xAbans - z.x) > 60 && w > W) { g.mode = 'llisca'; g.x0 = e.clientX; }
    } else if (g.mode === 'llisca') {
      let x = e.clientX - g.x0;
      if ((V.i === 0 && x > 0) || (V.i === V.items.length - 1 && x < 0)) x /= 3;
      posiciona(x, false);
    } else if (g.mode === 'baixa') {
      const y = Math.max(0, dy);
      if (d) { d.style.transition = ''; d.style.transform = `translate(${dx * 0.4}px, ${y}px) scale(${1 - Math.min(0.25, y / 1600)})`; }
      $('visor-fons').style.opacity = Math.max(0.1, 1 - y / 400);
      if (!V.net) $('visor').classList.add('net');
    }
  });
  const deixa = (e) => {
    if (!V || !ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (!g) return;
    if (g.mode === 'pinch') {
      if (g.girant) ajustaGir(g.d);
      if (ptrs.size === 1) {
        const [p] = [...ptrs.values()];
        g = { x0: p.x, y0: p.y, mode: 'pan', d: g.d, zx: g.d._z.x, zy: g.d._z.y, lx: p.x, ly: p.y, lt: performance.now(), vx: 0, vy: 0 };
      } else g = null;
      return;
    }
    if (ptrs.size) return;
    const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    const mode = g.mode, d = g.d;
    g = null;
    if (mode === 'llisca') {
      if (dx < -V.W * 0.18 || (dx < -30 && lastVx() < -0.45)) { ves(1); return; }
      if (dx > V.W * 0.18 || (dx > 30 && lastVx() > 0.45)) { ves(-1); return; }
      posiciona(0, true);
    } else if (mode === 'baixa') {
      if (dy > 110) { tanca(); return; }
      if (d) { d.style.transition = 'transform .2s'; d.style.transform = 'translateX(0)'; }
      $('visor-fons').style.opacity = 1;
      $('visor').classList.toggle('net', V.net);
    } else if (!mode) {
      tap(e);
    }
  };
  let vxDarrer = 0;
  const lastVx = () => vxDarrer;
  el.addEventListener('pointermove', () => { if (g) vxDarrer = g.vx; }, true);
  el.addEventListener('pointerup', deixa);
  el.addEventListener('pointercancel', deixa);
  // l'app ha passat a segon pla a mig gest: s'obliden els dits (si no, el visor es pensava que encara hi havia un dit a la pantalla)
  const oblida = () => {
    if (!ptrs.size && !g) return;
    ptrs.clear();
    g = null;
    if (V) {
      posiciona(0, false);
      const d = actual();
      if (d && !d._z) { d.style.transform = 'translateX(0)'; }
      $('visor-fons').style.opacity = 1;
      $('visor').classList.toggle('net', V.net);
    }
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) oblida(); });
  addEventListener('blur', oblida);
  el.addEventListener('wheel', (e) => {
    if (!V) return;
    e.preventDefault();
    const d = actual();
    if (e.ctrlKey || d?._z?.s > 1 || Math.abs(e.deltaY) < 50) { if (d?._z) zoomA(d, e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY); return; }
    if (!V._rodaT || performance.now() - V._rodaT > 300) { V._rodaT = performance.now(); ves(e.deltaY > 0 ? 1 : -1); }
  }, { passive: false });
}

function tap(e) {
  const ara = performance.now();
  const d = actual();
  if (ara - darrerTap < 280 && d?._z && d.querySelector('img')) {
    clearTimeout(tTap);
    darrerTap = 0;
    const z = d._z;
    if (ampliada(z)) { z.s = sMinDe(z); limita(z); const img = d.querySelector('img'); img.style.transition = 'transform .22s ease-out'; aplica(d); setTimeout(() => { img.style.transition = ''; }, 240); }
    else zoomA(d, 2.6, e.clientX, e.clientY, true);
    return;
  }
  darrerTap = ara;
  if (e.target.closest('video')) return;
  clearTimeout(tTap);
  tTap = setTimeout(() => commutaUI(), 260);
}

// ---------------- presentació ----------------
function iniciaPres() {
  if (!V || V.items.length < 2) return;
  commutaUI(true);
  $('visor').classList.add('presentant');
  const seg = llegeix('opcions', {}).presentacio || 4;
  const barra = document.createElement('div');
  barra.className = 'barra-pres';
  $('visor').appendChild(barra);
  const pas = () => {
    if (!V || !V.pres) return;
    barra.animate([{ width: '0%' }, { width: '100%' }], { duration: seg * 1000, easing: 'linear' });
    V.pres = setTimeout(() => {
      if (!V) return;
      if (V.i >= V.items.length - 1) { aturaPres(); avis(T_('Fi de la presentació')); return; }
      const p = $('visor-pista');
      p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250 }).onfinish = () => {
        if (!V) return;
        V.i++; munta();
        p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350 });
        pas();
      };
    }, seg * 1000);
  };
  V.pres = 1;
  pas();
}
function aturaPres() {
  if (!V || !V.pres) return;
  clearTimeout(V.pres);
  V.pres = null;
  $('visor').classList.remove('presentant');
  $('visor').querySelector('.barra-pres')?.remove();
  commutaUI(false);
}

// ---------------- informació ----------------
async function mostraInfo() {
  const it = V.items[V.i];
  const fila = (icona, nom, valor) => (valor ? `<span>${ic(icona)}${esc(nom)}</span><span>${valor}</span>` : '');
  const html = (inf) => {
    const w = it.w || inf.w, h = it.h || inf.h;
    const mp = w && h && it.t !== 'v' ? ` · ${(w * h / 1e6).toLocaleString(undefined, { maximumFractionDigits: 1 })} MP` : '';
    const camText = esc(inf.model && inf.marca && inf.model.toLowerCase().startsWith(inf.marca.toLowerCase()) ? inf.model : [inf.marca, inf.model].filter(Boolean).join(' '));
    const exp = inf.exposicio ? (+inf.exposicio < 1 ? '1/' + Math.round(1 / +inf.exposicio) : (+inf.exposicio).toFixed(1)) + ' s' : '';
    const ajust = [inf.f ? 'ƒ/' + (+inf.f).toFixed(1) : '', exp, inf.iso ? 'ISO ' + inf.iso : '', inf.focal ? (+eval0(inf.focal)).toFixed(1) + ' mm' : ''].filter(Boolean).join(' · ');
    const lloc = inf.lat != null ? `${inf.lat.toFixed(5)}, ${inf.lon.toFixed(5)}<br><button class="boto" id="inf-mapa" style="margin-top:6px">${ic('mapa')}<span>${esc(T_('Obre al mapa'))}</span></button>` : '';
    return `<div class="info-taula">
      ${fila('calendari', T_('Data'), it.d ? esc(textData(it.d) + ', ' + textHora(it.d)) : '')}
      ${fila('fotos', T_('Nom'), esc(inf.nom || it.n || ''))}
      ${fila('info', T_('Mida'), esc(mida(inf.mida || it.s || 0)) + (w && h ? ` · ${w} × ${h}${mp}` : ''))}
      ${it.t === 'v' ? fila('video', T_('Durada'), esc(durada(inf.durada || it.du || 0))) : ''}
      ${fila('camera', T_('Càmera'), camText ? camText + (ajust ? `<small>${esc(ajust)}</small>` : '') : '')}
      ${fila('mapa', T_('Lloc'), lloc)}
      ${fila('carpeta', T_('Ubicació'), esc(inf.cami || V.o.nomAlbum?.(it) || ''))}
    </div>`;
  };
  dialeg({
    titol: T_('Informació'), full: true, html: '<div class="carregant"><div class="roda"></div></div>',
    enObrir: async (cos) => {
      const inf = await PL.info(it);
      cos.innerHTML = html(inf || {});
      const b = cos.querySelector('#inf-mapa');
      if (b) b.onclick = () => PL.obre(it, 'mapa', { lat: inf.lat, lon: inf.lon });
    },
  });
}
function eval0(s) { const m = String(s).match(/^(\d+)\/(\d+)$/); return m ? +m[1] / +m[2] : +s; }

// ---------------- accions ----------------
async function editaAmb(it) {
  if (!PL.NATIU) { avis(T_('A la demostració no es pot editar amb altres apps.')); return; }
  if (!(await PL.obre(it, 'edita', { titol: T_('Edita amb') }))) avis(T_('No hi ha cap app per editar fotos.'));
}

/** Torna a carregar les fotos del visor (després de desar una edició). */
export function refresca() {
  if (!V) return;
  for (const d of V.diapos.values()) d.remove();
  V.diapos = new Map();
  munta();
}

function iniciaBotons() {
  $('v-tanca').onclick = () => tanca();
  $('v-comparteix').onclick = () => { const it = V.items[V.i]; PL.comparteix([it], T_('Comparteix')); };
  $('v-cor').onclick = () => { const it = V.items[V.i]; V.o.commutaFav?.(it); actualitzaUI(); };
  $('v-edita').onclick = () => {
    const it = V.items[V.i];
    if (V.o.extern || it.uri) { editaAmb(it); return; }
    ED.obre(it, { onDesat: (r) => V?.o.onDesat?.(r, it) });
  };
  $('v-info').onclick = () => mostraInfo();
  $('v-paperera').onclick = async () => {
    const it = V.items[V.i];
    await V.o.paperera?.([it]);
  };
  $('v-presentacio').onclick = () => iniciaPres();
  $('v-mes').onclick = (e) => {
    const it = V.items[V.i];
    const ext = !!V.o.extern;
    menu(e.currentTarget, [
      !ext && V.items.length > 1 && { text: T_('Presentació'), ic: 'presentacio', fes: iniciaPres },
      it.t !== 'v' && { text: T_('Utilitza com a… (fons de pantalla, contacte)'), ic: 'fons', fes: () => PL.obre(it, 'utilitza', { titol: T_('Utilitza com a') }) },
      it.t !== 'v' && !ext && { text: T_('Edita amb una altra app'), ic: 'edita', fes: () => editaAmb(it) },
      { text: T_('Obre amb…'), ic: 'obre', fes: () => PL.obre(it, 'amb', { titol: T_('Obre amb') }) },
      ext && { text: T_('Comparteix'), ic: 'comparteix', fes: () => PL.obre(it, 'amb') },
      !ext && V.o.veuAlbum && { text: T_("Mostra'n l'àlbum"), ic: 'albums', fes: () => { const o = V.o; tanca(true); o.veuAlbum(it); } },
      !ext && '-',
      !ext && { text: T_('Canvia el nom'), ic: 'text', fes: () => V.o.reanomena?.(it) },
      !ext && { text: T_("Mou a un àlbum"), ic: 'carpeta-mou', fes: () => V.o.mou?.([it], false) },
      !ext && { text: T_("Copia a un àlbum"), ic: 'copia', fes: () => V.o.mou?.([it], true) },
      !ext && '-',
      !ext && { text: T_('Elimina per sempre'), ic: 'esborra', perill: true, fes: () => V.o.elimina?.([it]) },
    ], { cap: it.n });
  };
  addEventListener('keydown', (e) => {
    if (!V || ED.obert() || document.querySelector('.fons-dialeg, .menu')) return;
    if (e.key === 'ArrowRight') ves(1);
    else if (e.key === 'ArrowLeft') ves(-1);
    else if (e.key === 'Escape') {
      e.stopImmediatePropagation();   // si no, app.js veu el visor ja tancat i també torna enrere la vista
      if (V.pres) aturaPres(); else tanca();
    }
    else if (e.key === 'Delete') $('v-paperera').click();
    else if (e.key === 'i') mostraInfo();
    else if (e.key === 'f') $('v-cor').click();
    else if (e.key === ' ') { e.preventDefault(); if (V.pres) aturaPres(); else iniciaPres(); }
  });
  addEventListener('resize', () => {
    if (!V) return;
    V.W = innerWidth; V.H = innerHeight;
    for (const d of V.diapos.values()) d._encaixa?.();
    posiciona(0, false);
  });
}

export function inicia() {
  const bg = document.createElement('div');
  bg.className = 'visor-gir';
  bg.id = 'v-gir';
  bg.hidden = true;
  bg.innerHTML = `${ic('gira')}<span></span><button class="discret" data-g="desfes">${esc(T_('Desfés'))}</button><button class="primari" data-g="desa">${esc(T_('Desa'))}</button>`;
  bg.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !V) return;
    if (b.dataset.g === 'desfes') desfesGir(); else triaDesaGir(b);
  });
  $('visor').appendChild(bg);
  iniciaGestos();
  iniciaBotons();
  // fletxes a l'ordinador
  if (matchMedia('(min-width: 900px) and (pointer: fine)').matches) {
    const v = $('visor');
    for (const [cls, dir, n] of [['esq', -1, 'enrere'], ['dre', 1, 'endavant']]) {
      const b = document.createElement('button');
      b.className = 'ic-boto visor-fletxa ' + cls;
      b.innerHTML = ic(n);
      b.onclick = () => V && ves(dir);
      v.appendChild(b);
    }
  }
}
