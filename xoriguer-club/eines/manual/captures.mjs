// Xoriguer Club · captures per al manual en PDF (eines/manual), en un idioma.
//   node eines/manual/captures.mjs ca|es|fr|en
// Fa el recorregut de l'app amb el club d'exemple (dades inventades), un servidor del club local (wrangler dev, carpeta
// temporal que s'esborra) i la vista d'un soci amb el seu enllaç. Desa les captures a eines/manual/captures/<idioma>/.
// Després: node eines/manual/fes.mjs
import NET from 'node:net';
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ARREL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const LANG = process.argv[2] || 'ca';
if (!['ca', 'es', 'fr', 'en'].includes(LANG)) { console.log('Ús: node eines/manual/captures.mjs ca|es|fr|en'); process.exit(2); }
const LOCALE = { ca: 'ca-ES', es: 'es-ES', fr: 'fr-FR', en: 'en-GB' }[LANG];
const SORTIDA = path.join(ARREL, 'eines', 'manual', 'captures', LANG);
fs.mkdirSync(SORTIDA, { recursive: true });

// els textos dels botons, en l'idioma de les captures (js/idioma.js, diccionari F)
const IDI = fs.readFileSync(path.join(ARREL, 'js', 'idioma.js'), 'utf8');
const i0 = IDI.indexOf('const F = {');
const F = new Function(IDI.slice(i0, IDI.indexOf('\n};', i0) + 3) + '; return F;')();
const IX = ['es', 'fr', 'en'].indexOf(LANG);
const t = s => (IX >= 0 && F[s] ? F[s][IX] : s);

// dades inventades que no surten de l'exemple de l'app
const DADES = {
  ca: { enq: 'Quin dia fem el sopar de final de temporada?', ops: 'Divendres 19\nDissabte 20\nDivendres 9 de gener', ing: 'Quotes de socis', desp: 'Assegurança de la marxa',
    lloc: 'C-25, km 187 (baixada de Collsuspina)', que: 'Caiguda en un revolt amb grava. Ha anat a terra de costat.', les: 'Rascades al braç i a la cama esquerra.',
    admin: 'Presidència', junta: 'Jordi Vila', cap: 'Marta Puig', avis: 'Diumenge canviem l\'hora: sortim a les 9.' },
  es: { enq: '¿Qué día hacemos la cena de final de temporada?', ops: 'Viernes 19\nSábado 20\nViernes 9 de enero', ing: 'Cuotas de socios', desp: 'Seguro de la marcha',
    lloc: 'C-25, km 187 (bajada de Collsuspina)', que: 'Caída en una curva con gravilla. Ha caído de lado.', les: 'Rozaduras en el brazo y la pierna izquierda.',
    admin: 'Presidencia', junta: 'Jordi Vila', cap: 'Marta Puig', avis: 'El domingo cambiamos la hora: salimos a las 9.' },
  fr: { enq: 'Quel jour fait-on le dîner de fin de saison ?', ops: 'Vendredi 19\nSamedi 20\nVendredi 9 janvier', ing: 'Cotisations des membres', desp: 'Assurance de la randonnée',
    lloc: 'C-25, km 187 (descente de Collsuspina)', que: 'Chute dans un virage avec des gravillons. Tombé sur le côté.', les: 'Éraflures au bras et à la jambe gauche.',
    admin: 'Présidence', junta: 'Jordi Vila', cap: 'Marta Puig', avis: 'Dimanche on change d\'heure : départ à 9 h.' },
  en: { enq: 'Which day shall we have the end-of-season dinner?', ops: 'Friday 19th\nSaturday 20th\nFriday 9 January', ing: 'Membership fees', desp: 'Sportive insurance',
    lloc: 'C-25, km 187 (Collsuspina descent)', que: 'Fell on a bend with loose gravel. Went down on his side.', les: 'Grazes on the left arm and leg.',
    admin: 'Chair', junta: 'Jordi Vila', cap: 'Marta Puig', avis: 'On Sunday we change the time: we leave at 9.' },
}[LANG];

const req = createRequire(path.resolve(ARREL, '../Xoriguer-Eines/proves-apps/package.json'));
const { chromium } = req('playwright-core');
const portLliure = () => new Promise(ok => { const sv = NET.createServer(); sv.listen(0, '127.0.0.1', () => { const p = sv.address().port; sv.close(() => ok(p)); }); });
const espera = ms => new Promise(o => setTimeout(o, ms));

// ---------------------------------------------------------------- servidors: la web (python) i el del club (wrangler, local)
const PWEB = await portLliure();
const PY = spawn('python', ['-m', 'http.server', String(PWEB), '--bind', '127.0.0.1', '-d', '.'], { cwd: ARREL, stdio: 'ignore' });
const BASE = `http://127.0.0.1:${PWEB}/`;
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'xclub-manual-'));
const PCLUB = await portLliure();
const W = spawn(`npx --yes wrangler@4 dev --local --port ${PCLUB} --persist-to "${DIR}"`, { cwd: path.join(ARREL, 'servidor'), shell: true, stdio: 'ignore' });
const CLUB = `http://127.0.0.1:${PCLUB}`;
const FALS = 'https://xoriguer-club-servidor.club-falco.workers.dev';
// tanca el wrangler i tots els seus fills (a Windows, «taskkill /T» no sempre arriba als fills de npx: es busquen pel nom de la carpeta)
function tancaWrangler() {
  try {
    if (process.platform !== 'win32') { W.kill(); return; }
    const nom = path.basename(DIR).replace(/[^\w-]/g, '');
    const r = spawnSync('powershell', ['-NoProfile', '-Command',
      `(Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*${nom}*' -and $_.ProcessId -ne $PID }).ProcessId`], { encoding: 'utf8' });
    const pids = new Set([String(W.pid), ...String(r.stdout || '').split(/\s+/).filter(x => /^\d+$/.test(x))]);
    for (const p of pids) spawnSync('taskkill', ['/pid', p, '/T', '/F'], { stdio: 'ignore' });
  } catch (e) { /* res */ }
}
const tancaTot = () => { try { PY.kill(); } catch (e) { /* res */ } tancaWrangler(); try { fs.rmSync(DIR, { recursive: true, force: true }); } catch (e) { /* res */ } };
process.on('SIGINT', () => { tancaTot(); process.exit(1); });

for (let i = 0; i < 30; i++) { try { if ((await fetch(BASE + 'index.html')).ok) break; } catch (e) { /* encara no */ } await espera(500); }
let viu = false;
for (let i = 0; i < 90 && !viu; i++) { try { viu = (await fetch(CLUB + '/')).ok; } catch (e) { /* encara no */ } if (!viu) await espera(1000); }

function navegador() {
  const llocs = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'];
  for (const base of ['C:/Program Files (x86)/Microsoft/EdgeCore', 'C:/Program Files/Google/Chrome/Application']) {
    if (!fs.existsSync(base)) continue;
    for (const v of fs.readdirSync(base).sort().reverse()) llocs.push(path.join(base, v, 'msedge.exe'), path.join(base, 'chrome.exe'));
  }
  return llocs.find(x => fs.existsSync(x));
}
const nav = await chromium.launch({ executablePath: navegador(), headless: true });
const MIDA = { width: 390, height: 844 };
// previsió de vent inventada (Open-Meteo, només les peticions del vent sobre el recorregut, amb start_date): ponent de 25 km/h,
// ratxes de 48, 8 °C (3 °C per sobre dels 900 m). Així la captura del vent no depèn del dia.
function ventFals(url) {
  const u = new URL(url), lats = u.searchParams.get('latitude').split(','), ele = (u.searchParams.get('elevation') || '').split(',');
  const dia = u.searchParams.get('start_date');
  const loc = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + 'T' + String(d.getHours()).padStart(2, '0') + ':00';
  const una = i => {
    const time = [], v = [], d = [], g = [], t = [];
    for (let k = 0; k < 72; k++) { const dd = new Date(dia + 'T00:00'); dd.setHours(k); time.push(loc(dd)); v.push(25); d.push(270); g.push(48); t.push(+ele[i] > 900 ? 3 : 8); }
    return { latitude: +lats[i], hourly: { time, wind_speed_10m: v, wind_direction_10m: d, wind_gusts_10m: g, temperature_2m: t } };
  };
  return lats.length === 1 ? una(0) : lats.map((_, i) => una(i));
}
// context de mòbil; la CSP només deixa parlar amb https:, i el servidor local és http: -> bypassCSP
async function context(intro) {
  const ctx = await nav.newContext({ viewport: MIDA, deviceScaleFactor: 2, locale: LOCALE, isMobile: true, hasTouch: true, bypassCSP: true,
    permissions: ['clipboard-read', 'clipboard-write'] });
  await ctx.addInitScript(([l, i]) => {
    try { localStorage.setItem('xoriguer-club-idioma', l); if (!i && !sessionStorage.getItem('intro-feta')) { localStorage.setItem('xoriguer-club-intro', '0'); sessionStorage.setItem('intro-feta', '1'); } } catch (e) { /* res */ }
    // perquè surti el camp del token, com a l'app de Windows i la d'Android (no es crida mai)
    window.XEscriptori = { cf: async () => { throw new Error('captura'); } };
  }, [LANG, !!intro]);
  await ctx.route(/api\.open-meteo\.com\/.*start_date=/, r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(ventFals(r.request().url())) }));
  return ctx;
}

// ---------------------------------------------------------------- ajudes
const dialeg = p => p.locator('.dialeg').last();
const vista = p => p.locator('.vista.on');
const botoDe = (lloc, text) => lloc.getByRole('button', { name: t(text), exact: true }).first();
const clicaD = async (p, text) => { await botoDe(dialeg(p), text).click(); await p.waitForTimeout(250); };
const clicaV = async (p, text) => { await botoDe(vista(p), text).click(); await p.waitForTimeout(250); };
async function anar(p, v) {
  await p.evaluate(x => document.querySelector(`#menu .opcio[data-v="${x}"]`).click(), v);
  await p.waitForSelector(`#v-${v}.on`);
  await p.waitForTimeout(300);
}
const tanca = async p => { while (await p.locator('.dialeg-fons').count()) { await p.locator('.dialeg-fons').last().locator('.dialeg-cap .boto-ic').click(); await p.waitForTimeout(200); } };
const espTemps = async p => { await p.waitForFunction(m => !document.body.innerText.includes(m), t('Mirant el temps...'), { timeout: 15000 }).catch(() => {}); };
// llarg: el diàleg (o la vista) sencer, allargant la finestra
async function foto(p, nom, llarg) {
  await p.waitForTimeout(450);
  await p.evaluate(([c, FALS]) => {
    const a = document.getElementById('avis'); if (a) a.hidden = true;
    if (document.activeElement) document.activeElement.blur();
    // js/app.js passos(): el text dels passos queda a l'atribut «html» i la llista surt buida; aquí es mostra com hauria de ser
    document.querySelectorAll('li[html]').forEach(li => { if (!li.innerHTML.trim()) li.innerHTML = li.getAttribute('html'); });
    // l'adreça del servidor local, com la d'un club de debò
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) if (n.nodeValue.includes(c)) n.nodeValue = n.nodeValue.split(c).join(FALS);
    document.querySelectorAll('input').forEach(i => { if (i.value.includes(c)) i.value = i.value.split(c).join(FALS); });
  }, [CLUB, FALS]);
  if (llarg) {
    const h = await p.evaluate(() => {
      const d = [...document.querySelectorAll('.dialeg')].pop();
      if (d) { d.scrollTop = 0; return d.scrollHeight + 60; }
      return document.documentElement.scrollHeight;
    });
    await p.setViewportSize({ width: MIDA.width, height: Math.max(MIDA.height, Math.min(typeof llarg === 'number' ? llarg : 2200, h)) });
    await p.waitForTimeout(500);
  }
  // on és el diàleg dins de la captura (fes.mjs en retalla la part de dalt, que és fosca)
  const caixa = await p.evaluate(() => { const d = [...document.querySelectorAll('.dialeg')].pop(); if (!d) return null; const r = d.getBoundingClientRect(); return { dalt: r.top, baix: r.bottom }; });
  MIDES[nom] = caixa ? { dalt: Math.round(caixa.dalt * 2), baix: Math.round(caixa.baix * 2), alt: (await p.viewportSize()).height * 2 } : null;
  await p.screenshot({ path: path.join(SORTIDA, nom + '.jpg'), type: 'jpeg', quality: 88 });
  if (llarg) await p.setViewportSize(MIDA);
  fetes++;
}
async function signatura(p) {
  const cv = dialeg(p).locator('canvas.firma');
  await cv.scrollIntoViewIfNeeded();
  const b = await cv.boundingBox();
  const punts = [];
  for (let k = 0; k <= 40; k++) { const x = k / 40; punts.push([b.x + b.width * (0.12 + 0.7 * x), b.y + b.height * (0.55 - 0.25 * Math.sin(x * 9) * (1 - x * 0.5))]); }
  await p.mouse.move(...punts[0]); await p.mouse.down();
  for (const q of punts.slice(1)) await p.mouse.move(...q, { steps: 2 });
  await p.mouse.up();
}

let mal = 0, fetes = 0, P = null;
const MIDES = {};
try {
  if (!viu) throw new Error('el servidor del club (wrangler dev) no respon');

  // ---------------------------------------------------------------- l'explicació en obrir l'app (app buida)
  const C0 = await context(true);
  const P0 = await C0.newPage(); P = P0;
  await P0.goto(BASE + 'index.html');
  await P0.waitForSelector('.dialeg .intro');
  await P0.locator('.intro-punts button').nth(1).click();
  await foto(P0, 'intro');
  await C0.close();

  // ---------------------------------------------------------------- la junta, amb el club d'exemple
  const CA = await context(false);
  const A = await CA.newPage(); P = A;
  await A.goto(BASE + 'index.html');
  await A.waitForSelector('#v-inici.on');
  await anar(A, 'ajustos');
  await clicaV(A, "Carrega l'exemple");
  await A.waitForSelector('#v-inici.on .heroi .compte-enrere');
  // un avís i una enquesta, perquè no surtin buits
  await clicaV(A, 'Nou avís');
  await dialeg(A).locator('textarea').fill(DADES.avis);
  await clicaD(A, 'Desa');
  await anar(A, 'enquestes');
  await clicaV(A, 'Nova enquesta');
  await dialeg(A).locator('input').first().fill(DADES.enq);
  await dialeg(A).locator('textarea').fill(DADES.ops);
  await clicaD(A, 'Desa');
  for (const [soci, op] of [['soci3', '1'], ['soci4', '1'], ['soci6', '0'], ['soci7', '1'], ['soci8', '2']]) {
    await clicaV(A, 'Apunta un vot');
    await dialeg(A).locator('select').nth(0).selectOption(soci);
    await dialeg(A).locator('select').nth(1).selectOption(op);
    await clicaD(A, 'Desa');
  }
  await foto(A, 'enquestes');
  // comptes: un ingrés i una despesa
  await anar(A, 'comptes');
  for (const [b, conc, imp] of [['Ingrés', DADES.ing, '1380'], ['Despesa', DADES.desp, '245.50']]) {
    await clicaV(A, b);
    await dialeg(A).locator('input[type=number]').fill(imp);
    await dialeg(A).locator('input:not([type])').first().fill(conc);
    await clicaD(A, 'Desa');
  }
  await foto(A, 'comptes');
  // 1.3.0: la remesa SEPA de quotes
  await clicaV(A, 'Remesa de quotes');
  await A.waitForSelector('.dialeg .llista .item');
  await foto(A, 'remesa', 1700);
  await tanca(A);
  // 1.3.0: la marxa organitzada (tasques i inscrits) i l'assemblea
  await anar(A, 'marxa');
  await foto(A, 'marxes');
  await vista(A).locator('.item.clic').first().click();
  await A.waitForSelector('.dialeg .segments');
  await foto(A, 'marxa', 2200);
  await dialeg(A).locator('.segments button').nth(1).click(); await A.waitForTimeout(250);
  await foto(A, 'marxa-voluntaris');
  await dialeg(A).locator('.segments button').nth(2).click(); await A.waitForTimeout(250);
  await foto(A, 'marxa-inscrits', 1700);
  await tanca(A);
  await anar(A, 'assemblea');
  await foto(A, 'assemblea', 1300);
  await vista(A).locator('.item.clic').last().click();
  await A.waitForSelector('.dialeg .segments');
  await foto(A, 'acta', 2000);
  await tanca(A);

  // la portada: l'Inici a l'ordinador
  await anar(A, 'inici');
  await espTemps(A);
  await A.setViewportSize({ width: 1280, height: 820 });
  await A.waitForTimeout(800);
  await A.screenshot({ path: path.join(SORTIDA, 'inici-ordinador.jpg'), type: 'jpeg', quality: 88 }); fetes++;
  await A.setViewportSize(MIDA);
  await A.waitForTimeout(400);
  await foto(A, 'inici', 1500);

  // sortides
  await anar(A, 'sortides');
  await foto(A, 'sortides');
  await clicaV(A, 'Nova sortida');
  await dialeg(A).locator('input').first().waitFor();
  await foto(A, 'sortida-nova', 2000);
  await tanca(A);
  await vista(A).locator('.item.sortida').first().click();
  await A.waitForSelector('.dialeg .grup-fila');
  await espTemps(A);
  await foto(A, 'sortida', 1500);
  // 1.3.0: el vent sobre el recorregut (la targeta sola)
  await A.waitForFunction(m => { const v = document.querySelector('.dialeg .vent-ruta'); return v && !v.textContent.includes(m); }, t('Mirant el vent...'), { timeout: 15000 });
  await A.waitForTimeout(600);
  await dialeg(A).locator('.vent-ruta').screenshot({ path: path.join(SORTIDA, 'vent.jpg'), type: 'jpeg', quality: 88 }); fetes++;
  // la llista del dia (grup B: un convidat, un soci amb dades de salut i un amb Targeta Bici) i un convidat nou
  await clicaD(A, 'Llista del dia');
  await A.waitForSelector('.dialeg .segments');
  await dialeg(A).locator('.segments button').nth(1).click();
  await A.waitForTimeout(300);
  await foto(A, 'llista-dia', 1700);
  await tanca(A);
  await vista(A).locator('.item.sortida').first().click();
  await clicaD(A, '+ Convidat');
  await dialeg(A).locator('input').first().fill('Toni Mas');
  await dialeg(A).locator('input').first().dispatchEvent('input');
  await foto(A, 'convidat', 1500);
  await tanca(A);
  // passar llista: una sortida que ja s'ha fet (abans del dia no es pot)
  await clicaV(A, 'Fetes');
  await vista(A).locator('.item.sortida').first().click();
  await clicaD(A, 'Passa llista');
  await foto(A, 'passa-llista');
  await tanca(A);
  await clicaV(A, 'Properes');
  await vista(A).locator('.item.sortida').first().click();
  await clicaD(A, 'Enllaç i QR');
  await A.waitForSelector('.dialeg .qr-caixa canvas');
  await foto(A, 'enllac-qr');
  await tanca(A);
  await vista(A).locator('.item.sortida').first().click();
  await clicaD(A, 'Anul·la');
  await foto(A, 'anulla');
  await tanca(A);

  // rutes
  await anar(A, 'rutes');
  await foto(A, 'rutes');
  await vista(A).locator('.item.clic').first().click();
  await A.waitForSelector('.dialeg canvas.mapa');
  await A.waitForTimeout(3500);   // les tessel·les del mapa
  await foto(A, 'ruta', 1700);
  await tanca(A);

  // socis
  await anar(A, 'socis');
  await foto(A, 'socis');
  await vista(A).locator('.item.clic', { hasText: 'Jordi Vila' }).click();
  await A.waitForSelector('.dialeg .camps');
  await foto(A, 'soci', 2000);
  // 1.3.0: la domiciliació (SEPA) a la fitxa
  await A.evaluate(m => { const d = [...document.querySelectorAll('.dialeg')].pop(); const h = [...d.querySelectorAll('h2')].find(x => x.textContent.trim().endsWith(m)); if (h) h.scrollIntoView({ block: 'start' }); }, t('Domiciliació bancària (SEPA)'));
  await A.waitForTimeout(300);
  await A.screenshot({ path: path.join(SORTIDA, 'soci-sepa.jpg'), type: 'jpeg', quality: 88 }); fetes++;
  await clicaD(A, 'Carnet');
  await A.waitForSelector('.dialeg .carnet');
  await foto(A, 'carnet');
  await tanca(A);
  await vista(A).locator('.item.clic', { hasText: 'Jordi Vila' }).click();
  await clicaD(A, "Fitxa d'emergència");
  await foto(A, 'emergencia');
  await tanca(A);
  // un menor (tutors, autorització, consentiments) i els convidats de la temporada
  await vista(A).locator('.item.clic', { hasText: 'Pol Puig' }).click();
  await A.waitForSelector('.dialeg .camps');
  await A.evaluate(m => { const d = [...document.querySelectorAll('.dialeg')].pop(); const h = [...d.querySelectorAll('*')].find(x => x.children.length <= 2 && x.textContent.trim().endsWith(m)); if (h) h.scrollIntoView({ block: 'start' }); }, t('Menor: tutors i autorització'));
  await A.waitForTimeout(300);
  await A.screenshot({ path: path.join(SORTIDA, 'menor.jpg'), type: 'jpeg', quality: 88 }); fetes++;
  await tanca(A);
  await clicaV(A, 'Convidats');
  await foto(A, 'convidats');
  await vista(A).locator('.segments button', { hasText: t('Renovacions') }).click(); await A.waitForTimeout(250);
  await foto(A, 'renovacions');
  await clicaV(A, 'Tots');

  // classificació, equipació
  await anar(A, 'ranquing');
  await foto(A, 'ranquing', 1300);
  await anar(A, 'equipacio');
  await foto(A, 'equipacio', 1300);

  // seguretat: PAS, accident, signatures
  await anar(A, 'seguretat');
  await clicaV(A, 'Registra un accident');
  await dialeg(A).locator('select').nth(0).selectOption({ index: 1 });
  await dialeg(A).locator('select').nth(1).selectOption('soci7');
  await dialeg(A).locator('input:not([type])').first().fill(DADES.lloc);
  await dialeg(A).locator('textarea').nth(0).fill(DADES.que);
  await dialeg(A).locator('textarea').nth(1).fill(DADES.les);
  await dialeg(A).locator('input[type=checkbox]').first().check();
  await foto(A, 'accident', 2200);
  await clicaD(A, 'Desa');
  await A.evaluate(() => window.scrollTo(0, 0));
  await foto(A, 'seguretat');
  await vista(A).locator('.targeta', { hasText: t("Registre d'accidents") }).screenshot({ path: path.join(SORTIDA, 'accidents.jpg'), type: 'jpeg', quality: 88 }); fetes++;

  // el club
  await anar(A, 'club');
  await foto(A, 'club', 1500);
  // la configuració (junta): temporada i quotes, assegurances, protecció de dades
  for (const [nom, tit] of [['club-sepa', 'Domiciliació de quotes (SEPA)'], ['club-temporada', 'Temporada i quotes'], ['club-assegurances', 'Assegurances'], ['club-dades', 'Protecció de dades']]) {
    await vista(A).locator('.targeta', { has: A.locator('h3', { hasText: t(tit) }) }).first().screenshot({ path: path.join(SORTIDA, nom + '.jpg'), type: 'jpeg', quality: 88 }); fetes++;
  }
  await vista(A).locator('.targeta', { has: A.locator('h3', { hasText: t('Assegurances') }) }).locator('.item.clic').first().click();
  await foto(A, 'polissa', 1800);
  await tanca(A);

  // ajustos (sense club sincronitzat): contrasenya i còpia
  await anar(A, 'ajustos');
  await foto(A, 'ajustos', 1500);
  await clicaV(A, 'Posa una contrasenya');
  await foto(A, 'contrasenya');
  await tanca(A);
  await clicaV(A, 'Desa una còpia');
  await foto(A, 'copia');
  await tanca(A);

  // ---------------------------------------------------------------- el club sincronitzat (servidor local)
  await clicaV(A, 'Crea el servidor del club');
  await A.waitForSelector('.dialeg .guia-club');
  await foto(A, 'crea-servidor', 2200);
  await dialeg(A).getByRole('button', { name: t('Prefereixo instal·lar-lo a mà'), exact: true }).click();
  await A.waitForSelector('.dialeg .guia-club');
  const camps = dialeg(A).locator('input');
  await camps.nth(0).fill(CLUB);
  await camps.nth(1).fill(DADES.admin);
  await camps.nth(2).fill('presidencia');
  await camps.nth(3).fill('falco-2026-club');
  await camps.nth(4).fill('falco-2026-club');
  await camps.nth(0).fill(FALS);
  await foto(A, 'servidor-ma', 2200);
  await camps.nth(0).fill(CLUB);
  await clicaD(A, 'Connecta');
  await A.waitForSelector('#v-ajustos .sinc-estat', { timeout: 60000 });
  await A.waitForFunction(() => !document.querySelector('.dialeg-fons'), null, { timeout: 60000 });
  // usuaris
  await clicaV(A, 'Usuaris');
  await A.waitForSelector('.dialeg .llista .item');
  for (const [nom, login, rol] of [[DADES.junta, 'jordi', 'junta'], [DADES.cap, 'marta', 'capita']]) {
    await clicaD(A, 'Nou usuari');
    const u = dialeg(A).locator('input');
    await u.nth(0).fill(nom); await u.nth(1).fill(login);
    await dialeg(A).locator('select').selectOption(rol);
    await u.nth(2).fill('bici-' + login + '-2026');
    if (rol === 'capita') await foto(A, 'usuari-nou');
    await clicaD(A, 'Desa');
    await A.waitForSelector(`.dialeg h3:text-is("${t('Usuari creat')}")`, { timeout: 20000 });
    if (rol === 'capita') await foto(A, 'usuari-creat');
    await clicaD(A, 'Fet');
    await A.waitForFunction(n => [...document.querySelectorAll('.dialeg .llista .item b')].some(b => b.textContent === n), nom, { timeout: 20000 });
  }
  await foto(A, 'usuaris');
  await tanca(A);
  // enllaços dels socis
  await clicaV(A, 'Enllaços dels socis');
  await A.waitForSelector('.dialeg .llista .item');
  let enllac = '';
  for (const nom of ['Anna Serra', 'Jordi Vila', 'Marta Puig']) {
    await dialeg(A).locator('.item', { hasText: nom }).getByRole('button', { name: t("Crea l'enllaç"), exact: true }).click();
    await A.waitForSelector('.dialeg .qr-caixa canvas', { timeout: 20000 });
    if (nom === 'Anna Serra') {
      const href = await dialeg(A).locator('a.b.verd').getAttribute('href');
      enllac = decodeURIComponent(href.split('text=')[1]).match(/https?:\/\/\S+#soci=\S+/)[0];
      await foto(A, 'enllac-soci');
    }
    await tanca1(A);
  }
  await A.waitForTimeout(800);
  await foto(A, 'enllacos');
  await tanca(A);
  // còpies del servidor
  await clicaV(A, 'Còpies del servidor');
  await A.waitForSelector('.dialeg .botons');
  await clicaD(A, 'Fes una còpia ara');
  await A.waitForSelector('.dialeg .llista .item', { timeout: 20000 });
  await foto(A, 'copies');
  await tanca(A);
  await clicaV(A, 'Sincronitza ara');
  await A.waitForTimeout(1500);
  await A.evaluate(() => window.scrollTo(0, 0));
  await foto(A, 'ajustos-sinc');

  // ---------------------------------------------------------------- el soci, amb el seu enllaç
  const CS = await context(false);
  const B = await CS.newPage(); P = B;
  await B.goto(enllac.replace(/^https:\/\/xoriguer\.dev\/xoriguer-club\//, BASE + 'index.html'));
  await B.waitForSelector('#v-soci.on .segments', { timeout: 30000 });
  await B.waitForSelector('#v-soci .grup-fila', { timeout: 30000 });
  await vista(B).locator('.targeta').first().locator('.grup-fila').nth(2).getByRole('button', { name: t('Hi vaig'), exact: true }).click();
  await B.waitForTimeout(1500);
  await espTemps(B);
  await foto(B, 'soci-sortides', 1500);
  await clicaV(B, 'Carnet');
  await B.waitForSelector('#v-soci .carnet');
  await foto(B, 'soci-carnet');
  await clicaV(B, 'Llegeix i signa');
  await B.waitForSelector('.dialeg canvas.firma');
  await signatura(B);
  await foto(B, 'soci-signa', 1600);
  await clicaD(B, 'Signa');
  await B.waitForTimeout(1500);
  // els consentiments de protecció de dades
  await clicaV(B, 'Revisa-ho');
  await B.waitForSelector('.dialeg input[type=checkbox]');
  await foto(B, 'soci-consent', 1700);
  await clicaD(B, 'He llegit la informació i ho accepto');
  await B.waitForTimeout(1500);
  await B.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await foto(B, 'soci-carnet2');
  // 1.3.0: «Les meves dades»: el soci proposa canvis
  await clicaV(B, 'Proposa canvis');
  await dialeg(B).locator('input[type=tel]').first().fill('+34 611 22 33 44');
  await dialeg(B).locator('select').first().selectOption('XS');
  await foto(B, 'soci-dades', 1500);
  await clicaD(B, 'Envia-ho a la junta');
  await B.waitForTimeout(1500);
  await B.evaluate(() => { const a = document.getElementById('avis'); if (a) a.hidden = true; });
  await vista(B).locator('.targeta', { has: B.locator('h3', { hasText: t('Les meves dades') }) }).screenshot({ path: path.join(SORTIDA, 'soci-dades-enviat.jpg'), type: 'jpeg', quality: 88 }); fetes++;
  await B.evaluate(() => window.scrollTo(0, 0));
  await clicaV(B, 'Club');
  await vista(B).locator('.enq-vot').nth(1).click();
  await B.waitForTimeout(1500);
  await foto(B, 'soci-club', 1500);
  // els avisos al mòbil (com a l'app de Windows o d'Android)
  await clicaV(B, 'Més');
  await B.waitForTimeout(400);
  await foto(B, 'soci-mes');
  await clicaV(B, 'Quins avisos?');
  await B.waitForSelector('.dialeg label.check');
  await foto(B, 'soci-avisos');
  await tanca(B);
  await CS.close();

  // ---------------------------------------------------------------- la junta veu el que ha fet el soci
  P = A;
  await clicaV(A, 'Sincronitza ara');
  await A.waitForTimeout(1500);
  await anar(A, 'seguretat');
  await clicaV(A, 'Signatures');
  await A.waitForSelector('.dialeg .llista .item');
  await foto(A, 'signatures');
  await tanca(A);
  // 1.3.0: els canvis que proposa el soci
  await anar(A, 'socis');
  await A.waitForSelector('#v-socis .avis-quadre.clic', { timeout: 20000 });
  await vista(A).locator('.avis-quadre.clic').first().click();
  await A.waitForSelector('.dialeg .targeta');
  await foto(A, 'canvis-pendents', 1500);
  await tanca(A);
  // 1.3.0: renovar les claus del club
  await anar(A, 'ajustos');
  await clicaV(A, 'Renova les claus del club');
  await foto(A, 'renova-claus', 1300);
  await clicaD(A, 'Renova les claus');
  await A.waitForSelector(`.dialeg h3:text-is("${t('Claus renovades')}")`, { timeout: 90000 });
  await foto(A, 'claus-renovades');
  await clicaD(A, 'Torna a enviar els enllaços');
  await A.waitForSelector('.dialeg .llista .item', { timeout: 60000 });
  await A.waitForTimeout(800);
  await foto(A, 'enllacos-nous', 1500);
  await tanca(A);
  await CA.close();
} catch (e) {
  mal++; console.log('FALLA:', e.message);
  if (P) await P.screenshot({ path: path.join(SORTIDA, '_error.png') }).catch(() => {});
} finally { await nav.close().catch(() => {}); tancaTot(); fs.writeFileSync(path.join(SORTIDA, 'mides.json'), JSON.stringify(MIDES, null, 1)); }
// tanca només el diàleg de dalt
async function tanca1(p) { await p.locator('.dialeg-fons').last().locator('.dialeg-cap .boto-ic').click(); await p.waitForTimeout(250); }
console.log(mal ? 'Hi ha hagut errors' : `${fetes} captures a ${path.relative(ARREL, SORTIDA)}`);
process.exit(mal ? 1 : 0);
