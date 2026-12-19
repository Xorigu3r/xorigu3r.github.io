// Cerca de factures: correus del període → adjunts PDF → anàlisi → repetides i ja enviades.
import { T_, uid, sha256, enParalel, iso, nomNet } from './util.js';
import * as A from './analisi.js';

const esPdf = (a) => /\.pdf$/i.test(a.nom) || /\/pdf$/i.test(a.tipus);
const domini = (adr) => String(adr || '').split('@')[1] || '';
/** Coincideix amb una llista d'adreces o dominis («endesa.es» o «@endesa.es» val per a tot el domini). */
export function aLlista(adr, llista) {
  const a = String(adr || '').toLowerCase(); const d = domini(a);
  return (llista || []).some((x) => { x = String(x).toLowerCase().trim(); if (!x) return false; if (x.includes('@') && !x.startsWith('@')) return x === a; x = x.replace(/^@/, ''); return d === x || d.endsWith('.' + x); });
}

/** Analitza uns bytes de PDF i en fa una «factura» de la llista. */
export async function analitza({ dades, nom, msg = null, origen = 'correu', prefs, camps: campsDonats }) {
  const hash = await sha256(dades);
  const t = await A.textPdf(dades);
  const camps = { ...A.extreu(t.linies, { dataCorreu: msg?.data, nifPropi: prefs.nifPropi, taula: t.taula }), ...(campsDonats || {}) };
  const adr = msg?.de?.adreca || '';
  camps.emissor = camps.emissor || prefs.nomsRemitents?.[adr] || camps.empresa || (msg ? A.nomEmissor(msg.de) : nom.replace(/\.pdf$/i, ''));
  if (!camps.data) camps.data = msg?.data ? new Date(msg.data) : null;
  const confianca = aLlista(adr, prefs.confianca);
  const p = origen === 'correu' ? A.puntua({ assumpte: msg?.assumpte, previ: msg?.previ, nomFitxer: nom, text: t.text, camps, senseText: t.senseText, protegida: t.protegida }, { confianca })
    : { punts: 10, tipus: 'factura', motius: ['manual'] };
  return {
    id: uid(), origen, msg, nom, mida: dades.length, dades, hash,
    pagines: t.pagines, protegida: !!t.protegida, senseText: !!t.senseText, malmes: !!t.malmes,
    punts: p.punts, tipus: p.tipus, motius: p.motius, camps, sel: p.tipus === 'factura', confianca,
  };
}

/**
 * Ajunta les fonts de diversos comptes en una de sola, perquè la cerca els miri tots de cop.
 * fonts: [{compte: {id, correu}, font}]. Cada correu porta msg.compte (l'adreça del compte on és).
 * Si un compte falla (p. ex. la sessió ha caducat) els altres continuen: l'error queda a .errorsComptes.
 */
export function combina(fonts) {
  const de = new Map(); // id del correu → font
  const errorsComptes = [];
  const recull = async (fn, llancaSiTots) => {
    const out = []; const errs = [];
    await Promise.all(fonts.map(async ({ compte, font }) => {
      try {
        for (const m of await fn(font)) { m.compte = compte.correu || ''; de.set(m.id, font); out.push(m); }
      } catch (e) { errs.push({ correu: compte.correu, e }); }
    }));
    if (llancaSiTots && errs.length && errs.length === fonts.length) throw errs[0].e;
    for (const x of errs) if (!errorsComptes.some((y) => y.correu === x.correu)) errorsComptes.push(x);
    return out.sort((a, b) => new Date(b.data) - new Date(a.data));
  };
  const quina = (id) => de.get(id) || fonts[0]?.font;
  return {
    nom: 'comptes', errorsComptes,
    missatgesAmbAdjunts: (desde, fins, opc) => recull((f) => f.missatgesAmbAdjunts(desde, fins, opc), true),
    missatgesSenseAdjunt: (desde, fins, paraules, opc) => recull((f) => f.missatgesSenseAdjunt(desde, fins, paraules, opc), false),
    adjunts: (id) => quina(id).adjunts(id),
    bytes: (id, aid) => quina(id).bytes(id, aid),
  };
}

/**
 * font: graph.js (o combina()) o demo.js · desde, fins: Date (fins = l'endemà del darrer dia, exclòs)
 * prefs: preferències · progres(text, frac) · atura(): true si l'usuari ha aturat · enviats: Set de hash ja enviats
 */
export async function cerca({ font, desde, fins, prefs, progres, atura, enviats }) {
  progres(T_('Buscant correus amb adjunts…'), null);
  const opc = { brossa: prefs.brossa !== false, paperera: !!prefs.paperera };
  let msgs = await font.missatgesAmbAdjunts(desde, fins, opc);
  const exclosos = msgs.filter((m) => aLlista(m.de.adreca, prefs.exclosos)).length;
  msgs = msgs.filter((m) => !aLlista(m.de.adreca, prefs.exclosos));

  // adjunts PDF de cada correu
  progres(T_('Mirant els adjunts de {n} correus…', { n: msgs.length }), 0);
  const parells = []; let k = 0;
  await enParalel(msgs, 4, async (m) => {
    if (atura()) return;
    try {
      for (const a of await font.adjunts(m.id)) if (esPdf(a)) parells.push({ m, a });
    } catch (e) { console.warn('adjunts', m.id, e); }
    progres(null, (++k / msgs.length) * 0.25);
  });

  // baixar i analitzar
  const items = []; let n = 0; let errors = 0;
  await enParalel(parells, 3, async ({ m, a }) => {
    if (atura()) return;
    try {
      const dades = await font.bytes(m.id, a.id);
      items.push(await analitza({ dades, nom: a.nom, msg: m, prefs }));
    } catch (e) { errors++; console.warn('pdf', a.nom, e); }
    n++;
    progres(T_('Analitzant els PDF: {n} de {t}', { n, t: parells.length }), 0.25 + (n / parells.length) * 0.65);
  });

  // factures que només arriben amb un enllaç
  let enllacos = [];
  if (prefs.enllacos !== false && !atura()) {
    progres(T_('Buscant avisos de factures sense PDF…'), 0.92);
    try {
      const ambPdf = new Set(parells.map((p) => p.m.id));
      const sense = await font.missatgesSenseAdjunt(desde, fins, [...A.PARAULES_CERCA, ...(prefs.paraules || [])], opc);
      const vist = new Set();
      enllacos = sense.filter((m) => !ambPdf.has(m.id) && !aLlista(m.de.adreca, prefs.exclosos) && A.semblaAvisFactura(m) && !vist.has(m.id) && vist.add(m.id))
        .map((m) => ({ id: uid(), origen: 'correu', tipus: 'enllac', msg: m, nom: '', mida: 0, sel: false, camps: { emissor: prefs.nomsRemitents?.[m.de.adreca] || A.nomEmissor(m.de), data: new Date(m.data) } }));
    } catch (e) { console.warn('enllaços', e); }
  }

  ordena(items);
  const nifPropi = prefs.nifPropi || nifDelClient(items);
  if (nifPropi) treuNifPropi(items, nifPropi);
  marcaRepetides(items, enviats);
  progres(T_('Fet'), 1);
  return { items, enllacos, exclosos, errors, aturat: atura(), nifPropi, errorsComptes: font.errorsComptes || [] };
}

/** El NIF que surt a les factures de 2 o més remitents diferents és el de l'usuari (el client), no el de l'emissor. */
export function nifDelClient(items) {
  const qui = new Map();
  for (const it of items) for (const n of it.camps?.nifs || []) {
    const d = (it.msg?.de?.adreca || '').split('@')[1] || it.id;
    if (!qui.has(n)) qui.set(n, new Set());
    qui.get(n).add(d);
  }
  let millor = ''; let max = 1;
  for (const [n, s] of qui) if (s.size > max) { max = s.size; millor = n; }
  return millor;
}
export function treuNifPropi(items, nif) {
  const p = String(nif).toUpperCase().replace(/^ES/, '');
  for (const it of items) if (it.camps?.nifs) it.camps.nif = it.camps.nifs.find((n) => !n.endsWith(p)) || '';
}

export function ordena(items) {
  items.sort((a, b) => (new Date(a.camps.data || a.msg?.data || 0)) - (new Date(b.camps.data || b.msg?.data || 0)));
}

/** Identificador de la factura independent del fitxer: emissor (NIF o nom) + número. null si no hi ha prou dades. */
export function clauFactura(it) {
  const c = it.camps || {};
  const num = String(c.numero || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (num.length < 3 || !/\d/.test(num)) return null;
  const qui = String(c.nif || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^ES(?=\w{9}$)/, '')
    || String(c.emissor || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
  return qui ? `${qui}|${num}` : null;
}
/** Claus amb què es reconeix una factura: el PDF exacte i, si se sap, emissor + número. */
export const clausDe = (it) => [
  it.hash && 'h:' + it.hash,
  clauFactura(it) && 'k:' + clauFactura(it),
  it.msg?.id && it.origen === 'correu' && it.nom && 'm:' + it.msg.id + '|' + it.nom,   // mateix correu i mateix adjunt
].filter(Boolean);

/**
 * Marca les repetides dins de la llista (mateix PDF, o mateix emissor i número) i les que ja es van enviar abans.
 * enviats: Map clau → {t, periode} (Env.enviats()). Les marcades no es poden enviar, si no és que l'usuari ho força (it.forca).
 */
export function marcaRepetides(items, enviats = new Map()) {
  const vist = new Map();
  for (const it of items) {
    if (!it.dades) continue;
    const claus = clausDe(it);
    const primer = claus.map((k) => vist.get(k)).find(Boolean);
    it.duplicat = primer ? primer : null;
    if (!primer) claus.forEach((k) => vist.set(k, it.id));
    const env = claus.map((k) => enviats.get(k)).find(Boolean);
    it.jaEnviat = env ? { t: env.t, periode: env.periode, a: env.a } : null;
    if (it.forca) continue;
    if (it.duplicat || it.jaEnviat) it.sel = false;
  }
}
/** Es pot enviar? (les repetides i les ja enviades no, si no és que s'ha forçat) */
export const enviable = (it) => !!it.dades && (it.forca || (!it.duplicat && !it.jaEnviat));

/** Nom final del fitxer segons el patró de les opcions. */
export function nomFinal(it, patro = '{data}_{emissor}_{numero}') {
  const c = it.camps || {};
  const d = c.data ? iso(new Date(c.data)) : '';
  const total = c.total != null ? c.total.toFixed(2).replace('.', ',') + '€' : '';
  let s = String(patro || '{data}_{emissor}_{numero}')
    .replace(/\{data\}/g, d).replace(/\{emissor\}/g, nomNet(c.emissor, 40)).replace(/\{numero\}/g, nomNet(String(c.numero || '').replace(/[\\/]+/g, '-'), 30).replace(/\s/g, ''))
    .replace(/\{total\}/g, total).replace(/\{original\}/g, nomNet(String(it.nom || '').replace(/\.pdf$/i, ''), 60));
  s = s.replace(/[\\/:*?"<>|]+/g, '-').replace(/_+/g, '_').replace(/^[_\-\s]+|[_\-\s]+$/g, '').replace(/\s+/g, ' ');
  return (s || nomNet(it.nom, 60).replace(/\.pdf$/i, '') || 'factura') + '.pdf';
}
