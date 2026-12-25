// XORIGUER CLUB · gestió (1.3.0): vent sobre el recorregut (interfície; la lògica és a club.js), remesa SEPA de quotes,
// marxa organitzada pel club i assemblea amb el llibre d'actes.
// La part pura (XGestio) es prova amb Node (proves/prova.mjs). La interfície (XGestioUI) la connecta app.js amb les seves
// eines (el, dialeg, desa...): XGestioUI(ctx) -> {extraSortida, campsSepa, targetaSepaClub, remesa, pintaMarxa, pintaAssemblea, avisosInici, ...}.
// On van les dades (sincronització, js/sinc.js):
//   - IBAN i mandat del soci: s.sepa = {titular, iban, ref, data, usat, pendent} -> privat (PRIVATS: registre sp:, clau de tresoreria).
//   - Creditor SEPA del club: D.club.sepa = {nom, id, iban, bic} (registre club; no surt a pb).
//   - Marxa organitzada: dins de la sortida (tipus 'marxa'), s.org = {fcc, tasques, punts, inscrits, places} (registre sr:, àmbit act:
//     els caps de grup també hi poden escriure). No surt a pb ni als enllaços #s= (que trien els camps un per un).
//   - Assemblees i actes: D.club.assemblees (registre club, àmbit club: només admin i junta hi escriuen).
'use strict';
const textVots = r => T('{s} a favor', { s: r.si }) + ', ' + T('{n} en contra', { n: r.no }) + ', ' + (r.abst === 1 ? T('1 abstenció') : T('{a} abstencions', { a: r.abst }));
(function (arrel) {
const XC = arrel.XClub || (typeof require === 'function' ? require('./club.js') : null);

// ------------------------------------------------------------------ SEPA (copiat de Xoriguer Futbol, js/gestio.js)
const netIban = t => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const lletresANum = s => s.replace(/[A-Z]/g, c => String(c.charCodeAt(0) - 55));
function mod97(num) { let r = 0; for (let i = 0; i < num.length; i += 7) r = +(String(r) + num.slice(i, i + 7)) % 97; return r; }
function ibanValid(t) {
  const s = netIban(t);
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(s)) return false;
  if (s.startsWith('ES') && s.length !== 24) return false;
  return mod97(lletresANum(s.slice(4) + s.slice(0, 4))) === 1;
}
const ibanBonic = t => netIban(t).replace(/(.{4})/g, '$1 ').trim();
// l'IBAN tapat (només els 4 últims): per a llistes
const ibanTapat = t => { const s = netIban(t); return s ? s.slice(0, 4) + ' **** ' + s.slice(-4) : ''; };
// identificador de creditor SEPA (AT-02) a partir del NIF del club: ES + control + 000 + NIF
function idCreditor(nif, pais = 'ES', sufix = '000') {
  const n = netIban(nif);
  if (!n) return '';
  const c = 98 - mod97(lletresANum(n + pais + '00'));
  return pais + String(c).padStart(2, '0') + sufix + n;
}
// comprova un identificador de creditor: país, control (sense el codi de negoci de 3 caràcters) i, a Espanya, NIF de 9
function idCreditorValid(id) {
  const s = netIban(id);
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{3}[A-Z0-9]{1,28}$/.test(s)) return false;
  if (s.startsWith('ES') && s.length !== 16) return false;
  return 98 - mod97(lletresANum(s.slice(7) + s.slice(0, 2) + '00')) === +s.slice(2, 4);
}
const xml = t => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// el banc només accepta lletres llatines bàsiques: es treuen els accents i els caràcters estranys
const sepaTxt = (t, max) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ç/gi, 'c').replace(/[^A-Za-z0-9 /\-?:().,'+]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const imp = x => (Math.round(x * 100) / 100).toFixed(2);
// remesa = {id, data (càrrec), creditor: {nom, iban, bic, id}, rebuts: [{id, nom (titular), iban, mandat, dataMandat, seq: 'FRST'|'RCUR', import, concepte}]}
function remesaXml(r, ara = new Date()) {
  const errors = [];
  if (!r.creditor || !ibanValid(r.creditor.iban)) errors.push('iban-club');
  if (!r.creditor || !r.creditor.id) errors.push('id-creditor');
  for (const x of r.rebuts) if (!ibanValid(x.iban)) errors.push('iban:' + x.id);
  if (!r.rebuts.length) errors.push('buida');
  if (errors.length) { const e = new Error('sepa'); e.errors = errors; throw e; }
  const total = r.rebuts.reduce((a, x) => a + x.import, 0);
  const msg = sepaTxt(r.id, 35);
  const grups = ['FRST', 'RCUR'].map(seq => r.rebuts.filter(x => x.seq === seq)).filter(g => g.length);
  const bic = netIban(r.creditor.bic);
  const agent = b => (b ? `<FinInstnId><BIC>${xml(b)}</BIC></FinInstnId>` : '<FinInstnId><Othr><Id>NOTPROVIDED</Id></Othr></FinInstnId>');
  const L = [];
  L.push('<?xml version="1.0" encoding="UTF-8"?>');
  L.push('<Document xmlns="urn:iso:std:iso:20022:tech:xsd:pain.008.001.02" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">');
  L.push('<CstmrDrctDbtInitn>');
  L.push(`<GrpHdr><MsgId>${xml(msg)}</MsgId><CreDtTm>${ara.toISOString().slice(0, 19)}</CreDtTm><NbOfTxs>${r.rebuts.length}</NbOfTxs><CtrlSum>${imp(total)}</CtrlSum>`
    + `<InitgPty><Nm>${xml(sepaTxt(r.creditor.nom, 70))}</Nm><Id><OrgId><Othr><Id>${xml(r.creditor.id)}</Id></Othr></OrgId></Id></InitgPty></GrpHdr>`);
  grups.forEach((g, i) => {
    const sub = g.reduce((a, x) => a + x.import, 0);
    L.push(`<PmtInf><PmtInfId>${xml(sepaTxt(r.id + '-' + (i + 1), 35))}</PmtInfId><PmtMtd>DD</PmtMtd><BtchBookg>true</BtchBookg><NbOfTxs>${g.length}</NbOfTxs><CtrlSum>${imp(sub)}</CtrlSum>`
      + `<PmtTpInf><SvcLvl><Cd>SEPA</Cd></SvcLvl><LclInstrm><Cd>CORE</Cd></LclInstrm><SeqTp>${g[0].seq}</SeqTp></PmtTpInf>`
      + `<ReqdColltnDt>${xml(r.data)}</ReqdColltnDt><Cdtr><Nm>${xml(sepaTxt(r.creditor.nom, 70))}</Nm></Cdtr>`
      + `<CdtrAcct><Id><IBAN>${netIban(r.creditor.iban)}</IBAN></Id></CdtrAcct><CdtrAgt>${agent(bic)}</CdtrAgt><ChrgBr>SLEV</ChrgBr>`
      + `<CdtrSchmeId><Id><PrvtId><Othr><Id>${xml(netIban(r.creditor.id))}</Id><SchmeNm><Prtry>SEPA</Prtry></SchmeNm></Othr></PrvtId></Id></CdtrSchmeId>`);
    for (const x of g) {
      L.push(`<DrctDbtTxInf><PmtId><EndToEndId>${xml(sepaTxt(x.id, 35))}</EndToEndId></PmtId><InstdAmt Ccy="EUR">${imp(x.import)}</InstdAmt>`
        + `<DrctDbtTx><MndtRltdInf><MndtId>${xml(sepaTxt(x.mandat, 35))}</MndtId><DtOfSgntr>${xml(x.dataMandat)}</DtOfSgntr></MndtRltdInf></DrctDbtTx>`
        + `<DbtrAgt><FinInstnId><Othr><Id>NOTPROVIDED</Id></Othr></FinInstnId></DbtrAgt><Dbtr><Nm>${xml(sepaTxt(x.nom, 70))}</Nm></Dbtr>`
        + `<DbtrAcct><Id><IBAN>${netIban(x.iban)}</IBAN></Id></DbtrAcct><RmtInf><Ustrd>${xml(sepaTxt(x.concepte, 140))}</Ustrd></RmtInf></DrctDbtTxInf>`);
    }
    L.push('</PmtInf>');
  });
  L.push('</CstmrDrctDbtInitn></Document>');
  return { xml: L.join('\n'), total: Math.round(total * 100) / 100, n: r.rebuts.length };
}
// la referència del mandat per defecte: XC + número de soci (o l'id)
const refMandat = s => sepaTxt('XC' + String((s && (s.num || s.id)) || '').toUpperCase(), 35).replace(/\s/g, '');
// té domiciliació: IBAN vàlid i data del mandat
const domiciliat = s => !!(s && s.sepa && ibanValid(s.sepa.iban) && /^\d{4}-\d{2}-\d{2}$/.test(s.sepa.data || ''));
// qui es pot cobrar en una remesa de quotes de la temporada t: actius, sense la quota pagada i amb un import (preu del seu tipus)
// -> {llest: [{soci, import, seq, pendent}], sense: [soci] (sense domiciliació), pendents: [soci] (ja en una remesa per confirmar)}
function candidatsRemesa(D, t, preus) {
  const out = { llest: [], sense: [], pendents: [] };
  for (const s of (D && D.socis) || []) {
    if (!s || s.actiu === false || XC.quotaPagada(s, t)) continue;
    const p = +((preus || {})[s.tipus || 'ciclista']) || 0;
    if (!(p > 0)) continue;
    if (s.sepa && s.sepa.pendent && s.sepa.pendent.t === t) { out.pendents.push(s); continue; }
    if (!domiciliat(s)) { out.sense.push(s); continue; }
    out.llest.push({ soci: s, import: Math.round(p * 100) / 100, seq: s.sepa.usat ? 'RCUR' : 'FRST' });
  }
  return out;
}
// els rebuts de la remesa a partir dels candidats triats
function rebutsRemesa(triats, concepte, idRemesa) {
  return triats.map((x, i) => ({ id: sepaTxt(idRemesa + '-' + (i + 1), 35).replace(/\s/g, ''), nom: (x.soci.sepa.titular || x.soci.nom || ''), iban: netIban(x.soci.sepa.iban),
    mandat: x.soci.sepa.ref || refMandat(x.soci), dataMandat: x.soci.sepa.data, seq: x.seq, import: x.import, concepte, soci: x.soci.id }));
}
// remeses pendents de confirmar (agrupades): [{id, t, data, n, total, socis: [soci]}]
function remesesPendents(D) {
  const m = new Map();
  for (const s of (D && D.socis) || []) {
    const p = s && s.sepa && s.sepa.pendent;
    if (!p || !p.id) continue;
    if (!m.has(p.id)) m.set(p.id, { id: p.id, t: p.t, data: p.data, n: 0, total: 0, socis: [] });
    const r = m.get(p.id); r.n++; r.total = Math.round((r.total + (+p.import || 0)) * 100) / 100; r.socis.push(s);
  }
  return [...m.values()].sort((a, b) => String(b.data).localeCompare(String(a.data)));
}

// ------------------------------------------------------------------ marxa organitzada pel club
// Dies hàbils (Llei 39/2015): ni dissabtes, ni diumenges, ni festius. Festius de Catalunya (els locals no hi són: orientatiu).
function pasqua(a) {   // diumenge de Pasqua (algorisme gregorià anònim)
  const b = a % 19, c = Math.floor(a / 100), d = a % 100, e = Math.floor(c / 4), f = c % 4, g = Math.floor((c + 8) / 25), h = Math.floor((c - g + 1) / 3);
  const i = (19 * b + c - e - h + 15) % 30, k = Math.floor(d / 4), l = d % 4, m = (32 + 2 * f + 2 * k - i - l) % 7, n = Math.floor((b + 11 * i + 22 * m) / 451);
  const mes = Math.floor((i + m - 7 * n + 114) / 31), dia = ((i + m - 7 * n + 114) % 31) + 1;
  return new Date(a, mes - 1, dia);
}
function festius(any) {
  const f = new Set(['01-01', '01-06', '05-01', '06-24', '08-15', '09-11', '10-12', '11-01', '12-06', '12-08', '12-25', '12-26'].map(x => any + '-' + x));
  const p = pasqua(any), sum = n => { const d = new Date(p); d.setDate(d.getDate() + n); return XC.diaISO(d); };
  f.add(sum(-2)); f.add(sum(1));
  return f;
}
const esHabil = d => { const w = d.getDay(); return w !== 0 && w !== 6 && !festius(d.getFullYear()).has(XC.diaISO(d)); };
// el darrer dia per fer un tràmit n dies (hàbils o naturals) abans de `dia` (sense comptar el dia mateix)
function diaLimit(dia, n, habils) {
  const d = XC.dataDe(dia);
  if (!habils) { d.setDate(d.getDate() - n); return XC.diaISO(d); }
  let k = 0;
  while (k < n) { d.setDate(d.getDate() - 1); if (esHabil(d)) k++; }
  return XC.diaISO(d);
}
// les tasques de sempre (els textos són a la interfície). dies: abans de la marxa; habils: dies hàbils; fcc: només si es fa amb la federació
const TASQUES_MARXA = [
  { k: 'fcc', dies: 60, fcc: true }, { k: 'sct', dies: 30, habils: true }, { k: 'ajuntaments', dies: 45 }, { k: 'rc', dies: 30 },
  { k: 'ambulancia', dies: 30 }, { k: 'avituallaments', dies: 14 }, { k: 'voluntaris', dies: 10 }, { k: 'llicencies', dies: 3 }, { k: 'senyalitzacio', dies: 1 },
];
const ESTATS_TASCA = ['pendent', 'encurs', 'fet', 'nocal'];
function tasquesMarxa(fcc) {
  return TASQUES_MARXA.filter(t => !t.fcc || fcc).map(t => ({ id: t.k, k: t.k, dies: t.dies, habils: !!t.habils, resp: '', estat: 'pendent', nota: '' }));
}
const limitTasca = (dia, t) => (t && t.limit ? t.limit : diaLimit(dia, +t.dies || 0, !!t.habils));
// cada tasca amb el límit i com va: {..., limit, tard, aviat, feta}
function estatTasques(s, avui) {
  const a = avui || XC.diaISO(new Date());
  return ((s && s.org && s.org.tasques) || []).filter(t => t && typeof t === 'object').map(t => {
    const limit = limitTasca(s.dia, t), feta = t.estat === 'fet' || t.estat === 'nocal';
    return { ...t, limit, feta, tard: !feta && limit < a, aviat: !feta && limit >= a && XC.diesFins(limit, XC.dataDe(a)) <= 7 };
  }).sort((x, y) => x.limit.localeCompare(y.limit));
}
// les marxes que organitza el club (sortides amb s.org), de la més propera a la més llunyana
const marxes = D => ((D && D.sortides) || []).filter(s => s && s.org && typeof s.org === 'object').sort((a, b) => String(a.dia).localeCompare(String(b.dia)));
// marxes per venir amb tasques que van tard: [{s, n}]
function tasquesTard(D, avui) {
  const a = avui || XC.diaISO(new Date());
  return marxes(D).filter(s => s.dia >= a && s.estat !== 'anullada').map(s => ({ s, n: estatTasques(s, a).filter(t => t.tard).length })).filter(x => x.n);
}
// inscrits: {n, places, federats, dia (llicència de dia), pagats, perRecorregut: {nom: n}}
function resumInscrits(s) {
  const l = ((s && s.org && s.org.inscrits) || []).filter(x => x && typeof x === 'object');
  const per = {};
  for (const x of l) { const k = x.recorregut || '–'; per[k] = (per[k] || 0) + 1; }
  return { n: l.length, places: +((s && s.org && s.org.places) || 0), federats: l.filter(x => x.llicencia !== 'dia').length, dia: l.filter(x => x.llicencia === 'dia').length,
    pagats: l.filter(x => x.pagat).length, perRecorregut: per };
}

// ------------------------------------------------------------------ assemblea i llibre d'actes
// a = {id, tipus, data, hora, lloc, ordre: [text], assistents: {soci: {p: 'present'|'representat', per}}, votacions: [{id, text, vots: {soci: 'si'|'no'|'abst'}}],
//      acords, acta: {num, tancada, quan, secretari: {nom, firma}, president: {nom, firma}}}
// Poden ser-hi els socis actius amb la quota de la temporada pagada. Si l'assemblea és dins dels dies de gràcia de les quotes
// (D.club.graciaQuotes, 60) des de l'inici de la temporada, també val la de la temporada d'abans.
function temporadesAssemblea(D, dia) {
  const club = (D && D.club) || {}, mes = club.mesTemporada || 1, t = XC.temporadaDe(dia, mes);
  const gr = Number.isFinite(+club.graciaQuotes) && club.graciaQuotes !== '' && club.graciaQuotes !== null ? +club.graciaQuotes : 60;
  const ini = XC.limitsTemporada(t, mes).ini;
  return -XC.diesFins(ini, XC.dataDe(dia)) < gr ? [t, String(+t - 1)] : [t];
}
const elegibles = (D, t) => { const ts = [].concat(t); return ((D && D.socis) || []).filter(s => s && s.actiu !== false && ts.some(x => XC.quotaPagada(s, x))); };
// qui pot votar: els presents i els representats (el representant hi ha de ser)
function votants(a) {
  const as = (a && a.assistents) || {};
  return Object.keys(as).filter(id => as[id] && (as[id].p === 'present' || (as[id].p === 'representat' && as[as[id].per] && as[as[id].per].p === 'present')));
}
function recompte(a) {
  const as = (a && a.assistents) || {};
  const presents = Object.keys(as).filter(id => as[id] && as[id].p === 'present').length;
  return { presents, representats: votants(a).length - presents, total: votants(a).length };
}
// resultat d'una votació (només compten els vots dels que poden votar): {si, no, abst, sense, aprovada}
function resultatVotacio(a, v) {
  const r = { si: 0, no: 0, abst: 0, sense: 0 };
  const vots = (v && v.vots) || {};
  for (const id of votants(a)) { const x = vots[id]; if (x === 'si' || x === 'no' || x === 'abst') r[x]++; else r.sense++; }
  r.aprovada = r.si > r.no;
  return r;
}
// llibre d'actes: les tancades, per ordre de data, numerades
const llibreActes = D => (((D && D.club && D.club.assemblees) || []).filter(a => a && a.acta && a.acta.tancada)
  .sort((x, y) => (String(x.data) + (x.hora || '')).localeCompare(String(y.data) + (y.hora || ''))));
const seguentActa = D => llibreActes(D).reduce((m, a) => Math.max(m, +a.acta.num || 0), 0) + 1;

// ------------------------------------------------------------------ comptes de l'exercici (any natural)
function resumComptes(comptes, any) {
  const a = String(any), l = (comptes || []).filter(m => m && Number.isFinite(+m.import));
  const de = l.filter(m => String(m.data).startsWith(a));
  const perCat = {};
  for (const m of de) { const k = m.categoria || 'altres'; perCat[k] = perCat[k] || { ing: 0, desp: 0 }; if (+m.import > 0) perCat[k].ing += +m.import; else perCat[k].desp -= +m.import; }
  const r2 = x => Math.round(x * 100) / 100;
  for (const k in perCat) { perCat[k].ing = r2(perCat[k].ing); perCat[k].desp = r2(perCat[k].desp); }
  const ing = r2(de.filter(m => +m.import > 0).reduce((t, m) => t + +m.import, 0)), desp = r2(de.filter(m => +m.import < 0).reduce((t, m) => t - +m.import, 0));
  const inici = r2(l.filter(m => String(m.data) < a + '-01-01').reduce((t, m) => t + +m.import, 0));
  return { any: a, ing, desp, resultat: r2(ing - desp), saldoInici: inici, saldoFi: r2(inici + ing - desp), perCat, n: de.length };
}

const API = { netIban, ibanValid, ibanBonic, ibanTapat, idCreditor, idCreditorValid, sepaTxt, remesaXml, refMandat, domiciliat, candidatsRemesa, rebutsRemesa, remesesPendents,
  pasqua, festius, esHabil, diaLimit, TASQUES_MARXA, ESTATS_TASCA, tasquesMarxa, limitTasca, estatTasques, marxes, tasquesTard, resumInscrits,
  temporadesAssemblea, elegibles, votants, recompte, resultatVotacio, llibreActes, seguentActa, resumComptes };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
arrel.XGestio = API;
if (typeof document === 'undefined') return;

// ================================================================== interfície
// ctx: les eines d'app.js (vegeu app.js, «gestió»)
arrel.XGestioUI = function (c) {
const G = API, { el, ic, boto, fills, avis, dialeg, confirma, baixa, camp, entrada, selector, xip, titolVista, nf, eur } = c;
const D = () => c.D;
const esc = t => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dataCurta = d => (d ? new Date(d + 'T12:00').toLocaleDateString(c.L) : '');
const sumaDies = (dia, n) => { const d = XC.dataDe(dia); d.setDate(d.getDate() + n); return XC.diaISO(d); };
const segments = (opcions, valor, canvi) => {
  const n = el('div', { class: 'segments' });
  for (const [k, t] of opcions) n.append(el('button', { type: 'button', class: k === valor ? 'on' : '', onclick: () => { n.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === k)); canvi(k); }, 'data-k': k }, t));
  return n;
};
const enllac = (url, text) => el('a', { class: 'b pla petit', href: url, target: '_blank', rel: 'noopener' }, ic('dreta'), el('span', {}, text));
// pàgina per imprimir (o desar en PDF des del navegador): paper blanc
const pagina = (titol, cos) => '<!doctype html><html lang="' + c.L + '"><head><meta charset="utf-8"><title>' + esc(titol) + '</title><style>'
  + 'body{font:15px/1.5 system-ui,sans-serif;color:#1E2A3B;max-width:780px;margin:30px auto;padding:0 20px}h1{font-size:1.5rem}h2{font-size:1.15rem;margin-top:1.6em;border-bottom:2px solid #FFA82E}'
  + 'table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #ccc;padding:5px 8px;text-align:left}td.n,th.n{text-align:right}.firmes{display:flex;gap:40px;margin-top:30px}.firmes div{flex:1}'
  + '.firmes img{height:70px;display:block}.peu{color:#667;font-size:.85rem;margin-top:30px}.acta{page-break-after:always}pre{white-space:pre-wrap;font:inherit}@media print{body{margin:0}}</style></head><body>'
  + cos + '</body></html>';

// ================================================================== 1. vent sobre el recorregut
const PREV = new Map();
async function previsioVent(zones, dia) {
  const url = XC.urlVent(zones, dia), ara = Date.now(), x = PREV.get(url);
  if (x && ara - x.t < 3600e3) return x.p;
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 10000);
  try {
    const r = await fetch(url, { signal: ac.signal });
    if (!r.ok) throw new Error('vent');
    const j = await r.json(), p = (Array.isArray(j) ? j : [j]).map(o => o && o.hourly);
    PREV.set(url, { t: ara, p }); if (PREV.size > 30) PREV.delete(PREV.keys().next().value);
    return p;
  } finally { clearTimeout(tm); }
}
function franja(trams) {
  const cv = el('canvas', { class: 'franja-vent', 'aria-label': T('Vent de cara o d\'esquena al llarg del recorregut') });
  const km = trams.length ? trams[trams.length - 1].d1 : 1;
  const dibuixa = () => {
    if (!cv.isConnected || !cv.clientWidth) return;
    const r = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    cv.width = Math.round(w * r); cv.height = Math.round(h * r);
    const x = cv.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h);
    const ml = 34, W = w - ml - 8;
    for (const t of trams) { x.fillStyle = XC.colorVent(t.cara); x.fillRect(ml + t.d0 / km * W, 0, Math.max(1, (t.d1 - t.d0) / km * W + 0.5), 12); }
    x.fillStyle = '#8E99AA'; x.font = '11px system-ui';
    const pas = [5, 10, 20, 25, 50].find(p => km / p <= 8) || 100;
    for (let k = 0; k <= km; k += pas) x.fillText(k + '', ml + k / km * W - 4, 25);
  };
  requestAnimationFrame(dibuixa);
  new ResizeObserver(dibuixa).observe(cv);
  return cv;
}
const textResum = (R, kmh) => {
  const r = R.resum, t = r.tram, v = Math.round(Math.max(r.cara1, r.cara2));
  const txt = [];
  if (r.tipus === 'fluix') txt.push(T('Vent fluix: no hi influirà gaire.'));
  else if (r.tipus === 'cara') txt.push(T('Vent de cara gairebé tot el recorregut (uns {v} km/h).', { v }));
  else if (r.tipus === 'cara-tornada') txt.push(t && t.d1 > r.km / 2 ? T('Tornada amb vent de cara de {v} km/h entre els km {a} i {b}.', { v: t.v, a: t.d0, b: t.d1 }) : T('Tornada amb vent de cara (uns {v} km/h).', { v: Math.round(r.cara2) }));
  else if (r.tipus === 'cara-anada') txt.push(t ? T('Anada amb vent de cara de {v} km/h entre els km {a} i {b}; tornada més fàcil.', { v: t.v, a: t.d0, b: t.d1 }) : T('Anada amb vent de cara; tornada més fàcil.'));
  else if (r.tipus === 'esquena-tornada') txt.push(T('Vent d\'esquena a la tornada.'));
  else txt.push(t ? T('Vent de cara de {v} km/h entre els km {a} i {b}.', { v: t.v, a: t.d0, b: t.d1 }) : T('Vent variable, sense trams llargs de cara.'));
  if (r.ratxa >= 40) txt.push(T('Ratxes de fins a {r} km/h.', { r: r.ratxa }));
  return txt.join(' ');
};
const ROBA = () => ({ hivern: T('Roba d\'hivern: jaqueta, guants llargs i camals.'), manguitos: T('Porteu manguitos, camals i armilla.'), armilla: T('Porteu armilla per a la baixada.') });
function ventSortida(s) {
  const d = XC.diesFins(s.dia);
  if (d < 0 || d > 15 || s.estat === 'anullada') return null;
  const grups = (s.grups || []).map(g => ({ g, G: c.grup(g.id), R: c.ruta(g.ruta) })).filter(x => x.G && x.R && Array.isArray(x.R.punts) && x.R.punts.length > 10);
  if (!grups.length) return null;
  const cos = el('div', {}, el('p', { class: 'ajuda petit' }, T('Mirant el vent...')));
  const caixa = el('div', { class: 'targeta vent-ruta', style: 'background:var(--camp);box-shadow:none;margin-top:12px' }, el('h3', {}, ic('vent'), T('Vent sobre el recorregut')), cos);
  (async () => {
    // una sola petició per a totes les rutes: les zones (i el punt més alt) de cada una, sense repetir
    const rutes = [...new Set(grups.map(x => x.R))], totes = [], ix = new Map(), zonesDe = new Map();
    for (const R of rutes) {
      const z = XC.zonesVent(R.punts, 5);
      zonesDe.set(R.id, z);
      for (const zz of z) { const k = zz.lat + ',' + zz.lon + ',' + zz.ele; if (!ix.has(k)) { ix.set(k, totes.length); totes.push(zz); } }
    }
    let prev;
    try { prev = await previsioVent(totes, s.dia); } catch (e) { fills(cos, el('p', { class: 'ajuda petit' }, T('No s\'ha pogut consultar el vent (cal connexió).'))); return; }
    const inici = XC.dataDe(s.dia, s.hora).getTime(), nodes = [];
    for (const { g, G: Gr, R } of grups) {
      const z = zonesDe.get(R.id), pv = z.map(zz => prev[ix.get(zz.lat + ',' + zz.lon + ',' + zz.ele)]);
      const hores = XC.tempsPrevist(R.km, R.desn, Gr.mitjana, R.tipus), kmh = hores ? R.km / hores : Gr.mitjana;
      const A = XC.analitzaVent(R.punts, { inici, kmh, zones: z, prev: pv });
      if (!A) continue;
      const hora = ms => new Date(ms).toLocaleTimeString(c.L, { hour: '2-digit', minute: '2-digit' });
      nodes.push(el('div', { style: 'margin-top:10px' },
        el('div', { class: 'nom', style: 'display:flex;gap:6px;align-items:center;font-weight:700' }, c.puntGrup(Gr), Gr.nom, el('span', { class: 'gris2', style: 'font-weight:600' }, '· ' + R.nom)),
        el('p', { style: 'margin:4px 0' }, textResum(A, kmh)),
        A.revers ? el('div', { class: 'avis-quadre' }, ic('actualitza'), el('span', {}, A.revers.cara3 <= 0 ? T('Feu la volta al revés: acabaríeu amb vent d\'esquena.')
          : T('Feu la volta al revés: l\'últim terç tindria {v} km/h de vent de cara en lloc de {w}.', { v: Math.round(A.revers.cara3), w: Math.round(A.resum.cara3) }))) : null,
        c.perfil(R.punts), franja(A.trams),
        A.cim ? el('p', { class: 'ajuda petit', style: 'margin:6px 0 0' }, T('Al punt més alt ({e} m, km {d}, cap a les {h}): {t} °C.', { e: nf(A.cim.ele), d: A.cim.d, h: hora(A.cim.ms), t: A.cim.temp })
          + (A.tempInici !== null ? ' ' + T('A la sortida: {t} °C.', { t: A.tempInici }) : '')) : null,
        A.roba ? el('p', { class: 'avis-temps' }, ic('alerta'), ROBA()[A.roba]) : null));
    }
    if (!nodes.length) { fills(cos, el('p', { class: 'ajuda petit' }, T('Encara no hi ha previsió de vent per a aquest dia.'))); return; }
    fills(cos, nodes,
      el('div', { class: 'xips', style: 'margin-top:10px' }, [['#E5484D', T('De cara fort')], ['#FFA82E', T('De cara')], ['#8E99AA', T('Lateral o fluix')], ['#4CC38A', T('D\'esquena')]]
        .map(([col, t]) => el('span', { class: 'xip' }, el('span', { class: 'punt-grup', style: 'background:' + col }), t))),
      el('p', { class: 'ajuda petit', style: 'margin:8px 0 0' }, T('Orientatiu: amb la mitjana del grup i la previsió d\'Open-Meteo per hores i zones.')));
  })();
  return caixa;
}
// el que s'afegeix a la fitxa d'una sortida: el vent i, a les marxes, l'organització
function extraSortida(s, tanca) {
  const org = s.tipus === 'marxa' && c.esJunta() && !c.MODE_SOCI() ? el('div', { class: 'botons', style: 'margin-top:10px' },
    s.org ? boto(T('Organització de la marxa'), 'llista', () => { tanca(); obreMarxa(s); }, 'sec')
      : boto(T('L\'organitza el club'), 'llista', () => { s.org = nouOrg(false); c.desa(); tanca(); obreMarxa(s); }, 'sec petit')) : null;
  return el('div', {}, ventSortida(s), org);
}

// ================================================================== 2. remesa SEPA de quotes
// a la fitxa del soci (junta): titular, IBAN, referència i data del mandat. Va a s.sepa (privat: sp:, clau de tresoreria).
function campsSepa(s) {
  const sp = s.sepa || {};
  const tit = entrada(sp.titular || '', { maxlength: 70, placeholder: T('Si no és el soci (p. ex. el tutor)') });
  const iban = entrada(sp.iban ? G.ibanBonic(sp.iban) : '', { maxlength: 42, placeholder: 'ES00 0000 0000 0000 0000 0000', autocapitalize: 'characters', spellcheck: 'false' });
  const ref = entrada(sp.ref || '', { maxlength: 35, placeholder: T('Es posa sola') });
  const data = entrada(sp.data || '', { type: 'date' });
  const estat = el('small');
  const mira = () => { const v = iban.value.trim(); estat.textContent = !v ? T('Sense domiciliació.') : G.ibanValid(v) ? T('IBAN correcte.') : T('L\'IBAN no és correcte (dígits de control).'); estat.style.color = !v ? '' : G.ibanValid(v) ? 'var(--verd)' : '#ff9a9d'; };
  iban.oninput = mira; mira();
  const node = el('div', {}, el('h2', {}, ic('euro'), T('Domiciliació bancària (SEPA)')),
    el('p', { class: 'ajuda petit' }, T('Dades privades: només les veu la junta (xifrades amb la clau de tresoreria). No surten mai a l\'enllaç del soci, al CSV ni als enllaços compartits.')),
    el('div', { class: 'camps dos' }, camp(T('IBAN'), iban, estat), camp(T('Titular del compte'), tit), camp(T('Referència del mandat'), ref), camp(T('Data de signatura del mandat'), data)),
    sp.usat ? el('p', { class: 'ajuda petit' }, T('Primer cobrament: {d}.', { d: dataCurta(sp.usat) })) : null);
  return {
    node,
    valida: () => {
      const v = iban.value.trim();
      if (!v) return true;
      if (!G.ibanValid(v)) { avis(T('L\'IBAN no és correcte (dígits de control).')); return false; }
      if (!data.value) { avis(T('Posa la data de signatura del mandat.')); return false; }
      return true;
    },
    aplica: (x, x0) => {
      const v = iban.value.trim();
      if (!v) { delete x.sepa; if (x0) delete x0.sepa; return; }
      const nou = G.netIban(v) !== G.netIban(sp.iban);
      x.sepa = { ...sp, titular: tit.value.trim(), iban: G.netIban(v), ref: ref.value.trim() || G.refMandat(x), data: data.value };
      // un compte nou: el primer cobrament torna a ser FRST
      if (nou) delete x.sepa.usat;
    },
  };
}
// a «El club» (junta): el creditor SEPA
function targetaSepaClub() {
  const cl = c.D.club, sp = { ...(cl.sepa || {}) };
  const nom = entrada(sp.nom || cl.nom || '', { maxlength: 70 }), id = entrada(sp.id || '', { maxlength: 35, placeholder: 'ES00000G00000000', autocapitalize: 'characters' });
  const iban = entrada(sp.iban ? G.ibanBonic(sp.iban) : '', { maxlength: 42, placeholder: 'ES00 0000 0000 0000 0000 0000', autocapitalize: 'characters' }), bic = entrada(sp.bic || '', { maxlength: 11, placeholder: T('Opcional') });
  const eId = el('small'), eIban = el('small');
  const mira = () => {
    const a = id.value.trim(), b = iban.value.trim();
    eId.textContent = !a ? T('L\'identificador de creditor SEPA te\'l dona el banc (es fa a partir del NIF del club).') : G.idCreditorValid(a) ? T('Identificador correcte.') : T('L\'identificador no és correcte.');
    eId.style.color = !a ? '' : G.idCreditorValid(a) ? 'var(--verd)' : '#ff9a9d';
    eIban.textContent = !b ? '' : G.ibanValid(b) ? T('IBAN correcte.') : T('L\'IBAN no és correcte (dígits de control).');
    eIban.style.color = G.ibanValid(b) ? 'var(--verd)' : '#ff9a9d';
  };
  const desa = () => {
    mira();
    cl.sepa = { nom: nom.value.trim(), id: G.netIban(id.value), iban: G.netIban(iban.value), bic: G.netIban(bic.value) };
    c.desa();
  };
  [nom, id, iban, bic].forEach(x => { x.onchange = desa; x.oninput = mira; });
  mira();
  const nif = async () => {
    const n = entrada('', { maxlength: 12, placeholder: 'G00000000' });
    const ok = await dialeg(T('Identificador a partir del NIF'), el('div', {}, camp(T('NIF del club'), n), el('p', { class: 'ajuda petit' }, T('Normalment és ES + dos dígits de control + 000 + el NIF. Confirma-ho amb el banc: el sufix pot no ser 000.'))),
      [[T('Cancel·la'), false], [T('Calcula'), () => (n.value.trim() ? true : undefined)]]);
    if (ok) { id.value = G.idCreditor(n.value); desa(); }
  };
  return el('div', { class: 'targeta' }, el('h3', {}, ic('euro'), T('Domiciliació de quotes (SEPA)')),
    el('div', { class: 'camps dos' }, camp(T('Nom del creditor'), nom), camp(T('Identificador de creditor SEPA'), id, eId), camp(T('IBAN del club'), iban, eIban), camp(T('BIC del banc'), bic)),
    el('div', { class: 'botons' }, boto(T('Calcula-ho a partir del NIF'), 'euro', nif, 'sec petit'), boto(T('Remesa de quotes'), 'baixa', () => remesa(), 'pla petit')));
}
// la remesa: tria temporada i socis, genera el fitxer pain.008.001.02 i, quan el banc ho cobra, marca les quotes com a pagades
async function remesa() {
  const cl = c.D.club, cfg = cl.sepa || {};
  if (!G.ibanValid(cfg.iban) || !G.idCreditorValid(cfg.id)) {
    const r = await dialeg(T('Remesa de quotes'), el('p', { class: 'ajuda' }, T('Primer posa a «El club» les dades del creditor: nom, identificador de creditor SEPA i IBAN del club.')), [[T('Tanca'), false], [T('Ves a «El club»'), true]]);
    if (r) c.mostra('club');
    return;
  }
  let t = c.temporada();
  const caixa = el('div');
  const pinta = () => {
    const preus = cl.preus || {}, C = G.candidatsRemesa(c.D, t, preus);
    const tria = selector([c.temporada(), String(+c.temporada() - 1)].map(x => [x, c.nomTmp(x)]), t); tria.onchange = () => { t = tria.value; pinta(); };
    const checks = C.llest.map(x => ({ x, ch: el('input', { type: 'checkbox', checked: true }) }));
    const data = entrada(sumaDies(XC.diaISO(new Date()), 7), { type: 'date' });
    const conc = entrada(T('Quota {t}', { t: c.nomTmp(t) }) + ' ' + (cfg.nom || cl.nom || ''), { maxlength: 140 });
    const total = el('b');
    const suma = () => { const l = checks.filter(k => k.ch.checked); total.textContent = T('{n} rebuts · {e}', { n: l.length, e: eur(l.reduce((a, k) => a + k.x.import, 0)) }); };
    checks.forEach(k => { k.ch.onchange = suma; }); suma();
    const genera = () => {
      const l = checks.filter(k => k.ch.checked).map(k => k.x);
      if (!l.length) { avis(T('No hi ha cap rebut triat.')); return; }
      if (data.value < sumaDies(XC.diaISO(new Date()), 2)) { avis(T('La data de càrrec ha de ser com a mínim d\'aquí a 2 dies hàbils.')); return; }
      const id = 'XC' + new Date().toISOString().replace(/\D/g, '').slice(0, 12) + Math.random().toString(36).slice(2, 5).toUpperCase();
      let X;
      try { X = G.remesaXml({ id, data: data.value, creditor: { nom: cfg.nom || cl.nom, iban: cfg.iban, bic: cfg.bic, id: cfg.id }, rebuts: G.rebutsRemesa(l, conc.value.trim() || T('Quota'), id) }); }
      catch (e) { avis(T('No s\'ha pogut fer la remesa: {e}', { e: (e.errors || [e.message]).join(', ') })); return; }
      baixa(X.xml, 'remesa-' + id + '.xml', 'application/xml');
      for (const x of l) x.soci.sepa.pendent = { id, t, data: data.value, import: x.import };
      c.desa(); avis(T('Remesa baixada: {n} rebuts, {e}. Puja-la a la banca en línia.', { n: X.n, e: eur(X.total) })); pinta();
    };
    const pend = G.remesesPendents(c.D);
    fills(caixa,
      el('p', { class: 'ajuda' }, T('Fitxer XML SEPA (pain.008.001.02, adeutaments directes CORE) per pujar a la banca en línia del club. Es baixa en aquest aparell; no s\'envia enlloc.')),
      el('div', { class: 'fila', style: 'margin-bottom:10px' }, el('span', { class: 'gris' }, T('Temporada')), tria),
      C.llest.length ? el('div', { class: 'llista' }, checks.map(({ x, ch }) => el('label', { class: 'item check', style: 'margin:0' }, ch,
        el('div', { class: 'cos' }, el('b', {}, x.soci.nom), el('small', {}, [G.ibanTapat(x.soci.sepa.iban), x.seq === 'FRST' ? T('primer cobrament') : null].filter(Boolean).join(' · '))), el('b', {}, eur(x.import)))))
        : el('p', { class: 'ajuda' }, T('No hi ha cap soci amb la quota pendent i la domiciliació posada.')),
      C.sense.length ? el('p', { class: 'ajuda petit' }, T('Sense domiciliació (cobra-ho d\'una altra manera): {l}.', { l: C.sense.map(s => s.nom).join(', ') })) : null,
      C.llest.length ? el('div', {}, el('div', { class: 'camps dos', style: 'margin-top:10px' }, camp(T('Data de càrrec'), data), camp(T('Concepte'), conc)),
        el('div', { class: 'fila', style: 'justify-content:space-between;margin-top:8px' }, total, boto(T('Genera el fitxer'), 'baixa', genera))) : null,
      pend.length ? el('div', {}, el('h2', {}, T('Pendents de confirmar')),
        el('p', { class: 'ajuda petit' }, T('Quan el banc hagi cobrat la remesa, marca-la com a cobrada: les quotes queden pagades i es crea l\'ingrés a Comptes. Si un rebut torna, treu-lo.')),
        pend.map(r => el('div', { class: 'targeta', style: 'background:var(--camp);box-shadow:none' },
          el('div', { class: 'fila', style: 'justify-content:space-between' }, el('b', {}, r.id), el('span', { class: 'gris' }, dataCurta(r.data) + ' · ' + T('{n} rebuts · {e}', { n: r.n, e: eur(r.total) }))),
          el('div', {}, r.socis.map(s => el('div', { class: 'item', style: 'padding:6px 0' }, el('div', { class: 'cos' }, s.nom), el('span', { class: 'gris' }, eur(s.sepa.pendent.import)),
            boto(T('Retornat'), 'desfes', () => { delete s.sepa.pendent; c.desa(); pinta(); }, 'pla petit')))),
          el('div', { class: 'botons' }, boto(T('Cobrada: marca les quotes'), 'fet', () => { cobrada(r); pinta(); }, 'verd petit'),
            boto(T('Anul·la la remesa'), 'paperera', async () => { if (await confirma(T('Anul·la la remesa'), T('Les quotes tornaran a sortir com a pendents.'), T('Anul·la'), true)) { for (const s of r.socis) delete s.sepa.pendent; c.desa(); pinta(); } }, 'sec petit'))))) : null);
  };
  pinta();
  await dialeg(T('Remesa de quotes'), caixa, [[T('Tanca'), false]], { ample: true, senseFocus: true });
  c.refresca();
}
function cobrada(r) {
  for (const s of r.socis) {
    const p = s.sepa && s.sepa.pendent;
    if (!p) continue;
    s.quotes = s.quotes || {};
    const q = { import: +p.import || 0, data: p.data, metode: 'domiciliacio' };
    q.mov = c.movimentQuota(s, p.t, q);
    s.quotes[p.t] = q;
    if (!s.sepa.usat) s.sepa.usat = p.data;
    delete s.sepa.pendent;
  }
  c.desa(); avis(T('Quotes marcades com a pagades.'));
}

// ================================================================== 3. marxa organitzada
const FONTS = { sct: 'https://tramits.gencat.cat/ca/tramits/tramits-temes/6076_-_Proves-esportives-que-afecten-les-vies-interurbanes', fcc: 'https://www.ciclisme.cat/' };
const TASCA = () => ({
  fcc: [T('Tramita la prova amb la Federació Catalana de Ciclisme'), T('La FCC demana la documentació 60 dies naturals abans i la presenta al Servei Català de Trànsit.')],
  sct: [T('Autorització del Servei Català de Trànsit'), T('Com a mínim 30 dies hàbils abans, per internet i amb certificat digital. Taxa orientativa: 26,25 € (40,85 € si hi ha talls de circulació).')],
  ajuntaments: [T('Permís dels ajuntaments per on passa'), T('Sortida, arribada i pas per nuclis urbans.')],
  rc: [T('Assegurança de responsabilitat civil de la prova'), T('I d\'accidents per als participants (la llicència de dia la inclou).')],
  ambulancia: [T('Ambulància i servei sanitari'), T('Contracta-la i passa-li el recorregut i els horaris.')],
  avituallaments: [T('Avituallaments'), T('Llocs, menjar, aigua i qui els porta.')],
  voluntaris: [T('Voluntaris als punts de control'), T('Cruïlles, avituallaments, cotxe escombra.')],
  llicencies: [T('Llicències de dia per als no federats'), T('Llista dels inscrits sense llicència per a la federació o l\'asseguradora.')],
  senyalitzacio: [T('Senyalització del recorregut'), T('Fletxes, cintes i cartells de perill; i treure-les després.')],
});
const ESTATS = () => [['pendent', T('Pendent')], ['encurs', T('En curs')], ['fet', T('Fet')], ['nocal', T('No cal')]];
const nouOrg = fcc => ({ fcc: !!fcc, tasques: G.tasquesMarxa(fcc), punts: [], inscrits: [], places: 0 });
const nomTasca = t => (t.k && TASCA()[t.k] ? TASCA()[t.k][0] : t.text || T('Tasca'));
function pintaMarxa() {
  const v = document.getElementById('v-marxa'), a = XC.diaISO(new Date());
  const l = G.marxes(c.D), properes = l.filter(s => s.dia >= a), passades = l.filter(s => s.dia < a).reverse();
  const item = s => {
    const E = G.estatTasques(s, a), fetes = E.filter(t => t.feta).length, tard = E.filter(t => t.tard).length, I = G.resumInscrits(s);
    return el('div', { class: 'item clic', onclick: () => obreMarxa(s) }, el('div', { class: 'cos' }, el('b', {}, s.titol || T('Marxa')),
      el('small', {}, [c.diaLlarg(s.dia), T('{f} de {n} tasques fetes', { f: fetes, n: E.length }), T('{n} inscrits', { n: I.n })].join(' · '))),
      el('div', { class: 'xips' }, s.estat === 'anullada' ? xip(T('Anul·lada'), 'vermell') : tard ? xip(T('{n} van tard', { n: tard }), 'vermell') : fetes === E.length && E.length ? xip(T('Tot fet'), 'verd') : null));
  };
  fills(v, titolVista(T('Marxa organitzada'), T('Tràmits, voluntaris i inscrits'), c.esJunta() ? boto(T('Nova marxa'), 'afegeix', novaMarxa) : null),
    el('div', { class: 'avis-quadre' }, ic('info'), el('span', {}, T('Terminis i taxes orientatius. Comprova-ho sempre a la font oficial abans de presentar res.'))),
    el('div', { class: 'botons', style: 'margin:-4px 0 14px' }, enllac(FONTS.sct, T('Tràmit del Servei Català de Trànsit')), enllac(FONTS.fcc, 'ciclisme.cat')),
    properes.length ? el('div', { class: 'llista' }, properes.map(item)) : el('div', { class: 'buit' }, ic('llista'), el('p', {}, T('Cap marxa per organitzar. Crea\'n una: l\'app calcula els terminis dels tràmits enrere des del dia de la marxa.'))),
    passades.length ? el('div', {}, el('h2', {}, T('Fetes')), el('div', { class: 'llista' }, passades.map(item))) : null);
}
async function novaMarxa() {
  const titol = entrada('', { maxlength: 80, placeholder: T('Ex.: Marxa cicloturista del Falcó') }), dia = entrada(sumaDies(XC.diaISO(new Date()), 90), { type: 'date' }), hora = entrada('08:00', { type: 'time' });
  const fcc = el('input', { type: 'checkbox', checked: true });
  const ok = await dialeg(T('Nova marxa'), el('div', {}, el('div', { class: 'camps' }, camp(T('Nom'), titol), camp(T('Dia'), dia), camp(T('Hora'), hora)),
    el('label', { class: 'check' }, fcc, el('span', {}, T('Es fa amb la Federació Catalana de Ciclisme'), el('small', {}, T('La FCC demana la documentació 60 dies naturals abans.'))))),
  [[T('Cancel·la'), false], [T('Crea'), () => (titol.value.trim() && dia.value ? true : (avis(T('Posa el nom i el dia.')), undefined))]]);
  if (!ok) return;
  const s = { id: c.nouId(), tipus: 'marxa', titol: titol.value.trim(), dia: dia.value, hora: hora.value || '08:00', trobada: '', cafe: '', nota: '', grups: [], apuntats: {}, assistencia: {}, cotxes: [], convidats: [], org: nouOrg(fcc.checked) };
  c.D.sortides.push(s); c.desa(); pintaMarxa();
  obreMarxa(s);
}
async function obreMarxa(s) {
  if (!s.org) s.org = nouOrg(false);
  const o = s.org;
  o.tasques = o.tasques || []; o.punts = o.punts || []; o.inscrits = o.inscrits || [];
  let pest = 'tasques';
  const caixa = el('div');
  const socis = () => c.D.socis.filter(x => x.actiu !== false).sort((a, b) => a.nom.localeCompare(b.nom, c.L));
  const pinta = () => {
    const a = XC.diaISO(new Date());
    const cap = el('div', { class: 'fila', style: 'justify-content:space-between;margin-bottom:10px' },
      el('span', {}, el('b', {}, c.diaLlarg(s.dia) + ' · ' + s.hora), ' ', XC.diesFins(s.dia) >= 0 ? el('span', { class: 'gris' }, T('d\'aquí a {n} dies', { n: XC.diesFins(s.dia) })) : null),
      segments([['tasques', T('Tasques')], ['voluntaris', T('Voluntaris')], ['inscrits', T('Inscrits')]], pest, k => { pest = k; pinta(); }));
    let cos;
    if (pest === 'tasques') {
      const E = G.estatTasques(s, a);
      cos = el('div', {},
        el('div', { class: 'avis-quadre' }, ic('info'), el('span', {}, T('Dates límit calculades enrere des del dia de la marxa (dies hàbils sense dissabtes, diumenges ni festius de Catalunya; els locals no hi són). Són orientatives.'))),
        el('div', { class: 'llista' }, E.map(t => {
          const orig = o.tasques.find(x => x.id === t.id);
          const resp = selector([['', T('Sense responsable')]].concat(socis().map(x => [x.id, x.nom])), t.resp); resp.onchange = () => { orig.resp = resp.value; c.desa(); };
          const est = selector(ESTATS(), t.estat || 'pendent'); est.onchange = () => { orig.estat = est.value; c.desa(); pinta(); };
          const nota = entrada(t.nota || '', { maxlength: 200, placeholder: T('Nota') }); nota.onchange = () => { orig.nota = nota.value.trim(); c.desa(); };
          const desc = t.k && TASCA()[t.k] ? TASCA()[t.k][1] : '';
          return el('div', { class: 'item', style: 'flex-wrap:wrap;align-items:flex-start' },
            el('div', { class: 'cos', style: 'min-width:220px' }, el('b', { style: 'white-space:normal' }, nomTasca(t)),
              el('small', { style: 'white-space:normal' }, T('Límit: {d}', { d: dataCurta(t.limit) }) + (t.k ? ' (' + (t.habils ? T('{n} dies hàbils abans', { n: t.dies }) : T('{n} dies abans', { n: t.dies })) + ')' : '') + (desc ? ' · ' + desc : '')),
              FONTS[t.k] ? el('a', { href: FONTS[t.k], target: '_blank', rel: 'noopener', class: 'petit' }, T('Font oficial')) : null),
            el('div', { class: 'xips' }, t.tard ? xip(T('Va tard'), 'vermell') : t.aviat ? xip(T('Aviat'), 'taronja') : t.feta ? xip(T('Fet'), 'verd') : null),
            el('div', { class: 'camps', style: 'width:100%;margin-top:6px' }, camp(T('Responsable'), resp), camp(T('Estat'), est), camp(T('Nota'), nota)),
            !t.k ? boto('', 'paperera', () => { o.tasques = o.tasques.filter(x => x.id !== t.id); c.desa(); pinta(); }, 'pla petit') : null);
        })),
        el('div', { class: 'botons' }, boto(T('Afegeix una tasca'), 'afegeix', async () => {
          const tx = entrada('', { maxlength: 120 }), lim = entrada(sumaDies(s.dia, -7), { type: 'date' });
          const ok = await dialeg(T('Nova tasca'), el('div', { class: 'camps dos' }, camp(T('Tasca'), tx), camp(T('Data límit'), lim)), [[T('Cancel·la'), false], [T('Afegeix'), () => (tx.value.trim() ? true : undefined)]]);
          if (ok) { o.tasques.push({ id: c.nouId(), text: tx.value.trim(), limit: lim.value || s.dia, resp: '', estat: 'pendent', nota: '' }); c.desa(); pinta(); }
        }, 'sec petit')));
    } else if (pest === 'voluntaris') {
      const punts = [...o.punts].sort((x, y) => (+x.km || 0) - (+y.km || 0));
      cos = el('div', {},
        el('p', { class: 'ajuda' }, T('Punts de control, cruïlles i avituallaments: on són (km), a quina hora hi ha de ser la gent i qui hi va.')),
        punts.length ? el('div', { class: 'llista' }, punts.map(p => el('div', { class: 'item clic', onclick: () => editaPunt(p).then(pinta) },
          el('div', { class: 'cos' }, el('b', {}, p.nom || T('Punt de control')), el('small', {}, ['km ' + nf(+p.km || 0, 1), p.hora, (p.socis || []).map(c.nomSoci).filter(Boolean).join(', ') || T('Sense voluntaris')].filter(Boolean).join(' · '))),
          xip((p.socis || []).length === 1 ? T('1 voluntari') : T('{n} voluntaris', { n: (p.socis || []).length }), (p.socis || []).length ? 'verd' : 'taronja'))))
          : el('p', { class: 'ajuda' }, T('Encara no hi ha cap punt de control.')),
        el('div', { class: 'botons' }, boto(T('Afegeix un punt'), 'afegeix', () => editaPunt(null).then(pinta), 'sec petit'),
          punts.length ? boto(T('Comparteix la llista'), 'comparteix', () => c.comparteixText(s.titol, [s.titol + ' · ' + c.diaLlarg(s.dia)].concat(punts.map(p => '· km ' + nf(+p.km || 0, 1) + ' ' + (p.nom || '') + (p.hora ? ' (' + p.hora + ')' : '') + ': ' + ((p.socis || []).map(c.nomSoci).filter(Boolean).join(', ') || '–'))).join('\n')), 'pla petit') : null));
    } else {
      const I = G.resumInscrits(s);
      const nom = entrada('', { maxlength: 70, placeholder: T('Nom i cognoms') }), rec = entrada('', { maxlength: 40, placeholder: T('Ex.: Llarg, Curt') });
      const llic = selector([['federat', T('Federat')], ['dia', T('Llicència de dia')]], 'federat');
      const places = entrada(o.places || '', { type: 'number', min: 0, step: 1, style: 'width:100px' }); places.onchange = () => { o.places = Math.max(0, +places.value || 0); c.desa(); pinta(); };
      const afegeix = () => { if (!nom.value.trim()) return; o.inscrits.push({ id: c.nouId(), nom: nom.value.trim(), recorregut: rec.value.trim(), llicencia: llic.value, pagat: false }); c.desa(); pinta(); };
      nom.onkeydown = e => { if (e.key === 'Enter') afegeix(); };
      cos = el('div', {},
        el('div', { class: 'xifres' }, el('div', { class: 'xifra' }, el('small', {}, T('Inscrits')), el('b', {}, nf(I.n) + (I.places ? ' / ' + nf(I.places) : ''))),
          el('div', { class: 'xifra' }, el('small', {}, T('Llicència de dia')), el('b', {}, nf(I.dia))), el('div', { class: 'xifra' }, el('small', {}, T('Pagats')), el('b', {}, nf(I.pagats)))),
        Object.keys(I.perRecorregut).length > 1 ? el('p', { class: 'ajuda' }, Object.entries(I.perRecorregut).map(([k, n]) => k + ': ' + n).join(' · ')) : null,
        el('p', { class: 'ajuda petit' }, T('Una llista senzilla: nom, recorregut, llicència i si ha pagat. Sense telèfons, DNI ni dades de salut.')),
        el('div', { class: 'camps' }, camp(T('Nom'), nom), camp(T('Recorregut'), rec), camp(T('Llicència'), llic), camp(T('Places'), places)),
        el('div', { class: 'botons' }, boto(T('Afegeix'), 'afegeix', afegeix, 'sec petit'),
          I.n ? boto(T('Exporta CSV'), 'baixa', () => baixa(XC.csv([[T('Nom'), T('Recorregut'), T('Llicència'), T('Pagat')]].concat(o.inscrits.map(x => [x.nom, x.recorregut, x.llicencia === 'dia' ? T('Llicència de dia') : T('Federat'), x.pagat ? T('sí') : T('no')]))), 'inscrits-' + s.dia + '.csv', 'text/csv'), 'pla petit') : null),
        o.inscrits.length ? el('div', { class: 'llista' }, [...o.inscrits].reverse().map(x => {
          const pg = el('input', { type: 'checkbox', checked: !!x.pagat }); pg.onchange = () => { x.pagat = pg.checked; c.desa(); pinta(); };
          return el('div', { class: 'item', style: 'padding:8px 12px' }, el('div', { class: 'cos' }, el('b', {}, x.nom), el('small', {}, [x.recorregut, x.llicencia === 'dia' ? T('Llicència de dia') : T('Federat')].filter(Boolean).join(' · '))),
            el('label', { class: 'check', style: 'margin:0' }, pg, el('span', {}, T('Pagat'))),
            el('button', { class: 'boto-ic', type: 'button', 'aria-label': T('Esborra'), onclick: () => { o.inscrits = o.inscrits.filter(y => y !== x); c.desa(); pinta(); } }, ic('paperera')));
        })) : null);
    }
    fills(caixa, cap, cos);
  };
  async function editaPunt(p0) {
    const p = p0 ? { ...p0 } : { id: c.nouId(), nom: '', km: '', hora: '', socis: [] };
    const nom = entrada(p.nom, { maxlength: 80, placeholder: T('Ex.: Cruïlla de Collsuspina') }), km = entrada(p.km, { type: 'number', min: 0, step: '0.1' }), hora = entrada(p.hora, { type: 'time' });
    const ch = socis().map(x => ({ x, i: el('input', { type: 'checkbox', checked: (p.socis || []).includes(x.id) }) }));
    const r = await dialeg(p0 ? T('Punt de control') : T('Nou punt de control'), el('div', {}, el('div', { class: 'camps' }, camp(T('Nom'), nom), camp(T('Km'), km), camp(T('Hora'), hora)),
      el('div', { class: 'etiq' }, T('Voluntaris')), el('div', { style: 'max-height:240px;overflow:auto' }, ch.map(({ x, i }) => el('label', { class: 'check' }, i, el('span', {}, x.nom))))),
    [...(p0 ? [[T('Esborra'), 'esborra', 'perill']] : []), [T('Cancel·la'), false], [T('Desa'), true]], { ample: true });
    if (r === 'esborra') { o.punts = o.punts.filter(x => x.id !== p.id); c.desa(); return; }
    if (!r) return;
    Object.assign(p, { nom: nom.value.trim(), km: km.value === '' ? '' : Math.max(0, +km.value || 0), hora: hora.value, socis: ch.filter(k => k.i.checked).map(k => k.x.id) });
    if (p0) Object.assign(p0, p); else o.punts.push(p);
    c.desa();
  }
  pinta();
  await dialeg(s.titol || T('Marxa'), caixa, [[T('Tanca'), false]], { ample: true, senseFocus: true });
  if (document.getElementById('v-marxa').classList.contains('on')) pintaMarxa(); else c.refresca();
}
// avisos a l'Inici: tasques de les marxes que van tard
function avisosInici() {
  if (!c.esJunta() && !c.S()) return null;
  return G.tasquesTard(c.D).map(({ s, n }) => el('div', { class: 'avis-quadre vermell clic', onclick: () => obreMarxa(s) }, ic('llista'),
    el('span', {}, T('Marxa «{m}»: {n} tasques van tard.', { m: s.titol || T('Marxa'), n }))));
}

// ================================================================== 4. assemblea i llibre d'actes (junta)
const TIPUS_ASS = () => [['ordinaria', T('Assemblea general ordinària')], ['extraordinaria', T('Assemblea general extraordinària')]];
const nomAss = a => (TIPUS_ASS().find(x => x[0] === a.tipus) || TIPUS_ASS()[0])[1];
const assemblees = () => { c.D.club.assemblees = Array.isArray(c.D.club.assemblees) ? c.D.club.assemblees : []; return c.D.club.assemblees; };
function pintaAssemblea() {
  const v = document.getElementById('v-assemblea');
  if (!c.esJunta()) { fills(v, titolVista(T('Assemblea')), el('p', { class: 'ajuda' }, T('Només la junta gestiona les assemblees i el llibre d\'actes.'))); return; }
  const l = [...assemblees()].sort((x, y) => String(y.data).localeCompare(String(x.data)));
  const llibre = G.llibreActes(c.D);
  const anys = [...new Set((c.D.comptes || []).map(m => String(m.data).slice(0, 4)).concat([String(new Date().getFullYear() - 1), String(new Date().getFullYear())]))].sort().reverse();
  // per defecte, l'any passat (el que s'aprova a l'assemblea), si té moviments
  const abans = String(new Date().getFullYear() - 1), any = selector(anys.map(x => [x, x]), (c.D.comptes || []).some(m => String(m.data).startsWith(abans)) ? abans : String(new Date().getFullYear()));
  fills(v, titolVista(T('Assemblea'), T('Convocatòria, assistents, votacions i actes'), boto(T('Convoca una assemblea'), 'afegeix', () => editaAssemblea(null))),
    l.length ? el('div', { class: 'llista' }, l.map(a => {
      const R = G.recompte(a);
      return el('div', { class: 'item clic', onclick: () => obreAssemblea(a) }, el('div', { class: 'cos' }, el('b', {}, nomAss(a)),
        el('small', {}, [c.diaLlarg(a.data) + ' · ' + (a.hora || ''), a.lloc, R.total ? T('{n} assistents', { n: R.total }) : null].filter(Boolean).join(' · '))),
        el('div', { class: 'xips' }, a.acta && a.acta.tancada ? xip(T('Acta {n}', { n: a.acta.num }), 'verd') : a.data >= XC.diaISO(new Date()) ? xip(T('Convocada'), 'blau') : xip(T('Falta l\'acta'), 'taronja')));
    })) : el('div', { class: 'buit' }, ic('llista'), el('p', {}, T('Encara no hi ha cap assemblea. Convoca-la: es publica al taulell d\'avisos i arriba als socis.'))),
    el('div', { class: 'graella', style: 'margin-top:14px' },
      el('div', { class: 'targeta' }, el('h3', {}, ic('llista'), T('Llibre d\'actes')),
        el('p', { class: 'ajuda' }, llibre.length ? (llibre.length === 1 ? T('1 acta signada.') : T('{n} actes signades, per ordre cronològic.', { n: llibre.length })) : T('Quan signis una acta, hi entrarà.')),
        llibre.length ? el('div', { class: 'botons' }, boto(T('Per imprimir'), 'baixa', () => baixa(htmlLlibre(llibre), 'llibre-actes.html', 'text/html'), 'sec petit'),
          boto(T('Text'), 'baixa', () => baixa(llibre.map(a => textActa(a)).join('\n\n' + '='.repeat(60) + '\n\n'), 'llibre-actes.txt', 'text/plain'), 'pla petit')) : null),
      el('div', { class: 'targeta' }, el('h3', {}, ic('euro'), T('Comptes de l\'exercici per a l\'assemblea')),
        el('p', { class: 'ajuda' }, T('Ingressos i despeses per categoria, resultat i saldo de l\'any natural.')),
        el('div', { class: 'fila' }, el('span', { class: 'gris' }, T('Any')), any,
          boto(T('Per imprimir'), 'baixa', () => baixa(htmlComptes(any.value), 'comptes-' + any.value + '.html', 'text/html'), 'sec petit'),
          boto(T('CSV'), 'baixa', () => baixa(csvComptes(any.value), 'comptes-exercici-' + any.value + '.csv', 'text/csv'), 'pla petit')))));
}
const textConvocatoria = a => [T('Convocatòria: {t}', { t: nomAss(a) }), T('Dia: {d}, a les {h}', { d: c.diaLlarg(a.data), h: a.hora || '' }), a.lloc ? T('Lloc: {l}', { l: a.lloc }) : null,
  '', T('Ordre del dia:'), ...(a.ordre || []).map((o, i) => (i + 1) + '. ' + o), '', T('Hi poden assistir els socis amb la quota al dia. Si no pots venir, pots delegar el vot en un altre soci.')].filter(x => x !== null).join('\n');
async function editaAssemblea(a0) {
  const a = a0 ? { ...a0 } : { id: c.nouId(), tipus: 'ordinaria', data: sumaDies(XC.diaISO(new Date()), 21), hora: '19:30', lloc: c.D.club.trobada || '', ordre: [T('Lectura i aprovació de l\'acta anterior'), T('Estat de comptes de l\'exercici'), T('Calendari de la temporada'), T('Precs i preguntes')], assistents: {}, votacions: [], acords: '' };
  const tipus = selector(TIPUS_ASS(), a.tipus), data = entrada(a.data, { type: 'date' }), hora = entrada(a.hora, { type: 'time' }), lloc = entrada(a.lloc, { maxlength: 120 });
  const ordre = el('textarea', { rows: 6, maxlength: 2000 }, (a.ordre || []).join('\n'));
  const publica = el('input', { type: 'checkbox', checked: !a0 });
  const ok = await dialeg(a0 ? T('Convocatòria') : T('Convoca una assemblea'), el('div', {}, el('div', { class: 'camps dos' }, camp(T('Tipus'), tipus), camp(T('Lloc'), lloc), camp(T('Dia'), data), camp(T('Hora'), hora)),
    camp(T('Ordre del dia'), ordre, T('Un punt per línia.')),
    el('label', { class: 'check' }, publica, el('span', {}, T('Publica-la al taulell d\'avisos'), el('small', {}, T('Els socis la veuran al seu enllaç i, si tenen els avisos activats, els arribarà al mòbil.'))))),
  [[T('Cancel·la'), false], [T('Desa'), () => (data.value ? true : undefined)]], { ample: true });
  if (!ok) return null;
  Object.assign(a, { tipus: tipus.value, data: data.value, hora: hora.value, lloc: lloc.value.trim(), ordre: ordre.value.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 40) });
  if (a0) Object.assign(a0, a); else assemblees().push(a);
  if (publica.checked) {
    const text = textConvocatoria(a);
    c.D.avisos.push({ id: c.nouId(), data: Date.now(), text });
    c.avisaSocis('avis', T('Avís del club'), T('Convocatòria: {t}', { t: nomAss(a) }) + ' · ' + c.diaLlarg(a.data) + ' ' + (a.hora || ''), a.id);
    a.publicada = Date.now();
  }
  c.desa(); pintaAssemblea();
  return a0 || a;
}
// la signatura, més petita (va dins del registre del club)
const firmaPetita = url => new Promise(ok => {
  const im = new Image();
  im.onload = () => { const cv = document.createElement('canvas'); cv.width = 250; cv.height = 90; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 250, 90); x.drawImage(im, 0, 0, 250, 90); ok(cv.toDataURL('image/png')); };
  im.onerror = () => ok(url); im.src = url;
});
function textActa(a) {
  const R = G.recompte(a), as = a.assistents || {};
  const presents = Object.keys(as).filter(id => as[id].p === 'present').map(c.nomSoci).filter(Boolean).sort((x, y) => x.localeCompare(y, c.L));
  const repr = G.votants(a).filter(id => as[id].p === 'representat').map(id => T('{n} (representat per {p})', { n: c.nomSoci(id), p: c.nomSoci(as[id].per) }));
  const L = [];
  L.push((a.acta && a.acta.num ? T('ACTA NÚM. {n}', { n: a.acta.num }) + ' · ' : '') + nomAss(a).toUpperCase() + ' · ' + (c.D.club.nom || ''));
  L.push('', T('Dia: {d}, a les {h}', { d: c.diaLlarg(a.data), h: a.hora || '' }) + (a.lloc ? '. ' + T('Lloc: {l}', { l: a.lloc }) : ''));
  L.push(T('Assistents: {t} ({p} presents i {r} representats).', { t: R.total, p: R.presents, r: R.representats }));
  if (presents.length) L.push(T('Presents: {l}.', { l: presents.join(', ') }));
  if (repr.length) L.push(T('Representats: {l}.', { l: repr.join(', ') }));
  L.push('', T('Ordre del dia:'), ...(a.ordre || []).map((o, i) => (i + 1) + '. ' + o));
  if ((a.votacions || []).length) {
    L.push('', T('Votacions:'));
    for (const v of a.votacions) { const r = G.resultatVotacio(a, v); L.push('- ' + v.text + ': ' + textVots(r) + ' → ' + (r.aprovada ? T('APROVAT') : T('NO APROVAT')) + '.'); }
  }
  if (a.acords) L.push('', T('Acords i desenvolupament:'), a.acords);
  L.push('', T('I, sense més assumptes a tractar, s\'aixeca la sessió.'));
  const ac = a.acta || {};
  L.push('', T('El secretari / la secretària: {n}', { n: (ac.secretari && ac.secretari.nom) || '' }) + (ac.secretari && ac.secretari.firma ? ' ' + T('(signat)') : ''),
    T('Vistiplau del president / la presidenta: {n}', { n: (ac.president && ac.president.nom) || '' }) + (ac.president && ac.president.firma ? ' ' + T('(signat)') : ''));
  return L.join('\n');
}
const htmlActa = a => '<div class="acta"><pre>' + esc(textActa(a)) + '</pre><div class="firmes">'
  + [[T('El secretari / la secretària'), a.acta && a.acta.secretari], [T('Vistiplau del president / la presidenta'), a.acta && a.acta.president]]
    .map(([t, f]) => '<div><small>' + esc(t) + '</small>' + (f && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(f.firma || '') ? '<img src="' + f.firma + '" alt="">' : '<div style="height:70px"></div>') + '<b>' + esc((f && f.nom) || '') + '</b></div>').join('')
  + '</div></div>';
const htmlLlibre = l => pagina(T('Llibre d\'actes') + ' · ' + (c.D.club.nom || ''), '<h1>' + esc(T('Llibre d\'actes')) + ' · ' + esc(c.D.club.nom || '') + '</h1>' + l.map(htmlActa).join('')
  + '<p class="peu">' + esc(T('Generat amb Xoriguer Club el {d}.', { d: new Date().toLocaleDateString(c.L) })) + '</p>');
function htmlComptes(any) {
  const R = G.resumComptes(c.D.comptes, any);
  const files = Object.entries(R.perCat).sort((x, y) => (y[1].ing + y[1].desp) - (x[1].ing + x[1].desp)).map(([k, v]) => '<tr><td>' + esc(c.nomCateg(k)) + '</td><td class="n">' + esc(eur(v.ing)) + '</td><td class="n">' + esc(eur(v.desp)) + '</td><td class="n">' + esc(eur(v.ing - v.desp)) + '</td></tr>').join('');
  return pagina(T('Comptes de l\'exercici {a}', { a: any }), '<h1>' + esc(c.D.club.nom || '') + '</h1><h2>' + esc(T('Comptes de l\'exercici {a}', { a: any })) + '</h2>'
    + '<table><tr><th>' + esc(T('Categoria')) + '</th><th class="n">' + esc(T('Ingressos')) + '</th><th class="n">' + esc(T('Despeses')) + '</th><th class="n">' + esc(T('Resultat')) + '</th></tr>' + files
    + '<tr><th>' + esc(T('Total')) + '</th><th class="n">' + esc(eur(R.ing)) + '</th><th class="n">' + esc(eur(R.desp)) + '</th><th class="n">' + esc(eur(R.resultat)) + '</th></tr></table>'
    + '<h2>' + esc(T('Saldo')) + '</h2><table><tr><td>' + esc(T('Saldo a l\'inici de l\'any')) + '</td><td class="n">' + esc(eur(R.saldoInici)) + '</td></tr><tr><td>' + esc(T('Resultat de l\'any')) + '</td><td class="n">' + esc(eur(R.resultat)) + '</td></tr><tr><th>' + esc(T('Saldo a final d\'any')) + '</th><th class="n">' + esc(eur(R.saldoFi)) + '</th></tr></table>'
    + '<p class="peu">' + esc(T('{n} moviments. Generat amb Xoriguer Club el {d}.', { n: R.n, d: new Date().toLocaleDateString(c.L) })) + '</p>');
}
function csvComptes(any) {
  const R = G.resumComptes(c.D.comptes, any), n = x => String(x).replace('.', ',');
  return XC.csv([[T('Categoria'), T('Ingressos'), T('Despeses'), T('Resultat')]].concat(Object.entries(R.perCat).map(([k, v]) => [c.nomCateg(k), n(v.ing), n(v.desp), n(Math.round((v.ing - v.desp) * 100) / 100)]),
    [[T('Total'), n(R.ing), n(R.desp), n(R.resultat)], [T('Saldo a l\'inici de l\'any'), '', '', n(R.saldoInici)], [T('Saldo a final d\'any'), '', '', n(R.saldoFi)]]));
}
async function obreAssemblea(a) {
  a.assistents = a.assistents || {}; a.votacions = a.votacions || []; a.acta = a.acta || {};
  let pest = a.acta.tancada ? 'acta' : a.data > XC.diaISO(new Date()) ? 'convocatoria' : 'assistents';
  const caixa = el('div');
  const tancada = () => !!a.acta.tancada;
  const pinta = () => {
    const R = G.recompte(a);
    const cap = el('div', { class: 'fila', style: 'justify-content:space-between;margin-bottom:10px' }, el('b', {}, c.diaLlarg(a.data) + ' · ' + (a.hora || '')),
      segments([['convocatoria', T('Convocatòria')], ['assistents', T('Assistents')], ['votacions', T('Votacions')], ['acta', T('Acta')]], pest, k => { pest = k; pinta(); }));
    let cos;
    if (pest === 'convocatoria') {
      cos = el('div', {}, el('pre', { class: 'ajuda', style: 'white-space:pre-wrap;font:inherit;background:var(--camp);padding:12px;border-radius:12px' }, textConvocatoria(a)),
        a.publicada ? el('p', { class: 'ajuda petit' }, T('Publicada al taulell d\'avisos el {d}.', { d: new Date(a.publicada).toLocaleDateString(c.L) })) : null,
        tancada() ? null : el('div', { class: 'botons' }, boto(T('Edita'), 'llapis', async () => { await editaAssemblea(a); pinta(); }, 'sec petit'),
          boto(T('Comparteix'), 'comparteix', () => c.comparteixText(nomAss(a), textConvocatoria(a)), 'pla petit'),
          boto(T('Esborra'), 'paperera', async () => { if (await confirma(T('Esborra l\'assemblea'), T('No es podrà recuperar.'), T('Esborra'), true)) { c.D.club.assemblees = assemblees().filter(x => x !== a); c.desa(); document.querySelector('.dialeg-fons')?.tanca(null); } }, 'perill petit')));
    } else if (pest === 'assistents') {
      const ts = G.temporadesAssemblea(c.D, a.data), el2 = G.elegibles(c.D, ts).sort((x, y) => x.nom.localeCompare(y.nom, c.L));
      const presents = Object.keys(a.assistents).filter(id => a.assistents[id].p === 'present');
      const altres = c.D.socis.filter(s => s.actiu !== false).length - el2.length;
      cos = el('div', {},
        el('p', { class: 'ajuda' }, T('Socis actius amb la quota {t} al dia: {n}.', { t: ts.map(x => c.nomTmp(x)).join(' / '), n: el2.length }) + (altres > 0 ? ' ' + T('{n} més no la tenen pagada i no hi poden votar.', { n: altres }) : '')),
        el('div', { class: 'xifres' }, el('div', { class: 'xifra' }, el('small', {}, T('Presents')), el('b', {}, nf(R.presents))), el('div', { class: 'xifra' }, el('small', {}, T('Representats')), el('b', {}, nf(R.representats))), el('div', { class: 'xifra' }, el('small', {}, T('Vots possibles')), el('b', {}, nf(R.total)))),
        el('div', { class: 'llista' }, el2.map(s => {
          const x = a.assistents[s.id] || {}, p = x.p || '';
          const per = selector([['', T('Representat per...')]].concat(presents.filter(id => id !== s.id).map(id => [id, c.nomSoci(id)])), x.per || '');
          per.onchange = () => { a.assistents[s.id] = { p: 'representat', per: per.value }; c.desa(); pinta(); };
          return el('div', { class: 'item', style: 'flex-wrap:wrap;padding:8px 12px' }, el('div', { class: 'cos' }, el('b', {}, s.nom)),
            tancada() ? el('span', { class: 'gris' }, p === 'present' ? T('Present') : p === 'representat' ? T('per {n}', { n: c.nomSoci(x.per) }) : '–')
              : el('div', { class: 'fila' }, segments([['', '–'], ['present', T('Present')], ['representat', T('Representat')]], p, k => {
                if (!k) delete a.assistents[s.id]; else a.assistents[s.id] = { p: k, per: k === 'representat' ? (x.per || '') : '' };
                // si deixa de ser-hi, els que representava també
                if (k !== 'present') for (const id in a.assistents) if (a.assistents[id].per === s.id) a.assistents[id].per = '';
                c.desa(); pinta();
              }), p === 'representat' ? per : null));
        })));
    } else if (pest === 'votacions') {
      const vt = G.votants(a);
      cos = el('div', {},
        el('p', { class: 'ajuda' }, T('Votacions nominals: només hi voten els presents i els representats ({n}).', { n: vt.length })),
        a.votacions.map(v => {
          const r = G.resultatVotacio(a, v);
          return el('div', { class: 'targeta', style: 'background:var(--camp);box-shadow:none' },
            el('div', { class: 'fila', style: 'justify-content:space-between' }, el('b', {}, v.text), xip(r.aprovada ? T('Aprovat') : T('No aprovat'), r.aprovada ? 'verd' : 'vermell')),
            el('p', { class: 'ajuda petit' }, textVots(r) + (r.sense ? ' · ' + T('{n} sense vot', { n: r.sense }) : '')),
            tancada() ? null : el('div', {},
              el('div', { class: 'botons' }, ...[['si', T('Tots a favor')], ['no', T('Tots en contra')]].map(([k, t]) => boto(t, null, () => { v.vots = Object.fromEntries(vt.map(id => [id, k])); c.desa(); pinta(); }, 'pla petit')),
                boto(T('Esborra'), 'paperera', () => { a.votacions = a.votacions.filter(x => x !== v); c.desa(); pinta(); }, 'pla petit')),
              el('div', { class: 'llista' }, vt.map(id => el('div', { class: 'item', style: 'padding:6px 12px' }, el('div', { class: 'cos' }, c.nomSoci(id)),
                segments([['si', T('Sí')], ['no', T('No')], ['abst', T('Abst.')]], (v.vots || {})[id] || '', k => { v.vots = { ...(v.vots || {}), [id]: k }; c.desa(); pinta(); }))))));
        }),
        tancada() ? null : el('div', { class: 'botons' }, boto(T('Nova votació'), 'afegeix', async () => {
          const t = entrada('', { maxlength: 200, placeholder: T('Ex.: Aprovació dels comptes de 2026') });
          const ok = await dialeg(T('Nova votació'), camp(T('Què es vota'), t), [[T('Cancel·la'), false], [T('Afegeix'), () => (t.value.trim() ? true : undefined)]]);
          if (ok) { a.votacions.push({ id: c.nouId(), text: t.value.trim(), vots: {} }); c.desa(); pinta(); }
        }, 'sec petit')));
    } else {
      const ac = a.acta;
      if (tancada()) {
        cos = el('div', {}, el('pre', { style: 'white-space:pre-wrap;font:inherit;background:var(--camp);padding:12px;border-radius:12px' }, textActa(a)),
          el('div', { class: 'fila', style: 'gap:20px' }, [ac.secretari, ac.president].map(f => f && f.firma ? el('img', { src: f.firma, alt: '', style: 'height:60px;background:#fff;border-radius:8px' }) : null)),
          el('div', { class: 'botons' }, boto(T('Per imprimir'), 'baixa', () => baixa(pagina(T('Acta {n}', { n: ac.num }), htmlActa(a)), 'acta-' + ac.num + '-' + a.data + '.html', 'text/html'), 'sec petit'),
            boto(T('Text'), 'baixa', () => baixa(textActa(a), 'acta-' + ac.num + '-' + a.data + '.txt', 'text/plain'), 'pla petit')));
      } else {
        const acords = el('textarea', { rows: 6, maxlength: 8000, placeholder: T('Què s\'ha dit i acordat a cada punt de l\'ordre del dia.') }, a.acords || '');
        const prev = el('pre', { style: 'white-space:pre-wrap;font:inherit;background:var(--camp);padding:12px;border-radius:12px;max-height:260px;overflow:auto' }, textActa(a));
        acords.oninput = () => { a.acords = acords.value; prev.textContent = textActa(a); };
        acords.onchange = () => { a.acords = acords.value.trim(); c.desa(); };
        const ns = entrada((ac.secretari && ac.secretari.nom) || '', { maxlength: 80 }), np = entrada((ac.president && ac.president.nom) || '', { maxlength: 80 });
        const ps = c.padFirma(), pp = c.padFirma();
        cos = el('div', {}, camp(T('Acords i desenvolupament'), acords), el('div', { class: 'etiq' }, T('Text de l\'acta')), prev,
          el('h2', {}, T('Signatures')),
          el('div', { class: 'graella' }, el('div', {}, camp(T('El secretari / la secretària'), ns), ps.node), el('div', {}, camp(T('Vistiplau del president / la presidenta'), np), pp.node)),
          el('div', { class: 'botons' }, boto(T('Signa i tanca l\'acta'), 'fet', async () => {
            if (!ns.value.trim() || !np.value.trim()) { avis(T('Posa el nom del secretari i del president.')); return; }
            if (ps.buit() || pp.buit()) { avis(T('Falta la firma.')); return; }
            if (!await confirma(T('Tanca l\'acta'), T('Un cop signada, l\'acta entra al llibre d\'actes i ja no es pot canviar.'), T('Signa i tanca'))) return;
            a.acords = acords.value.trim();
            a.acta = { num: G.seguentActa(c.D), tancada: true, quan: Date.now(), secretari: { nom: ns.value.trim(), firma: await firmaPetita(ps.png()) }, president: { nom: np.value.trim(), firma: await firmaPetita(pp.png()) } };
            c.desa(); pinta(); avis(T('Acta tancada i desada al llibre d\'actes.'));
          })));
      }
    }
    fills(caixa, cap, cos);
  };
  pinta();
  await dialeg(nomAss(a), caixa, [[T('Tanca'), false]], { ample: true, senseFocus: true });
  if (document.getElementById('v-assemblea').classList.contains('on')) pintaAssemblea();
}

return { ventSortida, extraSortida, campsSepa, targetaSepaClub, remesa, pintaMarxa, obreMarxa, pintaAssemblea, avisosInici, textActa };
};
})(typeof window !== 'undefined' ? window : globalThis);
