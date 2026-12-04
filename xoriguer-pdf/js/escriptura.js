// Escriptura amb pdf-lib (fork @cantoo, amb xifratge AES-256): anotacions, pàgines i eines.
import * as L from '../vendor/pdf-lib.esm.min.js';
import { rgb as rgbHex } from './util.js';

const { PDFDocument, PDFName, PDFHexString, StandardFonts, degrees } = L;
export { L };

/** Carrega amb pdf-lib; si està xifrat, prova amb la contrasenya (o buida, per als que només tenen permisos). */
export async function carrega(bytes, contrasenya) {
  try { return await PDFDocument.load(bytes, { updateMetadata: false }); } catch (e) {
    if (!/encrypt/i.test(e?.message || '') && e?.name !== 'EncryptedPDFError') throw e;
  }
  for (const pw of [contrasenya, ''].filter((x) => x != null)) {
    try { return await PDFDocument.load(bytes, { password: pw, updateMetadata: false }); } catch { /* següent */ }
  }
  return PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
}

const n = (x) => +(+x).toFixed(3);
const col = (hex) => rgbHex(hex || '#000000').map(n).join(' ');
const textPdf = (s) => PDFHexString.fromText(String(s || ''));
function dataPdf(t) {
  const d = new Date(t || Date.now()); const p = (x) => String(x).padStart(2, '0');
  return `D:${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}Z`;
}

// ---------- traços ----------
function camiSuauPdf(pts) {
  if (pts.length < 3) return pts.map((p, i) => `${n(p[0])} ${n(p[1])} ${i ? 'l' : 'm'}`).join(' ');
  let s = `${n(pts[0][0])} ${n(pts[0][1])} m`;
  let cur = pts[0];
  for (let i = 1; i < pts.length - 1; i++) {
    const c = pts[i]; const fi = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2];
    const c1 = [cur[0] + 2 / 3 * (c[0] - cur[0]), cur[1] + 2 / 3 * (c[1] - cur[1])];
    const c2 = [fi[0] + 2 / 3 * (c[0] - fi[0]), fi[1] + 2 / 3 * (c[1] - fi[1])];
    s += ` ${n(c1[0])} ${n(c1[1])} ${n(c2[0])} ${n(c2[1])} ${n(fi[0])} ${n(fi[1])} c`;
    cur = fi;
  }
  const u = pts[pts.length - 1];
  return s + ` ${n(u[0])} ${n(u[1])} l`;
}
function el·lipse(x1, y1, x2, y2) {
  const k = 0.5523; const cx = (x1 + x2) / 2; const cy = (y1 + y2) / 2; const rx = (x2 - x1) / 2; const ry = (y2 - y1) / 2;
  const ox = rx * k; const oy = ry * k;
  return [`${n(cx - rx)} ${n(cy)} m`,
    `${n(cx - rx)} ${n(cy + oy)} ${n(cx - ox)} ${n(cy + ry)} ${n(cx)} ${n(cy + ry)} c`,
    `${n(cx + ox)} ${n(cy + ry)} ${n(cx + rx)} ${n(cy + oy)} ${n(cx + rx)} ${n(cy)} c`,
    `${n(cx + rx)} ${n(cy - oy)} ${n(cx + ox)} ${n(cy - ry)} ${n(cx)} ${n(cy - ry)} c`,
    `${n(cx - ox)} ${n(cy - ry)} ${n(cx - rx)} ${n(cy - oy)} ${n(cx - rx)} ${n(cy)} c`].join(' ');
}
function capFletxa(x1, y1, x2, y2, g) {
  const ang = Math.atan2(y2 - y1, x2 - x1); const Lg = Math.max(8, g * 4.5); const ob = Math.PI / 7;
  return [[x2, y2], [x2 - Lg * Math.cos(ang - ob), y2 - Lg * Math.sin(ang - ob)], [x2 - Lg * Math.cos(ang + ob), y2 - Lg * Math.sin(ang + ob)]];
}
function bbox(a) {
  let pts = [];
  if (a.quads) pts = a.quads.flatMap((q) => [[q[0], q[1]], [q[2], q[3]]]);
  else if (a.traços) pts = a.traços.flat();
  else if (a.p) pts = [[a.p[0], a.p[1]], [a.p[2], a.p[3]]];
  else if (a.rect) pts = [[a.rect[0], a.rect[1]], [a.rect[2], a.rect[3]]];
  const m = (a.gruix || 1) / 2 + (a.tipus === 'fletxa' ? Math.max(8, (a.gruix || 1) * 4.5) : 1);
  const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]);
  return [Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m].map(n);
}

/** Recursos compartits dins d'un mateix document (font, imatges ja incrustades). */
function recursos(doc) {
  if (!doc.__xp) doc.__xp = { font: null, imatges: new Map() };
  return doc.__xp;
}
async function font(doc) { const r = recursos(doc); r.font ||= await doc.embedFont(StandardFonts.Helvetica); return r.font; }
async function imatge(doc, src) {
  const r = recursos(doc);
  if (r.imatges.has(src)) return r.imatges.get(src);
  const bytes = Uint8Array.from(atob(src.split(',')[1]), (c) => c.charCodeAt(0));
  const im = /^data:image\/jpe?g/.test(src) ? await doc.embedJpg(bytes) : await doc.embedPng(bytes);
  r.imatges.set(src, im);
  return im;
}
/** Treu els caràcters que la Helvetica estàndard (WinAnsi) no pot escriure. */
function netejaText(f, s) {
  const ok = new Set(f.getCharacterSet());
  return [...String(s)].map((c) => (ok.has(c.codePointAt(0)) ? c : c === '\t' ? ' ' : '?')).join('');
}

/** Construeix l'aparença (contingut + recursos) d'una anotació. */
async function aparenca(doc, a) {
  const ctx = doc.context;
  const op = a.opac ?? 1;
  const gs = { CA: op, ca: op };
  if (a.tipus === 'ressalta') gs.BM = 'Multiply';
  const res = { ExtGState: { GS0: ctx.obj(gs) } };
  let c = '/GS0 gs ';
  const g = a.gruix || 1;
  switch (a.tipus) {
    case 'ressalta': c += `${col(a.color)} rg ` + a.quads.map((q) => `${n(q[0])} ${n(q[1])} ${n(q[2] - q[0])} ${n(q[3] - q[1])} re f`).join(' '); break;
    case 'subratlla': case 'ratlla':
      c += `${col(a.color)} RG ` + a.quads.map((q) => {
        const h = q[3] - q[1]; const y = a.tipus === 'ratlla' ? q[1] + h * 0.45 : q[1] + h * 0.06;
        return `${n(Math.max(0.8, h * 0.07))} w ${n(q[0])} ${n(y)} m ${n(q[2])} ${n(y)} l S`;
      }).join(' ');
      break;
    case 'llapis': c += `${n(g)} w 1 J 1 j ${col(a.color)} RG ` + a.traços.map((t) => camiSuauPdf(t) + ' S').join(' '); break;
    case 'rect': case 'cercle': {
      const [x1, y1, x2, y2] = a.rect; const m = a.farcit ? 0 : g / 2;
      c += `${n(g)} w ${col(a.color)} RG ${col(a.color)} rg `;
      c += a.tipus === 'rect' ? `${n(x1 + m)} ${n(y1 + m)} ${n(x2 - x1 - 2 * m)} ${n(y2 - y1 - 2 * m)} re ` : el·lipse(x1 + m, y1 + m, x2 - m, y2 - m) + ' ';
      c += a.farcit ? 'B' : 'S';
      break;
    }
    case 'linia': case 'fletxa': {
      const [x1, y1, x2, y2] = a.p;
      c += `${n(g)} w 1 J 1 j ${col(a.color)} RG ${col(a.color)} rg ${n(x1)} ${n(y1)} m ${n(x2)} ${n(y2)} l S`;
      if (a.tipus === 'fletxa') { const t = capFletxa(x1, y1, x2, y2, g); c += ` ${n(t[0][0])} ${n(t[0][1])} m ${n(t[1][0])} ${n(t[1][1])} l ${n(t[2][0])} ${n(t[2][1])} l h B`; }
      break;
    }
    case 'text': {
      const f = await font(doc);
      res.Font = { Helv: f.ref };
      const pad = a.mida * 0.25; const lh = a.mida * 1.18;
      c += `BT /Helv ${n(a.mida)} Tf ${col(a.color)} rg `;
      a.linies.forEach((l, i) => {
        const y = a.rect[3] - pad - i * lh - a.mida * 0.82;
        c += `1 0 0 1 ${n(a.rect[0] + pad)} ${n(y)} Tm ${f.encodeText(netejaText(f, l)).toString()} Tj `;
      });
      c += 'ET';
      break;
    }
    case 'nota': {
      const [x1, y1, x2] = a.rect; const s = (x2 - x1) / 20; const y2 = a.rect[3];
      // bafarada (coordenades de la icona de l'SVG, amb l'eix Y girat)
      const P = [[2, 2], [18, 2], [18, 14], [8, 14], [4, 18], [4, 14], [2, 14]].map(([x, y]) => [x1 + x * s, y2 - y * s]);
      c += `${col(a.color)} rg 0.35 0.29 0 RG ${n(1.2 * s)} w ` + P.map((p, i) => `${n(p[0])} ${n(p[1])} ${i ? 'l' : 'm'}`).join(' ') + ' h B';
      break;
    }
    case 'imatge': {
      const im = await imatge(doc, a.src);
      res.XObject = { Im0: im.ref };
      const [x1, y1, x2, y2] = a.rect;
      c += `q ${n(x2 - x1)} 0 0 ${n(y2 - y1)} ${n(x1)} ${n(y1)} cm /Im0 Do Q`;
      break;
    }
    default: return null;
  }
  return { contingut: c, res };
}

const SUBTIPUS = { ressalta: 'Highlight', subratlla: 'Underline', ratlla: 'StrikeOut', llapis: 'Ink', rect: 'Square', cercle: 'Circle',
  linia: 'Line', fletxa: 'Line', text: 'FreeText', nota: 'Text', imatge: 'Stamp' };

/** Escriu les anotacions al document. aplana=true les dibuixa dins del contingut de la pàgina (ja no es poden editar). */
export async function escriuAnotacions(doc, anots, { aplana = false } = {}) {
  const ctx = doc.context;
  const pagines = doc.getPages();
  for (const a of anots) {
    if (a.tipus === 'tapa') continue;
    const page = pagines[a.pag]; if (!page) continue;
    const ap = await aparenca(doc, a); if (!ap) continue;
    const rect = a.tipus === 'text' || a.tipus === 'imatge' || a.tipus === 'nota' ? a.rect.map(n) : bbox(a);
    const refAp = ctx.register(ctx.flateStream(ap.contingut, { Type: 'XObject', Subtype: 'Form', BBox: rect, Resources: ap.res }));
    if (aplana) {
      const nom = page.node.newXObject('XpA', refAp);
      page.pushOperators(L.pushGraphicsState(), L.drawObject(nom), L.popGraphicsState());
      continue;
    }
    const d = {
      Type: 'Annot', Subtype: SUBTIPUS[a.tipus], Rect: rect, F: 4, NM: textPdf('xp-' + a.id), M: textPdf(dataPdf(a.t)),
      CA: a.opac ?? 1, AP: { N: refAp },
    };
    if (a.color && a.tipus !== 'imatge') d.C = rgbHex(a.color).map(n);
    if (a.autor) d.T = textPdf(a.autor);
    const dict = ctx.obj(d);
    const posa = (k, v) => dict.set(PDFName.of(k), v instanceof Object && !(v.constructor === Object || Array.isArray(v)) ? v : ctx.obj(v));
    if (a.comentari && a.tipus !== 'text') posa('Contents', textPdf(a.comentari));
    switch (a.tipus) {
      case 'ressalta': case 'subratlla': case 'ratlla':
        posa('QuadPoints', a.quads.flatMap((q) => [q[0], q[3], q[2], q[3], q[0], q[1], q[2], q[1]].map(n)));
        if (a.text) posa('Contents', textPdf(a.comentari || a.text));
        break;
      case 'llapis': posa('InkList', a.traços.map((t) => t.flat().map(n))); posa('BS', { W: a.gruix || 1 }); break;
      case 'rect': case 'cercle': posa('BS', { W: a.gruix || 1 }); if (a.farcit) posa('IC', rgbHex(a.color).map(n)); break;
      case 'linia': case 'fletxa':
        posa('L', a.p.map(n)); posa('BS', { W: a.gruix || 1 });
        if (a.tipus === 'fletxa') { posa('LE', [PDFName.of('None'), PDFName.of('ClosedArrow')]); posa('IC', rgbHex(a.color).map(n)); }
        break;
      case 'text':
        posa('Contents', textPdf(a.text));
        posa('DA', L.PDFString.of(`/Helv ${n(a.mida)} Tf ${col(a.color)} rg`));
        break;
      case 'nota': posa('Name', PDFName.of('Comment')); posa('Open', L.PDFBool.False); break;
      case 'imatge': posa('Name', PDFName.of('XpImatge')); break;
      default: break;
    }
    page.node.addAnnot(ctx.register(dict));
  }
}

// ---------- pàgines ----------
/**
 * Refà la llista de pàgines. entrades: [{src, rot}] (pàgina del document, amb gir extra), [{blanc: [w, h]}],
 * [{ext: PDFDocument, i, rot}] (pàgina d'un altre PDF) o [{img: {bytes, tipus}}].
 */
export async function refaPagines(doc, entrades) {
  const originals = doc.getPages();
  // els atributs heretats (recursos, mides, gir) passen a cada pàgina: l'arbre es refà pla
  for (const p of originals) {
    for (const k of ['Resources', 'MediaBox', 'CropBox', 'Rotate']) {
      const nom = PDFName.of(k);
      if (!p.node.get(nom)) { const v = p.node.getInheritableAttribute(nom); if (v) p.node.set(nom, v); }
    }
  }
  const usats = new Set(); const llista = [];
  for (const e of entrades) {
    let p;
    if (e.src != null) {
      if (!usats.has(e.src)) { p = originals[e.src]; usats.add(e.src); } else [p] = await doc.copyPages(doc, [e.src]);
    } else if (e.ext) [p] = await doc.copyPages(e.ext, [e.i]);
    else if (e.blanc) p = doc.addPage(e.blanc);
    else if (e.img) p = await paginaImatge(doc, e.img, null);
    if (!p) continue;
    if (e.rot) p.setRotation(degrees((((p.getRotation().angle + e.rot) % 360) + 360) % 360));
    llista.push(p);
  }
  const arrelRef = doc.catalog.get(PDFName.of('Pages'));
  const arrel = doc.catalog.Pages();
  arrel.set(PDFName.of('Kids'), doc.context.obj(llista.map((p) => p.ref)));
  arrel.set(PDFName.of('Count'), L.PDFNumber.of(llista.length));
  for (const p of llista) p.node.set(PDFName.of('Parent'), arrelRef);
  doc.pageCache?.invalidate?.();
}
const A4 = [595.28, 841.89];
export async function paginaImatge(doc, { bytes, tipus }, index, mida = 'a4') {
  const im = /jpe?g/i.test(tipus) ? await doc.embedJpg(bytes) : await doc.embedPng(bytes);
  let W; let H;
  if (mida === 'imatge') { W = im.width * 0.75; H = im.height * 0.75; } else {
    const horitzontal = im.width > im.height; [W, H] = horitzontal ? [A4[1], A4[0]] : A4;
  }
  const p = index == null ? doc.addPage([W, H]) : doc.insertPage(index, [W, H]);
  const marge = mida === 'imatge' ? 0 : 24;
  const s = Math.min((W - 2 * marge) / im.width, (H - 2 * marge) / im.height);
  const w = im.width * s; const h = im.height * s;
  p.drawImage(im, { x: (W - w) / 2, y: (H - h) / 2, width: w, height: h });
  return p;
}

/** Converteix qualsevol imatge (webp, gif, bmp, heic si el navegador la sap llegir...) a PNG o JPG. */
export async function imatgeCompatible(bytes, tipus) {
  if (/png|jpe?g/i.test(tipus)) return { bytes, tipus };
  const bmp = await createImageBitmap(new Blob([bytes], { type: tipus }));
  const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
  c.getContext('2d').drawImage(bmp, 0, 0);
  const b = await new Promise((r) => c.toBlob(r, 'image/png'));
  return { bytes: new Uint8Array(await b.arrayBuffer()), tipus: 'image/png' };
}

export async function nouDeVarisPagines(bytesFonts, indexs) {
  const font = await carrega(bytesFonts.bytes, bytesFonts.contrasenya);
  const nou = await PDFDocument.create();
  const pags = await nou.copyPages(font, indexs);
  pags.forEach((p) => nou.addPage(p));
  return nou;
}

// ---------- eines ----------
export async function marcaAigua(doc, indexs, { text, mida, color, opac, angle }) {
  const f = await doc.embedFont(StandardFonts.HelveticaBold);
  const t = netejaText(f, text);
  for (const i of indexs) {
    const p = doc.getPage(i);
    const cb = p.getCropBox();
    const w = f.widthOfTextAtSize(t, mida); const h = f.heightAtSize(mida) * 0.7;
    const rad = angle * Math.PI / 180;
    const cx = cb.x + cb.width / 2; const cy = cb.y + cb.height / 2;
    const x = cx - (w / 2) * Math.cos(rad) + (h / 2) * Math.sin(rad);
    const y = cy - (w / 2) * Math.sin(rad) - (h / 2) * Math.cos(rad);
    p.drawText(t, { x, y, size: mida, font: f, color: L.rgb(...rgbHex(color)), opacity: opac, rotate: degrees(angle) });
  }
}
export async function numera(doc, indexs, { format, posicio, mida, marge, inici, color }) {
  const f = await doc.embedFont(StandardFonts.Helvetica);
  indexs.forEach((i, k) => {
    const p = doc.getPage(i);
    const cb = p.getCropBox();
    const t = netejaText(f, format.replace(/\{n\}/g, String(inici + k)).replace(/\{t\}/g, String(inici - 1 + indexs.length)));
    const w = f.widthOfTextAtSize(t, mida);
    const [v, hz] = posicio.split('-');
    const x = hz === 'esq' ? cb.x + marge : hz === 'dre' ? cb.x + cb.width - marge - w : cb.x + (cb.width - w) / 2;
    const y = v === 'dalt' ? cb.y + cb.height - marge - mida : cb.y + marge;
    p.drawText(t, { x, y, size: mida, font: f, color: L.rgb(...rgbHex(color)) });
  });
}
export function retalla(doc, indexs, { esq, dre, dalt, baix }) {
  for (const i of indexs) {
    const p = doc.getPage(i);
    const cb = p.getCropBox();
    const w = cb.width - esq - dre; const h = cb.height - dalt - baix;
    if (w < 20 || h < 20) continue;
    p.setCropBox(cb.x + esq, cb.y + baix, w, h);
  }
}
export function posaMetadades(doc, m) {
  const info = doc.getInfoDict();
  for (const k of info.keys()) info.delete(k);
  if (m.netejaTot) { doc.catalog.delete(PDFName.of('Metadata')); return; }
  if (m.titol) doc.setTitle(m.titol, { showInWindowTitleBar: true });
  if (m.autor) doc.setAuthor(m.autor);
  if (m.assumpte) doc.setSubject(m.assumpte);
  const pc = (m.paraules || '').split(',').map((x) => x.trim()).filter(Boolean);
  if (pc.length) doc.setKeywords(pc);
  if (m.creador) doc.setCreator(m.creador);
  doc.setProducer(m.productor || 'Xoriguer PDF');
  doc.setModificationDate(new Date());
}
export function aplanaFormulari(doc) {
  try { const form = doc.getForm(); form.updateFieldAppearances?.(); form.flatten(); return true; } catch (e) { console.warn(e); return false; }
}
export function xifra(doc, { usuari, propietari, imprimir = true, copiar = true, modificar = true, anotar = true }) {
  doc.encrypt({
    userPassword: usuari || '', ownerPassword: propietari || usuari || '',
    permissions: { printing: imprimir ? 'highResolution' : false, copying: copiar, modifying: modificar, annotating: anotar, fillingForms: true, contentAccessibility: true, documentAssembly: modificar },
  });
}
export const desaDoc = (doc, opts = {}) => doc.save({ useObjectStreams: opts.objectes ?? false, updateFieldAppearances: false });
export const nouDoc = () => PDFDocument.create();
export const A4_MIDA = A4;
