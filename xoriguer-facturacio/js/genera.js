// PDF de la factura (o pressupost / rectificativa) amb pdf-lib, tot dins l'app.
// - Textos del document en l'idioma del document (ca, es, fr, en), independent de l'idioma de l'app.
// - Diverses pàgines si hi ha moltes línies (la capçalera de la taula es repeteix).
// - IVA desglossat per tipus, IRPF, descomptes, logo i color de l'emissor, QR tributari opcional.
import { totals, baseLinia, eur, perc } from './calcul.js';
import { urlQr as urlQrVf } from './verifactu.js';

let PL = null;
const lib = async () => (PL ||= await import('../vendor/pdf-lib.esm.min.js'));

// ---------- textos del document ----------
export const TXT = {
  ca: {
    factura: 'FACTURA', pressupost: 'PRESSUPOST', rectificativa: 'FACTURA RECTIFICATIVA', num: 'Número', data: 'Data',
    venciment: 'Venciment', validesa: 'Vàlid fins', rectifica: 'Rectifica la factura', motiu: 'Motiu', client: 'CLIENT', concepte: 'Concepte',
    ref: 'Ref.', desc: 'Descripció', q: 'Quant.', preu: 'Preu', dte: 'Dte.', iva: 'IVA', import: 'Import',
    base: 'Base imposable', quota: 'IVA', irpf: 'Retenció IRPF', total: 'TOTAL', pagament: 'Forma de pagament', notes: 'Observacions',
    pagina: 'Pàgina {p} de {n}', continua: 'continua a la pàgina següent', exempt: 'Exempt d\'IVA', nif: 'NIF', tel: 'Tel.',
    m: { transferencia: 'Transferència bancària', efectiu: 'Efectiu', targeta: 'Targeta', bizum: 'Bizum', domiciliacio: 'Domiciliació bancària', altres: 'Altres' },
  },
  es: {
    factura: 'FACTURA', pressupost: 'PRESUPUESTO', rectificativa: 'FACTURA RECTIFICATIVA', num: 'Número', data: 'Fecha',
    venciment: 'Vencimiento', validesa: 'Válido hasta', rectifica: 'Rectifica la factura', motiu: 'Motivo', client: 'CLIENTE', concepte: 'Concepto',
    ref: 'Ref.', desc: 'Descripción', q: 'Cant.', preu: 'Precio', dte: 'Dto.', iva: 'IVA', import: 'Importe',
    base: 'Base imponible', quota: 'IVA', irpf: 'Retención IRPF', total: 'TOTAL', pagament: 'Forma de pago', notes: 'Observaciones',
    pagina: 'Página {p} de {n}', continua: 'continúa en la página siguiente', exempt: 'Exento de IVA', nif: 'NIF', tel: 'Tel.',
    m: { transferencia: 'Transferencia bancaria', efectiu: 'Efectivo', targeta: 'Tarjeta', bizum: 'Bizum', domiciliacio: 'Domiciliación bancaria', altres: 'Otros' },
  },
  fr: {
    factura: 'FACTURE', pressupost: 'DEVIS', rectificativa: 'FACTURE RECTIFICATIVE', num: 'Numéro', data: 'Date',
    venciment: 'Échéance', validesa: 'Valable jusqu\'au', rectifica: 'Rectifie la facture', motiu: 'Motif', client: 'CLIENT', concepte: 'Objet',
    ref: 'Réf.', desc: 'Description', q: 'Qté', preu: 'Prix', dte: 'Rem.', iva: 'TVA', import: 'Montant',
    base: 'Total HT', quota: 'TVA', irpf: 'Retenue IRPF', total: 'TOTAL TTC', pagament: 'Mode de paiement', notes: 'Remarques',
    pagina: 'Page {p} sur {n}', continua: 'suite à la page suivante', exempt: 'Exonéré de TVA', nif: 'N° TVA', tel: 'Tél.',
    m: { transferencia: 'Virement bancaire', efectiu: 'Espèces', targeta: 'Carte bancaire', bizum: 'Bizum', domiciliacio: 'Prélèvement bancaire', altres: 'Autre' },
  },
  en: {
    factura: 'INVOICE', pressupost: 'QUOTE', rectificativa: 'CORRECTIVE INVOICE', num: 'Number', data: 'Date',
    venciment: 'Due date', validesa: 'Valid until', rectifica: 'Corrects invoice', motiu: 'Reason', client: 'BILL TO', concepte: 'Subject',
    ref: 'Ref.', desc: 'Description', q: 'Qty', preu: 'Price', dte: 'Disc.', iva: 'VAT', import: 'Amount',
    base: 'Taxable base', quota: 'VAT', irpf: 'IRPF withholding', total: 'TOTAL', pagament: 'Payment method', notes: 'Notes',
    pagina: 'Page {p} of {n}', continua: 'continued on next page', exempt: 'VAT exempt', nif: 'Tax ID', tel: 'Tel.',
    m: { transferencia: 'Bank transfer', efectiu: 'Cash', targeta: 'Card', bizum: 'Bizum', domiciliacio: 'Direct debit', altres: 'Other' },
  },
};
export const METODES = ['transferencia', 'efectiu', 'targeta', 'bizum', 'domiciliacio', 'altres'];

const dataDoc = (iso) => { const [y, m, d] = String(iso || '').split('-'); return y && m && d ? `${d}/${m}/${y}` : ''; };
const hex = (h) => { const n = parseInt(String(h || '#1F4E79').slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const barreja = (c, t) => c.map((x) => x + (1 - x) * t); // cap al blanc

/** QR tributari de l'AEAT per a factures sense VeriFactu (Ordre HAC/1177/2024): NIF, número, data i import total (base + IVA). */
function urlQrNoVf(doc, E, t) {
  const p = new URLSearchParams({
    nif: String(E.nif || '').toUpperCase().replace(/[\s-]/g, ''), numserie: doc.numero || '',
    fecha: dataDoc(doc.data).replace(/\//g, '-'), importe: eur(t.base + t.iva).toFixed(2),
  });
  return 'https://www2.agenciatributaria.gob.es/wlpl/TIKE-CONT/ValidarQRNoVerifactu?' + p.toString();
}

function dataUrlABytes(u) {
  const m = /^data:([^;]+);base64,(.*)$/.exec(u || '');
  if (!m) return null;
  const bin = atob(m[2]); const b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  return { tipus: m[1], bytes: b };
}

/** Genera el PDF. Retorna Uint8Array. */
export async function generaPdf(doc) {
  const { PDFDocument, StandardFonts, rgb } = await lib();
  const L = TXT[doc.idioma] || TXT.ca;
  const lang = TXT[doc.idioma] ? doc.idioma : 'ca';
  const E = doc.emissor || {}; const C = doc.client || {};
  const t = totals(doc);
  const diners = (c) => new Intl.NumberFormat(lang, { style: 'currency', currency: 'EUR' }).format(eur(c)).replace(/ | /g, ' ');
  const quant = (x) => (+x || 0).toLocaleString(lang, { maximumFractionDigits: 3 });
  const preuTxt = (x) => (+x || 0).toLocaleString(lang, { minimumFractionDigits: 2, maximumFractionDigits: 4 });

  const pdf = await PDFDocument.create();
  const F = await pdf.embedFont(StandardFonts.Helvetica);
  const FB = await pdf.embedFont(StandardFonts.HelveticaBold);
  const permesos = new Set(F.getCharacterSet());
  const net = (s) => [...String(s ?? '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...').replace(/[  \t]/g, ' ')]
    .map((c) => (permesos.has(c.codePointAt(0)) || c === '\n' ? c : '?')).join('');

  const COL = hex(E.color); const COLc = barreja(COL, 0.88); const COLm = barreja(COL, 0.94);
  const color = (c) => rgb(c[0], c[1], c[2]);
  const NEGRE = rgb(0.13, 0.15, 0.18), GRIS = rgb(0.42, 0.45, 0.5), LINIA = rgb(0.82, 0.84, 0.87), BLANC = rgb(1, 1, 1);
  const W = 595.28, H = 841.89, M = 40;

  const pagines = [];
  let pg = null; let y = 0;
  const nova = () => { pg = pdf.addPage([W, H]); pagines.push(pg); y = H - M; };
  const amp = (s, mida, f = F) => f.widthOfTextAtSize(net(s), mida);
  const text = (s, x, yy, { mida = 9, f = F, c = NEGRE, dreta = false, centre = false } = {}) => {
    const v = net(s); if (!v) return;
    let xx = x; if (dreta) xx = x - f.widthOfTextAtSize(v, mida); else if (centre) xx = x - f.widthOfTextAtSize(v, mida) / 2;
    pg.drawText(v, { x: xx, y: yy, size: mida, font: f, color: c });
  };
  /** Parteix un text en línies que caben a `ample`. */
  const parteix = (s, ample, mida, f = F) => {
    const out = [];
    for (const par of net(s).split('\n')) {
      let linia = '';
      for (const mot of par.split(/ +/)) {
        const prova = linia ? linia + ' ' + mot : mot;
        if (f.widthOfTextAtSize(prova, mida) <= ample) { linia = prova; continue; }
        if (linia) out.push(linia);
        let m = mot;
        while (f.widthOfTextAtSize(m, mida) > ample && m.length > 1) { // paraula massa llarga: es talla
          let k = m.length; while (k > 1 && f.widthOfTextAtSize(m.slice(0, k), mida) > ample) k--;
          out.push(m.slice(0, k)); m = m.slice(k);
        }
        linia = m;
      }
      out.push(linia);
    }
    return out;
  };

  // ---------- capçalera (primera pàgina) ----------
  nova();
  const titol = L[doc.tipus] || L.factura;
  let yEsq = y;
  const logo = dataUrlABytes(E.logo);
  if (logo) {
    try {
      const img = /png/i.test(logo.tipus) ? await pdf.embedPng(logo.bytes) : await pdf.embedJpg(logo.bytes);
      const s = Math.min(150 / img.width, 62 / img.height, 1);
      const w = img.width * s, h = img.height * s;
      pg.drawImage(img, { x: M, y: yEsq - h, width: w, height: h });
      yEsq -= h + 10;
    } catch (e) { console.warn('logo', e); }
  }
  text(E.nom, M, yEsq - 12, { mida: 13, f: FB, c: color(COL) }); yEsq -= 18;
  const detallsE = [E.nif ? `${L.nif}: ${E.nif}` : '', E.adreca, [E.cp, E.poblacio].filter(Boolean).join(' '), [E.provincia, E.pais].filter(Boolean).join(' · '),
    [E.telefon ? `${L.tel} ${E.telefon}` : '', E.email].filter(Boolean).join('  ·  '), E.web].filter(Boolean);
  for (const d of detallsE) { for (const l of parteix(d, 270, 9)) { text(l, M, yEsq - 9, { c: GRIS }); yEsq -= 11.5; } }

  // títol i dades del document (dreta)
  let yDre = y;
  const midaT = titol.length > 12 ? 17 : 24;
  text(titol, W - M, yDre - midaT + 2, { mida: midaT, f: FB, c: color(COL), dreta: true }); yDre -= midaT + 12;
  const meta = [[L.num, doc.numero || '—'], [L.data, dataDoc(doc.data)]];
  if (doc.venciment) meta.push([doc.tipus === 'pressupost' ? L.validesa : L.venciment, dataDoc(doc.venciment)]);
  if (doc.tipus === 'rectificativa' && doc.rectificaA) meta.push([L.rectifica, doc.rectificaA]);
  for (const [k, v] of meta) {
    text(v, W - M, yDre - 9, { mida: 10, f: FB, dreta: true });
    text(k + ':', W - M - amp(v, 10, FB) - 8, yDre - 9, { mida: 9, c: GRIS, dreta: true });
    yDre -= 14;
  }
  // QR tributari: amb VeriFactu, el de la factura registrada (amb la llegenda VERI*FACTU); sense, el QR de l'AEAT
  // per a sistemes «no VeriFactu» (com feia l'app antiga). Es pot treure a Emissors (qrTributari: false).
  const ambQr = doc.tipus !== 'pressupost' && doc.estat !== 'esborrany' && (doc.vf || E.qrTributari !== false);
  if (ambQr && typeof window !== 'undefined' && window.qrcode) {
    try {
      const q = window.qrcode(0, 'M'); q.addData(doc.vf ? urlQrVf(doc) : urlQrNoVf(doc, E, t)); q.make();
      const n = q.getModuleCount(); const mida = 70; const cel = mida / n;
      const x0 = W - M - mida, y0 = yDre - 12 - mida;
      text('QR tributario:', W - M, yDre - 8, { mida: 7, c: GRIS, dreta: true });
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) pg.drawRectangle({ x: x0 + c * cel, y: y0 + (n - 1 - r) * cel, width: cel + 0.05, height: cel + 0.05, color: NEGRE });
      if (doc.vf) {
        text('VERI*FACTU', W - M - mida / 2, y0 - 10, { mida: 8, f: FB, centre: true });
        text('Factura verificable en la sede electrónica de la AEAT', W - M, y0 - 19, { mida: 6, c: GRIS, dreta: true });
        yDre = y0 - 24;
      } else yDre = y0 - 4;
    } catch (e) { console.warn('qr', e); }
  }
  y = Math.min(yEsq, yDre) - 14;

  // ---------- client ----------
  const detallsC = [C.nif ? `${L.nif}: ${C.nif}` : '', C.departament, C.adreca, [C.cp, C.poblacio].filter(Boolean).join(' '), [C.provincia, C.pais].filter(Boolean).join(' · '), C.email].filter(Boolean);
  const liniesC = []; for (const d of detallsC) liniesC.push(...parteix(d, 300, 9));
  const nomC = parteix(C.nom || '', 300, 11, FB);
  const altC = 22 + nomC.length * 13 + liniesC.length * 11.5 + 6;
  pg.drawRectangle({ x: M, y: y - altC, width: W - 2 * M, height: altC, color: color(COLm), borderColor: color(COLc), borderWidth: 0.8 });
  pg.drawRectangle({ x: M, y: y - altC, width: 3, height: altC, color: color(COL) });
  let yc = y - 14;
  text(L.client, M + 12, yc, { mida: 7.5, f: FB, c: color(COL) }); yc -= 14;
  for (const l of nomC) { text(l, M + 12, yc, { mida: 11, f: FB }); yc -= 13; }
  for (const l of liniesC) { text(l, M + 12, yc, { c: GRIS }); yc -= 11.5; }
  y -= altC + 14;

  if (doc.concepte) {
    const ll = parteix(doc.concepte, W - 2 * M - 70, 10);
    text(L.concepte + ':', M, y - 10, { mida: 9, f: FB, c: color(COL) });
    for (const l of ll) { text(l, M + 70, y - 10, { mida: 10 }); y -= 13; }
    y -= 6;
  }
  if (doc.tipus === 'rectificativa' && doc.motiu) {
    const ll = parteix(doc.motiu, W - 2 * M - 70, 9);
    text(L.motiu + ':', M, y - 10, { mida: 9, f: FB, c: color(COL) });
    for (const l of ll) { text(l, M + 70, y - 10, { mida: 9 }); y -= 12; }
    y -= 6;
  }

  // ---------- taula de línies ----------
  const linies = doc.linies || [];
  const ambRef = linies.some((l) => String(l.ref || '').trim());
  const ambDte = linies.some((l) => +l.dte);
  const ambIva = t.ivas.length > 1;
  const cols = [];
  if (ambRef) cols.push({ k: 'ref', w: 52, t: L.ref });
  cols.push({ k: 'desc', w: 0, t: L.desc });
  cols.push({ k: 'q', w: 46, t: L.q, dreta: true });
  cols.push({ k: 'preu', w: 62, t: L.preu, dreta: true });
  if (ambDte) cols.push({ k: 'dte', w: 38, t: L.dte, dreta: true });
  if (ambIva) cols.push({ k: 'iva', w: 36, t: L.iva, dreta: true });
  cols.push({ k: 'import', w: 72, t: L.import, dreta: true });
  const fix = cols.reduce((s, c) => s + c.w, 0);
  cols.find((c) => c.k === 'desc').w = W - 2 * M - fix;
  let xx = M; for (const c of cols) { c.x = xx; xx += c.w; }
  const PAD = 5;

  const capTaula = () => {
    pg.drawRectangle({ x: M, y: y - 18, width: W - 2 * M, height: 18, color: color(COL) });
    for (const c of cols) text(c.t, c.dreta ? c.x + c.w - PAD : c.x + PAD, y - 12.5, { mida: 8.5, f: FB, c: BLANC, dreta: c.dreta });
    y -= 18;
  };
  const peu = E.peu ? parteix(E.peu, W - 2 * M - 70, 6.5) : [];
  const RESERVA_PEU = 26 + peu.length * 8;
  const capContinuacio = () => {
    nova();
    text(E.nom, M, y - 10, { mida: 10, f: FB, c: color(COL) });
    text(`${titol} ${doc.numero || ''}`, W - M, y - 10, { mida: 10, f: FB, c: color(COL), dreta: true });
    y -= 26;
    capTaula();
  };
  capTaula();
  let zebra = false;
  for (const l of linies) {
    const desc = parteix(l.desc || '', cols.find((c) => c.k === 'desc').w - 2 * PAD, 9);
    const alt = Math.max(1, desc.length) * 11 + 8;
    if (y - alt < M + RESERVA_PEU) {
      text(L.continua + ' »', W - M, y - 12, { mida: 8, c: GRIS, dreta: true });
      capContinuacio(); zebra = false;
    }
    if (zebra) pg.drawRectangle({ x: M, y: y - alt, width: W - 2 * M, height: alt, color: color(COLm) });
    zebra = !zebra;
    const vals = {
      ref: l.ref || '', q: quant(l.q), preu: preuTxt(l.preu), dte: +l.dte ? perc(l.dte, lang) + '%' : '', iva: perc(l.iva, lang) + '%', import: diners(baseLinia(l)),
    };
    for (const c of cols) {
      if (c.k === 'desc') { desc.forEach((d, i) => text(d, c.x + PAD, y - 12 - i * 11)); continue; }
      const v = vals[c.k];
      if (c.k === 'ref') { const r = parteix(v, c.w - 2 * PAD, 8.5)[0] || ''; text(r, c.x + PAD, y - 12, { mida: 8.5, c: GRIS }); continue; }
      text(v, c.x + c.w - PAD, y - 12, { dreta: true });
    }
    y -= alt;
  }
  pg.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.8, color: color(COL) });
  y -= 14;

  // ---------- totals i pagament ----------
  const filesT = [[L.base, diners(t.base)]];
  if (!t.ivas.length) filesT.push([L.quota, diners(0)]);
  for (const g of t.ivas) {
    if (g.tipus === 0) filesT.push([L.exempt, diners(0)]);
    else filesT.push([`${L.quota} ${perc(g.tipus, lang)}%${t.ivas.length > 1 ? ' (' + diners(g.base) + ')' : ''}`, diners(g.quota)]);
  }
  if (t.irpf) filesT.push([`${L.irpf} ${perc(t.irpfPerc, lang)}%`, '-' + diners(t.irpf)]);
  const pagLinies = [];
  if (doc.pagament) {
    pagLinies.push(L.m[doc.pagament] || doc.pagament);
    // transferència: mètode, titular del compte i IBAN (com a les factures de l'app antiga)
    if ((doc.pagament === 'transferencia' || doc.pagament === 'domiciliacio') && E.iban) {
      if (E.nom) pagLinies.push(E.nom);
      pagLinies.push('IBAN : ' + E.iban);
    }
    if (doc.pagament === 'bizum' && E.bizum) pagLinies.push('Bizum: ' + E.bizum);
  }
  const notes = doc.notes ? parteix(doc.notes, 280, 8.5) : [];
  const altTotals = filesT.length * 15 + 34;
  const altEsq = (pagLinies.length ? 16 + pagLinies.length * 12 + 8 : 0) + (notes.length ? 16 + notes.length * 10.5 : 0);
  if (y - Math.max(altTotals, altEsq) < M + RESERVA_PEU) capContinuacio(), y -= 6;

  const xT = W - M - 230; let yt = y;
  for (const [k, v] of filesT) {
    text(k, xT, yt - 10, { mida: 9, c: GRIS });
    text(v, W - M - 8, yt - 10, { mida: 9.5, dreta: true });
    yt -= 15;
  }
  yt -= 4;
  pg.drawRectangle({ x: xT - 8, y: yt - 26, width: 238, height: 26, color: color(COL) });
  text(L.total, xT, yt - 17, { mida: 11, f: FB, c: BLANC });
  text(diners(t.total), W - M - 8, yt - 17.5, { mida: 13, f: FB, c: BLANC, dreta: true });

  let yp = y;
  if (pagLinies.length) {
    const altP = 16 + pagLinies.length * 12 + 4;
    pg.drawRectangle({ x: M, y: yp - altP, width: 250, height: altP, color: color(COLm), borderColor: color(COLc), borderWidth: 0.8 });
    text(L.pagament, M + 10, yp - 12, { mida: 7.5, f: FB, c: color(COL) });
    pagLinies.forEach((p, i) => text(p, M + 10, yp - 25 - i * 12, { mida: 9, f: i === 0 ? FB : F }));
    yp -= altP + 10;
  }
  if (notes.length) {
    text(L.notes, M, yp - 9, { mida: 7.5, f: FB, c: color(COL) });
    notes.forEach((n, i) => text(n, M, yp - 21 - i * 10.5, { mida: 8.5, c: GRIS }));
  }

  // ---------- peu de totes les pàgines ----------
  pagines.forEach((p, i) => {
    pg = p;
    p.drawLine({ start: { x: M, y: M + 4 + peu.length * 8 }, end: { x: W - M, y: M + 4 + peu.length * 8 }, thickness: 0.5, color: LINIA });
    peu.forEach((l, k) => text(l, M, M - 4 + (peu.length - 1 - k) * 8, { mida: 6.5, c: GRIS }));
    text(L.pagina.replace('{p}', i + 1).replace('{n}', pagines.length), W - M, M - 4, { mida: 7, c: GRIS, dreta: true });
  });

  pdf.setTitle(`${titol} ${doc.numero || ''}`.trim());
  pdf.setAuthor(net(E.nom || ''));
  pdf.setSubject(net(doc.concepte || ''));
  pdf.setCreator('Xoriguer Facturació');
  pdf.setProducer('Xoriguer Facturació (pdf-lib)');
  pdf.setLanguage(lang);
  return pdf.save({ useObjectStreams: true });
}

/** Nom de fitxer per al PDF: «Factura_2026-0001_Client.pdf». */
export function nomPdf(doc) {
  const L = TXT[doc.idioma] || TXT.ca;
  const tit = (L[doc.tipus] || L.factura).toLowerCase().replace(/^./, (c) => c.toUpperCase()).replace(/\s+/g, '_');
  const num = String(doc.numero || 'esborrany').replace(/[\\/:*?"<>|\s]+/g, '-');
  const cli = String(doc.client?.nom || '').normalize('NFC').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, '_').slice(0, 40);
  return `${tit}_${num}${cli ? '_' + cli : ''}.pdf`;
}
