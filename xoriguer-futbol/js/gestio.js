// XORIGUER FUTBOL · gestió del club (sense interfície; es prova amb Node): llicències i documents, camps i vestidors,
// equipacions, avaluacions i remeses SEPA (adeutaments directes CORE, fitxer pain.008.001.02 que accepten els bancs).
'use strict';
(function (arrel) {

// ------------------------------------------------------------------ dates
const dia = d => new Date(d + 'T12:00');
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const sumaDies = (d, n) => { const x = dia(d); x.setDate(x.getDate() + n); return iso(x); };
// temporada de setembre a juny: «2026-27»; trimestres T1 (set-des), T2 (gen-mar), T3 (abr-ago)
function temporada(d) { const x = dia(d); const a = x.getMonth() >= 7 ? x.getFullYear() : x.getFullYear() - 1; return a + '-' + String((a + 1) % 100).padStart(2, '0'); }
function trimestre(d) { const m = dia(d).getMonth(); return temporada(d) + ' ' + (m >= 7 ? 'T1' : m <= 2 ? 'T2' : 'T3'); }

// ------------------------------------------------------------------ llicències i documents
// j.docs = {llicencia, naixement, revisio (data de caducitat), fitxa (signada), dni, imatge: 'si'|'no'|''}
// torna la llista de coses pendents: [{k, nivell: 'vermell'|'taronja', d?}]
function pendentsDocs(j, avui, opc = {}) {
  const d = j.docs || {}, out = [];
  const dies = opc.avisDies ?? 30;
  if (!d.llicencia) out.push({ k: 'llicencia', nivell: 'taronja' });
  if (!d.revisio) out.push({ k: 'revisio', nivell: 'taronja' });
  else if (d.revisio < avui) out.push({ k: 'revisio-caducada', nivell: 'vermell', d: d.revisio });
  else if (d.revisio <= sumaDies(avui, dies)) out.push({ k: 'revisio-caduca', nivell: 'taronja', d: d.revisio });
  if (!d.fitxa) out.push({ k: 'fitxa', nivell: 'taronja' });
  if (!d.dni) out.push({ k: 'dni', nivell: 'taronja' });
  if (d.imatge !== 'si' && d.imatge !== 'no') out.push({ k: 'imatge', nivell: 'taronja' });
  return out;
}
const potFoto = j => !j.docs || j.docs.imatge !== 'no';

// ------------------------------------------------------------------ camps i vestidors
// inst = {camps: [{id, nom, parts}], vestidors: [{id, nom}]}; franja = {id, dia (0 dl - 6 dg), inici, fi, equip, camp, part (0 = sencer, 1..n), vestidor}
const minuts = h => { const [a, b] = String(h || '0:0').split(':').map(Number); return a * 60 + (b || 0); };
const solapen = (a, b) => a.dia === b.dia && minuts(a.inici) < minuts(b.fi) && minuts(b.inici) < minuts(a.fi);
// torna [{a, b, motiu: 'camp'|'vestidor'|'equip'}]
function conflictes(quadre) {
  const out = [];
  for (let i = 0; i < quadre.length; i++) {
    for (let k = i + 1; k < quadre.length; k++) {
      const a = quadre[i], b = quadre[k];
      if (!solapen(a, b)) continue;
      if (a.camp && a.camp === b.camp && (!+a.part || !+b.part || +a.part === +b.part)) out.push({ a: a.id, b: b.id, motiu: 'camp' });
      if (a.vestidor && a.vestidor === b.vestidor) out.push({ a: a.id, b: b.id, motiu: 'vestidor' });
      if (a.equip && a.equip === b.equip) out.push({ a: a.id, b: b.id, motiu: 'equip' });
    }
  }
  return out;
}
// entrenaments al calendari a partir del quadrant: dates de les properes «setmanes» per a les franges d'un equip
function datesFranges(franges, des, setmanes) {
  const out = [];
  for (let n = 0; n < setmanes * 7; n++) {
    const d = sumaDies(des, n), ds = (dia(d).getDay() + 6) % 7;
    for (const f of franges) if (+f.dia === ds) out.push({ data: d, hora: f.inici, fi: f.fi, franja: f.id });
  }
  return out;
}

// ------------------------------------------------------------------ equipacions
// cataleg = {items: [{id, nom, talles: ['8', '10', 'S', ...], preu}]}; jugador: j.talles = {item: talla}, j.lliurat = {item: data}
function comanda(jugadors, cataleg, nomesPendent = true) {
  const out = {};
  for (const it of (cataleg && cataleg.items) || []) {
    const per = {};
    for (const j of jugadors) {
      const t = (j.talles || {})[it.id];
      if (!t || (nomesPendent && (j.lliurat || {})[it.id])) continue;
      per[t] = (per[t] || 0) + 1;
    }
    const ordre = it.talles || [];
    out[it.id] = Object.entries(per).sort((a, b) => (ordre.indexOf(a[0]) + 1 || 99) - (ordre.indexOf(b[0]) + 1 || 99));
  }
  return out;
}

// ------------------------------------------------------------------ avaluacions
const CRITERIS = ['tecnica', 'tactica', 'fisic', 'actitud', 'company', 'esforc'];
// j.aval = {'2026-27 T1': {v: {tecnica: 1..5, ...}, text}}
function mitjanaAval(a) { const v = Object.values((a && a.v) || {}).filter(x => x > 0); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0; }

// ------------------------------------------------------------------ SEPA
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
// identificador de creditor SEPA (AT-02) a partir del NIF del club: ES + control + 000 + NIF
function idCreditor(nif, pais = 'ES', sufix = '000') {
  const n = netIban(nif);
  if (!n) return '';
  const c = 98 - mod97(lletresANum(n + pais + '00'));
  return pais + String(c).padStart(2, '0') + sufix + n;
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
      + `<CdtrSchmeId><Id><PrvtId><Othr><Id>${xml(r.creditor.id)}</Id><SchmeNm><Prtry>SEPA</Prtry></SchmeNm></Othr></PrvtId></Id></CdtrSchmeId>`);
    for (const x of g) {
      L.push(`<DrctDbtTxInf><PmtId><EndToEndId>${xml(sepaTxt(x.id, 35))}</EndToEndId></PmtId><InstdAmt Ccy="EUR">${imp(x.import)}</InstdAmt>`
        + `<DrctDbtTx><MndtRltdInf><MndtId>${xml(sepaTxt(x.mandat, 35))}</MndtId><DtOfSgntr>${xml(x.dataMandat)}</DtOfSgntr></MndtRltdInf></DrctDbtTx>`
        + `<DbtrAgt><FinInstnId><Othr><Id>NOTPROVIDED</Id></Othr></FinInstnId></DbtrAgt><Dbtr><Nm>${xml(sepaTxt(x.nom, 70))}</Nm></Dbtr>`
        + `<DbtrAcct><Id><IBAN>${netIban(x.iban)}</IBAN></Id></DbtrAcct><RmtInf><Ustrd>${xml(sepaTxt(x.concepte, 140))}</Ustrd></RmtInf></DrctDbtTxInf>`);
    }
    L.push('</PmtInf>');
  });
  L.push('</CstmrDrctDbtInitn></Document>');
  return { xml: L.join('\n'), total, n: r.rebuts.length };
}

// ------------------------------------------------------------------ el que veu la família (fitxa per a famílies)
// Només el seu fill: els partits i entrenaments de les properes setmanes (i si hi és convocat), quotes i documents pendents.
// No hi va res dels altres jugadors (ni noms ni convocatòries).
// respostes (opcional): per dir quantes places de voluntari queden (sense noms)
const marcadorDe = p => { let n = 0, r = 0; for (const g of p.gols || []) { if (g.rival) r++; else n++; } return [n, r]; };
function vistaFamilia(club, t, j, avui, respostes) {
  const des = sumaDies(avui, -14), fins = sumaDies(avui, 75);
  const durada = e => (e.tipus === 'partit' ? (+t.equip.parts || 2) * (+t.equip.minutsPart || 25) + 30 : 90);
  const events = t.events.filter(e => e.data >= des && e.data <= fins).sort((a, b) => (a.data + (a.hora || '')).localeCompare(b.data + (b.hora || ''))).slice(0, 40)
    .map(e => ({ id: e.id, tipus: e.tipus, data: e.data, hora: e.hora || '', lloc: e.lloc || '', rival: e.tipus === 'partit' ? e.rival || '' : '', casa: e.casa !== false,
      nota: e.nota || '', convocat: e.tipus === 'partit' ? (e.convocats || []).includes(j.id) : true, jugat: !!(e.partit && e.partit.acabat) || !!e.fcfGols,
      gols: e.fcfGols || (e.partit && e.partit.acabat ? marcadorDe(e.partit) : null), durada: durada(e),
      // 2.7: el marcador en directe (sense noms: només el resultat i la part)
      ...(e.partit && e.partit.comencat && !e.partit.acabat ? { directe: { gols: marcadorDe(e.partit), part: e.partit.part || 1 } } : {}),
      ...(e.tasques && e.tasques.length ? { tasques: (() => { const v = voluntaris(respostes, t.id, e.id); return e.tasques.map(x => ({ id: x.id, nom: x.nom, places: +x.places || 0, ocupades: (v[x.id] || []).length })); })() } : {}) }));
  const comunicats = (t.comunicats || []).filter(c => c.data >= sumaDies(avui, -60)).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 10)
    .map(c => ({ id: c.id, data: c.data, titol: c.titol || '', text: c.text || '', de: c.de || '', ...(c.signa ? { signa: true } : {}) }));
  const quotes = (t.quotes || []).map(q => ({ nom: q.nom, import: q.import, pagat: !!(q.pagat || {})[j.id] }));
  const escut = club.escut && club.escut.length < 60000 ? club.escut : null;
  const dlg = club.lopivi && club.lopivi.delegat && club.lopivi.delegat.nom ? { nom: club.lopivi.delegat.nom, telefon: club.lopivi.delegat.telefon || '', correu: club.lopivi.delegat.correu || '' } : null;
  return { v: 1, club: { nom: club.nom || '', escut, telefon: club.telefon || '', correu: club.correu || '', ...(club.nif ? { nif: club.nif } : {}), ...(club.adreca ? { adreca: club.adreca } : {}), ...(dlg ? { delegat: dlg } : {}), ...(club.pont ? { pont: club.pont } : {}) },
    equip: t.equip.categoria || t.equip.nom || '', jugador: { nom: j.nom, dorsal: j.dorsal || '' }, baixa: j.baixa || null,
    events, quotes, comunicats, docs: j.docs ? pendentsDocs(j, avui).map(p => p.k) : [], informe: j.informeFam || null };
}
// voluntaris d'un partit o entrenament: {<tasca>: [jid]} (les famílies s'hi apunten a la seva resposta: r.tasques)
function voluntaris(respostes, tid, eid) {
  const out = {};
  for (const k of Object.keys(respostes || {})) {
    const [t, j, e] = k.split(':');
    const r = respostes[k];
    if (t !== tid || e !== eid || !r || !Array.isArray(r.tasques)) continue;
    for (const x of r.tasques) (out[x] = out[x] || []).push(j);
  }
  return out;
}
// autoritzacions signades d'un comunicat: [{j, si, nom, dni, firma, quan}] (r.signa a la resposta de la família)
function signatures(respostes, tid, cid) {
  return Object.keys(respostes || {}).filter(k => { const [t, , c] = k.split(':'); return t === tid && c === cid && respostes[k] && respostes[k].signa; })
    .map(k => ({ j: k.split(':')[1], ...respostes[k].signa })).sort((a, b) => (a.quan || 0) - (b.quan || 0));
}

// ------------------------------------------------------------------ comptabilitat (2.5)
// moviments: [{id, data, concepte, import (positiu: ingrés; negatiu: despesa), cat, equip?, nota?}]
const CATS = {
  ingres: ['quotes', 'subvencions', 'patrocinis', 'bar', 'loteria', 'campus', 'altresI'],
  despesa: ['federacio', 'arbitratges', 'material', 'equipacions', 'installacions', 'desplacaments', 'entrenadors', 'assegurances', 'altresD'],
};
const centims = x => Math.round((+x || 0) * 100);
// resum d'una temporada: totals, per categoria (amb pressupost) i per mes; extres: [{cat, import}] (p. ex. les quotes cobrades a l'app)
function resumComptes(moviments, temp, pressupost = {}, extres = []) {
  const l = (moviments || []).filter(m => !temp || temporada(m.data) === temp);
  const cats = {}, mesos = {};
  let ing = 0, des = 0;
  const suma = (cat, imp, mes) => {
    const c = centims(imp);
    cats[cat] = (cats[cat] || 0) + c;
    if (c >= 0) ing += c; else des -= c;
    if (mes) { const m = mesos[mes] = mesos[mes] || { ing: 0, des: 0 }; if (c >= 0) m.ing += c; else m.des -= c; }
  };
  for (const m of l) suma(m.cat || (m.import >= 0 ? 'altresI' : 'altresD'), m.import, m.data.slice(0, 7));
  for (const x of extres) suma(x.cat, x.import, null);
  const perCat = Object.keys({ ...cats, ...pressupost }).map(cat => ({ cat, tipus: CATS.despesa.includes(cat) ? 'despesa' : 'ingres', real: (cats[cat] || 0) / 100,
    pressupost: +pressupost[cat] || 0 })).sort((a, b) => Math.abs(b.real) - Math.abs(a.real));
  return { ingressos: ing / 100, despeses: des / 100, saldo: (ing - des) / 100, n: l.length, perCat,
    mesos: Object.keys(mesos).sort().map(m => ({ mes: m, ingressos: mesos[m].ing / 100, despeses: mesos[m].des / 100 })) };
}
// respostes de les famílies a un partit o entrenament: {si: [jid], no: [jid], nota: {jid: text}}
function respostesDe(respostes, tid, eid) {
  const out = { si: [], no: [], nota: {} };
  for (const k of Object.keys(respostes || {})) {
    const [t, j, e] = k.split(':');
    if (t !== tid || e !== eid) continue;
    const r = respostes[k];
    if (!r || typeof r.va !== 'boolean') continue;
    (r.va ? out.si : out.no).push(j);
    if (r.nota) out.nota[j] = r.nota;
  }
  return out;
}

// els cotxes d'un partit a fora: {ofereixen: [{j, places}], necessiten: [j], places, falten}
function cotxes(respostes, tid, eid) {
  const out = { ofereixen: [], necessiten: [], places: 0 };
  for (const k of Object.keys(respostes || {})) {
    const [t, j, e] = k.split(':');
    const r = respostes[k];
    if (t !== tid || e !== eid || !r || !r.va || !r.cotxe) continue;
    if (r.cotxe.places > 0) { out.ofereixen.push({ j, places: +r.cotxe.places }); out.places += +r.cotxe.places; }
    else if (r.cotxe.necessita) out.necessiten.push(j);
  }
  out.falten = Math.max(0, out.necessiten.length - out.places);
  return out;
}
// qui ha llegit un comunicat: [jid]
function lectures(respostes, tid, cid) {
  return Object.keys(respostes || {}).filter(k => { const [t, , c] = k.split(':'); return t === tid && c === cid && respostes[k] && respostes[k].llegit; }).map(k => k.split(':')[1]);
}

// ------------------------------------------------------------------ calendari de la FCF
const slug = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// https://www.fcf.cat/ca/competicio/2026-2027/tercera-divisio-alevi-s12/grup-1/calendari -> {temporada, competicio, grup}
function rutaFcf(url) {
  const m = String(url || '').match(/competicio\/(\d{4}-\d{4})\/([a-z0-9-]+)\/([a-z0-9-]+)/i);
  return m ? { temporada: m[1], competicio: m[2].toLowerCase(), grup: m[3].toLowerCase() } : null;
}
// la resposta de /api/competition/partidos -> partits d'un equip (codi de la FCF)
function partitsFcf(json, codEquip) {
  const out = [];
  for (const llista of Object.values((json && json.partidos) || {})) {
    for (const p of llista || []) {
      const casa = String(p.CODEQUIPO_CASA) === String(codEquip), fora = String(p.CODEQUIPO_FUERA) === String(codEquip);
      if (!casa && !fora) continue;
      let data = '', hora = '';
      if (p.COMIENZO1 && /^\d{4}-\d\d-\d\d[T ]\d\d:\d\d/.test(p.COMIENZO1)) { data = p.COMIENZO1.slice(0, 10); hora = p.COMIENZO1.slice(11, 16); }
      else if (/^\d\d\/\d\d\/\d{4}$/.test(p.FECHA_JORNADA || '')) { const [d, m, a] = p.FECHA_JORNADA.split('/'); data = `${a}-${m}-${d}`; }
      if (!data) continue;
      out.push({ acta: String(p.CODACTA), jornada: +p.JORNADA || 0, data, hora, casa, rival: String((casa ? p.NOMBRE_FUERA : p.NOMBRE_CASA) || '').replace(/\s*"([A-Za-z])"\s*$/, ' $1').trim(),
        lloc: String(p.CAMPO || '').trim(), gols: p.GOLES_CASA != null && p.GOLES_FUERA != null ? (casa ? [+p.GOLES_CASA, +p.GOLES_FUERA] : [+p.GOLES_FUERA, +p.GOLES_CASA]) : null });
    }
  }
  return out.sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
}
// els equips del grup (dels partits): [{cod, nom}]
function equipsFcf(json) {
  const m = new Map();
  for (const llista of Object.values((json && json.partidos) || {})) for (const p of llista || []) {
    if (p.CODEQUIPO_CASA) m.set(String(p.CODEQUIPO_CASA), String(p.NOMBRE_CASA || '').trim());
    if (p.CODEQUIPO_FUERA) m.set(String(p.CODEQUIPO_FUERA), String(p.NOMBRE_FUERA || '').trim());
  }
  return [...m].map(([cod, nom]) => ({ cod, nom })).sort((a, b) => a.nom.localeCompare(b.nom));
}
// el text copiat de la pàgina de resultats o calendari: «CASA / [ACTA TANCADA] / dd/mm/aaaa / hh:mm / [2 / - / 1] / FORA / [INFORMACIÓ DEL CAMP / camp]»
// -> [{casa, fora, data, hora, gols: [casa, fora] | null, lloc}]
function llegeixTextFcf(text) {
  const L = String(text || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean).filter(x => !/^(VS|VEURE ACTA|R|ACTA TANCADA|ACTA OBERTA|ACTA)$/i.test(x));
  const CAMP = /^INFORMACI[ÓO] DEL CAMP$/i;
  const out = [];
  for (let i = 1; i + 1 < L.length; i++) {
    const d = L[i].match(/^(\d\d)\/(\d\d)\/(\d{4})$/);
    if (!d) continue;
    let k = i + 1;
    const hora = /^\d\d:\d\d$/.test(L[k]) ? L[k++] : '';
    let gols = null;
    if (/^\d+$/.test(L[k] || '') && L[k + 1] === '-' && /^\d+$/.test(L[k + 2] || '')) { gols = [+L[k], +L[k + 2]]; k += 3; }
    else { const g = (L[k] || '').match(/^(\d+)\s*-\s*(\d+)$/); if (g) { gols = [+g[1], +g[2]]; k++; } }
    const fora = L[k], casa = L[i - 1];
    if (!fora || !casa || /^\d/.test(casa) || CAMP.test(casa) || /^\d\d\/\d\d/.test(fora) || CAMP.test(fora) || /^JORNADA/i.test(casa) || casa === '-') continue;
    const lloc = CAMP.test(L[k + 1] || '') && L[k + 2] && !/^\d\d\/\d\d\/\d{4}$/.test(L[k + 2]) ? L[k + 2] : '';
    out.push({ casa, fora, data: `${d[3]}-${d[2]}-${d[1]}`, hora, gols, lloc });
  }
  return out;
}
// el text de la pàgina de classificació: «1 / EQUIP / PUNTS / 22 / 2 / ...» -> [{pos, nom, punts}]
function llegeixClassificacio(text) {
  const L = String(text || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  const out = [];
  for (let i = 0; i + 3 < L.length; i++) {
    if (!/^\d{1,2}$/.test(L[i]) || /^\d/.test(L[i + 1]) || !/^PUNTS$/i.test(L[i + 2]) || !/^\d+$/.test(L[i + 3])) continue;
    if (+L[i] !== out.length + 1) continue;
    out.push({ pos: +L[i], nom: L[i + 1], punts: +L[i + 3] });
    i += 3;
  }
  return out;
}
// la pàgina de classificació de fcf.cat desada amb Ctrl+S (HTML): primer pel text visible (com si s'hagués copiat);
// si no, per la taula (fila: posició, equip, ... i la columna «Punts»/«Pts»)
function classificacioDeHtml(html) {
  const t = llegeixClassificacio(textDeHtml(html));
  if (t.length) return t;
  const cel = c => textDeHtml(c).replace(/\s+/g, ' ').trim();
  const files = [...String(html || '').matchAll(/<tr\b[\s\S]*?<\/tr>/gi)].map(m => [...m[0].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(x => cel(x[1])));
  let colP = -1;
  const out = [];
  for (const f of files) {
    const iP = f.findIndex(c => /^(punts|pts|puntos|points)\.?$/i.test(c));
    if (iP >= 0 && !out.length) { colP = iP; continue; }
    const i0 = f.findIndex(c => /^\d{1,2}$/.test(c));
    if (i0 < 0 || +f[i0] !== out.length + 1) continue;
    const nom = f.slice(i0 + 1).find(c => /\p{L}{2}/u.test(c));
    const pts = colP >= 0 ? f[colP] : f.slice(i0 + 1).find(c => /^\d+$/.test(c));
    if (!nom || !/^\d+$/.test(String(pts || ''))) continue;
    out.push({ pos: +f[i0], nom, punts: +pts });
  }
  return out;
}
// quin equip de la llista és el nostre: el que més s'assembla al nom del club i a la lletra de l'equip
function millorEquip(equips, nomClub, nomEquip) {
  const paraules = slug(nomClub).split('-').filter(p => p.length > 2 && !['club', 'futbol', 'esportiu', 'esportiva', 'associacio', 'fundacio'].includes(p));
  const lletra = (String(nomEquip || '').match(/\b([A-H])\s*$/) || [])[1];
  let millor = null, punts = 0;
  for (const e of equips) {
    const s = slug(e.nom);
    let p = paraules.filter(x => s.includes(x)).length * 2;
    if (lletra && new RegExp('-' + lletra.toLowerCase() + '$').test(s)) p += 1;
    if (p > punts) { punts = p; millor = e; }
  }
  return millor;
}
// què canvia al calendari: partits nous i canvis de dia, hora o camp (dels que encara no s'han jugat)
// el fitxer .ics de la FCF («Exportar ICS» a la pàgina de l'equip): tots els partits de la temporada, jugats i per jugar,
// amb el dia, l'hora, el local i el visitant (sense resultats). Torna el mateix que llegeixTextFcf.
const netEquipFcf = n => String(n || '').replace(/\s+/g, ' ').replace(/\s+,/g, ',').replace(/\s*"([A-Za-z])"\s*$/, ' $1').trim();
function llegeixIcsFcf(text) {
  const lin = String(text || '').replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
  const des = v => v.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1');
  const out = [];
  let ev = null;
  for (const l of lin) {
    if (/^BEGIN:VEVENT/i.test(l)) { ev = {}; continue; }
    if (/^END:VEVENT/i.test(l)) {
      const m = ev && ev.SUMMARY && ev.SUMMARY.match(/^(.+?)\s+(?:vs\.?|-)\s+(.+)$/i);
      const d = ev && ev.DTSTART && ev.DTSTART.match(/(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)\d\d(Z?))?/);
      if (m && d) {
        let data = d[1] + '-' + d[2] + '-' + d[3], hora = d[4] ? d[4] + ':' + d[5] : '';
        if (d[6]) {   // en UTC: a l'hora d'aquí
          const x = new Date(Date.UTC(+d[1], +d[2] - 1, +d[3], +d[4], +d[5]));
          data = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
          hora = String(x.getHours()).padStart(2, '0') + ':' + String(x.getMinutes()).padStart(2, '0');
        }
        const g = m[2].match(/^(.*?)\s+(\d+)\s*-\s*(\d+)$/);
        out.push({ casa: netEquipFcf(m[1]), fora: netEquipFcf(g ? g[1] : m[2]), data, hora: hora === '00:00' ? '' : hora, gols: null, lloc: ev.LOCATION ? des(ev.LOCATION).trim() : '' });
      }
      ev = null; continue;
    }
    if (!ev) continue;
    const k = l.match(/^([A-Z-]+)(?:;[^:]*)?:(.*)$/i);
    if (k) ev[k[1].toUpperCase()] = k[1].toUpperCase() === 'SUMMARY' ? des(k[2]).trim() : k[2].trim();
  }
  return out.sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
}
// un .ics de la FCF -> {nostre, llista} des del punt de vista de l'equip que hi surt a tots els partits (el nostre)
function partitsIcsFcf(text) {
  const l = llegeixIcsFcf(text);
  const n = {};
  for (const p of l) for (const x of [p.casa, p.fora]) n[x] = (n[x] || 0) + 1;
  const nostre = Object.keys(n).sort((a, b) => n[b] - n[a])[0] || '';
  return { nostre, llista: l.filter(p => p.casa === nostre || p.fora === nostre).map(p => ({ acta: 'ics-' + slug(p.casa) + '-' + slug(p.fora), data: p.data, hora: p.hora,
    casa: p.casa === nostre, rival: p.casa === nostre ? p.fora : p.casa, lloc: p.lloc || '', gols: null })) };
}
function diffFcf(events, partits) {
  const nous = [], canvis = [];
  for (const p of partits) {
    const e = events.find(x => x.tipus === 'partit' && x.fcf === p.acta);
    if (!e) { nous.push(p); continue; }
    if (e.partit) continue;
    const camps = [];
    if (e.data !== p.data) camps.push('data');
    if (p.hora && e.hora !== p.hora) camps.push('hora');
    if (p.lloc && e.lloc !== p.lloc) camps.push('lloc');
    if (camps.length) canvis.push({ e, p, camps });
  }
  return { nous, canvis };
}

// ------------------------------------------------------------------ el club a la FCF (dades públiques de fcf.cat)
// «BIEL ANGLES GRAELL» -> «Biel Angles Graell»; «BARELLAS PERE, MARIA» -> «Maria Barellas Pere»
function nomPersona(t) {
  let x = String(t || '').replace(/\s+/g, ' ').trim();
  const m = x.match(/^([^,]+),\s*(.+)$/);
  if (m) x = m[2] + ' ' + m[1];
  return x.toLowerCase().split(' ').map((w, i) => (i && /^(de|del|dels|la|les|i|el|y)$/.test(w) ? w
    : w.replace(/(^|[-'’])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()).replace(/^(d|l)'(\p{L})/u, (_, a, b) => (i ? a : a.toUpperCase()) + "'" + b.toUpperCase()))).join(' ');
}
const clauNom = t => slug(t).split('-').filter(Boolean).sort().join('-');
// la pàgina d'un equip a fcf.cat (Next.js): les dades venen dins del HTML (initialData)
function dadesPaginaEquip(html) {
  let f = '';
  const re = /self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/g;
  let m;
  while ((m = re.exec(String(html || '')))) { try { f += JSON.parse('"' + m[1] + '"'); } catch (e) { /* tros trencat */ } }
  for (let i = f.indexOf('"initialData":{'); i >= 0; i = f.indexOf('"initialData":{', i + 1)) {
    const ini = i + 14;
    let d = 0, str = false, j = ini;
    for (; j < f.length; j++) {
      const c = f[j];
      if (str) { if (c === '\\') j++; else if (c === '"') str = false; }
      else if (c === '"') str = true;
      else if (c === '{') d++;
      else if (c === '}' && !--d) { j++; break; }
    }
    try {
      const o = JSON.parse(f.slice(ini, j));
      if (o && o.teams && o.info) return { info: o.info, teams: o.teams, people: o.people || [] };
      if (o && (o.players || o.staff)) return { info: o.info || null, players: o.players || [], staff: o.staff || [], kits: o.kits || [], campos: o.campos || null, matches: o.matches || [] };
    } catch (e) { /* el següent */ }
  }
  return null;
}
const COLOR = /^#[0-9a-f]{6}$/i;
const DIBUIX = { barres: 'barres', ratlles: 'ratlles', franges: 'ratlles', rayas: 'barres', bandes: 'banda', banda: 'banda', meitats: 'meitats', mitad: 'meitats', quarts: 'quarts', cuadros: 'quarts' };
// una equipació de la FCF -> {n (1a, 2a...), samarreta: [c1, c2], dibuix, pantalo: [c1, c2], mitges: [c1, c2]}
function kitFcf(k) {
  const c = (a, b) => [COLOR.test(k[a] || '') ? k[a].toUpperCase() : '#FFFFFF', COLOR.test(k[b] || '') ? k[b].toUpperCase() : (COLOR.test(k[a] || '') ? k[a].toUpperCase() : '#FFFFFF')];
  const css = String(k.CLASE_CSS_CAMISETA || '') + ' ' + String(k.NOMBRE_CAMISETA || '');
  const d = Object.keys(DIBUIX).find(x => new RegExp(x, 'i').test(css));
  return { n: +k.PRINCIPAL || 1, samarreta: c('COLOR_CAMISETA1', 'COLOR_CAMISETA2'), dibuix: d ? DIBUIX[d] : 'llisa', pantalo: c('COLOR_PANTALON1', 'COLOR_PANTALON2'), mitges: c('COLOR_MEDIAS1', 'COLOR_MEDIAS2') };
}
const DIES_FCF = ['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO', 'DOMINGO'];
// horari d'entrenament i de partit de la fitxa de l'equip: {entrenos: [{dia (0 dl), hora, camp}], partit: {dia, hora, camp}}
function horarisFcf(cp) {
  if (!cp) return { entrenos: [], partit: null };
  const hora = h => (/^\d\d?:\d\d/.test(h || '') ? String(h).padStart(5, '0').slice(0, 5) : '');
  const he = hora(cp.ENTRENAR_HORARIO), camp = String(cp.campo_entrenamiento || '').trim();
  const entrenos = he ? DIES_FCF.map((d, i) => (String(cp['ENTRENAR_' + d]) === '1' ? { dia: i, hora: he, camp } : null)).filter(Boolean) : [];
  const dj = +cp.JUGAR_DIA; // 1 dl ... 7 dg (a la FCF, 6 = dissabte)
  const partit = dj >= 1 && dj <= 7 ? { dia: dj - 1, hora: hora(cp.JUGAR_HORARIO), camp: String(cp.campo_juego || '').trim() } : null;
  return { entrenos, partit };
}
// noms de la FCF que encara no són a la plantilla (sense duplicar «Biel Angles» i «BIEL ANGLES GRAELL»)
function jugadorsNous(existents, noms) {
  const tenim = existents.map(j => clauNom(j.nom)).filter(Boolean);
  const out = [], vistos = new Set();
  for (const n of noms) {
    const k = clauNom(n);
    if (!k || vistos.has(k)) continue;
    vistos.add(k);
    const p = k.split('-');
    const hiEs = tenim.some(t => { if (t === k) return true; const q = t.split('-'); const [a, b] = q.length <= p.length ? [q, p] : [p, q]; return a.length >= 2 && a.every(x => b.includes(x)); });
    if (!hiEs) out.push(nomPersona(n));
  }
  return out;
}
// /api/competition/classificacio -> [{pos, nom, cod, pj, g, e, p, gf, gc, punts, nostre}]
function classificacio(json, cod) {
  return ((json && json.data) || []).map(r => ({ pos: +r.position || 0, nom: String((r.team && r.team.name) || '').trim(), cod: String((r.team && r.team.teamId) || ''),
    pj: +r.played || 0, g: +r.won || 0, e: +r.drawn || 0, p: +r.lost || 0, gf: +r.goalsFor || 0, gc: +r.goalsAgainst || 0, punts: Math.round(+r.points || 0),
    nostre: !!cod && String((r.team && r.team.teamId) || '') === String(cod) })).sort((a, b) => a.pos - b.pos);
}
// /api/competition/goleadores -> [{nom, equip, gols, nostre}] (sense llicències ni codis)
function golejadors(json, cod, n = 15) {
  return (Array.isArray(json) ? json : (json && json.data) || []).map(g => ({ nom: nomPersona(g.nombre_jugador), equip: String(g.nombre_equipo || '').trim(), gols: +g.goles || 0, nostre: !!cod && String(g.codequipo) === String(cod) }))
    .sort((a, b) => b.gols - a.gols).slice(0, n);
}

// --- el club i els equips, de la pàgina desada (HTML) o del text copiat
// club: {nom, codi, localitat, delegacio, slug, escut, equips: [{nom, lletra, categoria, slug}], directiva: [{nom, carrec}]}
// equip: {nom, lletra, categoria, cod, slug, club, jugadors: [nom], tecnics: [{nom, carrec}], kits, horaris, grup, partits (format de l'API)}
const lletraDe = t => ((String(t || '').match(/[,\s]["«“']?([A-H])["»”']?\s*$/) || [])[1] || '');
const senseDup = (l, k) => { const v = new Set(); return l.filter(x => { const c = k(x); if (!c || v.has(c)) return false; v.add(c); return true; }); };
function clubDeFcf(o) {
  const i = o.info || {};
  return { tipus: 'club', nom: String(i.NOMBRE || '').trim(), codi: String(i.CODCLUB || ''), localitat: String(i.LOCALIDAD || '').trim(), delegacio: String(i.DELEGACION || '').trim(),
    slug: String(i.slug || i.nombre_club_url || ''), escut: i.FICHERO ? 'https://files.fcf.cat/escudos/clubes/escudos/' + i.FICHERO : '',
    equips: senseDup((o.teams || []).map(t => ({ nom: String(t.nombre_equipo || '').trim(), lletra: String(t.letra_equipo || '').trim(), categoria: String(t.categoria_nombre || '').trim(), slug: String(t.team_slug || t.slug || '') })), t => t.categoria + '|' + t.lletra),
    directiva: senseDup((o.people || []).map(p => ({ nom: nomPersona(p.NOMBRE_PERSONA), carrec: String(p.TIPO || '').trim() })), p => slug(p.nom) + '|' + slug(p.carrec)) };
}
function equipDeFcf(o) {
  const i = o.info || {};
  const cod = String(i.CODEQUIPO || '');
  const grup = ((o.matches || []).find(m => m.CODGRUPO) || {}).CODGRUPO;
  return { tipus: 'equip', nom: String(i.NOMBRE_EQUIPO || '').trim(), lletra: lletraDe(i.NOMBRE_EQUIPO), categoria: String(i.CATEGORIA_EQUIPO || '').trim(), cod, slug: String(i.team_slug || ''),
    club: String(i.NOMBRE || '').trim(), jugadors: senseDup((o.players || []).map(p => String(p.NOMBRE || '').trim()), clauNom),
    tecnics: senseDup((o.staff || []).map(p => ({ nom: nomPersona(p.NOMBRE), carrec: String(p.CARGO || '').trim() })), p => slug(p.nom) + '|' + slug(p.carrec)),
    kits: (o.kits || []).map(kitFcf).sort((a, b) => a.n - b.n), horaris: horarisFcf(o.campos), grup: grup ? String(grup) : '', partits: o.matches || [] };
}
// el text visible d'una pàgina desada, una línia per element (sense scripts ni estils)
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };
function textDeHtml(html) {
  return String(html || '').replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, '\n')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1)) : (ENT[e.toLowerCase()] ?? m));
}
// una pàgina de fcf.cat desada (HTML) -> club o equip (o null). La pàgina d'un equip desada amb Ctrl+S porta les dades del club
// amagades i els jugadors i el cos tècnic només al text visible: aleshores mana el text.
function deHtmlFcf(html) {
  const o = dadesPaginaEquip(html);
  const t = /JUGADORS|COS T[ÈE]CNIC/i.test(String(html || '')) ? deTextFcf(textDeHtml(html)) : null;
  if (t && t.tipus === 'equip' && (t.jugadors.length || t.tecnics.length)) {
    if (o && !o.teams) {
      const e = equipDeFcf(o);
      return { ...e, jugadors: e.jugadors.length ? e.jugadors : t.jugadors, tecnics: e.tecnics.length ? e.tecnics : t.tecnics,
        horaris: e.horaris.entrenos.length || e.horaris.partit ? e.horaris : t.horaris, categoria: e.categoria || t.categoria, nom: e.nom || t.nom };
    }
    return { ...t, club: t.club || (o && o.info ? String(o.info.NOMBRE || '').trim() : '') };
  }
  if (!o) return t;
  return o.teams ? clubDeFcf(o) : equipDeFcf(o);
}
const CARRECS = /^(PRESIDENT|VICEPRESIDENT|SECRETARI|TRESORER|VOCAL|DELEGAT|DIRECTOR|GERENT|COORDINADOR|COMPTADOR)/i;
const TECNICS = /ENTRENADOR|DELEGAT|AUXILIAR|PREPARADOR|MONITOR|COORDINADOR|FISIO|METGE|ENCARREGAT|T[ÈE]CNIC|DIRECTOR|INFERMER|PORTERS/i;
const DIES_TXT = [/^(DL|DILLUNS)$/, /^(DT|DM|DIMARTS)$/, /^(DC|DX|DIMECRES)$/, /^(DJ|DIJOUS)$/, /^(DV|DIVENDRES)$/, /^(DS|DISSABTE)$/, /^(DG|DIUMENGE)$/];
// «DL I DC - 18:00H» -> {dies: [0, 2], hora: '18:00'}
function diesHora(t) {
  const m = String(t || '').toUpperCase().match(/^(.+?)\s*-\s*(\d{1,2})[:.](\d\d)\s*H?$/);
  if (!m) return null;
  const dies = m[1].split(/\s*(?:,|\bI\b|\bY\b|\/)\s*/).map(x => x.trim()).filter(Boolean).map(x => DIES_TXT.findIndex(r => r.test(x))).filter(x => x >= 0);
  return dies.length ? { dies, hora: m[2].padStart(2, '0') + ':' + m[3] } : null;
}
// els partits de la llista de la pàgina d'un equip («J.1», local, resultat o «VS», dia, hora, visitant), des del punt de vista
// del nostre equip (nom «VALLMOLL C.D., A»): [{acta, data, hora, casa, rival, lloc, gols}] (com partitsFcf; mateixa acta que el .ics)
function partitsPaginaFcf(L0, nostre) {
  const L = L0.filter(x => !/^(R|ACTA|ACTA TANCADA|ACTA OBERTA|VEURE ACTA)$/i.test(x));
  const n = slug(netEquipFcf(String(nostre || '').replace(/,\s*([A-H])$/, ' $1')));
  const out = [];
  for (let i = 1; i + 2 < L.length; i++) {
    if (!/^J\.?\s*\d+$/i.test(L[i])) continue;
    let k = i + 1, gols = null;
    if (/^\d+$/.test(L[k]) && L[k + 1] === '-' && /^\d+$/.test(L[k + 2] || '')) { gols = [+L[k], +L[k + 2]]; k += 3; }
    else if (/^VS$/i.test(L[k])) k++;
    const d = (L[k] || '').match(/^(\d\d)\/(\d\d)\/(\d\d|\d{4})$/);
    if (!d) continue;
    k++;
    const h = (L[k] || '').match(/^[·\s]*(\d{1,2})[:.](\d\d)\s*H?$/i);
    if (h) k++;
    const casa = netEquipFcf(L[i - 1]), fora = netEquipFcf(L[k] || '');
    if (!casa || !fora || /^J\.?\s*\d+$/i.test(L[k])) continue;
    const som = slug(casa) === n ? true : slug(fora) === n ? false : null;
    if (som === null) continue;
    out.push({ acta: 'ics-' + slug(casa) + '-' + slug(fora), data: (d[3].length === 2 ? '20' + d[3] : d[3]) + '-' + d[2] + '-' + d[1], hora: h ? h[1].padStart(2, '0') + ':' + h[2] : '',
      casa: som, rival: som ? fora : casa, lloc: '', gols: gols ? (som ? gols : [gols[1], gols[0]]) : null });
  }
  return out;
}
// el text copiat de la pàgina del club o d'un equip
function deTextFcf(text) {
  const L = String(text || '').split(/\r?\n/).map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const U = L.map(x => x.toUpperCase());
  const ix = re => U.findIndex(x => re.test(x));
  const iJug = ix(/^JUGADORS$/), iTec = ix(/^COS T[ÈE]CNIC$/);
  if (iJug >= 0 || iTec >= 0) {
    const iGrup = ix(/^GRUP\s*\d+/);
    let categoria = '';
    for (let k = iGrup - 1; k >= 0; k--) if (L[k] !== '/') { categoria = L[k]; break; }
    const titol = L.find(x => /,\s*[A-H]$/.test(x)) || '';
    const jugadors = iJug >= 0 ? L.slice(iJug + 1, iTec > iJug ? iTec : undefined).filter(x => !/^(DESPLEGAR LLISTAT|PLEGAR LLISTAT|VEURE.*)$/i.test(x) && x.length <= 60 && !/^\d+$/.test(x)) : [];
    const tecnics = [];
    if (iTec >= 0) for (let k = iTec + 1; k + 1 < L.length && TECNICS.test(L[k + 1]) && !TECNICS.test(L[k]); k += 2) tecnics.push({ nom: nomPersona(L[k]), carrec: titolCarrec(L[k + 1]) });
    const horari = re => { const k = ix(re); if (k < 0) return null; for (let q = k + 1; q < Math.min(L.length, k + 4); q++) { const h = diesHora(L[q]); if (h) { const z = L.slice(q + 1, q + 3).findIndex(x => /^TERRENY DE JOC:/i.test(x)); const t = z >= 0 ? L[q + 1 + z].replace(/^TERRENY DE JOC:\s*/i, '').trim() || (L[q + 2 + z] && !/^(HORARI|D'ENTRENAMENT|\d)/i.test(L[q + 2 + z]) ? L[q + 2 + z] : '') : ''; return { ...h, camp: t }; } } return null; };
    const he = horari(/^D'ENTRENAMENT$|^HORARI I LLOC D'ENTRENAMENT$/), hp = horari(/^HORARI I LLOC DE PARTITS$/);
    return { tipus: 'equip', nom: titol, lletra: lletraDe(titol), categoria, cod: '', slug: '', club: titol.replace(/,\s*[A-H]$/, ''),
      jugadors: senseDup(jugadors, clauNom), tecnics, kits: [], llista: partitsPaginaFcf(L, titol),
      horaris: { entrenos: he ? he.dies.map(d => ({ dia: d, hora: he.hora, camp: he.camp })) : [], partit: hp ? { dia: hp.dies[0], hora: hp.hora, camp: hp.camp } : null }, grup: '', partits: [] };
  }
  const iEq = ix(/EQUIPS DEL CLUB/);
  if (iEq < 0) return null;
  const amb = /^(.*?)\s*["«“'”]([A-H])["»”'“]\s*$/;
  const equips = [];
  let nom = '';
  for (let k = iEq + 1; k + 1 < L.length; k++) {
    const m = L[k].match(amb);
    if (!m || amb.test(L[k + 1])) continue;
    nom = nom || m[1].trim();
    equips.push({ nom: m[1].trim(), lletra: m[2], categoria: L[k + 1], slug: '' });
    k++;
  }
  const dada = re => { const k = ix(re); return k >= 0 && L[k + 1] ? L[k + 1] : ''; };
  const directiva = [];
  const iDir = ix(/^DIRECTIVA$/);
  if (iDir >= 0) for (let k = iDir + 1; k + 1 < L.length && CARRECS.test(L[k + 1]) && !CARRECS.test(L[k]); k += 2) directiva.push({ nom: nomPersona(L[k]), carrec: titolCarrec(L[k + 1]) });
  return { tipus: 'club', nom, codi: dada(/^CODI CLUB$/), localitat: dada(/^LOCALITAT$/).replace(/\s*\(.*\)$/, ''), delegacio: dada(/^DELEGACI[ÓO]$/), slug: '', escut: '',
    equips: senseDup(equips, t => t.categoria + '|' + t.lletra), directiva: senseDup(directiva, p => slug(p.nom) + '|' + slug(p.carrec)) };
}
const titolCarrec = t => { const x = String(t || '').toLowerCase(); return x.charAt(0).toUpperCase() + x.slice(1); };

// ------------------------------------------------------------------ passar de temporada
// a quin equip van els jugadors l'any que ve: Aleví S11 A -> Aleví S12 A -> Infantil S13 A...; Benjamí B -> Aleví B
const CLASSES = ['debutant', 'prebenjami', 'benjami', 'alevi', 'infantil', 'cadet', 'juvenil'];
const CLASSE_S = { 6: 'debutant', 7: 'prebenjami', 8: 'prebenjami', 9: 'benjami', 10: 'benjami', 11: 'alevi', 12: 'alevi', 13: 'infantil', 14: 'infantil', 15: 'cadet', 16: 'cadet', 17: 'juvenil', 18: 'juvenil', 19: 'juvenil' };
function seguentEquip(t, equips) {
  const s = slug(t.equip.categoria || t.equip.nom);
  const lletra = (s.match(/-([a-h])$/) || [])[1] || '';
  const fem = /femeni/.test(s);
  const candidats = equips.filter(x => x !== t && /femeni/.test(slug(x.equip.categoria || x.equip.nom)) === fem);
  const amb = (l, prova) => l.find(x => prova(slug(x.equip.categoria || x.equip.nom)) && (lletra ? new RegExp('-' + lletra + '$').test(slug(x.equip.categoria || x.equip.nom)) : true)) || l.find(x => prova(slug(x.equip.categoria || x.equip.nom)));
  const sn = s.match(/(?:^|-)s(\d{1,2})(?:-|$)/);
  if (sn) {
    const n = +sn[1] + 1;
    const r = amb(candidats, x => new RegExp('(^|-)s' + n + '(-|$)').test(x));
    if (r) return r;
    if (CLASSE_S[n]) { const r2 = amb(candidats, x => x.includes(CLASSE_S[n]) && !/(^|-)s\d/.test(x)); if (r2) return r2; }
    return null;
  }
  const i = CLASSES.findIndex(c => s.includes(c));
  if (i < 0 || i === CLASSES.length - 1) return null;
  return amb(candidats, x => x.includes(CLASSES[i + 1])) || null;
}
// tanca la temporada: els jugadors van a l'equip que toca (desti[tid] = tid nou | null, que es queden | 'fora', que surten),
// el calendari passat, les respostes i els comunicats s'esborren; cada jugador guarda el resum de la temporada (resum[jid]).
// Torna {mouen: [[j, de, a]], surten: [[j, de]], events, quotes}
function passaTemporada(C, opc) {
  const { desti = {}, resum = {}, avui, quotes = false } = opc;
  const temp = temporada(sumaDies(avui, -60));
  const out = { mouen: [], surten: [], events: 0, quotes: 0 };
  const origen = new Map(C.equips.map(t => [t.id, t.jugadors.slice()]));
  for (const t of C.equips) for (const j of origen.get(t.id)) {
    j.temporades = (j.temporades || []).filter(x => x.t !== temp).concat([{ t: temp, equip: t.equip.categoria || t.equip.nom || '', ...(resum[j.id] || {}) }]);
    if (j.docs) { delete j.docs.llicencia; delete j.docs.fitxa; }
    delete j.baixa; delete j.targetes; delete j.informeFam;
  }
  for (const t of C.equips) {
    const d = desti[t.id];
    if (!d || d === t.id) continue;
    const nou = d === 'fora' ? null : C.equips.find(x => x.id === d);
    for (const j of origen.get(t.id)) {
      t.jugadors.splice(t.jugadors.indexOf(j), 1);
      if (nou) { j.familia = false; if (nou.jugadors.some(x => x.id === j.id)) j.id = j.id + 'x'; nou.jugadors.push(j); out.mouen.push([j, t, nou]); }
      else out.surten.push([j, t]);
    }
  }
  for (const t of C.equips) {
    const n = t.events.length;
    t.events = t.events.filter(e => e.data >= avui && !(e.partit && e.partit.acabat));
    out.events += n - t.events.length;
    if (quotes) { out.quotes += t.quotes.length; t.quotes = []; }
    t.directe = null;
    t.comunicats = [];
    if (t.equip.fcf) t.equip.fcf = { slug: t.equip.fcf.slug || '' };
  }
  C.respostes = {};
  return out;
}

// ------------------------------------------------------------------ 2.6: el que cal fer, conflictes de camp i recordatoris
const msDe = (d, h) => new Date(d + 'T' + (h || '10:00') + ':00').getTime();
const reals26 = C => (C.equips || []).filter(t => !t.buit);
const ambFamilia = t => new Set((t.jugadors || []).filter(j => j.familia && !j.baixa).map(j => j.id));
const respost = (respostes, tid, jid, eid) => { const r = (respostes || {})[tid + ':' + jid + ':' + eid]; return !!r && (typeof r.va === 'boolean'); };
const signat = (respostes, tid, jid, cid) => { const r = (respostes || {})[tid + ':' + jid + ':' + cid]; return !!(r && r.signa); };
const duradaPartit = t => (+t.equip.parts || 2) * (+t.equip.minutsPart || 25) + 30;
// partits a casa de tot el club que no hi caben: [{data, a: {t, e}, b: {t, e}}]
// 2.15: amb les instal·lacions (C.camps.inst.camps, cadascun amb parts 1, 2 o 4), un partit sense lloc va a qualsevol camp del
// club i un amb el nom d'un camp, a aquell camp. Un de futbol 11 ocupa un camp sencer; un de futbol 7 (o menys), mig camp si es pot dividir.
// Un partit a un altre lloc, o un club sense instal·lacions: com abans (dos partits al mateix lloc que se solapen).
function cabenPartits(inst, l) {
  const cap = new Map(inst.map(c => [c, (+c.parts || 1) >= 2 ? 2 : 1])), lliure = new Map(cap);
  for (const x of l.filter(y => y.fix && !y.mig)) { if (lliure.get(x.fix) !== cap.get(x.fix)) return false; lliure.set(x.fix, 0); }
  for (const x of l.filter(y => y.fix && y.mig)) { if (lliure.get(x.fix) < 1) return false; lliure.set(x.fix, cap.get(x.fix) === 1 ? 0 : lliure.get(x.fix) - 1); }
  const sencers = [...lliure].filter(([c, n]) => n && n === cap.get(c)).sort((a, b) => a[1] - b[1]);
  for (const x of l.filter(y => !y.fix && !y.mig)) { const s = sencers.shift(); if (!s) return false; lliure.set(s[0], 0); }
  return l.filter(y => !y.fix && y.mig).length <= [...lliure.values()].reduce((a, n) => a + n, 0);
}
function conflictesPartits(C, des, dies = 14) {
  const fins = sumaDies(des, dies), l = [];
  const inst = ((C.camps || {}).inst || {}).camps || [];
  const perNom = new Map(inst.map(c => [slug(c.nom), c]));
  for (const t of reals26(C)) for (const e of t.events || []) {
    if (e.tipus !== 'partit' || e.casa === false || !e.hora || e.data < des || e.data > fins) continue;
    const ini = minuts(e.hora), s = slug(e.lloc || '');
    const delClub = inst.length && (!s || perNom.has(s));
    l.push({ t, e, camp: delClub ? '*' : s, fix: delClub && s ? perNom.get(s) : null, ini, fi: ini + duradaPartit(t), mig: (+t.equip.alCamp || 11) <= 8 });
  }
  const out = [], vist = new Set();
  // a l'inici de cada partit: hi caben tots els que són en joc al mateix lloc?
  for (const x of l) {
    const ara = l.filter(y => y.camp === x.camp && y.e.data === x.e.data && y.ini <= x.ini && x.ini < y.fi);
    if (ara.length < 2 || (x.camp === '*' ? cabenPartits(inst, ara) : false)) continue;
    const a = ara.filter(y => y !== x).sort((p, q) => p.ini - q.ini)[0], k = [a.e.id, x.e.id].sort().join('|');
    if (vist.has(k)) continue;
    vist.add(k);
    const [p, q] = a.ini <= x.ini ? [a, x] : [x, a];
    out.push({ data: x.e.data, a: { t: p.t, e: p.e }, b: { t: q.t, e: q.e } });
  }
  return out.sort((x, y) => (x.data + x.a.e.hora).localeCompare(y.data + y.a.e.hora));
}
// el que cal fer: per equip i en total. equips: els que es miren (per defecte, tots)
function pendentsClub(C, avui, respostes, equips) {
  const set = sumaDies(avui, 7), mes = sumaDies(avui, -30);
  const files = (equips || reals26(C)).map(t => {
    const fam = ambFamilia(t);
    const evs = (t.events || []).filter(e => e.data >= avui && e.data <= set && !(e.partit && e.partit.acabat));
    const partits = evs.filter(e => e.tipus === 'partit');
    const senseResposta = partits.reduce((a, e) => a + (e.convocats || []).filter(j => fam.has(j) && !respost(respostes, t.id, j, e.id)).length, 0);
    const autoritzacions = (t.comunicats || []).filter(c => c.signa && c.data >= mes).reduce((a, c) => a + [...fam].filter(j => !signat(respostes, t.id, j, c.id)).length, 0);
    const revisions = (t.jugadors || []).filter(j => !j.baixa && pendentsDocs(j, avui).some(p => p.k === 'revisio-caducada' || p.k === 'revisio-caduca')).length;
    const quotes = (t.quotes || []).reduce((a, q) => a + (t.jugadors || []).filter(j => !j.baixa && !(q.pagat || {})[j.id]).length, 0);
    const senseResultat = (t.events || []).filter(e => e.tipus === 'partit' && e.data < avui && e.data >= sumaDies(avui, -10) && !(e.partit && e.partit.acabat) && !e.fcfGols && !e.resultat).length;
    return { t, avui: evs.filter(e => e.data === avui), partits: partits.length, entrenos: evs.length - partits.length, senseResposta, autoritzacions, revisions, quotes, senseResultat };
  });
  const suma = k => files.reduce((a, f) => a + f[k], 0);
  return { equips: files, partits: suma('partits'), entrenos: suma('entrenos'), senseResposta: suma('senseResposta'), autoritzacions: suma('autoritzacions'),
    revisions: suma('revisions'), quotes: suma('quotes'), senseResultat: suma('senseResultat'), avui: files.flatMap(f => f.avui.map(e => ({ t: f.t, e }))),
    conflictes: conflictesPartits(C, avui, 14) };
}
// Els recordatoris que el servidor ha d'enviar sol: {<equip>: [rec], club: [rec]} (rec com a /recordatoris del servidor).
// opc = C.club.recordatoris ({convocatoria, autoritzacio, quotes, revisions, resum}); t.equip.convAuto = dies abans per enviar la convocatòria.
// fmt = {T, dia(e), equip(t)}; equips: els que pot escriure aquest aparell; junta: si fa el resum del dilluns.
const OPC_REC = { convocatoria: true, autoritzacio: true, quotes: false, revisions: true, resum: true };
function recordatoris(C, avui, ara, respostes, fmt, equips, junta) {
  const opc = { ...OPC_REC, ...((C.club || {}).recordatoris || {}) };
  const T = fmt.T, out = {};
  const fins = ara + 45 * 86400000;
  const dins = q => q > ara && q < fins;
  const textEv = e => [fmt.dia(e) + (e.hora ? ' · ' + e.hora : ''), e.tipus === 'partit' ? (e.casa === false ? T('a fora') : T('a casa')) + (e.rival ? ' · ' + e.rival : '') : null, e.lloc].filter(Boolean).join(' · ').slice(0, 230);
  // el proper dilluns a les 9 (o avui, si és dilluns i encara no són les 9)
  let dl = null;
  for (let k = 0; k < 8 && !dl; k++) { const d = sumaDies(avui, k); if (dia(d).getDay() === 1 && msDe(d, '09:00') > ara) dl = d; }
  // el dia 1 o 15 següent, a les 10
  let quinzena = null;
  for (let k = 0; k < 17 && !quinzena; k++) { const d = sumaDies(avui, k); if ((d.endsWith('-01') || d.endsWith('-15')) && msDe(d, '10:00') > ara) quinzena = d; }
  for (const t of equips || reals26(C)) {
    const l = [], fam = ambFamilia(t), nom = fmt.equip(t);
    for (const e of t.events || []) {
      if (e.tipus !== 'partit' || (e.partit && e.partit.acabat)) continue;
      const qe = msDe(e.data, e.hora);
      if (qe <= ara || qe > fins) continue;
      const conv = (e.convocats || []).filter(j => fam.has(j));
      if (!conv.length) continue;
      const dies = +t.equip.convAuto || 0;
      if (dies > 0 && !e.avisat) {
        const q = msDe(sumaDies(e.data, -dies), '18:00');
        if (dins(q)) l.push({ id: 'ca' + e.id, tipus: 'convocatoria', quan: q, a: 'families', titol: T('Convocatòria: {t}', { t: nom }).slice(0, 80), text: textEv(e), p: e.id, jugadors: conv });
      }
      if (opc.convocatoria) {
        const q = e.hora ? qe - 26 * 3600000 : msDe(sumaDies(e.data, -1), '18:00');
        const falten = conv.filter(j => !respost(respostes, t.id, j, e.id));
        if (dins(q) && falten.length) l.push({ id: 'cr' + e.id, quan: q, a: 'families', titol: T('Recordatori: {t}', { t: nom }).slice(0, 80),
          text: (T('Encara no heu dit si hi anireu.') + ' ' + textEv(e)).slice(0, 240), p: e.id, jugadors: conv, cond: 'sense-resposta' });
      }
    }
    if (opc.autoritzacio) for (const c of t.comunicats || []) {
      if (!c.signa || !c.quan) continue;
      const falten = [...fam].filter(j => !signat(respostes, t.id, j, c.id));
      if (!falten.length) continue;
      for (const [k, d] of [['au', 2], ['av', 5]]) {
        const q = c.quan + d * 86400000;
        if (dins(q)) l.push({ id: k + c.id, quan: q, a: 'families', titol: T('Autorització pendent: {t}', { t: nom }).slice(0, 80),
          text: T('Falta signar: {c}', { c: c.titol || T('Autorització') }).slice(0, 240), p: c.id, jugadors: falten });
      }
    }
    if (opc.quotes && quinzena) {
      const deuen = [...fam].filter(j => (t.quotes || []).some(q => !(q.pagat || {})[j]));
      if (deuen.length) l.push({ id: 'qt' + quinzena.replace(/-/g, ''), tipus: 'quotes', quan: msDe(quinzena, '10:00'), a: 'families', titol: T('Quotes: {t}', { t: nom }).slice(0, 80),
        text: T('Teniu alguna quota pendent. La podeu veure a l\'enllaç de la família.').slice(0, 240), jugadors: deuen });
    }
    if (opc.revisions && dl) {
      const n = (t.jugadors || []).filter(j => !j.baixa && pendentsDocs(j, avui).some(p => p.k === 'revisio-caducada' || p.k === 'revisio-caduca')).length;
      if (n) l.push({ id: 'rv' + dl.replace(/-/g, ''), quan: msDe(dl, '09:00'), a: 'equip', titol: T('Revisions mèdiques: {t}', { t: nom }).slice(0, 80),
        text: T('{n} jugadors amb la revisió mèdica caducada o a punt de caducar.', { n }).slice(0, 240) });
    }
    out[t.id] = l.sort((a, b) => a.quan - b.quan).slice(0, 200);
  }
  if (junta && opc.resum && dl) {
    const P = pendentsClub(C, dl, respostes);
    const parts = [T('Aquesta setmana: {p} partits i {e} entrenaments.', { p: P.partits, e: P.entrenos })];
    const pend = [P.senseResposta ? T('{n} respostes', { n: P.senseResposta }) : null, P.autoritzacions ? T('{n} autoritzacions', { n: P.autoritzacions }) : null,
      P.revisions ? T('{n} revisions mèdiques', { n: P.revisions }) : null, P.conflictes.length ? T('{n} conflictes de camp', { n: P.conflictes.length }) : null].filter(Boolean);
    if (pend.length) parts.push(T('Pendent: {l}.', { l: pend.join(', ') }));
    out.club = [{ id: 'rs' + dl.replace(/-/g, ''), quan: msDe(dl, '09:00'), a: 'junta', titol: T('Resum de la setmana').slice(0, 80), text: parts.join(' ').slice(0, 240) }];
  }
  return out;
}

// l'equip que toca per l'any de naixement (inscripcions): «S12» = fa 12 anys l'any que s'acaba la temporada; si no, per la classe
// (aleví, infantil...). Primer els que no són femenins ni B (es pot canviar).
function equipPerNaixement(equips, naixement, avui) {
  if (!/^\d{4}/.test(naixement || '')) return null;
  const s = +temporada(avui).slice(0, 4) + 1 - +naixement.slice(0, 4);
  const cat = t => slug(t.equip.categoria || t.equip.nom || '');
  const ordre = t => (/femeni/.test(cat(t)) ? 2 : 0) + (/-[b-h]$/.test(cat(t)) ? 1 : 0);
  const l = equips.filter(t => !t.buit);
  const perS = l.filter(t => new RegExp('(^|-)s' + s + '(-|$)').test(cat(t)));
  const perClasse = CLASSE_S[s] ? l.filter(t => !/(^|-)s\d+(-|$)/.test(cat(t)) && cat(t).includes(CLASSE_S[s])) : [];
  return [...perS, ...perClasse].sort((a, b) => ordre(a) - ordre(b))[0] || null;
}
// ================================================================== 2.7: protecció (LOPIVI), loteria i informe per a subvencions
// Documents del personal que treballa amb menors: el certificat de delictes sexuals (data d'emissió; el club el demana
// cada any) i els que caduquen (títol, primers auxilis, DEA). -> {k: 'ok' | 'avis' | 'caducat' | 'falta'}
const DOCS_LOPIVI = ['certificat', 'titol', 'auxilis', 'dea'];
function estatPersonal(p, avui) {
  const out = {};
  const c = p.certificat;
  out.certificat = !c ? 'falta' : c < sumaDies(avui, -365) ? 'caducat' : c < sumaDies(avui, -330) ? 'avis' : 'ok';
  for (const k of ['titol', 'auxilis', 'dea']) {
    const d = p[k];
    out[k] = !d ? (k === 'certificat' ? 'falta' : 'no') : d < avui ? 'caducat' : d < sumaDies(avui, 60) ? 'avis' : 'ok';
  }
  return out;
}
// resum de tot el personal: quants tenen alguna cosa caducada, a punt de caducar o sense certificat
function resumLopivi(lop, avui) {
  const l = (lop && lop.personal) || [];
  let caducat = 0, avis = 0, falta = 0;
  for (const p of l) {
    const e = Object.values(estatPersonal(p, avui));
    if (e.includes('caducat')) caducat++; else if (e.includes('falta')) falta++; else if (e.includes('avis')) avis++;
  }
  return { total: l.length, caducat, avis, falta, delegat: !!(lop && lop.delegat && lop.delegat.nom) };
}
// loteria: talonaris (o participacions) donats a les famílies -> el que s'ha venut, el que cal cobrar i els dècims que cal comprar
// lot = {numero, preu (participació), donatiu (dins el preu), decim (preu del dècim), perTalonari, talonaris: [{venudes, retornades, pagat}]}
function resumLoteria(lot) {
  const L = lot || {}, t = L.talonaris || [];
  const preu = +L.preu || 0, don = +L.donatiu || 0, decim = +L.decim || 20, per = +L.perTalonari || 0;
  const lliurades = t.reduce((a, x) => a + (+x.parts || per), 0);
  const venudes = t.reduce((a, x) => a + (+x.venudes || 0), 0);
  const retornades = t.reduce((a, x) => a + (+x.retornades || 0), 0);
  const cobrar = Math.round(venudes * preu * 100) / 100;
  const cobrat = Math.round(t.reduce((a, x) => a + (+x.pagat || 0), 0) * 100) / 100;
  const jugat = venudes * Math.max(0, preu - don);                 // el que es juga de veritat
  return { talonaris: t.length, lliurades, venudes, retornades, perTornar: Math.max(0, lliurades - venudes - retornades),
    cobrar, cobrat, pendent: Math.round((cobrar - cobrat) * 100) / 100, decims: decim ? Math.ceil(jugat / decim) : 0,
    benefici: Math.round(venudes * don * 100) / 100, pendents: t.filter(x => (+x.venudes || 0) * preu > (+x.pagat || 0) + 0.001 || (+x.parts || per) > (+x.venudes || 0) + (+x.retornades || 0)).length };
}
// informe per a subvencions: per equip, jugadors per sexe, per edat (l'any que s'acaba la temporada) i empadronats al municipi del club
function informeSubvencions(club, equips, avui) {
  const any = +temporada(avui).slice(0, 4) + 1;
  const mun = slug(club.municipi || '');
  const files = equips.filter(t => !t.buit).map(t => {
    const j = t.jugadors.filter(x => !x.exJugador);
    const edat = x => { const n = (x.docs && x.docs.naixement) || ''; return /^\d{4}/.test(n) ? any - +n.slice(0, 4) : null; };
    return { t, categoria: t.equip.categoria || t.equip.nom || '', total: j.length,
      nois: j.filter(x => x.sexe === 'h').length, noies: j.filter(x => x.sexe === 'd').length, senseSexe: j.filter(x => !x.sexe).length,
      fins12: j.filter(x => edat(x) !== null && edat(x) <= 12).length, de13a18: j.filter(x => edat(x) !== null && edat(x) >= 13 && edat(x) <= 18).length,
      mes18: j.filter(x => edat(x) !== null && edat(x) > 18).length, senseEdat: j.filter(x => edat(x) === null).length,
      empadronats: mun ? j.filter(x => x.municipi && slug(x.municipi) === mun).length : null, senseMunicipi: j.filter(x => !x.municipi).length,
      llicencies: j.filter(x => x.docs && x.docs.llicencia).length, tecnics: (t.equip.tecnics || []).length };
  });
  const suma = k => files.reduce((a, f) => a + (f[k] || 0), 0);
  const tot = Object.fromEntries(['total', 'nois', 'noies', 'senseSexe', 'fins12', 'de13a18', 'mes18', 'senseEdat', 'senseMunicipi', 'llicencies', 'tecnics'].map(k => [k, suma(k)]));
  tot.empadronats = mun ? suma('empadronats') : null;
  return { temporada: temporada(avui), municipi: club.municipi || '', files, tot };
}
// ------------------------------------------------------------------ actes de la FCF (pàgina desada amb Ctrl+S o text copiat)
// L'acta pública de cada partit a fcf.cat: alineacions (titulars i suplents amb dorsal), gols (minut, qui, normal/penal/en pròpia),
// targetes i canvis (icones). Es llegeix l'HTML com una tira de fitxes: text, «gol», «targeta», «entra», «surt» i el nom de l'escut.
function fitxesActa(html) {
  const out = [];
  if (!/<\w/.test(html)) { // text copiat: només el text, sense icones
    for (const l of String(html).split(/\r?\n|\t/)) { const t = l.replace(/\s+/g, ' ').trim(); if (t) out.push({ k: 'txt', t }); }
    return out;
  }
  const h = String(html).replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ');
  const ent = t => t.replace(/&nbsp;/g, ' ').replace(/&#x27;|&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&amp;/g, '&');
  const re = /<svg\b[\s\S]*?<\/svg>|<img\b[^>]*>|<div\b[^>]*>|<[^>]+>|[^<]+/gi;
  let m;
  while ((m = re.exec(h))) {
    const x = m[0];
    if (/^<svg/i.test(x)) {
      if (/#00FF73/i.test(x)) out.push({ k: 'gol', t: 'normal' });
      else if (/#82E4FF/i.test(x)) out.push({ k: 'gol', t: 'penal' });
      else if (/<circle[^>]*#F30000/i.test(x)) out.push({ k: 'gol', t: 'propia' });
      else if (/stroke="#007AFF"/i.test(x)) out.push({ k: 'entra' });
      else if (/stroke="#E50011"/i.test(x)) out.push({ k: 'surt' });
    } else if (/^<img/i.test(x)) { const a = x.match(/\balt="([^"]*)"/i); if (a && a[1].trim()) out.push({ k: 'img', t: ent(a[1]).trim() }); }
    else if (/^<div/i.test(x)) {
      if (/rounded-\[2px\]/.test(x) && /bg-\[#FFEB3B\]/i.test(x)) out.push({ k: 'tg', t: 'groga' });
      else if (/rounded-\[2px\]/.test(x) && /bg-\[#F30000\]/i.test(x)) out.push({ k: 'tg', t: 'vermella' });
    } else if (x[0] !== '<') { const t = ent(x).replace(/\s+/g, ' ').trim(); if (t) out.push({ k: 'txt', t }); }
  }
  return out;
}
const ROLS_ACTA = /^(ENTRENADOR|ENTRENADOR AUXILIAR|ENTRENADORA|DELEGAT|DELEGADA|DELEGAT EQUIP|DELEGAT CAMP|DELEGAT DE CAMP|DELEGAT D'EQUIP|PREPARADOR FÍSIC|METGE|FISIOTERAPEUTA|COORDINADOR|E\.? ?PORTERS|AUXILIAR|MONITOR|ENCARREGAT MATERIAL)$/i;
// -> {data, hora, jornada, competicio, lloc, local, visitant, gols: [l, v], acabat, equips: {local, visitant}, golsLlista} o null
function llegeixActaFcf(html) {
  const f = fitxesActa(html);
  const txt = i => (f[i] && f[i].k === 'txt' ? f[i].t : null);
  const A = { data: '', hora: '', jornada: '', competicio: '', lloc: '', local: '', visitant: '', gols: null, acabat: false, equips: {}, golsLlista: null };
  const blocs = [];
  for (let i = 0; i < f.length; i++) {
    const t = txt(i);
    if (t === null) continue;
    let m;
    if (!A.data && (m = t.match(/^DATA:?\s*(\d{1,2})[./-](\d{1,2})[./-](\d{4})/i))) A.data = m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
    else if (!A.hora && (m = t.match(/^HORARI:?\s*(\d{1,2})[.:h](\d{2})/i))) A.hora = m[1].padStart(2, '0') + ':' + m[2];
    else if (!A.lloc && (m = t.match(/^ESTADI:?\s*(.+)$/i))) A.lloc = m[1].trim();
    else if (!A.jornada && (m = t.match(/^Jornada\s+(\d+)$/i))) A.jornada = m[1];
    else if (t === 'TITULARS' && blocs.length < 2) {
      // un equip: nom, titulars, suplents i equip tècnic (cada fila: dorsal, nom, «C», i minuts amb la icona del que va passar)
      const nom = txt(i + 1); if (!nom || blocs.some(b => b.nom === nom)) continue;
      const B = { nom, titulars: [], suplents: [], tecnics: [] };
      let j = i + 2, llista = B.titulars, fila = null;
      for (; j < f.length; j++) {
        const x = f[j], y = x.k === 'txt' ? x.t : null;
        if (y === 'SUPLENTS') { llista = B.suplents; fila = null; continue; }
        if (y === 'EQUIP TÈCNIC' || y === 'EQUIP TECNIC') { llista = B.tecnics; fila = null; continue; }
        if (y === 'TITULARS' || y === 'GOLS' || y === 'ÀRBITRES' || y === 'ARBITRES') break;
        if (x.k === 'img') { if (llista === B.tecnics) break; continue; }
        if (llista === B.tecnics) {
          if (y && ROLS_ACTA.test(y)) { fila = { rol: y, nom: '', ev: [] }; continue; }
          if (y && fila && !fila.nom && !/^\d+[’']$/.test(y)) { fila.nom = y; B.tecnics.push(fila); continue; }
          if (y && /^\d+[’']$/.test(y) && fila && f[j + 1] && f[j + 1].k !== 'txt') { fila.ev.push({ min: parseInt(y, 10), k: f[j + 1].k, t: f[j + 1].t }); j++; continue; }
          if (y && !ROLS_ACTA.test(y)) break;
          continue;
        }
        if (y && /^\d{1,3}$/.test(y) && txt(j + 1) && !/^\d/.test(txt(j + 1))) { fila = { dorsal: y, nom: txt(j + 1), capita: false, ev: [] }; llista.push(fila); j++; continue; }
        if (y === 'C' && fila) { fila.capita = true; continue; }
        if (y && /^\d{1,3}[’']$/.test(y) && fila) {
          const ic = f[j + 1];
          if (ic && ic.k !== 'txt' && ic.k !== 'img') { fila.ev.push({ min: parseInt(y, 10), k: ic.k, t: ic.t }); j++; }
          continue;
        }
        if (y && fila && !/^\d/.test(y) && llista !== B.tecnics) { fila = null; continue; } // jugador sense dorsal: no es pot lligar
      }
      blocs.push(B);
      i = j - 1;
    } else if (t === '-' && !A.gols) {
      // el marcador: «LOCAL», «VISITANT», 5, «-», 1 (amb els escuts entremig)
      const ant = [], seg = [];
      for (let k = i - 1; k >= 0 && ant.length < 3; k--) if (f[k].k === 'txt') ant.push(f[k].t);
      for (let k = i + 1; k < f.length && seg.length < 2; k++) if (f[k].k === 'txt') seg.push(f[k].t);
      if (/^\d+$/.test(ant[0] || '') && /^\d+$/.test(seg[0] || '') && ant[1] && ant[2]) {
        A.gols = [+ant[0], +seg[0]]; A.local = ant[2]; A.visitant = ant[1]; A.acabat = /FINALITZAT|FINAL/i.test(seg[1] || '');
      }
    } else if (t === 'GOLS' && !A.golsLlista) {
      A.golsLlista = [];
      let prev = [0, 0];
      for (let j = i + 1; j < f.length; j++) {
        const y = txt(j);
        if (f[j].k !== 'txt') continue;
        const ms = y.match(/^(\d+)\s*-\s*(\d+)$/);
        if (!ms) break;
        const sc = [+ms[1], +ms[2]];
        const g = { marcador: sc, equip: sc[0] > prev[0] ? 'local' : 'visitant', min: null, dorsal: '', nom: '', tipus: 'normal' };
        let k = j + 1;
        for (; k < f.length && k < j + 8; k++) {
          const z = f[k];
          if (z.k === 'gol') { g.tipus = z.t; continue; }
          if (z.k !== 'txt') continue;
          if (/^\d+\s*-\s*\d+$/.test(z.t)) break;
          let mm;
          if ((mm = z.t.match(/^\(?(\d{1,3})[’']\)?$/))) g.min = +mm[1];
          else if (/^\d{1,3}$/.test(z.t) && !g.dorsal) g.dorsal = z.t;
          else if (!g.nom) g.nom = z.t;
          else break;
        }
        A.golsLlista.push(g); prev = sc; j = k - 1;
      }
    }
    if (blocs.length === 2 && A.gols && A.golsLlista) break;
  }
  if (!A.local && blocs.length === 2) { A.local = blocs[0].nom; A.visitant = blocs[1].nom; }
  if (!A.local || !blocs.length) return null;
  for (const b of blocs) A.equips[slug(b.nom) === slug(A.visitant) ? 'visitant' : 'local'] = b;
  if (!A.gols && A.golsLlista && A.golsLlista.length) A.gols = A.golsLlista[A.golsLlista.length - 1].marcador.slice();
  if (!A.golsLlista) A.golsLlista = [];
  return A;
}
// el jugador de la plantilla que és aquest de l'acta («ROCA PUIG, MARC» = «Marc Roca»): nom igual, o tots els mots del nostre hi són
function jugadorDeActa(fila, jugadors) {
  const mots = t => slug(nomPersona(t)).split('-').filter(w => w.length > 1);
  const seus = mots(fila.nom);
  const k = clauNom(nomPersona(fila.nom));
  let j = jugadors.find(x => clauNom(x.nom) === k);
  if (j) return j;
  const cand = jugadors.filter(x => { const n = mots(x.nom); return n.length >= 2 && n.every(w => seus.includes(w)); });
  if (cand.length === 1) return cand[0];
  if (cand.length > 1 && fila.dorsal) { const d = cand.find(x => String(x.dorsal) === String(fila.dorsal)); if (d) return d; }
  if (fila.dorsal) { const d = jugadors.find(x => String(x.dorsal) === String(fila.dorsal) && mots(x.nom).some(w => seus.includes(w))); if (d) return d; }
  return null;
}
// de l'acta al partit de l'app: convocats, minuts, gols i targetes del nostre equip (costat 'local' o 'visitant')
function partitDeActa(A, costat, jugadors, opc = {}) {
  const parts = +opc.parts || 2, mp = +opc.minutsPart || 45, dur = parts * mp;
  const B = A.equips[costat] || { titulars: [], suplents: [] };
  const ids = new Map(), noTrobats = [];
  for (const fl of [...B.titulars, ...B.suplents]) { const j = jugadorDeActa(fl, jugadors); if (j && ![...ids.values()].includes(j.id)) ids.set(fl, j.id); else if (!j) noTrobats.push(fl.nom); }
  const partDe = m => Math.min(parts, Math.max(1, Math.ceil((m || 1) / mp)));
  const p = { part: parts, parts, minutsPart: mp, corre: null, temps: 0, tempsTotal: dur * 60000, camp: [], minuts: {}, entrades: {}, gols: [], canvis: [], targetes: [],
    acabat: true, comencat: true, fcfActa: true };
  const ambCanvis = [...B.titulars, ...B.suplents].some(fl => fl.ev.some(x => x.k === 'entra' || x.k === 'surt'));
  for (const fl of [...B.titulars, ...B.suplents]) {
    const id = ids.get(fl); if (!id) continue;
    const titular = B.titulars.includes(fl);
    const ent = titular ? 0 : (fl.ev.find(x => x.k === 'entra') || {}).min;
    let surt = dur;
    const s = fl.ev.find(x => x.k === 'surt' && (ent == null || x.min >= ent)); if (s) surt = Math.min(dur, s.min);
    let grogues = 0;
    for (const x of fl.ev.filter(y => y.k === 'tg').sort((a, b) => a.min - b.min)) {
      const segona = x.t === 'groga' && grogues > 0; if (x.t === 'groga') grogues++;
      p.targetes.push({ min: x.min, part: partDe(x.min), qui: id, color: x.t, ...(segona ? { segona: true } : {}) });
      if (x.t === 'vermella' || segona) surt = Math.min(surt, x.min);
    }
    p.minuts[id] = ent == null ? 0 : Math.max(0, Math.min(surt, dur) - ent) * 60000;
    if (titular && /porter/i.test(fl.pos || '')) p.porter = id;
  }
  const fileres = [...B.titulars, ...B.suplents];
  for (const g of A.golsLlista) {
    if (g.equip !== costat) { p.gols.push({ min: g.min, part: partDe(g.min), rival: true }); continue; }
    let qui = null;
    if (g.tipus !== 'propia') {
      const fl = fileres.find(x => (g.dorsal && x.dorsal === g.dorsal && slug(x.nom) === slug(g.nom))) || fileres.find(x => slug(x.nom) === slug(g.nom));
      qui = fl ? ids.get(fl) || null : null;
    }
    p.gols.push({ min: g.min, part: partDe(g.min), qui, ...(g.tipus === 'penal' ? { penal: true } : {}), ...(g.tipus === 'propia' ? { propia: true } : {}) });
  }
  // si l'acta no porta tots els gols (o cap), el marcador final mana
  const fin = A.gols ? (costat === 'local' ? A.gols : [A.gols[1], A.gols[0]]) : null;
  if (fin) {
    while (p.gols.filter(g => !g.rival).length < fin[0]) p.gols.push({ min: null, part: parts, qui: null });
    while (p.gols.filter(g => g.rival).length < fin[1]) p.gols.push({ min: null, part: parts, rival: true });
  }
  return { partit: p, convocats: [...new Set(ids.values())], noTrobats, ambCanvis, gols: fin };
}
// quin partit del calendari és aquest: el mateix dia (o, si no, el mateix rival a casa o a fora) a l'equip que té més jugadors de l'acta
function partitsPerActa(A, equips, nomClub) {
  const n = x => slug(x).replace(/-[a-h]$/, '');
  const mateix = (a, b) => !!a && !!b && n(a) === n(b);
  const nostres = [A.local, A.visitant].map(x => mateix(x, nomClub) || (nomClub && n(x).startsWith(n(nomClub))));
  const opcions = [];
  for (const t of equips.filter(q => !q.buit)) {
    for (const costat of ['local', 'visitant']) {
      const rival = costat === 'local' ? A.visitant : A.local;
      const evs = t.events.filter(e => e.tipus === 'partit' && mateix(e.rival, rival) && (e.casa !== false) === (costat === 'local'));
      const e = evs.find(x => x.data === A.data) || (evs.length === 1 && !A.data ? evs[0] : null) || evs.find(x => A.data && Math.abs(new Date(x.data) - new Date(A.data)) <= 3 * 864e5);
      const B = A.equips[costat];
      const coinc = B ? [...B.titulars, ...B.suplents].filter(fl => jugadorDeActa(fl, t.jugadors)).length : 0;
      if (e || coinc >= 3) opcions.push({ t, e: e || null, costat, coinc, nostre: nostres[costat === 'local' ? 0 : 1] });
    }
  }
  // primer el que té el partit al calendari i més jugadors coincidents; si el nom del club hi és, el seu costat
  opcions.sort((a, b) => (!!b.e - !!a.e) || (b.nostre - a.nostre) || (b.coinc - a.coinc));
  return opcions;
}
// ------------------------------------------------------------------ amonestacions i sancions (2.9)
// Normes per defecte (es poden canviar per equip): cada `cicle` grogues (5) = 1 partit de sanció; vermella directa = 1 partit;
// doble groga en un partit = 1 partit, i aquestes dues grogues no compten per al cicle. Una sanció es compleix als partits
// següents que s'acaben. e.partit.sancions = {<jugador>: partits} canvia els partits de la sanció d'aquell partit (p. ex. el comitè en posa 3).
// Torna {<jugador>: {grogues, vermelles, cicle (grogues del cicle actual), pendents (partits per complir), sancions: [...], perill}}.
function amonestacions(jugadors, events, opc = {}) {
  const N = Math.max(1, Math.round(+opc.cicle) || 5);
  const R = {};
  for (const j of jugadors || []) R[j.id] = { grogues: 0, vermelles: 0, cicle: 0, pendents: 0, sancions: [], perill: false };
  const jugats = (events || []).filter(e => e.tipus === 'partit' && e.partit && e.partit.acabat)
    .sort((a, b) => (a.data + (a.hora || '')).localeCompare(b.data + (b.hora || '')));
  for (const e of jugats) {
    // primer es compleixen les sancions que ja hi havia
    for (const id in R) {
      const r = R[id];
      if (r.pendents > 0) { r.pendents--; const s = r.sancions.find(x => x.complerts < x.partits); if (s) s.complerts++; }
    }
    const per = {};
    for (const t of e.partit.targetes || []) if (R[t.qui]) (per[t.qui] = per[t.qui] || []).push(t);
    for (const id in per) {
      const l = per[id], r = R[id];
      const gr = l.filter(t => t.color === 'groga');
      const verm = l.some(t => t.color === 'vermella');
      const doble = l.some(t => t.segona) || gr.length >= 2;
      r.grogues += gr.length;
      if (verm || doble) r.vermelles++;
      const nova = motiu => {
        const aj = (e.partit.sancions || {})[id];
        const partits = aj !== undefined && aj !== null ? Math.max(0, Math.round(+aj) || 0) : 1;
        r.sancions.push({ event: e.id, data: e.data, rival: e.rival || '', motiu, partits, complerts: 0 });
        r.pendents += partits;
      };
      if (doble && !verm) { nova('doble'); continue; }
      if (!doble) r.cicle += gr.length;
      if (verm) nova('vermella');
      if (r.cicle >= N) { r.cicle -= N; nova('cicle'); }
    }
  }
  for (const id in R) R[id].perill = R[id].cicle === N - 1;
  return R;
}
// com ha anat l'equip pels seus partits jugats (portats amb l'app, amb l'acta o amb el resultat de la FCF):
// {pj, g, e, p, gf, gc, punts, ratxa: ['G'|'E'|'P' dels 5 darrers], golejadors: [{id, gols}], senseActa: [events]}
function balancEquip(events, avui) {
  const r = { pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, punts: 0, ratxa: [], golejadors: [], senseActa: [] };
  const gols = {};
  const jugats = (events || []).filter(e => e.tipus === 'partit' && ((e.partit && e.partit.acabat) || e.fcfGols || (avui && e.data < avui)))
    .sort((a, b) => (a.data + (a.hora || '')).localeCompare(b.data + (b.hora || '')));
  for (const e of jugats) {
    let m = null;
    if (e.partit && e.partit.acabat) { let n = 0, x = 0; for (const g of e.partit.gols || []) { if (g.rival) x++; else { n++; if (g.qui) gols[g.qui] = (gols[g.qui] || 0) + 1; } } m = [n, x]; }
    else if (e.fcfGols) m = e.fcfGols;
    if (!(e.partit && e.partit.acabat)) r.senseActa.push(e);
    if (!m) continue;
    r.pj++; r.gf += m[0]; r.gc += m[1];
    const k = m[0] > m[1] ? 'G' : m[0] < m[1] ? 'P' : 'E';
    if (k === 'G') { r.g++; r.punts += 3; } else if (k === 'E') { r.e++; r.punts++; } else r.p++;
    r.ratxa.push(k);
  }
  r.ratxa = r.ratxa.slice(-5);
  r.golejadors = Object.entries(gols).map(([id, n]) => ({ id, gols: n })).sort((a, b) => b.gols - a.gols);
  return r;
}

const API = { temporada, trimestre, sumaDies, pendentsDocs, potFoto, minuts, solapen, conflictes, datesFranges, comanda, CRITERIS, mitjanaAval,
  netIban, ibanValid, ibanBonic, idCreditor, sepaTxt, remesaXml,
  vistaFamilia, respostesDe, cotxes, lectures, voluntaris, signatures, CATS, resumComptes, slug, rutaFcf, nomPersona, dadesPaginaEquip, kitFcf, horarisFcf, jugadorsNous, classificacio, golejadors,
  seguentEquip, passaTemporada, llegeixClassificacio, llegeixIcsFcf, textDeHtml, deHtmlFcf, deTextFcf, diesHora, clubDeFcf, equipDeFcf, partitsFcf, equipsFcf, llegeixTextFcf, millorEquip, diffFcf,
  conflictesPartits, pendentsClub, recordatoris, OPC_REC, partitsPaginaFcf, netEquipFcf, partitsIcsFcf, equipPerNaixement,
  DOCS_LOPIVI, estatPersonal, resumLopivi, resumLoteria, informeSubvencions, fitxesActa, llegeixActaFcf, jugadorDeActa, partitDeActa, partitsPerActa, amonestacions, balancEquip, classificacioDeHtml };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
arrel.XGestio = API;
})(typeof window !== 'undefined' ? window : globalThis);
