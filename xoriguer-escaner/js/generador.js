// XORIGUER ESCÀNER · creador de codis: 29 formats, plantilles (web, WiFi, contacte, pagament SEPA, GS1…), colors, punts
// rodons, logo, text llegible, comprovació automàtica (es torna a llegir el codi creat) i exportació PNG/SVG.
'use strict';
(function () {
const XE = window.XE = window.XE || {};
const T = window.T;

// ------------------------------------------------------------------ plantilles de contingut
// camp: [id, etiqueta, tipus input, opcions]
const PLANTILLES = {
  text: { ic: '📝', nom: 'Text', camps: [['text', 'Text', 'area']], fes: v => v.text },
  url: { ic: '🔗', nom: 'Web', camps: [['url', 'Adreça web', 'url', { ph: 'https://' }]],
    fes: v => { const u = (v.url || '').trim(); return !u ? '' : (/^[a-z][\w+.-]*:/i.test(u) ? u : 'https://' + u); } },
  wifi: { ic: '📶', nom: 'WiFi', camps: [['ssid', 'Nom de la xarxa', 'text'], ['clau', 'Contrasenya', 'text'],
    ['seg', 'Seguretat', 'select', { op: [['WPA', 'WPA/WPA2'], ['SAE', 'WPA3'], ['WEP', 'WEP'], ['nopass', 'Oberta']] }], ['amagada', 'Xarxa amagada', 'check']],
    fes: v => { if (!v.ssid) return ''; const e = s => String(s || '').replace(/([\\;,:"])/g, '\\$1');
      return `WIFI:T:${v.seg || 'WPA'};S:${e(v.ssid)};${v.seg === 'nopass' ? '' : 'P:' + e(v.clau) + ';'}${v.amagada ? 'H:true;' : ''};`; } },
  contacte: { ic: '👤', nom: 'Contacte', camps: [['nom', 'Nom', 'text', { mig: 1 }], ['cognoms', 'Cognoms', 'text', { mig: 1 }],
    ['tel', 'Telèfon', 'tel', { mig: 1 }], ['mobil', 'Mòbil', 'tel', { mig: 1 }], ['email', 'Correu', 'email', { mig: 1 }], ['web', 'Web', 'url', { mig: 1 }],
    ['org', 'Empresa', 'text', { mig: 1 }], ['carrec', 'Càrrec', 'text', { mig: 1 }], ['adr', 'Adreça', 'text'], ['nota', 'Nota', 'text']],
    fes: v => { if (!v.nom && !v.cognoms && !v.org) return ''; const e = s => String(s || '').replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
      const l = ['BEGIN:VCARD', 'VERSION:3.0', `N:${e(v.cognoms)};${e(v.nom)};;;`, `FN:${e([v.nom, v.cognoms].filter(Boolean).join(' ') || v.org)}`];
      if (v.org) l.push('ORG:' + e(v.org)); if (v.carrec) l.push('TITLE:' + e(v.carrec));
      if (v.tel) l.push('TEL;TYPE=WORK,VOICE:' + v.tel); if (v.mobil) l.push('TEL;TYPE=CELL:' + v.mobil);
      if (v.email) l.push('EMAIL:' + v.email); if (v.web) l.push('URL:' + v.web); if (v.adr) l.push('ADR:;;' + e(v.adr) + ';;;;');
      if (v.nota) l.push('NOTE:' + e(v.nota)); l.push('END:VCARD'); return l.join('\n'); } },
  correu: { ic: '📧', nom: 'Correu', camps: [['a', 'Per a', 'email'], ['assumpte', 'Assumpte', 'text'], ['cos', 'Missatge', 'area']],
    fes: v => { if (!v.a) return ''; const q = []; if (v.assumpte) q.push('subject=' + encodeURIComponent(v.assumpte)); if (v.cos) q.push('body=' + encodeURIComponent(v.cos));
      return 'mailto:' + v.a + (q.length ? '?' + q.join('&') : ''); } },
  tel: { ic: '📞', nom: 'Telèfon', camps: [['num', 'Número', 'tel', { ph: '+34 600 000 000' }]], fes: v => (v.num ? 'tel:' + v.num.replace(/[^\d+]/g, '') : '') },
  sms: { ic: '💬', nom: 'SMS', camps: [['num', 'Número', 'tel'], ['msg', 'Missatge', 'area']], fes: v => (v.num ? `SMSTO:${v.num.replace(/[^\d+]/g, '')}:${v.msg || ''}` : '') },
  whatsapp: { ic: '🟢', nom: 'WhatsApp', camps: [['num', 'Número amb prefix del país', 'tel', { ph: '34600000000' }], ['msg', 'Missatge', 'area']],
    fes: v => { const n = (v.num || '').replace(/\D/g, ''); return n ? `https://wa.me/${n}${v.msg ? '?text=' + encodeURIComponent(v.msg) : ''}` : ''; } },
  geo: { ic: '📍', nom: 'Ubicació', camps: [['lat', 'Latitud', 'text', { mig: 1, ph: '41.3874' }], ['lon', 'Longitud', 'text', { mig: 1, ph: '2.1686' }], ['q', 'Nom del lloc', 'text'], ['aqui', 'On soc ara', 'boto']],
    fes: v => { const a = parseFloat(String(v.lat).replace(',', '.')), b = parseFloat(String(v.lon).replace(',', '.'));
      return isNaN(a) || isNaN(b) ? '' : `geo:${a},${b}${v.q ? '?q=' + encodeURIComponent(v.q) : ''}`; } },
  event: { ic: '📅', nom: 'Esdeveniment', camps: [['titol', 'Títol', 'text'], ['ini', 'Comença', 'datetime-local', { mig: 1 }], ['fi', 'Acaba', 'datetime-local', { mig: 1 }],
    ['lloc', 'Lloc', 'text'], ['desc', 'Descripció', 'area']],
    fes: v => { if (!v.titol || !v.ini) return ''; const d = s => s.replace(/[-:]/g, '').slice(0, 13) + '00'; const e = s => String(s || '').replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
      const l = ['BEGIN:VEVENT', 'SUMMARY:' + e(v.titol), 'DTSTART:' + d(v.ini)]; if (v.fi) l.push('DTEND:' + d(v.fi));
      if (v.lloc) l.push('LOCATION:' + e(v.lloc)); if (v.desc) l.push('DESCRIPTION:' + e(v.desc)); l.push('END:VEVENT'); return l.join('\n'); } },
  pagament: { ic: '💶', nom: 'Pagament SEPA', camps: [['nom', 'Beneficiari', 'text'], ['iban', 'IBAN', 'text', { ph: 'ES00 0000 0000 0000 0000 0000' }],
    ['bic', 'BIC (opcional)', 'text', { mig: 1 }], ['import', 'Import (€)', 'number', { mig: 1 }], ['concepte', 'Concepte', 'text']],
    fes: v => { if (!v.nom || !v.iban) return ''; const imp = parseFloat(String(v.import || '').replace(',', '.'));
      return ['BCD', '002', '1', 'SCT', (v.bic || '').trim(), v.nom.slice(0, 70), v.iban.replace(/\s/g, '').toUpperCase(),
        isNaN(imp) ? '' : 'EUR' + imp.toFixed(2), '', '', (v.concepte || '').slice(0, 140)].join('\n').replace(/\n+$/, ''); } },
  gs1: { ic: '🏷️', nom: 'GS1 (lot, caducitat…)', gs1: true, camps: [['gtin', 'GTIN (codi del producte)', 'text', { ph: '08412345678905' }],
    ['lot', 'Lot', 'text', { mig: 1 }], ['serie', 'Número de sèrie', 'text', { mig: 1 }], ['cad', 'Data de caducitat', 'date', { mig: 1 }],
    ['fab', 'Data de fabricació', 'date', { mig: 1 }], ['qt', 'Quantitat', 'number', { mig: 1 }], ['pes', 'Pes net (kg)', 'number', { mig: 1 }]],
    fes: v => { const d = s => (s ? s.slice(2, 4) + s.slice(5, 7) + s.slice(8, 10) : ''); let r = '';
      let g = (v.gtin || '').replace(/\D/g, '');
      // GTIN-8/12/13/14 amb el dígit de control: s'omple amb zeros fins a 14 xifres
      if (g) r += '(01)' + g.padStart(14, '0').slice(-14);
      if (v.fab) r += '(11)' + d(v.fab); if (v.cad) r += '(17)' + d(v.cad);
      if (v.pes) { const p = Math.round(parseFloat(String(v.pes).replace(',', '.')) * 1000); if (!isNaN(p)) r += '(3103)' + String(p).padStart(6, '0'); }
      if (v.qt) r += '(30)' + String(v.qt).replace(/\D/g, '');
      if (v.lot) r += '(10)' + v.lot; if (v.serie) r += '(21)' + v.serie; return r; } },
};
const PER_FORMAT = {
  text: ['text', 'url', 'wifi', 'contacte', 'correu', 'tel', 'sms', 'whatsapp', 'geo', 'event', 'pagament'],
};

// ------------------------------------------------------------------ dibuix
function svgNet(svg) {
  return svg.replace(/<\?xml[^>]*>\s*/, '').replace(/<!DOCTYPE[^>]*>\s*/, '').replace(/<desc>[^<]*<\/desc>\s*/, '');
}
function midaSvg(svg) {
  const m = /<svg[^>]*width="([\d.]+)"[^>]*height="([\d.]+)"/.exec(svg);
  return m ? [+m[1], +m[2]] : [100, 100];
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// SVG propi a partir de la matriu de mòduls (punts arrodonits o rodons; els ulls del QR es mantenen nets)
function svgPunts(sym, o, format) {
  const W = sym.width, H = sym.height, q = o.marge === false ? 0 : (format === 'DataMatrix' ? 1 : (format === 'MicroQRCode' || format === 'RMQRCode' ? 2 : (format === 'Aztec' ? 1 : 4)));
  const TW = W + 2 * q, TH = H + 2 * q;
  const neg = (x, y) => x >= 0 && y >= 0 && x < W && y < H && sym.data[y * W + x] === 0;
  const ulls = [];
  if (format === 'QRCode') ulls.push([0, 0], [W - 7, 0], [0, H - 7]);
  if (format === 'MicroQRCode' || format === 'RMQRCode') ulls.push([0, 0]);
  const dinsUll = (x, y) => ulls.some(([ux, uy]) => x >= ux && x < ux + 7 && y >= uy && y < uy + 7);
  let p = '';
  const r = o.forma === 'rodo' ? 0.45 : 0.32;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!neg(x, y) || dinsUll(x, y)) continue;
    const cx = x + q, cy = y + q;
    if (o.forma === 'rodo') p += `<circle cx="${cx + 0.5}" cy="${cy + 0.5}" r="${r}"/>`;
    else p += `<rect x="${cx + 0.04}" y="${cy + 0.04}" width="0.92" height="0.92" rx="${r}"/>`;
  }
  for (const [ux, uy] of ulls) {
    const x = ux + q, y = uy + q;
    const rr = o.forma === 'rodo' ? 2.2 : 1.6;
    p += `<path fill-rule="evenodd" d="M${x + rr} ${y}h${7 - 2 * rr}a${rr} ${rr} 0 0 1 ${rr} ${rr}v${7 - 2 * rr}a${rr} ${rr} 0 0 1 -${rr} ${rr}h-${7 - 2 * rr}a${rr} ${rr} 0 0 1 -${rr} -${rr}v-${7 - 2 * rr}a${rr} ${rr} 0 0 1 ${rr} -${rr}Z` +
      `M${x + 1 + rr * 0.6} ${y + 1}h${5 - 1.2 * rr}a${rr * 0.6} ${rr * 0.6} 0 0 1 ${rr * 0.6} ${rr * 0.6}v${5 - 1.2 * rr}a${rr * 0.6} ${rr * 0.6} 0 0 1 -${rr * 0.6} ${rr * 0.6}h-${5 - 1.2 * rr}a${rr * 0.6} ${rr * 0.6} 0 0 1 -${rr * 0.6} -${rr * 0.6}v-${5 - 1.2 * rr}a${rr * 0.6} ${rr * 0.6} 0 0 1 ${rr * 0.6} -${rr * 0.6}Z"/>`;
    p += `<rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="${o.forma === 'rodo' ? 1.5 : 0.8}"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${TW}" height="${TH}" viewBox="0 0 ${TW} ${TH}">` +
    `<g id="barcode" fill="#000000"><rect x="0" y="0" width="${TW}" height="${TH}" fill="#FFFFFF"/>${p}</g></svg>`;
}

async function dibuixa(text, o) {
  const r = await XE.motor.escriu(text, o);
  let svg, w, h;
  // provat: el QR admet punts rodons; rMQR, Data Matrix i Aztec només arrodonits; el Micro QR cap (no es llegiria)
  const potPunts = o.forma && o.forma !== 'quadrat' && !+o.gir &&
    (o.format === 'QRCode' || (['RMQRCode', 'DataMatrix', 'Aztec'].includes(o.format) && o.forma === 'arrodonit'));
  if (potPunts && r.symbol && r.symbol.width) { svg = svgPunts(r.symbol, o, o.format); [w, h] = midaSvg(svg); }
  else { svg = svgNet(r.svg); [w, h] = midaSvg(svg); }
  // colors i fons
  svg = svg.replace(/fill="#000000"/g, `fill="${o.color || '#000000'}"`);
  svg = svg.replace(/<rect([^>]*)fill="#FFFFFF"\/>/, o.transparent ? '' : `<rect$1fill="${o.fons || '#FFFFFF'}"/>`);
  if (!/viewBox=/.test(svg)) svg = svg.replace('<svg ', `<svg viewBox="0 0 ${w} ${h}" `);
  svg = svg.replace(/ version="1\.1"/, '');
  // logo al mig (QR, Aztec, Data Matrix): placa del color del fons + imatge
  if (o.logo && ['QRCode', 'Aztec', 'DataMatrix', 'RMQRCode'].includes(o.format)) {
    const s = Math.min(w, h) * (o.format === 'QRCode' ? 0.24 : 0.2);
    const x = (w - s) / 2, y = (h - s) / 2, m = s * 0.1;
    svg = svg.replace('</g>', `</g><rect x="${x - m}" y="${y - m}" width="${s + 2 * m}" height="${s + 2 * m}" rx="${s * 0.18}" fill="${o.transparent ? '#FFFFFF' : (o.fons || '#FFFFFF')}"/>` +
      `<image href="${o.logo}" x="${x}" y="${y}" width="${s}" height="${s}" preserveAspectRatio="xMidYMid meet"/>`);
  }
  return { svg, w, h, simbol: r.symbol };
}

// SVG -> canvas (escala sencera perquè les barres quedin nítides)
function aCanvas(svg, w, h, costat) {
  return new Promise((ok, ko) => {
    const k = Math.max(1, Math.round(costat / Math.max(w, h)));
    const c = document.createElement('canvas');
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    const img = new Image();
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    img.onload = () => { const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c); };
    img.onerror = e => { URL.revokeObjectURL(url); ko(e); };
    img.src = url;
  });
}

// es torna a llegir el codi creat, com ho faria un altre mòbil
async function comprova(svg, w, h, format, text) {
  try {
    const c = await aCanvas(svg.replace(/<svg /, '<svg style="background:#fff" '), w, h, 700);
    // sobre fons blanc (si és transparent)
    const d = document.createElement('canvas'); d.width = c.width + 40; d.height = c.height + 40;
    const x = d.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, d.width, d.height); x.drawImage(c, 20, 20);
    const r = await XE.motor.llegeix(x.getImageData(0, 0, d.width, d.height), { fort: true, invers: true, max: 1 });
    if (!r.length) return { ok: false };
    return { ok: true, igual: r[0].text === text || r[0].text.replace(/\s/g, '') === text.replace(/\s/g, ''), llegit: r[0].text, format: r[0].format };
  } catch (e) { return { ok: false }; }
}

XE.generador = { PLANTILLES, PER_FORMAT, dibuixa, aCanvas, comprova };
})();
