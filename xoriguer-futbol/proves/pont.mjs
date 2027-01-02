// Proves del pont de cada club (js/pont.js, Google Apps Script) i de com l'app hi passa quan el servidor del club
// no respon (js/club.js).   node proves/pont.mjs
// Sense xarxa ni Google: el codi del pont s'executa amb un Apps Script simulat (doGet/doPost, ContentService,
// UrlFetchApp síncron) darrere d'un servidor que, com Google, respon el POST amb una redirecció 302.
// El servidor del club fals va en un altre procés (UrlFetchApp és síncron i bloqueja aquest).
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import http from 'node:http';
import vm from 'node:vm';

const req = createRequire(import.meta.url);
const X = req('../js/club.js');
const XP = req('../js/pont.js');
const G = req('../js/gestio.js');
let mal = 0;
const ok = (c, t) => { if (!c) { mal++; console.log('FALLA:', t); } else console.log('ok  ', t); };

const HOST = 'xoriguer-futbol-club.exemple.workers.dev', S = 'https://' + HOST;
const ALTRE = 'xoriguer-futbol-club.altre.workers.dev';
const GAS = 'https://script.google.com/macros/s/';
const BO = GAS + 'AKfyBo123/exec', DALTRE = GAS + 'AKfyAltre/exec', MORT = GAS + 'AKfyMort/exec';

// ---------------------------------------------------------------- el servidor del club fals (un altre procés)
const CLUB_JS = `
const http = require('http'); const vist = [];
const s = http.createServer((rq, res) => { let cos = ''; rq.on('data', d => cos += d); rq.on('end', () => {
  const js = (e, o) => { res.writeHead(e, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (rq.url === '/__vist') return js(200, vist);
  vist.push({ metode: rq.method, url: rq.url, auth: rq.headers.authorization || '', inici: rq.headers['x-inici'] || '', tipus: rq.headers['content-type'] || '', galeta: rq.headers.cookie || '', cos });
  if (rq.url === '/') return js(200, { app: 'xoriguer-futbol', versio: 7 });
  if (rq.url.startsWith('/sinc')) return js(200, { ok: true, des: new URL(rq.url, 'http://x').searchParams.get('des') });
  if (rq.url === '/sal') return js(401, { error: 'sessio' });
  js(200, { ok: true, avisos: [{ t: 'resposta' }], cos }); }); });
s.listen(0, '127.0.0.1', () => console.log(s.address().port));`;
const clubP = spawn(process.execPath, ['-e', CLUB_JS], { stdio: ['ignore', 'pipe', 'inherit'] });
const CLUB = 'http://127.0.0.1:' + await new Promise(ok => clubP.stdout.once('data', d => ok(String(d).trim())));
const vist = async () => (await (await fetch(CLUB + '/__vist')).json());

// ---------------------------------------------------------------- Apps Script simulat
const FETCHER = `let t='';process.stdin.on('data',d=>t+=d).on('end',async()=>{const{url,o}=JSON.parse(t);
  const h={...(o.headers||{})};if(o.contentType)h['Content-Type']=o.contentType;
  try{const r=await fetch(url,{method:(o.method||'get').toUpperCase(),headers:h,body:o.payload,redirect:'manual'});console.log(JSON.stringify({s:r.status,b:await r.text()}));}
  catch(e){console.log(JSON.stringify({err:String(e)}));}});`;
function appsScript(codi, servidor, fetchMal) {
  const UrlFetchApp = { fetch(url, o) {
    if (fetchMal) throw new Error('Address unavailable');
    const r = JSON.parse(spawnSync(process.execPath, ['-e', FETCHER], { input: JSON.stringify({ url: url.replace(/^https:\/\/[^/]+/, servidor), o }), encoding: 'utf8' }).stdout);
    if (r.err) throw new Error(r.err);
    return { getResponseCode: () => r.s, getContentText: () => r.b };
  } };
  const ContentService = { MimeType: { JSON: 'json' }, createTextOutput: t => ({ t, setMimeType() { return this; } }) };
  const memo = new Map();
  const CacheService = { getScriptCache: () => ({ get: k => memo.get(k) || null, put: (k, v) => memo.set(k, v) }) };
  const ctx = vm.createContext({ UrlFetchApp, ContentService, CacheService, JSON, String, Math, Date });
  vm.runInContext(codi, ctx);
  return { get: () => JSON.parse(ctx.doGet({}).t), post: cos => JSON.parse(ctx.doPost({ postData: { contents: cos } }).t), ctx };
}
// com Google: el POST respon 302 cap a una altra adreça (googleusercontent) on hi ha el resultat
async function serveix(gas) {
  const fets = new Map(); let n = 0;
  const s = http.createServer(async (rq, res) => {
    const cos = await new Promise(ok => { let b = ''; rq.on('data', d => b += d); rq.on('end', () => ok(b)); });
    const js = o => { res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }); res.end(JSON.stringify(o)); };
    if (rq.url.startsWith('/echo/')) { const o = fets.get(rq.url); fets.delete(rq.url); return o ? js(o) : (res.writeHead(404), res.end()); }
    if (rq.method === 'GET') return js(gas.get());
    const id = '/echo/' + (++n); fets.set(id, gas.post(cos));
    res.writeHead(302, { Location: 'http://127.0.0.1:' + s.address().port + id }); res.end();
  });
  await new Promise(r => s.listen(0, '127.0.0.1', r));
  return s;
}

const TK = 'Club abc1.' + 'x'.repeat(24), TF = 'Familia fam1.' + 'y'.repeat(24);
try {
  // -------------------------------------------------------------- el codi del pont
  const codi = XP.codi(S);
  ok(codi.includes("var SERVIDOR = 'https://" + HOST + "'") && /function doPost/.test(codi) && /function doGet/.test(codi), 'el codi porta l\'adreça del servidor del club');
  ok(!/PropertiesService|SpreadsheetApp|DriveApp|Logger|console\./.test(codi) && (codi.match(/CacheService/g) || []).length === 1, 'el codi no escriu registres ni desa res (només el comptador de peticions per minut)');
  let e = null; try { XP.codi('https://x"y.workers.dev'); } catch (x) { e = x; }
  ok(!!e, 'no genera codi amb una adreça estranya');
  ok(XP.net(BO + '?x=1#y') === BO && XP.net('http://a.b/exec') === '' && X.netPont(BO + '/') === BO, 'adreça del pont: https, sense consulta ni #');

  // -------------------------------------------------------------- el pont, sol (Apps Script simulat)
  const P = appsScript(codi, CLUB);
  let g = P.get();
  ok(g.pont === 'xoriguer-futbol' && g.host === HOST && g.v === XP.VERSIO && g.ok, 'doGet diu de quin servidor és el pont');
  const crida = (m, r, h, b) => P.post(JSON.stringify({ v: 1, m, r, h: h || {}, b: b === undefined ? null : b }));
  let j = crida('GET', '/sinc?des=7', { Authorization: TK, 'X-Inici': 'ii', Cookie: 'x=1' });
  let v = (await vist()).at(-1);
  ok(j.s === 200 && JSON.parse(j.b).des === '7' && v.url === '/sinc?des=7', 'reenvia la ruta i la consulta');
  ok(v.auth === TK && v.inici === 'ii' && !v.galeta, 'passa Authorization i X-Inici, i no res més');
  j = crida('POST', '/familia/resposta', { Authorization: TF }, '{"c":"rs:1"}');
  v = (await vist()).at(-1);
  ok(j.s === 200 && v.metode === 'POST' && v.cos === '{"c":"rs:1"}' && /application\/json/.test(v.tipus), 'reenvia el cos d\'un POST tal qual (application/json)');
  j = crida('POST', '/sal', {}, '{}');
  ok(j.s === 401 && JSON.parse(j.b).error === 'sessio', 'torna l\'estat i l\'error del servidor');
  j = crida('GET', '/fcf?r=' + encodeURIComponent('/competicio/futbol-7/alevi?grup=3'), { Authorization: TK });
  ok(j.s === 200, 'una consulta amb barres (FCF) passa');
  const abans = (await vist()).length;
  for (const [r, t] of [['https://exemple.com/x', 'una adreça sencera'], ['@exemple.com/x', 'una @'], ['/a//b', 'camins amb //'], ['/x y', 'espais'], ['/A', 'majúscules al camí'], ['', 'buida']]) {
    j = crida('GET', r); ok(j.error === 'ruta', 'no reenvia ' + t);
  }
  ok(crida('PUT', '/sinc').error === 'metode', 'només GET i POST');
  ok(crida('GET', '/sinc').error === 'sense-sessio' && crida('GET', '/sinc', { Authorization: 'Club x' }).error === 'sense-sessio', 'sense sessió del club, només les rutes públiques (no fa de relleu per a ningú)');
  ok(P.post('no és json').error === 'peticio', 'una petició mal feta');
  ok(crida('POST', '/sinc', { Authorization: TK }, 'x'.repeat(10 * 1024 * 1024 + 1)).error === 'massa-gran', 'un cos massa gran no passa');
  ok((await vist()).length === abans, 'cap d\'aquestes no ha arribat al servidor');
  ok(!crida('POST', '/sal', {}, '{}').error, 'les rutes públiques (entrar) passen sense sessió');
  const PM = appsScript(codi, CLUB, true);
  ok(PM.post(JSON.stringify({ v: 1, m: 'GET', r: '/sinc', h: { Authorization: TK } })).error === 'pont-xarxa', 'si el servidor no respon: pont-xarxa');

  // -------------------------------------------------------------- l'app, amb els ponts com a Google (302)
  const sBo = await serveix(P), sAltre = await serveix(appsScript(XP.codi('https://' + ALTRE), CLUB)), sMort = await serveix(PM);
  const local = s => 'http://127.0.0.1:' + s.address().port + '/exec';
  const fetchReal = globalThis.fetch;
  let bloqueig = 'no', directes = 0, perPont = 0;
  globalThis.fetch = (u, ini = {}) => {
    const url = String(u);
    if (url.startsWith(S)) {
      directes++;
      if (bloqueig === 'talla') return Promise.reject(new TypeError('Failed to fetch'));
      if (bloqueig === 'penja') return new Promise((_, ko) => ini.signal && ini.signal.addEventListener('abort', () => ko(new DOMException('abort', 'AbortError'))));
      return fetchReal(CLUB + url.slice(S.length), ini);
    }
    if (url === BO) { perPont++; return fetchReal(local(sBo), ini); }
    if (url === DALTRE) return fetchReal(local(sAltre), ini);
    if (url === MORT) return fetchReal(local(sMort), ini);
    if (url.startsWith(GAS)) return Promise.reject(new TypeError('Failed to fetch'));
    return fetchReal(u, ini);
  };
  X.PONT.ESPERA_GET = 300; X.PONT.ESPERA_POST = 300;

  ok(!X.pontDe(S), 'sense pont de partida');
  bloqueig = 'talla';
  e = null; try { await X.bustia(S, 'bustia:' + 'a'.repeat(40)); } catch (x) { e = x; }
  ok(e && e.codi === 'xarxa' && perPont === 0, 'sense pont, un bloqueig és error de xarxa (com abans)');
  X.posaPont(S, 'http://pont.insegur'); ok(!X.pontDe(S), 'un pont que no és https no s\'accepta');
  X.posaPont('https://' + ALTRE, DALTRE + '?a=1');
  ok(X.pontDe('https://' + ALTRE) === DALTRE && !X.pontDe(S), 'cada servidor té el seu pont');
  X.posaPont('https://' + ALTRE, ''); ok(!X.pontDe('https://' + ALTRE), 'treure el pont');
  X.posaPont(S, BO);

  bloqueig = 'no'; directes = 0; perPont = 0;
  await X.info(S);
  ok(directes === 1 && perPont === 0 && !X.estatPont(S), 'sense bloqueig va directe al servidor');

  bloqueig = 'talla'; directes = 0; perPont = 0;
  const r = await X.bustia(S, 'bustia:' + 'b'.repeat(40));
  ok(Array.isArray(r) && r.length === 1 && directes === 1 && perPont === 1 && X.estatPont(S), 'connexió tallada: ho torna a provar pel pont (i la resposta arriba desembolicada)');
  ok((await vist()).at(-1).url.startsWith('/push/bustia?t=' + 'b'.repeat(40)), 'la petició arriba al servidor del club a través del pont');

  directes = 0; perPont = 0;
  await X.bustia(S, 'bustia:' + 'c'.repeat(40));
  ok(directes === 0 && perPont === 1, 'mentre dura, va directament pel pont (sense esperar)');

  e = null; try { await X.entra(S, 'algu', 'una-contrasenya-falsa'); } catch (x) { e = x; }
  ok(e && e.estat && e.estat !== 200, 'un error del servidor pel pont arriba com a error (estat ' + (e && e.estat) + ')');

  X.posaPont(S, ''); X.posaPont(S, BO);   // torna a començar
  bloqueig = 'penja'; directes = 0; perPont = 0;
  const t0 = Date.now();
  await X.bustia(S, 'bustia:' + 'd'.repeat(40));
  ok(directes === 1 && perPont === 1 && Date.now() - t0 < 5000, 'servidor que no respon: espera i passa pel pont');

  bloqueig = 'talla';
  await X.respon({ url: S, sessio: 'fam1.' + 'y'.repeat(24), equip: 'eqa1', jugador: 'j1', k: 'x', rs: {} }, 'ev1', null);
  v = (await vist()).at(-1);
  ok(v.metode === 'POST' && v.url === '/familia/resposta' && v.auth === 'Familia fam1.' + 'y'.repeat(24) && JSON.parse(v.cos).c === 'rs:eqa1:j1:ev1', 'una resposta de família passa pel pont amb la seva sessió');

  bloqueig = 'no';
  let p = await X.provaPont(S, BO).catch(x => x);
  ok(p && p.versio === XP.VERSIO, 'provaPont: el pont d\'aquest club funciona');
  p = await X.provaPont(S, DALTRE).catch(x => x);
  ok(p && p.codi === 'pont-altre', 'provaPont: el pont d\'un altre club no s\'accepta');
  p = await X.provaPont(S, GAS + 'NoHiEs/exec').catch(x => x);
  ok(p && p.codi === 'pont-xarxa', 'provaPont: una adreça que no respon -> pont-xarxa');
  p = await X.provaPont(S, MORT).catch(x => x);
  ok(p && p.codi === 'pont-servidor', 'provaPont: un pont que no arriba al servidor no s\'accepta (' + p.codi + ')');
  // un pont.php en un allotjament amb Cloudflare al davant (el GET diu cf: true)
  const WEB = 'https://web.club.exemple/pont.php';
  const fetchAra = globalThis.fetch;
  globalThis.fetch = (u, ini = {}) => String(u) !== WEB ? fetchAra(u, ini) : Promise.resolve(new Response(JSON.stringify(
    (ini.method || 'GET') === 'POST' ? { pont: 'xoriguer-futbol', host: HOST, v: XP.VERSIO, s: 200, b: '{}' } : { pont: 'xoriguer-futbol', host: HOST, v: XP.VERSIO, ok: true, cf: true }), { status: 200 }));
  p = await X.provaPont(S, WEB).catch(x => x);
  ok(p && p.codi === 'pont-cloudflare', 'provaPont: un pont.php amb Cloudflare al davant no s\'accepta');
  globalThis.fetch = fetchAra;

  X.posaPont(S, MORT);
  bloqueig = 'talla';
  e = null; try { await X.bustia(S, 'bustia:' + 'f'.repeat(40)); } catch (x) { e = x; }
  ok(e && e.codi === 'xarxa' && !X.estatPont(S), 'si el pont tampoc no hi arriba, error de xarxa');
  X.posaPont(S, '');
  globalThis.fetch = fetchReal;
  sBo.close(); sAltre.close(); sMort.close();

  // -------------------------------------------------------------- l'enllaç de la família i la seva vista porten el pont
  const acc = { sessio: 'f1.t1', k: 'abc+/=' };
  const F = X.llegeixEnllacFamilia(X.enllacFamilia('https://xoriguer.dev/xoriguer-futbol/', S, acc, BO).split('#')[1]);
  ok(F.url === S && F.pont === BO && F.sessio === 'f1.t1', 'l\'enllaç de família porta el pont');
  const F2 = X.llegeixEnllacFamilia(X.enllacFamilia('https://xoriguer.dev/xoriguer-futbol/', S, acc).split('#')[1]);
  ok(F2.url === S && !('pont' in F2), 'sense pont, l\'enllaç és com abans');
  const F3 = X.llegeixEnllacFamilia('#fam=' + encodeURIComponent(S) + '&f=a.b&k=xx&p=' + encodeURIComponent('javascript:alert(1)'));
  ok(F3 && !F3.pont, 'un pont que no és https a l\'enllaç no s\'accepta');
  const t = { id: 'eqa1', equip: { categoria: 'Aleví A' }, jugadors: [{ id: 'j1', nom: 'Biel' }], events: [], quotes: [] };
  const amb = G.vistaFamilia({ nom: 'C.E. Exemple', pont: BO }, t, t.jugadors[0], '2026-12-11', {});
  const sense = G.vistaFamilia({ nom: 'C.E. Exemple' }, t, t.jugadors[0], '2026-12-11', {});
  ok(amb.club.pont === BO && !('pont' in sense.club), 'la vista de la família porta el pont del club');
} catch (e) { mal++; console.log('FALLA:', e.stack || e.message); }
clubP.kill();
console.log(mal ? `\n${mal} proves han fallat` : '\nTot correcte');
process.exit(mal ? 1 : 0);
