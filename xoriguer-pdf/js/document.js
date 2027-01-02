// Cicle de vida del document: obrir, recarregar després d'un canvi, desar i tancar.
import { E, emet } from './estat.js';
import { $, T_, avis, progres, dialeg, llegeix, nomSenseExt, esc } from './util.js';
import { carregaPdf, mostra, estatVista, renderitza, aturaVeu, surtPresentacio, tancaCerca, posaLlenguaDoc, destrueix } from './visor.js';
import { carrega, escriuAnotacions, desaDoc, xifra } from './escriptura.js';
import { desaPdf, desaRecent, ESC } from './plataforma.js';
import { guarda, buida, modificat, posaRecarrega, botons } from './historial.js';
import { tancaEditor, treuSeleccio } from './anotacions.js';

/** Obre un PDF. meta: {nom, cami, handle, nou} (nou = encara no existeix com a fitxer). */
// Si s'obren dos documents gairebé alhora (p. ex. Android recrea l'app amb el PDF antic i després li passa el nou),
// només val l'últim que s'ha demanat: els anteriors que acabin més tard es descarten.
let peticio = 0;
export async function obreDades(dades, meta = {}) {
  const meva = ++peticio;
  const gran = dades.length > 8 * 1024 * 1024;
  if (gran) progres.obre(T_('Obrint…'), meta.nom || '');
  let r;
  try { r = await carregaPdf(dades, meta.contrasenya); } catch (e) {
    progres.tanca();
    await dialeg({ titol: T_("No s'ha pogut obrir"), html: `<p>${T_('Aquest fitxer no sembla un PDF vàlid o està malmès.')}</p><p class="err">${esc(String(e?.message || e))}</p>` });
    return false;
  }
  progres.tanca();
  if (!r) return false;
  if (meva !== peticio) { destrueix(r.pdf); return false; }
  const id = r.pdf.fingerprints?.[0] || String(dades.length);
  // ja és obert en una pestanya: hi anem
  const ja = pestanyes.findIndex((t) => (t === pestanyes[actiu] ? E.doc : t.doc)?.id === id);
  if (ja >= 0) { destrueix(r.pdf); await activa(ja); return true; }
  surtDelDocument();
  guardaActual();
  pestanyes.push({});
  actiu = pestanyes.length - 1;
  E.doc = {
    nom: meta.nom || 'document.pdf', bytes: dades, original: dades, pdf: r.pdf, contrasenya: r.contrasenya,
    protegit: r.contrasenya ? { usuari: r.contrasenya, propietari: r.contrasenya } : null, protegitCanviat: false,
    cami: meta.cami, handle: meta.handle, modificat: false, id, versio: 1, formulari: false,
  };
  E.anots = []; E.seleccio = null; E.historial = []; E.refer = []; buida();
  vigilaFormulari(r.pdf);
  $('inici').hidden = true; $('visor').hidden = false;
  const rec = llegeix('pagines', {})[id];
  await mostra(r.pdf, rec ? { pagina: rec, escala: llegeix('zoom', 'auto') } : null);
  if (meta.nou) modificat(true); else modificat(false);
  actualitzaTitol();
  pintaPestanyes();
  emet('doc-obert');
  detectaLlengua(r.pdf);
  // recents (amb miniatura)
  try {
    const c = await renderitza(r.pdf, 0, { amplada: 80 });
    desaRecent({ id, nom: E.doc.nom, mida: dades.length, cami: meta.cami, dades: meta.cami ? undefined : dades, mini: c.toDataURL('image/jpeg', 0.7) });
  } catch { /* res */ }
  return true;
}

function vigilaFormulari(pdf) {
  pdf.annotationStorage.onSetModified = () => { if (E.doc) { E.doc.formulari = true; modificat(true); } };
}

async function detectaLlengua(pdf) {
  try {
    const m = await pdf.getMetadata();
    const l = m?.info?.Language || (await pdf.getMarkInfo?.())?.Lang;
    posaLlenguaDoc(typeof l === 'string' ? l : null);
  } catch { posaLlenguaDoc(null); }
}

/** Torna a mostrar el document amb bytes nous (operacions de pàgina, desfer...). */
export async function recarrega(bytes) {
  const vista = estatVista();
  const r = await carregaPdf(bytes, E.doc.contrasenya);
  if (!r) return;
  const vell = E.doc.pdf;
  E.doc.bytes = bytes; E.doc.pdf = r.pdf; E.doc.versio++; E.doc.formulari = false;
  vigilaFormulari(r.pdf);
  await mostra(r.pdf, vista);
  if (vell && vell !== r.pdf) setTimeout(() => destrueix(vell), 500);
  emet('doc-recarregat');
}
posaRecarrega(recarrega);

/** Bytes amb els valors dels formularis que s'han omplert. */
async function baseAmbFormulari() {
  if (E.doc.formulari && E.doc.pdf.annotationStorage.size > 0) {
    try { return await E.doc.pdf.saveDocument(); } catch (e) { console.warn('formulari', e); }
  }
  return E.doc.bytes;
}

/** Aplica una operació de pdf-lib al document (fn rep el PDFDocument). mapa: funció per refer les anotacions. */
export async function aplicaABytes(fn, { titol = T_('Aplicant els canvis…'), mapa } = {}) {
  tancaEditor();
  progres.obre(titol);
  try {
    const base = await baseAmbFormulari();
    const doc = await carrega(base, E.doc.contrasenya);
    const res = await fn(doc);
    if (res === false) { progres.tanca(); return false; }
    const nous = await desaDoc(doc);
    guarda();
    if (mapa) E.anots = mapa(E.anots);
    E.seleccio = null;
    await recarrega(nous);
    emet('anots');
    progres.tanca();
    return true;
  } catch (e) {
    progres.tanca();
    console.error(e);
    await dialeg({ titol: T_('Alguna cosa ha fallat'), html: `<p class="err">${esc(String(e?.message || e))}</p>` });
    return false;
  }
}

/** Bytes del document tal com es desarà: formularis + anotacions (+ contrasenya). */
export async function bytesFinals({ xifrat = true, aplana = false, anots = E.anots } = {}) {
  const base = await baseAmbFormulari();
  const visibles = anots.filter((a) => a.tipus !== 'tapa');
  const calPdfLib = visibles.length || aplana || E.doc.protegitCanviat || E.doc.bytes !== E.doc.original;
  if (!calPdfLib) return base;
  const doc = await carrega(base, E.doc.contrasenya);
  if (visibles.length) await escriuAnotacions(doc, visibles, { aplana });
  if (xifrat && E.doc.protegit) xifra(doc, E.doc.protegit);
  return desaDoc(doc);
}

export async function desaDocument(com = false) {
  if (!E.doc) return false;
  tancaEditor();
  if (E.anots.some((a) => a.tipus === 'tapa')) avis(T_('Les zones per tapar no es desen fins que no apliques la redacció (Eines).'), 5000);
  progres.obre(T_('Desant…'));
  let bytes;
  try { bytes = await bytesFinals(); } catch (e) {
    progres.tanca();
    await dialeg({ titol: T_("No s'ha pogut desar"), html: `<p class="err">${esc(String(e?.message || e))}</p>` });
    return false;
  }
  progres.tanca();
  let r;
  try { r = await desaPdf(bytes, E.doc.nom, { com: com || !(E.doc.cami || E.doc.handle), cami: E.doc.cami, handle: E.doc.handle }); } catch (e) {
    await dialeg({ titol: T_("No s'ha pogut desar"), html: `<p class="err">${esc(String(e?.message || e))}</p>` });
    return false;
  }
  if (!r) return false;
  E.doc.nom = r.nom || E.doc.nom; if (r.cami) E.doc.cami = r.cami; if (r.handle) E.doc.handle = r.handle;
  modificat(false); actualitzaTitol();
  avis(T_('Desat: {n}', { n: E.doc.nom }));
  desaRecent({ id: E.doc.id, nom: E.doc.nom, mida: bytes.length, cami: E.doc.cami, dades: E.doc.cami ? undefined : bytes });
  return true;
}

export function actualitzaTitol() {
  if (!E.doc) return;
  $('doc-nom').textContent = E.doc.nom;
  $('doc-nom').title = E.doc.cami || E.doc.nom;
  const est = $('doc-estat');
  const n = E.doc.pdf.numPages;
  est.textContent = E.doc.modificat ? T_('● Canvis sense desar') : T_('{n} pàgines', { n }) + (E.doc.protegit ? ' · 🔒' : '');
  est.classList.toggle('modificat', !!E.doc.modificat);
  document.title = (E.doc.modificat ? '● ' : '') + nomSenseExt(E.doc.nom) + ' — Xoriguer PDF';
  ESC?.posaModificat?.(algunModificat());
  pintaPestanyes();
}

/** Pregunta què fer amb els canvis. Retorna true si es pot continuar. */
export async function potDescartar() {
  const v = await dialeg({
    titol: T_('Hi ha canvis sense desar'),
    html: `<p>${T_('Vols desar els canvis de «{n}» abans de continuar?', { n: esc(E.doc.nom) })}</p>`,
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('No desis'), valor: 'no', perill: true }, { text: T_('Desa'), valor: 'desa', primari: true }],
  });
  if (v === 'desa') return desaDocument();
  return v === 'no';
}

function desaPagina(doc, pagina) {
  try {
    const p = llegeix('pagines', {}); p[doc.id] = pagina;
    const claus = Object.keys(p); if (claus.length > 200) delete p[claus[0]];
    localStorage.setItem('xp.pagines', JSON.stringify(p));
  } catch { /* res */ }
}
/** Atura el que depèn del document que es veu (editor, veu, presentació, cerca). */
function surtDelDocument() {
  if (!E.doc) return;
  tancaEditor(); treuSeleccio(false); aturaVeu(); surtPresentacio(); tancaCerca();
}

// ---------- pestanyes: diversos documents oberts ----------
// Cada pestanya guarda {doc, anots, historial, refer, vista}. La que es veu viu a E.* (E.doc, E.anots...).
export const pestanyes = [];
let actiu = -1;
function guardaActual() {
  if (actiu < 0 || !E.doc || !pestanyes[actiu]) return;
  Object.assign(pestanyes[actiu], { doc: E.doc, anots: E.anots, historial: E.historial, refer: E.refer, vista: estatVista() });
}
const docDe = (i) => (i === actiu ? E.doc : pestanyes[i]?.doc);
export const algunModificat = () => pestanyes.some((_, i) => docDe(i)?.modificat);

/** Passa a la pestanya i. */
export async function activa(i) {
  if (i === actiu || !pestanyes[i]) return;
  surtDelDocument();
  guardaActual();
  if (E.doc) desaPagina(E.doc, E.viewer.currentPageNumber);
  actiu = i;
  const t = pestanyes[i];
  E.doc = t.doc; E.anots = t.anots; E.historial = t.historial; E.refer = t.refer; E.seleccio = null;
  $('inici').hidden = true; $('visor').hidden = false;
  await mostra(E.doc.pdf, t.vista);
  botons();
  actualitzaTitol();
  detectaLlengua(E.doc.pdf);
  emet('doc-canviat');
}

export function pintaPestanyes() {
  const barra = $('pestanyes-docs'); if (!barra) return;
  barra.hidden = !pestanyes.length;
  const llista = barra.querySelector('.pd-llista'); llista.innerHTML = '';
  pestanyes.forEach((_, i) => {
    const d = docDe(i); if (!d) return;
    const b = document.createElement('div');
    b.className = 'pd' + (i === actiu ? ' activa' : '') + (d.modificat ? ' modificada' : '');
    b.title = d.cami || d.nom;
    const nom = document.createElement('button'); nom.type = 'button'; nom.className = 'pd-nom';
    nom.textContent = (d.modificat ? '● ' : '') + nomSenseExt(d.nom);
    nom.onclick = () => activa(i);
    const x = document.createElement('button'); x.type = 'button'; x.className = 'pd-tanca';
    x.title = T_('Tanca'); x.setAttribute('aria-label', T_('Tanca') + ' ' + d.nom);
    x.innerHTML = '<svg class="ic"><use href="#i-tanca"/></svg>';
    x.onclick = async (e) => { e.stopPropagation(); await tancaDocument(i); };
    b.append(nom, x);
    llista.appendChild(b);
    if (i === actiu) requestAnimationFrame(() => b.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
  });
}

/** Tanca la pestanya i (per defecte, la que es veu). Retorna false si l'usuari cancel·la. */
export async function tancaDocument(i = actiu) {
  if (i < 0 || !pestanyes[i]) return true;
  if (i !== actiu) await activa(i);
  if (E.doc?.modificat && !(await potDescartar())) return false;
  surtDelDocument();
  desaPagina(E.doc, E.viewer.currentPageNumber);
  const vell = E.doc.pdf;
  pestanyes.splice(actiu, 1);
  const seguent = Math.min(actiu, pestanyes.length - 1);
  actiu = -1; E.doc = null; E.anots = [];
  setTimeout(() => destrueix(vell), 300);
  if (seguent >= 0) { await activa(seguent); pintaPestanyes(); return true; }
  E.viewer.setDocument(null); E.linkService.setDocument(null);
  buida();
  $('visor').hidden = true; $('inici').hidden = false;
  document.title = 'Xoriguer PDF';
  ESC?.posaModificat?.(false);
  pintaPestanyes();
  emet('doc-tancat');
  return true;
}

/** En tancar l'app: pregunta per cada document amb canvis. false = cancel·lat. */
export async function potTancarTot() {
  for (let i = 0; i < pestanyes.length; i++) {
    if (!docDe(i)?.modificat) continue;
    await activa(i);
    if (!(await potDescartar())) return false;
  }
  return true;
}

export function recordaPagina() {
  guardaActual();
  pestanyes.forEach((t, i) => { const d = docDe(i); const pg = i === actiu ? E.viewer.currentPageNumber : t.vista?.pagina; if (d && pg) desaPagina(d, pg); });
}
