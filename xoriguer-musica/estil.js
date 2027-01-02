/* Xoriguer Música · tria de l'estil: «Blau pissarra» (de sèrie), «Grafit», «Mat» i, a Android, «Com el launcher Full».
   Surt de Xoriguer-Eines/comu/tema-grafit/xoriguer-tema.js, però és només de la Música: no el sincronitzis.
   Va al <head>, abans de pintar. «Mat» es munta damunt de «Grafit»: html[data-tema="grafit"][data-mat] (tema-mat.css). */
(function () {
  'use strict';
  var CLAU = 'xoriguer-tema', CLAU_FULL = 'xm.estilFull', arrel = document.documentElement, lloc = document.currentScript.dataset.lloc;
  var TXT = {
    ca: ['Estil', { blau: 'Blau pissarra', grafit: 'Grafit', mat: 'Mat', full: 'Com el launcher Full' }],
    es: ['Estilo', { blau: 'Azul pizarra', grafit: 'Grafito', mat: 'Mate', full: 'Como el launcher Full' }],
    fr: ['Style', { blau: 'Bleu ardoise', grafit: 'Graphite', mat: 'Mat', full: 'Comme le launcher Full' }],
    en: ['Style', { blau: 'Slate blue', grafit: 'Graphite', mat: 'Matte', full: 'Like the Full launcher' }],
  };
  var tema = 'blau', estilFull = 'metall';
  function bo(t) { return t === 'blanc' ? 'grafit' : TXT.ca[1][t] && typeof t === 'string' ? t : 'blau'; }      // «blanc»: el que hi havia abans
  try {
    tema = bo(localStorage.getItem(CLAU));
    if (localStorage.getItem(CLAU_FULL) === '"mat"') estilFull = 'mat';
  } catch (e) { /* sense memòria: blau */ }

  function txt() { return TXT[(arrel.lang || 'ca').slice(0, 2)] || TXT.ca; }
  /** L'estil que es veu: «Com el launcher Full» vol dir Mat o Grafit, segons el que hi hagi triat al launcher. */
  function vist() { return tema === 'full' ? (estilFull === 'mat' ? 'mat' : 'grafit') : tema; }
  function aplica() {
    var v = vist(), m;
    if (v === 'blau') delete arrel.dataset.tema; else arrel.dataset.tema = 'grafit';
    if (v === 'mat') arrel.dataset.mat = ''; else delete arrel.dataset.mat;
    m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = { blau: '#1E2A3B', grafit: '#2B3036', mat: '#25282C' }[v];
    document.querySelectorAll('.xtema [data-xtema]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.xtema === tema)); });
  }
  function avisa() { window.dispatchEvent(new CustomEvent('xoriguer-tema', { detail: vist() })); }
  function posa(t) {
    tema = bo(t); aplica();
    try { localStorage.setItem(CLAU, tema); } catch (e) { /* res */ }
    avisa();
  }
  function fes() {
    var t = txt(), d = document.createElement('div'), b = document.createElement('div'), C = window.Capacitor;
    d.className = 'xtema'; d.setAttribute('data-no-t', ''); d.setAttribute('role', 'group'); d.setAttribute('aria-label', t[0]);
    b.className = 'xtema-t'; b.textContent = t[0]; d.appendChild(b);
    Object.keys(t[1]).forEach(function (k) {
      if (k === 'full' && tema !== 'full' && !(C && C.isNativePlatform && C.isNativePlatform())) return;      // el launcher només és al mòbil
      var x = document.createElement('button'); x.type = 'button'; x.dataset.xtema = k;
      x.appendChild(document.createElement('i')).className = 'xtema-m xtema-m-' + k;
      x.appendChild(document.createElement('span')).textContent = t[1][k];
      x.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); posa(k); });
      d.appendChild(x);
    });
    return d;
  }
  function munta() {
    document.querySelectorAll(lloc).forEach(function (a) {
      var on = a.closest('label, .camp, .fld, .opt, .opcio') || a, ja = on.nextElementSibling;
      if (ja && ja.classList.contains('xtema')) { if (ja.dataset.l === arrel.lang) return; ja.remove(); }
      var w = fes(); w.dataset.l = arrel.lang; on.parentNode.insertBefore(w, on.nextSibling); aplica();
    });
  }
  aplica();
  var espera = 0;
  function aviat() { if (!espera) espera = setTimeout(function () { espera = 0; munta(); }, 60); }
  document.addEventListener('DOMContentLoaded', function () {
    aplica(); munta();
    new MutationObserver(aviat).observe(document.body, { childList: true, subtree: true });
    new MutationObserver(aviat).observe(arrel, { attributes: true, attributeFilter: ['lang'] });
  });
  window.addEventListener('storage', function (e) { if (e.key === CLAU) { tema = bo(e.newValue); aplica(); avisa(); } });
  window.XTema = {
    ara: function () { return tema; }, vist: vist, posa: posa,
    /** L'estil que hi ha ara al launcher («mat» o «metall»). Qui el segueix, canvia sol. */
    full: function (e) {
      var abans = vist(); estilFull = e === 'mat' ? 'mat' : 'metall';
      try { localStorage.setItem(CLAU_FULL, JSON.stringify(estilFull)); } catch (x) { /* res */ }
      if (vist() !== abans) { aplica(); avisa(); }
    },
  };
})();
