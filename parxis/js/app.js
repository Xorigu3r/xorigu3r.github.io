/* Xoriguer Parxís · pantalla, flux de la partida, mode online i opcions. El motor és a motor.js (Parxis). */
'use strict';
const P = window.Parxis;
const APP_VERSION = '1.0.2', APP_DATE = '2026-11-29';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const quiet = e => console.warn(e);
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* res */ } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* res */ } }
};
const COLN = ['Groc', 'Blau', 'Vermell', 'Verd'];
const CV = c => `var(--c${c | 0})`;
const AI_NAMES = ['Montse', 'Jordi', 'Pere', 'Núria', 'Laia', 'Pau', 'Marta', 'Joan'];

/* ---------- opcions ---------- */
const OPTS = {
  idioma: 'auto', vel: 1, so: true, vib: true, auto: true, xat: true, tauler: 'clar', nums: false
};
const opt = k => store.get('par_opt_' + k, OPTS[k]);
const setOpt = (k, v) => store.set('par_opt_' + k, v);

/* ---------- espera (amb cancel·lació i pausa) ---------- */
let TOKEN = 0, PAUSED = false; const resumeQ = [];
function sleep(ms, raw) {
  const tk = TOKEN, d = raw ? ms : ms * (ONLINE && ONLINE.vel ? ONLINE.vel : opt('vel'));
  return new Promise((res, rej) => setTimeout(() => {
    if (tk !== TOKEN) return rej('abort');
    if (PAUSED) resumeQ.push(() => tk === TOKEN ? res() : rej('abort')); else res();
  }, d));
}
function pauseGame() { if (!ONLINE) PAUSED = true; }
function resumeGame() { PAUSED = false; while (resumeQ.length) resumeQ.shift()(); }

/* ---------- so (WebAudio, sense fitxers) ---------- */
let AC = null;
function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
function tone(f, t0, dur, type = 'sine', vol = .15, f2) {
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + t0;
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .05);
}
function noise(t0, dur, vol = .2, fq = 2500) {
  const a = ac(); if (!a) return;
  const n = a.sampleRate * dur | 0, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  f.type = 'bandpass'; f.frequency.value = fq; f.Q.value = 1.2; g.gain.value = vol;
  s.buffer = b; s.connect(f).connect(g).connect(a.destination); s.start(a.currentTime + t0);
}
function snd(k) {
  if (!opt('so')) return;
  try {
    if (k === 'dice') { for (let i = 0; i < 6; i++) noise(i * .055 + Math.random() * .02, .05, .35, 1800 + Math.random() * 1500); }
    else if (k === 'step') tone(520 + Math.random() * 60, 0, .05, 'triangle', .06);
    else if (k === 'cap') { tone(300, 0, .12, 'square', .08, 120); tone(660, .12, .16, 'triangle', .12); tone(880, .24, .22, 'triangle', .12); }
    else if (k === 'meta') { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .09, .25, 'triangle', .11)); }
    else if (k === 'home') tone(400, 0, .35, 'sawtooth', .06, 110);
    else if (k === 'turn') { tone(880, 0, .12, 'sine', .1); tone(1320, .1, .15, 'sine', .08); }
    else if (k === 'win') { [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i * .13, .3, 'triangle', .12)); }
    else if (k === 'six') tone(990, 0, .12, 'sine', .09);
    else if (k === 'no') tone(220, 0, .25, 'sine', .08, 160);
  } catch (e) { /* res */ }
}
const vib = ms => { if (opt('vib') && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* res */ } };

/* ---------- geometria del tauler (unitats: 22×22) ---------- */
function rotPt(x, y, k) { let dx = x - 11, dy = y - 11; for (let i = 0; i < k; i++) [dx, dy] = [dy, -dx]; return [11 + dx, 11 + dy]; }
function rotRect(r, k) { const [ax, ay] = rotPt(r.x, r.y, k), [bx, by] = rotPt(r.x + r.w, r.y + r.h, k); return { x: Math.min(ax, bx), y: Math.min(ay, by), w: Math.abs(bx - ax), h: Math.abs(by - ay) }; }
function ringCell(s) {
  const o = (s - 60 + 68) % 68, k = Math.floor(o / 17), i = o - 17 * k;
  const r = i < 8 ? { x: 8, y: 14 + i, w: 2, h: 1 } : i === 8 ? { x: 10, y: 21, w: 2, h: 1 } : { x: 12, y: 21 - (i - 9), w: 2, h: 1 };
  return rotRect(r, k);
}
const pasCell = (c, j) => rotRect({ x: 10, y: 21 - j, w: 2, h: 1 }, c);
const HOME_SPOT = [[16.6, 16.6], [19.4, 16.6], [16.6, 19.4], [19.4, 19.4]];
const META_SPOT = [[9.5, 13.45], [10.5, 13.45], [11.5, 13.45], [12.5, 13.45]];
function cellOf(c, d) { return d >= 0 && d <= P.LAST ? ringCell(P.ringSq(c, d)) : d > P.LAST && d < P.META ? pasCell(c, d - P.LAST) : null; }
function posFor(c, i, d, slot, n) {
  if (d < 0) return rotPt(...HOME_SPOT[i], c);
  if (d >= P.META) return rotPt(...META_SPOT[i], c);
  const r = cellOf(c, d), cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  if (n < 2) return [cx, cy];
  const off = slot ? .5 : -.5;
  return r.w > r.h ? [cx + off, cy] : [cx, cy + off];
}
const svgNS = 'http://www.w3.org/2000/svg';
function el(tag, at, parent) { const e = document.createElementNS(svgNS, tag); for (const k in at) e.setAttribute(k, at[k]); if (parent) parent.appendChild(e); return e; }

const HEX = { c: ['#F2C21B', '#2F7DE1', '#E0393E', '#2FA84F'], d: ['#8a6a00', '#174a8f', '#86181c', '#16632c'], l: ['#FFE58A', '#9CC4FF', '#FFA3A5', '#9BE3AE'] };
const THEMES = {   // marc, fons del tauler, casella, línia, detalls (estrelles, números), segurs
  clar:     { fr: ['#D9C7A6', '#B89F78'], bg: '#F3EAD8', cell: ['#FFFDF8', '#F4EDE0'], line: '#C9BBA2', mark: '#A3937A', safe: '#EDE3D1' },
  fusta:    { fr: ['#9A6A3C', '#6E4523'], bg: '#E2C69A', cell: ['#FBEFD9', '#EFDDBC'], line: '#B8976A', mark: '#8D6A40', safe: '#E8D3AE' },
  pissarra: { fr: ['#4A5D7C', '#2C3A52'], bg: '#31405A', cell: ['#43567A', '#3A4B6B'], line: '#5A6E92', mark: '#A9BAD6', safe: '#4C6088' }
};
function star(cx, cy, R, r) { const p = []; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r : R; p.push((cx + q * Math.cos(a)).toFixed(3) + ',' + (cy + q * Math.sin(a)).toFixed(3)); } return p.join(' '); }
function drawBoard() {
  const sv = $('#board'); sv.innerHTML = '';
  const T = THEMES[opt('tauler')] || THEMES.clar;
  // degradats i ombra
  const df = el('defs', {}, sv);
  const stops = (e, list) => list.forEach(([o, c, op]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op ?? 1 }, e));
  const lg = (id, list) => stops(el('linearGradient', { id, x1: 0, y1: 0, x2: 1, y2: 1 }, df), list);
  const rg = (id, list) => stops(el('radialGradient', { id, cx: .5, cy: .5, r: .5 }, df), list);
  lg('gFr', [[0, T.fr[0]], [1, T.fr[1]]]);
  stops(el('linearGradient', { id: 'gCell', x1: 0, y1: 0, x2: 0, y2: 1 }, df), [[0, T.cell[0]], [1, T.cell[1]]]);
  for (let c = 0; c < 4; c++) {
    lg('gH' + c, [[0, HEX.l[c]], [.45, HEX.c[c]], [1, HEX.d[c]]]);
    rg('gN' + c, [[0, '#FFFFFF'], [.7, '#FFFDF8'], [1, HEX.l[c]]]);
    rg('gP' + c, [[0, HEX.l[c]], [.55, HEX.c[c]], [1, HEX.d[c]]]);
  }
  rg('gT', [[0, '#FFFFFF', .55], [1, '#FFFFFF', 0]]);
  rg('gSh', [[0, '#000', .38], [.7, '#000', .18], [1, '#000', 0]]);
  rg('gC', [[0, '#FFFFFF'], [.75, '#FFF8EA'], [1, '#F1E2C4']]);
  const sh = el('filter', { id: 'fSh', x: '-30%', y: '-30%', width: '160%', height: '160%' }, df);
  el('feDropShadow', { dx: 0, dy: .1, stdDeviation: .14, 'flood-color': '#000', 'flood-opacity': .35 }, sh);
  // marc i fons
  el('rect', { x: -.5, y: -.5, width: 23, height: 23, rx: 1, fill: 'url(#gFr)' }, sv);
  el('rect', { x: -.22, y: -.22, width: 22.44, height: 22.44, rx: .8, fill: T.bg, stroke: 'rgba(0,0,0,.18)', 'stroke-width': .06 }, sv);
  const g = el('g', { id: 'rot' }, sv);
  const absent = c => G && G.S && !G.S.cols.includes(c);
  // cases (corrals)
  for (let c = 0; c < 4; c++) {
    const hg = el('g', { opacity: absent(c) ? .3 : 1 }, g);
    const h = rotRect({ x: 14.25, y: 14.25, w: 7.5, h: 7.5 }, c);
    el('rect', { x: h.x, y: h.y, width: h.w, height: h.h, rx: .9, fill: 'url(#gH' + c + ')', filter: 'url(#fSh)' }, hg);
    el('rect', { x: h.x + .18, y: h.y + .18, width: h.w - .36, height: h.h - .36, rx: .75, fill: 'none', stroke: '#FFFFFF', 'stroke-opacity': .35, 'stroke-width': .07 }, hg);
    const [cx, cy] = rotPt(18, 18, c);
    el('circle', { cx, cy, r: 3.05, fill: 'url(#gN' + c + ')', stroke: HEX.d[c], 'stroke-opacity': .45, 'stroke-width': .1 }, hg);
    el('circle', { cx, cy, r: 2.72, fill: 'none', stroke: HEX.c[c], 'stroke-opacity': .4, 'stroke-width': .05, 'stroke-dasharray': '.18 .14' }, hg);
    HOME_SPOT.forEach(p => {
      const [x, y] = rotPt(...p, c);
      el('circle', { cx: x, cy: y, r: .66, fill: HEX.c[c], 'fill-opacity': .16, stroke: HEX.c[c], 'stroke-opacity': .55, 'stroke-width': .07 }, hg);
      el('circle', { cx: x, cy: y, r: .5, fill: 'none', stroke: HEX.d[c], 'stroke-opacity': .18, 'stroke-width': .1 }, hg);
    });
  }
  // volta: sortides del color de cada jugador, segurs amb estrella
  const exitOf = s => [0, 1, 2, 3].find(c => P.EXIT(c) === s);
  for (let s = 1; s <= 68; s++) {
    const r = ringCell(s), mx = r.x + r.w / 2, my = r.y + r.h / 2, ex = exitOf(s);
    const fill = ex !== undefined ? HEX.c[ex] : P.SAFE.has(s) ? T.safe : 'url(#gCell)';
    el('rect', { x: r.x, y: r.y, width: r.w, height: r.h, fill, stroke: T.line, 'stroke-width': .05 }, g);
    if (ex !== undefined) {
      el('rect', { x: r.x + .06, y: r.y + .06, width: r.w - .12, height: r.h - .12, fill: 'url(#gT)', opacity: .6 }, g);
      el('polygon', { points: star(mx, my, .36, .16), fill: '#FFFFFF', stroke: HEX.d[ex], 'stroke-width': .04, opacity: .95 }, g);
    } else if (P.SAFE.has(s)) el('polygon', { points: star(mx, my, .34, .15), fill: 'none', stroke: T.mark, 'stroke-width': .06, 'stroke-linejoin': 'round' }, g);
    if (opt('nums')) {
      const hz = r.w > r.h;
      el('text', { x: mx + (hz ? .66 : 0), y: my + .11 + (hz ? 0 : .66), 'font-size': .28, 'text-anchor': 'middle', fill: ex !== undefined ? '#FFFFFF' : T.mark, 'font-family': 'system-ui', 'font-weight': 600 }, g).textContent = s;
    }
  }
  // passadissos: el color s'intensifica cap a la meta, amb fletxes
  for (let c = 0; c < 4; c++) for (let j = 1; j <= 7; j++) {
    const r = pasCell(c, j);
    el('rect', { x: r.x, y: r.y, width: r.w, height: r.h, fill: T.cell[0], stroke: 'none' }, g);
    el('rect', { x: r.x, y: r.y, width: r.w, height: r.h, fill: HEX.c[c], 'fill-opacity': .2 + .085 * j, stroke: T.line, 'stroke-width': .05 }, g);
    if (j === 1 || j === 4 || j === 7) {
      const y = 21 - j + .5, pts = [[10.62, y + .2], [11, y - .18], [11.38, y + .2]].map(q => rotPt(...q, c).join(',')).join(' ');
      el('polyline', { points: pts, fill: 'none', stroke: '#FFFFFF', 'stroke-opacity': .85, 'stroke-width': .09, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
    }
  }
  // centre (meta)
  for (let c = 0; c < 4; c++) {
    const pts = [[8, 14], [14, 14], [11, 11]].map(p => rotPt(...p, c).join(',')).join(' ');
    el('polygon', { points: pts, fill: 'url(#gH' + c + ')', stroke: T.line, 'stroke-width': .05 }, g);
    const ip = [[9.2, 13.6], [12.8, 13.6], [11, 11.8]].map(p => rotPt(...p, c).join(',')).join(' ');
    el('polygon', { points: ip, fill: 'none', stroke: '#FFFFFF', 'stroke-opacity': .35, 'stroke-width': .05 }, g);
  }
  el('circle', { cx: 11, cy: 11, r: 1.3, fill: 'url(#gC)', stroke: '#C9A86A', 'stroke-width': .1, filter: 'url(#fSh)' }, g);
  el('circle', { cx: 11, cy: 11, r: 1.12, fill: 'none', stroke: '#C9A86A', 'stroke-opacity': .5, 'stroke-width': .04 }, g);
  el('image', { href: 'img/falco.png', x: 10, y: 10, width: 2, height: 2 }, g);
  el('g', { id: 'ghosts' }, g);
  el('g', { id: 'pcs' }, g);
  PCEL = [[], [], [], []];
  setView();
}
let PCEL = [[], [], [], []], POS = [[], [], [], []];
let VIEW = 0;
function setView() {
  const r = $('#rot'); if (r) r.setAttribute('transform', `rotate(${90 * VIEW} 11 11)`);
  renderLabels();
}
function pieceEl(c, i) {
  if (PCEL[c][i]) return PCEL[c][i];
  const g = el('g', { class: 'pc', 'data-c': c, 'data-i': i }, $('#pcs'));
  el('circle', { class: 'ring', r: .6, fill: 'none', stroke: 'none' }, g);
  el('circle', { r: .58, cy: .07, fill: 'url(#gSh)' }, g);
  el('circle', { r: .44, fill: 'url(#gP' + c + ')', stroke: HEX.d[c], 'stroke-width': .07 }, g);
  el('circle', { r: .3, fill: 'none', stroke: HEX.d[c], 'stroke-opacity': .45, 'stroke-width': .05 }, g);
  el('circle', { r: .16, fill: HEX.l[c], stroke: '#FFFFFF', 'stroke-opacity': .75, 'stroke-width': .04 }, g);
  g.addEventListener('click', () => onPieceClick(c, i));
  g.addEventListener('mouseenter', () => showGhost(c, i));
  g.addEventListener('mouseleave', () => showGhost(-1));
  return PCEL[c][i] = g;
}
const place = (c, i, x, y) => { POS[c][i] = [x, y]; pieceEl(c, i).setAttribute('transform', `translate(${x.toFixed(3)} ${y.toFixed(3)})`); };
function layout(S) {   // posicions de totes les fitxes (dues a la mateixa casella: una al costat de l'altra)
  const groups = {}, out = [[], [], [], []];
  for (const c of S.cols) S.p[c].forEach((d, i) => {
    if (d < 0 || d >= P.META) { out[c][i] = posFor(c, i, d); return; }
    const key = d <= P.LAST ? 'r' + P.ringSq(c, d) : 'p' + c + '_' + d;
    (groups[key] = groups[key] || []).push([c, i]);
  });
  for (const k in groups) {
    const gp = groups[k].sort((x, y) => S.a[x[0]][x[1]] - S.a[y[0]][y[1]]);
    gp.forEach(([c, i], n) => { out[c][i] = posFor(c, i, S.p[c][i], n, gp.length); });
  }
  return out;
}
let REPLAY = false;   // el convidat repeteix esdeveniments: no repintar amb l'estat final fins al final
function renderPieces(force) {
  const S = G.S; if (!S || (REPLAY && !force)) return;
  for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) {
    const has = S.cols.includes(c) && i < S.p[c].length;
    if (!has) { if (PCEL[c][i]) { PCEL[c][i].remove(); PCEL[c][i] = null; } continue; }
  }
  const L = layout(S);
  for (const c of S.cols) S.p[c].forEach((d, i) => place(c, i, ...L[c][i]));
  // les fitxes que es mouen, a sobre
  markMovable();
}
// animació d'una fitxa pas a pas
async function animMove(c, i, from, to) {
  const steps = [];
  if (from < 0) steps.push(0); else for (let d = from + 1; d <= to; d++) steps.push(d);
  const n = steps.length, per = Math.max(28, Math.min(120, (n > 12 ? 900 : 110 * n) / n)) * (ONLINE && ONLINE.vel ? ONLINE.vel : opt('vel'));
  const e = pieceEl(c, i); e.parentNode.appendChild(e);
  for (let k = 0; k < n; k++) {
    const d = steps[k], [x0, y0] = POS[c][i] || posFor(c, i, from), [x1, y1] = d >= P.META ? posFor(c, i, d) : posFor(c, i, d, 0, 1);
    await tween(per, t => { const h = Math.sin(t * Math.PI) * .35; place(c, i, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - h); });
    if (n <= 12 || k % 3 === 0) snd('step');
  }
}
// (amb la pàgina amagada el navegador no fa requestAnimationFrame: se salta l'animació perquè la partida no s'aturi)
function tween(ms, f) { if (document.hidden) { f(1); return Promise.resolve(); } return new Promise(res => { const t0 = performance.now(); const fr = now => { if (document.hidden) { f(1); return res(); } const t = Math.min(1, (now - t0) / ms); f(t); if (t < 1) requestAnimationFrame(fr); else res(); }; requestAnimationFrame(fr); }); }
async function animHome(c, i) {
  const [x0, y0] = POS[c][i] || [11, 11], [x1, y1] = posFor(c, i, -1);
  await tween(420, t => { const e = 1 - Math.pow(1 - t, 3); place(c, i, x0 + (x1 - x0) * e, y0 + (y1 - y0) * e - Math.sin(t * Math.PI) * 1.2); });
}

/* ---------- estat de la partida ---------- */
// G.kind[c]: 'hum' (persona) | 'ai' ; G.ctrl[c] (qui decideix, només a l'amfitrió): 'me' (aquest aparell) | 'ai' | 'net'
let G = { S: null, names: ['', '', '', ''], kind: ['ai', 'ai', 'ai', 'ai'], ctrl: ['ai', 'ai', 'ai', 'ai'], lvl: [1, 1, 1, 1], evs: [], k: 0, req: null, active: false, me: -1 };
let ONLINE = null;
const nm = c => (G.names[c] || t(COLN[c]));
const isAI = c => G.kind[c] === 'ai';
const myColors = () => G.S ? G.S.cols.filter(c => ONLINE ? c === ONLINE.seat : G.ctrl[c] === 'me') : [];

/* ---------- panell lateral ---------- */
function statusText(o) {
  if (!o) return '';
  if (typeof o === 'string') return t(o);
  return t(o.k, ...(o.a || []).map(x => typeof x === 'object' && x && 'c' in x ? nm(x.c) : x));
}
let STATUS = null;
function setStatus(o) { STATUS = o; $('#status').textContent = statusText(o); }
function renderSide() {
  const S = G.S; if (!S) return;
  const c = S.turn;
  $('#turnBox .dot').style.background = CV(c);
  $('#turnBox .nm').textContent = nm(c) + (isAI(c) ? ' 🤖' : '');
  $('#players').innerHTML = S.cols.map(q => {
    const home = S.p[q].filter(d => d < 0).length, meta = S.p[q].filter(d => d >= P.META).length;
    const off = ONLINE && ONLINE.pl && G.kind[q] === 'hum' && ONLINE.pl[q] && ONLINE.pl[q].on === false;
    return `<div class="pl ${q === c ? 'on' : ''} ${P.done(S, q) ? 'fin' : ''} ${off ? 'off' : ''}"><span class="dot" style="background:${CV(q)}"></span><span class="n">${esc(nm(q))}${isAI(q) ? ' 🤖' : ''}${off ? ' ⚠' : ''}</span><span class="m">🏠${home} · 🏁${meta}</span></div>`;
  }).join('');
  renderLabels();
}
function renderLabels() {
  const w = $('#boardWrap'); if (!w) return;
  w.querySelectorAll('.lab').forEach(x => x.remove());
  const S = G.S; if (!S) return;
  for (const c of S.cols) {
    const v = (c - VIEW + 4) % 4, d = document.createElement('div');
    d.className = `lab v${v} ${c === S.turn && !S.over ? 'act' : ''}`; d.dataset.c = c;
    d.innerHTML = `<span>${esc(nm(c))}${isAI(c) ? ' 🤖' : ''}</span>`;
    w.appendChild(d);
  }
}
const PIPS = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[26, 26], [50, 50], [74, 74]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]], 6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]] };
function dieHtml(v, cls = '', j = -1) { return `<div class="die ${cls}" data-j="${j}">${(PIPS[v] || []).map(([x, y]) => `<i style="left:${x}%;top:${y}%"></i>`).join('')}</div>`; }
let SELJ = 0;
function renderTray() {
  const S = G.S, tr = $('#tray'); if (!S) { tr.innerHTML = ''; return; }
  if (!S.dice.length) { tr.innerHTML = [...Array(S.R.daus)].map(() => dieHtml(0, 'used')).join(''); return; }
  // daus tirats: els que encara s'han de fer servir es veuen sencers
  const pend = S.pend.slice(); let h = '';
  const used = new Set();
  S.dice.forEach(v => {
    const val7 = (v === 6 && pend.some(x => !x.b && x.v === 7)) ? 7 : v;
    const j = pend.findIndex((x, k) => !x.b && x.v === val7 && !used.has(k));
    if (j >= 0) used.add(j);
    h += dieHtml(v, (j < 0 ? 'used ' : '') + (val7 === 7 ? 'seven ' : '') + (j >= 0 && j === SELJ ? 'sel' : ''), j);
  });
  pend.forEach((x, j) => { if (x.b) h = `<div class="die bonus ${j === SELJ ? 'sel' : ''}" data-j="${j}">+${+x.v || 0}</div>` + h; });
  tr.innerHTML = h;
  tr.querySelectorAll('.die').forEach(d => d.onclick = () => {
    if (LOCAL && LOCAL.type === 'roll') return LOCAL.done(1);
    const j = +d.dataset.j; if (j >= 0 && LOCAL && LOCAL.type === 'move') { SELJ = j; renderTray(); markMovable(); }
  });
}
async function rollAnim(vals) {
  const tr = $('#tray'); snd('dice');
  const n = vals.length;
  const fr = opt('vel') < .2 || document.hidden ? 1 : 6;
  for (let k = 0; k < fr; k++) { tr.innerHTML = [...Array(n)].map(() => dieHtml(1 + Math.random() * 6 | 0, 'rolling')).join(''); await sleep(70, true); }
  tr.innerHTML = vals.map(v => dieHtml(v)).join('');
}

/* ---------- bafarades i avisos ---------- */
function bubble(c, text, cls = '', ms = 2200) {
  const w = $('#boardWrap'); const v = (c - VIEW + 4) % 4;
  const b = document.createElement('div'); b.className = 'bub ' + cls; b.textContent = text;
  const pos = [{ right: '6%', bottom: '17%' }, { right: '6%', top: '17%' }, { left: '6%', top: '17%' }, { left: '6%', bottom: '17%' }][v];
  Object.assign(b.style, pos); w.appendChild(b);
  setTimeout(() => b.remove(), ms);
}
let toastT = 0;
function toast(s, ms = 3200) { const e = $('#toast'); e.textContent = s; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms); }

/* ---------- decisions locals (aquest aparell) ---------- */
let LOCAL = null;   // {type:'roll'|'move', c, moves, done(v)}
function localDecide(c, type, moves) {
  return new Promise(res => {
    const finish = v => { if (!LOCAL) return; LOCAL = null; stopTimer(); $('#bRoll').disabled = true; $('#bRoll').classList.remove('pulse'); showGhost(-1); markMovable(); res(v); };
    LOCAL = { type, c, moves, done: finish };
    if (type === 'roll') {
      const b = $('#bRoll'); b.disabled = false; b.classList.add('pulse');
      b.textContent = myColors().length > 1 || (!ONLINE && G.S.cols.filter(q => G.ctrl[q] === 'me').length > 1) ? t('Tira, {0}', nm(c)) : t('Tira el dau');
      setStatus(!ONLINE && G.S.cols.filter(q => G.ctrl[q] === 'me').length > 1 ? { k: '{0}, tira el dau.', a: [{ c }] } : { k: 'Et toca: tira el dau.' });
    } else {
      SELJ = moves[0].j[0];
      setStatus({ k: G.S.pend.length > 1 ? 'Tria quina fitxa mous (toca un dau per canviar el número).' : 'Tria quina fitxa mous.' });
      renderTray(); markMovable();
    }
    if (type === 'roll' && !ONLINE && G.S.cols.filter(q => G.ctrl[q] === 'me').length > 1) $('#turnBox .nm').textContent = nm(c);
  });
}
function movesFor(c, i) {
  if (!LOCAL || LOCAL.type !== 'move') return [];
  return LOCAL.moves.map((m, k) => [m, k]).filter(([m]) => m.c === c && m.i === i);
}
function bestFor(c, i) {
  const ms = movesFor(c, i); if (!ms.length) return null;
  return ms.find(([m]) => m.j[0] === SELJ) || (ms.length === 1 || ms.every(([m]) => m.to === ms[0][0].to) ? ms[0] : null);
}
function markMovable() {
  for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) { const e = PCEL[c][i]; if (e) e.classList.remove('mov', 'hint'); }
  if (!LOCAL || LOCAL.type !== 'move') return;
  const sel = LOCAL.moves.filter(m => m.j.includes(SELJ));
  const list = sel.length ? sel : LOCAL.moves;
  list.forEach(m => pieceEl(m.c, m.i).classList.add('mov'));
  if (HINT && LOCAL.moves.includes(HINT)) pieceEl(HINT.c, HINT.i).classList.add('hint');
}
function onPieceClick(c, i) {
  if (!LOCAL || LOCAL.type !== 'move') return;
  const b = bestFor(c, i);
  if (!b) { const ms = movesFor(c, i); if (ms.length) { toast(t('Aquesta fitxa pot moure amb un altre número: toca el dau que vulguis.')); } return; }
  LOCAL.done(b[1]);
}
function showGhost(c, i) {
  const g = $('#ghosts'); if (!g) return; g.innerHTML = '';
  if (c < 0 || !LOCAL || LOCAL.type !== 'move') return;
  const b = bestFor(c, i); if (!b) return;
  const [x, y] = b[0].to >= P.META ? posFor(c, i, P.META) : posFor(c, i, b[0].to, 0, 1);
  el('circle', { class: 'ghost', cx: x, cy: y, r: .45 }, g);
}
// temps límit online
let timerT = 0;
function startTimer(ms) { const b = $('#timer'); b.classList.add('on'); const i = b.firstChild; i.style.transition = 'none'; i.style.width = '100%'; void i.offsetWidth; i.style.transition = `width ${ms}ms linear`; i.style.width = '0%'; clearTimeout(timerT); timerT = setTimeout(stopTimer, ms); }
function stopTimer() { clearTimeout(timerT); $('#timer').classList.remove('on'); }
$('#bRoll').onclick = () => { if (LOCAL && LOCAL.type === 'roll') LOCAL.done(1); };
document.addEventListener('keydown', e => {
  if ($('#modal').classList.contains('on') || !$('#start').classList.contains('off')) return;
  if ((e.key === ' ' || e.key === 'Enter') && LOCAL && LOCAL.type === 'roll') { e.preventDefault(); LOCAL.done(1); }
  if (/^[1-4]$/.test(e.key) && LOCAL && LOCAL.type === 'move') { const ms = LOCAL.moves.filter(m => m.j.includes(SELJ)); const m = ms.find(x => x.i === +e.key - 1); if (m) LOCAL.done(LOCAL.moves.indexOf(m)); }
});

/* ---------- pista ---------- */
let HINT = null;
$('#bHint').onclick = () => {
  if (!LOCAL || LOCAL.type !== 'move') { toast(t('La pista surt quan has de moure una fitxa.')); return; }
  const m = P.aiPick(G.S, LOCAL.moves, 2);
  HINT = m; SELJ = m.j[0]; renderTray(); markMovable();
  toast('💡 ' + t(P.hintWhy(G.S, m)));
};

/* ---------- decidir (només l'amfitrió o el solitari) ---------- */
const LIMIT = { roll: 20000, move: 30000 };
async function decide(c, type, moves) {
  HINT = null;
  const who = G.ctrl[c];
  if (who === 'me') {
    if (type === 'move' && moves.length === 1 && opt('auto')) { await sleep(350); return 0; }
    if (type === 'move' && opt('auto') && moves.every(m => m.c === moves[0].c && m.i === moves[0].i && m.to === moves[0].to)) { await sleep(350); return 0; }
    if (ONLINE) { startTimer(LIMIT[type]); const v = await Promise.race([localDecide(c, type, moves), new Promise(r => setTimeout(() => r(null), LIMIT[type]))]); if (v === null) { if (LOCAL) LOCAL.done(null); return aiDecide(c, type, moves); } return v; }
    return localDecide(c, type, moves);
  }
  if (who === 'net') return netDecide(c, type, moves);
  return aiDecide(c, type, moves);
}
async function aiDecide(c, type, moves) {
  if (type === 'roll') { await sleep(480); return 1; }
  await sleep(moves.length > 1 ? 420 : 260);
  const m = P.aiPick(G.S, moves, G.lvl[c] ?? 1);
  return moves.indexOf(m);
}

/* ---------- esdeveniments (els fa l'amfitrió; els convidats els repeteixen) ---------- */
async function ev(e) {
  e.k = ++G.k; G.evs.push(e); if (G.evs.length > 16) G.evs.shift();
  if (ONLINE && ONLINE.host) publish();
  await fx(e);
}
async function fx(e) {
  const S = G.S;
  switch (e.t) {
    case 'turn':
      SELJ = 0; renderSide(); renderTray();
      setStatus(isAI(e.c) ? { k: 'Torn de {0}.', a: [{ c: e.c }] } : myColors().includes(e.c) ? { k: 'Et toca!' } : { k: 'Torn de {0}.', a: [{ c: e.c }] });
      if (myColors().includes(e.c) && !isAI(e.c)) { snd('turn'); }
      break;
    case 'roll':
      await rollAnim(e.v);
      renderTray();
      if (e.v.length === 1 && e.v[0] === 6 || e.v.length === 2 && e.v[0] === e.v[1]) snd('six');
      setStatus({ k: e.v.length === 2 ? '{0} ha tret un {1} i un {2}.' : '{0} ha tret un {1}.', a: [{ c: e.c }, e.v[0], e.v[1]] });
      break;
    case 'tres':
      setStatus({ k: e.v && e.v.length === 2 ? 'Tres dobles seguits! L\'última fitxa que ha mogut {0} torna a casa.' : 'Tres sisos seguits! L\'última fitxa que ha mogut {0} torna a casa.', a: [{ c: e.c }] });
      bubble(e.c, e.v && e.v.length === 2 ? t('Tres dobles!') : t('Tres sisos!'), 'big', 2200);
      snd('home'); vib(200);
      if (e.pen) await animHome(e.pen.c, e.pen.i);
      renderPieces();
      await sleep(700);
      break;
    case 'move':
      showGhost(-1);
      await animMove(e.c, e.i, e.from, e.to);
      if (e.cap) {
        snd('cap'); vib([60, 40, 120]);
        bubble(e.by, t('Menjada!') + (S && S.R.b20 ? ' +' + S.R.b20 : ''), 'big', 1800);
        await animHome(e.cap.c, e.cap.i);
        aiReact('cap', e);
      }
      if (e.to >= P.META) { snd('meta'); bubble(e.by, t('A la meta!') + (S && S.R.b10 && e.win === undefined ? ' +' + S.R.b10 : ''), 'big', 1600); }
      renderPieces(); renderSide(); renderTray();
      if (e.cap) setStatus({ k: '{0} menja una fitxa de {1} i en compta {2}.', a: [{ c: e.by }, { c: e.cap.c }, S ? S.R.b20 : 20] });
      else if (e.to >= P.META) setStatus({ k: '{0} porta una fitxa a la meta.', a: [{ c: e.by }] });
      break;
    case 'nomove':
      setStatus({ k: '{0} no pot moure cap fitxa.', a: [{ c: e.c }] }); snd('no');
      await sleep(650);
      break;
    case 'end':
      renderPieces(); renderSide();
      break;
  }
}

/* ---------- flux de la partida (solitari o amfitrió) ---------- */
async function gameLoop() {
  const S = G.S;
  try {
    while (!S.over) {
      const c = S.turn;
      await ev({ t: 'turn', c });
      for (let guard = 0; guard < 60; guard++) {
        await decide(c, 'roll');
        const r = P.roll(S);
        await ev({ t: 'roll', c, v: r.vals });
        if (r.tres) { await ev({ t: 'tres', c, v: r.vals, pen: r.penalty }); break; }
        await sleep(250);
        while (S.pend.length && !S.over) {
          const ms = P.legal(S, c);
          if (!ms.length) { S.pend = []; await ev({ t: 'nomove', c }); break; }
          let k = await decide(c, 'move', ms);
          if (!(k >= 0 && k < ms.length)) k = ms.indexOf(P.aiPick(S, ms, 1));
          const e = P.apply(S, ms[k]);
          await ev(e);
          save();
        }
        if (S.over || !S.again) break;
        await sleep(200);
      }
      if (S.over) break;
      P.nextTurn(S);
      save();
    }
    await ev({ t: 'end', w: S.win });
    endGame();
  } catch (e) { if (e !== 'abort') { console.error(e); toast('Error: ' + (e && e.message || e)); } }
}
function abortGame() {
  TOKEN++; resumeGame();
  if (LOCAL) { const l = LOCAL; LOCAL = null; try { l.done(null); } catch (e) { /* res */ } }
  Object.values(WAIT).forEach(w => w(null));
  stopTimer();
}

/* ---------- desar i reprendre (solitari) ---------- */
function save() {
  if (ONLINE) { if (ONLINE.host) publish(); return; }
  if (!G.S || G.S.over) { store.del('par_save'); return; }
  store.set('par_save', { v: 1, S: G.S, names: G.names, kind: G.kind, ctrl: G.ctrl, lvl: G.lvl, me: G.me, view: VIEW, date: Date.now() });
}
function resumeSaved() {
  const d = store.get('par_save', null); if (!d || !d.S) return;
  abortGame();
  G = { S: d.S, names: d.names, kind: d.kind, ctrl: d.ctrl, lvl: d.lvl, evs: [], k: 0, req: null, active: true, me: d.me };
  G.S.pend = []; G.S.dice = []; G.S.again = false; G.S.sixes = 0;   // es reprèn a l'inici del torn
  VIEW = d.view || 0; enterGame();
  gameLoop();
}

/* ---------- començar ---------- */
function enterGame() {
  $('#start').classList.add('off');
  ['#bChat', '#bHint', '#bDice', '#bMenu'].forEach(s => $(s).classList.remove('off'));
  drawBoard(); renderPieces(); renderSide(); renderTray(); setStatus('');
  fitBoard(); keepAwake();
}
function startLocal(cfg) {
  abortGame();
  const cols = [0, 1, 2, 3].filter(c => cfg.seats[c].k !== 'none');
  const S = P.newGame(cols, cfg.rules);
  S.turn = cols[Math.floor(Math.random() * cols.length)];
  G = { S, names: ['', '', '', ''], kind: ['ai', 'ai', 'ai', 'ai'], ctrl: ['ai', 'ai', 'ai', 'ai'], lvl: [1, 1, 1, 1], evs: [], k: 0, req: null, active: true, me: -1 };
  const used = new Set(cfg.seats.map(s => s.name).filter(Boolean));
  const free = AI_NAMES.filter(n => !used.has(n));
  cols.forEach(c => {
    const s = cfg.seats[c];
    if (s.k === 'hum') { G.kind[c] = 'hum'; G.ctrl[c] = 'me'; G.names[c] = s.name || t(COLN[c]); if (G.me < 0) G.me = c; }
    else { G.kind[c] = 'ai'; G.ctrl[c] = 'ai'; G.lvl[c] = +s.k.slice(2); G.names[c] = free.shift() || t(COLN[c]); }
  });
  VIEW = G.me >= 0 ? G.me : 0;
  enterGame();
  save();
  gameLoop();
}
function endGame() {
  const S = G.S;
  store.del('par_save');
  addStats(S);
  const win = S.win, par = S.R.parelles;
  const winners = par ? S.cols.filter(c => c % 2 === win) : [win];
  const mine = myColors();
  const iWon = mine.some(c => winners.includes(c));
  snd(iWon || !mine.length ? 'win' : 'no');
  const rank = S.cols.slice().sort((a, b) => (winners.includes(b) - winners.includes(a)) || P.progress(S, b) - P.progress(S, a));
  const title = par ? t('Guanyen {0} i {1}!', nm(winners[0]), nm(winners[1])) : t('Guanya {0}!', nm(win));
  const btns = ONLINE
    ? (ONLINE.host ? `<button class="btn" data-v="exit">${t('Sortir de la sala')}</button><button class="btn" data-v="lobby">${t('Tornar a la sala')}</button><button class="btn pri" data-v="again">${t('Partida nova')}</button>` : `<button class="btn" data-v="exit">${t('Sortir de la sala')}</button>`)
    : `<button class="btn" data-v="menu">${t('Tornar al menú')}</button><button class="btn pri" data-v="again">${t('Partida nova')}</button>`;
  modal(`<div class="win"><div class="big">${iWon ? '🏆' : mine.length ? '🎲' : '🏁'}</div><h2>${esc(title)}</h2>
    <p class="mutd">${iWon ? t('Enhorabona!') : mine.length ? t('Una altra vegada serà!') : ''}</p></div>
    <div class="stat">${rank.map((c, k) => `<span><span class="dot" style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${CV(c)}"></span> ${k + 1}. ${esc(nm(c))}</span><span class="mutd">🏁 ${S.p[c].filter(d => d >= P.META).length} · 🍽️ ${+S.st[c].cap || 0}</span>`).join('')}</div>
    <div class="row">${btns}</div>`);
  $('#mbox').querySelectorAll('[data-v]').forEach(b => b.onclick = () => {
    const v = b.dataset.v; closeModal();
    if (v === 'menu') { G.active = false; startScreen(); }
    else if (v === 'again') { if (ONLINE) hostStart(); else startLocal(store.get('par_last', null) || defaultCfg()); }
    else if (v === 'lobby') backToLobby();
    else if (v === 'exit') leaveRoom();
  });
}

/* ---------- estadístiques (en aquest aparell) ---------- */
function addStats(S) {
  const mine = myColors(); if (!mine.length) return;
  const st = store.get('par_stats', { jug: 0, guany: 0, cap: 0, mort: 0, meta: 0, tir: [0, 0, 0, 0, 0, 0], sis3: 0 });
  const winners = S.R.parelles ? S.cols.filter(c => c % 2 === S.win) : [S.win];
  st.jug++; if (mine.some(c => winners.includes(c))) st.guany++;
  mine.forEach(c => { const x = S.st[c]; st.cap += x.cap; st.mort += x.mort; st.meta += x.meta; st.sis3 += x.sis3; x.tir.forEach((n, k) => st.tir[k] += n); });
  store.set('par_stats', st);
}
function barsHtml(tir) {
  const tot = tir.reduce((a, b) => a + b, 0) || 1, mx = Math.max(...tir.map(n => n / tot), 1 / 6) * 1.15;
  return `<div class="bars">${tir.map((n, k) => `<span>${dieMini(k + 1)}</span><span class="bar"><i style="width:${(n / tot / mx * 100).toFixed(1)}%"></i><b style="left:${(1 / 6 / mx * 100).toFixed(1)}%"></b></span><span class="mutd">${n} · ${(n / tot * 100).toFixed(0)}%</span>`).join('')}</div>`;
}
const dieMini = v => ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'][v - 1];
function statsScreen() {
  const st = store.get('par_stats', { jug: 0, guany: 0, cap: 0, mort: 0, meta: 0, tir: [0, 0, 0, 0, 0, 0], sis3: 0 });
  modal(`<h2>📊 ${t('Estadístiques')}</h2>
    <div class="stat"><span>${t('Partides jugades')}</span><b>${st.jug}</b><span>${t('Partides guanyades')}</span><b>${st.guany} ${st.jug ? '(' + Math.round(st.guany / st.jug * 100) + '%)' : ''}</b>
    <span>${t('Fitxes que has menjat')}</span><b>${st.cap}</b><span>${t('Fitxes que t\'han menjat')}</span><b>${st.mort}</b><span>${t('Fitxes a la meta')}</span><b>${st.meta}</b><span>${t('Tres sisos')}</span><b>${st.sis3}</b></div>
    <h3>🎲 ${t('Els teus daus (totes les partides)')}</h3>${barsHtml(st.tir)}
    <p class="mutd">${t('La ratlla blanca és el que toca de mitjana (1 de cada 6).')}</p>
    <div class="row"><button class="btn" id="stDel">${t('Esborrar')}</button><button class="btn pri" data-close>${t('Tancar')}</button></div>`);
  $('#stDel').onclick = () => { if (confirm(t('Vols esborrar les estadístiques?'))) { store.del('par_stats'); statsScreen(); } };
}
$('#bDice').onclick = () => {
  const S = G.S; if (!S) return;
  const all = [0, 0, 0, 0, 0, 0]; S.cols.forEach(c => S.st[c].tir.forEach((n, k) => all[k] += n));
  pauseGame();
  modal(`<h2>🎲 ${t('El dau és just?')}</h2>
    <p>${t('Sí. El dau fa servir el generador d\'atzar segur de l\'aparell (el mateix que es fa servir per a les contrasenyes). No hi ha anuncis, ni monedes, ni res que ajudi ningú: la IA i les persones tiren el mateix dau.')}</p>
    <h3>${t('Aquesta partida')}</h3>${barsHtml(all)}
    ${S.cols.map(c => `<p style="margin:10px 0 4px"><span class="dot" style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${CV(c)}"></span> <b>${esc(nm(c))}</b> <span class="mutd">· ${t('{0} tirades', S.st[c].tir.reduce((a, b) => a + (+b || 0), 0))} · ${t('{0} sisos', +S.st[c].tir[5] || 0)}</span></p>`).join('')}
    <p class="mutd">${t('Amb poques tirades és normal que surtin ratxes: com més tirades, més s\'acosta cada número al 17%.')}</p>
    <div class="row"><button class="btn pri" data-close>${t('Tancar')}</button></div>`, resumeGame);
};

/* ---------- finestres ---------- */
let onClose = null;
function modal(html, cb, wide) { const b = $('#mbox'); b.innerHTML = html; b.classList.toggle('wide', !!wide); b.scrollTop = 0; $('#modal').classList.add('on'); onClose = cb || null; }
function closeModal() { $('#modal').classList.remove('on'); const f = onClose; onClose = null; if (f) f(); }
window.closeModal = closeModal;
// botons «Tancar» de les finestres (data-close: sense JavaScript en línia, per la CSP)
$('#mbox').addEventListener('click', e => { if (e.target.closest('[data-close]')) closeModal(); });
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal' && !$('#mbox .win')) closeModal(); });
function showRules() { pauseGame(); modal(`<div class="rules">${rulesHtml()}</div><div class="row"><button class="btn pri" data-close>${t('Tancar')}</button></div>`, resumeGame, true); }
$('#bRules').onclick = showRules;

/* ---------- frases ràpides ---------- */
const FRASES = ['Bona partida!', 'Quina sort!', 'Ai, ai, ai...', 'Ara vaig per tu!', 'Per poc!', 'Vinga, va!', 'Ben jugat!', 'Quin dau més dolent...', 'Gràcies!', 'Ho sento!'];
const EMO = ['😀', '😂', '😮', '😎', '😡', '😭', '👏', '🔥', '🍀', '🎲'];
let lastChat = 0;
$('#bChat').onclick = () => {
  if (!G.S) return;
  modal(`<h2>💬 ${t('Frases ràpides')}</h2><div class="emo">${EMO.map((x, i) => `<button data-e="${i}">${x}</button>`).join('')}</div>
    <div class="chat">${FRASES.map((f, i) => `<button class="btn" data-i="${i}">${t(f)}</button>`).join('')}</div>
    <div class="row"><button class="btn" data-close>${t('Tancar')}</button></div>`);
  $('#mbox').querySelectorAll('[data-i]').forEach(b => b.onclick = () => { closeModal(); sendChat({ i: +b.dataset.i }); });
  $('#mbox').querySelectorAll('[data-e]').forEach(b => b.onclick = () => { closeModal(); sendChat({ e: +b.dataset.e }); });
};
function chatText(m) { return m.e !== undefined ? EMO[m.e] || '' : t(FRASES[m.i] || ''); }
function sendChat(m) {
  if (Date.now() - lastChat < 1500) return; lastChat = Date.now();
  const s = ONLINE ? ONLINE.seat : (G.me >= 0 ? G.me : G.S.turn);
  if (ONLINE) { ONLINE.net.push(`parxis/${ONLINE.code}/chat`, { s, i: m.i ?? -1, e: m.e ?? -1, ts: Date.now() }); return; }
  showChat(s, m);
  aiReply(s, m);
}
function showChat(s, m) { const x = chatText(m); if (x) bubble(s, x, 'xat', 2600); }
function sayAI(c, i) {
  if (!opt('xat') && !ONLINE) return;
  if (ONLINE) { if (ONLINE.host && ONLINE.xat !== false) ONLINE.net.push(`parxis/${ONLINE.code}/chat`, { s: c, i, e: -1, ts: Date.now() }); return; }
  showChat(c, { i });
}
const pickR = a => a[Math.random() * a.length | 0];
function aiReply(s, m) {
  if (!G.S) return;
  const ais = G.S.cols.filter(c => isAI(c) && c !== s); if (!ais.length || Math.random() < .35) return;
  const r = m.i === 0 ? 0 : m.i === 6 ? 8 : m.i === 9 ? 6 : m.i === 3 ? pickR([5, 1]) : pickR([0, 5, 6, 2]);
  setTimeout(() => sayAI(pickR(ais), r), 900 + Math.random() * 800);
}
function aiReact(kind, e) {
  if (ONLINE && !ONLINE.host) return;
  if (kind === 'cap' && Math.random() < .55) {
    if (isAI(e.cap.c) && Math.random() < .6) setTimeout(() => sayAI(e.cap.c, pickR([2, 7, 3])), 700);
    else if (isAI(e.by)) setTimeout(() => sayAI(e.by, pickR([9, 1])), 700);
  }
}

/* ---------- regles ---------- */
function rulesHtml() { return (RULES[LANG] || RULES.ca); }

/* ---------- opcions ---------- */
const OPT_TABS = ['Joc', 'Aspecte', 'Quant a'];
function optionsScreen(tab = 0) {
  pauseGame();
  const seg = (k, vals) => `<div class="seg" data-k="${k}">${vals.map(([v, l]) => `<button data-v='${JSON.stringify(v)}' class="${JSON.stringify(opt(k)) === JSON.stringify(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  const chk = (k, l) => `<label class="chk"><input type="checkbox" data-c="${k}" ${opt(k) ? 'checked' : ''}> ${l}</label>`;
  let body = '';
  if (tab === 0) body = `
    <div class="opt"><label>${t('Velocitat')}</label>${seg('vel', [[1.6, t('Lenta')], [1, t('Normal')], [.55, t('Ràpida')], [.3, t('Molt ràpida')]])}</div>
    ${chk('auto', t('Mou sola la fitxa quan només hi ha una jugada'))}
    ${chk('so', t('So'))}${chk('vib', t('Vibració'))}${chk('xat', t('Comentaris de la IA'))}`;
  else if (tab === 1) body = `
    <div class="opt"><label>${t('Idioma')}</label>${seg('idioma', [['auto', t('Automàtic')], ['ca', 'Català'], ['es', 'Español'], ['fr', 'Français'], ['en', 'English']])}</div>
    <div class="opt"><label>${t('Tauler')}</label>${seg('tauler', [['clar', t('Clàssic')], ['fusta', t('Fusta')], ['pissarra', t('Pissarra')]])}</div>
    ${chk('nums', t('Números a les caselles'))}`;
  else body = aboutHtml();
  modal(`<h2>⚙️ ${t('Opcions')}</h2><div class="tabs">${OPT_TABS.map((x, i) => `<button class="${i === tab ? 'on' : ''}" data-tab="${i}">${t(x)}</button>`).join('')}</div>${body}
    <div class="row"><button class="btn pri" data-close>${t('Tancar')}</button></div>`, resumeGame);
  const b = $('#mbox');
  b.querySelectorAll('[data-tab]').forEach(x => x.onclick = () => { onClose = null; optionsScreen(+x.dataset.tab); });
  b.querySelectorAll('.seg[data-k] button').forEach(x => x.onclick = () => {
    const k = x.parentNode.dataset.k; setOpt(k, JSON.parse(x.dataset.v));
    if (k === 'idioma') { setLang(); }
    if (k === 'tauler') { drawBoard(); renderPieces(); }
    onClose = null; optionsScreen(tab);
  });
  b.querySelectorAll('[data-c]').forEach(x => x.onchange = () => { setOpt(x.dataset.c, x.checked); if (x.dataset.c === 'nums') { drawBoard(); renderPieces(); } });
  const up = $('#bUpd'); if (up) up.onclick = async () => {
    if (window.XActualitza && await window.XActualitza.comprova(true)) return;
    if (window.xoriguerEscriptori && window.xoriguerEscriptori.busca) { window.xoriguerEscriptori.busca(LANG); return; }
    toast(t('A la versió web sempre tens la darrera versió.'));
  };
}
function aboutHtml() {
  return `<div style="text-align:center"><img src="img/logo.png" alt="" style="width:min(60vw,220px);border-radius:16px"></div>
  <p style="text-align:center"><b>Parxís · Xoriguer</b><br><span class="mutd">${t('Versió')} ${APP_VERSION} · ${APP_DATE}</span></p>
  <p>${t('Parxís de sempre per jugar sol contra la IA, amb amics al mateix aparell o online amb un codi de sala.')}</p>
  <p class="mutd">${t('Sense anuncis, sense monedes i sense compres. El dau és just per a tothom.')}</p>
  <p class="mutd">${t('Creat per Xoriguer amb IA.')}</p>
  <div class="row" style="justify-content:center"><button class="btn" id="bUpd">${t('Busca actualitzacions')}</button></div>`;
}
$('#bOpt').onclick = () => optionsScreen(0);

/* ---------- menú durant la partida ---------- */
$('#bMenu').onclick = () => {
  pauseGame();
  const on = !!ONLINE;
  modal(`<h2>☰ ${t('Menú')}</h2><div class="menu">
    ${on ? '' : `<button class="btn" data-v="new"><span class="ic">🔄</span>${t('Partida nova')}</button>`}
    <button class="btn" data-v="menu"><span class="ic">🏠</span>${on ? t('Sortir de la sala') : t('Tornar al menú (la partida queda desada)')}</button>
    <button class="btn" data-v="stats"><span class="ic">📊</span>${t('Estadístiques')}</button>
    </div><div class="row"><button class="btn pri" data-close>${t('Continuar')}</button></div>`, resumeGame);
  $('#mbox').querySelectorAll('[data-v]').forEach(b => b.onclick = () => {
    const v = b.dataset.v;
    if (v === 'stats') { onClose = null; statsScreen(); onClose = resumeGame; return; }
    onClose = null; closeModal();
    if (v === 'new') { if (confirm(t('Vols començar una partida nova? Aquesta es perdrà.'))) { store.del('par_save'); abortGame(); setupScreen(); } else resumeGame(); }
    if (v === 'menu') { if (on) { if (confirm(t('Vols sortir de la sala?'))) leaveRoom(); } else { save(); abortGame(); G.active = false; startScreen(); } }
  });
};
$('#hHome').onclick = () => { if (!G.active) startScreen(); };

/* ---------- pantalles ---------- */
function hideGameButtons() { ['#bChat', '#bHint', '#bDice', '#bMenu'].forEach(s => $(s).classList.add('off')); }
function startScreen() {
  hideGameButtons();
  const st = $('#start'); st.classList.remove('off');
  const sv = store.get('par_save', null);
  st.innerHTML = `<img class="logo" src="img/logo.png" alt="Parxís · Xoriguer">
  <div class="menu">
    ${sv ? `<button class="btn pri big" id="mCont"><span class="ic">▶️</span><span>${t('Continuar la partida')}<small>${new Date(sv.date).toLocaleString(LANG)}</small></span></button>` : ''}
    <button class="btn ${sv ? '' : 'pri'} big" id="mSolo"><span class="ic">🎲</span><span>${t('Jugar')}<small>${t('Contra la IA o amb amics al mateix aparell')}</small></span></button>
    <button class="btn big" id="mOnline"><span class="ic">🌐</span><span>${t('Partida online')}<small>${t('Amb amics, cadascú al seu mòbil o PC')}</small></span></button>
    <button class="btn" id="mStats"><span class="ic">📊</span>${t('Estadístiques')}</button>
    <button class="btn" id="mRules"><span class="ic">📖</span>${t('Regles')}</button>
    <button class="btn" id="mOpt"><span class="ic">⚙️</span>${t('Opcions')}</button>
  </div>
  <div class="seg" style="width:min(100%,360px)">${['ca', 'es', 'fr', 'en'].map(l => `<button data-l="${l}" class="${LANG === l ? 'on' : ''}">${{ ca: 'Català', es: 'Español', fr: 'Français', en: 'English' }[l]}</button>`).join('')}</div>
  <p class="mutd" style="text-align:center">${t('Sense anuncis, sense monedes i amb un dau just.')}<br>v${APP_VERSION}</p>`;
  if (sv) $('#mCont').onclick = resumeSaved;
  $('#mSolo').onclick = setupScreen;
  $('#mOnline').onclick = () => onlineScreen();
  $('#mStats').onclick = statsScreen;
  $('#mRules').onclick = showRules;
  $('#mOpt').onclick = () => optionsScreen(0);
  st.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { setOpt('idioma', b.dataset.l); setLang(); startScreen(); });
}
function defaultCfg() {
  return { seats: [{ k: 'hum', name: store.get('par_name', '') }, { k: 'ai1' }, { k: 'ai1' }, { k: 'ai1' }], rules: {} };
}
// regles: es fan servir a la pantalla de solitari i a la sala online
function rulesForm(R, prefix = 'r') {
  const seg = (k, vals) => `<div class="seg" data-rk="${k}">${vals.map(([v, l]) => `<button data-v='${JSON.stringify(v)}' class="${JSON.stringify(R[k]) === JSON.stringify(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  const chk = (k, l) => `<label class="chk"><input type="checkbox" data-rc="${k}" ${R[k] ? 'checked' : ''}> ${l}</label>`;
  return `<div class="opt"><label>${t('Mode')}</label>${seg('parelles', [[false, t('Individual')], [true, t('Per parelles')]])}</div>
    <div class="opt"><label>${t('Daus')}</label>${seg('daus', [[1, t('1 dau')], [2, t('2 daus')]])}</div>
    <div class="opt"><label>${t('Fitxes per jugador')}</label>${seg('fitxes', [[4, '4'], [3, '3'], [2, t('2 (ràpida)')]])}</div>
    ${chk('fora', t('Comença amb una fitxa fora de casa (més ràpid)'))}
    <details><summary>${t('Més regles')}</summary>
      ${chk('set7', t('Amb totes les fitxes fora, el 6 compta 7'))}
      ${chk('tres6', t('Tres sisos seguits: l\'última fitxa torna a casa'))}
      ${chk('barrera', t('Amb un 6 s\'ha d\'obrir la barrera'))}
      <div class="opt"><label>${t('Quan menges, comptes')}</label>${seg('b20', [[20, '20'], [10, '10'], [0, t('Res')]])}</div>
      <div class="opt"><label>${t('Quan arribes a la meta, comptes')}</label>${seg('b10', [[10, '10'], [0, t('Res')]])}</div>
      ${chk('menjaCompany', t('Per parelles: es pot menjar el company'))}
    </details>`;
}
function bindRules(root, R, onChange) {
  root.querySelectorAll('[data-rk] button').forEach(b => b.onclick = () => { R[b.parentNode.dataset.rk] = JSON.parse(b.dataset.v); b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); onChange && onChange(); });
  root.querySelectorAll('[data-rc]').forEach(x => x.onchange = () => { R[x.dataset.rc] = x.checked; onChange && onChange(); });
}
function setupScreen() {
  hideGameButtons();
  const cfg = store.get('par_last', null) || defaultCfg();
  const R = Object.assign({}, P.DEF, cfg.rules);
  const st = $('#start'); st.classList.remove('off');
  const kinds = [['hum', t('Persona')], ['ai0', t('IA fàcil')], ['ai1', t('IA normal')], ['ai2', t('IA difícil')], ['none', t('Ningú')]];
  st.innerHTML = `<div class="box">
    <h2>🎲 ${t('Partida nova')}</h2>
    <p class="mutd">${t('Tria qui juga amb cada color. Diverses persones poden jugar al mateix aparell passant-se\'l.')}</p>
    <div class="seats">${[0, 1, 2, 3].map(c => `<div class="seat" data-c="${c}"><div class="hd"><span class="dot" style="background:${CV(c)}"></span>${t(COLN[c])}</div>
      <select data-c="${c}">${kinds.map(([v, l]) => `<option value="${v}" ${cfg.seats[c].k === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <input data-n="${c}" maxlength="14" placeholder="${t('Nom')}" value="${esc(cfg.seats[c].name || '')}"></div>`).join('')}</div>
    <div id="rulesF">${rulesForm(R)}</div>
    <p class="err" id="suErr"></p>
    <div class="row"><button class="btn" id="suBack">${t('Tornar')}</button><button class="btn pri big" id="suGo">${t('Començar')}</button></div>
  </div>`;
  const upd = () => {
    st.querySelectorAll('.seat').forEach(s => {
      const c = +s.dataset.c, k = s.querySelector('select').value;
      s.classList.toggle('none', k === 'none'); s.querySelector('input').style.display = k === 'hum' ? '' : 'none';
    });
  };
  st.querySelectorAll('select').forEach(s => s.onchange = upd); upd();
  bindRules(st, R);
  $('#suBack').onclick = startScreen;
  $('#suGo').onclick = () => {
    const seats = [0, 1, 2, 3].map(c => ({ k: st.querySelector(`select[data-c="${c}"]`).value, name: st.querySelector(`input[data-n="${c}"]`).value.trim() }));
    const n = seats.filter(s => s.k !== 'none').length;
    if (n < 2) { $('#suErr').textContent = t('Hi ha d\'haver com a mínim dos jugadors.'); return; }
    if (R.parelles && n < 4) { $('#suErr').textContent = t('Per parelles cal jugar amb els quatre colors.'); return; }
    const first = seats.find(s => s.k === 'hum'); if (first && first.name) store.set('par_name', first.name);
    const c2 = { seats, rules: R }; store.set('par_last', c2);
    startLocal(c2);
  };
}

/* ---------- ajustar la mida del tauler ---------- */
function fitBoard() {
  const gm = $('#game'), w = gm.clientWidth - 20, h = gm.clientHeight - 20;
  const portrait = innerWidth / innerHeight <= 1;
  let s;
  if (portrait) { const side = $('#side').offsetHeight || 190; s = Math.min(w, h - side - 10); }
  else s = Math.min(h, w - 300);
  s = Math.max(240, Math.floor(s));
  const b = $('#boardWrap'); b.style.width = s + 'px'; b.style.height = s + 'px';
}
addEventListener('resize', fitBoard);
let wakeLock = null;
async function keepAwake() { try { if ('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } } catch (e) { /* res */ } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && G.active) keepAwake(); });

/* ===================================================================================
   Online (Firebase Realtime Database) — el mateix model que el Dòmino i la Botifarra:
   parxis/CODI = {state:'lobby'|'playing', host:uid, created, cfg:'regles JSON', players:{color:{uid,name,on}},
                  g:'estat JSON', ans:{color:{rid,v}}, chat:{...}}
   L'amfitrió porta la partida i publica l'estat sencer a g a cada canvi; els convidats el pinten
   i repeteixen els esdeveniments (evs). Seients buits o persones desconnectades: juga la IA.
   =================================================================================== */
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error(t('No s\'ha pogut carregar el servidor. Tens connexió a Internet?'))); document.head.appendChild(s); }); }
function fbNet(db) {
  const r = p => db.ref(p);
  return {
    get: p => r(p).get().then(s => s.val()),
    set: (p, v) => r(p).set(v),
    update: (p, v) => r(p).update(v),
    remove: p => r(p).remove(),
    push: (p, v) => { const k = r(p).push(); k.set(v).catch(quiet); return k.key; },
    onAdded: (p, cb) => {
      let q = null, dead = false; const f = s => cb(s.key, s.val());
      r(p).orderByKey().limitToLast(1).get().then(s => { if (dead) return; let k = null; s.forEach(c => { k = c.key; }); q = k ? r(p).orderByKey().startAfter(k) : r(p).orderByKey(); q.on('child_added', f); });
      return () => { dead = true; if (q) q.off('child_added', f); };
    },
    on: (p, cb) => { const f = s => cb(s.val()); r(p).on('value', f); return () => r(p).off('value', f); },
    tx: (p, fn) => r(p).transaction(fn).then(x => x.committed),
    onDisc: (p, v) => r(p).onDisconnect().set(v),
    cancelDisc: p => r(p).onDisconnect().cancel(),
    conn: cb => { const q = db.ref('.info/connected'), f = s => cb(!!s.val()); q.on('value', f); return () => q.off('value', f); }
  };
}
function localNet() {   // per provar amb pestanyes del mateix navegador (?prova)
  const K = 'par_localdb', ch = new BroadcastChannel('par_localdb');
  const load = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } };
  const parts = p => p.split('/').filter(Boolean);
  const getIn = (d, p) => parts(p).reduce((o, k) => o == null ? undefined : o[k], d);
  const setIn = (d, p, v) => { const ks = parts(p); let o = d; ks.slice(0, -1).forEach(k => { if (typeof o[k] !== 'object' || o[k] === null) o[k] = {}; o = o[k]; }); const l = ks[ks.length - 1]; if (v === null || v === undefined) delete o[l]; else o[l] = v; };
  const clone = v => v === undefined ? null : JSON.parse(JSON.stringify(v));
  const L = new Set(), notify = () => L.forEach(l => l());
  ch.onmessage = notify;
  // el missatge pot arribar abans que el localStorage de l'altra pestanya estigui al dia: l'esdeveniment storage arriba després
  addEventListener('storage', e => { if (e.key === K) notify(); });
  const write = f => { const d = load(); f(d); localStorage.setItem(K, JSON.stringify(d)); ch.postMessage(1); setTimeout(notify, 0); };
  const discs = new Map(); let seq = 0;
  addEventListener('pagehide', () => discs.forEach((v, p) => write(d => setIn(d, p, v))));
  return {
    get: async p => clone(getIn(load(), p)),
    set: async (p, v) => write(d => setIn(d, p, clone(v))),
    update: async (p, o) => write(d => Object.entries(o).forEach(([k, v]) => setIn(d, p + '/' + k, clone(v)))),
    remove: async p => write(d => setIn(d, p, null)),
    push: (p, v) => { const k = Date.now().toString(36).padStart(9, '0') + (seq++).toString(36).padStart(5, '0'); write(d => setIn(d, p + '/' + k, clone(v))); return k; },
    onAdded: (p, cb) => {
      const ks0 = Object.keys(getIn(load(), p) || {}).sort(); let lastK = ks0.length ? ks0[ks0.length - 1] : null;
      const l = () => { const o = getIn(load(), p) || {}; Object.keys(o).sort().filter(k => lastK === null || k > lastK).forEach(k => { lastK = k; cb(k, clone(o[k])); }); };
      L.add(l); return () => L.delete(l);
    },
    on: (p, cb) => { let last; const l = () => { const v = JSON.stringify(getIn(load(), p) ?? null); if (v !== last) { last = v; cb(JSON.parse(v)); } }; L.add(l); setTimeout(l, 0); return () => L.delete(l); },
    tx: async (p, fn) => { let ok = false; write(d => { const v = fn(clone(getIn(d, p))); if (v !== undefined) { setIn(d, p, v); ok = true; } }); return ok; },
    onDisc: (p, v) => { discs.set(p, v); },
    cancelDisc: p => { discs.delete(p); },
    conn: cb => { cb(true); return () => {}; }
  };
}
const TEST_MODE = /[?&]prova\b/.test(location.search);
let NET = null;
async function getNet() {
  if (NET) return NET;
  if (TEST_MODE) return NET = localNet();
  const url = store.get('par_dburl', '') || window.PARXIS_DB_URL || '';
  if (!url) throw new Error(t('Falta configurar el servidor (adreça de Firebase).'));
  if (!window.firebase) {
    await loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
    await loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js');
  }
  const app = firebase.apps.length ? firebase.app() : firebase.initializeApp({ databaseURL: url });
  return NET = fbNet(app.database());
}
const UID = (() => { const S = TEST_MODE ? sessionStorage : localStorage; let u = null; try { u = S.getItem('par_uid'); } catch (e) { /* res */ } if (!u) { u = Math.random().toString(36).slice(2, 12); try { S.setItem('par_uid', u); } catch (e) { /* res */ } } return u; })();
const normPL = v => { const a = [null, null, null, null]; if (v) Object.keys(v).forEach(k => { const x = v[k]; if (x && x.uid && +k >= 0 && +k < 4) a[+k] = x; }); return a; };
function randCode() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 4; i++) s += A[Math.random() * A.length | 0]; return s; }
const myName = () => store.get('par_name', '');

function onlineScreen(err = '') {
  hideGameButtons();
  const st = $('#start'); st.classList.remove('off');
  const inv = (new URLSearchParams(location.search).get('sala') || '').toUpperCase();
  st.innerHTML = `<img class="logo" src="img/logo.png" alt="" style="width:min(50vw,26vh,200px)">
  <div class="box" style="max-width:420px">
    <h2>🌐 ${t('Partida online')}</h2>
    <div class="opt"><label>${t('El teu nom')}</label><input id="onName" maxlength="14" value="${esc(myName())}" autocomplete="off"></div>
    <div class="row" style="justify-content:center"><button class="btn pri big" id="onCreate">${t('Crear sala')}</button></div>
    <h3>${t('Entrar a una sala')}</h3>
    <div class="opt"><label>${t('Codi de la sala')}</label><input id="onCode" maxlength="4" value="${esc(inv || store.get('par_room', ''))}" autocomplete="off" style="text-transform:uppercase;letter-spacing:6px;font-weight:800;font-size:22px;text-align:center"></div>
    <p class="err" id="onErr">${esc(err)}</p>
    <div class="row"><button class="btn" id="onBack">${t('Tornar')}</button><button class="btn pri" id="onJoin">${t('Entrar')}</button></div>
    <p class="mutd">${t('Qui crea la sala porta la partida: ha de tenir l\'app oberta fins al final. Si algú es desconnecta, la IA juga per ell fins que torna.')}</p>
    <details><summary>${t('Servidor')}</summary><p class="mutd">${t('Només si t\'ho demanen: adreça de la base de dades de Firebase.')}</p><input id="onDb" value="${esc(store.get('par_dburl', ''))}" placeholder="https://…firebasedatabase.app"></details>
  </div>`;
  const nameOk = () => { const n = $('#onName').value.trim(); if (!n) { $('#onErr').textContent = t('Escriu el teu nom.'); return null; } store.set('par_name', n); const db = $('#onDb').value.trim(); if (db !== store.get('par_dburl', '')) { store.set('par_dburl', db); NET = null; } return n; };
  const busy = async f => {
    $('#onErr').textContent = t('Connectant...');
    st.querySelectorAll('button').forEach(b => b.disabled = true);
    try { await f(); } catch (e) { console.error(e); onlineScreen(t('No s\'ha pogut connectar: {0}', e && e.message || e)); }
  };
  $('#onBack').onclick = startScreen;
  $('#onCreate').onclick = () => { const n = nameOk(); if (n) busy(() => createRoom(n)); };
  $('#onJoin').onclick = () => {
    const n = nameOk(); if (!n) return;
    const c = $('#onCode').value.trim().toUpperCase();
    if (!/^[A-Z2-9]{4}$/.test(c)) { $('#onErr').textContent = t('Escriu el codi de 4 lletres.'); return; }
    busy(() => joinRoom(n, c));
  };
}
async function claimSeat(net, code, s, name) {
  return net.tx(`parxis/${code}/players/${s}`, cur => (cur && cur.uid && cur.uid !== UID) ? undefined : { uid: UID, name, on: true });
}
async function createRoom(name) {
  const net = await getNet();
  let code = null;
  for (let k = 0; k < 8 && !code; k++) { const c = randCode(); const ex = await net.get(`parxis/${c}/state`); if (!ex) code = c; }
  if (!code) throw new Error('?');
  const R = Object.assign({}, P.DEF, (store.get('par_last', null) || {}).rules || {});
  await net.set(`parxis/${code}`, { state: 'lobby', host: UID, created: Date.now(), cfg: JSON.stringify({ R, empty: 'ai', lvl: 1 }), players: { 0: { uid: UID, name, on: true } } });
  return enterRoom(net, code, 0, name);
}
async function joinRoom(name, code) {
  const net = await getNet();
  const room = await net.get(`parxis/${code}`);
  if (!room || !room.state) throw new Error(t('No existeix cap sala amb aquest codi.'));
  const pl = normPL(room.players);
  let seat = pl.findIndex(p => p && p.uid === UID);
  if (seat < 0) {
    if (room.state === 'playing') {
      // a mitja partida: només es pot entrar al lloc d'una persona que s'ha desconnectat
      seat = pl.findIndex(p => p && p.on === false);
      if (seat < 0) throw new Error(t('La partida ja ha començat.'));
      const ok = await net.tx(`parxis/${code}/players/${seat}`, cur => (cur && cur.on === false) ? { uid: UID, name, on: true } : undefined);
      if (!ok) throw new Error(t('La partida ja ha començat.'));
    } else {
      for (const s of [2, 1, 3, 0]) { if (!pl[s] && await claimSeat(net, code, s, name)) { seat = s; break; } }
      if (seat < 0) throw new Error(t('La sala és plena.'));
    }
  } else await net.update(`parxis/${code}/players/${seat}`, { on: true, name });
  return enterRoom(net, code, seat, name);
}
function enterRoom(net, code, seat, name) {
  abortGame();
  store.set('par_room', code);
  if (ONLINE) offRoom();
  ONLINE = { net, code, seat, name, host: false, state: 'lobby', pl: [null, null, null, null], cfg: null, unsub: [], seen: 0, vel: null, hostUid: null };
  const o = ONLINE;
  net.onDisc(`parxis/${code}/players/${seat}/on`, false);
  o.unsub.push(net.conn(c => { if (c && ONLINE === o) { net.update(`parxis/${code}/players/${o.seat}`, { on: true }).catch(quiet); net.onDisc(`parxis/${code}/players/${o.seat}/on`, false); } }));
  o.unsub.push(net.on(`parxis/${code}`, room => onRoom(o, room)));
  o.unsub.push(net.onAdded(`parxis/${code}/chat`, (k, m) => { if (ONLINE !== o || !m) return; if (Date.now() - (m.ts || 0) > 20000) return; showChat(m.s, m.e >= 0 ? { e: m.e } : { i: m.i }); }));
  keepAwake();
}
function offRoom() { if (!ONLINE) return; ONLINE.unsub.forEach(f => { try { f(); } catch (e) { /* res */ } }); }
function onRoom(o, room) {
  if (ONLINE !== o) return;
  if (!room || !room.state) { // la sala s'ha tancat
    offRoom(); ONLINE = null; abortGame(); G.active = false; closeModal(); onlineScreen(t('La sala s\'ha tancat.')); return;
  }
  o.host = room.host === UID; o.hostUid = room.host;
  o.pl = normPL(room.players);
  try { o.cfg = JSON.parse(room.cfg || '{}'); } catch (e) { o.cfg = {}; }
  const was = o.state; o.state = room.state;
  if (room.ans) o.ans = room.ans;
  Object.keys(WAIT).forEach(k => { const [c, rid] = k.split(':'); const a = room.ans && room.ans[c]; if (a && a.rid === rid) WAIT[k](a.v); });
  if (room.state === 'lobby') {
    if (was === 'playing' || G.active) { abortGame(); G.active = false; closeModal(); }
    renderLobby(o, room);
  } else if (room.state === 'playing') {
    if (o.host) {
      if (!G.active) resumeHost(o, room);   // l'amfitrió torna a entrar: continua la partida
      else { renderSide(); }
    } else if (room.g) onSnap(o, room.g);
  }
}
function renderLobby(o, room) {
  hideGameButtons();
  const st = $('#start'); st.classList.remove('off');
  const R = Object.assign({}, P.DEF, o.cfg.R || {});
  const link = location.origin.startsWith('http') && !/localhost|127\.0\.0\.1/.test(location.host) ? `${location.origin}${location.pathname}?sala=${o.code}` : '';
  st.innerHTML = `<div class="box">
    <h2>🌐 ${t('Sala')}</h2>
    <div class="code">${o.code}</div>
    <p class="mutd" style="text-align:center">${t('Passa aquest codi als teus amics perquè entrin a la sala.')}</p>
    <div class="row" style="justify-content:center"><button class="btn" id="lbShare">📤 ${t('Comparteix el codi')}</button></div>
    <h3>${t('Jugadors')}</h3>
    <div class="seats">${[0, 1, 2, 3].map(c => { const p = o.pl[c]; return `<div class="seat" data-c="${c}"><div class="hd"><span class="dot" style="background:${CV(c)}"></span>${t(COLN[c])}${p && p.uid === room.host ? ' 👑' : ''}</div>
      <div>${p ? esc(p.name) + (p.uid === UID ? ' (' + t('tu') + ')' : '') + (p.on === false ? ' ⚠' : '') : `<span class="mutd">${o.cfg.empty === 'none' ? t('Ningú') : t('IA')}</span>`}</div>
      ${!p ? `<button class="btn" data-sit="${c}" style="padding:6px">${t('Seure aquí')}</button>` : ''}</div>`; }).join('')}</div>
    ${o.host ? `<div class="opt"><label>${t('Seients buits')}</label><div class="seg" id="lbEmpty"><button data-v="ai" class="${o.cfg.empty !== 'none' ? 'on' : ''}">${t('Els juga la IA')}</button><button data-v="none" class="${o.cfg.empty === 'none' ? 'on' : ''}">${t('Ningú')}</button></div></div>
      <div class="opt"><label>${t('Nivell de la IA')}</label><div class="seg" id="lbLvl">${[[0, t('Fàcil')], [1, t('Normal')], [2, t('Difícil')]].map(([v, l]) => `<button data-v="${v}" class="${(o.cfg.lvl ?? 1) === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
      <div id="lbRules">${rulesForm(R)}</div>` : `<p class="mutd">${t('Qui ha creat la sala tria les regles i comença la partida.')}</p>${rulesSummary(R)}`}
    <p class="err" id="lbErr"></p>
    <div class="row"><button class="btn" id="lbExit">${t('Sortir')}</button>${o.host ? `<button class="btn pri big" id="lbGo">${t('Començar')}</button>` : ''}</div>
  </div>`;
  const saveCfg = () => o.net.update(`parxis/${o.code}`, { cfg: JSON.stringify(Object.assign({}, o.cfg, { R })) }).catch(quiet);
  if (o.host) {
    bindRules(st, R, saveCfg);
    st.querySelectorAll('#lbEmpty button').forEach(b => b.onclick = () => { o.cfg.empty = b.dataset.v; saveCfg(); });
    st.querySelectorAll('#lbLvl button').forEach(b => b.onclick = () => { o.cfg.lvl = +b.dataset.v; saveCfg(); });
    $('#lbGo').onclick = () => hostStart();
  }
  st.querySelectorAll('[data-sit]').forEach(b => b.onclick = async () => {
    const s = +b.dataset.sit;
    if (await claimSeat(o.net, o.code, s, o.name)) {
      o.net.cancelDisc(`parxis/${o.code}/players/${o.seat}/on`);
      await o.net.remove(`parxis/${o.code}/players/${o.seat}`);
      o.seat = s; o.net.onDisc(`parxis/${o.code}/players/${s}/on`, false);
    }
  });
  $('#lbExit').onclick = leaveRoom;
  $('#lbShare').onclick = async () => {
    const txt = t('Juguem al Parxís? Entra a la sala {0}', o.code) + (link ? ' ' + link : '');
    try { if (navigator.share) { await navigator.share({ text: txt }); return; } } catch (e) { return; }
    try { await navigator.clipboard.writeText(txt); toast(t('Copiat!')); } catch (e) { toast(txt, 6000); }
  };
}
function rulesSummary(R) {
  const it = [R.parelles ? t('Per parelles') : t('Individual'), R.daus === 2 ? t('2 daus') : t('1 dau'), t('{0} fitxes', +R.fitxes || 4)];
  if (R.fora) it.push(t('Comença amb una fitxa fora'));
  return `<p class="mutd">📋 ${it.join(' · ')}</p>`;
}
async function hostStart() {
  const o = ONLINE; if (!o || !o.host) return;
  const R = Object.assign({}, P.DEF, o.cfg.R || {});
  const cols = [0, 1, 2, 3].filter(c => o.pl[c] || o.cfg.empty !== 'none');
  if (cols.length < 2) { const e = $('#lbErr'); if (e) e.textContent = t('Hi ha d\'haver com a mínim dos jugadors.'); return; }
  if (R.parelles && cols.length < 4) R.parelles = false;
  abortGame(); closeModal();
  const S = P.newGame(cols, R);
  S.turn = cols[Math.floor(Math.random() * cols.length)];
  G = { S, names: ['', '', '', ''], kind: ['ai', 'ai', 'ai', 'ai'], ctrl: ['ai', 'ai', 'ai', 'ai'], lvl: [1, 1, 1, 1].map(() => o.cfg.lvl ?? 1), evs: [], k: 0, req: null, active: true, me: o.seat, seq: Date.now() };
  const free = AI_NAMES.filter(n => !o.pl.some(p => p && p.name === n));
  cols.forEach(c => { const p = o.pl[c]; if (p) { G.kind[c] = 'hum'; G.ctrl[c] = p.uid === UID ? 'me' : 'net'; G.names[c] = p.name; } else { G.names[c] = free.shift() || t(COLN[c]); } });
  o.vel = opt('vel');
  await o.net.update(`parxis/${o.code}`, { state: 'playing', ans: null, chat: null, g: pubJSON() });
  VIEW = o.seat; enterGame();
  gameLoop();
}
function pubJSON() { return JSON.stringify({ S: G.S, names: G.names, kind: G.kind, lvl: G.lvl, evs: G.evs, k: G.k, req: G.req, seq: G.seq, vel: ONLINE ? ONLINE.vel : 1 }); }
let pubT = 0;
function publish() { const o = ONLINE; if (!o || !o.host) return; o.net.set(`parxis/${o.code}/g`, pubJSON()).catch(quiet); }
function resumeHost(o, room) {
  let d = null; try { d = JSON.parse(room.g); } catch (e) { /* res */ }
  if (!d || !d.S || d.S.over) { o.net.update(`parxis/${o.code}`, { state: 'lobby' }).catch(quiet); return; }
  abortGame();
  G = { S: d.S, names: d.names, kind: d.kind, ctrl: [0, 1, 2, 3].map(c => d.kind[c] === 'hum' ? (o.pl[c] && o.pl[c].uid === UID ? 'me' : 'net') : 'ai'), lvl: d.lvl, evs: d.evs || [], k: d.k || 0, req: null, active: true, me: o.seat, seq: d.seq };
  G.S.pend = []; G.S.dice = []; G.S.again = false; G.S.sixes = 0;
  o.vel = d.vel || opt('vel');
  VIEW = o.seat; enterGame();
  gameLoop();
}
const WAIT = {};
async function netDecide(c, type, moves) {
  const o = ONLINE, rid = Math.random().toString(36).slice(2, 9);
  const p = o.pl[c];
  if (!p || p.on === false) return aiDecide(c, type, moves);
  G.req = { c, rid, type, moves: type === 'move' ? moves : null };
  publish();
  const v = await new Promise(res => {
    const key = c + ':' + rid;
    let tm = 0, iv = 0;
    const fin = x => { clearTimeout(tm); clearInterval(iv); delete WAIT[key]; res(x); };
    WAIT[key] = fin;
    tm = setTimeout(() => fin(null), LIMIT[type] + 4000);
    iv = setInterval(() => { const q = ONLINE && ONLINE.pl[c]; if (!q || q.on === false) fin(null); }, 1000);
  });
  G.req = null;
  if (v === null || v === undefined) return aiDecide(c, type, moves);
  if (type === 'roll') return 1;
  return (v >= 0 && v < moves.length) ? v : aiDecide(c, type, moves);
}
// convidat: rep l'estat de l'amfitrió
let SNAPQ = Promise.resolve(), LASTSNAP = null;
function onSnap(o, g) {
  let d; try { d = JSON.parse(g); } catch (e) { return; }
  LASTSNAP = d;
  SNAPQ = SNAPQ.then(() => applySnap(o, d)).catch(quiet);
}
async function applySnap(o, d) {
  if (ONLINE !== o || d !== LASTSNAP && LASTSNAP && LASTSNAP.k > d.k + 6) { /* n'hi ha de més nous: ja els farem */ }
  const fresh = !G.active || G.seq !== d.seq;
  o.vel = d.vel || 1;
  if (fresh) {
    abortGame();
    G = { S: d.S, names: d.names, kind: d.kind, ctrl: [0, 0, 0, 0], lvl: d.lvl, evs: [], k: d.k, req: null, active: true, me: o.seat, seq: d.seq };
    o.seen = d.k; VIEW = o.seat; enterGame();
  }
  const prevS = G.S;
  const news = (d.evs || []).filter(e => e.k > o.seen);
  G.names = d.names; G.kind = d.kind;
  if (news.length && news[0].k === o.seen + 1 && news.length <= 6) {
    REPLAY = true;
    try { for (const e of news) { o.seen = e.k; G.S = d.S; if (e.t === 'end') continue; try { await fx(e); } catch (x) { if (x !== 'abort') quiet(x); } } } finally { REPLAY = false; }
  } else if (news.length) o.seen = news[news.length - 1].k;
  G.S = d.S; G.req = d.req;
  renderPieces(); renderSide();
  if (!LOCAL) renderTray();
  if (news.some(e => e.t === 'end') || d.S.over) { if (!$('#modal').classList.contains('on')) endGame(); return; }
  // em toca decidir?
  const rq = d.req;
  if (rq && rq.c === o.seat && (!LOCAL || LOCAL.rid !== rq.rid) && !(o.answered === rq.rid)) {
    if (LOCAL) LOCAL.done(null);
    const moves = rq.moves;
    startTimer(LIMIT[rq.type]);
    localDecide(rq.c, rq.type, moves).then(v => {
      if (v === null || v === undefined) return;
      o.answered = rq.rid;
      o.net.set(`parxis/${o.code}/ans/${rq.c}`, { rid: rq.rid, v }).catch(quiet);
    });
    if (LOCAL) LOCAL.rid = rq.rid;
  } else if (LOCAL && (!rq || rq.c !== o.seat || LOCAL.rid !== rq.rid)) LOCAL.done(null);
}
async function backToLobby() { const o = ONLINE; if (!o || !o.host) return; abortGame(); G.active = false; await o.net.update(`parxis/${o.code}`, { state: 'lobby', g: null, ans: null }); }
async function leaveRoom() {
  const o = ONLINE; if (!o) { startScreen(); return; }
  abortGame(); G.active = false; closeModal();
  try {
    if (o.host) await o.net.remove(`parxis/${o.code}`);
    else { o.net.cancelDisc(`parxis/${o.code}/players/${o.seat}/on`); if (o.state === 'lobby') await o.net.remove(`parxis/${o.code}/players/${o.seat}`); else await o.net.update(`parxis/${o.code}/players/${o.seat}`, { on: false }); }
  } catch (e) { quiet(e); }
  offRoom(); ONLINE = null; store.del('par_room');
  startScreen();
}

/* ---------- inici ---------- */
function init() {
  setLang();
  drawBoard();
  if (window.XActualitza) try { window.XActualitza.inicia({ app: 'parxis', versio: APP_VERSION }); } catch (e) { /* res */ }
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !/localhost/.test(location.host) && !window.Capacitor) navigator.serviceWorker.register('sw.js').catch(quiet);
  const inv = new URLSearchParams(location.search).get('sala');
  if (inv) onlineScreen(); else startScreen();
  document.addEventListener('pointerdown', () => ac(), { once: true });
}
init();
