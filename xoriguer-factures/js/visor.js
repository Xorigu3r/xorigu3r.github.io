// Vista prèvia d'un PDF dins de l'app (a Android el WebView no sap mostrar PDF): pàgines dibuixades amb pdf.js.
import { $, T_, esc } from './util.js';
import { motor, opcionsDoc } from './analisi.js';

let tasca = null;
const tanca = () => { if (tasca) { tasca.destroy().catch(() => {}); tasca = null; } };
export async function mostra(dades, titol) {
  const d = $('dlg-visor');
  $('visor-titol').textContent = titol || '';
  const cont = $('visor-pagines'); cont.innerHTML = `<p class="suau">${esc(T_('Carregant…'))}</p>`;
  if (!d.open) d.showModal();
  try {
    const lib = await motor();
    tanca();
    tasca = lib.getDocument(opcionsDoc(dades.slice()));
    const doc = await tasca.promise;
    cont.innerHTML = '';
    const ample = Math.min(860, cont.clientWidth || 600);
    const max = Math.min(doc.numPages, 20);
    for (let p = 1; p <= max; p++) {
      if (!d.open) break;
      const pg = await doc.getPage(p);
      const v1 = pg.getViewport({ scale: 1 });
      const esc2 = (ample / v1.width) * Math.min(2, window.devicePixelRatio || 1);
      const vp = pg.getViewport({ scale: esc2 });
      const c = document.createElement('canvas'); c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
      c.style.width = ample + 'px';
      cont.appendChild(c);
      await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    }
    if (doc.numPages > max) cont.insertAdjacentHTML('beforeend', `<p class="suau petit">${esc(T_('… i {n} pàgines més.', { n: doc.numPages - max }))}</p>`);
  } catch (e) {
    cont.innerHTML = `<p class="err">${esc(e?.name === 'PasswordException' ? T_('Aquest PDF està protegit amb contrasenya: no es pot veure aquí, però sí que es pot enviar.') : T_("No s'ha pogut mostrar aquest PDF."))}</p>`;
  }
}
export function lliga() {
  $('visor-tanca').onclick = () => $('dlg-visor').close();
  $('dlg-visor').addEventListener('close', () => { tanca(); $('visor-pagines').innerHTML = ''; });
}
