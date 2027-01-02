// Desat automàtic sense núvol: cada pocs segons, si hi ha canvis, una còpia del llibre a l'IndexedDB del dispositiu.
// Si l'app es tanca, es penja o s'acaba la bateria, en tornar-la a obrir ofereix recuperar els canvis.
import { Err } from './formules.js';

let A = null, temps = 0, ultimaVersio = -1, ocupat = false;
const CLAU = 'actual';
let pDb = null;
function db() {
  if (!pDb) pDb = new Promise((ok, ko) => {
    const r = indexedDB.open('xoriguer-excel-recupera', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('copies');
    r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
  });
  return pDb;
}
async function op(mode, fn) {
  const d = await db();
  return new Promise((ok, ko) => { const t = d.transaction('copies', mode); const r = fn(t.objectStore('copies')); t.oncomplete = () => ok(r && r.result); t.onerror = () => ko(t.error); });
}

const netCel = (c) => (c.v instanceof Err ? { ...c, v: { __err: c.v.c } } : c);
const tornaCel = (c) => (c.v && c.v.__err ? { ...c, v: new Err(c.v.__err) } : c);
function serialitza() {
  const { ll, doc } = A.S;
  return {
    t: Date.now(), doc: { nom: doc.nom, tipus: doc.tipus, cami: doc.cami || null, id: doc.id },
    actiu: ll.actiu, vba: ll.vba || null, fontDef: ll.fontDef || null,
    fulls: ll.fulls.map((f) => ({ nom: f.nom, amagat: f.amagat, fixa: f.fixa, fusions: f.fusions, cols: [...f.cols], files: [...f.files],
      imatges: f.imatges || [], grafics: f.grafics || [], filtre: f.filtre || null, taules: f.taules || null, condicionals: f.condicionals || null,
      ampleDef: f.ampleDef || null, altDef: f.altDef || null, senseGraella: !!f.senseGraella, cel: [...f.cel].map(([k, c]) => [k, netCel(c)]) })),
  };
}
export function desserialitza(d, fullNou, recalculaExt) {
  const ll = { actiu: d.actiu, vba: d.vba || undefined, fontDef: d.fontDef || undefined, fulls: [] };
  for (const x of d.fulls) {
    const f = fullNou(x.nom);
    Object.assign(f, { amagat: x.amagat, fixa: x.fixa, fusions: x.fusions, cols: new Map(x.cols), files: new Map(x.files), imatges: x.imatges || [], grafics: x.grafics || [], filtre: x.filtre || null });
    if (x.taules) f.taules = x.taules; if (x.condicionals) f.condicionals = x.condicionals;
    if (x.ampleDef) f.ampleDef = x.ampleDef; if (x.altDef) f.altDef = x.altDef; if (x.senseGraella) f.senseGraella = true;
    f.cel = new Map(x.cel.map(([k, c]) => [k, tornaCel(c)]));
    recalculaExt(f);
    ll.fulls.push(f);
  }
  return ll;
}

async function desaAra() {
  if (ocupat || !A.S.ll || !A.S.doc?.modificat || A.S.versio === ultimaVersio) return;
  ocupat = true;
  try { const v = A.S.versio; await op('readwrite', (s) => s.put(serialitza(), CLAU)); ultimaVersio = v; } catch (e) { console.warn('desat automàtic', e); }
  ocupat = false;
}
export function oblida() { ultimaVersio = -1; op('readwrite', (s) => s.delete(CLAU)).catch(() => {}); }
export async function pendent() { try { return await op('readonly', (s) => s.get(CLAU)); } catch { return null; } }

export function inicia(api) {
  A = api;
  const cicle = () => {
    clearTimeout(temps);
    const n = A.S.ll ? A.S.ll.fulls.reduce((s, f) => s + f.cel.size, 0) : 0;
    temps = setTimeout(() => { (window.requestIdleCallback || setTimeout)(() => desaAra().finally(cicle)); }, n > 300000 ? 120000 : n > 50000 ? 45000 : 15000);
  };
  cicle();
  // en anar a segon pla (mòbil) o tancar la pestanya, es desa de seguida
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') desaAra(); });
  window.addEventListener('pagehide', () => desaAra());
}
export const desaJa = () => desaAra();
