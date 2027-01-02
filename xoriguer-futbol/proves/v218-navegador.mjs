// Xoriguer Futbol · prova de la 2.18 al navegador (seguretat de la pantalla):
// colors de l'equipació, fotos, signatures i CSV amb dades enverinades; la CSP no bloqueja res de l'app.
//   node proves/v218-navegador.mjs
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const req = createRequire(path.resolve(AQUI, '../Xoriguer-Eines/proves-apps/package.json'));
const { chromium } = req('playwright-core');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => {
  let f = path.join(AQUI, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (f.endsWith(path.sep)) f = path.join(f, 'index.html');
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
}).listen(0);
const WEB = `http://127.0.0.1:${srv.address().port}/index.html`;
let mal = 0;
const ok = (c, t) => { if (!c) { mal++; console.log('FALLA:', t); } else console.log('ok  ', t); };
function edge() {
  const llocs = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'];
  for (const base of ['C:/Program Files (x86)/Microsoft/EdgeCore', 'C:/Program Files/Google/Chrome/Application']) {
    if (!fs.existsSync(base)) continue;
    for (const v of fs.readdirSync(base).sort().reverse()) llocs.push(path.join(base, v, 'msedge.exe'), path.join(base, 'chrome.exe'));
  }
  return llocs.find(x => fs.existsSync(x));
}
const nav = await chromium.launch({ executablePath: edge(), headless: true });
try {
  const p = await nav.newPage();
  const csp = [], errors = [];
  p.on('console', m => { if (/Content Security Policy|Refused to/i.test(m.text())) csp.push(m.text()); });
  p.on('pageerror', e => errors.push(String(e)));
  await p.goto(WEB);
  await p.waitForSelector('#nav');
  // app.js va dins d'una funció: se'n treuen les peces que es proven i es posen a la pàgina tal com són
  const APP = fs.readFileSync(path.join(AQUI, 'js/app.js'), 'utf8');
  const linia = re => { const m = APP.match(re); if (!m) throw new Error('no trobat: ' + re); return m[0]; };
  const kit = APP.slice(APP.indexOf('function kitSvg('), APP.indexOf('\n}\n', APP.indexOf('function kitSvg(')) + 3);
  const peces = [linia(/^const firmaNeta = .*$/m), linia(/^const fotoNeta = .*$/m), linia(/^const cella = .*$/m), linia(/^const csv = .*$/m),
    linia(/^const LLETRES_PW = .*$/m), linia(/^const contrasenyaNova = .*$/m), kit].join('\n');
  await p.waitForTimeout(500);
  const cspApp = csp.length;
  let bloquejat = false;
  try { await p.addScriptTag({ content: 'window.__inline = 1' }); } catch (e) { bloquejat = /Content Security Policy/.test(String(e)); }
  ok(bloquejat, 'la CSP bloqueja els scripts posats dins de la pàgina');
  // les peces de l'app, en una pàgina a part que deixa posar scripts (només per provar-les)
  const ctx = await nav.newContext({ bypassCSP: true });
  const q = await ctx.newPage();
  q.on('pageerror', e => errors.push(String(e)));
  await q.goto(WEB);
  await q.waitForSelector('#nav');
  await q.addScriptTag({ content: peces.replace(/^const (\w+) =/gm, 'window.$1 =') + '\nwindow.kitSvg = kitSvg;' });
  const r = await q.evaluate(() => {
    window.__xss = 0;
    const verí = '"/><img src=x onerror="window.__xss=1">';
    const s = kitSvg({ dibuix: 'barres', samarreta: [verí, verí], pantalo: [verí], mitges: [verí] });
    document.body.append(s);
    const s2 = kitSvg({ dibuix: 'llisa', samarreta: ['#123456', '#abcdef'], pantalo: ['#000000'], mitges: ['#FFFFFF'] });
    return { img: s.querySelectorAll('img').length, fills: [...s.querySelectorAll('[fill]')].map(x => x.getAttribute('fill')), bo: s2.querySelector('path').getAttribute('fill'),
      foto: fotoNeta('x);background:url(https://dolent.exemple/t'), fotoBona: fotoNeta('data:image/jpeg;base64,AAAA'),
      firma: firmaNeta('https://dolent.exemple/pixel.png'), firmaBona: firmaNeta('data:image/png;base64,AAAA'),
      csv: csv([['=HYPERLINK("https://dolent.exemple")', '+1', '-5', -5, '@SUM(A1)', 'Hugo']]),
      pw: contrasenyaNova() };
  });
  await q.waitForTimeout(300);
  ok(r.img === 0 && await q.evaluate(() => window.__xss) === 0, 'equipació: un color enverinat no fa cap element ni executa res');
  ok(r.fills.every(f => /^#[0-9a-f]{6}$/i.test(f) || /^url\(#k/.test(f) || f === 'rgba(0,0,0,.35)'), 'equipació: només colors #rrggbb');
  ok(r.bo === '#123456', 'equipació: els colors bons es mantenen');
  ok(r.foto === '' && r.fotoBona.startsWith('data:image/jpeg'), 'fotos: només imatges data:');
  ok(r.firma === '' && r.firmaBona.startsWith('data:image/png'), 'signatures: només PNG data:');
  ok(r.csv.includes("'=HYPERLINK") && r.csv.includes("'+1") && r.csv.includes("'-5") && r.csv.includes(';-5;') && r.csv.includes("'@SUM"), 'CSV: les cel·les que semblen fórmules porten un apòstrof (els números, no)');
  ok(/^[a-z2-9]{4}-[a-z2-9]{4}-[a-z2-9]{4}$/.test(r.pw), 'contrasenya generada: 12 caràcters a l\'atzar (' + r.pw.length + ')');
  ok(!cspApp, 'la CSP no bloqueja res de l\'app' + (cspApp ? ': ' + csp[0] : ''));
  ok(!errors.length, 'sense errors a la pàgina' + (errors.length ? ': ' + errors[0] : ''));
} finally { await nav.close(); srv.close(); }
console.log(mal ? `\n${mal} proves fallades` : '\nTot correcte');
process.exit(mal ? 1 : 0);
