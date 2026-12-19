// Prova d'estrès del club sincronitzat (js/club.js + servidor/worker.js) amb un servidor local (wrangler dev).
//   node proves/estres.mjs            (uns 5 minuts)
// Dades inventades. Mira el que pot ser crític: un club gran, molts aparells alhora, xarxa que falla,
// conflictes, intents d'accés indegut, còpies de seguretat i places d'inscripció.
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
import { clubGran, nouEquip } from './club-gran.mjs';
let mal = 0;
const ok = (c, t) => { if (!c) { mal++; console.log('FALLA:', t); } else console.log('ok  ', t); };
const falla = async (f, codi, t) => { try { await f(); ok(false, t + ' (no ha fallat)'); } catch (e) { ok(!codi || e.codi === codi || String(e.estat) === String(codi), t + ' -> ' + (e.codi || e.message)); } };
const temps = async (t, f) => { const t0 = Date.now(); const r = await f(); console.log(`     ${t}: ${((Date.now() - t0) / 1000).toFixed(1)} s`); return r; };

// ---------------------------------------------------------------- xarxa que falla (a voluntat)
const FETCH = globalThis.fetch;
const XARXA = { p: 0, abans: 0, despres: 0 };
globalThis.fetch = async (u, o) => {
  if (XARXA.p && Math.random() < XARXA.p / 2) { XARXA.abans++; throw new TypeError('fetch failed'); }
  const r = await FETCH(u, o);
  // la petició ha arribat al servidor però la resposta es perd
  if (XARXA.p && Math.random() < XARXA.p / 2) { XARXA.despres++; throw new TypeError('fetch failed'); }
  return r;
};

// ---------------------------------------------------------------- servidor local
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'xf-estres-'));
const PORT = await new Promise(o => { const sv = NET.createServer(); sv.listen(0, '127.0.0.1', () => { const p = sv.address().port; sv.close(() => o(p)); }); });
const W = spawn('npx', ['--yes', 'wrangler@4', 'dev', '--local', '--port', String(PORT), '--persist-to', DIR], { cwd: path.join(AQUI, 'servidor'), shell: true, stdio: 'ignore' });
const URL0 = `http://127.0.0.1:${PORT}`;
for (let i = 0; i < 60; i++) { try { if ((await FETCH(URL0 + '/')).ok) break; } catch (e) { /* encara no */ } await new Promise(o => setTimeout(o, 1000)); }

// ---------------------------------------------------------------- dades inventades
const dev = (S, C, nom) => ({ S, C, nom, m: X.motor({ S: () => S, club: () => C, nouEquip }) });
const buit = () => ({ club: { nom: '', escut: null }, exercicis: [], sessions: [], equips: [] });
// el que un aparell té, com ho veu el servidor (sense les claus que no pot llegir)
const estat = (d, filtre) => { const m = X.registres(d.C); const o = {}; for (const [c, x] of m) if (!filtre || filtre(c, x)) o[c] = x.v; return o; };
const difs = (a, b) => { const k = new Set([...Object.keys(a), ...Object.keys(b)]); return [...k].filter(c => a[c] !== b[c]); };
const deEquip = tid => c => c.includes(':' + tid + ':') || c === 'eq:' + tid;
const sinc = d => d.m.sincronitza();
// els entrenadors no tenen les dades privades (jp:): es comparen sense
const senseJp = tid => c => deEquip(tid)(c) && !c.startsWith('jp:');
// sincronitza fins que tot quadra (amb la xarxa bé)
async function calma(devs, voltes = 3) { for (let i = 0; i < voltes; i++) for (const d of devs) await sinc(d); }

const NE = 24, NJ = 22;   // 24 equips de 22 jugadors: un club gran
try {
  // ================================================================ 1. un club gran
  console.log(`\n# 1. Club gran: ${NE} equips, ${NE * NJ} jugadors amb foto, ${NE * 30} partits i entrenaments`);
  const CA = clubGran(NE, NJ);
  const SA = await X.iniciaClub(URL0, undefined, { login: 'presidenta', nom: 'Presidenta', contrasenya: 'falco-vermell-2026' }, CA);
  const A = dev(SA, CA, 'presidenta');
  const r1 = await temps('la primera pujada', () => sinc(A));
  const nReg = X.registres(CA).size;
  ok(r1.pujats === nReg, `puja tots els registres (${r1.pujats} de ${nReg})`);
  ok((await sinc(A)).pujats === 0, 'la segona vegada no puja res');

  await X.desaUsuari(SA, { login: 'tresorer', nom: 'Tresorer', rol: 'junta', ambits: [], contrasenya: 'tresoreria-2026' });
  const B = dev(await X.entra(URL0, 'tresorer', 'tresoreria-2026'), buit(), 'tresorer');
  await temps('un aparell nou de la junta ho baixa tot (en pàgines de 150)', () => sinc(B));
  ok(difs(estat(A), estat(B)).length === 0, 'la junta nova té exactament el mateix club, amb les dades privades');
  ok(B.C.equips.length === NE && B.C.equips.every(t => t.jugadors.length === NJ && t.jugadors.every(j => j.foto && j.correu)), 'tots els equips, jugadors, fotos i correus');

  // entrenadors: 2 equips cadascun, i un equip compartit per dos entrenadors
  const ENT = [];
  for (let k = 0; k < 6; k++) {
    const amb = k < 5 ? ['eq' + String(2 * k).padStart(3, '0'), 'eq' + String(2 * k + 1).padStart(3, '0')] : ['eq000'];
    await X.desaUsuari(SA, { login: 'entrenador' + k, nom: 'Entrenador ' + k, rol: 'entrenador', ambits: amb, contrasenya: 'pilota-verda-' + k + k });
    ENT.push(dev(await X.entra(URL0, 'entrenador' + k, 'pilota-verda-' + k + k), buit(), 'entrenador' + k));
  }
  await temps('6 entrenadors baixen els seus equips alhora', () => Promise.all(ENT.map(sinc)));
  ok(ENT.every((d, k) => d.C.equips.length === (k < 5 ? 2 : 1)), 'cada entrenador només té els seus equips');
  ok(ENT.every(d => d.C.equips.every(t => t.jugadors.every(j => !j.correu && !j.talles && j.foto))), 'cap correu ni talla als mòbils dels entrenadors (sí les fotos)');
  ok(ENT.every(d => !d.C.tresoreria && !d.S.claus.tre), 'ni la tresoreria ni la clau de la junta');
  let dif1 = [];
  for (const d of ENT) for (const t of d.C.equips) dif1.push(...difs(estat(A, senseJp(t.id)), estat(d, senseJp(t.id))));
  ok(!dif1.length, 'els equips dels entrenadors són iguals que els de la junta' + (dif1.length ? ` (${dif1.length}: ${dif1.slice(0, 3)})` : ''));

  // ================================================================ 2. molts aparells alhora
  console.log('\n# 2. 8 aparells canviant coses alhora durant 12 voltes');
  const TOTS = [A, B, ...ENT];
  const esperat = new Map();   // clau -> {dev, camp, valor}: el que cada aparell ha escrit i ningú més toca
  const jugaDe = (d, tid, j) => d.C.equips.find(t => t.id === tid).jugadors[j];
  async function volta(v, paral) {
    // cada entrenador: nota a un partit seu (només ell), un gol al partit, un entrenament nou
    ENT.forEach((d, k) => {
      const t = d.C.equips[v % d.C.equips.length];
      const ev = t.events[(k * 3 + v) % t.events.length];
      ev.nota = `${d.nom} v${v}`; esperat.set(`ev:${t.id}:${ev.id}`, { camp: 'nota', valor: ev.nota, qui: d.nom });
      if (k < 5) { const nou = { id: `ev${k}n${v}x`, tipus: 'entreno', data: '2027-01-0' + (1 + v % 9), hora: '19:00', convocats: [], nota: 'nou ' + v }; t.events.push(nou); esperat.set(`ev:${t.id}:${nou.id}`, { camp: 'nota', valor: nou.nota, qui: d.nom }); }
    });
    // la junta: quotes pagades, moviments i el telèfon del mateix jugador que canvia l'entrenador (conflicte)
    const ta = A.C.equips[(v * 5) % NE];
    ta.quotes[v % 10].pagat[ta.jugadors[v % NJ].id] = v; esperat.set(`qu:${ta.id}:${ta.quotes[v % 10].id}`, { camp: 'pagat', valor: JSON.stringify(ta.quotes[v % 10].pagat), qui: 'presidenta' });
    B.C.tresoreria.comptes.moviments.push({ id: 'mv' + v + 'b', import: v, concepte: 'Moviment ' + v });
    jugaDe(A, 'eq000', 0).telefon = '611' + v; jugaDe(ENT[0], 'eq000', 0).telefon = '622' + v;
    jugaDe(B, 'eq001', 1).correu = `nou${v}@exemple.cat`; esperat.set('jp:eq001:j00101', { camp: 'correu', valor: `nou${v}@exemple.cat`, qui: 'tresorer' });
    if (paral) await Promise.allSettled(TOTS.map(sinc)); else for (const d of TOTS) { try { await sinc(d); } catch (e) { /* ja tornarà */ } }
  }
  const comprova = (titol) => {
    // tots els aparells de la junta, iguals; cada equip, igual a tots els aparells que el tenen
    const df = difs(estat(A), estat(B));
    ok(!df.length, `${titol}: les dues juntes iguals` + (df.length ? ` (${df.length}: ${df.slice(0, 4)})` : ''));
    let dif = 0, mostra = '';
    for (const d of ENT) for (const t of d.C.equips) { const x = difs(estat(A, senseJp(t.id)), estat(d, senseJp(t.id))); dif += x.length; if (x.length && !mostra) mostra = d.nom + ': ' + x.slice(0, 3); }
    ok(!dif, `${titol}: tots els entrenadors iguals que la junta` + (dif ? ` (${dif}; ${mostra})` : ''));
    // res perdut: cada canvi que només ha fet un aparell hi és
    const ea = estat(A);
    let perduts = 0;
    for (const [c, x] of esperat) { const v = ea[c] && JSON.parse(ea[c])[x.camp]; if ((typeof v === 'object' ? JSON.stringify(v) : v) !== x.valor) { perduts++; if (perduts < 4) console.log('     perdut:', c, x.qui, x.valor, '->', v); } }
    ok(!perduts, `${titol}: cap canvi perdut (${esperat.size} comprovats)`);
    const tel = new Set(TOTS.filter(d => d.C.equips.some(t => t.id === 'eq000')).map(d => jugaDe(d, 'eq000', 0).telefon));
    ok(tel.size === 1, `${titol}: el conflicte (junta i entrenador canvien el mateix telèfon) acaba igual a tot arreu (${[...tel]})`);
  };
  await temps('12 voltes, tots alhora', async () => { for (let v = 0; v < 12; v++) await volta(v, true); });
  await calma(TOTS);
  comprova('alhora');

  // ================================================================ 3. xarxa que falla
  console.log('\n# 3. El mateix amb la xarxa fallant un 30% de les peticions (abans i després d\'arribar al servidor)');
  XARXA.p = 0.3;
  await temps('12 voltes amb talls', async () => { for (let v = 12; v < 24; v++) await volta(v, v % 2 === 0); });
  console.log(`     peticions tallades: ${XARXA.abans} abans d'arribar, ${XARXA.despres} amb la resposta perduda`);
  XARXA.p = 0;
  await calma(TOTS);
  comprova('amb talls');

  // ================================================================ 4. partit en directe a dos mòbils
  console.log('\n# 4. Partit en directe: dos entrenadors del mateix equip');
  const E0 = ENT[0], E5 = ENT[5];
  const t0 = E0.C.equips.find(t => t.id === 'eq000');
  t0.directe = { partit: 'ev00000', comencat: Date.now(), gols: [], marcador: [0, 0] };
  for (let g = 0; g < 10; g++) { t0.directe.gols.push({ min: g, qui: t0.jugadors[g].id }); t0.directe.marcador = [g + 1, 0]; await sinc(E0); }
  await sinc(E5); await sinc(A);
  const d5 = E5.C.equips[0].directe, dA = A.C.equips.find(t => t.id === 'eq000').directe;
  ok(d5 && d5.marcador[0] === 10 && d5.gols.length === 10 && dA.marcador[0] === 10, 'l\'altre entrenador i la junta veuen el 10-0 amb els 10 gols');
  // tots dos alhora: guanya un dels dos, però tots acaben igual
  t0.directe.marcador = [11, 0]; E5.C.equips[0].directe.marcador = [10, 1];
  await Promise.all([sinc(E0), sinc(E5)]); await calma([E0, E5, A]);
  const m = [E0, E5, A].map(d => JSON.stringify(d.C.equips.find(t => t.id === 'eq000').directe.marcador));
  ok(new Set(m).size === 1, 'si tots dos toquen el marcador alhora, al final tots veuen el mateix (' + m[0] + ')');

  // ================================================================ 5. accés indegut
  console.log('\n# 5. Intents d\'accés indegut');
  const SE = ENT[1].S;   // entrenador dels equips eq002 i eq003
  const crE = await X.peticio(URL0, '/sinc?des=0', { sessio: SE.sessio });
  ok(!crE.dades.some(f => !/^e:eq00[23]$|^club$|^bib$|^f:eq00[23]:/.test(f.a)), 'el servidor només li dona el seu');
  ok(!crE.claus.some(k => k.n === 'k:tre' || k.n.startsWith('k:e:eq000')), 'ni la clau de la junta ni la d\'altres equips');
  await falla(() => X.peticio(URL0, '/sinc', { sessio: SE.sessio, cos: { dades: [{ c: 'ju:eq000:j00000', a: 'e:eq000', d: 'x.y' }] } }), 403, 'no pot escriure a un altre equip');
  await falla(() => X.peticio(URL0, '/sinc', { sessio: SE.sessio, cos: { dades: [{ c: 'ju:eq000:j00000', a: 'e:eq002', d: 'x.y' }] } }), 400, 'ni fent veure que el jugador és del seu equip');
  const abans = (await X.peticio(URL0, '/sinc?des=0', { sessio: SA.sessio })).fins;
  await X.peticio(URL0, '/sinc', { sessio: SE.sessio, cos: { dades: [{ c: 'xx:eq002:trampa', a: 'e:eq002', d: 'x.y' }] } }).catch(() => {});
  await falla(() => X.peticio(URL0, '/sinc', { sessio: SE.sessio, cos: { dades: [{ c: 'tr:config', a: 'club', d: 'x.y' }] } }), 403, 'no pot tocar la tresoreria');
  await falla(() => X.peticio(URL0, '/sinc', { sessio: SE.sessio, cos: { dades: [{ c: 'eq:eq002', a: 'e:eq002', d: null }] } }), 403, 'no pot esborrar el seu equip');
  await falla(() => X.peticio(URL0, '/claus', { sessio: SE.sessio, cos: { claus: [{ n: 'k:tre', u: null, d: 'x' }] } }), 403, 'no pot canviar les claus');
  await falla(() => X.peticio(URL0, '/usuaris', { sessio: SE.sessio, cos: { usuari: { id: SE.id, login: 'entrenador1', rol: 'admin', ambits: [] } } }), 403, 'no es pot fer administrador');
  await falla(() => X.peticio(URL0, '/copies/fes', { sessio: SE.sessio, cos: {} }), 403, 'no pot fer ni baixar còpies');
  await falla(() => X.peticio(URL0, '/historial', { sessio: SE.sessio.replace(/\.(.)/, (m, c) => '.' + (c === 'a' ? 'b' : 'a')) }), 401, 'una sessió falsificada no entra');
  await falla(() => X.peticio(URL0, '/sinc?des=0', { sessio: 'zzzz.' + 'a'.repeat(30) }), 401, 'una sessió inventada no entra');
  await falla(() => X.peticio(URL0, '/sinc', { sessio: SA.sessio, cos: { dades: Array.from({ length: 101 }, (_, i) => ({ c: 'ex:z' + i, a: 'bib', d: 'x' })) } }), 400, 'més de 100 registres d\'un cop: refusat');
  await falla(() => X.peticio(URL0, '/sinc', { sessio: SA.sessio, cos: { dades: [{ c: "ex:x'; DROP TABLE dades;--", a: "bib' OR 1=1", d: 'x' }] } }), 400, 'àmbit amb injecció SQL: refusat');
  await X.peticio(URL0, '/sinc', { sessio: SA.sessio, cos: { dades: [{ c: "ex:x'); DROP TABLE dades;--", a: 'bib', d: 'x.y' }] } });
  ok((await X.peticio(URL0, '/sinc?des=0', { sessio: SA.sessio })).fins >= abans, 'una clau amb injecció SQL es desa com a text i la base de dades continua bé');
  // el registre brossa (no desxifrable) no trenca ningú
  await Promise.all([sinc(A), sinc(ENT[1])]);
  ok(true, 'un registre brossa al servidor no trenca la sincronització');
  // força bruta
  for (let i = 0; i < 5; i++) await X.entra(URL0, 'entrenador2', 'no-ho-se-' + i).catch(() => {});
  await falla(() => X.entra(URL0, 'entrenador2', 'pilota-verda-22'), 'bloquejat', 'després de 5 intents, bloquejat 10 minuts (fins i tot amb la bona)');
  await falla(() => X.entra(URL0, 'noexisteix', 'res-de-res'), 'contrasenya', 'un usuari que no existeix diu el mateix que una contrasenya dolenta');
  const s1 = await X.peticio(URL0, '/sal', { cos: { login: 'noexisteix' } }), s2 = await X.peticio(URL0, '/sal', { cos: { login: 'noexisteix' } });
  ok(s1.sal === s2.sal && s1.sal.length > 10, 'i la sal falsa és sempre la mateixa (no es pot saber qui existeix)');
  // usuari retirat a mig partit
  const E3 = ENT[3];
  await X.desaUsuari(SA, { id: E3.S.id, login: 'entrenador3', nom: 'Entrenador 3', rol: 'entrenador', ambits: ['eq006', 'eq007'], actiu: false });
  await falla(() => sinc(E3), 'usuari-desactivat', 'entrenador desactivat: el servidor ja no li respon');
  // treure un equip a un entrenador: les dades d'aquell equip marxen del seu mòbil
  await X.desaUsuari(SA, { id: ENT[4].S.id, login: 'entrenador4', nom: 'Entrenador 4', rol: 'entrenador', ambits: ['eq008'] });
  await sinc(ENT[4]);
  ok(ENT[4].C.equips.length === 1 && ENT[4].C.equips[0].id === 'eq008', 'equip tret a l\'entrenador: desapareix del seu mòbil');

  // ================================================================ 6. registres massa grans
  console.log('\n# 6. Un registre massa gran (més de 2 MB xifrat)');
  const E2 = ENT[2];
  await X.desaUsuari(SA, { id: E2.S.id, login: 'entrenador2', nom: 'Entrenador 2', rol: 'entrenador', ambits: ['eq004', 'eq005'], contrasenya: 'pilota-verda-22' });
  E2.S = await X.entra(URL0, 'entrenador2', 'pilota-verda-22'); const GRANS = []; E2.m = X.motor({ S: () => E2.S, club: () => E2.C, nouEquip, massaGran: l => GRANS.push(...l) });
  await sinc(E2);
  const tg = E2.C.equips[0];
  tg.events[0].nota = 'x'.repeat(1.7e6);            // un registre enorme
  tg.events[1].nota = 'canvi petit després del gran';
  let r6 = null; try { r6 = await sinc(E2); } catch (e) { r6 = e; }
  await sinc(A);
  const at = A.C.equips.find(t => t.id === tg.id);
  ok(at.events[1].nota === 'canvi petit després del gran', 'el registre gran no bloqueja els altres canvis' + (r6 instanceof Error ? ' (error: ' + (r6.codi || r6.message) + ')' : ''));
  ok(GRANS.some(x => x.c === `ev:${tg.id}:${tg.events[0].id}`), "i l'app en sap el nom per avisar-ne (" + GRANS.map(x => x.c) + ')');
  ok(!(r6 instanceof Error), 'la sincronització no dona error');
  tg.events[0].nota = 'normal';
  try { await sinc(E2); } catch (e) { /* res */ }
  await sinc(A);
  ok(A.C.equips.find(t => t.id === tg.id).events[0].nota === 'normal', 'quan torna a ser normal, puja');

  // ================================================================ 7. còpies de seguretat del club gran
  console.log('\n# 7. Còpia i restauració del club gran');
  await calma([A, B]);
  const idC = (await temps('fer la còpia', () => X.fesCopia(SA))).id;
  const llista = await X.copies(SA);
  const c0 = llista.find(c => c.id === idC);
  ok(c0 && c0.mida > 1.5e6, `còpia feta (${(c0.mida / 1e6).toFixed(1)} MB, en trossos)`);
  const eAbans = estat(A);
  A.C.equips[3].jugadors.splice(0, 5); A.C.club.nom = 'Nom equivocat';
  await sinc(A);
  await temps('restaurar', () => X.restauraCopia(SA, { id: idC }));
  const N = dev(await X.entra(URL0, 'tresorer', 'tresoreria-2026'), buit(), 'nou');
  await sinc(N);
  const dN = difs(eAbans, estat(N));
  ok(!dN.length, 'un aparell nou baixa el club tal com era a la còpia' + (dN.length ? ` (${dN.length}: ${dN.slice(0, 4)})` : ''));
  await sinc(A);
  ok(A.C.club.nom === 'C.E. Estrès' && A.C.equips[3].jugadors.length === NJ, 'i l\'aparell que havia fet el canvi també torna enrere');

  // ================================================================ 8. places d'inscripció: moltes famílies alhora
  console.log('\n# 8. 18 famílies s\'inscriuen alhora a un campus de 5 places');
  const par = await X.parellInscripcio();
  await X.obreCampanya(SA, 'campusx', true, { tipus: 'campus', nom: 'Campus', opcions: [{ id: 's1', nom: 'Setmana 1', places: 5 }] });
  const res = await Promise.all(Array.from({ length: 18 }, (_, i) => X.enviaInscripcio(URL0, 'campusx', par.pub, { tipus: 'campus', jugador: { nom: 'Infant ' + i }, opcions: ['s1'] }, ['s1']).catch(e => e)));
  const errs = res.filter(r => r instanceof Error);
  ok(!errs.length, 'cap inscripció perduda' + (errs.length ? ` (${errs.length}: ${errs[0].codi})` : ''));
  const espera = res.filter(r => !(r instanceof Error) && r.espera && r.espera.includes('s1')).length;
  ok(espera === 13, `exactament 5 places i 13 a la llista d'espera (${18 - espera - errs.length} dins, ${espera} en espera)`);
  ok((await X.inscripcions(SA)).filter(x => x.campanya === 'campusx').length === 18, 'la junta les rep totes');
  await falla(() => X.enviaInscripcio(URL0, 'campusx', par.pub, { jugador: { nom: 'Massa' } }, ['s1']).then(() => Promise.all([0, 1, 2].map(() => X.enviaInscripcio(URL0, 'campusx', par.pub, { jugador: { nom: 'Massa' } }, ['s1'])))), 'massa-intents', 'més de 20 inscripcions per hora des de la mateixa adreça: aturades');
} catch (e) {
  mal++; console.log('FALLA (excepció):', e && (e.stack || e.message || e));
} finally { tancaServidor(W, DIR); }
console.log(mal ? `\n${mal} proves han fallat` : '\nTot correcte');
process.exit(mal ? 1 : 0);
