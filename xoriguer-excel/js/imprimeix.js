// Impressió, PDF amb vista prèvia i etiquetes. Les pàgines es dibuixen amb el mateix codi que la graella
// (fonts, colors, vores, codis de barres, imatges i gràfics surten igual) i el PDF es fa amb pdf-lib, tot al dispositiu.
import { MAXC } from './formules.js';
import { eixos, pintaPagina, textCel, valorCel } from './graella.js';
import { codiAsync, dibuixaCodi, formatDe, FORMATS_ETIQUETA, es2D } from './codis.js';

const MM = 96 / 25.4;   // píxels CSS per mil·límetre
const PAPERS = { A4: [210, 297], Carta: [215.9, 279.4], A5: [148, 210] };

let pPdf = null;
const pdfLib = () => (pPdf = pPdf || import('../vendor/pdf-lib.esm.min.js'));

/** PDF a partir de llenços (una pàgina cadascun). midaMM: [w, h] o una per pàgina. */
export async function creaPdf(llencos, midaMM, titol = '') {
  const { PDFDocument } = await pdfLib();
  const doc = await PDFDocument.create();
  doc.setTitle(titol); doc.setCreator('Xoriguer Excel'); doc.setProducer('Xoriguer Excel');
  for (let i = 0; i < llencos.length; i++) {
    const [wm, hm] = Array.isArray(midaMM[0]) ? midaMM[i] : midaMM;
    const png = await new Promise((ok) => llencos[i].toBlob(async (b) => ok(new Uint8Array(await b.arrayBuffer())), 'image/png'));
    const img = await doc.embedPng(png);
    const w = (wm * 72) / 25.4, h = (hm * 72) / 25.4;
    doc.addPage([w, h]).drawImage(img, { x: 0, y: 0, width: w, height: h });
  }
  return doc.save();
}

/** Imprimeix llenços (una pàgina cadascun) amb el diàleg del sistema. */
export function imprimeixLlencos(llencos, [wm, hm]) {
  const fr = document.createElement('iframe');
  fr.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px';
  document.body.appendChild(fr);
  const imgs = llencos.map((c) => `<img src="${c.toDataURL('image/png')}">`).join('');
  fr.contentDocument.write(`<!doctype html><html><head><meta charset="utf-8"><style>@page{size:${wm}mm ${hm}mm;margin:0}
    html,body{margin:0;padding:0} img{display:block;width:${wm}mm;height:${hm}mm;page-break-after:always;break-after:page}</style></head><body>${imgs}</body></html>`);
  fr.contentDocument.close();
  const fes = () => { fr.contentWindow.focus(); fr.contentWindow.print(); setTimeout(() => fr.remove(), 3000); };
  Promise.all([...fr.contentDocument.images].map((i) => i.decode().catch(() => {}))).then(() => setTimeout(fes, 100));
}

// ======================================================================
// Fulls de càlcul: pàgines
// ======================================================================
/** Zona que s'imprimeix: la selecció (si n'hi ha) o tot el que té dades, gràfics o imatges. */
export function zonaFull(f, sel) {
  if (sel && (sel.r1 !== sel.r2 || sel.c1 !== sel.c2)) return { r1: sel.r1, c1: sel.c1, r2: Math.min(sel.r2, f.ext.r), c2: Math.min(sel.c2, f.ext.c) };
  let r2 = f.ext.r, c2 = f.ext.c;
  for (const o of [...(f.imatges || []), ...(f.grafics || [])]) {
    const [EC, EF] = eixos(f);
    const bc = o.br ? o.br.c : EC.index(EC.pos(Math.floor(o.tl.c)) + o.mida.w, MAXC);
    const br = o.br ? o.br.r : EF.index(EF.pos(Math.floor(o.tl.r)) + o.mida.h, 1048576);
    c2 = Math.max(c2, Math.ceil(bc)); r2 = Math.max(r2, Math.ceil(br));
  }
  return { r1: 0, c1: 0, r2, c2 };
}

/** Talla el rang en pàgines. o: {paper, horitzontal, ajusta, marge(mm), titols} → {pagines:[{r1,r2,c1,c2}], z, pw, ph, cap} */
export function pagina(f, q, o) {
  const [EC, EF] = eixos(f);
  let [pw, ph] = PAPERS[o.paper] || PAPERS.A4;
  if (o.horitzontal) [pw, ph] = [ph, pw];
  const util = { w: (pw - 2 * o.marge) * MM, h: (ph - 2 * o.marge) * MM };
  const ampleTot = EC.pos(q.c2 + 1) - EC.pos(q.c1);
  const z = o.ajusta ? Math.min(1, util.w / Math.max(1, ampleTot)) : 1;
  // files de títol (les fixades) que es repeteixen a cada pàgina
  const cap = o.titols && f.fixa.r > q.r1 ? { r1: q.r1, r2: f.fixa.r - 1 } : null;
  const altCap = cap ? (EF.pos(cap.r2 + 1) - EF.pos(cap.r1)) * z : 0;
  const talls = (ini, fi, mida, max) => {
    const out = []; let a = ini, acc = 0;
    for (let i = ini; i <= fi; i++) {
      const m = mida(i) * z;
      if (acc + m > max && i > a) { out.push([a, i - 1]); a = i; acc = 0; }
      acc += m;
    }
    out.push([a, fi]);
    return out;
  };
  const cols = talls(q.c1, q.c2, (c) => EC.mida(c), util.w);
  const files = talls(cap ? cap.r2 + 1 : q.r1, q.r2, (r) => EF.mida(r), util.h - altCap);
  const pagines = [];
  for (const [c1, c2] of cols) for (const [r1, r2] of files) pagines.push({ r1, r2, c1, c2 });
  return { pagines, z, pw, ph, cap, altCap };
}

/** Llenç d'una pàgina. k = resolució (2 ≈ 192 ppp). */
export function llencPagina(f, p, info, o, k = 2) {
  const c = document.createElement('canvas');
  c.width = Math.round(info.pw * MM * k); c.height = Math.round(info.ph * MM * k);
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  x.setTransform(k, 0, 0, k, 0, 0);
  const m = o.marge * MM;
  let oy = m;
  if (info.cap) { pintaPagina(x, f, { r1: info.cap.r1, r2: info.cap.r2, c1: p.c1, c2: p.c2 }, { z: info.z, ox: m, oy, graella: o.graella }); oy += info.altCap; }
  pintaPagina(x, f, p, { z: info.z, ox: m, oy, graella: o.graella });
  return c;
}

/** Diàleg «Imprimeix / PDF» amb vista prèvia. A: {T_, dialeg, avis, full, sel, nom, sortidaPdf, potImprimir, esperaFonts} */
export async function dialegImpressio(A) {
  const { T_ } = A;
  const f = A.full(), q = zonaFull(f, A.sel());
  const o = { paper: 'A4', horitzontal: (q.c2 - q.c1) > 7, ajusta: true, marge: 10, graella: false, titols: true };
  let info, pag = 0;
  const html = `<div class="impr">
    <div class="impr-opc">
      <label class="camp"><span>${T_('Paper')}</span><select name="paper"><option>A4</option><option>Carta</option><option>A5</option></select></label>
      <label class="camp"><span>${T_('Orientació')}</span><select name="ori"><option value="v">${T_('Vertical')}</option><option value="h">${T_('Horitzontal')}</option></select></label>
      <label class="xec"><input type="checkbox" name="ajusta" checked> ${T_("Ajusta a l'amplada de la pàgina")}</label>
      <label class="xec"><input type="checkbox" name="graella"> ${T_('Línies de la graella')}</label>
      <label class="xec"><input type="checkbox" name="titols" checked> ${T_('Repeteix les files fixades a cada pàgina')}</label>
    </div>
    <div class="impr-vista"><canvas></canvas><div class="impr-nav"><button type="button" class="ic-boto" data-p="-1">‹</button><span></span><button type="button" class="ic-boto" data-p="1">›</button></div></div>
  </div>`;
  let dlg;
  const refa = () => {
    o.paper = dlg.querySelector('[name=paper]').value; o.horitzontal = dlg.querySelector('[name=ori]').value === 'h';
    o.ajusta = dlg.querySelector('[name=ajusta]').checked; o.graella = dlg.querySelector('[name=graella]').checked; o.titols = dlg.querySelector('[name=titols]').checked;
    info = pagina(f, q, o);
    pag = Math.min(pag, info.pagines.length - 1);
    const c = llencPagina(f, info.pagines[pag], info, o, 1.2);
    const v = dlg.querySelector('.impr-vista canvas');
    v.width = c.width; v.height = c.height; v.getContext('2d').drawImage(c, 0, 0);
    dlg.querySelector('.impr-nav span').textContent = T_('Pàgina {a} de {n}', { a: pag + 1, n: info.pagines.length });
  };
  const v = await A.dialeg({
    titol: T_('Imprimeix o desa en PDF'), ample: true, html,
    obert: async (d) => {
      dlg = d;
      d.querySelector('[name=ori]').value = o.horitzontal ? 'h' : 'v';
      d.querySelectorAll('select, input').forEach((e) => (e.onchange = refa));
      d.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => { pag = Math.max(0, Math.min(info.pagines.length - 1, pag + +b.dataset.p)); refa(); }));
      await A.esperaFonts?.();
      refa();
    },
    accions: [{ text: T_('Cancel·la'), valor: null }, ...(A.potImprimir ? [{ text: T_('Imprimeix'), valor: 'imprimeix' }] : []), { text: T_('Desa el PDF'), valor: 'pdf', primari: true }],
  });
  if (!v) return;
  A.carregant?.(true);
  try {
    await A.esperaFonts?.();
    const llencos = info.pagines.map((p) => llencPagina(f, p, info, o, 2));
    if (v === 'imprimeix') imprimeixLlencos(llencos, [info.pw, info.ph]);
    else await A.sortidaPdf(await creaPdf(llencos, [info.pw, info.ph], A.nom()), A.nom().replace(/\.[^.]+$/, '') + '.pdf');
  } finally { A.carregant?.(false); }
}

// ======================================================================
// Etiquetes
// ======================================================================
// plantilles: [nom, paper (mm) o null = una per pàgina, columnes, files, ample, alt, espai entre columnes, espai entre files]
const PLANTILLES = [
  ['A4 · 3 × 8 (70 × 37 mm)', [210, 297], 3, 8, 70, 37, 0, 0],
  ['A4 · 3 × 7 (70 × 42,4 mm)', [210, 297], 3, 7, 70, 42.4, 0, 0],
  ['A4 · 2 × 7 (99,1 × 38,1 mm)', [210, 297], 2, 7, 99.1, 38.1, 2.5, 0],
  ['A4 · 2 × 4 (99,1 × 67,7 mm)', [210, 297], 2, 4, 99.1, 67.7, 2.5, 0],
  ['A4 · 4 × 10 (48,5 × 25,4 mm)', [210, 297], 4, 10, 48.5, 25.4, 0, 0],
  ['A4 · 5 × 13 (38,1 × 21,2 mm)', [210, 297], 5, 13, 38.1, 21.2, 2.5, 0],
  ['Etiquetadora 62 × 29 mm', null, 1, 1, 62, 29, 0, 0],
  ['Etiquetadora 50 × 25 mm', null, 1, 1, 50, 25, 0, 0],
  ['Etiquetadora 57 × 32 mm', null, 1, 1, 57, 32, 0, 0],
  ['Etiquetadora 100 × 50 mm', null, 1, 1, 100, 50, 0, 0],
];

function ajustaText(x, t, maxW, maxH, bold) {
  let m = maxH;
  x.font = `${bold ? 'bold ' : ''}${m}px Calibri, Carlito, "Segoe UI", sans-serif`;
  while (m > 4 && x.measureText(t).width > maxW) { m -= 0.5; x.font = `${bold ? 'bold ' : ''}${m}px Calibri, Carlito, "Segoe UI", sans-serif`; }
  return m;
}
async function pintaEtiqueta(x, et, X, Y, W, H, o) {
  const pad = Math.min(W, H) * 0.06;
  X += pad; Y += pad; W -= 2 * pad; H -= 2 * pad;
  x.fillStyle = '#000'; x.textBaseline = 'top'; x.textAlign = 'left';
  let y = Y;
  const teCodi = et.codi && o.ambCodi;
  const dosD = teCodi && es2D(formatDe(et.codi, o.format));
  const ampleText = dosD ? W - H - pad : W;
  if (et.titol) { const m = ajustaText(x, et.titol, ampleText, H * (teCodi && !dosD ? 0.2 : 0.3), true); x.fillText(et.titol, X, y); y += m * 1.15; }
  if (et.sub) { const m = ajustaText(x, et.sub, ampleText, H * 0.13, false); x.fillText(et.sub, X, y); y += m * 1.15; }
  if (et.preu) {
    const m = ajustaText(x, et.preu, ampleText, H * (teCodi && !dosD ? 0.2 : 0.3), true);
    if (dosD || !teCodi) { x.fillText(et.preu, X, y); y += m * 1.1; } else { x.textAlign = 'right'; x.fillText(et.preu, X + W, Y); x.textAlign = 'left'; }
  }
  if (teCodi) {
    const fmt = formatDe(et.codi, o.format);
    const r = await codiAsync(et.codi, fmt);
    if (r.llenc) {
      if (dosD) dibuixaCodi(x, r.llenc, fmt, et.codi, X + W - H, Y, H, H, { marge: 0 });
      else dibuixaCodi(x, r.llenc, fmt, et.codi, X, Math.max(y, Y + H * 0.35), W, Y + H - Math.max(y, Y + H * 0.35), { marge: 0, ambText: o.textCodi });
    } else { x.fillStyle = '#C0392B'; x.font = `${H * 0.12}px sans-serif`; x.fillText('#CODI! ' + et.codi, X, Y + H * 0.6); }
  }
}

/** Diàleg d'etiquetes. A: {T_, dialeg, avis, full, regio, sortidaPdf, potImprimir, nom, carregant} */
export async function dialegEtiquetes(A) {
  const { T_, esc } = A;
  const f = A.full(), q = A.regio();
  if (q.r2 <= q.r1) { A.avis(T_('Selecciona una taula amb una fila de títols (Nom, Preu, Codi...).'), 5000); return; }
  const cols = [];
  for (let c = q.c1; c <= q.c2; c++) cols.push([c, textCel(f, q.r1, c) || String.fromCharCode(65 + (c % 26))]);
  const busca = (re) => (cols.find(([, n]) => re.test(n)) || [''])[0];
  const opc = (sel, buit = true) => (buit ? `<option value="">—</option>` : '') + cols.map(([c, n]) => `<option value="${c}" ${String(c) === String(sel) ? 'selected' : ''}>${esc(n)}</option>`).join('');
  const html = `<div class="etiq">
    <label class="camp"><span>${T_('Plantilla')}</span><select name="pl">${PLANTILLES.map((p, i) => `<option value="${i}">${esc(p[0].replace('Etiquetadora', T_('Etiquetadora')))}</option>`).join('')}</select></label>
    <div class="dues"><label class="camp"><span>${T_('Text gran')}</span><select name="titol">${opc(busca(/nom|descrip|art|produc|name|t[ií]tol/i) || cols[0][0])}</select></label>
    <label class="camp"><span>${T_('Text petit')}</span><select name="sub">${opc('')}</select></label></div>
    <div class="dues"><label class="camp"><span>${T_('Preu')}</span><select name="preu">${opc(busca(/preu|precio|prix|price|pvp|€/i))}</select></label>
    <label class="camp"><span>${T_('Quantes de cada (columna)')}</span><select name="quant">${opc(busca(/quant|cant|unit|qty|stock/i))}</select></label></div>
    <div class="dues"><label class="camp"><span>${T_('Codi de barres (columna)')}</span><select name="codi">${opc(busca(/codi|c[oó]digo|code|ean|ref|sku|barr/i))}</select></label>
    <label class="camp"><span>${T_('Tipus de codi')}</span><select name="fmt"><option value="">${T_('Automàtic')}</option>${FORMATS_ETIQUETA.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label></div>
    <label class="xec"><input type="checkbox" name="textCodi" checked> ${T_('Números sota les barres')}</label>
    <label class="xec"><input type="checkbox" name="vores"> ${T_('Dibuixa la vora de cada etiqueta')}</label>
    <div class="impr-vista petita"><canvas></canvas></div>
    <p class="suau petit" data-n></p></div>`;
  let dlg, cfg;
  const llegeixCfg = () => {
    const g = (n) => dlg.querySelector(`[name=${n}]`);
    cfg = { pl: PLANTILLES[+g('pl').value], titol: g('titol').value, sub: g('sub').value, preu: g('preu').value, quant: g('quant').value, codi: g('codi').value,
      format: g('codi').value === '' ? null : g('fmt').value || 'auto', textCodi: g('textCodi').checked, vores: g('vores').checked };
  };
  const etiquetes = () => {
    const out = [];
    const t = (r, c) => (c === '' ? '' : textCel(f, r, +c));
    for (let r = q.r1 + 1; r <= q.r2; r++) {
      const et = { titol: t(r, cfg.titol), sub: t(r, cfg.sub), preu: t(r, cfg.preu), codi: t(r, cfg.codi) };
      if (!et.titol && !et.codi && !et.preu) continue;
      let n = 1;
      if (cfg.quant !== '') { const k = r * MAXC + +cfg.quant, cel = f.cel.get(k); const v = cel ? valorCel(f, k, cel) : 1; n = typeof v === 'number' ? Math.max(0, Math.min(500, Math.round(v))) : 1; }
      for (let i = 0; i < n; i++) out.push(et);
    }
    return out;
  };
  const pagines = async (k, nomesPrimera) => {
    const [, paper, nc, nf, w, h, ex, ey] = cfg.pl;
    const [pw, ph] = paper || [w, h];
    const ml = (pw - (nc * w + (nc - 1) * ex)) / 2, mt = (ph - (nf * h + (nf - 1) * ey)) / 2;
    const ets = etiquetes(), perPag = nc * nf, out = [];
    const o = { format: cfg.format === 'auto' ? null : cfg.format, textCodi: cfg.textCodi };
    for (let i = 0; i < ets.length; i += perPag) {
      const c = document.createElement('canvas');
      c.width = Math.round(pw * MM * k); c.height = Math.round(ph * MM * k);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      x.setTransform(k * MM, 0, 0, k * MM, 0, 0);   // unitats: mm
      for (let j = 0; j < perPag && i + j < ets.length; j++) {
        const X = ml + (j % nc) * (w + ex), Y = mt + Math.floor(j / nc) * (h + ey);
        if (cfg.vores) { x.strokeStyle = '#BBB'; x.lineWidth = 0.2; x.strokeRect(X, Y, w, h); }
        await pintaEtiqueta(x, ets[i + j], X, Y, w, h, { ...o, ambCodi: cfg.codi !== '' });
      }
      out.push(c);
      if (nomesPrimera) break;
    }
    return { llencos: out, mida: [pw, ph], total: ets.length };
  };
  const vista = async () => {
    llegeixCfg();
    const { llencos, total } = await pagines(1.5, true);
    const v = dlg.querySelector('.impr-vista canvas');
    if (llencos[0]) { v.width = llencos[0].width; v.height = llencos[0].height; v.getContext('2d').drawImage(llencos[0], 0, 0); }
    const pp = cfg.pl[2] * cfg.pl[3];
    dlg.querySelector('[data-n]').textContent = T_('{n} etiquetes · {p} pàgines', { n: total, p: Math.ceil(total / pp) });
  };
  const v = await A.dialeg({
    titol: T_('Imprimeix etiquetes'), ample: true, html,
    obert: (d) => { dlg = d; d.querySelectorAll('select, input').forEach((e) => (e.onchange = vista)); vista(); },
    accions: [{ text: T_('Cancel·la'), valor: null }, ...(A.potImprimir ? [{ text: T_('Imprimeix'), valor: 'imprimeix' }] : []), { text: T_('Desa el PDF'), valor: 'pdf', primari: true }],
  });
  if (!v) return;
  A.carregant?.(true);
  try {
    const { llencos, mida } = await pagines(3, false);
    if (!llencos.length) { A.avis(T_('No hi ha cap etiqueta per fer.')); return; }
    if (v === 'imprimeix') imprimeixLlencos(llencos, mida);
    else await A.sortidaPdf(await creaPdf(llencos, mida, T_('Etiquetes')), A.nom().replace(/\.[^.]+$/, '') + ' - ' + T_('etiquetes') + '.pdf');
  } finally { A.carregant?.(false); }
}
