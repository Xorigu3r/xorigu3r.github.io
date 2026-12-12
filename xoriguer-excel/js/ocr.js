// Fotografia d'una taula de paper -> full de càlcul. Tesseract.js (el de «Papers de casa»: català i castellà) al dispositiu.
// Les columnes es troben per les franges verticals buides que comparteixen les línies del text.
const base = (p) => new URL('vendor/tesseract/' + p, document.baseURI).href;
let treballador = null;

function obre(progres) {
  if (!treballador) {
    treballador = (async () => {
      const mod = await import(base('tesseract.esm.min.js'));
      const { createWorker } = mod.default || mod;
      return createWorker(['cat', 'spa'], 1, {
        workerPath: base('worker.min.js'), corePath: base('core'), langPath: base('lang'), gzip: true, workerBlobURL: false,
        logger: (m) => progres?.(m),
      });
    })();
    treballador.catch(() => { treballador = null; });
  }
  return treballador;
}

async function imatge(fitxer) {
  const b = await createImageBitmap(fitxer);
  // mida bona per a Tesseract: el costat llarg ~2400 px, en grisos i amb més contrast
  const k = Math.min(2, 2400 / Math.max(b.width, b.height));
  const c = document.createElement('canvas');
  c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
  const x = c.getContext('2d');
  x.filter = 'grayscale(1) contrast(1.35)';
  x.drawImage(b, 0, 0, c.width, c.height);
  return c;
}

/** Torna una matriu de textos [[...], ...] amb la taula de la foto. */
export async function taulaDeFoto(fitxer, progres) {
  const c = await imatge(fitxer);
  const w = await obre(progres);
  await w.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' });
  const { data } = await w.recognize(c, {}, { blocks: true });
  const linies = [];
  for (const bl of data.blocks || []) for (const p of bl.paragraphs || []) for (const l of p.lines || []) {
    const ws = (l.words || []).filter((x) => x.text && x.text.trim() && x.confidence > 15);
    if (ws.length) linies.push({ y: (l.bbox.y0 + l.bbox.y1) / 2, h: l.bbox.y1 - l.bbox.y0, words: ws.map((x) => ({ t: x.text.trim(), x0: x.bbox.x0, x1: x.bbox.x1 })) });
  }
  if (!linies.length) return [];
  linies.sort((a, b) => a.y - b.y);
  // amplada típica d'un caràcter: separa paraules de la mateixa cel·la de columnes diferents
  const amples = linies.flatMap((l) => l.words.map((x) => (x.x1 - x.x0) / Math.max(1, x.t.length))).sort((a, b) => a - b);
  const car = amples[amples.length >> 1] || 10;
  // franges verticals ocupades (projecció de totes les paraules)
  const W = c.width, ocupat = new Uint16Array(W + 1);
  for (const l of linies) for (const x of l.words) for (let i = Math.max(0, x.x0); i <= Math.min(W, x.x1); i++) ocupat[i]++;
  const llindar = Math.max(1, Math.round(linies.length * 0.12));
  const talls = []; let buitIni = -1;
  for (let i = 0; i <= W; i++) {
    const lliure = ocupat[i] < llindar;
    if (lliure && buitIni < 0) buitIni = i;
    if ((!lliure || i === W) && buitIni >= 0) { if (i - buitIni >= car * 1.6) talls.push((buitIni + i) / 2); buitIni = -1; }
  }
  const col = (x) => { let k = 0; for (const t of talls) if (x > t) k++; return k; };
  const files = linies.map((l) => {
    const fila = [];
    let ant = null;
    for (const x of l.words.sort((a, b) => a.x0 - b.x0)) {
      const k = col((x.x0 + x.x1) / 2);
      // dins la mateixa columna: espai si són a prop
      fila[k] = fila[k] ? fila[k] + (ant && x.x0 - ant.x1 > car * 0.25 ? ' ' : ' ') + x.t : x.t;
      ant = x;
    }
    return fila;
  });
  // treu columnes buides
  const nc = Math.max(...files.map((f) => f.length));
  const usades = [...Array(nc).keys()].filter((k) => files.some((f) => f[k]));
  return files.map((f) => usades.map((k) => f[k] || ''));
}
