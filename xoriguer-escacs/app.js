// Xoriguer Escacs i Dames: pantalles i flux de la partida (contra el bot, dos jugadors i en línia).
import { Partida, Rellotge } from './partida.js';
import { VARIANTS } from './dames.js';
import { Taula2D, siluetaSVG, damaSVG, degradats, colorsPeces } from './taula2d.js';
import { TEMES, PECES } from './fusta.js';
import { so, sona, desperta } from './so.js';
import { creaSala, Seient, Busca } from './linia.js';
import { judica, resum, opcions } from './analisi.js';
import { forca, defensa } from './mats.js';
import { PROBLEMES } from './problemes.js';

const VERSIO = '1.2.0';
const I = window.I18N, T_ = (s, v) => I.t(s, v), N_ = (s) => s;
const CAP = window.Capacitor, NATIU = !!CAP?.isNativePlatform?.(), PL = NATIU ? new Proxy({}, { get: (_, k) => (CAP.Plugins && CAP.Plugins[k]) || CAP.registerPlugin(k) }) : null;
const $ = (s, r = document) => r.querySelector(s), esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------- Dades desades ----------
const AJ0 = { idioma: '', so: true, vibra: true, tema: 'fusta', peces: 'classic', vista: '3d', inclina: .98, ajuda: true, coord: true, cara: false, gira: false, nom: '', joc: 'escacs', variant: 'esp', nivell: 3, color: 'b', ritme: '10+0', qualitat: 0, min: 15, inc: 10 };
const llegeix = (k, d) => { try { return { ...d, ...JSON.parse(localStorage.getItem('xescacs.' + k) || '{}') }; } catch { return { ...d }; } };
const desa = (k, v) => { try { if (v == null) localStorage.removeItem('xescacs.' + k); else localStorage.setItem('xescacs.' + k, JSON.stringify(v)); } catch { /* sense espai */ } };
const AJ = llegeix('aj', AJ0), EST = llegeix('est', {});
const desaAj = () => { desa('aj', AJ); try { if (AJ.idioma) localStorage.setItem('idioma', AJ.idioma); else localStorage.removeItem('idioma'); } catch { /* res */ } so.on = AJ.so; so.vibra = AJ.vibra; };

// ---------- Textos ----------
const NOMV = { esp: N_('Espanyoles'), int: N_('Internacionals'), ang: N_('Angleses'), rus: N_('Russes') };
const DESCV = {
  esp: N_('Tauler de 8 × 8. El peó només mata endavant, la dama vola i cal matar el màxim de peces.'),
  int: N_('Tauler de 10 × 10 i 20 peces. El peó també mata enrere, la dama vola i cal matar el màxim de peces.'),
  ang: N_('Tauler de 8 × 8. La dama es mou d\'una en una i pots triar quina captura fas. Comencen les fosques.'),
  rus: N_('Tauler de 8 × 8. El peó mata enrere, la dama vola i un peó que corona matant continua com a dama.'),
};
const NIV = ['', N_('Principiant'), N_('Molt fàcil'), N_('Fàcil'), N_('Normal'), N_('Bo'), N_('Fort'), N_('Expert'), N_('Mestre')];
const RITMES = [['1+0', N_('Bala')], ['2+1', N_('Bala')], ['3+2', N_('Llampec')], ['5+0', N_('Llampec')], ['5+3', N_('Llampec')], ['10+0', N_('Ràpida')], ['15+10', N_('Ràpida')], ['30+20', N_('Clàssica')]];
const MOTIU = {
  mat: N_('per escac i mat'), ofegat: N_('per rei ofegat'), material: N_('per material insuficient'), repeticio: N_('per triple repetició'), cinquanta: N_('per la regla de les 50 jugades'),
  temps: N_('pel temps'), tempsmaterial: N_('s\'ha acabat el temps, però al rival no li queda material per fer mat'), rendicio: N_('per rendició'), acord: N_('per acord'), abandona: N_('el rival ha abandonat'), anullada: N_('Partida anul·lada'),
  bloquejat: N_('sense jugades possibles'), sensepeces: N_('sense peces'), senseprogres: N_('massa jugades sense matar ni avançar'),
};
const FRASES = [N_('Hola!'), N_('Bona sort!'), N_('Bona jugada!'), N_('Ostres!'), N_('Pensa-hi, pensa-hi…'), N_('Gràcies!'), N_('Ben jugat!'), N_('He de marxar, ho sento')];

// ---------- Icones ----------
const SVG = (d) => `<svg viewBox="0 0 24 24" class="ic" aria-hidden="true">${d}</svg>`;
const IC = {
  enrere: SVG('<path d="M15 5l-7 7 7 7"/>'), menu: SVG('<path d="M5 7h14M5 12h14M5 17h14"/>'), ajustos: SVG('<circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>'),
  prev: SVG('<path d="M14 6l-6 6 6 6"/>'), seg: SVG('<path d="M10 6l6 6-6 6"/>'), desfes: SVG('<path d="M8 5L4 9l4 4M4 9h10a5 5 0 010 10h-4"/>'), pista: SVG('<path d="M9 18h6M10 21h4M8 14a6 6 0 118 0c-.8.8-1 1.5-1 2H9c0-.5-.2-1.200-1-2z"/>'), gira: SVG('<path d="M4 12a8 8 0 0114-5l2 2M20 4v5h-5M20 12a8 8 0 01-14 5l-2-2M4 20v-5h5"/>'), vista: SVG('<path d="M3 9l9-5 9 5-9 5zM3 9v6l9 5 9-5V9M12 14v6"/>'), frase: SVG('<path d="M4 5h16v11H10l-4 4v-4H4z"/>'), taules: SVG('<path d="M5 9h14M5 15h14"/>'), bandera: SVG('<path d="M6 21V4h11l-2 4 2 4H6"/>'),
  bot: SVG('<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 8V4M9 13v1M15 13v1M2.500 12v3M21.500 12v3"/>'), dos: SVG('<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2.500 19c0-3.500 2.500-5.500 5.500-5.500s5.500 2 5.500 5.500M15 13.600c3.500-.6 6.500 1.500 6.500 5.400"/>'), mon: SVG('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3.500 6 3.500 9S15 18 12 21c-3-3-3.500-6-3.500-9S9 6 12 3z"/>'), lupa: SVG('<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.500 5.500"/>'), puzle: SVG('<path d="M5 8h4a2.200 2.200 0 114 0h5v4a2.200 2.200 0 110 4v4H5z"/>'), llibre: SVG('<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>'), mal: SVG('<path d="M12 4l9 16H3zM12 10v4M12 17v.5"/>'), segueix: SVG('<path d="M7 5l11 7-11 7z"/>'),
};
/** Miniatura d'una peça amb els colors triats. */
const mini = (joc, p, c = 'mini') => { const k = colorsPeces(AJ.peces)[p > 0 ? 'b' : 'n']; return `<svg viewBox="0 0 100 100" class="${c} peca ${p > 0 ? 'b' : 'n'}" style="--vb:${k.v};--vn:${k.v};--fb:${k.f};--fn:${k.f}">${joc === 'dames' ? damaSVG(p) : siluetaSVG(p)}</svg>`; };
function posaDegradats() { let d = $('#degradats'); if (!d) { d = document.createElement('div'); d.id = 'degradats'; document.body.append(d); } d.innerHTML = `<svg width="0" height="0"><defs>${degradats(AJ.peces)}</defs></svg>`; }

// ---------- Diàlegs i avisos ----------
let tt; function diu(s) { const t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }
let tancaD = null;
/** Diàleg: `fes(caixa, tanca)` hi posa els esdeveniments. Tocar fora el tanca si `lliure`. */
function dialeg(html, fes, lliure = true, enTancar) {
  tancaD?.(true); const f = $('#fons-d'); f.innerHTML = `<div class="dialeg" role="dialog" aria-modal="true">${html}</div>`; f.hidden = false;
  const tanca = (canvi) => { if (tancaD !== tanca) return; tancaD = null; f.hidden = true; f.innerHTML = ''; if (!canvi) enTancar?.(); };
  tanca.lliure = lliure; tancaD = tanca; f.onclick = (e) => { if (e.target === f && lliure) tanca(); else if (e.target.closest('[data-tanca]')) tanca(); };
  fes?.(f.firstElementChild, tanca); return tanca;
}
const pregunta = (t, si, no = T_('Cancel·la')) => new Promise((ok) => dialeg(`<h2>${esc(t)}</h2><div class="fila-b"><button class="boto" data-tanca>${esc(no)}</button><button class="boto primari" id="d-si">${esc(si)}</button></div>`, (d, t2) => { $('#d-si', d).onclick = () => { t2(true); ok(true); }; }, true, () => ok(false)));
const tria = (nom, ops, val) => `<div class="tria" data-tria="${nom}">${ops.map(([k, t, s]) => `<button data-v="${esc(k)}" class="${String(k) === String(val) ? 'on' : ''}">${t}${s ? `<small>${s}</small>` : ''}</button>`).join('')}</div>`;
const lliga = (d, fes) => d.querySelectorAll('[data-tria]').forEach((g) => g.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; g.querySelectorAll('.on').forEach((x) => x.classList.remove('on')); b.classList.add('on'); fes(g.dataset.tria, b.dataset.v); }));

// ---------- Inici ----------
const ritme = () => { if (AJ.ritme === '0') return { base: 0, inc: 0 }; if (AJ.ritme === 'x') return { base: AJ.min * 60000, inc: AJ.inc * 1000 }; const [m, i] = AJ.ritme.split('+').map(Number); return { base: m * 60000, inc: i * 1000 }; };
const nomRitme = (b, i) => (b ? `${+(b / 60000).toFixed(1)}+${Math.round(i / 1000)}` : T_('Sense temps'));
const nomJoc = (j, v) => (j === 'dames' ? T_('Dames') + ' · ' + T_(NOMV[v] || '') : T_('Escacs'));
function inici() {
  $('#marca-sub').textContent = T_('ESCACS I DAMES'); $('#b-ajustos').innerHTML = IC.ajustos; $('#b-ajustos').setAttribute('aria-label', T_('Ajustos'));
  const g = llegeix('partida', {}), l = llegeix('linia', {});
  $('#inici').innerHTML = `
    <div class="jocs">${[['escacs', T_('Escacs')], ['dames', T_('Dames')]].map(([k, t]) => `<button data-joc="${k}" class="joc ${AJ.joc === k ? 'on' : ''}" aria-pressed="${AJ.joc === k}"><span class="joc-p">${k === 'escacs' ? mini(k, 2, 'gran') + mini(k, -6, 'gran') : mini(k, 1, 'gran') + mini(k, -2, 'gran')}</span><b>${t}</b></button>`).join('')}</div>
    ${AJ.joc === 'dames' ? `<div class="targeta"><h2>${T_('Modalitat')}</h2>${tria('variant', Object.keys(VARIANTS).map((k) => [k, T_(NOMV[k])]), AJ.variant)}<p class="suau petit">${T_(DESCV[AJ.variant])}</p></div>` : ''}
    ${l.codi ? `<button class="mode segueix" data-mode="torna">${IC.mon}<span><b>${T_('Torna a la partida en línia')}</b><small>${T_('Sala {c}', { c: esc(l.codi) })}</small></span></button>` : ''}
    ${g.ids ? `<button class="mode segueix" data-mode="segueix">${IC.segueix}<span><b>${T_('Continua la partida')}</b><small>${nomJoc(g.joc, g.variant)} · ${g.mode === 'bot' ? T_('Bot') + ' ' + g.nivell : T_('Dos jugadors')} · ${T_('{n} jugades', { n: Math.ceil(g.ids.length / 2) })}</small></span></button>` : ''}
    <button class="mode" data-mode="bot">${IC.bot}<span><b>${T_('Contra el bot')}</b><small>${T_('8 nivells. Funciona sense connexió.')}</small></span></button>
    <button class="mode" data-mode="dos">${IC.dos}<span><b>${T_('Dos jugadors')}</b><small>${T_('Al mateix mòbil, cara a cara.')}</small></span></button>
    <button class="mode" data-mode="linia">${IC.mon}<span><b>${T_('En línia')}</b><small>${T_('Amb un amic (codi de sala) o amb un rival a l\'atzar.')}</small></span></button>
    <button class="mode" data-mode="prob">${IC.puzle}<span><b>${T_('Problemes')}</b><small>${T_('{n} resolts de {t}', { n: grupsProb().reduce((k, g2) => k + fetsDe(g2), 0), t: grupsProb().reduce((k, g2) => k + PROBLEMES[g2].length, 0) })}</small></span></button>
    <button class="mode" data-mode="hist">${IC.llibre}<span><b>${T_('Historial')}</b><small>${T_('Partides acabades, per repassar i analitzar.')}</small></span></button>`;
}
$('#inici').addEventListener('click', (e) => {
  desperta(); const j = e.target.closest('[data-joc]'), v = e.target.closest('[data-tria=variant] [data-v]'), m = e.target.closest('[data-mode]');
  if (j) { AJ.joc = j.dataset.joc; desaAj(); inici(); } else if (v) { AJ.variant = v.dataset.v; desaAj(); inici(); }
  else if (m) { const k = m.dataset.mode; if (k === 'segueix') continua(); else if (k === 'torna') { const l = llegeix('linia', {}); seu(l.codi, l.clau); } else if (k === 'linia') menuLinia(); else if (k === 'prob') menuProb(); else if (k === 'hist') menuHist(); else prepara(k); }
});
const htmlRitme = (ambSense = true) => `<h3>${T_('Temps per jugador')}</h3>${tria('ritme', [...(ambSense ? [['0', '∞', T_('Sense temps')]] : []), ...RITMES.map(([k, t]) => [k, k, T_(t)]), ['x', '⚙', T_('A mida')]], AJ.ritme)}
  <div class="mida" ${AJ.ritme === 'x' ? '' : 'hidden'}><label>${T_('Minuts')} <input type="range" id="r-min" min="1" max="90" value="${AJ.min}"><b>${AJ.min}</b></label><label>${T_('Segons per jugada')} <input type="range" id="r-inc" min="0" max="60" value="${AJ.inc}"><b>${AJ.inc}</b></label></div>`;
const lligaRitme = (d) => { for (const [id, k] of [['#r-min', 'min'], ['#r-inc', 'inc']]) $(id, d).oninput = (e) => { AJ[k] = +e.target.value; e.target.nextElementSibling.textContent = AJ[k]; }; };
function prepara(mode) {
  const bot = mode === 'bot', est = () => { const s = EST[AJ.joc + (AJ.joc === 'dames' ? AJ.variant : '') + AJ.nivell] || [0, 0, 0]; return `<b>${AJ.nivell} · ${T_(NIV[AJ.nivell])}</b> <span class="suau">${T_('{v} guanyades · {t} taules · {d} perdudes', { v: s[0], t: s[1], d: s[2] })}</span>`; };
  dialeg(`<h2>${bot ? T_('Contra el bot') : T_('Dos jugadors')} · ${nomJoc(AJ.joc, AJ.variant)}</h2>
    ${bot ? `<h3>${T_('Nivell')}</h3><input type="range" id="r-niv" min="1" max="8" value="${AJ.nivell}" aria-label="${T_('Nivell')}"><p id="t-niv">${est()}</p><h3>${T_('Jugues amb')}</h3>${htmlColor()}` : ''}${htmlRitme()}
    <div class="fila-b"><button class="boto" data-tanca>${T_('Cancel·la')}</button><button class="boto primari" id="d-juga">${T_('Juga')}</button></div>`, (d, tanca) => {
    lligaRitme(d); if (bot) $('#r-niv', d).oninput = (e) => { AJ.nivell = +e.target.value; $('#t-niv', d).innerHTML = est(); };
    lliga(d, (k, v) => { AJ[k] = v; if (k === 'ritme') $('.mida', d).hidden = v !== 'x'; });
    $('#d-juga', d).onclick = () => { desaAj(); tanca(true); const c = AJ.color === 'b' ? 1 : AJ.color === 'n' ? -1 : Math.random() < .5 ? 1 : -1; nova({ mode, joc: AJ.joc, variant: AJ.joc === 'dames' ? AJ.variant : '', nivell: AJ.nivell, jo: bot ? c : 1, ...ritme() }); };
  });
}
const htmlColor = () => tria('color', [['b', mini(AJ.joc, AJ.joc === 'dames' ? 1 : 6), T_('Blanques')], ['atzar', '<span class="mini daus">?</span>', T_('A l\'atzar')], ['n', mini(AJ.joc, AJ.joc === 'dames' ? -1 : -6), T_('Negres')]], AJ.color);

// ---------- Partida ----------
let E = null, taula = null, cl = {};
const enJoc = () => E && !E.res;
async function creaTaula() {
  taula?.destrueix(); taula = null; const host = $('#tauler'); host.innerHTML = '';
  const o = { n: E.p.n, joc: E.p.joc, fosca: (s) => E.p.fosca(s), etiquetes: AJ.coord && E.p.joc === 'escacs', tema: AJ.tema, peces: AJ.peces, inclina: AJ.inclina, agafa: potAgafar, toca, comenca: (s) => { if (E.sel !== s) agafa(s); }, deixa, qualitat: AJ.qualitat, qualitatCanviada: (q) => { AJ.qualitat = q; desaAj(); }, vistaCanviada: (i) => { AJ.inclina = i; desaAj(); } };
  const e = E, n = creaTaula.n = (creaTaula.n || 0) + 1;
  if (AJ.vista === '3d') { try { host.innerHTML = '<div class="rodona"></div>'; const { Taula3D } = await import('./taula3d.js'); await new Promise((ok) => setTimeout(ok, 60)); if (E !== e || n !== creaTaula.n) return; host.innerHTML = ''; taula = new Taula3D(host, o); } catch (x) { console.warn('3D', x); host.innerHTML = ''; AJ.vista = '2d'; diu(T_('Aquest mòbil no pot mostrar el tauler 3D: es fa servir el 2D.')); } }
  if (!taula) taula = new Taula2D(host, o);
  if (E !== e || n !== creaTaula.n) return; taula.gira(E.gir); refresca();
}
function obre(estat) { E = estat; cl = {}; E.sel = -1; E.mira = null; $('#v-inici').hidden = true; $('#v-partida').hidden = false; $('#p-enrere').innerHTML = IC.enrere; $('#p-enrere').setAttribute('aria-label', T_('Enrere')); $('#p-menu').innerHTML = IC.menu; $('#p-menu').setAttribute('aria-label', T_('Menú')); pantalla(true); pintaTot(); return creaTaula(); }
function nova(c) {
  desa('partida', null); const p = new Partida(c.joc, c.variant);
  obre({ ...c, cfg: c, p, r: new Rellotge(c.base, c.inc, p.primer), res: null, gir: c.jo }).then(segueix); desaPartida();
}
function continua() {
  const g = llegeix('partida', {}); let p; try { p = new Partida(g.joc, g.variant, g.ids); } catch { desa('partida', null); inici(); return; }
  const r = new Rellotge(g.base, g.inc, p.primer); if (g.t) r.t = g.t; r.torn = p.torn;
  const cfg = { mode: g.mode, joc: g.joc, variant: g.variant, nivell: g.nivell, jo: g.jo, base: g.base, inc: g.inc };
  obre({ ...cfg, cfg, p, r, res: null, gir: AJ.cara || g.mode === 'bot' ? g.jo : 1 }).then(() => { if (p.ids.length) r.engega(); segueix(); });
}
function desaPartida() {
  if (!E || E.mode === 'linia' || E.mode === 'hist' || E.mode === 'prob') return; if (E.res) { desa('partida', null); return; }
  const ara = Date.now(); desa('partida', { ...E.cfg, ids: E.p.ids, t: { 1: E.r.queda(1, ara), '-1': E.r.queda(-1, ara) } });
}
/** Què toca ara: res, jugar jo o pensar el bot. */
function segueix() { if (!enJoc()) return; if (E.mode === 'bot' && E.p.torn !== E.jo) botJuga(); refresca(); }
const meu = () => enJoc() && E.mira === null && !E.anima && !E.pausa && (E.mode === 'dos' || (E.p.torn === E.jo && (E.mode === 'bot' || E.mode === 'prob' || E.ple)));
const potAgafar = (s) => meu() && s >= 0 && E.p.peca(s) * E.p.torn > 0 && E.p.legals().some((l) => l.de === s);
function agafa(s) { E.sel = s; E.cands = E.p.legals().filter((l) => l.de === s); E.k = 1; marques(); }
function deixaAnar() { E.sel = -1; E.cands = null; marques(); }
function destins() { const m = new Map(); for (const l of E.cands || []) { m.set(l.a, l.caps.length > 0); if (l.cami[E.k] !== undefined) m.set(l.cami[E.k], l.caps.length > 0); } return m; }
/** Prova de jugar cap a la casella s. Torna true si s'ha fet la jugada. */
function cap(s, arrossega) {
  const A = E.cands.filter((l) => l.a === s);
  if (E.p.joc === 'escacs') { if (A.length > 1) { coronaTria(A, arrossega); return false; } if (A.length) return jo(A[0].id, arrossega); return false; }
  if (A.length === 1) return jo(A[0].id, arrossega);
  const B = E.cands.filter((l) => l.cami[E.k] === s); if (B.length === 1) return jo(B[0].id, false);
  if (B.length) { E.cands = B; E.k++; } else if (A.length) E.cands = A; marques(); return false;
}
function toca(ts) {
  desperta(); if (E.mira !== null) { mira(null); return; } if (!meu()) return;
  if (E.sel >= 0) { const d = destins(), s = ts.find((x) => d.has(x)); if (s !== undefined) { cap(s); return; } }
  const s = ts.find(potAgafar); if (s !== undefined && s !== E.sel) { agafa(s); return; }
  if (s === undefined && ts.some((x) => x >= 0 && E.p.peca(x) * E.p.torn > 0)) {
    if (E.p.joc === 'dames' && E.p.legals()[0]?.caps.length) diu(T_('Has de matar: les peces marcades hi estan obligades.')); else if (E.p.escac() >= 0) diu(T_('Estàs en escac: has de protegir el rei.'));
  }
  deixaAnar();
}
function deixa(de, s) { if (!meu() || E.sel !== de || s < 0 || !destins().has(s)) { if (s === de) return false; deixaAnar(); return false; } return cap(s, true); }
function coronaTria(A) {
  dialeg(`<h2>${T_('Corona el peó')}</h2><div class="corona-tria">${[5, 4, 3, 2].map((k) => `<button data-k="${k}">${mini('escacs', k * E.p.torn, 'gran')}</button>`).join('')}</div>`, (d, t) => { d.onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) { t(true); const l = A.find((x) => x.cor === +b.dataset.k); if (l && meu()) jo(l.id); } }; }, true, deixaAnar);
}
function jo(id, rapid) {
  if (E.mode === 'prob' && !encerta(id)) return false;
  if (E.mode === 'linia') { if (!E.fil.envia({ t: 'mou', id, n: E.p.ids.length })) { diu(T_('Sense connexió. S\'està reconnectant…')); deixaAnar(); return false; } }
  fesJugada(id, rapid); return true;
}
/** Fa la jugada (de qui sigui), l'anima i mira si s'ha acabat. */
async function fesJugada(id, rapid) {
  const e = E; E.sel = -1; E.cands = null; E.pistaM = null; if (E.mira !== null) mira(null);
  const d = E.p.fes(id); if (!d) return; if (E.mode !== 'linia') E.r.prem();
  const f = E.mode === 'linia' || E.mode === 'prob' ? null : E.p.final(); if (f) E.r.atura(); E.finalP = f;
  E.anima = true; { const ul = [d.de, d.a]; taula?.marca({ ultima: ul, penultima: extrems(E.p, E.p.ids.at(-2)).filter((s) => !ul.includes(s)) }); } pintaJugadors(); pintaJugades(); accions();
  await taula?.mou({ ...d, peces: E.p.peces() }, (q) => sona(q), rapid); if (E !== e) return;
  E.anima = false; if (E.p.escac() >= 0 && !f) sona('escac');
  if (E.mode === 'prob') segueixProb(); else if (f) acaba(f); else { if (E.mode === 'dos' && AJ.gira && !AJ.cara) girar(E.p.torn); desaPartida(); segueix(); }
}
/** Caselles de sortida i d'arribada d'una jugada (per marcar les dues últimes: taronja l'última, blau l'anterior). */
function extrems(p, id) {
  if (!id) return []; if (p.joc === 'dames') { const q = id.split('.').map(Number); return [q[0], q.at(-1)]; }
  return [id.slice(0, 2), id.slice(2, 4)].map((x) => (x.charCodeAt(1) - 49) * 8 + x.charCodeAt(0) - 97);
}
function marques() {
  if (!taula || !E) return; const p = E.vista || E.p, ul = extrems(p, p.ids.at(-1));
  const k = { ultima: ul, penultima: extrems(p, p.ids.at(-2)).filter((s) => !ul.includes(s)), escac: p.escac(), sel: E.sel, pista: E.pistaM };
  if (AJ.ajuda && E.sel >= 0) k.punts = [...destins()].map(([s, c]) => ({ s, cap: c }));
  if (p.joc === 'dames' && E.sel < 0 && meu() && E.p.legals()[0]?.caps.length) k.obligades = [...new Set(E.p.legals().map((l) => l.de))];
  taula.marca(k);
}
function refresca() { if (!E || !taula) return; if (!E.anima) taula.posa((E.vista || E.p).peces()); marques(); pintaTot(); }
function mira(k) { E.pistaM = null; const n = E.p.ids.length; if (k !== null) { k = Math.max(0, k); if (k >= n) k = null; } E.mira = k; E.vista = k === null ? null : new Partida(E.p.joc, E.p.variant, E.p.ids.slice(0, k), E.p.ini); E.sel = -1; refresca(); }
function girar(g = -E.gir) { E.gir = g; taula?.gira(g); marques(); pintaJugadors(); }

// ---------- Bot ----------
let fil = null, nBot = 0; const espera = new Map();
function pensa(nivell, ms, ids = E.p.ids) {
  const o = { n: ++nBot, joc: E.p.joc, variant: E.p.variant, ids, ini: E.p.ini, nivell, ms };
  return new Promise((ok) => {
    const sense = async () => { fil = false; const { tria: t } = await import('./bot.js'); setTimeout(() => ok(t(new Partida(o.joc, o.variant, o.ids, o.ini), nivell, ms)), 30); };
    if (fil === false) { sense(); return; }
    if (!fil) { try { fil = new Worker('bot.worker.js', { type: 'module' }); } catch { sense(); return; } fil.onmessage = (e) => { const f = espera.get(e.data.n); espera.delete(e.data.n); f?.(e.data.r || null); }; fil.onerror = () => { const t = [...espera.keys()]; fil = false; if (t.length) sense(); espera.clear(); }; }
    espera.set(o.n, ok); fil.postMessage(o);
  });
}
function aturaBot() { if (espera.size && fil) { fil.terminate(); fil = null; espera.clear(); } if (E) E.pensant = false; }
const TEMPSN = [0, 200, 200, 300, 500, 800, 1200, 1800, 3500];
async function botJuga() {
  if (E.pensant) return; const e = E, n = E.p.ids.length; E.pensant = true; pintaJugadors();
  const q = E.r.actiu ? E.r.queda(E.p.torn) : Infinity, ms = Math.min(TEMPSN[E.nivell], Math.max(40, q / 30 + E.r.inc * .5)), t0 = performance.now(), r = await pensa(E.nivell, ms);
  if (E !== e || E.p.ids.length !== n) return;
  const min = q < 15000 ? 120 : 450 + Math.random() * 600; await new Promise((ok) => setTimeout(ok, Math.max(0, min - (performance.now() - t0))));
  if (E !== e || E.p.ids.length !== n || E.res || !E.pensant) return;
  E.pensant = false; if (r?.punts != null) E.punts = r.punts; if (r) { while (E.pausa) await new Promise((ok) => setTimeout(ok, 200)); if (E === e && !E.res && E.p.ids.length === n) fesJugada(r.id); }
}

// ---------- Rellotges ----------
const hora = (ms) => { if (ms < 20000) return (Math.floor(ms / 100) / 10).toFixed(1); const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
setInterval(() => {
  if (!E || !E.r.actiu) return; const ara = Date.now();
  for (const g of [1, -1]) { const x = cl[g]; if (!x) continue; const q = E.r.queda(g, ara), t = hora(q); if (x.textContent !== t) x.textContent = t; x.classList.toggle('poc', q < 20000); x.classList.toggle('on', !!E.r.des && E.r.torn === g && !E.res); }
  if (E.res || !E.r.des || E.anima && E.finalP) return; const q = E.r.queda(E.r.torn, ara), s = Math.ceil(q / 1000);
  if (q < 10000 && (E.mode === 'dos' || E.r.torn === E.jo) && s !== E.tic) { E.tic = s; if (s) sona('tic'); }
  if (q <= 0 && E.mode !== 'linia') { aturaBot(); E.r.atura(); E.sel = -1; acaba(E.p.temps(E.r.torn)); }
}, 100);
document.addEventListener('visibilitychange', () => { if (!E || E.res || E.mode === 'linia') return; if (document.hidden) { E.corria = !!E.r.des; E.r.atura(); desaPartida(); } else if (E.corria && !E.pausa) pausa(); });
/** En tornar a l'app amb el rellotge en marxa: pausa fins que toquis «Continua». */
function pausa() { E.pausa = true; const e = E; dialeg(`<h2>${T_('Partida en pausa')}</h2><p class="suau">${T_('El rellotge s\'ha aturat mentre eres fora.')}</p><div class="fila-b"><button class="boto primari" data-tanca>${T_('Continua')}</button></div>`, null, false, () => { if (E === e) { E.pausa = false; if (E.p.ids.length) E.r.engega(); refresca(); } }); }

// ---------- Pintar ----------
function pintaTot() { pintaJugadors(); pintaJugades(); accions(); }
function nomDe(g) { if (E.noms) return E.noms[g]; if (E.mode === 'bot') return g === E.jo ? AJ.nom || T_('Tu') : T_('Bot') + ' · ' + T_(NIV[E.nivell]); if (E.mode === 'dos') return g > 0 ? T_('Blanques') : T_('Negres'); const j = E.jug?.[g]; return g === E.jo ? j?.nom || AJ.nom || T_('Tu') : j?.nom || T_('Rival'); }
function pintaJugadors() {
  if (!E) return; if (E.mode === 'prob') { tiresProb(); return; } const p = E.vista || E.p, m = p.mortes(), val = (l) => l.reduce((s, x) => s + [0, 1, 3, 3, 5, 9][Math.abs(x)], 0), dif = p.joc === 'escacs' ? val(m.n) - val(m.b) : m.n.length - m.b.length;
  for (const [el, g] of [[$('#j-dalt'), -E.gir], [$('#j-baix'), E.gir]]) {
    const mort = g > 0 ? m.n : m.b, d = dif * g, torn = !E.res && E.p.torn === g, fora = E.mode === 'linia' && g !== E.jo && E.ple && !E.jug[g].on;
    el.className = 'jugador' + (torn ? ' torn' : '') + (el.id === 'j-dalt' && E.mode === 'dos' && AJ.cara ? ' invertit' : '');
    el.innerHTML = `${mini(p.joc, (p.joc === 'dames' ? 1 : 6) * g, 'qui')}<div class="j-nom"><b>${esc(nomDe(g))}</b><div class="mortes">${mort.map((x) => mini(p.joc, x, 'mort')).join('')}${d > 0 ? `<i>+${d}</i>` : ''}</div></div>${E.pensant && g !== E.jo ? '<span class="pensa"><i></i><i></i><i></i></span>' : ''}${fora ? `<span class="fora">${T_('Desconnectat')}</span>` : ''}${E.r.actiu ? `<div class="rellotge">${hora(E.r.queda(g))}</div>` : ''}`;
    cl[g] = $('.rellotge', el);
  }
  $('#p-titol').innerHTML = `<b>${nomJoc(E.p.joc, E.p.variant)}</b><small>${E.mode === 'hist' ? dataCurta(E.d) + ' · ' + nomRitme(E.r.base, E.r.inc) : E.res ? T_('Partida acabada') : nomRitme(E.r.base, E.r.inc)}</small>`;
}
function pintaJugades() {
  if (!E) return; pintaAnalisi(); const j = $('#jugades'), J = E.jut || [], k = E.mira === null ? E.p.ids.length : E.mira; let h = '';
  E.p.san.forEach((s, i) => { if (i % 2 === 0) h += `<span class="num">${i / 2 + 1}.</span>`; h += `<button data-k="${i + 1}" class="${i + 1 === k ? 'on' : ''}${J[i] ? ' j' + J[i] : ''}">${esc(s)}${J[i] ? SIGNE[J[i]] : ''}</button>`; });
  j.hidden = E.mode === 'prob'; j.innerHTML = h || `<span class="suau petit">${E.mode === 'linia' && E.comenca ? T_('Comença la partida: fes la primera jugada abans d\'un minut.') : T_('Toca una peça o arrossega-la per jugar.')}</span>`; const o = $('.on', j); if (o) j.scrollLeft = o.offsetLeft - j.clientWidth / 2; else j.scrollLeft = 0;
}
$('#jugades').onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) mira(+b.dataset.k); };
function accions() {
  if (!E) return; const n = E.p.ids.length, k = E.mira ?? n, sense = !E.r.actiu, b = (id, ic, t, on = true) => `<button data-a="${id}" ${on ? '' : 'disabled'}>${ic}<small>${t}</small></button>`;
  if (E.mode === 'prob') { $('#accions').innerHTML = b('pp', IC.prev, T_('Anterior'), E.num > 0) + b('ps', IC.seg, T_('Següent'), E.num < PROBLEMES[E.grup].length - 1) + b('ppista', IC.pista, T_('Pista'), !E.fet) + b('psol', IC.lupa, T_('Solució'), !E.fet && !E.anima) + b('gira', IC.gira, T_('Gira')) + b('vista', IC.vista, AJ.vista === '3d' ? '2D' : '3D'); return; }
  $('#accions').innerHTML = b('prev', IC.prev, T_('Anterior'), k > 0) + b('seg', IC.seg, T_('Següent'), k < n) +
    (E.res ? b('analitza', IC.lupa, T_('Analitza'), !E.an && !E.anant && n > 1) + b('error', IC.mal, T_('Errors'), !!E.jut?.some((x) => x > 1)) : E.mode !== 'linia' ? b('desfes', IC.desfes, T_('Desfés'), sense && !E.res && n > (E.mode === 'bot' && E.jo !== E.p.primer ? 1 : 0)) + b('pista', IC.pista, T_('Pista'), sense && meu() && !E.busca) : b('frase', IC.frase, T_('Frases'), E.ple)) + b('gira', IC.gira, T_('Gira')) + b('vista', IC.vista, AJ.vista === '3d' ? '2D' : '3D');
}
$('#accions').onclick = async (e) => {
  const b = e.target.closest('[data-a]'); if (!b || !E) return; desperta(); const n = E.p.ids.length, k = E.mira ?? n;
  switch (b.dataset.a) {
    case 'prev': mira(k - 1); break; case 'seg': mira(k + 1); break; case 'gira': girar(); break;
    case 'vista': AJ.vista = AJ.vista === '3d' ? '2d' : '3d'; AJ.qualitat = 0; desaAj(); E.anima = false; await creaTaula(); break;
    case 'desfes': aturaBot(); E.mira = null; E.vista = null; E.anima = false; E.p.desfes(E.mode === 'bot' && E.p.torn === E.jo ? 2 : 1); E.r.torn = E.p.torn; E.sel = -1; E.pistaM = null; desaPartida(); refresca(); segueix(); break;
    case 'pista': { const x = E; E.busca = true; accions(); const r = await pensa(7, 1200); if (E !== x) return; E.busca = false; if (r && E.p.ids.length === n) { const l = E.p.legals().find((q) => q.id === r.id); if (l) { E.sel = -1; E.pistaM = [l.de, l.a]; } } marques(); accions(); break; }
    case 'analitza': analitza(); break;
    case 'error': { const J = E.jut, i = J.findIndex((x, q) => x > 1 && q + 1 > (E.mira === null ? 0 : k)), z = i >= 0 ? i : J.findIndex((x) => x > 1); mira(z + 1); break; }
    case 'pp': obreProb(E.grup, E.num - 1); break; case 'ps': obreProb(E.grup, E.num + 1); break;
    case 'ppista': { E.falla = true; E.sel = -1; E.pistaM = [solucio()?.de].filter((x) => x !== undefined); marques(); break; }
    case 'psol': E.falla = true; E.auto = true; mostraSol(); break;
    case 'frase': dialeg(`<h2>${T_('Frases')}</h2><div class="frases">${FRASES.map((f, i) => `<button class="boto" data-i="${i}">${T_(f)}</button>`).join('')}</div>`, (d, t) => { d.onclick = (ev) => { const q = ev.target.closest('[data-i]'); if (q) { t(true); E?.fil?.envia({ t: 'frase', i: +q.dataset.i }); } }; }); break;
  }
};
$('#p-enrere').onclick = () => surt(); $('#p-menu').onclick = menuPartida;
function menuPartida() {
  const j = enJoc() && E.mode !== 'prob', n = E.mode === 'prob' ? 0 : E.p.ids.length, l = E.mode === 'linia';
  dialeg(`<h2>${T_('Partida')}</h2><div class="llista">${j && E.mode !== 'dos' && n > 1 ? `<button data-m="taules">${IC.taules}${T_('Ofereix taules')}</button>` : ''}${j && E.mode === 'dos' && n > 1 ? `<button data-m="taules2">${IC.taules}${T_('Taules per acord')}</button>` : ''}${j ? `<button data-m="rendeix">${IC.bandera}${T_('Rendeix-te')}</button>` : ''}${l && j && E.fora > 0 ? `<button data-m="reclama">${IC.bandera}${T_('Reclama la victòria (el rival fa 2 minuts que no hi és)')}</button>` : ''}${n ? `<button data-m="copia">${IC.frase}${T_('Copia les jugades')}</button>` : ''}${!l && E.mode !== 'hist' && E.mode !== 'prob' ? `<button data-m="nova">${IC.segueix}${T_('Partida nova')}</button>` : ''}<button data-m="ajustos">${IC.ajustos}${T_('Ajustos')}</button><button data-m="surt">${IC.enrere}${T_('Torna a l\'inici')}</button></div>`, (d, t) => {
    d.onclick = async (e) => {
      const b = e.target.closest('[data-m]'); if (!b) return; t(true); const m = b.dataset.m;
      if (m === 'taules') { if (l) { E.fil.envia({ t: 'taules' }); diu(T_('Has ofert taules.')); } else ofereixBot(); }
      if (m === 'taules2' && await pregunta(T_('Hi esteu d\'acord tots dos?'), T_('Taules'))) acaba({ g: 0, m: 'acord' });
      if (m === 'rendeix' && await pregunta(T_('Vols rendir-te?'), T_('Rendeix-te')) && enJoc()) { if (l) E.fil.envia({ t: 'rendeix' }); else acaba({ g: E.mode === 'dos' ? -E.p.torn : -E.jo, m: 'rendicio' }); }
      if (m === 'reclama') E.fil.envia({ t: 'reclama' });
      if (m === 'copia') { const r = E.res ? (E.res.g > 0 ? '1-0' : E.res.g < 0 ? '0-1' : '1/2-1/2') : '*', s = E.p.pgn({ Event: 'Xoriguer Escacs i Dames', Date: new Date().toISOString().slice(0, 10).replaceAll('-', '.'), White: nomDe(1), Black: nomDe(-1), ...(E.p.joc === 'dames' ? { GameType: { esp: 24, int: 20, ang: 21, rus: 25 }[E.p.variant] } : {}), Result: r }); try { await navigator.clipboard.writeText(s); diu(T_('Jugades copiades.')); } catch { dialeg(`<textarea readonly rows="8">${esc(s)}</textarea><div class="fila-b"><button class="boto" data-tanca>${T_('Tanca')}</button></div>`); } }
      if (m === 'nova') { if (!enJoc() || n < 2 || await pregunta(T_('Vols deixar aquesta partida i començar-ne una altra?'), T_('Partida nova'))) nova(E.cfg); }
      if (m === 'ajustos') ajustos(); if (m === 'surt') surt();
    };
  });
}
function ofereixBot() { const n = E.p.ids.length, p = E.punts ?? 0; if (E.p.torn !== E.jo) { diu(T_('Espera que sigui el teu torn.')); return; } if (n >= 40 && p <= 25) acaba({ g: 0, m: 'acord' }); else diu(T_('El bot no accepta les taules.')); }
function acaba(f) {
  if (!E || E.res) return; aturaBot(); E.res = f; E.r.atura(); E.sel = -1; E.pistaM = null; E.anima = false; desaPartida();
  if (E.mode === 'bot') { const k = E.p.joc + E.p.variant + E.nivell; (EST[k] ||= [0, 0, 0])[f.g === 0 ? 1 : f.g === E.jo ? 0 : 2]++; desa('est', EST); }
  desaHist(); refresca(); fiDialeg();
}
function fiDialeg() {
  const f = E.res, jo = E.mode === 'dos' ? 0 : E.jo, g = f.g; sona(g === 0 ? 'taules' : !jo || g === jo ? 'guanya' : 'perd');
  const t = f.m === 'anullada' ? T_('Partida anul·lada') : g === 0 ? T_('Taules') : jo ? (g === jo ? T_('Has guanyat!') : T_('Has perdut')) : g > 0 ? T_('Guanyen les blanques') : T_('Guanyen les negres');
  const m = f.m === 'anullada' ? '' : f.m === 'abandona' && g !== jo ? T_('has abandonat la partida') : T_(MOTIU[f.m] || '');
  const e = E, l = E.mode === 'linia'; setTimeout(() => { if (E !== e || E.res !== f) return;
    dialeg(`<div class="final"><div class="final-p">${g ? mini(E.p.joc, (E.p.joc === 'dames' ? 2 : 6) * g, 'gran') : mini(E.p.joc, E.p.joc === 'dames' ? 1 : 6, 'gran') + mini(E.p.joc, E.p.joc === 'dames' ? -1 : -6, 'gran')}</div><h2>${t}</h2><p class="suau">${esc(m)}</p></div><div class="fila-b"><button class="boto" data-tanca>${T_('Revisa-la')}</button><button class="boto primari" id="d-rev">${T_('Revenja')}</button></div>${E.p.ids.length > 1 ? `<button class="boto ample" id="d-an">${T_('Analitza la partida')}</button>` : ''}<button class="boto ample" id="d-inici">${T_('Torna a l\'inici')}</button>`, (d, t2) => {
      const an = $('#d-an', d); if (an) an.onclick = () => { t2(); analitza(); };
      $('#d-inici', d).onclick = () => { t2(true); surt(true); };
      $('#d-rev', d).onclick = (ev) => { if (l) { if (E.fil.envia({ t: 'revenja' })) { ev.target.disabled = true; ev.target.textContent = T_('Esperant el rival…'); } else diu(T_('Sense connexió. S\'està reconnectant…')); } else { t2(true); nova({ ...E.cfg, jo: E.mode === 'bot' ? -E.jo : 1 }); } };
    }); }, 550);
}
async function surt(ja) {
  if (!E) return;
  if (E.mode === 'linia') { if (!ja && enJoc() && E.ple && !await pregunta(T_('La partida en línia continua i el temps corre. Vols sortir?'), T_('Surt'))) return; if (!E) return; E.fil.tanca(); if (E.res || !E.ple) desa('linia', null); } else desaPartida();
  tancaD?.(true); aturaBot(); taula?.destrueix(); taula = null; E = null; cl = {}; pantalla(false); $('#v-partida').hidden = true; $('#v-inici').hidden = false; inici();
}

// ---------- En línia ----------
let busca = null;
function menuLinia() {
  dialeg(`<h2>${T_('En línia')} · ${nomJoc(AJ.joc, AJ.variant)}</h2>
    <label class="camp">${T_('El teu nom')} <input id="l-nom" maxlength="18" value="${esc(AJ.nom)}" placeholder="${T_('Opcional')}" autocomplete="off"></label>
    <h3>${T_('Tens un codi?')}</h3><div class="fila-c"><input id="l-codi" maxlength="5" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABCDE" aria-label="${T_('Codi de la sala')}"><button class="boto primari" id="l-entra">${T_('Entra')}</button></div>
    ${htmlRitme()}<h3>${T_('Jugues amb')}</h3>${htmlColor()}
    <div class="fila-b"><button class="boto" id="l-atzar">${T_('Rival a l\'atzar')}</button><button class="boto primari" id="l-crea">${T_('Crea una sala')}</button></div><p class="suau petit">${T_('Amb un rival a l\'atzar, el color es tria per sorteig i els noms no es mostren.')}</p>`, (d, tanca) => {
    lligaRitme(d); lliga(d, (k, v) => { AJ[k] = v; if (k === 'ritme') $('.mida', d).hidden = v !== 'x'; });
    const nom = () => { AJ.nom = $('#l-nom', d).value.trim(); desaAj(); }, o = () => ({ joc: AJ.joc, variant: AJ.joc === 'dames' ? AJ.variant : '', ...ritme() });
    const entra = () => { const c = $('#l-codi', d).value.trim().toUpperCase(); if (!/^[A-HJ-NP-Z2-9]{5}$/.test(c)) { diu(T_('El codi té 5 lletres o números.')); return; } nom(); tanca(true); seu(c, null); };
    $('#l-entra', d).onclick = entra; $('#l-codi', d).onkeydown = (e) => { if (e.key === 'Enter') entra(); };
    $('#l-crea', d).onclick = async (e) => { nom(); e.target.disabled = true; try { const r = await creaSala({ ...o(), color: AJ.color, nom: AJ.nom }); tanca(true); seu(r.codi, r.clau); } catch (x) { console.warn(x); e.target.disabled = false; diu(T_('No s\'ha pogut connectar amb el servidor. Tens Internet?')); } };
    $('#l-atzar', d).onclick = () => { nom(); tanca(true); cercaRival(o()); };
  });
}
const gira = '<div class="rodona"></div>';
function cercaRival(o) {
  busca?.tanca(); busca = new Busca(o, (m) => { if (m.t === 'sala') { busca = null; tancaD?.(true); sona('avis'); seu(m.codi, m.clau); } else if (m.t === 'caigut' && m.intents === 2) diu(T_('No s\'ha pogut connectar amb el servidor. Tens Internet?')); });
  dialeg(`<div class="centre">${gira}<h2>${T_('Buscant rival…')}</h2><p class="suau">${nomJoc(o.joc, o.variant)} · ${nomRitme(o.base, o.inc)}</p><p class="suau petit">${T_('Cal que algú altre busqui la mateixa partida. Si tarda, crea una sala i convida un amic.')}</p></div><div class="fila-b"><button class="boto" data-tanca>${T_('Cancel·la')}</button></div>`, null, false, () => { busca?.tanca(); busca = null; });
}
function seu(codi, clau) {
  let obert = null; const fil2 = new Seient(codi, clau, AJ.nom, (m) => {
    if (m.t === 'clau') desa('linia', { codi, clau: m.clau });
    if (m.t === 'estat') { if (!obert) { desa('linia', { codi, clau: fil2.clau }); obert = true; } rebEstat(m, fil2); }
    if (m.t === 'frase' && E?.fil === fil2) { diu(`${nomDe(-E.jo)}: ${T_(FRASES[m.i] || '')}`); sona('avis'); }
    if (m.t === 'error' && m.e === 'plena') { fil2.tanca(); tancaD?.(true); desa('linia', null); diu(T_('Aquesta sala ja és plena.')); }
    if (m.t === 'caigut') { if (E?.fil === fil2) { if (m.intents === 1) diu(T_('Sense connexió. S\'està reconnectant…')); } else if (m.mai && m.intents >= 2) { fil2.tanca(); tancaD?.(true); desa('linia', null); inici(); diu(navigator.onLine === false ? T_('No s\'ha pogut connectar amb el servidor. Tens Internet?') : T_('No s\'ha trobat cap sala amb aquest codi.')); } }
    if (m.t === 'tancat') { diu(m.per === 'altre' ? T_('Has obert la partida en un altre lloc.') : T_('La sala s\'ha tancat.')); if (m.per !== 'plena' && E?.fil === fil2) surt(true); }
  });
  dialeg(`<div class="centre">${gira}<h2>${T_('Connectant…')}</h2></div><div class="fila-b"><button class="boto" data-tanca>${T_('Cancel·la')}</button></div>`, null, false, () => { fil2.tanca(); });
}
function rebEstat(m, f) {
  const nou = !E || E.fil !== f || E.n !== m.n, tot = m.jug[1].ple && m.jug[-1].ple;
  if (nou) {
    tancaD?.(true); let p; try { p = new Partida(m.joc, m.variant, m.ids); } catch { diu(T_('Actualitza l\'app per jugar aquesta partida.')); f.tanca(); return; }
    const vell = E; if (vell) aturaBot(); obre({ mode: 'linia', fil: f, n: m.n, joc: m.joc, variant: m.variant, jo: m.jo, gir: m.jo, p, r: new Rellotge(m.base, m.inc, p.primer), res: null, jug: m.jug });
    if (tot && !m.ids.length) sona('avis');
  }
  const ple0 = E.ple; Object.assign(E, { jug: m.jug, ple: tot, codi: m.codi, comenca: m.comenca, fora: m.jug[-m.jo].fora >= 118000 ? 1 : 0 });
  clearTimeout(E.tf); if (m.jug[-m.jo].fora && !E.fora) { const x = E; E.tf = setTimeout(() => { x.fora = 1; if (E === x && !x.res) diu(T_('El rival fa 2 minuts que no hi és: al menú pots reclamar la victòria.')); }, 120500 - m.jug[-m.jo].fora); }
  const r = E.r; r.t = { 1: m.temps[0], '-1': m.temps[1] };
  if (!tot) { salaEspera(m); } else if (ple0 === false) { tancaD?.(true); sona('avis'); }
  // jugades noves: una es veu moure; si n'hi ha més (reconnexió), es posa la posició
  const a = E.p.ids, b = m.ids, igual = a.length <= b.length && a.every((x, i) => x === b[i]);
  if (igual && b.length === a.length + 1) fesJugada(b.at(-1)); else if (!igual || b.length !== a.length) { if (!(a.length === b.length + 1 && b.every((x, i) => x === a[i]) && E.anima)) { E.p = new Partida(m.joc, m.variant, b); E.anima = false; E.sel = -1; E.mira = null; E.vista = null; } }
  r.torn = E.p.torn; r.des = m.corre ? Date.now() : 0;
  if (m.res && !E.res) { const x = E; const q = () => { if (E !== x) return; if (E.anima) { setTimeout(q, 60); return; } acaba(m.res); }; q(); return; }
  if (m.res) { if (m.revenja.includes(-m.jo) && !m.revenja.includes(m.jo) && !E.vistaRev) { E.vistaRev = true; diu(T_('El rival vol la revenja!')); } }
  if (!m.res && m.oferta === -m.jo && !E.ofertaVista) { E.ofertaVista = true; sona('avis'); const x = E; pregunta(T_('El rival t\'ofereix taules.'), T_('Accepta'), T_('No, gràcies')).then((s) => { if (E === x) f.envia({ t: s ? 'taules' : 'no' }); }); } else if (!m.oferta) E.ofertaVista = false;
  if (!E.anima) refresca(); else pintaJugadors();
}
function salaEspera(m) {
  if ($('#sala-codi')) return; const text = T_('Juguem a {j}? Obre «Escacs i Dames» de Xoriguer, entra a «En línia» i posa el codi {c}.', { j: nomJoc(m.joc, m.variant).toLowerCase(), c: m.codi });
  dialeg(`<div class="centre"><h2>${T_('Sala creada')}</h2><p class="suau">${T_('Passa aquest codi al teu rival:')}</p><div id="sala-codi" class="codi">${esc(m.codi)}</div><p class="suau">${nomJoc(m.joc, m.variant)} · ${nomRitme(m.base, m.inc)}</p>${gira}<p class="suau petit">${T_('Esperant el rival…')}</p></div><div class="fila-b"><button class="boto" data-tanca>${T_('Cancel·la')}</button><button class="boto primari" id="s-comp">${T_('Comparteix')}</button></div>`, (d) => {
    $('#s-comp', d).onclick = async () => { try { if (NATIU) await PL.Share.share({ text, dialogTitle: T_('Comparteix') }); else if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); diu(T_('Text copiat.')); } } catch { /* cancel·lat */ } };
  }, false, () => surt(true));
}

// ---------- Historial ----------
const MAXH = 100, SIGNE = ['', '?!', '?', '??'];
const llegeixH = () => { try { const h = JSON.parse(localStorage.getItem('xescacs.hist') || '[]'); return Array.isArray(h) ? h : []; } catch { return []; } };
const dataCurta = (d) => new Date(d).toLocaleDateString(I.llengua, { day: 'numeric', month: 'short', year: 'numeric' });
/** Desa la partida acabada (una sola vegada: en línia el final pot arribar repetit). */
function desaHist() {
  if (E.res.m === 'anullada' || E.p.ids.length < 2) return; const h = llegeixH(), ids = E.p.ids.join(' ');
  const ja = E.mode === 'linia' && h.find((x) => x.sala === E.codi + E.n && x.ids === ids); if (ja) { E.d = ja.d; return; }
  E.d = Date.now(); while (h.some((x) => x.d === E.d)) E.d++;
  h.unshift({ d: E.d, mode: E.mode, joc: E.p.joc, variant: E.p.variant, nivell: E.nivell, jo: E.mode === 'dos' ? 0 : E.jo, base: E.r.base, inc: E.r.inc, ids, res: E.res, noms: { 1: nomDe(1), '-1': nomDe(-1) }, sala: E.mode === 'linia' ? E.codi + E.n : undefined });
  desa('hist', h.slice(0, MAXH));
}
function menuHist() {
  const h = llegeixH(), res = (x) => (x.res.g === 0 ? ['=', T_('Taules')] : x.jo ? (x.res.g === x.jo ? ['g', T_('Has guanyat!')] : ['p', T_('Has perdut')]) : ['=', x.res.g > 0 ? T_('Guanyen les blanques') : T_('Guanyen les negres')]);
  dialeg(`<h2>${T_('Historial')}</h2>${h.length ? `<div class="llista hist">${h.map((x) => { const [c, t] = res(x); return `<div class="fila-h"><button data-d="${+x.d}"><i class="r-${c === '=' ? 't' : c}"></i><span><b>${esc(x.noms[1])} – ${esc(x.noms[-1])}</b><small>${nomJoc(x.joc, x.variant)} · ${t} · ${T_('{n} jugades', { n: Math.ceil(x.ids.split(' ').length / 2) })}${x.an ? ' · ' + T_('analitzada') : ''}<br>${dataCurta(x.d)}</small></span></button><button class="treu" data-x="${+x.d}" aria-label="${T_('Esborra')}">✕</button></div>`; }).join('')}</div><p class="suau petit">${T_('Es guarden les 100 darreres partides, només en aquest mòbil.')}</p>` : `<p class="suau">${T_('Encara no hi ha cap partida acabada.')}</p>`}<div class="fila-b"><button class="boto primari" data-tanca>${T_('Tanca')}</button></div>`, (d, t) => {
    d.addEventListener('click', async (e) => {
      const x = e.target.closest('[data-x]'), o = e.target.closest('[data-d]');
      if (x) { if (await pregunta(T_('Vols esborrar aquesta partida?'), T_('Esborra'))) desa('hist', llegeixH().filter((q) => q.d !== +x.dataset.x)); menuHist(); } else if (o) { t(true); obreHist(+o.dataset.d); }
    });
  });
}
function obreHist(d) {
  const x = llegeixH().find((q) => q.d === d); if (!x) return; let p; try { p = new Partida(x.joc, x.variant, x.ids.split(' ')); } catch { diu(T_('Aquesta partida no es pot obrir.')); return; }
  const r = new Rellotge(0, 0, p.primer); obre({ mode: 'hist', d, joc: x.joc, variant: x.variant, jo: x.jo || 1, noms: x.noms, p, r, res: x.res, gir: x.jo || 1 });
  r.base = 0; if (x.an) { posaAn(x.an); pintaTot(); }
}

// ---------- Anàlisi ----------
function posaAn(an) { E.an = an; E.jut = judica(an, E.p.ids, E.p.joc, E.p.primer); }
/** Puntua cada posició amb el bot (unes 0,3 s cada una) i jutja les jugades. Només amb la partida acabada. */
async function analitza() {
  if (!E?.res || E.an || E.anant) return; const e = E, ids = E.p.ids.slice(), an = []; E.anant = 1; if (E.mira === null) mira(ids.length); accions();
  for (let k = 0; k <= ids.length; k++) {
    const p = new Partida(e.p.joc, e.p.variant, ids.slice(0, k)), f = p.final(); let x;
    if (f) x = { p: f.g * 100000, b: '' }; else { const r = await pensa(9, ids.length > 120 ? 180 : 300, ids.slice(0, k)); if (E !== e) return; x = { p: Math.round((r?.punts ?? 0) * p.torn), b: r?.id || '' }; }
    an.push(x); e.anant = (k + 1) / (ids.length + 1); pintaAnalisi(an);
  }
  e.anant = 0; posaAn(an); const h = llegeixH(), q = h.find((x) => x.d === e.d); if (q) { q.an = an; desa('hist', h); }
  sona('avis'); pintaTot();
}
const punts = (p) => (Math.abs(p) > 99000 ? T_('mat') : (p > 0 ? '+' : '') + (p / 100).toFixed(1));
/** Gràfic (blanques a dalt) i comentari de la jugada que es mira. */
function pintaAnalisi(mig) {
  const el = $('#analisi'), an = E.an || mig; if (!an) { if (!E.anant) { el.hidden = true; el.innerHTML = ''; } return; } el.hidden = false;
  const n = E.p.ids.length, X = (k) => (k / Math.max(1, n) * 300).toFixed(1), Y = (p) => (50 - opcions(p, E.p.joc) * 50).toFixed(1), k = E.mira === null ? n : E.mira;
  const linia = an.map((x, i) => X(i) + ' ' + Y(x.p)).join('L'), J = E.jut || [];
  let t;
  if (E.anant) t = T_('Analitzant… {p} %', { p: Math.round(E.anant * 100) });
  else {
    const q = J[k - 1], NOMJ = ['', T_('Imprecisió'), T_('Error'), T_('Error greu')];
    if (q) { const p = new Partida(E.p.joc, E.p.variant, E.p.ids.slice(0, k - 1)), l = p.legals().find((x) => x.id === an[k - 1].b); t = `<b class="j${q}">${esc(E.p.san[k - 1])} ${NOMJ[q]}</b> <button id="a-mil">${T_('Millor: {m}', { m: esc(l ? p.pos.san(l.m) : '') })} ›</button>`; }
    else if (k === n || !k) { const r = resum(J, E.p.primer), z = (g) => `<span>${mini(E.p.joc, (E.p.joc === 'dames' ? 1 : 6) * g, 'mort')} ${T_('Greus: {a} · Errors: {b} · Imprecisions: {c}', { a: r[g][3], b: r[g][2], c: r[g][1] })}</span>`; t = `<div class="res-an">${z(1)}${z(-1)}</div>`; }
    else t = `<b>${esc(E.p.san[k - 1])}</b> ${an[k - 1]?.b === E.p.ids[k - 1] ? T_('La millor jugada') : T_('Bona jugada')} <span class="suau">${punts(an[k].p)}</span>`;
  }
  el.innerHTML = `<svg viewBox="0 0 300 50" preserveAspectRatio="none" class="graf"><rect width="300" height="50" fill="#41506A"/><path d="M0 50L${linia}L${X(an.length - 1)} 50Z" fill="#F6EFE2"/><path d="M0 25H300" stroke="#F2650F" stroke-width=".6" opacity=".7"/>${J.map((q, i) => (q > 1 ? `<path d="M${X(i + 1)} 0V50" stroke="${q > 2 ? '#E5533D' : '#FFA82E'}" stroke-width="1.6"/>` : '')).join('')}${E.anant ? '' : `<path d="M${X(k)} 0V50" stroke="#4F9BFF" stroke-width="2.4"/>`}</svg><div class="an-t">${t}</div>`;
  $('.graf', el).onclick = (e) => { if (E.anant) return; const b = e.currentTarget.getBoundingClientRect(); mira(Math.round((e.clientX - b.left) / b.width * n)); };
  const m = $('#a-mil', el); if (m) m.onclick = () => { const id = an[k - 1].b; mira(k - 1); const l = E.vista.legals().find((x) => x.id === id); if (l) { E.pistaM = [l.de, l.a]; marques(); } };
}

// ---------- Problemes ----------
const NOMG = { m1: N_('Mat en 1'), m2: N_('Mat en 2'), m3: N_('Mat en 3') }, PR = llegeix('prob', { fets: {}, dia: '', ratxa: 0 });
const grupsProb = () => (AJ.joc === 'escacs' ? ['m1', 'm2', 'm3'] : [AJ.variant]).filter((g) => PROBLEMES[g]?.length);
const fetsDe = (g) => PROBLEMES[g].filter((_, i) => PR.fets[g + '-' + i]).length;
const nomGrup = (g) => (NOMG[g] ? T_(NOMG[g]) : T_('Combinacions') + ' · ' + T_(NOMV[g]));
const diaNum = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
/** Problema del dia: el mateix per a tothom i sense connexió (surt de la data). */
function probDia() { const g = AJ.joc === 'escacs' ? (diaNum() % 3 === 2 && PROBLEMES.m3.length ? 'm3' : 'm2') : AJ.variant; return [g, (diaNum() * 37) % PROBLEMES[g].length]; }
function menuProb() {
  const gs = grupsProb(); if (!gs.length) return; const avui = String(diaNum()), fet = PR['dia_' + AJ.joc] === avui, ratxa = +PR.dia >= diaNum() - 1 ? PR.ratxa : 0;
  dialeg(`<h2>${T_('Problemes')} · ${nomJoc(AJ.joc, AJ.variant)}</h2><div class="llista"><button class="dia ${fet ? 'fet' : ''}" data-g="dia">${IC.puzle}<span><b>${T_('Problema del dia')}</b><small>${fet ? T_('Resolt. Demà n\'hi haurà un altre.') : T_('Un de nou cada dia.')}${ratxa ? ' ' + T_('Dies seguits: {n}', { n: ratxa }) : ''}</small></span></button>
    ${gs.map((g) => `<button data-g="${g}">${mini(AJ.joc, AJ.joc === 'dames' ? 2 : { m1: 4, m2: 5, m3: 2 }[g])}<span><b>${nomGrup(g)}</b><small>${T_('{n} resolts de {t}', { n: fetsDe(g), t: PROBLEMES[g].length })}</small><progress max="${PROBLEMES[g].length}" value="${fetsDe(g)}"></progress></span></button>`).join('')}</div><p class="suau petit">${AJ.joc === 'dames' ? T_('Troba la jugada que obliga el rival a matar i et fa guanyar dues peces o més.') : T_('Troba la jugada que força l\'escac i mat, respongui el que respongui el rival.')}</p><div class="fila-b"><button class="boto" data-tanca>${T_('Tanca')}</button></div>`, (d, t) => {
    d.addEventListener('click', (e) => { const b = e.target.closest('[data-g]'); if (!b) return; t(true); const g = b.dataset.g; if (g === 'dia') { const [q, i] = probDia(); obreProb(q, i, true); } else { const i = PROBLEMES[g].findIndex((_, k) => !PR.fets[g + '-' + k]); obreProb(g, Math.max(0, i)); } });
  });
}
function obreProb(grup, num, dia) {
  const [ini, sol] = PROBLEMES[grup][num].split(';'), joc = grup[0] === 'm' ? 'escacs' : 'dames', p = new Partida(joc, joc === 'dames' ? grup : '', [], ini);
  const e = { mode: 'prob', grup, num, dia, sol: sol.split(','), falten: joc === 'escacs' ? +grup[1] : 0, joc, jo: p.torn, p, r: new Rellotge(0, 0, p.torn), res: null, gir: p.torn };
  if (E && taula && E.mode === 'prob' && E.p.n === p.n && E.joc === joc) { e.anima = false; taula.acaba(); E = e; E.sel = -1; E.mira = null; E.vista = null; taula.gira(e.gir); refresca(); } else obre(e);
}
/** La jugada que toca (per a la pista i la solució). */
function solucio() {
  const l = E.p.legals(); if (E.p.joc === 'dames') return l.find((x) => x.id === E.sol[E.p.ids.length]);
  return E.p.ids.length ? l.find((x) => forca(E.p.pos, x.m, E.falten)) : l.find((x) => x.id === E.sol[0]);
}
function encerta(id) {
  const l = E.p.legals().find((x) => x.id === id), ok = E.p.joc === 'dames' ? id === E.sol[E.p.ids.length] : E.p.ids.length ? forca(E.p.pos, l.m, E.falten) : id === E.sol[0];
  if (!ok) { E.falla = true; E.dit = T_('No és aquesta. Torna-ho a provar.'); sona('perd'); deixaAnar(); pintaJugadors(); }
  return ok;
}
function segueixProb() {
  const e = E, n = E.p.ids.length; E.dit = '';
  if (E.p.torn !== E.jo) {   // acaba de jugar qui resol
    if (E.p.joc === 'dames' ? n >= E.sol.length : !--E.falten || !E.p.legals().length) { fiProb(); return; }
    const id = E.p.joc === 'dames' ? E.sol[n] : E.p.pos.id(defensa(E.p.pos, E.falten)); refresca();
    setTimeout(() => { if (E === e && E.p.ids.length === n) fesJugada(id); }, 350);
  } else { refresca(); if (E.auto) mostraSol(); }
}
function mostraSol() { const e = E, n = E.p.ids.length; accions(); setTimeout(() => { if (E !== e || E.fet || E.p.ids.length !== n || E.anima) return; const s = solucio(); if (s) fesJugada(s.id); }, n ? 500 : 50); }
function fiProb() {
  E.fet = true; if (!E.auto) {
    PR.fets[E.grup + '-' + E.num] = 1; sona('guanya');
    if (E.dia) { const a = diaNum(); PR['dia_' + E.joc] = String(a); if (+PR.dia !== a) { PR.ratxa = +PR.dia === a - 1 ? PR.ratxa + 1 : 1; PR.dia = String(a); } }
    desa('prob', PR);
  } else sona('taules');
  refresca();
}
function tiresProb() {
  const o = E.p.joc === 'dames' ? T_('Guanya dues peces o més') : nomGrup(E.grup), c = (E.p.joc === 'dames' ? 1 : 6) * E.jo;
  $('#p-titol').innerHTML = `<b>${E.dia ? T_('Problema del dia') : nomGrup(E.grup)}</b><small>${E.num + 1} / ${PROBLEMES[E.grup].length}</small>`;
  $('#j-dalt').className = 'jugador'; $('#j-dalt').innerHTML = `${mini(E.p.joc, c, 'qui')}<div class="j-nom"><b>${E.jo > 0 ? T_('Juguen les blanques') : T_('Juguen les negres')}</b><span class="suau petit">${o}</span></div>${PR.fets[E.grup + '-' + E.num] ? `<span class="ok">✓ ${T_('Resolt')}</span>` : ''}`;
  const seg = E.num < PROBLEMES[E.grup].length - 1; $('#j-baix').className = 'jugador' + (E.fet ? ' torn' : '');
  $('#j-baix').innerHTML = `<div class="j-nom estat"><b>${E.fet ? (E.auto ? T_('Aquesta era la solució') : T_('Molt bé, resolt!')) : esc(E.dit || (E.p.ids.length ? T_('Bé! Continua.') : T_('Troba la millor jugada')))}</b></div>${E.fet && seg && !E.dia ? `<button class="boto primari" id="p-seg">${T_('Següent')}</button>` : ''}`;
  const b = $('#p-seg'); if (b) b.onclick = () => obreProb(E.grup, E.num + 1);
}

// ---------- Ajustos ----------
function ajustos() {
  const si = (k, t, s) => `<label class="inter"><span>${t}${s ? `<small>${s}</small>` : ''}</span><input type="checkbox" data-k="${k}" ${AJ[k] ? 'checked' : ''}></label>`;
  dialeg(`<h2>${T_('Ajustos')}</h2><h3>${T_('Tauler')}</h3>${tria('vista', [['3d', '3D', T_('Realista')], ['2d', '2D', T_('Des de dalt')]], AJ.vista)}${tria('tema', Object.entries(TEMES).map(([k, t]) => [k, `<span class="mostra" style="background:linear-gradient(135deg,${t.clar[0]} 50%,${t.fosc[0]} 50%)"></span>`, T_(t.nom)]), AJ.tema)}
    <h3>${T_('Peces')}</h3>${tria('peces', Object.entries(PECES).map(([k, t]) => [k, `<span class="mostra rodo" style="background:linear-gradient(90deg,${t.b} 50%,${t.n} 50%)"></span>`, T_(t.nom)]), AJ.peces)}
    ${si('ajuda', T_('Mostra on pot anar la peça'))}${si('coord', T_('Lletres i números al tauler'))}${si('cara', T_('Dos jugadors: cara a cara'), T_('El nom i el rellotge del de davant surten girats.'))}${si('gira', T_('Dos jugadors: gira el tauler a cada torn'))}${si('so', T_('Sons'))}${si('vibra', T_('Vibració'))}
    <h3>${T_('Idioma')}</h3>${tria('idioma', [['', T_('Automàtic')], ['ca', 'Català'], ['es', 'Español'], ['fr', 'Français'], ['en', 'English']], AJ.idioma)}
    ${window.XActualitza?.natiu ? `<button class="boto ample" id="a-act">${T_('Busca actualitzacions')}</button>` : ''}<p class="suau petit centre">Xoriguer Escacs i Dames ${VERSIO}<br>${T_('Sense anuncis ni comptes. En línia, només s\'envien les jugades i el nom que hi posis.')}<br>three.js (MIT)</p>
    <div class="fila-b"><button class="boto primari" data-tanca>${T_('Fet')}</button></div>`, (d) => {
    const refes = () => { desaAj(); posaDegradats(); if (E) { creaTaula(); } else inici(); };
    lliga(d, (k, v) => { AJ[k] = v; if (k === 'idioma') { desaAj(); idioma(); if (E) pintaTot(); else inici(); ajustos(); return; } if (taula && (k === 'tema' || k === 'peces')) { desaAj(); posaDegradats(); taula.estil(AJ.tema, AJ.peces); refresca(); } else refes(); });
    d.addEventListener('change', (e) => { const k = e.target.dataset?.k; if (!k) return; AJ[k] = e.target.checked; if (k === 'coord') refes(); else { desaAj(); if (E) refresca(); } });
    const a = $('#a-act', d); if (a) a.onclick = () => window.XActualitza.comprova(true, diu);
  });
}
$('#b-ajustos').onclick = ajustos;
function idioma() { document.documentElement.lang = I.posa(AJ.idioma); }
function pantalla(on) { if (NATIU) { try { PL.XoriguerPantalla.encesa({ on }).catch(() => {}); } catch { /* APK sense el connector */ } } }

/** Botó enrere d'Android: tanca el diàleg, surt de la partida o de l'app. */
function enrere() { if (tancaD) { if (tancaD.lliure || $('#fons-d [data-tanca]')) tancaD(); return true; } if (E) { surt(); return true; } return false; }
if (NATIU) PL.App.addListener('backButton', () => { if (!enrere()) PL.App.exitApp(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') enrere(); else if (E && !tancaD && e.key === 'ArrowLeft') mira((E.mira ?? E.p.ids.length) - 1); else if (E && !tancaD && E.mira !== null && e.key === 'ArrowRight') mira(E.mira + 1); });

desaAj(); idioma(); posaDegradats(); inici();
window.XActualitza?.inicia({ app: 'escacs', versio: VERSIO });
if (!NATIU && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
if (location.hostname === 'localhost' && !NATIU) window.PROVES = { get E() { return E; }, get taula() { return taula; }, AJ };
