/* Decora · Xoriguer · la planta: diverses habitacions desades, posades una al costat de l'altra, connectades per portes,
   amb 3D de tota la planta (casa de nines), passejada entre habitacions i visita guiada.
   Cada habitació continua sent un projecte normal (dec_rooms); la planta només en guarda la posició: dec_pis = {name, rooms: [{id, x, y}]}.
   x, y = cantonada interior (paret A / paret D) en cm. Entre dues habitacions hi ha una paret de GAP cm.
   Fa servir les funcions d'app.js: $, $$, esc, t, ls, D, P, planSvg, saveDraft, saveProject, render, toast, bindJoy. */
(function () {
'use strict';
const GAP = 10, SNAP = 35, RADP = 22;
let PIS = null, VW = '2d', NITP = false;

const load = () => { PIS = ls.get('dec_pis', null) || { name: '', rooms: [] }; };
const save = () => ls.set('dec_pis', PIS);
const projs = () => ls.get('dec_rooms', []);
const rname = pr => pr.name || t(D.ROOMS[pr.req.type].n);
const propOf = pr => (pr.props && pr.props[pr.sel || 0]) || { pal: D.STYLES.nordic.pal[0], items: [], accWall: -1, style: 'nordic' };
function entries() {
  const all = projs();
  return PIS.rooms.map(r => ({ r, pr: all.find(x => x.id === r.id) })).filter(e => e.pr).map(e => {
    const g = rotN(e.pr.room, propOf(e.pr), e.r.rot || 0);
    return Object.assign(e, { room: g.room, p: g.p });
  });
}
const box = e => ({ x: e.r.x, y: e.r.y, w: e.room.w, l: e.room.l });

/* ---------- girar una habitació 90° en sentit horari: (x, y) -> (l - y, x); la paret k passa a ser la k+1 ---------- */
function rotWall(o, w, l) {
  const k = o.wall, pos = k === 1 || k === 3 ? l - o.pos - o.width : o.pos;
  return Object.assign({}, o, { wall: (k + 1) % 4, pos });
}
const rotRect = (r, l) => ({ x: l - r.y - r.h, y: r.x, w: r.h, h: r.w });
function rot1(room, p) {
  const w = room.w, l = room.l;
  const nr = Object.assign({}, room, { w: l, l: w, doors: room.doors.map(d => rotWall(d, w, l)), wins: room.wins.map(d => rotWall(d, w, l)),
    rads: (room.rads || []).map(d => rotWall(d, w, l)), opens: (room.opens || []).map(d => rotWall(d, w, l)), aigua: (room.aigua || []).map(d => rotWall(d, w, l)),
    obs: (room.obs || []).map(o => Object.assign({}, o, (q => ({ x: q.x, y: q.y, w: q.w, h: q.h }))(rotRect({ x: +o.x, y: +o.y, w: +o.w, h: +o.h }, l)))) });
  delete nr.foto;
  const items = p.items.map(it => { const r = rotRect(it.r, l); return Object.assign({}, it, { r, x: r.x, y: r.y, f: (it.f + 1) % 4 }); });
  return { room: nr, p: Object.assign({}, p, { items, accWall: p.accWall >= 0 ? (p.accWall + 1) % 4 : -1 }) };
}
function rotN(room, p, n) { let g = { room, p }; for (let i = 0; i < ((n % 4) + 4) % 4; i++) g = rot1(g.room, g.p); return g; }

/* ---------- portes entre habitacions ---------- */
// obertures (portes i costats oberts) d'una habitació a la paret k, en coordenades de la planta al llarg de l'eix
function opens(e, k) {
  const b = box(e), off = k % 2 === 0 ? b.x : b.y, out = [];
  for (const d of e.room.doors) if (d.wall === k) out.push({ o: d, kind: 'door', s: [off + d.pos, off + d.pos + d.width] });
  for (const d of e.room.opens || []) if (d.wall === k) out.push({ o: d, kind: 'open', s: [off + d.pos, off + d.pos + d.width] });
  return out;
}
const ovl = (a, b) => [Math.max(a[0], b[0]), Math.min(a[1], b[1])];
// A a l'esquerra (o a dalt) de B: paret wa d'A contra paret wb de B
function pairConns(A, B, out) {
  const a = box(A), b = box(B);
  for (const [wa, wb, gap, axis] of [[1, 3, b.x - (a.x + a.w), 'y'], [2, 0, b.y - (a.y + a.l), 'x']]) {
    if (gap < -2 || gap > 30) continue;
    const share = axis === 'y' ? ovl([a.y, a.y + a.l], [b.y, b.y + b.l]) : ovl([a.x, a.x + a.w], [b.x, b.x + b.w]);
    if (share[1] - share[0] < 30) continue;
    const edge = axis === 'y' ? a.x + a.w : a.y + a.l;
    const oa = opens(A, wa).filter(o => ovl(o.s, share)[1] - ovl(o.s, share)[0] >= 30);
    const ob = opens(B, wb).filter(o => ovl(o.s, share)[1] - ovl(o.s, share)[0] >= 30), used = new Set();
    for (const x of oa) {
      const m = ob.find(y => !used.has(y) && ovl(x.s, y.s)[1] - ovl(x.s, y.s)[0] >= 30);
      if (m) { used.add(m); out.push({ A, B, axis, edge, gap, ok: true, s: ovl(x.s, m.s), kind: x.kind }); }
      else out.push({ A, B, axis, edge, gap, ok: false, src: A, dst: B, dstWall: wb, op: x, s: ovl(x.s, share), kind: x.kind });
    }
    for (const y of ob) if (!used.has(y)) out.push({ A, B, axis, edge, gap, ok: false, src: B, dst: A, dstWall: wa, op: y, s: ovl(y.s, share), kind: y.kind });
  }
}
function conns(es) {
  const out = [];
  for (let i = 0; i < es.length; i++) for (let j = 0; j < es.length; j++) if (i !== j) pairConns(es[i], es[j], out);
  return out;
}
// pas per caminar d'una habitació a l'altra (rectangle de la planta)
function passOf(c) {
  const s1 = c.s[0] + 12, s2 = c.s[1] - 12;
  if (s2 <= s1) return null;
  const a = c.edge - RADP - 8, w = c.gap + 2 * RADP + 16;
  return c.axis === 'y' ? { x: a, y: s1, w, h: s2 - s1 } : { x: s1, y: a, w: s2 - s1, h: w };
}
// afegir a l'altra habitació la porta que falta i refer-ne les propostes
function connect(c) {
  const all = projs(), pr = all.find(x => x.id === c.dst.pr.id); if (!pr) return;
  const b = box(c.dst), off = c.dstWall % 2 === 0 ? b.x : b.y;
  const len = c.dstWall % 2 === 0 ? b.w : b.l;
  const pos = Math.max(0, Math.round(c.s[0] - off)), width = Math.min(len - pos, Math.round(c.s[1] - c.s[0]));
  // de la vista girada a l'habitació tal com està desada
  let nd = { wall: c.dstWall, pos, width }, w = c.dst.room.w, l = c.dst.room.l;
  for (let i = 0; i < (4 - (c.dst.r.rot || 0) % 4) % 4; i++) { nd = rotWall(nd, w, l); [w, l] = [l, w]; }
  if (c.kind === 'open') { pr.room.opens = pr.room.opens || []; pr.room.opens.push(nd); }
  else { const o = c.op.o.open || 'in'; pr.room.doors.push(Object.assign(nd, { open: o === 'in' ? 'out' : o === 'out' ? 'in' : 'slide' })); }
  if (pr.props) {
    // els mobles que no tapen la porta nova es queden on són (també els retocs fets a mà)
    const dz = D.prep(pr.room).doorZ, ov = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const pins = {};
    D.CONCEPTS.forEach((C, ci) => { const pp = pr.props[ci]; if (!pp) return; pins[C.id] = {};
      for (const it of pp.items) if (!it.parent && !it.rug && !dz.some(z => ov(z, it.r))) pins[C.id][it.slot] = { x: it.x, y: it.y, f: it.f, si: it.si, user: true }; });
    pr.pins = pins;
    pr.props = D.generate(pr.room, pr.req, pr.seed || 1, { pins }).props;
  }
  ls.set('dec_rooms', all);
  if (P.id === pr.id) { P = JSON.parse(JSON.stringify(pr)); saveDraft(); }
  toast(t('Fet! He posat la porta a «{0}»; els mobles que la tapaven han canviat de lloc.', rname(pr)));
  renderPis();
}
// on s'entra a la planta: una porta que no dona a cap altra habitació
function entrance(es, cs) {
  for (const e of es) for (const d of e.room.doors) {
    const b = box(e), off = d.wall % 2 === 0 ? b.x : b.y, s = [off + d.pos, off + d.pos + d.width];
    const inner = cs.some(c => (c.A === e || c.B === e) && ovl(c.s, s)[1] - ovl(c.s, s)[0] > 20);
    if (inner) continue;
    const m = d.pos + d.width / 2, dd = 45, R = e.room;
    let x, z;
    if (d.wall === 0) { x = m; z = dd; } else if (d.wall === 2) { x = m; z = R.l - dd; } else if (d.wall === 1) { x = R.w - dd; z = m; } else { x = dd; z = m; }
    return { e, x: x + b.x, z: z + b.y, yaw: Math.atan2(R.l / 2 - z, R.w / 2 - x) };
  }
  const e = es[0], b = box(e);
  return { e, x: b.x + b.w / 2, z: b.y + b.l / 2, yaw: 0 };
}
// ordre de la visita: per les portes, començant per l'entrada
function tourOrder(es, cs, first) {
  const seen = new Set([first]), q = [first];
  for (let h = 0; h < q.length; h++) for (const c of cs) if (c.ok) {
    const o = c.A === q[h] ? c.B : c.B === q[h] ? c.A : null;
    if (o && !seen.has(o)) { seen.add(o); q.push(o); }
  }
  for (const e of es) if (!seen.has(e)) q.push(e);   // les que no estan connectades, al final (si s'hi pot arribar)
  return q;
}

/* ---------- pantalla ---------- */
function openPis() { load(); VW = '2d'; renderPis(); window.scrollTo({ top: 0 }); }
function renderPis() {
  if (window.Vista3D) Vista3D.stop();
  $('#steps').innerHTML = '';
  const es = entries(), cs = conns(es), all = projs();
  const inPis = new Set(PIS.rooms.map(r => r.id));
  const free = all.filter(x => !inPis.has(x.id));
  const half = cs.filter(c => !c.ok), okc = cs.filter(c => c.ok);
  const okList = []; for (const c of okc) if (!okList.some(x => (x.A === c.B && x.B === c.A) || (x.A === c.A && x.B === c.B))) okList.push(c);
  $('#app').innerHTML = `
  <div id="pisView">
    <div class="card" id="pisSide">
      <h2>🏠 ${t('La meva planta')}</h2>
      <div class="fld"><label>${t('Nom (opcional)')}</label><input id="pisName" value="${esc(PIS.name)}" placeholder="${esc(t('Per exemple: el pis de Gràcia'))}"></div>
      <h3>${t('Habitacions')}</h3>
      <div id="pisRooms">${es.map((e, i) => `<div class="saved"><span class="i">${D.ROOMS[e.pr.req.type].ic}</span><div class="t"><b>${esc(rname(e.pr))}</b><span class="mutd">${e.room.w}×${e.room.l} cm</span></div>
        <button class="btn sm" data-rot="${i}" title="${esc(t('Gira-la 90°'))}">⟳</button><button class="btn sm" data-open="${i}" title="${esc(t('Obre-la per canviar-la'))}">✏️</button><button class="btn sm ghost" data-rm="${i}" title="${esc(t('Treu-la de la planta'))}">✕</button></div>`).join('')
        || `<p class="mutd">${t('Encara no hi ha cap habitació a la planta.')}</p>`}</div>
      <div class="row" style="margin-top:8px">
        ${free.length ? `<select id="pisAddSel">${free.map(x => `<option value="${x.id}">${D.ROOMS[x.req.type].ic} ${esc(rname(x))} · ${x.room.w}×${x.room.l}</option>`).join('')}</select><button class="btn pri sm" id="pisAdd">＋ ${t('Afegeix')}</button>` : ''}
        ${P.props && !inPis.has(P.id) ? `<button class="btn sm" id="pisAddCur">＋ ${t('Afegeix l\'habitació actual')}</button>` : ''}
      </div>
      ${!all.length ? `<div class="hint" style="margin-top:8px">${t('Primer fes les habitacions i desa-les amb «💾 Desa»; aquí les podràs posar juntes.')}</div>` : ''}
      <h3>${t('Portes entre habitacions')}</h3>
      <div id="pisConns">${okList.map(c => `<div class="pconn ok">✅ ${esc(rname(c.A.pr))} ↔ ${esc(rname(c.B.pr))}</div>`).join('')}
        ${half.map((c, i) => `<div class="pconn"><span>⚠️ ${t('La porta de «{0}» dona a «{1}», però allà no hi és.', esc(rname(c.src.pr)), esc(rname(c.dst.pr)))}</span><button class="btn sm pri" data-con="${i}">🔗 ${t('Connecta')}</button></div>`).join('')}
        ${!cs.length ? `<p class="mutd">${t('Arrossega les habitacions perquè es toquin per la paret on tenen la porta.')}</p>` : ''}</div>
    </div>
    <div>
      <div id="stage">
        <div id="stageBar">
          <div class="seg" style="flex:none"><button data-pv="2d" class="${VW === '2d' ? 'on' : ''}">${t('Plànol')}</button><button data-pv="3d" class="${VW === '3d' ? 'on' : ''}">3D</button></div>
          <span class="sp"></span>
          ${VW === '3d' ? `<button class="btn sm" id="pNit" title="${esc(t('Dia o nit'))}">${NITP ? '☀️' : '🌙'}</button>` : ''}
          <button class="btn sm pri" id="pTour" ${es.length ? '' : 'disabled'}>🚶 ${t('Visita guiada')}</button>
        </div>
        <div id="canvasBox"></div>
      </div>
      <div class="row noprint" style="margin-top:10px"><button class="btn ghost" id="pisBack">← ${t('Torna a l\'habitació')}</button></div>
    </div>
  </div>`;
  $('#pisName').oninput = e => { PIS.name = e.target.value.slice(0, 60); save(); };
  $$('[data-rm]').forEach(b => b.onclick = () => { PIS.rooms.splice(PIS.rooms.indexOf(es[+b.dataset.rm].r), 1); save(); renderPis(); });
  $$('[data-rot]').forEach(b => b.onclick = () => { const r = es[+b.dataset.rot].r; r.rot = ((r.rot || 0) + 1) % 4; save(); renderPis(); });
  $$('[data-open]').forEach(b => b.onclick = () => { P = JSON.parse(JSON.stringify(es[+b.dataset.open].pr)); P.step = P.props ? 3 : 1; saveDraft(); render(); });
  if ($('#pisAdd')) $('#pisAdd').onclick = () => addRoom($('#pisAddSel').value);
  if ($('#pisAddCur')) $('#pisAddCur').onclick = () => { saveProject(); addRoom(P.id); };
  $$('[data-con]').forEach(b => b.onclick = () => connect(half[+b.dataset.con]));
  $$('[data-pv]').forEach(b => b.onclick = () => { VW = b.dataset.pv; renderPis(); });
  if ($('#pNit')) $('#pNit').onclick = () => { NITP = !NITP; Vista3D.night(NITP); $('#pNit').textContent = NITP ? '☀️' : '🌙'; };
  $('#pTour').onclick = () => startTour(es, cs);
  $('#pisBack').onclick = () => render();
  if (VW === '3d') show3d(es, cs, false); else draw2d(es, cs);
}
function addRoom(id) {
  const all = projs(), pr = all.find(x => x.id === id); if (!pr) return;
  const es = entries();
  let x = 0, y = 0;
  if (es.length) { x = Math.max(...es.map(e => e.r.x + e.room.w)) + GAP; y = Math.min(...es.map(e => e.r.y)); }
  PIS.rooms.push({ id, x, y }); save(); renderPis();
  toast(t('Arrossega-la fins que toqui l\'habitació del costat: s\'hi enganxa sola.'));
}

/* ---------- plànol de la planta ---------- */
function draw2d(es, cs) {
  const bx = $('#canvasBox');
  if (!es.length) { bx.innerHTML = `<div class="pisEmpty">${t('Afegeix habitacions des de la llista.')}</div>`; return; }
  const bb = { x1: Math.min(...es.map(e => e.r.x)), y1: Math.min(...es.map(e => e.r.y)), x2: Math.max(...es.map(e => e.r.x + e.room.w)), y2: Math.max(...es.map(e => e.r.y + e.room.l)) };
  const M = 180, vb = [bb.x1 - M, bb.y1 - M, bb.x2 - bb.x1 + 2 * M, bb.y2 - bb.y1 + 2 * M], fs = Math.max(vb[2], vb[3]) / 40;
  let s = `<svg id="pisSvg" viewBox="${vb.join(' ')}" xmlns="http://www.w3.org/2000/svg"><rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="#FBF7EF"/>`;
  for (let gx = Math.floor(vb[0] / 100) * 100; gx < vb[0] + vb[2]; gx += 100) s += `<line x1="${gx}" y1="${vb[1]}" x2="${gx}" y2="${vb[1] + vb[3]}" stroke="#EFE6D6" stroke-width="1"/>`;
  for (let gy = Math.floor(vb[1] / 100) * 100; gy < vb[1] + vb[3]; gy += 100) s += `<line x1="${vb[0]}" y1="${gy}" x2="${vb[0] + vb[2]}" y2="${gy}" stroke="#EFE6D6" stroke-width="1"/>`;
  es.forEach((e, i) => {
    const R = e.room, p = e.p;
    let inner = planSvg(p, { mini: true, room: R }).replace(/<svg id="" /, `<svg x="-14" y="-14" width="${R.w + 28}" height="${R.l + 28}" `).replace(/<rect x="-14" y="-14"[^>]*fill="#FBF7EF"\/>/, '');
    const bad = es.some((o, j) => j !== i && e.r.x < o.r.x + o.room.w && o.r.x < e.r.x + R.w && e.r.y < o.r.y + o.room.l && o.r.y < e.r.y + R.l);
    s += `<g data-r="${i}" transform="translate(${e.r.x},${e.r.y})" style="cursor:grab">${inner}
      ${bad ? `<rect x="-6" y="-6" width="${R.w + 12}" height="${R.l + 12}" fill="rgba(224,57,62,.15)" stroke="#E0393E" stroke-width="4" stroke-dasharray="12 6"/>` : ''}
      <g class="planSvgTxt"><rect x="${R.w / 2 - fs * 4.5}" y="${R.l / 2 - fs * 1.1}" width="${fs * 9}" height="${fs * 2.2}" rx="${fs * 0.6}" fill="rgba(30,42,59,.78)"/>
      <text x="${R.w / 2}" y="${R.l / 2 + fs * 0.36}" font-size="${fs}" text-anchor="middle" fill="#F6EFE2" font-weight="700">${esc(D.ROOMS[e.pr.req.type].ic + ' ' + rname(e.pr)).slice(0, 26)}</text></g></g>`;
  });
  for (const c of cs) {
    const m = (c.s[0] + c.s[1]) / 2, a = c.edge + c.gap / 2, [cx, cy] = c.axis === 'y' ? [a, m] : [m, a];
    s += `<g class="planSvgTxt"><circle cx="${cx}" cy="${cy}" r="${fs * 0.9}" fill="${c.ok ? '#3FA866' : '#F2650F'}" stroke="#fff" stroke-width="3"/><text x="${cx}" y="${cy + fs * 0.35}" font-size="${fs}" text-anchor="middle" fill="#fff" font-weight="800">${c.ok ? '✓' : '!'}</text></g>`;
  }
  bx.innerHTML = s + '</svg>';
  bindDrag($('#pisSvg'), es);
}
function bindDrag(svg, es) {
  const pt = ev => { const q = svg.createSVGPoint(); q.x = ev.clientX; q.y = ev.clientY; return q.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.onpointerdown = e => {
    const g = e.target.closest('[data-r]'); if (!g) return;
    e.preventDefault();
    try { svg.setPointerCapture(e.pointerId); } catch (_) {}
    const i = +g.dataset.r, en = es[i], p0 = pt(e), o0 = [en.r.x, en.r.y];
    g.style.cursor = 'grabbing';
    svg.onpointermove = ev => {
      const p = pt(ev);
      const [nx, ny] = snap(es, i, o0[0] + p.x - p0.x, o0[1] + p.y - p0.y);
      en.r.x = nx; en.r.y = ny; g.setAttribute('transform', `translate(${nx},${ny})`);
    };
    svg.onpointerup = svg.onpointercancel = () => { svg.onpointermove = null; svg.onpointerup = null; en.r.x = Math.round(en.r.x); en.r.y = Math.round(en.r.y); save(); renderPis(); };
  };
}
// s'enganxa a les parets de les altres habitacions (amb el gruix de la paret entre mig) i s'alinea amb les seves vores
function snap(es, i, x, y) {
  const me = es[i].room;
  let bx = [SNAP, x], by = [SNAP, y];
  for (let j = 0; j < es.length; j++) if (j !== i) {
    const o = es[j], w = o.room.w, l = o.room.l;
    for (const c of [o.r.x + w + GAP, o.r.x - GAP - me.w, o.r.x, o.r.x + w - me.w]) if (Math.abs(c - x) < bx[0]) bx = [Math.abs(c - x), c];
    for (const c of [o.r.y + l + GAP, o.r.y - GAP - me.l, o.r.y, o.r.y + l - me.l]) if (Math.abs(c - y) < by[0]) by = [Math.abs(c - y), c];
  }
  return [bx[0] < SNAP ? bx[1] : Math.round(x / 5) * 5, by[0] < SNAP ? by[1] : Math.round(y / 5) * 5];
}

/* ---------- 3D, passejada i visita guiada ---------- */
function show3d(es, cs, walkOn, tourOn) {
  const bx = $('#canvasBox');
  if (!es.length) { bx.innerHTML = `<div class="pisEmpty">${t('Afegeix habitacions des de la llista.')}</div>`; return; }
  bx.innerHTML = `<canvas id="v3d"></canvas>` + (walkOn
    ? `<div class="v3help top" id="pisLab">${t('Visita guiada')}</div><div id="joy" title="${esc(t('Camina'))}"><span></span></div><button class="btn sm" id="pStop" style="position:absolute;right:10px;top:10px">✕ ${t('Surt')}</button>`
    : `<div class="v3help">${t('Arrossega per girar · pessiga o roda per apropar')}</div>`);
  const list = es.map(e => ({ room: e.room, p: e.p, ox: e.r.x, oz: e.r.y }));
  const pass = cs.filter(c => c.ok).map(passOf).filter(Boolean);
  const ent = entrance(es, cs);
  const go = () => {
    if (!(window.Vista3D && window.THREE)) { setTimeout(go, 60); return; }
    Vista3D.showMany($('#v3d'), list, { floor: true, pass, start: { x: ent.x, z: ent.z, yaw: ent.yaw } });
    Vista3D.night(NITP);
    if (walkOn) {
      Vista3D.walk(true); bindJoy();
      $('#pStop').onclick = () => { VW = '3d'; renderPis(); };
      if (tourOn) {
        const order = tourOrder(es, cs, ent.e);
        const targets = order.map(e => ({ x: e.r.x + e.room.w / 2, z: e.r.y + e.room.l / 2, name: D.ROOMS[e.pr.req.type].ic + ' ' + rname(e.pr) }));
        const lab = $('#pisLab');
        lab.textContent = '📍 ' + targets[0].name;
        Vista3D.tour(targets, {
          onRoom: n => { if (lab) lab.textContent = '📍 ' + n; },
          onEnd: stopped => { if (lab) lab.textContent = stopped ? t('Ara camines tu: W A S D, fletxes o el botó taronja') : t('Fi de la visita. Pots continuar caminant.'); }
        });
      }
    }
  };
  go();
}
function startTour(es, cs) {
  if (!es.length) return;
  VW = '3d';
  renderPis();
  show3d(es, cs, true, true);
  $('#stage').scrollIntoView({ block: 'start', behavior: 'smooth' });
}
window.addEventListener('resize', () => { if ($('#pisView') && window.Vista3D) Vista3D.resize(); });
window.Pis = { open: openPis, _conns: () => conns(entries()), _entries: entries, _rotN: rotN };
})();
