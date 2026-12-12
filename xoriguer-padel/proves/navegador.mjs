// Xoriguer Pàdel · prova de navegador: fa servir l'app de cap a peus (mòbil) i en treu captures.
//   node proves/navegador.mjs [carpeta-captures]
// Fa servir l'Edge instal·lat i el playwright-core de Xoriguer-Eines/proves-apps (no baixa res).
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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

async function pagina(idioma, hash, mida, inici) {
  const ctx = await nav.newContext({ viewport: mida || { width: 390, height: 844 }, deviceScaleFactor: 2, locale: idioma, isMobile: !mida, hasTouch: true });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(URL0).origin });
  if (inici) await ctx.addInitScript(inici);
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push(idioma + ': ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errors.push(idioma + ': ' + m.text()); });
  await p.goto(URL0 + (hash || ''));
  return p;
}
const foto = async (p, nom, ple) => { await p.waitForTimeout(250); return p.screenshot({ path: path.join(SORTIDA, nom + '.png'), fullPage: !!ple }); };

// ---------------------------------------------------------------- català: recorregut sencer
const p = await pagina('ca-ES');
await foto(p, '01-torneig-buit');
for (const n of ['Anna', 'Pere', 'Joan', 'Marta', 'Laia', 'Pau', 'Núria', 'Jordi']) {
  await p.fill('#v-torneig input[placeholder="Nom del jugador"]', n);
  await p.keyboard.press('Enter');
}
ok(await p.locator('.xip-tria.on').count() === 8, 'americana: 8 jugadors triats');
ok((await p.textContent('.resum')).includes('7 rondes'), 'americana: 7 rondes recomanades');
await p.fill('#v-torneig input[placeholder="Sense"]', '20');
await foto(p, '02-torneig-nou', true);
await p.click('text=Comença el torneig');
ok(await p.locator('.crono').count() === 1, 'cronòmetre de ronda (20 min)');
ok((await p.textContent('.crono-xifra')).trim() === '20:00', 'cronòmetre a 20:00');
ok(await p.locator('.ronda').count() === 7, 'americana: 7 rondes fetes');
// resultats: a 24 punts, l'altre surt sol
const ins = p.locator('.ronda button.punts');
const n = await ins.count();
for (let i = 0; i < n; i += 2) {
  await ins.nth(i).click();
  if (i === 0) await foto(p, '03b-tria-punts');
  await p.click(`.dialeg .gp:has(b:text-is("${8 + (i * 7) % 9}"))`);
}
ok((await ins.nth(1).textContent()) === String(24 - 8), 'el resultat del rival surt sol (24 - 8)');
ok((await p.textContent('#progres')).startsWith('14/14'), 'progrés 14/14');
await foto(p, '03-rondes');
await p.click('#v-torneig > div > .segments button:nth-child(2)');
await foto(p, '04-classificacio', true);
await p.click('#v-torneig > div > .segments button:nth-child(1)');
// fase final: 1r i 4t contra 2n i 3r
await p.click('text=Fes la final');
ok(await p.locator('.ronda').count() === 8 && await p.locator('.ronda.fase').count() === 1, 'fase final: surt la final');
await p.locator('.ronda.fase button.punts').first().click();
await p.click('.dialeg .gp:has(b:text-is("15"))');
ok(await p.locator('.campions').count() === 1, 'fase final: campions');
await foto(p, '04b-final');
// pantalla gran
await p.click('button:has-text("Pantalla gran")');
ok(await p.locator('.tv-mode .tvm-fila').count() === 8, 'pantalla gran: classificació de 8');
await foto(p, '04c-pantalla-gran');
await p.click('.tv-mode button[aria-label="Tanca"]');
// compartir: imatge i enllaç amb QR
await p.click('#v-torneig .botons button:has-text("Comparteix")');
await p.evaluate(() => { navigator.canShare = () => false; });   // sense el diàleg de compartir del sistema: es baixa
const [png] = await Promise.all([p.waitForEvent('download'), p.click('.dialeg button:has-text("Classificació en imatge")')]);
ok(png.suggestedFilename().endsWith('.png') && fs.statSync(await png.path()).size > 20000, 'compartir: classificació en imatge (.png)');
fs.copyFileSync(await png.path(), path.join(SORTIDA, '04d-classificacio.png'));
await p.click('#v-torneig .botons button:has-text("Comparteix")');
await p.click('.dialeg button:has-text("Enllaç i QR")');
ok(await p.waitForSelector('.dialeg .qr-caixa canvas', { timeout: 5000 }).then(() => true, () => false), 'compartir: QR del torneig');
await foto(p, '04e-qr');
await p.click('.dialeg button:has-text("Copia l\'enllaç")');
await p.waitForTimeout(200);
const enllac = await p.evaluate(() => navigator.clipboard.readText());
ok(/#t=z[A-Za-z0-9_-]+$/.test(enllac), 'compartir: enllaç amb el torneig comprimit (' + enllac.length + ' caràcters)');
// un altre mòbil obre l'enllaç i importa el torneig
const q2 = await pagina('ca-ES', enllac.slice(enllac.indexOf('#')));
await q2.click('.dialeg button:has-text("Importa")');
ok(await q2.locator('.ronda').count() === 8 && await q2.locator('.campions').count() === 1, 'importa: l\'altre mòbil té les 8 rondes i la final');
ok((await q2.textContent('#progres')).startsWith('15/15'), 'importa: amb tots els resultats');
await foto(q2, '04f-importat');
await q2.context().close();
await p.click('text=Acaba el torneig');
await p.click('.dialeg button:has-text("Acaba")');
ok(await p.locator('.dialeg .podi').count() === 1, 'torneig acabat: podi');
ok(await p.locator('.dialeg .mvp').count() === 1, 'torneig acabat: qui més ha pujat');
ok(!/null|undefined/.test(await p.textContent('.dialeg')), 'torneig acabat: cap «null» ni «undefined» al text');
await foto(p, '05-acabat');
await p.click('.dialeg button:has-text("Tanca")');
// reobre el torneig per corregir un resultat
await p.click('.llista .item.clic >> nth=0');
await p.click('.dialeg button:has-text("Reobre")');
ok(await p.locator('.ronda').count() === 8, 'torneig reobert: torna a tenir les rondes i la final');
await p.click('text=Acaba el torneig');
await p.click('.dialeg button:has-text("Acaba")');
await p.click('.dialeg button:has-text("Tanca")');

// mexicana de 5 (en descansa 1)
await p.click('.segments button:has-text("Mexicana")');
for (const nm of ['Joan', 'Marta', 'Laia']) await p.click(`.xip-tria:has-text("${nm}")`);
ok((await p.textContent('.resum')).includes('descansen 1'), 'mexicana de 5: en descansa 1');
ok(await p.locator('.avis-desc').count() === 1, 'descansos: avisa que 4 faran un partit menys');
await foto(p, '05b-avis-descansos', true);
await p.click('.avis-desc button:has-text("5 rondes")');
ok(await p.locator('.avis-desc').count() === 0, 'descansos: amb 5 rondes tothom juga igual');
await p.click('text=Comença el torneig');
await p.locator('.ronda button.punts').first().click();
await p.click('.dialeg .gp:has(b:text-is("15"))');
await p.click('text=Fes la ronda 2');
ok(await p.locator('.ronda').count() === 2, 'mexicana: ronda 2');
ok((await p.textContent('.ronda:nth-child(2) .ronda-estat')).includes('En joc'), 'ronda 2 en joc');
await foto(p, '06-mexicana');
await p.click('#v-torneig > div > .segments button:nth-child(2)');
ok(await p.locator('.classif-tria').count() === 1, 'classificació: tria per partit (un ha descansat)');
await p.click('.classif-tria button:has-text("Punts per partit")');
ok(await p.locator('.taula th:has-text("Mitj.")').count() === 1, 'classificació: columna de mitjana');
await foto(p, '06c-per-partit', true);
ok(!/null|undefined/.test(await p.textContent('#v-torneig')), 'classificació: cap «null» al text');
await p.click('#v-torneig > div > .segments button:nth-child(1)');
// arriba en Joan: la ronda 2 (sense resultats) es torna a fer amb 6
await p.click('#v-torneig .botons button:has-text("Jugadors")');
await p.click('.dialeg .xip-tria:has-text("Joan")');
await p.click('.dialeg button:has-text("Desa")');
ok((await p.locator('.ronda').nth(1).textContent()).includes('Joan'), 'canvi de jugadors: en Joan entra a la ronda 2');
// suplent: la Marta substitueix algú en un partit
await p.locator('.ronda').nth(1).locator('button.punts').first().click();
await p.click('.dialeg button:has-text("Canvia jugadors")');
await p.locator('.dialeg select').first().selectOption({ label: 'Marta' });
await p.click('.dialeg button:has-text("Desa")');
ok((await p.locator('.ronda').nth(1).textContent()).includes('Marta'), 'suplent: la Marta juga el partit');
ok(!(await p.locator('.ronda').nth(1).locator('.descansen').textContent()).includes('Marta'), 'suplent: la Marta no surt als qui descansen');
await foto(p, '06d-canvis');
await p.click('#v-torneig .botons button:has-text("Esborra")');
await p.click('.dialeg button.perill');

// rei de la pista amb 8
await p.click('.segments button:has-text("Rei de la pista")');
for (const nm of ['Joan', 'Marta', 'Laia']) { const x = p.locator(`.xip-tria:has-text("${nm}")`); if (!(await x.getAttribute('class')).includes('on')) await x.click(); }
ok(await p.locator('.xip-tria.on').count() === 8, 'rei: 8 jugadors');
await p.click('text=Comença el torneig');
for (const k of [0, 2]) { await p.locator('.ronda button.punts').nth(k).click(); await p.click('.dialeg .gp:has(b:text-is("16"))'); }
await p.click('text=Fes la ronda 2');
ok(await p.locator('.ronda').count() === 2 && await p.locator('.ronda').nth(1).locator('.partit').count() === 2, 'rei: ronda 2 amb 2 pistes');
await foto(p, '06e-rei');
await p.click('#v-torneig .botons button:has-text("Esborra")');
await p.click('.dialeg button.perill');

// americana mixta: 4 al grup B
await p.click('.segments button:has-text("Americana mixta")');
ok(await p.locator('text=hi ha d\'haver els mateixos').count() === 1, 'mixta: avisa si els grups no són iguals');
const grups = p.locator('.grups .item');
const ng = await grups.count();
for (let i = 0; i < ng; i++) { const b = grups.nth(i).locator('.seg-grup button').nth(i % 2); if (!(await b.getAttribute('class')).includes('on')) await b.click(); }
await foto(p, '06f-mixta', true);
await p.click('text=Comença el torneig');
ok(await p.locator('.ronda').count() === 4, 'mixta: 4 rondes amb 8 jugadors');
await p.click('#v-torneig .botons button:has-text("Esborra")');
await p.click('.dialeg button.perill');

// lliga de parelles amb el calendari
await p.click('.segments button:has-text("Parelles fixes")');
await p.click('.xip-tria:has-text("Joan")');
await p.click('.xip-tria:has-text("Marta")');
await p.click('text=Comença el torneig');
await p.click('button:has-text("Calendari de la lliga")');
await p.fill('.dialeg input[type=date]', '2026-12-15');
await p.fill('.dialeg input[type=time]', '19:30');
const [ics] = await Promise.all([p.waitForEvent('download'), p.click('.dialeg button:has-text("Baixa el calendari")')]);
const icsT = fs.readFileSync(await ics.path(), 'utf8');
ok((icsT.match(/BEGIN:VEVENT/g) || []).length === 3 && icsT.includes('DTSTART:20261222T193000'), 'lliga: calendari .ics amb 3 rondes');
ok(await p.locator('.ronda-dia').count() === 3, 'lliga: data a cada ronda');
await foto(p, '06b-lliga-calendari');
await p.click('button:has-text("Esborra")');
await p.click('.dialeg button.perill');

// marcador
await p.click('#nav button[data-v=marcador]');
const sels = p.locator('.equip-tria select');
for (let i = 0; i < 4; i++) await sels.nth(i).selectOption({ index: i + 1 });
ok(await p.locator('.previsio').count() === 1, 'marcador: previsió segons el nivell');
ok(await p.locator('.previsio .simula').count() === 1, 'marcador: simulador del nivell');
await p.click('text=Fes parelles equilibrades');
ok(await p.locator('.dialeg .opcio-parelles').count() === 3, 'parelles equilibrades: 3 opcions');
await foto(p, '07b-parelles-equilibrades');
await p.click('.dialeg .opcio-parelles >> nth=0');
await foto(p, '07-marcador-nou');
await p.click('text=Comença el partit');
const punt = async k => { if (await p.locator(".tocar").count()) await p.click(`.tocar.t${k}`); };
for (let i = 0; i < 3; i++) { await punt(0); await punt(1); }
ok((await p.textContent('.tv-cap')).includes('Punt d\'or'), 'marcador: punt d\'or a 40-40');
await foto(p, '08-marcador-punt-or');
await punt(0);
ok((await p.textContent('#avis')).includes('Canvi de camp'), 'marcador: canvi de camp després del primer joc');
for (let s = 0; s < 2; s++) for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) await punt(0);
ok(await p.locator('.final').count() === 1, 'marcador: partit acabat 6-0 6-0');
await foto(p, '09-marcador-final');
await p.click('text=Desa el partit');

// nivell
await p.click('#nav button[data-v=ranquing]');
ok(await p.locator('.ranquing .item').count() === 8, 'nivell: 8 jugadors');
ok(await p.locator('.ranquing .provisional').count() > 0, 'nivell: provisional fins als 10 partits');
await p.click('button:has-text("Estadístiques")');
ok(await p.locator('.dialeg .taula tbody tr').count() >= 4, 'estadístiques: taula de la temporada');
ok(await p.locator('.dialeg .cara .item').count() === 2, 'estadístiques: cara a cara');
await foto(p, '10c-estadistiques');
await p.click('.dialeg button:has-text("Tanca")');
await foto(p, '10-nivell', true);
await p.click('.partit-hist button[aria-label="Corregeix el partit"] >> nth=0');
await p.fill('.dialeg input[placeholder="6-4 6-3"]', '4-6 2-6');
ok(await p.locator('.dialeg .segments button.on:has-text("Guanya B")').count() === 1, 'corregeix: 4-6 2-6 marca sol que guanya B');
await foto(p, '10b-corregeix');
await p.click('.dialeg button:has-text("Desa")');
ok(await p.locator('.partit-hist:has-text("4-6 2-6")').count() === 1, 'corregeix: el resultat nou surt a la llista');
await p.click('.ranquing .item >> nth=0');
await foto(p, '11-fitxa');
const [triaF] = await Promise.all([p.waitForEvent('filechooser'), p.click('.dialeg .foto-editor button:has-text("Foto")')]);
await triaF.setFiles(path.join(AQUI, 'icons', 'icon-512.png'));
await p.waitForFunction(() => (document.querySelector('.dialeg .foto-gran')?.style.backgroundImage || '').includes('data:image/jpeg'));
await p.click('.dialeg button:has-text("Desa")');
ok(await p.locator('.ranquing .inicial.foto').count() === 1, 'foto: surt a la llista de nivell');
await foto(p, '12-nivell-foto');

// ---------------------------------------------------------------- club: socis, quotes, avisos i calendari
{
  const c = await pagina('ca-ES');
  ok(await c.locator('#nav-club').isHidden(), 'club: la pestanya no surt fins que s\'activa');
  await c.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('xoriguer-padel')) || { v: 1, tornejos: [], partits: [] };
    d.jugadors = ['Anna', 'Berta', 'Carles', 'Dani', 'Eva'].map((n, i) => ({ id: 'j' + i, nom: n, nivellInicial: 3 + i / 2, creat: 1 }));
    localStorage.setItem('xoriguer-padel', JSON.stringify(d));
  });
  await c.reload();
  await c.click('#nav button[data-v=ajustos]');
  await c.click('#club-ajust button:has-text("Activa el club")');
  const camps = c.locator('.dialeg input');
  await camps.nth(0).fill('Pàdel Sant Joan');
  await camps.nth(1).fill('Pistes municipals del poliesportiu');
  await camps.nth(2).fill('reserves.ajuntament.cat');
  await camps.nth(3).fill('40');
  await c.click('.dialeg button:has-text("Desa")');
  ok(await c.locator('#nav-club').isVisible() && await c.locator('#v-club.on').count() === 1, 'club: activat, surt la pestanya i s\'hi va');
  ok(await c.getAttribute('.club-cap a.b', 'href') === 'https://reserves.ajuntament.cat/', 'club: botó «Reserva pista» amb l\'enllaç de l\'Ajuntament (https afegit)');
  // socis: 4 jugadors existents + 1 de nou
  await c.click('#club-socis button:has-text("Afegeix")');
  for (const n of ['Anna', 'Berta', 'Carles', 'Dani']) await c.click(`.dialeg .xip-tria:has-text("${n}")`);
  await c.fill('.dialeg input[placeholder="Nom del jugador"]', 'Ferran');
  await c.fill('.dialeg input[type=tel]', '612 345 678');
  await c.click('.dialeg button:has-text("Afegeix")');
  ok(await c.locator('.llista.socis .item').count() === 5, 'club: 5 socis');
  ok((await c.textContent('.avis-quadre.vermell')).includes('5 socis encara no han pagat'), 'club: avís de quotes per pagar');
  await c.click('.llista.socis .item:has-text("Ferran")');
  ok(await c.getAttribute('.dialeg a[href^="https://wa.me/"]', 'href') === 'https://wa.me/34612345678', 'club: WhatsApp amb el prefix 34');
  await c.check('.dialeg .quota-soci input[type=checkbox]');
  await c.click('.dialeg button:has-text("Desa")');
  ok(await c.locator('.llista.socis .item:has-text("Ferran") .xip:has-text("Pagada")').count() === 1, 'club: quota pagada');
  ok((await c.textContent('.rajoles')).includes('1/5'), 'club: rajola de quotes 1/5');
  // avís fixat
  await c.click('button:has-text("Nou avís")');
  await c.fill('.dialeg textarea', 'Dimarts 22 la pista 2 està tancada.');
  await c.check('.dialeg input[type=checkbox]');
  await c.click('.dialeg button:has-text("Desa")');
  ok(await c.locator('.avis-quadre.fixat').count() === 1, 'club: avís fixat');
  // activitat setmanal, qui ve, torneig
  await c.click('button:has-text("Nova activitat")');
  await c.check('.dialeg input[type=checkbox]');
  await c.click('.dialeg button:has-text("Desa")');
  ok(await c.locator('.activitat').count() === 1 && (await c.textContent('.act-seg')).startsWith('Després:'), 'club: l\'activitat setmanal, en una sola targeta amb les dates següents');
  await c.click('.activitat >> nth=0 >> button:has-text("Qui ve")');
  for (const n of ['Anna', 'Berta', 'Carles', 'Dani', 'Eva']) await c.click(`.dialeg .xip-tria:has-text("${n}")`);
  await c.click('.dialeg button:has-text("Desa")');
  ok((await c.textContent('.activitat >> nth=0')).includes('Venen 5') && (await c.textContent('.activitat >> nth=0')).includes('en falten 3'), 'club: venen 5, en falten 3 per a una pista');
  ok(!/null|undefined|NaN/.test(await c.textContent('#v-club')), 'club: cap «null», «undefined» ni «NaN» al text');
  await foto(c, '20-club', true);
  const [csvB] = await Promise.all([c.waitForEvent('download'), (async () => { await c.click('#club-socis button:has-text("CSV")'); await c.click('.dialeg button:has-text("Baixa el CSV")'); })()]);
  const csvT = fs.readFileSync(await csvB.path(), 'utf8');
  ok(csvT.split('\r\n').length === 7 && csvT.includes('Ferran;612 345 678'), 'club: CSV dels socis');
  const [icsB] = await Promise.all([c.waitForEvent('download'), c.click('#club-calendari button:has-text(".ics")')]);
  ok(fs.readFileSync(await icsB.path(), 'utf8').includes('RRULE:FREQ=WEEKLY'), 'club: calendari .ics');
  await c.click('.activitat >> nth=0 >> button:has-text("Fes un torneig")');
  ok(await c.locator('#v-torneig .xip-tria.on').count() === 5, 'club: «Fes un torneig» porta els 5 que vénen');
  // a mida d'ordinador
  await c.setViewportSize({ width: 1366, height: 900 });
  await c.click('#nav button[data-v=club]');
  await foto(c, '21-club-pc', true);
  await c.setViewportSize({ width: 390, height: 844 });
  await c.click('#nav button[data-v=ajustos]');
  await c.click('#club-ajust button:has-text("Amaga la pestanya")');
  ok(await c.locator('#nav-club').isHidden(), 'club: es pot amagar la pestanya');
  await c.context().close();
}

// ---------------------------------------------------------------- robustesa (errades de la revisió tècnica de la 1.4.0)
{
  const r = await pagina('ca-ES');
  const errs0 = errors.length;
  await r.evaluate(() => {
    const d = { v: 1, tornejos: [], partits: [], jugadors: ['Anna', 'Berta', 'Carles', 'Dani'].map((n, i) => ({ id: 'r' + i, nom: n, nivellInicial: 3, creat: 1 })) };
    localStorage.setItem('xoriguer-padel', JSON.stringify(d));
  });
  await r.reload();
  // mexicana de 4 i després s'esborra un jugador: canviar jugadors no ha de trencar el torneig
  await r.click('.segments button:has-text("Mexicana")');
  for (const nm of ['Anna', 'Berta', 'Carles', 'Dani']) { const x = r.locator(`.xip-tria:has-text("${nm}")`); if (!(await x.getAttribute('class')).includes('on')) await x.click(); }
  await r.click('text=Comença el torneig');
  await r.evaluate(() => { const d = JSON.parse(localStorage.getItem('xoriguer-padel')); d.jugadors = d.jugadors.filter(j => j.id !== 'r3'); localStorage.setItem('xoriguer-padel', JSON.stringify(d)); });
  await r.reload();
  await r.click('#v-torneig .botons button:has-text("Jugadors")');
  await r.click('.dialeg button:has-text("Desa")');
  ok((await r.textContent('#avis')).includes('Calen almenys 4'), 'canvi de jugadors: amb 3 jugadors avisa i no toca el torneig');
  await r.reload();
  ok(await r.locator('#v-torneig .ronda').count() === 1, 'canvi de jugadors: el torneig continua funcionant després de tornar a obrir');
  // diàlegs: Escape tanca, etiquetes lligades, focus tancat a dins
  await r.click('#v-torneig .botons button:has-text("Jugadors")');
  await r.keyboard.press('Escape');
  ok(await r.locator('.dialeg').count() === 0, 'diàleg: Escape el tanca');
  ok(await r.getAttribute('[role=dialog]', 'aria-modal').catch(() => null) === null, 'diàleg: tancat del tot');
  await r.click('#nav button[data-v=ajustos]');
  await r.click('#club-ajust button:has-text("Activa el club")');
  ok(await r.getAttribute('.dialeg', 'aria-modal') === 'true' && await r.locator('.dialeg label[for]').count() === await r.locator('.dialeg .camp').count(), 'diàleg: aria-modal i totes les etiquetes lligades al seu camp');
  await r.keyboard.press('Escape');
  await r.click('#nav button[data-v=ranquing]');
  ok(await r.locator('.ranquing .item.clic[tabindex="0"][role=button]').count() === 3, 'llistes: les files clicables es poden fer servir amb el teclat');
  await r.locator('.ranquing .item.clic').first().focus();
  await r.keyboard.press('Enter');
  ok(await r.locator('.dialeg').count() === 1, 'llistes: Retorn obre la fitxa');
  await r.keyboard.press('Escape');
  // còpia amb un club a mitges i una foto malmesa: no ha de trencar res
  const copia = path.join(SORTIDA, 'copia-mitges.json');
  fs.writeFileSync(copia, JSON.stringify({ dades: { v: 1, tornejos: [], partits: [], jugadors: [{ id: 'x', nom: 'Xavi', foto: 'x) ; background:red' }], club: { nom: 'Club Y', avisos: [], reserva: 'javascript:alert(1)' } } }));
  await r.click('#nav button[data-v=ajustos]');
  await r.setInputFiles('#obre-copia', copia);
  await r.click('.dialeg button:has-text("Recupera")');
  await r.click('#nav button[data-v=club]');
  ok((await r.textContent('#v-club')).includes('Club Y') && await r.locator('.club-cap a').count() === 0, 'còpia: club a mitges es mostra i l\'enllaç «javascript:» es descarta');
  await r.click('#nav button[data-v=ranquing]');
  ok(await r.locator('.ranquing .inicial.foto').count() === 0, 'còpia: una foto que no és una imatge es descarta');
  // enllaç de torneig manipulat: nom buit, punts absurds
  const dolent = { v: 1, id: 'zz', n: 'X', d: 1, m: 'americana', pu: 200000, pi: 1, ids: [0, 1, 2, 3], j: [['', 3], ['B', 3], ['C', 3], ['D', 3]], r: [] };
  await r.goto(URL0 + '#t=j' + Buffer.from(JSON.stringify(dolent)).toString('base64url'));
  await r.reload();
  await r.waitForTimeout(400);
  ok(await r.locator('.dialeg').count() === 0 && (await r.textContent('#avis')).includes('no és un torneig'), 'enllaç manipulat: es rebutja sense penjar l\'app');
  // aparell ple: recuperar una còpia no ha de dir «recuperada» ni deixar-ho a mitges
  await r.evaluate(() => { localStorage.clear(); localStorage.setItem('xoriguer-padel', JSON.stringify({ v: 1, jugadors: [{ id: 'q', nom: 'Quim', creat: 1 }], tornejos: [], partits: [] })); });
  await r.reload();
  await r.evaluate(() => { const tros = 'x'.repeat(256 * 1024); try { for (let i = 0; i < 400; i++) localStorage.setItem('ple' + i, tros); } catch (e) { /* ple */ } try { for (let i = 0; i < 4000; i++) localStorage.setItem('p' + i, 'x'.repeat(512)); } catch (e) { /* ple */ } });
  const gran = path.join(SORTIDA, 'copia-gran.json');
  fs.writeFileSync(gran, JSON.stringify({ dades: { v: 1, tornejos: [], partits: [], jugadors: [...Array(60)].map((_, i) => ({ id: 'g' + i, nom: 'Jugador ' + i, creat: 1 })) } }));
  await r.click('#nav button[data-v=ajustos]');
  await r.setInputFiles('#obre-copia', gran);
  await r.click('.dialeg button:has-text("Recupera")');
  ok((await r.textContent('#avis')).includes('No s\'ha pogut desar'), 'aparell ple: avisa que no s\'ha pogut desar (i no diu «recuperada»)');
  await r.click('#nav button[data-v=ranquing]');
  ok(await r.locator('.ranquing .item').count() === 1, 'aparell ple: les dades es queden com estaven');
  await r.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('p')) localStorage.removeItem(k); });
  ok(errors.length === errs0, 'robustesa: cap error a la consola' + (errors.length > errs0 ? ': ' + errors.slice(errs0).join(' | ') : ''));
  await r.context().close();
}

// ---------------------------------------------------------------- auditoria de seguretat (1.4.1)
{
  const { deflateRawSync } = await import('node:zlib');
  const enll = o => '#t=j' + Buffer.from(JSON.stringify(o)).toString('base64url');
  const base = { v: 1, id: 'seg1', n: 'Seg', d: 1, m: 'americana', pu: 24, pi: 1, ids: [0, 1, 2, 3], j: [['A', 3], ['B', 3], ['C', 3], ['D', 3]], r: [[[[1, 0, 1, 2, 3, -1, -1]], [], 0]] };
  const s = await pagina('ca-ES');
  const obre = async h => { await s.goto('about:blank'); await s.goto(URL0 + h); };
  const errs0 = errors.length;
  // CSP: hi és i bloqueja codi injectat (un <script> en línia i un eval)
  const csp = await s.getAttribute('meta[http-equiv="Content-Security-Policy"]', 'content');
  ok(/script-src 'self'(;|$)/.test(csp || '') && /object-src 'none'/.test(csp) && /frame-src 'none'/.test(csp), 'CSP: script-src només \'self\', sense object ni frames');
  const bloq = await s.evaluate(() => new Promise(ok => {
    const v = []; document.addEventListener('securitypolicyviolation', e => v.push(e.violatedDirective));
    const sc = document.createElement('script'); sc.textContent = 'window.__inj = 1'; document.body.append(sc);
    setTimeout(() => ok({ v, inj: window.__inj }), 200);
  }));
  ok(!bloq.inj && bloq.v.some(d => d.startsWith('script-src')) && !/unsafe-(eval|inline)'[^;]*;\s*style-src/.test(csp), 'CSP: un <script> en línia no s\'executa (i no hi ha unsafe-eval): ' + JSON.stringify(bloq));
  errors.splice(errs0);   // les violacions de la CSP d'aquesta prova surten a la consola: són les que volem
  // enllaç amb un mode que no és un mode («constructor» i «__proto__» eren «MODES[o.m]»)
  for (const m of ['constructor', '__proto__', 'toString']) {
    await obre(enll({ ...base, m }));
    await s.waitForTimeout(400);
    ok(await s.locator('.dialeg').count() === 0 && (await s.textContent('#avis')).includes('no és un torneig'), `enllaç: el mode «${m}» es rebutja`);
  }
  // bomba de descompressió: 300 KB d'enllaç que es farien 300 MB
  const bomba = '#t=z' + deflateRawSync(Buffer.from('{"v":1,"r":[],"x":"' + ' '.repeat(300e6) + '"}'), { level: 9 }).toString('base64url');
  await obre(bomba);
  await s.waitForTimeout(1500);
  const heap = await s.evaluate(() => (performance.memory ? performance.memory.usedJSHeapSize : 0));
  ok(await s.locator('.dialeg').count() === 0 && (await s.textContent('#avis')).includes('no és un torneig') && heap < 200e6, 'enllaç: una bomba de descompressió es talla (' + Math.round(heap / 1e6) + ' MB de memòria)');
  // lliga d'un enllaç amb un \r al nom i salts de línia a l'id: el .ics no té línies colades
  await obre(enll({ ...base, id: 'x\r\nATTACH:https://dolent.example/a', n: 'Lliga\rURL:https://dolent.example', m: 'parelles', pa: [[0, 1], [2, 3]] }));
  await s.click('.dialeg button:has-text("Importa")');
  await s.click('button:has-text("Calendari de la lliga")');
  const [icsS] = await Promise.all([s.waitForEvent('download'), s.click('.dialeg button:has-text("Baixa el calendari")')]);
  const icsSeg = fs.readFileSync(await icsS.path(), 'utf8');
  ok(icsSeg.includes('BEGIN:VEVENT') && !icsSeg.split('\r\n').some(l => /^(ATTACH|URL)[:;]/.test(l)) && !/\r(?!\n)|(?<!\r)\n/.test(icsSeg), 'enllaç: el .ics de la lliga no deixa colar línies (\\r sol, id amb salts)');
  // el que es mostra d'un enllaç és text, no HTML
  await obre(enll({ ...base, id: 'seg2', n: '<img src=x onerror="window.__xss=1">', j: [['<b id=xss>A</b>', 3], ['B', 3], ['C', 3], ['"><svg onload=window.__xss=1>', 3]] }));
  await s.click('.dialeg button:has-text("Importa")');
  await s.click('.dialeg button:has-text("Obre")');   // «Ja tens un torneig en joc»: obre aquest
  await s.waitForTimeout(300);
  ok(!(await s.evaluate(() => window.__xss)) && await s.locator('#xss').count() === 0 && (await s.textContent('#v-torneig')).includes('<b id=xss>A</b>'), 'enllaç: noms i títol amb HTML es mostren com a text');
  ok(errors.length === errs0, 'seguretat: cap error a la consola' + (errors.length > errs0 ? ': ' + errors.slice(errs0).join(' | ') : ''));
  await s.context().close();
}

// ---------------------------------------------------------------- APK: veu del TextToSpeech d'Android (sense speechSynthesis)
{
  const q = await pagina('ca-ES', '', null, () => {
    delete window.speechSynthesis; delete window.SpeechSynthesisUtterance;
    window.__dit = [];
    window.XoriguerVeu = { disponible: () => true, parla: (t, l) => { window.__dit.push([t, l]); return true; }, calla: () => {} };
  });
  await q.click('#nav button[data-v=marcador]');
  await q.click('text=Comença el partit');
  ok(await q.locator('.boto-veu').count() === 1, 'APK: el botó de la veu surt amb la veu d’Android');
  await q.click('.boto-veu');
  await q.click('.tocar.t0');
  const dit = await q.evaluate(() => window.__dit);
  ok(dit.length === 2 && dit[1][0] === 'quinze zero' && dit[1][1] === 'ca-ES', 'APK: canta el resultat amb la veu d’Android: ' + JSON.stringify(dit));
  await q.context().close();
}

// ---------------------------------------------------------------- altres idiomes: textos traduïts
for (const [loc, text] of [['es-ES', 'Torneo nuevo'], ['fr-FR', 'Nouveau tournoi'], ['en-US', 'New tournament']]) {
  const q = await pagina(loc);
  ok((await q.textContent('#v-torneig')).includes(text), `${loc}: «${text}»`);
  await q.click('#nav button[data-v=ajustos]');
  if (loc === 'en-US') await foto(q, '12-ajustos-en', true);
}
ok(!errors.length, 'cap error a la consola' + (errors.length ? ':\n  ' + errors.join('\n  ') : ''));
await nav.close(); srv.close();
console.log(mal ? `\n${mal} proves fallades` : '\nTot correcte', '· captures a', SORTIDA);
process.exit(mal ? 1 : 0);
