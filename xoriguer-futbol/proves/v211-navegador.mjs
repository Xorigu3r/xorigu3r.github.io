// Xoriguer Futbol · prova de navegador de la 2.11: estadístiques dels jugadors (dades inventades).
//   node proves/v211-navegador.mjs
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const req = createRequire(path.resolve(AQUI, '../Xoriguer-Eines/proves-apps/package.json'));
const { chromium } = req('playwright-core');
const SORTIDA = path.join(AQUI, 'proves', 'captures-211');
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
const jugat = (id, data, gols, minuts, targetes = []) => ({ id, tipus: 'partit', data, hora: '10:00', rival: 'U.E. Inventada', casa: true, convocats: ['jm', 'jp', 'jb', 'jo'], assistencia: {},
  partit: { acabat: true, comencat: true, parts: 2, minutsPart: 30, tempsTotal: 3600000, minuts, gols, targetes } });
const M = m => m * 60000;
const club = { club: { nom: 'C.E. Exemple', escut: null }, exercicis: [], sessions: [], actiu: 'eqa', equips: [
  { id: 'eqa', o: 0, equip: { nom: 'C.E. Exemple', categoria: 'Aleví A', alCamp: 7, parts: 2, minutsPart: 30 }, directe: null, quotes: [], comunicats: [],
    jugadors: [{ id: 'jm', nom: 'Marc Roca', dorsal: '1' }, { id: 'jp', nom: 'Pau Vila', dorsal: '7' }, { id: 'jb', nom: 'Biel Soler', dorsal: '10' }, { id: 'jo', nom: 'Ona Mas', dorsal: '14' }],
    events: [
      jugat('e1', '2026-11-01', [{ qui: 'jp', assist: 'jb' }, { qui: 'jp' }, { rival: true }], { jm: M(60), jp: M(60), jb: M(40), jo: M(20) }, [{ qui: 'jb', color: 'groga' }]),
      jugat('e2', '2026-11-08', [{ qui: 'jb', assist: 'jo' }], { jm: M(60), jp: M(30), jb: M(60), jo: M(30) }),
      jugat('e3', '2026-11-15', [{ qui: 'jo' }, { qui: 'jo' }, { qui: 'jo' }], { jm: M(60), jp: M(60), jb: M(30), jo: M(30) }),
      { id: 't1', tipus: 'entreno', data: '2026-11-04', convocats: [], assistencia: { jm: 'si', jp: 'si', jb: 'no', jo: 'si' } },
      { id: 't2', tipus: 'entreno', data: '2026-11-11', convocats: [], assistencia: { jm: 'si', jp: 'no', jb: 'no', jo: 'si' } }] }] };

try {
  await p.goto(URL0);
  await p.evaluate(c => localStorage.setItem('xoriguer-futbol', JSON.stringify(c)), club);
  await p.reload();
  await anar(p, 'estadistiques');
  await p.waitForSelector('#v-estadistiques table.taula-est');
  const noms = async () => (await p.locator('#v-estadistiques table.taula-est tbody .nom').allTextContents()).map(t => t.replace(/^\d+/, ''));
  ok((await noms())[0] === 'Ona Mas', 'per defecte, ordenat per gols (Ona, 3)');
  ok((await p.textContent('#v-estadistiques .podis')).includes('Pau Vila'), 'podis: golejadors');
  ok((await p.textContent('#v-estadistiques .podi:has(h3:has-text("Entrenaments"))')).includes('100%'), 'podis: entrenaments');
  ok((await p.textContent('#v-estadistiques')).includes('3 partits amb dades'), 'quants partits amb dades');
  const fila = await p.locator('#v-estadistiques tbody tr:has-text("Biel Soler") td').allTextContents();
  ok(fila[1] === '3' && fila[2] === '130' && fila[4] === '1' && fila[5] === '1' && fila[7] === '1' && fila[9] === '0%', 'fila de Biel: 3 PJ, 130 min, 1 gol, 1 ass., 1 groga, 0% entrenaments (' + fila.join('|') + ')');
  await foto('estadistiques', true);
  await p.click('#v-estadistiques th:has-text("Min")');
  ok((await noms())[0] === 'Marc Roca', 'ordenat per minuts (Marc, 180)');
  await p.click('#v-estadistiques th:has-text("Min")');
  ok((await noms())[0] === 'Ona Mas', 'tornar a tocar: al revés (Ona, 80)');
  await p.click('#v-estadistiques button:has-text("Darrers 5 partits")');
  ok((await p.locator('#v-estadistiques tbody tr').count()) === 4, 'darrers 5 partits');
  await p.click('#v-estadistiques tbody tr:has-text("Pau Vila")');
  await p.waitForSelector('.dialeg');
  ok((await p.textContent('.dialeg')).includes('Assistències'), 'tocar un jugador obre la fitxa');
  await p.click('.dialeg button:has-text("Desa")');
  await p.setViewportSize({ width: 390, height: 800 });
  await anar(p, 'estadistiques');
  await p.waitForTimeout(600);
  await foto('mobil', true);
  ok(!errors.length, 'sense errors a la consola' + (errors.length ? ': ' + errors.join(' | ') : ''));
} catch (e) { mal++; console.log('FALLA:', e.message); await foto('error', true).catch(() => {}); }
await nav.close(); srv.close();
console.log(mal ? `\n${mal} proves fallades` : '\nTot correcte · captures a ' + SORTIDA);
process.exit(mal ? 1 : 0);
