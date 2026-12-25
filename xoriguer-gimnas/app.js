/* Xoriguer Gimnàs — l'app: inici, exercicis, rutines, sessió guiada (veu, compte enrere, repeticions), progrés i ajustos. */
import './figura.js';
const VERSIO = '1.2.4';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function llegeix(k, def) { try { const v = localStorage.getItem('xg.' + k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } }
function guarda(k, v) { try { localStorage.setItem('xg.' + k, JSON.stringify(v)); } catch (e) { /* */ } }

// ---------------- Ajustos, dades ----------------
const AJ = Object.assign({ idioma: '', veu: true, sons: true, pantalla: true, ritme: 1, descans: 0, cinta: 'verda', model: 'home', salut: false,
  subtitols: true, gran: false, rec: false, recHora: '18:00', pregunta: true, setmana: [],
  auto: true, dolors: [], polsMax: 0, baixa: true, mida: { min: 15, cinta: true, estoreta: true, moble: true, assegut: false, focus: 'tot' } }, llegeix('ajustos', {}));
const desaAj = () => guarda('ajustos', AJ);
let HIST = llegeix('historial', []);          // [{t, rutina, nom, min, ex, valora}]
let MEVES = llegeix('rutines', []);           // rutines pròpies (mateix format que RUTINES, amb nom en text)
let NIVELLS = llegeix('nivells', {});         // id de rutina -> factor (0,6 – 1,8)
let PROG = llegeix('programa', null);         // programa de 4 setmanes en marxa: {id, inici, fetes: ['setmana-sessió', ...]}
let REC = llegeix('recs', {});                // rècords: id de l'exercici -> {n, t} (la sèrie més llarga que has acabat)
let MED = llegeix('medalles', {});            // medalles guanyades: id -> quan
let PROVES = llegeix('proves', []);        // proves de forma física: [{t, cadira, passes, equilibri}]
let REP = llegeix('reptes', {});              // reptes: id -> {inici, dies: [dia, ...], acabat}
let LL = I18N.posa(AJ.idioma || localStorage.getItem('idioma') || '');
const T_ = (s, v) => I18N.t(s, v);
const IDX = () => Math.max(0, I18N.LLENGUES.indexOf(LL));
const tx = (a) => (Array.isArray(a) ? a[IDX()] || a[0] : String(a || ''));
const EX = (id) => window.EX_PER_ID[id];

// ---------------- Avisos, confirmacions i pantalles ----------------
let tAvis = null;
function diu(t, ms = 2600) { const a = $('#avis'); a.textContent = t; a.hidden = false; clearTimeout(tAvis); tAvis = setTimeout(() => { a.hidden = true; }, ms); }
function confirma(text, si = T_('Sí'), no = T_('No')) {
  return new Promise((ok) => {
    const m = $('#m-confirma');
    $('#conf-text').textContent = text; $('#conf-si').textContent = si; $('#conf-no').textContent = no;
    m.hidden = false;
    const fi = (r) => { m.hidden = true; $('#conf-si').onclick = $('#conf-no').onclick = null; ok(r); };
    $('#conf-si').onclick = () => fi(true); $('#conf-no').onclick = () => fi(false);
  });
}
const PILA = [];   // pantalles obertes, la de dalt al final
let SUBST = false;   // la propera pantalla substitueix la de dalt (sense history.back(), que en un mòbil lent arriba tard)
/** La pantalla que s'obre queda sempre damunt de les altres, encara que vagi abans al codi (19/12/2026: la rutina
 *  oberta des d'un grup de la pantalla principal quedava amagada darrere del grup). */
function aDalt(id) {
  const el = $('#' + id); el.style.zIndex = '';
  const base = parseInt(getComputedStyle(el).zIndex, 10) || 60;
  el.style.zIndex = String(base + PILA.length);
}
function obre(id) {
  if (SUBST && PILA.length) { SUBST = false; amaga(PILA.pop()); $('#' + id).hidden = false; PILA.push(id); aDalt(id); history.replaceState({ p: id }, ''); return; }
  SUBST = false; $('#' + id).hidden = false; PILA.push(id); aDalt(id); history.pushState({ p: id }, '');
}
function amaga(id) {
  $('#' + id).hidden = true;
  if (id === 'm-sessio') aturaSessio();
  if (id === 'm-fitxa' && FX) FX.pausat = true;
  if (id === 'm-video') VIDEO_CANCELA = true;
  if (id === 'm-proves') { aturaRellotgeProva(); PV = null; }
  if (id === 'm-com') COM = null;
}
function tancaDalt() { const id = PILA.pop(); if (id) amaga(id); }
let A_INICI = false;   // el botó «Pantalla principal»: tanca totes les pantalles d'una vegada
window.addEventListener('popstate', () => {
  if (A_INICI) { A_INICI = false; while (PILA.length) tancaDalt(); vista('v-inici'); return; }
  if (PILA.length) tancaDalt();
});
function aInici() {
  const n = PILA.length;
  if (!n) { vista('v-inici'); return; }
  A_INICI = true; history.go(-n);
}
const tanca = () => { if (PILA.length) history.back(); };
document.addEventListener('click', (e) => { if (e.target.classList && e.target.classList.contains('modal') && PILA.length) tanca(); });
function llista(titol, html) { $('#ml-titol').textContent = titol; $('#ml-cos').innerHTML = html; obre('m-llista'); }

// ---------------- Navegació ----------------
function vista(id) {
  $$('.vista').forEach((v) => v.classList.toggle('activa', v.id === id));
  $$('#peu button').forEach((b) => b.classList.toggle('activa', b.dataset.vista === id));
  scrollTo(0, 0);
  if (id === 'v-inici') pintaInici();
  if (id === 'v-exercicis') pintaExercicis();
  if (id === 'v-progres') pintaProgres();
  if (id === 'v-ajustos') pintaAjustos();
}
$$('#peu button').forEach((b) => b.addEventListener('click', () => vista(b.dataset.vista)));

// ---------------- Miniatures (una figura amagada fa les fotos) ----------------
let FOTOS = null; const MINI = new Map(); const CUA = [];
function miniatura(id) {
  if (MINI.has(id)) return MINI.get(id);
  if (!CUA.includes(id)) CUA.push(id);
  if (CUA.length === 1) setTimeout(fesMinis, 30);
  return 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
}
function fesMinis() {
  if (!FOTOS) { const c = document.createElement('canvas'); c.style.cssText = 'position:fixed;left:-2000px;top:0;width:260px;height:260px'; document.body.append(c); FOTOS = new Figura(c, { model: AJ.model }); FOTOS.viu = false; }
  if (!FOTOS.persona) { FOTOS.llest.then(() => setTimeout(fesMinis, 0)); return; }   // les fotos, amb la persona ja carregada
  const t0 = performance.now();
  while (CUA.length && performance.now() - t0 < 40) {
    const id = CUA.shift(), ex = EX(id); if (!ex) continue;
    const s = ex.seq, k = Math.min(ex.mini ?? 1, s.length - 1);
    let t = 0; for (let j = 0; j <= k; j++) t += s[j][1] + (j < k ? s[j][2] || 0 : 0); t = Math.max(0, t - 0.001);
    FOTOS.cinta.color(AJ.cinta);
    const url = FOTOS.foto({ ...ex, vista: { ...(ex.vista || {}), dist: (ex.vista?.dist || 4.4) * 0.92 } }, t);
    MINI.set(id, url);
    $$(`img[data-mini="${id}"]`).forEach((im) => { im.src = url; });
  }
  if (CUA.length) setTimeout(fesMinis, 16);
}
const img = (id, cls = '') => `<img class="${cls}" data-mini="${esc(id)}" src="${miniatura(id)}" alt="">`;
/** Imatge de la targeta d'una rutina: la persona fent-ne l'exercici que la representa (o el primer). */
const fotoRutina = (r) => { const id = r.foto || (totsItems(r)[0] || [])[0]; return `<div class="ri foto">${id && EX(id) ? img(id) : ''}</div>`; };

// ---------------- Quantitats i durades ----------------
const totes = () => [...window.RUTINES, ...MEVES];
const rutina = (id) => totes().find((r) => r.id === id);
const nomRutina = (r) => (r.propia ? r.nom : tx(r.nom));
function quant(exId, base, rid) {
  const ex = EX(exId), f = NIVELLS[rid] || 1;
  const n = Math.round(base * f);
  return ex.mode === 'temps' ? Math.max(10, Math.round(n / 5) * 5) : Math.max(3, n);
}
const fQuant = (exId, n) => (EX(exId).mode === 'temps' ? T_('{n} s', { n }) : T_('{n} rep.', { n }));
function segonsItem(exId, n) {
  const ex = EX(exId);
  const s = ex.mode === 'temps' ? n : (n / (ex.repsVolta || 1)) * POSA.durada(ex.seq) / AJ.ritme;
  return s * (ex.costats ? 2 : 1);
}
/** Parts d'una rutina: les pròpies en poden tenir unes quantes (escalfament, força...), cadascuna amb les seves voltes. */
const blocs = (r) => (r.blocs && r.blocs.length ? r.blocs : [{ nom: '', voltes: r.voltes || 1, items: r.items || [] }]);
const totsItems = (r) => blocs(r).flatMap((b) => b.items);
function durada(r) {
  const desc = AJ.descans || r.descans;
  let s = 0;
  for (const b of blocs(r)) { let sb = 0; for (const [id, n] of b.items) sb += segonsItem(id, quant(id, n, r.id)) + desc + 4; s += sb * b.voltes; }
  return Math.round(s / 60);
}
const usaCinta = (r) => totsItems(r).some(([id]) => EX(id).material === 'cinta');
const defQ = (e) => (e.mode === 'temps' ? e.segons : e.reps);
/** Quantitat d'un exercici que en substitueix un altre: la mateixa proporció respecte del que és normal per a cadascun. */
const quantPer = (de, a, n) => { const e = EX(de), x = EX(a); return x.mode === e.mode ? Math.max(x.mode === 'temps' ? 10 : 3, Math.round(n * defQ(x) / defQ(e))) : defQ(x); };

// ---------------- Zones que fan mal: exercicis que les carreguen ----------------
// Llista prudent: el que fa treballar fort aquella articulació o la posa en una postura que sovint molesta.
const DOLORS = {
  genoll: ['esquat-lent', 'salts-estrella', 'esquat-cinta', 'zancada', 'zancada-cinta', 'esquat-cadira', 'esquat-pausa', 'muntanyenc', 'genolls-cercles',
    'estirament-quadriceps', 'estirament-psoas', 'passes-laterals', 'balanceig-cames'],
  espatlla: ['cercles-bracos', 'bracos-enrere', 'bracos-endavant', 'press-espatlles-cinta', 'elevacions-laterals', 'elevacio-frontal', 'elevacio-y', 'flexions',
    'flexions-genolls', 'planxa', 'planxa-toc', 'planxa-lateral', 'muntanyenc', 'face-pull', 'rem-vertical', 'estirada-avall', 'llenyataire', 'triceps-cinta',
    'estirament-triceps', 'assegut-espatlles', 'respiracio-amunt'],
  esquena: ['pes-mort-cinta', 'rem-inclinat', 'superman', 'abdominals', 'bicicleta', 'elevacio-cames', 'tisores', 'gir-rus', 'barca', 'abdominal-invers',
    'muntanyenc', 'llenyataire', 'cintura-cercles', 'cercles-cintura', 'esfinx', 'salts-estrella'],
  canell: ['flexions', 'flexions-genolls', 'planxa', 'planxa-toc', 'muntanyenc', 'gat-vaca', 'gos-aus', 'patada-ruc', 'hidrant', 'estirament-taula'],
  coll: ['abdominals', 'bicicleta', 'cap-si', 'cap-no', 'gir-rus', 'barca', 'encongiments', 'superman'],
  maluc: ['zancada', 'zancada-cinta', 'estirament-psoas', 'piriforme', 'papallona', 'genolls-pit', 'genoll-pit', 'hidrant', 'almeja', 'almeja-cinta',
    'adductor-costat', 'balanceig-cames', 'cintura-cercles', 'cercles-cintura'],
};
const NOM_DOLOR = { genoll: 'Genolls', espatlla: 'Espatlles', esquena: 'Esquena (lumbars)', canell: 'Canells', coll: 'Coll', maluc: 'Malucs' };
const carrega = (id) => (AJ.dolors || []).some((z) => DOLORS[z] && DOLORS[z].includes(id));
/** Exercicis que en poden substituir un altre: la mateixa mena (escalfament, força...), millor de la mateixa zona i amb el mateix material. */
function alternatives(id, evita = []) {
  const e = EX(id);
  return EXERCICIS.filter((x) => x.id !== id && x.cat === e.cat && !carrega(x.id) && !evita.includes(x.id))
    .map((x) => ({ x, p: (x.zona === e.zona ? 4 : 0) + (x.material === e.material ? 2 : x.material === 'cap' ? 1 : -1) + (!!x.estoreta === !!e.estoreta ? 1 : 0)
      + (!!x.assegut === !!e.assegut ? 1.5 : 0) + (x.mode === e.mode ? 0.5 : 0) }))
    .sort((a, b) => b.p - a.p).map((o) => o.x);
}
/** La rutina amb els exercicis que carreguen les zones que et fan mal canviats per uns altres (o trets, si no n'hi ha cap). */
function adapta(r) {
  if (!(AJ.dolors || []).length) return { r, canvis: [] };
  const canvis = [], usats = new Set(totsItems(r).map(([id]) => id));
  const bs = blocs(r).map((b) => ({ ...b, items: b.items.map(([id, n]) => {
    if (!carrega(id)) return [id, n];
    const alt = alternatives(id, [...usats])[0] || alternatives(id)[0];
    canvis.push({ de: id, a: alt ? alt.id : null });
    if (!alt) return null;
    usats.add(alt.id); return [alt.id, quantPer(id, alt.id, n)];
  }).filter(Boolean) })).filter((b) => b.items.length);
  if (!canvis.length) return { r, canvis };
  return { r: { ...r, blocs: bs, items: bs.flatMap((b) => b.items), voltes: bs.length === 1 ? bs[0].voltes : 1 }, canvis };
}

// ---------------- Escalfament i estiraments automàtics ----------------
const esForca = (r) => { const it = totsItems(r); return it.filter(([id]) => EX(id).cat === 'forca').length * 2 > it.length; };
/** Rutines de força d'una sola part (les preparades i les teves): s'hi pot posar un escalfament al davant i estiraments al final. */
const teExtres = (r) => !r.prog && !r.repte && !r.mida && !String(r.id).startsWith('ex-') && blocs(r).length === 1 && esForca(r);
function ambExtres(r) {
  if (!AJ.auto || !teExtres(r)) return r;
  const its = totsItems(r), zones = new Set(its.map(([id]) => EX(id).zona));
  const assegut = its.filter(([id]) => EX(id).assegut || id === 'esquat-cadira').length * 2 >= its.length;
  const esc = assegut ? [['assegut-marxa', 40], ['assegut-bracos', 8], ['assegut-rotacio', 8], ['assegut-talons', 12]]
    : rutina('articular').items;   // l'escalfament de sempre (19/12/2026: l'usuari el vol sempre igual)
  let est;
  if (assegut) est = [['assegut-isquios', 25], ['assegut-lateral', 20]];
  else {
    est = [];
    if (zones.has('cames')) est.push(['estirament-quadriceps', 25], ['estirament-isquios', 25]);
    if (zones.has('pit') || zones.has('espatlles') || zones.has('braços')) est.push(['estirament-pit', 25], ['estirament-espatlla', 20]);
    if (zones.has('esquena') || zones.has('core')) est.push(['estirament-lateral', 20]);
    est = est.slice(0, 4); est.push(['respiracio', 4]);
  }
  const b0 = blocs(r)[0];
  const bs = [{ nom: T_('Escalfament'), voltes: 1, items: esc }, { nom: T_('Força'), voltes: b0.voltes, items: b0.items }, { nom: T_('Estiraments'), voltes: 1, items: est }];
  return { ...r, blocs: bs, items: bs.flatMap((b) => b.items), voltes: 1, extres: true };
}
/** El que es farà de debò: amb l'escalfament i els estiraments (si toca) i sense el que et fa mal. */
const efectiva = (r) => adapta(ambExtres(r));

// ---------------- Inici ----------------
const DIA = 86400000;
const diaDe = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
function ratxa() {
  const dies = new Set(HIST.map((h) => diaDe(h.t)));
  let d = diaDe(Date.now()); if (!dies.has(d)) d -= DIA;
  let n = 0; while (dies.has(d)) { n++; d = diaDe(d - DIA / 2); }
  return n;
}
function suggeriment() {
  const avui = HIST.filter((h) => diaDe(h.t) === diaDe(Date.now()));
  if (avui.length) return { r: 'recuperacio', text: T_('Ja has entrenat avui. Si vols, acaba amb uns estiraments.') };
  const ultima = HIST[0] && rutina(HIST[0].rutina);
  const ahir = HIST[0] && diaDe(Date.now()) - diaDe(HIST[0].t) === DIA;
  if (ultima && ultima.cat === 'forca' && ahir) return { r: 'recuperacio', text: T_('Ahir vas fer força: avui toca moure\'s suau i estirar.') };
  const forca = ['forca-cinta', 'cames', 'superior', 'forca-sense'];
  const n = HIST.filter((h) => forca.includes(h.rutina)).length;
  return { r: forca[n % forca.length], text: HIST.length ? T_('Avui et proposo aquesta sessió:') : T_('Per començar, et proposo aquesta sessió:') };
}
function targetaRutina(r) {
  const nivell = NIVELLS[r.id] && NIVELLS[r.id] !== 1 ? ' · ' + T_('nivell {n}', { n: Math.round(NIVELLS[r.id] * 100) + '%' }) : '';
  return `<div class="targeta rutina" data-rutina="${esc(r.id)}">${fotoRutina(r)}<div class="espai">
    <h3>${esc(nomRutina(r))}</h3><p>${esc(r.propia ? (blocs(r).length > 1 ? blocs(r).map((b, i) => b.nom || T_('Part {n}', { n: i + 1 })).join(' · ') : T_('{n} exercicis', { n: totsItems(r).length })) : tx(r.desc))}</p>
    <div class="meta">⏱ ${T_('{n} min', { n: durada(r) })} · ${T_('{n} exercicis', { n: totsItems(r).length })}${usaCinta(r) ? ' · 🎗️ ' + T_('cinta') : ''}${nivell}</div></div></div>`;
}
function pintaInici() {
  const s = suggeriment(), r = rutina(s.r), rx = ratxa(), pg = PROG && programa(PROG.id), seg = pg && properaSessio();
  $('#avui').innerHTML = `<h2>${HIST.length ? T_('Hola de nou!') : T_('Benvingut!')}</h2>
    ${rx ? `<p class="racha">🔥 ${rx === 1 ? T_('1 dia seguit') : T_('{n} dies seguits', { n: rx })}</p>` : ''}
    ${seg ? `<p class="suau">${esc(T_('Avui toca la sessió del teu programa:'))}</p>${targetaPrograma(pg)}` : htmlAvuiPla() || `<p class="suau">${esc(s.text)}</p>${targetaRutina(r)}`}`;
  const reptesEnMarxa = REPTES.filter((x) => REP[x.id] && !REP[x.id].acabat);
  $('#programes').innerHTML = `<div class="targeta mida" data-fes="obreMida"><div class="ri mida-ico" aria-hidden="true">⏱</div><div class="espai"><h3>${esc(T_('Sessió a mida'))}</h3>
      <p>${esc(T_('Digues quant temps tens i què tens a casa, i et preparo una sessió.'))}</p></div></div>`
    + `<div class="targeta mida" data-fes="obreSetmana"><div class="ri mida-ico" aria-hidden="true">🗓</div><div class="espai"><h3>${esc(T_('El teu pla de la setmana'))}</h3>
      <p>${esc(plaActiu() ? resumPla() : T_('Tria quins dies fas força, recuperació o descans, i et diré què toca cada dia.'))}</p></div></div>`
    + (tocaProves() ? `<div class="targeta mida" data-fes="obreProves"><div class="ri mida-ico" aria-hidden="true">📏</div><div class="espai"><h3>${esc(T_('Proves de forma física'))}</h3>
      <p>${esc(PROVES.length ? T_('Ja fa un mes de les últimes. Torna-les a fer per veure com has millorat.') : T_('Fes-les ara i repeteix-les cada mes per veure com millores.'))}</p></div></div>` : '')
    + (reptesEnMarxa.length ? `<div class="grup-rutines"><h2>${esc(T_('Els teus reptes'))}</h2>${reptesEnMarxa.map(targetaRepte).join('')}</div>` : '')
    + `<div class="grup-rutines"><h2>${esc(T_('Programes de 4 setmanes'))}</h2>${PROGRAMES.filter((x) => !seg || x.id !== pg.id).map(targetaPrograma).join('')}</div>`;
  pintaApartats();
  $('#rutines').innerHTML = `<div class="grup-rutines"><h2>${esc(T_('Més rutines'))}</h2>
    ${RUTINES.filter((x) => x.cat === 'completa' || x.id === 'escalfament').map(targetaRutina).join('')}</div>`;
  $('#meves').innerHTML = MEVES.length ? MEVES.map(targetaRutina).join('') : `<p class="suau petit">${T_('Encara no n\'has fet cap. Tria els exercicis que vulguis i desa-la.')}</p>`;
  actualitzaGiny();
}
// ---------------- Els tres apartats de dalt (19/12/2026): escalfament, força i recuperació ----------------
const MOBLES = (e) => e.cadira || e.esglao || e.taula || e.paret || e.ampolles || e.assegut;
/** On va cada exercici: amb cinta, a l'estoreta, amb objectes de casa (cadira, esglaó, taula) o sense res. */
const grupEx = (e) => (e.material === 'cinta' ? 'cinta' : e.estoreta ? 'estoreta' : MOBLES(e) ? 'casa' : 'sense');
// les que no van on diu la majoria dels seus exercicis
const GRUP_RUTINA = { 'forca-sense': 'sense', esquena: 'estoreta', espatlles: 'cinta' };
/** Una rutina va al grup on hi ha més exercicis seus (si empaten: cinta, estoreta, casa, sense). */
function grupRutina(r) {
  if (GRUP_RUTINA[r.id]) return GRUP_RUTINA[r.id];
  const n = { cinta: 0, estoreta: 0, casa: 0, sense: 0 };
  for (const [id] of totsItems(r)) n[grupEx(EX(id))]++;
  return Object.keys(n).reduce((a, k) => (n[k] > n[a] ? k : a), 'cinta');
}
const APARTATS = {
  forca: { titol: 'Exercicis de força', grups: [['cinta', 'rem-cinta'], ['estoreta', 'planxa'], ['casa', 'esquat-cadira'], ['sense', 'zancada']] },
  recuperacio: { titol: 'Exercicis de recuperació', grups: [['estoreta', 'postura-nen'], ['casa', 'estirament-taula'], ['sense', 'estirament-lateral'], ['cinta', 'diagonal-espatlla']] },
};
const NOM_GRUP = { cinta: 'Amb cinta elàstica', estoreta: 'Amb estoreta', casa: 'Amb objectes de casa', sense: 'Sense material' };
const SUB_GRUP = { cinta: 'Cinta lligada a la porta, sota els peus o en rodó', estoreta: 'Exercicis estirat o agenollat a terra', casa: 'Cadira, taula, paret, esglaó o ampolles d\'aigua', sense: 'Dret, sense res' };
const rutinesGrup = (cat, g) => RUTINES.filter((r) => (r.cat === cat || (cat === 'forca' && r.cat === 'asseguts')) && grupRutina(r) === g);
const exercicisGrup = (cat, g) => EXERCICIS.filter((e) => e.cat === cat && grupEx(e) === g);
function pintaApartats() {
  const esc0 = rutina('articular');
  const tessel = (cat, g, foto) => {
    const nr = rutinesGrup(cat, g).length, ne = exercicisGrup(cat, g).length;
    if (!nr && !ne) return '';
    return `<button class="tessel" data-grup="${cat}:${g}"><span class="ri foto">${img(foto)}</span><b>${esc(T_(NOM_GRUP[g]))}</b>
      <small>${esc([nr ? (nr === 1 ? T_('1 rutina') : T_('{n} rutines', { n: nr })) : '', T_('{n} exercicis', { n: ne })].filter(Boolean).join(' · '))}</small></button>`;
  };
  $('#apartats').innerHTML = `<section class="apartat"><h2>🔥 ${esc(T_('Exercicis d\'escalfament'))}</h2>
      <p class="suau petit">${esc(T_('Sempre els mateixos: de les mans als peus, abans de fer força.'))}</p>${targetaRutina(esc0)}</section>`
    + Object.entries(APARTATS).map(([cat, a]) => `<section class="apartat"><h2>${cat === 'forca' ? '💪' : '🌿'} ${esc(T_(a.titol))}</h2>
      <div class="tessels">${a.grups.map(([g, f]) => tessel(cat, g, f)).join('')}</div></section>`).join('');
}
function obreGrup(clau) {
  const [cat, g] = clau.split(':');
  const rs = rutinesGrup(cat, g), es = exercicisGrup(cat, g);
  $('#gr-nom').textContent = T_(cat === 'forca' ? 'Força' : 'Recuperació') + ' · ' + T_(NOM_GRUP[g]);
  $('#gr-cos').innerHTML = `<p class="suau">${esc(T_(SUB_GRUP[g]))}</p>`
    + (rs.length ? `<h2>${esc(T_('Rutines preparades'))}</h2>${rs.map(targetaRutina).join('')}` : '')
    + `<h2>${esc(T_('Exercicis d\'un en un'))}</h2><p class="suau petit">${esc(T_('Toca un exercici per veure com es fa.'))}</p>`
    + es.map((e) => `<div class="fila-ex" data-ex="${e.id}">${img(e.id)}<div class="espai"><b>${esc(tx(e.nom))}</b>
      <small>${esc(tx(EX_ZONES[e.zona]))}${e.costats ? ' · ' + esc(T_('cada costat')) : ''}</small></div><span class="quant">${esc(fQuant(e.id, defQ(e)))}</span></div>`).join('');
  obre('m-grup');
}
document.addEventListener('click', (e) => { const g = e.target.closest('[data-grup]'); if (g) obreGrup(g.dataset.grup); });
/** Què toca avui: la sessió del programa, la del repte o la que proposa l'app. */
function sessioAvui() {
  const pg = PROG && programa(PROG.id), seg = pg && properaSessio();
  if (seg) return sessioPrograma(pg, seg.w, seg.k);
  const rp = rutinaPla();
  if (rp) return rp;
  return rutina(suggeriment().r);
}
/** El giny de la pantalla d'inici del mòbil: dies seguits i la sessió d'avui. */
function actualitzaGiny() {
  if (!NATIU) return;
  const rx = ratxa(), r = sessioAvui();
  const fet = HIST.some((h) => diaDe(h.t) === diaDe(Date.now()));
  NATIU.giny({ linia1: rx ? '🔥 ' + (rx === 1 ? T_('1 dia seguit') : T_('{n} dies seguits', { n: rx })) : T_('Gimnàs'),
    linia2: (fet ? '✓ ' + T_('Avui ja has entrenat') + ' · ' : '') + T_('Avui: {nom}', { nom: nomRutina(r) }) + ' · ' + T_('{n} min', { n: durada(efectiva(r).r) }),
    boto: T_('Comença') }).catch(() => {});
}
document.addEventListener('click', (e) => { const r = e.target.closest('[data-rutina]'); if (r) obreRutina(r.dataset.rutina); });

// ---------------- Programes de 4 setmanes ----------------
const programa = (id) => PROGRAMES.find((x) => x.id === id);
const SETMANES = 4, PER_SETMANA = 3;
const clauSessio = (w, k) => `${w}-${k}`;
/** La sessió k (0-2) de la setmana w (0-3): una rutina per parts (escalfament, força, estiraments). */
function sessioPrograma(pg, w, k) {
  const ids = (w < 2 ? pg.s : pg.s2)[k], f = pg.f[w];
  const bs = ids.map((rid) => {
    const r = rutina(rid), forca = r.cat === 'forca';
    return { nom: nomRutina(r), voltes: r.voltes || 1, items: r.items.map(([id, n]) => [id, forca ? quantProg(id, n, f) : n]) };
  });
  return { id: 'prog-' + pg.id + '-' + clauSessio(w, k), prog: { id: pg.id, clau: clauSessio(w, k) }, propia: true, cat: 'propia', foto: pg.foto,
    nom: tx(pg.nom) + ' · ' + T_('Setmana {s}, sessió {n}', { s: w + 1, n: k + 1 }), descans: 20, blocs: bs, items: bs.flatMap((b) => b.items), voltes: 1 };
}
const quantProg = (id, n, f) => (EX(id).mode === 'temps' ? Math.max(10, Math.round(n * f / 5) * 5) : Math.max(3, Math.round(n * f)));
function properaSessio() {
  if (!PROG) return null;
  for (let w = 0; w < SETMANES; w++) for (let k = 0; k < PER_SETMANA; k++) if (!PROG.fetes.includes(clauSessio(w, k))) return { w, k };
  return null;
}
function targetaPrograma(pg) {
  const meu = PROG && PROG.id === pg.id, fetes = meu ? PROG.fetes.length : 0, seg = meu && properaSessio();
  const sub = meu ? (seg ? T_('Setmana {s}, sessió {n}', { s: seg.w + 1, n: seg.k + 1 }) : T_('Programa acabat!')) : T_('4 setmanes · 3 sessions per setmana');
  return `<div class="targeta rutina programa" data-programa="${esc(pg.id)}"><div class="ri foto">${img(pg.foto)}</div><div class="espai">
    <h3>${esc(tx(pg.nom))}</h3><p>${esc(tx(pg.desc))}</p><div class="meta">${esc(sub)}</div>
    ${meu ? `<div class="barra-prog"><div style="width:${Math.round(100 * fetes / (SETMANES * PER_SETMANA))}%"></div></div>` : ''}</div></div>`;
}
let PG = null;
function obrePrograma(id) {
  const pg = programa(id); if (!pg) return; PG = pg;
  const meu = PROG && PROG.id === id, seg = meu ? properaSessio() : { w: 0, k: 0 };
  $('#pr-nom').textContent = tx(pg.nom); $('#pr-desc').textContent = tx(pg.desc);
  let h = '';
  for (let w = 0; w < SETMANES; w++) {
    h += `<h3 class="setmana">${esc(T_('Setmana {s}', { s: w + 1 }))}</h3>`;
    for (let k = 0; k < PER_SETMANA; k++) {
      const r = sessioPrograma(pg, w, k), feta = meu && PROG.fetes.includes(clauSessio(w, k)), propera = seg && seg.w === w && seg.k === k;
      h += `<div class="sessio-p ${feta ? 'feta' : ''} ${propera ? 'propera' : ''}" data-sessio-p="${w}-${k}"><span class="marc">${feta ? '✓' : k + 1}</span>
        <div class="espai"><b>${esc(T_('Sessió {n}', { n: k + 1 }))}</b><small>${esc(r.blocs.map((b) => b.nom).join(' · '))} · ⏱ ${esc(T_('{n} min', { n: durada(r) }))}</small></div></div>`;
    }
  }
  $('#pr-setmanes').innerHTML = h;
  $('#pr-deixa').hidden = !meu;
  $('#pr-comenca').hidden = meu && !seg;
  $('#pr-comenca').textContent = '▶ ' + (meu ? T_('Comença la sessió {n} de la setmana {s}', { n: seg ? seg.k + 1 : 1, s: seg ? seg.w + 1 : 1 }) : T_('Comença el programa'));
  obre('m-programa');
}
document.addEventListener('click', (e) => {
  const pr = e.target.closest('[data-programa]'); if (pr) { obrePrograma(pr.dataset.programa); return; }
  const sp = e.target.closest('[data-sessio-p]'); if (sp && PG) { const [w, k] = sp.dataset.sessioP.split('-').map(Number); SUBST = false; obreRutina(sessioPrograma(PG, w, k)); }
});

// ---------------- Compartir una rutina amb un enllaç ----------------
// L'enllaç porta la rutina a dins (després del #, que no arriba a cap servidor): qui l'obre la veu a la web i la pot fer.
const WEB = 'https://xoriguer.dev/xoriguer-gimnas/';
const b64e = (t) => btoa(unescape(encodeURIComponent(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = (t) => decodeURIComponent(escape(atob(t.replace(/-/g, '+').replace(/_/g, '/'))));
function enllacRutina(r) {
  const bs = blocs(r);
  const d = { v: 1, n: nomRutina(r), d: AJ.descans || r.descans || 20,
    b: bs.map((b, i) => [b.nom || (bs.length > 1 ? T_('Part {n}', { n: i + 1 }) : ''), b.voltes, b.items.map(([id, n]) => [id, quant(id, n, r.id)])]) };
  return WEB + '#r=' + b64e(JSON.stringify(d));
}
function rutinaDeEnllac(h) {
  const m = /[#&]r=([A-Za-z0-9_-]+)/.exec(h || ''); if (!m) return null;
  try {
    const d = JSON.parse(b64d(m[1]));
    const bs = (Array.isArray(d.b) ? d.b : []).slice(0, 12).map(([nom, voltes, items]) => ({
      nom: String(nom || '').slice(0, 40), voltes: Math.max(1, Math.min(6, Math.round(+voltes) || 1)),
      items: (Array.isArray(items) ? items : []).slice(0, 80).filter((x) => Array.isArray(x) && EX(x[0]) && +x[1] > 0 && +x[1] <= 600).map(([id, n]) => [id, Math.round(+n)]),
    })).filter((b) => b.items.length);
    if (!bs.length) return null;
    const r = { id: 'p' + Date.now().toString(36), propia: true, rebuda: true, cat: 'propia', icona: '⭐', nom: String(d.n || T_('Rutina compartida')).slice(0, 60),
      descans: Math.max(5, Math.min(120, Math.round(+d.d) || 20)), items: bs.flatMap((b) => b.items), voltes: bs.length === 1 ? bs[0].voltes : 1 };
    if (bs.length > 1) r.blocs = bs;
    return r;
  } catch (e) { return null; }
}
function miraEnllac() {
  const r = rutinaDeEnllac(location.hash); if (!r) return;
  history.replaceState(history.state, '', location.pathname + location.search);
  if (!AJ.salut) { REBUDA = r; return; }   // primer l'avís de salut; la rutina s'obre després
  obreRutina(r);
}
let REBUDA = null;
window.addEventListener('hashchange', miraEnllac);

// ---------------- Exercicis ----------------
const FILTRE = { cat: '', mat: '', zona: '', text: '' };
// material: cinta, estoreta, mobles de casa (cadira, esglaó o taula), porta, o res de res
const MATERIAL = {
  cinta: (e) => e.material === 'cinta', estoreta: (e) => !!e.estoreta, moble: (e) => !!(e.cadira || e.esglao || e.taula), porta: (e) => !!e.porta,
  res: (e) => e.material !== 'cinta' && !e.estoreta && !e.cadira && !e.esglao && !e.taula && !e.porta,
};
const pla_ = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** Cerca per nom (en l'idioma triat i en català), zona i categoria. */
// sense fixar-se en el singular o el plural: «espatlla» troba «Espatlles» (s'escurça el final de cada paraula)
const arrel_ = (t) => pla_(t).split(/[^a-z0-9]+/).filter(Boolean).map((w) => (w.length > 4 ? w.replace(/(es|s|a|e|os)$/, '') : w));
const casa = (e, q) => {
  if (!q) return true;
  const fe = arrel_([tx(e.nom), e.nom[0], tx(EX_ZONES[e.zona]), tx(EX_CAT[e.cat])].join(' ')).join(' ');
  return arrel_(q).every((w) => fe.includes(w));
};
function pintaExercicis() {
  const xip = (grup, v, text) => `<button class="xip ${FILTRE[grup] === v ? 'activa' : ''}" data-filtre="${grup}" data-v="${v}">${esc(text)}</button>`;
  $('#filtre-cat').innerHTML = xip('cat', '', T_('Tots')) + Object.keys(EX_CAT).map((c) => xip('cat', c, tx(EX_CAT[c]))).join('');
  $('#filtre-zona').innerHTML = xip('zona', '', T_('Tot el cos')) + Object.keys(EX_ZONES).filter((z) => z !== 'tot').map((z) => xip('zona', z, tx(EX_ZONES[z]))).join('');
  $('#filtre-mat').innerHTML = xip('mat', '', T_('Tot el material')) + xip('mat', 'cinta', '🎗️ ' + T_('Amb cinta')) + xip('mat', 'estoreta', T_('Estoreta'))
    + xip('mat', 'moble', T_('Cadira, esglaó o taula')) + xip('mat', 'porta', '🚪 ' + T_('Porta')) + xip('mat', 'res', T_('Sense res'));
  const q = pla_(FILTRE.text.trim());
  const l = EXERCICIS.filter((e) => (!FILTRE.cat || e.cat === FILTRE.cat) && (!FILTRE.zona || e.zona === FILTRE.zona) && (!FILTRE.mat || MATERIAL[FILTRE.mat](e)) && casa(e, q));
  $('#n-ex').textContent = l.length ? (l.length === 1 ? T_('1 exercici') : T_('{n} exercicis', { n: l.length })) : T_('No hi ha cap exercici així. Prova de treure algun filtre.');
  $('#llista-ex').innerHTML = l.map((e) => `<button class="ex" data-ex="${e.id}">${img(e.id)}<b>${esc(tx(e.nom))}</b>
    <span class="etiq ${e.cat}">${esc(tx(EX_CAT[e.cat]))}</span>${e.material === 'cinta' ? '<span class="etiq">🎗️</span>' : ''}</button>`).join('');
}
document.addEventListener('click', (e) => {
  const f = e.target.closest('[data-filtre]'); if (f) { FILTRE[f.dataset.filtre] = f.dataset.v; pintaExercicis(); return; }
  const x = e.target.closest('[data-ex]'); if (x && !x.closest('#m-llista')) obreFitxa(x.dataset.ex);
});
$('#cerca-ex').addEventListener('input', (e) => { FILTRE.text = e.target.value; pintaExercicis(); });
// cercador de la llista per afegir exercicis a una rutina
document.addEventListener('input', (e) => {
  if (!e.target.matches('[data-cerca-llista]')) return;
  const q = pla_(e.target.value.trim());
  $$('#ml-cos [data-afegeix]').forEach((f) => { f.hidden = !casa(EX(f.dataset.afegeix), q); });
  $$('#ml-cos h3').forEach((h) => { let n = h.nextElementSibling, vist = false; while (n && n.tagName !== 'H3') { if (!n.hidden) vist = true; n = n.nextElementSibling; } h.hidden = !vist; });
});

// ---------------- Fitxa d'un exercici ----------------
let FX = null, FX_EX = null, FX_D = false;
/** Què cal per fer l'exercici (19/12/2026: abans els de cadira, paret o ampolles deien «Sense material»). */
function materials(ex) {
  const m = [];
  if (ex.material === 'cinta') m.push('🎗️ ' + T_('Cinta elàstica'));
  if (ex.ancora || (ex.porta && ex.material === 'cinta')) m.push('🚪 ' + T_('Porta'));
  if (ex.estoreta) m.push(T_('Estoreta'));
  if (ex.cadira || ex.assegut) m.push(T_('Cadira'));
  if (ex.taula) m.push(T_('Taula'));
  if (ex.paret || (ex.porta && ex.material !== 'cinta')) m.push(T_('Paret'));
  if (ex.esglao) m.push(T_('Esglaó'));
  if (ex.ampolles) m.push(T_('Ampolles d\'aigua'));
  return m.length ? m : [T_('Sense material')];
}
function obreFitxa(id) {
  const ex = EX(id); FX_EX = ex; FX_D = false;
  $('#fx-nom').textContent = tx(ex.nom);
  const et = [tx(EX_CAT[ex.cat]), tx(EX_ZONES[ex.zona]), ...materials(ex),
    fQuant(id, ex.mode === 'temps' ? ex.segons : ex.reps) + (ex.costats ? ' · ' + T_('cada costat') : '')];
  $('#fx-etiquetes').innerHTML = et.map((t) => `<span class="xip">${esc(t)}</span>`).join('');
  $('#fx-passos').textContent = tx(ex.passos);
  $('#fx-consell').textContent = tx(ex.consell);
  $('#fx-costat').hidden = !ex.costats;
  $('#fx-pausa').textContent = '⏸';
  obre('m-fitxa');
  if (!FX) FX = new Figura($('#fx-canvas'), { ritme: AJ.ritme, model: AJ.model });
  FX.ritme = AJ.ritme; FX.pausat = false; FX.onVolta = null;
  FX.exercici(ex, AJ.cinta);
  $('#fx-ajuda').style.opacity = 1; setTimeout(() => { $('#fx-ajuda').style.opacity = 0; }, 3500);
}

// ---------------- Rutines ----------------
let RU = null;
function obreRutina(id) {
  const r = typeof id === 'object' ? id : rutina(id); if (!r) return; RU = r;
  const { r: ef, canvis } = efectiva(r);
  $('#ru-nom').textContent = nomRutina(r);
  $('#ru-desc').textContent = r.propia ? '' : tx(r.desc);
  const rebuda = r.rebuda && !MEVES.some((m) => m.id === r.id), mida = r.mida && !MEVES.some((m) => m.id === r.id);
  $('#ru-rebuda').hidden = !(rebuda || mida);
  $('#ru-rebuda-text').textContent = mida ? T_('L\'he preparat ara per a tu. Si t\'agrada, desa-la; si no, en faig una altra.') : T_('T\'han enviat aquesta rutina. La pots fer ara o desar-la a les teves rutines.');
  $('#ru-altra').hidden = !mida;
  const desc = AJ.descans || ef.descans;
  const bs = blocs(ef), unBloc = bs.length === 1;
  $('#ru-xips').innerHTML = [`⏱ ${T_('{n} min', { n: durada(ef) })}`, !unBloc ? T_('{n} parts', { n: bs.length }) : bs[0].voltes > 1 ? T_('{n} voltes', { n: bs[0].voltes }) : T_('1 volta'), T_('Descans {n} s', { n: desc }),
    NIVELLS[r.id] && NIVELLS[r.id] !== 1 ? T_('nivell {n}', { n: Math.round(NIVELLS[r.id] * 100) + '%' }) : '']
    .filter(Boolean).map((t) => `<span class="xip">${esc(t)}</span>`).join('');
  $('#ru-extres-bloc').hidden = !teExtres(r);
  $('#ru-extres').checked = !!AJ.auto;
  const zones = (AJ.dolors || []).map((z) => T_(NOM_DOLOR[z]).toLowerCase()).join(', ');
  $('#ru-canvis').hidden = !canvis.length;
  $('#ru-canvis').innerHTML = canvis.length ? `<b>${esc(T_('Per cuidar-te ({zones}):', { zones }))}</b>` + canvis.map((c) => `<div>${esc(tx(EX(c.de).nom))} → ${c.a ? esc(tx(EX(c.a).nom)) : esc(T_('el trec'))}</div>`).join('') : '';
  $('#ru-llista').innerHTML = bs.map((b, bi) => (unBloc ? '' : `<h3 class="part">${esc(b.nom || T_('Part {n}', { n: bi + 1 }))}<small>${esc(b.voltes > 1 ? T_('{n} voltes', { n: b.voltes }) : T_('1 volta'))}</small></h3>`)
    + b.items.map(([eid, n]) => { const e = EX(eid); return `<div class="fila-ex" data-ex="${eid}">${img(eid)}
    <div class="espai"><b>${esc(tx(e.nom))}</b><small>${esc(tx(EX_ZONES[e.zona]))}${e.material === 'cinta' ? ' · 🎗️' : ''}${e.costats ? ' · ' + esc(T_('cada costat')) : ''}</small></div>
    <span class="quant">${esc(fQuant(eid, quant(eid, n, r.id)))}</span></div>`; }).join('')).join('');
  $('#ru-edita').setAttribute('aria-label', r.propia ? T_('Edita') : T_('Fes-ne una còpia per canviar-la'));
  if (!(PILA.length && PILA[PILA.length - 1] === 'm-rutina')) obre('m-rutina');
}
$('#ru-extres').addEventListener('change', (e) => { AJ.auto = e.target.checked; desaAj(); if (RU) obreRutina(RU); });

// ---------------- Editor de rutines pròpies ----------------
let ED = null;
let ED_BLOC = 0;   // la part on s'afegeix el que es tria a la llista
function obreEditor(r) {
  ED = r ? JSON.parse(JSON.stringify(r)) : { id: 'p' + Date.now().toString(36), propia: true, nom: '', cat: 'propia', voltes: 1, descans: 30, icona: '⭐', items: [] };
  if (!ED.propia || ED.prog) { ED = { ...ED, id: 'p' + Date.now().toString(36), propia: true, nom: nomRutina(r) + ' (' + T_('còpia') + ')', icona: '⭐' }; delete ED.desc; delete ED.prog; }
  ED.blocs = JSON.parse(JSON.stringify(blocs(ED)));
  if (!r) ED.blocs[0].voltes = 2;
  $('#ed-nom').value = ED.nom; $('#ed-descans').value = String(ED.descans);
  $('#ed-esborra').hidden = !MEVES.some((m) => m.id === ED.id);
  pintaEditor(); obre('m-editor');
}
function pintaEditor() {
  const opcions = (id, n) => {
    const v = EX(id).mode === 'temps' ? [15, 20, 25, 30, 40, 45, 60, 90] : [5, 6, 8, 10, 12, 15, 20, 25];
    if (!v.includes(n)) v.push(n);
    return v.sort((a, b) => a - b).map((x) => `<option value="${x}" ${x === n ? 'selected' : ''}>${esc(fQuant(id, x))}</option>`).join('');
  };
  const varies = ED.blocs.length > 1;
  $('#ed-llista').innerHTML = ED.blocs.map((b, bi) => `<div class="ed-bloc">
    <div class="ed-bloc-cap">${varies ? `<input data-ed-bnom="${bi}" maxlength="30" value="${esc(b.nom)}" placeholder="${esc(T_('Part {n}', { n: bi + 1 }))}" aria-label="${esc(T_('Nom de la part'))}">` : `<b class="espai">${esc(T_('Exercicis'))}</b>`}
      <select data-ed-bvoltes="${bi}" aria-label="${esc(T_('Voltes'))}">${[1, 2, 3, 4].map((v) => `<option value="${v}" ${v === b.voltes ? 'selected' : ''}>${esc(v > 1 ? T_('{n} voltes', { n: v }) : T_('1 volta'))}</option>`).join('')}</select>
      ${varies ? `<button class="icona" data-ed-bpuja="${bi}" aria-label="${esc(T_('Puja'))}">↑</button><button class="icona" data-ed-btreu="${bi}" aria-label="${esc(T_('Treu la part'))}">✕</button>` : ''}</div>
    ${b.items.length ? b.items.map(([id, n], i) => `<div class="fila-ex">${img(id)}<div class="espai"><b>${esc(tx(EX(id).nom))}</b></div>
    <select data-ed-n="${bi}:${i}" aria-label="${esc(T_('Quantitat'))}">${opcions(id, n)}</select>
    <button class="icona" data-ed-puja="${bi}:${i}" aria-label="${esc(T_('Puja'))}">↑</button><button class="icona" data-ed-treu="${bi}:${i}" aria-label="${esc(T_('Treu'))}">✕</button></div>`).join('')
    : `<p class="suau">${T_('Afegeix exercicis a la rutina.')}</p>`}
    <div class="dos"><button data-ed-afex="${bi}">＋ ${esc(T_('Exercici'))}</button><button data-ed-afru="${bi}">＋ ${esc(T_('Una rutina sencera'))}</button></div>
  </div>`).join('');
}
const edIdx = (v) => v.split(':').map(Number);
document.addEventListener('change', (e) => {
  const s = e.target.closest('[data-ed-n]'); if (s) { const [bi, i] = edIdx(s.dataset.edN); ED.blocs[bi].items[i][1] = +s.value; return; }
  const v = e.target.closest('[data-ed-bvoltes]'); if (v) { ED.blocs[+v.dataset.edBvoltes].voltes = +v.value; return; }
});
document.addEventListener('input', (e) => { const n = e.target.closest('[data-ed-bnom]'); if (n) ED.blocs[+n.dataset.edBnom].nom = n.value; });
document.addEventListener('click', (e) => {
  const p = e.target.closest('[data-ed-puja]'); if (p) { const [bi, i] = edIdx(p.dataset.edPuja), it = ED.blocs[bi].items; if (i > 0) [it[i - 1], it[i]] = [it[i], it[i - 1]]; else if (bi > 0) ED.blocs[bi - 1].items.push(it.shift()); pintaEditor(); return; }
  const t = e.target.closest('[data-ed-treu]'); if (t) { const [bi, i] = edIdx(t.dataset.edTreu); ED.blocs[bi].items.splice(i, 1); pintaEditor(); return; }
  const bp = e.target.closest('[data-ed-bpuja]'); if (bp) { const i = +bp.dataset.edBpuja; if (i > 0) [ED.blocs[i - 1], ED.blocs[i]] = [ED.blocs[i], ED.blocs[i - 1]]; pintaEditor(); return; }
  const bt = e.target.closest('[data-ed-btreu]'); if (bt) { ED.blocs.splice(+bt.dataset.edBtreu, 1); pintaEditor(); return; }
  const ax = e.target.closest('[data-ed-afex]'); if (ax) { ED_BLOC = +ax.dataset.edAfex; FES.edAfegeix(); return; }
  const ar = e.target.closest('[data-ed-afru]'); if (ar) {
    ED_BLOC = +ar.dataset.edAfru;
    llista(T_('Afegeix una rutina sencera'), totes().filter((r) => r.id !== ED.id).map((r) => `<div class="fila-ex" data-afegeix-ru="${esc(r.id)}">${fotoRutina(r)}<div class="espai"><b>${esc(nomRutina(r))}</b><small>${esc(T_('{n} exercicis', { n: totsItems(r).length }))} · ⏱ ${esc(T_('{n} min', { n: durada(r) }))}</small></div></div>`).join(''));
    return;
  }
  const a = e.target.closest('[data-afegeix]'); if (a) { const ex = EX(a.dataset.afegeix); ED.blocs[ED_BLOC].items.push([ex.id, ex.mode === 'temps' ? ex.segons : ex.reps]); tanca(); pintaEditor(); return; }
  const ru = e.target.closest('[data-afegeix-ru]'); if (ru) {
    const r = rutina(ru.dataset.afegeixRu), b = ED.blocs[ED_BLOC], rb = blocs(r);
    // una part buida i sense nom pren el nom i les voltes de la rutina
    if (!b.items.length && !b.nom && rb.length === 1) { b.nom = nomRutina(r); b.voltes = rb[0].voltes; }
    for (const x of rb) for (const [id, n] of x.items) b.items.push([id, n]);
    tanca(); pintaEditor();
  }
});

// ---------------- Veu i sons ----------------
const LANG = { ca: 'ca-ES', es: 'es-ES', fr: 'fr-FR', en: 'en-GB' };
let VEU = null;
function triaVeu() {
  if (!('speechSynthesis' in window)) return;
  const v = speechSynthesis.getVoices(), l = LANG[LL];
  VEU = v.find((x) => x.lang.replace('_', '-') === l) || v.find((x) => x.lang.toLowerCase().startsWith(LL)) || null;
}
if ('speechSynthesis' in window) { triaVeu(); speechSynthesis.onvoiceschanged = triaVeu; }
// A l'APK parla el TextToSpeech d'Android (connector XoriguerVeu): dins l'app, speechSynthesis sovint no fa res.
const C = window.Capacitor;
const VEU_NATIVA = C && C.isNativePlatform && C.isNativePlatform() ? ((C.Plugins && C.Plugins.XoriguerVeu) || (C.registerPlugin ? C.registerPlugin('XoriguerVeu') : null)) : null;
// Connector propi de l'APK: compartir amb les apps del mòbil i el recordatori diari (avís d'Android).
const NATIU = VEU_NATIVA ? ((C.Plugins && C.Plugins.XoriguerGimnas) || (C.registerPlugin ? C.registerPlugin('XoriguerGimnas') : null)) : null;
function callaVeu() {
  if (VEU_NATIVA) VEU_NATIVA.atura().catch(() => {});
  else if ('speechSynthesis' in window) speechSynthesis.cancel();
}
let tSub = null;
function subtitol(text) {
  const el = $('#ses-sub'); if (!el) return;
  if (!AJ.subtitols || !SES || !text) { el.hidden = true; return; }
  el.textContent = text; el.hidden = false;
  clearTimeout(tSub); tSub = setTimeout(() => { el.hidden = true; }, Math.max(2200, text.length * 75));
}
function parla(text, talla = true) {
  subtitol(text);
  if (!AJ.veu || !text) return;
  if (VEU_NATIVA) { VEU_NATIVA.parla({ text, idioma: LL, talla, baixa: !!AJ.baixa }).catch(() => {}); return; }
  if (!('speechSynthesis' in window)) return;
  try {
    if (talla) speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = LANG[LL]; if (VEU) u.voice = VEU; u.rate = 1.02;
    speechSynthesis.speak(u);
  } catch (e) { /* sense veu */ }
}
let AUDIO = null;
function xiulet(f = 880, ms = 140) {
  if (!AJ.sons) return;
  try {
    AUDIO = AUDIO || new (window.AudioContext || window.webkitAudioContext)();
    const o = AUDIO.createOscillator(), g = AUDIO.createGain(), t = AUDIO.currentTime;
    o.frequency.value = f; o.type = 'sine'; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    o.connect(g).connect(AUDIO.destination); o.start(t); o.stop(t + ms / 1000 + 0.05);
  } catch (e) { /* */ }
}

// ---------------- Escala d'esforç (0-10) ----------------
// La que fan servir a la rehabilitació cardíaca (Borg CR10): 0 = gens, 5 = dur, 10 = el màxim.
const COLOR_ESF = ['#8EE0B8', '#8EE0B8', '#A9E39A', '#C9E37E', '#E6DE6A', '#F2C94C', '#F5AE45', '#F7923F', '#F2743A', '#E85A37', '#E5533D'];
function pintaEscala(on) {
  const colors = on === 'com' ? [...COLOR_ESF].reverse() : COLOR_ESF;
  $$(`[data-escala="${on}"]`).forEach((el) => { el.innerHTML = colors.map((c, i) => `<button data-esforc="${i}" data-on="${on}" style="background:${c}" aria-label="${i}">${i}</button>`).join(''); });
}
/** És suau una part si la majoria dels seus exercicis són d'escalfament o de recuperació. */
const esSuau = (items) => items.length > 0 && items.filter(([id]) => EX(id).cat !== 'forca').length * 2 >= items.length;
const AVIS_ESFORC = () => T_('Has marcat un esforç molt alt. Baixa el ritme o atura\'t i descansa. Si notes dolor al pit, falta d\'aire, mareig o palpitacions, para i demana ajuda mèdica.');
function demanaEsforc(part, items) {
  const s = SES; if (!s) return;
  s.pausat = true; FS.pausat = true; callaVeu();
  s.partEsf = { part, items };
  $('#ef-part').textContent = part; pintaEscala('part'); $('#ses-esforc').hidden = false;
  parla(T_('Quin esforç has fet en aquesta part? De 0 a 10.'));
}
async function esforcPart(v) {
  const s = SES; $('#ses-esforc').hidden = true; if (!s) return;
  const { part, items } = s.partEsf || {}; s.partEsf = null;
  if (v != null) (s.esforcs = s.esforcs || []).push({ part, v });
  if (v != null && (v >= 9 || (v >= 7 && esSuau(items || [])))) {
    if (await confirma(AVIS_ESFORC(), T_('Acaba la sessió'), T_('Continua més suau'))) { if (SES) acaba(); return; }
    // la resta de la sessió, una quarta part menys
    for (let i = s.i + 1; i < s.passos.length; i++) s.passos[i].n = EX(s.passos[i].id).mode === 'temps' ? Math.max(10, Math.round(s.passos[i].n * 0.75 / 5) * 5) : Math.max(3, Math.round(s.passos[i].n * 0.75));
    diu(T_('D\'acord: la resta de la sessió serà més suau.'));
  }
  if (SES) { SES.pausat = false; FS.pausat = false; $('#ses-pausa').textContent = '⏸'; }
}

// ---------------- Sessió guiada ----------------
let SES = null, FS = null, BLOQ = null;
function pla(r) {
  const passos = [];
  const bs = blocs(r);
  bs.forEach((b, bi) => {
    const part = bs.length > 1 ? (b.nom || T_('Part {n}', { n: bi + 1 })) : '';
    for (let v = 1; v <= b.voltes; v++) b.items.forEach(([id, n], k) => {
      const q = quant(id, n, r.id), comu = { id, n: q, volta: v, voltes: b.voltes, part, nouBloc: !!part && v === 1 && k === 0 };
      if (EX(id).costats) { passos.push({ ...comu, costat: 'E' }); passos.push({ ...comu, costat: 'D', canvi: true, nouBloc: false }); } else passos.push(comu);
    });
  });
  return passos;
}
function comencaJa(r, com) {
  r = efectiva(r).r;
  if (!totsItems(r).length) { SUBST = false; diu(T_('Aquesta rutina no té exercicis.')); return; }
  // un programa comença quan se'n fa la primera sessió
  if (r.prog && (!PROG || PROG.id !== r.prog.id)) { PROG = { id: r.prog.id, inici: Date.now(), fetes: [] }; guarda('programa', PROG); }
  const passos = pla(r);
  SES = { r, passos, com, i: 0, fase: '', resta: 0, fet: 0, pausat: false, t0: Date.now(), ant: performance.now(), anunciat: {}, pols: [], recs: {}, tPols: 0, avisPols: 0 };
  obre('m-sessio');
  if (!FS) FS = new Figura($('#ses-canvas'), { ritme: AJ.ritme, model: AJ.model });
  FS.ritme = AJ.ritme;
  FS.onVolta = () => { if (SES && SES.fase === 'fes' && EX(SES.passos[SES.i].id).mode === 'reps') compta(); };
  $('#ses-veu').textContent = AJ.veu ? '🔊' : '🔇';
  $('#ses-complet').hidden = !document.fullscreenEnabled || !!VEU_NATIVA;
  pintaPols();
  if (AJ.pantalla && navigator.wakeLock) navigator.wakeLock.request('screen').then((b) => { BLOQ = b; }).catch(() => {});
  if (AUDIO && AUDIO.state === 'suspended') AUDIO.resume();
  fase('prepara');
  SES.rellotge = setInterval(tic, 100);
}
const exDe = (p) => (p.costat === 'D' ? EX_ALTRE(EX(p.id)) : EX(p.id));
function fase(f) {
  const s = SES, p = s.passos[s.i], ex = EX(p.id);
  s.fase = f; s.anunciat = {};
  const el = $('#m-sessio'); el.classList.toggle('descans', f === 'descans'); el.classList.toggle('prepara', f === 'prepara');
  $('#ses-progres').style.width = (100 * s.i / s.passos.length) + '%';
  const costat = ex.costats ? (p.costat === 'E' ? T_('Costat esquerre') : T_('Costat dret')) : '';
  $('#ses-costat').hidden = !costat; $('#ses-costat').textContent = costat;
  const volta = (p.part ? ' · ' + p.part : '') + (p.voltes > 1 ? ' · ' + T_('volta {a} de {b}', { a: p.volta, b: p.voltes }) : '');
  if (f === 'prepara') {
    s.resta = p.canvi ? 4 : 6;
    $('#ses-fase').textContent = (p.canvi ? T_('Canvia de costat') : T_('Prepara\'t')) + volta;
    $('#ses-nom').textContent = tx(ex.nom);
    $('#ses-consell').textContent = tx(ex.passos);
    FS.exercici(exDe(p), AJ.cinta); FS.pausat = false;
    parla((p.nouBloc ? p.part + '. ' : '') + (p.canvi ? T_('Canvia de costat') : T_('Ara: {nom}. {q}', { nom: tx(ex.nom), q: fQuantVeu(p.id, p.n) + (ex.costats ? ', ' + T_('cada costat') : '') })));
  } else if (f === 'fes') {
    s.fet = 0; s.resta = ex.mode === 'temps' ? p.n : 0;
    $('#ses-fase').textContent = T_('Som-hi!') + volta;
    $('#ses-consell').textContent = tx(ex.consell);
    FS.reinicia(); FS.pausat = false;
    xiulet(1175, 260); parla(T_('Som-hi!'));
  } else if (f === 'descans') {
    const seg = s.passos[s.i + 1], exs = EX(seg.id);
    s.resta = AJ.descans || s.r.descans;
    $('#ses-fase').textContent = T_('Descansa');
    $('#ses-nom').textContent = T_('Ara ve: {nom}', { nom: tx(exs.nom) });
    $('#ses-consell').textContent = tx(exs.passos);
    // l'etiqueta del costat és la de l'exercici que ve, no la del que s'acaba
    const cs = exs.costats ? (seg.costat === 'E' ? T_('Costat esquerre') : T_('Costat dret')) : '';
    $('#ses-costat').hidden = !cs; $('#ses-costat').textContent = cs;
    FS.exercici(exDe(seg), AJ.cinta); FS.pausat = false;
    parla(T_('Descansa. Ara ve: {nom}', { nom: tx(exs.nom) }));
  }
  pintaCompte();
}
const fQuantVeu = (id, n) => (EX(id).mode === 'temps' ? T_('{n} segons', { n }) : T_('{n} repeticions', { n }));
function pintaCompte() {
  const s = SES, p = s.passos[s.i], ex = EX(p.id);
  if (s.fase === 'fes' && ex.mode === 'reps') { $('#ses-n').textContent = s.fet; $('#ses-de').textContent = '/ ' + p.n; } else { $('#ses-n').textContent = Math.ceil(s.resta); $('#ses-de').textContent = T_('s'); }
}
function compta() {
  const s = SES, p = s.passos[s.i], ex = EX(p.id);
  s.fet = Math.min(p.n, s.fet + (ex.repsVolta || 1));
  pintaCompte();
  if (s.fet >= p.n) { xiulet(1320, 300); serieFeta(p); seguent(); return; }
  const queden = p.n - s.fet;
  parla(queden <= 3 && queden > 0 ? (queden === 1 ? T_('L\'última!') : T_('{n}, en queden {q}', { n: s.fet, q: queden })) : String(s.fet));
}
function tic() {
  const s = SES; if (!s) return;
  const ara = performance.now(), dt = (ara - s.ant) / 1000; s.ant = ara;
  // pulsacions del rellotge: una mostra cada segon i avís si passen del màxim
  if (POLS.bpm && ara - s.tPols >= 1000) {
    s.tPols = ara; s.pols.push(POLS.bpm);
    const alt = AJ.polsMax > 0 && POLS.bpm > AJ.polsMax;
    $('#ses-pols').classList.toggle('alt', alt);
    if (alt && ara - s.avisPols > 45000) { s.avisPols = ara; parla(T_('Tens les pulsacions altes. Baixa el ritme o descansa una estona.')); diu('❤ ' + POLS.bpm + ' · ' + T_('Tens les pulsacions altes. Baixa el ritme o descansa una estona.'), 5000); }
  }
  if (s.pausat) return;
  const p = s.passos[s.i], ex = EX(p.id);
  if (s.fase === 'fes' && ex.mode === 'reps') return;
  const abans = Math.ceil(s.resta);
  s.resta -= dt;
  const ara1 = Math.ceil(s.resta);
  if (ara1 !== abans) {
    pintaCompte();
    if (ara1 <= 3 && ara1 > 0) xiulet(ara1 === 1 ? 990 : 880);
    if (s.fase === 'fes') {
      if (ara1 === Math.round(p.n / 2) && p.n >= 30) parla(T_('Meitat'));
      else if (ara1 === 10 && p.n > 20) parla(T_('10 segons'));
    }
    if (s.fase === 'descans' && ara1 === 5) parla(T_('Prepara\'t'), false);
  }
  if (s.resta <= 0) {
    if (s.fase === 'prepara') fase('fes');
    else if (s.fase === 'fes') { serieFeta(p); seguent(); }
    else if (s.fase === 'descans') { s.i++; fase('prepara'); }
  }
}
function seguent() {
  const s = SES;
  if (s.i >= s.passos.length - 1) { acaba(); return; }
  const seg = s.passos[s.i + 1], ara = s.passos[s.i];
  if (seg.canvi) { s.i++; fase('prepara'); return; }
  fase('descans');
  if (seg.nouBloc && ara.part && !(s.r.extres && ara.part === T_('Escalfament'))) demanaEsforc(ara.part, blocs(s.r).find((b, i) => (b.nom || T_('Part {n}', { n: i + 1 })) === ara.part)?.items || []);
}
function acaba() {
  const s = SES, min = Math.max(1, Math.round((Date.now() - s.t0) / 60000));
  const reg = { t: Date.now(), rutina: s.r.id, nom: nomRutina(s.r), min, ex: s.passos.filter((p) => !p.canvi).length };
  if (s.esforcs && s.esforcs.length) reg.parts = s.esforcs;
  if (s.com && s.com.e != null) reg.estat = s.com.e;
  if (s.pols.length >= 20) { reg.polsMitja = Math.round(s.pols.reduce((a, b) => a + b, 0) / s.pols.length); reg.polsMax = Math.max(...s.pols); }
  HIST.unshift(reg); guarda('historial', HIST);
  if (s.r.prog && PROG && PROG.id === s.r.prog.id && !PROG.fetes.includes(s.r.prog.clau)) { PROG.fetes.push(s.r.prog.clau); guarda('programa', PROG); }
  marcaReptes(s.r);
  const novesMed = revisaMedalles();
  const recs = Object.entries(s.recs).filter(([id]) => EX(id));
  $('#fi-recs').hidden = !recs.length;
  $('#fi-recs').innerHTML = recs.length ? `<h2>🏅 ${esc(T_('Nous rècords'))}</h2>` + recs.map(([id, x]) => `<div class="fila-ex">${img(id)}<div class="espai"><b>${esc(tx(EX(id).nom))}</b>
    <small>${esc(fQuant(id, x.n))} · ${esc(T_('abans {n}', { n: fQuant(id, x.ant) }))}</small></div></div>`).join('') : '';
  $('#fi-medalles').hidden = !novesMed.length;
  $('#fi-medalles').innerHTML = novesMed.length ? `<h2>${esc(novesMed.length === 1 ? T_('Medalla nova!') : T_('Medalles noves!'))}</h2><div class="medalles">${novesMed.map(htmlMedalla).join('')}</div>` : '';
  $('#fi-pols').value = POLS.bpm || '';
  $('#fi-pols-info').textContent = reg.polsMitja ? T_('Pulsacions: mitjana {m}, màxim {x}', { m: reg.polsMitja, x: reg.polsMax }) : '';
  $('#fi-nota').value = '';
  aturaSessio();
  parla(T_('Ben fet! Sessió acabada.'));
  $('#fi-resum').textContent = T_('{nom}: {n} exercicis en {m} min.', { nom: reg.nom, n: reg.ex, m: min });
  // la sessió deixa pas a la pantalla final
  $('#m-sessio').hidden = true; PILA.splice(PILA.indexOf('m-sessio'), 1);
  pintaEscala('final');
  $('#m-final').hidden = false; PILA.push('m-final');
  history.replaceState({ p: 'm-final' }, '');
  SES_FI = reg; SES_FI_R = s.r;
}
let SES_FI = null, SES_FI_R = null;
function aturaSessio() {
  if (SES) clearInterval(SES.rellotge);
  $('#ses-esforc').hidden = true; $('#ses-sub').hidden = true;
  SES = null; if (FS) FS.pausat = true;
  callaVeu();
  if (BLOQ) { BLOQ.release().catch(() => {}); BLOQ = null; }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && SES && AJ.pantalla && navigator.wakeLock && !BLOQ) navigator.wakeLock.request('screen').then((b) => { BLOQ = b; }).catch(() => {}); });

// ---------------- Canviar un exercici durant la sessió ----------------
/** Canvia l'exercici d'ara (i les vegades que torna a sortir en aquesta sessió) per un altre. */
function canviaPas(nou) {
  const s = SES; if (!s) return;
  const vell = s.passos[s.i].id, ex = EX(nou), out = s.passos.slice(0, s.i);
  for (let i = s.i; i < s.passos.length; i++) {
    const p = s.passos[i];
    if (p.id !== vell) { out.push(p); continue; }
    if (p.costat === 'D' && i !== s.i) continue;   // l'altre costat ja surt amb el primer
    const { costat, canvi, ...resta } = p;
    const comu = { ...resta, id: nou, n: quantPer(vell, nou, p.n) };
    if (ex.costats) { out.push({ ...comu, costat: 'E' }); out.push({ ...comu, costat: 'D', canvi: true, nouBloc: false }); } else out.push(comu);
  }
  s.passos = out;
  s.pausat = false; FS.pausat = false; $('#ses-pausa').textContent = '⏸';
  fase('prepara');
}

// ---------------- Rècords ----------------
/** Una sèrie acabada: si és la més llarga que has fet mai d'aquest exercici, és un rècord. */
function serieFeta(p) {
  const s = SES, ant = REC[p.id];
  if (ant && p.n <= ant.n) return;
  REC[p.id] = { n: p.n, t: Date.now() }; guarda('recs', REC);
  if (ant && s) { const prev = s.recs[p.id]; s.recs[p.id] = { n: p.n, ant: prev ? prev.ant : ant.n }; setTimeout(() => parla(T_('Nou rècord!'), false), 400); }
}

// ---------------- Reptes ----------------
const REPTE = (id) => REPTES.find((x) => x.id === id);
/** Dies que ja has fet d'un repte (els seguits, si el repte ho demana). */
function diesRepte(x) {
  const st = REP[x.id]; if (!st) return 0;
  if (x.tipus === 'seguits') {
    const dies = new Set(HIST.filter((h) => h.t >= st.inici).map((h) => diaDe(h.t)));
    let d = diaDe(Date.now()); if (!dies.has(d)) d -= DIA;
    let n = 0; while (dies.has(d)) { n++; d = diaDe(d - DIA / 2); }
    return n;
  }
  return new Set(st.dies).size;
}
const repteFetAvui = (x) => !!REP[x.id] && (x.tipus === 'seguits' ? HIST.some((h) => h.t >= REP[x.id].inici && diaDe(h.t) === diaDe(Date.now())) : REP[x.id].dies.includes(diaDe(Date.now())));
/** La sessió d'avui d'un repte. */
function sessioRepte(x) {
  const d = Math.min(x.dies - 1, diesRepte(x));
  const base = { id: 'repte-' + x.id, repte: x.id, propia: true, cat: x.tipus === 'estira' ? 'recuperacio' : 'propia', foto: x.foto, descans: 30,
    nom: tx(x.nom) + ' · ' + T_('Dia {n}', { n: d + 1 }) };
  if (x.tipus === 'planxa') { const sg = 15 + Math.round(d * 45 / (x.dies - 1) / 5) * 5; return { ...base, voltes: 2, items: [['planxa', sg]] }; }
  if (x.tipus === 'esquats') { const n = 10 + Math.round(d * 20 / (x.dies - 1)); return { ...base, voltes: 2, descans: 45, items: [['esquat-lent', n]] }; }
  if (x.tipus === 'estira') { const r = rutina(['estira', 'estiraments-suaus', 'esquena', 'recuperacio'][d % 4]); return { ...base, voltes: r.voltes || 1, descans: r.descans, items: r.items }; }
  const r = rutina(suggeriment().r); return { ...base, cat: r.cat, voltes: r.voltes || 1, descans: r.descans, items: r.items };
}
function targetaRepte(x) {
  const st = REP[x.id], n = diesRepte(x), fet = st && st.acabat;
  const sub = fet ? T_('Repte aconseguit!') : st ? (repteFetAvui(x) ? T_('Fet avui! Demà, el dia {n}.', { n: n + 1 }) : T_('Dia {n} de {d}', { n: Math.min(x.dies, n + 1), d: x.dies })) : T_('{d} dies', { d: x.dies });
  return `<div class="targeta rutina" data-repte="${x.id}"><div class="ri foto">${img(x.foto)}</div><div class="espai"><h3>${esc(tx(x.nom))}</h3><p>${esc(tx(x.desc))}</p>
    <div class="meta">${esc(sub)}</div>${st ? `<div class="barra-prog"><div style="width:${Math.round(100 * Math.min(n, x.dies) / x.dies)}%"></div></div>` : ''}</div></div>`;
}
async function obreRepte(id) {
  const x = REPTE(id); if (!x) return;
  const st = REP[x.id];
  if (st && st.acabat) {
    if (await confirma(T_('Ja has aconseguit aquest repte. Vols tornar-lo a començar?'), T_('Torna a començar'), T_('No'))) { REP[x.id] = { inici: Date.now(), dies: [] }; guarda('reptes', REP); pintaProgres(); pintaInici(); }
    return;
  }
  if (!st) {
    if (!(await confirma(tx(x.desc) + '\n\n' + T_('Vols començar aquest repte avui?'), T_('Comença'), T_('Ara no')))) return;
    REP[x.id] = { inici: Date.now(), dies: [] }; guarda('reptes', REP);
  }
  if (repteFetAvui(x) && x.tipus !== 'estira' && x.tipus !== 'seguits') { diu(T_('Avui ja l\'has fet. Torna demà!')); pintaInici(); return; }
  obreRutina(sessioRepte(x));
}
/** En acabar una sessió: compta per als reptes que toca. */
function marcaReptes(r) {
  const avui = diaDe(Date.now());
  for (const x of REPTES) {
    const st = REP[x.id]; if (!st || st.acabat) continue;
    const compta = r.repte === x.id || (x.tipus === 'estira' && r.cat === 'recuperacio');
    if (compta && !st.dies.includes(avui)) st.dies.push(avui);
    if (diesRepte(x) >= x.dies) st.acabat = Date.now();
  }
  guarda('reptes', REP);
}

// ---------------- Medalles ----------------
const MEDALLES = [
  ['s1', '🥉', 'Primera sessió', (e) => e.n >= 1], ['s10', '🥈', '10 sessions', (e) => e.n >= 10], ['s25', '🥇', '25 sessions', (e) => e.n >= 25],
  ['s50', '🏅', '50 sessions', (e) => e.n >= 50], ['s100', '🏆', '100 sessions', (e) => e.n >= 100],
  ['r3', '🔥', '3 dies seguits', (e) => e.rx >= 3], ['r7', '🔥', 'Una setmana seguida', (e) => e.rx >= 7], ['r14', '🔥', 'Dues setmanes seguides', (e) => e.rx >= 14],
  ['r30', '🌟', 'Un mes seguit', (e) => e.rx >= 30], ['h5', '⏱', '5 hores entrenant', (e) => e.min >= 300], ['h20', '⏱', '20 hores entrenant', (e) => e.min >= 1200],
  ['prog', '🗓', 'Un programa de 4 setmanes', (e) => e.prog], ['rec', '🏅', 'Primer rècord', (e) => e.recs >= 1],
];
const totesMedalles = () => [...MEDALLES.map(([id, ic, nom, f]) => ({ id, ic, nom: T_(nom), f })),
  ...REPTES.map((x) => ({ id: 'repte-' + x.id, ic: '🎖', nom: tx(x.nom), f: () => !!(REP[x.id] && REP[x.id].acabat) }))];
function revisaMedalles() {
  const e = { n: HIST.length, rx: ratxa(), min: HIST.reduce((a, h) => a + h.min, 0), prog: !!(PROG && !properaSessio()), recs: Object.keys(REC).length && HIST.length > 1 ? 1 : 0 };
  const noves = [];
  for (const m of totesMedalles()) if (!MED[m.id] && m.f(e)) { MED[m.id] = Date.now(); noves.push(m); }
  if (noves.length) guarda('medalles', MED);
  return noves;
}
const htmlMedalla = (m, apagada) => `<div class="medalla ${apagada ? 'apagada' : ''}"><span>${m.ic}</span><small>${esc(m.nom)}</small></div>`;

// ---------------- Pulsacions (rellotge o banda de pit per Bluetooth) ----------------
// Un pulsòmetre estàndard (servei Heart Rate): bandes de pit i rellotges que emeten les pulsacions (al Garmin, «Emet freqüència cardíaca»).
const POLS = { bpm: 0, nom: '', estat: '', t: 0, dispositiu: null };
const potPols = () => !!NATIU || !!(navigator.bluetooth && navigator.bluetooth.requestDevice);
function pintaPols() {
  const el = $('#ses-pols'); if (!el) return;
  const viu = POLS.bpm && Date.now() - POLS.t < 6000;
  el.hidden = !viu || !SES; el.textContent = '❤ ' + POLS.bpm;
  const b = $('#aj-pols-estat'); if (b) b.textContent = POLS.estat === 'connectat' ? T_('Connectat: {nom}', { nom: POLS.nom || '—' }) + (viu ? ' · ❤ ' + POLS.bpm : '') : POLS.estat === 'buscant' ? T_('Buscant...') : T_('Cap rellotge connectat');
  const bb = $('#aj-pols-boto'); if (bb) bb.textContent = POLS.estat === 'connectat' || POLS.estat === 'buscant' ? T_('Desconnecta') : T_('Connecta un rellotge o una banda de pit');
}
const nouPols = (bpm) => { if (bpm > 25 && bpm < 240) { POLS.bpm = bpm; POLS.t = Date.now(); pintaPols(); } };
setInterval(() => { if (POLS.bpm && Date.now() - POLS.t > 6000) { POLS.bpm = 0; pintaPols(); } }, 3000);
async function connectaPols() {
  if (POLS.estat === 'connectat' || POLS.estat === 'buscant') {
    POLS.estat = ''; POLS.bpm = 0;
    if (NATIU) NATIU.desconnectaPols().catch(() => {});
    else if (POLS.dispositiu && POLS.dispositiu.gatt.connected) POLS.dispositiu.gatt.disconnect();
    localStorage.removeItem('xg.pols-adreca'); pintaPols(); return;
  }
  if (NATIU) {
    POLS.estat = 'buscant'; pintaPols();
    try { await NATIU.connectaPols({ adreca: localStorage.getItem('xg.pols-adreca') || '' }); }
    catch (e) {
      POLS.estat = ''; pintaPols();
      const m = String(e && e.message || e);
      diu(m.includes('bt-apagat') ? T_('Engega el Bluetooth del mòbil i torna-ho a provar.') : m.includes('permis') ? T_('Cal que deixis que Gimnàs faci servir el Bluetooth.') : T_('No he trobat cap pulsòmetre. Posa el rellotge a emetre les pulsacions i torna-ho a provar.'), 5000);
    }
    return;
  }
  try {
    const d = await navigator.bluetooth.requestDevice({ filters: [{ services: ['heart_rate'] }] });
    POLS.dispositiu = d; POLS.nom = d.name || ''; POLS.estat = 'buscant'; pintaPols();
    const srv = await (await d.gatt.connect()).getPrimaryService('heart_rate');
    const ch = await srv.getCharacteristic('heart_rate_measurement');
    ch.addEventListener('characteristicvaluechanged', (e) => { const v = e.target.value, f = v.getUint8(0); nouPols(f & 1 ? v.getUint16(1, true) : v.getUint8(1)); });
    await ch.startNotifications();
    POLS.estat = 'connectat'; pintaPols();
    d.addEventListener('gattserverdisconnected', () => { POLS.estat = ''; POLS.bpm = 0; pintaPols(); });
  } catch (e) { POLS.estat = ''; pintaPols(); if (e && e.name !== 'NotFoundError') diu(T_('No m\'he pogut connectar al pulsòmetre.')); }
}
if (NATIU && NATIU.addListener) {
  NATIU.addListener('pols', (d) => {
    if (d.estat) { POLS.estat = d.estat; if (d.nom) POLS.nom = d.nom; if (d.adreca && d.estat === 'connectat') localStorage.setItem('xg.pols-adreca', d.adreca); }
    if (d.bpm) nouPols(d.bpm); else pintaPols();
  });
}

// ---------------- Sessió a mida ----------------
/** Nombres aleatoris repetibles (la mateixa llavor, la mateixa sessió). */
const aleatori = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function generaMida(o, llavor) {
  const rnd = aleatori(llavor), barreja = (l) => l.map((x) => [rnd(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const pot = (e) => (e.material !== 'cinta' || o.cinta) && (!e.estoreta || o.estoreta) && (!(e.cadira || e.esglao || e.taula) || o.moble) && !carrega(e.id)
    && (o.assegut ? (e.assegut || e.id === 'esquat-cadira') : !e.assegut);
  const zona = { tot: () => true, cames: (e) => e.zona === 'cames', superior: (e) => ['espatlles', 'braços', 'pit', 'esquena'].includes(e.zona), core: (e) => ['core', 'esquena'].includes(e.zona) }[o.focus] || (() => true);
  const desc = o.min <= 10 ? 15 : 20, total = o.min * 60;
  const tItem = (id, n) => segonsItem(id, n) + desc + 4;
  const usats = new Set();
  const omple = (pool, seg, max) => {
    const out = []; let t = 0;
    for (const e of pool) { if (t >= seg || out.length >= max) break; if (usats.has(e.id)) continue; usats.add(e.id); const n = defQ(e); out.push([e.id, n]); t += tItem(e.id, n); }
    return { out, t };
  };
  const de = (cat, f = () => true) => barreja(EXERCICIS.filter((e) => e.cat === cat && pot(e) && f(e)));
  let bs;
  if (o.focus === 'estirar') {
    const a = omple(de('escalfament'), total * 0.3, 8), b = omple(de('recuperacio'), total - a.t, 14);
    bs = [{ nom: T_('Moure\'s'), voltes: 1, items: a.out }, { nom: T_('Estiraments'), voltes: 1, items: b.out }];
  } else {
    const a = omple(de('escalfament'), Math.max(120, total * 0.2), 8);
    const c = omple(de('recuperacio'), Math.max(90, total * 0.18), 6);
    const resta = Math.max(120, total - a.t - c.t), voltes = o.min >= 10 ? 2 : 1;
    let pool = de('forca', zona); if (pool.length < 3) pool = [...pool, ...de('forca')];
    const b = omple(pool, resta / voltes, 9);
    bs = [{ nom: T_('Escalfament'), voltes: 1, items: a.out }, { nom: T_('Força'), voltes, items: b.out }, { nom: T_('Estiraments'), voltes: 1, items: c.out }];
  }
  bs = bs.filter((b) => b.items.length);
  const foto = (bs[1] || bs[0]).items[0][0];
  return { id: 'mida-' + llavor.toString(36), mida: true, propia: true, cat: o.focus === 'estirar' ? 'recuperacio' : 'propia', foto, descans: desc,
    nom: T_('Sessió a mida · {n} min', { n: o.min }), blocs: bs, items: bs.flatMap((b) => b.items), voltes: 1 };
}
function pintaMida() {
  const o = AJ.mida;
  const xip = (grup, v, text) => `<button class="xip ${o[grup] === v ? 'activa' : ''}" data-mida="${grup}" data-v="${v}">${esc(text)}</button>`;
  $('#mi-temps').innerHTML = [5, 10, 15, 20, 30, 45].map((n) => xip('min', n, T_('{n} min', { n }))).join('');
  $('#mi-focus').innerHTML = [['tot', T_('Tot el cos')], ['cames', T_('Cames')], ['superior', T_('Braços i esquena')], ['core', T_('Panxa i esquena')], ['estirar', T_('Només estirar i moure\'m')]]
    .map(([v, t]) => xip('focus', v, t)).join('');
  for (const k of ['cinta', 'estoreta', 'moble', 'assegut']) $('#mi-' + k).checked = !!o[k];
}
document.addEventListener('click', (e) => {
  const m = e.target.closest('[data-mida]'); if (m) { const g = m.dataset.mida; AJ.mida[g] = g === 'min' ? +m.dataset.v : m.dataset.v; desaAj(); pintaMida(); return; }
  const rp = e.target.closest('[data-repte]'); if (rp) { obreRepte(rp.dataset.repte); return; }
  const cv = e.target.closest('[data-canvia]'); if (cv && SES) { const id = cv.dataset.canvia; tanca(); setTimeout(() => (id === '-' ? FES.sesSeguent() : canviaPas(id)), 60); }
});
for (const k of ['cinta', 'estoreta', 'moble', 'assegut']) $('#mi-' + k).addEventListener('change', (e) => { AJ.mida[k] = e.target.checked; desaAj(); });

// ---------------- Desar o enviar fitxers (PDF, vídeo) ----------------
const b64DeBytes = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
/** A l'APK: es desa a la memòria de l'app a trossos i s'obre «Comparteix amb...». A la web i a l'ordinador: es baixa. */
async function escriuNatiu(blob, nom) {
  await NATIU.fitxerObre({ nom });
  const TROS = 768 * 1024;
  for (let i = 0; i < blob.size; i += TROS) await NATIU.fitxerAfegeix({ b64: b64DeBytes(new Uint8Array(await blob.slice(i, i + TROS).arrayBuffer())) });
}
async function desaFitxer(blob, nom, titol) {
  if (NATIU) {
    await escriuNatiu(blob, nom);
    await NATIU.fitxerComparteix({ mime: blob.type || 'application/octet-stream', titol });
    return;
  }
  const f = typeof File === 'function' ? new File([blob], nom, { type: blob.type }) : null;
  if (f && navigator.canShare && navigator.canShare({ files: [f] }) && /Android|iPhone|iPad/.test(navigator.userAgent)) {
    try { await navigator.share({ files: [f], title: titol }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nom; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  diu(T_('Desat a les baixades: {nom}', { nom }), 4000);
}

// ---------------- Informe en PDF per al metge o el fisio ----------------
function fesInforme(setmanes, nomPersona) {
  const fins = Date.now(), des = diaDe(fins - setmanes * 7 * DIA);
  const ss = HIST.filter((h) => h.t >= des).sort((a, b) => a.t - b.t);
  const d = new PDF(), M = 44, AMP = PDF.W - 2 * M;
  const data = (t) => new Date(t).toLocaleDateString(LL, { day: 'numeric', month: 'short', year: 'numeric' });
  const blau = [0.12, 0.16, 0.23], suau = [0.38, 0.42, 0.5], taronja = [0.95, 0.4, 0.06];
  let y = 54;
  const peu = () => { d.linia(M, 806, PDF.W - M, 806); d.text(M, 820, T_('Fet amb Xoriguer Gimnàs (xoriguer.dev). Aquest informe no és un document mèdic.'), { mida: 8, color: suau }); };
  const novaPag = () => { peu(); d.pagina(); y = 54; };
  d.rect(0, 0, PDF.W, 8, taronja);
  d.text(M, y, T_('Informe d\'exercici'), { mida: 20, negreta: true, color: blau }); y += 20;
  d.text(M, y, (nomPersona ? nomPersona + ' · ' : '') + T_('Del {a} al {b}', { a: data(des), b: data(fins) }), { mida: 11, color: suau }); y += 26;
  // resum
  const min = ss.reduce((a, h) => a + h.min, 0), dies = new Set(ss.map((h) => diaDe(h.t))).size;
  const esf = ss.filter((h) => h.esforc != null), pols = ss.filter((h) => h.polsMitja || h.pols);
  const xifres = [[ss.length, T_('sessions')], [min, T_('minuts')], [dies, T_('dies amb exercici')], [(ss.length / setmanes).toFixed(1).replace('.', LL === 'en' ? '.' : ','), T_('sessions per setmana')]];
  if (esf.length) xifres.push([(esf.reduce((a, h) => a + h.esforc, 0) / esf.length).toFixed(1).replace('.', LL === 'en' ? '.' : ','), T_('esforç mitjà (0-10)')]);
  const w = AMP / xifres.length;
  xifres.forEach(([n, t], i) => { d.rect(M + i * w + 2, y, w - 4, 46, [0.95, 0.94, 0.91]); d.text(M + i * w + w / 2, y + 22, String(n), { mida: 16, negreta: true, centre: true, color: blau }); d.text(M + i * w + w / 2, y + 37, t, { mida: 7.5, centre: true, color: suau }); });
  y += 64;
  const notes = [];
  if ((AJ.dolors || []).length) notes.push(T_('Zones a cuidar: {z}.', { z: AJ.dolors.map((z) => T_(NOM_DOLOR[z])).join(', ') }));
  if (AJ.polsMax > 0) notes.push(T_('Pulsacions màximes indicades: {n} per minut.', { n: AJ.polsMax }));
  if (pols.length) { const pm = pols.map((h) => h.polsMitja || h.pols); notes.push(T_('Pulsacions anotades: de {a} a {b} per minut.', { a: Math.min(...pm), b: Math.max(...pols.map((h) => h.polsMax || h.pols)) })); }
  for (const n of notes) { for (const l of d.talla(n, AMP, 10)) { d.text(M, y, l, { mida: 10 }); y += 14; } }
  if (notes.length) y += 8;
  // proves de forma física
  const pv = PROVES_DEF.map((x) => [x, PROVES.filter((v) => v[x.id] != null)]).filter(([, vs]) => vs.length);
  if (pv.length) {
    d.text(M, y, T_('Proves de forma física'), { mida: 13, negreta: true, color: blau }); y += 17;
    for (const [x, vs] of pv) {
      const a = vs[0], b = vs[vs.length - 1];
      const t = vs.length > 1 ? T_('{nom}: de {a} a {b} {u} (del {da} al {db})', { nom: x.nom(), a: a[x.id], b: b[x.id], u: x.unitat(), da: data(a.t), db: data(b.t) })
        : T_('{nom}: {a} {u} ({da})', { nom: x.nom(), a: a[x.id], u: x.unitat(), da: data(a.t) });
      d.text(M, y, t, { mida: 10 }); y += 14;
    }
    y += 10;
  }
  // taula
  const cols = [[T_('Data'), 74], [T_('Sessió'), 170], [T_('Min'), 34], [T_('Esforç'), 50], [T_('Pols'), 62], [T_('Notes'), AMP - 390]];
  const capcalera = () => { d.rect(M, y - 12, AMP, 18, [0.15, 0.21, 0.29]); let x = M + 4; for (const [t, wc] of cols) { d.text(x, y + 1, t, { mida: 9, negreta: true, color: [0.97, 0.94, 0.89] }); x += wc; } y += 18; };
  d.text(M, y, T_('Sessions'), { mida: 13, negreta: true, color: blau }); y += 18;
  capcalera();
  if (!ss.length) { d.text(M + 4, y + 4, T_('No hi ha cap sessió en aquestes setmanes.'), { mida: 10, color: suau }); y += 20; }
  ss.forEach((h, i) => {
    const parts = (h.parts || []).map((p) => p.part + ' ' + p.v).join(' · ');
    const nota = [h.estat != null ? T_('Es trobava {n}/10', { n: h.estat }) : '', h.nota || '', parts ? T_('Esforç per parts: {p}', { p: parts }) : ''].filter(Boolean).join('. ');
    const ln = d.talla(nota, cols[5][1] - 6, 8.5), lnS = d.talla(h.nom, cols[1][1] - 6, 9);
    const alt = Math.max(16, 11 * Math.max(ln.length, lnS.length) + 6);
    if (y + alt > 790) { novaPag(); capcalera(); }
    if (i % 2) d.rect(M, y - 11, AMP, alt, [0.96, 0.96, 0.97]);
    const pl = h.polsMitja ? `${h.polsMitja} / ${h.polsMax}` : h.pols ? String(h.pols) : '';
    let x = M + 4;
    const vals = [new Date(h.t).toLocaleDateString(LL, { day: 'numeric', month: 'numeric' }) + ' ' + new Date(h.t).toLocaleTimeString(LL, { hour: '2-digit', minute: '2-digit' }), null, String(h.min), h.esforc != null ? h.esforc + '/10' : '', pl, null];
    vals.forEach((v, k) => {
      if (k === 1) lnS.forEach((l, j) => d.text(x, y + j * 11, l, { mida: 9 }));
      else if (k === 5) ln.forEach((l, j) => d.text(x, y + j * 11, l, { mida: 8.5, color: suau }));
      else d.text(x, y, v, { mida: 9 });
      x += cols[k][1];
    });
    y += alt;
  });
  y += 8;
  if (y > 770) novaPag();
  d.text(M, y + 6, T_('Pols: mitjana / màxim de la sessió (pulsòmetre) o la que es va apuntar en acabar.'), { mida: 8, color: suau });
  peu();
  return new Blob([d.bytes()], { type: 'application/pdf' });
}

// ---------------- Full per imprimir d'una rutina (19/12/2026): un dibuix de cada exercici, què cal fer i quantes vegades ----------------
async function jpegDe(url) {
  const im = new Image(); im.src = url; await im.decode();
  const c = document.createElement('canvas'); c.width = 240; c.height = 240;
  const x = c.getContext('2d'); x.fillStyle = '#2A3A52'; x.fillRect(0, 0, 240, 240); x.drawImage(im, 0, 0, 240, 240);
  const b = atob(c.toDataURL('image/jpeg', 0.82).split(',')[1]), u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return { jpeg: u, amp: 240, alt: 240 };
}
async function fesFullRutina(r) {
  const ef = ambExtres(r), bs = blocs(ef), desc = AJ.descans || ef.descans || 20;
  const ids = [...new Set(bs.flatMap((b) => b.items.map(([id]) => id)))];
  ids.forEach((id) => miniatura(id));
  for (let i = 0; i < 400 && ids.some((id) => !MINI.has(id)); i++) await new Promise((x) => setTimeout(x, 50));
  const FOTO = {};
  for (const id of ids) if (MINI.has(id)) { try { FOTO[id] = await jpegDe(MINI.get(id)); } catch (e) { /* sense dibuix */ } }
  const d = new PDF(), M = 44, AMP = PDF.W - 2 * M, blau = [0.12, 0.16, 0.23], suau = [0.38, 0.42, 0.5], taronja = [0.9, 0.38, 0.05];
  let y = 54;
  const peu = () => { d.linia(M, 806, PDF.W - M, 806); d.text(M, 820, T_('Fet amb Xoriguer Gimnàs (xoriguer.dev). Si un exercici et fa mal, para i consulta-ho.'), { mida: 8, color: suau }); };
  const novaPag = () => { peu(); d.pagina(); y = 54; };
  d.rect(0, 0, PDF.W, 8, [0.95, 0.4, 0.06]);
  for (const l of d.talla(nomRutina(r), AMP, 20, true)) { d.text(M, y, l, { mida: 20, negreta: true, color: blau }); y += 24; }
  if (!r.propia && r.desc) for (const l of d.talla(tx(r.desc), AMP, 10.5)) { d.text(M, y, l, { mida: 10.5, color: suau }); y += 14; }
  d.text(M, y + 2, [T_('{n} min', { n: durada(ef) }), T_('Descans entre exercicis: {n} s', { n: desc })].join('   ·   '), { mida: 10, color: suau }); y += 24;
  bs.forEach((b, bi) => {
    if (bs.length > 1 || b.voltes > 1) {
      if (y > 720) novaPag();
      d.rect(M, y - 13, AMP, 20, [0.93, 0.92, 0.88]);
      d.text(M + 8, y + 1, (bs.length > 1 ? (b.nom || T_('Part {n}', { n: bi + 1 })) + '  ·  ' : '') + (b.voltes > 1 ? T_('{n} voltes', { n: b.voltes }) : T_('1 volta')), { mida: 11.5, negreta: true, color: blau });
      y += 22;
    }
    for (const [id, n] of b.items) {
      const ex = EX(id), q = quant(id, n, ef.id);
      const txt = d.talla(tx(ex.passos), AMP - 98, 9.5);
      const alt = Math.max(84, 36 + txt.length * 12);
      if (y + alt > 796) novaPag();
      if (FOTO[id]) d.imatge(M, y - 4, 78, 78, FOTO[id]); else d.rect(M, y - 4, 78, 78, [0.9, 0.9, 0.9]);
      d.text(M + 92, y + 10, tx(ex.nom), { mida: 12.5, negreta: true, color: blau });
      d.text(M + 92, y + 25, fQuant(id, q) + (ex.costats ? ' · ' + T_('cada costat') : '') + (materials(ex)[0] === T_('Sense material') ? '' : '   ' + materials(ex).map((m) => m.replace(/^[^\p{L}\d]+/u, '')).join(', ')), { mida: 10, negreta: true, color: taronja });
      txt.forEach((l, j) => d.text(M + 92, y + 40 + j * 12, l, { mida: 9.5 }));
      y += alt;
      d.linia(M, y - 8, PDF.W - M, y - 8, 0.4, [0.86, 0.87, 0.9]);
    }
    y += 6;
  });
  peu();
  return new Blob([d.bytes()], { type: 'application/pdf' });
}

// ---------------- Vídeo d'una rutina ----------------
let VIDEO_CANCELA = false;
async function fesVideoRutina(r) {
  const ef = ambExtres(r), passos = pla(ef);
  const { fesVideo } = await import('./video.js');
  VIDEO_CANCELA = false;
  $('#vi-barra').style.width = '0%'; $('#vi-text').textContent = T_('Preparant el vídeo...'); obre('m-video');
  let BL = null; if (navigator.wakeLock) navigator.wakeLock.request('screen').then((b) => { BL = b; }).catch(() => {});
  const t0 = performance.now();
  try {
    const res = await fesVideo({
      passos, descans: AJ.descans || ef.descans || 20, ritme: AJ.ritme, cinta: AJ.cinta, model: AJ.model,
      titol: nomRutina(r), subtitol: T_('{n} min · {e} exercicis', { n: durada(ef), e: totsItems(ef).length }), final: T_('Ben fet! Sessió acabada.'),
      T: T_, ex: (p) => exDe(p), nom: (p) => tx(EX(p.id).nom), durada: POSA.durada,
      costat: (p) => (EX(p.id).costats ? (p.costat === 'E' ? T_('Costat esquerre') : T_('Costat dret')) : ''),
      consell: (p, f) => tx(f === 'fes' ? EX(p.id).consell : EX(p.id).passos),
      fase: (p, f) => (f === 'prepara' ? (p.canvi ? T_('Canvia de costat') : T_('Prepara\'t')) : T_('Som-hi!')) + (p.part ? ' · ' + p.part : '') + (p.voltes > 1 ? ' · ' + T_('volta {a} de {b}', { a: p.volta, b: p.voltes }) : '') + (f === 'fes' ? ' · ' + fQuant(p.id, p.n) : ''),
      onProgres: (f) => {
        $('#vi-barra').style.width = Math.round(f * 100) + '%';
        const passat = (performance.now() - t0) / 1000, falta = f > 0.03 ? passat * (1 - f) / f : 0;
        $('#vi-text').textContent = T_('Fent el vídeo: {p}%', { p: Math.round(f * 100) }) + (falta > 5 ? ' · ' + T_('falten uns {m} min', { m: Math.max(1, Math.round(falta / 60)) }) : '');
      },
      cancel: () => VIDEO_CANCELA,
    });
    if (BL) BL.release().catch(() => {});
    if (!res) { tanca(); return; }
    $('#vi-text').textContent = T_('Vídeo fet ({mb} MB).', { mb: (res.blob.size / 1048576).toFixed(1) });
    const nom = 'gimnas-' + nomRutina(r).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) + '.' + res.ext;
    if (NATIU) {
      const mime = res.blob.type || 'video/' + res.ext;
      await escriuNatiu(res.blob, nom);
      tanca();
      if (await confirma(T_('El vídeo ja està fet. Què en vols fer?'), T_('Desa\'l a la galeria'), T_('Envia\'l'))) {
        const g = await NATIU.fitxerGaleria({ mime }).catch(() => null);
        if (g && g.ok) { diu(T_('Desat a la galeria del mòbil, a la carpeta «Gimnàs». El pots mirar sense connexió.'), 5000); return; }
      }
      await NATIU.fitxerComparteix({ mime, titol: nomRutina(r) });
      return;
    }
    await desaFitxer(res.blob, nom, nomRutina(r));
    tanca();
  } catch (e) {
    if (BL) BL.release().catch(() => {});
    console.warn(e); tanca(); diu(T_('Aquest aparell no pot fer vídeos.'), 4000);
  }
}

// ---------------- Progrés ----------------
function pintaProgres() {
  const set = Date.now() - 7 * DIA;
  const minSet = HIST.filter((h) => h.t > set).reduce((s, h) => s + h.min, 0);
  $('#xifres').innerHTML = [[HIST.length, T_('sessions')], [minSet, T_('min aquesta setmana')], [ratxa(), T_('dies seguits')]]
    .map(([n, t]) => `<div class="xifra"><b>${n}</b><small>${esc(t)}</small></div>`).join('');
  const dies = new Set(HIST.map((h) => diaDe(h.t)));
  const avui = diaDe(Date.now()), dl = (new Date(avui).getDay() + 6) % 7;
  const inici = avui - (dl + 28) * DIA;
  const noms = [...Array(7)].map((_, i) => new Date(2026, 10, 30 + i).toLocaleDateString(LL, { weekday: 'narrow' }));
  let h = noms.map((n) => `<div class="dia">${esc(n)}</div>`).join('');
  for (let i = 0; i < 35; i++) {
    const d = diaDe(inici + i * DIA + DIA / 2);
    h += `<div class="${dies.has(d) ? 'fet' : ''} ${d === avui ? 'avui' : ''}">${d > avui ? '' : new Date(d).getDate()}</div>`;
  }
  $('#calendari').innerHTML = h;
  pintaProves();
  // reptes, medalles i rècords
  $('#reptes').innerHTML = REPTES.map(targetaRepte).join('');
  const ms = totesMedalles();
  $('#medalles').innerHTML = ms.map((m) => htmlMedalla(m, !MED[m.id])).join('');
  $('#n-medalles').textContent = T_('{a} de {b}', { a: ms.filter((m) => MED[m.id]).length, b: ms.length });
  const recs = Object.entries(REC).filter(([id]) => EX(id)).sort((a, b) => b[1].t - a[1].t).slice(0, 12);
  $('#recs').innerHTML = recs.length ? recs.map(([id, x]) => `<div class="fila-ex" data-ex="${id}">${img(id)}<div class="espai"><b>${esc(tx(EX(id).nom))}</b>
    <small>${new Date(x.t).toLocaleDateString(LL, { day: 'numeric', month: 'long' })}</small></div><span class="quant">${esc(fQuant(id, x.n))}</span></div>`).join('')
    : `<p class="suau petit">${esc(T_('Quan acabis exercicis, aquí hi veuràs la sèrie més llarga de cadascun.'))}</p>`;
  $('#historial').innerHTML = HIST.length ? HIST.slice(0, 40).map((x) => `<div class="targeta sessio-h"><div class="espai"><b>${esc(x.nom)}</b>
    <small>${new Date(x.t).toLocaleDateString(LL, { weekday: 'long', day: 'numeric', month: 'long' })} · ${T_('{n} min', { n: x.min })}${x.polsMitja ? ' · ❤ ' + x.polsMitja : x.pols ? ' · ❤ ' + x.pols : ''}</small>
    ${x.nota ? `<small class="nota">${esc(x.nota)}</small>` : ''}</div>
    <span class="${x.esforc != null ? 'xip' : ''}">${x.esforc != null ? esc(T_('Esforç {n}/10', { n: x.esforc })) : x.valora === 'facil' ? '😌' : x.valora === 'dur' ? '🥵' : x.valora === 'be' ? '🙂' : ''}</span></div>`).join('')
    : `<p class="suau">${T_('Quan acabis la primera sessió, la veuràs aquí.')}</p>`;
}

// ---------------- Ajustos ----------------
function pintaAjustos() {
  $('#aj-idioma').value = AJ.idioma; $('#aj-veu').checked = AJ.veu; $('#aj-sons').checked = AJ.sons; $('#aj-pantalla').checked = AJ.pantalla;
  $('#aj-subtitols').checked = AJ.subtitols; $('#aj-pregunta').checked = AJ.pregunta !== false; $('#aj-gran').checked = AJ.gran;
  $('#aj-rec').checked = AJ.rec; $('#aj-rec-hora').value = AJ.recHora; $('#aj-rec-hora').disabled = !AJ.rec;
  $('#aj-rec-bloc').hidden = !NATIU;
  $('#aj-dolors').innerHTML = Object.keys(DOLORS).map((z) => `<button class="xip ${AJ.dolors.includes(z) ? 'activa' : ''}" data-dolor="${z}">${esc(T_(NOM_DOLOR[z]))}</button>`).join('');
  $('#aj-auto').checked = !!AJ.auto; $('#aj-baixa').checked = !!AJ.baixa; $('#aj-baixa-bloc').hidden = !NATIU;
  $('#aj-polsmax').value = AJ.polsMax || '';
  $('#aj-pols-bloc').hidden = !potPols(); pintaPols();
  $('#aj-ritme').value = String(AJ.ritme); $('#aj-descans').value = String(AJ.descans); $('#aj-cinta').value = AJ.cinta; $('#aj-model').value = AJ.model;
  $('#versio').textContent = T_('Xoriguer Gimnàs, versió {v}', { v: VERSIO });
}
$('#aj-idioma').addEventListener('change', (e) => { AJ.idioma = e.target.value; desaAj(); localStorage.setItem('idioma', AJ.idioma); location.reload(); });
document.addEventListener('click', (e) => {
  const d = e.target.closest('[data-dolor]'); if (!d) return;
  const z = d.dataset.dolor; AJ.dolors = AJ.dolors.includes(z) ? AJ.dolors.filter((x) => x !== z) : [...AJ.dolors, z]; desaAj(); pintaAjustos();
});
$('#aj-polsmax').addEventListener('change', (e) => { const v = Math.round(+e.target.value); AJ.polsMax = v >= 60 && v <= 220 ? v : 0; e.target.value = AJ.polsMax || ''; desaAj(); });
for (const [id, k] of [['aj-veu', 'veu'], ['aj-sons', 'sons'], ['aj-pantalla', 'pantalla'], ['aj-subtitols', 'subtitols'], ['aj-gran', 'gran'], ['aj-auto', 'auto'], ['aj-baixa', 'baixa'], ['aj-pregunta', 'pregunta']]) $('#' + id).addEventListener('change', (e) => { AJ[k] = e.target.checked; desaAj(); posaGran(); });
const posaGran = () => document.body.classList.toggle('gran', !!AJ.gran);
/** Recordatori diari: el programa l'avís d'Android (també amb l'app tancada i després de reiniciar el mòbil). */
async function programaRecordatori() {
  if (!NATIU) return;
  const [h, m] = (AJ.recHora || '18:00').split(':').map(Number);
  try {
    const dies = plaActiu() ? AJ.setmana.map((id) => { const r = id && rutina(id); return r ? T_('Avui toca: {nom} ({n} min). Obre Gimnàs i comença.', { nom: nomRutina(r), n: durada(efectiva(r).r) }) : ''; }) : null;
    const r = await NATIU.recordatori({ actiu: !!AJ.rec, hora: h || 0, minut: m || 0, titol: T_('Hora d\'entrenar'), text: T_('Uns minuts d\'exercici et faran bé. Obre Gimnàs i comença.'), dies });
    if (AJ.rec && r && r.permis === false) diu(T_('Per rebre el recordatori, deixa que Gimnàs et mostri avisos (Ajustos del mòbil).'), 5000);
  } catch (e) { /* */ }
}
$('#aj-rec').addEventListener('change', (e) => { AJ.rec = e.target.checked; desaAj(); $('#aj-rec-hora').disabled = !AJ.rec; programaRecordatori(); if (AJ.rec) diu(T_('Cada dia a les {h} et recordaré que toca entrenar.', { h: AJ.recHora })); });
$('#aj-rec-hora').addEventListener('change', (e) => { AJ.recHora = e.target.value || '18:00'; desaAj(); programaRecordatori(); });
$('#aj-ritme').addEventListener('change', (e) => { AJ.ritme = +e.target.value; desaAj(); });
$('#aj-descans').addEventListener('change', (e) => { AJ.descans = +e.target.value; desaAj(); });
$('#aj-cinta').addEventListener('change', (e) => { AJ.cinta = e.target.value; desaAj(); MINI.clear(); });
$('#aj-model').addEventListener('change', (e) => {
  AJ.model = e.target.value; desaAj();
  for (const f of [FX, FS]) if (f) f.canviaModel(AJ.model);
  MINI.clear();
  if (FOTOS) FOTOS.canviaModel(AJ.model).then(() => { const ids = [...new Set($$('img[data-mini]').map((i) => i.dataset.mini))]; ids.forEach(miniatura); });
});
$('#fitxer-copia').addEventListener('change', async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (!d || d.app !== 'xoriguer-gimnas') throw new Error();
    if (!(await confirma(T_('Vols substituir les dades d\'aquest mòbil per les de la còpia?')))) return;
    if (d.dades && typeof d.dades === 'object') {
      // còpia completa: es torna a posar tot i l'app es torna a obrir
      for (const k of Object.keys(localStorage)) if (k.startsWith('xg.')) localStorage.removeItem(k);
      for (const [k, v] of Object.entries(d.dades)) if ((k.startsWith('xg.') || k === 'idioma') && typeof v === 'string' && v.length < 5e6) localStorage.setItem(k, v);
      diu(T_('Còpia recuperada.')); setTimeout(() => location.reload(), 900); return;
    }
    HIST = d.historial || []; MEVES = d.rutines || []; NIVELLS = d.nivells || {};
    guarda('historial', HIST); guarda('rutines', MEVES); guarda('nivells', NIVELLS);
    diu(T_('Còpia recuperada.')); vista('v-inici');
  } catch (err) { diu(T_('Aquest fitxer no és una còpia de Xoriguer Gimnàs.')); }
});


// ---------------- Com et trobes avui? (20/12/2026): abans de cada sessió ----------------
const SIMPTOMES = () => [T_('Dolor, pressió o opressió al pit'), T_('Mareig o sensació de desmai'), T_('Falta d\'aire sense haver fet res'),
  T_('El cor va molt de pressa o fa salts'), T_('Febre o estàs malalt'), T_('Un dolor nou que no et passa')];
let COM = null;   // {r, s: símptomes marcats, estat: 0-10, subst}
/** Comença una sessió, però abans pregunta com et trobes (com fan als programes de rehabilitació cardíaca). */
function comenca(r) {
  const ult = llegeix('com', null);
  if (String(r.id || '').startsWith('ex-') || AJ.pregunta === false || !totsItems(r).length) { comencaJa(r, null); return; }
  // si ja ho has dit fa poc i estaves bé, no cal tornar-ho a preguntar
  if (ult && !ult.s && Date.now() - ult.t < 3 * 3600e3) { comencaJa(r, { e: ult.e }); return; }
  COM = { r, s: new Set(), estat: null, subst: SUBST }; SUBST = false;
  $('#co-simptomes').innerHTML = SIMPTOMES().map((t, i) => `<button data-simptoma="${i}">${esc(t)}</button>`).join('');
  pintaEscala('com'); $('#co-no-preguntis').checked = false;
  pintaCom(); obre('m-com');
}
function pintaCom() {
  const c = COM; if (!c) return;
  const av = $('#co-avis');
  const bSi = (txt, prim) => `<button class="${prim ? 'primari' : ''}" data-fes="comSi">${esc(txt)}</button>`;
  const bNo = (prim) => `<button class="${prim ? 'primari' : ''}" data-fes="comNo">${esc(T_('Avui descanso'))}</button>`;
  if (c.s.size) {
    av.hidden = false; av.className = 'targeta avis-salut';
    av.textContent = T_('Avui és millor que no facis exercici i descansis. Si el dolor al pit, el mareig o la falta d\'aire no passen en uns minuts, truca al 112.');
    $('#co-botons').innerHTML = bSi(T_('Ho he consultat i en puc fer'), false) + bNo(true);
  } else if (c.estat != null && c.estat <= 3) {
    av.hidden = false; av.className = 'targeta avis-salut suau';
    av.textContent = T_('Si avui no et trobes bé, fes una sessió suau o descansa. Escoltar el cos també és entrenar.');
    $('#co-botons').innerHTML = bNo(false) + bSi(T_('Som-hi'), true);
  } else { av.hidden = true; $('#co-botons').innerHTML = bSi(T_('Som-hi'), true); }
}

// ---------------- Proves de forma física (20/12/2026): les que fan servir els fisios, un cop al mes ----------------
const PROVES_DEF = [
  { id: 'cadira', ex: 'esquat-cadira', s: 30, tipus: 'compte', nom: () => T_('Aixecar-se de la cadira'), unitat: () => T_('vegades en 30 s'), curta: () => T_('vegades'),
    passos: () => T_('Seu al mig d\'una cadira sense braços, amb l\'esquena recta i els braços creuats al pit. Quan comenci, aixeca\'t del tot i torna a seure tantes vegades com puguis en 30 segons. Compta-les.') },
  { id: 'passes', ex: 'marxa', s: 120, tipus: 'compte', nom: () => T_('Passes al lloc en 2 minuts'), unitat: () => T_('passes en 2 min'), curta: () => T_('passes'),
    passos: () => T_('Camina sense moure\'t del lloc aixecant bé els genolls. Compta només les vegades que puja el genoll dret. Si et cal, agafa\'t a la paret o para una estona: el rellotge continua.') },
  { id: 'equilibri', ex: 'equilibri', s: 60, tipus: 'crono', nom: () => T_('Equilibri a una cama'), unitat: () => T_('segons'), curta: () => T_('segons'),
    passos: () => T_('Posa\'t al costat d\'una paret o d\'una cadira per si de cas. Aixeca un peu (sempre el mateix) i aguanta tant com puguis, fins a 60 segons. Prem «Para» quan el baixis o t\'hagis d\'agafar.') },
];
let PV = null;   // {k, vals, fase: 'explica' | 'va' | 'nombre' | 'fet', t0, rel}
const tocaProves = () => HIST.length >= 3 && (!PROVES.length || Date.now() - PROVES[PROVES.length - 1].t > 30 * DIA);
const mmss = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function grafica(vals) {
  if (vals.length < 2) return '<svg viewBox="0 0 200 56" aria-hidden="true"></svg>';
  const mn = Math.min(...vals), mx = Math.max(...vals), dy = mx - mn || 1;
  const pts = vals.map((v, i) => [8 + i * 184 / (vals.length - 1), 48 - (v - mn) / dy * 40]);
  return `<svg viewBox="0 0 200 56" aria-hidden="true"><polyline points="${pts.map((q) => q.map((x) => x.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="#FFA82E" stroke-width="2.5" stroke-linejoin="round"/>
    ${pts.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="#F6EFE2"/>`).join('')}</svg>`;
}
function pintaProves() {
  const el = $('#proves'); if (!el) return;
  if (!PROVES.length) { el.innerHTML = `<p class="suau petit">${esc(T_('Encara no les has fet.'))}</p>`; return; }
  el.innerHTML = PROVES_DEF.map((x) => {
    const vs = PROVES.filter((v) => v[x.id] != null).slice(-12);
    if (!vs.length) return '';
    const a = vs[0], b = vs[vs.length - 1], dif = b[x.id] - a[x.id];
    const sub = vs.length > 1 ? T_('{d} des del {data}', { d: (dif > 0 ? '+' : '') + dif, data: new Date(a.t).toLocaleDateString(LL, { day: 'numeric', month: 'short' }) })
      : new Date(b.t).toLocaleDateString(LL, { day: 'numeric', month: 'long' });
    return `<div class="targeta"><b>${esc(x.nom())}</b><div class="prova-g">${grafica(vs.map((v) => v[x.id]))}<div class="valor">${b[x.id]}<small>${esc(x.curta())}</small></div></div>
      <small>${esc(sub)}</small></div>`;
  }).join('');
}
function obreProves() {
  PV = { k: 0, vals: {}, fase: 'explica' };
  pintaProva(); obre('m-proves');
}
function aturaRellotgeProva() { if (PV && PV.rel) { clearInterval(PV.rel); PV.rel = null; } if (PV && PV.bloq) { PV.bloq.release().catch(() => {}); PV.bloq = null; } }
function pintaProva() {
  const c = $('#pv-cos'); if (!PV) return;
  if (PV.k >= PROVES_DEF.length) {
    const ant = PROVES[PROVES.length - 2];
    c.innerHTML = `<h2>${esc(T_('Ben fet! Proves acabades.'))}</h2>` + PROVES_DEF.map((x) => {
      const v = PV.vals[x.id]; if (v == null) return '';
      const a = ant && ant[x.id];
      const dif = a != null ? v - a : null;
      return `<div class="targeta prova-g"><div class="espai"><b>${esc(x.nom())}</b><small>${dif == null ? '' : esc(dif > 0 ? T_('{n} més que l\'última vegada', { n: dif }) : dif < 0 ? T_('{n} menys que l\'última vegada', { n: -dif }) : T_('Igual que l\'última vegada'))}</small></div>
        <div class="valor">${v}<small>${esc(x.curta())}</small></div></div>`;
    }).join('') + `<p class="suau petit">${esc(T_('Els resultats són a Progrés i a l\'informe per al metge. Torna-les a fer d\'aquí a un mes.'))}</p>
      <div class="pantalla-peu"><button class="primari ample gran" data-fes="pvFet">${esc(T_('Fet'))}</button></div>`;
    return;
  }
  const x = PROVES_DEF[PV.k];
  const cap = `<p class="suau petit">${esc(T_('Prova {a} de {b}', { a: PV.k + 1, b: PROVES_DEF.length }))}</p><h2>${esc(x.nom())}</h2>`;
  if (PV.fase === 'explica') {
    c.innerHTML = cap + `<div class="pv-img">${img(x.ex)}</div><p>${esc(x.passos())}</p>
      <div class="pantalla-peu"><button class="primari ample gran" data-fes="pvComenca">${esc(T_('Comença'))}</button><button class="ample" data-fes="pvSalta">${esc(T_('Salta aquesta prova'))}</button></div>`;
    miniatura(x.ex);
  } else if (PV.fase === 'va') {
    c.innerHTML = cap + `<div class="pv-img">${img(x.ex)}</div><div class="pv-rellotge" id="pv-rel">${x.tipus === 'crono' ? '0:00' : mmss(x.s)}</div>
      <div class="pantalla-peu"><button class="primari ample gran" data-fes="pvPara">${esc(x.tipus === 'crono' ? T_('Para') : T_('Para abans d\'hora'))}</button></div>`;
    miniatura(x.ex);
  } else if (PV.fase === 'nombre') {
    c.innerHTML = cap + `<h3>${esc(T_('Quantes n\'has fet?'))}</h3>
      <div class="pv-compte"><button data-fes="pvMenys" aria-label="−">−</button><input type="number" id="pv-n" min="0" max="400" inputmode="numeric" value="${PV.n || 0}"><button data-fes="pvMes" aria-label="+">+</button></div>
      <div class="pantalla-peu"><button class="primari ample gran" data-fes="pvDesa">${esc(T_('Desa i continua'))}</button></div>`;
  }
}
function comencaProva() {
  const x = PROVES_DEF[PV.k];
  PV.fase = 'va'; PV.t0 = performance.now(); PV.dit = {}; pintaProva();
  if (AJ.pantalla && navigator.wakeLock) navigator.wakeLock.request('screen').then((b) => { if (PV) PV.bloq = b; }).catch(() => {});
  if (AUDIO && AUDIO.state === 'suspended') AUDIO.resume();
  xiulet(1100, 260); parla(T_('Som-hi!'));
  PV.rel = setInterval(() => {
    if (!PV || PV.fase !== 'va') return;
    const t = (performance.now() - PV.t0) / 1000, el = $('#pv-rel');
    if (x.tipus === 'crono') {
      if (el) el.textContent = mmss(t);
      if (t >= x.s) { acabaProva(x.s); parla(T_('Molt bé! Has aguantat el màxim.')); }
      return;
    }
    const resta = Math.max(0, x.s - t);
    if (el) el.textContent = mmss(Math.ceil(resta));
    const r = Math.ceil(resta);
    if (x.s >= 120 && r === 60 && !PV.dit[60]) { PV.dit[60] = 1; parla(T_('Falta un minut')); }
    if (r <= 3 && r > 0 && !PV.dit[r]) { PV.dit[r] = 1; if (AJ.sons) xiulet(); }
    if (resta <= 0) { aturaRellotgeProva(); xiulet(1100, 400); parla(T_('Temps! Quantes n\'has fet?')); PV.fase = 'nombre'; PV.n = 0; pintaProva(); }
  }, 200);
}
function acabaProva(v) {
  aturaRellotgeProva();
  const x = PROVES_DEF[PV.k];
  if (v != null) PV.vals[x.id] = v;
  PV.k++; PV.fase = 'explica';
  if (PV.k >= PROVES_DEF.length) desaProves();
  pintaProva();
}
function desaProves() {
  if (!Object.keys(PV.vals).length) return;
  PROVES.push({ t: Date.now(), ...PV.vals }); guarda('proves', PROVES);
}

// ---------------- Pla de la setmana (20/12/2026) ----------------
const diaSetmana = (t = Date.now()) => (new Date(t).getDay() + 6) % 7;   // 0 = dilluns
const nomDia = (i, f = 'long') => new Date(2026, 10, 30 + i).toLocaleDateString(LL, { weekday: f });   // el 30/11/2026 és dilluns
const plaActiu = () => Array.isArray(AJ.setmana) && AJ.setmana.some((id) => id && rutina(id));
/** La rutina d'avui segons el pla: undefined si no n'hi ha, null si és dia de descans. */
function rutinaPla(t) { if (!plaActiu()) return undefined; const id = AJ.setmana[diaSetmana(t)]; return (id && rutina(id)) || null; }
function resumPla() {
  const dies = AJ.setmana.map((id, i) => (id && rutina(id) ? nomDia(i, 'short') : '')).filter(Boolean).join(', ');
  const rp = rutinaPla();
  return dies + ' · ' + (rp ? T_('avui: {nom}', { nom: nomRutina(rp) }) : T_('avui descans'));
}
function htmlAvuiPla() {
  const rp = rutinaPla();
  if (rp === undefined) return '';
  if (rp === null) return `<p class="suau">${esc(T_('Avui és dia de descans al teu pla. Si et ve de gust moure\'t una mica:'))}</p>${targetaRutina(rutina('recuperacio') || rutina(suggeriment().r))}`;
  const fet = HIST.some((h) => h.rutina === rp.id && diaDe(h.t) === diaDe(Date.now()));
  return `<p class="suau">${esc(fet ? T_('Ja has fet la sessió d\'avui del teu pla. Ben fet!') : T_('Avui toca, segons el teu pla:'))}</p>${targetaRutina(rp)}`;
}
function opcionsPla(sel) {
  const grups = [[T_('Escalfament'), RUTINES.filter((r) => r.cat === 'escalfament')], [T_('Exercicis de força'), RUTINES.filter((r) => r.cat === 'forca')],
    [T_('Exercicis de recuperació'), RUTINES.filter((r) => r.cat === 'recuperacio')], [T_('Més rutines'), RUTINES.filter((r) => r.cat === 'completa' || r.cat === 'asseguts')],
    [T_('Les meves rutines'), MEVES]];
  return `<option value="">${esc(T_('Descans'))}</option>` + grups.filter(([, rs]) => rs.length).map(([n, rs]) => `<optgroup label="${esc(n)}">${rs.map((r) =>
    `<option value="${esc(r.id)}"${r.id === sel ? ' selected' : ''}>${esc(nomRutina(r))}</option>`).join('')}</optgroup>`).join('');
}
function obreSetmana() {
  const pl = Array.isArray(AJ.setmana) ? AJ.setmana : [];
  $('#se-dies').innerHTML = [...Array(7)].map((_, i) => `<div class="dia-pla"><b>${esc(nomDia(i))}</b><select data-dia="${i}">${opcionsPla(pl[i] || '')}</select></div>`).join('');
  obre('m-setmana');
}
function desaSetmana(pl) {
  AJ.setmana = pl; desaAj(); tanca(); pintaInici(); programaRecordatori();
  diu(plaActiu() ? T_('Pla desat. Cada dia et diré què toca.') : T_('Pla esborrat.'));
}

// ---------------- Codi QR per passar una rutina en persona (20/12/2026) ----------------
function htmlQR(text) {
  if (typeof window.qrcode !== 'function' || text.length > 2300) return '';
  const q = window.qrcode(0, text.length > 1200 ? 'L' : 'M'); q.addData(text); q.make();
  return q.createSvgTag({ cellSize: 4, margin: 3, scalable: true });
}

// ---------------- Accions (data-fes) ----------------
const FES = {
  tanca,
  novaRutina: () => obreEditor(null),
  editaRutina: () => { SUBST = true; obreEditor(RU); },
  comenca: () => { SUBST = true; comenca(RU); },
  provaEx: () => {
    const ex = FX_EX; SUBST = true;
    comenca({ id: 'ex-' + ex.id, nom: ex.nom, voltes: 1, descans: 0, items: [[ex.id, ex.mode === 'temps' ? ex.segons : ex.reps]] });
  },
  fxPausa: () => { FX.pausat = !FX.pausat; $('#fx-pausa').textContent = FX.pausat ? '▶' : '⏸'; },
  fxCostat: () => { FX_D = !FX_D; FX.exercici(FX_D ? EX_ALTRE(FX_EX) : FX_EX, AJ.cinta); },
  edAfegeix: () => llista(T_('Afegeix un exercici'), `<input type="search" class="cerca" data-cerca-llista placeholder="${esc(T_('Busca un exercici'))}" autocomplete="off">` + Object.keys(EX_CAT).map((c) => `<h3>${esc(tx(EX_CAT[c]))}</h3>` + EXERCICIS.filter((e) => e.cat === c)
    .map((e) => `<div class="fila-ex" data-afegeix="${e.id}">${img(e.id)}<div class="espai"><b>${esc(tx(e.nom))}</b><small>${esc(tx(EX_ZONES[e.zona]))}${e.material === 'cinta' ? ' · 🎗️' : ''}</small></div></div>`).join('')).join('')),
  edPart: () => {
    ED.blocs.push({ nom: '', voltes: 1, items: [] }); pintaEditor();
  },
  edDesa: () => {
    ED.nom = $('#ed-nom').value.trim() || T_('La meva rutina'); ED.descans = +$('#ed-descans').value;
    ED.blocs = ED.blocs.filter((b) => b.items.length);
    if (!ED.blocs.length) { ED.blocs = [{ nom: '', voltes: 1, items: [] }]; diu(T_('Afegeix almenys un exercici.')); pintaEditor(); return; }
    ED.items = totsItems(ED); ED.voltes = ED.blocs.length === 1 ? ED.blocs[0].voltes : 1;
    if (ED.blocs.length === 1) { ED.voltes = ED.blocs[0].voltes; delete ED.blocs; }
    const i = MEVES.findIndex((m) => m.id === ED.id); if (i >= 0) MEVES[i] = ED; else MEVES.push(ED);
    guarda('rutines', MEVES); tanca(); diu(T_('Rutina desada.')); pintaInici();
  },
  edEsborra: async () => {
    if (!(await confirma(T_('Vols esborrar aquesta rutina?')))) return;
    MEVES = MEVES.filter((m) => m.id !== ED.id); guarda('rutines', MEVES); tanca(); pintaInici();
  },
  surt: async () => {
    if (!SES) { tanca(); return; }
    const era = SES.pausat; SES.pausat = true; FS.pausat = true;
    if (await confirma(T_('Vols deixar la sessió? No es desarà.'), T_('Surt'), T_('Continua'))) { tanca(); return; }
    if (SES) { SES.pausat = era; FS.pausat = era; }
  },
  sesPausa: () => {
    SES.pausat = !SES.pausat; FS.pausat = SES.pausat;
    $('#ses-pausa').textContent = SES.pausat ? '▶' : '⏸';
    if (SES.pausat) callaVeu();
  },
  sesSeguent: () => { if (SES.fase === 'descans') { SES.i++; fase('prepara'); } else seguent(); },
  sesAnterior: () => { if (SES.fase === 'prepara' && SES.i > 0) SES.i--; fase('prepara'); },
  sesVeu: () => { AJ.veu = !AJ.veu; desaAj(); $('#ses-veu').textContent = AJ.veu ? '🔊' : '🔇'; if (!AJ.veu) callaVeu(); },
  valora: (b) => {
    const esf = b.dataset.esforc != null ? +b.dataset.esforc : null;
    const v = esf == null ? b.dataset.v : esf <= 3 ? 'facil' : esf <= 6 ? 'be' : 'dur', reg = SES_FI;
    if (!v) {
      if (reg) { const pl = +$('#fi-pols').value, nota = $('#fi-nota').value.trim().slice(0, 300); if (pl >= 30 && pl <= 230) reg.pols = pl; if (nota) reg.nota = nota; guarda('historial', HIST); }
      tanca(); vista('v-inici'); return;
    }
    if (reg && esf != null) {
      reg.esforc = esf;
      if (esf >= 9 || (esf >= 7 && SES_FI_R && esSuau(totsItems(SES_FI_R)))) setTimeout(() => confirma(AVIS_ESFORC(), T_('D\'acord'), T_('Tanca')), 400);
    }
    if (reg) {
      const pl = +$('#fi-pols').value, nota = $('#fi-nota').value.trim().slice(0, 300);
      if (pl >= 30 && pl <= 230) reg.pols = pl;
      if (nota) reg.nota = nota;
      reg.valora = v; guarda('historial', HIST);
      if (!/^(ex|prog|mida|repte)-/.test(reg.rutina)) {
        const f = NIVELLS[reg.rutina] || 1;
        NIVELLS[reg.rutina] = Math.round(Math.min(1.8, Math.max(0.6, f * (v === 'facil' ? 1.1 : v === 'dur' ? 0.9 : 1))) * 100) / 100;
        guarda('nivells', NIVELLS);
      }
    }
    tanca(); diu(v === 'facil' ? T_('La propera vegada en faràs una mica més.') : v === 'dur' ? T_('La propera vegada serà una mica més suau.') : T_('Perfecte, seguim així.'));
    vista('v-inici');
  },
  acceptaSalut: () => { AJ.salut = true; desaAj(); tanca(); if (REBUDA) { const r = REBUDA; REBUDA = null; setTimeout(() => obreRutina(r), 150); } },
  ometEsforc: () => esforcPart(null),
  comparteix: () => {
    llista(T_('Envia-la a algú'), `<div class="fila-ex" data-fes="comparteixEnllac"><div class="ri mida-ico" aria-hidden="true">🔗</div><div class="espai"><b>${esc(T_('Un enllaç'))}</b>
      <small>${esc(T_('L\'obre al mòbil o a l\'ordinador i fa la rutina amb la persona en 3D i la veu. Ocupa molt poc.'))}</small></div></div>
      <div class="fila-ex" data-fes="comparteixQR"><div class="ri mida-ico" aria-hidden="true">🔳</div><div class="espai"><b>${esc(T_('Un codi QR'))}</b>
      <small>${esc(T_('Per passar-la en persona: l\'altre l\'escaneja amb la càmera del mòbil.'))}</small></div></div>
      <div class="fila-ex" data-fes="comparteixFull"><div class="ri mida-ico" aria-hidden="true">🖨️</div><div class="espai"><b>${esc(T_('Un full per imprimir'))}</b>
      <small>${esc(T_('Un PDF amb un dibuix de cada exercici, què cal fer i quantes vegades. Per a qui no fa servir el mòbil.'))}</small></div></div>
      <div class="fila-ex" data-fes="comparteixVideo"><div class="ri mida-ico" aria-hidden="true">🎬</div><div class="espai"><b>${esc(T_('Un vídeo'))}</b>
      <small>${esc(T_('La sessió sencera en un vídeo per seguir-la mirant-lo. Triga una estona a fer-se i ocupa més (uns {mb} MB).', { mb: Math.max(2, Math.round(durada(ambExtres(RU)) * 3.6)) }))}</small></div></div>`);
  },
  comparteixFull: async () => {
    tanca(); diu(T_('Preparant el full...'), 6000);
    try { await desaFitxer(await fesFullRutina(RU), 'rutina-' + nomRutina(RU).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) + '.pdf', nomRutina(RU)); }
    catch (e) { console.warn(e); diu(T_('No s\'ha pogut fer el full.')); }
  },
  comparteixVideo: () => { tanca(); setTimeout(() => fesVideoRutina(RU), 80); },
  cancelaVideo: () => { VIDEO_CANCELA = true; },
  comparteixEnllac: async () => {
    tanca();
    const r = RU, url = enllacRutina(r);
    const text = T_('Et passo la rutina «{nom}» ({min} min). Obre l\'enllaç i fes els exercicis amb la persona en 3D que te\'ls ensenya:', { nom: nomRutina(r), min: durada(r) }) + '\n' + url;
    if (NATIU) { try { await NATIU.comparteix({ text, titol: nomRutina(r) }); return; } catch (e) { /* */ } }
    if (navigator.share) { try { await navigator.share({ text, title: nomRutina(r) }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); diu(T_('Enllaç copiat: enganxa\'l en un missatge.'), 4000); }
    catch (e) { llista(T_('Envia-la a algú'), `<p>${esc(T_('Copia aquest enllaç i envia\'l:'))}</p><input readonly value="${esc(url)}">`); }
  },
  desaRebuda: () => {
    const r = { ...RU }; delete r.rebuda;
    MEVES.push(r); guarda('rutines', MEVES); RU = r; $('#ru-rebuda').hidden = true; diu(T_('Rutina desada.')); pintaInici();
  },
  programaSeguent: () => {
    const pg = PG, seg = PROG && PROG.id === pg.id ? properaSessio() : { w: 0, k: 0 }; if (!seg) return;
    if (PROG && PROG.id !== pg.id && properaSessio()) {
      confirma(T_('Ja fas un altre programa. Vols deixar-lo i començar aquest?'), T_('Sí'), T_('No')).then((ok) => { if (ok) { PROG = null; guarda('programa', null); SUBST = true; comenca(sessioPrograma(pg, 0, 0)); } });
      return;
    }
    SUBST = true; comenca(sessioPrograma(pg, seg.w, seg.k));
  },
  deixaPrograma: async () => {
    if (!(await confirma(T_('Vols deixar aquest programa? Es perdrà per on anaves.'), T_('Deixa\'l'), T_('No')))) return;
    PROG = null; guarda('programa', null); tanca(); pintaInici();
  },
  comSi: () => {
    const c = COM; if (!c) return;
    guarda('com', { t: Date.now(), e: c.estat, s: c.s.size });
    if ($('#co-no-preguntis').checked) { AJ.pregunta = false; desaAj(); }
    COM = null; SUBST = true; comencaJa(c.r, { e: c.estat, s: c.s.size });
  },
  comNo: () => {
    const c = COM; if (!c) return;
    guarda('com', { t: Date.now(), e: c.estat, s: c.s.size });
    if ($('#co-no-preguntis').checked) { AJ.pregunta = false; desaAj(); }
    COM = null; tanca(); diu(T_('Molt bé. Descansa avui i, si no millores, consulta-ho.'), 4500);
  },
  obreProves: () => obreProves(),
  pvComenca: () => comencaProva(),
  pvSalta: () => acabaProva(null),
  pvPara: () => {
    const x = PROVES_DEF[PV.k], t = (performance.now() - PV.t0) / 1000;
    if (x.tipus === 'crono') { acabaProva(Math.max(0, Math.round(t))); return; }
    aturaRellotgeProva(); PV.fase = 'nombre'; PV.n = 0; pintaProva();
  },
  pvMenys: () => { const i = $('#pv-n'); i.value = Math.max(0, (+i.value || 0) - 1); },
  pvMes: () => { const i = $('#pv-n'); i.value = Math.min(400, (+i.value || 0) + 1); },
  pvDesa: () => { const v = Math.round(+$('#pv-n').value); acabaProva(v >= 0 && v <= 400 ? v : null); },
  pvFet: () => { PV = null; tanca(); pintaProgres(); pintaInici(); },
  obreSetmana: () => obreSetmana(),
  setmanaDesa: () => desaSetmana($$('#se-dies select').map((s) => s.value)),
  setmanaBuida: () => desaSetmana([]),
  comparteixQR: () => {
    const url = enllacRutina(RU), svg = htmlQR(url);
    SUBST = true;
    llista(T_('Codi QR'), svg ? `<p class="centre"><b>${esc(nomRutina(RU))}</b></p><div class="qr">${svg}</div>
      <p class="suau petit">${esc(T_('L\'altra persona l\'escaneja amb la càmera del mòbil i se li obre la rutina. També funciona des de la pantalla de l\'ordinador.'))}</p>`
      : `<p>${esc(T_('Aquesta rutina és massa llarga per a un codi QR. Envia-la amb un enllaç.'))}</p>`);
  },
  inici: () => aInici(),
  obreMida: () => { pintaMida(); obre('m-mida'); },
  generaMida: () => { SUBST = true; obreRutina(generaMida(AJ.mida, Date.now() & 0x7fffffff)); },
  unaAltra: () => { obreRutina(generaMida(AJ.mida, Date.now() & 0x7fffffff)); },
  sesCanvia: () => {
    const s = SES; if (!s) return;
    s.pausat = true; FS.pausat = true; callaVeu(); $('#ses-pausa').textContent = '▶';
    const p = s.passos[s.i], usats = [...new Set(s.passos.map((x) => x.id))];
    const alts = alternatives(p.id, usats).slice(0, 7);
    llista(T_('Canvia «{nom}» per...', { nom: tx(EX(p.id).nom) }), alts.map((e) => `<div class="fila-ex" data-canvia="${e.id}">${img(e.id)}<div class="espai"><b>${esc(tx(e.nom))}</b>
      <small>${esc(tx(EX_ZONES[e.zona]))}${e.material === 'cinta' ? ' · 🎗️' : ''}${e.estoreta ? ' · ' + esc(T_('Estoreta')) : ''}${e.assegut ? ' · ' + esc(T_('Assegut')) : ''}</small></div></div>`).join('')
      + `<div class="fila-ex" data-canvia="-"><div class="ri mida-ico" aria-hidden="true">⏭</div><div class="espai"><b>${esc(T_('Salta aquest exercici'))}</b></div></div>`);
  },
  tele: async () => {
    if (NATIU) {
      if (!(await confirma(T_('S\'obrirà «Emet pantalla» del mòbil: tria la tele (Chromecast o una tele intel·ligent). Després torna a Gimnàs i gira el mòbil per veure-ho més gran.'), T_('Obre-ho'), T_('Ara no')))) return;
      AJ.gran = true; desaAj(); posaGran();
      NATIU.tele().then((r) => { if (r && r.ok === false) diu(T_('Aquest mòbil no té l\'opció d\'emetre la pantalla. Busca «Emet» o «Smart View» als ajustos ràpids.'), 6000); }).catch(() => {});
      return;
    }
    AJ.gran = true; desaAj(); posaGran();
    llista(T_('Mira-ho a la tele'), `<p>${esc(T_('He posat la pantalla gran. Per veure-ho a la tele:'))}</p><ul class="passos">
      <li>${esc(T_('Connecta l\'ordinador a la tele amb un cable HDMI.'))}</li>
      <li>${esc(T_('O, al Chrome, obre el menú ⋮ i tria «Emet...» per enviar aquesta pestanya a un Chromecast.'))}</li>
      <li>${esc(T_('Al mòbil, fes servir «Emet pantalla» o «Smart View» dels ajustos ràpids.'))}</li></ul>`);
  },
  informe: () => { $('#in-nom').value = localStorage.getItem('xg.nom-informe') || ''; obre('m-informe'); },
  fesInforme: async () => {
    const nom = $('#in-nom').value.trim().slice(0, 60); localStorage.setItem('xg.nom-informe', nom);
    const set = +$('#in-setmanes').value || 4;
    try { await desaFitxer(fesInforme(set, nom), 'informe-gimnas-' + new Date().toISOString().slice(0, 10) + '.pdf', T_('Informe d\'exercici')); tanca(); }
    catch (e) { console.warn(e); diu(T_('No s\'ha pogut fer l\'informe.')); }
  },
  connectaPols: () => connectaPols(),
  polsDelRellotge: () => { if (POLS.bpm) $('#fi-pols').value = POLS.bpm; else diu(T_('Cap rellotge connectat')); },
  pantallaCompleta: () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else $('#m-sessio').requestFullscreen().catch(() => {});
  },
  exporta: async () => {
    // 19/12/2026: tot el que l'app desa (rutines, historial, programa, reptes, medalles, rècords i ajustos), i al mòbil per desar o enviar
    const dades = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('xg.') || k === 'idioma') dades[k] = localStorage.getItem(k); }
    const d = { app: 'xoriguer-gimnas', format: 2, versio: VERSIO, data: new Date().toISOString(), historial: HIST, rutines: MEVES, nivells: NIVELLS, dades };
    try { await desaFitxer(new Blob([JSON.stringify(d)], { type: 'application/json' }), 'copia-gimnas-' + new Date().toISOString().slice(0, 10) + '.json', T_('Còpia de Xoriguer Gimnàs')); }
    catch (e) { console.warn(e); diu(T_('No s\'ha pogut desar la còpia.')); }
  },
  importa: () => $('#fitxer-copia').click(),
  esborraTot: async () => {
    if (!(await confirma(T_('Vols esborrar tot l\'historial i els nivells? No es pot desfer.'), T_('Esborra'), T_('No')))) return;
    HIST = []; NIVELLS = {}; guarda('historial', HIST); guarda('nivells', NIVELLS); diu(T_('Historial esborrat.'));
  },
  buscaActualitzacio: async () => {
    if (window.xoriguerEscriptori) { window.xoriguerEscriptori.busca(LL); return; }
    if (window.XActualitza && (await window.XActualitza.comprova(true))) return;
    diu(T_('A la web sempre tens la darrera versió ({v}).', { v: VERSIO }));
  },
};
document.addEventListener('click', (e) => {
  const ef = e.target.closest('[data-esforc]');
  if (ef) {
    if (ef.dataset.on === 'com') { if (COM) { COM.estat = +ef.dataset.esforc; $$('[data-escala="com"] button').forEach((b) => b.classList.toggle('triat', b === ef)); pintaCom(); } return; }
    if (ef.dataset.on === 'part') esforcPart(+ef.dataset.esforc); else FES.valora(ef); return;
  }
  const sm = e.target.closest('[data-simptoma]');
  if (sm && COM) { const i = +sm.dataset.simptoma; if (COM.s.has(i)) COM.s.delete(i); else COM.s.add(i); sm.classList.toggle('activa', COM.s.has(i)); pintaCom(); return; }
  const b = e.target.closest('[data-fes]'); if (!b) return;
  const f = FES[b.dataset.fes]; if (f) { e.preventDefault(); f(b); }
});

// ---------------- Arrencada ----------------
document.documentElement.lang = LL;
I18N.tradueix(document.body);
history.replaceState({}, '');
posaGran();
vista('v-inici');
if (!AJ.salut) obre('m-salut');
miraEnllac();
if (AJ.rec) programaRecordatori();
if (window.XActualitza) window.XActualitza.inicia({ app: 'gimnas', versio: VERSIO });
if ('serviceWorker' in navigator && location.protocol === 'https:' && location.hostname !== 'tauri.localhost' && !(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())) navigator.serviceWorker.register('sw.js').catch(() => {});
// el botó del giny obre la sessió d'avui
async function miraAccio() {
  if (!NATIU) return;
  try { const r = await NATIU.accio(); if (r && r.accio === 'avui' && AJ.salut && !SES) obreRutina(sessioAvui()); } catch (e) { /* */ }
}
miraAccio();
document.addEventListener('visibilitychange', () => { if (!document.hidden && NATIU) { miraAccio(); actualitzaGiny(); } });
window.__app = { fesFullRutina, FES, AJ, comenca, rutina, obreFitxa, obreRutina, enllacRutina, rutinaDeEnllac, efectiva, adapta, ambExtres, alternatives, generaMida, fesInforme,
  canviaPas, serieFeta, marcaReptes, revisaMedalles, sessioRepte, nouPols, POLS, get REC() { return REC; }, get MED() { return MED; }, get REP() { return REP; }, get HIST() { return HIST; }, get SES() { return SES; } };
