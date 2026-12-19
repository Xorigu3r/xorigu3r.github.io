// Xoriguer Futbol · prova de navegador de la 2.9: amonestacions, sancions i avisos (dades inventades).
//   node proves/v29-navegador.mjs
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const req = createRequire(path.resolve(AQUI, '../Xoriguer-Eines/proves-apps/package.json'));
const { chromium } = req('playwright-core');
const SORTIDA = path.join(AQUI, 'proves', 'captures-29');
fs.mkdirSync(SORTIDA, { recursive: true });
const G = createRequire(import.meta.url)('../js/gestio.js');

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => {
  let f = path.join(AQUI, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (f.endsWith(path.sep)) f = path.join(f, 'index.html');
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
}).listen(0);
const URL0 = `http://127.0.0.1:${srv.address().port}/index.html`;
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
import { anar, seccio, clica } from './nav.mjs';
const nav = await chromium.launch({ executablePath: edge(), headless: true });
const errors = [];
let mal = 0;
const ok = (c, t) => { if (!c) { mal++; console.log('FALLA:', t); } else console.log('ok  ', t); };
const ctx = await nav.newContext({ viewport: { width: 1280, height: 860 }, locale: 'ca-ES' });
const p = await ctx.newPage();
p.on('pageerror', e => errors.push(e.message));
p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await p.clock.install({ time: new Date('2026-12-12T09:30:00') });
const foto = (nom, ple) => p.screenshot({ path: path.join(SORTIDA, nom + '.png'), fullPage: !!ple });
const D = '.dialeg';
const jugat = (id, data, targetes) => ({ id, tipus: 'partit', data, hora: '10:00', rival: 'U.E. Inventada', casa: true, convocats: ['jm', 'jp', 'jb', 'jo'], assistencia: {},
  partit: { acabat: true, comencat: true, parts: 2, minutsPart: 30, minuts: {}, gols: [], targetes } });
const g = qui => ({ min: 10, part: 1, qui, color: 'groga' });
const club = { club: { nom: 'C.E. Exemple', escut: null }, exercicis: [], sessions: [], actiu: 'eqa', equips: [
  { id: 'eqa', o: 0, equip: { nom: 'C.E. Exemple', categoria: 'Aleví A', alCamp: 7, parts: 2, minutsPart: 30 }, directe: null, quotes: [], comunicats: [],
    jugadors: [{ id: 'jm', nom: 'Marc Roca', dorsal: '1' }, { id: 'jp', nom: 'Pau Vila', dorsal: '7' }, { id: 'jb', nom: 'Biel Soler', dorsal: '10' }, { id: 'jo', nom: 'Ona Mas', dorsal: '14' }],
    events: [jugat('e1', '2026-11-08', [g('jp')]), jugat('e2', '2026-11-15', [g('jp')]), jugat('e3', '2026-11-22', [g('jp'), g('jm')]),
      jugat('e4', '2026-12-06', [g('jp'), { min: 40, part: 2, qui: 'jb', color: 'vermella' }]),
      { id: 'e5', tipus: 'partit', data: '2026-12-13', hora: '11:00', rival: 'C.F. Fictici', casa: false, convocats: [], assistencia: {}, partit: null }] },
  { id: 'eqb', o: 1, equip: { nom: 'C.E. Exemple', categoria: 'Infantil A', parts: 2, minutsPart: 35 }, directe: null, quotes: [], comunicats: [],
    jugadors: [{ id: 'ja', nom: 'Arnau Puig', dorsal: '5' }], events: [] }] };

try {
  await p.goto(URL0);
  await p.evaluate(c => localStorage.setItem('xoriguer-futbol', JSON.stringify(c)), club);
  await p.reload();
  // inici: què cal fer
  const qf = await p.textContent('#v-club .per-fer');
  ok(qf.includes('sancionats per al partit') && qf.includes('Biel') && qf.includes('a una groga de la sanció') && qf.includes('Pau'), 'què cal fer: el sancionat i qui és a una groga');
  await foto('s01-inici');
  // plantilla: amonestacions
  await anar(p, 'plantilla');
  const am = p.locator('#v-plantilla .amonestacions');
  ok(await am.count() === 1, 'plantilla: apartat d\'amonestacions');
  const biel = await am.locator('.item:has-text("Biel Soler")').textContent();
  ok(biel.includes('Sancionat: 1 partit') && biel.includes('no pot jugar'), 'Biel: vermella directa, 1 partit, no pot jugar el proper');
  ok((await am.locator('.item:has-text("Pau Vila")').textContent()).includes('En perill') && (await am.locator('.item:has-text("Pau Vila")').textContent()).includes('4/5'), 'Pau: 4 de 5 grogues, en perill');
  ok((await am.locator('.item').first().textContent()).includes('Biel'), 'primer els sancionats');
  ok(await p.locator('#v-plantilla .llista-jugadors .item:has-text("Biel Soler") .xip:has-text("Sancionat")').count() >= 1, 'a la llista de jugadors, Biel surt sancionat');
  await foto('s02-amonestacions', true);
  // el comitè li posa 3 partits
  await am.locator('.item:has-text("Biel Soler")').click();
  await p.selectOption(`${D} select`, '3');
  await p.click(`${D} button:has-text("Desa")`);
  ok((await am.locator('.item:has-text("Biel Soler")').textContent()).includes('Sancionat: 3 partits'), 'el comitè posa 3 partits');
  // cicle de 4 grogues: en Pau queda sancionat
  await am.locator('button:has-text("Cicle de 5 grogues")').click();
  await p.fill(`${D} input`, '4');
  await p.click(`${D} button:has-text("Desa")`);
  ok((await am.locator('.item:has-text("Pau Vila")').textContent()).includes('Sancionat: 1 partit'), 'cicle de 4: la quarta groga d\'en Pau és sanció');
  // convocatòria del proper partit
  await anar(p, 'calendari');
  await p.click('#v-calendari .item:has-text("Fictici")');
  ok(await p.locator(`${D} label:has-text("Biel Soler") .xip:has-text("Sancionat")`).count() === 1, 'convocatòria: Biel surt sancionat');
  await foto('s03-convocatoria');
  await p.click(`${D} .dialeg-cap button`);
  // equips: quants sancionats té cada equip
  await anar(p, 'equips');
  ok(await p.locator('#v-club .equips-club .item:has-text("Aleví A") .xip:has-text("Sancionats 2")').count() === 1, 'equips: l\'Aleví A té 2 sancionats');
  ok(!errors.length, 'sense errors a la consola' + (errors.length ? ': ' + errors.join(' | ') : ''));
} catch (e) { mal++; console.log('FALLA:', e.message); await foto('error', true).catch(() => {}); }
await nav.close(); srv.close();
console.log(mal ? `\n${mal} proves fallades` : '\nTot correcte · captures a ' + SORTIDA);
process.exit(mal ? 1 : 0);
