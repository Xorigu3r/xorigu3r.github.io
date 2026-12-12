// XORIGUER FUTBOL · interfície
'use strict';
(function () {
const VERSIO = '2.18.0';
const FB = window.XFutbol;
const $ = s => document.querySelector(s);
const L = window.XIDIOMA.L;
// 2.13: dues apps amb el mateix codi: la del club (completa) i «Entrenador» (com la PDA d'un cambrer: només el seu equip,
// vinculada al servidor del club). Ho diu la pàgina (<html data-mode="entrenador">: entrenador/index.html o l'APK Entrenador);
// a l'APK es recorda, perquè les actualitzacions web porten l'index.html general.
const NATIU = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const ENT = (() => {
  const m = document.documentElement.dataset.mode === 'entrenador';
  try { if (NATIU) { if (m) localStorage.setItem('xoriguer-futbol-mode', 'entrenador'); else if (localStorage.getItem('xoriguer-futbol-mode') === 'entrenador') return true; } } catch (e) { /* res */ }
  return m;
})();
if (ENT) document.documentElement.dataset.mode = 'entrenador';
const SUF = ENT ? '-entrenador' : '';          // les dades de cada app, a part (al web comparteixen domini)
const NOM_APP = ENT ? 'Xoriguer Entrenador' : 'Xoriguer Futbol';
const CLAU = 'xoriguer-futbol' + SUF;
// aquest aparell (per saber des d'on es porta un partit en directe)
const APARELL = (() => { try { let a = localStorage.getItem('xoriguer-futbol-aparell'); if (!a) { a = Date.now().toString(36) + Math.random().toString(36).slice(2, 8); localStorage.setItem('xoriguer-futbol-aparell', a); } return a; } catch (e) { return 'x'; } })();
const nf = (v, d) => new Intl.NumberFormat(L, { maximumFractionDigits: d ?? 0, minimumFractionDigits: d ?? 0 }).format(v);
const eur = v => new Intl.NumberFormat(L, { style: 'currency', currency: 'EUR', maximumFractionDigits: v % 1 ? 2 : 0 }).format(v);
const nouId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
$('#versio').textContent = VERSIO;
if (ENT) { document.title = NOM_APP; const pv = $('#versio').parentNode; if (pv) pv.firstChild.textContent = NOM_APP + ' '; const sub = $('.xm-sub'); if (sub) sub.textContent = 'ENTRENADOR'; }

// ------------------------------------------------------------------ dades (només en aquest aparell)
// C és el club: diversos equips (categories) i la biblioteca d'exercicis i sessions, que és de tot el club.
// D és l'equip triat; D.exercicis, D.sessions i D.sessioViva apunten als del club.
// Les fotos dels jugadors van a IndexedDB (un club de 20 equips amb fotos no cap a localStorage).
const COMPARTITS = ['exercicis', 'sessions', 'sessioViva'];
function equipBuit(equip) { return { id: nouId(), equip: { nom: '', categoria: '', alCamp: 7, parts: 2, minutsPart: 25, ...(equip || {}) }, jugadors: [], events: [], quotes: [], comunicats: [], directe: null }; }
function clubBuit() {
  const t = equipBuit();
  return { v: 2, club: { nom: '', escut: null }, equips: [t], actiu: t.id, exercicis: [], sessions: [], sessioViva: null,
    camps: { inst: { camps: [], vestidors: [] }, quadre: [] }, equipacions: { items: [] }, tresoreria: { config: {}, mandats: {}, remeses: [] } };
}
const nouEquipDe = t => ({ ...equipBuit(), ...t, equip: { ...equipBuit().equip, ...(t.equip || {}) }, jugadors: t.jugadors || [], events: t.events || [], quotes: t.quotes || [] });
// el que hi hagi en un fitxer o a localStorage -> club (la versió 1 era un sol equip)
function aClub(d) {
  if (d && Array.isArray(d.equips) && d.equips.length) {
    const c = { ...clubBuit(), ...d, v: 2, club: { nom: '', escut: null, ...(d.club || {}) }, equips: d.equips.map(nouEquipDe) };
    for (const k of COMPARTITS) c[k] = d[k] ?? clubBuit()[k];
    if (!c.equips.some(t => t.id === c.actiu)) c.actiu = c.equips[0].id;
    return c;
  }
  if (d && Array.isArray(d.jugadors)) {
    const t = nouEquipDe({ equip: d.equip, jugadors: d.jugadors, events: d.events, quotes: d.quotes, directe: d.directe || null });
    return { ...clubBuit(), club: { nom: '', escut: null }, equips: [t], actiu: t.id, exercicis: d.exercicis || [], sessions: d.sessions || [], sessioViva: d.sessioViva || null };
  }
  return null;
}
function carrega() {
  try { const c = aClub(JSON.parse(localStorage.getItem(CLAU))); if (c) return c; } catch (e) { /* res */ }
  return clubBuit();
}
let C = carrega(), D = null;
function lliga(t) {
  for (const k of COMPARTITS) Object.defineProperty(t, k, { get: () => C[k], set: v => { C[k] = v; }, enumerable: false, configurable: true });
  return t;
}
function activa(id) { D = lliga(C.equips.find(t => t.id === id) || C.equips[0]); C.actiu = D.id; }
activa(C.actiu);
const totsJugadors = () => C.equips.flatMap(t => t.jugadors);
function desaLocal() {
  try { localStorage.setItem(CLAU, JSON.stringify(C, (k, v) => (k === 'foto' ? undefined : v))); } catch (e) { avis(T('No s\'ha pogut desar: l\'aparell no té espai.')); }
}
// desa aquí i, si l'aparell és d'un club sincronitzat, ho envia al servidor del club d'aquí a una estona
function desa() { desaLocal(); programaSinc(); }
const FOTOS = (() => {
  let db = null;
  const obre = () => db || (db = new Promise((ok, ko) => {
    const r = indexedDB.open('xoriguer-futbol-fotos' + SUF, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('f');
    r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
  }));
  const fes = (mode, f) => obre().then(d => new Promise(ok => { const tx = d.transaction('f', mode); const r = f(tx.objectStore('f')); tx.oncomplete = () => ok(r && r.result); tx.onerror = () => ok(null); }));
  return {
    totes: () => obre().then(d => new Promise(ok => {
      const m = {}, c = d.transaction('f').objectStore('f').openCursor();
      c.onsuccess = e => { const k = e.target.result; if (k) { m[k.key] = k.value; k.continue(); } else ok(m); };
      c.onerror = () => ok(m);
    })).catch(() => ({})),
    posa: (id, v) => fes('readwrite', st => (v ? st.put(v, id) : st.delete(id))).catch(() => {}),
    buida: () => fes('readwrite', st => st.clear()).catch(() => {}),
  };
})();
// fotos dels jugadors: les de localStorage (versió 1.3) passen a IndexedDB; després es carreguen totes
async function carregaFotos() {
  const velles = totsJugadors().filter(j => j.foto);
  for (const j of velles) await FOTOS.posa(j.id, j.foto);
  if (velles.length) desa();
  const m = await FOTOS.totes();
  let n = 0;
  for (const j of totsJugadors()) if (m[j.id] && j.foto !== m[j.id]) { j.foto = m[j.id]; n++; }
  if (n && vista !== 'partit') VISTES[vista]();
  else if (n && !(directe() && directe().partit && !directe().partit.acabat)) VISTES[vista]();
}
const etiquetaEquip = (t = D) => t.equip.categoria || t.equip.nom || C.club.nom || T('El meu equip');

// ------------------------------------------------------------------ utilitats
// una foto només pot ser una imatge en data: (les que fa l'app); res més va dins d'un url() de CSS
const firmaNeta = v => /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(String(v || '')) ? v : '';
const fotoNeta = v => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(String(v)) ? v : '';
function el(tag, attrs, ...fills) {
  const e = document.createElement(tag);
  for (const k in attrs || {}) {
    const v = attrs[k];
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e[k] = v;
    else if (k === 'style') e.style.cssText = v; else e.setAttribute(k, v === true ? '' : v);
  }
  for (const f of fills.flat()) if (f !== null && f !== undefined && f !== false) e.append(f);
  return e;
}
function ic(nom, cls) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('class', 'ic' + (cls ? ' ' + cls : ''));
  const u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  u.setAttribute('href', '#i-' + nom); s.append(u);
  return s;
}
function boto(text, icona, fer, cls) {
  return el('button', { class: 'b ' + (cls || ''), onclick: fer, type: 'button' }, icona ? ic(icona) : null, text ? el('span', {}, text) : null);
}
// posa el contingut (les llistes s'aplanen i els null no surten)
const posa = (on, ...fills) => on.replaceChildren(...fills.flat(Infinity).filter(f => f !== null && f !== undefined && f !== false));
function avis(t) { const a = $('#avis'); a.textContent = t; a.hidden = false; clearTimeout(avis.t); avis.t = setTimeout(() => { a.hidden = true; }, 2800); }
// opc.lliure: un diàleg que només ensenya o copia (no edita res): la sincronització no s'atura mentre és obert
function dialeg(titol, cos, botons, opc) {
  return new Promise(ok => {
    const fons = el('div', { class: 'dialeg-fons' + (opc && opc.lliure ? ' lliure' : '') });
    const tanca = v => { fons.remove(); ok(v); };
    fons.onclick = e => { if (e.target === fons) tanca(null); };
    const peu = el('div', { class: 'botons fi' }, (botons || [[T('D\'acord'), true]]).map(([t, v, cls]) => boto(t, null, () => tanca(typeof v === 'function' ? v() : v), cls || (v ? '' : 'sec'))));
    fons.append(el('div', { class: 'dialeg', role: 'dialog' },
      el('div', { class: 'dialeg-cap' }, el('h3', {}, titol), el('button', { class: 'boto-ic', onclick: () => tanca(null), 'aria-label': T('Tanca') }, ic('tanca'))),
      cos, peu));
    document.body.append(fons);
  });
}
const confirma = (titol, text, si, perill) => dialeg(titol, el('p', { class: 'ajuda' }, text), [[T('Cancel·la'), false], [si, true, perill ? 'perill' : '']]);
// 2.15.1: sense el menú de compartir (ordinador), s'ensenya el text que s'enviarà, amb «Copia»
function comparteix(titol, text) {
  const mostra = () => {
    const ta = el('textarea', { readonly: true, rows: Math.min(14, text.split('\n').length + 1), class: 'text-comparteix' }, text);
    dialeg(titol, el('div', {}, el('p', { class: 'ajuda' }, T('Copia aquest text i enganxa\'l al grup (WhatsApp, correu...).')), ta),
      [[T('Tanca'), false], [T('Copia'), () => {
        if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => avis(T('Copiat: enganxa-ho al grup.')), () => avis(T('No s\'ha pogut copiar.')));
        else { ta.select(); try { document.execCommand('copy'); avis(T('Copiat: enganxa-ho al grup.')); } catch (e) { avis(T('No s\'ha pogut copiar.')); } }
        return true;
      }]], { lliure: true });
  };
  if (navigator.share) navigator.share({ title: titol, text }).catch(e => { if (!e || e.name !== 'AbortError') mostra(); });
  else mostra();
}
function baixa(dades, nom, tipus) {
  const url = URL.createObjectURL(new Blob([dades], { type: tipus }));
  const a = document.createElement('a'); a.href = url; a.download = nom; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
const avui = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const dt = e => new Date(e.data + 'T' + (e.hora || '00:00'));
const diaLlarg = e => dt(e).toLocaleDateString(L, { weekday: 'long', day: 'numeric', month: 'long' });
const diaCurt = e => dt(e).toLocaleDateString(L, { weekday: 'short', day: 'numeric', month: 'numeric' });
const mmss = ms => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const mins = ms => Math.round(ms / 60000) + '′';
const bloc = (k, ca) => el('p', { class: 'ajuda', html: L === 'ca' ? ca : (window.XIDIOMA.H[k]?.[['es', 'fr', 'en'].indexOf(L)] || ca) });

// ------------------------------------------------------------------ jugadors
const jug = id => D.jugadors.find(j => j.id === id);
const nom = id => (jug(id) ? jug(id).nom : '?');
const POS = { POR: 'Porter', DEF: 'Defensa', MIG: 'Migcampista', DAV: 'Davanter' };
const POS_CURT = { POR: 'POR', DEF: 'DEF', MIG: 'MIG', DAV: 'DAV' };
const TIPUS_CAMP = ['DEF', 'MIG', 'DAV'];
const comptesPos = () => { const E = FB.estadistiques(D.jugadors, D.events); return Object.fromEntries(Object.keys(E).map(id => [id, E[id].pos])); };
const prefPos = () => Object.fromEntries(D.jugadors.map(j => [j.id, j.pos]));
// On juga cadascú ara. Quan comença un bloc del pla, el del pla; si no, qui continua es queda on era i els que
// entren omplen els forats. A cada part nova es tornen a repartir (amb «Rota les posicions», on menys han jugat).
function posicionsAra(p, camp, ara) {
  const porter = camp.find(id => id === p.porter);
  const fora = camp.filter(id => id !== porter);
  const b = p.pla ? FB.blocActual(p.pla.blocs, p, ara) : null;
  const delPla = !!(b && b.pos && b.camp.length === camp.length && b.camp.every(id => camp.includes(id)));
  const clau = delPla ? 'b' + b.part + '-' + b.bloc : 'p' + p.part;
  let previ = p.posPart === p.part ? p.posActual || null : null;
  if (delPla && clau !== p.posClau) previ = b.pos;
  const pos = FB.assignaPosicions(fora, { previ, rota: !!D.equip.rotaPos, comptes: comptesPos(), pref: prefPos() });
  // la posició que l'entrenador ha triat a mà (mantenint premut) mana
  for (const id of fora) { const f = (p.posFix || {})[id]; if (f && TIPUS_CAMP.includes(f.l)) pos[id] = f.l; }
  if (porter) pos[porter] = 'POR';
  const canviat = JSON.stringify(pos) !== JSON.stringify(p.posActual || {});
  Object.assign(p, { posActual: pos, posClau: clau, posPart: p.part });
  if (canviat) desa();
  return pos;
}
const perDorsal = (a, b) => (+jug(a)?.dorsal || 99) - (+jug(b)?.dorsal || 99) || nom(a).localeCompare(nom(b), L);
const ordenats = () => D.jugadors.slice().sort((a, b) => perDorsal(a.id, b.id));
const dorsal = id => (jug(id)?.foto
  ? el('span', { class: 'dorsal foto' + (jug(id)?.pos === 'POR' ? ' por' : ''), style: `background-image:url("${fotoNeta(jug(id).foto)}")`, 'data-n': jug(id)?.dorsal || '' })
  : el('span', { class: 'dorsal' + (jug(id)?.pos === 'POR' ? ' por' : '') }, jug(id)?.dorsal || inicial(nom(id))));
const inicial = n => (n || '?').trim().slice(0, 1).toUpperCase();
const nomEquip = (t = D) => t.equip.nom || C.club.nom || T('El meu equip');
const titolEvent = (e, t = D) => (e.tipus === 'entreno' ? T('Entrenament') : (e.casa === false ? T('{r} – {e}', { r: e.rival || T('Rival'), e: nomEquip(t) }) : T('{e} – {r}', { e: nomEquip(t), r: e.rival || T('Rival') })));

// ------------------------------------------------------------------ pestanyes
let vista = 'club', rellotge = null;
const VISTES = { partit: pintaPartit, calendari: pintaCalendari, entrenos: pintaEntrenos, plantilla: pintaPlantilla, quotes: pintaQuotes, ajustos: pintaAjustos, club: pintaClubG, usuaris: pintaUsuaris, familia: pintaFamilia, vincula: pintaVincula, inscripcio: pintaInscripcio, classificacio: pintaClassificacio, estadistiques: pintaEstadistiques };
// pàgines del club: totes es pinten dins de #v-club
const PAG_CLUB = ['club', 'equips', 'docs', 'camps', 'equipacions', 'treso', 'inscripcions'];
for (const k of PAG_CLUB) VISTES[k] = pintaClubG;
// a l'app de l'entrenador: només les pàgines del seu equip (i, sense vincular, la pantalla de vincular)
const VISTES_ENT = ['partit', 'calendari', 'classificacio', 'entrenos', 'plantilla', 'estadistiques', 'ajustos', 'vincula'];
function mostra(v, enrere) {
  if (!VISTES[v]) v = ENT ? 'calendari' : 'club';
  if (ENT) { if (!S) v = 'vincula'; else if (!VISTES_ENT.includes(v) || v === 'vincula') v = 'calendari'; }
  vista = v;
  document.body.classList.remove('nav-obert');
  // la família i el formulari d'inscripció: pantalla sola, sense les pestanyes de l'entrenador
  document.body.classList.toggle('mode-sol', v === 'familia' || v === 'inscripcio' || v === 'vincula');
  if (v === 'familia') refrescaFamilia();
  pintaCap();
  const sec = PAG_CLUB.includes(v) ? 'club' : v;
  document.querySelectorAll('.vista').forEach(s => { const on = s.id === 'v-' + sec; if (on) { s.classList.remove('entra'); void s.offsetWidth; s.classList.add('entra'); } s.classList.toggle('on', on); });
  if (v !== 'partit') clearInterval(rellotge);
  if (v !== 'entrenos') clearInterval(cronoSessio);
  if (v !== 'partit' && v !== 'entrenos') mantenPantalla(false);
  VISTES[v]();
  // el botó Enrere del mòbil o del navegador torna a la pàgina d'abans
  if (!enrere) { if (!history.state || !history.state.v) history.replaceState({ v }, ''); else if (history.state.v !== v) history.pushState({ v }, ''); }
  window.scrollTo(0, 0);
}
addEventListener('popstate', ev => { const v = ev.state && ev.state.v; if (v && VISTES[v] && v !== vista && !document.querySelector('.dialeg-fons')) mostra(v, true); });
// tanca els menús «Més» en tocar fora
document.addEventListener('click', ev => { if (!ev.target.closest('.menu-mes')) document.querySelectorAll('.menu-mes').forEach(m => { m.hidden = true; });
  if (document.body.classList.contains('nav-obert') && !ev.target.closest('#nav')) document.body.classList.remove('nav-obert');
});

// ------------------------------------------------------------------ menú lateral (o barra de baix al mòbil), per seccions
// 2.15: la junta d'un club sincronitzat no porta partits: a baix, Inici, Calendari, Equips i Documents
const barraMobil = () => ENT ? ['partit', 'calendari', 'plantilla', 'estadistiques'] : S && esJunta() ? ['club', 'calendari', 'equips', 'docs'] : ['club', 'partit', 'calendari', 'plantilla'];
function pintaNav() {
  const nav = $('#nav');
  if (!nav) return;
  const on = vista === 'usuaris' ? 'ajustos' : vista;
  const it = (v, icona, txt) => el('button', { type: 'button', 'data-v': v, class: (v === on ? 'on' : '') + (barraMobil().includes(v) ? ' mob' : '') }, ic(icona), el('span', {}, txt));
  const grup = txt => el('div', { class: 'nav-grup' }, txt);
  const gestio = [S && esJunta() ? it('inscripcions', 'inscripcio', T('Inscripcions')) : null, potTresoreria() ? it('treso', 'euro', T('Tresoreria')) : null].filter(Boolean);
  const marca = el('div', { class: 'nav-marca', 'aria-hidden': 'true' }, el('img', { src: 'icons/simbol.png', alt: '' }), el('span', {}, el('b', {}, 'XORIGUER'), el('i', {}, ENT ? 'ENTRENADOR' : 'FUTBOL')));
  if (ENT) {
    posa(nav, marca,
      el('button', { type: 'button', class: 'nav-equip', title: T('Canvia d\'equip'), onclick: triaEquip },
        C.club.escut ? el('img', { src: C.club.escut, alt: '' }) : ic('escut'), el('span', {}, etiquetaEquip()), C.equips.length > 1 ? ic('avall') : null),
      it('partit', 'partit', T('Partit')),
      it('calendari', 'calendari', T('Calendari')),
      it('plantilla', 'plantilla', T('Plantilla')),
      it('estadistiques', 'grafic', T('Estadístiques')),
      it('classificacio', 'trofeu', T('Classificació')),
      it('entrenos', 'entrenos', T('Entrenaments')),
      el('div', { class: 'nav-espai' }),
      it('ajustos', 'ajustos', T('Ajustos')),
      el('button', { type: 'button', id: 'nav-mes', class: 'mob' + (barraMobil().includes(on) ? '' : ' on'), onclick: () => document.body.classList.toggle('nav-obert') }, ic('menu'), el('span', {}, T('Més'))));
    nav.querySelectorAll('button[data-v]').forEach(b => { b.onclick = () => mostra(b.dataset.v); });
    return;
  }
  posa(nav,
    el('div', { class: 'nav-marca', 'aria-hidden': 'true' }, el('img', { src: 'icons/simbol.png', alt: '' }), el('span', {}, el('b', {}, 'XORIGUER'), el('i', {}, 'FUTBOL'))),
    it('club', 'inici', T('Inici')),
    grup(T('Equip')),
    el('button', { type: 'button', class: 'nav-equip', title: T('Canvia d\'equip'), onclick: triaEquip },
      C.club.escut ? el('img', { src: C.club.escut, alt: '' }) : ic('escut'), el('span', {}, etiquetaEquip()), C.equips.length > 1 ? ic('avall') : null),
    it('partit', 'partit', S && esJunta() ? T('Partits') : T('Partit')),
    it('calendari', 'calendari', T('Calendari')),
    it('classificacio', 'trofeu', T('Classificació')),
    it('entrenos', 'entrenos', T('Entrenaments')),
    it('plantilla', 'plantilla', T('Plantilla')),
    it('estadistiques', 'grafic', T('Estadístiques')),
    it('quotes', 'quotes', T('Quotes')),
    grup(T('Club')),
    it('equips', 'equips', T('Equips')),
    it('docs', 'document', T('Documents')),
    it('camps', 'camp', T('Instal·lacions')),
    it('equipacions', 'samarreta', T('Equipacions')),
    gestio.length ? grup(T('Gestió')) : null, gestio,
    el('div', { class: 'nav-espai' }),
    it('ajustos', 'ajustos', T('Ajustos')),
    el('button', { type: 'button', id: 'nav-mes', class: 'mob' + (barraMobil().includes(on) ? '' : ' on'), onclick: () => document.body.classList.toggle('nav-obert') }, ic('menu'), el('span', {}, T('Més'))));
  nav.querySelectorAll('button[data-v]').forEach(b => { b.onclick = () => mostra(b.dataset.v); });
}
const ctxEquip = () => T('Equip') + ' · ' + etiquetaEquip();
// capçalera de cada pàgina: context, títol, una línia que l'explica i les accions (la principal, a la dreta)
function capPagina({ context, titol, desc, accions, mes }) {
  const acc = (accions || []).filter(Boolean), mesL = (mes || []).filter(Boolean);
  return el('header', { class: 'pag-cap' },
    el('div', { class: 'pag-tit' }, context ? el('p', { class: 'pag-context' }, context) : null, el('h1', {}, titol), desc ? el('p', { class: 'pag-desc' }, desc) : null),
    acc.length || mesL.length ? el('div', { class: 'pag-accions' }, mesL.length ? botoMes(mesL) : null, acc) : null);
}
// menú «Més»: [text, icona, fer] o un element ja fet (p. ex. un <label> amb un fitxer)
function botoMes(items) {
  const menu = el('div', { class: 'menu-mes', role: 'menu', hidden: true }, items.map(x => Array.isArray(x)
    ? el('button', { type: 'button', role: 'menuitem', onclick: () => { menu.hidden = true; x[2](); } }, x[1] ? ic(x[1]) : null, el('span', {}, x[0])) : x));
  const b = el('button', { type: 'button', class: 'b sec mes-b', 'aria-haspopup': 'menu', onclick: ev => {
    ev.stopPropagation(); const obre = menu.hidden; document.querySelectorAll('.menu-mes').forEach(m => { m.hidden = true; }); menu.hidden = !obre; } }, el('span', {}, T('Més')), ic('avall'));
  return el('div', { class: 'mes-caixa' }, b, menu);
}
const xifra = (txt, val, cls, fer) => el('div', { class: 'xifra' + (fer ? ' clic' : ''), onclick: fer || null, role: fer ? 'button' : null }, el('small', {}, txt), el('b', { class: cls || '' }, val));

// ------------------------------------------------------------------ fotos: petites (240 px, ~15 KB) i només en aquest aparell
function triaFoto(escut) {
  return new Promise(ok => {
    const inp = el('input', { type: 'file', accept: 'image/*' });
    inp.onchange = () => {
      const f = inp.files[0];
      if (!f) { ok(null); return; }
      const url = URL.createObjectURL(f), img = new Image();
      img.onload = () => {
        const w = img.naturalWidth, h = img.naturalHeight, c = Math.min(w, h), M = 240;
        const cv = document.createElement('canvas'); cv.width = cv.height = M;
        // quadrat del mig (una mica cap amunt, que és on sol haver-hi la cara)
        if (escut) {   // l'escut sencer, amb la transparència
          const k = M / Math.max(w, h);
          cv.getContext('2d').drawImage(img, (M - w * k) / 2, (M - h * k) / 2, w * k, h * k);
          URL.revokeObjectURL(url); ok(cv.toDataURL('image/png')); return;
        }
        cv.getContext('2d').drawImage(img, (w - c) / 2, (h - c) * 0.3, c, c, 0, 0, M, M);
        URL.revokeObjectURL(url); ok(cv.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => { URL.revokeObjectURL(url); avis(T('No s\'ha pogut obrir la imatge.')); ok(null); };
      img.src = url;
    };
    inp.click();
  });
}
function editorFoto(actual, canvia) {
  let foto = actual || null;
  const cara = el('div', { class: 'foto-gran' });
  const treu = el('button', { class: 'enllac', type: 'button' }, T('Treu la foto'));
  const pinta = () => { cara.style.backgroundImage = foto ? `url("${fotoNeta(foto)}")` : ''; cara.classList.toggle('buida', !foto); posa(cara, foto ? null : ic('camera')); treu.hidden = !foto; };
  treu.onclick = () => { foto = null; canvia(null); pinta(); };
  pinta();
  return el('div', { class: 'foto-editor' }, cara, el('div', { class: 'fe-botons' },
    boto(T('Foto'), 'camera', async () => { const f = await triaFoto(); if (f) { foto = f; canvia(f); pinta(); } }, 'sec petit'), treu));
}

// ------------------------------------------------------------------ lesionats i sancionats
const MOTIUS = { lesio: 'Lesionat', sancio: 'Sancionat' };
const dataCurta = d => new Date(d + 'T12:00').toLocaleDateString(L, { day: 'numeric', month: 'short' });
const deBaixa = (j, data) => !!(j && j.baixa && (!j.baixa.fins || j.baixa.fins >= (data || avui())));
const xipBaixa = (j, data) => (deBaixa(j, data) ? el('span', { class: 'xip vermell xip-baixa' }, T(MOTIUS[j.baixa.motiu] || 'Lesionat') + (j.baixa.fins ? ' · ' + T('fins al {d}', { d: dataCurta(j.baixa.fins) }) : '')) : null);
// amonestacions: grogues del cicle, vermelles i partits de sanció (G.amonestacions)
const cicleGrogues = (t = D) => t.equip.cicleGrogues || 5;
const amonEquip = (t = D) => G.amonestacions(t.jugadors, t.events, { cicle: cicleGrogues(t) });
const propersPartits = (t = D) => t.events.filter(e => e.tipus === 'partit' && !(e.partit && e.partit.acabat) && e.data >= avui()).sort((a, b) => dt(a) - dt(b));
// no pot jugar el partit del dia `data`: encara té més partits de sanció que partits per jugar abans d'aquell dia
function sancionat(j, data, t = D, A = amonEquip(t)) {
  const r = A[j.id];
  if (!r || !r.pendents) return false;
  return propersPartits(t).filter(e => e.data < data).length < r.pendents;
}
const xipSancio = (j, data, A) => (sancionat(j, data, D, A) ? el('span', { class: 'xip vermell xip-baixa' }, T('Sancionat')) : null);
const disponibles = data => { const A = amonEquip(); return ordenats().filter(j => !deBaixa(j, data) && !sancionat(j, data, D, A)).map(j => j.id); };

// ------------------------------------------------------------------ historial contra cada rival
const normRival = r => (r || '').trim().toLowerCase();
function historialRival(e) {
  if (!normRival(e.rival)) return [];
  return D.events.filter(x => x !== e && x.tipus === 'partit' && x.partit && x.partit.acabat && normRival(x.rival) === normRival(e.rival)).sort((a, b) => dt(b) - dt(a));
}
function caixaHistorial(e) {
  const h = historialRival(e);
  if (!h.length) return null;
  let g = 0, em = 0, pe = 0;
  const files = h.map(x => {
    const [a, b] = FB.marcador(x.partit);
    if (a > b) g++; else if (a === b) em++; else pe++;
    return el('div', { class: 'hr-fila' }, el('span', { class: 'gris' }, diaCurt(x)), el('span', { class: 'xip ' + (a > b ? 'verd' : a < b ? 'vermell' : '') }, x.casa === false ? `${b} – ${a}` : `${a} – ${b}`),
      el('small', { class: 'gris' }, x.casa === false ? T('A fora') : T('A casa')));
  });
  return el('div', { class: 'historial-rival' }, el('div', { class: 'etiq' }, T('Contra {r}', { r: h[0].rival }) + ' · ' + T('{g} guanyats, {e} empatats, {p} perduts', { g, e: em, p: pe })), files.slice(0, 4));
}

// ------------------------------------------------------------------ calendari .ics (s'obre amb Google Calendar, Outlook, iPhone...)
const icsText = t => String(t || '').replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/([,;])/g, '\\$1');
const icsData = e => (/^\d{4}-\d{2}-\d{2}$/.test(e.data) ? e.data : '1970-01-01').replace(/-/g, '') + 'T' + (/^\d{2}:\d{2}$/.test(e.hora || '') ? e.hora : '00:00').replace(':', '') + '00';
function plega(l) { const o = []; while (l.length > 73) { o.push(l.slice(0, 73)); l = ' ' + l.slice(73); } o.push(l); return o.join('\r\n'); }
function calendariIcs(llista, club) {
  const ara = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const lin = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Xoriguer//Futbol//CA', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + icsText(club ? C.club.nom || nomEquip() : nomEquip() + (C.equips.length > 1 ? ' ' + etiquetaEquip() : ''))];
  for (const { e, t } of llista) {
    const ses = e.sessio && D.sessions.find(x => x.id === e.sessio);
    const durada = e.tipus === 'partit' ? t.equip.parts * t.equip.minutsPart + 30 : (ses && totalSessio(ses)) || 90;
    lin.push('BEGIN:VEVENT', 'UID:' + String(e.id).replace(/[^\w.-]/g, '') + '@futbol.xoriguer.dev', 'DTSTAMP:' + ara, 'DTSTART:' + icsData(e), 'DURATION:PT' + durada + 'M', 'SUMMARY:' + icsText((club ? etiquetaEquip(t) + ' · ' : '') + titolEvent(e, t)));
    if (e.lloc) lin.push('LOCATION:' + icsText(e.lloc));
    const desc = [e.nota, ses ? T('Sessió: {n}', { n: ses.nom }) : null].filter(Boolean).join('\n');
    if (desc) lin.push('DESCRIPTION:' + icsText(desc));
    lin.push('END:VEVENT');
  }
  lin.push('END:VCALENDAR');
  return lin.map(plega).join('\r\n') + '\r\n';
}
function exportaCalendari(club) {
  const ev = (club ? C.equips : [D]).flatMap(t => t.events.filter(e => e.data >= avui() && !(e.partit && e.partit.acabat)).map(e => ({ e, t })))
    .sort((a, b) => dt(a.e) - dt(b.e));
  if (!ev.length) { avis(T('No hi ha res previst per afegir.')); return; }
  baixa(calendariIcs(ev, club), ((club ? C.club.nom : etiquetaEquip()) || 'futbol').replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase() + '-calendari.ics', 'text/calendar;charset=utf-8');
  avis(ev.length === 1 ? T('1 partit o entrenament al fitxer. Obre\'l per afegir-lo al calendari.') : T('{n} partits i entrenaments al fitxer. Obre\'l per afegir-los al calendari.', { n: ev.length }));
}

// ------------------------------------------------------------------ club: equip triat a la capçalera
function pintaCap() {
  const b = $('#equip-actiu');
  b.hidden = C.equips.length < 2 && !C.club.escut;
  posa(b, C.club.escut ? el('img', { src: C.club.escut, alt: '' }) : null, el('span', {}, etiquetaEquip()), C.equips.length > 1 ? ic('avall') : null);
  b.title = T('Canvia d\'equip');
  pintaNav();
}
const proximDe = t => t.events.filter(e => e.data >= avui() && !(e.partit && e.partit.acabat)).sort((a, b) => dt(a) - dt(b))[0];
async function triaEquip() {
  if (C.equips.length < 2) { if (!ENT) mostra('equips'); return; }
  const cos = el('div', {}, el('div', { class: 'llista equips-club' }, C.equips.map(t => {
    const pr = proximDe(t);
    return el('div', { class: 'item clic' + (t === D ? ' actiu' : ''), onclick: ev => { ev.currentTarget.closest('.dialeg-fons').remove(); canviaEquip(t.id); } },
      el('div', { class: 'cos' }, el('b', {}, etiquetaEquip(t)),
        el('small', {}, [T('{n} jugadors', { n: t.jugadors.length }), pr ? (pr.tipus === 'partit' ? T('Proper partit') : T('Entrenament')) + ': ' + diaCurt(pr) + (pr.hora ? ' ' + pr.hora : '') : null].filter(Boolean).join(' · '))),
      t.directe && t.events.find(e => e.id === t.directe)?.partit && !t.events.find(e => e.id === t.directe).partit.acabat ? el('span', { class: 'xip vermell' }, T('En joc')) : null,
      t === D ? ic('ok') : null);
  })));
  const r = await dialeg(T('Equips del club'), cos, [[T('Tots els equips'), 'equips', 'sec'], [T('Tanca'), null]]);
  if (r) mostra(r);
}
function canviaEquip(id) {
  sel = null;
  activa(id); desa(); mostra(vista === 'ajustos' ? 'ajustos' : vista);
  avis(T('Equip: {e}', { e: etiquetaEquip() }));
}

// ================================================================== PARTIT
const directe = () => D.events.find(e => e.id === D.directe);
// un partit en directe que porta un altre aparell (l'entrenador, amb el seu mòbil): aquí només es mira
function vistaAliena(e) {
  const p = e.partit, [n, r] = FB.marcador(p);
  const nostre = C.club.nom || etiquetaEquip();
  return el('div', {},
    capPagina({ context: ctxEquip(), titol: nomesSeguiment() ? T('Partits') : T('Partit'), desc: T('L\'entrenador porta aquest partit des del seu mòbil. Aquí el veus en directe (s\'actualitza sol).') }),
    el('div', { class: 'targeta destaca aliena' },
      el('div', { class: 'proper-dia' }, (p.comencat ? T('{n}a part', { n: p.part }) : T('Abans de començar')) + ' · ' + T('minut {m}', { m: Math.max(0, Math.floor(FB.tempsPart(p, Date.now()) / 60000)) })),
      el('div', { class: 'aliena-marcador' }, el('span', {}, e.casa === false ? e.rival : nostre), el('b', {}, e.casa === false ? r + ' – ' + n : n + ' – ' + r), el('span', {}, e.casa === false ? nostre : e.rival)),
      nomesSeguiment() ? null : el('p', { class: 'ajuda petit' }, T('Si el mòbil de l\'entrenador s\'ha quedat sense bateria, pots continuar el partit des d\'aquí.')),
      nomesSeguiment() ? null : el('div', { class: 'botons' }, boto(T('Porta\'l des d\'aquí'), 'partit', async () => {
        if (!await confirma(T('Porta\'l des d\'aquí'), T('El partit es continuarà des d\'aquest aparell. Avisa l\'entrenador perquè no el toqui des del seu.'), T('Porta\'l'))) return;
        p.aparell = APARELL; desa(); pintaPartit();
      }, 'sec'))));
}
const nomesSeguiment = () => !ENT && !!S && esJunta();
function pintaPartit() {
  clearInterval(rellotge);
  const v = $('#v-partit');
  const e = directe();
  if (e && e.partit && !e.partit.acabat) { posa(v, S && e.partit.aparell && e.partit.aparell !== APARELL ? vistaAliena(e) : vistaDirecte(e)); return; }
  if (!D.jugadors.length) {
    posa(v, capPagina({ context: ctxEquip(), titol: T('Partit') }), el('div', { class: 'buit gran' }, ic('plantilla'), el('b', {}, T('Comença per la plantilla')),
      el('p', {}, T('Afegeix els jugadors de l\'equip i podràs fer convocatòries, portar el partit en directe i repartir els minuts.')),
      boto(T('Afegeix jugadors'), 'mes', () => mostra('plantilla'))));
    return;
  }
  const propers = D.events.filter(x => x.tipus === 'partit' && !(x.partit && x.partit.acabat) && x.data >= avui()).sort((a, b) => dt(a) - dt(b));
  const fets = D.events.filter(x => x.tipus === 'partit' && x.partit && x.partit.acabat).sort((a, b) => dt(b) - dt(a));
  const p = propers[0];
  // 2.15: a la junta d'un club sincronitzat (el «TPV»), els partits els porten els entrenadors amb el mòbil: aquí es segueixen
  const seg = nomesSeguiment();
  posa(v,
    capPagina({ context: ctxEquip(), titol: seg ? T('Partits') : T('Partit'), desc: seg ? T('Els partits els porten els entrenadors des de l\'app Entrenador. Aquí en veus el proper, el marcador en directe i els resultats.') : T('Prepara el proper partit o comença\'n un ara mateix. Durant el partit, l\'app compta els minuts de cadascú.') }),
    p ? el('div', {}, el('h2', {}, T('Proper partit')),
      el('div', { class: 'targeta destaca proper' },
        el('div', { class: 'proper-dia' }, diaLlarg(p) + (p.hora ? ' · ' + p.hora : '')),
        el('h3', {}, titolEvent(p)),
        el('p', { class: 'gris', style: 'margin:0 0 12px' }, [p.lloc, T('{n} convocats', { n: (p.convocats || []).length })].filter(Boolean).join(' · ')),
        caixaHistorial(p),
        el('div', { class: 'botons', style: 'margin-bottom:0' },
          seg ? null : boto(T('Comença el partit'), 'xiulet', () => preparaPartit(p)),
          boto(T('Convocatòria'), 'calendari', () => editaEvent(p), 'sec')))) : null,
    seg ? (p || fets.length ? null : el('div', { class: 'buit' }, ic('calendari'), T('Encara no hi ha partits. Els pots posar al calendari o importar-los de la FCF.'))) : el('h2', {}, p ? T('O bé') : T('Partit')),
    seg ? null : el('div', { class: 'targeta' },
      el('p', { class: 'ajuda' }, T('Un partit ara mateix, amb tota la plantilla convocada.')),
      boto(T('Partit ràpid'), 'xiulet', async () => {
        const rival = el('input', { placeholder: T('Rival'), maxlength: 40 });
        const ok = await dialeg(T('Partit ràpid'), el('div', { class: 'camp' }, el('label', {}, T('Contra qui jugueu?')), rival), [[T('Cancel·la'), false], [T('Comença'), true]]);
        if (!ok) return;
        const h = new Date();
        const ev = { id: nouId(), tipus: 'partit', data: avui(), hora: String(h.getHours()).padStart(2, '0') + ':' + String(h.getMinutes()).padStart(2, '0'),
          rival: rival.value.trim(), lloc: '', casa: true, convocats: disponibles(avui()), assistencia: {}, partit: null };
        D.events.push(ev); desa(); preparaPartit(ev);
      }, 'sec')),
    fets.length ? el('div', {}, el('h2', {}, T('Resultats')), el('div', { class: 'llista' }, fets.slice(0, 20).map(x => {
      const [a, b] = FB.marcador(x.partit), casa = x.casa !== false;
      const [gn, gr] = [a, b];
      const res = gn > gr ? 'verd' : gn < gr ? 'vermell' : '';
      return el('div', { class: 'item clic', onclick: () => resum(x) },
        el('div', { class: 'cos' }, el('b', {}, titolEvent(x)), el('small', {}, diaCurt(x) + (x.lloc ? ' · ' + x.lloc : ''))),
        el('span', { class: 'xip resultat-xip ' + res }, casa ? `${gn} – ${gr}` : `${gr} – ${gn}`));
    }))) : null);
}

function preparaPartit(e) {
  if (!e.convocats || !e.convocats.length) e.convocats = disponibles(e.data);
  if (!e.partit) {
    e.partit = FB.nouPartit({ parts: D.equip.parts, minutsPart: D.equip.minutsPart });
    // proposta d'onze inicial: el porter i els primers per dorsal
    const conv = e.convocats.slice().sort(perDorsal);
    const por = conv.find(id => jug(id)?.pos === 'POR');
    const inici = (por ? [por] : []).concat(conv.filter(id => id !== por)).slice(0, D.equip.alCamp);
    inici.forEach(id => FB.entra(e.partit, id, Date.now()));
    e.partit.porter = por || null;
  }
  D.directe = e.id; desa();
  mostra('partit');
}

let sel = null;              // jugador triat per fer un canvi
function vistaDirecte(e) {
  const p = e.partit, ara = Date.now();
  const conv = e.convocats.filter(id => jug(id));
  const banc = conv.filter(id => !p.camp.includes(id)).sort(perDorsal);
  const camp = p.camp.filter(id => jug(id)).sort((a, b) => (a === p.porter ? -1 : b === p.porter ? 1 : perDorsal(a, b)));
  const [gn, gr] = FB.marcador(p);
  const obj = FB.objectiu(p, conv, ara);
  const fet = () => { desa(); pintaPartit(); };

  const marc = el('div', { class: 'targeta marcador-f' },
    el('div', { class: 'mf-equips' },
      el('div', { class: 'mf-equip' }, el('span', {}, nomEquip()), el('b', { class: 'mf-gols' }, String(gn))),
      el('div', { class: 'mf-mig' }, el('span', { class: 'mf-part' }, p.comencat ? T('{n}a part', { n: p.part }) : T('Abans de començar')),
        el('b', { class: 'mf-rellotge', id: 'rellotge' }, mmss(FB.tempsPart(p, ara))), el('small', { class: 'gris' }, T('de {m} min', { m: p.minutsPart }))),
      el('div', { class: 'mf-equip' }, el('span', {}, e.rival || T('Rival')), el('b', { class: 'mf-gols' }, String(gr)))),
    el('div', { class: 'botons mf-botons' },
      FB.enMarxa(p)
        ? boto(T('Atura'), 'pausa', () => { FB.para(p, Date.now()); fet(); }, 'sec')
        : boto(p.comencat ? T('Continua') : T('Xiulet inicial'), 'play', () => {
          if (!p.comencat && p.camp.length !== D.equip.alCamp) avis(T('Hi ha {n} jugadors al camp (en són {m}).', { n: p.camp.length, m: D.equip.alCamp }));
          p.aparell = APARELL;
          FB.engega(p, Date.now()); fet();
        }),
      p.comencat ? boto(p.part >= p.parts ? T('Final del partit') : T('Fi de la part'), 'xiulet', async () => {
        const darrera = p.part >= p.parts;
        if (!await confirma(darrera ? T('Final del partit') : T('Fi de la {n}a part', { n: p.part }), darrera ? T('S\'acabarà el partit i es desaran els minuts.') : T('El rellotge tornarà a zero per a la part següent.'), darrera ? T('Acaba') : T('D\'acord'))) return;
        FB.seguentPart(p, Date.now());
        if (p.acabat) { D.directe = null; desa(); pintaPartit(); resum(e); } else fet();
      }, 'sec') : null),
    p.comencat ? el('div', { class: 'botons mf-gols-botons' },
      boto(T('Gol nostre'), 'mes', () => golNostre(e)),
      boto(T('Gol rival'), 'mes', () => { FB.gol(p, Date.now(), { rival: true }); fet(); avisaGol(e); }, 'sec'),
      boto(T('Targeta'), 'targeta', () => posaTargeta(e), 'sec')) : null);

  // canvis suggerits
  const expulsats = p.expulsats || [];
  const sug = p.comencat && !p.pla ? FB.suggeriments(p, conv.filter(id => !expulsats.includes(id)), ara, 3, p.porter) : [];
  const sugCaixa = sug.length ? el('div', { class: 'targeta suggeriments' },
    el('h3', {}, ic('canvi'), T('Canvis per repartir els minuts')),
    sug.map(s => el('div', { class: 'sug' },
      el('div', { class: 'cos' }, el('span', { class: 'entra' }, '↑ ' + nom(s.dins), el('small', {}, ' ' + mins(FB.minutsDe(p, s.dins, ara)))),
        el('span', { class: 'surt' }, '↓ ' + nom(s.fora), el('small', {}, ' ' + mins(FB.minutsDe(p, s.fora, ara))))),
      boto(T('Fes-lo'), 'canvi', () => { FB.canvi(p, s.fora, s.dins, Date.now()); if (p.porter === s.fora) p.porter = s.dins; fet(); }, 'sec petit')))) : null;

  const fila = (id, aCamp) => {
    const m = FB.minutsDe(p, id, ara);
    const pct = obj.final ? Math.min(100, 100 * m / obj.final) : 0;
    const triat = sel === id;
    return el('div', { class: 'jf' + (triat ? ' triat' : '') + (aCamp ? ' camp' : ''), 'data-id': id, onclick: () => tocaJugador(e, id, aCamp) },
      dorsal(id),
      el('div', { class: 'cos' }, el('b', {}, nom(id), id === p.porter ? el('span', { class: 'xip', style: 'margin-left:6px' }, T('Porter')) : null,
        expulsats.includes(id) ? el('span', { class: 'xip vermell', style: 'margin-left:6px' }, T('Expulsat')) : null),
        el('div', { class: 'barra' + (m < obj.ara * 0.6 && p.comencat ? ' vermell' : '') }, el('i', { style: `width:${pct}%` }))),
      el('span', { class: 'jf-min num', 'data-min': id }, mmss(m)));
  };
  const golsLlista = p.gols.length ? el('div', { class: 'targeta' }, el('h3', {}, T('Gols')),
    p.gols.map((g, i) => el('div', { class: 'gol' + (g.rival ? ' rival' : '') }, el('span', { class: 'num' }, g.min + '′'),
      el('span', { class: 'cos' }, g.rival ? T('Gol de {r}', { r: e.rival || T('Rival') }) : (nom(g.qui) + (g.assist ? ' · ' + T('assistència de {a}', { a: nom(g.assist) }) : ''))),
      i === p.gols.length - 1 ? el('button', { class: 'boto-ic', 'aria-label': T('Desfés'), onclick: () => { p.gols.pop(); fet(); } }, ic('desfes')) : null))) : null;
  const tgs = p.targetes || [];
  const targetesLlista = tgs.length ? el('div', { class: 'targeta' }, el('h3', {}, T('Targetes')),
    tgs.map((t, i) => el('div', { class: 'gol' }, el('span', { class: 'num' }, t.min + '′'),
      el('span', { class: 'cos' }, el('i', { class: 'tg ' + t.color }), ' ' + nom(t.qui) + (t.segona ? ' · ' + T('segona groga: expulsat') : t.color === 'vermella' ? ' · ' + T('expulsat') : '')),
      i === tgs.length - 1 ? el('button', { class: 'boto-ic', 'aria-label': T('Desfés'), onclick: () => {
        const u = tgs.pop();
        if ((u.color === 'vermella' || u.segona) && !tgs.some(x => x.qui === u.qui && (x.color === 'vermella' || x.segona))) p.expulsats = expulsats.filter(x => x !== u.qui);
        fet();
      } }, ic('desfes')) : null))) : null;

  // a l'ordinador, dues columnes: el marcador i el pla a l'esquerra i el camp a la dreta (al mòbil, una sola)
  const caixa = el('div', { class: 'directe' }, el('div', { class: 'd-esq' }, marc, cartaPla(e, conv, ara, fet), sugCaixa), el('div', { class: 'd-dre' },
    el('h2', {}, T('Al camp'), el('span', { class: 'compte' + (camp.length === D.equip.alCamp ? '' : ' alerta') }, camp.length + '/' + D.equip.alCamp)),
    el('p', { class: 'ajuda petit' }, p.comencat ? T('Toca un jugador del camp i després un de la banqueta per fer el canvi, o un altre del camp per canviar-los de posició.') : T('Toca els jugadors per posar-los o treure\'ls del camp.')), el('p', { class: 'ajuda petit' }, T('Mantén premut un jugador (o clic amb el botó dret) per triar-ne la posició.')),
    campDibuix(p, camp, obj, ara, e),
    el('h2', {}, T('Banqueta'), el('span', { class: 'compte' }, String(banc.length))),
    banc.length ? el('div', { class: 'llista jugadors-f' }, banc.map(id => fila(id, false))) : el('p', { class: 'ajuda' }, T('No hi ha ningú a la banqueta.'))),
    el('div', { class: 'd-peu' }, golsLlista, targetesLlista,
    el('div', { class: 'botons' }, !p.comencat ? boto(T('Canvia la convocatòria'), 'calendari', () => editaEvent(e), 'sec') : null,
      boto(T('Deixa el partit'), 'tanca', async () => {
        if (await confirma(T('Deixa el partit'), p.comencat ? T('Es guardarà tal com està i el podràs continuar des del calendari.') : T('Tornaràs a la pantalla de partits.'), T('D\'acord'))) {
          if (FB.enMarxa(p)) FB.para(p, Date.now());
          D.directe = null; desa(); pintaPartit();
        }
      }, 'sec'))));
  // mantenir premut = triar la posició (porter, defensa, mig o davanter, i el costat)
  caixa.querySelectorAll('.jf').forEach(r => {
    let t = null;
    r.addEventListener('pointerdown', () => { t = setTimeout(() => { t = 'fet'; if (navigator.vibrate) navigator.vibrate(30); triaPosicio(p, r.dataset.id); }, 550); });
    r.addEventListener('contextmenu', x => { x.preventDefault(); if (t !== 'fet') { clearTimeout(t); t = 'fet'; triaPosicio(p, r.dataset.id); } });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) r.addEventListener(ev, () => { if (t !== 'fet') clearTimeout(t); });
    r.addEventListener('click', x => { if (t === 'fet') { x.stopImmediatePropagation(); t = null; } }, true);
  });
  // rellotge: només refà els números
  rellotge = setInterval(() => {
    if (vista !== 'partit' || !document.getElementById('rellotge')) { clearInterval(rellotge); return; }
    const a = Date.now();
    document.getElementById('rellotge').textContent = mmss(FB.tempsPart(p, a));
    document.querySelectorAll('[data-min]').forEach(x => { x.textContent = mmss(FB.minutsDe(p, x.dataset.min, a)); });
    // cada 15 s es tornen a calcular els suggeriments i les barres
    if (FB.enMarxa(p) && Math.floor(a / 1000) % 15 === 0) pintaPartit();
    // pla de rotació: quan comença un bloc amb canvis pendents, xiulet i es torna a pintar
    if (p.pla && FB.enMarxa(p)) {
      const b = FB.blocActual(p.pla.blocs, p, a);
      const clau = b ? b.part + '-' + b.bloc : null;
      if (clau && clau !== p.pla.avisat && FB.canvisPla(p, b).length) { p.pla.avisat = clau; desa(); avisCanvi(); pintaPartit(); }
    }
  }, 1000);
  mantenPantalla(true);
  return caixa;
}
// la posició d'un jugador, triada a mà: la línia i el costat
async function triaPosicio(p, id) {
  const f = (p.posFix || {})[id] || {};
  let l = p.porter === id ? 'POR' : f.l || (p.posActual || {})[id] || jug(id)?.pos || '';
  let c = f.c || 'C';
  const bL = el('div', { class: 'segments tria-pos' }), bC = el('div', { class: 'segments tria-pos' });
  const pinta = () => {
    posa(bL, Object.keys(POS).map(k => el('button', { type: 'button', class: l === k ? 'on' : '', onclick: () => { l = k; pinta(); } }, T(POS[k]))));
    posa(bC, l === 'POR' ? null : [['E', 'Esquerra'], ['C', 'Centre'], ['D', 'Dreta']].map(([k, t]) => el('button', { type: 'button', class: c === k ? 'on' : '', onclick: () => { c = k; pinta(); } }, T(t))));
  };
  pinta();
  const r = await dialeg(nom(id), el('div', {}, el('div', { class: 'etiq' }, T('Posició')), bL, el('div', { class: 'etiq', style: 'margin-top:10px' }, T('Costat')), bC,
    el('p', { class: 'ajuda petit' }, T('Es queda així fins que la canviïs (o fins que surti del camp: qui entra ocupa el seu lloc).'))),
    [[T('Automàtica'), 'auto', 'sec'], [T('D\'acord'), true]]);
  if (!r) return;
  p.posFix = p.posFix || {};
  if (r === 'auto') { delete p.posFix[id]; if (p.porter === id) p.porter = null; }
  else if (l === 'POR') { if (p.porter && p.porter !== id) delete p.posFix[p.porter]; p.porter = id; delete p.posFix[id]; }
  else { if (p.porter === id) p.porter = null; p.posFix[id] = { l, c }; }
  desa(); pintaPartit();
}
// camp dibuixat: el porter a baix i la resta en línies segons el nombre de jugadors i la posició de cadascú
function campDibuix(p, camp, obj, ara, e) {
  const porter = camp.find(id => id === p.porter);
  const pos = posicionsAra(p, camp, ara);
  const costat = id => ({ E: 0, C: 1, D: 2 })[((p.posFix || {})[id] || {}).c] ?? 1;
  const resta = camp.filter(id => id !== porter).sort((a, b) => costat(a) - costat(b) || perDorsal(a, b));
  const linies = TIPUS_CAMP.map(t => resta.filter(id => pos[id] === t)).filter(f => f.length);
  const llocs = [];
  linies.forEach((fila, li) => {
    fila.forEach((id, c) => llocs.push({ id, x: (c + 1) * 100 / (fila.length + 1), y: linies.length > 1 ? 72 - li * (58 / (linies.length - 1)) : 46 }));
  });
  if (porter) llocs.push({ id: porter, x: 50, y: 91 });
  const fitxa = ({ id, x, y }) => {
    const m = FB.minutsDe(p, id, ara);
    const poc = p.comencat && m < obj.ara * 0.6;
    return el('button', { type: 'button', class: 'jf fitxa-camp' + (sel === id ? ' triat' : '') + (id === p.porter ? ' por' : '') + (poc ? ' poc' : ''), 'data-id': id,
      style: `left:${x}%;top:${y}%`, onclick: () => tocaJugador(e, id, true) },
    jug(id)?.foto ? el('span', { class: 'fc-dorsal amb-foto', style: `background-image:url("${fotoNeta(jug(id).foto)}")`, 'data-n': jug(id)?.dorsal || '' })
      : el('span', { class: 'fc-dorsal' }, jug(id)?.dorsal || inicial(nom(id))), el('span', { class: 'fc-nom' }, nom(id)), el('span', { class: 'fc-min num', 'data-min': id }, mmss(m)));
  };
  return el('div', { class: 'camp-futbol' }, el('div', { class: 'cf-linies', 'aria-hidden': 'true' }, el('i', { class: 'cf-mig' }), el('i', { class: 'cf-cercle' }), el('i', { class: 'cf-area' }), el('i', { class: 'cf-area dalt' })),
    llocs.map(fitxa), !camp.length ? el('p', { class: 'cf-buit' }, T('Toca els jugadors de la banqueta per posar-los al camp.')) : null);
}
function tocaJugador(e, id, aCamp) {
  const p = e.partit, ara = Date.now();
  if (!aCamp && (p.expulsats || []).includes(id)) { avis(T('{n} ha estat expulsat.', { n: nom(id) })); return; }
  if (!p.comencat) {
    if (aCamp) FB.surt(p, id, ara);
    else if (p.camp.length >= D.equip.alCamp) { avis(T('Ja hi ha {n} jugadors al camp. Primer treu-ne un.', { n: D.equip.alCamp })); return; }
    else FB.entra(p, id, ara);
    if (p.porter === id && !p.camp.includes(id)) p.porter = null;
    desa(); pintaPartit(); return;
  }
  if (!sel) { sel = id; pintaPartit(); return; }
  if (sel === id) { sel = null; pintaPartit(); return; }
  const selCamp = p.camp.includes(sel);
  if (selCamp && aCamp) {     // dos del camp: es canvien la posició
    FB.liquida(p, ara);
    const a = p.posActual || (p.posActual = {});
    [a[sel], a[id]] = [a[id], a[sel]];
    if (p.porter === sel) p.porter = id; else if (p.porter === id) p.porter = sel;
    if (p.posFix) { const f = p.posFix; [f[sel], f[id]] = [f[id], f[sel]]; for (const k of [sel, id]) if (!f[k]) delete f[k]; }
    avis(T('{a} i {b} es canvien la posició', { a: nom(sel), b: nom(id) }));
    sel = null; desa(); pintaPartit(); return;
  }
  if (selCamp === aCamp) { sel = id; pintaPartit(); return; }
  const [fora, dins] = aCamp ? [id, sel] : [sel, id];
  FB.canvi(p, fora, dins, ara);
  if (p.porter === fora) p.porter = dins;
  if (p.posFix && p.posFix[fora]) { p.posFix[dins] = p.posFix[fora]; delete p.posFix[fora]; }   // qui entra va al seu lloc
  sel = null; desa(); pintaPartit();
  avis(T('Canvi: entra {d}, surt {f}', { d: nom(dins), f: nom(fora) }));
}
// ------------------------------------------------------------------ pla de rotació
// Abans del partit: un pla de canvis perquè tothom jugui el mateix (blocs iguals a cada part). Durant el partit, quan
// comença cada bloc, l'app avisa i proposa els canvis del pla. Es pot refer des d'ara amb els minuts reals.
function cartaPla(e, conv, ara, fet) {
  const p = e.partit;
  const banc = conv.length - D.equip.alCamp;
  if (!p.pla) {
    if (banc <= 0 || p.acabat) return null;
    return el('div', { class: 'targeta pla-buit' },
      el('div', { class: 'cos' }, el('b', {}, T('Pla de rotació')),
        el('small', {}, T('Reparteix els minuts abans de començar: l\'app t\'avisa quan toca cada canvi.'))),
      boto(p.comencat ? T('Fes-lo ara') : T('Fes el pla'), 'rellotge', () => editaPla(e), 'sec petit'));
  }
  const blocs = p.pla.blocs;
  const b = FB.blocActual(blocs, p, ara);
  const cv = p.comencat ? FB.canvisPla(p, b) : [];
  const seg = b ? blocs[blocs.indexOf(b) + 1] : null;
  const proper = seg && seg.part === p.part ? seg : null;
  const fesCanvis = llista => () => { for (const c of llista) { if ((p.expulsats || []).includes(c.dins)) continue; FB.canvi(p, c.fora, c.dins, Date.now()); if (p.porter === c.fora) p.porter = c.dins; } fet(); };
  const linia = c => el('div', { class: 'pla-canvi' }, el('span', { class: 'entra' }, ic('puja'), nom(c.dins)), el('span', { class: 'surt' }, ic('baixa'), nom(c.fora)));
  let cos;
  if (!p.comencat) cos = el('p', { class: 'ajuda petit', style: 'margin:0' }, T('{n} canvis per part, cada {m} minuts. L\'onze inicial ja és el del pla.', { n: p.pla.blocsPart - 1, m: nf(p.minutsPart / p.pla.blocsPart, (p.minutsPart / p.pla.blocsPart) % 1 ? 1 : 0) }));
  else if (cv.length) cos = el('div', {}, el('p', { class: 'pla-ara' }, cv.length === 1 ? T('Toca fer un canvi') : T('Toca fer {n} canvis', { n: cv.length })), cv.map(linia),
    el('div', { class: 'botons', style: 'margin-bottom:0' }, boto(cv.length > 1 ? T('Fes els {n} canvis', { n: cv.length }) : T('Fes el canvi'), 'canvi', fesCanvis(cv))));
  else if (proper) {
    const falta = proper.ini - FB.tempsPart(p, ara);
    const pc = FB.canvisPla({ camp: b.camp }, proper);
    cos = el('div', {}, el('p', { class: 'gris petit', style: 'margin:0 0 6px' }, T('Propers canvis al minut {m}′ (d\'aquí a {f})', { m: Math.round(((p.part - 1) * p.minutsPart * 60000 + proper.ini) / 60000), f: mmss(Math.max(0, falta)) })),
      pc.map(linia));
  } else cos = el('p', { class: 'gris petit', style: 'margin:0' }, p.part < p.parts ? T('No hi ha més canvis en aquesta part.') : T('No hi ha més canvis.'));
  return el('div', { class: 'targeta pla' + (cv.length ? ' toca' : '') },
    el('div', { class: 'pla-cap' }, el('b', {}, ic('rellotge'), T('Pla de rotació')),
      el('button', { class: 'enllac', type: 'button', onclick: () => editaPla(e) }, p.comencat ? T('Refés') : T('Mira\'l'))),
    cos);
}
function avisCanvi() {
  if (navigator.vibrate) navigator.vibrate([300, 120, 300]);
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    [0, .32].forEach(d => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'square'; o.frequency.value = 1760;
      g.gain.setValueAtTime(0, ac.currentTime + d); g.gain.linearRampToValueAtTime(.16, ac.currentTime + d + .02);
      g.gain.setValueAtTime(.16, ac.currentTime + d + .2); g.gain.linearRampToValueAtTime(0, ac.currentTime + d + .24);
      o.connect(g).connect(ac.destination); o.start(ac.currentTime + d); o.stop(ac.currentTime + d + .3);
    });
    setTimeout(() => ac.close(), 1200);
  } catch (err) { /* sense àudio */ }
}
async function editaPla(e) {
  const p = e.partit;
  const conv = e.convocats.filter(id => jug(id));
  let blocsPart = p.pla?.blocsPart || (p.minutsPart >= 20 ? 3 : 2);
  const caixa = el('div', {});
  const calcula = () => {
    const ara = Date.now();
    const ids = conv.slice().sort((a, b) => (a === p.porter ? -1 : b === p.porter ? 1 : perDorsal(a, b)));
    const opc = { ids, porter: p.porter, alCamp: D.equip.alCamp, parts: p.parts, minutsPart: p.minutsPart, blocsPart, campActual: p.camp.slice(),
      posicions: { rota: !!D.equip.rotaPos, comptes: comptesPos(), pref: prefPos(), actual: p.comencat ? p.posActual : null } };
    let m0 = {};
    if (p.comencat) {
      m0 = Object.fromEntries(ids.map(id => [id, FB.minutsDe(p, id, ara)]));
      Object.assign(opc, { minuts0: m0, desDe: { part: p.part, ms: FB.tempsPart(p, ara) } });
    }
    return { ids, blocs: FB.planRotacio(opc), m0 };
  };
  let pla;
  const pinta = () => {
    pla = calcula();
    const total = FB.minutsPla(pla.blocs, pla.m0);
    const vals = pla.ids.filter(id => id !== p.porter).map(id => total[id] || 0);
    const dif = vals.length ? (Math.max(...vals) - Math.min(...vals)) / 60000 : 0;
    const parts = [...new Set(pla.blocs.map(b => b.part))];
    const taula = el('table', { class: 'graella-pla' },
      el('thead', {}, el('tr', {}, el('th', {}), parts.map(pt => el('th', { colspan: pla.blocs.filter(b => b.part === pt).length, class: 'gp-part' }, T('{n}a part', { n: pt }))), el('th', {})),
        el('tr', {}, el('th', {}), pla.blocs.map(b => el('th', { class: 'gp-min' }, Math.round(((b.part - 1) * p.minutsPart * 60000 + b.ini) / 60000) + '′')), el('th', { class: 'gp-min' }, T('Min.')))),
      el('tbody', {}, pla.ids.map(id => el('tr', { class: id === p.porter ? 'por' : '' },
        el('td', { class: 'gp-nom' }, (jug(id)?.dorsal ? jug(id).dorsal + ' ' : '') + nom(id)),
        pla.blocs.map((b, i) => {
          const dins = b.camp.includes(id), abans = i > 0 && pla.blocs[i - 1].part === b.part && pla.blocs[i - 1].camp.includes(id);
          return el('td', { class: 'gp-c' + (dins ? ' dins' : '') + (dins && i > 0 && !abans && pla.blocs[i - 1].part === b.part ? ' entra' : '') }, dins && b.pos && b.pos[id] && b.pos[id] !== 'POR' ? T(POS_CURT[b.pos[id]]) : null);
        }),
        el('td', { class: 'gp-tot num' }, String(Math.round((total[id] || 0) / 60000)))))));
    posa(caixa, 
      el('div', { class: 'camp' }, el('label', {}, T('Canvis')),
        el('div', { class: 'segments' }, [2, 3, 4].map(n => el('button', { type: 'button', class: n === blocsPart ? 'on' : '', onclick: () => { blocsPart = n; pinta(); } },
          T('cada {m}′', { m: nf(p.minutsPart / n, (p.minutsPart / n) % 1 ? 1 : 0) }))))),
      el('p', { class: 'ajuda petit' }, [p.porter ? T('El porter juga tot el partit.') : null, p.comencat ? T('Es refà des d\'ara amb els minuts que ja porta cadascú.') : null,
        dif < 1 ? T('Tothom juga el mateix.') : T('Entre qui juga més i qui menys hi ha {d} minuts.', { d: Math.round(dif) })].filter(Boolean).join(' ')),
      el('label', { class: 'check-fila rota-pos' }, el('input', { type: 'checkbox', checked: !!D.equip.rotaPos, onchange: ev => { D.equip.rotaPos = ev.target.checked; desa(); pinta(); } }),
        el('span', { class: 'cos' }, el('b', {}, T('Rota les posicions')), el('small', { class: 'gris' }, D.equip.rotaPos ? T('Cadascú juga on menys ha jugat aquesta temporada: defensa, mig o davant.') : T('Cadascú juga a la seva posició habitual.')))),
      el('div', { class: 'graella-pla-emb' }, taula),
      el('p', { class: 'llegenda petit gris' }, el('i', { class: 'lg dins' }), T('al camp'), el('i', { class: 'lg entra' }, ), T('hi entra')));
  };
  pinta();
  const botons = [[T('Cancel·la'), false]];
  if (p.pla) botons.unshift([T('Treu el pla'), 'treu', 'perill']);
  if (!window.Capacitor) botons.push([T('Imprimeix'), 'imprimeix', 'sec']);
  botons.push([p.pla ? T('Fes servir aquest') : T('Fes servir el pla'), 'ok']);
  for (;;) {
    const r = await dialeg(T('Pla de rotació'), caixa, botons);
    if (r === 'imprimeix') { document.body.append(el('div', { class: 'per-imprimir' }, el('h2', {}, titolEvent(e) + ' · ' + T('Pla de rotació')), caixa)); window.print(); document.querySelector('.per-imprimir')?.remove(); continue; }
    if (r === 'treu') { p.pla = null; desa(); pintaPartit(); }
    if (r === 'ok') {
      p.pla = { blocsPart, blocs: pla.blocs, avisat: null };
      if (!p.comencat) {   // l'onze inicial passa a ser el del primer bloc
        const ara = Date.now();
        p.camp.filter(id => !pla.blocs[0].camp.includes(id)).forEach(id => FB.surt(p, id, ara));
        pla.blocs[0].camp.forEach(id => FB.entra(p, id, ara));
      } else { const b = FB.blocActual(pla.blocs, p, Date.now()); p.pla.avisat = b ? b.part + '-' + b.bloc : null; }
      desa(); pintaPartit();
    }
    return;
  }
}

// ------------------------------------------------------------------ targetes
async function posaTargeta(e) {
  const p = e.partit;
  let qui = null, color = 'groga';
  const conv = e.convocats.filter(id => jug(id) && !(p.expulsats || []).includes(id)).sort(perDorsal);
  const marca = ev => ev.currentTarget.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === ev.currentTarget));
  const cos = el('div', {},
    el('div', { class: 'segments tria-targeta' }, [['groga', T('Groga')], ['vermella', T('Vermella')]].map(([k, t]) =>
      el('button', { type: 'button', class: (k === color ? 'on ' : '') + k, onclick: ev => { color = k; marca(ev); } }, el('i', { class: 'tg ' + k }), t))),
    el('div', { class: 'etiq', style: 'margin-top:14px' }, T('A qui?')),
    el('div', { class: 'xips' }, conv.map(id => el('button', { type: 'button', class: 'xip-tria', onclick: ev => { qui = id; marca(ev); } }, (jug(id)?.dorsal ? jug(id).dorsal + ' · ' : '') + nom(id)))));
  if (!await dialeg(T('Targeta'), cos, [[T('Cancel·la'), false], [T('Apunta-la'), true]])) return;
  if (!qui) { avis(T('Tria el jugador.')); return; }
  const fora = FB.targeta(p, Date.now(), qui, color);
  if (fora && p.porter === qui) p.porter = null;
  if (fora && sel === qui) sel = null;
  desa(); pintaPartit();
  if (fora) avis(T('{n} és expulsat: l\'equip juga amb un menys.', { n: nom(qui) }));
}
async function golNostre(e) {
  const p = e.partit;
  let qui = null, assist = null;
  const llista = (onSet, cls) => el('div', { class: 'xips ' + cls }, el('button', { type: 'button', class: 'xip-tria', 'data-id': '', onclick: ev => onSet(null, ev) }, T('Ningú')),
    p.camp.slice().sort(perDorsal).map(id => el('button', { type: 'button', class: 'xip-tria', 'data-id': id, onclick: ev => onSet(id, ev) }, (jug(id)?.dorsal ? jug(id).dorsal + ' · ' : '') + nom(id))));
  const marca = (ev) => { ev.currentTarget.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === ev.currentTarget)); };
  const cos = el('div', {},
    el('div', { class: 'etiq' }, T('Qui l\'ha marcat?')), llista((id, ev) => { qui = id; marca(ev); }, 'qui'),
    el('div', { class: 'etiq', style: 'margin-top:14px' }, T('Assistència')), llista((id, ev) => { assist = id; marca(ev); }, 'assist'));
  const ok = await dialeg(T('Gol nostre'), cos, [[T('Cancel·la'), false], [T('Apunta el gol'), true]]);
  if (!ok) return;
  FB.gol(p, Date.now(), { qui, assist: assist !== qui ? assist : null });
  desa(); pintaPartit(); avisaGol(e);
  if (navigator.vibrate) navigator.vibrate([40, 60, 40]);
}
// el marcador al mòbil de les famílies que ho volen (servidor versió 6): sense noms, només el resultat i el minut
function avisaGol(e) {
  if (!v6() || !teFamilies() || !e || !e.partit) return;
  const [n, r] = FB.marcador(e.partit), g = e.partit.gols[e.partit.gols.length - 1];
  const res = e.casa === false ? (e.rival || T('Rival')) + ' ' + r + ' – ' + n + ' ' + nomEquip() : nomEquip() + ' ' + n + ' – ' + r + ' ' + (e.rival || T('Rival'));
  programaSinc(300);
  XC.avisaFamilies(S, { equip: D.id, tipus: 'directe', partit: e.id, titol: (g && g.rival ? T('Gol del rival') : T('Gol!')) + ' · ' + etiquetaEquip(),
    text: res + (g ? ' · ' + T('minut {m}', { m: g.min }) : '') }).catch(() => {});
}
function textResultat(e) {
  const p = e.partit, [gn, gr] = FB.marcador(p);
  const casa = e.casa !== false;
  const golejadors = {};
  p.gols.filter(g => !g.rival && g.qui).forEach(g => { golejadors[g.qui] = (golejadors[g.qui] || 0) + 1; });
  const linia = casa ? `${nomEquip()} ${gn} – ${gr} ${e.rival || T('Rival')}` : `${e.rival || T('Rival')} ${gr} – ${gn} ${nomEquip()}`;
  const gols = Object.entries(golejadors).map(([id, n]) => nom(id) + (n > 1 ? ` (${n})` : '')).join(', ');
  return linia + '\n' + diaLlarg(e) + (gols ? '\n' + T('Gols: {g}', { g: gols }) : '');
}
function resum(e) {
  const p = e.partit;
  const conv = e.convocats.filter(id => jug(id));
  const total = p.tempsTotal || 1;
  const files = conv.map(id => ({ id, m: p.minuts[id] || 0 })).sort((a, b) => b.m - a.m);
  const cos = el('div', {},
    el('p', { class: 'resultat-gran' }, textResultat(e).split('\n')[0]),
    el('p', { class: 'ajuda' }, textResultat(e).split('\n').slice(1).join(' · ')),
    el('h2', {}, T('Minuts jugats')),
    el('div', { class: 'llista' }, files.map(f => el('div', { class: 'item minuts-fila' }, dorsal(f.id),
      el('div', { class: 'cos' }, el('b', {}, nom(f.id)), el('div', { class: 'barra' + (f.m / total < 0.35 ? ' vermell' : '') }, el('i', { style: `width:${Math.min(100, 100 * f.m / total)}%` }))),
      el('span', { class: 'num' }, mins(f.m))))));
  dialeg(T('Resultat'), cos, [[T('Esborra'), 'esborra', 'perill'], [T('Comparteix'), 'comparteix', 'sec'], [T('Tanca'), null]]).then(async r => {
    if (r === 'comparteix') comparteix(T('Resultat'), textResultat(e) + '\n\nXoriguer Futbol');
    if (r === 'esborra' && await confirma(T('Esborra el resultat'), T('Es tornarà a posar el partit com si no s\'hagués jugat.'), T('Esborra'), true)) { e.partit = null; desa(); pintaPartit(); }
  });
}
let pantalla = null;
async function mantenPantalla(si) {
  try {
    if (si && !pantalla && navigator.wakeLock) { pantalla = await navigator.wakeLock.request('screen'); pantalla.onrelease = () => { pantalla = null; }; }
    if (!si && pantalla) { await pantalla.release(); pantalla = null; }
  } catch (e) { pantalla = null; }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && (vista === 'partit' || vista === 'entrenos')) VISTES[vista](); });

// ================================================================== CALENDARI
function pintaCalendari() {
  const v = $('#v-calendari');
  const hui = avui();
  const propers = D.events.filter(e => e.data >= hui && !(e.partit && e.partit.acabat) && !e.fcfGols).sort((a, b) => dt(a) - dt(b));
  const passats = D.events.filter(e => !propers.includes(e)).sort((a, b) => dt(b) - dt(a));
  const item = e => {
    const d = dt(e);
    let estat = null;
    if (e.tipus === 'partit' && e.partit && e.partit.acabat) {
      const [gn, gr] = FB.marcador(e.partit);
      estat = el('span', { class: 'xip ' + (gn > gr ? 'verd' : gn < gr ? 'vermell' : '') }, e.casa === false ? `${gr} – ${gn}` : `${gn} – ${gr}`);
    } else if (e.tipus === 'partit' && e.partit) estat = el('span', { class: 'xip taronja' }, T('A mitges'));
    else if (e.tipus === 'partit' && e.fcfGols) { const [gn, gr] = e.fcfGols; estat = el('span', { class: 'xip ' + (gn > gr ? 'verd' : gn < gr ? 'vermell' : '') }, e.casa === false ? `${gr} – ${gn}` : `${gn} – ${gr}`); }
    const vinc = Object.values(e.assistencia || {}).filter(x => x === 'si').length;
    const ses = e.sessio && D.sessions.find(x => x.id === e.sessio);
    const golsT = e.tipus === 'partit' && e.partit && e.partit.acabat ? textGolejadors(e) : '';
    const sub = e.tipus === 'partit' ? [e.hora, golsT ? '⚽ ' + golsT : e.lloc, T('{n} convocats', { n: (e.convocats || []).length }), resumRespostes(e)] : [e.hora, e.lloc, ses ? ses.nom : null, Object.keys(e.assistencia || {}).length ? T('han vingut {n}', { n: vinc }) : resumRespostes(e)];
    return el('div', { class: 'item clic event ' + e.tipus, onclick: () => editaEvent(e) },
      el('div', { class: 'dia' }, el('small', {}, d.toLocaleDateString(L, { weekday: 'short' })), el('b', {}, String(d.getDate())), el('small', {}, d.toLocaleDateString(L, { month: 'short' }))),
      el('div', { class: 'cos' }, el('b', {}, titolEvent(e)), el('small', {}, sub.filter(Boolean).join(' · '))),
      estat);
  };
  posa(v,
    capPagina({ context: ctxEquip(), titol: T('Calendari'), desc: T('Partits i entrenaments de l\'equip: convocatòries, respostes de les famílies i resultats.'),
      accions: [boto(D.equip.fcf ? T('Actualitza de la FCF') : T('Importa de la FCF'), 'baixa', importaFcf, 'sec'), boto(T('Entrenament'), 'mes', () => nouEvent('entreno'), 'sec'), boto(T('Partit'), 'mes', () => nouEvent('partit'))],
      mes: [[T('Actes'), 'baixa', actesFcf],
        propers.length ? [T('Al calendari del mòbil (.ics)'), 'calendari', exportaCalendari] : null] }),
    targetaClassif(),
    el('h2', {}, T('Properament')),
    propers.length ? el('div', { class: 'llista' }, propers.map(item)) : el('div', { class: 'buit' }, ic('calendari'), T('No hi ha res previst. Afegeix el proper partit o entrenament.')),
    passats.length ? el('h2', {}, T('Fet')) : null,
    passats.length ? el('div', { class: 'llista' }, passats.slice(0, 40).map(item)) : null);
}
function nouEvent(tipus) {
  const darrer = D.events.filter(e => e.tipus === tipus).sort((a, b) => dt(b) - dt(a))[0];
  const e = { id: nouId(), tipus, data: avui(), hora: darrer?.hora || (tipus === 'partit' ? '10:00' : '18:00'), rival: '', lloc: darrer && tipus === 'entreno' ? darrer.lloc : '', casa: true,
    convocats: disponibles(avui()), assistencia: {}, partit: null, nou: true };
  editaEvent(e);
}
async function editaEvent(e) {
  const c = (etiq, inp) => el('div', { class: 'camp' }, el('label', {}, etiq), inp);
  const data = el('input', { type: 'date', value: e.data });
  const hora = el('input', { type: 'time', value: e.hora || '' });
  const lloc = el('input', { value: e.lloc || '', placeholder: T('Camp, pavelló... (o l\'enllaç de Google Maps)'), maxlength: 200, list: 'llocs-club' });
  // 2.15: els camps del club (Instal·lacions), per triar-los i que «Què cal fer» sàpiga on es juga
  const llocsClub = el('datalist', { id: 'llocs-club' }, (((C.camps || {}).inst || {}).camps || []).map(x => el('option', { value: x.nom })));
  const rival = el('input', { value: e.rival || '', placeholder: T('Rival'), maxlength: 40 });
  const nota = el('input', { value: e.nota || '', placeholder: T('Hora de trobada, equipació...'), maxlength: 120 });
  const sessio = el('select', {}, el('option', { value: '' }, T('Cap')), D.sessions.map(ss => el('option', { value: ss.id, selected: e.sessio === ss.id }, `${ss.nom} · ${totalSessio(ss)}′`)));
  let casa = e.casa !== false;
  const seg = el('div', { class: 'segments' }, [[true, T('A casa')], [false, T('A fora')]].map(([k, t]) => el('button', { type: 'button', class: casa === k ? 'on' : '',
    onclick: ev => { casa = k; seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === ev.currentTarget)); } }, t)));
  const conv = new Set(e.convocats || []);
  const asis = { ...(e.assistencia || {}) };
  // a l'entrenament, els que la família ha dit que no vindrien ja surten marcats
  const diuNo = j => { const r = respostes()[D.id + ':' + j.id + ':' + e.id]; return !!r && r.va === false; };
  if (e.tipus === 'entreno' && !Object.keys(asis).length && e.data <= avui()) for (const j of D.jugadors) if (diuNo(j)) asis[j.id] = 'no';
  const pintes = [];
  const tasques = (e.tasques || []).map(x => ({ ...x }));
  const compta = el('span', { class: 'xip taronja' });
  const posaCompta = () => { compta.textContent = e.tipus === 'partit' ? String(conv.size) : T('{s} sí · {n} no', { s: Object.values(asis).filter(x => x === 'si').length, n: Object.values(asis).filter(x => x === 'no').length }); };
  const amon = e.tipus === 'partit' ? amonEquip() : {};
  const llistaJug = el('div', { class: 'llista triar' }, ordenats().map(j => {
    if (e.tipus === 'partit') {
      const r = el('label', { class: 'item check-fila' }, el('input', { type: 'checkbox', checked: conv.has(j.id), onchange: ev => { if (ev.target.checked) conv.add(j.id); else conv.delete(j.id); posaCompta(); } }),
        dorsal(j.id), el('span', { class: 'cos' }, j.nom, ' ', xipBaixa(j, e.data), xipSancio(j, e.data, amon)), xipResposta(e, j));
      return r;
    }
    const b = el('button', { type: 'button', class: 'asis ' + (asis[j.id] || '') });
    const pinta = () => { b.className = 'asis ' + (asis[j.id] || ''); b.textContent = asis[j.id] === 'si' ? T('Ha vingut') : asis[j.id] === 'no' ? T('No ha vingut') : '—'; };
    b.onclick = () => { asis[j.id] = asis[j.id] === 'si' ? 'no' : asis[j.id] === 'no' ? undefined : 'si'; if (!asis[j.id]) delete asis[j.id]; pinta(); posaCompta(); };
    pinta(); pintes.push(pinta);
    return el('div', { class: 'item' }, dorsal(j.id), el('span', { class: 'cos' }, j.nom, ' ', xipResposta(e, j)), b);
  }));
  posaCompta();
  // avisar les famílies (si tenen enllaç i el servidor ho permet): per defecte, si és nou o canvia el dia, l'hora o el lloc
  const potAvisar = v2() && teFamilies() && (e.data || avui()) >= avui();
  const avisaI = el('input', { type: 'checkbox', checked: !!e.nou });
  [data, hora, lloc].forEach(x => x.addEventListener('change', () => { avisaI.checked = true; }));
  const totsBoto = e.tipus === 'partit'
    ? boto(T('Tots'), null, () => { const tots = conv.size !== D.jugadors.length; ordenats().forEach(j => (tots ? conv.add(j.id) : conv.delete(j.id))); llistaJug.querySelectorAll('input').forEach(i => { i.checked = tots; }); posaCompta(); }, 'sec petit')
    : boto(T('Tots han vingut'), null, () => { ordenats().forEach(j => { asis[j.id] = diuNo(j) && asis[j.id] === 'no' ? 'no' : 'si'; }); pintes.forEach(p => p()); posaCompta(); }, 'sec petit');
  const cos = el('div', {},
    el('div', { class: 'camps' }, c(T('Dia'), data), c(T('Hora'), hora)),
    e.tipus === 'partit' ? c(T('Rival'), rival) : null,
    e.tipus === 'partit' ? el('div', { class: 'camp' }, seg) : null,
    c(T('Lloc'), lloc), llocsClub,
    e.tipus === 'partit' ? c(T('Nota per a les famílies'), nota) : null,
    e.tipus === 'partit' && !e.nou ? caixaHistorial(e) : null,
    e.tipus === 'entreno' && D.sessions.length ? c(T('Sessió'), sessio) : null,
    D.jugadors.length ? el('div', { class: 'fila', style: 'justify-content:space-between;margin:14px 0 8px' },
      el('span', { class: 'etiq', style: 'margin:0' }, e.tipus === 'partit' ? T('Convocats') : T('Qui ha vingut'), ' ', compta), totsBoto) : el('p', { class: 'ajuda' }, T('Afegeix jugadors a la plantilla per fer la convocatòria.')),
    D.jugadors.length ? llistaJug : null,
    caixaCotxes(e),
    v2() && teFamilies() ? caixaVoluntaris(e, tasques) : null,
    potAvisar ? el('label', { class: 'check-fila', style: 'margin-top:10px' }, avisaI, el('span', { class: 'cos' }, T('Avisa les famílies al mòbil'))) : null);
  const desaCamps = () => {
    Object.assign(e, { data: data.value || avui(), hora: hora.value, lloc: lloc.value.trim(), rival: rival.value.trim(), nota: nota.value.trim(), casa,
      convocats: ordenats().map(j => j.id).filter(id => conv.has(id)), assistencia: asis });
    if (e.tipus === 'entreno') { if (sessio.value) e.sessio = sessio.value; else delete e.sessio; }
    if (tasques.length) e.tasques = tasques; else delete e.tasques;
    if (e.nou) { delete e.nou; D.events.push(e); }
    desa();
  };
  const botons = [];
  if (!e.nou) botons.push([T('Esborra'), 'esborra', 'perill']);
  if (e.tipus === 'partit') botons.push([T('Comparteix'), 'comparteix', 'sec'], [T('Acta'), 'acta', 'sec']);
  if (e.tipus === 'partit' && !e.nou && ((e.partit && e.partit.acabat) || (!e.partit && e.data <= avui()))) botons.push([T('Gols i targetes'), 'gols', 'sec']);
  if (!nomesSeguiment() && e.tipus === 'partit' && !(e.partit && e.partit.acabat) && !(e.data < avui() && !e.partit)) botons.push([e.partit ? T('Continua el partit') : T('Comença el partit'), 'comenca', 'sec']);
  if (e.tipus === 'entreno' && D.sessions.length) botons.push([T('Comença la sessió'), 'sessio', 'sec']);
  botons.push([T('Desa'), 'desa']);
  const r = await dialeg(e.tipus === 'partit' ? (e.nou ? T('Partit nou') : T('Partit')) : (e.nou ? T('Entrenament nou') : T('Entrenament')), cos, botons);
  if (!r) return;
  if (r === 'esborra') {
    if (await confirma(T('Esborra'), T('S\'esborrarà «{t}» del {d}.', { t: titolEvent(e), d: diaCurt(e) }), T('Esborra'), true)) {
      D.events = D.events.filter(x => x !== e); if (D.directe === e.id) D.directe = null; desa(); VISTES[vista]();
    }
    return;
  }
  const eraNou = !!e.nou;
  desaCamps();
  if (potAvisar && avisaI.checked && e.data >= avui()) avisaEvent(e, !eraNou);
  if (r === 'comparteix') comparteix(T('Convocatòria'), textConvocatoria(e));
  if (r === 'acta') imprimeix(fullActa(e));
  if (r === 'gols') { editaGols(e); return; }
  if (r === 'comenca') { preparaPartit(e); return; }
  if (r === 'sessio') { const ss = D.sessions.find(x => x.id === e.sessio); if (ss) comencaSessio(ss); else avis(T('Tria primer la sessió.')); return; }
  VISTES[vista]();
}
// 2.15: fora de casa, l'enllaç de Google Maps del camp (o el que hagi enganxat l'entrenador al «Lloc»)
const urlMapa = l => /^https?:\/\//i.test(l) ? l : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(l);
const comArribar = e => e && e.tipus === 'partit' && (e.casa === false || /^https?:\/\//i.test(e.lloc || '')) && (e.lloc || '').trim() ? urlMapa(e.lloc.trim()) : null;
function textConvocatoria(e) {
  const dies = diaLlarg(e);
  const lin = [T('CONVOCATÒRIA · {e}', { e: nomEquip() }), '', titolEvent(e), dies.charAt(0).toUpperCase() + dies.slice(1) + (e.hora ? ' · ' + e.hora : ''), e.lloc && !/^https?:\/\//i.test(e.lloc) ? T('Lloc: {l}', { l: e.lloc }) : null, comArribar(e) ? T('Com arribar-hi: {u}', { u: comArribar(e) }) : null, e.nota || null, '',
    T('Convocats ({n}):', { n: e.convocats.length }), ...e.convocats.map(id => '· ' + (jug(id)?.dorsal ? jug(id).dorsal + ' ' : '') + nom(id))];
  const no = D.jugadors.filter(j => !e.convocats.includes(j.id));
  if (no.length) lin.push('', T('No convocats: {n}', { n: no.map(j => j.nom).join(', ') }));
  if (e.tasques && e.tasques.length) lin.push('', T('Voluntaris:'), textVoluntaris(e));
  lin.push('', T('Si algú no pot venir, aviseu-me, si us plau.'));
  return lin.filter(x => x !== null).join('\n');
}

// ================================================================== SESSIONS D'ENTRENAMENT
// Biblioteca d'exercicis (amb minuts i material) i sessions fetes amb exercicis. Durant l'entrenament, un
// cronòmetre passa d'un exercici a l'altre i xiula quan toca canviar.
const TIPUS_EX = { escalfament: 'Escalfament', tecnica: 'Tècnica', tactica: 'Tàctica', forca: 'Força', resistencia: 'Resistència', recuperacio: 'Recuperació de lesions',
  fisic: 'Físic', partidet: 'Partidet', calma: 'Tornada a la calma' };
// el catàleg (js/exercicis.js): en tria uns quants i passen a la biblioteca del club
async function cataleg() {
  const LL = (window.XIDIOMA && window.XIDIOMA.L) || 'ca';
  const tots = (window.XEXERCICIS ? window.XEXERCICIS.llista : []).map(([id, tipus, min, edat, t]) => { const [nomE, material, desc] = t[LL] || t.ca; return { id, tipus, min, edat, nom: nomE, material, desc }; });
  const ja = new Set(D.exercicis.map(x => x.cat).filter(Boolean));
  let filtre = 'tot';
  const triats = new Set();
  const seg = el('div', { class: 'segments seg-cat' });
  const llista = el('div', { class: 'llista cataleg' });
  const compte = el('span', { class: 'gris petit' });
  const pinta = () => {
    const tipus = ['tot', ...Object.keys(TIPUS_EX).filter(k => tots.some(x => x.tipus === k))];
    posa(seg, tipus.map(k => el('button', { type: 'button', class: filtre === k ? 'on' : '', onclick: () => { filtre = k; pinta(); } }, k === 'tot' ? T('Tots') : T(TIPUS_EX[k]))));
    posa(llista, tots.filter(x => filtre === 'tot' || x.tipus === filtre).map(x => {
      const c = el('input', { type: 'checkbox', checked: triats.has(x.id) || ja.has(x.id), disabled: ja.has(x.id), onchange: ev => { if (ev.target.checked) triats.add(x.id); else triats.delete(x.id); compte.textContent = T('{n} triats', { n: triats.size }); } });
      return el('label', { class: 'item check-fila ex-cat' + (ja.has(x.id) ? ' ja' : '') }, c,
        el('span', { class: 'cos' }, el('b', {}, x.nom), el('small', { class: 'gris', style: 'display:block' }, [T(TIPUS_EX[x.tipus]), x.min + '′', T('des de {n} anys', { n: x.edat }), x.material && x.material !== '—' ? x.material : null, ja.has(x.id) ? T('Ja és a la biblioteca') : null].filter(Boolean).join(' · ')),
          el('small', { style: 'display:block' }, x.desc)));
    }));
  };
  pinta();
  const r = await dialeg(T('Catàleg d\'exercicis'), el('div', {},
    el('p', { class: 'ajuda petit' }, T('Tria els que vulguis: passen a la biblioteca del club i els pots canviar. Els de recuperació de lesions, sempre amb el vistiplau del metge o del fisioterapeuta.')),
    seg, llista, compte), [[T('Cancel·la'), false], [T('Afegeix-los'), true]]);
  if (!r || !triats.size) return;
  for (const x of tots.filter(y => triats.has(y.id))) D.exercicis.push({ id: nouId(), nom: x.nom, tipus: x.tipus, min: x.min, material: x.material, desc: x.desc, cat: x.id });
  desa(); pintaEntrenos(); avis(T('{n} exercicis afegits a la biblioteca.', { n: triats.size }));
}
const ex = id => D.exercicis.find(x => x.id === id);
const itemsSessio = ss => ss.items.filter(it => ex(it.ex));
const minItem = it => +it.min || +ex(it.ex)?.min || 0;
const totalSessio = ss => itemsSessio(ss).reduce((a, it) => a + minItem(it), 0);
function materialSessio(ss) {
  const vist = new Map();
  for (const it of itemsSessio(ss)) for (const m of (ex(it.ex).material || '').split(/[,;·]/)) {
    const t = m.trim(); if (t && t !== '—' && !vist.has(t.toLowerCase())) vist.set(t.toLowerCase(), t);
  }
  return [...vist.values()];
}
let cronoSessio = null;
function pintaEntrenos() {
  clearInterval(cronoSessio);
  const v = $('#v-entrenos');
  if (D.sessioViva && D.sessions.some(x => x.id === D.sessioViva.id)) { posa(v, vistaSessio()); return; }
  D.sessioViva = null;
  const grups = Object.keys(TIPUS_EX).map(t => [t, D.exercicis.filter(x => x.tipus === t).sort((a, b) => a.nom.localeCompare(b.nom, L))]).filter(([, l]) => l.length);
  const fitxaEx = x => el('div', { class: 'item clic exercici', onclick: () => editaExercici(x) },
    el('div', { class: 'cos' }, el('b', {}, x.nom), el('small', {}, [x.material && x.material !== '—' ? x.material : null, x.desc ? x.desc.slice(0, 70) + (x.desc.length > 70 ? '…' : '') : null].filter(Boolean).join(' · '))),
    el('span', { class: 'xip' }, (+x.min || 0) + '′'));
  posa(v,
    capPagina({ context: ctxEquip(), titol: T('Entrenaments'), desc: T('Les sessions preparades i la biblioteca d\'exercicis de l\'equip. Comença una sessió i el cronòmetre et guia.'),
      accions: [window.XEXERCICIS ? boto(T('Catàleg d\'exercicis'), 'plantilla', cataleg, 'sec') : null,
        boto(T('Exercici nou'), 'mes', () => editaExercici({ id: nouId(), nom: '', tipus: 'tecnica', min: 10, material: '', desc: '', nou: true }), 'sec'),
        boto(T('Sessió nova'), 'mes', () => editaSessio({ id: nouId(), nom: '', items: [], nota: '', nou: true }))] }),
    el('h2', {}, T('Sessions'), D.sessions.length ? el('span', { class: 'compte' }, String(D.sessions.length)) : null),
    D.sessions.length ? el('div', { class: 'llista' }, D.sessions.map(ss => el('div', { class: 'item clic', onclick: () => editaSessio(ss) },
      el('div', { class: 'cos' }, el('b', {}, ss.nom || T('Sessió sense nom')), el('small', {}, T('{n} exercicis', { n: itemsSessio(ss).length }) + ' · ' + T('{m} min', { m: totalSessio(ss) }))),
      el('button', { class: 'b petit', type: 'button', onclick: ev => { ev.stopPropagation(); comencaSessio(ss); } }, ic('play'), el('span', {}, T('Comença')))))) :
      el('div', { class: 'buit' }, ic('xiulet'), T('Prepara l\'entrenament: tria exercicis de la biblioteca i l\'app et dirà quant dura i quin material cal.')),
    el('h2', {}, T('Exercicis'), D.exercicis.length ? el('span', { class: 'compte' }, String(D.exercicis.length)) : null),
    grups.map(([t, l]) => el('div', {}, el('div', { class: 'etiq grup-ex' }, T(TIPUS_EX[t])), el('div', { class: 'llista' }, l.map(fitxaEx)))),
    !D.exercicis.some(x => x.exemple) ? el('div', { class: 'targeta', style: 'margin-top:12px' },
      el('p', { class: 'ajuda' }, T('Comença amb vuit exercicis bàsics (escalfament, rondo, passades, xuts, 3 contra 2, partidet...) i una sessió d\'exemple. Després els pots canviar.')),
      boto(T('Afegeix exercicis d\'exemple'), 'mes', afegeixExemples, 'sec')) : null);
}
function afegeixExemples() {
  const E = [
    ['escalfament', 10, T('Escalfament amb pilota'), T('Pilotes, cons'), T('Conducció lliure per l\'espai, amb canvis de ritme i de direcció quan sona el xiulet. Al final, mobilitat articular.')],
    ['tecnica', 10, T('Rondo 4 contra 1'), T('Pilotes, pitralls, cons'), T('Quadrat de 8 × 8 m. Quatre jugadors es passen la pilota a un o dos tocs; qui la perd entra al mig.')],
    ['tecnica', 10, T('Conducció i regat entre cons'), T('Cons, pilotes'), T('Fila de cons separats 1,5 m. Conduir amb les dues cames, per dins i per fora, i acabar amb una passada.')],
    ['tecnica', 10, T('Passada i control per parelles'), T('Pilotes'), T('Parelles a 10 m. Control orientat amb una cama i passada amb l\'altra. Cada 2 minuts, més distància.')],
    ['tecnica', 15, T('Xuts a porteria'), T('Pilotes, porteria, cons'), T('Paret amb l\'entrenador i xut des de fora de l\'àrea. Alterneu la cama dreta i l\'esquerra.')],
    ['tactica', 15, T('3 contra 2 en atac'), T('Pilotes, pitralls, porteria'), T('Tres atacants contra dos defenses i el porter. Qui té la pilota, qui li dona suport i qui es desmarca.')],
    ['partidet', 20, T('Partidet'), T('Pitralls, porteries petites'), T('Camp petit, amb una regla per treballar el que heu entrenat (per exemple, el gol val doble després de cinc passades).')],
    ['calma', 5, T('Estiraments i tornada a la calma'), '', T('Estiraments suaus i una xerrada curta: què hem après avui.')],
  ];
  const nous = E.map(([tipus, min, nomE, material, desc]) => ({ id: nouId(), nom: nomE, tipus, min, material, desc, exemple: true }));
  D.exercicis.push(...nous);
  D.sessions.push({ id: nouId(), nom: T('Sessió d\'exemple'), items: [0, 1, 3, 5, 6, 7].map(i => ({ ex: nous[i].id, min: nous[i].min })), nota: '' });
  desa(); pintaEntrenos(); avis(T('S\'han afegit 8 exercicis i una sessió.'));
}
async function editaExercici(x) {
  const c = (etiq, inp) => el('div', { class: 'camp' }, el('label', {}, etiq), inp);
  const nomI = el('input', { value: x.nom, maxlength: 50, placeholder: T('Rondo, 2 contra 1, circuit...') });
  const tipusI = el('select', {}, Object.entries(TIPUS_EX).map(([k, t]) => el('option', { value: k, selected: x.tipus === k }, T(t))));
  const minI = el('input', { type: 'number', min: 1, max: 120, value: x.min || 10, inputmode: 'numeric' });
  const matI = el('input', { value: x.material || '', maxlength: 80, placeholder: T('Pilotes, cons, pitralls...') });
  const descI = el('textarea', { rows: 4, maxlength: 600, placeholder: T('Com es fa, l\'espai, les regles, què cal corregir...') });
  descI.value = x.desc || '';
  const cos = el('div', {}, c(T('Nom'), nomI), el('div', { class: 'camps' }, c(T('Tipus'), tipusI), c(T('Minuts'), minI)), c(T('Material'), matI), c(T('Explicació'), descI));
  const botons = x.nou ? [] : [[T('Esborra'), 'esborra', 'perill']];
  botons.push([T('Cancel·la'), false], [T('Desa'), 'desa']);
  const r = await dialeg(x.nou ? T('Exercici nou') : T('Exercici'), cos, botons);
  if (r === 'desa') {
    if (!nomI.value.trim()) { avis(T('Posa-li un nom.')); return; }
    Object.assign(x, { nom: nomI.value.trim(), tipus: tipusI.value, min: Math.max(1, Math.min(120, +minI.value || 10)), material: matI.value.trim(), desc: descI.value.trim() });
    if (x.nou) { delete x.nou; D.exercicis.push(x); }
    desa(); pintaEntrenos();
  } else if (r === 'esborra') {
    const usat = D.sessions.filter(ss => ss.items.some(it => it.ex === x.id)).length;
    if (!await confirma(T('Esborra'), usat ? T('«{n}» és en {s} sessions i en desapareixerà.', { n: x.nom, s: usat }) : T('S\'esborrarà «{q}».', { q: x.nom }), T('Esborra'), true)) return;
    D.exercicis = D.exercicis.filter(y => y !== x);
    D.sessions.forEach(ss => { ss.items = ss.items.filter(it => it.ex !== x.id); });
    desa(); pintaEntrenos();
  }
}
function textSessio(ss) {
  const lin = [T('SESSIÓ · {n}', { n: ss.nom || nomEquip() }), T('Total: {m} min', { m: totalSessio(ss) })];
  const mat = materialSessio(ss);
  if (mat.length) lin.push(T('Material: {m}', { m: mat.join(', ') }));
  lin.push('');
  let t = 0;
  itemsSessio(ss).forEach((it, i) => {
    const x = ex(it.ex), m = minItem(it);
    lin.push(`${i + 1}. ${x.nom} · ${m}′  (${t}′–${t + m}′)`); t += m;
    if (x.desc) lin.push('   ' + x.desc);
  });
  if (ss.nota) lin.push('', ss.nota);
  return lin.join('\n');
}
function fullSessio(ss) {
  let t = 0;
  const mat = materialSessio(ss);
  return el('section', { class: 'full-informe' },
    el('p', { class: 'fi-equip' }, [nomEquip(), D.equip.categoria].filter(Boolean).join(' · ')),
    el('h1', {}, ss.nom || T('Sessió')),
    el('p', { class: 'fi-sub' }, T('Total: {m} min', { m: totalSessio(ss) }) + (mat.length ? ' · ' + T('Material: {m}', { m: mat.join(', ') }) : '')),
    el('table', {}, itemsSessio(ss).map(it => {
      const x = ex(it.ex), m = minItem(it), r = el('tr', {}, el('th', {}, `${t}′–${t + m}′`), el('td', {}, el('b', {}, x.nom), x.desc ? el('div', {}, x.desc) : null, x.material ? el('small', {}, x.material) : null));
      t += m; return r;
    })),
    ss.nota ? el('div', { class: 'fi-coment' }, el('p', {}, ss.nota)) : null);
}
async function editaSessio(ss) {
  const items = ss.items.filter(it => ex(it.ex)).map(it => ({ ...it }));
  const nomI = el('input', { value: ss.nom, maxlength: 50, placeholder: T('Dimarts: passada i control') });
  const notaI = el('textarea', { rows: 2, maxlength: 300, placeholder: T('Objectiu de la sessió, recordatoris...') });
  notaI.value = ss.nota || '';
  const llista = el('div', {}), resum = el('div', { class: 'resum-sessio' });
  const actual = () => ({ ...ss, nom: nomI.value.trim(), items, nota: notaI.value.trim() });
  const pinta = () => {
    let t = 0;
    posa(llista, items.length ? el('div', { class: 'llista items-sessio' }, items.map((it, i) => {
      const x = ex(it.ex), ini = t; t += minItem(it);
      const minI = el('input', { type: 'number', min: 1, max: 120, value: minItem(it), inputmode: 'numeric', class: 'min-item', 'aria-label': T('Minuts'),
        onchange: ev => { it.min = Math.max(1, Math.min(120, +ev.target.value || x.min)); pinta(); } });
      return el('div', { class: 'item' }, el('span', { class: 'is-ini num' }, ini + '′'),
        el('div', { class: 'cos' }, el('b', {}, x.nom), el('small', {}, T(TIPUS_EX[x.tipus] || ''))), minI,
        el('button', { class: 'boto-ic', type: 'button', 'aria-label': T('Puja'), disabled: i === 0, onclick: () => { [items[i - 1], items[i]] = [items[i], items[i - 1]]; pinta(); } }, ic('puja')),
        el('button', { class: 'boto-ic', type: 'button', 'aria-label': T('Treu'), onclick: () => { items.splice(i, 1); pinta(); } }, ic('tanca')));
    })) : el('p', { class: 'ajuda' }, D.exercicis.length ? T('Afegeix exercicis de la biblioteca.') : T('Encara no tens exercicis. Afegeix-ne a la biblioteca o posa els d\'exemple.')));
    const mat = materialSessio(actual());
    posa(resum, el('b', {}, T('Total: {m} min', { m: t })), mat.length ? el('small', {}, T('Material: {m}', { m: mat.join(', ') })) : null);
  };
  const tria = el('select', { onchange: ev => { const x = ex(ev.target.value); if (x) { items.push({ ex: x.id, min: x.min }); pinta(); } ev.target.value = ''; } },
    el('option', { value: '' }, T('Afegeix un exercici...')),
    Object.entries(TIPUS_EX).map(([k, t]) => { const l = D.exercicis.filter(x => x.tipus === k); return l.length ? el('optgroup', { label: T(t) }, l.map(x => el('option', { value: x.id }, `${x.nom} · ${x.min}′`))) : null; }));
  pinta();
  const cos = el('div', {}, el('div', { class: 'camp' }, el('label', {}, T('Nom')), nomI), resum, llista, D.exercicis.length ? el('div', { class: 'camp' }, tria) : null,
    el('div', { class: 'camp' }, el('label', {}, T('Nota')), notaI));
  const botons = ss.nou ? [] : [[T('Esborra'), 'esborra', 'perill']];
  botons.push([T('Comparteix'), 'comparteix', 'sec']);
  if (!window.Capacitor) botons.push([T('Imprimeix'), 'imprimeix', 'sec']);
  botons.push([T('Comença'), 'comenca', 'sec'], [T('Desa'), 'desa']);
  const r = await dialeg(ss.nou ? T('Sessió nova') : T('Sessió'), cos, botons);
  if (!r) return;
  if (r === 'esborra') {
    if (await confirma(T('Esborra'), T('S\'esborrarà «{q}».', { q: ss.nom || T('Sessió') }), T('Esborra'), true)) {
      D.sessions = D.sessions.filter(x => x !== ss); D.events.forEach(e => { if (e.sessio === ss.id) delete e.sessio; }); desa(); pintaEntrenos();
    }
    return;
  }
  Object.assign(ss, actual());
  if (!ss.nom) ss.nom = T('Sessió del {d}', { d: new Date().toLocaleDateString(L, { day: 'numeric', month: 'short' }) });
  if (ss.nou) { delete ss.nou; D.sessions.push(ss); }
  desa();
  if (r === 'comparteix') comparteix(ss.nom, textSessio(ss));
  if (r === 'imprimeix') imprimeix(fullSessio(ss));
  if (r === 'comenca') { comencaSessio(ss); return; }
  pintaEntrenos();
}
function comencaSessio(ss) {
  if (!itemsSessio(ss).length) { avis(T('Aquesta sessió encara no té exercicis.')); editaSessio(ss); return; }
  D.sessioViva = { id: ss.id, idx: 0, ini: Date.now(), pausa: null };
  desa(); mostra('entrenos');
}
// on som de la sessió: passa els exercicis acabats (encara que l'app hagi estat tancada)
function avancaSessio(sv, items, ara) {
  let passat = false;
  while (!sv.pausa && sv.idx < items.length && ara - sv.ini >= minItem(items[sv.idx]) * 60000) { sv.ini += minItem(items[sv.idx]) * 60000; sv.idx++; passat = true; }
  return passat;
}
function vistaSessio() {
  const sv = D.sessioViva, ss = D.sessions.find(x => x.id === sv.id), items = itemsSessio(ss);
  if (avancaSessio(sv, items, Date.now())) desa();
  if (sv.idx >= items.length) {
    return el('div', { class: 'targeta sessio-viva fi' }, el('p', { class: 'sv-pas' }, ss.nom), el('h3', { class: 'sv-nom' }, T('Sessió acabada')),
      el('p', { class: 'ajuda' }, T('{n} exercicis, {m} minuts.', { n: items.length, m: totalSessio(ss) })),
      el('div', { class: 'botons' }, boto(T('Tanca'), 'ok', () => { D.sessioViva = null; desa(); pintaEntrenos(); })));
  }
  const it = items[sv.idx], x = ex(it.ex), dur = minItem(it) * 60000, seg = items[sv.idx + 1];
  const queda = a => Math.max(0, dur - ((sv.pausa || a) - sv.ini));
  const restaTotal = a => queda(a) + items.slice(sv.idx + 1).reduce((s2, y) => s2 + minItem(y) * 60000, 0);
  const crono = el('b', { class: 'sv-crono num' }, mmss(queda(Date.now()) + 999));
  const barra = el('i', { style: `width:${100 * (1 - queda(Date.now()) / dur)}%` });
  const total = el('small', { class: 'gris' }, T('Falten {t} de sessió', { t: mmss(restaTotal(Date.now()) + 999) }));
  const ves = i => { const a = Date.now(); sv.idx = Math.max(0, i); sv.ini = a; if (sv.pausa) sv.pausa = a; desa(); pintaEntrenos(); };
  const caixa = el('div', { class: 'sessio-viva-emb' },
    el('div', { class: 'targeta sessio-viva' + (sv.pausa ? ' aturada' : '') },
      el('p', { class: 'sv-pas' }, T('Exercici {i} de {n}', { i: sv.idx + 1, n: items.length }) + ' · ' + T(TIPUS_EX[x.tipus] || '')),
      el('h3', { class: 'sv-nom' }, x.nom), crono, el('div', { class: 'barra' }, barra), total,
      x.material ? el('p', { class: 'sv-mat' }, ic('info'), x.material) : null,
      x.desc ? el('p', { class: 'sv-desc' }, x.desc) : null,
      el('div', { class: 'botons sv-botons' },
        boto(null, 'desfes', () => ves(sv.idx - 1), 'sec'),
        sv.pausa ? boto(T('Continua'), 'play', () => { sv.ini += Date.now() - sv.pausa; sv.pausa = null; desa(); pintaEntrenos(); })
          : boto(T('Atura'), 'pausa', () => { sv.pausa = Date.now(); desa(); pintaEntrenos(); }, 'sec'),
        boto(T('Següent'), 'canvi', () => ves(sv.idx + 1), 'sec'))),
    seg ? el('div', { class: 'item sv-seg' }, el('div', { class: 'cos' }, el('small', {}, T('Després')), el('b', {}, ex(seg.ex).nom)), el('span', { class: 'xip' }, minItem(seg) + '′')) : null,
    el('div', { class: 'botons' }, boto(T('Acaba la sessió'), 'tanca', async () => { if (await confirma(T('Acaba la sessió'), T('Es tancarà el cronòmetre.'), T('Acaba'))) { D.sessioViva = null; desa(); pintaEntrenos(); } }, 'sec')));
  cronoSessio = setInterval(() => {
    if (vista !== 'entrenos' || !document.body.contains(crono)) { clearInterval(cronoSessio); return; }
    const a = Date.now();
    if (!sv.pausa && a - sv.ini >= dur) { avisCanvi(); pintaEntrenos(); return; }
    crono.textContent = mmss(queda(a) + 999);
    barra.style.width = 100 * (1 - queda(a) / dur) + '%';
    total.textContent = T('Falten {t} de sessió', { t: mmss(restaTotal(a) + 999) });
  }, 250);
  mantenPantalla(true);
  return caixa;
}

// ================================================================== PLANTILLA
let ordre = 'dorsal';
// avís de documents a la plantilla (només si l'equip els fa servir)
function xipDocs(j) {
  if (!usaDocs(D)) return null;
  const p = G.pendentsDocs(j, avui());
  if (!p.length) return null;
  const v = p.find(x => x.nivell === 'vermell');
  return el('span', { class: 'xip ' + (v ? 'vermell' : 'taronja') + ' xip-baixa', title: p.map(textDoc).join(', ') }, v ? textDoc(v) : T('Documents: {n}', { n: p.length }));
}
function pintaPlantilla() {
  const v = $('#v-plantilla');
  const E = FB.estadistiques(D.jugadors, D.events);
  const fets = D.events.filter(e => e.tipus === 'partit' && e.partit && e.partit.acabat);
  let g = 0, e2 = 0, gu = 0, em = 0;
  fets.forEach(e => { const [a, b] = FB.marcador(e.partit); g += a; e2 += b; if (a > b) gu++; else if (a === b) em++; });
  const nom1 = el('input', { placeholder: T('Nom del jugador'), maxlength: 30, enterkeyhint: 'done' });
  const dors = el('input', { placeholder: T('Dorsal'), inputmode: 'numeric', maxlength: 3, style: 'max-width:90px' });
  const afegeix = () => {
    const n = nom1.value.trim(); if (!n) return;
    D.jugadors.push({ id: nouId(), nom: n, dorsal: dors.value.trim(), pos: '' });
    // si hi ha partits previstos, el nou jugador hi queda convocat
    D.events.filter(e => e.tipus === 'partit' && !e.partit && e.data >= avui()).forEach(e => e.convocats.push(D.jugadors[D.jugadors.length - 1].id));
    desa(); pintaPlantilla(); setTimeout(() => $('#v-plantilla input').focus(), 30);
  };
  nom1.onkeydown = ev => { if (ev.key === 'Enter') afegeix(); };
  dors.onkeydown = ev => { if (ev.key === 'Enter') afegeix(); };
  const amb = D.jugadors.map(j => ({ j, s: E[j.id], pct: E[j.id].possibles ? E[j.id].minuts / E[j.id].possibles : null }));
  const sorts = { dorsal: (a, b) => perDorsal(a.j.id, b.j.id), minuts: (a, b) => (a.pct ?? 2) - (b.pct ?? 2), gols: (a, b) => b.s.gols - a.s.gols || b.s.assist - a.s.assist };
  amb.sort(sorts[ordre]);
  const ambMinuts = amb.filter(x => x.pct !== null);
  const mitjana = ambMinuts.length ? ambMinuts.reduce((s, x) => s + x.pct, 0) / ambMinuts.length : 0;
  const menys = ambMinuts.slice().sort((a, b) => a.pct - b.pct)[0];
  const amon = amonEquip(), proper = propersPartits()[0];
  posa(v,
    capPagina({ context: ctxEquip(), titol: T('Plantilla'), desc: T('Els jugadors, amb els minuts, els gols i la fitxa de cadascun (documents, família i talles).') }),
    fets.length ? el('div', { class: 'xifres' },
      el('div', { class: 'xifra' }, el('small', {}, T('Partits')), el('b', {}, String(fets.length))),
      el('div', { class: 'xifra' }, el('small', {}, T('G · E · P')), el('b', {}, `${gu}·${em}·${fets.length - gu - em}`)),
      el('div', { class: 'xifra' }, el('small', {}, T('Gols a favor')), el('b', {}, String(g))),
      el('div', { class: 'xifra' }, el('small', {}, T('Gols en contra')), el('b', {}, String(e2)))) : null,
    ambMinuts.length ? el('div', { class: 'targeta justos' },
      el('h3', {}, ic('rellotge'), T('Minuts justos')),
      el('p', { class: 'ajuda' }, T('De mitjana, cada jugador ha jugat el {p}% dels minuts dels partits on ha estat convocat.', { p: Math.round(100 * mitjana) }) +
        (menys && menys.pct < mitjana - 0.12 ? ' ' + T('Qui menys: {n} ({p}%).', { n: menys.j.nom, p: Math.round(100 * menys.pct) }) : ' ' + T('Els minuts estan ben repartits.'))),
      el('div', { class: 'barres-justos' }, ambMinuts.slice().sort((a, b) => a.pct - b.pct).map(x => el('div', { class: 'bj' + (x.pct < mitjana - 0.12 ? ' poc' : '') },
        el('span', { class: 'bj-nom' }, x.j.nom), el('div', { class: 'barra' }, el('i', { style: `width:${Math.round(100 * x.pct)}%` })), el('span', { class: 'num' }, Math.round(100 * x.pct) + '%'))))) : null,
    blocAmonestacions(),
    el('div', { class: 'fila', style: 'justify-content:space-between;margin-top:18px' }, el('h2', { style: 'margin:0' }, T('Jugadors'), el('span', { class: 'compte' }, String(D.jugadors.length))),
      D.jugadors.length > 1 ? el('div', { class: 'segments petits' }, [['dorsal', T('Dorsal')], ['minuts', T('Minuts')], ['gols', T('Gols')]].map(([k, t]) =>
        el('button', { type: 'button', class: ordre === k ? 'on' : '', onclick: () => { ordre = k; pintaPlantilla(); } }, t))) : null),
    D.jugadors.length ? el('div', { class: 'llista llista-jugadors', style: 'margin-top:8px' }, amb.map(({ j, s, pct }) => el('div', { class: 'item clic', onclick: () => fitxa(j, s) },
      dorsal(j.id),
      el('div', { class: 'cos' }, el('b', {}, j.nom, j.pos ? el('span', { class: 'xip', style: 'margin-left:6px' }, T(POS_CURT[j.pos])) : null, deBaixa(j) ? ' ' : null, xipBaixa(j), proper ? xipSancio(j, proper.data, amon) : null, xipDocs(j)),
        el('small', {}, s.convocat ? T('{j} de {c} partits · {m}′', { j: s.jugats, c: s.convocat, m: Math.round(s.minuts / 60000) }) : T('Encara no ha jugat'))),
      el('div', { class: 'stats-dreta' }, pct !== null ? el('b', { class: pct < mitjana - 0.12 ? 'poc' : '' }, Math.round(100 * pct) + '%') : null,
        s.gols || s.assist ? el('small', {}, [s.gols ? (s.gols === 1 ? T('1 gol') : T('{g} gols', { g: s.gols })) : null, s.assist ? T('{a} ass.', { a: s.assist }) : null].filter(Boolean).join(' · ')) : null)))) : el('div', { class: 'buit' }, ic('plantilla'), T('Afegeix els jugadors de l\'equip.')),
    ENT ? el('p', { class: 'ajuda petit', style: 'margin-top:12px' }, T('Les altes i baixes de jugadors i les seves dades les porta el club.')) : el('div', { class: 'targeta', style: 'margin-top:12px' },
      el('div', { class: 'fila' }, dors, nom1, boto(T('Afegeix'), 'mes', afegeix, 'sec')),
      el('button', { class: 'enllac', type: 'button', onclick: afegeixMolts }, T('Enganxa una llista de noms'))),
    D.jugadors.length ? el('div', { class: 'botons' }, boto(T('Informes per a les famílies'), 'comparteix', informes, 'sec'), boto(T('Exporta la temporada'), 'baixa', () => exportaTemporada(E), 'sec'),
      S ? boto(T('Enllaços per a les famílies'), 'cadenat', enllacosEquip, 'sec') : null,
      S ? boto(T('Comunicats'), 'xiulet', comunicats, 'sec') : null) : null);
}
// ------------------------------------------------------------------ amonestacions (Plantilla)
function blocAmonestacions() {
  const A = amonEquip(), N = cicleGrogues(), proper = propersPartits()[0];
  const l = ordenats().map(j => ({ j, r: A[j.id] })).filter(x => x.r && (x.r.grogues || x.r.vermelles || x.r.pendents))
    .sort((a, b) => (b.r.pendents - a.r.pendents) || (b.r.cicle - a.r.cicle) || (b.r.vermelles - a.r.vermelles));
  const sancionats = l.filter(x => x.r.pendents).length, perill = l.filter(x => !x.r.pendents && x.r.perill).length;
  return el('section', { class: 'bloc amonestacions' },
    el('div', { class: 'bloc-cap' }, el('h2', {}, T('Amonestacions'), sancionats ? el('span', { class: 'compte alerta' }, (sancionats === 1 ? T('1 sancionat') : T('{n} sancionats', { n: sancionats }))) : null),
      el('button', { class: 'enllac', type: 'button', onclick: normesSancio }, T('Cicle de {n} grogues', { n: N }))),
    l.length ? el('div', { class: 'llista' }, l.map(({ j, r }) => el('div', { class: 'item clic', onclick: () => sancionsJugador(j) },
      dorsal(j.id),
      el('div', { class: 'cos' }, el('b', {}, j.nom),
        el('small', {}, r.pendents ? (r.pendents === 1 ? T('Sancionat: 1 partit') : T('Sancionat: {n} partits', { n: r.pendents })) + (proper && sancionat(j, proper.data, D, A) ? ' · ' + T('no pot jugar el {d}', { d: diaCurt(proper) }) : '')
          : r.perill ? T('A 1 groga de la sanció') : T('{g} de {n} grogues del cicle', { g: r.cicle, n: N }))),
      el('div', { class: 'amon-xips' },
        el('span', { class: 'amon-n', title: T('Grogues del cicle') }, el('i', { class: 'tg groga' }), r.cicle + '/' + N),
        r.vermelles ? el('span', { class: 'amon-n', title: T('Vermelles') }, el('i', { class: 'tg vermella' }), String(r.vermelles)) : null,
        r.pendents ? el('span', { class: 'xip vermell' }, T('Sancionat')) : r.perill ? el('span', { class: 'xip groc' }, T('En perill')) : null)))) :
      el('p', { class: 'ajuda petit' }, T('Cap targeta aquesta temporada. Les targetes es posen durant el partit, a «Gols i targetes» o amb les actes de la FCF.')),
    perill ? el('p', { class: 'ajuda petit' }, perill === 1 ? T('1 jugador a una groga de la sanció.') : T('{n} jugadors a una groga de la sanció.', { n: perill })) : null);
}
async function normesSancio() {
  const N = el('input', { type: 'number', min: 2, max: 15, value: cicleGrogues(), inputmode: 'numeric', style: 'max-width:110px' });
  const r = await dialeg(T('Normes de sanció'), el('div', {},
    el('p', { class: 'ajuda' }, T('Cada cicle de grogues fa un partit de sanció. Una vermella directa o una doble groga, un partit; si el comitè en posa més, canvia-ho a la sanció del jugador.')),
    el('div', { class: 'camp' }, el('label', {}, T('Grogues per partit de sanció')), N)), [[T('Cancel·la'), false], [T('Desa'), true]]);
  if (!r) return;
  const n = Math.round(+N.value);
  if (n >= 2 && n <= 15) { D.equip.cicleGrogues = n; desa(); pintaPlantilla(); }
}
const MOTIU_SANCIO = { cicle: 'Cicle de grogues', vermella: 'Vermella directa', doble: 'Doble groga' };
async function sancionsJugador(j) {
  const r = amonEquip()[j.id];
  const sels = r.sancions.map(s => {
    const sel = el('select', {}, [0, 1, 2, 3, 4, 5, 6, 8, 10].map(n => el('option', { value: n, selected: n === s.partits }, n === 1 ? T('1 partit') : T('{n} partits', { n }))));
    return { s, sel };
  });
  const ok = await dialeg(j.nom, el('div', {},
    el('div', { class: 'xifres' },
      el('div', { class: 'xifra' }, el('small', {}, T('Grogues')), el('b', {}, String(r.grogues))),
      el('div', { class: 'xifra' }, el('small', {}, T('Del cicle')), el('b', {}, r.cicle + '/' + cicleGrogues())),
      el('div', { class: 'xifra' }, el('small', {}, T('Vermelles')), el('b', {}, String(r.vermelles))),
      el('div', { class: 'xifra' }, el('small', {}, T('Per complir')), el('b', { class: r.pendents ? 'pendent' : '' }, String(r.pendents)))),
    sels.length ? el('div', { class: 'llista' }, sels.map(({ s, sel }) => el('div', { class: 'item' },
      el('div', { class: 'cos' }, el('b', {}, T(MOTIU_SANCIO[s.motiu])), el('small', {}, dataCurta(s.data) + (s.rival ? ' · ' + s.rival : '') + ' · ' + T('{c} de {n} complerts', { c: s.complerts, n: s.partits }))), sel)))
      : el('p', { class: 'ajuda' }, T('Encara no té cap sanció.'))), sels.length ? [[T('Cancel·la'), false], [T('Desa'), true]] : [[T('Tanca'), false]]);
  if (!ok) return;
  for (const { s, sel } of sels) {
    const e = D.events.find(x => x.id === s.event);
    if (!e || !e.partit) continue;
    const n = +sel.value;
    e.partit.sancions = e.partit.sancions || {};
    if (n === 1) delete e.partit.sancions[j.id]; else e.partit.sancions[j.id] = n;
    if (!Object.keys(e.partit.sancions).length) delete e.partit.sancions;
  }
  desa(); pintaPlantilla();
}
// ------------------------------------------------------------------ 2.11: estadístiques dels jugadors
let ordreEst = 'gols', rangEst = 'tot', dirEst = -1;
const COLS_EST = [
  ['jugats', 'PJ', 'Partits jugats', s => s.jugats],
  ['minuts', 'Min', 'Minuts', s => Math.round(s.minuts / 60000)],
  ['pct', '% min', 'Percentatge de minuts dels partits on ha estat convocat', s => (s.possibles ? Math.round(100 * s.minuts / s.possibles) : null)],
  ['gols', 'Gols', 'Gols', s => s.gols],
  ['assist', 'Ass', 'Assistències', s => s.assist],
  ['ga', 'G+A', 'Gols i assistències', s => s.gols + s.assist],
  ['grogues', 'TG', 'Targetes grogues', s => s.grogues],
  ['vermelles', 'TV', 'Targetes vermelles', s => s.vermelles],
  ['entrenos', '% entr.', 'Assistència als entrenaments', s => (s.entrenos ? Math.round(100 * s.entrenosVinc / s.entrenos) : null)]];
// els darrers n partits jugats (i els entrenaments d'aquestes dates)
function eventsRang(rang) {
  if (rang === 'tot') return D.events;
  const ps = D.events.filter(e => e.tipus === 'partit' && e.partit && e.partit.comencat).sort((a, b) => dt(b) - dt(a)).slice(0, +rang);
  if (!ps.length) return [];
  const des = ps[ps.length - 1].data;
  return D.events.filter(e => ps.includes(e) || (e.tipus === 'entreno' && e.data >= des));
}
function pintaEstadistiques() {
  const v = $('#v-estadistiques');
  const Etot = FB.estadistiques(D.jugadors, D.events), E = rangEst === 'tot' ? Etot : FB.estadistiques(D.jugadors, eventsRang(rangEst));
  const partits = eventsRang(rangEst).filter(e => e.tipus === 'partit' && e.partit && e.partit.comencat).length;
  const col = COLS_EST.find(c => c[0] === ordreEst) || COLS_EST[3];
  const files = ordenats().map(j => ({ j, s: E[j.id] })).filter(x => x.s);
  const val = (x, c) => c[3](x.s);
  files.sort((a, b) => ((val(a, col) ?? -1) - (val(b, col) ?? -1)) * dirEst || perDorsal(a.j.id, b.j.id));
  const podi = (titol, f, unitat) => {
    const l = files.map(x => ({ j: x.j, n: f(x.s) })).filter(x => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 3);
    return el('div', { class: 'targeta podi' }, el('h3', {}, titol), l.length ? el('ol', {}, l.map(x => el('li', {}, el('span', {}, x.j.nom), el('b', {}, x.n + unitat))))
      : el('p', { class: 'gris petit' }, T('Encara res')));
  };
  const th = c => el('th', { class: 'clic' + (c[0] === ordreEst ? ' on' : ''), title: T(c[2]), onclick: () => { dirEst = c[0] === ordreEst ? -dirEst : -1; ordreEst = c[0]; pintaEstadistiques(); } },
    T(c[1]), c[0] === ordreEst ? (dirEst < 0 ? ' ▾' : ' ▴') : '');
  const td = (x, c) => { const n = val(x, c); return el('td', { class: c[0] === ordreEst ? 'on' : '' }, n == null ? '–' : c[0] === 'pct' || c[0] === 'entrenos' ? n + '%' : String(n)); };
  posa(v,
    capPagina({ context: ctxEquip(), titol: T('Estadístiques'), desc: T('Partits, minuts, gols, assistències, targetes i entrenaments de cada jugador. Toca una columna per ordenar.'),
      accions: [D.jugadors.length ? boto(T('Exporta la temporada'), 'baixa', () => exportaTemporada(Etot), 'sec') : null],
      mes: D.jugadors.length ? [[T('Informes per a les famílies'), 'comparteix', informes]] : null }),
    el('div', { class: 'segments est-rang' }, [['tot', T('Tota la temporada')], ['10', T('Darrers 10 partits')], ['5', T('Darrers 5 partits')]].map(([k, t]) =>
      el('button', { type: 'button', class: rangEst === k ? 'on' : '', onclick: () => { rangEst = k; pintaEstadistiques(); } }, t))),
    !D.jugadors.length ? el('div', { class: 'buit' }, ic('grafic'), T('Afegeix els jugadors de l\'equip.'))
      : !partits ? el('div', { class: 'buit' }, ic('grafic'), el('p', {}, T('Encara no hi ha cap partit amb dades.')),
        el('p', { class: 'ajuda petit' }, T('Les estadístiques surten dels partits portats amb l\'app i de les actes de la FCF (Calendari → Més → Actes).')))
      : [el('div', { class: 'podis' },
          podi(T('Golejadors'), s => s.gols, ''),
          podi(T('Assistències'), s => s.assist, ''),
          podi(T('Més minuts'), s => Math.round(s.minuts / 60000), '′'),
          podi(T('Entrenaments'), s => (s.entrenos ? Math.round(100 * s.entrenosVinc / s.entrenos) : 0), '%')),
        el('p', { class: 'gris petit' }, partits === 1 ? T('1 partit amb dades.') : T('{n} partits amb dades.', { n: partits })),
        el('div', { class: 'taula-est-caixa' }, el('table', { class: 'taula-est' },
          el('thead', {}, el('tr', {}, el('th', { class: 'nom' }, T('Jugador')), COLS_EST.map(th))),
          el('tbody', {}, files.map(x => el('tr', { class: 'clic', onclick: () => fitxa(x.j, Etot[x.j.id]) },
            el('td', { class: 'nom' }, el('span', { class: 'dors' }, x.j.dorsal || ''), x.j.nom), COLS_EST.map(c => td(x, c))))))),
        el('p', { class: 'ajuda petit' }, T('PJ: partits jugats · % min: dels minuts dels partits on ha estat convocat · TG/TV: targetes grogues i vermelles.'))]);
}
// full de càlcul (CSV amb ; i BOM perquè l'Excel en català/castellà l'obri bé)
function exportaTemporada(E) {
  const q = v => { const t = cella(v); return /[;"\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
  const cap = [T('Dorsal'), T('Nom'), T('Posició'), T('Convocat'), T('Jugats'), T('Minuts'), T('% minuts'), T('Gols'), T('Assistències'), T('Entrenaments'), T('% entrenaments'), T('Grogues'), T('Vermelles'), ...['POR', ...TIPUS_CAMP].map(t => T('Minuts de {p}', { p: T(POS[t]).toLowerCase() }))];
  const files = ordenats().map(j => { const s = E[j.id]; return [j.dorsal, j.nom, j.pos ? T(POS[j.pos]) : '', s.convocat, s.jugats, Math.round(s.minuts / 60000),
    s.possibles ? Math.round(100 * s.minuts / s.possibles) : '', s.gols, s.assist, s.entrenos ? s.entrenosVinc + '/' + s.entrenos : '', s.entrenos ? Math.round(100 * s.entrenosVinc / s.entrenos) : '', s.grogues, s.vermelles, ...['POR', ...TIPUS_CAMP].map(t => Math.round((s.pos[t] || 0) / 60000))]; });
  const text = '﻿' + [cap, ...files].map(f => f.map(q).join(';')).join('\r\n');
  baixa(text, (D.equip.nom || 'equip').replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase() + '-' + avui() + '.csv', 'text/csv;charset=utf-8');
}
async function afegeixMolts() {
  const t = el('textarea', { rows: 8, placeholder: T('Un jugador per línia. Pots posar el dorsal davant: «7 Pau»') });
  const ok = await dialeg(T('Afegeix jugadors'), t, [[T('Cancel·la'), false], [T('Afegeix'), true]]);
  if (!ok) return;
  let n = 0;
  for (const lin of t.value.split(/\r?\n/)) {
    const m = lin.trim().match(/^(\d{1,3})[\s.\-·)]+(.+)$/);
    const nomJ = (m ? m[2] : lin).trim();
    if (!nomJ) continue;
    D.jugadors.push({ id: nouId(), nom: nomJ.slice(0, 30), dorsal: m ? m[1] : '', pos: '' }); n++;
  }
  desa(); pintaPlantilla(); avis(T('{n} jugadors afegits.', { n }));
}
// barra amb el temps a cada posició durant la temporada
function repartPosicions(pos) {
  const tot = ['POR', ...TIPUS_CAMP].reduce((a, t) => a + (pos[t] || 0), 0);
  const tipus = ['POR', ...TIPUS_CAMP].filter(t => Math.round(100 * (pos[t] || 0) / (tot || 1)) > 0);
  if (!tot) return null;
  return el('div', { class: 'rep-pos' }, el('div', { class: 'etiq' }, T('On ha jugat')),
    el('div', { class: 'rp-barra' }, tipus.filter(t => pos[t]).map(t => el('i', { class: 'rp-' + t, style: `width:${100 * pos[t] / tot}%`, title: T(POS[t]) }))),
    el('div', { class: 'rp-llegenda' }, tipus.filter(t => pos[t]).map(t => el('span', {}, el('i', { class: 'rp-' + t }), T(POS[t]) + ' ' + Math.round(100 * pos[t] / tot) + '%'))));
}
// ------------------------------------------------------------------ informe de temporada per a cada família
const pct = (a, b) => (b ? Math.round(100 * a / b) : 0);
function dadesInforme(j, s) {
  const tipus = ['POR', ...TIPUS_CAMP], tot = tipus.reduce((a, t) => a + (s.pos[t] || 0), 0);
  return {
    partits: s.convocat ? T('Convocat a {c} partits i n\'ha jugat {j}.', { c: s.convocat, j: s.jugats }) : T('Encara no ha jugat cap partit.'),
    minuts: s.possibles ? T('{m} minuts, el {p}% dels que podia jugar.', { m: Math.round(s.minuts / 60000), p: pct(s.minuts, s.possibles) }) : null,
    gols: s.gols || s.assist ? [s.gols === 1 ? T('1 gol') : T('{g} gols', { g: s.gols }), s.assist === 1 ? T('1 assistència') : T('{a} assistències', { a: s.assist })].join(' · ') : null,
    entrenos: s.entrenos ? T('Ha vingut a {v} de {n} entrenaments ({p}%).', { v: s.entrenosVinc, n: s.entrenos, p: pct(s.entrenosVinc, s.entrenos) }) : null,
    posicions: tot ? tipus.filter(t => pct(s.pos[t] || 0, tot) > 0).map(t => T(POS[t]) + ' ' + pct(s.pos[t], tot) + '%').join(' · ') : null,
    avals: avalsInforme(j),
  };
}
function textInforme(j, s) {
  const d = dadesInforme(j, s);
  const cap = [nomEquip(), D.equip.categoria].filter(Boolean).join(' · ');
  return [T('INFORME DE TEMPORADA · {e}', { e: cap }), '', (j.dorsal ? j.dorsal + ' · ' : '') + j.nom, '',
    T('Partits: {t}', { t: d.partits }), d.minuts ? T('Minuts: {t}', { t: d.minuts }) : null, d.gols ? T('Gols: {g}', { g: d.gols }) : null,
    d.entrenos ? T('Entrenaments: {t}', { t: d.entrenos }) : null, d.posicions ? T('Posicions: {t}', { t: d.posicions }) : null,
    ...d.avals.flatMap(({ p, a }) => ['', T('Avaluació {p}:', { p }), G.CRITERIS.filter(k => a.v[k]).map(k => T(CRIT_TXT[k]) + ' ' + a.v[k] + '/5').join(' · ') || null, a.text || null]),
    j.comentari ? '' : null, j.comentari ? T('Comentari de l\'entrenador:') : null, j.comentari || null,
    '', 'Xoriguer Futbol'].filter(x => x !== null).join('\n');
}
// full imprès: una pàgina per jugador
function fullInforme(j, s) {
  const d = dadesInforme(j, s);
  const fila = (t, v) => (v ? el('tr', {}, el('th', {}, t), el('td', {}, v)) : null);
  return el('section', { class: 'full-informe' },
    C.club.escut ? el('img', { class: 'fi-escut', src: C.club.escut, alt: '' }) : null,
    el('p', { class: 'fi-equip' }, [nomEquip(), D.equip.categoria].filter(Boolean).join(' · ')),
    j.foto && G.potFoto(j) ? el('img', { class: 'fi-foto', src: j.foto, alt: '' }) : null,
    el('h1', {}, (j.dorsal ? j.dorsal + ' · ' : '') + j.nom),
    el('p', { class: 'fi-sub' }, T('Informe de temporada') + ' · ' + new Date().toLocaleDateString(L, { day: 'numeric', month: 'long', year: 'numeric' })),
    el('table', {}, fila(T('Partits'), d.partits), fila(T('Minuts'), d.minuts), fila(T('Gols'), d.gols), fila(T('Entrenaments'), d.entrenos), fila(T('Posicions'), d.posicions)),
    d.avals.length ? el('div', { class: 'fi-aval' }, el('h2', {}, T('Avaluació')), el('table', {},
      el('tr', {}, el('th', {}, ''), d.avals.map(({ p }) => el('th', {}, p.split(' ')[1]))),
      G.CRITERIS.filter(k => d.avals.some(({ a }) => a.v[k])).map(k => el('tr', {}, el('td', {}, T(CRIT_TXT[k])), d.avals.map(({ a }) => el('td', { class: 'punts' }, a.v[k] ? '●'.repeat(a.v[k]) + '○'.repeat(5 - a.v[k]) : '—'))))),
      d.avals.filter(({ a }) => a.text).map(({ p, a }) => el('p', {}, el('b', {}, p.split(' ')[1] + ': '), a.text))) : null,
    j.comentari ? el('div', { class: 'fi-coment' }, el('h2', {}, T('Comentari de l\'entrenador')), el('p', {}, j.comentari)) : null);
}
function imprimeix(...fulls) {
  const c = el('div', { class: 'per-imprimir' }, fulls);
  if (window.Capacitor) {
    // a l'Android no es pot imprimir des de l'app: es baixa una pàgina que es pot obrir, imprimir o desar en PDF
    const css = [...document.styleSheets].flatMap(f => { try { return [...f.cssRules]; } catch (e) { return []; } })
      .map(r => r.cssText).filter(t => /full-informe|fi-|punts|per-imprimir/.test(t)).join(' ');
    baixa(`<!DOCTYPE html><html lang="${L}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${String(C.club.nom || 'Xoriguer Futbol').replace(/[<>&"]/g, c => '&#' + c.charCodeAt(0) + ';')}</title>`
      + `<style>body{background:#fff;margin:0;padding:10mm}${css}.per-imprimir{display:block!important}</style></head><body>${c.outerHTML}</body></html>`,
    'imprimir-' + avui() + '.html', 'text/html;charset=utf-8');
    return;
  }
  document.body.append(c); window.print(); c.remove();
}
async function informe(j) {
  const s = FB.estadistiques(D.jugadors, D.events)[j.id];
  const vista = el('pre', { class: 'informe-text' });
  const com = el('textarea', { rows: 4, maxlength: 600, placeholder: T('Com ha anat la temporada, en què ha millorat, què pot treballar...') });
  com.value = j.comentari || '';
  const posa = () => { j.comentari = com.value.trim(); vista.textContent = textInforme(j, s); };
  com.oninput = posa; posa();
  const cos = el('div', {}, vista, el('div', { class: 'camp' }, el('label', {}, T('Comentari de l\'entrenador')), com),
    j.informeFam ? el('p', { class: 'ajuda petit' }, T('La família el veu al seu enllaç des del {d}.', { d: dataCurta(j.informeFam.data) })) : null,
    el('p', { class: 'ajuda petit privat' }, ic('cadenat'), T('L\'informe es fa en aquest aparell. Només surt si tu el comparteixes.')));
  const botons = [[T('Tanca'), null]];
  if (!window.Capacitor) botons.push([T('Imprimeix'), 'imprimeix', 'sec']);
  if (S && v2() && j.familia) botons.push([j.informeFam ? T('Actualitza\'l a la família') : T('Envia\'l a la família'), 'familia', 'sec']);
  botons.push([T('Comparteix'), 'comparteix']);
  const r = await dialeg(T('Informe de {n}', { n: j.nom }), cos, botons);
  posa(); desa();
  if (r === 'comparteix') comparteix(T('Informe de {n}', { n: j.nom }), textInforme(j, s));
  if (r === 'imprimeix') imprimeix(fullInforme(j, s));
  if (r === 'familia') enviaInformes([j]);
}
async function informes() {
  const E = FB.estadistiques(D.jugadors, D.events);
  const cos = el('div', {}, el('p', { class: 'ajuda' }, T('Un resum per a cada família: partits, minuts, gols, entrenaments i on ha jugat. Hi pots afegir un comentari teu.')),
    el('div', { class: 'llista' }, ordenats().map(j => el('div', { class: 'item clic', onclick: ev => { ev.currentTarget.closest('.dialeg-fons').remove(); informe(j); } },
      dorsal(j.id), el('div', { class: 'cos' }, el('b', {}, j.nom), el('small', {}, j.comentari ? T('Amb comentari') : T('Sense comentari'))),
      el('button', { class: 'boto-ic', type: 'button', 'aria-label': T('Comparteix'), onclick: ev => { ev.stopPropagation(); comparteix(T('Informe de {n}', { n: j.nom }), textInforme(j, E[j.id])); } }, ic('comparteix'))))));
  const botons = [[T('Tanca'), null]];
  if (!window.Capacitor) botons.push([T('Imprimeix-los tots'), 'tots', 'sec']);
  if (S && v2() && D.jugadors.some(j => j.familia)) botons.push([T('Envia\'ls a les famílies'), 'fam']);
  const r = await dialeg(T('Informes per a les famílies'), cos, botons);
  if (r === 'tots') imprimeix(ordenats().map(j => fullInforme(j, E[j.id])));
  if (r === 'fam' && await confirma(T('Envia\'ls a les famílies'), T('Cada família veurà l\'informe del seu fill o filla al seu enllaç (amb el comentari i l\'avaluació).'), T('Envia\'ls'))) enviaInformes(ordenats());
}
async function copiaJugador(j) {
  const altres = C.equips.filter(t => t !== D);
  const tria = el('select', {}, altres.map(t => el('option', { value: t.id }, etiquetaEquip(t))));
  const ok = await dialeg(T('Copia a un altre equip'), el('div', {}, el('p', { class: 'ajuda' }, T('{n} també jugarà a l\'altre equip, amb les mateixes dades i la foto. Les estadístiques de cada equip van a part.', { n: j.nom })),
    el('div', { class: 'camp' }, el('label', {}, T('Equip')), tria)), [[T('Cancel·la'), false], [T('Copia'), true]]);
  if (!ok) return;
  const t = C.equips.find(x => x.id === tria.value);
  if (t.jugadors.some(x => x.nom.toLowerCase() === j.nom.toLowerCase())) { avis(T('{n} ja és a {e}.', { n: j.nom, e: etiquetaEquip(t) })); return; }
  const nou = { id: nouId(), nom: j.nom, dorsal: j.dorsal || '', pos: j.pos || '', tutor: j.tutor || '', telefon: j.telefon || '' };
  if (j.foto) { nou.foto = j.foto; FOTOS.posa(nou.id, j.foto); }
  t.jugadors.push(nou); desa(); avis(T('{n} copiat a {e}.', { n: j.nom, e: etiquetaEquip(t) }));
}
async function fitxa(j, s) {
  const c = (etiq, inp) => el('div', { class: 'camp' }, el('label', {}, etiq), inp);
  const nomI = el('input', { value: j.nom, maxlength: 30 });
  const dorsI = el('input', { value: j.dorsal || '', inputmode: 'numeric', maxlength: 3 });
  const posI = el('select', {}, el('option', { value: '' }, '—'), Object.entries(POS).map(([k, t]) => el('option', { value: k, selected: j.pos === k }, T(t))));
  const tutor = el('input', { value: j.tutor || '', maxlength: 60, placeholder: T('Nom del pare, mare o tutor') });
  const tel = el('input', { value: j.telefon || '', type: 'tel', maxlength: 20 });
  const correu = el('input', { value: j.correu || '', type: 'email', maxlength: 80 });
  const salut = el('input', { value: j.salut || '', maxlength: 300, placeholder: T('Al·lèrgies, medicació...') });
  const sexeI = el('select', {}, [['', '—'], ['h', 'Noi'], ['d', 'Noia']].map(([k, t]) => el('option', { value: k, selected: (j.sexe || '') === k }, k ? T(t) : t)));
  const munI = el('input', { value: j.municipi || '', maxlength: 60, placeholder: C.club.municipi || T('On està empadronat') });
  let foto = j.foto || null;
  let motiu = deBaixa(j) ? j.baixa.motiu : '';
  const finsI = el('input', { type: 'date', value: deBaixa(j) ? j.baixa.fins || '' : '' });
  const finsCamp = el('div', { class: 'camp' }, el('label', {}, T('Fins al (inclòs)')), finsI, el('small', { class: 'gris' }, T('En blanc: fins que ho canviïs.')));
  finsCamp.hidden = !motiu;
  const segB = el('div', { class: 'segments' }, [['', T('Disponible')], ['lesio', T('Lesionat')], ['sancio', T('Sancionat')]].map(([k, t]) =>
    el('button', { type: 'button', class: motiu === k ? 'on' : '', onclick: ev => { motiu = k; segB.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === ev.currentTarget)); finsCamp.hidden = !motiu; } }, t)));
  const tJ = equipDeJugador(j);
  const sDocs = campsDocs(j), sEq = veuPrivats() ? campsEquipacio(j) : null, sMan = campsMandat(j, tJ), sFam = campsFamilia(j, tJ);
  // 2.14: el correu, el sexe, el municipi i les talles només els té la junta (xifrats amb la seva clau);
  // el contacte de la família i la salut, també si el club ho ha triat (Usuaris)
  const vp = veuPrivats(), vc = vp || !(C.club && C.club.ocultaContacte);
  const cos = el('div', {},
    editorFoto(foto, f => { foto = f; }),
    j.docs && j.docs.imatge === 'no' ? el('p', { class: 'avis-club' }, ic('info'), T('La família no ha autoritzat les fotos: no surt als informes per a les famílies.')) : null,
    s && s.convocat ? el('div', { class: 'xifres' },
      el('div', { class: 'xifra' }, el('small', {}, T('Partits')), el('b', {}, s.jugats + '/' + s.convocat)),
      el('div', { class: 'xifra' }, el('small', {}, T('Minuts')), el('b', {}, String(Math.round(s.minuts / 60000)))),
      el('div', { class: 'xifra' }, el('small', {}, T('Gols')), el('b', {}, String(s.gols))),
      el('div', { class: 'xifra' }, el('small', {}, T('Assistències')), el('b', {}, String(s.assist))),
      s.entrenos ? el('div', { class: 'xifra' }, el('small', {}, T('Entrenaments')), el('b', {}, Math.round(100 * s.entrenosVinc / s.entrenos) + '%')) : null,
      s.grogues || s.vermelles ? el('div', { class: 'xifra' }, el('small', {}, T('Targetes')), el('b', { class: 'xifra-tg' }, el('i', { class: 'tg groga' }), String(s.grogues), el('i', { class: 'tg vermella' }), String(s.vermelles))) : null) : null,
    s ? repartPosicions(s.pos) : null,
    el('div', { class: 'camps' }, c(T('Nom'), nomI), c(T('Dorsal'), dorsI), c(T('Posició'), posI)),
    vc ? el('div', { class: 'camps' }, c(T('Família'), tutor), c(T('Telèfon'), tel)) : null,
    !vp ? (vc ? c(T('Salut'), salut) : null) : el('div', { class: 'camps' }, c(T('Correu'), correu), c(T('Salut'), salut)),
    !vp ? null : el('div', { class: 'camps' }, c(T('Sexe'), sexeI), c(T('Municipi on està empadronat'), munI)),
    el('div', { class: 'camp' }, el('label', {}, T('Disponibilitat')), segB), finsCamp,
    ENT ? null : sDocs.node, ENT ? null : (sEq ? sEq.node : null), ENT ? null : (sMan ? sMan.node : null), sFam ? sFam.node : null,
    el('p', { class: 'ajuda petit privat' }, ic('cadenat'), !S ? T('Aquestes dades només es guarden en aquest aparell.')
      : vp ? T('Aquestes dades van xifrades al servidor del club. El correu, el sexe, el municipi i les talles només els veu la junta: no arriben als mòbils dels entrenadors.')
        : T('Aquestes dades van xifrades al servidor del club. Les dades privades de la família només les té la junta.')));
  // a l'app de l'entrenador: el nom i les dades de la família només es miren (les porta el club)
  if (ENT) for (const i of [nomI, tutor, tel, salut]) i.readOnly = true;
  const botonsF = ENT ? [[T('Informe'), 'informe', 'sec'], [T('Avaluació'), 'aval', 'sec']] : [[T('Esborra'), 'esborra', 'perill'], [T('Informe'), 'informe', 'sec'], [T('Avaluació'), 'aval', 'sec']];
  if (sMan && !ENT) botonsF.push([T('Mandat'), 'mandat', 'sec']);
  if (C.equips.length > 1 && !ENT) botonsF.push([T('Copia a un altre equip'), 'copia', 'sec']);
  botonsF.push([T('Desa'), 'desa']);
  const r = await dialeg(j.nom, cos, botonsF);
  if (r === 'informe') { informe(j); return; }
  if (r === 'copia') { copiaJugador(j); return; }
  if (r === 'desa' || r === 'aval' || r === 'mandat') {
    const man = sMan ? sMan.llegeix() : undefined;
    if (man === false) { fitxa(j, s); return; }
    j.dorsal = dorsI.value.trim(); j.pos = posI.value;
    if (!ENT) {
      j.nom = nomI.value.trim() || j.nom;
      if (vc) { j.tutor = tutor.value.trim(); j.telefon = tel.value.trim(); j.salut = salut.value.trim(); }
      if (vp) {
        j.correu = correu.value.trim();
        if (sexeI.value) j.sexe = sexeI.value; else delete j.sexe;
        if (munI.value.trim()) j.municipi = munI.value.trim(); else delete j.municipi;
      }
      const dc = sDocs.llegeix(); if (dc) j.docs = dc;
      if (sEq) { const e = sEq.llegeix(); j.talles = e.talles; j.lliurat = e.lliurat; }
    }
    if (sMan && !ENT) { const k = tJ.id + ':' + j.id; if (man) C.tresoreria.mandats[k] = man; else delete C.tresoreria.mandats[k]; }
    if ((foto || null) !== (j.foto || null)) FOTOS.posa(j.id, foto);
    if (foto) j.foto = foto; else delete j.foto;
    if (motiu) {
      j.baixa = { motiu, fins: finsI.value || '' };
      // fora de les convocatòries dels partits que encara no s'han jugat mentre sigui de baixa
      let n = 0;
      D.events.filter(e => e.tipus === 'partit' && !e.partit && e.data >= avui() && deBaixa(j, e.data) && (e.convocats || []).includes(j.id))
        .forEach(e => { e.convocats = e.convocats.filter(id => id !== j.id); n++; });
      if (n) avis(T('{j} ja no és a {n} convocatòries.', { j: j.nom, n }));
    } else delete j.baixa;
    desa(); if (vista === 'plantilla') pintaPlantilla();
    if (r === 'aval') avaluacio(j);
    if (r === 'mandat') imprimeix(fullMandat(j, tJ));
  } else if (r === 'esborra' && await confirma(T('Esborra {n}', { n: j.nom }), T('Desapareixerà de la plantilla, les convocatòries i les quotes. Les estadístiques dels partits jugats també.'), T('Esborra'), true)) {
    D.jugadors = D.jugadors.filter(x => x !== j); FOTOS.posa(j.id, null);
    D.events.forEach(e => { e.convocats = (e.convocats || []).filter(id => id !== j.id); });
    if (C.tresoreria) delete C.tresoreria.mandats[tJ.id + ':' + j.id];
    desa(); pintaPlantilla();
  }
}

// ================================================================== QUOTES
function pintaQuotes() {
  const v = $('#v-quotes');
  const n = D.jugadors.length;
  let cobrat = 0, pendent = 0;
  D.quotes.forEach(q => { const p = D.jugadors.filter(j => q.pagat[j.id]).length; cobrat += p * q.import; pendent += (n - p) * q.import; });
  const nomQ = el('input', { placeholder: T('Concepte (p. ex. Quota d\'octubre)'), maxlength: 40 });
  const impQ = el('input', { placeholder: T('Import'), inputmode: 'decimal', style: 'max-width:110px' });
  const afegeix = () => {
    const imp = parseFloat(impQ.value.replace(',', '.'));
    if (!nomQ.value.trim() || !(imp > 0)) { avis(T('Posa un concepte i un import.')); return; }
    D.quotes.unshift({ id: nouId(), nom: nomQ.value.trim(), import: Math.round(imp * 100) / 100, pagat: {}, data: Date.now() }); obert = D.quotes[0].id;
    desa(); pintaQuotes();
  };
  posa(v,
    capPagina({ context: ctxEquip(), titol: T('Quotes'), desc: T('Mensualitats, equipació, sortides...: apunta cada quota i marca qui l\'ha pagada.') }),
    D.quotes.length ? el('div', { class: 'xifres' },
      el('div', { class: 'xifra' }, el('small', {}, T('Cobrat')), el('b', {}, eur(cobrat))),
      el('div', { class: 'xifra' }, el('small', {}, T('Pendent')), el('b', { class: pendent ? 'pendent' : '' }, eur(pendent)))) : null,
    el('h2', {}, T('Quota nova')),
    el('div', { class: 'targeta' }, el('div', { class: 'fila' }, nomQ, impQ, boto(T('Afegeix'), 'mes', afegeix, 'sec'))),
    D.quotes.length ? el('h2', {}, T('Quotes')) : null,
    !n && D.quotes.length ? el('p', { class: 'ajuda' }, T('Afegeix jugadors a la plantilla per marcar qui ha pagat.')) : null,
    D.quotes.length ? el('div', {}, D.quotes.map(q => targetaQuota(q))) : el('div', { class: 'buit' }, ic('quotes'), T('Apunta les quotes (mensualitats, equipació, sortides...) i marca qui ha pagat.')));
}
let obert = null;
function targetaQuota(q) {
  const n = D.jugadors.length, p = D.jugadors.filter(j => q.pagat[j.id]).length;
  const falten = ordenats().filter(j => !q.pagat[j.id]);
  const oberta = obert === q.id;
  return el('div', { class: 'targeta quota' + (p === n && n ? ' pagada' : '') },
    el('div', { class: 'quota-cap', onclick: () => { obert = oberta ? null : q.id; pintaQuotes(); } },
      el('div', { class: 'cos' }, el('b', {}, q.nom), el('small', { class: 'gris' }, eur(q.import) + ' · ' + T('{p} de {n} han pagat', { p, n }))),
      el('span', { class: 'xip ' + (p === n && n ? 'verd' : 'taronja') }, p === n && n ? T('Tot pagat') : T('Falten {n}', { n: n - p }))),
    el('div', { class: 'barra verd', style: 'margin-top:10px' }, el('i', { style: `width:${n ? 100 * p / n : 0}%` })),
    oberta ? el('div', {},
      el('div', { class: 'llista triar', style: 'margin-top:12px' }, ordenats().map(j => el('label', { class: 'item check-fila' },
        el('input', { type: 'checkbox', checked: !!q.pagat[j.id], onchange: ev => { if (ev.target.checked) q.pagat[j.id] = Date.now(); else delete q.pagat[j.id]; desa(); pintaQuotes(); } }),
        dorsal(j.id), el('span', { class: 'cos' }, j.nom), q.pagat[j.id] ? el('small', { class: 'gris' }, new Date(q.pagat[j.id]).toLocaleDateString(L, { day: 'numeric', month: 'short' })) : null,
        q.pagat[j.id] ? el('button', { class: 'boto-ic', type: 'button', title: T('Rebut'), 'aria-label': T('Rebut'), onclick: ev => { ev.preventDefault(); imprimeix(fullRebut(q, j, D)); } }, ic('baixa')) : null))),
      el('div', { class: 'botons' },
        p ? boto(T('Rebuts'), 'baixa', () => imprimeix(...ordenats().filter(j => q.pagat[j.id]).map(j => fullRebut(q, j, D))), 'sec petit') : null,
        falten.length ? boto(T('Recorda-ho als que falten'), 'comparteix', () => comparteix(q.nom, T('Recordatori: «{q}» ({i}). Encara falta: {n}. Gràcies!', { q: q.nom, i: eur(q.import), n: falten.map(j => j.nom).join(', ') })), 'sec petit') : null,
        boto(T('Esborra'), 'paperera', async () => { if (await confirma(T('Esborra'), T('S\'esborrarà «{q}».', { q: q.nom }), T('Esborra'), true)) { D.quotes = D.quotes.filter(x => x !== q); desa(); pintaQuotes(); } }, 'perill petit'))) : null);
}

// ================================================================== GESTIÓ DEL CLUB (2.1 i 2.2)
// Llicències i documents, camps i vestidors, equipacions, avaluacions i tresoreria (remeses SEPA, rebuts i mandats).
const G = window.XGestio;
const potTresoreria = () => !S || esJunta();     // IBAN i remeses: la junta (o qui fa servir l'app sense club)
const DOCS_TXT = {
  llicencia: 'Sense llicència', revisio: 'Sense revisió mèdica', 'revisio-caducada': 'Revisió caducada', 'revisio-caduca': 'Revisió: caduca el {d}',
  fitxa: 'Fitxa sense signar', dni: 'Falta el DNI o el llibre de família', imatge: 'Falta l\'autorització d\'imatge',
};
const textDoc = p => T(DOCS_TXT[p.k] || p.k, { d: p.d ? dataCurta(p.d) : '' });
const usaDocs = t => t.jugadors.some(j => j.docs);
const CRIT_TXT = { tecnica: 'Tècnica', tactica: 'Tàctica', fisic: 'Físic', actitud: 'Actitud', company: 'Companyonia', esforc: 'Esforç' };
const DIES = ['Dilluns', 'Dimarts', 'Dimecres', 'Dijous', 'Divendres', 'Dissabte', 'Diumenge'];
// cel·les de text que l'Excel prendria per fórmules (=, +, -, @): un apòstrof davant (els números es deixen tal qual)
const cella = x => { const s = String(x ?? ''); return typeof x !== 'number' && /^[=+\-@\t\r]/.test(s) ? "'" + s : s; };
const csv = files => '﻿' + files.map(f => f.map(x => { const s = cella(x); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(';')).join('\r\n');
const nomFitxer = t => t.replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase();
function assegGestio() {
  C.camps = C.camps || { inst: { camps: [], vestidors: [] }, quadre: [] };
  C.camps.inst = C.camps.inst || {}; C.camps.inst.camps = C.camps.inst.camps || []; C.camps.inst.vestidors = C.camps.inst.vestidors || [];
  C.camps.quadre = C.camps.quadre || [];
  C.equipacions = C.equipacions || { items: [] }; C.equipacions.items = C.equipacions.items || [];
  C.tresoreria = C.tresoreria || { config: {}, mandats: {}, remeses: [] };
  C.tresoreria.config = C.tresoreria.config || {}; C.tresoreria.mandats = C.tresoreria.mandats || {}; C.tresoreria.remeses = C.tresoreria.remeses || [];
}
const equipDeJugador = j => C.equips.find(t => t.jugadors.includes(j)) || D;
const mandatDe = (t, j) => (C.tresoreria && C.tresoreria.mandats[t.id + ':' + j.id]) || null;

// ------------------------------------------------------------------ fitxa: seccions noves
function seccio(titol, obert, ...fills) { return el('details', { class: 'seccio-fitxa', open: obert || null }, el('summary', {}, titol), el('div', { class: 'seccio-cos' }, fills)); }
function campsDocs(j) {
  const d = j.docs || {};
  const llic = el('input', { value: d.llicencia || '', maxlength: 30, placeholder: T('Número de llicència') });
  const neix = el('input', { type: 'date', value: d.naixement || '' });
  const rev = el('input', { type: 'date', value: d.revisio || '' });
  const fit = el('input', { type: 'checkbox', checked: !!d.fitxa });
  const dni = el('input', { type: 'checkbox', checked: !!d.dni });
  let imatge = d.imatge || '';
  const seg = el('div', { class: 'segments' }, [['si', T('Sí')], ['no', T('No')], ['', T('Pendent')]].map(([k, t]) =>
    el('button', { type: 'button', class: imatge === k ? 'on' : '', onclick: ev => { imatge = k; seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === ev.currentTarget)); } }, t)));
  const pend = G.pendentsDocs(j, avui());
  const node = seccio(T('Llicència i documents'), false,
    el('div', { class: 'camps' }, campF(T('Llicència'), llic), campF(T('Data de naixement'), neix)),
    campF(T('Revisió mèdica: caduca el'), rev),
    el('label', { class: 'check-fila' }, fit, el('span', { class: 'cos' }, T('Fitxa federativa signada'))),
    el('label', { class: 'check-fila' }, dni, el('span', { class: 'cos' }, T('DNI o llibre de família lliurat'))),
    el('div', { class: 'camp' }, el('label', {}, T('Autorització de drets d\'imatge')), seg),
    j.docs && pend.length ? el('div', { class: 'xips-docs' }, pend.map(p => el('span', { class: 'xip ' + p.nivell }, textDoc(p)))) : null);
  return { node, llegeix: () => {
    const n = { llicencia: llic.value.trim(), naixement: neix.value, revisio: rev.value, fitxa: fit.checked, dni: dni.checked, imatge };
    return Object.values(n).some(v => v) ? n : (j.docs ? n : undefined);
  } };
}
function campsEquipacio(j) {
  const items = (C.equipacions && C.equipacions.items) || [];
  if (!items.length) return null;
  const sel = {}, lli = {};
  const node = seccio(T('Equipació'), false, el('div', { class: 'llista talles' }, items.map(it => {
    sel[it.id] = el('select', {}, el('option', { value: '' }, '—'), (it.talles || []).map(t => el('option', { value: t, selected: (j.talles || {})[it.id] === t }, t)));
    lli[it.id] = el('input', { type: 'checkbox', checked: !!(j.lliurat || {})[it.id] });
    return el('div', { class: 'item' }, el('span', { class: 'cos' }, it.nom), sel[it.id], el('label', { class: 'check-mini' }, lli[it.id], T('Lliurat')));
  })));
  return { node, llegeix: () => {
    const talles = {}, lliurat = {};
    for (const it of items) { if (sel[it.id].value) talles[it.id] = sel[it.id].value; if (lli[it.id].checked) lliurat[it.id] = (j.lliurat || {})[it.id] || avui(); }
    return { talles, lliurat };
  } };
}
function campsMandat(j, t) {
  if (!potTresoreria()) return null;
  assegGestio();
  const m = mandatDe(t, j) || {};
  const tit = el('input', { value: m.titular || j.tutor || '', maxlength: 70, placeholder: T('Titular del compte') });
  const iban = el('input', { value: m.iban ? G.ibanBonic(m.iban) : '', maxlength: 42, placeholder: 'ES00 0000 0000 0000 0000 0000', autocapitalize: 'characters', spellcheck: 'false' });
  const data = el('input', { type: 'date', value: m.data || avui() });
  const ok = el('small', { class: 'gris' });
  const valida = () => { const v = iban.value.trim(); ok.textContent = !v ? '' : G.ibanValid(v) ? T('IBAN correcte') : T('Aquest IBAN no és correcte'); ok.className = !v ? 'gris' : G.ibanValid(v) ? 'verd-t' : 'sinc-error'; };
  iban.oninput = valida; valida();
  const node = seccio(T('Domiciliació bancària'), false,
    campF(T('Titular'), tit), el('div', { class: 'camp' }, el('label', {}, 'IBAN'), iban, ok),
    campF(T('Data de signatura del mandat'), data, T('El mandat SEPA signat el guarda el club (en paper o PDF).')),
    m.ref ? el('p', { class: 'ajuda petit' }, T('Referència del mandat: {r}', { r: m.ref })) : null,
    el('p', { class: 'ajuda petit privat' }, ic('cadenat'), S ? T('Només el veu la junta: va xifrat amb la clau de tresoreria.') : T('Només es guarda en aquest aparell.')));
  return { node, llegeix: () => {
    const v = G.netIban(iban.value);
    if (!v) return null;
    if (!G.ibanValid(v)) { avis(T('Aquest IBAN no és correcte')); return false; }
    return { titular: tit.value.trim() || j.tutor || j.nom, iban: v, data: data.value || avui(), ref: m.ref || ('XF-' + j.id).toUpperCase().slice(0, 35), usat: !!m.usat };
  } };
}

// ------------------------------------------------------------------ avaluacions
const periodes = () => { const t = G.temporada(avui()); return ['T1', 'T2', 'T3'].map(x => t + ' ' + x); };
async function avaluacio(j) {
  const P = periodes();
  let per = G.trimestre(avui());
  const tria = el('select', {}, P.map(p => el('option', { value: p, selected: p === per }, p)));
  const cont = el('div');
  let v = {}, text = el('textarea', { rows: 3, maxlength: 500, placeholder: T('Què ha millorat, què pot treballar...') });
  const pinta = () => {
    const a = (j.aval || {})[per] || { v: {}, text: '' };
    v = { ...a.v }; text.value = a.text || '';
    posa(cont, G.CRITERIS.map(k => el('div', { class: 'crit' }, el('span', {}, T(CRIT_TXT[k])),
      el('div', { class: 'segments petits estrelles' }, [1, 2, 3, 4, 5].map(n => el('button', { type: 'button', class: v[k] === n ? 'on' : '', onclick: ev => { v[k] = v[k] === n ? 0 : n; ev.currentTarget.parentNode.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', v[k] === i + 1)); } }, String(n)))))));
  };
  tria.onchange = () => { per = tria.value; pinta(); };
  pinta();
  const ok = await dialeg(T('Avaluació de {n}', { n: j.nom }), el('div', {}, campF(T('Trimestre'), tria), el('p', { class: 'ajuda petit' }, T('De 1 (a millorar) a 5 (molt bé).')), cont,
    campF(T('Comentari'), text)), [[T('Cancel·la'), false], [T('Desa'), true]]);
  if (!ok) return;
  j.aval = j.aval || {};
  const net = Object.fromEntries(Object.entries(v).filter(([, x]) => x > 0));
  if (Object.keys(net).length || text.value.trim()) j.aval[per] = { v: net, text: text.value.trim() }; else delete j.aval[per];
  desa(); avis(T('Avaluació desada.'));
}
// per a l'informe: els trimestres avaluats d'aquesta temporada
function avalsInforme(j) {
  const P = periodes().filter(p => j.aval && j.aval[p] && (Object.keys(j.aval[p].v || {}).length || j.aval[p].text));
  return P.map(p => ({ p, a: j.aval[p] }));
}

// ------------------------------------------------------------------ rebuts i mandats (per imprimir)
const numRebut = (q, j) => (q.id.slice(-5) + '-' + j.id.slice(-4)).toUpperCase();
function fullRebut(q, j, t) {
  t = t || equipDeJugador(j);
  const pag = q.pagat[j.id];
  const via = q.remesa && q.remesa[j.id] ? T('Domiciliació bancària') : T('Pagat al club');
  return el('section', { class: 'full-informe full-rebut' },
    C.club.escut ? el('img', { class: 'fi-escut', src: C.club.escut, alt: '' }) : null,
    el('p', { class: 'fi-equip' }, [C.club.nom || nomEquip(t), C.club.nif ? T('NIF {n}', { n: C.club.nif }) : null, C.club.adreca || null].filter(Boolean).join(' · ')),
    el('h1', {}, T('Rebut núm. {n}', { n: numRebut(q, j) })),
    el('p', { class: 'fi-sub' }, new Date(pag || Date.now()).toLocaleDateString(L, { day: 'numeric', month: 'long', year: 'numeric' })),
    el('table', {},
      el('tr', {}, el('th', {}, T('Rebut de')), el('td', {}, (mandatDe(t, j) || {}).titular || j.tutor || j.nom)),
      el('tr', {}, el('th', {}, T('Jugador/a')), el('td', {}, j.nom + ' · ' + etiquetaEquip(t))),
      el('tr', {}, el('th', {}, T('Concepte')), el('td', {}, q.nom)),
      el('tr', {}, el('th', {}, T('Import')), el('td', {}, el('b', {}, eur(q.import)))),
      el('tr', {}, el('th', {}, T('Forma de pagament')), el('td', {}, via))),
    el('p', { class: 'fi-signa' }, T('Segell o signatura del club')));
}
function fullMandat(j, t) {
  t = t || equipDeJugador(j);
  assegGestio();
  const m = mandatDe(t, j) || {}, cf = C.tresoreria.config;
  const fila = (a, b) => el('tr', {}, el('th', {}, a), el('td', {}, b || el('span', { class: 'buit-linia' })));
  return el('section', { class: 'full-informe full-mandat' },
    C.club.escut ? el('img', { class: 'fi-escut', src: C.club.escut, alt: '' }) : null,
    el('h1', {}, T('Ordre de domiciliació d\'adeutament directe SEPA')),
    el('p', { class: 'fi-sub' }, T('Referència de l\'ordre: {r}', { r: m.ref || ('XF-' + j.id).toUpperCase() })),
    el('table', {},
      fila(T('Creditor'), cf.nom || C.club.nom || nomEquip(t)), fila(T('Identificador del creditor'), cf.idCreditor || G.idCreditor(C.club.nif || '')), fila(T('Adreça'), C.club.adreca),
      fila(T('Deutor (titular del compte)'), m.titular || j.tutor), fila(T('Adreça del deutor'), ''), fila('IBAN', m.iban ? G.ibanBonic(m.iban) : ''),
      fila(T('Jugador/a'), j.nom + ' · ' + etiquetaEquip(t)), fila(T('Tipus de pagament'), T('Recurrent')), fila(T('Data i localitat'), '')),
    el('p', { class: 'fi-legal' }, T('Mitjançant la signatura d\'aquesta ordre de domiciliació, el deutor autoritza (A) el creditor a enviar instruccions a l\'entitat del deutor per adeutar el seu compte i (B) l\'entitat a efectuar els adeutaments al seu compte seguint les instruccions del creditor. Com a part dels seus drets, el deutor està legitimat al reemborsament per la seva entitat en els termes i condicions del contracte subscrit amb aquesta. La sol·licitud de reemborsament s\'haurà d\'efectuar dins de les vuit setmanes següents a la data d\'adeutament en compte.')),
    el('p', { class: 'fi-signa' }, T('Signatura del deutor')));
}

// ------------------------------------------------------------------ vista Club: pestanyes
let subDocs = 'jugadors', subTreso = 'cobra';
function anarClub(v, sub) { if (v === 'docs') subDocs = sub; if (v === 'treso') subTreso = sub; if (vista === v) pintaClubG(); else mostra(v); }
function pintaClubG() {
  assegGestio();
  const v = $('#v-club');
  let pag = PAG_CLUB.includes(vista) ? vista : 'club';
  if ((pag === 'treso' && !potTresoreria()) || (pag === 'inscripcions' && !(S && esJunta()))) pag = 'club';
  const cos = el('div', { id: 'club-cos' });
  if (pag === 'club' || pag === 'equips') { posa(v, cos); (pag === 'club' ? pintaInici : pintaEquips)(cos); return; }
  let titol, desc, pinta, segs = null, sub = null, ctx = T('Club');
  if (pag === 'docs') {
    if (!potGestionar()) subDocs = 'jugadors';
    if (potGestionar()) segs = [['jugadors', T('Jugadors')], ['lopivi', T('Personal i protecció')]];
    sub = subDocs; titol = T('Documents');
    [desc, pinta] = subDocs === 'lopivi' ? [T('La llei de protecció de la infància (LOPIVI) demana als clubs amb menors un delegat o delegada de protecció, un protocol i que tot el personal tingui el certificat negatiu de delictes sexuals.'), pintaLopivi] : [T('Llicència, revisió mèdica, fitxa, DNI i autorització d\'imatge de cada jugador. Es posen a la fitxa del jugador (Plantilla).'), pintaDocs];
  } else if (pag === 'camps') { titol = T('Instal·lacions'); desc = T('El quadrant setmanal de qui entrena a cada camp i a cada vestidor. Si dos equips coincideixen, surt en vermell.'); pinta = pintaCamps; }
  else if (pag === 'equipacions') { titol = T('Equipacions'); desc = T('Les talles de cada jugador es posen a la seva fitxa. Aquí surt la comanda: el que falta lliurar, comptat per talles.'); pinta = pintaEquipacions; }
  else if (pag === 'inscripcions') { ctx = T('Gestió'); titol = T('Inscripcions'); desc = T('Un enllaç perquè les famílies omplin la inscripció des del mòbil: dades del jugador, de la família, autoritzacions i domiciliació. Arriba xifrada i la passes a l\'equip amb un toc.'); pinta = pintaInscripcions; }
  else {
    ctx = T('Gestió'); titol = T('Tresoreria'); sub = subTreso;
    segs = [['cobra', T('Cobraments')], ['comptes', T('Comptes')], ['loteria', T('Loteria')]];
    [desc, pinta] = subTreso === 'comptes' ? [T('Els ingressos i les despeses del club, per temporada, amb el pressupost. Només ho veu la junta.'), pintaComptes]
      : subTreso === 'loteria' ? [T('Els talonaris de loteria de Nadal: a qui s\'han donat, què s\'ha venut i què falta liquidar.'), pintaLoteria]
        : [T('Les quotes de tots els equips, els rebuts i les remeses al banc.'), pintaTreso];
  }
  posa(v, capPagina({ context: ctx, titol, desc }),
    segs ? el('div', { class: 'segments seg-pag' }, segs.map(([k, t]) => el('button', { type: 'button', class: k === sub ? 'on' : '', onclick: () => anarClub(pag, k) }, t))) : null,
    cos);
  pinta(cos);
}

// ------------------------------------------------------------------ documents
let docsNomesPend = true;
function pintaDocs(v) {
  const reals = C.equips.filter(t => !t.buit);
  const files = reals.flatMap(t => t.jugadors.map(j => ({ t, j, p: G.pendentsDocs(j, avui()) })));
  const vermells = files.filter(x => x.p.some(p => p.nivell === 'vermell')).length, amb = files.filter(x => x.p.length).length;
  const mostra = docsNomesPend ? files.filter(x => x.p.length) : files;
  posa(v,
    el('div', { class: 'xifres' },
      el('div', { class: 'xifra' }, el('small', {}, T('Jugadors')), el('b', {}, String(files.length))),
      el('div', { class: 'xifra' }, el('small', {}, T('Amb pendents')), el('b', { class: amb ? 'pendent' : '' }, String(amb))),
      el('div', { class: 'xifra' }, el('small', {}, T('Revisió caducada')), el('b', { class: vermells ? 'pendent' : '' }, String(vermells)))),
    el('div', { class: 'fila', style: 'justify-content:space-between' },
      el('label', { class: 'check-fila', style: 'padding:0' }, el('input', { type: 'checkbox', checked: docsNomesPend, onchange: ev => { docsNomesPend = ev.target.checked; pintaDocs(v); } }), el('span', {}, T('Només els que tenen coses pendents'))),
      boto(T('Exporta (Excel)'), 'baixa', () => {
        const f = [[T('Equip'), T('Dorsal'), T('Jugador'), T('Data de naixement'), T('Llicència'), T('Revisió mèdica'), T('Fitxa'), 'DNI', T('Imatge'), T('Pendent')]];
        for (const x of files) { const d = x.j.docs || {}; f.push([etiquetaEquip(x.t), x.j.dorsal || '', x.j.nom, d.naixement || '', d.llicencia || '', d.revisio || '', d.fitxa ? T('Sí') : T('No'), d.dni ? T('Sí') : T('No'), d.imatge === 'si' ? T('Sí') : d.imatge === 'no' ? T('No') : T('Pendent'), x.p.map(textDoc).join(', ')]); }
        baixa(csv(f), 'documents-' + avui() + '.csv', 'text/csv;charset=utf-8');
      }, 'sec petit')),
    reals.map(t => {
      const l = mostra.filter(x => x.t === t);
      if (!l.length) return null;
      return el('div', {}, el('h2', {}, etiquetaEquip(t)), el('div', { class: 'llista' }, l.map(x => el('div', { class: 'item clic', onclick: () => { canviaEquip(t.id); fitxa(x.j, FB.estadistiques(t.jugadors, t.events)[x.j.id]).then(() => { if (vista === 'club') pintaClubG(); }); } },
        el('div', { class: 'cos' }, el('b', {}, x.j.nom), x.p.length ? el('div', { class: 'xips-docs' }, x.p.map(p => el('span', { class: 'xip ' + p.nivell }, textDoc(p)))) : el('small', { class: 'verd-t' }, T('Tot en ordre')))))));
    }),
    !mostra.length ? el('div', { class: 'buit' }, ic('ok'), T('Tot en ordre.')) : null);
}

// ------------------------------------------------------------------ camps i vestidors
async function editaInstallacio(tipus, x) {
  const nou = !x; x = x || { id: nouId(), nom: '', parts: 2 };
  const nomI = el('input', { value: x.nom, maxlength: 40, placeholder: tipus === 'camp' ? T('Camp 1, Camp de gespa...') : T('Vestidor 1...') });
  const parts = el('select', {}, [[1, T('Sencer')], [2, T('En 2 meitats')], [4, T('En 4 quarts')]].map(([n, t]) => el('option', { value: n, selected: +x.parts === n }, t)));
  const botons = [[T('Cancel·la'), false]];
  if (!nou) botons.push([T('Esborra'), 'esborra', 'perill']);
  botons.push([T('Desa'), true]);
  const r = await dialeg(tipus === 'camp' ? T('Camp') : T('Vestidor'), el('div', {}, campF(T('Nom'), nomI), tipus === 'camp' ? campF(T('Es pot dividir'), parts) : null), botons);
  if (!r) return;
  const l = C.camps.inst[tipus === 'camp' ? 'camps' : 'vestidors'];
  if (r === 'esborra') { l.splice(l.indexOf(x), 1); } else {
    if (!nomI.value.trim()) return;
    x.nom = nomI.value.trim(); if (tipus === 'camp') x.parts = +parts.value;
    if (nou) l.push(x);
  }
  desa(); pintaClubG();
}
const nomCamp = id => (C.camps.inst.camps.find(c => c.id === id) || {}).nom || '';
const nomVest = id => (C.camps.inst.vestidors.find(c => c.id === id) || {}).nom || '';
const textPart = (camp, p) => { const c = C.camps.inst.camps.find(x => x.id === camp); if (!c || !+p || c.parts < 2) return ''; return c.parts === 2 ? T('meitat {n}', { n: p }) : T('quart {n}', { n: p }); };
async function editaFranja(f) {
  const nou = !f;
  const reals = C.equips.filter(t => !t.buit);
  f = f || { id: nouId(), dia: 0, inici: '18:00', fi: '19:30', equip: D.buit ? (reals[0] || {}).id : D.id, camp: (C.camps.inst.camps[0] || {}).id || '', part: 0, vestidor: '' };
  const eq = el('select', {}, reals.map(t => el('option', { value: t.id, selected: f.equip === t.id }, etiquetaEquip(t))));
  const dia = el('select', {}, DIES.map((d, i) => el('option', { value: i, selected: +f.dia === i }, T(d))));
  const ini = el('input', { type: 'time', value: f.inici }), fi = el('input', { type: 'time', value: f.fi });
  const camp = el('select', {}, el('option', { value: '' }, '—'), C.camps.inst.camps.map(c => el('option', { value: c.id, selected: f.camp === c.id }, c.nom)));
  const part = el('select');
  const posaParts = () => { const c = C.camps.inst.camps.find(x => x.id === camp.value); posa(part, el('option', { value: 0 }, T('Camp sencer')), c && c.parts > 1 ? Array.from({ length: c.parts }, (_, i) => el('option', { value: i + 1, selected: +f.part === i + 1 }, c.parts === 2 ? T('Meitat {n}', { n: i + 1 }) : T('Quart {n}', { n: i + 1 }))) : null); };
  camp.onchange = posaParts; posaParts();
  const vest = el('select', {}, el('option', { value: '' }, '—'), C.camps.inst.vestidors.map(c => el('option', { value: c.id, selected: f.vestidor === c.id }, c.nom)));
  const botons = [[T('Cancel·la'), false]];
  if (!nou) botons.push([T('Esborra'), 'esborra', 'perill']);
  botons.push([T('Desa'), true]);
  const r = await dialeg(nou ? T('Franja nova') : T('Franja'), el('div', {}, campF(T('Equip'), eq), el('div', { class: 'camps' }, campF(T('Dia'), dia), campF(T('De'), ini), campF(T('A'), fi)),
    el('div', { class: 'camps' }, campF(T('Camp'), camp), campF(T('Part del camp'), part)), campF(T('Vestidor'), vest)), botons);
  if (!r) return;
  if (r === 'esborra') C.camps.quadre = C.camps.quadre.filter(x => x !== f);
  else {
    if (G.minuts(fi.value) <= G.minuts(ini.value)) { avis(T('L\'hora d\'acabar ha de ser més tard que la d\'inici.')); return; }
    const t = C.equips.find(x => x.id === eq.value);
    Object.assign(f, { equip: eq.value, etiqueta: t ? etiquetaEquip(t) : '', dia: +dia.value, inici: ini.value, fi: fi.value, camp: camp.value, part: +part.value, vestidor: vest.value });
    if (nou) C.camps.quadre.push(f);
  }
  desa(); pintaClubG();
  const c = G.conflictes(C.camps.quadre).filter(x => x.a === f.id || x.b === f.id);
  if (r === true && c.length) avis(T('Compte: coincideix amb una altra franja.'));
}
async function entrenosDelQuadrant() {
  const meus = C.equips.filter(t => !t.buit && C.camps.quadre.some(f => f.equip === t.id));
  if (!meus.length) { avis(T('Primer posa les franges dels equips al quadrant.')); return; }
  const setm = el('select', {}, [2, 4, 8, 12].map(n => el('option', { value: n, selected: n === 4 }, T('{n} setmanes', { n }))));
  const caixa = el('div', { class: 'llista triar' }, meus.map(t => el('label', { class: 'item check-fila' }, el('input', { type: 'checkbox', value: t.id, checked: true }), el('span', { class: 'cos' }, etiquetaEquip(t)))));
  if (!await dialeg(T('Entrenaments al calendari'), el('div', {}, el('p', { class: 'ajuda' }, T('Es posen al calendari de cada equip els entrenaments del quadrant, a partir de demà. Els que ja hi són no es dupliquen.')),
    campF(T('Quantes setmanes'), setm), caixa), [[T('Cancel·la'), false], [T('Posa\'ls'), true]])) return;
  const tria = [...caixa.querySelectorAll('input:checked')].map(i => i.value);
  let n = 0;
  for (const t of meus.filter(x => tria.includes(x.id))) {
    const fr = C.camps.quadre.filter(f => f.equip === t.id);
    for (const d of G.datesFranges(fr, G.sumaDies(avui(), 1), +setm.value)) {
      if (t.events.some(e => e.tipus === 'entreno' && e.data === d.data && e.hora === d.hora)) continue;
      const f = fr.find(x => x.id === d.franja);
      t.events.push({ id: nouId(), tipus: 'entreno', data: d.data, hora: d.hora, rival: '', lloc: [nomCamp(f.camp), textPart(f.camp, f.part), nomVest(f.vestidor)].filter(Boolean).join(' · '), casa: true,
        convocats: t.jugadors.filter(j => !deBaixa(j, d.data)).map(j => j.id), assistencia: {}, partit: null });
      n++;
    }
  }
  desa(); avis(T('{n} entrenaments afegits al calendari.', { n }));
}
function pintaCamps(v) {
  const pot = potGestionar();
  const I = C.camps.inst, Q = C.camps.quadre;
  const conf = G.conflictes(Q);
  const enConf = new Map();
  for (const c of conf) { for (const id of [c.a, c.b]) { const l = enConf.get(id) || []; l.push(c.motiu); enConf.set(id, l); } }
  const meus = new Set(C.equips.map(t => t.id));
  const etiq = f => { const t = C.equips.find(x => x.id === f.equip && !x.buit); return t ? etiquetaEquip(t) : (f.etiqueta || T('Altre equip')); };
  const MOT = { camp: 'el camp', vestidor: 'el vestidor', equip: 'l\'equip' };
  posa(v,
    pot ? el('div', { class: 'targeta' },
      el('div', { class: 'etiq' }, T('Camps')), el('div', { class: 'xips-inst' }, I.camps.map(c => el('button', { type: 'button', class: 'xip-tria', onclick: () => editaInstallacio('camp', c) }, c.nom + (c.parts > 1 ? ' (' + T('{n} parts', { n: c.parts }) + ')' : ''))),
        el('button', { type: 'button', class: 'xip-tria', onclick: () => editaInstallacio('camp') }, '+ ' + T('Camp'))),
      el('div', { class: 'etiq', style: 'margin-top:10px' }, T('Vestidors')), el('div', { class: 'xips-inst' }, I.vestidors.map(c => el('button', { type: 'button', class: 'xip-tria', onclick: () => editaInstallacio('vest', c) }, c.nom)),
        el('button', { type: 'button', class: 'xip-tria', onclick: () => editaInstallacio('vest') }, '+ ' + T('Vestidor')))) : null,
    conf.length ? el('p', { class: 'avis-club' }, ic('info'), T('{n} coincidències al quadrant.', { n: conf.length })) : null,
    DIES.map((d, i) => {
      const l = Q.filter(f => +f.dia === i).sort((a, b) => G.minuts(a.inici) - G.minuts(b.inici));
      if (!l.length) return null;
      return el('div', {}, el('h2', {}, T(d)), el('div', { class: 'llista quadre' }, l.map(f => el('div', { class: 'item' + (pot ? ' clic' : '') + (enConf.has(f.id) ? ' conflicte' : '') + (meus.has(f.equip) && !pot ? ' meu' : ''), onclick: pot ? () => editaFranja(f) : null },
        el('div', { class: 'hora-fr' }, el('b', {}, f.inici), el('small', {}, f.fi)),
        el('div', { class: 'cos' }, el('b', {}, etiq(f)), el('small', { class: 'gris' }, [nomCamp(f.camp), textPart(f.camp, f.part), nomVest(f.vestidor)].filter(Boolean).join(' · ') || '—'),
          enConf.has(f.id) ? el('div', {}, el('span', { class: 'xip vermell' }, T('Coincideix: {m}', { m: [...new Set(enConf.get(f.id))].map(m => T(MOT[m])).join(', ') }))) : null)))));
    }),
    !Q.length ? el('div', { class: 'buit' }, ic('calendari'), pot ? T('Afegeix els camps i els vestidors i després les franges de cada equip.') : T('La junta encara no ha fet el quadrant.')) : null,
    el('div', { class: 'botons' },
      pot ? boto(T('Franja nova'), 'mes', () => editaFranja(null), C.camps.inst.camps.length ? '' : 'sec') : null,
      Q.length ? boto(T('Entrenaments al calendari'), 'calendari', entrenosDelQuadrant, 'sec') : null,
      Q.length ? boto(T('Comparteix'), 'comparteix', () => comparteix(T('Quadrant de camps'), DIES.map((d, i) => {
        const l = Q.filter(f => +f.dia === i).sort((a, b) => G.minuts(a.inici) - G.minuts(b.inici));
        return l.length ? T(d).toUpperCase() + '\n' + l.map(f => `${f.inici}-${f.fi} ${etiq(f)} · ${[nomCamp(f.camp), textPart(f.camp, f.part), nomVest(f.vestidor)].filter(Boolean).join(' · ')}`).join('\n') : null;
      }).filter(Boolean).join('\n\n')), 'sec') : null));
}

// ------------------------------------------------------------------ equipacions
const TALLES_STD = ['4', '6', '8', '10', '12', '14', '16', 'XS', 'S', 'M', 'L', 'XL', 'XXL'];
async function editaItem(it) {
  const nou = !it; it = it || { id: nouId(), nom: '', talles: TALLES_STD.slice(), preu: '' };
  const nomI = el('input', { value: it.nom, maxlength: 40, placeholder: T('Samarreta de joc, xandall...') });
  const tall = el('input', { value: (it.talles || []).join(', '), placeholder: '6, 8, 10, 12, S, M, L' });
  const preu = el('input', { value: it.preu || '', inputmode: 'decimal', placeholder: T('Opcional') });
  const botons = [[T('Cancel·la'), false]];
  if (!nou) botons.push([T('Esborra'), 'esborra', 'perill']);
  botons.push([T('Desa'), true]);
  const r = await dialeg(T('Peça de l\'equipació'), el('div', {}, campF(T('Nom'), nomI), campF(T('Talles (separades per comes)'), tall), campF(T('Preu'), preu)), botons);
  if (!r) return;
  const l = C.equipacions.items;
  if (r === 'esborra') l.splice(l.indexOf(it), 1);
  else {
    if (!nomI.value.trim()) return;
    Object.assign(it, { nom: nomI.value.trim(), talles: tall.value.split(/[,;]+/).map(x => x.trim()).filter(Boolean), preu: parseFloat(preu.value.replace(',', '.')) || '' });
    if (nou) l.push(it);
  }
  desa(); pintaClubG();
}
let equipFiltre = '';
function pintaEquipacions(v) {
  const pot = potGestionar();
  const items = C.equipacions.items;
  const reals = C.equips.filter(t => !t.buit);
  const eqs = equipFiltre ? reals.filter(t => t.id === equipFiltre) : reals;
  const jug = eqs.flatMap(t => t.jugadors);
  const com = G.comanda(jug, C.equipacions);
  const filtre = el('select', { onchange: ev => { equipFiltre = ev.target.value; pintaClubG(); } }, el('option', { value: '' }, T('Tots els equips')), reals.map(t => el('option', { value: t.id, selected: equipFiltre === t.id }, etiquetaEquip(t))));
  posa(v,
    items.length ? el('div', { class: 'fila', style: 'justify-content:space-between' }, el('h2', { style: 'margin:0' }, T('Comanda')), reals.length > 1 ? filtre : null) : null,
    items.map(it => {
      const l = com[it.id] || [], n = l.reduce((a, [, x]) => a + x, 0);
      const sense = jug.filter(j => !(j.talles || {})[it.id]).length;
      return el('div', { class: 'targeta comanda' },
        el('div', { class: 'fila', style: 'justify-content:space-between' }, el('b', { onclick: pot ? () => editaItem(it) : null, class: pot ? 'clic' : '' }, it.nom), el('span', { class: 'xip ' + (n ? 'taronja' : 'verd') }, n ? T('Falten {n}', { n }) + (it.preu ? ' · ' + eur(n * it.preu) : '') : T('Tot lliurat'))),
        l.length ? el('div', { class: 'talles-com' }, l.map(([t, x]) => el('span', { class: 'talla' }, el('b', {}, t), ' × ' + x))) : null,
        sense ? el('small', { class: 'gris' }, T('{n} jugadors encara sense talla', { n: sense })) : null,
        n ? el('button', { class: 'enllac', type: 'button', onclick: async () => {
          if (!await confirma(it.nom, T('Es marcarà com a lliurat a tots els que tenen talla ({n}).', { n }), T('Marca-ho'))) return;
          for (const j of jug) if ((j.talles || {})[it.id] && !(j.lliurat || {})[it.id]) { j.lliurat = j.lliurat || {}; j.lliurat[it.id] = avui(); }
          desa(); pintaClubG();
        } }, T('Marca-ho tot com a lliurat')) : null);
    }),
    !items.length ? el('div', { class: 'buit' }, ic('plantilla'), pot ? T('Afegeix les peces de l\'equipació (samarreta, pantaló, mitges, xandall...).') : T('La junta encara no ha posat les peces de l\'equipació.')) : null,
    el('div', { class: 'botons' },
      pot ? boto(T('Peça nova'), 'mes', () => editaItem(null), 'sec') : null,
      pot && !items.length ? boto(T('Equipació bàsica'), 'ok', () => {
        for (const n of ['Samarreta de joc', 'Pantaló', 'Mitges', 'Xandall', 'Anorac']) C.equipacions.items.push({ id: nouId(), nom: T(n), talles: TALLES_STD.slice(), preu: '' });
        desa(); pintaClubG();
      }, 'sec') : null,
      items.length ? boto(T('Exporta (Excel)'), 'baixa', () => {
        const f = [[T('Equip'), T('Dorsal'), T('Jugador'), ...items.flatMap(it => [it.nom, T('Lliurat')])]];
        for (const t of eqs) for (const j of t.jugadors) f.push([etiquetaEquip(t), j.dorsal || '', j.nom, ...items.flatMap(it => [(j.talles || {})[it.id] || '', (j.lliurat || {})[it.id] || ''])]);
        baixa(csv(f), 'equipacions-' + avui() + '.csv', 'text/csv;charset=utf-8');
      }, 'sec') : null));
}

// ------------------------------------------------------------------ tresoreria: mandats, remeses SEPA, devolucions
function pintaTreso(v) {
  const cf = C.tresoreria.config, reals = C.equips.filter(t => !t.buit);
  const nomI = el('input', { value: cf.nom || C.club.nom || '', maxlength: 70, placeholder: C.club.nom || nomEquip(D) || '' });
  const nif = el('input', { value: C.club.nif || '', maxlength: 12, autocapitalize: 'characters' });
  const adr = el('input', { value: C.club.adreca || '', maxlength: 120 });
  const iban = el('input', { value: cf.iban ? G.ibanBonic(cf.iban) : '', maxlength: 42, autocapitalize: 'characters', spellcheck: 'false' });
  const bic = el('input', { value: cf.bic || '', maxlength: 11, autocapitalize: 'characters', placeholder: T('Opcional') });
  const idc = el('input', { value: cf.idCreditor || '', maxlength: 35, autocapitalize: 'characters', placeholder: G.idCreditor(C.club.nif || '') || 'ES00000G00000000' });
  nif.oninput = () => { idc.placeholder = G.idCreditor(nif.value) || 'ES00000G00000000'; };
  const desaCf = () => {
    const ib = G.netIban(iban.value);
    if (ib && !G.ibanValid(ib)) { avis(T('L\'IBAN del club no és correcte.')); return; }
    C.club.nif = nif.value.trim().toUpperCase(); C.club.adreca = adr.value.trim();
    Object.assign(cf, { nom: nomI.value.trim(), iban: ib, bic: G.netIban(bic.value), idCreditor: G.netIban(idc.value) || G.idCreditor(C.club.nif) });
    desa(); avis(T('Desat.')); pintaClubG();
  };
  const tots = reals.flatMap(t => t.jugadors.map(j => ({ t, j, m: mandatDe(t, j) })));
  const amb = tots.filter(x => x.m && G.ibanValid(x.m.iban)).length;
  posa(v,
    el('p', { class: 'ajuda privat' }, ic('cadenat'), S ? T('Només la junta veu la tresoreria: els IBAN i les remeses van xifrats amb una clau que no tenen els entrenadors.') : T('Els IBAN només es guarden en aquest aparell.')),
    el('h2', {}, T('Dades del club (creditor)')),
    el('div', { class: 'targeta' },
      campF(T('Nom del creditor'), nomI), el('div', { class: 'camps' }, campF('NIF', nif), campF(T('Identificador de creditor SEPA'), idc, T('El dona el banc; si no, es calcula del NIF.'))),
      campF(T('Adreça'), adr), el('div', { class: 'camps' }, campF(T('IBAN del club'), iban), campF('BIC', bic)),
      boto(T('Desa'), 'ok', desaCf, 'sec petit')),
    el('h2', {}, T('Mandats')),
    el('div', { class: 'xifres' },
      el('div', { class: 'xifra' }, el('small', {}, T('Amb IBAN')), el('b', {}, amb + '/' + tots.length)),
      el('div', { class: 'xifra' }, el('small', {}, T('Remeses')), el('b', {}, String(C.tresoreria.remeses.length)))),
    el('p', { class: 'ajuda petit' }, T('L\'IBAN de cada família es posa a la fitxa del jugador, a «Domiciliació bancària». Imprimeix els mandats perquè les famílies els signin.')),
    el('div', { class: 'botons' },
      boto(T('Remesa nova'), 'quotes', remesaNova),
      boto(T('Mandats per signar'), 'comparteix', () => {
        const falten = tots.filter(x => !x.m);
        const l = falten.length ? falten : tots;
        if (!l.length) { avis(T('Encara no hi ha jugadors.')); return; }
        imprimeix(...l.map(x => fullMandat(x.j, x.t)));
      }, 'sec')),
    C.tresoreria.remeses.length ? el('h2', {}, T('Remeses')) : null,
    el('div', { class: 'llista' }, C.tresoreria.remeses.slice().sort((a, b) => (b.creat || 0) - (a.creat || 0)).map(r => el('div', { class: 'item clic', onclick: () => veuRemesa(r) },
      el('div', { class: 'cos' }, el('b', {}, r.concepte), el('small', { class: 'gris' }, [T('Càrrec: {d}', { d: dataCurta(r.data) }), T('{n} rebuts', { n: r.rebuts.length }), r.rebuts.some(x => x.retornat) ? T('{n} retornats', { n: r.rebuts.filter(x => x.retornat).length }) : null].filter(Boolean).join(' · '))),
      el('b', {}, eur(r.rebuts.filter(x => !x.retornat).reduce((a, x) => a + x.import, 0)))))));
}
// els rebuts d'una remesa a partir de les quotes triades
function rebutsDe(triades) {
  const rebuts = [], salta = [];
  for (const { t, q } of triades) {
    for (const j of t.jugadors) {
      if (q.pagat[j.id]) continue;
      const m = mandatDe(t, j);
      if (!m || !G.ibanValid(m.iban)) { salta.push({ t, q, j }); continue; }
      rebuts.push({ id: (q.id + '-' + j.id).slice(0, 35), t: t.id, q: q.id, j: j.id, nom: m.titular, iban: m.iban, mandat: m.ref, dataMandat: m.data, seq: m.usat ? 'RCUR' : 'FRST',
        import: q.import, concepte: `${q.nom} · ${j.nom} · ${etiquetaEquip(t)}` });
    }
  }
  return { rebuts, salta };
}
function xmlRemesa(r) {
  const cf = C.tresoreria.config;
  return G.remesaXml({ id: r.id, data: r.data, creditor: { nom: cf.nom || C.club.nom || nomEquip(D), iban: cf.iban, bic: cf.bic, id: cf.idCreditor || G.idCreditor(C.club.nif || '') }, rebuts: r.rebuts.filter(x => !x.retornat) });
}
async function remesaNova() {
  const cf = C.tresoreria.config;
  if (!G.ibanValid(cf.iban || '') || !(cf.idCreditor || C.club.nif)) { avis(T('Primer posa l\'IBAN i el NIF del club.')); return; }
  const reals = C.equips.filter(t => !t.buit);
  const quotes = reals.flatMap(t => t.quotes.map(q => ({ t, q, pend: t.jugadors.filter(j => !q.pagat[j.id]).length }))).filter(x => x.pend);
  if (!quotes.length) { avis(T('No hi ha quotes pendents.')); return; }
  const caixa = el('div', { class: 'llista triar' }, quotes.map((x, i) => el('label', { class: 'item check-fila' }, el('input', { type: 'checkbox', value: i }),
    el('span', { class: 'cos' }, el('b', {}, x.q.nom), el('small', { class: 'gris' }, etiquetaEquip(x.t) + ' · ' + eur(x.q.import) + ' · ' + T('{n} pendents', { n: x.pend }))))));
  const data = el('input', { type: 'date', value: G.sumaDies(avui(), 7), min: G.sumaDies(avui(), 2) });
  if (!await dialeg(T('Remesa nova'), el('div', {}, el('p', { class: 'ajuda' }, T('Tria les quotes que es cobraran per domiciliació. Només entren els jugadors amb IBAN que encara no han pagat.')),
    caixa, campF(T('Data de càrrec'), data, T('Els bancs demanen uns quants dies d\'antelació.'))), [[T('Cancel·la'), false], [T('Continua'), true]])) return;
  const triades = [...caixa.querySelectorAll('input:checked')].map(i => quotes[+i.value]);
  if (!triades.length) { avis(T('Tria almenys una quota.')); return; }
  const { rebuts, salta } = rebutsDe(triades);
  if (!rebuts.length) { avis(T('Cap jugador d\'aquestes quotes té IBAN.')); return; }
  const r = { id: 'XF' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + nouId().slice(-6).toUpperCase(), data: data.value, creat: Date.now(), concepte: [...new Set(triades.map(x => x.q.nom))].join(', '), rebuts };
  let fet;
  try { fet = xmlRemesa(r); } catch (e) { avis(T('Hi ha dades bancàries que no són correctes.')); return; }
  const ok = await dialeg(T('Remesa nova'), el('div', {},
    el('div', { class: 'xifres' }, el('div', { class: 'xifra' }, el('small', {}, T('Rebuts')), el('b', {}, String(fet.n))), el('div', { class: 'xifra' }, el('small', {}, T('Total')), el('b', {}, eur(fet.total)))),
    salta.length ? el('p', { class: 'avis-club' }, ic('info'), T('{n} sense IBAN (no entren): {l}', { n: salta.length, l: salta.slice(0, 8).map(x => x.j.nom).join(', ') + (salta.length > 8 ? '...' : '') })) : null,
    el('p', { class: 'ajuda' }, T('Es baixarà el fitxer de la remesa (SEPA, pain.008) per pujar-lo a la banca en línia del club, i aquests rebuts es marcaran com a pagats. Si en tornen algun, marca\'l com a retornat.'))),
    [[T('Cancel·la'), false], [T('Fes la remesa'), true]]);
  if (!ok) return;
  baixa(fet.xml, 'remesa-' + r.data + '.xml', 'application/xml');
  for (const x of rebuts) {
    const t = C.equips.find(e => e.id === x.t), q = t.quotes.find(e => e.id === x.q);
    q.pagat[x.j] = Date.now(); q.remesa = q.remesa || {}; q.remesa[x.j] = r.id;
    const m = C.tresoreria.mandats[x.t + ':' + x.j]; if (m) m.usat = true;
  }
  C.tresoreria.remeses.push(r);
  desa(); pintaClubG(); avis(T('Remesa feta: {n} rebuts, {t}.', { n: fet.n, t: eur(fet.total) }));
}
async function veuRemesa(r) {
  const caixa = el('div', { class: 'llista triar' }, r.rebuts.map((x, i) => el('label', { class: 'item check-fila' }, el('input', { type: 'checkbox', value: i, checked: !!x.retornat }),
    el('span', { class: 'cos' }, el('b', {}, x.concepte.split(' · ')[1] || x.nom), el('small', { class: 'gris' }, x.nom + ' · ' + eur(x.import))))));
  const res = await dialeg(r.concepte, el('div', {}, el('p', { class: 'ajuda' }, T('Càrrec: {d}', { d: dataCurta(r.data) }) + ' · ' + r.id),
    el('div', { class: 'etiq' }, T('Marca els rebuts retornats (devolucions)')), caixa), [[T('Tanca'), false], [T('Torna a baixar el fitxer'), 'xml', 'sec'], [T('Desa'), true]]);
  if (res === 'xml') { try { baixa(xmlRemesa(r).xml, 'remesa-' + r.data + '.xml', 'application/xml'); } catch (e) { avis(T('Hi ha dades bancàries que no són correctes.')); } return; }
  if (!res) return;
  const marcats = new Set([...caixa.querySelectorAll('input:checked')].map(i => +i.value));
  let n = 0;
  r.rebuts.forEach((x, i) => {
    const ret = marcats.has(i);
    if (!!x.retornat === ret) return;
    const t = C.equips.find(e => e.id === x.t), q = t && t.quotes.find(e => e.id === x.q);
    if (ret) { x.retornat = Date.now(); if (q) { delete q.pagat[x.j]; } n++; } else { delete x.retornat; if (q) q.pagat[x.j] = Date.now(); }
  });
  desa(); pintaClubG();
  if (n) avis(T('{n} rebuts tornen a estar pendents.', { n }));
}

// ================================================================== CLUB SINCRONITZAT
// El servidor és del club (el seu compte de Cloudflare) i només hi arriben dades xifrades (js/club.js).
// S: la sessió d'aquest aparell (adreça, usuari, rol, claus); es guarda a localStorage.
const XC = window.XClub;
const CLAU_SINC = 'xoriguer-futbol-club' + SUF;
let S = (() => { try { return JSON.parse(localStorage.getItem(CLAU_SINC)) || null; } catch (e) { return null; } })();
// 2.18: les claus del club i la sessió (uk, claus, vells, sessio) no es desen en clar: van xifrades amb una clau de
// l'aparell que no es pot exportar (WebCrypto, desada a IndexedDB). Qui copiï les dades del navegador no les pot llegir.
const SECRETS = ['uk', 'claus', 'vells', 'sessio'];
let clauAparell = null, desantS = Promise.resolve();
function obreClauAparell() {
  if (clauAparell) return clauAparell;
  clauAparell = new Promise(ok => {
    try {
      const r = indexedDB.open('xoriguer-futbol-aparell' + SUF, 1);
      r.onupgradeneeded = () => r.result.createObjectStore('k');
      r.onerror = () => ok(null);
      r.onsuccess = () => {
        const db = r.result, q = db.transaction('k').objectStore('k').get('k');
        q.onerror = () => ok(null);
        q.onsuccess = async () => {
          if (q.result) { ok(q.result); return; }
          try {
            const k = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
            const tx = db.transaction('k', 'readwrite'); tx.objectStore('k').put(k, 'k');
            tx.oncomplete = () => ok(k); tx.onerror = () => ok(null);
          } catch (e) { ok(null); }
        };
      };
    } catch (e) { ok(null); }
  });
  return clauAparell;
}
const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))), deb64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
async function desaSAra(s) {
  const k = await obreClauAparell();
  if (!k) { localStorage.setItem(CLAU_SINC, JSON.stringify(s)); return; }   // sense IndexedDB: com abans
  const sec = {}, resta = { ...s };
  for (const n of SECRETS) { if (n in resta) { sec[n] = resta[n]; delete resta[n]; } }
  const iv = crypto.getRandomValues(new Uint8Array(12));
  resta.xs = b64(iv) + '.' + b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(sec))));
  if (S === s) localStorage.setItem(CLAU_SINC, JSON.stringify(resta));
}
const desaS = () => {
  try {
    if (!S) { localStorage.removeItem(CLAU_SINC); return; }
    if (S.xs) return;   // encara no s'ha pogut obrir: no s'hi trepitja
    const s = S;
    desantS = desantS.then(() => desaSAra(s)).catch(() => { try { if (S === s) localStorage.setItem(CLAU_SINC, JSON.stringify(s)); } catch (e) { /* res */ } });
  } catch (e) { /* res */ }
};
// en obrir l'app: es desxifren les claus (si eren en clar, d'una versió d'abans, es tornen a desar xifrades)
async function obreS() {
  if (!S) return;
  if (!S.xs) { desaS(); return; }
  try {
    const k = await obreClauAparell();
    const [iv, c] = S.xs.split('.');
    const sec = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deb64(iv) }, k, deb64(c))));
    delete S.xs; Object.assign(S, sec);
  } catch (e) {
    // la clau de l'aparell s'ha perdut (dades del navegador esborrades a mitges): cal tornar a entrar
    S = null; localStorage.removeItem(CLAU_SINC);
  }
}
const SINC = { motor: null, error: null, darrera: 0, t: null, inter: null, forca: false };
const ROLS = { admin: 'Administrador', junta: 'Junta directiva', entrenador: 'Entrenador' };
const esJunta = () => !!S && (S.rol === 'admin' || S.rol === 'junta');
const veuPrivats = () => !S || esJunta();         // 2.14: dades privades dels jugadors (correu, sexe, municipi, talles)
const potGestionar = () => !S || esJunta();      // crear i esborrar equips, nom i escut del club
const ordreNou = () => Math.max(-1, ...C.equips.map(t => t.o || 0)) + 1;
const ocupat = () => !SINC.forca && !!document.querySelector('.dialeg-fons:not(.lliure)') || !!(document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName));
function programaSinc(ms) { if (!SINC.motor) return; clearTimeout(SINC.t); SINC.t = setTimeout(sincronitza, ms ?? 2500); }
const ERRORS = {
  xarxa: 'Sense connexió: es sincronitzarà quan n\'hi hagi.',
  'sessio-caducada': 'La sessió s\'ha tancat (t\'han canviat la contrasenya). Torna a entrar.',
  'usuari-desactivat': 'El teu usuari està desactivat. Parla amb la junta.',
  contrasenya: 'Usuari o contrasenya equivocats.',
  bloquejat: 'Massa intents. Torna-ho a provar d\'aquí a 10 minuts.',
  'login-repetit': 'Ja hi ha un usuari amb aquest nom.',
  'darrer-admin': 'Ha de quedar almenys un administrador.',
  'ja-iniciat': 'Aquest servidor ja té administrador. Entra-hi amb el teu usuari.',
  'sense-clau-inici': 'Al servidor li falta la clau d\'inici (CLAU_INICI). Afegeix-la com diu el pas 6 i torna-ho a provar.',
  'clau-inici': 'La clau d\'inici del servidor no és la que surt aquí. Revisa el pas 6.',
  'sense-iniciar': 'El servidor encara no està preparat.',
  'servidor-vell': 'El club ha d\'actualitzar el servidor per tenir aquesta funció.',
  dada: 'El club ha d\'actualitzar el servidor per tenir aquesta funció.',
};
const textError = e => T(ERRORS[(e && (e.codi || e.message)) || e] || 'No s\'ha pogut connectar amb el servidor del club.');
// després de sincronitzar: sempre hi ha d'haver almenys un equip triat
function assegura() {
  if (C.equips.length > 1 && C.equips.some(t => t.buit)) C.equips = C.equips.filter(t => !t.buit);
  if (!C.equips.length) { const t = equipBuit(); t.buit = true; C.equips.push(t); }
  if (!C.equips.includes(D)) { activa(C.equips.some(t => t.id === C.actiu) ? C.actiu : C.equips[0].id); return true; }
  return false;
}
async function sincronitza() {
  if (!SINC.motor) return;
  clearTimeout(SINC.t);
  pontsAlDia();
  let canvi = false;
  try {
    const r = await SINC.motor.sincronitza();
    SINC.error = null; SINC.darrera = Date.now();
    canvi = !!r.baixats;
  } catch (e) {
    SINC.error = e.codi || e.message || 'error';
    // l'app de l'entrenador: si el club li ha retirat l'accés, s'esborra tot d'aquest mòbil
    if (ENT && SINC.error === 'usuari-desactivat') { await esborraAparell(); mostra('vincula'); dialeg(T('Accés retirat'), el('p', { class: 'ajuda' }, T('El club ha desactivat el teu usuari. Les dades dels equips s\'han esborrat d\'aquest mòbil.'))); return; }
  }
  if (assegura()) canvi = true;
  desaLocal();
  if (!SINC.error) programaRecordatoris();
  if (canvi && !ocupat()) { pintaCap(); if (!(vista === 'partit' && directe() && directe().partit && !directe().partit.acabat && rellotge)) VISTES[vista](); }
  else pintaSinc();
}
function engegaClub() {
  if (!S || SINC.motor) return;
  SINC.grans = SINC.grans || new Set();
  SINC.motor = XC.motor({
    S: () => S, club: () => C, nouEquip: id => ({ ...equipBuit(), id }), ocupat, desa: desaS, familia: vistaFamilia,
    aplicat: async res => { for (const [id, f] of res.fotos) await FOTOS.posa(id, f); },
    // 2.14.3: un registre massa gran per al servidor (un cop per sessió i registre)
    massaGran: l => { const nous = l.filter(x => !SINC.grans.has(x.c)); nous.forEach(x => SINC.grans.add(x.c)); if (nous.length) avis(T('No es pot sincronitzar «{n}»: és massa gran. Escurça-ho perquè arribi a la resta del club.', { n: nous.map(x => x.n || x.c).join(', ') })); },
  });
  sincronitza();
  miraServidor();
  // pel pont (bloqueig), cada 2 minuts en lloc de cada 30 s: Apps Script té un límit de crides al dia
  let tic = 0;
  SINC.inter = setInterval(() => { if (document.visibilityState === 'visible' && (++tic % 4 === 0 || !(S && XC.estatPont(S.url)))) sincronitza(); }, 30000);
}
function aturaClub() { clearInterval(SINC.inter); clearTimeout(SINC.t); SINC.motor = null; SINC.error = null; }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') programaSinc(300); });
window.addEventListener('online', () => programaSinc(300));
const faTemps = t => {
  const s = Math.round((t - Date.now()) / 1000), rtf = new Intl.RelativeTimeFormat(L, { numeric: 'auto' });
  return Math.abs(s) < 60 ? rtf.format(0, 'second') : Math.abs(s) < 3600 ? rtf.format(Math.round(s / 60), 'minute') : Math.abs(s) < 86400 ? rtf.format(Math.round(s / 3600), 'hour') : new Date(t).toLocaleDateString(L, { day: 'numeric', month: 'short' });
};
function textSinc() {
  if (SINC.error) return el('span', { class: 'sinc-error' }, textError(SINC.error));
  if (!SINC.darrera) return T('Sincronitzant...');
  return T('Sincronitzat {t}', { t: faTemps(SINC.darrera) }) + (S && XC.estatPont(S.url) ? ' · ' + T('pel pont') : '');
}
function pintaSinc() { const e = document.getElementById('sinc-estat'); if (e) posa(e, textSinc()); }

// ------------------------------------------------------------------ crear el servidor (Cloudflare del club)
const passos = l => el('ol', { class: 'passos' }, l.map(x => el('li', { html: x })));
const enllac = (url, text) => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;
function campF(etiq, inp, ajuda) { return el('div', { class: 'camp' }, el('label', {}, etiq), inp, ajuda ? el('small', { class: 'gris' }, ajuda) : null); }
function transportCF(token) {
  if (window.XEscriptori && window.XEscriptori.cf) return (m, r, c) => window.XEscriptori.cf(m, r, c, token);
  const cap = window.Capacitor;
  const H = cap && cap.Plugins && cap.Plugins.CapacitorHttp;
  if (H && cap.isNativePlatform && cap.isNativePlatform()) {
    return async (m, r, c) => {
      const res = await H.request({ url: 'https://api.cloudflare.com/client/v4' + r, method: m, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, data: c });
      return typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
    };
  }
  return null;
}
// el primer administrador: nom, usuari i contrasenya (dues vegades)
function campsAdmin() {
  const nomA = el('input', { maxlength: 60, placeholder: T('Nom i cognom'), autocomplete: 'name' });
  const login = el('input', { maxlength: 40, placeholder: T('p. ex. presidencia'), autocapitalize: 'none', autocomplete: 'username' });
  const pw = el('input', { type: 'password', autocomplete: 'new-password', minlength: 8 });
  const pw2 = el('input', { type: 'password', autocomplete: 'new-password' });
  return {
    nodes: [el('h4', {}, T('El teu usuari (administrador del club)')), el('div', { class: 'camps' }, campF(T('Nom'), nomA), campF(T('Usuari'), login)),
      el('div', { class: 'camps' }, campF(T('Contrasenya'), pw, T('Mínim 8 caràcters.')), campF(T('Repeteix-la'), pw2))],
    valors: () => {
      const l = login.value.trim().toLowerCase();
      if (!/^[a-z0-9._-]{2,40}$/.test(l)) { avis(T('L\'usuari només pot tenir lletres sense accents, números, punts i guions.')); return null; }
      if (pw.value.length < 8) { avis(T('La contrasenya ha de tenir almenys 8 caràcters.')); return null; }
      if (pw.value !== pw2.value) { avis(T('Les dues contrasenyes no coincideixen.')); return null; }
      return { login: l, nom: nomA.value.trim() || l, contrasenya: pw.value };
    },
  };
}
// un diàleg que no es pot tancar mentre es treballa
function progres(titol) {
  const txt = el('p', { class: 'ajuda' }, T('Un moment...'));
  const fons = el('div', { class: 'dialeg-fons' }, el('div', { class: 'dialeg', role: 'dialog' }, el('div', { class: 'dialeg-cap' }, el('h3', {}, titol)), el('div', { class: 'progres-club' }, el('span', { class: 'roda' }), txt)));
  document.body.append(fons);
  return { diu: t => { txt.textContent = t; }, tanca: () => fons.remove() };
}
async function codiServidor() { return (await fetch('servidor/worker.js', { cache: 'no-store' })).text(); }
async function creaServidor() {
  const tokenI = el('input', { type: 'password', placeholder: T('Enganxa aquí el token'), autocomplete: 'off', spellcheck: 'false' });
  const adm = campsAdmin();
  const pot = !!transportCF('x');
  const cos = el('div', { class: 'guia-club' },
    el('p', { class: 'ajuda' }, T('El servidor del club és vostre: va al compte de Cloudflare del club (gratuït). Hi van les dades xifrades: ni Cloudflare ni Xoriguer no les poden llegir.')),
    passos([
      T('Crea un compte gratuït a {l} amb el <b>correu del club</b> (no el personal: les juntes canvien) i confirma el correu.', { l: enllac('https://dash.cloudflare.com/sign-up', 'cloudflare.com') }),
      T('Ves a {l} i toca <b>Create Token</b>.', { l: enllac('https://dash.cloudflare.com/profile/api-tokens', 'My Profile → API Tokens') }),
      T('A la plantilla <b>Edit Cloudflare Workers</b>, toca <b>Use template</b>.'),
      T('A <b>Permissions</b>, toca <b>+ Add more</b> i afegeix: <b>Account · D1 · Edit</b>.'),
      T('A <b>Account Resources</b> tria el compte del club; a <b>Zone Resources</b>, <b>All zones</b>.'),
      T('<b>Continue to summary</b> → <b>Create Token</b>. Copia el token i enganxa\'l aquí:'),
    ]),
    pot ? campF(T('Token de Cloudflare'), tokenI, T('Només es fa servir ara, per crear el servidor; no es guarda.'))
      : el('p', { class: 'avis-club' }, ic('info'), T('Des de la web no es pot parlar amb Cloudflare: fes aquest pas amb l\'app de Windows o la d\'Android. Després, la resta de persones ja poden fer servir la web.')),
    ...adm.nodes,
    el('p', { class: 'ajuda petit' }, el('button', { class: 'enllac', type: 'button', onclick: ev => { ev.target.closest('.dialeg-fons').remove(); servidorAMa(); } }, T('Prefereixo instal·lar-lo a mà'))));
  const ok = await dialeg(T('Crea el servidor del club'), cos, [[T('Cancel·la'), false], ...(pot ? [[T('Crea el servidor'), true]] : [])]);
  if (!ok) return;
  const token = tokenI.value.trim();
  if (!token) { avis(T('Enganxa el token de Cloudflare.')); return; }
  const a = adm.valors();
  if (!a) return;
  const pr = progres(T('Creant el servidor del club'));
  const PASSOS = { compte: 'Mirant el compte de Cloudflare...', subdomini: 'Preparant l\'adreça workers.dev...', base: 'Creant la base de dades...', worker: 'Instal·lant el servidor...', espera: 'Esperant que respongui (pot trigar un parell de minuts el primer cop)...' };
  try {
    const inst = await XC.installa(transportCF(token), await codiServidor(), p => pr.diu(T(PASSOS[p] || p)));
    pr.diu(T('Pujant les dades del club (xifrades)...'));
    await iniciaAmb(inst.url, inst.inici, a);
    pr.tanca();
    await dialeg(T('Club a punt'), el('div', {}, el('p', { class: 'ajuda' }, T('El servidor del club funciona i les dades ja hi són. Ara crea els usuaris de la junta i dels entrenadors.')),
      el('p', { class: 'ajuda' }, T('Adreça del club:'), ' ', el('b', { class: 'trenca' }, inst.url))));
    mostra('usuaris');
  } catch (e) {
    pr.tanca();
    const msg = e.message === 'no-respon' ? T('El servidor s\'ha creat però encara no respon. Espera uns minuts i torna-ho a provar amb el mateix token: no es duplicarà res.')
      : /auth|token|10000|9109|6003|6111|header|permission/i.test(e.message + (e.codis || []).join(' ')) ? T('Cloudflare no accepta el token. Revisa que tingui els permisos «Workers Scripts · Edit» i «D1 · Edit».')
        : textError(e) + (e.message && !ERRORS[e.codi] ? ' (' + e.message + ')' : '');
    await dialeg(T('No s\'ha pogut crear'), el('p', { class: 'ajuda' }, msg));
  }
}
async function iniciaAmb(url, inici, a) {
  C.equips.forEach((t, i) => { if (t.o === undefined) t.o = i; delete t.buit; });
  S = await XC.iniciaClub(url, inici, a, C);
  desaS(); desaLocal();
  engegaClub();
  await sincronitzaJa();
}
// la primera vegada (amb el diàleg de progrés obert): baixa i puja encara que hi hagi un diàleg
async function sincronitzaJa() {
  SINC.forca = true;
  try { await SINC.motor.sincronitza(); await SINC.motor.sincronitza(); SINC.error = null; SINC.darrera = Date.now(); } catch (e) { SINC.error = e.codi || e.message; } finally { SINC.forca = false; }
}
// la ruta manual: el codi s'enganxa al tauler de Cloudflare
async function servidorAMa() {
  // 2.18: una clau d'inici que només sap qui instal·la (sense, qualsevol podria fer-se administrador abans que el club)
  const inici = [...crypto.getRandomValues(new Uint8Array(18))].map(x => x.toString(16).padStart(2, '0')).join('');
  const url = el('input', { placeholder: 'https://xoriguer-futbol-club.el-vostre-club.workers.dev', autocapitalize: 'none', spellcheck: 'false' });
  const adm = campsAdmin();
  const copia = boto(T('Copia el codi del servidor'), 'comparteix', async () => {
    try { await navigator.clipboard.writeText(await codiServidor()); avis(T('Codi copiat.')); } catch (e) { avis(T('No s\'ha pogut copiar.')); }
  }, 'sec petit');
  const cos = el('div', { class: 'guia-club' },
    passos([
      T('Entra al compte de Cloudflare del club ({l}).', { l: enllac('https://dash.cloudflare.com', 'dash.cloudflare.com') }),
      T('<b>Storage & Databases → D1 → Create</b>: base de dades amb el nom <b>xoriguer-futbol-club</b>.'),
      T('<b>Compute → Workers & Pages → Create → Start with Hello World</b>, posa-li de nom <b>xoriguer-futbol-club</b> i <b>Deploy</b>.'),
      T('<b>Edit code</b>: esborra el que hi ha, enganxa el codi del servidor i <b>Deploy</b>.'),
      T('<b>Settings → Bindings → Add → D1 database</b>: nom de la variable <b>DB</b> i la base de dades d\'abans.'),
      T('<b>Settings → Variables and Secrets → Add</b>: tipus <b>Secret</b>, nom <b>CLAU_INICI</b> i, de valor, la clau d\'inici d\'aquí sota. <b>Deploy</b>.'),
      T('Copia l\'adreça <b>…workers.dev</b> del Worker i enganxa-la aquí.'),
    ]),
    copia, el('p', { class: 'ajuda petit' }, T('Clau d\'inici:'), ' ', el('code', { class: 'trenca' }, inici), ' ',
      el('button', { class: 'enllac petit', type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(inici); avis(T('Copiat.')); } catch (e) { avis(T('No s\'ha pogut copiar.')); } } }, T('Copia'))), campF(T('Adreça del servidor'), url), ...adm.nodes);
  if (!await dialeg(T('Instal·la el servidor a mà'), cos, [[T('Cancel·la'), false], [T('Connecta'), true]])) return;
  const u = XC.adreca(url.value), a = adm.valors();
  if (!u) { avis(T('Posa l\'adreça del servidor.')); return; }
  if (!a) return;
  const pr = progres(T('Connectant amb el servidor'));
  try {
    const r = await XC.peticio(u, '/');
    if (!r || r.app !== 'xoriguer-futbol-club') throw new Error('no-es-servidor');
    if (r.iniciat) { const e = new Error('ja-iniciat'); e.codi = 'ja-iniciat'; throw e; }
    pr.diu(T('Pujant les dades del club (xifrades)...'));
    await iniciaAmb(u, inici, a);
    pr.tanca(); avis(T('Club a punt.')); mostra('usuaris');
  } catch (e) {
    pr.tanca();
    await dialeg(T('No s\'ha pogut connectar'), el('p', { class: 'ajuda' }, e.message === 'no-es-servidor' ? T('En aquesta adreça no hi ha el servidor de Xoriguer Futbol.') : textError(e)));
  }
}

// ------------------------------------------------------------------ entrar al club
async function entraClub(pre) {
  const url = el('input', { value: (pre && pre.url) || '', placeholder: 'https://xoriguer-futbol-club.…workers.dev', autocapitalize: 'none', spellcheck: 'false' });
  const login = el('input', { value: (pre && pre.u) || '', autocapitalize: 'none', autocomplete: 'username', maxlength: 40 });
  const pw = el('input', { type: 'password', autocomplete: 'current-password' });
  const hiHaDades = !S && (C.equips.length > 1 || C.equips.some(t => t.jugadors.length || t.events.length));
  const cos = el('div', {},
    el('p', { class: 'ajuda' }, T('L\'adreça i l\'usuari te\'ls dona la junta; la contrasenya, també (a part).')),
    campF(T('Adreça del club'), url), el('div', { class: 'camps' }, campF(T('Usuari'), login), campF(T('Contrasenya'), pw)),
    hiHaDades ? el('p', { class: 'avis-club' }, ic('info'), T('Les dades que hi ha ara en aquest aparell es canviaran per les del club. Si les vols guardar, desa abans una còpia.')) : null);
  if (!await dialeg(T('Entra al club'), cos, [[T('Cancel·la'), false], [T('Entra'), true]])) return;
  const u = XC.adreca(url.value);
  if (!u || !login.value.trim() || !pw.value) { avis(T('Omple l\'adreça, l\'usuari i la contrasenya.')); return; }
  const pr = progres(T('Entrant al club'));
  try {
    const nou = await XC.entra(u, login.value, pw.value);
    if (ENT && nou.rol !== 'entrenador') { pr.tanca(); await dialeg(T('Aquest usuari és de la junta'), el('p', { class: 'ajuda' }, T('L\'app Entrenador és només per als entrenadors. La junta fa servir l\'app Xoriguer Futbol, que ho té tot.'))); return; }
    pr.diu(T('Baixant les dades del club...'));
    aturaClub();
    await FOTOS.buida();
    C = { ...clubBuit(), equips: [] }; S = nou;
    const t = equipBuit(); t.buit = true; C.equips.push(t); activa(t.id);
    desaS(); desaLocal();
    engegaClub();
    await sincronitzaJa();
    assegura(); desaLocal();
    pr.tanca();
    avis(T('Benvingut/da al club, {n}.', { n: S.nom || S.login }));
    mostra(ENT ? 'calendari' : C.equips.length > 1 ? 'club' : 'partit');
  } catch (e) { pr.tanca(); await dialeg(T('No s\'ha pogut entrar'), el('p', { class: 'ajuda' }, textError(e))); }
}
// la sessió s'ha tancat: es torna a entrar amb la mateixa adreça i el mateix usuari, sense perdre res
async function tornaAEntrar() {
  const pw = el('input', { type: 'password', autocomplete: 'current-password' });
  if (!await dialeg(T('Torna a entrar'), el('div', {}, el('p', { class: 'ajuda' }, T('Usuari: {u}', { u: S.login })), campF(T('Contrasenya'), pw)), [[T('Cancel·la'), false], [T('Entra'), true]])) return;
  try {
    const nou = await XC.entra(S.url, S.login, pw.value);
    Object.assign(S, { sessio: nou.sessio, uk: nou.uk, id: nou.id, rol: nou.rol });
    desaS(); SINC.error = null; await sincronitza(); avis(T('Sessió oberta.'));
    if (vista === 'ajustos') pintaAjustos();
  } catch (e) { avis(textError(e)); }
}
async function canviaContrasenya() {
  const ara = el('input', { type: 'password', autocomplete: 'current-password' });
  const pw = el('input', { type: 'password', autocomplete: 'new-password' }), pw2 = el('input', { type: 'password', autocomplete: 'new-password' });
  if (!await dialeg(T('Canvia la contrasenya'), el('div', { class: 'camps' }, campF(T('Contrasenya d\'ara'), ara), campF(T('Contrasenya nova'), pw, T('Mínim 8 caràcters.')), campF(T('Repeteix-la'), pw2)), [[T('Cancel·la'), false], [T('Canvia-la'), true]])) return;
  if (pw.value.length < 8) { avis(T('La contrasenya ha de tenir almenys 8 caràcters.')); return; }
  if (pw.value !== pw2.value) { avis(T('Les dues contrasenyes no coincideixen.')); return; }
  try { await XC.canviaContrasenya(S, ara.value, pw.value); desaS(); avis(T('Contrasenya canviada. Els altres aparells hauran de tornar a entrar.')); } catch (e) { avis(textError(e)); }
}
async function surtClub() {
  if (ENT) {
    if (!await confirma(T('Desvincula aquest mòbil'), T('Les dades dels teus equips s\'esborraran d\'aquest mòbil; al club hi continuen. Per tornar-hi, vincula\'l un altre cop.'), T('Desvincula'), true)) return;
    await esborraAparell(); mostra('vincula'); avis(T('Mòbil desvinculat.'));
    return;
  }
  const txt = esJunta() ? T('Les dades del club s\'esborraran d\'aquest aparell; al servidor del club hi continuen. Per tornar-hi, entra amb el teu usuari.')
    : T('Les dades dels teus equips s\'esborraran d\'aquest aparell; al servidor del club hi continuen.');
  if (!await confirma(T('Surt del club'), txt, T('Surt'), true)) return;
  aturaClub();
  await FOTOS.buida();
  S = null; desaS();
  C = clubBuit(); activa(C.actiu); desaLocal(); mostra('ajustos'); avis(T('Has sortit del club.'));
}
// l'enllaç d'invitació: …/xoriguer-futbol/#club=<adreça>&u=<usuari>
function invitacio() {
  const h = new URLSearchParams(location.hash.slice(1));
  if (!h.get('club')) return;
  const pre = { url: h.get('club'), u: h.get('u') || '', p: h.get('p') || '' };
  history.replaceState(null, '', location.pathname + location.search);
  if (S && S.url === XC.adreca(pre.url)) return;
  setTimeout(() => entraClub(pre), 300);
}
const ambP = () => (C.club.pont ? '&p=' + encodeURIComponent(C.club.pont) : '');
const enllacInvitacio = (login, ent) => 'https://xoriguer.dev/xoriguer-futbol/' + (ent ? 'entrenador/' : '') + '#club=' + encodeURIComponent(S.url) + '&u=' + encodeURIComponent(login);   // 2.18: sense pont (qualsevol podria fer un enllaç amb un pont seu i rebre l'entrada)

// 2.15: l'espai que ocupa el servidor del club (D1 gratuït: 500 MB per base de dades). Sense tocar el servidor: les còpies
// guarden totes les taules, així que la darrera dóna la mida de les dades i la suma, la de les còpies.
const LIMIT_D1 = 500e6;
function espaiServidor() {
  const caixa = el('div', { class: 'espai-servidor' });
  const pinta = x => {
    const pc = Math.min(100, Math.round(100 * x.total / LIMIT_D1));
    posa(caixa,
      el('div', { class: 'fila', style: 'justify-content:space-between' }, el('span', { class: 'petit' }, T('Espai al servidor')),
        el('span', { class: 'petit gris' }, T('{u} de {t} ({p} %)', { u: mida(x.total), t: '500 MB', p: pc }))),
      el('div', { class: 'barra-espai' + (pc >= 80 ? ' ple' : pc >= 60 ? ' mig' : '') }, el('i', { style: 'width:' + Math.max(1, pc) + '%' })),
      el('small', { class: 'gris' }, pc >= 60
        ? T('S\'està omplint. El que més ocupa són les fotos i les {n} còpies de seguretat ({c}).', { n: x.n, c: mida(x.copies) })
        : T('Les dades ocupen {d}; les còpies de seguretat ({n}), {c}. El pla gratuït de Cloudflare n\'admet {t}.', { d: mida(x.dades), n: x.n, c: mida(x.copies), t: '500 MB' })));
  };
  if (SINC.espai && SINC.espai.t > Date.now() - 3600000) pinta(SINC.espai);
  else XC.copies(S).then(l => {
    const copies = l.reduce((a, c) => a + (+c.mida || 0), 0), dades = Math.max(l.length ? +l[0].mida || 0 : 0, Math.round(JSON.stringify(C).length * 1.4));
    SINC.espai = { t: Date.now(), n: l.length, copies, dades, total: copies + dades };
    if (caixa.isConnected) pinta(SINC.espai);
  }).catch(() => {});
  return caixa;
}
// ------------------------------------------------------------------ targeta d'ajustos
function pintaClubSinc() {
  const v = $('#ajustos-sinc');
  const fam = FAM.length ? el('div', { class: 'club-sessio', style: 'margin-bottom:10px' }, el('div', { class: 'cos' }, el('b', {}, T('Accés de família')),
    el('small', { class: 'gris' }, FAM.map(x => (x.fm && x.fm.jugador.nom) || T('Jugador')).join(' · '))), boto(T('Obre'), null, () => mostra('familia'), 'sec petit')) : null;
  if (!S) {
    posa(v, fam, el('p', { class: 'ajuda' }, T('Per a clubs amb diversos equips: cada entrenador entra al seu equip amb el seu usuari i la junta ho veu tot, al moment. Les dades van xifrades al servidor del club, al seu compte de Cloudflare (gratuït).')),
      el('div', { class: 'botons' }, boto(T('Crea el servidor del club'), 'escut', creaServidor, 'sec'), boto(T('Entra al club'), 'cadenat', () => entraClub(), 'sec')));
    return;
  }
  const caducada = SINC.error === 'sessio-caducada';
  if (ENT) {
    posa(v,
      el('div', { class: 'club-sessio' }, el('div', { class: 'cos' }, el('b', {}, S.nom || S.login), el('small', { class: 'gris' }, (C.club.nom ? C.club.nom + ' · ' : '') + S.login)),
        el('span', { class: 'xip ' + (SINC.error && SINC.error !== 'xarxa' ? 'vermell' : 'verd') }, SINC.error && SINC.error !== 'xarxa' ? T('Error') : T('Connectat'))),
      el('p', { class: 'ajuda petit', id: 'sinc-estat' }, textSinc()),
      el('p', { class: 'ajuda petit' }, T('El que fas aquí (convocatòries, partits, resultats, assistència) arriba sol al club. Sense cobertura es desa al mòbil i s\'envia quan n\'hi torna a haver.')),
      el('div', { class: 'botons' },
        caducada ? boto(T('Torna a entrar'), 'cadenat', tornaAEntrar) : boto(T('Sincronitza ara'), 'canvi', async () => { await sincronitza(); pintaSinc(); avis(SINC.error ? textError(SINC.error) : T('Sincronitzat.')); }, 'sec'),
        (potAvisos() || (potBustia() && v4())) && v2() ? boto(T('Avisa\'m de les respostes'), 'xiulet', async () => {
          try { await XC.subscriuUsuari(S, await subscripcio(S.url)); avis(T('Rebràs un avís quan una família respongui una convocatòria.')); } catch (e) { avis(textErrorAvisos(e)); }
        }, 'sec') : null),
      el('div', { class: 'botons' },
        boto(PIN.te() ? T('Treu el PIN') : T('Posa un PIN'), 'cadenat', PIN.te() ? PIN.treu : PIN.posa, 'sec petit'),
        boto(T('Canvia la contrasenya'), 'cadenat', canviaContrasenya, 'sec petit'),
        boto(T('Desvincula aquest mòbil'), 'tanca', surtClub, 'sec petit')));
    return;
  }
  posa(v, fam,
    el('div', { class: 'club-sessio' }, el('div', { class: 'cos' }, el('b', {}, S.nom || S.login), el('small', { class: 'gris' }, T(ROLS[S.rol] || S.rol) + ' · ' + S.login)),
      el('span', { class: 'xip ' + (SINC.error && SINC.error !== 'xarxa' ? 'vermell' : 'verd') }, SINC.error && SINC.error !== 'xarxa' ? T('Error') : T('Connectat'))),
    el('p', { class: 'ajuda petit', id: 'sinc-estat' }, textSinc()),
    el('div', { class: 'botons' },
      caducada ? boto(T('Torna a entrar'), 'cadenat', tornaAEntrar) : boto(T('Sincronitza ara'), 'canvi', async () => { await sincronitza(); pintaSinc(); avis(SINC.error ? textError(SINC.error) : T('Sincronitzat.')); }, 'sec'),
      S.rol === 'admin' ? boto(T('Usuaris'), 'plantilla', () => mostra('usuaris'), 'sec') : null),
    S.rol === 'admin' && SINC.versio && SINC.versio < 7 ? el('div', { class: 'avis-club' }, ic('info'), el('span', {}, SINC.versio === 6 ? T('Hi ha una versió nova del servidor del club amb millores de seguretat. Actualitza-la tan aviat com puguis.') : SINC.versio === 5 ? T('Hi ha una versió nova del servidor del club (marcador en directe i avisos a triar per les famílies).') : SINC.versio === 4 ? T('Hi ha una versió nova del servidor del club (recordatoris automàtics i resum del dilluns).') : SINC.versio < 2 ? T('Hi ha una versió nova del servidor del club (famílies, inscripcions, avisos i còpies automàtiques).')
      : SINC.versio < 3 ? T('Hi ha una versió nova del servidor del club (dades de la FCF i confirmacions de lectura).') : T('Hi ha una versió nova del servidor del club (autoritzacions signades, avisos a l\'app d\'Android i de Windows, campus i torneigs amb places).')), ' ',
      boto(T('Actualitza el servidor'), 'puja', actualitzaServidor, 'petit')) : null,
    S.rol !== 'admin' && SINC.versio && SINC.versio < 2 ? el('p', { class: 'ajuda petit' }, T('El servidor del club és d\'una versió anterior: l\'administrador l\'ha d\'actualitzar per tenir les novetats.')) : null,
    S.rol === 'admin' && v2() ? espaiServidor() : null,
    v2() ? el('div', { class: 'botons' },
      S.rol === 'admin' ? boto(T('Còpies de seguretat'), 'baixa', copiesServidor, 'sec petit') : null,
      S.rol === 'admin' ? boto(C.club.pont ? T('Pont contra bloquejos') + ' ✓' : T('Pont contra bloquejos'), 'escut', editaPont, 'sec petit') : null,
      (potAvisos() || (potBustia() && v4())) ? boto(S.rol === 'entrenador' ? T('Avisa\'m de les respostes') : T('Avisos del club'), 'xiulet', async () => {
        try { await XC.subscriuUsuari(S, await subscripcio(S.url)); avis(S.rol === 'entrenador' ? T('Rebràs un avís quan una família respongui una convocatòria.') : T('Rebràs el resum del dilluns i els avisos del club en aquest aparell.')); } catch (e) { avis(textErrorAvisos(e)); }
      }, 'sec petit') : null,
      esJunta() ? boto(T('Recordatoris automàtics'), 'calendari', editaRecordatoris, 'sec petit') : null) : null,
    el('div', { class: 'botons' },
      boto(T('Canvia la contrasenya'), 'cadenat', canviaContrasenya, 'sec petit'),
      boto(T('Surt del club'), 'tanca', surtClub, 'sec petit')),
    el('p', { class: 'ajuda petit privat' }, ic('cadenat'), T('Les dades viatgen i es guarden xifrades al servidor del club. Només les poden llegir els usuaris del club, i cada entrenador només les dels seus equips.')));
}

// ------------------------------------------------------------------ panell del club (junta) i historial
const nomAmbit = a => { if (a === 'club' || a === 'bib') return T('Club'); const t = C.equips.find(x => x.id === a.slice(2)); return t ? etiquetaEquip(t) : T('Equip esborrat'); };
const TIPUS_H = { cm: 'Comunicat', qd: 'Quadrant de camps', in: 'Camps', eqc: 'Equipacions', ju: 'Fitxa', fo: 'Foto', ev: 'Partit', qu: 'Quota', ex: 'Exercici', ss: 'Sessió', eq: 'Equip', club: 'Dades del club' };
const ACC_H = { nou: ['Nou', 'verd'], canvi: ['Canvi', 'taronja'], esborrat: ['Esborrat', 'vermell'] };
function textHist(h) {
  if (!h) return T('Canvi');
  const tipus = h.t === 'ev' && h.e === 'entreno' ? T('Entrenament') : T(TIPUS_H[h.t] || 'Canvi');
  const extra = h.t === 'ev' ? [h.n, h.d ? dataCurta(h.d) : ''].filter(Boolean).join(' · ') : h.n;
  return extra ? tipus + ': ' + extra : tipus;
}
const pendentDe = t => t.quotes.reduce((a, q) => a + t.jugadors.filter(j => !q.pagat[j.id]).length * q.import, 0);
let histFiltre = '', histLlista = [], histMes = false;
async function carregaHist(mes) {
  try {
    const abans = mes && histLlista.length ? histLlista[histLlista.length - 1].id : 0;
    const l = await XC.historial(S, abans);
    histLlista = mes ? histLlista.concat(l) : l; histMes = l.length === 100;
  } catch (e) { avis(textError(e)); }
  pintaHist();
}
function pintaHist() {
  const v = document.getElementById('club-hist');
  if (!v) return;
  const l = histLlista.filter(x => !histFiltre || x.ambit === histFiltre);
  posa(v, l.length ? el('div', { class: 'llista hist' }, l.map(x => el('div', { class: 'item' },
    el('div', { class: 'cos' }, el('b', {}, textHist(x.h)), el('small', { class: 'gris' }, [x.qui, nomAmbit(x.ambit), faTemps(x.quan)].join(' · '))),
    x.h && ACC_H[x.h.acc] ? el('span', { class: 'xip ' + ACC_H[x.h.acc][1] }, T(ACC_H[x.h.acc][0])) : null)))
    : el('p', { class: 'ajuda' }, T('Encara no hi ha canvis.')),
  histMes ? boto(T('Més'), 'avall', () => carregaHist(true), 'sec petit') : null);
}
// ------------------------------------------------------------------ fitxa del club
const CAMPS_CLUB = [['nif', 'NIF', 12], ['adreca', 'Adreça', 120], ['municipi', 'Municipi', 60], ['telefon', 'Telèfon', 20], ['correu', 'Correu', 80], ['web', 'Web', 80], ['fundat', 'Any de fundació', 4]];
const clubConfigurat = () => !!(S || C.club.nom || C.club.escut || C.equips.filter(t => !t.buit).length > 1);
async function canviaEscut() { const f = await triaFoto(true); if (f) { C.club.escut = f; desa(); pintaCap(); repintaClub(); } }
const repintaClub = () => { if (vista === 'ajustos') pintaAjustos(); else if (PAG_CLUB.includes(vista)) pintaClubG(); };
async function editaFitxaClub() {
  const nomI = el('input', { value: C.club.nom || '', maxlength: 50, placeholder: T('CE Exemple') });
  const inp = {};
  for (const [k, , max] of CAMPS_CLUB) inp[k] = el('input', { value: C.club[k] || '', maxlength: max, inputmode: k === 'telefon' ? 'tel' : k === 'fundat' ? 'numeric' : null, type: k === 'correu' ? 'email' : 'text' });
  const r = await dialeg(T('Fitxa del club'), el('div', {},
    el('div', { class: 'club-cap', style: 'align-items:center;margin-bottom:10px' }, el('div', { class: 'escut-gran' + (C.club.escut ? '' : ' buit') }, C.club.escut ? el('img', { src: C.club.escut, alt: '' }) : ic('escut')),
      C.club.escut ? el('button', { class: 'enllac', type: 'button', onclick: ev => { C.club.escut = null; desa(); pintaCap(); const e = ev.currentTarget; e.closest('.dialeg').querySelector('.escut-gran').replaceChildren(ic('escut')); e.remove(); } }, T('Treu l\'escut')) : null),
    campF(T('Nom del club'), nomI),
    el('div', { class: 'camps' }, campF('NIF', inp.nif), campF(T('Any de fundació'), inp.fundat)),
    el('div', { class: 'camps' }, campF(T('Adreça'), inp.adreca), campF(T('Municipi'), inp.municipi)),
    el('div', { class: 'camps' }, campF(T('Telèfon'), inp.telefon), campF(T('Correu'), inp.correu)),
    campF(T('Web'), inp.web)), [[T('Cancel·la'), false], [T('Escut'), 'escut', 'sec'], [T('Desa'), true]]);
  // el botó «Escut» del diàleg: es desa el que s'ha escrit i es tria la imatge
  const llegeix = () => { C.club.nom = nomI.value.trim(); for (const [k] of CAMPS_CLUB) { const v = inp[k].value.trim(); if (v) C.club[k] = k === 'nif' ? v.toUpperCase() : v; else delete C.club[k]; } };
  if (r === 'escut') { llegeix(); desa(); await canviaEscut(); editaFitxaClub(); return; }
  if (!r) return;
  llegeix(); desa(); pintaCap(); repintaClub();
}
function fitxaClub() {
  const pot = potGestionar();
  const reals = C.equips.filter(t => !t.buit);
  const dades = [C.club.nif ? 'NIF ' + C.club.nif : null, C.club.fundat ? T('Fundat el {a}', { a: C.club.fundat }) : null].filter(Boolean).join(' · ');
  const contacte = [C.club.telefon, C.club.correu, C.club.web].filter(Boolean);
  return el('div', { class: 'targeta fitxa-club' },
    el('div', { class: 'club-cap' },
      el('div', { class: 'escut-gran' + (C.club.escut ? '' : ' buit') + (pot ? ' clic' : ''), title: pot ? T('Escut') : null, onclick: pot ? canviaEscut : null }, C.club.escut ? el('img', { src: C.club.escut, alt: '' }) : ic('escut')),
      el('div', { class: 'cos' },
        el('h2', { style: 'margin:0' }, C.club.nom || T('El meu club')),
        S ? el('small', { class: 'gris' }, T(ROLS[S.rol] || '') + ' · ' + (S.nom || S.login)) : reals.length > 1 ? el('small', { class: 'gris' }, T('{n} equips', { n: reals.length })) : null,
        dades ? el('div', { class: 'petit gris' }, dades) : null,
        C.club.adreca ? el('div', { class: 'petit gris' }, C.club.adreca) : null,
        contacte.length ? el('div', { class: 'petit gris' }, contacte.join(' · ')) : null,
        C.club.fcf && C.club.fcf.codi ? el('div', { class: 'petit gris' }, T('Codi FCF {c}', { c: C.club.fcf.codi }) + (C.club.fcf.delegacio ? ' · ' + titol(C.club.fcf.delegacio) : '')) : null)),
    (C.club.directiva || []).length ? el('details', { class: 'directiva' }, el('summary', {}, T('Directiva ({n})', { n: C.club.directiva.length })),
      el('div', { class: 'llista' }, C.club.directiva.map(p => el('div', { class: 'item' }, el('span', { class: 'cos' }, p.nom), el('small', { class: 'gris' }, p.carrec))))) : null,
    pot ? el('div', { class: 'botons', style: 'margin-top:12px' }, boto(T('Edita la fitxa'), 'targeta', editaFitxaClub, 'sec petit'),
      boto(C.club.escut ? T('Canvia l\'escut') : T('Posa l\'escut'), 'camera', canviaEscut, 'sec petit'),
      boto(T('Avís de privacitat'), 'cadenat', () => privacitatClub(C.club, true), 'sec petit'),
      C.club.escut ? el('button', { class: 'enllac', type: 'button', onclick: () => { C.club.escut = null; desa(); pintaCap(); repintaClub(); } }, T('Treu l\'escut')) : null) : null);
}
function pintaInici(v) {
  const reals = C.equips.filter(t => !t.buit);
  const nj = reals.reduce((a, t) => a + t.jugadors.length, 0), pend = reals.reduce((a, t) => a + pendentDe(t), 0);
  const docsP = reals.reduce((a, t) => a + t.jugadors.filter(j => G.pendentsDocs(j, avui()).length).length, 0);
  const filtre = el('select', { class: 'petit', onchange: ev => { histFiltre = ev.target.value; pintaHist(); } }, el('option', { value: '' }, T('Tots els equips')),
    reals.map(t => el('option', { value: 'e:' + t.id, selected: histFiltre === 'e:' + t.id }, etiquetaEquip(t))));
  const pot = potGestionar();
  posa(v,
    el('header', { class: 'pag-cap inici-cap' },
      el('div', { class: 'escut-mig' + (C.club.escut ? '' : ' buit') + (pot ? ' clic' : ''), title: pot ? T('Escut') : null, onclick: pot ? canviaEscut : null }, C.club.escut ? el('img', { src: C.club.escut, alt: '' }) : ic('escut')),
      el('div', { class: 'pag-tit' }, el('p', { class: 'pag-context' }, T('Temporada {t}', { t: G.temporada(avui()) })),
        el('h1', {}, C.club.nom || T('El meu club')),
        S ? el('p', { class: 'pag-desc' }, T(ROLS[S.rol] || '') + ' · ' + (S.nom || S.login)) : null),
      S && v2() && pot ? el('div', { class: 'pag-accions' }, boto(T('Comunicat al club'), 'xiulet', editaComunicat, 'sec')) : null),
    reals.length < 2 && pot ? el('div', { class: 'targeta comenca-fcf' }, el('div', { class: 'cos' }, el('h3', {}, T('Comença amb les dades de la FCF')),
      el('p', { class: 'ajuda' }, T('Crea tots els equips del club amb els jugadors, el cos tècnic, la directiva, les equipacions i els horaris que publica la FCF.'))),
      el('div', { class: 'botons' }, boto(T('Equip nou'), 'mes', equipNou, 'sec'), boto(T('Importa el club'), 'baixa', importaClubFcf))) : null,
    reals.length ? el('div', { class: 'xifres xifres-inici' },
      xifra(T('Equips'), String(reals.length), '', () => mostra('equips')),
      xifra(T('Jugadors'), String(nj), '', () => mostra('equips')),
      potTresoreria() ? xifra(T('Quotes pendents'), eur(pend), pend ? 'pendent' : '', () => anarClub('treso', 'cobra')) : null,
      xifra(T('Documents pendents'), String(docsP), docsP ? 'pendent' : '', () => anarClub('docs', 'jugadors'))) : null,
    blocJornada(reals),
    el('div', { class: 'inici-cols' },
      reals.length ? el('section', { class: 'bloc' }, targetaPendents()) : null,
      el('section', { class: 'bloc' },
        el('div', { class: 'targeta' },
          el('div', { class: 'bloc-cap' }, el('h2', {}, T('Darrers canvis')), S && reals.length > 1 ? filtre : null),
          S ? el('div', { id: 'club-hist' }, el('p', { class: 'ajuda' }, T('Carregant...'))) : el('p', { class: 'ajuda' }, T('Amb el club sincronitzat (Ajustos), cada entrenador porta el seu equip i aquí surten els darrers canvis de tothom.'))))));
  if (S) carregaHist(false);
}
// resultats de la jornada (els darrers 7 dies i el que es juga ara) de tots els equips: els posen els entrenadors i arriben sols
function blocJornada(reals) {
  const hui = avui(), des = G.sumaDies(hui, -7);
  const l = [];
  for (const t of reals.filter(x => !x.buit)) for (const e of t.events) {
    if (e.tipus !== 'partit' || e.data < des || e.data > hui) continue;
    const p = e.partit, viu = p && p.comencat && !p.acabat;
    const m = p && (p.acabat || viu) ? FB.marcador(p) : e.fcfGols || null;
    l.push({ t, e, viu, m });
  }
  if (!l.length) return null;
  l.sort((a, b) => (b.viu - a.viu) || (dt(b.e) - dt(a.e)));
  const fila = ({ t, e, viu, m }) => {
    const [n, r] = m || [], k = m ? (n > r ? 'verd' : n < r ? 'vermell' : '') : 'groc';
    return el('div', { class: 'item clic jornada-fila', onclick: () => { canviaEquip(t.id); mostra(viu ? 'partit' : 'calendari'); } },
      el('div', { class: 'cos' }, el('b', {}, etiquetaEquip(t)), el('small', { class: 'gris' }, (e.casa === false ? '@ ' : '') + (e.rival || T('Rival')) + ' · ' + diaCurt(e))),
      viu ? el('span', { class: 'xip vermell viu' }, T('En directe')) : null,
      el('span', { class: 'xip ' + k }, m ? n + ' – ' + r : T('Sense resultat')));
  };
  const senseRes = l.filter(x => !x.m).length;
  return el('section', { class: 'bloc jornada' },
    el('div', { class: 'targeta' },
      el('div', { class: 'bloc-cap' }, el('h2', {}, T('Resultats de la jornada')), senseRes ? el('span', { class: 'xip groc' }, T('{n} sense resultat', { n: senseRes })) : null),
      el('div', { class: 'llista' }, l.map(fila)),
      el('p', { class: 'ajuda petit' }, T('Els resultats els posen els entrenadors des de la seva app i arriben sols.'))));
}
function pintaEquips(v) {
  const hui = avui(), des = G.sumaDies(hui, -60), gest = potGestionar();
  const reals = C.equips.filter(t => !t.buit || C.equips.length === 1).sort((a, b) => (a.o || 0) - (b.o || 0));
  const fila = t => {
    const entrenos = t.events.filter(e => e.tipus === 'entreno' && e.data >= des && e.data <= hui && Object.keys(e.assistencia || {}).length);
    let si = 0, tot = 0;
    for (const e of entrenos) for (const x of Object.values(e.assistencia)) { tot++; if (x === 'si') si++; }
    const docs = t.jugadors.map(j => G.pendentsDocs(j, hui));
    return { t, jug: t.jugadors.length, assist: tot ? Math.round(100 * si / tot) : null, pend: pendentDe(t), vermells: docs.filter(l => l.some(p => p.nivell === 'vermell')).length,
      pendents: docs.filter(l => l.length).length, tecnics: t.equip.tecnics || [], fam: t.jugadors.filter(j => j.familia).length, baixes: t.jugadors.filter(j => deBaixa(j)).length,
      senseTec: !(t.equip.tecnics || []).length && !(USUARIS || []).some(u => u.rol === 'entrenador' && (u.ambits || []).includes(t.id)), prox: proximDe(t),
      sanc: (() => { const pr = propersPartits(t)[0]; if (!pr) return 0; const A = amonEquip(t); return t.jugadors.filter(j => sancionat(j, pr.data, t, A)).length; })() };
  };
  const F = reals.filter(t => !t.buit).map(fila);
  const sum = k => F.reduce((a, f) => a + (f[k] || 0), 0);
  const fitxerEq = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: ev => { const f = ev.target.files[0]; ev.target.value = ''; if (f) importaEquips(f); } });
  const ics = el('label', { class: 'menu-fitxer', role: 'menuitem' }, ic('calendari'), el('span', {}, T('Calendaris .ics')),
    el('input', { type: 'file', accept: '.ics,text/calendar', multiple: true, hidden: true, onchange: ev => { const l = [...ev.target.files]; ev.target.value = ''; if (l.length) importaIcsClub(l); } }));
  const xip = (txt, cls, titol) => el('span', { class: 'xip ' + (cls || ''), title: titol || null }, txt);
  posa(v,
    capPagina({ context: T('Club'), titol: T('Equips'), desc: T('Tots els equips del club, amb l\'assistència, els documents i les quotes de cadascun. Toca un equip per obrir-ne la plantilla.'),
      accions: gest ? [boto(T('De la FCF'), 'baixa', importaClubFcf, 'sec'), boto(T('Actes'), 'baixa', actesFcf, 'sec'), boto(T('Equip nou'), 'mes', equipNou)] : null,
      mes: [gest && reals.length > 1 ? ics : null, gest ? [T('Enganxa la llista d\'equips'), 'plantilla', enganxaEquips] : null,
        gest ? el('label', { class: 'menu-fitxer', role: 'menuitem' }, ic('puja'), el('span', {}, T('Importa un equip')), fitxerEq) : null,
        C.equips.length > 1 ? [T('Calendari del club'), 'calendari', () => exportaCalendari(true)] : null,
        gest && S && v2() ? [T('Enllaços de famílies'), 'cadenat', enllacosClub] : null,
        gest ? [T('Informe per a subvencions'), 'baixa', informeSubvencions] : null,
        gest ? [T('Passa a la temporada nova'), 'canvi', passaTemporada] : null] }),
    F.length ? el('div', { class: 'xifres' },
      xifra(T('Equips'), String(F.length)),
      xifra(T('Jugadors'), String(sum('jug'))),
      xifra(T('Documents pendents'), String(sum('pendents')), sum('pendents') ? 'pendent' : '', () => anarClub('docs', 'jugadors')),
      S ? xifra(T('Famílies amb enllaç'), sum('jug') ? Math.round(100 * sum('fam') / sum('jug')) + '%' : '—') : null,
      xifra(T('De baixa'), String(sum('baixes')))) : null,
    !reals.length ? el('div', { class: 'buit' }, ic('equips'), T('Encara no hi ha cap equip.')) : null,
    el('div', { class: 'llista equips-club' }, reals.map(t => {
      const f = t.buit ? null : fila(t);
      return el('div', { class: 'item clic equip-fila' + (t === D ? ' actiu' : ''), onclick: () => { canviaEquip(t.id); mostra('plantilla'); } },
        el('div', { class: 'cos' }, el('b', {}, etiquetaEquip(t)),
          el('small', {}, [f && f.tecnics.length ? f.tecnics[0].nom : null, T('Futbol {n}', { n: t.equip.alCamp }), T('{n} jugadors', { n: t.jugadors.length }),
            f && f.prox ? (f.prox.tipus === 'partit' ? T('Proper partit') : T('Entrenament')) + ': ' + diaCurt(f.prox) : null].filter(Boolean).join(' · '))),
        f ? el('div', { class: 'equip-xips' },
          gest && S && f.senseTec ? xip(T('Sense entrenador'), 'vermell') : null,
          f.assist !== null ? xip(T('Entrenos {p}%', { p: f.assist }), f.assist < 70 ? 'vermell' : '', T('Assistència als entrenaments dels darrers 60 dies')) : null,
          f.pendents ? xip(T('Docs {n}', { n: f.pendents }), f.vermells ? 'vermell' : 'groc', T('Jugadors amb algun document pendent')) : null,
          potTresoreria() && f.pend ? xip(eur(f.pend), 'taronja', T('Pendent')) : null,
          f.sanc ? xip(T('Sancionats {n}', { n: f.sanc }), 'vermell', T('No poden jugar el proper partit')) : null,
          (cl => (cl ? xip(T('{p} de {n}', { p: ordinal(cl.f.pos), n: cl.n }), 'taronja', T('Classificació')) : null))(posicioDe(t))) : null,
        S ? null : el('button', { class: 'boto-ic', type: 'button', 'aria-label': T('Envia l\'equip'), title: T('Envia l\'equip'), onclick: ev => { ev.stopPropagation(); enviaEquip(t); } }, ic('comparteix')),
        C.equips.length > 1 && gest ? el('button', { class: 'boto-ic', type: 'button', 'aria-label': T('Esborra'), title: T('Esborra'), onclick: async ev => {
          ev.stopPropagation();
          if (!await confirma(T('Esborra {n}', { n: etiquetaEquip(t) }), T('S\'esborraran els jugadors, el calendari i les quotes d\'aquest equip. No es pot desfer.'), T('Esborra'), true)) return;
          t.jugadors.forEach(jg => FOTOS.posa(jg.id, null));
          C.equips = C.equips.filter(x => x !== t); if (t === D) activa(C.equips[0].id); desa(); mostra('equips');
        } }, ic('paperera')) : null);
    })),
    S ? null : el('p', { class: 'ajuda petit privat' }, ic('cadenat'), T('«Envia l\'equip» fa un fitxer amb els noms, els telèfons de les famílies i les fotos: envia\'l només a l\'entrenador de l\'equip.')));
}

// ------------------------------------------------------------------ usuaris (administradors)
// 2.18: 12 lletres i xifres a l'atzar (unes 59 bits); abans eren dues paraules d'una llista de 16 i un número, massa fàcil de provar
const LLETRES_PW = 'abcdefghjkmnpqrstuvwxyz23456789';
const contrasenyaNova = () => { const r = crypto.getRandomValues(new Uint32Array(12)); const c = [...r].map(x => LLETRES_PW[x % LLETRES_PW.length]).join(''); return c.slice(0, 4) + '-' + c.slice(4, 8) + '-' + c.slice(8); };
let USUARIS = null;
async function pintaUsuaris() {
  const v = $('#v-usuaris');
  if (!S || S.rol !== 'admin') { posa(v, el('div', { class: 'buit' }, ic('cadenat'), T('Només els administradors del club gestionen els usuaris.'))); return; }
  const cap = acc => capPagina({ context: T('Ajustos'), titol: T('Usuaris del club'), desc: T('La junta veu i canvia tots els equips; cada entrenador, només els seus. Les contrasenyes no es poden veure: si algú l\'oblida, posa-li una de nova.'), accions: acc });
  posa(v, cap(), el('p', { class: 'ajuda' }, T('Carregant...')));
  try { USUARIS = await XC.usuaris(S); } catch (e) { posa(v, cap(), el('p', { class: 'ajuda sinc-error' }, textError(e))); return; }
  const equipsDe = u => (u.rol === 'entrenador' ? (u.ambits.map(id => { const t = C.equips.find(x => x.id === id); return t ? etiquetaEquip(t) : null; }).filter(Boolean).join(', ') || T('Cap equip')) : T('Tots els equips'));
  posa(v,
    cap([boto(T('Ajustos'), 'desfes', () => mostra('ajustos'), 'sec'), boto(T('Usuari nou'), 'mes', () => editaUsuari(null))]),
    el('div', { class: 'llista usuaris' }, USUARIS.map(u => el('div', { class: 'item clic' + (u.actiu ? '' : ' apagat'), onclick: () => editaUsuari(u) },
      el('div', { class: 'cos' }, el('b', {}, u.nom || u.login), el('small', { class: 'gris' }, [u.login, equipsDe(u), u.darrer ? T('entrada: {t}', { t: faTemps(u.darrer) }) : T('encara no ha entrat')].join(' · '))),
      el('span', { class: 'xip ' + (!u.actiu ? 'vermell' : u.rol === 'entrenador' ? 'verd' : 'taronja') }, u.actiu ? T(ROLS[u.rol]) : T('Desactivat'))))),
    blocPrivats());
}
// 2.14: què arriba als mòbils dels entrenadors
function blocPrivats() {
  const ch = el('input', { type: 'checkbox', checked: !C.club.ocultaContacte, onchange: () => {
    C.club.ocultaContacte = !ch.checked;    // (false i no esborrat: el registre del club no esborra camps als altres aparells)
    desa(); avis(ch.checked ? T('Els entrenadors veuran el contacte i la salut dels seus jugadors.') : T('El contacte i la salut s\'esborraran dels mòbils dels entrenadors en la propera sincronització.'));
  } });
  return el('div', { class: 'bloc-privats' }, el('h2', {}, T('Què veuen els entrenadors')),
    el('div', { class: 'targeta' },
      el('p', { class: 'ajuda' }, ic('cadenat'), T('Els entrenadors veuen el nom, el dorsal, la data de naixement i la llicència dels seus jugadors. El correu, el sexe, el municipi, les talles, els IBAN i els mandats van xifrats amb una clau que només té la junta: no arriben mai als seus mòbils.')),
      el('div', { class: 'botons' }, enllacGuia('entrenador'), enllacGuia('junta')),
      el('label', { class: 'check-fila' }, ch, el('span', { class: 'cos' }, el('b', {}, T('Contacte de la família i salut')),
        el('small', { class: 'gris' }, T('El nom i el telèfon del pare, mare o tutor i les al·lèrgies o medicació: útils en una urgència al camp. Si ho treus, només ho veurà la junta.'))))));
}
async function editaUsuari(u) {
  const nou = !u;
  u = u || { login: '', nom: '', rol: 'entrenador', ambits: D && !D.buit ? [D.id] : [], actiu: true };
  const nomI = el('input', { value: u.nom, maxlength: 60, placeholder: T('Nom i cognom') });
  const login = el('input', { value: u.login, maxlength: 40, autocapitalize: 'none', placeholder: T('p. ex. joan.alevi') });
  const rol = el('select', {}, Object.keys(ROLS).map(k => el('option', { value: k, selected: u.rol === k }, T(ROLS[k]))));
  const reals = C.equips.filter(t => !t.buit);
  const caixa = el('div', { class: 'llista triar equips-usuari' }, reals.map(t => el('label', { class: 'item check-fila' },
    el('input', { type: 'checkbox', value: t.id, checked: u.ambits.includes(t.id) }), el('span', { class: 'cos' }, etiquetaEquip(t)))));
  const blocEq = el('div', {}, el('div', { class: 'etiq' }, T('Equips que porta')), caixa);
  const ajudaRol = el('p', { class: 'ajuda petit' });
  const posaRol = () => { blocEq.hidden = rol.value !== 'entrenador'; ajudaRol.textContent = rol.value === 'admin' ? T('Tot, i a més crea usuaris i canvia contrasenyes.') : rol.value === 'junta' ? T('Veu i canvia tots els equips: fitxes, quotes, calendaris...') : T('Només els equips marcats: jugadors, fotos, partits i estadístiques.'); };
  rol.onchange = posaRol; posaRol();
  const pw = el('input', { value: nou ? contrasenyaNova() : '', autocomplete: 'off', spellcheck: 'false' });
  const actiu = el('input', { type: 'checkbox', checked: u.actiu !== false });
  const cos = el('div', {},
    el('div', { class: 'camps' }, campF(T('Nom'), nomI), campF(T('Usuari'), login)),
    campF(T('Rol'), rol), ajudaRol, blocEq,
    nou ? campF(T('Contrasenya'), pw, T('Dona-la a la persona a part (en persona o per telèfon). Ella la pot canviar després.')) : null,
    !nou && u.id !== S.id ? el('label', { class: 'check-fila' }, actiu, el('span', { class: 'cos' }, el('b', {}, T('Actiu')), el('small', { class: 'gris' }, T('Desactivat no pot entrar (p. ex. un entrenador que ha plegat).')))) : null);
  const botons = [[T('Cancel·la'), false]];
  if (!nou) botons.push([T('Contrasenya nova'), 'pw', 'sec']);
  if (!nou && u.rol === 'entrenador') botons.push([T('QR per a l\'app'), 'qr', 'sec']);
  if (!nou && u.id !== S.id) botons.push([T('Esborra'), 'esborra', 'perill']);
  botons.push([T('Desa'), true]);
  const r = await dialeg(nou ? T('Usuari nou') : (u.nom || u.login), cos, botons);
  if (!r) return;
  if (r === 'qr') { await mostraInvitacio({ ...u }); return; }
  try {
    if (r === 'esborra') {
      if (!await confirma(T('Esborra l\'usuari'), T('{n} ja no podrà entrar al club. Les dades que ha posat es queden.', { n: u.nom || u.login }), T('Esborra'), true)) return;
      await XC.esborraUsuari(S, u.id); avis(T('Usuari esborrat.')); pintaUsuaris(); await proposaClausNoves(u.nom || u.login); return;
    }
    const x = { id: u.id, login: login.value.trim().toLowerCase(), nom: nomI.value.trim(), rol: rol.value, ambits: [...caixa.querySelectorAll('input:checked')].map(i => i.value), actiu: actiu.checked };
    if (!/^[a-z0-9._-]{2,40}$/.test(x.login)) { avis(T('L\'usuari només pot tenir lletres sense accents, números, punts i guions.')); return; }
    if (r === 'pw') {
      const nova = contrasenyaNova();
      if (!await confirma(T('Contrasenya nova'), T('{n} tindrà la contrasenya «{p}» i se li tancarà la sessió als seus aparells.', { n: x.nom || x.login, p: nova }), T('Canvia-la'))) return;
      x.contrasenya = nova;
    } else if (nou) {
      if (pw.value.length < 8) { avis(T('La contrasenya ha de tenir almenys 8 caràcters.')); return; }
      x.contrasenya = pw.value;
    }
    if (x.rol === 'entrenador' && !x.ambits.length) { avis(T('Marca almenys un equip.')); return; }
    const pr = progres(T('Desant'));
    try { await SINC.motor.sincronitza(); await XC.desaUsuari(S, x); } finally { pr.tanca(); }
    if (x.contrasenya) await mostraInvitacio(x);
    else avis(T('Desat.'));
    pintaUsuaris();
    // ha perdut accés (desactivat, ja no és de la junta o li han tret equips): claus noves
    const perd = !nou && ((u.actiu !== false && !x.actiu) || (u.rol !== 'entrenador' && x.rol === 'entrenador') || (u.ambits || []).some(a => !x.ambits.includes(a) && x.rol === 'entrenador'));
    if (perd) await proposaClausNoves(x.nom || x.login);
  } catch (e) { avis(textError(e)); }
}
// 2.18: claus noves per a tot el club (qui ja no hi és pot tenir les d'abans guardades al seu aparell)
async function proposaClausNoves(nom) {
  if (!S || S.rol !== 'admin') return;
  if (!await confirma(T('Claus noves'), T('{n} ja no té accés al servidor. Si algun aparell seu encara té les claus del club, podria llegir les dades que es posin a partir d\'ara. Vols fer claus noves i tornar a xifrar les dades? Els altres usuaris i les famílies no han de fer res.', { n: nom }), T('Fes claus noves'))) return;
  const pr = progres(T('Fent claus noves'));
  try {
    await SINC.motor.sincronitza();
    await XC.rotaClaus(S);
    desaS();
    pr.diu(T('Tornant a xifrar les dades...'));
    await SINC.motor.sincronitza();
    desaS();
    avis(T('Claus noves fetes.'));
  } catch (e) { avis(textError(e)); } finally { pr.tanca(); }
}
async function mostraInvitacio(x) {
  if (x.rol === 'entrenador') { await invitacioEntrenador(x); return; }
  const text = T('Xoriguer Futbol · {c}\nEntra a l\'app → Ajustos → Entra al club:\n{l}\nUsuari: {u}\n(La contrasenya te la dono a part.)', { c: C.club.nom || T('Club'), l: enllacInvitacio(x.login), u: x.login });
  await dialeg(T('Invitació'), el('div', {},
    el('p', { class: 'ajuda' }, T('Envia aquest missatge a {n}. La contrasenya, millor a part:', { n: x.nom || x.login })),
    el('pre', { class: 'invitacio' }, text),
    el('p', { class: 'ajuda' }, T('Contrasenya:'), ' ', el('b', { class: 'trenca' }, x.contrasenya)),
    boto(T('Comparteix el missatge'), 'comparteix', () => comparteix(T('Invitació al club'), text), 'sec')), [[T('Fet'), true]]);
}

// ================================================================== AJUSTOS
// valors habituals per categoria (es poden canviar a cada equip)
function perDefecte(cat) {
  const c = (cat || '').toLowerCase();
  const set = /debutant|prebenjam|benjam|alev|f-?7|futbol 7/.test(c);
  const m = /debutant|prebenjam/.test(c) ? 20 : /benjam/.test(c) ? 25 : /alev/.test(c) ? 30 : /infantil/.test(c) ? 35 : /cadet|veteran/.test(c) ? 40 : set ? 30 : 45;
  return { alCamp: /debutant/.test(c) ? 5 : set ? 7 : 11, parts: 2, minutsPart: m };
}
// «Segona Divisió Aleví S12»: majúscula a cada paraula llevat de les petites; S12, F-7 i C.D. tal qual
const titol = t => t.toLowerCase().split(/\s+/).map((w, i) => (/\d|\./.test(w) ? w.toUpperCase() : i && /^(de|del|la|i|el)$/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
// «Segona Divisió Aleví S12» -> «Aleví S12» (la divisió no cal per saber de quin equip es tracta; «Tercera Catalana» es queda)
const curt = t => t.replace(/\b(primera|segona|tercera|quarta) divisió\s*/i, '').trim() || t;
// text copiat de la pàgina del club a fcf.cat (nom de l'equip i categoria, una línia cadascun) o una categoria per línia
function llegeixEquips(text) {
  const lin = text.split(/\r?\n/).map(x => x.trim()).filter(Boolean)
    .filter(x => !/^(nom de l'equip|categoria|equips del club|\(\d+\)|⚽.*)$/i.test(x));
  const ambLletra = /^(.*?)\s*["«“']([A-Z])["»”']\s*$/;
  const res = [];
  let club = '';
  if (lin.some(x => ambLletra.test(x))) {
    for (let i = 0; i < lin.length - 1; i++) {
      const m = lin[i].match(ambLletra);
      if (!m || ambLletra.test(lin[i + 1])) continue;
      club = club || titol(m[1]);
      res.push({ categoria: curt(titol(lin[i + 1])) + ' ' + m[2] });
      i++;
    }
  } else for (const x of lin) res.push({ categoria: x.length > 3 && x === x.toUpperCase() ? curt(titol(x)) : x });
  return { club, equips: res };
}
async function equipNou() {
  const cat = el('input', { maxlength: 50, placeholder: T('Aleví A, Infantil B...'), list: 'categories' });
  const nomI = el('input', { maxlength: 40, value: C.club.nom || '', placeholder: T('El meu equip') });
  const llista = el('datalist', { id: 'categories' }, ['Debutant', 'Prebenjamí', 'Benjamí', 'Aleví', 'Infantil', 'Cadet', 'Juvenil', 'Amateur', 'Veterans', 'Femení'].map(x => el('option', { value: x })));
  const ok = await dialeg(T('Equip nou'), el('div', {}, llista, el('div', { class: 'camp' }, el('label', {}, T('Categoria')), cat),
    el('div', { class: 'camp' }, el('label', {}, T('Nom de l\'equip')), nomI),
    el('p', { class: 'ajuda petit' }, T('La modalitat i els minuts es posen sols segons la categoria; els pots canviar a Ajustos.'))), [[T('Cancel·la'), false], [T('Crea\'l'), true]]);
  if (!ok) return;
  if (!cat.value.trim() && !nomI.value.trim()) { avis(T('Posa-li una categoria o un nom.')); return; }
  const t = equipBuit({ categoria: cat.value.trim(), nom: nomI.value.trim(), ...perDefecte(cat.value) });
  t.o = ordreNou(); C.equips.push(t); activa(t.id); desa(); mostra('equips'); avis(T('Equip: {e}', { e: etiquetaEquip() }));
}
async function enganxaEquips() {
  const t = el('textarea', { rows: 9, placeholder: T('Copia la llista d\'equips de la pàgina del club a fcf.cat i enganxa-la aquí. També pots posar una categoria per línia.') });
  const ok = await dialeg(T('Afegeix els equips del club'), el('div', {}, t), [[T('Cancel·la'), false], [T('Afegeix'), true]]);
  if (!ok) return;
  const { club, equips } = llegeixEquips(t.value);
  if (!equips.length) { avis(T('No he trobat cap equip al text.')); return; }
  if (club && !C.club.nom) C.club.nom = club;
  // si només hi ha l'equip buit del principi, es fa servir per al primer
  const buitInicial = C.equips.length === 1 && !D.jugadors.length && !D.events.length && !D.equip.categoria;
  let n = 0;
  for (const q of equips) {
    if (C.equips.some(x => x.equip.categoria.toLowerCase() === q.categoria.toLowerCase())) continue;
    const nou = equipBuit({ categoria: q.categoria, nom: C.club.nom || '', ...perDefecte(q.categoria) });
    if (buitInicial && n === 0) { Object.assign(D.equip, nou.equip); delete D.buit; } else { nou.o = ordreNou(); C.equips.push(nou); }
    n++;
  }
  desa(); mostra('equips'); avis(T('{n} equips afegits.', { n }));
}
// un equip en un fitxer per passar-lo a l'entrenador (amb la biblioteca d'exercicis del club)
async function enviaEquip(t) {
  const dades = { app: 'xoriguer-futbol', tipus: 'equip', versio: VERSIO, data: new Date().toISOString(), club: C.club, equips: [t], actiu: t.id, exercicis: C.exercicis, sessions: C.sessions };
  if (!await baixaCopia(dades, ('xoriguer-futbol-' + etiquetaEquip(t)).replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase() + '.json', T('Fitxer per a l\'entrenador'))) return;
  avis(T('Fitxer desat. Envia\'l a l\'entrenador de l\'equip i digues-li la contrasenya a part.'));
}
async function importaEquips(fitxer) {
  try {
    const j = await llegeixCopia(fitxer);
    if (!j) return;
    const c = aClub(j.dades || j);
    if (!c) throw new Error('format');
    const nous = c.equips.map(t => ({ ...t, id: nouId(), directe: null }));
    if (!await confirma(T('Importa'), T('S\'afegiran {n} equips: {l}.', { n: nous.length, l: nous.map(t => etiquetaEquip(t)).join(', ') }), T('Importa'))) return;
    const buitInicial = C.equips.length === 1 && !D.jugadors.length && !D.events.length && !D.equip.categoria;
    if (buitInicial) C.equips = [];
    for (const t of nous) { t.o = ordreNou(); delete t.buit; C.equips.push(t); }
    if (!C.club.nom && c.club.nom) C.club.nom = c.club.nom;
    if (!C.club.escut && c.club.escut) C.club.escut = c.club.escut;
    for (const k of ['exercicis', 'sessions']) for (const x of c[k] || []) if (!C[k].some(y => y.id === x.id)) C[k].push(x);
    for (const t of nous) for (const jg of t.jugadors) if (jg.foto) FOTOS.posa(jg.id, jg.foto);
    activa(nous[0].id); desa(); mostra('equips'); avis(T('{n} equips afegits.', { n: nous.length }));
  } catch (err) { avis(T('Aquest fitxer no és una còpia de Xoriguer Futbol.')); }
}
function pintaAjustos() {
  const c = (etiq, inp, ajuda) => el('div', { class: 'camp' }, el('label', {}, etiq), inp, ajuda ? el('small', { class: 'gris' }, ajuda) : null);
  const canvia = (k, num) => ev => { D.equip[k] = num ? +ev.target.value : ev.target.value.trim(); desa(); pintaCap(); };
  const alCamp = el('select', { onchange: canvia('alCamp', true) }, [5, 7, 8, 9, 11].map(n => el('option', { value: n, selected: D.equip.alCamp === n }, T('Futbol {n}', { n }))));
  const parts = el('select', { onchange: canvia('parts', true) }, [[2, T('2 parts')], [4, T('4 quarts')]].map(([n, t]) => el('option', { value: n, selected: D.equip.parts === n }, t)));
  const min = el('input', { type: 'number', min: 5, max: 60, value: D.equip.minutsPart, inputmode: 'numeric', onchange: canvia('minutsPart', true) });
  posa($('#ajustos-cap'), capPagina({ titol: T('Ajustos'), desc: T('La fitxa del club, l\'equip triat, el club sincronitzat i les còpies de seguretat.') }));
  posa($('#ajustos-club'), fitxaClub());
  pintaClubSinc();
  pintaQuant();
  // 2.15: amb el club sincronitzat, la còpia d'aquest aparell només es baixa (les del club les fa el servidor)
  // i «Esborra-ho tot» no té sentit (per deixar l'aparell buit, «Surt del club»)
  const cop = $('#desa-copia') && $('#desa-copia').closest('.targeta');
  if (cop) {
    const ajc = cop.querySelector('.ajuda'), rec = $('#obre-copia') && $('#obre-copia').closest('label');
    if (!ajc.dataset.orig) ajc.dataset.orig = ajc.textContent;
    ajc.textContent = S ? T('Baixa un fitxer amb tot el que hi ha en aquest aparell. Les còpies de tot el club les fa el servidor sol, cada dia.') : ajc.dataset.orig;
    if (rec) rec.hidden = !!S;
  }
  document.querySelectorAll('.zona-perill, .perill-titol').forEach(x => { x.hidden = !!S; });
  // equip triat
  posa($('#ajustos-titol'), T('Equip'), C.equips.length > 1 ? ': ' + etiquetaEquip() : '');
  posa($('#ajustos-equip'),
    el('div', { class: 'camps' },
      c(T('Nom de l\'equip'), el('input', { value: D.equip.nom, placeholder: C.club.nom || T('El meu equip'), maxlength: 40, onchange: canvia('nom') })),
      c(T('Categoria'), el('input', { value: D.equip.categoria, placeholder: T('Aleví A, Infantil...'), maxlength: 50, onchange: canvia('categoria') }))),
    el('div', { class: 'camps' }, c(T('Modalitat'), alCamp), c(T('Parts'), parts), c(T('Minuts per part'), min)),
    el('label', { class: 'check-fila rota-pos' }, el('input', { type: 'checkbox', checked: !!D.equip.rotaPos, onchange: ev => { D.equip.rotaPos = ev.target.checked; desa(); } }),
      el('span', { class: 'cos' }, el('b', {}, T('Rota les posicions')), el('small', { class: 'gris' }, T('Al camp i al pla, cadascú juga on menys ha jugat aquesta temporada: defensa, mig o davant.')))),
    S && v2() ? c(T('Convocatòria automàtica'), el('select', { onchange: ev => { D.equip.convAuto = +ev.target.value || 0; if (!D.equip.convAuto) delete D.equip.convAuto; desa(); if (D.equip.convAuto && !v5()) calServidor(); } },
      [0, 2, 3, 4, 5].map(n => el('option', { value: n, selected: (+D.equip.convAuto || 0) === n }, n ? T('{n} dies abans del partit, a les 18 h', { n }) : T('No: l\'envio jo'))))) : null,
    S && v2() ? el('p', { class: 'ajuda petit' }, T('El servidor del club envia sol la convocatòria a les famílies dels convocats (si no l\'has enviat abans).')) : null,
    fitxaFcfEquip());
}
$('#equip-actiu').onclick = triaEquip;
// 2.15: les còpies (i l'equip que es passa a un entrenador) van xifrades amb una contrasenya: hi ha telèfons,
// IBAN, dades de salut... Si el fitxer es perd o s'envia on no toca, sense la contrasenya no es pot llegir.
const ITER_COPIA = 310000;
const bytesB64 = b => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); };
const b64Bytes = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
async function clauCopia(pw, sal, iter) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: iter }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function xifraCopia(text, pw) {
  const sal = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const d = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await clauCopia(pw, sal, ITER_COPIA), new TextEncoder().encode(text)));
  return { alg: 'PBKDF2-SHA256/AES-GCM', iter: ITER_COPIA, sal: bytesB64(sal), iv: bytesB64(iv), d: bytesB64(d) };
}
async function desxifraCopia(x, pw) {
  const k = await clauCopia(pw, b64Bytes(x.sal), +x.iter || ITER_COPIA);
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64Bytes(x.iv) }, k, b64Bytes(x.d)));
}
// demana la contrasenya i baixa el fitxer xifrat. Torna false si es cancel·la
async function baixaCopia(obj, nom, titol) {
  const pw = el('input', { type: 'password', autocomplete: 'new-password' }), pw2 = el('input', { type: 'password', autocomplete: 'new-password' });
  for (;;) {
    if (!await dialeg(titol || T('Desa una còpia'), el('div', {},
      el('p', { class: 'ajuda' }, T('El fitxer té dades personals dels jugadors i de les famílies, i anirà xifrat. Sense la contrasenya no el podrà obrir ningú (tampoc nosaltres): no la perdis.')),
      el('div', { class: 'camps' }, campF(T('Contrasenya del fitxer'), pw, T('Mínim 8 caràcters.')), campF(T('Repeteix-la'), pw2))), [[T('Cancel·la'), false], [T('Desa'), true]])) return false;
    if (pw.value.length < 8) avis(T('La contrasenya ha de tenir almenys 8 caràcters.'));
    else if (pw.value !== pw2.value) avis(T('Les dues contrasenyes no coincideixen.'));
    else break;
  }
  const cap = {}; for (const k of ['app', 'tipus', 'versio', 'data', 'temporada']) if (k in obj) cap[k] = obj[k];   // a la vista, només la capçalera
  baixa(JSON.stringify({ ...cap, xifrat: await xifraCopia(JSON.stringify(obj), pw.value) }), nom, 'application/json');
  return true;
}
// llegeix una còpia (xifrada o de les d'abans de la 2.15). Torna l'objecte, o null si es cancel·la
async function llegeixCopia(f) {
  const j = JSON.parse(await f.text());
  if (!j || !j.xifrat) return j;
  const pw = el('input', { type: 'password', autocomplete: 'current-password' });
  for (;;) {
    pw.value = '';
    if (!await dialeg(T('Fitxer xifrat'), el('div', {}, el('p', { class: 'ajuda' }, T('Escriu la contrasenya que es va posar en desar-lo.')), campF(T('Contrasenya del fitxer'), pw)), [[T('Cancel·la'), false], [T('Obre'), true]])) return null;
    try { return JSON.parse(await desxifraCopia(j.xifrat, pw.value)); } catch (e) { avis(T('Contrasenya incorrecta.')); }
  }
}
$('#desa-copia').onclick = () => baixaCopia({ app: 'xoriguer-futbol', versio: VERSIO, data: new Date().toISOString(), dades: C },
  'xoriguer-futbol-' + new Date().toISOString().slice(0, 10) + '.json');
$('#obre-copia').onchange = async ev => {
  const f = ev.target.files[0]; ev.target.value = '';
  if (!f) return;
  if (S) { avis(T('Amb el club sincronitzat no es pot recuperar una còpia: surt del club primer.')); return; }
  try {
    const j = await llegeixCopia(f);
    if (!j) return;
    const c = aClub(j.dades || j);
    if (!c) throw new Error('format');
    const nj = c.equips.reduce((a, t) => a + t.jugadors.length, 0), ne = c.equips.reduce((a, t) => a + t.events.length, 0);
    if (!await confirma(T('Recupera la còpia'), T('Es canviarà tot el que hi ha ara per la còpia: {q} equips, {j} jugadors i {e} partits i entrenaments.', { q: c.equips.length, j: nj, e: ne }), T('Recupera'))) return;
    await FOTOS.buida();
    C = c; activa(C.actiu);
    for (const jg of totsJugadors()) if (jg.foto) FOTOS.posa(jg.id, jg.foto);
    desa(); avis(T('Còpia recuperada.')); mostra('ajustos');
  } catch (err) { avis(T('Aquest fitxer no és una còpia de Xoriguer Futbol.')); }
};
$('#esborra-tot').onclick = async () => {
  if (S) { surtClub(); return; }
  if (await confirma(T('Esborra-ho tot'), T('S\'esborraran tots els equips, els jugadors, els calendaris i les quotes d\'aquest aparell. No es pot desfer.'), T('Esborra-ho tot'), true)) {
    await FOTOS.buida();
    C = clubBuit(); activa(C.actiu); desa(); avis(T('Tot esborrat.')); mostra('ajustos');
  }
};

// ================================================================== 2.3: FAMÍLIES, INSCRIPCIONS, FCF, AVISOS I CÒPIES
// Amb el club sincronitzat i el servidor a la versió 2. Res d'això surt del servidor del club sense xifrar
// (els avisos al mòbil porten el dia, l'hora i el rival, mai noms de nens).
const URL_APP = 'https://xoriguer.dev/xoriguer-futbol/';
const v2 = () => !!S && (SINC.versio || 0) >= 2;
async function miraServidor() {
  if (!S) return;
  try { SINC.versio = (await XC.info(S.url)).versio || 1; S.xa = SINC.versio >= 7; } catch (e) { /* sense connexió: ja ho mirarà */ }
  if (vista === 'ajustos') pintaClubSinc();
}
const respostes = () => C.respostes || {};
const respostesEvent = (e, t = D) => G.respostesDe(respostes(), t.id, e.id);
const teFamilies = (t = D) => t.jugadors.some(j => j.familia);
// el que veu la família (es xifra amb la seva clau i el puja qui porta l'equip)
const vistaFamilia = (t, j) => G.vistaFamilia(C.club, t, j, avui(), respostes());
const b64aBytes = t => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((t.length + 3) % 4)); return Uint8Array.from(s, c => c.charCodeAt(0)); };
const potAvisos = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && location.protocol === 'https:' && !window.XEscriptori && !(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
async function subscripcioPush(url) {
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('permis');
  const reg = await navigator.serviceWorker.ready;
  const clau = await XC.clauPush(url);
  const vella = await reg.pushManager.getSubscription();
  if (vella) {
    const k = vella.options && vella.options.applicationServerKey ? new Uint8Array(vella.options.applicationServerKey) : null;
    const nova = b64aBytes(clau);
    if (k && k.length === nova.length && k.every((x, i) => x === nova[i])) return vella;
    await vella.unsubscribe();
  }
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64aBytes(clau) });
}
const textErrorAvisos = e => (e && e.message === 'permis' ? T('El navegador no deixa enviar avisos: dona-li permís a la configuració del lloc web.') : textError(e));

// ------------------------------------------------------------------ el pont del club (bloquejos de LaLiga a Cloudflare)
// Cada club el fa amb el seu compte de Google a Apps Script (js/pont.js): l'adreça es desa a la fitxa del club (C.club.pont),
// arriba a tots els aparells del club i a les famílies (dins la seva vista xifrada i als enllaços nous).
function pontsAlDia() {
  if (S) XC.posaPont(S.url, C.club.pont || '');
  try { if (FAM.length || S) desaClausAvisos(); } catch (e) { /* encara no hi ha FAM */ }
  try {   // (FAM i INS encara no existeixen si es crida molt d'hora en arrencar)
    for (const F of FAM) XC.posaPont(F.url, F.fm && F.fm.club ? F.fm.club.pont : F.pont);
    if (INS) XC.posaPont(INS.url, INS.pont);
    // l'avís de l'APK en segon pla (AvisosJob) també ha de saber el pont de cada servidor
    if (AC() && AC().posaPont) {
      const l = busties();
      let canvi = false;
      for (const b of l) {
        const p = XC.pontDe(b.url);
        if ((b.pont || '') !== p) { b.pont = p; canvi = true; AC().posaPont({ url: b.url, pont: p }).catch(() => {}); }
      }
      if (canvi) desaBusties(l);
    }
  } catch (e) { /* res */ }
}
const ERR_PONT = {
  'pont-xarxa': "No s'ha pogut obrir el pont. Mira que l'adreça sigui la de l'aplicació web (acaba en /exec) i que l'accés sigui per a «Qualsevol», o la del fitxer pont.php a la web del club.",
  'pont-altre': "Aquesta adreça no és el pont d'aquest club. Copia el codi un altre cop (porta l'adreça del servidor del club) i torna-ho a provar.",
  'pont-servidor': "El pont funciona, però no arriba al servidor del club. Torna-ho a provar d'aquí a una estona.",
  'pont-cloudflare': "Aquest allotjament té Cloudflare al davant: el pont quedaria bloquejat igual que el servidor. Feu-lo a Google Apps Script.",
};
async function editaPont() {
  const ara = C.club.pont || '';
  const url = el('input', { value: ara, placeholder: 'https://script.google.com/macros/s/…/exec', autocapitalize: 'none', spellcheck: 'false' });
  const copia = boto(T('Copia el codi del pont'), 'comparteix', async () => {
    try { await navigator.clipboard.writeText(XPont.codi(S.url)); avis(T('Codi copiat.')); } catch (e) { avis(T('No s\'ha pogut copiar.')); }
  }, 'sec petit');
  const cos = el('div', { class: 'guia-club' },
    el('p', { class: 'ajuda' }, T('Els caps de setmana de partit, LaLiga fa bloquejar adreces de Cloudflare i pot ser que el servidor del club no respongui. Amb un pont al compte de Google del club (Google Apps Script, gratuït i fora de Cloudflare), l\'app hi arriba igualment.')),
    el('p', { class: 'ajuda petit privat' }, ic('cadenat'), T('El pont és del club i només porta al vostre servidor. Les dades hi passen xifrades i no s\'hi guarden: no passen per cap compte de Xoriguer.')),
    ara ? el('p', { class: 'avis-club' }, ic('ok'), el('span', {}, XC.estatPont(S.url) ? T('Pont actiu. Ara mateix l\'app hi passa, perquè el servidor del club no respon.') : T('Pont actiu. L\'app només hi passa si el servidor del club no respon.'))) : null,
    passos([
      T('Entra a {l} amb el compte de Google del club i toca <b>Nou projecte</b> (<i>New project</i>).', { l: enllac('https://script.google.com', 'script.google.com') }),
      T('Esborra el que hi ha a <b>Code.gs</b>, enganxa el codi del pont i desa\'l.'),
      T('<b>Implementa → Implementació nova</b> (<i>Deploy → New deployment</i>), tipus <b>Aplicació web</b> (<i>Web app</i>). «Executa com a»: <b>Jo</b> (<i>Me</i>); «Qui hi té accés»: <b>Qualsevol</b> (<i>Anyone</i>). Toca <b>Implementa</b>.'),
      T('Autoritza l\'accés. Google avisa que l\'aplicació no està verificada perquè és vostra: <b>Opcions avançades</b> → <b>Ves a… (no segur)</b> → <b>Permet</b>.'),
      T('Copia l\'<b>URL de l\'aplicació web</b> (acaba en <b>/exec</b>) i enganxa-la aquí.'),
    ]), el('div', { class: 'botons' }, copia, enllacGuia('pont', 'sec petit')),
    el('p', { class: 'ajuda petit' }, T('Si el club té la web en un allotjament amb PHP que no sigui a Cloudflare, també hi podeu posar el pont: baixeu el fitxer, pugeu-lo a la web i enganxeu aquí la seva adreça (p. ex. https://elvostreclub.cat/pont.php).')),
    el('div', { class: 'botons' }, boto(T('Baixa pont.php'), 'baixa', () => baixa(XPont.codiPhp(S.url), 'pont.php', 'text/plain'), 'sec petit')),
    campF(T('Adreça del pont'), url, T('Tots els aparells del club el tindran en la propera sincronització, i els enllaços nous de les famílies ja el portaran.')));
  const r = await dialeg(T('Pont contra bloquejos'), cos, [[T('Tanca'), false], ...(ara ? [[T('Treu el pont'), 'treu', 'sec']] : []), [T('Desa'), 'desa']], { lliure: true });
  if (r === 'treu') {
    if (!await confirma(T('Treu el pont'), T('Si el servidor del club queda bloquejat, l\'app no hi podrà arribar fins que s\'acabi el bloqueig.'), T('Treu-lo'), true)) return;
    C.club.pont = ''; desa(); pontsAlDia(); avis(T('Pont tret.')); pintaClubSinc(); return;
  }
  if (r !== 'desa') return;
  const p = XC.netPont(url.value);
  if (!p) { avis(T('Enganxa l\'adreça del pont (comença per https://).')); return; }
  const pr = progres(T('Comprovant el pont...'));
  try { await XC.provaPont(S.url, p); pr.tanca(); }
  catch (e) { pr.tanca(); await dialeg(T('El pont no funciona'), el('p', { class: 'ajuda' }, T(ERR_PONT[e.codi] || ERR_PONT['pont-xarxa']))); return; }
  C.club.pont = p; desa(); pontsAlDia();
  avis(T('Pont desat. Funciona i porta al servidor del club.'));
  pintaClubSinc();
}

// ------------------------------------------------------------------ actualitzar el servidor del club (versió 2)
async function actualitzaServidor() {
  const tokenI = el('input', { type: 'password', placeholder: T('Enganxa aquí el token'), autocomplete: 'off', spellcheck: 'false' });
  const pot = !!transportCF('x');
  const copia = boto(T('Copia el codi del servidor'), 'comparteix', async () => {
    try { await navigator.clipboard.writeText(await codiServidor()); avis(T('Codi copiat.')); } catch (e) { avis(T('No s\'ha pogut copiar.')); }
  }, 'sec petit');
  const cos = el('div', { class: 'guia-club' },
    el('p', { class: 'ajuda' }, T('La versió nova del servidor porta les novetats de l\'app: recordatoris automàtics, el marcador en directe per a les famílies i que cada família triï quins avisos vol rebre. Les dades no es toquen.')),
    pot ? el('div', {}, el('p', { class: 'ajuda' }, T('Amb un token de Cloudflare (el mateix tipus que per crear-lo) s\'actualitza sol:')), campF(T('Token de Cloudflare'), tokenI, T('Només es fa servir ara; no es guarda.'))) : null,
    el('p', { class: 'ajuda petit' }, pot ? T('O bé, a mà:') : T('A mà, des del tauler de Cloudflare:')),
    passos([
      T('Entra al compte de Cloudflare del club ({l}).', { l: enllac('https://dash.cloudflare.com', 'dash.cloudflare.com') }),
      T('<b>Compute → Workers & Pages → xoriguer-futbol-club → Edit code</b>.'),
      T('Esborra el que hi ha, enganxa el codi nou i toca <b>Deploy</b>.'),
      T('A <b>Settings → Trigger Events → Cron Triggers</b>, posa <b>7,37 * * * *</b> (cada mitja hora: recordatoris i còpia de seguretat).'),
    ]), copia);
  const r = await dialeg(T('Actualitza el servidor del club'), cos, [[T('Tanca'), false], ...(pot ? [[T('Actualitza\'l'), true]] : [])]);
  if (r) {
    const token = tokenI.value.trim();
    if (!token) { avis(T('Enganxa el token de Cloudflare.')); return; }
    const pr = progres(T('Actualitzant el servidor'));
    try { await XC.installa(transportCF(token), await codiServidor(), p => pr.diu(T(p === 'espera' ? 'Esperant que respongui...' : 'Instal·lant el servidor...'))); pr.tanca(); }
    catch (e) { pr.tanca(); await dialeg(T('No s\'ha pogut actualitzar'), el('p', { class: 'ajuda' }, textError(e) + (e.message && !ERRORS[e.codi] ? ' (' + e.message + ')' : ''))); return; }
  }
  await miraServidor();
  if (v2()) avis(T('Servidor actualitzat.'));
}

// ------------------------------------------------------------------ accés de les famílies (l'equip)
function textEnllac(j, link) {
  return T('Hola! Aquest és l\'enllaç de {n} a {c}: hi veureu les convocatòries i podreu dir si hi anirà. És personal: no el compartiu.', { n: j.nom, c: C.club.nom || etiquetaEquip() }) + '\n' + link;
}
async function creaEnllac(j, t) {
  const acc = await XC.creaFamilia(S, t.id, j.id, '');   // 2.18: el nom del tutor ja no va al servidor sense xifrar
  if (!j.familia) { j.familia = true; desa(); }
  return XC.enllacFamilia(URL_APP, S.url, acc, C.club.pont);
}
async function mostraEnllac(j, link) {
  const cos = el('div', {},
    el('p', { class: 'ajuda' }, T('Envia aquest enllaç a la família de {n}. Hi veuran les convocatòries i podran dir si hi anirà (només del seu fill o filla).', { n: j.nom })),
    el('textarea', { rows: 4, readonly: true, class: 'enllac-fam' }, link),
    el('p', { class: 'ajuda petit privat' }, ic('cadenat'), T('L\'enllaç porta la clau per llegir-ho: el servidor no la sap. No es pot tornar a veure: si es perd, en fas un de nou.')));
  const r = await dialeg(T('Enllaç per a la família'), cos, [[T('Copia'), 'copia', 'sec'], [T('Comparteix'), 'comp']], { lliure: true });
  if (r === 'copia') { try { await navigator.clipboard.writeText(textEnllac(j, link)); avis(T('Copiat.')); } catch (e) { avis(T('No s\'ha pogut copiar.')); } }
  if (r === 'comp') comparteix(T('Enllaç per a la família'), textEnllac(j, link));
}
function campsFamilia(j, t) {
  if (!S) return null;
  const llista = el('div', { class: 'llista accessos' }, el('p', { class: 'ajuda petit' }, T('Carregant...')));
  const pinta = async () => {
    if (!v2()) { posa(llista, el('p', { class: 'ajuda petit' }, T('Cal actualitzar el servidor del club (Ajustos).'))); return; }
    try {
      const l = (await XC.families(S, t.id)).filter(f => f.jugador === j.id);
      posa(llista, l.length ? l.map(f => el('div', { class: 'item' },
        el('div', { class: 'cos' }, el('b', {}, f.nom || j.tutor || T('Família')), el('small', { class: 'gris' }, f.darrer ? T('Darrera visita: {t}', { t: faTemps(f.darrer) }) : T('Encara no hi ha entrat'))),
        el('button', { class: 'boto-ic', type: 'button', title: T('Treu l\'accés'), onclick: async () => {
          if (!await confirma(T('Treu l\'accés'), T('L\'enllaç deixarà de funcionar.'), T('Treu-lo'), true)) return;
          try { await XC.esborraFamilia(S, f.id); if (l.length === 1) { delete j.familia; desa(); } pinta(); } catch (e) { avis(textError(e)); }
        } }, ic('paperera'))))
        : el('p', { class: 'ajuda petit' }, T('La família encara no té accés.')));
    } catch (e) { posa(llista, el('p', { class: 'ajuda petit sinc-error' }, textError(e))); }
  };
  const node = seccio(T('Accés de la família'), false, llista,
    el('div', { class: 'botons' }, boto(T('Crea l\'enllaç'), 'mes', async () => {
      if (!v2()) { avis(T('Cal actualitzar el servidor del club (Ajustos).')); return; }
      try { const link = await creaEnllac(j, t); programaSinc(300); await mostraEnllac(j, link); pinta(); } catch (e) { avis(textError(e)); }
    }, 'sec petit')));
  node.addEventListener('toggle', () => { if (node.open) pinta(); }, { once: true });
  return { node };
}
// tots els enllaços de l'equip d'un cop (dels que encara no en tenen)
async function enllacosEquip() {
  if (!v2()) { avis(T('Cal actualitzar el servidor del club (Ajustos).')); return; }
  const falten = ordenats().filter(j => !j.familia);
  if (!falten.length) { avis(T('Totes les famílies ja tenen enllaç. Per fer-ne un de nou, ves a la fitxa del jugador.')); return; }
  if (!await confirma(T('Enllaços per a les famílies'), T('Es crearà un enllaç per a cada família que encara no en té ({n}). Cadascú només veu el seu fill o filla.', { n: falten.length }), T('Crea\'ls'))) return;
  const pr = progres(T('Creant els enllaços'));
  const files = [];
  try { for (const j of falten) { pr.diu(j.nom); files.push([j, await creaEnllac(j, D)]); } } catch (e) { avis(textError(e)); }
  pr.tanca(); programaSinc(300);
  if (!files.length) return;
  mostraEnllacos(files.map(([j, l]) => ({ t: D, j, l })), etiquetaEquip());
}
// el número per a WhatsApp (amb el prefix d'Espanya si no en porta)
const numWa = tel => { let n = String(tel || '').replace(/[^\d+]/g, '').replace(/^00/, '+'); if (!n) return ''; if (n.startsWith('+')) return n.slice(1); return n.length === 9 ? '34' + n : n; };
// els enllaços nous: un botó de WhatsApp per a cada família (amb el missatge escrit), o copiar-los tots
async function mostraEnllacos(files, nom) {
  const text = files.map(x => x.j.nom + (files.some(y => y.t !== x.t) ? ' · ' + etiquetaEquip(x.t) : '') + (x.j.telefon ? ' (' + x.j.telefon + ')' : '') + '\n' + x.l).join('\n\n');
  const r = await dialeg(T('Enllaços per a les famílies'), el('div', {},
    el('p', { class: 'ajuda' }, T('Envia a cada família el seu (per WhatsApp o correu). No els enviïs al grup: cada enllaç és personal.')),
    el('div', { class: 'llista enllacos-wa' }, files.map(x => el('div', { class: 'item' },
      el('div', { class: 'cos' }, el('b', {}, x.j.nom), el('small', { class: 'gris' }, [files.some(y => y.t !== x.t) ? etiquetaEquip(x.t) : null, x.j.tutor, x.j.telefon].filter(Boolean).join(' · '))),
      numWa(x.j.telefon) ? el('a', { class: 'b petit', href: 'https://wa.me/' + numWa(x.j.telefon) + '?text=' + encodeURIComponent(textEnllac(x.j, x.l)), target: '_blank', rel: 'noopener' }, ic('comparteix'), el('span', {}, 'WhatsApp'))
        : el('button', { type: 'button', class: 'b sec petit', onclick: async () => { try { await navigator.clipboard.writeText(textEnllac(x.j, x.l)); avis(T('Copiat.')); } catch (e) { avis(T('No s\'ha pogut copiar.')); } } }, T('Copia')))))),
  [[T('Baixa\'ls (Excel)'), 'csv', 'sec'], [T('Copia\'ls tots'), 'copia']], { lliure: true });
  if (r === 'copia') { try { await navigator.clipboard.writeText(text); avis(T('Copiat.')); } catch (e) { avis(T('No s\'ha pogut copiar.')); } }
  if (r === 'csv') baixa(csv([[T('Equip'), T('Jugador'), T('Família'), T('Telèfon'), T('Enllaç')], ...files.map(x => [etiquetaEquip(x.t), x.j.nom, x.j.tutor || '', x.j.telefon || '', x.l])]), 'enllacos-' + nomFitxer(nom) + '.csv', 'text/csv');
}
// tot el club d'un cop: un enllaç per a cada família que encara no en té, de tots els equips
async function enllacosClub() {
  if (!v2()) { calServidor(); return; }
  const eqs = C.equips.filter(t => !t.buit && potEscriureEquip(t));
  const falten = eqs.flatMap(t => t.jugadors.filter(j => !j.familia && !j.baixa).map(j => ({ t, j })));
  if (!falten.length) { avis(T('Totes les famílies ja tenen enllaç. Per fer-ne un de nou, ves a la fitxa del jugador.')); return; }
  if (!await confirma(T('Enllaços per a les famílies'), T('Es crearà un enllaç per a cada família que encara no en té: {n} de {e} equips. Cadascú només veu el seu fill o filla.', { n: falten.length, e: new Set(falten.map(x => x.t)).size }), T('Crea\'ls'))) return;
  const pr = progres(T('Creant els enllaços'));
  const files = [];
  try { for (const x of falten) { pr.diu(etiquetaEquip(x.t) + ' · ' + x.j.nom); files.push({ ...x, l: await creaEnllac(x.j, x.t) }); } } catch (e) { avis(textError(e)); }
  pr.tanca(); programaSinc(300);
  if (files.length) mostraEnllacos(files, C.club.nom || 'club');
}
// convocatòries: avisa les famílies (amb dia, hora i rival; sense noms)
async function avisaEvent(e, canvi) {
  if (!v2() || !teFamilies()) return;
  const dies = diaCurt(e) + (e.hora ? ' · ' + e.hora : '');
  const titol = canvi ? T('Canvi: {t}', { t: etiquetaEquip() }) : e.tipus === 'partit' ? T('Convocatòria: {t}', { t: etiquetaEquip() }) : T('Entrenament: {t}', { t: etiquetaEquip() });
  const text = [dies, e.tipus === 'partit' ? (e.casa === false ? T('a fora') : T('a casa')) + (e.rival ? ' · ' + e.rival : '') : null, e.lloc].filter(Boolean).join(' · ');
  try {
    await sincronitza();
    const r = await XC.avisaFamilies(S, { equip: D.id, titol, text: text.slice(0, 230), jugadors: e.tipus === 'partit' ? e.convocats.filter(id => jug(id) && jug(id).familia) : null, partit: e.id,
      ...(v6() ? { tipus: e.tipus === 'partit' && !e.avisat ? 'convocatoria' : 'canvi' } : {}) });
    e.avisat = Date.now(); desa();
    avis(r.subscrits ? T('Avís enviat a {n} mòbils.', { n: r.enviats }) : T('Cap família no té els avisos activats encara.'));
  } catch (err) { avis(textError(err)); }
}
const xipResposta = (e, j) => {
  const r = respostes()[D.id + ':' + j.id + ':' + e.id];
  if (!r) return null;
  return el('span', { class: 'xip ' + (r.va ? 'verd' : 'vermell'), title: r.nota || null }, r.va ? T('Hi va') : T('No hi va'), r.nota ? ' · ' + r.nota : '');
};
const resumRespostes = e => { const r = respostesEvent(e); return r.si.length || r.no.length ? T('{s} sí · {n} no', { s: r.si.length, n: r.no.length }) : null; };

// ------------------------------------------------------------------ la família, al seu mòbil
const CLAU_FAM = 'xoriguer-futbol-families';
let FAM = (() => { try { return JSON.parse(localStorage.getItem(CLAU_FAM)) || []; } catch (e) { return []; } })();
let famActiu = FAM.length > 1 ? -1 : 0, famError = null;
const desaFam = () => { try { localStorage.setItem(CLAU_FAM, JSON.stringify(FAM)); } catch (e) { /* res */ } };
const teDadesPropies = () => !!S || C.equips.some(t => t.jugadors.length || t.events.length) || clubConfigurat();
async function sincFam(F) {
  try { const c = await XC.sincFamilia(F); famError = null; desaFam(); return c; }
  catch (e) { famError = e.codi || e.message; return false; }
}
async function refrescaFamilia() {
  pontsAlDia();
  let canvi = false;
  for (const F of famActiu === -1 ? FAM : [FAM[famActiu]]) if (F && (await sincFam(F) || famError)) canvi = true;
  if (canvi && vista === 'familia' && !ocupat()) pintaFamilia();
}
// la família tria quins avisos vol rebre (servidor del club versió 6); es desa a cada fill d'aquest mòbil
const AVISOS_FAM = [['convocatoria', 'Convocatòries'], ['canvi', 'Canvis de dia, hora o lloc'], ['recordatori', 'Recordatoris (respondre, signar...)'],
  ['comunicat', 'Comunicats del club i de l\'equip'], ['directe', 'Gols en directe dels partits'], ['quotes', 'Quotes pendents']];
async function triaAvisosFamilia(quins) {
  const F0 = quins[0];
  let no = F0.noAvisos || [];
  try { no = await XC.llegeixPreferencies(F0); } catch (e) { /* els de l'aparell */ }
  const caixes = AVISOS_FAM.map(([k, t]) => { const i = el('input', { type: 'checkbox', checked: !no.includes(k) }); return [k, i, el('label', { class: 'check-fila' }, i, el('span', { class: 'cos' }, T(t)))]; });
  const r = await dialeg(T('Quins avisos vols rebre?'), el('div', {}, el('p', { class: 'ajuda petit' }, T('Els canvis d\'última hora són importants: et recomanem deixar-los activats.')), caixes.map(x => x[2])),
    [[T('Cancel·la'), false], [T('Desa'), true]]);
  if (!r) return;
  const nou = caixes.filter(([, i]) => !i.checked).map(([k]) => k);
  try { for (const F of quins) { await XC.preferenciesFamilia(F, nou); F.noAvisos = nou; } desaFam(); avis(T('Desat.')); }
  catch (e) { avis((e && (e.codi === 404 || e.codi === 'ruta' || e.status === 404)) ? T('El club ha d\'actualitzar el servidor per tenir aquesta funció.') : textError(e)); }
}
function pintaFamilia() {
  const v = $('#v-familia');
  if (!FAM.length) { posa(v, el('div', { class: 'buit' }, ic('escut'), T('Obre l\'enllaç que t\'ha enviat l\'equip.')), boto(T('Tornar a l\'app'), null, () => mostra('ajustos'), 'sec')); return; }
  // amb més d'un fill: «Tots» (famActiu = -1) junta l'agenda de tots
  famActiu = FAM.length > 1 ? Math.max(-1, Math.min(famActiu, FAM.length - 1)) : 0;
  const tots = famActiu === -1;
  const quins = tots ? FAM : [FAM[famActiu]];
  const hui = avui();
  const error = e => avis(e.codi === 'acces-retirat' ? T('Aquest accés ja no funciona: demana un enllaç nou a l\'equip.') : textError(e));
  const envia = async (F, eid, val, opc) => { try { await XC.respon(F, eid, val, opc); desaFam(); pintaFamilia(); return true; } catch (err) { error(err); return false; } };
  const resposta = (F, e, va) => async () => {
    let nota = '';
    if (!va) {
      const inp = el('input', { maxlength: 80, placeholder: T('Està malalt, viatge...') });
      const r = await dialeg(T('No hi anirà'), el('div', {}, campF(T('Motiu (opcional)'), inp)), [[T('Cancel·la'), false], [T('Envia'), true]]);
      if (!r) return;
      nota = inp.value.trim();
    }
    const ant = F.rs[e.id] || {};
    if (await envia(F, e.id, { va, nota, ...(va && ant.cotxe ? { cotxe: ant.cotxe } : {}), ...(ant.tasques ? { tasques: ant.tasques } : {}) })) avis(T('Resposta enviada a l\'entrenador.'));
  };
  const cotxe = (F, e) => async () => {
    const r0 = F.rs[e.id] || {};
    const places = el('select', {}, [1, 2, 3, 4, 5, 6].map(n => el('option', { value: n, selected: r0.cotxe && +r0.cotxe.places === n }, T('{n} places', { n }))));
    const r = await dialeg(T('Cotxe per anar al partit'), el('div', {}, el('p', { class: 'ajuda' }, T('Ho veurà l\'entrenador, que organitza els cotxes.')), campF(T('Si portes cotxe, quantes places lliures tens?'), places)),
      [[T('Cancel·la'), false], [T('Ningú'), 'res', 'sec'], [T('Necessitem lloc'), 'necessita', 'sec'], [T('Porto cotxe'), 'porto']]);
    if (!r) return;
    const c = r === 'porto' ? { places: +places.value } : r === 'necessita' ? { necessita: true } : null;
    if (await envia(F, e.id, { va: true, nota: r0.nota || '', ...(c ? { cotxe: c } : {}), ...(r0.tasques ? { tasques: r0.tasques } : {}) })) avis(T('Resposta enviada a l\'entrenador.'));
  };
  // voluntaris: la família s'apunta a una o més tasques (es guarda a la seva resposta, amb el que ja hi hagués)
  const voluntari = (F, e) => async () => {
    const r0 = F.rs[e.id] || {}, meves = new Set(r0.tasques || []);
    const caixa = el('div', { class: 'llista triar' }, e.tasques.map(x => {
      const plena = x.ocupades >= x.places && !meves.has(x.id);
      return el('label', { class: 'item check-fila' + (plena ? ' gris' : '') }, el('input', { type: 'checkbox', checked: meves.has(x.id), disabled: plena,
        onchange: ev => { if (ev.target.checked) meves.add(x.id); else meves.delete(x.id); } }), el('span', { class: 'cos' }, x.nom), el('small', { class: 'gris' }, plena ? T('Ja hi ha prou gent') : x.ocupades + '/' + x.places));
    }));
    const r = await dialeg(T('Voluntaris'), el('div', {}, el('p', { class: 'ajuda' }, T('Apunta\'t al que puguis fer. Ho veurà l\'entrenador.')), caixa), [[T('Cancel·la'), false], [T('Desa'), true]]);
    if (!r) return;
    const nou = { ...r0 }; delete nou.quan;
    if (meves.size) nou.tasques = [...meves]; else delete nou.tasques;
    if (await envia(F, e.id, Object.keys(nou).length ? nou : null, { silenci: true })) avis(meves.size ? T('Gràcies per donar un cop de mà!') : T('Desat.'));
  };
  // autorització signada: sí o no, el nom i el DNI de qui signa i la firma (per a tots els germans del mateix equip)
  const signa = async (F, c) => {
    const ant = FAM.find(x => x.signant) || {};
    const nomI = el('input', { maxlength: 60, autocomplete: 'name', value: (ant.signant || {}).nom || '' });
    const dniI = el('input', { maxlength: 12, autocapitalize: 'characters', value: (ant.signant || {}).dni || '' });
    let si = null;
    const seg = el('div', { class: 'segments' }, [[true, T('Autoritzo')], [false, T('No autoritzo')]].map(([k, t]) =>
      el('button', { type: 'button', onclick: ev => { si = k; seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === ev.currentTarget)); } }, t)));
    const fr = requadreFirma();
    const qui = FAM.filter(G2 => G2 === F || (G2.url === F.url && G2.equip === F.equip && G2.fm && (G2.fm.comunicats || []).some(x => x.id === c.id) && !(G2.rs[c.id] && G2.rs[c.id].signa)));
    const r = await dialeg(c.titol || T('Autorització'), el('div', {}, c.text ? el('p', { class: 'text-comunicat' }, c.text) : null,
      el('p', { class: 'ajuda petit' }, T('Per a: {n}', { n: qui.map(x => x.fm.jugador.nom).join(', ') })),
      el('div', { class: 'camp' }, seg), el('div', { class: 'camps' }, campF(T('Nom de qui signa'), nomI), campF(T('DNI o NIE'), dniI)),
      el('div', { class: 'camp' }, el('label', {}, T('Signatura')), fr.node)), [[T('Cancel·la'), false], [T('Signa i envia'), true]]);
    if (!r) return;
    if (si === null) { avis(T('Tria si ho autoritzes o no.')); return; }
    if (!nomI.value.trim() || fr.buit()) { avis(T('Escriu el nom i signa al requadre.')); return; }
    const sg = { si, nom: nomI.value.trim(), dni: dniI.value.trim(), firma: fr.png(), quan: Date.now() };
    try { for (const G2 of qui) await XC.respon(G2, c.id, { llegit: true, signa: { ...sg, jugador: G2.fm.jugador.nom } }, { silenci: true }); avis(T('Autorització enviada. Gràcies!')); } catch (err) { error(err); }
    for (const x of FAM) x.signant = { nom: sg.nom, dni: sg.dni };
    desaFam(); pintaFamilia();
  };
  const textTasques = e => e.tasques.map(x => x.nom + ' ' + x.ocupades + '/' + x.places).join(' · ');
  const textCotxe = c => (!c ? '' : c.places ? T('Porteu cotxe: {n} places', { n: c.places }) : c.necessita ? T('Necessiteu lloc en un cotxe') : '');
  const targetaEv = (F, e) => {
    const fm = F.fm, r = F.rs[e.id];
    const titolE = e.tipus === 'partit' ? (e.casa ? (fm.equip || T('Nosaltres')) + ' – ' + (e.rival || T('Rival')) : (e.rival || T('Rival')) + ' – ' + (fm.equip || T('Nosaltres'))) : T('Entrenament');
    const d = new Date(e.data + 'T' + (e.hora || '12:00'));
    const pot = e.data >= hui && e.convocat && !e.jugat;
    const gD = e.directe ? e.directe.gols : null;
    const res = e.gols ? (e.casa ? e.gols[0] + ' – ' + e.gols[1] : e.gols[1] + ' – ' + e.gols[0]) : null;
    const enJoc = gD ? el('span', { class: 'xip directe-fam' }, el('i', { class: 'punt-viu' }), T('En joc'), ' · ', (e.casa ? gD[0] + ' – ' + gD[1] : gD[1] + ' – ' + gD[0]), ' · ', T('{p}a part', { p: e.directe.part })) : null;
    return el('div', { class: 'targeta ev-fam' + (e.convocat ? '' : ' no-conv') },
      el('div', { class: 'fila' },
        el('div', { class: 'dia' }, el('small', {}, d.toLocaleDateString(L, { weekday: 'short' })), el('b', {}, String(d.getDate())), el('small', {}, d.toLocaleDateString(L, { month: 'short' }))),
        el('div', { class: 'cos' }, tots ? el('div', { class: 'fill-nom' }, fm.jugador.nom) : null, el('b', {}, titolE), el('small', { class: 'gris' }, [e.hora, /^https?:\/\//i.test(e.lloc || '') ? null : e.lloc].filter(Boolean).join(' · ')),
          e.nota ? el('div', { class: 'petit' }, e.nota) : null,
          comArribar(e) && !res ? el('a', { class: 'mapa-fam', href: comArribar(e), target: '_blank', rel: 'noopener' }, ic('mapa'), T('Com arribar-hi')) : null),
        enJoc ? enJoc : res ? el('span', { class: 'xip ' + (e.gols[0] > e.gols[1] ? 'verd' : e.gols[0] < e.gols[1] ? 'vermell' : '') }, res)
          : e.tipus === 'partit' ? el('span', { class: 'xip ' + (e.convocat ? 'verd' : '') }, e.convocat ? T('Convocat') : T('No convocat')) : null),
      pot && !enJoc ? el('div', { class: 'botons resposta' },
        el('button', { type: 'button', class: 'b petit ' + (r && r.va ? '' : 'sec'), onclick: resposta(F, e, true) }, ic('ok'), el('span', {}, T('Hi anirà'))),
        el('button', { type: 'button', class: 'b petit ' + (r && r.va === false ? 'perill' : 'sec'), onclick: resposta(F, e, false) }, ic('tanca'), el('span', {}, T('No hi anirà')))) : null,
      r && r.va === false && r.nota ? el('small', { class: 'gris' }, T('Motiu: {m}', { m: r.nota })) : null,
      pot && e.tipus === 'partit' && !e.casa && r && r.va ? el('div', { class: 'fila cotxe-fam' }, el('small', { class: 'gris' }, textCotxe(r.cotxe) || T('Cotxe: encara no ho has dit')),
        el('button', { class: 'enllac', type: 'button', onclick: cotxe(F, e) }, r.cotxe ? T('Canvia') : T('Cotxe'))) : null,
      e.data >= hui && !e.jugat && e.tasques && e.tasques.length ? el('div', { class: 'fila cotxe-fam' }, el('small', { class: 'gris' }, T('Voluntaris: {t}', { t: textTasques(e) }) + (r && r.tasques && r.tasques.length ? ' · ' + T('T\'hi has apuntat') : '')),
        el('button', { class: 'enllac', type: 'button', onclick: voluntari(F, e) }, r && r.tasques && r.tasques.length ? T('Canvia') : T('M\'hi apunto'))) : null);
  };
  // germans al mateix equip: el comunicat és un de sol, i es marca llegit per a tots
  const llegeix = async (F, c) => {
    const qui = FAM.filter(G2 => G2 === F || (G2.url === F.url && G2.equip === F.equip && G2.fm && (G2.fm.comunicats || []).some(x => x.id === c.id) && !(G2.rs[c.id] && G2.rs[c.id].llegit)));
    try { for (const G2 of qui) await XC.respon(G2, c.id, { llegit: true }, { silenci: true }); avis(T('Gràcies!')); } catch (err) { error(err); }
    desaFam(); pintaFamilia();
  };
  const targetaCom = (F, c) => {
    const llegit = F.rs[c.id] && F.rs[c.id].llegit;
    if (c.signa) {
      const sg = F.rs[c.id] && F.rs[c.id].signa;
      return el('div', { class: 'targeta comunicat autoritzacio' + (sg ? ' llegit' : '') },
        el('div', { class: 'fila', style: 'justify-content:space-between;align-items:flex-start' }, el('b', {}, c.titol || T('Autorització')), el('small', { class: 'gris' }, dataCurta(c.data))),
        tots ? el('div', { class: 'fill-nom' }, F.fm.equip) : null,
        c.text ? el('p', { class: 'text-comunicat' }, c.text) : null,
        el('div', { class: 'fila', style: 'justify-content:space-between;align-items:center' }, el('small', { class: 'gris' }, sg ? T('Signada per {n} el {d}', { n: sg.nom, d: dataCurta(new Date(sg.quan).toISOString().slice(0, 10)) }) : c.de || ''),
          sg ? el('span', { class: 'xip ' + (sg.si ? 'verd' : 'vermell') }, sg.si ? T('Autoritzada') : T('No autoritzada'))
            : el('button', { type: 'button', class: 'b petit', onclick: () => signa(F, c) }, ic('ok'), el('span', {}, T('Signa-la')))));
    }
    return el('div', { class: 'targeta comunicat' + (llegit ? ' llegit' : '') },
      el('div', { class: 'fila', style: 'justify-content:space-between;align-items:flex-start' }, el('b', {}, c.titol || T('Comunicat')), el('small', { class: 'gris' }, dataCurta(c.data))),
      tots ? el('div', { class: 'fill-nom' }, F.fm.equip) : null,
      c.text ? el('p', { class: 'text-comunicat' }, c.text) : null,
      el('div', { class: 'fila', style: 'justify-content:space-between;align-items:center' }, el('small', { class: 'gris' }, c.de || ''),
        llegit ? el('span', { class: 'xip verd' }, T('Llegit')) : el('button', { type: 'button', class: 'b petit', onclick: () => llegeix(F, c) }, ic('ok'), el('span', {}, T('D\'acord, llegit')))));
  };
  // l'agenda: de tots (amb el nom del fill) o d'un
  const amb = quins.filter(F => F.fm);
  const events = amb.flatMap(F => F.fm.events.filter(e => e.data >= hui && !e.jugat).map(e => [F, e])).sort((a, b) => (a[1].data + (a[1].hora || '')).localeCompare(b[1].data + (b[1].hora || '')));
  const fets = amb.flatMap(F => F.fm.events.filter(e => !(e.data >= hui && !e.jugat)).map(e => [F, e])).sort((a, b) => (b[1].data + (b[1].hora || '')).localeCompare(a[1].data + (a[1].hora || '')));
  const vistos = new Set();
  const coms = amb.flatMap(F => (F.fm.comunicats || []).map(c => [F, c])).filter(([F, c]) => { const k = F.equip + ':' + c.id; if (vistos.has(k)) return false; vistos.add(k); return true; })
    .sort((a, b) => b[1].data.localeCompare(a[1].data));
  const noLlegits = coms.filter(([F, c]) => !(F.rs[c.id] && (c.signa ? F.rs[c.id].signa : F.rs[c.id].llegit)));
  const llegits = coms.filter(x => !noLlegits.includes(x));
  const F0 = quins[0], fm = !tots && F0.fm;
  const quotes = amb.flatMap(F => F.fm.quotes.filter(q => !q.pagat).map(q => [F, q]));
  const docs = amb.flatMap(F => F.fm.docs.map(k => [F, k]));
  posa(v,
    FAM.length > 1 ? el('div', { class: 'segments' }, el('button', { type: 'button', class: tots ? 'on' : '', onclick: () => { famActiu = -1; pintaFamilia(); refrescaFamilia(); } }, T('Tots')),
      FAM.map((x, i) => el('button', { type: 'button', class: i === famActiu ? 'on' : '', onclick: () => { famActiu = i; pintaFamilia(); refrescaFamilia(); } }, ((x.fm && x.fm.jugador.nom) || T('Jugador')).split(' ')[0]))) : null,
    famError === 'acces-retirat' ? el('p', { class: 'avis-club' }, ic('info'), T('Aquest accés ja no funciona: demana un enllaç nou a l\'equip.'))
      : famError && famError !== 'xarxa' ? el('p', { class: 'avis-club' }, ic('info'), textError(famError)) : null,
    !amb.length ? el('div', { class: 'buit' }, ic('rellotge'), famError ? T('No s\'ha pogut connectar. Torna-ho a provar d\'aquí a una estona.') : T('Carregant...')) : el('div', {},
      fm ? el('div', { class: 'targeta fitxa-club' }, el('div', { class: 'club-cap' },
        el('div', { class: 'escut-gran' + (fm.club.escut ? '' : ' buit') }, fm.club.escut ? el('img', { src: fm.club.escut, alt: '' }) : ic('escut')),
        el('div', { class: 'cos' }, el('h2', { style: 'margin:0' }, fm.jugador.nom + (fm.jugador.dorsal ? ' · ' + fm.jugador.dorsal : '')),
          el('small', { class: 'gris' }, [fm.club.nom, fm.equip].filter(Boolean).join(' · ')),
          fm.club.telefon || fm.club.correu ? el('div', { class: 'petit gris' }, [fm.club.telefon, fm.club.correu].filter(Boolean).join(' · ')) : null)))
        : el('div', { class: 'targeta fills' }, amb.map(F => el('div', { class: 'item clic', onclick: () => { famActiu = FAM.indexOf(F); pintaFamilia(); } },
          el('div', { class: 'cos' }, el('b', {}, F.fm.jugador.nom), el('small', { class: 'gris' }, [F.fm.club.nom, F.fm.equip].filter(Boolean).join(' · ')))))),
      amb.filter(F => F.fm.baixa).map(F => el('p', { class: 'avis-club' }, ic('info'), (tots ? F.fm.jugador.nom + ': ' : '') + (F.fm.baixa.motiu === 'lesio' ? T('Lesionat') : T('Sancionat')), F.fm.baixa.fins ? ' · ' + T('fins al {d}', { d: dataCurta(F.fm.baixa.fins) }) : '')),
      noLlegits.length ? el('h2', {}, T('Comunicats')) : null,
      noLlegits.map(([F, c]) => targetaCom(F, c)),
      el('h2', {}, T('Properament')),
      events.length ? events.map(([F, e]) => targetaEv(F, e)) : el('p', { class: 'ajuda' }, T('No hi ha res previst.')),
      quotes.length ? el('h2', {}, T('Quotes pendents')) : null,
      quotes.length ? el('div', { class: 'llista' }, quotes.map(([F, q]) => el('div', { class: 'item' }, el('span', { class: 'cos' }, q.nom, tots ? el('small', { class: 'gris' }, ' · ' + F.fm.jugador.nom) : null), el('b', {}, eur(q.import))))) : null,
      docs.length ? el('h2', {}, T('Documents pendents')) : null,
      docs.length ? el('div', { class: 'xips-docs' }, docs.map(([F, k]) => el('span', { class: 'xip taronja' }, (tots ? F.fm.jugador.nom.split(' ')[0] + ': ' : '') + T(DOCS_TXT[k] || k, { d: '' })))) : null,
      amb.some(F => F.fm.informe) ? el('h2', {}, T('Informes')) : null,
      amb.filter(F => F.fm.informe).map(F => targetaInforme(F, tots)),
      fets.length ? el('h2', {}, T('Fet')) : null,
      fets.length ? fets.slice(0, 6).map(([F, e]) => targetaEv(F, e)) : null,
      llegits.length ? el('details', { class: 'com-llegits' }, el('summary', {}, T('Comunicats llegits ({n})', { n: llegits.length })), llegits.slice(0, 10).map(([F, c]) => targetaCom(F, c))) : null),
    el('div', { class: 'botons', style: 'margin-top:16px' },
      events.length ? boto(T('Al calendari'), 'calendari', () => calendariFamilia(events, tots), 'sec') : null,
      potAvisosAra() ? boto(quins.every(F => F.push) ? T('Avisos activats') : T('Activa els avisos'), 'xiulet', async () => {
        try { const sub = await subscripcio(F0.url); for (const F of quins) { await XC.subscriuFamilia(F, sub); F.push = true; } desaFam(); pintaFamilia(); avis(T('Rebràs un avís quan hi hagi una convocatòria o un canvi.')); } catch (e) { avis(textErrorAvisos(e)); }
      }, quins.every(F => F.push) ? 'sec' : '') : null,
      quins.some(F => F.push) ? boto(T('Quins avisos?'), 'ajustos', () => triaAvisosFamilia(quins), 'sec') : null,
      boto(T('Actualitza'), 'canvi', async () => { await refrescaFamilia(); pintaFamilia(); avis(famError ? textError(famError) : T('Al dia.')); }, 'sec')),
    (() => { const dl = (amb.find(F => F.fm.club && F.fm.club.delegat) || { fm: { club: {} } }).fm.club.delegat; return dl ? el('div', { class: 'targeta delegat-fam' },
      el('div', { class: 'etiq' }, T('Delegat o delegada de protecció')), el('b', {}, dl.nom), el('div', { class: 'petit' },
        dl.telefon ? el('a', { href: 'tel:' + dl.telefon.replace(/\s/g, '') }, dl.telefon) : null, dl.telefon && dl.correu ? ' · ' : null, dl.correu ? el('a', { href: 'mailto:' + dl.correu }, dl.correu) : null),
      el('small', { class: 'gris' }, T('Si el teu fill o filla viu una situació que no és correcta al club, parla-hi en confiança.'))) : null; })(),
    el('p', { class: 'ajuda petit privat' }, ic('cadenat'), T('Només veus el que és del teu fill o filla. Va xifrat amb la clau del teu enllaç.'), ' ',
      el('button', { class: 'enllac', type: 'button', onclick: () => privacitatClub((amb.find(F => F.fm.club) || { fm: {} }).fm.club) }, T('Privacitat'))),
    el('div', { class: 'botons' },
      !tots ? boto(T('Treu-lo d\'aquest mòbil'), 'paperera', async () => {
        if (!await confirma(T('Treu-lo d\'aquest mòbil'), T('Per tornar-hi, obre un altre cop l\'enllaç.'), T('Treu-lo'), true)) return;
        FAM.splice(famActiu, 1); famActiu = FAM.length > 1 ? -1 : 0; desaFam(); if (FAM.length) pintaFamilia(); else mostra(teDadesPropies() ? 'ajustos' : 'partit');
      }, 'sec petit') : null,
      teDadesPropies() ? boto(T('Tornar a l\'app'), null, () => mostra('club'), 'sec petit') : null));
}
// l'enllaç de la família: …/#fam=<adreça>&f=<accés>&k=<clau>
function enllacFamiliaObert() {
  const F = XC.llegeixEnllacFamilia(location.hash);
  if (!F) return false;
  history.replaceState(null, '', location.pathname + location.search);
  const i = FAM.findIndex(x => x.sessio === F.sessio);
  if (i >= 0) famActiu = i; else { FAM.push(F); famActiu = FAM.length - 1; desaFam(); }
  return true;
}
// cada minut; si hi ha un partit en joc, cada 20 segons (el marcador en directe)
let famTic = 0;
setInterval(() => {
  if (vista !== 'familia' || document.visibilityState !== 'visible') return;
  const viu = FAM.some(F => F.fm && (F.fm.events || []).some(e => e.directe));
  // pel pont (bloqueig): el directe cada minut i la resta cada 2 minuts (límit de crides d'Apps Script)
  const pont = FAM.some(F => XC.estatPont(F.url));
  famTic++;
  if (pont ? (viu ? famTic % 3 === 0 : famTic % 6 === 0) : (viu || famTic % 3 === 0)) refrescaFamilia();
}, 20000);

// ------------------------------------------------------------------ inscripcions en línia (la junta)
const campanyes = () => { assegGestio(); C.tresoreria.campanyes = C.tresoreria.campanyes || []; return C.tresoreria.campanyes; };
const enllacCampanya = x => URL_APP + '#ins=' + encodeURIComponent(S.url) + '&c=' + x.id + '&k=' + x.pub + '&n=' + encodeURIComponent((C.club.nom || '').slice(0, 60))
  + '&t=' + encodeURIComponent((x.nom || '').slice(0, 60)) + (x.iban && !(x.tipus && x.tipus !== 'temporada') ? '&i=1' : '') + (x.tipus && x.tipus !== 'temporada' ? '&y=' + x.tipus : '') + ambP();
async function editaCampanya(x) {
  const nou = !x;
  x = x || { id: nouId(), tipus: 'temporada', nom: T('Temporada {t}', { t: G.temporada(G.sumaDies(avui(), 120)) }), equip: '', iban: true, obert: true };
  let tipus = x.tipus || 'temporada';
  const any = new Date().getFullYear() + (new Date().getMonth() >= 7 ? 1 : 0);
  const nomI = el('input', { value: x.nom, maxlength: 60 });
  const eq = el('select', {}, el('option', { value: '' }, T('Qualsevol equip (ho trieu en rebre-la)')), C.equips.filter(t => !t.buit).map(t => el('option', { value: t.id, selected: x.equip === t.id }, etiquetaEquip(t))));
  const ib = el('input', { type: 'checkbox', checked: !!x.iban });
  const datesI = el('input', { value: x.dates || '', maxlength: 60, placeholder: T('Del 29 de juny al 24 de juliol') });
  const preuI = el('input', { value: x.preu || '', maxlength: 40, placeholder: T('120 € la setmana') });
  const textI = el('textarea', { rows: 3, maxlength: 600, placeholder: T('Horari, què cal portar, com es paga...') });
  textI.value = x.text || '';
  let ed = editorOpcions({ ...x, tipus });
  const caixa = el('div');
  const pinta = () => posa(caixa, tipus === 'temporada'
    ? [campF(T('Equip'), eq), el('label', { class: 'check-fila' }, ib, el('span', { class: 'cos' }, T('Demana la domiciliació bancària (IBAN i mandat SEPA)')))]
    : [el('div', { class: 'camps' }, campF(T('Dates'), datesI), campF(T('Preu'), preuI)), campF(T('Explicació'), textI),
      el('div', { class: 'etiq' }, tipus === 'torneig' ? T('Categories i equips que hi caben') : T('Setmanes o torns, amb les places')), ed.node,
      el('p', { class: 'ajuda petit' }, T('Quan una opció s\'omple, les inscripcions que arriben van a la llista d\'espera.'))]);
  const seg = el('div', { class: 'segments' }, Object.keys(TIPUS_CAMP2).map(k => el('button', { type: 'button', class: tipus === k ? 'on' : '', onclick: ev => {
    if (k !== 'temporada' && !v4()) { calServidor(); return; }
    tipus = k; seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === ev.currentTarget));
    if (nou) nomI.value = k === 'campus' ? T('Campus d\'estiu {a}', { a: any }) : k === 'torneig' ? T('Torneig {a}', { a: any }) : T('Temporada {t}', { t: G.temporada(G.sumaDies(avui(), 120)) });
    ed = editorOpcions({ ...x, tipus: k, opcions: ed.llegeix() }); pinta();
  } }, T(TIPUS_CAMP2[k]))));
  pinta();
  const r = await dialeg(nou ? T('Inscripció nova') : x.nom, el('div', {}, nou ? el('div', { class: 'camp' }, seg) : null, campF(T('Nom'), nomI), caixa,
    el('p', { class: 'ajuda petit privat' }, ic('cadenat'), T('Les famílies omplen el formulari i s\'envia xifrat al servidor del club. Només la junta el pot llegir.'))),
  [[T('Cancel·la'), false], [nou ? T('Crea-la') : T('Desa'), true]]);
  if (!r) return;
  Object.assign(x, { nom: nomI.value.trim() || x.nom, tipus });
  if (tipus === 'temporada') Object.assign(x, { equip: eq.value, iban: ib.checked });
  else {
    const ops = ed.llegeix();
    if (!ops.length) { avis(tipus === 'torneig' ? T('Afegeix almenys una categoria.') : T('Afegeix almenys una setmana o torn.')); return; }
    Object.assign(x, { dates: datesI.value.trim(), preu: preuI.value.trim(), text: textI.value.trim(), opcions: ops, inscrits: x.inscrits || [], iban: false });
  }
  const info = tipus !== 'temporada' ? infoCampanya(x) : undefined;
  if (nou) {
    try {
      const par = await XC.parellInscripcio();
      Object.assign(x, { pub: par.pub, priv: par.priv, creat: Date.now() });
      campanyes().push(x); desa();
      await sincronitza();
      await XC.obreCampanya(S, x.id, true, info);
    } catch (e) { avis(textError(e)); return; }
  } else {
    desa();
    if (info) { try { await XC.obreCampanya(S, x.id, x.obert, info); } catch (e) { avis(textError(e)); } }
  }
  pintaClubG();
  if (nou) comparteixCampanya(x);
}
function comparteixCampanya(x) {
  const link = enllacCampanya(x);
  dialeg(T('Enllaç d\'inscripció'), el('div', {},
    el('p', { class: 'ajuda' }, T('Aquest enllaç sí que es pot enviar al grup de famílies o posar al web del club.')),
    el('textarea', { rows: 4, readonly: true, class: 'enllac-fam' }, link)), [[T('Copia'), 'copia', 'sec'], [T('Comparteix'), 'comp']]).then(async r => {
    const text = T('Inscripcions de {c} ({t}):', { c: C.club.nom || '', t: x.nom }) + '\n' + link;
    if (r === 'copia') { try { await navigator.clipboard.writeText(text); avis(T('Copiat.')); } catch (e) { avis(T('No s\'ha pogut copiar.')); } }
    if (r === 'comp') comparteix(T('Inscripcions'), text);
  });
}
let rebudes = null;
async function carregaInscripcions() {
  try {
    const l = await XC.inscripcions(S);
    const out = [];
    for (const x of l) {
      const cp = campanyes().find(c => c.id === x.campanya);
      if (!cp || !cp.priv) { out.push({ ...x, err: true }); continue; }
      try { out.push({ ...x, cp, d: await XC.desxifraInscripcio(cp.priv, x.dada) }); } catch (e) { out.push({ ...x, err: true }); }
    }
    // les dels campus i torneigs es desen a la seva campanya (amb places i llista d'espera) i surten del servidor
    const moure = out.filter(x => !x.err && x.cp.tipus && x.cp.tipus !== 'temporada');
    if (moure.length) {
      for (const x of moure) { x.cp.inscrits = x.cp.inscrits || []; if (!x.cp.inscrits.some(i => i.id === x.id)) x.cp.inscrits.push({ id: x.id, quan: x.quan, d: x.d, opcions: x.d.opcions || [] }); }
      desa();
      await sincronitza();
      if (!SINC.error) await XC.esborraInscripcions(S, moure.map(x => x.id)).catch(() => {});
      avis(T('{n} inscripcions noves desades als campus i torneigs.', { n: moure.length }));
    }
    rebudes = out.filter(x => !moure.includes(x));
  } catch (e) { rebudes = null; avis(textError(e)); }
  if (vista === 'inscripcions') pintaClubG();
}
async function acceptaInscripcio(x) {
  const d = x.d, jd = d.jugador || {}, fa = d.familia || {};
  const sel = el('select', {}, C.equips.filter(t => !t.buit).map(t => el('option', { value: t.id, selected: (x.cp.equip || D.id) === t.id }, etiquetaEquip(t))));
  const r = await dialeg(jd.nom || T('Inscripció'), el('div', {}, campF(T('A quin equip va?'), sel),
    el('p', { class: 'ajuda petit' }, T('Es crearà la fitxa amb les dades de la família, els documents i, si n\'hi ha, la domiciliació.'))), [[T('Cancel·la'), false], [T('Afegeix-lo'), true]]);
  if (!r) return;
  const t = C.equips.find(e => e.id === sel.value);
  if (!t) return;
  const j = jugadorDeInscripcio(x, t);
  desa();
  try { await XC.esborraInscripcions(S, [x.id]); } catch (e) { /* ja s'esborrarà */ }
  rebudes = (rebudes || []).filter(y => y !== x);
  avis(T('{n} afegit a {e}.', { n: j.nom, e: etiquetaEquip(t) }));
  pintaClubG();
}
// totes les inscripcions rebudes: cadascuna a l'equip que li toca per l'any de naixement (es pot canviar)
async function acceptaTotes() {
  const l = (rebudes || []).filter(x => !x.err);
  if (!l.length) return;
  const reals = C.equips.filter(t => !t.buit);
  const files = l.map(x => {
    const g = (x.cp.equip && reals.find(t => t.id === x.cp.equip)) || G.equipPerNaixement(reals, (x.d.jugador || {}).naixement, avui());
    const sel = el('select', {}, el('option', { value: '' }, T('Ara no')), reals.map(t => el('option', { value: t.id, selected: g === t }, etiquetaEquip(t))));
    return { x, sel, node: el('div', { class: 'item' }, el('div', { class: 'cos' }, el('b', {}, (x.d.jugador || {}).nom || '?'),
      el('small', { class: 'gris' }, [(x.d.jugador || {}).naixement ? x.d.jugador.naixement.slice(0, 4) : null, x.cp.nom].filter(Boolean).join(' · '))), sel) };
  });
  const r = await dialeg(T('Afegeix-les totes'), el('div', {}, el('p', { class: 'ajuda' }, T('Cada jugador va a l\'equip del seu any de naixement. Revisa-ho abans.')),
    el('div', { class: 'llista' }, files.map(f => f.node))), [[T('Cancel·la'), false], [T('Afegeix-les'), true]]);
  if (!r) return;
  const fetes = [];
  for (const f of files) { const t = reals.find(q => q.id === f.sel.value); if (!t) continue; jugadorDeInscripcio(f.x, t); fetes.push(f.x); }
  desa();
  try { if (fetes.length) await XC.esborraInscripcions(S, fetes.map(x => x.id)); } catch (e) { /* ja s'esborraran */ }
  rebudes = rebudes.filter(y => !fetes.includes(y));
  avis(T('{n} jugadors afegits.', { n: fetes.length }));
  pintaClubG();
}
function jugadorDeInscripcio(x, t) {
  const d = x.d, jd = d.jugador || {}, fa = d.familia || {};
  const j = { id: nouId(), nom: (jd.nom || '').slice(0, 40), dorsal: '', pos: '', tutor: fa.tutor || '', telefon: fa.telefon || '', correu: fa.correu || '', salut: jd.salut || '',
    docs: { llicencia: '', naixement: jd.naixement || '', revisio: '', fitxa: false, dni: false, imatge: d.imatge === 'si' || d.imatge === 'no' ? d.imatge : '' } };
  if (jd.talla && C.equipacions && C.equipacions.items.length) j.talles = Object.fromEntries(C.equipacions.items.filter(it => (it.talles || []).includes(jd.talla)).map(it => [it.id, jd.talla]));
  t.jugadors.push(j);
  if (d.mandat && d.mandat.iban && G.ibanValid(d.mandat.iban)) {
    assegGestio();
    C.tresoreria.mandats[t.id + ':' + j.id] = { titular: d.mandat.titular || j.tutor, iban: G.netIban(d.mandat.iban), data: d.mandat.data || avui(), ref: ('XF-' + j.id).toUpperCase().slice(0, 35), usat: false, enLinia: true };
  }
  return j;
}
function pintaInscripcions(v) {
  const l = campanyes();
  posa(v,
    !v2() ? el('p', { class: 'avis-club' }, ic('info'), T('Cal actualitzar el servidor del club (Ajustos).')) : null,
    el('div', { class: 'fila', style: 'justify-content:space-between;align-items:center' }, el('h2', {}, T('Campanyes')), v2() ? boto(T('Inscripció nova'), 'mes', () => editaCampanya(null), 'sec petit') : null),
    l.length ? el('div', { class: 'llista' }, l.map(x => el('div', { class: 'item' },
      x.tipus && x.tipus !== 'temporada'
        ? el('div', { class: 'cos clic', onclick: () => veuCampanya(x) }, el('b', {}, x.nom), el('small', { class: 'gris' }, [T(TIPUS_CAMP2[x.tipus]), x.dates, T('{n} inscrits', { n: (x.inscrits || []).length })].filter(Boolean).join(' · ')))
        : el('div', { class: 'cos clic', onclick: () => editaCampanya(x) }, el('b', {}, x.nom), el('small', { class: 'gris' }, [x.equip ? etiquetaEquip(C.equips.find(t => t.id === x.equip) || D) : T('Tot el club'), x.iban ? T('amb domiciliació') : null].filter(Boolean).join(' · '))),
      el('span', { class: 'xip ' + (x.obert ? 'verd' : '') }, x.obert ? T('Oberta') : T('Tancada')),
      x.obert ? boto('', 'comparteix', () => comparteixCampanya(x), 'sec petit') : null,
      boto(x.obert ? T('Tanca') : T('Obre'), null, async () => {
        try { await XC.obreCampanya(S, x.id, !x.obert); x.obert = !x.obert; desa(); pintaClubG(); } catch (e) { avis(textError(e)); }
      }, 'sec petit')))) : el('p', { class: 'ajuda petit' }, T('Encara no n\'hi ha cap.')),
    el('div', { class: 'fila', style: 'justify-content:space-between;align-items:center' }, el('h2', {}, T('Rebudes'), rebudes ? ' ' : '', rebudes ? el('span', { class: 'compte' }, String(rebudes.length)) : null),
      el('div', { class: 'fila' }, rebudes && rebudes.filter(x => !x.err).length > 1 ? boto(T('Afegeix-les totes'), 'ok', acceptaTotes, 'petit') : null,
        v2() ? boto(T('Mira-les'), 'canvi', carregaInscripcions, 'sec petit') : null)),
    rebudes === null ? el('p', { class: 'ajuda petit' }, T('Toca «Mira-les» per baixar-les del servidor del club.'))
      : !rebudes.length ? el('p', { class: 'ajuda petit' }, T('No n\'hi ha cap de pendent.'))
        : el('div', { class: 'llista' }, rebudes.map(x => x.err ? el('div', { class: 'item' }, el('span', { class: 'cos gris' }, T('No es pot llegir (campanya esborrada).')),
          boto(T('Descarta'), 'paperera', async () => { await XC.esborraInscripcions(S, [x.id]).catch(() => {}); rebudes = rebudes.filter(y => y !== x); pintaClubG(); }, 'sec petit'))
          : el('div', { class: 'item ins-rebuda' },
            el('div', { class: 'cos' }, el('b', {}, (x.d.jugador || {}).nom || '?'),
              el('small', { class: 'gris' }, [(x.d.jugador || {}).naixement ? dataCurta(x.d.jugador.naixement) + ' ' + x.d.jugador.naixement.slice(0, 4) : null, (x.d.familia || {}).tutor, (x.d.familia || {}).telefon, x.cp.nom].filter(Boolean).join(' · ')),
              (x.d.jugador || {}).salut ? el('small', {}, T('Salut: {s}', { s: x.d.jugador.salut })) : null,
              x.d.mandat ? el('small', { class: 'verd-t' }, T('Amb domiciliació')) : null),
            boto(T('Afegeix-lo'), 'ok', () => acceptaInscripcio(x), 'petit'),
            boto('', 'paperera', async () => {
              if (!await confirma(T('Descarta'), T('S\'esborrarà la inscripció de {n}.', { n: (x.d.jugador || {}).nom || '' }), T('Descarta'), true)) return;
              try { await XC.esborraInscripcions(S, [x.id]); rebudes = rebudes.filter(y => y !== x); pintaClubG(); } catch (e) { avis(textError(e)); }
            }, 'sec petit')))));
}

// ------------------------------------------------------------------ formulari d'inscripció (la família, sense usuari)
let INS = null;
function formulariObert() {
  const h = new URLSearchParams(location.hash.slice(1));
  if (!h.get('ins') || !h.get('c') || !h.get('k')) return false;
  INS = { url: XC.adreca(h.get('ins')), c: h.get('c'), k: h.get('k'), club: h.get('n') || '', nom: h.get('t') || '', iban: h.get('i') === '1', y: h.get('y') || '', fet: false, estat: null, pont: h.get('p') || '' };
  history.replaceState(null, '', location.pathname + location.search);
  pontsAlDia();
  XC.estatCampanya(INS.url, INS.c).then(r => { INS.estat = r.obert ? 'oberta' : 'tancada'; INS.info = r.info || null; INS.ocupades = r.ocupades || {}; if (vista === 'inscripcio') pintaInscripcio(); }, () => { INS.estat = 'error'; if (vista === 'inscripcio') pintaInscripcio(); });
  return true;
}
function pintaInscripcio() {
  const v = $('#v-inscripcio');
  if (!INS) { mostra('partit'); return; }
  // 2.18: el nom del club el porta l'enllaç (qualsevol en pot fer un): es diu clarament a quin servidor van les dades
  const host = (() => { try { return new URL(INS.url).host; } catch (e) { return '?'; } })();
  const cap = el('div', { class: 'targeta' }, el('h2', { style: 'margin:0' }, T('Inscripció')), el('div', { class: 'gris' }, [INS.club, INS.nom].filter(Boolean).join(' · ')),
    el('p', { class: 'ajuda petit', style: 'margin:8px 0 0' }, ic('cadenat'), ' ', T('Les dades s\'envien xifrades al servidor {h}. Ompliu-lo només si l\'enllaç us l\'ha enviat el club per un canal de confiança.', { h: host })));
  const surt = boto(T('Tanca'), null, () => { INS = null; mostra(teDadesPropies() ? 'club' : FAM.length ? 'familia' : 'partit'); }, 'sec petit');
  if (INS.fet) {
    posa(v, cap, el('div', { class: 'buit' }, ic('ok'), T('Inscripció enviada. El club es posarà en contacte amb vosaltres.')),
      INS.espera && INS.espera.length ? el('p', { class: 'avis-club' }, ic('info'), T('Ara mateix no queden places a: {l}. Sou a la llista d\'espera i el club us dirà alguna cosa.', { l: INS.espera.join(', ') })) : null, surt);
    return;
  }
  if (INS.estat === 'tancada') { posa(v, cap, el('p', { class: 'avis-club' }, ic('info'), T('Aquestes inscripcions ja estan tancades. Parleu amb el club.')), surt); return; }
  if (INS.y && INS.y !== 'temporada') {
    if (INS.info && INS.info.tipus === INS.y) { pintaInscripcio2(v, cap, surt); return; }
    posa(v, cap, INS.estat === 'error' ? el('p', { class: 'avis-club' }, ic('info'), T('No s\'ha pogut connectar amb el club. Torna-ho a provar d\'aquí a una estona.')) : el('div', { class: 'buit' }, ic('rellotge'), T('Carregant...')), surt);
    return;
  }
  const i = (o) => el('input', o);
  const f = {
    nom: i({ maxlength: 60, autocomplete: 'off' }), neix: i({ type: 'date' }), dni: i({ maxlength: 12, autocapitalize: 'characters' }), talla: i({ maxlength: 6, placeholder: T('p. ex. 10, S, M') }),
    salut: el('textarea', { rows: 2, maxlength: 300, placeholder: T('Al·lèrgies, medicació, res a destacar...') }),
    tutor: i({ maxlength: 60, autocomplete: 'name' }), tel: i({ type: 'tel', maxlength: 20, autocomplete: 'tel' }), correu: i({ type: 'email', maxlength: 80, autocomplete: 'email' }), adreca: i({ maxlength: 120, autocomplete: 'street-address' }),
    titular: i({ maxlength: 70 }), iban: i({ maxlength: 42, placeholder: 'ES00 0000 0000 0000 0000 0000', autocapitalize: 'characters', spellcheck: 'false' }),
    mandat: i({ type: 'checkbox' }), priv: i({ type: 'checkbox' }),
  };
  let imatge = '';
  const seg = el('div', { class: 'segments' }, [['si', T('Sí')], ['no', T('No')]].map(([k, t]) =>
    el('button', { type: 'button', onclick: ev => { imatge = k; seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === ev.currentTarget)); } }, t)));
  const okIban = el('small', { class: 'gris' });
  f.iban.oninput = () => { const x = f.iban.value.trim(); okIban.textContent = !x ? '' : G.ibanValid(x) ? T('IBAN correcte') : T('Aquest IBAN no és correcte'); okIban.className = !x ? 'gris' : G.ibanValid(x) ? 'verd-t' : 'sinc-error'; };
  const envia = async () => {
    if (!f.nom.value.trim() || !f.neix.value || !f.tutor.value.trim() || !f.tel.value.trim()) { avis(T('Omple el nom, la data de naixement, el nom de la família i el telèfon.')); return; }
    if (!imatge) { avis(T('Digues si autoritzeu les fotos.')); return; }
    let mandat = null;
    if (INS.iban && f.iban.value.trim()) {
      if (!G.ibanValid(f.iban.value)) { avis(T('Aquest IBAN no és correcte')); return; }
      if (!f.mandat.checked) { avis(T('Per domiciliar les quotes cal acceptar el mandat SEPA.')); return; }
      mandat = { titular: f.titular.value.trim() || f.tutor.value.trim(), iban: G.netIban(f.iban.value), data: avui(), acceptat: true };
    }
    if (!f.priv.checked) { avis(T('Cal acceptar que el club tracti aquestes dades.')); return; }
    const obj = { v: 1, quan: Date.now(), jugador: { nom: f.nom.value.trim(), naixement: f.neix.value, dni: f.dni.value.trim(), talla: f.talla.value.trim(), salut: f.salut.value.trim() },
      familia: { tutor: f.tutor.value.trim(), telefon: f.tel.value.trim(), correu: f.correu.value.trim(), adreca: f.adreca.value.trim() }, imatge, mandat };
    const pr = progres(T('Enviant la inscripció'));
    try { await XC.enviaInscripcio(INS.url, INS.c, INS.k, obj); INS.fet = true; pr.tanca(); pintaInscripcio(); window.scrollTo(0, 0); }
    catch (e) { pr.tanca(); avis(e.codi === 'campanya-tancada' ? T('Aquestes inscripcions ja estan tancades. Parleu amb el club.') : e.codi === 'massa-intents' ? T('Massa enviaments des d\'aquí. Torna-ho a provar d\'aquí a una hora.') : textError(e)); }
  };
  posa(v, cap,
    INS.estat === 'error' ? el('p', { class: 'avis-club' }, ic('info'), T('No s\'ha pogut connectar amb el club. Pots omplir-la igualment i enviar-la quan tinguis connexió.')) : null,
    el('h2', {}, T('Jugador o jugadora')),
    el('div', { class: 'targeta' }, campF(T('Nom i cognoms'), f.nom), el('div', { class: 'camps' }, campF(T('Data de naixement'), f.neix), campF(T('DNI o NIE (si en té)'), f.dni)),
      campF(T('Talla de roba'), f.talla), campF(T('Salut'), f.salut)),
    el('h2', {}, T('Família')),
    el('div', { class: 'targeta' }, campF(T('Pare, mare o tutor'), f.tutor), el('div', { class: 'camps' }, campF(T('Telèfon'), f.tel), campF(T('Correu'), f.correu)), campF(T('Adreça'), f.adreca)),
    el('h2', {}, T('Autoritzacions')),
    el('div', { class: 'targeta' }, el('div', { class: 'camp' }, el('label', {}, T('Autoritzeu que surti en fotos i vídeos del club?')), seg)),
    INS.iban ? el('h2', {}, T('Domiciliació de les quotes')) : null,
    INS.iban ? el('div', { class: 'targeta' }, campF(T('Titular del compte'), f.titular), el('div', { class: 'camp' }, el('label', {}, 'IBAN'), f.iban, okIban),
      el('label', { class: 'check-fila' }, f.mandat, el('span', { class: 'cos petit' }, T('Autoritzo el club a enviar ordres al meu banc per carregar les quotes al compte, i el banc a carregar-les (mandat SEPA bàsic). Puc demanar la devolució al banc durant les 8 setmanes següents al càrrec.'))),
      el('small', { class: 'gris' }, T('Si no voleu domiciliar, deixeu-ho en blanc.'))) : null,
    el('div', { class: 'targeta' }, el('label', { class: 'check-fila' }, f.priv, el('span', { class: 'cos petit' }, T('Accepto que el club tracti aquestes dades per gestionar l\'activitat esportiva. S\'envien xifrades al servidor del club i només les pot llegir la junta.'))),
      el('button', { class: 'enllac petit', type: 'button', onclick: () => privacitatClub({ nom: INS.club, pont: INS.pont }) }, T('Més informació sobre les dades'))),
    el('div', { class: 'botons' }, boto(T('Envia la inscripció'), 'ok', envia), surt));
}

// ------------------------------------------------------------------ calendari de la FCF
function transportFcf() {
  if (window.XEscriptori && window.XEscriptori.fcf) return r => window.XEscriptori.fcf(r);
  const cap = window.Capacitor, H = cap && cap.Plugins && cap.Plugins.CapacitorHttp;
  if (H && cap.isNativePlatform && cap.isNativePlatform()) return async r => {
    const pag = /^\/ca\//.test(r);
    const x = await H.request({ url: 'https://www.fcf.cat' + r, method: 'GET', headers: { Accept: pag ? 'text/html' : 'application/json' } });
    // la FCF té una protecció contra robots: si respon amb el repte (202), no s'insisteix
    if (x.status === 202 || x.status >= 400) throw new Error('fcf-bloqueig');
    if (pag) { const d = G.dadesPaginaEquip(typeof x.data === 'string' ? x.data : ''); if (!d) throw new Error('fcf-bloqueig'); return d; }
    return typeof x.data === 'string' ? JSON.parse(x.data) : x.data;
  };
  if (v2()) return XC.fcfPerServidor(S);
  return null;
}
// de l'adreça de la pàgina de la FCF al grup (temporada -> competició -> grup)
async function grupFcf(fcf, ruta) {
  const temps = await fcf('/api/competition/temporadas');
  const tm = temps.find(x => x.label === ruta.temporada);
  if (!tm) throw new Error('temporada');
  for (const d of await fcf('/api/competition/disciplines')) {
    const comps = await fcf(`/api/competition/competicions?disciplinaId=${d.value}&temporada=${tm.value}`);
    const c = (comps || []).find(x => G.slug(x.label) === ruta.competicio);
    if (!c) continue;
    const grups = await fcf(`/api/competition/grupos?competicioId=${c.value}&temporada=${tm.value}`);
    const g = (grups || []).find(x => x.grupoUrl === ruta.grup) || (grups || []).find(x => G.slug(x.label) === ruta.grup);
    if (g) return g.value;
  }
  throw new Error('grup');
}
// «U.E. INVENTADA "A"», «U.E. Inventada A» i «U.E. Inventada» són el mateix rival
const mateixRival = (a, b) => { const n = x => G.slug(x).replace(/-[a-h]$/, ''); return !!a && !!b && n(a) === n(b); };
async function importaFcf() {
  const fcf = transportFcf();
  const desat = D.equip.fcf;
  const url = el('input', { value: (desat && desat.url) || '', placeholder: 'https://www.fcf.cat/ca/competicio/…/grup-1/calendari', autocapitalize: 'none', spellcheck: 'false' });
  const text = el('textarea', { rows: 5, placeholder: T('…o copia el text de la pàgina de resultats de la jornada i enganxa\'l aquí.') });
  // el fitxer .ics de la FCF («Exportar ICS»): tots els partits de la temporada (sense resultats)
  let ics = '';
  const fitxer = el('input', { type: 'file', accept: '.ics,text/calendar', hidden: true, multiple: C.equips.filter(t => !t.buit).length > 1 });
  const nomIcs = el('small', { class: 'gris' });
  fitxer.onchange = async () => {
    const fs = [...fitxer.files];
    if (fs.length > 1) { const f = fitxer.closest('.dialeg-fons'); if (f) f.querySelector('.dialeg-cap .boto-ic').click(); importaIcsClub(fs); return; }
    const f = fs[0]; if (!f) return; ics = await f.text(); nomIcs.textContent = f.name + ' · ' + T('{n} partits', { n: G.llegeixIcsFcf(ics).length });
  };
  const cos = el('div', {},
    el('p', { class: 'ajuda' }, T('Ves a fcf.cat → Competició i obre el grup de l\'equip. Copia el text de la pàgina de resultats (o del calendari) i enganxa\'l aquí: s\'afegeixen els partits nous, els canvis i els resultats.')),
    campF(T('Text'), text),
    el('div', { class: 'fila', style: 'align-items:center;gap:10px;margin:4px 0 10px' }, el('label', { class: 'b sec petit' }, ic('puja'), el('span', {}, T('Obre el fitxer .ics')), fitxer), nomIcs),
    el('p', { class: 'ajuda petit' }, T('A la pàgina de l\'equip a fcf.cat, «Exportar ICS» baixa tots els partits de la temporada (els jugats i els que queden, sense resultats).'),
      C.equips.filter(t => !t.buit).length > 1 ? ' ' + T('Pots obrir els de tots els equips alhora.') : ''),
    fcf ? campF(T('O bé l\'adreça de la pàgina del grup'), url) : null);
  const r = await dialeg(T('Calendari de la FCF'), cos, [[T('Cancel·la'), false], [T('Continua'), true]]);
  if (!r) return;
  let partits = [], equips = [], codi = null, grup = null;
  const pr = progres(T('Llegint el calendari de la FCF'));
  try {
    const ruta = G.rutaFcf(url.value);
    const usaDesat = desat && desat.grup && url.value.trim() === (desat.url || '');
    if (!ics && /BEGIN:VCALENDAR/i.test(text.value)) ics = text.value;
    if (ics) {
      const l = G.llegeixIcsFcf(ics);
      equips = [...new Set(l.flatMap(p => [p.casa, p.fora]))].sort().map(n => ({ cod: n, nom: n }));
      partits = { text: l, ics: true };
    } else if (fcf && !text.value.trim() && (ruta || usaDesat)) {
      grup = usaDesat ? desat.grup : await grupFcf(fcf, ruta);
      const json = await fcf('/api/competition/partidos?grupId=' + grup);
      equips = G.equipsFcf(json);
      partits = { json };
    } else if (text.value.trim()) {
      const l = G.llegeixTextFcf(text.value);
      const noms = [...new Set(l.flatMap(p => [p.casa, p.fora]))].sort();
      equips = noms.map(n => ({ cod: n, nom: n }));
      partits = { text: l };
    } else { pr.tanca(); avis(T('Posa l\'adreça de la pàgina o enganxa el text.')); return; }
  } catch (e) { pr.tanca(); avis(e.message === 'grup' || e.message === 'temporada' ? T('No trobo aquest grup a la FCF. Revisa l\'adreça.') : esBloqueig(e) ? T('La FCF no deixa llegir les dades des d\'aquí. Copia el text de la pàgina de resultats o del calendari i enganxa\'l.') : textError(e)); return; }
  pr.tanca();
  if (!equips.length) { avis(T('No hi he trobat cap partit.')); return; }
  const millor = (desat && equips.find(e => e.cod === desat.equip)) || G.millorEquip(equips, C.club.nom, D.equip.nom + ' ' + D.equip.categoria);
  const sel = el('select', {}, equips.map(e => el('option', { value: e.cod, selected: millor && e.cod === millor.cod }, e.nom)));
  if (!await dialeg(T('Quin és el nostre equip?'), el('div', {}, campF(T('Equip'), sel)), [[T('Cancel·la'), false], [T('Continua'), true]])) return;
  codi = sel.value;
  const nomFcf = (equips.find(e => e.cod === codi) || {}).nom || '';
  const llista = partits.json ? G.partitsFcf(partits.json, codi)
    : partits.text.filter(p => p.casa === codi || p.fora === codi).map(p => ({ acta: partits.ics ? 'ics-' + G.slug(p.casa) + '-' + G.slug(p.fora) : 'txt-' + p.data + '-' + G.slug(p.casa === codi ? p.fora : p.casa), data: p.data, hora: p.hora, casa: p.casa === codi, rival: p.casa === codi ? p.fora : p.casa, lloc: p.lloc || '',
      gols: p.gols ? (p.casa === codi ? p.gols : [p.gols[1], p.gols[0]]) : null }));
  // els resultats: als partits que ja hi són (de la FCF o posats a mà el mateix dia i amb el mateix rival)
  const delMateix = p => D.events.find(e => e.tipus === 'partit' && (e.fcf === p.acta || (e.data === p.data && mateixRival(e.rival, p.rival))));
  // del .ics: cada parella local-visitant només hi és un cop per temporada, així es veu si un partit ha canviat de dia
  if (partits.ics) for (const p of llista) {
    if (D.events.some(e => e.fcf === p.acta)) continue;
    const e = D.events.find(x => x.tipus === 'partit' && !x.partit && !(x.fcf || '').startsWith('ics-') && (x.casa !== false) === p.casa && mateixRival(x.rival, p.rival));
    if (e) e.fcf = p.acta;
  }
  const resultats = llista.filter(p => p.gols && (x => x && !x.partit && (!x.fcfGols || x.fcfGols.join() !== p.gols.join()))(delMateix(p)));
  const dif = G.diffFcf(D.events, llista);
  // (del text: un partit que ja hi era a mà, amb el mateix dia i rival, no es duplica)
  dif.nous = dif.nous.filter(p => !D.events.some(e => e.tipus === 'partit' && e.data === p.data && mateixRival(e.rival, p.rival)));
  const futurs = dif.canvis.filter(c => c.e.data >= avui() || c.p.data >= avui());
  const avisa = el('input', { type: 'checkbox', checked: true });
  const ok2 = await dialeg(nomFcf, el('div', {},
    el('p', { class: 'ajuda' }, T('{n} partits nous i {c} canvis de dia, hora o camp.', { n: dif.nous.length, c: dif.canvis.length }), resultats.length ? ' ' + T('{n} resultats nous.', { n: resultats.length }) : ''),
    dif.canvis.length ? el('div', { class: 'llista' }, dif.canvis.map(c => el('div', { class: 'item' }, el('span', { class: 'cos' }, c.p.rival, el('small', { class: 'gris' }, ' ', dataCurta(c.e.data) + (c.e.hora ? ' ' + c.e.hora : '') + ' → ' + dataCurta(c.p.data) + (c.p.hora ? ' ' + c.p.hora : '')))))) : null,
    futurs.length && v2() && teFamilies() ? el('label', { class: 'check-fila' }, avisa, el('span', { class: 'cos' }, T('Avisa les famílies dels canvis'))) : null),
  [[T('Cancel·la'), false], [dif.nous.length || dif.canvis.length || resultats.length ? T('Importa') : T('D\'acord'), true]]);
  if (!ok2 || (!dif.nous.length && !dif.canvis.length && !resultats.length)) return;
  for (const p of resultats) { const e = delMateix(p); if (e) e.fcfGols = p.gols; }
  for (const p of dif.nous) {
    const ev = { id: nouId(), tipus: 'partit', data: p.data, hora: p.hora || '', rival: p.rival, lloc: p.lloc || '', casa: p.casa, nota: p.hora || p.gols ? '' : T('Hora per confirmar'),
      convocats: p.data >= avui() ? disponibles(p.data) : [], assistencia: {}, partit: null, fcf: p.acta };
    if (p.gols) ev.fcfGols = p.gols;
    D.events.push(ev);
  }
  for (const c of dif.canvis) Object.assign(c.e, { data: c.p.data, hora: c.p.hora || c.e.hora, lloc: c.p.lloc || c.e.lloc, nota: c.p.hora && c.e.nota === T('Hora per confirmar') ? '' : c.e.nota });
  D.equip.fcf = partits.json ? { ...(desat || {}), url: url.value.trim(), grup, equip: codi, nom: nomFcf } : { ...(desat || {}), nom: nomFcf };
  desa(); pintaCalendari();
  avis(T('{n} partits nous i {c} canvis.', { n: dif.nous.length, c: dif.canvis.length }) + (resultats.length ? ' ' + T('{n} resultats nous.', { n: resultats.length }) : ''));
  if (avisa.checked && futurs.length && v2() && teFamilies()) for (const c of futurs) await avisaEvent(c.e, true);
}

// ================================================================== 2.4: EL CLUB DE LA FCF, CLASSIFICACIÓ, COMUNICATS, COTXES, PANELL I TEMPORADA NOVA
// La FCF publica a fcf.cat el club, els equips, els jugadors (només el nom), el cos tècnic, la directiva, les equipacions i els horaris.
// La seva web té una protecció contra robots: si l'app no hi pot llegir directament, es fa amb les pàgines que la persona
// desa o copia des del seu navegador (mai no es salta la protecció).
const v3 = () => !!S && (SINC.versio || 0) >= 3;
const encQ = t => encodeURIComponent(t).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
// «SEGONA DIVISIÓ ALEVÍ S12» + «A» -> «Aleví S12 A» (com «Enganxa la llista d'equips»)
const etiqFcf = (cat, lletra) => (curt(titol(cat)) + (lletra ? ' ' + lletra : '')).trim();
const titolClub = n => titol(n).replace(/\b(c|u|a|s|f|e|d|p)\.(\w)\./gi, (m) => m.toUpperCase());
const trobaEquipFcf = d => C.equips.find(t => !t.buit && d.slug && t.equip.fcf && t.equip.fcf.slug === d.slug)
  || C.equips.find(t => !t.buit && (t.equip.categoria || '').toLowerCase() === etiqFcf(d.categoria, d.lletra).toLowerCase());
const mesMinuts = (h, m) => { const x = G.minuts(h) + m; return String(Math.floor(x / 60) % 24).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); };
async function escutFcf(url) {
  try {
    const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 8000);
    const r = await fetch(url, { signal: ac.signal }); clearTimeout(tm);
    if (!r.ok) return null;
    const b = await r.blob();
    if (!/^image\//.test(b.type) || b.size > 400000) return null;
    return await new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = () => ok(null); f.readAsDataURL(b); });
  } catch (e) { return null; }
}
// les dades que la FCF no deixa llegir des d'aquí: es diu a la persona com fer-ho
const esBloqueig = e => !!e && (e instanceof SyntaxError || /fcf-(bloqueig|format|202|403|405|429)/.test(String(e.codi || e.message || '')));
async function importaClubFcf() {
  if (!potGestionar()) return;
  const R = { club: null, equips: [] };
  const fcf = transportFcf();
  const estat = el('div', { class: 'llista fcf-recull' });
  const pintaEstat = () => posa(estat, !R.club && !R.equips.length ? el('p', { class: 'ajuda petit' }, T('Encara no hi ha res.')) : [
    R.club ? el('div', { class: 'item' }, ic('escut'), el('div', { class: 'cos' }, el('b', {}, titolClub(R.club.nom) || T('Club')),
      el('small', { class: 'gris' }, [T('{n} equips', { n: R.club.equips.length }), R.club.directiva.length ? T('directiva: {n}', { n: R.club.directiva.length }) : null].filter(Boolean).join(' · ')))) : null,
    R.equips.map(d => el('div', { class: 'item' }, ic('plantilla'), el('div', { class: 'cos' }, el('b', {}, etiqFcf(d.categoria, d.lletra)),
      el('small', { class: 'gris' }, [T('{n} jugadors', { n: d.jugadors.length }), d.tecnics.length ? T('{n} tècnics', { n: d.tecnics.length }) : null, d.kits.length ? T('equipació') : null, d.horaris.entrenos.length ? T('horaris') : null].filter(Boolean).join(' · ')))))]);
  const afegeix = d => {
    if (!d) return false;
    if (d.tipus === 'club') R.club = d;
    else { const k = etiqFcf(d.categoria, d.lletra).toLowerCase(); R.equips = R.equips.filter(x => etiqFcf(x.categoria, x.lletra).toLowerCase() !== k); R.equips.push(d); }
    pintaEstat(); return true;
  };
  const llegeixFitxer = async f => {
    const t = await f.text();
    let d = G.deHtmlFcf(t);
    if (!d) d = G.deTextFcf(G.textDeHtml(t));
    return afegeix(d);
  };
  const fitxers = el('input', { type: 'file', accept: '.html,.htm,text/html', multiple: true, hidden: true, onchange: async ev => {
    const l = [...ev.target.files]; ev.target.value = '';
    let mal = 0;
    for (const f of l) if (!await llegeixFitxer(f)) mal++;
    if (mal) avis(T('{n} fitxers no són pàgines d\'un club o d\'un equip de fcf.cat.', { n: mal }));
  } });
  const text = el('textarea', { rows: 4, placeholder: T('Enganxa aquí el text de la pàgina del club o d\'un equip') });
  const afegeixText = () => { if (!text.value.trim()) return; if (afegeix(G.deTextFcf(text.value))) { text.value = ''; text.focus(); } else avis(T('No he reconegut la pàgina: copia-la sencera (la del club o la d\'un equip).')); };
  const cerca = el('input', { value: C.club.nom || '', maxlength: 60, placeholder: T('Nom del club') });
  const busca = async () => {
    const q = cerca.value.trim();
    if (q.length < 2) return;
    const pr = progres(T('Buscant a la FCF'));
    try {
      const l = ((await fcf('/api/clubs/search?q=' + encQ(q))) || {}).data || [];
      const clubs = [...new Map(l.map(x => [String(x.codclub), { codi: String(x.codclub), nom: x.nombre_club, slug: x.nombre_club_url || x.slug }])).values()];
      pr.tanca();
      if (!clubs.length) { avis(T('No he trobat cap club amb aquest nom.')); return; }
      let c = clubs[0];
      if (clubs.length > 1) {
        const sel = el('select', {}, clubs.map(x => el('option', { value: x.codi }, titolClub(x.nom))));
        if (!await dialeg(T('Quin és el teu club?'), el('div', {}, campF(T('Club'), sel)), [[T('Cancel·la'), false], [T('Continua'), true]])) return;
        c = clubs.find(x => x.codi === sel.value);
      }
      const pr2 = progres(T('Llegint el club a la FCF'));
      try {
        const dc = ((await fcf('/api/clubs/' + c.codi)) || {}).data;
        if (!dc || !dc.info) throw new Error('fcf-format');
        const club = afegeix(G.clubDeFcf(dc)) && R.club;
        const slugClub = club.slug || c.slug;
        for (let i = 0; i < club.equips.length; i++) {
          const t = club.equips[i];
          if (!t.slug) continue;
          pr2.diu(T('Equip {i} de {n}: {e}', { i: i + 1, n: club.equips.length, e: etiqFcf(t.categoria, t.lletra) }));
          const d = await fcf('/ca/clubs/' + slugClub + '/categories/' + t.slug);
          if (d && (d.players || d.staff)) afegeix({ ...G.equipDeFcf(d), slug: t.slug, categoria: (d.info && d.info.CATEGORIA_EQUIPO) || t.categoria, lletra: t.lletra });
        }
        pr2.tanca();
      } catch (e) { pr2.tanca(); throw e; }
    } catch (e) { pr.tanca(); avis(esBloqueig(e) ? T('La FCF no deixa llegir les dades des d\'aquí. Fes-ho amb les pàgines desades o copiant-ne el text.') : textError(e)); }
  };
  pintaEstat();
  const cos = el('div', {},
    el('p', { class: 'ajuda' }, T('Omple el club amb les dades públiques de la FCF: equips i categories, jugadors, cos tècnic, directiva, equipacions i horaris. No s\'esborra res del que ja tens.')),
    fcf && (!S || v3() || window.XEscriptori || esApk) ? el('div', { class: 'fila fcf-cerca' }, campF(T('Busca el club a la FCF'), cerca), boto(T('Busca'), null, busca, 'sec')) : null,
    el('ol', { class: 'passos-fcf' },
      el('li', {}, T('Obre fcf.cat → Clubs i busca el teu club.')),
      el('li', {}, T('A l\'ordinador: desa la pàgina del club i la de cada equip (Ctrl+S) i obre-les aquí totes alhora.')),
      el('li', {}, T('Al mòbil: copia tot el text de cada pàgina (la del club i la de cada equip) i enganxa\'l aquí, d\'una en una.'))),
    el('div', { class: 'botons' }, el('label', { class: 'b sec petit' }, ic('puja'), el('span', {}, T('Obre les pàgines desades')), fitxers)),
    campF(T('Text de la pàgina'), text),
    el('div', { class: 'botons' }, boto(T('Afegeix el text'), 'mes', afegeixText, 'sec petit')),
    el('div', { class: 'etiq', style: 'margin-top:12px' }, T('Recollit')), estat,
    el('p', { class: 'ajuda petit privat' }, ic('cadenat'), T('La FCF només hi publica el nom dels jugadors. Les dates de naixement, els telèfons i els dorsals els poseu vosaltres (o les famílies amb la inscripció en línia).')));
  const r = await dialeg(T('Importa el club de la FCF'), cos, [[T('Cancel·la'), false], [T('Continua'), true]]);
  if (!r) return;
  if (!R.club && !R.equips.length) { avis(T('No hi ha res per importar.')); return; }
  await aplicaClubFcf(R);
}
// què es farà, i es fa
async function aplicaClubFcf(R) {
  const llista = [];
  const vistos = new Set();
  for (const d of [...R.equips, ...(R.club ? R.club.equips : [])]) {
    const k = etiqFcf(d.categoria, d.lletra).toLowerCase();
    if (!k || vistos.has(k)) continue;
    vistos.add(k); llista.push(d);
  }
  const nousEq = llista.filter(d => !trobaEquipFcf(d));
  let nj = 0, np = 0, nt = 0;
  for (const d of R.equips) {
    const t = trobaEquipFcf(d);
    nj += G.jugadorsNous(t ? t.jugadors : [], d.jugadors).length;
    nt += d.tecnics.length;
    np += G.diffFcf(t ? t.events : [], partitsDeFcf(d)).nous.length;
  }
  const ck = (text, si) => { const i = el('input', { type: 'checkbox', checked: si }); return [i, el('label', { class: 'check-fila' }, i, el('span', { class: 'cos' }, text))]; };
  const [cJug, lJug] = ck(T('Afegeix els jugadors ({n})', { n: nj }), true);
  const [cTec, lTec] = ck(T('Cos tècnic, equipacions i horaris'), true);
  const [cQua, lQua] = ck(T('Els entrenaments al quadrant de camps'), true);
  const [cPar, lPar] = ck(T('Els partits al calendari ({n})', { n: np }), true);
  const [cDir, lDir] = ck(T('La directiva a la fitxa del club ({n})', { n: R.club ? R.club.directiva.length : 0 }), true);
  const ok = await dialeg(T('Importa el club de la FCF'), el('div', {},
    el('p', { class: 'ajuda' }, nousEq.length ? T('Es crearan {n} equips nous: {l}.', { n: nousEq.length, l: nousEq.map(d => etiqFcf(d.categoria, d.lletra)).join(', ') }) : T('Tots els equips ja hi són.')),
    nj ? lJug : null, nt ? lTec : null, R.equips.some(d => d.horaris.entrenos.length) ? lQua : null, np ? lPar : null, R.club && R.club.directiva.length ? lDir : null,
    el('p', { class: 'ajuda petit' }, T('Els jugadors que ja hi són no es dupliquen ni es toquen.'))), [[T('Cancel·la'), false], [T('Importa'), true]]);
  if (!ok) return;
  const pr = progres(T('Important el club'));
  const res = { equips: 0, jugadors: 0, partits: 0, franges: 0, resultats: 0, canvis: 0 };
  if (R.club) {
    const c = R.club;
    if (!C.club.nom && c.nom) C.club.nom = titolClub(c.nom);
    C.club.fcf = { ...(C.club.fcf || {}), codi: c.codi || (C.club.fcf || {}).codi || '', slug: c.slug || (C.club.fcf || {}).slug || '', localitat: c.localitat, delegacio: c.delegacio };
    if (cDir.checked && c.directiva.length) C.club.directiva = c.directiva;
    if (!C.club.escut && c.escut) { pr.diu(T('Escut')); const e = await escutFcf(c.escut); if (e) C.club.escut = e; }
  }
  const buitInicial = C.equips.length === 1 && !D.jugadors.length && !D.events.length && !D.equip.categoria;
  for (const d of llista) {
    if (trobaEquipFcf(d)) continue;
    const cat = etiqFcf(d.categoria, d.lletra);
    const nou = equipBuit({ categoria: cat, nom: C.club.nom || '', ...perDefecte(cat) });
    if (buitInicial && !res.equips) { Object.assign(D.equip, nou.equip); delete D.buit; } else { nou.o = ordreNou(); C.equips.push(nou); }
    res.equips++;
  }
  for (const d of llista) { const t = trobaEquipFcf(d); if (t && d.slug) t.equip.fcf = { ...(t.equip.fcf || {}), slug: d.slug }; }
  for (const d of R.equips) {
    const t = trobaEquipFcf(d);
    if (!t) continue;
    pr.diu(etiquetaEquip(t));
    t.equip.fcf = { ...(t.equip.fcf || {}), slug: d.slug || (t.equip.fcf || {}).slug || '', nom: d.nom || (t.equip.fcf || {}).nom || '',
      ...(d.grup ? { grup: d.grup } : {}), ...(d.cod ? { equip: d.cod } : {}) };
    if (cJug.checked) for (const n of G.jugadorsNous(t.jugadors, d.jugadors)) { t.jugadors.push({ id: nouId(), nom: n === n.toUpperCase() ? G.nomPersona(n) : n, dorsal: '', pos: '', fcf: true }); res.jugadors++; }
    if (cTec.checked) {
      if (d.tecnics.length) t.equip.tecnics = d.tecnics;
      if (d.kits.length) t.equip.kits = d.kits;
      if (d.horaris.partit) t.equip.horariPartit = d.horaris.partit;
    }
    if (cQua.checked) for (const en of d.horaris.entrenos) {
      if (C.camps.quadre.some(f => f.equip === t.id && +f.dia === en.dia)) continue;
      let camp = en.camp ? C.camps.inst.camps.find(c => G.slug(c.nom) === G.slug(titol(en.camp))) : null;
      if (!camp && en.camp) { camp = { id: nouId(), nom: titol(en.camp), parts: 2 }; C.camps.inst.camps.push(camp); }
      C.camps.quadre.push({ id: nouId(), dia: en.dia, inici: en.hora, fi: mesMinuts(en.hora, 90), equip: t.id, etiqueta: etiquetaEquip(t), camp: camp ? camp.id : '', part: 0, vestidor: '' });
      res.franges++;
    }
    if (cPar.checked) { const x = aplicaPartitsFcf(t, partitsDeFcf(d)); res.partits += x.nous; res.resultats += x.resultats; res.canvis += x.canvis; }
  }
  pr.tanca();
  desa(); pintaCap();
  mostra('club');
  avis(T('Importat: {e} equips nous, {j} jugadors, {p} partits i {f} entrenaments al quadrant.', { e: res.equips, j: res.jugadors, p: res.partits, f: res.franges })
    + (res.resultats || res.canvis ? ' ' + T('{r} resultats i {c} canvis de dia o hora.', { r: res.resultats, c: res.canvis }) : ''));
}
// els partits d'un equip de la FCF (de la pàgina desada: amb el codi de l'equip o de la llista visible)
const partitsDeFcf = d => (d.cod && d.partits && d.partits.length ? G.partitsFcf({ partidos: { a: d.partits } }, d.cod) : d.llista || []);
// posa els partits de la FCF a un equip: els nous, els canvis de dia o d'hora (dels que no s'han jugat) i els resultats
function aplicaPartitsFcf(t, llista) {
  const res = { nous: 0, canvis: 0, resultats: 0 };
  // els que ja hi eren (posats a mà el mateix dia i amb el mateix rival, o el mateix rival a casa o a fora si ve del .ics): s'hi lliga l'acta
  for (const p of llista) {
    if (t.events.some(e => e.fcf === p.acta)) continue;
    const e = t.events.find(x => x.tipus === 'partit' && !x.fcf && mateixRival(x.rival, p.rival) && (x.data === p.data || (p.acta.startsWith('ics-') && (x.casa !== false) === p.casa && !x.partit)));
    if (e) e.fcf = p.acta;
  }
  const dif = G.diffFcf(t.events, llista);
  for (const p of dif.nous) {
    const ev = { id: nouId(), tipus: 'partit', data: p.data, hora: p.hora || '', rival: titol(p.rival), lloc: p.lloc ? titol(p.lloc) : '', casa: p.casa, nota: p.hora || p.gols ? '' : T('Hora per confirmar'),
      convocats: p.data >= avui() ? t.jugadors.filter(j => !deBaixa(j, p.data)).map(j => j.id) : [], assistencia: {}, partit: null, fcf: p.acta };
    if (p.gols) ev.fcfGols = p.gols;
    t.events.push(ev); res.nous++;
  }
  for (const c of dif.canvis) { Object.assign(c.e, { data: c.p.data, hora: c.p.hora || c.e.hora, lloc: c.p.lloc ? titol(c.p.lloc) : c.e.lloc }); delete c.e.avisat; res.canvis++; }
  for (const p of llista) {
    const e = t.events.find(x => x.fcf === p.acta);
    if (e && p.gols && !e.partit && (!e.fcfGols || e.fcfGols.join() !== p.gols.join())) { e.fcfGols = p.gols; res.resultats++; }
  }
  return res;
}
// molts .ics de la FCF alhora (un per equip): cada fitxer, a l'equip que s'hi assembla més (pels rivals i la lletra)
async function importaIcsClub(fitxers) {
  const reals = C.equips.filter(t => !t.buit);
  const llegits = [];
  for (const f of fitxers) { const x = G.partitsIcsFcf(await f.text()); if (x.llista.length) llegits.push({ f, ...x }); }
  if (!llegits.length) { avis(T('No hi he trobat cap partit.')); return; }
  const lletra = n => (n.match(/\s([A-H])$/) || [])[1] || '';
  const encert = (x, t) => x.llista.filter(p => t.events.some(e => e.tipus === 'partit' && mateixRival(e.rival, p.rival))).length * 2
    + (lletra(x.nostre) && new RegExp('\\s' + lletra(x.nostre) + '$').test(etiquetaEquip(t)) ? 1 : 0);
  const usats = new Set();
  const files = llegits.map(x => {
    const millor = reals.filter(t => !usats.has(t.id)).map(t => [t, encert(x, t)]).sort((a, b) => b[1] - a[1])[0];
    const tria = millor && millor[1] > 1 ? millor[0] : null;
    if (tria) usats.add(tria.id);
    const sel = el('select', {}, el('option', { value: '' }, T('No l\'importis')), reals.map(t => el('option', { value: t.id, selected: tria === t }, etiquetaEquip(t))));
    return { x, sel, node: el('div', { class: 'item' }, el('div', { class: 'cos' }, el('b', {}, x.f.name), el('small', { class: 'gris' }, x.nostre + ' · ' + T('{n} partits', { n: x.llista.length }))), sel) };
  });
  const r = await dialeg(T('Calendaris de la FCF'), el('div', {},
    el('p', { class: 'ajuda' }, T('Tria a quin equip va cada fitxer (els que la FCF anomena igual, com «A», es diferencien pels rivals).')),
    el('div', { class: 'llista ics-equips' }, files.map(x => x.node))), [[T('Cancel·la'), false], [T('Importa'), true]]);
  if (!r) return;
  const res = { nous: 0, canvis: 0, resultats: 0 };
  for (const { x, sel } of files) {
    const t = C.equips.find(q => q.id === sel.value);
    if (!t) continue;
    const y = aplicaPartitsFcf(t, x.llista);
    res.nous += y.nous; res.canvis += y.canvis;
  }
  desa(); VISTES[vista]();
  avis(T('{n} partits nous i {c} canvis.', { n: res.nous, c: res.canvis }));
}
// l'equipació, dibuixada
function kitSvg(k) {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', '0 0 40 48'); s.setAttribute('class', 'kit'); s.setAttribute('aria-hidden', 'true');
  // els colors poden arribar d'una sincronització o d'una còpia: només #rrggbb (van dins d'innerHTML)
  const col = v => /^#[0-9a-f]{6}$/i.test(String(v)) ? v : '#FFFFFF';
  const [a, b] = (k.samarreta || []).map(col).concat(['#FFFFFF', '#FFFFFF']);
  const pa = col((k.pantalo || [])[0]), mi = col((k.mitges || [])[0]);
  const id = 'k' + Math.random().toString(36).slice(2, 8);
  const pat = { barres: `<pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="4" height="8" fill="${a}"/><rect x="4" width="4" height="8" fill="${b}"/></pattern>`,
    ratlles: `<pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="4" fill="${a}"/><rect y="4" width="8" height="4" fill="${b}"/></pattern>`,
    meitats: `<linearGradient id="${id}"><stop offset="50%" stop-color="${a}"/><stop offset="50%" stop-color="${b}"/></linearGradient>`,
    banda: `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="42%" stop-color="${a}"/><stop offset="42%" stop-color="${b}"/><stop offset="58%" stop-color="${b}"/><stop offset="58%" stop-color="${a}"/></linearGradient>` }[k.dibuix];
  s.innerHTML = (pat ? `<defs>${pat}</defs>` : '') +
    `<path d="M13 2 L20 5 L27 2 L38 8 L34 16 L30 14 L30 30 L10 30 L10 14 L6 16 L2 8 Z" fill="${pat ? `url(#${id})` : a}" stroke="rgba(0,0,0,.35)" stroke-width="1"/>` +
    `<path d="M10 31 L30 31 L31 40 L21.5 40 L20 35 L18.5 40 L9 40 Z" fill="${pa}" stroke="rgba(0,0,0,.35)" stroke-width="1"/>` +
    `<rect x="11" y="42" width="6" height="5" rx="1" fill="${mi}" stroke="rgba(0,0,0,.35)" stroke-width="1"/><rect x="23" y="42" width="6" height="5" rx="1" fill="${mi}" stroke="rgba(0,0,0,.35)" stroke-width="1"/>`;
  return s;
}
// cos tècnic, equipació i horari de partit de l'equip (a Ajustos)
function fitxaFcfEquip() {
  const q = D.equip;
  if (!(q.tecnics || []).length && !(q.kits || []).length && !q.horariPartit) return null;
  return el('div', { class: 'fcf-equip' },
    (q.tecnics || []).length ? el('div', {}, el('div', { class: 'etiq' }, T('Cos tècnic')), el('div', { class: 'llista' }, q.tecnics.map(x => el('div', { class: 'item' }, el('span', { class: 'cos' }, x.nom), el('small', { class: 'gris' }, x.carrec))))) : null,
    (q.kits || []).length ? el('div', {}, el('div', { class: 'etiq' }, T('Equipacions')), el('div', { class: 'kits' }, q.kits.map(k => el('div', { class: 'kit-c' }, kitSvg(k), el('small', { class: 'gris' }, k.n === 1 ? T('1a') : k.n === 2 ? T('2a') : k.n + 'a'))))) : null,
    q.horariPartit ? el('p', { class: 'ajuda petit' }, T('Partits a casa: {d} a les {h}', { d: T(DIES[q.horariPartit.dia]).toLowerCase(), h: q.horariPartit.hora }) + (q.horariPartit.camp ? ' · ' + titol(q.horariPartit.camp) : '')) : null);
}

// ------------------------------------------------------------------ classificació i golejadors
const classificacioFcf = () => mostra('classificacio');
const taulaClassif = (cl, q = D.equip.fcf || {}) => {
    if (!cl || !cl.files.length) return null;
    const nostre = f => f.nostre || (q.nom && G.slug(f.nom) === G.slug(q.nom));
    const ple = cl.files.some(f => f.pj != null);
    return el('div', {},
      el('table', { class: 'classif' }, el('thead', {}, el('tr', {}, el('th', {}, '#'), el('th', { class: 'nom' }, T('Equip')), ple ? ['PJ', 'G', 'E', 'P', 'GF', 'GC'].map(x => el('th', {}, x)) : null, el('th', {}, T('Pts')))),
        el('tbody', {}, cl.files.map(f => el('tr', { class: nostre(f) ? 'nostre' : '' }, el('td', {}, String(f.pos)), el('td', { class: 'nom' }, titol(f.nom)),
          ple ? [f.pj, f.g, f.e, f.p, f.gf, f.gc].map(x => el('td', {}, String(x ?? ''))) : null, el('td', {}, el('b', {}, String(f.punts))))))),
      (cl.gol || []).length ? el('h2', {}, T('Golejadors del grup')) : null,
      (cl.gol || []).length ? el('div', { class: 'llista' }, cl.gol.map(g => el('div', { class: 'item' + (g.nostre ? ' actiu' : '') }, el('span', { class: 'cos' }, g.nom, el('small', { class: 'gris' }, ' ' + titol(g.equip))), el('b', {}, String(g.gols))))) : null,
      el('p', { class: 'ajuda petit' }, T('Actualitzada: {t}', { t: new Date(cl.quan).toLocaleString(L, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) })));
};
function pintaClassificacio() {
  const v = $('#v-classificacio'), q = D.equip.fcf || {}, cl = q.classif;
  const B = G.balancEquip(D.events, avui());
  const auto = transportFcf() && q.grup;
  const nomJ = id => (D.jugadors.find(j => j.id === id) || {}).nom || '?';
  const ratxa = B.ratxa.length ? el('span', { class: 'ratxa' }, B.ratxa.map(k => el('i', { class: 'r-' + k, title: T(k === 'G' ? 'Guanyat' : k === 'E' ? 'Empatat' : 'Perdut') }, T(k === 'G' ? 'G' : k === 'E' ? 'E' : 'P')))) : null;
  posa(v,
    capPagina({ context: ctxEquip(), titol: T('Classificació'), desc: T('La taula del grup a la FCF i com ha anat l\'equip en els seus partits.'),
      accions: [boto(T('Pàgina desada o text'), 'enganxa', enganxaClassif, auto ? 'sec' : ''), auto ? boto(T('Actualitza de la FCF'), 'baixa', actualitzaClassif) : null],
      mes: [[T('Actes dels partits'), 'baixa', actesFcf]] }),
    el('section', { class: 'bloc' }, el('h2', {}, T('Taula del grup')),
      taulaClassif(cl) || el('div', { class: 'buit' }, ic('trofeu'), el('p', {}, T('Encara no hi ha la classificació.')),
        el('p', { class: 'ajuda petit' }, auto ? T('Toca «Actualitza de la FCF» per baixar-la.') : T('A fcf.cat, obre la classificació del grup i desa-la amb Ctrl+S, com les actes; després toca «Pàgina desada o text».')))),
    el('section', { class: 'bloc balanc' }, el('h2', {}, T('L\'equip, pels seus partits')),
      B.pj ? el('div', { class: 'xifres' }, xifra(T('Jugats'), String(B.pj)), xifra(T('Guanyats'), String(B.g), 'verd'), xifra(T('Empatats'), String(B.e)), xifra(T('Perduts'), String(B.p), 'vermell'),
        xifra(T('Gols'), B.gf + ' – ' + B.gc), xifra(T('Punts'), String(B.punts))) : el('p', { class: 'ajuda' }, T('Encara no hi ha cap partit jugat amb resultat.')),
      ratxa ? el('p', { class: 'fila', style: 'align-items:center;gap:10px' }, el('span', { class: 'gris petit' }, T('Darrers partits')), ratxa) : null,
      B.golejadors.length ? el('h3', {}, T('Golejadors de l\'equip')) : null,
      B.golejadors.length ? el('div', { class: 'llista' }, B.golejadors.slice(0, 10).map(g => el('div', { class: 'item' }, el('span', { class: 'cos' }, nomJ(g.id)), el('b', {}, String(g.gols))))) : null,
      B.senseActa.length ? el('div', { class: 'avis-acta clic', role: 'button', onclick: actesFcf }, ic('baixa'),
        el('span', {}, B.senseActa.length === 1 ? T('1 partit jugat encara no té l\'acta (golejadors, targetes i minuts).') : T('{n} partits jugats encara no tenen l\'acta (golejadors, targetes i minuts).', { n: B.senseActa.length })),
        el('span', { class: 'enllac' }, T('Passa les actes'))) : null));
}
async function enganxaClassif() {
  const q = D.equip.fcf || {};
  const text = el('textarea', { rows: 5, placeholder: T('…o copia tot el text de la pàgina (Ctrl+A, Ctrl+C) i enganxa\'l aquí.') });
  const fitxer = el('input', { type: 'file', accept: '.htm,.html,text/html', hidden: true });
  const nomF = el('span', { class: 'gris petit' });
  fitxer.onchange = () => { nomF.textContent = fitxer.files[0] ? fitxer.files[0].name : ''; };
  const r = await dialeg(T('Classificació'), el('div', {},
    el('p', { class: 'ajuda' }, T('A fcf.cat, obre la classificació del grup i desa-la amb Ctrl+S («Pàgina web, només HTML»), com les actes. Després obre-la aquí.')),
    el('div', { class: 'fila', style: 'align-items:center;gap:10px;margin:4px 0 10px' }, el('label', { class: 'b sec petit' }, ic('puja'), el('span', {}, T('Obre la pàgina desada')), fitxer), nomF),
    campF(T('Text'), text)),
    [[T('Cancel·la'), false], [T('Desa'), 'text']]);
  if (r === 'text') {
    let files = [];
    if (fitxer.files[0]) files = G.classificacioDeHtml(await fitxer.files[0].text());
    if (!files.length) files = G.llegeixClassificacio(text.value);
    if (!files.length) { if (text.value.trim() || fitxer.files[0]) avis(T('No he trobat la classificació al text.')); return; }
    const m = G.millorEquip(files.map(f => ({ cod: f.nom, nom: f.nom })), C.club.nom, etiquetaEquip());
    D.equip.fcf = { ...q, ...(m && !q.nom ? { nom: m.nom } : {}), classif: { quan: Date.now(), files: files.map(f => ({ ...f, nostre: !!m && f.nom === m.nom })), gol: [] } };
    desa(); mostra('classificacio');
  }
}
async function actualitzaClassif() {
  const fcf = transportFcf(), q = D.equip.fcf || {};
  {
    const pr = progres(T('Llegint la classificació'));
    try {
      const cl = await fcf('/api/competition/classificacio?grupId=' + q.grup);
      let gol = [];
      try { gol = G.golejadors(await fcf('/api/competition/goleadores?grupId=' + q.grup), q.equip); } catch (e) { /* sense golejadors */ }
      const files = G.classificacio(cl, q.equip);
      pr.tanca();
      if (!files.length) { avis(T('La FCF no publica classificació per a aquest grup.')); return; }
      D.equip.fcf = { ...q, classif: { quan: Date.now(), files, gol } }; desa(); mostra('classificacio');
    } catch (e) { pr.tanca(); avis(esBloqueig(e) ? T('La FCF no deixa llegir les dades des d\'aquí. Copia el text de la pàgina de classificació i enganxa\'l.') : textError(e)); }
  }
}
const posicioDe = t => { const cl = t.equip.fcf && t.equip.fcf.classif; const f = cl && cl.files.find(x => x.nostre); return f ? { f, n: cl.files.length } : null; };
const ordinal = n => (L === 'ca' ? n + (n === 1 ? 'r' : n === 2 ? 'n' : n === 3 ? 'r' : n === 4 ? 't' : 'è') : L === 'es' ? n + 'º' : L === 'fr' ? n + (n === 1 ? 'er' : 'e') : n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th'));
function targetaClassif() {
  const cl = D.equip.fcf && D.equip.fcf.classif;
  const f = cl && cl.files.find(x => x.nostre);
  if (!f) return null;
  return el('div', { class: 'targeta classif-curta clic', onclick: classificacioFcf }, el('div', { class: 'cos' }, el('b', {}, T('{p} de {n}', { p: ordinal(f.pos), n: cl.files.length })), el('small', { class: 'gris' }, T('{n} punts', { n: f.punts }))), el('span', { class: 'enllac' }, T('Classificació')));
}

// ------------------------------------------------------------------ comunicats amb confirmació de lectura
const lectures = (t, c) => G.lectures(respostes(), t.id, c.id);
async function editaComunicat() {
  if (!v2()) { avis(T('Cal actualitzar el servidor del club (Ajustos).')); return; }
  const titolI = el('input', { maxlength: 80, placeholder: T('Reunió de famílies, canvi d\'horari...') });
  const textI = el('textarea', { rows: 6, maxlength: 2000 });
  const reals = C.equips.filter(t => !t.buit && (esJunta() || potEscriureEquip(t)));
  const caixa = el('div', { class: 'llista triar' }, reals.map(t => el('label', { class: 'item check-fila' }, el('input', { type: 'checkbox', value: t.id, checked: t === D }), el('span', { class: 'cos' }, etiquetaEquip(t)))));
  const avisaI = el('input', { type: 'checkbox', checked: true });
  const signaI = el('input', { type: 'checkbox' });
  const desaPl = el('input', { type: 'checkbox' });
  const pls = [...PLANTILLES.map(p => ({ ...p, titol: T(p.titol), text: T(p.text) })), ...((C.club.plantilles || []))];
  const triaPl = el('select', { onchange: ev => {
    const p = pls[+ev.target.value]; if (!p) return;
    titolI.value = p.titol; textI.value = p.text; if (v4()) signaI.checked = !!p.signa; textI.focus();
  } }, el('option', { value: '' }, T('Escriu-lo de nou')), pls.map((p, i) => el('option', { value: i }, p.titol + (p.signa ? ' ✍' : ''))));
  const r = await dialeg(T('Comunicat nou'), el('div', {}, campF(T('Plantilla'), triaPl), campF(T('Títol'), titolI), campF(T('Text'), textI),
    v4() ? el('label', { class: 'check-fila' }, signaI, el('span', { class: 'cos' }, T('Demana una autorització signada'), el('small', { class: 'gris', style: 'display:block' }, T('Sortides, torneigs, fotos... La família diu sí o no i signa amb el dit.')))) : null,
    reals.length > 1 ? el('div', {}, el('div', { class: 'fila', style: 'justify-content:space-between;align-items:center' }, el('span', { class: 'etiq', style: 'margin:0' }, T('A qui va')),
      boto(T('Tots'), null, () => caixa.querySelectorAll('input').forEach(i => { i.checked = true; }), 'sec petit')), caixa) : null,
    el('label', { class: 'check-fila', style: 'margin-top:10px' }, avisaI, el('span', { class: 'cos' }, T('Avisa les famílies al mòbil'))),
    el('label', { class: 'check-fila' }, desaPl, el('span', { class: 'cos' }, T('Desa\'l com a plantilla'))),
    el('p', { class: 'ajuda petit' }, T('Arriba a les famílies que tenen enllaç, i veuràs qui l\'ha llegit.'))), [[T('Cancel·la'), false], [T('Envia'), true]]);
  if (!r) return;
  if (!titolI.value.trim() && !textI.value.trim()) return;
  if (desaPl.checked) { C.club.plantilles = [...(C.club.plantilles || []).filter(p => p.titol !== titolI.value.trim()), { titol: titolI.value.trim(), text: textI.value.trim(), signa: signaI.checked || undefined }].slice(-20); }
  const tria = reals.length > 1 ? [...caixa.querySelectorAll('input:checked')].map(i => i.value) : [D.id];
  const c = { id: nouId(), data: avui(), quan: Date.now(), titol: titolI.value.trim(), text: textI.value.trim(), de: S.nom || S.login, ...(signaI.checked ? { signa: true } : {}) };
  const eqs = C.equips.filter(t => tria.includes(t.id));
  for (const t of eqs) { t.comunicats = t.comunicats || []; t.comunicats.push({ ...c }); }
  desa();
  if (avisaI.checked) {
    try {
      await sincronitza();
      let n = 0;
      for (const t of eqs) if (teFamilies(t)) n += (await XC.avisaFamilies(S, { ...(v6() ? { tipus: 'comunicat' } : {}), equip: t.id, titol: (c.signa ? T('Autorització: {t}', { t: etiquetaEquip(t) }) : T('Comunicat: {t}', { t: etiquetaEquip(t) })), text: (c.titol || c.text).slice(0, 230), jugadors: null, partit: c.id })).enviats || 0;
      avis(n ? T('Avís enviat a {n} mòbils.', { n }) : T('Comunicat enviat.'));
    } catch (e) { avis(textError(e)); }
  } else avis(T('Comunicat enviat.'));
  comunicats();
}
const potEscriureEquip = t => !S || esJunta() || (S.ambits || []).includes(t.id);
async function comunicats() {
  const l = (D.comunicats || []).slice().sort((a, b) => (b.quan || 0) - (a.quan || 0));
  const ambEnllac = D.jugadors.filter(j => j.familia);
  const cos = el('div', {},
    el('p', { class: 'ajuda' }, T('Avisos per a les famílies de l\'equip, amb confirmació de lectura. Els veuen a l\'enllaç de la família.')),
    l.length ? el('div', { class: 'llista' }, l.map(c => {
      const ll = lectures(D, c);
      if (c.signa) {
        const sg = signatures(D, c);
        return el('div', { class: 'item clic', onclick: ev => { ev.currentTarget.closest('.dialeg-fons').remove(); veuAutoritzacio(c); } },
          el('div', { class: 'cos' }, el('b', {}, c.titol || c.text.slice(0, 40)), el('small', { class: 'gris' }, T('Autorització') + ' · ' + dataCurta(c.data) + (c.de ? ' · ' + c.de : ''))),
          el('span', { class: 'xip ' + (ambEnllac.length && sg.length >= ambEnllac.length ? 'verd' : 'taronja') }, sg.length + '/' + ambEnllac.length));
      }
      return el('div', { class: 'item clic', onclick: async ev => {
        ev.currentTarget.closest('.dialeg-fons').remove();
        const falten = ambEnllac.filter(j => !ll.includes(j.id));
        const r2 = await dialeg(c.titol || T('Comunicat'), el('div', {}, el('p', { class: 'text-comunicat' }, c.text), el('p', { class: 'ajuda petit' }, dataCurta(c.data) + (c.de ? ' · ' + c.de : '')),
          el('div', { class: 'etiq' }, T('Llegit per {n} de {t}', { n: ll.length, t: ambEnllac.length })),
          falten.length ? el('div', { class: 'llista' }, falten.map(j => el('div', { class: 'item' }, dorsal(j.id), el('span', { class: 'cos' }, j.nom), el('span', { class: 'xip' }, T('No l\'ha llegit'))))) : null),
          [[T('Esborra'), 'esborra', 'perill'], [T('Tanca'), false]]);
        if (r2 === 'esborra' && await confirma(T('Esborra'), T('Les famílies ja no el veuran.'), T('Esborra'), true)) { D.comunicats = D.comunicats.filter(x => x.id !== c.id); desa(); }
        comunicats();
      } }, el('div', { class: 'cos' }, el('b', {}, c.titol || c.text.slice(0, 40)), el('small', { class: 'gris' }, dataCurta(c.data) + (c.de ? ' · ' + c.de : ''))),
        el('span', { class: 'xip ' + (ambEnllac.length && ll.length >= ambEnllac.length ? 'verd' : '') }, ll.length + '/' + ambEnllac.length));
    })) : el('p', { class: 'ajuda petit' }, T('Encara no n\'hi ha cap.')),
    !ambEnllac.length ? el('p', { class: 'avis-club' }, ic('info'), T('Cap família de l\'equip no té enllaç encara: fes-los a «Enllaços per a les famílies».')) : null);
  const r = await dialeg(T('Comunicats'), cos, [[T('Tanca'), false], [T('Comunicat nou'), 'nou']]);
  if (r === 'nou') editaComunicat();
}

// ------------------------------------------------------------------ cotxes per als partits a fora
function caixaCotxes(e) {
  if (e.tipus !== 'partit' || e.casa !== false) return null;
  const c = G.cotxes(respostes(), D.id, e.id);
  if (!c.ofereixen.length && !c.necessiten.length) return null;
  const text = () => [T('Cotxes: {t}', { t: titolEvent(e) + ' · ' + diaCurt(e) }),
    c.ofereixen.length ? T('Porten cotxe: {l}', { l: c.ofereixen.map(o => nom(o.j) + ' (' + T('{n} places', { n: o.places }) + ')').join(', ') }) : null,
    c.necessiten.length ? T('Necessiten lloc: {l}', { l: c.necessiten.map(nom).join(', ') }) : null].filter(Boolean).join('\n');
  return el('div', { class: 'targeta cotxes' },
    el('div', { class: 'fila', style: 'justify-content:space-between;align-items:center' }, el('b', {}, T('Cotxes')),
      el('span', { class: 'xip ' + (c.falten ? 'vermell' : 'verd') }, c.falten ? T('Falten {n} places', { n: c.falten }) : T('{n} places', { n: c.places }))),
    c.ofereixen.length ? el('small', { class: 'gris', style: 'display:block' }, T('Porten cotxe: {l}', { l: c.ofereixen.map(o => nom(o.j) + ' (' + o.places + ')').join(', ') })) : null,
    c.necessiten.length ? el('small', { class: 'gris', style: 'display:block' }, T('Necessiten lloc: {l}', { l: c.necessiten.map(nom).join(', ') })) : null,
    el('button', { class: 'enllac', type: 'button', onclick: () => comparteix(T('Cotxes'), text()) }, T('Comparteix-ho amb les famílies')));
}

// ------------------------------------------------------------------ panell de la junta

// ------------------------------------------------------------------ passar de temporada
async function passaTemporada() {
  if (!potGestionar()) return;
  const reals = C.equips.filter(t => !t.buit).sort((a, b) => (a.o || 0) - (b.o || 0));
  const temp = G.temporada(G.sumaDies(avui(), -60));
  const sels = new Map();
  const files = reals.map(t => {
    const seg = G.seguentEquip(t, reals);
    const s = el('select', {}, el('option', { value: '' }, T('Es queden a l\'equip')), reals.filter(x => x !== t).map(x => el('option', { value: x.id, selected: seg === x }, '→ ' + etiquetaEquip(x))), el('option', { value: 'fora' }, T('Surten del club')));
    sels.set(t.id, s);
    return el('div', { class: 'item temporada-fila' }, el('div', { class: 'cos' }, el('b', {}, etiquetaEquip(t)), el('small', { class: 'gris' }, T('{n} jugadors', { n: t.jugadors.length }))), s);
  });
  const quotesI = el('input', { type: 'checkbox' });
  const r = await dialeg(T('Passa a la temporada nova'), el('div', {},
    el('p', { class: 'ajuda' }, T('Tanca la temporada {t}: els jugadors passen a l\'equip de la categoria següent, s\'esborra el calendari ja jugat, les respostes i els comunicats, i cada fitxa guarda el resum de la temporada. Abans es desa una còpia de tot a l\'aparell.', { t: temp })),
    el('div', { class: 'etiq' }, T('On van els jugadors de cada equip')),
    el('div', { class: 'llista' }, files),
    el('label', { class: 'check-fila', style: 'margin-top:10px' }, quotesI, el('span', { class: 'cos' }, T('Esborra també les quotes (es queden a la còpia)'))),
    el('p', { class: 'ajuda petit' }, T('La llicència i la fitxa signada es tornen a demanar. Els jugadors que canvien d\'equip necessitaran un enllaç de família nou. Després pots moure algun jugador a mà des de la seva fitxa.'))),
    [[T('Cancel·la'), false], [T('Continua'), true]]);
  if (!r) return;
  const desti = {};
  for (const [tid, s] of sels) if (s.value) desti[tid] = s.value;
  const nMou = reals.filter(t => desti[t.id] && desti[t.id] !== 'fora').reduce((a, t) => a + t.jugadors.length, 0);
  const nFora = reals.filter(t => desti[t.id] === 'fora').reduce((a, t) => a + t.jugadors.length, 0);
  if (!await confirma(T('Passa a la temporada nova'), T('{m} jugadors canviaran d\'equip i {f} sortiran del club. Es desarà una còpia de la temporada {t} a l\'aparell.', { m: nMou, f: nFora, t: temp }), T('Passa-hi'))) return;
  if (!await baixaCopia({ app: 'xoriguer-futbol', versio: VERSIO, data: new Date().toISOString(), temporada: temp, dades: C }, 'xoriguer-futbol-temporada-' + temp + '.json', T('Còpia de la temporada {t}', { t: temp }))) return;
  const resum = {};
  for (const t of reals) {
    const E = FB.estadistiques(t.jugadors, t.events);
    for (const j of t.jugadors) { const s = E[j.id] || {}; resum[j.id] = { pj: s.jugats || 0, min: Math.round((s.minuts || 0) / 60000), gols: s.gols || 0, assist: s.assist || 0, entrenos: s.entrenos ? Math.round(100 * s.entrenosVinc / s.entrenos) : null }; }
  }
  const res = G.passaTemporada(C, { desti, resum, avui: avui(), quotes: quotesI.checked });
  for (const [j] of res.surten) FOTOS.posa(j.id, null);
  desa(); pintaCap(); mostra('club');
  avis(T('Temporada nova: {m} jugadors han canviat d\'equip, {f} han sortit i s\'han esborrat {e} partits i entrenaments.', { m: res.mouen.length, f: res.surten.length, e: res.events }));
}

// ------------------------------------------------------------------ còpies de seguretat del servidor (administradors)
const mida = b => (b > 1e6 ? nf(b / 1e6, 1) + ' MB' : nf(Math.max(1, b / 1e3)) + ' kB');
async function copiesServidor() {
  if (!v2()) { avis(T('Cal actualitzar el servidor del club (Ajustos).')); return; }
  let l = [];
  try { l = await XC.copies(S); } catch (e) { avis(textError(e)); return; }
  const fitxer = el('input', { type: 'file', accept: '.json,application/json', hidden: true });
  const restaura = async quina => {
    if (!await confirma(T('Torna a aquesta còpia'), T('Les dades del club tornaran a ser les de la còpia, a tots els aparells. El que s\'hagi fet després es perdrà (abans es desa una còpia d\'ara, per si de cas).'), T('Torna-hi'), true)) return;
    const pr = progres(T('Recuperant la còpia'));
    try { await XC.restauraCopia(S, quina); await sincronitzaJa(); assegura(); desaLocal(); pr.tanca(); avis(T('Còpia recuperada.')); mostra('club'); }
    catch (e) { pr.tanca(); avis(textError(e)); }
  };
  fitxer.onchange = async () => {
    const f = fitxer.files[0];
    if (!f) return;
    try { const c = JSON.parse(await f.text()); if (c.app !== 'xoriguer-futbol-club') throw new Error('format'); fons.remove(); restaura({ copia: c }); }
    catch (e) { avis(T('Aquest fitxer no és una còpia del servidor del club.')); }
  };
  const cos = el('div', {},
    el('p', { class: 'ajuda' }, T('El servidor en fa una cada dia que hi ha canvis i en guarda les 10 darreres. Van xifrades, com les dades: per llegir-les cal un usuari del club.')),
    l.length ? el('div', { class: 'llista' }, l.map(c => el('div', { class: 'item' },
      el('div', { class: 'cos' }, el('b', {}, new Date(c.id).toLocaleString(L, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })), el('small', { class: 'gris' }, mida(c.mida))),
      boto('', 'baixa', async () => {
        try { const d = await XC.baixaCopia(S, c.id); baixa(JSON.stringify(d), 'xoriguer-futbol-club-' + new Date(c.id).toISOString().slice(0, 10) + '.json', 'application/json'); } catch (e) { avis(textError(e)); }
      }, 'sec petit'),
      boto(T('Torna-hi'), null, () => { fons.remove(); restaura({ id: c.id }); }, 'sec petit')))) : el('p', { class: 'ajuda petit' }, T('Encara no n\'hi ha cap.')),
    el('div', { class: 'botons' }, boto(T('Fes-ne una ara'), 'mes', async () => { try { await XC.fesCopia(S); fons.remove(); copiesServidor(); } catch (e) { avis(textError(e)); } }, 'sec petit'),
      el('label', { class: 'b sec petit' }, ic('puja'), el('span', {}, T('Des d\'un fitxer')), fitxer)));
  const p = dialeg(T('Còpies de seguretat del servidor'), cos, [[T('Tanca'), null]]);
  const fons = document.querySelector('.dialeg-fons:last-of-type');
  await p;
}

// ================================================================== 2.5: AUTORITZACIONS, INFORME A LA FAMÍLIA, CALENDARI, VOLUNTARIS, ACTA, COMPTES, CAMPUS I AVISOS A L'APP
// Servidor versió 4: les respostes de les famílies poden portar una firma, la bústia d'avisos (Android i Windows) i les places.
const v4 = () => !!S && (SINC.versio || 0) >= 4;
const calServidor = () => avis(T('Cal actualitzar el servidor del club (Ajustos).'));

// ------------------------------------------------------------------ signar amb el dit
// Un requadre on es dibuixa la firma; en surt un PNG petit (300 × 110, fons transparent, uns quants KB).
function requadreFirma() {
  const cv = el('canvas', { class: 'firma', width: 600, height: 220, 'aria-label': T('Signatura') });
  const x = cv.getContext('2d');
  x.lineWidth = 5; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#1B2433';
  let dib = false, buit = true, ant = null;
  const pos = ev => { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) * cv.width / r.width, (ev.clientY - r.top) * cv.height / r.height]; };
  cv.addEventListener('pointerdown', ev => { dib = true; ant = pos(ev); try { cv.setPointerCapture(ev.pointerId); } catch (e) { /* res */ } ev.preventDefault(); });
  cv.addEventListener('pointermove', ev => {
    if (!dib) return;
    const p = pos(ev);
    x.beginPath(); x.moveTo(ant[0], ant[1]); x.lineTo(p[0], p[1]); x.stroke();
    ant = p; buit = false;
  });
  const para = () => { dib = false; };
  cv.addEventListener('pointerup', para); cv.addEventListener('pointercancel', para); cv.addEventListener('pointerleave', para);
  const esborra = el('button', { type: 'button', class: 'enllac', onclick: () => { x.clearRect(0, 0, cv.width, cv.height); buit = true; } }, T('Torna a començar'));
  return {
    node: el('div', { class: 'firma-caixa' }, cv, el('div', { class: 'fila', style: 'justify-content:space-between;align-items:center' }, el('small', { class: 'gris' }, T('Signa amb el dit dins del requadre.')), esborra)),
    buit: () => buit,
    png: () => { const c2 = document.createElement('canvas'); c2.width = 300; c2.height = 110; c2.getContext('2d').drawImage(cv, 0, 0, 300, 110); return c2.toDataURL('image/png'); },
  };
}

// ------------------------------------------------------------------ autoritzacions signades (l'equip)
const signatures = (t, c) => G.signatures(respostes(), t.id, c.id);
const textSignat = s => (s.si ? T('Autoritza') : T('No autoritza'));
// una pàgina: el text de l'autorització i, per a cada jugador, qui ha signat, què ha dit i la firma
function fullAutoritzacions(c, t = D) {
  const sig = signatures(t, c);
  const perJ = Object.fromEntries(sig.map(s => [s.j, s]));
  const quan = s => new Date(s.quan || Date.now()).toLocaleString(L, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  return el('section', { class: 'full-informe full-aut' },
    C.club.escut ? el('img', { class: 'fi-escut', src: C.club.escut, alt: '' }) : null,
    el('p', { class: 'fi-equip' }, [C.club.nom, etiquetaEquip(t)].filter(Boolean).join(' · ')),
    el('h1', {}, c.titol || T('Autorització')),
    el('p', { class: 'fi-sub' }, dataCurta(c.data) + ' ' + c.data.slice(0, 4) + (c.de ? ' · ' + c.de : '')),
    c.text ? el('p', { class: 'fi-text' }, c.text) : null,
    el('table', { class: 'fi-taula' },
      el('tr', {}, el('th', {}, T('Jugador/a')), el('th', {}, T('Resposta')), el('th', {}, T('Signat per')), el('th', {}, T('Signatura'))),
      t.jugadors.slice().sort((a, b) => a.nom.localeCompare(b.nom, L)).filter(j => j.familia || perJ[j.id]).map(j => {
        const s = perJ[j.id];
        return el('tr', {}, el('td', {}, j.nom), el('td', {}, s ? el('b', {}, textSignat(s)) : '—'),
          el('td', {}, s ? [s.nom, s.dni ? ' · ' + s.dni : '', el('br'), el('small', {}, quan(s))] : ''),
          el('td', { class: 'fi-firma' }, s && firmaNeta(s.firma) ? el('img', { src: firmaNeta(s.firma), alt: '' }) : ''));
      })),
    el('p', { class: 'fi-legal' }, T('Signat electrònicament per cada família des del seu enllaç personal de Xoriguer Futbol (xifrat d\'extrem a extrem). La data i l\'hora són les del moment de signar.')));
}
async function veuAutoritzacio(c) {
  const sig = signatures(D, c), perJ = Object.fromEntries(sig.map(s => [s.j, s]));
  const amb = D.jugadors.filter(j => j.familia);
  const falten = amb.filter(j => !perJ[j.id]);
  const si = sig.filter(s => s.si).length;
  const cos = el('div', {}, c.text ? el('p', { class: 'text-comunicat' }, c.text) : null,
    el('p', { class: 'ajuda petit' }, dataCurta(c.data) + (c.de ? ' · ' + c.de : '')),
    el('div', { class: 'xifres' }, el('div', { class: 'xifra' }, el('small', {}, T('Autoritzen')), el('b', {}, String(si))),
      el('div', { class: 'xifra' }, el('small', {}, T('No autoritzen')), el('b', { class: sig.length - si ? 'pendent' : '' }, String(sig.length - si))),
      el('div', { class: 'xifra' }, el('small', {}, T('Falten')), el('b', {}, String(falten.length)))),
    sig.length ? el('div', { class: 'llista' }, sig.map(s => el('div', { class: 'item' }, dorsal(s.j), el('div', { class: 'cos' }, el('b', {}, nom(s.j)), el('small', { class: 'gris' }, s.nom + (s.dni ? ' · ' + s.dni : ''))),
      firmaNeta(s.firma) ? el('img', { class: 'firma-mini', src: firmaNeta(s.firma), alt: '' }) : null, el('span', { class: 'xip ' + (s.si ? 'verd' : 'vermell') }, textSignat(s))))) : null,
    falten.length ? el('div', { class: 'etiq' }, T('Encara no l\'han signada')) : null,
    falten.length ? el('div', { class: 'llista' }, falten.map(j => el('div', { class: 'item' }, dorsal(j.id), el('span', { class: 'cos' }, j.nom), el('span', { class: 'xip' }, T('Pendent'))))) : null);
  const r = await dialeg(c.titol || T('Autorització'), cos, [[T('Esborra'), 'esborra', 'perill'], [T('Tanca'), false], [window.Capacitor ? T('Baixa-la') : T('Imprimeix'), 'imp']]);
  if (r === 'imp') imprimeix(fullAutoritzacions(c));
  if (r === 'esborra' && await confirma(T('Esborra'), T('Les famílies ja no la veuran, i es perdran les firmes.'), T('Esborra'), true)) { D.comunicats = D.comunicats.filter(x => x.id !== c.id); desa(); }
  if (r) comunicats();
}

// ------------------------------------------------------------------ informe de temporada a l'enllaç de la família
// Es fa una foto de l'informe (el que veuria imprès) i va a la fitxa per a famílies: la família el veu al seu mòbil.
function informePerFamilia(j, s) {
  const d = dadesInforme(j, s);
  return { data: avui(), temporada: G.temporada(avui()), equip: etiquetaEquip(), partits: d.partits, minuts: d.minuts, gols: d.gols, entrenos: d.entrenos, posicions: d.posicions,
    avals: d.avals.map(({ p, a }) => ({ p, v: Object.fromEntries(G.CRITERIS.filter(k => a.v[k]).map(k => [T(CRIT_TXT[k]), a.v[k]])), text: a.text || '' })), comentari: j.comentari || '' };
}
async function enviaInformes(jugadors) {
  const E = FB.estadistiques(D.jugadors, D.events);
  const amb = jugadors.filter(j => j.familia);
  if (!amb.length) { avis(T('Cap d\'aquestes famílies no té enllaç encara.')); return; }
  for (const j of amb) j.informeFam = informePerFamilia(j, E[j.id]);
  desa();
  try {
    await sincronitza();
    await XC.avisaFamilies(S, { equip: D.id, titol: T('Informe de temporada'), text: etiquetaEquip(), jugadors: amb.map(j => j.id), partit: null });
  } catch (e) { /* l'informe ja hi és: l'avís és un extra */ }
  avis(amb.length === 1 ? T('La família ja pot veure l\'informe al seu enllaç.') : T('{n} famílies ja poden veure l\'informe al seu enllaç.', { n: amb.length }));
}
// a la vista de la família
function targetaInforme(F, tots) {
  const x = F.fm.informe;
  const fila = (t, v) => (v ? el('tr', {}, el('th', {}, t), el('td', {}, v)) : null);
  return el('details', { class: 'targeta informe-fam' },
    el('summary', {}, el('b', {}, T('Informe de temporada')), el('small', { class: 'gris' }, ' · ' + [tots ? F.fm.jugador.nom : null, x.equip, dataCurta(x.data)].filter(Boolean).join(' · '))),
    el('table', { class: 'taula-informe' }, fila(T('Partits'), x.partits), fila(T('Minuts'), x.minuts), fila(T('Gols'), x.gols), fila(T('Entrenaments'), x.entrenos), fila(T('Posicions'), x.posicions)),
    (x.avals || []).map(a => el('div', { class: 'aval-fam' }, el('div', { class: 'etiq' }, T('Avaluació {p}:', { p: a.p })),
      el('div', { class: 'petit' }, Object.entries(a.v || {}).map(([k, v]) => k + ' ' + '●'.repeat(v) + '○'.repeat(5 - v)).join(' · ')), a.text ? el('p', { class: 'petit' }, a.text) : null)),
    x.comentari ? el('div', {}, el('div', { class: 'etiq' }, T('Comentari de l\'entrenador')), el('p', { class: 'text-comunicat' }, x.comentari)) : null);
}

// ------------------------------------------------------------------ calendari per a les famílies (.ics)
const titolFam = (fm, e) => (e.tipus === 'partit' ? (e.casa ? (fm.equip || T('Nosaltres')) + ' – ' + (e.rival || T('Rival')) : (e.rival || T('Rival')) + ' – ' + (fm.equip || T('Nosaltres'))) : T('Entrenament'));
function icsFamilia(llista, tots) {
  const ara = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const club = (llista[0] && llista[0][0].fm.club.nom) || 'Xoriguer Futbol';
  const lin = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Xoriguer//Futbol//CA', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + icsText(club)];
  for (const [F, e] of llista) {
    lin.push('BEGIN:VEVENT', 'UID:' + e.id + '-' + (F.jugador || 'j') + '@futbol.xoriguer.dev', 'DTSTAMP:' + ara, 'DTSTART:' + icsData(e), 'DURATION:PT' + (e.durada || 90) + 'M',
      'SUMMARY:' + icsText((tots ? F.fm.jugador.nom.split(' ')[0] + ' · ' : '') + titolFam(F.fm, e)));
    if (e.lloc) lin.push('LOCATION:' + icsText(e.lloc));
    if (e.nota) lin.push('DESCRIPTION:' + icsText(e.nota));
    lin.push('END:VEVENT');
  }
  lin.push('END:VCALENDAR');
  return lin.map(plega).join('\r\n') + '\r\n';
}
function calendariFamilia(llista, tots) {
  const l = llista.filter(([, e]) => e.convocat !== false);
  if (!l.length) { avis(T('No hi ha res previst per afegir.')); return; }
  baixa(icsFamilia(l, tots), 'calendari-' + nomFitxer(tots ? 'futbol' : l[0][0].fm.jugador.nom) + '.ics', 'text/calendar;charset=utf-8');
  avis(l.length === 1 ? T('1 partit o entrenament al fitxer. Obre\'l per afegir-lo al calendari.') : T('{n} partits i entrenaments al fitxer. Obre\'l per afegir-los al calendari.', { n: l.length }));
}

// ------------------------------------------------------------------ voluntaris (bar, taquilla, delegat...)
// L'equip posa les tasques a un partit o entrenament ({id, nom, places}); cada família s'hi apunta des del seu enllaç.
const TASQUES = ['Bar', 'Taquilla', 'Delegat de camp', 'Fruita i aigua', 'Rentar les samarretes', 'Fotos i vídeo', 'Muntar les porteries'];
function caixaVoluntaris(e, tasques) {
  const caixa = el('div', { class: 'voluntaris' });
  const v = G.voluntaris(respostes(), D.id, e.id);
  const pinta = () => posa(caixa,
    el('div', { class: 'fila', style: 'justify-content:space-between;align-items:center' }, el('span', { class: 'etiq', style: 'margin:0' }, T('Voluntaris')),
      boto(T('Tasca'), 'mes', async () => {
        const nomI = el('input', { maxlength: 40, list: 'tasques-llista', placeholder: T('Bar, taquilla...') });
        const pl = el('input', { type: 'number', min: 1, max: 20, value: 1, style: 'max-width:90px' });
        const dl = el('datalist', { id: 'tasques-llista' }, TASQUES.map(x => el('option', { value: T(x) })));
        const r = await dialeg(T('Tasca nova'), el('div', {}, dl, campF(T('Què cal fer'), nomI), campF(T('Quantes persones'), pl)), [[T('Cancel·la'), false], [T('Afegeix'), true]]);
        if (!r || !nomI.value.trim()) return;
        tasques.push({ id: nouId(), nom: nomI.value.trim(), places: Math.max(1, Math.min(20, +pl.value || 1)) });
        pinta();
      }, 'sec petit')),
    tasques.length ? el('div', { class: 'llista' }, tasques.map(x => {
      const qui = v[x.id] || [];
      return el('div', { class: 'item' }, el('div', { class: 'cos' }, el('b', {}, x.nom), el('small', { class: 'gris' }, qui.length ? qui.map(nom).join(', ') : T('Encara no s\'hi ha apuntat ningú'))),
        el('span', { class: 'xip ' + (qui.length >= x.places ? 'verd' : 'taronja') }, qui.length + '/' + x.places),
        el('button', { class: 'boto-ic', type: 'button', 'aria-label': T('Treu'), onclick: () => { tasques.splice(tasques.indexOf(x), 1); pinta(); } }, ic('tanca')));
    })) : el('p', { class: 'ajuda petit' }, T('Demana a les famílies que t\'ajudin: bar, taquilla, delegat de camp... S\'hi apunten des del seu enllaç.')));
  pinta();
  return caixa;
}
const textVoluntaris = e => {
  const v = G.voluntaris(respostes(), D.id, e.id);
  return (e.tasques || []).map(x => T('{t}: {q}', { t: x.nom, q: (v[x.id] || []).map(nom).join(', ') || '—' })).join('\n');
};

// ------------------------------------------------------------------ acta del partit (per a l'àrbitre i el delegat)
function fullActa(e, t = D) {
  const p = e.partit, casa = e.casa !== false;
  const [gn, gr] = p ? FB.marcador(p) : ['', ''];
  const conv = (e.convocats || []).filter(id => jug(id)).sort(perDorsal).map(jug);
  const gols = {}, targ = {};
  if (p) {
    for (const g of p.gols) if (!g.rival && g.qui) gols[g.qui] = (gols[g.qui] || 0) + 1;
    for (const x of p.targetes || []) (targ[x.qui] = targ[x.qui] || []).push(x.color === 'vermella' || x.segona ? 'V' : 'G');
  }
  const cap = ['', T('Dorsal'), T('Nom i cognoms'), T('Naixement'), T('Llicència'), T('Gols'), T('Targetes')];
  const capFila = el('tr', {}, cap.slice(1).map(x => el('th', {}, x)));
  const nostres = el('table', { class: 'fi-taula fi-acta' }, capFila,
    conv.map(j => el('tr', {}, el('td', { class: 'fi-num' }, j.dorsal || ''), el('td', {}, j.nom), el('td', {}, (j.docs && j.docs.naixement) ? j.docs.naixement.split('-').reverse().join('/') : ''),
      el('td', {}, (j.docs && j.docs.llicencia) || ''), el('td', { class: 'fi-num' }, gols[j.id] ? String(gols[j.id]) : ''), el('td', { class: 'fi-num' }, (targ[j.id] || []).join(' ')))),
    Array.from({ length: Math.max(0, 3 - conv.length) }, () => el('tr', {}, cap.slice(1).map(() => el('td', {}, ' ')))));
  const buida = n => el('table', { class: 'fi-taula fi-acta' }, capFila.cloneNode(true), Array.from({ length: n }, () => el('tr', {}, cap.slice(1).map(() => el('td', {}, ' ')))));
  const tecnics = (t.equip.tecnics || []).slice(0, 4);
  const nos = el('div', {}, el('h2', {}, nomEquip(t) + ' · ' + (casa ? T('Local') : T('Visitant'))), nostres,
    el('p', { class: 'fi-tecnics' }, el('b', {}, T('Cos tècnic i delegat:') + ' '), tecnics.length ? tecnics.map(x => x.nom + (x.carrec ? ' (' + x.carrec + ')' : '')).join(' · ') : '______________________________'));
  const ells = el('div', {}, el('h2', {}, (e.rival || T('Rival')) + ' · ' + (casa ? T('Visitant') : T('Local'))), buida(Math.max(12, Math.min(18, conv.length || 12))),
    el('p', { class: 'fi-tecnics' }, el('b', {}, T('Cos tècnic i delegat:') + ' '), '______________________________'));
  const local = casa ? nomEquip(t) : (e.rival || T('Rival')), visitant = casa ? (e.rival || T('Rival')) : nomEquip(t);
  const gl = casa ? gn : gr, gv = casa ? gr : gn;
  const d = diaLlarg(e);
  return el('section', { class: 'full-informe full-acta' },
    C.club.escut ? el('img', { class: 'fi-escut', src: C.club.escut, alt: '' }) : null,
    el('p', { class: 'fi-equip' }, [C.club.nom, t.equip.categoria].filter(Boolean).join(' · ')),
    el('h1', {}, T('Acta del partit')),
    el('p', { class: 'fi-sub' }, [d.charAt(0).toUpperCase() + d.slice(1) + ' ' + e.data.slice(0, 4), e.hora, e.lloc].filter(Boolean).join(' · ')),
    el('div', { class: 'fi-marcador' }, el('span', {}, local), el('b', {}, String(gl)), el('i', {}, '–'), el('b', {}, String(gv)), el('span', {}, visitant)),
    casa ? [nos, ells] : [ells, nos],
    el('div', { class: 'fi-obs' }, el('b', {}, T('Observacions de l\'àrbitre')), el('div', { class: 'fi-caixa' })),
    el('div', { class: 'fi-signes' }, [T('Àrbitre'), T('Delegat local'), T('Delegat visitant')].map(x => el('div', {}, el('div', { class: 'fi-ratlla' }), x))));
}

// ------------------------------------------------------------------ comptabilitat del club (la junta)
const CAT_TXT = { quotes: 'Quotes', subvencions: 'Subvencions', patrocinis: 'Patrocinis', bar: 'Bar', loteria: 'Loteria i rifes', campus: 'Campus i torneigs', altresI: 'Altres ingressos',
  federacio: 'Federació i llicències', arbitratges: 'Arbitratges', material: 'Material', equipacions: 'Equipacions', installacions: 'Instal·lacions', desplacaments: 'Desplaçaments',
  entrenadors: 'Entrenadors', assegurances: 'Assegurances', altresD: 'Altres despeses' };
const comptes = () => { assegGestio(); const K = C.tresoreria.comptes = C.tresoreria.comptes || { moviments: [], pressupost: {} }; K.moviments = K.moviments || []; K.pressupost = K.pressupost || {}; return K; };
let tempComptes = null;
// les quotes marcades com a pagades a l'app (de tots els equips), per temporada de cobrament
function quotesCobrades(temp) {
  let s = 0;
  for (const t of C.equips) for (const q of t.quotes) for (const j of t.jugadors) {
    const p = q.pagat[j.id];
    if (!p) continue;
    const d = typeof p === 'number' ? new Date(p) : new Date(q.data || Date.now());
    const dia = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    if (G.temporada(dia) === temp) s += +q.import || 0;
  }
  return Math.round(s * 100) / 100;
}
async function editaMoviment(m, despesa) {
  const nou = !m;
  m = m || { id: nouId(), data: avui(), concepte: '', import: 0, cat: despesa ? 'material' : 'altresI' };
  const desp = nou ? !!despesa : m.import < 0;
  const dataI = el('input', { type: 'date', value: m.data });
  const conc = el('input', { value: m.concepte, maxlength: 80, placeholder: desp ? T('Pilotes, arbitratge de dissabte...') : T('Subvenció de l\'Ajuntament...') });
  const imp = el('input', { value: m.import ? nf(Math.abs(m.import), 2) : '', inputmode: 'decimal', placeholder: '0,00' });
  const cat = el('select', {}, G.CATS[desp ? 'despesa' : 'ingres'].map(k => el('option', { value: k, selected: m.cat === k }, T(CAT_TXT[k]))));
  const eq = el('select', {}, el('option', { value: '' }, T('Tot el club')), C.equips.filter(t => !t.buit).map(t => el('option', { value: t.id, selected: m.equip === t.id }, etiquetaEquip(t))));
  const nota = el('input', { value: m.nota || '', maxlength: 120, placeholder: T('Factura, proveïdor...') });
  const r = await dialeg(nou ? (desp ? T('Despesa nova') : T('Ingrés nou')) : (desp ? T('Despesa') : T('Ingrés')), el('div', {},
    el('div', { class: 'camps' }, campF(T('Dia'), dataI), campF(T('Import'), imp)), campF(T('Concepte'), conc), el('div', { class: 'camps' }, campF(T('Categoria'), cat), campF(T('Equip'), eq)), campF(T('Nota'), nota)),
  [...(nou ? [] : [[T('Esborra'), 'esborra', 'perill']]), [T('Cancel·la'), false], [T('Desa'), true]]);
  const K = comptes();
  if (r === 'esborra') { if (await confirma(T('Esborra'), T('S\'esborrarà «{q}».', { q: m.concepte }), T('Esborra'), true)) { K.moviments = K.moviments.filter(x => x !== m); desa(); pintaClubG(); } return; }
  if (!r) return;
  const x = parseFloat(String(imp.value).replace(/\./g, '').replace(',', '.'));
  if (!conc.value.trim() || !(x > 0)) { avis(T('Posa un concepte i un import.')); return; }
  Object.assign(m, { data: dataI.value || avui(), concepte: conc.value.trim(), import: Math.round((desp ? -x : x) * 100) / 100, cat: cat.value, nota: nota.value.trim() || undefined, equip: eq.value || undefined });
  if (nou) K.moviments.push(m);
  tempComptes = G.temporada(m.data);
  desa(); pintaClubG();
}
async function editaPressupost() {
  const K = comptes();
  const inp = {};
  const bloc2 = tipus => el('div', {}, el('div', { class: 'etiq' }, tipus === 'ingres' ? T('Ingressos') : T('Despeses')),
    G.CATS[tipus].map(k => el('div', { class: 'fila pressu-fila' }, el('span', { class: 'cos' }, T(CAT_TXT[k])),
      inp[k] = el('input', { value: K.pressupost[k] ? nf(Math.abs(K.pressupost[k]), 0) : '', inputmode: 'decimal', placeholder: '0', style: 'max-width:110px' }))));
  const r = await dialeg(T('Pressupost de la temporada'), el('div', {}, el('p', { class: 'ajuda petit' }, T('Quant preveieu ingressar i gastar en cada cosa. Es compara amb el que s\'ha apuntat.')), bloc2('ingres'), bloc2('despesa')),
    [[T('Cancel·la'), false], [T('Desa'), true]]);
  if (!r) return;
  const p = {};
  for (const k of Object.keys(inp)) { const x = parseFloat(String(inp[k].value).replace(/\./g, '').replace(',', '.')); if (x > 0) p[k] = G.CATS.despesa.includes(k) ? -x : x; }
  K.pressupost = p; desa(); pintaClubG();
}
function pintaComptes(v) {
  const K = comptes();
  const ara = G.temporada(avui());
  const temps = [...new Set([ara, ...K.moviments.map(m => G.temporada(m.data))])].sort().reverse();
  tempComptes = temps.includes(tempComptes) ? tempComptes : ara;
  const ambQuotes = K.quotesApp !== false;
  const qc = ambQuotes ? quotesCobrades(tempComptes) : 0;
  const R = G.resumComptes(K.moviments, tempComptes, tempComptes === ara ? K.pressupost : {}, qc ? [{ cat: 'quotes', import: qc }] : []);
  const llista = K.moviments.filter(m => G.temporada(m.data) === tempComptes).sort((a, b) => b.data.localeCompare(a.data));
  const max = Math.max(1, ...R.perCat.map(c => Math.max(Math.abs(c.real), Math.abs(c.pressupost))));
  const exporta = () => baixa(csv([[T('Dia'), T('Concepte'), T('Categoria'), T('Equip'), T('Ingrés'), T('Despesa'), T('Nota')],
    ...llista.slice().reverse().map(m => [m.data, m.concepte, T(CAT_TXT[m.cat] || m.cat), m.equip ? etiquetaEquip(C.equips.find(t => t.id === m.equip) || D) : '', m.import > 0 ? nf(m.import, 2) : '', m.import < 0 ? nf(-m.import, 2) : '', m.nota || '']),
    ...(qc ? [['', T('Quotes cobrades a l\'app'), T('Quotes'), '', nf(qc, 2), '', '']] : [])]), 'comptes-' + tempComptes + '.csv', 'text/csv');
  posa(v,
    temps.length > 1 ? el('div', { class: 'segments' }, temps.map(t => el('button', { type: 'button', class: t === tempComptes ? 'on' : '', onclick: () => { tempComptes = t; pintaClubG(); } }, t))) : null,
    el('div', { class: 'xifres' },
      el('div', { class: 'xifra' }, el('small', {}, T('Ingressos')), el('b', {}, eur(R.ingressos))),
      el('div', { class: 'xifra' }, el('small', {}, T('Despeses')), el('b', {}, eur(R.despeses))),
      el('div', { class: 'xifra' }, el('small', {}, T('Saldo')), el('b', { class: R.saldo < 0 ? 'pendent' : '' }, eur(R.saldo)))),
    el('div', { class: 'botons' }, boto(T('Ingrés'), 'mes', () => editaMoviment(null, false)), boto(T('Despesa'), 'mes', () => editaMoviment(null, true), 'sec'),
      tempComptes === ara ? boto(T('Pressupost'), null, editaPressupost, 'sec') : null, llista.length || qc ? boto(T('Baixa-ho (Excel)'), 'baixa', exporta, 'sec') : null),
    el('label', { class: 'check-fila' }, el('input', { type: 'checkbox', checked: ambQuotes, onchange: ev => { K.quotesApp = ev.target.checked; desa(); pintaClubG(); } }),
      el('span', { class: 'cos' }, T('Compta les quotes marcades com a pagades a l\'app'), qc ? el('small', { class: 'gris' }, ' · ' + eur(qc)) : null)),
    R.perCat.length ? el('h2', {}, T('Per categories')) : null,
    R.perCat.length ? el('div', { class: 'targeta' }, R.perCat.map(c => el('div', { class: 'cat-compte' },
      el('div', { class: 'fila', style: 'justify-content:space-between' }, el('span', {}, T(CAT_TXT[c.cat] || c.cat)),
        el('b', { class: c.tipus === 'despesa' ? 'despesa-t' : 'ingres-t' }, eur(Math.abs(c.real)), c.pressupost ? el('small', { class: 'gris' }, ' / ' + eur(Math.abs(c.pressupost))) : null)),
      el('div', { class: 'barra-compte' }, el('i', { class: c.tipus, style: `width:${100 * Math.abs(c.real) / max}%` }), c.pressupost ? el('u', { style: `left:${100 * Math.abs(c.pressupost) / max}%` }) : null)))) : null,
    el('h2', {}, T('Moviments')),
    llista.length ? el('div', { class: 'llista' }, llista.slice(0, 200).map(m => el('div', { class: 'item clic', onclick: () => editaMoviment(m) },
      el('div', { class: 'cos' }, el('b', {}, m.concepte), el('small', { class: 'gris' }, [dataCurta(m.data), T(CAT_TXT[m.cat] || m.cat), m.equip ? etiquetaEquip(C.equips.find(t => t.id === m.equip) || D) : null].filter(Boolean).join(' · '))),
      el('b', { class: m.import < 0 ? 'despesa-t' : 'ingres-t' }, (m.import < 0 ? '−' : '+') + eur(Math.abs(m.import)))))) : el('p', { class: 'ajuda petit' }, T('Encara no hi ha cap moviment en aquesta temporada.')));
}

// ------------------------------------------------------------------ campus i torneigs amb places
// Una campanya d'inscripció pot ser de temporada (com fins ara), de campus (cada setmana o torn té places) o de torneig
// (s'hi apunten equips d'altres clubs, per categories). La informació pública (nom, dates, opcions i places) va al
// servidor del club perquè el formulari la pugui mostrar; les inscripcions continuen anant xifrades.
const TIPUS_CAMP2 = { temporada: 'Temporada', campus: 'Campus', torneig: 'Torneig' };
const infoCampanya = x => ({ tipus: x.tipus, nom: x.nom, club: (C.club.nom || '').slice(0, 60), dates: x.dates || '', preu: x.preu || '', text: x.text || '',
  opcions: (x.opcions || []).map(o => ({ id: o.id, nom: o.nom, places: +o.places || 0 })) });
function editorOpcions(x) {
  const ops = (x.opcions || []).map(o => ({ ...o }));
  const caixa = el('div', { class: 'opcions-camp' });
  const pinta = () => posa(caixa, ops.map(o => el('div', { class: 'fila opcio-fila' },
    el('input', { value: o.nom, maxlength: 50, placeholder: x.tipus === 'torneig' ? T('Categoria (p. ex. Aleví)') : T('Setmana o torn (p. ex. 29 juny - 3 juliol)'), oninput: ev => { o.nom = ev.target.value; } }),
    el('input', { type: 'number', min: 0, max: 999, value: o.places || '', placeholder: T('Places'), style: 'max-width:90px', oninput: ev => { o.places = +ev.target.value || 0; } }),
    el('button', { class: 'boto-ic', type: 'button', 'aria-label': T('Treu'), onclick: () => { ops.splice(ops.indexOf(o), 1); pinta(); } }, ic('tanca')))),
  boto(x.tipus === 'torneig' ? T('Categoria') : T('Setmana o torn'), 'mes', () => { ops.push({ id: nouId(), nom: '', places: x.tipus === 'torneig' ? 8 : 40 }); pinta(); }, 'sec petit'));
  pinta();
  return { node: caixa, llegeix: () => ops.filter(o => o.nom.trim()).map(o => ({ id: o.id, nom: o.nom.trim().slice(0, 50), places: Math.max(0, Math.min(999, +o.places || 0)) })) };
}
// les inscripcions desades d'un campus o torneig, per opció: les primeres tenen plaça i la resta són a la llista d'espera
function perOpcio(x) {
  const out = {};
  for (const o of x.opcions || []) {
    const l = (x.inscrits || []).filter(i => (i.opcions || []).includes(o.id)).sort((a, b) => a.id - b.id);
    out[o.id] = l.map((i, n) => ({ i, espera: o.places > 0 && n >= o.places }));
  }
  return out;
}
const nomInscrit = i => (i.d.equip ? [i.d.equip.club, i.d.equip.nom].filter(Boolean).join(' · ') : (i.d.jugador || {}).nom) || '?';
const contacteInscrit = i => [(i.d.familia || i.d.equip || {}).tutor || (i.d.equip || {}).responsable, (i.d.familia || i.d.equip || {}).telefon].filter(Boolean).join(' · ');
async function veuCampanya(x) {
  const po = perOpcio(x);
  const treu = async i => {
    if (!await confirma(T('Treu-la'), T('S\'esborrarà la inscripció de {n} i quedarà lliure la plaça.', { n: nomInscrit(i) }), T('Treu-la'), true)) return;
    try { await XC.alliberaPlaces(S, x.id, i.opcions || []); } catch (e) { avis(textError(e)); return; }
    x.inscrits = x.inscrits.filter(y => y !== i); desa(); fons.remove(); veuCampanya(x);
  };
  const exporta = () => baixa(csv([[T('Opció'), T('Estat'), T('Nom'), T('Naixement'), T('Contacte'), T('Telèfon'), T('Correu'), T('Salut / observacions'), T('Pagat'), T('Data')],
    ...(x.opcions || []).flatMap(o => (po[o.id] || []).map(({ i, espera }) => [o.nom, espera ? T('Llista d\'espera') : T('Plaça'), nomInscrit(i), (i.d.jugador || {}).naixement || '',
      (i.d.familia || {}).tutor || (i.d.equip || {}).responsable || '', (i.d.familia || i.d.equip || {}).telefon || '', (i.d.familia || i.d.equip || {}).correu || '',
      (i.d.jugador || {}).salut || (i.d.equip || {}).nota || '', i.pagat ? T('Sí') : '', new Date(i.quan).toLocaleDateString(L)]))]), 'inscripcions-' + nomFitxer(x.nom) + '.csv', 'text/csv');
  const cos = el('div', {},
    el('p', { class: 'ajuda petit' }, [T(TIPUS_CAMP2[x.tipus]), x.dates, x.preu ? T('Preu: {p}', { p: x.preu }) : null].filter(Boolean).join(' · ')),
    (x.opcions || []).map(o => {
      const l = po[o.id] || [], amb = l.filter(y => !y.espera).length;
      return el('div', {}, el('div', { class: 'fila', style: 'justify-content:space-between;align-items:center' }, el('h2', {}, o.nom),
        el('span', { class: 'xip ' + (o.places && amb >= o.places ? 'vermell' : 'verd') }, o.places ? T('{n} de {t} places', { n: amb, t: o.places }) : String(amb))),
      l.length ? el('div', { class: 'llista' }, l.map(({ i, espera }, n) => el('div', { class: 'item' }, el('span', { class: 'num-ins' }, String(n + 1)),
        el('div', { class: 'cos' }, el('b', {}, nomInscrit(i)), el('small', { class: 'gris' }, contacteInscrit(i))),
        espera ? el('span', { class: 'xip taronja' }, T('Espera')) : null,
        el('label', { class: 'check-fila pagat-ins' }, el('input', { type: 'checkbox', checked: !!i.pagat, onchange: ev => { i.pagat = ev.target.checked || undefined; desa(); } }), el('small', {}, T('Pagat'))),
        el('button', { class: 'boto-ic', type: 'button', 'aria-label': T('Treu-la'), onclick: () => treu(i) }, ic('paperera'))))) : el('p', { class: 'ajuda petit' }, T('Encara no n\'hi ha cap.')));
    }));
  const p = dialeg(x.nom, cos, [[T('Edita'), 'edita', 'sec'], [T('Baixa-ho (Excel)'), 'csv', 'sec'], [T('Tanca'), null]]);
  const fons = document.querySelector('.dialeg-fons:last-of-type');
  const r = await p;
  if (r === 'csv') exporta();
  if (r === 'edita') editaCampanya(x);
}

// ------------------------------------------------------------------ avisos a l'app d'Android i a la de Windows (bústia)
// Web Push no funciona dins de l'app d'Android ni a la de Windows: s'hi subscriuen amb un testimoni secret i el servidor del club
// els guarda els avisos. A l'Android els va a buscar l'app sola cada 15 minuts (AvisosClub/AvisosJob, encara que estigui tancada);
// a Windows, mentre l'app és oberta.
const AC = () => (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AvisosClub) || null;
const potBustia = () => !potAvisos() && (!!AC() || !!window.XEscriptori);
const potAvisosAra = () => potAvisos() || potBustia();
const CLAU_BUS = 'xoriguer-futbol-busties' + SUF;
const busties = () => { try { return JSON.parse(localStorage.getItem(CLAU_BUS)) || []; } catch (e) { return []; } };
const desaBusties = l => { try { localStorage.setItem(CLAU_BUS, JSON.stringify(l)); } catch (e) { /* res */ } };
async function subscripcioBustia(url) {
  if ((await XC.info(url)).versio < 4) throw Object.assign(new Error('servidor-vell'), { codi: 'servidor-vell' });
  if (AC()) { if ((await AC().permis()).permis !== 'granted') throw new Error('permis'); }
  else if ('Notification' in window && Notification.permission !== 'granted' && await Notification.requestPermission() !== 'granted') throw new Error('permis');
  const l = busties();
  let b = l.find(x => x.url === url);
  if (!b) { b = { url, endpoint: XC.testimoniBustia() }; l.push(b); }
  b.pont = XC.pontDe(url); desaBusties(l);
  if (AC()) await AC().activa({ url, endpoint: b.endpoint, pont: b.pont });
  engegaBustia();
  return { endpoint: b.endpoint };
}
// la subscripció que toca en aquest aparell
const subscripcio = url => (potAvisos() ? subscripcioPush(url) : subscripcioBustia(url));
// 2.18: les claus d'avisos d'aquest aparell (club i famílies), per desxifrar el text dels avisos: al service worker
// (IndexedDB), a l'APK (AvisosClub.claus) i aquí mateix (Windows)
async function clausAvisosTots() {
  const o = await XC.clausAvisos(S);
  for (const F of FAM) if (F.fm && F.fm.kav && F.equip) o['av:' + F.equip] = F.fm.kav;
  return o;
}
let clausAvisosFet = '';
async function desaClausAvisos() {
  try {
    const o = await clausAvisosTots(), j = JSON.stringify(o);
    if (j === clausAvisosFet) return;
    clausAvisosFet = j;
    await new Promise((ok, ko) => {
      const r = indexedDB.open('xoriguer-futbol-avisos', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('claus');
      r.onerror = () => ko(r.error);
      r.onsuccess = () => { const tx = r.result.transaction('claus', 'readwrite'); tx.objectStore('claus').put(o, 'claus'); tx.oncomplete = () => { r.result.close(); ok(); }; tx.onerror = () => ko(tx.error); };
    });
    if (AC() && AC().claus) await AC().claus({ claus: j });
  } catch (e) { /* res: els avisos sortiran amb el text general */ }
}
const TXT_RESPOSTA = () => [T('Convocatòria'), T('Una família ha respost a la convocatòria.')];
async function miraBustia() {
  for (const b of busties()) {
    try {
      for (const m of await XC.bustia(b.url, b.endpoint)) {
        const o = m.x ? await XC.obreAvis(await clausAvisosTots(), m) : null;
        const [t, x] = m.t === 'resposta' ? TXT_RESPOSTA() : o ? [o.titol, o.text] : m.x ? ['Xoriguer Futbol', T('Tens un avís nou del club.')] : [m.titol || 'Xoriguer Futbol', m.text || ''];
        try { new Notification(t, { body: x, icon: 'icons/icon-192.png', tag: 'xf-' + (m.p || m.t || 'avis') }); } catch (e) { /* res */ }
      }
    } catch (e) { if (e.codi === 'sense-subscripcio') desaBusties(busties().filter(y => y !== b && y.endpoint !== b.endpoint)); }
  }
}
let bustiaInter = null;
function engegaBustia() {
  if (!busties().length) return;
  if (AC()) { AC().ara().catch(() => {}); return; }      // l'Android ho fa sol, també amb l'app tancada
  if (!window.XEscriptori || bustiaInter) return;
  miraBustia();
  bustiaInter = setInterval(miraBustia, 3 * 60000);
}

// ------------------------------------------------------------------ formulari d'un campus o d'un torneig (sense usuari)
function pintaInscripcio2(v, cap, surt) {
  const inf = INS.info, torneig = inf.tipus === 'torneig';
  const i = o => el('input', o);
  const queden = o => (o.places ? Math.max(0, o.places - ((INS.ocupades || {})[o.id] || 0)) : null);
  const textPlaces = o => { const q = queden(o); return q === null ? '' : q > 0 ? (q === 1 ? T('Queda 1 plaça') : T('Queden {n} places', { n: q })) : T('Plena: llista d\'espera'); };
  const tria = new Set();
  const opcions = el('div', { class: 'llista triar' }, (inf.opcions || []).map(o => el('label', { class: 'item check-fila' },
    el('input', { type: torneig ? 'radio' : 'checkbox', name: 'opcio-ins', onchange: ev => { if (torneig) tria.clear(); if (ev.target.checked) tria.add(o.id); else tria.delete(o.id); } }),
    el('span', { class: 'cos' }, o.nom), el('small', { class: queden(o) === 0 ? 'sinc-error' : 'gris' }, textPlaces(o)))));
  const f = torneig ? {
    club: i({ maxlength: 60 }), nom: i({ maxlength: 40, placeholder: T('p. ex. Aleví A') }), resp: i({ maxlength: 60, autocomplete: 'name' }), tel: i({ type: 'tel', maxlength: 20, autocomplete: 'tel' }),
    correu: i({ type: 'email', maxlength: 80, autocomplete: 'email' }), jug: i({ type: 'number', min: 1, max: 40, style: 'max-width:100px' }), nota: el('textarea', { rows: 2, maxlength: 300 }), priv: i({ type: 'checkbox' }),
  } : {
    nom: i({ maxlength: 60, autocomplete: 'off' }), neix: i({ type: 'date' }), talla: i({ maxlength: 6, placeholder: T('p. ex. 10, S, M') }),
    salut: el('textarea', { rows: 2, maxlength: 300, placeholder: T('Al·lèrgies, medicació, res a destacar...') }),
    tutor: i({ maxlength: 60, autocomplete: 'name' }), tel: i({ type: 'tel', maxlength: 20, autocomplete: 'tel' }), correu: i({ type: 'email', maxlength: 80, autocomplete: 'email' }), priv: i({ type: 'checkbox' }),
  };
  let imatge = '';
  const seg = el('div', { class: 'segments' }, [['si', T('Sí')], ['no', T('No')]].map(([k, t]) =>
    el('button', { type: 'button', onclick: ev => { imatge = k; seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === ev.currentTarget)); } }, t)));
  const envia = async () => {
    if (!tria.size) { avis(torneig ? T('Tria la categoria.') : T('Tria almenys una setmana o torn.')); return; }
    let obj;
    if (torneig) {
      if (!f.club.value.trim() || !f.resp.value.trim() || !f.tel.value.trim()) { avis(T('Omple el club, la persona responsable i el telèfon.')); return; }
      obj = { v: 1, tipus: 'torneig', quan: Date.now(), equip: { club: f.club.value.trim(), nom: f.nom.value.trim(), responsable: f.resp.value.trim(), telefon: f.tel.value.trim(), correu: f.correu.value.trim(),
        jugadors: +f.jug.value || null, nota: f.nota.value.trim() }, opcions: [...tria] };
    } else {
      if (!f.nom.value.trim() || !f.neix.value || !f.tutor.value.trim() || !f.tel.value.trim()) { avis(T('Omple el nom, la data de naixement, el nom de la família i el telèfon.')); return; }
      if (!imatge) { avis(T('Digues si autoritzeu les fotos.')); return; }
      obj = { v: 1, tipus: 'campus', quan: Date.now(), jugador: { nom: f.nom.value.trim(), naixement: f.neix.value, talla: f.talla.value.trim(), salut: f.salut.value.trim() },
        familia: { tutor: f.tutor.value.trim(), telefon: f.tel.value.trim(), correu: f.correu.value.trim() }, imatge, opcions: [...tria] };
    }
    if (!f.priv.checked) { avis(T('Cal acceptar que el club tracti aquestes dades.')); return; }
    const pr = progres(T('Enviant la inscripció'));
    try {
      const r = await XC.enviaInscripcio(INS.url, INS.c, INS.k, obj, obj.opcions);
      INS.fet = true; INS.espera = (r.espera || []).map(id => ((inf.opcions || []).find(o => o.id === id) || {}).nom).filter(Boolean);
      pr.tanca(); pintaInscripcio(); window.scrollTo(0, 0);
    } catch (e) { pr.tanca(); avis(e.codi === 'campanya-tancada' ? T('Aquestes inscripcions ja estan tancades. Parleu amb el club.') : e.codi === 'massa-intents' ? T('Massa enviaments des d\'aquí. Torna-ho a provar d\'aquí a una hora.') : textError(e)); }
  };
  posa(v, cap,
    inf.dates || inf.preu || inf.text ? el('div', { class: 'targeta' }, inf.dates ? el('div', {}, el('b', {}, inf.dates)) : null, inf.preu ? el('div', { class: 'gris' }, T('Preu: {p}', { p: inf.preu })) : null,
      inf.text ? el('p', { class: 'text-comunicat' }, inf.text) : null) : null,
    el('h2', {}, torneig ? T('Categoria') : T('Setmanes o torns')),
    el('div', { class: 'targeta' }, opcions),
    torneig ? [el('h2', {}, T('Equip')),
      el('div', { class: 'targeta' }, campF(T('Club'), f.club), el('div', { class: 'camps' }, campF(T('Nom de l\'equip'), f.nom), campF(T('Jugadors'), f.jug)),
        campF(T('Persona responsable'), f.resp), el('div', { class: 'camps' }, campF(T('Telèfon'), f.tel), campF(T('Correu'), f.correu)), campF(T('Observacions'), f.nota))]
      : [el('h2', {}, T('Jugador o jugadora')),
        el('div', { class: 'targeta' }, campF(T('Nom i cognoms'), f.nom), el('div', { class: 'camps' }, campF(T('Data de naixement'), f.neix), campF(T('Talla de roba'), f.talla)), campF(T('Salut'), f.salut)),
        el('h2', {}, T('Família')),
        el('div', { class: 'targeta' }, campF(T('Pare, mare o tutor'), f.tutor), el('div', { class: 'camps' }, campF(T('Telèfon'), f.tel), campF(T('Correu'), f.correu)),
          el('div', { class: 'camp' }, el('label', {}, T('Autoritzeu que surti en fotos i vídeos del club?')), seg))],
    el('div', { class: 'targeta' }, el('label', { class: 'check-fila' }, f.priv, el('span', { class: 'cos petit' }, T('Accepto que el club tracti aquestes dades per gestionar l\'activitat esportiva. S\'envien xifrades al servidor del club i només les pot llegir la junta.'))),
      el('button', { class: 'enllac petit', type: 'button', onclick: () => privacitatClub({ nom: INS.club, pont: INS.pont }) }, T('Més informació sobre les dades'))),
    el('div', { class: 'botons' }, boto(T('Envia la inscripció'), 'ok', envia), surt));
}

// ================================================================== 2.6: PERQUÈ EL CLUB VAGI SOL
// ------------------------------------------------------------------ recordatoris que envia el servidor del club (versió 5)
// L'app calcula què cal recordar (XGestio.recordatoris) i ho desa al servidor; el servidor ho envia a l'hora encara que
// ningú no obri l'app. Es torna a calcular després de cada sincronització (i només es puja si ha canviat).
const v5 = () => !!S && (SINC.versio || 0) >= 5;
const v6 = () => !!S && (SINC.versio || 0) >= 6;
const CLAU_REC = 'xoriguer-futbol-recordatoris' + SUF;
const hashCurt = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + t.length; };
let recEnCurs = false;
async function programaRecordatoris() {
  if (!v5() || recEnCurs) return;
  recEnCurs = true;
  try {
    const equips = C.equips.filter(t => !t.buit && potEscriureEquip(t) && t.jugadors.length);
    const L = G.recordatoris(C, avui(), Date.now(), respostes(), { T, dia: diaCurt, equip: etiquetaEquip }, equips, esJunta());
    let fets = {};
    try { fets = JSON.parse(localStorage.getItem(CLAU_REC)) || {}; } catch (e) { fets = {}; }
    for (const [grup, llista] of Object.entries(L)) {
      const k = S.url + '|' + grup, h = hashCurt(JSON.stringify(llista));
      // si no ha canviat, només de tant en tant (per si un altre aparell n'ha pujat una de més vella)
      if (fets[k] && fets[k].h === h && fets[k].q > Date.now() - 6 * 3600000) continue;
      if (!fets[k] && !llista.length) continue;
      await XC.desaRecordatoris(S, grup, llista);
      fets[k] = { h, q: Date.now() };
    }
    localStorage.setItem(CLAU_REC, JSON.stringify(fets));
  } catch (e) { /* ja es farà a la propera sincronització */ }
  finally { recEnCurs = false; }
}
const REC_OPC = [
  ['convocatoria', 'Convocatòries sense resposta', 'El dia abans del partit, a les famílies convocades que encara no han dit res.'],
  ['autoritzacio', 'Autoritzacions per signar', 'Als dos i als cinc dies, a les famílies que encara no l\'han signada.'],
  ['quotes', 'Quotes pendents', 'El dia 1 i el 15 de cada mes, a les famílies que tenen alguna quota per pagar.'],
  ['revisions', 'Revisions mèdiques', 'Cada dilluns, als entrenadors dels equips amb revisions caducades o a punt de caducar.'],
  ['resum', 'Resum del dilluns', 'A la junta: partits i entrenaments de la setmana i el que queda pendent.'],
];
async function editaRecordatoris() {
  const o = { ...G.OPC_REC, ...(C.club.recordatoris || {}) };
  const caixes = REC_OPC.map(([k, t, a]) => { const i = el('input', { type: 'checkbox', checked: !!o[k] }); return [k, i, el('label', { class: 'check-fila' }, i, el('span', { class: 'cos' }, el('b', {}, T(t)), el('small', { class: 'gris', style: 'display:block' }, T(a))))]; });
  const prog = el('div', {}, v5() ? el('p', { class: 'ajuda petit' }, T('Carregant...')) : el('p', { class: 'avis-club' }, ic('info'), T('Cal actualitzar el servidor del club (Ajustos) perquè els enviï sol.')));
  const r = dialeg(T('Recordatoris automàtics'), el('div', {},
    el('p', { class: 'ajuda' }, T('El servidor del club els envia sol, a l\'hora, encara que ningú no obri l\'app. Les famílies els reben si tenen els avisos activats.')),
    caixes.map(x => x[2]),
    el('p', { class: 'ajuda petit' }, T('La convocatòria automàtica es tria a cada equip (Ajustos → Equip).')),
    el('h2', {}, T('Programats')), prog), [[T('Cancel·la'), false], [T('Desa'), true]]);
  if (v5()) {
    XC.recordatorisProgramats(S).then(l => {
      const pend = l.filter(x => !x.enviat).sort((a, b) => a.quan - b.quan), env = l.filter(x => x.enviat);
      const grup = g => (g === 'club' ? T('Club') : etiquetaEquip(C.equips.find(t => t.id === g) || D));
      posa(prog, el('p', { class: 'ajuda petit' }, T('{p} per enviar · {e} enviats els darrers 7 dies.', { p: pend.length, e: env.length })),
        pend.length ? el('div', { class: 'llista' }, pend.slice(0, 12).map(x => el('div', { class: 'item' }, el('div', { class: 'cos' }, el('b', {}, x.titol),
          el('small', { class: 'gris' }, [new Date(x.quan).toLocaleString(L, { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }), grup(x.grup), x.text].join(' · ')))))) : null);
    }, () => posa(prog, el('p', { class: 'ajuda petit' }, T('No s\'ha pogut connectar amb el servidor del club.'))));
  }
  if (!await r) return;
  C.club.recordatoris = Object.fromEntries(caixes.map(([k, i]) => [k, i.checked]));
  desa(); avis(T('Desat.'));
  try { localStorage.removeItem(CLAU_REC); } catch (e) { /* res */ }
}

// ------------------------------------------------------------------ què cal fer avui (al resum del club)
function targetaPendents() {
  const eqs = C.equips.filter(t => !t.buit && potEscriureEquip(t));
  const P = G.pendentsClub(C, avui(), respostes(), eqs);
  const a = (txt, fer) => el('div', { class: 'item' + (fer ? ' clic' : ''), onclick: fer || null }, el('span', { class: 'cos' }, txt), fer ? el('span', { class: 'gris', 'aria-hidden': 'true' }, '›') : null);
  const anar = (t, v) => () => { canviaEquip(t.id); mostra(v); };
  const primer = k => P.equips.find(f => f[k]);
  const items = [
    ...P.avui.sort((x, y) => (x.e.hora || '').localeCompare(y.e.hora || '')).slice(0, 6).map(({ t, e }) => a(el('span', {}, el('b', {}, (e.hora || '') + ' '), etiquetaEquip(t) + ' · ' + (e.tipus === 'partit' ? (e.rival || T('Partit')) + (e.casa === false ? ' (' + T('a fora') + ')' : '') : T('Entrenament'))), anar(t, 'calendari'))),
    P.avui.length > 6 ? a(T('I {n} més avui.', { n: P.avui.length - 6 })) : null,
    ...P.conflictes.slice(0, 4).map(x => a(T('Conflicte de camp el {d}: {a} ({h1}) i {b} ({h2}).', { d: dataCurta(x.data), a: etiquetaEquip(x.a.t), b: etiquetaEquip(x.b.t), h1: x.a.e.hora, h2: x.b.e.hora }), anar(x.a.t, 'calendari'))),
    P.senseResposta ? a(T('{n} respostes pendents de les famílies per als partits d\'aquesta setmana.', { n: P.senseResposta }), anar(primer('senseResposta').t, 'calendari')) : null,
    P.autoritzacions ? a(T('{n} autoritzacions per signar.', { n: P.autoritzacions }), anar(primer('autoritzacions').t, 'plantilla')) : null,
    P.senseResultat ? a(T('{n} partits jugats sense resultat.', { n: P.senseResultat }), anar(primer('senseResultat').t, 'calendari')) : null,
    P.revisions ? a(T('{n} revisions mèdiques caducades o a punt de caducar.', { n: P.revisions }), anar(primer('revisions').t, 'plantilla')) : null,
    potTresoreria() && P.quotes ? a(T('{n} quotes pendents de cobrar.', { n: P.quotes }), anar(primer('quotes').t, 'quotes')) : null,
    ...(() => { if (!potGestionar()) return []; const R = G.resumLopivi(C.club.lopivi, avui()); const anaL = () => anarClub('docs', 'lopivi');
      return [!R.delegat && C.equips.some(t => !t.buit && t.jugadors.length) ? a(T('Falta el delegat o delegada de protecció (LOPIVI).'), anaL) : null,
        R.caducat + R.falta ? a(T('{n} persones del club amb el certificat o un títol caducat o sense certificat.', { n: R.caducat + R.falta }), anaL) : null]; })(),
    ...(() => { if (!potTresoreria() || !C.tresoreria || !C.tresoreria.loteria) return []; const R = G.resumLoteria(C.tresoreria.loteria);
      return [R.pendents ? a(T('Loteria: {n} talonaris per liquidar ({e}).', { n: R.pendents, e: eur(R.pendent) }), () => anarClub('treso', 'loteria')) : null]; })(),
    ...eqs.flatMap(t => {
      const pr = propersPartits(t)[0]; if (!pr) return [];
      const A = amonEquip(t), noms = j => j.map(x => x.nom.split(' ')[0]).join(', ');
      const sanc = t.jugadors.filter(j => sancionat(j, pr.data, t, A)), perill = t.jugadors.filter(j => A[j.id] && !A[j.id].pendents && A[j.id].perill);
      const eq = C.equips.length > 1 ? etiquetaEquip(t) + ': ' : '';
      return [sanc.length ? a(eq + T('sancionats per al partit del {d}: {l}.', { d: diaCurt(pr), l: noms(sanc) }), anar(t, 'plantilla')) : null,
        perill.length ? a(eq + T('a una groga de la sanció: {l}.', { l: noms(perill) }), anar(t, 'plantilla')) : null];
    }),
  ].filter(Boolean);
  const ins = el('div');
  if (S && esJunta() && v2()) XC.inscripcions(S).then(l => { if (l.length) posa(ins, a(T('{n} inscripcions noves per tramitar.', { n: l.length }), () => mostra('inscripcions'))); }, () => {});
  return el('div', { class: 'targeta per-fer' },
    el('div', { class: 'fila', style: 'justify-content:space-between;align-items:center' }, el('h2', { style: 'margin:0' }, T('Què cal fer')),
      el('small', { class: 'gris' }, T('Aquesta setmana: {p} partits i {e} entrenaments.', { p: P.partits, e: P.entrenos }))),
    items.length ? el('div', { class: 'llista' }, items) : el('p', { class: 'ajuda petit' }, T('Tot al dia.')), ins);
}

// ------------------------------------------------------------------ plantilles de comunicats
const PLANTILLES = [
  { titol: 'Autorització: sortida o torneig', signa: true, text: 'El dia ... anirem a ... per jugar ... Sortirem a les ... del camp i tornarem cap a les ... Cal portar l\'equipació, aigua i esmorzar. Signeu l\'autorització abans de dijous.' },
  { titol: 'Autorització: fotos i vídeos', signa: true, text: 'Durant la temporada farem fotos i vídeos dels partits i entrenaments per al web i les xarxes del club. Digueu-nos si autoritzeu que hi surti.' },
  { titol: 'Canvi d\'horari', text: 'Aquesta setmana l\'entrenament de ... passa a ... a les ... Gràcies!' },
  { titol: 'Entrenament anul·lat', text: 'Avui no hi ha entrenament per ... Ens veiem el proper dia.' },
  { titol: 'Reunió de famílies', text: 'Us convoquem a una reunió el ... a les ... al ... Parlarem de ...' },
  { titol: 'Material i equipació', text: 'Recordeu que cal portar ... Si us falta alguna peça de l\'equipació, parleu amb ...' },
];

// ================================================================== 2.7.1: ACTES DE LA FCF I GOLS POSATS A MÀ
// «Marc 2, Pau» (els gols de cada jugador d'un partit acabat; t = l'equip del partit)
function textGolejadors(e, t = D) {
  const p = e.partit; if (!p || !p.gols) return '';
  const n = {}; for (const g of p.gols) if (!g.rival && g.qui) n[g.qui] = (n[g.qui] || 0) + 1;
  const nomT = id => ((t.jugadors.find(j => j.id === id) || {}).nom || '?').split(' ')[0];
  return Object.entries(n).sort((a, b) => b[1] - a[1]).map(([id, k]) => nomT(id) + (k > 1 ? ' ' + k : '')).join(', ');
}
// diàleg: obrir les actes desades (moltes alhora) o enganxar el text d'una
async function actesFcf() {
  const fitxer = el('input', { type: 'file', accept: '.htm,.html,text/html', multiple: true, hidden: true });
  const text = el('textarea', { rows: 4, placeholder: T('…o copia tot el text de la pàgina de l\'acta (Ctrl+A, Ctrl+C) i enganxa\'l aquí.') });
  const nomF = el('span', { class: 'gris petit' });
  let fs = [];
  fitxer.onchange = () => { fs = [...fitxer.files]; nomF.textContent = fs.length === 1 ? fs[0].name : T('{n} actes', { n: fs.length }); };
  const r = await dialeg(T('Actes de la FCF'), el('div', {},
    el('p', { class: 'ajuda' }, T('L\'acta de cada partit a fcf.cat porta l\'alineació, els golejadors, les targetes i els canvis. Obre l\'acta i desa-la amb Ctrl+S («Pàgina web, només HTML»): després les pots obrir totes alhora.')),
    el('div', { class: 'fila', style: 'align-items:center;gap:10px;margin:4px 0 10px' }, el('label', { class: 'b sec petit' }, ic('puja'), el('span', {}, T('Obre les actes')), fitxer), nomF),
    campF(T('Text'), text),
    el('p', { class: 'ajuda petit' }, T('Cada acta va al seu equip i al seu partit del calendari (pel dia i el rival); si no hi és, es crea. Els partits que vas portar amb l\'app no es toquen.'))),
    [[T('Cancel·la'), false], [T('Continua'), true]]);
  if (!r) return;
  const textos = [];
  for (const f of fs) textos.push([f.name, await f.text()]);
  if (text.value.trim()) textos.push([T('Text enganxat'), text.value]);
  if (!textos.length) { avis(T('Obre una acta o enganxa\'n el text.')); return; }
  importaActes(textos);
}
async function importaActes(textos) {
  const nomClub = C.club.nom || (C.equips.find(t => !t.buit) || D).equip.nom || '';
  const plans = [], dolents = [];
  for (const [nomF, html] of textos) {
    let A = null;
    try { A = G.llegeixActaFcf(html); } catch (e) { A = null; }
    if (!A) { dolents.push(nomF); continue; }
    const o = G.partitsPerActa(A, C.equips, nomClub)[0];
    if (!o) { dolents.push(A.local + ' – ' + A.visitant); continue; }
    if (plans.some(x => x.A.data === A.data && x.A.local === A.local && x.A.visitant === A.visitant)) continue;
    plans.push({ A, ...o });
  }
  if (!plans.length) { avis(T('No he trobat cap partit dels equips del club en aquestes actes.') + (dolents.length ? ' (' + dolents.join(', ') + ')' : '')); return; }
  plans.sort((a, b) => (a.A.data || '').localeCompare(b.A.data || ''));
  const viu = x => x.e && x.e.partit && !x.e.partit.fcfActa;
  const afegir = {};
  const files = plans.map(x => {
    const R = G.partitDeActa(x.A, x.costat, x.t.jugadors, x.t.equip);
    x.R = R;
    const rival = x.costat === 'local' ? x.A.visitant : x.A.local;
    const chk = R.noTrobats.length ? el('input', { type: 'checkbox', checked: x.t.jugadors.length < 5 }) : null;
    if (chk) afegir[plans.indexOf(x)] = chk;
    return el('div', { class: 'item' }, el('div', { class: 'cos' },
      el('b', {}, (x.A.data ? dataCurta(x.A.data) + ' · ' : '') + etiquetaEquip(x.t) + ' · ' + (x.e ? x.e.rival : titolClub(rival)) + (R.gols ? ' · ' + R.gols.join(' – ') : '')),
      el('small', { class: 'gris', style: 'display:block' }, viu(x) ? T('Ja el vas portar amb l\'app: no es toca.')
        : [x.e ? null : T('Partit nou al calendari'), T('{n} jugadors', { n: R.convocats.length }), R.noTrobats.length ? T('{n} no són a la plantilla', { n: R.noTrobats.length }) : null].filter(Boolean).join(' · ')),
      chk && !viu(x) ? el('label', { class: 'check-fila petit' }, chk, el('span', { class: 'cos' }, T('Afegeix-los a la plantilla: {l}', { l: R.noTrobats.map(G.nomPersona).join(', ') }))) : null));
  });
  const senseCanvis = plans.some(x => !viu(x) && !x.R.ambCanvis);
  const ok = await dialeg(T('Actes de la FCF'), el('div', {},
    el('div', { class: 'llista' }, files),
    senseCanvis ? el('p', { class: 'ajuda petit' }, T('Algunes actes no porten els canvis: els suplents hi surten sense minuts. Ho pots corregir a «Gols i targetes» de cada partit.')) : null,
    dolents.length ? el('p', { class: 'avis-club' }, ic('info'), T('No s\'han pogut llegir: {l}', { l: dolents.join(', ') })) : null),
    [[T('Cancel·la'), false], [T('Importa'), true]]);
  if (!ok) return;
  let n = 0, nous = 0;
  plans.forEach((x, i) => {
    if (viu(x)) return;
    const t = x.t;
    if (afegir[i] && afegir[i].checked) {
      const B = x.A.equips[x.costat];
      for (const fl of [...B.titulars, ...B.suplents]) if (!G.jugadorDeActa(fl, t.jugadors)) t.jugadors.push({ id: nouId(), nom: G.nomPersona(fl.nom), dorsal: fl.dorsal || '', pos: '' });
      x.R = G.partitDeActa(x.A, x.costat, t.jugadors, t.equip);
    }
    const rival = titolClub(x.costat === 'local' ? x.A.visitant : x.A.local);
    let e = x.e;
    if (!e) { e = { id: nouId(), tipus: 'partit', data: x.A.data || avui(), hora: x.A.hora || '', rival, lloc: x.A.lloc ? titol(x.A.lloc) : '', casa: x.costat === 'local', convocats: [], assistencia: {} }; t.events.push(e); nous++; }
    e.partit = x.R.partit; e.convocats = x.R.convocats; if (x.R.gols) e.fcfGols = x.R.gols;
    if (!e.hora && x.A.hora) e.hora = x.A.hora;
    if (t.directe === e.id) t.directe = null;
    n++;
  });
  desa(); VISTES[vista]();
  avis(T('{n} actes importades.', { n }) + (nous ? ' ' + (nous === 1 ? T('Un partit nou al calendari.') : T('{n} partits nous al calendari.', { n: nous })) : ''));
}
// gols, targetes i qui ha jugat d'un partit ja jugat, a mà (si no es va portar amb l'app o per corregir l'acta)
async function editaGols(e) {
  const t = D;
  const viu = e.partit && !e.partit.fcfActa && !e.partit.manual;
  const parts = +t.equip.parts || 2, mp = +t.equip.minutsPart || 25, dur = parts * mp * 60000;
  const p = e.partit ? JSON.parse(JSON.stringify(e.partit)) : { part: parts, parts, minutsPart: mp, corre: null, temps: 0, tempsTotal: dur, camp: [], minuts: {}, entrades: {}, gols: [], canvis: [], targetes: [], acabat: true, comencat: true, manual: true };
  p.targetes = p.targetes || [];
  const conv = new Set(e.convocats || []);
  const llista = ordenats().filter(j => conv.has(j.id) || (p.minuts[j.id] || 0) > 0 || p.gols.some(g => g.qui === j.id));
  const tots = llista.length ? llista : ordenats();
  const gols = {}, grogues = {}, verm = {}, jugat = {};
  for (const j of tots) {
    gols[j.id] = p.gols.filter(g => !g.rival && g.qui === j.id).length;
    grogues[j.id] = p.targetes.filter(x => x.qui === j.id && x.color === 'groga').length;
    verm[j.id] = p.targetes.some(x => x.qui === j.id && (x.color === 'vermella'));
    jugat[j.id] = (p.minuts[j.id] || 0) > 0 || (!e.partit && conv.has(j.id));
  }
  let rivalG = p.gols.filter(g => g.rival).length;
  if (!e.partit && e.fcfGols) rivalG = e.fcfGols[1];
  const sensePropi = () => Math.max(0, p.gols.filter(g => !g.rival && !g.qui).length);
  let altres = sensePropi();
  if (!e.partit && e.fcfGols) altres = Math.max(0, e.fcfGols[0]);
  const comptador = (obj, id, max, on) => {
    const n = el('b', { class: 'num-gols' }, String(obj[id]));
    const canvia = d => { obj[id] = Math.max(0, Math.min(max, obj[id] + d)); n.textContent = String(obj[id]); if (on) on(); };
    return el('div', { class: 'compta-gols' }, el('button', { type: 'button', class: 'b sec petit', onclick: () => canvia(-1), 'aria-label': '−' }, '−'), n, el('button', { type: 'button', class: 'b sec petit', onclick: () => canvia(1), 'aria-label': '+' }, '+'));
  };
  const totalN = el('b'), pintaTotal = () => { totalN.textContent = (Object.values(gols).reduce((a, b) => a + b, 0) + altresO.v) + ' – ' + rivalO.v; };
  const altresO = { v: altres }, rivalO = { v: rivalG };
  const fila = j => el('div', { class: 'item fila-gols' }, dorsal(j.id), el('div', { class: 'cos' }, el('b', {}, j.nom),
    viu ? null : el('label', { class: 'check-fila petit' }, el('input', { type: 'checkbox', checked: jugat[j.id], onchange: ev => { jugat[j.id] = ev.target.checked; } }), el('span', {}, T('Ha jugat')))),
    el('div', { class: 'gols-tg' },
      el('small', { class: 'gris' }, T('Gols')), comptador(gols, j.id, 30, pintaTotal),
      el('button', { type: 'button', class: 'tg-boto', title: T('Targeta groga'), onclick: ev => { grogues[j.id] = (grogues[j.id] + 1) % 3; ev.currentTarget.dataset.n = grogues[j.id]; } , 'data-n': grogues[j.id] }, el('i', { class: 'tg groga' })),
      el('button', { type: 'button', class: 'tg-boto', title: T('Targeta vermella'), onclick: ev => { verm[j.id] = !verm[j.id]; ev.currentTarget.dataset.n = verm[j.id] ? 1 : 0; }, 'data-n': verm[j.id] ? 1 : 0 }, el('i', { class: 'tg vermella' }))));
  pintaTotal();
  const r = await dialeg(T('Gols i targetes'), el('div', {},
    el('div', { class: 'xifres' }, el('div', { class: 'xifra' }, el('small', {}, T('Resultat')), totalN)),
    el('div', { class: 'camps' },
      el('div', { class: 'camp' }, el('label', {}, T('Gols del rival')), comptador(rivalO, 'v', 40, pintaTotal)),
      el('div', { class: 'camp' }, el('label', {}, T('Nostres sense golejador')), comptador(altresO, 'v', 40, pintaTotal))),
    el('p', { class: 'ajuda petit' }, viu ? T('Aquest partit el vas portar amb l\'app: aquí només es corregeixen els gols i les targetes.') : T('Marca qui ha jugat i els gols de cadascú. Les targetes: toca la groga una o dues vegades.')),
    el('div', { class: 'llista' }, tots.map(fila))), [[T('Cancel·la'), false], [T('Desa'), true]]);
  if (!r) return;
  // gols: es manté el que ja hi era (minut, assistència) i s'afegeixen o es treuen els que calgui
  const nous = [];
  for (const j of tots) {
    const ja = p.gols.filter(g => !g.rival && g.qui === j.id);
    nous.push(...ja.slice(0, gols[j.id]));
    for (let k = ja.length; k < gols[j.id]; k++) nous.push({ min: null, part: parts, qui: j.id });
  }
  const jaA = p.gols.filter(g => !g.rival && !g.qui); nous.push(...jaA.slice(0, altresO.v)); for (let k = jaA.length; k < altresO.v; k++) nous.push({ min: null, part: parts, qui: null });
  const jaR = p.gols.filter(g => g.rival); nous.push(...jaR.slice(0, rivalO.v)); for (let k = jaR.length; k < rivalO.v; k++) nous.push({ min: null, part: parts, rival: true });
  p.gols = nous.sort((a, b) => (a.min ?? 999) - (b.min ?? 999));
  // targetes
  const tg = [];
  for (const j of tots) {
    const g0 = p.targetes.filter(x => x.qui === j.id && x.color === 'groga');
    tg.push(...g0.slice(0, grogues[j.id])); for (let k = g0.length; k < grogues[j.id]; k++) tg.push({ min: null, part: parts, qui: j.id, color: 'groga', ...(k ? { segona: true } : {}) });
    const v0 = p.targetes.find(x => x.qui === j.id && x.color === 'vermella');
    if (verm[j.id]) tg.push(v0 || { min: null, part: parts, qui: j.id, color: 'vermella' });
  }
  p.targetes = tg;
  if (!viu) {
    for (const j of tots) { if (jugat[j.id]) { if (!(p.minuts[j.id] > 0)) p.minuts[j.id] = dur; conv.add(j.id); } else p.minuts[j.id] = 0; }
    e.convocats = ordenats().map(j => j.id).filter(id => conv.has(id));
  }
  e.partit = p;
  e.fcfGols = FB.marcador(p);
  desa(); VISTES[vista](); avis(T('Desat.'));
}

// ================================================================== 2.7: PROTECCIÓ (LOPIVI), LOTERIA I SUBVENCIONS
// ------------------------------------------------------------------ entorn segur: delegat de protecció i documents del personal
// La LOPIVI demana a les entitats esportives amb menors un delegat o delegada de protecció, un protocol i que tot el
// personal tingui el certificat negatiu del Registre Central de Delinqüents Sexuals. Les dates només, mai el document.
const lopivi = () => { const x = C.club.lopivi = C.club.lopivi || {}; x.delegat = x.delegat || {}; x.personal = x.personal || []; return x; };
const DOC_LOP = { certificat: 'Certificat de delictes sexuals', titol: 'Títol d\'entrenador', auxilis: 'Primers auxilis', dea: 'DEA (desfibril·lador)' };
const XIP_LOP = { ok: ['Al dia', 'verd'], avis: ['Caduca aviat', 'taronja'], caducat: ['Caducat', 'vermell'], falta: ['Falta', 'vermell'], no: ['—', ''] };
const PROTOCOL_BASE = 'Si veus o et expliquen una situació de maltractament, assetjament o abús cap a un infant o adolescent del club:\n'
  + '1. Escolta\'l amb calma, creu-te\'l i no el pressionis amb preguntes.\n2. Si hi ha perill imminent, truca al 112.\n'
  + '3. Avisa el delegat o delegada de protecció el mateix dia. No ho comentis amb ningú més.\n'
  + '4. El delegat ho registra, avisa la família si escau i ho comunica als serveis socials o a la Infància Respon (116 111).\n'
  + '5. Es protegeix la intimitat de l\'infant en tot moment.';
function pintaLopivi(v) {
  const x = lopivi(), hui = avui();
  const R = G.resumLopivi(x, hui);
  const dl = x.delegat;
  const fila = p => {
    const e = G.estatPersonal(p, hui);
    return el('div', { class: 'item clic', onclick: () => editaPersonal(p) },
      el('div', { class: 'cos' }, el('b', {}, p.nom), el('small', { class: 'gris' }, [p.carrec, p.equip ? etiquetaEquip(C.equips.find(t => t.id === p.equip) || D) : null].filter(Boolean).join(' · '))),
      el('div', { class: 'xips-lop' }, G.DOCS_LOPIVI.filter(k => e[k] !== 'no').map(k => el('span', { class: 'xip ' + XIP_LOP[e[k]][1], title: T(DOC_LOP[k]) }, T(DOC_LOP[k]).split(' ')[0] + ': ' + T(XIP_LOP[e[k]][0])))));
  };
  posa(v,
    el('div', { class: 'targeta' + (R.delegat ? '' : ' destaca') },
      el('h3', {}, T('Delegat o delegada de protecció')),
      dl.nom ? el('p', {}, el('b', {}, dl.nom), el('br'), el('span', { class: 'gris' }, [dl.telefon, dl.correu].filter(Boolean).join(' · '))) : el('p', { class: 'ajuda' }, T('Encara no n\'hi ha. Les famílies el veuran a l\'enllaç de la família.')),
      el('div', { class: 'botons' }, boto(dl.nom ? T('Canvia') : T('Posa\'l'), 'escut', editaDelegat, 'sec petit'), boto(T('Protocol'), 'plantilla', editaProtocol, 'sec petit'), boto(T('Imprimeix'), 'baixa', imprimeixLopivi, 'sec petit'))),
    el('div', { class: 'xifres' },
      el('div', { class: 'xifra' }, el('small', {}, T('Personal')), el('b', {}, String(R.total))),
      el('div', { class: 'xifra' }, el('small', {}, T('Caducat')), el('b', { class: R.caducat ? 'pendent' : '' }, String(R.caducat))),
      el('div', { class: 'xifra' }, el('small', {}, T('Sense certificat')), el('b', { class: R.falta ? 'pendent' : '' }, String(R.falta))),
      el('div', { class: 'xifra' }, el('small', {}, T('Caduca aviat')), el('b', {}, String(R.avis)))),
    el('div', { class: 'fila', style: 'justify-content:space-between;align-items:center' }, el('h2', {}, T('Personal del club')),
      el('div', { class: 'fila' }, boto(T('Afegeix el cos tècnic'), 'plantilla', afegeixCosTecnic, 'sec petit'), boto(T('Persona nova'), 'mes', () => editaPersonal(null), 'sec petit'))),
    x.personal.length ? el('div', { class: 'llista' }, x.personal.slice().sort((a, b) => a.nom.localeCompare(b.nom, L)).map(fila))
      : el('p', { class: 'ajuda petit' }, T('Entrenadors, delegats, monitors del campus i tothom que estigui amb els jugadors.')),
    el('p', { class: 'ajuda petit privat' }, ic('cadenat'), T('Només es guarden les dates, mai els documents.')));
}
async function editaDelegat() {
  const dl = lopivi().delegat;
  const nomI = el('input', { value: dl.nom || '', maxlength: 60 }), telI = el('input', { value: dl.telefon || '', type: 'tel', maxlength: 20 }), corI = el('input', { value: dl.correu || '', type: 'email', maxlength: 80 });
  const r = await dialeg(T('Delegat o delegada de protecció'), el('div', {}, campF(T('Nom'), nomI), el('div', { class: 'camps' }, campF(T('Telèfon'), telI), campF(T('Correu'), corI)),
    el('p', { class: 'ajuda petit' }, T('Ha de tenir formació en protecció de la infància. Les famílies el poden contactar directament.'))), [[T('Cancel·la'), false], [T('Desa'), true]]);
  if (!r) return;
  Object.assign(dl, { nom: nomI.value.trim(), telefon: telI.value.trim(), correu: corI.value.trim() });
  desa(); pintaClubG();
}
async function editaProtocol() {
  const x = lopivi();
  const ta = el('textarea', { rows: 12, maxlength: 4000 }, x.protocol || T(PROTOCOL_BASE));
  const r = await dialeg(T('Protocol de protecció'), el('div', {}, el('p', { class: 'ajuda petit' }, T('Adapta\'l al club. Surt al full per imprimir i penjar al vestidor.')), ta), [[T('Cancel·la'), false], [T('Desa'), true]]);
  if (!r) return;
  x.protocol = ta.value.trim(); desa(); avis(T('Desat.'));
}
function imprimeixLopivi() {
  const x = lopivi(), dl = x.delegat;
  imprimeix(el('div', { class: 'full-informe' },
    el('h1', {}, (C.club.nom || '') + ' · ' + T('Protecció de la infància')),
    el('h2', {}, T('Delegat o delegada de protecció')), el('p', {}, dl.nom ? [dl.nom, dl.telefon, dl.correu].filter(Boolean).join(' · ') : '—'),
    el('h2', {}, T('Protocol')), (x.protocol || T(PROTOCOL_BASE)).split('\n').map(l => el('p', {}, l)),
    el('p', {}, T('Telèfons: emergències 112 · Infància Respon 116 111'))));
}
async function editaPersonal(p) {
  const nou = !p;
  p = p || { id: nouId(), nom: '', carrec: '', equip: '' };
  const nomI = el('input', { value: p.nom, maxlength: 60 }), carI = el('input', { value: p.carrec || '', maxlength: 40, placeholder: T('Entrenador, delegat, monitor...') });
  const eqI = el('select', {}, el('option', { value: '' }, T('Tot el club')), C.equips.filter(t => !t.buit).map(t => el('option', { value: t.id, selected: p.equip === t.id }, etiquetaEquip(t))));
  const d = k => el('input', { type: 'date', value: p[k] || '' });
  const dI = Object.fromEntries(G.DOCS_LOPIVI.map(k => [k, d(k)]));
  const r = await dialeg(nou ? T('Persona nova') : p.nom, el('div', {},
    el('div', { class: 'camps' }, campF(T('Nom'), nomI), campF(T('Càrrec'), carI)), campF(T('Equip'), eqI),
    campF(T('Certificat de delictes sexuals: data d\'emissió'), dI.certificat),
    el('div', { class: 'camps' }, campF(T('Títol: caduca el'), dI.titol), campF(T('Primers auxilis: caduca el'), dI.auxilis)), campF(T('DEA: caduca el'), dI.dea),
    el('p', { class: 'ajuda petit' }, T('El certificat el demanem cada any. En blanc, si no en té o no cal.'))),
    [...(nou ? [] : [[T('Esborra'), 'esborra', 'perill']]), [T('Cancel·la'), false], [T('Desa'), true]]);
  const x = lopivi();
  if (r === 'esborra') { x.personal = x.personal.filter(y => y !== p); desa(); pintaClubG(); return; }
  if (!r || !nomI.value.trim()) return;
  Object.assign(p, { nom: nomI.value.trim(), carrec: carI.value.trim(), equip: eqI.value });
  for (const k of G.DOCS_LOPIVI) { if (dI[k].value) p[k] = dI[k].value; else delete p[k]; }
  if (nou) x.personal.push(p);
  desa(); pintaClubG();
}
function afegeixCosTecnic() {
  const x = lopivi();
  const tenim = new Set(x.personal.map(p => slugNom(p.nom)));
  let n = 0;
  for (const t of C.equips.filter(q => !q.buit)) for (const tc of t.equip.tecnics || []) {
    if (!tc.nom || tenim.has(slugNom(tc.nom))) continue;
    x.personal.push({ id: nouId(), nom: tc.nom, carrec: tc.carrec || '', equip: t.id }); tenim.add(slugNom(tc.nom)); n++;
  }
  desa(); pintaClubG();
  avis(n ? T('{n} persones afegides. Posa-hi les dates dels documents.', { n }) : T('No hi ha cap tècnic nou als equips (es posen en importar el club de la FCF).'));
}
const slugNom = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// ------------------------------------------------------------------ loteria de Nadal i rifes
const loteria = () => { assegGestio(); const x = C.tresoreria.loteria = C.tresoreria.loteria || { numero: '', preu: 5, donatiu: 1, decim: 20, perTalonari: 20, talonaris: [] }; x.talonaris = x.talonaris || []; return x; };
function pintaLoteria(v) {
  const x = loteria(), R = G.resumLoteria(x);
  const qui = tl => tl.jid ? (((C.equips.find(t => t.id === tl.equip) || {}).jugadors || []).find(j => j.id === tl.jid) || {}).nom || tl.nom || '?' : tl.nom || '?';
  posa(v,
    el('div', { class: 'targeta' },
      el('div', { class: 'fila', style: 'justify-content:space-between;align-items:center' },
        el('div', {}, el('h3', { style: 'margin:0' }, x.numero ? T('Número {n}', { n: x.numero }) : T('Loteria de Nadal')),
          el('small', { class: 'gris' }, T('Participació de {p} € ({d} € de donatiu) · {t} per talonari', { p: nf(+x.preu || 0, 2), d: nf(+x.donatiu || 0, 2), t: x.perTalonari || 0 }))),
        boto(T('Configura'), 'ajustos', configLoteria, 'sec petit'))),
    el('div', { class: 'xifres' },
      el('div', { class: 'xifra' }, el('small', {}, T('Venudes')), el('b', {}, String(R.venudes) + ' / ' + R.lliurades)),
      el('div', { class: 'xifra' }, el('small', {}, T('Cobrat')), el('b', {}, eur(R.cobrat))),
      el('div', { class: 'xifra' }, el('small', {}, T('Pendent')), el('b', { class: R.pendent > 0 ? 'pendent' : '' }, eur(R.pendent))),
      el('div', { class: 'xifra' }, el('small', {}, T('Dècims a comprar')), el('b', {}, String(R.decims))),
      el('div', { class: 'xifra' }, el('small', {}, T('Benefici')), el('b', {}, eur(R.benefici)))),
    el('div', { class: 'fila', style: 'justify-content:space-between;align-items:center' }, el('h2', {}, T('Talonaris'), el('span', { class: 'compte' }, String(R.talonaris))),
      el('div', { class: 'fila' }, R.talonaris ? boto(T('Passa als comptes'), 'quotes', passaLoteria, 'sec petit') : null, boto(T('Talonaris per equip'), 'plantilla', repartLoteria, 'sec petit'), boto(T('Talonari'), 'mes', () => editaTalonari(null), 'petit'))),
    x.talonaris.length ? el('div', { class: 'llista' }, x.talonaris.map(tl => {
      const deu = (+tl.venudes || 0) * (+x.preu || 0) - (+tl.pagat || 0);
      return el('div', { class: 'item clic', onclick: () => editaTalonari(tl) },
        el('span', { class: 'xip' }, '#' + (tl.num || '')),
        el('div', { class: 'cos' }, el('b', {}, qui(tl)), el('small', { class: 'gris' }, [tl.equip ? etiquetaEquip(C.equips.find(t => t.id === tl.equip) || D) : null,
          T('{v} venudes, {r} retornades de {p}', { v: +tl.venudes || 0, r: +tl.retornades || 0, p: +tl.parts || +x.perTalonari || 0 })].filter(Boolean).join(' · '))),
        el('span', { class: 'xip ' + (deu > 0.001 ? 'taronja' : (+tl.venudes || 0) ? 'verd' : '') }, deu > 0.001 ? T('Deu {e}', { e: eur(deu) }) : (+tl.venudes || 0) ? T('Liquidat') : T('Lliurat')));
    })) : el('p', { class: 'ajuda petit' }, T('Dona un talonari a cada família (o en bloc, per equip) i apunta el que venen i el que paguen. Al final sabràs quants dècims cal comprar.')));
}
async function configLoteria() {
  const x = loteria();
  const i = (k, ph) => el('input', { value: x[k] ?? '', inputmode: 'decimal', placeholder: ph || '' });
  const I = { numero: el('input', { value: x.numero || '', maxlength: 5, inputmode: 'numeric', placeholder: '00000' }), preu: i('preu'), donatiu: i('donatiu'), decim: i('decim', '20'), perTalonari: i('perTalonari') };
  const r = await dialeg(T('Loteria de Nadal'), el('div', {},
    el('div', { class: 'camps' }, campF(T('Número'), I.numero), campF(T('Preu del dècim'), I.decim)),
    el('div', { class: 'camps' }, campF(T('Preu de la participació'), I.preu), campF(T('Donatiu inclòs'), I.donatiu)),
    campF(T('Participacions per talonari'), I.perTalonari),
    el('p', { class: 'ajuda petit' }, T('Exemple: participació de 5 € que juga 4 € i 1 € és donatiu per al club.'))), [[T('Cancel·la'), false], [T('Desa'), true]]);
  if (!r) return;
  const n = v => +String(v).replace(',', '.') || 0;
  Object.assign(x, { numero: I.numero.value.trim(), preu: n(I.preu.value), donatiu: n(I.donatiu.value), decim: n(I.decim.value) || 20, perTalonari: Math.round(n(I.perTalonari.value)) });
  desa(); pintaClubG();
}
async function editaTalonari(tl) {
  const x = loteria(), nou = !tl;
  tl = tl || { id: nouId(), num: x.talonaris.reduce((a, y) => Math.max(a, +y.num || 0), 0) + 1, equip: D.buit ? '' : D.id, jid: '', nom: '', parts: x.perTalonari, venudes: 0, retornades: 0, pagat: 0 };
  const eqI = el('select', {}, el('option', { value: '' }, '—'), C.equips.filter(t => !t.buit).map(t => el('option', { value: t.id, selected: tl.equip === t.id }, etiquetaEquip(t))));
  const jI = el('select');
  const omple = () => posa(jI, el('option', { value: '' }, T('Una altra persona')), ((C.equips.find(t => t.id === eqI.value) || {}).jugadors || []).slice().sort((a, b) => a.nom.localeCompare(b.nom, L)).map(j => el('option', { value: j.id, selected: tl.jid === j.id }, j.nom)));
  eqI.onchange = omple; omple();
  const n = (k) => el('input', { value: tl[k] ?? '', inputmode: 'decimal' });
  const I = { num: n('num'), nom: el('input', { value: tl.nom || '', maxlength: 60, placeholder: T('Si no és d\'un jugador') }), parts: n('parts'), venudes: n('venudes'), retornades: n('retornades'), pagat: n('pagat') };
  const r = await dialeg(nou ? T('Talonari nou') : T('Talonari #{n}', { n: tl.num }), el('div', {},
    el('div', { class: 'camps' }, campF(T('Número de talonari'), I.num), campF(T('Participacions'), I.parts)),
    el('div', { class: 'camps' }, campF(T('Equip'), eqI), campF(T('Jugador'), jI)), campF(T('Nom'), I.nom),
    el('div', { class: 'camps' }, campF(T('Venudes'), I.venudes), campF(T('Retornades'), I.retornades)), campF(T('Pagat (€)'), I.pagat)),
    [...(nou ? [] : [[T('Esborra'), 'esborra', 'perill']]), [T('Cancel·la'), false], [T('Desa'), true]]);
  if (r === 'esborra') { x.talonaris = x.talonaris.filter(y => y !== tl); desa(); pintaClubG(); return; }
  if (!r) return;
  const v = k => +String(I[k].value).replace(',', '.') || 0;
  Object.assign(tl, { num: Math.round(v('num')), equip: eqI.value, jid: jI.value, nom: I.nom.value.trim(), parts: Math.round(v('parts')), venudes: Math.round(v('venudes')), retornades: Math.round(v('retornades')), pagat: v('pagat') });
  if (nou) x.talonaris.push(tl);
  desa(); pintaClubG();
}
// un talonari per a cada jugador d'un equip, d'un cop
async function repartLoteria() {
  const x = loteria();
  const eqI = el('select', {}, C.equips.filter(t => !t.buit).map(t => el('option', { value: t.id, selected: t === D }, etiquetaEquip(t))));
  const r = await dialeg(T('Talonaris per equip'), el('div', {}, campF(T('Equip'), eqI), el('p', { class: 'ajuda petit' }, T('Un talonari de {n} participacions per a cada jugador que encara no en té.', { n: x.perTalonari || 0 }))), [[T('Cancel·la'), false], [T('Reparteix'), true]]);
  if (!r) return;
  const t = C.equips.find(q => q.id === eqI.value);
  let num = x.talonaris.reduce((a, y) => Math.max(a, +y.num || 0), 0), k = 0;
  for (const j of t.jugadors.filter(j => !j.baixa)) {
    if (x.talonaris.some(y => y.equip === t.id && y.jid === j.id)) continue;
    x.talonaris.push({ id: nouId(), num: ++num, equip: t.id, jid: j.id, nom: '', parts: x.perTalonari, venudes: 0, retornades: 0, pagat: 0 }); k++;
  }
  desa(); pintaClubG(); avis(T('{n} talonaris nous.', { n: k }));
}
// el que s'ha cobrat de la loteria, als comptes del club (un moviment; si ja hi era, s'actualitza)
function passaLoteria() {
  const x = loteria(), R = G.resumLoteria(x), K = comptes();
  let m = K.moviments.find(y => y.loteria === (x.numero || 'loteria') && G.temporada(y.data) === G.temporada(avui()));
  if (!m) { m = { id: nouId(), data: avui(), cat: 'loteria', loteria: x.numero || 'loteria' }; K.moviments.push(m); }
  Object.assign(m, { concepte: T('Loteria de Nadal') + (x.numero ? ' ' + x.numero : '') + ' · ' + T('{n} participacions', { n: R.venudes }), import: R.cobrat });
  desa(); avis(T('Als comptes: {e} cobrats de la loteria.', { e: eur(R.cobrat) }));
}

// ------------------------------------------------------------------ informe per a subvencions i memòria
async function informeSubvencions() {
  const I = G.informeSubvencions(C.club, C.equips, avui());
  const cap = [T('Equip'), T('Jugadors'), T('Nois'), T('Noies'), T('Fins a 12 anys'), T('De 13 a 18'), T('Més de 18'), T('Empadronats'), T('Llicències'), T('Tècnics')];
  const fila = f => [f.categoria, f.total, f.nois, f.noies, f.fins12, f.de13a18, f.mes18, f.empadronats ?? '—', f.llicencies, f.tecnics];
  const files = [...I.files.map(fila), [T('Total'), ...fila({ ...I.tot, categoria: '' }).slice(1)]];
  const K = C.tresoreria && C.tresoreria.comptes ? C.tresoreria.comptes.moviments.filter(m => G.temporada(m.data) === I.temporada) : [];
  const ing = K.filter(m => m.import > 0).reduce((a, m) => a + m.import, 0), des = -K.filter(m => m.import < 0).reduce((a, m) => a + m.import, 0);
  const falta = [I.tot.senseSexe ? T('{n} jugadors sense sexe', { n: I.tot.senseSexe }) : null, I.tot.senseEdat ? T('{n} sense data de naixement', { n: I.tot.senseEdat }) : null,
    I.municipi && I.tot.senseMunicipi ? T('{n} sense municipi', { n: I.tot.senseMunicipi }) : null, !I.municipi ? T('el municipi del club (fitxa del club)') : null].filter(Boolean);
  const full = () => el('div', { class: 'full-informe' }, el('h1', {}, (C.club.nom || '') + ' · ' + T('Memòria de la temporada {t}', { t: I.temporada })),
    el('table', { class: 'fi-taula' }, el('tr', {}, cap.map(c => el('th', {}, c))), files.map(f => el('tr', {}, f.map(x => el('td', {}, String(x)))))),
    K.length ? el('p', {}, T('Ingressos: {i} · Despeses: {d} · Saldo: {s}', { i: eur(ing), d: eur(des), s: eur(ing - des) })) : null,
    I.municipi ? el('p', {}, T('Empadronats a {m}: {n} de {t}.', { m: I.municipi, n: I.tot.empadronats, t: I.tot.total })) : null);
  const r = await dialeg(T('Informe per a subvencions'), el('div', {},
    el('p', { class: 'ajuda petit' }, T('Les taules que demanen els ajuntaments: jugadors per equip, sexe, edat i empadronats al municipi, i el resum econòmic.')),
    falta.length ? el('p', { class: 'avis-club' }, ic('info'), T('Per completar-lo falta: {l}.', { l: falta.join(', ') })) : null,
    el('div', { class: 'taula-panell' }, el('table', { class: 'panell' }, el('tr', {}, cap.map(c => el('th', {}, c))), files.map(f => el('tr', {}, f.map(x => el('td', {}, String(x))))))),
    K.length ? el('p', { class: 'ajuda petit' }, T('Ingressos: {i} · Despeses: {d} · Saldo: {s}', { i: eur(ing), d: eur(des), s: eur(ing - des) })) : null),
  [[T('Baixa\'l (Excel)'), 'csv', 'sec'], [T('Imprimeix'), 'imp', 'sec'], [T('Tanca'), false]]);
  if (r === 'csv') { baixa(csv([cap, ...files]), 'subvencions-' + I.temporada + '.csv', 'text/csv'); informeSubvencions(); }
  if (r === 'imp') imprimeix(full());
}

// ================================================================== 2.13: APP ENTRENADOR (la PDA de l'entrenador)
// esborra d'aquest aparell el club, les fotos i la sessió (desvincular o accés retirat)
async function esborraAparell() {
  aturaClub();
  await FOTOS.buida();
  S = null; desaS();
  C = clubBuit(); activa(C.actiu); desaLocal();
  PIN.esborra();
}
// pantalla per vincular el mòbil amb el club: el QR que dona la junta, l'enllaç o l'adreça i l'usuari
function pintaVincula() {
  const v = $('#v-vincula');
  posa(v, el('div', { class: 'vincula' },
    el('img', { class: 'vincula-logo', src: 'icons/simbol.png', alt: '' }),
    el('h1', {}, 'Entrenador'),
    el('p', { class: 'ajuda' }, T('L\'app dels entrenadors d\'un club que fa servir Xoriguer Futbol. Vincula aquest mòbil amb el teu club: la junta et dona un codi QR i la contrasenya.')),
    el('div', { class: 'vincula-botons' },
      boto(T('Escaneja el QR'), 'camera', escanejaQr),
      boto(T('Enganxa l\'enllaç'), 'enganxa', enganxaEnllac, 'sec'),
      boto(T('Entra amb l\'adreça i l\'usuari'), 'cadenat', () => entraClub(), 'sec')),
    el('ol', { class: 'vincula-passos ajuda petit' },
      el('li', {}, T('La junta crea el teu usuari (Ajustos → Usuaris) i et mostra el QR.')),
      el('li', {}, T('Escaneja\'l i escriu la contrasenya que t\'han donat.')),
      el('li', {}, T('Ja està: veuràs només els teus equips, i el que facis arribarà sol al club.'))),
    el('div', { class: 'botons centrat' }, enllacGuia('entrenador')),
    el('p', { class: 'ajuda petit' }, T('Ets de la junta o portes l\'equip pel teu compte? Fes servir l\'app Xoriguer Futbol: '),
      el('a', { href: 'https://xoriguer.dev/xoriguer-futbol/', target: '_blank', rel: 'noopener' }, 'xoriguer.dev/xoriguer-futbol'))));
}
// …#club=<adreça>&u=<usuari> -> entra
function obreEnllac(text) {
  const m = String(text || '').match(/#(club=[^\s]+)/);
  const h = m ? new URLSearchParams(m[1]) : null;
  if (!h || !h.get('club')) { avis(T('Aquest no és l\'enllaç del club.')); return false; }
  entraClub({ url: h.get('club'), u: h.get('u') || '', p: h.get('p') || '' });
  return true;
}
async function enganxaEnllac() {
  const t = el('textarea', { rows: 3, placeholder: 'https://xoriguer.dev/xoriguer-futbol/entrenador/#club=…' });
  if (!await dialeg(T('Enganxa l\'enllaç'), el('div', {}, el('p', { class: 'ajuda' }, T('L\'enllaç que t\'ha enviat la junta.')), t), [[T('Cancel·la'), false], [T('Continua'), true]])) return;
  obreEnllac(t.value);
}
// llibreries de QR (vendor/): només quan calen
const carregaScript = src => new Promise((ok, ko) => { if (document.querySelector('script[src="' + src + '"]')) { ok(); return; } const s = el('script', { src }); s.onload = ok; s.onerror = ko; document.head.append(s); });
async function escanejaQr() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { avis(T('Aquest aparell no deixa fer servir la càmera: enganxa l\'enllaç.')); return; }
  let flux;
  try { flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }); }
  catch (e) { avis(T('No s\'ha pogut obrir la càmera. Dona-li permís o enganxa l\'enllaç.')); return; }
  const video = el('video', { playsinline: true, muted: true, class: 'qr-video' });
  video.srcObject = flux;
  let fet = false, det = null;
  if ('BarcodeDetector' in window) { try { det = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { det = null; } }
  if (!det) { try { await carregaScript('vendor/jsQR.js'); } catch (e) { /* sense jsQR */ } }
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  const para = () => { fet = true; flux.getTracks().forEach(t => t.stop()); };
  const prom = dialeg(T('Escaneja el QR'), el('div', {}, video, el('p', { class: 'ajuda petit' }, T('Apunta al QR que et mostra la junta.'))), [[T('Cancel·la'), false]]);
  video.play().catch(() => {});
  const mira = async () => {
    if (fet) return;
    let txt = null;
    try {
      if (video.readyState >= 2) {
        if (det) { const r = await det.detect(video); if (r.length) txt = r[0].rawValue; }
        else if (window.jsQR) { cv.width = video.videoWidth; cv.height = video.videoHeight; cx.drawImage(video, 0, 0); const im = cx.getImageData(0, 0, cv.width, cv.height); const r = window.jsQR(im.data, im.width, im.height); if (r) txt = r.data; }
      }
    } catch (e) { /* el fotograma següent */ }
    if (txt && /#club=/.test(txt)) { para(); const f = document.querySelector('.dialeg-fons:last-of-type'); if (f) f.remove(); obreEnllac(txt); return; }
    setTimeout(mira, 250);
  };
  mira();
  await prom; para();
}
// la invitació d'un entrenador: QR (per a l'app Entrenador) i el missatge
async function invitacioEntrenador(x) {
  const l = enllacInvitacio(x.login, true);
  const text = T('Xoriguer Entrenador · {c}\nInstal·la l\'app Entrenador (xoriguer.dev) i escaneja el QR, o obre aquest enllaç:\n{l}\nUsuari: {u}\n(La contrasenya te la dono a part.)', { c: C.club.nom || T('Club'), l, u: x.login });
  const qr = el('div', { class: 'qr-caixa' });
  try { await carregaScript('vendor/qrcode.js'); const q = window.qrcode(0, 'M'); q.addData(l); q.make(); qr.innerHTML = q.createSvgTag({ cellSize: 6, margin: 3, scalable: true }); }
  catch (e) { qr.textContent = T('No s\'ha pogut fer el QR: envia l\'enllaç.'); }
  await dialeg(T('Vincula el mòbil de {n}', { n: x.nom || x.login }), el('div', {},
    el('p', { class: 'ajuda' }, T('Que obri l\'app Entrenador i escanegi aquest QR. Després, que escrigui la contrasenya.')),
    qr,
    x.contrasenya ? el('p', { class: 'ajuda' }, T('Contrasenya:'), ' ', el('b', { class: 'trenca' }, x.contrasenya)) : el('p', { class: 'ajuda petit' }, T('Si no recorda la contrasenya, posa-li una de nova (Contrasenya nova).')),
    el('pre', { class: 'invitacio' }, text),
    boto(T('Comparteix el missatge'), 'comparteix', () => comparteix(T('Invitació al club'), text), 'sec')), [[T('Fet'), true]]);
}
// PIN opcional de l'app Entrenador: es demana en obrir-la i en tornar-hi després de 5 minuts
const PIN = (() => {
  const K = 'xoriguer-futbol-entrenador-pin';
  const llegeix = () => { try { return JSON.parse(localStorage.getItem(K)); } catch (e) { return null; } };
  const hash = async (sal, pin) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sal + ':' + pin)))].map(b => b.toString(16).padStart(2, '0')).join('');
  let amagat = 0, obert = false, errors = 0, espera = 0;
  async function demana() {
    const P = llegeix();
    if (!ENT || !P || obert || !S) return;
    obert = true;
    const inp = el('input', { type: 'password', inputmode: 'numeric', maxlength: 8, autocomplete: 'off', class: 'pin-camp', 'aria-label': 'PIN' });
    const msg = el('p', { class: 'ajuda petit' });
    const capa = el('div', { class: 'pin-capa' }, el('div', { class: 'pin-caixa' },
      el('img', { src: 'icons/simbol.png', alt: '' }), el('h2', {}, T('Escriu el PIN')), inp, msg,
      boto(T('Obre'), 'cadenat', prova),
      el('button', { type: 'button', class: 'enllac', onclick: async () => {
        if (!await confirma(T('He oblidat el PIN'), T('Es desvincularà aquest mòbil i s\'esborraran les dades d\'aquí (al club hi continuen). Després el pots tornar a vincular.'), T('Desvincula'), true)) return;
        capa.remove(); obert = false; await esborraAparell(); mostra('vincula');
      } }, T('He oblidat el PIN'))));
    async function prova() {
      if (Date.now() < espera) { msg.textContent = T('Espera uns segons.'); return; }
      if (await hash(P.sal, inp.value) === P.h) { capa.remove(); obert = false; errors = 0; return; }
      errors++; inp.value = '';
      if (errors >= 5) { espera = Date.now() + 30000; errors = 0; msg.textContent = T('Massa intents: espera 30 segons.'); } else msg.textContent = T('PIN equivocat.');
    }
    inp.onkeydown = ev => { if (ev.key === 'Enter') prova(); };
    document.body.append(capa); setTimeout(() => inp.focus(), 50);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') amagat = Date.now();
    else if (amagat && Date.now() - amagat > 5 * 60000) demana();
  });
  return {
    te: () => !!llegeix(),
    mira: demana,
    esborra: () => { try { localStorage.removeItem(K); } catch (e) { /* res */ } },
    async posa() {
      const a = el('input', { type: 'password', inputmode: 'numeric', maxlength: 8 }), b = el('input', { type: 'password', inputmode: 'numeric', maxlength: 8 });
      if (!await dialeg(T('Posa un PIN'), el('div', {}, el('p', { class: 'ajuda' }, T('Es demanarà en obrir l\'app i en tornar-hi després de 5 minuts. Si perds el telèfon, la junta pot desactivar el teu usuari i les dades s\'esborren soles.')),
        el('div', { class: 'camps' }, campF(T('PIN (4 a 8 xifres)'), a), campF(T('Repeteix-lo'), b))), [[T('Cancel·la'), false], [T('Desa'), true]])) return;
      if (!/^\d{4,8}$/.test(a.value)) { avis(T('El PIN ha de tenir de 4 a 8 xifres.')); return; }
      if (a.value !== b.value) { avis(T('Els dos PIN no coincideixen.')); return; }
      const sal = [...crypto.getRandomValues(new Uint8Array(8))].map(x => x.toString(16).padStart(2, '0')).join('');
      localStorage.setItem(K, JSON.stringify({ sal, h: await hash(sal, a.value) }));
      avis(T('PIN desat.')); pintaAjustos();
    },
    async treu() {
      if (!await confirma(T('Treu el PIN'), T('L\'app s\'obrirà sense demanar-lo.'), T('Treu-lo'))) return;
      try { localStorage.removeItem(K); } catch (e) { /* res */ }
      avis(T('PIN tret.')); pintaAjustos();
    },
  };
})();

// ------------------------------------------------------------------ quant a i actualitzacions
const ACT = { nova: null, j: null, mirat: 0, error: false };
const esEscriptori = !!window.XEscriptori, esApk = !!(window.XActualitza && window.XActualitza.natiu);
const plataforma = () => (esApk ? 'Android' : esEscriptori ? 'Windows' : T('Web'));
const mesNova = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
async function llegeixVersioNova() {
  for (const b of ['https://xoriguer.dev/', 'https://xorigu3r.github.io/']) {
    try {
      const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 8000);
      const r = await fetch(b + 'versions/' + (ENT ? 'entrenador' : 'futbol') + '/versio.json?t=' + Date.now(), { cache: 'no-store', signal: ac.signal });
      clearTimeout(tm);
      if (r.ok) return await r.json();
    } catch (e) { /* el mirall */ }
  }
  throw new Error('xarxa');
}
async function actualitzaAra() {
  if (esEscriptori) {
    const a = el('a', { href: ACT.j.url, target: '_blank', rel: 'noopener' }); document.body.append(a); a.click(); a.remove();
    avis(T('S\'està baixant l\'instal·lador: obre\'l quan acabi.'));
    return;
  }
  try {
    const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
    if (reg) await reg.update().catch(() => {});
    if (window.caches) for (const k of await caches.keys()) if (k.startsWith('xoriguerfutbol-')) await caches.delete(k);
  } catch (e) { /* res */ }
  location.reload();
}
// en obrir l'app (i en tornar-hi al cap d'una hora): si hi ha versió nova, ho diu
async function buscaActualitzacio(manual) {
  if (esApk) {
    const e = document.getElementById('quant-estat');
    await window.XActualitza.comprova(manual, manual && e ? s => { e.textContent = s; } : undefined);
    return;
  }
  if (!manual && Date.now() - ACT.mirat < 3600e3) return;
  ACT.mirat = Date.now();
  try { ACT.j = await llegeixVersioNova(); ACT.error = false; } catch (e) { ACT.error = true; if (manual) avis(T('No s\'ha pogut comprovar: no hi ha connexió.')); pintaQuant(); return; }
  const v = esEscriptori ? ACT.j.versio : ACT.j.web;
  ACT.nova = v && mesNova(v, VERSIO) ? v : null;
  pintaQuant();
  if (!ACT.nova) { if (manual) avis(T('Ja tens la darrera versió ({v}).', { v: VERSIO })); return; }
  const enJoc = vista === 'partit' && directe() && directe().partit && directe().partit.comencat && !directe().partit.acabat;
  if (enJoc && !manual) { avis(T('Hi ha una versió nova ({v}): actualitza-la quan acabi el partit.', { v: ACT.nova })); return; }
  if (document.querySelector('.dialeg-fons') && !manual) return;
  const r = await dialeg(T('Hi ha una actualització'), el('p', { class: 'ajuda' }, T('Versió {v} (ara tens la {a}).', { v: ACT.nova, a: VERSIO })), [[T('Més tard'), false], [T('Actualitza'), true]]);
  if (r) actualitzaAra();
}
// 2.14.1: guies en PDF (a la web, guies/; no van dins de l'APK ni de l'app de Windows). 2.14.2: en l'idioma de l'app
// (Guia-Junta.pdf en català, Guia-Junta-es.pdf, -fr, -en; les fa eines/guies/fes.mjs)
const GUIES = { entrenador: ['Guia-Entrenador', 'Guia per als entrenadors'], junta: ['Guia-Junta', 'Guia per a la junta'], pont: ['Guia-Pont', 'Guia del pont i les opcions'] };
const fitxerGuia = k => { const l = document.documentElement.lang; return GUIES[k][0] + (['es', 'fr', 'en'].includes(l) ? '-' + l : '') + '.pdf'; };
const urlGuia = k => 'https://xoriguer.dev/xoriguer-futbol/guies/' + fitxerGuia(k);
const enllacGuia = (k, cls = 'sec') => el('a', { class: 'b ' + cls, href: urlGuia(k), target: '_blank', rel: 'noopener', download: fitxerGuia(k) }, ic('baixa'), el('span', {}, T(GUIES[k][1]) + ' (PDF)'));
// 2.16.0: avisos de privacitat (textos a js/privacitat.js, en 4 idiomes)
function docPriv(d, nota) {
  return el('div', { class: 'privacitat' }, nota ? el('p', { class: 'avis-club' }, ic('info'), nota) : null, d.intro ? el('p', {}, d.intro) : null,
    d.seccions.map(s => el('section', {}, el('h4', {}, s.h), s.ul ? el('ul', {}, s.ul.map(x => el('li', {}, x))) : null, (s.p || []).map(x => el('p', {}, x)))),
    d.peu ? el('p', { class: 'gris petit' }, d.peu) : null);
}
function mostraPrivacitat() { const d = XPRIV.app(document.documentElement.lang); dialeg(d.titol, docPriv(d), [[T('Tanca'), false]], { lliure: true }); }
const dadesPrivClub = c => ({ nom: c.nom || '', nif: c.nif || '', adreca: c.adreca || '', telefon: c.telefon || '', correu: c.correu || '',
  delegat: c.delegat || (c.lopivi && c.lopivi.delegat) || null, pont: !!c.pont });
// el que el club explica a les famílies (el club és el responsable); la junta el pot copiar
async function privacitatClub(club, junta) {
  const dd = dadesPrivClub(club || {});
  const d = XPRIV.club(document.documentElement.lang, dd);
  const falta = junta && !(dd.nom && dd.nif && dd.adreca && dd.correu);
  const r = await dialeg(d.titol, docPriv(d, junta ? T('Text per informar les famílies, fet amb les dades de la fitxa del club. Les famílies ja el veuen a la seva pantalla i al formulari d\'inscripció. Reviseu-lo abans de fer-lo servir en altres documents.')
    + (falta ? ' ' + T('Falten dades a la fitxa del club (nom, NIF, adreça o correu): afegiu-les a «Edita la fitxa» perquè surtin aquí.') : '') : null),
    [[T('Privacitat de l\'app'), 'app', 'sec'], junta ? [T('Copia el text'), 'copia'] : [T('Tanca'), false]], { lliure: true });
  if (r === 'app') mostraPrivacitat();
  else if (r === 'copia') comparteix(d.titol, XPRIV.text(d));
}
function pintaQuant() {
  const v = document.getElementById('ajustos-quant');
  if (!v) return;
  posa(v,
    el('div', { class: 'quant-cap' }, el('img', { src: 'icons/simbol.png', alt: '' }),
      el('div', { class: 'cos' }, el('b', {}, NOM_APP), el('div', { class: 'gris petit' }, T('Versió {v}', { v: VERSIO }) + ' · ' + plataforma()),
        S ? el('div', { class: 'gris petit' }, T('Servidor del club: versió {v}', { v: SINC.versio || '?' })) : null)),
    el('p', { class: 'ajuda petit', id: 'quant-estat' }, ACT.nova ? T('Hi ha una versió nova: {v}.', { v: ACT.nova }) : ACT.error ? T('No s\'ha pogut comprovar: no hi ha connexió.') : ACT.j ? T('Tens la darrera versió.') : ''),
    el('div', { class: 'botons' },
      ACT.nova ? boto(esEscriptori ? T('Baixa la versió {v}', { v: ACT.nova }) : T('Actualitza a la {v}', { v: ACT.nova }), 'baixa', actualitzaAra) : null,
      boto(T('Busca actualitzacions'), 'canvi', () => buscaActualitzacio(true), 'sec'),
      boto(T('Privacitat'), 'cadenat', mostraPrivacitat, 'sec'),
      el('a', { class: 'b sec', href: 'https://xoriguer.dev/', target: '_blank', rel: 'noopener' }, ic('info'), el('span', {}, 'xoriguer.dev'))),
    el('div', { class: 'guies' }, el('b', {}, T('Guies')),
      el('div', { class: 'botons' }, ENT ? null : enllacGuia('junta'), enllacGuia('entrenador'))));
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !esApk) buscaActualitzacio(false); });

// ------------------------------------------------------------------ inici
pontsAlDia();
// amb un club ja fet, l'app s'obre a la fitxa del club (si no hi ha cap partit en joc)
// (un enllaç d'inscripció o de família obre la seva pantalla; una família sense res més, la seva)
if (ENT) { mostra(directe() && directe().partit && directe().partit.comencat && !directe().partit.acabat ? 'partit' : 'calendari'); PIN.mira(); }
else if (formulariObert()) mostra('inscripcio');
else if (enllacFamiliaObert() || (FAM.length && !teDadesPropies())) mostra('familia');
// en obrir l'app, la pàgina del club (si hi ha un partit en joc, el partit)
else mostra(directe() && directe().partit && directe().partit.comencat && !directe().partit.acabat ? 'partit' : 'club');
obreS().then(() => { pontsAlDia(); return carregaFotos(); }).then(engegaClub);
engegaBustia();
invitacio();
if (!esApk) setTimeout(() => buscaActualitzacio(false), 4000);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
window.XActualitza?.inicia({ app: ENT ? 'entrenador' : 'futbol', versio: VERSIO });
})();
