/* Pla Cardíac — idiomes (català, castellà, francès, anglès). Mateix enfocament que Xoriguer Notificacions.
 * La clau és el text en català tal com surt a l'HTML, a app.js, a logica.js o a dades.js.
 * Les files [ca, es, fr, en] són a traduccions.js (interfície) i dades-tr.js (contingut de dades.js);
 * cada fitxer les afegeix a TR_FILES. El que no té traducció surt en català.
 * t(s, v): tradueix i omple {variables}. Si no hi ha traducció exacta, prova les claus amb {variables}
 * com a patró (per als missatges que ja arriben fets de logica.js) i tradueix també els trossos capturats.
 * A l'HTML de index.html no cal marcar res: tradueix(document.body) fa cada element que només té text. */
'use strict';
(function (g) {
  const LLENGUES = ['ca', 'es', 'fr', 'en'];
  const LOCALE = { ca: 'ca-ES', es: 'es-ES', fr: 'fr-FR', en: 'en-GB' };
  const INLINE = new Set(['B', 'I', 'BR', 'EM', 'STRONG', 'SPAN', 'A', 'SMALL']);
  const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
  let L = 'ca', dic = null, patrons = null;

  function delSistema() {
    const ll = (typeof navigator !== 'undefined' && (navigator.languages || [navigator.language])) || [];
    for (const x of ll) {
      const s = String(x || '').toLowerCase().split('-')[0];
      if (s === 'ca') return 'ca';
      if (s === 'es' || s === 'gl' || s === 'eu') return 'es';
      if (s === 'fr') return 'fr';
      if (s === 'en') return 'en';
    }
    return 'en';
  }
  /** pref: '' (automàtic) o un codi. Retorna el codi efectiu. */
  function posa(pref) { L = LLENGUES.includes(pref) ? pref : delSistema(); dic = null; patrons = null; return L; }

  function diccionari() {
    if (dic) return dic;
    dic = {};
    const col = LLENGUES.indexOf(L);
    if (col > 0) for (const f of g.TR_FILES || []) if (f && f[col]) dic[norm(f[0])] = f[col];
    return dic;
  }
  const omple = (r, v) => (v ? r.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m)) : r);
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  function llistaPatrons() {
    if (patrons) return patrons;
    patrons = [];
    for (const [k, tr] of Object.entries(diccionari())) {
      if (!/\{\w+\}/.test(k)) continue;
      const noms = [];
      const re = '^' + k.split(/(\{\w+\})/).map((p) => {
        const m = p.match(/^\{(\w+)\}$/);
        if (m) { noms.push(m[1]); return '(.*?)'; }
        return escRe(p);
      }).join('') + '$';
      patrons.push({ re: new RegExp(re, 's'), noms, tr, fix: k.replace(/\{\w+\}/g, '').length });
    }
    patrons.sort((a, b) => b.fix - a.fix);          // primer els patrons més concrets
    return patrons;
  }
  /** Tradueix un tros capturat conservant els espais del voltant. */
  function tros(x, fons) {
    const k = norm(x);
    if (!k || fons > 3) return x;
    const r = trad(k, null, fons + 1);
    return r === k ? x : x.replace(x.trim(), r);
  }
  function trad(s, v, fons) {
    if (L === 'ca' || s == null) return omple(String(s ?? ''), v);
    const k = norm(s), d = diccionari();
    if (d[k] != null) return omple(d[k], v);
    if (!v && /\p{L}/u.test(k)) {
      for (const p of llistaPatrons()) {
        const m = k.match(p.re);
        if (!m) continue;
        const vals = {};
        p.noms.forEach((n, i) => { vals[n] = tros(m[i + 1], fons); });
        return omple(p.tr, vals);
      }
    }
    return omple(String(s), v);
  }
  const t = (s, v) => trad(s, v, 0);

  function esUnitat(el) {
    let text = false;
    for (const n of el.childNodes) if (n.nodeType === 3 && n.nodeValue.trim()) text = true;
    if (!text) return false;
    for (const d of el.querySelectorAll('*')) if (!INLINE.has(d.tagName)) return false;
    return true;
  }
  function recorre(el, fes) {
    if (el.nodeType !== 1 || /^(SCRIPT|STYLE|SVG|svg|TEXTAREA|path)$/.test(el.tagName) || el.hasAttribute('data-no-t')) return;
    for (const a of ['placeholder', 'aria-label', 'title', 'alt']) {
      const v = el.getAttribute(a);
      if (v && v.trim()) fes(norm(v), (x) => el.setAttribute(a, x));
    }
    if (esUnitat(el)) { fes(norm(el.innerHTML), (x) => { el.innerHTML = x; }); return; }
    for (const n of [...el.childNodes]) {
      if (n.nodeType === 3 && n.nodeValue.trim()) {
        const o = n.nodeValue, k = norm(o);
        fes(k, (x) => { n.nodeValue = o.replace(o.trim(), x); });
      } else if (n.nodeType === 1) recorre(n, fes);
    }
  }
  function tradueix(root) {
    if (L === 'ca') return;
    const d = diccionari();
    recorre(root, (k, aplica) => { if (d[k] != null) aplica(d[k]); });
  }
  /** Per a desenvolupament: claus de l'HTML que encara no tenen traducció a `l`. */
  function falten(root, l) {
    const col = LLENGUES.indexOf(l), d = new Set((g.TR_FILES || []).filter((f) => f[col]).map((f) => norm(f[0]))), out = new Set();
    recorre(root, (k) => { if (!d.has(k) && /\p{L}{2}/u.test(k)) out.add(k); });
    return [...out];
  }
  /** Dates: iso «aaaa-mm-dd» en el format de l'idioma (curta: sense l'any). */
  function data(iso, curta) {
    const [y, m, d] = String(iso || '').split('-').map(Number);
    if (!y || !m || !d) return String(iso || '');
    const o = curta ? { day: '2-digit', month: '2-digit' } : { day: '2-digit', month: '2-digit', year: 'numeric' };
    try { return new Date(y, m - 1, d).toLocaleDateString(LOCALE[L], o); } catch (e) { return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}${curta ? '' : '/' + y}`; }
  }

  g.I18N = { LLENGUES, posa, t, tradueix, falten, data, get llengua() { return L; }, get locale() { return LOCALE[L]; }, delSistema };
})(typeof window !== 'undefined' ? window : globalThis);
