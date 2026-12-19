/* Decora · Xoriguer · extres: compartir les 3 propostes, plànol en PDF a escala, paleta d'una foto, pintura per paret,
   llista de feines, sol segons l'orientació i passar projectes a un altre aparell amb un codi (Firebase).
   Fa servir les funcions d'app.js: $, $$, esc, t, ls, D, P, planSvg, cur, money, toast, dlg, dlgClose, saveDraft, saveProject, render, buyName, buyDims, WALLS, LANG. */
(function () {
'use strict';
const X = {};
const pname = () => P.name || t(D.ROOMS[P.req.type].n);
const fname = s => (s || 'decora').replace(/[^\w\-]+/g, '_');

/* ---------- desar o compartir un fitxer ---------- */
async function shareFile(blob, name, type, text) {
  try {
    const file = new File([blob], name, { type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Decora', text: text || '' }); return true; }
  } catch (e) { if (e && e.name === 'AbortError') return true; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  return false;
}
function svgImg(svg, w, h) {
  return new Promise((ok, ko) => {
    const im = new Image();
    im.onload = () => ok(im); im.onerror = ko;
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace(/<svg /, `<svg width="${w}" height="${h}" `));
  });
}
const toBlob = (cv, type, q) => new Promise(r => cv.toBlob(r, type, q));

/* ---------- 1. les 3 propostes en una imatge, per votar en família ---------- */
X.shareAll = async function () {
  if (!P.props) return;
  const r = P.room, m = Math.max(r.w, r.l) * 0.1 + 18, cw = 640, ch = Math.round(cw * (r.l + 2 * m) / (r.w + 2 * m));
  const W = cw * 3 + 80, H = ch + 230;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  x.fillStyle = '#FBF7EF'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#1E2A3B'; x.font = 'bold 44px system-ui,sans-serif'; x.fillText(`${pname()} · ${t('Quina t\'agrada més?')}`, 30, 64);
  for (let i = 0; i < 3; i++) {
    const p = P.props[i]; if (!p) continue;
    const im = await svgImg(planSvg(p, {}), cw, ch), x0 = 20 + i * (cw + 20);
    x.drawImage(im, x0, 100, cw, ch);
    x.fillStyle = '#F2650F'; x.font = 'bold 54px system-ui,sans-serif'; x.fillText('ABC'[i], x0 + 10, ch + 160);
    x.fillStyle = '#1E2A3B'; x.font = 'bold 30px system-ui,sans-serif'; x.fillText(t(D.CONCEPTS[i].n), x0 + 70, ch + 146);
    x.font = '24px system-ui,sans-serif'; x.fillStyle = '#5A5246';
    x.fillText(`${t(D.STYLES[p.style].n)} · ${money(p.total)} · ${t('terra lliure')} ${p.free}%`, x0 + 70, ch + 180);
  }
  x.fillStyle = '#F2650F'; x.font = 'bold 22px system-ui,sans-serif'; x.textAlign = 'right'; x.fillText('Decora · Xoriguer', W - 24, H - 18);
  const text = t('Quina proposta t\'agrada més per a «{0}»: A, B o C?', pname());
  const blob = await toBlob(cv, 'image/png');
  const shared = await shareFile(blob, fname(P.name) + '-ABC.png', 'image/png', text);
  if (!shared) {
    // sense compartir del sistema: es desa la imatge i s'obre el WhatsApp amb el text (la imatge s'hi adjunta a mà)
    toast(t('Imatge desada. Adjunta-la al WhatsApp que s\'obre.'));
    setTimeout(() => window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank'), 900);
  }
};

/* ---------- 2. plànol en PDF a escala (A4 apaïsat) ---------- */
function pdfJpeg(bytes, pw, ph) {
  const W = 841.89, H = 595.28, enc = new TextEncoder(), parts = [], offs = [];
  let len = 0;
  const add = d => { const b = typeof d === 'string' ? enc.encode(d) : d; parts.push(b); len += b.length; };
  const obj = (n, body, stream) => { offs[n] = len; add(`${n} 0 obj\n${body}\n`); if (stream) { add('stream\n'); add(stream); add('\nendstream\n'); } add('endobj\n'); };
  add('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  obj(4, `<< /Type /XObject /Subtype /Image /Width ${pw} /Height ${ph} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>`, bytes);
  const c = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
  obj(5, `<< /Length ${c.length} >>`, enc.encode(c));
  const xref = len;
  add(`xref\n0 6\n0000000000 65535 f \n${[1, 2, 3, 4, 5].map(n => String(offs[n]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  const out = new Uint8Array(len); let o = 0; for (const b of parts) { out.set(b, o); o += b.length; }
  return out;
}
// cotes de les portes i finestres (a quina distància de la cantonada i quina amplada), fora de les parets
function openingsSvg(r, fs) {
  let s = '';
  const all = r.doors.map(d => [d, '🚪']).concat(r.wins.map(v => [v, (v.sill || 0) <= 15 ? 'B' : 'F']));
  for (const [o, ic] of all) {
    const c = o.pos + o.width / 2, off = 26 + fs * 0.6, txt = `${Math.round(o.pos)} | ${Math.round(o.width)}`;
    const [x, y, rot] = o.wall === 0 ? [c, -off, 0] : o.wall === 2 ? [c, r.l + off + fs * 0.5, 0] : o.wall === 1 ? [r.w + off, c, 90] : [-off, c, -90];
    s += `<text x="${x}" y="${y}" font-size="${fs * 0.62}" text-anchor="middle" fill="#2F6FA8" font-weight="700" ${rot ? `transform="rotate(${rot} ${x} ${y})"` : ''}>${txt}</text>`;
  }
  return s;
}
X.pdfPlan = async function () {
  const p = cur(); if (!p) return;
  toast(t('Preparant el PDF...'));
  const r = P.room, m = Math.max(r.w, r.l) * 0.1 + 18, vbW = r.w + 2 * m, vbH = r.l + 2 * m;
  // escala: la més gran que hi cap (277 × 145 mm de dibuix)
  const sc = [20, 25, 50, 75, 100, 150, 200].find(s => vbW * 10 / s <= 277 && vbH * 10 / s <= 145) || 200;
  const PX = 8, Wmm = 297, Hmm = 210, cv = document.createElement('canvas'); cv.width = Wmm * PX; cv.height = Hmm * PX;
  const x = cv.getContext('2d'), mm = v => v * PX;
  x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, cv.width, cv.height);
  const fs = Math.max(r.w, r.l) / 34;
  const svg = planSvg(p, {}).replace('</svg>', openingsSvg(r, fs) + '</svg>');
  const pw = vbW * 10 / sc, ph = vbH * 10 / sc, ox = 10 + (277 - pw) / 2, oy = 10;
  const im = await svgImg(svg, Math.round(mm(pw)), Math.round(mm(ph)));
  x.drawImage(im, mm(ox), mm(oy), mm(pw), mm(ph));
  // marc i caixetí
  x.strokeStyle = '#1E2A3B'; x.lineWidth = mm(0.4); x.strokeRect(mm(6), mm(6), mm(285), mm(198));
  const yb = 160; x.beginPath(); x.moveTo(mm(6), mm(yb)); x.lineTo(mm(291), mm(yb)); x.stroke();
  x.fillStyle = '#1E2A3B'; x.font = `bold ${mm(5)}px system-ui,sans-serif`;
  x.fillText(`${pname()} · ${t('Proposta')} ${'ABC'[P.sel]} (${t(D.CONCEPTS[P.sel].n)})`, mm(10), mm(yb + 8));
  x.font = `${mm(3.2)}px system-ui,sans-serif`;
  x.fillText(`${r.w} × ${r.l} cm · ${t('alçada')} ${r.h} cm · ${(r.w * r.l / 10000).toLocaleString(LANG, { maximumFractionDigits: 1 })} m² · ${t(D.STYLES[p.style].n)} · ${new Date().toLocaleDateString(LANG)}`, mm(10), mm(yb + 14));
  // barra d'escala d'1 m
  const bar = 1000 / sc; x.fillRect(mm(10), mm(yb + 18), mm(bar), mm(1.2));
  x.fillText(`${t('Escala')} 1:${sc}  ·  1 m`, mm(12 + bar), mm(yb + 19.6));
  x.font = `${mm(2.6)}px system-ui,sans-serif`; x.fillStyle = '#5A5246';
  x.fillText(t('Portes i finestres: distància des de la cantonada | amplada, en cm. Comprova les mides abans de fer obra o encàrrecs.'), mm(10), mm(yb + 25));
  // llista de mobles en columnes
  const list = p.items.filter(i => !i.rug).map(i => `${itemName(i)} ${Math.round(i.W)}×${Math.round(i.D)}×${i.H}`);
  x.fillStyle = '#1E2A3B'; x.font = `${mm(2.7)}px system-ui,sans-serif`;
  list.slice(0, 33).forEach((s, i) => x.fillText('• ' + s, mm(150 + Math.floor(i / 11) * 47), mm(yb + 6 + (i % 11) * 3.6)));
  x.fillStyle = '#F2650F'; x.font = `bold ${mm(3)}px system-ui,sans-serif`; x.fillText('Decora · Xoriguer', mm(10), mm(yb + 36));
  const jb = new Uint8Array(await (await toBlob(cv, 'image/jpeg', 0.92)).arrayBuffer());
  const pdf = pdfJpeg(jb, cv.width, cv.height);
  const shared = await shareFile(new Blob([pdf], { type: 'application/pdf' }), fname(P.name) + '-' + 'ABC'[P.sel] + '-1-' + sc + '.pdf', 'application/pdf');
  if (!shared) toast(t('PDF desat (escala 1:{0}). Imprimeix-lo al 100 %, sense «ajustar a la pàgina».', sc));
};
X._pdfJpeg = pdfJpeg;

/* ---------- 4. paleta treta d'una foto ---------- */
const hex = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
function hsl(c) {
  const [r, g, b] = c.map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  const s = mx === mn ? 0 : l > 0.5 ? (mx - mn) / (2 - mx - mn) : (mx - mn) / (mx + mn);
  let h = 0; if (mx !== mn) h = mx === r ? (g - b) / (mx - mn) + (g < b ? 6 : 0) : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4;
  return { h: h * 60, s, l };
}
function kmeans(px, k) {
  // llavors ben separades: cada una, el color més lluny de les que ja hi ha (així no es perden els colors petits)
  const dd = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  let cs = [px[0].slice()];
  while (cs.length < k) {
    let bi = 0, bd = -1;
    for (let i = 0; i < px.length; i += 3) { let m = 1e9; for (const c of cs) m = Math.min(m, dd(px[i], c)); if (m > bd) { bd = m; bi = i; } }
    if (bd < 150) break;   // ja no hi ha més colors diferents
    cs.push(px[bi].slice());
  }
  k = cs.length;
  let lab = new Array(px.length).fill(0);
  for (let it = 0; it < 12; it++) {
    for (let i = 0; i < px.length; i++) { let bd = 1e9; for (let j = 0; j < k; j++) { const c = cs[j], d = (px[i][0] - c[0]) ** 2 + (px[i][1] - c[1]) ** 2 + (px[i][2] - c[2]) ** 2; if (d < bd) { bd = d; lab[i] = j; } } }
    const sum = cs.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < px.length; i++) { const s = sum[lab[i]]; s[0] += px[i][0]; s[1] += px[i][1]; s[2] += px[i][2]; s[3]++; }
    cs = sum.map((s, j) => s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : cs[j]);
    cs.n = sum.map(s => s[3]);
  }
  return cs.map((c, j) => ({ c, n: cs.n[j], ...hsl(c) })).filter(x => x.n > 0);
}
X.palFromImage = function (im) {
  const cv = document.createElement('canvas'), S = 90; cv.width = S; cv.height = S;
  const g = cv.getContext('2d'); g.drawImage(im, 0, 0, S, S);
  const d = g.getImageData(0, 0, S, S).data, px = [];
  for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2]]);
  const cl = kmeans(px, 7).sort((a, b) => a.l - b.l);
  const white = [255, 255, 255];
  const light = cl[cl.length - 1], dark = cl[0];
  const wall = light.l > 0.86 ? light.c : mix(light.c, white, 0.6);
  const sat = cl.filter(x => x.l > 0.22 && x.l < 0.82).sort((a, b) => b.s * Math.sqrt(b.n) - a.s * Math.sqrt(a.n));
  const acc = sat[0] || cl[Math.floor(cl.length / 2)];
  const det = sat.find(x => Math.abs(x.h - acc.h) > 30 && x !== acc) || { c: mix(acc.c, [0, 0, 0], 0.3) };
  const warm = cl.filter(x => x.l > 0.3 && x.l < 0.78 && x.c[0] >= x.c[2]).sort((a, b) => b.n - a.n);
  const floor = warm[0] || cl[Math.floor(cl.length / 2)];
  const wood = warm[1] || { c: mix(floor.c, [0, 0, 0], 0.18) };
  const tela = cl.filter(x => x.l > 0.45 && x.l < 0.9 && x !== light).sort((a, b) => a.s - b.s)[0] || { c: mix(light.c, floor.c, 0.35) };
  return { n: 'De la teva foto', wall: hex(wall), acc: hex(mix(acc.c, wall, 0.25)), floor: hex(floor.c), wood: hex(wood.c), tela: hex(tela.c),
    blanc: hex(mix(wall, white, 0.5)), metall: hex(dark.l < 0.35 ? dark.c : mix(dark.c, [0, 0, 0], 0.5)), det: hex(det.c), foto: true };
};
X.palFromPhoto = function (file, done) {
  if (!file) return;
  const rd = new FileReader();
  rd.onload = () => { const im = new Image(); im.onload = () => done(X.palFromImage(im)); im.onerror = () => toast(t('No he pogut obrir aquesta imatge.')); im.src = rd.result; };
  rd.readAsDataURL(file);
};

/* ---------- 6. pintura per paret (dues capes, 10 m² per litre) ---------- */
X.paint = function (r, p) {
  const rows = [];
  for (let k = 0; k < 4; k++) {
    const len = k % 2 === 0 ? r.w : r.l;
    let a = len * r.h;
    for (const d of r.doors) if (d.wall === k) a -= d.width * Math.min(210, r.h);
    for (const v of r.wins) if (v.wall === k) { const s = v.sill || 0; a -= v.width * (Math.min(r.h - 15, s > 15 ? s + 120 : 220) - s); }
    for (const o of r.opens || []) if (o.wall === k) a -= o.width * r.h;
    const m2 = Math.max(0, a / 10000), acc = k === p.accWall;
    rows.push({ k, m2, l: m2 * 2 / 10, col: acc ? p.pal.acc : p.pal.wall, acc });
  }
  const tot = {}; for (const w of rows) tot[w.col] = (tot[w.col] || 0) + w.l;
  return { rows, tot };
};
X.paintHtml = function (r, p) {
  const { rows, tot } = X.paint(r, p), f1 = v => v.toLocaleString(LANG, { maximumFractionDigits: 1 });
  const pots = l => { const n4 = Math.floor(l / 4), rest = l - n4 * 4; return rest <= 0.05 ? `${n4} × 4 l` : rest <= 0.75 ? `${n4 ? n4 + ' × 4 l + ' : ''}1 × 0,75 l` : rest <= 2.5 ? `${n4 ? n4 + ' × 4 l + ' : ''}1 × 2,5 l` : `${n4 + 1} × 4 l`; };
  return `<h3>🎨 ${t('Pintura per paret')}</h3><table class="buy">${rows.map(w => `<tr><td><i class="dot" style="background:${w.col}"></i>${t('Paret')} ${WALLS[w.k]}${w.acc ? ' · ' + t('accent') : ''}<small>${f1(w.m2)} m² · ${t('dues capes')}</small></td><td class="n">${f1(w.l)} l</td></tr>`).join('')}
    ${Object.keys(tot).map(c => `<tr class="tot"><td><i class="dot" style="background:${c}"></i>${c}</td><td class="n">${pots(tot[c])}</td></tr>`).join('')}</table>
    <p class="mutd">${t('Ja he descomptat portes i finestres. Amb el codi del color, a qualsevol botiga de pintura te\'l preparen a màquina, de la marca que vulguis.')}</p>`;
};

/* ---------- 7. llista de feines i pressupost real ---------- */
X.tasks = function (p) {
  const { tot } = X.paint(P.room, p);
  const L = Object.keys(tot).map(c => `${c} ${tot[c].toLocaleString(LANG, { maximumFractionDigits: 1 })} l`).join(', ');
  const out = [['buida', t('Buida l\'habitació i protegeix el terra.')], ['forats', t('Tapa forats i esquerdes, i neteja les parets.')], ['pinta', t('Pinta les parets: {0}.', L)]];
  p.buy.forEach(b => out.push(['b:' + b.key, t('Compra') + ': ' + (b.n > 1 ? b.n + ' × ' : '') + buyName(b), b]));
  out.push(['cinta', t('Marca a terra amb cinta de pintor on va cada moble (mira el plànol).')], ['munta', t('Munta els mobles.')], ['col', t('Col·loca-ho tot i treu la cinta.')]);
  return out;
};
X.tasksHtml = function (p) {
  const C = D.CONCEPTS[P.sel].id, F = (P.feines = P.feines || {})[C] = (P.feines[C] || { fet: {}, preu: {} });
  const ts = X.tasks(p), done = ts.filter(x => F.fet[x[0]]).length;
  const spent = Object.keys(F.preu).reduce((a, k) => a + (+F.preu[k] || 0), 0);
  return `<div class="stats" style="margin-bottom:10px"><div class="stat"><b>${done}/${ts.length}</b><span>${t('fet')}</span></div><div class="stat"><b>${money(p.total)}</b><span>${t('previst')}</span></div><div class="stat"><b style="color:${spent > p.total ? 'var(--bad)' : 'var(--ok)'}">${money(spent)}</b><span>${t('gastat')}</span></div></div>
    <ul class="list tasks">${ts.map(([k, txt, b]) => `<li class="${F.fet[k] ? 'fet' : ''}"><label><input type="checkbox" data-tk="${esc(k)}" ${F.fet[k] ? 'checked' : ''}><span>${esc(txt)}${b ? `<small> · ${t('previst')} ${money(b.price)}</small>` : ''}</span></label>
      ${b ? `<input class="preu" data-tp="${esc(k)}" inputmode="decimal" placeholder="${esc(t('€ real'))}" value="${F.preu[k] != null ? esc(F.preu[k]) : ''}">` : ''}</li>`).join('')}</ul>`;
};
X.bindTasks = function (box, rerender) {
  const C = D.CONCEPTS[P.sel].id, F = P.feines[C];
  $$('[data-tk]', box).forEach(c => c.onchange = () => { F.fet[c.dataset.tk] = c.checked; saveDraft(); rerender(); });
  $$('[data-tp]', box).forEach(i => i.onchange = () => { const v = parseFloat(String(i.value).replace(',', '.')); if (isFinite(v)) F.preu[i.dataset.tp] = v; else delete F.preu[i.dataset.tp]; saveDraft(); rerender(); });
};

/* ---------- 5. el sol: orientació, posició a cada hora i consells ---------- */
const RAD = Math.PI / 180, LAT = 41.4;
// alçada i azimut (des del nord, en sentit horari) per a l'hora del rellotge; dates de Catalunya (UTC+1, i +2 a l'estiu)
X.sunPos = function (date, hour) {
  const y0 = new Date(date.getFullYear(), 0, 0), n = Math.floor((date - y0) / 864e5);
  const m = date.getMonth(), summer = m > 2 && m < 10;
  const sol = hour - (summer ? 2 : 1) + 2 / 15;              // hora solar (longitud ~2° E)
  const dec = 23.44 * Math.sin(RAD * 360 / 365 * (284 + n)) * RAD, H = 15 * (sol - 12) * RAD, phi = LAT * RAD;
  const alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)) + Math.PI;
  return { alt: alt / RAD, az: (az / RAD + 360) % 360 };
};
// vector al pla (x a la dreta, z cap a la paret C) d'un rumb, si la paret A mira cap a «nord» graus
X.dirOf = (bearing, nordA) => { const rel = (bearing - nordA) * RAD; return [Math.sin(rel), -Math.cos(rel)]; };
const RUMBS = [['', '—'], ['0', 'Nord'], ['45', 'Nord-est'], ['90', 'Est'], ['135', 'Sud-est'], ['180', 'Sud'], ['225', 'Sud-oest'], ['270', 'Oest'], ['315', 'Nord-oest']];
X.rumbs = RUMBS;
X.sunTips = function (r) {
  if (r.nord == null || r.nord === '') return [];
  const out = [];
  for (let k = 0; k < 4; k++) {
    if (!r.wins.some(v => v.wall === k)) continue;
    const b = ((+r.nord + 90 * k) % 360 + 360) % 360, sec = Math.round(b / 90) % 4;   // 0 N, 1 E, 2 S, 3 O
    out.push(t(['La finestra de la paret {0} mira al nord: llum suau i constant, bona per treballar i pintar.', 'La finestra de la paret {0} mira a l\'est: sol al matí. Ideal per despertar-se; posa-hi cortines si dorms fins tard.',
      'La finestra de la paret {0} mira al sud: sol gairebé tot el dia a l\'hivern i poc a l\'estiu (és el millor).', 'La finestra de la paret {0} mira a l\'oest: sol fort a la tarda. Posa-hi persiana o cortina i no hi posis la TV de cara.'][sec], WALLS[k]));
  }
  return out;
};

/* ---------- projecte que ve de fora (fitxer importat o «Rep amb un codi»): l'ha pogut escriure qualsevol ----------
   Els textos van a innerHTML i a atributs entre cometes dobles: es treuen < > " ` (els noms es veuen igual, sense aquests signes). */
X.neteja = function neteja(v, d = 0) {
  if (d > 40) return null;
  if (typeof v === 'string') return v.replace(/[<>"`]/g, '');
  if (Array.isArray(v)) return v.map(x => neteja(x, d + 1));
  if (v && typeof v === 'object') {
    const o = {};
    for (const k of Object.keys(v)) if (k !== '__proto__' && !/[<>"`]/.test(k)) o[k] = neteja(v[k], d + 1);
    return o;
  }
  return typeof v === 'number' || typeof v === 'boolean' ? v : null;
};

/* ---------- 10. passar el projecte a un altre aparell amb un codi ---------- */
const DB = 'https://botifarra-d71cc-default-rtdb.europe-west1.firebasedatabase.app/decora';
const ALF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
async function dbFetch(code, opt) {
  const res = await fetch(`${DB}/${code}.json`, opt);
  if (res.status === 401 || res.status === 403) throw new Error('regla');
  if (!res.ok) throw new Error('xarxa');
  return res.json();
}
X.send = async function () {
  const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), v => ALF[v % ALF.length]).join('');
  const q = JSON.parse(JSON.stringify(P));
  let s = JSON.stringify(q);
  if (s.length > 2400000 && q.room.foto) { delete q.room.foto; s = JSON.stringify(q); }
  dlg(`<h2>📲 ${t('Envia a un altre aparell')}</h2><p class="mutd">${t('Enviant...')}</p>`);
  try {
    await dbFetch(code, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ p: s, t: Date.now() }) });
    dlg(`<h2>📲 ${t('Envia a un altre aparell')}</h2><p>${t('A l\'altre aparell, obre Decora → 📂 → «Rep amb un codi» i escriu:')}</p>
      <div class="codi">${code}</div><p class="mutd">${t('El codi serveix una sola vegada: quan l\'altre aparell el rep, s\'esborra.')}</p>
      <div class="row end"><button class="btn" id="cCp">📋 ${t('Copia')}</button><button class="btn pri" id="cOk">${t('Tanca')}</button></div>`, b => {
      $('#cCp', b).onclick = () => copy(code); $('#cOk', b).onclick = dlgClose;
    });
  } catch (e) { netErr(e); }
};
X.receive = function () {
  dlg(`<h2>📥 ${t('Rep amb un codi')}</h2><div class="fld"><label>${t('Codi de 6 lletres')}</label><input id="cIn" maxlength="6" autocapitalize="characters" style="text-transform:uppercase;font-size:22px;letter-spacing:4px"></div>
    <div class="row end" style="margin-top:12px"><button class="btn ghost" id="cNo">${t('Tanca')}</button><button class="btn pri" id="cGo">${t('Rep')}</button></div>`, b => {
    $('#cNo', b).onclick = dlgClose;
    $('#cGo', b).onclick = async () => {
      const code = $('#cIn', b).value.trim().toUpperCase();
      if (!/^[A-Z2-9]{6}$/.test(code)) { toast(t('El codi té 6 lletres o números.')); return; }
      try {
        const o = await dbFetch(code);
        if (!o || !o.p) { toast(t('Aquest codi no existeix o ja s\'ha fet servir.')); return; }
        const q = X.neteja(JSON.parse(o.p));
        if (!q.room || !q.req || !D.ROOMS[q.req.type]) throw new Error('format');
        q.id = Date.now().toString(36); P = q; P.step = P.props ? 3 : 1; saveDraft(); saveProject();
        dbFetch(code, { method: 'DELETE' }).catch(() => { /* res */ });
        dlgClose(); render(); toast(t('Rebut i desat a «Les meves habitacions».'));
      } catch (e) { netErr(e); }
    };
  });
};
function netErr(e) {
  dlg(`<h2>⚠️ ${t('No s\'ha pogut connectar')}</h2><p>${e && e.message === 'regla' ? t('El servidor encara no accepta els projectes de Decora. Mentrestant, fes servir «📤 Exporta» i «📥 Importa».') : t('Comprova la connexió a internet i torna-ho a provar.')}</p>
    <div class="row end"><button class="btn pri" id="eOk">${t('Tanca')}</button></div>`, b => { $('#eOk', b).onclick = dlgClose; });
}
window.X = X;
})();
