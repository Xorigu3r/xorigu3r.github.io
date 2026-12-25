// Tot el que depèn de la plataforma: obrir, desar, compartir i recents.
//  - Escriptori (Electron): window.xtEscriptori (preload.js) amb diàlegs natius i camins reals.
//  - Android (Capacitor): Filesystem + Share (desa a Documents/Textos).
//  - Web (PWA): File System Access si n'hi ha (Chrome/Edge), si no <input> i descàrrega.
import { T_, avis } from './util.js';

export const ESC = window.xtEscriptori || null;
const CAP = window.Capacitor;
export const NATIU = !!(CAP && CAP.isNativePlatform && CAP.isNativePlatform());
export const PLATAFORMA = ESC ? (ESC.plataforma || 'windows') : NATIU ? CAP.getPlatform() : 'web';
const FS = NATIU ? CAP.Plugins.Filesystem : null;
const SHARE = NATIU ? CAP.Plugins.Share : null;
const CARPETA = 'Textos';

export const EXTENSIONS = ['docx', 'docm', 'dotx', 'dotm', 'doc', 'odt', 'ott', 'fodt', 'rtf', 'md', 'markdown', 'txt', 'html', 'htm'];
export const ACCEPT = EXTENSIONS.map((e) => '.' + e).join(',') + ',application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword,application/vnd.oasis.opendocument.text,application/rtf,text/plain,text/markdown,text/html';
export const MIMES = {
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', docm: 'application/vnd.ms-word.document.macroEnabled.12',
  dotx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.template', dotm: 'application/vnd.ms-word.template.macroEnabled.12',
  odt: 'application/vnd.oasis.opendocument.text', ott: 'application/vnd.oasis.opendocument.text-template', rtf: 'application/rtf',
  md: 'text/markdown', txt: 'text/plain', html: 'text/html', pdf: 'application/pdf', epub: 'application/epub+zip',
};

/** Tria un fitxer. Retorna [{nom, dades: Uint8Array, cami?, handle?}] */
export async function triaFitxers({ multiples = false } = {}) {
  if (ESC) {
    const r = await ESC.obreDialeg({ multiples });
    return (r || []).map((f) => ({ nom: f.nom, dades: new Uint8Array(f.dades), cami: f.cami }));
  }
  if (window.showOpenFilePicker && !NATIU) {
    try {
      const hs = await window.showOpenFilePicker({ multiple: multiples, types: [{ description: T_('Documents'), accept: { 'application/octet-stream': EXTENSIONS.map((e) => '.' + e) } }] });
      const out = [];
      for (const h of hs) { const f = await h.getFile(); out.push({ nom: f.name, dades: new Uint8Array(await f.arrayBuffer()), handle: h }); }
      return out;
    } catch (e) { if (e.name === 'AbortError') return []; /* si falla, l'input */ }
  }
  return new Promise((resol) => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.multiple = multiples;
    // a Android, amb accept=extensions alguns selectors amaguen els fitxers: millor sense filtre
    if (!NATIU) inp.accept = ACCEPT;
    inp.onchange = async () => {
      const out = [];
      for (const f of inp.files) out.push({ nom: f.name, dades: new Uint8Array(await f.arrayBuffer()), cami: ESC?.camiDe?.(f) || undefined });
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
export function b64De(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}
export function deB64(b64) {
  const bin = atob(b64); const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return u8;
}

function descarrega(blob, nom) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nom;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

/** Desa el document. com=true sempre pregunta on. Retorna {nom, cami?, handle?} o null si es cancel·la. */
export async function desaDoc(dades, nom, { com = false, cami, handle } = {}) {
  const ext = (nom.split('.').pop() || 'docx').toLowerCase();
  const mime = MIMES[ext] || 'application/octet-stream';
  if (ESC) {
    if (!com && cami) { await ESC.desa(cami, dades); return { nom, cami }; }
    const c = await ESC.desaDialeg({ nom, dades, filtres: [{ name: ext.toUpperCase(), extensions: [ext] }] });
    return c ? { nom: c.split(/[\\/]/).pop(), cami: c } : null;
  }
  if (NATIU) {
    const p = await escriuNatiu(nom, dades);
    avis(T_('Desat a Documents/{0}', p), 4500);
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
      const h = await window.showSaveFilePicker({ suggestedName: nom, types: [{ description: ext.toUpperCase(), accept: { [mime]: ['.' + ext] } }] });
      const w = await h.createWritable(); await w.write(dades); await w.close();
      return { nom: h.name, handle: h };
    } catch (e) { if (e.name === 'AbortError') return null; console.warn(e); }
  }
  descarrega(new Blob([dades], { type: mime }), nom);
  return { nom };
}

export async function comparteix(dades, nom) {
  const ext = (nom.split('.').pop() || '').toLowerCase();
  const mime = MIMES[ext] || 'application/octet-stream';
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
  await desaDoc(dades, nom, { com: true });
}
export const potCompartir = () => NATIU || !!navigator.canShare;

// ---------- recents (IndexedDB) ----------
let dbP = null;
function db() {
  if (!dbP) dbP = new Promise((res, rej) => {
    const r = indexedDB.open('xoriguer-textos-recents', 1);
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
const MAX_BYTES_RECENT = 40 * 1024 * 1024;

export async function recents() {
  try { const l = (await tx('readonly', (s) => s.getAll())) || []; return l.sort((a, b) => b.t - a.t); } catch { return []; }
}
export async function desaRecent(r) {
  try {
    const prev = await tx('readonly', (s) => s.get(r.id));
    const nou = { ...(prev || {}), ...r, t: Date.now() };
    if (nou.dades && ((ESC && nou.cami) || nou.dades.length > MAX_BYTES_RECENT)) delete nou.dades;
    await tx('readwrite', (s) => s.put(nou));
    const l = await recents();
    for (const x of l.slice(MAX_RECENTS)) await tx('readwrite', (s) => s.delete(x.id));
  } catch (e) { console.warn('recents', e); }
}
export async function treuRecent(id) { try { await tx('readwrite', (s) => s.delete(id)); } catch { /* res */ } }
export async function esborraRecents() { try { await tx('readwrite', (s) => s.clear()); } catch { /* res */ } }
export async function dadesRecent(r) {
  if (ESC && r.cami) { const d = await ESC.llegeix(r.cami); if (d) return new Uint8Array(d); }
  if (r.dades) return r.dades;
  return null;
}
