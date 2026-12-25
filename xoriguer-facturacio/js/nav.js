// Navegació entre vistes (Inici, Documents, Clients, Productes, Emissors i l'editor).
const pintors = {};
let actual = 'inici';
let guarda = null;
/** Registra la funció que pinta una vista quan s'hi entra o quan canvien les dades. */
export const registra = (nom, fn) => { pintors[nom] = fn; };
/** fn() → Promise<boolean>: es crida abans de sortir de l'editor (per no perdre canvis). */
export const posaGuarda = (fn) => { guarda = fn; };
export const vistaActual = () => actual;

export async function vista(nom, { desplaca = true, forca = false } = {}) {
  if (actual === 'editor' && nom !== 'editor' && guarda && !forca && !(await guarda())) return false;
  actual = nom;
  document.querySelectorAll('.vista').forEach((v) => { v.hidden = v.id !== 'v-' + nom; });
  document.querySelectorAll('#navegacio [data-v]').forEach((b) => b.classList.toggle('activa', b.dataset.v === (nom === 'editor' ? 'docs' : nom)));
  document.body.classList.toggle('editant', nom === 'editor');
  if (nom !== 'editor') pintors[nom]?.();
  if (desplaca) window.scrollTo({ top: 0 });
  return true;
}
/** Torna a pintar la vista visible (després d'un canvi de dades). */
export const refresca = () => { if (actual !== 'editor') pintors[actual]?.(); };
export function lliga() {
  document.querySelectorAll('#navegacio [data-v]').forEach((b) => { b.onclick = () => vista(b.dataset.v); });
}
