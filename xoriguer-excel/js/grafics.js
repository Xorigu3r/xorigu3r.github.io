// Gràfics senzills (barres, barres horitzontals, línies, àrea i formatge) dibuixats directament a la graella.
// Es refan sols quan canvien les dades. Model: { id, tipus, rang:{r1,c1,r2,c2}, titol, tl:{c,r}, mida:{w,h} }.
// En desar a .xlsx van com a imatge (perquè l'Excel de Microsoft també els vegi) i la definició, al full amagat de Xoriguer.
import { MAXC, esErr, Codi } from './formules.js';
import { valorCel, formata } from './graella.js';

export const COLORS = ['#F2850F', '#3B82C4', '#3FA66B', '#C9457A', '#8A63D2', '#E3B505', '#2BAA9D', '#D0563B', '#5C6F8A', '#9BC53D'];
export const TIPUS = [['barres', 'Columnes'], ['barresH', 'Barres'], ['linies', 'Línies'], ['area', 'Àrea'], ['formatge', 'Formatge'], ['anell', 'Anell']];

/** Sèries del rang: si la 1a columna és text, són les etiquetes; si la 1a fila és text, els noms de les sèries. */
export function dadesDe(f, q) {
  const val = (r, c) => { const k = r * MAXC + c, cel = f.cel.get(k); if (!cel) return null; const v = valorCel(f, k, cel); return esErr(v) ? null : v instanceof Codi ? v.text : v; };
  const text = (r, c) => { const k = r * MAXC + c, cel = f.cel.get(k); return cel ? formata(valorCel(f, k, cel), cel.z) : ''; };
  let r1 = q.r1, c1 = q.c1;
  const r2 = Math.min(q.r2, f.ext.r), c2 = Math.min(q.c2, f.ext.c);
  // capçalera: alguna cel·la de la 1a fila (menys la 1a) és text
  let teCap = false;
  for (let c = c1 + 1; c <= c2; c++) if (typeof val(r1, c) === 'string') teCap = true;
  if (c1 === c2 && typeof val(r1, c1) === 'string') teCap = true;
  // etiquetes: la 1a columna és text (o dates) i hi ha més columnes
  let teEtiq = false;
  if (c2 > c1) for (let r = r1 + (teCap ? 1 : 0); r <= r2; r++) { const v = val(r, c1); if (typeof v === 'string') teEtiq = true; }
  const cel0 = f.cel.get((r1 + (teCap ? 1 : 0)) * MAXC + c1);
  if (!teEtiq && c2 > c1 && cel0 && cel0.z && window.XLSX?.SSF.is_date(cel0.z)) teEtiq = true;
  const fd = r1 + (teCap ? 1 : 0), cd = c1 + (teEtiq ? 1 : 0);
  const etiquetes = [];
  for (let r = fd; r <= r2; r++) etiquetes.push(teEtiq ? text(r, c1) : String(r - fd + 1));
  const series = [];
  for (let c = cd; c <= c2; c++) {
    const vals = [];
    for (let r = fd; r <= r2; r++) { const v = val(r, c); vals.push(typeof v === 'number' ? v : typeof v === 'boolean' ? +v : null); }
    if (vals.some((v) => v !== null)) series.push({ nom: teCap ? text(r1, c) : '', vals });
  }
  return { etiquetes: etiquetes.slice(0, 500), series: series.slice(0, 12).map((s) => ({ ...s, vals: s.vals.slice(0, 500) })) };
}

function escala(min, max, n = 5) {
  if (min === max) { max = min + 1; if (min > 0) min = 0; }
  const pas0 = (max - min) / n, mag = Math.pow(10, Math.floor(Math.log10(pas0)));
  const pas = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((p) => p >= pas0) || mag * 10;
  return { min: Math.floor(min / pas) * pas, max: Math.ceil(max / pas) * pas, pas };
}
const num = (v) => { const a = Math.abs(v); const t = a >= 1e6 ? (v / 1e6).toFixed(1) + ' M' : a >= 1e4 ? Math.round(v / 1e3) + ' k' : +v.toFixed(2) + ''; return ['ca', 'es', 'fr'].includes(window.I18N?.llengua) ? t.replace('.', ',') : t; };

/** Dibuixa el gràfic dins (x, y, w, h). z = zoom (mides de lletra). */
export function pintaGrafic(ctx, gr, f, x, y, w, h, z = 1) {
  const { etiquetes, series } = dadesDe(f, gr.rang);
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#C9CED6'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  const F = (m, b) => `${b ? 'bold ' : ''}${Math.max(8, m * z)}px Calibri, Carlito, "Segoe UI", sans-serif`;
  let top = y + 8 * z;
  if (gr.titol) {
    ctx.fillStyle = '#1B1F24'; ctx.font = F(15, true); ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(gr.titol, x + w / 2, top, w - 16); top += 22 * z;
  }
  if (!series.length) {
    ctx.fillStyle = '#8A94A6'; ctx.font = F(12); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('—', x + w / 2, y + h / 2); ctx.restore(); return;
  }
  // llegenda
  const ambLlegenda = series.length > 1 || gr.tipus === 'formatge' || gr.tipus === 'anell';
  let bottom = y + h - 8 * z;
  const noms = gr.tipus === 'formatge' || gr.tipus === 'anell' ? etiquetes : series.map((s, i) => s.nom || `S${i + 1}`);
  if (ambLlegenda) {
    ctx.font = F(11); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const items = noms.slice(0, 12).map((n, i) => ({ n: String(n).slice(0, 24), i, w: ctx.measureText(String(n).slice(0, 24)).width + 24 * z }));
    const files = []; let fila = [], ample = 0;
    for (const it of items) { if (ample + it.w > w - 20 && fila.length) { files.push(fila); fila = []; ample = 0; } fila.push(it); ample += it.w; }
    if (fila.length) files.push(fila);
    bottom -= files.length * 16 * z;
    files.forEach((fl, j) => {
      let xx = x + (w - fl.reduce((s, it) => s + it.w, 0)) / 2; const yy = bottom + 8 * z + j * 16 * z + 6 * z;
      for (const it of fl) { ctx.fillStyle = COLORS[it.i % COLORS.length]; ctx.fillRect(xx, yy - 5 * z, 10 * z, 10 * z); ctx.fillStyle = '#41506A'; ctx.fillText(it.n, xx + 14 * z, yy); xx += it.w; }
    });
    bottom -= 4 * z;
  }
  if (gr.tipus === 'formatge' || gr.tipus === 'anell') {
    const vals = series[0].vals.map((v) => Math.max(0, v || 0)), tot = vals.reduce((a, b) => a + b, 0) || 1;
    const R = Math.max(10, Math.min(w - 20, bottom - top) / 2), cx = x + w / 2, cy = (top + bottom) / 2;
    let a0 = -Math.PI / 2;
    vals.forEach((v, i) => {
      const a1 = a0 + (v / tot) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, a0, a1); ctx.closePath();
      ctx.fillStyle = COLORS[i % COLORS.length]; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
      if (v / tot > 0.05) {
        const am = (a0 + a1) / 2, rr = gr.tipus === 'anell' ? R * 0.78 : R * 0.62;
        ctx.fillStyle = '#fff'; ctx.font = F(11, true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(Math.round((v / tot) * 100) + '%', cx + Math.cos(am) * rr, cy + Math.sin(am) * rr);
      }
      a0 = a1;
    });
    if (gr.tipus === 'anell') { ctx.beginPath(); ctx.arc(cx, cy, R * 0.55, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); }
    ctx.restore(); return;
  }
  // eixos
  const tots = series.flatMap((s) => s.vals).filter((v) => v !== null);
  const e = escala(Math.min(0, ...tots), Math.max(0, ...tots));
  const horitz = gr.tipus === 'barresH';
  ctx.font = F(10);
  const ampleNums = Math.max(...[e.min, e.max].map((v) => ctx.measureText(num(v)).width)) + 8 * z;
  const ampleEtiq = horitz ? Math.min(w * 0.3, Math.max(...etiquetes.map((t) => ctx.measureText(String(t)).width)) + 8 * z) : 0;
  const L = x + (horitz ? ampleEtiq : ampleNums) + 6 * z, R = x + w - 12 * z, T = top + 4 * z, B = bottom - (horitz ? 14 : 18) * z;
  if (R - L < 20 || B - T < 20) { ctx.restore(); return; }
  const n = etiquetes.length;
  const pos = (v) => (horitz ? L + ((v - e.min) / (e.max - e.min)) * (R - L) : B - ((v - e.min) / (e.max - e.min)) * (B - T));
  // línies de referència
  ctx.strokeStyle = '#E6E9EE'; ctx.lineWidth = 1; ctx.fillStyle = '#5C6F8A'; ctx.textBaseline = 'middle';
  for (let v = e.min; v <= e.max + e.pas / 2; v += e.pas) {
    const p = pos(v);
    ctx.beginPath();
    if (horitz) { ctx.moveTo(p, T); ctx.lineTo(p, B); ctx.stroke(); ctx.textAlign = 'center'; ctx.fillText(num(v), p, B + 8 * z); }
    else { ctx.moveTo(L, p); ctx.lineTo(R, p); ctx.stroke(); ctx.textAlign = 'right'; ctx.fillText(num(v), L - 5 * z, p); }
  }
  // etiquetes de categoria (les que hi caben)
  const banda = (horitz ? B - T : R - L) / Math.max(1, n);
  const salt = Math.max(1, Math.ceil((horitz ? 12 : 46) * z / banda));
  ctx.fillStyle = '#41506A';
  etiquetes.forEach((t, i) => {
    if (i % salt) return;
    const c = (horitz ? T : L) + banda * (i + 0.5);
    if (horitz) { ctx.textAlign = 'right'; ctx.fillText(String(t), L - 5 * z, c, ampleEtiq); }
    else { ctx.textAlign = 'center'; ctx.fillText(String(t), c, B + 9 * z, banda * salt - 2); }
  });
  const zero = pos(Math.max(e.min, Math.min(0, e.max)));
  if (gr.tipus === 'barres' || gr.tipus === 'barresH') {
    const gb = banda * 0.75, bw = gb / series.length;
    series.forEach((s, j) => {
      ctx.fillStyle = COLORS[j % COLORS.length];
      s.vals.forEach((v, i) => {
        if (v === null) return;
        const c0 = (horitz ? T : L) + banda * i + (banda - gb) / 2 + bw * j, p = pos(v);
        if (horitz) ctx.fillRect(Math.min(zero, p), c0, Math.abs(p - zero), Math.max(1, bw - 1));
        else ctx.fillRect(c0, Math.min(zero, p), Math.max(1, bw - 1), Math.abs(p - zero));
      });
    });
  } else {
    series.forEach((s, j) => {
      const col = COLORS[j % COLORS.length];
      const punts = s.vals.map((v, i) => (v === null ? null : [L + banda * (i + 0.5), pos(v)]));
      if (gr.tipus === 'area') {
        ctx.beginPath(); let ini = null;
        punts.forEach((p) => { if (!p) return; if (!ini) { ini = p; ctx.moveTo(p[0], zero); } ctx.lineTo(p[0], p[1]); });
        const ult = punts.filter(Boolean).pop();
        if (ult) { ctx.lineTo(ult[0], zero); ctx.closePath(); ctx.globalAlpha = 0.35; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = 1; }
      }
      ctx.strokeStyle = col; ctx.lineWidth = 2 * Math.max(1, z * 0.8); ctx.lineJoin = 'round';
      ctx.beginPath(); let dins = false;
      punts.forEach((p) => { if (!p) { dins = false; return; } if (!dins) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); dins = true; });
      ctx.stroke();
      if (banda > 8) { ctx.fillStyle = col; punts.forEach((p) => { if (p) { ctx.beginPath(); ctx.arc(p[0], p[1], 2.6 * z, 0, Math.PI * 2); ctx.fill(); } }); }
    });
  }
  ctx.strokeStyle = '#9AA4B4'; ctx.lineWidth = 1; ctx.beginPath();
  if (horitz) { ctx.moveTo(zero, T); ctx.lineTo(zero, B); } else { ctx.moveTo(L, zero); ctx.lineTo(R, zero); }
  ctx.stroke();
  ctx.restore();
}

/** PNG del gràfic (per desar-lo dins l'.xlsx). */
export function pngGrafic(gr, f) {
  const c = document.createElement('canvas');
  c.width = Math.round(gr.mida.w * 2); c.height = Math.round(gr.mida.h * 2);
  pintaGrafic(c.getContext('2d'), gr, f, 0, 0, c.width, c.height, 2);
  return new Promise((ok) => c.toBlob(async (b) => ok(new Uint8Array(await b.arrayBuffer())), 'image/png'));
}
