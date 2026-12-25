/* Xoriguer Torns — llegeix la primera fulla d'un Excel (.xlsx) sense llibreries: zip (DecompressionStream) + XML amb
 * expressions regulars (també funciona a Node per a les proves). Torna files de text, com TORNS.llegeixTaula amb un CSV. */
'use strict';
(function (g) {
  const u16 = (b, i) => b[i] | (b[i + 1] << 8);
  const u32 = (b, i) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0;
  const dec = new TextDecoder('utf-8');

  /** Fitxers d'un zip: { nom: () => Promise<Uint8Array> } (només els que es demanen es descomprimeixen). */
  function zip(buf) {
    const b = new Uint8Array(buf);
    let fi = -1;
    for (let i = b.length - 22; i >= Math.max(0, b.length - 66000); i--) if (u32(b, i) === 0x06054b50) { fi = i; break; }
    if (fi < 0) throw new Error('zip');
    const n = u16(b, fi + 10);
    let p = u32(b, fi + 16);
    const out = {};
    for (let k = 0; k < n && p + 46 <= b.length; k++) {
      if (u32(b, p) !== 0x02014b50) break;
      const metode = u16(b, p + 10), mida = u32(b, p + 20), lnom = u16(b, p + 28), lext = u16(b, p + 30), lcom = u16(b, p + 32), off = u32(b, p + 42);
      const nom = dec.decode(b.subarray(p + 46, p + 46 + lnom));
      out[nom] = async () => {
        const ini = off + 30 + u16(b, off + 26) + u16(b, off + 28);
        const dades = b.subarray(ini, ini + mida);
        if (metode === 0) return dades;
        if (metode !== 8) throw new Error('zip');
        const s = new Blob([dades]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
        return new Uint8Array(await new Response(s).arrayBuffer());
      };
      p += 46 + lnom + lext + lcom;
    }
    return out;
  }
  const desXML = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (m, x) => String.fromCodePoint(+x)).replace(/&#x([0-9a-f]+);/gi, (m, x) => String.fromCodePoint(parseInt(x, 16))).replace(/&amp;/g, '&');
  const textDe = (xml) => desXML([...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => m[1]).join(''));
  const columna = (ref) => { let n = 0; for (const c of ref.replace(/\d+/g, '')) n = n * 26 + (c.charCodeAt(0) - 64); return n - 1; };

  async function llegeixXlsx(buf) {
    const z = zip(buf);
    const fulla = z['xl/worksheets/sheet1.xml'] ? 'xl/worksheets/sheet1.xml' : Object.keys(z).filter((k) => /^xl\/worksheets\/[^/]+\.xml$/.test(k)).sort()[0];
    if (!fulla) throw new Error('xlsx');
    const comuns = z['xl/sharedStrings.xml'] ? [...dec.decode(await z['xl/sharedStrings.xml']()).matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textDe(m[1])) : [];
    const xml = dec.decode(await z[fulla]());
    const files = [];
    for (const f of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
      const fila = [];
      for (const c of f[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const at = c[1], cos = c[2] || '';
        const ref = (/\br="([A-Z]+)\d*"/.exec(at) || [])[1];
        const tipus = (/\bt="(\w+)"/.exec(at) || [])[1] || 'n';
        const v = (/<v>([\s\S]*?)<\/v>/.exec(cos) || [])[1];
        let val = '';
        if (tipus === 's') val = comuns[+v] ?? '';
        else if (tipus === 'inlineStr') val = textDe(cos);
        else if (v != null) val = desXML(v);
        fila[ref ? columna(ref) : fila.length] = val;
        if (fila.length > 60) break;
      }
      files.push(Array.from(fila, (x) => x ?? ''));
      if (files.length > 5000) break;
    }
    return files.filter((f) => f.some((x) => String(x).trim()));
  }

  g.TAULA = { llegeixXlsx, zip };
})(typeof window !== 'undefined' ? window : globalThis);
