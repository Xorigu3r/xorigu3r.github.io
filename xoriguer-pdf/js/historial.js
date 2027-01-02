// Desfer / refer: cada canvi guarda una instantània {bytes, anots}. Els bytes només canvien amb les operacions de pàgina.
import { E, emet } from './estat.js';
import { $ } from './util.js';

const MAX = 60;
let recarrega = async () => {};
export function posaRecarrega(fn) { recarrega = fn; }

const copia = (a) => JSON.parse(JSON.stringify(a));
const foto = () => ({ bytes: E.doc.bytes, anots: copia(E.anots) });

export function guarda() {
  if (!E.doc) return;
  E.historial.push(foto());
  if (E.historial.length > MAX) E.historial.shift();
  E.refer = [];
  modificat();
}
export function modificat(v = true) {
  if (!E.doc) return;
  E.doc.modificat = v;
  botons();
  emet('modificat', v);
}
export function botons() {
  $('b-desfes').disabled = !E.historial.length;
  $('b-refes').disabled = !E.refer.length;
}
export function buida() { E.historial = []; E.refer = []; botons(); }

async function restaura(s) {
  const canviBytes = s.bytes !== E.doc.bytes;
  E.anots = s.anots;
  E.seleccio = null;
  if (canviBytes) await recarrega(s.bytes);
  modificat();
  emet('anots');
}
export async function desfes() {
  const s = E.historial.pop(); if (!s) return;
  E.refer.push(foto());
  await restaura(s);
}
export async function refes() {
  const s = E.refer.pop(); if (!s) return;
  E.historial.push(foto());
  await restaura(s);
}
