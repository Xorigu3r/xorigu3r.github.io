// Full resum per al gestor: Excel (.xlsx de veritat, fet a mà amb zip.js) o CSV (separat per «;», coma decimal).
import { T_ } from './util.js';
import { creaZip } from './zip.js';

const xml = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const lletra = (i) => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };

/** files: factures amb camps; retorna {capcalera, files: [[...]]} amb valors bruts (Date, number, string). */
function taula(factures) {
  const capcalera = [T_('Data'), T_('Emissor'), T_('NIF'), T_('Número'), T_('Base'), T_('IVA'), T_('Total'), T_('Fitxer'), T_('Remitent'), T_('Assumpte del correu')];
  const files = factures.map((f) => {
    const c = f.camps || {};
    return [c.data ? new Date(c.data) : null, c.emissor || '', c.nif || '', c.numero || '', num(c.base), num(c.iva), num(c.total),
      f.nomFinal || f.nom || '', f.msg?.de?.adreca || '', f.msg?.assumpte || ''];
  });
  return { capcalera, files };
}
const num = (x) => (x == null || x === '' || isNaN(x) ? null : Math.round(+x * 100) / 100);

/** Data de Javascript → número de sèrie d'Excel (dies des de l'1/1/1900, amb el famós 29/2/1900). */
const serie = (d) => (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1899, 11, 30)) / 86400000;

export async function excel(factures, titol = 'Factures') {
  const { capcalera, files } = taula(factures);
  const amples = [11, 28, 13, 18, 11, 10, 12, 40, 30, 40];
  let fila = 1;
  const filaXml = (vals, estilCap) => {
    const r = fila++;
    const cel = vals.map((v, i) => {
      const ref = lletra(i) + r;
      if (estilCap) return `<c r="${ref}" t="inlineStr" s="1"><is><t>${xml(v)}</t></is></c>`;
      if (v == null || v === '') return '';
      if (v instanceof Date) return `<c r="${ref}" s="2"><v>${serie(v)}</v></c>`;
      if (typeof v === 'number') return `<c r="${ref}" s="3"><v>${v}</v></c>`;
      return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
    }).join('');
    return `<row r="${r}">${cel}</row>`;
  };
  const rows = [filaXml(capcalera, true), ...files.map((f) => filaXml(f))];
  const n = files.length;
  const tf = fila;
  rows.push(`<row r="${tf}"><c r="D${tf}" t="inlineStr" s="1"><is><t>${xml(T_('Total'))}</t></is></c>`
    + ['E', 'F', 'G'].map((c) => `<c r="${c}${tf}" s="4"><f>SUM(${c}2:${c}${n + 1})</f></c>`).join('') + '</row>');
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<cols>${amples.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>
<sheetData>${rows.join('')}</sheetData>
<autoFilter ref="A1:J${n + 1}"/>
</worksheet>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="2"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="#,##0.00\\ &quot;€&quot;"/></numFmts>
<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFE2BF"/></patternFill></fill></fills>
<borders count="1"><border/></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" applyFont="1" applyFill="1"/>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" applyNumberFormat="1"/>
<xf numFmtId="165" fontId="1" fillId="2" borderId="0" applyNumberFormat="1" applyFont="1" applyFill="1"/></cellXfs>
</styleSheet>`;
  const nomFull = xml(String(titol).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || 'Factures');
  const enc = new TextEncoder();
  const f = (nom, s) => ({ nom, dades: enc.encode(s) });
  return creaZip([
    f('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`),
    f('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`),
    f('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${nomFull}" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${nomFull.replace(/'/g, "''")}'!$A$1:$J$${n + 1}</definedName></definedNames></workbook>`),
    f('xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`),
    f('xl/worksheets/sheet1.xml', sheet),
    f('xl/styles.xml', styles),
  ]);
}

export function csv(factures) {
  const { capcalera, files } = taula(factures);
  const cel = (v) => {
    if (v == null) return '';
    if (v instanceof Date) return `${String(v.getDate()).padStart(2, '0')}/${String(v.getMonth() + 1).padStart(2, '0')}/${v.getFullYear()}`;
    if (typeof v === 'number') return v.toFixed(2).replace('.', ',');
    const s = String(v);
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const txt = '﻿' + [capcalera, ...files].map((f) => f.map(cel).join(';')).join('\r\n') + '\r\n';
  return new TextEncoder().encode(txt);
}
