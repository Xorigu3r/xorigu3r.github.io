// Judici de les jugades a partir de la puntuació de cada posició. an[k] = { p: punts vistos des de les blanques, b: millor jugada }
// de la posició després de k jugades.
export const GREU = 3, ERROR = 2, IMPRECISA = 1;
/** Probabilitat de guanyar de les blanques (0..1). A les dames, un peó pesa més que als escacs. */
export const opcions = (p, joc) => 1 / (1 + Math.exp(-p * (joc === 'dames' ? .0065 : .00368)));
/** Per a cada jugada: 0 bona, 1 imprecisió, 2 error, 3 error greu. `primer`: qui mou primer (1 / -1). */
export function judica(an, ids, joc, primer) {
  return ids.map((id, i) => {
    if (!an[i] || !an[i + 1] || an[i].b === id) return 0;
    const g = i % 2 ? -primer : primer, d = (opcions(an[i].p, joc) - opcions(an[i + 1].p, joc)) * g;
    return d >= .27 ? GREU : d >= .15 ? ERROR : d >= .08 ? IMPRECISA : 0;
  });
}
export function resum(j, primer) { const r = { 1: [0, 0, 0, 0], '-1': [0, 0, 0, 0] }; j.forEach((x, i) => r[i % 2 ? -primer : primer][x]++); return r; }
