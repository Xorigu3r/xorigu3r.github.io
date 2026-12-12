// Xoriguer Futbol · prova del club sincronitzat al navegador: la presidenta instal·la el servidor (a mà, aquí un servidor local),
// crea un entrenador, l'entrenador hi entra amb l'enllaç d'invitació des d'un altre «mòbil» i els canvis van i vénen.
//   node proves/club-navegador.mjs [carpeta-captures]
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
const SORTIDA = path.resolve(process.argv[2] || path.join(AQUI, 'proves', 'captures-club'));
fs.mkdirSync(SORTIDA, { recursive: true });

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => {
  let f = path.join(AQUI, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (f.endsWith(path.sep)) f = path.join(f, 'index.html');
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
}).listen(0);
const WEB = `http://127.0.0.1:${srv.address().port}/index.html`;

// servidor del club en local, amb la base de dades buida
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'xf-clubnav-'));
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

try {
  // ---------------------------------------------------------------- la presidenta: el club que ja tenia a l'aparell
  const A = await pagina(WEB);
  await anar(A, 'equips');
  await clica(A, '#v-club button:has-text("Enganxa la llista d\'equips")');
  await A.fill('.dialeg textarea', 'EQUIPS DEL CLUB\nC.E. EXEMPLE "A"\nSEGONA DIVISIÓ ALEVÍ S12\nC.E. EXEMPLE "B"\nSEGONA DIVISIÓ ALEVÍ S12\nC.E. EXEMPLE "A"\nJUVENIL PRIMERA DIVISIÓ');
  await A.click('.dialeg button:has-text("Afegeix")');
  await anar(A, 'plantilla');
  await A.click('text=Enganxa una llista de noms');
  await A.fill('.dialeg textarea', '1 Marc\n2 Pol\n3 Arnau\n4 Biel\n5 Jan\n6 Martí\n7 Pau');
  await A.click('.dialeg button:has-text("Afegeix")');
  await anar(A, 'ajustos');
  await foto(A, 'c01-ajustos-sense-club', true);

  // crea el servidor: la web no pot parlar amb Cloudflare -> ho diu, i hi ha la ruta a mà
  await A.click('#ajustos-sinc button:has-text("Crea el servidor del club")');
  ok((await A.textContent('.dialeg')).includes('app de Windows'), 'des de la web: cal l\'app per crear-lo automàticament');
  await foto(A, 'c02-guia-cloudflare');
  await A.click('.dialeg button:has-text("Prefereixo instal·lar-lo a mà")');
  await A.click('.dialeg button:has-text("Copia el codi del servidor")');
  await A.waitForTimeout(300);
  ok((await A.evaluate(() => navigator.clipboard.readText())).includes('xoriguer-futbol-club'), 'copia el codi del servidor');
  const camps = A.locator('.dialeg input');
  await camps.nth(0).fill(CLUB);
  await camps.nth(1).fill('Presidència');
  await camps.nth(2).fill('presidencia');
  await camps.nth(3).fill('falco-2026-club');
  await camps.nth(4).fill('falco-2026-club');
  await foto(A, 'c03-a-ma');
  await A.click('.dialeg button:has-text("Connecta")');
  await A.waitForSelector('#v-usuaris.on .llista.usuaris', { timeout: 30000 });
  ok(await A.locator('#v-usuaris .usuaris .item').count() === 1, 'club a punt: la presidenta és el primer usuari');
  const cru = await (await fetch(CLUB + '/')).json();
  ok(cru.iniciat, 'servidor iniciat');

  // usuari nou: entrenador de l'Aleví S12 A
  await A.click('#v-usuaris button:has-text("Usuari nou")');
  const u = A.locator('.dialeg input');
  await u.nth(0).fill('Joan Puig');
  await u.nth(1).fill('joan');
  await A.locator('.dialeg .equips-usuari label:has-text("Aleví S12 B") input').check();
  await A.locator('.dialeg .equips-usuari label:has-text("Aleví S12 A") input').uncheck();
  await A.locator('.dialeg .equips-usuari label:has-text("Aleví S12 A") input').check();
  await A.locator('.dialeg .equips-usuari label:has-text("Aleví S12 B") input').uncheck();
  await foto(A, 'c04-usuari-nou');
  await A.click('.dialeg button:has-text("Desa")');
  await A.waitForSelector('.dialeg pre.invitacio', { timeout: 20000 });
  const inv = await A.textContent('.dialeg pre.invitacio');
  const pw = (await A.textContent('.dialeg b.trenca')).trim();
  ok(inv.includes('#club=') && inv.includes('Usuari: joan') && !inv.includes(pw), 'invitació amb l\'enllaç i l\'usuari, sense la contrasenya');
  await foto(A, 'c05-invitacio');
  await A.click('.dialeg button:has-text("Fet")');
  await A.waitForSelector('#v-usuaris .usuaris .item:has-text("Joan Puig")', { timeout: 15000 });
  ok((await A.textContent('#v-usuaris')).includes('Joan Puig') && (await A.textContent('#v-usuaris')).includes('Aleví S12 A'), 'llista d\'usuaris: en Joan amb el seu equip');
  await foto(A, 'c06-usuaris');

  // ---------------------------------------------------------------- l'entrenador obre l'enllaç al seu mòbil
  const enllac = inv.match(/https:\/\/xoriguer\.dev\/xoriguer-futbol\/(?:entrenador\/)?(#club=\S+)/)[1];
  const J = await pagina(WEB + enllac);
  await J.waitForSelector('.dialeg h3:has-text("Entra al club")');
  ok(await J.inputValue('.dialeg input >> nth=1') === 'joan', 'l\'enllaç omple l\'adreça i l\'usuari');
  await J.fill('.dialeg input[type=password]', pw);
  await foto(J, 'c07-entra');
  await J.click('.dialeg button:has-text("Entra")');
  await J.waitForFunction(() => !document.querySelector('.dialeg-fons'), null, { timeout: 30000 });
  await anar(J, 'plantilla');
  ok(await J.locator('#v-plantilla .llista-jugadors .item').count() === 7, 'l\'entrenador veu els 7 jugadors del seu equip');
  // 2.18: les claus i la sessió no queden en clar al navegador (xifrades amb la clau no exportable de l'aparell)
  await J.waitForFunction(() => /"xs":/.test(localStorage.getItem('xoriguer-futbol-club') || ''), null, { timeout: 15000 }).catch(() => {});
  const desat = await J.evaluate(() => localStorage.getItem('xoriguer-futbol-club') || '');
  ok(desat.includes('"xs":') && !desat.includes('"claus"') && !desat.includes('"sessio"') && !desat.includes('"uk"'), 'les claus del club no es desen en clar a l\'aparell');
  await J.reload(); await J.waitForSelector('#v-club', { state: 'attached' });
  await anar(J, 'plantilla');
  ok(await J.locator('#v-plantilla .llista-jugadors .item').count() === 7, 'i en tornar a obrir l\'app continua funcionant');
  await anar(J, 'equips');
  const ajJ = await J.textContent('#v-club .equips-club');
  ok(ajJ.includes('Aleví S12 A') && !ajJ.includes('Juvenil') && !ajJ.includes('Aleví S12 B'), 'només té el seu equip');
  ok(!(await J.locator('#v-club button:has-text("Equip nou")').count()), 'no pot crear equips');
  await anar(J, 'ajustos');
  ok(!(await J.locator('#ajustos-club button:has-text("Edita la fitxa")').count()), 'no pot canviar la fitxa del club');
  ok((await J.textContent('#ajustos-sinc')).includes('Entrenador'), 'diu que és entrenador');
  await foto(J, 'c08-entrenador-ajustos', true);

  // l'entrenador afegeix un jugador; la presidenta ho veu
  await anar(J, 'plantilla');
  await J.click('text=Enganxa una llista de noms').catch(async () => { await J.click('#v-plantilla button:has-text("Afegeix")'); });
  await J.fill('.dialeg textarea', '8 Nil Ferrer');
  await J.click('.dialeg button:has-text("Afegeix")');
  await J.waitForTimeout(4000);   // es desa i s'envia sol
  await anar(A, 'ajustos');
  await A.click('#ajustos-sinc button:has-text("Sincronitza ara")');
  await A.waitForTimeout(1500);
  await anar(A, 'club');
  await A.waitForSelector('#club-hist .item', { timeout: 15000 });
  const hist = await A.textContent('#club-hist');
  ok(hist.includes('Nil Ferrer') && hist.includes('Joan Puig'), 'panell: la presidenta veu que en Joan ha afegit en Nil Ferrer');
  await anar(A, 'equips');
  ok((await A.textContent('#v-club')).includes('8 jugadors'), 'panell: l\'Aleví S12 A ja té 8 jugadors');
  await foto(A, 'c09-panell', true);

  // la junta canvia una cosa; l'entrenador la rep
  await A.click('#v-club .equips-club .item:has-text("Aleví S12 A")');
  await A.click('#v-plantilla .llista-jugadors .item:has-text("Biel")');
  await A.fill('.dialeg input >> nth=0', 'Biel Soler');
  await A.click('.dialeg button:has-text("Desa")');
  await A.waitForTimeout(4000);
  await anar(J, 'ajustos');
  await J.click('#ajustos-sinc button:has-text("Sincronitza ara")');
  await J.waitForTimeout(1500);
  await anar(J, 'plantilla');
  ok((await J.textContent('#v-plantilla')).includes('Biel Soler'), 'l\'entrenador rep el canvi de la junta');
  await foto(J, 'c10-entrenador-plantilla');

  // l'aparell recorda la sessió
  await J.reload();
  await anar(J, 'ajustos');
  ok((await J.textContent('#ajustos-sinc')).includes('Joan Puig'), 'en tornar a obrir l\'app, continua dins del club');
  // surt del club
  await J.click('#ajustos-sinc button:has-text("Surt del club")');
  await J.click('.dialeg button:has-text("Surt")');
  await J.waitForSelector('#ajustos-sinc button:has-text("Entra al club")', { timeout: 10000 }).catch(() => {});
  ok((await J.textContent('#ajustos-sinc')).includes('Entra al club'), 'surt del club: l\'aparell queda buit');

  // altres idiomes: la targeta del club
  for (const [loc, text] of [['es-ES', 'Crea el servidor del club'], ['fr-FR', 'Créer le serveur du club'], ['en-US', 'Create the club server']]) {
    const q = await pagina(WEB, loc);
    await anar(q, 'ajustos');
    ok((await q.textContent('#ajustos-sinc')).includes(text), `${loc}: «${text}»`);
  }
  ok(!errors.length, 'cap error a la consola' + (errors.length ? ':\n  ' + errors.join('\n  ') : ''));
} catch (e) { mal++; console.log('FALLA:', e.message); }
finally { await nav.close(); srv.close(); tanca(); }
console.log(mal ? `\n${mal} proves fallades` : '\nTot correcte · captures a ' + SORTIDA);
process.exit(mal ? 1 : 0);
