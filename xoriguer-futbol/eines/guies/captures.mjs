// Xoriguer Futbol · captures per a les guies en PDF (eines/guies), en un idioma.
//   node eines/guies/captures.mjs ca|es|fr|en
// Fa el recorregut de la junta i d'un entrenador amb un servidor del club local (dades inventades)
// i desa les captures a eines/guies/captures/<idioma>/. Després: node eines/guies/fes.mjs
import NET from 'node:net';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tancaServidor } from '../../proves/tanca-servidor.mjs';
import { anar, clica } from '../../proves/nav.mjs';

const AQUI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const LANG = process.argv[2] || 'ca';
const LOCALE = { ca: 'ca-ES', es: 'es-ES', fr: 'fr-FR', en: 'en-GB' }[LANG];
const SORTIDA = path.join(AQUI, 'eines', 'guies', 'captures', LANG);
fs.mkdirSync(SORTIDA, { recursive: true });

// els textos dels botons, en l'idioma de les captures
const IDI = fs.readFileSync(path.join(AQUI, 'js', 'idioma.js'), 'utf8');
const F = new Function(IDI.slice(IDI.indexOf('const F = {'), IDI.indexOf('\n};', IDI.indexOf('const F = {')) + 3) + '; return F;')();
const IX = ['es', 'fr', 'en'].indexOf(LANG);
const t = s => (IX >= 0 && F[s] ? F[s][IX] : s);
const ht = s => `:has-text("${t(s).replace(/"/g, '\\"')}")`;

const req = createRequire(path.resolve(AQUI, '../Xoriguer-Eines/proves-apps/package.json'));
const { chromium } = req('playwright-core');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => {
  let f = path.join(AQUI, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (f.endsWith(path.sep)) f = path.join(f, 'index.html');
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
}).listen(0);
const WEB = `http://127.0.0.1:${srv.address().port}/index.html`;
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'xf-guia-'));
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
  return llocs.find(x => fs.existsSync(x));
}
const nav = await chromium.launch({ executablePath: edge(), headless: true });
async function pagina(url) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: LOCALE, isMobile: true, hasTouch: true, permissions: ['clipboard-read', 'clipboard-write'] });
  const p = await ctx.newPage();
  await p.goto(url);
  return p;
}
// sense els avisos que passen per sota
const foto = async (p, nom) => {
  await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelectorAll('.avis, .toast, #avis').forEach(x => { x.style.display = 'none'; }));
  await p.screenshot({ path: path.join(SORTIDA, nom + '.png') });
};
const tanca = async p => { while (await p.locator('.dialeg-fons').count()) { await p.locator('.dialeg-cap .boto-ic').last().click(); await p.waitForTimeout(200); } };
let mal = 0;
try {
  // ---------------------------------------------------------------- la junta
  const A = await pagina(WEB);
  await anar(A, 'equips');
  await clica(A, `#v-club button${ht("Enganxa la llista d'equips")}`);
  await A.fill('.dialeg textarea', 'EQUIPS DEL CLUB\nC.E. EXEMPLE "A"\nSEGONA DIVISIÓ ALEVÍ S12\nC.E. EXEMPLE "B"\nSEGONA DIVISIÓ INFANTIL S13');
  await A.click(`.dialeg button${ht('Afegeix')}`);
  await anar(A, 'plantilla');
  await A.click(`text=${t('Enganxa una llista de noms')}`);
  await A.fill('.dialeg textarea', '1 Marc\n2 Pol\n3 Arnau\n4 Biel\n5 Jan\n6 Martí\n7 Pau\n8 Nil');
  await A.click(`.dialeg button${ht('Afegeix')}`);
  for (const [nom, tel] of [['Biel', '600 111 222'], ['Pol', '600 333 444'], ['Marc', '600 555 666']]) {
    await A.click(`#v-plantilla .llista-jugadors .item:has-text("${nom}")`);
    await A.fill('.dialeg input[type=tel]', tel);
    await A.click(`.dialeg button${ht('Desa')}`);
  }
  await anar(A, 'equips');
  await A.click(`#v-club button${ht('De la FCF')}`);
  await A.waitForSelector('.dialeg');
  await foto(A, 'j-importa');
  await tanca(A);
  await anar(A, 'ajustos');
  await A.click(`#ajustos-sinc button${ht('Crea el servidor del club')}`);
  await A.waitForSelector('.dialeg');
  await foto(A, 'j-cloudflare');
  await A.click(`.dialeg button${ht('Prefereixo instal·lar-lo a mà')}`);
  const camps = A.locator('.dialeg input');
  await camps.nth(0).fill(CLUB);
  await camps.nth(1).fill(t('Presidència'));
  await camps.nth(2).fill('presidencia');
  await camps.nth(3).fill('falco-2026-club');
  await camps.nth(4).fill('falco-2026-club');
  await A.click(`.dialeg button${ht('Connecta')}`);
  await A.waitForSelector('#v-usuaris.on .llista.usuaris', { timeout: 30000 });
  await A.click(`#v-usuaris button${ht('Usuari nou')}`);
  const u = A.locator('.dialeg input');
  await u.nth(0).fill('Joan Puig');
  await u.nth(1).fill('joan');
  await A.click(`.dialeg button${ht('Desa')}`);
  await A.waitForSelector('.dialeg .qr-caixa svg', { timeout: 20000 });
  const inv = await A.textContent('.dialeg pre.invitacio');
  const pw = (await A.textContent('.dialeg b.trenca')).trim();
  await foto(A, 'j-qr');
  await A.click(`.dialeg button${ht('Fet')}`);
  await A.waitForSelector('#v-usuaris .bloc-privats', { timeout: 15000 });
  await A.locator('#v-usuaris .bloc-privats').scrollIntoViewIfNeeded();
  await A.evaluate(() => window.scrollTo(0, 0));
  await foto(A, 'j-usuaris');

  // ---------------------------------------------------------------- l'entrenador
  const ENTW = WEB.replace('/index.html', '/entrenador/index.html');
  const J0 = await pagina(ENTW);
  await J0.waitForSelector('#v-vincula.on .vincula');
  await foto(J0, 'e-vincula');
  const enllac = inv.match(/(#club=\S+)/)[1];
  const J = await pagina(ENTW + enllac); globalThis.P = J;
  await J.waitForSelector('.dialeg input[type=password]');
  await J.fill('.dialeg input[type=password]', pw);
  await J.click(`.dialeg button${ht('Entra')}`);
  await J.waitForFunction(() => !document.querySelector('.dialeg-fons'), null, { timeout: 30000 });
  await J.waitForSelector('#v-calendari.on');
  await anar(J, 'plantilla');
  await J.click('#v-plantilla .llista-jugadors .item:has-text("Biel")');
  await J.selectOption('.dialeg select >> nth=0', 'DEF');
  await foto(J, 'e-fitxa');
  await J.click(`.dialeg button${ht('Desa')}`);
  await anar(J, 'ajustos');
  await J.click(`#ajustos-sinc button${ht('Posa un PIN')}`);
  await J.fill('.dialeg input >> nth=0', '2468'); await J.fill('.dialeg input >> nth=1', '2468');
  await J.click(`.dialeg button${ht('Desa')}`);
  await J.reload();
  await J.waitForSelector('.pin-capa');
  await foto(J, 'e-pin');
  await J.fill('.pin-camp', '2468'); await J.press('.pin-camp', 'Enter');
  await anar(J, 'calendari');
  await J.locator('#v-calendari button').filter({ hasText: new RegExp('^\\s*' + t('Partit') + '\\s*$') }).first().click();
  await J.fill(`.dialeg input[placeholder="${t('Rival')}"]`, 'UE Rival');
  await foto(J, 'e-partit-nou');
  await J.click(`.dialeg button${ht('Desa')}`);
  await anar(J, 'partit');
  await J.click(`button${ht('Comença el partit')}`);
  await J.click(`button${ht('Xiulet inicial')}`);
  await J.click(`button${ht('Gol nostre')}`);
  await J.click('.dialeg .qui button:has-text("Pau")');
  await J.click(`.dialeg button${ht('Apunta el gol')}`);
  await J.waitForTimeout(4000);
  await foto(J, 'e-partit');
  await anar(J, 'calendari');
  await foto(J, 'e-calendari');
  await anar(J, 'ajustos');
  await J.click(`#ajustos-sinc button${ht('Sincronitza ara')}`);
  await J.waitForTimeout(1500);

  // ---------------------------------------------------------------- la junta, amb el partit en directe
  await anar(A, 'ajustos');
  await A.click(`#ajustos-sinc button${ht('Sincronitza ara')}`);
  await A.waitForTimeout(1500);
  await anar(A, 'club');
  await A.waitForSelector('#v-club .jornada', { timeout: 15000 });
  await foto(A, 'j-inici');
  await A.setViewportSize({ width: 1280, height: 860 });
  await A.waitForTimeout(500);
  await foto(A, 'j-inici-ordinador');
  await A.setViewportSize({ width: 390, height: 844 });
  await anar(A, 'equips');
  await clica(A, `#v-club button${ht('Enllaços de famílies')}`);
  await A.click(`.dialeg button${ht("Crea'ls")}`);
  await A.waitForSelector('.dialeg .enllacos-wa', { timeout: 30000 });
  await foto(A, 'j-enllacos');
  await tanca(A);
  await anar(A, 'inscripcions');
  await clica(A, `#v-club button${ht('Inscripció nova')}`);
  await A.click(`.dialeg button${ht('Crea-la')}`);
  await A.waitForSelector('.dialeg textarea');
  await tanca(A);
  await foto(A, 'j-inscripcions');
  await anar(A, 'treso');
  await foto(A, 'j-tresoreria');
  await anar(A, 'docs');
  await foto(A, 'j-documents');
  await anar(A, 'ajustos');
  await A.click(`#ajustos-sinc button${ht('Còpies de seguretat')}`);
  await A.waitForSelector('.dialeg');
  await A.waitForTimeout(1500);
  await foto(A, 'j-copies');
  await tanca(A);
} catch (e) { mal++; console.log('FALLA:', e.message); if (globalThis.P) await globalThis.P.screenshot({ path: path.join(SORTIDA, '_error.png') }).catch(() => {}); }
finally { await nav.close(); srv.close(); tancaServidor(W, DIR); }
console.log(mal ? 'Hi ha hagut errors' : 'Captures a ' + SORTIDA);
process.exit(mal ? 1 : 0);
