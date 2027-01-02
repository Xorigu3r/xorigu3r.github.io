// Vista prèvia d'un PDF dins de l'app (a Android el WebView no sap mostrar PDF): pàgines dibuixades amb pdf.js.
import { $, T_, esc } from './util.js';

const BASE = new URL('../vendor/pdfjs/', import.meta.url).href;
let pdfjs = null;
async function motor() {
  if (!pdfjs) {
    pdfjs = await import('../vendor/pdfjs/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = BASE + 'pdf.worker.min.mjs';
  }
  return pdfjs;
}
let tasca = null; let enDesa = null;
const tanca = () => { if (tasca) { tasca.destroy().catch(() => {}); tasca = null; } };

/** Mostra el PDF. desa(): funció opcional per al botó de desar. */
export async function mostra(dades, titol, desa = null) {
  const d = $('dlg-visor');
  $('visor-titol').textContent = titol || '';
  enDesa = desa; $('visor-desa').hidden = !desa;
  const cont = $('visor-pagines'); cont.innerHTML = `<p class="suau">${esc(T_('Carregant…'))}</p>`;
  if (!d.open) d.showModal();
  try {
    const lib = await motor();
    tanca();
    tasca = lib.getDocument({ data: dades.slice(), standardFontDataUrl: BASE + 'standard_fonts/', isEvalSupported: false, verbosity: 0 });
    const doc = await tasca.promise;
    cont.innerHTML = '';
    const ample = Math.min(860, (cont.clientWidth || 600));
    for (let p = 1; p <= Math.min(doc.numPages, 30); p++) {
      const pag = await doc.getPage(p);
      const v1 = pag.getViewport({ scale: 1 });
      const esc2 = (ample / v1.width) * Math.min(2, window.devicePixelRatio || 1);
      const vp = pag.getViewport({ scale: esc2 });
      const c = document.createElement('canvas');
      c.width = Math.round(vp.width); c.height = Math.round(vp.height);
      c.style.width = ample + 'px';
      cont.appendChild(c);
      await pag.render({ canvasContext: c.getContext('2d'), viewport: vp, canvas: c }).promise;
    }
  } catch (e) {
    console.warn(e);
    cont.innerHTML = `<p class="err">${esc(T_("No s'ha pogut mostrar el PDF."))}</p>`;
  }
}
/** Text de la primera pàgina d'un PDF: [{x, y, s}] (per llegir les factures de l'app antiga). */
export async function textPrimeraPagina(dades) {
  const lib = await motor();
  const t = lib.getDocument({ data: dades.slice(), standardFontDataUrl: BASE + 'standard_fonts/', isEvalSupported: false, verbosity: 0 });
  try {
    const doc = await t.promise;
    const tc = await (await doc.getPage(1)).getTextContent();
    return tc.items.map((i) => ({ x: i.transform[4], y: i.transform[5], s: i.str }));
  } finally { t.destroy().catch(() => {}); }
}
export function lliga() {
  $('visor-tanca').onclick = () => $('dlg-visor').close();
  $('visor-desa').onclick = () => enDesa?.();
  $('dlg-visor').addEventListener('close', tanca);
}
