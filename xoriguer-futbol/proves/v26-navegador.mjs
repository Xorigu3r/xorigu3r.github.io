// Xoriguer Futbol · prova de la 2.6 al navegador: què cal fer, conflictes de camp, recordatoris programats,
// enllaços de famílies amb WhatsApp, assistència des de les respostes, plantilles, calendaris .ics de tot el club i inscripcions en bloc.
//   node proves/v26-navegador.mjs [carpeta-captures]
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
const SORTIDA = path.resolve(process.argv[2] || path.join(AQUI, 'proves', 'captures-26'));
fs.mkdirSync(SORTIDA, { recursive: true });

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => {
  let f = path.join(AQUI, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (f.endsWith(path.sep)) f = path.join(f, 'index.html');
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
}).listen(0);
const WEB = `http://127.0.0.1:${srv.address().port}/index.html`;

// servidor del club en local, amb la base de dades buida
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'xf-v26nav-'));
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
  // ---------------------------------------------------------------- el club: dos equips amb un partit a casa al mateix camp i a la mateixa hora
  const CA = { club: { nom: 'C.E. Exemple', escut: null }, exercicis: [], sessions: [], equips: [
    { id: 'eqaleva', o: 0, equip: { nom: 'C.E. Exemple', categoria: 'Aleví S12 A', alCamp: 7, parts: 2, minutsPart: 25, convAuto: 3 }, directe: null,
      jugadors: [{ id: 'jmarc01', nom: 'Marc Roca', dorsal: '7', telefon: '600000001', tutor: 'Família Roca' }, { id: 'jpau01', nom: 'Pau Vila', dorsal: '9', telefon: '+33 600 000 002' }],
      events: [{ id: 'evcasa1', tipus: 'partit', data: dia(4), hora: '10:00', rival: 'U.E. Inventada', lloc: 'Camp Municipal Inventat', casa: true, convocats: ['jmarc01', 'jpau01'], assistencia: {}, partit: null },
        { id: 'evhui', tipus: 'entreno', data: AVUI, hora: '00:00', convocats: [], assistencia: {} }],
      quotes: [], comunicats: [] },
    { id: 'eqinfa', o: 1, equip: { nom: 'C.E. Exemple', categoria: 'Infantil S13 A', alCamp: 11, parts: 2, minutsPart: 35 }, directe: null,
      jugadors: [{ id: 'jona01', nom: 'Ona Serra', dorsal: '3', telefon: '600000003' }],
      events: [{ id: 'evcasa2', tipus: 'partit', data: dia(4), hora: '10:30', rival: 'C.F. Fictici', lloc: 'Camp Municipal Inventat', casa: true, convocats: ['jona01'], assistencia: {}, partit: null }],
      quotes: [], comunicats: [] }],
    tresoreria: { config: {}, mandats: {}, remeses: [] } };
  const SA = await X.iniciaClub(CLUB, undefined, { login: 'presidencia', nom: 'Presidència', contrasenya: 'falco-2026-club' }, CA);
  const A = X.motor({ S: () => SA, club: () => CA, nouEquip, familia: (t, j) => G.vistaFamilia(CA.club, t, j, AVUI) });
  await A.sincronitza();
  ok((await X.info(CLUB)).versio >= 5, 'servidor del club, versió 5 o més');
  // la família de Marc diu que avui no vindrà a entrenar
  const accM = await X.creaFamilia(SA, 'eqaleva', 'jmarc01', 'Família Roca');
  CA.equips[0].jugadors[0].familia = true;
  await A.sincronitza();
  const F = X.llegeixEnllacFamilia(X.enllacFamilia(WEB, CLUB, accM).split('#')[1]);
  await X.sincFamilia(F);
  await X.respon(F, 'evhui', { va: false, nota: 'Té febre' });

  const P = await pagina(WEB + '#club=' + encodeURIComponent(CLUB) + '&u=presidencia');
  await P.waitForSelector('.dialeg h3:has-text("Entra al club")');
  await P.fill('.dialeg input[type=password]', 'falco-2026-club');
  await P.click('.dialeg button:has-text("Entra")');
  await P.waitForFunction(() => !document.querySelector('.dialeg-fons'), null, { timeout: 30000 });
  await P.waitForTimeout(1500);
  await anar(P, 'ajustos');
  await P.click('#ajustos-sinc button:has-text("Sincronitza ara")');
  await P.waitForTimeout(2500);

  // ---------------------------------------------------------------- què cal fer i conflictes de camp
  await anar(P, 'club');
  await P.waitForSelector('#v-club .per-fer');
  const pf = await P.textContent('#v-club .per-fer');
  ok(/Conflicte de camp/.test(pf) && pf.includes('Aleví S12 A') && pf.includes('Infantil S13 A'), 'què cal fer: el conflicte de camp entre els dos equips');
  ok(/respostes pendents de les famílies|resposta pendent de les famílies/.test(pf) && /Entrenament/.test(pf), 'i les respostes pendents i l\'entrenament d\'avui (' + pf.replace(/\s+/g, ' ').slice(0, 300) + ')');
  await foto(P, 'x01-que-cal-fer', true);

  // ---------------------------------------------------------------- recordatoris programats al servidor
  const prog = await X.recordatorisProgramats(SA);
  ok(prog.some(x => x.grup === 'eqaleva' && x.id === 'eqaleva:caevcasa1') && prog.some(x => x.grup === 'eqaleva' && x.id === 'eqaleva:crevcasa1'), 'la convocatòria automàtica i el recordatori de resposta, programats (' + prog.map(x => x.id).join() + ')');
  ok(prog.some(x => x.grup === 'club' && /^club:rs\d{8}$/.test(x.id)), 'i el resum del dilluns per a la junta');
  await anar(P, 'ajustos');
  await P.click('#ajustos-sinc button:has-text("Recordatoris automàtics")');
  await P.waitForSelector('.dialeg :text("per enviar")', { timeout: 20000 });
  ok((await P.textContent('.dialeg')).includes('Convocatòria'), 'la junta veu els recordatoris programats');
  await foto(P, 'x02-recordatoris', true);
  await P.locator('.dialeg label:has-text("Quotes pendents") input').check();
  await P.click('.dialeg button:has-text("Desa")');

  // ---------------------------------------------------------------- assistència: el que ha dit la família
  await anar(P, 'calendari');
  await P.click('#v-calendari .item:has-text("Entrenament") >> nth=0');
  await P.waitForSelector('.dialeg .asis');
  const marc = P.locator('.dialeg .item:has-text("Marc Roca") .asis');
  ok(/\bno\b/.test(await marc.getAttribute('class')), 'a l\'entrenament, Marc ja surt com que no ha vingut (la família ho havia dit)');
  await P.click('.dialeg button:has-text("Tots han vingut")');
  ok(/\bno\b/.test(await marc.getAttribute('class')) && /\bsi\b/.test(await P.locator('.dialeg .item:has-text("Pau Vila") .asis').getAttribute('class')), '«Tots han vingut» no toca qui havia dit que no');
  await foto(P, 'x03-assistencia');
  await P.locator('.dialeg-cap .boto-ic').last().click();

  // ---------------------------------------------------------------- enllaços de totes les famílies, amb WhatsApp
  await anar(P, 'equips');
  await clica(P, '#v-club button:has-text("Enllaços de famílies")');
  await P.click('.dialeg button:has-text("Crea\'ls")');
  await P.waitForSelector('.dialeg .enllacos-wa', { timeout: 30000 });
  const was = await P.locator('.dialeg .enllacos-wa a').evaluateAll(l => l.map(a => a.href));
  ok(was.length === 2 && was.some(h => h.startsWith('https://wa.me/33600000002?text=')) && was.some(h => h.startsWith('https://wa.me/34600000003?text=')), 'un WhatsApp per a cada família que no en tenia, amb el prefix (' + was.map(h => h.slice(0, 30)).join(' ') + ')');
  ok(was.every(h => decodeURIComponent(h).includes('#fam=')), 'amb el seu enllaç personal');
  await foto(P, 'x04-enllacos', true);
  await P.click('.dialeg button:has-text("Copia\'ls tots")');

  // ---------------------------------------------------------------- comunicat des d'una plantilla
  await anar(P, 'plantilla');
  await P.click('#v-plantilla button:has-text("Comunicats")');
  await P.click('.dialeg button:has-text("Comunicat nou")');
  await P.selectOption('.dialeg >> nth=-1 >> select', { label: 'Canvi d\'horari' });
  ok((await P.inputValue('.dialeg >> nth=-1 >> textarea')).startsWith('Aquesta setmana'), 'plantilla de comunicat');
  await P.fill('.dialeg >> nth=-1 >> input >> nth=0', 'Canvi d\'horari dijous');
  await P.locator('.dialeg >> nth=-1 >> label:has-text("Avisa les famílies") input').uncheck();
  await P.locator('.dialeg >> nth=-1 >> label:has-text("Desa\'l com a plantilla") input').check();
  await P.click('.dialeg >> nth=-1 >> button:has-text("Envia")');
  await P.waitForSelector('.dialeg h3:has-text("Comunicats")');
  // (la plantilla es comprova al servidor, més avall)
  while (await P.locator('.dialeg button:has-text("Tanca")').count()) { await P.locator('.dialeg button:has-text("Tanca")').last().click(); await P.waitForTimeout(300); }

  // ---------------------------------------------------------------- calendaris .ics de tots els equips alhora
  const dIcs = fs.mkdtempSync(path.join(os.tmpdir(), 'xf-ics-'));
  fs.writeFileSync(path.join(dIcs, 'partits(1).ics'), ics([[dia(4), '10:00', 'EXEMPLE C.E. "A" vs U.E. INVENTADA "A"'], [dia(11), '12:00', 'ALTRE POBLE C.E. "B" vs EXEMPLE C.E. "A"']]));
  fs.writeFileSync(path.join(dIcs, 'partits(2).ics'), ics([[dia(4), '10:30', 'EXEMPLE C.E. "A" vs C.F. FICTICI "A"'], [dia(12), '17:00', 'RIVAL INVENTAT C.F. "C" vs EXEMPLE C.E. "A"']]));
  await anar(P, 'equips');
  await P.locator('#v-club label:has-text("Calendaris .ics") input').setInputFiles([path.join(dIcs, 'partits(2).ics'), path.join(dIcs, 'partits(1).ics')]);
  await P.waitForSelector('.dialeg .ics-equips');
  const tries = await P.locator('.dialeg .ics-equips select').evaluateAll(l => l.map(s => s.selectedOptions[0].textContent));
  ok(tries.join('|') === 'Infantil S13 A|Aleví S12 A', 'cada .ics, a l\'equip que toca pels rivals (' + tries.join('|') + ')');
  await foto(P, 'x05-ics-club', true);
  await P.click('.dialeg button:has-text("Importa")');
  await P.waitForTimeout(800);
  await anar(P, 'ajustos');
  await P.click('#ajustos-sinc button:has-text("Sincronitza ara")');
  await P.waitForTimeout(2500);
  await A.sincronitza();
  const eA = CA.equips.find(t => t.id === 'eqaleva').events.filter(e => e.tipus === 'partit'), eB = CA.equips.find(t => t.id === 'eqinfa').events.filter(e => e.tipus === 'partit');
  ok(eA.length === 2 && eB.length === 2 && eA.find(e => e.id === 'evcasa1').fcf && eA.some(e => e.data === dia(11) && e.casa === false), 'partits nous sense repetir els que ja hi eren (' + eA.length + ' i ' + eB.length + ')');

  ok((CA.club.plantilles || []).some(x => x.titol === "Canvi d'horari dijous"), 'la plantilla nova queda desada al club');

  // ---------------------------------------------------------------- inscripcions: totes d'un cop, a l'equip del seu any
  await anar(P, 'club');
  await seccio(P, 'Inscripcions');
  await P.click('#v-club button:has-text("Inscripció nova")');
  await P.click('.dialeg button:has-text("Crea-la")');
  await P.waitForSelector('.dialeg h3:has-text("Enllaç d\'inscripció")');
  const h = new URLSearchParams((await P.inputValue('.dialeg textarea')).replace(/^[^#]*#/, ''));
  await P.click('.dialeg button:has-text("Copia")').catch(() => {});
  while (await P.locator('.dialeg-fons').count()) { await P.locator('.dialeg-cap .boto-ic').last().click(); await P.waitForTimeout(200); }
  const any = +G.temporada(AVUI).slice(0, 4) + 1;
  for (const [nom, n] of [['Nena Prova', any - 12], ['Nen Prova', any - 13], ['Altre Prova', any - 20]])
    await X.enviaInscripcio(CLUB, h.get('c'), h.get('k'), { jugador: { nom, naixement: n + '-04-03' }, familia: { tutor: 'Tutor Inventat', telefon: '600000009' } });
  await P.click('#v-club button:has-text("Mira-les")');
  await P.waitForSelector('#v-club button:has-text("Afegeix-les totes")', { timeout: 20000 });
  await P.click('#v-club button:has-text("Afegeix-les totes")');
  const tI = await P.locator('.dialeg select').evaluateAll(l => l.map(s => s.closest('.item').querySelector('b').textContent + '=' + s.selectedOptions[0].textContent));
  ok(tI.includes('Nena Prova=Aleví S12 A') && tI.includes('Nen Prova=Infantil S13 A') && tI.includes('Altre Prova=Ara no'), 'cadascuna a l\'equip del seu any (' + tI.join(', ') + ')');
  await foto(P, 'x06-inscripcions', true);
  await P.click('.dialeg button:has-text("Afegeix-les")');
  await P.waitForFunction(() => document.querySelectorAll('#v-club .ins-rebuda').length === 1, null, { timeout: 10000 }).catch(() => {});
  ok(await P.locator('#v-club .ins-rebuda:has-text("Altre Prova")').count() === 1 && await P.locator('#v-club .ins-rebuda').count() === 1, 'les dues afegides; la que no té equip, encara hi és');
  await P.waitForTimeout(3000);
  await A.sincronitza();
  ok(CA.equips.find(t => t.id === 'eqaleva').jugadors.some(j => j.nom === 'Nena Prova') && CA.equips.find(t => t.id === 'eqinfa').jugadors.some(j => j.nom === 'Nen Prova' && j.tutor === 'Tutor Inventat'), 'amb la fitxa feta a cada equip');

  ok(!errors.length, 'sense errors a la consola' + (errors.length ? ': ' + errors.join(' | ') : ''));
} catch (e) {
  mal++; console.log('FALLA:', e.message.split('\n')[0]);
  let i = 0; for (const c of nav.contexts()) for (const pg of c.pages()) await pg.screenshot({ path: path.join(SORTIDA, 'error-' + (i++) + '.png'), fullPage: true }).catch(() => {});
}
finally { await nav.close(); srv.close(); tanca(); }
console.log(mal ? `\n${mal} proves fallades` : '\nTot correcte · captures a ' + SORTIDA);
process.exit(mal ? 1 : 0);
