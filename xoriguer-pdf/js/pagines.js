// Mode «Pàgines»: graella de miniatures per organitzar el document.
import { E, on } from './estat.js';
import { $, T_, avis, esc, nomSenseExt, confirma } from './util.js';
import { miniatura, copiaCanvas } from './panells.js';
import { aplicaABytes, bytesFinals } from './document.js';
import { refaPagines, carrega, imatgeCompatible, nouDeVarisPagines, desaDoc } from './escriptura.js';
import { triaFitxers, desaFitxer } from './plataforma.js';
import { vesA } from './visor.js';

let sel = new Set();
let ultimClic = null;

export function obreOrganitzador() {
  $('organitza').hidden = false;
  pinta();
}
export function tancaOrganitzador() { $('organitza').hidden = true; }
const obert = () => !$('organitza').hidden;

function pinta() {
  if (!E.doc) return;
  const g = $('organitza');
  const n = E.doc.pdf.numPages;
  sel = new Set([...sel].filter((i) => i < n));
  g.innerHTML = '';
  const frag = document.createDocumentFragment();
  const obs = new IntersectionObserver((ents) => {
    for (const e of ents) {
      if (!e.isIntersecting) continue;
      obs.unobserve(e.target);
      const i = +e.target.dataset.i;
      miniatura(i).then((c) => { if (c && e.target.isConnected) e.target.querySelector('.mini-full').replaceChildren(copiaCanvas(c)); });
    }
  }, { root: g, rootMargin: '400px' });
  for (let i = 0; i < n; i++) {
    const b = document.createElement('div');
    b.className = 'org-pag' + (sel.has(i) ? ' sel' : ''); b.dataset.i = i; b.tabIndex = 0;
    b.innerHTML = `<div class="mini-full"></div><span class="marc-sel"></span><span>${i + 1}</span>`;
    frag.appendChild(b); obs.observe(b);
  }
  g.appendChild(frag);
  compte();
}
function compte() {
  $('pag-sel-compte').textContent = sel.size ? T_('{n} triades', { n: sel.size }) : T_('Toca les pàgines per triar-les; arrossega-les per canviar l\'ordre');
  document.querySelectorAll('.org-pag').forEach((b) => b.classList.toggle('sel', sel.has(+b.dataset.i)));
}

// ---------- clics i arrossegar ----------
let drag = null;
$('organitza').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('.org-pag'); if (!b || e.button > 0) return;
  drag = { b, i: +b.dataset.i, x: e.clientX, y: e.clientY, actiu: false, id: e.pointerId };
});
window.addEventListener('pointermove', (e) => {
  if (!drag) return;
  if (!drag.actiu) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
    drag.actiu = true;
    if (!sel.has(drag.i)) { sel = new Set([drag.i]); compte(); }
    const c = drag.b.querySelector('canvas');
    const f = document.createElement('div'); f.className = 'org-fantasma';
    if (c) f.appendChild(copiaCanvas(c)); else f.textContent = drag.i + 1;
    f.querySelector('canvas')?.style.setProperty('width', '100%');
    document.body.appendChild(f); drag.f = f;
    document.querySelectorAll('.org-pag').forEach((x) => { if (sel.has(+x.dataset.i)) x.classList.add('arrossegat'); });
  }
  drag.f.style.left = e.clientX - 50 + 'px'; drag.f.style.top = e.clientY - 60 + 'px';
  document.querySelectorAll('.desti-abans, .desti-despres').forEach((x) => x.classList.remove('desti-abans', 'desti-despres'));
  const sota = document.elementFromPoint(e.clientX, e.clientY)?.closest('.org-pag');
  drag.desti = null;
  if (sota) {
    const r = sota.getBoundingClientRect(); const despres = e.clientX > r.left + r.width / 2;
    sota.classList.add(despres ? 'desti-despres' : 'desti-abans');
    drag.desti = +sota.dataset.i + (despres ? 1 : 0);
  }
  // desplaçament automàtic
  const g = $('organitza').getBoundingClientRect();
  if (e.clientY < g.top + 50) $('organitza').scrollTop -= 14; else if (e.clientY > g.bottom - 50) $('organitza').scrollTop += 14;
});
window.addEventListener('pointerup', (e) => {
  if (!drag) return;
  const d = drag; drag = null;
  if (!d.actiu) { clic(d.i, e); return; }
  d.f.remove();
  document.querySelectorAll('.arrossegat, .desti-abans, .desti-despres').forEach((x) => x.classList.remove('arrossegat', 'desti-abans', 'desti-despres'));
  if (d.desti != null) mouSeleccio(d.desti);
});
$('organitza').addEventListener('dblclick', (e) => {
  const b = e.target.closest('.org-pag'); if (!b) return;
  document.querySelector('[data-mode=llegeix]').click();
  vesA(+b.dataset.i + 1);
});
$('organitza').addEventListener('keydown', (e) => {
  const b = e.target.closest('.org-pag'); if (!b) return;
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); clic(+b.dataset.i, e); }
  if (e.key === 'Delete') accio('esborra');
});
function clic(i, e) {
  if (e.shiftKey && ultimClic != null) { const [a, b] = [Math.min(ultimClic, i), Math.max(ultimClic, i)]; for (let k = a; k <= b; k++) sel.add(k); } else if (sel.has(i)) sel.delete(i); else sel.add(i);
  ultimClic = i;
  compte();
}

// ---------- operacions ----------
const llista = () => Array.from({ length: E.doc.pdf.numPages }, (_, i) => ({ src: i }));
/** Aplica una llista d'entrades i torna a mapar les anotacions; novaSel: posicions que quedaran triades. */
async function aplica(entrades, novaSel, titol) {
  const mapa = new Map();
  entrades.forEach((e, k) => { if (e.src != null && !mapa.has(e.src)) mapa.set(e.src, k); });
  const ok = await aplicaABytes(async (doc) => {
    for (const e of entrades) if (e.extBytes) e.ext = await carrega(e.extBytes);
    await refaPagines(doc, entrades);
  }, { titol, mapa: (anots) => anots.filter((a) => mapa.has(a.pag)).map((a) => ({ ...a, pag: mapa.get(a.pag) })) });
  if (ok) { sel = new Set(novaSel || []); if (obert()) pinta(); }
  return ok;
}
function calTriar() { if (!sel.size) { avis(T_('Primer toca les pàgines que vols fer servir.')); return true; } return false; }

export async function accio(a) {
  if (!E.doc) return;
  const n = E.doc.pdf.numPages;
  const triades = [...sel].sort((x, y) => x - y);
  switch (a) {
    case 'tot': sel = new Set(Array.from({ length: n }, (_, i) => i)); compte(); break;
    case 'cap': sel.clear(); compte(); break;
    case 'gira': case 'giraesq': {
      if (calTriar()) return;
      const rot = a === 'gira' ? 90 : -90;
      await aplica(llista().map((e) => (sel.has(e.src) ? { ...e, rot } : e)), triades, T_('Girant…'));
      break;
    }
    case 'esborra': {
      if (calTriar()) return;
      if (sel.size >= n) { avis(T_('No pots esborrar totes les pàgines.')); return; }
      if (!(await confirma(T_('Esborra pàgines'), T_('Vols esborrar {n} pàgines? Ho pots desfer amb Desfés.', { n: sel.size }), T_('Esborra'), true))) return;
      await aplica(llista().filter((e) => !sel.has(e.src)), [], T_('Esborrant…'));
      break;
    }
    case 'duplica': {
      if (calTriar()) return;
      const ent = []; const nova = [];
      for (const e of llista()) { ent.push(e); if (sel.has(e.src)) { nova.push(ent.length); ent.push({ src: e.src }); } }
      await aplica(ent, nova, T_('Duplicant…'));
      break;
    }
    case 'extreu': {
      if (calTriar()) return;
      const bytes = await bytesFinals({ xifrat: false });
      const nou = await nouDeVarisPagines({ bytes, contrasenya: E.doc.contrasenya }, triades);
      const out = await desaDoc(nou);
      const rang = triades.length === 1 ? triades[0] + 1 : `${triades[0] + 1}-${triades[triades.length - 1] + 1}`;
      await desaFitxer(out, `${nomSenseExt(E.doc.nom)} (${T_('pàgines')} ${rang}).pdf`, 'application/pdf');
      break;
    }
    case 'blanc': {
      const despres = triades.length ? triades[triades.length - 1] : n - 1;
      const pv = E.viewer.getPageView(despres);
      const [w, h] = pv?.pdfPage ? [pv.pdfPage.view[2] - pv.pdfPage.view[0], pv.pdfPage.view[3] - pv.pdfPage.view[1]] : [595.28, 841.89];
      const ent = llista(); ent.splice(despres + 1, 0, { blanc: [w, h] });
      await aplica(ent, [despres + 1], T_('Inserint…'));
      break;
    }
    case 'fitxer': {
      const fs = await triaFitxers({ multiples: true, accept: 'application/pdf,.pdf,image/*', imatges: true });
      if (!fs.length) return;
      const despres = triades.length ? triades[triades.length - 1] : n - 1;
      const noves = [];
      for (const f of fs) {
        if (/\.pdf$/i.test(f.nom) || f.tipus === 'application/pdf') {
          let ext;
          try { ext = await carrega(f.dades); } catch { avis(T_('No s\'ha pogut llegir {n}', { n: f.nom })); continue; }
          for (let i = 0; i < ext.getPageCount(); i++) noves.push({ extBytes: f.dades, i });
        } else {
          const tipus = f.tipus || 'image/' + f.nom.split('.').pop();
          noves.push({ img: await imatgeCompatible(f.dades, tipus) });
        }
      }
      // un sol PDFDocument per fitxer extern
      const docs = new Map();
      for (const e of noves) if (e.extBytes) { if (!docs.has(e.extBytes)) docs.set(e.extBytes, null); }
      const ent = llista(); ent.splice(despres + 1, 0, ...noves);
      const pos = noves.map((_, k) => despres + 1 + k);
      const mapa = new Map(); ent.forEach((e, k) => { if (e.src != null && !mapa.has(e.src)) mapa.set(e.src, k); });
      const ok = await aplicaABytes(async (doc) => {
        for (const b of docs.keys()) docs.set(b, await carrega(b));
        for (const e of ent) if (e.extBytes) e.ext = docs.get(e.extBytes);
        await refaPagines(doc, ent);
      }, { titol: T_('Inserint…'), mapa: (anots) => anots.map((a) => ({ ...a, pag: mapa.get(a.pag) })) });
      if (ok) { sel = new Set(pos); if (obert()) pinta(); }
      break;
    }
    default: break;
  }
}

async function mouSeleccio(desti) {
  const triades = [...sel].sort((x, y) => x - y);
  const resta = llista().filter((e) => !sel.has(e.src));
  const abans = triades.filter((i) => i < desti).length;
  const pos = desti - abans;
  const ent = [...resta.slice(0, pos), ...triades.map((src) => ({ src })), ...resta.slice(pos)];
  if (ent.every((e, k) => e.src === k)) return;
  await aplica(ent, triades.map((_, k) => pos + k), T_('Canviant l\'ordre…'));
}

on('doc-recarregat', () => { if (obert()) pinta(); });
on('doc-tancat', () => { sel.clear(); tancaOrganitzador(); });
on('doc-canviat', () => { sel.clear(); });
export function netejaSeleccio() { sel.clear(); }
export const seleccioPagines = () => [...sel].sort((a, b) => a - b);
export { esc };
