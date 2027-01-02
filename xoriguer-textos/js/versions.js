// Xoriguer Textos · historial de versions: còpies del document al dispositiu (IndexedDB), en desar, cada 5 minuts
// mentre s'escriu i en obrir-lo. Es poden veure i recuperar (abans es guarda l'estat actual, per poder tornar enrere).
import { fragmentDe } from '../vendor/editor.js';
import { T_, idioma } from './i18n.js';
import { $, avis, esc } from './util.js';

const DB = 'xoriguer-textos-versions';
const PER_DOC = 30, TOTAL = 300;
let C = null; // { ed, S, obreDialeg, restaura }
let darrera = { doc: null, hash: null }, cada = null;

function obreDB() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { const s = r.result.createObjectStore('v', { keyPath: 'id', autoIncrement: true }); s.createIndex('doc', 'doc'); s.createIndex('t', 't'); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function tx(mode, f) {
  const db = await obreDB();
  return new Promise((res, rej) => {
    const t = db.transaction('v', mode);
    const out = f(t.objectStore('v'));
    t.oncomplete = () => res(out?.result ?? out);
    t.onerror = () => rej(t.error);
  });
}
const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + ':' + s.length; }
export const clauDoc = () => C.S.cami || C.S.nom;

export function iniciaVersions(ctx) {
  C = ctx;
  clearInterval(cada);
  // còpia automàtica cada 5 minuts si hi ha canvis
  cada = setInterval(() => { if (C.S.modificat) guarda('automàtica'); }, 5 * 60 * 1000);
}

/** Desa una versió (si no és igual que la darrera d'aquest document) */
export async function guarda(motiu) {
  try {
    const json = C.ed.getJSON();
    const s = JSON.stringify(json) + JSON.stringify(C.S.xt || {});
    const doc = clauDoc();
    const h = hash(s);
    if (darrera.doc === doc && darrera.hash === h) return;
    const text = C.ed.state.doc.textBetween(0, C.ed.state.doc.content.size, ' ', ' ');
    if (!text.trim() && motiu !== 'abans') return;
    darrera = { doc, hash: h };
    await tx('readwrite', (st) => st.add({ doc, nom: C.S.nom, t: Date.now(), motiu, paraules: (text.match(/\p{L}+/gu) || []).length, json, xt: C.S.xt || {}, hash: h }));
    neteja(doc);
  } catch (e) { console.warn('versions', e); }
}

async function neteja(doc) {
  try {
    const db = await obreDB();
    const t = db.transaction('v', 'readwrite');
    const st = t.objectStore('v');
    const meves = await req(st.index('doc').getAllKeys(doc));
    for (const id of meves.slice(0, Math.max(0, meves.length - PER_DOC))) st.delete(id);
    const totes = await req(st.index('t').getAllKeys());
    for (const id of totes.slice(0, Math.max(0, totes.length - TOTAL))) st.delete(id);
  } catch { /* res */ }
}

async function llista(doc) {
  const db = await obreDB();
  const t = db.transaction('v', 'readonly');
  const v = await req(t.objectStore('v').index('doc').getAll(doc));
  return v.sort((a, b) => b.t - a.t);
}
async function documents() {
  const db = await obreDB();
  const v = await req(db.transaction('v', 'readonly').objectStore('v').getAll());
  const m = new Map();
  for (const x of v) { const a = m.get(x.doc); if (!a || a.t < x.t) m.set(x.doc, { doc: x.doc, nom: x.nom, t: x.t, n: (a?.n || 0) + 1 }); else a.n++; }
  return [...m.values()].sort((a, b) => b.t - a.t);
}

const MOTIUS = { desat: 'En desar', automàtica: 'Còpia automàtica', obert: 'En obrir-lo', abans: 'Abans de recuperar una versió' };
function quan(t) {
  const d = new Date(t), ara = new Date();
  const mateixDia = d.toDateString() === ara.toDateString();
  return mateixDia ? T_('Avui, {0}', d.toLocaleTimeString(idioma, { hour: '2-digit', minute: '2-digit' })) : d.toLocaleString(idioma, { dateStyle: 'medium', timeStyle: 'short' });
}

export async function dialegVersions(doc = clauDoc()) {
  let l;
  try { l = await llista(doc); } catch { l = []; }
  const docs = await documents().catch(() => []);
  const f = $('dlgForm');
  f.innerHTML = `<h3>${esc(T_('Historial de versions'))}</h3>
    <p class="nota">${esc(T_("Es desen al dispositiu en desar, en obrir el document i cada 5 minuts mentre escrius. Se'n guarden les 30 darreres de cada document."))}</p>
    ${docs.length > 1 ? `<label>${esc(T_('Document'))}<select id="verDoc">${docs.map((d) => `<option value="${esc(d.doc)}" ${d.doc === doc ? 'selected' : ''}>${esc(d.nom)} (${d.n})</option>`).join('')}</select></label>` : ''}
    <div class="versions">
      <div class="ver-llista" id="verLlista">${l.length ? l.map((v, i) => `<button type="button" data-id="${v.id}" class="${i ? '' : 'actiu'}"><b>${esc(quan(v.t))}</b><small>${esc(T_(MOTIUS[v.motiu] || v.motiu))} · ${esc(T_('{0} paraules', v.paraules.toLocaleString(idioma)))}</small></button>`).join('') : `<p class="nota">${esc(T_('Encara no hi ha cap versió desada d\'aquest document.'))}</p>`}</div>
      <div class="ver-vista tiptap" id="verVista"></div>
    </div>
    <div class="botons"><button value="">${esc(T_('Tanca'))}</button><button value="recupera" class="principal" ${l.length ? '' : 'disabled'}>${esc(T_('Recupera aquesta versió'))}</button></div>`;
  let triada = l[0] || null;
  const mostra = (v) => {
    triada = v;
    const el = $('verVista');
    el.replaceChildren();
    if (!v) return;
    try { el.append(fragmentDe(C.ed, v.json)); } catch { el.textContent = '—'; }
    f.querySelectorAll('#verLlista button').forEach((b) => b.classList.toggle('actiu', +b.dataset.id === v.id));
  };
  mostra(triada);
  $('verLlista').addEventListener('click', (e) => { const b = e.target.closest('button[data-id]'); if (b) mostra(l.find((x) => x.id === +b.dataset.id)); });
  $('verDoc')?.addEventListener('change', (e) => { $('dlg').close(''); setTimeout(() => dialegVersions(e.target.value), 0); });
  const r = await C.obreDialeg();
  if (r !== 'recupera' || !triada) return;
  await guarda('abans');
  C.restaura(triada);
  darrera = { doc: null, hash: null };
  avis(T_('Versió recuperada. Si no és la que volies, a l\'historial hi ha la d\'abans.'), 4500);
}
