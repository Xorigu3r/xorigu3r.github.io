// XORIGUER ESCÀNER · què hi ha dins un codi: enllaços (amb anàlisi de seguretat), WiFi, contactes, esdeveniments, pagaments
// (SEPA/EPC i factura suïssa), criptomonedes, doble factor, productes (EAN/UPC/ISBN amb país i dígit de control), GS1...
// analitza(text, format) -> { tipus, icona, color, nom, camps: [[etiqueta, valor]], avis, dades }
'use strict';
(function () {
const XE = window.XE = window.XE || {};
const T = window.T;

const TIPUS = {
  url: ['🔗', '#5AA9F5', 'Enllaç web'],
  wifi: ['📶', '#49C4B0', 'Xarxa WiFi'],
  contacte: ['👤', '#9C8CF0', 'Contacte'],
  correu: ['📧', '#F0B44C', 'Correu electrònic'],
  tel: ['📞', '#5BD08A', 'Telèfon'],
  sms: ['💬', '#5BD08A', 'Missatge SMS'],
  geo: ['📍', '#FF7B7F', 'Ubicació'],
  event: ['📅', '#F08C5A', 'Esdeveniment'],
  pagament: ['💶', '#5BD08A', 'Pagament'],
  cripto: ['🪙', '#F7A738', 'Criptomoneda'],
  otp: ['🔐', '#E5726F', 'Doble factor (2FA)'],
  producte: ['🛒', '#FFA82E', 'Producte'],
  llibre: ['📚', '#C49A6C', 'Llibre'],
  revista: ['📰', '#C49A6C', 'Revista o diari'],
  gs1: ['🏷️', '#FFA82E', 'Dades GS1 (lot, caducitat…)'],
  factura: ['🧾', '#7FB3E8', 'Factura (Verifactu)'],
  app: ['📱', '#5AA9F5', 'Aplicació'],
  json: ['🧩', '#9BA7BD', 'Dades JSON'],
  text: ['📝', '#B9B2A5', 'Text'],
};

const camp = (llista, etiqueta, valor) => { if (valor !== undefined && valor !== null && String(valor).trim() !== '') llista.push([T(etiqueta), String(valor)]); };
const dec = s => { try { return decodeURIComponent(String(s).replace(/\+/g, ' ')); } catch (e) { return s; } };

// ------------------------------------------------------------------ dígit de control (EAN/UPC/GTIN, mòdul 10)
function digitControl(cos) {
  let s = 0;
  for (let i = cos.length - 1, k = 3; i >= 0; i--, k = k === 3 ? 1 : 3) s += (+cos[i]) * k;
  return (10 - (s % 10)) % 10;
}
const gtinValid = g => /^\d{8,14}$/.test(g) && digitControl(g.slice(0, -1)) === +g.slice(-1);

function upceAUpca(e) {
  // e = 8 xifres (sistema + 6 + control)
  if (!/^[01]\d{7}$/.test(e)) return null;
  const s = e[0], d = e.slice(1, 7), c = e[7];
  let m;
  const u = d[5];
  if ('012'.includes(u)) m = d.slice(0, 2) + u + '0000' + d.slice(2, 5);
  else if (u === '3') m = d.slice(0, 3) + '00000' + d.slice(3, 5);
  else if (u === '4') m = d.slice(0, 4) + '00000' + d[4];
  else m = d.slice(0, 5) + '0000' + u;
  return s + m + c;
}

function isbn10(isbn13) {
  if (!/^978\d{10}$/.test(isbn13)) return '';
  const c = isbn13.slice(3, 12);
  let s = 0;
  for (let i = 0; i < 9; i++) s += (+c[i]) * (10 - i);
  const r = (11 - (s % 11)) % 11;
  return c + (r === 10 ? 'X' : String(r));
}

// ------------------------------------------------------------------ prefix GS1 -> país de l'organització que va donar el codi
const PREFIXOS = [
  [0, 19, 'US'], [20, 29, '*intern'], [30, 39, 'US'], [40, 49, '*intern'], [50, 59, '*cupo'], [60, 139, 'US'], [200, 299, '*intern'],
  [300, 379, 'FR'], [380, 380, 'BG'], [383, 383, 'SI'], [385, 385, 'HR'], [387, 387, 'BA'], [389, 389, 'ME'], [400, 440, 'DE'],
  [450, 459, 'JP'], [460, 469, 'RU'], [470, 470, 'KG'], [471, 471, 'TW'], [474, 474, 'EE'], [475, 475, 'LV'], [476, 476, 'AZ'],
  [477, 477, 'LT'], [478, 478, 'UZ'], [479, 479, 'LK'], [480, 480, 'PH'], [481, 481, 'BY'], [482, 482, 'UA'], [484, 484, 'MD'],
  [485, 485, 'AM'], [486, 486, 'GE'], [487, 487, 'KZ'], [488, 488, 'TJ'], [489, 489, 'HK'], [490, 499, 'JP'], [500, 509, 'GB'],
  [520, 521, 'GR'], [528, 528, 'LB'], [529, 529, 'CY'], [530, 530, 'AL'], [531, 531, 'MK'], [535, 535, 'MT'], [539, 539, 'IE'],
  [540, 549, 'BE'], [560, 560, 'PT'], [569, 569, 'IS'], [570, 579, 'DK'], [590, 590, 'PL'], [594, 594, 'RO'], [599, 599, 'HU'],
  [600, 601, 'ZA'], [603, 603, 'GH'], [604, 604, 'SN'], [608, 608, 'BH'], [609, 609, 'MU'], [611, 611, 'MA'], [613, 613, 'DZ'],
  [615, 615, 'NG'], [616, 616, 'KE'], [618, 618, 'CI'], [619, 619, 'TN'], [620, 620, 'TZ'], [621, 621, 'SY'], [622, 622, 'EG'],
  [624, 624, 'LY'], [625, 625, 'JO'], [626, 626, 'IR'], [627, 627, 'KW'], [628, 628, 'SA'], [629, 629, 'AE'], [640, 649, 'FI'],
  [690, 699, 'CN'], [700, 709, 'NO'], [729, 729, 'IL'], [730, 739, 'SE'], [740, 740, 'GT'], [741, 741, 'SV'], [742, 742, 'HN'],
  [743, 743, 'NI'], [744, 744, 'CR'], [745, 745, 'PA'], [746, 746, 'DO'], [750, 750, 'MX'], [754, 755, 'CA'], [759, 759, 'VE'],
  [760, 769, 'CH'], [770, 771, 'CO'], [773, 773, 'UY'], [775, 775, 'PE'], [777, 777, 'BO'], [778, 779, 'AR'], [780, 780, 'CL'],
  [784, 784, 'PY'], [786, 786, 'EC'], [789, 790, 'BR'], [800, 839, 'IT'], [840, 849, 'ES'], [850, 850, 'CU'], [858, 858, 'SK'],
  [859, 859, 'CZ'], [860, 860, 'RS'], [865, 865, 'MN'], [867, 867, 'KP'], [868, 869, 'TR'], [870, 879, 'NL'], [880, 880, 'KR'],
  [883, 883, 'MM'], [884, 884, 'KH'], [885, 885, 'TH'], [888, 888, 'SG'], [890, 890, 'IN'], [893, 893, 'VN'], [896, 896, 'PK'],
  [899, 899, 'ID'], [900, 919, 'AT'], [930, 939, 'AU'], [940, 949, 'NZ'], [950, 950, '*global'], [955, 955, 'MY'], [958, 958, 'MO'],
  [977, 977, '*issn'], [978, 979, '*isbn'], [980, 980, '*rebut'], [981, 984, '*cupo'], [990, 999, '*cupo'],
];
let nomsPais = null;
function pais(codi) {
  try { nomsPais = nomsPais || new Intl.DisplayNames([window.I18N ? window.I18N.L : 'ca', 'en'], { type: 'region' }); return nomsPais.of(codi); }
  catch (e) { return codi; }
}
function prefixGs1(gtin13) {
  const p = +gtin13.slice(0, 3);
  const r = PREFIXOS.find(([a, b]) => p >= a && p <= b);
  if (!r) return null;
  const c = r[2];
  if (c[0] === '*') {
    return { especial: c.slice(1), nom: {
      intern: T('Codi intern de la botiga (pes o preu variable)'), cupo: T('Cupó de descompte'), global: T('GS1 Global Office'),
      issn: T('Publicació periòdica (ISSN)'), isbn: T('Llibre (ISBN)'), rebut: T('Rebut de devolució'),
    }[c.slice(1)] };
  }
  return { codi: c, nom: pais(c) };
}

// ------------------------------------------------------------------ GS1: identificadors d'aplicació (AI)
const AI = {
  '00': ['SSCC (palet o caixa)', 'txt'], '01': ['GTIN (producte)', 'txt'], '02': ['GTIN del contingut', 'txt'], '10': ['Lot', 'txt'],
  '11': ['Data de fabricació', 'data'], '12': ['Data de venciment del pagament', 'data'], '13': ['Data d\'envasament', 'data'],
  '15': ['Consumir preferentment abans de', 'data'], '16': ['Data de venda màxima', 'data'], '17': ['Data de caducitat', 'data'],
  '20': ['Variant', 'txt'], '21': ['Número de sèrie', 'txt'], '22': ['Variant del producte', 'txt'], '235': ['Número de sèrie ampliat', 'txt'],
  '240': ['Referència addicional', 'txt'], '241': ['Referència del client', 'txt'], '250': ['Número de sèrie secundari', 'txt'],
  '30': ['Quantitat', 'txt'], '37': ['Unitats contingudes', 'txt'], '400': ['Comanda del client', 'txt'], '401': ['Enviament (GINC)', 'txt'],
  '402': ['Enviament (GSIN)', 'txt'], '403': ['Ruta', 'txt'], '410': ['Lliurar a (GLN)', 'txt'], '411': ['Facturar a (GLN)', 'txt'],
  '412': ['Comprat a (GLN)', 'txt'], '413': ['Destinatari final (GLN)', 'txt'], '414': ['Ubicació (GLN)', 'txt'], '415': ['Facturador (GLN)', 'txt'],
  '420': ['Codi postal de lliurament', 'txt'], '421': ['Codi postal de lliurament', 'txt'], '422': ['País d\'origen', 'pais'],
  '423': ['País de primera transformació', 'txt'], '424': ['País de transformació', 'pais'], '426': ['País de tot el procés', 'pais'],
  '7003': ['Data i hora de caducitat', 'txt'], '7007': ['Data de collita', 'txt'], '8004': ['Identificador d\'actiu (GIAI)', 'txt'],
  '8005': ['Preu per unitat', 'txt'], '8008': ['Data i hora de producció', 'txt'], '8020': ['Referència de pagament', 'txt'],
  '90': ['Informació interna', 'txt'], '91': ['Informació de l\'empresa', 'txt'], '92': ['Informació de l\'empresa', 'txt'],
  '93': ['Informació de l\'empresa', 'txt'], '94': ['Informació de l\'empresa', 'txt'], '95': ['Informació de l\'empresa', 'txt'],
  '96': ['Informació de l\'empresa', 'txt'], '97': ['Informació de l\'empresa', 'txt'], '98': ['Informació de l\'empresa', 'txt'],
  '99': ['Informació de l\'empresa', 'txt'],
};
const MESURES = {
  '310': ['Pes net', 'kg'], '311': ['Llargada', 'm'], '312': ['Amplada', 'm'], '313': ['Alçada', 'm'], '314': ['Superfície', 'm²'],
  '315': ['Volum net', 'l'], '316': ['Volum net', 'm³'], '330': ['Pes brut', 'kg'], '392': ['Preu a pagar', ''], '393': ['Preu a pagar', ''],
  '390': ['Import a pagar', ''], '391': ['Import a pagar', ''],
};
function dataGs1(s) {
  if (!/^\d{6}$/.test(s)) return s;
  const a = 2000 + +s.slice(0, 2), m = +s.slice(2, 4);
  let d = +s.slice(4, 6);
  if (d === 0) d = new Date(a, m, 0).getDate(); // 00 = final de mes
  const dt = new Date(a, m - 1, d);
  return dt.toLocaleDateString(window.I18N ? window.I18N.L : 'ca', { day: 'numeric', month: 'long', year: 'numeric' });
}
function caducitat(s) {
  if (!/^\d{6}$/.test(s)) return null;
  const a = 2000 + +s.slice(0, 2), m = +s.slice(2, 4);
  let d = +s.slice(4, 6);
  if (d === 0) d = new Date(a, m, 0).getDate();
  return new Date(a, m - 1, d, 23, 59);
}
function gs1(text) {
  const parts = [...String(text).matchAll(/\((\d{2,4})\)([^(]*)/g)];
  if (!parts.length || !/^\(\d{2,4}\)/.test(text)) return null;
  return parts.map(([, ai, v]) => [ai, v]);
}
function campsGs1(ll, elems, dades) {
  for (const [ai, v] of elems) {
    const m = MESURES[ai.slice(0, 3)];
    if (ai.length === 4 && m) {
      const decs = +ai[3];
      const n = (+v / Math.pow(10, decs)).toLocaleString(window.I18N ? window.I18N.L : 'ca', { maximumFractionDigits: decs });
      camp(ll, m[0], n + (m[1] ? ' ' + m[1] : ''));
      continue;
    }
    const d = AI[ai] || AI[ai.slice(0, 2)];
    if (!d) { ll.push(['AI (' + ai + ')', v]); continue; }
    let val = v;
    if (d[1] === 'data') val = dataGs1(v);
    else if (d[1] === 'pais' && /^\d{3}$/.test(v)) val = v;
    camp(ll, d[0], val);
    if (ai === '01' || ai === '02') dades.gtin = v;
    if (ai === '17' || ai === '15') dades.caduca = caducitat(v);
    if (ai === '10') dades.lot = v;
  }
}

// ------------------------------------------------------------------ enllaços: anàlisi de seguretat
const ESCURCADORS = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'buff.ly', 'rebrand.ly', 'cutt.ly', 'shorturl.at', 'tiny.cc',
  'rb.gy', 's.id', 'qrco.de', 'bl.ink', 'short.io', 'v.gd', 'lnkd.in', 't.ly', 'tiny.one', 'urlz.fr', 'acortar.link', 'qr.codes', 'q-r.to', 'l.ead.me'];
const TLD_RARS = ['zip', 'mov', 'xyz', 'top', 'click', 'country', 'gq', 'tk', 'ml', 'cf', 'ga', 'work', 'loan', 'men', 'kim', 'rest', 'cam', 'support', 'icu', 'cyou', 'buzz', 'sbs'];
const EXT_PROGRAMES = /\.(apk|exe|msi|bat|cmd|scr|ps1|vbs|jar|dmg|pkg|appx|msix|js|hta|lnk|iso)(\?|#|$)/i;
function seguretatUrl(u) {
  const items = [];
  let nivell = 'ok';
  const pitjor = n => { if (n === 'perill' || (n === 'alerta' && nivell === 'ok')) nivell = n; };
  const host = u.hostname.toLowerCase();
  if (u.protocol === 'http:') { items.push(T('La connexió no és xifrada (http): no hi posis contrasenyes ni dades personals.')); pitjor('alerta'); }
  if (u.username || u.password || /@/.test(u.href.split('/')[2] || '')) { items.push(T('L\'enllaç amaga l\'adreça real darrere una @.')); pitjor('perill'); }
  if (host.includes('xn--') || /[^\x00-\x7F]/.test(host)) { items.push(T('El nom del web té lletres especials: podria imitar un altre web conegut.')); pitjor('perill'); }
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith('[')) { items.push(T('L\'adreça és un número IP, no un nom de web.')); pitjor('alerta'); }
  if (ESCURCADORS.some(e => host === e || host.endsWith('.' + e))) { items.push(T('És un enllaç escurçat: no se sap on porta fins que l\'obres.')); pitjor('alerta'); }
  const tld = host.split('.').pop();
  if (TLD_RARS.includes(tld)) { items.push(T('El domini acaba en .{t}, que es fa servir sovint per a estafes.', { t: tld })); pitjor('alerta'); }
  if (host.split('.').length > 5) { items.push(T('Té molts subdominis: comprova bé el nom del web.')); pitjor('alerta'); }
  if (EXT_PROGRAMES.test(u.pathname)) { items.push(T("Baixa un programa o un fitxer que s'executa. Obre'l només si te'n fies.")); pitjor('perill'); }
  if (u.href.length > 300) { items.push(T('L\'enllaç és molt llarg.')); pitjor('alerta'); }
  if (!items.length) items.push(T('No s\'ha vist res estrany. Comprova igualment que el web és el que esperes.'));
  return { nivell, items };
}

// ------------------------------------------------------------------ analitzadors de format
function partsAmbEscapament(s, sep) {
  const r = []; let a = ''; let esc = false;
  for (const ch of s) {
    if (esc) { a += ch; esc = false; } else if (ch === '\\') esc = true; else if (ch === sep) { r.push(a); a = ''; } else a += ch;
  }
  r.push(a);
  return r;
}
function clauValor(cos, sep = ';') {
  const o = {};
  for (const p of partsAmbEscapament(cos, sep)) {
    const i = p.indexOf(':');
    if (i > 0) { const k = p.slice(0, i).toUpperCase(); (o[k] = o[k] || []).push(p.slice(i + 1)); }
  }
  return o;
}

function vcard(text) {
  const linies = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
  const d = { tel: [], email: [], url: [], adr: [] };
  for (const l of linies) {
    const i = l.indexOf(':');
    if (i < 0) continue;
    const [nomP, ...params] = l.slice(0, i).split(';');
    const k = nomP.toUpperCase().replace(/^ITEM\d+\./, '');
    const v = l.slice(i + 1).replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');
    const tp = params.join(';').replace(/TYPE=/gi, '').toLowerCase();
    if (k === 'FN') d.nom = v;
    else if (k === 'N' && !d.nom) d.nom = v.split(';').slice(0, 2).reverse().join(' ').trim();
    else if (k === 'TEL') d.tel.push([v, tp]);
    else if (k === 'EMAIL') d.email.push(v);
    else if (k === 'ORG') d.org = v.replace(/;/g, ' · ');
    else if (k === 'TITLE') d.carrec = v;
    else if (k === 'URL') d.url.push(v);
    else if (k === 'ADR') d.adr.push(v.split(';').filter(Boolean).join(', '));
    else if (k === 'NOTE') d.nota = v;
    else if (k === 'BDAY') d.aniversari = v;
  }
  return d;
}

function dataIcs(s) {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?/.exec(s || '');
  if (!m) return s || '';
  const d = m[4] ? (m[7] ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5])) : new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5])) : new Date(+m[1], m[2] - 1, +m[3]);
  const L = window.I18N ? window.I18N.L : 'ca';
  return m[4] ? d.toLocaleString(L, { dateStyle: 'full', timeStyle: 'short' }) : d.toLocaleDateString(L, { dateStyle: 'full' });
}

function epc(text) {
  const l = text.split(/\r?\n/);
  if (l[0] !== 'BCD' || l.length < 7) return null;
  return { bic: l[4], nom: l[5], iban: (l[6] || '').replace(/\s/g, ''), import: l[7] || '', proposit: l[8], ref: l[9], text: l[10], info: l[11] };
}
function swissQr(text) {
  const l = text.split(/\r?\n/);
  if (l[0] !== 'SPC' || l.length < 28) return null;
  return { iban: l[3], nom: l[5], ciutat: [l[8], l[9]].filter(Boolean).join(' '), import: l[18], moneda: l[19], ref: l[28], missatge: l[29] };
}
const formataIban = s => String(s || '').replace(/\s/g, '').replace(/(.{4})/g, '$1 ').trim();
function ibanValid(s) {
  const i = String(s || '').replace(/\s/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(i)) return false;
  const r = (i.slice(4) + i.slice(0, 4)).replace(/[A-Z]/g, c => c.charCodeAt(0) - 55);
  let m = 0;
  for (const ch of r) m = (m * 10 + +ch) % 97;
  return m === 1;
}

// ------------------------------------------------------------------ analitza
const LINEALS_PRODUCTE = new Set(['EAN13', 'EAN8', 'UPCA', 'UPCE', 'ISBN', 'EANUPC']);

function analitza(text, format) {
  text = String(text || '');
  const t = text.trim();
  const camps = [];
  const dades = {};
  let tipus = 'text';
  let avis = null;
  let nom = '';
  const low = t.toLowerCase();

  // --- productes (EAN/UPC/ISBN) i ITF-14
  const nums = t.replace(/\s.*$/, ''); // sense el complement EAN-2/5 (ve després d'un espai)
  const comp = t.includes(' ') ? t.split(' ')[1] : '';
  if ((LINEALS_PRODUCTE.has(format) || format === 'ITF14' || (format === 'ITF' && nums.length === 14) || (!format && /^\d{8}$|^\d{12,14}$/.test(t)))
      && /^\d{8,14}$/.test(nums)) {
    let gtin = nums;
    if (format === 'UPCE' && nums.length === 8) { const u = upceAUpca(nums); if (u) { gtin = '0' + u; dades.upca = u; } }
    else if (nums.length === 12) gtin = '0' + nums;
    const g13 = gtin.length === 14 ? gtin.slice(1) : gtin;
    dades.gtin = gtin;
    const valid = gtinValid(nums.length === 8 && format === 'UPCE' ? '0' + (dades.upca || nums) : nums);
    dades.valid = valid;
    const pre = g13.length === 13 ? prefixGs1(g13) : (g13.length === 8 ? null : null);
    tipus = 'producte';
    if (/^97[89]/.test(g13)) {
      tipus = 'llibre';
      dades.isbn = g13;
      camp(camps, 'ISBN-13', g13);
      camp(camps, 'ISBN-10', isbn10(g13));
    } else if (/^977/.test(g13)) {
      tipus = 'revista';
      const issn = g13.slice(3, 10);
      let s = 0; for (let i = 0; i < 7; i++) s += (+issn[i]) * (8 - i);
      const c = (11 - (s % 11)) % 11;
      camp(camps, 'ISSN', issn.slice(0, 4) + '-' + issn.slice(4) + (c === 10 ? 'X' : c));
    } else {
      camp(camps, 'GTIN', gtin);
    }
    if (dades.upca) camp(camps, 'UPC-A', dades.upca);
    if (pre) {
      if (pre.especial) { if (!['isbn', 'issn'].includes(pre.especial)) camp(camps, 'Tipus', pre.nom); }
      else camp(camps, 'Registrat a', pre.nom + ' (' + g13.slice(0, 3) + ')');
      dades.intern = pre.especial === 'intern';
    }
    if (format === 'ITF14' || nums.length === 14) camp(camps, 'Nivell d\'embalatge', nums[0] === '0' ? T('Unitat') : T('Caixa o agrupació ({n})', { n: nums[0] }));
    if (comp) camp(camps, 'Complement', comp);
    camp(camps, 'Dígit de control', valid ? T('✅ correcte') : T('❌ incorrecte'));
    if (!valid) avis = { nivell: 'alerta', items: [T('El dígit de control no quadra: potser s\'ha llegit malament.')] };
    nom = tipus === 'llibre' ? T('Llibre') : tipus === 'revista' ? T('Revista o diari') : T('Producte');
    return fi();
  }

  // --- GS1 (GS1-128, GS1 DataMatrix, GS1 QR, DataBar)
  const el = gs1(t);
  if (el) {
    tipus = 'gs1';
    campsGs1(camps, el, dades);
    if (dades.gtin) {
      const g = dades.gtin.length === 14 ? dades.gtin.slice(1) : dades.gtin;
      const pre = g.length === 13 ? prefixGs1(g) : null;
      if (pre && !pre.especial) camp(camps, 'Registrat a', pre.nom);
      dades.valid = gtinValid(dades.gtin);
    }
    if (dades.caduca) {
      const dies = Math.ceil((dades.caduca - Date.now()) / 864e5);
      if (dies < 0) avis = { nivell: 'perill', items: [T('Caducat fa {n} dies.', { n: -dies })] };
      else if (dies <= 7) avis = { nivell: 'alerta', items: [T('Caduca d\'aquí a {n} dies.', { n: dies })] };
      else avis = { nivell: 'ok', items: [T('Falten {n} dies per a la data indicada.', { n: dies })] };
    }
    nom = T('Dades GS1');
    return fi();
  }

  // --- WiFi
  if (/^WIFI:/i.test(t)) {
    tipus = 'wifi';
    const kv = clauValor(t.slice(5));
    const g = k => (kv[k] ? kv[k][0] : '');
    dades.ssid = g('S'); dades.clau = g('P'); dades.seg = g('T') || 'nopass'; dades.amagada = /true/i.test(g('H'));
    camp(camps, 'Nom de la xarxa', dades.ssid);
    camp(camps, 'Contrasenya', dades.clau || T('(sense contrasenya)'));
    camp(camps, 'Seguretat', { WPA: 'WPA/WPA2', WPA2: 'WPA2', SAE: 'WPA3', WEP: 'WEP', NOPASS: T('Oberta'), '': T('Oberta') }[dades.seg.toUpperCase()] || dades.seg);
    if (dades.amagada) camp(camps, 'Xarxa amagada', T('Sí'));
    if (/^WEP$|^nopass$/i.test(dades.seg)) avis = { nivell: 'alerta', items: [T('Xarxa poc segura: no hi facis compres ni hi posis contrasenyes.')] };
    nom = dades.ssid;
    return fi();
  }

  // --- contacte
  if (/^BEGIN:VCARD/i.test(t)) {
    tipus = 'contacte';
    const v = vcard(t);
    Object.assign(dades, v);
    camp(camps, 'Nom', v.nom); camp(camps, 'Empresa', v.org); camp(camps, 'Càrrec', v.carrec);
    v.tel.forEach(([n]) => camp(camps, 'Telèfon', n)); v.email.forEach(e => camp(camps, 'Correu', e));
    v.adr.forEach(a => camp(camps, 'Adreça', a)); v.url.forEach(u => camp(camps, 'Web', u));
    camp(camps, 'Aniversari', v.aniversari); camp(camps, 'Nota', v.nota);
    nom = v.nom || v.org;
    return fi();
  }
  if (/^MECARD:/i.test(t)) {
    tipus = 'contacte';
    const kv = clauValor(t.slice(7));
    const n = (kv.N || [''])[0];
    const v = { nom: n.includes(',') ? n.split(',').reverse().join(' ').trim() : n, tel: (kv.TEL || []).map(x => [x, '']), email: kv.EMAIL || [],
      url: kv.URL || [], adr: kv.ADR || [], org: (kv.ORG || [''])[0], nota: (kv.NOTE || [''])[0], aniversari: (kv.BDAY || [''])[0] };
    Object.assign(dades, v);
    camp(camps, 'Nom', v.nom); camp(camps, 'Empresa', v.org);
    v.tel.forEach(([x]) => camp(camps, 'Telèfon', x)); v.email.forEach(e => camp(camps, 'Correu', e));
    v.adr.forEach(a => camp(camps, 'Adreça', a)); v.url.forEach(u => camp(camps, 'Web', u)); camp(camps, 'Nota', v.nota);
    nom = v.nom;
    return fi();
  }

  // --- esdeveniment
  if (/BEGIN:VEVENT/i.test(t)) {
    tipus = 'event';
    const g = k => { const m = new RegExp('^' + k + '(?:;[^:]*)?:(.*)$', 'mi').exec(t.replace(/\r?\n[ \t]/g, '')); return m ? m[1].replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1') : ''; };
    dades.titol = g('SUMMARY');
    camp(camps, 'Títol', dades.titol); camp(camps, 'Comença', dataIcs(g('DTSTART'))); camp(camps, 'Acaba', dataIcs(g('DTEND')));
    camp(camps, 'Lloc', g('LOCATION')); camp(camps, 'Descripció', g('DESCRIPTION'));
    nom = dades.titol;
    return fi();
  }

  // --- pagaments
  const p = epc(t);
  if (p) {
    tipus = 'pagament';
    Object.assign(dades, p);
    camp(camps, 'Beneficiari', p.nom); camp(camps, 'IBAN', formataIban(p.iban)); camp(camps, 'BIC', p.bic);
    if (p.import) camp(camps, 'Import', p.import.replace(/^([A-Z]{3})(.*)$/, '$2 $1'));
    camp(camps, 'Referència', p.ref); camp(camps, 'Concepte', p.text); camp(camps, 'Informació', p.info);
    avis = ibanValid(p.iban) ? { nivell: 'ok', items: [T('L\'IBAN és vàlid. Comprova igualment el beneficiari abans de pagar.')] }
      : { nivell: 'perill', items: [T('L\'IBAN no és vàlid.')] };
    nom = T('Transferència SEPA');
    return fi();
  }
  const sw = swissQr(t);
  if (sw) {
    tipus = 'pagament';
    Object.assign(dades, sw);
    camp(camps, 'Beneficiari', sw.nom); camp(camps, 'Població', sw.ciutat); camp(camps, 'IBAN', formataIban(sw.iban));
    camp(camps, 'Import', [sw.import, sw.moneda].filter(Boolean).join(' ')); camp(camps, 'Referència', sw.ref); camp(camps, 'Missatge', sw.missatge);
    avis = ibanValid(sw.iban) ? null : { nivell: 'perill', items: [T('L\'IBAN no és vàlid.')] };
    nom = T('Factura amb QR (Suïssa)');
    return fi();
  }

  // --- doble factor
  if (/^otpauth(-migration)?:\/\//i.test(t)) {
    tipus = 'otp';
    try {
      const u = new URL(t);
      const etiqueta = dec(u.pathname.replace(/^\/+/, ''));
      const [emissor, compte] = etiqueta.includes(':') ? etiqueta.split(':') : [u.searchParams.get('issuer') || '', etiqueta];
      camp(camps, 'Servei', u.searchParams.get('issuer') || emissor); camp(camps, 'Compte', compte);
      camp(camps, 'Tipus', u.host.toUpperCase()); camp(camps, 'Xifres', u.searchParams.get('digits') || '6');
      if (u.searchParams.get('period')) camp(camps, 'Període', u.searchParams.get('period') + ' s');
      nom = u.searchParams.get('issuer') || emissor || compte;
    } catch (e) { nom = T('Doble factor (2FA)'); }
    avis = { nivell: 'alerta', items: [T('Conté la clau secreta d\'un doble factor. No la comparteixis amb ningú.')] };
    return fi();
  }

  // --- criptomonedes
  const cm = /^(bitcoin|ethereum|litecoin|bitcoincash|dogecoin|monero|lightning|solana|tron|cardano):([^?]+)(\?.*)?$/i.exec(t);
  if (cm) {
    tipus = 'cripto';
    const q = new URLSearchParams(cm[3] || '');
    camp(camps, 'Moneda', cm[1][0].toUpperCase() + cm[1].slice(1).toLowerCase()); camp(camps, 'Adreça', cm[2]);
    camp(camps, 'Import', q.get('amount') || q.get('value')); camp(camps, 'Etiqueta', q.get('label')); camp(camps, 'Missatge', q.get('message'));
    dades.adreca = cm[2];
    avis = { nivell: 'alerta', items: [T('Els pagaments amb criptomonedes no es poden desfer. Comprova bé l\'adreça.')] };
    nom = cm[1];
    return fi();
  }

  // --- telèfon, SMS, correu, ubicació
  if (/^tel:/i.test(t)) { tipus = 'tel'; dades.num = dec(t.slice(4)); camp(camps, 'Número', dades.num); nom = dades.num; return fi(); }
  if (/^(sms|smsto|mms|mmsto):/i.test(t)) {
    tipus = 'sms';
    const m = /^(?:sms|smsto|mms|mmsto):([^:?]*)[:?]?(?:body=)?(.*)$/i.exec(t);
    dades.num = dec(m[1]); dades.msg = dec(m[2] || '');
    camp(camps, 'Número', dades.num); camp(camps, 'Missatge', dades.msg); nom = dades.num;
    return fi();
  }
  if (/^mailto:/i.test(t) || /^MATMSG:/i.test(t)) {
    tipus = 'correu';
    if (/^MATMSG:/i.test(t)) {
      const kv = clauValor(t.slice(7));
      dades.a = (kv.TO || [''])[0]; dades.assumpte = (kv.SUB || [''])[0]; dades.cos = (kv.BODY || [''])[0];
    } else {
      const [a, q] = t.slice(7).split('?');
      const s = new URLSearchParams(q || '');
      dades.a = dec(a); dades.assumpte = s.get('subject') || ''; dades.cos = s.get('body') || '';
    }
    camp(camps, 'Per a', dades.a); camp(camps, 'Assumpte', dades.assumpte); camp(camps, 'Missatge', dades.cos);
    nom = dades.a;
    return fi();
  }
  if (/^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(t)) { tipus = 'correu'; dades.a = t; camp(camps, 'Adreça', t); nom = t; return fi(); }
  if (/^geo:/i.test(t)) {
    tipus = 'geo';
    const m = /^geo:([-\d.]+),([-\d.]+)(?:,[-\d.]+)?(?:\?(.*))?$/i.exec(t);
    if (m) {
      dades.lat = +m[1]; dades.lon = +m[2];
      const q = new URLSearchParams(m[3] || '');
      camp(camps, 'Latitud', m[1]); camp(camps, 'Longitud', m[2]); camp(camps, 'Lloc', q.get('q'));
    }
    nom = T('Ubicació');
    return fi();
  }
  if (/^(market|itms-apps|itms-services):/i.test(t)) { tipus = 'app'; camp(camps, 'Enllaç', t); nom = T('Aplicació'); return fi(); }

  // --- enllaços web
  let url = null;
  if (/^https?:\/\//i.test(t)) { try { url = new URL(t); } catch (e) { /* no */ } }
  else if (/^www\.[^\s]+\.[a-z]{2,}/i.test(t)) { try { url = new URL('https://' + t); } catch (e) { /* no */ } }
  if (url && !/\s/.test(t)) {
    tipus = 'url';
    dades.url = url.href;
    dades.host = url.hostname;
    camp(camps, 'Web', url.hostname);
    if (url.pathname.length > 1) camp(camps, 'Pàgina', dec(url.pathname));
    // casos especials
    const h = url.hostname.replace(/^www\./, '');
    if (/agenciatributaria\.gob\.es$/.test(h) && /ValidarQR/i.test(url.pathname)) {
      tipus = 'factura';
      const s = url.searchParams;
      camps.length = 0;
      camp(camps, 'NIF de qui factura', s.get('nif')); camp(camps, 'Número de factura', s.get('numserie'));
      camp(camps, 'Data', s.get('fecha')); camp(camps, 'Import', s.get('importe') ? s.get('importe') + ' €' : '');
      nom = T('Factura (Verifactu)');
    } else if (h === 'wa.me' || h === 'api.whatsapp.com') {
      dades.icona = '💬'; nom = 'WhatsApp';
      const tel = url.pathname.replace(/\D/g, '') || url.searchParams.get('phone');
      camp(camps, 'Número', tel ? '+' + tel : ''); camp(camps, 'Missatge', url.searchParams.get('text'));
    } else if (/(^|\.)google\.[a-z.]+$/.test(h) && /\/maps/.test(url.pathname) || h === 'maps.app.goo.gl' || h === 'goo.gl' && /maps/.test(url.pathname)) {
      dades.icona = '🗺️'; nom = T('Google Maps');
    } else if (/(^|\.)youtube\.com$|^youtu\.be$/.test(h)) { dades.icona = '▶️'; nom = 'YouTube'; }
    else if (/(^|\.)instagram\.com$/.test(h)) { dades.icona = '📸'; nom = 'Instagram'; }
    else if (/(^|\.)(facebook|fb)\.com$/.test(h)) { dades.icona = '👍'; nom = 'Facebook'; }
    else if (/(^|\.)(x|twitter)\.com$/.test(h)) { dades.icona = '✖️'; nom = 'X'; }
    else if (/(^|\.)linkedin\.com$/.test(h)) { dades.icona = '💼'; nom = 'LinkedIn'; }
    else if (/(^|\.)tiktok\.com$/.test(h)) { dades.icona = '🎵'; nom = 'TikTok'; }
    else if (/(^|\.)spotify\.com$/.test(h)) { dades.icona = '🎧'; nom = 'Spotify'; }
    else if (/^play\.google\.com$|^apps\.apple\.com$/.test(h)) { dades.icona = '📱'; nom = T('Botiga d\'aplicacions'); }
    else nom = url.hostname;
    if (tipus === 'url') avis = seguretatUrl(url);
    return fi();
  }

  // --- JSON
  if (/^[{[]/.test(t)) {
    try { const j = JSON.parse(t); tipus = 'json'; dades.bonic = JSON.stringify(j, null, 2); nom = T('Dades JSON'); return fi(); } catch (e) { /* no */ }
  }

  // --- text
  tipus = 'text';
  const linies = t.split(/\r?\n/).length;
  nom = t.split(/\r?\n/)[0].slice(0, 60);
  if (/^\d+$/.test(t)) camp(camps, 'Xifres', t.length);
  else { camp(camps, 'Caràcters', [...t].length); if (linies > 1) camp(camps, 'Línies', linies); }
  return fi();

  function fi() {
    const [icona, color, nomTipus] = TIPUS[tipus];
    return { tipus, icona: dades.icona || icona, color, nomTipus: T(nomTipus), nom: nom || T(nomTipus), camps, avis, dades, text };
  }
}

XE.contingut = { analitza, TIPUS, digitControl, gtinValid, ibanValid, formataIban, upceAUpca };
})();
