// Analitza cada PDF: en llegeix el text (pdf.js), decideix si és una factura i en treu data, número, NIF, base, IVA i total.
// Tot passa dins de l'aparell. Funciona en català, castellà, francès i anglès.
let pdfjs = null;
const BASE = new URL('../vendor/pdfjs/', import.meta.url).href;

export async function motor() {
  if (!pdfjs) {
    pdfjs = await import('../vendor/pdfjs/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = BASE + 'pdf.worker.min.mjs';
  }
  return pdfjs;
}
export const opcionsDoc = (data) => ({ data, cMapUrl: BASE + 'cmaps/', cMapPacked: true, standardFontDataUrl: BASE + 'standard_fonts/', isEvalSupported: false, verbosity: 0 });

/** Text de les primeres pàgines, línia a línia. → {text, linies, pagines, protegida, senseText, malmes} */
export async function textPdf(dades, maxPag = 3) {
  const lib = await motor();
  const tasca = lib.getDocument(opcionsDoc(dades.slice()));
  const tanca = () => tasca.destroy().catch(() => {});
  let doc;
  try { doc = await tasca.promise; } catch (e) {
    tanca();
    if (e?.name === 'PasswordException') return { text: '', linies: [], pagines: 0, protegida: true };
    return { text: '', linies: [], pagines: 0, malmes: true };
  }
  const linies = []; const taula = [];
  try {
    for (let p = 1; p <= Math.min(doc.numPages, maxPag); p++) {
      const pg = await doc.getPage(p);
      const tc = await pg.getTextContent();
      // agrupa per línia segons la Y (els PDF no sempre marquen els salts)
      const files = [];
      for (const it of tc.items) {
        if (!('str' in it) || !it.str.trim()) continue;
        const y = Math.round(it.transform[5]); const x = it.transform[4];
        let f = files.find((r) => Math.abs(r.y - y) <= 2.5);
        if (!f) { f = { y, trossos: [] }; files.push(f); }
        f.trossos.push({ x, x2: x + (it.width || it.str.length * 5), s: it.str.trim() });
      }
      files.sort((a, b) => b.y - a.y);
      for (const f of files) {
        f.trossos.sort((a, b) => a.x - b.x);
        linies.push(f.trossos.map((t) => t.s).join('  ').replace(/\s{3,}/g, '  ').trim());
        taula.push(f.trossos);
      }
    }
    const n = doc.numPages;
    tanca();
    const text = linies.join('\n');
    return { text, linies, taula, pagines: n, senseText: text.replace(/\s/g, '').length < 25 };
  } catch (e) { console.warn('textPdf', e); tanca(); return { text: linies.join('\n'), linies, taula, pagines: 0, malmes: !linies.length }; }
}

// ---------- paraules ----------
const sa = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const R_FACTURA = /\b(factura|factures|facturas|fra\.|invoice|invoices|facture|factures|rebut|rebuts|recibo|recibos|receipt|tiquet|tiquet de compra|ticket de compra|factura simplificada|nota de cargo|abonament|abono|credit note|avoir)\b/;
const R_FACT_NOM = /(factur|fra[_\-. ]|invoice|inv[_\-]?\d|facture|rebut|recibo|receipt|tiquet|ticket)/;
const R_NEGATIU = /\b(pressupost|presupuesto|cotizacion|quotation|quote|devis|proforma|pro forma|cataleg|catalogo|catalogue|catalog|newsletter|butlleti|boletin|bitllet|billete|tarjeta de embarque|targeta d.embarcament|boarding pass|carte d.embarquement|entrada|entradas|e-ticket|localitzador|contracte|contrato|contrat|contract|condicions generals|condiciones generales|terms and conditions|conditions generales|manual|instruccions|instrucciones|garantia|curriculum|nomina|nomines|horari|horario|menu|programa)\b/;
const R_IVA = /\b(iva|i\.v\.a|vat|tva|igic|ipsi|impost|impuesto|tax)\b/;
const R_TOTAL = /\b(total|importe|import|amount|montant|a pagar|to pay|a payer|net a payer)\b/;
const R_BASE = /\b(base imposable|base imponible|subtotal|sub-total|total ht|net amount|montant ht|base)\b/;

export const PARAULES_CERCA = ['factura', 'invoice', 'facture', 'rebut', 'recibo', 'receipt', 'fra'];

// ---------- números i dates ----------
const R_IMPORT = /(?<![\d.,])-?(?:\d{1,3}(?:[.   ']\d{3})+|\d+)(?:[.,]\d{1,2})?(?![\d])/g;
/** «1.234,56» / «1,234.56» / «1234.5» / «78,45» → número */
export function llegeixImport(s) {
  let t = String(s).replace(/[\s  ']/g, '').replace(/[€$£]|eur|euros?/gi, '');
  const neg = /^-/.test(t) || /^\(.*\)$/.test(t); t = t.replace(/[-()]/g, '');
  const c = t.lastIndexOf(','); const p = t.lastIndexOf('.');
  if (c > -1 && p > -1) t = c > p ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (c > -1) t = /,\d{3}$/.test(t) && t.split(',').length > 2 ? t.replace(/,/g, '') : /,\d{1,2}$/.test(t) ? t.replace(/\.(?=\d{3})/g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (p > -1 && /\.\d{3}$/.test(t) && !/\.\d{1,2}$/.test(t)) t = t.replace(/\./g, '');
  const n = parseFloat(t);
  return isNaN(n) ? null : neg ? -n : n;
}
/** Imports d'una línia que semblen diners (amb decimals o al costat de €). Exclou percentatges. */
function importsDe(l) {
  const out = [];
  for (const m of l.matchAll(R_IMPORT)) {
    const s = m[0]; const despres = l.slice(m.index + s.length, m.index + s.length + 6); const abans = l.slice(Math.max(0, m.index - 4), m.index);
    if (/^\s*%/.test(despres)) continue;
    const diners = /[.,]\d{2}$/.test(s) || /^\s*(€|eur)/i.test(despres) || /(€|eur)\s*$/i.test(abans);
    if (!diners) continue;
    const v = llegeixImport(s); if (v != null && Math.abs(v) < 1e7) out.push(v);
  }
  return out;
}

const MESOS = {
  gener: 1, enero: 1, janvier: 1, january: 1, jan: 1, ene: 1, gen: 1, janv: 1,
  febrer: 2, febrero: 2, fevrier: 2, february: 2, feb: 2, fev: 2, fevr: 2,
  marc: 3, marzo: 3, mars: 3, march: 3, mar: 3,
  abril: 4, avril: 4, april: 4, abr: 4, apr: 4, avr: 4,
  maig: 5, mayo: 5, mai: 5, may: 5,
  juny: 6, junio: 6, juin: 6, june: 6, jun: 6,
  juliol: 7, julio: 7, juillet: 7, july: 7, jul: 7, juil: 7,
  agost: 8, agosto: 8, aout: 8, august: 8, ago: 8, aug: 8,
  setembre: 9, septiembre: 9, septembre: 9, september: 9, set: 9, sep: 9, sept: 9,
  octubre: 10, octobre: 10, october: 10, oct: 10,
  novembre: 11, noviembre: 11, november: 11, nov: 11,
  desembre: 12, diciembre: 12, decembre: 12, december: 12, des: 12, dic: 12, dec: 12,
};
const any4 = (a) => (a < 100 ? 2000 + a : a);
function datesDe(l) {
  const out = []; const s = sa(l);
  for (const m of s.matchAll(/\b(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{2,4})\b/g)) out.push([any4(+m[3]), +m[2], +m[1]]);
  for (const m of s.matchAll(/\b(\d{4})[/.\-](\d{1,2})[/.\-](\d{1,2})\b/g)) out.push([+m[1], +m[2], +m[3]]);
  for (const m of s.matchAll(/\b(\d{1,2})(?:er|st|nd|rd|th)?\s*(?:de\s+|d')?([a-z]{3,10})\.?\s*(?:de\s+|del\s+)?(\d{4})\b/g)) if (MESOS[m[2]]) out.push([+m[3], MESOS[m[2]], +m[1]]);
  for (const m of s.matchAll(/\b([a-z]{3,10})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/g)) if (MESOS[m[1]]) out.push([+m[3], MESOS[m[1]], +m[2]]);
  return out.filter(([a, me, d]) => a > 1990 && a < 2100 && me >= 1 && me <= 12 && d >= 1 && d <= 31).map(([a, me, d]) => new Date(a, me - 1, d, 12));
}

// NIF / CIF / NIE i NIF-IVA europeus
const R_NIF = /\b(?:ES[- ]?)?([ABCDEFGHJNPQRSUVW][- ]?\d{7}[- ]?[0-9A-J]|\d{8}[- ]?[A-Z]|[XYZ][- ]?\d{7}[- ]?[A-Z])\b/g;
const R_IVA_UE = /\b((?:FR|DE|IT|PT|NL|BE|IE|LU|AT|DK|SE|FI|PL|CZ|GB|EU)[- ]?(?=(?:[A-Z]{0,3}\d){6})[0-9A-Z]{8,12})\b/g;
const netNif = (s) => s.replace(/[- ]/g, '').toUpperCase();

/** Camps de la factura a partir del text. nifPropi: el de l'usuari, per no confondre'l amb el de l'emissor. */
// Títols de columna → camp
const COLS = [
  ['numero', /^(n[º°ª.o]?\s*\.?\s*(de\s+)?(factura|fra\.?|fact\.?)|n[uú]m(ero|\.)?\s*(de\s+)?(factura|fra\.?)?|factura\s*n[º°ª]?|invoice\s*(no\.?|number|#)|n[º°]\s*facture|num[ée]ro\s*(de\s+)?facture)$/i],
  ['data', /^(fecha|data|date)(\s*(de\s+)?(la\s+)?(factura|fra\.?|emisi[oó]n|emissi[oó]))?$/i],
  ['base', /^(base(\s*\.?\s*imp(onible|osable)?\.?)?|base\.?\s*imp\.?|subtotal|total\s*ht|net)$/i],
  ['iva', /^(imp(orte)?\.?\s*(de\s+)?iva|quota\s*(de\s+)?iva|cuota\s*(de\s+)?iva|iva|tva|vat|import\s*iva)$/i],
  ['total', /^(total(\s*(factura|a pagar|liquidar|eur|€))?|importe\s*total|import\s*total|total\s*ttc)$/i],
];
function columnes(taula) {
  const out = {};
  for (let i = 0; i < taula.length - 1; i++) {
    for (const t of taula[i]) {
      const k = COLS.find(([, re]) => re.test(t.s.replace(/\s+/g, ' ').trim()))?.[0];
      if (!k || out[k] != null) continue;
      // valors de les 1-4 línies següents que cauen a sota del títol
      let suma = null;
      for (let j = i + 1; j <= Math.min(i + 4, taula.length - 1); j++) {
        if (suma != null && taula[j].some((v) => COLS.some(([, re]) => re.test(v.s)))) break; // comença una altra taula
        const sota = taula[j].filter((v) => v.x2 > t.x - 12 && v.x < t.x2 + 12 && !COLS.some(([, re]) => re.test(v.s)));
        if (!sota.length) continue;
        if (k === 'base' || k === 'iva') {
          // diversos tipus d'IVA (21 %, 10 %…): una fila per tipus, se sumen
          const c = (t.x + t.x2) / 2;
          const amb = sota.filter((x) => importsDe(x.s).length).sort((a, b) => Math.abs((a.x + a.x2) / 2 - c) - Math.abs((b.x + b.x2) / 2 - c));
          if (amb.length) suma = Math.round(((suma || 0) + importsDe(amb[0].s)[0]) * 100) / 100;
          continue;
        }
        if (k === 'numero') {
          const s = sota.map((v) => v.s).join(' ').trim();
          if (/\d/.test(s) && s.length <= 30 && !datesDe(s).length) { out.numero = s; break; }
        } else if (k === 'data') {
          const d = datesDe(sota.map((v) => v.s).join(' '))[0]; if (d) { out.data = d; break; }
        } else {
          // l'import més ben centrat sota el títol (les columnes del costat poden quedar mig a sota)
          const c = (t.x + t.x2) / 2;
          const amb = sota.filter((x) => importsDe(x.s).length).sort((a, b) => Math.abs((a.x + a.x2) / 2 - c) - Math.abs((b.x + b.x2) / 2 - c));
          if (amb.length) { out[k] = importsDe(amb[0].s)[0]; break; }
        }
      }
      if (suma != null) out[k] = suma;
    }
  }
  return out;
}
/** Nom de l'empresa emissora si el PDF el diu a dalt («DDI PROVEA, S.L.»). */
const R_SOCIETAT = /\b(s\.?\s?l\.?\s?u?\.?|s\.?\s?a\.?\s?u?\.?|s\.?\s?c\.?\s?c\.?\s?l\.?|s\.?\s?coop\.?|sarl|sas|gmbh|ltd\.?|llc|inc\.?|s\.?\s?l\.?\s?l\.?)$/i;
function empresa(linies) {
  for (const l of linies.slice(0, 25)) {
    for (const tros of l.split(/\s{2,}/)) {
      const t = tros.trim().replace(/[.,;\s]+$/, (m) => (m.includes('.') ? '.' : ''));
      if (t.length >= 5 && t.length <= 60 && R_SOCIETAT.test(t) && /[a-z]{3}/i.test(t) && !/\d{4}/.test(t)) {
        return t.toLowerCase().replace(/(^|[\s(\-/])(\p{L})/gu, (m, a, b) => a + b.toUpperCase())
          .replace(/\b(S)\.?\s?(L|A|C)\.?\s?(U)?\.?$/i, (m, a, b, c) => `${a.toUpperCase()}.${b.toUpperCase()}.${c ? c.toUpperCase() + '.' : ''}`)
          .replace(/\b(i|y|de|del|la|les|los|las|et|and|du|des|le)\b/gi, (m) => m.toLowerCase())
          .replace(/\b(sarl|sas|sccl|scp|slu|sau)\b/gi, (m) => m.toUpperCase()).replace(/\bgmbh\b/gi, 'GmbH');
      }
    }
  }
  return '';
}

export function extreu(linies, { dataCorreu, nifPropi = '', taula = null } = {}) {
  const camps = { data: null, numero: '', nif: '', base: null, iva: null, total: null };
  const L = linies.map((l) => ({ o: l, s: sa(l) }));

  // número de factura
  const R_NUM = [
    /(?:n(?:o|º|°|\.)|num(?:ero)?\.?|number|#)\s*(?:de\s+)?(?:la\s+)?(?:factura|fra\.?|invoice|facture|rebut|recibo|receipt)\s*[:.#]?\s*([a-z0-9][a-z0-9\-/._]{1,24})/i,
    /(?:factura|fra\.?|invoice|facture|rebut|recibo|receipt|tiquet|ticket)\s*(?:n(?:o|º|°|\.)|num(?:ero)?\.?|number|nr\.?|#|id)?\s*[:.#]\s*([a-z0-9][a-z0-9\-/._]{1,24})/i,
    /(?:factura|fra\.?|invoice|facture)\s*(?:n(?:o|º|°)|num(?:ero)?\.?|number|#)\s*([a-z0-9][a-z0-9\-/._]{1,24})/i,
    /(?:invoice|facture|factura)\s+([a-z]{0,4}[\-/]?\d[a-z0-9\-/._]{2,22})/i,
  ];
  num: for (const re of R_NUM) {
    for (const l of L) {
      const m = re.exec(l.o.normalize('NFC'));
      if (m && /\d/.test(m[1]) && !/^(de|del|of|du)$/i.test(m[1])) {
        const v = m[1].replace(/[.,;:]+$/, '');
        if (datesDe(v).length && /^\d{1,2}[/.\-]\d{1,2}[/.\-]\d{2,4}$/.test(v)) continue;
        camps.numero = v.toUpperCase(); break num;
      }
    }
  }

  // NIF de l'emissor: el primer que no sigui el de l'usuari
  // (es guarden tots: després, si un NIF surt a factures de remitents diferents, és el de l'usuari i es descarta)
  const propi = netNif(nifPropi || '').replace(/^ES/, '');
  camps.nifs = [];
  for (const l of L) {
    for (const m of [...l.o.toUpperCase().matchAll(R_NIF), ...l.o.toUpperCase().matchAll(R_IVA_UE)]) {
      const n = netNif(m[1]).replace(/^ES(?=[A-Z0-9]{9}$)/, '');
      if (!camps.nifs.includes(n)) camps.nifs.push(n);
    }
  }
  camps.nif = camps.nifs.find((n) => !propi || !n.endsWith(propi)) || '';

  // data: la que va amb una etiqueta de data; si no, la primera raonable
  const ref = dataCorreu ? new Date(dataCorreu) : new Date();
  const raonable = (d) => Math.abs(d - ref) < 400 * 864e5;
  for (const l of L) {
    if (/\b(fecha|data|date|emitida|emissio|emision|issued)\b/.test(l.s) && !/venciment|vencimiento|due|echeance|caducitat|nacimiento|naixement|periode|periodo|period|desde|des de|hasta|fins/.test(l.s)) {
      const d = datesDe(l.o).find(raonable); if (d) { camps.data = d; break; }
    }
  }
  if (!camps.data) for (const l of L) { const d = datesDe(l.o).find(raonable); if (d) { camps.data = d; break; } }

  // total: línia amb l'etiqueta més forta; si n'hi ha diversos, el més gran de la millor etiqueta
  const ETIQ = [
    [/total\s*(de\s+(la\s+)?)?factura|importe total|import total|total a pagar|total a pagar|amount due|total due|balance due|grand total|net a payer|total ttc|montant ttc|total \(?iva incl|total \(?iva inclos|total con iva|total amb iva|total eur|total €|total amount|invoice total|total importe|liquido a pagar|total general/, 3],
    [/\btotal\b(?!\s*(ht|sin|sense|base|neto|net|iva|vat|tva|impost|sub))/, 2],
    [/\b(importe|import|amount|montant)\b/, 1],
  ];
  let millor = { p: 0, v: null };
  for (let i = 0; i < L.length; i++) {
    for (const [re, p] of ETIQ) {
      const m = re.exec(L[i].s);
      if (!m || (/subtotal|sub-total/.test(L[i].s) && p < 3)) continue;
      let vals = importsDe(L[i].s.slice(m.index + m[0].length));
      if (!vals.length && L[i + 1]) vals = importsDe(L[i + 1].o);
      if (!vals.length) continue;
      const v = Math.max(...vals);
      if (p > millor.p || (p === millor.p && v > millor.v)) millor = { p, v };
      break;
    }
  }
  camps.total = millor.v;

  // base i IVA
  for (let i = 0; i < L.length; i++) {
    const l = L[i];
    // l'import que va just després de l'etiqueta (a vegades base i IVA són a la mateixa línia)
    const mb = /base imposable|base imponible|subtotal|sub-total|total ht|montant ht|net amount|total sin iva|total sense iva|total excl|importe neto|import net/.exec(l.s);
    if (camps.base == null && mb) {
      const v = importsDe(l.s.slice(mb.index + mb[0].length)); if (v.length) camps.base = v[0];
    }
    const mi = /\b(iva|i\.v\.a\.?|vat|tva|igic)\b/.exec(l.s);
    if (camps.iva == null && mi && !/incl|inclos|incluido|n\.?i\.?f|cif|nif|vat (no|number|reg|id)|n° tva|numero de tva|intracom/.test(l.s)) {
      const v = importsDe(l.s.slice(mi.index + mi[0].length)).filter((x) => x !== camps.total);
      if (v.length) camps.iva = v[0];
    }
  }
  // factures en forma de taula: el títol de la columna a dalt i el valor a sota
  if (taula?.length) {
    const col = columnes(taula);
    if (!camps.numero && col.numero) camps.numero = col.numero.toUpperCase();
    if (camps.base == null && col.base != null) camps.base = col.base;
    if (camps.iva == null && col.iva != null) camps.iva = col.iva;
    if (camps.total == null && col.total != null) camps.total = col.total;
    if (col.data && !camps.data) camps.data = col.data;
  }
  camps.empresa = empresa(linies);

  // coherència: si tenim base i total però no IVA (o al revés), el calculem
  const r2 = (x) => Math.round(x * 100) / 100;
  if (camps.total != null && camps.base != null && camps.iva == null && camps.total > camps.base) camps.iva = r2(camps.total - camps.base);
  if (camps.total == null && camps.base != null && camps.iva != null) camps.total = r2(camps.base + camps.iva);
  if (camps.base == null && camps.total != null && camps.iva != null && camps.total > camps.iva) camps.base = r2(camps.total - camps.iva);
  if (camps.base != null && camps.iva != null && camps.total != null && Math.abs(camps.base + camps.iva - camps.total) > 0.05) {
    // l'IVA trobat no lliga: millor deixar-lo calculat
    if (camps.total > camps.base) camps.iva = r2(camps.total - camps.base);
  }
  return camps;
}

/** Puntua si un adjunt és una factura. → {punts, tipus: 'factura'|'dubte'|'no', motius[]} */
export function puntua({ assumpte = '', previ = '', nomFitxer = '', text = '', camps = {}, senseText, protegida }, { confianca = false } = {}) {
  let p = 0; const motius = [];
  const sA = sa(assumpte + ' ' + previ); const sN = sa(nomFitxer); const sT = sa(text);
  if (R_FACTURA.test(sT)) { p += 4; motius.push('text'); }
  if (R_FACTURA.test(sA)) { p += 3; motius.push('assumpte'); }
  if (R_FACT_NOM.test(sN)) { p += 2; motius.push('nom'); }
  if (R_IVA.test(sT)) { p += 2; motius.push('iva'); }
  if (camps.total != null && R_TOTAL.test(sT)) { p += 2; motius.push('total'); }
  if (camps.nif) { p += 1; motius.push('nif'); }
  if (camps.numero) { p += 1; motius.push('numero'); }
  if (R_BASE.test(sT)) p += 1;
  let neg = 0;
  for (const s of [sT.slice(0, 3000), sA, sN]) if (R_NEGATIU.test(s)) neg += 3;
  if (neg) { p -= Math.min(6, neg); motius.push('negatiu'); }
  if (confianca) { p += 10; motius.push('confianca'); }
  // sense text (escanejada) o amb contrasenya: només tenim el correu i el nom
  if ((senseText || protegida) && p >= 3) p += 3;
  const tipus = p >= 6 ? 'factura' : p >= 3 ? 'dubte' : 'no';
  return { punts: p, tipus, motius };
}

/** El correu sense adjunt sembla un avís de «ja tens la factura disponible»? */
export function semblaAvisFactura(m) {
  const s = sa(m.assumpte + ' ' + m.previ);
  if (!R_FACTURA.test(s)) return false;
  if (R_NEGATIU.test(sa(m.assumpte))) return false;
  return /disponible|disponibles|available|consulta|descarga|descarrega|download|telecharg|accede|accedeix|area de cliente|area client|espace client|mi cuenta|el meu compte|my account|nueva factura|nova factura|new invoice|nouvelle facture|ya tienes|ja tens|your invoice|votre facture|tu factura|la teva factura|factura electronica|factura electronica|e-factura|ver factura|veure factura|view invoice|pagament|pago|payment|cobro|cargo|receipt|recibo|rebut/.test(s);
}

/** Nom net de l'emissor a partir del remitent («Endesa Clientes <no-reply@…>» → «Endesa»). */
export function nomEmissor(de) {
  let n = String(de?.nom || '').replace(/["']/g, '').trim();
  const dom = String(de?.adreca || '').split('@')[1] || '';
  if (!n || /^(no-?reply|noreply|info|facturacion|facturacio|billing|invoice|invoices|factures|facturas|admin|contacto|hola|hello)$/i.test(n) || n.includes('@')) {
    const parts = dom.split('.').filter((x) => !/^(mail|email|e|correo|notificaciones|notifications|info|news|billing|facturas|facturacion|es|com|net|org|cat|eu|co|uk|fr|de)$/i.test(x));
    n = parts[0] || dom || n;
    n = n.charAt(0).toUpperCase() + n.slice(1);
  }
  return n.replace(/\s*[-|·]\s*(no.?reply|facturaci[oó]n?|billing|clientes?|customer service|atenci[oó]n al cliente).*$/i, '').replace(/\s+(facturaci[oó]n?|billing)$/i, '').trim().slice(0, 50);
}
