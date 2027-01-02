/* Decora · Xoriguer · de la foto d'un plànol a les mides (sense IA: l'usuari ressegueix).
   1 Foto (carregar i endreçar), 2 Escala (dos punts i la distància real), 3 Habitació (rectangle), 4 Portes, finestres i pilars.
   Tot en píxels de la foto (ja girada); k = cm per píxel. Fa servir $, $$, esc, t, dlg, dlgClose, toast, P, invalidate, saveDraft, render d'app.js. */
(function () {
'use strict';
const MAXPX = 1400;
let S = null;   // estat de l'eina

function open() {
  S = { step: 0, src: null, iw: 0, ih: 0, rot: 0, sa: null, sb: null, cm: '', ra: null, rb: null, feats: [], tool: 'door', pend: null };
  if (P.room.foto && P.room.foto.src) {
    // es pot tornar a obrir l'última foto i continuar
    const f = P.room.foto;
    Object.assign(S, { src: f.src, iw: f.iw, ih: f.ih, rot: f.rot || 0, sa: f.sa, sb: f.sb, cm: f.cm || '', ra: f.ra, rb: f.rb, feats: (f.feats || []).slice(), step: 1 });
  }
  draw();
}

/* ---------- carregar i reduir la foto ---------- */
function load(file) {
  if (!file) return;
  const rd = new FileReader();
  rd.onload = () => {
    const im = new Image();
    im.onload = () => {
      const k = Math.min(1, MAXPX / Math.max(im.width, im.height));
      const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      setImg(c.toDataURL('image/jpeg', 0.72), c.width, c.height);
      S.rot = 0; defaults(); draw();
    };
    im.onerror = () => toast(t('No he pogut obrir aquesta imatge.'));
    im.src = rd.result;
  };
  rd.readAsDataURL(file);
}
function setImg(src, w, h) { S.src = src; S.iw = w; S.ih = h; }
function defaults() {
  const { iw, ih } = S;
  S.sa = [iw * 0.3, ih * 0.5]; S.sb = [iw * 0.7, ih * 0.5];
  S.ra = [iw * 0.2, ih * 0.2]; S.rb = [iw * 0.8, ih * 0.8];
  S.feats = []; S.pend = null;
}
// girar 90° de debò (els píxels), perquè la foto no surti del marc
function rot90(dir) {
  const im = new Image();
  im.onload = () => {
    const c = document.createElement('canvas'); c.width = im.height; c.height = im.width;
    const g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2); g.rotate(dir * Math.PI / 2); g.drawImage(im, -im.width / 2, -im.height / 2);
    setImg(c.toDataURL('image/jpeg', 0.72), c.width, c.height); defaults(); draw();
  };
  im.src = S.src;
}

/* ---------- càlculs ---------- */
const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function kcm() { const c = cm(S.cm), d = S.sa && S.sb ? d2(S.sa, S.sb) : 0; return c > 0 && d > 5 ? c / d : 0; }
function rect() { const [ax, ay] = S.ra, [bx, by] = S.rb; return { x1: Math.min(ax, bx), y1: Math.min(ay, by), x2: Math.max(ax, bx), y2: Math.max(ay, by) }; }
const r5 = v => Math.max(0, Math.round(v / 5) * 5);
function nearestWall(p) {
  const r = rect(), dd = [Math.abs(p[1] - r.y1), Math.abs(p[0] - r.x2), Math.abs(p[1] - r.y2), Math.abs(p[0] - r.x1)];
  return dd.indexOf(Math.min(...dd));
}
// element de paret (porta, finestra...) a partir de dos punts: {wall, pos, width} en cm
function wallFeat(a, b, wall) {
  const r = rect(), k = kcm(), along = wall % 2 === 0 ? [a[0], b[0]] : [a[1], b[1]], o = wall % 2 === 0 ? r.x1 : r.y1;
  const len = (wall % 2 === 0 ? r.x2 - r.x1 : r.y2 - r.y1) * k;
  let pos = (Math.min(...along) - o) * k, w = Math.abs(along[1] - along[0]) * k;
  pos = Math.max(0, Math.min(len - 30, pos)); w = Math.max(30, Math.min(len - pos, w));
  return { wall, pos: r5(pos), width: r5(w) };
}
function toRoom() {
  const r = rect(), k = kcm();
  const room = { w: r5((r.x2 - r.x1) * k), l: r5((r.y2 - r.y1) * k), doors: [], wins: [], obs: [], opens: [] };
  for (const f of S.feats) {
    if (f.t === 'obs') {
      const x1 = Math.max(r.x1, Math.min(f.a[0], f.b[0])), y1 = Math.max(r.y1, Math.min(f.a[1], f.b[1]));
      const x2 = Math.min(r.x2, Math.max(f.a[0], f.b[0])), y2 = Math.min(r.y2, Math.max(f.a[1], f.b[1]));
      if (x2 > x1 && y2 > y1) room.obs.push({ x: r5((x1 - r.x1) * k), y: r5((y1 - r.y1) * k), w: Math.max(5, r5((x2 - x1) * k)), h: Math.max(5, r5((y2 - y1) * k)), kind: 'pilar' });
      continue;
    }
    const wf = wallFeat(f.a, f.b, f.wall);
    if (f.t === 'door') room.doors.push(Object.assign(wf, { open: 'in' }));
    else if (f.t === 'win') room.wins.push(Object.assign(wf, { sill: 90 }));
    else if (f.t === 'balc') room.wins.push(Object.assign(wf, { sill: 0 }));
    else room.opens.push(wf);
  }
  return room;
}

/* ---------- dibuix ---------- */
const STEPS = ['Foto', 'Escala', 'Habitació', 'Portes i finestres'];
const TOOLS = [['door', '🚪', 'Porta'], ['win', '🪟', 'Finestra'], ['balc', '🌤️', 'Balconera'], ['obs', '🧱', 'Pilar'], ['open', '↔️', 'Costat obert']];
const FCOL = { door: '#8A5A2B', win: '#2F80C8', balc: '#58B2E8', open: '#F2650F', obs: '#55606E' };
function imgG(id) { return `<g ${id ? `id="${id}"` : ''} transform="rotate(${S.rot} ${S.iw / 2} ${S.ih / 2})"><image href="${S.src}" width="${S.iw}" height="${S.ih}" preserveAspectRatio="none"/></g>`; }
function overlay() {
  const u = Math.max(S.iw, S.ih) / 100;   // mida dels punts i les línies segons la foto
  let s = '';
  const handle = (id, p, col) => `<circle data-h="${id}" cx="${p[0]}" cy="${p[1]}" r="${u * 2.2}" fill="${col}" fill-opacity=".35" stroke="${col}" stroke-width="${u * 0.45}"/><circle cx="${p[0]}" cy="${p[1]}" r="${u * 0.35}" fill="${col}" pointer-events="none"/>`;
  if (S.step === 1) {
    s += `<line x1="${S.sa[0]}" y1="${S.sa[1]}" x2="${S.sb[0]}" y2="${S.sb[1]}" stroke="#F2650F" stroke-width="${u * 0.5}" stroke-dasharray="${u * 1.5} ${u}"/>`;
    s += handle('sa', S.sa, '#F2650F') + handle('sb', S.sb, '#F2650F');
  }
  if (S.step >= 2) {
    const r = rect(), k = kcm();
    s += `<rect x="${r.x1}" y="${r.y1}" width="${r.x2 - r.x1}" height="${r.y2 - r.y1}" fill="rgba(242,101,15,.10)" stroke="#F2650F" stroke-width="${u * 0.5}"/>`;
    const lab = (x, y, tx) => `<text x="${x}" y="${y}" font-size="${u * 3.2}" text-anchor="middle" dominant-baseline="middle" fill="#fff" stroke="#1E2A3B" stroke-width="${u * 0.8}" paint-order="stroke" font-weight="800">${tx}</text>`;
    s += lab((r.x1 + r.x2) / 2, r.y1 + u * 3.5, 'A') + lab(r.x2 - u * 3.5, (r.y1 + r.y2) / 2, 'B') + lab((r.x1 + r.x2) / 2, r.y2 - u * 3.5, 'C') + lab(r.x1 + u * 3.5, (r.y1 + r.y2) / 2, 'D');
    if (k) s += lab((r.x1 + r.x2) / 2, (r.y1 + r.y2) / 2, `${r5((r.x2 - r.x1) * k)} × ${r5((r.y2 - r.y1) * k)} cm`);
    if (S.step === 2) s += handle('ra', S.ra, '#F2650F') + handle('rb', S.rb, '#F2650F');
  }
  if (S.step === 3) {
    const r = rect();
    for (const f of S.feats) {
      if (f.t === 'obs') { s += `<rect x="${Math.min(f.a[0], f.b[0])}" y="${Math.min(f.a[1], f.b[1])}" width="${Math.abs(f.b[0] - f.a[0])}" height="${Math.abs(f.b[1] - f.a[1])}" fill="${FCOL.obs}" fill-opacity=".6" stroke="#fff" stroke-width="${u * 0.3}"/>`; continue; }
      const al = f.wall % 2 === 0 ? [f.a[0], f.b[0]] : [f.a[1], f.b[1]], p = [Math.min(...al), Math.max(...al)];
      const [x1, y1, x2, y2] = f.wall === 0 ? [p[0], r.y1, p[1], r.y1] : f.wall === 2 ? [p[0], r.y2, p[1], r.y2] : f.wall === 1 ? [r.x2, p[0], r.x2, p[1]] : [r.x1, p[0], r.x1, p[1]];
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${FCOL[f.t]}" stroke-width="${u * 1.6}" stroke-linecap="round" ${f.t === 'open' ? `stroke-dasharray="${u * 2} ${u * 1.4}"` : ''}/>`;
    }
    if (S.pend) s += `<circle cx="${S.pend[0]}" cy="${S.pend[1]}" r="${u * 1.3}" fill="${FCOL[S.tool]}" stroke="#fff" stroke-width="${u * 0.4}"/>`;
  }
  return s;
}
function hint() {
  return [
    t('Fes una foto del plànol ben de cara (o tria una imatge). Si surt torta, endreça-la.'),
    t('Mou els dos punts taronja als extrems d\'una paret que tingui la mida escrita, i escriu-la. Com més llarga, més precís.'),
    t('Mou els dos punts a les cantonades de l\'habitació (per dins de les parets). La paret A és la de dalt.'),
    t('Tria què vols marcar i toca dos punts: on comença i on acaba (el pilar, dues cantonades).')
  ][S.step];
}
function featName(f) { const tl = TOOLS.find(x => x[0] === f.t); return tl[1] + ' ' + t(tl[2]) + (f.t === 'obs' ? '' : ' · ' + t('Paret') + ' ' + 'ABCD'[f.wall]); }
function draw() {
  const st = S.step, ok = !!S.src;
  const steps = STEPS.map((n, i) => `<span class="fst ${i === st ? 'on' : i < st ? 'fet' : ''}"><b>${i + 1}</b>${esc(t(n))}</span>`).join('');
  let ctl = '';
  if (st === 0) ctl = `<div class="row"><label class="btn pri">📷 ${t('Tria o fes la foto')}<input type="file" accept="image/*" id="fFile" hidden></label>
      ${ok ? `<button class="btn sm" id="fL">⟲ 90°</button><button class="btn sm" id="fR">⟳ 90°</button>` : ''}</div>
      ${ok ? `<div class="fld" style="margin-top:8px"><label>${t('Endreça')} (${S.rot}°)</label><input type="range" id="fRot" min="-10" max="10" step="0.5" value="${S.rot}"></div>` : ''}`;
  else if (st === 1) ctl = `<div class="fld"><label>${t('Mida real entre els dos punts')}</label><div class="u"><input id="fCm" inputmode="decimal" value="${esc(S.cm)}" placeholder="350"><span>cm</span></div></div>`;
  else if (st === 3) ctl = `<div class="row">${TOOLS.map(([k, ic, n]) => `<button class="btn sm ${S.tool === k ? 'on' : ''}" data-tool="${k}">${ic} ${esc(t(n))}</button>`).join('')}</div>
      <div id="fList">${S.feats.map((f, i) => `<span class="chip">${esc(featName(f))} <button data-del="${i}" title="${esc(t('Treure'))}">✕</button></span>`).join('') || `<span class="mutd">${t('Encara no has marcat res.')}</span>`}</div>`;
  const next = st < 3 ? `<button class="btn pri" id="fNext" ${!ok ? 'disabled' : ''}>${t('Següent')} →</button>` : `<button class="btn pri" id="fDone">✔ ${t('Fes servir aquestes mides')}</button>`;
  dlg(`<h2>📐 ${t('Des d\'una foto del plànol')}</h2>
    <div class="fsteps">${steps}</div>
    <div class="hint" style="margin:8px 0">${esc(hint())}</div>
    ${ok ? `<div id="fStage"><svg id="fSvg" viewBox="0 0 ${S.iw} ${S.ih}" xmlns="http://www.w3.org/2000/svg">${imgG('fImgG')}<g id="fOv">${overlay()}</g></svg><div id="fLoupe"></div></div>` : ''}
    <div style="margin-top:10px">${ctl}</div>
    <div class="row end" style="margin-top:12px"><button class="btn ghost" id="fBack">${st ? '← ' + t('Enrere') : t('Tanca')}</button><span class="sp"></span>${next}</div>`, box => {
    box.classList.add('wide');
    bind(box);
  });
}
function redrawOv() { const g = $('#fOv'); if (g) g.innerHTML = overlay(); }

/* ---------- interacció ---------- */
function bind(box) {
  const file = $('#fFile', box); if (file) file.onchange = e => load(e.target.files[0]);
  if ($('#fL', box)) $('#fL', box).onclick = () => rot90(-1);
  if ($('#fR', box)) $('#fR', box).onclick = () => rot90(1);
  if ($('#fRot', box)) $('#fRot', box).oninput = e => { S.rot = +e.target.value; const g = $('#fImgG'); if (g) g.setAttribute('transform', `rotate(${S.rot} ${S.iw / 2} ${S.ih / 2})`); $('#fRot', box).previousElementSibling.textContent = `${t('Endreça')} (${S.rot}°)`; };
  if ($('#fCm', box)) $('#fCm', box).oninput = e => { S.cm = e.target.value; };
  $$('[data-tool]', box).forEach(b => b.onclick = () => { S.tool = b.dataset.tool; S.pend = null; draw(); });
  $$('[data-del]', box).forEach(b => b.onclick = () => { S.feats.splice(+b.dataset.del, 1); draw(); });
  $('#fBack', box).onclick = () => { if (S.step) { S.step--; S.pend = null; draw(); } else dlgClose(); };
  if ($('#fNext', box)) $('#fNext', box).onclick = () => {
    if (S.step === 1 && !kcm()) { toast(t('Escriu la mida real entre els dos punts.')); return; }
    if (S.step === 2) { const r = rect(), k = kcm(); if ((r.x2 - r.x1) * k < 100 || (r.y2 - r.y1) * k < 100) { toast(t('L\'habitació ha de fer com a mínim 1 m per banda.')); return; } }
    S.step++; draw();
  };
  if ($('#fDone', box)) $('#fDone', box).onclick = apply;
  const svg = $('#fSvg', box); if (!svg) return;
  const pt = ev => { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); return [Math.max(0, Math.min(S.iw, q.x)), Math.max(0, Math.min(S.ih, q.y))]; };
  let drag = null, down = null;
  svg.onpointerdown = e => {
    e.preventDefault();
    try { svg.setPointerCapture(e.pointerId); } catch (_) {}
    const h = e.target.closest && e.target.closest('[data-h]');
    if (h) { drag = h.dataset.h; loupe(S[drag]); return; }
    down = [e.clientX, e.clientY];
  };
  svg.onpointermove = e => {
    if (!drag) return;
    S[drag] = pt(e); redrawOv(); loupe(S[drag]);
  };
  svg.onpointerup = svg.onpointercancel = e => {
    if (drag) { drag = null; loupe(null); return; }
    if (!down || S.step !== 3) { down = null; return; }
    const moved = Math.hypot(e.clientX - down[0], e.clientY - down[1]); down = null;
    if (moved > 10) return;
    tap(pt(e));
  };
}
function tap(p) {
  if (!S.pend) { S.pend = p; redrawOv(); return; }
  const a = S.pend; S.pend = null;
  if (S.tool === 'obs') { if (Math.abs(a[0] - p[0]) > 2 && Math.abs(a[1] - p[1]) > 2) S.feats.push({ t: 'obs', a, b: p }); }
  else S.feats.push({ t: S.tool, a, b: p, wall: nearestWall(a) });
  draw();
}
// lupa: la zona del voltant del punt, 3 vegades més gran (fa servir la mateixa foto amb <use>, no la copia)
function loupe(p) {
  const L = $('#fLoupe'); if (!L) return;
  if (!p) { L.style.display = 'none'; return; }
  const R = Math.max(S.iw, S.ih) / 16, u = Math.max(S.iw, S.ih) / 100;
  if (!$('svg', L)) L.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg"><rect width="${S.iw}" height="${S.ih}" fill="#fff"/><use href="#fImgG"/><use href="#fOv"/>
    <line id="lx" stroke="#E0393E" stroke-width="${u * 0.15}"/><line id="ly" stroke="#E0393E" stroke-width="${u * 0.15}"/></svg>`;
  const sv = $('svg', L);
  sv.setAttribute('viewBox', `${p[0] - R} ${p[1] - R} ${2 * R} ${2 * R}`);
  const lx = $('#lx', sv), ly = $('#ly', sv);
  lx.setAttribute('x1', p[0] - R); lx.setAttribute('x2', p[0] + R); lx.setAttribute('y1', p[1]); lx.setAttribute('y2', p[1]);
  ly.setAttribute('y1', p[1] - R); ly.setAttribute('y2', p[1] + R); ly.setAttribute('x1', p[0]); ly.setAttribute('x2', p[0]);
  L.style.display = 'block';
  // la lupa, a la cantonada contrària del dit
  const left = p[0] > S.iw / 2;
  L.style.left = left ? '8px' : 'auto'; L.style.right = left ? 'auto' : '8px';
}
function apply() {
  const room = toRoom(), r = P.room;
  Object.assign(r, { w: room.w, l: room.l, doors: room.doors, wins: room.wins, obs: room.obs, opens: room.opens });
  const rc = rect();
  r.foto = { src: S.src, iw: S.iw, ih: S.ih, rot: S.rot, x1: rc.x1, y1: rc.y1, k: kcm(), sa: S.sa, sb: S.sb, cm: S.cm, ra: S.ra, rb: S.rb, feats: S.feats };
  invalidate(); saveDraft(); dlgClose(); P.step = 1; render();
  toast(t('Fet! Repassa les mides i les portes; la foto queda de fons.'));
  if (!room.doors.length && !room.opens.length) setTimeout(() => toast(t('No has marcat cap porta: afegeix-la a sota.')), 2600);
}
window.FotoPla = { open, _toRoom: () => toRoom(), _S: () => S };
})();
