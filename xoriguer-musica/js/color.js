// Xoriguer Música — el color del launcher Full: amb els estils «Grafit» i «Mat», l'app es pinta amb el mateix color que l'usuari hi té triat.
// L'APK el llegeix (XoriguerMusica.colorLauncher) en obrir-se i cada cop que es torna a l'app; aquí en surten les variants. Sense Full, el de sèrie.
import { llegeix, desa } from './util.js';
import * as PL from './plataforma.js';

const SERIE = '#14A89A', SERIE_MAT = '#F5CF2A', CARTA = [55, 59, 65], FOSCA = [28, 30, 33], FOSC = [52, 56, 59], NEGRE = [35, 39, 42];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mescla = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
const llum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const x = llum(a), y = llum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

/** Variants d'un color #RRGGBB: clar (per a textos damunt del gris), fosc i vora (relleu) i el color del text que hi va a sobre. */
export function variants(h) {
  const c = rgb(h), blanc = [255, 255, 255];
  let k = 0.18, clar;
  do { clar = mescla(c, blanc, k); k += 0.06; } while (k < 0.8 && contrast(clar, FOSC) < 5);
  return { viu: c, 'viu-dalt': mescla(c, blanc, 0.14), 'viu-clar': clar, 'viu-fil': mescla(c, blanc, 0.4), 'viu-fosc': mescla(c, [0, 0, 0], 0.22), 'viu-vora': mescla(c, [0, 0, 0], 0.46),
    'viu-text': contrast(c, blanc) >= 2.7 ? blanc : NEGRE };
}
/** «Mat»: un sol color, sense relleus, i a sobre sempre lletra fosca. */
function variantsMat(h) {
  const v = variants(h), c = contrast(v.viu, CARTA) >= 4.5 ? v.viu : v['viu-clar'];
  return { viu: c, 'viu-dalt': c, 'viu-clar': c, 'viu-fil': c, 'viu-fosc': c, 'viu-vora': c, 'viu-text': FOSCA };
}
const esMat = () => window.XTema?.vist() === 'mat';
const bo = (h) => typeof h === 'string' && /^#[0-9A-F]{6}$/i.test(h);
function pinta() {
  const s = document.documentElement.style, desat = llegeix('colorFull', null);
  // «Mat» agafa el color del launcher quan el launcher també és en Mat; si no, el groc de sèrie
  const h = esMat() ? (bo(desat) && llegeix('estilFull', '') === 'mat' ? desat : SERIE_MAT) : bo(desat) ? desat : SERIE;
  const v = esMat() ? variantsMat(h) : variants(h);
  for (const [n, c] of Object.entries(v)) s.setProperty('--' + n, `rgb(${c.join(',')})`);
  s.setProperty('--viu-rgb', v.viu.join(','));
}
addEventListener('xoriguer-tema', pinta);
/** Pinta amb l'últim color conegut (de seguida) i després demana el color i l'estil d'ara. */
export async function segueixColor() {
  pinta();
  const ara = await PL.colorLauncher();      // null = no es pot saber (ordinador, web, APK antiga); color '' = no hi ha Full (o és antic)
  if (!ara) return;
  desa('colorFull', bo(ara.color) ? ara.color : null);
  window.XTema?.full(ara.estil);      // qui segueix el launcher canvia d'estil sol
  pinta();
}
