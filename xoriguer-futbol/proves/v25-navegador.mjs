// Xoriguer Futbol · prova de la 2.5 al navegador: autorització signada amb el dit (dos germans), voluntaris, acta,
// calendari .ics per a la família, comptabilitat del club i un campus amb places i llista d'espera.
//   node proves/v25-navegador.mjs [carpeta-captures]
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
const SORTIDA = path.resolve(process.argv[2] || path.join(AQUI, 'proves', 'captures-25'));
fs.mkdirSync(SORTIDA, { recursive: true });

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => {
  let f = path.join(AQUI, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (f.endsWith(path.sep)) f = path.join(f, 'index.html');
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
}).listen(0);
const WEB = `http://127.0.0.1:${srv.address().port}/index.html`;

// servidor del club en local, amb la base de dades buida
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'xf-v25nav-'));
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

try {
  // ---------------------------------------------------------------- el club: un equip amb dos germans i un partit a casa
  const CA = { club: { nom: 'C.E. Exemple', escut: null }, exercicis: [], sessions: [], equips: [
    { id: 'eqaleva', o: 0, equip: { nom: 'C.E. Exemple', categoria: 'Aleví S12 A', alCamp: 7, parts: 2, minutsPart: 25 }, directe: null,
      jugadors: [{ id: 'jmarc01', nom: 'Marc Roca', dorsal: '7' }, { id: 'jbiel01', nom: 'Biel Puig', dorsal: '4' }],
      events: [{ id: 'evcasa1', tipus: 'partit', data: dia(4), hora: '10:00', rival: 'U.E. Inventada', lloc: 'Camp Municipal Inventat', casa: true, convocats: ['jmarc01', 'jbiel01'], assistencia: {}, partit: null },
        { id: 'event2', tipus: 'entreno', data: dia(2), hora: '18:00', convocats: [], assistencia: {} }],
      quotes: [], comunicats: [] }],
    tresoreria: { config: {}, mandats: {}, remeses: [] } };
  const SA = await X.iniciaClub(CLUB, undefined, { login: 'presidencia', nom: 'Presidència', contrasenya: 'falco-2026-club' }, CA);
  const A = X.motor({ S: () => SA, club: () => CA, nouEquip, familia: (t, j) => G.vistaFamilia(CA.club, t, j, AVUI) });
  await A.sincronitza();
  ok((await X.info(CLUB)).versio >= 4, 'servidor del club, versió 4 o més');
  const accM = await X.creaFamilia(SA, 'eqaleva', 'jmarc01', 'Família Roca');
  const accB = await X.creaFamilia(SA, 'eqaleva', 'jbiel01', 'Família Roca');
  CA.equips[0].jugadors.forEach(j => { j.familia = true; });
  await A.sincronitza();

  const P = await pagina(WEB + '#club=' + encodeURIComponent(CLUB) + '&u=presidencia');
  await P.waitForSelector('.dialeg h3:has-text("Entra al club")');
  await P.fill('.dialeg input[type=password]', 'falco-2026-club');
  await P.click('.dialeg button:has-text("Entra")');
  await P.waitForFunction(() => !document.querySelector('.dialeg-fons'), null, { timeout: 30000 });
  await P.evaluate(() => { window.print = () => { window.__imprès = document.querySelector('.per-imprimir').innerText; }; });

  // ---------------------------------------------------------------- autorització signada
  await anar(P, 'plantilla');
  await P.click('#v-plantilla button:has-text("Comunicats")');
  await P.click('.dialeg button:has-text("Comunicat nou")');
  await P.fill('.dialeg input >> nth=0', 'Sortida a l\'estadi');
  await P.fill('.dialeg textarea', 'Dissabte anem a veure un partit. Cal l\'autorització.');
  await P.locator('.dialeg label:has-text("Demana una autorització signada") input').check();
  await P.locator('.dialeg label:has-text("Avisa les famílies") input').uncheck();
  await foto(P, 'w01-autoritzacio-nova');
  await P.click('.dialeg button:has-text("Envia")');
  await P.waitForSelector('.dialeg h3:has-text("Comunicats")');
  ok((await P.textContent('.dialeg')).includes('Sortida a l\'estadi'), 'autorització enviada');
  await P.click('.dialeg button:has-text("Tanca")');

  // ---------------------------------------------------------------- voluntaris al partit i acta
  await anar(P, 'calendari');
  await P.click('#v-calendari .item:has-text("U.E. Inventada")');
  await P.waitForSelector('.dialeg .voluntaris');
  await P.click('.dialeg .voluntaris button:has-text("Tasca")');
  await P.fill('.dialeg >> nth=1 >> input >> nth=0', 'Bar');
  await P.fill('.dialeg >> nth=1 >> input[type=number]', '2');
  await P.click('.dialeg >> nth=1 >> button:has-text("Afegeix")');
  await P.waitForSelector('.dialeg .voluntaris .item:has-text("Bar")');
  await foto(P, 'w02-voluntaris');
  await P.click('.dialeg button:has-text("Acta")');
  await P.waitForFunction(() => !!window.__imprès);
  const acta = await P.evaluate(() => window.__imprès);
  ok(acta.includes('U.E. Inventada') && acta.includes('Marc Roca') && acta.includes('Biel Puig'), 'acta del partit amb els convocats');
  await anar(P, 'ajustos');
  await P.click('#ajustos-sinc button:has-text("Sincronitza ara")');
  await P.waitForTimeout(2000);
  await A.sincronitza();
  const evS = CA.equips[0].events.find(e => e.id === 'evcasa1');
  ok(evS.tasques && evS.tasques[0].nom === 'Bar' && CA.equips[0].comunicats[0].signa === true, 'la tasca i l\'autorització arriben al servidor (' + JSON.stringify(evS.tasques) + ')');

  // ---------------------------------------------------------------- la família: signa, s'apunta al bar i baixa el calendari
  const F = await pagina(X.enllacFamilia(WEB, CLUB, accM));
  await F.waitForSelector('#v-familia.on h2:has-text("Marc Roca")', { timeout: 20000 });
  await F.goto('about:blank');
  await F.goto(X.enllacFamilia(WEB, CLUB, accB));
  await F.waitForSelector('#v-familia.on .segments button:has-text("Tots")', { timeout: 20000 });
  await F.click('#v-familia .segments button:has-text("Tots")');
  await F.waitForSelector('#v-familia .comunicat.autoritzacio button:has-text("Signa-la")', { timeout: 20000 });
  ok(await F.locator('#v-familia .comunicat.autoritzacio').count() === 1, 'una sola autorització per als dos germans');
  await F.click('#v-familia .comunicat.autoritzacio button:has-text("Signa-la")');
  await F.waitForSelector('.dialeg canvas.firma');
  ok((await F.textContent('.dialeg')).includes('Marc Roca') && (await F.textContent('.dialeg')).includes('Biel Puig'), 'signa per als dos germans alhora');
  await F.click('.dialeg button:has-text("Autoritzo")');
  await F.fill('.dialeg input >> nth=0', 'Mare de Prova');
  const cv = await F.locator('.dialeg canvas.firma').boundingBox();
  await F.mouse.move(cv.x + 20, cv.y + cv.height * 0.7); await F.mouse.down();
  for (let k = 1; k <= 12; k++) await F.mouse.move(cv.x + 20 + k * (cv.width - 40) / 12, cv.y + cv.height * (k % 2 ? 0.3 : 0.7));
  await F.mouse.up();
  await foto(F, 'w03-signa');
  await F.click('.dialeg button:has-text("Signa i envia")');
  await F.waitForSelector('#v-familia summary:has-text("Comunicats llegits")', { timeout: 20000 });
  await F.click('#v-familia summary:has-text("Comunicats llegits")');
  await F.waitForSelector('#v-familia .comunicat.autoritzacio .xip:has-text("Autoritzada")', { timeout: 20000 });
  ok((await F.textContent('#v-familia .comunicat.autoritzacio')).includes('Mare de Prova'), 'autorització signada');
  const vol = F.locator('#v-familia .ev-fam:has-text("U.E. Inventada"):has-text("Marc Roca") button:has-text("M\'hi apunto")');
  await vol.first().click();
  await F.locator('.dialeg label:has-text("Bar") input').check();
  await F.click('.dialeg button:has-text("Desa")');
  await F.waitForSelector('#v-familia :text("T\'hi has apuntat")', { timeout: 20000 });
  await foto(F, 'w04-familia', true);
  const bIcs = F.waitForEvent('download');
  await F.click('#v-familia button:has-text("Al calendari")');
  const ics = fs.readFileSync(await (await bIcs).path(), 'utf8');
  ok(/BEGIN:VCALENDAR/.test(ics) && ics.includes('U.E. Inventada') && (ics.match(/BEGIN:VEVENT/g) || []).length >= 2, 'calendari .ics per a la família');
  ok(ics.includes('SUMMARY:Marc · ') && ics.includes('SUMMARY:Biel · '), 'amb els partits dels dos germans');

  // ---------------------------------------------------------------- la junta ho veu
  await A.sincronitza();
  const sg = G.signatures(CA.respostes, 'eqaleva', CA.equips[0].comunicats[0].id);
  ok(sg.length === 2 && sg.every(s => s.si && s.nom === 'Mare de Prova' && /^data:image\/png;base64,/.test(s.firma)), 'la junta rep les dues signatures amb la firma');
  ok((G.voluntaris(CA.respostes, 'eqaleva', 'evcasa1')[CA.equips[0].events.find(e => e.id === 'evcasa1').tasques[0].id] || []).join() === 'jmarc01', 'i qui s\'ha apuntat al bar');
  await anar(P, 'ajustos');
  await P.click('#ajustos-sinc button:has-text("Sincronitza ara")');
  await P.waitForTimeout(1500);
  await anar(P, 'plantilla');
  await P.click('#v-plantilla button:has-text("Comunicats")');
  await P.click('.dialeg .item:has-text("Sortida a l\'estadi")');
  await P.waitForSelector('.dialeg img.firma-mini');
  ok(await P.locator('.dialeg img.firma-mini').count() === 2, 'la junta veu les dues firmes');
  await foto(P, 'w05-autoritzacio-junta', true);
  await P.evaluate(() => { window.__imprès = ''; });
  await P.click('.dialeg button:has-text("Imprimeix")');
  await P.waitForFunction(() => !!window.__imprès);
  ok((await P.evaluate(() => window.__imprès)).includes('Mare de Prova'), 'full d\'autoritzacions per imprimir');

  while (await P.locator('.dialeg button:has-text("Tanca")').count()) { await P.locator('.dialeg button:has-text("Tanca")').last().click(); await P.waitForTimeout(300); }
  // ---------------------------------------------------------------- comptabilitat
  await anar(P, 'club');
  await seccio(P, 'Comptes');
  await P.click('#v-club button:has-text("Ingrés")');
  await P.fill('.dialeg input >> nth=1', '1.250,50');
  await P.fill('.dialeg input >> nth=2', 'Subvenció de l\'Ajuntament');
  await P.click('.dialeg button:has-text("Desa")');
  await P.click('#v-club button:has-text("Despesa")');
  await P.fill('.dialeg input >> nth=1', '320');
  await P.fill('.dialeg input >> nth=2', 'Pilotes');
  await P.click('.dialeg button:has-text("Desa")');
  await P.waitForSelector('#v-club .item:has-text("Pilotes")');
  const tK = await P.textContent('#v-club .xifres');
  ok(tK.includes('1.250,50') && tK.includes('320') && tK.includes('930,50'), 'comptes: ingressos, despeses i saldo (' + tK.replace(/\s+/g, ' ') + ')');
  await foto(P, 'w06-comptes', true);
  await P.waitForTimeout(2500);
  await A.sincronitza();
  ok(CA.tresoreria.comptes && CA.tresoreria.comptes.moviments.length === 2, 'els moviments van xifrats a la tresoreria');

  // ---------------------------------------------------------------- campus amb places
  await seccio(P, 'Inscripcions');
  await P.click('#v-club button:has-text("Inscripció nova")');
  await P.click('.dialeg .segments button:has-text("Campus")');
  await P.click('.dialeg button:has-text("Setmana o torn")');
  await P.fill('.dialeg .opcio-fila input >> nth=0', 'Setmana 1');
  await P.fill('.dialeg .opcio-fila input[type=number]', '1');
  await foto(P, 'w07-campus-nou', true);
  await P.click('.dialeg button:has-text("Crea-la")');
  await P.waitForSelector('.dialeg h3:has-text("Enllaç d\'inscripció")');
  const enllac = WEB + (await P.inputValue('.dialeg textarea')).replace(/^[^#]*/, '');
  ok(/#ins=.+&y=campus/.test(enllac), 'enllaç del campus');
  await P.click('.dialeg button:has-text("Copia")').catch(() => {});
  const I = await pagina(enllac);
  await I.waitForSelector('#v-inscripcio :text("Queda 1 plaça")', { timeout: 20000 });
  const omple = async (pg, nom) => {
    await pg.locator('#v-inscripcio label:has-text("Setmana 1") input').check();
    const camps = pg.locator('#v-inscripcio .targeta input:not([type=checkbox]):not([type=radio])');
    await camps.nth(0).fill(nom); await camps.nth(1).fill('2015-04-03'); await camps.nth(3).fill('Tutor Inventat'); await camps.nth(4).fill('600000000');
    await pg.click('#v-inscripcio button:has-text("Sí")');
    await pg.locator('#v-inscripcio .targeta label.check-fila input').last().check();
    await pg.click('#v-inscripcio button:has-text("Envia la inscripció")');
  };
  await foto(I, 'w08-campus-formulari', true);
  await omple(I, 'Nena Prova');
  await I.waitForSelector('#v-inscripcio h2, #v-inscripcio :text("Gràcies")', { timeout: 20000 });
  const I2 = await pagina(enllac);
  await I2.waitForSelector('#v-inscripcio :text("Plena: llista d\'espera")', { timeout: 20000 });
  ok(true, 'el formulari diu que la setmana és plena');
  await omple(I2, 'Nen Prova');
  await I2.waitForSelector('#v-inscripcio :text("llista d\'espera")', { timeout: 20000 });
  await foto(I2, 'w09-llista-espera', true);
  ok((await I2.textContent('#v-inscripcio')).includes('Setmana 1'), 'la segona inscripció va a la llista d\'espera');
  await seccio(P, 'Comptes');
  await seccio(P, 'Inscripcions');
  await P.click('#v-club button:has-text("Mira-les")');
  await P.waitForSelector('#v-club .item:has-text("Campus"):has-text("2 inscrits")', { timeout: 20000 });
  await P.click('#v-club .item:has-text("Campus") .cos');
  await P.waitForSelector('.dialeg :text("Nen Prova")', { timeout: 20000 });
  const tCa = await P.textContent('.dialeg');
  ok(tCa.includes('Nena Prova') && tCa.includes('Nen Prova') && /espera/i.test(tCa), 'la junta veu el campus: una plaça i una a la llista d\'espera');
  await foto(P, 'w10-campus-junta', true);

  ok(!errors.length, 'sense errors a la consola' + (errors.length ? ': ' + errors.join(' | ') : ''));
} catch (e) {
  mal++; console.log('FALLA:', e.message.split('\n')[0]);
  let i = 0; for (const c of nav.contexts()) for (const pg of c.pages()) await pg.screenshot({ path: path.join(SORTIDA, 'error-' + (i++) + '.png'), fullPage: true }).catch(() => {});
}
finally { await nav.close(); srv.close(); tanca(); }
console.log(mal ? `\n${mal} proves fallades` : '\nTot correcte · captures a ' + SORTIDA);
process.exit(mal ? 1 : 0);
