// Xoriguer Futbol · prova de la 2.3 al navegador: la família d'un jugador (enllaç, convocatòries i respostes), una inscripció
// en línia, la presidenta que la passa a l'equip, el calendari de la FCF, els enllaços de l'equip, les còpies i el «Quant a».
//   node proves/familia-navegador.mjs [carpeta-captures]
import NET from 'node:net';
import { createRequire } from 'node:module';
import { tancaServidor } from './tanca-servidor.mjs';
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { anar, seccio, clica } from './nav.mjs';

const AQUI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const req = createRequire(path.resolve(AQUI, '../Xoriguer-Eines/proves-apps/package.json'));
const { chromium } = req('playwright-core');
const SORTIDA = path.resolve(process.argv[2] || path.join(AQUI, 'proves', 'captures-familia'));
fs.mkdirSync(SORTIDA, { recursive: true });

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => {
  let f = path.join(AQUI, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (f.endsWith(path.sep)) f = path.join(f, 'index.html');
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
}).listen(0);
const WEB = `http://127.0.0.1:${srv.address().port}/index.html`;

// servidor del club en local, amb la base de dades buida
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'xf-famnav-'));
const PORT = await new Promise(ok => { const sv = NET.createServer(); sv.listen(0, '127.0.0.1', () => { const p = sv.address().port; sv.close(() => ok(p)); }); });
const W = spawn('npx', ['--yes', 'wrangler@4', 'dev', '--local', '--port', String(PORT), '--persist-to', DIR], { cwd: path.join(AQUI, 'servidor'), shell: true, stdio: 'ignore' });
const CLUB = `http://127.0.0.1:${PORT}`;
for (let i = 0; i < 60; i++) { try { if ((await fetch(CLUB + '/')).ok) break; } catch (e) { /* encara no */ } await new Promise(o => setTimeout(o, 1000)); }

function edge() {
  const llocs = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'];
  for (const base of ['C:/Program Files (x86)/Microsoft/EdgeCore', 'C:/Program Files/Google/Chrome/Application']) {
    if (!fs.existsSync(base)) continue;
    for (const v of fs.readdirSync(base).sort().reverse()) llocs.push(path.join(base, v, 'msedge.exe'), path.join(base, 'chrome.exe'));
  }
  const e = llocs.find(x => fs.existsSync(x));
  if (!e) throw new Error('No trobo Edge ni Chrome');
  return e;
}
const nav = await chromium.launch({ executablePath: edge(), headless: true });
const errors = [];
let mal = 0;
const ok = (c, t) => { if (!c) { mal++; console.log('FALLA:', t); } else console.log('ok  ', t); };
async function pagina(url, idioma = 'ca-ES') {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: idioma, isMobile: true, hasTouch: true, permissions: ['clipboard-read', 'clipboard-write'] });
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push(idioma + ': ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(idioma + ': ' + m.text()); });
  await p.goto(url);
  return p;
}
const foto = (p, nom, ple) => p.waitForTimeout(350).then(() => p.screenshot({ path: path.join(SORTIDA, nom + '.png'), fullPage: !!ple }));
const tanca = () => tancaServidor(W, DIR);

const X = createRequire(import.meta.url)('../js/club.js');
const G = createRequire(import.meta.url)('../js/gestio.js');
const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const AVUI = dia(0);
const nouEquip = tid => ({ id: tid, equip: { nom: '', categoria: '' }, jugadors: [], events: [], quotes: [], directe: null });

try {
  // ---------------------------------------------------------------- el club (la presidenta, des de Node)
  const CA = { club: { nom: 'C.E. Exemple', escut: null, telefon: '930000000' }, exercicis: [], sessions: [], equips: [
    { id: 'eqaleva', o: 0, equip: { nom: 'C.E. Exemple', categoria: 'Aleví A', alCamp: 7, parts: 2, minutsPart: 25 }, directe: null,
      jugadors: [{ id: 'jmarc01', nom: 'Marc Roca', dorsal: '7', telefon: '600111222' }, { id: 'jbiel01', nom: 'Biel Puig', dorsal: '4', telefon: '600333444' }],
      events: [
        { id: 'evp1', tipus: 'partit', data: dia(10), hora: '10:00', rival: 'U.E. Inventada', lloc: 'Camp Municipal', casa: true, convocats: ['jmarc01', 'jbiel01'], assistencia: {}, partit: null, nota: 'Quedem 30 minuts abans' },
        { id: 'evp2', tipus: 'partit', data: dia(17), hora: '11:00', rival: 'Penya Fictícia', lloc: '', casa: false, convocats: ['jbiel01'], assistencia: {}, partit: null },
        { id: 'eve1', tipus: 'entreno', data: dia(7), hora: '18:00', lloc: 'Camp 2', convocats: [], assistencia: {}, partit: null }],
      quotes: [{ id: 'q1', nom: 'Desembre', import: 30, pagat: { jbiel01: 1 } }] }],
    tresoreria: { config: {}, mandats: {}, remeses: [], campanyes: [] } };
  const SA = await X.iniciaClub(CLUB, undefined, { login: 'presidencia', nom: 'Presidència', contrasenya: 'falco-2026-club' }, CA);
  const A = X.motor({ S: () => SA, club: () => CA, nouEquip, familia: (t, j) => G.vistaFamilia(CA.club, t, j, AVUI) });
  await A.sincronitza();
  const acc = await X.creaFamilia(SA, 'eqaleva', 'jmarc01', 'Família Roca');
  CA.equips[0].jugadors[0].familia = true;
  const par = await X.parellInscripcio();
  CA.tresoreria.campanyes.push({ id: 'camp2728', nom: 'Temporada 2027-28', equip: 'eqaleva', iban: true, obert: true, pub: par.pub, priv: par.priv, creat: Date.now() });
  await A.sincronitza();
  await X.obreCampanya(SA, 'camp2728', true);

  // ---------------------------------------------------------------- la família obre l'enllaç al mòbil
  const enllacF = X.enllacFamilia(WEB, CLUB, acc);
  const F = await pagina(enllacF);
  await F.waitForSelector('#v-familia.on h2:has-text("Marc Roca")', { timeout: 20000 });
  const tF = await F.textContent('#v-familia');
  ok(!(await F.locator('#nav').isVisible()), 'la família no veu les pestanyes de l\'entrenador');
  ok(tF.includes('U.E. Inventada') && tF.includes('Penya Fictícia') && tF.includes('Entrenament') && tF.includes('Quedem 30 minuts abans'), 'veu els partits i l\'entrenament amb la nota');
  ok(await F.locator('#v-familia .ev-fam:has-text("Penya Fictícia") .xip:has-text("No convocat")').count() === 1, 'i on no és convocat');
  ok(tF.includes('Desembre') && !tF.includes('Biel') && !tF.includes('600333444'), 'les seves quotes i res dels altres');
  await foto(F, 'f01-familia', true);
  await F.click('#v-familia .ev-fam:has-text("U.E. Inventada") button:has-text("No hi anirà")');
  await F.fill('.dialeg input', 'Té febre');
  await F.click('.dialeg button:has-text("Envia")');
  await F.waitForSelector('#v-familia .ev-fam:has-text("U.E. Inventada") :text("Motiu: Té febre")', { timeout: 15000 });
  await F.click('#v-familia .ev-fam:has-text("Entrenament") button:has-text("Hi anirà")');
  await F.waitForTimeout(1500);
  await foto(F, 'f02-familia-respon', true);
  await A.sincronitza();
  ok(CA.respostes && CA.respostes['eqaleva:jmarc01:evp1'] && CA.respostes['eqaleva:jmarc01:evp1'].va === false && CA.respostes['eqaleva:jmarc01:evp1'].nota === 'Té febre', 'la resposta arriba al club');
  ok(CA.respostes['eqaleva:jmarc01:eve1'] && CA.respostes['eqaleva:jmarc01:eve1'].va === true, 'també la de l\'entrenament');
  await F.goto(WEB);
  await F.waitForSelector('#v-familia.on h2:has-text("Marc Roca")', { timeout: 20000 });
  ok(true, 'en tornar a obrir l\'app, la família hi entra directament');

  // ---------------------------------------------------------------- inscripció en línia (una altra família)
  const enllacI = WEB + '#ins=' + encodeURIComponent(CLUB) + '&c=camp2728&k=' + par.pub + '&n=' + encodeURIComponent('C.E. Exemple') + '&t=' + encodeURIComponent('Temporada 2027-28') + '&i=1';
  const I = await pagina(enllacI);
  await I.waitForSelector('#v-inscripcio.on h2:has-text("Inscripció")');
  const camp = t => I.locator(`#v-inscripcio .camp:has(label:text-is("${t}")) input, #v-inscripcio .camp:has(label:text-is("${t}")) textarea`).first();
  await camp('Nom i cognoms').fill('Laia Font Serra');
  await camp('Data de naixement').fill('2016-04-03');
  await camp('Talla de roba').fill('10');
  await camp('Salut').fill('Al·lèrgia a la penicil·lina');
  await camp('Pare, mare o tutor').fill('Anna Serra');
  await camp('Telèfon').fill('611222333');
  await camp('Correu').fill('anna@exemple.cat');
  await I.click('#v-inscripcio .segments button:has-text("Sí")');
  await camp('IBAN').fill('ES79 2100 0813 6101 2345 6789');
  ok((await I.textContent('#v-inscripcio')).includes('IBAN correcte'), 'comprova l\'IBAN mentre l\'escriu');
  await I.locator('#v-inscripcio .check-fila input').nth(0).check();
  await I.locator('#v-inscripcio .check-fila input').nth(1).check();
  await foto(I, 'f03-inscripcio', true);
  await I.click('#v-inscripcio button:has-text("Envia la inscripció")');
  await I.waitForSelector('#v-inscripcio :text("Inscripció enviada")', { timeout: 15000 });
  await foto(I, 'f04-inscripcio-enviada');
  const ins = await X.inscripcions(SA);
  ok(ins.length === 1 && !ins[0].dada.includes('Laia') && (await X.desxifraInscripcio(par.priv, ins[0].dada)).jugador.nom === 'Laia Font Serra', 'arriba xifrada i la junta la pot llegir');

  // ---------------------------------------------------------------- la presidenta, al seu mòbil
  const P = await pagina(WEB + '#club=' + encodeURIComponent(CLUB) + '&u=presidencia');
  await P.waitForSelector('.dialeg h3:has-text("Entra al club")');
  await P.fill('.dialeg input[type=password]', 'falco-2026-club');
  await P.click('.dialeg button:has-text("Entra")');
  await P.waitForFunction(() => !document.querySelector('.dialeg-fons'), null, { timeout: 30000 });
  await anar(P, 'club');
  await seccio(P, 'Inscripcions');
  await P.waitForSelector('#v-club :text("Temporada 2027-28")');
  await P.click('#v-club button:has-text("Mira-les")');
  await P.waitForSelector('#v-club .ins-rebuda:has-text("Laia Font Serra")', { timeout: 15000 });
  ok((await P.textContent('#v-club .ins-rebuda')).includes('penicil'), 'la junta veu la inscripció (amb la salut)');
  await foto(P, 'f05-inscripcions', true);
  await P.click('#v-club .ins-rebuda button:has-text("Afegeix-lo")');
  await P.click('.dialeg button:has-text("Afegeix-lo")');
  await P.waitForTimeout(3500);
  await A.sincronitza();
  const laia = CA.equips[0].jugadors.find(j => j.nom === 'Laia Font Serra');
  ok(laia && laia.tutor === 'Anna Serra' && laia.telefon === '611222333' && laia.correu === 'anna@exemple.cat' && laia.docs.naixement === '2016-04-03' && laia.docs.imatge === 'si', 'fitxa nova a l\'equip amb les dades de la família');
  ok(laia && CA.tresoreria.mandats['eqaleva:' + laia.id] && CA.tresoreria.mandats['eqaleva:' + laia.id].iban === 'ES7921000813610123456789', 'i la domiciliació a la tresoreria');
  ok(!(await X.inscripcions(SA)).length, 'la inscripció tramitada s\'esborra del servidor');

  // la resposta de la família, a la convocatòria
  await anar(P, 'calendari');
  ok((await P.textContent('#v-calendari .item:has-text("U.E. Inventada")')).includes('0 sí · 1 no'), 'al calendari: quantes famílies han respost');
  await P.click('#v-calendari .item:has-text("U.E. Inventada")');
  ok((await P.textContent('.dialeg .check-fila:has-text("Marc Roca")')).includes('No hi va · Té febre'), 'a la convocatòria: qui no hi va i per què');
  ok(await P.locator('.dialeg label:has-text("Avisa les famílies al mòbil")').count() === 1, 'i es poden avisar les famílies');
  await foto(P, 'f06-convocatoria-respostes', true);
  await P.click('.dialeg .boto-ic');

  // calendari de la FCF (text enganxat de la pàgina de resultats)
  await P.click('#v-calendari button:has-text("Importa de la FCF")');
  await P.fill('.dialeg textarea', 'JORNADA 12\n' + dia(30).split('-').reverse().join('/') + '\nC.E. EXEMPLE A\n' + dia(29).split('-').reverse().join('/') + '\n10:30\nU.E. INVENTADA B\nVEURE ACTA\nPENYA FICTICIA A\n' + dia(30).split('-').reverse().join('/') + '\n09:00\nC.E. EXEMPLE A\nVEURE ACTA\nALTRE EQUIP C\n' + dia(30).split('-').reverse().join('/') + '\n12:00\nUN ALTRE D\n');
  await P.click('.dialeg button:has-text("Continua")');
  await P.waitForSelector('.dialeg h3:has-text("Quin és el nostre equip?")');
  ok(await P.inputValue('.dialeg select') === 'C.E. EXEMPLE A', 'endevina quin és el nostre equip');
  await P.click('.dialeg button:has-text("Continua")');
  ok((await P.textContent('.dialeg')).includes('2 partits nous'), 'troba els 2 partits del nostre equip');
  await P.click('.dialeg button:has-text("Importa")');
  const cal = await P.textContent('#v-calendari');
  ok(cal.includes('U.E. INVENTADA B') && cal.includes('PENYA FICTICIA A') && !cal.includes('UN ALTRE D'), 'partits importats al calendari');
  await foto(P, 'f07-fcf', true);

  // enllaços per a les famílies que encara no en tenen
  await anar(P, 'plantilla');
  await P.click('#v-plantilla button:has-text("Enllaços per a les famílies")');
  await P.click('.dialeg button:has-text("Crea\'ls")');
  await P.waitForSelector('.dialeg .enllacos-wa', { timeout: 20000 });
  const llista = await P.textContent('.dialeg .enllacos-wa');
  ok(await P.locator('.dialeg .enllacos-wa .item').count() === 2 && llista.includes('Biel Puig') && llista.includes('Laia Font Serra') && !llista.includes('Marc Roca'), 'un enllaç per a cada família que no en tenia');
  await foto(P, 'f08-enllacos');
  await P.click('.dialeg .boto-ic');

  // ajustos: còpies del servidor i quant a
  await anar(P, 'ajustos');
  await P.waitForSelector('#ajustos-sinc button:has-text("Còpies de seguretat")', { timeout: 15000 });
  await P.click('#ajustos-sinc button:has-text("Còpies de seguretat")');
  await P.waitForSelector('.dialeg h3:has-text("Còpies de seguretat del servidor")');
  await P.click('.dialeg button:has-text("Fes-ne una ara")');
  await P.waitForSelector('.dialeg .llista .item', { timeout: 15000 });
  ok(await P.locator('.dialeg .llista .item').count() >= 1, 'còpies de seguretat del servidor');
  await foto(P, 'f09-copies');
  await P.click('.dialeg .boto-ic');
  const quant = await P.textContent('#ajustos-quant');
  ok(/Versió \d+\.\d+\.\d+/.test(quant) && /Servidor del club: versió \d/.test(quant), 'quant a: versió de l\'app i del servidor');
  await P.click('#ajustos-quant button:has-text("Busca actualitzacions")');
  await P.waitForTimeout(3000);
  ok(/darrera versió|versió nova|connexió/.test(await P.textContent('#ajustos-quant')), 'busca actualitzacions');
  await foto(P, 'f10-quant-a', true);

  ok(!errors.length, 'sense errors a la consola' + (errors.length ? ': ' + errors.join(' | ') : ''));
} catch (e) { mal++; console.log('FALLA:', e.message.split('\n')[0]); }
finally { await nav.close(); srv.close(); tanca(); }
console.log(mal ? `\n${mal} proves fallades` : '\nTot correcte · captures a ' + SORTIDA);
process.exit(mal ? 1 : 0);
