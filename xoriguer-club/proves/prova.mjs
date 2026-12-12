// Proves de la lògica de Xoriguer Club (js/club.js). Ús: node proves/prova.mjs
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const XC = require('../js/club.js');
let fallades = 0, fetes = 0;
const ok = (c, m) => { fetes++; if (!c) { fallades++; console.log('  FALLA:', m); } };
const prop = (a, b, tol, m) => ok(Math.abs(a - b) <= tol, m + ` (${a} vs ${b})`);

// distància: 1° de latitud ≈ 111,2 km
prop(XC.distancia([41, 2], [42, 2]) / 1000, 111.19, 0.05, 'distància d\'1 grau');

// GPX amb pujada de 300 m i soroll que no ha de comptar
const punts = [];
for (let i = 0; i <= 300; i++) punts.push([41.9 + i * 0.0005, 2.25, 400 + Math.min(i, 150) * 2 + (i % 2 ? 1.5 : -1.5)]);
const gpx = '<?xml version="1.0"?><gpx><trk><name>Prova &amp; port</name><trkseg>' + punts.map(p => `<trkpt lat="${p[0]}" lon="${p[1]}"><ele>${p[2]}</ele></trkpt>`).join('') + '</trkseg></trk></gpx>';
const r = XC.llegeixRuta(gpx);
ok(r.punts.length === 301, 'llegeix tots els punts del GPX');
const res = XC.resumRuta(r.punts);
prop(res.km, 16.68, 0.1, 'km del GPX');
prop(res.desn, 300, 8, 'desnivell sense soroll');
const port = XC.portMesDur(r.punts, res.dist);
ok(port && port.m >= 290 && port.pct > 3, 'troba el port');

// TCX
const tcx = '<TrainingCenterDatabase><Activities><Activity><Id>2026-12-12</Id><Lap><Track>' +
  [[41.9, 2.2, 100], [41.91, 2.2, 150], [41.92, 2.2, 120]].map(p => `<Trackpoint><Position><LatitudeDegrees>${p[0]}</LatitudeDegrees><LongitudeDegrees>${p[1]}</LongitudeDegrees></Position><AltitudeMeters>${p[2]}</AltitudeMeters></Trackpoint>`).join('') +
  '</Track></Lap></Activity></Activities></TrainingCenterDatabase>';
const t = XC.llegeixRuta(tcx);
ok(t.punts.length === 3 && t.punts[1][2] === 150, 'llegeix TCX');
// ruta planificada (rtept) i fitxer dolent
ok(XC.llegeixRuta('<gpx><rte><rtept lat="1" lon="2"/><rtept lat="1.1" lon="2"/></rte></gpx>').punts.length === 2, 'llegeix rtept');
let peta = false; try { XC.llegeixRuta('hola'); } catch (e) { peta = true; } ok(peta, 'rebutja fitxers que no són rutes');

// simplificar
const s = XC.simplifica(r.punts, 50, 10);
ok(s.length <= 52 && s[0][0] === r.punts[0][0], 'simplifica i conserva l\'inici');

// dificultat i temps
ok(XC.dificultat(50, 300).nom === 'Fàcil' && XC.dificultat(100, 1200).nom === 'Dura' && XC.dificultat(160, 3000).nom === 'Molt dura', 'dificultat');
prop(XC.tempsPrevist(81, 1000, 27), 3.66, 0.01, 'temps previst');
ok(XC.tempsPrevist(0, 0, 27) === null, 'sense km no hi ha temps');

// llicències i quotes
const avui = new Date(2026, 11, 12);
ok(XC.estatLlicencia({ llicencia: { caduca: '2026-12-01' } }, avui) === 'caducada', 'llicència caducada');
ok(XC.estatLlicencia({ llicencia: { caduca: '2026-12-31' } }, avui) === 'aviat', 'llicència a punt de caducar');
ok(XC.estatLlicencia({ llicencia: { caduca: '2027-06-01' } }, avui) === 'ok', 'llicència vàlida');
ok(XC.estatLlicencia({}, avui) === 'cap', 'sense llicència');
ok(XC.quotaPagada({ quotes: { 2026: true } }, '2026') && !XC.quotaPagada({ quotes: {} }, '2026'), 'quota');

// estadístiques
const D = { socis: [{ id: 'a' }, { id: 'b' }], sortides: [
  { dia: '2026-12-05', grups: [{ id: 'g1', km: 80, desn: 900 }, { id: 'g2', km: 60, desn: 500 }], assistencia: { a: 'g1', b: 'g2' } },
  { dia: '2026-12-08', estat: 'anullada', grups: [{ id: 'g1', km: 99 }], assistencia: { a: 'g1' } },
  { dia: '2027-01-02', grups: [{ id: 'g1', km: 99 }], assistencia: { a: 'g1' } }] };
const E = XC.estadistiques(D, '2026', avui);
ok(E.fetes === 1 && E.kmClub === 140 && E.ranquing[0].id === 'a' && E.per.b.km === 60 && E.per.a.desn === 900, 'estadístiques (no compta anul·lades ni futures)');
ok(XC.kmDelMes(D, 2026, 12) === 140, 'km del mes');

// .ics: línies de 75 octets com a molt i caràcters escapats
const ics = XC.ics('Club', [{ id: 'x', dia: '2026-12-19', hora: '08:00', titol: 'Sortida; amb, comes i un títol prou llarg per haver de plegar la línia', lloc: 'Plaça', desc: 'a\nb' }]);
ok(ics.split('\r\n').every(l => new TextEncoder().encode(l).length <= 75), 'línies .ics ≤ 75 octets');
ok(ics.includes('DTSTART:20261219T080000') && ics.includes('\;') && ics.includes('\\,'), 'data i escapats del .ics');

// CSV: separador «;», cometes i fórmules neutralitzades
const csv = XC.csv([['nom', 'tel'], ['=HYPERLINK("x")', 'a;b']]);
ok(csv.includes("\"'=HYPERLINK(\"\"x\"\")\"") || csv.includes("'=HYPERLINK"), 'neutralitza fórmules al CSV');
const llegit = XC.llegeixCsv(csv);
ok(llegit.length === 2 && llegit[1][1] === 'a;b', 'llegeix el CSV que escriu');
ok(XC.llegeixCsv('nom,tel\nAnna,"6,0"\n')[1][1] === '6,0', 'CSV amb comes');

// GPX d'exportació escapat
ok(XC.gpx('A & <B>', [[1, 2, 3]]).includes('A &amp; &lt;B&gt;'), 'GPX escapa el nom');

// temps (Open-Meteo)
const h = { time: ['2026-12-19T08:00', '2026-12-19T09:00', '2026-12-19T10:00'], temperature_2m: [3, 5, 8], precipitation_probability: [10, 70, 20],
  wind_speed_10m: [10, 12, 14], wind_gusts_10m: [20, 50, 30], wind_direction_10m: [225, 230, 240], weather_code: [3, 61, 3] };
const tm = XC.tempsALHora(h, '2026-12-19', '08:15');
ok(tm && tm.temp === 3 && tm.tempMax === 8 && tm.pluja === 70 && tm.ratxa === 50, 'temps de les hores de la sortida');
ok(XC.puntCardinal(225) === 'SO' && XC.puntCardinal(359) === 'N', 'punts cardinals');
ok(XC.avisosTemps(tm).length === 3, 'avisos de pluja, vent i gel');
ok(XC.cel(0)[1] === 'Serè' && XC.cel(95)[0] === 'tempesta', 'codis del temps');

// enllaç compartit (anada i tornada)
const o = { v: 1, s: { t: 'Volta', d: '2026-12-19', g: [{ n: 'Grup A', km: 80 }] } };
ok(JSON.stringify(await XC.descodifica('#s=' + await XC.codifica(o))) === JSON.stringify(o), 'enllaç compartit');

// B9: un enllaç que s'infla massa, o massa llarg, no es descodifica; l'identificador d'un .ics no pot portar salts de línia
{
  const gran = { v: 1, s: { t: 'x'.repeat(5e6) } };
  let peta = false; try { await XC.descodifica('#s=' + await XC.codifica(gran)); } catch (e) { peta = e.message === 'massa-gran'; }
  ok(peta, 'enllaç compartit que s\'infla més de 4 MB: no (B9)');
  peta = false; try { await XC.descodifica('#s=p' + 'A'.repeat(300000)); } catch (e) { peta = e.message === 'massa-gran'; }
  ok(peta, 'enllaç compartit massa llarg: no (B9)');
  const cal = XC.ics('Club', [{ id: 'x\r\nATTENDEE:mailto:a@b.c', dia: '2026-12-19', hora: '08:00', titol: 'Volta' }]);
  ok(!/ATTENDEE/.test(cal) && /UID:x[a-z0-9]+@/.test(cal), 'UID de l\'.ics sense salts de línia (B9)');
  ok(/UID:sr01abcd@/.test(XC.ics('Club', [{ id: 'sr01abcd', dia: '2026-12-19', hora: '08:00', titol: 'Volta' }])), 'UID normal com abans');
}

// A1: respostes dels socis amb «__proto__» i valors estranys (vistaPublica / apuntatsDe / vots)
{
  const resp = { 'rs:soanna1:srdis01': { va: '__proto__', quan: 1 }, 'rs:sobiel2:srdis01': { va: 'gra1', quan: 2 }, 'rs:soxxxx3:srdis01': { va: 'constructor', quan: 3 },
    'rs:__proto__:srdis01': { va: 'gra1' }, 'vt:soanna1:enq00001': { op: '__proto__' }, 'vt:sobiel2:enq00001': { op: 1 }, 'vt:soxxxx3:enq00001': { op: 7 }, 'vt:soyyyy4:enq00001': { op: 0.5 } };
  const s = { id: 'srdis01', apuntats: { soclub1: 'grb2' }, grups: [{ id: 'gra1' }, { id: 'grb2' }] };
  let ap, pg, err = null;
  try { ap = XC.apuntats(s, resp, ['gra1', 'grb2']); pg = XC.perGrup(ap, id => ({ soanna1: 'Anna', sobiel2: 'Biel', soclub1: 'Clara', soxxxx3: 'X' })[id] || ''); } catch (e) { err = e; }
  ok(!err, 'apuntats i perGrup no llancen amb va = «__proto__» (A1)');
  ok(ap && Object.keys(ap).sort().join() === 'sobiel2,soclub1' && ap.sobiel2 === 'gra1', 'només compten els grups que existeixen (A1)');
  ok(pg && JSON.stringify(pg) === JSON.stringify({ grb2: ['Clara'], gra1: ['Biel'] }) || JSON.stringify(pg) === JSON.stringify({ gra1: ['Biel'], grb2: ['Clara'] }), 'perGrup: noms per grup (A1)');
  ok(JSON.parse(JSON.stringify(pg)).__proto__ === Object.prototype && Object.getPrototypeOf(pg) === null, 'sense prototip: «__proto__» no fa res (A1)');
  // el que fa vistaPublica per a cada sortida (apuntatsDe + perGrup) amb el bucle d'abans hauria petat:
  const vella = () => { const r0 = {}; for (const [k, v] of Object.entries(resp)) { if (!k.startsWith('rs:') || !k.endsWith(':srdis01') || !v) continue; if (v.va) r0[k.split(':')[1]] = v.va; } const o = {}; for (const [sid, g] of Object.entries(r0)) (o[g] = o[g] || []).push(sid); return o; };
  let petavaAbans = false; try { vella(); } catch (e) { petavaAbans = true; }
  ok(petavaAbans, 'el codi d\'abans sí que petava (prova vàlida)');
  const e = { id: 'enq00001', opcions: ['A', 'B'] };
  const v = XC.vots(e, resp, { soclub1: 0, sobolet: '1', __proto__x: 1 });
  ok(Object.keys(v).sort().join() === 'sobiel2,soclub1' && v.sobiel2 === 1, 'vots: només opcions enteres que existeixen (A1)');
  const D = { club: {}, resp, enquestes: [e] };
  const R = XC.resultats(D, e);
  ok(R.total === 1 && R.n.join() === '0,1', 'resultat amb vots estranys');
  // M1: els vots a mà d'abans (e.manual) només compten fins que la junta els passa a D.club.vm
  const e2 = { id: 'enq00002', opcions: ['A', 'B'], manual: { soanna1: 0 } };
  ok(XC.resultats({ club: {}, resp: {} }, e2).total === 1, 'vots a mà d\'abans (e.manual): es llegeixen (M1)');
  ok(XC.resultats({ club: { vmFet: true, vm: { enq00002: { sobiel2: 1 } } }, resp: {} }, e2).v.sobiel2 === 1 && XC.resultats({ club: { vmFet: true }, resp: {} }, e2).total === 0, 'passats a D.club.vm, e.manual ja no compta (M1)');
  // B2: enquesta tancada: el resultat congelat, els vots que arribin després no compten
  const Dt = { club: { tancades: { enq00001: { v: { sobiel2: 1 }, quan: 1 } } }, resp: { ...resp, 'vt:sozzzz5:enq00001': { op: 0 } } };
  const Rt = XC.resultats(Dt, e);
  ok(Rt.congelat && Rt.total === 1 && Rt.n.join() === '0,1', 'enquesta tancada: resultat congelat (B2)');
}

// 1.2.0: dificultat i temps per modalitat
ok(XC.dificultat(70, 500).nom === 'Mitjana' && XC.dificultat(70, 500, 'btt').nom === 'Dura' && XC.dificultat(70, 500, 'carretera').punts === 90, 'dificultat per modalitat (BTT més dura)');
ok(XC.dificultat(60, 400, 'gravel').punts === Math.round(60 * 1.3 + 16), 'factor del gravel');
prop(XC.tempsPrevist(40, 0, 20, 'btt'), 3.2, 0.001, 'temps previst en BTT (1,6 per km)');
prop(XC.tempsPrevist(81, 1000, 27, 'carretera'), XC.tempsPrevist(81, 1000, 27), 0.0001, 'carretera = com abans');
ok(XC.tempsPrevist(40, 0, 20, 'desconeguda') === 2, 'modalitat desconeguda: factor 1');
// ningú torna sol / reagrupaments: de cada grup; les sortides d'abans, el valor de la sortida
ok(XC.normaGrup({ noDeixar: false }, { id: 'a' }, { noDeixar: true }, 'noDeixar') === false, 'sortida d\'abans: el seu valor per a tots els grups');
ok(XC.normaGrup({}, { id: 'a' }, { noDeixar: false }, 'noDeixar') === false && XC.normaGrup({}, { id: 'a', noDeixar: true }, { noDeixar: false }, 'noDeixar') === true, 'per grup');
ok(XC.normaGrup({}, null, null, 'reagrupa') === true, 'per defecte sí');

// temporada amb mes d'inici
ok(XC.temporadaDe('2026-12-12') === '2026' && XC.temporadaDe('2026-12-12', 9) === '2026' && XC.temporadaDe('2027-03-01', 9) === '2026' && XC.temporadaDe('2027-09-01', 9) === '2027', 'temporada amb el mes d\'inici');
ok(XC.nomTemporada('2026', 9) === '2026-27' && XC.nomTemporada('2026', 1) === '2026' && XC.nomTemporada('2099', 9) === '2099-00', 'nom de la temporada');
ok(JSON.stringify(XC.limitsTemporada('2026', 9)) === JSON.stringify({ ini: '2026-09-01', fi: '2027-08-31' }) && XC.limitsTemporada('2026').fi === '2026-12-31', 'límits de la temporada');
{
  const Ds = { socis: [{ id: 'a' }], sortides: [{ dia: '2026-08-30', grups: [{ id: 'g', km: 50 }], assistencia: { a: 'g' } }, { dia: '2026-09-06', grups: [{ id: 'g', km: 70 }], assistencia: { a: 'g' } }] };
  ok(XC.estadistiques(Ds, '2026', new Date(2026, 11, 1), 9).kmClub === 70 && XC.estadistiques(Ds, '2025', new Date(2026, 11, 1), 9).kmClub === 50 && XC.estadistiques(Ds, '2026', new Date(2026, 11, 1)).kmClub === 120, 'classificació per temporada de setembre');
  ok(XC.quotaPagada({ quotes: { 2026: { import: 40, data: '2026-01-10', metode: 'bizum' } } }, '2026') && XC.dadesQuota({ quotes: { 2026: true } }, '2026').import === null && XC.dadesQuota({ quotes: { 2026: { import: '40' } } }, '2026').import === 40, 'quota nova {import, data, metode} i la d\'abans (true)');
  ok(!XC.quotaVencuda({ id: 'a', quotes: {} }, '2026', new Date(2026, 1, 15), 1, 60) && XC.quotaVencuda({ id: 'a', quotes: {} }, '2026', new Date(2026, 2, 5), 1, 60), 'quota pendent: avisa passats els dies de gràcia');
  ok(!XC.quotaVencuda({ id: 'a', quotes: {}, alta: '2026-11-20' }, '2026', new Date(2026, 11, 12), 1, 60), 'dies de gràcia des de l\'alta');
}

// llicències
ok(XC.tipusLlicencia({ llicencia: { federacio: 'FCC' } }) === 'fcc' && XC.tipusLlicencia({ llicencia: { tipus: 'targeta' } }) === 'targeta' && XC.tipusLlicencia({}) === '', 'tipus de llicència (també les d\'abans)');
ok(!XC.necessitaLlicencia({ tipus: 'collaborador' }) && !XC.necessitaLlicencia({ llicencia: { tipus: 'cap' } }) && XC.necessitaLlicencia({ tipus: 'ciclista' }), 'qui necessita llicència');
ok(XC.cobertura({ llicencia: { tipus: 'fcc', caduca: '2026-12-31' } }, '2026-12-19') === 'ok' && XC.cobertura({ llicencia: { tipus: 'fcc', caduca: '2026-12-01' } }, '2026-12-19') === 'no'
  && XC.cobertura({ llicencia: { tipus: 'targeta', caduca: '2027-01-01' } }, '2026-12-19') === 'targeta' && XC.cobertura({}, '2026-12-19') === 'no', 'cobertura el dia de la sortida');
{
  const Dr = { socis: [{ id: 'a', llicencia: { caduca: '2027-12-31' } }, { id: 'b', llicencia: { caduca: '2026-12-31' } }, { id: 'c', tipus: 'collaborador' }, { id: 'd', actiu: false }] };
  const R = XC.renovacions(Dr, new Date(2026, 11, 12));
  ok(R.temporada === '2027' && R.fetes.map(s => s.id).join() === 'a' && R.pendents.map(s => s.id).join() === 'b' && R.finestra, 'renovacions (desembre: la temporada que ve)');
  ok(XC.renovacions(Dr, new Date(2026, 5, 1)).temporada === '2026' && !XC.renovacions(Dr, new Date(2026, 5, 1)).finestra, 'renovacions a l\'estiu');
}

// edat i menors
ok(XC.edat('2012-12-13', new Date(2026, 11, 12)) === 13 && XC.edat('2012-12-12', new Date(2026, 11, 12)) === 14 && XC.edat('', new Date()) === null, 'edat');
ok(XC.esMenor({ naixement: '2010-01-01' }, new Date(2026, 11, 12)) && !XC.esMenor({ naixement: '2000-01-01' }, new Date(2026, 11, 12)) && !XC.esMenor({}, new Date()), 'menor d\'edat');
ok(XC.menor14({ naixement: '2013-01-01' }, new Date(2026, 11, 12)) && !XC.menor14({ naixement: '2012-01-01' }, new Date(2026, 11, 12)), 'menor de 14 (consentiments del tutor)');

// consentiments: el més recent mana (el del club o el del soci des del seu enllaç)
{
  const so = { id: 'soanna1', consent: { salut: { si: true, quan: 10 }, ranq: { si: true, quan: 10 } } };
  const C = XC.consentiments(so, { 'cs:soanna1:2026': { info: true, salut: false, fotos: true, ranq: true, quan: 20 }, 'cs:sobiel2:2026': { salut: true, quan: 30 } });
  ok(C.info.si && !C.salut.si && C.fotos.si && C.ranq.si && C.salut.via === 'soci', 'consentiments: el soci en retira un');
  ok(XC.consent(so, {}, 'salut') && !XC.consent(so, {}, 'fotos') && !XC.consent({ id: 'x' }, null, 'ranq'), 'consentiments del club, i per defecte no');
  ok(!XC.consentiments(so, { 'cs:soanna1:2026': { salut: 'si', quan: 99 } }).salut.si === false, 'valors estranys no compten');
}

// assegurances i terminis d'accident
{
  const P = [{ id: 'p1', nom: 'FCC', llicencies: ['fcc', 'fcc-comp'], dies: 7 }, { id: 'p2', nom: 'RFEC', llicencies: ['rfec'], dies: 5 }];
  ok(XC.polissaDe(P, 'rfec').id === 'p2' && XC.polissaDe(P, 'targeta') === null && XC.polissaDe([{ id: 'u' }], 'fcc').id === 'u', 'pòlissa del tipus de llicència');
  ok(XC.diesPerComunicar('2026-12-10', 7, new Date(2026, 11, 12)) === 5 && XC.diesPerComunicar('2026-12-01', 7, new Date(2026, 11, 12)) === -4 && XC.diesPerComunicar('2026-12-12', 0, new Date(2026, 11, 12)) === 7, 'dies per comunicar un accident');
}

// convidats i sortides de prova
{
  const conv = (nom, tel, vingut) => ({ id: 'c' + nom, nom, tel, cobertura: 'dia', vingut });
  const Dc = { sortides: [
    { id: 's1', dia: '2026-11-01', convidats: [conv('Pau', '600 111 222', true)] },
    { id: 's2', dia: '2026-11-08', convidats: [conv('Pau', '600111222', false), conv('Rita', '', true)] },
    { id: 's3', dia: '2026-11-15', convidats: [conv('Pau Mas', '+34 600 111 222', true)] },
    { id: 's4', dia: '2026-12-19', convidats: [conv('Pau', '600111222')] },
    { id: 's5', dia: '2026-11-22', estat: 'anullada', convidats: [conv('Pau', '600111222', true)] },
    { id: 's6', dia: '2025-11-22', convidats: [conv('Pau', '600111222', true)] }] };
  const Rg = XC.registreConvidats(Dc, '2026', 1, new Date(2026, 11, 12), 3);
  const pau = Rg.find(x => x.clau === 't600111222');
  ok(pau && pau.sortides === 3 && pau.alLimit && !pau.passat && pau.nom === 'Pau', 'convidat: compta les sortides de la temporada pel telèfon (no les anul·lades ni on no va venir)');
  ok(Rg.find(x => x.nom === 'Rita').sortides === 1 && !Rg.find(x => x.nom === 'Rita').alLimit, 'convidat sense telèfon, pel nom');
  ok(XC.sortidesConvidat(Dc, { nom: 'Pau', tel: '600111222' }, '2026', 1, new Date(2026, 11, 12), 's4') === 2, 'sortides de prova sense comptar-ne una');
  ok(XC.registreConvidats(Dc, '2026', 1, new Date(2026, 11, 12), 2).find(x => x.clau === 't600111222').passat, 'límit configurable');
  const cs = XC.convidatsSocis({ id: 'sr01' }, { 'rs:soanna1:sr01': { va: 'a', conv: 2, cn: 'Joan' }, 'rs:sobiel2:sr01': { va: 'a', conv: '9' }, 'rs:soxxxx3:sr01': { va: false, conv: 1 }, 'rs:soyyyy4:sr01': { va: 'b', conv: 99 } });
  ok(cs.length === 2 && cs[0].n === 2 && cs[0].nom === 'Joan' && cs[1].n === 5, 'convidats que diuen els socis (només nombres enters, com a molt 5)');
}

// ---- 1.3.0: vent sobre el recorregut (club.js)
{
  // anada cap al nord 40 km i tornada cap al sud, 1 km més a l'est (circular)
  const p = [];
  for (let i = 0; i <= 200; i++) p.push([41.5 + i * 0.0018, 2.0, 300 + i * 4]);
  for (let i = 0; i <= 200; i++) p.push([41.5 + 0.36 - i * 0.0018, 2.012, 1100 - i * 4]);
  const hores = (dia, dir, vel, temp) => {
    const time = [], v = [], d = [], g = [], t = [];
    for (let k = 0; k < 48; k++) { const dd = new Date(XC.dataDe(dia).getTime() + k * 3600e3); time.push(XC.diaISO(dd) + 'T' + String(dd.getHours()).padStart(2, '0') + ':00'); v.push(vel); d.push(dir); g.push(vel + 15); t.push(temp - (k % 3)); }
    return { time, wind_speed_10m: v, wind_direction_10m: d, wind_gusts_10m: g, temperature_2m: t };
  };
  const dia = '2026-12-19', zones = XC.zonesVent(p, 6);
  ok(zones.length >= 2 && zones[zones.length - 1].cim && zones[zones.length - 1].ele === 1100, 'vent: zones i punt més alt');
  ok(zones.filter(z => !z.cim).length <= 6, 'vent: com a molt 6 zones');
  const url = XC.urlVent(zones, dia);
  ok(url.includes('start_date=2026-12-19') && url.includes('&elevation=') && url.split('latitude=')[1].split('&')[0].split(',').length === zones.length, 'vent: una sola petició amb totes les zones');
  ok(Math.abs(XC.rumb([41, 2], [42, 2])) < 0.5 && Math.abs(XC.rumb([42, 2], [41, 2]) - 180) < 0.5 && Math.abs(XC.rumb([41, 2], [41, 3]) - 90) < 1, 'vent: rumb');
  const inici = XC.dataDe(dia, '08:00').getTime();
  // vent del nord (ve del nord): de cara a l'anada, d'esquena a la tornada
  const nord = XC.analitzaVent(p, { inici, kmh: 25, zones, prev: zones.map(() => hores(dia, 0, 20, 6)) });
  ok(nord && nord.resum.cara1 > 15 && nord.resum.cara2 < -15 && nord.resum.tipus === 'cara-anada' && !nord.revers, 'vent: de cara a l\'anada (vent del nord)');
  // vent del sud: tornada de cara -> proposa fer-la al revés
  const sud = XC.analitzaVent(p, { inici, kmh: 25, zones, prev: zones.map(() => hores(dia, 180, 25, 6)) });
  ok(sud.resum.tipus === 'cara-tornada' && sud.resum.tram && sud.resum.tram.d0 >= 35 && sud.resum.tram.v >= 20, 'vent: tornada de cara entre els km ' + (sud.resum.tram || {}).d0 + ' i ' + (sud.resum.tram || {}).d1);
  ok(!sud.revers, 'vent: anar i tornar pel mateix lloc: al revés és igual');
  // volta quadrada N, E, S, O amb vent de ponent: acaba de cara (O); al revés, l'últim tram és lateral (S)
  const q = [], seg = (a, b, n) => { for (let i = 0; i < n; i++) q.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, 300]); };
  const A = [41.5, 2.0], B = [41.77, 2.0], C = [41.77, 2.362], Dq = [41.5, 2.362];
  seg(A, B, 100); seg(B, C, 100); seg(C, Dq, 100); seg(Dq, A, 100); q.push([...A, 300]);
  const zq = XC.zonesVent(q, 6), ponent = XC.analitzaVent(q, { inici, kmh: 25, zones: zq, prev: zq.map(() => hores(dia, 270, 25, 12)) });
  ok(ponent.revers && ponent.resum.cara3 > 15 && ponent.revers.cara3 < 10 && Math.abs(ponent.resum.cara2 - XC.analitzaVent([...q].reverse(), { inici, kmh: 25, zones: zq, prev: zq.map(() => hores(dia, 270, 25, 12)) }).resum.cara2) < 2, 'vent: proposa fer la volta al revés (' + ponent.resum.cara3 + ' -> ' + (ponent.revers || {}).cara3 + ')');
  ok(sud.cim && sud.cim.ele === 1100 && sud.cim.d >= 39 && sud.cim.d <= 42 && sud.roba === 'hivern', 'vent: temperatura al punt més alt i consell de roba');
  ok(XC.consellRoba(14) === 'armilla' && XC.consellRoba(9) === 'manguitos' && XC.consellRoba(22) === '' && XC.consellRoba(null) === '', 'vent: consell de roba');
  // vent lateral (de l'est) fluix
  const fl = XC.analitzaVent(p, { inici, kmh: 25, zones, prev: zones.map(() => hores(dia, 90, 5, 15)) });
  ok(fl.resum.tipus === 'fluix', 'vent: fluix');
  // sense previsió per a aquella hora
  ok(XC.analitzaVent(p, { inici: XC.dataDe('2027-01-30', '08:00').getTime(), kmh: 25, zones, prev: zones.map(() => hores(dia, 0, 20, 6)) }) === null, 'vent: sense previsió no diu res');
  // les hores: un grup lent passa més tard pel punt més alt
  const lent = XC.analitzaVent(p, { inici, kmh: 15, zones, prev: zones.map(() => hores(dia, 0, 20, 6)) });
  ok(lent.cim.ms - inici > sud.cim.ms - inici, 'vent: hora de pas segons la velocitat del grup');
  ok(XC.colorVent(20) !== XC.colorVent(-20) && XC.colorVent(null), 'vent: colors de la franja');
}

// ---- 1.3.0: gestió (js/gestio.js): SEPA, marxa, assemblea, comptes
{
  const G = require('../js/gestio.js');
  ok(G.ibanValid('ES91 2100 0418 4502 0005 1332') && !G.ibanValid('ES91 2100 0418 4502 0005 1333') && !G.ibanValid('ES912100'), 'IBAN: dígits de control (mod 97)');
  ok(G.ibanValid('DE89 3704 0044 0532 0130 00') && !G.ibanValid('ES91 2100 0418 4502 0005 133'), 'IBAN: altres països i llargada d\'Espanya');
  ok(G.idCreditor('09999999999', 'DE', 'ZZZ') === 'DE98ZZZ09999999999', 'identificador de creditor (exemple oficial alemany)');
  ok(/^ES\d{2}000G43000000$/.test(G.idCreditor('G-43000000')) && G.idCreditorValid(G.idCreditor('G43000000')), 'identificador de creditor a partir del NIF');
  ok(G.idCreditorValid('DE98ZZZ09999999999') && G.idCreditorValid(G.idCreditor('G43000000').replace('000G', 'ABCG')), 'identificador de creditor: el codi de negoci no compta');
  ok(!G.idCreditorValid('ES12000G43000000') && !G.idCreditorValid('ES') && !G.idCreditorValid(''), 'identificador de creditor incorrecte');
  const D = { club: { preus: { ciclista: 60, juvenil: 30 } }, socis: [
    { id: 'soci1', nom: 'Àlex Ñúñez', tipus: 'ciclista', actiu: true, quotes: {}, sepa: { iban: 'ES9121000418450200051332', data: '2025-01-10', ref: 'M1' } },
    { id: 'soci2', nom: 'Berta', tipus: 'juvenil', actiu: true, quotes: {}, sepa: { iban: 'ES9121000418450200051332', data: '2025-01-10', usat: '2025-02-01', titular: 'Pare de la Berta' } },
    { id: 'soci3', nom: 'Carles', tipus: 'ciclista', actiu: true, quotes: { 2026: { import: 60 } }, sepa: { iban: 'ES9121000418450200051332', data: '2025-01-10' } },
    { id: 'soci4', nom: 'Dani', tipus: 'ciclista', actiu: true, quotes: {} },
    { id: 'soci5', nom: 'Eva', tipus: 'ciclista', actiu: false, quotes: {}, sepa: { iban: 'ES9121000418450200051332', data: '2025-01-10' } },
    { id: 'soci6', nom: 'Fe', tipus: 'ciclista', actiu: true, quotes: {}, sepa: { iban: 'ES9121000418450200051332', data: '2025-01-10', pendent: { id: 'R0', t: '2026', data: '2026-12-01', import: 60 } } },
  ] };
  const C = G.candidatsRemesa(D, '2026', D.club.preus);
  ok(C.llest.length === 2 && C.llest[0].seq === 'FRST' && C.llest[1].seq === 'RCUR' && C.llest[1].import === 30, 'remesa: socis amb quota pendent i domiciliació (FRST/RCUR, preu del tipus)');
  ok(C.sense.length === 1 && C.sense[0].id === 'soci4' && C.pendents.length === 1, 'remesa: sense domiciliació i ja en una remesa');
  const reb = G.rebutsRemesa(C.llest, 'Quota 2026 Club', 'XC1');
  ok(reb[0].mandat === 'M1' && reb[1].mandat === 'XCSOCI2' && reb[1].nom === 'Pare de la Berta', 'remesa: mandat i titular');
  const X = G.remesaXml({ id: 'XC1', data: '2026-12-20', creditor: { nom: 'Club Ciclista Falcó & Cia', iban: 'ES9121000418450200051332', id: G.idCreditor('G43000000') }, rebuts: reb }, new Date('2026-12-12T10:00:00Z'));
  const x = X.xml;
  ok(X.total === 90 && X.n === 2, 'remesa: total i nombre');
  ok(x.startsWith('<?xml version="1.0" encoding="UTF-8"?>') && x.includes('urn:iso:std:iso:20022:tech:xsd:pain.008.001.02'), 'remesa: capçalera pain.008.001.02');
  ok(/<GrpHdr><MsgId>XC1<\/MsgId><CreDtTm>2026-12-12T10:00:00<\/CreDtTm><NbOfTxs>2<\/NbOfTxs><CtrlSum>90.00<\/CtrlSum>/.test(x), 'remesa: totals de la capçalera');
  ok((x.match(/<PmtInf>/g) || []).length === 2 && x.includes('<SeqTp>FRST</SeqTp>') && x.includes('<SeqTp>RCUR</SeqTp>') && /<NbOfTxs>1<\/NbOfTxs><CtrlSum>60.00<\/CtrlSum>/.test(x) && /<NbOfTxs>1<\/NbOfTxs><CtrlSum>30.00<\/CtrlSum>/.test(x), 'remesa: un bloc per seqüència amb els seus totals');
  ok(x.includes('<Nm>Club Ciclista Falco Cia</Nm>') && x.includes('<Nm>Alex Nunez</Nm>') && x.includes('<InstdAmt Ccy="EUR">60.00</InstdAmt>'), 'remesa: text sense accents ni caràcters prohibits');
  // ben format: totes les etiquetes s'obren i es tanquen en ordre
  const pila = []; let bo = true;
  for (const m of x.replace(/<\?xml[^>]*\?>/, '').matchAll(/<(\/?)([A-Za-z]+)[^>]*?(\/?)>/g)) { if (m[3]) continue; if (!m[1]) pila.push(m[2]); else if (pila.pop() !== m[2]) bo = false; }
  ok(bo && !pila.length, 'remesa: XML ben format');
  let err = null;
  try { G.remesaXml({ id: 'R', data: '2026-12-20', creditor: { nom: 'C', iban: 'ES00 1234', id: 'X' }, rebuts: [{ ...reb[0], iban: 'ES00 1234' }] }); } catch (e) { err = e; }
  ok(err && err.errors.includes('iban-club') && err.errors.some(e => e.startsWith('iban:')), 'remesa: es nega amb IBAN dolents');
  ok(G.remesesPendents(D).length === 1 && G.remesesPendents(D)[0].total === 60, 'remesa: pendents de confirmar');
  // dies hàbils i festius
  ok(XC.diaISO(G.pasqua(2026)) === '2026-04-05' && XC.diaISO(G.pasqua(2027)) === '2027-03-28', 'Pasqua');
  ok(G.festius(2026).has('2026-04-03') && G.festius(2026).has('2026-04-06') && G.festius(2026).has('2026-09-11'), 'festius de Catalunya (Divendres Sant, Dilluns de Pasqua, Diada)');
  ok(G.diaLimit('2026-12-28', 1, true) === '2026-12-24', 'dies hàbils: salta cap de setmana, Nadal i Sant Esteve');
  ok(G.diaLimit('2026-06-13', 60, false) === '2026-04-14', 'dies naturals');
  const l30 = G.diaLimit('2026-06-13', 30, true);
  let n = 0; for (let d = XC.dataDe(l30); XC.diaISO(d) < '2026-06-13'; d.setDate(d.getDate() + 1)) if (G.esHabil(d)) n++;
  ok(n === 30 && G.esHabil(XC.dataDe(l30)), 'dies hàbils: 30 entre el límit i la marxa (' + l30 + ')');
  const s = { id: 'mx', dia: '2026-12-30', org: { tasques: G.tasquesMarxa(true) } };
  ok(s.org.tasques.some(t => t.k === 'fcc') && !G.tasquesMarxa(false).some(t => t.k === 'fcc'), 'marxa: la tasca de la FCC només si es fa amb la federació');
  s.org.tasques.find(t => t.k === 'ajuntaments').estat = 'fet';
  const E = G.estatTasques(s, '2026-12-12');
  ok(E.find(t => t.k === 'fcc').tard && !E.find(t => t.k === 'ajuntaments').tard && E.find(t => t.k === 'senyalitzacio').limit === '2026-12-29', 'marxa: tasques que van tard');
  ok(G.tasquesTard({ sortides: [s, { id: 'x', dia: '2026-12-30' }] }, '2026-12-12')[0].n >= 3, 'marxa: avís a l\'Inici');
  s.org.inscrits = [{ nom: 'A', llicencia: 'dia', pagat: true, recorregut: 'Llarg' }, { nom: 'B', llicencia: 'federat', recorregut: 'Curt' }];
  const I = G.resumInscrits(s);
  ok(I.n === 2 && I.dia === 1 && I.pagats === 1 && I.perRecorregut.Llarg === 1, 'marxa: inscrits');
  // assemblea
  const a = { assistents: { soci1: { p: 'present' }, soci2: { p: 'representat', per: 'soci1' }, soci3: { p: 'representat', per: 'soci4' } },
    votacions: [{ vots: { soci1: 'si', soci2: 'no', soci3: 'si', soci9: 'si' } }] };
  ok(G.votants(a).length === 2 && G.recompte(a).representats === 1, 'assemblea: el representant hi ha de ser');
  const R = G.resultatVotacio(a, a.votacions[0]);
  ok(R.si === 1 && R.no === 1 && !R.aprovada, 'assemblea: només compten els vots dels presents i representats');
  ok(G.elegibles(D, '2026').map(x => x.id).join() === 'soci3', 'assemblea: socis amb la quota al dia');
  ok(G.temporadesAssemblea(D, '2027-01-15').join() === '2027,2026' && G.temporadesAssemblea(D, '2027-05-15').join() === '2027' && G.elegibles(D, G.temporadesAssemblea(D, '2027-01-15')).length === 1, 'assemblea a l\'inici de la temporada: també val la quota d\'abans (dies de gràcia)');
  const Dl = { club: { assemblees: [{ data: '2026-05-01', acta: { tancada: true, num: 2 } }, { data: '2025-05-01', acta: { tancada: true, num: 1 } }, { data: '2026-11-01', acta: {} }] } };
  ok(G.llibreActes(Dl).map(x => x.acta.num).join() === '1,2' && G.seguentActa(Dl) === 3, 'llibre d\'actes');
  const Rc = G.resumComptes([{ data: '2025-03-01', import: 100 }, { data: '2026-01-10', import: 60, categoria: 'quotes' }, { data: '2026-02-01', import: -25.5, categoria: 'material' }, { data: '2026-03-01', import: 30, categoria: 'quotes' }], 2026);
  ok(Rc.ing === 90 && Rc.desp === 25.5 && Rc.resultat === 64.5 && Rc.saldoInici === 100 && Rc.saldoFi === 164.5 && Rc.perCat.quotes.ing === 90, 'comptes de l\'exercici');
}

// PIN
const h1 =await XC.hashPin('sal', '1234');
ok(h1.length === 64 && h1 !== await XC.hashPin('sal', '1235'), 'hash del PIN');

console.log(fallades ? `${fallades} de ${fetes} proves han fallat` : `${fetes} proves, totes bé`);
process.exit(fallades ? 1 : 0);
