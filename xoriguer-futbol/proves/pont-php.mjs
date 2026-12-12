// Xoriguer Futbol · prova del pont en PHP (pont.php, per a l'allotjament web del club) amb un PHP de veritat.
//   node proves/pont-php.mjs
// Fa servir `php` (Windows) o, si no n'hi ha, el de WSL. Sense PHP, diu que se la salta.
// Engega dos `php -S`: un servidor del club fals (en PHP, mostra el que li arriba) i el pont generat per XPont.codiPhp,
// amb l'adreça canviada cap al fals. Després hi parla amb el client de veritat (js/club.js).
import { createRequire } from 'module';
import { spawn, spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
const req = createRequire(import.meta.url);
const X = req('../js/club.js');
const XP = req('../js/pont.js');
let mal = 0;
const ok = (c, t) => { if (!c) { mal++; console.log('FALLA:', t); } else console.log('ok  ', t); };

const HOST = 'xoriguer-futbol-club.exemple.workers.dev', S = 'https://' + HOST;
const tePhp = c => { try { return spawnSync(c[0], [...c.slice(1), '-v'], { encoding: 'utf8', timeout: 20000 }).stdout.startsWith('PHP'); } catch (e) { return false; } };
const PHP = [['php'], ['wsl', '-e', 'php']].find(tePhp);
if (!PHP) { console.log('Sense PHP (ni a Windows ni a WSL): prova saltada.'); process.exit(0); }
const wsl = PHP[0] === 'wsl';
console.log('PHP:', spawnSync(PHP[0], [...PHP.slice(1), '-v'], { encoding: 'utf8' }).stdout.split('\n')[0]);

// carpeta de treball (amb WSL, a /mnt/<lletra>/...)
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pont-php-'));
const aWsl = p => '/mnt/' + p[0].toLowerCase() + p.slice(2).replace(/\\/g, '/');
const cami = p => (wsl ? aWsl(p) : p);
const PORT_CLUB = 18000 + Math.floor(Math.random() * 1000), PORT_PONT = PORT_CLUB + 1000;
fs.mkdirSync(path.join(dir, 'club')); fs.mkdirSync(path.join(dir, 'web'));
fs.writeFileSync(path.join(dir, 'club', 'index.php'), `<?php
$r = $_SERVER['REQUEST_URI'];
$cos = file_get_contents('php://input');
$a = isset($_SERVER['HTTP_AUTHORIZATION']) ? $_SERVER['HTTP_AUTHORIZATION'] : '';
$vist = array('metode' => $_SERVER['REQUEST_METHOD'], 'url' => $r, 'auth' => $a,
  'inici' => isset($_SERVER['HTTP_X_INICI']) ? $_SERVER['HTTP_X_INICI'] : '',
  'galeta' => isset($_SERVER['HTTP_COOKIE']) ? $_SERVER['HTTP_COOKIE'] : '',
  'tipus' => isset($_SERVER['CONTENT_TYPE']) ? $_SERVER['CONTENT_TYPE'] : '', 'cos' => $cos);
header('Content-Type: application/json');
if (strpos($r, '/privat') === 0 && $a !== 'Club bo') { http_response_code(401); echo json_encode(array('error' => 'sessio')); exit; }
if ($r === '/gran') { echo json_encode(array('x' => str_repeat('ñ', 300000))); exit; }
echo json_encode(array('ok' => true, 'vist' => $vist));
`);
const codi = XP.codiPhp(S);
ok(codi.startsWith('<?php') && codi.includes("$SERVIDOR = 'https://" + HOST + "'"), 'pont.php porta l\'adreça del servidor del club');
ok(!/file_put_contents|error_log|mail\(|setcookie|session_start/.test(codi) && (codi.match(/fopen\(/g) || []).length === 1, 'pont.php no escriu ni desa res (només el comptador de peticions per minut)');
fs.writeFileSync(path.join(dir, 'web', 'pont.php'), codi.replace("$SERVIDOR = 'https://" + HOST + "'", "$SERVIDOR = 'http://127.0.0.1:" + PORT_CLUB + "'"));

const lint = spawnSync(PHP[0], [...PHP.slice(1), '-l', cami(path.join(dir, 'web', 'pont.php'))], { encoding: 'utf8' });
ok(lint.status === 0, 'php -l: sense errors de sintaxi' + (lint.status ? ' · ' + lint.stdout + lint.stderr : ''));

const engega = (port, carpeta, router) => spawn(PHP[0], [...PHP.slice(1), '-S', '127.0.0.1:' + port, '-t', cami(carpeta), ...(router ? [cami(router)] : [])], { stdio: 'ignore' });
const procs = [engega(PORT_CLUB, path.join(dir, 'club'), path.join(dir, 'club', 'index.php')), engega(PORT_PONT, path.join(dir, 'web'))];
const PONT = 'http://127.0.0.1:' + PORT_PONT + '/pont.php';
const fi = () => { for (const p of procs) try { p.kill(); } catch (e) {} if (wsl) spawnSync('wsl', ['-e', 'sh', '-c', `pkill -f 'php -S 127.0.0.1:(${PORT_CLUB}|${PORT_PONT})' || true`]); fs.rmSync(dir, { recursive: true, force: true }); };
try {
  for (let i = 0; i < 60; i++) { try { await fetch(PONT); break; } catch (e) { await new Promise(r => setTimeout(r, 250)); } }

  // ---- protocol, directament
  let r = await fetch(PONT);
  let j = await r.json();
  ok(r.headers.get('access-control-allow-origin') === '*', 'respon amb CORS obert (el navegador hi pot parlar)');
  ok(j.pont === 'xoriguer-futbol' && j.host === HOST && j.v === XP.VERSIO && j.ok === true && j.cf === false, 'GET: diu de quin servidor és i que no té Cloudflare al davant');
  j = await (await fetch(PONT, { headers: { 'CF-Ray': '8abc-MAD', 'CF-Connecting-IP': '1.2.3.4' } })).json();
  ok(j.cf === true, 'GET amb capçaleres de Cloudflare: cf = true');
  r = await fetch(PONT, { method: 'OPTIONS' });
  ok(r.status === 204, 'OPTIONS (preflight) -> 204');
  const TK = 'Club abc1.' + 'x'.repeat(24), TF = 'Familia fam1.' + 'y'.repeat(24);
  const crida = async (m, ruta, h = {}, b = null) => (await (await fetch(PONT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ v: 1, m, r: ruta, h, b }) })).json());
  j = await crida('GET', '/sinc?des=7&eq=a', { Authorization: TK, 'X-Inici': 'ii', Cookie: 'x=1' });
  let v = j.s === 200 ? JSON.parse(j.b).vist : {};
  ok(v.metode === 'GET' && v.url === '/sinc?des=7&eq=a', 'reenvia la ruta i la consulta');
  ok(v.auth === TK && v.inici === 'ii' && !v.galeta, 'passa Authorization i X-Inici, i no res més');
  j = await crida('POST', '/familia/resposta', { Authorization: TF }, '{"c":"rs:1","t":"àéí"}');
  v = j.s === 200 ? JSON.parse(j.b).vist : {};
  ok(v.metode === 'POST' && v.cos === '{"c":"rs:1","t":"àéí"}' && /application\/json/.test(v.tipus), 'reenvia el cos d\'un POST tal qual (UTF-8, application/json)');
  j = await crida('GET', '/privat/x', { Authorization: 'Club dolent1.' + 'z'.repeat(24) });
  ok(j.s === 401 && JSON.parse(j.b).error === 'sessio', 'torna l\'estat i l\'error del servidor (401)');
  j = await crida('GET', '/gran', { Authorization: TK });
  ok(j.s === 200 && JSON.parse(j.b).x.length === 300000, 'una resposta gran passa sencera');
  for (const [rt, t] of [['//evil.com/x', 'una ruta amb //'], ['/../etc', 'una ruta amb ..'], ['http://evil.com', 'una adreça sencera'], ['/a\r\nX: y', 'salts de línia']]) {
    j = await crida('GET', rt); ok(j.error === 'ruta', 'no reenvia ' + t);
  }
  j = await crida('GET', '/sinc', { Authorization: 'Club a\r\nX-Mal: 1' });
  ok(j.error === 'sense-sessio', 'una capçalera amb salts de línia no passa');
  ok((await crida('GET', '/sinc')).error === 'sense-sessio', 'sense sessió del club, només les rutes públiques (no fa de relleu per a ningú)');
  ok((await crida('PUT', '/sinc')).error === 'metode', 'només GET i POST');
  ok((await (await fetch(PONT, { method: 'POST', body: 'no és json' })).json()).error === 'peticio', 'una petició mal feta');

  // ---- el client de veritat (js/club.js) amb el servidor bloquejat
  const fetchReal = globalThis.fetch;
  const PONT_HTTPS = 'https://web.club.exemple/pont.php';
  let perPont = 0;
  globalThis.fetch = (u, ini = {}) => {
    const url = String(u);
    if (url.startsWith(S)) return Promise.reject(new TypeError('Failed to fetch'));
    if (url === PONT_HTTPS) { perPont++; return fetchReal(PONT, ini); }
    return fetchReal(u, ini);
  };
  X.PONT.ESPERA_GET = 500; X.PONT.ESPERA_POST = 500;
  const p = await X.provaPont(S, PONT_HTTPS).catch(x => x);
  ok(p && p.versio === XP.VERSIO, 'provaPont: el pont.php d\'aquest club funciona');
  X.posaPont(S, PONT_HTTPS);
  const res = await X.peticio(S, '/sinc?des=3', { sessio: 'ses1.' + 'x'.repeat(24) }).catch(x => x);
  ok(res && res.ok && res.vist && res.vist.url === '/sinc?des=3' && res.vist.auth === 'Club ses1.' + 'x'.repeat(24) && X.estatPont(S), 'amb el servidor bloquejat, l\'app hi arriba pel pont.php');
  ok(perPont >= 1, 'ha passat pel pont');
  globalThis.fetch = fetchReal;
} finally { fi(); }
console.log(mal ? `\n${mal} proves han fallat` : '\nTot correcte');
process.exit(mal ? 1 : 0);
