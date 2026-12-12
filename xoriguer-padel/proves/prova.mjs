// Proves de la lògica de Xoriguer Pàdel:  node proves/prova.mjs
import { createRequire } from 'module';
const P = createRequire(import.meta.url)('../js/torneig.js');
let mal = 0;
const ok = (c, t) => { if (!c) { mal++; console.log('FALLA:', t); } else console.log('ok  ', t); };
const clau = (a, b) => (a < b ? a + '|' + b : b + '|' + a);

// americana: 8 jugadors, 2 pistes -> 7 rondes i cap company repetit
for (const n of [4, 5, 6, 8, 9, 10, 12, 16]) {
  const ids = Array.from({ length: n }, (_, i) => 'j' + i);
  const pistes = Math.floor(n / 4);
  const R = P.americana(ids, { pistes, temps: 6000 });
  const comp = new Map(), desc = new Map(ids.map(i => [i, 0]));
  let valid = true;
  for (const r of R) {
    const vist = new Set();
    for (const p of r.partits) for (const id of [...p.a, ...p.b]) { if (vist.has(id)) valid = false; vist.add(id); }
    r.descansen.forEach(i => { if (vist.has(i)) valid = false; desc.set(i, desc.get(i) + 1); });
    if (vist.size + r.descansen.length !== n) valid = false;
    for (const p of r.partits) for (const eq of [p.a, p.b]) comp.set(clau(...eq), (comp.get(clau(...eq)) || 0) + 1);
  }
  const rep = [...comp.values()].filter(v => v > 1).length;
  const d = [...desc.values()];
  ok(valid, `americana ${n}: cada ronda té tothom un sol cop (${R.length} rondes)`);
  if (n % 4 === 0) ok(rep === 0, `americana ${n}: cap company repetit (${rep})`);
  ok(Math.max(...d) - Math.min(...d) <= 1, `americana ${n}: descansos repartits (${Math.min(...d)}-${Math.max(...d)})`);
}

// lliga de 5 parelles en 2 pistes: 10 partits, cada parella juga 4
const par = [['a', 'b'], ['c', 'd'], ['e', 'f'], ['g', 'h'], ['i', 'j']];
const L = P.lliga(par, { pistes: 2 });
const parts = L.flatMap(r => r.partits);
ok(parts.length === 10, `lliga 5 parelles: 10 partits (${parts.length})`);

// mexicana: 1a ronda per nivell, 2a per classificació
const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const r1 = P.mexicanaRonda(ids, { pistes: 2 }, [], { a: 8, b: 7, c: 6, d: 5, e: 4, f: 3, g: 2, h: 1 });
ok(r1.partits[0].a.join() === 'a,d' && r1.partits[0].b.join() === 'b,c', 'mexicana: 1r i 4t contra 2n i 3r');
r1.partits[0].pa = 10; r1.partits[0].pb = 14; r1.partits[1].pa = 20; r1.partits[1].pb = 4;
const cl = P.classificacio(ids, [r1], 'individual');
ok(cl[0].punts === 20 && cl[0].pg === 1, 'classificació: el primer té 20 punts');
const r2 = P.mexicanaRonda(ids, { pistes: 2 }, [r1]);
ok(r2.partits[0].a.includes(cl[0].id) && r2.partits[0].a.includes(cl[3].id), 'mexicana: 2a ronda segons la classificació');

// nivell
const jug = ['a', 'b', 'c', 'd'].map((id, i) => ({ id, nivellInicial: i < 2 ? 4 : 2 }));
let N = P.calculaNivells(jug, [{ id: 1, data: 1, a: ['a', 'b'], b: ['c', 'd'], fa: 1 }]);
ok(N.jugadors.a.nivell > 4 && N.jugadors.a.nivell - 4 < 0.02, 'nivell: el favorit que guanya puja poc');
N = P.calculaNivells(jug, [{ id: 1, data: 1, a: ['a', 'b'], b: ['c', 'd'], fa: 0 }]);
ok(4 - N.jugadors.a.nivell > 0.1, 'nivell: el favorit que perd baixa molt');
N = P.calculaNivells(jug, [{ id: 1, data: 1, a: ['a', 'b'], b: ['c', 'd'], fa: 13 / 24 }]);
ok(N.jugadors.c.nivell > 2, 'nivell: perdre 11-13 contra uns de més nivell fa pujar');

// marcador
let m = P.nouMarcador({ sets: 3, puntOr: true, superTB: true });
const guanyaJoc = (m, k) => { for (let i = 0; i < 4; i++) m = P.punt(m, k); return m; };
m = P.punt(m, 0); ok(P.textPunts(m, 0) === '15', 'marcador: 15');
m = P.nouMarcador({ sets: 3, puntOr: true });
for (let i = 0; i < 3; i++) { m = P.punt(m, 0); m = P.punt(m, 1); }
ok(P.puntOrEnJoc(m), 'marcador: 40-40 és punt d\'or');
m = P.punt(m, 1); ok(m.jocs[1] === 1, 'marcador: el punt d\'or guanya el joc');
m = P.nouMarcador({ sets: 3, puntOr: false });
for (let i = 0; i < 3; i++) { m = P.punt(m, 0); m = P.punt(m, 1); }
m = P.punt(m, 0); ok(P.textPunts(m, 0) === 'AD', 'marcador: avantatge');
m = P.punt(m, 1); ok(P.textPunts(m, 0) === '40' && P.textPunts(m, 1) === '40', 'marcador: iguals');
m = P.punt(m, 1); m = P.punt(m, 1); ok(m.jocs[1] === 1, 'marcador: joc després d\'avantatge');
// 6-6 i tie-break
m = P.nouMarcador({ sets: 3, puntOr: true });
for (let i = 0; i < 6; i++) { m = guanyaJoc(m, 0); m = guanyaJoc(m, 1); }
ok(m.tb, 'marcador: a 6-6 hi ha tie-break');
for (let i = 0; i < 7; i++) m = P.punt(m, 0);
ok(m.sets.length === 1 && m.sets[0].a === 7 && m.sets[0].b === 6, 'marcador: set 7-6');
// set 2 per a B, després super tie-break
for (let i = 0; i < 6; i++) m = guanyaJoc(m, 1);
ok(P.esSuperTB(m), 'marcador: 1-1 en sets -> super tie-break');
for (let i = 0; i < 9; i++) { m = P.punt(m, 0); m = P.punt(m, 1); }
ok(m.acabat === null, 'marcador: 9-9 al super tie-break continua');
m = P.punt(m, 0); m = P.punt(m, 0);
ok(m.acabat === 0, 'marcador: guanya A 11-9');
ok(P.textResultat(m) === '7-6(0) 0-6 [11-9]', 'marcador: resultat ' + P.textResultat(m));

// 1.2: descansos, parelles equilibrades, resultat a mà, canvi de camp, classificació per partit
let rp = P.repartiment(5, 1, 4);
ok(rp.menys === 4 && rp.partitsMax === 4 && rp.igual.includes(5), `repartiment 5 jugadors 4 rondes: 4 en fan un menys (${JSON.stringify(rp)})`);
rp = P.repartiment(5, 1, 5);
ok(rp.menys === 0, 'repartiment 5 jugadors 5 rondes: tothom igual');
rp = P.repartiment(8, 2, 7);
ok(rp.menys === 0, 'repartiment 8 jugadors 2 pistes: sense descansos');
rp = P.repartiment(10, 2, 7);
ok(rp.menys === 4 && rp.igual.join() === '5,10', `repartiment 10 jugadors 7 rondes (${JSON.stringify(rp)})`);
const eq = P.parellesEquilibrades(['a', 'b', 'c', 'd'], { a: 1600, b: 1400, c: 1000, d: 800 });
ok(eq.length === 3 && eq[0].pa >= 0.5 && eq[0].pa <= eq[1].pa && eq[1].pa <= eq[2].pa, 'parelles equilibrades: ordenades de més a menys igualades');
ok(eq[0].a.concat(eq[0].b).sort().join() === 'a,b,c,d' && [eq[0].a, eq[0].b].some(p => p.includes('a') && p.includes('d')), 'parelles equilibrades: el millor amb el pitjor');
ok(Math.abs(eq[0].pa - 0.5) < 1e-9, 'parelles equilibrades: 1600+800 contra 1400+1000 = 50%');
ok(P.llegeixResultat('6-4 3-6 10-8').guanya === 'a', 'resultat a mà: 6-4 3-6 10-8 guanya A');
ok(P.llegeixResultat('4-6, 2-6').guanya === 'b', 'resultat a mà: 4-6 2-6 guanya B');
ok(P.llegeixResultat('').guanya === null && P.llegeixResultat('6-6').guanya === null, 'resultat a mà: buit o empat sense guanyador');
m = P.nouMarcador({ sets: 3 });
let canvis = 0;
for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const m1 = P.punt(m, 0); if (P.canviCamp(m, m1)) canvis++; m = m1; }
ok(canvis === 2, `canvi de camp: als jocs 1 i 3 (${canvis})`);
m = P.nouMarcador({ sets: 1 });
for (let i = 0; i < 6; i++) { m = guanyaJoc(m, 0); m = guanyaJoc(m, 1); }
canvis = 0;
for (let i = 0; i < 6; i++) { const m1 = P.punt(m, i % 2); if (P.canviCamp(m, m1)) canvis++; m = m1; }
ok(m.tb && canvis === 1, 'canvi de camp: al tie-break, als 6 punts');
ok(P.quePassa(P.nouMarcador(), P.punt(P.nouMarcador(), 0)) === 'punt', 'què passa: punt');
const rondesD = [{ partits: [{ a: ['a', 'b'], b: ['c', 'd'], pa: 10, pb: 14 }], descansen: ['e'] }, { partits: [{ a: ['a', 'e'], b: ['c', 'b'], pa: 12, pb: 12 }], descansen: ['d'] }];
const clT = P.classificacio(['a', 'b', 'c', 'd', 'e'], rondesD, 'individual');
const clP = P.classificacio(['a', 'b', 'c', 'd', 'e'], rondesD, 'individual', null, { perPartit: true });
ok(clT[0].id === 'c' && clP[0].id === 'd' && clP[0].mitjana === 14, 'classificació per partit: d (14 en 1 partit) passa davant');

// 1.3: americana mixta
for (const n of [8, 10, 12]) {
  const ids = Array.from({ length: n }, (_, i) => 'j' + i);
  const grup = Object.fromEntries(ids.map((id, i) => [id, i % 2 ? 'B' : 'A']));
  const pistes = Math.floor(n / 4);
  const R = P.americana(ids, { pistes, rondes: n / 2, grup });
  let mixtes = true, valid = true;
  const comp = new Map();
  for (const r of R) {
    const vist = new Set();
    for (const p of r.partits) for (const eq of [p.a, p.b]) { if (grup[eq[0]] === grup[eq[1]]) mixtes = false; eq.forEach(id => { if (vist.has(id)) valid = false; vist.add(id); }); comp.set(clau(...eq), (comp.get(clau(...eq)) || 0) + 1); }
    const dA = r.descansen.filter(id => grup[id] === 'A').length;
    if (dA * 2 !== r.descansen.length) valid = false;
  }
  ok(R.length === n / 2 && mixtes && valid, `mixta ${n}: totes les parelles són A+B i els descansos, un de cada grup`);
  if (n === 8) ok([...comp.values()].every(v => v === 1), 'mixta 8: cap company repetit');
}
ok(P.americana(['a', 'b', 'c', 'd', 'e', 'f'], { grup: { a: 'A', b: 'A', c: 'A', d: 'A', e: 'B', f: 'B' } }).length === 0, 'mixta: grups desiguals -> no es pot fer');

// rei de la pista: 8 jugadors, 2 pistes
{
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const r1 = P.reiRonda(ids, { pistes: 2, llavor: 5 }, []);
  ok(r1.partits.length === 2, 'rei: primera ronda amb 2 pistes');
  r1.partits[0].pa = 15; r1.partits[0].pb = 9;   // pista 1: guanya a
  r1.partits[1].pa = 7; r1.partits[1].pb = 17;   // pista 2: guanya b
  const r2 = P.reiRonda(ids, { pistes: 2, llavor: 5 }, [r1]);
  const p1 = new Set([...r2.partits[0].a, ...r2.partits[0].b]);
  const esperat1 = [...r1.partits[0].a, ...r1.partits[1].b];
  ok(esperat1.every(id => p1.has(id)), 'rei: a la pista 1 hi van els guanyadors de la 1 i de la 2');
  const parells = r2.partits[0];
  ok(!(r1.partits[0].a.every(id => parells.a.includes(id))), 'rei: els guanyadors de la pista 1 es separen');
  // 9 jugadors: descansos repartits
  const ids9 = [...ids, 'i'];
  const fetes = [];
  for (let k = 0; k < 9; k++) {
    const r = P.reiRonda(ids9, { pistes: 2, llavor: 3 }, fetes);
    r.partits.forEach((p, i) => { p.pa = 10 + i + k % 3; p.pb = 24 - p.pa; });
    fetes.push(r);
  }
  const d = new Map(ids9.map(i => [i, 0])); fetes.forEach(r => r.descansen.forEach(i => d.set(i, d.get(i) + 1)));
  ok(Math.max(...d.values()) - Math.min(...d.values()) <= 1, `rei 9 jugadors: descansos repartits (${[...d.values()].join(',')})`);
  ok(fetes.every(r => r.descansen.length === 1 && r.partits.length === 2), 'rei 9 jugadors: 1 descansa a cada ronda');
}

// fase final
{
  const f = P.faseFinal(['p1', 'p2', 'p3', 'p4', 'p5'], 'individual');
  ok(f.fase === 'final' && f.partits[0].a.join() === 'p1,p4' && f.partits[0].b.join() === 'p2,p3', 'final: 1r i 4t contra 2n i 3r');
  const s = P.faseFinal([['a', 'b'], ['c', 'd'], ['e', 'f'], ['g', 'h']], 'parelles');
  ok(s.fase === 'semis' && s.partits.length === 2, 'parelles: semifinals 1a-4a i 2a-3a');
  s.partits[0].pa = 6; s.partits[0].pb = 3; s.partits[1].pa = 2; s.partits[1].pb = 6;
  const fi = P.finalDeSemis(s);
  ok(fi && fi.partits[0].a.join() === 'a,b' && fi.partits[0].b.join() === 'e,f', 'final: els guanyadors de les semifinals');
  s.partits[1].pa = 6;
  ok(P.finalDeSemis(s) === null, 'final: una semifinal empatada no deixa fer la final');
  const rondesF = [{ partits: [{ a: ['a', 'b'], b: ['c', 'd'], pa: 10, pb: 14 }], descansen: [] }, { fase: 'final', partits: [{ a: ['a', 'b'], b: ['c', 'd'], pa: 30, pb: 0 }], descansen: [] }];
  ok(P.classificacio(['a', 'b', 'c', 'd'], rondesF, 'individual')[0].punts === 14, 'classificació: la final no hi suma');
}

// simulador i estadístiques
{
  const sim = P.simulaPartit(['a', 'b'], ['c', 'd'], { a: 1000, b: 1000, c: 1000, d: 1000 }, { a: 0, b: 20, c: 0, d: 0 });
  ok(Math.abs(sim.pa - 0.5) < 1e-9 && Math.abs(sim.siA.a - 0.08) < 1e-9 && Math.abs(sim.siA.b - 0.05) < 1e-9 && sim.siA.c < 0 && sim.siB.c > 0, 'simulador: +0,08 si és dels 10 primers, +0,05 després');
  const ps = [{ a: ['a', 'b'], b: ['c', 'd'], fa: 1, data: 1 }, { a: ['a', 'c'], b: ['b', 'd'], fa: 1, data: 2 }, { a: ['a', 'd'], b: ['b', 'c'], fa: 0, data: 3 }, { a: ['b', 'a'], b: ['c', 'd'], fa: 0.7, data: 4 }];
  const st = Object.fromEntries(P.estadistiques(['a', 'b', 'c', 'd'], ps).map(x => [x.id, x]));
  ok(st.a.pj === 4 && st.a.pg === 3 && st.a.ratxa === 1 && st.a.millorRatxa === 2, `estadístiques: a 3 de 4, ratxa 1, millor 2 (${JSON.stringify(st.a)})`);
  ok(st.d.ratxa === -4 && st.c.pg === 2, 'estadístiques: ratxes de derrotes');
  const cc = P.caraACara('a', 'b', ps);
  ok(cc.junts.pj === 2 && cc.junts.pg === 2 && cc.contra.pj === 2 && cc.contra.gx === 1 && cc.contra.gy === 1, 'cara a cara: junts 2 de 2, l\'un contra l\'altre 1-1');
}

// americana: no penja l'app (abans 12 jugadors trigaven 10 s i 24 més d'un minut)
for (const [n, c] of [[12, 3], [24, 6]]) {
  const t = Date.now(); const R = P.americana([...Array(n)].map((_, i) => 'v' + i), { pistes: c }); const ms = Date.now() - t;
  ok(R.length === n - 1 && ms < 2500, `americana ${n}: ${R.length} rondes en ${ms} ms`);
}

// ---------------------------------------------------------------- club
{
  ok(P.temporadaDe(new Date(2026, 8, 1), 9) === '2026-27' && P.temporadaDe(new Date(2027, 7, 31), 9) === '2026-27', 'club: temporada de setembre a agost');
  ok(P.temporadaDe(new Date(2026, 11, 12), 1) === '2026', 'club: temporada d\'any natural');
  const js = [
    { id: 'a', soci: { quotes: { '2026-27': { dia: '2026-09-10' } } } },
    { id: 'b', soci: { quotes: { '2026-27': { dia: '2026-09-12', import: 30 } } } },
    { id: 'c', soci: { quotes: {} } },
    { id: 'd', soci: { baixa: '2026-10-01', quotes: {} } },
    { id: 'e' },
  ];
  const q = P.resumQuotes(js, '2026-27', 50);
  ok(q.socis === 3 && q.pagats === 2 && q.pendents === 1 && q.cobrat === 80 && q.pendent === 50 && q.llistaPendents.join() === 'c', 'club: quotes (baixes i no socis no compten; import propi)');
  const set = { id: 's', titol: 'Partida', dia: '2026-12-01', hora: '19:00', setmanal: true, anullats: ['2026-12-22'] };
  ok(P.diesActivitat(set, '2026-12-12', '2026-12-31').join() === '2026-12-15,2026-12-29', 'club: activitat setmanal (dimarts) sense el dia anul·lat');
  ok(P.diesActivitat({ ...set, fins: '2026-12-20' }, '2026-12-12', '2026-12-31').join() === '2026-12-15', 'club: activitat setmanal fins a un dia');
  ok(P.diesActivitat({ id: 'u', dia: '2026-12-20' }, '2026-12-12', '2026-12-31').join() === '2026-12-20', 'club: activitat d\'un dia');
  const pr = P.properes([set, { id: 'u', titol: 'Torneig', dia: '2026-12-13', hora: '10:00' }], new Date(2026, 11, 12), 30, 3);
  ok(pr.map(x => x.dia).join() === '2026-12-13,2026-12-15,2026-12-29', 'club: properes activitats en ordre');
  const as = P.assistencia([{ apuntats: { '2026-12-01': ['a', 'b'], '2026-12-08': ['a'] } }], ['a', 'b', 'c']);
  ok(as.a === 2 && as.b === 1 && as.c === 0, 'club: assistència');
  const c = P.csv([['Nom', 'Telèfon'], ['=SUMA(A1)', 'x;y']]);
  ok(c.includes("'=SUMA(A1)") && c.includes('"x;y"'), 'club: CSV protegit contra fórmules');
  ok(JSON.stringify(P.llegeixCsv(c)) === JSON.stringify([['Nom', 'Telèfon'], ["'=SUMA(A1)", 'x;y']]), 'club: llegeix el CSV');
  const ics = P.icsClub('Club', [set]);
  ok(ics.includes('RRULE:FREQ=WEEKLY') && ics.includes('EXDATE:20261222T190000') && ics.includes('DTSTART:20261201T190000'), 'club: .ics amb repetició setmanal');
}

// ---------------------------------------------------------------- errades de la revisió tècnica (1.4.1)
{
  const q0 = P.resumQuotes([{ id: 'a', soci: { quotes: { t: { import: 0 } } } }, { id: 'b', soci: { quotes: { t: { import: 30 } } } }], 't', 40);
  ok(q0.cobrat === 30, 'quotes: un soci exempt (0 €) no compta com a quota sencera');
  const as = P.assistencia([{ anullats: ['2026-12-08'], apuntats: { '2026-12-01': ['a'], '2026-12-08': ['a'], '2027-01-05': ['a'] } }], ['a'], '2026-12-12');
  ok(as.a === 1, 'assistència: no compta dies anul·lats ni futurs');
  const cs = P.llegeixCsv('"Garcia, Joan, Pere";600\nJo"an;700\nAnna;"6;1"\n');
  ok(JSON.stringify(cs) === JSON.stringify([['Garcia, Joan, Pere', '600'], ['Jo"an', '700'], ['Anna', '6;1']]), 'CSV: comes dins de cometes i cometa al mig d\'un nom');
}

// ---------------------------------------------------------------- auditoria de seguretat (1.4.1)
{
  // .ics: un \r sol, un id o un «fins» amb salts de línia no poden afegir camps nous (ATTACH, URL, VALARM...)
  const ics = P.icsClub('Club\rX-INJ:1', [{ id: 'a\r\nATTACH:https://dolent.example/x', dia: '2026-12-01', hora: '19:00', titol: 'Partida\rURL:https://dolent.example', setmanal: true, fins: '2027-01-01\r\nBEGIN:VALARM', nota: 'n\ro' }]);
  const linies = ics.split('\r\n');
  ok(!linies.some(l => /^(ATTACH|URL|X-INJ|BEGIN:VALARM)/.test(l)) && !/\r(?!\n)|(?<!\r)\n/.test(ics), 'seguretat: el .ics del club no deixa colar línies amb \\r, \\n ni CRLF');
  // CSV: fórmules neutralitzades (ja era a la 1.4.1)
  ok(P.csv([['=HYPERLINK("x")', '+1', '-2', '@SUM(A1)']]).includes("'=HYPERLINK"), 'seguretat: el CSV neutralitza fórmules');
}
// main.js (Electron): app://padel/... no pot servir res de fora de www\ (ni «www2\», que també comença per «www»)
{
  const fs = await import('node:fs'), path = await import('node:path');
  const src = fs.readFileSync(new URL('../empaquetar/escriptori/main.js', import.meta.url), 'utf8');
  const cos = src.match(/protocol\.handle\('app', req => \{([\s\S]*?)\n {2}\}\);/)[1];
  const WWW = path.win32.join('C:\\App\\resources\\app.asar', 'www');
  const serveix = new Function('req', 'path', 'WWW', 'pathToFileURL', 'net', 'Response', cos);
  const prova = u => serveix({ url: u }, path.win32, WWW, f => ({ toString: () => f }), { fetch: f => f }, class { constructor() { this.status = 403; } });
  ok(prova('app://padel/index.html') === path.win32.join(WWW, 'index.html') && prova('app://padel/js/app.js').endsWith('www\\js\\app.js'), 'Electron: serveix els fitxers de www');
  const fora = ['app://padel/..%2Fmain.js', 'app://padel/..%5Cmain.js', 'app://padel/..%2Fwww2%2Fx.js', 'app://padel/..%5Cwww.bak%5Cx.js', 'app://padel/%2E%2E%2F%2E%2E%2Fsecret'];
  ok(fora.every(u => typeof prova(u) === 'object' && prova(u).status === 403), 'Electron: res de fora de www (ni www2 ni www.bak): ' + fora.map(u => typeof prova(u) === 'string' ? prova(u) : 403).join(', '));
}

console.log(mal ? `\n${mal} proves fallades` : '\nTot correcte');
process.exit(mal ? 1 : 0);
