// Xoriguer Galeria — arrencada, vistes (Fotos, Àlbums, Preferides, àlbum, cerca, paperera), selecció, operacions, opcions i actualitzacions.
import * as PL from './plataforma.js';
import * as VIS from './visor.js';
import { Graella } from './graella.js';
import { passa, iniciaDit, acabaGir, posaPermes } from './gir.js';
import { potPartir, posaPartida, mides, segueix, aplica, altDalt, altMin, iniciaDitDalt } from './partida.js';
import { $, T_, esc, ic, plural, llegeix, desa, avis, capa, enrereCapa, dialeg, confirma, demanaText, menu,
  textMesAny, nomMes, textDiaSetmana, textMesCurt, normalitza, mida, inicDia } from './util.js';

export const VERSIO = '1.6.0';

// ---------------- estat ----------------
const O = Object.assign({ cols: 4, agrupa: 'auto', videos: true, records: true, presentacio: 4, llengua: '', ordreAlbums: 'recents', amagats: [], fixats: [], giraFull: true }, llegeix('opcions', {}));
const desaO = () => desa('opcions', O);
const FAV = new Set(llegeix('fav', []));
const desaFav = () => desa('fav', [...FAV]);
const SEL = { actiu: false, keys: new Set() };
let IX = null;                 // {carpetes: Map, items: [], text}
let PER_K = new Map();         // k -> item
let ALBUMS = new Map();        // id -> {id, nom, dir, rel, items:[]}
let VISTA = { nom: 'fotos' };  // vista actual
const PILA = [];               // vistes anteriors (botó enrere)
let GR = null;                 // graella activa
let ITEMS_VISTA = [];          // elements de la vista actual (per al visor i la selecció)
let parcial = false;

// ---------------- model ----------------
function construeix(ix) {
  IX = ix;
  ix.items.sort((a, b) => b.d - a.d || b.id - a.id);
  PER_K = new Map(ix.items.map((x) => [x.k, x]));
  ALBUMS = new Map();
  for (const [id, c] of ix.carpetes) ALBUMS.set(id, { ...c, items: [] });
  for (const it of ix.items) {
    let a = ALBUMS.get(it.b);
    if (!a) { a = { id: it.b, nom: '?', dir: '', rel: '', items: [] }; ALBUMS.set(it.b, a); }
    a.items.push(it);
  }
  for (const [id, a] of ALBUMS) if (!a.items.length) ALBUMS.delete(id);
  // preferides que ja no existeixen
  let canvi = false;
  for (const k of FAV) if (!PER_K.has(k)) { FAV.delete(k); canvi = true; }
  if (canvi) desaFav();
}
const amagat = (b) => O.amagats.includes(b);
const esCaptura = (a) => /screenshot|captur|scree/i.test(a.nom + ' ' + a.dir);
const esCamera = (a) => /\/DCIM\/Camera$/i.test(a.dir) || /^DCIM\/Camera\/?$/i.test(a.rel) || (/^camera$/i.test(a.nom) && /DCIM/i.test(a.dir));
const nomA = (a) => (esCamera(a) ? T_('Càmera') : esCaptura(a) && /^screenshots?$/i.test(a.nom) ? T_('Captures de pantalla') : a.nom);
const nomAlbum = (it) => { const a = ALBUMS.get(it.b); return a ? nomA(a) : ''; };
function itemsFotos() {
  return IX.items.filter((x) => !amagat(x.b) && (O.videos || x.t !== 'v'));
}
function itemsColleccio(id) {
  if (id === 'preferides') return IX.items.filter((x) => FAV.has(x.k));
  if (id === 'videos') return IX.items.filter((x) => x.t === 'v' && !amagat(x.b));
  if (id === 'captures') return IX.items.filter((x) => { const a = ALBUMS.get(x.b); return a && esCaptura(a) && !amagat(x.b); });
  const a = ALBUMS.get(id);
  return a ? a.items : [];
}
function relDe(a) {
  if (a.rel) return a.rel;
  const m = a.dir.match(/^\/storage\/(?:emulated\/\d+|[^/]+)\/(.*)$/);
  return m ? m[1] + '/' : '';
}

// ---------------- vistes ----------------
// Cada canvi de vista passa full (js/gir.js): endavant en entrar a un àlbum o anar a una pestanya de la dreta, enrere al revés.
// Amb la pantalla partida (js/partida.js) només n'hi ha dues: Preferides és el primer àlbum de la segona.
let PARTIDA = false;
let PESTANYES = ['fotos', 'albums', 'preferides'];
const pestanyaActual = () => (PILA.length ? PILA[0].nom : VISTA.nom);
function navega(v, nova = true) {
  acabaGir();
  if (nova) PILA.push({ ...VISTA, ancora: GR?.ancora() });
  surtSel();
  VISTA = v;
  passa($('vista'), 1, () => mostra());
}
function pestanya(nom) {
  acabaGir();
  const d = Math.sign(PESTANYES.indexOf(nom) - PESTANYES.indexOf(pestanyaActual())) || (PILA.length ? -1 : 0);
  PILA.length = 0;
  surtSel();
  VISTA = { nom };
  passa($('vista'), d, () => mostra());
}
function enrereVista() {
  acabaGir();
  const v = PILA.pop();
  if (!v) return false;
  surtSel();
  VISTA = v;
  passa($('vista'), -1, () => mostra(v.ancora));
  return true;
}
/** Lliscar el dit de costat sobre la vista: pestanya del costat, o tornar enrere d'un àlbum (el full segueix el dit). */
function iniciaDitVista() {
  iniciaDit($('vista'), (d) => {
    if (SEL.actiu || VIS.obert() || document.querySelector('.editor, .fons-dialeg, .menu') || !IX) return null;
    const abans = { vista: VISTA, pila: PILA.slice(), ancora: GR?.ancora() };
    let cap;
    if (PILA.length) {
      if (d !== -1) return null;                            // dins d'un àlbum: el dit cap a la dreta torna enrere
      cap = () => { const v = PILA.pop(); VISTA = v; mostra(v.ancora); };
    } else {
      const j = PESTANYES.indexOf(VISTA.nom) + d;
      if (PESTANYES.indexOf(VISTA.nom) < 0 || j < 0 || j >= PESTANYES.length) return null;
      cap = () => { VISTA = { nom: PESTANYES[j] }; mostra(); };
    }
    return {
      viu: true,
      canvia: cap,
      desfes: (torna) => { torna(); PILA.splice(0, PILA.length, ...abans.pila); VISTA = abans.vista; mostra(abans.ancora); },
      confirma: () => {},
      directe: () => { if (PILA.length) enrereVista(); else pestanya(PESTANYES[PESTANYES.indexOf(VISTA.nom) + d]); },
    };
  });
}

function marcaNav() {
  const tab = PILA.length ? PILA[0].nom : VISTA.nom;
  for (const b of $('nav').children) b.classList.toggle('actiu', b.dataset.vista === tab);
}

function tancaGraella() { if (GR) { GR.destrueix(); GR = null; } }

function mostra(ancora) {
  tancaGraella();
  const v = $('vista');
  v.innerHTML = '';
  preparaPartida();
  marcaNav();
  if (!IX) { v.innerHTML = '<div class="carregant"><div class="roda"></div></div>'; return; }
  if (PARTIDA && VISTA.nom === 'albums') { vistaAlbumsPartida(); if (ancora && GR) { GR.vesA(ancora.k, ancora.dy); aplica(); } return; }
  const f = { totsalbums: vistaAlbums, fotos: vistaFotos, albums: vistaAlbums, preferides: () => vistaAlbum('preferides', true), album: () => vistaAlbum(VISTA.id), cerca: vistaCerca, paperera: vistaPaperera }[VISTA.nom];
  (f || vistaFotos)();
  if (ancora && GR) { GR.vesA(ancora.k, ancora.dy); aplica(); }
}

function capVista(titol, compte, botons = '', enrere = true) {
  return `<div class="vista-cap${enrere ? ' amb-enrere' : ''}">${enrere ? `<button class="ic-boto" data-acc="enrere" title="${esc(T_('Enrere'))}">${ic('enrere')}</button>` : ''}
    <h1 data-no-t>${esc(titol)}</h1>${compte != null ? `<span class="compte" data-no-t>${esc(compte)}</span>` : ''}${botons}</div>`;
}

function novaGraella(items, opts = {}) {
  const v = $('vista');
  const d = document.createElement('div');
  d.className = 'desplaca';
  v.appendChild(d);
  if (PARTIDA) segueix(d);
  ITEMS_VISTA = items;
  GR = new Graella(d, items, {
    cols: O.cols, agrupa: opts.agrupa || O.agrupa, cap: opts.cap, sel: SEL, buit: opts.buit,
    esFav: (k) => FAV.has(k), dalt: altDalt, daltMin: altMin,
    onCols: (n) => { O.cols = n; desaO(); },
    onSel: actualitzaSel,
    onObre: opts.onObre || ((i) => obreVisor(ITEMS_VISTA, i)),
  });
  return GR;
}

function buitHtml(icona, titol, text) {
  return `<div class="buit">${ic(icona)}<h2>${esc(titol)}</h2>${text ? `<p>${esc(text)}</p>` : ''}</div>`;
}

// ----- Fotos -----
function vistaFotos() {
  const items = itemsFotos();
  const cap = document.createElement('div');
  if (parcial) {
    cap.innerHTML = `<div class="avis-parcial"><span>${esc(T_('Només veus les fotos que has triat.'))}</span><button class="boto" data-acc="mes-fotos">${esc(T_("Tria'n més"))}</button></div>`;
  }
  const rec = O.records ? records(items) : [];
  if (PARTIDA) { vistaFotosPartida(items, rec, cap); return; }
  if (rec.length) {
    const r = document.createElement('div');
    r.className = 'records';
    r.innerHTML = rec.map((g, i) => `<button class="record" data-rec="${i}"><img alt="" src="${esc(PL.mini(g.items[0], 512))}"><span>${esc(g.titol)}<small>${esc(plural(g.items.length, 'foto', 'fotos'))}</small></span></button>`).join('');
    r.addEventListener('click', (e) => { const b = e.target.closest('[data-rec]'); if (b) obreVisor(rec[+b.dataset.rec].items, 0, { presentacio: false }); });
    cap.appendChild(r);
  }
  novaGraella(items, {
    cap,
    buit: buitHtml('fotos', T_('Encara no hi ha fotos'), T_("Les fotos i els vídeos del mòbil sortiran aquí."))
  });
}

/** Records: fotos del mateix dia (o d'aquesta setmana) d'anys anteriors. */
function records(items) {
  const ara = new Date();
  const any = ara.getFullYear();
  const grups = new Map();
  const avui = (d) => d.getMonth() === ara.getMonth() && d.getDate() === ara.getDate();
  for (const it of items) {
    const d = new Date(it.d);
    if (d.getFullYear() >= any || !avui(d)) continue;
    const n = any - d.getFullYear();
    if (!grups.has(n)) grups.set(n, []);
    grups.get(n).push(it);
  }
  if (!grups.size) {
    // cap foto d'avui: aquesta setmana (±3 dies), també a cavall de cap d'any (el 2 de gener troba el 30 de desembre)
    const avuiT = inicDia(ara);
    for (const it of items) {
      const d = new Date(it.d);
      if (d.getFullYear() >= any) continue;
      for (const ya of [any - 1, any, any + 1]) {
        const n = ya - d.getFullYear();
        if (n < 1) continue;
        if (Math.abs(new Date(ya, d.getMonth(), d.getDate()) - avuiT) > 3.5 * 864e5) continue;
        if (!grups.has(n)) grups.set(n, []);
        grups.get(n).push(it);
        break;
      }
    }
    return [...grups].sort((a, b) => a[0] - b[0]).map(([n, its]) => ({ titol: T_(n === 1 ? 'Aquesta setmana fa 1 any' : 'Aquesta setmana fa {n} anys', { n }), items: its.slice().reverse() }));
  }
  return [...grups].sort((a, b) => a[0] - b[0]).map(([n, its]) => ({ titol: T_(n === 1 ? 'Avui fa 1 any' : 'Avui fa {n} anys', { n }), items: its.slice().reverse() }));
}

// ----- Àlbums -----
function llistaAlbums(ambAmagats = false) {
  const ls = [...ALBUMS.values()].filter((a) => ambAmagats || !amagat(a.id));
  const ord = O.ordreAlbums;
  ls.sort((a, b) => {
    const fa = O.fixats.includes(a.id) || esCamera(a), fb = O.fixats.includes(b.id) || esCamera(b);
    if (fa !== fb) return fa ? -1 : 1;
    if (ord === 'nom') return a.nom.localeCompare(b.nom, undefined, { sensitivity: 'base', numeric: true });
    if (ord === 'mida') return b.items.length - a.items.length;
    return b.items[0].d - a.items[0].d;
  });
  return ls;
}
function vistaAlbums() {
  const v = $('vista');
  const ls = llistaAlbums();
  const nVideos = IX.items.filter((x) => x.t === 'v' && !amagat(x.b)).length;
  const nCaptures = itemsColleccio('captures').length;
  const ordText = { recents: T_('Recents'), nom: T_('Nom'), mida: T_('Quantitat') }[O.ordreAlbums];
  v.innerHTML = `${capVista(T_('Àlbums'), plural(ls.length, 'àlbum', 'àlbums'), `<button class="ic-boto" data-acc="ordre-albums" title="${esc(T_('Ordena') + ': ' + ordText)}">${ic('ordena')}</button>`, VISTA.nom === 'totsalbums')}
  <div class="desplaca"><div class="colleccions">
    <button data-col="preferides">${ic('cor')}${esc(T_('Preferides'))} <small>${FAV.size}</small></button>
    ${nVideos ? `<button data-col="videos">${ic('video')}${esc(T_('Vídeos'))} <small>${nVideos}</small></button>` : ''}
    ${nCaptures ? `<button data-col="captures">${ic('captura')}${esc(T_('Captures de pantalla'))} <small>${nCaptures}</small></button>` : ''}
    ${PL.tePaperera() ? `<button data-acc="paperera">${ic('paperera')}${esc(T_('Paperera'))}</button>` : ''}
    <button data-acc="cerca">${ic('cerca')}${esc(T_('Cerca'))}</button>
  </div>
  <div class="albums">${ls.map((a) => `<button class="album" data-album="${esc(a.id)}">
      <div class="portada"><img alt="" loading="lazy" decoding="async" src="${esc(PL.mini(a.items[0], 256))}">${O.fixats.includes(a.id) ? ic('fixa', 'pin') : ''}</div>
      <b data-no-t>${esc(nomA(a))}</b><small data-no-t>${a.items.length.toLocaleString()}</small></button>`).join('')}</div>
  ${!ls.length ? buitHtml('albums', T_('Cap àlbum'), '') : ''}</div>`;
  const d = v.querySelector('.desplaca');
  d.addEventListener('click', (e) => {
    const c = e.target.closest('[data-col]');
    if (c) { navega({ nom: 'album', id: c.dataset.col }); return; }
    const a = e.target.closest('[data-album]');
    if (a && !(a._premut && performance.now() - a._premut < 700)) navega({ nom: 'album', id: a.dataset.album });
  });
  premutAlbum(d);
}
/** Mantenir premut (o clic dret) un àlbum: el seu menú. */
function premutAlbum(d) {
  let t = 0;
  const menuAlbum = (el) => {
    const id = el.dataset.album, a = ALBUMS.get(id);
    el._premut = performance.now();
    navigator.vibrate?.(15);
    menu(el, [
      { text: O.fixats.includes(id) ? T_('Deixa de fixar') : T_('Fixa a dalt'), ic: 'fixa', fes: () => { O.fixats = O.fixats.includes(id) ? O.fixats.filter((x) => x !== id) : [...O.fixats, id]; desaO(); mostra(); } },
      { text: T_("Amaga l'àlbum"), ic: 'ull-no', fes: () => amagaAlbum(id) },
      { text: T_('Presentació'), ic: 'presentacio', fes: () => obreVisor(a.items, 0, { presentacio: true }) },
      { text: T_('Selecciona-les totes'), ic: 'tots', fes: () => { navega({ nom: 'album', id }); setTimeout(seleccionaTot, 50); } },
    ], { cap: a.nom, sub: a.dir });
  };
  d.addEventListener('touchstart', (e) => { const el = e.target.closest('[data-album]'); if (!el) return; t = setTimeout(() => menuAlbum(el), 480); }, { passive: true });
  d.addEventListener('touchmove', () => clearTimeout(t), { passive: true });
  d.addEventListener('touchend', () => clearTimeout(t), { passive: true });
  d.addEventListener('contextmenu', (e) => { const el = e.target.closest('[data-album]'); if (el) { e.preventDefault(); clearTimeout(t); if (!el._premut || performance.now() - el._premut > 700) menuAlbum(el); } });
}
function amagaAlbum(id) {
  if (!O.amagats.includes(id)) O.amagats.push(id);
  desaO();
  avis(T_("Àlbum amagat. No surt a Fotos ni a Àlbums."), { text: T_('Desfés'), fes: () => { O.amagats = O.amagats.filter((x) => x !== id); desaO(); mostra(); } });
  if (PARTIDA && VISTA.id === id) delete VISTA.id;
  if (VISTA.nom === 'album') enrereVista(); else mostra();
}

// ----- pantalla partida: a dalt l'última setmana o els àlbums, a baix la resta (js/partida.js) -----
let nDalt = 0;              // quantes fotos de la vista són a dalt (les primeres)
let HTML_PARTIT = false;    // com es va pintar l'última vegada
let RECORDS = [];
const MAX_DALT = 150;
function preparaPartida() {
  HTML_PARTIT = potPartir();
  nDalt = 0;
  PESTANYES = HTML_PARTIT ? ['fotos', 'albums'] : ['fotos', 'albums', 'preferides'];
  document.documentElement.classList.toggle('dues-pestanyes', HTML_PARTIT);
  if (HTML_PARTIT && ['album', 'preferides'].includes(VISTA.nom)) {       // un àlbum és la segona pantalla amb aquell àlbum triat
    VISTA = { nom: 'albums', id: VISTA.nom === 'preferides' ? 'preferides' : VISTA.id, antigues: VISTA.antigues };
    PILA.length = 0;
  }
  PARTIDA = HTML_PARTIT && !!IX && ['fotos', 'albums'].includes(VISTA.nom);
  posaPartida(PARTIDA);
  if (!PARTIDA) { $('dalt').innerHTML = ''; $('dalt')._html = ''; return; }
  const f = VISTA.nom === 'fotos';
  $('dalt-boto').innerHTML = `${ic(f ? 'fotos' : 'albums')}<span>${esc(T_(f ? 'Fotos' : 'Àlbums'))}</span><i class="${f ? 'a' : 'b'}"></i>`;
  $('dalt-boto').title = T_(f ? 'Àlbums' : 'Fotos');
}
/** Pinta la part de dalt només si ha canviat (així la tira no salta ni parpelleja quan es torna a escanejar). */
function pintaDalt(tira, dreta, nom) {
  const d = $('dalt'), html = `<div class="tira ${nom}">${tira}</div><div class="dalt-dreta">${dreta}<div class="dalt-botons">
    <button class="ic-boto" data-acc="cerca" title="${esc(T_('Cerca'))}">${ic('cerca')}</button><button class="ic-boto" data-acc="opcions" title="${esc(T_('Opcions'))}">${ic('opcions')}</button></div></div>`;
  if (d._html === html) return;
  const abans = d.querySelector('.tira.' + nom)?.scrollLeft || 0;
  d.innerHTML = html; d._html = html;
  const t = d.querySelector('.tira');
  t.scrollLeft = abans;
  t.addEventListener('scroll', () => diaDeTira(t), { passive: true });
  for (const img of t.querySelectorAll('img')) {
    if (img.complete && img.naturalWidth) img.classList.add('ok');
    else img.addEventListener('load', () => img.classList.add('ok'), { once: true });
  }
  diaDeTira(t);
}
function vistaFotosPartida(items, rec, cap) {
  const des = new Date(inicDia(Date.now())); des.setDate(des.getDate() - 6);
  let n = 0;
  while (n < items.length && items[n].d >= des) n++;
  const setmana = n > 0;
  n = setmana ? Math.min(n, MAX_DALT) : Math.min(20, items.length);
  RECORDS = rec;
  const tira = items.slice(0, n).map((it, i) => `<button class="cel" data-i="${i}" data-k="${esc(it.k)}"><img alt="" ${i > 9 ? 'loading="lazy" ' : ''}decoding="async" draggable="false" src="${esc(PL.mini(it, 512))}">` +
    (it.t === 'v' ? `<span class="durada">${ic('play')}</span>` : '') + (FAV.has(it.k) ? ic('cor-ple', 'fav') : '') + '<i class="marca-sel"></i></button>').join('');
  const r = rec[0];
  pintaDalt(tira, n ? `<div class="dalt-data"><b class="setm"></b><strong class="dia"></strong><b class="mes"></b></div>
    <div class="dalt-compte"><em>${n.toLocaleString()}</em> ${esc(T_(setmana ? 'Última setmana' : 'Últimes fotos'))}</div>
    ${r ? `<button class="dalt-record" data-acc="records"><img alt="" class="ok" src="${esc(PL.mini(r.items[0], 256))}"><span>${esc(r.titol)}</span></button>` : ''}` : '', 'fotos');
  novaGraella(items.slice(n), {
    cap, buit: n ? buitHtml('fotos', T_('Totes les fotos són a dalt'), T_('Les que tinguin més d’una setmana sortiran aquí.')) : buitHtml('fotos', T_('Encara no hi ha fotos'), T_('Les fotos i els vídeos del mòbil sortiran aquí.')),
    onObre: (i) => obreVisor(ITEMS_VISTA, i + nDalt),
  });
  ITEMS_VISTA = items;      // el visor i la selecció van seguits: primer les de dalt i després les de baix
  nDalt = n;
}
/** A la dreta, el dia de la foto que hi ha primera a la tira (canvia mentre es llisca). */
function diaDeTira(t) {
  const d = $('dalt').querySelector('.dalt-data');
  if (!d || !t.firstElementChild) return;
  const pas = (t.children[2]?.offsetLeft || 1) - t.firstElementChild.offsetLeft || 1;
  const it = PER_K.get(t.children[Math.min(t.children.length - 1, 2 * Math.round(t.scrollLeft / pas))]?.dataset.k);
  if (!it || d._d === inicDia(it.d)) return;
  d._d = inicDia(it.d);
  d.querySelector('.setm').textContent = textDiaSetmana(it.d);
  d.querySelector('.dia').textContent = new Date(it.d).getDate();
  d.querySelector('.mes').textContent = `${textMesCurt(it.d)} ${new Date(it.d).getFullYear()}`;
}
function obreRecords(b) {
  if (RECORDS.length === 1) { obreVisor(RECORDS[0].items, 0); return; }
  menu(b, RECORDS.map((g) => ({ text: `${g.titol} · ${plural(g.items.length, 'foto', 'fotos')}`, ic: 'records', fes: () => obreVisor(g.items, 0) })), { cap: T_('Records') });
}
const nomColleccio = (id) => ({ preferides: T_('Preferides'), videos: T_('Vídeos'), captures: T_('Captures de pantalla') }[id] || (ALBUMS.has(id) ? nomA(ALBUMS.get(id)) : ''));
function vistaAlbumsPartida() {
  const ls = llistaAlbums(), cols = ['preferides', 'videos', 'captures'].map((id) => ({ id, items: itemsColleccio(id) })).filter((c) => c.id === 'preferides' || c.items.length && !(c.id === 'captures' && ALBUMS.get(c.items[0].b).items.length === c.items.length));   // si totes les captures són d'un sol àlbum, ja surt a la llista
  const hiEs = (id) => id && (ALBUMS.has(id) || cols.some((c) => c.id === id));
  const id = VISTA.id = [VISTA.id, O.albumTriat].find(hiEs) || ls[0]?.id || 'preferides';
  if (O.albumTriat !== id) { O.albumTriat = id; desaO(); }
  const carta = (x, nom, icona, col) => `<button class="album carta" data-tria="${esc(x.id)}" ${col ? '' : `data-album="${esc(x.id)}"`}>${x.items.length ? `<img alt="" loading="lazy" decoding="async" draggable="false" src="${esc(PL.mini(x.items[0], 256))}">` : ''}
    ${icona ? ic(icona, 'gran') : O.fixats.includes(x.id) ? ic('fixa', 'pin') : ''}<b>${esc(nom)}</b></button>`;
  const tira = cols.map((c) => carta(c, nomColleccio(c.id), { preferides: 'cor', videos: 'video', captures: 'captura' }[c.id], true)).join('')
    + (PL.tePaperera() ? `<button class="album carta" data-acc="paperera">${ic('paperera', 'gran')}<b>${esc(T_('Paperera'))}</b></button>` : '')
    + ls.map((a) => carta(a, nomA(a))).join('');
  const its = itemsDeVista();
  pintaDalt(tira, `<div class="dalt-data"><b>${esc(T_('Àlbum'))}</b><strong class="n"></strong><b class="nom"></b></div>
    <div class="dalt-eines"><button class="ic-boto" data-acc="tots-albums" title="${esc(T_('Tots els àlbums'))}">${ic('albums')}</button><button class="ic-boto" data-acc="menu-album" title="${esc(T_('Més'))}">${ic('mes')}</button></div>`, 'albums');
  marcaAlbum(true);
  novaGraella(its, { buit: buitAlbum(id), agrupa: VISTA.antigues ? 'cap' : undefined });
}
const buitAlbum = (id) => (id === 'preferides' ? buitHtml('cor', T_('Encara no tens preferides'), T_('Toca el cor d’una foto per trobar-la aquí de seguida.')) : buitHtml('fotos', T_('Aquest àlbum és buit'), ''));
/** Marca l'àlbum triat a la tira i n'escriu el nom i la quantitat. */
function marcaAlbum(porta) {
  const d = $('dalt'), t = d.querySelector('.tira'), n = itemsColleccio(VISTA.id).length;
  for (const x of t.querySelectorAll('[data-tria]')) {
    const on = x.dataset.tria === VISTA.id;
    x.classList.toggle('triat', on); x.setAttribute('aria-pressed', on);
    if (on && porta) { const visible = innerWidth * 0.4; if (x.offsetLeft < t.scrollLeft || x.offsetLeft + x.offsetWidth > t.scrollLeft + visible) t.scrollLeft = x.offsetLeft - 12; }
  }
  d.querySelector('.n').textContent = n.toLocaleString();
  d.querySelector('.n').classList.toggle('llarg', n > 999);
  d.querySelector('.nom').textContent = nomColleccio(VISTA.id);
}
/** Tria un altre àlbum sense sortir de la pantalla: només canvien les fotos de baix. */
function triaAlbumPartida(id) {
  if (id === VISTA.id) return;
  acabaGir(); surtSel();
  VISTA = { nom: 'albums', id };
  O.albumTriat = id; desaO();
  marcaAlbum(false);
  tancaGraella();
  $('vista').innerHTML = '';
  const g = novaGraella(itemsDeVista(), { buit: buitAlbum(id) });
  g.el.classList.add('entra');
}
/** Els cors de la tira i la quantitat de preferides, sense tornar a pintar-la. */
function corsTira() {
  const d = $('dalt');
  for (const c of d.querySelectorAll('.cel')) {
    const f = c.querySelector('.fav'), on = FAV.has(c.dataset.k);
    if (on && !f) c.insertAdjacentHTML('beforeend', ic('cor-ple', 'fav')); else if (!on && f) f.remove();
  }
  d._html = '';       // la propera vegada que es pinti, que no es doni per bona la d'abans
}
function marcaTira() {
  for (const c of $('dalt').querySelectorAll('.cel')) c.classList.toggle('sel', SEL.actiu && SEL.keys.has(c.dataset.k));
}
/** Tocs a la tira de dalt: obrir, seleccionar (mantenir premut) o triar un àlbum. */
function iniciaTira() {
  const d = $('dalt');
  let t = 0, premut = 0;
  const commuta = (k) => {
    if (!SEL.actiu) { SEL.actiu = true; SEL.keys = new Set(); }
    if (SEL.keys.has(k)) SEL.keys.delete(k); else SEL.keys.add(k);
    GR?.marcaSel(); actualitzaSel();
  };
  const premutA = (c) => { if (performance.now() - premut < 700) return; premut = performance.now(); navigator.vibrate?.(18); commuta(c.dataset.k); };
  d.addEventListener('click', (e) => {
    const c = e.target.closest('.cel');
    if (c) { if (performance.now() - premut < 600) return; if (SEL.actiu) commuta(c.dataset.k); else obreVisor(ITEMS_VISTA, +c.dataset.i); return; }
    const a = e.target.closest('[data-tria]');
    if (a && !(a._premut && performance.now() - a._premut < 700)) triaAlbumPartida(a.dataset.tria);
  });
  d.addEventListener('touchstart', (e) => { clearTimeout(t); const c = e.target.closest('.cel'); if (c && e.touches.length === 1) t = setTimeout(() => premutA(c), 420); }, { passive: true });
  for (const ev of ['touchmove', 'touchend', 'touchcancel']) d.addEventListener(ev, () => clearTimeout(t), { passive: true });
  d.addEventListener('contextmenu', (e) => { const c = e.target.closest('.cel'); if (c) { e.preventDefault(); clearTimeout(t); premutA(c); } });
  premutAlbum(d);
}
function menuOrdre(b) {
  menu(b, [['recents', T_('Recents')], ['nom', T_('Nom')], ['mida', T_('Quantitat')]].map(([v, t]) => ({ text: (O.ordreAlbums === v ? '✓ ' : '') + t, fes: () => { O.ordreAlbums = v; desaO(); mostra(); } })), { cap: T_('Ordena els àlbums') });
}

// ----- un àlbum o una col·lecció -----
function vistaAlbum(id, esPestanya) {
  let items = itemsColleccio(id);
  if (VISTA.antigues) items = items.slice().reverse();
  const a = ALBUMS.get(id);
  const titol = id === 'preferides' ? T_('Preferides') : id === 'videos' ? T_('Vídeos') : id === 'captures' ? T_('Captures de pantalla') : a ? nomA(a) : '?';
  const v = $('vista');
  v.innerHTML = capVista(titol, items.length ? items.length.toLocaleString() : '', `<button class="ic-boto" data-acc="menu-album" title="${esc(T_('Més'))}">${ic('mes')}</button>`, !esPestanya);
  const buit = id === 'preferides' ? buitHtml('cor', T_('Encara no tens preferides'), T_('Toca el cor d’una foto per trobar-la aquí de seguida.')) : buitHtml('fotos', T_('Aquest àlbum és buit'), '');
  novaGraella(items, { buit, agrupa: VISTA.antigues ? 'cap' : undefined });
}
function menuAlbum(el) {
  const id = VISTA.nom === 'preferides' ? 'preferides' : VISTA.id;
  const a = ALBUMS.get(id);
  menu(el, [
    PARTIDA && { text: T_('Ordena els àlbums'), ic: 'ordena', fes: () => menuOrdre(el) },
    ITEMS_VISTA.length > 1 && { text: T_('Presentació'), ic: 'presentacio', fes: () => obreVisor(ITEMS_VISTA, 0, { presentacio: true }) },
    ITEMS_VISTA.length && { text: T_('Selecciona-les totes'), ic: 'tots', fes: seleccionaTot },
    { text: VISTA.antigues ? T_('Primer les més noves') : T_('Primer les més antigues'), ic: 'ordena', fes: () => { VISTA.antigues = !VISTA.antigues; mostra(); } },
    a && { text: O.fixats.includes(id) ? T_('Deixa de fixar') : T_('Fixa a dalt'), ic: 'fixa', fes: () => { O.fixats = O.fixats.includes(id) ? O.fixats.filter((x) => x !== id) : [...O.fixats, id]; desaO(); } },
    a && { text: T_("Amaga l'àlbum"), ic: 'ull-no', fes: () => amagaAlbum(id) },
    a && { text: T_('Informació'), ic: 'info', fes: () => dialeg({ titol: a.nom, full: true, html: `<div class="info-taula"><span>${ic('carpeta')}${esc(T_('Ubicació'))}</span><span>${esc(a.dir || a.rel)}</span><span>${ic('fotos')}${esc(T_('Elements'))}</span><span>${a.items.length.toLocaleString()}</span><span>${ic('info')}${esc(T_('Mida'))}</span><span>${esc(mida(a.items.reduce((s, x) => s + (x.s || 0), 0)))}</span></div>` }) },
  ]);
}

// ----- cerca -----
let textCerca = '';
let indexCerca = null;
function haystack(it) {
  const d = new Date(it.d);
  const a = ALBUMS.get(it.b);
  return normalitza(`${it.n} ${a ? a.nom : ''} ${a && esCamera(a) ? T_('Càmera') : ''} ${a && esCaptura(a) ? T_('Captures de pantalla') : ''} ${d.getFullYear()} ${nomMes(d.getMonth())} ${it.t === 'v' ? T_('vídeo') + ' video' : T_('foto')}`);
}
/** Resultats de la cerca per al text actual (null si no s'ha escrit res). */
function resultatsCerca() {
  const q = normalitza(textCerca.trim());
  if (!q) return null;
  if (!indexCerca || indexCerca.n !== IX.items.length) indexCerca = { n: IX.items.length, h: new Map() };
  const tokFav = ' ' + normalitza(T_('preferides'));   // l'estat de preferida canvia: no va a la memòria cau
  const toks = q.split(/\s+/).map((t) => t.replace(/^videos$/, 'video'));
  return IX.items.filter((it) => {
    if (amagat(it.b)) return false;
    let h = indexCerca.h.get(it.k);
    if (!h) { h = haystack(it); indexCerca.h.set(it.k, h); }
    if (FAV.has(it.k)) h += tokFav;
    return toks.every((t) => h.includes(t));
  });
}
function vistaCerca() {
  const v = $('vista');
  v.innerHTML = `<div class="barra-cerca"><button class="ic-boto" data-acc="enrere" title="${esc(T_('Enrere'))}">${ic('enrere')}</button>
    <label class="cerca">${ic('cerca')}<input id="cerca" type="search" placeholder="${esc(T_('Cerca per nom, àlbum, mes o any'))}" autocomplete="off" spellcheck="false" value="${esc(textCerca)}"></label></div>
    <div id="cerca-sug"></div>`;
  const inp = $('cerca');
  const sug = () => {
    const anys = [...new Set(IX.items.map((x) => new Date(x.d).getFullYear()))].sort((a, b) => b - a).slice(0, 6);
    const albs = llistaAlbums().slice(0, 6).map(nomA);
    return `<div class="suggeriments">${[...anys.map(String), T_('Vídeos'), ...albs].map((s) => `<button data-sug="${esc(s)}">${esc(s)}</button>`).join('')}</div>`;
  };
  let tCerca = 0;
  const fes = () => {
    textCerca = inp.value;
    tancaGraella();
    v.querySelector('.desplaca')?.remove();
    const res = resultatsCerca();
    if (!res) { $('cerca-sug').innerHTML = sug(); return; }
    $('cerca-sug').innerHTML = '';
    novaGraella(res, { buit: buitHtml('cerca', T_('No hi ha resultats'), T_('Prova amb una altra paraula.')) });
  };
  inp.addEventListener('input', () => { clearTimeout(tCerca); tCerca = setTimeout(fes, 180); });
  $('cerca-sug').addEventListener('click', (e) => { const b = e.target.closest('[data-sug]'); if (b) { inp.value = b.dataset.sug; fes(); } });
  fes();
  if (!textCerca) setTimeout(() => inp.focus(), 80);
}

// ----- paperera -----
async function vistaPaperera() {
  const v = $('vista');
  v.innerHTML = capVista(T_('Paperera'), '', `<button class="boto discret" data-acc="buida">${esc(T_('Buida-la'))}</button>`) + '<div class="carregant"><div class="roda"></div></div>';
  const ls = await PL.llistaPaperera();
  if (VISTA.nom !== 'paperera') return;
  ls.sort((a, b) => b.exp - a.exp);
  v.querySelector('.carregant')?.remove();
  v.querySelector('.compte')?.remove();
  if (!ls.length) v.querySelector('[data-acc="buida"]')?.remove();
  const cap = `<p class="suau petit" style="padding:0 14px 8px;margin:0">${esc(T_('Les fotos de la paperera s’esborren soles al cap de 30 dies.'))}</p>`;
  novaGraella(ls, {
    cap, agrupa: 'cap', buit: buitHtml('paperera', T_('La paperera és buida'), ''),
    onObre: (i) => {
      const it = ITEMS_VISTA[i];
      const dies = Math.max(0, Math.ceil((it.exp - Date.now()) / 864e5));
      menu(null, [
        { text: T_('Restaura'), ic: 'restaura', fes: () => restaura([it]) },
        { text: T_('Elimina per sempre'), ic: 'esborra', perill: true, fes: () => eliminaDefinitiu([it]) },
      ], { cap: it.n, sub: T_('Queden {n} dies', { n: dies }) });
    },
  });
}
async function restaura(items) {
  if (!(await PL.paperera(items, true))) return;
  avis(T_('Restaurades: {n}', { n: items.length }));
  await reescaneja();
  if (VISTA.nom === 'paperera') mostra();
}

// ---------------- visor ----------------
let visorDe = null;   // 'vista': el visor mostra la llista de la vista; 'propia': una altra (records, selecció); null: foto d'una altra app
function obreVisor(items, i, o = {}) {
  if (!items.length) return;
  surtSel();
  const de = items === ITEMS_VISTA ? 'vista' : 'propia';
  VIS.obre(items, i, {
    nomAlbum, esFav: (k) => FAV.has(k),
    commutaFav: (it) => commutaFav([it]),
    paperera: (its) => aLaPaperera(its),
    elimina: (its) => eliminaDefinitiu(its),
    mou: (its, copia) => mouA(its, copia),
    reanomena: (it) => reanomena(it),
    onDesat: async (r) => {
      // l'escaneig de MediaStore triga una mica a veure el fitxer nou o canviat
      await reescaneja();
      VIS.refresca();
      GR?.refresca();
      setTimeout(async () => { await reescaneja(); GR?.refresca(); }, 1500);
    },
    veuAlbum: (it) => { PILA.length = 0; if (PARTIDA) { surtSel(); VISTA = { nom: 'albums', id: it.b }; mostra(); return; } VISTA = { nom: 'albums' }; navega({ nom: 'album', id: it.b }); },
    onTanca: (j) => { if (GR && de === 'vista' && j >= nDalt) GR.mostra(j - nDalt); if (GR) GR.refresca(); visorDe = null; if (PARTIDA && VISTA.id === 'preferides' && ITEMS_VISTA.length !== FAV.size) mostra(GR?.ancora()); },
  });
  visorDe = de;   // després d'obre(): tancar un visor anterior posa visorDe a null
  if (o.presentacio) setTimeout(() => $('v-presentacio').click(), 350);
}

// ---------------- selecció ----------------
function actualitzaSel() {
  const n = SEL.keys.size;
  marcaTira();
  if (SEL.actiu && !n && !document.body.classList.contains('seleccionant')) return;
  if (SEL.actiu && n === 0) { surtSel(); return; }
  const on = SEL.actiu && n > 0;
  document.body.classList.toggle('seleccionant', on);
  $('barra-sel').hidden = !on;
  if (!on) return;
  $('sel-compte').textContent = n.toLocaleString();
  const pap = VISTA.nom === 'paperera';
  $('sel-cor').hidden = pap;
  $('sel-comparteix').hidden = pap;
  $('sel-paperera').title = pap ? T_('Restaura') : T_('A la paperera');
  $('sel-paperera').innerHTML = ic(pap ? 'restaura' : 'paperera');
  const totesFav = [...SEL.keys].every((k) => FAV.has(k));
  $('sel-cor').innerHTML = ic(totesFav ? 'cor-ple' : 'cor');
  if (!SEL.treuCapa) SEL.treuCapa = capa(() => surtSel(true));
}
function surtSel(desDeCapa) {
  if (!SEL.actiu && !SEL.keys.size) return;
  SEL.actiu = false;
  SEL.keys = new Set();
  if (SEL.treuCapa && !desDeCapa) SEL.treuCapa();
  SEL.treuCapa = null;
  document.body.classList.remove('seleccionant');
  $('barra-sel').hidden = true;
  GR?.marcaSel();
  marcaTira();
}
function seleccionats() { return ITEMS_VISTA.filter((x) => SEL.keys.has(x.k)); }
function seleccionaTot() {
  SEL.actiu = true;
  SEL.keys = new Set(ITEMS_VISTA.map((x) => x.k));
  GR?.marcaSel();
  actualitzaSel();
}

// ---------------- operacions ----------------
function commutaFav(items) {
  const totes = items.every((x) => FAV.has(x.k));
  for (const x of items) { if (totes) FAV.delete(x.k); else FAV.add(x.k); }
  desaFav();
  if (items.length > 1 || !VIS.obert()) avis(totes ? T_('Tretes de preferides') : T_('Afegides a preferides'));
  if (VISTA.nom === 'preferides' || ((VISTA.nom === 'album' || PARTIDA && VISTA.nom === 'albums') && VISTA.id === 'preferides')) {
    if (!VIS.obert()) { const a = GR?.ancora(); mostra(a); }
  } else { GR?.refresca(); corsTira(); }
}

/** A la paperera (Android 11+) o, als mòbils antics, eliminar per sempre. */
async function aLaPaperera(items) {
  if (!items.length) return;
  if (!PL.tePaperera()) return eliminaDefinitiu(items);
  const ok = await PL.paperera(items);
  if (!ok) return;
  treuLocal(items);
  avis(items.length === 1 ? T_('A la paperera') : T_('{n} a la paperera', { n: items.length }), {
    // si encara corre l'escaneig d'abans de restaurar, cal esperar-lo i tornar a escanejar
    text: T_('Desfés'), fes: async () => { if (await PL.paperera(items, true)) { if (escanejant) await escanejant; await reescaneja(); } },
  });
  reescaneja();
}
async function eliminaDefinitiu(items) {
  if (!items.length) return;
  // a Android 11+ el sistema ja demana confirmació; a la resta, la demanem nosaltres
  if (!PL.NATIU || PL.sdk() < 30) {
    const ok = await confirma(T_('Eliminar per sempre?'), items.length === 1 ? T_('La foto s’esborrarà del mòbil i no es podrà recuperar.') : T_('Les {n} fotos s’esborraran del mòbil i no es podran recuperar.', { n: items.length }), T_('Elimina'), true);
    if (!ok) return;
  }
  if (!(await PL.elimina(items))) return;
  treuLocal(items);
  avis(T_('Eliminades: {n}', { n: items.length }));
  await reescaneja();
  if (VISTA.nom === 'paperera') mostra();
}
/** Treu els elements de la vista de seguida (sense esperar a tornar a llegir MediaStore). */
function treuLocal(items) {
  const ks = new Set(items.map((x) => x.k));
  surtSel();
  IX.items = IX.items.filter((x) => !ks.has(x.k));
  construeix(IX);
  refrescaVista();
}

async function triaAlbum(titol) {
  const ls = llistaAlbums(true);
  return dialeg({
    titol, full: true,
    html: `<div class="tria-llista"><button data-nou>${'<span class="mini-buida">' + ic('afegeix') + '</span>'}<div class="t"><b>${esc(T_('Àlbum nou…'))}</b></div></button>
      ${ls.map((a) => `<button data-id="${esc(a.id)}"><img alt="" loading="lazy" src="${esc(PL.mini(a.items[0], 256))}"><div class="t"><b data-no-t>${esc(nomA(a))}</b><small data-no-t>${esc(relDe(a) || a.dir)}</small></div></button>`).join('')}</div>`,
    enObrir: (cos, tanca) => {
      cos.addEventListener('click', async (e) => {
        if (e.target.closest('[data-nou]')) {
          const nom = await demanaText(T_('Nom de l’àlbum nou'), '', T_('Crea'));
          if (nom) tanca({ rel: 'Pictures/' + nom.replace(/[\\/:*?"<>|]/g, '_') + '/', nou: true });
          return;
        }
        const b = e.target.closest('[data-id]');
        if (b) { const a = ALBUMS.get(b.dataset.id); tanca({ rel: relDe(a), abs: a.dir }); }
      });
    },
  });
}
async function mouA(items, copia) {
  if (!items.length) return;
  const desti = await triaAlbum(copia ? T_('Copia a…') : T_('Mou a…'));
  if (!desti) return;
  if (!desti.abs && desti.rel) desti.abs = '/storage/emulated/0/' + desti.rel.replace(/\/$/, '');
  const r = await PL.mou(items, desti, copia);
  if (!r || (!r.ok && !r.fets)) { if (r && r.fets === 0 && r.errors) avis(T_('No s’ha pogut fer. Aquesta carpeta és protegida.')); return; }
  surtSel();
  avis((copia ? T_('Copiades: {n}', { n: r.fets }) : T_('Mogudes: {n}', { n: r.fets })) + (r.errors ? ' · ' + T_('Errors: {n}', { n: r.errors }) : ''));
  await reescaneja();
}
async function reanomena(it) {
  let nom = await demanaText(T_('Canvia el nom'), it.n, T_('Desa'));
  if (!nom || nom === it.n) return;
  if (/[\\/:*?"<>|]/.test(nom) || /^\.+$/.test(nom)) { avis(T_('No s’ha pogut canviar el nom.')); return; }
  // si s'ha esborrat l'extensió, es manté la de l'original (si no, el fitxer deixa d'obrir-se com a foto o vídeo)
  const ext = (it.n.match(/\.[^.]+$/) || [''])[0];
  if (ext && !/\.[^.]+$/.test(nom)) nom += ext;
  if (nom === it.n) return;
  if (await PL.reanomena(it, nom)) { avis(T_('Nom canviat')); await reescaneja(); }
  else avis(T_('No s’ha pogut canviar el nom.'));
}

// ---------------- índex ----------------
let escanejant = null, darrerEscaneig = 0;
async function reescaneja() {
  if (escanejant) return escanejant;
  escanejant = (async () => {
    const ix = await PL.index(true);
    darrerEscaneig = Date.now();
    if (ix && (!IX || ix.text !== IX.text)) {
      construeix(ix);
      refrescaVista();
    }
  })().finally(() => { escanejant = null; });
  return escanejant;
}
function refrescaVista() {
  if (VISTA.nom === 'cerca') indexCerca = null;
  if (VIS.obert() && visorDe) {
    // el visor segueix amb la llista nova: la de la vista o, si s'ha obert amb una llista pròpia (records, selecció), la mateixa sense el que ja no hi és
    const nova = visorDe === 'vista' ? itemsDeVista() : (VIS.llista() || []).filter((x) => PER_K.has(x.k)).map((x) => PER_K.get(x.k));
    if (nova) VIS.actualitzaLlista(nova);
  }
  if (GR && ['fotos', 'album', 'preferides', 'cerca'].includes(VISTA.nom) && !(VISTA.nom === 'fotos' && (O.records || PARTIDA))) {
    const nova = itemsDeVista();
    if (!nova) return;
    ITEMS_VISTA = nova;
    GR.posa(nova, true);
    if (VISTA.nom !== 'fotos' && VISTA.nom !== 'cerca') { const c = $('vista').querySelector('.vista-cap .compte'); if (c) c.textContent = nova.length ? nova.length.toLocaleString() : ''; }
    return;
  }
  if (VISTA.nom === 'cerca' || VISTA.nom === 'paperera') return;
  mostra(GR?.ancora());
}
function itemsDeVista() {
  if (VISTA.nom === 'fotos') return itemsFotos();
  if (VISTA.nom === 'cerca') return resultatsCerca();
  if (VISTA.nom === 'preferides') return itemsColleccio('preferides');
  if (VISTA.nom === 'album' || PARTIDA && VISTA.nom === 'albums') { const its = itemsColleccio(VISTA.id); return VISTA.antigues ? its.slice().reverse() : its; }
  return null;
}

// ---------------- opcions ----------------
function opcions() {
  const inter = (id, on, t, s) => `<div class="opcio"><div class="t"><b>${esc(t)}</b>${s ? `<small>${esc(s)}</small>` : ''}</div><label class="interruptor"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><i></i></label></div>`;
  const amagats = O.amagats.map((id) => ALBUMS.get(id)).filter(Boolean);
  const html = `
    <h3>${esc(T_('Graella'))}</h3>
    <div class="opcio"><div class="t"><b>${esc(T_('Columnes'))}</b><small>${esc(T_('També pots pessigar la graella amb dos dits.'))}</small></div></div>
    <div class="botons-num" id="op-cols">${[2, 3, 4, 5, 6, 7, 8].map((n) => `<button data-n="${n}" class="${O.cols === n ? 'on' : ''}">${n}</button>`).join('')}</div>
    <div class="opcio"><div class="t"><b>${esc(T_('Agrupa les fotos'))}</b></div><select id="op-agrupa">
      ${[['auto', T_('Automàtic')], ['dia', T_('Per dies')], ['mes', T_('Per mesos')], ['cap', T_('Sense grups')]].map(([v, t]) => `<option value="${v}" ${O.agrupa === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>
    ${inter('op-videos', O.videos, T_('Vídeos a Fotos'), T_('Si ho treus, els vídeos només surten als àlbums.'))}
    ${inter('op-records', O.records, T_('Records'), T_('Fotos del mateix dia d’anys anteriors, a dalt de tot.'))}
    ${inter('op-gira', O.giraFull !== false, T_('Doblega el full en canviar de pestanya o d’àlbum'), T_('Com el launcher: el full de la pàgina es doblega i segueix el dit.'))}
    <div class="opcio"><div class="t"><b>${esc(T_('Presentació'))}</b><small>${esc(T_('Segons per foto'))}</small></div><select id="op-pres">
      ${[2, 3, 4, 6, 10].map((n) => `<option value="${n}" ${O.presentacio === n ? 'selected' : ''}>${n} s</option>`).join('')}</select></div>
    <h3>${esc(T_('Àlbums amagats'))}</h3>
    ${amagats.length ? amagats.map((a) => `<div class="fila-op"><span data-no-t>${esc(a.nom)} <small>${esc(a.dir)}</small></span><button data-mostra="${esc(a.id)}">${ic('ull')}<span>${esc(T_('Mostra'))}</span></button></div>`).join('')
      : `<p class="suau petit">${esc(T_("Cap. Mantén premut un àlbum per amagar-lo (p. ex. els adhesius de WhatsApp)."))}</p>`}
    <h3>${esc(T_('Idioma'))}</h3>
    <div class="opcio"><div class="t"><b>${esc(T_('Idioma'))}</b></div><select id="op-llengua">
      ${[['', T_('Automàtic')], ['ca', 'Català'], ['es', 'Español'], ['fr', 'Français'], ['en', 'English']].map(([v, t]) => `<option value="${v}" ${O.llengua === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>
    ${PL.NATIU ? `<h3>${esc(T_('Memòria'))}</h3>
    <div class="opcio"><div class="t"><b>${esc(T_('Miniatures desades'))}</b><small id="op-minis">…</small></div><button id="op-neteja">${esc(T_('Esborra-les'))}</button></div>` : ''}
    ${parcial ? `<div class="opcio"><div class="t"><b>${esc(T_('Accés a les fotos'))}</b><small>${esc(T_('Només veus les fotos que has triat.'))}</small></div><button data-acc="mes-fotos">${esc(T_("Tria'n més"))}</button></div>` : ''}
    <h3>${esc(T_('Actualitzacions'))}</h3>
    <p class="suau petit" data-no-t>Xoriguer Galeria ${VERSIO} · ${PL.NATIU ? 'Android' : esc(T_('Demostració'))}</p>
    <button type="button" class="primari" id="op-busca">${ic('actualitza')}<span>${esc(T_('Busca actualitzacions'))}</span></button>
    <p id="op-versio-res" class="petit" style="min-height:1.2em;margin-top:8px"></p>
    <h3>${esc(T_('Quant a'))}</h3>
    <p class="suau petit">${esc(T_('Galeria gratuïta, sense anuncis i sense comptes. Les fotos no surten mai del mòbil.'))}</p>`;
  dialeg({
    titol: T_('Opcions'), html, ample: true, full: true,
    enObrir: (cos, tanca) => {
      cos.querySelector('#op-cols').onclick = (e) => {
        const b = e.target.closest('[data-n]');
        if (!b) return;
        O.cols = +b.dataset.n; desaO();
        for (const x of cos.querySelectorAll('#op-cols button')) x.classList.toggle('on', x === b);
        if (GR) { GR.cols = O.cols; GR.disposa(true); }
      };
      cos.querySelector('#op-agrupa').onchange = (e) => { O.agrupa = e.target.value; desaO(); mostra(GR?.ancora()); };
      cos.querySelector('#op-videos').onchange = (e) => { O.videos = e.target.checked; desaO(); if (VISTA.nom === 'fotos') mostra(); };
      cos.querySelector('#op-records').onchange = (e) => { O.records = e.target.checked; desaO(); if (VISTA.nom === 'fotos') mostra(); };
      cos.querySelector('#op-gira').onchange = (e) => { O.giraFull = e.target.checked; desaO(); };
      cos.querySelector('#op-pres').onchange = (e) => { O.presentacio = +e.target.value; desaO(); };
      cos.querySelector('#op-llengua').onchange = (e) => { O.llengua = e.target.value; desaO(); location.reload(); };
      cos.addEventListener('click', (e) => {
        const m = e.target.closest('[data-mostra]');
        if (m) { O.amagats = O.amagats.filter((x) => x !== m.dataset.mostra); desaO(); m.closest('.fila-op').remove(); mostra(); }
        if (e.target.closest('[data-acc="mes-fotos"]')) { tanca(); demanaMesFotos(); }
      });
      const minis = cos.querySelector('#op-minis');
      if (minis) {
        PL.midaMinis().then((b) => { minis.textContent = mida(b) + ' · ' + T_('fan que la galeria s’obri més de pressa'); });
        cos.querySelector('#op-neteja').onclick = async () => { await PL.netejaMinis(); minis.textContent = mida(0); };
      }
      cos.querySelector('#op-busca').onclick = () => buscaActualitzacio(true);
    },
  });
}

// ---------------- actualitzacions ----------------
async function buscaActualitzacio(manual) {
  const res = $('op-versio-res');
  const diu = (s) => { if (res) res.textContent = s || ''; else if (manual && s) avis(s); };
  if (PL.NATIU && window.XActualitza?.natiu) { await window.XActualitza.comprova(manual, diu); return; }
  if (!manual) return;
  diu(T_('Buscant actualitzacions…'));
  try {
    const r = await fetch('https://xoriguer.dev/versions/galeria/versio.json?t=' + Date.now(), { cache: 'no-store' });
    const j = await r.json();
    const nova = String(j.versio || j.web || '');
    diu(nova && nova !== VERSIO ? T_('Hi ha la versió {v}.', { v: nova }) : T_('Ja tens la darrera versió ({v}).', { v: VERSIO }));
  } catch {
    diu(T_('No s’ha pogut comprovar. Tens connexió a Internet?'));
  }
}

// ---------------- permís i arrencada ----------------
async function demanaMesFotos() {
  const r = await PL.permis(true, true);
  parcial = !!r.parcial;
  await reescaneja();
  mostra();
}
function pantallaPermis() {
  const v = $('vista');
  v.innerHTML = `<div class="buit">${ic('fotos')}<h2>${esc(T_('Benvingut a Xoriguer Galeria'))}</h2>
    <p>${esc(T_('Per veure les teves fotos i vídeos, l’app necessita permís per llegir-los. Res no surt del mòbil.'))}</p>
    <button class="primari" id="b-permis">${esc(T_('Dona permís'))}</button></div>`;
  $('b-permis').onclick = async () => {
    const r = await PL.permis(true);
    if (r.ok) { parcial = !!r.parcial; carrega(); }
    else avis(T_('Sense permís no es poden mostrar les fotos.'));
  };
}

async function carrega() {
  IX = null;
  mostra();
  // 1) el darrer índex desat: la galeria surt a l'instant
  const vell = await PL.index(false);
  if (vell && vell.items.length) { construeix(vell); mostra(); }
  // 2) MediaStore de nou (fotos noves, esborrades...)
  await reescaneja();
  if (!vell || !vell.items.length) mostra();
  obreInicial();
}

async function obreInicial(r) {
  r = r || await PL.inicial();
  if (!r) return;
  if (r.id != null && IX) {
    const k = (r.t || 'i') + r.id;
    const it = PER_K.get(k);
    if (it) {
      const its = ALBUMS.get(it.b)?.items || [it];
      obreVisor(its, Math.max(0, its.indexOf(it)));
      return;
    }
  }
  const esVideo = (r.mime || '').startsWith('video');
  VIS.obre([{ uri: r.uri, t: esVideo ? 'v' : 'i', n: r.nom, k: 'u' + r.uri, d: 0 }], 0, { extern: true, nomAlbum: () => r.nom });
}

function enrere() {
  if (enrereCapa()) return true;
  if (enrereVista()) return true;
  if (VISTA.nom !== 'fotos') { pestanya('fotos'); return true; }
  return false;
}

function inicia() {
  window.I18N?.posa(O.llengua);
  document.documentElement.lang = window.I18N?.llengua || 'ca';
  window.I18N?.tradueix(document.body);
  VIS.inicia();
  posaPermes(() => O.giraFull !== false);
  iniciaDitVista();

  $('nav').addEventListener('click', (e) => { const b = e.target.closest('[data-vista]'); if (b) pestanya(b.dataset.vista); });
  for (const id of ['b-opcions', 'b-opcions-m']) $(id).onclick = opcions;
  for (const id of ['b-cerca', 'b-cerca-m']) $(id).onclick = () => { if (VISTA.nom !== 'cerca') navega({ nom: 'cerca' }); };
  $('dalt-boto').onclick = () => pestanya(VISTA.nom === 'fotos' ? 'albums' : 'fotos');
  iniciaTira();
  iniciaDitDalt();
  for (const on of [$('vista'), $('dalt')]) on.addEventListener('click', (e) => {
    const b = e.target.closest('[data-acc]');
    if (!b) return;
    const a = b.dataset.acc;
    if (a === 'enrere') enrere();
    else if (a === 'opcions') opcions();
    else if (a === 'tots-albums') navega({ nom: 'totsalbums' });
    else if (a === 'records') obreRecords(b);
    else if (a === 'ordre-albums') {
      menuOrdre(b);
    } else if (a === 'menu-album') menuAlbum(b);
    else if (a === 'paperera') navega({ nom: 'paperera' });
    else if (a === 'cerca') navega({ nom: 'cerca' });
    else if (a === 'buida') {
      confirma(T_('Buidar la paperera?'), T_('Totes les fotos de la paperera s’esborraran per sempre.'), T_('Buida-la'), true).then(async (ok) => {
        if (ok && await PL.buidaPaperera()) { avis(T_('Paperera buidada')); mostra(); }
      });
    } else if (a === 'mes-fotos') demanaMesFotos();
  });

  // barra de selecció
  $('sel-tanca').onclick = () => surtSel();
  $('sel-comparteix').onclick = () => PL.comparteix(seleccionats(), T_('Comparteix'));
  $('sel-cor').onclick = () => { commutaFav(seleccionats()); actualitzaSel(); };
  $('sel-paperera').onclick = () => { const s = seleccionats(); if (VISTA.nom === 'paperera') restaura(s).then(surtSel); else aLaPaperera(s); };
  $('sel-mes').onclick = (e) => {
    const s = seleccionats();
    const pap = VISTA.nom === 'paperera';
    menu(e.currentTarget, [
      { text: T_('Selecciona-les totes'), ic: 'tots', fes: seleccionaTot },
      !pap && { text: T_('Mou a un àlbum'), ic: 'carpeta-mou', fes: () => mouA(s, false) },
      !pap && { text: T_('Copia a un àlbum'), ic: 'copia', fes: () => mouA(s, true) },
      !pap && s.length > 1 && { text: T_('Presentació'), ic: 'presentacio', fes: () => obreVisor(s, 0, { presentacio: true }) },
      '-',
      { text: T_('Elimina per sempre'), ic: 'esborra', perill: true, fes: () => eliminaDefinitiu(s).then(() => surtSel()) },
    ], { cap: plural(s.length, 'element seleccionat', 'elements seleccionats'), sub: mida(s.reduce((t, x) => t + (x.s || 0), 0)) });
  };

  // botó enrere d'Android
  if (PL.APP) {
    PL.APP.addListener('backButton', () => { if (!enrere()) PL.APP.minimizeApp(); });
    // en tornar a l'app (p. ex. de Gmail, que encara llegeix les fotos per enviar-les) es deixa respirar un moment abans de tornar a llegir-les
    let tTorna = 0;
    PL.APP.addListener('appStateChange', ({ isActive }) => {
      clearTimeout(tTorna);
      if (isActive) miraFull();
      if (isActive && IX && Date.now() - darrerEscaneig > 4000) tTorna = setTimeout(reescaneja, 1500);
    });
  }
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (document.querySelector('.fons-dialeg, .menu, .editor')) enrereCapa();
    else if (!VIS.obert()) enrere();
  });
  let tCanvi = 0;
  PL.onCanvi(() => { clearTimeout(tCanvi); tCanvi = setTimeout(reescaneja, 400); });
  PL.onObre((r) => { VIS.tanca(true); obreInicial(r); });

  // girar el mòbil o triar un altre estil: la pantalla es parteix o torna a ser sencera
  const mira = () => {
    if (!IX) return;
    if (potPartir() !== HTML_PARTIT) { acabaGir(); surtSel(); mostra(GR?.ancora()); } else if (PARTIDA) mides();
  };
  addEventListener('resize', mira);
  addEventListener('xoriguer-tema', () => setTimeout(mira));

  miraFull();
  window.XActualitza?.inicia({ app: 'galeria', versio: VERSIO });

  PL.permis(false).then((r) => {
    if (r.ok) { parcial = !!r.parcial; carrega(); }
    else pantallaPermis();
  });
}

/** «Com el launcher Full»: què hi té triat ara (estil i color). Sense Full, o amb una APK que encara no ho sap mirar, l'opció no surt. */
async function miraFull() {
  const r = await PL.launcherFull();
  if (r) window.XTema?.full(r.hi ? r : null);
}

inicia();
