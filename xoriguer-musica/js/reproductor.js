// Xoriguer Música — motor de reproducció: cua, aleatori, repetició, fosa entre cançons, equalitzador,
// velocitat, temporitzador per dormir, estadístiques i controls del sistema (mediaSession / notificació d'Android).
// Dos elements <audio>: l'un sona i l'altre entra durant la fosa entre cançons.
import { llegeix, desa, T_ } from './util.js';
import * as PL from './plataforma.js';

const ESDEV = {};
export const on = (e, cb) => (ESDEV[e] ||= []).push(cb);
const emet = (e, ...a) => (ESDEV[e] || []).forEach((cb) => { try { cb(...a); } catch (err) { console.error(err); } });

const elA = document.getElementById('audio-a');
const elB = document.getElementById('audio-b');
let el = elA;                       // el que sona
const altre = () => (el === elA ? elB : elA);

export const R = {
  cua: [],              // [{k, u}] en l'ordre de reproducció
  original: null,       // l'ordre d'abans d'activar l'aleatori
  pos: -1,
  aleatori: false,
  repeteix: 'no',       // 'no' | 'tot' | 'una'
  volum: 1,
  mut: false,
  velocitat: 1,
  de: '',               // d'on ve la cua (text: «Àlbum X»...)
  cerca: () => null,    // k -> cançó (la posa app.js)
};
let uid = 0;
const nou = (k) => ({ k, u: ++uid });
const op = () => llegeix('opcions', {});

// ---------------- registre (per saber per què canvia de cançó; es veu a Opcions) ----------------
const REG = [];
try { REG.push(...JSON.parse(localStorage.getItem('xm.registre') || '[]')); } catch { /* res */ }
let desaRegT = 0;
export function registra(que, extra = '') {
  const c = actual();
  const e = elActiu();
  const d = e && isFinite(e.duration) ? e.duration : 0;
  REG.push([Date.now(), que, e ? +(e.currentTime || 0).toFixed(1) : 0, +d.toFixed(1), c ? +(c.durada || 0).toFixed(1) : 0, c ? c.titol : '', String(extra || ''), document.hidden ? 1 : 0]);
  while (REG.length > 300) REG.shift();
  clearTimeout(desaRegT);
  desaRegT = setTimeout(() => { try { localStorage.setItem('xm.registre', JSON.stringify(REG)); } catch { /* res */ } }, 800);
}
export const registre = () => REG.slice();
const elActiu = () => el;

export const actual = () => (R.pos >= 0 && R.cua[R.pos] ? R.cerca(R.cua[R.pos].k) : null);
export const sona = () => !el.paused && !!el.src;
export const posicio = () => el.currentTime || 0;
export const totalTemps = () => (isFinite(el.duration) && el.duration > 0 ? el.duration : actual()?.durada || 0);

// ---------------- volum ----------------
let factorFosa = 1, abaixat = false, fosaSon = 1;
function volumDe(f = 1) { return Math.max(0, Math.min(1, (R.mut ? 0 : R.volum) * (abaixat ? 0.25 : 1) * fosaSon * f)); }
function aplicaVolum() {
  if (creuant) return;
  el.volume = volumDe(factorFosa);
}
export function posaVolum(v) { R.volum = Math.max(0, Math.min(1, v)); R.mut = false; aplicaVolum(); desaPref(); emet('volum'); }
export function alternaMut() { R.mut = !R.mut; aplicaVolum(); desaPref(); emet('volum'); }

// ---------------- equalitzador (Web Audio, es crea només quan cal) ----------------
export const BANDES = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
export const PRESETS = {
  'Pla': [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  'Greus': [6, 5, 4, 2, 0, 0, 0, 0, 0, 0],
  'Aguts': [0, 0, 0, 0, 0, 1, 2, 4, 5, 6],
  'Veu': [-2, -1, 0, 2, 4, 4, 3, 1, 0, -1],
  'Rock': [5, 4, 3, 1, -1, -1, 1, 3, 4, 5],
  'Pop': [-1, 1, 3, 4, 3, 0, -1, -1, 1, 2],
  'Jazz': [3, 2, 1, 2, -1, -1, 0, 1, 2, 3],
  'Clàssica': [4, 3, 2, 1, -1, -1, 0, 2, 3, 4],
  'Electrònica': [5, 4, 1, 0, -2, 2, 1, 1, 4, 5],
  'Hip-hop': [5, 4, 1, 3, -1, -1, 1, -1, 2, 3],
  'Acústica': [4, 3, 2, 1, 2, 2, 3, 3, 2, 1],
  'Nit': [-2, -1, 0, 0, 1, 1, 0, -2, -3, -4],
};
export const EQ = Object.assign({ actiu: false, preset: 'Pla', bandes: [...PRESETS['Pla']], preamp: 0, iguala: false, balanc: 0 }, llegeix('eq', {}));
let G = null;   // {ctx, fonts, pre, filtres, comp, pan, an}
function graf() {
  if (G) return G;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    const pre = ctx.createGain();
    const filtres = BANDES.map((f, i) => {
      const b = ctx.createBiquadFilter();
      b.type = i === 0 ? 'lowshelf' : i === BANDES.length - 1 ? 'highshelf' : 'peaking';
      b.frequency.value = f;
      b.Q.value = 1.1;
      return b;
    });
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -24; comp.knee.value = 20; comp.ratio.value = 4; comp.attack.value = 0.01; comp.release.value = 0.25;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
    const an = ctx.createAnalyser();
    an.fftSize = 256; an.smoothingTimeConstant = 0.8;
    const fonts = [ctx.createMediaElementSource(elA), ctx.createMediaElementSource(elB)];
    fonts.forEach((f) => f.connect(pre));
    let n = pre;
    for (const b of filtres) { n.connect(b); n = b; }
    G = { ctx, fonts, pre, filtres, comp, pan, an, final: n };
    connectaFinal();
    aplicaEQ();
    document.addEventListener('visibilitychange', () => { if (G.ctx.state === 'suspended' && sona()) G.ctx.resume(); });
  } catch (e) { console.warn('Web Audio', e); G = null; }
  return G;
}
function connectaFinal() {
  const { final, comp, pan, an, ctx } = G;
  try { final.disconnect(); comp.disconnect(); } catch { /* res */ }
  if (EQ.actiu && EQ.iguala) { final.connect(comp); comp.connect(pan); } else final.connect(pan);
  try { pan.disconnect(); } catch { /* res */ }
  pan.connect(an); an.connect(ctx.destination);
}
export function aplicaEQ() {
  desa('eq', EQ);
  if (!EQ.actiu && !G) return;
  const g = graf();
  if (!g) return;
  const t = g.ctx.currentTime;
  g.filtres.forEach((b, i) => b.gain.setTargetAtTime(EQ.actiu ? EQ.bandes[i] : 0, t, 0.03));
  g.pre.gain.setTargetAtTime(EQ.actiu ? Math.pow(10, EQ.preamp / 20) : 1, t, 0.03);
  if (g.pan.pan) g.pan.pan.setTargetAtTime(EQ.actiu ? EQ.balanc : 0, t, 0.03);
  connectaFinal();
  if (g.ctx.state === 'suspended') g.ctx.resume().catch(() => {});
}
/** Per al visualitzador: crea el graf si no hi és (només si es demana). */
export function analitzador(crea) {
  if (!G && crea) graf();
  if (G && G.ctx.state === 'suspended' && sona()) G.ctx.resume().catch(() => {});
  return G ? G.an : null;
}

// ---------------- cua ----------------
function barreja(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Reprodueix una llista de claus començant per `inici`. o.aleatori força l'aleatori. */
export function reprodueix(claus, inici = 0, o = {}) {
  if (!claus.length) return;
  if (o.aleatori !== undefined) R.aleatori = !!o.aleatori;
  const items = claus.map(nou);
  R.de = o.de || '';
  if (R.aleatori) {
    R.original = items.slice();
    const pri = o.atzar ? items.splice(Math.floor(Math.random() * items.length), 1)[0] : items.splice(inici, 1)[0];
    R.cua = [pri, ...barreja(items)];
    R.pos = 0;
  } else {
    R.original = null;
    R.cua = items;
    R.pos = Math.max(0, Math.min(inici, items.length - 1));
  }
  errorsSeguits = 0;
  registra('reprodueix', o.de || '');
  carrega(0, true);
  emet('cua');
  desaPref();
}

export function alternaAleatori() {
  R.aleatori = !R.aleatori;
  const act = R.cua[R.pos];
  if (R.aleatori) {
    R.original = R.cua.slice();
    const resta = R.cua.filter((x) => x !== act);
    R.cua = act ? [act, ...barreja(resta)] : barreja(resta);
    R.pos = act ? 0 : -1;
  } else if (R.original) {
    // torna a l'ordre original (amb el que s'hagi afegit a la cua al final)
    const vist = new Set(R.original);
    R.cua = [...R.original.filter((x) => R.cua.includes(x)), ...R.cua.filter((x) => !vist.has(x))];
    R.original = null;
    R.pos = act ? R.cua.indexOf(act) : -1;
  }
  emet('cua'); emet('mode'); desaEstat(); desaPref();
}
export function alternaRepeteix() {
  R.repeteix = R.repeteix === 'no' ? 'tot' : R.repeteix === 'tot' ? 'una' : 'no';
  emet('mode'); desaPref();
}

/** Afegeix després de la cançó que sona. */
export function afegeixSeguent(claus) {
  const items = claus.map(nou);
  if (R.pos < 0) { reprodueixItems(items); return; }
  R.cua.splice(R.pos + 1, 0, ...items);
  if (R.original) { const i = R.original.indexOf(R.cua[R.pos]); R.original.splice(i + 1, 0, ...items); }
  emet('cua'); desaEstat();
}
export function afegeixCua(claus) {
  const items = claus.map(nou);
  if (R.pos < 0) { reprodueixItems(items); return; }
  R.cua.push(...items);
  if (R.original) R.original.push(...items);
  emet('cua'); desaEstat();
}
function reprodueixItems(items) {
  R.cua = items; R.original = null; R.pos = 0; R.de = '';
  carrega(0, true); emet('cua');
}
export function treu(i) {
  const it = R.cua[i];
  if (!it) return;
  R.cua.splice(i, 1);
  if (R.original) R.original = R.original.filter((x) => x !== it);
  if (i < R.pos) R.pos--;
  else if (i === R.pos) {
    if (!R.cua.length) { atura(); R.pos = -1; }
    else { R.pos = Math.min(R.pos, R.cua.length - 1); carrega(0, sona()); }
  }
  emet('cua'); desaEstat();
}
export function mou(de, a) {
  if (de === a || !R.cua[de]) return;
  const act = R.cua[R.pos];
  const [it] = R.cua.splice(de, 1);
  R.cua.splice(a, 0, it);
  R.pos = R.cua.indexOf(act);
  emet('cua'); desaEstat();
}
export function buidaCua() {
  const act = R.cua[R.pos];
  R.cua = act ? [act] : [];
  R.original = null;
  R.pos = act ? 0 : -1;
  emet('cua'); desaEstat();
}
/** Treu de la cua aquestes claus (cançons eliminades o tretes). Si sonava una d'elles, passa a la següent. */
export function treuClaus(claus) {
  const fora = new Set(claus);
  const act = R.cua[R.pos];
  const sonava = act && fora.has(act.k);
  const eraSona = sona();
  let nouPos = R.pos;
  if (sonava) { let i = R.pos; while (i < R.cua.length && fora.has(R.cua[i].k)) i++; nouPos = i; }
  const seguentIt = R.cua[nouPos];
  R.cua = R.cua.filter((x) => !fora.has(x.k));
  if (R.original) R.original = R.original.filter((x) => !fora.has(x.k));
  if (!sonava) { R.pos = act ? R.cua.indexOf(act) : -1; emet('cua'); desaEstat(); return; }
  acabaFosa();
  marcaPausa(); el.pause(); el.removeAttribute('src'); el.load();
  R.pos = seguentIt ? R.cua.indexOf(seguentIt) : R.cua.length ? 0 : -1;
  if (R.pos >= 0) carrega(0, eraSona); else { emet('canco', null); emet('estat'); }
  emet('cua'); desaEstat();
}
/** Treu de la cua les cançons que ja no hi són (biblioteca nova). */
export function depura() {
  const act = R.cua[R.pos];
  R.cua = R.cua.filter((x) => R.cerca(x.k));
  if (R.original) R.original = R.original.filter((x) => R.cerca(x.k));
  R.pos = act ? R.cua.indexOf(act) : -1;
  if (R.pos < 0 && R.cua.length) R.pos = 0;
  emet('cua');
}
export function salta(i) {
  if (!R.cua[i]) return;
  registra('tria de la cua', i);
  R.pos = i;
  carrega(0, true);
}

function seguentPos(manual) {
  if (!R.cua.length) return -1;
  if (R.repeteix === 'una' && !manual) return R.pos;
  if (R.pos + 1 < R.cua.length) return R.pos + 1;
  if (R.repeteix === 'tot' || manual) return 0;
  return -1;
}
export function seguent(origen = 'boto') {
  registra('seguent', origen);
  const p = seguentPos(true);
  if (p < 0) return;
  R.pos = p;
  carrega(0, sona() || true);
}
export function anterior(origen = 'boto') {
  registra('anterior', origen);
  // per defecte va directament a la cançó anterior (com demanen els botons del cotxe);
  // amb l'opció «Anterior: primer torna al principi», si ja fa més de 3 s que sona, la torna a començar
  const reinicia = op().anteriorReinicia === true && posicio() > 3;
  if (reinicia || (R.pos <= 0 && R.repeteix !== 'tot')) { salt(0); return; }
  R.pos = R.pos > 0 ? R.pos - 1 : R.cua.length - 1;
  carrega(0, true);
}

// ---------------- càrrega i reproducció ----------------
let pausaPropia = 0;          // quan l'app (o la persona) ha pausat: la resta de pauses són del sistema
const marcaPausa = () => { pausaPropia = Date.now(); represaPendent = null; };
let errorsSeguits = 0, acumulat = 0, darrerT = 0, comptada = false, tPendent = 0, reintents = 0;
let creuant = null;   // {vell, fi}

function acabaFosa() {
  if (!creuant) return;
  const v = creuant.vell;
  creuant = null;
  v.pause();
  v.removeAttribute('src'); v.load();
  aplicaVolum();
}

function carrega(inici, play) {
  acabaFosa();
  const c = actual();
  if (!c) return;
  const s = PL.src(c);
  acumulat = 0; darrerT = 0; comptada = false; reintents = 0;
  tPendent = inici || 0;
  el.src = s;
  el.playbackRate = R.velocitat;
  el.preservesPitch = true;
  aplicaVolum();
  if (play) { intentaPlay(); asseguraQueSona(); }
  emet('canco', c);
  actualitzaSistema();
  desaEstat();
}

function intentaPlay() {
  if (G && G.ctx.state === 'suspended') G.ctx.resume().catch(() => {});
  const p = el.play();
  if (p && p.catch) p.catch((e) => { if (e.name !== 'AbortError') console.warn(e); });
}

/**
 * Amb l'app al darrere (launcher Full, cotxe, pantalla apagada) el WebView de vegades posa en pausa la cançó nova just quan
 * comença, sense que ningú ho demani: es comprova que soni de debò i, si no, es torna a engegar.
 */
let idAssegura = 0;
function asseguraQueSona() {
  const id = ++idAssegura, e = el, src = el.src, des = Date.now();
  for (const ms of [350, 1300, 3000, 6000]) {
    setTimeout(async () => {
      const cal = () => id === idAssegura && el === e && e.src === src && e.paused && !e.ended && !e.error && pausaPropia < des;
      if (!cal()) return;
      const m = await PL.modeAudio();
      if (!cal() || (m && (m.trucada || m.altres))) return;      // trucada o una altra app: ho decideix pausaExterna()
      registra('no arrencava → torna a engegar', ms);
      idRampa++; factorFosa = 1; aplicaVolum();
      intentaPlay();
    }, ms);
  }
}

export function play() {
  represaPendent = null;
  if (!actual()) { if (R.cua.length) { R.pos = Math.max(0, R.pos); carrega(tPendent, true); } return; }
  if (!el.src) { carrega(tPendent, true); return; }
  // amb la pantalla apagada (comandament del cotxe, auriculars) no hi ha animacions: sense suavitzat,
  // si no el volum es quedava a zero i semblava aturat
  if (op().fosaPausa !== false && !document.hidden) {
    factorFosa = 0; aplicaVolum();
    intentaPlay();
    rampa(1, 220);
  } else { idRampa++; factorFosa = 1; aplicaVolum(); intentaPlay(); }
}
export function pausa(origen = 'boto') {
  registra('pausa demanada', origen);
  marcaPausa();
  acabaFosa();
  if (el.paused) return;
  if (op().fosaPausa !== false && !document.hidden) rampa(0, 200, () => { marcaPausa(); el.pause(); });
  else el.pause();
}
export const alterna = () => (sona() ? pausa() : play());
export function atura() { marcaPausa(); acabaFosa(); el.pause(); try { el.currentTime = 0; } catch { /* res */ } emet('estat'); actualitzaSistema(); }
export function salt(t) {
  const d = totalTemps();
  t = Math.max(0, d ? Math.min(t, d - 0.25) : t);
  if (!el.src) { tPendent = t; emet('temps'); return; }
  acabaFosa();
  try { el.currentTime = t; } catch { /* res */ }
  darrerT = t;
  emet('temps');
  actualitzaSistema(true);
}
export function posaVelocitat(v) {
  R.velocitat = Math.round(Math.max(0.5, Math.min(2, v)) * 100) / 100;
  el.playbackRate = R.velocitat;
  emet('mode'); desaPref(); actualitzaSistema(true);
}

let idRampa = 0;
function rampa(fins, ms, despres) {
  const id = ++idRampa, ini = factorFosa, t0 = performance.now();
  const pas = () => {
    if (id !== idRampa) return;
    const k = Math.min(1, (performance.now() - t0) / ms);
    factorFosa = ini + (fins - ini) * k;
    aplicaVolum();
    if (k < 1 && !document.hidden) requestAnimationFrame(pas);
    else { idRampa++; factorFosa = fins; aplicaVolum(); despres?.(); if (fins === 0) { factorFosa = 1; } }
  };
  requestAnimationFrame(pas);
  // si la pantalla s'apaga a mig suavitzat, les animacions s'aturen: acaba'l igualment
  setTimeout(() => {
    if (id !== idRampa) return;
    idRampa++;
    factorFosa = fins; aplicaVolum(); despres?.(); if (fins === 0) factorFosa = 1;
  }, ms + 120);
}

function enAcabar() {
  registra('acabada');
  if (son.alFinal) { son.alFinal = false; emet('son'); marcaPausa(); el.pause(); try { el.currentTime = 0; } catch { /* res */ } emet('estat'); return; }
  const p = seguentPos(false);
  if (p < 0) {
    // final de la cua
    try { el.currentTime = 0; } catch { /* res */ }
    marcaPausa();
    el.pause();
    emet('estat'); actualitzaSistema();
    return;
  }
  R.pos = p;
  carrega(0, true);
}

function tornaACarregar(c, t) {
  tPendent = Math.max(0, t - 0.5);
  el.src = PL.src(c);
  el.playbackRate = R.velocitat;
  aplicaVolum();
  intentaPlay();
}

function iniciaFosaSiCal(e) {
  const segons = +op().fosa || 0;
  if (!segons || creuant || e !== el || el.paused || son.alFinal || R.repeteix === 'una') return;
  // la durada de les etiquetes / MediaStore és més fiable que la que estima el navegador (MP3 VBR)
  // agafa la durada més llarga (etiquetes/MediaStore o navegador): si una s'equivoca, mai no talla la cançó a mitges
  const cAra = actual();
  const d = Math.max(cAra && cAra.durada > 0 ? cAra.durada : 0, isFinite(el.duration) ? el.duration : 0);
  if (!d || d < segons * 3) return;
  if (d - el.currentTime > segons) return;
  const p = seguentPos(false);
  if (p < 0) return;
  const c = R.cerca(R.cua[p].k);
  if (!c) return;
  // l'antic s'apaga, el nou entra a l'altre element
  registra('fosa', segons + ' s');
  const vell = el;
  el = altre();
  R.pos = p;
  acumulat = 0; darrerT = 0; comptada = false; tPendent = 0; reintents = 0;
  creuant = { vell, fi: d, segons };
  el.src = PL.src(c);
  el.playbackRate = R.velocitat;
  el.volume = 0;
  intentaPlay();
  asseguraQueSona();
  emet('canco', c);
  actualitzaSistema();
  desaEstat();
}
function passaFosa(vell) {
  if (!creuant || creuant.vell !== vell) return;
  const resta = Math.max(0, creuant.fi - vell.currentTime);
  const k = Math.min(1, resta / creuant.segons);
  vell.volume = volumDe(k);
  el.volume = volumDe(1 - k);
  if (resta <= 0.05) acabaFosa();
}

for (const a of [elA, elB]) {
  a.addEventListener('loadedmetadata', () => {
    if (a !== el) return;
    if (tPendent) { try { a.currentTime = tPendent; } catch { /* res */ } tPendent = 0; }
    emet('temps'); actualitzaSistema(true);
  });
  a.addEventListener('timeupdate', () => {
    if (creuant && a === creuant.vell) { passaFosa(a); return; }
    if (a !== el) return;
    const t = a.currentTime;
    const dt = t - darrerT;
    if (dt > 0 && dt < 2) acumulat += dt;
    darrerT = t;
    const d = totalTemps();
    if (!comptada && (acumulat >= 240 || (d && acumulat >= Math.min(30, d * 0.5)))) {
      comptada = true;
      const c = actual();
      if (c) emet('escoltada', c);
    }
    controlaSon();
    iniciaFosaSiCal(a);
    emet('temps');
    if (Date.now() - darrerDesat > 5000) desaEstat();
  });
  a.addEventListener('play', () => { if (a === el) { errorsSeguits = 0; emet('estat'); actualitzaSistema(true); } });
  a.addEventListener('pause', () => {
    if (a !== el) return;
    if (!a.ended && Date.now() - pausaPropia > 1500 && a.getAttribute('src')) pausaExterna();
    emet('estat'); actualitzaSistema(true); desaEstat();
  });
  a.addEventListener('stalled', () => { if (a === el && !a.paused) registra('aturada de dades'); });
  a.addEventListener('ended', () => {
    if (creuant && a === creuant.vell) { acabaFosa(); return; }
    if (a !== el) return;
    // s'ha acabat abans d'hora (la lectura del fitxer s'ha tallat): torna a carregar-la al mateix punt
    const c = actual();
    const t = a.currentTime;
    const dRef = Math.max(c && c.durada > 0 ? c.durada : 0, isFinite(a.duration) ? a.duration : 0);
    if (c && dRef > 20 && t > 1 && t < dRef - 4 && t < dRef * 0.97 && reintents < 4) {
      reintents++;
      registra('final abans d’hora → torna a carregar', reintents);
      console.warn('Final abans d’hora a', t, 'de', c.durada, '— es torna a carregar');
      tornaACarregar(c, t);
      return;
    }
    enAcabar();
  });
  a.addEventListener('error', () => {
    if (a !== el || !a.getAttribute('src')) return;
    const c = actual();
    const codi = a.error ? a.error.code + ' ' + (a.error.message || '') : '?';
    // error de lectura (a l'inici o a mitja cançó): no saltis, torna-la a carregar on era
    if (c && reintents < 4) {
      reintents++;
      registra('error → torna a carregar', codi);
      console.warn('Error a mitja cançó a', darrerT, '— es torna a carregar');
      tornaACarregar(c, darrerT);
      return;
    }
    registra('error → següent', codi);
    emet('error', c);
    errorsSeguits++;
    if (errorsSeguits < Math.min(R.cua.length, 8) && seguentPos(true) >= 0 && R.cua.length > 1) {
      R.pos = seguentPos(true);
      carrega(0, true);
    } else { emet('estat'); }
  });
}

// ---------------- pauses que no ha demanat ningú (el sistema ha aturat l'àudio de l'app) ----------------
let represaPendent = null;
const represes = [];
async function pausaExterna() {
  registra('pausa del sistema');
  const marca = {};
  represaPendent = marca;
  // no més de 3 represes en 2 minuts: si el sistema la torna a aturar, ho deixem estar
  const ara = Date.now();
  while (represes.length && ara - represes[0] > 120000) represes.shift();
  if (represes.length >= 3) { registra('no es reprèn (massa pauses seguides)'); return; }
  const inici = Date.now();
  await new Promise((r) => setTimeout(r, 1500));
  // espera que acabi la trucada (fins a 1 h); si sona música d'una altra app, no la trepitgem
  for (;;) {
    if (represaPendent !== marca || !el.paused) return;
    const m = await PL.modeAudio();
    if (PL.NATIU && !m) { registra('no es reprèn (APK antiga: no sap si hi ha trucada)'); return; }
    // el so de la mateixa app queda obert uns 10 s després d'una pausa i també compta com a «música activa»: espera que es tanqui
    if (m && m.musicaActiva) {
      if (m.altres || m.altres === undefined || Date.now() - inici > 14000) { registra('no es reprèn (sona una altra app)'); return; }
      await new Promise((r) => setTimeout(r, 1000));
      continue;
    }
    if (!m || !m.trucada) break;
    if (Date.now() - inici > 3600000) return;
    await new Promise((r) => setTimeout(r, 3000));
  }
  if (represaPendent !== marca || !el.paused || !actual()) return;
  represes.push(Date.now());
  registra('es reprèn sola');
  represaPendent = null;
  idRampa++; factorFosa = 1; aplicaVolum();
  intentaPlay();
}

let vigT = -1, vigDes = 0, progresDes = 0;
setInterval(() => {
  const c = actual();
  if (PL.NATIU && c && darrerSona !== null && darrerSona !== sona()) actualitzaSistema(true);      // per si se n'ha perdut algun avís
  if (!c || el.paused || creuant || !el.getAttribute('src')) { vigT = -1; return; }
  const t = el.currentTime;
  if (t !== vigT) {
    vigT = t; vigDes = Date.now();
    if (!progresDes) progresDes = Date.now();
    if (reintents && Date.now() - progresDes > 30000) { reintents = 0; progresDes = Date.now(); }
    return;
  }
  progresDes = 0;
  if (Date.now() - vigDes > 10000 && reintents < 4) {
    reintents++;
    registra('encallada → torna a carregar', t.toFixed(1));
    vigDes = Date.now();
    tornaACarregar(c, t);
  }
}, 2000);

// ---------------- temporitzador per dormir ----------------
export const son = { fi: 0, alFinal: false, minuts: 0 };
export function posaSon(min) {
  son.alFinal = min === 'final';
  son.fi = typeof min === 'number' && min > 0 ? Date.now() + min * 60000 : 0;
  son.minuts = typeof min === 'number' ? min : 0;
  fosaSon = 1; aplicaVolum();
  emet('son');
}
export const restaSon = () => (son.fi ? Math.max(0, son.fi - Date.now()) / 1000 : 0);
function controlaSon() {
  if (!son.fi) return;
  const r = restaSon();
  if (r <= 0) {
    son.fi = 0; fosaSon = 1;
    marcaPausa(); el.pause(); aplicaVolum();
    emet('son'); emet('estat');
    return;
  }
  const f = r < 30 ? r / 30 : 1;     // s'apaga a poc a poc els últims 30 s
  if (f !== fosaSon) { fosaSon = f; aplicaVolum(); }
}

// ---------------- controls del sistema ----------------
let darrerSis = 0, darrerSona = null;     // darrerSona: el que sap el sistema (sona o no)
function actualitzaSistema(nomesEstat) {
  const c = actual();
  const ms = navigator.mediaSession;
  if (ms && !PL.NATIU) {
    try {
      if (!nomesEstat && c) {
        const art = PL.caratula(c, 512);
        ms.metadata = new MediaMetadata({ title: c.titol, artist: c.artista || '', album: c.album || '' });
        // els controls del sistema només accepten http/https/data/blob: la caràtula es passa com a data:
        if (art) {
          fetch(art).then((r) => (r.ok ? r.blob() : null)).then((b) => b && new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(b); }))
            .then((d) => { if (d && actual() === c) ms.metadata = new MediaMetadata({ title: c.titol, artist: c.artista || '', album: c.album || '', artwork: [{ src: d, sizes: '512x512' }] }); })
            .catch(() => {});
        }
      }
      ms.playbackState = !c ? 'none' : sona() ? 'playing' : 'paused';
      const d = totalTemps();
      if (d && isFinite(d)) ms.setPositionState({ duration: d, position: Math.min(posicio(), d), playbackRate: R.velocitat });
    } catch { /* res */ }
  }
  if (PL.NATIU && c) {
    // a Android: la notificació (només quan canvia alguna cosa, no a cada segon)
    // un canvi de pausa a sonar s'envia sempre: si no, el sistema es pensa que està en pausa (barra aturada i el botó no pausa)
    if (nomesEstat && Date.now() - darrerSis < 300 && sona() && darrerSona === true) return;
    darrerSis = Date.now();
    darrerSona = sona();
    PL.estatNatiu(c, { reproduint: sona(), posicio: posicio(), durada: totalTemps(), velocitat: R.velocitat });
  }
  PL.ESC?.barra({ reproduint: sona() });
}
if (navigator.mediaSession && !PL.NATIU) {
  const ms = navigator.mediaSession;
  const h = { play, pause: () => pausa('tecla'), previoustrack: () => anterior('tecla'), nexttrack: () => seguent('tecla'), stop: () => pausa('tecla'),
    seekto: (e) => salt(e.seekTime), seekbackward: (e) => salt(posicio() - (e.seekOffset || 10)), seekforward: (e) => salt(posicio() + (e.seekOffset || 10)) };
  for (const [k, f] of Object.entries(h)) { try { ms.setActionHandler(k, f); } catch { /* res */ } }
}
let darreraAccio = '', horaAccio = 0;
PL.onAccioNatiu((a, v) => {
  // alguns cotxes i auriculars envien el mateix botó dues vegades seguides: només en compta una
  const ara = Date.now();
  if ((a === 'seguent' || a === 'anterior') && a === darreraAccio && ara - horaAccio < 400) return;
  // alguns cotxes envien «avança / retrocedeix» en lloc de «següent / anterior»: també canvia de cançó
  // (mantenir-lo premut n'envia molts seguits: només un cada 1,2 s)
  if (a === 'avanca') {
    if (darreraAccio === 'avanca' && ara - horaAccio < 1200) return;
    darreraAccio = a; horaAccio = ara;
    registra('ordre del sistema: avanca', v);
    if (v > 0) seguent('sistema'); else anterior('sistema');
    return;
  }
  darreraAccio = a; horaAccio = ara;
  if (a !== 'abaixa') registra('ordre del sistema: ' + a, v || '');
  if (a === 'cua') { salta(R.cua.findIndex((x) => x.u === v)); return; }
  if (a === 'play') play();
  else if (a === 'pausa') pausa(v === 1 ? 'auriculars o Bluetooth desconnectats' : 'sistema');
  else if (a === 'seguent') seguent('sistema');
  else if (a === 'anterior') anterior('sistema');
  else if (a === 'posicio') salt(v);
  else if (a === 'avanca') salt(posicio() + v);
  else if (a === 'abaixa') { abaixat = !!v; aplicaVolum(); }
  else if (a === 'tancat') { /* han tret la notificació */ }
});

/** Passa al sistema la cançó d'ara i les 40 següents. */
let tCua = 0;
function enviaCua() {
  clearTimeout(tCua);
  tCua = setTimeout(() => {
    const l = R.pos < 0 ? [] : R.cua.slice(R.pos, R.pos + 41);
    PL.cuaNativa(l.length ? l[0].u : -1, l.map((x) => { const c = R.cerca(x.k); return { u: x.u, titol: c?.titol || '', artista: c?.artista || '' }; }));
  }, 60);
}
if (PL.NATIU) { on('cua', enviaCua); on('canco', enviaCua); }

// ---------------- desar ----------------
let darrerDesat = 0;
export function desaEstat() {
  darrerDesat = Date.now();
  const persistent = (x) => !R.cerca(x.k)?.web;
  const cua = R.cua.filter(persistent);
  desa('estat', {
    cua: cua.map((x) => x.k),
    original: R.original ? R.original.filter(persistent).map((x) => cua.indexOf(x)).filter((i) => i >= 0) : null,
    pos: Math.max(0, cua.indexOf(R.cua[R.pos])),
    t: posicio() || tPendent || 0,
    de: R.de,
  });
}
function desaPref() {
  desa('pref', { aleatori: R.aleatori, repeteix: R.repeteix, volum: R.volum, mut: R.mut, velocitat: R.velocitat });
}
/** A l'arrencada: recupera la cua i la posició (sense començar a sonar). */
export function recupera() {
  const p = llegeix('pref', {});
  R.aleatori = !!p.aleatori; R.repeteix = p.repeteix || 'no'; R.volum = p.volum ?? 1; R.mut = !!p.mut; R.velocitat = p.velocitat || 1;
  const e = llegeix('estat', null);
  if (e && e.cua && e.cua.length) {
    const items = e.cua.map(nou);
    const vius = items.filter((x) => R.cerca(x.k));
    R.cua = vius;
    R.original = e.original && R.aleatori ? e.original.map((i) => items[i]).filter((x) => x && vius.includes(x)) : null;
    R.pos = Math.max(0, vius.indexOf(items[e.pos]));
    if (!vius.length) R.pos = -1;
    R.de = e.de || '';
    tPendent = op().recordaPosicio === false ? 0 : e.t || 0;
    if (R.pos >= 0) {
      const c = actual();
      el.src = PL.src(c);
      el.preload = 'metadata';
      el.playbackRate = R.velocitat;
      emet('canco', c);
    }
  }
  aplicaVolum();
  if (EQ.actiu) aplicaEQ();
  emet('cua'); emet('mode'); emet('volum');
}
export const tPendentDe = () => tPendent;
