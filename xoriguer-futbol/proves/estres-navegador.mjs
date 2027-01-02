// Prova d'estrès de l'app al navegador amb un club gran (24 equips, 528 jugadors amb foto) i un servidor local.
//   node proves/estres-navegador.mjs
// Mira: quant triga a entrar i a obrir cada pàgina, quant ocupa a l'aparell, treballar sense connexió
// (i tancar l'app sense connexió), dades locals malmeses i dues pestanyes alhora. Dades inventades.
import NET from 'node:net';
import { createRequire } from 'node:module';
import { tancaServidor } from './tanca-servidor.mjs';
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { anar } from './nav.mjs';
import { clubGran, nouEquip } from './club-gran.mjs';

const AQUI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const X = createRequire(import.meta.url)('../js/club.js');
const req = createRequire(path.resolve(AQUI, '../Xoriguer-Eines/proves-apps/package.json'));
const { chromium } = req('playwright-core');
let mal = 0;
const ok = (c, t) => { if (!c) { mal++; console.log('FALLA:', t); } else console.log('ok  ', t); };

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => {
  let f = path.join(AQUI, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (f.endsWith(path.sep)) f = path.join(f, 'index.html');
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
}).listen(0);
const WEB = `http://127.0.0.1:${srv.address().port}/index.html`;
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'xf-estresn-'));
const PORT = await new Promise(o => { const sv = NET.createServer(); sv.listen(0, '127.0.0.1', () => { const p = sv.address().port; sv.close(() => o(p)); }); });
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
const errors = [];
try {
  // el club gran, pujat des de «l'ordinador de la presidenta»
  const CA = clubGran(24, 22);
  const SA = await X.iniciaClub(CLUB, undefined, { login: 'presidenta', nom: 'Presidenta', contrasenya: 'falco-vermell-2026' }, CA);
  const MA = X.motor({ S: () => SA, club: () => CA, nouEquip });
  await MA.sincronitza();
  await X.desaUsuari(SA, { login: 'secretaria', nom: 'Secretaria', rol: 'junta', ambits: [], contrasenya: 'secretaria-2026' });

  // ---------------------------------------------------------------- entrar amb el club gran
  console.log('\n# 1. Entrar al club gran des del mòbil de la secretaria');
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: 'ca-ES', isMobile: true, hasTouch: true });
  let P = await ctx.newPage();
  P.on('pageerror', e => errors.push('pageerror: ' + e.message));
  P.on('console', m => { if (m.type() === 'error' && !/versio\.json|favicon|Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  await P.goto(WEB + '#club=' + encodeURIComponent(CLUB) + '&u=secretaria');
  await P.waitForSelector('.dialeg input[type=password]');
  await P.fill('.dialeg input[type=password]', 'secretaria-2026');
  const t0 = Date.now();
  await P.click('.dialeg button:has-text("Entra")');
  await P.waitForFunction(() => !document.querySelector('.dialeg-fons'), null, { timeout: 120000 });
  const tEntra = (Date.now() - t0) / 1000;
  ok(tEntra < 30, `entra i baixa tot el club en ${tEntra.toFixed(1)} s`);
  const n = await P.evaluate(() => { const c = JSON.parse(localStorage.getItem('xoriguer-futbol')); return { e: c.equips.length, j: c.equips.reduce((a, t) => a + t.jugadors.length, 0) }; });
  ok(n.e === 24 && n.j === 528, `té els 24 equips i els 528 jugadors (${n.e}, ${n.j})`);
  // 2.15: entrar no deixa rastre (ni l'equip provisional ni canvis a l'historial)
  await P.waitForTimeout(1500);
  const hist = await X.historial(SA);
  ok(!hist.some(x => x.qui === 'Secretaria'), 'entrar al club no omple l\'historial de canvis que ningú no ha fet' + (hist.filter(x => x.qui === 'Secretaria').length ? ` (${hist.filter(x => x.qui === 'Secretaria').length})` : ''));
  await MA.sincronitza();
  ok(CA.equips.length === 24, 'ni crea cap equip fantasma al club (' + CA.equips.length + ' equips)');
  // la junta no porta partits: els segueix
  await anar(P, 'partit');
  const tp = await P.textContent('#v-partit');
  ok(!tp.includes('Comença el partit') && !tp.includes('Partit ràpid') && /Partits/.test(await P.textContent('#nav')), 'la junta no té «Comença el partit» ni «Partit ràpid» (la pàgina es diu «Partits»)');
  const fotos = await P.evaluate(() => new Promise(ok => { const r = indexedDB.open('xoriguer-futbol-fotos', 1); r.onsuccess = () => { const q = r.result.transaction('f').objectStore('f').count(); q.onsuccess = () => ok(q.result); }; r.onerror = () => ok(-1); }));
  ok(fotos === 528, `les 528 fotos són a IndexedDB, fora de localStorage (${fotos})`);
  const mida = await P.evaluate(() => { let t = 0; const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); const n = (k + localStorage.getItem(k)).length; t += n; o[k] = n; } return { t, o }; });
  console.log('     localStorage:', Object.entries(mida.o).filter(([, v]) => v > 10000).map(([k, v]) => `${k} ${(v / 1e6).toFixed(2)} M`).join(', '), `· total ${(mida.t / 1e6).toFixed(2)} M caràcters (límit ~5 M)`);
  ok(mida.t < 2.5e6, `ocupa menys de la meitat del que permet el navegador (${(mida.t / 1e6).toFixed(2)} M de ~5 M)`);

  // ---------------------------------------------------------------- cada pàgina, amb el club gran
  console.log('\n# 2. Obrir cada pàgina amb el club gran');
  const pagines = ['club', 'equips', 'calendari', 'plantilla', 'estadistiques', 'partit', 'treso', 'docs', 'inscripcions', 'camps', 'equipacions', 'ajustos'];
  const lents = [];
  for (const v of pagines) {
    const b = P.locator(`#nav button[data-v=${v}]`);
    if (!(await b.count())) continue;
    if (!(await b.isVisible())) { await P.click('#nav-mes'); await b.waitFor({ state: 'visible' }); }
    // el temps de pintar-la (dins de la pàgina: sense les esperes de la prova)
    const ms = Math.round(await b.evaluate(x => new Promise(r => { const t = performance.now(); x.click(); requestAnimationFrame(() => setTimeout(() => r(performance.now() - t), 0)); })));
    console.log(`     ${v}: ${ms} ms`); if (ms > 1500) lents.push(`${v} ${ms} ms`);
  }
  ok(!lents.length, 'totes les pàgines s\'obren en menys d\'1,5 s' + (lents.length ? ' (lentes: ' + lents.join(', ') + ')' : ''));
  const tRec = Date.now();
  await P.reload(); await P.waitForSelector('#nav');
  ok(Date.now() - tRec < 5000, `tornar a obrir l'app: ${((Date.now() - tRec) / 1000).toFixed(1)} s`);

  // ---------------------------------------------------------------- sense connexió
  console.log('\n# 3. Sense connexió: canvia coses, tanca l\'app i torna-la a obrir');
  await ctx.setOffline(true);
  await anar(P, 'plantilla');
  await P.click('text=Enganxa una llista de noms').catch(() => {});
  if (await P.locator('.dialeg textarea').count()) {
    await P.fill('.dialeg textarea', '23 Fora De Cobertura');
    await P.click('.dialeg button:has-text("Afegeix")');
  }
  await P.waitForTimeout(800);
  ok((await P.textContent('#v-plantilla')).includes('Fora De Cobertura'), 'sense connexió s\'afegeix un jugador');
  // (sense connexió, l'app web s'obre des del service worker, que només s'activa amb https: aquí es mira que el canvi
  //  quedi desat a l'aparell, que es tanqui l'app i que en tornar-la a obrir hi sigui)
  ok(await P.evaluate(() => (localStorage.getItem('xoriguer-futbol') || '').includes('Fora De Cobertura')), 'sense connexió, el canvi queda desat a l\'aparell');
  await P.close();
  await ctx.setOffline(false);
  P = await ctx.newPage(); P.on('pageerror', e => errors.push('pageerror: ' + e.message));
  await P.goto(WEB); await P.waitForSelector('#nav');
  ok((await P.evaluate(() => localStorage.getItem('xoriguer-futbol'))).includes('Fora De Cobertura'), 'l\'app tancada i tornada a obrir: el canvi hi continua');
  await anar(P, 'ajustos');
  await P.click('#ajustos-sinc button:has-text("Sincronitza ara")').catch(() => {});
  await P.waitForTimeout(2500);
  await MA.sincronitza();
  ok(CA.equips.some(t => t.jugadors.some(j => j.nom === 'Fora De Cobertura')), 'quan torna la connexió, el jugador arriba a la presidenta');

  // ---------------------------------------------------------------- dues pestanyes
  console.log('\n# 4. Dues pestanyes de l\'app alhora');
  const P2 = await ctx.newPage();
  P2.on('pageerror', e => errors.push('pageerror (2): ' + e.message));
  await P2.goto(WEB); await P2.waitForSelector('#nav');
  await anar(P2, 'ajustos');
  ok(await P2.locator('#ajustos-sinc').textContent().then(t => /secretaria|Secretaria/.test(t)), 'la segona pestanya és del mateix club');
  // la presidenta canvia el nom del club; les dues pestanyes el reben
  CA.club.nom = 'C.E. Estrès Renovat'; await MA.sincronitza();
  for (const p of [P, P2]) { await anar(p, 'ajustos'); await p.click('#ajustos-sinc button:has-text("Sincronitza ara")').catch(() => {}); }
  await P.waitForTimeout(2500);
  const noms = await Promise.all([P, P2].map(p => p.evaluate(() => JSON.parse(localStorage.getItem('xoriguer-futbol')).club.nom)));
  ok(noms.every(x => x === 'C.E. Estrès Renovat'), 'totes dues tenen el nom nou (' + noms + ')');
  await P2.close();

  // ---------------------------------------------------------------- dades malmeses
  console.log('\n# 5. Dades de l\'aparell malmeses');
  for (const [nom, val] of [['buides', ''], ['tallades', '{"v":2,"club":{"nom":"x"},"equips":[{"id":"a'], ['un altre tipus', '[1,2,3]'], ['sense equips', '{"v":2,"club":{"nom":"x"},"equips":[]}'], ['equips nuls', '{"v":2,"club":null,"equips":[null,{"id":"zz"}]}']]) {
    const Q = await ctx.newPage();
    const errQ = [];
    Q.on('pageerror', e => errQ.push(e.message));
    await Q.goto(WEB);
    await Q.evaluate(v => { localStorage.setItem('xoriguer-futbol', v); localStorage.removeItem('xoriguer-futbol-club'); }, val);
    await Q.reload();
    const obre = await Q.waitForSelector('#nav button', { timeout: 8000 }).then(() => true).catch(() => false);
    ok(obre && !errQ.length, `dades ${nom}: l'app s'obre igualment` + (errQ.length ? ' (' + errQ[0] + ')' : ''));
    await Q.close();
  }
  ok(!errors.length, 'cap error de JavaScript' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
} catch (e) {
  mal++; console.log('FALLA (excepció):', e && (e.stack || e.message || e));
} finally { await nav.close(); srv.close(); tancaServidor(W, DIR); }
console.log(mal ? `\n${mal} proves han fallat` : '\nTot correcte');
process.exit(mal ? 1 : 0);
