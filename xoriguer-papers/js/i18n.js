// Idiomes de l'app: català (original), castellà, francès i anglès.
// Els textos s'escriuen en català dins del codi amb t('…'); als fitxers i18n-xx.js hi ha les traduccions.
// Les variables van entre claus: t('Hola {nom}', { nom }).
// tests/i18n.test.js comprova que cap text t('…') del codi quedi sense traduir.

import { ES } from './i18n-es.js';
import { FR } from './i18n-fr.js';
import { EN } from './i18n-en.js';

export const IDIOMES = { ca: 'Català', es: 'Castellano', fr: 'Français', en: 'English' };
const DICCIONARIS = { es: ES, fr: FR, en: EN };
const LOCALES = { ca: 'ca-ES', es: 'es-ES', fr: 'fr-FR', en: 'en-GB' };
const CLAU = 'pdc.idioma';

// Idioma del sistema: ca → ca; es, gl, eu → es; fr → fr; qualsevol altre → en.
function delSistema(codi) {
  const c = String(codi || '').slice(0, 2).toLowerCase();
  if (c === 'ca') return 'ca';
  if (c === 'es' || c === 'gl' || c === 'eu') return 'es';
  if (c === 'fr') return 'fr';
  return 'en';
}

function inicial() {
  try {
    const desat = globalThis.localStorage?.getItem(CLAU);
    if (desat && IDIOMES[desat]) return desat;
  } catch { /* sense emmagatzematge */ }
  const nav = globalThis.navigator?.languages?.length ? globalThis.navigator.languages : [globalThis.navigator?.language ?? ''];
  return delSistema(nav[0]);
}

let actual = inicial();

export const idioma = () => actual;

export function canviaIdioma(nou) {
  if (!IDIOMES[nou]) return;
  actual = nou;
  try { globalThis.localStorage?.setItem(CLAU, nou); } catch { /* res */ }
}

/** Tradueix un text català (amb {variables} opcionals). */
export function t(ca, vars) {
  let s = DICCIONARIS[actual]?.[ca] ?? ca;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  return s;
}

/** Locale per a dates i nombres. */
export const locale = () => LOCALES[actual] ?? 'ca-ES';

/** Nombre amb la coma o el punt decimal de l'idioma, sense separador de milers i amb fins a `dec` decimals. */
export const decimal = (n, dec = 6) => new Intl.NumberFormat(locale(), { maximumFractionDigits: dec, useGrouping: false }).format(n);
