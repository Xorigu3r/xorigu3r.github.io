// Xoriguer Arxius — avisos, diàlegs, full d'accions i progrés de les operacions llargues.
import { T_, $, esc, mida, nombre, vibra } from './util.js';
import { fs, onProgres, NATIU } from './fs.js';

let tAvis = 0;
export function avis(text, ms = 2600) {
  const a = $('avis'); a.textContent = text; a.hidden = false;
  clearTimeout(tAvis); tAvis = setTimeout(() => { a.hidden = true; }, ms);
}

export const obert = { dialeg: null, fulla: null, ocupat: false };

/** dialeg({titol, html, botons:[{text, valor, classe}], enObrir(cos, acaba)}) → valor del botó (null si es tanca) */
export function dialeg({ titol, html, botons = [], enObrir }) {
  return new Promise((resol) => {
    $('dialeg-titol').textContent = titol || '';
    $('dialeg-cos').innerHTML = html || '';
    const peu = $('dialeg-peu'); peu.innerHTML = '';
    const acaba = (v) => { $('dialeg').hidden = true; obert.dialeg = null; resol(v); };
    for (const b of botons) {
      const el = document.createElement('button'); el.type = 'button';
      el.className = b.classe || ''; el.innerHTML = b.html || esc(b.text);
      el.onclick = () => { const v = typeof b.valor === 'function' ? b.valor() : b.valor; if (v !== undefined) acaba(v); };
      peu.appendChild(el);
    }
    $('dialeg-tanca').onclick = () => acaba(null);
    $('dialeg').onclick = (e) => { if (e.target === $('dialeg')) acaba(null); };
    obert.dialeg = () => acaba(null);
    $('dialeg').hidden = false;
    enObrir?.($('dialeg-cos'), acaba);
  });
}

export function confirma(titol, text, ok, perill = false) {
  return dialeg({ titol, html: `<p>${text}</p>`, botons: [
    { text: T_('Cancel·la'), valor: false, classe: 'discret' },
    { text: ok, valor: true, classe: perill ? 'perill' : 'primari' }] });
}

/** Demana un text. selecciona: fins on se selecciona (sense l'extensió). tipus: 'password' per a contrasenyes */
export function pregunta(titol, valor = '', { selecciona, ok = T_("D'acord"), etiqueta = '', tipus = 'text', text = '' } = {}) {
  let inp;
  const pw = tipus === 'password';
  return dialeg({
    titol,
    html: `${text ? `<p>${text}</p>` : ''}<label class="camp">${etiqueta ? `<span>${esc(etiqueta)}</span>` : ''}<input type="${pw ? 'password' : 'text'}" id="preg" autocomplete="off" spellcheck="false" value="${esc(valor)}"></label>
      ${pw ? `<label class="opcio petit"><span>${esc(T_('Mostra-la'))}</span><input type="checkbox" id="preg-mostra"></label>` : ''}`,
    botons: [{ text: T_('Cancel·la'), valor: null, classe: 'discret' }, { text: ok, valor: () => inp.value.trim(), classe: 'primari' }],
    enObrir: (cos, acaba) => {
      inp = cos.querySelector('#preg');
      setTimeout(() => { inp.focus(); if (!pw) inp.setSelectionRange(0, selecciona ?? inp.value.length); }, 60);
      inp.onkeydown = (e) => { if (e.key === 'Enter') acaba(inp.value.trim()); };
      const m = cos.querySelector('#preg-mostra'); if (m) m.onchange = () => { inp.type = m.checked ? 'text' : 'password'; };
    },
  });
}

/** Full d'accions de baix. opcions: [{id, text, ic, perill, marcat}] o '-' (separador) */
export function fulla(cap, opcions) {
  return new Promise((resol) => {
    $('fulla-cap').textContent = cap || '';
    const ops = $('fulla-ops'); ops.innerHTML = '';
    const acaba = (v) => { $('fulla').hidden = true; obert.fulla = null; resol(v); };
    for (const o of opcions) {
      if (!o) continue;
      if (o === '-') { if (ops.lastElementChild && ops.lastElementChild.tagName !== 'HR') ops.appendChild(document.createElement('hr')); continue; }
      const b = document.createElement('button'); b.type = 'button'; b.className = o.perill ? 'perill' : '';
      b.innerHTML = `<svg class="ic"><use href="#i-${o.ic || 'endavant'}"/></svg><span>${esc(o.text)}</span>${o.marcat ? '<svg class="ic marcat"><use href="#i-ok"/></svg>' : ''}`;
      b.onclick = () => acaba(o.id);
      ops.appendChild(b);
    }
    if (ops.lastElementChild?.tagName === 'HR') ops.lastElementChild.remove();
    $('fulla').onclick = (e) => { if (e.target === $('fulla')) acaba(null); };
    obert.fulla = () => acaba(null);
    $('fulla').hidden = false;
  });
}

const PER_COMPTE = new Set(['paperera', 'esborra', 'analitza', 'duplicats', 'neteja']);
let notifDemanat = (() => { try { return localStorage.getItem('xarxius-notif') === '1'; } catch { return false; } })();
export async function ambProgres(titol, fn, { cancelable = true } = {}) {
  // la primera vegada: permís per mostrar el progrés a la notificació (Android 13+), si deixes l'app mentre treballa
  if (NATIU && !notifDemanat) {
    notifDemanat = true;
    try { localStorage.setItem('xarxius-notif', '1'); } catch { /* res */ }
    try { await fs.demanaNotificacions(); } catch { /* res */ }
  }
  obert.ocupat = true;
  const pr = $('progres'); let mostrat = false;
  $('pr-titol').textContent = titol; $('pr-nom').textContent = ''; $('pr-xifres').textContent = '';
  $('pr-ple').style.width = '0'; $('pr-ple').parentElement.classList.add('indef');
  $('pr-cancela').hidden = !cancelable;
  $('pr-cancela').onclick = () => { fs.cancela(); $('pr-titol').textContent = T_('Cancel·lant…'); };
  const t = setTimeout(() => { pr.hidden = false; mostrat = true; }, 250);
  const treu = onProgres((p) => {
    $('pr-nom').textContent = p.nom || '';
    if (p.total > 0) {
      $('pr-ple').parentElement.classList.remove('indef');
      $('pr-ple').style.width = Math.min(100, (100 * p.fet) / p.total).toFixed(1) + '%';
      $('pr-xifres').textContent = PER_COMPTE.has(p.op) ? `${nombre(p.fet)} / ${nombre(p.total)}` : T_('{a} de {b}', { a: mida(p.fet), b: mida(p.total) });
    }
  });
  $('pr-nota').hidden = !NATIU;
  try { return await fn(); } finally {
    clearTimeout(t); treu(); pr.hidden = true; obert.ocupat = false;
    if (mostrat) vibra(12);
  }
}

export function textError(e) {
  const c = e?.code || '';
  const m = {
    JA_EXISTEIX: T_('Ja hi ha un element amb aquest nom.'),
    NO_EXISTEIX: T_('Aquest element ja no existeix.'),
    DINS: T_("No es pot copiar ni moure una carpeta dins d'ella mateixa."),
    CAP_APP: T_("No hi ha cap app al mòbil que pugui obrir aquest tipus d'arxiu."),
    SENSE_PERMIS: T_("Android no deixa entrar en aquesta carpeta."),
    NO_CARPETA: T_('No és una carpeta.'),
    ZIP: T_("No s'ha pogut llegir l'arxiu comprimit: potser està fet malbé."),
    RAR5: T_('Aquest RAR és de la versió 5 i encara no es pot obrir aquí. Obre’l amb una altra app o demana’l en ZIP.'),
    RAR_XIFRAT: T_('Aquest RAR té contrasenya i no es pot obrir aquí. Obre’l amb una altra app.'),
    DEMO: T_("A la demostració no es poden obrir arxius amb altres apps."),
    BUIT: T_('Les carpetes no es poden compartir: comprimeix-les en un ZIP primer.'),
    SENSE_WIFI: T_('El mòbil no està connectat a cap wifi.'),
    TANCADA: T_('La carpeta segura està tancada.'),
    SENSE_EMPREMTA: T_("Aquest mòbil no té l'empremta configurada."),
    EMPREMTA_INVALIDA: T_("Les empremtes del mòbil han canviat: obre-la amb el PIN i torna a activar l'empremta."),
  }[c];
  return m || T_("No s'ha pogut fer: {e}", { e: e?.message || e });
}
export const error = (e) => dialeg({ titol: T_('Alguna cosa no ha anat bé'), html: `<p>${esc(textError(e))}</p>`, botons: [{ text: T_("D'acord"), valor: 1, classe: 'primari' }] });
