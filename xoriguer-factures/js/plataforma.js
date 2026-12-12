// Tot el que depèn de la plataforma: obrir enllaços, peticions sense CORS, triar i desar fitxers.
//  - Escriptori (Electron): window.xfEscriptori (escriptori/preload.js).
//  - Android (Capacitor): Browser, App, Filesystem, Share, CapacitorHttp, LocalNotifications.
//  - Web (PWA): el que deixa fer el navegador.
import { T_, avis, b64De } from './util.js';
import { creaZip } from './zip.js';

export const ESC = window.xfEscriptori || null;
const CAP = window.Capacitor;
export const NATIU = !!(CAP && CAP.isNativePlatform && CAP.isNativePlatform());
export const PLATAFORMA = ESC ? (ESC.plataforma || 'windows') : NATIU ? CAP.getPlatform() : 'web';
export const P = NATIU ? CAP.Plugins : {};
const CARPETA = 'Xoriguer Factures';

/** Obre una adreça al navegador del sistema. */
export function obreExtern(url) {
  // només http(s) (l'adreça pot venir del correu o de versio.json: res de javascript: ni data:)
  if (!/^https?:\/\//i.test(String(url || ''))) return;
  if (ESC) return ESC.obreExtern(url);
  if (NATIU && P.Browser) return P.Browser.open({ url });
  window.open(url, '_blank', 'noopener');
}

/** POST application/x-www-form-urlencoded que torna JSON (servidor d'inici de sessió de Microsoft).
 *  A l'escriptori i a Android es fa des de fora de la web (sense capçalera Origin), com una app instal·lada. */
export async function postForm(url, params) {
  const cos = new URLSearchParams(params).toString();
  if (ESC) {
    const r = await ESC.postForm(url, cos);
    return { status: r.status, json: JSON.parse(r.text || '{}') };
  }
  if (NATIU && P.CapacitorHttp) {
    const r = await P.CapacitorHttp.request({ url, method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, data: cos });
    return { status: r.status, json: typeof r.data === 'string' ? JSON.parse(r.data || '{}') : r.data };
  }
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: cos });
  return { status: r.status, json: await r.json().catch(() => ({})) };
}

/** Tria fitxers de l'aparell. Retorna [{nom, tipus, dades}] */
export function triaFitxers({ accept = 'application/pdf,.pdf', multiples = true, captura = false } = {}) {
  return new Promise((resol) => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = accept; inp.multiple = multiples;
    if (captura) inp.setAttribute('capture', 'environment');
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
  const TROS = 3 * 1024 * 1024; // en trossos per no saturar el pont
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

/** Desa diversos fitxers en una subcarpeta («Xoriguer Factures/<sub>»). Retorna un text que diu on, o null. */
export async function desaCarpeta(sub, fitxers, nomZipWeb) {
  if (ESC) {
    const r = await ESC.desaCarpeta(sub, fitxers.map((f) => ({ nom: f.nom, dades: f.dades })));
    return r || null;
  }
  if (NATIU) {
    try { await P.Filesystem.requestPermissions?.(); } catch { /* Android 11+: no cal */ }
    for (const f of fitxers) await escriuNatiu(`${CARPETA}/${sub}/${f.nom}`, f.dades);
    return `Documents/${CARPETA}/${sub}`;
  }
  // web: un ZIP (els navegadors no deixen escriure carpetes sense preguntar fitxer per fitxer)
  const zip = await creaZip(fitxers);
  descarrega(new Blob([zip], { type: 'application/zip' }), nomZipWeb || `${sub}.zip`);
  return T_('Baixades ({n})', { n: nomZipWeb || `${sub}.zip` });
}

/** Desa un fitxer sol (p. ex. el full resum). */
export async function desaFitxer(dades, nom, mime = 'application/octet-stream') {
  if (ESC) return !!(await ESC.desaDialeg({ nom, dades }));
  if (NATIU) { const p = await escriuNatiu(`${CARPETA}/${nom}`, dades); avis(T_('Desat a Documents/{p}', { p }), 4500); return true; }
  descarrega(new Blob([dades], { type: mime }), nom);
  return true;
}

/** Comparteix fitxers amb una altra app (Android) o els desa. */
export async function comparteix(fitxers) {
  if (NATIU && P.Share) {
    const uris = [];
    for (const f of fitxers) { const r = await P.Filesystem.writeFile({ path: 'comparteix/' + f.nom, data: b64De(f.dades), directory: 'CACHE', recursive: true }); uris.push(r.uri); }
    await P.Share.share({ title: fitxers[0]?.nom, files: uris });
    return true;
  }
  const fs = fitxers.map((f) => new File([f.dades], f.nom, { type: f.tipus || 'application/pdf' }));
  if (navigator.canShare && navigator.canShare({ files: fs })) {
    try { await navigator.share({ files: fs }); } catch (e) { if (e.name !== 'AbortError') throw e; }
    return true;
  }
  return false;
}
export const potCompartir = () => NATIU || !!navigator.canShare;

/** Guarda un secret (fitxes d'accés). A l'escriptori, xifrat amb la clau de l'usuari de Windows. */
export async function desaSecret(k, v) {
  const text = v == null ? '' : JSON.stringify(v);
  try {
    if (ESC?.xifra && text) { localStorage.setItem('xf.s.' + k, 'x:' + (await ESC.xifra(text))); return; }
    if (text) localStorage.setItem('xf.s.' + k, 'p:' + text); else localStorage.removeItem('xf.s.' + k);
  } catch { /* res */ }
}
export async function llegeixSecret(k) {
  try {
    const s = localStorage.getItem('xf.s.' + k);
    if (!s) return null;
    if (s.startsWith('x:')) return ESC?.desxifra ? JSON.parse(await ESC.desxifra(s.slice(2))) : null;
    return JSON.parse(s.slice(2));
  } catch { return null; }
}
