// Xoriguer Futbol · prova de navegador: fa servir l'app de cap a peus (mòbil) i en treu captures.
//   node proves/navegador.mjs [carpeta-captures]
// Fa servir l'Edge instal·lat i el playwright-core de Xoriguer-Eines/proves-apps (no baixa res).
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { anar, seccio, clica, contrasenyaFitxer } from './nav.mjs';

const AQUI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const req = createRequire(path.resolve(AQUI, '../Xoriguer-Eines/proves-apps/package.json'));
const { chromium } = req('playwright-core');
const SORTIDA = path.resolve(process.argv[2] || path.join(AQUI, 'proves', 'captures'));
fs.mkdirSync(SORTIDA, { recursive: true });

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

async function pagina(idioma) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: idioma, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push(idioma + ': ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errors.push(idioma + ': ' + m.text()); });
  await p.clock.install({ time: new Date('2026-12-12T09:30:00') });
  await p.goto(URL0);
  return p;
}
const foto = (p, nom, ple) => p.screenshot({ path: path.join(SORTIDA, nom + '.png'), fullPage: !!ple });

// ---------------------------------------------------------------- català: recorregut sencer
const p = await pagina('ca-ES');
await foto(p, '01-buit');
// equip
await anar(p, 'ajustos');
await p.fill('#ajustos-equip input >> nth=0', 'CE Xoriguer');
await p.press('#ajustos-equip input >> nth=0', 'Tab');
// plantilla: enganxa una llista
await anar(p, 'plantilla');
await p.click('text=Enganxa una llista de noms');
await p.fill('.dialeg textarea', '1 Marc\n2 Pol\n3 Arnau\n4 Biel\n5 Jan\n6 Martí\n7 Pau\n8 Nil\n9 Eric\n10 Hugo\n11 Àlex\n12 Oriol');
await p.click('.dialeg button:has-text("Afegeix")');
ok(await p.locator('#v-plantilla .llista-jugadors .item').count() === 12, 'plantilla: 12 jugadors afegits');
// porter
await p.click('#v-plantilla .llista-jugadors .item >> nth=0');
await p.selectOption('.dialeg select', 'POR');
await p.click('.dialeg button:has-text("Desa")');
// foto i lesió
await p.click('#v-plantilla .llista-jugadors .item:has-text("Biel")');
const [triaF] = await Promise.all([p.waitForEvent('filechooser'), p.click('.dialeg .foto-editor button:has-text("Foto")')]);
await triaF.setFiles(path.join(AQUI, 'icons', 'icon-512.png'));
await p.waitForFunction(() => (document.querySelector('.dialeg .foto-gran')?.style.backgroundImage || '').includes('data:image/jpeg'));
await p.click('.dialeg .segments button:has-text("Lesionat")');
await p.fill('.dialeg input[type=date]', '2026-12-20');
await p.waitForTimeout(300);
await foto(p, '01b-fitxa-foto');
await p.click('.dialeg button:has-text("Desa")');
ok(await p.locator('#v-plantilla .dorsal.foto').count() === 1, 'foto: surt a la plantilla');
ok(await p.locator('#v-plantilla .xip-baixa').count() === 1, 'lesionat: surt a la plantilla');
// calendari: partit nou
await anar(p, 'calendari');
await p.click('#v-calendari button:has-text("Partit")');
await p.fill('.dialeg input[placeholder="Rival"]', 'UE Rival');
await p.fill('.dialeg input[list=llocs-club]', 'Camp Municipal');
ok(!(await p.isChecked('.dialeg .check-fila:has-text("Biel") input')), 'convocatòria: el lesionat no hi és');
await foto(p, '02-convocatoria');
await p.click('.dialeg button:has-text("Desa")');
ok(await p.locator('#v-calendari .event').count() === 1, 'calendari: partit desat');
// entrenament
await p.click('#v-calendari button:has-text("Entrenament")');
await p.click('.dialeg button:has-text("Tots han vingut")');
await p.click('.dialeg .asis >> nth=2'); await p.click('.dialeg .asis >> nth=2');
await p.click('.dialeg button:has-text("Desa")');
await foto(p, '03-calendari');
// partit
await anar(p, 'partit');
await foto(p, '04-proper');
await p.click('text=Comença el partit');
ok(await p.locator('.fitxa-camp').count() === 7, 'partit: 7 al camp');
ok(await p.locator('.jugadors-f .jf').count() === 4, 'partit: 4 a la banqueta (11 convocats)');
await p.click('text=Xiulet inicial');
await p.clock.runFor(12 * 60000);
ok((await p.textContent('#rellotge')).startsWith('12:'), 'rellotge a 12 minuts');
ok(await p.locator('.sug').count() >= 3, 'canvis suggerits');
await foto(p, '05-directe', true);
await p.click('.sug button >> nth=0');
await p.click('text=Gol nostre');
await p.click('.dialeg .qui button:has-text("Pau")');
await p.click('.dialeg .assist button:has-text("Jan")');
await p.click('.dialeg button:has-text("Apunta el gol")');
await p.click('text=Gol rival');
await p.click('.mf-gols-botons button:has-text("Targeta")');
await p.click('.dialeg .xip-tria:has-text("Pau")');
await p.click('.dialeg button:has-text("Apunta-la")');
ok(await p.locator('.d-peu .tg.groga').count() === 1, 'targeta groga apuntada');
ok((await p.textContent('.mf-equips')).includes('1') , 'marcador 1-1');
// canvi manual: un del camp i un de la banqueta
await p.click('.fitxa-camp >> nth=3');
await p.click('.jugadors-f .jf >> nth=0');
// dos del camp: es canvien la posició
await p.click('.fitxa-camp >> nth=1');
await p.click('.fitxa-camp >> nth=2');
ok((await p.textContent('#avis')).includes('es canvien la posició'), 'camp: dos jugadors es canvien la posició');
// pla de rotació fet a mitja part (minut 12): es refà amb els minuts reals
await p.click('.pla-buit button');
ok(await p.locator('.graella-pla tbody tr').count() === 11, 'pla: graella amb els 11 convocats');
await p.check('.dialeg .rota-pos input');
ok(await p.locator('.graella-pla td.gp-c.dins:has-text("DEF")').count() > 0 && await p.locator('.graella-pla td.gp-c.dins:has-text("DAV")').count() > 0, 'pla: cada casella diu la posició');
await p.waitForTimeout(400);
await foto(p, '05b-pla');
await p.click('.dialeg button:has-text("Fes servir el pla")');
await p.clock.runFor(5 * 60000);
ok(await p.locator('.pla.toca').count() === 1, 'pla: al minut 17 avisa que toca fer canvis');
await foto(p, '05c-pla-toca');
await p.setViewportSize({ width: 1280, height: 860 });
await foto(p, '05d-ordinador');
await p.setViewportSize({ width: 390, height: 844 });
await p.click('.pla.toca .b');
ok(await p.locator('.pla.toca').count() === 0, 'pla: canvis fets');
await p.clock.runFor(8 * 60000);
await p.click('text=Fi de la part');
await p.click('.dialeg button:has-text("D\'acord")');
await p.click('text=Continua');
await p.clock.runFor(25 * 60000);
await p.click('text=Final del partit');
await p.click('.dialeg button:has-text("Acaba")');
ok(await p.locator('.dialeg .minuts-fila').count() === 11, 'resum: minuts dels 11 convocats');
await foto(p, '06-resum');
await p.click('.dialeg button:has-text("Tanca")');
// plantilla amb minuts justos
await anar(p, 'plantilla');
ok(await p.locator('.justos .bj').count() === 11, 'minuts justos: 11 barres');
await foto(p, '07-plantilla', true);
const [baixada] = await Promise.all([p.waitForEvent('download'), p.click('text=Exporta la temporada')]);
const csv = fs.readFileSync(await baixada.path(), 'utf8');
ok(csv.split('\n').length === 13 && csv.includes(';'), 'exporta la temporada: CSV de 12 jugadors');
ok(csv.includes('Minuts de defensa'), 'exporta la temporada: minuts per posició');
// fitxa: on ha jugat i informe per a la família
await p.click('#v-plantilla .llista-jugadors .item:has-text("Pol")');
ok(await p.locator('.dialeg .rep-pos .rp-barra i').count() >= 1, 'fitxa: barra de posicions');
await p.waitForTimeout(400);
await foto(p, '07b-fitxa');
await p.click('.dialeg button:has-text("Informe")');
await p.fill('.dialeg textarea', 'Ha millorat molt en defensa. Bona temporada!');
const inf = await p.textContent('.dialeg .informe-text');
ok(inf.includes('INFORME DE TEMPORADA') && inf.includes('Pol') && inf.includes('Bona temporada') && inf.includes('Posicions:'), 'informe: text amb dades i comentari');
await p.waitForTimeout(400);
await foto(p, '07c-informe');
await p.click('.dialeg button:has-text("Tanca")');
await p.click('text=Informes per a les famílies');
ok(await p.locator('.dialeg .item').count() === 12 && (await p.textContent('.dialeg')).includes('Amb comentari'), 'informes: 12 famílies, el comentari s\'ha desat');
await p.click('.dialeg .dialeg-cap .boto-ic');
// quotes
await anar(p, 'quotes');
await p.fill('#v-quotes input >> nth=0', "Quota d'octubre");
await p.fill('#v-quotes input >> nth=1', '30');
await p.click('#v-quotes button:has-text("Afegeix")');
for (let i = 0; i < 3; i++) await p.check(`.quota .check-fila >> nth=${i} >> input`);
ok((await p.textContent('.quota')).includes('3 de 12'), 'quotes: 3 de 12 han pagat');
await foto(p, '08-quotes', true);

// sessions d'entrenament
await anar(p, 'entrenos');
await foto(p, '09-sessions-buit');
await p.click('text=Afegeix exercicis d\'exemple');
ok(await p.locator('.exercici').count() === 8, 'sessions: 8 exercicis d\'exemple');
await foto(p, '09b-sessions', true);
await p.click('#v-entrenos .item:has-text("Sessió d\'exemple") .cos');
ok((await p.textContent('.dialeg .resum-sessio')).includes('70 min'), 'sessió: total 70 minuts');
ok((await p.textContent('.dialeg .resum-sessio')).toLowerCase().includes('pitralls'), 'sessió: llista de material');
await p.waitForTimeout(400);
await foto(p, '09c-sessio');
await p.click('.dialeg button:has-text("Comença")');
ok((await p.textContent('.sv-crono')).startsWith('10:'), 'cronòmetre: comença a 10:00');
await p.clock.runFor(10 * 60000 + 2000);
ok((await p.textContent('.sv-pas')).includes('Exercici 2 de 6'), 'cronòmetre: passa sol al segon exercici');
await foto(p, '09d-cronometre');
await p.click('.sv-botons button:has-text("Atura")');
await p.clock.runFor(3 * 60000);
ok((await p.textContent('.sv-crono')).startsWith('10:') || (await p.textContent('.sv-crono')).startsWith('9:'), 'cronòmetre: aturat no corre');
await p.click('text=Acaba la sessió');
await p.click('.dialeg button:has-text("Acaba")');
ok(await p.locator('.sv-crono').count() === 0, 'cronòmetre: sessió acabada');
// lligar la sessió a l'entrenament
await anar(p, 'calendari');
await p.click('#v-calendari .event.entreno');
await p.selectOption('.dialeg select', { index: 1 });
await p.click('.dialeg button:has-text("Desa")');
ok((await p.textContent('#v-calendari .event.entreno')).includes('Sessió d\'exemple'), 'calendari: l\'entrenament porta la sessió');

// calendari .ics i historial contra el rival
const [ics] = await Promise.all([p.waitForEvent('download'), clica(p, '#v-calendari button:has-text("Al calendari del mòbil")')]);
const icsT = fs.readFileSync(await ics.path(), 'utf8');
ok(icsT.startsWith('BEGIN:VCALENDAR') && icsT.includes('DTSTART:20261212T') && icsT.includes('END:VEVENT'), 'calendari: fitxer .ics');
await p.click('#v-calendari button:has-text("Partit")');
await p.fill('.dialeg input[type=date]', '2026-12-19');
await p.fill('.dialeg input[placeholder="Rival"]', 'ue rival');
await p.click('.dialeg button:has-text("Desa")');
await anar(p, 'partit');
ok((await p.textContent('.proper')).includes('1 empatat,'), 'proper partit: historial contra el rival');
await foto(p, '10-historial-rival');

// club amb diversos equips (llista copiada de la pàgina del club a fcf.cat; aquí, un club inventat)
await anar(p, 'equips');
await clica(p, '#v-club button:has-text("Enganxa la llista d\'equips")');
await p.fill('.dialeg textarea', 'EQUIPS DEL CLUB\n(3)\nNOM DE L\'EQUIP\nCATEGORIA\nC.E. EXEMPLE "A"\nSEGONA DIVISIÓ ALEVÍ S12\nC.E. EXEMPLE "B"\nSEGONA DIVISIÓ ALEVÍ S12\nC.E. EXEMPLE "A"\nJUVENIL PRIMERA DIVISIÓ');
await p.click('.dialeg button:has-text("Afegeix")');
ok(await p.locator('#v-club .equips-club .item').count() === 4, 'club: 3 equips afegits al que ja hi havia');
ok((await p.textContent('#v-club .equips-club')).includes('Aleví S12 B') && !(await p.textContent('#v-club .equips-club')).includes('Segona Divisió'), 'club: nom curt de la categoria');
ok((await p.textContent('#v-club .equips-club .item:has-text("Juvenil")')).includes('Futbol 11'), 'club: el juvenil és de futbol 11');
ok((await p.textContent('#v-club .equips-club .item:has-text("Aleví S12 A")')).includes('Futbol 7'), 'club: l\'aleví és de futbol 7');
await p.click('#v-club .equips-club .item:has-text("Aleví S12 B")');
ok((await p.textContent('#equip-actiu')).includes('Aleví S12 B'), 'club: l\'equip triat surt a la capçalera');
await foto(p, '11-club', true);
await anar(p, 'plantilla');
ok(await p.locator('#v-plantilla .llista-jugadors .item').count() === 0, 'club: l\'equip nou té la plantilla buida');
await p.click('#equip-actiu');
await p.waitForTimeout(300);
await foto(p, '11b-tria-equip');
await p.click('.dialeg .equips-club .item >> nth=0');
ok(await p.locator('#v-plantilla .llista-jugadors .item').count() === 12, 'club: tornar al primer equip');
// després de tornar a obrir l'app tot hi és, també les fotos (IndexedDB)
await p.reload();
await anar(p, 'plantilla');
await p.waitForSelector('#v-plantilla .dorsal.foto', { timeout: 5000 }).catch(() => {});
ok(await p.locator('#v-plantilla .dorsal.foto').count() === 1, 'fotos: es conserven en tornar a obrir');
ok((await p.textContent('#equip-actiu')).length > 0 && await p.locator('#equip-actiu').isVisible(), 'club: la capçalera es manté');
// enviar l'equip a un altre entrenador i importar-lo en un altre mòbil
await anar(p, 'equips');
const [envia] = await Promise.all([p.waitForEvent('download'), p.click('#v-club .equips-club .item.actiu button[aria-label="Envia l\'equip"]').then(() => contrasenyaFitxer(p))]);
const fitxerEquip = await envia.path();
const fe = JSON.parse(fs.readFileSync(fitxerEquip, 'utf8'));
ok(fe.tipus === 'equip' && fe.xifrat && !('equips' in fe), 'envia l\'equip: fitxer xifrat');
const q = await pagina('ca-ES');
await anar(q, 'equips');
await q.setInputFiles('#v-club input[type=file][accept^=".json"]', fitxerEquip);
await contrasenyaFitxer(q);
await q.click('.dialeg button:has-text("Importa")');
ok(await q.locator('#v-club .equips-club .item').count() === 1, 'importa: l\'equip substitueix l\'equip buit');
await anar(q, 'plantilla');
ok(await q.locator('#v-plantilla .llista-jugadors .item').count() === 12 && await q.locator('#v-plantilla .dorsal.foto').count() === 1, 'importa: 12 jugadors amb la foto');

// ---------------------------------------------------------------- altres idiomes
for (const [loc, text] of [['es-ES', 'Empieza por la plantilla'], ['fr-FR', "Commencez par l'effectif"], ['en-US', 'Start with the squad']]) {
  const q = await pagina(loc);
  await anar(q, 'partit');
  ok((await q.textContent('#v-partit')).includes(text), `${loc}: «${text}»`);
}
ok(!errors.length, 'cap error a la consola' + (errors.length ? ':\n  ' + errors.join('\n  ') : ''));
await nav.close(); srv.close();
console.log(mal ? `\n${mal} proves fallades` : '\nTot correcte', '· captures a', SORTIDA);
process.exit(mal ? 1 : 0);
