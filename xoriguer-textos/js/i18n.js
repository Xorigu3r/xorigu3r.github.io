// Idiomes: la clau és el text en català; traduccions.js té [es, fr, en].
import { TRAD } from './traduccions.js';

export const IDIOMES = { ca: 'Català', es: 'Español', fr: 'Français', en: 'English' };
const ORDRE = { es: 0, fr: 1, en: 2 };

function detecta() {
  const desat = localStorage.getItem('xt.idioma');
  if (desat && IDIOMES[desat]) return desat;
  for (const l of navigator.languages || [navigator.language || 'ca']) {
    const c = String(l).slice(0, 2).toLowerCase();
    if (c === 'va' || c === 'oc') return 'ca';
    if (IDIOMES[c]) return c;
  }
  return 'ca';
}

export let idioma = detecta();

/** Tradueix un text; {0}, {1}... es substitueixen pels arguments */
export function T_(s, ...a) {
  let t = idioma === 'ca' ? s : (TRAD[s]?.[ORDRE[idioma]] || s);
  a.forEach((v, i) => { t = t.replaceAll(`{${i}}`, v); });
  return t;
}

export function posaIdioma(l) {
  idioma = IDIOMES[l] ? l : 'ca';
  localStorage.setItem('xt.idioma', idioma);
  tradueixDom();
}

export function tradueixDom(arrel = document) {
  document.documentElement.lang = idioma;
  for (const e of arrel.querySelectorAll('[data-t]')) e.textContent = T_(e.dataset.t);
  for (const e of arrel.querySelectorAll('[data-t-title]')) { const t = T_(e.dataset.tTitle); e.title = t; e.setAttribute('aria-label', t); }
  for (const e of arrel.querySelectorAll('[data-t-ph]')) e.placeholder = T_(e.dataset.tPh);
}
