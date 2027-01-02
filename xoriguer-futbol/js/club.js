// XORIGUER FUTBOL · club sincronitzat: xifrat, registres i servidor (sense interfície; es prova amb Node).
// Cada club té el seu servidor al seu compte de Cloudflare (servidor/worker.js). Les dades viatgen i es guarden
// xifrades amb AES-GCM: el servidor (i Cloudflare) no poden llegir cap nom, telèfon ni foto.
//
// Claus:
//   CMK  clau mestra del club (presidència i junta): obre totes les altres.
//   CK   clau del club: nom, escut i biblioteca d'exercicis (tothom).
//   TK   una per equip: jugadors, fotos, calendari, partits i quotes d'aquell equip.
//   UK   una per usuari: obre les claus que se li han donat (servidor: «g:<usuari>:<àmbit>», «mestra:<usuari>»).
//   FK   una per jugador, derivada de la TK del seu equip (HKDF): la fitxa per a famílies («fm:») i les respostes de la
//        família («rs:»). Va dins l'enllaç que rep la família (després del «#»: el servidor no la veu mai).
//   Inscripcions: clau pública de la campanya (a l'enllaç) i privada xifrada amb la clau de tresoreria (només la junta).
//   La contrasenya de cadascú (PBKDF2) obre el seu «sobre» (UK i el testimoni de sessió). El servidor només en rep una prova.
'use strict';
(function (arrel) {
const cr = (typeof crypto !== 'undefined' && crypto.subtle) ? crypto : require('crypto').webcrypto;
const enc = new TextEncoder(), dec = new TextDecoder();

// ------------------------------------------------------------------ base64 (url-safe sense «=» per als testimonis)
function aB64(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(s);
}
function deB64(t) { const s = atob(t); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
const aleatori = n => cr.getRandomValues(new Uint8Array(n));
const testimoni = () => aB64(aleatori(24)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const nouId = () => Date.now().toString(36) + [...aleatori(4)].map(x => (x % 36).toString(36)).join('');
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');

// ------------------------------------------------------------------ xifrat
const clauNova = () => aB64(aleatori(32));
const memo = new Map();
function importa(k) {
  if (!memo.has(k)) memo.set(k, cr.subtle.importKey('raw', deB64(k), 'AES-GCM', false, ['encrypt', 'decrypt']));
  return memo.get(k);
}
// 2.18: amb «aad» (el nom del registre o de la clau), el xifrat hi queda lligat: el servidor no pot canviar un registre
// de lloc (p. ex. posar el d'un jugador en un altre). Format nou «a.<iv>.<xifrat>»; el d'abans («<iv>.<xifrat>») encara es llegeix.
async function xifra(k, text, aad) {
  const iv = aleatori(12);
  const c = await cr.subtle.encrypt({ name: 'AES-GCM', iv, ...(aad !== undefined ? { additionalData: enc.encode(aad) } : {}) }, await importa(k), enc.encode(text));
  return (aad !== undefined ? 'a.' : '') + aB64(iv) + '.' + aB64(c);
}
async function desxifra(k, t, aad) {
  const p = t.split('.');
  if (p[0] === 'a') return dec.decode(await cr.subtle.decrypt({ name: 'AES-GCM', iv: deB64(p[1]), additionalData: enc.encode(aad === undefined ? '' : aad) }, await importa(k), deB64(p[2])));
  return dec.decode(await cr.subtle.decrypt({ name: 'AES-GCM', iv: deB64(p[0]) }, await importa(k), deB64(p[1])));
}
// contrasenya -> prova per al servidor (verif) i clau per obrir el sobre (k); el servidor mai no veu k
const ITERACIONS = 310000;
async function deriva(contrasenya, sal) {
  const base = await cr.subtle.importKey('raw', enc.encode(contrasenya.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await cr.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('xoriguer-futbol:' + sal), iterations: ITERACIONS }, base, 512));
  return { verif: hex(bits.slice(0, 32)), k: aB64(bits.slice(32)) };
}
// un usuari nou o una contrasenya nova: sal, prova i sobre xifrat
async function sobre(contrasenya, contingut) {
  const sal = aB64(aleatori(16));
  const { verif, k } = await deriva(contrasenya, sal);
  return { sal, verif, entrada: await xifra(k, JSON.stringify(contingut), 'entrada') };
}

// ------------------------------------------------------------------ registres: el club en trossos petits
// Cada cosa és un registre amb clau pròpia (un jugador, una foto, un partit, una quota...), així dos aparells
// poden canviar coses diferents alhora sense trepitjar-se. Àmbit: «club» (nom i escut), «bib» (exercicis i sessions), «e:<equip>».
const sensFoto = j => { const r = {}; for (const k in j) if (k !== 'foto') r[k] = j[k]; return r; };
// 2.14: dades privades del jugador. Van en un registre a part (jp:<equip>:<jugador>) xifrat amb la clau de la junta
// (la mateixa de la tresoreria): els entrenadors no la tenen, i al seu mòbil no hi arriben mai.
// El contacte de la família i la salut els veu l'entrenador (urgències), si el club no diu el contrari (club.ocultaContacte).
const PRIVATS = ['correu', 'sexe', 'municipi', 'talles', 'lliurat'];
const CONTACTE = ['tutor', 'telefon', 'salut'];
const privatsDe = C => (C && C.club && C.club.ocultaContacte ? PRIVATS.concat(CONTACTE) : PRIVATS);
const treuPrivats = (j, priv) => { const r = {}; for (const k in j) if (k !== 'foto' && !priv.includes(k)) r[k] = j[k]; return r; };
const nomesPrivats = (j, priv) => { const r = {}; for (const k of priv) if (j[k] !== undefined && j[k] !== '') r[k] = j[k]; return r; };
// esborra les dades privades d'un club (l'aparell d'un entrenador): torna si n'hi havia
function purgaPrivats(C) {
  const priv = privatsDe(C);
  let n = 0;
  for (const t of C.equips || []) for (const j of t.jugadors || []) for (const k of priv) if (k in j) { delete j[k]; n++; }
  return n > 0;
}
const RE_ID = /^[a-z0-9]{4,24}$/;
// família(t, j) -> el que veu la família d'aquell jugador (només dels que tenen accés: j.familia)
function registres(C, familia) {
  const m = new Map();
  const priv = privatsDe(C);
  const posa = (c, a, v) => m.set(c, { a, v: JSON.stringify(v) });
  // 2.18: el pont, en un registre a part que només escriu l'administrador (el servidor ho fa complir); el personal
  // de protecció (certificats de delictes sexuals), amb la clau de la junta: els entrenadors no l'han de veure
  const { pont, lopivi, ...club } = C.club;
  const lop = lopivi ? { ...lopivi } : null, personal = lop ? lop.personal : null;
  if (lop) delete lop.personal;
  posa('club', 'club', { ...club, ...(lop ? { lopivi: lop } : {}), nom: C.club.nom || '', escut: C.club.escut || null });
  posa('pt', 'club', { pont: pont || '' });
  if (personal && personal.length) posa('tr:lopivi', 'club', { personal });
  // camps i vestidors, catàleg d'equipacions (la junta) i tresoreria (només la junta: es xifra amb una clau a part)
  if (C.camps) { posa('in', 'club', C.camps.inst || {}); for (const f of C.camps.quadre || []) posa('qd:' + f.id, 'club', f); }
  if (C.equipacions) posa('eqc', 'club', C.equipacions);
  if (C.tresoreria) {
    posa('tr:config', 'club', C.tresoreria.config || {});
    for (const k of Object.keys(C.tresoreria.mandats || {})) posa('tr:m:' + k, 'club', C.tresoreria.mandats[k]);
    for (const r of C.tresoreria.remeses || []) posa('tr:r:' + r.id, 'club', r);
    // campanyes d'inscripció (amb la clau privada per llegir les inscripcions)
    for (const x of C.tresoreria.campanyes || []) posa('tr:ic:' + x.id, 'club', x);
    // comptabilitat (2.5): un registre per moviment i el pressupost
    if (C.tresoreria.comptes) {
      posa('tr:pp', 'club', C.tresoreria.comptes.pressupost || {});
      for (const x of C.tresoreria.comptes.moviments || []) posa('tr:mv:' + x.id, 'club', x);
    }
  }
  for (const x of C.exercicis || []) posa('ex:' + x.id, 'bib', x);
  for (const x of C.sessions || []) posa('ss:' + x.id, 'bib', x);
  for (const t of C.equips) {
    // 2.15: l'equip provisional d'un aparell buit (mentre entra al club) no és del club: no puja mai
    if (t.buit) continue;
    const a = 'e:' + t.id;
    posa('eq:' + t.id, a, { equip: t.equip, directe: t.directe || null, o: t.o || 0 });
    for (const j of t.jugadors) {
      posa(`ju:${t.id}:${j.id}`, a, treuPrivats(j, priv)); if (j.foto) posa(`fo:${t.id}:${j.id}`, a, j.foto);
      posa(`jp:${t.id}:${j.id}`, a, nomesPrivats(j, priv));
      // av: 1 (2.18): la fitxa porta la clau d'avisos de l'equip (s'hi afegeix en xifrar-la, a puja)
      if (familia && j.familia && RE_ID.test(t.id) && RE_ID.test(j.id)) posa(`fm:${t.id}:${j.id}`, `f:${t.id}:${j.id}`, { ...familia(t, j), av: 1 });
    }
    for (const e of t.events) posa(`ev:${t.id}:${e.id}`, a, e);
    for (const q of t.quotes) posa(`qu:${t.id}:${q.id}`, a, q);
    for (const x of t.comunicats || []) posa(`cm:${t.id}:${x.id}`, a, x);
  }
  return m;
}
// hash curt per saber si un registre ha canviat (FNV-1a, 52 bits)
function hash(s) {
  let h1 = 0x811c9dc5, h2 = 0x050c5d1f;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 ^ c, 2246822519); }
  return ((h1 >>> 0).toString(36) + (h2 >>> 0).toString(36));
}
// canvia el contingut d'un objecte sense canviar-ne la identitat (els diàlegs oberts continuen apuntant-hi)
function refresca(o, v, guarda) {
  const g = [].concat(guarda || []);
  for (const k of Object.keys(o)) if (!(k in v) && !g.includes(k)) delete o[k];
  return Object.assign(o, v);
}
// aplica registres que arriben del servidor: [{c, v}] (v = objecte, o null si s'ha esborrat).
// nouEquip(id) fa un equip buit. Torna {fotos: [[idJugador, foto|null]], equips: Set d'equips tocats, club: bool}
function aplica(C, canvis, nouEquip, opc = {}) {
  const res = { fotos: [], equips: new Set(), club: false };
  const equip = tid => {
    let t = C.equips.find(x => x.id === tid);
    if (!t) { t = nouEquip(tid); C.equips.push(t); }
    return t;
  };
  const llista = (arr, id, v) => {
    const i = arr.findIndex(x => x.id === id);
    if (v === null) { if (i >= 0) arr.splice(i, 1); return null; }
    if (i >= 0) return refresca(arr[i], v, 'foto');
    arr.push(v); return v;
  };
  for (const { c, v } of canvis) {
    const [tipus, a, b, d] = c.split(':');
    // la fitxa per a famílies la fa cada aparell; les respostes de les famílies, a part
    if (tipus === 'fm') continue;
    if (tipus === 'rs') { C.respostes = C.respostes || {}; if (v) C.respostes[`${a}:${b}:${d}`] = v; else delete C.respostes[`${a}:${b}:${d}`]; res.equips.add(a); res.respostes = true; continue; }
    if (tipus === 'club') {
      if (v) {
        // el pont arriba pel seu registre (pt); el personal de protecció, pel de la junta (tr:lopivi)
        const { pont, ...w } = v, pers = C.club.lopivi && C.club.lopivi.personal;
        Object.assign(C.club, w, { nom: v.nom || '', escut: v.escut || null });
        if (pers && C.club.lopivi && !C.club.lopivi.personal) C.club.lopivi.personal = pers;
      }
      res.club = true; continue;
    }
    if (tipus === 'pt') { C.club.pont = (v && v.pont) || ''; res.club = true; continue; }
    if (tipus === 'tr' && a === 'lopivi') { C.club.lopivi = C.club.lopivi || {}; C.club.lopivi.personal = (v && v.personal) || []; res.club = true; continue; }
    if (tipus === 'in') { C.camps = C.camps || { inst: {}, quadre: [] }; C.camps.inst = v || { camps: [], vestidors: [] }; res.club = true; continue; }
    if (tipus === 'qd') { C.camps = C.camps || { inst: {}, quadre: [] }; C.camps.quadre = C.camps.quadre || []; llista(C.camps.quadre, a, v); res.club = true; continue; }
    if (tipus === 'eqc') { C.equipacions = v || { items: [] }; res.club = true; continue; }
    if (tipus === 'tr') {
      const T = C.tresoreria = C.tresoreria || { config: {}, mandats: {}, remeses: [] };
      if (a === 'config') T.config = v || {};
      else if (a === 'm') { const k = c.slice(5); if (v) T.mandats[k] = v; else delete T.mandats[k]; }
      else if (a === 'r') llista(T.remeses = T.remeses || [], b, v);
      else if (a === 'ic') llista(T.campanyes = T.campanyes || [], b, v);
      else if (a === 'pp' || a === 'mv') {
        const K = T.comptes = T.comptes || { moviments: [], pressupost: {} };
        if (a === 'pp') K.pressupost = v || {}; else llista(K.moviments = K.moviments || [], b, v);
      }
      res.club = true; continue;
    }
    if (tipus === 'ex') { llista(C.exercicis, a, v); res.club = true; continue; }
    if (tipus === 'ss') { llista(C.sessions, a, v); res.club = true; continue; }
    res.equips.add(a);
    if (tipus === 'eq') {
      if (v === null) { C.equips = C.equips.filter(x => x.id !== a); continue; }
      const t = equip(a);
      t.equip = { ...t.equip, ...v.equip }; t.directe = v.directe || null; t.o = v.o || 0;
      continue;
    }
    const t = v === null ? C.equips.find(x => x.id === a) : equip(a);
    if (!t) continue;
    if (tipus === 'ju') {
      if (v === null) { res.fotos.push([b, null]); llista(t.jugadors, b, null); continue; }
      // les dades privades no venen mai amb la fitxa (ni d'un aparell antic): les d'aquí es queden (si és la junta)
      const priv = privatsDe(C), net = treuPrivats(v, priv);
      const i = t.jugadors.findIndex(x => x.id === b);
      if (i >= 0) refresca(t.jugadors[i], net, opc.tre ? ['foto', ...priv] : ['foto']);
      else {
        // les dades privades que han arribat abans que la fitxa
        const pk = a + ':' + b, pv = opc.tre && C.jpEspera && C.jpEspera[pk];
        if (pv) { for (const k of priv) if (pv[k] !== undefined) net[k] = pv[k]; delete C.jpEspera[pk]; }
        t.jugadors.push(net);
      }
    } else if (tipus === 'jp') {
      if (!opc.tre) continue;
      const j = t.jugadors.find(x => x.id === b), pk = a + ':' + b;
      if (!j) { C.jpEspera = C.jpEspera || {}; if (v) C.jpEspera[pk] = v; else delete C.jpEspera[pk]; continue; }
      for (const k of privatsDe(C)) { if (v && v[k] !== undefined) j[k] = v[k]; else delete j[k]; }
    } else if (tipus === 'fo') {
      const j = t.jugadors.find(x => x.id === b);
      if (j) { if (v) j.foto = v; else delete j.foto; }
      res.fotos.push([b, v]);
    } else if (tipus === 'ev') llista(t.events, b, v);
    else if (tipus === 'qu') llista(t.quotes, b, v);
    else if (tipus === 'cm') llista(t.comunicats = t.comunicats || [], b, v);
  }
  C.equips.sort((x, y) => (x.o || 0) - (y.o || 0) || (x.id < y.id ? -1 : 1));
  return res;
}
// què és cada registre, per a l'historial (es xifra amb la clau del seu àmbit)
function descriu(c, v) {
  const [tipus] = c.split(':');
  if (!v) return { t: tipus };
  if (tipus === 'ju') return { t: tipus, n: v.nom };
  if (tipus === 'ev') return { t: tipus, n: v.tipus === 'entreno' ? '' : (v.rival || ''), d: v.data, e: v.tipus };
  if (tipus === 'qu' || tipus === 'ex' || tipus === 'ss') return { t: tipus, n: v.nom || '' };
  if (tipus === 'eq') return { t: tipus, n: (v.equip && (v.equip.categoria || v.equip.nom)) || '' };
  if (tipus === 'qd') return { t: tipus, n: v.etiqueta || '' };
  if (tipus === 'cm') return { t: tipus, n: v.titol || '' };
  if (tipus === 'tr') { const sub = c.split(':')[1]; return { t: 'tr' + sub, n: sub === 'm' ? (v.titular || '') : sub === 'r' ? (v.concepte || '') : sub === 'ic' ? (v.nom || '') : sub === 'mv' ? (v.concepte || '') : '' }; }
  return { t: tipus };
}

// ------------------------------------------------------------------ servidor del club
// El pont del club (js/pont.js; a Google Apps Script, al compte de Google del club, fora de Cloudflare): els caps de
// setmana de partit LaLiga fa bloquejar IP de Cloudflare i el servidor del club (…workers.dev) pot no respondre.
// Si el club té pont, aleshores s'hi prova per allà i durant una estona s'hi va directament. Apps Script no deixa
// llegir capçaleres ni triar l'estat: la petició va dins d'un POST text/plain (sense «preflight») i la resposta,
// dins d'un JSON {pont, host, v, s, b}. Les dades ja hi van xifrades.
const PONTS = new Map();   // adreça del servidor -> { pont, fins }
const PONT = { ESPERA_GET: 10000, ESPERA_POST: 20000, DURA: 20 * 60000, PROVA: 20000, NOM: 'xoriguer-futbol' };
// https://script.google.com/macros/s/<id>/exec (sense consulta ni #)
function netPont(p) {
  try { const u = new URL(String(p || '').trim()); return u.protocol === 'https:' ? u.origin + u.pathname.replace(/\/+$/, '') : ''; } catch (e) { return ''; }
}
function posaPont(url, pont) {
  const b = adreca(url), p = netPont(pont);
  if (!b) return;
  if (!p) { PONTS.delete(b); return; }
  const ara = PONTS.get(b);
  if (!ara || ara.pont !== p) PONTS.set(b, { pont: p, fins: 0, host: new URL(b).host });
}
const pontDe = url => { const x = PONTS.get(adreca(url)); return x ? x.pont : ''; };
const estatPont = url => { const x = PONTS.get(adreca(url)); return !!x && Date.now() < x.fins; };
async function amEspera(url, ini, ms) {
  if (!ms) return fetch(url, ini);
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), ms);
  try { return await fetch(url, { ...ini, signal: ac.signal }); } finally { clearTimeout(tm); }
}
// la petició, embolicada per al pont -> el JSON del pont (o null si no hi arriba)
async function alPont(pont, ruta, ini, ms) {
  const h = {};
  for (const k of ['Authorization', 'X-Inici']) if (ini.headers && ini.headers[k]) h[k] = ini.headers[k];
  try {
    const r = await amEspera(pont, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, cache: 'no-store', redirect: 'follow',
      body: JSON.stringify({ v: 1, m: ini.method || 'GET', r: ruta, h, b: ini.body === undefined ? null : ini.body }) }, ms);
    if (!r.ok) return null;
    const j = await r.json();
    return j && j.pont === PONT.NOM ? j : null;
  } catch (e) { return null; }
}
async function perPont(x, ruta, ini) {
  const j = await alPont(x.pont, ruta, ini, 0);
  // error: el pont no arriba al servidor (és apagat, no bloquejat) o no ha entès la petició
  if (!j || j.error || typeof j.s !== 'number' || (x.host && j.host !== x.host)) return null;
  return new Response([204, 205, 304].includes(j.s) ? null : (j.b || ''), { status: j.s, headers: { 'Content-Type': 'application/json' } });
}
async function arriba(base, ruta, ini) {
  const x = PONTS.get(base);
  if (x && Date.now() < x.fins) {
    const r = await perPont(x, ruta, ini);
    if (r) return r;
    x.fins = 0;
  }
  try {
    const r = await amEspera(base + ruta, ini, x ? (ini.method === 'POST' ? PONT.ESPERA_POST : PONT.ESPERA_GET) : 0);
    if (x) x.fins = 0;
    return r;
  } catch (e) {
    const r = x ? await perPont(x, ruta, ini) : null;
    if (r) { x.fins = Date.now() + PONT.DURA; return r; }
    const er = new Error('xarxa'); er.codi = 'xarxa'; throw er;
  }
}
// comprova que el pont és el d'aquest servidor i que hi arriba -> { versio } o error pont-xarxa | pont-altre | pont-servidor
// GET directe al pont (doGet de l'Apps Script o pont.php): diu si hi ha Cloudflare al davant
async function alPontGet(p) {
  try { const r = await amEspera(p, { method: 'GET', cache: 'no-store' }, PONT.PROVA); return r.ok ? await r.json() : null; } catch (e) { return null; }
}
async function provaPont(url, pont) {
  const b = adreca(url), p = netPont(pont);
  const falla = c => { const e = new Error(c); e.codi = c; return e; };
  if (!b || !p) throw falla('pont-altre');
  const j = await alPont(p, '/', { method: 'GET' }, PONT.PROVA);
  if (!j) throw falla('pont-xarxa');
  if (j.host !== new URL(b).host) throw falla('pont-altre');
  // pont.php en un allotjament amb Cloudflare al davant: es bloquejaria igual que el servidor
  const g = await alPontGet(p);
  if (g && g.cf) throw falla('pont-cloudflare');
  if (j.error || j.s !== 200) throw falla('pont-servidor');
  return { versio: j.v || 1 };
}
async function peticio(url, ruta, opc = {}) {
  const cap = { 'Content-Type': 'application/json' };
  if (opc.sessio) cap.Authorization = 'Club ' + opc.sessio;
  if (opc.familia) cap.Authorization = 'Familia ' + opc.familia;
  if (opc.inici) cap['X-Inici'] = opc.inici;
  const r = await arriba(url.replace(/\/+$/, ''), ruta, { method: opc.cos ? 'POST' : 'GET', headers: cap, body: opc.cos ? JSON.stringify(opc.cos) : undefined, cache: 'no-store' });
  let j = null;
  try { j = await r.json(); } catch (e) { /* res */ }
  if (!r.ok) { const er = new Error((j && j.error) || 'http-' + r.status); er.codi = (j && j.error) || 'http-' + r.status; er.estat = r.status; er.dades = j; throw er; }
  return j;
}
// adreça escrita a mà -> https://...workers.dev
function adreca(t) {
  let u = String(t || '').trim();
  if (!u) return '';
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  try { const x = new URL(u); return x.origin; } catch (e) { return ''; }
}

// ------------------------------------------------------------------ Cloudflare: crea el servidor al compte del club
// La API de Cloudflare no es pot cridar des d'una pàgina web (CORS): ho fa l'app de Windows o la d'Android.
// cf(metode, ruta, cos) -> {success, result, errors}
const NOM_WORKER = 'xoriguer-futbol-club';
async function installa(cf, codi, progres = () => {}) {
  const fa = async (m, r, c) => {
    const j = await cf(m, r, c);
    if (!j || !j.success) {
      const e = new Error(((j && j.errors) || []).map(x => x.message).join('; ') || 'cloudflare');
      e.codis = ((j && j.errors) || []).map(x => x.code); e.ruta = r; throw e;
    }
    return j.result;
  };
  progres('compte');
  const comptes = await fa('GET', '/accounts');
  if (!comptes.length) throw new Error('sense-compte');
  const ac = comptes[0].id, A = '/accounts/' + ac;
  // subdomini workers.dev del compte (si encara no en té, se'n crea un)
  progres('subdomini');
  let sub = null;
  try { sub = (await fa('GET', A + '/workers/subdomain')).subdomain; } catch (e) { sub = null; }
  if (!sub) {
    const nou = 'club-' + [...aleatori(5)].map(x => (x % 36).toString(36)).join('');
    sub = (await fa('PUT', A + '/workers/subdomain', { subdomain: nou })).subdomain || nou;
  }
  // base de dades (si ja n'hi ha una d'abans, es fa servir)
  progres('base');
  const dbs = await fa('GET', A + '/d1/database?name=' + NOM_WORKER);
  const db = (dbs || []).find(x => x.name === NOM_WORKER) || await fa('POST', A + '/d1/database', { name: NOM_WORKER });
  // el Worker, amb workers.dev activat
  progres('worker');
  try {
    await fa('POST', A + '/workers/workers', { name: NOM_WORKER, logpush: false, observability: { enabled: false }, subdomain: { enabled: true, previews_enabled: false }, tags: [], tail_consumers: [] });
  } catch (e) { if (!/exist|already|10013|10002/i.test(e.message + (e.codis || []).join(' '))) throw e; }
  const inici = testimoni();
  const versio = await fa('POST', A + '/workers/workers/' + NOM_WORKER + '/versions', {
    main_module: 'worker.js', compatibility_date: '2025-09-01',
    modules: [{ name: 'worker.js', content_type: 'application/javascript+module', content_base64: aB64(enc.encode(codi)) }],
    bindings: [{ type: 'd1', name: 'DB', database_id: db.uuid || db.id }, { type: 'secret_text', name: 'CLAU_INICI', text: inici }],
  });
  await fa('POST', A + '/workers/scripts/' + NOM_WORKER + '/deployments', { strategy: 'percentage', versions: [{ percentage: 100, version_id: versio.id }] });
  try { await fa('POST', A + '/workers/scripts/' + NOM_WORKER + '/subdomain', { enabled: true, previews_enabled: false }); } catch (e) { /* ja hi era */ }
  // cada mitja hora: els recordatoris programats i la còpia de seguretat diària, encara que ningú no obri l'app
  // (si no es pot, ho fa la primera petició que arribi)
  try { await fa('PUT', A + '/workers/scripts/' + NOM_WORKER + '/schedules', [{ cron: '7,37 * * * *' }]); } catch (e) { /* res */ }
  const url = `https://${NOM_WORKER}.${sub}.workers.dev`;
  // un subdomini nou triga una mica a respondre
  progres('espera');
  let llest = false;
  for (let i = 0; i < 60 && !llest; i++) {
    try { const r = await peticio(url, '/'); llest = r && r.app === 'xoriguer-futbol-club'; } catch (e) { /* encara no */ }
    if (!llest) await new Promise(ok => setTimeout(ok, 3000));
  }
  if (!llest) { const e = new Error('no-respon'); e.url = url; e.inici = inici; throw e; }
  return { url, inici, compte: ac, base: db.uuid || db.id };
}

// ------------------------------------------------------------------ sessió i usuaris
// S (estat de la sessió en aquest aparell): {url, id, login, nom, rol, ambits, sessio, uk, des, h, noms, claus, ultim}
const tot = S => S.rol === 'admin' || S.rol === 'junta';
const DEL_CLUB = ['club', 'in', 'qd', 'eqc', 'tr', 'pt'];
const ambitDe = c => { const [t, a, b] = c.split(':'); return DEL_CLUB.includes(t) ? 'club' : (t === 'ex' || t === 'ss') ? 'bib' : (t === 'fm' || t === 'rs') ? `f:${a}:${b}` : 'e:' + a; };
const clauAmbit = (S, a) => S.claus[a === 'bib' ? 'club' : a];
// la tresoreria (IBAN, mandats, remeses) va a l'àmbit del club però amb una clau que només té la junta
const deJunta = c => c.startsWith('tr:') || c.startsWith('jp:');
const clauDe = (S, c, a) => (deJunta(c) ? S.claus.tre : clauAmbit(S, a));
const nomClau = (c, a) => (deJunta(c) ? 'tre' : a === 'bib' ? 'club' : a);
function potLlegir(S, a) { return tot(S) || a === 'club' || a === 'bib' || (S.ambits || []).includes(a.split(':')[1]); }
// la clau d'una família: de la clau del seu equip (la té qui porta l'equip)
async function clauFamilia(tk, jid) {
  const base = await cr.subtle.importKey('raw', deB64(tk), 'HKDF', false, ['deriveBits']);
  return aB64(new Uint8Array(await cr.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: enc.encode('xoriguer-futbol:familia:' + jid) }, base, 256)));
}
// 2.18: la llavor de les claus de família d'un equip: «fk:<equip>» si les claus de l'equip s'han canviat (els enllaços
// de les famílies continuen valent), si no la clau de l'equip
const llavor = (S, t) => S.claus['fk:' + t] || S.claus['e:' + t];
async function clausFamilies(S, ambits) {
  for (const a of ambits) {
    if (!a.startsWith('f:') || S.claus[a]) continue;
    const [, t, j] = a.split(':');
    if (llavor(S, t)) S.claus[a] = await clauFamilia(llavor(S, t), j);
  }
}
function potEscriure(S, a) { return a === 'club' ? tot(S) : potLlegir(S, a); }

// el primer administrador: claus noves i el club que hi ha en aquest aparell passa al servidor
async function iniciaClub(url, inici, { login, nom, contrasenya }, C) {
  const id = nouId(), t = testimoni(), uk = clauNova(), cmk = clauNova(), ck = clauNova();
  const sb = await sobre(contrasenya, { t, uk });
  const claus = [
    { n: 'mestra:' + id, u: id, d: await xifra(uk, cmk, 'mestra:' + id) },
    { n: 'uk:' + id, u: null, d: await xifra(cmk, uk, 'uk:' + id) },
    { n: 'k:club', u: null, d: await xifra(cmk, ck, 'k:club') },
  ];
  const tks = {};
  for (const e of C.equips) { tks['e:' + e.id] = clauNova(); claus.push({ n: 'k:e:' + e.id, u: null, d: await xifra(cmk, tks['e:' + e.id], 'k:e:' + e.id) }); }
  await peticio(url, '/inicia', { inici, cos: { usuari: { id, login, nom, rol: 'admin', ambits: [], ...sb, testimoni: t }, claus } });
  return { url, id, login, nom, rol: 'admin', ambits: [], sessio: id + '.' + t, uk, des: 0, h: {}, noms: {}, claus: { club: ck, ...tks }, ultim: {}, silenci: true };
}
async function entra(url, login, contrasenya) {
  login = login.trim().toLowerCase();
  const { sal } = await peticio(url, '/sal', { cos: { login } });
  const { verif, k } = await deriva(contrasenya, sal);
  const r = await peticio(url, '/entra', { cos: { login, verif } });
  const s = JSON.parse(await desxifra(k, r.entrada, 'entrada'));
  return { url, id: r.id, login, nom: '', rol: r.rol, ambits: [], sessio: r.id + '.' + s.t, uk: s.uk, des: 0, h: {}, noms: {}, claus: {}, ultim: {}, inicial: true };
}
// les claus que arriben del servidor -> S.claus (i la mestra, si n'hi ha)
async function obreClaus(S, files) {
  const per = Object.fromEntries(files.map(f => [f.n, f.d]));
  const claus = {};
  let cmk = null;
  if (per['mestra:' + S.id]) cmk = await desxifra(S.uk, per['mestra:' + S.id], 'mestra:' + S.id);
  for (const f of files) {
    try {
      if (cmk && f.n.startsWith('k:')) claus[f.n.slice(2)] = await desxifra(cmk, f.d, f.n);
      else if (f.n.startsWith('g:' + S.id + ':')) claus[f.n.slice(('g:' + S.id + ':').length)] = await desxifra(S.uk, f.d, f.n);
    } catch (e) { /* una clau que no és per a mi */ }
  }
  // 2.18: només les claus que el servidor encara li dona (un equip tret, fora); les que han canviat (claus noves
  // després de treure algú) es guarden una estona per llegir el que encara arribi xifrat amb l'anterior
  S.vells = S.vells || {};
  for (const [n, k] of Object.entries(claus)) if (S.claus[n] && S.claus[n] !== k) S.vells[n] = [S.claus[n], ...(S.vells[n] || [])].slice(0, 3);
  // les claus de família (derivades) es queden si la seva llavor no ha canviat
  const llNova = t => claus['fk:' + t] || claus['e:' + t];
  const fam = Object.fromEntries(Object.entries(S.claus).filter(([n]) => n.startsWith('f:') && llavor(S, n.split(':')[1]) && llavor(S, n.split(':')[1]) === llNova(n.split(':')[1])));
  S.claus = { ...fam, ...claus };
  return { cmk, per };
}
// admin: una clau que obre l'usuari (UK) a partir del que hi ha al servidor
async function ukDe(S, id) {
  const r = await peticio(S.url, '/sinc?des=' + 1e15, { sessio: S.sessio });
  const { cmk, per } = await obreClaus(S, r.claus);
  if (!cmk) throw new Error('sense-mestra');
  return { cmk, uk: per['uk:' + id] ? await desxifra(cmk, per['uk:' + id], 'uk:' + id) : null, per };
}
// crea o canvia un usuari (administradors). x = {id?, login, nom, rol, ambits, actiu, contrasenya?}
async function desaUsuari(S, x) {
  const nou = !x.id;
  const id = x.id || nouId();
  const { cmk, uk: ukVell, per } = await ukDe(S, id);
  const uk = ukVell || clauNova();
  const ck = S.claus.club;
  const usuari = { id, login: x.login.trim().toLowerCase(), nom: x.nom || '', rol: x.rol, ambits: x.rol === 'entrenador' ? x.ambits : [], actiu: x.actiu !== false };
  if (nou || x.contrasenya) Object.assign(usuari, await sobre(x.contrasenya, { t: usuari.testimoni = testimoni(), uk }));
  const claus = [], esborra = [];
  if (!ukVell) claus.push({ n: 'uk:' + id, u: null, d: await xifra(cmk, uk, 'uk:' + id) });
  const vol = new Set(usuari.rol === 'entrenador' ? ['club', ...usuari.ambits.flatMap(a => S.claus['fk:' + a] ? ['e:' + a, 'fk:' + a] : ['e:' + a])] : ['club']);
  if (usuari.rol !== 'entrenador') claus.push({ n: 'mestra:' + id, u: id, d: await xifra(uk, cmk, 'mestra:' + id) });
  else if (per['mestra:' + id]) esborra.push('mestra:' + id);
  for (const a of vol) {
    const k = a === 'club' ? ck : S.claus[a];
    if (!k) throw new Error('sense-clau:' + a);
    if (!per['g:' + id + ':' + a]) claus.push({ n: 'g:' + id + ':' + a, u: id, d: await xifra(uk, k, 'g:' + id + ':' + a) });
  }
  for (const n of Object.keys(per)) if (n.startsWith('g:' + id + ':') && !vol.has(n.slice(('g:' + id + ':').length))) esborra.push(n);
  await peticio(S.url, '/usuaris', { sessio: S.sessio, cos: { usuari, claus, esborra } });
  return id;
}
const usuaris = S => peticio(S.url, '/usuaris', { sessio: S.sessio }).then(r => r.usuaris);
const esborraUsuari = (S, id) => peticio(S.url, '/usuaris/esborra', { sessio: S.sessio, cos: { id } });
// 2.18: claus noves per a tot el club (administrador), després de treure algú: qui ja no hi és pot tenir les d'abans
// guardades, però no les noves. Claus de l'equip, del club, de la junta i la mestra, noves; els enllaços de les famílies
// continuen valent (la seva llavor es manté). Després cal tornar a pujar totes les dades xifrades amb les noves (motor.reXifra).
async function rotaClaus(S) {
  if (S.rol !== 'admin') throw Object.assign(new Error('nomes-admin'), { codi: 'nomes-admin' });
  const r = await peticio(S.url, '/sinc?des=' + 1e15, { sessio: S.sessio });
  const { cmk, per } = await obreClaus(S, r.claus);
  if (!cmk) throw new Error('sense-mestra');
  const us = await usuaris(S);
  const noms = Object.keys(S.claus).filter(n => n === 'club' || n === 'tre' || n.startsWith('e:'));
  const cmk2 = clauNova(), nous = {};
  for (const n of noms) nous[n] = clauNova();
  for (const n of noms) if (n.startsWith('e:')) nous['fk:' + n.slice(2)] = llavor(S, n.slice(2));
  const claus = [];
  for (const [n, k] of Object.entries(nous)) claus.push({ n: 'k:' + n, u: null, d: await xifra(cmk2, k, 'k:' + n) });
  for (const u of us) {
    if (!per['uk:' + u.id]) continue;
    const uk = await desxifra(cmk, per['uk:' + u.id], 'uk:' + u.id);
    claus.push({ n: 'uk:' + u.id, u: null, d: await xifra(cmk2, uk, 'uk:' + u.id) });
    if (!u.actiu) continue;
    if (u.rol !== 'entrenador') claus.push({ n: 'mestra:' + u.id, u: u.id, d: await xifra(uk, cmk2, 'mestra:' + u.id) });
    const vol = u.rol === 'entrenador' ? ['club', ...(u.ambits || []).flatMap(a => ['e:' + a, 'fk:' + a])] : ['club'];
    for (const a of vol) if (nous[a]) claus.push({ n: 'g:' + u.id + ':' + a, u: u.id, d: await xifra(uk, nous[a], 'g:' + u.id + ':' + a) });
  }
  for (let i = 0; i < claus.length; i += 400) await peticio(S.url, '/claus', { sessio: S.sessio, cos: { claus: claus.slice(i, i + 400) } });
  // les d'abans, per llegir el que encara arribi amb elles; i tot es tornarà a pujar amb les noves
  S.vells = S.vells || {};
  for (const n of noms) S.vells[n] = [S.claus[n], ...(S.vells[n] || [])].slice(0, 3);
  S.claus = { ...Object.fromEntries(Object.entries(S.claus).filter(([n]) => n.startsWith('f:'))), ...nous };
  S.h = {}; S.silenci = true;   // sense omplir l'historial
  return { claus: claus.length };
}
// 2.18: cal la contrasenya d'ara i la sessió es fa nova (les dels altres aparells deixen de valer)
async function canviaContrasenya(S, vella, nova) {
  const { sal } = await peticio(S.url, '/sal', { cos: { login: S.login } });
  const vell = (await deriva(vella, sal)).verif;
  const t = testimoni();
  const r = await peticio(S.url, '/contrasenya', { sessio: S.sessio, cos: { ...await sobre(nova, { t, uk: S.uk }), vell, testimoni: t } });
  // un servidor d'abans de la versió 7 no canvia la sessió: aleshores el sobre nou ha de dur l'antiga
  if (r && r.nou) S.sessio = S.sessio.split('.')[0] + '.' + t;
  else await peticio(S.url, '/contrasenya', { sessio: S.sessio, cos: await sobre(nova, { t: S.sessio.split('.')[1], uk: S.uk }) });
}
async function historial(S, abans) {
  const r = await peticio(S.url, '/historial' + (abans ? '?abans=' + abans : ''), { sessio: S.sessio });
  const out = [];
  for (const x of r.canvis) {
    let h = null;
    if (deJunta(x.c) && !S.claus.tre) continue;
    const k = clauDe(S, x.c, x.a);
    if (x.h && k) { try { h = JSON.parse(await desxifra(k, x.h, x.c + '#h')); } catch (e) { h = null; } }
    out.push({ id: x.id, quan: x.q, qui: r.usuaris[x.u] || '?', ambit: x.a, clau: x.c, h });
  }
  return out;
}

// ------------------------------------------------------------------ sincronització
// opc: {S, club: () => C, nouEquip(tid), ocupat: () => bool (un diàleg obert: no es toca res), aplicat(res), desa()}
const MAX_REG = 1.9e6;   // el servidor no accepta registres de més de 2e6 caràcters
function motor(opc) {
  let enMarxa = null;
  const S = () => opc.S();
  async function baixa() {
    const s = S();
    if (opc.ocupat && opc.ocupat()) return false;
    let canviat = false, primer = true;
    // 2.14: un aparell de la junta que ve d'abans torna a baixar-ho tot un cop (per agafar les dades privades, jp:)
    if (!s.v214) { if (s.des && tot(s)) s.des = 0; s.v214 = 1; }
    for (;;) {
      const r = await peticio(s.url, '/sinc?des=' + (s.des || 0), { sessio: s.sessio });
      if (primer) {
        primer = false;
        Object.assign(s, { rol: r.jo.rol, ambits: r.jo.ambits, nom: r.jo.nom, login: r.jo.login });
        await obreClaus(s, r.claus);
        // un entrenador que ja no porta un equip: fora d'aquest aparell
        const C = opc.club();
        if (!tot(s)) {
          const abans = C.equips.length;
          C.equips = C.equips.filter(t => s.ambits.includes(t.id));
          for (const c of Object.keys(s.h)) if (!potLlegir(s, ambitDe(c))) { delete s.h[c]; delete s.noms[c]; }
          if (C.equips.length !== abans) canviat = true;
        }
      }
      const C = opc.club();
      const locals = registres(C, opc.familia);
      await clausFamilies(s, r.dades.map(f => f.a));
      const canvis = [];
      for (const f of r.dades) {
        // 2.18: l'àmbit el diu la clau, no el servidor (un entrenador no pot colar un registre en un altre equip ni al club)
        if (f.a !== ambitDe(f.c)) continue;
        const k = clauDe(s, f.c, f.a);
        if (!k) continue;
        // si aquí hi ha un canvi que encara no ha pujat, es queda el d'aquí
        // (la primera baixada d'un aparell nou: mana el servidor)
        const l = locals.get(f.c);
        // les dades privades que aquest aparell encara no havia vist: mana el servidor
        const jpNou = f.c.startsWith('jp:') && s.h[f.c] === undefined;
        if (!s.inicial && !jpNou && (l ? hash(l.v) : undefined) !== s.h[f.c]) continue;
        let v = null, txt = null;
        if (f.d !== null) {
          try { txt = await desxifra(k, f.d, f.c); } catch (e) {
            for (const kv of (s.vells || {})[nomClau(f.c, f.a)] || []) { try { txt = await desxifra(kv, f.d, f.c); break; } catch (e2) { /* la següent */ } }
          }
          try { v = JSON.parse(txt); } catch (e) { continue; }
        }
        if (txt === null) { delete s.h[f.c]; delete s.noms[f.c]; } else { s.h[f.c] = hash(txt); s.noms[f.c] = descriu(f.c, v); }
        if (l && txt !== null && l.v === txt) continue;
        canvis.push({ c: f.c, v });
      }
      if (canvis.length) {
        const res = aplica(C, canvis, opc.nouEquip, { tre: tot(s) });
        canviat = true;
        if (opc.aplicat) await opc.aplicat(res);
      }
      s.des = r.fins;
      if (!r.mes) break;
    }
    // un entrenador: les dades privades dels jugadors no es queden en aquest aparell
    if (!tot(s) && purgaPrivats(opc.club())) canviat = true;
    // 2.15: el que puja just després d'entrar (valors per defecte d'aquest aparell) no és un canvi de ningú: fora de l'historial
    if (s.inicial) s.silenci = true;
    delete s.inicial;
    return canviat;
  }
  async function puja() {
    const s = S(), C = opc.club();
    // un aparell que acaba d'entrar no puja res fins que no ha baixat el club un cop
    // (si no, el club buit d'aquí trepitjaria el nom, l'escut... del servidor)
    if (s.inicial) return 0;
    const m = registres(C, opc.familia);
    const ara = Date.now();
    // equips nous de la junta: clau nova per a l'equip
    if (tot(s)) {
      const falten = [...new Set([...m.entries()].map(([c, x]) => nomClau(c, x.a)))].filter(n => !s.claus[n] && !n.startsWith('f:'));
      if (falten.length) {
        const r = await peticio(s.url, '/sinc?des=' + 1e15, { sessio: s.sessio });
        const { cmk } = await obreClaus(s, r.claus);
        const noves = [];
        for (const a of falten) if (!s.claus[a] && cmk) { const k = clauNova(); s.claus[a] = k; noves.push({ n: 'k:' + a, u: null, d: await xifra(cmk, k, 'k:' + a) }); }
        if (noves.length) await peticio(s.url, '/claus', { sessio: s.sessio, cos: { claus: noves } });
      }
    }
    await clausFamilies(s, [...[...m.values()].map(x => x.a), ...Object.keys(s.h).filter(c => c.startsWith('fm:')).map(ambitDe)]);
    const llista = [];
    for (const [c, x] of m) {
      if (!potEscriure(s, x.a) || !clauDe(s, c, x.a)) continue;
      if (c === 'pt' && s.rol !== 'admin') continue;
      const h = hash(x.v);
      if (s.h[c] === h) continue;
      // dades privades buides que el servidor encara no té (o que aquest aparell no ha vist): res a pujar
      if (c.startsWith('jp:') && s.h[c] === undefined && x.v === '{}') continue;
      llista.push({ c, a: x.a, txt: x.v, h, acc: s.h[c] === undefined ? 'nou' : 'canvi' });
    }
    for (const c of Object.keys(s.h)) {
      // les respostes són de les famílies: l'equip no les esborra mai
      if (m.has(c) || c.startsWith('rs:')) continue;
      const a = ambitDe(c);
      if (!potEscriure(s, a) || !clauDe(s, c, a)) continue;
      if (c.startsWith('eq:') && !tot(s)) continue;
      if (c === 'pt' && s.rol !== 'admin') continue;
      llista.push({ c, a, txt: null, h: undefined, acc: 'esborrat' });
    }
    if (!llista.length) { delete s.silenci; return 0; }
    let n = 0;
    const grans = [];
    for (let i = 0; i < llista.length;) {
      const tros = [];
      let mida = 0;
      while (i < llista.length && tros.length < 40 && (mida < 1.2e6 || !tros.length)) { tros.push(llista[i]); mida += (llista[i].txt || '').length * 1.4 + 200; i++; }
      const dades = [];
      for (const x of tros) {
        const k = clauDe(s, x.c, x.a);
        const v = x.txt === null ? null : JSON.parse(x.txt);
        const txtX = x.txt !== null && x.c.startsWith('fm:') && llavor(s, x.c.split(':')[1]) ? JSON.stringify({ ...JSON.parse(x.txt), kav: await clauAvisos(s, x.c.split(':')[1]) }) : x.txt;
        let d = x.txt === null ? null : await xifra(k, txtX, x.c);
        // 2.14.3: un registre que el servidor no acceptaria (més de 2 MB xifrat) no puja, però no atura la resta
        if (d && d.length > MAX_REG) { grans.push({ c: x.c, n: (descriu(x.c, v) || {}).n || '' }); x.salta = true; continue; }
        // l'historial: una línia per cosa i per estona (un partit en directe no l'omple)
        let h = null;
        const desc = v ? descriu(x.c, v) : { ...(s.noms[x.c] || descriu(x.c, null)) };
        if (x.c.startsWith('fo:')) { const ju = m.get('ju:' + x.c.slice(3)); desc.n = ju ? JSON.parse(ju.v).nom : (s.noms['ju:' + x.c.slice(3)] || {}).n; }
        // (la primera pujada del club no omple l'historial)
        if (!s.silenci && !x.c.startsWith('fm:') && !x.c.startsWith('jp:') && (x.acc !== 'canvi' || !(s.ultim[x.c] > ara - 15 * 60000))) { h = await xifra(k, JSON.stringify({ ...desc, acc: x.acc }), x.c + '#h'); s.ultim[x.c] = ara; }
        dades.push({ c: x.c, a: x.a, d, h });
      }
      if (dades.length) await peticio(s.url, '/sinc', { sessio: s.sessio, cos: { dades } });
      for (const x of tros) {
        if (x.salta) continue;
        if (x.txt === null) { delete s.h[x.c]; delete s.noms[x.c]; } else { s.h[x.c] = x.h; s.noms[x.c] = descriu(x.c, JSON.parse(x.txt)); }
        n++;
      }
      if (opc.desa) opc.desa();
    }
    for (const c of Object.keys(s.ultim)) if (s.ultim[c] < ara - 15 * 60000) delete s.ultim[c];
    delete s.silenci;
    if (grans.length && opc.massaGran) opc.massaGran(grans);
    return n;
  }
  // primer es baixa (claus i canvis dels altres), després es puja el que s'ha fet aquí
  function sincronitza() {
    if (enMarxa) return enMarxa;
    enMarxa = (async () => {
      try { const b = await baixa(); const p = await puja(); return { baixats: b, pujats: p }; }
      finally { enMarxa = null; if (opc.desa) opc.desa(); }
    })();
    return enMarxa;
  }
  return { sincronitza, baixa, puja };
}

// ------------------------------------------------------------------ famílies (versió 2 del servidor)
// L'equip crea un accés per a la família d'un jugador: un enllaç amb l'identificador, el testimoni i la clau FK.
// F (la família, en el seu aparell): {url, sessio, k, equip, jugador, des, fm, rs: {<partit>: {va, nota, quan}}}
async function creaFamilia(S, tid, jid, nom) {
  if (!llavor(S, tid)) throw new Error('sense-clau');
  const id = nouId(), t = testimoni();
  await peticio(S.url, '/families', { sessio: S.sessio, cos: { id, equip: tid, jugador: jid, testimoni: t, nom: nom || '' } });
  return { id, sessio: id + '.' + t, k: await clauFamilia(llavor(S, tid), jid) };
}
const families = (S, tid) => peticio(S.url, '/families?equip=' + tid, { sessio: S.sessio }).then(r => r.families);
const esborraFamilia = (S, id) => peticio(S.url, '/families/esborra', { sessio: S.sessio, cos: { id } });
// l'enllaç: …/xoriguer-futbol/#fam=<adreça>&f=<id.testimoni>&k=<clau>
// amb pont: …&p=<adreça del pont> (perquè la primera vegada ja s'hi pugui arribar encara que hi hagi bloqueig)
function enllacFamilia(base, url, acc, pont) {
  return base + '#fam=' + encodeURIComponent(url) + '&f=' + acc.sessio + '&k=' + encodeURIComponent(acc.k.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''))
    + (pont ? '&p=' + encodeURIComponent(pont) : '');
}
function llegeixEnllacFamilia(hash) {
  const h = new URLSearchParams(String(hash || '').replace(/^#/, ''));
  if (!h.get('fam') || !h.get('f') || !h.get('k')) return null;
  const k = h.get('k').replace(/-/g, '+').replace(/_/g, '/');
  const p = netPont(h.get('p'));
  return { url: adreca(h.get('fam')), sessio: h.get('f'), k: k + '==='.slice((k.length + 3) % 4), des: 0, fm: null, rs: {}, ...(p ? { pont: p } : {}) };
}
async function sincFamilia(F) {
  let canvi = false;
  for (;;) {
    const r = await peticio(F.url, '/familia/sinc?des=' + (F.des || 0), { familia: F.sessio });
    F.equip = r.jo.equip; F.jugador = r.jo.jugador;
    for (const f of r.dades) {
      const p = f.c.split(':');
      let v = null;
      if (f.d !== null) { try { v = JSON.parse(await desxifra(F.k, f.d, f.c)); } catch (e) { continue; } }
      if (p[0] === 'fm') F.fm = v;
      else if (p[0] === 'rs') { if (v) F.rs[p[3]] = v; else delete F.rs[p[3]]; }
      canvi = true;
    }
    F.des = r.fins;
    if (!r.mes) break;
  }
  return canvi;
}
// la resposta a un partit o entrenament: {va: true|false, nota} (o null per treure-la)
// opc.silenci: no avisa els entrenadors (una confirmació de lectura)
async function respon(F, eid, v, opc = {}) {
  const val = v ? { ...v, quan: Date.now() } : null;
  await peticio(F.url, '/familia/resposta', { familia: F.sessio, cos: { c: `rs:${F.equip}:${F.jugador}:${eid}`, d: val ? await xifra(F.k, JSON.stringify(val), `rs:${F.equip}:${F.jugador}:${eid}`) : null, ...(opc.silenci ? { silenci: true } : {}) } });
  if (val) F.rs[eid] = val; else delete F.rs[eid];
  return val;
}

// ------------------------------------------------------------------ avisos al mòbil
const clauPush = url => peticio(url, '/push/clau').then(r => r.clau);
const subJson = sub => { const j = sub.toJSON ? sub.toJSON() : sub; return { endpoint: j.endpoint, p256dh: j.keys ? j.keys.p256dh : j.p256dh, auth: j.keys ? j.keys.auth : j.auth }; };
const subscriuFamilia = (F, sub) => peticio(F.url, '/familia/push', { familia: F.sessio, cos: subJson(sub) });
// versió 6: quins avisos no vol rebre la família (['recordatori', 'comunicat'...])
const preferenciesFamilia = (F, no) => peticio(F.url, '/familia/preferencies', { familia: F.sessio, cos: { no } });
const llegeixPreferencies = F => peticio(F.url, '/familia/preferencies', { familia: F.sessio }).then(r => r.no || []);
const subscriuUsuari = (S, sub) => peticio(S.url, '/push/subscriu', { sessio: S.sessio, cos: subJson(sub) });
const treuSubscripcio = (url, endpoint) => peticio(url, '/push/surt', { cos: { endpoint } });
// la bústia (app d'Android i de Windows, versió 4): l'aparell s'hi subscriu amb un testimoni secret i hi va a buscar els avisos
const testimoniBustia = () => 'bustia:' + aB64u(aleatori(32));
const bustia = (url, endpoint) => peticio(url, '/push/bustia?t=' + encodeURIComponent(endpoint.replace(/^bustia:/, ''))).then(r => r.avisos || []);
// {equip, titol, text, jugadors (o null: tothom), partit}
// 2.18: el text dels avisos, xifrat amb la clau d'avisos de l'equip (derivada de la seva llavor; les famílies la reben
// dins de la seva fitxa) o del club (la junta). El servidor només veu «-»; el mòbil el desxifra en mostrar l'avís.
async function derivaAvisos(base) {
  const k = await cr.subtle.importKey('raw', deB64(base), 'HKDF', false, ['deriveBits']);
  return aB64(new Uint8Array(await cr.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: enc.encode('xoriguer-futbol:avisos') }, k, 256)));
}
async function clauAvisos(S, grup) { const b = grup === 'club' ? S.claus.club : llavor(S, grup); return b ? derivaAvisos(b) : null; }
async function ambXifrat(S, grup, m) {
  const k = await clauAvisos(S, grup);
  if (!k) return m;
  const kid = 'av:' + grup;
  return { ...m, titol: '-', text: '-', x: await xifra(k, JSON.stringify({ titol: m.titol, text: m.text }), kid), k: kid };
}
// {av:<grup>: clau} de tot el que porta aquest aparell (per al service worker, l'APK i Windows)
async function clausAvisos(S) {
  const o = {};
  if (S && S.claus) {
    if (S.claus.club) o['av:club'] = await derivaAvisos(S.claus.club);
    for (const n of Object.keys(S.claus)) if (n.startsWith('e:')) o['av:' + n.slice(2)] = await derivaAvisos(llavor(S, n.slice(2)));
  }
  return o;
}
async function obreAvis(claus, m) {
  if (!m || !m.x || !m.k || !claus || !claus[m.k]) return null;
  try { return JSON.parse(await desxifra(claus[m.k], m.x, m.k)); } catch (e) { return null; }
}
// (xifrat si el servidor és de la versió 7 o més nova: S.xa, que posa l'app; els d'abans enviarien «-»)
const avisaFamilies = async (S, m, xif = S.xa) => peticio(S.url, '/push/envia', { sessio: S.sessio, cos: xif ? await ambXifrat(S, m.equip, m) : m });
// recordatoris programats (servidor versió 5): la llista sencera d'un equip o del club ('club')
const desaRecordatoris = async (S, grup, llista, xif = S.xa) => peticio(S.url, '/recordatoris', { sessio: S.sessio, cos: { grup, llista: xif ? await Promise.all(llista.map(x => ambXifrat(S, grup, x))) : llista } });
// (el text xifrat, 2.18, es desxifra aquí amb les claus d'avisos d'aquest aparell)
const recordatorisProgramats = async S => {
  const l = (await peticio(S.url, '/recordatoris', { sessio: S.sessio })).recordatoris, k = await clausAvisos(S);
  for (const r of l) { const o = r.x ? await obreAvis(k, r) : null; if (o) { r.titol = o.titol; r.text = o.text; } }
  return l;
};

// ------------------------------------------------------------------ inscripcions en línia
// La família xifra amb la clau pública de la campanya (ECDH P-256 + AES-GCM); només la junta en té la privada.
const ECDH = { name: 'ECDH', namedCurve: 'P-256' };
const aB64u = b => aB64(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64u = t => deB64(t.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((t.length + 3) % 4));
async function clauCompartida(priv, pub) {
  const bits = await cr.subtle.deriveBits({ name: 'ECDH', public: pub }, priv, 256);
  const base = await cr.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
  return cr.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: enc.encode('xoriguer-futbol:inscripcio') }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function parellInscripcio() {
  const k = await cr.subtle.generateKey(ECDH, true, ['deriveBits']);
  return { pub: aB64u(await cr.subtle.exportKey('raw', k.publicKey)), priv: await cr.subtle.exportKey('jwk', k.privateKey) };
}
async function xifraInscripcio(pub, obj) {
  const eph = await cr.subtle.generateKey(ECDH, true, ['deriveBits']);
  const k = await clauCompartida(eph.privateKey, await cr.subtle.importKey('raw', deB64u(pub), ECDH, false, []));
  const iv = aleatori(12);
  const c = await cr.subtle.encrypt({ name: 'AES-GCM', iv }, k, enc.encode(JSON.stringify(obj)));
  return JSON.stringify({ v: 1, e: aB64u(await cr.subtle.exportKey('raw', eph.publicKey)), iv: aB64(iv), c: aB64(c) });
}
async function desxifraInscripcio(privJwk, text) {
  const x = JSON.parse(text);
  const priv = await cr.subtle.importKey('jwk', privJwk, ECDH, false, ['deriveBits']);
  const k = await clauCompartida(priv, await cr.subtle.importKey('raw', deB64u(x.e), ECDH, false, []));
  return JSON.parse(dec.decode(await cr.subtle.decrypt({ name: 'AES-GCM', iv: deB64(x.iv) }, k, deB64(x.c))));
}
// info (campus i torneigs, versió 4): {tipus, nom, dates, preu, text, opcions: [{id, nom, places, preu}]}, pública
const obreCampanya = (S, id, obert, info) => peticio(S.url, '/campanyes', { sessio: S.sessio, cos: { id, obert, ...(info ? { info } : {}) } });
const estatCampanya = (url, id) => peticio(url, '/inscripcio?c=' + id);
// torna {ok, espera: [opcions que ja eren plenes]}
const enviaInscripcio = async (url, campanya, pub, obj, opcions) => peticio(url, '/inscripcio', { cos: { campanya, d: await xifraInscripcio(pub, obj), ...(opcions && opcions.length ? { opcions } : {}) } });
const alliberaPlaces = (S, id, opcions) => peticio(S.url, '/campanyes/allibera', { sessio: S.sessio, cos: { id, opcions } });
const inscripcions = S => peticio(S.url, '/inscripcions', { sessio: S.sessio }).then(r => r.inscripcions);
const esborraInscripcions = (S, ids) => peticio(S.url, '/inscripcions/esborra', { sessio: S.sessio, cos: { ids } });

// ------------------------------------------------------------------ còpies de seguretat i informació del servidor
const info = url => peticio(url, '/');
const copies = S => peticio(S.url, '/copies', { sessio: S.sessio }).then(r => r.copies);
const fesCopia = S => peticio(S.url, '/copies/fes', { sessio: S.sessio, cos: {} });
const baixaCopia = (S, id) => peticio(S.url, '/copies/baixa?id=' + id, { sessio: S.sessio });
const restauraCopia = (S, quina) => peticio(S.url, '/copies/restaura', { sessio: S.sessio, cos: quina });
// la FCF a través del servidor del club (la web no hi pot anar directament)
const fcfPerServidor = S => ruta => peticio(S.url, '/fcf?r=' + encodeURIComponent(ruta), { sessio: S.sessio });

const API = { PRIVATS, CONTACTE, privatsDe, purgaPrivats, aB64, deB64, testimoni, nouId, clauNova, xifra, desxifra, deriva, sobre, registres, hash, aplica, descriu, refresca, peticio, adreca, installa, NOM_WORKER, ITERACIONS,
  iniciaClub, entra, obreClaus, desaUsuari, usuaris, esborraUsuari, canviaContrasenya, rotaClaus, clausAvisos, obreAvis, historial, motor, ambitDe, potEscriure, tot,
  clauFamilia, creaFamilia, families, esborraFamilia, enllacFamilia, llegeixEnllacFamilia, sincFamilia, respon,
  clauPush, subscriuFamilia, preferenciesFamilia, llegeixPreferencies, subscriuUsuari, treuSubscripcio, avisaFamilies, testimoniBustia, bustia, desaRecordatoris, recordatorisProgramats,
  parellInscripcio, xifraInscripcio, desxifraInscripcio, obreCampanya, estatCampanya, enviaInscripcio, inscripcions, esborraInscripcions, alliberaPlaces,
  info, copies, fesCopia, baixaCopia, restauraCopia, fcfPerServidor, PONT, netPont, posaPont, pontDe, estatPont, provaPont };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
arrel.XClub = API;
})(typeof window !== 'undefined' ? window : globalThis);
