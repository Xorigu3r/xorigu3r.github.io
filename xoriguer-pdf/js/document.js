// Cicle de vida del document: obrir, recarregar després d'un canvi, desar i tancar.
import { E, emet } from './estat.js';
import { $, T_, avis, progres, dialeg, llegeix, nomSenseExt } from './util.js';
import { carregaPdf, mostra, estatVista, renderitza, aturaVeu, surtPresentacio, tancaCerca, posaLlenguaDoc, destrueix } from './visor.js';
import { carrega, escriuAnotacions, desaDoc, xifra } from './escriptura.js';
import { desaPdf, desaRecent, ESC } from './plataforma.js';
import { guarda, buida, modificat, posaRecarrega } from './historial.js';
import { tancaEditor, treuSeleccio } from './anotacions.js';

/** Obre un PDF. meta: {nom, cami, handle, nou} (nou = encara no existeix com a fitxer). */
// Si s'obren dos documents gairebé alhora (p. ex. Android recrea l'app amb el PDF antic i després li passa el nou),
// només val l'últim que s'ha demanat: els anteriors que acabin més tard es descarten.
let peticio = 0;
export async function obreDades(dades, meta = {}) {
  const meva = ++peticio;
  if (E.doc?.modificat && !(await potDescartar())) return false;
  if (meva !== peticio) return false;
  const gran = dades.length > 8 * 1024 * 1024;
  if (gran) progres.obre(T_('Obrint…'), meta.nom || '');
  let r;
  try { r = await carregaPdf(dades, meta.contrasenya); } catch (e) {
    progres.tanca();
    await dialeg({ titol: T_("No s'ha pogut obrir"), html: `<p>${T_('Aquest fitxer no sembla un PDF vàlid o està malmès.')}</p><p class="err">${String(e?.message || e)}</p>` });
    return false;
  }
  progres.tanca();
  if (!r) return false;
  if (meva !== peticio) { destrueix(r.pdf); return false; }
  tancaIntern();
  const id = r.pdf.fingerprints?.[0] || String(dades.length);
  E.doc = {
    nom: meta.nom || 'document.pdf', bytes: dades, original: dades, pdf: r.pdf, contrasenya: r.contrasenya,
    protegit: r.contrasenya ? { usuari: r.contrasenya, propietari: r.contrasenya } : null, protegitCanviat: false,
    cami: meta.cami, handle: meta.handle, modificat: false, id, versio: 1, formulari: false,
  };
  E.anots = []; E.seleccio = null; buida();
  vigilaFormulari(r.pdf);
  $('inici').hidden = true; $('visor').hidden = false;
  const rec = llegeix('pagines', {})[id];
  await mostra(r.pdf, rec ? { pagina: rec, escala: llegeix('zoom', 'auto') } : null);
  if (meta.nou) modificat(true); else modificat(false);
  actualitzaTitol();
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
  E.doc.bytes = bytes; E.doc.pdf = r.pdf; E.doc.versio++; E.doc.formulari = false;
  vigilaFormulari(r.pdf);
  await mostra(r.pdf, vista);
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
    await dialeg({ titol: T_('Alguna cosa ha fallat'), html: `<p class="err">${String(e?.message || e)}</p>` });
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
    await dialeg({ titol: T_("No s'ha pogut desar"), html: `<p class="err">${String(e?.message || e)}</p>` });
    return false;
  }
  progres.tanca();
  let r;
  try { r = await desaPdf(bytes, E.doc.nom, { com: com || !(E.doc.cami || E.doc.handle), cami: E.doc.cami, handle: E.doc.handle }); } catch (e) {
    await dialeg({ titol: T_("No s'ha pogut desar"), html: `<p class="err">${String(e?.message || e)}</p>` });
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
  ESC?.posaModificat?.(!!E.doc.modificat);
}

/** Pregunta què fer amb els canvis. Retorna true si es pot continuar. */
export async function potDescartar() {
  const v = await dialeg({
    titol: T_('Hi ha canvis sense desar'),
    html: `<p>${T_('Vols desar els canvis de «{n}» abans de continuar?', { n: E.doc.nom })}</p>`,
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('No desis'), valor: 'no', perill: true }, { text: T_('Desa'), valor: 'desa', primari: true }],
  });
  if (v === 'desa') return desaDocument();
  return v === 'no';
}

function tancaIntern() {
  if (!E.doc) return;
  tancaEditor(); treuSeleccio(false); aturaVeu(); surtPresentacio(); tancaCerca();
  try {
    const p = llegeix('pagines', {}); p[E.doc.id] = E.viewer.currentPageNumber;
    const claus = Object.keys(p); if (claus.length > 200) delete p[claus[0]];
    localStorage.setItem('xp.pagines', JSON.stringify(p));
  } catch { /* res */ }
  const vell = E.doc.pdf;
  E.doc = null; E.anots = [];
  E.viewer.setDocument(null); E.linkService.setDocument(null);
  setTimeout(() => destrueix(vell), 300);
}
export async function tancaDocument() {
  if (E.doc?.modificat && !(await potDescartar())) return false;
  tancaIntern();
  buida();
  $('visor').hidden = true; $('inici').hidden = false;
  document.title = 'Xoriguer PDF';
  ESC?.posaModificat?.(false);
  emet('doc-tancat');
  return true;
}
export function recordaPagina() {
  if (!E.doc) return;
  const p = llegeix('pagines', {}); p[E.doc.id] = E.viewer.currentPageNumber;
  try { localStorage.setItem('xp.pagines', JSON.stringify(p)); } catch { /* res */ }
}
