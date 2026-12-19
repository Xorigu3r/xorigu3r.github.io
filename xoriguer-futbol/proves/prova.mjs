// Proves de la lògica de Xoriguer Futbol:  node proves/prova.mjs
import { createRequire } from 'module';
const F = createRequire(import.meta.url)('../js/partit.js');
let mal = 0;
const ok = (c, t) => { if (!c) { mal++; console.log('FALLA:', t); } else console.log('ok  ', t); };
const MIN = 60000;

// futbol 7 amb 10 convocats, 2 parts de 25'
const conv = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];
let p = F.nouPartit({ parts: 2, minutsPart: 25 });
let t = 0;
conv.slice(0, 7).forEach(id => F.entra(p, id, t));
F.engega(p, t);
t += 10 * MIN;
ok(Math.round(F.minutsDe(p, 'a', t) / MIN) === 10, 'minuts: 10 minuts al camp mentre corre el rellotge');
ok(F.minutsDe(p, 'h', t) === 0, 'minuts: la banqueta no suma');
ok(F.minutJoc(p, t) === 11, 'minut de joc: 11');
F.para(p, t); t += 5 * MIN;
ok(Math.round(F.minutsDe(p, 'a', t) / MIN) === 10, 'minuts: amb el rellotge parat no suma');
F.engega(p, t);
// suggeriments: surten els que porten més, entren els de la banqueta
const s = F.suggeriments(p, conv, t, 3, 'a');
ok(s.length === 3 && s.every(x => ['h', 'i', 'j'].includes(x.dins)) && !s.some(x => x.fora === 'a'), 'suggeriments: entren h, i, j i el porter no surt');
F.canvi(p, 'b', 'h', t);
ok(p.camp.includes('h') && !p.camp.includes('b') && p.canvis.length === 1, 'canvi: b surt i h entra');
F.gol(p, t, { qui: 'c', assist: 'd' }); F.gol(p, t, { rival: true });
ok(F.marcador(p).join('-') === '1-1', 'marcador 1-1');
t += 15 * MIN;
F.seguentPart(p, t);
ok(p.part === 2 && p.temps === 0 && !F.enMarxa(p), 'segona part, rellotge a zero i parat');
F.engega(p, t); t += 25 * MIN; F.seguentPart(p, t);
ok(p.acabat, 'partit acabat');
const tot = conv.reduce((s, id) => s + (p.minuts[id] || 0), 0);
ok(Math.round(tot / MIN) === 7 * 50, 'minuts totals = 7 jugadors × 50 minuts (' + Math.round(tot / MIN) + ')');

// temporada
const jug = conv.map(id => ({ id }));
const E = F.estadistiques(jug, [
  { tipus: 'partit', convocats: conv, partit: p },
  { tipus: 'entreno', assistencia: { a: 'si', b: 'no', c: 'si' } },
]);
ok(E.c.gols === 1 && E.d.assist === 1, 'estadístiques: gol i assistència');
ok(E.a.jugats === 1 && E.i.jugats === 0, 'estadístiques: partits jugats');
ok(E.a.entrenos === 1 && E.b.entrenosVinc === 0, 'estadístiques: entrenaments');
ok(Math.round(E.a.minuts / E.a.possibles * 100) === 100, 'estadístiques: el porter ha jugat el 100%');

// pla de rotació: futbol 7, 11 convocats (porter fix), 2 parts de 25 minuts, 3 blocs per part
{
  const ids = ['por', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];
  const pla = F.planRotacio({ ids, porter: 'por', alCamp: 7, parts: 2, minutsPart: 25, blocsPart: 3, campActual: ['por', 'a', 'b', 'c', 'd', 'e', 'f'] });
  ok(pla.length === 6 && pla.every(b => b.camp.length === 7 && b.camp.includes('por')), 'pla: 6 blocs de 7 jugadors amb el porter');
  ok(['a', 'b', 'c', 'd', 'e', 'f'].every(id => pla[0].camp.includes(id)), 'pla: el primer bloc respecta l\'onze triat');
  const m = F.minutsPla(pla);
  const mins = ids.filter(id => id !== 'por').map(id => m[id] / MIN);
  ok(Math.max(...mins) - Math.min(...mins) <= 50 / 6 + 0.01, 'pla: com a molt un bloc de diferència (' + mins.map(x => x.toFixed(1)).join(' ') + ')');
  ok(Math.round(m.por / MIN) === 50, 'pla: el porter juga els 50 minuts');
  // durant el partit: blocActual i canvisPla
  const q = F.nouPartit({ parts: 2, minutsPart: 25 });
  pla[0].camp.forEach(id => F.entra(q, id, 0));
  F.engega(q, 0);
  const t9 = 9 * MIN;
  const b = F.blocActual(pla, q, t9);
  ok(b === pla[1], 'pla: al minut 9 toca el segon bloc');
  const cv = F.canvisPla(q, b);
  ok(cv.length === 4 && cv.every(x => !pla[1].camp.includes(x.fora) && pla[1].camp.includes(x.dins)), 'pla: 4 canvis per passar al segon bloc');
  // refer des d'ara amb els minuts reals: el bloc en joc es manté
  const m0 = Object.fromEntries(ids.map(id => [id, F.minutsDe(q, id, t9)]));
  const nou = F.planRotacio({ ids, porter: 'por', alCamp: 7, parts: 2, minutsPart: 25, blocsPart: 3, minuts0: m0, desDe: { part: 1, ms: t9 }, campActual: q.camp });
  ok(nou.length === 5 && nou[0].camp.join() === q.camp.join() && Math.round(nou[0].jugat / MIN * 10) / 10 === 7.7, 'pla refet: 5 blocs i el d\'ara es manté (7,7 min)');
  const m2 = F.minutsPla(nou, m0);
  ok(Math.round(Object.values(m2).reduce((s, x) => s + x, 0) / MIN) === 7 * 50, 'pla refet: suma 7 × 50 minuts');
}

// posicions
{
  const pl = F.places(6);
  ok(pl.DEF === 2 && pl.MIG === 3 && pl.DAV === 1, 'posicions: futbol 7 = 2 defenses, 3 migs, 1 davanter');
  const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
  const fix = F.assignaPosicions(ids, { pref: { a: 'DAV', b: 'DAV', c: 'DEF' } });
  ok(fix.a === 'DAV' && fix.b !== 'DAV' && fix.c === 'DEF', 'posicions: sense rotar, la posició habitual si hi ha lloc');
  const rot = F.assignaPosicions(ids, { rota: true, comptes: { a: { DEF: 10 * MIN, MIG: 10 * MIN } } });
  ok(rot.a === 'DAV', 'posicions: rotant, «a» va on no ha jugat mai (davant)');
  const ques = F.assignaPosicions(ids, { previ: { a: 'MIG', b: 'DEF' }, rota: true, comptes: { a: { MIG: 99 * MIN } } });
  ok(ques.a === 'MIG' && ques.b === 'DEF', 'posicions: qui continua es queda on era');
  // al llarg de 10 partits, cadascú passa per totes les posicions
  const comptes = {};
  for (let k = 0; k < 10; k++) {
    const pos = F.assignaPosicions(ids, { rota: true, comptes });
    for (const id of ids) { comptes[id] = comptes[id] || {}; comptes[id][pos[id]] = (comptes[id][pos[id]] || 0) + 50 * MIN; }
  }
  ok(ids.every(id => ['DEF', 'MIG', 'DAV'].every(t => comptes[id][t] > 0)), 'posicions: en 10 partits tothom ha jugat a tot arreu');
  // el pla porta posicions i dins la part qui continua no es mou
  const tots = ['por', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];
  const pla = F.planRotacio({ ids: tots, porter: 'por', alCamp: 7, parts: 2, minutsPart: 25, blocsPart: 3, posicions: { rota: true } });
  ok(pla.every(b => b.pos.por === 'POR' && b.camp.every(id => b.pos[id])), 'pla: cada bloc diu on juga cadascú');
  ok(pla.slice(1, 3).every((b, i) => b.camp.filter(id => pla[i].camp.includes(id)).every(id => b.pos[id] === pla[i].pos[id])), 'pla: dins la part, qui continua es queda al seu lloc');
  // minuts per posició al partit
  const q = F.nouPartit({ parts: 2, minutsPart: 25 });
  ['a', 'b'].forEach(id => F.entra(q, id, 0));
  q.posActual = { a: 'DEF', b: 'DAV' };
  F.engega(q, 0); F.para(q, 10 * MIN);
  q.posActual = { a: 'DAV', b: 'DEF' };
  F.engega(q, 10 * MIN); F.para(q, 15 * MIN);
  ok(q.posMs.a.DEF === 10 * MIN && q.posMs.a.DAV === 5 * MIN, 'partit: minuts per posició');
  const E2 = F.estadistiques([{ id: 'a' }], [{ tipus: 'partit', convocats: ['a'], partit: q }]);
  ok(E2.a.pos.DEF === 10 * MIN, 'estadístiques: minuts per posició');
}

// targetes
{
  const q = F.nouPartit({ parts: 2, minutsPart: 25 });
  ['a', 'b', 'c'].forEach(id => F.entra(q, id, 0));
  F.engega(q, 0);
  ok(F.targeta(q, 3 * MIN, 'a', 'groga') === false && q.camp.includes('a'), 'targeta: una groga no expulsa');
  ok(F.targeta(q, 9 * MIN, 'a', 'groga') === true && !q.camp.includes('a') && q.expulsats.includes('a'), 'targeta: la segona groga expulsa');
  F.targeta(q, 12 * MIN, 'b', 'vermella');
  ok(!q.camp.includes('b'), 'targeta: la vermella expulsa');
  const E3 = F.estadistiques([{ id: 'a' }, { id: 'b' }], [{ tipus: 'partit', convocats: ['a', 'b'], partit: q }]);
  ok(E3.a.grogues === 2 && E3.a.vermelles === 1 && E3.b.vermelles === 1, 'estadístiques: targetes');
}

// 2.13: l'app Entrenador fa servir entrenador/index.html, fet amb eines/fes_entrenador.py a partir d'index.html
{
  const fs = await import('node:fs');
  const arrel = new URL('../', import.meta.url);
  const ix = fs.readFileSync(new URL('index.html', arrel), 'utf8'), en = fs.readFileSync(new URL('entrenador/index.html', arrel), 'utf8');
  const net = s => s.replace(/\r/g, '').replace(/<!-- Generat[^>]*-->\n/, '').replace(' data-mode="entrenador"', '').replace('<base href="../">\n', '')
    .replace(/<title>[^<]*<\/title>/, '').replace('entrenador/manifest.json', 'manifest.json').replace(/icons\/(entrenador-192|icon-192|apple-touch-icon)\.png/g, 'X')
    .replace(/web-app-title" content="(Futbol|Entrenador)"/, '');
  ok(net(ix) === net(en), 'entrenador/index.html al dia amb index.html (si no: python eines/fes_entrenador.py)');
  ok(en.includes('data-mode="entrenador"') && en.includes('<base href="../">'), 'entrenador/index.html: mode entrenador i camins de la carpeta de dalt');
}

console.log(mal ? `\n${mal} proves fallades` : '\nTot correcte');
process.exit(mal ? 1 : 0);
