// Xoriguer Textos · mode escriptura: objectiu de paraules, temporitzador, només el paràgraf actiu il·luminat i
// cursor sempre al mig (màquina d'escriure). També compta les paraules escrites cada dia.
import { T_, idioma } from './i18n.js';
import { $, avis, esc } from './util.js';

let C = null; // { ed, obreDialeg, posaEnfocament }
const E = { actiu: false, base: 0, objectiu: 0, fi: 0, durada: 0, assolit: false, acabat: false, cada: null };
let darrerRecompte = null;

const opcions = () => { try { return { objectiu: 500, minuts: 25, paragraf: true, maquina: true, ...JSON.parse(localStorage.getItem('xt.escriptura') || '{}') }; } catch { return { objectiu: 500, minuts: 25, paragraf: true, maquina: true }; } };
const avui = () => new Date().toISOString().slice(0, 10);
const paraules = () => C.ed.storage.characterCount.words();

export function iniciaEscriptura(ctx) {
  C = ctx;
  darrerRecompte = paraules();
}

/** Paraules escrites avui (només les que s'afegeixen, no les que es treuen) */
function sumaAvui(n) {
  if (n <= 0 || n > 400) return; // enganxar un text llarg no compta
  const k = 'xt.escrit.' + avui();
  localStorage.setItem(k, String((+localStorage.getItem(k) || 0) + n));
}
export const escritesAvui = () => +localStorage.getItem('xt.escrit.' + avui()) || 0;

export function actualitza() {
  if (!C) return;
  const n = paraules();
  if (darrerRecompte !== null) sumaAvui(n - darrerRecompte);
  darrerRecompte = n;
  if (E.actiu) { pinta(); seguiment(); }
}
/** Es crida en canviar de document: no compta les paraules del document que s'obre */
export function docNou() { darrerRecompte = C ? paraules() : null; if (E.actiu) E.base = darrerRecompte; }

export function seleccio() { if (E.actiu) seguiment(); }

function seguiment() {
  const o = opcions();
  const { ed } = C;
  // màquina d'escriure: el cursor al mig de la pantalla
  if (o.maquina) {
    requestAnimationFrame(() => {
      try {
        const c = ed.view.coordsAtPos(ed.state.selection.head);
        const area = $('area'), r = area.getBoundingClientRect();
        const d = c.top - (r.top + r.height * 0.45);
        if (Math.abs(d) > 4) area.scrollTop += d;
      } catch { /* res */ }
    });
  }
}

function barra() {
  let b = $('barraEscriptura');
  if (!b) {
    b = document.createElement('div');
    b.id = 'barraEscriptura';
    b.className = 'barra-escriptura';
    b.innerHTML = `<div class="be-progres"><i></i></div><span class="be-par"></span><span class="be-temps"></span><button type="button" class="be-atura">${esc(T_('Acaba'))}</button>`;
    document.body.append(b);
    b.querySelector('.be-atura').addEventListener('click', () => atura());
  }
  return b;
}

function pinta() {
  const b = barra();
  const fetes = Math.max(0, paraules() - E.base);
  const pct = E.objectiu ? Math.min(100, (fetes / E.objectiu) * 100) : 0;
  b.querySelector('.be-progres').hidden = !E.objectiu;
  b.querySelector('.be-progres i').style.width = pct + '%';
  b.querySelector('.be-par').textContent = E.objectiu ? T_('{0} de {1} paraules', fetes.toLocaleString(idioma), E.objectiu.toLocaleString(idioma)) : T_('{0} paraules', fetes.toLocaleString(idioma));
  if (E.objectiu && fetes >= E.objectiu && !E.assolit) {
    E.assolit = true;
    b.classList.add('assolit');
    avis(T_('Objectiu assolit: {0} paraules! 🎉', fetes.toLocaleString(idioma)), 5000);
  }
  const t = b.querySelector('.be-temps');
  if (E.fi) {
    const queda = Math.max(0, E.fi - Date.now());
    const m = Math.floor(queda / 60000), s = Math.floor((queda % 60000) / 1000);
    t.textContent = `${m}:${String(s).padStart(2, '0')}`;
    t.hidden = false;
    if (!queda && !E.acabat) {
      E.acabat = true;
      b.classList.add('temps-fi');
      avis(T_("S'ha acabat el temps: {0} paraules en {1} minuts.", fetes.toLocaleString(idioma), E.durada), 6000);
    }
  } else t.hidden = true;
}

export async function dialeg() {
  const o = opcions();
  const f = $('dlgForm');
  f.innerHTML = `<h3>${esc(T_('Mode escriptura'))}</h3>
    <p class="nota">${esc(T_("Pantalla neta, objectiu de paraules i temporitzador. Avui has escrit {0} paraules.", escritesAvui().toLocaleString(idioma)))}</p>
    <div class="fila2"><label>${esc(T_('Objectiu (paraules)'))}<input type="number" id="esObj" min="0" step="1" value="${o.objectiu}"></label>
    <label>${esc(T_('Temps (minuts)'))}<input type="number" id="esMin" min="0" step="1" value="${o.minuts}"></label></div>
    <p class="nota">${esc(T_('0 = sense objectiu o sense temps.'))}</p>
    <label class="check"><input type="checkbox" id="esPar" ${o.paragraf ? 'checked' : ''}> ${esc(T_('Il·lumina només el paràgraf on escrius'))}</label>
    <label class="check"><input type="checkbox" id="esMaq" ${o.maquina ? 'checked' : ''}> ${esc(T_("Cursor sempre al mig de la pantalla (màquina d'escriure)"))}</label>
    <div class="botons">${E.actiu ? `<button value="atura">${esc(T_('Acaba'))}</button>` : ''}<button value="">${esc(T_('Cancel·la'))}</button><button value="ok" class="principal">${esc(T_('Comença'))}</button></div>`;
  const r = await C.obreDialeg();
  if (r === 'atura') { atura(); return; }
  if (r !== 'ok') return;
  const n = { objectiu: Math.max(0, +$('esObj').value || 0), minuts: Math.max(0, +$('esMin').value || 0), paragraf: $('esPar').checked, maquina: $('esMaq').checked };
  localStorage.setItem('xt.escriptura', JSON.stringify(n));
  comenca(n);
}

function comenca(o) {
  clearInterval(E.cada);
  Object.assign(E, { actiu: true, base: paraules(), objectiu: o.objectiu, durada: o.minuts, fi: o.minuts ? Date.now() + o.minuts * 60000 : 0, assolit: false, acabat: false });
  document.body.classList.add('escriptura');
  document.body.classList.toggle('focus-par', o.paragraf);
  C.ed.storage.paragrafActiu.actiu = o.paragraf;
  C.ed.view.dispatch(C.ed.state.tr.setMeta('addToHistory', false));
  C.posaEnfocament(true);
  const b = barra();
  b.hidden = false;
  b.classList.remove('assolit', 'temps-fi');
  E.cada = setInterval(pinta, 1000);
  pinta();
  C.ed.commands.focus();
  seguiment();
}

export function atura() {
  if (!E.actiu) return;
  clearInterval(E.cada);
  const fetes = Math.max(0, paraules() - E.base);
  E.actiu = false;
  document.body.classList.remove('escriptura', 'focus-par');
  C.ed.storage.paragrafActiu.actiu = false;
  C.ed.view.dispatch(C.ed.state.tr.setMeta('addToHistory', false));
  if ($('barraEscriptura')) $('barraEscriptura').hidden = true;
  C.posaEnfocament(false);
  avis(T_('Sessió acabada: {0} paraules. Avui en portes {1}.', fetes.toLocaleString(idioma), escritesAvui().toLocaleString(idioma)), 5000);
}
export const actiu = () => E.actiu;
