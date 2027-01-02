// Llibre de factures emeses per al gestor: Excel (.xlsx de veritat, fet a mà amb zip.js) o CSV («;» i coma decimal).
// Una fila per document, amb base i quota de cada tipus d'IVA en columnes, IRPF i total. Fila de totals amb fórmules.
import { T_ } from './util.js';
import { creaZip } from './zip.js';
import { totals, eur } from './calcul.js';

const xml = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const lletra = (i) => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
const deIso = (s) => { const [y, m, d] = String(s).split('-').map(Number); return y ? new Date(y, m - 1, d) : null; };
const pc = (x) => String(x).replace('.', ',');

export const ESTATS = () => ({ esborrany: T_('Esborrany'), emesa: T_('Pendent de cobrar'), cobrada: T_('Cobrada'), anullada: T_('Anul·lada'), acceptat: T_('Acceptat') });

function taula(docs) {
  const tipusIva = [...new Set(docs.flatMap((d) => totals(d).ivas.map((g) => g.tipus)))].sort((a, b) => b - a);
  const ambIrpf = docs.some((d) => +d.irpf);
  const capcalera = [T_('Número'), T_('Data'), T_('Client'), T_('NIF'), T_('Concepte'), T_('Base imposable')];
  for (const t of tipusIva) capcalera.push(`${T_('Base')} ${pc(t)}%`, `${T_('IVA')} ${pc(t)}%`);
  capcalera.push(T_('Total IVA'));
  if (ambIrpf) capcalera.push(T_('IRPF'));
  capcalera.push(T_('Total'), T_('Estat'), T_('Data de cobrament'), T_('Emissor'));
  const est = ESTATS();
  const files = docs.map((d) => {
    const t = totals(d);
    const f = [d.numero || '', deIso(d.data), d.client?.nom || '', d.client?.nif || '', d.concepte || '', eur(t.base)];
    for (const ti of tipusIva) { const g = t.ivas.find((x) => x.tipus === ti); f.push(g ? eur(g.base) : null, g ? eur(g.quota) : null); }
    f.push(eur(t.iva));
    if (ambIrpf) f.push(t.irpf ? -eur(t.irpf) : null);
    f.push(eur(t.total), est[d.estat] || d.estat, d.cobrada ? deIso(d.cobrada) : null, d.emissor?.nom || '');
    return f;
  });
  const primeraNum = 5; // columna F (Base imposable)
  const ultimaNum = 5 + tipusIva.length * 2 + 1 + (ambIrpf ? 1 : 0) + 1;
  return { capcalera, files, primeraNum, ultimaNum };
}

const serie = (d) => (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1899, 11, 30)) / 86400000;

export async function excel(docs, titol = 'Factures') {
  const { capcalera, files, primeraNum, ultimaNum } = taula(docs);
  const amples = capcalera.map((c, i) => (i === 0 ? 14 : i === 1 ? 11 : i === 2 ? 30 : i === 4 ? 34 : i >= primeraNum && i <= ultimaNum ? 13 : 16));
  let fila = 1;
  const filaXml = (vals, estilCap) => {
    const r = fila++;
    const cel = vals.map((v, i) => {
      const ref = lletra(i) + r;
      if (estilCap) return `<c r="${ref}" t="inlineStr" s="1"><is><t>${xml(v)}</t></is></c>`;
      if (v == null || v === '') return '';
      if (v instanceof Date) return `<c r="${ref}" s="2"><v>${serie(v)}</v></c>`;
      if (typeof v === 'number') return `<c r="${ref}" s="3"><v>${Math.round(v * 100) / 100}</v></c>`;
      return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
    }).join('');
    return `<row r="${r}">${cel}</row>`;
  };
  const rows = [filaXml(capcalera, true), ...files.map((f) => filaXml(f))];
  const n = files.length; const tf = fila; const ultCol = lletra(capcalera.length - 1);
  let tot = `<row r="${tf}"><c r="${lletra(primeraNum - 1)}${tf}" t="inlineStr" s="1"><is><t>${xml(T_('Total'))}</t></is></c>`;
  for (let i = primeraNum; i <= ultimaNum; i++) { const c = lletra(i); tot += `<c r="${c}${tf}" s="4"><f>SUM(${c}2:${c}${n + 1})</f></c>`; }
  rows.push(tot + '</row>');
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<cols>${amples.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>
<sheetData>${rows.join('')}</sheetData>
<autoFilter ref="A1:${ultCol}${n + 1}"/>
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
    f('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${nomFull}" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${nomFull.replace(/'/g, "''")}'!$A$1:$${ultCol}$${n + 1}</definedName></definedNames></workbook>`),
    f('xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`),
    f('xl/worksheets/sheet1.xml', sheet),
    f('xl/styles.xml', styles),
  ]);
}

export function csv(docs) {
  const { capcalera, files } = taula(docs);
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
