// Xoriguer Textos · revisió i referències: control de canvis, comentaris, notes al peu i al final, índex,
// panell de navegació, llegir en veu alta, dictat i mode lectura.
import { crea, fragmentDe, canvis, resolCanvis, repagina } from '../vendor/editor.js';
import { T_, idioma } from './i18n.js';
import { $, avis, esc } from './util.js';

let C = null; // { ed, S, obreDialeg, marcaModificat }
export function iniciaRevisio(ctx) {
  C = ctx;
  const st = C.ed.storage.paginacio;
  st.nota = (n, num) => elNota(n, num);
  st.alcadaNota = (n, num) => alcada(elNota(n, num));
  st.notesFinals = (l) => elFinals(l);
  st.alcadaFinals = (l) => alcada(elFinals(l));
  st.onMesura = (pb) => actualitzaIndexs(pb);
  C.ed.storage.controlCanvis.autor = autor();
  connecta();
}

const ROMA = ['', 'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'];
const roma = (n) => (n < ROMA.length ? ROMA[n] : String(n));
const autor = () => localStorage.getItem('xt.autor') || '';

// ───────────── notes ─────────────
function cosNota(n) {
  const el = document.createElement('div');
  try { el.append(fragmentDe(C.ed, { type: 'doc', content: n.attrs.contingut?.length ? n.attrs.contingut : [{ type: 'paragraph' }] })); } catch (e) { console.warn(e); }
  return el;
}
function elNota(n, num) {
  const d = document.createElement('div');
  d.className = 'nota-cos';
  const s = document.createElement('sup'); s.textContent = num;
  const c = cosNota(n);
  c.className = 'nota-text';
  d.append(s, c);
  d.addEventListener('dblclick', () => editaNotaNum('peu', num));
  return d;
}
function elFinals(l) {
  const d = document.createElement('div');
  d.className = 'notes-finals';
  const t = document.createElement('div'); t.className = 'notes-finals-titol'; t.textContent = T_('Notes');
  d.append(t);
  for (const x of l) {
    const e = document.createElement('div'); e.className = 'nota-cos';
    const s = document.createElement('sup'); s.textContent = roma(x.num);
    const c = cosNota(x.n); c.className = 'nota-text';
    e.append(s, c);
    e.addEventListener('dblclick', () => editaNotaNum('final', x.num));
    d.append(e);
  }
  return d;
}
// alçada d'un element amb l'amplada del text de la pàgina
let mesurador = null;
function alcada(el) {
  if (!mesurador) {
    mesurador = document.createElement('div');
    mesurador.className = 'tiptap mesurador';
    document.body.append(mesurador);
  }
  const p = C.S.xt.pagina;
  mesurador.style.width = (p.w - p.ml - p.mr) + 'px';
  mesurador.replaceChildren(el);
  const h = el.getBoundingClientRect().height;
  mesurador.replaceChildren();
  return h;
}

/** posició de la nota número «num» del tipus donat */
function posNota(tipus, num) {
  let k = 0, r = null;
  C.ed.state.doc.descendants((n, pos) => {
    if (r !== null) return false;
    if (n.type.name === 'nota' && (n.attrs.tipus === 'final') === (tipus === 'final') && ++k === num) r = pos;
  });
  return r;
}
function editaNotaNum(tipus, num) { const p = posNota(tipus, num); if (p !== null) editaNota(p); }

export function insereixNota(tipus = 'peu') {
  const { ed } = C;
  const { to } = ed.state.selection;
  ed.chain().focus().insertContentAt(to, { type: 'nota', attrs: { tipus, contingut: [{ type: 'paragraph' }] } }).run();
  editaNota(to, true);
}

async function editaNota(pos, nova = false) {
  const { ed, obreDialeg } = C;
  const n = ed.state.doc.nodeAt(pos);
  if (!n || n.type.name !== 'nota') return;
  const f = $('dlgForm');
  f.innerHTML = `<h3>${esc(T_(n.attrs.tipus === 'final' ? 'Nota al final' : 'Nota al peu'))}</h3>
    <div class="mini-ed" id="notaEd"></div>
    <div class="botons">${nova ? '' : `<button value="treu">${esc(T_('Elimina la nota'))}</button>`}<button value="">${esc(T_('Cancel·la'))}</button><button value="ok" class="principal">${esc(T_("D'acord"))}</button></div>`;
  const mini = crea($('notaEd'), { placeholder: T_('Escriu la nota…') });
  mini.commands.setContent({ type: 'doc', content: n.attrs.contingut?.length ? n.attrs.contingut : [{ type: 'paragraph' }] }, { emitUpdate: false });
  setTimeout(() => mini.commands.focus('end'), 30);
  const r = await obreDialeg();
  const cont = mini.getJSON().content;
  mini.destroy();
  const ara = ed.state.doc.nodeAt(pos);
  if (!ara || ara.type.name !== 'nota') return;
  if (r === 'treu' || (r !== 'ok' && nova)) ed.chain().focus().deleteRange({ from: pos, to: pos + 1 }).run();
  else if (r === 'ok') {
    ed.view.dispatch(ed.state.tr.setNodeMarkup(pos, null, { ...ara.attrs, contingut: cont }));
    repagina(ed);
    ed.commands.focus(pos + 1);
  }
  notesWeb();
}

/** A la vista contínua, les notes es mostren al final */
export function notesWeb() {
  const el = $('notesWeb');
  if (!el) return;
  const web = document.body.classList.contains('web');
  const peu = [], fin = [];
  C.ed.state.doc.descendants((n) => { if (n.type.name === 'nota') (n.attrs.tipus === 'final' ? fin : peu).push(n); });
  el.hidden = !web || !(peu.length + fin.length);
  if (el.hidden) { el.replaceChildren(); return; }
  el.replaceChildren();
  const t = document.createElement('div'); t.className = 'notes-finals-titol'; t.textContent = T_('Notes');
  el.append(t);
  peu.forEach((n, i) => el.append(elNota(n, i + 1)));
  fin.forEach((n, i) => { const e = elNota(n, i + 1); e.querySelector('sup').textContent = roma(i + 1); e.ondblclick = () => editaNotaNum('final', i + 1); el.append(e); });
}

// ───────────── índex ─────────────
export function insereixIndex() {
  const { ed } = C;
  ed.chain().focus().insertContent({ type: 'index', attrs: { nivells: 3, titol: T_('Índex') } }).run();
  actualitzaIndexs(ed.storage.paginacio.pagBlocs);
}

function titols(nivells) {
  const v = [];
  C.ed.state.doc.descendants((n, pos) => {
    if (n.type.name === 'heading' && n.attrs.level <= nivells && n.textContent.trim()) v.push({ pos, nivell: n.attrs.level, text: n.textContent.trim() });
    if (n.type.name === 'table') return false;
  });
  return v;
}

function paginaDe(pos, pb) {
  if (!pb?.length || document.body.classList.contains('web')) return null;
  let p = 1;
  for (const b of pb) { if (b.off <= pos) p = b.pagina; else break; }
  return p;
}

/** Posa les entrades (i les pàgines) a tots els índexs del document */
export function actualitzaIndexs(pb) {
  const { ed, S } = C;
  const tr = ed.state.tr;
  ed.state.doc.descendants((n, pos) => {
    if (n.type.name !== 'index') return n.isBlock && n.type.name !== 'doc' ? false : undefined;
    const entrades = titols(n.attrs.nivells).map((t) => ({ nivell: t.nivell, text: t.text, pagina: paginaDe(t.pos, pb), pos: t.pos }));
    const p = S.xt.pagina;
    const amplada = p ? Math.round(p.w - p.ml - p.mr) : null;
    if (JSON.stringify(entrades) !== JSON.stringify(n.attrs.entrades) || amplada !== n.attrs.amplada) tr.setNodeMarkup(pos, null, { ...n.attrs, entrades, amplada });
    return false;
  });
  if (tr.docChanged) ed.view.dispatch(tr.setMeta('addToHistory', false).setMeta('senseRevisio', true).setMeta('automatic', true));
}

export async function dialegIndex(pos) {
  const { ed, obreDialeg } = C;
  const n = ed.state.doc.nodeAt(pos);
  if (!n) return;
  const f = $('dlgForm');
  f.innerHTML = `<h3>${esc(T_('Índex'))}</h3>
    <div class="fila2"><label>${esc(T_('Títol'))}<input type="text" id="ixT" value="${esc(n.attrs.titol)}"></label>
    <label>${esc(T_('Nivells'))}<select id="ixN">${[1, 2, 3, 4, 5, 6].map((k) => `<option ${k === n.attrs.nivells ? 'selected' : ''}>${k}</option>`).join('')}</select></label></div>
    <div class="botons"><button value="treu">${esc(T_("Elimina l'índex"))}</button><button value="">${esc(T_('Cancel·la'))}</button><button value="ok" class="principal">${esc(T_("D'acord"))}</button></div>`;
  const r = await obreDialeg();
  if (r === 'treu') ed.chain().focus().deleteRange({ from: pos, to: pos + n.nodeSize }).run();
  else if (r === 'ok') {
    ed.view.dispatch(ed.state.tr.setNodeMarkup(pos, null, { ...n.attrs, titol: $('ixT').value.trim(), nivells: +$('ixN').value }));
    actualitzaIndexs(ed.storage.paginacio.pagBlocs);
  }
}

function anaA(pos) {
  const { ed } = C;
  ed.chain().focus().setTextSelection(Math.min(pos + 1, ed.state.doc.content.size)).run();
  const dom = ed.view.nodeDOM(pos);
  (dom?.scrollIntoView ? dom : ed.view.domAtPos(pos + 1).node.parentElement)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
}

// ───────────── navegació ─────────────
export function panellNavegacio(mostra) {
  const el = $('navegacio');
  el.hidden = mostra === undefined ? !el.hidden : !mostra;
  localStorage.setItem('xt.nav', el.hidden ? '' : '1');
  refaNavegacio();
}
export function refaNavegacio() {
  const el = $('navegacio');
  if (!el || el.hidden) return;
  const l = titols(6);
  const { $from } = C.ed.state.selection;
  let act = -1;
  l.forEach((t, i) => { if (t.pos <= $from.pos) act = i; });
  el.innerHTML = `<h4>${esc(T_('Navegació'))}</h4>` + (l.length
    ? l.map((t, i) => `<button class="n${t.nivell}${i === act ? ' actiu' : ''}" data-pos="${t.pos}">${esc(t.text)}</button>`).join('')
    : `<p class="nota">${esc(T_('Els títols del document sortiran aquí.'))}</p>`);
}

// ───────────── comentaris ─────────────
const llistaCom = () => (C.S.xt.comentaris = C.S.xt.comentaris || []);
function rangsCom() {
  const r = {};
  C.ed.state.doc.descendants((n, pos) => {
    for (const m of n.marks) if (m.type.name === 'comentari') {
      const id = String(m.attrs.id);
      const x = r[id] || (r[id] = { de: pos, fins: pos + n.nodeSize, text: '' });
      x.fins = pos + n.nodeSize;
      if (n.isText) x.text += n.text;
    }
  });
  return r;
}

async function demanaAutor() {
  if (autor()) return autor();
  const f = $('dlgForm');
  f.innerHTML = `<h3>${esc(T_('El teu nom'))}</h3><p>${esc(T_('Sortirà als comentaris i als canvis que facis.'))}</p><input type="text" id="nomAutor" autocomplete="name"><div class="botons"><button value="ok" class="principal">${esc(T_("D'acord"))}</button></div>`;
  setTimeout(() => $('nomAutor').focus(), 30);
  await C.obreDialeg();
  const n = ($('nomAutor').value || '').trim() || T_('Autor');
  localStorage.setItem('xt.autor', n);
  C.ed.storage.controlCanvis.autor = n;
  return n;
}
export function posaAutor(n) { localStorage.setItem('xt.autor', n); if (C) C.ed.storage.controlCanvis.autor = n; }

export async function nouComentari() {
  const { ed, S } = C;
  let { from, to, empty } = ed.state.selection;
  if (empty) {
    // sense selecció: la paraula on és el cursor
    const $p = ed.state.selection.$from, t = $p.parent.textContent, o = $p.parentOffset;
    let a = o, b = o;
    while (a > 0 && /[\p{L}\p{N}·'’-]/u.test(t[a - 1])) a--;
    while (b < t.length && /[\p{L}\p{N}·'’-]/u.test(t[b])) b++;
    if (a === b) { avis(T_('Selecciona el text que vols comentar.'), 3000); return; }
    from = $p.start() + a; to = $p.start() + b;
  }
  const nom = await demanaAutor();
  const id = String(Math.max(0, ...llistaCom().map((c) => +c.id || 0)) + 1);
  llistaCom().push({ id, autor: nom, inicials: nom.split(/\s+/).map((x) => x[0] || '').join('').toUpperCase().slice(0, 3), data: new Date().toISOString().replace(/\.\d+Z$/, 'Z'), text: '' });
  ed.view.dispatch(ed.state.tr.addMark(from, to, ed.schema.marks.comentari.create({ id })).setMeta('senseRevisio', true));
  C.marcaModificat();
  panellComentaris(true, id);
}

export function panellComentaris(mostra, edita) {
  const el = $('panellCom');
  el.hidden = mostra === undefined ? !el.hidden : !mostra;
  refaComentaris(edita);
}

export function refaComentaris(edita) {
  const el = $('panellCom');
  if (!el || el.hidden) return;
  const r = rangsCom();
  const l = llistaCom().filter((c) => r[String(c.id)]).sort((a, b) => r[String(a.id)].de - r[String(b.id)].de);
  const { $from } = C.ed.state.selection;
  const actiu = $from.marks().find((m) => m.type.name === 'comentari')?.attrs.id;
  el.innerHTML = `<h4>${esc(T_('Comentaris'))} <button class="ic mini" data-ac="tanca" title="${esc(T_('Tanca'))}">✕</button></h4>` + (l.length ? l.map((c) => `
    <div class="com-targeta${String(c.id) === String(actiu) || String(c.id) === String(edita) ? ' actiu' : ''}" data-id="${esc(c.id)}">
      <div class="com-cap"><b>${esc(c.autor || T_('Autor'))}</b><small>${c.data ? esc(new Date(c.data).toLocaleString(idioma, { dateStyle: 'short', timeStyle: 'short' })) : ''}</small></div>
      <q>${esc(r[String(c.id)].text.slice(0, 80))}</q>
      <textarea rows="2" data-id="${esc(c.id)}" placeholder="${esc(T_('Escriu el comentari…'))}">${esc(c.text)}</textarea>
      <div class="com-acc"><button data-ac="treu" data-id="${esc(c.id)}">${esc(T_('Elimina'))}</button></div>
    </div>`).join('') : `<p class="nota">${esc(T_('No hi ha comentaris. Selecciona text i prem «Comentari nou».'))}</p>`);
  if (edita) setTimeout(() => el.querySelector(`textarea[data-id="${CSS.escape(String(edita))}"]`)?.focus(), 30);
}

function treuComentari(id) {
  const { ed, S } = C;
  const tr = ed.state.tr.setMeta('senseRevisio', true);
  ed.state.doc.descendants((n, pos) => {
    const m = n.marks.find((x) => x.type.name === 'comentari' && String(x.attrs.id) === String(id));
    if (m) tr.removeMark(pos, pos + n.nodeSize, m);
  });
  ed.view.dispatch(tr);
  S.xt.comentaris = llistaCom().filter((c) => String(c.id) !== String(id));
  C.marcaModificat();
  refaComentaris();
}

// ───────────── control de canvis ─────────────
export async function controlCanvis(actiu) {
  const st = C.ed.storage.controlCanvis;
  st.actiu = actiu ?? !st.actiu;
  if (st.actiu) await demanaAutor();
  document.querySelectorAll('[data-ord="controlCanvis"]').forEach((b) => b.classList.toggle('actiu', st.actiu));
  document.body.classList.toggle('amb-revisio', st.actiu);
  avis(st.actiu ? T_('Control de canvis activat: els canvis queden marcats.') : T_('Control de canvis desactivat.'), 2500);
}

function canviAlCursor() {
  const { ed } = C;
  const { from, to } = ed.state.selection;
  const l = canvis(ed);
  return l.find((c) => c.de <= from && c.fins >= to) || l.find((c) => c.de >= from && c.de <= to);
}
export function resol(accepta, tot = false) {
  const { ed } = C;
  if (tot) {
    const n = resolCanvis(ed, accepta);
    avis(n ? T_('Fet: {0} canvis.', n) : T_('No hi ha canvis.'), 2500);
    return;
  }
  const { from, to, empty } = ed.state.selection;
  if (!empty && resolCanvis(ed, accepta, from, to)) return;
  const c = canviAlCursor();
  if (!c) { avis(T_('No hi ha cap canvi aquí.'), 2500); return; }
  resolCanvis(ed, accepta, c.de, c.fins);
  seguentCanvi(1, true);
}
export function seguentCanvi(dir = 1, quiet = false) {
  const { ed } = C;
  const l = canvis(ed);
  if (!l.length) { if (!quiet) avis(T_('No hi ha canvis.'), 2500); return; }
  const p = ed.state.selection.from;
  const c = dir > 0 ? (l.find((x) => x.de > p) || l[0]) : ([...l].reverse().find((x) => x.fins < p) || l[l.length - 1]);
  ed.chain().focus().setTextSelection({ from: c.de, to: c.fins }).scrollIntoView().run();
}

// ───────────── veu ─────────────
let parlant = false;
export function llegeixVeuAlta() {
  const sy = window.speechSynthesis;
  if (!sy) { avis(T_('Aquest dispositiu no pot llegir en veu alta.'), 3500); return; }
  if (parlant || sy.speaking) { sy.cancel(); parlant = false; marcaBoto('veuAlta', false); return; }
  const { ed } = C;
  const { from, to, empty } = ed.state.selection;
  const text = empty ? ed.state.doc.textBetween(from, ed.state.doc.content.size, '\n', ' ') : ed.state.doc.textBetween(from, to, '\n', ' ');
  if (!text.trim()) { avis(T_('No hi ha text per llegir.'), 2500); return; }
  const lang = C.S.xt.idioma || idioma;
  const veu = sy.getVoices().find((v) => v.lang?.toLowerCase().startsWith(lang));
  // trossos curts (alguns motors tallen els textos llargs)
  const trossos = text.match(/[^.!?\n]+[.!?\n]*/g) || [text];
  parlant = true; marcaBoto('veuAlta', true);
  trossos.forEach((t, i) => {
    const u = new SpeechSynthesisUtterance(t);
    u.lang = { ca: 'ca-ES', es: 'es-ES', fr: 'fr-FR', en: 'en-GB' }[lang] || lang;
    if (veu) u.voice = veu;
    if (i === trossos.length - 1) u.onend = () => { parlant = false; marcaBoto('veuAlta', false); };
    sy.speak(u);
  });
}

let reco = null;
export const potDictar = () => !!(window.SpeechRecognition || window.webkitSpeechRecognition);
export function dicta() {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!R) { avis(T_('El dictat no funciona en aquest navegador.'), 3500); return; }
  if (reco) { reco.stop(); return; }
  reco = new R();
  const lang = C.S.xt.idioma || idioma;
  reco.lang = { ca: 'ca-ES', es: 'es-ES', fr: 'fr-FR', en: 'en-GB' }[lang] || lang;
  reco.continuous = true; reco.interimResults = false;
  reco.onresult = (e) => {
    for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) {
      let t = e.results[i][0].transcript.trim();
      const { $from } = C.ed.state.selection;
      const abans = $from.parent.textBetween(0, $from.parentOffset);
      if (!abans.trim() || /[.!?]\s*$/.test(abans)) t = t.charAt(0).toLocaleUpperCase() + t.slice(1);
      if (abans && !/\s$/.test(abans)) t = ' ' + t;
      C.ed.chain().focus().insertContent(t).run();
    }
  };
  reco.onend = () => { reco = null; marcaBoto('dicta', false); };
  reco.onerror = (e) => { if (e.error !== 'no-speech') avis(T_('El dictat s\'ha aturat.') + ' (' + e.error + ')', 3500); };
  reco.start();
  marcaBoto('dicta', true);
  avis(T_('Parla: el text s\'escriu on és el cursor. Torna a prémer per aturar.'), 3500);
}

function marcaBoto(ord, actiu) { document.querySelectorAll(`[data-ord="${ord}"]`).forEach((b) => b.classList.toggle('actiu', actiu)); }

// ───────────── mode lectura ─────────────
export function modeLectura(actiu) {
  const on = actiu ?? !document.body.classList.contains('lectura');
  document.body.classList.toggle('lectura', on);
  C.ed.setEditable(!on);
  if (on) avis(T_('Mode lectura: prem Esc per tornar a editar.'), 2500);
}

// ───────────── esdeveniments ─────────────
function connecta() {
  const { ed } = C;
  $('pagina').addEventListener('click', (e) => {
    const n = e.target.closest('sup.nota');
    if (n) { const pos = ed.view.posAtDOM(n, 0); if (pos >= 0) editaNota(pos); return; }
    const ix = e.target.closest('.index-e');
    if (ix && !e.target.closest('.index-titol')) { anaA(+ix.dataset.pos); return; }
    const c = e.target.closest('span.com');
    if (c) { const el = $('panellCom'); if (el.hidden) panellComentaris(true); else refaComentaris(); }
  });
  $('pagina').addEventListener('dblclick', (e) => {
    const ix = e.target.closest('.index');
    if (ix) { const pos = ed.view.posAtDOM(ix, 0); if (pos >= 0) dialegIndex(pos - (ed.state.doc.nodeAt(pos)?.type.name === 'index' ? 0 : 1)); }
  });
  $('navegacio').addEventListener('click', (e) => { const b = e.target.closest('[data-pos]'); if (b) anaA(+b.dataset.pos); });
  $('panellCom').addEventListener('input', (e) => {
    const t = e.target.closest('textarea[data-id]'); if (!t) return;
    const c = llistaCom().find((x) => String(x.id) === t.dataset.id);
    if (c) { c.text = t.value; C.marcaModificat(); }
  });
  $('panellCom').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ac]');
    if (b?.dataset.ac === 'tanca') { panellComentaris(false); return; }
    if (b?.dataset.ac === 'treu') { treuComentari(b.dataset.id); return; }
    const t = e.target.closest('.com-targeta');
    if (t && !e.target.closest('textarea')) {
      const r = rangsCom()[t.dataset.id];
      if (r) ed.chain().focus().setTextSelection({ from: r.de, to: r.fins }).scrollIntoView().run();
    }
  });
  if (localStorage.getItem('xt.nav')) panellNavegacio(true);
}

/** Cada vegada que canvia el document o la selecció */
export function actualitza(docCanviat) {
  refaNavegacio();
  if (docCanviat) { notesWeb(); if (document.body.classList.contains('web')) actualitzaIndexs(null); }
  const el = $('panellCom');
  if (el && !el.hidden && !el.contains(document.activeElement)) refaComentaris();
}
