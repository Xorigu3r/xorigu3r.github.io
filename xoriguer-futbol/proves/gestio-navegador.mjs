// Xoriguer Futbol · prova de navegador de la gestió del club (2.1 i 2.2), sense club sincronitzat:
// documents, camps i vestidors, equipacions, avaluacions i remesa SEPA.   node proves/gestio-navegador.mjs
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { anar, seccio as seccioClub, clica } from './nav.mjs';

const AQUI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const req = createRequire(path.resolve(AQUI, '../Xoriguer-Eines/proves-apps/package.json'));
const { chromium } = req('playwright-core');
const SORTIDA = path.join(AQUI, 'proves', 'captures-gestio');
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
const nav = await chromium.launch({ executablePath: edge(), headless: true });
const errors = [];
let mal = 0;
const ok = (c, t) => { if (!c) { mal++; console.log('FALLA:', t); } else console.log('ok  ', t); };
const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ca-ES', isMobile: true, hasTouch: true, acceptDownloads: true });
const p = await ctx.newPage();
p.on('pageerror', e => errors.push(e.message));
p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await p.clock.install({ time: new Date('2026-12-12T09:30:00') });
await p.goto(URL0);
await p.evaluate(() => { window.print = () => { window.__imp = document.querySelector('.per-imprimir').outerHTML; }; });
const imp = () => p.evaluate(() => window.__imp || '');
const foto = (nom, ple) => p.screenshot({ path: path.join(SORTIDA, nom + '.png'), fullPage: !!ple });
const D = '.dialeg';
const clubSeg = t => seccioClub(p, t);
const obreFitxa = async nom => { await anar(p, 'plantilla'); await p.click(`#v-plantilla .llista-jugadors .item:has-text("${nom}")`); };
const seccio = async t => { await p.click(`${D} summary:has-text("${t}")`); };

try {
  // equip i plantilla
  await anar(p, 'ajustos');
  await p.fill('#ajustos-equip input >> nth=0', 'C.E. Exemple');
  await p.press('#ajustos-equip input >> nth=0', 'Tab');
  await anar(p, 'plantilla');
  await p.click('text=Enganxa una llista de noms');
  await p.fill(`${D} textarea`, '1 Marc\n2 Pol\n3 Arnau');
  await p.click(`${D} button:has-text("Afegeix")`);

  // ---------------------------------------------------------------- documents
  await obreFitxa('Marc');
  await seccio('Llicència i documents');
  await p.fill(`${D} input[placeholder="Número de llicència"]`, 'LL-123');
  await p.locator(`${D} .seccio-fitxa >> nth=0`).locator('input[type=date] >> nth=1').fill('2026-11-30');
  await p.click(`${D} .seccio-fitxa .segments button:has-text("No")`);
  await foto('01-fitxa-docs');
  await p.click(`${D} .botons.fi button:has-text("Desa")`);
  ok(await p.locator('#v-plantilla .xip.vermell:has-text("Revisió caducada")').count() === 1, 'plantilla: avís de revisió caducada');
  await clubSeg('Documents');
  ok(await p.locator('#v-club .item').count() === 3, 'documents: els 3 jugadors tenen coses pendents');
  ok((await p.textContent('#v-club')).includes('Revisió caducada'), 'documents: surt la revisió caducada');
  await foto('02-documents', true);

  // ---------------------------------------------------------------- camps i vestidors
  await clubSeg('Camps');
  await p.click('#v-club button:has-text("+ Camp")');
  await p.fill(`${D} input`, 'Camp 1');
  await p.click(`${D} .botons.fi button:has-text("Desa")`);
  await p.click('#v-club button:has-text("+ Vestidor")');
  await p.fill(`${D} input`, 'Vestidor 1');
  await p.click(`${D} .botons.fi button:has-text("Desa")`);
  for (const [ini, fi] of [['18:00', '19:30'], ['19:00', '20:00']]) {
    await p.click('#v-club button:has-text("Franja nova")');
    await p.fill(`${D} input[type=time] >> nth=0`, ini);
    await p.fill(`${D} input[type=time] >> nth=1`, fi);
    await p.locator(`${D} select >> nth=4`).selectOption({ label: 'Vestidor 1' });
    await p.click(`${D} .botons.fi button:has-text("Desa")`);
  }
  ok(await p.locator('#v-club .quadre .conflicte').count() === 2, 'quadrant: les dues franges que es trepitgen surten en vermell');
  await foto('03-camps', true);
  await p.click('#v-club button:has-text("Entrenaments al calendari")');
  await p.click(`${D} .botons.fi button:has-text("Posa")`);
  const nEv = await p.evaluate(() => JSON.parse(localStorage.getItem('xoriguer-futbol')).equips[0].events.filter(e => e.tipus === 'entreno').length);
  ok(nEv === 8, 'calendari: 8 entrenaments (2 franges × 4 setmanes), van ' + nEv);
  await p.click('#v-club button:has-text("Entrenaments al calendari")');
  await p.click(`${D} .botons.fi button:has-text("Posa")`);
  const nEv2 = await p.evaluate(() => JSON.parse(localStorage.getItem('xoriguer-futbol')).equips[0].events.filter(e => e.tipus === 'entreno').length);
  ok(nEv2 === 8, 'calendari: tornar-ho a fer no els duplica');

  // ---------------------------------------------------------------- equipacions
  await clubSeg('Equipacions');
  await p.click('#v-club button:has-text("Equipació bàsica")');
  ok(await p.locator('#v-club .comanda').count() === 5, 'equipacions: 5 peces bàsiques');
  await obreFitxa('Pol');
  await seccio('Equipació');
  await p.locator(`${D} .talles select >> nth=0`).selectOption('M');
  await p.locator(`${D} .talles select >> nth=1`).selectOption('10');
  await p.locator(`${D} .talles input[type=checkbox] >> nth=1`).check();
  await p.click(`${D} .botons.fi button:has-text("Desa")`);
  await clubSeg('Equipacions');
  ok((await p.textContent('#v-club .comanda >> nth=0')).includes('Falten 1') && (await p.textContent('#v-club .comanda >> nth=1')).includes('Tot lliurat'), 'equipacions: comanda amb la samarreta pendent i el pantaló lliurat');
  await foto('04-equipacions', true);

  // ---------------------------------------------------------------- avaluació i informe
  await obreFitxa('Arnau');
  await p.click(`${D} .botons.fi button:has-text("Avaluació")`);
  await p.locator(`${D} .crit >> nth=0`).locator('button:has-text("4")').click();
  await p.locator(`${D} .crit >> nth=3`).locator('button:has-text("5")').click();
  await p.fill(`${D} textarea`, 'Molt bona actitud.');
  await foto('05-avaluacio');
  await p.click(`${D} .botons.fi button:has-text("Desa")`);
  const aval = await p.evaluate(() => JSON.parse(localStorage.getItem('xoriguer-futbol')).equips[0].jugadors.find(j => j.nom === 'Arnau').aval);
  ok(aval && aval['2026-27 T1'] && aval['2026-27 T1'].v.tecnica === 4 && aval['2026-27 T1'].v.actitud === 5, 'avaluació desada al primer trimestre');
  await obreFitxa('Arnau');
  await p.click(`${D} .botons.fi button:has-text("Informe")`);
  await p.waitForTimeout(300);
  ok((await p.textContent(`${D} .informe-text`)).includes('Avaluació 2026-27 T1'), "l'informe de text porta l'avaluació");
  await p.click(`${D} .botons.fi button:has-text("Imprimeix")`);
  ok((await imp()).includes('fi-aval'), 'l\'informe porta l\'avaluació');
  await p.evaluate(() => { document.querySelectorAll('.dialeg-fons').forEach(x => x.remove()); });

  // ---------------------------------------------------------------- tresoreria i remesa SEPA
  await anar(p, 'quotes');
  await p.fill('#v-quotes input >> nth=0', "Quota d'octubre");
  await p.fill('#v-quotes input >> nth=1', '30');
  await p.click('#v-quotes button:has-text("Afegeix")');
  await clubSeg('Tresoreria');
  const tc = '#v-club .targeta';
  await p.locator(`${tc} input >> nth=1`).fill('G43000000');
  await p.locator(`${tc} input >> nth=4`).fill('ES91 2100 0418 4502 0005 1332');
  await p.click(`${tc} button:has-text("Desa")`);
  await obreFitxa('Marc');
  await seccio('Domiciliació bancària');
  await p.fill(`${D} input[placeholder="Titular del compte"]`, 'Anna Puig');
  await p.fill(`${D} input[placeholder^="ES00"]`, 'ES12 3456');
  ok((await p.textContent(`${D} .seccio-fitxa >> nth=-1`)).includes('no és correcte'), 'IBAN dolent: ho avisa');
  await p.fill(`${D} input[placeholder^="ES00"]`, 'es79 2100 0813 6101 2345 6789');
  ok((await p.textContent(`${D} .seccio-fitxa >> nth=-1`)).includes('IBAN correcte'), 'IBAN bo');
  await foto('06-domiciliacio');
  await p.click(`${D} .botons.fi button:has-text("Desa")`);
  await clubSeg('Tresoreria');
  ok((await p.textContent('#v-club')).includes('1/3'), 'tresoreria: 1 de 3 amb domiciliació');
  await p.click('#v-club button:has-text("Remesa nova")');
  await p.locator(`${D} .triar input[type=checkbox]`).first().check();
  await p.click(`${D} .botons.fi button:has-text("Continua")`);
  ok((await p.textContent(D)).includes('2 sense IBAN'), 'remesa: avisa dels 2 que no tenen IBAN');
  await foto('07-remesa');
  const [baix] = await Promise.all([p.waitForEvent('download'), p.click(`${D} .botons.fi button:has-text("Fes la remesa")`)]);
  const xml = fs.readFileSync(await baix.path(), 'utf8');
  ok(baix.suggestedFilename().startsWith('remesa-') && xml.includes('pain.008.001.02') && xml.includes('<NbOfTxs>1</NbOfTxs>') && xml.includes('<IBAN>ES7921000813610123456789</IBAN>') && xml.includes('<SeqTp>FRST</SeqTp>'), 'remesa: fitxer SEPA amb el rebut d\'en Marc');
  ok(xml.includes('<Id>' + G.idCreditor('G43000000') + '</Id>'), 'remesa: identificador de creditor calculat del NIF');
  await anar(p, 'quotes');
  ok((await p.textContent('.quota')).includes('1 de 3'), 'quotes: en Marc consta com a pagat');
  await p.click('#v-quotes .quota button:has-text("Rebuts")');
  await p.waitForTimeout(300);
  ok((await imp()).split('full-rebut').length === 2 && (await imp()).includes('Domiciliació bancària'), 'rebut imprimible');
  // devolució
  await clubSeg('Tresoreria');
  await p.click('#v-club .llista .item.clic');
  await p.locator(`${D} .triar input[type=checkbox]`).first().check();
  await p.click(`${D} .botons.fi button:has-text("Desa")`);
  await anar(p, 'quotes');
  ok((await p.textContent('.quota')).includes('0 de 3'), 'rebut retornat: torna a estar pendent');
  // la segona remesa ja és recurrent
  await clubSeg('Tresoreria');
  await p.click('#v-club button:has-text("Remesa nova")');
  await p.locator(`${D} .triar input[type=checkbox]`).first().check();
  await p.click(`${D} .botons.fi button:has-text("Continua")`);
  const [b2] = await Promise.all([p.waitForEvent('download'), p.click(`${D} .botons.fi button:has-text("Fes la remesa")`)]);
  ok(fs.readFileSync(await b2.path(), 'utf8').includes('<SeqTp>RCUR</SeqTp>'), 'segona remesa: recurrent (RCUR)');
  await foto('08-tresoreria', true);
  // mandats per signar
  await p.click('#v-club button:has-text("Mandats per signar")');
  await p.waitForTimeout(300);
  ok((await imp()).split('full-mandat').length === 3, 'mandats per signar: els 2 que no en tenen');
  // ---------------------------------------------------------------- fitxa del club
  await anar(p, 'ajustos');
  await p.click('#ajustos-club .fitxa-club button:has-text("Edita la fitxa")');
  await p.fill(`${D} input >> nth=0`, 'C.E. Exemple');
  await p.fill(`${D} input >> nth=2`, '1925');
  await p.fill(`${D} input >> nth=5`, '977 000 000');
  const [triaE] = await Promise.all([p.waitForEvent('filechooser'), p.click(`${D} .botons.fi button:has-text("Escut")`)]);
  await triaE.setFiles(path.join(AQUI, 'icons', 'icon-512.png'));
  await p.waitForSelector(`${D} .escut-gran img`);
  await p.click(`${D} .botons.fi button:has-text("Desa")`);
  const fc = await p.textContent('#ajustos-club .fitxa-club');
  ok(fc.includes('C.E. Exemple') && fc.includes('1925') && fc.includes('G43000000') && fc.includes('977 000 000') && await p.locator('#ajustos-club .fitxa-club .escut-gran img').count() === 1, 'fitxa del club: nom, escut, NIF, fundació i telèfon');
  await anar(p, 'equips');
  ok(await p.locator('#v-club .equips-club .item').count() === 1, 'pàgina Equips: llista d\'equips');
  await p.reload();
  await p.waitForSelector('#v-club.on .inici-cap');
  ok(await p.locator('#v-club.on .inici-cap .escut-mig img').count() === 1 && (await p.textContent('#v-club.on .inici-cap h1')) === 'C.E. Exemple', 'en tornar a obrir l\'app surt l\'inici del club, amb l\'escut i el nom');
  await foto('09-fitxa-club', true);
} catch (e) { mal++; console.log('FALLA:', e.message.split('\n')[0]); await foto('error'); }

ok(!errors.length, 'sense errors a la consola' + (errors.length ? ': ' + errors.join(' | ') : ''));
await nav.close(); srv.close();
console.log(mal ? `\n${mal} proves fallades` : '\nTot correcte · captures a ' + SORTIDA);
process.exit(mal ? 1 : 0);
