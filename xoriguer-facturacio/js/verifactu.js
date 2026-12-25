// VeriFactu (Reial decret 1007/2023 i Ordre HAC/1177/2024): registres de facturació encadenats amb petjada SHA-256,
// QR «VERI*FACTU» a la factura i enviament a l'AEAT per SOAP amb el certificat digital (des del procés d'Electron).
// Es pot activar i desactivar per emissor (Emissors → VeriFactu). Entorn de proves (preproducció) o real.
import { uid, llegeix, desa as desaPref, T_ } from './util.js';
import { D, desa, emissor } from './dades.js';
import { totals, eur } from './calcul.js';
import { ESC, llegeixSecret } from './plataforma.js';

export const ENTORNS = {
  proves: { soap: 'https://prewww1.aeat.es/wlpl/TIKE-CONT/ws/SistemaFacturacion/VerifactuSOAP', qr: 'https://prewww2.aeat.es/wlpl/TIKE-CONT/ValidarQR' },
  real: { soap: 'https://www1.agenciatributaria.gob.es/wlpl/TIKE-CONT/ws/SistemaFacturacion/VerifactuSOAP', qr: 'https://www2.agenciatributaria.gob.es/wlpl/TIKE-CONT/ValidarQR' },
};
const NS_LR = 'https://www2.agenciatributaria.gob.es/static_files/common/internet/dep/aplicaciones/es/aeat/tike/cont/ws/SuministroLR.xsd';
const NS_SI = 'https://www2.agenciatributaria.gob.es/static_files/common/internet/dep/aplicaciones/es/aeat/tike/cont/ws/SuministroInformacion.xsd';

export const actiu = (e) => !!(e && e.verifactu && e.verifactu.actiu);
const registres = () => (D.verifactu ||= { registres: [] }).registres;
export const pendents = () => registres().filter((r) => r.estat === 'pendent' || r.estat === 'error');

const dataAeat = (iso) => { const [y, m, d] = String(iso || '').split('-'); return `${d}-${m}-${y}`; };
const xml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const imp = (c) => eur(c).toFixed(2);
export function araAmbZona(d = new Date()) {
  const p = (n) => String(Math.abs(n)).padStart(2, '0');
  const z = -d.getTimezoneOffset();
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}${z >= 0 ? '+' : '-'}${p(Math.trunc(z / 60))}:${p(z % 60)}`;
}
export async function sha256Hex(text) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}
/** Cadena de la petjada (especificació de l'AEAT «Detalle de las especificaciones técnicas para generación de la huella»). */
export function cadenaAlta(r) {
  return `IDEmisorFactura=${r.nif}&NumSerieFactura=${r.numero}&FechaExpedicionFactura=${dataAeat(r.data)}&TipoFactura=${r.tipusFactura}`
    + `&CuotaTotal=${r.quota}&ImporteTotal=${r.import}&Huella=${r.anterior?.huella || ''}&FechaHoraHusoGenRegistro=${r.dataHora}`;
}
export function cadenaAnulacio(r) {
  return `IDEmisorFacturaAnulada=${r.nif}&NumSerieFacturaAnulada=${r.numero}&FechaExpedicionFacturaAnulada=${dataAeat(r.data)}`
    + `&Huella=${r.anterior?.huella || ''}&FechaHoraHusoGenRegistro=${r.dataHora}`;
}
function darrer(nif) {
  const rr = registres().filter((r) => r.nif === nif);
  return rr.length ? rr[rr.length - 1] : null;
}
function numeroInstalacio() {
  let n = llegeix('instalacio', ''); if (!n) { n = 'XF-' + uid().toUpperCase(); desaPref('instalacio', n); }
  return n;
}

/** Crea el registre d'alta d'una factura que s'acaba d'emetre (i posa doc.vf per al QR). */
export async function registraAlta(doc) {
  const e = emissor(doc.emissorId); if (!actiu(e) || doc.tipus === 'pressupost') return null;
  const t = totals(doc);
  const nif = String(e.nif).toUpperCase().replace(/[\s-]/g, '');
  const ant = darrer(nif);
  let tipusFactura = doc.tipus === 'rectificativa' ? 'R1' : 'F1';
  if (tipusFactura === 'F1' && !doc.client?.nif && t.total <= 40000) tipusFactura = 'F2'; // simplificada (sense NIF del client)
  const r = {
    id: uid(), tipus: 'alta', docId: doc.id, entorn: e.verifactu.entorn || 'proves', nif, nomEmissor: e.nom, numero: doc.numero, data: doc.data, tipusFactura,
    quota: imp(t.iva), import: imp(t.base + t.iva), desglossament: t.ivas.map((g) => ({ tipus: g.tipus, base: imp(g.base), quota: imp(g.quota) })),
    descripcio: (doc.concepte || doc.linies.map((l) => l.desc).join(', ') || doc.numero).slice(0, 500),
    destinatari: doc.client?.nif ? { nom: doc.client.nom, nif: String(doc.client.nif).toUpperCase().replace(/[\s-]/g, '') } : null,
    rectifica: doc.tipus === 'rectificativa' ? { numero: doc.rectificaA, data: D.documents.find((d) => d.numero === doc.rectificaA && d.emissorId === doc.emissorId)?.data || doc.data } : null,
    anterior: ant ? { nif: ant.nif, numero: ant.numero, data: ant.data, huella: ant.huella } : null, dataHora: araAmbZona(), estat: 'pendent', resposta: '', intents: 0,
  };
  r.huella = await sha256Hex(cadenaAlta(r));
  registres().push(r);
  doc.vf = { entorn: r.entorn, huella: r.huella, nif, importe: r.import };
  return r;
}
/** Registre d'anul·lació (quan s'anul·la una factura que ja tenia registre d'alta). */
export async function registraAnulacio(doc) {
  if (!doc.vf) return null;
  const nif = doc.vf.nif; const ant = darrer(nif);
  const r = { id: uid(), tipus: 'anulacio', docId: doc.id, entorn: doc.vf.entorn, nif, nomEmissor: doc.emissor?.nom || '', numero: doc.numero, data: doc.data,
    anterior: ant ? { nif: ant.nif, numero: ant.numero, data: ant.data, huella: ant.huella } : null, dataHora: araAmbZona(), estat: 'pendent', resposta: '', intents: 0 };
  r.huella = await sha256Hex(cadenaAnulacio(r));
  registres().push(r);
  return r;
}

/** URL del QR de la factura (format de l'Ordre HAC/1177/2024). */
export function urlQr(doc) {
  const p = new URLSearchParams({ nif: doc.vf.nif, numserie: doc.numero, fecha: dataAeat(doc.data), importe: doc.vf.importe });
  return (ENTORNS[doc.vf.entorn] || ENTORNS.proves).qr + '?' + p.toString();
}

// ---------- XML ----------
function xmlEncadenament(r) {
  return r.anterior
    ? `<sf:Encadenamiento><sf:RegistroAnterior><sf:IDEmisorFactura>${xml(r.anterior.nif)}</sf:IDEmisorFactura><sf:NumSerieFactura>${xml(r.anterior.numero)}</sf:NumSerieFactura><sf:FechaExpedicionFactura>${dataAeat(r.anterior.data)}</sf:FechaExpedicionFactura><sf:Huella>${r.anterior.huella}</sf:Huella></sf:RegistroAnterior></sf:Encadenamiento>`
    : '<sf:Encadenamiento><sf:PrimerRegistro>S</sf:PrimerRegistro></sf:Encadenamiento>';
}
function xmlSistema(versio) {
  const p = llegeix('vfProductor', null) || {};
  const e = D.emissors[0] || {};
  return `<sf:SistemaInformatico><sf:NombreRazon>${xml(p.nom || e.nom)}</sf:NombreRazon><sf:NIF>${xml(p.nif || e.nif)}</sf:NIF>`
    + `<sf:NombreSistemaInformatico>Xoriguer Facturacio</sf:NombreSistemaInformatico><sf:IdSistemaInformatico>XF</sf:IdSistemaInformatico><sf:Version>${xml(versio)}</sf:Version>`
    + `<sf:NumeroInstalacion>${xml(numeroInstalacio())}</sf:NumeroInstalacion><sf:TipoUsoPosibleSoloVerifactu>S</sf:TipoUsoPosibleSoloVerifactu>`
    + '<sf:TipoUsoPosibleMultiOT>S</sf:TipoUsoPosibleMultiOT><sf:IndicadorMultiplesOT>N</sf:IndicadorMultiplesOT></sf:SistemaInformatico>';
}
export function xmlRegistre(r, versio = '1.0.0') {
  if (r.tipus === 'anulacio') {
    return `<lr:RegistroFactura><sf:RegistroAnulacion><sf:IDVersion>1.0</sf:IDVersion><sf:IDFactura><sf:IDEmisorFacturaAnulada>${xml(r.nif)}</sf:IDEmisorFacturaAnulada>`
      + `<sf:NumSerieFacturaAnulada>${xml(r.numero)}</sf:NumSerieFacturaAnulada><sf:FechaExpedicionFacturaAnulada>${dataAeat(r.data)}</sf:FechaExpedicionFacturaAnulada></sf:IDFactura>`
      + `${xmlEncadenament(r)}${xmlSistema(versio)}<sf:FechaHoraHusoGenRegistro>${r.dataHora}</sf:FechaHoraHusoGenRegistro><sf:TipoHuella>01</sf:TipoHuella><sf:Huella>${r.huella}</sf:Huella></sf:RegistroAnulacion></lr:RegistroFactura>`;
  }
  const desg = r.desglossament.map((g) => (+g.tipus === 0
    ? `<sf:DetalleDesglose><sf:ClaveRegimen>01</sf:ClaveRegimen><sf:OperacionExenta>E1</sf:OperacionExenta><sf:BaseImponibleOimporteNoSujeto>${g.base}</sf:BaseImponibleOimporteNoSujeto></sf:DetalleDesglose>`
    : `<sf:DetalleDesglose><sf:ClaveRegimen>01</sf:ClaveRegimen><sf:CalificacionOperacion>S1</sf:CalificacionOperacion><sf:TipoImpositivo>${(+g.tipus).toFixed(2)}</sf:TipoImpositivo><sf:BaseImponibleOimporteNoSujeto>${g.base}</sf:BaseImponibleOimporteNoSujeto><sf:CuotaRepercutida>${g.quota}</sf:CuotaRepercutida></sf:DetalleDesglose>`)).join('');
  const rect = r.rectifica
    ? `<sf:TipoRectificativa>I</sf:TipoRectificativa><sf:FacturasRectificadas><sf:IDFacturaRectificada><sf:IDEmisorFactura>${xml(r.nif)}</sf:IDEmisorFactura><sf:NumSerieFactura>${xml(r.rectifica.numero)}</sf:NumSerieFactura><sf:FechaExpedicionFactura>${dataAeat(r.rectifica.data)}</sf:FechaExpedicionFactura></sf:IDFacturaRectificada></sf:FacturasRectificadas>`
    : '';
  const dest = r.destinatari ? `<sf:Destinatarios><sf:IDDestinatario><sf:NombreRazon>${xml(r.destinatari.nom)}</sf:NombreRazon><sf:NIF>${xml(r.destinatari.nif)}</sf:NIF></sf:IDDestinatario></sf:Destinatarios>` : '';
  return `<lr:RegistroFactura><sf:RegistroAlta><sf:IDVersion>1.0</sf:IDVersion><sf:IDFactura><sf:IDEmisorFactura>${xml(r.nif)}</sf:IDEmisorFactura>`
    + `<sf:NumSerieFactura>${xml(r.numero)}</sf:NumSerieFactura><sf:FechaExpedicionFactura>${dataAeat(r.data)}</sf:FechaExpedicionFactura></sf:IDFactura>`
    + `<sf:NombreRazonEmisor>${xml(r.nomEmissor)}</sf:NombreRazonEmisor><sf:TipoFactura>${r.tipusFactura}</sf:TipoFactura>${rect}`
    + `<sf:DescripcionOperacion>${xml(r.descripcio)}</sf:DescripcionOperacion>${dest}<sf:Desglose>${desg}</sf:Desglose>`
    + `<sf:CuotaTotal>${r.quota}</sf:CuotaTotal><sf:ImporteTotal>${r.import}</sf:ImporteTotal>${xmlEncadenament(r)}${xmlSistema(versio)}`
    + `<sf:FechaHoraHusoGenRegistro>${r.dataHora}</sf:FechaHoraHusoGenRegistro><sf:TipoHuella>01</sf:TipoHuella><sf:Huella>${r.huella}</sf:Huella></sf:RegistroAlta></lr:RegistroFactura>`;
}
/** Sobre SOAP amb fins a 1000 registres d'un mateix obligat. */
export function xmlEnviament(rr, versio) {
  const r0 = rr[0];
  return '<?xml version="1.0" encoding="UTF-8"?>'
    + `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:lr="${NS_LR}" xmlns:sf="${NS_SI}"><soapenv:Header/><soapenv:Body>`
    + `<lr:RegFactuSistemaFacturacion><lr:Cabecera><sf:ObligadoEmision><sf:NombreRazon>${xml(r0.nomEmissor)}</sf:NombreRazon><sf:NIF>${xml(r0.nif)}</sf:NIF></sf:ObligadoEmision></lr:Cabecera>`
    + rr.map((r) => xmlRegistre(r, versio)).join('') + '</lr:RegFactuSistemaFacturacion></soapenv:Body></soapenv:Envelope>';
}

/** Llegeix la resposta de l'AEAT: {estatEnviament, csv, linies: [{numero, estat, error}], espera}. */
export function llegeixResposta(text) {
  const t = (re, s = text) => (re.exec(s) || [])[1] || '';
  const linies = [...text.matchAll(/<(?:\w+:)?RespuestaLinea>([\s\S]*?)<\/(?:\w+:)?RespuestaLinea>/g)].map((m) => ({
    numero: t(/<(?:\w+:)?NumSerieFactura>([^<]*)</, m[1]),
    estat: t(/<(?:\w+:)?EstadoRegistro>([^<]*)</, m[1]),
    codi: t(/<(?:\w+:)?CodigoErrorRegistro>([^<]*)</, m[1]),
    error: t(/<(?:\w+:)?DescripcionErrorRegistro>([^<]*)</, m[1]),
  }));
  return { estatEnviament: t(/<(?:\w+:)?EstadoEnvio>([^<]*)</), csv: t(/<(?:\w+:)?CSV>([^<]*)</), espera: +t(/<(?:\w+:)?TiempoEsperaEnvio>([^<]*)</) || 60,
    falla: t(/<faultstring>([^<]*)</) || t(/<(?:\w+:)?faultstring>([^<]*)</), linies };
}

let enviant = false;
/** Envia a l'AEAT els registres pendents (en ordre, per emissor i entorn). Retorna {enviats, errors, missatge}. */
export async function enviaPendents(versio) {
  const res = { enviats: 0, errors: 0, missatge: '' };
  if (!ESC?.verifactuEnvia) { res.missatge = T_("L'enviament a l'AEAT només es pot fer des de l'app de Windows."); return res; }
  const cert = await llegeixSecret('vfCert'); const pass = (await llegeixSecret('vfPass')) || '';
  if (!cert?.b64) { res.missatge = T_('Falta el certificat digital (Opcions → VeriFactu).'); return res; }
  if (enviant) return res;
  enviant = true;
  try {
    const grups = new Map();
    for (const r of pendents()) { const k = r.nif + '|' + r.entorn; (grups.get(k) || grups.set(k, []).get(k)).push(r); }
    for (const rr of grups.values()) {
      for (let i = 0; i < rr.length; i += 1000) {
        const tros = rr.slice(i, i + 1000);
        let resp;
        try { resp = await ESC.verifactuEnvia({ url: ENTORNS[tros[0].entorn].soap, xml: xmlEnviament(tros, versio), pfx: cert.b64, contrasenya: pass }); } catch (e) {
          for (const r of tros) { r.intents++; r.estat = 'error'; r.resposta = String(e.message || e); }
          res.errors += tros.length; res.missatge = String(e.message || e); continue;
        }
        const j = llegeixResposta(resp.text || '');
        if (j.falla || !j.linies.length) {
          for (const r of tros) { r.intents++; r.estat = 'error'; r.resposta = j.falla || `HTTP ${resp.status}`; }
          res.errors += tros.length; res.missatge = j.falla || `HTTP ${resp.status}`; continue;
        }
        for (const r of tros) {
          const l = j.linies.find((x) => x.numero === r.numero) || {};
          r.intents++; r.csv = j.csv; r.enviat = Date.now();
          if (/^Correcto|^AceptadoConErrores/i.test(l.estat) || l.codi === '3000') { r.estat = 'correcte'; r.resposta = l.error || l.estat; res.enviats++; }
          else { r.estat = 'error'; r.resposta = [l.codi, l.error || l.estat].filter(Boolean).join(' '); res.errors++; }
        }
      }
    }
    await desa();
  } finally { enviant = false; }
  return res;
}
