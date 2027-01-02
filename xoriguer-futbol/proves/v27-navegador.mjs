// Xoriguer Futbol · prova de la 2.7 al navegador: s'obre al club, menú a l'esquerra, protecció (LOPIVI), loteria,
// informe per a subvencions, catàleg d'exercicis i, a la família, el marcador en directe i el delegat de protecció.
//   node proves/v27-navegador.mjs [carpeta-captures]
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
const SORTIDA = path.resolve(process.argv[2] || path.join(AQUI, 'proves', 'captures-27'));
fs.mkdirSync(SORTIDA, { recursive: true });

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => {
  let f = path.join(AQUI, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (f.endsWith(path.sep)) f = path.join(f, 'index.html');
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
}).listen(0);
const WEB = `http://127.0.0.1:${srv.address().port}/index.html`;

// servidor del club en local, amb la base de dades buida
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'xf-v27nav-'));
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
const icsData = (d, h) => d.replace(/-/g, '') + 'T' + h.replace(':', '') + '00';
const ics = files => ['BEGIN:VCALENDAR', 'VERSION:2.0', ...files.flatMap(([d, h, s]) => ['BEGIN:VEVENT', 'DTSTART:' + icsData(d, h), 'SUMMARY:' + s, 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n');

try {
  const CA = { club: { nom: 'C.E. Exemple', escut: null, municipi: 'Poble Inventat' }, exercicis: [], sessions: [], equips: [
    { id: 'eqaleva', o: 0, equip: { nom: 'C.E. Exemple', categoria: 'Aleví S12 A', alCamp: 7, parts: 2, minutsPart: 25, tecnics: [{ nom: 'Entrenadora Inventada', carrec: 'Entrenadora' }] }, directe: null,
      jugadors: [{ id: 'jmarc01', nom: 'Marc Roca', dorsal: '7', sexe: 'h', municipi: 'Poble Inventat', docs: { naixement: '2015-03-03' } }, { id: 'jona01', nom: 'Ona Serra', dorsal: '3', sexe: 'd', docs: { naixement: '2015-07-07' } }],
      events: [{ id: 'evviu', tipus: 'partit', data: AVUI, hora: '00:01', rival: 'U.E. Inventada', casa: true, convocats: ['jmarc01', 'jona01'], assistencia: {},
        partit: { comencat: true, acabat: false, part: 1, gols: [{ min: 4 }, { min: 9 }, { min: 12, rival: true }] } }],
      quotes: [], comunicats: [] }],
    tresoreria: { config: {}, mandats: {}, remeses: [] } };
  const SA = await X.iniciaClub(CLUB, undefined, { login: 'presidencia', nom: 'Presidència', contrasenya: 'falco-2026-club' }, CA);
  const A = X.motor({ S: () => SA, club: () => CA, nouEquip, familia: (t, j) => G.vistaFamilia(CA.club, t, j, AVUI) });
  await A.sincronitza();
  ok((await X.info(CLUB)).versio === 6, 'servidor del club, versió 6');

  // ---------------------------------------------------------------- s'obre a la pàgina del club, amb el menú a l'esquerra
  const P = await pagina(WEB + '#club=' + encodeURIComponent(CLUB) + '&u=presidencia');
  await P.setViewportSize({ width: 1280, height: 860 });
  await P.waitForSelector('.dialeg h3:has-text("Entra al club")');
  await P.fill('.dialeg input[type=password]', 'falco-2026-club');
  await P.click('.dialeg button:has-text("Entra")');
  await P.waitForFunction(() => !document.querySelector('.dialeg-fons'), null, { timeout: 30000 });
  await P.waitForTimeout(1500);
  await anar(P, 'ajustos');
  await P.click('#ajustos-sinc button:has-text("Sincronitza ara")');
  await P.waitForTimeout(2500);
  await P.reload();
  await P.waitForSelector('#v-club.on', { timeout: 20000 });
  ok(true, 'en obrir l\'app surt la pàgina del club');
  const nb = await P.locator('#nav').boundingBox();
  ok(nb && nb.x < 5 && nb.width < 300 && nb.height > 700, 'el menú és a l\'esquerra, de dalt a baix (' + JSON.stringify(nb) + ')');
  await P.waitForSelector('#v-club .per-fer');
  ok(/delegat o delegada de protecció/.test(await P.textContent('#v-club .per-fer')), 'què cal fer: falta el delegat de protecció');
  await foto(P, 'y01-club-menu-esquerra');

  // ---------------------------------------------------------------- protecció (LOPIVI)
  await seccio(P, 'Protecció');
  await P.click('#club-cos button:has-text("Posa\'l")');
  const ins = P.locator('.dialeg input');
  await ins.nth(0).fill('Delegada Inventada'); await ins.nth(1).fill('600 000 009'); await ins.nth(2).fill('proteccio@exemple.invalid');
  await P.click('.dialeg button:has-text("Desa")');
  await P.click('#club-cos button:has-text("Afegeix el cos tècnic")');
  await P.waitForSelector('#club-cos .item:has-text("Entrenadora Inventada")');
  ok(await P.locator('#club-cos .item:has-text("Entrenadora Inventada") .xip:has-text("Falta")').count() === 1, 'el cos tècnic, a la llista de personal, sense certificat');
  await P.click('#club-cos .item:has-text("Entrenadora Inventada")');
  await P.locator('.dialeg input[type=date]').nth(0).fill(dia(-30));
  await P.click('.dialeg button:has-text("Desa")');
  ok(await P.locator('#club-cos .item:has-text("Entrenadora Inventada") .xip:has-text("Al dia")').count() === 1, 'amb el certificat d\'aquest any: al dia');
  await foto(P, 'y02-proteccio', true);

  // ---------------------------------------------------------------- loteria
  await seccio(P, 'Loteria');
  await P.click('#club-cos button:has-text("Configura")');
  const li = P.locator('.dialeg input');
  await li.nth(0).fill('12345'); await li.nth(1).fill('20'); await li.nth(2).fill('5'); await li.nth(3).fill('1'); await li.nth(4).fill('10');
  await P.click('.dialeg button:has-text("Desa")');
  await P.click('#club-cos button:has-text("Talonaris per equip")');
  await P.click('.dialeg button:has-text("Reparteix")');
  await P.waitForSelector('#club-cos .item:has-text("Marc Roca")');
  ok(await P.locator('#club-cos .llista .item').count() === 2, 'un talonari per a cada jugador');
  await P.click('#club-cos .item:has-text("Marc Roca")');
  await P.locator('.dialeg label:has-text("Venudes") + input, .dialeg .camp:has(label:text-is("Venudes")) input').first().fill('10');
  await P.locator('.dialeg .camp:has(label:text-is("Pagat (€)")) input').fill('30');
  await P.click('.dialeg button:has-text("Desa")');
  const tl = await P.textContent('#club-cos');
  ok(/Deu\s*20/.test(tl), 'Marc ha venut 10 participacions de 5 € i n\'ha pagat 30: en deu 20 (' + tl.replace(/\s+/g, ' ').slice(0, 200) + ')');
  ok(/Dècims a comprar\s*2(?!\d)/.test(tl), '10 participacions que juguen 4 €: 2 dècims');
  await P.click('#club-cos button:has-text("Passa als comptes")');
  await seccio(P, 'Comptes');
  ok((await P.textContent('#club-cos')).includes('Loteria de Nadal 12345'), 'el que s\'ha cobrat, als comptes');
  await foto(P, 'y03-loteria', true);

  // ---------------------------------------------------------------- informe per a subvencions
  await anar(P, 'equips');
  await clica(P, '#v-club button:has-text("Informe per a subvencions")');
  await P.waitForSelector('.dialeg table');
  const fr = (await P.locator('.dialeg table tr:has-text("Total") td').allTextContents()).map(x => x.trim());
  ok(fr.slice(1, 4).join() === '2,1,1' && fr[7] === '1', 'informe: 2 jugadors, 1 noi, 1 noia, 1 empadronat (' + fr.join('|') + ')');
  const [baix] = await Promise.all([P.waitForEvent('download'), P.click('.dialeg button:has-text("Excel")')]);
  ok(/subvencions-.*\.csv$/.test(baix.suggestedFilename()), 'es baixa en CSV');
  await P.waitForSelector('.dialeg table');
  await foto(P, 'y04-subvencions');
  await P.click('.dialeg button:has-text("Tanca")');

  // ---------------------------------------------------------------- catàleg d'exercicis
  await anar(P, 'entrenos');
  await P.click('#v-entrenos button:has-text("Catàleg d\'exercicis")');
  await P.click('.dialeg .seg-cat button:has-text("Força")');
  const nF = await P.locator('.dialeg .ex-cat').count();
  ok(nF >= 5, 'catàleg: exercicis de força (' + nF + ')');
  await P.locator('.dialeg .ex-cat input').nth(0).check(); await P.locator('.dialeg .ex-cat input').nth(1).check();
  await P.click('.dialeg .seg-cat button:has-text("Recuperació")');
  await P.locator('.dialeg .ex-cat input').nth(0).check();
  await P.click('.dialeg button:has-text("Afegeix-los")');
  await P.waitForTimeout(400);
  await P.click('#v-entrenos button:has-text("Catàleg d\'exercicis")');
  ok(await P.locator('.dialeg .ex-cat.ja').count() === 3, 'els 3 triats ja són a la biblioteca');
  await P.click('.dialeg button:has-text("Cancel·la")');
  await anar(P, 'ajustos');
  await P.click('#ajustos-sinc button:has-text("Sincronitza ara")');
  await P.waitForTimeout(2500);

  // ---------------------------------------------------------------- família: marcador en directe i delegat de protecció
  const acc = await X.creaFamilia(SA, 'eqaleva', 'jmarc01', 'Família Roca');
  CA.club.lopivi = { delegat: { nom: 'Delegada Inventada', telefon: '600 000 009' }, personal: [] };
  CA.equips[0].jugadors[0].familia = true;
  await A.sincronitza();
  const F = await pagina(X.enllacFamilia(WEB, CLUB, acc));
  await F.waitForSelector('#v-familia.on h2:has-text("Marc Roca")', { timeout: 20000 });
  const xd = await F.textContent('#v-familia .directe-fam');
  ok(/En joc/.test(xd) && /2\s*[–-]\s*1/.test(xd), 'la família veu el partit en joc amb el marcador (' + xd + ')');
  ok(/Delegada Inventada/.test(await F.textContent('#v-familia .delegat-fam')), 'i el delegat de protecció');
  await foto(F, 'y05-familia', true);

  ok(!errors.length, 'sense errors a la consola' + (errors.length ? ': ' + errors.join(' | ') : ''));
} catch (e) { mal++; console.log('FALLA:', e.message); }
finally { await nav.close(); tanca(); srv.close(); }
console.log(mal ? `\n${mal} proves fallades` : '\nTot correcte');
process.exit(mal ? 1 : 0);
