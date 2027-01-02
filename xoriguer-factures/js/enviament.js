// Enviament al gestor: com es reparteixen els fitxers (PDF solts o ZIP), el text del correu i l'enviament.
import { T_, esc, euros, dataDia, mida, iso, deIso, uid, llegeix, desa } from './util.js';
import { creaZip } from './zip.js';
import { excel, csv } from './resum.js';
import { nomFinal } from './cerca.js';

const MB = 1024 * 1024;

// ---------- període ----------
const NOMS_MES = {
  ca: ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre'],
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
/** Text del període: «octubre de 2026», «3r trimestre de 2026», «2026» o «del 01/10/2026 al 15/11/2026». */
export function textPeriode(desde, fins) {
  const l = window.I18N?.llengua || 'ca';
  const a = deIso(desde); const b = deIso(fins);
  const darrerDia = (y, m) => new Date(y, m + 1, 0).getDate();
  const iniciMes = a.getDate() === 1; const fiMes = b.getDate() === darrerDia(b.getFullYear(), b.getMonth());
  if (iniciMes && fiMes && a.getFullYear() === b.getFullYear()) {
    const y = a.getFullYear(); const ma = a.getMonth(); const mb = b.getMonth();
    if (ma === mb) {
      const nm = NOMS_MES[l]?.[ma] || NOMS_MES.ca[ma];
      return l === 'en' || l === 'fr' ? `${nm} ${y}` : `${nm} de ${y}`;
    }
    if (ma === 0 && mb === 11) return String(y);
    if (ma % 3 === 0 && mb === ma + 2) return T_('{n} trimestre de {a}', { n: [T_('1r'), T_('2n'), T_('3r'), T_('4t')][ma / 3], a: y });
  }
  return T_('del {a} al {b}', { a: dataDia(a), b: dataDia(b) });
}
/** Etiqueta curta per a noms de fitxer: 2026-10, 2026-T3, 2026, 2026-10-01_2026-11-15 */
export function etiquetaPeriode(desde, fins) {
  const a = deIso(desde); const b = deIso(fins);
  const fiMes = b.getDate() === new Date(b.getFullYear(), b.getMonth() + 1, 0).getDate();
  if (a.getDate() === 1 && fiMes && a.getFullYear() === b.getFullYear()) {
    if (a.getMonth() === b.getMonth()) return iso(a).slice(0, 7);
    if (a.getMonth() === 0 && b.getMonth() === 11) return String(a.getFullYear());
    if (a.getMonth() % 3 === 0 && b.getMonth() === a.getMonth() + 2) return `${a.getFullYear()}-T${a.getMonth() / 3 + 1}`;
  }
  return `${desde}_${fins}`;
}

// ---------- plantilla ----------
export const plantillaDefecte = () => ({
  assumpte: T_('Factures · {periode}'),
  cos: T_("Hola {gestor},\n\nT'envio les factures del període {periode}: {nombre} factures, total {total}.\n\n{llista}\n\nGràcies,\n{nom}"),
});
export const VARIABLES = ['{periode}', '{nombre}', '{total}', '{llista}', '{gestor}', '{nom}', '{data}'];

export function omple(text, v) {
  return String(text).replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));
}
export function variables(factures, { desde, fins, prefs, compte }) {
  const total = factures.reduce((s, f) => s + (+f.camps?.total || 0), 0);
  const llista = factures.map((f) => {
    const c = f.camps || {};
    return '• ' + [c.data ? dataDia(c.data) : '', c.emissor, c.numero, c.total != null ? euros(c.total) : ''].filter(Boolean).join(' · ');
  }).join('\n');
  return {
    periode: textPeriode(desde, fins), nombre: String(factures.length), total: euros(total), llista,
    gestor: (prefs.gestorNom || '').trim() || T_('gestor'), nom: (prefs.nomPropi || compte?.nom || '').trim(), data: dataDia(new Date()),
  };
}
const aHtml = (text) => `<div style="font-family:Segoe UI,Arial,sans-serif;font-size:14px;line-height:1.5">${esc(text).replace(/\n/g, '<br>')}</div>`;

// ---------- paquets ----------
/**
 * Decideix com s'envia: PDF solts si no passen del llindar; si no, ZIP; i si el ZIP no cap en un correu, diversos correus.
 * → {mode: 'pdf'|'zip', correus: [{fitxers: [{nom, tipus, dades}], mida}], resum}
 */
export async function prepara(factures, { desde, fins, prefs }) {
  const etiqueta = etiquetaPeriode(desde, fins);
  const llindar = (+prefs.llindarZip || 8) * MB;
  const maxCorreu = Math.min(30, Math.max(3, +prefs.maxCorreu || 18)) * MB;
  const pdfs = factures.map((f) => ({ nom: nomFinal(f, prefs.patroNom), tipus: 'application/pdf', dades: f.dades, data: f.camps?.data ? new Date(f.camps.data) : undefined }));
  // noms repetits
  const vistos = new Map();
  for (const p of pdfs) { const k = p.nom.toLowerCase(); const n = (vistos.get(k) || 0) + 1; vistos.set(k, n); if (n > 1) p.nom = p.nom.replace(/\.pdf$/i, ` (${n}).pdf`); }
  for (let i = 0; i < factures.length; i++) factures[i].nomFinal = pdfs[i].nom;

  let resum = null;
  if (prefs.resum === 'xlsx') resum = { nom: `${T_('Resum')}_${etiqueta}.xlsx`, tipus: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', dades: await excel(factures, etiqueta) };
  else if (prefs.resum === 'csv') resum = { nom: `${T_('Resum')}_${etiqueta}.csv`, tipus: 'text/csv', dades: csv(factures) };

  const total = pdfs.reduce((s, p) => s + p.dades.length, 0) + (resum?.dades.length || 0);
  if (total <= Math.min(llindar, maxCorreu) && prefs.sempreZip !== true) {
    return { mode: 'pdf', correus: [{ fitxers: [...pdfs, ...(resum ? [resum] : [])], mida: total }], resum, total };
  }
  // ZIP: grups que càpiguen en un correu (els PDF ja van comprimits: el ZIP gairebé no redueix)
  const grups = []; let g = []; let m = 0;
  for (const p of pdfs) {
    if (g.length && m + p.dades.length > maxCorreu * 0.97) { grups.push(g); g = []; m = 0; }
    g.push(p); m += p.dades.length;
  }
  if (g.length) grups.push(g);
  const nomZip = `${T_('Factures')}_${etiqueta}`;
  const correus = [];
  for (let i = 0; i < grups.length; i++) {
    const zip = await creaZip(grups[i]);
    const sufix = grups.length > 1 ? `_${T_('part')}${i + 1}de${grups.length}` : '';
    const fitxers = [{ nom: `${nomZip}${sufix}.zip`, tipus: 'application/zip', dades: zip }];
    if (i === 0 && resum) fitxers.push(resum);
    correus.push({ fitxers, mida: fitxers.reduce((s, f) => s + f.dades.length, 0) });
  }
  const gran = pdfs.filter((p) => p.dades.length > maxCorreu);
  return { mode: 'zip', correus, resum, total, massaGrans: gran.map((p) => p.nom) };
}

export const descriuPla = (pla) => pla.correus.map((c, i) => ({
  titol: pla.correus.length > 1 ? T_('Correu {n} de {t}', { n: i + 1, t: pla.correus.length }) : T_('Un correu'),
  detall: c.fitxers.map((f) => f.nom).slice(0, 4).join(', ') + (c.fitxers.length > 4 ? ` +${c.fitxers.length - 4}` : ''),
  mida: mida(c.mida), n: c.fitxers.length,
}));

/** Envia tots els correus del pla. progres(frac, text). */
export async function envia(font, pla, { a, cc, assumpte, cos }, progres) {
  const n = pla.correus.length;
  for (let i = 0; i < n; i++) {
    const sub = n > 1 ? `${assumpte} (${i + 1}/${n})` : assumpte;
    const text = n > 1 && i > 0 ? `${T_('Continuació: correu {n} de {t}.', { n: i + 1, t: n })}\n\n${cos}` : cos;
    progres(i / n, T_('Enviant el correu {n} de {t}…', { n: i + 1, t: n }));
    await font.envia({ a, cc, assumpte: sub, html: aHtml(text), fitxers: pla.correus[i].fitxers }, (f) => progres((i + f) / n));
  }
  progres(1, T_('Enviat'));
}

// ---------- historial ----------
export const historial = () => llegeix('historial', []);
export function registra(entrada) {
  const h = historial();
  h.unshift({ id: uid(), t: Date.now(), ...entrada });
  desa('historial', h.slice(0, 200));
}
/** Tot el que ja s'ha enviat: clau ('h:<sha256>' o 'k:<emissor>|<número>') → {t, periode, a} de l'enviament més recent. */
export function enviats() {
  const m = new Map();
  for (const h of historial()) {
    const info = { t: h.t, periode: h.periode, a: h.a };
    for (const k of [...(h.claus || []), ...(h.hashos || []).map((x) => 'h:' + x)]) if (!m.has(k)) m.set(k, info);
  }
  return m;
}
/** Proveïdors d'un enviament: [[nom, nombre], …] de més a menys factures. */
export function perProveidor(factures) {
  const m = new Map();
  for (const f of factures) { const n = (f.camps?.emissor || '—').trim(); m.set(n, (m.get(n) || 0) + 1); }
  return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
/** L'últim enviament (els de prova només en mode de prova). */
export const ultim = (demo = false) => historial().find((h) => !!h.demo === !!demo) || null;
/** Enviaments anteriors que tenen dates en comú amb aquest període. */
export const encavalcats = (desde, fins, demo = false) => historial().filter((h) => !!h.demo === !!demo && h.desde <= fins && h.fins >= desde);
export const adreces = (s) => String(s || '').split(/[,;\s]+/).map((x) => x.trim()).filter((x) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x));
