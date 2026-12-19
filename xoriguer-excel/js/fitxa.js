// Vista «fitxa»: cada fila de la taula com un formulari gran, per omplir i consultar amb el dit (sobretot al mòbil).
import { MAXC } from './formules.js';
import { textCel, valorCel, textEditable } from './graella.js';

let A = null, panell = null, taula = null, fila = 0;
export function inicia(api) { A = api; }
const T_ = (s, v) => A.T_(s, v);

export function obre() {
  const f = A.full(), s = A.S.sel;
  const q = A.regioActual(s.r, s.c);
  if (q.r2 <= q.r1 && !textCel(f, q.r1, q.c1)) { A.avis(T_('Posa la cel·la activa dins d\'una taula amb títols a la primera fila.'), 4500); return; }
  taula = { r1: q.r1, c1: q.c1, c2: Math.max(q.c1, q.c2) };
  fila = s.r > q.r1 ? s.r : q.r1 + 1;
  if (!panell) crea();
  panell.hidden = false;
  pinta();
}
export const obert = () => !!panell && !panell.hidden;
export function tanca() { if (panell) panell.hidden = true; A.G.focus(); }

function ultimaFila() {
  const f = A.full();
  let r = taula.r1;
  const ple = (rr) => { for (let c = taula.c1; c <= taula.c2; c++) { const x = f.cel.get(rr * MAXC + c); if (x && (x.f || (x.v !== null && x.v !== ''))) return true; } return false; };
  while (r < f.ext.r && ple(r + 1)) r++;
  return r;
}
function crea() {
  panell = document.createElement('div');
  panell.className = 'fitxa';
  panell.innerHTML = `<div class="fitxa-cap">
      <button type="button" class="ic-boto" data-a="tanca" aria-label="${T_('Tanca')}">✕</button>
      <b class="fitxa-titol"></b><span class="espai"></span>
      <button type="button" class="ic-boto" data-a="ant" aria-label="${T_('Anterior')}">‹</button>
      <button type="button" class="ic-boto" data-a="seg" aria-label="${T_('Següent')}">›</button></div>
    <input class="fitxa-cerca" placeholder="${T_('Cerca a la taula…')}" autocomplete="off">
    <div class="fitxa-camps"></div>
    <div class="fitxa-peu"><button type="button" data-a="elimina" class="perill">${T_('Elimina la fila')}</button><span class="espai"></span>
      <button type="button" data-a="nova" class="primari">+ ${T_('Fila nova')}</button></div>`;
  document.body.appendChild(panell);
  panell.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (!a) return;
    desaCanvis();
    const ult = ultimaFila();
    if (a === 'tanca') tanca();
    if (a === 'ant') { fila = Math.max(taula.r1 + 1, fila - 1); pinta(); }
    if (a === 'seg') { fila = Math.min(ult + 1, fila + 1); pinta(); }
    if (a === 'nova') { fila = ult + 1; pinta(); panell.querySelector('.fitxa-camps textarea:not([readonly])')?.focus(); }
    if (a === 'elimina') {
      if (fila > ult) return;
      A.elimina('r', fila, 1);
      fila = Math.min(fila, Math.max(taula.r1 + 1, ultimaFila()));
      pinta();
    }
  });
  panell.querySelector('.fitxa-cerca').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const q = e.target.value.trim().toLowerCase(); if (!q) return;
    const f = A.full(), ult = ultimaFila();
    for (let i = 1; i <= ult - taula.r1; i++) {
      const r = taula.r1 + 1 + ((fila - taula.r1 - 1 + i) % (ult - taula.r1));
      for (let c = taula.c1; c <= taula.c2; c++) if (textCel(f, r, c).toLowerCase().includes(q)) { desaCanvis(); fila = r; pinta(); return; }
    }
    A.avis(T_('Cap resultat'));
  });
  // botó enrere / Esc
  panell.addEventListener('keydown', (e) => { if (e.key === 'Escape') { desaCanvis(); tanca(); } });
}
function pinta() {
  const f = A.full(), ult = ultimaFila();
  panell.querySelector('.fitxa-titol').textContent = fila > ult ? T_('Fila nova') : T_('Fila {a} de {n}', { a: fila - taula.r1, n: ult - taula.r1 });
  const camps = panell.querySelector('.fitxa-camps');
  camps.innerHTML = '';
  for (let c = taula.c1; c <= taula.c2; c++) {
    const nom = textCel(f, taula.r1, c) || A.nomCol(c);
    const k = fila * MAXC + c, cel = f.cel.get(k);
    const l = document.createElement('label');
    l.className = 'fitxa-camp';
    const sp = document.createElement('span'); sp.textContent = nom;
    const t = document.createElement('textarea');
    t.rows = 1; t.dataset.c = c;
    if (cel && cel.f) { t.value = textCel(f, fila, c); t.readOnly = true; t.title = '=' + cel.f; l.classList.add('formula'); }
    else t.value = textEditable(cel);
    t.dataset.orig = t.value;
    const num = cel && typeof valorCel(f, k, cel) === 'number';
    t.inputMode = num ? 'decimal' : 'text';
    t.addEventListener('input', () => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; });
    t.addEventListener('change', desaCanvis);
    t.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); const seg = t.closest('.fitxa-camp').nextElementSibling?.querySelector('textarea'); if (seg) seg.focus(); else t.blur(); } });
    l.append(sp, t);
    camps.appendChild(l);
    requestAnimationFrame(() => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; });
  }
  panell.querySelector('[data-a=elimina]').disabled = fila > ult;
  A.G.selecciona(fila, A.S.sel.c >= taula.c1 && A.S.sel.c <= taula.c2 ? A.S.sel.c : taula.c1);
  A.G.mostra(fila, taula.c1);
}
function desaCanvis() {
  if (!panell) return;
  const canvis = [...panell.querySelectorAll('.fitxa-camps textarea:not([readonly])')].filter((t) => t.value !== t.dataset.orig);
  if (!canvis.length) return;
  A.abansCels();
  for (const t of canvis) { A.posaCel(A.full(), fila, +t.dataset.c, t.value); t.dataset.orig = t.value; }
  A.despres();
}
