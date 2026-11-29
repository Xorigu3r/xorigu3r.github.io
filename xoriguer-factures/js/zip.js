// Fitxers ZIP sense biblioteques: DEFLATE amb CompressionStream (si el navegador en té) i CRC-32 propi.
// Noms en UTF-8 (bit 11), així els accents surten bé al Windows del gestor.
const TAULA = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
export function crc32(u8) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < u8.length; i++) c = TAULA[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

async function deflate(u8) {
  if (typeof CompressionStream === 'undefined') return null;
  try {
    const s = new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(s).arrayBuffer());
  } catch { return null; }
}

function dataDos(d) {
  const t = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xFFFF;
  const dd = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xFFFF;
  return [t, dd];
}

/** fitxers: [{nom, dades: Uint8Array, data?: Date}] → Uint8Array del ZIP. Noms repetits: «nom (2).pdf». */
export async function creaZip(fitxers, { comprimeix = true } = {}) {
  const enc = new TextEncoder();
  const vistos = new Set();
  const parts = []; const central = []; let off = 0;
  for (const f of fitxers) {
    let nom = f.nom; let k = 2;
    while (vistos.has(nom.toLowerCase())) { nom = f.nom.replace(/(\.[^.]*)?$/, (m) => ` (${k})${m || ''}`); k++; }
    vistos.add(nom.toLowerCase());
    const nomB = enc.encode(nom);
    const crc = crc32(f.dades);
    let dades = f.dades; let metode = 0;
    if (comprimeix && f.dades.length > 64) { const d = await deflate(f.dades); if (d && d.length < f.dades.length - 16) { dades = d; metode = 8; } }
    const [hora, dia] = dataDos(f.data || new Date());
    const loc = new DataView(new ArrayBuffer(30));
    loc.setUint32(0, 0x04034b50, true); loc.setUint16(4, 20, true); loc.setUint16(6, 0x0800, true); loc.setUint16(8, metode, true);
    loc.setUint16(10, hora, true); loc.setUint16(12, dia, true); loc.setUint32(14, crc, true);
    loc.setUint32(18, dades.length, true); loc.setUint32(22, f.dades.length, true); loc.setUint16(26, nomB.length, true); loc.setUint16(28, 0, true);
    parts.push(new Uint8Array(loc.buffer), nomB, dades);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true); cen.setUint16(8, 0x0800, true); cen.setUint16(10, metode, true);
    cen.setUint16(12, hora, true); cen.setUint16(14, dia, true); cen.setUint32(16, crc, true); cen.setUint32(20, dades.length, true); cen.setUint32(24, f.dades.length, true);
    cen.setUint16(28, nomB.length, true); cen.setUint32(42, off, true);
    central.push(new Uint8Array(cen.buffer), nomB);
    off += 30 + nomB.length + dades.length;
  }
  const midaCentral = central.reduce((s, p) => s + p.length, 0);
  const fi = new DataView(new ArrayBuffer(22));
  fi.setUint32(0, 0x06054b50, true); fi.setUint16(8, fitxers.length, true); fi.setUint16(10, fitxers.length, true);
  fi.setUint32(12, midaCentral, true); fi.setUint32(16, off, true);
  const tot = [...parts, ...central, new Uint8Array(fi.buffer)];
  const out = new Uint8Array(tot.reduce((s, p) => s + p.length, 0));
  let p = 0; for (const t of tot) { out.set(t, p); p += t.length; }
  return out;
}
