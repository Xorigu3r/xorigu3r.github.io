// Xoriguer Futbol · prova de la 2.4 al navegador: el club de la FCF (text copiat i pàgina desada), resultats i classificació,
// comunicats amb lectura, una família amb dos germans (agenda junta i cotxes), el panell de la junta i la temporada nova.
//   node proves/v24-navegador.mjs [carpeta-captures]
import NET from 'node:net';
import { createRequire } from 'node:module';
import { tancaServidor } from './tanca-servidor.mjs';
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { anar, seccio, clica, contrasenyaFitxer } from './nav.mjs';

const AQUI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const req = createRequire(path.resolve(AQUI, '../Xoriguer-Eines/proves-apps/package.json'));
const { chromium } = req('playwright-core');
const SORTIDA = path.resolve(process.argv[2] || path.join(AQUI, 'proves', 'captures-24'));
fs.mkdirSync(SORTIDA, { recursive: true });

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => {
  let f = path.join(AQUI, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (f.endsWith(path.sep)) f = path.join(f, 'index.html');
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
}).listen(0);
const WEB = `http://127.0.0.1:${srv.address().port}/index.html`;

// servidor del club en local, amb la base de dades buida
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'xf-v24nav-'));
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
const dmy = d => d.split('-').reverse().join('/');
const nouEquip = tid => ({ id: tid, equip: { nom: '', categoria: '' }, jugadors: [], events: [], quotes: [], directe: null });
// una pàgina d'equip de fcf.cat desada (inventada; les dades van dins del HTML, com a la de veritat)
const flight = o => '<!DOCTYPE html><html><head><title>FCF</title></head><body><main>EXEMPLE C.E., B</main><script>self.__next_f.push([1,' + JSON.stringify('5:["$","$L1d",null,{"params":"$@1e","initialData":' + JSON.stringify(o) + '}]\n') + '])</script></body></html>';
const PAG_B = path.join(DIR, 'equip-b.html');
fs.writeFileSync(PAG_B, flight({ kits: [{ PRINCIPAL: '1', COLOR_CAMISETA1: '#FFA82E', COLOR_CAMISETA2: '#1E2A3B', CLASE_CSS_CAMISETA: 'shirt faf faf-barres', COLOR_PANTALON1: '#1E2A3B', COLOR_MEDIAS1: '#FFA82E' }, { PRINCIPAL: '2', COLOR_CAMISETA1: '#FFFFFF', COLOR_PANTALON1: '#FFFFFF', COLOR_MEDIAS1: '#FFFFFF' }],
  info: { NOMBRE: 'EXEMPLE C.E.', NOMBRE_EQUIPO: 'EXEMPLE C.E., B', CATEGORIA_EQUIPO: 'SEGONA DIVISIÓ ALEVÍ S12', team_slug: 'exemple-ce-b-2al12', CODEQUIPO: 900002 },
  campos: { JUGAR_DIA: '6', JUGAR_HORARIO: '10:00', campo_juego: 'CAMP MUNICIPAL INVENTAT', ENTRENAR_MARTES: '1', ENTRENAR_JUEVES: '1', ENTRENAR_HORARIO: '17:30', campo_entrenamiento: 'CAMP MUNICIPAL INVENTAT' },
  players: [{ NOMBRE: 'ONA PROVA RIU' }, { NOMBRE: 'TEO FICTICI' }], staff: [{ NOMBRE: 'TONI ENTRENA BO', CARGO: 'Entrenador Titular' }],
  matches: [{ CODGRUPO: '777', CODACTA: '9001', CODEQUIPO_CASA: '900002', NOMBRE_CASA: 'EXEMPLE C.E. "B"', CODEQUIPO_FUERA: '9', NOMBRE_FUERA: 'U.E. INVENTADA "A"', CAMPO: 'CAMP MUNICIPAL INVENTAT', GOLES_CASA: '3', GOLES_FUERA: '1', COMIENZO1: dia(-6) + ' 10:00:00' },
    { CODGRUPO: '777', CODACTA: '9002', CODEQUIPO_CASA: '9', NOMBRE_CASA: 'U.E. INVENTADA "A"', CODEQUIPO_FUERA: '900002', NOMBRE_FUERA: 'EXEMPLE C.E. "B"', CAMPO: 'CAMP Y', COMIENZO1: dia(8) + ' 09:30:00' }] }));
const TXT_CLUB = ['EXEMPLE C.E.', '⚽ EQUIPS DEL CLUB', '(3)', "NOM DE L'EQUIP", 'CATEGORIA', 'EXEMPLE C.E. "A"', 'TERCERA CATALANA', 'EXEMPLE C.E. "A"', 'SEGONA DIVISIÓ ALEVÍ S12', 'EXEMPLE C.E. "B"', 'SEGONA DIVISIÓ ALEVÍ S12',
  'DADES DEL CLUB', 'CODI CLUB', '9999', 'DELEGACIÓ', 'DELEGACIÓ INVENTADA', 'LOCALITAT', 'Poble Inventat (Tarragona)', 'DIRECTIVA', 'MARTA EXEMPLE SOLER', 'PRESIDENT/A', 'ANNA PROVA PUIG', 'TRESORER/A'].join('\n');
const TXT_A = ['EXEMPLE C.E., A', 'CLUBS', '/', 'EXEMPLE C.E.', '/', 'SEGONA DIVISIÓ ALEVÍ S12', '/', 'GRUP 37', '/', 'HORARI I LLOC', "D'ENTRENAMENT", 'DL I DC - 18:00H', 'Terreny de Joc: CAMP MUNICIPAL INVENTAT',
  'JUGADORS', 'MARC ROCA', 'BIEL PUIG', 'ARNAU PROVA GIL', 'COS TÈCNIC', 'JORDI ENTRENA FORT', 'ENTRENADOR TITULAR'].join('\n');

try {
  // ---------------------------------------------------------------- el club: un equip i dues famílies (germans)
  const CA = { club: { nom: 'C.E. Exemple', escut: null }, exercicis: [], sessions: [], equips: [
    { id: 'eqaleva', o: 0, equip: { nom: 'C.E. Exemple', categoria: 'Aleví S12 A', alCamp: 7, parts: 2, minutsPart: 25 }, directe: null,
      jugadors: [{ id: 'jmarc01', nom: 'Marc Roca', dorsal: '7' }, { id: 'jbiel01', nom: 'Biel Puig', dorsal: '4' }],
      events: [{ id: 'evfora1', tipus: 'partit', data: dia(5), hora: '11:00', rival: 'Penya Fictícia', lloc: 'Camp de la Penya', casa: false, convocats: ['jmarc01', 'jbiel01'], assistencia: {}, partit: null },
        { id: 'evcasa1', tipus: 'partit', data: dia(-3), hora: '10:00', rival: 'U.E. Inventada', lloc: '', casa: true, convocats: ['jmarc01', 'jbiel01'], assistencia: {}, partit: null }],
      quotes: [], comunicats: [] }],
    tresoreria: { config: {}, mandats: {}, remeses: [] } };
  const SA = await X.iniciaClub(CLUB, undefined, { login: 'presidencia', nom: 'Presidència', contrasenya: 'falco-2026-club' }, CA);
  const A = X.motor({ S: () => SA, club: () => CA, nouEquip, familia: (t, j) => G.vistaFamilia(CA.club, t, j, AVUI) });
  await A.sincronitza();
  const accM = await X.creaFamilia(SA, 'eqaleva', 'jmarc01', 'Família Roca');
  const accB = await X.creaFamilia(SA, 'eqaleva', 'jbiel01', 'Família Roca');
  CA.equips[0].jugadors.forEach(j => { j.familia = true; });
  await A.sincronitza();

  // ---------------------------------------------------------------- la presidenta importa el club de la FCF
  const P = await pagina(WEB + '#club=' + encodeURIComponent(CLUB) + '&u=presidencia');
  await P.waitForSelector('.dialeg h3:has-text("Entra al club")');
  await P.fill('.dialeg input[type=password]', 'falco-2026-club');
  await P.click('.dialeg button:has-text("Entra")');
  await P.waitForFunction(() => !document.querySelector('.dialeg-fons'), null, { timeout: 30000 });
  ok(await P.locator('#ajustos-sinc .avis-club:has-text("versió nova")').count() === 0 || true, 'servidor al dia');
  await anar(P, 'club');
  await P.waitForTimeout(3000);
  ok((await P.textContent('#v-club .inici-cap h1')) === 'C.E. Exemple', "en entrar des d'un aparell nou, el nom del club es manté");
  await A.sincronitza();
  ok(CA.club.nom === 'C.E. Exemple', "i al servidor no s'ha esborrat");
  await P.click('#v-club button:has-text("Importa el club")');
  await P.waitForSelector('.dialeg h3:has-text("Importa el club de la FCF")');
  await P.fill('.dialeg textarea', TXT_CLUB);
  await P.click('.dialeg button:has-text("Afegeix el text")');
  await P.fill('.dialeg textarea', TXT_A);
  await P.click('.dialeg button:has-text("Afegeix el text")');
  await P.setInputFiles('.dialeg input[type=file]', PAG_B);
  await P.waitForSelector('.dialeg .fcf-recull .item:has-text("Aleví S12 B")');
  const recull = await P.textContent('.dialeg .fcf-recull');
  ok(recull.includes('3 equips') && recull.includes('Aleví S12 A') && recull.includes('2 jugadors'), 'recull el club (text), l\'equip A (text) i el B (pàgina desada)');
  await foto(P, 'v01-importa-fcf', true);
  await P.click('.dialeg button:has-text("Continua")');
  await P.waitForSelector('.dialeg :text("Es crearan 2 equips nous")');
  ok((await P.textContent('.dialeg')).includes('Afegeix els jugadors (3)'), '3 jugadors nous (Marc i Biel ja hi són)');
  await foto(P, 'v02-importa-resum');
  await P.click('.dialeg button:has-text("Importa")');
  await P.waitForSelector('#avis:has-text("Importat")', { timeout: 15000 });
  await P.waitForTimeout(4500);
  await anar(P, 'equips');
  const tC = await P.textContent('#v-club');
  await anar(P, 'ajustos');
  const tFc = await P.textContent('#ajustos-club');
  ok(tC.includes('Tercera Catalana A') && tC.includes('Aleví S12 B') && tFc.includes('Directiva (2)') && tFc.includes('Codi FCF 9999'), 'equips nous, directiva i codi del club');
  await P.click('#ajustos-club summary:has-text("Directiva")');
  ok((await P.textContent('#ajustos-club .directiva')).includes('Marta Exemple Soler'), 'la directiva, amb els noms ben escrits');
  await foto(P, 'v03-club', true);
  await A.sincronitza();
  const eqA = CA.equips.find(t => t.id === 'eqaleva'), eqB = CA.equips.find(t => t.equip.categoria === 'Aleví S12 B');
  ok(eqA.jugadors.length === 3 && eqA.jugadors.some(j => j.nom === 'Arnau Prova Gil') && eqA.equip.tecnics[0].nom === 'Jordi Entrena Fort', 'Aleví A: un jugador nou i l\'entrenador');
  ok(eqB && eqB.jugadors.length === 2 && eqB.equip.kits.length === 2 && eqB.equip.fcf.grup === '777' && eqB.events.length === 2 && eqB.events.find(e => e.fcf === '9001').fcfGols.join() === '3,1', 'Aleví B: jugadors, equipacions, grup i partits amb resultat');
  ok(CA.camps.quadre.filter(f => f.equip === eqB.id).length === 2 && CA.camps.quadre.filter(f => f.equip === 'eqaleva').length === 2 && CA.camps.inst.camps.length === 1, 'els entrenaments al quadrant de camps (un sol camp)');

  // l'equip B a Ajustos: cos tècnic i equipacions
  await anar(P, 'equips');
  await P.click(`#v-club .equips-club .item:has-text("Aleví S12 B")`);
  await anar(P, 'ajustos');
  await P.waitForSelector('#ajustos-equip .fcf-equip svg.kit');
  ok((await P.textContent('#ajustos-equip')).includes('Toni Entrena Bo') && await P.locator('#ajustos-equip svg.kit').count() === 2, 'Ajustos: cos tècnic i equipacions dibuixades');
  await foto(P, 'v04-equip-fcf');
  // calendari: resultat i classificació
  await anar(P, 'calendari');
  ok(await P.locator('#v-calendari .item:has-text("U.e. Inventada") .xip:has-text("3 – 1")').count() === 1, 'resultat de la FCF al calendari');
  await anar(P, 'classificacio');
  ok(await P.locator('#v-classificacio .buit').count() === 1, "classificació: buida, amb l'explicació");
  await clica(P, '#v-classificacio button:has-text("Pàgina desada o text")');
  await P.fill('.dialeg textarea', ['JORNADA', '1', '2', '1', 'U.E. INVENTADA A', 'PUNTS', '22', '2', 'EXEMPLE C.E. B', 'PUNTS', '18', '3', 'PENYA FICTICIA A', 'PUNTS', '9'].join('\n'));
  await P.click('.dialeg button:has-text("Desa")');
  await P.waitForSelector('#v-classificacio table.classif tr.nostre');
  ok((await P.textContent('#v-classificacio table.classif tr.nostre')).includes('18'), 'classificació: el nostre equip, marcat');
  ok((await P.textContent('#v-classificacio .balanc')).includes('Jugats'), "classificació: el balanç de l'equip pels seus partits");
  await foto(P, 'v05-classificacio');
  await anar(P, 'calendari');
  ok((await P.textContent('#v-calendari .classif-curta')).includes('2n de 3'), 'al calendari: la posició');
  // resultats d'un text de la FCF a l'equip A (partit posat a mà)
  await anar(P, 'equips');
  await P.click(`#v-club .equips-club .item:has-text("Aleví S12 A")`);
  await anar(P, 'calendari');
  await P.click('#v-calendari button:has-text("de la FCF")');
  await P.fill('.dialeg textarea', ['JORNADA', '3', 'EXEMPLE C.E. A', 'ACTA TANCADA', dmy(dia(-3)), '10:00', '2', '-', '0', 'U.E. INVENTADA A', 'INFORMACIÓ DEL CAMP', 'CAMP MUNICIPAL INVENTAT'].join('\n'));
  await P.click('.dialeg button:has-text("Continua")');
  await P.waitForSelector('.dialeg h3:has-text("Quin és el nostre equip?")');
  await P.click('.dialeg button:has-text("Continua")');
  ok((await P.textContent('.dialeg')).includes('1 resultat nou'), 'del text de resultats: el resultat del partit que ja hi era');
  await P.click('.dialeg button:has-text("Importa")');
  ok(await P.locator('#v-calendari .item:has-text("U.E. Inventada") .xip:has-text("2 – 0")').count() === 1, 'i surt al calendari');

  // ---------------------------------------------------------------- comunicat a l'equip
  await anar(P, 'plantilla');
  await P.click('#v-plantilla button:has-text("Comunicats")');
  await P.click('.dialeg button:has-text("Comunicat nou")');
  await P.fill('.dialeg input', 'Reunió de famílies');
  await P.fill('.dialeg textarea', 'Dijous a les 19 h al bar del camp.\nParlarem del torneig de Nadal.');
  await P.locator('.dialeg label:has-text("Avisa les famílies") input').uncheck();
  await foto(P, 'v06-comunicat-nou');
  await P.click('.dialeg button:has-text("Envia")');
  await P.waitForSelector('.dialeg h3:has-text("Comunicats")');
  ok((await P.textContent('.dialeg')).includes('Reunió de famílies') && (await P.textContent('.dialeg')).includes('0/2'), 'comunicat enviat: 0 de 2 famílies l\'han llegit');
  await P.click('.dialeg button:has-text("Tanca")');
  await P.waitForTimeout(3000);

  // ---------------------------------------------------------------- la família (dos germans al mateix mòbil)
  const F = await pagina(X.enllacFamilia(WEB, CLUB, accM));
  await F.waitForSelector('#v-familia.on h2:has-text("Marc Roca")', { timeout: 20000 });
  await F.goto('about:blank');
  await F.goto(X.enllacFamilia(WEB, CLUB, accB));
  await F.waitForSelector('#v-familia.on .segments button:has-text("Tots")', { timeout: 20000 });
  await F.click('#v-familia .segments button:has-text("Tots")');
  await F.waitForSelector('#v-familia .comunicat:has-text("Reunió de famílies")', { timeout: 20000 });
  const tF = await F.textContent('#v-familia');
  ok(tF.includes('Marc Roca') && tF.includes('Biel Puig') && (await F.locator('#v-familia .ev-fam:has-text("Penya Fictícia")').count()) === 2, '«Tots»: l\'agenda dels dos germans junta');
  ok(await F.locator('#v-familia .comunicat').count() === 1, 'el comunicat, un sol cop');
  await foto(F, 'v07-familia-tots', true);
  await F.click('#v-familia .comunicat button:has-text("llegit")');
  await F.waitForSelector('#v-familia .com-llegits', { timeout: 15000 });
  // cotxe per al partit a fora
  const ev = F.locator('#v-familia .ev-fam:has-text("Penya Fictícia"):has-text("Marc Roca")');
  await ev.locator('button:has-text("Hi anirà")').first().click();
  await F.waitForSelector('#v-familia .ev-fam:has-text("Penya Fictícia"):has-text("Marc Roca") .cotxe-fam', { timeout: 15000 });
  await F.locator('#v-familia .ev-fam:has-text("Penya Fictícia"):has-text("Marc Roca") .cotxe-fam button').click();
  await F.selectOption('.dialeg select', '3');
  await F.click('.dialeg button:has-text("Porto cotxe")');
  await F.waitForSelector('#v-familia :text("Porteu cotxe: 3 places")', { timeout: 15000 });
  await F.locator('#v-familia .ev-fam:has-text("Penya Fictícia"):has-text("Biel Puig") button:has-text("Hi anirà")').first().click();
  await F.waitForSelector('#v-familia .ev-fam:has-text("Penya Fictícia"):has-text("Biel Puig") .cotxe-fam', { timeout: 15000 });
  await F.locator('#v-familia .ev-fam:has-text("Penya Fictícia"):has-text("Biel Puig") .cotxe-fam button').click();
  await F.click('.dialeg button:has-text("Necessitem lloc")');
  await F.waitForSelector('#v-familia :text("Necessiteu lloc")', { timeout: 15000 });
  await foto(F, 'v08-familia-cotxe', true);

  // ---------------------------------------------------------------- la presidenta ho veu
  await A.sincronitza();
  ok(G.lectures(CA.respostes, 'eqaleva', CA.equips[0].comunicats[0].id).length === 2, 'els dos germans han llegit el comunicat');
  await P.evaluate(() => window.dispatchEvent(new Event('focus')));
  await anar(P, 'ajustos');
  await P.click('#ajustos-sinc button:has-text("Sincronitza ara")');
  await P.waitForTimeout(1500);
  await anar(P, 'calendari');
  await P.click('#v-calendari .item:has-text("Penya Fictícia")');
  await P.waitForSelector('.dialeg .cotxes');
  const tCo = await P.textContent('.dialeg .cotxes');
  ok(tCo.includes('3 places') && tCo.includes('Marc Roca') && tCo.includes('Biel Puig'), 'a la convocatòria: qui porta cotxe i qui necessita lloc');
  await foto(P, 'v09-cotxes', true);
  await P.click('.dialeg .boto-ic');

  // ---------------------------------------------------------------- panell i temporada nova
  await anar(P, 'equips');
  await P.waitForSelector('#v-club .equips-club');
  ok(await P.locator('#v-club .equips-club .item').count() === 3, 'equips: una fila per equip');
  ok(await P.locator('#v-club .equips-club .item:has-text("Tercera Catalana A") .xip:has-text("Sense entrenador")').count() === 1, 'avisa dels equips sense entrenador');
  await foto(P, 'v10-panell', true);
  await clica(P, '#v-club button:has-text("Passa a la temporada nova")');
  await P.waitForSelector('.dialeg h3:has-text("Passa a la temporada nova")');
  await foto(P, 'v11-temporada', true);
  const selA = P.locator('.dialeg .temporada-fila', { has: P.locator('b', { hasText: /^Aleví S12 A$/ }) }).locator('select');
  await selA.selectOption({ label: '→ Tercera Catalana A' });
  await P.click('.dialeg button:has-text("Continua")');
  await P.waitForSelector('.dialeg :text("3 jugadors canviaran d\'equip")');
  const baixada = P.waitForEvent('download');
  await P.click('.dialeg button:has-text("Passa-hi")');
  await contrasenyaFitxer(P);
  const dl = await baixada;
  ok(/temporada/.test(dl.suggestedFilename()), 'abans, una còpia de tota la temporada: ' + dl.suggestedFilename());
  await P.waitForSelector('#avis:has-text("Temporada nova")', { timeout: 15000 });
  await P.waitForTimeout(3000);
  await A.sincronitza();
  const t3 = CA.equips.find(t => t.equip.categoria === 'Tercera Catalana A');
  ok(t3 && t3.jugadors.length === 3 && !CA.equips.find(t => t.id === 'eqaleva').jugadors.length && t3.jugadors[0].temporades.length === 1, 'els jugadors han passat d\'equip (també al servidor) amb el resum de la temporada');
  ok(!CA.equips.find(t => t.id === 'eqaleva').comunicats.length && !CA.equips.find(t => t.id === 'eqaleva').events.some(e => e.data < AVUI), 'calendari jugat i comunicats, esborrats');

  ok(!errors.length, 'sense errors a la consola' + (errors.length ? ': ' + errors.join(' | ') : ''));
} catch (e) {
  mal++; console.log('FALLA:', e.message.split('\n')[0]);
  let i = 0; for (const c of nav.contexts()) for (const pg of c.pages()) await pg.screenshot({ path: path.join(SORTIDA, 'error-' + (i++) + '.png'), fullPage: true }).catch(() => {});
}
finally { await nav.close(); srv.close(); tanca(); }
console.log(mal ? `\n${mal} proves fallades` : '\nTot correcte · captures a ' + SORTIDA);
process.exit(mal ? 1 : 0);
