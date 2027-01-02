// Mats forçats per força bruta (problemes d'escacs): exacte, sense valoracions.
/** La jugada `m` força el mat en `n` jugades o menys? */
export function forca(j, m, n) {
  if (!j.fes(m)) return false;
  const r = j.legals(); let ok;
  if (!r.length) ok = j.escac(); else if (n <= 1) ok = false;
  else ok = r.every((x) => { j.fes(x); const b = hiHaMat(j, n - 1); j.desfes(); return b; });
  j.desfes(); return ok;
}
export const hiHaMat = (j, n) => j.genera().some((m) => forca(j, m, n));
/** Totes les primeres jugades que fan mat en `n` o menys. */
export const mats = (j, n) => j.legals().filter((m) => forca(j, m, n));
/** Resposta que més aguanta (el mat no ha de ser més curt si es pot evitar). */
export function defensa(j, n) { const l = j.legals(); return l.find((m) => { j.fes(m); const b = n > 1 && hiHaMat(j, n - 1); j.desfes(); return !b; }) ?? l[0]; }
