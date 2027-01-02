// Estat compartit entre els mòduls.
export const E = {
  pdfjs: null,          // mòdul pdf.js
  viewerMod: null,      // mòdul pdf_viewer
  viewer: null,         // PDFViewer
  eventBus: null,
  linkService: null,
  findController: null,
  doc: null,            // { nom, bytes, pdf, contrasenya, protegit, cami, handle, modificat, id, versio }
  anots: [],            // anotacions pròpies (vegeu anotacions.js)
  mode: 'llegeix',
  eina: 'selecciona-text',
  seleccio: null,       // id de l'anotació triada
  historial: [], refer: [],
  tema: 'normal',
  ajustos: {},
};

/** Avisos entre mòduls sense dependències circulars */
const oients = {};
export function on(ev, fn) { (oients[ev] ||= []).push(fn); }
export function emet(ev, ...a) { for (const f of oients[ev] || []) { try { f(...a); } catch (e) { console.error(ev, e); } } }
