// Recordatori dels trimestres de l'IVA: avís dins de l'app i, a Android, notificacions programades.
// Terminis (model 303/130): 1r → 20 d'abril, 2n → 20 de juliol, 3r → 20 d'octubre, 4t → 30 de gener de l'any següent.
import { T_, iso, dataDia } from './util.js';
import { NATIU, P } from './plataforma.js';

/** Trimestre q (0..3) de l'any y → {desde, fins, limit} (Date) */
export function trimestre(y, q) {
  const desde = new Date(y, q * 3, 1); const fins = new Date(y, q * 3 + 3, 0);
  const limit = q === 3 ? new Date(y + 1, 0, 30) : new Date(y, q * 3 + 3, 20);
  return { y, q, desde, fins, limit };
}
/** Terminis que vénen (a partir d'avui), en ordre. */
export function properes(avui = new Date(), n = 4) {
  const out = []; let y = avui.getFullYear() - 1; let q = 3;
  while (out.length < n) {
    const t = trimestre(y, q);
    const fi = new Date(t.limit); fi.setHours(23, 59, 59);
    if (fi >= avui) out.push(t);
    q++; if (q > 3) { q = 0; y++; }
  }
  return out;
}
const NOM_T = () => [T_('1r'), T_('2n'), T_('3r'), T_('4t')];

/** Si som a prop d'un termini i aquell trimestre no s'ha enviat, retorna què cal dir. */
export function avisActual(prefs, historial, avui = new Date()) {
  if (prefs.recordatori === false) return null;
  const dies = +prefs.diesAbans || 7;
  const t = properes(avui, 1)[0];
  const falten = Math.ceil((new Date(t.limit.getFullYear(), t.limit.getMonth(), t.limit.getDate()) - new Date(avui.getFullYear(), avui.getMonth(), avui.getDate())) / 864e5);
  if (falten > dies || falten < 0) return null;
  const d = iso(t.desde); const f = iso(t.fins);
  const fet = historial.some((h) => h.desde <= d && h.fins >= f);
  if (fet) return null;
  return {
    text: falten === 0 ? T_('Avui és l\'últim dia per presentar el {n} trimestre de {a}. Has enviat les factures al gestor?', { n: NOM_T()[t.q], a: t.y })
      : T_('Falten {d} dies per al termini del {n} trimestre de {a} ({l}). Encara no n\'has enviat les factures.', { d: falten, n: NOM_T()[t.q], a: t.y, l: dataDia(t.limit) }),
    desde: d, fins: f,
  };
}

/** Android: programa les notificacions dels 4 terminis següents (a les 9 del matí, uns dies abans). */
export async function programa(prefs) {
  if (!NATIU || !P.LocalNotifications) return;
  const LN = P.LocalNotifications;
  try {
    const pend = await LN.getPending();
    const meves = (pend.notifications || []).filter((n) => n.id >= 9100 && n.id < 9200);
    if (meves.length) await LN.cancel({ notifications: meves.map((n) => ({ id: n.id })) });
    if (prefs.recordatori === false) return;
    const perm = await LN.checkPermissions();
    if (perm.display !== 'granted' && (await LN.requestPermissions()).display !== 'granted') return;
    const dies = +prefs.diesAbans || 7; const ara = new Date();
    const notis = properes(ara, 4).map((t, i) => {
      const at = new Date(t.limit); at.setDate(at.getDate() - dies); at.setHours(9, 0, 0, 0);
      return { id: 9100 + i, title: T_('Factures del {n} trimestre', { n: NOM_T()[t.q] }), body: T_('Toca enviar les factures al gestor abans del {l}.', { l: dataDia(t.limit) }), schedule: { at, allowWhileIdle: true }, extra: { desde: iso(t.desde), fins: iso(t.fins) } };
    }).filter((n) => n.schedule.at > ara);
    if (notis.length) await LN.schedule({ notifications: notis });
  } catch (e) { console.warn('recordatori', e); }
}
