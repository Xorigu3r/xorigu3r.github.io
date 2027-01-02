// Codis de barres i QR: dibuixar-los dins les cel·les (=CODIBARRES(A2), =QR(A2)), escanejar amb la càmera
// directament al full i imprimir etiquetes. Motor: ZXing-C++ (zxing-wasm, el mateix de Xoriguer Escàner), tot local.
import { Codi } from './formules.js';

let pZ = null;
/** Carrega el motor (1,6 MB) només quan cal. */
export function motor() {
  if (!pZ) pZ = new Promise((ok, ko) => {
    const fi = () => {
      const Z = window.ZXingWASM;
      const wasm = new URL('vendor/zxing/zxing_full.wasm', location.href).href;
      Promise.resolve(Z.prepareZXingModule({ overrides: { locateFile: (p, pre) => (p.endsWith('.wasm') ? wasm : pre + p) }, fireImmediately: true }))
        .then(() => ok(Z), ko);
    };
    if (window.ZXingWASM) { fi(); return; }
    const s = document.createElement('script'); s.src = 'vendor/zxing/zxing-full.js';
    s.onload = fi; s.onerror = () => { pZ = null; ko(new Error('zxing')); };
    document.head.appendChild(s);
  });
  return pZ;
}

// noms que es poden escriure a la fórmula -> format de ZXing
const FORMATS = {
  QR: 'QRCode', QRCODE: 'QRCode', CODE128: 'Code128', 128: 'Code128', C128: 'Code128', CODE39: 'Code39', 39: 'Code39', C39: 'Code39',
  EAN13: 'EAN13', 'EAN-13': 'EAN13', EAN: 'EAN13', EAN8: 'EAN8', 'EAN-8': 'EAN8', UPC: 'UPCA', UPCA: 'UPCA', 'UPC-A': 'UPCA', UPCE: 'UPCE',
  ITF: 'ITF', ITF14: 'ITF14', CODE93: 'Code93', 93: 'Code93', CODABAR: 'Codabar', DATAMATRIX: 'DataMatrix', AZTEC: 'Aztec', PDF417: 'PDF417', ISBN: 'ISBN',
};
export const FORMATS_ETIQUETA = [['Code128', 'Code 128'], ['EAN13', 'EAN-13'], ['Code39', 'Code 39'], ['QRCode', 'QR'], ['DataMatrix', 'Data Matrix'], ['EAN8', 'EAN-8'], ['UPCA', 'UPC-A'], ['ITF', 'ITF']];
const DOS_D = new Set(['QRCode', 'DataMatrix', 'Aztec', 'PDF417', 'MaxiCode']);
/** Format triat: el que diu la fórmula o, si no, segons el text (13 xifres = EAN-13, 8 = EAN-8, la resta Code 128). */
export function formatDe(text, f) {
  if (f) { const k = String(f).toUpperCase().replace(/\s/g, ''); return FORMATS[k] || f; }
  if (/^\d{12,13}$/.test(text)) return 'EAN13';
  if (/^\d{7,8}$/.test(text)) return 'EAN8';
  return 'Code128';
}
export const es2D = (f) => DOS_D.has(f);

// ---------- generar: un llenç amb un píxel per mòdul (nítid a qualsevol mida) ----------
const cau = new Map();   // clau -> {llenc, error} | 'pendent'
const esperant = new Set();
async function genera(text, format) {
  const Z = await motor();
  const r = await Z.writeBarcode(text, { format, scale: 1, withHRT: false, withQuietZones: false });
  if (r.error || !r.symbol) throw new Error(r.error || 'codi');
  const { width: W, height: H, data } = r.symbol;
  const q = DOS_D.has(format) ? 2 : 10;   // marge blanc (mòduls)
  const c = document.createElement('canvas');
  c.width = W + 2 * q; c.height = DOS_D.has(format) ? H + 2 * q : 1;
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#000';
  if (DOS_D.has(format)) { for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) if (data[y * W + i] === 0) x.fillRect(i + q, y + q, 1, 1); }
  else for (let i = 0; i < W; i++) if (data[i] === 0 || data[(H >> 1) * W + i] === 0) x.fillRect(i + q, 0, 1, 1);
  return c;
}
/** {llenc} si ja és fet; si no, el demana i crida avisa() quan és a punt. null mentre es fa; {error} si el text no val. */
export function codiFet(text, format, avisa) {
  const k = format + '\u0001' + text;
  const v = cau.get(k);
  if (v && v !== 'pendent') return v;
  if (avisa) esperant.add(avisa);
  if (!v) {
    cau.set(k, 'pendent');
    genera(text, format).then((llenc) => cau.set(k, { llenc }), (e) => cau.set(k, { error: e.message || 'codi' }))
      .finally(() => { const ws = [...esperant]; esperant.clear(); ws.forEach((f) => f()); });
    if (cau.size > 3000) { const primer = cau.keys().next().value; cau.delete(primer); }
  }
  return null;
}
export async function codiAsync(text, format) {
  const k = format + '\u0001' + text;
  const v = cau.get(k);
  if (v && v !== 'pendent') return v;
  try { const llenc = await genera(text, format); cau.set(k, { llenc }); return { llenc }; } catch (e) { const r = { error: e.message || 'codi' }; cau.set(k, r); return r; }
}

/** Dibuixa un codi dins del rectangle (x, y, w, h). Els lineals porten el text a sota si hi cap. */
export function dibuixaCodi(ctx, llenc, format, text, x, y, w, h, { ambText = true, marge = 3 } = {}) {
  const dosD = DOS_D.has(format);
  x += marge; y += marge; w -= 2 * marge; h -= 2 * marge;
  if (w <= 2 || h <= 2) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (dosD) {
    const m = Math.min(w, h);
    const k = Math.max(1, Math.floor(m / llenc.width)) <= 1 ? m / llenc.width : Math.floor(m / llenc.width);
    const s = llenc.width * k;
    ctx.drawImage(llenc, x + (w - s) / 2, y + (h - s) / 2, s, s);
  } else {
    const th = ambText && h > 34 ? Math.min(h * 0.22, 18) : 0;
    const k = w / llenc.width;
    const kk = k >= 2 ? Math.floor(k) : k;   // mòduls d'amplada entera quan es pot (es llegeixen millor)
    const bw = llenc.width * kk;
    ctx.drawImage(llenc, x + (w - bw) / 2, y, bw, h - th);
    if (th) {
      ctx.fillStyle = '#000'; ctx.font = `${Math.round(th * 0.9)}px Consolas, "Courier New", monospace`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText(text, x + w / 2, y + h, w);
    }
  }
  ctx.restore();
}

/** Per a la graella: el codi d'una cel·la (Codi) o, mentre es fa, el text. */
export function pintaCodi(ctx, v, x, y, w, h, z, redibuixa) {
  const format = formatDe(v.text, v.format);
  const r = codiFet(v.text, format, redibuixa);
  if (r && r.llenc) { dibuixaCodi(ctx, r.llenc, format, v.text, x, y, w - 1, h - 1, { marge: 3 * z }); return; }
  ctx.save();
  ctx.fillStyle = r && r.error ? '#C0392B' : '#8A94A6';
  ctx.font = `${Math.round(11 * z)}px Calibri, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(r && r.error ? '#CODI!' : '▮▮▮ ' + v.text, x + w / 2, y + h / 2, w - 4);
  ctx.restore();
}
/** PNG d'un codi (per desar-lo dins l'.xlsx com a imatge i que l'Excel de Microsoft també el vegi). */
export async function pngCodi(v, wPx, hPx) {
  const format = formatDe(v.text, v.format);
  const r = await codiAsync(v.text, format);
  if (!r.llenc) return null;
  const c = document.createElement('canvas');
  c.width = Math.max(20, Math.round(wPx * 2)); c.height = Math.max(20, Math.round(hPx * 2));
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  dibuixaCodi(x, r.llenc, format, v.text, 0, 0, c.width, c.height, { marge: 6 });
  return new Promise((ok) => c.toBlob(async (b) => ok(new Uint8Array(await b.arrayBuffer())), 'image/png'));
}
export { Codi };

// ======================================================================
// Escanejar amb la càmera directament al full
// ======================================================================
let esc = null;
/** A: {T_, avis, escriuEscaneig(text, mode)}. Mode «llista»: escriu i baixa. «inventari»: si ja hi és, +1 a la quantitat. */
export async function escaneja(A) {
  if (esc) return;
  const { T_ } = A;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { A.avis(T_('Aquest aparell no deixa fer servir la càmera.')); return; }
  const capa = document.createElement('div');
  capa.className = 'escaneig';
  capa.innerHTML = `<video playsinline muted></video><div class="esc-mira"></div>
    <div class="esc-dalt"><b>${T_('Escaneja al full')}</b><button type="button" class="ic-boto esc-tanca" aria-label="${T_('Tanca')}">✕</button></div>
    <div class="esc-baix"><div class="esc-modes">
      <label><input type="radio" name="esc-mode" value="llista" checked> ${T_('Llista: escriu i baixa')}</label>
      <label><input type="radio" name="esc-mode" value="inventari"> ${T_('Inventari: suma 1 si ja hi és')}</label></div>
      <div class="esc-ultim">${T_('Apunta a un codi de barres o QR')}</div>
      <button type="button" class="esc-llum">🔦</button></div>`;
  document.body.appendChild(capa);
  const video = capa.querySelector('video');
  let flux, actiu = true, ocupat = false, ultim = '', tUltim = 0, temps = 0;
  const llenc = document.createElement('canvas'), cx = llenc.getContext('2d', { willReadFrequently: true });
  const tanca = () => { actiu = false; clearTimeout(temps); flux?.getTracks().forEach((t) => t.stop()); capa.remove(); esc = null; A.tancat?.(); };
  esc = { tanca };
  capa.querySelector('.esc-tanca').onclick = tanca;
  try {
    flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
  } catch (e) { tanca(); A.avis(T_("No s'ha pogut obrir la càmera. Dona-li permís a l'app."), 5000); return; }
  video.srcObject = flux; await video.play().catch(() => {});
  const pista = flux.getVideoTracks()[0];
  try { await pista.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }); } catch { /* res */ }
  let llum = false;
  const bl = capa.querySelector('.esc-llum');
  if (!(pista.getCapabilities?.().torch)) bl.hidden = true;
  bl.onclick = async () => { llum = !llum; try { await pista.applyConstraints({ advanced: [{ torch: llum }] }); } catch { /* res */ } };
  const Z = await motor();
  const pas = async () => {
    if (!actiu) return;
    if (!ocupat && video.videoWidth) {
      ocupat = true;
      try {
        const k = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
        llenc.width = Math.round(video.videoWidth * k); llenc.height = Math.round(video.videoHeight * k);
        cx.drawImage(video, 0, 0, llenc.width, llenc.height);
        const r = (await Z.readBarcodes(cx.getImageData(0, 0, llenc.width, llenc.height), { tryHarder: true, tryRotate: true, maxNumberOfSymbols: 1 }))
          .filter((x) => x.isValid && x.text);
        if (r.length) {
          const t = r[0].text;
          // el mateix codi seguit no compta fins al cap d'1,5 s
          if (t !== ultim || Date.now() - tUltim > 1500) {
            ultim = t; tUltim = Date.now();
            const mode = capa.querySelector('[name=esc-mode]:checked').value;
            const res = A.escriuEscaneig(t, mode);
            capa.querySelector('.esc-ultim').textContent = res;
            capa.classList.add('llegit'); setTimeout(() => capa.classList.remove('llegit'), 350);
            try { navigator.vibrate?.(60); } catch { /* res */ }
          } else tUltim = Date.now();
        }
      } catch (e) { console.warn(e); }
      ocupat = false;
    }
    temps = setTimeout(pas, 120);
  };
  pas();
}
export const escanejant = () => !!esc;
export function tancaEscaneig() { esc?.tanca(); }
