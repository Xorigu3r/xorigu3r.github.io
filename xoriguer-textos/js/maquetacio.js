// Xoriguer Textos · pàgina (mida, marges, capçaleres i peus), estils del document, format de paràgraf,
// pinzell de format, menú «/» i plantilles.
import { crea, repagina, fragmentDe } from '../vendor/editor.js';
import { T_ } from './i18n.js';
import { $, avis, esc } from './util.js';

const CM = 96 / 2.54;
const PT = 96 / 72;
export const PAGINA_DEF = { w: 21 * CM, h: 29.7 * CM, mt: 2.5 * CM, mb: 2.5 * CM, ml: 3 * CM, mr: 3 * CM, mcap: 1.25 * CM, mpeu: 1.25 * CM };
const MIDES = [['A4', 21, 29.7], ['A5', 14.8, 21], ['A3', 29.7, 42], ['Carta', 21.59, 27.94], ['Legal', 21.59, 35.56]];
const MARGES = [['Normal', 2.5, 2.5, 3, 3], ['Estrets', 1.27, 1.27, 1.27, 1.27], ['Moderats', 2.54, 2.54, 1.91, 1.91], ['Amples', 2.54, 2.54, 5.08, 5.08]];
const INTERLINEATS = [1, 1.15, 1.5, 2, 2.5, 3];
// Word: l'interlineat «senzill» és l'alçada de la línia de la lletra (~1,15 vegades la mida)
export const LINIA = 1.15;

let C = null; // { ed, S, obreDialeg, marcaModificat }
export function iniciaMaquetacio(ctx) { C = ctx; }

export function xtNou() {
  return { pagina: { ...PAGINA_DEF }, cap: {}, peu: {}, primeraDiferent: false, estils: null };
}

const cm = (px) => Math.round(px / CM * 100) / 100;
const num = (v) => parseFloat(String(v).replace(',', '.'));

// ───────────── pàgina ─────────────
export function aplicaPagina() {
  const { ed, S } = C;
  const p = S.xt.pagina || (S.xt.pagina = { ...PAGINA_DEF });
  const pag = $('pagina');
  const web = document.body.classList.contains('web');
  pag.style.setProperty('--pw', p.w + 'px');
  pag.style.setProperty('--pmt', p.mt + 'px');
  pag.style.setProperty('--pmb', p.mb + 'px');
  pag.style.setProperty('--pml', p.ml + 'px');
  pag.style.setProperty('--pmr', p.mr + 'px');
  pag.style.setProperty('--ph', p.h + 'px');
  document.body.classList.toggle('paginat', !web);
  const st = ed.storage.paginacio;
  st.actiu = !web; st.pag = p;
  st.cap = (k) => capPeu('cap', k); st.peu = (k) => capPeu('peu', k);
  st.onPagines = (n) => { S.pagines = n; C.recompte?.(); };
  // capçalera de la primera pàgina (les altres van als salts de pàgina)
  let c0 = $('cap0');
  if (!c0) { c0 = document.createElement('div'); c0.id = 'cap0'; c0.className = 'pag-cap0'; pag.prepend(c0); }
  c0.replaceChildren();
  if (!web) {
    const x = capPeu('cap', 0);
    if (x) { x.style.top = p.mcap + 'px'; x.style.left = p.ml + 'px'; x.style.right = p.mr + 'px'; c0.append(x); }
  }
  // impressió amb la mida del document
  let e = $('estilPagina');
  if (!e) { e = document.createElement('style'); e.id = 'estilPagina'; document.head.append(e); }
  e.textContent = web
    ? `@media print { @page { size: ${p.w}px ${p.h}px; margin: ${p.mt}px ${p.mr}px ${p.mb}px ${p.ml}px; } }`
    : `@media print { @page { size: ${p.w}px ${p.h}px; margin: 0; } }`;
  repagina(ed);
}

function docCapPeu(qui, k) {
  const { S } = C;
  const conj = S.xt[qui] || {};
  return S.xt.primeraDiferent && k === 0 ? conj.primera : conj.defecte;
}

function capPeu(qui, k) {
  const { ed, S } = C;
  const d = docCapPeu(qui, k);
  const el = document.createElement('div');
  el.className = 'pag-' + qui;
  el.title = T_('Fes doble clic per editar la capçalera i el peu');
  el.addEventListener('dblclick', (e) => { e.preventDefault(); dialegCapPeu(); });
  if (!d || !d.content) return el;
  try { el.append(fragmentDe(ed, d)); } catch (e) { console.warn(e); }
  for (const c of el.querySelectorAll('.camp-pag')) c.textContent = c.dataset.tipus === 'NUMPAGES' ? String(S.pagines || 1) : String(k + 1);
  return el;
}

export async function dialegPagina() {
  const { S, obreDialeg } = C;
  const p = { ...S.xt.pagina };
  const f = $('dlgForm');
  const mida = MIDES.find(([, w, h]) => (Math.abs(cm(p.w) - w) < 0.15 && Math.abs(cm(p.h) - h) < 0.15) || (Math.abs(cm(p.h) - w) < 0.15 && Math.abs(cm(p.w) - h) < 0.15));
  const horitzontal = p.w > p.h;
  const camp = (id, t, v) => `<label class="camp">${esc(T_(t))}<input id="${id}" type="text" inputmode="decimal" value="${String(v).replace('.', ',')}"><span>cm</span></label>`;
  f.innerHTML = `<h3>${esc(T_('Configura la pàgina'))}</h3>
    <div class="fila2"><label>${esc(T_('Mida'))}<select id="pMida">${MIDES.map(([n]) => `<option ${mida?.[0] === n ? 'selected' : ''}>${n}</option>`).join('')}<option value="" ${mida ? '' : 'selected'}>${esc(T_('Personalitzada'))}</option></select></label>
    <label>${esc(T_('Orientació'))}<select id="pOri"><option value="v">${esc(T_('Vertical'))}</option><option value="h" ${horitzontal ? 'selected' : ''}>${esc(T_('Horitzontal'))}</option></select></label></div>
    <div class="fila2">${camp('pW', 'Amplada', cm(p.w))}${camp('pH', 'Alçada', cm(p.h))}</div>
    <p class="subtitol">${esc(T_('Marges'))}</p>
    <div class="botons-x">${MARGES.map(([n]) => `<button type="button" data-marges="${n}">${esc(T_(n))}</button>`).join('')}</div>
    <div class="fila2">${camp('pMt', 'Dalt', cm(p.mt))}${camp('pMb', 'Baix', cm(p.mb))}</div>
    <div class="fila2">${camp('pMl', 'Esquerra', cm(p.ml))}${camp('pMr', 'Dreta', cm(p.mr))}</div>
    <div class="fila2">${camp('pMc', 'Capçalera', cm(p.mcap))}${camp('pMp', 'Peu de pàgina', cm(p.mpeu))}</div>
    <div class="botons"><button value="">${esc(T_('Cancel·la'))}</button><button value="ok" class="principal">${esc(T_("D'acord"))}</button></div>`;
  const posaMida = () => {
    const m = MIDES.find(([n]) => n === $('pMida').value); if (!m) return;
    const [w, h] = $('pOri').value === 'h' ? [m[2], m[1]] : [m[1], m[2]];
    $('pW').value = String(w).replace('.', ','); $('pH').value = String(h).replace('.', ',');
  };
  $('pMida').addEventListener('change', posaMida);
  $('pOri').addEventListener('change', () => {
    const w = num($('pW').value), h = num($('pH').value);
    if (($('pOri').value === 'h') !== (w > h)) { $('pW').value = String(h).replace('.', ','); $('pH').value = String(w).replace('.', ','); }
  });
  f.querySelectorAll('[data-marges]').forEach((b) => b.addEventListener('click', () => {
    const m = MARGES.find(([n]) => n === b.dataset.marges);
    [$('pMt').value, $('pMb').value, $('pMl').value, $('pMr').value] = m.slice(1).map((x) => String(x).replace('.', ','));
  }));
  if (await obreDialeg() !== 'ok') return;
  const v = (id, def) => { const x = num($(id).value); return x >= 0 && x < 200 ? x * CM : def; };
  const nova = { w: v('pW', p.w), h: v('pH', p.h), mt: v('pMt', p.mt), mb: v('pMb', p.mb), ml: v('pMl', p.ml), mr: v('pMr', p.mr), mcap: v('pMc', p.mcap), mpeu: v('pMp', p.mpeu) };
  if (nova.w - nova.ml - nova.mr < CM || nova.h - nova.mt - nova.mb < CM) { avis(T_('Els marges són massa grans per a aquesta mida de pàgina.'), 5000); return; }
  canviaPagina(nova);
}

export function canviaPagina(nova) {
  const { S } = C;
  S.xt.pagina = { ...S.xt.pagina, ...nova };
  C.marcaModificat();
  aplicaPagina();
}

export function giraPagina() {
  const p = C.S.xt.pagina;
  canviaPagina({ w: p.h, h: p.w });
}

// ───────────── capçalera i peu ─────────────
export async function dialegCapPeu(enfoca = 'cap') {
  const { S, obreDialeg } = C;
  const f = $('dlgForm');
  const dlg = $('dlg');
  dlg.classList.add('ample');
  let quina = 'defecte';
  const botons = (q) => `<div class="mini-barra" data-q="${q}">
      <button type="button" data-a="bold" title="${esc(T_('Negreta (Ctrl+B)'))}"><b>N</b></button><button type="button" data-a="italic" title="${esc(T_('Cursiva (Ctrl+I)'))}"><i>C</i></button><button type="button" data-a="underline" title="${esc(T_('Subratllat (Ctrl+U)'))}"><u>S</u></button>
      <button type="button" data-a="left">⯇</button><button type="button" data-a="center">≡</button><button type="button" data-a="right">⯈</button>
      <button type="button" data-a="PAGE">${esc(T_('Número de pàgina'))}</button><button type="button" data-a="NUMPAGES">${esc(T_('Total de pàgines'))}</button></div>`;
  f.innerHTML = `<h3>${esc(T_('Capçalera i peu de pàgina'))}</h3>
    <div class="fila2"><label class="check"><input type="checkbox" id="cpPrimera" ${S.xt.primeraDiferent ? 'checked' : ''}> ${esc(T_('Primera pàgina diferent'))}</label>
    <select id="cpQuina" ${S.xt.primeraDiferent ? '' : 'disabled'}><option value="defecte">${esc(T_('Totes les pàgines'))}</option><option value="primera">${esc(T_('Primera pàgina'))}</option></select></div>
    <p class="subtitol">${esc(T_('Capçalera'))}</p>${botons('cap')}<div class="mini-ed" id="cpCap"></div>
    <p class="subtitol">${esc(T_('Peu de pàgina'))}</p>${botons('peu')}<div class="mini-ed" id="cpPeu"></div>
    <div class="botons"><button value="">${esc(T_('Cancel·la'))}</button><button value="ok" class="principal">${esc(T_("D'acord"))}</button></div>`;
  // còpia de treball de les quatre parts
  const treball = { cap: { ...(S.xt.cap || {}) }, peu: { ...(S.xt.peu || {}) } };
  const buit = { type: 'doc', content: [{ type: 'paragraph' }] };
  const eds = {
    cap: crea($('cpCap'), { placeholder: T_('Escriu la capçalera…') }),
    peu: crea($('cpPeu'), { placeholder: T_('Escriu el peu de pàgina…') }),
  };
  const editats = new Set();
  const carrega = () => {
    for (const q of ['cap', 'peu']) {
      const d = treball[q][quina];
      eds[q].commands.setContent(d && d.content ? { type: 'doc', content: d.content } : buit, { emitUpdate: false });
    }
  };
  const guarda = () => {
    for (const q of ['cap', 'peu']) {
      if (!editats.has(q + quina)) continue;
      const vell = treball[q][quina] || {};
      treball[q][quina] = { ...eds[q].getJSON(), editat: true, ...(vell.part ? { part: vell.part } : {}) };
    }
  };
  for (const q of ['cap', 'peu']) eds[q].on('update', () => editats.add(q + quina));
  carrega();
  f.querySelectorAll('.mini-barra').forEach((b) => b.addEventListener('mousedown', (e) => e.preventDefault()));
  f.querySelectorAll('.mini-barra button').forEach((b) => b.addEventListener('click', () => {
    const e = eds[b.closest('.mini-barra').dataset.q], a = b.dataset.a, c = e.chain().focus();
    if (a === 'bold') c.toggleBold().run();
    else if (a === 'italic') c.toggleItalic().run();
    else if (a === 'underline') c.toggleUnderline().run();
    else if (['left', 'center', 'right'].includes(a)) c.setTextAlign(a).run();
    else c.insertContent({ type: 'campPagina', attrs: { tipus: a } }).run();
  }));
  $('cpPrimera').addEventListener('change', (e) => { $('cpQuina').disabled = !e.target.checked; if (!e.target.checked && quina !== 'defecte') { guarda(); quina = 'defecte'; $('cpQuina').value = 'defecte'; carrega(); } });
  $('cpQuina').addEventListener('change', (e) => { guarda(); quina = e.target.value; carrega(); });
  setTimeout(() => eds[enfoca]?.commands.focus('end'), 30);
  const r = await obreDialeg();
  dlg.classList.remove('ample');
  if (r === 'ok') {
    guarda();
    S.xt.cap = treball.cap; S.xt.peu = treball.peu;
    S.xt.primeraDiferent = $('cpPrimera').checked;
    C.marcaModificat();
    aplicaPagina();
  }
  eds.cap.destroy(); eds.peu.destroy();
  C.ed.commands.focus();
}

/** Número de pàgina al peu (centrat). Si ja hi ha peu, obre el diàleg. */
export function numeroPagina() {
  const { S } = C;
  const d = S.xt.peu?.defecte;
  const teText = d && JSON.stringify(d.content || []).match(/"text"|campPagina/);
  if (teText) { dialegCapPeu('peu'); return; }
  S.xt.peu = { ...(S.xt.peu || {}), defecte: { type: 'doc', content: [{ type: 'paragraph', attrs: { textAlign: 'center' }, content: [{ type: 'campPagina', attrs: { tipus: 'PAGE' } }] }], editat: true, ...(d?.part ? { part: d.part } : {}) } };
  C.marcaModificat();
  aplicaPagina();
  avis(T_('Número de pàgina afegit al peu.'), 2500);
}

// ───────────── estils del document ─────────────
const ESTILS_BASE = [
  ['p', 'Normal'], ['1', 'Títol 1'], ['2', 'Títol 2'], ['3', 'Títol 3'], ['4', 'Títol 4'], ['5', 'Títol 5'], ['6', 'Títol 6'],
  ['titol', 'Títol del document'], ['subtitol', 'Subtítol'], ['cita', 'Cita'], ['codi', 'Codi'],
];
const NOMS_CONEGUTS = new Set(['normal', 'title', 'subtitle', 'quote', 'heading 1', 'heading 2', 'heading 3', 'heading 4', 'heading 5', 'heading 6', 'header', 'footer', 'list paragraph', 'no spacing']);

export function ompleEstils() {
  const { S } = C;
  const sel = $('selEstil');
  const docs = (S.xt.estils?.llista || []).filter((e) => e.rapid && !NOMS_CONEGUTS.has(e.nom.toLowerCase()));
  sel.innerHTML = ESTILS_BASE.map(([v, n]) => `<option value="${v}">${esc(T_(n))}</option>`).join('')
    + (docs.length ? `<optgroup label="${esc(T_('Estils del document'))}">${docs.map((e) => `<option value="e:${esc(e.id)}">${esc(e.nom)}</option>`).join('')}</optgroup>` : '');
}

export function aplicaEstil(v) {
  const { ed, S } = C;
  const c = ed.chain().focus();
  if (v === 'p') c.setParagraph().updateAttributes('paragraph', { estil: null }).run();
  else if (v === 'cita') c.setParagraph().toggleBlockquote().run();
  else if (v === 'codi') c.toggleCodeBlock().run();
  else if (v === 'titol') c.setParagraph().updateAttributes('paragraph', { estil: 'Title' }).run();
  else if (v === 'subtitol') c.setParagraph().updateAttributes('paragraph', { estil: 'Subtitle' }).run();
  else if (v.startsWith('e:')) {
    const id = v.slice(2);
    const e = (S.xt.estils?.llista || []).find((x) => x.id === id);
    const n = e && /^heading (\d)$/i.exec(e.nom);
    if (n) c.setHeading({ level: +n[1] }).updateAttributes('heading', { estil: id }).run();
    else c.setParagraph().updateAttributes('paragraph', { estil: id }).run();
  } else c.setHeading({ level: +v }).updateAttributes('heading', { estil: null }).run();
}

export function estilActual() {
  const { ed } = C;
  if (ed.isActive('blockquote')) return 'cita';
  if (ed.isActive('codeBlock')) return 'codi';
  const { $from } = ed.state.selection;
  const n = $from.parent;
  const id = n.attrs?.estil;
  if (id && $('selEstil').querySelector(`option[value="e:${CSS.escape(id)}"]`)) return 'e:' + id;
  if (n.type.name === 'heading') return String(n.attrs.level);
  if (id === 'Title') return 'titol';
  if (id === 'Subtitle') return 'subtitol';
  return 'p';
}

function cssProps(p) {
  const r = [];
  if (p.fontFamily) r.push(`font-family:"${p.fontFamily.replace(/"/g, '')}", Carlito, Calibri, Arial, sans-serif`);
  if (p.fontSize) r.push(`font-size:${p.fontSize}pt`);
  if (p.bold !== undefined) r.push(`font-weight:${p.bold ? 'bold' : 'normal'}`);
  if (p.italic !== undefined) r.push(`font-style:${p.italic ? 'italic' : 'normal'}`);
  if (p.underline) r.push('text-decoration:underline');
  if (p.caps) r.push('text-transform:uppercase');
  if (p.smallCaps) r.push('font-variant:small-caps');
  if (p.color) r.push(`color:${p.color}`);
  if (p.espaiAbans !== undefined) r.push(`margin-top:${p.espaiAbans}pt`);
  if (p.espaiDespres !== undefined) r.push(`margin-bottom:${p.espaiDespres}pt`);
  if (p.interlineat !== undefined) r.push(`line-height:${typeof p.interlineat === 'number' ? (p.interlineat * LINIA).toFixed(3) : String(p.interlineat).replace(/^min/, '')}`);
  if (p.sagnatEsq !== undefined) r.push(`margin-left:${p.sagnatEsq}pt`);
  if (p.sagnatDre !== undefined) r.push(`margin-right:${p.sagnatDre}pt`);
  if (p.primeraLinia !== undefined) r.push(`text-indent:${p.primeraLinia}pt`);
  if (p.textAlign) r.push(`text-align:${p.textAlign}`);
  return r.join(';');
}

/** CSS a partir dels estils del document obert (Normal, títols, Title...) */
export function aplicaEstilsDoc() {
  const { S } = C;
  let e = $('estilsDoc');
  if (!e) { e = document.createElement('style'); e.id = 'estilsDoc'; document.head.append(e); }
  const est = S.xt.estils;
  if (!est || !est.llista?.length) { e.textContent = ''; return; }
  const normal = est.llista.find((x) => x.defecte) || est.llista.find((x) => x.id === 'Normal');
  const base = { ...(est.base || {}), ...(normal?.props || {}) };
  const css = [];
  const t = { ...base }; delete t.espaiAbans; delete t.espaiDespres; delete t.sagnatEsq; delete t.sagnatDre; delete t.primeraLinia; delete t.textAlign;
  css.push(`.tiptap{${cssProps(t)}}`);
  css.push(`.tiptap p,.tiptap h1,.tiptap h2,.tiptap h3,.tiptap h4,.tiptap h5,.tiptap h6{margin-top:${base.espaiAbans || 0}pt;margin-bottom:${base.espaiDespres ?? 0}pt}`);
  if (base.interlineat !== undefined) css.push(`.tiptap p{line-height:${typeof base.interlineat === 'number' ? (base.interlineat * LINIA).toFixed(3) : String(base.interlineat).replace(/^min/, '')}}`);
  for (const x of est.llista) {
    if (x === normal) continue;
    const props = cssProps(x.props || {});
    if (!props) continue;
    css.push(`.tiptap [data-estil="${CSS.escape(x.id)}"]{${props}}`);
    const n = /^heading (\d)$/i.exec(x.nom);
    if (n) css.push(`.tiptap h${n[1]}:not([data-estil]){${props}}`);
  }
  e.textContent = css.join('\n');
}

// ───────────── format de paràgraf ─────────────
function blocsSeleccionats() {
  const { ed } = C;
  const v = [];
  const { from, to } = ed.state.selection;
  ed.state.doc.nodesBetween(from, to, (n) => { if (n.type.name === 'paragraph' || n.type.name === 'heading') v.push(n); });
  return v;
}

export function posaParagraf(attrs) {
  C.ed.chain().focus().updateAttributes('paragraph', attrs).updateAttributes('heading', attrs).run();
}

export function interlineat(v) {
  if (v === 'opcions') { dialegParagraf(); return; }
  posaParagraf({ interlineat: num(v) });
}

/** Sagnat del paràgraf (fora de les llistes) */
export function sagnat(d) {
  const { ed } = C;
  if (ed.isActive('listItem')) { (d > 0 ? ed.chain().focus().sinkListItem('listItem') : ed.chain().focus().liftListItem('listItem')).run(); return; }
  const n = blocsSeleccionats()[0];
  const ara = n?.attrs.sagnatEsq || 0;
  posaParagraf({ sagnatEsq: Math.max(0, Math.round((ara + d * 35.4) * 10) / 10) || null });
}

export async function dialegParagraf() {
  const { obreDialeg } = C;
  const a = blocsSeleccionats()[0]?.attrs || {};
  const f = $('dlgForm');
  const lin = a.interlineat;
  const tipusLin = lin === undefined || lin === null ? '' : typeof lin === 'number' ? (lin === 1 ? '1' : lin === 1.5 ? '1.5' : lin === 2 ? '2' : 'mult') : String(lin).startsWith('min') ? 'min' : 'exacte';
  const valLin = typeof lin === 'number' ? lin : lin ? parseFloat(String(lin).replace(/^min/, '')) : '';
  const pl = a.primeraLinia || 0;
  const ptcm = (v) => (v ? String(Math.round(v * PT / CM * 100) / 100).replace('.', ',') : '0');
  f.innerHTML = `<h3>${esc(T_('Paràgraf'))}</h3>
    <div class="fila2"><label>${esc(T_('Alineació'))}<select id="paAl"><option value="">${esc(T_('Esquerra'))}</option><option value="center" ${a.textAlign === 'center' ? 'selected' : ''}>${esc(T_('Centrat'))}</option><option value="right" ${a.textAlign === 'right' ? 'selected' : ''}>${esc(T_('Dreta'))}</option><option value="justify" ${a.textAlign === 'justify' ? 'selected' : ''}>${esc(T_('Justificat'))}</option></select></label><span></span></div>
    <p class="subtitol">${esc(T_('Sagnat'))}</p>
    <div class="fila2"><label class="camp">${esc(T_('Esquerra'))}<input id="paSe" inputmode="decimal" value="${ptcm(a.sagnatEsq)}"><span>cm</span></label><label class="camp">${esc(T_('Dreta'))}<input id="paSd" inputmode="decimal" value="${ptcm(a.sagnatDre)}"><span>cm</span></label></div>
    <div class="fila2"><label>${esc(T_('Especial'))}<select id="paEsp"><option value="">${esc(T_('(cap)'))}</option><option value="primera" ${pl > 0 ? 'selected' : ''}>${esc(T_('Primera línia'))}</option><option value="penjant" ${pl < 0 ? 'selected' : ''}>${esc(T_('Penjant'))}</option></select></label><label class="camp">${esc(T_('En'))}<input id="paPl" inputmode="decimal" value="${ptcm(Math.abs(pl))}"><span>cm</span></label></div>
    <p class="subtitol">${esc(T_('Espaiat'))}</p>
    <div class="fila2"><label class="camp">${esc(T_('Abans'))}<input id="paAb" inputmode="decimal" value="${a.espaiAbans ?? ''}"><span>pt</span></label><label class="camp">${esc(T_('Després'))}<input id="paDe" inputmode="decimal" value="${a.espaiDespres ?? ''}"><span>pt</span></label></div>
    <div class="fila2"><label>${esc(T_('Interlineat'))}<select id="paLt"><option value="">${esc(T_("(el de l'estil)"))}</option><option value="1" ${tipusLin === '1' ? 'selected' : ''}>${esc(T_('Senzill'))}</option><option value="1.5" ${tipusLin === '1.5' ? 'selected' : ''}>1,5</option><option value="2" ${tipusLin === '2' ? 'selected' : ''}>${esc(T_('Doble'))}</option><option value="mult" ${tipusLin === 'mult' ? 'selected' : ''}>${esc(T_('Múltiple'))}</option><option value="exacte" ${tipusLin === 'exacte' ? 'selected' : ''}>${esc(T_('Exacte'))}</option><option value="min" ${tipusLin === 'min' ? 'selected' : ''}>${esc(T_('Com a mínim'))}</option></select></label><label class="camp">${esc(T_('En'))}<input id="paLv" inputmode="decimal" value="${String(valLin).replace('.', ',')}"></label></div>
    <div class="botons"><button value="">${esc(T_('Cancel·la'))}</button><button value="ok" class="principal">${esc(T_("D'acord"))}</button></div>`;
  if (await obreDialeg() !== 'ok') return;
  const cmpt = (id) => { const x = num($(id).value); return x ? Math.round(x * CM / PT * 10) / 10 : null; };
  const ptv = (id) => { const x = num($(id).value); return Number.isFinite(x) ? x : null; };
  const esp = $('paEsp').value, plv = cmpt('paPl');
  const lt = $('paLt').value, lv = num($('paLv').value);
  let il = null;
  if (lt === '1' || lt === '1.5' || lt === '2') il = +lt;
  else if (lt === 'mult' && lv > 0) il = lv;
  else if (lt === 'exacte' && lv > 0) il = `${lv}pt`;
  else if (lt === 'min' && lv > 0) il = `min${lv}pt`;
  posaParagraf({
    textAlign: $('paAl').value || null,
    sagnatEsq: cmpt('paSe'), sagnatDre: cmpt('paSd'),
    primeraLinia: esp && plv ? (esp === 'penjant' ? -plv : plv) : null,
    espaiAbans: ptv('paAb'), espaiDespres: ptv('paDe'), interlineat: il,
  });
}

export function ompleInterlineat() {
  $('selInterlineat').innerHTML = `<option value="" hidden>↕</option>${INTERLINEATS.map((v) => `<option value="${v}">${String(v).replace('.', ',')}</option>`).join('')}<option value="opcions">${esc(T_('Opcions de paràgraf…'))}</option>`;
}

// ───────────── majúscules ─────────────
const MODES = ['majuscules', 'minuscules', 'oracio', 'paraules'];
let modeMaj = -1;
export function canviaMajuscules(mode) {
  const { ed } = C;
  const { from, to, empty } = ed.state.selection;
  if (empty) { avis(T_('Selecciona el text primer.'), 2500); return; }
  if (!mode) { modeMaj = (modeMaj + 1) % MODES.length; mode = MODES[modeMaj]; }
  const tr = ed.state.tr;
  let inici = true;
  ed.state.doc.nodesBetween(from, to, (n, pos) => {
    if (!n.isText) return true;
    const a = Math.max(from, pos), b = Math.min(to, pos + n.text.length);
    const t = n.text.slice(a - pos, b - pos);
    let nou = t;
    if (mode === 'majuscules') nou = t.toLocaleUpperCase();
    else if (mode === 'minuscules') nou = t.toLocaleLowerCase();
    else if (mode === 'paraules') nou = t.toLocaleLowerCase().replace(/(^|[\s\-«"(])(\p{L})/gu, (m, s, l) => s + l.toLocaleUpperCase());
    else {
      nou = t.toLocaleLowerCase().replace(/(^|[.!?…]\s+)(\p{L})/gu, (m, s, l) => s + l.toLocaleUpperCase());
      if (inici) nou = nou.replace(/\p{L}/u, (l) => l.toLocaleUpperCase());
    }
    inici = false;
    if (nou !== t && nou.length === t.length) tr.insertText(nou, a, b);
    return false;
  });
  ed.view.dispatch(tr);
}

// ───────────── pinzell de format ─────────────
let pinzell = null; // { marques, para, fix }
export function agafaFormat(fix = false) {
  const { ed } = C;
  if (pinzell) { deixaPinzell(); return; }
  const { $from } = ed.state.selection;
  const marques = (ed.state.storedMarks || $from.marks()).map((m) => m.toJSON());
  const a = $from.parent.attrs || {};
  const para = {};
  for (const k of ['textAlign', 'espaiAbans', 'espaiDespres', 'interlineat', 'sagnatEsq', 'sagnatDre', 'primeraLinia']) if (k in a) para[k] = a[k];
  pinzell = { marques, para, fix };
  document.body.classList.add('amb-pinzell');
  document.querySelectorAll('[data-ord="pinzell"]').forEach((b) => b.classList.add('actiu'));
  avis(fix ? T_('Pinzell fix: selecciona el text on vols copiar el format (Esc per acabar).') : T_('Selecciona el text on vols copiar el format.'), 3000);
}
export function deixaPinzell() {
  pinzell = null;
  document.body.classList.remove('amb-pinzell');
  document.querySelectorAll('[data-ord="pinzell"]').forEach((b) => b.classList.remove('actiu'));
}
export function aplicaPinzell() {
  if (!pinzell) return;
  const { ed } = C;
  const { from, to, empty } = ed.state.selection;
  if (empty) return;
  const tr = ed.state.tr;
  tr.removeMark(from, to);
  for (const m of pinzell.marques) { if (m.type !== 'link') tr.addMark(from, to, ed.schema.marks[m.type].create(m.attrs)); }
  ed.view.dispatch(tr);
  ed.chain().updateAttributes('paragraph', pinzell.para).updateAttributes('heading', pinzell.para).run();
  if (!pinzell.fix) deixaPinzell();
}
export const pinzellActiu = () => !!pinzell;

// ───────────── menú «/» ─────────────
const ORDRES_BARRA = [
  ['Títol 1', (c) => c.setHeading({ level: 1 })], ['Títol 2', (c) => c.setHeading({ level: 2 })], ['Títol 3', (c) => c.setHeading({ level: 3 })],
  ['Llista amb pics', (c) => c.toggleBulletList()], ['Llista numerada', (c) => c.toggleOrderedList()],
  ['Taula', null, 'taula'], ['Imatge', null, 'imatge'], ['Cita', (c) => c.toggleBlockquote()], ['Codi', (c) => c.toggleCodeBlock()],
  ['Línia', (c) => c.setHorizontalRule()], ['Salt de pàgina', (c) => c.insereixSalt()], ['Símbols', null, 'caracters'],
  ['Data d\'avui', (c) => c.insertContent(new Date().toLocaleDateString(document.documentElement.lang || undefined, { day: 'numeric', month: 'long', year: 'numeric' }))],
  ['Capçalera i peu de pàgina', null, 'capPeu'], ['Número de pàgina', null, 'numPagina'],
];
let menu = null; // { de, sel, llista }
export function revisaBarra() {
  const { ed } = C;
  const { $from, empty } = ed.state.selection;
  if (!empty || !$from.parent.isTextblock) { tancaBarra(); return; }
  const abans = $from.parent.textBetween(0, $from.parentOffset, '\uFFFC');
  const m = /(?:^|\s)\/([\p{L}\d ]{0,20})$/u.exec(abans);
  if (!m) { tancaBarra(); return; }
  const pla = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();
  const q = pla(m[1]);
  const llista = ORDRES_BARRA.filter(([n]) => pla(T_(n)).includes(q) || pla(n).includes(q));
  if (!llista.length) { tancaBarra(); return; }
  const de = $from.pos - m[1].length - 1;
  const el = $('menuBarra');
  const sel = menu && menu.q === q ? Math.min(menu.sel, llista.length - 1) : 0;
  menu = { de, sel, llista, q };
  el.innerHTML = llista.map(([n], i) => `<button type="button" data-i="${i}" class="${i === sel ? 'sel' : ''}">${esc(T_(n))}</button>`).join('');
  const c = ed.view.coordsAtPos($from.pos);
  el.style.left = Math.min(c.left, innerWidth - 240) + 'px';
  el.style.top = (c.bottom + 4 + 260 > innerHeight ? c.top - 4 - Math.min(260, llista.length * 34) : c.bottom + 4) + 'px';
  el.hidden = false;
}
export function tancaBarra() { menu = null; const el = $('menuBarra'); if (el) el.hidden = true; }
function triaBarra(i) {
  const { ed } = C;
  if (!menu) return;
  const [, f, ord] = menu.llista[i];
  const to = ed.state.selection.from;
  const de = menu.de;
  tancaBarra();
  ed.chain().focus().deleteRange({ from: de, to }).run();
  if (f) f(ed.chain().focus()).run();
  else C.ordre(ord);
}
export function tecla(e) {
  if (!menu) return false;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    menu.sel = (menu.sel + (e.key === 'ArrowDown' ? 1 : -1) + menu.llista.length) % menu.llista.length;
    $('menuBarra').querySelectorAll('button').forEach((b, i) => b.classList.toggle('sel', i === menu.sel));
    return true;
  }
  if (e.key === 'Enter' || e.key === 'Tab') { triaBarra(menu.sel); return true; }
  if (e.key === 'Escape') { tancaBarra(); return true; }
  return false;
}
export function connectaBarra() {
  $('menuBarra').addEventListener('mousedown', (e) => { e.preventDefault(); const b = e.target.closest('button[data-i]'); if (b) triaBarra(+b.dataset.i); });
}

// ───────────── plantilles ─────────────
const p = (text, attrs = {}, marks) => ({ type: 'paragraph', attrs, content: text ? [{ type: 'text', text, ...(marks ? { marks } : {}) }] : [] });
const h = (level, text) => ({ type: 'heading', attrs: { level }, content: [{ type: 'text', text }] });
const b = [{ type: 'bold' }];
const llista = (items, ord = false) => ({ type: ord ? 'orderedList' : 'bulletList', content: items.map((t) => ({ type: 'listItem', content: [p(t)] })) });
const taula = (files) => ({ type: 'table', content: files.map((f, i) => ({ type: 'tableRow', content: f.map((t) => ({ type: i === 0 ? 'tableHeader' : 'tableCell', content: [p(t)] })) })) });

export const PLANTILLES = [
  { id: 'blanc', nom: 'Document en blanc', doc: () => ({ type: 'doc', content: [p('')] }) },
  { id: 'carta', nom: 'Carta', doc: () => ({ type: 'doc', content: [
    p(T_('El teu nom')), p(T_('Adreça')), p(T_('Telèfon · correu')), p(''),
    p(new Date().toLocaleDateString(document.documentElement.lang || undefined, { day: 'numeric', month: 'long', year: 'numeric' }), { textAlign: 'right' }), p(''),
    p(T_('Nom del destinatari')), p(T_('Adreça')), p(''),
    p(T_('Benvolgut/da senyor/a,')), p(T_('Escriu aquí el cos de la carta.')), p(''),
    p(T_('Atentament,')), p(''), p(T_('El teu nom')),
  ] }) },
  { id: 'cv', nom: 'Currículum', doc: () => ({ type: 'doc', content: [
    { ...p(T_('El teu nom')), attrs: { estil: 'Title' } }, p(T_('Professió · Ciutat · Telèfon · correu')),
    h(1, T_('Perfil')), p(T_('Dues o tres frases sobre tu i el que busques.')),
    h(1, T_('Experiència')), h(2, T_('Càrrec · Empresa')), p(T_('2022 – actualitat'), {}, [{ type: 'italic' }]), llista([T_('Una tasca o un èxit'), T_('Una altra tasca o un altre èxit')]),
    h(1, T_('Formació')), h(2, T_('Títol · Centre')), p(T_('Any')),
    h(1, T_('Idiomes')), llista([T_('Català: nadiu'), T_('Castellà: nadiu'), T_('Anglès: B2')]),
    h(1, T_('Competències')), llista([T_('Competència'), T_('Competència')]),
  ] }) },
  { id: 'informe', nom: 'Informe', doc: () => ({ type: 'doc', content: [
    { ...p(T_("Títol de l'informe")), attrs: { estil: 'Title' } }, { ...p(T_('Subtítol o departament')), attrs: { estil: 'Subtitle' } },
    h(1, T_('Resum')), p(T_('Un paràgraf amb les conclusions principals.')),
    h(1, T_('Introducció')), p(T_('Context i objectius.')),
    h(1, T_('Resultats')), p(T_('Dades i explicació.')), taula([[T_('Concepte'), T_('Valor')], ['', ''], ['', '']]),
    h(1, T_('Conclusions')), llista([T_('Conclusió'), T_('Recomanació')]),
  ] }), cap: T_("Títol de l'informe") },
  { id: 'treball', nom: 'Treball acadèmic', doc: () => ({ type: 'doc', content: [
    p(''), p(''), { ...p(T_('Títol del treball')), attrs: { estil: 'Title', textAlign: 'center' } }, { ...p(T_('Autor/a')), attrs: { estil: 'Subtitle', textAlign: 'center' } },
    p(T_('Assignatura · Centre · Curs'), { textAlign: 'center' }), { type: 'paragraph', content: [{ type: 'pageBreak' }] },
    h(1, T_('Introducció')), p(T_('Escriu aquí la introducció.'), { primeraLinia: 35.4 }),
    h(1, T_('Desenvolupament')), h(2, T_('Primer apartat')), p(T_('Text.'), { primeraLinia: 35.4 }),
    h(1, T_('Conclusions')), p(T_('Text.'), { primeraLinia: 35.4 }),
    h(1, T_('Bibliografia')), p(T_('COGNOM, Nom (any). Títol. Editorial.')),
  ] }), numPagina: true },
  { id: 'acta', nom: 'Acta de reunió', doc: () => ({ type: 'doc', content: [
    { ...p(T_('Acta de reunió')), attrs: { estil: 'Title' } },
    p(T_('Data: '), {}, b), p(T_('Lloc: '), {}, b), p(T_('Assistents: '), {}, b),
    h(1, T_("Ordre del dia")), llista([T_('Punt'), T_('Punt'), T_('Precs i preguntes')], true),
    h(1, T_('Acords')), llista([T_('Acord')], true),
    h(1, T_('Tasques')), taula([[T_('Tasca'), T_('Responsable'), T_('Data límit')], ['', '', ''], ['', '', '']]),
  ] }) },
];

export function htmlPlantilles() {
  return `<div class="plantilles">${PLANTILLES.map((t) => `<button data-plantilla="${t.id}"><span class="miniatura mini-${t.id}"></span><b>${esc(T_(t.nom))}</b></button>`).join('')}</div>`;
}

export function xtPlantilla(id) {
  const t = PLANTILLES.find((x) => x.id === id);
  const xt = xtNou();
  if (t?.numPagina || t?.cap) xt.peu.defecte = { type: 'doc', content: [{ type: 'paragraph', attrs: { textAlign: 'center' }, content: [{ type: 'campPagina', attrs: { tipus: 'PAGE' } }] }], editat: true };
  if (t?.cap) xt.cap.defecte = { type: 'doc', content: [{ type: 'paragraph', attrs: { textAlign: 'right' }, content: [{ type: 'text', text: t.cap, marks: [{ type: 'italic' }] }] }], editat: true };
  return xt;
}
