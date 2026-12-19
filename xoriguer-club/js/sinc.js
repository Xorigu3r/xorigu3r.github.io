// XORIGUER CLUB · sincronització entre aparells: xifrat, registres i servidor (sense interfície; es prova amb Node).
// Cada club té el seu servidor al seu compte de Cloudflare (servidor/worker.js). Les dades viatgen i es guarden
// xifrades amb AES-GCM: el servidor (i Cloudflare) no poden llegir cap nom, telèfon, ruta ni foto.
//
// Claus:
//   CMK  clau mestra (admin i junta): obre totes les altres.
//   CK   clau del club: el club, els socis (sense les dades privades), sortides, rutes, avisos, enquestes i accidents.
//   TK   clau de tresoreria («tre»): dades privades dels socis (sp:), comptes (cm:) i comandes (eq:). El capità no la té.
//   PK   clau dels socis, derivada de la CK (HKDF): el que és públic del club (pb), la fitxa del carnet (fs:) i les
//        respostes dels socis (rs:, sg:, vt:, cs:). Va dins l'enllaç del soci (després del «#»: el servidor no la veu mai).
//   UK   una per usuari: obre les claus que se li han donat (servidor: «g:<usuari>:club», «mestra:<usuari>»).
//   La contrasenya de cadascú (PBKDF2) obre el seu «sobre» (UK i el testimoni de sessió). El servidor només en rep una prova.
'use strict';
(function (arrel) {
const cr = (typeof crypto !== 'undefined' && crypto.subtle) ? crypto : require('crypto').webcrypto;
const enc = new TextEncoder(), dec = new TextDecoder();

// ------------------------------------------------------------------ base64
function aB64(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(s);
}
function deB64(t) { const s = atob(t); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
const aB64u = t => t.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64u = t => { const k = String(t).replace(/-/g, '+').replace(/_/g, '/'); return k + '==='.slice((k.length + 3) % 4); };
const aleatori = n => cr.getRandomValues(new Uint8Array(n));
const testimoni = () => aB64u(aB64(aleatori(24)));
const nouId = () => Date.now().toString(36) + [...aleatori(5)].map(x => (x % 36).toString(36)).join('');
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');

// ------------------------------------------------------------------ xifrat
const clauNova = () => aB64(aleatori(32));
const memo = new Map();
function importa(k) {
  if (!memo.has(k)) memo.set(k, cr.subtle.importKey('raw', deB64(k), 'AES-GCM', false, ['encrypt', 'decrypt']));
  return memo.get(k);
}
async function xifra(k, text) {
  const iv = aleatori(12);
  const c = await cr.subtle.encrypt({ name: 'AES-GCM', iv }, await importa(k), enc.encode(text));
  return aB64(iv) + '.' + aB64(c);
}
async function desxifra(k, t) {
  const [iv, c] = t.split('.');
  return dec.decode(await cr.subtle.decrypt({ name: 'AES-GCM', iv: deB64(iv) }, await importa(k), deB64(c)));
}
// contrasenya -> prova per al servidor (verif) i clau per obrir el sobre (k); el servidor mai no veu k
const ITERACIONS = 310000;
async function deriva(contrasenya, sal) {
  const base = await cr.subtle.importKey('raw', enc.encode(String(contrasenya).normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await cr.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('xoriguer-club:' + sal), iterations: ITERACIONS }, base, 512));
  return { verif: hex(bits.slice(0, 32)), k: aB64(bits.slice(32)) };
}
// un usuari nou o una contrasenya nova: sal, prova i sobre xifrat
async function sobre(contrasenya, contingut) {
  const sal = aB64(aleatori(16));
  const { verif, k } = await deriva(contrasenya, sal);
  return { sal, verif, entrada: await xifra(k, JSON.stringify(contingut)) };
}
// la clau dels socis (PK): derivada de la del club
const memoPK = new Map();
function clauSocis(ck) {
  if (!memoPK.has(ck)) memoPK.set(ck, (async () => {
    const base = await cr.subtle.importKey('raw', deB64(ck), 'HKDF', false, ['deriveBits']);
    return aB64(new Uint8Array(await cr.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: enc.encode('xoriguer-club:socis') }, base, 256)));
  })());
  return memoPK.get(ck);
}

// ------------------------------------------------------------------ registres: el club en trossos petits
// Cada cosa és un registre amb clau pròpia (un soci, una sortida, una ruta...), així dos aparells poden canviar
// coses diferents alhora sense trepitjar-se.
//   àmbit «club» (admin/junta): club, so:<soci>, sp:<soci> (tre), cm:<id> (tre), eq:<id> (tre)
//   àmbit «act» (també el capità): sr: sortides, ru: rutes, av: avisos, en: enquestes, ac: accidents,
//                                  fp: signatures de les normes recollides en persona (servidor versió 3)
//   àmbit «pub» (qualsevol usuari): pb, el que veuen tots els socis amb enllaç (opc.pub(D))
//   àmbit «so:<soci>»: fs:<soci> fitxa del carnet (admin/junta), rs:<soci>:<sortida>, sg:<soci>:<id>, vt:<soci>:<enquesta>,
//                      cs:<soci>:<temporada> consentiments de protecció de dades (servidor versió 4)
//                      (sg:, vt: i cs: només els escriu el soci; el personal, només rs:)
//                      pd:<soci>:dades proposta de canvis a les seves dades (servidor versió 5): l'escriu el soci; la junta
//                      l'accepta o la rebutja (hi deixa {estat, quan}). El capità no la rep (hi pot haver el correu).
const RE_ID = /^[a-z0-9]{4,24}$/;
const RESP = ['rs', 'sg', 'vt', 'cs', 'pd'];
const RE_RESP = /^(rs|sg|vt|cs|pd):[a-z0-9]{4,24}:[a-z0-9]{4,24}$/;
// dades privades del soci: van a part (sp:) amb la clau de tresoreria; el capità no les rep mai.
// La resta (també la salut, el naixement, els tutors, qui el pot recollir i els consentiments) va amb el soci (so:, clau del
// club): el cap de grup la necessita a la Llista del dia (a qui trucar, si és menor, si hi ha consentiment de salut).
const PRIVATS = ['correu', 'quotes', 'nota', 'sepa'];   // sepa: IBAN i mandat (1.3.0)
const treuPrivats = s => { const r = {}; for (const k in s) if (!PRIVATS.includes(k)) r[k] = s[k]; return r; };
const nomesPrivats = s => { const r = {}; for (const k of PRIVATS) if (s[k] !== undefined) r[k] = s[k]; return r; };
// llistes del model D: prefix -> [nom a D, àmbit]
const LLISTES = { cm: ['comptes', 'club'], eq: ['comandes', 'club'], sr: ['sortides', 'act'], ru: ['rutes', 'act'], av: ['avisos', 'act'], en: ['enquestes', 'act'], ac: ['accidents', 'act'], fp: ['firmes', 'act'] };
const TRE = ['sp', 'cm', 'eq'];
const deTre = c => TRE.includes(c.split(':')[0]);

// opc: {pub(D) -> objecte públic, fitxa(D, soci) -> fitxa del carnet o null, error(e)}. Si pub o fitxa fallen (dades
// estranyes), aquell registre no es fa, però la resta sí (la sincronització no s'atura); m.fallits diu quins són
// (perquè no s'esborrin del servidor).
function registres(D, opc = {}) {
  const m = new Map();
  m.fallits = new Set();
  const posa = (c, a, v) => m.set(c, { a, v: JSON.stringify(v === undefined ? null : v) });
  posa('club', 'club', { club: D.club || {}, grups: D.grups || [], normes: D.normes || [], repte: D.repte === undefined ? null : D.repte });
  for (const s of D.socis || []) {
    if (!s || !RE_ID.test(s.id || '')) continue;
    posa('so:' + s.id, 'club', treuPrivats(s));
    posa('sp:' + s.id, 'club', nomesPrivats(s));
    if (opc.fitxa) {
      let f = null;
      try { f = opc.fitxa(D, s); } catch (e) { f = null; m.fallits.add('fs:' + s.id); if (opc.error) opc.error(e); }
      if (f !== null && f !== undefined) posa('fs:' + s.id, 'so:' + s.id, f);
    }
  }
  for (const p of Object.keys(LLISTES)) {
    const [nom, a] = LLISTES[p];
    for (const x of D[nom] || []) if (x && RE_ID.test(x.id || '')) posa(p + ':' + x.id, a, x);
  }
  if (opc.pub) {
    let p;
    try { p = opc.pub(D); } catch (e) { p = undefined; m.fallits.add('pb'); if (opc.error) opc.error(e); }
    if (p !== undefined) posa('pb', 'pub', p);
  }
  // les respostes i les signatures (els vots no: són només del soci). Les signatures (sg:) tampoc no les puja el
  // personal (potEscriure), però hi han de ser perquè no s'esborrin.
  for (const c of Object.keys(D.resp || {})) {
    if (!RE_RESP.test(c) || c.startsWith('vt:') || D.resp[c] === null || D.resp[c] === undefined) continue;
    posa(c, 'so:' + c.split(':')[1], D.resp[c]);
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
// (les claus __proto__, constructor i prototype que arribin del servidor no es copien: no poden canviar el prototip)
const PERILL = ['__proto__', 'constructor', 'prototype'];
function refresca(o, v, guarda) {
  const g = [].concat(guarda || []);
  for (const k of Object.keys(o)) if (!(k in v) && !g.includes(k)) delete o[k];
  for (const k of Object.keys(v)) if (!PERILL.includes(k)) o[k] = v[k];
  return o;
}
// una llista nova que reaprofita els objectes que ja hi havia (per id)
function refrescaLlista(vella, nova) {
  const per = new Map((vella || []).filter(x => x && x.id).map(x => [x.id, x]));
  return (nova || []).map(x => (x && x.id && per.has(x.id) ? refresca(per.get(x.id), x) : x));
}
// aplica registres que arriben del servidor: [{c, v}] (v = objecte, o null si s'ha esborrat).
// opc.tre: aquest aparell té la clau de tresoreria (admin/junta). Torna què ha canviat: {club, socis, act, resp}
function aplica(D, canvis, opc = {}) {
  const res = { club: false, socis: false, act: false, resp: false };
  const llista = (nom, id, v) => {
    const arr = D[nom] = D[nom] || [];
    const i = arr.findIndex(x => x.id === id);
    if (v === null) { if (i >= 0) arr.splice(i, 1); return; }
    if (i >= 0) refresca(arr[i], v); else arr.push(v);
  };
  for (const { c, v } of canvis) {
    const [t, a] = c.split(':');
    // la fitxa del carnet i el que és públic els fa cada aparell
    if (t === 'pb' || t === 'fs') continue;
    if (t === 'club') {
      if (v) {
        D.club = refresca(D.club || {}, v.club || {});
        if (Array.isArray(v.grups)) D.grups = refrescaLlista(D.grups, v.grups);
        if (Array.isArray(v.normes)) D.normes = v.normes;
        if (v.repte !== null && v.repte !== undefined) D.repte = v.repte;
      }
      res.club = true; continue;
    }
    if (t === 'so') {
      D.socis = D.socis || [];
      const i = D.socis.findIndex(x => x.id === a);
      res.socis = true;
      if (v === null) { if (i >= 0) D.socis.splice(i, 1); continue; }
      // les dades privades no venen mai amb el soci: les d'aquí es queden (si és la junta)
      const net = treuPrivats(v);
      if (i >= 0) { refresca(D.socis[i], net, opc.tre ? PRIVATS : []); continue; }
      // les dades privades que han arribat abans que el soci
      const pv = opc.tre && D.spEspera && D.spEspera[a];
      if (pv) { for (const k of PRIVATS) if (pv[k] !== undefined) net[k] = pv[k]; delete D.spEspera[a]; }
      D.socis.push(net);
      continue;
    }
    if (t === 'sp') {
      if (!opc.tre) continue;
      res.socis = true;
      const s = (D.socis || []).find(x => x.id === a);
      if (!s) { D.spEspera = D.spEspera || {}; if (v) D.spEspera[a] = v; else delete D.spEspera[a]; continue; }
      for (const k of PRIVATS) { if (v && v[k] !== undefined) s[k] = v[k]; else delete s[k]; }
      continue;
    }
    if (LLISTES[t]) {
      llista(LLISTES[t][0], a, v);
      if (LLISTES[t][1] === 'act') res.act = true; else res.club = true;
      continue;
    }
    if (RESP.includes(t)) {
      D.resp = D.resp || {};
      if (v) D.resp[c] = v; else delete D.resp[c];
      res.resp = true;
    }
  }
  return res;
}
// què és cada registre, per a l'historial (es xifra amb la clau del seu àmbit)
function descriu(c, v) {
  const [t] = c.split(':');
  if (!v) return { t };
  if (t === 'club') return { t, n: (v.club && v.club.nom) || '' };
  if (t === 'sr') return { t, n: v.titol || '', d: v.dia || '' };
  if (t === 'ac') return { t, n: v.titol || v.lloc || '', d: v.dia || v.data || '' };
  return { t, n: String(v.nom || v.titol || v.concepte || v.pregunta || v.peca || (typeof v.text === 'string' ? v.text.slice(0, 40) : '') || '') };
}

// ------------------------------------------------------------------ servidor del club
// El pont del club (js/pont.js; a Google Apps Script o pont.php, als comptes del club, fora de Cloudflare): els caps de
// setmana de futbol es bloquegen IP de Cloudflare i el servidor del club (…workers.dev) pot no respondre. Si el club té
// pont i el servidor no respon en 10 s (GET) o 20 s (POST), es prova pel pont i durant 20 minuts s'hi va directament.
// Apps Script no deixa llegir capçaleres ni triar l'estat: la petició va dins d'un POST text/plain (sense «preflight»)
// amb {v, m, r, h: {Authorization, X-Inici}, b} i la resposta, dins d'un JSON {pont, host, v, s, b}. Les dades ja hi van xifrades.
const PONTS = new Map();   // adreça del servidor -> { pont, fins }
const PONT = { ESPERA_GET: 10000, ESPERA_POST: 20000, DURA: 20 * 60000, PROVA: 20000, NOM: 'xoriguer-club' };
// https://script.google.com/macros/s/<id>/exec o https://<web del club>/pont.php (sense consulta ni #)
function netPont(p) {
  try { const u = new URL(String(p || '').trim()); return u.protocol === 'https:' ? u.origin + u.pathname.replace(/\/+$/, '') : ''; } catch (e) { return ''; }
}
function posaPont(url, pont) {
  const b = adreca(url), p = netPont(pont);
  if (!b) return;
  if (!p) { PONTS.delete(b); return; }
  const ara = PONTS.get(b);
  if (!ara || ara.pont !== p) PONTS.set(b, { pont: p, fins: 0 });
}
const pontDe = url => { const x = PONTS.get(adreca(url)); return x ? x.pont : ''; };
// true: ara mateix s'hi passa (el servidor no responia)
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
  if (!j || j.error || typeof j.s !== 'number') return null;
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
// GET directe al pont (doGet de l'Apps Script o pont.php): diu si hi ha Cloudflare al davant
async function alPontGet(p) {
  try { const r = await amEspera(p, { method: 'GET', cache: 'no-store' }, PONT.PROVA); return r.ok ? await r.json() : null; } catch (e) { return null; }
}
// comprova que el pont és el d'aquest servidor i que hi arriba -> {versio} o error pont-xarxa | pont-altre | pont-servidor | pont-cloudflare
async function provaPont(url, pont) {
  const b = adreca(url), p = netPont(pont);
  const falla = c => { const e = new Error(c); e.codi = c; return e; };
  if (!b || !p) throw falla('pont-altre');
  const j = await alPont(p, '/', { method: 'GET' }, PONT.PROVA);
  if (!j) throw falla('pont-xarxa');
  if (j.host !== new URL(b).host) throw falla('pont-altre');
  const g = await alPontGet(p);
  if (g && g.cf) throw falla('pont-cloudflare');
  if (j.error || j.s !== 200) throw falla('pont-servidor');
  return { versio: j.v || 1 };
}
async function peticio(url, ruta, opc = {}) {
  const cap = { 'Content-Type': 'application/json' };
  if (opc.sessio) cap.Authorization = 'Club ' + opc.sessio;
  if (opc.soci) cap.Authorization = 'Soci ' + opc.soci;
  if (opc.inici) cap['X-Inici'] = opc.inici;
  const base = adreca(url) || String(url).replace(/\/+$/, '');
  const r = await arriba(base, ruta, { method: opc.cos ? 'POST' : 'GET', headers: cap, body: opc.cos ? JSON.stringify(opc.cos) : undefined, cache: 'no-store' });
  let j = null;
  try { j = await r.json(); } catch (e) { /* res */ }
  if (!r.ok) {
    const codi = (j && j.error) || 'http-' + r.status;
    // e.dades.fins: fins quan dura el bloqueig (5 intents fallits)
    const er = new Error(codi); er.codi = codi; er.estat = r.status; er.dades = j; throw er;
  }
  return j;
}
// adreça escrita a mà -> https://...workers.dev (només https; http només per a proves en aquest ordinador)
function adreca(t) {
  let u = String(t || '').trim();
  if (!u) return '';
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  try {
    const x = new URL(u);
    if (x.protocol !== 'https:' && !(x.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(x.hostname))) return '';
    return x.origin;
  } catch (e) { return ''; }
}
const info = url => peticio(url, '/');

// ------------------------------------------------------------------ Cloudflare: crea el servidor al compte del club
// La API de Cloudflare no es pot cridar des d'una pàgina web (CORS): ho fa l'app de Windows o la d'Android.
// cf(metode, ruta, cos) -> {success, result, errors}
const NOM_WORKER = 'xoriguer-club-servidor';
const CRON = '7,37 * * * *';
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
  try { await fa('PUT', A + '/workers/scripts/' + NOM_WORKER + '/schedules', [{ cron: CRON }]); } catch (e) { /* res */ }
  const url = `https://${NOM_WORKER}.${sub}.workers.dev`;
  // un subdomini nou triga una mica a respondre
  progres('espera');
  let llest = false;
  for (let i = 0; i < 60 && !llest; i++) {
    try { const r = await peticio(url, '/'); llest = r && r.app === NOM_WORKER; } catch (e) { /* encara no */ }
    if (!llest) await new Promise(ok => setTimeout(ok, 3000));
  }
  if (!llest) { const e = new Error('no-respon'); e.url = url; e.inici = inici; throw e; }
  return { url, inici, compte: ac, base: db.uuid || db.id };
}

// ------------------------------------------------------------------ sessió i usuaris
// S (estat de la sessió en aquest aparell): {url, id, login, nom, rol, sessio, uk, des, h, noms, claus: {club, tre, pub}, ultim}
const tot = S => !!S && (S.rol === 'admin' || S.rol === 'junta');
const ROLS = ['admin', 'junta', 'capita'];
function ambitDe(c) {
  const [t, a] = c.split(':');
  if (t === 'club' || t === 'so' || t === 'sp' || t === 'cm' || t === 'eq') return 'club';
  if (t === 'pb') return 'pub';
  if (t === 'fs' || RESP.includes(t)) return 'so:' + a;
  return 'act';
}
// la clau amb què va xifrat un registre
function clauDe(S, c, a) {
  if (deTre(c)) return S.claus.tre;
  if (a === 'pub' || a.startsWith('so:')) return S.claus.pub;
  return S.claus.club;
}
// qui hi pot escriure (com el servidor)
function potEscriure(S, c, a) {
  if (a === 'club') return tot(S);
  if (a === 'act' || a === 'pub') return true;
  if (c.startsWith('fs:')) return tot(S);
  if (c.startsWith('vt:') || c.startsWith('sg:') || c.startsWith('cs:')) return false;
  if (c.startsWith('pd:')) return tot(S);
  return true;
}

// el primer administrador: claus noves (el club, la tresoreria i la mestra)
async function iniciaClub(url, inici, { login, nom, contrasenya }) {
  url = adreca(url) || url;
  login = String(login || '').trim().toLowerCase();
  const id = nouId(), t = testimoni(), uk = clauNova(), cmk = clauNova(), ck = clauNova(), tk = clauNova();
  const sb = await sobre(contrasenya, { t, uk });
  const claus = [
    { n: 'mestra:' + id, u: id, d: await xifra(uk, cmk) },
    { n: 'uk:' + id, u: null, d: await xifra(cmk, uk) },
    { n: 'k:club', u: null, d: await xifra(cmk, ck) },
    { n: 'k:tre', u: null, d: await xifra(cmk, tk) },
    { n: 'g:' + id + ':club', u: id, d: await xifra(uk, ck) },
  ];
  await peticio(url, '/inicia', { inici, cos: { usuari: { id, login, nom: nom || '', rol: 'admin', ...sb, testimoni: t }, claus } });
  return { url, id, login, nom: nom || '', rol: 'admin', sessio: id + '.' + t, uk, des: 0, h: {}, noms: {}, claus: { club: ck, tre: tk, pub: await clauSocis(ck) }, ultim: {}, silenci: true };
}
async function entra(url, login, contrasenya) {
  url = adreca(url) || url;
  login = String(login || '').trim().toLowerCase();
  const { sal } = await peticio(url, '/sal', { cos: { login } });
  const { verif, k } = await deriva(contrasenya, sal);
  const r = await peticio(url, '/entra', { cos: { login, verif } });
  const s = JSON.parse(await desxifra(k, r.entrada));
  return { url, id: r.id, login, nom: '', rol: r.rol, sessio: r.id + '.' + s.t, uk: s.uk, des: 0, h: {}, noms: {}, claus: {}, ultim: {}, inicial: true };
}
// les claus que arriben del servidor -> S.claus (i la mestra, si n'hi ha)
async function obreClaus(S, files) {
  const per = Object.fromEntries(files.map(f => [f.n, f.d]));
  const claus = {};
  let cmk = null;
  try { if (per['mestra:' + S.id]) cmk = await desxifra(S.uk, per['mestra:' + S.id]); } catch (e) { cmk = null; }
  for (const f of files) {
    try {
      if (cmk && f.n.startsWith('k:')) claus[f.n.slice(2)] = await desxifra(cmk, f.d);
      else if (f.n.startsWith('g:' + S.id + ':')) claus[f.n.slice(('g:' + S.id + ':').length)] = await desxifra(S.uk, f.d);
    } catch (e) { /* una clau que no és per a mi */ }
  }
  S.claus = { ...S.claus, ...claus };
  // sense la mestra (un capità, o algú que ja no és de la junta): fora la clau de tresoreria
  if (!cmk && !tot(S)) delete S.claus.tre;
  if (S.claus.club) S.claus.pub = await clauSocis(S.claus.club);
  return { cmk, per };
}
// admin: la mestra i la clau d'un usuari (UK) a partir del que hi ha al servidor
async function ukDe(S, id) {
  const r = await peticio(S.url, '/sinc?des=' + 1e15, { sessio: S.sessio });
  const { cmk, per } = await obreClaus(S, r.claus);
  if (!cmk) { const e = new Error('sense-mestra'); e.codi = 'sense-mestra'; throw e; }
  return { cmk, uk: per['uk:' + id] ? await desxifra(cmk, per['uk:' + id]) : null, per, gen: r.gen || 0 };
}
// crea o canvia un usuari (administradors). x = {id?, login, nom, rol: 'admin'|'junta'|'capita', actiu, contrasenya?}
async function desaUsuari(S, x) {
  if (!ROLS.includes(x.rol)) { const e = new Error('rol'); e.codi = 'rol'; throw e; }
  const nou = !x.id;
  const id = x.id || nouId();
  const { cmk, uk: ukVell, per, gen } = await ukDe(S, id);
  const uk = ukVell || clauNova();
  const usuari = { id, login: String(x.login || '').trim().toLowerCase(), nom: x.nom || '', rol: x.rol, actiu: x.actiu !== false };
  if (nou || x.contrasenya) Object.assign(usuari, await sobre(x.contrasenya, { t: usuari.testimoni = testimoni(), uk }));
  const claus = [], esborra = [];
  if (!ukVell) claus.push({ n: 'uk:' + id, u: null, d: await xifra(cmk, uk) });
  // tothom té la clau del club; admin i junta, també la mestra (i amb ella la de tresoreria)
  if (!per['g:' + id + ':club']) claus.push({ n: 'g:' + id + ':club', u: id, d: await xifra(uk, S.claus.club) });
  if (usuari.rol !== 'capita') claus.push({ n: 'mestra:' + id, u: id, d: await xifra(uk, cmk) });
  else if (per['mestra:' + id]) esborra.push('mestra:' + id);
  for (const n of Object.keys(per)) if (n.startsWith('g:' + id + ':') && n !== 'g:' + id + ':club') esborra.push(n);
  await peticio(S.url, '/usuaris', { sessio: S.sessio, cos: { usuari, claus, esborra, gen } });
  return id;
}
const usuaris = S => peticio(S.url, '/usuaris', { sessio: S.sessio }).then(r => r.usuaris);
const esborraUsuari = (S, id) => peticio(S.url, '/usuaris/esborra', { sessio: S.sessio, cos: { id } });
// amb un servidor de la versió 3, també un testimoni de sessió nou: les sessions dels altres aparells es tanquen
// des de la versió 6 el servidor també vol la prova de la contrasenya d'ara (una sessió robada no pot canviar-la)
async function canviaContrasenya(S, nova, vella) {
  const v = ((await info(S.url)) || {}).versio || 1;
  const t = v >= 3 ? testimoni() : S.sessio.split('.')[1];
  const { sal } = await peticio(S.url, '/sal', { cos: { login: S.login } });
  const { verif: vell } = await deriva(vella, sal);
  await peticio(S.url, '/contrasenya', { sessio: S.sessio, cos: { ...await sobre(nova, { t, uk: S.uk }), vell, ...(v >= 3 ? { testimoni: t } : {}) } });
  S.sessio = S.id + '.' + t;
}
// darrers canvis: [{id, quan, qui, ambit, clau, h: {t, n, acc}}]
async function historial(S, abans) {
  const r = await peticio(S.url, '/historial' + (abans ? '?abans=' + abans : ''), { sessio: S.sessio });
  const out = [];
  for (const x of r.canvis) {
    if (deTre(x.c) && !S.claus.tre) continue;
    const k = clauDe(S, x.c, x.a);
    let h = null;
    if (x.h && k) { try { h = JSON.parse(await desxifra(k, x.h)); } catch (e) { h = null; } }
    out.push({ id: x.id, quan: x.q, qui: r.usuaris[x.u] || '?', ambit: x.a, clau: x.c, h });
  }
  return out;
}

// ------------------------------------------------------------------ sincronització
// opc: {S: () => S, dades: () => D, ocupat: () => bool (un diàleg obert: no es toca res), aplicat(res), desa(),
//       pub: D => objecte públic, fitxa: (D, soci) => fitxa del carnet o null, massaGran([{c, n}])}
const MAX_REG = 1.9e6;   // el servidor no accepta registres de més de 2e6 caràcters
// un capità no guarda dades de tresoreria
function purgaTre(D) {
  let n = 0;
  for (const s of D.socis || []) for (const k of PRIVATS) if (k in s) { delete s[k]; n++; }
  for (const nom of ['comptes', 'comandes']) if (D[nom] && D[nom].length) { D[nom] = []; n++; }
  if (D.spEspera) { delete D.spEspera; n++; }
  return n > 0;
}
function motor(opc) {
  let enMarxa = null;
  const S = () => opc.S();
  const regs = D => registres(D, { pub: opc.pub, fitxa: opc.fitxa, error: opc.error });
  async function baixa() {
    const s = S();
    if (opc.ocupat && opc.ocupat()) return false;
    let canviat = false, primer = true;
    for (;;) {
      const r = await peticio(s.url, '/sinc?des=' + (s.des || 0), { sessio: s.sessio });
      // les claus del club han canviat (servidor versió 5: algú ha sortit de la junta): les noves i tot de nou, des del principi
      // (el que hi ha aquí es queda: «h» són resums del text, que no canvia)
      const gen = r.gen || 0, claus = s.gen !== undefined && gen !== s.gen;
      if (primer || claus) {
        primer = false;
        Object.assign(s, { rol: r.jo.rol, nom: r.jo.nom, login: r.jo.login });
        await obreClaus(s, r.claus);
        if (!tot(s)) for (const c of Object.keys(s.h)) if (deTre(c)) { delete s.h[c]; delete s.noms[c]; }
        if (claus) { s.gen = gen; s.des = 0; continue; }
        s.gen = gen;
      }
      const D = opc.dades();
      const locals = regs(D);
      const canvis = [];
      for (const f of r.dades) {
        const k = clauDe(s, f.c, f.a);
        if (!k) continue;
        // si aquí hi ha un canvi que encara no ha pujat, es queda el d'aquí. Mana el servidor: la primera baixada
        // d'un aparell nou, el que aquest usuari no pot escriure i les dades privades que aquest aparell encara no havia vist
        const l = locals.get(f.c);
        const mana = s.inicial || !potEscriure(s, f.c, f.a) || (f.c.startsWith('sp:') && s.h[f.c] === undefined);
        if (!mana && (l ? hash(l.v) : undefined) !== s.h[f.c]) continue;
        let v = null, txt = null;
        if (f.d !== null) { try { txt = await desxifra(k, f.d); v = JSON.parse(txt); } catch (e) { continue; } }
        if (txt === null) { delete s.h[f.c]; delete s.noms[f.c]; } else { s.h[f.c] = hash(txt); s.noms[f.c] = descriu(f.c, v); }
        if (l && txt !== null && l.v === txt) continue;
        canvis.push({ c: f.c, v });
      }
      if (canvis.length) {
        const res = aplica(D, canvis, { tre: tot(s) && !!s.claus.tre });
        canviat = true;
        if (opc.aplicat) await opc.aplicat(res);
      }
      s.des = r.fins;
      if (!r.mes) break;
    }
    // un capità: les dades privades i de tresoreria no es queden en aquest aparell
    if (!tot(s) && purgaTre(opc.dades())) canviat = true;
    // el que puja just després d'entrar (valors per defecte d'aquest aparell) no és un canvi de ningú: fora de l'historial
    if (s.inicial) s.silenci = true;
    delete s.inicial;
    return canviat;
  }
  async function puja() {
    const s = S(), D = opc.dades();
    // un aparell que acaba d'entrar no puja res fins que no ha baixat el club un cop
    if (s.inicial) return 0;
    const m = regs(D);
    // la junta sense clau de tresoreria (un servidor d'abans): se'n fa una
    if (tot(s) && !s.claus.tre) {
      const r = await peticio(s.url, '/sinc?des=' + 1e15, { sessio: s.sessio });
      const { cmk } = await obreClaus(s, r.claus);
      if (!s.claus.tre && cmk) {
        const k = clauNova();
        await peticio(s.url, '/claus', { sessio: s.sessio, cos: { claus: [{ n: 'k:tre', u: null, d: await xifra(cmk, k) }] } });
        // si un altre aparell n'ha fet una alhora, mana la del servidor
        await obreClaus(s, (await peticio(s.url, '/sinc?des=' + 1e15, { sessio: s.sessio })).claus);
        if (!s.claus.tre) { const e = new Error('sense-clau'); e.codi = 'sense-clau'; throw e; }
      }
    }
    const ara = Date.now();
    const llista = [];
    for (const [c, x] of m) {
      if (!potEscriure(s, c, x.a) || !clauDe(s, c, x.a)) continue;
      const h = hash(x.v);
      if (s.h[c] === h) continue;
      // dades privades buides que el servidor encara no té: res a pujar
      if (c.startsWith('sp:') && s.h[c] === undefined && x.v === '{}') continue;
      llista.push({ c, a: x.a, txt: x.v, h, acc: s.h[c] === undefined ? 'nou' : 'canvi' });
    }
    for (const c of Object.keys(s.h)) {
      if (m.has(c) || m.fallits.has(c)) continue;
      const a = ambitDe(c);
      // mai no s'esborra el que aquest usuari no pot escriure, ni el que aquest aparell no calcula
      if (!potEscriure(s, c, a) || !clauDe(s, c, a)) continue;
      if ((c === 'pb' && !opc.pub) || (c.startsWith('fs:') && !opc.fitxa)) continue;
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
        const d = x.txt === null ? null : await xifra(k, x.txt);
        // un registre que el servidor no acceptaria (més de 2 MB xifrat) no puja, però no atura la resta
        if (d && d.length > MAX_REG) { grans.push({ c: x.c, n: (descriu(x.c, v) || {}).n || '' }); x.salta = true; continue; }
        // l'historial: una línia per cosa i per estona (la fitxa, el públic i les dades privades no hi surten)
        let h = null;
        const t = x.c.split(':')[0];
        if (!s.silenci && !['pb', 'fs', 'sp'].includes(t) && (x.acc !== 'canvi' || !(s.ultim[x.c] > ara - 15 * 60000))) {
          const desc = v ? descriu(x.c, v) : { ...(s.noms[x.c] || descriu(x.c, null)) };
          h = await xifra(k, JSON.stringify({ ...desc, acc: x.acc }));
          s.ultim[x.c] = ara;
        }
        dades.push({ c: x.c, a: x.a, d, h });
      }
      if (dades.length) await peticio(s.url, '/sinc', { sessio: s.sessio, cos: { dades, gen: s.gen || 0 } });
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
      try {
        let b = await baixa(), p;
        // les claus han canviat entre la baixada i la pujada: es baixen les noves i es torna a pujar
        try { p = await puja(); } catch (e) { if (e.codi !== 'claus-noves') throw e; b = (await baixa()) || b; p = await puja(); }
        return { baixats: b, pujats: p };
      }
      finally { enMarxa = null; if (opc.desa) opc.desa(); }
    })();
    return enMarxa;
  }
  return { sincronitza, baixa, puja };
}

// ------------------------------------------------------------------ socis amb enllaç
// La junta crea un accés per a un soci: un enllaç amb l'identificador, el testimoni i la clau dels socis (PK).
// El nom del soci no s'envia al servidor. F (el soci, al seu aparell): {url, sessio, k, des, soci, pb, fs, resp: {...}}
async function creaAcces(S, sid) {
  if (!RE_ID.test(sid || '')) { const e = new Error('id'); e.codi = 'id'; throw e; }
  if (!S.claus.pub) { const e = new Error('sense-clau'); e.codi = 'sense-clau'; throw e; }
  const id = nouId(), t = testimoni();
  await peticio(S.url, '/accessos', { sessio: S.sessio, cos: { id, soci: sid, testimoni: t, gen: S.gen || 0 } });
  return { id, sessio: id + '.' + t, k: S.claus.pub };
}
const accessos = S => peticio(S.url, '/accessos', { sessio: S.sessio }).then(r => r.accessos);
const esborraAcces = (S, id) => peticio(S.url, '/accessos/esborra', { sessio: S.sessio, cos: { id } });
// retira tots els enllaços d'un soci (de baixa o esborrat); amb ells se'n van les seves subscripcions d'avisos
async function retiraEnllacos(S, sid) {
  let n = 0;
  for (const a of (await accessos(S)).filter(x => x.soci === sid)) { await esborraAcces(S, a.id); n++; }
  return n;
}
// l'enllaç: …/xoriguer-club/#soci=<adreça>&f=<id.testimoni>&k=<clau>
// amb pont: …&p=<adreça del pont> (perquè la primera vegada ja s'hi pugui arribar encara que hi hagi bloqueig)
function enllacSoci(base, url, acc, pont) {
  const p = netPont(pont);
  return base + '#soci=' + encodeURIComponent(url) + '&f=' + acc.sessio + '&k=' + encodeURIComponent(aB64u(acc.k)) + (p ? '&p=' + encodeURIComponent(p) : '');
}
// la invitació d'un usuari del club: …/xoriguer-club/#club=<adreça>&u=<usuari>(&p=<pont>)
function enllacInvitacio(base, url, login, pont) {
  const p = netPont(pont);
  return base + '#club=' + encodeURIComponent(url) + '&u=' + encodeURIComponent(login) + (p ? '&p=' + encodeURIComponent(p) : '');
}
function llegeixEnllacSoci(hash) {
  const h = new URLSearchParams(String(hash || '').replace(/^#/, ''));
  const url = adreca(h.get('soci')), f = h.get('f'), k = h.get('k');
  if (!url || !f || !k || !/^[a-z0-9]+\.[A-Za-z0-9_-]{20,}$/.test(f)) return null;
  const p = netPont(h.get('p'));
  return { url, sessio: f, k: deB64u(k), des: 0, pb: null, fs: null, resp: {}, ...(p ? { pont: p } : {}) };
}
// baixa el que és nou per al soci; torna si ha canviat res
async function sincSoci(F) {
  let canvi = false;
  for (;;) {
    const r = await peticio(F.url, '/soci/sinc?des=' + (F.des || 0), { soci: F.sessio });
    F.soci = r.jo.soci;
    for (const f of r.dades) {
      const t = f.c.split(':')[0];
      let v = null;
      if (f.d !== null) { try { v = JSON.parse(await desxifra(F.k, f.d)); } catch (e) { continue; } }
      if (t === 'pb') F.pb = v;
      else if (t === 'fs') F.fs = v;
      else if (RESP.includes(t)) { F.resp = F.resp || {}; if (v) F.resp[f.c] = v; else delete F.resp[f.c]; }
      else continue;
      canvi = true;
    }
    F.des = r.fins;
    if (!r.mes) break;
  }
  return canvi;
}
// la resposta del soci: tipus 'rs' (sortida: {va: grup|false, conv?: convidats, cn?: nom}), 'sg' (signatura: {nom, firma}),
// 'vt' (vot: {op}) o 'cs' (consentiments: {info, salut, fotos, ranq, tutor?}; servidor versió 4); valor null la treu.
// Torna el valor desat (amb «quan»).
async function respon(F, tipus, id, valor) {
  if (!RESP.includes(tipus) || !RE_ID.test(id || '')) { const e = new Error('clau'); e.codi = 'clau'; throw e; }
  if (!F.soci) await sincSoci(F);
  const c = tipus + ':' + F.soci + ':' + id;
  const val = valor === null || valor === undefined ? null : { ...valor, quan: Date.now() };
  await peticio(F.url, '/soci/resposta', { soci: F.sessio, cos: { c, d: val ? await xifra(F.k, JSON.stringify(val)) : null } });
  F.resp = F.resp || {};
  if (val) F.resp[c] = val; else delete F.resp[c];
  return val;
}

// ------------------------------------------------------------------ còpies de seguretat (administradors)
const copies = S => peticio(S.url, '/copies', { sessio: S.sessio }).then(r => r.copies);
const fesCopia = S => peticio(S.url, '/copies/fes', { sessio: S.sessio, cos: {} });
const baixaCopia = (S, id) => peticio(S.url, '/copies/baixa?id=' + id, { sessio: S.sessio });
// quina: {id} (una còpia del servidor) o {copia} (un fitxer baixat abans)
const restauraCopia = (S, quina) => peticio(S.url, '/copies/restaura', { sessio: S.sessio, cos: quina });

// ------------------------------------------------------------------ canvi de claus (administradors; servidor versió 5)
// Qui surt de la junta (o deixa de ser cap de grup) sap les claus del club. Es fan claus noves (CMK, CK i amb ella la PK, TK),
// s'emboliquen per a cada usuari actiu amb la seva UK (l'administrador l'obre amb la mestra d'ara: «uk:<usuari>») i es torna
// a xifrar tot. Es prepara a part al servidor i es canvia de cop (/rotacio/acaba): si la connexió es talla, el club continua
// com estava i es reprèn (les claus noves es recuperen de «mestra:<jo>» preparada). Els altres aparells veuen que ha pujat la
// generació (gen) i ho tornen a baixar tot amb les claus noves. Els enllaços dels socis porten la PK: es retiren tots i
// l'app en fa de nous per als socis que en tenien (S.rotant.socis).
// opc: {progres(fase: 'claus' | 'dades' | 'acaba', fet), desa()}. Torna {gen, socis}.
const errC = c => { const e = new Error(c); e.codi = c; return e; };
async function acabaRotacio(S, gen, claus) {
  const socis = (S.rotant && S.rotant.socis) || [];
  if (claus) S.claus = { ...claus };
  // tot es torna a baixar (les files tenen números nous); el que hi ha aquí no es perd (h: resums del text, que no canvia)
  S.gen = gen; S.des = 0; delete S.rotant;
  try { await obreClaus(S, (await peticio(S.url, '/sinc?des=' + 1e15, { sessio: S.sessio })).claus); } catch (e) { /* ja ho farà la sincronització */ }
  return { gen, socis };
}
const rotacioPendent = S => peticio(S.url, '/rotacio', { sessio: S.sessio }).then(r => r.rotacio);
async function renovaClaus(S, opc = {}) {
  const pr = opc.progres || (() => {}), desa = opc.desa || (async () => {});
  if (S.rol !== 'admin') throw errC('nomes-admin');
  if ((((await info(S.url)) || {}).versio || 1) < 5) throw errC('servidor-vell');
  pr('claus', 0);
  let est = await peticio(S.url, '/rotacio', { sessio: S.sessio });
  // ja s'havia fet (la connexió es va tallar just quan responia)
  if (S.rotant && !est.rotacio && est.gen >= S.rotant.gen) return acabaRotacio(S, est.gen);
  // les claus d'ara (i la mestra)
  const llegeixClaus = async () => obreClaus(S, (await peticio(S.url, '/sinc?des=' + 1e15, { sessio: S.sessio })).claus);
  const { cmk } = await llegeixClaus();
  if (!cmk || !S.claus.club || !S.claus.tre) throw errC('sense-mestra');
  const vell = { claus: { club: S.claus.club, tre: S.claus.tre, pub: await clauSocis(S.claus.club) } };
  // reprendre: les claus noves, de la mestra que ja s'havia preparat per a aquest administrador
  let id = null, nou = null;
  if (est.rotacio) {
    const pc = Object.fromEntries(est.claus.map(k => [k.n, k.d]));
    try {
      const m = await desxifra(S.uk, pc['mestra:' + S.id]);
      nou = { cmk: m, ck: await desxifra(m, pc['k:club']), tk: await desxifra(m, pc['k:tre']) };
      id = est.rotacio.id;
    } catch (e) { nou = null; }
  }
  if (!nou) {
    id = nouId();
    nou = { cmk: clauNova(), ck: clauNova(), tk: clauNova() };
    est = { ...est, files: [], rotacio: await peticio(S.url, '/rotacio/inicia', { sessio: S.sessio, cos: { id, substitueix: true } }) };
  }
  const socis = S.rotant && S.rotant.id === id && Array.isArray(S.rotant.socis) ? S.rotant.socis : [...new Set((await accessos(S)).map(a => a.soci))];
  S.rotant = { id, gen: est.rotacio.gen, socis };
  await desa();
  const nouS = { claus: { club: nou.ck, tre: nou.tk, pub: await clauSocis(nou.ck) } };
  // les claus noves per a cada usuari (ids: només aquests; sense: tots i també k:club i k:tre)
  const fesClaus = async ids => {
    const { per } = await llegeixClaus();
    const claus = ids ? [] : [{ n: 'k:club', u: null, d: await xifra(nou.cmk, nou.ck) }, { n: 'k:tre', u: null, d: await xifra(nou.cmk, nou.tk) }];
    for (const u of await usuaris(S)) {
      if (ids && !ids.includes(u.id)) continue;
      if (!per['uk:' + u.id]) continue;
      const uk = await desxifra(cmk, per['uk:' + u.id]);
      claus.push({ n: 'uk:' + u.id, u: null, d: await xifra(nou.cmk, uk) });
      // els desactivats només guarden la UK (si es tornen a activar, «desaUsuari» els dona les claus d'aquell moment)
      if (!u.actiu) continue;
      claus.push({ n: 'g:' + u.id + ':club', u: u.id, d: await xifra(uk, nou.ck) });
      if (u.rol !== 'capita') claus.push({ n: 'mestra:' + u.id, u: u.id, d: await xifra(uk, nou.cmk) });
    }
    for (let i = 0; i < claus.length; i += 400) await peticio(S.url, '/rotacio/claus', { sessio: S.sessio, cos: { id, claus: claus.slice(i, i + 400) } });
  };
  await fesClaus(null);
  // cada fila, tornada a xifrar (les que ja s'havien preparat i no han canviat, no)
  const fetes = new Map((est.files || []).map(f => [f.c, f.b]));
  let fet = fetes.size, des = 0;
  const prepara = async files => {
    const llista = files.filter(f => f.d !== null && fetes.get(f.c) !== f.s);
    for (let i = 0; i < llista.length;) {
      const tros = [];
      let mida = 0;
      while (i < llista.length && tros.length < 40 && (mida < 1.2e6 || !tros.length)) { tros.push(llista[i]); mida += llista[i].d.length + 200; i++; }
      const dades = [];
      for (const f of tros) {
        let d = f.d;
        // una fila que no es pot llegir (ja no la podia llegir ningú) es queda tal com és
        try { d = await xifra(clauDe(nouS, f.c, f.a), await desxifra(clauDe(vell, f.c, f.a), f.d)); } catch (e) { /* igual */ }
        dades.push({ c: f.c, a: f.a, b: f.s, d });
      }
      await peticio(S.url, '/rotacio/dades', { sessio: S.sessio, cos: { id, dades } });
      for (const x of dades) fetes.set(x.c, x.b);
      fet += dades.length;
      pr('dades', fet);
    }
  };
  const repassa = async () => {
    for (;;) {
      const r = await peticio(S.url, '/sinc?des=' + des, { sessio: S.sessio });
      await prepara(r.dades);
      des = r.fins;
      if (!r.mes) break;
    }
  };
  pr('dades', fet);
  await repassa();
  // canvia-ho tot de cop; si mentrestant algú ha escrit, es preparen les files noves i es torna a provar
  for (let intent = 0; ; intent++) {
    pr('acaba', fet);
    try {
      const r = await peticio(S.url, '/rotacio/acaba', { sessio: S.sessio, cos: { id } });
      return acabaRotacio(S, r.gen, nouS.claus);
    } catch (e) {
      if (e.codi === 'rotacio-altra') {
        const e2 = await peticio(S.url, '/rotacio', { sessio: S.sessio });
        if (!e2.rotacio && e2.gen >= S.rotant.gen) return acabaRotacio(S, e2.gen, nouS.claus);
        throw e;
      }
      if (intent >= 8) throw e;
      if (e.codi === 'rotacio-pendent') { if (intent >= 2) des = 0; await repassa(); }
      else if (e.codi === 'rotacio-usuaris') await fesClaus((e.dades && e.dades.usuaris) || []);
      else if (e.codi === 'rotacio-claus') await fesClaus(null);
      else throw e;
    }
  }
}

// ------------------------------------------------------------------ avisos al mòbil (servidor versió 2)
// Web Push a la web (la clau VAPID és del servidor del club) i «bústia» a l'app d'Android i a la de Windows: l'aparell
// s'hi subscriu amb un testimoni secret i hi va a buscar els avisos. Els socis, lligats al seu accés; el personal, al seu usuari.
const TIPUS_AV = ['sortida', 'canvi', 'anullada', 'avis', 'enquesta', 'recordatori', 'llicencia', 'resposta'];
const PER_DEFECTE_NO = ['resposta'];   // quan un soci respon: només si l'usuari ho activa
const clauPush = url => peticio(url, '/push/clau').then(r => r.clau);
const subJson = sub => { const j = sub.toJSON ? sub.toJSON() : sub; return { endpoint: j.endpoint, p256dh: j.keys ? j.keys.p256dh : j.p256dh, auth: j.keys ? j.keys.auth : j.auth }; };
const subscriuUsuari = (S, sub) => peticio(S.url, '/push/subscriu', { sessio: S.sessio, cos: subJson(sub) });
const subscriuSoci = (F, sub) => peticio(F.url, '/soci/push', { soci: F.sessio, cos: subJson(sub) });
const treuSubscripcio = (url, endpoint) => peticio(url, '/push/surt', { cos: { endpoint } });
// quins avisos NO vol rebre: ['recordatori', 'avis'...]
const preferenciesUsuari = (S, no) => peticio(S.url, '/push/preferencies', { sessio: S.sessio, cos: { no } });
const llegeixPreferenciesUsuari = S => peticio(S.url, '/push/preferencies', { sessio: S.sessio }).then(r => r.no || []);
const preferenciesSoci = (F, no) => peticio(F.url, '/soci/preferencies', { soci: F.sessio, cos: { no } });
const llegeixPreferenciesSoci = F => peticio(F.url, '/soci/preferencies', { soci: F.sessio }).then(r => r.no || []);
const testimoniBustia = () => 'bustia:' + aB64u(aB64(aleatori(32)));
const bustia = (url, endpoint) => peticio(url, '/push/bustia?t=' + encodeURIComponent(endpoint.replace(/^bustia:/, ''))).then(r => r.avisos || []);
// avís als socis i al personal ara mateix: {tipus: sortida|canvi|anullada|avis|enquesta, titol, text, p (sortida o enquesta)}
const avisa = (S, m) => peticio(S.url, '/push/envia', { sessio: S.sessio, cos: m });
// recordatoris programats: la llista sencera substitueix la d'abans (els que ja han sortit no tornen a sortir)
const desaRecordatoris = (S, llista) => peticio(S.url, '/recordatoris', { sessio: S.sessio, cos: { llista } });
const recordatorisProgramats = S => peticio(S.url, '/recordatoris', { sessio: S.sessio }).then(r => r.recordatoris);

const API = { PRIVATS, RESP, ROLS, NOM_WORKER, ITERACIONS, aB64, deB64, testimoni, nouId, clauNova, xifra, desxifra, deriva, sobre, clauSocis, hash, refresca,
  registres, aplica, descriu, ambitDe, potEscriure, purgaTre, peticio, adreca, info, installa,
  iniciaClub, entra, obreClaus, desaUsuari, usuaris, esborraUsuari, canviaContrasenya, historial, motor, tot,
  creaAcces, accessos, esborraAcces, retiraEnllacos, enllacSoci, llegeixEnllacSoci, sincSoci, respon,
  copies, fesCopia, baixaCopia, restauraCopia, enllacInvitacio, CRON, renovaClaus, rotacioPendent,
  PONT, netPont, posaPont, pontDe, estatPont, provaPont,
  TIPUS_AV, PER_DEFECTE_NO, clauPush, subscriuUsuari, subscriuSoci, treuSubscripcio, preferenciesUsuari, llegeixPreferenciesUsuari,
  preferenciesSoci, llegeixPreferenciesSoci, testimoniBustia, bustia, avisa, desaRecordatoris, recordatorisProgramats };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
arrel.XSinc = API;
})(typeof window !== 'undefined' ? window : globalThis);
