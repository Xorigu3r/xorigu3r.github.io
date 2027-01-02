// Xoriguer Galeria — editor de fotos: retallar (amb proporcions), girar, voltejar, ajustos (llum, contrast, saturació,
// calidesa, ombres, vinyeta), filtres i desar (una còpia o substituint l'original). Tot es fa amb <canvas> al mòbil.
import * as PL from './plataforma.js';
import { T_, esc, ic, capa, confirma, menu, avis } from './util.js';

const PREVIEW = 1600;            // costat llarg de la imatge de treball (vista prèvia ràpida)
const MAX_AREA = 40e6;           // màxim de píxels en desar (el WebView no aguanta llenços més grans)
const AJUSTOS = [
  ['llum', 'Llum'], ['contrast', 'Contrast'], ['satur', 'Saturació'], ['calid', 'Calidesa'], ['ombres', 'Ombres'], ['vinyeta', 'Vinyeta'],
];
const FILTRES = [
  ['cap', 'Original', ''],
  ['viu', 'Viu', 'saturate(1.35) contrast(1.08)'],
  ['calid', 'Càlid', 'sepia(.18) saturate(1.15) brightness(1.03)'],
  ['fred', 'Fred', 'hue-rotate(-12deg) saturate(.9) brightness(1.02)'],
  ['bn', 'Blanc i negre', 'grayscale(1) contrast(1.1)'],
  ['sepia', 'Sèpia', 'sepia(.75) contrast(.95)'],
  ['antic', 'Antic', 'sepia(.35) contrast(.88) brightness(1.06) saturate(.85)'],
  ['drama', 'Dramàtic', 'contrast(1.35) saturate(.85) brightness(.95)'],
  ['suau', 'Suau', 'contrast(.88) brightness(1.06) saturate(.92)'],
];
const PROPORCIONS = [['lliure', 'Lliure', 0], ['orig', 'Original', -1], ['1', '1:1', 1], ['4:3', '4:3', 4 / 3], ['3:4', '3:4', 3 / 4], ['16:9', '16:9', 16 / 9], ['9:16', '9:16', 9 / 16]];

let E = null;

/** Obre l'editor amb la foto it. o.onDesat({mode, id}) quan s'ha desat. */
export async function obre(it, o = {}) {
  if (E) return;
  const el = document.createElement('section');
  el.className = 'editor';
  el.innerHTML = `
    <div class="ed-dalt">
      <button class="ic-boto" data-e="tanca" title="${esc(T_('Tanca'))}">${ic('tanca')}</button>
      <b class="ed-titol">${esc(T_('Edita'))}</b>
      <button class="discret" data-e="restableix" disabled>${esc(T_('Restableix'))}</button>
      <button class="primari" data-e="desa" disabled>${ic('check')}<span>${esc(T_('Desa'))}</span></button>
    </div>
    <div class="ed-zona"><canvas class="ed-canvas"></canvas>
      <div class="ed-retall" hidden><i data-h="nw"></i><i data-h="ne"></i><i data-h="sw"></i><i data-h="se"></i><i data-h="n"></i><i data-h="s"></i><i data-h="w"></i><i data-h="e"></i><span class="ed-reixa"></span></div>
      <div class="carregant ed-carrega"><div class="roda"></div></div>
    </div>
    <div class="ed-eines"></div>
    <div class="ed-pestanyes">
      <button data-p="retalla" class="actiu">${ic('retalla')}<span>${esc(T_('Retalla'))}</span></button>
      <button data-p="ajusta">${ic('ajusta')}<span>${esc(T_('Ajusta'))}</span></button>
      <button data-p="filtres">${ic('filtres')}<span>${esc(T_('Filtres'))}</span></button>
    </div>`;
  document.body.appendChild(el);
  E = {
    el, it, o, mode: 'retalla', rot: 0, flip: false, crop: { x: 0, y: 0, w: 1, h: 1 }, prop: 'lliure', ratio: 0,
    aj: { llum: 0, contrast: 0, satur: 0, calid: 0, ombres: 0, vinyeta: 0 }, filtre: 'cap', canvi: false,
  };
  E.treuCapa = capa(() => tanca(false, true));
  E.cv = el.querySelector('.ed-canvas');
  E.zona = el.querySelector('.ed-zona');
  E.ret = el.querySelector('.ed-retall');
  el.addEventListener('click', clic);
  E.ro = new ResizeObserver(() => pinta());
  E.ro.observe(E.zona);
  iniciaRetall();
  try {
    E.src = await carrega(PL.editable(it));
  } catch {
    avis(T_('No es pot obrir aquesta foto per editar-la.'));
    tanca(true);
    return;
  }
  if (!E) return;
  el.querySelector('.ed-carrega').remove();
  E.prev = rotat(E.src, PREVIEW);
  panell();
  pinta();
}

export const obert = () => !!E;

function carrega(url) {
  return new Promise((ok, ko) => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => ok(im);
    im.onerror = ko;
    im.src = url;
  });
}

async function tanca(forca, desDeCapa) {
  if (!E) return;
  if (!forca && E.canvi && !(await confirma(T_('Descartar els canvis?'), T_('Els canvis que has fet a la foto es perdran.'), T_('Descarta'), true))) {
    if (desDeCapa && E) E.treuCapa = capa(() => tanca(false, true));   // el botó enrere ja l'havia tret
    return;
  }
  if (!E) return;
  if (!desDeCapa) E.treuCapa?.();
  E.ro.disconnect();
  E.el.remove();
  E = null;
}

function canviat() {
  E.canvi = true;
  E.el.querySelector('[data-e="restableix"]').disabled = false;
  E.el.querySelector('[data-e="desa"]').disabled = false;
}

// ---------------- geometria ----------------
const dimsRot = (w, h) => (E.rot % 180 ? [h, w] : [w, h]);

/** La foto girada i voltejada, amb el costat llarg <= max (i l'àrea <= MAX_AREA). */
function rotat(src, max) {
  const w0 = src.naturalWidth || src.width, h0 = src.naturalHeight || src.height;
  let k = Math.min(1, max / Math.max(w0, h0));
  if (w0 * h0 * k * k > MAX_AREA) k = Math.sqrt(MAX_AREA / (w0 * h0));
  const w = Math.max(1, Math.round(w0 * k)), h = Math.max(1, Math.round(h0 * k));
  const [cw, ch] = dimsRot(w, h);
  const c = document.createElement('canvas');
  c.width = cw; c.height = ch;
  const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.translate(cw / 2, ch / 2);
  x.scale(E.flip ? -1 : 1, 1);
  x.rotate((E.rot * Math.PI) / 180);
  x.drawImage(src, -w / 2, -h / 2, w, h);
  return c;
}

function cssFiltre() {
  const a = E.aj;
  const f = FILTRES.find((x) => x[0] === E.filtre)?.[2] || '';
  const parts = [];
  if (a.llum) parts.push(`brightness(${1 + a.llum / 100 * 0.6})`);
  if (a.contrast) parts.push(`contrast(${1 + a.contrast / 100 * 0.6})`);
  if (a.satur) parts.push(`saturate(${1 + a.satur / 100})`);
  return (parts.join(' ') + ' ' + f).trim() || 'none';
}

/** Dibuixa src (sx,sy,sw,sh) a ctx (dx,dy,dw,dh) amb els ajustos i el filtre. */
function dibuixa(ctx, src, sx, sy, sw, sh, dx, dy, dw, dh) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(dx, dy, dw, dh);
  ctx.clip();
  ctx.filter = cssFiltre();
  ctx.drawImage(src, sx, sy, sw, sh, dx, dy, dw, dh);
  ctx.filter = 'none';
  const a = E.aj;
  if (a.ombres) {
    // ombres: aclareix (o enfosqueix) sobretot les zones fosques
    ctx.globalCompositeOperation = a.ombres > 0 ? 'screen' : 'multiply';
    ctx.globalAlpha = Math.abs(a.ombres) / 100 * 0.45;
    ctx.filter = a.ombres > 0 ? 'invert(1) grayscale(1) contrast(1.6)' : 'grayscale(1) contrast(1.6)';
    ctx.drawImage(src, sx, sy, sw, sh, dx, dy, dw, dh);
    ctx.filter = 'none';
    ctx.globalAlpha = 1;
  }
  if (a.calid) {
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = a.calid > 0 ? `rgba(255,140,20,${a.calid / 100 * 0.55})` : `rgba(30,120,255,${-a.calid / 100 * 0.55})`;
    ctx.fillRect(dx, dy, dw, dh);
  }
  if (a.vinyeta) {
    ctx.globalCompositeOperation = 'source-over';
    const r = Math.hypot(dw, dh) / 2;
    const g = ctx.createRadialGradient(dx + dw / 2, dy + dh / 2, r * 0.45, dx + dw / 2, dy + dh / 2, r);
    const col = a.vinyeta > 0 ? '20,24,32' : '255,255,255';
    g.addColorStop(0, `rgba(${col},0)`);
    g.addColorStop(1, `rgba(${col},${Math.abs(a.vinyeta) / 100 * 0.75})`);
    ctx.fillStyle = g;
    ctx.fillRect(dx, dy, dw, dh);
  }
  ctx.restore();
}

// ---------------- pintar la vista prèvia ----------------
function pinta() {
  if (!E || !E.prev) return;
  const Z = E.zona.getBoundingClientRect();
  const dpr = devicePixelRatio || 1;
  const marge = E.mode === 'retalla' ? 22 : 10;
  const P = E.prev;
  const c = E.mode === 'retalla' ? { x: 0, y: 0, w: 1, h: 1 } : E.crop;
  const sw = c.w * P.width, sh = c.h * P.height;
  const k = Math.min((Z.width - 2 * marge) / sw, (Z.height - 2 * marge) / sh);
  const dw = sw * k, dh = sh * k, dx = (Z.width - dw) / 2, dy = (Z.height - dh) / 2;
  E.cv.width = Math.round(Z.width * dpr);
  E.cv.height = Math.round(Z.height * dpr);
  E.cv.style.width = Z.width + 'px';
  E.cv.style.height = Z.height + 'px';
  const ctx = E.cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, Z.width, Z.height);
  dibuixa(ctx, P, c.x * P.width, c.y * P.height, sw, sh, dx, dy, dw, dh);
  E.vista = { dx, dy, dw, dh };
  E.ret.hidden = E.mode !== 'retalla';
  if (E.mode === 'retalla') posaRetall();
}

function posaRetall() {
  const v = E.vista, c = E.crop;
  Object.assign(E.ret.style, { left: v.dx + c.x * v.dw + 'px', top: v.dy + c.y * v.dh + 'px', width: c.w * v.dw + 'px', height: c.h * v.dh + 'px' });
}

// ---------------- retall ----------------
function ratioNorm() {
  // proporció en coordenades normalitzades (0..1) de la foto girada
  if (!E.ratio) return 0;
  const r = E.ratio === -1 ? E.prev.width / E.prev.height : E.ratio;
  return r * E.prev.height / E.prev.width;
}

function aplicaProporcio(id) {
  E.prop = id;
  E.ratio = PROPORCIONS.find((p) => p[0] === id)[2];
  const rn = ratioNorm();
  if (rn) {
    // el rectangle més gran amb aquesta proporció, centrat on hi ha el retall actual
    let w = 1, h = w / rn;
    if (h > 1) { h = 1; w = rn; }
    const cx = E.crop.x + E.crop.w / 2, cy = E.crop.y + E.crop.h / 2;
    E.crop = { w, h, x: Math.min(1 - w, Math.max(0, cx - w / 2)), y: Math.min(1 - h, Math.max(0, cy - h / 2)) };
    canviat();
  }
  panell();
  pinta();
}

function iniciaRetall() {
  let g = null;
  E.ret.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try { E.ret.setPointerCapture(e.pointerId); } catch { /* res */ }
    g = { h: e.target.dataset.h || 'mou', x0: e.clientX, y0: e.clientY, c: { ...E.crop } };
  });
  E.ret.addEventListener('pointermove', (e) => {
    if (!g) return;
    const v = E.vista;
    const du = (e.clientX - g.x0) / v.dw, dv = (e.clientY - g.y0) / v.dh;
    const c0 = g.c, MIN = 0.05;
    let { x, y, w, h } = c0;
    if (g.h === 'mou') {
      x = Math.min(1 - w, Math.max(0, c0.x + du));
      y = Math.min(1 - h, Math.max(0, c0.y + dv));
    } else {
      let x2 = c0.x + c0.w, y2 = c0.y + c0.h;
      if (g.h.includes('w')) x = Math.min(x2 - MIN, Math.max(0, c0.x + du));
      if (g.h.includes('e')) x2 = Math.max(x + MIN, Math.min(1, x2 + du));
      if (g.h.includes('n')) y = Math.min(y2 - MIN, Math.max(0, c0.y + dv));
      if (g.h.includes('s')) y2 = Math.max(y + MIN, Math.min(1, y2 + dv));
      w = x2 - x; h = y2 - y;
      const rn = ratioNorm();
      if (rn) {
        // manté la proporció: mana el costat que s'ha mogut més
        if (g.h === 'n' || g.h === 's') w = h * rn;
        else if (g.h === 'e' || g.h === 'w') h = w / rn;
        else if (Math.abs(du) > Math.abs(dv)) h = w / rn; else w = h * rn;
        if (w > 1) { w = 1; h = w / rn; }
        if (h > 1) { h = 1; w = h * rn; }
        if (g.h.includes('w')) x = c0.x + c0.w - w; else if (g.h === 'n' || g.h === 's') x = c0.x + (c0.w - w) / 2;
        if (g.h.includes('n')) y = c0.y + c0.h - h; else if (g.h === 'e' || g.h === 'w') y = c0.y + (c0.h - h) / 2;
        x = Math.min(1 - w, Math.max(0, x));
        y = Math.min(1 - h, Math.max(0, y));
      }
    }
    E.crop = { x, y, w, h };
    posaRetall();
  });
  const fi = () => {
    if (!g) return;
    const c = E.crop, c0 = g.c;
    if (c.x !== c0.x || c.y !== c0.y || c.w !== c0.w || c.h !== c0.h) canviat();
    g = null;
  };
  E.ret.addEventListener('pointerup', fi);
  E.ret.addEventListener('pointercancel', fi);
}

function gira() {
  // 90° en sentit antihorari (tal com es veu)
  const c = E.crop;
  E.crop = { x: c.y, y: 1 - (c.x + c.w), w: c.h, h: c.w };
  E.rot = (E.rot + (E.flip ? 90 : 270)) % 360;
  if (E.ratio > 0) { E.ratio = 1 / E.ratio; E.prop = PROPORCIONS.find((p) => Math.abs(p[2] - E.ratio) < 1e-6)?.[0] || 'lliure'; }
  E.prev = rotat(E.src, PREVIEW);
  canviat();
  panell();
  pinta();
}

function volteja() {
  const c = E.crop;
  E.crop = { ...c, x: 1 - (c.x + c.w) };
  E.flip = !E.flip;
  E.prev = rotat(E.src, PREVIEW);
  canviat();
  pinta();
}

// ---------------- panells ----------------
function panell() {
  const p = E.el.querySelector('.ed-eines');
  for (const b of E.el.querySelectorAll('.ed-pestanyes button')) b.classList.toggle('actiu', b.dataset.p === E.mode);
  if (E.mode === 'retalla') {
    p.innerHTML = `<div class="ed-fila">
        <button class="ed-boto" data-e="gira">${ic('gira-esq')}<span>${esc(T_('Gira'))}</span></button>
        <button class="ed-boto" data-e="volteja">${ic('volteja')}<span>${esc(T_('Volteja'))}</span></button>
      </div>
      <div class="ed-xips">${PROPORCIONS.map(([id, t]) => `<button data-prop="${id}" class="${E.prop === id ? 'on' : ''}">${esc(T_(t))}</button>`).join('')}</div>`;
  } else if (E.mode === 'ajusta') {
    p.innerHTML = `<div class="ed-ajustos">${AJUSTOS.map(([k, t]) => `<label class="ed-ajust"><span>${esc(T_(t))}</span>
      <input type="range" min="-100" max="100" step="1" value="${E.aj[k]}" data-aj="${k}"><b data-v="${k}">${E.aj[k] > 0 ? '+' : ''}${E.aj[k]}</b></label>`).join('')}</div>`;
    for (const r of p.querySelectorAll('[data-aj]')) {
      r.addEventListener('input', () => {
        const k = r.dataset.aj;
        E.aj[k] = +r.value;
        p.querySelector(`[data-v="${k}"]`).textContent = (E.aj[k] > 0 ? '+' : '') + E.aj[k];
        canviat();
        if (!E._raf) E._raf = requestAnimationFrame(() => { E._raf = 0; pinta(); });
      });
      r.addEventListener('dblclick', () => { r.value = 0; r.dispatchEvent(new Event('input')); });
    }
  } else {
    // miniatura de cada filtre feta amb la mateixa foto
    p.innerHTML = `<div class="ed-filtres">${FILTRES.map(([id, t]) => `<button data-f="${id}" class="${E.filtre === id ? 'on' : ''}"><canvas width="132" height="132"></canvas><span>${esc(T_(t))}</span></button>`).join('')}</div>`;
    const P = E.prev, c = E.crop;
    const s = Math.min(c.w * P.width, c.h * P.height);
    const sx = (c.x + c.w / 2) * P.width - s / 2, sy = (c.y + c.h / 2) * P.height - s / 2;
    const ara = E.filtre;
    for (const b of p.querySelectorAll('[data-f]')) {
      E.filtre = b.dataset.f;
      dibuixa(b.querySelector('canvas').getContext('2d'), P, sx, sy, s, s, 0, 0, 132, 132);
    }
    E.filtre = ara;
  }
}

function clic(e) {
  const b = e.target.closest('button');
  if (!b || !E) return;
  if (b.dataset.p) { E.mode = b.dataset.p; panell(); pinta(); return; }
  if (b.dataset.prop) { aplicaProporcio(b.dataset.prop); return; }
  if (b.dataset.f) {
    E.filtre = b.dataset.f;
    for (const x of E.el.querySelectorAll('[data-f]')) x.classList.toggle('on', x === b);
    canviat();
    pinta();
    return;
  }
  const a = b.dataset.e;
  if (a === 'tanca') tanca();
  else if (a === 'gira') gira();
  else if (a === 'volteja') volteja();
  else if (a === 'restableix') {
    Object.assign(E, { rot: 0, flip: false, crop: { x: 0, y: 0, w: 1, h: 1 }, prop: 'lliure', ratio: 0, filtre: 'cap', canvi: false });
    for (const k in E.aj) E.aj[k] = 0;
    E.prev = rotat(E.src, PREVIEW);
    E.el.querySelector('[data-e="restableix"]').disabled = true;
    E.el.querySelector('[data-e="desa"]').disabled = true;
    panell();
    pinta();
  } else if (a === 'desa') triaDesa(b);
}

// ---------------- girar des del visor (sense obrir l'editor) ----------------
/** Desa la foto it girada `graus` (múltiple de 90, en sentit horari). mode: 'copia' | 'substitueix'. Retorna {ok, id}. */
export async function desaGir(it, graus, mode) {
  const src = await carrega(PL.editable(it));
  const g = ((Math.round(graus / 90) * 90) % 360 + 360) % 360;
  const w0 = src.naturalWidth || src.width, h0 = src.naturalHeight || src.height;
  let k = 1;
  if (w0 * h0 > MAX_AREA) k = Math.sqrt(MAX_AREA / (w0 * h0));
  const w = Math.max(1, Math.round(w0 * k)), h = Math.max(1, Math.round(h0 * k));
  const [cw, ch] = g % 180 ? [h, w] : [w, h];
  const png = mode === 'substitueix' && /png/i.test(it.mi || '');
  const c = document.createElement('canvas');
  c.width = cw; c.height = ch;
  const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  if (!png) { x.fillStyle = '#fff'; x.fillRect(0, 0, cw, ch); }
  x.translate(cw / 2, ch / 2);
  x.rotate((g * Math.PI) / 180);
  x.drawImage(src, -w / 2, -h / 2, w, h);
  const blob = await new Promise((ok) => c.toBlob(ok, png ? 'image/png' : 'image/jpeg', 0.93));
  c.width = c.height = 0;
  if (!blob) return { ok: false };
  const r = await PL.desaEdicio(it, blob, mode);
  if (r && r.ok && mode === 'substitueix') PL.marcaEditada(it);
  return r || { ok: false };
}

// ---------------- desar ----------------
function triaDesa(b) {
  const pot = PL.potSubstituir(E.it);
  menu(b, [
    { text: T_('Desa una còpia'), ic: 'copia', fes: () => desa('copia') },
    pot && { text: T_("Substitueix l'original"), ic: 'desa', fes: () => desa('substitueix') },
  ], { cap: T_('Desa'), sub: pot ? T_('Amb una còpia, l’original es queda com era.') : T_('Aquest format només es pot desar com a còpia (JPG).') });
}

async function desa(mode) {
  const it = E.it, o = E.o;   // l'editor es pot tancar mentre desa: no depenguis d'E després dels await
  if (mode === 'substitueix' && (!PL.NATIU || PL.sdk() < 30)) {
    // a Android 11+ ja ho confirma el sistema
    if (!(await confirma(T_("Substituir l'original?"), T_('La foto original es canviarà per la versió editada i no es podrà recuperar.'), T_('Substitueix'), true))) return;
  }
  const png = mode === 'substitueix' && /png/i.test(it.mi || '');
  if (!E) return;
  const zona = E.zona;
  const roda = document.createElement('div');
  roda.className = 'carregant ed-carrega';
  roda.innerHTML = `<div class="roda"></div><small>${esc(T_('Desant…'))}</small>`;
  zona.appendChild(roda);
  try {
    // a la resolució completa
    const full = rotat(E.src, 100000);
    const c = E.crop;
    const sx = Math.round(c.x * full.width), sy = Math.round(c.y * full.height);
    const sw = Math.max(1, Math.round(c.w * full.width)), sh = Math.max(1, Math.round(c.h * full.height));
    const out = document.createElement('canvas');
    out.width = sw; out.height = sh;
    const ctx = out.getContext('2d');
    if (!png) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, sw, sh); }
    dibuixa(ctx, full, sx, sy, sw, sh, 0, 0, sw, sh);
    full.width = full.height = 0;
    const blob = await new Promise((ok) => out.toBlob(ok, png ? 'image/png' : 'image/jpeg', 0.93));
    out.width = out.height = 0;
    if (!blob) throw new Error('blob');
    const r = await PL.desaEdicio(it, blob, mode);
    if (!r || !r.ok) { roda.remove(); if (r && r.cancelat) return; avis(T_('No s’ha pogut desar la foto.')); return; }
    if (mode === 'substitueix') PL.marcaEditada(it);
    if (E) { E.canvi = false; tanca(true); }
    avis(mode === 'copia' ? T_('Desada una còpia editada') : T_('Canvis desats'));
    o.onDesat?.({ mode, id: r.id });
  } catch (err) {
    console.warn('desa', err);
    roda.remove();
    avis(T_('No s’ha pogut desar la foto.'));
  }
}
