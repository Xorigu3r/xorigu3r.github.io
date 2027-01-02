// Tiquets de paper: fotos (càmera o galeria) → un PDF amb una pàgina per foto.
let PDFLib = null;
const lib = async () => (PDFLib ||= await import('../vendor/pdf-lib.esm.min.js'));

async function redueix(dades, tipus) {
  const blob = new Blob([dades], { type: tipus || 'image/jpeg' });
  let bmp;
  try { bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' }); } catch {
    bmp = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(blob); });
  }
  const MAX = 1800; const k = Math.min(1, MAX / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
  const jpg = await new Promise((r) => c.toBlob((b) => b.arrayBuffer().then((a) => r(new Uint8Array(a))), 'image/jpeg', 0.82));
  return { jpg, w: c.width, h: c.height };
}

/** imatges: [{dades, tipus}] → Uint8Array del PDF (A4, la foto encabida amb marge). */
export async function imatgesAPdf(imatges) {
  const { PDFDocument } = await lib();
  const doc = await PDFDocument.create();
  for (const im of imatges) {
    const r = await redueix(im.dades, im.tipus);
    const img = await doc.embedJpg(r.jpg);
    const [W, H] = r.w > r.h ? [842, 595] : [595, 842];
    const m = 24; const k = Math.min((W - 2 * m) / r.w, (H - 2 * m) / r.h);
    const pg = doc.addPage([W, H]);
    pg.drawImage(img, { x: (W - r.w * k) / 2, y: (H - r.h * k) / 2, width: r.w * k, height: r.h * k });
  }
  doc.setProducer('Xoriguer Factures'); doc.setTitle('Tiquet');
  return doc.save();
}
