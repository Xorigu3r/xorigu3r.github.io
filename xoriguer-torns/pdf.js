/* Xoriguer Torns — PDF mínim fet a mà (sense llibreries): rectangles, línies i text Helvetica (WinAnsi, amb accents).
 * Coordenades en punts des de dalt a l'esquerra. Ús:
 *   const d = PDF.nou(842, 595); d.pagina(); d.rect(x, y, w, h, '#FFA82E'); d.text(x, y, 'Hola', { mida: 10, negreta: true, alinea: 'centre' });
 *   const bytes = d.bytes();   // Uint8Array */
'use strict';
(function (g) {
  // Unicode → WinAnsi (cp1252) per als caràcters de fora de Latin-1
  const W = { '€': 0x80, '‚': 0x82, '„': 0x84, '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97, 'Œ': 0x8C, 'œ': 0x9C, 'Ŀ': 0x4C, 'ŀ': 0x6C };
  function ansi(s) {
    let o = '';
    for (const ch of String(s)) {
      const c = ch.codePointAt(0);
      if (W[ch] != null) o += String.fromCharCode(W[ch]);
      else if ((c >= 32 && c < 127) || (c >= 160 && c <= 255)) o += ch;
      else if (c === 9 || c === 10) o += ' ';
      else o += '?';
    }
    return o.replace(/[\\()]/g, (x) => '\\' + x);
  }
  /** Amplada aproximada (en em) d'un text en Helvetica. */
  function amplada(s, negreta) {
    let w = 0;
    for (const ch of String(s)) {
      if (/[ijlI.,;:'!|·]/.test(ch)) w += 0.25;
      else if (/[ftr\- ()]/.test(ch)) w += 0.32;
      else if (/[mwMW]/.test(ch)) w += 0.85;
      else if (/[A-ZÀ-Þ]/.test(ch)) w += 0.68;
      else if (/[0-9]/.test(ch)) w += 0.556;
      else w += 0.53;
    }
    return w * (negreta ? 1.05 : 1);
  }
  function rgb(c) {
    const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(c || '');
    if (!m) return '0 0 0';
    return [m[1], m[2], m[3]].map((x) => (parseInt(x, 16) / 255).toFixed(3)).join(' ');
  }
  /** Color del text que es llegeix bé sobre un fons. */
  function contrast(c) {
    const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(c || '');
    if (!m) return '#1E2A3B';
    const [r, gg, b] = [m[1], m[2], m[3]].map((x) => parseInt(x, 16));
    return 0.299 * r + 0.587 * gg + 0.114 * b > 140 ? '#1E2A3B' : '#FFFFFF';
  }

  function nou(amp = 842, alt = 595) {
    const pagines = [];
    let cur = null;
    const f = (n) => (Math.round(n * 100) / 100).toString();
    const d = {
      amp, alt,
      pagina() { cur = []; pagines.push(cur); return d; },
      rect(x, y, w, h, fons, vora, gruix = 0.5) {
        if (fons) cur.push(`${rgb(fons)} rg ${f(x)} ${f(alt - y - h)} ${f(w)} ${f(h)} re f`);
        if (vora) cur.push(`${rgb(vora)} RG ${f(gruix)} w ${f(x)} ${f(alt - y - h)} ${f(w)} ${f(h)} re S`);
        return d;
      },
      linia(x1, y1, x2, y2, color = '#41506A', gruix = 0.5) {
        cur.push(`${rgb(color)} RG ${f(gruix)} w ${f(x1)} ${f(alt - y1)} m ${f(x2)} ${f(alt - y2)} l S`);
        return d;
      },
      /** y és la línia de base. o: { mida, negreta, color, alinea: 'esquerra'|'centre'|'dreta', max (amplada màxima en punts) } */
      text(x, y, s, o = {}) {
        const mida = o.mida || 10;
        let t = String(s ?? '');
        if (o.max) { while (t.length > 1 && amplada(t, o.negreta) * mida > o.max) t = t.slice(0, -2) + '…'; }
        const w = amplada(t, o.negreta) * mida;
        if (o.alinea === 'centre') x -= w / 2; else if (o.alinea === 'dreta') x -= w;
        cur.push(`BT /${o.negreta ? 'F2' : 'F1'} ${f(mida)} Tf ${rgb(o.color || '#1E2A3B')} rg ${f(x)} ${f(alt - y)} Td (${ansi(t)}) Tj ET`);
        return d;
      },
      amplada: (s, mida = 10, negreta) => amplada(s, negreta) * mida,
      bytes() {
        if (!pagines.length) d.pagina();
        const obj = [];   // text de cada objecte (1-based)
        const n = pagines.length;
        // 1: catàleg, 2: pàgines, 3-4: fonts, després per cada pàgina: pàgina + contingut
        obj[1] = '<< /Type /Catalog /Pages 2 0 R >>';
        const kids = pagines.map((_, i) => `${5 + i * 2} 0 R`).join(' ');
        obj[2] = `<< /Type /Pages /Kids [${kids}] /Count ${n} >>`;
        obj[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
        obj[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
        pagines.forEach((p, i) => {
          const cont = p.join('\n');
          obj[5 + i * 2] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${amp} ${alt}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + i * 2} 0 R >>`;
          obj[6 + i * 2] = `<< /Length ${cont.length} >>\nstream\n${cont}\nendstream`;
        });
        let s = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
        const offs = [];
        for (let i = 1; i < obj.length; i++) { offs[i] = s.length; s += `${i} 0 obj\n${obj[i]}\nendobj\n`; }
        const xref = s.length;
        s += `xref\n0 ${obj.length}\n0000000000 65535 f \n`;
        for (let i = 1; i < obj.length; i++) s += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
        s += `trailer\n<< /Size ${obj.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
        const b = new Uint8Array(s.length);
        for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 0xff;
        return b;
      },
    };
    return d;
  }

  g.PDF = { nou, ansi, amplada, contrast };
})(typeof window !== 'undefined' ? window : globalThis);
