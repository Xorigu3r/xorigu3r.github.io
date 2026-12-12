// Proves de la gestió del club (js/gestio.js):  node proves/gestio.mjs
import { createRequire } from 'module';
const G = createRequire(import.meta.url)('../js/gestio.js');
const FB = createRequire(import.meta.url)('../js/partit.js');
let mal = 0;
const ok = (c, t) => { if (!c) { mal++; console.log('FALLA:', t); } else console.log('ok  ', t); };

// dates i temporades
ok(G.temporada('2026-09-01') === '2026-27' && G.temporada('2027-06-30') === '2026-27' && G.temporada('2027-08-15') === '2027-28', 'temporada de setembre a juny (agost ja és la següent)');
ok(G.trimestre('2026-12-09') === '2026-27 T1' && G.trimestre('2027-02-01') === '2026-27 T2' && G.trimestre('2027-05-01') === '2026-27 T3', 'trimestres');

// documents
const AVUI = '2026-12-09';
ok(G.pendentsDocs({}, AVUI).length === 5, 'sense documents: 5 coses pendents');
const tot = { docs: { llicencia: '123', revisio: '2027-06-30', fitxa: true, dni: true, imatge: 'si' } };
ok(G.pendentsDocs(tot, AVUI).length === 0, 'tot en ordre');
ok(G.pendentsDocs({ docs: { ...tot.docs, revisio: '2026-11-30' } }, AVUI)[0].k === 'revisio-caducada', 'revisió caducada (vermell)');
ok(G.pendentsDocs({ docs: { ...tot.docs, revisio: '2026-12-20' } }, AVUI)[0].k === 'revisio-caduca', 'revisió que caduca aviat');
ok(G.pendentsDocs({ docs: { ...tot.docs, imatge: 'no' } }, AVUI).length === 0 && !G.potFoto({ docs: { imatge: 'no' } }) && G.potFoto({}), 'sense autorització d\'imatge: no és pendent, però no es pot fer servir la foto');

// quadrant
const Q = [
  { id: 'a', dia: 0, inici: '18:00', fi: '19:30', equip: 'al', camp: 'c1', part: 1, vestidor: 'v1' },
  { id: 'b', dia: 0, inici: '18:00', fi: '19:30', equip: 'in', camp: 'c1', part: 2, vestidor: 'v2' },
  { id: 'c', dia: 0, inici: '19:00', fi: '20:30', equip: 'ca', camp: 'c1', part: 0, vestidor: 'v1' },
  { id: 'd', dia: 2, inici: '18:00', fi: '19:30', equip: 'al', camp: 'c1', part: 0, vestidor: 'v1' },
  { id: 'e', dia: 0, inici: '19:30', fi: '21:00', equip: 'ju', camp: 'c1', part: 1, vestidor: 'v3' },
];
const cf = G.conflictes(Q);
ok(!cf.some(x => x.a === 'a' && x.b === 'b'), 'dues meitats del mateix camp: no coincideixen');
ok(cf.some(x => x.a === 'a' && x.b === 'c' && x.motiu === 'camp') && cf.some(x => x.a === 'a' && x.b === 'c' && x.motiu === 'vestidor'), 'camp sencer sobre una meitat i mateix vestidor: coincideixen');
ok(!cf.some(x => x.a === 'a' && x.b === 'e'), 'una franja que comença quan l\'altra acaba: no coincideix');
ok(!cf.some(x => [x.a, x.b].includes('d')), 'un altre dia: res');
const dates = G.datesFranges([{ id: 'f', dia: 0, inici: '18:00' }, { id: 'g', dia: 3, inici: '18:30' }], '2026-12-10', 2);
ok(dates.length === 4 && dates[0].data === '2026-12-10' && dates[0].hora === '18:30' && dates[1].data === '2026-12-14', 'dates dels entrenaments de les properes setmanes (dilluns i dijous)');

// equipacions
const cat = { items: [{ id: 's', nom: 'Samarreta', talles: ['8', '10', 'S', 'M'] }, { id: 'p', nom: 'Pantaló', talles: ['8', '10'] }] };
const js = [{ talles: { s: 'M', p: '10' } }, { talles: { s: '8' } }, { talles: { s: 'M' }, lliurat: { s: '2026-10-01' } }, { talles: { s: 'S' } }, {}];
const com = G.comanda(js, cat);
ok(JSON.stringify(com.s) === JSON.stringify([['8', 1], ['S', 1], ['M', 1]]), 'comanda de samarretes per talles, en ordre i sense les lliurades');
ok(JSON.stringify(com.p) === JSON.stringify([['10', 1]]), 'comanda de pantalons');
ok(G.mitjanaAval({ v: { tecnica: 4, actitud: 5, fisic: 0 } }) === 4.5, 'mitjana de l\'avaluació (sense els buits)');

// SEPA
ok(G.ibanValid('ES91 2100 0418 4502 0005 1332') && !G.ibanValid('ES91 2100 0418 4502 0005 1333') && !G.ibanValid('ES912100'), 'IBAN: dígits de control');
ok(G.idCreditor('09999999999', 'DE', 'ZZZ') === 'DE98ZZZ09999999999', 'identificador de creditor (exemple oficial alemany)');
ok(/^ES\d{2}000G43000000$/.test(G.idCreditor('G-43000000')), 'identificador de creditor a partir del NIF del club');
ok(G.sepaTxt('Quota d\'octubre · Aleví <Ç>', 140) === 'Quota d\'octubre Alevi C', 'text per al banc sense accents ni caràcters estranys');
const R = {
  id: 'XF20261209ABC', data: '2026-12-16', creditor: { nom: 'C.E. Exemple', iban: 'ES9121000418450200051332', id: G.idCreditor('G43000000') },
  rebuts: [
    { id: 'q1-j1', nom: 'Anna Puig', iban: 'ES7921000813610123456789', mandat: 'XF-J1', dataMandat: '2026-09-01', seq: 'FRST', import: 30, concepte: 'Quota octubre · Biel · Aleví A' },
    { id: 'q1-j2', nom: 'Joan Vidal', iban: 'ES9121000418450200051332', mandat: 'XF-J2', dataMandat: '2026-09-01', seq: 'RCUR', import: 30.5, concepte: 'Quota octubre · Pol · Aleví A' },
  ],
};
const X = G.remesaXml(R, new Date('2026-12-09T10:00:00Z'));
ok(X.n === 2 && X.total === 60.5, 'remesa: 2 rebuts, 60,50 €');
ok(X.xml.includes('<CtrlSum>60.50</CtrlSum>') && X.xml.includes('<SeqTp>FRST</SeqTp>') && X.xml.includes('<SeqTp>RCUR</SeqTp>') && (X.xml.match(/<PmtInf>/g) || []).length === 2, 'pain.008: un bloc per als primers cobraments i un per als recurrents');
ok(X.xml.includes('<ReqdColltnDt>2026-12-16</ReqdColltnDt>') && X.xml.includes('<LclInstrm><Cd>CORE</Cd></LclInstrm>') && X.xml.includes('<MndtId>XF-J1</MndtId>'), 'pain.008: data, CORE i mandat');
ok(X.xml.includes('<Ustrd>Quota octubre Biel Alevi A</Ustrd>'), 'pain.008: concepte net');
// ordre dels elements que demana l'esquema (GrpHdr -> PmtInf; dins de cada transacció)
const ordre = (txt, ...l) => l.every((x, i) => !i || txt.indexOf(l[i - 1]) < txt.indexOf(x));
ok(ordre(X.xml, '<MsgId>', '<CreDtTm>', '<NbOfTxs>', '<CtrlSum>', '<InitgPty>', '<PmtInfId>', '<PmtMtd>', '<BtchBookg>', '<PmtTpInf>', '<ReqdColltnDt>', '<Cdtr>', '<CdtrAcct>', '<CdtrAgt>', '<ChrgBr>', '<CdtrSchmeId>', '<DrctDbtTxInf>', '<PmtId>', '<InstdAmt', '<DrctDbtTx>', '<DbtrAgt>', '<Dbtr>', '<DbtrAcct>', '<RmtInf>'), 'pain.008: ordre dels elements');
let err = null;
try { G.remesaXml({ ...R, rebuts: [{ ...R.rebuts[0], iban: 'ES00 1234' }] }); } catch (e) { err = e; }
ok(err && err.errors.includes('iban:q1-j1'), 'remesa amb un IBAN dolent: no es fa');

// ---------------------------------------------------------------- 2.4: dades de la FCF (pàgines desades o text copiat; clubs inventats)
const TXT_CLUB = ['Menú', 'EXEMPLE C.E.', '⚽ EQUIPS DEL CLUB', '(3)', "NOM DE L'EQUIP", 'CATEGORIA', 'EXEMPLE C.E. "A"', 'TERCERA CATALANA', 'EXEMPLE C.E. "A"', 'SEGONA DIVISIÓ ALEVÍ S12',
  'EXEMPLE C.E. "B"', 'SEGONA DIVISIÓ ALEVÍ S12', 'DADES DEL CLUB', 'CODI CLUB', '9999', 'DELEGACIÓ', 'DELEGACIÓ TARRAGONA', 'LOCALITAT', 'Poble Inventat (Tarragona)',
  'DIRECTIVA', 'ANNA PROVA PUIG', 'VOCAL', 'JOAN  FICTICI ROCA ', 'VOCAL', 'JOAN FICTICI ROCA', 'VOCAL', 'MARTA EXEMPLE SOLER', 'PRESIDENT/A', 'Federació Catalana de Futbol', 'Avís legal'].join('\n');
const fc = G.deTextFcf(TXT_CLUB);
ok(fc.tipus === 'club' && fc.equips.length === 3 && fc.equips[2].lletra === 'B' && fc.equips[2].categoria === 'SEGONA DIVISIÓ ALEVÍ S12' && fc.codi === '9999' && fc.localitat === 'Poble Inventat', 'text de la pàgina del club: equips i dades');
ok(fc.directiva.length === 3 && fc.directiva[2].nom === 'Marta Exemple Soler' && fc.directiva[2].carrec === 'President/a', 'la directiva, sense repetits');
const TXT_EQ = ['EXEMPLE C.E., A', 'CLUBS', '/', 'EXEMPLE C.E.', '/', 'SEGONA DIVISIÓ ALEVÍ S12', '/', 'GRUP 37', '/', 'EXEMPLE C.E., A', "FITXA D'EQUIP", 'HORARI I LLOC DE PARTITS', 'DISSABTE - 11:00H',
  'Terreny de Joc: CAMP MUNICIPAL INVENTAT', 'HORARI I LLOC', "D'ENTRENAMENT", 'DL I DC - 18:00H', 'Terreny de Joc: CAMP MUNICIPAL INVENTAT', 'DESPLEGAR LLISTAT', 'JUGADORS', 'ARNAU', 'PAU PROVA GIL', 'LAIA EXEMPLE MAS',
  'COS TÈCNIC', 'JORDI ENTRENA BO', 'ENTRENADOR TITULAR', 'NÚRIA AJUDA FORT', 'DELEGAT/DA', 'Federació Catalana de Futbol'].join('\n');
const fe = G.deTextFcf(TXT_EQ);
ok(fe.tipus === 'equip' && fe.lletra === 'A' && fe.categoria === 'SEGONA DIVISIÓ ALEVÍ S12' && fe.jugadors.length === 3 && fe.tecnics.length === 2 && fe.tecnics[0].nom === 'Jordi Entrena Bo', 'text de la pàgina d\'un equip: jugadors i cos tècnic');
ok(fe.horaris.entrenos.length === 2 && fe.horaris.entrenos[1].dia === 2 && fe.horaris.entrenos[0].hora === '18:00' && fe.horaris.partit.dia === 5 && fe.horaris.partit.hora === '11:00', 'horaris d\'entrenament (dl i dc) i de partit (ds)');
ok(G.deTextFcf('hola') === null, 'un text que no és de la FCF');
// una pàgina desada: les dades van dins del HTML (Next.js)
const flight = o => '<html><body><script>self.__next_f.push([1,' + JSON.stringify('5:["$","$L1d",null,{"params":"$@1e","initialData":' + JSON.stringify(o) + '}]\n') + '])</script></body></html>';
const htmlEq = flight({ kits: [{ PRINCIPAL: '1', COLOR_CAMISETA1: '#000000', COLOR_CAMISETA2: '#0000FF', NOMBRE_CAMISETA: 'Rayas', CLASE_CSS_CAMISETA: 'shirt faf faf-barres', COLOR_PANTALON1: '#FFFFFF', COLOR_MEDIAS1: '#000000' }],
  info: { NOMBRE: 'EXEMPLE C.E.', NOMBRE_EQUIPO: 'EXEMPLE C.E., B', CATEGORIA_EQUIPO: 'SEGONA DIVISIÓ ALEVÍ S12', team_slug: 'exemple-ce-b-2al12', CODEQUIPO: 123456 },
  campos: { JUGAR_DIA: '7', JUGAR_HORARIO: '10:30', campo_juego: 'CAMP X', ENTRENAR_MARTES: '1', ENTRENAR_JUEVES: '1', ENTRENAR_HORARIO: '17:30', campo_entrenamiento: 'CAMP X' },
  players: [{ NOMBRE: 'Pol' }, { NOMBRE: 'BRUNA "LA" PROVA' }], staff: [{ NOMBRE: 'TONI ENTRENA', CARGO: 'Entrenador Titular' }],
  matches: [{ CODGRUPO: '777', CODACTA: '1', CODEQUIPO_CASA: '123456', NOMBRE_CASA: 'EXEMPLE C.E. "B"', CODEQUIPO_FUERA: '9', NOMBRE_FUERA: 'U.E. INVENTADA "A"', CAMPO: 'CAMP X', GOLES_CASA: '3', GOLES_FUERA: '1', COMIENZO1: '2026-10-04 11:00:00' },
    { CODGRUPO: '777', CODACTA: '2', CODEQUIPO_CASA: '9', NOMBRE_CASA: 'U.E. INVENTADA "A"', CODEQUIPO_FUERA: '123456', NOMBRE_FUERA: 'EXEMPLE C.E. "B"', CAMPO: 'CAMP Y', GOLES_CASA: null, GOLES_FUERA: null, COMIENZO1: '2027-03-06 09:30:00' }] });
const he = G.deHtmlFcf(htmlEq);
ok(he && he.tipus === 'equip' && he.lletra === 'B' && he.cod === '123456' && he.grup === '777' && he.slug === 'exemple-ce-b-2al12' && he.jugadors.length === 2, 'pàgina desada d\'un equip');
ok(he.kits[0].dibuix === 'barres' && he.kits[0].samarreta.join() === '#000000,#0000FF' && he.kits[0].pantalo[0] === '#FFFFFF', 'l\'equipació (colors i dibuix)');
ok(he.horaris.entrenos.map(x => x.dia).join() === '1,3' && he.horaris.partit.dia === 6, 'horaris de la pàgina desada (dt i dj; partit el diumenge)');
const ph = G.partitsFcf({ partidos: { a: he.partits } }, he.cod);
ok(ph.length === 2 && ph[0].gols.join() === '3,1' && ph[0].hora === '11:00' && !ph[1].casa && ph[1].hora === '09:30', 'partits de la pàgina (amb resultat)');
const hc = G.deHtmlFcf(flight({ info: { CODCLUB: '9999', NOMBRE: 'EXEMPLE C.E.', LOCALIDAD: 'Poble Inventat', slug: 'exemple-ce', FICHERO: 'escut.png' },
  teams: [{ nombre_equipo: 'EXEMPLE C.E.', letra_equipo: 'B', categoria_nombre: 'SEGONA DIVISIÓ ALEVÍ S12', team_slug: 'exemple-ce-b-2al12' }], people: [{ NOMBRE_PERSONA: 'PROVA, MARTA', TIPO: 'President/a' }] }));
ok(hc && hc.tipus === 'club' && hc.equips[0].slug === 'exemple-ce-b-2al12' && hc.directiva[0].nom === 'Marta Prova' && /escut\.png$/.test(hc.escut), 'pàgina desada del club');
ok(G.deHtmlFcf('<html>res</html>') === null, 'una pàgina qualsevol no és de la FCF');
ok(G.nomPersona("JORDI D'ALÒS I PUIG") === "Jordi D'Alòs i Puig" && G.nomPersona('BARELLAS PERE, MARIA') === 'Maria Barellas Pere', 'noms en majúscules, ben escrits');
ok(G.jugadorsNous([{ nom: 'Pau Prova' }, { nom: 'Arnau' }], ['PAU PROVA GIL', 'ARNAU', 'LAIA EXEMPLE MAS', 'Laia Exemple Mas']).join() === 'Laia Exemple Mas', 'jugadors nous: sense duplicar els que ja hi són');
// resultats i classificació (text)
const tr = G.llegeixTextFcf(['JORNADA', '1', 'MONTBLANC A', 'ACTA TANCADA', '28/11/2026', '18:30', '2', '-', '2', 'EXEMPLE C.E. A', 'INFORMACIÓ DEL CAMP', 'CAMP X', 'ALTRE A', '13/12/2026', '12:30', 'EXEMPLE C.E. A', 'INFORMACIÓ DEL CAMP', 'CAMP Y'].join('\n'));
ok(tr.length === 2 && tr[0].gols.join() === '2,2' && tr[0].lloc === 'CAMP X' && tr[1].gols === null && tr[1].hora === '12:30' && tr[1].lloc === 'CAMP Y', 'text de resultats: marcador i camp');
const cl = G.llegeixClassificacio(['JORNADA', '1', '2', '1', 'EXEMPLE A', 'PUNTS', '22', '2', 'ALTRE, C.D. A', 'PUNTS', '18'].join('\n'));
ok(cl.length === 2 && cl[1].nom === 'ALTRE, C.D. A' && cl[1].punts === 18, 'text de la classificació');
const cj = G.classificacio({ data: [{ position: '2', team: { name: 'B', teamId: '2' }, points: '18.00', played: 8 }, { position: '1', team: { name: 'A', teamId: '1' }, points: '22.00', played: 8, won: 7, drawn: 1, goalsFor: '44', goalsAgainst: '9' }] }, '1');
ok(cj[0].nom === 'A' && cj[0].nostre && cj[0].punts === 22 && cj[0].gf === 44, 'classificació de l\'API');
ok(!JSON.stringify(G.golejadors([{ nombre_jugador: 'PROVA, ANNA', nombre_equipo: 'A', codequipo: '1', goles: 5, licencia: '00000000X' }], '1')).includes('00000000X'), 'golejadors sense llicència');
// passar de temporada
const eqT = (id, cat, n) => ({ id, equip: { categoria: cat }, jugadors: Array.from({ length: n }, (_, i) => ({ id: id + 'j' + i, nom: cat + ' ' + i, familia: true, docs: { llicencia: 'x', fitxa: true, revisio: '2027-09-01' } })),
  events: [{ id: id + 'e1', tipus: 'partit', data: '2027-05-01', partit: { acabat: true } }, { id: id + 'e2', tipus: 'partit', data: '2027-09-20' }], quotes: [{ id: 'q', nom: 'Juny', import: 30, pagat: {} }], comunicats: [{ id: 'c1' }] });
const CT = { equips: [eqT('ale11', 'Aleví S11 A', 2), eqT('ale12', 'Aleví S12 A', 3), eqT('inf13', 'Infantil S13 A', 1), eqT('juv', 'Juvenil A', 2)], respostes: { 'ale11:ale11j0:ale11e1': { va: true } } };
ok(G.seguentEquip(CT.equips[0], CT.equips) === CT.equips[1] && G.seguentEquip(CT.equips[1], CT.equips) === CT.equips[2] && G.seguentEquip(CT.equips[3], CT.equips) === null, 'a quin equip van l\'any que ve');
const desti = { ale11: 'ale12', ale12: 'inf13', juv: 'fora' };
const rt = G.passaTemporada(CT, { desti, resum: { ale11j0: { pj: 10, gols: 3 } }, avui: '2027-07-01' });
ok(rt.mouen.length === 5 && rt.surten.length === 2 && CT.equips[1].jugadors.length === 2 && CT.equips[2].jugadors.length === 4 && !CT.equips[3].jugadors.length && !CT.equips[0].jugadors.length, 'els jugadors passen d\'equip (i els juvenils surten)');
const j0 = CT.equips[1].jugadors.find(j => j.id === 'ale11j0');
ok(j0 && j0.temporades[0].t === '2026-27' && j0.temporades[0].equip === 'Aleví S11 A' && j0.temporades[0].gols === 3 && !j0.familia && !j0.docs.llicencia && j0.docs.revisio, 'la fitxa guarda la temporada; llicència a renovar; enllaç de família a refer');
ok(CT.equips.every(t => t.events.length === 1 && t.events[0].data === '2027-09-20' && !t.comunicats.length && t.quotes.length === 1) && !Object.keys(CT.respostes).length, 'calendari jugat, comunicats i respostes esborrats (les quotes, només si es demana)');
// cotxes i comunicats
const RS = { 't1:a:ev': { va: true, cotxe: { places: 3 } }, 't1:b:ev': { va: true, cotxe: { necessita: true } }, 't1:c:ev': { va: true, cotxe: { necessita: true } }, 't1:d:ev': { va: false, cotxe: { places: 4 } },
  't1:a:com1': { llegit: true }, 't1:c:com1': { llegit: true }, 't2:a:com1': { llegit: true } };
const co = G.cotxes(RS, 't1', 'ev');
ok(co.places === 3 && co.ofereixen.length === 1 && co.necessiten.join() === 'b,c' && co.falten === 0, 'cotxes: places i qui necessita lloc (qui no hi va, no compta)');
ok(G.lectures(RS, 't1', 'com1').join() === 'a,c', 'qui ha llegit el comunicat');
ok(G.respostesDe(RS, 't1', 'com1').si.length === 0 && G.respostesDe(RS, 't1', 'ev').si.length === 3, 'les lectures no compten com a respostes');
const vf = G.vistaFamilia({ nom: 'C.E. Exemple' }, { equip: { categoria: 'Aleví A' }, events: [{ id: 'e', tipus: 'partit', data: '2026-12-01', fcfGols: [2, 1], convocats: ['j'] }], quotes: [],
  comunicats: [{ id: 'cc', data: '2026-12-05', titol: 'Reunió', text: 'Dijous a les 7', de: 'Junta' }, { id: 'vell', data: '2026-01-01', titol: 'Vell' }] }, { id: 'j', nom: 'Pau' }, AVUI);
ok(vf.comunicats.length === 1 && vf.comunicats[0].titol === 'Reunió' && vf.events[0].gols.join() === '2,1' && vf.events[0].jugat, 'la família rep els comunicats recents i els resultats');

// 2.5: voluntaris, autoritzacions signades, informe i durada a la vista de la família, comptabilitat
const RV = { 't1:a:ev': { va: true, tasques: ['bar', 'taq'] }, 't1:b:ev': { tasques: ['bar'] }, 't1:c:ev': { va: false }, 't2:d:ev': { tasques: ['bar'] },
  't1:a:aut': { llegit: true, signa: { si: true, nom: 'Mare A', dni: '1', firma: 'data:image/png;base64,AA', quan: 2 } }, 't1:b:aut': { llegit: true, signa: { si: false, nom: 'Pare B', quan: 1 } }, 't1:c:aut': { llegit: true } };
const vo = G.voluntaris(RV, 't1', 'ev');
ok(vo.bar.join() === 'a,b' && vo.taq.join() === 'a' && !vo.x, 'voluntaris per tasca (només de l\'equip i del partit)');
ok(G.respostesDe(RV, 't1', 'ev').si.join() === 'a' && G.respostesDe(RV, 't1', 'ev').no.join() === 'c', 'apuntar-se de voluntari no és dir si hi va');
const sg = G.signatures(RV, 't1', 'aut');
ok(sg.length === 2 && sg[0].j === 'b' && !sg[0].si && sg[1].nom === 'Mare A' && sg[1].firma, 'autoritzacions signades: qui, què i la firma (per ordre)');
const vf2 = G.vistaFamilia({ nom: 'C.E. Exemple' }, { id: 't1', equip: { categoria: 'Aleví A', parts: 2, minutsPart: 30 },
  events: [{ id: 'ev', tipus: 'partit', data: '2026-12-12', convocats: ['a'], tasques: [{ id: 'bar', nom: 'Bar', places: 2 }, { id: 'taq', nom: 'Taquilla', places: 1 }] }, { id: 'en', tipus: 'entreno', data: '2026-12-10' }],
  quotes: [], comunicats: [{ id: 'aut', data: '2026-12-08', titol: 'Sortida', signa: true }] }, { id: 'a', nom: 'Anna', informeFam: { data: '2026-12-09', partits: 'x', comentari: 'Molt bé' } }, AVUI, RV);
const evp = vf2.events.find(e => e.id === 'ev'), evn = vf2.events.find(e => e.id === 'en');
ok(evp.durada === 90 && evn.durada === 90 && evp.tasques[0].ocupades === 2 && evp.tasques[1].ocupades === 1 && !evn.tasques, 'la família veu les places de voluntari ocupades (sense noms) i la durada');
ok(!JSON.stringify(vf2).includes('Mare A') && !JSON.stringify(vf2.events).includes('"b"'), 'la vista de la família no porta noms ni firmes dels altres');
ok(vf2.comunicats[0].signa && vf2.informe.comentari === 'Molt bé', 'autorització marcada i informe de temporada a la família');
const MV = [{ id: '1', data: '2026-09-10', concepte: 'Subvenció', import: 1500, cat: 'subvencions' }, { id: '2', data: '2026-10-02', concepte: 'Pilotes', import: -240.5, cat: 'material' },
  { id: '3', data: '2026-10-20', concepte: 'Arbitratges', import: -310.25, cat: 'arbitratges' }, { id: '4', data: '2027-08-20', concepte: 'Una altra temporada', import: -99, cat: 'material' }];
const RC = G.resumComptes(MV, '2026-27', { material: -500, patrocinis: 1000 }, [{ cat: 'quotes', import: 2400 }]);
ok(RC.ingressos === 3900 && RC.despeses === 550.75 && RC.saldo === 3349.25 && RC.n === 3, 'comptes: ingressos, despeses i saldo de la temporada (amb les quotes de l\'app)');
const mat = RC.perCat.find(c => c.cat === 'material'), pat = RC.perCat.find(c => c.cat === 'patrocinis');
ok(mat.real === -240.5 && mat.pressupost === -500 && mat.tipus === 'despesa' && pat.real === 0 && pat.pressupost === 1000 && pat.tipus === 'ingres', 'comptes: real i pressupost per categoria');
ok(RC.mesos.map(m => m.mes).join() === '2026-09,2026-10' && RC.mesos[1].despeses === 550.75, 'comptes: per mesos');
ok(G.resumComptes([{ id: 'x', data: '2026-11-01', import: 0.1, cat: 'bar' }, { id: 'y', data: '2026-11-01', import: 0.2, cat: 'bar' }], '2026-27').ingressos === 0.3, 'comptes: sense errors d\'arrodoniment');

// fitxer .ics de la FCF (inventat): línies plegades, hora en UTC i resultat al títol
const ICS = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FCF//Partits//CA',
  'BEGIN:VEVENT', 'DTSTART:20260920T120000', 'DTEND:20260920T140000', 'SUMMARY:POBLE INVENTAT , CLUB U.E.  "A" vs EXEMPLE C.D. "A"', 'END:VEVENT',
  'BEGIN:VEVENT', 'DTSTART:20270115T170000Z', 'SUMMARY:EXEMPLE C.D. "A" vs ALTRE POBLE\\, C.E', ' . "B"', 'LOCATION:Camp Municipal', 'END:VEVENT',
  'BEGIN:VEVENT', 'DTSTART;VALUE=DATE:20270201', 'SUMMARY:RIVAL C.F. "A" vs EXEMPLE C.D. "A"', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
const pi = G.llegeixIcsFcf(ICS);
ok(pi.length === 3 && pi[0].casa === 'POBLE INVENTAT, CLUB U.E. A' && pi[0].fora === 'EXEMPLE C.D. A' && pi[0].data === '2026-09-20' && pi[0].hora === '12:00', 'ics de la FCF: equips nets, dia i hora');
ok(pi[1].casa === 'EXEMPLE C.D. A' && pi[1].fora === 'ALTRE POBLE, C.E. B' && pi[1].lloc === 'Camp Municipal' && pi[1].data === '2027-01-15' && /^\d\d:00$/.test(pi[1].hora), 'ics: línies plegades, lloc i hora en UTC');
ok(pi[2].data === '2027-02-01' && pi[2].hora === '' && !pi.some(p => p.gols), 'ics: partit sense hora i sense resultats');

// pàgina d'un equip desada amb Ctrl+S (inventada): les dades amagades són les del club i els jugadors només al text visible
const span = t => '<div class="p-4"><span class="uppercase">' + t + '</span></div>';
const desada = flight({ info: { CODCLUB: '9999', NOMBRE: 'EXEMPLE C.E.' }, teams: [{ nombre_equipo: 'EXEMPLE C.E.', letra_equipo: 'A', categoria_nombre: 'CADET' }], people: [] })
  + '<html><head><style>.x{}</style><script>var JUGADORS=1;</script></head><body><h1>EXEMPLE C.E., A</h1><a>CLUBS</a><span>/</span><span>EXEMPLE C.E.</span><span>/</span><span>CADET S15</span><span>/</span><span>GRUP 9</span>'
  + '<p>HORARI I LLOC</p><p>D&#39;ENTRENAMENT</p><p>DL I DC - 19:00H</p><p>Terreny de Joc:</p><p>CAMP MUNICIPAL D&#39;EXEMPLE</p>'
  + '<h2>JUGADORS</h2>' + span('ANNA PRIMERA PROVA') + span('BRU SEGON INVENTAT') + span('ANDREU') + '<h2>COS TÈCNIC</h2>' + span('CARLA TERCERA PROVA') + span('Entrenador Titular') + '<footer>FEDERACIÓ</footer></body></html>';
const hd = G.deHtmlFcf(desada);
ok(hd && hd.tipus === 'equip' && hd.jugadors.length === 3 && hd.jugadors[1] === 'BRU SEGON INVENTAT' && hd.categoria === 'CADET S15' && hd.lletra === 'A', 'pàgina d\'equip desada amb Ctrl+S: els jugadors del text visible');
ok(hd.tecnics[0].nom === 'Carla Tercera Prova' && hd.horaris.entrenos.length === 2 && hd.horaris.entrenos[0].camp === "CAMP MUNICIPAL D'EXEMPLE", 'i el cos tècnic i el camp d\'entrenament');

// ---- 2.6: el que cal fer, conflictes de camp i recordatoris
{
  const AV = '2026-12-09', ARA = new Date('2026-12-09T10:00:00').getTime();   // dimecres
  const tA = { id: 'eqa', equip: { categoria: 'Aleví S12 A', parts: 2, minutsPart: 30, convAuto: 3 }, jugadors: [{ id: 'j1', nom: 'U', familia: true }, { id: 'j2', nom: 'D', familia: true }, { id: 'j3', nom: 'T' }],
    events: [{ id: 'p1', tipus: 'partit', data: '2026-12-13', hora: '10:00', rival: 'Rival U', casa: true, lloc: '', convocats: ['j1', 'j2', 'j3'] },
      { id: 'p0', tipus: 'partit', data: '2026-12-05', hora: '10:00', rival: 'Rival Z', casa: true, convocats: ['j1'] },
      { id: 'e1', tipus: 'entreno', data: '2026-12-10', hora: '18:00', convocats: [] }],
    comunicats: [{ id: 'au1', data: '2026-12-08', quan: new Date('2026-12-08T20:00:00').getTime(), titol: 'Torneig de Nadal', signa: true }],
    quotes: [{ id: 'q1', nom: 'Desembre', import: 30, pagat: { j1: 1 } }] };
  const tB = { id: 'eqb', equip: { categoria: 'Infantil S13 A', parts: 2, minutsPart: 35 }, jugadors: [{ id: 'k1', nom: 'K', familia: true, docs: { revisio: '2026-12-20' } }],
    events: [{ id: 'p2', tipus: 'partit', data: '2026-12-13', hora: '11:00', rival: 'Rival D', casa: true, lloc: '', convocats: ['k1'] },
      { id: 'p3', tipus: 'partit', data: '2026-12-13', hora: '12:30', rival: 'Rival T', casa: true, lloc: 'Camp Annex', convocats: [] }], comunicats: [], quotes: [] };
  const CL = { club: { nom: 'C.E. Exemple' }, equips: [tA, tB] };
  const RS = { 'eqa:j1:p1': { va: true }, 'eqa:j1:au1': { llegit: true, signa: { si: true } } };
  const cf = G.conflictesPartits(CL, AV);
  ok(cf.length === 1 && cf[0].a.e.id === 'p1' && cf[0].b.e.id === 'p2', 'conflicte de camp: dos partits a casa al mateix camp que se solapen (el del camp annex, no)');
  // 2.15: amb les instal·lacions, segons els camps que té el club i si el partit és de futbol 7 o d'11
  {
    const eq = (id, alCamp, evs) => ({ id, equip: { categoria: 'X', alCamp, parts: 2, minutsPart: 30 }, jugadors: [], events: evs.map(([eid, hora, lloc]) => ({ id: eid, tipus: 'partit', data: '2026-12-13', hora, casa: true, lloc: lloc || '', convocats: [] })), comunicats: [], quotes: [] });
    const inst = camps => ({ inst: { camps, vestidors: [] }, quadre: [] });
    const dos = { club: {}, camps: inst([{ id: 'c1', nom: 'Camp Gran', parts: 2 }, { id: 'c2', nom: 'Camp Petit', parts: 1 }]), equips: [eq('a', 11, [['x1', '10:00']]), eq('b', 11, [['x2', '10:30']])] };
    ok(!G.conflictesPartits(dos, '2026-12-09').length, 'amb dos camps, dos partits d\'11 a la mateixa hora hi caben');
    dos.equips.push(eq('c', 11, [['x3', '10:15']]));
    ok(G.conflictesPartits(dos, '2026-12-09').length === 1, 'però tres, no');
    const set = { club: {}, camps: inst([{ id: 'c1', nom: 'Camp Gran', parts: 2 }]), equips: [eq('a', 7, [['y1', '10:00']]), eq('b', 7, [['y2', '10:00']])] };
    ok(!G.conflictesPartits(set, '2026-12-09').length, 'dos de futbol 7 caben a un camp d\'11 dividit');
    set.equips.push(eq('c', 7, [['y3', '10:30', 'camp gran']]));
    ok(G.conflictesPartits(set, '2026-12-09').length === 1, 'un tercer al camp gran (amb el nom escrit diferent) ja no hi cap');
    const fix = { club: {}, camps: inst([{ id: 'c1', nom: 'Camp Gran', parts: 2 }, { id: 'c2', nom: 'Camp Petit', parts: 1 }]), equips: [eq('a', 11, [['z1', '10:00', 'Camp Gran']]), eq('b', 7, [['z2', '10:00']])] };
    ok(!G.conflictesPartits(fix, '2026-12-09').length, 'un de futbol 11 al camp gran i un de 7 sense lloc: el de 7 va al petit');
    fix.equips.push(eq('c', 7, [['z3', '10:20']]));
    ok(G.conflictesPartits(fix, '2026-12-09').length === 1, 'un altre de 7 ja no hi cap (el petit no es divideix)');
  }
  const P = G.pendentsClub(CL, AV, RS);
  ok(P.partits === 3 && P.entrenos === 1 && P.senseResposta === 2 && P.autoritzacions === 1 && P.revisions === 1 && P.quotes === 2 && P.senseResultat === 1, 'el que cal fer: ' + JSON.stringify({ ...P, equips: 0, avui: 0, conflictes: 0 }));
  const fmt = { T: (t, v) => t.replace(/\{(\w+)\}/g, (x, k) => (v && k in v ? v[k] : x)), dia: e => e.data, equip: t => t.equip.categoria };
  const R = G.recordatoris(CL, AV, ARA, RS, fmt, null, true);
  const ra = R.eqa, ids = ra.map(x => x.id).join();
  ok(ra.some(x => x.id === 'cap1' && x.jugadors.join() === 'j1,j2' && x.quan === new Date('2026-12-10T18:00:00').getTime()), 'convocatòria automàtica 3 dies abans, a les 18 h, als convocats amb família (' + ids + ')');
  const cr = ra.find(x => x.id === 'crp1');
  ok(cr && cr.cond === 'sense-resposta' && cr.quan === new Date('2026-12-12T08:00:00').getTime() && /Encara no heu dit/.test(cr.text), 'recordatori 26 h abans a qui no ha respost (el servidor ho torna a mirar)');
  ok(ra.some(x => x.id === 'avau1' && x.jugadors.join() === 'j2') && ra.some(x => x.id === 'auau1' && x.quan === new Date('2026-12-10T20:00:00').getTime()), 'autorització: als 2 i als 5 dies, només a qui no l\'ha signada');
  ok(!ra.some(x => x.id.startsWith('qt')), 'les quotes, només si el club ho activa');
  CL.club.recordatoris = { quotes: true };
  const rq = G.recordatoris(CL, AV, ARA, RS, fmt, null, true).eqa.find(x => x.id.startsWith('qt'));
  ok(rq && rq.id === 'qt20261215' && rq.jugadors.join() === 'j2', 'quotes: el dia 15, a qui en deu');
  ok(R.eqb.some(x => x.id === 'rv20261214' && x.a === 'equip' && /1 jugadors/.test(x.text)), 'revisions mèdiques: el dilluns, als entrenadors');
  ok(R.club && R.club[0].a === 'junta' && R.club[0].id === 'rs20261214' && /Aquesta setmana/.test(R.club[0].text), 'resum del dilluns per a la junta: ' + (R.club && R.club[0].text));
  ok(!G.recordatoris(CL, AV, ARA, RS, fmt, null, false).club, 'el resum només el fa la junta');
  tA.events[0].avisat = Date.now();
  ok(!G.recordatoris(CL, AV, ARA, RS, fmt, null, true).eqa.some(x => x.id === 'cap1'), 'si l\'entrenador ja l\'ha enviada, no s\'envia sola');
  ok(G.equipPerNaixement(CL.equips, '2015-05-01', AV) === tA && G.equipPerNaixement(CL.equips, '2014-01-01', AV) === tB && !G.equipPerNaixement(CL.equips, '2010-01-01', AV), 'inscripcions: l\'equip per l\'any de naixement');
  const pg = G.partitsPaginaFcf(['EXEMPLE C.E., A', 'POBLE INVENTAT "C"', 'J.1', '1', '-', '13', '04/10/26', '· 18:40', 'EXEMPLE C.E. "A"', 'EXEMPLE C.E. "A"', 'J.2', 'EXEMPLE C.E. "A"', 'Descansa',
    'EXEMPLE C.E. "A"', 'R', 'J.3', 'VS', '17/01/27', '· 12:30', 'ALTRE U.D. "B"'], 'EXEMPLE C.E., A');
  ok(pg.length === 2 && !pg[0].casa && pg[0].gols.join() === '13,1' && pg[0].data === '2026-10-04' && pg[0].hora === '18:40' && pg[0].acta === 'ics-poble-inventat-c-exemple-c-e-a', 'partits de la pàgina d\'un equip (resultat des del nostre punt de vista)');
  ok(pg[1].casa && pg[1].rival === 'ALTRE U.D. B' && !pg[1].gols && pg[1].data === '2027-01-17', 'i els que queden');
  const pi2 = G.partitsIcsFcf(ICS);
  ok(pi2.nostre === 'EXEMPLE C.D. A' && pi2.llista.length === 3 && pi2.llista[0].acta === 'ics-poble-inventat-club-u-e-a-exemple-c-d-a' && !pi2.llista[0].casa, 'el .ics: el nostre equip és el que surt a tots els partits');
}

// ---- 2.7: protecció, loteria, subvencions i marcador en directe per a les famílies
{
  const AV = '2026-12-09';
  const e1 = G.estatPersonal({ certificat: '2025-11-01', titol: '2027-06-01', auxilis: '2026-12-31' }, AV);
  ok(e1.certificat === 'caducat' && e1.titol === 'ok' && e1.auxilis === 'avis' && e1.dea === 'no', 'protecció: certificat de fa més d\'un any caducat, primers auxilis a punt de caducar');
  ok(G.estatPersonal({}, AV).certificat === 'falta', 'sense certificat: falta');
  const RL = G.resumLopivi({ delegat: { nom: 'Delegada Inventada' }, personal: [{ certificat: '2026-06-01' }, {}, { certificat: '2025-01-01' }] }, AV);
  ok(RL.total === 3 && RL.caducat === 1 && RL.falta === 1 && RL.delegat, 'resum de protecció');
  const LT = G.resumLoteria({ preu: 5, donatiu: 1, decim: 20, perTalonari: 20, talonaris: [{ venudes: 20, pagat: 100 }, { venudes: 7, retornades: 13, pagat: 20 }, { parts: 10 }] });
  ok(LT.lliurades === 50 && LT.venudes === 27 && LT.cobrar === 135 && LT.cobrat === 120 && LT.pendent === 15 && LT.decims === 6 && LT.benefici === 27 && LT.pendents === 2 && LT.perTornar === 10, 'loteria: venudes, pendent i dècims a comprar ' + JSON.stringify(LT));
  const IS = G.informeSubvencions({ municipi: 'Poble Inventat' }, [{ equip: { categoria: 'Aleví A', tecnics: [{ nom: 'x' }] }, jugadors: [
    { sexe: 'h', municipi: 'Poble  inventat', docs: { naixement: '2015-02-02', llicencia: 'L1' } }, { sexe: 'd', municipi: 'Altre', docs: { naixement: '2008-05-05' } }, {}] }, { buit: true, equip: {}, jugadors: [] }], AV);
  ok(IS.files.length === 1 && IS.tot.nois === 1 && IS.tot.noies === 1 && IS.tot.senseSexe === 1 && IS.tot.fins12 === 1 && IS.tot.mes18 === 1 && IS.tot.empadronats === 1 && IS.tot.llicencies === 1 && IS.tot.tecnics === 1, 'informe per a subvencions per sexe, edat i empadronats');
  const tV = { id: 'eqv', equip: { categoria: 'Aleví A' }, jugadors: [{ id: 'jv1', nom: 'X' }], quotes: [], comunicats: [],
    events: [{ id: 'pv', tipus: 'partit', data: AV, hora: '10:00', rival: 'R', casa: true, convocats: ['jv1'], partit: { comencat: true, acabat: false, part: 2, gols: [{ min: 3 }, { min: 9, rival: true }, { min: 30 }] } }] };
  const vf = G.vistaFamilia({ nom: 'C', lopivi: { delegat: { nom: 'Delegada Inventada', telefon: '600000000' } } }, tV, tV.jugadors[0], AV, {});
  ok(vf.events[0].directe && vf.events[0].directe.gols.join() === '2,1' && vf.events[0].directe.part === 2 && !JSON.stringify(vf.events[0].directe).includes('jv1'), 'la família veu el marcador en directe, sense noms');
  ok(vf.club.delegat && vf.club.delegat.nom === 'Delegada Inventada', 'i el delegat de protecció');
  tV.events[0].partit.acabat = true;
  const vf2 = G.vistaFamilia({ nom: 'C' }, tV, tV.jugadors[0], AV, {});
  ok(!vf2.events[0].directe && vf2.events[0].gols.join() === '2,1' && !vf2.club.delegat, 'acabat: el resultat');
  const EX = createRequire(import.meta.url)('../js/exercicis.js').llista;
  ok(EX.length >= 35 && ['forca', 'resistencia', 'recuperacio', 'tactica', 'tecnica'].every(t => EX.filter(x => x[1] === t).length >= 5) && EX.every(x => ['ca', 'es', 'fr', 'en'].every(l => x[4][l] && x[4][l].length === 3 && x[4][l][0])), 'catàleg d\'exercicis en 4 idiomes');
  ok(new Set(EX.map(x => x[0])).size === EX.length, 'sense identificadors repetits');
}

// ---- 2.7.1: actes de la FCF (acta inventada amb el format de fcf.cat)
{
  const { actaHtml } = await import('./acta-fcf.mjs');
  const html = actaHtml({ data: '2026-10-17', hora: '10:30', jornada: 3, local: 'U.E. INVENTADA', visitant: 'C.E. EXEMPLE', res: [2, 3],
    titL: [['1', 'PORTER RIVAL, JOAN'], ['9', 'DAVANTER RIVAL, PEP', { ev: [[12, 'normal'], [70, 'penal']] }]], supL: [['12', 'SUPLENT RIVAL, ARNAU']],
    titV: [['1', 'ROCA PUIG, MARC', { c: true }], ['7', 'VILA SERRA, PAU', { ev: [[20, 'normal'], [55, 'groga'], [60, 'surt']] }], ['10', 'SOLER COSTA, BIEL', { ev: [[44, 'normal'], [80, 'groga'], [85, 'groga']] }]],
    supV: [['14', 'MAS RIUS, ONA', { ev: [[60, 'entra']] }], ['15', 'NOU DESCONEGUT, JAN']], tecV: [['ENTRENADOR', 'ENTRENADORA INVENTADA, LAIA']],
    gols: [['1 - 0', 'U.E. INVENTADA', 12, '9', 'DAVANTER RIVAL, PEP'], ['1 - 1', 'C.E. EXEMPLE', 20, '7', 'VILA SERRA, PAU'], ['1 - 2', 'C.E. EXEMPLE', 44, '10', 'SOLER COSTA, BIEL'],
      ['2 - 2', 'U.E. INVENTADA', 70, '9', 'DAVANTER RIVAL, PEP', 'penal'], ['2 - 3', 'C.E. EXEMPLE', 88, '12', 'SUPLENT RIVAL, ARNAU', 'propia']] });
  const A = G.llegeixActaFcf(html);
  ok(A && A.data === '2026-10-17' && A.hora === '10:30' && A.jornada === '3' && A.local === 'U.E. INVENTADA' && A.visitant === 'C.E. EXEMPLE' && A.gols.join() === '2,3' && A.acabat, 'acta: capçalera i marcador');
  ok(A.equips.visitant.titulars.length === 3 && A.equips.visitant.suplents.length === 2 && A.equips.local.titulars.length === 2 && A.equips.visitant.titulars[0].capita, 'acta: alineacions (sense repetir la versió de mòbil)');
  ok(A.golsLlista.length === 5 && A.golsLlista[4].tipus === 'propia' && A.golsLlista[4].equip === 'visitant' && A.golsLlista[3].tipus === 'penal', 'acta: gols amb el tipus i l\'equip que marca');
  const jug = [{ id: 'jm', nom: 'Marc Roca', dorsal: '1' }, { id: 'jp', nom: 'Pau Vila', dorsal: '7' }, { id: 'jb', nom: 'Biel Soler Costa', dorsal: '10' }, { id: 'jo', nom: 'Ona Mas', dorsal: '14' }, { id: 'jx', nom: 'Altre Jugador', dorsal: '15' }];
  const R = G.partitDeActa(A, 'visitant', jug, { parts: 2, minutsPart: 45 });
  ok(R.convocats.join() === 'jm,jp,jb,jo' && R.noTrobats.join() === 'NOU DESCONEGUT, JAN', 'acta -> convocats (pel nom, no només pel dorsal) i qui no és a la plantilla');
  const P = R.partit;
  ok(P.minuts.jm === 90 * 60000 && P.minuts.jp === 60 * 60000 && P.minuts.jo === 30 * 60000 && P.minuts.jb === 85 * 60000, 'minuts: titulars, canvis i expulsat (segona groga) ' + JSON.stringify(P.minuts));
  const nost = P.gols.filter(g => !g.rival);
  ok(nost.length === 3 && nost[0].qui === 'jp' && nost[1].qui === 'jb' && nost[2].propia && !nost[2].qui && P.gols.filter(g => g.rival).length === 2, 'gols nostres amb golejador (i el gol en pròpia sense)');
  ok(P.targetes.length === 3 && P.targetes[2].segona && P.acabat && P.comencat && R.gols.join() === '3,2' && R.ambCanvis, 'targetes i marcador [nostres, rival]');
  const E = FB.estadistiques(jug, [{ tipus: 'partit', convocats: R.convocats, partit: P }]);
  ok(E.jp.gols === 1 && E.jb.gols === 1 && E.jb.vermelles === 1 && E.jo.jugats === 1, 'compta a les estadístiques');
  const text = G.fitxesActa(html).filter(x => x.k === 'txt').map(x => x.t).join('\n');
  const AT = G.llegeixActaFcf(text);
  ok(AT && AT.gols.join() === '2,3' && AT.equips.visitant.titulars.length === 3 && AT.golsLlista.length === 5, 'també amb el text copiat de la pàgina');
  const eq = [{ id: 't1', equip: { nom: 'C.E. Exemple' }, jugadors: jug, events: [{ id: 'ev1', tipus: 'partit', data: '2026-10-17', rival: 'U.E. Inventada', casa: false }] },
    { id: 't2', equip: { nom: 'C.E. Exemple' }, jugadors: [{ id: 'q', nom: 'Altra Persona' }], events: [] }];
  const O = G.partitsPerActa(A, eq, 'C.E. Exemple');
  ok(O.length >= 1 && O[0].t.id === 't1' && O[0].e.id === 'ev1' && O[0].costat === 'visitant', 'troba l\'equip i el partit del calendari');
  ok(G.llegeixActaFcf('<html><body>res</body></html>') === null, 'una pàgina que no és una acta: res');
}

// ---------------------------------------------------------------- 2.9: amonestacions i sancions
{
  const J = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const P = (data, targetes, extra = {}) => ({ id: 'p' + data, tipus: 'partit', data, rival: 'U.E. Inventada', partit: { acabat: true, targetes, ...extra } });
  const g = qui => ({ qui, color: 'groga' }), v = qui => ({ qui, color: 'vermella' });
  const ev = [P('2026-09-06', [g('a')]), P('2026-09-13', [g('a'), g('c')]), P('2026-09-20', [g('a')]), P('2026-09-27', [g('a'), v('b')]),
    P('2026-10-04', [g('a'), g('c'), { qui: 'c', color: 'groga', segona: true }]), P('2026-10-11', [])];
  const A = G.amonestacions(J, ev, { cicle: 5 });
  ok(A.a.grogues === 5 && A.a.cicle === 0 && A.a.sancions.length === 1 && A.a.sancions[0].motiu === 'cicle' && A.a.pendents === 0 && A.a.sancions[0].complerts === 1, 'cinquena groga: un partit, ja complert');
  ok(A.b.vermelles === 1 && A.b.sancions[0].motiu === 'vermella' && A.b.pendents === 0, 'vermella directa: un partit, complert el següent');
  ok(A.c.grogues === 3 && A.c.cicle === 1 && A.c.sancions[0].motiu === 'doble' && A.c.pendents === 0, 'doble groga: un partit i les dues grogues no compten per al cicle');
  const B = G.amonestacions(J, ev.slice(0, 5), { cicle: 5 });
  ok(B.c.pendents === 1 && B.a.pendents === 1 && B.b.pendents === 0, 'abans de jugar el partit següent, encara els queda el partit');
  const ev2 = ev.slice(0, 4); ev2[3] = P('2026-09-27', [g('a'), v('b')], { sancions: { b: 3 } });
  const C3 = G.amonestacions(J, [...ev2, P('2026-10-04', [])], { cicle: 5 });
  ok(C3.b.pendents === 2 && C3.b.sancions[0].partits === 3 && C3.b.sancions[0].complerts === 1, 'el comitè posa 3 partits: en queden 2');
  const D4 = G.amonestacions(J, ev.slice(0, 3), { cicle: 4 });
  ok(D4.a.cicle === 3 && D4.a.perill && !D4.c.perill, 'a una groga de la sanció (cicle de 4)');
  ok(G.amonestacions(J, [{ id: 'x', tipus: 'partit', data: '2026-09-06', partit: { acabat: false, targetes: [v('a')] } }]).a.pendents === 0, 'un partit sense acabar no compta');
}

// 2.10: balanç de l'equip pels seus partits
{
  const ev = [
    { tipus: 'partit', data: '2026-09-06', partit: { acabat: true, gols: [{ qui: 'a' }, { qui: 'a' }, { rival: true }] } },
    { tipus: 'partit', data: '2026-09-13', fcfGols: [0, 2] },
    { tipus: 'partit', data: '2026-09-20', fcfGols: [1, 1] },
    { tipus: 'partit', data: '2026-09-27' },
    { tipus: 'partit', data: '2026-12-20' },
    { tipus: 'entreno', data: '2026-09-01' }];
  const B = G.balancEquip(ev, '2026-12-01');
  ok(B.pj === 3 && B.g === 1 && B.e === 1 && B.p === 1 && B.gf === 3 && B.gc === 4 && B.punts === 4, 'balanç: jugats, punts i gols');
  ok(B.ratxa.join('') === 'GPE', 'balanç: darrers resultats, en ordre');
  ok(B.golejadors.length === 1 && B.golejadors[0].id === 'a' && B.golejadors[0].gols === 2, "balanç: golejadors de l'equip");
  ok(B.senseActa.length === 3, "balanç: partits jugats sense l'acta (amb resultat de la FCF o sense res)");
}

// 2.12: la pàgina de classificació desada (Ctrl+S)
{
  const h = '<table><tr><th>Pos</th><th>Equip</th><th>PJ</th><th>Punts</th></tr><tr><td>1</td><td><a>PENYA FICTICIA A</a></td><td>10</td><td>25</td></tr><tr><td>2</td><td>ALTRE C.F.</td><td>10</td><td>19</td></tr></table>';
  const c = G.classificacioDeHtml(h);
  ok(c.length === 2 && c[0].nom === 'PENYA FICTICIA A' && c[0].punts === 25 && c[1].punts === 19, 'classificació de la pàgina desada (taula)');
  ok(G.classificacioDeHtml('<div>1</div><div>EXEMPLE A</div><div>PUNTS</div><div>22</div>')[0].punts === 22, 'classificació de la pàgina desada (text)');
}

// 2.16.0: avisos de privacitat (js/privacitat.js)
{
  const P = createRequire(import.meta.url)('../js/privacitat.js');
  const vf = G.vistaFamilia({ nom: 'CE Inventat', nif: 'G00000000', adreca: 'Carrer Inventat 1', correu: 'club@exemple.cat' }, { id: 'e', equip: {}, jugadors: [], quotes: [], comunicats: [], events: [] }, { id: 'j' }, '2026-12-11', {});
  ok(vf.club.nif === 'G00000000' && vf.club.adreca === 'Carrer Inventat 1', "la família rep el NIF i l'adreça del club (per a l'avís)");
  const L = ['ca', 'es', 'fr', 'en'];
  ok(L.every(l => P.app(l).seccions.length === 5 && P.club(l, {}).seccions.length === 7), 'avisos en 4 idiomes, amb les mateixes seccions');
  const t = P.text(P.club('ca', { nom: 'CE Inventat', nif: 'G00000000', correu: 'club@exemple.cat', delegat: { nom: 'Delegada Inventada' } }));
  ok(t.includes('CE Inventat · NIF G00000000') && t.includes('(club@exemple.cat)') && t.includes('Delegada Inventada') && P.club('ca', vf.club).seccions.length === 7, 'el text del club porta el responsable, el contacte i el delegat');
  ok(P.app('xx') === P.app('ca'), 'idioma desconegut: català');
}

console.log(mal ? `\n${mal} proves fallades` : '\nTot correcte');
process.exit(mal ? 1 : 0);
