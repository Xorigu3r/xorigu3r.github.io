// Xoriguer Música — vistes de la biblioteca: llista virtual de cançons, graelles, detalls i menús de cançó.
import { $, T_, esc, ic, temps, durada, plural, hashColor, menu, avis, dialeg, demanaText, pregunta, llegeix, desa, mida, locale } from './util.js';
import * as BI from './biblioteca.js';
import { B, U, cerca, nomArtista, nomAlbum } from './biblioteca.js';
import * as RP from './reproductor.js';
import * as PL from './plataforma.js';
import * as GI from './gir.js';

const cont = () => $('contingut');
const ALT_FILA = 72;   // alçada de cada fila de la llista virtual (fitxa de 60 + aire); igual que --alt-fila a style.css
export const pila = [{ v: 'cancons' }];
let textCerca = '';
let VL = null;           // llista virtual activa
const op = () => llegeix('opcions', {});
const ordres = () => llegeix('ordres', {});
let alRenderitzar = null;
export const posaAlRenderitzar = (f) => { alRenderitzar = f; };

// ---------------- caràtules ----------------
export function htmlCaratula(c, mida = 160, cls = '', icona = 'nota') {
  const url = c && op().caratules !== false ? PL.caratula(c, mida) : '';
  const estil = hashColor(c ? c.albumK || c.album || c.k : '');
  return `<div class="caratula ${cls}" style="${estil}">${ic(icona)}${url ? `<img src="${esc(url)}" loading="lazy" decoding="async" alt="" data-treu-si-falla>` : ''}</div>`;
}
// sense onerror en línia (CSP): una caràtula que no es pot carregar es treu (es veu la icona del darrere)
document.addEventListener('error', (e) => { if (e.target instanceof HTMLImageElement && e.target.hasAttribute('data-treu-si-falla')) e.target.remove(); }, true);

// ---------------- navegació ----------------
export const PAGINES = ['cancons', 'albums', 'artistes', 'carpetes', 'llistes'];
const queCercava = () => !!textCerca;
/** gir: cap on es doblega el full (1 endavant, -1 enrere); sense dir-ho, el camí més curt fins a la pàgina. */
export function ves(v, p = {}, arrel = false, gir = undefined) {
  const abans = pila[0]?.v, fons = pila.length > 1 || queCercava();
  if (gir === undefined) {
    const n = PAGINES.length, k = (PAGINES.indexOf(v) - PAGINES.indexOf(abans) + n) % n;
    gir = !arrel ? 1 : k ? (k <= n / 2 ? 1 : -1) : fons ? -1 : 0;
  }
  if (arrel) pila.length = 0;
  pila.push({ v, ...p });
  netejaCerca();
  renderitza(true, false, gir);
}
export function enrere() {
  if (textCerca) { netejaCerca(); renderitza(false, false, -1); return true; }
  if (pila.length > 1) { pila.pop(); renderitza(false, true, -1); return true; }
  return false;
}
/** Lliscar amb el dit, com al launcher Full: d 1 = pàgina següent, -1 = anterior (dins d'un àlbum, llista... torna enrere). */
export function passaPagina(d) {
  if (pila.length > 1 || textCerca) { if (d < 0) enrere(); return; }
  const n = PAGINES.length, i = PAGINES.indexOf(pila[0].v);
  ves(PAGINES[(i + d + n) % n], {}, true, d);
}
/** Etiqueta de dalt (estil del launcher): nom de la pàgina i una ratlla petita. */
function posaEtiqueta(sub) { $('etq-sub').textContent = sub || 'Xoriguer Música'; }
function netejaCerca() {
  textCerca = '';
  $('cerca').value = '';
  $('b-cerca-neteja').hidden = true;
}
export function posaCerca(t) {
  textCerca = t.trim();
  $('b-cerca-neteja').hidden = !t;
  renderitza(true);
}

const scrolls = new Map();
export function renderitza(alDamunt, tornant, gir = 0) {
  const c = cont();
  const top = pila[pila.length - 1];
  const clauScroll = JSON.stringify(top);
  if (!tornant) scrolls.set(JSON.stringify(pila[pila.length - 2] || {}), c.scrollTop);
  VL?.allibera?.();      // la llista vella ja no s'ha de tornar a pintar en desplaçar-se
  VL = null;
  c.onscroll = null;
  const gira = GI.agafa(c, gir);
  c.innerHTML = '';
  // nav: marca la secció arrel
  const arrel = pila[0].v;
  const nP = PAGINES.length, iP = PAGINES.indexOf(arrel);
  document.querySelectorAll('#nav button').forEach((b) => {
    const es = b.dataset.vista === arrel;
    b.classList.toggle('actiu', es);
    b.setAttribute('aria-current', es ? 'page' : 'false');
    b.dataset.lloc = (PAGINES.indexOf(b.dataset.vista) - iP + 2 + nP) % nP;      // 0-4, la pàgina d'ara al mig (estil del launcher)
    if (es) $('etq-nom').textContent = b.textContent.trim();
  });
  posaEtiqueta('');
  if (gir) { const e = $('etq'), v = $('nav'); for (const x of [e, v]) { x.classList.remove('passa', 'passa-enrere'); void x.offsetWidth; x.classList.add(gir > 0 ? 'passa' : 'passa-enrere'); } }
  $('b-enrere').hidden = pila.length <= 1 && !textCerca;
  if (textCerca) vistaCerca(c);
  else {
    const f = { cancons: vistaCancons, albums: vistaAlbums, artistes: vistaArtistes, carpetes: vistaCarpetes, llistes: vistaLlistes,
      album: vistaAlbum, artista: vistaArtista, carpeta: vistaCarpeta, llista: vistaLlista, especial: vistaEspecial }[top.v] || vistaCancons;
    f(c, top);
  }
  if (tornant && scrolls.has(clauScroll)) c.scrollTop = scrolls.get(clauScroll);
  else if (alDamunt) c.scrollTop = 0;
  VL?.pinta();
  window.I18N?.tradueix(c);
  alRenderitzar?.();
  gira?.();
}

// ---------------- llista virtual de cançons ----------------
/**
 * cancons: [cançó] · o.claus (per reproduir; per defecte les de la llista) · o.num ('pista'|'index'|null)
 * o.ctx: {llista: id} per als menús · o.de: text «d'on ve»
 */
function filaHtml(c, i, o) {
  const act = RP.actual();
  const sona = act && act.k === c.k;
  const num = o.num === 'pista' ? (c.pista || '') : o.num === 'index' ? i + 1 : null;
  const esq = num !== null
    ? `<span class="num">${sona ? `<span class="ona"><i></i><i></i><i></i></span>` : num}</span>`
    : htmlCaratula(c, 160);
  const sub = o.sub ? o.sub(c) : [nomArtista(c.artista), o.senseAlbum ? '' : c.album].filter(Boolean).join(' · ');
  return `<div class="fila${sona ? ' sona' : ''}" data-i="${i}" role="button" tabindex="-1">
    ${o.arrossega ? `<span class="nansa" title="${esc(T_('Arrossega per moure'))}">${ic('arrossega')}</span>` : ''}
    ${esq}
    <div class="t"><b>${esc(c.titol)}</b><small>${esc(sub)}</small></div>
    ${BI.esPreferida(c.k) ? ic('cor-ple', 'cor-petit') : ''}
    <span class="dur">${c.durada ? temps(c.durada) : ''}</span>
    <button class="ic-boto" data-mes title="${esc(T_('Més'))}">${ic('mes')}</button>
  </div>`;
}

export function llistaCancons(pare, cancons, o = {}) {
  const el = document.createElement('div');
  el.className = 'llista';
  pare.appendChild(el);
  const alt = ALT_FILA;
  const sc = o.scroll || cont();
  const virtual = !o.arrossega && cancons.length > 60;
  if (!virtual) el.classList.add('normal');
  el.style.height = virtual ? cancons.length * alt + 'px' : '';
  let ini = -1, fi = -1;
  const pinta = (forca) => {
    if (!virtual) {
      el.innerHTML = cancons.map((c, i) => filaHtml(c, i, o)).join('');
      return;
    }
    const top = sc.scrollTop - el.offsetTop;
    const a = Math.max(0, Math.floor(top / alt) - 8);
    const b = Math.min(cancons.length, Math.ceil((top + sc.clientHeight) / alt) + 8);
    if (!forca && a === ini && b === fi) return;
    ini = a; fi = b;
    let h = '';
    for (let i = a; i < b; i++) h += filaHtml(cancons[i], i, o).replace('class="fila', `style="top:${i * alt}px" class="fila`);
    el.innerHTML = h;
  };
  const claus = () => (o.claus ? o.claus() : cancons.map((c) => c.k));
  el.addEventListener('click', (e) => {
    const f = e.target.closest('.fila');
    if (!f || e.target.closest('.nansa')) return;
    const i = +f.dataset.i;
    if (e.target.closest('[data-mes]')) { menuCanco(cancons[i], e, { ...o.ctx, i }); return; }
    if (o.alClicar) { o.alClicar(i); return; }
    const act = RP.actual();
    if (act && act.k === cancons[i].k && o.mateixaCua?.()) { RP.alterna(); return; }
    RP.reprodueix(claus(), i, { de: o.de || '' });
  });
  el.addEventListener('contextmenu', (e) => {
    const f = e.target.closest('.fila');
    if (!f) return;
    e.preventDefault();
    menuCanco(cancons[+f.dataset.i], e, { ...o.ctx, i: +f.dataset.i });
  });
  if (o.arrossega) arrossegable(el, o.arrossega);
  const obj = { el, pinta: () => pinta(true), refresca: () => pinta(true) };
  if (virtual) {
    const f = () => pinta(false);
    sc.addEventListener('scroll', f, { passive: true });
    obj.allibera = () => sc.removeEventListener('scroll', f);
  }
  if (!o.scroll) VL = obj;
  pinta(true);
  return obj;
}
export const refrescaLlista = () => VL?.refresca();

/** Arrossegar files per la nansa (llistes i cua). alAcabar(de, a). */
export function arrossegable(el, alAcabar) {
  el.addEventListener('pointerdown', (e) => {
    const n = e.target.closest('.nansa');
    if (!n) return;
    e.preventDefault();
    const fila = n.closest('.fila');
    const files = [...el.children];
    const de = files.indexOf(fila);
    // distància real entre files (amb el marge de les fitxes en relleu)
    const alt = files.length > 1 ? Math.abs(files[1].offsetTop - files[0].offsetTop) || fila.offsetHeight : fila.offsetHeight;
    const y0 = e.clientY;
    let a = de;
    fila.classList.add('arrossegant');
    fila.setPointerCapture(e.pointerId);
    const mou = (ev) => {
      const dy = ev.clientY - y0;
      a = Math.max(0, Math.min(files.length - 1, de + Math.round(dy / alt)));
      fila.style.transform = `translateY(${dy}px)`;
      files.forEach((f, i) => {
        if (f === fila) return;
        let d = 0;
        if (de < a && i > de && i <= a) d = -alt;
        if (de > a && i < de && i >= a) d = alt;
        f.style.transform = d ? `translateY(${d}px)` : '';
        f.style.transition = 'transform .12s';
      });
      // desplaça la llista si s'acosta a les vores
      const sc = el.closest('.contingut, .ara-panell');
      if (sc) {
        const r = sc.getBoundingClientRect();
        if (ev.clientY < r.top + 40) sc.scrollTop -= 12;
        else if (ev.clientY > r.bottom - 40) sc.scrollTop += 12;
      }
    };
    const fi = () => {
      fila.removeEventListener('pointermove', mou);
      fila.removeEventListener('pointerup', fi);
      fila.removeEventListener('pointercancel', fi);
      files.forEach((f) => { f.style.transform = ''; f.style.transition = ''; });
      fila.classList.remove('arrossegant');
      if (a !== de) alAcabar(de, a);
    };
    fila.addEventListener('pointermove', mou);
    fila.addEventListener('pointerup', fi);
    fila.addEventListener('pointercancel', fi);
  });
}

// ---------------- capçaleres ----------------
function capVista(pare, titol, compte, accions = '') {
  posaEtiqueta(compte);
  const d = document.createElement('div');
  d.className = 'vista-cap';
  d.innerHTML = `<h1>${esc(titol)}</h1><span class="compte" data-no-t>${esc(compte)}</span><div class="accions">${accions}</div>`;
  pare.appendChild(d);
  return d;
}
function botonsPlay(pare, claus, de, extra = '') {
  const d = document.createElement('div');
  d.className = 'botons-play';
  d.innerHTML = `<button class="primari" data-a="play">${ic('play')}<span>${esc(T_('Reprodueix'))}</span></button>
    <button data-a="aleatori">${ic('aleatori')}<span>${esc(T_('Aleatori'))}</span></button>${extra}`;
  d.querySelector('[data-a=play]').onclick = () => RP.reprodueix(claus(), 0, { aleatori: false, de });
  d.querySelector('[data-a=aleatori]').onclick = () => RP.reprodueix(claus(), 0, { aleatori: true, atzar: true, de });
  pare.appendChild(d);
  return d;
}
function botoOrdre(vista, opcions, actual, alCanviar) {
  const b = document.createElement('button');
  b.className = 'xip';
  b.innerHTML = `${ic('ordena')}<span>${esc(T_(opcions[actual] || Object.values(opcions)[0]))}</span>`;
  b.onclick = (e) => menu(e, Object.entries(opcions).map(([k, t]) => ({ ic: k === actual ? 'play' : 'ordena', text: T_(t), fes: () => { const o = ordres(); o[vista] = k; desa('ordres', o); alCanviar(); } })));
  return b;
}
function buit(pare, icona, titol, text, botons = '') {
  const d = document.createElement('div');
  d.className = 'buit';
  d.innerHTML = `${ic(icona, 'ic-gegant')}<h2>${esc(titol)}</h2><p>${esc(text)}</p><div class="botons">${botons}</div>`;
  pare.appendChild(d);
  return d;
}

// ---------------- vistes arrel ----------------
let pantallaBuida = null;
export const posaPantallaBuida = (f) => { pantallaBuida = f; };

function vistaCancons(c) {
  if (!B.cancons.length) { pantallaBuida?.(c); return; }
  const o = ordres().cancons || 'titol';
  const llista = BI.ordenaCancons(B.cancons, o);
  const cap = capVista(c, T_('Cançons'), plural(llista.length, 'cançó', 'cançons'));
  cap.querySelector('.accions').appendChild(botoOrdre('cancons', BI.ORDRES_CANCONS, o, () => renderitza()));
  botonsPlay(c, () => llista.map((x) => x.k), T_('Cançons'));
  llistaCancons(c, llista, { de: T_('Cançons') });
}

function graella(pare, elems, o) {
  const g = document.createElement('div');
  g.className = 'graella';
  g.innerHTML = elems.map((a, i) => `<div class="targeta${o.rodona ? ' rodona' : ''}" data-i="${i}" role="button" tabindex="0">
      <div style="position:relative">${htmlCaratula(a.car, 300, '', o.icona)}<button class="play-sobre" data-play title="${esc(T_('Reprodueix'))}">${ic('play')}</button></div>
      <div class="t"><b>${esc(o.titol(a))}</b><small>${esc(o.sub(a))}</small></div></div>`).join('');
  g.addEventListener('click', (e) => {
    const t = e.target.closest('.targeta');
    if (!t) return;
    const a = elems[+t.dataset.i];
    if (e.target.closest('[data-play]')) { RP.reprodueix(o.cancons(a).map((x) => x.k), 0, { aleatori: false, de: o.titol(a) }); return; }
    o.obre(a);
  });
  g.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.closest('.targeta')?.click(); });
  g.addEventListener('contextmenu', (e) => {
    const t = e.target.closest('.targeta');
    if (!t) return;
    e.preventDefault();
    const a = elems[+t.dataset.i];
    menuGrup(e, o.titol(a), () => o.cancons(a));
  });
  pare.appendChild(g);
}

function vistaAlbums(c) {
  if (!B.cancons.length) { pantallaBuida?.(c); return; }
  const o = ordres().albums || 'nom';
  const l = BI.ordenaAlbums(B.albums.filter((a) => a.nom), o);
  const sense = B.albums.find((a) => !a.nom);
  const cap = capVista(c, T_('Àlbums'), plural(l.length, 'àlbum', 'àlbums'));
  cap.querySelector('.accions').appendChild(botoOrdre('albums', BI.ORDRES_ALBUMS, o, () => renderitza()));
  graella(c, sense ? [...l, sense] : l, { icona: 'album', titol: (a) => nomAlbum(a.nom), sub: (a) => [a.artista, a.any || ''].filter(Boolean).join(' · '),
    cancons: (a) => a.cancons, obre: (a) => ves('album', { k: a.k }) });
}

function vistaArtistes(c) {
  if (!B.cancons.length) { pantallaBuida?.(c); return; }
  const o = ordres().artistes || 'nom';
  const l = BI.ordenaArtistes(B.artistes, o);
  const cap = capVista(c, T_('Artistes'), plural(l.length, 'artista', 'artistes'));
  cap.querySelector('.accions').appendChild(botoOrdre('artistes', BI.ORDRES_ARTISTES, o, () => renderitza()));
  graella(c, l, { rodona: true, icona: 'artista', titol: (a) => nomArtista(a.nom), sub: (a) => plural(a.cancons.length, 'cançó', 'cançons'),
    cancons: (a) => BI.ordenaCancons(a.cancons, 'album'), obre: (a) => ves('artista', { k: a.k }) });
}

function vistaCarpetes(c) {
  if (!B.cancons.length) { pantallaBuida?.(c); return; }
  capVista(c, T_('Carpetes'), plural(B.carpetes.length, 'carpeta', 'carpetes'));
  const d = document.createElement('div');
  d.innerHTML = B.carpetes.map((f, i) => `<div class="elem" data-i="${i}" role="button">
      <div class="ic-gran">${ic('carpeta')}</div>
      <div class="t"><b>${esc(f.nom)}</b><small data-no-t>${esc(f.cami)}</small></div>
      <span class="dur">${esc(plural(f.cancons.length, 'cançó', 'cançons'))}</span></div>`).join('');
  d.onclick = (e) => { const el = e.target.closest('.elem'); if (el) ves('carpeta', { k: B.carpetes[+el.dataset.i].k }); };
  d.oncontextmenu = (e) => {
    const el = e.target.closest('.elem');
    if (!el) return;
    e.preventDefault();
    const f = B.carpetes[+el.dataset.i];
    menuGrup(e, f.nom, () => f.cancons);
  };
  c.appendChild(d);
}

function vistaLlistes(c) {
  capVista(c, T_('Llistes'), '');
  const s = document.createElement('div');
  const esp = Object.entries(BI.ESPECIALS).map(([k, e]) => {
    const n = BI.especial(k).length;
    return `<div class="elem" data-esp="${k}" role="button"><div class="ic-gran ${k === 'preferides' ? 'cor' : ''}">${ic(e.ic)}</div>
      <div class="t"><b>${esc(T_(e.nom))}</b><small>${esc(plural(n, 'cançó', 'cançons'))}</small></div></div>`;
  }).join('');
  const meves = BI.U.llistes.slice().sort((a, b) => (b.canviada || 0) - (a.canviada || 0));
  s.innerHTML = `${esp}
    <div class="seccio">${esc(T_('Les meves llistes'))}</div>
    ${meves.map((l) => {
      const primera = l.claus.map(cerca).find(Boolean);
      return `<div class="elem" data-l="${esc(l.id)}" role="button">${htmlCaratula(primera, 160, 'ic-gran', 'llistes')}
        <div class="t"><b data-no-t>${esc(l.nom)}</b><small>${esc(plural(l.claus.length, 'cançó', 'cançons'))}</small></div>
        <button class="ic-boto" data-mes title="${esc(T_('Més'))}">${ic('mes')}</button></div>`;
    }).join('')}
    <div class="botons-play" style="padding-top:10px">
      <button data-nova>${ic('afegeix')}<span>${esc(T_('Nova llista'))}</span></button>
      ${PL.ESC ? `<button data-importa>${ic('importa')}<span>${esc(T_('Importa una llista M3U'))}</span></button>` : ''}
    </div>`;
  s.onclick = async (e) => {
    const esp = e.target.closest('[data-esp]');
    if (esp) { ves('especial', { k: esp.dataset.esp }); return; }
    const l = e.target.closest('[data-l]');
    if (l) {
      if (e.target.closest('[data-mes]')) { menuLlista(e, l.dataset.l); return; }
      ves('llista', { k: l.dataset.l });
      return;
    }
    if (e.target.closest('[data-nova]')) {
      const nom = await demanaText(T_('Nova llista'), '', T_('Crea'));
      if (nom) { BI.creaLlista(nom); renderitza(); }
    }
    if (e.target.closest('[data-importa]')) importaM3u();
  };
  s.oncontextmenu = (e) => { const l = e.target.closest('[data-l]'); if (l) { e.preventDefault(); menuLlista(e, l.dataset.l); } };
  c.appendChild(s);
}

async function importaM3u() {
  const r = await PL.ESC.importaM3u();
  if (!r) return;
  const cs = await PL.infoDe(r.camins);
  for (const x of cs) if (!B.perK.has(x.k)) B.extres.set(x.k, x);
  const l = BI.creaLlista(r.nom, cs.map((x) => x.k));
  avis(T_('Llista «{n}» importada: {c}.', { n: r.nom, c: plural(cs.length, 'cançó', 'cançons') }));
  ves('llista', { k: l.id });
}

// ---------------- detalls ----------------
function capDetall(pare, o) {
  posaEtiqueta(o.titol);
  const d = document.createElement('div');
  d.className = 'detall-cap';
  d.innerHTML = `${htmlCaratula(o.car, 512, o.rodona ? 'rodona' : '', o.icona)}<div class="t"><div class="tipus">${esc(o.tipus)}</div>
    <h1 data-no-t>${esc(o.titol)}</h1><div class="sub">${o.sub}</div></div>`;
  pare.appendChild(d);
  return d;
}

function vistaAlbum(c, p) {
  const a = B.perAlbum.get(p.k);
  if (!a) { enrere(); return; }
  const artista = a.artista;
  const cap = capDetall(c, { car: a.car, icona: 'album', tipus: T_('Àlbum'), titol: nomAlbum(a.nom),
    sub: `${artista ? `<button class="enllac" data-art data-no-t>${esc(artista)}</button> · ` : ''}${a.any ? a.any + ' · ' : ''}${esc(plural(a.cancons.length, 'cançó', 'cançons'))} · ${esc(durada(a.durada))}` });
  cap.querySelector('[data-art]')?.addEventListener('click', () => {
    const ar = B.perArtista.get(artista.toLowerCase());
    if (ar) ves('artista', { k: ar.k });
  });
  const bp = botonsPlay(c, () => a.cancons.map((x) => x.k), nomAlbum(a.nom), `<button class="ic-boto" data-mes title="${esc(T_('Més'))}">${ic('mes')}</button>`);
  bp.querySelector('[data-mes]').onclick = (e) => menuGrup(e, nomAlbum(a.nom), () => a.cancons);
  const diversos = a.artistes.size > 1;
  llistaCancons(c, a.cancons, { num: 'pista', senseAlbum: true, de: nomAlbum(a.nom), sub: (x) => (diversos ? nomArtista(x.artista) : (x.disc > 1 ? T_('Disc {n}', { n: x.disc }) : nomArtista(x.artista))) });
}

function vistaArtista(c, p) {
  const ar = B.perArtista.get(p.k);
  if (!ar) { enrere(); return; }
  const albums = BI.ordenaAlbums([...ar.albums].map((k) => B.perAlbum.get(k)).filter(Boolean), 'any');
  const cancons = BI.ordenaCancons(ar.cancons, 'album');
  capDetall(c, { car: ar.car, rodona: true, icona: 'artista', tipus: T_('Artista'), titol: nomArtista(ar.nom),
    sub: esc([albums.length ? plural(albums.length, 'àlbum', 'àlbums') : '', plural(cancons.length, 'cançó', 'cançons')].filter(Boolean).join(' · ')) });
  const bp = botonsPlay(c, () => cancons.map((x) => x.k), nomArtista(ar.nom), `<button class="ic-boto" data-mes title="${esc(T_('Més'))}">${ic('mes')}</button>`);
  bp.querySelector('[data-mes]').onclick = (e) => menuGrup(e, nomArtista(ar.nom), () => cancons);
  const mes = BI.ordenaCancons(cancons, 'escoltades').filter((x) => U.comptes[x.k]).slice(0, 5);
  if (mes.length) {
    c.insertAdjacentHTML('beforeend', `<div class="seccio">${esc(T_('Les més escoltades'))}</div>`);
    llistaCancons(c, mes, { de: nomArtista(ar.nom), scroll: cont() });
  }
  if (albums.length > 1 || (albums.length === 1 && albums[0].cancons.length !== cancons.length)) {
    c.insertAdjacentHTML('beforeend', `<div class="seccio">${esc(T_('Àlbums'))}</div>`);
    graella(c, albums, { icona: 'album', titol: (a) => nomAlbum(a.nom), sub: (a) => (a.any ? String(a.any) : plural(a.cancons.length, 'cançó', 'cançons')),
      cancons: (a) => a.cancons, obre: (a) => ves('album', { k: a.k }) });
  }
  c.insertAdjacentHTML('beforeend', `<div class="seccio">${esc(T_('Totes les cançons'))}</div>`);
  llistaCancons(c, cancons, { de: nomArtista(ar.nom) });
}

function vistaCarpeta(c, p) {
  const f = B.perCarpeta.get(p.k);
  if (!f) { enrere(); return; }
  capDetall(c, { car: f.car, icona: 'carpeta', tipus: T_('Carpeta'), titol: f.nom, sub: `<span data-no-t>${esc(f.cami)}</span><br>${esc(plural(f.cancons.length, 'cançó', 'cançons'))}` });
  const bp = botonsPlay(c, () => f.cancons.map((x) => x.k), f.nom, `<button class="ic-boto" data-mes title="${esc(T_('Més'))}">${ic('mes')}</button>`);
  bp.querySelector('[data-mes]').onclick = (e) => menuGrup(e, f.nom, () => f.cancons);
  llistaCancons(c, f.cancons, { de: f.nom });
}

function vistaEspecial(c, p) {
  const e = BI.ESPECIALS[p.k];
  const l = BI.especial(p.k);
  capDetall(c, { car: l[0], icona: e.ic, tipus: T_('Llista'), titol: T_(e.nom), sub: esc(plural(l.length, 'cançó', 'cançons') + (l.length ? ' · ' + durada(l.reduce((s, x) => s + (x.durada || 0), 0)) : '')) });
  if (!l.length) {
    buit(c, e.ic, T_('Encara no hi ha res'), p.k === 'preferides' ? T_('Toca el cor d\'una cançó per afegir-la a les preferides.') : T_('Escolta música i apareixerà aquí.'));
    return;
  }
  botonsPlay(c, () => l.map((x) => x.k), T_(e.nom));
  llistaCancons(c, l, { de: T_(e.nom), num: p.k === 'mes' ? 'index' : null, sub: p.k === 'mes' ? (x) => `${nomArtista(x.artista)} · ${T_('{n} cops', { n: U.comptes[x.k] })}` : null });
}

function vistaLlista(c, p) {
  const l = BI.llista(p.k);
  if (!l) { enrere(); return; }
  const items = l.claus.map((k, i) => ({ c: cerca(k), i })).filter((x) => x.c);
  const cancons = items.map((x) => x.c);
  capDetall(c, { car: cancons[0], icona: 'llistes', tipus: T_('Llista'), titol: l.nom,
    sub: esc(plural(cancons.length, 'cançó', 'cançons') + (cancons.length ? ' · ' + durada(cancons.reduce((s, x) => s + (x.durada || 0), 0)) : '')) });
  const bp = botonsPlay(c, () => cancons.map((x) => x.k), l.nom, `<button class="ic-boto" data-mes title="${esc(T_('Més'))}">${ic('mes')}</button>`);
  bp.querySelector('[data-mes]').onclick = (e) => menuLlista(e, l.id);
  if (!cancons.length) {
    buit(c, 'llistes', T_('La llista és buida'), T_('Fes servir «Afegeix a una llista» al menú ⋮ de qualsevol cançó.'));
    return;
  }
  llistaCancons(c, cancons, { de: l.nom, ctx: { llista: l.id, idx: items.map((x) => x.i) },
    arrossega: cancons.length <= 1500 ? (de, a) => { BI.mouALlista(l.id, items[de].i, items[a].i); renderitza(); } : null });
}

function vistaCerca(c) {
  const r = BI.busca(textCerca);
  if (!r || (!r.cancons.length && !r.albums.length && !r.artistes.length)) {
    buit(c, 'cerca', T_('No hi ha resultats'), T_('Prova amb una altra paraula.'));
    return;
  }
  if (r.artistes.length) {
    c.insertAdjacentHTML('beforeend', `<div class="seccio">${esc(T_('Artistes'))}</div>`);
    graella(c, r.artistes, { rodona: true, icona: 'artista', titol: (a) => nomArtista(a.nom), sub: (a) => plural(a.cancons.length, 'cançó', 'cançons'),
      cancons: (a) => BI.ordenaCancons(a.cancons, 'album'), obre: (a) => ves('artista', { k: a.k }) });
  }
  if (r.albums.length) {
    c.insertAdjacentHTML('beforeend', `<div class="seccio">${esc(T_('Àlbums'))}</div>`);
    graella(c, r.albums, { icona: 'album', titol: (a) => nomAlbum(a.nom), sub: (a) => a.artista, cancons: (a) => a.cancons, obre: (a) => ves('album', { k: a.k }) });
  }
  if (r.cancons.length) {
    c.insertAdjacentHTML('beforeend', `<div class="seccio">${esc(T_('Cançons'))} · ${r.cancons.length}</div>`);
    llistaCancons(c, r.cancons, { de: T_('Cerca') });
  }
}

// ---------------- menús ----------------
function capMenu(c) {
  return `${htmlCaratula(c, 160)}<div class="t"><b data-no-t>${esc(c.titol)}</b><small data-no-t>${esc(nomArtista(c.artista))}</small></div>`;
}
export function menuCanco(c, e, ctx = {}) {
  if (!c) return;
  const al = B.perAlbum.get(c.albumK);
  const ar = c.artista && B.perArtista.get(c.artista.toLowerCase());
  const pref = BI.esPreferida(c.k);
  menu(e, [
    { ic: 'seguent-cua', text: T_('Reprodueix a continuació'), fes: () => { RP.afegeixSeguent([c.k]); avis(T_('Sonarà a continuació')); } },
    { ic: 'cua-afegeix', text: T_('Afegeix a la cua'), fes: () => { RP.afegeixCua([c.k]); avis(T_('Afegida a la cua')); } },
    { ic: 'llistes', text: T_('Afegeix a una llista…'), fes: () => triaLlista([c.k]) },
    { ic: pref ? 'cor-ple' : 'cor', text: pref ? T_('Treu de preferides') : T_('Afegeix a preferides'), fes: () => { BI.alternaPreferida(c.k); emetCanviPreferida(); } },
    '-',
    al && c.album ? { ic: 'album', text: T_("Ves a l'àlbum"), fes: () => { tancaAra?.(); ves('album', { k: al.k }); } } : null,
    ar ? { ic: 'artista', text: T_("Ves a l'artista"), fes: () => { tancaAra?.(); ves('artista', { k: ar.k }); } } : null,
    ctx.llista ? { ic: 'esborra', text: T_('Treu de la llista'), fes: () => { BI.treuDeLlista(ctx.llista, ctx.idx[ctx.i]); renderitza(); } } : null,
    ctx.cua !== undefined ? { ic: 'esborra', text: T_('Treu de la cua'), fes: () => RP.treu(ctx.cua) } : null,
    !c.web && !c.extern && B.perK.has(c.k) ? { ic: 'ull', text: T_('Treu de la biblioteca'), fes: () => treuDeBiblioteca([c]) } : null,
    PL.potEliminar(c) ? { ic: 'esborra', text: T_('Elimina la cançó…'), fes: () => eliminaCancons([c]) } : null,
    { ic: 'info', text: T_('Informació'), fes: () => infoCanco(c) },
    PL.ESC && c.cami ? { ic: 'carpeta', text: T_('Mostra a la carpeta'), fes: () => PL.ESC.mostraCarpeta(c.cami) } : null,
  ], { cap: capMenu(c) });
}
let tancaAra = null;
export const posaTancaAra = (f) => { tancaAra = f; };
let alCanviPreferida = null;
export const posaAlCanviPreferida = (f) => { alCanviPreferida = f; };
function emetCanviPreferida() { alCanviPreferida?.(); refrescaLlista(); }

export function menuGrup(e, titol, cancons) {
  menu(e, [
    { ic: 'play', text: T_('Reprodueix'), fes: () => RP.reprodueix(cancons().map((x) => x.k), 0, { aleatori: false, de: titol }) },
    { ic: 'aleatori', text: T_('Aleatori'), fes: () => RP.reprodueix(cancons().map((x) => x.k), 0, { aleatori: true, atzar: true, de: titol }) },
    { ic: 'seguent-cua', text: T_('Reprodueix a continuació'), fes: () => { RP.afegeixSeguent(cancons().map((x) => x.k)); avis(T_('Sonarà a continuació')); } },
    { ic: 'cua-afegeix', text: T_('Afegeix a la cua'), fes: () => { RP.afegeixCua(cancons().map((x) => x.k)); avis(T_('Afegides a la cua')); } },
    { ic: 'llistes', text: T_('Afegeix a una llista…'), fes: () => triaLlista(cancons().map((x) => x.k)) },
    '-',
    { ic: 'ull', text: T_('Treu de la biblioteca'), fes: () => treuDeBiblioteca(cancons().filter((x) => B.perK.has(x.k))) },
    cancons().some(PL.potEliminar) ? { ic: 'esborra', text: T_('Elimina les cançons…'), fes: () => eliminaCancons(cancons()) } : null,
  ], { cap: `<div class="t"><b data-no-t>${esc(titol)}</b><small>${esc(plural(cancons().length, 'cançó', 'cançons'))}</small></div>` });
}

function menuLlista(e, id) {
  const l = BI.llista(id);
  if (!l) return;
  const cancons = () => l.claus.map(cerca).filter(Boolean);
  menu(e, [
    { ic: 'play', text: T_('Reprodueix'), fes: () => RP.reprodueix(cancons().map((x) => x.k), 0, { aleatori: false, de: l.nom }) },
    { ic: 'aleatori', text: T_('Aleatori'), fes: () => RP.reprodueix(cancons().map((x) => x.k), 0, { aleatori: true, atzar: true, de: l.nom }) },
    { ic: 'cua-afegeix', text: T_('Afegeix a la cua'), fes: () => RP.afegeixCua(cancons().map((x) => x.k)) },
    '-',
    { ic: 'edita', text: T_('Canvia el nom'), fes: async () => { const n = await demanaText(T_('Canvia el nom'), l.nom, T_('Desa')); if (n) { BI.reanomenaLlista(id, n); renderitza(); } } },
    PL.ESC ? { ic: 'exporta', text: T_('Exporta en M3U'), fes: async () => { const r = await PL.ESC.exportaM3u({ nom: l.nom, camins: cancons().map((x) => x.cami).filter(Boolean) }); if (r) avis(T_('Llista desada')); } } : null,
    { ic: 'esborra', text: T_('Esborra la llista'), fes: async () => {
      if (await pregunta(T_('Esborra la llista'), T_('Segur que vols esborrar «{n}»? Les cançons no s\'esborren.', { n: l.nom }), T_('Esborra'), true)) {
        BI.esborraLlista(id);
        if (pila[pila.length - 1].v === 'llista') enrere(); else renderitza();
      }
    } },
  ], { cap: `<div class="t"><b data-no-t>${esc(l.nom)}</b><small>${esc(plural(l.claus.length, 'cançó', 'cançons'))}</small></div>` });
}

export async function triaLlista(claus) {
  const ll = U.llistes.slice().sort((a, b) => (b.canviada || 0) - (a.canviada || 0));
  const v = await dialeg({
    titol: T_('Afegeix a una llista'), full: true,
    html: `<div class="tria-llista"><button data-v="__nova">${ic('afegeix')}<span>${esc(T_('Nova llista…'))}</span></button>
      ${ll.map((l) => `<button data-v="${esc(l.id)}">${ic('llistes')}<span data-no-t>${esc(l.nom)}</span><small style="margin-left:auto">${l.claus.length}</small></button>`).join('')}</div>`,
    alObrir: (cos, tanca) => cos.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => tanca(b.dataset.v); }),
  });
  if (!v) return;
  if (v === '__nova') {
    const nom = await demanaText(T_('Nova llista'), '', T_('Crea'));
    if (!nom) return;
    BI.creaLlista(nom, claus);
    avis(T_('Afegit a «{n}»', { n: nom }));
  } else {
    const n = BI.afegeixALlista(v, claus);
    avis(n ? T_('Afegit a «{n}»', { n: BI.llista(v).nom }) : T_('Ja hi era'));
  }
  if (pila[pila.length - 1].v === 'llistes') renderitza();
}

/** Treu cançons de la biblioteca sense esborrar els fitxers (es pot desfer a Opcions). */
export function treuDeBiblioteca(cs) {
  const claus = cs.map((c) => c.k);
  BI.amaga(claus);
  RP.treuClaus(claus);
  renderitza();
  avis(cs.length === 1 ? T_('«{t}» tret de la biblioteca', { t: cs[0].titol }) : T_('Tretes de la biblioteca: {n}', { n: cs.length }), {
    accio: T_('Desfés'), ms: 6000,
    fes: () => { for (const k of claus) delete U.amagades[k]; BI.desaUsuari('amagades'); BI.posa(BI.totesLesCancons()); renderitza(); },
  });
}
/** Elimina els fitxers del dispositiu. */
export async function eliminaCancons(cs) {
  const ok = cs.filter(PL.potEliminar);
  if (!ok.length) return;
  const text = PL.tipus === 'escriptori'
    ? T_("«{t}» s'enviarà a la paperera de reciclatge de l'ordinador.", { t: ok.length === 1 ? ok[0].titol : plural(ok.length, 'cançó', 'cançons') })
    : T_("«{t}» s'esborrarà del mòbil. Android et demanarà que ho confirmis.", { t: ok.length === 1 ? ok[0].titol : plural(ok.length, 'cançó', 'cançons') });
  if (!(await pregunta(T_('Elimina la cançó'), text, T_('Elimina'), true))) return;
  let fora = [];
  try { fora = await PL.elimina(ok); } catch (e) { console.warn(e); }
  if (!fora.length) { avis(T_("No s'ha eliminat")); return; }
  RP.treuClaus(fora);
  BI.oblida(fora);
  renderitza();
  avis(fora.length === 1 ? T_('Cançó eliminada') : T_('Cançons eliminades: {n}', { n: fora.length }));
}

export function infoCanco(c) {
  const files = [
    [T_('Títol'), c.titol], [T_('Artista'), c.artista], [T_('Àlbum'), c.album], [T_("Artista de l'àlbum"), c.artistaAlbum],
    [T_('Pista'), c.pista ? (c.disc ? c.disc + '-' : '') + c.pista : ''], [T_('Any'), c.any || ''], [T_('Gènere'), c.genere],
    [T_('Durada'), c.durada ? temps(c.durada) : ''], [T_('Format'), c.format || c.tipus], [T_('Mida'), c.mida ? mida(c.mida) : ''],
    [T_('Reproduccions'), String(U.comptes[c.k] || 0)],
    [T_('Escoltada per última vegada'), U.darrers[c.k] ? new Date(U.darrers[c.k]).toLocaleString(locale()) : ''],
    [T_('Fitxer'), c.cami || c.nom || c.uri || ''],
  ].filter((f) => f[1]);
  dialeg({ titol: T_('Informació'), html: `<div class="info-taula" data-no-t>${files.map(([a, b]) => `<span>${esc(a)}</span><span>${esc(b)}</span>`).join('')}</div>`,
    accions: [{ text: T_('Tanca'), valor: 'ok', primari: true }] });
}
