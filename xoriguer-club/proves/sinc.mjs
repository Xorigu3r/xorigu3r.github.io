// Proves de la sincronització entre aparells (js/sinc.js + servidor/worker.js) amb un servidor local
// (wrangler dev, base de dades buida a una carpeta temporal que s'esborra en acabar).
//   node proves/sinc.mjs
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import NET from 'node:net';
import http from 'node:http';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const X = createRequire(import.meta.url)('../js/sinc.js');
let mal = 0, fetes = 0;
const ok = (c, t) => { fetes++; if (!c) { mal++; console.log('FALLA:', t); } else console.log('ok  ', t); };
const falla = async (f, codi, t) => { try { await f(); ok(false, t + ' (no ha fallat)'); } catch (e) { ok(!codi || e.codi === codi || String(e.estat) === String(codi), t + ' -> ' + (e.codi || e.message)); } };
const copia = o => JSON.parse(JSON.stringify(o));
// igual sense mirar l'ordre de les claus dels objectes
const ordena = v => (Array.isArray(v) ? v.map(ordena) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, ordena(v[k])])) : v);
const igual = (a, b) => JSON.stringify(ordena(a)) === JSON.stringify(ordena(b));

// el que l'app calcularia: el públic del club i la fitxa del carnet (sempre en el mateix ordre a tots els aparells)
const pub = D => ({ nom: D.club.nom, sortides: (D.sortides || []).map(s => ({ id: s.id, titol: s.titol, dia: s.dia })).sort((a, b) => (a.id < b.id ? -1 : 1)), grups: D.grups.map(g => ({ id: g.id, nom: g.nom })) });
const fitxa = (D, s) => (s.llicencia && s.llicencia.num ? { nom: s.nom, num: s.num, club: D.club.nom, llicencia: s.llicencia } : null);

function clubProva() {
  return { v: 1, club: { nom: 'Club Ciclista Exemple', sigles: 'CCE', poble: 'Vic', hora: '08:00', logo: '' },
    grups: [{ id: 'gra1', nom: 'Ràpid', mitjana: 30, color: '#f00', desc: '' }, { id: 'grb2', nom: 'Tranquil', mitjana: 24, color: '#0f0', desc: '' }],
    normes: ['Casc sempre'], repte: 3000, pin: 'local',
    socis: [
      { id: 'soanna1', nom: 'Anna Puig', num: 1, telefon: '600111222', correu: 'anna@exemple.cat', grup: 'gra1', alta: '2025-01-10',
        llicencia: { num: 'LL123', federacio: 'FCC', caduca: '2026-12-31' }, quotes: { 2026: true }, talla: 'M', emergencia: { nom: 'Pere', tel: '699' }, salut: 'asma', actiu: true, nota: 'deu la samarreta' },
      { id: 'sobiel2', nom: 'Biel Soler', num: 2, telefon: '600333444', correu: 'biel@exemple.cat', grup: 'grb2', alta: '2025-02-01',
        llicencia: { num: 'LL456', federacio: 'FCC', caduca: '2026-06-30' }, quotes: {}, talla: 'L', emergencia: { nom: '', tel: '' }, salut: '', actiu: true, nota: '' },
    ],
    rutes: [{ id: 'rumont1', nom: 'Volta al Montseny', punts: [[41.8, 2.3, 500], [41.81, 2.31, 560]], km: 81, desn: 1200 }],
    sortides: [{ id: 'srdis01', tipus: 'sortida', titol: 'Sortida de dissabte', dia: '2026-12-19', hora: '08:00', rutes: { gra1: 'rumont1' }, apuntats: {}, assistencia: {} }],
    avisos: [{ id: 'avbenv1', data: 1, text: 'Benvinguts' }],
    comandes: [{ id: 'eqmail1', soci: 'soanna1', peca: 'Maillot', talla: 'M', quantitat: 1, preu: 60, pagat: false }],
    enquestes: [{ id: 'enlloc1', pregunta: 'On fem el sopar?', opcions: ['A', 'B'] }],
    comptes: [{ id: 'cmquot1', concepte: 'Quotes', import: 300 }],
    accidents: [],
    resp: {} };
}
const buit = () => ({ v: 1, club: { nom: '' }, grups: [], normes: [], repte: 3000, socis: [], rutes: [], sortides: [], avisos: [], comandes: [], enquestes: [], comptes: [], accidents: [], resp: {} });

// ---------------------------------------------------------------- unitàries (sense servidor)
{
  const D = clubProva();
  D.resp = { 'rs:soanna1:srdis01': { va: 'gra1', quan: 1 }, 'sg:soanna1:docu001': { nom: 'Anna', firma: 'data:image/png;base64,AA', quan: 2 }, 'vt:soanna1:enlloc1': { op: 0, quan: 3 } };
  const m = X.registres(D, { pub, fitxa });
  const so = JSON.parse(m.get('so:soanna1').v), sp = JSON.parse(m.get('sp:soanna1').v);
  ok(!('correu' in so) && !('quotes' in so) && !('nota' in so) && so.telefon === '600111222' && so.salut === 'asma', 'so: sense dades privades');
  ok(sp.correu === 'anna@exemple.cat' && sp.quotes[2026] === true && sp.nota === 'deu la samarreta' && !('nom' in sp), 'sp: només les privades');
  ok(m.get('sp:sobiel2').v === JSON.stringify({ correu: 'biel@exemple.cat', quotes: {}, nota: '' }), 'sp: els privats tal com són');
  ok(m.get('club').a === 'club' && m.get('so:soanna1').a === 'club' && m.get('cm:cmquot1').a === 'club' && m.get('eq:eqmail1').a === 'club', 'àmbit club');
  ok(['sr:srdis01', 'ru:rumont1', 'av:avbenv1', 'en:enlloc1'].every(c => m.get(c).a === 'act'), 'àmbit act');
  ok(m.get('pb').a === 'pub' && JSON.parse(m.get('pb').v).nom === 'Club Ciclista Exemple', 'pb (públic)');
  ok(m.get('fs:soanna1').a === 'so:soanna1' && JSON.parse(m.get('fs:soanna1').v).llicencia.num === 'LL123', 'fs: fitxa del carnet a l\'àmbit del soci');
  ok(m.has('rs:soanna1:srdis01') && m.get('rs:soanna1:srdis01').a === 'so:soanna1' && m.has('sg:soanna1:docu001') && !m.has('vt:soanna1:enlloc1'), 'respostes i signatures sí, vots no');
  ok(!JSON.parse(m.get('club').v).pin, 'el PIN no surt de l\'aparell');
  D.sortides.push({ id: 'X MAL', titol: 'id dolent' });
  ok(![...X.registres(D).keys()].some(c => c.includes('X MAL')), 'ids no vàlids: no es pugen');
  ok(!X.registres(D).has('pb') && !X.registres(D).has('fs:soanna1'), 'sense opc.pub/fitxa no hi ha pb ni fs');
  D.sortides.pop();

  // anada i tornada: el que surt de registres, aplicat a un aparell buit, torna a fer el mateix club
  const canvis = [...m.entries()].map(([c, x]) => ({ c, v: JSON.parse(x.v) }));
  const J = buit();
  const res = X.aplica(J, canvis, { tre: true });
  ok(res.club && res.socis && res.act && res.resp, 'aplica diu què ha canviat');
  ok(igual(J.socis, D.socis) && igual(J.club, D.club) && igual(J.grups, D.grups) && igual(J.sortides, D.sortides) && igual(J.comandes, D.comandes) && igual(J.comptes, D.comptes), 'anada i tornada (junta)');
  ok(J.resp['rs:soanna1:srdis01'].va === 'gra1' && !J.resp['vt:soanna1:enlloc1'], 'respostes a D.resp');
  ok(!J.pin && !('pb' in J), 'pb i fs no toquen D');
  const C = buit();
  X.aplica(C, canvis.filter(x => !/^(sp|cm|eq):/.test(x.c)), { tre: false });
  ok(C.socis.length === 2 && C.socis.every(s => !('correu' in s) && !('quotes' in s)) && !C.comptes.length && !C.comandes.length, 'capità: sense privats ni tresoreria');
  X.aplica(C, canvis.filter(x => x.c.startsWith('sp:')), { tre: false });
  ok(C.socis.every(s => !('correu' in s)), 'capità: sp: s\'ignora');

  // sp: abans que el soci
  const E = buit();
  X.aplica(E, [{ c: 'sp:sonou01', v: { correu: 'nou@x.cat' } }], { tre: true });
  ok(E.spEspera && E.spEspera.sonou01, 'sp: arriba abans del soci -> espera');
  X.aplica(E, [{ c: 'so:sonou01', v: { id: 'sonou01', nom: 'Nou' } }], { tre: true });
  ok(E.socis[0].correu === 'nou@x.cat' && !E.spEspera.sonou01, 'quan arriba el soci, se li posen');

  // identitat i privats locals
  const anna = J.socis[0];
  X.aplica(J, [{ c: 'so:soanna1', v: { ...so, telefon: '611' } }, { c: 'sr:srdis01', v: { ...D.sortides[0], titol: 'Canviada' } }], { tre: true });
  ok(J.socis[0] === anna && anna.telefon === '611' && anna.correu === 'anna@exemple.cat', 'aplica conserva l\'objecte i els privats locals');
  ok(J.sortides[0].titol === 'Canviada', 'sortida canviada');
  X.aplica(J, [{ c: 'sr:srdis01', v: null }, { c: 'rs:soanna1:srdis01', v: null }], { tre: true });
  ok(!J.sortides.length && !J.resp['rs:soanna1:srdis01'], 'esborrats');

  ok(X.purgaTre(J) && J.socis.every(s => !('correu' in s)) && !J.comptes.length && !J.comandes.length, 'purgaTre');
  ok(X.ambitDe('so:abcd') === 'club' && X.ambitDe('fs:abcd') === 'so:abcd' && X.ambitDe('rs:abcd:efgh') === 'so:abcd' && X.ambitDe('pb') === 'pub' && X.ambitDe('ac:abcd') === 'act', 'ambitDe');

  const k = X.clauNova();
  ok(await X.desxifra(k, await X.xifra(k, 'hola Anna')) === 'hola Anna', 'xifra i desxifra');
  ok(await X.clauSocis(k) === await X.clauSocis(k) && await X.clauSocis(k) !== k, 'la clau dels socis es deriva de la del club');
  const acc = { id: 'abcd1234', sessio: 'abcd1234.' + X.testimoni(), k: X.clauNova() };
  const enl = X.enllacSoci('https://xoriguer.dev/xoriguer-club/', 'https://club.exemple.workers.dev', acc);
  const F0 = X.llegeixEnllacSoci(enl.split('#')[1]);
  ok(/#soci=.+&f=.+&k=/.test(enl) && !enl.split('#')[1].includes('+') && F0.k === acc.k && F0.sessio === acc.sessio && F0.url === 'https://club.exemple.workers.dev', 'enllaç del soci: anada i tornada');
  ok(X.llegeixEnllacSoci('#res=1') === null, 'un enllaç que no és de soci');
  // B1: només https (http només a localhost)
  ok(X.adreca('http://club.exemple.workers.dev') === '' && X.adreca('club.exemple.workers.dev') === 'https://club.exemple.workers.dev' && X.adreca('http://127.0.0.1:8787') === 'http://127.0.0.1:8787', 'adreces: només https (B1)');
  ok(X.llegeixEnllacSoci(enl.split('#')[1].replace(encodeURIComponent('https://'), encodeURIComponent('http://'))) === null, 'un enllaç de soci amb http no s\'accepta (B1)');
  // B2: les signatures (sg:) són només del soci; les recollides en persona van a fp: (àmbit act)
  ok(!X.potEscriure({ rol: 'admin' }, 'sg:soanna1:2026', 'so:soanna1') && !X.potEscriure({ rol: 'capita' }, 'sg:soanna1:2026', 'so:soanna1') && X.potEscriure({ rol: 'capita' }, 'fp:abcd1234', 'act'), 'sg: no l\'escriu el personal; fp: sí (B2)');
  // 1.2.0: consentiments del soci (cs:): com les signatures, només els escriu el soci
  ok(!X.potEscriure({ rol: 'admin' }, 'cs:soanna1:2026', 'so:soanna1') && !X.potEscriure({ rol: 'capita' }, 'cs:soanna1:2026', 'so:soanna1') && X.ambitDe('cs:soanna1:2026') === 'so:soanna1', 'cs: no l\'escriu el personal; àmbit del soci');
  { const Dcs = clubProva(); Dcs.resp = { 'cs:soanna1:2026': { info: true, salut: true, quan: 5 } }; const mcs = X.registres(Dcs); ok(mcs.has('cs:soanna1:2026') && mcs.get('cs:soanna1:2026').a === 'so:soanna1', 'cs: hi és perquè no s\'esborri');
    const Dap = { resp: {} }; X.aplica(Dap, [{ c: 'cs:soanna1:2026', v: { info: true, quan: 1 } }]); ok(Dap.resp['cs:soanna1:2026'].info === true, 'aplica cs:'); }
  // dades noves del soci (naixement, tutors, consentiments): amb el soci (so:), no a les privades (sp:)
  { const Dn = clubProva(); Object.assign(Dn.socis[0], { naixement: '2012-05-01', tutors: [{ nom: 'Tutor', tel: '600' }], consent: { salut: { si: true, quan: 1 } }, recull: 'La mare' });
    const mn = X.registres(Dn), so = JSON.parse(mn.get('so:soanna1').v), sp = JSON.parse(mn.get('sp:soanna1').v);
    ok(so.naixement && so.tutors && so.consent && so.recull && !('naixement' in sp) && !('tutors' in sp), 'naixement, tutors i consentiments van a so: (CK)'); }
  const Df = clubProva(); Df.firmes = [{ id: 'fpanna01', soci: 'soanna1', any: '2026', nom: 'Anna', firma: 'data:image/png;base64,AA', quan: 1, per: 'Pere' }];
  ok(X.registres(Df).get('fp:fpanna01').a === 'act', 'fp: a l\'àmbit act');
  // A1: si el públic falla (dades estranyes), la resta es puja igual i el pb no s'esborra
  let errA1 = null;
  const mA1 = X.registres(clubProva(), { pub: () => { throw new TypeError('perGrup'); }, fitxa, error: e => { errA1 = e; } });
  ok(!mA1.has('pb') && mA1.fallits.has('pb') && mA1.has('so:soanna1') && errA1, 'un pub que llança no atura els registres (A1)');
}

// ---------------------------------------------------------------- recordatoris (js/club.js): què, quan i sense noms
{
  const XC = createRequire(import.meta.url)('../js/club.js');
  const ara = new Date(2026, 11, 10, 10, 0).getTime();
  const Dr = clubProva();
  Dr.socis[0].llicencia.caduca = '2027-01-15';                       // d'aquí a 36 dies: avís el 16/12
  Dr.socis[1].llicencia.caduca = '2027-01-05';                       // l'avís tocava el 06/12: ja ha passat
  Dr.sortides.push({ id: 'sranul1', tipus: 'sortida', titol: 'Anul·lada', dia: '2026-12-13', hora: '08:00', estat: 'anullada', apuntats: {} });
  Dr.sortides.push({ id: 'srpass1', tipus: 'sortida', titol: 'Passada', dia: '2026-12-01', hora: '08:00', apuntats: {} });
  Dr.sortides[0].apuntats = { sobiel2: 'grb2' };
  Dr.enquestes[0].titol = 'On fem el sopar?'; Dr.enquestes[0].tanca = '2026-12-15'; Dr.enquestes[0].manual = { soanna1: 0 };
  const tx = {
    vespra: (s, t) => ({ titol: 'Demà: ' + s.titol, text: s.dia + ' ' + s.hora + (t ? ' ' + t : '') }),
    senseResposta: s => ({ titol: 'Encara no has dit si vens', text: s.titol + ' ' + s.hora }),
    llicencia: c => ({ titol: 'La llicència caduca aviat', text: 'Caduca el ' + c }),
    llicenciesJunta: n => ({ titol: 'Llicències', text: n + ' llicències' }),
    enquesta: e => ({ titol: 'L\'enquesta es tanca demà', text: e.titol }),
  };
  const l = XC.recordatoris(Dr, ara, { textos: tx, temps: s => (s.id === 'srdis01' ? 'Sol, 12°' : '') });
  const de = id => l.find(x => x.id === id);
  const v = de('vsrdis01');
  ok(v && v.quan === new Date(2026, 11, 18, 19, 0).getTime() && v.a === 'tots' && v.p === 'srdis01' && /Sol, 12°/.test(v.text), 'recordatori la vespra a les 19 h, amb el temps previst');
  const r = de('rsrdis01');
  ok(r && r.cond === 'sense-resposta' && r.a === 'socis' && r.socis.join() === 'soanna1' && r.quan === new Date(2026, 11, 18, 12, 0).getTime(), '«encara no has dit si vens»: només als que el club no ha apuntat');
  ok(!l.some(x => /sranul1|srpass1/.test(x.id)), 'res de sortides anul·lades o passades');
  ok(l.filter(x => x.tipus === 'llicencia' && x.a === 'socis').length === 1 && de('lsoanna120270115').socis[0] === 'soanna1' && de('lsoanna120270115').quan === new Date(2026, 11, 16, 10, 0).getTime(), 'llicència d\'aquí a 30 dies: al soci');
  ok(l.some(x => x.tipus === 'llicencia' && x.a === 'junta' && x.text === '1 llicències'), 'i un resum a la junta');
  const e = de('eenlloc1');
  ok(e && e.cond === 'sense-vot' && e.socis.join() === 'sobiel2' && e.quan === new Date(2026, 11, 14, 18, 0).getTime(), 'enquesta que es tanca demà: als que no han votat');
  ok(!/Anna|Biel|Puig|Soler|600|asma|anna@|biel@|Pere/.test(JSON.stringify(l.map(x => [x.titol, x.text]))), 'cap nom, telèfon ni dada de salut als recordatoris');
  ok(l.every(x => /^[a-z0-9]{2,40}$/.test(x.id) && x.titol.length <= 80 && x.text.length <= 240), 'identificadors i textos dins dels límits del servidor');
  ok(XC.recordatoris(Dr, ara, {}).length === 0, 'sense textos, no en fa cap');
}

// ---------------------------------------------------------------- el pont contra bloquejos (simulat, sense Google)
// El codi del pont s'executa amb un Apps Script de mentida (doGet/doPost, UrlFetchApp síncron) darrere d'un servidor que,
// com Google, respon el POST amb una redirecció 302. El servidor del club fals va en un altre procés.
{
  const XP = createRequire(import.meta.url)('../js/pont.js');
  const HOST = 'xoriguer-club-servidor.exemple.workers.dev', SV = 'https://' + HOST;
  const ALTRE = 'xoriguer-club-servidor.altre.workers.dev';
  const GAS = 'https://script.google.com/macros/s/';
  const BO = GAS + 'AKfyBo123/exec', DALTRE = GAS + 'AKfyAltre/exec', MORT = GAS + 'AKfyMort/exec';
  const CLUB_JS = `
const http = require('http'); const vist = [];
const s = http.createServer((rq, res) => { let cos = ''; rq.on('data', d => cos += d); rq.on('end', () => {
  const js = (e, o) => { res.writeHead(e, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (rq.url === '/__vist') return js(200, vist);
  vist.push({ metode: rq.method, url: rq.url, auth: rq.headers.authorization || '', inici: rq.headers['x-inici'] || '', tipus: rq.headers['content-type'] || '', galeta: rq.headers.cookie || '', cos });
  if (rq.url === '/') return js(200, { app: 'xoriguer-club-servidor', versio: 2, iniciat: true });
  if (rq.url.startsWith('/sinc')) return js(200, { ok: true, des: new URL(rq.url, 'http://x').searchParams.get('des') });
  if (rq.url === '/entra') return js(401, { error: 'contrasenya' });
  js(200, { ok: true, avisos: [{ t: 'avis', titol: 'Sortida nova' }], seq: 1, cos }); }); });
s.listen(0, '127.0.0.1', () => console.log(s.address().port));`;
  const clubP = spawn(process.execPath, ['-e', CLUB_JS], { stdio: ['ignore', 'pipe', 'inherit'] });
  const CLUB = 'http://127.0.0.1:' + await new Promise(o => clubP.stdout.once('data', d => o(String(d).trim())));
  const vist = async () => (await (await fetch(CLUB + '/__vist')).json());
  const FETCHER = `let t='';process.stdin.on('data',d=>t+=d).on('end',async()=>{const{url,o}=JSON.parse(t);
  const h={...(o.headers||{})};if(o.contentType)h['Content-Type']=o.contentType;
  try{const r=await fetch(url,{method:(o.method||'get').toUpperCase(),headers:h,body:o.payload,redirect:'manual'});console.log(JSON.stringify({s:r.status,b:await r.text()}));}
  catch(e){console.log(JSON.stringify({err:String(e)}));}});`;
  const appsScript = (codi, servidor, fetchMal) => {
    const UrlFetchApp = { fetch(url, o) {
      if (fetchMal) throw new Error('Address unavailable');
      const r = JSON.parse(spawnSync(process.execPath, ['-e', FETCHER], { input: JSON.stringify({ url: url.replace(/^https:\/\/[^/]+/, servidor), o }), encoding: 'utf8' }).stdout);
      if (r.err) throw new Error(r.err);
      return { getResponseCode: () => r.s, getContentText: () => r.b };
    } };
    const ContentService = { MimeType: { JSON: 'json' }, createTextOutput: t => ({ t, setMimeType() { return this; } }) };
    const ctx = vm.createContext({ UrlFetchApp, ContentService, JSON, String });
    vm.runInContext(codi, ctx);
    return { get: () => JSON.parse(ctx.doGet({}).t), post: cos => JSON.parse(ctx.doPost({ postData: { contents: cos } }).t) };
  };
  const serveix = async gas => {
    const fets = new Map(); let n = 0;
    const s = http.createServer(async (rq, res) => {
      const cos = await new Promise(o => { let b = ''; rq.on('data', d => b += d); rq.on('end', () => o(b)); });
      const js = o => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
      if (rq.url.startsWith('/echo/')) { const o = fets.get(rq.url); fets.delete(rq.url); return o ? js(o) : (res.writeHead(404), res.end()); }
      if (rq.method === 'GET') return js(gas.get());
      const id = '/echo/' + (++n); fets.set(id, gas.post(cos));
      res.writeHead(302, { Location: 'http://127.0.0.1:' + s.address().port + id }); res.end();
    });
    await new Promise(o => s.listen(0, '127.0.0.1', o));
    return s;
  };
  const fetchReal = globalThis.fetch;
  const servidors = [];
  try {
    const codi = XP.codi(SV);
    ok(codi.includes("var SERVIDOR = 'https://" + HOST + "'") && /function doPost/.test(codi) && /xoriguer-club/.test(codi), 'pont: el codi porta l\'adreça del servidor del club');
    ok(!/PropertiesService|CacheService|SpreadsheetApp|DriveApp|Logger|console\./.test(codi), 'pont: el codi no escriu registres ni desa res');
    ok(/xoriguer-club/.test(XP.codiPhp(SV)) && XP.codiPhp(SV).includes(HOST), 'pont: pont.php amb el servidor del club');
    ok(XP.net(BO + '?x=1#y') === BO && X.netPont('http://a.b/exec') === '' && X.netPont(BO + '/') === BO, 'pont: adreça https, sense consulta ni #');
    const P = appsScript(codi, CLUB);
    const g = P.get();
    ok(g.pont === 'xoriguer-club' && g.host === HOST && g.ok, 'pont: doGet diu de quin servidor és');
    const crida = (m, r, h, b) => P.post(JSON.stringify({ v: 1, m, r, h: h || {}, b: b === undefined ? null : b }));
    let j = crida('GET', '/sinc?des=7', { Authorization: 'Club abc.def', 'X-Inici': 'ii', Cookie: 'x=1' });
    let v = (await vist()).at(-1);
    ok(j.s === 200 && v.url === '/sinc?des=7' && v.auth === 'Club abc.def' && v.inici === 'ii' && !v.galeta, 'pont: passa la ruta, Authorization i X-Inici, i no res més');
    j = crida('POST', '/soci/resposta', { Authorization: 'Soci acc1.tt' }, '{"c":"rs:soanna1:srdis01"}');
    v = (await vist()).at(-1);
    ok(j.s === 200 && v.metode === 'POST' && v.auth === 'Soci acc1.tt' && v.cos === '{"c":"rs:soanna1:srdis01"}', 'pont: la sessió del soci i el cos del POST tal qual');
    ok(crida('GET', 'https://exemple.com/x').error === 'ruta' && crida('GET', '/a//b').error === 'ruta' && crida('PUT', '/sinc').error === 'metode', 'pont: no reenvia rutes estranyes ni altres mètodes');
    ok(appsScript(codi, CLUB, true).post(JSON.stringify({ v: 1, m: 'GET', r: '/sinc', h: {} })).error === 'pont-xarxa', 'pont: si el servidor no respon, pont-xarxa');

    const sBo = await serveix(P), sAltre = await serveix(appsScript(XP.codi('https://' + ALTRE), CLUB)), sMort = await serveix(appsScript(codi, CLUB, true));
    servidors.push(sBo, sAltre, sMort);
    const local = s => 'http://127.0.0.1:' + s.address().port + '/exec';
    let bloqueig = 'no', directes = 0, perPont = 0;
    globalThis.fetch = (u, ini = {}) => {
      const url = String(u);
      if (url.startsWith(SV)) {
        directes++;
        if (bloqueig === 'talla') return Promise.reject(new TypeError('Failed to fetch'));
        if (bloqueig === 'penja') return new Promise((_, ko) => ini.signal && ini.signal.addEventListener('abort', () => ko(new DOMException('abort', 'AbortError'))));
        return fetchReal(CLUB + url.slice(SV.length), ini);
      }
      if (url === BO) { perPont++; return fetchReal(local(sBo), ini); }
      if (url === DALTRE) return fetchReal(local(sAltre), ini);
      if (url === MORT) return fetchReal(local(sMort), ini);
      if (url.startsWith(GAS)) return Promise.reject(new TypeError('Failed to fetch'));
      return fetchReal(u, ini);
    };
    X.PONT.ESPERA_GET = 300; X.PONT.ESPERA_POST = 300;
    ok(X.PONT.NOM === 'xoriguer-club' && !X.pontDe(SV), 'pont: sense pont de partida');
    bloqueig = 'talla';
    let e = null; try { await X.bustia(SV, 'bustia:' + 'a'.repeat(40)); } catch (x) { e = x; }
    ok(e && e.codi === 'xarxa' && perPont === 0, 'pont: sense pont, un bloqueig és error de xarxa (com abans)');
    X.posaPont(SV, 'http://pont.insegur'); ok(!X.pontDe(SV), 'pont: si no és https no s\'accepta');
    X.posaPont(SV, BO);
    bloqueig = 'no'; directes = 0; perPont = 0;
    await X.info(SV);
    ok(directes === 1 && perPont === 0 && !X.estatPont(SV), 'pont: sense bloqueig, directe al servidor');
    bloqueig = 'talla'; directes = 0; perPont = 0;
    const r = await X.bustia(SV, 'bustia:' + 'b'.repeat(40));
    ok(Array.isArray(r) && r.length === 1 && directes === 1 && perPont === 1 && X.estatPont(SV), 'pont: connexió tallada, ho torna a provar pel pont');
    ok((await vist()).at(-1).url === '/push/bustia?t=' + 'b'.repeat(40), 'pont: la bústia arriba al servidor del club a través del pont');
    directes = 0; perPont = 0;
    await X.bustia(SV, 'bustia:' + 'c'.repeat(40));
    ok(directes === 0 && perPont === 1, 'pont: mentre dura (20 min), va directament pel pont');
    e = null; try { await X.entra(SV, 'algu', 'una-contrasenya-falsa'); } catch (x) { e = x; }
    ok(e && (e.codi === 'contrasenya' || e.estat === 401), 'pont: un error del servidor arriba com a error (' + (e && (e.codi || e.estat)) + ')');
    X.posaPont(SV, ''); X.posaPont(SV, BO);
    bloqueig = 'penja'; directes = 0; perPont = 0;
    const t0 = Date.now();
    await X.info(SV);
    ok(directes === 1 && perPont === 1 && Date.now() - t0 < 5000, 'pont: servidor que no respon, espera i passa pel pont');
    bloqueig = 'talla';
    await X.respon({ url: SV, sessio: 'acc1.tt', soci: 'soanna1', k: X.clauNova(), resp: {} }, 'rs', 'srdis01', null);
    v = (await vist()).at(-1);
    ok(v.metode === 'POST' && v.url === '/soci/resposta' && v.auth === 'Soci acc1.tt' && JSON.parse(v.cos).c === 'rs:soanna1:srdis01', 'pont: la resposta d\'un soci passa amb la seva sessió');
    bloqueig = 'no';
    let p = await X.provaPont(SV, BO).catch(x => x);
    ok(p && !p.codi, 'provaPont: el pont d\'aquest club funciona');
    p = await X.provaPont(SV, DALTRE).catch(x => x);
    ok(p && p.codi === 'pont-altre', 'provaPont: el d\'un altre club no s\'accepta');
    p = await X.provaPont(SV, GAS + 'NoHiEs/exec').catch(x => x);
    ok(p && p.codi === 'pont-xarxa', 'provaPont: una adreça que no respon');
    p = await X.provaPont(SV, MORT).catch(x => x);
    ok(p && p.codi === 'pont-servidor', 'provaPont: un pont que no arriba al servidor');
    const WEBP = 'https://web.club.exemple/pont.php';
    const fetchAra = globalThis.fetch;
    globalThis.fetch = (u, ini = {}) => String(u) !== WEBP ? fetchAra(u, ini) : Promise.resolve(new Response(JSON.stringify(
      (ini.method || 'GET') === 'POST' ? { pont: 'xoriguer-club', host: HOST, v: XP.VERSIO, s: 200, b: '{}' } : { pont: 'xoriguer-club', host: HOST, v: XP.VERSIO, ok: true, cf: true }), { status: 200 }));
    p = await X.provaPont(SV, WEBP).catch(x => x);
    ok(p && p.codi === 'pont-cloudflare', 'provaPont: un pont.php amb Cloudflare al davant no s\'accepta');
    globalThis.fetch = fetchAra;
    X.posaPont(SV, MORT);
    bloqueig = 'talla';
    e = null; try { await X.info(SV); } catch (x) { e = x; }
    ok(e && e.codi === 'xarxa' && !X.estatPont(SV), 'pont: si el pont tampoc no hi arriba, error de xarxa');
    X.posaPont(SV, '');
    // els enllaços porten el pont
    const acc = { id: 'abcd1234', sessio: 'abcd1234.' + X.testimoni(), k: X.clauNova() };
    const F1 = X.llegeixEnllacSoci(X.enllacSoci('https://xoriguer.dev/xoriguer-club/', SV, acc, BO).split('#')[1]);
    ok(F1.url === SV && F1.pont === BO && F1.sessio === acc.sessio, 'l\'enllaç del soci porta el pont');
    ok(!('pont' in X.llegeixEnllacSoci(X.enllacSoci('', SV, acc).split('#')[1])), 'sense pont, l\'enllaç és com abans');
    const dolent = X.enllacSoci('', SV, acc) + '&p=' + encodeURIComponent('javascript:alert(1)');
    ok(X.llegeixEnllacSoci(dolent) && !X.llegeixEnllacSoci(dolent).pont, 'un pont que no és https a l\'enllaç no s\'accepta');
    const inv = X.enllacInvitacio('https://xoriguer.dev/xoriguer-club/', SV, 'maria', BO);
    const hi = new URLSearchParams(inv.split('#')[1]);
    ok(hi.get('club') === SV && hi.get('u') === 'maria' && hi.get('p') === BO, 'la invitació d\'un usuari porta el pont');
  } finally {
    globalThis.fetch = fetchReal;
    X.PONT.ESPERA_GET = 10000; X.PONT.ESPERA_POST = 20000;
    for (const s of servidors) s.close();
    clubP.kill();
  }
}

// ---------------------------------------------------------------- servidor local
// tanca el «wrangler dev» i tots els seus fills (a Windows, «taskkill /T» no arriba sempre als fills de npx: es busquen
// també pel nom de la carpeta temporal, que és única)
function tancaServidor(W, DIR) {
  try {
    if (process.platform !== 'win32') { W.kill(); return; }
    const nom = path.basename(DIR).replace(/[^\w-]/g, '');
    const r = spawnSync('powershell', ['-NoProfile', '-Command',
      `(Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*${nom}*' -and $_.ProcessId -ne $PID }).ProcessId`], { encoding: 'utf8' });
    const pids = new Set([String(W.pid), ...String(r.stdout || '').split(/\s+/).filter(x => /^\d+$/.test(x))]);
    for (const p of pids) spawnSync('taskkill', ['/pid', p, '/T', '/F'], { stdio: 'ignore' });
  } catch (e) { /* res */ }
}
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'xclub-sinc-'));
const PORT = await new Promise(o => { const sv = NET.createServer(); sv.listen(0, '127.0.0.1', () => { const p = sv.address().port; sv.close(() => o(p)); }); });
// un «servei d'avisos» de mentida: guarda el que li arriba (per desxifrar-ho com un mòbil)
const REBUTS = [];
const SP = http.createServer((q, r) => { const b = []; q.on('data', x => b.push(x)); q.on('end', () => { REBUTS.push({ ruta: q.url, cap: q.headers, cos: new Uint8Array(Buffer.concat(b)) }); r.writeHead(201); r.end(); }); });
await new Promise(o => SP.listen(0, '127.0.0.1', o));
const PUSH = 'http://127.0.0.1:' + SP.address().port;
const b64u = b => Buffer.from(b instanceof ArrayBuffer ? new Uint8Array(b) : b).toString('base64url');
async function hkdfP(sal, ikm, info, n) { const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']); return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, k, n * 8)); }
// RFC 8291, el costat del mòbil
async function desxifraPush(cos, par, auth) {
  const sal = cos.slice(0, 16), idlen = cos[20], as = cos.slice(21, 21 + idlen), c = cos.slice(21 + idlen);
  const ua = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey));
  const asK = await crypto.subtle.importKey('raw', as, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const sec = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: asK }, par.privateKey, 256));
  const te = new TextEncoder();
  const ikm = await hkdfP(auth, sec, Buffer.concat([te.encode('WebPush: info\0'), ua, as]), 32);
  const cek = await hkdfP(sal, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16), nonce = await hkdfP(sal, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const p = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']), c));
  return new TextDecoder().decode(p.slice(0, p.lastIndexOf(2)));
}
async function verificaVapid(cap, pub) {
  const [, jwt, k] = cap.match(/^vapid t=([^,]+), k=(.+)$/);
  if (k !== pub) return false;
  const [h, c, s] = jwt.split('.');
  const kp = await crypto.subtle.importKey('raw', Buffer.from(pub, 'base64url'), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  return crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, kp, Buffer.from(s, 'base64url'), new TextEncoder().encode(h + '.' + c));
}
const W = spawn(`npx --yes wrangler@4 dev --local --port ${PORT} --persist-to "${DIR}" --test-scheduled --var PUSH_PROVA:${PUSH}`, { cwd: path.join(AQUI, 'servidor'), shell: true, stdio: 'ignore' });
const URL0 = `http://127.0.0.1:${PORT}`;
let viu = false;
for (let i = 0; i < 90 && !viu; i++) { try { viu = (await fetch(URL0 + '/')).ok; } catch (e) { /* encara no */ } if (!viu) await new Promise(o => setTimeout(o, 1000)); }
const tanca = () => { tancaServidor(W, DIR); SP.close(); try { fs.rmSync(DIR, { recursive: true, force: true }); } catch (e) { /* res */ } };

try {
  ok(viu, 'wrangler dev en marxa');
  const aparell = (S, D, amb = true) => ({ S, D, m: X.motor({ S: () => S, dades: () => D, ...(amb ? { pub, fitxa } : {}) }) });

  const i0 = await X.info(URL0);
  ok(i0.app === 'xoriguer-club-servidor' && i0.versio === 5 && i0.iniciat === false, 'servidor nou, sense iniciar');
  const DA = clubProva();
  const SA = await X.iniciaClub(URL0, undefined, { login: 'Presidenta', nom: 'Presidenta', contrasenya: 'falco-vermell-2026' });
  await falla(() => X.iniciaClub(URL0, undefined, { login: 'intrus', nom: '', contrasenya: 'xxxxxxxx' }), 'ja-iniciat', 'ningú més pot iniciar el club');
  const A = aparell(SA, DA);
  const r1 = await A.m.sincronitza();
  const esperats = X.registres(DA, { pub, fitxa }).size;
  ok(r1.pujats === esperats, `la presidenta puja tot el club (${r1.pujats} de ${esperats} registres)`);
  ok((await A.m.sincronitza()).pujats === 0, 'si no canvia res, no puja res');
  const cru = await X.peticio(URL0, '/sinc?des=0', { sessio: SA.sessio });
  ok(cru.dades.length === esperats && !JSON.stringify(cru).match(/Anna|Exemple|600111222|Montseny|Maillot|anna@/), 'al servidor tot és xifrat');

  // usuaris
  await X.desaUsuari(SA, { login: 'maria', nom: 'Maria', rol: 'junta', contrasenya: 'tresoreria-2026' });
  const idP = await X.desaUsuari(SA, { login: 'pere', nom: 'Pere', rol: 'capita', contrasenya: 'cap-de-grup-9' });
  await falla(() => X.desaUsuari(SA, { login: 'PERE', nom: 'Un altre', rol: 'capita', contrasenya: 'aaaaaaaa' }), 'login-repetit', 'no hi pot haver dos usuaris iguals');
  const llista = await X.usuaris(SA);
  ok(llista.length === 3 && llista.find(u => u.login === 'pere').rol === 'capita', 'llista d\'usuaris');
  await falla(() => X.entra(URL0, 'maria', 'malament'), 'contrasenya', 'contrasenya equivocada');

  // un segon aparell de la junta
  const SB = await X.entra(URL0, 'Maria', 'tresoreria-2026');
  const DB = buit();
  const B = aparell(SB, DB);
  await B.m.sincronitza();
  ok(DB.club.nom === 'Club Ciclista Exemple' && DB.grups.length === 2 && DB.normes[0] === 'Casc sempre', 'la junta rep el club');
  const perId = l => [...l].sort((a, b) => (a.id < b.id ? -1 : 1));
  ok(igual(perId(DB.socis), perId(DA.socis)), 'i els socis amb les dades privades');
  ok(DB.comptes.length === 1 && DB.comandes.length === 1 && DB.sortides.length === 1 && DB.rutes[0].km === 81, 'i comptes, comandes, sortides i rutes');
  ok(SB.rol === 'junta' && !!SB.claus.tre, 'té la clau de tresoreria');
  // canvis als dos costats alhora
  DA.socis[0].telefon = '611000111';
  DA.socis[1].quotes = { 2026: true };
  DB.sortides.push({ id: 'srdiu01', tipus: 'sortida', titol: 'Sortida de diumenge', dia: '2026-12-20', hora: '09:00', apuntats: {}, assistencia: {} });
  DB.comptes.push({ id: 'cmlot01', concepte: 'Loteria', import: 120 });
  await B.m.sincronitza(); await A.m.sincronitza(); await B.m.sincronitza();
  ok(DA.sortides.some(s => s.id === 'srdiu01') && DA.comptes.some(c => c.id === 'cmlot01'), 'la presidenta veu la sortida i el compte nous');
  ok(DB.socis.find(s => s.id === 'soanna1').telefon === '611000111' && DB.socis.find(s => s.id === 'sobiel2').quotes[2026] === true, 'i la Maria, el telèfon i la quota (sense perdre res)');
  ok((await A.m.sincronitza()).pujats === 0 && (await B.m.sincronitza()).pujats === 0, 'quiet: ningú no puja res');

  // el capità
  const SC = await X.entra(URL0, 'pere', 'cap-de-grup-9');
  const DC = buit();
  DC.comptes = [{ id: 'cmlocal', concepte: 'no hauria de quedar' }];
  const C = aparell(SC, DC);
  await C.m.sincronitza();
  ok(SC.rol === 'capita' && !!SC.claus.club && !SC.claus.tre, 'el capità té la clau del club, no la de tresoreria');
  ok(DC.socis.length === 2 && DC.socis.every(s => !('correu' in s) && !('quotes' in s) && !('nota' in s)) && DC.socis.find(s => s.id === 'soanna1').telefon === '611000111', 'rep els socis sense dades privades');
  ok(!DC.comptes.length && !DC.comandes.length && DC.sortides.length === 2, 'sense comptes ni comandes; amb les sortides');
  const crC = await X.peticio(URL0, '/sinc?des=0', { sessio: SC.sessio });
  ok(!crC.dades.some(f => /^(sp|cm|eq):/.test(f.c)) && !crC.claus.some(k => k.n === 'k:tre' || k.n.startsWith('mestra:')), 'el servidor no li dona registres de tresoreria ni la clau k:tre');
  await falla(() => X.peticio(URL0, '/sinc', { sessio: SC.sessio, cos: { dades: [{ c: 'club', a: 'club', d: 'x.y' }] } }), 403, 'el capità no pot escriure el club');
  await falla(() => X.peticio(URL0, '/sinc', { sessio: SC.sessio, cos: { dades: [{ c: 'sp:soanna1', a: 'club', d: 'x.y' }] } }), 403, 'ni dades privades');
  await falla(() => X.peticio(URL0, '/sinc', { sessio: SC.sessio, cos: { dades: [{ c: 'fs:soanna1', a: 'so:soanna1', d: 'x.y' }] } }), 403, 'ni la fitxa del carnet');
  await falla(() => X.peticio(URL0, '/sinc', { sessio: SC.sessio, cos: { dades: [{ c: 'sp:soanna1', a: 'act', d: 'x.y' }] } }), 400, 'una clau en un àmbit que no és el seu');
  await falla(() => X.peticio(URL0, '/sinc', { sessio: SC.sessio, cos: { dades: [{ c: 'rs:sobiel2:srdis01', a: 'so:soanna1', d: 'x.y' }] } }), 400, 'una resposta d\'un soci a l\'àmbit d\'un altre');
  await falla(() => X.usuaris(SC), 403, 'el capità no veu els usuaris');
  await falla(() => X.copies(SC), 403, 'ni les còpies');
  // M1: els enllaços dels socis són de la junta
  await falla(() => X.creaAcces(SC, 'sobiel2'), 403, 'el capità no pot crear l\'enllaç d\'un soci (M1)');
  await falla(() => X.accessos(SC), 403, 'ni veure els enllaços (M1)');
  await falla(() => X.esborraAcces(SC, 'abcd1234'), 403, 'ni retirar-ne (M1)');
  // B2: el personal no escriu signatures (sg:); la recollida en persona, a fp: (àmbit act)
  await falla(() => X.peticio(URL0, '/sinc', { sessio: SC.sessio, cos: { dades: [{ c: 'sg:sobiel2:2026', a: 'so:sobiel2', d: 'x.y' }] } }), 403, 'el capità no pot posar la signatura d\'un soci (B2)');
  await falla(() => X.peticio(URL0, '/sinc', { sessio: SA.sessio, cos: { dades: [{ c: 'sg:sobiel2:2026', a: 'so:sobiel2', d: 'x.y' }] } }), 403, 'ni la junta (B2)');
  DC.firmes = [{ id: 'fpbiel01', soci: 'sobiel2', any: '2026', nom: 'Biel Soler', firma: 'data:image/png;base64,AA', quan: 5, per: 'Pere' }];
  // el capità canvia una sortida i el club (aquest no puja)
  DC.sortides[0].assistencia = { soanna1: 'gra1' };
  DC.club.nom = 'Nom canviat pel capità';
  DC.avisos.push({ id: 'avcap01', data: 2, text: 'Demà plou' });
  const rc = await C.m.sincronitza();
  ok(rc.pujats >= 2, 'el capità puja la sortida i l\'avís (' + rc.pujats + ')');
  await A.m.sincronitza();
  ok(DA.sortides[0].assistencia.soanna1 === 'gra1' && DA.avisos.some(a => a.id === 'avcap01') && DA.club.nom === 'Club Ciclista Exemple', 'la junta ho rep; el nom del club no ha canviat');
  DA.club.nom = 'Club Ciclista Exemple de Vic';
  await A.m.sincronitza(); await C.m.sincronitza();
  ok(DC.club.nom === 'Club Ciclista Exemple de Vic', 'el capità rep el nom nou (mana el servidor)');
  const hC = await X.historial(SC);
  ok(hC.length && hC.every(x => !/^(sp|cm|eq):/.test(x.clau)), 'historial del capità sense tresoreria');
  const hA = await X.historial(SA);
  ok(hA.some(x => x.qui === 'Pere' && x.h && x.h.t === 'av' && x.h.acc === 'nou') && hA.some(x => x.qui === 'Maria' && x.h && x.h.t === 'sr' && x.h.n === 'Sortida de diumenge'), 'historial de la junta: qui ha fet què');

  ok(DA.firmes && DA.firmes.some(f => f.id === 'fpbiel01' && f.per === 'Pere'), 'la signatura recollida pel capità arriba a la junta (fp:, B2)');
  // el soci amb enllaç
  const acc = await X.creaAcces(SA, 'soanna1');
  const accB = await X.creaAcces(SB, 'sobiel2');
  ok((await X.accessos(SA)).length === 2, 'accessos creats (admin i junta)');
  // M6: el nom del soci no arriba al servidor (encara que algú l'enviï)
  await X.peticio(URL0, '/accessos', { sessio: SA.sessio, cos: { id: 'ambnom01', soci: 'soanna1', testimoni: X.testimoni(), nom: 'Anna Puig' } });
  ok((await X.accessos(SA)).every(a => a.nom === ''), 'accessos sense el nom del soci (M6)');
  await X.esborraAcces(SA, 'ambnom01');
  const enl = X.enllacSoci('https://xoriguer.dev/xoriguer-club/', URL0, acc);
  ok(!enl.includes(SC.sessio) && !enl.includes(SA.sessio), 'l\'enllaç no porta la sessió de ningú');
  const F = X.llegeixEnllacSoci(enl.slice(enl.indexOf('#')));
  ok(await X.sincSoci(F), 'el soci baixa les seves dades');
  ok(F.soci === 'soanna1' && igual(F.pb, pub(DA)), 'el soci llegeix el públic (pb)');
  ok(F.fs && F.fs.nom === 'Anna Puig' && F.fs.llicencia.num === 'LL123', 'i la seva fitxa del carnet');
  const crF = await X.peticio(URL0, '/soci/sinc?des=0', { soci: F.sessio });
  ok(!crF.dades.some(f => f.c === 'fs:sobiel2' || /^(so|sp|sr|club)/.test(f.c)), 'no rep la fitxa d\'un altre ni res més del club');
  await falla(() => X.peticio(URL0, '/sinc?des=0', { soci: F.sessio }), 401, 'amb l\'enllaç no es pot fer servir la ruta del personal');
  await X.respon(F, 'rs', 'srdiu01', { va: 'gra1' });
  await X.respon(F, 'vt', 'enlloc1', { op: 1 });
  await X.respon(F, 'sg', 'docu001', { nom: 'Anna Puig', firma: 'data:image/png;base64,' + 'A'.repeat(5000) });
  await falla(() => X.peticio(URL0, '/soci/resposta', { soci: F.sessio, cos: { c: 'rs:sobiel2:srdiu01', d: 'x.y' } }), 400, 'no pot respondre per un altre soci');
  // 1.2.0 (servidor v4): consentiments des de l'enllaç i «hi porto un convidat» dins de la resposta (rs:, 1 kB)
  await X.respon(F, 'cs', '2026', { info: true, salut: true, fotos: false, ranq: true });
  await X.respon(F, 'rs', 'srconv1', { va: 'gra1', conv: 2, cn: 'Joan' });
  await falla(() => X.peticio(URL0, '/soci/resposta', { soci: F.sessio, cos: { c: 'cs:sobiel2:2026', d: 'x.y' } }), 400, 'no pot donar consentiments per un altre soci');
  await falla(() => X.peticio(URL0, '/soci/resposta', { soci: F.sessio, cos: { c: 'cs:soanna1:2027', d: 'A'.repeat(601) } }), 400, 'consentiments de més de 600 caràcters');
  await falla(() => X.peticio(URL0, '/sinc', { sessio: SA.sessio, cos: { dades: [{ c: 'cs:soanna1:2026', a: 'so:soanna1', d: 'x.y' }] } }), 403, 'la junta no escriu els consentiments del soci');
  {
    const accCs = await X.creaAcces(SA, 'soanna1');
    let n = 0, err = null;
    for (let i = 0; i < 25 && !err; i++) { try { await X.peticio(URL0, '/soci/resposta', { soci: accCs.sessio, cos: { c: 'cs:soanna1:brossa' + String(i).padStart(2, '0'), d: 'xy' } }); n++; } catch (e) { err = e; } }
    ok(err && err.codi === 'massa-respostes' && n <= 20, 'com a molt 20 files de consentiments per soci (' + n + ')');
    for (let i = 0; i < n; i++) await X.peticio(URL0, '/soci/resposta', { soci: accCs.sessio, cos: { c: 'cs:soanna1:brossa' + String(i).padStart(2, '0'), d: null } });
    await X.esborraAcces(SA, accCs.id);
  }
  await falla(() => X.peticio(URL0, '/soci/resposta', { soci: F.sessio, cos: { c: 'fs:soanna1', d: 'x.y' } }), 400, 'ni escriure la fitxa');
  await falla(() => X.peticio(URL0, '/soci/resposta', { soci: F.sessio, cos: { c: 'rs:soanna1:srdiu01', d: 'x'.repeat(80001) } }), 400, 'resposta massa gran');
  // M4: un soci no pot omplir la base de dades del club
  await falla(() => X.peticio(URL0, '/soci/resposta', { soci: F.sessio, cos: { c: 'rs:soanna1:brossa01', d: 'A'.repeat(1001) } }), 400, 'una resposta (rs:) de més d\'1 kB (M4)');
  await falla(() => X.peticio(URL0, '/soci/resposta', { soci: F.sessio, cos: { c: 'vt:soanna1:brossa01', d: 'A'.repeat(1001) } }), 400, 'un vot de més d\'1 kB (M4)');
  {
    const accM4 = await X.creaAcces(SA, 'soanna1');
    let n = 0, err = null;
    for (let i = 0; i < 25 && !err; i++) { try { await X.peticio(URL0, '/soci/resposta', { soci: accM4.sessio, cos: { c: 'sg:soanna1:brossa' + String(i).padStart(2, '0'), d: 'xy' } }); n++; } catch (e) { err = e; } }
    ok(err && err.codi === 'massa-respostes' && n <= 20, 'com a molt 20 signatures per soci (M4: ' + n + ')');
    await X.peticio(URL0, '/soci/resposta', { soci: accM4.sessio, cos: { c: 'sg:soanna1:brossa00', d: null } });
    ok(true, 'una fila que ja hi és es pot canviar igual');
    await X.esborraAcces(SA, accM4.id);
  }
  await A.m.sincronitza(); await C.m.sincronitza();
  ok(DA.resp['rs:soanna1:srdiu01'].va === 'gra1' && DA.resp['vt:soanna1:enlloc1'].op === 1 && DA.resp['sg:soanna1:docu001'].nom === 'Anna Puig', 'la junta rep la resposta, el vot i la signatura');
  ok(DC.resp['rs:soanna1:srdiu01'].va === 'gra1', 'i el capità també');
  ok(DA.resp['cs:soanna1:2026'] && DA.resp['cs:soanna1:2026'].salut === true && DA.resp['rs:soanna1:srconv1'].conv === 2 && DA.resp['rs:soanna1:srconv1'].cn === 'Joan', 'la junta rep els consentiments i el convidat (v4)');
  ok((await A.m.sincronitza()).pujats === 0 && (await C.m.sincronitza()).pujats === 0, 'ningú no torna a pujar (ni intenta esborrar) les respostes');
  // el personal apunta en Biel i treu el vot... (el vot no el pot tocar)
  DC.resp['rs:sobiel2:srdiu01'] = { va: 'grb2', quan: Date.now() };
  delete DC.resp['vt:soanna1:enlloc1'];
  await C.m.sincronitza();
  await A.m.sincronitza();
  ok(DA.resp['rs:sobiel2:srdiu01'].va === 'grb2' && DA.resp['vt:soanna1:enlloc1'].op === 1, 'la resposta posada pel capità arriba; el vot no s\'ha esborrat');
  await falla(() => X.peticio(URL0, '/sinc', { sessio: SA.sessio, cos: { dades: [{ c: 'vt:soanna1:enlloc1', a: 'so:soanna1', d: null }] } }), 403, 'el vot és només del soci');
  // el soci veu el que li han posat i la seva resposta canviada
  await X.respon(F, 'rs', 'srdiu01', null);
  await X.sincSoci(F);
  ok(!F.resp['rs:soanna1:srdiu01'] && F.resp['vt:soanna1:enlloc1'].op === 1, 'el soci treu la resposta');
  await A.m.sincronitza();
  ok(!DA.resp['rs:soanna1:srdiu01'], 'i a la junta també desapareix');
  // la fitxa canvia quan la junta canvia la llicència
  DA.socis[0].llicencia.num = 'LL999';
  await A.m.sincronitza(); await X.sincSoci(F);
  ok(F.fs.llicencia.num === 'LL999', 'la fitxa del soci s\'actualitza');
  // l'enllaç d'en Biel no veu la fitxa de l'Anna
  const FB = X.llegeixEnllacSoci(X.enllacSoci('', URL0, accB));
  await X.sincSoci(FB);
  ok(FB.soci === 'sobiel2' && FB.fs.nom === 'Biel Soler' && !Object.keys(FB.resp).some(c => c.includes('soanna1')), 'en Biel només veu la seva fitxa i les seves respostes');
  // accés retirat
  await X.esborraAcces(SA, acc.id);
  await falla(() => X.sincSoci(F), 'acces-retirat', 'accés esborrat: el soci ja no hi pot entrar');
  await falla(() => X.respon(F, 'rs', 'srdiu01', { va: 'gra1' }), 'acces-retirat', 'ni respondre');
  ok((await X.accessos(SA)).length === 1, 'queda un accés');

  // ---------------------------------------------------------------- avisos al mòbil (servidor versió 2)
  const clau = await X.clauPush(URL0);
  ok(/^[A-Za-z0-9_-]{87}$/.test(clau) && clau === await X.clauPush(URL0), 'clau VAPID del servidor (sempre la mateixa)');
  const mobil = async () => {
    const par = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
    const auth = crypto.getRandomValues(new Uint8Array(16));
    return { par, auth, sub: { endpoint: PUSH + '/m/' + X.nouId(), p256dh: b64u(await crypto.subtle.exportKey('raw', par.publicKey)), auth: b64u(auth) } };
  };
  const llegeix = async (m, rebut) => JSON.parse(await desxifraPush(rebut.cos, m.par, m.auth));
  const deM = m => REBUTS.filter(x => PUSH + x.ruta === m.sub.endpoint);
  const accA = await X.creaAcces(SA, 'soanna1', 'Anna');
  const FA = X.llegeixEnllacSoci(X.enllacSoci('', URL0, accA));
  await X.sincSoci(FA);
  const mB = await mobil(), mA = await mobil();
  const busA = X.testimoniBustia(), busP = X.testimoniBustia();
  ok(/^bustia:[A-Za-z0-9_-]{43}$/.test(busA) && busA !== busP, 'testimoni de bústia aleatori');
  await X.subscriuSoci(FB, mB.sub);                 // en Biel: Web Push
  await X.subscriuSoci(FA, { endpoint: busA });     // l'Anna: l'app d'Android (bústia)
  await X.subscriuUsuari(SA, mA.sub);               // la presidenta: Web Push
  await X.subscriuUsuari(SC, { endpoint: busP });   // en Pere (capità): l'app de Windows (bústia)
  await falla(() => X.subscriuSoci(FB, { endpoint: 'https://dolent.exemple/x', p256dh: mB.sub.p256dh, auth: mB.sub.auth }), 'subscripcio', 'només els serveis d\'avisos dels navegadors');
  await falla(() => X.subscriuUsuari(SA, { endpoint: 'bustia:curt' }), 'subscripcio', 'una bústia amb un testimoni massa curt');
  REBUTS.length = 0;
  const env = await X.avisa(SA, { tipus: 'sortida', titol: 'Sortida nova: Volta al Montseny', text: 'ds. 19/12 a les 08:00', p: 'srdis01' });
  ok(env.subscrits === 3 && env.enviats === 3, 'sortida nova: al soci (push), al soci (bústia) i al capità; no a qui l\'envia (' + env.subscrits + ')');
  ok(deM(mB).length === 1 && deM(mA).length === 0, 'el servei d\'avisos rep un missatge per a en Biel');
  const mis = await llegeix(mB, deM(mB)[0]);
  ok(mis.t === 'avis' && mis.tipus === 'sortida' && mis.titol === 'Sortida nova: Volta al Montseny' && mis.p === 'srdis01', 'el mòbil el desxifra (RFC 8291)');
  ok(await verificaVapid(deM(mB)[0].cap.authorization, clau) && deM(mB)[0].cap['content-encoding'] === 'aes128gcm', 'signat amb la clau VAPID del servidor');
  let bA = await X.bustia(URL0, busA);
  ok(bA.length === 1 && bA[0].tipus === 'sortida' && bA[0].titol === 'Sortida nova: Volta al Montseny', 'la bústia de l\'Anna té l\'avís');
  ok((await X.bustia(URL0, busA)).length === 0, 'i només es lliura una vegada');
  ok((await X.bustia(URL0, busP)).length === 1, 'el capità també el té a la seva bústia');
  await falla(() => X.bustia(URL0, X.testimoniBustia()), 'sense-subscripcio', 'una bústia que no existeix');
  await falla(() => X.avisa(SA, { tipus: 'recordatori', titol: 'x', text: '' }), 400, 'ara mateix només sortida, canvi, anul·lada, avís o enquesta');
  await falla(() => X.avisa(SA, { tipus: 'avis', titol: 'x'.repeat(81), text: '' }), 400, 'títol massa llarg');
  await falla(() => X.peticio(URL0, '/push/envia', { soci: FB.sessio, cos: { tipus: 'avis', titol: 'x', text: '' } }), 401, 'un soci no pot enviar avisos');
  // preferències
  ok(igual(await X.llegeixPreferenciesSoci(FB), ['resposta']) && igual(await X.llegeixPreferenciesUsuari(SA), ['resposta']), 'per defecte: tot menys les respostes dels socis');
  await X.preferenciesSoci(FB, ['avis']);
  await X.preferenciesUsuari(SC, []);
  ok(igual(await X.llegeixPreferenciesSoci(FB), ['avis']) && igual(await X.llegeixPreferenciesUsuari(SC), []), 'cadascú tria quins avisos no vol');
  await falla(() => X.preferenciesSoci(FB, ['no-existeix']), 400, 'un tipus d\'avís que no existeix');
  REBUTS.length = 0;
  await X.avisa(SC, { tipus: 'avis', titol: 'Avís del club', text: 'Demà plou', p: 'avplou1' });
  ok(deM(mB).length === 0 && deM(mA).length === 1, 'en Biel no vol avisos del taulell; la presidenta sí');
  ok((await X.bustia(URL0, busA)).length === 1 && (await X.bustia(URL0, busP)).length === 0, 'l\'Anna el rep; el capità que l\'envia, no');
  await X.avisa(SA, { tipus: 'anullada', titol: 'Sortida anul·lada: Volta', text: 'Motiu: pluja', p: 'srdis01' });
  ok(deM(mB).length === 1 && (await llegeix(mB, deM(mB)[0])).text === 'Motiu: pluja', 'sortida anul·lada, amb el motiu');
  await X.bustia(URL0, busA); await X.bustia(URL0, busP);
  // quan un soci respon: només al personal que ho ha activat
  REBUTS.length = 0;
  await X.respon(FB, 'rs', 'srdis01', { va: 'grb2' });
  const bP = await X.bustia(URL0, busP);
  ok(bP.length === 1 && bP[0].t === 'resposta' && bP[0].p === 'srdis01' && !JSON.stringify(bP).match(/Biel|sobiel/), 'el capità (que ho ha activat) sap que un soci ha respost, sense el nom');
  ok(deM(mA).length === 0 && (await X.bustia(URL0, busA)).length === 0, 'la presidenta (per defecte) i els socis, no');
  await X.respon(FB, 'vt', 'ensopa2', { op: 0 });
  ok((await X.bustia(URL0, busP)).length === 0, 'un vot no avisa');
  // recordatoris programats
  const ara = Date.now();
  const base = { tipus: 'recordatori', titol: 'Demà: Sortida de dissabte', text: 'ds. 19/12 a les 08:00. Temps previst: sol, 12°.' };
  await falla(() => X.desaRecordatoris(SA, [{ ...base, id: 'xx1', quan: ara + 100 * 86400000, a: 'tots' }]), 400, 'un recordatori massa lluny');
  await falla(() => X.desaRecordatoris(SA, [{ ...base, id: 'xx1', quan: ara, a: 'tots', p: 'srdis01', cond: 'sense-resposta' }]), 400, 'la condició només per als socis');
  await falla(() => X.desaRecordatoris(SA, [{ ...base, id: 'xx1', quan: ara, a: 'tothom' }]), 400, 'destinataris que no existeixen');
  await falla(() => X.peticio(URL0, '/recordatoris', { soci: FA.sessio, cos: { llista: [] } }), 401, 'un soci no en pot programar');
  await X.desaRecordatoris(SA, [{ ...base, id: 'vell', quan: ara + 3600000, a: 'tots' }]);
  const llistaR = [
    { ...base, id: 'vsrdis01', quan: ara - 60000, a: 'tots', p: 'srdis01' },
    { id: 'rsrdis01', quan: ara - 60000, a: 'socis', tipus: 'recordatori', titol: 'Encara no has dit si vens', text: 'Sortida de dissabte: demà a les 08:00.', p: 'srdis01', socis: ['soanna1', 'sobiel2'], cond: 'sense-resposta' },
    { id: 'eensopa2', quan: ara - 60000, a: 'socis', tipus: 'enquesta', titol: 'L\'enquesta es tanca demà', text: '«On fem el sopar?»: encara no has votat.', p: 'ensopa2', socis: ['soanna1', 'sobiel2'], cond: 'sense-vot' },
    { id: 'ljunta1', quan: ara - 60000, a: 'junta', tipus: 'llicencia', titol: 'Llicències a punt de caducar', text: 'Una llicència caduca d\'aquí a 30 dies.' },
    { id: 'futur01', quan: ara + 86400000, a: 'tots', tipus: 'recordatori', titol: 'Més endavant', text: '' },
  ];
  ok((await X.desaRecordatoris(SA, llistaR)).pendents === 5, 'la llista nova substitueix la d\'abans');
  REBUTS.length = 0;
  ok((await fetch(URL0 + '/__scheduled?cron=7,37+*+*+*+*')).ok, 'el cron (cada mitja hora) respon');
  let rec = [];
  for (let i = 0; i < 40; i++) { rec = await X.recordatorisProgramats(SA); if (rec.filter(x => x.enviat).length >= 4) break; await new Promise(o => setTimeout(o, 250)); }
  ok(rec.filter(x => x.enviat).length === 4 && rec.find(x => x.id === 'futur01' && !x.enviat) && !rec.some(x => x.id === 'vell'), 'el servidor envia els que toquen; el de demà espera');
  const deB = await Promise.all(deM(mB).map(x => llegeix(mB, x)));
  ok(deB.length === 1 && deB[0].titol === 'Demà: Sortida de dissabte' && /sol, 12°/.test(deB[0].text), 'en Biel: la vespra, amb el temps (ja ha respost i votat: res més)');
  const deA = await X.bustia(URL0, busA);
  ok(deA.length === 3 && deA.some(x => x.titol === 'Encara no has dit si vens') && deA.some(x => x.tipus === 'enquesta'), 'l\'Anna: la vespra, «encara no has dit si vens» i l\'enquesta (no ha respost ni votat)');
  ok(deM(mA).length === 2 && (await X.bustia(URL0, busP)).length === 1, 'la presidenta (junta): la vespra i les llicències; el capità, només la vespra');
  REBUTS.length = 0;
  await fetch(URL0 + '/__scheduled?cron=7,37+*+*+*+*');
  await new Promise(o => setTimeout(o, 800));
  ok(REBUTS.length === 0 && (await X.bustia(URL0, busA)).length === 0, 'cap recordatori no surt dues vegades');
  ok((await X.desaRecordatoris(SA, llistaR)).pendents === 1, 'si es tornen a pujar, els enviats no tornen a sortir');
  // treure subscripcions: quan es retira l'accés del soci, quan l'aparell les treu
  await X.treuSubscripcio(URL0, busP);
  await falla(() => X.bustia(URL0, busP), 'sense-subscripcio', 'el capità treu els avisos d\'aquest aparell');
  await X.esborraAcces(SA, accA.id);
  await falla(() => X.bustia(URL0, busA), 'sense-subscripcio', 'accés del soci retirat: fora la seva subscripció');
  ok((await X.accessos(SA)).length === 1, 'queda l\'accés d\'en Biel');

  // còpies de seguretat
  const idC = (await X.fesCopia(SA)).id;
  ok((await X.copies(SA)).some(c => c.id === idC), 'còpia feta');
  const cp = await X.baixaCopia(SA, idC);
  ok(cp.app === 'xoriguer-club-servidor' && cp.taules.dades.length > 10 && cp.taules.accessos.length === 1 && !JSON.stringify(cp).match(/Anna|Montseny|anna@/), 'la còpia baixada va xifrada');
  DA.sortides = DA.sortides.filter(s => s.id !== 'srdis01');
  DA.socis = DA.socis.filter(s => s.id !== 'sobiel2');
  await A.m.sincronitza(); await B.m.sincronitza(); await C.m.sincronitza();
  ok(!DB.sortides.some(s => s.id === 'srdis01') && !DB.socis.some(s => s.id === 'sobiel2') && !DC.socis.some(s => s.id === 'sobiel2'), 'esborrat per error a tots els aparells');
  await X.restauraCopia(SA, { id: idC });
  await A.m.sincronitza(); await B.m.sincronitza(); await C.m.sincronitza();
  ok(DA.sortides.some(s => s.id === 'srdis01') && DB.sortides.some(s => s.id === 'srdis01') && DC.sortides.some(s => s.id === 'srdis01'), 'tornar a la còpia: la sortida torna a tots els aparells');
  ok(DA.socis.some(s => s.id === 'sobiel2' && s.correu === 'biel@exemple.cat') && DC.socis.some(s => s.id === 'sobiel2' && !('correu' in s)), 'i el soci (amb les privades només a la junta)');
  ok((await X.copies(SA)).length >= 2, 'abans de tornar enrere, es fa una còpia d\'ara');
  DB.avisos = DB.avisos.filter(a => a.id !== 'avbenv1');
  await B.m.sincronitza();
  await X.restauraCopia(SA, { copia: cp });
  await B.m.sincronitza();
  ok(DB.avisos.some(a => a.id === 'avbenv1'), 'també des d\'un fitxer baixat');
  const sch = await fetch(URL0 + '/__scheduled?cron=7,37+*+*+*+*');
  ok(sch.ok, 'el cron respon');

  // A2: tornar a una còpia no reviu usuaris esborrats ni enllaços retirats
  {
    const idT = await X.desaUsuari(SA, { login: 'temporal', nom: 'Temporal', rol: 'capita', contrasenya: 'temporal-2026' });
    const ST = await X.entra(URL0, 'temporal', 'temporal-2026');
    const accT = await X.creaAcces(SA, 'soanna1');
    const idC2 = (await X.fesCopia(SA)).id;
    await X.esborraAcces(SA, accT.id);
    await X.esborraUsuari(SA, idT);
    await new Promise(o => setTimeout(o, 5));
    await X.restauraCopia(SA, { id: idC2 });
    await falla(() => X.peticio(URL0, '/soci/sinc', { soci: accT.sessio }), 'acces-retirat', 'restaurar: l\'enllaç retirat no torna (A2)');
    await falla(() => X.peticio(URL0, '/sinc', { sessio: ST.sessio }), 'usuari-esborrat', 'restaurar: l\'usuari esborrat no torna (A2)');
    ok(!(await X.usuaris(SA)).some(u => u.login === 'temporal'), 'ni a la llista d\'usuaris (A2)');
    const crA = await X.peticio(URL0, '/sinc?des=' + 1e15, { sessio: SA.sessio });
    ok(!crA.claus.some(k => k.u === idT), 'ni les seves claus (A2)');
    await A.m.sincronitza();
  }
  // M3: /claus no pot tocar la mestra de ningú ni la clau del club
  {
    const SM = await X.entra(URL0, 'maria', 'tresoreria-2026');
    await falla(() => X.peticio(URL0, '/claus', { sessio: SM.sessio, cos: { claus: [{ n: 'mestra:' + SA.id, u: SA.id, d: 'AAAA.BBBB' }] } }), 403, 'la junta no pot substituir la mestra de l\'admin (M3)');
    await falla(() => X.peticio(URL0, '/claus', { sessio: SM.sessio, cos: { claus: [{ n: 'k:club', u: null, d: 'AAAA.BBBB' }] } }), 403, 'ni la clau del club (M3)');
    const treAbans = SA.claus.tre;
    await X.peticio(URL0, '/claus', { sessio: SM.sessio, cos: { claus: [{ n: 'k:tre', u: null, d: 'AAAA.BBBB' }] } });
    const o = await X.obreClaus(SA, (await X.peticio(URL0, '/sinc?des=' + 1e15, { sessio: SA.sessio })).claus);
    ok(!!o.cmk && SA.claus.tre === treAbans && !!SA.claus.club, 'k:tre que ja existeix no es substitueix; l\'admin obre les claus (M3)');
  }
  // M5: la sal d'un usuari que no existeix té la mateixa forma; entrar té límit per IP i no bloqueja el compte
  {
    const salB = (await X.peticio(URL0, '/sal', { cos: { login: 'presidenta' } })).sal;
    const salF = (await X.peticio(URL0, '/sal', { cos: { login: 'nohies' } })).sal;
    const forma = /^[A-Za-z0-9+/]{22}==$/;
    ok(forma.test(salB) && forma.test(salF) && salF === (await X.peticio(URL0, '/sal', { cos: { login: 'nohies' } })).sal && salF !== (await X.peticio(URL0, '/sal', { cos: { login: 'nohiesno' } })).sal, 'sal falsa amb la forma d\'una de bona (M5)');
    const intents = async login => { const o = []; for (let i = 0; i < 7; i++) { const r = await fetch(URL0 + '/entra', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ login, verif: 'x' }) }); o.push(r.status); } return o.join(','); };
    const iNo = await intents('nohies'), iSi = await intents('pere');
    ok(iNo === '401,401,401,401,401,401,429' && iNo === iSi, 'existent o no, les mateixes respostes (M5: ' + iNo + ' / ' + iSi + ')');
    for (let i = 0; i < 5; i++) await fetch(URL0 + '/entra', { method: 'POST', headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.9' }, body: JSON.stringify({ login: 'presidenta', verif: 'x' }) });
    ok((await X.entra(URL0, 'presidenta', 'falco-vermell-2026')).rol === 'admin', 'algú de fora no bloqueja l\'administrador (M5)');
  }
  // contrasenyes i usuaris
  // M2: canviar la contrasenya tanca les sessions dels altres aparells
  const sessioVella = SB.sessio, altreAparell = await X.entra(URL0, 'maria', 'tresoreria-2026');
  await X.canviaContrasenya(SB, 'nova-contrasenya-9');
  ok(SB.sessio !== sessioVella, 'contrasenya nova, sessió nova (M2)');
  await falla(() => X.peticio(URL0, '/sinc?des=' + 1e15, { sessio: sessioVella }), 'sessio-caducada', 'la sessió d\'abans ja no serveix (M2)');
  await falla(() => X.peticio(URL0, '/sinc?des=' + 1e15, { sessio: altreAparell.sessio }), 'sessio-caducada', 'ni la de l\'altre aparell (M2)');
  ok(!!(await X.peticio(URL0, '/sinc?des=' + 1e15, { sessio: SB.sessio })).jo, 'la d\'aquest aparell, sí (M2)');
  await falla(() => X.entra(URL0, 'maria', 'tresoreria-2026'), 'contrasenya', 'la contrasenya vella ja no serveix');
  ok(!!(await X.entra(URL0, 'maria', 'nova-contrasenya-9')).sessio, 'la nova, sí');
  // la junta passa a capità: perd la tresoreria
  const idM = (await X.usuaris(SA)).find(u => u.login === 'maria').id;
  await X.desaUsuari(SA, { id: idM, login: 'maria', nom: 'Maria', rol: 'capita' });
  await B.m.sincronitza();
  ok(SB.rol === 'capita' && !SB.claus.tre && DB.socis.every(s => !('correu' in s)) && !DB.comptes.length, 'de junta a capità: fora tresoreria i dades privades de l\'aparell');
  await X.desaUsuari(SA, { id: idP, login: 'pere', nom: 'Pere', rol: 'capita', actiu: false });
  await falla(() => C.m.sincronitza(), 'usuari-desactivat', 'usuari desactivat: no pot entrar');
  await X.esborraUsuari(SA, idP);
  await falla(() => C.m.sincronitza(), 'usuari-esborrat', 'usuari esborrat: ho diu (B3)');
  for (let i = 0; i < 6; i++) { try { await X.entra(URL0, 'maria', 'no-es-aquesta'); } catch (e) { /* */ } }
  await falla(() => X.entra(URL0, 'maria', 'nova-contrasenya-9'), 'massa-intents', 'massa intents fallits des d\'aquesta adreça: espera');
  await falla(() => X.desaUsuari(SA, { id: SA.id, login: 'presidenta', nom: 'Presidenta', rol: 'junta' }), 'darrer-admin', 'no es pot treure l\'últim administrador');
  await falla(() => X.esborraUsuari(SA, SA.id), 400, 'ni esborrar-se a si mateix');

  // ---------------------------------------------------------------- 1.3.0 (servidor v5): el soci proposa canvis a les seves dades (pd:)
  {
    ok((await X.info(URL0)).versio === 5, 'servidor versió 5');
    ok(X.potEscriure({ rol: 'junta' }, 'pd:sobiel2:dades', 'so:sobiel2') && !X.potEscriure({ rol: 'capita' }, 'pd:sobiel2:dades', 'so:sobiel2') && X.ambitDe('pd:sobiel2:dades') === 'so:sobiel2', 'pd: la junta sí, el capità no; àmbit del soci');
    await X.respon(FB, 'pd', 'dades', { telefon: '699 000 111', correu: 'biel.nou@exemple.cat', salut: 'Al·lèrgic a les vespes', talla: 'XL' });
    await falla(() => X.peticio(URL0, '/soci/resposta', { soci: FB.sessio, cos: { c: 'pd:sobiel2:dades', d: 'A'.repeat(4001) } }), 400, 'pd: com a molt 4000 caràcters');
    await falla(() => X.peticio(URL0, '/soci/resposta', { soci: FB.sessio, cos: { c: 'pd:soanna1:dades', d: 'x.y' } }), 400, 'pd: no per un altre soci');
    let n = 0, err = null;
    for (let i = 0; i < 5 && !err; i++) { try { await X.peticio(URL0, '/soci/resposta', { soci: FB.sessio, cos: { c: 'pd:sobiel2:altre' + i, d: 'xy' } }); n++; } catch (e) { err = e; } }
    ok(err && err.codi === 'massa-respostes' && n === 2, 'pd: com a molt 3 files per soci (' + (n + 1) + ')');
    for (let i = 0; i < n; i++) await X.peticio(URL0, '/soci/resposta', { soci: FB.sessio, cos: { c: 'pd:sobiel2:altre' + i, d: null } });
    await A.m.sincronitza();
    const pd = DA.resp['pd:sobiel2:dades'];
    ok(pd && pd.telefon === '699 000 111' && pd.correu === 'biel.nou@exemple.cat' && pd.quan > 0, 'la junta rep la proposta');
    await B.m.sincronitza();   // la Maria ara és capità
    const crM = await X.peticio(URL0, '/sinc?des=0', { sessio: SB.sessio });
    ok(!DB.resp['pd:sobiel2:dades'] && !crM.dades.some(f => f.c.startsWith('pd:')), 'el capità no rep la proposta (hi pot haver el correu)');
    await falla(() => X.peticio(URL0, '/sinc', { sessio: SB.sessio, cos: { dades: [{ c: 'pd:sobiel2:dades', a: 'so:sobiel2', d: null }], gen: 0 } }), 403, 'ni la pot tocar');
    // la junta l'accepta: s'aplica al soci i la proposta queda només amb l'estat
    const biel = DA.socis.find(s => s.id === 'sobiel2');
    Object.assign(biel, { telefon: pd.telefon, correu: pd.correu, salut: pd.salut, talla: pd.talla });
    DA.resp['pd:sobiel2:dades'] = { estat: 'acceptat', quan: Date.now() };
    await A.m.sincronitza();
    await X.sincSoci(FB);
    ok(FB.resp['pd:sobiel2:dades'].estat === 'acceptat' && !FB.resp['pd:sobiel2:dades'].telefon, 'el soci veu que s\'ha acceptat (la proposta ja no hi és)');
    ok(!JSON.stringify(FB.pb).includes('biel.nou@') && !JSON.stringify(FB.pb).includes('vespes'), 'ni el correu ni la salut no surten al públic (pb)');
  }

  // ---------------------------------------------------------------- 1.3.0 (servidor v5): canvi de claus quan algú surt de la junta
  {
    const idJ = await X.desaUsuari(SA, { login: 'jordi', nom: 'Jordi', rol: 'junta', contrasenya: 'jordi-junta-2026' });
    await X.desaUsuari(SA, { login: 'laia', nom: 'Laia', rol: 'capita', contrasenya: 'laia-capita-2026' });
    const SJ = await X.entra(URL0, 'jordi', 'jordi-junta-2026'), DJ = buit(), J = aparell(SJ, DJ);
    const SL = await X.entra(URL0, 'laia', 'laia-capita-2026'), DL = buit(), Lp = aparell(SL, DL);
    await J.m.sincronitza(); await Lp.m.sincronitza(); await A.m.sincronitza(); await B.m.sincronitza();
    const vellJ = { ...SJ.claus }, vellA = { ...SA.claus };
    ok(vellJ.club === SA.claus.club && vellJ.tre === SA.claus.tre, 'en Jordi (junta) té les claus del club');
    const accVell = await X.creaAcces(SA, 'soanna1');
    const FV = X.llegeixEnllacSoci(X.enllacSoci('', URL0, accVell));
    await X.sincSoci(FV);
    ok(FV.pb && FV.pb.nom, 'l\'enllaç d\'abans funciona');
    await X.esborraUsuari(SA, idJ);
    await falla(() => X.renovaClaus(SB), 'nomes-admin', 'només l\'administrador pot canviar les claus');
    const abans = copia(DA);
    const idCvell = (await X.fesCopia(SA)).id;
    // 1r intent: la connexió es talla a mig preparar
    const fetchReal = globalThis.fetch;
    let preparats = 0;
    const comptaFiles = ini => { try { return JSON.parse(ini.body).dades.length; } catch (e) { return 0; } };
    globalThis.fetch = (u, ini) => {
      if (String(u).endsWith('/rotacio/dades')) preparats += comptaFiles(ini);
      if (String(u).endsWith('/rotacio/acaba')) return Promise.reject(new TypeError('Failed to fetch'));
      return fetchReal(u, ini);
    };
    let e1 = null;
    try { await X.renovaClaus(SA); } catch (e) { e1 = e; } finally { globalThis.fetch = fetchReal; }
    ok(e1 && e1.codi === 'xarxa' && SA.rotant && SA.rotant.id, 'connexió tallada a mig canvi de claus');
    ok(SA.claus.club === vellA.club && (await X.rotacioPendent(SA)).id === SA.rotant.id, 'el club continua amb les claus d\'abans; el canvi queda a mig fer');
    await X.sincSoci(FV);
    DL.avisos.push({ id: 'avrot01', data: 9, text: 'Escrit mentre es canviaven les claus' });
    await Lp.m.sincronitza(); await A.m.sincronitza();
    ok(DA.avisos.some(a => a.id === 'avrot01'), 'mentrestant tot funciona com sempre');
    // 2n intent (es reprèn): just abans d'acabar, algú escriu una cosa nova i un soci respon
    const idRot = SA.rotant.id;
    let cops = 0, preparats2 = 0;
    globalThis.fetch = async (u, ini) => {
      if (String(u).endsWith('/rotacio/dades')) preparats2 += comptaFiles(ini);
      if (String(u).endsWith('/rotacio/acaba') && !cops++) {
        DL.avisos.push({ id: 'avrot02', data: 10, text: 'Just abans d\'acabar' }); await Lp.m.sincronitza();
        await X.respon(FV, 'rs', 'srdis01', { va: 'gra1' });
      }
      return fetchReal(u, ini);
    };
    let res;
    try { res = await X.renovaClaus(SA, { progres: () => {} }); } finally { globalThis.fetch = fetchReal; }
    ok(res && res.gen === 1 && cops >= 2 && !SA.rotant, 'es reprèn i s\'acaba (amb el que s\'ha escrit mentrestant: ' + cops + ' intents)');
    ok(preparats > 20 && preparats2 > 0 && preparats2 <= 8, 'en reprendre, només es tornen a preparar les files que han canviat (' + preparats + ' i després ' + preparats2 + ')');
    ok(idRot && SA.claus.club !== vellA.club && SA.claus.tre !== vellA.tre && SA.claus.pub !== vellA.pub, 'claus noves (CK, TK i PK)');
    ok(res.socis.includes('sobiel2') && res.socis.includes('soanna1'), 'sap quins socis tenien enllaç (' + res.socis.join(', ') + ')');
    await A.m.sincronitza();
    const DAx = copia(DA);
    for (const k of ['avisos', 'resp']) { delete DAx[k]; delete abans[k]; }
    ok(igual(DAx, abans) && DA.avisos.some(a => a.id === 'avrot02') && DA.resp['rs:soanna1:srdis01'] && DA.resp['rs:soanna1:srdis01'].va === 'gra1', 'l\'administrador no perd res (ni el que s\'ha escrit durant el canvi)');
    ok((await A.m.sincronitza()).pujats === 0, 'i no torna a pujar res');
    // l'exjunta: fora, i les claus que sabia ja no obren res
    await falla(() => J.m.sincronitza(), 'usuari-esborrat', 'en Jordi ja no pot entrar');
    const cru = await X.peticio(URL0, '/sinc?des=0', { sessio: SA.sessio });
    const fila = c => cru.dades.find(f => f.c === c);
    let llegeix = 0;
    for (const [c, k] of [['club', vellJ.club], ['sp:soanna1', vellJ.tre], ['sr:srdis01', vellJ.club], ['pb', vellJ.pub], ['rs:soanna1:srdis01', vellJ.pub]]) {
      try { await X.desxifra(k, fila(c).d); llegeix++; } catch (e) { /* bé */ }
    }
    ok(llegeix === 0, 'l\'exjunta no desxifra cap dada nova amb les claus d\'abans');
    ok(JSON.parse(await X.desxifra(SA.claus.club, fila('club').d)).club.nom === DA.club.nom, 'amb les noves, sí');
    ok(!cru.claus.some(k => k.u === idJ || k.n === 'uk:' + idJ), 'cap clau per a en Jordi');
    // un capità actiu rep les claus noves sol i continua (també amb un canvi fet aquí sense pujar)
    DL.avisos.push({ id: 'avrot03', data: 11, text: 'Fet abans de saber que hi havia claus noves' });
    const avant = SL.gen;
    await Lp.m.sincronitza();
    ok(avant === 0 && SL.gen === 1 && SL.claus.club === SA.claus.club && !SL.claus.tre, 'el capità rep la clau nova (i no la de tresoreria)');
    await A.m.sincronitza();
    ok(DA.avisos.some(a => a.id === 'avrot03') && DL.sortides.length === DA.sortides.length, 'i el que havia fet arriba a la junta, xifrat amb les noves');
    await B.m.sincronitza();
    ok(SB.gen === 1 && SB.claus.club === SA.claus.club, 'l\'altre capità també');
    // un aparell amb les claus d'abans no pot escriure
    await falla(() => X.peticio(URL0, '/sinc', { sessio: SA.sessio, cos: { dades: [{ c: 'av:avrot09', a: 'act', d: 'x.y' }] } }), 'claus-noves', 'sense la generació nova no s\'escriu res');
    await falla(() => X.peticio(URL0, '/accessos', { sessio: SA.sessio, cos: { id: 'acvell01', soci: 'soanna1', testimoni: X.testimoni(), gen: 0 } }), 'claus-noves', 'ni es fan enllaços amb la clau d\'abans');
    // els enllaços: els d'abans ja no serveixen; els nous, sí
    await falla(() => X.sincSoci(FV), 'acces-retirat', 'l\'enllaç d\'abans ja no serveix');
    await falla(() => X.sincSoci(FB), 'acces-retirat', 'cap enllaç d\'abans');
    ok((await X.accessos(SA)).length === 0, 'els accessos d\'abans s\'han retirat');
    const accNou = await X.creaAcces(SA, 'soanna1');
    const FN = X.llegeixEnllacSoci(X.enllacSoci('', URL0, accNou));
    await X.sincSoci(FN);
    ok(FN.k === SA.claus.pub && FN.k !== vellA.pub && igual(FN.pb, pub(DA)) && FN.resp['rs:soanna1:srdis01'], 'l\'enllaç nou funciona (amb la clau nova)');
    await X.respon(FN, 'rs', 'srdiu01', { va: 'gra1' });
    await A.m.sincronitza();
    ok(DA.resp['rs:soanna1:srdiu01'] && DA.resp['rs:soanna1:srdiu01'].va === 'gra1', 'i la junta llegeix la resposta nova');
    // còpies: les d'abans van amb les claus velles
    await falla(() => X.restauraCopia(SA, { id: idCvell }), 'copia-claus-velles', 'una còpia d\'abans del canvi no es pot restaurar');
    const copNova = (await X.copies(SA))[0];
    ok(copNova && copNova.id > idCvell, 'en acabar, el servidor fa una còpia nova');
    // un administrador nou després del canvi té les claus noves
    await X.desaUsuari(SA, { login: 'nova', nom: 'Nova', rol: 'junta', contrasenya: 'nova-junta-2026' });
    const SN = await X.entra(URL0, 'nova', 'nova-junta-2026'), DN = buit(), N = aparell(SN, DN);
    await N.m.sincronitza();
    ok(SN.claus.club === SA.claus.club && SN.claus.tre === SA.claus.tre && DN.socis.length === DA.socis.length && DN.comptes.length === DA.comptes.length, 'un usuari nou de la junta rep les claus noves i tot el club');
    // un segon canvi (generació 2) també funciona
    const r2 = await X.renovaClaus(SA);
    await Lp.m.sincronitza(); await N.m.sincronitza(); await A.m.sincronitza();
    ok(r2.gen === 2 && SL.gen === 2 && SN.claus.club === SA.claus.club && (await A.m.sincronitza()).pujats === 0 && (await N.m.sincronitza()).pujats === 0, 'un segon canvi de claus (generació 2)');
  }
} catch (e) {
  mal++; console.log('FALLA (excepció):', e.codi || '', e.stack || e);
} finally { tanca(); }
console.log(mal ? `\n${mal} de ${fetes} proves fallades` : `\nTot correcte (${fetes} proves)`);
process.exit(mal ? 1 : 0);
