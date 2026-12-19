// Estat compartit de l'app.
export const S = {
  ll: null,            // llibre obert
  calc: null,          // Calculadora
  doc: null,           // {id, nom, tipus, cami, handle, modificat}
  sel: { r: 0, c: 0, r1: 0, c1: 0, r2: 0, c2: 0 },
  z: 1,                // zoom
  ed: null,            // edició en curs
  hist: [], refer: [], // desfer / refer
  clip: null,          // porta-retalls intern
};
export const full = () => S.ll.fulls[S.ll.actiu];
