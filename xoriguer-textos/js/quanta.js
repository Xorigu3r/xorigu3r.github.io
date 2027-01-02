// Xoriguer Textos · pestanya «Quant a»: versió, novetats, llicències, dreceres i actualitzacions.
// Actualitzacions: Android → XActualitza (xoriguer-actualitza.js, també mira sol en obrir l'app);
// Windows → window.xoriguerEscriptori.busca (Tauri, també mira sol en obrir el programa);
// web → aquí mateix: versio.json de xoriguer.dev (o del mirall de GitHub) en obrir i cada hora.
import { T_, idioma } from './i18n.js';
import { $, avis, esc } from './util.js';
import * as PL from './plataforma.js';

const APP = 'textos';
const URLS = [`https://xoriguer.dev/versions/${APP}/versio.json`, `https://xorigu3r.github.io/versions/${APP}/versio.json`];
const WEB = 'https://xoriguer.dev/xoriguer-textos/';

let C = null; // { VERSIO, obreDialeg, abansDeRecarregar }
export function iniciaQuantA(ctx) {
  C = ctx;
  const v = $('versioQuantA');
  if (v) v.textContent = C.VERSIO;
  // a la web, cap app nativa ho fa: es mira en obrir i cada hora
  if (PL.PLATAFORMA === 'web' && !/^(localhost|127\.)/.test(location.hostname)) {
    setTimeout(() => cerca(false), 8000);
    setInterval(() => cerca(false), 3600 * 1000);
  }
}

const nombres = (v) => String(v || '0').split(/[.-]/).map((x) => parseInt(x, 10) || 0);
export function mesNova(a, b) {
  const x = nombres(a), y = nombres(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0; }
  return false;
}

async function versioJson() {
  for (const u of URLS) {
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 8000);
      const r = await fetch(u + '?t=' + Date.now(), { cache: 'no-store', signal: ctl.signal });
      clearTimeout(t);
      if (r.ok) return await r.json();
    } catch { /* el següent */ }
  }
  return null;
}

function textMillores(j) {
  const m = j?.millores;
  if (!m) return '';
  const x = m[idioma] || m.ca || '';
  return Array.isArray(x) ? x.join(' ') : x;
}

let mirant = false;
/** Busca una versió nova. manual = l'ha demanat l'usuari (llavors diu també quan no n'hi ha) */
export async function cerca(manual = true) {
  if (mirant) return;
  mirant = true;
  try {
    if (window.XActualitza && PL.PLATAFORMA === 'android') { if (await window.XActualitza.comprova(manual)) return; }
    if (window.xoriguerEscriptori?.busca) { window.xoriguerEscriptori.busca(idioma); return; }
    if (manual) avis(T_('Buscant actualitzacions…'), 2000);
    const j = await versioJson();
    if (!j) { if (manual) avis(T_("No s'ha pogut comprovar. Tens connexió a Internet?"), 4000); return; }
    const nova = j.web || j.versio;
    if (!mesNova(nova, C.VERSIO)) { if (manual) avis(T_('Ja tens la darrera versió ({0}).', C.VERSIO), 3500); return; }
    if ($('dlg').open) return; // no es tapa un altre diàleg
    const mill = textMillores(j);
    const f = $('dlgForm');
    f.innerHTML = `<h3>${esc(T_('Hi ha una actualització'))}</h3>
      <p>${esc(T_('Hi ha la versió {0} (tu tens la {1}).', nova, C.VERSIO))} ${esc(T_("Només cal tornar a carregar la pàgina; el document no es perd."))}</p>
      ${mill ? `<h4 class="qa-sub">${esc(T_('Què hi ha de nou'))}</h4><p class="qa-nou">${esc(mill)}</p>` : ''}
      <div class="botons"><button value="">${esc(T_('Més tard'))}</button><button value="ok" class="principal">${esc(T_('Actualitza ara'))}</button></div>`;
    if ((await C.obreDialeg()) === 'ok') {
      await C.abansDeRecarregar?.();
      location.reload();
    }
  } finally { mirant = false; }
}

export function obreWeb(url = WEB) {
  if (PL.ESC?.obreExtern) PL.ESC.obreExtern(url);
  else window.open(url, '_blank', 'noopener');
}

const PLATAFORMES = { web: 'Web', windows: 'Windows', android: 'Android', ios: 'iOS', linux: 'Linux', macos: 'macOS' };

export async function dialegQuantA() {
  const f = $('dlgForm');
  f.innerHTML = `<div class="qa-cap"><img src="icons/icon-192.png" alt=""><div><h3>Xoriguer Textos</h3>
      <p>${esc(T_('Versió {0}', C.VERSIO))} · ${esc(PLATAFORMES[PL.PLATAFORMA] || PL.PLATAFORMA)}</p></div></div>
    <p>${esc(T_('Processador de textes gratuït, sense publicitat i sense comptes. Obre i desa Word, OpenDocument, RTF, Markdown i text. Tot es fa al teu dispositiu.'))}</p>
    <h4 class="qa-sub">${esc(T_('Llicències'))}</h4>
    <p class="qa-petit">${esc(T_('Diccionaris: Softcatalà (català) i RLA-ES (castellà), amb llicència LGPL.'))}<br>${esc(T_('Editor: TipTap i ProseMirror (llicència MIT).'))}</p>
    <p class="qa-petit">© ${new Date().getFullYear()} Xoriguer · <a href="${WEB}" data-extern>xoriguer.dev</a></p>
    <div class="botons"><button value="novetats">${esc(T_('Novetats'))}</button><button value="cerca">${esc(T_('Cerca actualitzacions'))}</button><button value="ok" class="principal">${esc(T_("D'acord"))}</button></div>`;
  f.querySelector('.qa-cap img').addEventListener('error', (e) => e.target.remove());
  f.querySelector('[data-extern]').addEventListener('click', (e) => { e.preventDefault(); obreWeb(); });
  const r = await C.obreDialeg();
  if (r === 'cerca') cerca(true);
  else if (r === 'novetats') novetats();
}

export async function novetats() {
  avis(T_('Buscant…'), 1500);
  const j = await versioJson();
  const f = $('dlgForm');
  const mill = textMillores(j);
  const nova = j && (j.web || j.versio);
  f.innerHTML = `<h3>${esc(T_('Novetats'))}</h3>
    ${!j ? `<p>${esc(T_("No s'ha pogut comprovar. Tens connexió a Internet?"))}</p>`
      : `<p><b>${esc(T_('Versió {0}', nova))}</b>${mesNova(nova, C.VERSIO) ? ' · ' + esc(T_('Hi ha la versió {0} (tu tens la {1}).', nova, C.VERSIO)) : ''}</p><p class="qa-nou">${esc(mill || '—')}</p>`}
    <div class="botons">${j && mesNova(nova, C.VERSIO) ? `<button value="cerca">${esc(T_('Actualitza ara'))}</button>` : ''}<button value="ok" class="principal">${esc(T_("D'acord"))}</button></div>`;
  if ((await C.obreDialeg()) === 'cerca') cerca(true);
}

const DRECERES = [
  ['Ctrl+N', 'Document nou'], ['Ctrl+O', 'Obre'], ['Ctrl+S', 'Desa'], ['Ctrl+Maj+S', 'Desa com a…'], ['Ctrl+P', 'Imprimeix'],
  ['Ctrl+Z / Ctrl+Y', 'Desfés / Refés'], ['Ctrl+F', 'Cerca'], ['Ctrl+H', 'Substitueix'],
  ['Ctrl+B / Ctrl+I / Ctrl+U', 'Negreta / Cursiva / Subratllat'], ['Maj+F3', 'Majúscules i minúscules'],
  ['Ctrl+Alt+1…6', 'Títol 1…6'], ['Ctrl+L / Ctrl+E / Ctrl+R / Ctrl+J', 'Alinea a l\'esquerra / centra / a la dreta / justifica'], ['Ctrl+1 / Ctrl+2 / Ctrl+5', 'Interlineat senzill / doble / 1,5'], ['Ctrl+M / Ctrl+Maj+M', 'Augmenta / redueix el sagnat'],
  ['Ctrl+Enter', 'Salt de pàgina'], ['Ctrl+K', 'Enllaç'], ['/', 'Menú per inserir (a l\'inici d\'una línia)'],
  ['F7', 'Ortografia i gramàtica'], ['Ctrl+Alt+M', 'Comentari nou'], ['Ctrl+Alt+F / Ctrl+Alt+D', 'Nota al peu / al final'], ['Ctrl+Maj+E', 'Control de canvis'],
  ['F11', 'Mode enfocament'], ['Esc', 'Surt del mode enfocament o lectura'],
];
export async function dreceres() {
  const f = $('dlgForm');
  f.innerHTML = `<h3>${esc(T_('Dreceres de teclat'))}</h3><table class="dreceres">${DRECERES.map(([k, t]) => `<tr><td><kbd>${esc(k)}</kbd></td><td>${esc(T_(t))}</td></tr>`).join('')}</table>
    <div class="botons"><button value="ok" class="principal">${esc(T_("D'acord"))}</button></div>`;
  await C.obreDialeg();
}
