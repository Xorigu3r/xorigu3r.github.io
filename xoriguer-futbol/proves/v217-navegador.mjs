// Xoriguer Futbol · prova de la 2.17 al navegador: el pont de cada club contra els bloquejos de LaLiga.
// L'administrador el desa (es comprova que és el del seu servidor) i, amb el servidor bloquejat, la junta
// i la família hi arriben pel pont. Google Apps Script és simulat: les peticions a script.google.com
// es responen amb el codi que genera l'app (js/pont.js).
//   node proves/v217-navegador.mjs [carpeta-captures]
import NET from 'node:net';
import { createRequire } from 'node:module';
import { tancaServidor } from './tanca-servidor.mjs';
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';
import { anar } from './nav.mjs';

const AQUI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const req = createRequire(path.resolve(AQUI, '../Xoriguer-Eines/proves-apps/package.json'));
const { chromium } = req('playwright-core');
const SORTIDA = path.resolve(process.argv[2] || path.join(AQUI, 'proves', 'captures-217'));
fs.mkdirSync(SORTIDA, { recursive: true });

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => {
  let f = path.join(AQUI, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (f.endsWith(path.sep)) f = path.join(f, 'index.html');
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
}).listen(0);
const WEB = `http://127.0.0.1:${srv.address().port}/index.html`;

// servidor del club en local, amb la base de dades buida
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'xf-v217nav-'));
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
const X = createRequire(import.meta.url)('../js/club.js');
const G = createRequire(import.meta.url)('../js/gestio.js');
const XP = createRequire(import.meta.url)('../js/pont.js');

// els dos ponts (el del club i el d'un altre club), com si fossin a Google Apps Script: el codi que genera l'app
// s'executa amb un Apps Script simulat
const FETCHER = `let t='';process.stdin.on('data',d=>t+=d).on('end',async()=>{const{url,o}=JSON.parse(t);
  const h={...(o.headers||{})};if(o.contentType)h['Content-Type']=o.contentType;
  try{const r=await fetch(url,{method:(o.method||'get').toUpperCase(),headers:h,body:o.payload,redirect:'manual'});console.log(JSON.stringify({s:r.status,b:await r.text()}));}
  catch(e){console.log(JSON.stringify({err:String(e)}));}});`;
function appsScript(codi) {
  const UrlFetchApp = { fetch(url, o) {
    const r = JSON.parse(spawnSync(process.execPath, ['-e', FETCHER], { input: JSON.stringify({ url: url.replace(/^https:\/\/[^/]+/, CLUB), o }), encoding: 'utf8' }).stdout);
    if (r.err) throw new Error(r.err);
    return { getResponseCode: () => r.s, getContentText: () => r.b };
  } };
  const ContentService = { MimeType: { JSON: 'json' }, createTextOutput: t => ({ t, setMimeType() { return this; } }) };
  const memo = new Map(), CacheService = { getScriptCache: () => ({ get: k => memo.get(k) || null, put: (k, v) => memo.set(k, v) }) };
  const ctx = vm.createContext({ UrlFetchApp, ContentService, CacheService, JSON, String, Math, Date });
  vm.runInContext(codi, ctx);
  return ctx;
}
const PB = appsScript(XP.codi(CLUB)), PA = appsScript(XP.codi('https://xoriguer-futbol-club.altre.workers.dev'));
const PONT = 'https://script.google.com/macros/s/AKfyProvaBo/exec', ALTRE = 'https://script.google.com/macros/s/AKfyProvaAltre/exec';
let perPont = 0;
async function ponts(ctx) {
  const via = (gas, compta) => async route => {
    const q = route.request();
    if (q.method() === 'GET') return route.fulfill({ status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }, body: gas.doGet({}).t });
    if (compta) perPont++;
    // (Google respon amb una redirecció 302; Playwright no intercepta la petició redirigida, i aquí es respon directament:
    //  la redirecció es prova a proves/pont.mjs)
    await route.fulfill({ status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }, body: gas.doPost({ postData: { contents: q.postData() } }).t });
  };
  await ctx.route(PONT, via(PB, true));
  await ctx.route(ALTRE, via(PA, false));
}
const bloqueja = ctx => ctx.route(CLUB + '/**', r => r.abort('connectionrefused'));

const nav = await chromium.launch({ executablePath: edge(), headless: true });
const errors = [];
let mal = 0;
const ok = (c, t) => { if (!c) { mal++; console.log('FALLA:', t); } else console.log('ok  ', t); };
async function pagina(url, idioma = 'ca-ES', abans) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: idioma, isMobile: true, hasTouch: true, permissions: ['clipboard-read', 'clipboard-write'] });
  await ponts(ctx);
  if (abans) await abans(ctx);
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push(idioma + ': ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(idioma + ': ' + m.text()); });
  await p.goto(url);
  return p;
}
const foto = (p, nom, ple) => p.waitForTimeout(350).then(() => p.screenshot({ path: path.join(SORTIDA, nom + '.png'), fullPage: !!ple }));
const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const nouEquip = tid => ({ id: tid, equip: { nom: '', categoria: '' }, jugadors: [], events: [], quotes: [], directe: null });

try {
  const CA = { club: { nom: 'C.E. Exemple', escut: null }, exercicis: [], sessions: [],
    equips: [{ id: 'eqaleva', o: 0, equip: { nom: 'C.E. Exemple', categoria: 'Aleví S12 A', alCamp: 7, parts: 2, minutsPart: 25 }, directe: null,
      jugadors: [{ id: 'jmarc01', nom: 'Marc Roca', dorsal: '7', tutor: 'Família Roca' }],
      events: [{ id: 'evfora', tipus: 'partit', data: dia(3), hora: '11:00', rival: 'C.F. Llunyà', lloc: 'Camp Inventat', casa: false, convocats: ['jmarc01'], assistencia: {}, partit: null }],
      quotes: [], comunicats: [] }], tresoreria: { config: {}, mandats: {}, remeses: [] } };
  const SA = await X.iniciaClub(CLUB, undefined, { login: 'presidencia', nom: 'Presidència', contrasenya: 'falco-2026-club' }, CA);
  const A = X.motor({ S: () => SA, club: () => CA, nouEquip, familia: (t, j) => G.vistaFamilia(CA.club, t, j, dia(0)) });
  await A.sincronitza();
  const acc = await X.creaFamilia(SA, 'eqaleva', 'jmarc01', 'Família Roca');
  CA.equips[0].jugadors[0].familia = true;
  await A.sincronitza();

  // ---------------------------------------------------------------- l'administrador desa el pont
  const P = await pagina(WEB + '#club=' + encodeURIComponent(CLUB) + '&u=presidencia');
  await P.waitForSelector('.dialeg h3:has-text("Entra al club")');
  await P.fill('.dialeg input[type=password]', 'falco-2026-club');
  await P.click('.dialeg button:has-text("Entra")');
  await P.waitForFunction(() => !document.querySelector('.dialeg-fons'), null, { timeout: 30000 });
  await P.waitForTimeout(1500);
  await anar(P, 'ajustos');
  const bt = P.locator('#ajustos-sinc button:has-text("Pont contra bloquejos")');
  ok(await bt.count() === 1, 'Ajustos: l\'administrador té «Pont contra bloquejos»');
  await bt.click();
  await P.waitForSelector('.dialeg h3:has-text("Pont contra bloquejos")');
  const td = await P.textContent('.dialeg');
  ok(/script\.google\.com/.test(td) && /Code\.gs/.test(td) && /\/exec/.test(td) && /Qualsevol/.test(td) && /cap compte de Xoriguer/.test(td), 'el diàleg explica els passos a Google Apps Script i que no passa per Xoriguer');
  ok(/pont\.php/.test(td) && /Baixa pont\.php/.test(td) && /Guia del pont/.test(td), 'i també el pont en PHP per a la web del club, i l\'enllaç a la guia');
  await P.click('.dialeg button:has-text("Copia el codi del pont")');
  await P.waitForTimeout(300);
  const codi = await P.evaluate(() => navigator.clipboard.readText());
  ok(codi.includes("var SERVIDOR = 'https://" + new URL(CLUB).host + "'") && codi.includes('function doPost'), 'el codi copiat és el pont d\'aquest servidor');
  await foto(P, 'y01-pont-dialeg', true);

  // l'adreça d'un pont d'un altre club no s'accepta
  await P.fill('.dialeg input[placeholder*="/exec"]', ALTRE);
  await P.click('.dialeg .botons button:has-text("Desa")');
  await P.waitForSelector('.dialeg h3:has-text("El pont no funciona")', { timeout: 20000 });
  const tAltre = await P.textContent('.dialeg');
  ok(/no és el pont d'aquest club/.test(tAltre), 'el pont d\'un altre club: «no és el pont d\'aquest club»' + (/no és el pont/.test(tAltre) ? '' : ' (diu: ' + tAltre.slice(0, 160) + ')'));
  await foto(P, 'y02-pont-altre');
  await P.click('.dialeg button:has-text("D\'acord"), .dialeg button:has-text("Tanca")');
  await P.waitForTimeout(300);

  // el bo
  await P.click('#ajustos-sinc button:has-text("Pont contra bloquejos")');
  await P.waitForSelector('.dialeg h3:has-text("Pont contra bloquejos")');
  await P.fill('.dialeg input[placeholder*="/exec"]', PONT);
  await P.click('.dialeg .botons button:has-text("Desa")');
  await P.waitForFunction(() => !document.querySelector('.dialeg-fons'), null, { timeout: 20000 });
  await P.waitForTimeout(500);
  ok(/Pont desat/.test(await P.textContent('body')), 'el pont bo es comprova i es desa');
  ok((await P.evaluate(() => localStorage.getItem('xoriguer-futbol') || '')).includes(PONT), 'l\'adreça del pont queda a la fitxa del club');
  ok(await P.locator('#ajustos-sinc button:has-text("Pont contra bloquejos ✓")').count() === 1, 'el botó mostra que hi ha pont');
  await P.click('#ajustos-sinc button:has-text("Sincronitza ara")');
  await P.waitForTimeout(1500);
  await A.sincronitza();
  ok(CA.club.pont === PONT, 'el pont arriba als altres aparells del club en sincronitzar');

  // ---------------------------------------------------------------- bloqueig: la junta sincronitza pel pont
  await bloqueja(P.context());
  perPont = 0;
  await P.click('#ajustos-sinc button:has-text("Sincronitza ara")');
  await P.waitForFunction(() => /pel pont/.test((document.getElementById('sinc-estat') || {}).textContent || ''), null, { timeout: 40000 });
  ok(perPont > 0, 'amb el servidor bloquejat, la junta sincronitza pel pont (' + perPont + ' peticions)');
  ok(/Sincronitzat/.test(await P.textContent('#sinc-estat')), 'i surt «Sincronitzat · pel pont»');
  await P.locator('#ajustos-sinc').scrollIntoViewIfNeeded();
  await foto(P, 'y03-junta-pel-pont');

  // ---------------------------------------------------------------- la família, amb un enllaç nou (porta el pont) i el servidor bloquejat
  perPont = 0;
  const F = await pagina(X.enllacFamilia(WEB, CLUB, acc, PONT), 'ca-ES', bloqueja);
  await F.waitForSelector('#v-familia.on h2:has-text("Marc Roca")', { timeout: 40000 });
  ok(perPont > 0 && await F.locator('#v-familia .ev-fam:has-text("C.F. Llunyà")').count() === 1, 'la família, amb el servidor bloquejat, veu la convocatòria pel pont');
  await foto(F, 'y04-familia-pel-pont', true);

  // ---------------------------------------------------------------- en castellà
  const E = await pagina(WEB + '#club=' + encodeURIComponent(CLUB) + '&u=presidencia', 'es-ES');
  await E.waitForSelector('.dialeg input[type=password]');
  await E.fill('.dialeg input[type=password]', 'falco-2026-club');
  await E.click('.dialeg .botons button:last-child');
  await E.waitForFunction(() => !document.querySelector('.dialeg-fons'), null, { timeout: 30000 });
  await E.waitForTimeout(1500);
  await anar(E, 'ajustos');
  await E.click('#ajustos-sinc button:has-text("Puente contra bloqueos")');
  await E.waitForSelector('.dialeg h3:has-text("Puente contra bloqueos")');
  ok(/Puente activo/.test(await E.textContent('.dialeg')) && /Copiar el código del puente/.test(await E.textContent('.dialeg')), 'en castellà: «Puente activo» i el botó de copiar');
  await foto(E, 'y05-pont-es', true);

  ok(!errors.length, 'sense errors a la consola' + (errors.length ? ': ' + errors.join(' | ') : ''));
} catch (e) { mal++; console.log('FALLA:', e.message); }
finally { await nav.close(); srv.close(); tancaServidor(W, DIR); }
console.log(mal ? `\n${mal} proves fallades` : '\nTot correcte');
process.exit(mal ? 1 : 0);
