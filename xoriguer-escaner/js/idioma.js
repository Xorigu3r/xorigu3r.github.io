// XORIGUER ESCÀNER · idiomes (català, castellà, francès, anglès)
// T('text en català', {var}) -> text en l'idioma triat. El català és la clau (traduccions.js): si falta, surt en català.
// L'HTML es tradueix sol: textos (un node de text = una clau), placeholder, title i aria-label. [data-no-t] no es toca.
// Comprovar a la consola: I18N.falten() -> [] (HTML) i I18N.faltenT -> [] (textos del JS ja mostrats).
'use strict';
(function () {
const IDIOMES = [['ca', 'Català'], ['es', 'Español'], ['fr', 'Français'], ['en', 'English']];
const CODIS = IDIOMES.map(i => i[0]);
const CLAU = 'xoriguer-escaner-idioma';
const F = window.XE_TRAD || {};
let L = '';
try { L = localStorage.getItem(CLAU) || ''; } catch (e) { /* sense memòria */ }
// per defecte català (com Xoriguer Codis); el selector de dalt el canvia i es recorda
if (!CODIS.includes(L)) L = 'ca';
const IX = CODIS.indexOf(L) - 1; // posició dins [es, fr, en]
const compacta = s => s.replace(/\s+/g, ' ').trim();
const faltenT = new Set();

function T(s, v) {
  let r = s;
  if (IX >= 0) {
    const f = F[s];
    if (f && f[IX]) r = f[IX]; else faltenT.add(s);
  }
  if (v) r = r.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));
  return r;
}

const ATRS = ['placeholder', 'title', 'aria-label'];
function recorre(arrel, fn) {
  const w = document.createTreeWalker(arrel, NodeFilter.SHOW_TEXT, {
    acceptNode: n => (n.parentElement && n.parentElement.closest('script,style,svg,[data-no-t],option[data-no-t]')
      ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  for (let n; (n = w.nextNode());) {
    const t = compacta(n.nodeValue);
    if (t && /[A-Za-zÀ-ÿ]/.test(t)) fn('text', n, t);
  }
  (arrel.querySelectorAll ? arrel : document).querySelectorAll('[placeholder],[title],[aria-label]').forEach(e => {
    if (e.closest('[data-no-t]')) return;
    for (const a of ATRS) { const t = e.getAttribute(a); if (t) fn(a, e, compacta(t)); }
  });
}

function tradueix(arrel) {
  if (IX < 0 || !arrel) return arrel;
  recorre(arrel, (tipus, n, t) => {
    const f = F[t];
    if (!f || !f[IX]) return;
    if (tipus === 'text') {
      const ini = n.nodeValue.match(/^\s*/)[0], fi = n.nodeValue.match(/\s*$/)[0];
      n.nodeValue = ini + f[IX] + fi;
    } else n.setAttribute(tipus, f[IX]);
  });
  return arrel;
}

function falten(arrel) {
  const r = new Set();
  // es mira el text català original: cal recórrer l'HTML abans de traduir-lo, així que es recarrega en català si cal
  recorre(arrel || document.body, (tipus, n, t) => { if (!F[t] && !Object.values(F).some(f => f.includes(t))) r.add(t); });
  return [...r];
}

function canvia(l) {
  if (!CODIS.includes(l) || l === L) return;
  try { localStorage.setItem(CLAU, l); } catch (e) { /* res */ }
  location.reload();
}

document.documentElement.lang = L;
tradueix(document.body);
const sel = document.getElementById('idioma');
if (sel) {
  sel.replaceChildren(...IDIOMES.map(([c, n]) => { const o = document.createElement('option'); o.value = c; o.textContent = n; o.selected = c === L; o.dataset.noT = ''; return o; }));
  sel.onchange = () => canvia(sel.value);
}

window.T = T;
window.I18N = { L, IDIOMES, canvia, tradueix, falten, get faltenT() { return [...faltenT]; } };
})();
