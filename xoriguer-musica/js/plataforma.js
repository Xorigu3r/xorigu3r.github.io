// Xoriguer Música — el que canvia entre l'app d'Android (Capacitor), l'escriptori (Electron) i la web.
//   tipus: 'android' | 'escriptori' | 'web'
//   carrega(opcions, progres) -> [cançons]     (cançó: {k, titol, artista, album, artistaAlbum, albumK, durada, pista, disc, any, genere, carpeta, cami, ...})
//   src(c) -> URL de l'àudio · caratula(c, mida) -> URL de la imatge o ''
import { T_ } from './util.js';

const C = window.Capacitor;
export const NATIU = !!(C && C.isNativePlatform && C.isNativePlatform());
export const ESC = window.xmEscriptori || null;
export const tipus = ESC ? 'escriptori' : NATIU ? 'android' : 'web';
const P = NATIU ? (C.Plugins?.XoriguerMusica || C.registerPlugin?.('XoriguerMusica')) : null;
const APP = NATIU ? (C.Plugins?.App || C.registerPlugin?.('App')) : null;
export const natiu = P;
export const appCap = APP;

export function nomPlataforma() {
  if (tipus === 'android') return 'Android';
  if (ESC) return { windows: 'Windows', linux: 'Linux', mac: 'macOS' }[ESC.plataforma] || ESC.plataforma;
  return 'Web';
}

/** Clau de l'àlbum: artista de l'àlbum (o carpeta) + nom; així dos «Greatest Hits» no es barregen. */
function claualbum(c) {
  if (c.albumId !== undefined && c.albumId >= 0 && tipus === 'android') return 'a' + c.albumId;
  return (c.artistaAlbum || (c.album ? c.carpeta : '') || '').toLowerCase() + '\u0001' + (c.album || '').toLowerCase();
}

function normalitza(c) {
  c.titol ||= (c.nom || '').replace(/\.[^.]+$/, '') || T_('Sense títol');
  c.artista ||= '';
  c.album ||= '';
  c.albumK = claualbum(c);
  // números de veritat (es pinten sense escapar a les llistes)
  c.pista = +c.pista || 0; c.disc = +c.disc || 0; c.any = +c.any || 0; c.durada = +c.durada || 0;
  return c;
}

// ---------------- Android ----------------
async function carregaAndroid(op) {
  const r = await P.escaneja({ tots: !!op.totsAudios, minDurada: op.totsAudios ? 0 : 20000 });
  return (r.cancons || []).map((x) => normalitza({ ...x, k: 'a' + x.id }));
}
export async function permis(nomesMira) {
  if (!P) return true;
  try { return (await P.permis({ nomesMira: !!nomesMira })).ok; } catch { return false; }
}

// ---------------- escriptori ----------------
async function carregaEscriptori(op) {
  let carpetes = op.carpetes;
  if (!carpetes || !carpetes.length) carpetes = [await ESC.carpetaMusica()];
  const r = await ESC.escaneja(carpetes);
  return r.map((x) => normalitza({ ...x, k: x.cami }));
}

// ---------------- web ----------------
const blobs = new Map();
let nWeb = 0;
/** Cançons a partir de fitxers triats (web) — sense etiquetes: «Artista - Títol» del nom. */
export function deFitxers(fitxers) {
  const out = [];
  for (const f of fitxers) {
    if (!/^audio\//.test(f.type) && !/\.(mp3|flac|m4a|aac|ogg|oga|opus|wav|webm)$/i.test(f.name)) continue;
    const k = 'w' + (++nWeb);
    blobs.set(k, URL.createObjectURL(f));
    const base = f.name.replace(/\.[^.]+$/, '');
    const m = /^(?:\d+[\s.\-_]+)?(.+?)\s+-\s+(.+)$/.exec(base);
    const rel = f.webkitRelativePath || '';
    const carpeta = rel.includes('/') ? rel.slice(0, rel.lastIndexOf('/')) : '';
    out.push(normalitza({ k, nom: f.name, titol: m ? m[2] : base.replace(/^\d+[\s.\-_]+/, ''), artista: m ? m[1] : '', album: carpeta.split('/').pop() || '',
      carpeta, durada: 0, mida: f.size, afegit: f.lastModified || Date.now(), web: true }));
  }
  return out;
}

export async function carrega(op) {
  if (tipus === 'android') return carregaAndroid(op);
  if (tipus === 'escriptori') return carregaEscriptori(op);
  return [];
}

/** Fitxers solts (Obre amb..., arrossegar): camins (escriptori) o URI (Android). */
export async function infoDe(llista) {
  if (ESC) return (await ESC.info(llista)).map((x) => normalitza({ ...x, k: x.cami }));
  if (P) {
    const out = [];
    for (const uri of llista) {
      try {
        const x = await P.info({ uri });
        out.push(normalitza({ ...x, k: 'u' + uri, uri, nom: x.nom, carpeta: '', extern: true }));
      } catch { /* res */ }
    }
    return out;
  }
  return [];
}

/** Es poden eliminar fitxers? (no a la web ni els oberts de fora a Android) */
export const potEliminar = (c) => (tipus === 'escriptori' && !!c.cami) || (tipus === 'android' && !c.uri && c.id >= 0);
/** Elimina del dispositiu (Android: ho confirma el sistema; escriptori: a la paperera). Retorna les claus eliminades. */
export async function elimina(cancons) {
  const ok = cancons.filter(potEliminar);
  if (!ok.length) return [];
  if (tipus === 'escriptori') {
    await ESC.elimina(ok.map((c) => c.cami));
    const fora = [];
    for (const c of ok) if (!(await ESC.existeix(c.cami))) fora.push(c.k);
    return fora;
  }
  const r = await P.elimina({ ids: ok.map((c) => c.id) });
  return r && r.ok ? ok.map((c) => c.k) : [];
}

export function src(c) {
  if (c.web) return blobs.get(c.k) || '';
  if (tipus === 'android') return c.uri ? '/_xmusica_/uri?u=' + encodeURIComponent(c.uri) : '/_xmusica_/audio/' + c.id;
  if (tipus === 'escriptori') return (ESC.baseMusica || 'musica://local/') + 'fitxer?p=' + encodeURIComponent(c.cami);
  return '';
}

export function caratula(c, mida = 300) {
  if (!c) return '';
  if (tipus === 'android') {
    if (c.uri || !(c.albumId >= 0)) return '';
    return `/_xmusica_/caratula/${c.albumId}?c=${c.id}&m=512`;
  }
  if (tipus === 'escriptori') return c.caratula ? (ESC.baseMusica || 'musica://local/') + 'caratula/' + encodeURIComponent(c.caratula) : '';
  return '';
}

/** Notificació / pantalla de bloqueig (Android). */
let darrerEstat = '';
export function estatNatiu(c, o) {
  if (!P || !c) return;
  const e = { id: c.uri ? -1 : c.id, albumId: c.uri ? -1 : c.albumId, titol: c.titol, artista: c.artista || T_('Artista desconegut'), album: c.album || '',
    reproduint: o.reproduint, posicio: o.posicio || 0, durada: o.durada || c.durada || 0, velocitat: o.velocitat || 1 };
  const clau = JSON.stringify(e);
  if (clau === darrerEstat) return;
  darrerEstat = clau;
  P.estat(e).catch(() => {});
}
/** Android: {trucada, musicaActiva} o null si no se sap (APK antiga o no és Android). */
export async function modeAudio() {
  if (!P) return null;
  try { return await P.modeAudio(); } catch { return null; }
}
/** Android: la cançó d'ara i les següents, per a la sessió (launchers, cotxe). */
let darreraCua = '';
export function cuaNativa(ara, items) {
  const clau = JSON.stringify([ara, items]);
  if (!P || clau === darreraCua) return;
  darreraCua = clau;
  P.cua({ ara, items }).catch(() => {});      // APK antiga: no hi és
}
export function aturaNatiu() { darrerEstat = ''; P?.atura().catch(() => {}); }
export function textosNatiu() {
  P?.textos({ anterior: T_('Anterior'), play: T_('Reprodueix'), pausa: T_('Pausa'), seguent: T_('Següent'), tanca: T_('Tanca') }).catch(() => {});
  ESC?.barra({ textos: { anterior: T_('Anterior'), play: T_('Reprodueix'), pausa: T_('Pausa'), seguent: T_('Següent') } });
}
/** El launcher Full: { color: '#RRGGBB' ('' si no hi és), estil: 'mat' o 'metall' }. null si no es pot saber (no és Android o l'APK és antiga). */
export async function colorLauncher() {
  if (!P) return null;
  try { const r = await P.colorLauncher(); return { color: r.color || '', estil: r.estil === 'mat' ? 'mat' : 'metall' }; } catch { return null; }
}
/** Android: les barres del mòbil (dalt i baix), del color de l'estil triat. */
export function barresNatives() {
  const [dalt, baix] = { mat: ['#25282C', '#202327'], grafit: ['#424A55', '#282C2F'] }[window.XTema?.vist()] || ['#24344A', '#24344A'];
  try { P?.barres?.({ dalt, baix })?.catch?.(() => {}); } catch { /* APK antiga */ }
}
export function onAccioNatiu(cb) {
  P?.addListener('accio', (e) => cb(e.accio, e.valor));
  ESC?.onAccio((a) => cb(a, 0));
}
/** Oberta amagada pel launcher Full: si no hi ha res a fer sonar, que es vegi. */
export function mostraApp() { P?.mostra?.().catch(() => {}); }
export function onObre(cb) {
  P?.addListener('obre', (e) => e.uri && cb([e.uri], e.album ?? -1));
  if (P) P.inicial().then((r) => (r.silenci ? cb([], r.album ?? -1, true) : r.uri && cb([r.uri], r.album ?? -1))).catch(() => {});
  ESC?.onObre(cb);
}
