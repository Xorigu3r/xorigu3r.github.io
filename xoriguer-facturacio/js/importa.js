// Importació: còpia de seguretat d'aquesta app, o les dades de l'app antiga de facturació en Python
// (dades/clients.json, productes.json, emissors.json, factures.json, config.json i config_email.json).
import { D, nouClient, nouProducte, nouEmissor, nouDocument, posaTot, posaProxim } from './dades.js';
import { numero, totals } from './calcul.js';

export const PEU_RGPD = {
  ca: "D'acord amb el RGPD i la LOPDGDD, les dades que ens proporciona amb la finalitat d'oferir-li el servei demanat romandran als nostres fitxers durant el temps que duri la relació comercial i podran ser cedides a tercers per complir obligacions legals. Pot exercir els drets d'accés, rectificació, supressió o limitació del tractament a {email}.",
  es: 'De acuerdo con el RGPD y la LOPDGDD, los datos que nos proporciona con la finalidad de ofrecerle el servicio solicitado permanecerán en nuestros ficheros durante el tiempo que dure la relación comercial y podrán ser cedidos a terceros para cumplir obligaciones legales. Puede ejercer los derechos de acceso, rectificación, supresión o limitación del tratamiento en {email}.',
  fr: 'Conformément au RGPD, les données que vous nous fournissez pour vous offrir le service demandé seront conservées pendant toute la durée de la relation commerciale et pourront être communiquées à des tiers pour respecter des obligations légales. Vous pouvez exercer vos droits d’accès, de rectification, d’effacement ou de limitation à {email}.',
  en: 'In accordance with the GDPR, the data you provide to us in order to offer you the requested service will be kept for as long as the business relationship lasts and may be disclosed to third parties to comply with legal obligations. You may exercise your rights of access, rectification, erasure or restriction at {email}.',
};

const dataIso = (s) => {
  const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(String(s || '').trim());
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) ? s : '';
};
/** «Vallmoll-43144», «43144 VALLMOLL», «08001 Barcelona» → {cp, poblacio} */
function separaCiutat(s) {
  const t = String(s || '').trim();
  const m = /(\d{5})/.exec(t);
  if (!m) return { cp: '', poblacio: t };
  return { cp: m[1], poblacio: t.replace(m[1], '').replace(/^[\s,-]+|[\s,-]+$/g, '').trim() };
}
const igual = (a, b) => String(a || '').trim().toUpperCase() === String(b || '').trim().toUpperCase();

/** Llegeix fitxers [{nom, dades}] i diu què hi ha: {copia, antiga:{clients, productes, emissors, factures, config, email}} */
export function analitza(fitxers) {
  const res = { copia: null, antiga: {}, errors: [] };
  for (const f of fitxers) {
    let j;
    try { j = JSON.parse(new TextDecoder().decode(f.dades).replace(/^﻿/, '')); } catch { res.errors.push(f.nom); continue; }
    const nom = String(f.nom || '').toLowerCase();
    if (j && j.app === 'xoriguer-facturacio') { res.copia = j; continue; }
    if (nom.includes('config_email') || (j && j.servidor && 'port' in j)) { res.antiga.email = j; continue; }
    if (nom.includes('config') || (j && 'ultim_num_factura' in j)) { res.antiga.config = j; continue; }
    if (!Array.isArray(j)) { res.errors.push(f.nom); continue; }
    const x = j[0];
    if (nom.includes('client') || (x && 'departament' in x)) res.antiga.clients = j;
    else if (nom.includes('producte') || (x && 'referencia' in x)) res.antiga.productes = j;
    else if (nom.includes('emissor') || (x && 'codi_postal' in x)) res.antiga.emissors = j;
    else if (nom.includes('factur') || Array.isArray(x) || (x && 'num_factura' in x)) res.antiga.factures = j;
    else res.errors.push(f.nom);
  }
  return res;
}

/** Restaura una còpia de seguretat d'aquesta app (ho substitueix tot). */
export function restaura(copia) { posaTot(copia); }

/** Afegeix les dades de l'app antiga (sense duplicar el que ja hi ha). Retorna un resum de quantes coses s'han afegit. */
export function afegeixAntiga(a, idioma = 'ca') {
  const r = { emissors: 0, clients: 0, productes: 0, factures: 0, numero: '' };
  for (const e of a.emissors || []) {
    if (!e?.nom || D.emissors.some((x) => igual(x.nif, e.nif) && igual(x.nom, e.nom))) continue;
    D.emissors.push(nouEmissor({
      nom: e.nom, nif: e.nif || '', adreca: e.adreca || '', cp: e.codi_postal || '', poblacio: e.poblacio || '', provincia: e.provincia || '',
      telefon: e.telefon || '', email: e.email || '', iban: e.iban || '', ivaDefecte: 10,
      peu: e.email ? PEU_RGPD[idioma].replace('{email}', e.email) : '',
    }));
    r.emissors++;
  }
  for (const c of a.clients || []) {
    if (!c?.nom || D.clients.some((x) => igual(x.nom, c.nom) && igual(x.nif, c.nif))) continue;
    const { cp, poblacio } = separaCiutat(c.ciutat);
    D.clients.push(nouClient({ nom: c.nom, nif: c.nif || '', adreca: c.adreca || '', cp, poblacio, provincia: c.provincia || '', departament: c.departament || '', email: c.email || '' }));
    r.clients++;
  }
  for (const p of a.productes || []) {
    if (!p?.nom || D.productes.some((x) => igual(x.ref, p.referencia))) continue;
    D.productes.push(nouProducte({ ref: p.referencia || '', nom: p.nom, preu: numero(p.preu), iva: p.iva == null ? 10 : +p.iva }));
    r.productes++;
  }
  const em = D.emissors[0];
  for (const f of a.factures || []) {
    const esLlista = Array.isArray(f);
    const num = esLlista ? f[0] : f.num_factura;
    if (!num || !em || D.documents.some((d) => d.numero === num && d.tipus === 'factura')) continue;
    const m = /^(\d{4})\/(\d+)$/.exec(String(num));
    const nomCli = esLlista ? f[2] : f.client;
    const cli = D.clients.find((c) => igual(c.nom, nomCli)) || null;
    let linies;
    if (!esLlista && Array.isArray(f.productes)) {
      linies = f.productes.map((p) => ({ ref: p[0] || '', desc: p[1] || '', q: +p[2] || 0, preu: numero(p[3]), dte: 0, iva: p[5] == null ? 10 : +p[5] }));
    } else {
      // l'app antiga només guardava el total: una línia amb la base (IVA del 10 %, el que feia servir)
      const total = numero(f[4]);
      linies = [{ ref: '', desc: f[3] || '', q: 1, preu: Math.round(total / 1.1 * 100) / 100, dte: 0, iva: 10 }];
    }
    const data = dataIso(esLlista ? f[1] : f.data) || `${m ? m[1] : new Date().getFullYear()}-01-01`;
    D.documents.push(nouDocument({
      tipus: 'factura', estat: 'emesa', numero: num, any: m ? +m[1] : +data.slice(0, 4), num: m ? +m[2] : 0, data,
      emissorId: em.id, emissor: { ...em, logo: '' }, clientId: cli?.id || '',
      client: cli ? { ...cli } : { nom: nomCli || '', nif: f.client_nif || '' },
      concepte: esLlista ? f[3] || '' : f.concepte || '', pagament: pagamentAntic(esLlista ? '' : f.pagament), linies, importada: true,
    }));
    r.factures++;
  }
  if (a.config?.ultim_num_factura && em) {
    // l'app antiga guardava el número de la PRÒXIMA factura
    const any = new Date().getFullYear();
    posaProxim(em.id, 'factura', any, Math.max(+a.config.ultim_num_factura || 1, 1));
    r.numero = `${any}/${String(a.config.ultim_num_factura).padStart(4, '0')}`;
  }
  return r;
}
function pagamentAntic(s) {
  const t = String(s || '').toLowerCase();
  if (t.startsWith('efect')) return 'efectiu';
  if (t.startsWith('targ')) return 'targeta';
  return 'transferencia';
}

/** Còpia de seguretat completa (JSON). */
export function copiaSeguretat() {
  return { app: 'xoriguer-facturacio', versio: 1, data: new Date().toISOString(), emissors: D.emissors, clients: D.clients, productes: D.productes, documents: D.documents, comptadors: D.comptadors, verifactu: D.verifactu };
}

// ================= PDF de l'app antiga =================
// Els PDF de l'app antiga (reportlab) porten: «Nº de Factura : 2026/0004», «Data d'emissió : 08/08/2026», «CONCEPTE: …»,
// una taula REF. | DESCRIPCIÓ | QUANTITAT | PREU | IMPORT, «Pagament: …», SUBTOTAL, IVA x% i TOTAL A PAGAR.
// liniesText: [{x, y, s}] (y creix cap amunt, com al PDF). Retorna la factura llegida o null si no ho sembla.
export function llegeixPdfAntic(items) {
  const files = new Map();
  for (const it of items) {
    const s = String(it.s || '').trim(); if (!s) continue;
    const y = Math.round(it.y);
    const k = [...files.keys()].find((yy) => Math.abs(yy - y) <= 2) ?? y;
    (files.get(k) || files.set(k, []).get(k)).push({ x: it.x, s });
  }
  const ordenades = [...files.entries()].sort((a, b) => b[0] - a[0]).map(([y, its]) => ({ y, its: its.sort((a, b) => a.x - b.x) }));
  const text = (f) => f.its.map((i) => i.s).join(' ');
  const busca = (re) => { for (const f of ordenades) { const m = re.exec(text(f)); if (m) return m; } return null; };
  const num = busca(/N[ºo°]\s*de\s*Factura\s*:?\s*(\S+)/i);
  const data = busca(/Data d'emissi[oó]\s*:?\s*(\d{1,2}\/\d{1,2}\/\d{4})/i);
  const cap = ordenades.find((f) => /DESCRIPCI/i.test(text(f)) && /QUANTITAT/i.test(text(f)));
  if (!num || !cap) return null;
  const xDe = (re) => cap.its.find((i) => re.test(i.s))?.x;
  const xDesc = xDe(/DESCRIPCI/i), xQ = xDe(/QUANTITAT/i), xPreu = xDe(/^PREU/i), xImp = xDe(/IMPORT/i);
  const iPag = ordenades.findIndex((f) => /Pagament|SUBTOTAL/i.test(text(f)));
  const linies = [];
  for (const f of ordenades.slice(ordenades.indexOf(cap) + 1, iPag < 0 ? undefined : iPag)) {
    const l = { ref: '', desc: '', q: '', preu: '', imp: '' };
    for (const i of f.its) {
      if (i.x < xDesc - 8) l.ref += (l.ref ? ' ' : '') + i.s;
      else if (i.x < xQ + 20) l.desc += (l.desc ? ' ' : '') + i.s;
      else if (i.x < xPreu) l.q += i.s;
      else if (i.x < xImp) l.preu += i.s;
      else l.imp += i.s;
    }
    if (!l.desc && !l.imp) continue;
    linies.push({ ref: l.ref.trim(), desc: l.desc.trim(), q: numero(l.q), preu: numero(l.preu), dte: 0, iva: 10, _imp: numero(l.imp) });
  }
  const iva = busca(/IVA\s*([\d.,]+)\s*%/i);
  for (const l of linies) if (iva) l.iva = numero(iva[1]);
  const total = busca(/TOTAL A PAGAR\s*([\d.,]+)/i);
  const concepte = busca(/CONCEPTE:\s*(.+)$/i);
  const pag = busca(/Pagament:\s*(.+)$/i);
  // client: el bloc de sota «DADES DEL CLIENT» (columna de la dreta)
  const iCli = ordenades.findIndex((f) => /DADES DEL CLIENT/i.test(text(f)));
  let client = null;
  if (iCli >= 0) {
    const xCli = ordenades[iCli].its.find((i) => /DADES DEL CLIENT/i.test(i.s)).x;
    const ll = [];
    for (const f of ordenades.slice(iCli + 1)) {
      if (f.y < (concepte ? ordenades.find((g) => /CONCEPTE:/i.test(text(g))).y : cap.y) + 2) break;
      const t = f.its.filter((i) => i.x >= xCli - 5).map((i) => i.s).join(' ').trim(); if (t) ll.push(t);
    }
    if (ll.length) client = { nom: ll[0], nif: ll[1] || '', resta: ll.slice(2) };
  }
  return {
    numero: num[1], data: data ? dataIso(data[1]) : '', concepte: concepte ? concepte[1].trim() : '', pagament: pagamentAntic(pag ? pag[1] : ''),
    linies, total: total ? numero(total[1]) : null, client,
  };
}

/** Afegeix (o completa) les factures llegides dels PDF antics. pdfs: [{nom, dades, llegida}] → resum. */
export function afegeixPdfsAntics(pdfs) {
  const r = { noves: 0, completades: 0, avisos: [] };
  const em = D.emissors[0];
  for (const p of pdfs) {
    const f = p.llegida;
    if (!f) { r.avisos.push(`${p.nom}: no és una factura de l'app antiga`); continue; }
    const linies = f.linies.map(({ _imp, ...l }) => l);
    const prova = { linies, irpf: 0 };
    const total = totals(prova).total / 100;
    if (f.total != null && Math.abs(total - f.total) > 0.011) r.avisos.push(`${f.numero}: el total calculat (${total.toFixed(2)}) no coincideix amb el del PDF (${f.total.toFixed(2)})`);
    const b64 = b64De(p.dades);
    let doc = D.documents.find((d) => d.tipus === 'factura' && d.numero === f.numero && (!em || d.emissorId === em.id));
    if (doc) {
      doc.linies = linies; doc.pdfOriginal = b64; doc.importada = true;
      if (f.concepte) doc.concepte = f.concepte;
      if (f.data) doc.data = f.data;
      r.completades++;
      continue;
    }
    if (!em) { r.avisos.push(`${f.numero}: cal un emissor`); continue; }
    let cli = f.client && D.clients.find((c) => (f.client.nif && igual(c.nif, f.client.nif)) || igual(c.nom, f.client.nom));
    if (!cli && f.client) {
      const [adreca = '', ciutat = '', provincia = '', departament = '', email = ''] = f.client.resta;
      const { cp, poblacio } = separaCiutat(ciutat);
      cli = nouClient({ nom: f.client.nom, nif: f.client.nif, adreca, cp, poblacio, provincia, departament, email: /@/.test(email) ? email : '' });
      D.clients.push(cli);
    }
    const m = /^(\d{4})\/(\d+)$/.exec(f.numero);
    D.documents.push(nouDocument({
      tipus: 'factura', estat: 'emesa', numero: f.numero, any: m ? +m[1] : +String(f.data).slice(0, 4), num: m ? +m[2] : 0, data: f.data || '',
      emissorId: em.id, emissor: { ...em, logo: '' }, clientId: cli?.id || '', client: cli ? { ...cli } : { nom: '' },
      concepte: f.concepte, pagament: f.pagament, linies, importada: true, pdfOriginal: b64, idioma: 'ca',
    }));
    r.noves++;
  }
  return r;
}
function b64De(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
