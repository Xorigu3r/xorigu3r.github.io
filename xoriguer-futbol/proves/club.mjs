// Proves del club sincronitzat (js/club.js + servidor/worker.js) amb un servidor local (wrangler dev, base de dades buida).
//   node proves/club.mjs
import { createRequire } from 'node:module';
import { tancaServidor } from './tanca-servidor.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import NET from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const X = createRequire(import.meta.url)('../js/club.js');
const G = createRequire(import.meta.url)('../js/gestio.js');
import http from 'node:http';
let mal = 0;
const ok = (c, t) => { if (!c) { mal++; console.log('FALLA:', t); } else console.log('ok  ', t); };
const falla = async (f, codi, t) => { try { await f(); ok(false, t + ' (no ha fallat)'); } catch (e) { ok(!codi || e.codi === codi || String(e.estat) === String(codi), t + ' -> ' + (e.codi || e.message)); } };

// ---------------------------------------------------------------- registres i aplica (sense servidor)
{
  const C = { club: { nom: 'C.E. Exemple', escut: null }, exercicis: [{ id: 'x1', nom: 'Rondo' }], sessions: [], equips: [
    { id: 'eqa1', o: 0, equip: { categoria: 'Aleví A' }, jugadors: [{ id: 'j1', nom: 'Biel', foto: 'data:x' }], events: [], quotes: [], directe: null }] };
  const m = X.registres(C);
  ok(m.has('ju:eqa1:j1') && !m.get('ju:eqa1:j1').v.includes('data:x') && m.get('fo:eqa1:j1').v === '"data:x"', 'la foto va en un registre a part');
  ok(m.get('ex:x1').a === 'bib' && m.get('club').a === 'club' && m.get('eq:eqa1').a === 'e:eqa1', 'àmbits');
  const j = C.equips[0].jugadors[0];
  const r = X.aplica(C, [{ c: 'ju:eqa1:j1', v: { id: 'j1', nom: 'Biel Puig', telefon: '600' } }, { c: 'ju:eqb2:k1', v: { id: 'k1', nom: 'Pau' } }, { c: 'eq:eqb2', v: { equip: { categoria: 'Infantil B' }, o: 1 } }],
    tid => ({ id: tid, equip: {}, jugadors: [], events: [], quotes: [], directe: null }));
  ok(C.equips[0].jugadors[0] === j && j.nom === 'Biel Puig' && j.foto === 'data:x', 'aplica manté l\'objecte i la foto');
  ok(C.equips.length === 2 && C.equips[1].equip.categoria === 'Infantil B' && C.equips[1].jugadors[0].nom === 'Pau', 'equip nou des del servidor');
  ok(r.equips.has('eqb2'), 'diu quins equips han canviat');
  const k = X.clauNova();
  ok(await X.desxifra(k, await X.xifra(k, 'hola Biel')) === 'hola Biel', 'xifra i desxifra');
  ok(await X.desxifra(k, await X.xifra(k, 'hola', 'ju:a:b'), 'ju:a:b') === 'hola', 'xifra i desxifra amb el nom del registre');
}

// ---------------------------------------------------------------- servidor local
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'xf-club-'));
// un port lliure (si en queda algun d'una prova anterior, no el fem servir)
const PORT = await new Promise(ok => { const sv = NET.createServer(); sv.listen(0, '127.0.0.1', () => { const p = sv.address().port; sv.close(() => ok(p)); }); });
// un «servei d'avisos» de mentida: guarda el que li arriba (per desxifrar-ho com un mòbil)
const REBUTS = [];
const SP = http.createServer((q, r) => { const b = []; q.on('data', x => b.push(x)); q.on('end', () => { REBUTS.push({ ruta: q.url, cap: q.headers, cos: new Uint8Array(Buffer.concat(b)) }); r.writeHead(201); r.end(); }); });
await new Promise(o => SP.listen(0, '127.0.0.1', o));
const PUSH = 'http://127.0.0.1:' + SP.address().port;
const b64u = b => Buffer.from(b instanceof ArrayBuffer ? new Uint8Array(b) : b).toString('base64url');
async function hkdfP(sal, ikm, info, n) { const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']); return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, k, n * 8)); }
// RFC 8291, el costat del mòbil
async function desxifraPush(cos, par, auth) {
  const sal = cos.slice(0, 16), idlen = cos[20], as = cos.slice(21, 21 + idlen), c = cos.slice(21 + idlen);
  const ua = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey));
  const asK = await crypto.subtle.importKey('raw', as, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const sec = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: asK }, par.privateKey, 256));
  const te = new TextEncoder();
  const ikm = await hkdfP(auth, sec, Buffer.concat([te.encode('WebPush: info\0'), ua, as]), 32);
  const cek = await hkdfP(sal, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16), nonce = await hkdfP(sal, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const p = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']), c));
  return new TextDecoder().decode(p.slice(0, p.lastIndexOf(2)));
}
async function verificaVapid(cap, pub) {
  const [, jwt, k] = cap.match(/^vapid t=([^,]+), k=(.+)$/);
  if (k !== pub) return false;
  const [h, c, s] = jwt.split('.');
  const kp = await crypto.subtle.importKey('raw', Buffer.from(pub, 'base64url'), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  return crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, kp, Buffer.from(s, 'base64url'), new TextEncoder().encode(h + '.' + c));
}
const W = spawn('npx', ['--yes', 'wrangler@4', 'dev', '--local', '--port', String(PORT), '--persist-to', DIR, '--test-scheduled', '--var', 'PUSH_PROVA:' + PUSH], { cwd: path.join(AQUI, 'servidor'), shell: true, stdio: 'ignore' });
const URL0 = `http://127.0.0.1:${PORT}`;
for (let i = 0; i < 60; i++) { try { const r = await fetch(URL0 + '/'); if (r.ok) break; } catch (e) { /* encara no */ } await new Promise(o => setTimeout(o, 1000)); }
const tanca = () => tancaServidor(W, DIR);

try {
  const nouEquip = tid => ({ id: tid, equip: { nom: '', categoria: '' }, jugadors: [], events: [], quotes: [], directe: null });
  const dev = (S, C) => ({ S, C, m: X.motor({ S: () => S, club: () => C, nouEquip }) });

  // aparell de la presidenta: el club que ja tenia
  const CA = { club: { nom: 'C.E. Exemple', escut: 'data:image/png;base64,AAA' }, exercicis: [{ id: 'x1', nom: 'Rondo 4x1' }], sessions: [], equips: [
    { id: 'eqaleva', o: 0, equip: { nom: 'C.E. Exemple', categoria: 'Aleví A' }, jugadors: [{ id: 'j1', nom: 'Biel Puig', telefon: '600111222', foto: 'data:image/jpeg;base64,FOTO' }, { id: 'j2', nom: 'Pol Vidal' }], events: [], quotes: [{ id: 'q1', nom: 'Octubre', import: 30, pagat: {} }], directe: null },
    { id: 'eqinfb', o: 1, equip: { nom: 'C.E. Exemple', categoria: 'Infantil B' }, jugadors: [{ id: 'j3', nom: 'Arnau Soler' }], events: [], quotes: [], directe: null }] };
  ok((await X.peticio(URL0, '/')).iniciat === false, 'servidor nou, sense iniciar');
  const SA = await X.iniciaClub(URL0, undefined, { login: 'presidenta', nom: 'Presidenta', contrasenya: 'falco-vermell-2026' }, CA);
  await falla(() => X.iniciaClub(URL0, undefined, { login: 'intrus', nom: '', contrasenya: 'xxxxxxxx' }, CA), 'ja-iniciat', 'ningú més pot iniciar el club');
  const A = dev(SA, CA);
  const r1 = await A.m.sincronitza();
  ok(r1.pujats === 10, 'la presidenta puja tot el club (amb el registre del pont) (' + r1.pujats + ' registres)');
  ok((await A.m.sincronitza()).pujats === 0, 'si no canvia res, no puja res');

  // el servidor no pot llegir res
  const cru = await X.peticio(URL0, '/sinc?des=0', { sessio: SA.sessio });
  ok(cru.dades.length === 10 && !JSON.stringify(cru).match(/Biel|Exemple|600111222|Octubre|Rondo/), 'al servidor tot és xifrat (cap nom, telèfon ni quota)');

  // usuaris: un entrenador per a l'Aleví A i una persona de la junta
  const idJ = await X.desaUsuari(SA, { login: 'Joan', nom: 'Joan', rol: 'entrenador', ambits: ['eqaleva'], contrasenya: 'pilota-verda-23' });
  await X.desaUsuari(SA, { login: 'maria', nom: 'Maria', rol: 'junta', ambits: [], contrasenya: 'tresoreria-2026' });
  await falla(() => X.desaUsuari(SA, { login: 'joan', nom: 'Un altre', rol: 'entrenador', ambits: [], contrasenya: 'aaaaaaaa' }), 'login-repetit', 'no hi pot haver dos usuaris iguals');
  const llista = await X.usuaris(SA);
  ok(llista.length === 3 && llista.find(u => u.login === 'joan').ambits[0] === 'eqaleva', 'llista d\'usuaris amb els seus equips');

  // l'entrenador entra des del seu mòbil
  await falla(() => X.entra(URL0, 'joan', 'malament'), 'contrasenya', 'contrasenya equivocada');
  const SJ = await X.entra(URL0, 'Joan', 'pilota-verda-23');
  const CJ = { club: { nom: '', escut: null }, exercicis: [], sessions: [], equips: [] };
  const J = dev(SJ, CJ);
  await J.m.sincronitza();
  ok(CJ.equips.length === 1 && CJ.equips[0].equip.categoria === 'Aleví A', 'l\'entrenador només rep el seu equip');
  ok(CJ.club.nom === 'C.E. Exemple' && CJ.club.escut && CJ.exercicis[0].nom === 'Rondo 4x1', 'i el nom, l\'escut i els exercicis del club');
  ok(CJ.equips[0].jugadors.find(j => j.id === 'j1').foto === 'data:image/jpeg;base64,FOTO', 'amb les fotos');
  ok(SJ.rol === 'entrenador' && !SJ.claus['e:eqinfb'], 'no té la clau de l\'altre equip');
  const crJ = await X.peticio(URL0, '/sinc?des=0', { sessio: SJ.sessio });
  ok(!crJ.dades.some(f => f.a === 'e:eqinfb'), 'el servidor no li dona les dades de l\'altre equip');
  await falla(() => X.peticio(URL0, '/sinc', { sessio: SJ.sessio, cos: { dades: [{ c: 'ju:eqinfb:zz', a: 'e:eqinfb', d: 'x.y' }] } }), 403, 'no pot escriure a l\'altre equip');
  await falla(() => X.peticio(URL0, '/sinc', { sessio: SJ.sessio, cos: { dades: [{ c: 'club', a: 'club', d: 'x.y' }] } }), 403, 'no pot canviar el nom ni l\'escut del club');
  await falla(() => X.peticio(URL0, '/sinc', { sessio: SJ.sessio, cos: { dades: [{ c: 'eq:eqaleva', a: 'e:eqaleva', d: null }] } }), 403, 'no pot esborrar l\'equip');
  await falla(() => X.usuaris(SJ), 403, 'no veu els usuaris');

  // canvis a tots dos costats alhora
  const biel = CJ.equips[0].jugadors.find(j => j.id === 'j1');
  biel.telefon = '699000111';
  CJ.equips[0].events.push({ id: 'ev1', tipus: 'partit', data: '2026-12-19', hora: '10:00', rival: 'UE Rival', convocats: ['j1', 'j2'] });
  CJ.equips[0].jugadors.push({ id: 'j9', nom: 'Nil Ferrer', foto: 'data:image/jpeg;base64,NIL' });
  CA.equips[0].quotes[0].pagat.j1 = 1;   // la junta marca que en Biel ha pagat
  await J.m.sincronitza();
  await A.m.sincronitza();
  const eqA = CA.equips[0];
  ok(eqA.jugadors.find(j => j.id === 'j1').telefon === '699000111' && eqA.events[0].rival === 'UE Rival', 'la presidenta veu els canvis de l\'entrenador');
  ok(eqA.jugadors.find(j => j.id === 'j9').foto === 'data:image/jpeg;base64,NIL', 'i el jugador nou amb la foto');
  await J.m.sincronitza();
  ok(CJ.equips[0].quotes[0].pagat.j1 === 1 && CJ.equips[0].jugadors.find(j => j.id === 'j1').telefon === '699000111', 'i l\'entrenador, la quota pagada (sense perdre el seu canvi)');

  // historial
  const h = await X.historial(SA);
  const deJoan = h.filter(x => x.qui === 'Joan');
  ok(deJoan.some(x => x.h && x.h.t === 'ju' && x.h.n === 'Biel Puig' && x.h.acc === 'canvi'), 'historial: en Joan ha canviat la fitxa de Biel Puig');
  ok(deJoan.some(x => x.h && x.h.t === 'ev' && x.h.n === 'UE Rival' && x.h.acc === 'nou') && deJoan.some(x => x.h && x.h.t === 'fo' && x.h.n === 'Nil Ferrer'), 'historial: partit nou i foto');
  const hJ = await X.historial(SJ);
  ok(hJ.length && hJ.every(x => x.ambit !== 'e:eqinfb'), 'l\'entrenador només veu l\'historial dels seus equips');

  // esborrar
  CJ.equips[0].jugadors = CJ.equips[0].jugadors.filter(j => j.id !== 'j2');
  await J.m.sincronitza(); await A.m.sincronitza();
  ok(!CA.equips[0].jugadors.some(j => j.id === 'j2'), 'un jugador esborrat per l\'entrenador desapareix a tot arreu');
  ok((await X.historial(SA)).some(x => x.h && x.h.acc === 'esborrat' && x.h.n === 'Pol Vidal'), 'i l\'historial diu qui era');

  // la junta ho veu tot
  const SM = await X.entra(URL0, 'maria', 'tresoreria-2026');
  const CM = { club: { nom: '', escut: null }, exercicis: [], sessions: [], equips: [] };
  await dev(SM, CM).m.sincronitza();
  ok(CM.equips.length === 2 && CM.equips[1].jugadors[0].nom === 'Arnau Soler', 'la junta veu tots els equips');

  // 2.1/2.2: quadrant de camps (el veuen tots) i tresoreria (només la junta, amb una clau a part)
  CA.camps = { inst: { camps: [{ id: 'c1', nom: 'Camp 1', parts: 2 }], vestidors: [] }, quadre: [{ id: 'f1', dia: 0, inici: '18:00', fi: '19:30', equip: 'eqaleva', etiqueta: 'Aleví A', camp: 'c1', part: 1 }] };
  CA.equipacions = { items: [{ id: 's', nom: 'Samarreta', talles: ['8', '10'] }] };
  CA.tresoreria = { config: { iban: 'ES9121000418450200051332' }, mandats: { 'eqaleva:j1': { titular: 'Anna Puig', iban: 'ES7921000813610123456789', ref: 'XF-J1' } }, remeses: [] };
  CA.club.nif = 'G43000000';
  await A.m.sincronitza();
  ok(!!SA.claus.tre, 'la junta té la clau de tresoreria');
  const crT = await X.peticio(URL0, '/sinc?des=0', { sessio: SA.sessio });
  ok(!JSON.stringify(crT).match(/ES79|Anna Puig|G43000000/), 'al servidor, els IBAN i el NIF són xifrats');
  await J.m.sincronitza();
  ok(CJ.camps && CJ.camps.quadre.length === 1 && CJ.camps.inst.camps[0].nom === 'Camp 1' && CJ.equipacions.items.length === 1 && CJ.club.nif === 'G43000000', "l'entrenador rep el quadrant, l'equipació i les dades del club");
  ok(!SJ.claus.tre && !(CJ.tresoreria && Object.keys(CJ.tresoreria.mandats || {}).length), "l'entrenador no pot obrir la tresoreria");
  ok(!(await X.historial(SJ)).some(x => x.clau.startsWith('tr:')), "ni la veu a l'historial");
  const CM2 = { club: { nom: '', escut: null }, exercicis: [], sessions: [], equips: [] };
  await dev(await X.entra(URL0, 'maria', 'tresoreria-2026'), CM2).m.sincronitza();
  ok(CM2.tresoreria && CM2.tresoreria.mandats['eqaleva:j1'].titular === 'Anna Puig', 'la junta, sí');
  await falla(() => X.peticio(URL0, '/sinc', { sessio: SJ.sessio, cos: { dades: [{ c: 'qd:f9', a: 'club', d: 'x.y' }] } }), 403, "l'entrenador no pot tocar el quadrant");

  // 2.14: dades privades dels jugadors (jp:), xifrades amb la clau de la junta
  {
    const bielA = CA.equips[0].jugadors.find(j => j.id === 'j1');
    Object.assign(bielA, { correu: 'anna.puig@exemple.cat', sexe: 'h', municipi: 'Poble Inventat', talles: { s: '10' }, tutor: 'Anna Puig', salut: 'Al·lèrgia a la llet' });
    await A.m.sincronitza();
    const cru2 = await X.peticio(URL0, '/sinc?des=0', { sessio: SA.sessio });
    ok(cru2.dades.some(f => f.c === 'jp:eqaleva:j1' && f.a === 'e:eqaleva'), 'privades: un registre a part per al jugador');
    const crJ2 = await X.peticio(URL0, '/sinc?des=0', { sessio: SJ.sessio });
    const kE = SJ.claus['e:eqaleva'], fJ = crJ2.dades.find(f => f.c === 'jp:eqaleva:j1');
    let obre = true; try { await X.desxifra(kE, fJ.d, fJ.c); } catch (e) { obre = false; }
    ok(!obre, "privades: amb la clau de l'equip (la de l'entrenador) no es poden obrir");
    const juJ = crJ2.dades.find(f => f.c === 'ju:eqaleva:j1');
    const fitxaJ = JSON.parse(await X.desxifra(kE, juJ.d, juJ.c));
    ok(juJ.d.startsWith('a.'), 'xifrat lligat al nom del registre (format nou)');
    let canviat = true; try { await X.desxifra(kE, juJ.d, 'ju:eqaleva:jaltre'); } catch (e) { canviat = false; }
    ok(!canviat, 'un registre canviat de lloc pel servidor no s\'obre');
    ok(!('correu' in fitxaJ) && !('sexe' in fitxaJ) && !('municipi' in fitxaJ) && !('talles' in fitxaJ) && fitxaJ.tutor === 'Anna Puig', 'privades: la fitxa de l\'equip no les porta (el contacte, sí)');
    // un mòbil d'entrenador d'abans, amb les dades a dins: s'esborren
    const bielJ = CJ.equips[0].jugadors.find(j => j.id === 'j1');
    bielJ.correu = 'anna.puig@exemple.cat'; bielJ.municipi = 'Poble Inventat';
    await J.m.sincronitza();
    ok(!('correu' in bielJ) && !('municipi' in bielJ) && bielJ.tutor === 'Anna Puig' && bielJ.salut === 'Al·lèrgia a la llet', "privades: al mòbil de l'entrenador no s'hi queden (el contacte i la salut, sí)");
    bielJ.dorsal = '9';
    await J.m.sincronitza(); await A.m.sincronitza();
    ok(bielA.dorsal === '9' && bielA.correu === 'anna.puig@exemple.cat' && bielA.talles.s === '10', "privades: un canvi de l'entrenador no les esborra a la junta");
    const CM3 = { club: { nom: '', escut: null }, exercicis: [], sessions: [], equips: [] };
    const SM3 = await X.entra(URL0, 'maria', 'tresoreria-2026');
    const M3 = dev(SM3, CM3);
    await M3.m.sincronitza();
    const bielM = () => CM3.equips[0].jugadors.find(j => j.id === 'j1');
    ok(bielM().correu === 'anna.puig@exemple.cat' && bielM().sexe === 'h' && bielM().talles.s === '10', 'privades: la junta les rep');
    bielM().municipi = 'Altre Poble';
    await M3.m.sincronitza(); await A.m.sincronitza();
    ok(bielA.municipi === 'Altre Poble' && bielA.correu === 'anna.puig@exemple.cat', 'privades: es sincronitzen entre la junta');
    // un aparell de la junta d'abans de la 2.14 (sense les dades privades ni el registre jp:): les recupera i no les trepitja
    delete bielM().correu; delete bielM().sexe; delete bielM().municipi; delete bielM().talles;
    for (const c of Object.keys(SM3.h)) if (c.startsWith('jp:')) delete SM3.h[c];
    delete SM3.v214;
    await M3.m.sincronitza(); await A.m.sincronitza();
    ok(bielM().correu === 'anna.puig@exemple.cat' && bielM().municipi === 'Altre Poble' && bielA.correu === 'anna.puig@exemple.cat', "privades: un aparell de la junta que ve d'abans les recupera");
    // el club pot treure el contacte i la salut dels mòbils dels entrenadors
    CA.club.ocultaContacte = true;
    await A.m.sincronitza(); await J.m.sincronitza(); await M3.m.sincronitza();
    ok(!('tutor' in bielJ) && !('salut' in bielJ) && bielJ.nom === 'Biel Puig', "contacte ocult: fora del mòbil de l'entrenador");
    ok(bielM().tutor === 'Anna Puig' && bielM().salut === 'Al·lèrgia a la llet' && bielA.tutor === 'Anna Puig', 'contacte ocult: la junta el conserva');
    CA.club.ocultaContacte = false;
    await A.m.sincronitza(); await J.m.sincronitza();
    ok(bielJ.tutor === 'Anna Puig' && bielJ.salut === 'Al·lèrgia a la llet', "contacte visible un altre cop: torna al mòbil de l'entrenador");
  }

  // equip nou de la presidenta: clau nova; després se'l dona a en Joan
  CA.equips.push({ id: 'eqcadc', o: 2, equip: { nom: '', categoria: 'Cadet C' }, jugadors: [{ id: 'j7', nom: 'Hugo Mas' }], events: [], quotes: [], directe: null });
  await A.m.sincronitza();
  await X.desaUsuari(SA, { id: idJ, login: 'joan', nom: 'Joan', rol: 'entrenador', ambits: ['eqaleva', 'eqcadc'] });
  await J.m.sincronitza();
  ok(CJ.equips.length === 2 && CJ.equips.some(t => t.equip.categoria === 'Cadet C' && t.jugadors[0].nom === 'Hugo Mas'), 'equip nou assignat a l\'entrenador: li arriba sencer');
  await X.desaUsuari(SA, { id: idJ, login: 'joan', nom: 'Joan', rol: 'entrenador', ambits: ['eqcadc'] });
  await J.m.sincronitza();
  ok(CJ.equips.length === 1 && CJ.equips[0].id === 'eqcadc', 'equip tret a l\'entrenador: desapareix del seu aparell');

  // ================================================================ 2.3: servidor versió 2
  ok((await X.info(URL0)).versio >= 2, 'servidor versió 2 o més');
  // ---- famílies: una entrenadora de l'Aleví A crea l'accés de la família d'en Marc
  await X.desaUsuari(SA, { login: 'nuria', nom: 'Núria', rol: 'entrenador', ambits: ['eqaleva'], contrasenya: 'alevi-a-2026' });
  const SN = await X.entra(URL0, 'nuria', 'alevi-a-2026');
  const CN = { club: { nom: '', escut: null }, exercicis: [], sessions: [], equips: [] };
  const N = X.motor({ S: () => SN, club: () => CN, nouEquip, familia: (t, j) => G.vistaFamilia(CN.club, t, j, '2026-12-10') });
  await N.sincronitza();
  const tN = CN.equips.find(t => t.id === 'eqaleva');
  tN.jugadors.push({ id: 'jmarc01', nom: 'Marc Roca', dorsal: '7' });
  tN.events.push({ id: 'evlliga1', tipus: 'partit', data: '2026-12-12', hora: '09:00', rival: 'Penya Fictícia', lloc: 'Camp Municipal', convocats: ['jmarc01', 'j1'], nota: 'Quedem a les 8:30' });
  tN.events.push({ id: 'evlliga2', tipus: 'partit', data: '2026-12-19', hora: '10:00', rival: 'U.E. Inventada', convocats: ['j1'] });
  tN.quotes.push({ id: 'qdes', nom: 'Desembre', import: 30, pagat: { j1: 1 } });
  const acc = await X.creaFamilia(SN, 'eqaleva', 'jmarc01', 'Família Roca');
  tN.jugadors.find(j => j.id === 'jmarc01').familia = true;
  await N.sincronitza();
  const crF = await X.peticio(URL0, '/sinc?des=0', { sessio: SA.sessio });
  const filaF = crF.dades.filter(f => f.a === 'f:eqaleva:jmarc01');
  ok(filaF.length === 1 && filaF[0].c === 'fm:eqaleva:jmarc01' && !JSON.stringify(filaF).match(/Marc|Penya/), 'la fitxa per a famílies va xifrada a l\'àmbit de la família');
  const enllac = X.enllacFamilia('https://xoriguer.dev/xoriguer-futbol/', URL0, acc);
  ok(!enllac.includes(SN.sessio) && /#fam=.+&f=.+&k=/.test(enllac), 'l\'enllaç porta l\'accés i la clau després del #');
  const F = X.llegeixEnllacFamilia(enllac.split('#')[1]);
  await X.sincFamilia(F);
  ok(F.fm && F.fm.jugador.nom === 'Marc Roca' && F.fm.events.some(e => e.id === 'evlliga1') && F.fm.events.some(e => e.id === 'evlliga2'), 'la família veu la fitxa del seu fill i el calendari');
  ok(F.fm.events.find(e => e.id === 'evlliga1').convocat === true && F.fm.events.find(e => e.id === 'evlliga2').convocat === false, 'i si hi és convocat');
  ok(!JSON.stringify(F.fm).match(/Biel|Nil|Pol|600111222|699000111/), 'no hi surt cap altre jugador ni telèfon');
  ok(F.fm.quotes.find(q => q.nom === 'Desembre').pagat === false, 'i les seves quotes');
  await falla(() => X.peticio(URL0, '/sinc?des=0', { sessio: F.sessio }), 401, 'amb l\'enllaç no es pot entrar com a usuari');
  await falla(() => X.peticio(URL0, '/familia/resposta', { familia: F.sessio, cos: { c: 'rs:eqaleva:j1xxx:evlliga1', d: 'x.y' } }), 400, 'la família no pot respondre per un altre jugador');
  await falla(() => X.peticio(URL0, '/families?equip=eqaleva', { sessio: SJ.sessio }), 403, 'un entrenador d\'un altre equip no veu els accessos de famílies');
  // avisos (Web Push): la família s'hi subscriu i l'entrenadora l'avisa
  const parP = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const authP = crypto.getRandomValues(new Uint8Array(16));
  const sub = (ruta, p = parP) => crypto.subtle.exportKey('raw', p.publicKey).then(r => ({ endpoint: PUSH + ruta, p256dh: b64u(r), auth: b64u(authP) }));
  await X.subscriuFamilia(F, await sub('/familia-roca'));
  const env1 = await X.avisaFamilies(SN, { equip: 'eqaleva', titol: 'Convocatòria', text: 'Dissabte a les 9:00', jugadors: ['jmarc01'], partit: 'evlliga1' });
  ok(env1.enviats === 1, 'avís enviat a la família (' + JSON.stringify(env1) + ')');
  const rebut = REBUTS.find(r => r.ruta === '/familia-roca');
  const msg = rebut && JSON.parse(await desxifraPush(rebut.cos, parP, authP));
  ok(msg && msg.titol === 'Convocatòria' && msg.text === 'Dissabte a les 9:00' && msg.p === 'evlliga1', 'el mòbil el pot desxifrar (aes128gcm)');
  ok(rebut && /^vapid t=[\w-]+\.[\w-]+\.[\w-]+, k=[\w-]+$/.test(rebut.cap.authorization) && rebut.cap['content-encoding'] === 'aes128gcm', 'amb la signatura VAPID');
  ok(rebut && await verificaVapid(rebut.cap.authorization, await X.clauPush(URL0)), 'i la signatura és bona');
  // 2.18: amb un servidor nou, el text de l'avís va xifrat amb la clau d'avisos de l'equip; la família la té a la seva fitxa
  await N.sincronitza(); await X.sincFamilia(F);
  ok(F.fm && typeof F.fm.kav === 'string' && F.fm.kav.length > 20, 'avisos xifrats: la fitxa de la família porta la clau d\'avisos de l\'equip');
  REBUTS.length = 0;
  await X.avisaFamilies({ ...SN, xa: true }, { equip: 'eqaleva', titol: 'Convocatòria secreta', text: 'Camp de Can Prova a les 9:00', jugadors: ['jmarc01'], partit: 'evlliga1' });
  const rebutX = REBUTS.find(r => r.ruta === '/familia-roca');
  const msgX = rebutX && JSON.parse(await desxifraPush(rebutX.cos, parP, authP));
  ok(msgX && msgX.titol === '-' && msgX.text === '-' && /^a\./.test(msgX.x) && msgX.k === 'av:eqaleva' && !JSON.stringify(msgX).includes('Can Prova'), 'avisos xifrats: el servidor (i el servei d\'avisos) no veu el text');
  const oX = await X.obreAvis({ 'av:eqaleva': F.fm.kav }, msgX);
  ok(oX && oX.titol === 'Convocatòria secreta' && oX.text === 'Camp de Can Prova a les 9:00', 'avisos xifrats: el mòbil de la família el desxifra');
  ok((await X.clausAvisos(SN))['av:eqaleva'] === F.fm.kav, 'avisos xifrats: l\'entrenadora i la família tenen la mateixa clau d\'avisos');
  ok((await X.avisaFamilies(SN, { equip: 'eqaleva', titol: 'x', text: 'y', jugadors: ['jaltre1'] })).enviats === 0, 'només a les famílies dels jugadors triats');
  await falla(() => X.avisaFamilies(SJ, { equip: 'eqaleva', titol: 'x', text: 'y' }), 403, 'un altre entrenador no pot avisar aquest equip');
  const pkX = (await sub('/x')).p256dh;
  await falla(() => X.subscriuFamilia(F, { endpoint: 'https://exemple.com/robar', p256dh: pkX, auth: 'AAAAAAAAAAAAAAAAAAAAAA' }), 400, 'només serveis d\'avisos dels navegadors');
  // 2.7: cada família tria quins avisos vol rebre
  ok((await X.llegeixPreferencies(F)).length === 0, 'preferències: per defecte, tots els avisos');
  await X.preferenciesFamilia(F, ['directe', 'comunicat']);
  const pf = await X.llegeixPreferencies(F);
  ok(pf.includes('directe') && pf.includes('comunicat') && pf.length === 2, 'es desen: ' + JSON.stringify(pf));
  const abansP = REBUTS.filter(r => r.ruta === '/familia-roca').length;
  ok((await X.avisaFamilies(SN, { equip: 'eqaleva', titol: 'Gol!', text: '1-0', jugadors: ['jmarc01'], tipus: 'directe' })).enviats === 0, 'no rep els gols en directe si no els vol');
  ok((await X.avisaFamilies(SN, { equip: 'eqaleva', titol: 'Canvi', text: 'Ara a les 10', jugadors: ['jmarc01'], tipus: 'canvi' })).enviats === 1, 'però sí els canvis');
  ok(REBUTS.filter(r => r.ruta === '/familia-roca').length === abansP + 1, 'un sol avís arribat');
  await X.preferenciesFamilia(F, []);
  ok((await X.avisaFamilies(SN, { equip: 'eqaleva', titol: 'Gol!', text: '2-0', jugadors: ['jmarc01'], tipus: 'directe' })).enviats === 1, 'si torna a voler-los, els rep');

  // la família respon; l'entrenadora ho veu (i rep un avís sense noms)
  const parE = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  await X.subscriuUsuari(SN, await sub('/nuria', parE));
  await X.respon(F, 'evlliga1', { va: false, nota: 'Té febre' });
  await N.sincronitza();
  ok(CN.respostes && CN.respostes['eqaleva:jmarc01:evlliga1'].va === false && CN.respostes['eqaleva:jmarc01:evlliga1'].nota === 'Té febre', 'l\'entrenadora veu la resposta');
  const rs = G.respostesDe(CN.respostes, 'eqaleva', 'evlliga1');
  ok(rs.no[0] === 'jmarc01' && rs.nota.jmarc01 === 'Té febre', 'respostes per partit');
  const avE = REBUTS.find(r => r.ruta === '/nuria');
  const msgE = avE && JSON.parse(await desxifraPush(avE.cos, parE, authP));
  ok(msgE && msgE.t === 'resposta' && msgE.p === 'evlliga1' && !JSON.stringify(msgE).includes('Marc'), 'avís a l\'entrenadora, sense noms');
  await N.sincronitza(); await X.sincFamilia(F);
  ok(F.rs.evlliga1 && F.rs.evlliga1.va === false, 'l\'entrenadora no esborra les respostes en sincronitzar');
  // 2.4: comunicats (van amb l'equip) i confirmació de lectura sense avisar l'entrenadora
  tN.comunicats = [{ id: 'comreunio1', data: new Date().toISOString().slice(0, 10), titol: 'Reunió de famílies', text: 'Dijous a les 7', de: 'Núria' }];
  await N.sincronitza();
  await A.m.sincronitza();
  ok(CA.equips.find(t => t.id === 'eqaleva').comunicats.some(c => c.titol === 'Reunió de famílies'), 'el comunicat arriba a la junta');
  await N.sincronitza();
  await X.sincFamilia(F);
  ok(F.fm.comunicats && F.fm.comunicats[0] && F.fm.comunicats[0].titol === 'Reunió de famílies', 'i a la família');
  const nAvisos = REBUTS.filter(r => r.ruta === '/nuria').length;
  await X.respon(F, 'comreunio1', { llegit: true }, { silenci: true });
  await N.sincronitza();
  ok(G.lectures(CN.respostes, 'eqaleva', 'comreunio1').join() === 'jmarc01', 'l\'entrenadora veu qui l\'ha llegit');
  await new Promise(o => setTimeout(o, 500));
  ok(REBUTS.filter(r => r.ruta === '/nuria').length === nAvisos, 'llegir un comunicat no avisa l\'entrenadora');
  await A.m.sincronitza();
  ok(CA.respostes && CA.respostes['eqaleva:jmarc01:evlliga1'], 'la junta també les veu');
  const crJ3 = await X.peticio(URL0, '/sinc?des=0', { sessio: SJ.sessio });
  ok(!crJ3.dades.some(f => f.a.startsWith('f:eqaleva')), 'un entrenador d\'un altre equip no rep res de les famílies d\'aquest');
  ok((await X.families(SN, 'eqaleva')).length === 1, 'llista d\'accessos de l\'equip');
  // 2.5 (servidor versió 4): autorització signada (la firma fa uns quants KB) i bústia d'avisos (app d'Android i de Windows)
  const firma = 'data:image/png;base64,' + 'iVBOR'.repeat(6000);
  await X.respon(F, 'autsortida1', { llegit: true, signa: { si: true, nom: 'Mare de prova', dni: '00000000T', firma, quan: Date.now() } }, { silenci: true });
  await N.sincronitza();
  const sgN = G.signatures(CN.respostes, 'eqaleva', 'autsortida1');
  ok(sgN.length === 1 && sgN[0].si && sgN[0].firma === firma && sgN[0].nom === 'Mare de prova', 'autorització signada: la firma arriba sencera a l\'entrenadora');
  ok(!JSON.stringify(await X.peticio(URL0, '/sinc?des=0', { sessio: SA.sessio })).includes('Mare de prova'), 'i al servidor va xifrada');
  await falla(() => X.peticio(URL0, '/familia/resposta', { familia: F.sessio, cos: { c: 'rs:eqaleva:jmarc01:autsortida1', d: 'x'.repeat(90000) } }), 400, 'una resposta massa gran no hi cap');
  const tokF = X.testimoniBustia(), tokN = X.testimoniBustia();
  ok(/^bustia:[A-Za-z0-9_-]{43}$/.test(tokF) && tokF !== tokN, 'testimoni de bústia aleatori');
  await X.subscriuFamilia(F, { endpoint: tokF });
  await X.subscriuUsuari(SN, { endpoint: tokN });
  const envB = await X.avisaFamilies(SN, { equip: 'eqaleva', titol: 'Canvi d\'hora', text: 'Diumenge a les 10:00', jugadors: null, partit: 'evlliga1' });
  ok(envB.enviats >= 1, 'avís a la bústia de la família (' + JSON.stringify(envB) + ')');
  const avF = await X.bustia(URL0, tokF);
  ok(avF.length === 1 && avF[0].titol === 'Canvi d\'hora' && avF[0].text === 'Diumenge a les 10:00' && avF[0].p === 'evlliga1', 'la família recull l\'avís de la bústia');
  ok(!(await X.bustia(URL0, tokF)).length, 'i ja no hi és (es lliura un sol cop)');
  await X.respon(F, 'evlliga1', { va: true, nota: '' });
  const avN = await X.bustia(URL0, tokN);
  ok(avN.length === 1 && avN[0].t === 'resposta' && !JSON.stringify(avN).includes('Marc'), 'l\'entrenadora rep a la bústia que una família ha respost (sense noms)');
  await X.respon(F, 'evlliga1', { va: true, nota: '', tasques: ['bar'] }, { silenci: true });
  ok(!(await X.bustia(URL0, tokN)).length, 'apuntar-se de voluntari no avisa');
  await falla(() => X.bustia(URL0, 'bustia:curt'), 400, 'bústia: testimoni no vàlid');
  await falla(() => X.bustia(URL0, X.testimoniBustia()), 'sense-subscripcio', 'bústia: testimoni desconegut');
  // 2.6 (servidor versió 5): recordatoris programats; el cron els envia a l'hora i només a qui encara no ha respost
  const ara5 = Date.now();
  const recs = [
    { id: 'crevlliga2', quan: ara5 + 1500, a: 'families', titol: 'Recordatori', text: 'Encara no heu dit si hi anireu.', p: 'evlliga2', jugadors: ['jmarc01'], cond: 'sense-resposta' },
    { id: 'crevlliga1', quan: ara5 + 1500, a: 'families', titol: 'Ja respost', text: 'x', p: 'evlliga1', jugadors: ['jmarc01'], cond: 'sense-resposta' },
    { id: 'rvfutur', quan: ara5 + 86400000, a: 'equip', titol: 'Futur', text: 'y' },
  ];
  ok((await X.desaRecordatoris(SN, 'eqaleva', recs)).pendents === 3, 'recordatoris desats');
  await falla(() => X.desaRecordatoris(SN, 'club', []), 403, 'els del club, només la junta');
  await falla(() => X.desaRecordatoris(SN, 'eqaleva', [{ ...recs[0], a: 'junta' }]), 400, 'a la junta, només des del club');
  await falla(() => X.desaRecordatoris(SN, 'eqaleva', [{ ...recs[0], quan: ara5 + 200 * 86400000 }]), 400, 'massa endavant');
  await falla(() => X.desaRecordatoris(SN, 'eqinfb', recs), 403, 'a un altre equip, no');
  ok((await X.desaRecordatoris(SA, 'club', [{ id: 'rsprova', quan: ara5 + 86400000, a: 'junta', titol: 'Resum de la setmana', text: 'z' }])).pendents === 1, 'el resum del dilluns, la junta');
  await new Promise(o => setTimeout(o, 2200));
  await fetch(URL0 + '/__scheduled?cron=' + encodeURIComponent('7,37 * * * *'));
  await new Promise(o => setTimeout(o, 1500));
  const avR = await X.bustia(URL0, tokF);
  ok(avR.length === 1 && avR[0].titol === 'Recordatori' && avR[0].p === 'evlliga2', 'el cron envia el recordatori, i només el del partit que encara no han respost (' + JSON.stringify(avR.map(x => x.titol)) + ')');
  ok((await X.desaRecordatoris(SN, 'eqaleva', recs)).pendents === 1, 'tornar a desar la llista no torna a enviar els que ja han sortit');
  await fetch(URL0 + '/__scheduled?cron=' + encodeURIComponent('7,37 * * * *'));
  await new Promise(o => setTimeout(o, 1000));
  ok(!(await X.bustia(URL0, tokF)).length, 'i no surten dos cops');
  const prog = await X.recordatorisProgramats(SN);
  ok(prog.length === 3 && prog.filter(x => x.enviat).length === 2 && !prog.some(x => x.grup === 'club'), 'l\'entrenadora veu els del seu equip (2 enviats, 1 per enviar)');
  ok((await X.recordatorisProgramats(SA)).some(x => x.grup === 'club'), 'la junta, també els del club');
  await X.esborraFamilia(SN, acc.id);
  await falla(() => X.sincFamilia(F), 'acces-retirat', 'accés retirat: l\'enllaç ja no serveix');
  await falla(() => X.bustia(URL0, tokF), 'sense-subscripcio', 'i la seva bústia desapareix');

  // ---- inscripcions en línia
  const par = await X.parellInscripcio();
  await X.obreCampanya(SA, 'camp2627', true);
  ok((await X.estatCampanya(URL0, 'camp2627')).obert === true && (await X.estatCampanya(URL0, 'noexisteix')).obert === false, 'campanya oberta');
  await X.enviaInscripcio(URL0, 'camp2627', par.pub, { jugador: { nom: 'Laia Font', naixement: '2015-03-02' }, iban: 'ES7921000813610123456789' });
  const ins = await X.inscripcions(SA);
  ok(ins.length === 1 && !ins[0].dada.match(/Laia|ES79/), 'la inscripció arriba xifrada al servidor');
  ok((await X.desxifraInscripcio(par.priv, ins[0].dada)).jugador.nom === 'Laia Font', 'la junta la pot llegir amb la clau de la campanya');
  await falla(() => X.inscripcions(SN), 403, 'un entrenador no veu les inscripcions');
  await X.obreCampanya(SA, 'camp2627', false);
  await falla(() => X.enviaInscripcio(URL0, 'camp2627', par.pub, { jugador: { nom: 'Tard' } }), 410, 'campanya tancada');
  await X.esborraInscripcions(SA, [ins[0].id]);
  ok(!(await X.inscripcions(SA)).length, 'inscripció tramitada i esborrada');
  // 2.5: campus amb places (la tercera inscripció de la setmana 1 va a la llista d'espera)
  await X.obreCampanya(SA, 'campus27', true, { tipus: 'campus', nom: 'Campus', opcions: [{ id: 's1', nom: 'Setmana 1', places: 2 }, { id: 's2', nom: 'Setmana 2', places: 0 }] });
  const ci1 = await X.enviaInscripcio(URL0, 'campus27', par.pub, { tipus: 'campus', jugador: { nom: 'Aina' }, opcions: ['s1', 's2'] }, ['s1', 's2']);
  const ci2 = await X.enviaInscripcio(URL0, 'campus27', par.pub, { tipus: 'campus', jugador: { nom: 'Bru' }, opcions: ['s1'] }, ['s1']);
  const ci3 = await X.enviaInscripcio(URL0, 'campus27', par.pub, { tipus: 'campus', jugador: { nom: 'Cesc' }, opcions: ['s1'] }, ['s1']);
  ok(!ci1.espera.length && !ci2.espera.length && ci3.espera.join() === 's1', 'campus: quan s\'omple una setmana, la inscripció va a la llista d\'espera');
  const ec = await X.estatCampanya(URL0, 'campus27');
  ok(ec.info.tipus === 'campus' && ec.info.opcions[0].places === 2 && ec.ocupades.s1 === 3 && ec.ocupades.s2 === 1, 'el formulari sap les places i les ocupades');
  ok(!JSON.stringify(ec).match(/Aina|Bru|Cesc/), 'sense cap nom');
  await X.alliberaPlaces(SA, 'campus27', ['s1']);
  ok((await X.estatCampanya(URL0, 'campus27')).ocupades.s1 === 2, 'la junta allibera una plaça');
  await falla(() => X.alliberaPlaces(SN, 'campus27', ['s1']), 403, 'un entrenador no pot alliberar places');
  await falla(() => X.enviaInscripcio(URL0, 'campus27', par.pub, { jugador: { nom: 'X' } }, ['../x']), 400, 'opcions no vàlides');
  await X.esborraInscripcions(SA, (await X.inscripcions(SA)).map(x => x.id));

  // ---- còpies de seguretat
  const idC = (await X.fesCopia(SA)).id;
  ok((await X.copies(SA)).some(c => c.id === idC), 'còpia feta');
  const copia = await X.baixaCopia(SA, idC);
  ok(copia.app === 'xoriguer-futbol-club' && copia.taules.dades.length > 10 && !JSON.stringify(copia).match(/Biel|Marc Roca|ES79/), 'la còpia baixada va xifrada');
  await falla(() => X.copies(SN), 403, 'només els administradors');
  tN.jugadors = tN.jugadors.filter(j => j.id !== 'jmarc01');
  await N.sincronitza(); await A.m.sincronitza();
  ok(!CA.equips[0].jugadors.some(j => j.id === 'jmarc01'), 'jugador esborrat per error');
  await X.restauraCopia(SA, { id: idC });
  await A.m.sincronitza(); await N.sincronitza();
  ok(CA.equips[0].jugadors.some(j => j.id === 'jmarc01') && tN.jugadors.some(j => j.id === 'jmarc01'), 'tornar a la còpia: torna a tots els aparells');
  ok((await X.copies(SA)).length >= 2, 'abans de tornar enrere, es fa una còpia d\'ara');
  tN.jugadors = tN.jugadors.filter(j => j.id !== 'jmarc01');
  await N.sincronitza();
  await X.restauraCopia(SA, { copia });
  await N.sincronitza();
  ok(tN.jugadors.some(j => j.id === 'jmarc01'), 'també des d\'un fitxer baixat');
  await falla(() => X.peticio(URL0, '/fcf?r=' + encodeURIComponent('https://exemple.com'), { sessio: SN.sessio }), 400, 'FCF: només les rutes de competició');
  await falla(() => X.peticio(URL0, '/fcf?r=' + encodeURIComponent('/ca/clubs/exemple/../../admin'), { sessio: SN.sessio }), 400, 'FCF: només les pàgines d\'equips dels clubs');
  await falla(() => X.peticio(URL0, '/fcf?r=' + encodeURIComponent('/api/clubs/search?q=a&x=<b>'), { sessio: SN.sessio }), 400, 'FCF: la cerca de clubs, només amb text net');
  ok((await X.info(URL0)).versio === 7, 'servidor versió 7');
  // 2.18: seguretat. Un entrenador no pot posar una clau en un àmbit que no és el seu, ni escriure respostes de família ni dades de la junta
  const sinc1 = r => X.peticio(URL0, '/sinc', { sessio: SJ.sessio, cos: { dades: [{ ...r, d: 'xxxxxxxxxxxxxxxxxxxx' }] } });
  await falla(() => sinc1({ c: 'club:eqcadc', a: 'e:eqcadc' }), 'clau-ambit', 'seguretat: un registre del club amagat a l\'àmbit de l\'equip');
  await falla(() => sinc1({ c: 'ju:altreq1:jx:eqcadc', a: 'e:eqcadc' }), 'clau-ambit', 'seguretat: un jugador d\'un altre equip amb el nom de l\'equip enmig');
  await falla(() => sinc1({ c: 'ju:altreq1:jx', a: 'bib' }), 'clau-ambit', 'seguretat: un jugador a la biblioteca d\'exercicis');
  await falla(() => sinc1({ c: 'rs:eqcadc:jhugo01:ev1', a: 'f:eqcadc:jhugo01' }), 'resposta-familia', 'seguretat: l\'entrenador no pot fer-se passar per la família');
  await falla(() => sinc1({ c: 'jp:eqcadc:jhugo01', a: 'e:eqcadc' }), 'nomes-junta', 'seguretat: les dades privades, només la junta');
  await falla(() => X.peticio(URL0, '/sinc', { sessio: SM.sessio, cos: { dades: [{ c: 'pt', a: 'club', d: 'xxxxxxxxxxxxxxxxxxxx' }] } }), 'nomes-admin', 'seguretat: el pont del club, només l\'administrador (no un altre membre de la junta)');
  // el personal de protecció (certificats) va amb la clau de la junta: l'entrenador no el rep
  CA.club.lopivi = { delegat: { nom: 'Delegada Prova' }, personal: [{ id: 'p1', nom: 'Persona Prova', cert: '2026-01-01' }] };
  await A.m.sincronitza();
  const crJL = await X.peticio(URL0, '/sinc?des=0', { sessio: SJ.sessio });
  const clubJ = crJL.dades.find(f => f.c === 'club');
  const vJ = JSON.parse(await X.desxifra(SJ.claus.club, clubJ.d, 'club'));
  ok(vJ.lopivi && vJ.lopivi.delegat.nom === 'Delegada Prova' && !vJ.lopivi.personal, 'seguretat: l\'entrenador veu el delegat de protecció però no el personal ni els certificats');
  ok(crJL.dades.some(f => f.c === 'tr:lopivi') ? !SJ.claus.tre : true, 'seguretat: el personal va en un registre de la junta (tr:lopivi)');
  const CM4 = { club: { nom: '', escut: null }, exercicis: [], sessions: [], equips: [] };
  await dev(await X.entra(URL0, 'maria', 'tresoreria-2026'), CM4).m.sincronitza();
  ok(CM4.club.lopivi && CM4.club.lopivi.personal && CM4.club.lopivi.personal[0].nom === 'Persona Prova', 'seguretat: la junta sí que rep el personal');
  const salFalsa = (await X.peticio(URL0, '/sal', { cos: { login: 'no-existeix' } })).sal;
  ok(/^[A-Za-z0-9+/]{22}==$/.test(salFalsa), 'seguretat: la sal d\'un usuari que no existeix té la mateixa forma que una de veritat');
  // contrasenyes: cal la d'ara, i la sessió es fa nova
  await falla(() => X.canviaContrasenya({ ...SJ }, 'no-es-aquesta', 'una-altra-cosa-1'), 'contrasenya', 'canviar la contrasenya sense saber la d\'ara: no');
  const sessioVella = SJ.sessio;
  await X.canviaContrasenya(SJ, 'pilota-verda-23', 'nova-contrasenya-9');
  ok(SJ.sessio !== sessioVella, 'la sessió és nova després de canviar la contrasenya');
  await falla(() => X.peticio(URL0, '/sinc?des=0', { sessio: sessioVella }), null, 'la sessió d\'abans (un altre aparell) ja no serveix');
  ok(!!(await X.peticio(URL0, '/sinc?des=0', { sessio: SJ.sessio })).jo, 'la sessió nova, sí');
  await falla(() => X.entra(URL0, 'joan', 'pilota-verda-23'), 'contrasenya', 'la contrasenya vella ja no serveix');
  ok(!!(await X.entra(URL0, 'joan', 'nova-contrasenya-9')).sessio, 'la nova, sí');
  await X.desaUsuari(SA, { id: idJ, login: 'joan', nom: 'Joan', rol: 'entrenador', ambits: ['eqcadc'], contrasenya: 'posada-per-la-junta' });
  await falla(() => J.m.sincronitza(), 'sessio-caducada', 'quan la junta li canvia la contrasenya, se li tanca la sessió');
  const SJ2 = await X.entra(URL0, 'joan', 'posada-per-la-junta');
  const CJ2 = { club: { nom: '', escut: null }, exercicis: [], sessions: [], equips: [] };
  await dev(SJ2, CJ2).m.sincronitza();
  ok(CJ2.equips.length === 1 && CJ2.equips[0].jugadors[0].nom === 'Hugo Mas', 'i torna a entrar amb la nova (mateixes claus)');
  await X.desaUsuari(SA, { id: idJ, login: 'joan', nom: 'Joan', rol: 'entrenador', ambits: ['eqcadc'], actiu: false });
  await falla(() => dev(SJ2, CJ2).m.sincronitza(), 'usuari-desactivat', 'usuari desactivat: no pot entrar');
  for (let i = 0; i < 5; i++) { try { await X.entra(URL0, 'maria', 'no-es-aquesta'); } catch (e) { /* */ } }
  await falla(() => X.entra(URL0, 'maria', 'tresoreria-2026'), 429, '5 intents fallits: bloquejat 10 minuts');
  await falla(() => X.desaUsuari(SA, { id: SA.id, login: 'presidenta', nom: 'Presidenta', rol: 'junta', ambits: [] }), 'darrer-admin', 'no es pot treure l\'últim administrador');
  // 2.18: claus noves després de treure algú (en Joan, desactivat, podria tenir guardada la clau de l'equip)
  // (l'aparell de la junta, com a l'app, també fa la fitxa per a les famílies)
  const A2 = X.motor({ S: () => SA, club: () => CA, nouEquip, familia: (t, j) => G.vistaFamilia(CA.club, t, j, '2026-12-10') });
  await A2.sincronitza(); await N.sincronitza();
  const kVella = SA.claus['e:eqaleva'], ckVella = SA.claus.club;
  const F2 = X.llegeixEnllacFamilia(X.enllacFamilia('https://xoriguer.dev/xoriguer-futbol/', URL0, await X.creaFamilia(SN, 'eqaleva', 'jmarc01', '')).split('#')[1]);
  await X.sincFamilia(F2);
  await X.rotaClaus(SA);
  await A2.sincronitza();
  ok(SA.claus['e:eqaleva'] !== kVella && SA.claus.club !== ckVella, 'claus noves: l\'equip i el club tenen clau nova');
  const crR = await X.peticio(URL0, '/sinc?des=0', { sessio: SA.sessio });
  const juR = crR.dades.find(f => f.c.startsWith('ju:eqaleva:') && f.d);
  let vella = true; try { await X.desxifra(kVella, juR.d, juR.c); } catch (e) { vella = false; }
  ok(!vella && !!(await X.desxifra(SA.claus['e:eqaleva'], juR.d, juR.c)), 'claus noves: les dades es tornen a xifrar i la clau d\'abans ja no les obre');
  const nAbans = tN.jugadors.length;
  await N.sincronitza();
  ok(SN.claus['e:eqaleva'] === SA.claus['e:eqaleva'] && tN.jugadors.length === nAbans, 'claus noves: l\'entrenadora rep la nova sola i continua tenint les dades');
  tN.jugadors.find(j => j.id === 'jmarc01').dorsal = 77;
  await N.sincronitza(); await A2.sincronitza();
  ok(CA.equips.find(t => t.id === 'eqaleva').jugadors.find(j => j.id === 'jmarc01').dorsal === 77, 'claus noves: el que posa l\'entrenadora arriba a la junta');
  await X.sincFamilia(F2);
  ok(F2.fm && F2.fm.jugador.nom === 'Marc Roca', 'claus noves: l\'enllaç de la família continua valent');
} finally { tanca(); SP.close(); }
console.log(mal ? `\n${mal} proves fallades` : '\nTot correcte');
process.exit(mal ? 1 : 0);
