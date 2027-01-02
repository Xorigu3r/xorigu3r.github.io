// Xoriguer Futbol · servidor del club (Cloudflare Worker + base de dades D1).
// Cada club el té al SEU compte de Cloudflare: l'app el crea sola (o es pot enganxar a mà).
// Només guarda dades xifrades a l'app (AES-GCM 256): aquí no es pot llegir cap nom, telèfon ni foto.
// El que sí sap: qui és cada usuari (nom i rol), a quins equips pot entrar (els identificadors) i quan s'ha canviat cada cosa.
// Així pot fer complir els permisos: un entrenador no rep ni pot tocar les dades dels altres equips.
// Versió 2: accés de famílies (un enllaç per jugador: només la seva fitxa per a famílies i les respostes a les convocatòries),
// inscripcions en línia (xifrades amb la clau pública de la campanya: aquí no es poden llegir), avisos al mòbil (Web Push),
// còpies de seguretat automàtiques (de les files ja xifrades) i el calendari de la FCF (només fcf.cat/api/competition).
// Versió 3: el club i els equips de la FCF (les dades públiques de fcf.cat: equips, cos tècnic, equipacions), la classificació
// i els golejadors; les confirmacions de lectura de les famílies no avisen els entrenadors.
// Versió 4: autoritzacions signades (la resposta de la família pot portar la firma: fins a 80 KB xifrats), bústia d'avisos per a
// l'app d'Android i la de Windows (no tenen Web Push: l'aparell hi va a buscar els avisos amb un testimoni secret) i campanyes
// amb places (campus i torneigs: el servidor compta les inscripcions de cada opció i diu quan s'ha d'anar a la llista d'espera).
// Versió 5: recordatoris programats. L'app (que sí pot llegir les dades) calcula què cal recordar i quan (convocatòries sense
// resposta, autoritzacions per signar, quotes, revisions mèdiques, el resum del dilluns) i el servidor els envia a l'hora,
// amb el cron cada mitja hora o amb la primera petició que arribi. Abans d'enviar el recordatori d'una convocatòria, el servidor
// mira quines famílies encara no han respost (només si existeix la fila de la resposta: no la pot llegir).
const VERSIO = 7;   // 7 (2.18.0): seguretat (àmbit de cada clau, intents d'entrada, límits de famílies i inscripcions)
const ESQUEMA = [
  `CREATE TABLE IF NOT EXISTS usuaris (id TEXT PRIMARY KEY, login TEXT UNIQUE NOT NULL, nom TEXT NOT NULL DEFAULT '', rol TEXT NOT NULL,
     ambits TEXT NOT NULL DEFAULT '[]', sal TEXT NOT NULL, verif TEXT NOT NULL, entrada TEXT NOT NULL, testimoni TEXT NOT NULL,
     actiu INTEGER NOT NULL DEFAULT 1, intents INTEGER NOT NULL DEFAULT 0, bloqueig INTEGER NOT NULL DEFAULT 0, darrer INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS dades (clau TEXT PRIMARY KEY, ambit TEXT NOT NULL, seq INTEGER NOT NULL, dada TEXT)`,
  `CREATE INDEX IF NOT EXISTS dades_seq ON dades(seq)`,
  `CREATE TABLE IF NOT EXISTS claus (nom TEXT PRIMARY KEY, usuari TEXT, dada TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS historial (id INTEGER PRIMARY KEY AUTOINCREMENT, seq INTEGER NOT NULL, quan INTEGER NOT NULL, usuari TEXT NOT NULL,
     ambit TEXT NOT NULL, clau TEXT NOT NULL, descr TEXT)`,
  `CREATE TABLE IF NOT EXISTS comptador (k INTEGER PRIMARY KEY, n INTEGER NOT NULL)`,
  `INSERT OR IGNORE INTO comptador (k, n) VALUES (1, 0)`,
];
// versió 2 (també als servidors que ja funcionaven: es fa sol la primera vegada)
const MIGRA = [
  `CREATE TABLE IF NOT EXISTS families (id TEXT PRIMARY KEY, equip TEXT NOT NULL, jugador TEXT NOT NULL, testimoni TEXT NOT NULL,
     nom TEXT NOT NULL DEFAULT '', creat INTEGER NOT NULL, darrer INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS families_equip ON families(equip)`,
  `CREATE TABLE IF NOT EXISTS campanyes (id TEXT PRIMARY KEY, obert INTEGER NOT NULL DEFAULT 1, creat INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS inscripcions (id INTEGER PRIMARY KEY AUTOINCREMENT, campanya TEXT NOT NULL, quan INTEGER NOT NULL, dada TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS limits (k TEXT PRIMARY KEY, n INTEGER NOT NULL, fins INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS subscripcions (endpoint TEXT PRIMARY KEY, qui TEXT NOT NULL, ambit TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, creat INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS config (k TEXT PRIMARY KEY, v TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS copies (id INTEGER NOT NULL, part INTEGER NOT NULL, dada TEXT NOT NULL, PRIMARY KEY (id, part))`,
  // versió 4
  `CREATE TABLE IF NOT EXISTS bustia (id INTEGER PRIMARY KEY AUTOINCREMENT, endpoint TEXT NOT NULL, quan INTEGER NOT NULL, dada TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS bustia_endpoint ON bustia(endpoint)`,
  `CREATE TABLE IF NOT EXISTS campinfo (id TEXT PRIMARY KEY, info TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS places (campanya TEXT NOT NULL, opcio TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (campanya, opcio))`,
  // versió 5
  `CREATE TABLE IF NOT EXISTS preferencies (qui TEXT PRIMARY KEY, dada TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS recordatoris (id TEXT PRIMARY KEY, grup TEXT NOT NULL, quan INTEGER NOT NULL, dada TEXT NOT NULL, enviat INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS recordatoris_quan ON recordatoris(enviat, quan)`,
];
const ROLS = ['admin', 'junta', 'entrenador'];
// «f:<equip>:<jugador>»: el que veu la família d'un jugador (la fitxa per a famílies i les seves respostes)
const RE_AMBIT = /^(club|bib|e:[a-z0-9]{4,24}|f:[a-z0-9]{4,24}:[a-z0-9]{4,24})$/;
const RE_ID = /^[a-z0-9]{4,24}$/;
const RE_OPC = /^[a-z0-9]{1,24}$/;
const RE_BUSTIA = /^bustia:[A-Za-z0-9_-]{32,64}$/;
const RE_REC = /^[a-z0-9]{2,40}$/;
const A_REC = ['families', 'equip', 'junta'];
const PAGINA = 150;
const COPIES = 10;            // còpies de seguretat que es guarden (una al dia com a molt)
const TROS = 1500000;         // una fila de D1 no pot passar de 2 MB

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Inici',
  'Access-Control-Max-Age': '86400',
};
const resposta = (cos, estat = 200) => new Response(JSON.stringify(cos), { status: estat, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...CORS } });
class Err extends Error { constructor(estat, codi) { super(codi); this.estat = estat; this.codi = codi; } }
const falla = (estat, codi) => { throw new Err(estat, codi); };

async function sha(text) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
const tot = u => u.rol === 'admin' || u.rol === 'junta';
const equipsDe = u => JSON.parse(u.ambits || '[]');
const ambitsDe = u => (tot(u) ? null : ['club', 'bib', ...equipsDe(u).map(a => 'e:' + a)]);
// l'entrenador també veu les respostes de les famílies dels seus equips («f:<equip>:...»)
const pot = (u, ambit) => tot(u) || (ambit.startsWith('f:') ? equipsDe(u).includes(ambit.split(':')[1]) : ambitsDe(u).includes(ambit));
// l'àmbit que toca a cada clau (el mateix que ambitDe de js/club.js): una clau no pot anar a cap altre àmbit
const DEL_CLUB = ['club', 'in', 'qd', 'eqc', 'tr', 'pt'];
const ambitDe = c => { const [t, a, b] = c.split(':'); return DEL_CLUB.includes(t) ? 'club' : (t === 'ex' || t === 'ss') ? 'bib' : (t === 'fm' || t === 'rs') ? `f:${a}:${b}` : 'e:' + a; };
const potEscriure = (u, ambit) => (ambit === 'club' ? tot(u) : pot(u, ambit));
// filtre SQL dels àmbits que pot llegir (buit: tots)
function filtreAmbits(u) {
  const am = ambitsDe(u);
  if (!am) return { sql: '', p: [] };
  const eq = equipsDe(u);
  return { sql: ` AND (ambit IN (${am.map(() => '?').join(',')})${eq.map(() => ' OR ambit LIKE ?').join('')})`, p: [...am, ...eq.map(e => 'f:' + e + ':%')] };
}
const txt = (v, max) => typeof v === 'string' && v.length <= max;
const b64u = b => { const x = b instanceof Uint8Array ? b : new Uint8Array(b); let s = ''; for (let i = 0; i < x.length; i += 0x8000) s += String.fromCharCode.apply(null, x.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const deB64u = t => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((t.length + 3) % 4)); return Uint8Array.from(s, c => c.charCodeAt(0)); };
const uneix = (...l) => { const o = new Uint8Array(l.reduce((a, x) => a + x.length, 0)); let i = 0; for (const x of l) { o.set(x, i); i += x.length; } return o; };
const enc = new TextEncoder();
// massa intents des d'una mateixa adreça (inscripcions públiques): n per hora
// compara dos textos sense que el temps digui on difereixen
function igual(a, b) { a = String(a); b = String(b); let d = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0; }
async function limit(env, req, nom, n) {
  const k = nom + ':' + (await sha(req.headers.get('CF-Connecting-IP') || 'local')).slice(0, 20), ara = Date.now();
  const r = await env.DB.prepare('SELECT n, fins FROM limits WHERE k = ?').bind(k).first();
  if (r && r.fins > ara && r.n >= n) falla(429, 'massa-intents');
  if (!r || r.fins <= ara) await env.DB.prepare('INSERT INTO limits (k, n, fins) VALUES (?, 1, ?) ON CONFLICT(k) DO UPDATE SET n = 1, fins = excluded.fins').bind(k, ara + 3600000).run();
  else await env.DB.prepare('UPDATE limits SET n = n + 1 WHERE k = ?').bind(k).run();
}

async function usuari(env, req) {
  const m = (req.headers.get('Authorization') || '').match(/^Club ([a-z0-9]+)\.([A-Za-z0-9_-]{20,})$/);
  if (!m) falla(401, 'sense-sessio');
  const u = await env.DB.prepare('SELECT * FROM usuaris WHERE id = ?').bind(m[1]).first();
  if (!u || u.testimoni !== await sha(m[2])) falla(401, 'sessio-caducada');
  if (!u.actiu) falla(403, 'usuari-desactivat');
  const ara = Date.now();
  if (u.darrer < ara - 10 * 60000) await env.DB.prepare('UPDATE usuaris SET darrer = ? WHERE id = ?').bind(ara, u.id).run();
  return u;
}
const jo = u => ({ id: u.id, login: u.login, nom: u.nom, rol: u.rol, ambits: JSON.parse(u.ambits || '[]') });
const publica = u => ({ ...jo(u), actiu: !!u.actiu, darrer: u.darrer });

async function llegeix(req) {
  if (+(req.headers.get('Content-Length') || 0) > 30e6) falla(413, 'massa-gran');
  // sense Content-Length (enviat a trossos) també es compta el que arriba
  const t = await req.text();
  if (t.length > 30e6) falla(413, 'massa-gran');
  try { return JSON.parse(t); } catch (e) { return falla(400, 'json'); }
}

function validaUsuari(d, nou) {
  if (!d || !RE_ID.test(d.id || '')) falla(400, 'id');
  if (!txt(d.login, 40) || !/^[a-z0-9._-]{2,40}$/.test(d.login)) falla(400, 'login');
  if (!ROLS.includes(d.rol)) falla(400, 'rol');
  if (d.nom !== undefined && !txt(d.nom, 60)) falla(400, 'nom');
  if (!Array.isArray(d.ambits) || d.ambits.some(a => !RE_ID.test(a))) falla(400, 'ambits');
  if (nou || d.verif) for (const k of ['sal', 'verif', 'entrada', 'testimoni']) if (!txt(d[k], 4000) || !d[k]) falla(400, k);
}
function validaClaus(l) {
  if (!Array.isArray(l) || l.length > 500) falla(400, 'claus');
  for (const k of l) if (!txt(k.n, 80) || !txt(k.d, 4000) || (k.u !== null && k.u !== undefined && !RE_ID.test(k.u))) falla(400, 'clau');
}
const posaClaus = (env, l) => l.map(k => env.DB.prepare('INSERT INTO claus (nom, usuari, dada) VALUES (?, ?, ?) ON CONFLICT(nom) DO UPDATE SET usuari = excluded.usuari, dada = excluded.dada')
  .bind(k.n, k.u || null, k.d));

// ---------------------------------------------------------------- famílies
// Cada família entra amb un enllaç (identificador i testimoni): no té usuari ni contrasenya. Només llegeix l'àmbit
// «f:<equip>:<jugador>» (xifrat amb una clau que va dins l'enllaç, no aquí) i només hi escriu les seves respostes.
async function familia(env, req) {
  const m = (req.headers.get('Authorization') || '').match(/^Familia ([a-z0-9]+)\.([A-Za-z0-9_-]{20,})$/);
  if (!m) falla(401, 'sense-sessio');
  const f = await env.DB.prepare('SELECT * FROM families WHERE id = ?').bind(m[1]).first();
  if (!f || f.testimoni !== await sha(m[2])) falla(401, 'acces-retirat');
  const ara = Date.now();
  if (f.darrer < ara - 10 * 60000) await env.DB.prepare('UPDATE families SET darrer = ? WHERE id = ?').bind(ara, f.id).run();
  return { ...f, ambit: 'f:' + f.equip + ':' + f.jugador };
}
// desa files amb el seu número de seqüència (com POST /sinc, per a una sola fila)
async function desaFila(env, clau, ambit, dada) {
  const res = await env.DB.batch([
    env.DB.prepare('UPDATE comptador SET n = n + 1 WHERE k = 1'),
    env.DB.prepare(`INSERT INTO dades (clau, ambit, seq, dada) VALUES (?, ?, (SELECT n FROM comptador WHERE k = 1), ?)
      ON CONFLICT(clau) DO UPDATE SET seq = excluded.seq, dada = excluded.dada WHERE dades.ambit = excluded.ambit`).bind(clau, ambit, dada),
    env.DB.prepare('SELECT n FROM comptador WHERE k = 1'),
  ]);
  return res[2].results[0].n;
}

// ---------------------------------------------------------------- avisos al mòbil (Web Push: RFC 8291 i 8292)
// La clau VAPID del servidor es fa la primera vegada i es queda a la base de dades del club.
async function clauVapid(env) {
  const r = await env.DB.prepare("SELECT v FROM config WHERE k = 'vapid'").first();
  if (r) return JSON.parse(r.v);
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const v = { priv: await crypto.subtle.exportKey('jwk', k.privateKey), pub: b64u(await crypto.subtle.exportKey('raw', k.publicKey)) };
  await env.DB.prepare("INSERT OR IGNORE INTO config (k, v) VALUES ('vapid', ?)").bind(JSON.stringify(v)).run();
  return JSON.parse((await env.DB.prepare("SELECT v FROM config WHERE k = 'vapid'").first()).v);
}
async function hkdf(sal, ikm, info, n) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, k, n * 8));
}
// el missatge xifrat per a una subscripció (aes128gcm): només el pot llegir aquell aparell
async function xifraPush(sub, text) {
  const ua = deB64u(sub.p256dh), auth = deB64u(sub.auth);
  const par = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const as = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey));
  const uaK = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaK }, par.privateKey, 256));
  const ikm = await hkdf(auth, secret, uneix(enc.encode('WebPush: info\0'), ua, as), 32);
  const sal = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(sal, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(sal, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, k, uneix(enc.encode(text), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]);
  return uneix(sal, rs, new Uint8Array([as.length]), as, c);
}
async function jwtVapid(env, desti) {
  const v = await clauVapid(env);
  const k = await crypto.subtle.importKey('jwk', v.priv, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const cap = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const cos = b64u(enc.encode(JSON.stringify({ aud: new URL(desti).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'https://xoriguer.dev' })));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, enc.encode(cap + '.' + cos));
  return { jwt: cap + '.' + cos + '.' + b64u(sig), pub: v.pub };
}
// només els serveis d'avisos dels navegadors (i, a les proves, el que digui PUSH_PROVA)
function destiValid(env, u) {
  let x;
  try { x = new URL(u); } catch (e) { return false; }
  if (env.PUSH_PROVA && u.startsWith(env.PUSH_PROVA)) return true;
  return x.protocol === 'https:' && /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com)$/.test(x.hostname);
}
async function enviaPush(env, subs, missatge) {
  let enviats = 0, fallits = 0;
  const morts = [];
  // l'app d'Android i la de Windows: a la bústia (s'hi van a buscar; el que fa més de 14 dies es llença)
  const bus = subs.filter(s => RE_BUSTIA.test(s.endpoint));
  subs = subs.filter(s => !RE_BUSTIA.test(s.endpoint));
  if (bus.length) {
    const ara = Date.now(), text = JSON.stringify(missatge);
    await env.DB.batch([env.DB.prepare('DELETE FROM bustia WHERE quan < ?').bind(ara - 14 * 86400000),
      ...bus.map(s => env.DB.prepare('INSERT INTO bustia (endpoint, quan, dada) VALUES (?, ?, ?)').bind(s.endpoint, ara, text))]);
    enviats += bus.length;
  }
  await Promise.all(subs.map(async s => {
    try {
      const { jwt, pub } = await jwtVapid(env, s.endpoint);
      const r = await fetch(s.endpoint, { method: 'POST', body: await xifraPush(s, JSON.stringify(missatge)),
        headers: { Authorization: `vapid t=${jwt}, k=${pub}`, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'normal' } });
      if (r.status === 404 || r.status === 410) morts.push(s.endpoint);
      if (r.ok) enviats++; else fallits++;
    } catch (e) { fallits++; }
  }));
  if (morts.length) await env.DB.batch(morts.map(e => env.DB.prepare('DELETE FROM subscripcions WHERE endpoint = ?').bind(e)));
  return { enviats, fallits };
}
function validaSub(env, d) {
  if (d && typeof d.endpoint === 'string' && RE_BUSTIA.test(d.endpoint)) { d.p256dh = ''; d.auth = ''; return; }
  if (!d || !txt(d.endpoint, 1000) || !destiValid(env, d.endpoint) || !txt(d.p256dh, 200) || !txt(d.auth, 100) || deB64u(d.p256dh).length !== 65) falla(400, 'subscripcio');
}
const desaSub = (env, d, qui, ambit) => env.DB.prepare(`INSERT INTO subscripcions (endpoint, qui, ambit, p256dh, auth, creat) VALUES (?, ?, ?, ?, ?, ?)
  ON CONFLICT(endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth WHERE subscripcions.qui = excluded.qui`).bind(d.endpoint, qui, ambit, d.p256dh, d.auth, Date.now()).run();

// ---------------------------------------------------------------- recordatoris programats (versió 5)
// rec = {id, quan, a: 'families' | 'equip' | 'junta', titol, text, p?, jugadors?, cond?: 'sense-resposta'}
// 2.18: el text de l'avís pot anar xifrat (x) amb la clau d'avisos (k) de l'equip o del club; el servidor no el pot llegir
const RE_XAV = /^a\.[A-Za-z0-9+/=]{16}\.[A-Za-z0-9+/=]{20,3000}$/, RE_KAV = /^av:(club|[a-z0-9]{4,24})$/;
const xifratAvis = x => (x.x == null && x.k == null) || (RE_XAV.test(x.x || '') && RE_KAV.test(x.k || ''));
function validaRec(x, grup, ara) {
  if (!x || !RE_REC.test(x.id || '') || !Number.isInteger(x.quan) || x.quan < ara - 86400000 || x.quan > ara + 90 * 86400000) falla(400, 'recordatori');
  if (!A_REC.includes(x.a) || (x.a === 'junta') !== (grup === 'club') || (x.a !== 'junta' && grup === 'club')) falla(400, 'recordatori-a');
  if (!txt(x.titol, 80) || !x.titol || !txt(x.text, 240) || !(x.p == null || RE_ID.test(x.p))) falla(400, 'recordatori-text');
  if (!(x.jugadors == null || (Array.isArray(x.jugadors) && x.jugadors.length <= 300 && x.jugadors.every(j => RE_ID.test(j))))) falla(400, 'recordatori-jugadors');
  if (!(x.cond == null || (x.cond === 'sense-resposta' && x.p && x.a === 'families'))) falla(400, 'recordatori-cond');
  if (!(x.tipus == null || TIPUS_AV.includes(x.tipus))) falla(400, 'recordatori-tipus');
  if (!xifratAvis(x)) falla(400, 'recordatori-xifrat');
  return { a: x.a, titol: x.titol, text: x.text, p: x.p || null, jugadors: x.jugadors || null, cond: x.cond || null, tipus: x.tipus || null, x: x.x || null, k: x.k || null };
}
// versió 6: cada família tria quins avisos no vol rebre (convocatòries, recordatoris, comunicats, canvis, gols en directe, quotes)
const TIPUS_AV = ['convocatoria', 'recordatori', 'comunicat', 'canvi', 'directe', 'quotes'];
async function filtraPref(env, subs, tipus) {
  if (!TIPUS_AV.includes(tipus) || !subs.length) return subs;
  const qui = [...new Set(subs.map(s => s.qui))];
  const no = new Set();
  for (let i = 0; i < qui.length; i += 90) {
    const t = qui.slice(i, i + 90);
    const r = await env.DB.prepare(`SELECT qui, dada FROM preferencies WHERE qui IN (${t.map(() => '?').join(',')})`).bind(...t).all();
    for (const x of r.results) { try { if (JSON.parse(x.dada).includes(tipus)) no.add(x.qui); } catch (e) { /* res */ } }
  }
  return subs.filter(s => !no.has(s.qui));
}
const subsUsuaris = (env, on, ...p) => env.DB.prepare(`SELECT s.* FROM subscripcions s JOIN usuaris u ON s.qui = 'u:' || u.id WHERE u.actiu = 1 AND ${on}`).bind(...p).all().then(r => r.results);
async function enviaRecordatori(env, grup, r) {
  if (r.a === 'junta') return enviaPush(env, await subsUsuaris(env, "u.rol IN ('admin', 'junta')"), { t: 'avis', v: 'club', titol: r.titol, text: r.text, x: r.x || null, k: r.k || null });
  if (r.a === 'equip') return enviaPush(env, await subsUsuaris(env, "u.rol = 'entrenador' AND u.ambits LIKE ?", '%"' + grup + '"%'), { t: 'avis', v: 'club', e: grup, titol: r.titol, text: r.text, x: r.x || null, k: r.k || null });
  let subs = (await env.DB.prepare('SELECT * FROM subscripcions WHERE ambit LIKE ?').bind('f:' + grup + ':%').all()).results;
  let jug = r.jugadors ? new Set(r.jugadors) : null;
  if (r.cond === 'sense-resposta') {
    const tots = [...new Set(subs.map(s => s.ambit.split(':')[2]))].filter(j => !jug || jug.has(j));
    const fet = new Set();
    for (let i = 0; i < tots.length; i += 90) {
      const t = tots.slice(i, i + 90);
      const q = await env.DB.prepare(`SELECT clau FROM dades WHERE dada IS NOT NULL AND clau IN (${t.map(() => '?').join(',')})`).bind(...t.map(j => 'rs:' + grup + ':' + j + ':' + r.p)).all();
      for (const x of q.results) fet.add(x.clau.split(':')[2]);
    }
    jug = new Set(tots.filter(j => !fet.has(j)));
  }
  if (jug) subs = subs.filter(s => jug.has(s.ambit.split(':')[2]));
  subs = await filtraPref(env, subs, r.tipus || 'recordatori');
  if (!subs.length) return { enviats: 0 };
  return enviaPush(env, subs, { t: 'avis', e: grup, titol: r.titol, text: r.text, p: r.p, x: r.x || null, k: r.k || null });
}
// els que toquen (com a molt cada 5 minuts si ve d'una petició; sempre, si ve del cron)
async function enviaRecordatoris(env, cron) {
  try {
    const ara = Date.now();
    if (!cron) {
      const c = await env.DB.prepare("SELECT v FROM config WHERE k = 'recs'").first();
      if (c && +c.v > ara - 5 * 60000) return 0;
    }
    await env.DB.prepare("INSERT INTO config (k, v) VALUES ('recs', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(String(ara)).run();
    const l = (await env.DB.prepare('SELECT id, grup, quan, dada FROM recordatoris WHERE enviat = 0 AND quan <= ? ORDER BY quan LIMIT 40').bind(ara).all()).results;
    if (!l.length) return 0;
    // primer es marquen (dues peticions alhora no els envien dos cops)
    await env.DB.batch(l.map(x => env.DB.prepare('UPDATE recordatoris SET enviat = ? WHERE id = ? AND enviat = 0').bind(ara, x.id)));
    let n = 0;
    for (const x of l) {
      // un recordatori que fa més de dos dies que tocava (ningú no ha obert l'app ni hi ha cron) ja no serveix
      if (x.quan < ara - 2 * 86400000) continue;
      try { n += (await enviaRecordatori(env, x.grup, JSON.parse(x.dada))).enviats || 0; } catch (e) { /* el següent */ }
    }
    await env.DB.prepare('DELETE FROM recordatoris WHERE enviat > 0 AND enviat < ?').bind(ara - 60 * 86400000).run();
    return n;
  } catch (e) { return 0; }
}

// ---------------------------------------------------------------- còpies de seguretat
// Les files ja van xifrades: la còpia també. Una al dia com a molt (la fa la primera petició del dia, o el cron si n'hi ha).
async function fesCopia(env) {
  const ara = Date.now();
  const taules = {};
  for (const t of ['dades', 'claus', 'usuaris', 'families']) taules[t] = (await env.DB.prepare(`SELECT * FROM ${t}`).all()).results;
  const text = JSON.stringify({ app: 'xoriguer-futbol-club', versio: VERSIO, quan: ara, taules });
  const st = [];
  for (let i = 0, p = 0; i < text.length; i += TROS, p++) st.push(env.DB.prepare('INSERT INTO copies (id, part, dada) VALUES (?, ?, ?)').bind(ara, p, text.slice(i, i + TROS)));
  st.push(env.DB.prepare(`DELETE FROM copies WHERE id NOT IN (SELECT DISTINCT id FROM copies ORDER BY id DESC LIMIT ${COPIES})`));
  st.push(env.DB.prepare("INSERT INTO config (k, v) VALUES ('copia', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(String(ara)));
  await env.DB.batch(st);
  return ara;
}
async function copiaSiCal(env) {
  try {
    if (!(await env.DB.prepare('SELECT id FROM usuaris LIMIT 1').first())) return;
    const r = await env.DB.prepare("SELECT v FROM config WHERE k = 'copia'").first();
    if (r && +r.v > Date.now() - 20 * 3600000) return;
    // primer es marca (dues peticions alhora no en fan dues)
    await env.DB.prepare("INSERT INTO config (k, v) VALUES ('copia', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(String(Date.now())).run();
    await fesCopia(env);
  } catch (e) { /* ja es farà */ }
}
async function llegeixCopia(env, id) {
  const r = await env.DB.prepare('SELECT dada FROM copies WHERE id = ? ORDER BY part').bind(id).all();
  if (!r.results.length) falla(404, 'sense-copia');
  return r.results.map(x => x.dada).join('');
}
// tornar a una còpia: les dades del club tornen a ser les de la còpia (amb números nous, perquè tots els aparells les
// tornin a baixar; el que no hi era queda esborrat). Usuaris i claus: només s'afegeixen els que falten.
async function restaura(env, c) {
  if (!c || c.app !== 'xoriguer-futbol-club' || !c.taules || !Array.isArray(c.taules.dades)) falla(400, 'copia');
  const n0 = (await env.DB.prepare('SELECT n FROM comptador WHERE k = 1').first()).n;
  const max = (await env.DB.prepare('SELECT COALESCE(MAX(rowid), 0) AS m FROM dades').first()).m;
  const st = [env.DB.prepare('UPDATE dades SET dada = NULL, seq = ? + rowid').bind(n0)];
  let base = n0 + max + 1;
  const trossos = (l, f) => { const o = []; let t = [], mida = 0; for (const x of l) { const s = JSON.stringify(f(x)).length; if (t.length && mida + s > TROS) { o.push(t); t = []; mida = 0; } t.push(f(x)); mida += s; } if (t.length) o.push(t); return o; };
  for (const t of trossos(c.taules.dades.filter(x => x.dada !== null), x => [x.clau, x.ambit, x.dada])) {
    st.push(env.DB.prepare(`INSERT INTO dades (clau, ambit, seq, dada) SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]'), ? + key, json_extract(value, '$[2]') FROM json_each(?) WHERE true
      ON CONFLICT(clau) DO UPDATE SET seq = excluded.seq, dada = excluded.dada, ambit = excluded.ambit`).bind(base, JSON.stringify(t)));
    base += t.length;
  }
  st.push(env.DB.prepare('UPDATE comptador SET n = ? WHERE k = 1').bind(base));
  for (const t of trossos(c.taules.claus || [], x => [x.nom, x.usuari, x.dada])) {
    st.push(env.DB.prepare(`INSERT OR IGNORE INTO claus (nom, usuari, dada) SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]'), json_extract(value, '$[2]') FROM json_each(?)`).bind(JSON.stringify(t)));
  }
  const CU = ['id', 'login', 'nom', 'rol', 'ambits', 'sal', 'verif', 'entrada', 'testimoni', 'actiu'];
  for (const t of trossos(c.taules.usuaris || [], x => CU.map(k => x[k]))) {
    st.push(env.DB.prepare(`INSERT OR IGNORE INTO usuaris (${CU.join(', ')}) SELECT ${CU.map((k, i) => k === 'actiu' ? '0' : `json_extract(value, '$[${i}]')`).join(', ')} FROM json_each(?)`).bind(JSON.stringify(t)));
  }
  await env.DB.batch(st);
  return { files: c.taules.dades.length };
}

// ---------------------------------------------------------------- calendari de la FCF
// Només les dades públiques de competició de fcf.cat (la web no hi pot anar directament: CORS).
const RE_FCF = /^\/api\/competition\/(temporadas|disciplines|competicions|grupos|equipos|partidos|classificacio|goleadores)(\?[A-Za-z]+=[0-9]+(&[A-Za-z]+=[0-9]+)*)?$|^\/api\/clubs\/(search\?q=[A-Za-z0-9%._~-]{2,90}|[0-9]{1,8})$/;
const RE_PAG_FCF = /^\/ca\/clubs\/[a-z0-9-]{1,80}\/categories\/[a-z0-9-]{1,80}$/;
// la pàgina d'un equip a fcf.cat porta les dades dins del HTML (Next.js): jugadors, cos tècnic, equipacions, horaris i partits
function dadesPaginaEquip(html) {
  let f = '';
  const re = /self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/g;
  let m;
  while ((m = re.exec(String(html || '')))) { try { f += JSON.parse('"' + m[1] + '"'); } catch (e) { /* tros trencat */ } }
  for (let i = f.indexOf('"initialData":{'); i >= 0; i = f.indexOf('"initialData":{', i + 1)) {
    const ini = i + 14;
    let d = 0, str = false, j = ini;
    for (; j < f.length; j++) {
      const c = f[j];
      if (str) { if (c === '\\') j++; else if (c === '"') str = false; }
      else if (c === '"') str = true;
      else if (c === '{') d++;
      else if (c === '}' && !--d) { j++; break; }
    }
    try {
      const o = JSON.parse(f.slice(ini, j));
      if (o && (o.players || o.staff)) return { info: o.info || null, players: o.players || [], staff: o.staff || [], kits: o.kits || [], campos: o.campos || null, matches: o.matches || [] };
    } catch (e) { /* el següent */ }
  }
  return null;
}

const RUTES = {
  // ---------------------------------------------------------------- públiques
  'GET /': async env => {
    let iniciat = false;
    try { iniciat = !!(await env.DB.prepare('SELECT id FROM usuaris LIMIT 1').first()); } catch (e) { /* encara sense taules */ }
    return { app: 'xoriguer-futbol-club', versio: VERSIO, iniciat };
  },
  // el primer administrador (només un cop; si l'app ha creat el servidor, amb la clau d'inici que hi va posar)
  'POST /inicia': async (env, req) => {
    // 2.18: sense clau d'inici, qui arribés primer en un servidor acabat de posar es faria administrador (només s'hi deixa en local, per a les proves)
    if (!env.CLAU_INICI && !['127.0.0.1', 'localhost'].includes(new URL(req.url).hostname)) falla(403, 'sense-clau-inici');
    if (env.CLAU_INICI && !igual(req.headers.get('X-Inici') || '', env.CLAU_INICI)) falla(403, 'clau-inici');
    await env.DB.batch(ESQUEMA.map(s => env.DB.prepare(s)));
    if (await env.DB.prepare('SELECT id FROM usuaris LIMIT 1').first()) falla(409, 'ja-iniciat');
    const d = await llegeix(req);
    const u = d.usuari;
    validaUsuari(u, true);
    if (u.rol !== 'admin') falla(400, 'rol');
    validaClaus(d.claus || []);
    await env.DB.batch([
      env.DB.prepare('INSERT INTO usuaris (id, login, nom, rol, ambits, sal, verif, entrada, testimoni) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(u.id, u.login, u.nom || '', 'admin', '[]', u.sal, await sha(u.verif), u.entrada, await sha(u.testimoni)),
      ...posaClaus(env, d.claus || []),
    ]);
    return { ok: true };
  },
  // la sal per derivar la contrasenya (si l'usuari no existeix, una de falsa però sempre la mateixa)
  'POST /sal': async (env, req) => {
    const { login } = await llegeix(req);
    if (!txt(login, 40)) falla(400, 'login');
    const u = await env.DB.prepare('SELECT sal FROM usuaris WHERE login = ?').bind(login.toLowerCase()).first();
    if (u) return { sal: u.sal };
    const h = (await sha('fals:' + login.toLowerCase() + (env.CLAU_INICI || 'xoriguer'))).slice(0, 32);
    return { sal: btoa(String.fromCharCode(...h.match(/../g).map(x => parseInt(x, 16)))) };
  },
  // entrar: el servidor només rep una prova derivada de la contrasenya i torna el «sobre» xifrat de l'usuari
  'POST /entra': async (env, req) => {
    const { login, verif } = await llegeix(req);
    if (!txt(login, 40) || !txt(verif, 200)) falla(400, 'dades');
    await limit(env, req, 'entra', 60);
    const u = await env.DB.prepare('SELECT * FROM usuaris WHERE login = ?').bind(login.toLowerCase()).first();
    if (!u) falla(401, 'contrasenya');
    const ara = Date.now();
    if (u.bloqueig > ara) return resposta({ error: 'bloquejat', fins: u.bloqueig }, 429);
    if (!igual(u.verif, await sha(verif))) {
      // atòmic: moltes peticions alhora no poden saltar-se el bloqueig
      const n = (await env.DB.prepare('UPDATE usuaris SET intents = intents + 1 WHERE id = ? RETURNING intents').bind(u.id).first()).intents;
      if (n >= 5) await env.DB.prepare('UPDATE usuaris SET intents = 0, bloqueig = ? WHERE id = ?').bind(ara + 10 * 60000, u.id).run();
      falla(401, 'contrasenya');
    }
    if (!u.actiu) falla(403, 'usuari-desactivat');
    await env.DB.prepare('UPDATE usuaris SET intents = 0, darrer = ? WHERE id = ?').bind(ara, u.id).run();
    return { id: u.id, rol: u.rol, entrada: u.entrada };
  },

  // ---------------------------------------------------------------- amb sessió
  // canvis des de «des»: dades dels àmbits de l'usuari, les seves claus i qui és
  'GET /sinc': async (env, req, u) => {
    const des = Math.max(0, parseInt(new URL(req.url).searchParams.get('des') || '0', 10) || 0);
    const f = filtreAmbits(u);
    const n = await env.DB.prepare('SELECT n FROM comptador WHERE k = 1').first();
    const r = await env.DB.prepare(`SELECT clau, ambit, seq, dada FROM dades WHERE seq > ? AND seq <= ?${f.sql} ORDER BY seq LIMIT ${PAGINA}`).bind(des, n.n, ...f.p).all();
    const claus = tot(u) ? await env.DB.prepare('SELECT nom, usuari, dada FROM claus').all() : await env.DB.prepare('SELECT nom, usuari, dada FROM claus WHERE usuari = ?').bind(u.id).all();
    const files = r.results.map(x => ({ c: x.clau, a: x.ambit, s: x.seq, d: x.dada }));
    return { jo: jo(u), dades: files, mes: files.length === PAGINA, fins: files.length === PAGINA ? files[files.length - 1].s : n.n,
      claus: claus.results.map(k => ({ n: k.nom, u: k.usuari, d: k.dada })) };
  },
  // desa canvis: [{c: clau, a: àmbit, d: dada xifrada o null (esborrat), h: descripció xifrada per a l'historial o null}]
  'POST /sinc': async (env, req, u) => {
    const { dades } = await llegeix(req);
    if (!Array.isArray(dades) || !dades.length || dades.length > 100) falla(400, 'dades');
    const vist = new Map();
    for (const x of dades) {
      if (!txt(x.c, 120) || !RE_AMBIT.test(x.a || '') || !(x.d === null || txt(x.d, 2e6)) || !(x.h == null || txt(x.h, 4000))) falla(400, 'registre');
      if (!potEscriure(u, x.a)) falla(403, 'ambit:' + x.a);
      if (x.d === null && x.c.startsWith('eq:') && !tot(u)) falla(403, 'esborra-equip');
      if (x.a !== ambitDe(x.c)) falla(400, 'clau-ambit');
      // les respostes només les escriu la família (POST /familia/resposta); la tresoreria i les dades privades, només la junta
      if (x.c.startsWith('rs:')) falla(403, 'resposta-familia');
      if ((x.c.startsWith('tr:') || x.c.startsWith('jp:')) && !tot(u)) falla(403, 'nomes-junta');
      // el pont del club (per on passen les sessions de tothom): només l'administrador
      if (x.c === 'pt' && u.rol !== 'admin') falla(403, 'nomes-admin');
      // a l'àmbit d'una família, l'equip només hi escriu la fitxa per a famílies (les respostes són de la família)
      if (x.a.startsWith('f:') && x.c !== 'fm:' + x.a.slice(2)) falla(400, 'clau-ambit');
      vist.set(x.c, x);
    }
    const l = [...vist.values()];
    // tot en una transacció: el comptador i les files, perquè ningú no vegi un número abans que les dades anteriors
    const L = l.length, ara = Date.now();
    const SEQ = '(SELECT n FROM comptador WHERE k = 1) - ?';
    const st = [env.DB.prepare('UPDATE comptador SET n = n + ? WHERE k = 1').bind(L)];
    const files = l.map((x, i) => ({ ...x, r: L - 1 - i }));
    // poques consultes per petició (el pla gratuït en limita el nombre): files múltiples, màxim 100 paràmetres cadascuna
    for (let i = 0; i < files.length; i += 25) {
      const t = files.slice(i, i + 25);
      // una clau no pot canviar d'àmbit (un entrenador no pot trepitjar dades d'un altre equip)
      st.push(env.DB.prepare(`INSERT INTO dades (clau, ambit, seq, dada) VALUES ${t.map(() => `(?, ?, ${SEQ}, ?)`).join(', ')}
        ON CONFLICT(clau) DO UPDATE SET seq = excluded.seq, dada = excluded.dada WHERE dades.ambit = excluded.ambit`).bind(...t.flatMap(x => [x.c, x.a, x.r, x.d])));
    }
    const amb = files.filter(x => x.h);
    for (let i = 0; i < amb.length; i += 16) {
      const t = amb.slice(i, i + 16);
      st.push(env.DB.prepare(`INSERT INTO historial (seq, quan, usuari, ambit, clau, descr) VALUES ${t.map(() => `(${SEQ}, ?, ?, ?, ?, ?)`).join(', ')}`)
        .bind(...t.flatMap(x => [x.r, ara, u.id, x.a, x.c, x.h])));
    }
    // l'historial no creix sense fi: els 20.000 canvis darrers
    if (amb.length) st.push(env.DB.prepare('DELETE FROM historial WHERE id < (SELECT MAX(id) FROM historial) - 20000'));
    st.push(env.DB.prepare('SELECT n FROM comptador WHERE k = 1'));
    const res = await env.DB.batch(st);
    const n = res[res.length - 1].results[0].n;
    return { seq: n };
  },
  // darrers canvis (els de tot el club per a la junta; els dels seus equips per a l'entrenador)
  'GET /historial': async (env, req, u) => {
    const abans = parseInt(new URL(req.url).searchParams.get('abans') || '0', 10) || Number.MAX_SAFE_INTEGER;
    const f = filtreAmbits(u);
    const r = await env.DB.prepare(`SELECT id, quan, usuari, ambit, clau, descr FROM historial WHERE id < ?${f.sql} ORDER BY id DESC LIMIT 100`).bind(abans, ...f.p).all();
    const ids = [...new Set(r.results.map(x => x.usuari))];
    const noms = ids.length ? (await env.DB.prepare(`SELECT id, login, nom FROM usuaris WHERE id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all()).results : [];
    return { canvis: r.results.map(x => ({ id: x.id, q: x.quan, u: x.usuari, a: x.ambit, c: x.clau, h: x.descr })), usuaris: Object.fromEntries(noms.map(x => [x.id, x.nom || x.login])) };
  },
  // canviar la pròpia contrasenya (el sobre xifrat torna a fer-se a l'aparell)
  'POST /contrasenya': async (env, req, u) => {
    const d = await llegeix(req);
    for (const k of ['sal', 'verif', 'entrada']) if (!txt(d[k], 4000) || !d[k]) falla(400, k);
    // cal la contrasenya d'abans (un aparell robat amb la sessió oberta no la pot canviar) i la sessió nova fa fora les altres
    if (!txt(d.vell, 200) || !igual(u.verif, await sha(d.vell))) falla(403, 'contrasenya');
    if (!txt(d.testimoni, 200)) falla(400, 'testimoni');
    await env.DB.prepare('UPDATE usuaris SET sal = ?, verif = ?, entrada = ?, testimoni = ? WHERE id = ?').bind(d.sal, await sha(d.verif), d.entrada, await sha(d.testimoni), u.id).run();
    return { ok: true, nou: true };
  },
  // claus xifrades (equips nous): la junta
  'POST /claus': async (env, req, u) => {
    if (!tot(u)) falla(403, 'nomes-junta');
    const d = await llegeix(req);
    validaClaus(d.claus || []);
    if ((d.claus || []).length) await env.DB.batch(posaClaus(env, d.claus));
    return { ok: true };
  },

  // ---------------------------------------------------------------- famílies (l'equip les crea; elles entren amb l'enllaç)
  'GET /families': async (env, req, u) => {
    const eq = new URL(req.url).searchParams.get('equip') || '';
    if (!RE_ID.test(eq) || !pot(u, 'e:' + eq)) falla(403, 'ambit');
    const r = await env.DB.prepare('SELECT id, jugador, nom, creat, darrer FROM families WHERE equip = ? ORDER BY creat').bind(eq).all();
    return { families: r.results };
  },
  'POST /families': async (env, req, u) => {
    const d = await llegeix(req);
    if (!RE_ID.test(d.id || '') || !RE_ID.test(d.equip || '') || !RE_ID.test(d.jugador || '') || !txt(d.testimoni, 200) || d.testimoni.length < 20 || !(d.nom === undefined || txt(d.nom, 60))) falla(400, 'dades');
    if (!potEscriure(u, 'e:' + d.equip)) falla(403, 'ambit');
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM families WHERE equip = ?').bind(d.equip).first();
    if (n.n >= 300) falla(409, 'massa-families');
    await env.DB.prepare('INSERT INTO families (id, equip, jugador, testimoni, nom, creat) VALUES (?, ?, ?, ?, ?, ?)').bind(d.id, d.equip, d.jugador, await sha(d.testimoni), d.nom || '', Date.now()).run();
    return { ok: true };
  },
  'POST /families/esborra': async (env, req, u) => {
    const { id } = await llegeix(req);
    const f = RE_ID.test(id || '') ? await env.DB.prepare('SELECT * FROM families WHERE id = ?').bind(id).first() : null;
    if (!f) falla(404, 'id');
    if (!potEscriure(u, 'e:' + f.equip)) falla(403, 'ambit');
    await env.DB.batch([env.DB.prepare('DELETE FROM families WHERE id = ?').bind(id), env.DB.prepare('DELETE FROM subscripcions WHERE qui = ?').bind('f:' + id), env.DB.prepare('DELETE FROM preferencies WHERE qui = ?').bind('f:' + id)]);
    return { ok: true };
  },
  // el que veu la família: només el seu àmbit
  'GET /familia/sinc': async (env, req, f) => {
    const des = Math.max(0, parseInt(new URL(req.url).searchParams.get('des') || '0', 10) || 0);
    const n = await env.DB.prepare('SELECT n FROM comptador WHERE k = 1').first();
    const r = await env.DB.prepare(`SELECT clau, seq, dada FROM dades WHERE ambit = ? AND seq > ? AND seq <= ? ORDER BY seq LIMIT ${PAGINA}`).bind(f.ambit, des, n.n).all();
    const files = r.results.map(x => ({ c: x.clau, s: x.seq, d: x.dada }));
    return { jo: { equip: f.equip, jugador: f.jugador }, dades: files, mes: files.length === PAGINA, fins: files.length === PAGINA ? files[files.length - 1].s : n.n };
  },
  // la resposta a una convocatòria (xifrada): «rs:<equip>:<jugador>:<partit>»
  'POST /familia/resposta': async (env, req, f) => {
    const { c, d, silenci } = await llegeix(req);
    if (!txt(c, 120) || !c.startsWith('rs:' + f.equip + ':' + f.jugador + ':') || !RE_ID.test(c.split(':')[3] || '') || c.split(':').length !== 4) falla(400, 'clau');
    if (!(d === null || txt(d, 80000))) falla(400, 'dada');
    // un enllaç de família que ha corregut per WhatsApp no pot omplir la base de dades ni inundar d'avisos els entrenadors
    await limit(env, req, 'fam:' + f.id, 300);
    if (d !== null && !(await env.DB.prepare('SELECT 1 FROM dades WHERE clau = ?').bind(c).first())) {
      const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM dades WHERE ambit = ? AND clau LIKE ?').bind(f.ambit, 'rs:%').first();
      if (n.n >= 600) falla(507, 'massa-respostes');
    }
    const seq = await desaFila(env, c, f.ambit, d);
    // avís als entrenadors de l'equip que el tinguin activat (sense noms: el servidor no els sap)
    const subs = (await env.DB.prepare("SELECT s.* FROM subscripcions s JOIN usuaris u ON s.qui = 'u:' || u.id WHERE u.actiu = 1 AND u.rol = 'entrenador' AND u.ambits LIKE ?").bind('%"' + f.equip + '"%').all()).results;
    if (subs.length && d !== null && !silenci) await enviaPush(env, subs, { t: 'resposta', e: f.equip, p: c.split(':')[3] });
    return { seq };
  },
  'POST /familia/push': async (env, req, f) => {
    const d = await llegeix(req);
    validaSub(env, d);
    await desaSub(env, d, 'f:' + f.id, f.ambit);
    return { ok: true };
  },
  // quins avisos no vol rebre aquesta família
  'POST /familia/preferencies': async (env, req, f) => {
    const d = await llegeix(req);
    if (!Array.isArray(d.no) || d.no.length > TIPUS_AV.length || !d.no.every(x => TIPUS_AV.includes(x))) falla(400, 'dades');
    await env.DB.prepare('INSERT INTO preferencies (qui, dada) VALUES (?, ?) ON CONFLICT(qui) DO UPDATE SET dada = excluded.dada').bind('f:' + f.id, JSON.stringify([...new Set(d.no)])).run();
    return { ok: true };
  },
  'GET /familia/preferencies': async (env, req, f) => {
    const r = await env.DB.prepare('SELECT dada FROM preferencies WHERE qui = ?').bind('f:' + f.id).first();
    return { no: r ? JSON.parse(r.dada) : [] };
  },

  // ---------------------------------------------------------------- avisos al mòbil
  'GET /push/clau': async env => ({ clau: (await clauVapid(env)).pub }),
  // la bústia de l'app d'Android o de Windows: torna els avisos pendents i els esborra (el testimoni només el sap l'aparell)
  'GET /push/bustia': async (env, req) => {
    const e = 'bustia:' + (new URL(req.url).searchParams.get('t') || '');
    if (!RE_BUSTIA.test(e)) falla(400, 'testimoni');
    if (!await env.DB.prepare('SELECT endpoint FROM subscripcions WHERE endpoint = ?').bind(e).first()) falla(404, 'sense-subscripcio');
    const r = await env.DB.prepare('SELECT id, quan, dada FROM bustia WHERE endpoint = ? ORDER BY id LIMIT 30').bind(e).all();
    if (r.results.length) await env.DB.prepare(`DELETE FROM bustia WHERE id IN (${r.results.map(() => '?').join(',')})`).bind(...r.results.map(x => x.id)).run();
    return { avisos: r.results.map(x => { try { return { quan: x.quan, ...JSON.parse(x.dada) }; } catch (err) { return null; } }).filter(Boolean) };
  },
  'POST /push/surt': async (env, req) => {
    const { endpoint } = await llegeix(req);
    if (!txt(endpoint, 1000)) falla(400, 'endpoint');
    await env.DB.prepare('DELETE FROM subscripcions WHERE endpoint = ?').bind(endpoint).run();
    return { ok: true };
  },
  // un entrenador o la junta, en aquest aparell
  'POST /push/subscriu': async (env, req, u) => {
    const d = await llegeix(req);
    validaSub(env, d);
    await desaSub(env, d, 'u:' + u.id, 'u');
    return { ok: true };
  },
  // avisa les famílies d'un equip (totes o només les d'uns jugadors): convocatòria nova, canvi d'hora...
  'POST /push/envia': async (env, req, u) => {
    const d = await llegeix(req);
    if (!RE_ID.test(d.equip || '') || !potEscriure(u, 'e:' + d.equip)) falla(403, 'ambit');
    if (!txt(d.titol, 80) || !txt(d.text, 240) || !(d.jugadors == null || (Array.isArray(d.jugadors) && d.jugadors.length <= 300 && d.jugadors.every(j => RE_ID.test(j))))) falla(400, 'dades');
    let subs = (await env.DB.prepare('SELECT * FROM subscripcions WHERE ambit LIKE ?').bind('f:' + d.equip + ':%').all()).results;
    if (d.jugadors) { const s = new Set(d.jugadors); subs = subs.filter(x => s.has(x.ambit.split(':')[2])); }
    if (d.tipus != null && !TIPUS_AV.includes(d.tipus)) falla(400, 'tipus');
    if (!xifratAvis(d)) falla(400, 'xifrat');
    subs = await filtraPref(env, subs, d.tipus);
    const r = await enviaPush(env, subs, { t: 'avis', e: d.equip, titol: d.titol, text: d.text, p: RE_ID.test(d.partit || '') ? d.partit : null, x: d.x || null, k: d.k || null });
    return { ...r, subscrits: subs.length };
  },

  // els recordatoris d'un equip (qui hi pot escriure) o del club (la junta): la llista sencera substitueix la d'abans
  // (els que ja s'han enviat no es tornen a enviar)
  'POST /recordatoris': async (env, req, u) => {
    const d = await llegeix(req);
    const grup = d.grup;
    if (grup === 'club' ? !tot(u) : !(RE_ID.test(grup || '') && potEscriure(u, 'e:' + grup))) falla(403, 'ambit');
    if (!Array.isArray(d.llista) || d.llista.length > 200) falla(400, 'dades');
    const ara = Date.now();
    const files = d.llista.map(x => [grup + ':' + x.id, x.quan, JSON.stringify(validaRec(x, grup, ara))]);
    const st = [env.DB.prepare('DELETE FROM recordatoris WHERE grup = ? AND enviat = 0').bind(grup)];
    for (let i = 0; i < files.length; i += 20) {
      const t = files.slice(i, i + 20);
      st.push(env.DB.prepare(`INSERT INTO recordatoris (id, grup, quan, dada) VALUES ${t.map(() => '(?, ?, ?, ?)').join(', ')} ON CONFLICT(id) DO NOTHING`)
        .bind(...t.flatMap(f => [f[0], grup, f[1], f[2]])));
    }
    await env.DB.batch(st);
    const pend = await env.DB.prepare('SELECT COUNT(*) AS n FROM recordatoris WHERE grup = ? AND enviat = 0').bind(grup).first();
    return { ok: true, pendents: pend.n };
  },
  // per a la junta: quants n'hi ha de programats i quants s'han enviat els darrers 7 dies
  'GET /recordatoris': async (env, req, u) => {
    const ara = Date.now();
    const f = tot(u) ? '' : ` AND grup IN (${equipsDe(u).map(() => '?').join(',') || "''"})`;
    const p = tot(u) ? [] : equipsDe(u);
    const r = await env.DB.prepare(`SELECT id, grup, quan, enviat, dada FROM recordatoris WHERE (enviat = 0 OR enviat > ?)${f} ORDER BY quan LIMIT 400`).bind(ara - 7 * 86400000, ...p).all();
    return { recordatoris: r.results.map(x => { const d = JSON.parse(x.dada); return { id: x.id, grup: x.grup, quan: x.quan, enviat: x.enviat, a: d.a, titol: d.titol, text: d.text, x: d.x || null, k: d.k || null }; }) };
  },

  // ---------------------------------------------------------------- inscripcions en línia
  // la campanya: la junta l'obre i la tanca (la clau privada per llegir-les només la té la junta, xifrada)
  'POST /campanyes': async (env, req, u) => {
    if (!tot(u)) falla(403, 'nomes-junta');
    const d = await llegeix(req);
    if (!RE_ID.test(d.id || '')) falla(400, 'id');
    // la informació pública d'un campus o torneig (nom, dates, opcions i places): mai dades de persones
    if (d.info !== undefined && (typeof d.info !== 'object' || !txt(JSON.stringify(d.info), 8000))) falla(400, 'info');
    const st = [env.DB.prepare('INSERT INTO campanyes (id, obert, creat) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET obert = excluded.obert').bind(d.id, d.obert === false ? 0 : 1, Date.now())];
    if (d.info) st.push(env.DB.prepare('INSERT INTO campinfo (id, info) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET info = excluded.info').bind(d.id, JSON.stringify(d.info)));
    await env.DB.batch(st);
    return { ok: true };
  },
  // la junta allibera places (una inscripció anul·lada o descartada)
  'POST /campanyes/allibera': async (env, req, u) => {
    if (!tot(u)) falla(403, 'nomes-junta');
    const d = await llegeix(req);
    if (!RE_ID.test(d.id || '') || !Array.isArray(d.opcions) || d.opcions.length > 20 || d.opcions.some(o => !RE_OPC.test(o))) falla(400, 'dades');
    if (d.opcions.length) await env.DB.batch(d.opcions.map(o => env.DB.prepare('UPDATE places SET n = MAX(0, n - 1) WHERE campanya = ? AND opcio = ?').bind(d.id, o)));
    return { ok: true };
  },
  'GET /inscripcio': async (env, req) => {
    const c = new URL(req.url).searchParams.get('c') || '';
    const r = RE_ID.test(c) ? await env.DB.prepare('SELECT obert FROM campanyes WHERE id = ?').bind(c).first() : null;
    if (!r) return { obert: false };
    const inf = await env.DB.prepare('SELECT info FROM campinfo WHERE id = ?').bind(c).first();
    const pl = (await env.DB.prepare('SELECT opcio, n FROM places WHERE campanya = ?').bind(c).all()).results;
    return { obert: !!r.obert, info: inf ? JSON.parse(inf.info) : null, ocupades: Object.fromEntries(pl.map(x => [x.opcio, x.n])) };
  },
  // una família envia la inscripció (ja xifrada al seu mòbil)
  'POST /inscripcio': async (env, req) => {
    if (+(req.headers.get('Content-Length') || 0) > 200000) falla(413, 'massa-gran');
    const d = await llegeix(req);
    if (!RE_ID.test(d.campanya || '') || !txt(d.d, 150000) || d.d.length < 40) falla(400, 'dades');
    const opc = d.opcions === undefined ? [] : d.opcions;
    if (!Array.isArray(opc) || opc.length > 20 || opc.some(o => !RE_OPC.test(o))) falla(400, 'opcions');
    const c = await env.DB.prepare('SELECT obert FROM campanyes WHERE id = ?').bind(d.campanya).first();
    if (!c || !c.obert) falla(410, 'campanya-tancada');
    await limit(env, req, 'ins', 20);
    const n = await env.DB.prepare('SELECT COUNT(*) AS n, SUM(campanya = ?) AS c FROM inscripcions').bind(d.campanya).first();
    if (n.n >= 2000 || n.c >= 600) falla(507, 'massa-inscripcions');
    const inf = await env.DB.prepare('SELECT info FROM campinfo WHERE id = ?').bind(d.campanya).first();
    const opcInfo = (inf && JSON.parse(inf.info).opcions) || [];
    if (opc.some(o => !opcInfo.some(x => x.id === o))) falla(400, 'opcions');
    await env.DB.prepare('INSERT INTO inscripcions (campanya, quan, dada) VALUES (?, ?, ?)').bind(d.campanya, Date.now(), d.d).run();
    // places: cada opció compta les inscripcions per ordre d'arribada; les que passen del límit van a la llista d'espera
    const espera = [];
    if (opc.length) {
      const places = Object.fromEntries(opcInfo.map(o => [o.id, +o.places || 0]));
      const r = await env.DB.batch([...new Set(opc)].map(o => env.DB.prepare('INSERT INTO places (campanya, opcio, n) VALUES (?, ?, 1) ON CONFLICT(campanya, opcio) DO UPDATE SET n = n + 1 RETURNING opcio, n').bind(d.campanya, o)));
      for (const x of r) { const f = x.results[0]; if (f && places[f.opcio] > 0 && f.n > places[f.opcio]) espera.push(f.opcio); }
    }
    return { ok: true, espera };
  },
  'GET /inscripcions': async (env, req, u) => {
    if (!tot(u)) falla(403, 'nomes-junta');
    const r = await env.DB.prepare('SELECT id, campanya, quan, dada FROM inscripcions ORDER BY id LIMIT 500').all();
    return { inscripcions: r.results };
  },
  'POST /inscripcions/esborra': async (env, req, u) => {
    if (!tot(u)) falla(403, 'nomes-junta');
    const { ids } = await llegeix(req);
    if (!Array.isArray(ids) || ids.length > 500 || ids.some(i => !Number.isInteger(i))) falla(400, 'ids');
    if (ids.length) await env.DB.prepare(`DELETE FROM inscripcions WHERE id IN (${ids.map(() => '?').join(',')})`).bind(...ids).run();
    return { ok: true };
  },

  // ---------------------------------------------------------------- còpies de seguretat (administradors)
  'GET /copies': async (env, req, u) => {
    if (u.rol !== 'admin') falla(403, 'nomes-admin');
    const r = await env.DB.prepare('SELECT id, SUM(LENGTH(dada)) AS mida FROM copies GROUP BY id ORDER BY id DESC').all();
    return { copies: r.results };
  },
  'GET /copies/baixa': async (env, req, u) => {
    if (u.rol !== 'admin') falla(403, 'nomes-admin');
    const id = parseInt(new URL(req.url).searchParams.get('id') || '0', 10);
    return new Response(await llegeixCopia(env, id), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...CORS } });
  },
  'POST /copies/fes': async (env, req, u) => {
    if (u.rol !== 'admin') falla(403, 'nomes-admin');
    return { id: await fesCopia(env) };
  },
  'POST /copies/restaura': async (env, req, u) => {
    if (u.rol !== 'admin') falla(403, 'nomes-admin');
    const d = await llegeix(req);
    const c = d.copia || (Number.isInteger(d.id) ? JSON.parse(await llegeixCopia(env, d.id)) : null);
    // abans de tornar enrere, una còpia d'ara (per si de cas)
    await fesCopia(env);
    return await restaura(env, c);
  },

  // ---------------------------------------------------------------- calendari de la FCF (per a la web)
  'GET /fcf': async (env, req) => {
    const r = new URL(req.url).searchParams.get('r') || '';
    if (RE_PAG_FCF.test(r)) {
      const x = await fetch('https://www.fcf.cat' + r, { headers: { Accept: 'text/html' }, cf: { cacheTtl: 3600 } });
      // la FCF té una protecció contra robots: si respon amb el repte (202), no s'insisteix
      if (!x.ok || x.status === 202) falla(502, x.status === 202 ? 'fcf-bloqueig' : 'fcf-' + x.status);
      const d = dadesPaginaEquip(await x.text());
      if (!d) falla(502, 'fcf-bloqueig');
      return new Response(JSON.stringify(d), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...CORS } });
    }
    if (!RE_FCF.test(r)) falla(400, 'ruta');
    const x = await fetch('https://www.fcf.cat' + r, { headers: { Accept: 'application/json' }, cf: { cacheTtl: 600 } });
    if (!x.ok || x.status === 202) falla(502, x.status === 202 ? 'fcf-bloqueig' : 'fcf-' + x.status);
    const cos = await x.text();
    try { JSON.parse(cos); } catch (e) { falla(502, 'fcf-bloqueig'); }
    return new Response(cos, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...CORS } });
  },

  // ---------------------------------------------------------------- usuaris (administradors)
  'GET /usuaris': async (env, req, u) => {
    if (u.rol !== 'admin') falla(403, 'nomes-admin');
    const r = await env.DB.prepare('SELECT * FROM usuaris ORDER BY rol, nom, login').all();
    return { usuaris: r.results.map(publica) };
  },
  // crea o canvia un usuari; amb verif/entrada/testimoni nous es canvia la contrasenya (i se li tanca la sessió)
  'POST /usuaris': async (env, req, u) => {
    if (u.rol !== 'admin') falla(403, 'nomes-admin');
    const d = await llegeix(req);
    const x = d.usuari;
    const vell = x && RE_ID.test(x.id || '') ? await env.DB.prepare('SELECT * FROM usuaris WHERE id = ?').bind(x.id).first() : null;
    validaUsuari(x, !vell);
    validaClaus(d.claus || []);
    if (!Array.isArray(d.esborra || []) || (d.esborra || []).some(n => !txt(n, 80))) falla(400, 'esborra');
    const altre = await env.DB.prepare('SELECT id FROM usuaris WHERE login = ? AND id != ?').bind(x.login, x.id).first();
    if (altre) falla(409, 'login-repetit');
    const actiu = x.actiu === false ? 0 : 1;
    if (vell && vell.rol === 'admin' && (x.rol !== 'admin' || !actiu)) {
      const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM usuaris WHERE rol = 'admin' AND actiu = 1 AND id != ?").bind(x.id).first();
      if (!n.n) falla(409, 'darrer-admin');
    }
    const st = [];
    if (!vell) {
      st.push(env.DB.prepare('INSERT INTO usuaris (id, login, nom, rol, ambits, sal, verif, entrada, testimoni, actiu) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(x.id, x.login, x.nom || '', x.rol, JSON.stringify(x.ambits), x.sal, await sha(x.verif), x.entrada, await sha(x.testimoni), actiu));
    } else {
      st.push(env.DB.prepare('UPDATE usuaris SET login = ?, nom = ?, rol = ?, ambits = ?, actiu = ? WHERE id = ?').bind(x.login, x.nom || '', x.rol, JSON.stringify(x.ambits), actiu, x.id));
      if (x.verif) st.push(env.DB.prepare('UPDATE usuaris SET sal = ?, verif = ?, entrada = ?, testimoni = ?, intents = 0, bloqueig = 0 WHERE id = ?')
        .bind(x.sal, await sha(x.verif), x.entrada, await sha(x.testimoni), x.id));
    }
    for (const n of d.esborra || []) st.push(env.DB.prepare('DELETE FROM claus WHERE nom = ?').bind(n));
    st.push(...posaClaus(env, d.claus || []));
    await env.DB.batch(st);
    return { ok: true };
  },
  'POST /usuaris/esborra': async (env, req, u) => {
    if (u.rol !== 'admin') falla(403, 'nomes-admin');
    const { id } = await llegeix(req);
    if (!RE_ID.test(id || '') || id === u.id) falla(400, 'id');
    await env.DB.batch([
      env.DB.prepare('DELETE FROM usuaris WHERE id = ?').bind(id),
      env.DB.prepare('DELETE FROM claus WHERE usuari = ? OR nom = ? OR nom = ?').bind(id, 'uk:' + id, 'mestra:' + id),
    ]);
    return { ok: true };
  },
};

const PUBLIQUES = ['GET /', 'POST /inicia', 'POST /sal', 'POST /entra', 'GET /push/clau', 'GET /push/bustia', 'POST /push/surt', 'GET /inscripcio', 'POST /inscripcio'];
let migrat = false;
export default {
  async fetch(req, env, ctx) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const url = new URL(req.url);
    const nom = req.method + ' ' + (url.pathname.replace(/\/+$/, '') || '/');
    const ruta = RUTES[nom];
    if (!ruta) return resposta({ error: 'ruta' }, 404);
    try {
      if (!migrat && nom !== 'GET /' && nom !== 'POST /inicia') { await env.DB.batch(MIGRA.map(s => env.DB.prepare(s))); migrat = true; }
      const u = PUBLIQUES.includes(nom) ? null : nom.startsWith(req.method + ' /familia/') ? await familia(env, req) : await usuari(env, req);
      const r = await ruta(env, req, u);
      if (u && ctx && ctx.waitUntil) ctx.waitUntil(copiaSiCal(env).then(() => enviaRecordatoris(env, false)));
      return r instanceof Response ? r : resposta(r);
    } catch (e) {
      if (e instanceof Err) return resposta({ error: e.codi }, e.estat);
      if (/no such table/.test(String(e && e.message))) return resposta({ error: 'sense-iniciar' }, 503);
      console.error(e);
      return resposta({ error: 'intern' }, 500);
    }
  },
  // amb el «Cron Trigger» (cada mitja hora), la còpia i els recordatoris es fan encara que ningú no obri l'app
  async scheduled(ev, env, ctx) {
    try { await env.DB.batch(MIGRA.map(s => env.DB.prepare(s))); } catch (e) { return; }
    ctx.waitUntil(copiaSiCal(env).then(() => enviaRecordatoris(env, true)));
  },
};
