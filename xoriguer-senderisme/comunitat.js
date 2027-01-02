/* Xoriguer Senderisme — comunitat lleugera (servidor: Worker de api.xoriguer.dev, /api/sender/*).
 * Sense comptes ni correu: cada mòbil té un codi secret (es crea el primer cop que publiques o valores).
 * El servidor només en guarda el resum (SHA-256): amb el codi recuperes les teves rutes en un altre mòbil.
 * Si el servidor no respon (sense cobertura o bloquejos), l'app funciona igual amb els senders d'OSM i les teves rutes. */
'use strict';

// proves en local: localStorage xs.apiProves = '/__api/sender' (scripts/serve.mjs ho passa al Worker de wrangler dev)
const API = (location.hostname === 'localhost' && localStorage.getItem('xs.apiProves')) || 'https://api.xoriguer.dev/api/sender';
const ALFA = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';   // sense 0/O/1/I/L
function nouCodi() {
  const b = crypto.getRandomValues(new Uint8Array(20));
  return [...b].map((x) => ALFA[x % ALFA.length]).join('');
}
const codiBonic = (c) => (c || '').match(/.{1,5}/g).join('-');
const netejaCodi = (s) => String(s || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
function jo(crea) {
  let c = llegeix('comunitat', null);
  if (!c && crea) { c = { secret: nouCodi(), sobrenom: AJ.sobrenom || '' }; guarda('comunitat', c); }
  return c;
}

async function api(cami, opt = {}, ms = 15000) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try {
    const o = Object.assign({ signal: ctl.signal }, opt);
    if (opt.json) { o.method = o.method || 'POST'; o.body = JSON.stringify(opt.json); o.headers = Object.assign({ 'Content-Type': 'application/json' }, opt.headers); delete o.json; }
    const r = await fetch(API + cami, o);
    let j = null; try { j = await r.json(); } catch (e) { /* */ }
    if (!r.ok) { const e = new Error((j && j.error) || 'HTTP ' + r.status); e.status = r.status; throw e; }
    return j;
  } finally { clearTimeout(t); }
}
const errText = (e) => (e && e.name === 'AbortError') || /Failed to fetch|NetworkError|Load failed/i.test(String(e && e.message))
  ? T_('No es pot connectar amb el servidor de la comunitat. Torna-ho a provar més tard.')
  : e && e.message === 'massa' ? T_('Has arribat al límit d\'avui per a aquesta acció. Torna-ho a provar demà.')
    : e && e.message === 'sobrenom' ? T_('Aquest sobrenom no es pot fer servir perquè es confondria amb el de l\'app. Tria\'n un altre a Ajustos.')
    : e && (e.message === 'massa-gran' || e.message === 'foto') ? T_('La ruta o alguna foto és massa gran per publicar-la.')
    : e && e.message === 'denunciada' ? T_('Aquesta ruta està en revisió.')
      : e && e.message && !/^[a-z-]+$/.test(e.message) ? e.message
      : T_('El servidor de la comunitat ha dit que no ({e}).', { e: e && e.message });

/** Treu el tros del principi i del final que és a menys de `m` metres del punt d'inici i del d'arribada.
 *  { pts, aprop(p) } o null si no quedaria prou ruta. */
function amagaExtrems(pts, m) {
  const a = pts[0], b = pts[pts.length - 1];
  const prop = (p, q) => RUTA.dist(p[0], p[1], q[0], q[1]) < m;
  let i = 0, j = pts.length - 1;
  while (i < j && prop(pts[i], a)) i++;
  while (j > i && prop(pts[j], b)) j--;
  if (j - i < 2) return null;
  const tros = pts.slice(i, j + 1);   // sense cap punt de dins dels cercles
  if (tros.length < 2 || RUTA.xifres(tros).m < 300) return null;
  return { pts: tros, aprop: (p) => prop([p.lat, p.lon], a) || prop([p.lat, p.lon], b) };
}

/** Abans de publicar: si a la comunitat ja hi ha una ruta gairebé igual, ho diu i proposa mirar-la
 *  (millor una nota o una valoració que una ruta repetida). Retorna true si cal publicar. */
async function comprovaRepetida(r) {
  if (r.idRemot) return true;   // ja és publicada: és una actualització
  let rs = [];
  try {
    const b = RUTA.caixa(r.pts), m = 0.01;
    rs = await COM.cerca(b[0] - m, b[1] - m, b[2] + m, b[3] + m);
  } catch (e) { return true; }   // sense servidor: el servidor dirà què
  const x = RUTA.xifres(r.pts), meu = (llegeix('comunitat', null) || {}).secret;
  const rep = rs.find((c) => c.prev && RUTA.repetida(RUTA.limita(r.pts, 80).map((p) => [p[0], p[1]]), x.m, c.prev, c.m));
  if (!rep) return true;
  const tria = await confirma(T_('A la comunitat ja hi ha una ruta gairebé igual: «{n}»{a}. Si no aporta res de nou, és millor deixar-hi una nota de l\'estat del camí o valorar-la que publicar-ne una de repetida.',
    { n: rep.nom, a: rep.autor ? ' ' + T_('(per {a})', { a: rep.autor }) : '' }), T_('Mira-la'), T_('Publica igualment'));
  if (tria) { obreFitxa({ font: 'com', id: rep.id }); return false; }
  return true;
}

const COM = {
  /** Rutes publicades a una zona: [{ id, nom, act, dific, m, pos, neg, min, circ, lat, lon, est, vots, fetes, autor, prev }] */
  async cerca(s, w, n, e, act) {
    const j = await api(`/cerca?bb=${[s, w, n, e].map((v) => v.toFixed(4)).join(',')}${act ? '&act=' + act : ''}`);
    return j.rutes || [];
  },
  async ruta(id) { return api('/ruta/' + encodeURIComponent(id)); },
  fotoUrl: (id) => API + '/foto/' + encodeURIComponent(id),
  async publica(r) {
    const c = jo(true);
    const pois = [];
    for (const p of r.pois || []) {
      let foto = null;
      if (p.foto) {
        const f = await DB.agafa('fotos', p.foto).catch(() => null);
        if (f && f.blob) {
          const j = await api('/foto', { method: 'POST', body: f.blob, headers: { 'Content-Type': 'image/jpeg', 'X-Codi': c.secret } }, 40000);
          foto = j.id;
        }
      }
      pois.push({ lat: +p.lat.toFixed(6), lon: +p.lon.toFixed(6), tipus: p.tipus, nom: (p.nom || '').slice(0, 60), desc: (p.desc || '').slice(0, 500), foto });
    }
    // Per protegir on vius: de les rutes gravades no es publiquen els primers ni els darrers 200 m (ni els punts d'interès que hi ha)
    let ptsP = r.pts;
    if (r.origen === 'gravada') {
      const t = amagaExtrems(r.pts, 200);
      if (!t) throw new Error(T_('La ruta és massa curta per publicar-la sense que es vegi on comença i on acaba.'));
      ptsP = t.pts; for (let k = pois.length - 1; k >= 0; k--) if (t.aprop(pois[k])) pois.splice(k, 1);
    }
    const x = RUTA.xifres(ptsP, r.act);
    const pts = RUTA.limita(ptsP, 3000).map((p) => [+p[0].toFixed(6), +p[1].toFixed(6), p[2] == null ? null : Math.round(p[2])]);
    const j = await api('/publica', { json: { s: c.secret, sobrenom: c.sobrenom || '', id: r.idRemot || null,
      ruta: { nom: r.nom.slice(0, 80), desc: (r.desc || '').slice(0, 4000), act: r.act, dific: r.dific || x.dific, m: x.m, pos: x.pos, neg: x.neg, min: x.min, circ: x.circular ? 1 : 0, pts, pois } } }, 40000);
    return j.id;
  },
  vota: (id, n) => api('/vota', { json: { s: jo(true).secret, id, n } }),
  feta: (id) => api('/feta', { json: { s: jo(true).secret, id } }),
  denuncia: (id, motiu) => api('/denuncia', { json: { s: jo(true).secret, id, motiu } }),
  esborra: (id) => api('/esborra', { json: { s: jo(true).secret, id } }),
  meves: () => { const c = jo(false); return c ? api('/meves', { json: { s: c.secret } }) : Promise.resolve({ rutes: [] }); },
  sobrenom: (nom) => api('/sobrenom', { json: { s: jo(true).secret, sobrenom: nom } }),
  notes: async (id) => (await api('/notes/' + encodeURIComponent(id))).notes || [],
  nota: (id, estat, text) => api('/nota', { json: { s: jo(true).secret, id, estat, text } }),
  notaEsborra: (nota) => api('/nota-esborra', { json: { s: jo(true).secret, nota } }),
  notaDenuncia: (nota) => api('/nota-denuncia', { json: { s: jo(true).secret, nota } }),
  dificultat: (id, n) => api('/dificultat', { json: { s: jo(true).secret, id, n } }),
  /** Estat de les fonts d'aigua segons la gent: { id: { estat, t, n } } */
  fonts: async (ids) => (await api('/fonts?ids=' + ids.map(encodeURIComponent).join(','), {}, 10000)).fonts || {},
  fontEstat: (font, estat) => api('/font', { json: { s: jo(true).secret, font, estat } }),
  directeObre: (nom) => api('/directe/obre', { json: { s: jo(true).secret, nom } }),
  directePosa: (o) => api('/directe/posa', { json: o }, 10000),
  directeTanca: (id, clau) => api('/directe/tanca', { json: { id, clau } }),
  directeUrl: API + '/directe/posa',
};

// ---------------- Usuaris amagats (només en aquest mòbil) ----------------
const amagats = () => llegeix('amagats', []);
const estaAmagat = (aid) => !!aid && amagats().some((a) => a.aid === aid);
function amagaUsuari(aid, nom) {
  const l = amagats().filter((a) => a.aid !== aid);
  l.push({ aid, nom: nom || '' }); guarda('amagats', l);
}

/** Dificultat que es mostra: la de la gent que l'ha feta si n'hi ha prou (2 o més), si no la calculada. */
const dificEf = (r, calc) => (r.dgv >= 2 && r.dg ? Math.max(1, Math.min(5, Math.round(r.dg))) : r.dific || calc);

// ---------------- Ajustos: el teu codi ----------------
function pintaComunitatAjustos() {
  const c = jo(false);
  $('#aj-comunitat').innerHTML = `
    <p class="suau petit">${esc(T_('No cal compte. El primer cop que publiques o valores una ruta, el mòbil es crea un codi secret. Guarda\'l: amb ell recuperes les teves rutes publicades en un altre mòbil.'))}</p>
    <label>${esc(T_('Sobrenom (surt a les rutes que publiques)'))}<input id="com-sobrenom" maxlength="30" value="${esc((c && c.sobrenom) || AJ.sobrenom || '')}" placeholder="${esc(T_('Anònim'))}"></label>
    ${c ? `<label>${esc(T_('El teu codi secret'))}</label><div class="sos-coords" data-no-t>${esc(codiBonic(c.secret))}</div>
      <div class="botons"><button data-fes="comCopiaCodi">${esc(T_('Copia el codi'))}</button><button data-fes="comMeves">${esc(T_('Les meves publicades'))}</button></div>` : ''}
    <div class="botons"><button class="discret" data-fes="comRecupera">${esc(T_('Tinc un codi d\'un altre mòbil'))}</button></div>
    ${amagats().length ? `<label>${esc(T_('Usuaris amagats'))}</label>${amagats().map((a) => `<div class="fila"><span class="espai">${esc(a.nom || T_('Anònim'))}</span><button data-fes="comMostraUsuari" data-aid="${esc(a.aid)}">${esc(T_('Torna a mostrar'))}</button></div>`).join('')}` : ''}`;
}
document.addEventListener('change', async (e) => {
  if (e.target.id !== 'com-sobrenom') return;
  const v = e.target.value.trim().slice(0, 30);
  AJ.sobrenom = v; desaAj();
  const c = jo(false);
  if (c) { c.sobrenom = v; guarda('comunitat', c); COM.sobrenom(v).then(() => diu(T_('Sobrenom desat'))).catch(() => {}); }
});
Object.assign(ACCIONS, {
  async comCopiaCodi() { const c = jo(false); if (!c) return; try { await navigator.clipboard.writeText(codiBonic(c.secret)); diu(T_('Codi copiat')); } catch (e) { prompt(T_('El teu codi secret'), codiBonic(c.secret)); } },
  async comRecupera() {
    const s = netejaCodi(prompt(T_('Escriu el codi secret de l\'altre mòbil:')) || '');
    if (!s) return;
    if (s.length !== 20) { diu(T_('Aquest codi no és vàlid.')); return; }
    const vell = jo(false);
    if (vell && vell.secret !== s && !(await confirma(T_('Aquest mòbil ja té un codi. Si poses el nou, les rutes publicades amb el codi d\'ara ja no les podràs esborrar des d\'aquí. Continuo?'), T_('Sí'), T_('No')))) return;
    guarda('comunitat', { secret: s, sobrenom: AJ.sobrenom || '' });
    pintaComunitatAjustos();
    diu(T_('Codi desat'));
  },
  async comMeves() {
    llistaModal(T_('Les meves publicades'), `<p class="suau carregant">${esc(T_('Carregant…'))}</p>`);
    try {
      const j = await COM.meves();
      $('#ml-cos').innerHTML = (j.rutes || []).length ? j.rutes.map((r) => `<div class="fila"><span class="espai"><b>${esc(r.nom)}</b><small>${fDist(r.m)} ${uDist()} · ★ ${r.vots ? num(r.est, 1) : '–'} · ${esc(T_('{n} l\'han feta', { n: r.fetes || 0 }))}${r.amagada ? ' · ' + esc(T_('en revisió')) : ''}</small></span>`
        + `<button data-fes="comObre" data-id="${esc(r.id)}">${esc(T_('Obre'))}</button></div>`).join('') : `<p class="suau">${esc(T_('Encara no has publicat cap ruta.'))}</p>`;
    } catch (e) { $('#ml-cos').innerHTML = `<p class="suau">${esc(errText(e))}</p>`; }
  },
  comMostraUsuari(b) { guarda('amagats', amagats().filter((a) => a.aid !== b.dataset.aid)); pintaComunitatAjustos(); diu(T_('Tornaràs a veure les seves rutes')); },
  comObre(b) { tancaModal(); setTimeout(() => obreFitxa({ font: 'com', id: b.dataset.id }), 50); },
});
