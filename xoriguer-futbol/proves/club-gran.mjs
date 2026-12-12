// Un club gran inventat per a les proves d'estrès (proves/estres.mjs, proves/estres-navegador.mjs).
const NOMS = ['Biel', 'Pol', 'Arnau', 'Marc', 'Jan', 'Nil', 'Pau', 'Martí', 'Laia', 'Aina', 'Júlia', 'Martina', 'Ona', 'Èric', 'Roc', 'Bruna', 'Txell', 'Gerard', 'Ian', 'Abril', 'Lluc', 'Mia'];
export const foto = n => 'data:image/jpeg;base64,' + Buffer.from(Array.from({ length: n }, (_, i) => (i * 7919 + n) & 255)).toString('base64');
export const nouEquip = tid => ({ id: tid, equip: { nom: '', categoria: '' }, jugadors: [], events: [], quotes: [], directe: null });
export function clubGran(nE, nJ) {
  const C = { club: { nom: 'C.E. Estrès', escut: foto(30000), nif: 'G00000000' }, exercicis: [], sessions: [], equips: [],
    tresoreria: { config: { iban: 'ES0000000000000000000000' }, mandats: {}, remeses: [], campanyes: [], comptes: { pressupost: {}, moviments: [] } } };
  for (let i = 0; i < 60; i++) C.exercicis.push({ id: 'ex' + String(i).padStart(3, '0'), nom: 'Exercici ' + i, desc: 'Descripció '.repeat(20) });
  for (let e = 0; e < nE; e++) {
    const tid = 'eq' + String(e).padStart(3, '0');
    const t = { id: tid, o: e, equip: { nom: 'C.E. Estrès', categoria: 'Equip ' + e }, jugadors: [], events: [], quotes: [], directe: null };
    for (let j = 0; j < nJ; j++) t.jugadors.push({ id: 'j' + tid.slice(2) + String(j).padStart(2, '0'), nom: NOMS[j % NOMS.length] + ' ' + e, dorsal: j + 1,
      telefon: '600' + String(e * 100 + j).padStart(6, '0'), correu: `familia${e}x${j}@exemple.cat`, talles: { samarreta: 'M' }, salut: j % 5 ? '' : 'Al·lèrgia de prova', foto: foto(12000) });
    for (let k = 0; k < 30; k++) t.events.push({ id: 'ev' + tid.slice(2) + String(k).padStart(2, '0'), tipus: k % 3 ? 'entreno' : 'partit', data: '2026-1' + (k % 3) + '-' + String(1 + k % 28).padStart(2, '0'), hora: '18:00', convocats: t.jugadors.slice(0, 12).map(x => x.id), nota: '' });
    for (let q = 0; q < 10; q++) t.quotes.push({ id: 'q' + tid.slice(2) + q, nom: 'Quota ' + q, import: 30, pagat: {} });
    C.equips.push(t);
  }
  return C;
}
