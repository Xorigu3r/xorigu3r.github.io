// Xoriguer Club · servidor del club ciclista (Cloudflare Worker + base de dades D1).
// Cada club el té al SEU compte de Cloudflare: l'app el crea sola (o es pot enganxar a mà).
// Només guarda dades xifrades a l'app (AES-GCM 256): aquí no es pot llegir cap nom, telèfon, ruta ni foto.
// El que sí sap: qui és cada usuari (nom i rol), quins socis tenen enllaç (només l'identificador) i quan s'ha canviat cada cosa.
// Així pot fer complir els permisos:
//   admin   usuaris, còpies i tot el club
//   junta   tot el club (socis, quotes, comptes, comandes, sortides...)
//   capita  cap de grup: sortides, rutes, avisos, enquestes i accidents. No rep mai les dades de tresoreria (sp:, cm:, eq:).
//   soci    entra amb un enllaç (sense contrasenya): només llegeix el que és públic del club (pb) i la seva fitxa (fs:<soci>),
//           i només hi escriu les seves respostes (apuntar-se a una sortida, signatures i vots).
// Àmbits: «club» (club, so:, sp:, cm:, eq:), «act» (sr:, ru:, av:, en:, ac:, fp:), «pub» (pb) i «so:<soci>» (fs:, rs:, sg:, vt:, cs:).
// Versió 2: avisos al mòbil (Web Push amb la clau VAPID del servidor; «bústia» per a l'app d'Android i la de Windows), cada
// soci (lligat al seu accés) i cada usuari tria quins avisos vol, i recordatoris programats: l'app (que sí pot llegir les
// dades) calcula què cal recordar i quan (la vespra de la sortida, qui encara no ha dit si hi va, llicències que caduquen,
// enquestes que es tanquen) i el servidor els envia a l'hora, amb el cron cada mitja hora o amb la primera petició que
// arribi. Abans d'enviar «encara no has dit si vens», mira si existeix la fila de la resposta (no la pot llegir).
// Els textos dels avisos no porten noms, telèfons ni dades de salut: només el títol de la sortida, el dia i l'hora.
// Les taules noves es creen soles (MIGRA), també als servidors de la versió 1 que s'actualitzen.
// Versió 3 (seguretat): enllaços dels socis només per a la junta, el nom del soci ja no es guarda a «accessos», canviar la
// contrasenya tanca les altres sessions, /claus només crea k:tre, límits per a les respostes dels socis, entrar amb límit
// per adreça IP (sense bloquejar el compte), restaurar una còpia no reviu usuaris ni enllaços, les signatures (sg:) són
// només del soci i les recollides en persona van a l'àmbit «act» (fp:).
// Versió 4: consentiments de protecció de dades que el soci dona des del seu enllaç («cs:<soci>:<temporada>», com les
// signatures: només els escriu el soci, petits i pocs). Sense taules noves.
// Versió 5: canvi de claus quan algú surt de la junta (l'administrador prepara a part, a «rotacio» i «rotacio_claus», totes
// les dades tornades a xifrar amb claus noves i, quan hi són totes, /rotacio/acaba les canvia de cop en una sola transacció;
// si la connexió es talla, no s'ha tocat res i es pot reprendre). Cada canvi puja la «generació» de les claus (config «gen»):
// un aparell que encara té les claus d'abans no pot escriure (409 claus-noves) fins que no les baixa. Els enllaços dels
// socis porten la clau dels socis: amb el canvi es retiren tots i se'n fan de nous. També: el soci proposa canvis a les
// seves dades («pd:<soci>:dades», com les respostes; la junta els accepta o els rebutja). El capità no rep pd: (hi pot haver el correu).
// Versió 6 (revisió de seguretat del 18/12/2026): els recordatoris programats només els posa i els veu la junta; per canviar la
// contrasenya cal la d'ara (una sessió robada no pot deixar fora el titular); els intents d'entrar es compten per xarxa
// (IPv6 per /64) i també per usuari des de qualsevol lloc; límit d'escriptures per usuari a /sinc.
const VERSIO = 6;
const APP = 'xoriguer-club-servidor';
const ESQUEMA = [
  `CREATE TABLE IF NOT EXISTS usuaris (id TEXT PRIMARY KEY, login TEXT UNIQUE NOT NULL, nom TEXT NOT NULL DEFAULT '', rol TEXT NOT NULL,
     sal TEXT NOT NULL, verif TEXT NOT NULL, entrada TEXT NOT NULL, testimoni TEXT NOT NULL,
     actiu INTEGER NOT NULL DEFAULT 1, intents INTEGER NOT NULL DEFAULT 0, bloqueig INTEGER NOT NULL DEFAULT 0, darrer INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS dades (clau TEXT PRIMARY KEY, ambit TEXT NOT NULL, seq INTEGER NOT NULL, dada TEXT)`,
  `CREATE INDEX IF NOT EXISTS dades_seq ON dades(seq)`,
  `CREATE INDEX IF NOT EXISTS dades_ambit ON dades(ambit, seq)`,
  `CREATE TABLE IF NOT EXISTS claus (nom TEXT PRIMARY KEY, usuari TEXT, dada TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS historial (id INTEGER PRIMARY KEY AUTOINCREMENT, seq INTEGER NOT NULL, quan INTEGER NOT NULL, usuari TEXT NOT NULL,
     ambit TEXT NOT NULL, clau TEXT NOT NULL, descr TEXT)`,
  `CREATE TABLE IF NOT EXISTS comptador (k INTEGER PRIMARY KEY, n INTEGER NOT NULL)`,
  `INSERT OR IGNORE INTO comptador (k, n) VALUES (1, 0)`,
  `CREATE TABLE IF NOT EXISTS accessos (id TEXT PRIMARY KEY, soci TEXT NOT NULL, testimoni TEXT NOT NULL, nom TEXT NOT NULL DEFAULT '',
     creat INTEGER NOT NULL, darrer INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS accessos_soci ON accessos(soci)`,
  `CREATE TABLE IF NOT EXISTS copies (id INTEGER NOT NULL, part INTEGER NOT NULL, dada TEXT NOT NULL, PRIMARY KEY (id, part))`,
  `CREATE TABLE IF NOT EXISTS config (k TEXT PRIMARY KEY, v TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS limits (k TEXT PRIMARY KEY, n INTEGER NOT NULL, fins INTEGER NOT NULL)`,
];
// versió 2 (també als servidors que ja funcionaven: es fa sol la primera vegada)
const MIGRA = [
  `CREATE TABLE IF NOT EXISTS subscripcions (endpoint TEXT PRIMARY KEY, qui TEXT NOT NULL, ambit TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, creat INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS subscripcions_qui ON subscripcions(qui)`,
  `CREATE TABLE IF NOT EXISTS bustia (id INTEGER PRIMARY KEY AUTOINCREMENT, endpoint TEXT NOT NULL, quan INTEGER NOT NULL, dada TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS bustia_endpoint ON bustia(endpoint)`,
  `CREATE TABLE IF NOT EXISTS preferencies (qui TEXT PRIMARY KEY, dada TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS recordatoris (id TEXT PRIMARY KEY, quan INTEGER NOT NULL, dada TEXT NOT NULL, enviat INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS recordatoris_quan ON recordatoris(enviat, quan)`,
  // versió 3: el nom del soci ja no es guarda en clar (els servidors d'abans el tenien)
  `UPDATE accessos SET nom = '' WHERE nom != ''`,
  // versió 5: el canvi de claus es prepara aquí i s'aplica de cop (base = número de la fila que s'ha tornat a xifrar)
  `CREATE TABLE IF NOT EXISTS rotacio (clau TEXT PRIMARY KEY, ambit TEXT NOT NULL, base INTEGER NOT NULL, dada TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS rotacio_claus (nom TEXT PRIMARY KEY, usuari TEXT, dada TEXT NOT NULL)`,
];
const ROLS = ['admin', 'junta', 'capita'];
const ID = '[a-z0-9]{4,24}';
const RE_ID = new RegExp(`^${ID}$`);
const RE_AMBIT = new RegExp(`^(club|act|pub|so:${ID})$`);
const RE_CLUB = new RegExp(`^(club|(so|sp|cm|eq):${ID})$`);
// fp: signatura de les normes recollida en persona pel personal (la del soci, amb el seu enllaç, és sg:)
const RE_ACT = new RegExp(`^(sr|ru|av|en|ac|fp):${ID}$`);
// registres de tresoreria i dades privades: només admin i junta (xifrats amb una clau que el capità no té)
const PREF_TRE = ['sp:', 'cm:', 'eq:'];
const deTre = c => PREF_TRE.includes(c.slice(0, 3));
const PAGINA = 150;
const COPIES = 10;            // còpies de seguretat que es guarden (una al dia com a molt)
const TROS = 1500000;         // una fila de D1 no pot passar de 2 MB
const MAX_ACCESSOS = 1000;
const MAX_RESPOSTES = 120;    // respostes per hora i per enllaç de soci
const MAX_ENVIA = 120;        // avisos per hora i per usuari
// respostes dels socis: mida màxima (xifrada) i quantes files de cada tipus pot tenir cada soci
const MAXD = { rs: 1000, vt: 1000, sg: 80000, cs: 600, pd: 4000 };
const MAXF = { rs: 2000, vt: 2000, sg: 20, cs: 20, pd: 3 };
const RESP = Object.keys(MAXD);   // rs: sortides, vt: vots, sg: signatures, cs: consentiments, pd: proposta de canvis de dades (v5)
// el capità no rep les dades de tresoreria ni les propostes de dades dels socis (hi pot haver el correu)
const NO_CAPITA = ['sp:', 'cm:', 'eq:', 'pd:'];
// entrar: intents fallits per hora des d'una adreça IP, i per a cada usuari des d'una adreça
const MAX_ENTRA_IP = 60, MAX_ENTRA = 6, MAX_ENTRA_USUARI = 100;   // per xarxa, per xarxa i usuari, per usuari (des de tot arreu)
const MAX_SINC = 900;         // escriptures (POST /sinc) per hora i per usuari
const RE_BUSTIA = /^bustia:[A-Za-z0-9_-]{32,64}$/;
const RE_REC = /^[a-z0-9]{2,40}$/;
// tipus d'avís (cadascú tria quins no vol): els de l'app ara mateix, els programats i, per al personal, les respostes dels socis
const TIPUS_AV = ['sortida', 'canvi', 'anullada', 'avis', 'enquesta', 'recordatori', 'llicencia', 'resposta'];
const TIPUS_ARA = ['sortida', 'canvi', 'anullada', 'avis', 'enquesta'];
const PER_DEFECTE_NO = ['resposta'];   // si no ha triat res: tot menys les respostes dels socis
const A_REC = ['socis', 'junta', 'tots'];

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Inici',
  'Access-Control-Max-Age': '86400',
};
const resposta = (cos, estat = 200) => new Response(JSON.stringify(cos), { status: estat, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...CORS } });
class Err extends Error { constructor(estat, codi) { super(codi); this.estat = estat; this.codi = codi; } }
const falla = (estat, codi) => { throw new Err(estat, codi); };
const txt = (v, max) => typeof v === 'string' && v.length <= max;

async function sha(text) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
const tot = u => u.rol === 'admin' || u.rol === 'junta';

// la clau d'un registre ha de quadrar amb el seu àmbit
function clauValida(c, a) {
  if (a === 'club') return RE_CLUB.test(c);
  if (a === 'act') return RE_ACT.test(c);
  if (a === 'pub') return c === 'pb';
  const sid = a.slice(3);
  if (c === 'fs:' + sid) return true;
  const p = c.split(':');
  return p.length === 3 && RESP.includes(p[0]) && p[1] === sid && RE_ID.test(p[2]);
}
// qui hi pot escriure (amb usuari i contrasenya)
function potEscriure(u, c, a) {
  if (a === 'club') return tot(u);
  if (a === 'act' || a === 'pub') return true;
  if (c.startsWith('fs:')) return tot(u);       // la fitxa del carnet: la fa la junta
  if (c.startsWith('vt:')) return false;        // els vots són només del soci
  if (c.startsWith('sg:')) return false;        // i les signatures (les recollides en persona van a fp:, àmbit act)
  if (c.startsWith('cs:')) return false;        // i els consentiments que dona el soci (els del club van amb el soci, so:)
  if (c.startsWith('pd:')) return tot(u);       // la proposta de dades: la junta l'accepta o la rebutja (v5)
  return true;                                  // rs: el personal pot apuntar algú a una sortida
}
// el capità no rep les dades de tresoreria (ni les propostes de dades dels socis)
const filtre = u => (tot(u) ? '' : ` AND substr(clau, 1, 3) NOT IN (${NO_CAPITA.map(p => `'${p}'`).join(', ')})`);
// la generació de les claus del club (puja a cada canvi de claus; 0 = les del principi)
async function genClaus(env) {
  const r = await env.DB.prepare("SELECT v FROM config WHERE k = 'gen'").first();
  return r ? +r.v || 0 : 0;
}
// un aparell amb les claus d'abans no escriu res (ho xifraria amb claus que els altres ja no tenen)
async function mateixaGen(env, g) {
  const ara = await genClaus(env);
  if (ara > 0 && g !== ara) falla(409, 'claus-noves');
}
// el canvi de claus a mig fer (ha de ser el mateix que diu l'aparell)
async function rotacioDe(env, id) {
  const r = await env.DB.prepare("SELECT v FROM config WHERE k = 'rotacio'").first();
  const R = r ? JSON.parse(r.v) : null;
  if (!R || R.id !== id) falla(409, 'rotacio-altra');
  return R;
}
const RE_NOM_CLAU = new RegExp(`^(k:(club|tre)|uk:${ID}|mestra:${ID}|g:${ID}:club)$`);

// massa peticions: n per hora per a una clau
async function comprovaLimit(env, k, n) {
  const r = await env.DB.prepare('SELECT n, fins FROM limits WHERE k = ?').bind(k).first();
  if (r && r.fins > Date.now() && r.n >= n) falla(429, 'massa-intents');
}
async function sumaLimit(env, k) {
  const ara = Date.now();
  await env.DB.prepare(`INSERT INTO limits (k, n, fins) VALUES (?, 1, ?)
    ON CONFLICT(k) DO UPDATE SET n = CASE WHEN limits.fins <= ? THEN 1 ELSE limits.n + 1 END, fins = CASE WHEN limits.fins <= ? THEN excluded.fins ELSE limits.fins END`)
    .bind(k, ara + 3600000, ara, ara).run();
}
async function limit(env, k, n) { await comprovaLimit(env, k, n); await sumaLimit(env, k); }
// un secret del servidor (es fa sol la primera vegada): per a la sal falsa dels usuaris que no existeixen
async function secret(env) {
  const r = await env.DB.prepare("SELECT v FROM config WHERE k = 'secret'").first();
  if (r) return r.v;
  await env.DB.prepare("INSERT OR IGNORE INTO config (k, v) VALUES ('secret', ?)").bind(b64u(crypto.getRandomValues(new Uint8Array(32)))).run();
  return (await env.DB.prepare("SELECT v FROM config WHERE k = 'secret'").first()).v;
}
// l'adreça IP; les IPv6 es compten per xarxa (/64): qui en té una en té milions d'iguals
const ipDe = req => {
  const ip = (req.headers.get('CF-Connecting-IP') || 'local').slice(0, 64);
  if (!ip.includes(':')) return ip;
  const p = ip.split('::'), a = p[0] ? p[0].split(':') : [], b = p.length > 1 && p[1] ? p[1].split(':') : [];
  const tots = p.length > 1 ? [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b] : a;
  return tots.slice(0, 4).map(x => (x || '0').toLowerCase().replace(/^0+(?=.)/, '')).join(':') + '::/64';
};

async function usuari(env, req) {
  const m = (req.headers.get('Authorization') || '').match(/^Club ([a-z0-9]+)\.([A-Za-z0-9_-]{20,})$/);
  if (!m) falla(401, 'sense-sessio');
  const u = await env.DB.prepare('SELECT * FROM usuaris WHERE id = ?').bind(m[1]).first();
  if (!u) falla(401, 'usuari-esborrat');
  if (u.testimoni !== await sha(m[2])) falla(401, 'sessio-caducada');
  if (!u.actiu) falla(403, 'usuari-desactivat');
  const ara = Date.now();
  if (u.darrer < ara - 10 * 60000) await env.DB.prepare('UPDATE usuaris SET darrer = ? WHERE id = ?').bind(ara, u.id).run();
  return u;
}
// el soci entra amb el seu enllaç: «Soci <id>.<testimoni>»
async function soci(env, req) {
  const m = (req.headers.get('Authorization') || '').match(/^Soci ([a-z0-9]+)\.([A-Za-z0-9_-]{20,})$/);
  if (!m) falla(401, 'sense-sessio');
  const a = await env.DB.prepare('SELECT * FROM accessos WHERE id = ?').bind(m[1]).first();
  if (!a || a.testimoni !== await sha(m[2])) falla(401, 'acces-retirat');
  const ara = Date.now();
  if (a.darrer < ara - 10 * 60000) await env.DB.prepare('UPDATE accessos SET darrer = ? WHERE id = ?').bind(ara, a.id).run();
  return a;
}
const jo = u => ({ id: u.id, login: u.login, nom: u.nom, rol: u.rol });
const publica = u => ({ ...jo(u), actiu: !!u.actiu, darrer: u.darrer });

async function llegeix(req) {
  if (+(req.headers.get('Content-Length') || 0) > 30e6) falla(413, 'massa-gran');
  try { return await req.json(); } catch (e) { return falla(400, 'json'); }
}
function validaUsuari(d, nou) {
  if (!d || !RE_ID.test(d.id || '')) falla(400, 'id');
  if (!txt(d.login, 40) || !/^[a-z0-9._-]{2,40}$/.test(d.login)) falla(400, 'login');
  if (!ROLS.includes(d.rol)) falla(400, 'rol');
  if (d.nom !== undefined && !txt(d.nom, 60)) falla(400, 'nom');
  if (nou || d.verif) for (const k of ['sal', 'verif', 'entrada', 'testimoni']) if (!txt(d[k], 4000) || !d[k]) falla(400, k);
}
function validaClaus(l) {
  if (!Array.isArray(l) || l.length > 500) falla(400, 'claus');
  for (const k of l) if (!k || !txt(k.n, 80) || !txt(k.d, 4000) || (k.u !== null && k.u !== undefined && !RE_ID.test(k.u))) falla(400, 'clau');
}
const posaClaus = (env, l) => l.map(k => env.DB.prepare('INSERT INTO claus (nom, usuari, dada) VALUES (?, ?, ?) ON CONFLICT(nom) DO UPDATE SET usuari = excluded.usuari, dada = excluded.dada')
  .bind(k.n, k.u || null, k.d));
// una sola fila amb el seu número de seqüència (la resposta d'un soci)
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
const b64u = b => { const x = b instanceof Uint8Array ? b : new Uint8Array(b); let s = ''; for (let i = 0; i < x.length; i += 0x8000) s += String.fromCharCode.apply(null, x.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const deB64u = t => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((t.length + 3) % 4)); return Uint8Array.from(s, c => c.charCodeAt(0)); };
const uneix = (...l) => { const o = new Uint8Array(l.reduce((a, x) => a + x.length, 0)); let i = 0; for (const x of l) { o.set(x, i); i += x.length; } return o; };
const enc = new TextEncoder();
// la clau VAPID del servidor es fa la primera vegada i es queda a la base de dades del club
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
  return uneix(sal, new Uint8Array([0, 0, 16, 0]), new Uint8Array([as.length]), as, c);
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
    const st = [env.DB.prepare('DELETE FROM bustia WHERE quan < ?').bind(ara - 14 * 86400000)];
    for (let i = 0; i < bus.length; i += 30) {
      const t = bus.slice(i, i + 30);
      st.push(env.DB.prepare(`INSERT INTO bustia (endpoint, quan, dada) VALUES ${t.map(() => '(?, ?, ?)').join(', ')}`).bind(...t.flatMap(s => [s.endpoint, ara, text])));
    }
    await env.DB.batch(st);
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
  if (!d || !txt(d.endpoint, 1000) || !destiValid(env, d.endpoint) || !txt(d.p256dh, 200) || !txt(d.auth, 100)) falla(400, 'subscripcio');
  try { if (deB64u(d.p256dh).length !== 65) falla(400, 'subscripcio'); } catch (e) { falla(400, 'subscripcio'); }
}
// qui: «u:<usuari>» o «s:<accés del soci>»; àmbit: «u» o «so:<soci>»
const desaSub = (env, d, qui, ambit) => env.DB.prepare(`INSERT INTO subscripcions (endpoint, qui, ambit, p256dh, auth, creat) VALUES (?, ?, ?, ?, ?, ?)
  ON CONFLICT(endpoint) DO UPDATE SET qui = excluded.qui, ambit = excluded.ambit, p256dh = excluded.p256dh, auth = excluded.auth`).bind(d.endpoint, qui, ambit, d.p256dh, d.auth, Date.now()).run();
// treu les subscripcions (i el que tenien a la bústia) i les preferències d'algú
const treuDe = (env, qui) => [
  env.DB.prepare('DELETE FROM bustia WHERE endpoint IN (SELECT endpoint FROM subscripcions WHERE qui = ?)').bind(qui),
  env.DB.prepare('DELETE FROM subscripcions WHERE qui = ?').bind(qui),
  env.DB.prepare('DELETE FROM preferencies WHERE qui = ?').bind(qui),
];
// les preferències: quins tipus NO vol rebre
async function filtraPref(env, subs, tipus) {
  if (!TIPUS_AV.includes(tipus) || !subs.length) return subs;
  const qui = [...new Set(subs.map(s => s.qui))];
  const pref = new Map();
  for (let i = 0; i < qui.length; i += 90) {
    const t = qui.slice(i, i + 90);
    const r = await env.DB.prepare(`SELECT qui, dada FROM preferencies WHERE qui IN (${t.map(() => '?').join(',')})`).bind(...t).all();
    for (const x of r.results) { try { pref.set(x.qui, JSON.parse(x.dada)); } catch (e) { /* res */ } }
  }
  return subs.filter(s => !(pref.get(s.qui) || PER_DEFECTE_NO).includes(tipus));
}
function validaNo(no) {
  if (!Array.isArray(no) || no.length > TIPUS_AV.length || !no.every(x => TIPUS_AV.includes(x))) falla(400, 'dades');
  return JSON.stringify([...new Set(no)]);
}
const subsUsuaris = (env, on, ...p) => env.DB.prepare(`SELECT s.* FROM subscripcions s JOIN usuaris u ON s.qui = 'u:' || u.id WHERE u.actiu = 1${on ? ' AND ' + on : ''}`).bind(...p).all().then(r => r.results);
// els socis amb enllaç (només els accessos que encara existeixen)
const subsSocis = env => env.DB.prepare("SELECT s.* FROM subscripcions s JOIN accessos a ON s.qui = 's:' || a.id").all().then(r => r.results);
const sociDe = s => s.ambit.slice(3);
// dels socis, només els que no tenen la fila «<prefix>:<soci>:<p>» (la resposta a la sortida o el vot): no la pot llegir, però sap si hi és
async function senseFila(env, subs, prefix, p) {
  const socis = [...new Set(subs.map(sociDe))];
  const fet = new Set();
  for (let i = 0; i < socis.length; i += 90) {
    const t = socis.slice(i, i + 90);
    const q = await env.DB.prepare(`SELECT clau FROM dades WHERE dada IS NOT NULL AND clau IN (${t.map(() => '?').join(',')})`).bind(...t.map(x => prefix + ':' + x + ':' + p)).all();
    for (const x of q.results) fet.add(x.clau.split(':')[1]);
  }
  return subs.filter(s => !fet.has(sociDe(s)));
}

// ---------------------------------------------------------------- recordatoris programats
// rec = {id, quan, a: 'socis' | 'junta' | 'tots', tipus, titol, text, p?, socis?: [id], cond?: 'sense-resposta' | 'sense-vot'}
function validaRec(x, ara) {
  if (!x || !RE_REC.test(x.id || '') || !Number.isInteger(x.quan) || x.quan < ara - 86400000 || x.quan > ara + 90 * 86400000) falla(400, 'recordatori');
  if (!A_REC.includes(x.a) || !TIPUS_AV.includes(x.tipus) || x.tipus === 'resposta') falla(400, 'recordatori-a');
  if (!txt(x.titol, 80) || !x.titol || !txt(x.text, 240) || !(x.p == null || RE_ID.test(x.p))) falla(400, 'recordatori-text');
  if (!(x.socis == null || (Array.isArray(x.socis) && x.socis.length <= MAX_ACCESSOS && x.socis.every(j => RE_ID.test(j))))) falla(400, 'recordatori-socis');
  if (!(x.cond == null || (['sense-resposta', 'sense-vot'].includes(x.cond) && x.p && x.a === 'socis'))) falla(400, 'recordatori-cond');
  return { a: x.a, tipus: x.tipus, titol: x.titol, text: x.text, p: x.p || null, socis: x.socis || null, cond: x.cond || null };
}
async function enviaRecordatori(env, r) {
  const m = { t: 'avis', tipus: r.tipus, titol: r.titol, text: r.text, p: r.p };
  let subs = [];
  if (r.a === 'junta' || r.a === 'tots') subs = await subsUsuaris(env, r.a === 'junta' ? "u.rol IN ('admin', 'junta')" : '');
  if (r.a === 'socis' || r.a === 'tots') {
    let so = await subsSocis(env);
    if (r.socis) { const q = new Set(r.socis); so = so.filter(s => q.has(sociDe(s))); }
    if (r.cond === 'sense-resposta') so = await senseFila(env, so, 'rs', r.p);
    if (r.cond === 'sense-vot') so = await senseFila(env, so, 'vt', r.p);
    subs = subs.concat(so);
  }
  subs = await filtraPref(env, subs, r.tipus);
  if (!subs.length) return { enviats: 0 };
  return enviaPush(env, subs, m);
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
    const l = (await env.DB.prepare('SELECT id, quan, dada FROM recordatoris WHERE enviat = 0 AND quan <= ? ORDER BY quan LIMIT 40').bind(ara).all()).results;
    if (!l.length) return 0;
    // primer es marquen (dues peticions alhora no els envien dos cops)
    await env.DB.batch(l.map(x => env.DB.prepare('UPDATE recordatoris SET enviat = ? WHERE id = ? AND enviat = 0').bind(ara, x.id)));
    let n = 0;
    for (const x of l) {
      // un recordatori que fa més de dos dies que tocava (ningú no ha obert l'app ni hi ha cron) ja no serveix
      if (x.quan < ara - 2 * 86400000) continue;
      try { n += (await enviaRecordatori(env, JSON.parse(x.dada))).enviats || 0; } catch (e) { /* el següent */ }
    }
    await env.DB.prepare('DELETE FROM recordatoris WHERE enviat > 0 AND enviat < ?').bind(ara - 60 * 86400000).run();
    return n;
  } catch (e) { return 0; }
}

// ---------------------------------------------------------------- còpies de seguretat
// Les files ja van xifrades: la còpia també. Una al dia com a molt (el cron o la primera petició del dia).
async function fesCopia(env) {
  const ara = Date.now();
  const taules = {};
  for (const t of ['dades', 'claus', 'usuaris', 'accessos']) taules[t] = (await env.DB.prepare(`SELECT * FROM ${t}`).all()).results;
  const text = JSON.stringify({ app: APP, versio: VERSIO, quan: ara, gen: await genClaus(env), taules });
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
    await env.DB.prepare('DELETE FROM limits WHERE fins < ?').bind(Date.now()).run();
    await fesCopia(env);
  } catch (e) {
    // es desa l'error (per saber per què no es fan les còpies: per exemple, la base de dades plena)
    try { await env.DB.prepare("INSERT INTO config (k, v) VALUES ('copia-error', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(JSON.stringify({ quan: Date.now(), error: String(e && e.message).slice(0, 200) })).run(); } catch (e2) { /* res */ }
  }
}
async function llegeixCopia(env, id) {
  const r = await env.DB.prepare('SELECT dada FROM copies WHERE id = ? ORDER BY part').bind(id).all();
  if (!r.results.length) falla(404, 'sense-copia');
  return r.results.map(x => x.dada).join('');
}
// tornar a una còpia: les dades del club tornen a ser les de la còpia (amb números nous, perquè tots els aparells les
// tornin a baixar; el que no hi era queda esborrat). Claus: només s'afegeixen les que falten, i només les de ningú o
// d'usuaris que encara existeixen. Usuaris i enllaços dels socis no es toquen: un usuari esborrat o un enllaç retirat
// no tornen (es tornen a crear a mà, si cal).
async function restaura(env, c) {
  if (!c || c.app !== APP || !c.taules || !Array.isArray(c.taules.dades)) falla(400, 'copia');
  // una còpia d'abans d'un canvi de claus va xifrada amb les claus velles: ningú no la podria llegir
  if ((+c.gen || 0) !== await genClaus(env)) falla(409, 'copia-claus-velles');
  const n0 = (await env.DB.prepare('SELECT n FROM comptador WHERE k = 1').first()).n;
  const max = (await env.DB.prepare('SELECT COALESCE(MAX(rowid), 0) AS m FROM dades').first()).m;
  const st = [env.DB.prepare('UPDATE dades SET dada = NULL, seq = ? + rowid').bind(n0)];
  let base = n0 + max + 1;
  const trossos = (l, f) => { const o = []; let t = [], mida = 0; for (const x of l) { const v = f(x), s = JSON.stringify(v).length; if (t.length && mida + s > TROS) { o.push(t); t = []; mida = 0; } t.push(v); mida += s; } if (t.length) o.push(t); return o; };
  const valides = c.taules.dades.filter(x => x && x.dada !== null && typeof x.clau === 'string' && RE_AMBIT.test(x.ambit || '') && clauValida(x.clau, x.ambit));
  for (const t of trossos(valides, x => [x.clau, x.ambit, x.dada])) {
    st.push(env.DB.prepare(`INSERT INTO dades (clau, ambit, seq, dada) SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]'), ? + key, json_extract(value, '$[2]') FROM json_each(?) WHERE true
      ON CONFLICT(clau) DO UPDATE SET seq = excluded.seq, dada = excluded.dada, ambit = excluded.ambit`).bind(base, JSON.stringify(t)));
    base += t.length;
  }
  st.push(env.DB.prepare('UPDATE comptador SET n = ? WHERE k = 1').bind(base));
  const claus = (c.taules.claus || []).filter(x => x && txt(x.nom, 80) && txt(x.dada, 4000) && (x.usuari === null || x.usuari === undefined || RE_ID.test(x.usuari)));
  for (const t of trossos(claus, x => [x.nom, x.usuari || null, x.dada])) {
    st.push(env.DB.prepare(`INSERT OR IGNORE INTO claus (nom, usuari, dada) SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]'), json_extract(value, '$[2]') FROM json_each(?)
      WHERE json_extract(value, '$[1]') IS NULL OR json_extract(value, '$[1]') IN (SELECT id FROM usuaris)`).bind(JSON.stringify(t)));
  }
  await env.DB.batch(st);
  return { files: valides.length };
}

const RUTES = {
  // ---------------------------------------------------------------- públiques
  'GET /': async env => {
    let iniciat = false;
    try { iniciat = !!(await env.DB.prepare('SELECT id FROM usuaris LIMIT 1').first()); } catch (e) { /* encara sense taules */ }
    return { app: APP, versio: VERSIO, iniciat };
  },
  // el primer administrador (només un cop; si l'app ha creat el servidor, amb la clau d'inici que hi va posar)
  'POST /inicia': async (env, req) => {
    if (env.CLAU_INICI && req.headers.get('X-Inici') !== env.CLAU_INICI) falla(403, 'clau-inici');
    if (await env.DB.prepare('SELECT id FROM usuaris LIMIT 1').first()) falla(409, 'ja-iniciat');
    const d = await llegeix(req);
    const u = d.usuari;
    validaUsuari(u, true);
    if (u.rol !== 'admin') falla(400, 'rol');
    validaClaus(d.claus || []);
    await env.DB.batch([
      env.DB.prepare('INSERT INTO usuaris (id, login, nom, rol, sal, verif, entrada, testimoni) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(u.id, u.login, u.nom || '', 'admin', u.sal, await sha(u.verif), u.entrada, await sha(u.testimoni)),
      ...posaClaus(env, d.claus || []),
    ]);
    return { ok: true };
  },
  // la sal per derivar la contrasenya (si l'usuari no existeix, una de falsa però sempre la mateixa)
  // (té la mateixa forma que una de bona: 16 octets en base64, derivats d'un secret del servidor)
  'POST /sal': async (env, req) => {
    const { login } = await llegeix(req);
    if (!txt(login, 40)) falla(400, 'login');
    const u = await env.DB.prepare('SELECT sal FROM usuaris WHERE login = ?').bind(login.toLowerCase()).first();
    if (u) return { sal: u.sal };
    const h = await crypto.subtle.digest('SHA-256', enc.encode('fals:' + login.toLowerCase() + ':' + await secret(env)));
    return { sal: btoa(String.fromCharCode(...new Uint8Array(h).slice(0, 16))) };
  },
  // entrar: el servidor només rep una prova derivada de la contrasenya i torna el «sobre» xifrat de l'usuari.
  // Massa intents fallits des d'una adreça IP (en general, o per a un usuari): s'espera una hora. El compte no es bloqueja
  // (algú de fora no pot deixar l'administrador sense entrar) i un usuari que no existeix respon igual que un que sí.
  'POST /entra': async (env, req) => {
    const { login, verif } = await llegeix(req);
    if (!txt(login, 40) || !txt(verif, 200)) falla(400, 'dades');
    const ip = ipDe(req), kIp = 'entra:' + ip, kU = 'entra:' + ip + ':' + login.toLowerCase(), kL = 'entra-u:' + login.toLowerCase();
    await comprovaLimit(env, kIp, MAX_ENTRA_IP);
    await comprovaLimit(env, kU, MAX_ENTRA);
    await comprovaLimit(env, kL, MAX_ENTRA_USUARI);
    const u = await env.DB.prepare('SELECT * FROM usuaris WHERE login = ?').bind(login.toLowerCase()).first();
    const prova = await sha(verif);
    if (!u || u.verif !== prova) {
      await sumaLimit(env, kIp); await sumaLimit(env, kU); await sumaLimit(env, kL);
      falla(401, 'contrasenya');
    }
    if (!u.actiu) falla(403, 'usuari-desactivat');
    await env.DB.prepare('UPDATE usuaris SET intents = 0, bloqueig = 0, darrer = ? WHERE id = ?').bind(Date.now(), u.id).run();
    return { id: u.id, rol: u.rol, entrada: u.entrada };
  },

  // ---------------------------------------------------------------- amb sessió
  // canvis des de «des», les claus de l'usuari i qui és
  'GET /sinc': async (env, req, u) => {
    const des = Math.max(0, parseInt(new URL(req.url).searchParams.get('des') || '0', 10) || 0);
    const n = await env.DB.prepare('SELECT n FROM comptador WHERE k = 1').first();
    const r = await env.DB.prepare(`SELECT clau, ambit, seq, dada FROM dades WHERE seq > ? AND seq <= ?${filtre(u)} ORDER BY seq LIMIT ${PAGINA}`).bind(des, n.n).all();
    // admin i junta reben totes les claus (xifrades: només les obre qui té la mestra); el capità, només les seves
    const claus = tot(u) ? await env.DB.prepare('SELECT nom, usuari, dada FROM claus').all() : await env.DB.prepare('SELECT nom, usuari, dada FROM claus WHERE usuari = ?').bind(u.id).all();
    const files = r.results.map(x => ({ c: x.clau, a: x.ambit, s: x.seq, d: x.dada }));
    return { jo: jo(u), dades: files, mes: files.length === PAGINA, fins: files.length === PAGINA ? files[files.length - 1].s : n.n,
      claus: claus.results.map(k => ({ n: k.nom, u: k.usuari, d: k.dada })), gen: await genClaus(env) };
  },
  // desa canvis: [{c: clau, a: àmbit, d: dada xifrada o null (esborrat), h: descripció xifrada per a l'historial o null}]
  'POST /sinc': async (env, req, u) => {
    const { dades, gen } = await llegeix(req);
    if (!Array.isArray(dades) || !dades.length || dades.length > 100) falla(400, 'dades');
    await mateixaGen(env, gen);
    await limit(env, 'sinc:' + u.id, MAX_SINC);
    const vist = new Map();
    for (const x of dades) {
      if (!x || !txt(x.c, 120) || !RE_AMBIT.test(x.a || '') || !(x.d === null || txt(x.d, 2e6)) || !(x.h == null || txt(x.h, 4000))) falla(400, 'registre');
      if (!clauValida(x.c, x.a)) falla(400, 'clau-ambit');
      if (!potEscriure(u, x.c, x.a)) falla(403, 'ambit:' + x.a);
      vist.set(x.c, x);
    }
    const l = [...vist.values()];
    // tot en una transacció: el comptador i les files, perquè ningú no vegi un número abans que les dades anteriors
    const L = l.length, ara = Date.now();
    const SEQ = '(SELECT n FROM comptador WHERE k = 1) - ?';
    const st = [env.DB.prepare('UPDATE comptador SET n = n + ? WHERE k = 1').bind(L)];
    const files = l.map((x, i) => ({ ...x, r: L - 1 - i }));
    for (let i = 0; i < files.length; i += 25) {
      const t = files.slice(i, i + 25);
      // una clau no pot canviar d'àmbit
      st.push(env.DB.prepare(`INSERT INTO dades (clau, ambit, seq, dada) VALUES ${t.map(() => `(?, ?, ${SEQ}, ?)`).join(', ')}
        ON CONFLICT(clau) DO UPDATE SET seq = excluded.seq, dada = excluded.dada WHERE dades.ambit = excluded.ambit`).bind(...t.flatMap(x => [x.c, x.a, x.r, x.d])));
    }
    const amb = files.filter(x => x.h);
    for (let i = 0; i < amb.length; i += 16) {
      const t = amb.slice(i, i + 16);
      st.push(env.DB.prepare(`INSERT INTO historial (seq, quan, usuari, ambit, clau, descr) VALUES ${t.map(() => `(${SEQ}, ?, ?, ?, ?, ?)`).join(', ')}`)
        .bind(...t.flatMap(x => [x.r, ara, u.id, x.a, x.c, x.h])));
    }
    st.push(env.DB.prepare('SELECT n FROM comptador WHERE k = 1'));
    const res = await env.DB.batch(st);
    return { seq: res[res.length - 1].results[0].n };
  },
  // darrers canvis (el capità no veu els de tresoreria)
  'GET /historial': async (env, req, u) => {
    const abans = parseInt(new URL(req.url).searchParams.get('abans') || '0', 10) || Number.MAX_SAFE_INTEGER;
    const r = await env.DB.prepare(`SELECT id, quan, usuari, ambit, clau, descr FROM historial WHERE id < ?${filtre(u)} ORDER BY id DESC LIMIT 100`).bind(abans).all();
    const ids = [...new Set(r.results.map(x => x.usuari))];
    const noms = ids.length ? (await env.DB.prepare(`SELECT id, login, nom FROM usuaris WHERE id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all()).results : [];
    return { canvis: r.results.map(x => ({ id: x.id, q: x.quan, u: x.usuari, a: x.ambit, c: x.clau, h: x.descr })), usuaris: Object.fromEntries(noms.map(x => [x.id, x.nom || x.login])) };
  },
  // canviar la pròpia contrasenya (el sobre xifrat torna a fer-se a l'aparell). Amb un testimoni nou (versió 3), les
  // sessions obertes als altres aparells es tanquen.
  'POST /contrasenya': async (env, req, u) => {
    const d = await llegeix(req);
    for (const k of ['sal', 'verif', 'entrada']) if (!txt(d[k], 4000) || !d[k]) falla(400, k);
    // la contrasenya d'ara (versió 6): amb només la sessió no es pot canviar (amb límit, com entrar)
    if (!txt(d.vell, 200) || !d.vell) falla(400, 'vell');
    await comprovaLimit(env, 'contrasenya:' + u.id, MAX_ENTRA);
    if (await sha(d.vell) !== u.verif) { await sumaLimit(env, 'contrasenya:' + u.id); falla(403, 'contrasenya-vella'); }
    if (d.testimoni !== undefined && (!txt(d.testimoni, 200) || d.testimoni.length < 20)) falla(400, 'testimoni');
    if (d.testimoni) await env.DB.prepare('UPDATE usuaris SET sal = ?, verif = ?, entrada = ?, testimoni = ? WHERE id = ?').bind(d.sal, await sha(d.verif), d.entrada, await sha(d.testimoni), u.id).run();
    else await env.DB.prepare('UPDATE usuaris SET sal = ?, verif = ?, entrada = ? WHERE id = ?').bind(d.sal, await sha(d.verif), d.entrada, u.id).run();
    return { ok: true };
  },
  // la clau de tresoreria, si un servidor d'abans no en té (la junta): mai no en substitueix cap ni en toca d'altres
  'POST /claus': async (env, req, u) => {
    if (!tot(u)) falla(403, 'nomes-junta');
    const d = await llegeix(req);
    validaClaus(d.claus || []);
    if ((d.claus || []).some(k => k.n !== 'k:tre' || k.u)) falla(403, 'clau');
    if ((d.claus || []).length) await env.DB.batch(d.claus.map(k => env.DB.prepare('INSERT INTO claus (nom, usuari, dada) VALUES (?, NULL, ?) ON CONFLICT(nom) DO NOTHING').bind(k.n, k.d)));
    return { ok: true };
  },

  // ---------------------------------------------------------------- enllaços dels socis (només admin i junta)
  // El nom del soci no es guarda (el servidor només sap l'identificador).
  'GET /accessos': async (env, req, u) => {
    if (!tot(u)) falla(403, 'nomes-junta');
    const r = await env.DB.prepare("SELECT id, soci, '' AS nom, creat, darrer FROM accessos ORDER BY creat").all();
    return { accessos: r.results };
  },
  'POST /accessos': async (env, req, u) => {
    if (!tot(u)) falla(403, 'nomes-junta');
    const d = await llegeix(req);
    if (!d || !RE_ID.test(d.id || '') || !RE_ID.test(d.soci || '') || !txt(d.testimoni, 200) || d.testimoni.length < 20 || !(d.nom === undefined || txt(d.nom, 60))) falla(400, 'dades');
    // l'enllaç porta la clau dels socis: amb les claus d'abans no serviria
    await mateixaGen(env, d.gen);
    const n =await env.DB.prepare('SELECT COUNT(*) AS n FROM accessos').first();
    if (n.n >= MAX_ACCESSOS) falla(409, 'massa-accessos');
    await env.DB.prepare("INSERT INTO accessos (id, soci, testimoni, nom, creat) VALUES (?, ?, ?, '', ?)").bind(d.id, d.soci, await sha(d.testimoni), Date.now()).run();
    return { ok: true };
  },
  'POST /accessos/esborra': async (env, req, u) => {
    if (!tot(u)) falla(403, 'nomes-junta');
    const { id } = await llegeix(req);
    if (!RE_ID.test(id || '')) falla(400, 'id');
    await env.DB.batch([env.DB.prepare('DELETE FROM accessos WHERE id = ?').bind(id), ...treuDe(env, 's:' + id)]);
    return { ok: true };
  },
  // el que veu el soci: el que és públic del club i el seu àmbit
  'GET /soci/sinc': async (env, req, a) => {
    const des = Math.max(0, parseInt(new URL(req.url).searchParams.get('des') || '0', 10) || 0);
    const n = await env.DB.prepare('SELECT n FROM comptador WHERE k = 1').first();
    const r = await env.DB.prepare(`SELECT clau, ambit, seq, dada FROM dades WHERE ambit IN ('pub', ?) AND seq > ? AND seq <= ? ORDER BY seq LIMIT ${PAGINA}`).bind('so:' + a.soci, des, n.n).all();
    const files = r.results.map(x => ({ c: x.clau, a: x.ambit, s: x.seq, d: x.dada }));
    return { jo: { soci: a.soci }, dades: files, mes: files.length === PAGINA, fins: files.length === PAGINA ? files[files.length - 1].s : n.n };
  },
  // la resposta del soci (xifrada): «rs|sg|vt|cs:<soci>:<id>»
  'POST /soci/resposta': async (env, req, a) => {
    const { c, d } = await llegeix(req);
    const p = typeof c === 'string' ? c.split(':') : [];
    if (!txt(c, 120) || p.length !== 3 || !RESP.includes(p[0]) || p[1] !== a.soci || !RE_ID.test(p[2])) falla(400, 'clau');
    if (!(d === null || txt(d, MAXD[p[0]]))) falla(400, 'dada');
    await limit(env, 'resp:' + a.id, MAX_RESPOSTES);
    // una fila nova: com a molt MAXF de cada tipus per soci (que ningú no pugui omplir la base de dades del club)
    if (!(await env.DB.prepare('SELECT 1 AS x FROM dades WHERE clau = ?').bind(c).first())) {
      const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM dades WHERE ambit = ? AND substr(clau, 1, 3) = ?').bind('so:' + a.soci, p[0] + ':').first();
      if (n.n >= MAXF[p[0]]) falla(409, 'massa-respostes');
    }
    const seq = await desaFila(env, c, 'so:' + a.soci, d);
    // avís al personal que ho tingui activat (sense noms: el servidor no els sap)
    if (p[0] === 'rs' && d !== null) {
      const subs = await filtraPref(env, await subsUsuaris(env, ''), 'resposta');
      if (subs.length) await enviaPush(env, subs, { t: 'resposta', p: p[2] });
    }
    return { seq };
  },
  // el soci, en aquest aparell: la subscripció va lligada al seu accés (si se li retira, s'esborra)
  'POST /soci/push': async (env, req, a) => {
    const d = await llegeix(req);
    validaSub(env, d);
    await desaSub(env, d, 's:' + a.id, 'so:' + a.soci);
    return { ok: true };
  },
  'POST /soci/preferencies': async (env, req, a) => {
    const d = await llegeix(req);
    await env.DB.prepare('INSERT INTO preferencies (qui, dada) VALUES (?, ?) ON CONFLICT(qui) DO UPDATE SET dada = excluded.dada').bind('s:' + a.id, validaNo(d.no)).run();
    return { ok: true };
  },
  'GET /soci/preferencies': async (env, req, a) => {
    const r = await env.DB.prepare('SELECT dada FROM preferencies WHERE qui = ?').bind('s:' + a.id).first();
    return { no: r ? JSON.parse(r.dada) : PER_DEFECTE_NO };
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
    await env.DB.batch([env.DB.prepare('DELETE FROM subscripcions WHERE endpoint = ?').bind(endpoint), env.DB.prepare('DELETE FROM bustia WHERE endpoint = ?').bind(endpoint)]);
    return { ok: true };
  },
  // un usuari del club (junta, capità...), en aquest aparell
  'POST /push/subscriu': async (env, req, u) => {
    const d = await llegeix(req);
    validaSub(env, d);
    await desaSub(env, d, 'u:' + u.id, 'u');
    return { ok: true };
  },
  'POST /push/preferencies': async (env, req, u) => {
    const d = await llegeix(req);
    await env.DB.prepare('INSERT INTO preferencies (qui, dada) VALUES (?, ?) ON CONFLICT(qui) DO UPDATE SET dada = excluded.dada').bind('u:' + u.id, validaNo(d.no)).run();
    return { ok: true };
  },
  'GET /push/preferencies': async (env, req, u) => {
    const r = await env.DB.prepare('SELECT dada FROM preferencies WHERE qui = ?').bind('u:' + u.id).first();
    return { no: r ? JSON.parse(r.dada) : PER_DEFECTE_NO };
  },
  // ara mateix: sortida nova, canvi, sortida anul·lada, avís al taulell, enquesta nova -> els socis i el personal (menys qui l'envia)
  'POST /push/envia': async (env, req, u) => {
    const d = await llegeix(req);
    if (!TIPUS_ARA.includes(d.tipus) || !txt(d.titol, 80) || !d.titol || !txt(d.text, 240) || !(d.p == null || RE_ID.test(d.p))) falla(400, 'dades');
    await limit(env, 'envia:' + u.id, MAX_ENVIA);
    const subs = await filtraPref(env, [...await subsSocis(env), ...(await subsUsuaris(env, 'u.id != ?', u.id))], d.tipus);
    const r = await enviaPush(env, subs, { t: 'avis', tipus: d.tipus, titol: d.titol, text: d.text, p: d.p || null });
    return { ...r, subscrits: subs.length };
  },
  // els recordatoris del club (només admin i junta, versió 6; tots els aparells calculen la mateixa llista): la llista sencera
  // substitueix la d'abans (els que ja s'han enviat no es tornen a enviar)
  'POST /recordatoris': async (env, req, u) => {
    if (!tot(u)) falla(403, 'nomes-junta');
    const d = await llegeix(req);
    if (!Array.isArray(d.llista) || d.llista.length > 200) falla(400, 'dades');
    const ara = Date.now();
    const files = d.llista.map(x => [x.id, x.quan, JSON.stringify(validaRec(x, ara))]);
    const st = [env.DB.prepare('DELETE FROM recordatoris WHERE enviat = 0')];
    for (let i = 0; i < files.length; i += 25) {
      const t = files.slice(i, i + 25);
      st.push(env.DB.prepare(`INSERT INTO recordatoris (id, quan, dada) VALUES ${t.map(() => '(?, ?, ?)').join(', ')} ON CONFLICT(id) DO NOTHING`).bind(...t.flat()));
    }
    await env.DB.batch(st);
    const pend = await env.DB.prepare('SELECT COUNT(*) AS n FROM recordatoris WHERE enviat = 0').first();
    return { ok: true, pendents: pend.n };
  },
  // quants n'hi ha de programats i quants s'han enviat els darrers 7 dies
  'GET /recordatoris': async (env, req, u) => {
    if (!tot(u)) falla(403, 'nomes-junta');
    const r = await env.DB.prepare('SELECT id, quan, enviat, dada FROM recordatoris WHERE enviat = 0 OR enviat > ? ORDER BY quan LIMIT 400').bind(Date.now() - 7 * 86400000).all();
    return { recordatoris: r.results.map(x => { const d = JSON.parse(x.dada); return { id: x.id, quan: x.quan, enviat: x.enviat, a: d.a, tipus: d.tipus, titol: d.titol, text: d.text }; }) };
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

  // ---------------------------------------------------------------- canvi de claus (administradors, versió 5)
  // 1) /rotacio/inicia  2) /rotacio/claus (les claus noves, embolicades per a cada usuari)  3) /rotacio/dades (cada fila
  // tornada a xifrar, amb el número de la fila d'on surt)  4) /rotacio/acaba: si alguna fila ha canviat mentrestant (o n'hi
  // ha de noves), torna la llista per tornar-les a preparar; si no, ho canvia tot de cop. Fins aquí, res del club no s'ha tocat.
  'GET /rotacio': async (env, req, u) => {
    if (u.rol !== 'admin') falla(403, 'nomes-admin');
    const r = await env.DB.prepare("SELECT v FROM config WHERE k = 'rotacio'").first();
    const claus = (await env.DB.prepare('SELECT nom, usuari, dada FROM rotacio_claus').all()).results;
    const files = (await env.DB.prepare('SELECT clau, base FROM rotacio').all()).results;
    return { gen: await genClaus(env), rotacio: r ? JSON.parse(r.v) : null,
      claus: claus.map(k => ({ n: k.nom, u: k.usuari, d: k.dada })), files: files.map(x => ({ c: x.clau, b: x.base })) };
  },
  'POST /rotacio/inicia': async (env, req, u) => {
    if (u.rol !== 'admin') falla(403, 'nomes-admin');
    const d = await llegeix(req);
    if (!RE_ID.test(d.id || '')) falla(400, 'id');
    const r = await env.DB.prepare("SELECT v FROM config WHERE k = 'rotacio'").first();
    const ara = r ? JSON.parse(r.v) : null;
    if (ara && ara.id === d.id) return ara;
    if (ara && !d.substitueix) falla(409, 'rotacio-en-curs');
    const nova = { id: d.id, gen: (await genClaus(env)) + 1, quan: Date.now(), qui: u.id };
    await env.DB.batch([env.DB.prepare('DELETE FROM rotacio'), env.DB.prepare('DELETE FROM rotacio_claus'),
      env.DB.prepare("INSERT INTO config (k, v) VALUES ('rotacio', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(JSON.stringify(nova))]);
    return nova;
  },
  'POST /rotacio/claus': async (env, req, u) => {
    if (u.rol !== 'admin') falla(403, 'nomes-admin');
    const d = await llegeix(req);
    await rotacioDe(env, d.id);
    validaClaus(d.claus || []);
    if ((d.claus || []).some(k => !RE_NOM_CLAU.test(k.n))) falla(400, 'clau');
    if ((d.claus || []).length) await env.DB.batch(d.claus.map(k => env.DB.prepare('INSERT INTO rotacio_claus (nom, usuari, dada) VALUES (?, ?, ?) ON CONFLICT(nom) DO UPDATE SET usuari = excluded.usuari, dada = excluded.dada').bind(k.n, k.u || null, k.d)));
    return { ok: true };
  },
  'POST /rotacio/dades': async (env, req, u) => {
    if (u.rol !== 'admin') falla(403, 'nomes-admin');
    const d = await llegeix(req);
    await rotacioDe(env, d.id);
    if (!Array.isArray(d.dades) || !d.dades.length || d.dades.length > 100) falla(400, 'dades');
    for (const x of d.dades) {
      if (!x || !txt(x.c, 120) || !RE_AMBIT.test(x.a || '') || !clauValida(x.c, x.a) || !Number.isInteger(x.b) || x.b < 0 || !txt(x.d, 2e6) || !x.d) falla(400, 'registre');
    }
    const st = [];
    for (let i = 0; i < d.dades.length; i += 25) {
      const t = d.dades.slice(i, i + 25);
      st.push(env.DB.prepare(`INSERT INTO rotacio (clau, ambit, base, dada) VALUES ${t.map(() => '(?, ?, ?, ?)').join(', ')}
        ON CONFLICT(clau) DO UPDATE SET ambit = excluded.ambit, base = excluded.base, dada = excluded.dada`).bind(...t.flatMap(x => [x.c, x.a, x.b, x.d])));
    }
    await env.DB.batch(st);
    return { ok: true };
  },
  'POST /rotacio/acaba': async (env, req, u) => {
    if (u.rol !== 'admin') falla(403, 'nomes-admin');
    const d = await llegeix(req);
    const R = await rotacioDe(env, d.id);
    const PEND = `SELECT d.clau FROM dades d LEFT JOIN rotacio r ON r.clau = d.clau WHERE d.dada IS NOT NULL AND (r.clau IS NULL OR r.base != d.seq OR r.ambit != d.ambit)`;
    const SENSE = `SELECT u.id FROM usuaris u WHERE u.actiu = 1 AND (NOT EXISTS (SELECT 1 FROM rotacio_claus WHERE nom = 'g:' || u.id || ':club')
      OR NOT EXISTS (SELECT 1 FROM rotacio_claus WHERE nom = 'uk:' || u.id) OR (u.rol != 'capita' AND NOT EXISTS (SELECT 1 FROM rotacio_claus WHERE nom = 'mestra:' || u.id)))`;
    const comprova = async () => {
      const p = (await env.DB.prepare(PEND + ' LIMIT 300').all()).results.map(x => x.clau);
      if (p.length) return resposta({ error: 'rotacio-pendent', pendents: p }, 409);
      const s = (await env.DB.prepare(SENSE + ' LIMIT 100').all()).results.map(x => x.id);
      if (s.length) return resposta({ error: 'rotacio-usuaris', usuaris: s }, 409);
      const k = await env.DB.prepare("SELECT COUNT(*) AS n FROM rotacio_claus WHERE nom IN ('k:club', 'k:tre')").first();
      if (k.n !== 2) return resposta({ error: 'rotacio-claus' }, 409);
      return null;
    };
    const no = await comprova();
    if (no) return no;
    // tot en una transacció: si mentrestant algú ha escrit una fila (la guarda falla), no es fa res i es torna la llista
    const GUARDA = q => env.DB.prepare(`INSERT INTO comptador (k, n) SELECT 1, 0 WHERE EXISTS (${q})`);
    const st = [
      GUARDA(PEND), GUARDA(SENSE),
      env.DB.prepare('UPDATE dades SET dada = (SELECT r.dada FROM rotacio r WHERE r.clau = dades.clau), seq = (SELECT n FROM comptador WHERE k = 1) + rowid WHERE dada IS NOT NULL'),
      env.DB.prepare('UPDATE comptador SET n = n + (SELECT COALESCE(MAX(rowid), 0) FROM dades) + 1 WHERE k = 1'),
      // només les claus d'usuaris actius (i la mestra, només de qui no és capità); la UK de cadascú es guarda sempre
      env.DB.prepare(`DELETE FROM rotacio_claus WHERE (usuari IS NOT NULL AND usuari NOT IN (SELECT id FROM usuaris WHERE actiu = 1))
        OR (nom LIKE 'uk:%' AND substr(nom, 4) NOT IN (SELECT id FROM usuaris)) OR (nom LIKE 'mestra:%' AND usuari IN (SELECT id FROM usuaris WHERE rol = 'capita'))`),
      env.DB.prepare('DELETE FROM claus'),
      env.DB.prepare('INSERT INTO claus (nom, usuari, dada) SELECT nom, usuari, dada FROM rotacio_claus'),
      // els enllaços dels socis porten la clau d'abans: fora tots (i les seves subscripcions); l'app en fa de nous
      ...(d.accessos === false ? [] : [
        env.DB.prepare("DELETE FROM bustia WHERE endpoint IN (SELECT endpoint FROM subscripcions WHERE qui LIKE 's:%')"),
        env.DB.prepare("DELETE FROM subscripcions WHERE qui LIKE 's:%'"),
        env.DB.prepare("DELETE FROM preferencies WHERE qui LIKE 's:%'"),
        env.DB.prepare('DELETE FROM accessos')]),
      env.DB.prepare("INSERT INTO config (k, v) VALUES ('gen', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(String(R.gen)),
      env.DB.prepare("DELETE FROM config WHERE k = 'rotacio'"),
      env.DB.prepare('DELETE FROM rotacio'), env.DB.prepare('DELETE FROM rotacio_claus'),
    ];
    try { await env.DB.batch(st); } catch (e) {
      const no2 = await comprova();
      if (no2) return no2;
      throw e;
    }
    // una còpia de seguretat amb les claus noves (les d'abans ja no es poden fer servir)
    try { await fesCopia(env); } catch (e) { /* ja la farà el cron */ }
    return { ok: true, gen: R.gen };
  },
  'POST /rotacio/anulla': async (env, req, u) => {
    if (u.rol !== 'admin') falla(403, 'nomes-admin');
    const d = await llegeix(req);
    await rotacioDe(env, d.id);
    await env.DB.batch([env.DB.prepare('DELETE FROM rotacio'), env.DB.prepare('DELETE FROM rotacio_claus'), env.DB.prepare("DELETE FROM config WHERE k = 'rotacio'")]);
    return { ok: true };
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
    if ((d.claus || []).length) await mateixaGen(env, d.gen);
    const altre = await env.DB.prepare('SELECT id FROM usuaris WHERE login = ? AND id != ?').bind(x.login, x.id).first();
    if (altre) falla(409, 'login-repetit');
    const actiu = x.actiu === false ? 0 : 1;
    if (vell && vell.rol === 'admin' && (x.rol !== 'admin' || !actiu)) {
      const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM usuaris WHERE rol = 'admin' AND actiu = 1 AND id != ?").bind(x.id).first();
      if (!n.n) falla(409, 'darrer-admin');
    }
    const st = [];
    if (!vell) {
      st.push(env.DB.prepare('INSERT INTO usuaris (id, login, nom, rol, sal, verif, entrada, testimoni, actiu) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(x.id, x.login, x.nom || '', x.rol, x.sal, await sha(x.verif), x.entrada, await sha(x.testimoni), actiu));
    } else {
      st.push(env.DB.prepare('UPDATE usuaris SET login = ?, nom = ?, rol = ?, actiu = ? WHERE id = ?').bind(x.login, x.nom || '', x.rol, actiu, x.id));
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
    const x = await env.DB.prepare('SELECT rol, actiu FROM usuaris WHERE id = ?').bind(id).first();
    if (!x) falla(404, 'id');
    if (x.rol === 'admin') {
      const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM usuaris WHERE rol = 'admin' AND actiu = 1 AND id != ?").bind(id).first();
      if (!n.n) falla(409, 'darrer-admin');
    }
    await env.DB.batch([
      env.DB.prepare('DELETE FROM usuaris WHERE id = ?').bind(id),
      env.DB.prepare('DELETE FROM claus WHERE usuari = ? OR nom = ? OR nom = ?').bind(id, 'uk:' + id, 'mestra:' + id),
      ...treuDe(env, 'u:' + id),
    ]);
    return { ok: true };
  },
};

const PUBLIQUES = ['GET /', 'POST /inicia', 'POST /sal', 'POST /entra', 'GET /push/clau', 'GET /push/bustia', 'POST /push/surt'];
const TAULES = [...ESQUEMA, ...MIGRA];
let migrat = false;
export default {
  async fetch(req, env, ctx) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const url = new URL(req.url);
    const nom = req.method + ' ' + (url.pathname.replace(/\/+$/, '') || '/');
    const ruta = RUTES[nom];
    if (!ruta) return resposta({ error: 'ruta' }, 404);
    try {
      if (!migrat && nom !== 'GET /') { await env.DB.batch(TAULES.map(s => env.DB.prepare(s))); migrat = true; }
      const u = PUBLIQUES.includes(nom) ? null : nom.startsWith(req.method + ' /soci/') ? await soci(env, req) : await usuari(env, req);
      const r = await ruta(env, req, u);
      if (u && ctx && ctx.waitUntil) ctx.waitUntil((u.rol ? copiaSiCal(env) : Promise.resolve()).then(() => enviaRecordatoris(env, false)));
      return r instanceof Response ? r : resposta(r);
    } catch (e) {
      if (e instanceof Err) return resposta({ error: e.codi }, e.estat);
      if (/no such table/.test(String(e && e.message))) return resposta({ error: 'sense-iniciar' }, 503);
      return resposta({ error: 'intern' }, 500);
    }
  },
  // amb el «Cron Trigger» (cada mitja hora), la còpia i els recordatoris es fan encara que ningú no obri l'app
  async scheduled(ev, env, ctx) {
    try { await env.DB.batch(TAULES.map(s => env.DB.prepare(s))); } catch (e) { return; }
    ctx.waitUntil(copiaSiCal(env).then(() => enviaRecordatoris(env, true)));
  },
};
