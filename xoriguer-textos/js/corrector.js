// Xoriguer Textos · corrector ortogràfic a la pantalla: subratllat, menú de suggeriments, diàleg «Ortografia»
// i idioma del document. Català i castellà amb diccionaris propis (sense connexió); francès i anglès, el del sistema.
import { revisaOrtografia, errorsRevisio } from '../vendor/editor.js';
import { T_, idioma } from './i18n.js';
import { $, avis, esc } from './util.js';
import * as ORT from './ortografia.js';
import * as GR from './gramatica.js';

let C = null; // { ed, S, obreDialeg }
let dicc = null, llengua = null;

export const IDIOMES_DOC = { ca: 'Català', es: 'Español', fr: 'Français', en: 'English' };
const actiu = () => localStorage.getItem('xt.ort') !== '0';
const gramActiva = () => localStorage.getItem('xt.gram') !== '0';
const estilActiu = () => localStorage.getItem('xt.estil') !== '0';
export const idiomaDoc = () => llengua || C?.S.xt.idioma || (idioma in IDIOMES_DOC ? idioma : 'ca');

export function iniciaCorrector(ctx) {
  C = ctx;
  connecta();
  aplica();
}

/** Mira si el text és més català o més castellà (només si l'usuari no ha triat l'idioma del document) */
async function detecta() {
  const text = C.ed.state.doc.textBetween(0, Math.min(C.ed.state.doc.content.size, 20000), ' ', ' ');
  const ws = (text.match(/[\p{L}]{3,}/gu) || []).slice(0, 400);
  if (ws.length < 8) return null;
  const [ca, es] = await Promise.all([ORT.carrega('ca'), ORT.carrega('es')]);
  if (!ca || !es) return null;
  let a = 0, b = 0;
  for (const w of ws) { if (ORT.comprova(ca, w, 'ca')) a++; if (ORT.comprova(es, w, 'es')) b++; }
  if (Math.max(a, b) < ws.length * 0.5 || Math.abs(a - b) < ws.length * 0.05) return null;
  return a > b ? 'ca' : 'es';
}

/** Torna a posar el corrector segons l'idioma del document i l'ajust */
let aplicat = null;
export async function aplica(detectar = false) {
  const { ed, S } = C;
  if (detectar && !S.xt.idioma) {
    const nou = await detecta();
    if (nou) llengua = nou;
  }
  const lang = idiomaDoc();
  const clau = lang + (actiu() ? 1 : 0) + (gramActiva() ? 1 : 0) + (estilActiu() ? 1 : 0);
  if (detectar && clau === aplicat) return;
  aplicat = clau;
  const propi = actiu() && ORT.teDiccionari(lang);
  const dom = ed.view.dom;
  dom.setAttribute('lang', lang);
  dom.setAttribute('spellcheck', actiu() && !propi ? 'true' : 'false');
  const sel = $('idiomaDoc');
  if (sel) sel.value = lang;
  dicc = propi ? await ORT.carrega(lang) : null;
  if (propi && !dicc) avis(T_("No s'ha pogut carregar el diccionari."), 3000);
  ed.storage.ortografia.comprova = dicc ? (w) => ORT.comprova(dicc, w, lang) : null;
  const estil = estilActiu();
  ed.storage.ortografia.gramatica = gramActiva() ? (t) => GR.revisa(t, lang, { estil }) : null;
  revisaOrtografia(ed);
  aplicaAutocorreccio();
}

// ───────────── autocorrecció ─────────────
const REGLES = {
  ca: { qeu: 'que', peró: 'però', tmb: 'també' },
  es: { qeu: 'que', tmb: 'también', xq: 'porque' },
  fr: { deja: 'déjà', etre: 'être', apres: 'après', voila: 'voilà', meme: 'même', grace: 'grâce', ete: 'été', qeu: 'que' },
  en: { teh: 'the', adn: 'and', recieve: 'receive', dont: "don't", didnt: "didn't", doesnt: "doesn't", isnt: "isn't", im: "I'm", i: 'I', ive: "I've", thier: 'their', alot: 'a lot', definately: 'definitely', seperate: 'separate', occured: 'occurred', untill: 'until', wich: 'which' },
};
const COMETES = { ca: ['«', '»'], es: ['«', '»'], fr: ['« ', ' »'], en: ['“', '”'] };
export const OPCIONS_AC = { actiu: true, simbols: true, majuscula: true, duesMaj: true, cometes: true, accents: true, propies: '' };
export function opcionsAC() { try { return { ...OPCIONS_AC, ...JSON.parse(localStorage.getItem('xt.autocorr') || '{}') }; } catch { return { ...OPCIONS_AC }; } }
function propiesAC(txt) {
  const r = {};
  for (const l of (txt || '').split('\n')) { const m = /^\s*(\S+)\s*(?:=|→|->)\s*(.+?)\s*$/.exec(l); if (m) r[m[1]] = m[2]; }
  return r;
}
export function aplicaAutocorreccio() {
  const st = C.ed.storage.autocorreccio;
  const o = opcionsAC();
  const lang = idiomaDoc();
  st.actiu = o.actiu;
  st.simbols = o.simbols; st.majuscula = o.majuscula; st.duesMaj = o.duesMaj;
  st.cometes = o.cometes ? COMETES[lang] : null;
  st.regles = { ...(REGLES[lang] || {}), ...propiesAC(o.propies) };
  st.corregeix = o.accents && dicc ? (w) => ORT.correccioAccent(dicc, w, lang) : null;
}

export async function dialegAutocorreccio() {
  const o = opcionsAC();
  const f = $('dlgForm');
  const ch = (k, t) => `<label class="check"><input type="checkbox" id="ac_${k}" ${o[k] ? 'checked' : ''}> ${esc(T_(t))}</label>`;
  f.innerHTML = `<h3>${esc(T_('Autocorrecció'))}</h3>
    ${ch('actiu', 'Corregeix mentre escric')}
    ${ch('majuscula', 'Majúscula a la primera lletra de les frases')}
    ${ch('duesMaj', 'Corregeix DUes MAjúscules inicials')}
    ${ch('accents', 'Posa els accents que falten si només hi ha una opció')}
    ${ch('cometes', 'Cometes tipogràfiques («» o “”) i apòstrof (’)')}
    ${ch('simbols', 'Símbols: (c) → ©, -> → →, 1/2 → ½, ... → …')}
    <label>${esc(T_('Les meves substitucions (una per línia: abc = text)'))}<textarea id="ac_propies" rows="5" placeholder="xgr = Xoriguer">${esc(o.propies)}</textarea></label>
    <p class="nota">${esc(T_('Ctrl+Z desfà la correcció que acabes de veure.'))}</p>
    <div class="botons"><button value="">${esc(T_('Cancel·la'))}</button><button value="ok" class="principal">${esc(T_("D'acord"))}</button></div>`;
  if ((await C.obreDialeg()) !== 'ok') return;
  const n = { propies: $('ac_propies').value };
  for (const k of ['actiu', 'majuscula', 'duesMaj', 'accents', 'cometes', 'simbols']) n[k] = $('ac_' + k).checked;
  localStorage.setItem('xt.autocorr', JSON.stringify(n));
  aplicaAutocorreccio();
}

/** Mentre s'escriu: si l'usuari no ha triat l'idioma, es torna a mirar de tant en tant */
let tempsDet = null, darreraMida = 0;
export function textCanviat() {
  if (C.S.xt.idioma) return;
  const mida = C.ed.state.doc.content.size;
  if (Math.abs(mida - darreraMida) < 40) return;
  clearTimeout(tempsDet);
  tempsDet = setTimeout(() => { darreraMida = mida; aplica(true); }, 1500);
}

export function canviaIdioma(lang) {
  C.S.xt.idioma = lang;
  llengua = null;
  aplica();
}
export function posaActiu(on) { localStorage.setItem('xt.ort', on ? '1' : '0'); aplica(); }
export const estaActiu = actiu;
export const estaGram = gramActiva;
export const estaEstil = estilActiu;
export function posaGram(gram, estil) { localStorage.setItem('xt.gram', gram ? '1' : '0'); localStorage.setItem('xt.estil', estil ? '1' : '0'); aplica(); }

// ───────────── menú del botó dret ─────────────
let menu = null;
function tancaMenu() { menu?.remove(); menu = null; }
const missatge = (g) => T_(g.msg, g.arg);
function suggerimentsDe(err) { return err.paraula ? ORT.suggeriments(dicc, err.paraula, idiomaDoc()) : err.gram.sug; }
function ignoraErr(err, tot = true) {
  if (err.paraula) ORT.ignora(err.paraula); else GR.ignora(err.gram);
  revisaOrtografia(C.ed);
}
function obreMenu(x, y, err) {
  tancaMenu();
  const { ed } = C;
  const sug = suggerimentsDe(err).slice(0, 6);
  menu = document.createElement('div');
  menu.className = 'menu-ort';
  menu.innerHTML = (err.gram ? `<p class="menu-msg ${err.gram.tipus}">${esc(missatge(err.gram))}</p>` : '')
    + (sug.length ? sug.map((s) => `<button data-s="${esc(s)}"><b>${esc(s) || '—'}</b></button>`).join('') : (err.paraula ? `<p>${esc(T_('Cap suggeriment'))}</p>` : ''))
    + `<hr><button data-a="ignora">${esc(T_('Ignora-ho tot'))}</button>`
    + (err.paraula ? `<button data-a="afegeix">${esc(T_('Afegeix al diccionari'))}</button>` : '');
  document.body.append(menu);
  const r = menu.getBoundingClientRect();
  menu.style.left = Math.min(x, innerWidth - r.width - 8) + 'px';
  menu.style.top = (y + r.height > innerHeight - 8 ? Math.max(8, y - r.height) : y) + 'px';
  menu.addEventListener('mousedown', (e) => e.preventDefault());
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.s !== undefined) substitueix(err, b.dataset.s);
    else if (b.dataset.a === 'ignora') ignoraErr(err);
    else if (b.dataset.a === 'afegeix') { ORT.afegeix(err.paraula); revisaOrtografia(ed); }
    tancaMenu();
  });
}
function substitueix(err, nou) {
  const { ed } = C;
  if (nou) ed.chain().focus().insertContentAt({ from: err.de, to: err.fins }, nou).run();
  else ed.chain().focus().deleteRange({ from: err.de, to: err.fins }).run();
}

function errorA(pos, gram) {
  return errorsRevisio(C.ed).filter((e) => e.de <= pos && e.fins >= pos && (gram ? e.gram : e.paraula))
    .sort((a, b) => (a.fins - a.de) - (b.fins - b.de))[0];
}

function connecta() {
  const { ed } = C;
  ed.view.dom.addEventListener('contextmenu', (e) => {
    const el = e.target.closest?.('.ort-err, .gram-err, .estil-err');
    if (!el) return;
    const p = ed.view.posAtCoords({ left: e.clientX, top: e.clientY });
    const err = p && (errorA(p.pos, !el.classList.contains('ort-err')) || errorA(p.pos, el.classList.contains('ort-err')));
    if (!err) return;
    e.preventDefault();
    obreMenu(e.clientX, e.clientY, err);
  });
  document.addEventListener('mousedown', (e) => { if (menu && !menu.contains(e.target)) tancaMenu(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') tancaMenu(); }, true);
  $('area').addEventListener('scroll', tancaMenu, { passive: true });
  $('idiomaDoc')?.addEventListener('change', (e) => canviaIdioma(e.target.value));
}

// ───────────── diàleg «Ortografia i gramàtica» (com F7 al Word) ─────────────
export async function dialegOrtografia() {
  const { ed, obreDialeg } = C;
  const lang = idiomaDoc();
  if (!actiu() && !gramActiva()) { posaActiu(true); await new Promise((r) => setTimeout(r, 50)); }
  if (!ORT.teDiccionari(lang) && !gramActiva()) { avis(T_('En francès i anglès es fa servir el corrector del sistema (subratllat vermell).'), 4000); return; }
  if (ORT.teDiccionari(lang) && actiu() && !dicc) await aplica();
  let n = 0, desde = ed.state.selection.from, voltat = desde === 0;
  for (;;) {
    const l = errorsRevisio(ed);
    let err = l.find((e) => e.de >= desde);
    if (!err && !voltat) { voltat = true; desde = 0; err = l[0]; }
    if (!err) { avis(n ? T_('Revisió acabada.') : T_("No s'ha trobat cap error d'ortografia ni de gramàtica."), 3000); return; }
    ed.chain().setTextSelection({ from: err.de, to: err.fins }).scrollIntoView().run();
    const sug = suggerimentsDe(err);
    const $p = ed.state.doc.resolve(err.de);
    const frase = $p.parent.textContent;
    const o = $p.parentOffset;
    const llarg = err.fins - err.de;
    const tros = frase.slice(o, o + llarg);
    const titol = err.paraula ? T_('Ortografia') : err.gram.tipus === 'estil' ? T_('Estil') : T_('Gramàtica');
    const f = $('dlgForm');
    f.innerHTML = `<h3>${esc(titol)} · ${esc(IDIOMES_DOC[lang])}</h3>
      ${err.gram ? `<p class="menu-msg ${err.gram.tipus}">${esc(missatge(err.gram))}</p>` : ''}
      <p class="ort-frase">${esc(frase.slice(Math.max(0, o - 60), o))}<mark class="${err.gram ? err.gram.tipus : ''}">${esc(tros.length > 160 ? tros.slice(0, 80) + ' … ' + tros.slice(-60) : tros)}</mark>${esc(frase.slice(o + llarg, o + llarg + 60))}</p>
      ${sug.length ? `<label>${esc(T_('Suggeriments'))}<select id="ortSug" size="${Math.min(6, Math.max(2, sug.length))}">${sug.map((s, i) => `<option value="${esc(s)}" ${i ? '' : 'selected'}>${esc(s) || '—'}</option>`).join('')}</select></label>` : (err.paraula ? `<p class="nota">${esc(T_('Cap suggeriment'))}</p>` : '')}
      <div class="botons ort-botons">
        <button value="ignora">${esc(T_('Ignora'))}</button>
        <button value="ignoraTot">${esc(T_('Ignora-ho tot'))}</button>
        ${err.paraula ? `<button value="afegeix">${esc(T_('Afegeix al diccionari'))}</button>` : ''}
        <button value="tancar">${esc(T_('Tanca'))}</button>
        ${err.paraula ? `<button value="canviaTot" ${sug.length ? '' : 'disabled'}>${esc(T_('Canvia-ho tot'))}</button>` : ''}
        <button value="canvia" class="principal" ${sug.length ? '' : 'disabled'}>${esc(T_('Canvia'))}</button>
      </div>`;
    $('ortSug')?.addEventListener('dblclick', () => f.querySelector('button[value=canvia]').click());
    const r = await obreDialeg();
    const nova = $('ortSug')?.value;
    n++;
    desde = err.de;
    if (r === 'canvia' && nova !== undefined) substitueix(err, nova);
    else if (r === 'canviaTot' && nova) {
      const tr = ed.state.tr;
      errorsRevisio(ed).filter((e) => e.paraula === err.paraula).reverse().forEach((e) => tr.insertText(nova, e.de, e.fins));
      ed.view.dispatch(tr);
    } else if (r === 'ignoraTot') ignoraErr(err);
    else if (r === 'afegeix') { ORT.afegeix(err.paraula); revisaOrtografia(ed); }
    else if (r === 'ignora') { desde = err.fins + 1; continue; }
    else { ed.commands.focus(); return; }
  }
}
