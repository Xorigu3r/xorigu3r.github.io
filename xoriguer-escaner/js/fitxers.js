// XORIGUER ESCÀNER · fitxers: llegir taules (Excel .xlsx, CSV, text), pàgines de PDF (pdf.js 6.5) i fer ZIP.
// Lector .xlsx sense biblioteques (com Xoriguer Codis); ZIP sense compressió (com Xoriguer PDF).
'use strict';
(function () {
const XE = window.XE = window.XE || {};

// ------------------------------------------------------------------ .xlsx
async function inflate(bytes) {
  const out = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(out).arrayBuffer());
}
function entrades(buf) {
  const v = new DataView(buf);
  let e = buf.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('zip');
  const n = v.getUint16(e + 10, true);
  let p = v.getUint32(e + 16, true);
  const dec = new TextDecoder();
  const res = {};
  for (let i = 0; i < n; i++) {
    const metode = v.getUint16(p + 10, true), mida = v.getUint32(p + 20, true);
    const ln = v.getUint16(p + 28, true), lx = v.getUint16(p + 30, true), lc = v.getUint16(p + 32, true);
    const loc = v.getUint32(p + 42, true);
    const nom = dec.decode(new Uint8Array(buf, p + 46, ln));
    res[nom] = async () => {
      const d = loc + 30 + v.getUint16(loc + 26, true) + v.getUint16(loc + 28, true);
      const b = new Uint8Array(buf, d, mida);
      return dec.decode(metode === 8 ? await inflate(b) : b);
    };
    p += 46 + ln + lx + lc;
  }
  return res;
}
const col = s => [...s].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1;
async function xlsx(buf) {
  const z = entrades(buf);
  const xml = s => new DOMParser().parseFromString(s, 'application/xml');
  const comuns = [];
  if (z['xl/sharedStrings.xml']) {
    xml(await z['xl/sharedStrings.xml']()).querySelectorAll('si').forEach(si => comuns.push([...si.getElementsByTagName('t')].map(t => t.textContent).join('')));
  }
  const nomFull = Object.keys(z).filter(k => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((a, b) => parseInt(a.match(/\d+/)) - parseInt(b.match(/\d+/)))[0];
  if (!nomFull) throw new Error('full');
  const files = [];
  xml(await z[nomFull]()).querySelectorAll('c').forEach(el => {
    const m = /^([A-Z]+)(\d+)$/.exec(el.getAttribute('r') || '');
    if (!m) return;
    const t = el.getAttribute('t'), v = el.getElementsByTagName('v')[0];
    let val = '';
    if (t === 's' && v) val = comuns[+v.textContent] ?? '';
    else if (t === 'inlineStr') val = [...el.getElementsByTagName('t')].map(x => x.textContent).join('');
    else if (v) val = v.textContent;
    // xifres llargues: l'Excel les desa en notació científica (8.41E+12) -> sencer
    if (!t && /^\d+(\.\d+)?E\+\d+$/i.test(val)) val = BigInt(Math.round(+val)).toString();
    const f = +m[2] - 1, c = col(m[1]);
    (files[f] = files[f] || [])[c] = val;
  });
  return files.filter(Boolean).map(r => Array.from(r, x => x ?? ''));
}

// ------------------------------------------------------------------ CSV / text
function csv(text) {
  text = text.replace(/^﻿/, '');
  const primera = text.split(/\r?\n/)[0] || '';
  const sep = [';', '\t', ','].map(s => [s, primera.split(s).length]).sort((a, b) => b[1] - a[1])[0];
  const s = sep[1] > 1 ? sep[0] : '\u0000';
  const files = [];
  let fila = [], camp = '', cometes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (cometes) {
      if (ch === '"') { if (text[i + 1] === '"') { camp += '"'; i++; } else cometes = false; } else camp += ch;
    } else if (ch === '"' && camp === '') cometes = true;
    else if (ch === s) { fila.push(camp); camp = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; fila.push(camp); files.push(fila); fila = []; camp = ''; }
    else camp += ch;
  }
  if (camp !== '' || fila.length) { fila.push(camp); files.push(fila); }
  return files.filter(f => f.some(x => String(x).trim() !== ''));
}

async function llegeixTaula(fitxer) {
  if (/\.xlsx$/i.test(fitxer.name) || fitxer.type.includes('spreadsheetml')) return xlsx(await fitxer.arrayBuffer());
  if (/\.xls$/i.test(fitxer.name)) throw new Error('xls');
  return csv(await fitxer.text());
}

// ------------------------------------------------------------------ PDF -> imatges de cada pàgina
let pdfjs = null;
async function carregaPdfjs() {
  if (!pdfjs) {
    pdfjs = await import(new URL('vendor/pdfjs/pdf.min.mjs', location.href).href);
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('vendor/pdfjs/pdf.worker.min.mjs', location.href).href;
  }
  return pdfjs;
}
// per cada pàgina crida fn(imageData, número de pàgina, total)
async function paginesPdf(fitxer, fn, maxPag = 200) {
  const p = await carregaPdfjs();
  const abs = r => new URL('vendor/pdfjs/' + r, location.href).href;
  const tasca = p.getDocument({ data: new Uint8Array(await fitxer.arrayBuffer()), standardFontDataUrl: abs('standard_fonts/'),
    wasmUrl: abs('wasm/'), iccUrl: abs('iccs/'), isEvalSupported: false });
  const doc = await tasca.promise;
  const n = Math.min(doc.numPages, maxPag);
  for (let i = 1; i <= n; i++) {
    const pag = await doc.getPage(i);
    const v0 = pag.getViewport({ scale: 1 });
    const esc = Math.min(3, 2400 / Math.max(v0.width, v0.height)); // ~200 ppp en un A4
    const vp = pag.getViewport({ scale: esc });
    const c = document.createElement('canvas');
    c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    const x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    await pag.render({ canvasContext: x, viewport: vp, canvas: c }).promise;
    await fn(x.getImageData(0, 0, c.width, c.height), i, doc.numPages);
    pag.cleanup();
  }
  const total = doc.numPages;
  try { await tasca.destroy(); } catch (e) { /* res */ }
  return total;
}

// ------------------------------------------------------------------ ZIP (sense compressió)
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zip(fitxers) {
  const enc = new TextEncoder(); const parts = []; const centre = []; let off = 0;
  for (const { nom, dades } of fitxers) {
    const n = enc.encode(nom); const crc = crc32(dades);
    const loc = new DataView(new ArrayBuffer(30));
    loc.setUint32(0, 0x04034b50, true); loc.setUint16(4, 20, true); loc.setUint16(6, 0x0800, true);
    loc.setUint32(14, crc, true); loc.setUint32(18, dades.length, true); loc.setUint32(22, dades.length, true); loc.setUint16(26, n.length, true);
    parts.push(new Uint8Array(loc.buffer), n, dades);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true); cen.setUint16(8, 0x0800, true);
    cen.setUint32(16, crc, true); cen.setUint32(20, dades.length, true); cen.setUint32(24, dades.length, true); cen.setUint16(28, n.length, true);
    cen.setUint32(42, off, true);
    centre.push(new Uint8Array(cen.buffer), n);
    off += 30 + n.length + dades.length;
  }
  const midaC = centre.reduce((s, x) => s + x.length, 0);
  const fi = new DataView(new ArrayBuffer(22));
  fi.setUint32(0, 0x06054b50, true); fi.setUint16(8, fitxers.length, true); fi.setUint16(10, fitxers.length, true);
  fi.setUint32(12, midaC, true); fi.setUint32(16, off, true);
  return new Blob([...parts, ...centre, new Uint8Array(fi.buffer)], { type: 'application/zip' });
}

XE.fitxers = { llegeixTaula, csv, xlsx, paginesPdf, zip };
})();
