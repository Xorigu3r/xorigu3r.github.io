// Xoriguer Textos · aplicació
import { crea, busca, marcaResultats } from '../vendor/editor.js';
import initNucli, { obre as nucliObre, desa as nucliDesa } from '../nucli/nucli.js';
import { T_, tradueixDom, posaIdioma, idioma, IDIOMES } from './i18n.js';
import { $, avis, esc, debounce, kvPosa, kvLlegeix, kvTreu } from './util.js';
import { posaIcones } from './icones.js';
import * as PL from './plataforma.js';
import * as MQ from './maquetacio.js';
import * as RV from './revisio.js';
import * as CO from './corrector.js';
import * as QA from './quanta.js';
import * as VR from './versions.js';
import * as ES from './escriptura.js';
import * as EX from './exporta.js';

export const VERSIO = '0.4.1';

const FORMATS = [
  { f: 'docx', nom: 'Document de Word', ext: 'docx' },
  { f: 'odt', nom: 'Document OpenDocument', ext: 'odt' },
  { f: 'rtf', nom: 'Text enriquit (RTF)', ext: 'rtf' },
  { f: 'md', nom: 'Markdown', ext: 'md' },
  { f: 'txt', nom: 'Text sense format', ext: 'txt' },
  { f: 'html', nom: 'Pàgina web (HTML)', ext: 'html' },
  { f: 'dotx', nom: 'Plantilla de Word', ext: 'dotx' },
  { f: 'ott', nom: 'Plantilla OpenDocument', ext: 'ott' },
  { f: 'docm', nom: 'Word amb macros', ext: 'docm' },
];
const FAMILIA = { docx: 'ooxml', docm: 'ooxml', dotx: 'ooxml', dotm: 'ooxml', odt: 'odf', ott: 'odf' };
const SENSE_FORMAT = new Set(['txt', 'md']);

const FONTS = ['Calibri', 'Arial', 'Times New Roman', 'Georgia', 'Cambria', 'Verdana', 'Tahoma', 'Trebuchet MS', 'Garamond', 'Book Antiqua', 'Century Gothic', 'Segoe UI', 'Courier New', 'Consolas', 'Comic Sans MS', 'Liberation Serif', 'Liberation Sans', 'Roboto', 'Open Sans'];
const MIDES = [8, 9, 10, 10.5, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72];
const barraDiferida = debounce(() => actualitzaBarra(), 30);
let revDoc = false;
const revDif = debounce(() => { RV.actualitza(revDoc); revDoc = false; }, 120);
const revDiferida = (doc) => { revDoc = revDoc || doc; revDif(); };
const SIMBOLS = '©®™°±×÷≠≈≤≥∞√∑πΩµ€£¥¢§¶†‡•…«»‹›“”‘’—–·¡¿ŀl·çÇñÑ←→↑↓↔⇒✓✗★☆♥☎✉☐☑½¼¾¹²³αβγδλσ'.split('').filter((c) => c !== 'ŀ');

const S = { nom: '', format: 'docx', cami: null, handle: null, original: null, modificat: false, zoom: 1, xt: MQ.xtNou(), pagines: 1 };
let ed = null;

// ───────────── arrencada ─────────────
async function inicia() {
  posaIcones();
  tradueixDom();
  $('llistaFonts').innerHTML = FONTS.map((f) => `<option value="${esc(f)}">`).join('');
  $('llistaMides').innerHTML = MIDES.map((m) => `<option value="${m}">`).join('');
  aplicaVista();
  await initNucli();
  ed = crea($('pagina'), {
    placeholder: T_('Comença a escriure…'),
    onUpdate: ({ transaction: t }) => { if (!t?.getMeta('automatic')) { marcaModificat(); autoDesa(); $('estatDesat').textContent = ''; } desaRecuperacio(); recompte(); if (!$('cerca').hidden) refaCerca(); MQ.revisaBarra(); revDiferida(true); CO.textCanviat(); ES.actualitza(); },
    onSelection: () => { barraDiferida(); MQ.revisaBarra(); revDiferida(false); ES.seleccio(); },
    pagines: true,
  });
  MQ.iniciaMaquetacio({ ed, S, obreDialeg, marcaModificat, recompte, ordre: (o) => ORD[o]?.() });
  MQ.ompleInterlineat();
  RV.iniciaRevisio({ ed, S, obreDialeg, marcaModificat });
  CO.iniciaCorrector({ ed, S, obreDialeg });
  QA.iniciaQuantA({ VERSIO, obreDialeg, abansDeRecarregar: () => desaRecuperacioAra() });
  EX.iniciaExporta({ ed, S, obreDialeg, idiomaDoc: () => CO.idiomaDoc() });
  ES.iniciaEscriptura({ ed, obreDialeg, posaEnfocament: (on) => posaVista({ enfocament: on }) });
  VR.iniciaVersions({ ed, S, obreDialeg, restaura: (v) => {
    S.xt = { ...MQ.xtNou(), ...(v.xt || {}) };
    S.xt.pagina = { ...MQ.PAGINA_DEF, ...(v.xt?.pagina || {}) };
    ed.commands.setContent(v.json, { emitUpdate: false });
    canviaDoc(); marcaModificat(); recompte(); desaRecuperacio();
  } });
  // si canvia l'alçada del contingut (imatges que es carreguen, lletres...) es tornen a mesurar les pàgines
  new ResizeObserver(debounce(() => ed.view.dispatch(ed.state.tr.setMeta('mesura', true).setMeta('addToHistory', false)), 150)).observe(ed.view.dom);
  window.__ed = ed; window.__obre = obreDades; window.__bytes = bytesDe; // per a les proves
  nouDocument(false);
  connecta();
  await mirarRecuperacio();
  connectaPlataforma();
  // APK: avís «Hi ha una actualització» en obrir l'app (XoriguerAPKs/plantilla/xoriguer-actualitza.js)
  window.XActualitza?.inicia({ app: 'textos', versio: VERSIO });
  $('pagina').querySelector('.tiptap')?.focus();
}

function nouDocument(focus = true, plantilla = 'blanc') {
  S.nom = T_('Document') + '.docx'; S.format = 'docx'; S.cami = null; S.handle = null; S.original = null;
  S.xt = MQ.xtPlantilla(plantilla);
  const t = MQ.PLANTILLES.find((x) => x.id === plantilla);
  ed.commands.setContent(plantilla === 'blanc' || !t ? '' : t.doc(), { emitUpdate: false });
  if (plantilla === 'blanc') ed.commands.clearContent?.(false);
  canviaDoc();
  S.modificat = false;
  kvTreu('original').catch(() => {});
  titol(); recompte(); actualitzaBarra();
  if (focus) ed.commands.focus();
}

/** Després de canviar de document: estils, pàgina i barra */
function canviaDoc() {
  MQ.aplicaEstilsDoc(); MQ.ompleEstils(); MQ.aplicaPagina();
  RV.actualitza(true);
  CO.aplica(true);
  ES.docNou();
  if (!$('panellCom').hidden || (S.xt.comentaris || []).length) RV.panellComentaris((S.xt.comentaris || []).length > 0);
}

function titol() {
  $('nomDoc').textContent = S.nom;
  $('estatDesat').textContent = S.modificat ? '●' : '';
  $('estatDesat').title = S.modificat ? T_('Hi ha canvis sense desar') : '';
  $('formatDoc').textContent = S.format;
  document.title = `${S.modificat ? '● ' : ''}${S.nom} – Xoriguer Textos`;
  PL.ESC?.titol?.(document.title);
}

function marcaModificat() {
  if (!S.modificat) { S.modificat = true; titol(); }
}

function recompte() {
  const cc = ed.storage.characterCount;
  const pag = document.body.classList.contains('web') ? '' : ((S.pagines || 1) === 1 ? T_('1 pàgina') : T_('{0} pàgines', S.pagines)) + ' · ';
  $('recompte').textContent = pag + T_('{0} paraules · {1} caràcters', cc.words().toLocaleString(idioma), cc.characters().toLocaleString(idioma));
}

// ───────────── obrir ─────────────
function avisosObrir(avisos) {
  const t = { macros: T_('Aquest document té macros: es conserven en desar-lo com a .docm, però no s\'executen mai.'), canvis: T_('Aquest document té control de canvis: el text revisat es mostra protegit i es desa tal qual.'), objectes: T_('Aquest document té objectes que encara no es poden editar (es conserven en desar).') };
  const m = (avisos || []).map((a) => t[a]).filter(Boolean);
  if (m.length) avis(m.join(' '), 7000);
}

export async function obreDades(u8, { nom = 'Document', cami = null, handle = null } = {}) {
  if (!(await potDescartar())) return;
  const ext = (nom.split('.').pop() || '').toLowerCase();
  let r;
  try { r = JSON.parse(nucliObre(nom, u8)); } catch (e) { console.error(e); avis(T_("No s'ha pogut obrir el fitxer.") + ' ' + e, 6000); return; }
  if (r.error === 'doc') {
    await pregunta({ titol: T_('Document de Word 97-2003 (.doc)'), text: T_('Els .doc antics encara no es poden obrir. Obre\'l amb un altre programa i desa\'l com a .docx, o espera la propera versió.'), botons: [{ id: 'ok', text: T_("D'acord"), principal: true }] });
    return;
  }
  let format = r.format;
  if (r.error === 'html') {
    const html = new TextDecoder().decode(u8);
    S.xt = MQ.xtNou();
    ed.commands.setContent(html, { emitUpdate: false });
    format = 'html';
  } else if (r.error) {
    avis(T_("No s'ha pogut obrir el fitxer.") + ' ' + r.error, 7000);
    return;
  } else {
    const { xt, ...doc } = r.doc;
    S.xt = { ...MQ.xtNou(), ...(xt || {}) };
    S.xt.pagina = { ...MQ.PAGINA_DEF, ...(xt?.pagina || {}) };
    ed.commands.setContent(doc, { emitUpdate: false });
  }
  canviaDoc();
  // les plantilles fan un document nou
  const plantilla = ['dotx', 'dotm', 'ott'].includes(format);
  S.format = { dotx: 'docx', dotm: 'docm', ott: 'odt', fodt: 'odt' }[format] || format;
  S.original = FAMILIA[format] ? u8 : null;
  S.cami = plantilla || format === 'fodt' ? null : cami;
  S.handle = plantilla || format === 'fodt' ? null : handle;
  S.nom = plantilla || format === 'fodt' ? nom.replace(/\.[^.]+$/, '') + '.' + S.format : nom;
  S.modificat = false;
  titol(); recompte(); actualitzaBarra();
  $('area').scrollTop = 0;
  ed.commands.focus('start');
  avisosObrir(r.avisos);
  VR.guarda('obert');
  if (S.original) kvPosa('original', S.original).catch(() => {});
  else kvTreu('original').catch(() => {});
  kvTreu('recupera').catch(() => {});
  if (cami || handle) PL.desaRecent({ id: cami || nom, nom, cami, t: Date.now() });
  else PL.desaRecent({ id: nom + ':' + u8.length, nom, dades: u8, t: Date.now() });
  void ext;
}

async function obre() {
  tancaFitxer();
  const f = (await PL.triaFitxers())[0];
  if (f) await obreDades(f.dades, f);
}

// ───────────── desar ─────────────
function bytesDe(format) {
  if (format === 'html') {
    const html = `<!DOCTYPE html>\n<html lang="${idioma}">\n<head>\n<meta charset="utf-8">\n<title>${esc(S.nom.replace(/\.[^.]+$/, ''))}</title>\n</head>\n<body>\n${ed.getHTML()}\n</body>\n</html>\n`;
    return new TextEncoder().encode(html);
  }
  const orig = S.original && FAMILIA[format] && FAMILIA[format] === FAMILIA[S.format] ? S.original : undefined;
  return nucliDesa(format, JSON.stringify({ ...ed.getJSON(), xt: S.xt }), orig);
}

async function desa({ com = false, format = null, silenci = false } = {}) {
  if (!silenci) tancaFitxer();
  if (!format && !com && !S.cami && !S.handle && !PL.NATIU && PL.ESC) com = true;
  if (com && !format) { format = await triaFormat(); if (!format) return false; }
  format = format || S.format;
  if (SENSE_FORMAT.has(format) && !SENSE_FORMAT.has(S.format) && com) avis(T_('Atenció: el format .{0} no guarda tot el format (colors, mides, imatges...).', format), 6000);
  let dades;
  try { dades = bytesDe(format); } catch (e) { console.error(e); avis(T_("No s'ha pogut desar.") + ' ' + (e.message || e), 7000); return false; }
  const nom = S.nom.replace(/\.[^.]+$/, '') + '.' + format;
  const mateix = format === S.format && !com;
  let r;
  try { r = await PL.desaDoc(dades, nom, { com: !mateix, cami: mateix ? S.cami : null, handle: mateix ? S.handle : null }); } catch (e) { console.error(e); avis(T_("No s'ha pogut desar.") + ' ' + (e.message || e), 7000); return false; }
  if (!r) return false;
  // el que s'ha desat passa a ser l'original (per conservar-ne les parts en el pròxim desat)
  if (FAMILIA[format]) { S.original = dades; kvPosa('original', dades).catch(() => {}); }
  S.format = format; S.nom = r.nom || nom; S.cami = r.cami || null; S.handle = r.handle || null;
  S.modificat = false;
  titol();
  kvTreu('recupera').catch(() => {});
  if (S.cami) PL.desaRecent({ id: S.cami, nom: S.nom, cami: S.cami });
  if (!PL.NATIU && !silenci) avis(T_('Desat: {0}', S.nom), 2500);
  VR.guarda('desat');
  return true;
}

// ───────────── desat automàtic ─────────────
// Només quan el document ja té on desar-se sense preguntar res (Windows amb camí, o web amb permís concedit) i en un
// format que ho guarda tot. Si no, ja hi ha la recuperació i l'historial de versions.
const autoDesaActiu = () => localStorage.getItem('xt.autodesa') !== '0';
let autoDesant = false;
const autoDesa = debounce(async () => {
  if (!autoDesaActiu() || !S.modificat || autoDesant || SENSE_FORMAT.has(S.format) || $('dlg').open) return;
  let pot = !!(PL.ESC && S.cami);
  if (!pot && S.handle?.queryPermission) { try { pot = (await S.handle.queryPermission({ mode: 'readwrite' })) === 'granted'; } catch { pot = false; } }
  if (!pot) return;
  autoDesant = true;
  try { if (await desa({ silenci: true })) $('estatDesat').textContent = T_('Desat automàticament'); } finally { autoDesant = false; }
}, 4000);

function triaFormat() {
  const f = $('dlgForm');
  const llista = FORMATS.filter((x) => x.f !== 'docm' || S.format === 'docm');
  f.innerHTML = `<h3>${esc(T_('Desa com a…'))}</h3><div class="formats">${llista.map((x) => `<button value="${x.f}"><b>${esc(T_(x.nom))}</b><small>.${x.ext}</small></button>`).join('')}</div><div class="botons"><button value="" >${esc(T_('Cancel·la'))}</button></div>`;
  return obreDialeg().then((v) => v || null);
}

function obreDialeg() {
  const d = $('dlg');
  return new Promise((res) => {
    d.returnValue = '';
    d.addEventListener('close', () => res(d.returnValue), { once: true });
    d.showModal();
  });
}

/** Diàleg amb botons. Torna l'id del botó (o '' si es tanca) */
function pregunta({ titol: t, text, botons }) {
  const f = $('dlgForm');
  f.innerHTML = `<h3>${esc(t)}</h3>${text ? `<p>${esc(text)}</p>` : ''}<div class="botons">${botons.map((b) => `<button value="${b.id}" class="${b.principal ? 'principal' : ''}">${esc(b.text)}</button>`).join('')}</div>`;
  return obreDialeg();
}

async function potDescartar() {
  if (!S.modificat || ed.isEmpty) return true;
  const r = await pregunta({ titol: T_('Vols desar els canvis de «{0}»?', S.nom), text: T_('Si no els deses, es perdran.'), botons: [{ id: 'cancel', text: T_('Cancel·la') }, { id: 'no', text: T_('No desis') }, { id: 'desa', text: T_('Desa'), principal: true }] });
  if (r === 'desa') return desa();
  return r === 'no';
}

// ───────────── recuperació ─────────────
const desaRecuperacio = debounce(() => {
  if (!S.modificat) return;
  kvPosa('recupera', { json: ed.getJSON(), xt: S.xt, nom: S.nom, format: S.format, cami: S.cami, t: Date.now() }).catch(() => {});
}, 1200);

async function desaRecuperacioAra() {
  if (!S.modificat) return;
  try { await kvPosa('recupera', { json: ed.getJSON(), xt: S.xt, nom: S.nom, format: S.format, cami: S.cami, t: Date.now() }); } catch { /* res */ }
}

async function mirarRecuperacio() {
  let r;
  try { r = await kvLlegeix('recupera'); } catch { return; }
  if (!r || !r.json) return;
  const quan = new Date(r.t).toLocaleString(idioma);
  const res = await pregunta({ titol: T_('Recuperar el document'), text: T_('«{0}» no es va desar ({1}). El vols recuperar?', r.nom, quan), botons: [{ id: 'no', text: T_('Descarta') }, { id: 'si', text: T_('Recupera'), principal: true }] });
  if (res !== 'si') { kvTreu('recupera'); return; }
  S.xt = r.xt || MQ.xtNou();
  ed.commands.setContent(r.json, { emitUpdate: false });
  canviaDoc();
  S.nom = r.nom; S.format = r.format; S.cami = r.cami || null;
  try { S.original = (await kvLlegeix('original')) || null; } catch { S.original = null; }
  S.modificat = true;
  titol(); recompte(); actualitzaBarra();
}

// ───────────── barra d'eines ─────────────
const ORD = {
  desfes: () => ed.chain().focus().undo().run(),
  refes: () => ed.chain().focus().redo().run(),
  negreta: () => ed.chain().focus().toggleBold().run(),
  cursiva: () => ed.chain().focus().toggleItalic().run(),
  subratllat: () => ed.chain().focus().toggleUnderline().run(),
  ratllat: () => ed.chain().focus().toggleStrike().run(),
  superindex: () => ed.chain().focus().toggleSuperscript().run(),
  subindex: () => ed.chain().focus().toggleSubscript().run(),
  netejaFormat: () => ed.chain().focus().unsetAllMarks().clearNodes().run(),
  pics: () => ed.chain().focus().toggleBulletList().run(),
  numeros: () => ed.chain().focus().toggleOrderedList().run(),
  augmenta: () => MQ.sagnat(1),
  redueix: () => MQ.sagnat(-1),
  paragraf: () => MQ.dialegParagraf(),
  pinzell: () => MQ.agafaFormat(),
  majuscules: () => MQ.canviaMajuscules(),
  capPeu: () => MQ.dialegCapPeu(),
  numPagina: () => MQ.numeroPagina(),
  marges: () => MQ.dialegPagina(),
  midaPagina: () => MQ.dialegPagina(),
  orientacio: () => MQ.giraPagina(),
  data: () => ed.chain().focus().insertContent(new Date().toLocaleDateString(idioma, { day: 'numeric', month: 'long', year: 'numeric' })).run(),
  notaPeu: () => RV.insereixNota('peu'),
  notaFinal: () => RV.insereixNota('final'),
  index: () => RV.insereixIndex(),
  navegacio: () => RV.panellNavegacio(),
  comentari: () => RV.nouComentari(),
  comentaris: () => RV.panellComentaris(),
  controlCanvis: () => RV.controlCanvis(),
  accepta: () => RV.resol(true),
  rebutja: () => RV.resol(false),
  acceptaTot: () => RV.resol(true, true),
  rebutjaTot: () => RV.resol(false, true),
  canviAnt: () => RV.seguentCanvi(-1),
  canviSeg: () => RV.seguentCanvi(1),
  veuAlta: () => RV.llegeixVeuAlta(),
  dicta: () => RV.dicta(),
  lectura: () => RV.modeLectura(),
  recompteDlg: () => dialegRecompte(),
  ortografia: () => CO.dialegOrtografia(),
  autocorreccio: () => CO.dialegAutocorreccio(),
  actualitzacions: () => QA.cerca(true),
  novetats: () => QA.novetats(),
  dreceres: () => QA.dreceres(),
  webXoriguer: () => QA.obreWeb(),
  pdf: () => { tancaFitxer(); posaVista({ web: false }); avis(T_('Tria «Desa com a PDF» a la finestra d\'impressió.'), 5000); setTimeout(() => window.print(), 400); },
  esquerra: () => ed.chain().focus().setTextAlign('left').run(),
  centre: () => ed.chain().focus().setTextAlign('center').run(),
  dreta: () => ed.chain().focus().setTextAlign('right').run(),
  justifica: () => ed.chain().focus().setTextAlign('justify').run(),
  taula: () => dialegTaula(),
  imatge: () => $('imatgeInput').click(),
  enllac: () => dialegEnllac(),
  salt: () => ed.chain().focus().insereixSalt().run(),
  linia: () => ed.chain().focus().setHorizontalRule().run(),
  caracters: () => dialegSimbols(),
  filaDalt: () => ed.chain().focus().addRowBefore().run(),
  filaBaix: () => ed.chain().focus().addRowAfter().run(),
  colEsq: () => ed.chain().focus().addColumnBefore().run(),
  colDre: () => ed.chain().focus().addColumnAfter().run(),
  combina: () => ed.chain().focus().mergeOrSplit().run(),
  capcalera: () => ed.chain().focus().toggleHeaderRow().run(),
  treuFila: () => ed.chain().focus().deleteRow().run(),
  treuCol: () => ed.chain().focus().deleteColumn().run(),
  treuTaula: () => ed.chain().focus().deleteTable().run(),
  vistaPagina: () => posaVista({ web: false }),
  vistaWeb: () => posaVista({ web: true }),
  enfocament: () => posaVista({ enfocament: !document.body.classList.contains('enfocament') }),
  paginaFosca: () => posaVista({ fosca: !document.documentElement.classList.contains('pag-fosca') }),
  entorn: () => posaVista({ clar: !document.documentElement.classList.contains('clar') }),
  zoomMenys: () => posaZoom(S.zoom - 0.1),
  zoomMes: () => posaZoom(S.zoom + 0.1),
  zoom100: () => posaZoom(1),
  escriptura: () => ES.dialeg(),
  exportaEpub: () => { tancaFitxer(); EX.dialeg('epub'); },
  exportaWeb: () => { tancaFitxer(); EX.dialeg('web'); },
  versions: () => { tancaFitxer(); VR.dialegVersions(); },
  nou: async () => { tancaFitxer(); if (await potDescartar()) nouDocument(); },
  obre: () => obre(),
  desa: () => desa(),
  desaCom: () => desa({ com: true }),
  imprimeix: () => { tancaFitxer(); setTimeout(() => window.print(), 50); },
  ajustos: () => dialegAjustos(),
  quantA: () => dialegQuantA(),
};

function actualitzaBarra() {
  if (!ed) return;
  const act = (n, a) => document.querySelectorAll(`[data-ord="${n}"]`).forEach((b) => b.classList.toggle('actiu', !!a));
  act('negreta', ed.isActive('bold')); act('cursiva', ed.isActive('italic')); act('subratllat', ed.isActive('underline'));
  act('ratllat', ed.isActive('strike')); act('superindex', ed.isActive('superscript')); act('subindex', ed.isActive('subscript'));
  act('pics', ed.isActive('bulletList')); act('numeros', ed.isActive('orderedList'));
  for (const a of ['left', 'center', 'right', 'justify']) act({ left: 'esquerra', center: 'centre', right: 'dreta', justify: 'justifica' }[a], ed.isActive({ textAlign: a }));
  act('enllac', ed.isActive('link'));
  const estil = MQ.estilActual();
  $('selEstil').value = estil;
  const il = ed.state.selection.$from.parent.attrs?.interlineat;
  $('selInterlineat').value = typeof il === 'number' && [1, 1.15, 1.5, 2, 2.5, 3].includes(il) ? String(il) : '';
  const ts = ed.getAttributes('textStyle');
  if (document.activeElement !== $('selFont')) $('selFont').value = (ts.fontFamily || '').replace(/["']/g, '');
  if (document.activeElement !== $('selMida')) $('selMida').value = ts.fontSize ? String(parseFloat(ts.fontSize)) : '';
  $('selFont').placeholder = 'Calibri';
  $('selMida').placeholder = estil === 'p' ? '11' : '';
  $('mostraColor').style.background = ts.color || '';
  const taula = ed.isActive('table');
  $('pestTaula').hidden = !taula;
  if (!taula && pestanya === 'taula') mostraPestanya('inici');
}

let pestanya = 'inici';
function mostraPestanya(p) {
  pestanya = p;
  document.querySelectorAll('[data-pest]').forEach((b) => b.classList.toggle('actiu', b.dataset.pest === p));
  document.querySelectorAll('[data-cinta]').forEach((s) => { s.hidden = s.dataset.cinta !== p; });
}

// ───────────── vista ─────────────
function aplicaVista() {
  const v = JSON.parse(localStorage.getItem('xt.vista') || '{}');
  const mobil = matchMedia('(max-width: 800px)').matches;
  document.body.classList.toggle('web', v.web ?? mobil);
  document.documentElement.classList.toggle('pag-fosca', !!v.fosca);
  document.documentElement.classList.toggle('clar', !!v.clar);
  document.body.classList.toggle('enfocament', false);
  posaZoom(v.zoom || 1, false);
  if (ed) { MQ.aplicaPagina(); recompte(); }
}
function posaVista(canvi) {
  const v = { ...JSON.parse(localStorage.getItem('xt.vista') || '{}'), ...canvi };
  if ('enfocament' in canvi) { document.body.classList.toggle('enfocament', canvi.enfocament); if (canvi.enfocament) avis(T_('Mode enfocament: prem Esc per sortir.'), 2500); return; }
  localStorage.setItem('xt.vista', JSON.stringify(v));
  aplicaVista();
}
function posaZoom(z, desa = true) {
  S.zoom = Math.round(Math.min(3, Math.max(0.3, z)) * 10) / 10;
  document.documentElement.style.setProperty('--zoom', S.zoom);
  $('zoomVal').textContent = Math.round(S.zoom * 100) + '%';
  if (desa) { const v = JSON.parse(localStorage.getItem('xt.vista') || '{}'); v.zoom = S.zoom; localStorage.setItem('xt.vista', JSON.stringify(v)); }
}

// ───────────── diàlegs ─────────────
async function dialegEnllac() {
  const actual = ed.getAttributes('link').href || '';
  const f = $('dlgForm');
  f.innerHTML = `<h3>${esc(T_('Enllaç'))}</h3><input type="url" id="dlgUrl" placeholder="https://…" value="${esc(actual)}" autocomplete="off"><div class="botons">${actual ? `<button value="treu">${esc(T_('Treu l\'enllaç'))}</button>` : ''}<button value="">${esc(T_('Cancel·la'))}</button><button value="ok" class="principal">${esc(T_('D\'acord'))}</button></div>`;
  setTimeout(() => $('dlgUrl').select(), 0);
  const r = await obreDialeg();
  const url = ($('dlgUrl')?.value || '').trim();
  if (r === 'treu') ed.chain().focus().extendMarkRange('link').unsetLink().run();
  else if (r === 'ok' && url) {
    const href = /^(https?:|mailto:|tel:|#)/i.test(url) ? url : 'https://' + url;
    if (ed.state.selection.empty && !ed.isActive('link')) ed.chain().focus().insertContent({ type: 'text', text: url, marks: [{ type: 'link', attrs: { href } }] }).run();
    else ed.chain().focus().extendMarkRange('link').setLink({ href }).run();
  } else ed.commands.focus();
}

async function dialegTaula() {
  const f = $('dlgForm');
  f.innerHTML = `<h3>${esc(T_('Insereix una taula'))}</h3><p id="dlgMida">3 × 3</p><div class="graella" id="dlgGraella">${'<i></i>'.repeat(80)}</div><div class="botons"><button value="">${esc(T_('Cancel·la'))}</button><button value="ok" class="principal">${esc(T_('Insereix'))}</button></div>`;
  let files = 3, cols = 3;
  const pinta = () => { [...$('dlgGraella').children].forEach((c, i) => c.classList.toggle('on', i % 10 < cols && Math.floor(i / 10) < files)); $('dlgMida').textContent = `${cols} × ${files}`; };
  $('dlgGraella').addEventListener('pointerover', (e) => { const i = [...$('dlgGraella').children].indexOf(e.target); if (i >= 0) { cols = i % 10 + 1; files = Math.floor(i / 10) + 1; pinta(); } });
  $('dlgGraella').addEventListener('click', (e) => { const i = [...$('dlgGraella').children].indexOf(e.target); if (i >= 0) { cols = i % 10 + 1; files = Math.floor(i / 10) + 1; $('dlg').close('ok'); } });
  pinta();
  if (await obreDialeg() === 'ok') ed.chain().focus().insertTable({ rows: files, cols, withHeaderRow: false }).run();
}

async function dialegSimbols() {
  const f = $('dlgForm');
  f.innerHTML = `<h3>${esc(T_('Caràcters especials'))}</h3><div class="simbols">${SIMBOLS.map((s) => `<button value="${esc(s)}">${esc(s)}</button>`).join('')}</div><div class="botons"><button value="">${esc(T_('Tanca'))}</button></div>`;
  const r = await obreDialeg();
  if (r) ed.chain().focus().insertContent(r).run();
}

async function dialegAjustos() {
  tancaFitxer();
  const f = $('dlgForm');
  f.innerHTML = `<h3>${esc(T_('Ajustos'))}</h3><label>${esc(T_('Idioma'))}<select id="dlgIdioma">${Object.entries(IDIOMES).map(([k, v]) => `<option value="${k}" ${k === idioma ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label class="check"><input type="checkbox" id="dlgAuto" ${localStorage.getItem('xt.autodesa') !== '0' ? 'checked' : ''}> ${esc(T_('Desa automàticament (si el document ja té on desar-se)'))}</label><label class="check"><input type="checkbox" id="dlgOrt" ${CO.estaActiu() ? 'checked' : ''}> ${esc(T_("Revisa l'ortografia mentre escric"))}</label><label class="check"><input type="checkbox" id="dlgGram" ${CO.estaGram() ? 'checked' : ''}> ${esc(T_('Revisa la gramàtica'))}</label><label class="check"><input type="checkbox" id="dlgEstil" ${CO.estaEstil() ? 'checked' : ''}> ${esc(T_("Suggeriments d'estil"))}</label><label>${esc(T_("Nom d'autor (comentaris i canvis)"))}<input type="text" id="dlgAutor" value="${esc(localStorage.getItem('xt.autor') || '')}" autocomplete="name"></label><div class="botons"><button value="ok" class="principal">${esc(T_('D\'acord'))}</button></div>`;
  $('dlgIdioma').addEventListener('change', (e) => { RV.posaAutor($('dlgAutor').value.trim()); posaIdioma(e.target.value); dialegAjustos(); recompte(); titol(); });
  await obreDialeg();
  if ($('dlgAutor')) RV.posaAutor($('dlgAutor').value.trim());
  if ($('dlgAuto')) localStorage.setItem('xt.autodesa', $('dlgAuto').checked ? '1' : '0');
  if ($('dlgOrt') && $('dlgOrt').checked !== CO.estaActiu()) CO.posaActiu($('dlgOrt').checked);
  if ($('dlgGram') && ($('dlgGram').checked !== CO.estaGram() || $('dlgEstil').checked !== CO.estaEstil())) CO.posaGram($('dlgGram').checked, $('dlgEstil').checked);
}

async function dialegRecompte() {
  const cc = ed.storage.characterCount;
  const text = ed.state.doc.textBetween(0, ed.state.doc.content.size, '\n', ' ');
  const sense = text.replace(/\s/g, '').length;
  let par = 0, lin = 0;
  ed.state.doc.descendants((n) => { if (n.isTextblock && n.textContent.trim()) par++; });
  lin = Math.round(cc.words() / 12);
  const f = $('dlgForm');
  const fila = (k, v) => `<tr><td>${esc(T_(k))}</td><td><b>${Number(v).toLocaleString(idioma)}</b></td></tr>`;
  f.innerHTML = `<h3>${esc(T_('Recompte de paraules'))}</h3><table class="recompte">${fila('Pàgines', S.pagines || 1)}${fila('Paraules', cc.words())}${fila('Caràcters (sense espais)', sense)}${fila('Caràcters (amb espais)', cc.characters())}${fila('Paràgrafs', par)}</table><div class="botons"><button value="ok" class="principal">${esc(T_("D'acord"))}</button></div>`;
  void lin;
  await obreDialeg();
}

async function dialegQuantA() {
  tancaFitxer();
  await QA.dialegQuantA();
}

// ───────────── imatges ─────────────
function afegeixImatge(file) {
  if (!file || !file.type.startsWith('image/')) return;
  const r = new FileReader();
  r.onload = () => {
    const img = new Image();
    img.onload = () => {
      const max = 600, w = Math.min(max, img.naturalWidth), h = Math.round(img.naturalHeight * w / img.naturalWidth);
      ed.chain().focus().setImage({ src: r.result, width: w, height: h, alt: file.name.replace(/\.[^.]+$/, '') }).run();
    };
    img.src = r.result;
  };
  r.readAsDataURL(file);
}

// ───────────── cerca ─────────────
let resultats = [], actual = -1;
function obreCerca(substitueix = false) {
  $('cerca').hidden = false;
  const sel = ed.state.doc.textBetween(ed.state.selection.from, ed.state.selection.to, ' ');
  if (sel && sel.length < 100) $('cTxt').value = sel;
  $(substitueix ? 'cNou' : 'cTxt').focus();
  $('cTxt').select();
  refaCerca();
}
function tancaCerca() { $('cerca').hidden = true; resultats = []; marcaResultats(ed, [], -1); ed.commands.focus(); }
function refaCerca(moure = false) {
  const r = busca(ed, $('cTxt').value, { regex: $('cRe').checked, majuscules: $('cMaj').checked, paraula: $('cPar').checked });
  $('cTxt').classList.toggle('error', r === null);
  resultats = r || [];
  if (actual >= resultats.length) actual = resultats.length ? 0 : -1;
  if (actual < 0 && resultats.length) {
    const p = ed.state.selection.from;
    actual = Math.max(0, resultats.findIndex((x) => x.from >= p));
  }
  marcaResultats(ed, resultats, actual);
  $('cRes').textContent = resultats.length ? `${actual + 1}/${resultats.length}` : ($('cTxt').value ? '0' : '');
  if (moure) veuResultat();
}
function veuResultat() {
  const r = resultats[actual]; if (!r) return;
  const el = ed.view.domAtPos(r.from).node;
  (el.nodeType === 3 ? el.parentElement : el)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
function seguent(d) {
  if (!resultats.length) return;
  actual = (actual + d + resultats.length) % resultats.length;
  marcaResultats(ed, resultats, actual);
  $('cRes').textContent = `${actual + 1}/${resultats.length}`;
  veuResultat();
}
function textSubstitut(r) {
  const nou = $('cNou').value;
  if (!$('cRe').checked) return nou;
  return nou.replace(/\$(\d|&)/g, (_, g) => (g === '&' ? r.m[0] : r.m[+g] ?? ''));
}
function substitueix() {
  const r = resultats[actual]; if (!r) return;
  ed.chain().insertContentAt({ from: r.from, to: r.to }, textSubstitut(r)).run();
  refaCerca(true);
}
function substitueixTots() {
  if (!resultats.length) return;
  const n = resultats.length;
  let tr = ed.state.tr;
  for (const r of [...resultats].reverse()) {
    const t = textSubstitut(r);
    const marks = ed.state.doc.resolve(r.from + 1).marks();
    if (t) tr = tr.replaceWith(r.from, r.to, ed.schema.text(t, marks)); else tr = tr.delete(r.from, r.to);
  }
  ed.view.dispatch(tr);
  refaCerca();
  avis(T_('{0} substitucions', n));
}

// ───────────── fitxer ─────────────
async function obreFitxer() {
  $('fitxer').hidden = false;
  const l = await PL.recents();
  $('recents').innerHTML = l.length ? l.map((r, i) => `<button data-i="${i}"><b>${esc(r.nom)}</b><small>${esc(r.cami || '')} · ${esc(new Date(r.t).toLocaleString(idioma))}</small></button>`).join('') : `<p class="nota">${esc(T_('Encara no has obert cap document.'))}</p>`;
  $('recents').onclick = async (e) => {
    const b = e.target.closest('button[data-i]'); if (!b) return;
    const r = l[+b.dataset.i];
    const d = await PL.dadesRecent(r);
    if (!d) { avis(T_("No s'ha trobat el fitxer."), 4000); PL.treuRecent(r.id); obreFitxer(); return; }
    tancaFitxer();
    await obreDades(d, { nom: r.nom, cami: r.cami });
  };
}
function tancaFitxer() { $('fitxer').hidden = true; }

// ───────────── esdeveniments ─────────────
function connecta() {
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ord]');
    if (b && ORD[b.dataset.ord]) { e.preventDefault(); ORD[b.dataset.ord](); }
  });
  // els botons de la cinta no prenen el focus de l'editor
  $('cinta').addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
  document.querySelectorAll('[data-pest]').forEach((b) => b.addEventListener('click', () => mostraPestanya(b.dataset.pest)));
  $('bFitxer').addEventListener('click', () => ($('fitxer').hidden ? obreFitxer() : tancaFitxer()));
  $('bDesaRapid').addEventListener('click', () => desa());
  $('bCercaBarra').addEventListener('click', () => obreCerca());
  $('bAjustos').addEventListener('click', () => dialegAjustos());
  $('fitxer').addEventListener('click', (e) => { if (e.target === $('fitxer')) tancaFitxer(); });

  $('selEstil').addEventListener('change', (e) => MQ.aplicaEstil(e.target.value));
  $('selInterlineat').addEventListener('change', (e) => { MQ.interlineat(e.target.value); actualitzaBarra(); });
  document.querySelectorAll('[data-ord="pinzell"]').forEach((b) => b.addEventListener('dblclick', () => { MQ.deixaPinzell(); MQ.agafaFormat(true); }));
  $('pagina').addEventListener('mouseup', () => setTimeout(() => MQ.aplicaPinzell(), 0));
  $('pagina').addEventListener('keydown', (e) => { if (MQ.tecla(e)) { e.preventDefault(); e.stopPropagation(); } }, true);
  MQ.connectaBarra();
  $('plantilles').innerHTML = MQ.htmlPlantilles();
  $('plantilles').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-plantilla]'); if (!b) return;
    tancaFitxer();
    if (await potDescartar()) nouDocument(true, b.dataset.plantilla);
  });
  window.addEventListener('resize', debounce(() => MQ.aplicaPagina(), 200));
  const aplicaFont = () => { const v = $('selFont').value.trim(); const c = ed.chain().focus(); (v ? c.setFontFamily(v) : c.unsetFontFamily()).run(); };
  $('selFont').addEventListener('change', aplicaFont);
  $('selFont').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); aplicaFont(); } });
  const aplicaMida = () => { const v = parseFloat($('selMida').value.replace(',', '.')); const c = ed.chain().focus(); (v > 0 && v < 1000 ? c.setFontSize(v + 'pt') : c.unsetFontSize()).run(); };
  $('selMida').addEventListener('change', aplicaMida);
  $('selMida').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); aplicaMida(); } });
  $('colText').addEventListener('input', (e) => { ed.chain().setColor(e.target.value).run(); $('mostraColor').style.background = e.target.value; });
  $('colText').addEventListener('change', () => ed.commands.focus());
  $('colRess').addEventListener('input', (e) => { ed.chain().setHighlight({ color: e.target.value }).run(); $('mostraRess').style.background = e.target.value; });
  $('colRess').addEventListener('change', () => ed.commands.focus());
  $('imatgeInput').addEventListener('change', (e) => { afegeixImatge(e.target.files[0]); e.target.value = ''; });

  // cerca
  $('cTxt').addEventListener('input', () => { actual = -1; refaCerca(true); });
  for (const id of ['cMaj', 'cPar', 'cRe']) $(id).addEventListener('change', () => refaCerca(true));
  $('cTxt').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); seguent(e.shiftKey ? -1 : 1); } });
  $('cNou').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); substitueix(); } });
  $('cAnt').addEventListener('click', () => seguent(-1));
  $('cSeg').addEventListener('click', () => seguent(1));
  $('cTanca').addEventListener('click', tancaCerca);
  $('cSubs').addEventListener('click', substitueix);
  $('cTots').addEventListener('click', substitueixTots);

  // dreceres (com Word)
  document.addEventListener('keydown', (e) => {
    const m = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (e.key === 'F3' && e.shiftKey) { e.preventDefault(); ORD.majuscules(); return; }
    if (e.key === 'F7' && !e.shiftKey) { e.preventDefault(); ORD.ortografia(); return; }
    if (e.key === 'Escape') {
      if (MQ.pinzellActiu()) { MQ.deixaPinzell(); return; }
      if (document.body.classList.contains('lectura')) { RV.modeLectura(false); return; }
      if (!$('cerca').hidden) { tancaCerca(); return; }
      if (!$('fitxer').hidden) { tancaFitxer(); return; }
      if (ES.actiu()) { ES.atura(); return; }
      if (document.body.classList.contains('enfocament')) { posaVista({ enfocament: false }); return; }
    }
    if (e.key === 'F11' && !PL.ESC) { e.preventDefault(); ORD.enfocament(); return; }
    if (!m) return;
    const accio = {
      s: () => (e.shiftKey ? desa({ com: true }) : desa()), o: obre, n: ORD.nou, p: ORD.imprimeix,
      f: () => obreCerca(), h: () => obreCerca(true), k: dialegEnllac,
      e: ORD.centre, l: ORD.esquerra, r: ORD.dreta, j: ORD.justifica, y: ORD.refes,
      m: () => (e.shiftKey ? ORD.redueix() : ORD.augmenta()),
      1: () => MQ.posaParagraf({ interlineat: 1 }), 2: () => MQ.posaParagraf({ interlineat: 2 }), 5: () => MQ.posaParagraf({ interlineat: 1.5 }),
    }[k];
    if (e.altKey && !e.shiftKey) {
      const a = { f: ORD.notaPeu, d: ORD.notaFinal, m: ORD.comentari }[k];
      if (a) { e.preventDefault(); a(); return; }
    }
    if (e.shiftKey && k === 'e') { e.preventDefault(); ORD.controlCanvis(); return; }
    if (accio && !e.altKey && !(k === 'y' && e.shiftKey)) { e.preventDefault(); accio(); return; }
    if (e.altKey && /^[1-6]$/.test(e.key)) { e.preventDefault(); ed.chain().focus().toggleHeading({ level: +e.key }).run(); }
    if (e.shiftKey && k === 'n') { e.preventDefault(); ed.chain().focus().setParagraph().run(); }
    if (k === '=' || k === '+') { e.preventDefault(); ORD.zoomMes(); }
    if (k === '-') { e.preventDefault(); ORD.zoomMenys(); }
    if (k === '0') { e.preventDefault(); ORD.zoom100(); }
  });
  $('area').addEventListener('wheel', (e) => { if (e.ctrlKey) { e.preventDefault(); posaZoom(S.zoom + (e.deltaY < 0 ? 0.1 : -0.1)); } }, { passive: false });

  // arrossegar fitxers (web i Android; a Windows ho fa el pont)
  window.addEventListener('dragover', (e) => { if (e.dataTransfer?.types?.includes('Files')) e.preventDefault(); });
  window.addEventListener('drop', async (e) => {
    const f = e.dataTransfer?.files?.[0]; if (!f) return;
    e.preventDefault();
    if (f.type.startsWith('image/')) { afegeixImatge(f); return; }
    await obreDades(new Uint8Array(await f.arrayBuffer()), { nom: f.name });
  });
  // enganxar imatges
  $('pagina').addEventListener('paste', (e) => {
    const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith('image/'));
    if (f && !e.clipboardData.getData('text/html')) { e.preventDefault(); afegeixImatge(f); }
  }, true);
  window.addEventListener('beforeunload', (e) => { if (S.modificat && !PL.ESC) { e.preventDefault(); e.returnValue = ''; } });
}

function connectaPlataforma() {
  if (PL.ESC) {
    PL.ESC.onObre((fitxers) => { const f = fitxers[0]; if (f) obreDades(new Uint8Array(f.dades), { nom: f.nom, cami: f.cami }); });
    PL.ESC.onArrossega?.((fitxers) => { const f = fitxers[0]; if (f) obreDades(new Uint8Array(f.dades), { nom: f.nom, cami: f.cami }); });
    PL.ESC.onVolTancar?.(async () => { if (await potDescartar()) { kvTreu('recupera').catch(() => {}); PL.ESC.tanca(); } });
    PL.ESC.llest();
  }
  if (PL.NATIU) {
    const App = window.Capacitor.Plugins.App, FS = window.Capacitor.Plugins.Filesystem;
    const obreUrl = async (url) => {
      if (!url || !/^(content|file):/.test(url)) return;
      try {
        const r = await FS.readFile({ path: url });
        const u8 = PL.deB64(r.data);
        let nom = decodeURIComponent(url.split('/').pop().split('?')[0]) || 'Document';
        if (!/\.[a-z0-9]{2,5}$/i.test(nom)) nom += '.docx';
        await obreDades(u8, { nom });
      } catch (e) { avis(T_("No s'ha pogut obrir el fitxer."), 4000); console.warn(e); }
    };
    App.addListener('appUrlOpen', (d) => obreUrl(d.url));
    App.getLaunchUrl().then((d) => obreUrl(d?.url)).catch(() => {});
    App.addListener('backButton', async () => {
      const d = document.querySelector('dialog[open]'); if (d) { d.close(); return; }
      if (!$('cerca').hidden) { tancaCerca(); return; }
      if (!$('fitxer').hidden) { tancaFitxer(); return; }
      if (await potDescartar()) App.exitApp();
    });
  }
  if ('launchQueue' in window) {
    window.launchQueue.setConsumer(async (p) => {
      const h = p.files?.[0]; if (!h) return;
      const f = await h.getFile();
      await obreDades(new Uint8Array(await f.arrayBuffer()), { nom: f.name, handle: h });
    });
  }
}

inicia().catch((e) => { console.error(e); document.body.insertAdjacentHTML('beforeend', `<p style="padding:20px">${esc(String(e))}</p>`); });
