// Visor: pdf.js (PDFViewer) amb capa de text, formularis, enllaços i cerca.
import { E, emet } from './estat.js';
import { passa, iniciaGir } from './gir.js';
import { $, T_, dialeg, avis, llegeix, desa, progres, espera, esc } from './util.js';

const absolut = (p) => new URL(p, location.href).href;
export const OPCIONS_DOC = () => ({
  cMapUrl: absolut('vendor/pdfjs/cmaps/'), cMapPacked: true,
  standardFontDataUrl: absolut('vendor/pdfjs/standard_fonts/'),
  wasmUrl: absolut('vendor/pdfjs/wasm/'), iccUrl: absolut('vendor/pdfjs/iccs/'),
  isEvalSupported: false, enableXfa: true,
});

/** Tanca un document de pdf.js (a la v6 es fa amb loadingTask.destroy()). */
export function destrueix(pdf) {
  try { const r = pdf?.loadingTask?.destroy?.() ?? pdf?.destroy?.(); r?.catch?.(() => {}); } catch { /* res */ }
}

let motorFet;
export const motorLlest = new Promise((r) => { motorFet = r; });

export async function iniciaMotor() {
  const pdfjs = await import('../vendor/pdfjs/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
  globalThis.pdfjsLib = pdfjs;
  const v = await import('../vendor/pdfjs/pdf_viewer.mjs');
  E.pdfjs = pdfjs; E.viewerMod = v;
  const eventBus = new v.EventBus();
  const linkService = new v.PDFLinkService({ eventBus, externalLinkTarget: v.LinkTarget.BLANK, externalLinkRel: 'noopener noreferrer nofollow' });
  const findController = new v.PDFFindController({ eventBus, linkService, updateMatchesCountOnProgress: true });
  const viewer = new v.PDFViewer({
    container: $('contenidor'), viewer: $('visor-pdf'), eventBus, linkService, findController,
    textLayerMode: 1, annotationMode: pdfjs.AnnotationMode.ENABLE_FORMS,
    annotationEditorMode: pdfjs.AnnotationEditorType.DISABLE,
    removePageBorders: true, imageResourcesPath: 'vendor/pdfjs/images/',
    l10n: l10nBuit(), maxCanvasPixels: 2 ** 25, enableAutoLinking: true,
  });
  linkService.setViewer(viewer);
  Object.assign(E, { eventBus, linkService, findController, viewer });

  eventBus.on('pagechanging', ({ pageNumber }) => { actualitzaPagina(pageNumber); emet('pagina', pageNumber); });
  eventBus.on('scalechanging', ({ scale, presetValue }) => actualitzaZoom(scale, presetValue));
  eventBus.on('pagerender', ({ source }) => emet('pagina-render', source));
  eventBus.on('pagerendered', ({ source }) => emet('pagina-render', source));
  eventBus.on('textlayerrendered', ({ source }) => emet('capa-text', source));
  eventBus.on('pagesinit', () => emet('pagines-a-punt'));
  eventBus.on('updatefindmatchescount', ({ matchesCount }) => compteCerca(matchesCount));
  eventBus.on('updatefindcontrolstate', ({ state, matchesCount }) => {
    compteCerca(matchesCount);
    if (state === v.FindState.NOT_FOUND) $('cerca-compte').textContent = T_('No trobat');
  });
  // els valors dels formularis marquen el document com a modificat
  eventBus.on('annotationlayerrendered', () => {});
  iniciaMa(); iniciaRoda(); iniciaGir(); iniciaReajust(); iniciaPresentacio();
  motorFet();
}

// pdf.js demana un objecte de traduccions per als seus textos interns: no en mostrem cap.
function l10nBuit() {
  return {
    getLanguage: () => 'ca', getDirection: () => 'ltr',
    get: async (ids) => (Array.isArray(ids) ? ids.map(() => '') : ''),
    translate: async () => {}, translateOnce: async () => {}, pause() {}, resume() {}, destroy() {},
  };
}

/** Obre bytes amb pdf.js; demana la contrasenya si cal. Retorna {pdf, contrasenya} o null. */
export async function carregaPdf(bytes, contrasenya) {
  await motorLlest;
  let usada = contrasenya || null;
  const tasca = E.pdfjs.getDocument({ data: bytes.slice(), password: contrasenya || undefined, ...OPCIONS_DOC() });
  let cancel = false;
  tasca.onPassword = async (posa, motiu) => {
    const pw = await demanaContrasenya(motiu === E.pdfjs.PasswordResponses.INCORRECT_PASSWORD);
    if (pw == null) { cancel = true; tasca.destroy(); return; }
    usada = pw; posa(pw);
  };
  try {
    const pdf = await tasca.promise;
    return { pdf, contrasenya: usada };
  } catch (e) {
    if (cancel) return null;
    throw e;
  }
}

async function demanaContrasenya(incorrecta) {
  const v = await dialeg({
    titol: T_('Document protegit'),
    html: `<p>${T_('Aquest PDF té contrasenya. Escriu-la per obrir-lo.')}</p>
      ${incorrecta ? `<p class="err">${T_('La contrasenya no és correcta.')}</p>` : ''}
      <label class="camp"><span>${T_('Contrasenya')}</span><input type="password" id="pw-obre" autocomplete="current-password"></label>`,
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('Obre'), valor: 'ok', primari: true }],
    enObrir: (cos) => { const i = cos.querySelector('#pw-obre'); i.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); $('dlg-accions').lastElementChild.click(); } }; },
  });
  return v === 'ok' ? document.getElementById('pw-obre').value : null;
}

/** Mostra un pdf ja carregat. conserva = {pagina, escala, rotacio} per a les recàrregues. */
export async function mostra(pdf, conserva) {
  const { viewer, linkService } = E;
  viewer.setDocument(pdf);
  linkService.setDocument(pdf, null);
  E.findController.setDocument?.(pdf);
  await new Promise((r) => { const f = () => { E.eventBus.off('pagesinit', f); r(); }; E.eventBus.on('pagesinit', f); });
  if (conserva) {
    viewer.pagesRotation = conserva.rotacio || 0;
    viewer.currentScaleValue = conserva.escala || 'auto';
    if (conserva.pagina) viewer.currentPageNumber = Math.min(conserva.pagina, pdf.numPages);
  } else {
    viewer.currentScaleValue = llegeix('zoom', 'auto');
  }
  $('pag-total').textContent = '/ ' + pdf.numPages;
  actualitzaPagina(viewer.currentPageNumber);
}

export function estatVista() {
  const v = E.viewer;
  return { pagina: v.currentPageNumber, escala: v.currentScaleValue, rotacio: v.pagesRotation };
}

// ---------- navegació ----------
function actualitzaPagina(n) {
  const i = $('pag-num'); if (document.activeElement !== i) i.value = n;
  $('b-pag-ant').disabled = n <= 1;
  $('b-pag-seg').disabled = n >= (E.viewer.pagesCount || 1);
}
export function vesA(n) {
  const v = E.viewer; if (!v.pagesCount) return;
  v.currentPageNumber = Math.max(1, Math.min(v.pagesCount, n | 0));
}
export const anterior = () => passa(-1);
export const seguent = () => passa(1);

// ---------- zoom ----------
/** En girar el mòbil, canviar la finestra o obrir el panell, els zooms «Automàtic», «Amplada» i «Pàgina sencera» es tornen a ajustar. */
function iniciaReajust() {
  let w = 0, h = 0, t = 0;
  new ResizeObserver(([{ contentRect: r }]) => {
    if (!r.width || (r.width === w && r.height === h)) return;
    w = r.width; h = r.height;
    clearTimeout(t); t = setTimeout(() => {
      const v = E.viewer, s = v?.currentScaleValue;
      if (E.doc && v.pagesCount && !enPresentacio() && ['auto', 'page-width', 'page-fit'].includes(s)) { const n = v.currentPageNumber; v.currentScaleValue = s; v.currentPageNumber = n; }
    }, 120);
  }).observe($('contenidor'));
}
function actualitzaZoom(escala, preset) {
  const s = $('zoom-sel');
  const pers = $('zoom-personal');
  const val = preset && preset !== 'custom' ? String(preset) : String(+escala.toFixed(2));
  if ([...s.options].some((o) => o.value === val && o !== pers)) { s.value = val; pers.hidden = true; } else {
    pers.hidden = false; pers.value = 'personal'; pers.textContent = Math.round(escala * 100) + ' %'; s.value = 'personal';
  }
  if (preset && preset !== 'custom') desa('zoom', preset);
  emet('escala', escala);
}
export function posaZoom(v) {
  if (v === 'personal') return;
  E.viewer.currentScaleValue = v;
}
export const amplia = () => E.viewer.increaseScale();
export const redueix = () => E.viewer.decreaseScale();

function iniciaRoda() {
  const c = $('contenidor');
  let acum = 0; let t = 0;
  c.addEventListener('wheel', (e) => {
    if (!(e.ctrlKey || e.metaKey) || !E.doc) return;
    e.preventDefault();
    acum += e.deltaY;
    clearTimeout(t);
    t = setTimeout(() => { acum = 0; }, 120);
    if (Math.abs(acum) < 40) return;
    const pas = acum < 0 ? 1 : -1; acum = 0;
    const origin = [e.clientX, e.clientY];
    try { E.viewer.updateScale({ steps: pas, origin, drawingDelay: 300 }); } catch { pas > 0 ? amplia() : redueix(); }
  }, { passive: false });
  iniciaPessic();
}

// ---------- zoom amb dos dits (pessic) ----------
// Mentre es pessiga, la vista s'escala amb CSS (fluid); en deixar anar, pdf.js torna a dibuixar a la mida nova
// i el punt que hi havia sota els dits es queda al mateix lloc.
function iniciaPessic() {
  const c = $('contenidor'); const v = $('visor-pdf');
  let p = null;
  const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const mig = (t) => [(t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2];
  c.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 2 || !E.doc || enPresentacio()) return;
    window.dispatchEvent(new Event('pointercancel')); // atura un traç de llapis que hagi començat el primer dit
    const r = c.getBoundingClientRect(); const [mx, my] = mig(e.touches);
    p = { d0: dist(e.touches), m0: [mx, my], r, s0: E.viewer.currentScale, ratio: 1, m: [mx, my],
      ox: mx - r.left + c.scrollLeft, oy: my - r.top + c.scrollTop };
    v.style.transformOrigin = `${p.ox}px ${p.oy}px`;
    v.style.willChange = 'transform';
  }, { passive: true, capture: true });
  c.addEventListener('touchmove', (e) => {
    if (!p || e.touches.length !== 2) return;
    e.preventDefault();
    const s = Math.min(10, Math.max(0.25, p.s0 * dist(e.touches) / p.d0));
    p.ratio = s / p.s0; p.m = mig(e.touches);
    v.style.transform = `translate(${p.m[0] - p.m0[0]}px, ${p.m[1] - p.m0[1]}px) scale(${p.ratio})`;
  }, { passive: false, capture: true });
  const acaba = () => {
    if (!p) return;
    const q = p; p = null;
    v.style.transform = ''; v.style.transformOrigin = ''; v.style.willChange = '';
    if (Math.abs(q.ratio - 1) < 0.02) return;
    E.viewer.currentScale = q.s0 * q.ratio;
    requestAnimationFrame(() => {
      c.scrollLeft = q.ox * q.ratio - (q.m[0] - q.r.left);
      c.scrollTop = q.oy * q.ratio - (q.m[1] - q.r.top);
    });
  };
  c.addEventListener('touchend', (e) => { if (e.touches.length < 2) acaba(); }, { capture: true });
  c.addEventListener('touchcancel', acaba, { capture: true });
}

// ---------- vistes ----------
export function posaVista(nom) {
  const v = E.viewer; const M = E.viewerMod;
  if (nom === 'pagina') { v.spreadMode = M.SpreadMode.NONE; v.scrollMode = M.ScrollMode.PAGE; }
  else if (nom === 'doble') { v.scrollMode = M.ScrollMode.VERTICAL; v.spreadMode = M.SpreadMode.ODD; }
  else { v.spreadMode = M.SpreadMode.NONE; v.scrollMode = M.ScrollMode.VERTICAL; nom = 'continu'; }
  document.querySelectorAll('[data-vista]').forEach((b) => b.classList.toggle('activa', b.dataset.vista === nom));
  desa('vista', nom);
}
export function giraVista() { E.viewer.pagesRotation = (E.viewer.pagesRotation + 90) % 360; }

const TEMES = ['normal', 'sepia', 'nit'];
export function posaTema(t) {
  E.tema = TEMES.includes(t) ? t : 'normal';
  const vis = $('visor');
  vis.classList.remove('tema-sepia', 'tema-nit');
  if (E.tema !== 'normal') vis.classList.add('tema-' + E.tema);
  $('tema-nom').textContent = { normal: T_('Normal'), sepia: T_('Sèpia'), nit: T_('Nit') }[E.tema];
  desa('tema', E.tema);
}
export const seguentTema = () => posaTema(TEMES[(TEMES.indexOf(E.tema) + 1) % TEMES.length]);

// ---------- eina mà ----------
function iniciaMa() {
  const c = $('contenidor');
  let ini = null;
  c.addEventListener('pointerdown', (e) => {
    if (E.eina !== 'ma' || e.button !== 0) return;
    ini = { x: e.clientX, y: e.clientY, l: c.scrollLeft, t: c.scrollTop };
    c.classList.add('arrossegant'); c.setPointerCapture(e.pointerId); e.preventDefault();
  });
  c.addEventListener('pointermove', (e) => {
    if (!ini) return;
    c.scrollLeft = ini.l - (e.clientX - ini.x); c.scrollTop = ini.t - (e.clientY - ini.y);
  });
  const fi = () => { ini = null; c.classList.remove('arrossegant'); };
  c.addEventListener('pointerup', fi); c.addEventListener('pointercancel', fi);
}

// ---------- cerca ----------
export function cerca(tipus = '', enrere = false) {
  const q = $('cerca-text').value;
  E.eventBus.dispatch('find', {
    source: null, type: tipus, query: q, caseSensitive: $('cerca-maj').checked, entireWord: $('cerca-paraula').checked,
    highlightAll: true, findPrevious: enrere, matchDiacritics: $('cerca-accents').checked,
  });
  if (!q) $('cerca-compte').textContent = '';
}
function compteCerca(m) {
  if (!m) return;
  $('cerca-compte').textContent = m.total ? T_('{a} de {b}', { a: m.current || 0, b: m.total }) : ($('cerca-text').value ? T_('No trobat') : '');
}
export function tancaCerca() {
  $('barra-cerca').hidden = true;
  E.eventBus?.dispatch('findbarclose', { source: null });
  $('cerca-compte').textContent = '';
}

// ---------- presentació ----------
let abansPres = null;
export async function presenta() {
  if (!E.doc) return;
  const v = E.viewer; const M = E.viewerMod;
  abansPres = { ...estatVista(), scroll: v.scrollMode, spread: v.spreadMode };
  $('visor').classList.add('presentacio');
  try { await $('visor').requestFullscreen?.(); } catch { /* sense pantalla completa */ }
  v.spreadMode = M.SpreadMode.NONE; v.scrollMode = M.ScrollMode.PAGE;
  await espera(150);
  v.currentScaleValue = 'page-fit';
  avis(T_('Presentació: fletxes o clic per avançar, Esc per sortir'), 2600);
}
export function surtPresentacio() {
  if (!$('visor').classList.contains('presentacio')) return;
  $('visor').classList.remove('presentacio');
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  const v = E.viewer;
  if (abansPres) { v.scrollMode = abansPres.scroll; v.spreadMode = abansPres.spread; v.currentScaleValue = abansPres.escala; abansPres = null; }
}
export const enPresentacio = () => $('visor').classList.contains('presentacio');
function iniciaPresentacio() {
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && enPresentacio()) surtPresentacio(); });
  $('contenidor').addEventListener('click', (e) => {
    if (!enPresentacio() || e.target.closest('a, .annotationLayer section')) return;
    const r = $('contenidor').getBoundingClientRect();
    if (e.clientX - r.left < r.width / 3) anterior(); else seguent();
  });
  window.addEventListener('resize', () => { if (enPresentacio()) E.viewer.currentScaleValue = 'page-fit'; });
}

// ---------- llegir en veu alta ----------
const veu = { actiu: false, pausa: false, pagina: 0 };
const VEU_LLENGUA = { ca: 'ca-ES', es: 'es-ES', fr: 'fr-FR', en: 'en-GB' };
export async function llegeixVeu() {
  if (!('speechSynthesis' in window)) { avis(T_('Aquest aparell no pot llegir en veu alta.')); return; }
  if (veu.actiu) { aturaVeu(); return; }
  veu.actiu = true; veu.pausa = false; veu.pagina = E.viewer.currentPageNumber;
  $('veu-control').hidden = false;
  parlaPagina();
}
async function parlaPagina() {
  if (!veu.actiu || !E.doc) return;
  const n = veu.pagina;
  if (n > E.doc.pdf.numPages) { aturaVeu(); return; }
  $('veu-estat').textContent = T_('Pàgina {n}', { n });
  E.viewer.currentPageNumber = n;
  const p = await E.doc.pdf.getPage(n);
  const tc = await p.getTextContent();
  const text = tc.items.map((i) => i.str + (i.hasEOL ? '\n' : ' ')).join('').replace(/\s+/g, ' ').trim();
  if (!veu.actiu) return;
  const trossos = text ? text.match(/[^.!?;:]{1,220}[.!?;:]?|\S.{0,219}/g) || [text] : [];
  const parla = (i) => {
    if (!veu.actiu) return;
    if (i >= trossos.length) { veu.pagina++; parlaPagina(); return; }
    const u = new SpeechSynthesisUtterance(trossos[i]);
    const ll = llenguaDoc || VEU_LLENGUA[window.I18N?.llengua] || 'ca-ES';
    u.lang = ll;
    const v = speechSynthesis.getVoices().find((x) => x.lang.replace('_', '-').toLowerCase().startsWith(ll.slice(0, 2)));
    if (v) u.voice = v;
    u.rate = llegeix('veuVelocitat', 1);
    u.onend = () => parla(i + 1);
    u.onerror = () => parla(i + 1);
    speechSynthesis.speak(u);
  };
  parla(0);
}
let llenguaDoc = null;
export function posaLlenguaDoc(l) { llenguaDoc = l || null; }
export function pausaVeu() {
  if (!veu.actiu) return;
  if (veu.pausa) { speechSynthesis.resume(); veu.pausa = false; } else { speechSynthesis.pause(); veu.pausa = true; }
  $('veu-pausa').querySelector('use').setAttribute('href', veu.pausa ? '#i-veu' : '#i-pausa');
}
export function aturaVeu() {
  veu.actiu = false; veu.pausa = false;
  try { speechSynthesis.cancel(); } catch { /* res */ }
  $('veu-control').hidden = true;
  $('veu-pausa').querySelector('use').setAttribute('href', '#i-pausa');
}

// ---------- renderitzar pàgines (miniatures, impressió, exportació) ----------
/** Dibuixa la pàgina i (base 0) de pdf en un canvas d'amplada `amplada` px (o amb `escala`). */
export async function renderitza(pdf, i, { amplada, escala, rotacio = 0, fons = '#ffffff', formularis = false } = {}) {
  const p = await pdf.getPage(i + 1);
  const rot = (p.rotate + rotacio) % 360;
  const vp1 = p.getViewport({ scale: 1, rotation: rot });
  const s = escala || amplada / vp1.width;
  const vp = p.getViewport({ scale: s, rotation: rot });
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.floor(vp.width)); c.height = Math.max(1, Math.floor(vp.height));
  const ctx = c.getContext('2d');
  ctx.fillStyle = fons; ctx.fillRect(0, 0, c.width, c.height);
  await p.render({ canvasContext: ctx, canvas: c, viewport: vp, annotationMode: formularis ? E.pdfjs.AnnotationMode.ENABLE_STORAGE : E.pdfjs.AnnotationMode.ENABLE }).promise;
  p.cleanup();
  return c;
}

// ---------- impressió ----------
export async function imprimeix(bytesFinals) {
  progres.obre(T_('Preparant la impressió…'));
  const cont = $('imprimir'); cont.innerHTML = '';
  let pdf = null;
  try {
    const r = await carregaPdf(bytesFinals, E.doc?.contrasenya);
    if (!r) { progres.tanca(); return; }
    pdf = r.pdf;
    const n = pdf.numPages;
    const urls = [];
    for (let i = 0; i < n; i++) {
      progres.posa(i / n, T_('Pàgina {a} de {b}', { a: i + 1, b: n }));
      const c = await renderitza(pdf, i, { escala: 150 / 72 });
      const blob = await new Promise((r2) => c.toBlob(r2, 'image/jpeg', 0.92));
      const u = URL.createObjectURL(blob); urls.push(u);
      const img = new Image(); img.src = u; cont.appendChild(img);
    }
    await Promise.all([...cont.querySelectorAll('img')].map((im) => im.decode().catch(() => {})));
    progres.tanca();
    await espera(50);
    window.print();
    setTimeout(() => { cont.innerHTML = ''; urls.forEach((u) => URL.revokeObjectURL(u)); }, 2000);
  } catch (e) {
    progres.tanca();
    avis(T_("No s'ha pogut imprimir: {e}", { e: e.message || e }));
  } finally { destrueix(pdf); }
}

export function infoEsc(s) { return esc(s); }
