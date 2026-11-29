// XORIGUER ESCÀNER · «Com fer aquest codi a l'Excel»: per a cada tipus de codi, la fórmula que el dibuixa en un Excel normal
// i un .xlsx de mostra (sense biblioteques: ZIP de fitxers.js). Totes les receptes s'han provat amb l'Excel de Microsoft 365
// (obrir, exportar a PDF i tornar a llegir les barres):
//   - amb FONT (sense Internet): Code 39, Code 128, EAN-13, EAN-8, UPC-A, ISBN.
//     Les fonts «Libre Barcode …» són fonts del núvol d'Office: l'Excel 365 les baixa sol; en altres versions cal instal·lar-les.
//   - amb la funció IMAGE (Excel 365 i Internet) i el servei bwip-js: QR, Data Matrix, PDF417, Aztec, MaxiCode, Codabar, ITF, Code 39 Ext.,
//     Code 93, UPC-E, GS1 DataBar, GS1-128… (el valor s'envia a bwipjs-api.metafloor.com per dibuixar-lo).
// A les fórmules, {A} és la cel·la amb el valor (A2, A3…).
'use strict';
(function () {
const XE = window.XE = window.XE || {};

// ------------------------------------------------------------------ text per a les fonts (el mateix que calcula la fórmula)
// Code 128 amb «Libre Barcode 128»: joc B; valors -> caràcters: 0 -> Â (194), 1–94 -> +32, 95–106 -> +100 (inici Ì, final Î)
function code128Font(text) {
  if (!/^[\x20-\x7E]+$/.test(text)) return null;
  const vals = [104, ...[...text].map(c => c.charCodeAt(0) - 32)];
  const chk = vals.reduce((s, v, i) => s + v * (i || 1), 0) % 103;
  const car = v => String.fromCharCode(v === 0 ? 194 : v <= 94 ? v + 32 : v + 100);
  return [...vals, chk, 106].map(car).join('');
}
// EAN-13 amb «Libre Barcode EAN13 Text»: 1a xifra, 6 xifres en joc A (A–J) o B (K–T) segons la 1a, «*», 6 xifres joc C (a–j), «+»
const PARITAT = ['AAAAAA', 'AABABB', 'AABBAB', 'AABBBA', 'ABAABB', 'ABBAAB', 'ABBBAA', 'ABABAB', 'ABABBA', 'ABBABA'];
function ctrl(cos) { let s = 0; for (let i = cos.length - 1, k = 3; i >= 0; i--, k = k === 3 ? 1 : 3) s += (+cos[i]) * k; return (10 - (s % 10)) % 10; }
function ean13Font(v) {
  let c = String(v).replace(/\D/g, '');
  if (c.length === 12) c += ctrl(c);
  if (c.length !== 13) return null;
  const p = PARITAT[+c[0]];
  let t = c[0];
  for (let i = 0; i < 6; i++) t += String.fromCharCode(+c[i + 1] + (p[i] === 'A' ? 65 : 75));
  t += '*';
  for (let i = 0; i < 6; i++) t += String.fromCharCode(+c[i + 7] + 97);
  return t + '+';
}
function ean8Font(v) {
  const c = String(v).replace(/\D/g, '');
  if (c.length !== 8) return null;
  return ':' + [...c.slice(0, 4)].map(d => String.fromCharCode(+d + 65)).join('') + '*' + [...c.slice(4)].map(d => String.fromCharCode(+d + 97)).join('') + '+';
}

// ------------------------------------------------------------------ fórmules
const F39 = '"*"&{A}&"*"';
const F128 = 'LET(t,{A},v,CODE(MID(t,SEQUENCE(LEN(t)),1))-32,c,MOD(104+SUMPRODUCT(v,SEQUENCE(LEN(t))),103),UNICHAR(204)&SUBSTITUTE(t," ",UNICHAR(194))&UNICHAR(IF(c=0,194,IF(c<95,c+32,c+100)))&UNICHAR(206))';
const fEan13 = valor => 'LET(v,' + valor + ',c,IF(LEN(v)=12,v&MOD(10-MOD(SUMPRODUCT(--MID(v,SEQUENCE(12),1),IF(ISODD(SEQUENCE(12)),1,3)),10),10),v),' +
  'p,CHOOSE(--LEFT(c,1)+1,"AAAAAA","AABABB","AABBAB","AABBBA","ABAABB","ABBAAB","ABBBAA","ABABAB","ABABBA","ABBABA"),' +
  'LEFT(c,1)&CONCAT(CHAR(--MID(c,SEQUENCE(6,1,2),1)+IF(MID(p,SEQUENCE(6),1)="A",65,75)))&"*"&CONCAT(CHAR(--MID(c,SEQUENCE(6,1,8),1)+97))&"+")';
const FEAN8 = '":"&CONCAT(CHAR(--MID({A},SEQUENCE(4),1)+65))&"*"&CONCAT(CHAR(--MID({A},SEQUENCE(4,1,5),1)+97))&"+"';
const BWIP = 'https://bwipjs-api.metafloor.com/?bcid=';
const fImatge = (bcid, extra = '') => `IMAGE("${BWIP}${bcid}${extra}&scale=3&text="&ENCODEURL({A}))`;

// tipus que es dibuixen amb IMAGE: format del lector -> identificador de bwip-js
const IMATGE = {
  QRCode: 'qrcode', QRCodeModel2: 'qrcode', MicroQRCode: 'microqrcode', DataMatrix: 'datamatrix', Aztec: 'azteccode', AztecCode: 'azteccode',
  PDF417: 'pdf417', CompactPDF417: 'pdf417compact', MicroPDF417: 'micropdf417', MaxiCode: 'maxicode', Codabar: 'rationalizedCodabar',
  ITF: 'interleaved2of5', ITF14: 'itf14', Code93: 'code93', UPCE: 'upce', DataBar: 'databaromni', DataBarOmni: 'databaromni',
  DataBarStk: 'databarstacked', DataBarStkOmni: 'databarstackedomni', DataBarLtd: 'databarlimited', DataBarExp: 'databarexpanded',
  DataBarExpStk: 'databarexpandedstacked', Code32: 'code32', Telepen: 'telepen', TelepenAlpha: 'telepen', TelepenNumeric: 'telepennumeric',
  Code39Ext: 'code39ext', Code39: 'code39', Code128: 'code128', EAN13: 'ean13', EAN8: 'ean8', UPCA: 'upca', ISBN: 'isbn',
};

// -> { metode: 'font'|'imatge', font, noms[], text, formula (amb {A}), nota, requisit } o null
function recepta(format, sid, ct, valor) {
  const v = String(valor || '');
  const gs1 = ct === 'GS1' || /^\](C1|d2|Q3|e0)/.test(sid || '');
  if (!gs1) {
    if ((format === 'Code39' || format === 'Code39Std') && /^[0-9A-Z\-. $/+%]+$/.test(v)) {
      return { metode: 'font', font: 'Libre Barcode 39', noms: ['Libre Barcode 39', 'Free 3 of 9', '3 of 9 Barcode', 'Free 3 of 9 Extended'],
        text: '*' + v + '*', formula: F39, nota: 'asteriscs', requisit: 'qualsevol' };
    }
    // Code 39 Extended: «Libre Barcode 39 Extended» no és font del núvol d'Office i l'Excel en posava una altra (no es llegia):
    // es fa amb IMAGE, com la resta
    if (format === 'Code128' && code128Font(v)) {
      return { metode: 'font', font: 'Libre Barcode 128', noms: ['Libre Barcode 128'], text: code128Font(v), formula: F128, nota: 'control', requisit: '365' };
    }
    if ((format === 'EAN13' || format === 'ISBN') && ean13Font(v)) {
      const isbn = format === 'ISBN' || /^97[89]/.test(v);
      return { metode: 'font', font: 'Libre Barcode EAN13 Text', noms: ['Libre Barcode EAN13 Text'], text: ean13Font(v),
        formula: fEan13(isbn ? 'SUBSTITUTE({A},"-","")' : '{A}'), nota: 'ean', requisit: '365' };
    }
    if (format === 'UPCA' && /^\d{11,12}$/.test(v)) {
      return { metode: 'font', font: 'Libre Barcode EAN13 Text', noms: ['Libre Barcode EAN13 Text'], text: ean13Font('0' + v),
        formula: fEan13('"0"&{A}'), nota: 'ean', requisit: '365' };
    }
    if (format === 'EAN8' && ean8Font(v)) {
      return { metode: 'font', font: 'Libre Barcode EAN13 Text', noms: ['Libre Barcode EAN13 Text'], text: ean8Font(v), formula: FEAN8, nota: 'ean', requisit: '365' };
    }
  }
  // la resta: imatge feta per bwip-js amb la funció IMAGE
  let bcid = IMATGE[format];
  if (gs1) bcid = { Code128: 'gs1-128', DataMatrix: 'gs1datamatrix', QRCode: 'gs1qrcode', QRCodeModel2: 'gs1qrcode' }[format] || bcid;
  if (!bcid || !v) return null;
  return { metode: 'imatge', font: '', noms: [''], text: v, formula: fImatge(bcid, bcid === 'code93' ? '&includecheck' : ''), nota: 'imatge', requisit: 'imatge', bcid };
}

// ------------------------------------------------------------------ fórmula -> format del fitxer .xlsx
// Les funcions noves porten el prefix _xlfn. i els noms de LET, _xlpm. (si no, l'Excel diu #NAME?)
const NOVES = ['LET', 'SEQUENCE', 'CONCAT', 'UNICHAR', 'ENCODEURL', 'IMAGE'];
function perFitxer(f) {
  let r = f;
  // noms de LET (fora de les cometes): t, v, c, p
  if (/\bLET\(/.test(r)) {
    r = r.split('"').map((tros, i) => (i % 2 ? tros : tros.replace(/\b(t|v|c|p)\b(?!\()/g, '_xlpm.$1'))).join('"');
  }
  for (const n of NOVES) r = r.replace(new RegExp('\\b' + n + '\\(', 'g'), '_xlfn.' + n + '(');
  return r;
}

// ------------------------------------------------------------------ fórmula per a un Excel en castellà (noms i «;»)
// Comprovat amb Range.Formula2Local d'un Excel en castellà (21/11/2026).
const ES = { LET: 'LET', SEQUENCE: 'SECUENCIA', CONCAT: 'CONCAT', UNICHAR: 'UNICAR', ENCODEURL: 'URLCODIF', IMAGE: 'IMAGEN', CODE: 'CODIGO',
  MID: 'EXTRAE', LEN: 'LARGO', MOD: 'RESIDUO', SUMPRODUCT: 'SUMAPRODUCTO', SUBSTITUTE: 'SUSTITUIR', IF: 'SI', CHAR: 'CARACTER',
  CHOOSE: 'ELEGIR', LEFT: 'IZQUIERDA', ISODD: 'ES.IMPAR' };
function aCastella(f) {
  return f.split('"').map((tros, i) => (i % 2 ? tros
    : tros.replace(/\b([A-Z]+)\(/g, (m, n) => (ES[n] || n) + '(').replace(/,/g, ';'))).join('"');
}

// ------------------------------------------------------------------ .xlsx (un full) amb una fila per exemple
// files: [{ nom, valor, r (recepta), font (opcional: un dels noms), nota }]; textos: etiquetes i notes ja traduïdes
const x = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function xlsx(files, textos) {
  const T = textos;
  // fonts: 0 Calibri, 1 negreta, 2 Consolas, 3 cursiva petita, 4… una per cada font de codi de barres
  const nomsFont = [...new Set(files.filter(f => f.r.metode === 'font').map(f => f.font || f.r.font))];
  const estilFont = n => 4 + nomsFont.indexOf(n);
  const txt = (ref, s, estil = 0) => `<c r="${ref}" t="inlineStr"${estil ? ` s="${estil}"` : ''}><is><t xml:space="preserve">${x(s)}</t></is></c>`;
  const fila = (n, cel, alt) => `<row r="${n}"${alt ? ` ht="${alt}" customHeight="1"` : ''}>${cel.join('')}</row>`;
  const out = [fila(1, [txt('A1', T.valor, 1), txt('B1', T.codi, 1), txt('C1', T.tipus, 1), txt('D1', T.font, 1), txt('E1', T.formula, 1), txt('F1', T.formulaEs, 1), txt('G1', T.nota, 1)])];
  files.forEach((f, i) => {
    const n = i + 2, A = 'A' + n, r = f.r;
    const fo = r.formula.replace(/\{A\}/g, A);
    const estil = r.metode === 'font' ? estilFont(f.font || r.font) : 0;
    // les fórmules amb SEQUENCE/LET es desen com a fórmula de matriu perquè també les calculi bé un Excel 2021
    const matriu = /SEQUENCE|LET\(/.test(fo);
    const fx = `<f${matriu ? ` t="array" ref="B${n}"` : ''}>${x(perFitxer(fo))}</f>`;
    const b = r.metode === 'font' ? `<c r="B${n}" s="${estil}" t="str">${fx}<v>${x(r.text)}</v></c>` : `<c r="B${n}">${fx}</c>`;
    out.push(fila(n, [txt(A, f.valor, 2), b, txt('C' + n, f.nom), txt('D' + n, r.metode === 'font' ? (f.font || r.font) : T.ambImatge),
      txt('E' + n, '=' + fo, 2), txt('F' + n, '=' + aCastella(fo), 2), txt('G' + n, f.nota || '', 3)], r.metode === 'font' ? 62 : 110));
  });
  let n = files.length + 3;
  T.peu.forEach((t, i) => { out.push(fila(n, [txt('A' + n, t, i ? 0 : 1)])); n++; });
  const full = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<cols><col min="1" max="1" width="30" customWidth="1"/><col min="2" max="2" width="75" customWidth="1"/><col min="3" max="3" width="22" customWidth="1"/><col min="4" max="4" width="26" customWidth="1"/><col min="5" max="6" width="60" customWidth="1"/><col min="7" max="7" width="40" customWidth="1"/></cols>
<sheetData>${out.join('')}</sheetData></worksheet>`;
  const fonts = nomsFont.map(nom => `<font><sz val="34"/><name val="${x(nom)}"/></font>`).join('');
  const xfs = nomsFont.map((_, i) => `<xf numFmtId="0" fontId="${4 + i}" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`).join('');
  const estils = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="${4 + nomsFont.length}"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><sz val="11"/><name val="Consolas"/></font><font><i/><sz val="9"/><name val="Calibri"/></font>${fonts}</fonts>
<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="${4 + nomsFont.length}"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf>
<xf numFmtId="49" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>${xfs}</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
  return paquet(T.full, full, estils);
}

// ------------------------------------------------------------------ paquet .xlsx, amb el tipus MIME de l'Excel
// (si el Blob diu «application/zip», Android desa «codi.xlsx.zip» i l'Excel no l'obre: passava a la 1.0.3)
const MIME_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const enc = s => new TextEncoder().encode(s);
// o: { png (Uint8Array), pngW, pngH (px), pngCol, pngFila (comencen a 0), area (àrea d'impressió, «$B$1:$B$2») }
function paquet(nomFull, full, estils, o = {}) {
  const nf = x(nomFull.slice(0, 31));
  const parts = [
    { nom: '[Content_Types].xml', dades: enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${o.png ? '<Default Extension="png" ContentType="image/png"/>' : ''}
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>${o.png ? '<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>' : ''}
<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`) },
    { nom: '_rels/.rels', dades: enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`) },
    { nom: 'xl/workbook.xml', dades: enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${nf}" sheetId="1" r:id="rId1"/></sheets>${o.area ? `<definedNames><definedName name="_xlnm.Print_Area" localSheetId="0">'${nf.replace(/'/g, "''")}'!${o.area}</definedName></definedNames>` : ''}<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`) },
    { nom: 'xl/_rels/workbook.xml.rels', dades: enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`) },
    { nom: 'xl/worksheets/sheet1.xml', dades: enc(full) },
    { nom: 'xl/styles.xml', dades: enc(estils) },
  ];
  if (o.png) {
    const cx = Math.round(o.pngW * 9525), cy = Math.round(o.pngH * 9525);
    parts.push(
      { nom: 'xl/worksheets/_rels/sheet1.xml.rels', dades: enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/></Relationships>`) },
      { nom: 'xl/drawings/_rels/drawing1.xml.rels', dades: enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image1.png"/></Relationships>`) },
      { nom: 'xl/drawings/drawing1.xml', dades: enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><xdr:oneCellAnchor><xdr:from><xdr:col>${o.pngCol}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${o.pngFila}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:ext cx="${cx}" cy="${cy}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="2" name="Codi"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData fPrintsWithSheet="0"/></xdr:oneCellAnchor></xdr:wsDr>`) },
      { nom: 'xl/media/image1.png', dades: o.png });
  }
  return new Blob([XE.fitxers.zip(parts)], { type: MIME_XLSX });
}

// ------------------------------------------------------------------ un sol codi, com l'etiqueta: el text a dalt (B1) i el codi a sota (B2)
// A2 = valor (es pot canviar), B1 = A2 en lletra gran, B2 = la fórmula. A sota, la fórmula escrita i com fer-la servir.
// png (opcional { dades, w, h }): com ha de quedar en imprimir, a la columna D (no s'imprimeix). textos: etiquetes traduïdes.
// fórmula de les barres quan la cel·la no porta el principi del codi (p): ="*L"&A2&"*" a Code 39, "L"&A2 dins de les altres
function ambPrefix(r, p, ref) {
  const pq = p.replace(/"/g, '""');
  return r.formula === '"*"&{A}&"*"' ? `"*${pq}"&${ref}&"*"` : r.formula.replace(/\{A\}/g, `"${pq}"&${ref}`);
}
// sobre (opcional { text, treu }): el text de B1. treu > 0 = el valor sense els primers «treu» caràcters (EXTRAE, segueix A2);
// un text que no és el final del valor va escrit tal qual.
function etiqueta(valor, r, textos, png, sobre) {
  const T = textos;
  const txt = (ref, s, estil = 0) => `<c r="${ref}" t="inlineStr"${estil ? ` s="${estil}"` : ''}><is><t xml:space="preserve">${x(s)}</t></is></c>`;
  const fila = (n, cel, alt) => `<row r="${n}"${alt ? ` ht="${alt}" customHeight="1"` : ''}>${cel.join('')}</row>`;
  const fo = r.formula.replace(/\{A\}/g, 'A2');
  const matriu = /SEQUENCE|LET\(/.test(fo);
  const fx = `<f${matriu ? ' t="array" ref="B2"' : ''}>${x(perFitxer(fo))}</f>`;
  const font = r.metode === 'font';
  // estils: 0 normal, 1 negreta, 2 Consolas, 3 cursiva, 4 text gran centrat, 5 codi de barres, 6 centrat (IMAGE)
  const b2 = font ? `<c r="B2" s="5" t="str">${fx}<v>${x(r.text)}</v></c>` : `<c r="B2" s="6">${fx}</c>`;
  const textB1 = sobre && sobre.text != null ? sobre.text : valor;
  const treu = sobre && sobre.treu > 0 ? sobre.treu : 0;
  const fB1 = treu ? `MID(A2,${treu + 1},LEN(A2))` : 'A2';
  const b1 = textB1 === valor || treu ? `<c r="B1" s="4" t="str"><f>${fB1}</f><v>${x(textB1)}</v></c>` : txt('B1', textB1, 4);
  const files = [
    fila(1, [txt('A1', T.valor, 1), b1, png ? txt('D1', T.aixi, 1) : ''], 42),
    fila(2, [txt('A2', valor, 2), b2], font ? (r.nota === 'ean' ? 80 : 64) : 150),
    fila(4, [txt('A4', T.formula, 1), txt('B4', '=' + fo, 2)]),
    fila(5, [txt('A5', T.formulaEs, 1), txt('B5', '=' + aCastella(fo), 2)]),
  ];
  let n = 6;
  if (treu) {
    // opció 1 (a dalt): a A2 el codi sencer (LTP0002); B1 en treu el principi amb EXTRAE
    const es = aCastella(fB1);
    files.push(fila(3, [txt('A3', T.opcio1.replace('{p}', valor.slice(0, treu)), 3)], 30));
    files.push(fila(n, [txt('A' + n, T.formulaB1, 1), txt('B' + n, `=${fB1}   (${T.formulaEs}: =${es})   ${T.notaB1.replace('{n}', treu)}`, 2)], 48)); n++;
    // opció 2: a A escrius el codi sense el principi (TP0002) i la fórmula de les barres l'hi afegeix (="*L"&A&"*")
    const p = valor.slice(0, treu);
    n++;
    const a = n + 1, refA = 'A' + a;
    const fo2 = ambPrefix(r, p, refA);
    const m2 = /SEQUENCE|LET\(/.test(fo2);
    const fx2 = `<f${m2 ? ` t="array" ref="B${a + 1}"` : ''}>${x(perFitxer(fo2))}</f>`;
    files.push(fila(n, [txt('A' + n, T.opcio2.replace(/\{p\}/g, p), 1)], 36)); n++;
    files.push(fila(n, [txt('A' + n, textB1, 2), `<c r="B${n}" s="4" t="str"><f>${refA}</f><v>${x(textB1)}</v></c>`], 42)); n++;
    files.push(fila(n, [font ? `<c r="B${n}" s="5" t="str">${fx2}<v>${x(r.text)}</v></c>` : `<c r="B${n}" s="6">${fx2}</c>`],
      font ? (r.nota === 'ean' ? 80 : 64) : 150)); n++;
    files.push(fila(n, [txt('A' + n, T.formulaText, 1), txt('B' + n, '=' + refA, 2)])); n++;
    files.push(fila(n, [txt('A' + n, T.formulaBarres, 1), txt('B' + n, '=' + fo2, 2)])); n++;
    files.push(fila(n, [txt('A' + n, T.formulaEs, 1), txt('B' + n, '=' + aCastella(fo2), 2)])); n++;
    n++;
  }
  if (font) {
    files.push(fila(n, [txt('A' + n, T.font, 1), txt('B' + n, r.font)])); n++;
    files.push(fila(n, [txt('A' + n, T.textB2, 1), txt('B' + n, r.text + '   ' + T.textB2Nota)], 48)); n++;
  }
  n++;
  for (const t of T.peu) { files.push(fila(n, [txt('B' + n, t, 3)], 30)); n++; }
  const full = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetViews><sheetView workbookViewId="0" tabSelected="1"><selection activeCell="B2" sqref="B2"/></sheetView></sheetViews>
<cols><col min="1" max="1" width="24" customWidth="1"/><col min="2" max="2" width="${font ? 62 : 40}" customWidth="1"/><col min="3" max="3" width="3" customWidth="1"/><col min="4" max="4" width="50" customWidth="1"/></cols>
<sheetData>${files.sort((p, q) => +p.match(/r="(\d+)"/)[1] - +q.match(/r="(\d+)"/)[1]).join('')}</sheetData><printOptions horizontalCentered="1"/><pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>${png ? '<drawing r:id="rId1"/>' : ''}</worksheet>`;
  const mida = font ? (r.nota === 'ean' ? 60 : 44) : 11;
  const estils = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="6"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><sz val="11"/><name val="Consolas"/></font><font><i/><sz val="10"/><name val="Calibri"/></font><font><sz val="28"/><name val="Calibri"/></font><font><sz val="${mida}"/><name val="${x(font ? r.font : 'Calibri')}"/></font></fonts>
<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="49" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="bottom"/></xf>
<xf numFmtId="0" fontId="5" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
  const o = { area: '$B$1:$B$2' };
  if (png) Object.assign(o, { png: png.dades, pngW: png.w, pngH: png.h, pngCol: 3, pngFila: 1 });
  return paquet(T.full, full, estils, o);
}

// un exemple de cada tipus (per a l'«Excel amb tots els tipus»): [nom, format, valor, identificador GS1]
const EXEMPLES = [
  ['Code 39', 'Code39', 'LTP0002'], ['Code 39 Extended', 'Code39Ext', 'Xoriguer-39'], ['Code 128', 'Code128', 'XORIGUER-001'],
  ['EAN-13', 'EAN13', '8410076472038'], ['EAN-8', 'EAN8', '84012340'], ['UPC-A', 'UPCA', '036000291452'], ['ISBN', 'ISBN', '978-84-95293-63-3'],
  ['UPC-E', 'UPCE', '01234565'], ['ITF-14', 'ITF14', '18401234567892'], ['ITF', 'ITF', '12345678'], ['Code 93', 'Code93', 'XORIGUER-93'],
  ['Codabar', 'Codabar', 'A40156B'], ['GS1-128', 'Code128', '(01)08412345678905(10)LOT42', ']C1'], ['GS1 DataBar', 'DataBar', '(01)08412345678905', ']e0'],
  ['QR Code', 'QRCode', 'https://xoriguer.dev'], ['Data Matrix', 'DataMatrix', 'Xoriguer'], ['PDF417', 'PDF417', 'Xoriguer'],
  ['Aztec', 'Aztec', 'Xoriguer'], ['MaxiCode', 'MaxiCode', 'Xoriguer'], ['Micro QR', 'MicroQRCode', '12345'],
];
function filesExemple() {
  const r = [];
  for (const [nom, format, valor, sid] of EXEMPLES) {
    const rc = recepta(format, sid || '', sid ? 'GS1' : 'Text', valor);
    if (rc) r.push({ nom, valor, r: rc });
  }
  return r;
}

XE.excel = { recepta, xlsx, etiqueta, ambPrefix, MIME_XLSX, filesExemple, perFitxer, aCastella, code128Font, ean13Font, ean8Font };
})();
