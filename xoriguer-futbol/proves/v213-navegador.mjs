// Xoriguer Futbol · prova de la 2.13: l'app Entrenador (la PDA) i la del club. La presidenta crea l'entrenador (amb el QR),
// l'entrenador entra a l'app Entrenador, porta un partit en directe i el club ho veu; després el club li retira l'accés.
//   node proves/v213-navegador.mjs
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
const SORTIDA = path.resolve(process.argv[2] || path.join(AQUI, 'proves', 'captures-213'));
fs.mkdirSync(SORTIDA, { recursive: true });

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => {
  let f = path.join(AQUI, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (f.endsWith(path.sep)) f = path.join(f, 'index.html');
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
}).listen(0);
const WEB = `http://127.0.0.1:${srv.address().port}/index.html`;

// servidor del club en local, amb la base de dades buida
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'xf-ent-'));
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
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|versio.json/.test(m.text())) errors.push(idioma + ': ' + m.text()); });
  await p.goto(url);
  return p;
}
const foto = (p, nom, ple) => p.waitForTimeout(350).then(() => p.screenshot({ path: path.join(SORTIDA, nom + '.png'), fullPage: !!ple }));
const tanca = () => tancaServidor(W, DIR);

try {
  // ---------------------------------------------------------------- la presidenta (app del club)
  const A = await pagina(WEB);
  await anar(A, 'equips');
  await clica(A, '#v-club button:has-text("Enganxa la llista d\'equips")');
  await A.fill('.dialeg textarea', 'EQUIPS DEL CLUB\nC.E. EXEMPLE "A"\nSEGONA DIVISIÓ ALEVÍ S12\nC.E. EXEMPLE "B"\nSEGONA DIVISIÓ ALEVÍ S12');
  await A.click('.dialeg button:has-text("Afegeix")');
  await anar(A, 'plantilla');
  await A.click('text=Enganxa una llista de noms');
  await A.fill('.dialeg textarea', '1 Marc\n2 Pol\n3 Arnau\n4 Biel\n5 Jan\n6 Martí\n7 Pau\n8 Nil');
  await A.click('.dialeg button:has-text("Afegeix")');
  // 2.14: dades privades (només la junta)
  await A.click('#v-plantilla .llista-jugadors .item:has-text("Biel")');
  await A.fill('.dialeg input[type=email]', 'familia.biel@exemple.cat');
  await A.click('.dialeg button:has-text("Desa")');
  await anar(A, 'ajustos');
  await A.click('#ajustos-sinc button:has-text("Crea el servidor del club")');
  await A.click('.dialeg button:has-text("Prefereixo instal·lar-lo a mà")');
  const camps = A.locator('.dialeg input');
  await camps.nth(0).fill(CLUB);
  await camps.nth(1).fill('Presidència');
  await camps.nth(2).fill('presidencia');
  await camps.nth(3).fill('falco-2026-club');
  await camps.nth(4).fill('falco-2026-club');
  await A.click('.dialeg button:has-text("Connecta")');
  await A.waitForSelector('#v-usuaris.on .llista.usuaris', { timeout: 30000 });

  // entrenador nou: la invitació porta el QR de l'app Entrenador
  await A.click('#v-usuaris button:has-text("Usuari nou")');
  const u = A.locator('.dialeg input');
  await u.nth(0).fill('Joan Puig');
  await u.nth(1).fill('joan');
  await A.click('.dialeg button:has-text("Desa")');
  await A.waitForSelector('.dialeg .qr-caixa svg', { timeout: 20000 });
  const inv = await A.textContent('.dialeg pre.invitacio');
  const pw = (await A.textContent('.dialeg b.trenca')).trim();
  ok(inv.includes('/xoriguer-futbol/entrenador/#club=') && inv.includes('Usuari: joan') && !inv.includes(pw), 'invitació d\'entrenador: QR i enllaç a l\'app Entrenador, sense la contrasenya');
  await foto(A, 'e01-qr');
  await A.click('.dialeg button:has-text("Fet")');
  ok(await A.waitForSelector('#v-usuaris h2:has-text("Què veuen els entrenadors")', { timeout: 15000 }).then(() => true, () => false), 'usuaris: què veuen els entrenadors');
  await foto(A, 'e01b-privats');
  ok(await A.locator('#v-usuaris a[href$="guies/Guia-Junta.pdf"]').count() === 1 && await A.locator('#v-usuaris a[href$="guies/Guia-Entrenador.pdf"]').count() === 1, 'usuaris: les dues guies (PDF)');

  // ---------------------------------------------------------------- l'app Entrenador sense vincular
  const ENTW = WEB.replace('/index.html', '/entrenador/index.html');
  const J0 = await pagina(ENTW);
  await J0.waitForSelector('#v-vincula.on .vincula');
  ok(await J0.evaluate(() => document.documentElement.dataset.mode) === 'entrenador', 'app Entrenador: mode entrenador');
  ok((await J0.textContent('#v-vincula')).includes('Escaneja el QR'), 'sense vincular: només la pantalla per vincular');
  await foto(J0, 'e02-vincula');
  ok(await J0.locator('#v-vincula a[href$="guies/Guia-Entrenador.pdf"]').count() === 1, 'vincula: la guia per als entrenadors (PDF)');
  // la junta no hi pot entrar
  await J0.click('#v-vincula button:has-text("Entra amb l\'adreça i l\'usuari")');
  const v0 = J0.locator('.dialeg input');
  await v0.nth(0).fill(CLUB); await v0.nth(1).fill('presidencia'); await v0.nth(2).fill('falco-2026-club');
  await J0.click('.dialeg button:has-text("Entra")');
  await J0.waitForSelector('.dialeg h3:has-text("Aquest usuari és de la junta")', { timeout: 20000 });
  ok(true, 'la junta no pot entrar a l\'app Entrenador');
  await J0.click('.dialeg button >> nth=0');
  ok(await J0.locator('#v-vincula.on').count() === 1, 'i el mòbil continua sense vincular');

  // ---------------------------------------------------------------- l'entrenador escaneja (aquí, obre l'enllaç)
  const enllac = inv.match(/https:\/\/xoriguer\.dev\/xoriguer-futbol\/entrenador\/(#club=\S+)/)[1];
  const J = await pagina(ENTW + enllac);
  await J.waitForSelector('.dialeg h3:has-text("Entra al club")');
  await J.fill('.dialeg input[type=password]', pw);
  await J.click('.dialeg button:has-text("Entra")');
  await J.waitForFunction(() => !document.querySelector('.dialeg-fons'), null, { timeout: 30000 });
  await J.waitForSelector('#v-calendari.on');
  const navJ = await J.locator('#nav button[data-v]').evaluateAll(l => l.map(b => b.dataset.v));
  ok(!navJ.includes('equips') && !navJ.includes('treso') && !navJ.includes('quotes') && !navJ.includes('club') && navJ.includes('estadistiques'), 'menú de l\'entrenador: només el seu equip (' + navJ.join(',') + ')');
  await anar(J, 'plantilla');
  ok(await J.locator('#v-plantilla .llista-jugadors .item').count() === 8, 'veu els 8 jugadors');
  ok(await J.evaluate(() => !JSON.stringify(localStorage).includes('familia.biel@exemple.cat')), "dades privades: el correu de la família no arriba al mòbil de l'entrenador");
  ok(await A.evaluate(() => (localStorage.getItem('xoriguer-futbol') || '').includes('familia.biel@exemple.cat')), 'dades privades: la junta el conserva');
  ok(!(await J.locator('text=Enganxa una llista de noms').count()), 'no pot donar d\'alta jugadors (ho fa el club)');
  await J.click('#v-plantilla .llista-jugadors .item:has-text("Biel")');
  ok(await J.locator('.dialeg input >> nth=0').evaluate(i => i.readOnly), 'fitxa: el nom només es mira');
  ok(!(await J.locator('.dialeg button:has-text("Esborra")').count()) && !(await J.locator('.dialeg:has-text("Municipi")').count()), 'fitxa: sense esborrar ni dades que no li calen');
  await J.selectOption('.dialeg select >> nth=0', 'DEF');
  await J.click('.dialeg button:has-text("Desa")');
  await foto(J, 'e03-plantilla');
  await anar(J, 'ajustos');
  ok(!(await J.locator('#v-ajustos .zona-perill').isVisible()) && !(await J.locator('#ajustos-club').isVisible()), 'ajustos: sense la fitxa del club ni la zona de perill');
  ok((await J.textContent('#ajustos-sinc')).includes('Desvincula aquest mòbil'), 'ajustos: desvincula');
  await foto(J, 'e04-ajustos', true);
  ok(await J.locator('#ajustos-quant a[href$="Guia-Entrenador.pdf"]').count() === 1 && !(await J.locator('#ajustos-quant a[href$="Guia-Junta.pdf"]').count()), "ajustos de l'entrenador: només la seva guia");

  // PIN
  await J.click('#ajustos-sinc button:has-text("Posa un PIN")');
  await J.fill('.dialeg input >> nth=0', '2468'); await J.fill('.dialeg input >> nth=1', '2468');
  await J.click('.dialeg button:has-text("Desa")');
  await J.reload();
  await J.waitForSelector('.pin-capa');
  await J.fill('.pin-camp', '1111'); await J.press('.pin-camp', 'Enter');
  ok((await J.textContent('.pin-capa')).includes('PIN equivocat'), 'PIN: un d\'equivocat no obre');
  await J.fill('.pin-camp', '2468'); await J.press('.pin-camp', 'Enter');
  ok(!(await J.locator('.pin-capa').count()), 'PIN: el bo obre l\'app');

  // ---------------------------------------------------------------- partit en directe des del mòbil de l'entrenador
  await anar(J, 'calendari');
  await J.click('#v-calendari button:has-text("Partit")');
  await J.fill('.dialeg input[placeholder="Rival"]', 'UE Rival');
  await J.click('.dialeg button:has-text("Desa")');
  await anar(J, 'partit');
  await J.click('text=Comença el partit');
  await J.click('text=Xiulet inicial');
  await J.click('text=Gol nostre');
  await J.click('.dialeg .qui button:has-text("Pau")');
  await J.click('.dialeg button:has-text("Apunta el gol")');
  await J.waitForTimeout(4000);
  await anar(J, 'ajustos');
  await J.click('#ajustos-sinc button:has-text("Sincronitza ara")');
  await J.waitForTimeout(1500);

  // el club ho veu: resultats de la jornada (en directe) i el partit, només per mirar
  await anar(A, 'ajustos');
  await A.click('#ajustos-sinc button:has-text("Sincronitza ara")');
  await A.waitForTimeout(1500);
  await anar(A, 'club');
  await A.waitForSelector('#v-club .jornada', { timeout: 15000 });
  const jr = await A.textContent('#v-club .jornada');
  ok(jr.includes('En directe') && jr.includes('1 – 0') && jr.includes('UE Rival'), 'club: resultats de la jornada, en directe i amb el marcador');
  await foto(A, 'e05-jornada', true);
  await A.click('#v-club .jornada .item');
  await A.waitForSelector('#v-partit.on .aliena');
  ok((await A.textContent('#v-partit')).includes('L\'entrenador porta aquest partit'), 'club: el partit en directe només es mira (el porta l\'entrenador)');
  ok(!(await A.locator('#v-partit button:has-text("Gol nostre")').count()), 'club: sense els botons del partit');
  await foto(A, 'e06-aliena');

  // ---------------------------------------------------------------- el club retira l'accés: el mòbil s'esborra
  await anar(A, 'ajustos');
  await A.click('#ajustos-sinc button:has-text("Usuaris")');
  await A.click('#v-usuaris .usuaris .item:has-text("Joan Puig")');
  await A.locator('.dialeg label:has-text("Actiu") input').uncheck();
  await A.click('.dialeg button:has-text("Desa")');
  await A.waitForTimeout(2500);
  await anar(J, 'ajustos');
  await J.click('#ajustos-sinc button:has-text("Sincronitza ara")');
  await J.waitForSelector('.dialeg h3:has-text("Accés retirat")', { timeout: 15000 });
  ok(await J.locator('#v-vincula.on').count() === 1, 'accés retirat: torna a la pantalla de vincular');
  ok(await J.evaluate(() => !localStorage.getItem('xoriguer-futbol-club-entrenador') && !(localStorage.getItem('xoriguer-futbol-entrenador') || '').includes('Biel')), 'accés retirat: les dades s\'han esborrat del mòbil');
  await foto(J, 'e07-retirat');
  // l'app del club del mateix navegador no s'ha tocat
  ok(await A.evaluate(() => (localStorage.getItem('xoriguer-futbol') || '').includes('Biel')), 'la del club té les seves dades a part');

  ok(!errors.length, 'cap error a la consola' + (errors.length ? ':\n  ' + errors.join('\n  ') : ''));
} catch (e) { mal++; console.log('FALLA:', e.message); }
finally { await nav.close(); srv.close(); tanca(); }
console.log(mal ? `\n${mal} proves fallades` : '\nTot correcte · captures a ' + SORTIDA);
process.exit(mal ? 1 : 0);
