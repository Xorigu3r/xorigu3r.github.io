// Xoriguer Futbol · prova de navegador de la 2.7.1: actes de la FCF (dues d'un cop, inventades) i gols i targetes a mà.
//   node proves/v271-navegador.mjs
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const req = createRequire(path.resolve(AQUI, '../Xoriguer-Eines/proves-apps/package.json'));
const { chromium } = req('playwright-core');
const SORTIDA = path.join(AQUI, 'proves', 'captures-271');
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
import { actaHtml } from './acta-fcf.mjs';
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
const club = { club: { nom: 'C.E. Exemple', escut: null }, exercicis: [], sessions: [], actiu: 'eqa', equips: [
  { id: 'eqa', o: 0, equip: { nom: 'C.E. Exemple', categoria: 'Aleví A', alCamp: 7, parts: 2, minutsPart: 30 }, directe: null, quotes: [], comunicats: [],
    jugadors: [{ id: 'jm', nom: 'Marc Roca', dorsal: '1' }, { id: 'jp', nom: 'Pau Vila', dorsal: '7' }, { id: 'jb', nom: 'Biel Soler', dorsal: '10' }, { id: 'jo', nom: 'Ona Mas', dorsal: '14' }],
    events: [{ id: 'ev1', tipus: 'partit', data: '2026-10-17', hora: '10:30', rival: 'U.E. Inventada', casa: false, convocats: [], assistencia: {}, partit: null, fcfGols: [3, 2] }] },
  { id: 'eqb', o: 1, equip: { nom: 'C.E. Exemple', categoria: 'Infantil A', parts: 2, minutsPart: 35 }, directe: null, quotes: [], comunicats: [],
    jugadors: [{ id: 'ja', nom: 'Arnau Puig', dorsal: '5' }, { id: 'jl', nom: 'Laia Font', dorsal: '8' }, { id: 'jn', nom: 'Nil Bosch', dorsal: '9' }], events: [] }] };
const acta1 = actaHtml({ data: '2026-10-17', hora: '10:30', local: 'U.E. INVENTADA', visitant: 'C.E. EXEMPLE', res: [2, 3],
  titL: [['9', 'DAVANTER RIVAL, PEP']], supL: [],
  titV: [['1', 'ROCA, MARC', { c: true }], ['7', 'VILA, PAU', { ev: [[20, 'normal'], [50, 'normal'], [55, 'groga']] }], ['10', 'SOLER, BIEL', { ev: [[44, 'normal']] }]], supV: [['14', 'MAS, ONA']],
  gols: [['1 - 0', 'U.E. INVENTADA', 12, '9', 'DAVANTER RIVAL, PEP'], ['1 - 1', 'C.E. EXEMPLE', 20, '7', 'VILA, PAU'], ['1 - 2', 'C.E. EXEMPLE', 44, '10', 'SOLER, BIEL'],
    ['2 - 2', 'U.E. INVENTADA', 48, '9', 'DAVANTER RIVAL, PEP'], ['2 - 3', 'C.E. EXEMPLE', 50, '7', 'VILA, PAU']] });
// el segon, d'un altre equip del club i d'un partit que no és al calendari
const acta2 = actaHtml({ data: '2026-11-07', hora: '12:00', local: 'C.E. EXEMPLE', visitant: 'C.F. FICTICI', res: [1, 0], estadi: 'CAMP MUNICIPAL INVENTAT',
  titL: [['5', 'PUIG, ARNAU', { ev: [[33, 'penal']] }], ['8', 'FONT, LAIA'], ['9', 'BOSCH, NIL'], ['11', 'NOVA JUGADORA, MIA']], supL: [],
  titV: [['1', 'PORTER FICTICI, ROC']], supV: [], gols: [['1 - 0', 'C.E. EXEMPLE', 33, '5', 'PUIG, ARNAU', 'penal']] });

try {
  await p.goto(URL0);
  await p.evaluate(c => localStorage.setItem('xoriguer-futbol', JSON.stringify(c)), club);
  await p.reload();
  await anar(p, 'calendari');
  await clica(p, '#v-calendari button:has-text("Actes")');
  await p.setInputFiles(`${D} input[type=file]`, [{ name: 'acta1.htm', mimeType: 'text/html', buffer: Buffer.from(acta1) }, { name: 'acta2.htm', mimeType: 'text/html', buffer: Buffer.from(acta2) }]);
  ok((await p.textContent(D)).includes('2 actes'), 'dues actes obertes d\'un cop');
  await p.click(`${D} button:has-text("Continua")`);
  await p.waitForSelector(`${D} .llista .item >> nth=1`);
  const res = await p.textContent(D);
  ok(res.includes('Aleví A') && res.includes('Infantil A') && res.includes('Partit nou al calendari') && /Nova Jugadora/.test(res), 'cada acta al seu equip; el partit que no hi era, nou (' + res.replace(/\s+/g, ' ').slice(0, 300) + ')');
  await foto('a01-actes');
  await p.check(`${D} label:has-text("Afegeix-los a la plantilla") input`);
  await p.click(`${D} button:has-text("Importa")`);
  await p.waitForTimeout(300);
  const cal = await p.textContent('#v-calendari');
  ok(/Pau 2, Biel/.test(cal) && /3 – 2|2 – 3/.test(cal) && cal.includes('3 convocats') === false, 'al calendari: el resultat i els golejadors (' + cal.replace(/\s+/g, ' ').slice(0, 400) + ')');
  const dades = await p.evaluate(() => JSON.parse(localStorage.getItem('xoriguer-futbol')));
  const e1 = dades.equips[0].events.find(e => e.id === 'ev1');
  ok(e1.partit && e1.partit.acabat && e1.convocats.length === 4 && e1.partit.targetes.length === 1 && e1.partit.minuts.jo === 0, 'el partit queda jugat amb els convocats, la targeta i els minuts');
  const t2 = dades.equips[1];
  ok(t2.events.length === 1 && t2.events[0].rival === 'C.F. Fictici' && t2.events[0].casa === true && t2.jugadors.some(j => j.nom === 'Mia Nova Jugadora') && t2.events[0].partit.gols[0].penal, 'l\'altre equip: partit nou, la jugadora afegida i el penal');
  await foto('a02-calendari', true);

  // ---------------------------------------------------------------- gols i targetes a mà: l'Ona va sortir i va marcar el que no tenia golejador
  await p.click('#v-calendari .item:has-text("U.E. Inventada")');
  await p.click(`${D} button:has-text("Gols i targetes")`);
  await p.waitForSelector(`${D} .fila-gols`);
  const ona = p.locator(`${D} .fila-gols:has-text("Ona Mas")`);
  await ona.locator('input[type=checkbox]').check();
  await ona.locator('.compta-gols button:has-text("+")').click();
  await p.locator(`${D} .fila-gols:has-text("Pau Vila") .compta-gols button:has-text("−")`).click();
  ok((await p.textContent(`${D} .xifra b`)).replace(/\s/g, '') === '3–2', 'el resultat es recalcula');
  await foto('a03-gols-a-ma');
  await p.click(`${D} button:has-text("Desa")`);
  await p.waitForTimeout(300);
  const e1b = (await p.evaluate(() => JSON.parse(localStorage.getItem('xoriguer-futbol')))).equips[0].events.find(e => e.id === 'ev1');
  const gq = q => e1b.partit.gols.filter(g => g.qui === q).length;
  ok(gq('jo') === 1 && gq('jp') === 1 && gq('jb') === 1 && e1b.partit.minuts.jo > 0 && e1b.fcfGols.join() === '3,2', 'desat: Ona hi ha jugat i ha marcat, Pau en té un');
  ok(/Biel, Ona, Pau|Pau, Biel, Ona|Biel, Pau, Ona|Ona, Biel, Pau|Ona, Pau, Biel|Pau, Ona, Biel/.test(await p.textContent('#v-calendari')), 'al calendari, els tres golejadors');
  ok(!errors.length, 'sense errors a la consola' + (errors.length ? ': ' + errors.join(' | ') : ''));
} catch (e) { mal++; console.log('FALLA:', e.message); await foto('error', true).catch(() => {}); }
await nav.close(); srv.close();
console.log(mal ? `\n${mal} proves fallades` : '\nTot correcte · captures a ' + SORTIDA);
process.exit(mal ? 1 : 0);
