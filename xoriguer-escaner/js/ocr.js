// XORIGUER ESCÀNER · llegeix el text imprès al voltant d'un codi de barres (Tesseract.js 7, al dispositiu, sense Internet)
// per saber quin text va a sobre del codi a l'Excel. Ex.: barres «LTP0002» i text imprès «TP0002» (l'usuari, 22/11/2026).
// Tesseract (vendor/tesseract, copiat de «Papers de casa») només es carrega quan cal: són ~14 MB.
(() => {
'use strict';
const base = p => new URL('vendor/tesseract/' + p, document.baseURI).href;
let treballador = null;

function obre() {
  if (!treballador) {
    treballador = (async () => {
      const mod = await import(base('tesseract.esm.min.js'));
      const { createWorker } = mod.default || mod;
      const w = await createWorker('spa', 1, {
        workerPath: base('worker.min.js'), corePath: base('core'), langPath: base('lang'), gzip: true, workerBlobURL: false,
      });
      // text dispers (etiquetes): només lletres, xifres i els signes dels codis
      await w.setParameters({ tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-./+' });
      return w;
    })();
    treballador.catch(() => { treballador = null; });
  }
  return treballador;
}

async function carrega(img) {
  if (typeof img === 'string') {   // dataURL desat a l'historial
    const i = new Image(); i.src = img; await i.decode(); return i;
  }
  return createImageBitmap(img);
}

// img: Blob o dataURL; caixa: { x0, y0, x1, y1 } en fracció (0–1) de la imatge (on és el codi). Torna els trossos de text llegits.
async function trossos(img, caixa) {
  const b = await carrega(img);
  const W = b.width, H = b.height;
  let x0 = 0, y0 = 0, x1 = W, y1 = H;
  if (caixa) {
    // el text sol anar a sobre o a sota del codi: es mira una franja més ampla i més alta que el codi
    const bw = (caixa.x1 - caixa.x0) * W, bh = (caixa.y1 - caixa.y0) * H, m = Math.max(bw, bh);
    x0 = Math.max(0, caixa.x0 * W - m * 0.35); x1 = Math.min(W, caixa.x1 * W + m * 0.35);
    y0 = Math.max(0, caixa.y0 * H - m * 0.7); y1 = Math.min(H, caixa.y1 * H + m * 0.7);
  }
  // Tesseract llegeix malament les lletres molt grans (les etiquetes en solen tenir): es prova amb el codi a ~360 i ~560 px
  // d'amplada i amb dues maneres de trossejar la pàgina, i es guarda tot el que surt (provat amb la foto de l'usuari: «TPO002»)
  const ampleCodi = caixa ? (caixa.x1 - caixa.x0) * W : (x1 - x0) * 0.6;
  const w = await obre();
  const r = [];
  for (const objectiu of [360, 560]) {
    const esc = Math.min(3, objectiu / Math.max(1, ampleCodi));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round((x1 - x0) * esc)); c.height = Math.max(1, Math.round((y1 - y0) * esc));
    const x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    x.filter = 'grayscale(1) contrast(1.3)';
    x.drawImage(b, x0, y0, x1 - x0, y1 - y0, 0, 0, c.width, c.height);
    for (const psm of ['6', '11']) {
      await w.setParameters({ tessedit_pageseg_mode: psm });
      const { data } = await w.recognize(c, {}, { blocks: true });
      for (const bl of data.blocks || []) for (const p of bl.paragraphs || []) for (const l of p.lines || []) {
        const ws = (l.words || []).filter(w => w.text && w.text.trim() && w.confidence >= 20).map(w => w.text.trim());
        r.push(...ws);
        for (let i = 0; i + 1 < ws.length; i++) r.push(ws[i] + ws[i + 1]);   // «TP 0002» llegit en dos trossos
      }
    }
  }
  return r;
}

// ------------------------------------------------------------------ quin tros del valor és el text imprès
// Lletres que l'OCR confon amb xifres (i al revés): compten com a iguals en comparar
const SEMBLA = { O: '0', Q: '0', D: '0', I: '1', L: '1', S: '5', Z: '2', B: '8', G: '6' };
const s1 = c => SEMBLA[c] || c;
const iguals = (a, b) => a.length === b.length && [...a].every((c, i) => c === b[i] || s1(c) === s1(b[i]));

/** valor: el que diuen les barres; textos: trossos llegits a la foto. Torna { text, inici } (inici = caràcters del principi que no
 *  surten) o null si cap tros no és una part prou llarga del valor. El text es pren del valor (amb les lletres bones). */
function textSobre(valor, textos) {
  const pos = [], V = [];
  [...valor].forEach((c, i) => { if (/[A-Za-z0-9]/.test(c)) { pos.push(i); V.push(c.toUpperCase()); } });
  const v = V.join('');
  if (v.length < 2) return null;
  const minim = Math.max(2, Math.ceil(v.length * 0.5));
  let millor = null;
  for (const t of textos) {
    const n = t.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (n.length < minim || n.length > v.length) continue;
    for (let i = 0; i + n.length <= v.length; i++) {
      if (!iguals(n, v.slice(i, i + n.length))) continue;
      // el més llarg; a igual llargada, el que acaba al final del valor (el cas «LTP0002» → «TP0002»)
      const punts = n.length * 10 + (i + n.length === v.length ? 1 : 0);
      if (!millor || punts > millor.punts) millor = { punts, i, n: n.length };
    }
  }
  if (!millor) return null;
  const a = pos[millor.i], b = pos[millor.i + millor.n - 1];
  // si arriba al final, s'hi inclouen els signes del final (p. ex. «-»)
  const text = millor.i + millor.n === v.length ? valor.slice(a) : valor.slice(a, b + 1);
  return { text, inici: a };
}

window.XE = window.XE || {};
XE.ocr = { trossos, textSobre, obre };
})();
