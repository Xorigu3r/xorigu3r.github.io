// Tot el que depèn de la plataforma: obrir, desar, compartir i recents.
//  - Escriptori (Electron): window.xpEscriptori (preload.js) amb diàlegs natius i camins reals.
//  - Android / iOS (Capacitor): Filesystem + Share.
//  - Web (PWA): File System Access si n'hi ha (Chrome/Edge), si no <input> i descàrrega.
import { T_, avis } from './util.js';

export const ESC = window.xpEscriptori || null;
const CAP = window.Capacitor;
export const NATIU = !!(CAP && CAP.isNativePlatform && CAP.isNativePlatform());
export const PLATAFORMA = ESC ? (ESC.plataforma || 'windows') : NATIU ? CAP.getPlatform() : 'web';
const FS = NATIU ? CAP.Plugins.Filesystem : null;
const SHARE = NATIU ? CAP.Plugins.Share : null;
const CARPETA = 'Xoriguer PDF';

const tipusPdf = [{ description: 'PDF', accept: { 'application/pdf': ['.pdf'] } }];

/** Tria un o més fitxers. Retorna [{nom, dades: Uint8Array, cami?, handle?}] */
export async function triaFitxers({ multiples = false, accept = 'application/pdf,.pdf', imatges = false } = {}) {
  if (ESC && !imatges) {
    const r = await ESC.obreDialeg({ multiples, imatges });
    return (r || []).map((f) => ({ nom: f.nom, dades: new Uint8Array(f.dades), cami: f.cami }));
  }
  if (window.showOpenFilePicker && !NATIU && !imatges && !ESC) {
    try {
      const hs = await window.showOpenFilePicker({ multiple: multiples, types: tipusPdf, excludeAcceptAllOption: false });
      const out = [];
      for (const h of hs) { const f = await h.getFile(); out.push({ nom: f.name, dades: new Uint8Array(await f.arrayBuffer()), handle: h }); }
      return out;
    } catch (e) { if (e.name === 'AbortError') return []; /* si falla, l'input */ }
  }
  return new Promise((resol) => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = accept; inp.multiple = multiples;
    inp.onchange = async () => {
      const out = [];
      for (const f of inp.files) out.push({ nom: f.name, dades: new Uint8Array(await f.arrayBuffer()), cami: ESC?.camiDe?.(f) || undefined, tipus: f.type });
      resol(out);
    };
    inp.addEventListener('cancel', () => resol([]));
    inp.click();
  });
}

async function escriuNatiu(nom, dades) {
  // en trossos de 3 MB per no saturar el pont
  const path = `${CARPETA}/${nom}`;
  const TROS = 3 * 1024 * 1024;
  for (let i = 0; i < dades.length || i === 0; i += TROS) {
    const b64 = b64De(dades.subarray(i, i + TROS));
    if (i === 0) await FS.writeFile({ path, data: b64, directory: 'DOCUMENTS', recursive: true });
    else await FS.appendFile({ path, data: b64, directory: 'DOCUMENTS' });
    if (!dades.length) break;
  }
  return path;
}
function b64De(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}

function descarrega(blob, nom) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nom;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

/** Desa el PDF. com=true sempre pregunta on. Retorna {nom, cami?, handle?} o null si es cancel·la. */
export async function desaPdf(dades, nom, { com = false, cami, handle } = {}) {
  if (ESC) {
    if (!com && cami) { await ESC.desa(cami, dades); return { nom, cami }; }
    const c = await ESC.desaDialeg({ nom, dades, filtres: [{ name: 'PDF', extensions: ['pdf'] }] });
    return c ? { nom: c.split(/[\\/]/).pop(), cami: c } : null;
  }
  if (NATIU) {
    const p = await escriuNatiu(nom, dades);
    avis(T_('Desat a Documents/{p}', { p }), 4500);
    return { nom };
  }
  if (!com && handle) {
    try {
      if ((await handle.queryPermission?.({ mode: 'readwrite' })) !== 'granted') await handle.requestPermission?.({ mode: 'readwrite' });
      const w = await handle.createWritable(); await w.write(dades); await w.close();
      return { nom: handle.name, handle };
    } catch (e) { if (e.name === 'AbortError') return null; console.warn(e); }
  }
  if (window.showSaveFilePicker) {
    try {
      const h = await window.showSaveFilePicker({ suggestedName: nom, types: tipusPdf });
      const w = await h.createWritable(); await w.write(dades); await w.close();
      return { nom: h.name, handle: h };
    } catch (e) { if (e.name === 'AbortError') return null; console.warn(e); }
  }
  descarrega(new Blob([dades], { type: 'application/pdf' }), nom);
  return { nom };
}

/** Desa qualsevol fitxer (exportacions). */
export async function desaFitxer(dades, nom, mime = 'application/octet-stream') {
  const u8 = dades instanceof Uint8Array ? dades : new Uint8Array(await dades.arrayBuffer());
  if (ESC) {
    const ext = nom.split('.').pop();
    const c = await ESC.desaDialeg({ nom, dades: u8, filtres: [{ name: ext.toUpperCase(), extensions: [ext] }] });
    return !!c;
  }
  if (NATIU) { const p = await escriuNatiu(nom, u8); avis(T_('Desat a Documents/{p}', { p }), 4500); return true; }
  if (window.showSaveFilePicker) {
    try {
      const ext = '.' + nom.split('.').pop();
      const h = await window.showSaveFilePicker({ suggestedName: nom, types: [{ description: ext.toUpperCase(), accept: { [mime]: [ext] } }] });
      const w = await h.createWritable(); await w.write(u8); await w.close();
      return true;
    } catch (e) { if (e.name === 'AbortError') return false; }
  }
  descarrega(new Blob([u8], { type: mime }), nom);
  return true;
}

export async function comparteix(dades, nom, mime = 'application/pdf') {
  if (NATIU) {
    const r = await FS.writeFile({ path: nom, data: b64De(dades), directory: 'CACHE' });
    await SHARE.share({ title: nom, files: [r.uri] });
    return;
  }
  const f = new File([dades], nom, { type: mime });
  if (navigator.canShare && navigator.canShare({ files: [f] })) {
    try { await navigator.share({ files: [f], title: nom }); } catch (e) { if (e.name !== 'AbortError') throw e; }
    return;
  }
  if (ESC) { await ESC.mostraCarpeta?.(); }
  await desaFitxer(dades, nom, mime);
}

export const potCompartir = () => NATIU || !!navigator.canShare;

// ---------- recents (IndexedDB) ----------
let dbP = null;
function db() {
  if (!dbP) dbP = new Promise((res, rej) => {
    const r = indexedDB.open('xoriguer-pdf', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('recents', { keyPath: 'id' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  return dbP;
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction('recents', mode); const s = t.objectStore('recents');
    const r = fn(s); t.oncomplete = () => res(r?.result); t.onerror = () => rej(t.error);
  });
}
const MAX_RECENTS = 12;
const MAX_BYTES_RECENT = 80 * 1024 * 1024;

export async function recents() {
  try { const l = (await tx('readonly', (s) => s.getAll())) || []; return l.sort((a, b) => b.t - a.t); } catch { return []; }
}
export async function desaRecent(r) {
  try {
    const prev = await tx('readonly', (s) => s.get(r.id));
    const nou = { ...(prev || {}), ...r, t: Date.now() };
    if (nou.dades && (ESC && nou.cami || nou.dades.length > MAX_BYTES_RECENT)) delete nou.dades;
    await tx('readwrite', (s) => s.put(nou));
    const l = await recents();
    for (const x of l.slice(MAX_RECENTS)) await tx('readwrite', (s) => s.delete(x.id));
  } catch (e) { console.warn('recents', e); }
}
export async function actualitzaRecent(id, camps) {
  try { const p = await tx('readonly', (s) => s.get(id)); if (p) await tx('readwrite', (s) => s.put({ ...p, ...camps })); } catch { /* res */ }
}
export async function treuRecent(id) { try { await tx('readwrite', (s) => s.delete(id)); } catch { /* res */ } }
export async function esborraRecents() { try { await tx('readwrite', (s) => s.clear()); } catch { /* res */ } }
export async function dadesRecent(r) {
  if (r.dades) return r.dades;
  if (ESC && r.cami) { const d = await ESC.llegeix(r.cami); return d ? new Uint8Array(d) : null; }
  return null;
}
