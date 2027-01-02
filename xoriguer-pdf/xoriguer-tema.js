/* Xoriguer · tria de l'estil: «Blau pissarra» (de sèrie) o «Grafit». Original: Xoriguer-Eines/comu/tema-grafit/xoriguer-tema.js.
   Va al <head>, abans de pintar:  <script src="xoriguer-tema.js" data-lloc="#a-idioma"></script>
   data-lloc: on surt el selector (es torna a posar sol si l'app repinta els ajustos).
   data-mat (còpia de Trucades; no és a l'original): també «Mat» (data-full + data-mat, estil-mat.css) i «Com el launcher Full» (agafa de Full l'estil i el color).
   data-full: l'app té també l'estil «Full» (el del launcher; de sèrie): grafit + html[data-full], amb el seu estil-full.css (Trucades).
   data-com: "despres" (de sèrie, després del camp que conté l'element), "dins" (al principi de l'element) o "menu" (un botó de menú). */
(function () {
  'use strict';
  var arrel = document.documentElement, jo = document.currentScript, FULL = !!jo && jo.dataset.full !== undefined, CLAU = FULL ? 'xoriguer-tema-full' : 'xoriguer-tema';
  var lloc = jo && jo.dataset.lloc, com = (jo && jo.dataset.com) || 'despres';
  var TXT = { ca: ['Estil', 'Blau pissarra', 'Grafit'], es: ['Estilo', 'Azul pizarra', 'Grafito'], fr: ['Style', 'Bleu ardoise', 'Graphite'], en: ['Style', 'Slate blue', 'Graphite'],
    pt: ['Estilo', 'Azul ardósia', 'Grafite'], it: ['Stile', 'Blu ardesia', 'Grafite'], eu: ['Estiloa', 'Arbel urdina', 'Grafitoa'], gl: ['Estilo', 'Azul lousa', 'Grafito'] };
  var MAT = FULL && jo.dataset.mat !== undefined, CLAU_L = CLAU + '-launcher', CLAU_A = CLAU + '-accent';
  var TXT_M = { ca: ['Mat', 'Com el launcher Full', 'Color', 'Daurat', 'Groc', 'Blau'], es: ['Mate', 'Como el launcher Full', 'Color', 'Dorado', 'Amarillo', 'Azul'],
    fr: ['Mat', 'Comme le launcher Full', 'Couleur', 'Doré', 'Jaune', 'Bleu'], en: ['Matte', 'Like the Full launcher', 'Colour', 'Gold', 'Yellow', 'Blue'] };
  var ACCENTS = ['#E0B04A', '#F5CF2A', '#4FC9E8'], DAURAT = '#E3AC66';      // DAURAT: el color de sèrie de Full en metall, que aquí ja és el de l'estil «Full»
  var launcher = null, accent = ACCENTS[0], senseFull = false;      // launcher: { estil, color } del darrer cop que Full ha respost
  function color(c) { return /^#[0-9a-f]{6}$/i.test(c || '') ? c.toUpperCase() : ''; }
  function desat(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function guarda(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* res */ } }
  function llum(r) { var q = r.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * q[0] + 0.7152 * q[1] + 0.0722 * q[2]; }
  function parts(c) { return [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16); }); }
  /** El color tal com és o, si és massa fosc per llegir-lo damunt del gris, aclarit fins que es llegeix (4,6:1). */
  function clar(c) {
    var r = parts(c), f = llum([0x3E, 0x44, 0x49]) + 0.05, i = 0;
    while ((llum(r) + 0.05) / f < 4.6 && i++ < 40) r = r.map(function (v) { return Math.min(255, Math.round(v + (255 - v) * 0.06) + 1); });
    return '#' + r.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('').toUpperCase();
  }
  /** El que es pinta de veritat: l'estil (sense «com») i l'accent ('' = el de l'estil). */
  function real() {
    if (tema === 'mat') return { estil: 'mat', accent: accent };
    if (tema !== 'com') return { estil: tema, accent: '' };
    var l = launcher || {}, c = color(l.color), m = l.estil === 'mat';
    return { estil: m ? 'mat' : 'full', accent: !c ? (m ? ACCENTS[0] : '') : !m && c === DAURAT ? '' : clar(c) };
  }
  var tema = FULL ? 'full' : 'blau', barra = '', ORDRE = MAT ? ['full', 'mat', 'com', 'blau', 'grafit'] : FULL ? ['full', 'blau', 'grafit'] : ['blau', 'grafit'];
  if (MAT) { accent = ACCENTS.indexOf(desat(CLAU_A)) < 0 ? ACCENTS[0] : desat(CLAU_A); try { launcher = JSON.parse(desat(CLAU_L)); } catch (e) { launcher = null; } }
  function bo(t) { if (MAT && (t === 'mat' || t === 'com')) return t; return t === 'grafit' || t === 'blanc' ? 'grafit' : FULL && t !== 'blau' ? 'full' : 'blau'; }   // «blanc»: el que hi havia abans
  function txtM() { return TXT_M[(arrel.lang || 'ca').slice(0, 2)] || TXT_M.en; }
  function nom(t, k) { if (k === 'mat' || k === 'com') return txtM()[k === 'mat' ? 0 : 1]; return k === 'full' ? 'Full' : t[k === 'grafit' ? 2 : 1]; }
  try { tema = bo(localStorage.getItem(CLAU)); } catch (e) { /* sense memòria: el de sèrie */ }

  function txt() { return TXT[(arrel.lang || 'ca').slice(0, 2)] || TXT.ca; }
  function meta() {
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = real().estil === 'mat' ? '#25282C' : real().estil === 'full' ? '#23272A' : tema === 'grafit' ? '#2B3036' : '#1E2A3B';
    m = document.querySelector('meta[name="color-scheme"]'); if (m) m.content = 'dark';
  }
  // Android: si la web arriba a dalt de tot, les icones segueixen l'estil; si la franja és del mòbil, les decideix el mòbil
  function posaBarra() {
    var C = window.Capacitor, B = C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.SystemBars;
    if (!B || !B.setStyle) return;
    var dalt = parseFloat(arrel.style.getPropertyValue('--safe-area-inset-top')) || 0;
    var s = dalt > 0 || FULL ? 'DARK' : 'DEFAULT';
    if (s !== barra) { barra = s; try { Promise.resolve(B.setStyle({ style: s })).catch(function () {}); } catch (e) { /* res */ } }
  }
  function marca() {
    document.querySelectorAll('.xtema [data-xtema]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.xtema === tema)); });
    document.querySelectorAll('.xtema [data-xaccent]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.xaccent === accent)); });
    document.querySelectorAll('.xtema .xtema-a').forEach(function (b) { b.hidden = tema !== 'mat'; });
    document.querySelectorAll('.xtema [data-xtema="com"]').forEach(function (b) { b.hidden = senseFull && tema !== 'com'; });
    document.querySelectorAll('.xtema-menu').forEach(function (b) { var t = txt(); b.lastChild.textContent = t[0] + ': ' + nom(t, tema); });
  }
  function posa(t, desa) {
    tema = bo(t);
    if (tema !== 'blau') arrel.dataset.tema = 'grafit'; else delete arrel.dataset.tema;
    var r = real(), ple = r.estil === 'full' || r.estil === 'mat';
    if (ple) arrel.dataset.full = ''; else delete arrel.dataset.full;
    if (r.estil === 'mat') arrel.dataset.mat = ''; else delete arrel.dataset.mat;
    if (r.accent) { arrel.dataset.accent = ''; arrel.style.setProperty('--accent', r.accent); arrel.style.setProperty('--accent-rgb', parts(r.accent).join(',')); }
    else { delete arrel.dataset.accent; arrel.style.removeProperty('--accent'); arrel.style.removeProperty('--accent-rgb'); }
    if (desa) try { localStorage.setItem(CLAU, tema); } catch (e) { /* res */ }
    meta(); posaBarra(); marca();
    if (desa) window.dispatchEvent(new CustomEvent('xoriguer-tema', { detail: tema }));
  }
  function fes(tipus) {
    var t = txt(), d, b;
    if (tipus === 'menu') {
      b = document.createElement('button'); b.type = 'button'; b.className = 'xtema-menu'; b.setAttribute('data-no-t', '');
      b.appendChild(document.createElement('span')).className = 'ic'; b.appendChild(document.createElement('span'));
      b.addEventListener('click', function (e) { e.stopPropagation(); posa(ORDRE[(ORDRE.indexOf(tema) + 1) % ORDRE.length], true); });
      return b;
    }
    d = document.createElement('div'); d.className = 'xtema'; d.setAttribute('data-no-t', ''); d.setAttribute('role', 'group'); d.setAttribute('aria-label', t[0]);
    b = document.createElement('div'); b.className = 'xtema-t'; b.textContent = t[0]; d.appendChild(b);
    ORDRE.forEach(function (k) {
      var x = document.createElement('button'); x.type = 'button'; x.dataset.xtema = k;
      x.appendChild(document.createElement('i')).className = 'xtema-m xtema-m-' + k;
      x.appendChild(document.createElement('span')).textContent = nom(t, k);
      x.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); posa(k, true); });
      d.appendChild(x);
    });
    if (MAT) {
      var m = txtM(), a = document.createElement('div'); a.className = 'xtema-a'; a.setAttribute('role', 'group'); a.setAttribute('aria-label', m[2]);
      a.appendChild(document.createElement('span')).textContent = m[2];
      ACCENTS.forEach(function (c, i) {
        var x = document.createElement('button'); x.type = 'button'; x.dataset.xaccent = c; x.setAttribute('aria-label', m[3 + i]); x.title = m[3 + i];
        x.appendChild(document.createElement('i')).style.background = c;
        x.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); accent = c; guarda(CLAU_A, c); posa('mat', true); });
        a.appendChild(x);
      });
      d.appendChild(a);
    }
    return d;
  }
  function munta() {
    if (!lloc) return;
    document.querySelectorAll(lloc).forEach(function (a) {
      var on = com === 'despres' ? (a.closest('label, .camp, .fld, .opt, .opcio') || a) : a;
      var ja = com === 'dins' ? on.querySelector(':scope > .xtema') : on.nextElementSibling;
      if (ja && /\bxtema/.test(ja.className)) { if (ja.dataset.l === arrel.lang) return; ja.remove(); }
      var w = fes(com); w.dataset.l = arrel.lang;
      if (com === 'dins') on.insertBefore(w, on.firstChild); else on.parentNode.insertBefore(w, on.nextSibling);
      marca();
    });
  }
  posa(tema, false);
  var espera = 0;
  function aviat() { if (!espera) espera = setTimeout(function () { espera = 0; munta(); }, 60); }
  document.addEventListener('DOMContentLoaded', function () {
    meta(); munta(); posaBarra();
    new MutationObserver(aviat).observe(document.body, { childList: true, subtree: true });
    new MutationObserver(function () { posaBarra(); aviat(); }).observe(arrel, { attributes: true, attributeFilter: ['style', 'lang'] });
  });
  window.addEventListener('load', posaBarra);
  window.addEventListener('storage', function (e) { if (e.key === CLAU) posa(e.newValue, false); });
  /** El que té triat Full ({ estil, color }), o null si no hi és. Només repinta si canvia. */
  function full(l) {
    senseFull = !l;
    if (l) {
      l = { estil: l.estil === 'mat' ? 'mat' : 'metall', color: color(l.color) };
      var abans = JSON.stringify(launcher), ara = JSON.stringify(l);
      launcher = l;
      if (abans !== ara) { guarda(CLAU_L, ara); if (tema === 'com') { posa('com', true); return; } }
    }
    marca();
  }
  window.XTema = { real: real, full: full, ara: function () { return tema; }, posa: function (t) { posa(t, true); } };
})();
