/* Decora · Xoriguer · interfície. Motor: js/motor.js (window.Decora). Textos: js/textos.js (t). 3D: js/vista3d.js */
'use strict';
const APP_VERSION = '1.3.2', APP_DATE = '2026-12-01';
const D = window.Decora;
const $ = (s, e) => (e || document).querySelector(s);
const $$ = (s, e) => Array.from((e || document).querySelectorAll(s));
const ls = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; /* sense espai o sense permís */ } }
};
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const WALLS = ['A', 'B', 'C', 'D'];
const NATIU = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

/* ---------------- projecte ---------------- */
function newProject() {
  return {
    id: Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36), name: '', step: 1, created: Date.now(),
    room: { w: 350, l: 300, h: 250, doors: [{ wall: 2, pos: 30, width: 80, open: 'in' }], wins: [{ wall: 0, pos: 115, width: 120, sill: 90 }], rads: [], obs: [], opens: [], aigua: [] },
    req: { type: 'dormitori', wishes: D.DES_DEF.dormitori.slice(), style: 'auto', budget: 1, propis: [], skip: {}, extra: {} },
    seed: 1, pins: {}, props: null, sel: 0
  };
}
let P = ls.get('dec_draft', null);
if (!P || !P.room || !P.req) P = newProject();
if (!P.room.opens) P.room.opens = [];
if (!P.room.aigua) P.room.aigua = [];
let VIEW = ls.get('dec_view', '2d'), TAB = 'why', EDIT = false, SEL = null, CHECK = null, NIT = false, WALK = false, WALK_T = 0, SUNH = Math.min(21, Math.max(8, new Date().getHours()));
const hhmm = h => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
// posa el sol del 3D a l'hora triada, segons cap on mira la paret A
function applySun() {
  const r = P.room; if (!window.Vista3D || r.nord == null || r.nord === '' || NIT) return;
  const s = X.sunPos(new Date(), SUNH), d = X.dirOf(s.az, +r.nord);
  Vista3D.sun(d[0], d[1], s.alt);
}
function saveDraft() { ls.set('dec_draft', P); }

/* ---------------- utilitats ---------------- */
function toast(m) { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2400); }
function dlg(html, onBind) { $('#dlgBox').classList.remove('wide'); $('#dlgBox').innerHTML = html; $('#dlg').classList.add('on'); if (onBind) onBind($('#dlgBox')); }
function dlgClose() { $('#dlg').classList.remove('on'); }
$('#dlg').addEventListener('click', e => { if (e.target.id === 'dlg') dlgClose(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') dlgClose(); });
function cm(v) { // admet «3,5» (metres) o «350» (cm)
  let n = parseFloat(String(v).replace(',', '.'));
  if (!isFinite(n)) return NaN;
  if (n > 0 && n < 20) n *= 100;
  return Math.round(n);
}
function money(v) { return new Intl.NumberFormat(LANG === 'en' ? 'en-GB' : LANG, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(v); }
function shade(hex, a) { // a>0 aclareix, a<0 enfosqueix
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (a > 0) { r += (255 - r) * a; g += (255 - g) * a; b += (255 - b) * a; } else { r *= 1 + a; g *= 1 + a; b *= 1 + a; }
  return '#' + [r, g, b].map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
}
function itemName(it) { return it.own ? it.own : t(D.CAT[it.k] ? D.CAT[it.k].n : it.k); }
function copy(txt) {
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => toast(t('Copiat!')), () => fallbackCopy(txt));
  else fallbackCopy(txt);
}
function fallbackCopy(txt) { const a = document.createElement('textarea'); a.value = txt; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); toast(t('Copiat!')); } catch (e) { /* res */ } a.remove(); }

/* ---------------- passos ---------------- */
function renderSteps() {
  const s = $('#steps');
  const names = [t('Mides'), t('Què vols'), t('Propostes')];
  s.innerHTML = names.map((n, i) => `<button data-s="${i + 1}" class="${P.step === i + 1 ? 'on' : ''}" ${i + 1 === 3 && !P.props ? 'disabled' : ''}><b>${i + 1}</b>${esc(n)}</button>`).join('');
  $$('button', s).forEach(b => b.onclick = () => go(+b.dataset.s));
}
function go(n) {
  if (n === 2 && !validRoom()) return;
  P.step = n; saveDraft(); EDIT = false; SEL = null;
  render(); window.scrollTo({ top: 0, behavior: 'smooth' });
}
function render() {
  if (P.step === 3 && !P.props) P.step = 2;   // sense propostes (dades canviades): torna a «Què vols»
  renderSteps();
  if (window.Vista3D) Vista3D.stop();
  if (P.step !== 3) WALK = false;
  if (P.step === 1) renderRoom(); else if (P.step === 2) renderWish(); else renderProps();
}

/* ================= PAS 1: MIDES ================= */
function validRoom() {
  const r = P.room;
  if (!(r.w >= 150 && r.w <= 1500 && r.l >= 150 && r.l <= 1500)) { toast(t("L'amplada i la llargada han de ser entre 150 i 1.500 cm.")); return false; }
  if (!(r.h >= 200 && r.h <= 450)) { toast(t("L'alçada ha de ser entre 200 i 450 cm.")); return false; }
  return true;
}
function renderRoom() {
  const r = P.room, q = P.req;
  const types = Object.keys(D.ROOMS).map(k => `<button class="tile ${q.type === k ? 'on' : ''}" data-ty="${k}"><span class="ic">${D.ROOMS[k].ic}</span>${esc(t(D.ROOMS[k].n))}</button>`).join('');
  $('#app').innerHTML = `
  ${hasSaved() ? '' : `<div class="hero"><img src="img/icona.png" alt=""><div><h1>${t('Redecora una habitació en 3 passos')}</h1>
    <div class="mutd">${t('Dona les mides, digues què vols i tindràs tres propostes que hi caben de debò.')}</div></div></div>`}
  <div class="grid2">
    <div class="card">
      <h2>${t('Quina habitació és?')}</h2>
      <div class="tiles" id="types">${types}</div>
      <div class="row" style="margin-top:14px;align-items:center"><h3 style="margin:0">${t('Mides')}</h3><span class="sp"></span>
        <button class="btn sm" id="bFoto">📷 ${t('Des d\'una foto del plànol')}</button>
        ${r.foto ? `<button class="btn sm ghost" id="bFotoX" title="${esc(t('Treu la foto de fons'))}">✕ ${t('Foto')}</button>` : ''}</div>
      <div class="dims">
        ${fld('w', t('Amplada (A i C)'), r.w)}${fld('l', t('Llargada (B i D)'), r.l)}${fld('h', t('Alçada del sostre'), r.h)}
      </div>
      <div class="mutd" style="margin-top:6px">${t('En centímetres. Si escrius 3,5 s\'entén 3,5 m.')}</div>
      <div class="fld" style="margin-top:10px"><label>🧭 ${t('Cap on mira la paret A? (per al sol)')}</label><select id="fNord">${X.rumbs.map(([v, n]) => `<option value="${v}" ${String(r.nord == null ? '' : r.nord) === v ? 'selected' : ''}>${esc(t(n))}</option>`).join('')}</select></div>
      <h3>${t('Portes, finestres i obstacles')}</h3>
      <div class="row">
        <button class="btn sm" data-add="door">🚪 ${t('Porta')}</button>
        <button class="btn sm" data-add="win">🪟 ${t('Finestra')}</button>
        <button class="btn sm" data-add="balc">🌤️ ${t('Balconera')}</button>
        <button class="btn sm" data-add="rad">♨️ ${t('Radiador')}</button>
        <button class="btn sm" data-add="obs">🧱 ${t('Pilar o obstacle')}</button>
        <button class="btn sm" data-add="open">↔️ ${t('Costat obert')}</button>
        <button class="btn sm" data-add="aigua" id="bAigua" style="${MOLLS.includes(q.type) ? '' : 'display:none'}">💧 ${t('Desguàs')}</button>
      </div>
      <div id="feats"></div>
      <div class="hint" id="noEntry" style="margin-top:8px;display:none">⚠️ ${t('Sense cap porta ni costat obert no puc comprovar per on es passa. Si només decores una part, afegeix un «Costat obert» on dona a la resta de l\'espai.')}</div>
    </div>
    <div class="card">
      <div class="row"><h2 style="margin:0">${t('La teva habitació')}</h2><span class="sp"></span><span class="mutd" id="area"></span></div>
      <div style="margin:10px 0"><svg id="roomPrev"></svg></div>
      <div class="hint">✋ ${t('Arrossega les portes, les finestres, els radiadors i els pilars fins al seu lloc. Les parets es diuen A, B, C i D.')}</div>
      <div class="fld" style="margin-top:12px"><label>${t('Nom (opcional)')}</label><input id="pname" value="${esc(P.name)}" placeholder="${esc(t('Per exemple: habitació de la Júlia'))}"></div>
    </div>
  </div>
  <div class="row end" style="margin-top:16px"><button class="btn pri big" id="next1">${t('Següent')} →</button></div>`;
  $$('#types .tile').forEach(b => b.onclick = () => {
    if (q.type !== b.dataset.ty) { q.type = b.dataset.ty; q.wishes = D.DES_DEF[q.type].slice(); invalidate(); }
    $$('#types .tile').forEach(x => x.classList.toggle('on', x === b)); saveDraft();
    $('#bAigua').style.display = MOLLS.includes(q.type) || (r.aigua || []).length ? '' : 'none';
  });
  for (const k of ['w', 'l', 'h']) {
    const inp = $('#f_' + k);
    inp.oninput = () => { const v = cm(inp.value); if (v > 0) { r[k] = v; clampFeats(); drawRoomPrev(); renderFeats(true); invalidate(); saveDraft(); } };
    inp.onchange = () => { inp.value = r[k]; };
  }
  $('#pname').oninput = e => { P.name = e.target.value.slice(0, 60); saveDraft(); };
  $$('[data-add]').forEach(b => b.onclick = () => addFeat(b.dataset.add));
  $('#next1').onclick = () => go(2);
  $('#fNord').onchange = e => { r.nord = e.target.value === '' ? null : +e.target.value; saveDraft(); };
  $('#bFoto').onclick = () => { if (window.FotoPla) FotoPla.open(); };
  if ($('#bFotoX')) $('#bFotoX').onclick = () => { delete r.foto; saveDraft(); renderRoom(); };
  renderFeats(); drawRoomPrev(); clampFeats();
}
function fld(k, lab, v) { return `<div class="fld"><label for="f_${k}">${esc(lab)}</label><div class="u"><input id="f_${k}" inputmode="decimal" value="${v}"><span>cm</span></div></div>`; }
function invalidate() { if (P.props) { P.props = null; P.pins = {}; P.req.skip = {}; P.req.extra = {}; } }

function featList() {
  const r = P.room, out = [];
  r.doors.forEach((d, i) => out.push({ t: 'door', i, o: d }));
  r.wins.forEach((d, i) => out.push({ t: (d.sill || 0) <= 15 ? 'balc' : 'win', i, o: d }));
  r.rads.forEach((d, i) => out.push({ t: 'rad', i, o: d }));
  r.obs.forEach((d, i) => out.push({ t: 'obs', i, o: d }));
  (r.opens || []).forEach((d, i) => out.push({ t: 'open', i, o: d }));
  (r.aigua || []).forEach((d, i) => out.push({ t: 'aigua', i, o: d }));
  return out;
}
const FIC = { door: '🚪', win: '🪟', balc: '🌤️', rad: '♨️', obs: '🧱', open: '↔️', aigua: '💧' };
// habitacions amb aigua: s'hi pot marcar el desguàs
const MOLLS = ['bany', 'lavabo', 'cuina'];
const OBS_K = [['pilar', 'Pilar'], ['xemeneia', 'Xemeneia'], ['encastat', 'Entrant o armari encastat'], ['baixant', 'Baixant o tub'], ['fora', 'Tros que no és de l\'habitació (forma d\'L)']];
function arrOf(tp) { const r = P.room; if (!r.opens) r.opens = []; if (!r.aigua) r.aigua = []; return tp === 'door' ? r.doors : tp === 'win' || tp === 'balc' ? r.wins : tp === 'rad' ? r.rads : tp === 'open' ? r.opens : tp === 'aigua' ? r.aigua : r.obs; }
function wallSel(v) { return `<select data-k="wall">${WALLS.map((w, i) => `<option value="${i}" ${+v === i ? 'selected' : ''}>${t('Paret')} ${w}</option>`).join('')}</select>`; }
function renderFeats(valuesOnly) {
  const box = $('#feats'); if (!box) return;
  const fl = featList();
  if (valuesOnly && box.children.length === fl.length) {
    fl.forEach((f, n) => { const row = box.children[n]; $$('[data-k]', row).forEach(inp => { const k = inp.dataset.k; if (document.activeElement !== inp) inp.value = k === 'kind' ? (f.o.kind || 'pilar') : f.o[k]; }); });
    return;
  }
  box.innerHTML = fl.map(f => {
    const o = f.o;
    let mid;
    if (f.t === 'obs') {
      mid = `<div class="fld"><label>${t('Què és')}</label><select data-k="kind">${OBS_K.map(([k, n]) => `<option value="${k}" ${(o.kind || 'pilar') === k ? 'selected' : ''}>${esc(t(n))}</option>`).join('')}</select></div>
        <div class="fld"><label>${t('Des de la paret D')}</label><input data-k="x" inputmode="numeric" value="${o.x}"></div>
        <div class="fld"><label>${t('Des de la paret A')}</label><input data-k="y" inputmode="numeric" value="${o.y}"></div>
        <div class="fld"><label>${t('Ample × fons')}</label><div class="row" style="gap:4px;flex-wrap:nowrap"><input data-k="w" inputmode="numeric" value="${o.w}"><input data-k="h" inputmode="numeric" value="${o.h}"></div></div>`;
    } else {
      mid = `<div class="fld"><label>${t('On')}</label>${wallSel(o.wall)}</div>
        <div class="fld"><label>${t('Des de la cantonada')}</label><input data-k="pos" inputmode="numeric" value="${o.pos}"></div>
        <div class="fld"><label>${t('Amplada')}</label><input data-k="width" inputmode="numeric" value="${o.width}"></div>
        <div class="fld">${f.t === 'door' ? `<label>${t('Obre')}</label><select data-k="open">${[['in', t('Cap a dins')], ['out', t('Cap a fora')], ['slide', t('Corredissa')]].map(([v, n]) => `<option value="${v}" ${(o.open || 'in') === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`
          : f.t === 'win' ? `<label>${t('Ampit')}</label><input data-k="sill" inputmode="numeric" value="${o.sill}">` : f.t === 'aigua' ? `<label>&nbsp;</label><span class="mutd">${t('El vàter o la pica hi aniran a prop')}</span>` : `<label>&nbsp;</label>`}</div>`;
    }
    return `<div class="feat" data-t="${f.t}" data-i="${f.i}"><span class="ic">${FIC[f.t]}</span>${mid}<button class="del" title="${esc(t('Treure'))}">✕</button></div>`;
  }).join('') || `<div class="mutd" style="margin-top:8px">${t('Afegeix com a mínim la porta.')}</div>`;
  $$('.feat', box).forEach(row => {
    const tp = row.dataset.t, i = +row.dataset.i, o = arrOf(tp)[i];
    $$('[data-k]', row).forEach(inp => {
      inp.oninput = inp.onchange = () => {
        const k = inp.dataset.k;
        if (k === 'wall') o.wall = +inp.value;
        else if (k === 'open') o.open = inp.value;
        else if (k === 'kind') o.kind = inp.value;
        else { const v = parseInt(inp.value, 10); if (!(v >= 0)) return; o[k] = v; }
        clampFeats(); drawRoomPrev(); invalidate(); saveDraft();
      };
    });
    $('.del', row).onclick = () => { arrOf(tp).splice(i, 1); invalidate(); saveDraft(); renderFeats(); drawRoomPrev(); };
  });
}
function cornerOf(o) { const r = P.room; const right = o.x + o.w / 2 > r.w / 2, bot = o.y + o.h / 2 > r.l / 2; return !bot ? (right ? 1 : 0) : (right ? 2 : 3); }
function setCorner(o, c) { const r = P.room; o.w = Math.min(o.w, r.w - 50); o.h = Math.min(o.h, r.l - 50); o.x = c === 1 || c === 2 ? r.w - o.w : 0; o.y = c >= 2 ? r.l - o.h : 0; }
function addFeat(tp) {
  const r = P.room;
  // la paret amb menys coses
  const used = [0, 0, 0, 0]; featList().forEach(f => { if (f.o.wall != null) used[f.o.wall]++; });
  let wall = used.indexOf(Math.min(...used));
  const len = wall % 2 === 0 ? r.w : r.l;
  if (tp === 'door') r.doors.push({ wall, pos: Math.max(0, Math.round(len / 2 - 40)), width: 80, open: 'in' });
  else if (tp === 'win') r.wins.push({ wall, pos: Math.max(0, Math.round(len / 2 - 60)), width: Math.min(120, len - 20), sill: 90 });
  else if (tp === 'balc') r.wins.push({ wall, pos: Math.max(0, Math.round(len / 2 - 75)), width: Math.min(150, len - 20), sill: 0 });
  else if (tp === 'rad') r.rads.push({ wall, pos: Math.max(0, Math.round(len / 2 - 50)), width: 100 });
  else if (tp === 'open') { if (!r.opens) r.opens = []; r.opens.push({ wall, pos: 0, width: len }); }
  else if (tp === 'aigua') { if (!r.aigua) r.aigua = []; r.aigua.push({ wall, pos: 10, width: 20 }); }
  else { const o = { x: 0, y: 0, w: 40, h: 40, kind: 'pilar' }; setCorner(o, 1); r.obs.push(o); }
  clampFeats(); invalidate(); saveDraft(); renderFeats(); drawRoomPrev();
}
function clampFeats() {
  const r = P.room;
  if (!r.opens) r.opens = [];
  if (!r.aigua) r.aigua = [];
  for (const a of [r.doors, r.wins, r.rads, r.opens, r.aigua]) for (const o of a) {
    const len = o.wall % 2 === 0 ? r.w : r.l;
    o.width = Math.max(a === r.aigua ? 10 : 30, Math.min(o.width, len));
    o.pos = Math.max(0, Math.min(o.pos, len - o.width));
  }
  // obstacles: a qualsevol lloc, però dins de l'habitació
  for (const o of r.obs) {
    o.w = Math.max(5, Math.min(o.w, r.w)); o.h = Math.max(5, Math.min(o.h, r.l));
    o.x = Math.max(0, Math.min(o.x, r.w - o.w)); o.y = Math.max(0, Math.min(o.y, r.l - o.h));
  }
  const ne = $('#noEntry'); if (ne) ne.style.display = r.doors.length || r.opens.length ? 'none' : 'block';
}

/* vista prèvia de l'habitació buida, amb arrossegament */
function drawRoomPrev() {
  const svg = $('#roomPrev'); if (!svg) return;
  const r = P.room, m = Math.max(r.w, r.l) * 0.12 + 20;
  svg.setAttribute('viewBox', `${-m} ${-m} ${r.w + 2 * m} ${r.l + 2 * m}`);
  const fs = Math.max(r.w, r.l) / 26;
  let s = `<rect x="${-m}" y="${-m}" width="${r.w + 2 * m}" height="${r.l + 2 * m}" fill="#FBF7EF" rx="${m / 3}"/>`;
  s += `<rect x="0" y="0" width="${r.w}" height="${r.l}" fill="#EFE3CC"/>` + floorLines(r, '#E2D3B8');
  // la foto del plànol, de fons i a escala (cm = (px - cantonada) × k)
  const fo = r.foto;
  if (fo && fo.src && fo.k) s += `<image href="${fo.src}" width="${fo.iw}" height="${fo.ih}" preserveAspectRatio="none" opacity=".45" transform="scale(${fo.k}) translate(${-fo.x1},${-fo.y1}) rotate(${fo.rot || 0} ${fo.iw / 2} ${fo.ih / 2})" pointer-events="none"/>`;
  s += wallsSvg(r, true);
  s += cotes(r, m, fs);
  // lletres de les parets
  const lp = [[r.w / 2, -m * 0.72], [r.w + m * 0.72, r.l / 2], [r.w / 2, r.l + m * 0.72], [-m * 0.72, r.l / 2]];
  lp.forEach((p, i) => { s += `<circle cx="${p[0]}" cy="${p[1]}" r="${fs * 0.85}" fill="#F2650F"/><text x="${p[0]}" y="${p[1] + fs * 0.36}" font-size="${fs}" text-anchor="middle" fill="#fff" font-weight="800" class="planSvgTxt">${WALLS[i]}</text>`; });
  $('#area').textContent = ((r.w * r.l - r.obs.filter(o => o.kind === 'fora').reduce((a, o) => a + o.w * o.h, 0)) / 10000).toLocaleString(LANG, { maximumFractionDigits: 1 }) + ' m²';
  svg.innerHTML = s;
  bindPrevDrag(svg);
}
function bindPrevDrag(svg) {
  const r = P.room;
  $$('[data-ft]', svg).forEach(el => {
    el.style.cursor = 'grab';
    el.onpointerdown = e => {
      e.preventDefault();
      const tp = el.dataset.ft, i = +el.dataset.fi, o = arrOf(tp)[i];
      svg.setPointerCapture(e.pointerId);
      const pt = ev => { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
      const p0 = pt(e), ox = o.x, oy = o.y;
      svg.onpointermove = ev => {
        const p = pt(ev);
        if (tp === 'obs') {
          o.x = Math.round((ox + p.x - p0.x) / 5) * 5; o.y = Math.round((oy + p.y - p0.y) / 5) * 5;
          if (o.x < 12) o.x = 0; if (o.y < 12) o.y = 0;
          if (r.w - o.x - o.w < 12) o.x = r.w - o.w; if (r.l - o.y - o.h < 12) o.y = r.l - o.h;
          clampFeats(); drawRoomPrev(); renderFeats(true); return;
        }
        // la paret més propera al punter
        const dd = [Math.abs(p.y), Math.abs(p.x - r.w), Math.abs(p.y - r.l), Math.abs(p.x)];
        const w = dd.indexOf(Math.min(...dd));
        o.wall = w;
        const along = w % 2 === 0 ? p.x : p.y;
        o.pos = Math.round((along - o.width / 2) / 5) * 5;
        clampFeats(); drawRoomPrev(); renderFeats(true);
      };
      svg.onpointerup = svg.onpointercancel = () => { svg.onpointermove = null; invalidate(); saveDraft(); drawRoomPrev(); };
    };
  });
}
function floorLines(r, col) {
  let s = '';
  for (let y = 18; y < r.l; y += 18) s += `<line x1="0" y1="${y}" x2="${r.w}" y2="${y}" stroke="${col}" stroke-width="0.8"/>`;
  return s;
}
// parets, portes, finestres, radiadors i pilars (comú a la vista prèvia i al plànol)
function wallsSvg(r, drag) {
  const T = 12, wc = '#2B3A50';
  let s = `<rect x="${-T}" y="${-T}" width="${r.w + 2 * T}" height="${r.l + 2 * T}" fill="none" stroke="${wc}" stroke-width="${T * 2}" stroke-linejoin="miter" transform="translate(0,0)" clip-path="none"/>`;
  // les parets són un marc: rect gruixut fora de l'habitació
  s = `<path d="M${-T} ${-T}H${r.w + T}V${r.l + T}H${-T}Z M0 0V${r.l}H${r.w}V0Z" fill="${wc}" fill-rule="evenodd"/>`;
  const seg = (k, p1, p2) => { // rectangle del forat a la paret
    switch (k) { case 0: return [p1, -T, p2 - p1, T]; case 1: return [r.w, p1, T, p2 - p1]; case 2: return [p1, r.l, p2 - p1, T]; default: return [-T, p1, T, p2 - p1]; }
  };
  r.doors.forEach((d, i) => {
    const [x, y, w, h] = seg(d.wall, d.pos, d.pos + d.width);
    let g = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#FBF7EF"/>`;
    // fulla i arc d'obertura
    const W = d.width, open = d.open || 'in';
    const tf = wallTf(r, d.wall, d.pos);
    if (open === 'slide') g += `<g transform="${tf}"><rect x="0" y="${-T * 0.5 - 2}" width="${W}" height="4" fill="#8A6A4A"/></g>`;
    else {
      const sgn = open === 'in' ? 1 : -1, o = open === 'in' ? 0 : -T;
      g += `<g transform="${tf}"><line x1="0" y1="${o}" x2="0" y2="${o + sgn * W}" stroke="#8A6A4A" stroke-width="3"/>
        <path d="M0 ${o + sgn * W} A${W} ${W} 0 0 ${sgn > 0 ? 0 : 1} ${W} ${o}" fill="none" stroke="#8A6A4A" stroke-width="1.2" stroke-dasharray="4 3"/></g>`;
    }
    s += `<g data-ft="door" data-fi="${i}">${g}<rect x="${x - 6}" y="${y - 6}" width="${w + 12}" height="${h + 12}" fill="transparent"/></g>`;
  });
  r.wins.forEach((v, i) => {
    const [x, y, w, h] = seg(v.wall, v.pos, v.pos + v.width), balc = (v.sill || 0) <= 15;
    const tf = wallTf(r, v.wall, v.pos);
    s += `<g data-ft="${balc ? 'balc' : 'win'}" data-fi="${i}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#DDEFFB"/>
      <g transform="${tf}"><line x1="0" y1="${-T / 2}" x2="${v.width}" y2="${-T / 2}" stroke="#5B9BD5" stroke-width="2"/>${balc ? `<line x1="${v.width / 2}" y1="${-T}" x2="${v.width / 2}" y2="0" stroke="#5B9BD5" stroke-width="1.5"/>` : ''}</g>
      <rect x="${x - 6}" y="${y - 6}" width="${w + 12}" height="${h + 12}" fill="transparent"/></g>`;
  });
  r.rads.forEach((d, i) => {
    const tf = wallTf(r, d.wall, d.pos);
    let fins = ''; for (let u = 6; u < d.width; u += 8) fins += `<line x1="${u}" y1="2" x2="${u}" y2="10" stroke="#B6463A" stroke-width="1.2"/>`;
    s += `<g data-ft="rad" data-fi="${i}" transform="${tf}"><rect x="0" y="1" width="${d.width}" height="10" fill="#F3C6BF" stroke="#B6463A" stroke-width="1.2"/>${fins}<rect x="-4" y="-6" width="${d.width + 8}" height="22" fill="transparent"/></g>`;
  });
  (r.opens || []).forEach((o, i) => {
    const [x, y, w, h] = seg(o.wall, o.pos, o.pos + o.width);
    const tf = wallTf(r, o.wall, o.pos);
    s += `<g data-ft="open" data-fi="${i}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#FBF7EF"/>
      <g transform="${tf}"><line x1="0" y1="${-T / 2}" x2="${o.width}" y2="${-T / 2}" stroke="#F2650F" stroke-width="2" stroke-dasharray="7 5"/></g>
      <rect x="${x - 6}" y="${y - 6}" width="${w + 12}" height="${h + 12}" fill="transparent"/></g>`;
  });
  (r.aigua || []).forEach((a, i) => {
    const tf = wallTf(r, a.wall, a.pos), w = a.width || 20;
    s += `<g data-ft="aigua" data-fi="${i}" transform="${tf}"><rect x="0" y="-10" width="${w}" height="9" rx="3" fill="#CFE6F5" stroke="#2F6FA8" stroke-width="1.2"/>
      <circle cx="${w / 2}" cy="-5.5" r="2.6" fill="#2F6FA8"/><rect x="-6" y="-8" width="${w + 12}" height="24" fill="transparent"/></g>`;
  });
  // forma d'L: el tros de fora és com l'exterior, amb paret a les vores que donen a l'habitació
  r.obs.forEach((o, i) => {
    if (o.kind !== 'fora') return;
    const L = o.x > 0.5 ? T : 0, Rr = o.x + o.w < r.w - 0.5 ? T : 0, Tp = o.y > 0.5 ? T : 0, B = o.y + o.h < r.l - 0.5 ? T : 0;
    s += `<g data-ft="obs" data-fi="${i}"><rect x="${o.x - L}" y="${o.y - Tp}" width="${o.w + L + Rr}" height="${o.h + Tp + B}" fill="${wc}"/><rect x="${o.x + (L ? 0 : -T)}" y="${o.y + (Tp ? 0 : -T)}" width="${o.w + (L ? 0 : T) + (Rr ? 0 : T)}" height="${o.h + (Tp ? 0 : T) + (B ? 0 : T)}" fill="#FBF7EF"/></g>`;
  });
  r.obs.forEach((o, i) => {
    if (o.kind === 'fora') return;
    const k = o.kind || 'pilar', fill = k === 'xemeneia' ? '#8A5A44' : k === 'encastat' ? '#5A6C8A' : k === 'baixant' ? '#7A8798' : wc;
    s += `<g data-ft="obs" data-fi="${i}"><rect x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" fill="${fill}" ${k === 'baixant' ? `rx="${Math.min(o.w, o.h) / 2}"` : ''}/>
      ${k === 'xemeneia' ? `<rect x="${o.x + o.w * 0.2}" y="${o.y + o.h * 0.55}" width="${o.w * 0.6}" height="${o.h * 0.4}" fill="#3A2A22"/>` : ''}
      ${k === 'encastat' ? `<line x1="${o.x}" y1="${o.y}" x2="${o.x + o.w}" y2="${o.y + o.h}" stroke="#8FA0BC" stroke-width="1.2"/><line x1="${o.x + o.w}" y1="${o.y}" x2="${o.x}" y2="${o.y + o.h}" stroke="#8FA0BC" stroke-width="1.2"/>` : ''}</g>`;
  });
  return s;
}
// transformació per dibuixar al llarg d'una paret: x = al llarg, y = cap a dins
function wallTf(r, k, pos) {
  switch (k) {
    case 0: return `translate(${pos},0)`;
    case 1: return `translate(${r.w},${pos}) rotate(90)`;
    case 2: return `translate(${pos},${r.l}) scale(1,-1)`;
    default: return `translate(0,${pos}) scale(-1,1) rotate(90)`;
  }
}
function cotes(r, m, fs) {
  const c = '#6B6255', o = m * 0.38;
  const txt = (x, y, v, rot) => `<text x="${x}" y="${y}" font-size="${fs * 0.8}" fill="${c}" text-anchor="middle" class="planSvgTxt" ${rot ? `transform="rotate(-90 ${x} ${y})"` : ''}>${v} cm</text>`;
  return `<g stroke="${c}" stroke-width="1">
    <line x1="0" y1="${-o}" x2="${r.w}" y2="${-o}"/><line x1="0" y1="${-o - 6}" x2="0" y2="${-o + 6}"/><line x1="${r.w}" y1="${-o - 6}" x2="${r.w}" y2="${-o + 6}"/>
    <line x1="${-o}" y1="0" x2="${-o}" y2="${r.l}"/><line x1="${-o - 6}" y1="0" x2="${-o + 6}" y2="0"/><line x1="${-o - 6}" y1="${r.l}" x2="${-o + 6}" y2="${r.l}"/></g>
    <g>${txt(r.w / 2, -o - fs * 0.3, r.w)}${txt(-o - fs * 0.3, r.l / 2, r.l, true)}</g>`;
}

/* ================= PAS 2: QUÈ VOLS ================= */
function renderWish() {
  const q = P.req;
  const styles = [['auto', '🎲', t('Sorprèn-me'), null]].concat(Object.keys(D.STYLES).map(k => [k, D.STYLES[k].ic, t(D.STYLES[k].n), D.STYLES[k].pal[0]]));
  const des = D.ROOMS[q.type].des;
  $('#app').innerHTML = `
  <div class="grid2">
    <div class="card">
      <h2>${t('Quin estil t\'agrada?')}</h2>
      <div class="tiles" id="styles">${styles.map(([k, ic, n, p]) => `<button class="tile ${q.style === k ? 'on' : ''}" data-st="${k}"><span class="ic">${ic}</span>${esc(n)}
        ${p ? `<span class="sw">${['wall', 'acc', 'wood', 'tela', 'det'].map(c => `<i style="background:${p[c]}"></i>`).join('')}</span>` : `<span class="mutd" style="font-size:12px;display:block;margin-top:4px">${t('3 estils diferents')}</span>`}</button>`).join('')}</div>
      <h3>${t('Mobles')}</h3>
      <div class="seg" id="real"><button data-r="0" class="${!q.real ? 'on' : ''}">📐 ${t('Mides típiques')}</button><button data-r="1" class="${q.real ? 'on' : ''}">🏷️ ${t('Models reals (IKEA)')}</button></div>
      <div class="mutd" style="margin-top:4px">${q.real ? t('Fa servir models reals amb les seves mides de catàleg. Comprova-les a la botiga abans de comprar: poden canviar.') : t('Mides habituals de qualsevol botiga. A la llista de la compra hi ha les mides màximes.')}</div>
      <h3>${t('Accessibilitat')}</h3>
      <div class="seg" id="acc"><button data-a="0" class="${!q.access ? 'on' : ''}">🚶 ${t('Normal')}</button><button data-a="1" class="${q.access ? 'on' : ''}">♿ ${t('Accessible')}</button></div>
      <div class="mutd" style="margin-top:4px">${q.access ? t('Per a cadira de rodes o caminador: pas de 90 cm, un cercle de 150 cm per girar, un costat del llit i del vàter lliure i sense catifes.') : t('Pas de 60 cm, com a la majoria de cases.')}</div>
      <h3>${t('Pressupost')}</h3>
      <div class="seg" id="budget">${[t('Ajustat'), t('Mitjà'), t('Alt')].map((n, i) => `<button data-b="${i}" class="${q.budget === i ? 'on' : ''}">${['€', '€€', '€€€'][i]} ${n}</button>`).join('')}</div>
    </div>
    <div class="card">
      <h2>${t('Què hi vols fer?')}</h2>
      <div class="mutd" style="margin-bottom:10px">${t(D.ROOMS[q.type].n)} · ${t('Ja hi poso el que és bàsic; marca el que hi vols a més.')}</div>
      <div class="chips" id="wishes">${des.map(k => `<button class="chip ${q.wishes.includes(k) ? 'on' : ''}" data-w="${k}">${esc(t(D.DESIG[k]))}</button>`).join('')}</div>
      <h3>${t('Mobles que ja tens i vols conservar')}</h3>
      <div class="mutd">${t('Els posarem amb les seves mides reals. No surten a la llista de la compra.')}</div>
      <div id="propis"></div>
      <button class="btn sm" id="addPropi" style="margin-top:8px">＋ ${t('Afegeix un moble que ja tens')}</button>
    </div>
  </div>
  <div class="row" style="margin-top:16px"><button class="btn ghost" id="back2">← ${t('Mides')}</button><span class="sp"></span>
    <button class="btn pri big" id="make">✨ ${t('Fes-me 3 propostes')}</button></div>`;
  $$('#styles .tile').forEach(b => b.onclick = () => { q.style = b.dataset.st; $$('#styles .tile').forEach(x => x.classList.toggle('on', x === b)); invalidate(); saveDraft(); });
  $$('#real button').forEach(b => b.onclick = () => { q.real = b.dataset.r === '1'; invalidate(); saveDraft(); renderWish(); });
  $$('#acc button').forEach(b => b.onclick = () => { q.access = b.dataset.a === '1'; invalidate(); saveDraft(); renderWish(); });
  $$('#budget button').forEach(b => b.onclick = () => { q.budget = +b.dataset.b; $$('#budget button').forEach(x => x.classList.toggle('on', x === b)); invalidate(); saveDraft(); });
  $$('#wishes .chip').forEach(b => b.onclick = () => {
    const k = b.dataset.w, i = q.wishes.indexOf(k);
    if (i >= 0) q.wishes.splice(i, 1); else q.wishes.push(k);
    b.classList.toggle('on', i < 0); invalidate(); saveDraft();
  });
  $('#addPropi').onclick = () => { q.propis.push({ nom: '', tipus: 'armari', W: 100, D: 60, H: 200 }); invalidate(); saveDraft(); renderPropis(); };
  $('#back2').onclick = () => go(1);
  $('#make').onclick = () => makeProps(true);
  renderPropis();
}
function renderPropis() {
  const box = $('#propis'), q = P.req;
  box.innerHTML = q.propis.map((p, i) => `<div class="feat propi" data-i="${i}">
    <div class="fld"><label>${t('Nom')}</label><input data-k="nom" value="${esc(p.nom)}" placeholder="${esc(t('El meu armari'))}"></div>
    <div class="fld"><label>${t('Tipus')}</label><select data-k="tipus">${D.PROPI_TIPUS.map(k => `<option value="${k}" ${p.tipus === k ? 'selected' : ''}>${esc(t(k === 'propi' ? 'Un altre moble' : D.CAT[k].n))}</option>`).join('')}</select></div>
    ${D.MODELS[p.tipus] ? `<div class="fld" style="grid-column:1/-1"><label>${t('És un model conegut? (opcional)')}</label><select data-k="model"><option value="">— ${t('Escriu les mides a mà')} —</option>${D.MODELS[p.tipus].map((m, j) => `<option value="${j}" ${p.nom === m.n ? 'selected' : ''}>${esc(m.n)} · ${m.W}×${m.D}×${m.H}</option>`).join('')}</select></div>` : ''}
    <div class="fld"><label>${t('Ample')}</label><input data-k="W" inputmode="numeric" value="${p.W}"></div>
    <div class="fld"><label>${t('Fons')}</label><input data-k="D" inputmode="numeric" value="${p.D}"></div>
    <div class="fld"><label>${t('Alt')}</label><input data-k="H" inputmode="numeric" value="${p.H}"></div>
    <div class="row" style="grid-column:1/-1;margin-top:2px"><button class="btn sm" data-cerca="1">🔎 ${t('Busca les mides a internet')}</button><span class="mutd" style="font-size:12px">${t('Obre el navegador amb el nom del moble; copia aquí ample, fons i alt.')}</span></div>
    <button class="del" title="${esc(t('Treure'))}">✕</button></div>`).join('');
  $$('.feat', box).forEach(row => {
    const p = q.propis[+row.dataset.i];
    $$('[data-k]', row).forEach(inp => inp.oninput = inp.onchange = () => {
      const k = inp.dataset.k;
      if (k === 'nom') p.nom = inp.value.slice(0, 40);
      else if (k === 'model') { const m = D.MODELS[p.tipus][+inp.value]; if (m) { p.nom = m.n; p.W = m.W; p.D = m.D; p.H = m.H; renderPropis(); } }
      else if (k === 'tipus') { p.tipus = inp.value; const s = D.CAT[p.tipus].s; const m = s[Math.floor((s.length - 1) / 2)]; p.W = m[0]; p.D = m[1]; p.H = D.CAT[p.tipus].H; renderPropis(); }
      else { const v = parseInt(inp.value, 10); if (v > 0) p[k] = v; }
      invalidate(); saveDraft();
    });
    $('.del', row).onclick = () => { q.propis.splice(+row.dataset.i, 1); invalidate(); saveDraft(); renderPropis(); };
    $('[data-cerca]', row).onclick = () => searchDims(p.nom || t(D.CAT[p.tipus].n));
  });
}
// obre el navegador amb una cerca de les mides (l'app no llegeix webs: funciona sense connexió i sense dades de ningú)
function searchDims(name) {
  const q = `${name} ${t('mides')} cm`;
  window.open('https://duckduckgo.com/?q=' + encodeURIComponent(q), '_blank', 'noopener');
}

/* ================= PAS 3: PROPOSTES ================= */
function makeProps(fresh, only) {
  if (fresh) { P.pins = {}; P.req.skip = {}; P.req.extra = {}; }
  const btn = $('#make'); if (btn) { btn.disabled = true; btn.textContent = '⏳ ' + t('Pensant...'); }
  setTimeout(() => {
    const t0 = performance.now();
    const res = D.generate(P.room, P.req, P.seed, { pins: P.pins, only, prev: P.props });
    P.props = res.props; P.ms = Math.round(performance.now() - t0);
    if (only == null) P.sel = Math.min(P.sel || 0, 2);
    P.step = 3; saveDraft(); CHECK = null;
    render();
  }, 30);
}
function cur() { return P.props && P.props[P.sel]; }
function renderProps() {
  if (!P.props) { go(2); return; }
  const pr = cur();
  $('#app').innerHTML = `
  <div id="props">${P.props.map((p, i) => propCard(p, i)).join('')}</div>
  <div id="view">
    <div>
      <div id="stage">
        <div id="stageBar">
          <div class="seg" style="flex:none"><button data-v="2d" class="${VIEW === '2d' ? 'on' : ''}">${t('Plànol')}</button><button data-v="3d" class="${VIEW === '3d' ? 'on' : ''}">3D</button></div>
          <span class="sp"></span>
          ${VIEW === '3d' && P.room.nord != null && P.room.nord !== '' ? `<label class="sunb" title="${esc(t('Hora del dia (avui)'))}">☀️ <input type="range" id="bSun" min="6" max="22" step="0.25" value="${SUNH}"><span id="bSunT">${hhmm(SUNH)}</span></label>` : ''}${VIEW === '3d' ? `<button class="btn sm ${WALK ? 'on' : ''}" id="bWalk" title="${esc(t('Passeja per dins, com si hi fossis'))}">🚶 ${t(WALK ? 'Surt' : 'Passeja')}</button><button class="btn sm" id="bNit" title="${esc(t('Dia o nit'))}">${NIT ? '☀️' : '🌙'}</button>` : ''}
          <button class="btn sm ${EDIT ? 'on' : ''}" id="bEdit">✏️ ${t('Edita')}</button>
          <button class="btn sm" id="bOther" title="${esc(t('Tres propostes noves amb les mateixes dades'))}">🔀 ${t('Altres idees')}</button>
        </div>
        <div id="canvasBox"></div>
        <div id="editBar" class="${EDIT && VIEW === '2d' ? 'on' : ''}"></div>
      </div>
      <div class="row noprint" style="margin-top:10px">
        <button class="btn ghost" id="back3">← ${t('Què vols')}</button><span class="sp"></span>
        <button class="btn" id="bSave">💾 ${t('Desa')}</button>
        <button class="btn" id="bAll" title="${esc(t('Una imatge amb les 3 propostes per decidir en família'))}">💬 ${t('Comparteix les 3')}</button>
        <button class="btn" id="bPdf" title="${esc(t('Plànol a escala amb cotes, per al paleta, el fuster o la botiga'))}">📐 PDF</button>
        <button class="btn" id="bImg">🖼️ ${t('Imatge')}</button>
        ${NATIU ? '' : `<button class="btn" id="bPrint">🖨️ ${t('Imprimeix')}</button>`}
      </div>
    </div>
    <div class="card" id="side"></div>
  </div>`;
  $$('#props .pcard').forEach(b => b.onclick = () => { P.sel = +b.dataset.p; SEL = null; CHECK = null; saveDraft(); renderProps(); });
  $$('#stageBar [data-v]').forEach(b => b.onclick = () => { VIEW = b.dataset.v; ls.set('dec_view', VIEW); if (VIEW === '3d') EDIT = false; else WALK = false; renderProps(); });
  if ($('#bWalk')) $('#bWalk').onclick = () => { WALK = !WALK; renderProps(); if (WALK) toast(t(TOUCH ? 'Mou el botó taronja per caminar i arrossega per mirar.' : 'Camina amb W A S D o les fletxes; arrossega per mirar.')); };
  if ($('#bSun')) $('#bSun').oninput = e => { SUNH = +e.target.value; $('#bSunT').textContent = hhmm(SUNH); applySun(); };
  if ($('#bNit')) $('#bNit').onclick = () => { NIT = !NIT; if (window.Vista3D) Vista3D.night(NIT); $('#bNit').textContent = NIT ? '☀️' : '🌙'; };
  $('#bEdit').onclick = () => { EDIT = !EDIT; SEL = null; if (EDIT) { VIEW = '2d'; WALK = false; } renderProps(); if (EDIT) toast(t('Toca un moble per moure\'l, girar-lo o treure\'l.')); };
  $('#bOther').onclick = () => { P.seed = (P.seed || 1) + 1; makeProps(true); };
  $('#back3').onclick = () => go(2);
  $('#bSave').onclick = saveProject;
  $('#bImg').onclick = exportImage;
  $('#bAll').onclick = () => X.shareAll();
  $('#bPdf').onclick = () => X.pdfPlan();
  if ($('#bPrint')) $('#bPrint').onclick = () => window.print();
  drawStage(); renderSide(); renderEditBar();
}
/* ---------- passejada: joystick i planet amb on ets ---------- */
const TOUCH = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
function bindJoy() {
  const pad = $('#joy'); if (!pad) return;
  const knob = $('span', pad), R0 = 38;
  let id = null;
  const set = (dx, dy) => {
    const d = Math.hypot(dx, dy), k = d > R0 ? R0 / d : 1;
    dx *= k; dy *= k;
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    // una mica de zona morta perquè no giri quan només vols anar endavant
    const ax = Math.abs(dx / R0) < 0.18 ? 0 : dx / R0, ay = Math.abs(dy / R0) < 0.12 ? 0 : dy / R0;
    Vista3D.joy(ax * 0.9, ay);
  };
  pad.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); id = e.pointerId; try { pad.setPointerCapture(id); } catch (_) {} const b = pad.getBoundingClientRect(); pad._c = [b.left + b.width / 2, b.top + b.height / 2]; set(e.clientX - pad._c[0], e.clientY - pad._c[1]); };
  pad.onpointermove = e => { if (e.pointerId !== id) return; set(e.clientX - pad._c[0], e.clientY - pad._c[1]); };
  pad.onpointerup = pad.onpointercancel = e => { if (e.pointerId !== id) return; id = null; set(0, 0); };
}
function miniLoop() {
  const svg = $('#mini svg'); if (!svg) return;
  svg.insertAdjacentHTML('beforeend', `<g id="me"><path d="M0 0 L70 -38 A80 80 0 0 1 70 38 Z" fill="#F2650F" opacity=".35"/><circle r="16" fill="#F2650F" stroke="#fff" stroke-width="5"/></g>`);
  const me = $('#me', svg);
  WALK_T = setInterval(() => {
    const w = window.Vista3D && Vista3D.walkPos();
    if (!w || !document.body.contains(me)) { clearInterval(WALK_T); return; }
    me.setAttribute('transform', `translate(${w.x},${w.z}) rotate(${w.yaw * 180 / Math.PI})`);
  }, 80);
}
function propCard(p, i) {
  const C = D.CONCEPTS[i], S = D.STYLES[p.style];
  const nw = p.warn.filter(w => /falta|sense_pas/.test(w.k)).length;
  return `<button class="pcard ${P.sel === i ? 'on' : ''}" data-p="${i}">
    <div class="hd"><b>${'ABC'[i]}</b><span>${esc(t(C.n))}</span></div>
    <div class="st">${S.ic} ${esc(t(S.n))} · ${esc(t(p.pal.n))}</div>
    ${planSvg(p, { mini: true })}
    <div class="pr"><span>${t('Terra lliure')} <b>${p.free}%</b></span><span><b>${money(p.total)}</b></span></div>
    ${nw ? `<div class="pr" style="color:var(--warn)">⚠ ${t('{0} avisos', nw)}</div>` : ''}
  </button>`;
}
function drawStage() {
  const box = $('#canvasBox'), p = cur();
  if (VIEW === '3d') {
    clearInterval(WALK_T);
    box.innerHTML = `<canvas id="v3d"></canvas>` + (WALK
      ? `<div class="v3help top">${t(TOUCH ? 'Botó taronja: camina · arrossega: mira' : 'W A S D o fletxes: camina · arrossega: mira')}</div><div id="joy" title="${esc(t('Camina'))}"><span></span></div><div id="mini">${planSvg(p, { mini: true })}</div>`
      : `<div class="v3help">${t('Arrossega per girar · pessiga o roda per apropar')}</div>`);
    const start = () => {
      if (!(window.Vista3D && window.THREE)) { setTimeout(start, 60); return; }
      Vista3D.show($('#v3d'), P.room, p); Vista3D.night(NIT); applySun();
      if (WALK) { Vista3D.walk(true); bindJoy(); miniLoop(); $('#v3d').focus && $('#v3d').focus(); }
    };
    start();
  } else {
    box.innerHTML = planSvg(p, { edit: EDIT, sel: SEL });
    if (EDIT) bindPlanEdit();
  }
}

/* ---------------- plànol 2D ---------------- */
function matCol(pal, m) { return m === 'fusta' ? pal.wood : m === 'tela' ? pal.tela : m === 'blanc' ? pal.blanc : m === 'metall' ? pal.metall : m === 'verd' ? '#5E8B5A' : pal.wood; }
function planSvg(p, o) {
  o = o || {};
  const r = o.room || P.room, pal = p.pal, mini = !!o.mini;   // o.room: una altra habitació (la planta)
  const m = mini ? 14 : Math.max(r.w, r.l) * 0.1 + 18;
  const fs = Math.max(r.w, r.l) / 34;
  const errs = {}; if (o.edit && CHECK) CHECK.errs.forEach(e => errs[e.uid] = e.k);
  let s = `<svg id="${mini ? '' : 'plan'}" viewBox="${-m} ${-m} ${r.w + 2 * m} ${r.l + 2 * m}" xmlns="http://www.w3.org/2000/svg">`;
  s += `<rect x="${-m}" y="${-m}" width="${r.w + 2 * m}" height="${r.l + 2 * m}" fill="#FBF7EF"/>`;
  const fl = shade(pal.floor, 0.35);
  s += `<rect x="0" y="0" width="${r.w}" height="${r.l}" fill="${fl}"/>` + (mini ? '' : floorLines(r, shade(pal.floor, 0.15)));
  // paret d'accent: franja de color
  if (p.accWall >= 0) s += `<rect ${bandAttrs(r, p.accWall, 5)} fill="${pal.acc}"/>`;
  // catifes i zones de terra primer
  const order = p.items.slice().sort((a, b) => (b.rug ? 1 : 0) - (a.rug ? 1 : 0) || (b.floor ? 1 : 0) - (a.floor ? 1 : 0));
  for (const it of order) s += itemSvg(it, pal, { mini, err: errs[it.uid], sel: o.sel === it.uid || (o.sel && it.parent === o.sel), edit: o.edit });
  s += wallsSvg(r, false);
  if (o.edit && o.sel) { const it = p.items.find(i => i.uid === o.sel); if (it) s += distSvg(r, it.r, fs); }
  if (!mini) {
    s += cotes(r, m, fs * 1.25);
    // noms dels mobles principals
    for (const it of p.items) {
      if (it.parent || it.rug || it.k === 'planta' || it.k === 'llum' || it.k === 'puf' || it.k === 'mirall') continue;
      const [cx, cy] = [it.r.x + it.r.w / 2, it.r.y + it.r.h / 2];
      const f = Math.min(fs, Math.min(it.r.w, it.r.h) / 4.2, fs);
      if (f < fs * 0.45) continue;
      const nm = it.model ? it.lab : itemName(it), dim = `${Math.round(it.W)}×${Math.round(it.D)}`;
      const fw = Math.min(f, it.r.w / (nm.length * 0.56));   // que el nom no surti del moble
      if (fw < fs * 0.42) continue;
      s += `<g class="planSvgTxt" pointer-events="none" text-anchor="middle"><text x="${cx}" y="${cy}" font-size="${fw}" font-weight="700" fill="#1E2A3B" stroke="#FBF7EF" stroke-width="${fw / 4}" paint-order="stroke">${esc(nm)}</text>
        <text x="${cx}" y="${cy + fw * 1.1}" font-size="${fw * 0.8}" fill="#4A4035" stroke="#FBF7EF" stroke-width="${f / 5}" paint-order="stroke">${dim}</text></g>`;
    }
  }
  return s + '</svg>';
}
// cotes del moble triat fins a cada paret (per saber on posar-lo de debò)
function distSvg(r, b, fs) {
  const c = '#F2650F', f = fs * 0.8, out = [];
  const line = (x1, y1, x2, y2, v, tx, ty) => {
    if (v < 3) return;
    out.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="1.6" stroke-dasharray="5 3"/>
      <text x="${tx}" y="${ty}" font-size="${f}" fill="${c}" text-anchor="middle" class="dist" stroke="#FBF7EF" stroke-width="${f / 4}" paint-order="stroke">${Math.round(v)}</text>`);
  };
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  line(b.x, cy, 0, cy, b.x, b.x / 2, cy - f * 0.3);
  line(b.x + b.w, cy, r.w, cy, r.w - b.x - b.w, (b.x + b.w + r.w) / 2, cy - f * 0.3);
  line(cx, b.y, cx, 0, b.y, cx + f * 1.2, b.y / 2 + f * 0.3);
  line(cx, b.y + b.h, cx, r.l, r.l - b.y - b.h, cx + f * 1.2, (b.y + b.h + r.l) / 2 + f * 0.3);
  return `<g pointer-events="none">${out.join('')}</g>`;
}
function bandAttrs(r, k, d) {
  const b = D.wallBand(D.prep(r), k, 0, k % 2 === 0 ? r.w : r.l, d);
  return `x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}"`;
}
function tfOf(it) {
  const { x, y, W, D: Dd, f } = it;
  return f === 0 ? `translate(${x},${y})` : f === 1 ? `translate(${x + Dd},${y}) rotate(90)` : f === 2 ? `translate(${x + W},${y + Dd}) rotate(180)` : `translate(${x},${y + W}) rotate(270)`;
}
function itemSvg(it, pal, o) {
  const W = it.W, Dd = it.D, c = D.CAT[it.k] || D.CAT.propi, col = matCol(pal, c.m), dk = shade(col, -0.35), ln = '#3A3226';
  const sw = o.mini ? 0.8 : 1.1;
  let g = '';
  const R = (x, y, w, h, fill, rx, extra) => `<rect x="${x}" y="${y}" width="${Math.max(0, w)}" height="${Math.max(0, h)}" rx="${rx || 0}" fill="${fill}" stroke="${ln}" stroke-width="${sw}" ${extra || ''}/>`;
  switch (it.k) {
    case 'llit2': case 'llit1': case 'llitInf': {
      g += R(0, 0, W, Dd, pal.wood, 3) + R(0, 0, W, 9, dk, 2) + R(4, 9, W - 8, Dd - 13, '#FFFFFF', 4);
      g += R(4, Dd * 0.36, W - 8, Dd * 0.64 - 4, pal.tela, 4) + `<line x1="4" y1="${Dd * 0.36 + 14}" x2="${W - 4}" y2="${Dd * 0.36 + 14}" stroke="${shade(pal.tela, -0.25)}" stroke-width="${sw}"/>`;
      const n = it.k === 'llit2' ? 2 : 1, pw = (W - 12 - (n - 1) * 6) / n;
      for (let i = 0; i < n; i++) g += R(6 + i * (pw + 6), 13, pw, 26, '#F7F3EA', 7);
      if (!o.mini) g += R(W * 0.62, Dd * 0.4, W * 0.28, 16, pal.det, 4);
      break;
    }
    case 'tauleta': g += R(0, 0, W, Dd, col, 3) + `<circle cx="${W / 2}" cy="${Dd / 2}" r="${Math.min(W, Dd) * 0.26}" fill="#FFE9B0" stroke="${ln}" stroke-width="${sw}"/>`; break;
    case 'armari': {
      g += R(0, 0, W, Dd, pal.blanc, 1);
      const n = Math.max(1, Math.round(W / 50));
      for (let i = 1; i < n; i++) g += `<line x1="${W * i / n}" y1="${Dd - 6}" x2="${W * i / n}" y2="${Dd}" stroke="${ln}" stroke-width="${sw}"/>`;
      g += `<line x1="3" y1="${Dd / 2}" x2="${W - 3}" y2="${Dd / 2}" stroke="${ln}" stroke-width="${sw * 0.8}" stroke-dasharray="5 4"/>`;
      g += it.alt ? `<line x1="0" y1="${Dd - 3}" x2="${W * 0.55}" y2="${Dd - 3}" stroke="${ln}" stroke-width="${sw * 1.5}"/><line x1="${W * 0.45}" y1="${Dd - 7}" x2="${W}" y2="${Dd - 7}" stroke="${ln}" stroke-width="${sw * 1.5}"/>`
        : `<line x1="2" y1="${Dd - 1.5}" x2="${W - 2}" y2="${Dd - 1.5}" stroke="${ln}" stroke-width="${sw * 1.6}"/>`;
      break;
    }
    case 'comoda': case 'aparador': g += R(0, 0, W, Dd, col, 2) + [0.3, 0.55, 0.8].map(f => `<line x1="4" y1="${Dd * f}" x2="${W - 4}" y2="${Dd * f}" stroke="${dk}" stroke-width="${sw * 0.8}"/>`).join('') + (it.k === 'aparador' && !o.mini ? `<circle cx="${W * 0.3}" cy="${Dd / 2}" r="7" fill="#5E8B5A"/>` : ''); break;
    case 'prestatge': {
      g += R(0, 0, W, Dd, col, 1);
      const cs = [pal.det, pal.acc, shade(pal.wood, -0.3), pal.tela];
      for (let u = 4, i = 0; u < W - 6; u += 7, i++) g += `<rect x="${u}" y="4" width="5" height="${Dd - 10}" fill="${cs[i % 4]}"/>`;
      break;
    }
    case 'escriptori': g += R(0, 0, W, Dd, col, 2) + R(W * 0.32, 4, W * 0.36, 5, '#2B2B2B', 1) + R(W * 0.34, Dd * 0.45, W * 0.32, Dd * 0.22, '#D8D8D8', 1); break;
    case 'cadira': g += R(5, 12, W - 10, Dd - 15, pal.tela, 9) + R(6, 2, W - 12, 9, dk, 4); break;
    case 'cadiraM': g += R(3, 10, W - 6, Dd - 12, col, 5) + R(3, 1, W - 6, 7, dk, 2); break;
    case 'sofa': case 'sofaLlit': case 'butaca': {
      const a = it.k === 'butaca' ? 13 : 15, b = Dd * 0.26;
      g += R(0, 0, W, Dd, pal.tela, 7) + R(0, 0, W, b, shade(pal.tela, -0.18), 6) + R(0, 0, a, Dd, shade(pal.tela, -0.12), 6) + R(W - a, 0, a, Dd, shade(pal.tela, -0.12), 6);
      const n = it.k === 'butaca' ? 1 : Math.max(2, Math.round((W - 2 * a) / 70)), cw = (W - 2 * a) / n;
      for (let i = 0; i < n; i++) g += R(a + i * cw + 1, b + 1, cw - 2, Dd - b - 4, shade(pal.tela, 0.12), 5);
      if (it.k !== 'butaca' && !o.mini) g += R(a + 4, b - 6, 22, 18, pal.det, 5) + R(W - a - 26, b - 6, 22, 18, pal.acc, 5);
      break;
    }
    case 'centre': g += R(0, 0, W, Dd, col, 5) + (o.mini ? '' : R(W * 0.15, Dd * 0.3, W * 0.25, Dd * 0.35, pal.det, 2) + `<circle cx="${W * 0.7}" cy="${Dd / 2}" r="${Dd * 0.16}" fill="#5E8B5A"/>`); break;
    case 'tv': case 'tvPetit': g += R(0, 0, W, Dd, col, 2) + R(W * 0.1, 4, W * 0.8, 5, '#1A1A1A', 1); break;
    case 'taula': case 'taulaPetita': g += R(0, 0, W, Dd, col, it.k === 'taulaPetita' && W === Dd ? W / 2 : 4) + (o.mini ? '' : R(W * 0.2, Dd / 2 - 8, W * 0.6, 16, shade(pal.tela, 0.1), 2)); break;
    case 'llum': g += `<circle cx="${W / 2}" cy="${Dd / 2}" r="${W * 0.45}" fill="#FFE9B0" stroke="${pal.metall}" stroke-width="${sw * 1.4}"/><circle cx="${W / 2}" cy="${Dd / 2}" r="3" fill="${pal.metall}"/>`; break;
    case 'planta': {
      g += `<circle cx="${W / 2}" cy="${Dd / 2}" r="${W * 0.42}" fill="#C98B63" stroke="${ln}" stroke-width="${sw}"/>`;
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g += `<ellipse cx="${W / 2 + Math.cos(a) * W * 0.2}" cy="${Dd / 2 + Math.sin(a) * W * 0.2}" rx="${W * 0.2}" ry="${W * 0.11}" transform="rotate(${i * 60} ${W / 2 + Math.cos(a) * W * 0.2} ${Dd / 2 + Math.sin(a) * W * 0.2})" fill="${i % 2 ? '#5E8B5A' : '#467A48'}"/>`; }
      break;
    }
    case 'caixa': g += R(0, 0, W, Dd, pal.det, 4) + `<line x1="3" y1="${Dd * 0.3}" x2="${W - 3}" y2="${Dd * 0.3}" stroke="${ln}" stroke-width="${sw}"/>`; break;
    case 'banc': g += R(0, 0, W, Dd, pal.tela, 6) + [0.25, 0.5, 0.75].map(f => `<circle cx="${W * f}" cy="${Dd / 2}" r="1.6" fill="${dk}"/>`).join(''); break;
    case 'joc': {
      g += R(0, 0, W, Dd, shade(pal.acc, 0.45), 14, `stroke-dasharray="6 4"`);
      const cs = ['#F2C21B', '#2F7DE1', '#E0393E', '#2FA84F'];
      if (!o.mini) for (let i = 0; i < 4; i++) g += `<circle cx="${W * (0.25 + 0.5 * (i % 2))}" cy="${Dd * (0.25 + 0.5 * (i >> 1))}" r="${Math.min(W, Dd) * 0.1}" fill="${cs[i]}" opacity=".8"/>`;
      break;
    }
    case 'esport': g += R(0, 0, W, Dd, shade(pal.det, 0.45), 6) + [0.2, 0.4, 0.6, 0.8].map(f => `<line x1="4" y1="${Dd * f}" x2="${W - 4}" y2="${Dd * f}" stroke="${shade(pal.det, 0.1)}" stroke-width="${sw}"/>`).join(''); break;
    case 'catifa': g += `<rect x="0" y="0" width="${W}" height="${Dd}" rx="5" fill="${pal.acc}" opacity=".5"/><rect x="7" y="7" width="${W - 14}" height="${Dd - 14}" rx="3" fill="none" stroke="${shade(pal.acc, -0.2)}" stroke-width="${sw * 1.4}" opacity=".7"/>`; break;
    case 'penjar': case 'escombres': {
      g += R(0, 0, W, Dd, it.k === 'penjar' ? shade(pal.blanc, -0.04) : pal.blanc, 1) + `<line x1="4" y1="${Dd / 2}" x2="${W - 4}" y2="${Dd / 2}" stroke="${ln}" stroke-width="${sw * 1.3}"/>`;
      if (it.k === 'penjar') for (let u = 8; u < W - 4; u += 9) g += `<line x1="${u}" y1="${Dd / 2 - 14}" x2="${u + 3}" y2="${Dd / 2 + 14}" stroke="${[pal.det, pal.acc, pal.tela][Math.round(u / 9) % 3]}" stroke-width="${sw * 2.4}"/>`;
      break;
    }
    case 'calaixos': case 'illa': g += R(0, 0, W, Dd, it.k === 'illa' ? col : pal.blanc, 2) + [0.25, 0.5, 0.75].map(f => `<line x1="4" y1="${Dd * f}" x2="${W - 4}" y2="${Dd * f}" stroke="${dk}" stroke-width="${sw * 0.8}"/>`).join(''); break;
    case 'sabater': case 'metall': case 'caixesM': {
      g += R(0, 0, W, Dd, it.k === 'metall' ? '#C9CDD2' : it.k === 'caixesM' ? pal.tela : col, 1);
      if (it.k !== 'caixesM') for (let u = 6, i = 0; u < W - 8; u += 14, i++) g += `<rect x="${u}" y="4" width="10" height="${Dd - 8}" fill="${[pal.det, pal.acc, '#B8A68A'][i % 3]}" opacity=".8"/>`;
      else g += `<line x1="${W / 2}" y1="2" x2="${W / 2}" y2="${Dd - 2}" stroke="${dk}" stroke-width="${sw}"/>`;
      break;
    }
    case 'mirall': g += R(0, 0, W, Dd, '#CFE6F5', 1) + `<line x1="2" y1="${Dd}" x2="${W - 2}" y2="${Dd}" stroke="${pal.metall}" stroke-width="${sw * 2}"/>`; break;
    case 'puf': g += `<ellipse cx="${W / 2}" cy="${Dd / 2}" rx="${W / 2}" ry="${Dd / 2}" fill="${pal.det}" stroke="${ln}" stroke-width="${sw}"/>`; break;
    case 'congelador': g += R(0, 0, W, Dd, '#F4F4F2', 2) + `<line x1="4" y1="${Dd - 4}" x2="${W - 4}" y2="${Dd - 4}" stroke="${ln}" stroke-width="${sw}"/><text x="${W / 2}" y="${Dd / 2 + 4}" font-size="12" text-anchor="middle" fill="#5B9BD5">❄</text>`; break;
    case 'vater': case 'bidet': {
      const cer = '#FBFBFA', t0 = it.k === 'vater' ? Math.min(18, Dd * 0.3) : 4;
      if (it.k === 'vater') g += R(W * 0.04, 0, W * 0.92, t0, cer, 3);
      g += `<ellipse cx="${W / 2}" cy="${t0 + (Dd - t0) / 2}" rx="${W / 2 - 1}" ry="${(Dd - t0) / 2 - 1}" fill="${cer}" stroke="${ln}" stroke-width="${sw}"/>`;
      g += `<ellipse cx="${W / 2}" cy="${t0 + (Dd - t0) * 0.55}" rx="${W * 0.3}" ry="${(Dd - t0) * 0.3}" fill="#E3ECF0" stroke="${ln}" stroke-width="${sw * 0.7}"/>`;
      if (it.k === 'bidet') g += `<circle cx="${W / 2}" cy="${t0 + 5}" r="2.2" fill="${pal.metall}"/>`;
      break;
    }
    case 'pica': {
      g += R(0, 0, W, Dd, col, 2);
      const n = W >= 110 ? 2 : 1, bw = Math.min(W * 0.7 / n, 48);
      for (let i = 0; i < n; i++) {
        const cx = W * (i + 0.5) / n;
        g += `<ellipse cx="${cx}" cy="${Dd * 0.55}" rx="${bw / 2}" ry="${Dd * 0.3}" fill="#FBFBFA" stroke="${ln}" stroke-width="${sw}"/><circle cx="${cx}" cy="${Dd * 0.14}" r="2.4" fill="${pal.metall}"/>`;
      }
      break;
    }
    case 'dutxa': {
      g += R(0, 0, W, Dd, '#F4F6F7', 2);
      for (let u = 10; u < W + Dd; u += 12) g += `<line x1="${Math.max(0, u - Dd)}" y1="${Math.min(Dd, u)}" x2="${Math.min(W, u)}" y2="${Math.max(0, u - W)}" stroke="#D5DEE3" stroke-width="${sw * 0.8}"/>`;
      g += `<circle cx="${W / 2}" cy="${Dd / 2}" r="3.5" fill="none" stroke="#7A8798" stroke-width="${sw}"/>`;
      g += `<line x1="2" y1="${Dd - 2}" x2="${W * 0.6}" y2="${Dd - 2}" stroke="#5B9BD5" stroke-width="${sw * 2.4}"/>`;
      break;
    }
    case 'banyera': {
      g += R(0, 0, W, Dd, '#FBFBFA', 6) + R(7, 7, W - 14, Dd - 14, '#DDEBF2', Math.min(18, Dd / 3));
      g += `<circle cx="${W - 18}" cy="${Dd / 2}" r="3" fill="none" stroke="#7A8798" stroke-width="${sw}"/><circle cx="${W - 6}" cy="${Dd / 2}" r="2.2" fill="${pal.metall}"/>`;
      break;
    }
    case 'rentadora': g += R(0, 0, W, Dd, '#F4F4F2', 3) + `<circle cx="${W / 2}" cy="${Dd / 2}" r="${Math.min(W, Dd) * 0.32}" fill="#DDE8EE" stroke="${ln}" stroke-width="${sw}"/><line x1="4" y1="${Dd - 4}" x2="${W - 4}" y2="${Dd - 4}" stroke="${ln}" stroke-width="${sw}"/>`; break;
    case 'picaC': case 'foc': case 'rentaplats': case 'baix': case 'illaC': {
      const top = shade(pal.wood, 0.15);
      g += R(0, 0, W, Dd, top, 1) + `<line x1="1" y1="${Dd - 3}" x2="${W - 1}" y2="${Dd - 3}" stroke="${shade(pal.blanc, -0.3)}" stroke-width="${sw * 1.6}"/>`;
      if (it.k === 'picaC') {
        const n = W >= 95 ? 2 : 1, bw = Math.min((W - 14) / n - 4, 44);
        for (let i = 0; i < n; i++) { const cx = W * (i + 0.5) / n; g += R(cx - bw / 2, Dd * 0.2, bw, Dd * 0.55, '#DCE3E7', 4); }
        g += `<circle cx="${W / 2}" cy="${Dd * 0.1}" r="2.6" fill="${pal.metall}"/>`;
      } else if (it.k === 'foc') {
        g += R(5, 6, W - 10, Dd - 14, '#2A2C30', 3);
        const n = W >= 75 ? 5 : 4, pts = n === 5 ? [[0.27, 0.32], [0.73, 0.32], [0.27, 0.72], [0.73, 0.72], [0.5, 0.52]] : [[0.3, 0.32], [0.7, 0.32], [0.3, 0.72], [0.7, 0.72]];
        for (const [u, v] of pts) g += `<circle cx="${5 + (W - 10) * u}" cy="${6 + (Dd - 14) * v}" r="${Math.min(W, Dd) * (u === 0.5 ? 0.09 : 0.12)}" fill="none" stroke="#C8473A" stroke-width="${sw * 1.2}"/>`;
      } else if (it.k === 'rentaplats') g += `<rect x="${W * 0.2}" y="${Dd * 0.35}" width="${W * 0.6}" height="${Dd * 0.25}" rx="2" fill="none" stroke="${shade(top, -0.35)}" stroke-width="${sw}"/>`;
      else if (it.k === 'illaC') g += R(6, 6, W - 12, Dd - 12, shade(top, -0.06), 2);
      break;
    }
    case 'nevera': case 'forn': case 'rebost': {
      g += R(0, 0, W, Dd, it.k === 'nevera' ? '#EEF0F1' : pal.blanc, 2) + `<line x1="3" y1="${Dd - 3}" x2="${W - 3}" y2="${Dd - 3}" stroke="${ln}" stroke-width="${sw}"/>`;
      if (it.k === 'nevera') g += `<line x1="${W / 2}" y1="4" x2="${W / 2}" y2="${Dd - 4}" stroke="#B8C2C8" stroke-width="${sw}"/><line x1="4" y1="4" x2="${W - 4}" y2="${Dd - 4}" stroke="#B8C2C8" stroke-width="${sw * 0.8}"/>`;
      else if (it.k === 'forn') g += R(W * 0.15, Dd * 0.25, W * 0.7, Dd * 0.45, '#2A2C30', 2);
      else g += `<line x1="${W / 2}" y1="4" x2="${W / 2}" y2="${Dd - 4}" stroke="${dk}" stroke-width="${sw}"/>`;
      break;
    }
    case 'columna': g += R(0, 0, W, Dd, col, 2) + `<line x1="${W / 2}" y1="3" x2="${W / 2}" y2="${Dd - 3}" stroke="${dk}" stroke-width="${sw}"/>`; break;
    default: g += R(0, 0, W, Dd, col, 2) + `<line x1="0" y1="0" x2="${W}" y2="${Dd}" stroke="${dk}" stroke-width="${sw * 0.7}"/><line x1="${W}" y1="0" x2="0" y2="${Dd}" stroke="${dk}" stroke-width="${sw * 0.7}"/>`;
  }
  let out = `<g transform="${tfOf(it)}" data-uid="${it.uid}" ${o.edit && !it.parent && !it.rug ? 'style="cursor:grab"' : ''}>${g}`;
  if (o.err) out += `<rect x="-2" y="-2" width="${W + 4}" height="${Dd + 4}" fill="rgba(224,57,62,.18)" stroke="#E0393E" stroke-width="2.5" stroke-dasharray="6 3" rx="3"/>`;
  if (o.sel && !it.rug) out += `<rect x="-3" y="-3" width="${W + 6}" height="${Dd + 6}" fill="none" stroke="#F2650F" stroke-width="3" rx="4"/>`;
  return out + '</g>';
}

/* ---------------- edició del plànol ---------------- */
function bindPlanEdit() {
  const svg = $('#plan'), p = cur();
  if (!svg) return;
  const pt = ev => { const q = svg.createSVGPoint(); q.x = ev.clientX; q.y = ev.clientY; return q.matrixTransform(svg.getScreenCTM().inverse()); };
  const parentOf = uid => { const it = p.items.find(i => i.uid === uid); if (!it) return null; return it.parent ? p.items.find(i => i.uid === it.parent) : it; };
  svg.onpointerdown = e => {
    const g = e.target.closest('[data-uid]');
    if (!g) { SEL = null; drawStage(); renderEditBar(); return; }
    let it = parentOf(+g.dataset.uid);
    if (!it || it.rug) {   // una catifa: el moble que la porta
      SEL = null; drawStage(); renderEditBar(); return;
    }
    e.preventDefault();
    SEL = it.uid;
    const p0 = pt(e), x0 = it.x, y0 = it.y;
    const before = JSON.stringify({ props: P.props, pins: P.pins, skip: P.req.skip, extra: P.req.extra });
    const kids = p.items.filter(k => k.parent === it.uid).map(k => [k, k.x, k.y, k.r.x, k.r.y]);
    let moved = false;
    svg.setPointerCapture(e.pointerId);
    drawStage(); renderEditBar();
    const svg2 = $('#plan');
    svg2.setPointerCapture && svg2.setPointerCapture(e.pointerId);
    svg2.onpointermove = ev => {
      const q = pt(ev), dx = q.x - p0.x, dy = q.y - p0.y;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      moved = true;
      it.x = Math.round((x0 + dx) / 5) * 5; it.y = Math.round((y0 + dy) / 5) * 5;
      snap(it);
      const ddx = it.x - x0, ddy = it.y - y0;
      for (const [k, kx, ky, rx, ry] of kids) { k.x = kx + ddx; k.y = ky + ddy; k.r.x = rx + ddx; k.r.y = ry + ddy; }
      const gEl = svg2.querySelector(`[data-uid="${it.uid}"]`); if (gEl) gEl.setAttribute('transform', tfOf(it));
      for (const [k] of kids) { const ke = svg2.querySelector(`[data-uid="${k.uid}"]`); if (ke) ke.setAttribute('transform', tfOf(k)); }
    };
    svg2.onpointerup = svg2.onpointercancel = () => {
      svg2.onpointermove = null;
      if (moved) { UNDO.push(before); pinAll(it); afterEdit(); } else { drawStage(); renderEditBar(); }
    };
  };
}
// enganxa a la paret més propera (si és a menys de 35 cm) i el manté dins
function snap(it) {
  const r = P.room;
  it.r = D.rectWH(it.x, it.y, it.W, it.D, it.f);
  const free = D.CAT[it.k] && (it.k === 'taula' || it.k === 'taulaPetita' || it.k === 'joc' || it.k === 'esport');
  it.r.x = Math.max(0, Math.min(r.w - it.r.w, it.r.x)); it.r.y = Math.max(0, Math.min(r.l - it.r.h, it.r.y));
  it.x = it.r.x; it.y = it.r.y;
  if (free) return;
  const back = [it.r.y, r.w - (it.r.x + it.r.w), r.l - (it.r.y + it.r.h), it.r.x][it.f];
  if (back < 35) { // enganxat a la seva paret
    if (it.f === 0) it.y = 0; else if (it.f === 1) it.x = r.w - it.r.w; else if (it.f === 2) it.y = r.l - it.r.h; else it.x = 0;
    it.r.x = it.x; it.r.y = it.y;
  }
}
function pinAll(moved) {
  const p = cur(), C = D.CONCEPTS[P.sel];
  const pins = P.pins[C.id] = P.pins[C.id] || {};
  for (const it of p.items) if (!it.parent && !it.rug) pins[it.slot] = { x: it.x, y: it.y, f: it.f, si: it.si, user: it === moved || (pins[it.slot] && pins[it.slot].user) };
}
let UNDO = [];
function snapshotUndo() {
  UNDO.push(JSON.stringify({ props: P.props, pins: P.pins, skip: P.req.skip, extra: P.req.extra }));
  if (UNDO.length > 30) UNDO.shift();
}
function undo() {
  const x = UNDO.pop(); if (!x) return;
  const o = JSON.parse(x); P.props = o.props; P.pins = o.pins; P.req.skip = o.skip; P.req.extra = o.extra;
  SEL = null; saveDraft(); CHECK = D.check(P.room, cur().items, P.req.access); renderProps();
}
function afterEdit() {
  // refà la proposta amb tot fixat: recol·loca els fills (tauletes, cadires, catifes) i torna a calcular avisos i preus
  const res = D.generate(P.room, P.req, P.seed, { pins: P.pins, only: P.sel, prev: P.props });
  P.props = res.props; saveDraft();
  const p = cur();
  CHECK = D.check(P.room, p.items, P.req.access);
  renderProps();
}
function renderEditBar() {
  const bar = $('#editBar'); if (!bar) return;
  bar.classList.toggle('on', EDIT && VIEW === '2d');
  if (!EDIT) return;
  const p = cur(), it = SEL && p.items.find(i => i.uid === SEL);
  const C = D.CONCEPTS[P.sel], pins = P.pins[C.id] || {};
  const anyUser = Object.values(pins).some(x => x.user);
  bar.innerHTML = it ? `<b style="margin-right:6px">${esc(it.model ? it.lab : itemName(it))}</b><span class="mutd">${Math.round(it.W)}×${Math.round(it.D)} cm</span><span class="sp"></span>
      ${UNDO.length ? `<button class="btn sm" id="eUndo">↶</button>` : ''}
      <button class="btn sm" id="eRot">⟳ ${t('Gira')}</button>
      ${D.sizesFor(P.req.real, it.k).length > 1 && !it.fixed ? `<button class="btn sm" id="eSmall">－</button><button class="btn sm" id="eBig">＋</button>` : ''}
      <button class="btn sm" id="eDel">🗑️ ${t('Treu')}</button>`
    : `<span class="mutd">${t('Toca un moble per moure\'l, girar-lo o treure\'l.')}</span><span class="sp"></span>
      <button class="btn sm" id="eAdd">＋ ${t('Afegeix')}</button>
      ${anyUser ? `<button class="btn sm" id="eFlow" title="${esc(t('Deixa on són els mobles que has mogut i torna a col·locar la resta'))}">🪄 ${t('Recol·loca la resta')}</button>` : ''}
      ${UNDO.length ? `<button class="btn sm" id="eUndo">↶ ${t('Desfés')}</button>` : ''}
      ${Object.keys(pins).length || (P.req.skip[C.id] || []).length || (P.req.extra[C.id] || []).length ? `<button class="btn sm" id="eReset">↺ ${t("Torna a l'original")}</button>` : ''}`;
  const on = (id, fn) => { const b = $('#' + id); if (b) b.onclick = fn; };
  on('eUndo', undo);
  on('eRot', () => { snapshotUndo(); it.f = (it.f + 1) % 4; const c = [it.r.x + it.r.w / 2, it.r.y + it.r.h / 2]; const nr = D.rectWH(0, 0, it.W, it.D, it.f); it.x = c[0] - nr.w / 2; it.y = c[1] - nr.h / 2; snap(it); pinAll(it); afterEdit(); });
  on('eSmall', () => resize(it, -1)); on('eBig', () => resize(it, 1));
  on('eDel', () => { snapshotUndo(); const sk = P.req.skip[C.id] = P.req.skip[C.id] || []; sk.push(it.slot); P.req.extra[C.id] = (P.req.extra[C.id] || []).filter(e => e.id !== it.slot); delete pins[it.slot]; SEL = null; pinAll(null); afterEdit(); });
  on('eAdd', addItemDlg);
  on('eFlow', () => { snapshotUndo(); for (const k in pins) if (!pins[k].user) delete pins[k]; afterEdit(); toast(t('He tornat a col·locar la resta.')); });
  on('eReset', () => { snapshotUndo(); delete P.pins[C.id]; P.req.skip[C.id] = []; P.req.extra[C.id] = []; SEL = null; afterEdit(); });
}
function resize(it, d) {
  const s = D.sizesFor(P.req.real, it.k), ni = Math.max(0, Math.min(s.length - 1, it.si + d));
  if (ni === it.si) return;
  snapshotUndo();
  const c = [it.r.x + it.r.w / 2, it.r.y + it.r.h / 2];
  it.si = ni; it.W = s[ni][0]; it.D = s[ni][1];
  const nr = D.rectWH(0, 0, it.W, it.D, it.f); it.x = c[0] - nr.w / 2; it.y = c[1] - nr.h / 2; snap(it);
  pinAll(it); afterEdit();
}
function addItemDlg() {
  const ty = P.req.type;
  const ks = ty === 'vestidor' ? ['penjar', 'calaixos', 'sabater', 'mirall', 'puf', 'illa', 'comoda', 'armari', 'prestatge', 'planta', 'llum']
    : ty === 'magatzem' ? ['metall', 'escombres', 'congelador', 'caixesM', 'armari', 'prestatge']
    : ty === 'cuina' ? ['baix', 'rentaplats', 'forn', 'rebost', 'nevera', 'illaC', 'taulaPetita', 'rentadora', 'prestatge', 'planta']
    : MOLLS.includes(ty) ? ['vater', 'pica', 'dutxa', 'banyera', 'bidet', 'rentadora', 'columna', 'prestatge', 'mirall', 'planta']
    : ['armari', 'comoda', 'prestatge', 'escriptori', 'butaca', 'sofa', 'tv', 'taulaPetita', 'aparador', 'caixa', 'planta', 'llum', 'esport', 'joc', 'llit1', 'llit2', 'penjar', 'mirall'];
  dlg(`<h2>${t('Afegeix un moble')}</h2><div class="tiles">${ks.map(k => `<button class="tile" data-k="${k}">${esc(t(D.CAT[k].n))}</button>`).join('')}</div>
    <div class="row end" style="margin-top:12px"><button class="btn" id="dC">${t('Tanca')}</button></div>`, box => {
    $('#dC', box).onclick = dlgClose;
    $$('[data-k]', box).forEach(b => b.onclick = () => {
      const C = D.CONCEPTS[P.sel], ex = P.req.extra[C.id] = P.req.extra[C.id] || [];
      snapshotUndo();
      ex.push({ id: 'x' + Date.now().toString(36), k: b.dataset.k });
      dlgClose();
      // la resta queda on és; el nou busca lloc
      pinAll(null);
      afterEdit();
      const p = cur(), last = ex[ex.length - 1];
      if (!p.items.some(i => i.slot === last.id)) toast(t('No hi he trobat lloc. Treu o mou algun moble i torna-ho a provar.'));
      else toast(t('Fet! Ara el pots moure on vulguis.'));
    });
  });
}

/* ---------------- panell lateral ---------------- */
function renderSide() {
  const p = cur(), box = $('#side');
  const C = D.CONCEPTS[P.sel], S = D.STYLES[p.style];
  const okP = p.pas >= 60 && p.pas !== 80, tight = p.pas === 50 || p.pas === 80;
  box.innerHTML = `
    <div class="row" style="align-items:baseline"><h2 style="margin:0">${'ABC'[P.sel]} · ${esc(t(C.n))}</h2></div>
    <div class="mutd" style="margin:2px 0 12px">${esc(t(C.d))} ${S.ic} ${esc(t(S.n))}.</div>
    <div class="stats">
      <div class="stat"><b>${p.free}%</b><span>${t('terra lliure')}</span></div>
      <div class="stat"><b style="color:${okP ? 'var(--ok)' : tight ? 'var(--warn)' : 'var(--bad)'}">${p.pas ? p.pas + ' cm' : '—'}</b><span>${t('pas mínim')}</span></div>
      <div class="stat"><b>${money(p.total)}</b><span>${t('aprox.')}</span></div>
    </div>
    <div class="tabs">${[['why', t('Per què')], ['col', t('Colors')], ['buy', t('Compra')], ['feines', t('Feines')], ['tips', t('Consells')]].map(([k, n]) => `<button data-tab="${k}" class="${TAB === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    <div id="tabBody"></div>`;
  $$('[data-tab]', box).forEach(b => b.onclick = () => { TAB = b.dataset.tab; renderSide(); });
  const tb = $('#tabBody');
  if (TAB === 'why') tb.innerHTML = whyHtml(p);
  else if (TAB === 'col') {
    const pal = p.pal, rows = [['wall', t('Parets')], ['acc', t("Paret d'accent")], ['floor', t('Terra')], ['wood', t('Fusta')], ['tela', t('Teixits')], ['blanc', t('Armaris')], ['metall', t('Metall')], ['det', t('Detalls')]];
    const st = D.STYLES[p.style], pi = Math.max(0, st.pal.findIndex(x => x.n === pal.n));
    tb.innerHTML = `<div class="fld" style="margin-bottom:8px"><label>${t('Estil')}</label><select id="cSt">${Object.keys(D.STYLES).map(k => `<option value="${k}" ${p.style === k ? 'selected' : ''}>${D.STYLES[k].ic} ${esc(t(D.STYLES[k].n))}</option>`).join('')}</select></div>
      <div class="seg" id="cPal" style="margin-bottom:10px">${st.pal.map((x, i) => `<button data-pi="${i}" class="${pi === i ? 'on' : ''}">${esc(t(x.n))}</button>`).join('')}</div>
      <label class="btn sm" style="margin-bottom:10px">🖼️ ${t('Treu els colors d\'una foto')}<input type="file" accept="image/*" id="cFoto" hidden></label>
      ${pal.foto ? `<span class="mutd"> · ${t('Colors de la teva foto')}</span>` : ''}
      <div class="mutd" style="margin-bottom:8px">${t('Toca un color per copiar-ne el codi i portar-lo a la botiga de pintura.')}</div>
      <div class="pal">${rows.map(([k, n]) => `<button class="sw" data-hex="${pal[k]}"><i style="background:${pal[k]}"></i><span><b>${n}</b><span>${pal[k].toUpperCase()}</span></span></button>`).join('')}</div>
      ${p.accWall >= 0 ? `<p class="mutd">${t("La paret d'accent és la {0}, darrere del moble principal.", WALLS[p.accWall])}</p>` : ''}`;
    $$('[data-hex]', tb).forEach(b => b.onclick = () => copy(b.dataset.hex.toUpperCase()));
    const setPal = (k, i) => { p.style = k; p.pal = D.STYLES[k].pal[i]; saveDraft(); renderProps(); };
    $('#cSt', tb).onchange = e => setPal(e.target.value, 0);
    $$('[data-pi]', tb).forEach(b => b.onclick = () => setPal(p.style, +b.dataset.pi));
    $('#cFoto', tb).onchange = e => X.palFromPhoto(e.target.files[0], pl => { p.pal = pl; saveDraft(); renderProps(); toast(t('Fet! Colors trets de la teva foto.')); });
  } else if (TAB === 'buy') {
    tb.innerHTML = `<table class="buy">${p.buy.map((b, i) => `<tr><td>${b.n > 1 ? b.n + ' × ' : ''}${esc(buyName(b))}<small>${buyDims(b)}</small></td><td class="n">${money(b.price)}${b.model ? `<br><button class="btn sm ghost" data-q="${i}" title="${esc(t('Busca les mides a internet'))}" style="padding:2px 6px">🔎</button>` : ''}</td></tr>`).join('')}
      <tr class="tot"><td>${t('Total aproximat')}</td><td class="n">${money(p.total)}</td></tr></table>
      <p class="mutd">${t('Preus orientatius de botigues de mobles habituals. Busca mobles amb aquestes mides o més petits: amb més grans potser no hi cabran.')}</p>
      <div class="row"><button class="btn sm" id="cpList">📋 ${t('Copia la llista')}</button>${navigator.share ? `<button class="btn sm" id="shList">📤 ${t('Comparteix')}</button>` : ''}</div>
      ${X.paintHtml(P.room, p)}`;
    $('#cpList').onclick = () => copy(listText(p));
    $$('[data-q]', tb).forEach(b => b.onclick = () => searchDims(p.buy[+b.dataset.q].lab));
    if ($('#shList')) $('#shList').onclick = () => navigator.share({ title: t('Llista de la compra'), text: listText(p) }).catch(() => { /* cancel·lat */ });
  } else if (TAB === 'feines') {
    tb.innerHTML = X.tasksHtml(p);
    X.bindTasks(tb, renderSide);
  } else {
    tb.innerHTML = `<ul class="list">${X.sunTips(P.room).map(x => `<li><i>☀️</i><span>${esc(x)}</span></li>`).join('')}${S.tips.map(x => `<li><i>💡</i><span>${esc(t(x))}</span></li>`).join('')}
      ${GENERAL_TIPS.map(x => `<li><i>📏</i><span>${esc(t(x))}</span></li>`).join('')}</ul>
      ${P.room.nord == null || P.room.nord === '' ? `<p class="mutd">${t('Si al pas 1 dius cap on mira la paret A, aquí et diré quin sol entra per cada finestra.')}</p>` : ''}`;
  }
}
const GENERAL_TIPS = ['Abans de comprar, marca el moble al terra amb cinta de pintor i camina-hi al voltant.', 'Deixa 60 cm per passar i 70 cm davant dels armaris i calaixeres.', 'Una catifa ben gran fa que l\'habitació sembli més gran.', 'Si l\'habitació és fosca, pinta el sostre del mateix blanc que la paret més clara.'];
function whyHtml(p) {
  const it = k => t(D.CAT[k] ? D.CAT[k].n : k);
  const li = (cls, ic, txt) => `<li class="${cls}"><i>${ic}</i><span>${esc(txt)}</span></li>`;
  let s = '<ul class="list">';
  // comprovacions
  if (p.pas >= 90) s += li('', '✅', t('Pas de 90 cm fins a tots els mobles: hi passa una cadira de rodes.'));
  else if (p.pas === 80) s += li('w', '⚠️', t('Algun pas és de 80 cm: una cadira de rodes hi passa justa.'));
  else if (p.pas >= 60) s += li('', '✅', t('Pas de 60 cm fins a tots els mobles.'));
  else if (p.pas === 50) s += li('w', '⚠️', t('Algun pas és estret, de 50 cm.'));
  if (p.access && p.gir) s += li('', '✅', t('Hi ha un cercle lliure de 150 cm per girar amb la cadira.'));
  if (P.room.doors.length) s += li('', '✅', t("La porta s'obre sense tocar cap moble."));
  if (P.room.wins.length && !p.warn.some(w => w.k === 'w_tapa_fin')) s += li('', '✅', t('Les finestres queden lliures i s\'hi arriba per obrir-les.'));
  for (const w of p.why) s += li('', '👍', whyText(w));
  for (const w of p.warn) s += li(/falta|sense_pas/.test(w.k) ? 'b' : 'w', '⚠️', warnText(w, it));
  if (CHECK) for (const e of CHECK.errs) { const x = p.items.find(i => i.uid === e.uid); if (x && e.k !== 'w_sense_pas') s += li('b', '⛔', t(ERRS[e.k] || e.k, itemName(x))); }
  return s + '</ul>';
}
const ERRS = { e_fora: '{0} surt de l\'habitació.', e_porta: '{0} no deixa obrir la porta.', e_xoca: '{0} xoca amb un altre moble.', e_finestra: '{0} tapa una finestra.' };
function whyText(w) {
  const M = {
    r_llit_dos: 'Es pot pujar al llit pels dos costats.', r_llit_raco: 'El llit va arrambat a la paret i deixa més terra lliure.',
    r_llit_capcal: 'El capçal recolza en una paret sense finestra: sense corrents d\'aire.', r_llit_centre: 'El llit queda centrat a la paret, amb les tauletes simètriques.',
    r_armari_porta: "L'armari queda a prop de la porta.", r_armari_corr: "Armari de portes corredisses: no hi ha lloc per obrir portes batents.",
    r_esc_lateral: "La finestra queda al costat de l'escriptori: llum natural sense reflexos a la pantalla.", r_esc_davant: "L'escriptori mira cap a la finestra: molta llum.",
    r_sofa_flota: 'El sofà queda separat de la paret i hi ha pas per darrere.', r_tv_mira: 'La TV queda just davant, a {0} cm.',
    r_taula_llum: 'La taula és a prop de la finestra.', r_butaca_llum: 'El racó de lectura és a prop de la finestra, amb un llum de peu.',
    r_planta_llum: 'Les plantes són a prop de la llum.', r_mirall_llum: 'El mirall té llum natural a prop: veus bé els colors.', r_joc: 'La zona de joc queda lliure, lluny de la porta.',
    r_vater_porta: 'El vàter no queda just davant de la porta.', r_vater_baixant: 'El vàter és a prop del desguàs: no cal moure el baixant.',
    r_bidet: 'El bidet va al costat del vàter, a la mateixa paret.', r_dutxa_raco: 'La dutxa va en un racó: menys mampara i més espai.',
    r_banyera_raco: 'La banyera va en un racó.', r_banyera_paret: "La banyera ocupa la paret d'una banda a l'altra: no queden racons bruts.",
    r_pica_mirall: 'Sobre la pica hi ha paret per al mirall.',
    r_pica_fin: 'La pica de la cuina és sota la finestra: llum natural mentre rentes.', r_foc_pica: 'Entre la pica i el foc hi ha taulell per tallar i preparar.',
    r_foc_fum: 'El foc és en una paret amb finestra: és més fàcil treure el fum a fora amb la campana.', r_triangle: 'Pica, foc i nevera fan un triangle de {0} cm: poques passes i sense creuar-se.',
    r_nevera_extrem: "La nevera va a l'extrem de la fila: no talla el taulell.", r_rentaplats: 'El rentaplats és al costat de la pica: comparteixen la presa d\'aigua.',
    r_illa: "L'illa té pas de 100 cm al voltant.",
    r_acc_llit: 'Un costat del llit té 90 cm lliures per passar-hi de la cadira de rodes.', r_acc_vater: 'Al costat del vàter hi ha 80 cm lliures per passar-hi de la cadira de rodes.'
  };
  return t(M[w.k] || w.k, w.tv);
}
function warnText(w, it) {
  const M = {
    w_llit_fin: 'El capçal queda sota una finestra: no hi havia cap altra paret on hi cabés.', w_tapa_fin: '{0} queda una mica davant d\'una finestra.',
    w_rad: '{0} queda davant del radiador: escalfarà menys.', w_esc_esquena: "La finestra queda a l'esquena de l'escriptori: posa-hi una cortina per evitar reflexos.",
    w_tv_fin: 'La TV té una finestra a prop: de dia pot fer reflexos.', w_falta: 'No hi cap: {0}. Prova amb una altra distribució o fes-lo més petit.',
    w_no_hi_cap: 'No hi cabia: {0}.', w_pilar_tv: 'Hi ha un pilar o un obstacle entre el sofà i la TV.', w_sense_entrada: "No hi ha cap porta ni costat obert: no he pogut comprovar per on es passa.", w_tapa_tv: '{0} queda entre el sofà i la TV.', w_sense_pas: 'No es pot arribar bé a: {0}.', w_pas_estret: 'Pas estret fins a: {0}.', w_no_cap_aqui: '{0} no hi cap bé en aquest lloc.',
    w_dutxa_fin: 'La dutxa queda sota la finestra: cal un vidre que no es mulli i ventilar bé.', w_pica_fin: 'La pica queda sota la finestra: el mirall haurà d\'anar a una altra paret.',
    w_vater_lluny: 'El vàter queda lluny del desguàs: caldrà una obra per moure el baixant.',
    w_foc_fin: 'El foc queda sota la finestra: el vent pot apagar el gas i les cortines són perilloses.', w_foc_pica: 'El foc queda massa a prop de la pica: deixa-hi almenys 40 cm de taulell.',
    w_foc_raco: 'El foc queda massa a prop d\'una cantonada: costa moure les paelles.', w_foc_nevera: 'La nevera queda tocant el foc: la calor li fa gastar més.',
    w_triangle: 'Pica, foc i nevera queden massa lluny entre ells: hauràs de caminar molt.', w_cuina_estreta: 'Davant dels mobles de la cuina només hi ha 1 m de pas: va just.',
    w_sense_gir: 'No queda cap cercle lliure de 150 cm per girar amb la cadira de rodes: prova la proposta Espaiosa o treu algun moble.'
  };
  return t(M[w.k] || w.k, it(w.it));
}
function buyName(b) {
  if (b.k === 'llumSostre') return t('Llum de sostre');
  if (b.k === 'pintura') return t('Pintura (dues capes)');
  return t(D.CAT[b.k].n) + (b.alt ? ' · ' + t('portes corredisses') : '');
}
function buyDims(b) {
  if (b.k === 'llumSostre') return t('Llum càlida, 2.700 K');
  if (b.k === 'pintura') return t('{0} pots de 4 l per a {1} m² de paret', b.n, b.m2);
  const lab = b.lab ? ` · ${t(b.lab)}` : '';
  if (D.CAT[b.k].rug) return `${Math.round(b.W)}×${Math.round(b.D)} cm`;
  return `${Math.round(b.W)}×${Math.round(b.D)}×${b.H} cm${lab}`;
}
function listText(p) {
  const C = D.CONCEPTS[P.sel];
  return `${P.name || t(D.ROOMS[P.req.type].n)} · ${t('Proposta')} ${'ABC'[P.sel]} (${t(C.n)})\n` +
    p.buy.map(b => `- ${b.n > 1 ? b.n + ' × ' : ''}${buyName(b)} (${buyDims(b)}): ${money(b.price)}`).join('\n') +
    (P.req.real ? `\n${t('Mides de catàleg: comprova-les a la botiga abans de comprar.')}` : '') +
    `\n${t('Total aproximat')}: ${money(p.total)}\n${t('Colors')}: ${t('Parets')} ${p.pal.wall} · ${t("Paret d'accent")} ${p.pal.acc}\n— Decora · Xoriguer`;
}

/* ---------------- imatge ---------------- */
function exportImage() {
  const p = cur();
  if (VIEW === '3d' && window.Vista3D) { const url = Vista3D.snapshot(); if (url) { shareImg(url); return; } }
  const svg = planSvg(p, {});
  const r = P.room, m = Math.max(r.w, r.l) * 0.1 + 18, sc = 1600 / (Math.max(r.w, r.l) + 2 * m);
  const W = Math.round((r.w + 2 * m) * sc), H = Math.round((r.l + 2 * m) * sc);
  const img = new Image();
  img.onload = () => {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H + 70;
    const x = cv.getContext('2d'); x.fillStyle = '#FBF7EF'; x.fillRect(0, 0, cv.width, cv.height);
    x.drawImage(img, 0, 0, W, H);
    x.fillStyle = '#1E2A3B'; x.font = 'bold 30px system-ui,sans-serif';
    x.fillText(`${P.name || t(D.ROOMS[P.req.type].n)} · ${t('Proposta')} ${'ABC'[P.sel]} · ${t(D.STYLES[p.style].n)}`, 24, H + 44);
    x.fillStyle = '#F2650F'; x.font = 'bold 20px system-ui,sans-serif'; x.textAlign = 'right'; x.fillText('Decora · Xoriguer', W - 24, H + 44);
    shareImg(cv.toDataURL('image/png'));
  };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
async function shareImg(url) {
  const name = (P.name || 'decora').replace(/[^\w\-]+/g, '_') + '-' + 'ABC'[P.sel] + '.png';
  try {
    if (navigator.canShare) {
      const blob = await (await fetch(url)).blob();
      const file = new File([blob], name, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Decora' }); return; }
    }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  toast(t('Imatge desada.'));
}

/* ---------------- habitacions desades ---------------- */
function hasSaved() { return ls.get('dec_rooms', []).length > 0; }
function saveProject() {
  const all = ls.get('dec_rooms', []);
  const i = all.findIndex(x => x.id === P.id);
  const copyP = JSON.parse(JSON.stringify(P)); copyP.saved = Date.now();
  if (i >= 0) all[i] = copyP; else all.unshift(copyP);
  let list = all.slice(0, 60);
  // les fotos dels plànols ocupen molt: si no hi cap, es treuen les de les habitacions més antigues (les mides es queden)
  let ok = ls.set('dec_rooms', list);
  for (let j = list.length - 1; !ok && j >= 0; j--) if (list[j].room.foto && list[j] !== copyP) { delete list[j].room.foto; ok = ls.set('dec_rooms', list); }
  if (!ok && copyP.room.foto) { delete copyP.room.foto; ok = ls.set('dec_rooms', list); }
  toast(ok ? t('Desat a «Les meves habitacions».') : t('No hi ha prou espai per desar. Esborra alguna habitació antiga.'));
}
function savedDlg() {
  const all = ls.get('dec_rooms', []);
  dlg(`<h2>📂 ${t('Les meves habitacions')}</h2>
    ${all.length ? all.map((x, i) => `<div class="saved"><span class="i">${D.ROOMS[x.req.type].ic}</span><div class="t"><b>${esc(x.name || t(D.ROOMS[x.req.type].n))}</b>
      <span class="mutd">${x.room.w}×${x.room.l} cm · ${new Date(x.saved || x.created).toLocaleDateString(LANG)}</span></div>
      <button class="btn sm" data-o="${i}">${t('Obre')}</button><button class="btn sm ghost" data-d="${i}" title="${esc(t('Esborra'))}">🗑️</button></div>`).join('')
      : `<p class="mutd">${t('Encara no has desat cap habitació. Quan tinguis les propostes, toca «Desa».')}</p>`}
    <div class="row" style="margin-top:14px"><button class="btn pri" id="dNew">＋ ${t('Habitació nova')}</button>
      <button class="btn" id="dExp" title="${esc(t("Desa l'habitació actual en un fitxer per passar-la a un altre aparell"))}">📤 ${t('Exporta')}</button>
      <button class="btn" id="dImp">📥 ${t('Importa')}</button>
      <button class="btn" id="dSend" title="${esc(t('Envia l\'habitació actual a un altre aparell amb un codi'))}">📲 ${t('Envia')}</button>
      <button class="btn" id="dRecv">🔢 ${t('Rep amb un codi')}</button><input type="file" id="dFile" accept=".json,.decora,application/json" hidden>
      <span class="sp"></span><button class="btn" id="dC">${t('Tanca')}</button></div>`, box => {
    $('#dExp', box).onclick = exportProject;
    $('#dSend', box).onclick = () => X.send();
    $('#dRecv', box).onclick = () => X.receive();
    $('#dImp', box).onclick = () => $('#dFile', box).click();
    $('#dFile', box).onchange = e => importProject(e.target.files[0]);
    $('#dC', box).onclick = dlgClose;
    $('#dNew', box).onclick = () => { P = newProject(); saveDraft(); dlgClose(); render(); };
    $$('[data-o]', box).forEach(b => b.onclick = () => { P = JSON.parse(JSON.stringify(all[+b.dataset.o])); P.step = P.props ? 3 : 1; saveDraft(); dlgClose(); render(); });
    $$('[data-d]', box).forEach(b => b.onclick = () => {
      const x = all[+b.dataset.d];
      if (!confirm(t('Vols esborrar «{0}»? No es pot desfer.', x.name || t(D.ROOMS[x.req.type].n)))) return;
      all.splice(+b.dataset.d, 1); ls.set('dec_rooms', all); savedDlg();
    });
  });
}

async function exportProject() {
  const name = (P.name || 'habitacio').replace(/[^\w\-]+/g, '_') + '.decora.json';
  const blob = new Blob([JSON.stringify({ decora: 1, versio: APP_VERSION, projecte: P })], { type: 'application/json' });
  try {
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Decora' }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  toast(t('Fitxer desat.'));
}
function importProject(f) {
  if (!f) return;
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const o = JSON.parse(rd.result), q = o && o.projecte && X.neteja(o.projecte);
      if (!q || !q.room || !q.req || !D.ROOMS[q.req.type]) throw new Error('format');
      q.id = Date.now().toString(36); P = q; P.step = P.props ? 3 : 1; saveDraft(); saveProject(); dlgClose(); render();
    } catch (e) { toast(t('Aquest fitxer no és una habitació de Decora.')); }
  };
  rd.readAsText(f);
}

/* ---------------- guia ---------------- */
function guiaDlg() {
  ls.set('dec_guia', 1);
  dlg(`<div class="guia">${GUIA[LANG] || GUIA.ca}</div><div class="row end" style="margin-top:12px"><button class="btn pri" id="gOk">${t('Som-hi!')}</button></div>`, box => {
    $('#gOk', box).onclick = dlgClose;
    $$('[data-g]', box).forEach(b => b.onclick = () => { const e = $('#' + b.dataset.g, box); if (e) e.scrollIntoView({ behavior: 'smooth' }); });
  });
}

/* ---------------- opcions ---------------- */
function optDlg() {
  const cur = ls.get('dec_lang', 'auto');
  dlg(`<h2>⚙️ ${t('Opcions')}</h2>
    <div class="fld"><label>${t('Idioma')}</label><div class="seg" id="oLang">${[['auto', t('Automàtic')], ['ca', 'Català'], ['es', 'Español'], ['fr', 'Français'], ['en', 'English']].map(([k, n]) => `<button data-l="${k}" class="${cur === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
    <div class="row" style="margin-top:10px"><button class="btn" id="oGuia">❓ ${t('Guia: com funciona')}</button></div>
    <h3>${t('Com funciona')}</h3>
    <ul class="list"><li><i>📐</i><span>${t('El motor prova centenars de distribucions i només et proposa les que compleixen les mides: pas de 60 cm, portes que s\'obren, finestres lliures i armaris que es poden obrir.')}</span></li>
    <li><i>🔒</i><span>${t('Tot es fa al teu aparell: sense compte, sense anuncis i sense connexió.')}</span></li>
    <li><i>✏️</i><span>${t('Amb «Edita» pots moure, girar, fer més gran o treure qualsevol moble, i la resta s\'hi adapta.')}</span></li></ul>
    <div class="row" style="margin-top:14px"><button class="btn" id="oUpd">🔄 ${t('Busca actualitzacions')}</button><span class="sp"></span><button class="btn" id="dC">${t('Tanca')}</button></div>
    <p class="mutd" style="text-align:center;margin-top:14px"><b>Decora · Xoriguer</b><br>${t('Versió')} ${APP_VERSION} · ${APP_DATE}<br>${t('Creat per Xoriguer amb IA.')}</p>`, box => {
    $('#dC', box).onclick = dlgClose;
    $('#oGuia', box).onclick = guiaDlg;
    $$('[data-l]', box).forEach(b => b.onclick = () => { ls.set('dec_lang', b.dataset.l); setLang(); optDlg(); render(); });
    $('#oUpd', box).onclick = async () => {
      // programa d'escriptori: ho fa ell (baixa i instal·la la versió nova); al mòbil, XActualitza
      if (window.xoriguerEscriptori && window.xoriguerEscriptori.busca) { window.xoriguerEscriptori.busca(LANG); return; }
      if (window.XActualitza && await window.XActualitza.comprova(true)) return;
      toast(t('A la versió web sempre tens la darrera versió.'));
    };
  });
}

/* ---------------- inici ---------------- */
$('#home').onclick = () => go(1);
$('#bPis').onclick = () => { if (window.Pis) Pis.open(); };
$('#bSaved').onclick = savedDlg;
$('#bOpt').onclick = optDlg;
$('#bGuia').onclick = guiaDlg;
setLang();
render();
if (!ls.get('dec_guia', 0)) setTimeout(guiaDlg, 400);   // la primera vegada, la guia
if (window.XActualitza) try { window.XActualitza.inicia({ app: 'decora', versio: APP_VERSION }); } catch (e) { /* res */ }
if ('serviceWorker' in navigator && location.protocol === 'https:' && !/localhost/.test(location.host) && !window.Capacitor) navigator.serviceWorker.register('sw.js').catch(() => { /* res */ });
window.addEventListener('resize', () => { if (window.Vista3D && VIEW === '3d') Vista3D.resize(); });
