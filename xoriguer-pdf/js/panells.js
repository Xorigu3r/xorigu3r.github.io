// Panell lateral: miniatures, índex, comentaris, marcadors, adjunts i capes.
import { E, on } from './estat.js';
import { $, T_, esc, llegeix, desa, dataCurta, avis } from './util.js';
import { renderitza, vesA } from './visor.js';
import { selecciona, editaComentari } from './anotacions.js';
import { desaFitxer } from './plataforma.js';

let actiu = 'miniatures';
export const panellObert = () => !$('panell').hidden;
export function obrePanell(v) {
  const p = $('panell');
  p.hidden = v === undefined ? !p.hidden : !v;
  desa('panell', !p.hidden);
  if (!p.hidden) omple();
}
export function triaPanell(nom) {
  actiu = nom;
  document.querySelectorAll('#panell-tabs [data-panell]').forEach((b) => b.classList.toggle('activa', b.dataset.panell === nom));
  document.querySelectorAll('[data-pcos]').forEach((d) => { d.hidden = d.dataset.pcos !== nom; });
  omple();
}
function omple() {
  if (!E.doc || $('panell').hidden) return;
  ({ miniatures, index, comentaris, marcadors, adjunts }[actiu])();
}

// ---------- miniatures (amb memòria cau compartida amb l'organitzador) ----------
const cau = new Map(); // `${versio}:${i}` -> canvas
let cua = Promise.resolve();
export function miniatura(i, amplada = 300) {
  const clau = `${E.doc.id}:${E.doc.versio}:${i}`;
  if (cau.has(clau)) return Promise.resolve(cau.get(clau));
  const pdf = E.doc.pdf;
  const p = cua.then(async () => {
    if (E.doc?.pdf !== pdf) return null;
    if (cau.has(clau)) return cau.get(clau);
    const c = await renderitza(pdf, i, { amplada });
    cau.set(clau, c);
    if (cau.size > 600) cau.delete(cau.keys().next().value);
    return c;
  }).catch(() => null);
  cua = p.then(() => {}, () => {});
  return p;
}
export function copiaCanvas(c) {
  const n = document.createElement('canvas'); n.width = c.width; n.height = c.height;
  n.getContext('2d').drawImage(c, 0, 0); return n;
}
let obs = null; let versioMini = null;
function miniatures() {
  const cont = $('miniatures');
  const clau = E.doc.id + ':' + E.doc.versio;
  if (versioMini === clau && cont.childElementCount) { marcaActual(); return; }
  versioMini = clau;
  cont.innerHTML = '';
  obs?.disconnect();
  obs = new IntersectionObserver((ents) => {
    for (const e of ents) {
      if (!e.isIntersecting) continue;
      const b = e.target; obs.unobserve(b);
      const i = +b.dataset.i;
      miniatura(i).then((c) => { if (c && b.isConnected) { const full = b.querySelector('.mini-full'); full.style.aspectRatio = ''; full.replaceChildren(copiaCanvas(c)); } });
    }
  }, { root: $('panell').querySelector('.panell-cos'), rootMargin: '300px' });
  const n = E.doc.pdf.numPages;
  const pv = E.viewer.getPageView(0);
  const ratio = pv?.viewport ? pv.viewport.width / pv.viewport.height : 0.707;
  const frag = document.createDocumentFragment();
  for (let i = 0; i < n; i++) {
    const b = document.createElement('button');
    b.className = 'mini-pag'; b.dataset.i = i; b.type = 'button';
    b.innerHTML = `<div class="mini-full" style="aspect-ratio:${ratio}"></div><span>${i + 1}</span>`;
    b.onclick = () => { vesA(i + 1); if (matchMedia('(max-width: 760px)').matches) obrePanell(false); };
    frag.appendChild(b); obs.observe(b);
  }
  cont.appendChild(frag);
  marcaActual(true);
}
function marcaActual(desplaça = true) {
  if (actiu !== 'miniatures' || $('panell').hidden || !E.doc) return;
  const n = E.viewer.currentPageNumber - 1;
  let act = null;
  $('miniatures').querySelectorAll('.mini-pag').forEach((b) => { const s = +b.dataset.i === n; b.classList.toggle('actual', s); if (s) act = b; });
  if (act && desplaça) act.scrollIntoView({ block: 'nearest' });
}

// ---------- índex ----------
async function index() {
  const arbre = $('index-arbre');
  if (arbre.dataset.versio === String(E.doc.id + E.doc.versio)) return;
  arbre.dataset.versio = E.doc.id + E.doc.versio;
  arbre.innerHTML = '';
  const ol = await E.doc.pdf.getOutline().catch(() => null);
  $('index-buit').hidden = !!ol?.length;
  if (!ol?.length) return;
  const fes = (items, nivell) => {
    const ul = document.createElement('ul');
    for (const it of items) {
      const li = document.createElement('li');
      const fila = document.createElement('div'); fila.className = 'fila-arbre';
      const fills = it.items?.length;
      const pl = document.createElement('button'); pl.className = 'plega'; pl.type = 'button';
      pl.textContent = fills ? (nivell > 0 ? '▸' : '▾') : '';
      const en = document.createElement('button'); en.className = 'enllac'; en.type = 'button';
      en.textContent = it.title; en.title = it.title;
      if (it.bold) en.style.fontWeight = '700'; if (it.italic) en.style.fontStyle = 'italic';
      en.onclick = () => {
        if (it.dest) E.linkService.goToDestination(it.dest);
        else if (it.url && /^(https?|mailto|tel):/i.test(it.url)) window.open(it.url, '_blank', 'noopener');
        if (matchMedia('(max-width: 760px)').matches) obrePanell(false);
      };
      fila.append(pl, en); li.appendChild(fila);
      if (fills) {
        const sub = fes(it.items, nivell + 1); sub.hidden = nivell > 0; li.appendChild(sub);
        pl.onclick = () => { sub.hidden = !sub.hidden; pl.textContent = sub.hidden ? '▸' : '▾'; };
      }
      ul.appendChild(li);
    }
    return ul;
  };
  arbre.appendChild(fes(ol, 0));
}

// ---------- comentaris ----------
const NOMS = () => ({
  ressalta: T_('Ressaltat'), subratlla: T_('Subratllat'), ratlla: T_('Ratllat'), llapis: T_('Dibuix'), text: T_('Text'),
  nota: T_('Nota'), rect: T_('Rectangle'), cercle: T_('El·lipse'), linia: T_('Línia'), fletxa: T_('Fletxa'), imatge: T_('Imatge'), tapa: T_('Zona per tapar'),
});
const SUBTIPUS_DOC = { Text: 'Nota', Highlight: 'Ressaltat', Underline: 'Subratllat', StrikeOut: 'Ratllat', FreeText: 'Text', Ink: 'Dibuix', Square: 'Rectangle', Circle: 'El·lipse', Line: 'Línia', Stamp: 'Segell', Squiggly: 'Subratllat' };
let docAnots = null; let docAnotsVersio = null;
async function anotacionsDelDocument() {
  const clau = E.doc.id + ':' + E.doc.versio;
  if (docAnotsVersio === clau) return docAnots;
  docAnotsVersio = clau; docAnots = [];
  const n = Math.min(E.doc.pdf.numPages, 400);
  for (let i = 0; i < n; i++) {
    const p = await E.doc.pdf.getPage(i + 1);
    const as = await p.getAnnotations({ intent: 'display' }).catch(() => []);
    for (const a of as) {
      if (!SUBTIPUS_DOC[a.subtype] || String(a.id || '').startsWith('xp-') || (a.annotationName || '').startsWith('xp-')) continue;
      const text = a.contentsObj?.str || a.richText?.str || '';
      if (!text && !['Highlight', 'Underline', 'StrikeOut', 'Text'].includes(a.subtype)) continue;
      docAnots.push({ pag: i, tipus: SUBTIPUS_DOC[a.subtype], text, autor: a.titleObj?.str || '', color: a.color ? `rgb(${a.color.join(',')})` : '#888' });
    }
  }
  return docAnots;
}
async function comentaris() {
  const llista = $('comentaris-llista');
  const noms = NOMS();
  const meves = [...E.anots].sort((a, b) => a.pag - b.pag || a.t - b.t);
  const delDoc = await anotacionsDelDocument();
  $('comentaris-buit').hidden = !!(meves.length || delDoc.length);
  const perPag = new Map();
  for (const a of meves) (perPag.get(a.pag) || perPag.set(a.pag, []).get(a.pag)).push({ a });
  for (const d of delDoc) (perPag.get(d.pag) || perPag.set(d.pag, []).get(d.pag)).push({ d });
  llista.innerHTML = '';
  for (const pag of [...perPag.keys()].sort((x, y) => x - y)) {
    const g = document.createElement('div'); g.className = 'com-grup';
    g.innerHTML = `<h4>${esc(T_('Pàgina {n}', { n: pag + 1 }))}</h4>`;
    for (const { a, d } of perPag.get(pag)) {
      const b = document.createElement('button'); b.type = 'button';
      if (a) {
        b.className = 'com-item';
        const resum = a.comentari || (a.tipus === 'text' ? a.text : a.text ? '«' + a.text.slice(0, 90) + '»' : '');
        b.innerHTML = `<span class="pastilla" style="background:${esc(a.color || '#888')}"></span><span><b>${esc(noms[a.tipus] || a.tipus)}</b>${resum ? '<br>' + esc(resum) : ''}<small>${esc(a.autor || '')} ${esc(dataCurta(a.t))}</small></span>`;
        b.onclick = () => { vesA(pag + 1); if (E.mode === 'llegeix') document.querySelector('[data-mode=anota]').click(); selecciona(a.id); };
        b.ondblclick = () => editaComentari(a);
      } else {
        b.className = 'com-item del-doc';
        b.innerHTML = `<span class="pastilla" style="background:${esc(d.color)}"></span><span><b>${esc(T_(d.tipus))}</b>${d.text ? '<br>' + esc(d.text) : ''}<small>${esc(d.autor)} · ${esc(T_('del document'))}</small></span>`;
        b.onclick = () => vesA(pag + 1);
      }
      g.appendChild(b);
    }
    llista.appendChild(g);
  }
}

// ---------- marcadors propis ----------
const claveMarc = () => 'marcadors.' + E.doc.id;
export function afegeixMarcador() {
  if (!E.doc) return;
  const n = E.viewer.currentPageNumber;
  const l = llegeix(claveMarc(), []);
  if (!l.some((m) => m.pag === n)) { l.push({ pag: n, nom: T_('Pàgina {n}', { n }) }); l.sort((a, b) => a.pag - b.pag); desa(claveMarc(), l); }
  avis(T_('Marcador afegit a la pàgina {n}', { n }));
  if (actiu === 'marcadors') marcadors();
}
function marcadors() {
  const ul = $('marcadors-llista'); ul.innerHTML = '';
  const l = llegeix(claveMarc(), []);
  $('marcadors-buit').hidden = l.length > 0;
  l.forEach((m, k) => {
    const li = document.createElement('li');
    li.innerHTML = `<button type="button"><svg class="ic"><use href="#i-marcador"/></svg><span>${esc(m.nom)}</span></button>
      <button class="ic-boto" title="${esc(T_('Canvia el nom'))}" data-a="nom"><svg class="ic"><use href="#i-text"/></svg></button>
      <button class="ic-boto" title="${esc(T_('Esborra'))}" data-a="treu"><svg class="ic"><use href="#i-paperera"/></svg></button>`;
    li.firstElementChild.onclick = () => vesA(m.pag);
    li.querySelector('[data-a=nom]').onclick = () => { const nn = prompt(T_('Nom del marcador'), m.nom); if (nn) { l[k].nom = nn; desa(claveMarc(), l); marcadors(); } };
    li.querySelector('[data-a=treu]').onclick = () => { l.splice(k, 1); desa(claveMarc(), l); marcadors(); };
    ul.appendChild(li);
  });
}

// ---------- adjunts i capes ----------
async function adjunts() {
  const ul = $('adjunts-llista'); ul.innerHTML = '';
  const adj = await E.doc.pdf.getAttachments().catch(() => null);
  const llista = adj ? Object.values(adj) : [];
  $('adjunts-buit').hidden = llista.length > 0;
  for (const a of llista) {
    const li = document.createElement('li');
    li.innerHTML = `<button type="button"><svg class="ic"><use href="#i-adjunt"/></svg><span>${esc(a.filename)}</span></button>`;
    li.firstElementChild.onclick = () => desaFitxer(a.content, a.filename);
    ul.appendChild(li);
  }
  const cul = $('capes-llista'); cul.innerHTML = '';
  const cfg = await E.viewer.optionalContentConfigPromise?.catch(() => null);
  const grups = [];
  if (cfg) { try { for (const [id, g] of cfg) grups.push([id, g]); } catch { /* sense capes */ } }
  $('capes-buit').hidden = grups.length > 0;
  for (const [id, g] of grups) {
    const li = document.createElement('li');
    li.innerHTML = `<label class="check" style="margin:2px 0"><input type="checkbox" ${g.visible ? 'checked' : ''}> <span>${esc(g.name || id)}</span></label>`;
    li.querySelector('input').onchange = (e) => { cfg.setVisibility(id, e.target.checked); E.viewer.optionalContentConfigPromise = Promise.resolve(cfg); };
    cul.appendChild(li);
  }
}

on('pagina', () => marcaActual());
on('anots', () => { if (actiu === 'comentaris') comentaris(); });
on('doc-obert', () => { versioMini = null; docAnotsVersio = null; $('index-arbre').dataset.versio = ''; omple(); });
on('doc-canviat', () => { versioMini = null; docAnotsVersio = null; $('index-arbre').dataset.versio = ''; omple(); });
on('doc-recarregat', () => { versioMini = null; docAnotsVersio = null; $('index-arbre').dataset.versio = ''; omple(); });
on('doc-tancat', () => { cau.clear(); });
