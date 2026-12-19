// XORIGUER CLUB · caixa forta: les dades d'aquest aparell es guarden xifrades (AES-GCM 256).
// La clau de les dades (DK) es guarda embolicada:
//   · sense contrasenya: amb una clau de l'aparell que no es pot exportar (IndexedDB). Algú que copiï només el
//     localStorage no pot llegir res; però la clau és al perfil del navegador (o de l'app) en aquest disc, i qui pugui
//     obrir l'app en aquest aparell o en copiï el perfil sencer (el disc, una còpia de seguretat) sí que les pot llegir.
//   · amb contrasenya: amb una clau feta de la contrasenya (PBKDF2-SHA256, 310.000 voltes). Sense la
//     contrasenya no es pot llegir res, ni tan sols en aquest aparell. Posar contrasenya canvia també la clau de les
//     dades (DK) i ho torna a xifrar tot: la que hi havia abans, guardada amb la clau de l'aparell, ja no serveix.
// Les còpies de seguretat (.json) també es xifren amb una contrasenya (llegeixCopia / xifraCopia).
'use strict';
(function (arrel) {
const cr = (typeof crypto !== 'undefined' && crypto.subtle) ? crypto : require('crypto').webcrypto;
const enc = new TextEncoder(), dec = new TextDecoder();
// 600.000 voltes per a les contrasenyes noves (recomanació d'OWASP); el que es va desar sense «it» és de 310.000
const ITER = 600000, ITER_ANTIC = 310000;
// voltes acceptades en llegir (una còpia o un localStorage manipulats no poden demanar-ne milers de milions)
const IT_MIN = 100000, IT_MAX = 2000000;
const voltes = it => { const n = it === undefined || it === null ? ITER_ANTIC : it; if (!Number.isInteger(n) || n < IT_MIN || n > IT_MAX) throw new Error('voltes'); return n; };
const PREFIX = 'xoriguer-club';
function aB64(b) { b = b instanceof Uint8Array ? b : new Uint8Array(b); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); }
function deB64(t) { const s = atob(t); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
const aleatori = n => cr.getRandomValues(new Uint8Array(n));

async function xifraAmb(k, bytes) { const iv = aleatori(12); return aB64(iv) + '.' + aB64(await cr.subtle.encrypt({ name: 'AES-GCM', iv }, k, bytes)); }
async function desxifraAmb(k, t) { const [iv, c] = String(t).split('.'); return new Uint8Array(await cr.subtle.decrypt({ name: 'AES-GCM', iv: deB64(iv) }, k, deB64(c))); }
async function deContrasenya(pw, sal, it) {
  it = voltes(it);
  const base = await cr.subtle.importKey('raw', enc.encode(String(pw).normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return cr.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: deB64(sal), iterations: it }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const importa = raw => cr.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);

// ------------------------------------------------------------------ la clau de l'aparell (IndexedDB, no exportable)
function idb() {
  return new Promise((ok, ko) => {
    if (typeof indexedDB === 'undefined') { ko(new Error('sense-idb')); return; }
    const r = indexedDB.open(PREFIX + '-claus', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('claus');
    r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
  });
}
async function clauAparell() {
  try {
    const db = await idb();
    const llegeix = () => new Promise((ok, ko) => { const q = db.transaction('claus').objectStore('claus').get('aparell'); q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); });
    let k = await llegeix();
    if (!k) {
      k = await cr.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      await new Promise((ok, ko) => { const t = db.transaction('claus', 'readwrite'); t.objectStore('claus').put(k, 'aparell'); t.oncomplete = ok; t.onerror = () => ko(t.error); });
    }
    return k;
  } catch (e) {
    // sense IndexedDB (rar): una clau a localStorage (només amaga les dades; el millor és posar una contrasenya)
    let raw = localStorage.getItem(PREFIX + '-ka');
    if (!raw) { raw = aB64(aleatori(32)); localStorage.setItem(PREFIX + '-ka', raw); }
    return importa(deB64(raw));
  }
}

// ------------------------------------------------------------------ la caixa
// localStorage: '<prefix>-clau' = {m: 'aparell'|'contrasenya', w (DK embolicada), sal, it}
//               '<prefix>' (dades) i '<prefix>-<nom>' = 'X1.' + iv.xifrat
let DK = null, DKraw = null;
const CLAU = PREFIX + '-clau';
const llocDe = nom => (nom ? PREFIX + '-' + nom : PREFIX);
const info = () => { try { return JSON.parse(localStorage.getItem(CLAU)); } catch (e) { return null; } };
// cal contrasenya per obrir?
const ambContrasenya = () => { const i = info(); return !!(i && i.m === 'contrasenya'); };
async function embolica(m, pw, raw = DKraw) {
  if (m === 'contrasenya') {
    const sal = aB64(aleatori(16));
    const k = await deContrasenya(pw, sal, ITER);
    return { m, sal, it: ITER, w: await xifraAmb(k, raw) };
  }
  return { m: 'aparell', w: await xifraAmb(await clauAparell(), raw) };
}
// una cosa després de l'altra: desar i canviar la clau de les dades no es poden barrejar
let cua = Promise.resolve();
const exclusiu = f => { const p = cua.then(f); cua = p.catch(() => {}); return p; };
const clausDe = () => (typeof localStorage.length === 'number' && typeof localStorage.key === 'function'
  ? Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i))
  : typeof localStorage.keys === 'function' ? localStorage.keys() : Object.keys(localStorage)).filter(Boolean);
// obre la caixa: sense contrasenya, sola; amb contrasenya, cal passar-la (torna false si no és bona)
async function obre(pw) {
  const i = info();
  if (!i) { DKraw = aleatori(32); DK = await importa(DKraw); localStorage.setItem(CLAU, JSON.stringify(await embolica('aparell'))); return true; }
  try {
    const k = i.m === 'contrasenya' ? await deContrasenya(pw || '', i.sal, i.it || ITER_ANTIC) : await clauAparell();
    DKraw = await desxifraAmb(k, i.w); DK = await importa(DKraw);
    return true;
  } catch (e) { return false; }
}
const oberta = () => !!DK;
// llegeix un element (les dades sense nom); les dades d'abans, sense xifrar, també (es xifraran en desar)
async function llegeix(nom) {
  const t = localStorage.getItem(llocDe(nom));
  if (!t) return null;
  if (t.startsWith('X1.')) return JSON.parse(dec.decode(await desxifraAmb(DK, t.slice(3))));
  try { return JSON.parse(t); } catch (e) { return null; }
}
const enCua = new Map();
// desa (en ordre: si n'hi ha un en marxa, el següent espera i només es desa el darrer)
function desa(nom, obj) {
  const lloc = llocDe(nom);
  const text = obj == null ? null : JSON.stringify(obj);
  const c = enCua.get(lloc) || { fent: null, seguent: undefined };
  enCua.set(lloc, c);
  c.seguent = text;
  if (!c.fent) {
    c.fent = (async () => {
      while (c.seguent !== undefined) {
        const t = c.seguent; c.seguent = undefined;
        await exclusiu(async () => {
          if (t === null) localStorage.removeItem(lloc);
          else localStorage.setItem(lloc, 'X1.' + await xifraAmb(DK, enc.encode(t)));
        });
      }
      c.fent = null;
    })();
    c.fent.catch(() => { c.fent = null; });
  }
  return c.fent;
}
// amb una clau de les dades nova: es torna a xifrar tot el que hi ha i, al final, s'escriu tot de cop (sense esperes pel
// mig, perquè no quedi mai a mitges)
function posaContrasenya(pw) {
  return exclusiu(async () => {
    const nouRaw = aleatori(32), nova = await importa(nouRaw);
    const fets = [];
    for (const k of clausDe()) {
      if (k !== PREFIX && !k.startsWith(PREFIX + '-')) continue;
      const t = localStorage.getItem(k);
      if (!t || !t.startsWith('X1.')) continue;
      let b;
      try { b = await desxifraAmb(DK, t.slice(3)); } catch (e) { continue; }   // ja no es podia llegir: es queda igual
      fets.push([k, 'X1.' + await xifraAmb(nova, b)]);
    }
    const nouInfo = JSON.stringify(await embolica('contrasenya', pw, nouRaw));
    for (const [k, t] of fets) localStorage.setItem(k, t);
    localStorage.setItem(CLAU, nouInfo);
    DKraw = nouRaw; DK = nova;
  });
}
function treuContrasenya() { return exclusiu(async () => { localStorage.setItem(CLAU, JSON.stringify(await embolica('aparell'))); }); }
// comprova una contrasenya sense canviar res
async function provaContrasenya(pw) {
  const i = info();
  if (!i || i.m !== 'contrasenya') return true;
  try { await desxifraAmb(await deContrasenya(pw || '', i.sal, i.it || ITER_ANTIC), i.w); return true; } catch (e) { return false; }
}
function esborraTot() {
  for (const k of Object.keys(localStorage)) if (k === PREFIX || (k.startsWith(PREFIX + '-') && k !== PREFIX + '-idioma' && k !== PREFIX + '-intro')) localStorage.removeItem(k);
  DK = null; DKraw = null;
}

// ------------------------------------------------------------------ còpies de seguretat xifrades
// {app, tipus: 'copia-xifrada', versio, data, sal, it, x}: a la vista, res de les dades
async function xifraCopia(pw, obj, cap) {
  const sal = aB64(aleatori(16));
  const k = await deContrasenya(pw, sal, ITER);
  return JSON.stringify({ ...cap, tipus: 'copia-xifrada', sal, it: ITER, x: await xifraAmb(k, enc.encode(JSON.stringify(obj))) });
}
const esCopiaXifrada = j => !!(j && j.tipus === 'copia-xifrada' && j.x && j.sal);
// torna l'objecte o null si la contrasenya no és bona
async function llegeixCopia(pw, j) {
  try { return JSON.parse(dec.decode(await desxifraAmb(await deContrasenya(pw, j.sal, j.it || ITER_ANTIC), j.x))); } catch (e) { return null; }
}

const API = { obre, oberta, ambContrasenya, llegeix, desa, posaContrasenya, treuContrasenya, provaContrasenya, esborraTot, xifraCopia, esCopiaXifrada, llegeixCopia, ITER };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
arrel.XCaixa = API;
})(typeof window !== 'undefined' ? window : globalThis);
