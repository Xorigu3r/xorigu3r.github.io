// Tot el que depèn de la plataforma: obrir enllaços, triar, desar i compartir fitxers, secrets i correu.
//  - Escriptori (Electron): window.xfcEscriptori (escriptori/preload.js).
//  - Android (Capacitor): App, Filesystem, Share.
//  - Web (PWA): el que deixa fer el navegador.
import { T_, avis, b64De } from './util.js';
import { creaZip } from './zip.js';

export const ESC = window.xfcEscriptori || null;
const CAP = window.Capacitor;
export const NATIU = !!(CAP && CAP.isNativePlatform && CAP.isNativePlatform());
export const PLATAFORMA = ESC ? (ESC.plataforma || 'windows') : NATIU ? CAP.getPlatform() : 'web';
export const P = NATIU ? CAP.Plugins : {};
export const CARPETA = 'Xoriguer Facturació';

export function obreExtern(url) {
  if (ESC) return ESC.obreExtern(url);
  if (NATIU && P.Browser) return P.Browser.open({ url });
  window.open(url, '_blank', 'noopener');
}

/** Tria fitxers de l'aparell. Retorna [{nom, tipus, dades}] */
export function triaFitxers({ accept = '*/*', multiples = true } = {}) {
  return new Promise((resol) => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = accept; inp.multiple = multiples;
    inp.onchange = async () => {
      const out = [];
      for (const f of inp.files) out.push({ nom: f.name, tipus: f.type, dades: new Uint8Array(await f.arrayBuffer()) });
      resol(out);
    };
    inp.addEventListener('cancel', () => resol([]));
    inp.click();
  });
}

async function escriuNatiu(path, dades, directory = 'DOCUMENTS') {
  const TROS = 3 * 1024 * 1024;
  for (let i = 0; i < dades.length || i === 0; i += TROS) {
    const b64 = b64De(dades.subarray(i, i + TROS));
    if (i === 0) await P.Filesystem.writeFile({ path, data: b64, directory, recursive: true });
    else await P.Filesystem.appendFile({ path, data: b64, directory });
    if (!dades.length) break;
  }
  return path;
}

function descarrega(blob, nom) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nom;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

/** Desa un fitxer preguntant on (escriptori) o a Documents/Xoriguer Facturació (Android) o a Baixades (web).
 *  Retorna el camí (o un text que diu on) o null si s'ha cancel·lat. */
export async function desaFitxer(dades, nom, mime = 'application/octet-stream', sub = '') {
  if (ESC) return ESC.desaDialeg({ nom, dades, sub });
  if (NATIU) {
    try { await P.Filesystem.requestPermissions?.(); } catch { /* Android 11+: no cal */ }
    const p = await escriuNatiu(`${CARPETA}/${sub ? sub + '/' : ''}${nom}`, dades);
    avis(T_('Desat a Documents/{p}', { p }), 4500);
    return 'Documents/' + p;
  }
  descarrega(new Blob([dades], { type: mime }), nom);
  return T_('Baixades');
}

/** Desa sense preguntar (escriptori: Documents\Xoriguer Facturació\<sub>\nom). Retorna el camí o null. */
export async function desaAuto(sub, nom, dades) {
  if (ESC) return ESC.desaAuto(sub, nom, dades);
  if (NATIU) {
    try { await P.Filesystem.requestPermissions?.(); } catch { /* res */ }
    return 'Documents/' + (await escriuNatiu(`${CARPETA}/${sub}/${nom}`, dades));
  }
  return null;
}

/** Desa diversos fitxers junts: carpeta (escriptori/Android) o ZIP (web). */
export async function desaVarios(sub, fitxers, nomZip) {
  if (ESC) { const dir = await ESC.desaCarpeta(sub, fitxers); if (dir) ESC.obreCarpeta(dir); return dir; }
  if (NATIU) {
    for (const f of fitxers) await escriuNatiu(`${CARPETA}/${sub}/${f.nom}`, f.dades);
    return `Documents/${CARPETA}/${sub}`;
  }
  const zip = await creaZip(fitxers);
  descarrega(new Blob([zip], { type: 'application/zip' }), nomZip || `${sub}.zip`);
  return T_('Baixades');
}

/** Comparteix fitxers amb una altra app (correu, WhatsApp…). Retorna true si s'ha pogut obrir. */
export async function comparteix(fitxers, { titol = '', text = '' } = {}) {
  if (NATIU && P.Share) {
    const uris = [];
    for (const f of fitxers) { const r = await P.Filesystem.writeFile({ path: 'comparteix/' + f.nom, data: b64De(f.dades), directory: 'CACHE', recursive: true }); uris.push(r.uri); }
    try { await P.Share.share({ title: titol || fitxers[0]?.nom, text, files: uris, dialogTitle: titol }); } catch (e) { if (!/cancel/i.test(e?.message || '')) throw e; }
    return true;
  }
  const fs = fitxers.map((f) => new File([f.dades], f.nom, { type: f.tipus || 'application/pdf' }));
  if (!ESC && navigator.canShare && navigator.canShare({ files: fs })) {
    try { await navigator.share({ files: fs, title: titol, text }); } catch (e) { if (e.name !== 'AbortError') throw e; }
    return true;
  }
  return false;
}
export const potCompartir = () => NATIU || (!ESC && !!navigator.canShare && (() => { try { return navigator.canShare({ files: [new File([new Uint8Array(1)], 'a.pdf', { type: 'application/pdf' })] }); } catch { return false; } })());

/** Obre un PDF amb el programa del sistema (escriptori). */
export async function obreAmbSistema(dades, nom) {
  if (ESC) return ESC.obreTemporal(nom, dades);
  return false;
}

/** Guarda un secret (contrasenya del correu). A l'escriptori, xifrat amb la clau de l'usuari de Windows. */
export async function desaSecret(k, v) {
  const text = v == null ? '' : JSON.stringify(v);
  try {
    if (ESC?.xifra && text) { const x = await ESC.xifra(text); if (x) { localStorage.setItem('xfc.s.' + k, 'x:' + x); return; } }
    if (text) localStorage.setItem('xfc.s.' + k, 'p:' + text); else localStorage.removeItem('xfc.s.' + k);
  } catch { /* res */ }
}
export async function llegeixSecret(k) {
  try {
    const s = localStorage.getItem('xfc.s.' + k);
    if (!s) return null;
    if (s.startsWith('x:')) return ESC?.desxifra ? JSON.parse(await ESC.desxifra(s.slice(2))) : null;
    return JSON.parse(s.slice(2));
  } catch { return null; }
}
export const b64 = (u8) => b64De(u8);
