// Xoriguer Arxius — explorador d'arxius per a Android. Tot local: res surt del mòbil.
// Pestanyes (cada una amb la seva pila de vistes) i doble panell (dues pestanyes alhora).
// Vistes bàsiques aquí; les eines (neteja, duplicats, apps, carpeta segura, wifi) són a eines.js.
import { T_, $, esc, mida, data, elements, ext, base, pare, nomDe, uneix, tipus, teMiniatura, ordena, pla, vibra, nombre, nomExtraccio } from './util.js';
import { fs, NATIU, onProgres, onEsdeveniment, urlDe } from './fs.js';
import { avis, dialeg, confirma, pregunta, fulla, ambProgres, textError, error, obert } from './ui.js';
import * as V from './visors.js';
import { guiaHTML } from './guia.js';
import { passa, iniciaDit, acabaGir, posaPermes } from './gir.js';
import { EINES, reanomenaVaris, comprovaCompartits, aLaCaixa } from './eines.js';

export const VERSIO = '1.7.0';
const URL_VERSIONS = 'https://xoriguer.dev/versions/arxius/versio.json';
const I18N = window.I18N;
const CAP = window.Capacitor;
const APP = CAP?.Plugins?.App;
export { avis, dialeg, confirma, pregunta, fulla, ambProgres, error };

// ---------------------------------------------------------------- configuració
const CLAU = 'xarxius-config';
export const C = Object.assign({ llengua: '', ocults: false, vista: 'llista', ordre: 'nom', desc: false, favorits: [], miniatures: true,
  perCarpeta: {}, tabs: null, doble: false, appsSistema: false, giraFull: true },
(() => { try { return JSON.parse(localStorage.getItem(CLAU)) || {}; } catch { return {}; } })());
export const desa = () => { try { localStorage.setItem(CLAU, JSON.stringify(C)); } catch { /* res */ } };
const llegeix = (k, d) => { try { return JSON.parse(localStorage.getItem('xarxius-' + k)) ?? d; } catch { return d; } };
const guarda = (k, v) => { try { localStorage.setItem('xarxius-' + k, JSON.stringify(v)); } catch { /* res */ } };

// ---------------------------------------------------------------- estat: pestanyes i panells
const nouTab = (v = { tipus: 'inici' }) => ({ pila: [v], llistat: [], sel: new Set(), seleccionant: false, filtre: '', carrega: 0, davant: [] });
export const E = {
  tabs: [nouTab()],
  panells: [{ el: $('vista'), tab: 0 }, { el: $('vista2'), tab: -1 }],
  actiu: 0,
  porta: null,         // portapapers: {mou, camins, noms, de} o {rebuts: true, n, noms}
  unitats: [],
  descarregues: '',
  fora: new Set(),     // camins esborrats o moguts (per treure'ls de les llistes desades: neteja, duplicats)
};
export const T = (k = E.actiu) => E.tabs[E.panells[k].tab];
const EL = (k = E.actiu) => E.panells[k].el;
export const vistaAra = (t = T()) => t.pila[t.pila.length - 1];
const dirActual = () => (vistaAra().tipus === 'carpeta' ? vistaAra().cami : null);
const panellDe = (el) => Number(el.closest('.vista')?.dataset.panell || 0);

function desaTabs() {
  C.tabs = E.tabs.map((t) => ({ pila: t.pila.filter((v) => ['inici', 'llocs', 'carpeta', 'categoria', 'paperera'].includes(v.tipus)).map(({ scroll, ...v }) => v) }))
    .map((t) => (t.pila.length ? t : { pila: [{ tipus: 'inici' }] }));
  C.panellsTabs = E.panells.map((p) => p.tab);
  desa();
}

// ---------------------------------------------------------------- unitats i noms de lloc
async function carregaUnitats() {
  try { const r = await fs.unitats(); E.unitats = r.unitats || []; E.descarregues = r.descarregues || ''; } catch { E.unitats = []; }
}
export const nomUnitat = (u) => (u.interna ? T_('Memòria interna') : (u.nom || T_('Targeta SD')));
export function unitatDe(cami) {
  let m = null;
  for (const u of E.unitats) if ((cami === u.cami || cami.startsWith(u.cami + '/')) && (!m || u.cami.length > m.cami.length)) m = u;
  return m;
}
export function relatiu(cami) {
  const u = unitatDe(cami);
  if (!u) return cami;
  const r = cami.slice(u.cami.length).replace(/^\//, '');
  return r || nomUnitat(u);
}
export const nomCarpeta = (cami) => { const u = E.unitats.find((x) => x.cami === cami); return u ? nomUnitat(u) : nomDe(cami); };
export const arrelInterna = () => (E.unitats.find((u) => u.interna) || E.unitats[0])?.cami || '/storage/emulated/0';

// ---------------------------------------------------------------- icones i miniatures
export function icona(a) {
  const t = tipus(a);
  const sym = { carpeta: 't-carpeta', imatge: 't-imatge', video: 't-video', audio: 't-audio', zip: 't-zip', comprimit: 't-zip', apk: 't-apk' }[t];
  if (sym) return `<svg class="ti ${t}"><use href="#${sym}"/></svg>`;
  const e = (ext(a.nom) || '?').slice(0, 4).toUpperCase();
  const llarg = e.length > 3 ? ' textLength="12.5" lengthAdjust="spacingAndGlyphs"' : '';
  return `<svg class="ti ${t}" viewBox="0 0 24 24"><use href="#t-full"/><text x="11.6" y="18.2" text-anchor="middle" class="etq"${llarg}>${esc(e)}</text></svg>`;
}

const cau = new Map();
let cua = [], actius = 0;
const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => {
  for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); cua.push(e.target); bomba(); }
}, { rootMargin: '300px' }) : null;
function bomba() {
  while (actius < 4 && cua.length) {
    const el = cua.shift();
    if (!el.isConnected) continue;
    actius++;
    carregaMini(el).finally(() => { actius--; bomba(); });
  }
}
async function demanaMini(cami, px) {
  if (cami.startsWith('app:')) return (await fs.iconaApp(cami.slice(4), px)).src || null;
  if (cami.startsWith('caixa:')) return (await fs.caixaMiniatura(cami.slice(6), px)).src || null;
  return (await fs.miniatura(cami, px)).src || null;
}
async function carregaMini(el) {
  const k = el.dataset.mini;
  let src = cau.get(k);
  if (src === undefined) {
    try { src = await demanaMini(el.dataset.cami, Number(el.dataset.px) || 128); } catch { src = null; }
    cau.set(k, src);
    if (cau.size > 2000) cau.delete(cau.keys().next().value);
  }
  if (src && el.isConnected) el.innerHTML = `<img src="${esc(src)}" alt="" decoding="async">`;
}
/** En tancar la carpeta segura, s'obliden les seves miniatures. */
export function oblidaMinisCaixa() { for (const k of [...cau.keys()]) if (k.startsWith('caixa:')) cau.delete(k); }
export async function miniatura(a, px) {
  const k = `${a.cami}|${a.mod}|${px}`;
  if (!cau.has(k)) { try { cau.set(k, await demanaMini(a.cami, px)); } catch { cau.set(k, null); } }
  return cau.get(k);
}
export function observaMinis(cont) {
  if (!C.miniatures || !io) return;
  for (const el of cont.querySelectorAll('[data-mini]')) {
    const s = cau.get(el.dataset.mini);
    if (s) el.innerHTML = `<img src="${esc(s)}" alt="">`; else if (s !== null) io.observe(el);
  }
}

// ---------------------------------------------------------------- pintar llistes d'arxius
function detall(a, { cami = false, analisi = false } = {}) {
  const parts = [];
  if (cami) parts.push(relatiu(pare(a.cami)));
  if (a.dir) parts.push(analisi ? mida(a.mida) : elements(a.fills || 0)); else parts.push(mida(a.mida));
  if (a.mod) parts.push(data(a.mod));
  return parts.join(' · ');
}
const atrMini = (a, px) => {
  const app = a.paquet ? `app:${a.paquet}` : null;
  if (!C.miniatures || (!app && !teMiniatura(a))) return '';
  if (a.caixa && tipus(a) !== 'imatge') return '';   // a la carpeta segura, només les fotos (els vídeos s'haurien de desxifrar sencers)
  const c = app || a.cami;
  return ` data-mini="${esc(`${c}|${a.mod}|${px}`)}" data-cami="${esc(c)}" data-px="${px}"`;
};
export function filaHTML(a, i, o = {}, t = T()) {
  const sel = t.sel.has(a.cami) ? ' sel' : '';
  return `<li class="fila${sel}${a.ocult ? ' ocult' : ''}" data-i="${i}" data-c="${esc(a.cami)}">
    <div class="mini${a.paquet ? ' app' : ''}"${atrMini(a, 96)}>${o.icona ? o.icona(a) : icona(a)}</div><span class="marca"><svg class="ic"><use href="#i-ok"/></svg></span>
    <div class="txt"><div class="nom">${esc(a.nom)}</div><div class="det">${esc(o.det ? o.det(a) : detall(a, o))}</div></div>
    <button type="button" class="ic-boto mes" data-mes="${i}" aria-label="${esc(T_('Més opcions'))}"><svg class="ic"><use href="#i-menu"/></svg></button></li>`;
}
function rajolaHTML(a, i, fotos, t) {
  const sel = t.sel.has(a.cami) ? ' sel' : '';
  return `<li class="rajola${sel}" data-i="${i}" data-c="${esc(a.cami)}"><div class="mini"${atrMini(a, 256)}>${icona(a)}</div>
    ${!fotos ? `<div class="nom">${esc(a.nom)}</div>` : ''}${tipus(a) === 'video' && fotos ? '<span class="durada">▶</span>' : ''}
    <span class="marca"><svg class="ic"><use href="#i-ok"/></svg></span></li>`;
}
export function llistaHTML(llista, o = {}, t = T()) {
  const graella = o.graella ?? C.vista === 'graella';
  if (graella) return `<ul class="graella${o.fotos ? ' fotos' : ''}">${llista.map((a, i) => rajolaHTML(a, i + (o.des || 0), o.fotos, t)).join('')}</ul>`;
  return `<ul class="llista">${llista.map((a, i) => filaHTML(a, i + (o.des || 0), o, t)).join('')}</ul>`;
}
export const buit = (text, ic = 'mostra') => `<div class="buit"><svg class="ic"><use href="#i-${ic}"/></svg>${esc(text)}</div>`;
export const carregant = (text = T_('Carregant…'), cancelable = false) => `<div class="carregant"><div class="roda"></div><span class="carregant-text">${esc(text)}</span>
  ${cancelable ? `<div><button type="button" data-accio="cancelaesc" style="margin-top:18px">${esc(T_('Cancel·la'))}</button></div>` : ''}</div>`;
/** Després d'una cerca llarga cancel·lada: torna a la pantalla d'abans. */
export function cancelatEnrere(ctx) { if (ctx.viu()) { avis(T_('Cancel·lat')); enrere(); } }
export const icPetit = (ic) => `<svg class="ic" style="width:18px;height:18px"><use href="#i-${ic}"/></svg>`;

// ---------------------------------------------------------------- capçalera, pestanyes i barres
function pintaCap() {
  const t = T(), v = vistaAra(t), def = VISTES[v.tipus] || {};
  const alt = fullAlt() && ['inici', 'llocs'].includes(v.tipus), pot = t.pila.length > 1 && !alt;
  $('b-enrere').hidden = !pot; $('cap-logo').hidden = pot;
  const molles = $('molles'), titol = $('titol');
  molles.hidden = true; molles.innerHTML = '';
  if (v.tipus === 'inici' || alt) titol.innerHTML = 'Xoriguer <span>Arxius</span>';
  else titol.textContent = titolDe(v);
  if (def.molles && v.cami) {
    const u = unitatDe(v.cami);
    if (u) {
      const segs = v.cami.slice(u.cami.length).split('/').filter(Boolean);
      let c = u.cami;
      const bs = [`<button type="button" data-molla="${esc(u.cami)}">${esc(nomUnitat(u))}</button>`];
      for (const s of segs) { c += '/' + s; bs.push(`<span class="sep">›</span><button type="button" data-molla="${esc(c)}">${esc(s)}</button>`); }
      molles.innerHTML = bs.join(''); molles.hidden = false;
      requestAnimationFrame(() => { molles.scrollLeft = molles.scrollWidth; });
    }
  }
  altAbans = fullAlt();
  $('cap').classList.toggle('alt', alt);
  $('full-peu').hidden = !alt;
  if (alt) { pintaDial(); for (const b of $('full-peu').querySelectorAll('[data-pag]')) b.setAttribute('aria-current', String(b.dataset.pag === v.tipus)); }
  pintaPestanyes();
  pintaBarres();
}

// ---------------------------------------------------------------- estil «Full» (el del launcher): dial de l'espai, rodona i dues pàgines a l'inici
/** L'inici de dues pàgines amb el dial: estil «Full», un sol panell, mòbil dret i sense estar triant un arxiu per a una altra app. */
const fullAlt = () => document.documentElement.dataset.full !== undefined && !C.doble && !E.tria && window.innerHeight >= 560;
function pintaDial() {
  const u = E.unitats.find((x) => x.interna) || E.unitats[0], altres = E.unitats.filter((x) => x !== u);
  $('full-dial').innerHTML = ''; $('full-lloc').innerHTML = '';
  if (!u || !u.total) return;
  const ple = Math.round(100 * (1 - u.lliure / u.total)), cx = 58, cy = 150;
  let g = '';
  for (const [R, pas, num, l] of [[122, 2, 10, 11], [172, 2, 10, 9]]) {      // dos anells, com el rellotge del launcher: el valor d'ara queda a la píndola
    const k = R === 122 ? 3.1 : 2.1;
    for (let p = 0; p <= 100; p += pas) {
      const a = (ple - p) * k; if (Math.abs(a) > 84 || Math.abs(a) < 12) continue;
      const o = (1 - (Math.abs(a) / 90) ** 2).toFixed(2), c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180);
      g += p % num === 0 && R === 122 ? `<text x="${(cx + R * c).toFixed(1)}" y="${(cy + R * s + 5).toFixed(1)}" opacity="${o}" class="${R === 122 ? 'n1' : 'n2'}">${p}</text>`
        : `<path d="M${(cx + (R - l / 2) * c).toFixed(1)} ${(cy + (R - l / 2) * s).toFixed(1)}L${(cx + (R + l / 2) * c).toFixed(1)} ${(cy + (R + l / 2) * s).toFixed(1)}" opacity="${o}"/>`;
    }
  }
  const [n, un = ''] = mida(u.lliure).split(/\s+/), [tn, tun = ''] = mida(u.total).split(/\s+/);
  $('full-dial').innerHTML = `<svg viewBox="0 18 262 264" role="img" aria-label="${esc(T_('{l} lliures de {t}', { l: mida(u.lliure), t: mida(u.total) }))}">${g}
    <text x="${cx - 2}" y="${cy + 22}" class="gran">${ple}<tspan class="pc">%</tspan></text>
    <rect x="108" y="${cy - 27}" width="150" height="54" rx="27"/><text x="122" y="${cy + 9}" class="lli">${esc(n)}<tspan class="un" dx="4">${esc(un)}</tspan></text><text x="183" y="${cy + 6}" class="llt">${esc(T_('lliures'))}</text></svg>`;
  $('full-lloc').innerHTML = `<span class="l1">${esc(nomUnitat(u))}</span><span class="l2">${esc(tn)}</span><span class="l1">${esc(tun)}</span>
    ${altres.slice(0, 2).map((x) => `<button type="button" class="discret l3" data-obre="${esc(x.cami)}"><span>${esc(nomUnitat(x))}</span> <b>${esc(mida(x.lliure))}</b></button>`).join('')}`;
}
$('full-hero').addEventListener('click', (e) => { const b = e.target.closest('[data-obre]'); if (b) ves({ tipus: 'carpeta', cami: b.dataset.obre }); });
$('b-obre-full').onclick = () => ves({ tipus: 'carpeta', cami: arrelInterna() });
$('full-peu').addEventListener('click', (e) => {
  const b = e.target.closest('[data-pag]'); if (!b || b.dataset.pag === vistaAra().tipus) return;
  if (b.dataset.pag === 'llocs') ves({ tipus: 'llocs' }); else if (!enrere()) anaInici();
});
let altAbans = null;
function repassaAlt() {     // girar el mòbil o obrir el teclat: només es repinta l'inici (mai una pantalla on s'estigui escrivint)
  const a = fullAlt(); if (a === altAbans) return;
  altAbans = a;
  if (['inici', 'llocs'].includes(vistaAra().tipus)) { acabaGir(); pintaTots(); }
}
window.addEventListener('resize', repassaAlt);
window.addEventListener('xoriguer-tema', () => { acabaGir(); altAbans = fullAlt(); pintaTots(); });
posaPermes(() => C.giraFull !== false && !C.doble);

/** El dit, de costat: cap a la dreta torna enrere; cap a l'esquerra, a la carpeta d'on venies (o a la segona pàgina de l'inici). */
function preparaDit(d) {
  const t = T(), v = vistaAra(t), def = VISTES[v.tipus] || {};
  if (C.doble || t.seleccionant || !$('cap-cerca').hidden || obert.ocupat) return null;
  if (d < 0 ? t.pila.length < 2 : !(t.davant.length || (v.tipus === 'inici' && fullAlt()))) return null;
  if (premut) { clearTimeout(premut.t); premut = null; }
  const el = EL(), directe = () => (d < 0 ? enrere() : t.davant.length ? endavant() : ves({ tipus: 'llocs' }));
  const vell = { pila: [...t.pila], davant: [...t.davant], llistat: t.llistat };
  return {
    viu: !def.enSortir && !el.querySelector(':scope > .carregant'), directe,
    canvia() { v.scroll = this.dalt; if (d < 0) { t.pila.pop(); desaDavant(t, v); } else t.pila.push(t.davant.pop() || { tipus: 'llocs' }); pinta({ scroll: vistaAra(t).scroll || 0 }); },
    dalt: el.scrollTop,
    desfes(torna) { t.carrega++; t.pila = vell.pila; t.davant = vell.davant; t.llistat = vell.llistat; pintaCap(); torna(); actualitzaSeleccio(); },
    confirma() { desaTabs(); },
  };
}
const desaDavant = (t, v) => { if (['llocs', 'carpeta', 'categoria', 'paperera'].includes(v.tipus)) t.davant.push(v); else t.davant = []; };
function endavant() {
  acabaGir();
  const t = T(); if (!t.davant.length) return;
  vistaAra(t).scroll = EL().scrollTop;
  t.pila.push(t.davant.pop());
  desaTabs(); passa(EL(), 1, () => pinta({ scroll: vistaAra(t).scroll || 0 }));
}
const titolDe = (v) => (v.tipus === 'inici' ? T_('Inici') : (VISTES[v.tipus]?.titol?.(v) ?? ''));

$('molles').addEventListener('click', (e) => {
  const b = e.target.closest('[data-molla]'); if (!b) return;
  const c = b.dataset.molla, v = vistaAra();
  if (c === v.cami) return;
  ves({ tipus: v.tipus === 'analitza' ? 'analitza' : 'carpeta', cami: c });
});

function pintaPestanyes() {
  const nav = $('pestanyes');
  const mostra = E.tabs.length > 1 || C.doble;
  nav.hidden = !mostra;
  if (!mostra) return;
  const vis = new Set(E.panells.filter((p, k) => k === 0 || C.doble).map((p) => p.tab));
  nav.innerHTML = E.tabs.map((t, i) => {
    const v = vistaAra(t);
    const ic = v.tipus === 'carpeta' ? 'carpeta-nova' : v.tipus === 'inici' ? 'inici' : (VISTES[v.tipus]?.ic || 'mostra');
    return `<button type="button" class="pestanya${i === E.panells[E.actiu].tab ? ' activa' : ''}${vis.has(i) ? ' visible' : ''}" data-tab="${i}">
      <svg class="ic"><use href="#i-${ic}"/></svg><span>${esc(titolDe(v))}</span>${E.tabs.length > 1 ? `<span class="tanca-tab" data-tanca-tab="${i}" role="button" aria-label="${esc(T_('Tanca la pestanya'))}"><svg class="ic"><use href="#i-tanca"/></svg></span>` : ''}</button>`;
  }).join('') + `<button type="button" class="pestanya nova" data-tab-nova aria-label="${esc(T_('Pestanya nova'))}"><svg class="ic"><use href="#i-afegeix"/></svg></button>`;
  nav.querySelector('.activa')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
}
$('pestanyes').addEventListener('click', (e) => {
  const tc = e.target.closest('[data-tanca-tab]');
  if (tc) { e.stopPropagation(); tancaTab(Number(tc.dataset.tancaTab)); return; }
  if (e.target.closest('[data-tab-nova]')) { obreTab(); return; }
  const b = e.target.closest('[data-tab]');
  if (b) triaTab(Number(b.dataset.tab));
});
export function obreTab(v = { tipus: 'inici' }) {
  acabaGir();
  if (E.tabs.length >= 8) { avis(T_('Com a molt 8 pestanyes.')); return; }
  guardaScroll();
  surtSeleccio(false);
  E.tabs.push(nouTab(v));
  E.panells[E.actiu].tab = E.tabs.length - 1;
  desaTabs(); passa(EL(), 1, () => pinta({ scroll: 0 }));
}
function triaTab(i) {
  acabaGir();
  const p = E.panells[E.actiu];
  if (p.tab === i) return;
  guardaScroll();
  surtSeleccio(false);
  const altre = E.panells[1 - E.actiu];
  if (C.doble && altre.tab === i) altre.tab = p.tab;   // si ja es veu a l'altre panell, s'intercanvien
  const d = i > p.tab ? 1 : -1;
  p.tab = i;
  desaTabs();
  passa(p.el, d, pintaTots);
}
function tancaTab(i) {
  acabaGir();
  if (E.tabs.length <= 1) return;
  for (const x of E.tabs[i].pila) VISTES[x.tipus]?.enSortir?.(x);
  E.tabs.splice(i, 1);
  for (const p of E.panells) { if (p.tab === i) p.tab = -1; else if (p.tab > i) p.tab--; }
  for (const p of E.panells) if (p.tab < 0) p.tab = E.tabs.findIndex((_, j) => !E.panells.some((q) => q.tab === j));
  for (const p of E.panells) if (p.tab < 0) p.tab = 0;
  if (C.doble && E.tabs.length < 2) { commutaDoble(false); return; }
  desaTabs();
  pintaTots();
}

/** Doble panell: dues pestanyes alhora (una al costat de l'altra, o una a sobre de l'altra si el mòbil és vertical). */
export function commutaDoble(si = !C.doble) {
  acabaGir();
  guardaScroll();
  surtSeleccio(false);
  C.doble = si;
  if (si) {
    if (E.tabs.length < 2) E.tabs.push({ ...nouTab(), pila: T().pila.filter((x) => x.tipus !== 'caixa' && x.tipus !== 'wifi').map((x) => ({ ...x, scroll: 0 })) });
    if (!E.tabs[E.tabs.length - 1].pila.length) E.tabs[E.tabs.length - 1].pila = [{ tipus: 'inici' }];
    const a = E.panells[0].tab;
    const b = E.panells[1].tab;
    E.panells[1].tab = b >= 0 && b !== a && b < E.tabs.length ? b : (a === 0 ? 1 : 0);
  } else { E.panells[0].tab = E.panells[E.actiu].tab; E.actiu = 0; }
  $('vista2').hidden = !si;
  $('panells').classList.toggle('doble', si);
  desaTabs();
  pintaTots();
}
function activa(k) {
  if (k === E.actiu || !C.doble) return;
  if (T().seleccionant) surtSeleccio();
  E.actiu = k;
  for (const p of E.panells) p.el.classList.toggle('actiu', p === E.panells[k]);
  tancaCerca(false);
  pintaCap();
  actualitzaSeleccio();
}

function pintaBarres() {
  const t = T(), v = vistaAra(t);
  const P = E.porta;
  const enganxa = !!P && !t.seleccionant;
  $('barra-enganxa').hidden = !enganxa;
  if (enganxa) {
    const n = P.rebuts ? P.n : P.camins.length;
    $('enganxa-text').textContent = P.rebuts ? T_('Rebuts: {n}', { n: elements(n) }) : (P.mou ? T_('Per moure: {n}', { n: elements(n) }) : T_('Per copiar: {n}', { n: elements(n) }));
    $('b-enganxa').disabled = v.tipus !== 'carpeta';
    $('b-enganxa').querySelector('span').textContent = v.tipus !== 'carpeta' ? T_('Obre una carpeta') : P.rebuts ? T_('Desa aquí') : P.mou ? T_('Mou aquí') : T_('Enganxa aquí');
  }
  $('barra-sel').hidden = !t.seleccionant;
  $('fab').hidden = v.tipus !== 'carpeta' || t.seleccionant;
  document.body.classList.toggle('amb-barra', enganxa || t.seleccionant);
}

// ---------------------------------------------------------------- navegació
function guardaScroll() { for (const p of E.panells) { const t = E.tabs[p.tab]; if (t && !p.el.hidden) vistaAra(t).scroll = p.el.scrollTop; } }

export function ves(v, { substitueix = false, panell = E.actiu } = {}) {
  acabaGir();
  const t = T(panell);
  vistaAra(t).scroll = EL(panell).scrollTop;
  surtSeleccio(false, t);
  tancaCerca(false);
  if (substitueix) { const vell = t.pila.pop(); VISTES[vell.tipus]?.enSortir?.(vell); }
  const ressalta = v.ressalta; delete v.ressalta;
  const abans = vistaAra(t), d = v.tipus === 'carpeta' && abans?.tipus === 'carpeta' && abans.cami.startsWith(v.cami + '/') ? -1 : 1;   // pujar per les molles: enrere
  t.davant = [];
  t.pila.push(v);
  desaTabs();
  passa(EL(panell), substitueix ? 0 : d, () => pinta({ ressalta, panell, scroll: 0 }));
}
export function enrere() {
  acabaGir();
  const t = T();
  if (t.pila.length <= 1) return false;
  vistaAra(t).scroll = EL().scrollTop;
  surtSeleccio(false); tancaCerca(false);
  const vell = t.pila.pop();
  desaDavant(t, vell);
  VISTES[vell.tipus]?.enSortir?.(vell);
  desaTabs();
  passa(EL(), -1, () => pinta({ scroll: vistaAra().scroll || 0 }));
  return true;
}
$('b-enrere').onclick = () => enrere();
export function anaInici() {
  acabaGir();
  const t = T();
  surtSeleccio(false); tancaCerca(false);
  for (const x of t.pila) VISTES[x.tipus]?.enSortir?.(x);
  const d = t.pila.length > 1 ? -1 : 0;
  t.pila = [{ tipus: 'inici' }]; t.davant = [];
  desaTabs(); passa(EL(), d, () => pinta({ scroll: 0 }));
}

/** Torna a carregar la vista (després d'una operació). En doble panell, també l'altre. */
export function refresca(o = {}) {
  acabaGir();
  const fets = [pinta({ scroll: EL().scrollTop, silenci: true, ...o })];
  if (C.doble && !o.nomesActiu) { const k = 1 - E.actiu; fets.push(pinta({ panell: k, scroll: EL(k).scrollTop, silenci: true, capçalera: false })); }
  return Promise.all(fets);
}
function pintaTots() {
  for (const p of E.panells) p.el.classList.toggle('actiu', C.doble && p === E.panells[E.actiu]);
  pinta({ scroll: vistaAra().scroll || 0 });
  if (C.doble) { const k = 1 - E.actiu; pinta({ panell: k, scroll: vistaAra(T(k)).scroll || 0, capçalera: false }); }
}

async function pinta(o = {}) {
  const k = o.panell ?? E.actiu;
  const t = T(k), v = vistaAra(t), el = EL(k);
  if (k === E.actiu && o.capçalera !== false) pintaCap();
  const n = ++t.carrega;
  if (!o.silenci) el.innerHTML = carregant();
  const ctx = { el, t, v, n, k, viu: () => n === t.carrega };
  try {
    await (VISTES[v.tipus]?.pinta || (() => {}))(ctx);
  } catch (e) {
    if (!ctx.viu()) return;
    el.innerHTML = buit(textError(e), 'info');
  }
  if (!ctx.viu()) return;
  if (o.scroll != null) el.scrollTop = o.scroll;
  if (o.ressalta) {
    const r = [...el.querySelectorAll('[data-c]')].find((x) => x.dataset.c === o.ressalta);
    if (r) { r.classList.add('ressalta'); r.scrollIntoView({ block: 'center' }); }
  }
  if (k === E.actiu) actualitzaSeleccio();
  if (k === E.actiu && o.capçalera !== false) pintaPestanyes();
}

// ---------------------------------------------------------------- inici
const CATEGORIES = ['imatges', 'videos', 'musica', 'documents', 'descarregues', 'apk', 'zip', 'recents'];
export function nomCategoria(c) {
  return { imatges: T_('Imatges'), videos: T_('Vídeos'), musica: T_('Música'), documents: T_('Documents'), descarregues: T_('Descàrregues'),
    apk: T_('Apps (APK)'), zip: T_('Comprimits'), recents: T_('Recents') }[c] || c;
}
const HABITUALS = [
  ['DCIM/Camera', () => T_('Càmera')], ['Download', () => T_('Descàrregues')], ['Documents', () => T_('Documents')],
  ['Pictures', () => T_('Imatges')], ['Pictures/Screenshots', () => T_('Captures de pantalla')], ['DCIM/Screenshots', () => T_('Captures de pantalla')],
  ['WhatsApp/Media', () => 'WhatsApp'], ['Android/media/com.whatsapp/WhatsApp/Media', () => 'WhatsApp'],
  ['Music', () => T_('Música')], ['Movies', () => T_('Pel·lícules')], ['Telegram', () => 'Telegram'],
];
let habitualsCau = null;
const EINES_INICI = [
  ['neteja', 'escombra', () => T_('Allibera espai')], ['duplicats', 'copia', () => T_('Duplicats')], ['analitza', 'grafic', () => T_('Què ocupa espai?')],
  ['apps', 'apps', () => T_('Apps')], ['caixa', 'cadenat', () => T_('Carpeta segura')], ['wifi', 'wifi', () => T_("Passa a l'ordinador")],
  ['paperera', 'paperera', () => T_('Paperera')], ['cerca', 'cerca', () => T_('Cerca arxius')], ['guia', 'ajuda', () => T_("Guia d'ús")],
];

async function pintaInici({ el, t, v, viu }) {
  await carregaUnitats();
  const int = E.unitats.find((u) => u.interna);
  if (int && !habitualsCau) {
    const vists = new Set();
    const r = await Promise.all(HABITUALS.map(async ([rel, nom]) => {
      const cami = uneix(int.cami, rel);
      return (await fs.existeix(cami).catch(() => false)) ? { cami, nom } : null;
    }));
    habitualsCau = r.filter((x) => x && !vists.has(x.nom()) && vists.add(x.nom()));
  }
  if (!viu()) return;
  const unitats = E.unitats.map((u) => {
    const usat = u.total ? 1 - u.lliure / u.total : 0;
    return `<button type="button" class="unitat" data-obre="${esc(u.cami)}">
      <div class="unitat-fila"><span class="unitat-ic"><svg class="ic"><use href="#${u.interna ? 'i-inici' : 'i-desa'}"/></svg></span>
      <span><div class="unitat-nom">${esc(nomUnitat(u))}</div><div class="unitat-xifres">${esc(T_('{l} lliures de {t}', { l: mida(u.lliure), t: mida(u.total) }))}</div></span>
      <svg class="ic fl"><use href="#i-endavant"/></svg></div>
      <div class="barra-espai${usat > 0.9 ? ' ple' : ''}"><div style="width:${(usat * 100).toFixed(1)}%"></div></div></button>`;
  }).join('');
  const MOSTRA = { imatges: { nom: 'x.jpg' }, videos: { nom: 'x.mp4' }, musica: { nom: 'x.mp3' }, documents: { nom: 'x.doc' }, descarregues: { nom: 'x', dir: true },
    apk: { nom: 'x.apk' }, zip: { nom: 'x.zip' } };
  const cats = CATEGORIES.map((c) => `<button type="button" class="categoria" data-cat="${c}">${c === 'recents' ? '<svg class="ti doc"><use href="#t-recent"/></svg>' : icona(MOSTRA[c])}<span>${esc(nomCategoria(c))}</span></button>`).join('');
  const favs = C.favorits.filter((f) => f && f.cami);
  const drec = (f, i, treu) => `<button type="button" class="drecera" data-obre="${esc(f.cami)}">${icona({ nom: f.nom, dir: true })}
    <span>${esc(typeof f.nom === 'function' ? f.nom() : f.nom)}<br><small>${esc(relatiu(f.cami))}</small></span>
    ${treu ? `<span class="ic-boto" data-treu-fav="${i}" role="button" aria-label="${esc(T_('Treu dels favorits'))}"><svg class="ic"><use href="#i-tanca"/></svg></span>` : '<svg class="ic"><use href="#i-endavant"/></svg>'}</button>`;
  const eines = EINES_INICI.map(([k, ic, nom]) => `<button type="button" class="eina${k === 'neteja' ? ' destacada' : ''}" data-eina="${k}"><svg class="ic"><use href="#i-${ic}"/></svg><span>${esc(nom())}</span></button>`).join('');
  const bloc = (titol, html) => (html ? `<h3>${esc(titol)}</h3>${html}` : '');
  const B = {
    demo: !NATIU ? `<div class="franja demo"><svg class="ic"><use href="#i-escut"/></svg><span>${esc(T_("Versió de demostració amb arxius d'exemple. Per veure els arxius del teu mòbil, instal·la l'app d'Android."))}</span></div>` : '',
    unitats: bloc(T_('Emmagatzematge'), unitats || buit(T_('No es troba cap unitat.'))),
    eines: bloc(T_('Eines'), `<div class="eines">${eines}</div>`),
    cats: bloc(T_('Categories'), `<div class="categories">${cats}</div>`),
    favs: bloc(T_('Favorits'), favs.length ? `<div class="dreceres">${favs.map((f, i) => drec(f, i, true)).join('')}</div>` : ''),
    hab: bloc(T_('Carpetes habituals'), habitualsCau?.length ? `<div class="dreceres">${habitualsCau.map((f) => drec(f)).join('')}</div>` : ''),
    peu: `<p class="suau petit" style="text-align:center;margin-top:26px">Xoriguer Arxius ${VERSIO}${NATIU ? '' : ' · demo'}</p>`,
  };
  const alt = fullAlt();
  const ordre = v.tipus === 'llocs' ? ['favs', 'hab', 'unitats'] : alt ? ['cats', 'eines', 'peu'] : ['unitats', 'eines', 'cats', 'favs', 'hab', 'peu'];
  if (alt && t === T()) pintaDial();
  el.innerHTML = `${v.tipus === 'llocs' ? '' : B.demo}<div class="seccio">${ordre.map((k) => B[k]).join('')}</div>`;
  t.llistat = [];
}

function clicVista(e) {
  const t = e.target;
  const tf = t.closest('[data-treu-fav]');
  if (tf) { e.stopPropagation(); C.favorits.splice(Number(tf.dataset.treuFav), 1); desa(); refresca(); avis(T_('Tret dels favorits')); return true; }
  const ob = t.closest('[data-obre]');
  if (ob) { ves({ tipus: 'carpeta', cami: ob.dataset.obre }); return true; }
  const ca = t.closest('[data-cat]');
  if (ca) {
    if (ca.dataset.cat === 'descarregues') ves({ tipus: 'carpeta', cami: E.descarregues || uneix(arrelInterna(), 'Download') });
    else ves({ tipus: 'categoria', cat: ca.dataset.cat });
    return true;
  }
  const ei = t.closest('[data-eina]');
  if (ei) {
    const k = ei.dataset.eina;
    if (k === 'paperera') ves({ tipus: 'paperera' });
    else if (k === 'analitza') triaUnitat().then((c) => c && ves({ tipus: 'analitza', cami: c }));
    else if (k === 'duplicats') triaUnitat(T_('On vols buscar duplicats?')).then((c) => c && ves({ tipus: 'duplicats', cami: c }));
    else if (k === 'cerca') obreCerca();
    else if (k === 'guia') guia();
    else ves({ tipus: k });
    return true;
  }
  const bv = t.closest('[data-accio]');
  if (bv) { (accionsVista[bv.dataset.accio] || VISTES[vistaAra().tipus]?.accions?.[bv.dataset.accio])?.(bv); return true; }
  return false;
}

async function triaUnitat(titol = T_('Quina unitat vols analitzar?')) {
  if (E.unitats.length <= 1) return E.unitats[0]?.cami;
  return fulla(titol, E.unitats.map((u) => ({ id: u.cami, text: nomUnitat(u), ic: u.interna ? 'inici' : 'desa' })));
}

// ---------------------------------------------------------------- carpeta (amb ordre i vista propis de cada carpeta)
function cfgDe(cami) { return C.perCarpeta[cami] || null; }
function ordreDe(cami) { const c = cami && cfgDe(cami); return { ordre: c?.ordre || C.ordre, desc: c?.ordre ? !!c.desc : C.desc }; }
function desaCfg(cami, canvi) {
  const c = { ...(C.perCarpeta[cami] || {}), ...canvi };
  delete C.perCarpeta[cami]; C.perCarpeta[cami] = c;
  const ks = Object.keys(C.perCarpeta); if (ks.length > 300) delete C.perCarpeta[ks[0]];
  desa();
}

async function pintaCarpeta({ el, t, v, viu }) {
  const r = await fs.llista(v.cami);
  if (!viu()) return;
  let l = r.arxius.filter((a) => C.ocults || !a.ocult);
  const amagats = r.arxius.length - l.length;
  if (t.filtre) { const f = pla(t.filtre); l = l.filter((a) => pla(a.nom).includes(f)); }
  const { ordre, desc } = ordreDe(v.cami);
  l = ordena(l, ordre, desc);
  t.llistat = l;
  const nd = l.filter((a) => a.dir).length, nf = l.length - nd;
  const resum = [nd ? (nd === 1 ? T_('1 carpeta') : T_('{n} carpetes', { n: nombre(nd) })) : '', nf ? (nf === 1 ? T_('1 arxiu') : T_('{n} arxius', { n: nombre(nf) })) : '']
    .filter(Boolean).join(' · ');
  const medi = l.filter((a) => !a.dir && ['imatge', 'video'].includes(tipus(a))).length;
  const vista = cfgDe(v.cami)?.vista || (nf >= 4 && medi / nf >= 0.7 ? 'graella' : C.vista);   // carpetes de fotos: graella sola
  const fotos = vista === 'graella' && nf > 0 && medi === nf;
  el.innerHTML = `<div class="info-fila"><span>${esc(resum || '')}${amagats && !t.filtre ? ` · ${esc(T_('{n} ocults', { n: amagats }))}` : ''}</span><span class="espai"></span>
    <button type="button" data-accio="ordena">${icPetit('ordena')}${esc(nomOrdre(ordre, desc))}</button>
    <button type="button" data-accio="vista" data-vista="${vista}" aria-label="${esc(T_('Canvia la vista'))}">${icPetit(vista === 'graella' ? 'llista' : 'graella')}</button></div>
    ${l.length ? llistaHTML(l, { fotos, graella: vista === 'graella' }, t) : buit(t.filtre ? T_('Cap element coincideix amb «{t}».', { t: t.filtre }) : T_('Aquesta carpeta és buida.'), t.filtre ? 'cerca' : 'mostra')}`;
  observaMinis(el);
}
const nomOrdre = (o, d) => ({ nom: T_('Nom'), data: T_('Data'), mida: T_('Mida'), tipus: T_('Tipus') }[o]) + (d ? ' ↓' : ' ↑');
const accionsVista = {
  cancelaesc: (b) => { fs.cancela(); b.disabled = true; b.textContent = T_('Cancel·lant…'); },
  ordena: () => triaOrdre(),
  vista: (b) => {
    const v = vistaAra();
    const ara = b?.dataset?.vista || EL().querySelector('[data-accio="vista"]')?.dataset.vista || cfgDe(v.cami)?.vista || C.vista;
    const nova = ara === 'graella' ? 'llista' : 'graella';
    if (v.tipus === 'carpeta') desaCfg(v.cami, { vista: nova }); else { C.vista = nova; desa(); }
    refresca({ nomesActiu: true });
  },
};
async function triaOrdre() {
  const v = vistaAra();
  const { ordre, desc } = ordreDe(v.cami);
  const k = await fulla(T_('Ordena per'), [
    { id: 'nom', text: T_('Nom'), ic: 'ordena', marcat: ordre === 'nom' },
    { id: 'data', text: T_('Data'), ic: 'ordena', marcat: ordre === 'data' },
    { id: 'mida', text: T_('Mida'), ic: 'ordena', marcat: ordre === 'mida' },
    { id: 'tipus', text: T_('Tipus'), ic: 'ordena', marcat: ordre === 'tipus' }, '-',
    { id: 'desc', text: T_('Ordre invers'), ic: 'gira', marcat: desc },
    v.tipus === 'carpeta' && { id: 'defecte', text: T_('Fes-lo servir a totes les carpetes'), ic: 'ok' },
  ]);
  if (!k) return;
  if (k === 'defecte') {
    C.ordre = ordre; C.desc = desc;
    for (const c of Object.keys(C.perCarpeta)) { delete C.perCarpeta[c].ordre; delete C.perCarpeta[c].desc; }
    desa(); avis(T_('Ara totes les carpetes s\'ordenen així')); return;
  }
  let o = ordre, d = desc;
  if (k === 'desc') d = !d; else { if (o !== k) d = k === 'data' || k === 'mida'; o = k; }
  if (v.tipus === 'carpeta') desaCfg(v.cami, { ordre: o, desc: d }); else { C.ordre = o; C.desc = d; desa(); }
  refresca({ nomesActiu: true });
}

// ---------------------------------------------------------------- categories, cerca
async function pintaCategoria({ el, t, v, viu }) {
  const r = await fs.categoria(v.cat);
  if (!viu()) return;
  let l = r.arxius.filter((a) => !E.fora.has(a.cami));
  if (t.filtre) { const f = pla(t.filtre); l = l.filter((a) => pla(a.nom).includes(f)); }
  t.llistat = l;
  const fotos = v.cat === 'imatges' || v.cat === 'videos';
  el.innerHTML = `<div class="info-fila"><span>${esc(elements(l.length))}</span><span class="espai"></span><span>${esc(T_('els més nous primer'))}</span></div>
    ${l.length ? llistaHTML(l, fotos ? { graella: true, fotos: true } : { cami: true, graella: false }, t) : buit(T_('No hi ha cap arxiu d\'aquest tipus.'))}`;
  observaMinis(el);
}

async function pintaCerca({ el, t, v, viu }) {
  el.innerHTML = carregant(T_('Cercant «{t}»…', { t: v.text }));
  const r = await fs.cerca(v.cami, v.text, C.ocults);
  if (!viu()) return;
  t.llistat = ordena(r.arxius, 'nom');
  el.innerHTML = `<div class="info-fila"><span>${esc(T_('{n} a «{c}»', { n: elements(t.llistat.length), c: relatiu(v.cami) }))}${r.mes ? ' · ' + esc(T_('n\'hi ha més: concreta la cerca')) : ''}</span></div>
    ${t.llistat.length ? llistaHTML(t.llistat, { cami: true, graella: false }, t) : buit(T_('No s\'ha trobat res amb «{t}».', { t: v.text }), 'cerca')}`;
  observaMinis(el);
}

function obreCerca() {
  $('cap-normal').hidden = true; $('cap-cerca').hidden = false;
  const inp = $('cerca'); inp.value = T().filtre;
  const v = vistaAra();
  inp.placeholder = v.tipus === 'carpeta' ? T_('Cerca a «{c}»…', { c: nomCarpeta(v.cami) }) : T_('Cerca per nom…');
  setTimeout(() => inp.focus(), 30);
}
function tancaCerca(repinta = true) {
  if ($('cap-cerca').hidden) return;
  $('cap-cerca').hidden = true; $('cap-normal').hidden = false;
  const t = T(); const hiHavia = !!t.filtre; t.filtre = '';
  if (repinta && hiHavia) refresca({ nomesActiu: true });
}
let tFiltre = 0;
$('b-cerca').onclick = () => obreCerca();
$('b-cerca-tanca').onclick = () => tancaCerca();
$('cerca').oninput = () => {
  const v = vistaAra();
  if (!VISTES[v.tipus]?.filtrable) return;
  clearTimeout(tFiltre); tFiltre = setTimeout(() => { T().filtre = $('cerca').value.trim(); refresca({ nomesActiu: true }); }, 160);
};
function cercaFonda() {
  const text = $('cerca').value.trim();
  if (!text) return;
  const v = vistaAra();
  const cami = v.tipus === 'carpeta' || v.tipus === 'cerca' ? v.cami : arrelInterna();
  $('cerca').blur();
  ves({ tipus: 'cerca', cami, text });
}
$('b-cerca-fes').onclick = cercaFonda;
$('cerca').onkeydown = (e) => { if (e.key === 'Enter') cercaFonda(); };

// ---------------------------------------------------------------- paperera
async function pintaPaperera({ el, t, viu }) {
  const r = await fs.paperera();
  if (!viu()) return;
  t.llistat = r.arxius.sort((a, b) => b.t - a.t).map((a) => ({ ...a, mod: a.t, paperera: true }));
  const total = t.llistat.reduce((s, a) => s + (a.mida || 0), 0);
  el.innerHTML = `<div class="franja-pap">${esc(T_('Els arxius esborrats es guarden aquí fins que buides la paperera. Toca un element per restaurar-lo.'))}</div>
    ${t.llistat.length ? `<div class="info-fila"><span>${esc(elements(t.llistat.length))} · ${esc(mida(total))}</span><span class="espai"></span>
      <button type="button" data-accio="buida" class="perill">${icPetit('paperera')}${esc(T_('Buida-la'))}</button></div>
      ${llistaHTML(t.llistat, { graella: false, det: (a) => [a.orig ? T_('De: {c}', { c: relatiu(pare(a.orig)) }) : '', data(a.t), a.dir ? '' : mida(a.mida)].filter(Boolean).join(' · ') }, t)}`
    : buit(T_('La paperera és buida.'), 'paperera')}`;
  observaMinis(el);
}
accionsVista.buida = async () => {
  const l = T().llistat;
  if (!l.length) return;
  if (!(await confirma(T_('Buida la paperera'), T_('S\'esborraran per sempre {n}. No es podran recuperar.', { n: elements(l.length) }), T_('Esborra per sempre'), true))) return;
  try { await ambProgres(T_('Esborrant…'), () => fs.buidaPaperera([]), { cancelable: false }); avis(T_('Paperera buidada')); } catch (e) { error(e); }
  refresca();
};
async function restaura(camins) {
  try { await ambProgres(T_('Restaurant…'), () => fs.restaura(camins), { cancelable: false }); avis(T_('Restaurat: {n}', { n: elements(camins.length) })); } catch (e) { error(e); }
  surtSeleccio(false); refresca();
}
export async function esborraPerSempre(camins, { pregunta: preg = true } = {}) {
  if (preg && !(await confirma(T_('Esborra per sempre'), T_('S\'esborraran per sempre {n}. No es podran recuperar.', { n: elements(camins.length) }), T_('Esborra per sempre'), true))) return false;
  const pap = vistaAra().tipus === 'paperera';
  try {
    await ambProgres(T_('Esborrant…'), () => (pap ? fs.buidaPaperera(camins) : fs.esborra(camins)), { cancelable: false });
    camins.forEach((c) => E.fora.add(c));
    avis(T_('Esborrat: {n}', { n: elements(camins.length) }));
  } catch (e) { error(e); }
  surtSeleccio(false); refresca();
  return true;
}

// ---------------------------------------------------------------- analitzar l'espai
async function pintaAnalitza(ctx) {
  const { el, t, v, viu } = ctx;
  el.innerHTML = carregant(T_('Mirant què ocupa espai…'), true);
  const treu = onProgres((p) => { if (p.op === 'analitza') { const x = el.querySelector('.carregant-text'); if (x) x.textContent = `${T_('Analitzant…')} ${p.fet}/${p.total} · ${p.nom}`; } });
  let r;
  try { r = await fs.analitza(v.cami); } finally { treu(); }
  if (!viu()) return;
  if (r.cancelat) { cancelatEnrere(ctx); return; }
  const fills = r.fills.filter((a) => C.ocults || !a.ocult || a.mida > 50e6).sort((a, b) => b.mida - a.mida);
  const max = Math.max(1, ...fills.map((a) => a.mida));
  t.llistat = [...fills, ...r.grans];
  const u = unitatDe(v.cami);
  const esArrel = u && u.cami === v.cami;
  el.innerHTML = `<div class="analisi-total"><b>${esc(mida(r.total))}</b><span class="suau petit">${esc(T_('a «{c}»', { c: relatiu(v.cami) }))}${esArrel && u.total ? ' · ' + esc(T_('{l} lliures', { l: mida(u.lliure) })) : ''}</span></div>
    ${esArrel && u.total ? `<div class="seccio"><div class="barra-espai${1 - u.lliure / u.total > .9 ? ' ple' : ''}"><div style="width:${(100 * (1 - u.lliure / u.total)).toFixed(1)}%"></div></div></div>` : ''}
    <h3 class="seccio">${esc(T_('Per carpetes'))}</h3>
    <div>${fills.map((a, i) => `<div class="bar-fila" data-i="${i}" data-c="${esc(a.cami)}">${icona(a)}<div class="txt">
      <div class="nom"><span>${esc(a.nom)}</span><span>${esc(mida(a.mida))}</span></div>
      <div class="bar"><div style="width:${((100 * a.mida) / max).toFixed(1)}%"></div></div></div></div>`).join('') || buit(T_('Aquesta carpeta és buida.'))}</div>
    ${r.grans.length ? `<h3 class="seccio">${esc(T_('Els arxius més grans'))}</h3>${llistaHTML(r.grans, { cami: true, graella: false, des: fills.length }, t)}` : ''}`;
  observaMinis(el);
}

// ---------------------------------------------------------------- registre de vistes
export const VISTES = {
  llocs: { titol: () => T_('Carpetes'), pinta: pintaInici, ic: 'carpeta-nova' },
  inici: { pinta: pintaInici },
  carpeta: { titol: (v) => nomCarpeta(v.cami), pinta: pintaCarpeta, molles: true, filtrable: true, ic: 'carpeta-nova' },
  categoria: { titol: (v) => nomCategoria(v.cat), pinta: pintaCategoria, filtrable: true, ic: 'mostra' },
  cerca: { titol: (v) => T_('«{t}»', { t: v.text }), pinta: pintaCerca, molles: true, ic: 'cerca' },
  paperera: { titol: () => T_('Paperera'), pinta: pintaPaperera, ic: 'paperera', barra: 'paperera' },
  analitza: { titol: () => T_('Espai ocupat'), pinta: pintaAnalitza, molles: true, ic: 'grafic' },
  ...EINES,
};

// ---------------------------------------------------------------- tocar, mantenir premut, seleccionar
let premut = null;
iniciaDit($('vista'), preparaDit);
for (const el of [$('vista'), $('vista2')]) {
  el.addEventListener('pointerdown', (e) => {
    activa(panellDe(el));
    const f = e.target.closest('[data-i]');
    if (!f || e.target.closest('[data-mes]') || e.button > 0) return;
    premut = { el: f, x: e.clientX, y: e.clientY, llarg: false, t: setTimeout(() => {
      premut.llarg = true; vibra(25);
      const a = T().llistat[Number(f.dataset.i)];
      if (!a || VISTES[vistaAra().tipus]?.senseSeleccio) return;
      if (!T().seleccionant) entraSeleccio();
      commuta(a.cami);
    }, 480) };
  });
  el.addEventListener('pointermove', (e) => { if (premut && Math.hypot(e.clientX - premut.x, e.clientY - premut.y) > 12) { clearTimeout(premut.t); premut = null; } });
  el.addEventListener('pointercancel', () => { if (premut) clearTimeout(premut.t); premut = null; });
  el.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-i]')) e.preventDefault(); });
  el.addEventListener('click', (e) => {
    activa(panellDe(el));
    if (clicVista(e)) return;
    const mes = e.target.closest('[data-mes]');
    if (mes) { e.stopPropagation(); const a = T().llistat[Number(mes.dataset.mes)]; if (a) fullaArxiu(a); return; }
    const f = e.target.closest('[data-i]');
    if (!f) return;
    const llarg = premut?.llarg; if (premut) clearTimeout(premut.t); premut = null;
    if (llarg) return;
    const a = T().llistat[Number(f.dataset.i)];
    if (!a) return;
    if (T().seleccionant) { commuta(a.cami); return; }
    obre(a);
  });
}

export function entraSeleccio() { T().seleccionant = true; tancaCerca(false); actualitzaSeleccio(); }
export function surtSeleccio(repinta = true, t = T()) {
  if (!t.seleccionant && !t.sel.size) return;
  t.seleccionant = false; t.sel.clear();
  if (t !== T()) return;
  document.body.classList.remove('seleccionant');
  if (repinta) actualitzaSeleccio();
  else { $('cap-sel').hidden = true; $('cap-normal').hidden = !$('cap-cerca').hidden; }
}
export function commuta(cami) {
  const t = T();
  if (t.sel.has(cami)) t.sel.delete(cami); else t.sel.add(cami);
  if (!t.sel.size) { surtSeleccio(); return; }
  actualitzaSeleccio();
}
export function selecciona(camins) {
  const t = T();
  if (!camins.length) return;
  if (!t.seleccionant) t.seleccionant = true;
  t.sel.clear(); camins.forEach((c) => t.sel.add(c));
  actualitzaSeleccio();
}
export function seleccionaTot() { selecciona(T().llistat.map((a) => a.cami)); }
export function actualitzaSeleccio() {
  const t = T();
  for (const el of EL().querySelectorAll('[data-c]')) el.classList.toggle('sel', t.sel.has(el.dataset.c));
  document.body.classList.toggle('seleccionant', t.seleccionant);
  $('cap-sel').hidden = !t.seleccionant;
  $('cap-normal').hidden = t.seleccionant || !$('cap-cerca').hidden;
  pintaBarres();
  if (!t.seleccionant) return;
  const sel = seleccionats();
  const m = sel.reduce((s, a) => s + (a.dir ? 0 : a.mida || 0), 0);
  $('sel-n').textContent = (t.sel.size === 1 ? T_('1 seleccionat') : T_('{n} seleccionats', { n: nombre(t.sel.size) })) + (m ? ` · ${mida(m)}` : '');
  pintaBarraSel();
}
export const seleccionats = () => { const t = T(); return t.llistat.filter((a) => t.sel.has(a.cami)).filter((a, i, l) => l.findIndex((b) => b.cami === a.cami) === i); };
$('b-sel-tanca').onclick = () => surtSeleccio();
$('b-sel-tot').onclick = () => {
  const t = T();
  if (t.llistat.every((a) => t.sel.has(a.cami))) { surtSeleccio(); return; }
  seleccionaTot();
};

const BARRES = {
  normal: () => [['copia', 'copia', T_('Copia')], ['mou', 'retalla', T_('Mou')], ['comparteix', 'comparteix', T_('Comparteix')], ['paperera', 'paperera', T_('Esborra')], ['mes', 'menu', T_('Més')]],
  paperera: () => [['restaura', 'restaura', T_('Restaura')], ['esborra', 'paperera', T_('Esborra')]],
};
function pintaBarraSel() {
  const def = VISTES[vistaAra().tipus] || {};
  const bs = def.barraSel ? def.barraSel() : BARRES[def.barra || 'normal']();
  $('barra-sel').innerHTML = bs.map(([id, ic, text]) => `<button type="button" data-sel="${id}"><svg class="ic"><use href="#i-${ic}"/></svg>${esc(text)}</button>`).join('');
}
$('barra-sel').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-sel]'); if (!b) return;
  const sel = seleccionats();
  if (!sel.length) return;
  const k = b.dataset.sel;
  const def = VISTES[vistaAra().tipus] || {};
  if (def.fesSel) { def.fesSel(k, sel); return; }
  if (k === 'restaura') return restaura(sel.map((a) => a.cami));
  if (k === 'esborra') return esborraPerSempre(sel.map((a) => a.cami));
  if (k === 'copia' || k === 'mou') return aPorta(sel, k === 'mou');
  if (k === 'comparteix') return comparteix(sel);
  if (k === 'paperera') return esborra(sel);
  if (k === 'mes') return mesSeleccio(sel);
});

const altreCarpeta = () => { if (!C.doble) return null; const v = vistaAra(T(1 - E.actiu)); return v.tipus === 'carpeta' ? v.cami : null; };
const esComprimit = (a) => !a.dir && ['zip', 'comprimit'].includes(tipus(a));

async function mesSeleccio(sel) {
  const u = sel.length === 1 ? sel[0] : null;
  const v = vistaAra();
  const alt = altreCarpeta();
  const k = await fulla(sel.length === 1 ? sel[0].nom : T_('{n} seleccionats', { n: sel.length }), [
    alt && { id: 'copiaaltre', text: T_("Copia a l'altre panell"), ic: 'copia' },
    alt && { id: 'moualtre', text: T_("Mou a l'altre panell"), ic: 'retalla' },
    { id: 'reanomena', text: u ? T_('Canvia el nom') : T_('Canvia el nom a tots'), ic: 'reanomena' },
    { id: 'comprimeix', text: T_('Comprimeix en un ZIP'), ic: 'zip' },
    u && esComprimit(u) && { id: 'extreu', text: T_('Extreu aquí'), ic: 'extreu' },
    u && !u.dir && { id: 'obreamb', text: T_('Obre amb…'), ic: 'obre' },
    u && u.dir && { id: 'favorit', text: esFavorit(u.cami) ? T_('Treu dels favorits') : T_('Afegeix als favorits'), ic: 'estrella' },
    u && v.tipus !== 'carpeta' && { id: 'mostra', text: T_('Mostra a la seva carpeta'), ic: 'mostra' },
    { id: 'caixa', text: T_('Mou a la carpeta segura'), ic: 'cadenat' },
    u && { id: 'cami', text: T_('Copia la ubicació'), ic: 'cami' },
    { id: 'propietats', text: T_('Propietats'), ic: 'info' }, '-',
    { id: 'esborra', text: T_('Esborra per sempre'), ic: 'paperera', perill: true },
  ]);
  if (!k) return;
  accioArxius(k, sel);
}

// ---------------------------------------------------------------- full d'accions d'un arxiu (botó ⋮)
export async function fullaArxiu(a) {
  const def = VISTES[vistaAra().tipus] || {};
  if (def.fulla) { def.fulla(a); return; }
  if (a.paperera) {
    const k = await fulla(a.nom, [
      { id: 'restaura', text: a.orig ? T_('Restaura a «{c}»', { c: relatiu(pare(a.orig)) }) : T_('Restaura'), ic: 'restaura' },
      { id: 'esborra', text: T_('Esborra per sempre'), ic: 'paperera', perill: true }]);
    if (k === 'restaura') restaura([a.cami]); else if (k === 'esborra') esborraPerSempre([a.cami]);
    return;
  }
  const v = vistaAra();
  const alt = altreCarpeta();
  const k = await fulla(a.nom, [
    !a.dir && { id: 'obre', text: T_('Obre'), ic: 'ull' },
    a.dir && { id: 'obretab', text: T_('Obre en una pestanya nova'), ic: 'afegeix' },
    !a.dir && { id: 'obreamb', text: T_('Obre amb…'), ic: 'obre' },
    esComprimit(a) && { id: 'extreu', text: T_('Extreu aquí'), ic: 'extreu' },
    !a.dir && { id: 'comparteix', text: T_('Comparteix'), ic: 'comparteix' }, '-',
    alt && { id: 'copiaaltre', text: T_("Copia a l'altre panell"), ic: 'copia' },
    alt && { id: 'moualtre', text: T_("Mou a l'altre panell"), ic: 'retalla' },
    { id: 'copia', text: T_('Copia'), ic: 'copia' },
    { id: 'mou', text: T_('Mou'), ic: 'retalla' },
    { id: 'reanomena', text: T_('Canvia el nom'), ic: 'reanomena' },
    { id: 'comprimeix', text: T_('Comprimeix en un ZIP'), ic: 'zip' },
    a.dir && { id: 'favorit', text: esFavorit(a.cami) ? T_('Treu dels favorits') : T_('Afegeix als favorits'), ic: 'estrella' },
    a.dir && { id: 'analitza', text: T_('Què ocupa espai aquí?'), ic: 'grafic' },
    v.tipus !== 'carpeta' && { id: 'mostra', text: T_('Mostra a la seva carpeta'), ic: 'mostra' },
    { id: 'caixa', text: T_('Mou a la carpeta segura'), ic: 'cadenat' },
    { id: 'cami', text: T_('Copia la ubicació'), ic: 'cami' },
    { id: 'selecciona', text: T_('Selecciona'), ic: 'tot' },
    { id: 'propietats', text: T_('Propietats'), ic: 'info' }, '-',
    { id: 'paperera', text: T_('Esborra'), ic: 'paperera', perill: true },
  ]);
  if (!k) return;
  if (k === 'obre') return obre(a);
  if (k === 'obretab') return obreTab({ tipus: 'carpeta', cami: a.cami });
  if (k === 'selecciona') { entraSeleccio(); commuta(a.cami); return; }
  accioArxius(k, [a]);
}

async function accioArxius(k, sel) {
  const u = sel[0];
  switch (k) {
    case 'reanomena': return sel.length > 1 ? reanomenaVaris(sel) : reanomena(u);
    case 'comprimeix': return comprimeix(sel);
    case 'extreu': return extreu(u);
    case 'obreamb': return obreAmb(u);
    case 'comparteix': return comparteix(sel);
    case 'copia': return aPorta(sel, false);
    case 'mou': return aPorta(sel, true);
    case 'copiaaltre': return enganxa(altreCarpeta(), { mou: false, camins: sel.map((a) => a.cami), noms: sel.map((a) => a.nom), de: pare(u.cami) });
    case 'moualtre': return enganxa(altreCarpeta(), { mou: true, camins: sel.map((a) => a.cami), noms: sel.map((a) => a.nom), de: pare(u.cami) });
    case 'favorit': return commutaFavorit(u);
    case 'analitza': return ves({ tipus: 'analitza', cami: u.cami });
    case 'mostra': return ves({ tipus: 'carpeta', cami: pare(u.cami), ressalta: u.cami });
    case 'caixa': return aLaCaixa(sel);
    case 'cami': try { await navigator.clipboard.writeText(u.cami); avis(T_('Ubicació copiada')); } catch { avis(u.cami, 5000); } return;
    case 'propietats': return propietats(sel);
    case 'paperera': return esborra(sel);
    case 'esborra': return esborraPerSempre(sel.map((a) => a.cami));
  }
}

// ---------------------------------------------------------------- obrir
export function obre(a) {
  if (E.tria && !a.dir && !a.paperera && !String(a.cami || '').startsWith('caixa:')) { triaArxiu(a); return; }
  const def = VISTES[vistaAra().tipus] || {};
  if (def.obre) { def.obre(a); return; }
  if (a.dir) {
    if (vistaAra().tipus === 'analitza') ves({ tipus: 'analitza', cami: a.cami });
    else ves({ tipus: 'carpeta', cami: a.cami });
    return;
  }
  if (a.paperera) { fullaArxiu(a); return; }
  V.obre(a, T().llistat.filter((x) => !x.dir));
}
export async function obreAmb(a) {
  try { await fs.obre(a.cami, { tria: true }); } catch (e) { error(e); }
}
export async function comparteix(sel) {
  const fitxers = sel.filter((a) => !a.dir);
  if (!fitxers.length) { error({ code: 'BUIT' }); return; }
  try { await fs.comparteix(fitxers.map((a) => a.cami)); } catch (e) { error(e); }
}

// ---------------------------------------------------------------- crear, canviar el nom
export function nomValid(nom) {
  if (!nom) return T_('Escriu un nom.');
  if (/[/\\:*?"<>|]/.test(nom) || nom === '.' || nom === '..') return T_("El nom no pot tenir cap d'aquests caràcters: / : * ? < > |");
  return '';
}
async function novaCarpeta() {
  const d = dirActual(); if (!d) return;
  const nom = await pregunta(T_('Carpeta nova'), T_('Carpeta nova'), { ok: T_('Crea') });
  if (nom == null) return;
  const er = nomValid(nom); if (er) { avis(er); return; }
  try { const r = await fs.creaCarpeta(uneix(d, nom)); refresca({ ressalta: r.cami }); } catch (e) { error(e); }
}
async function nouText() {
  const d = dirActual(); if (!d) return;
  const nom0 = T_('Nota') + '.txt';
  let nom = await pregunta(T_('Arxiu de text nou'), nom0, { ok: T_('Crea'), selecciona: base(nom0).length });
  if (nom == null) return;
  const er = nomValid(nom); if (er) { avis(er); return; }
  if (!ext(nom)) nom += '.txt';
  const cami = uneix(d, nom);
  if (await fs.existeix(cami)) { error({ code: 'JA_EXISTEIX' }); return; }
  try { const r = await fs.escriuText(cami, ''); await refresca({ ressalta: r.cami }); V.obre(r, [r], { edita: true }); } catch (e) { error(e); }
}
async function reanomena(a) {
  const nom = await pregunta(T_('Canvia el nom'), a.nom, { ok: T_('Canvia'), selecciona: a.dir ? a.nom.length : base(a.nom).length });
  if (nom == null || nom === a.nom) return;
  const er = nomValid(nom); if (er) { avis(er); return; }
  if (!a.dir && ext(a.nom) && ext(nom) !== ext(a.nom)) {
    const ok = await confirma(T_("Canviar l'extensió?"), esc(T_("Si canvies «.{a}» per «.{b}», potser l'arxiu ja no s'obrirà bé.", { a: ext(a.nom), b: ext(nom) || '' })), T_('Canvia-la igualment'));
    if (!ok) return;
  }
  try {
    const r = await fs.reanomena(a.cami, nom);
    canviaCamiFavorit(a.cami, r);
    E.fora.add(a.cami);
    surtSeleccio(false); refresca({ ressalta: r.cami });
  } catch (e) { error(e); }
}
export function canviaCamiFavorit(vell, r) {
  const f = C.favorits.find((x) => x.cami === vell); if (f) { f.cami = r.cami; f.nom = r.nom; desa(); }
}
$('fab').onclick = async () => {
  const k = await fulla('', [{ id: 'carpeta', text: T_('Carpeta nova'), ic: 'carpeta-nova' }, { id: 'text', text: T_('Arxiu de text nou'), ic: 'text-nou' }]);
  if (k === 'carpeta') novaCarpeta(); else if (k === 'text') nouText();
};

// ---------------------------------------------------------------- copiar, moure, enganxar
function aPorta(sel, mou) {
  E.porta = { mou, camins: sel.map((a) => a.cami), noms: sel.map((a) => a.nom), de: pare(sel[0].cami) };
  surtSeleccio();
  pintaBarres();
  if (altreCarpeta()) avis(mou ? T_("Toca «Mou aquí» a la carpeta de destinació (o fes servir «Mou a l'altre panell»).") : T_("Toca «Enganxa aquí» a la carpeta de destinació (o fes servir «Copia a l'altre panell»)."), 3800);
  else avis(mou ? T_('Ara obre la carpeta on els vols moure i toca «Mou aquí».') : T_('Ara obre la carpeta on els vols copiar i toca «Enganxa aquí».'), 3800);
}
$('b-enganxa-no').onclick = () => { if (E.porta?.rebuts) fs.descartaCompartits(); E.porta = null; pintaBarres(); };
$('b-enganxa').onclick = () => {
  const d = dirActual(); if (!d || !E.porta || obert.ocupat) return;
  if (E.porta.rebuts) { desaRebuts(d); return; }
  enganxa(d, E.porta, true);
};
async function enganxa(d, P, delPortapapers = false) {
  if (!d || !P || obert.ocupat) return;
  let conflicte = 'reanomena';
  if (P.de !== d) {
    let actuals = [];
    try { actuals = (await fs.llista(d)).arxius; } catch { /* res */ }
    const existents = new Set(actuals.map((a) => a.nom.toLowerCase()));
    const repetits = P.noms.filter((n) => existents.has(n.toLowerCase()));
    if (repetits.length) {
      const r = await fulla(repetits.length === 1 ? T_('Ja hi ha «{n}» en aquesta carpeta', { n: repetits[0] }) : T_('Ja hi ha {n} elements amb el mateix nom', { n: repetits.length }), [
        { id: 'reanomena', text: T_('Mantén els dos (posa-hi un número)'), ic: 'copia' },
        { id: 'substitueix', text: T_('Substitueix els que hi ha'), ic: 'actualitza', perill: true },
        { id: 'salta', text: T_('No els copiïs'), ic: 'tanca' }]);
      if (!r) return;
      conflicte = r;
    }
  } else if (P.mou) { avis(T_('Ja són en aquesta carpeta.')); return; }
  try {
    const r = await ambProgres(P.mou ? T_('Movent…') : T_('Copiant…'), () => fs.copia(P.camins, d, P.mou, conflicte));
    if (delPortapapers) E.porta = null;
    surtSeleccio(false);
    if (P.mou) P.camins.forEach((c) => E.fora.add(c));
    if (r.cancelat) avis(T_('Cancel·lat')); else avis(P.mou ? T_('Mogut: {n}', { n: elements(r.fets) }) : T_('Copiat: {n}', { n: elements(r.fets) }));
  } catch (e) { error(e); }
  refresca();
}

// ---------------------------------------------------------------- arxius rebuts d'altres apps
export function mostraRebuts(arxius) {
  E.porta = { rebuts: true, n: arxius.length, noms: arxius.map((a) => a.nom) };
  pintaBarres();
}
export async function desaRebuts(d) {
  try {
    const r = await ambProgres(T_('Desant…'), () => fs.desaCompartits(d, `${T_('Text')} ${new Date().toISOString().slice(0, 10)}.txt`));
    if (r.cancelat) { avis(T_('Cancel·lat')); return; }
    E.porta = null;
    avis(T_('Desat: {n}', { n: elements(r.camins.length) }));
    if (dirActual() === d) refresca({ ressalta: r.camins[0] }); else ves({ tipus: 'carpeta', cami: d, ressalta: r.camins[0] });
  } catch (e) { error(e); }
}

// ---------------------------------------------------------------- esborrar
export async function esborra(sel) {
  const n = sel.length;
  const r = await dialeg({
    titol: T_('Esborrar?'),
    html: `<p>${esc(n === 1 ? T_('«{n}» anirà a la paperera.', { n: sel[0].nom }) : T_('{n} aniran a la paperera.', { n: elements(n) }))}</p>
      <p class="suau petit">${esc(T_("Des de la paperera els pots recuperar mentre no la buidis."))}</p>`,
    botons: [{ text: T_('Cancel·la'), valor: null, classe: 'discret' }, { text: T_('Esborra per sempre'), valor: 'sempre', classe: 'perill' },
      { text: T_('A la paperera'), valor: 'paperera', classe: 'primari' }],
  });
  if (!r) return false;
  if (r === 'sempre') return esborraPerSempre(sel.map((a) => a.cami), { pregunta: false });
  try {
    await ambProgres(T_('Movent a la paperera…'), () => fs.aLaPaperera(sel.map((a) => a.cami)), { cancelable: false });
    const camins = sel.map((a) => a.cami);
    camins.forEach((c) => E.fora.add(c));
    if (E.porta && !E.porta.rebuts) { E.porta.camins = E.porta.camins.filter((c) => !camins.includes(c)); if (!E.porta.camins.length) E.porta = null; }
    avis(T_('A la paperera: {n}', { n: elements(n) }));
  } catch (e) { error(e); }
  surtSeleccio(false); refresca();
  return true;
}

// ---------------------------------------------------------------- ZIP, RAR, 7z
async function comprimeix(sel) {
  const lloc = dirActual() || pare(sel[0].cami);
  const nom0 = (sel.length === 1 ? (sel[0].dir ? sel[0].nom : base(sel[0].nom)) : nomCarpeta(lloc)) + '.zip';
  let nomI, pwI, chk;
  const r = await dialeg({
    titol: T_('Comprimeix en un ZIP'),
    html: `<label class="camp"><span>${esc(T_('Nom del ZIP (es desarà a «{c}»)', { c: relatiu(lloc) }))}</span><input type="text" id="zip-nom" autocomplete="off" spellcheck="false" value="${esc(nom0)}"></label>
      <label class="opcio"><span>${esc(T_('Protegeix-lo amb contrasenya'))}</span><input type="checkbox" id="zip-chk"></label>
      <label class="camp" id="zip-pw-c" hidden><span>${esc(T_('Contrasenya (xifratge AES-256)'))}</span><input type="text" id="zip-pw" autocomplete="off" spellcheck="false"></label>
      <p class="suau petit" id="zip-nota" hidden>${esc(T_("Apunta-te-la: sense la contrasenya no es pot obrir. A Windows, alguns ZIP amb AES s'obren amb 7-Zip."))}</p>`,
    botons: [{ text: T_('Cancel·la'), valor: null, classe: 'discret' }, { text: T_('Comprimeix'), classe: 'primari', valor: () => {
      const n = nomI.value.trim(); const er = nomValid(n); if (er) { avis(er); return undefined; }
      if (chk.checked && !pwI.value) { avis(T_('Escriu una contrasenya.')); return undefined; }
      return { nom: ext(n) === 'zip' ? n : n + '.zip', pw: chk.checked ? pwI.value : '' };
    } }],
    enObrir: (cos) => {
      nomI = cos.querySelector('#zip-nom'); pwI = cos.querySelector('#zip-pw'); chk = cos.querySelector('#zip-chk');
      setTimeout(() => { nomI.focus(); nomI.setSelectionRange(0, base(nom0).length); }, 60);
      chk.onchange = () => { cos.querySelector('#zip-pw-c').hidden = cos.querySelector('#zip-nota').hidden = !chk.checked; if (chk.checked) pwI.focus(); };
    },
  });
  if (!r) return;
  try {
    const z = await ambProgres(T_('Comprimint…'), () => fs.comprimeix(sel.map((a) => a.cami), uneix(lloc, r.nom), r.pw));
    surtSeleccio(false);
    if (z.cancelat) { avis(T_('Cancel·lat')); return; }
    avis(T_('ZIP creat: {n} ({m})', { n: z.nom, m: mida(z.mida) }), 3500);
    if (dirActual() === lloc) refresca({ ressalta: z.cami });
  } catch (e) { error(e); }
}

/** Extreu un ZIP/RAR/7z/tar. Si té contrasenya, la demana (i la torna a demanar si és incorrecta). */
export async function extreu(a, pw0) {
  // un arxiu obert des d'una altra app (còpia temporal): s'extreu a Descàrregues
  const lloc = a.temporal ? (E.descarregues || uneix(arrelInterna(), 'Download')) : pare(a.cami);
  const desti = uneix(lloc, nomExtraccio(a.nom));
  let pw = pw0 || '';
  for (;;) {
    try {
      const r = await ambProgres(T_('Extraient…'), () => fs.descomprimeix(a.cami, desti, pw));
      if (r.cancelat) { avis(T_('Cancel·lat')); refresca(); return null; }
      avis(T_('Extret a «{n}»', { n: r.nom }), 3200);
      surtSeleccio(false);
      if (dirActual() === pare(a.cami)) refresca({ ressalta: r.cami });
      return r;
    } catch (e) {
      if (e.code === 'CONTRASENYA' || e.code === 'CONTRASENYA_MALA') {
        const p = await pregunta(T_('Contrasenya'), '', { tipus: 'password', ok: T_('Extreu'),
          text: esc(e.code === 'CONTRASENYA_MALA' ? T_('La contrasenya no és correcta. Torna-ho a provar.') : T_('«{n}» està protegit amb contrasenya.', { n: a.nom })) });
        if (!p) return null;
        pw = p; continue;
      }
      error(e); return null;
    }
  }
}

// ---------------------------------------------------------------- favorits
const esFavorit = (cami) => C.favorits.some((f) => f.cami === cami);
function commutaFavorit(a) {
  const i = C.favorits.findIndex((f) => f.cami === a.cami);
  if (i >= 0) { C.favorits.splice(i, 1); avis(T_('Tret dels favorits')); } else { C.favorits.push({ cami: a.cami, nom: a.nom || nomCarpeta(a.cami) }); avis(T_('Afegit als favorits: el trobaràs a l\'inici')); }
  desa(); surtSeleccio();
}

// ---------------------------------------------------------------- propietats
export async function propietats(sel) {
  if (sel.length > 1) {
    const r = await Promise.all(sel.map((a) => fs.info(a.cami, true).catch(() => a)));
    const tot = r.reduce((s, x) => s + (x.mida || 0), 0);
    const nf = r.reduce((s, x) => s + (x.dir ? x.nfitxers || 0 : 1), 0);
    dialeg({ titol: T_('Propietats'), html: `<table class="propietats">
      <tr><th>${esc(T_('Elements'))}</th><td>${esc(nombre(sel.length))}</td></tr>
      <tr><th>${esc(T_('Mida total'))}</th><td>${esc(mida(tot))} (${esc(nombre(tot))} B)</td></tr>
      <tr><th>${esc(T_('Arxius'))}</th><td>${esc(nombre(nf))}</td></tr>
      <tr><th>${esc(T_('Ubicació'))}</th><td>${esc(relatiu(pare(sel[0].cami)))}</td></tr></table>`, botons: [{ text: T_("D'acord"), valor: 1, classe: 'primari' }] });
    return;
  }
  const a = sel[0];
  const fila = (k, v, id = '') => `<tr><th>${esc(k)}</th><td${id ? ` id="${id}"` : ''}>${v}</td></tr>`;
  const nomT = { carpeta: T_('Carpeta'), imatge: T_('Imatge'), video: T_('Vídeo'), audio: T_('Àudio'), text: T_('Text'), pdf: 'PDF', zip: 'ZIP',
    comprimit: T_('Arxiu comprimit'), apk: T_('App d\'Android (APK)'), doc: T_('Document'), full: T_('Full de càlcul'), pres: T_('Presentació'),
    llibre: T_('Llibre electrònic'), contacte: T_('Contacte o calendari'), altres: T_('Arxiu') }[tipus(a)];
  dialeg({
    titol: T_('Propietats'),
    html: `<table class="propietats">
      ${fila(T_('Nom'), esc(a.nom))}
      ${fila(T_('Tipus'), esc(nomT + (ext(a.nom) && !a.dir ? ` (.${ext(a.nom)})` : '')))}
      ${fila(T_('Mida'), a.dir ? `<span class="suau">${esc(T_('Calculant…'))}</span>` : `${esc(mida(a.mida))} (${esc(nombre(a.mida))} B)`, 'pr-mida')}
      ${a.dir ? fila(T_('Contingut'), '…', 'pr-cont') : ''}
      ${a.mod ? fila(T_('Modificat'), esc(data(a.mod, true))) : ''}
      ${fila(T_('Ubicació'), esc(pare(a.cami)))}
      <tr id="pr-dim" hidden><th>${esc(T_('Dimensions'))}</th><td></td></tr></table>`,
    botons: [{ text: T_('Copia la ubicació'), valor: 'cami', classe: 'discret' }, { text: T_("D'acord"), valor: 1, classe: 'primari' }],
    enObrir: async (cos) => {
      if (a.dir) {
        try {
          const r = await fs.info(a.cami, true);
          const m = cos.querySelector('#pr-mida'), c = cos.querySelector('#pr-cont');
          if (m) m.textContent = `${mida(r.mida)} (${nombre(r.mida)} B)`;
          if (c) c.textContent = `${r.nfitxers === 1 ? T_('1 arxiu') : T_('{n} arxius', { n: nombre(r.nfitxers || 0) })}, ${r.ncarpetes === 1 ? T_('1 carpeta') : T_('{n} carpetes', { n: nombre(r.ncarpetes || 0) })}`;
        } catch { /* res */ }
      } else if (tipus(a) === 'imatge') {
        const img = new Image();
        img.onload = () => { const tr = cos.querySelector('#pr-dim'); if (tr) { tr.hidden = false; tr.lastElementChild.textContent = `${img.naturalWidth} × ${img.naturalHeight} px`; } };
        img.src = urlDe(a.cami);
      }
    },
  }).then(async (v) => { if (v === 'cami') { try { await navigator.clipboard.writeText(a.cami); avis(T_('Ubicació copiada')); } catch { avis(a.cami, 5000); } } });
}

// ---------------------------------------------------------------- menú de la capçalera
$('b-menu').onclick = async () => {
  const v = vistaAra();
  const def = VISTES[v.tipus] || {};
  const ops = [];
  if (v.tipus === 'carpeta') {
    const vis = EL().querySelector('[data-accio="vista"]')?.dataset.vista || cfgDe(v.cami)?.vista || C.vista;
    ops.push({ id: 'carpeta', text: T_('Carpeta nova'), ic: 'carpeta-nova' }, { id: 'text', text: T_('Arxiu de text nou'), ic: 'text-nou' }, '-',
      { id: 'ordena', text: T_('Ordena per…'), ic: 'ordena' },
      { id: 'vista', text: vis === 'graella' ? T_('Mostra en llista') : T_('Mostra en graella'), ic: vis === 'graella' ? 'llista' : 'graella' },
      { id: 'ocults', text: T_('Mostra els arxius ocults'), ic: 'ull', marcat: C.ocults },
      { id: 'favorit', text: esFavorit(v.cami) ? T_('Treu dels favorits') : T_('Afegeix als favorits'), ic: 'estrella' },
      { id: 'analitza', text: T_('Què ocupa espai aquí?'), ic: 'grafic' },
      { id: 'duplicats', text: T_('Busca duplicats aquí'), ic: 'copia' },
      { id: 'tot', text: T_('Selecciona-ho tot'), ic: 'tot' },
      { id: 'propietats', text: T_('Propietats de la carpeta'), ic: 'info' },
      { id: 'refresca', text: T_('Actualitza'), ic: 'actualitza' }, '-');
  } else if (v.tipus === 'categoria' || v.tipus === 'cerca') {
    ops.push({ id: 'tot', text: T_('Selecciona-ho tot'), ic: 'tot' }, { id: 'refresca', text: T_('Actualitza'), ic: 'actualitza' }, '-');
  } else if (v.tipus === 'paperera') {
    ops.push({ id: 'buida', text: T_('Buida la paperera'), ic: 'paperera', perill: true }, { id: 'restauratot', text: T_('Restaura-ho tot'), ic: 'restaura' }, '-');
  } else if (v.tipus === 'analitza') {
    ops.push({ id: 'refresca', text: T_('Torna a analitzar'), ic: 'actualitza' }, '-');
  } else if (def.menu) {
    ops.push(...def.menu(v), '-');
  } else if (v.tipus === 'inici') {
    ops.push({ id: 'ocults', text: T_('Mostra els arxius ocults'), ic: 'ull', marcat: C.ocults }, '-');
  }
  ops.push({ id: 'tabnova', text: T_('Pestanya nova'), ic: 'afegeix' },
    { id: 'doble', text: T_('Doble panell'), ic: 'doble', marcat: C.doble }, '-',
    { id: 'inici', text: T_('Inici'), ic: 'inici' }, { id: 'opcions', text: T_('Opcions'), ic: 'opcions' }, { id: 'guia', text: T_("Guia d'ús"), ic: 'ajuda' });
  const k = await fulla('', ops);
  switch (k) {
    case null: case undefined: return;
    case 'carpeta': return novaCarpeta();
    case 'text': return nouText();
    case 'ordena': return triaOrdre();
    case 'vista': return accionsVista.vista();
    case 'ocults': C.ocults = !C.ocults; desa(); habitualsCau = null; avis(C.ocults ? T_('Es mostren els arxius ocults') : T_("S'amaguen els arxius ocults")); return refresca();
    case 'favorit': return commutaFavorit({ cami: v.cami, nom: nomCarpeta(v.cami), dir: true });
    case 'analitza': return ves({ tipus: 'analitza', cami: v.cami });
    case 'duplicats': return ves({ tipus: 'duplicats', cami: v.cami });
    case 'tot': return seleccionaTot();
    case 'propietats': return fs.info(v.cami).then((i) => propietats([{ ...i, nom: nomCarpeta(v.cami) }])).catch(error);
    case 'refresca': return refresca();
    case 'buida': return accionsVista.buida();
    case 'restauratot': return T().llistat.length && restaura(T().llistat.map((a) => a.cami));
    case 'tabnova': return obreTab();
    case 'doble': return commutaDoble();
    case 'inici': return anaInici();
    case 'opcions': return opcions();
    case 'guia': return guia();
    default: return def.accioMenu?.(k, v);
  }
};

// ---------------------------------------------------------------- opcions, guia, actualitzacions
function opcions() {
  const L = [['', T_('Automàtic (el del mòbil)')], ['ca', 'Català'], ['es', 'Español'], ['fr', 'Français'], ['en', 'English']];
  dialeg({
    titol: T_('Opcions'),
    html: `<label class="camp"><span>${esc(T_('Llengua'))}</span><select id="op-llengua" data-no-t>${L.map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('')}</select></label>
      <label class="camp"><span>${esc(T_("Vista de les carpetes (si no n'has triat una per a la carpeta)"))}</span><select id="op-vista">
        <option value="llista">${esc(T_('Llista'))}</option><option value="graella">${esc(T_('Graella'))}</option></select></label>
      <label class="opcio"><span>${esc(T_('Mostra els arxius ocults (els que comencen per un punt)'))}</span><input type="checkbox" id="op-ocults"></label>
      <label class="opcio"><span>${esc(T_('Mostra miniatures de fotos, vídeos i documents'))}</span><input type="checkbox" id="op-minis"></label>
      <label class="opcio"><span>${esc(T_('Doblega el full en canviar de carpeta'))}</span><input type="checkbox" id="op-gira"></label>
      <button type="button" id="op-oblida" class="discret">${esc(T_("Oblida l'ordre i la vista de cada carpeta"))}</button>
      <h3>${esc(T_('Actualitzacions'))}</h3>
      <p class="suau petit" data-no-t>Xoriguer Arxius ${VERSIO} · ${NATIU ? 'Android' : 'Web (demo)'}</p>
      <button type="button" id="op-busca"><svg class="ic"><use href="#i-actualitza"/></svg> ${esc(T_('Busca actualitzacions'))}</button>
      <p id="op-versio-res" class="petit" style="min-height:1.2em"></p>
      <h3>${esc(T_("Sobre l'app"))}</h3>
      <p class="suau petit">${esc(T_('Gratuïta, sense anuncis i sense comptes. Els arxius no surten mai del mòbil.'))}</p>`,
    botons: [{ text: T_('Tanca'), valor: 1, classe: 'primari' }],
    enObrir: (cos) => {
      const q = (s) => cos.querySelector(s);
      q('#op-llengua').value = C.llengua || '';
      q('#op-vista').value = C.vista;
      q('#op-ocults').checked = C.ocults; q('#op-minis').checked = C.miniatures;
      q('#op-llengua').onchange = (e) => { C.llengua = e.target.value; desa(); guarda('reobreOpcions', 1); setTimeout(() => location.reload(), 30); };
      q('#op-vista').onchange = (e) => { C.vista = e.target.value; desa(); refresca(); };
      q('#op-ocults').onchange = (e) => { C.ocults = e.target.checked; desa(); habitualsCau = null; refresca(); };
      q('#op-minis').onchange = (e) => { C.miniatures = e.target.checked; desa(); refresca(); };
      q('#op-gira').checked = C.giraFull !== false; q('#op-gira').onchange = (e) => { C.giraFull = e.target.checked; desa(); };
      q('#op-oblida').onclick = () => { C.perCarpeta = {}; desa(); avis(T_('Fet')); refresca(); };
      q('#op-busca').onclick = () => buscaActualitzacio(true);
    },
  });
}
export function guia() {
  dialeg({ titol: T_("Guia d'ús"), html: `<div class="guia" data-no-t>${guiaHTML(I18N.llengua, { natiu: NATIU })}</div>`, botons: [{ text: T_('Tanca'), valor: 1, classe: 'primari' }] });
}
function versioMesNova(a, b) {
  const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) { if ((pa[i] || 0) > (pb[i] || 0)) return true; if ((pa[i] || 0) < (pb[i] || 0)) return false; }
  return false;
}
async function buscaActualitzacio(manual) {
  const res = document.getElementById('op-versio-res');
  const diu = (t) => { if (res) res.textContent = t; };
  if (window.XActualitza?.natiu) { await window.XActualitza.comprova(manual, diu); return; }
  if (!NATIU) { if (manual) diu(T_("La web s'actualitza sola: quan l'obres amb connexió ja tens la darrera versió.")); return; }
  diu(T_('Buscant actualitzacions…'));
  try {
    const j = await (await fetch(URL_VERSIONS, { cache: 'no-store' })).json();
    if (!j.versio || !j.apk || !versioMesNova(j.versio, VERSIO)) { diu(T_('Ja tens la darrera versió ({v}).', { v: VERSIO })); return; }
    if (!manual && llegeix('versioTancada', '') === j.versio) return;
    const v = await dialeg({ titol: T_('Versió nova'), html: `<p>${esc(T_('Hi ha la versió {v} de Xoriguer Arxius (tu tens la {a}).', { v: j.versio, a: VERSIO }))}</p>`,
      botons: [{ text: T_('Més tard'), valor: 'no', classe: 'discret' }, { text: T_('Baixa-la'), valor: 'ok', classe: 'primari' }] });
    if (v === 'ok') window.open(j.apk, '_blank'); else guarda('versioTancada', j.versio);
    diu(T_('Hi ha la versió {v}.', { v: j.versio }));
  } catch { diu(T_("No s'ha pogut comprovar. Tens connexió a Internet?")); }
}

// ---------------------------------------------------------------- botó enrere d'Android i tornar a l'app
function enrereAndroid() {
  if (!$('progres').hidden) return true;
  if (obert.fulla) { obert.fulla(); return true; }
  if (obert.dialeg) { obert.dialeg(); return true; }
  if (V.obert()) { V.tanca(); return true; }
  if (!$('cap-cerca').hidden) { tancaCerca(); return true; }
  if (T().seleccionant) { surtSeleccio(); return true; }
  if (enrere()) return true;
  return false;
}
if (APP) {
  APP.addListener('backButton', () => { if (!enrereAndroid()) { if (E.tria) fs.cancelaTria(); else APP.minimizeApp?.(); } });
  APP.addListener('resume', async () => {
    if (!$('permis').hidden) { const p = await fs.estatPermis(); if (p.concedit) comenca(); return; }
    const v = vistaAra(), def = VISTES[v.tipus] || {};
    if (def.enTornar) { def.enTornar(v); return; }
    if (!obert.ocupat && !V.obert() && !obert.dialeg && !obert.fulla && !def.noRefresquis) refresca();
  });
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') enrereAndroid();
  else if (e.key === 'Backspace' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) { if (!V.obert()) enrere(); }
});

// ---------------------------------------------------------------- arrencada
V.configura({ avis, dialeg, confirma, fulla, error, refresca, esborra, comparteix, propietats, extreu, miniatura, icona, ves, obreAmb, NATIU, ambProgres,
  descarregues: () => E.descarregues || uneix(arrelInterna(), 'Download') });

function restauraTabs() {
  const tabs = Array.isArray(C.tabs) ? C.tabs.filter((t) => t?.pila?.length).slice(0, 8) : [];
  if (!tabs.length) return;
  E.tabs = tabs.map((t) => ({ ...nouTab(), pila: t.pila }));
  const pt = Array.isArray(C.panellsTabs) ? C.panellsTabs : [0, -1];
  E.panells[0].tab = Math.min(Math.max(0, pt[0] | 0), E.tabs.length - 1);
  E.panells[1].tab = pt[1] >= 0 && pt[1] < E.tabs.length ? pt[1] : -1;
}
/** «Obre amb… Xoriguer Arxius» des d'una altra app. */
async function comprovaObert() {
  let r;
  try { r = await fs.obertAmb(); } catch (e) { error(e); return; }
  if (!r?.hiHa) return;
  V.obre(r, [r]);
}
onEsdeveniment('obert', () => comprovaObert());

// ---------------------------------------------------------------- «Tria un fitxer» per a una altra app
// Coincideix amb el tipus que demana l'app (application/json, image/qualsevol, qualsevol cosa...)?
function tipusOk(a, tipus) {
  if (!tipus?.length || tipus.some((t) => t === '*/*' || !t)) return true;
  const e = ext(a.nom);
  const MIME = { json: 'application/json', pdf: 'application/pdf', zip: 'application/zip', txt: 'text/plain', csv: 'text/csv', html: 'text/html',
    jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', heic: 'image/heic',
    mp4: 'video/mp4', mp3: 'audio/mpeg', m4a: 'audio/mp4', apk: 'application/vnd.android.package-archive' };
  const m = MIME[e] || '';
  return tipus.some((t) => (t.endsWith('/*') ? m.startsWith(t.slice(0, -1)) : m === t || (t === 'application/octet-stream')));
}
async function triaArxiu(a) {
  const t = E.tria;
  if (!tipusOk(a, t.tipus)) {
    const ok = await confirma(T_('Tria aquest arxiu?'), esc(T_('«{nom}» no sembla del tipus que demana {app}. El tries igualment?', { nom: a.nom, app: t.app || T_("l'altra app") })), T_('Tria-ho'));
    if (!ok) return;
  }
  try { await fs.retornaTriats([a.cami]); if (!NATIU) avis(T_('Triat: {nom}', { nom: a.nom })); } catch (e) { error(e); }
}
function barraTria() {
  const t = E.tria;
  const b = document.createElement('div');
  b.id = 'barra-tria';
  b.className = 'barra-tria';
  b.innerHTML = `<div class="barra-tria-text" data-no-t>📎 ${esc(t.app ? T_('Tria un arxiu per a {app}', { app: t.app }) : T_('Tria un arxiu'))}</div>
    <div class="barra-tria-botons"><button class="discret" id="tria-altres">${esc(T_('Altres llocs (Drive…)'))}</button><button class="discret" id="tria-cancela">${esc(T_('Cancel·la'))}</button></div>`;
  $('cap').after(b);
  $('tria-cancela').onclick = () => fs.cancelaTria();
  $('tria-altres').onclick = async () => { try { await fs.altresLlocs(); } catch (e) { error(e); } };
  document.body.classList.add('mode-tria');
}

async function comenca() {
  $('permis').hidden = true;
  await carregaUnitats();
  restauraTabs();
  if (C.doble && E.tabs.length >= 2) commutaDoble(true); else { C.doble = false; pintaTots(); }
  try { const t = await fs.modeTria(); if (t?.tria) { E.tria = t; barraTria(); pintaTots(); return; } } catch { /* versió sense el mode tria */ }
  comprovaCompartits();
  comprovaObert();
}
// textos traduïts de la notificació de progrés (la fa el servei natiu); després de triar la llengua
function textosNotificacio() {
  fs.textosNotificacio({
    copia: T_('Copiant…'), aLaPaperera: T_('Movent a la paperera…'), esborra: T_('Esborrant…'), restaura: T_('Restaurant…'), buidaPaperera: T_('Esborrant…'),
    comprimeix: T_('Comprimint…'), descomprimeix: T_('Extraient…'), desaCompartits: T_('Desant…'), copiaApps: T_('Copiant…'),
    caixaAfegeix: T_('Xifrant…'), caixaTreu: T_('Desxifrant…'), feina: T_('Treballant…'), cancela: T_('Cancel·la'), cancelat: T_('Cancel·lat'), acabat: T_('Fet'),
    canal: T_('Operacions amb arxius'), canalFet: T_('Operacions acabades'),
  }).catch(() => {});
}
async function arrenca() {
  let p = { concedit: true };
  try { p = await fs.estatPermis(); } catch { /* res */ }
  if (!p.concedit) {
    $('permis').hidden = false;
    $('b-permis').onclick = async () => {
      try { const r = await fs.demanaPermis(); if (r.concedit) comenca(); } catch (e) { error(e); }
    };
    return;
  }
  comenca();
  if (llegeix('reobreOpcions', 0)) { guarda('reobreOpcions', 0); opcions(); }
}

I18N.posa(C.llengua); document.documentElement.lang = I18N.llengua;
I18N.tradueix(document.body);
textosNotificacio();
arrenca();
if (NATIU) { window.XActualitza?.inicia({ app: 'arxius', versio: VERSIO }); setTimeout(() => buscaActualitzacio(false), 5000); }
else if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

/** «Com el launcher Full»: l'estil i el color que hi té triats. Sense Full, o amb una APK que encara no ho sap mirar, l'opció no surt. */
async function miraFull() {
  let r = { hi: false };
  if (NATIU) try { r = await window.Capacitor.Plugins.LauncherFull.mira(); } catch (e) { if (e?.code !== 'UNIMPLEMENTED') return; }
  window.XTema?.full(r.hi ? r : null);
}
miraFull();
document.addEventListener('visibilitychange', () => { if (!document.hidden) miraFull(); });
