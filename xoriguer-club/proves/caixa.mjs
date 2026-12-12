// node proves/caixa.mjs · les còpies xifrades (js/caixa.js) i la caixa amb un localStorage de mentida
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const mem = {};
globalThis.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
Object.defineProperty(globalThis.localStorage, 'keys', { value: () => Object.keys(mem) });
const C = require('../js/caixa.js');
let n = 0, mal = 0;
const ok = (c, t) => { n++; if (!c) { mal++; console.log('MAL', t); } };
const dades = { club: { nom: 'Club Prova' }, socis: [{ id: 'a1b2', nom: 'Anna', salut: 'Al·lèrgia' }] };
const copia = await C.xifraCopia('secret123', dades, { app: 'xoriguer-club', versio: '1.1.0' });
const j = JSON.parse(copia);
ok(C.esCopiaXifrada(j), 'és còpia xifrada');
ok(!copia.includes('Anna') && !copia.includes('Al·lèrgia'), 'la còpia no porta res llegible');
ok((await C.llegeixCopia('secret123', j)).socis[0].nom === 'Anna', 'es llegeix amb la contrasenya');
ok((await C.llegeixCopia('dolenta', j)) === null, 'amb una altra contrasenya, no');
// B7: una còpia que demana massa voltes (o massa poques) no es prova
const t0 = Date.now();
ok((await C.llegeixCopia('secret123', { ...j, it: 1e12 })) === null && (await C.llegeixCopia('secret123', { ...j, it: 5 })) === null && Date.now() - t0 < 3000, 'voltes fora de [100.000, 2.000.000]: no (B7)');
// la caixa (sense IndexedDB: clau de l'aparell a localStorage)
ok(await C.obre(), 'obre la caixa nova');
await C.desa('', dades);
ok(mem['xoriguer-club'].startsWith('X1.') && !mem['xoriguer-club'].includes('Anna'), 'les dades es desen xifrades');
ok((await C.llegeix()).socis[0].nom === 'Anna', 'es tornen a llegir');
await C.desa('sessio', { url: 'https://x' });
const infoVella = mem['xoriguer-club-clau'], dadesVelles = mem['xoriguer-club'];
await C.posaContrasenya('clau-llarga');
ok(C.ambContrasenya(), 'amb contrasenya');
ok(mem['xoriguer-club'] !== dadesVelles && (await C.llegeix('sessio')).url === 'https://x', 'posar contrasenya ho torna a xifrar tot (B7)');
mem['xoriguer-club-clau-prova'] = mem['xoriguer-club-clau'];
mem['xoriguer-club-clau'] = infoVella;
let vella = null; try { await C.obre(); vella = await C.llegeix(); } catch (e) { vella = 'no'; }
ok(vella === 'no', 'la clau d\'abans (la de l\'aparell) ja no obre les dades (B7)');
mem['xoriguer-club-clau'] = mem['xoriguer-club-clau-prova']; delete mem['xoriguer-club-clau-prova'];
ok(!(await C.obre('no-ho-es')), 'contrasenya dolenta: no obre');
ok(await C.obre('clau-llarga'), 'contrasenya bona: obre');
ok((await C.llegeix()).club.nom === 'Club Prova', 'les dades hi són');
await C.treuContrasenya();
ok(!C.ambContrasenya() && await C.obre(), 'sense contrasenya torna a obrir sola');
mem['xoriguer-club-vell'] = JSON.stringify({ v: 1 });
ok((await C.llegeix('vell')).v === 1, 'les dades d\'abans (sense xifrar) es llegeixen');
console.log(mal ? `${mal} de ${n} proves malament` : `${n} proves, totes bé`);
process.exit(mal ? 1 : 0);
