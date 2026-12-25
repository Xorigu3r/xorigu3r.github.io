/* Xoriguer Gimnàs — PDF senzill sense llibreries (Helvetica, codificació WinAnsi: hi caben el català, el castellà i el francès).
 * const d = new PDF(); d.text(x, y, 'Hola', { mida: 12, negreta: true, color: [0.2, 0.3, 0.4] }); d.linia(...); d.pagina(); d.bytes()
 * Coordenades en punts (A4 = 595 × 842), amb l'origen a dalt a l'esquerra. */
'use strict';
(function (g) {
  const W = 595, H = 842;
  // amplades aproximades de l'Helvetica (en mil·lèsimes de la mida de lletra), per tallar les línies
  const AMPLE = {};
  for (const c of 'ijl.,;:!|\'') AMPLE[c] = 230;
  for (const c of 'ftrI()[]- ') AMPLE[c] = 300;
  for (const c of '0123456789') AMPLE[c] = 556;
  for (const c of 'mwMW') AMPLE[c] = 850;
  for (const c of 'ABCDEFGHKNOPQRSTUVXYZ') AMPLE[c] = 680;
  const ESPECIALS = { '€': 0x80, '‚': 0x82, '„': 0x84, '…': 0x85, 'Œ': 0x8C, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97, 'œ': 0x9C, 'Ÿ': 0x9F };

  /** Text a bytes WinAnsi (el que no hi cap, «?»), amb els parèntesis i les barres escapats. */
  function codi(t) {
    let s = '';
    for (const ch of String(t)) {
      let c = ch.codePointAt(0);
      if (ESPECIALS[ch]) c = ESPECIALS[ch];
      else if (c > 255 || (c >= 0x80 && c < 0xA0)) c = 63;
      if (c === 40 || c === 41 || c === 92) s += '\\';
      s += String.fromCharCode(c);
    }
    return s;
  }
  const n2 = (x) => (Math.round(x * 100) / 100).toString();

  class PDF {
    constructor() { this.pagines = []; this.imatges = []; this.pagina(); }
    /** Imatge JPEG (img = { jpeg: Uint8Array, amp, alt }); la mateixa imatge només es desa una vegada. */
    imatge(x, y, w, h, img) {
      let i = this.imatges.indexOf(img); if (i < 0) { i = this.imatges.length; this.imatges.push(img); }
      this.cos.push(`q ${n2(w)} 0 0 ${n2(h)} ${n2(x)} ${n2(H - y - h)} cm /Im${i} Do Q`);
      return this;
    }
    pagina() { this.cos = []; this.pagines.push(this.cos); return this; }
    /** Amplada d'un text en punts. */
    ample(t, mida = 11, negreta = false) {
      let a = 0; for (const c of String(t)) a += AMPLE[c] || (c >= 'A' && c <= 'Z' ? 680 : 520);
      return a * mida / 1000 * (negreta ? 1.06 : 1);
    }
    /** Talla un text en línies que càpiguen en `max` punts. */
    talla(t, max, mida = 11, negreta = false) {
      const out = [];
      for (const par of String(t || '').split('\n')) {
        let l = '';
        for (const w of par.split(/\s+/)) {
          const prova = l ? l + ' ' + w : w;
          if (this.ample(prova, mida, negreta) <= max || !l) l = prova; else { out.push(l); l = w; }
        }
        out.push(l);
      }
      return out;
    }
    text(x, y, t, o = {}) {
      const mida = o.mida || 11, [r, gg, b] = o.color || [0.12, 0.16, 0.23];
      let xx = x;
      if (o.dreta) xx = x - this.ample(t, mida, o.negreta);
      else if (o.centre) xx = x - this.ample(t, mida, o.negreta) / 2;
      this.cos.push(`BT ${n2(r)} ${n2(gg)} ${n2(b)} rg /${o.negreta ? 'F2' : 'F1'} ${mida} Tf ${n2(xx)} ${n2(H - y)} Td (${codi(t)}) Tj ET`);
      return this;
    }
    linia(x1, y1, x2, y2, gruix = 0.6, color = [0.75, 0.78, 0.83]) {
      this.cos.push(`${n2(color[0])} ${n2(color[1])} ${n2(color[2])} RG ${gruix} w ${n2(x1)} ${n2(H - y1)} m ${n2(x2)} ${n2(H - y2)} l S`);
      return this;
    }
    rect(x, y, w, h, color) {
      this.cos.push(`${n2(color[0])} ${n2(color[1])} ${n2(color[2])} rg ${n2(x)} ${n2(H - y - h)} ${n2(w)} ${n2(h)} re f`);
      return this;
    }
    /** El fitxer sencer (Uint8Array). */
    bytes() {
      const obj = [];   // text de cada objecte (1-based)
      const nP = this.pagines.length;
      obj[1] = '<< /Type /Catalog /Pages 2 0 R >>';
      const kids = this.pagines.map((_, i) => `${5 + i * 2} 0 R`).join(' ');
      obj[2] = `<< /Type /Pages /Kids [${kids}] /Count ${nP} >>`;
      obj[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
      obj[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
      const im0 = 5 + nP * 2;
      const xobj = this.imatges.length ? ` /XObject << ${this.imatges.map((_, k) => `/Im${k} ${im0 + k} 0 R`).join(' ')} >>` : '';
      this.imatges.forEach((im, k) => {
        let bin = ''; for (let j = 0; j < im.jpeg.length; j += 8192) bin += String.fromCharCode.apply(null, im.jpeg.subarray(j, j + 8192));
        obj[im0 + k] = `<< /Type /XObject /Subtype /Image /Width ${im.amp} /Height ${im.alt} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.jpeg.length} >>\nstream\n${bin}\nendstream`;
      });
      this.pagines.forEach((cos, i) => {
        const flux = cos.join('\n');
        obj[5 + i * 2] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${xobj} >> /Contents ${6 + i * 2} 0 R >>`;
        obj[6 + i * 2] = `<< /Length ${flux.length} >>\nstream\n${flux}\nendstream`;
      });
      let s = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
      const offs = [];
      for (let i = 1; i < obj.length; i++) { offs[i] = s.length; s += `${i} 0 obj\n${obj[i]}\nendobj\n`; }
      const xref = s.length;
      s += `xref\n0 ${obj.length}\n0000000000 65535 f \n` + offs.slice(1).map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('');
      s += `trailer\n<< /Size ${obj.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
      const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255;
      return b;
    }
  }
  PDF.W = W; PDF.H = H;
  g.PDF = PDF;
})(typeof window !== 'undefined' ? window : globalThis);
