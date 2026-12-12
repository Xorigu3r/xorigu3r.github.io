// Font de correu de prova: correus i factures inventats (fets amb pdf-lib), repartits dins del període que es busqui.
// Serveix per ensenyar l'app i per provar-la sense compte. No envia res: només ho simula.
import { espera, uid } from './util.js';

let PDFLib = null;
const lib = async () => (PDFLib ||= await import('../vendor/pdf-lib.esm.min.js'));
export const nom = 'demo';
export const compte = { correu: 'prova@hotmail.com', nom: 'Compte de prova' };

const B = 'Bon dia,\n\nUs adjuntem la factura corresponent. Gràcies per confiar en nosaltres.';
// [remitent, adreça, assumpte, previ, adjunts: [{nom, tipus, …dades per fer el PDF}], dia relatiu (0..1 dins del període)]
const MODELS = [
  { de: ['Endesa Energía', 'facturacion@endesa.es'], ass: 'Tu factura de luz ya está aquí', previ: 'Adjuntamos tu factura del periodo de facturación…', t: 0.08,
    adj: [{ nom: 'Factura_luz.pdf', f: { emissor: 'ENDESA ENERGÍA S.A.U.', nif: 'A81948077', num: 'PMR601N0123456', lineas: [['Término de potencia', 18.32], ['Energía consumida 212 kWh', 41.87], ['Impuesto eléctrico', 3.08], ['Alquiler de contador', 0.81]], iva: 21, idioma: 'es' } }] },
  { de: ['Movistar', 'no-reply@movistar.es'], ass: 'Factura Movistar', previ: 'Ya tienes disponible tu factura. Te la adjuntamos en PDF.', t: 0.18,
    adj: [{ nom: 'Factura_Movistar.pdf', f: { emissor: 'Telefónica de España S.A.U.', nif: 'A82018474', num: 'TA6C9Y0123456', lineas: [['Fusión Total Plus', 58.6], ['Servicios adicionales', 4.13]], iva: 21, idioma: 'es' }, id: 'mov' }] },
  { de: ['Ferreteria Puig', 'ferreteriapuig@gmail.com'], ass: 'Fra. material obra', previ: B, t: 0.27,
    adj: [{ nom: 'doc_8472.pdf', f: { emissor: 'Ferreteria Puig SL', nif: 'B17345678', num: '2026/0187', lineas: [['Cargol 4x40 (caixa 200)', 12.4], ['Silicona transparent x6', 25.2], ['Broca HSS 8 mm x2', 9.6]], iva: 21, idioma: 'ca' } }] },
  { de: ['Movistar', 'no-reply@movistar.es'], ass: 'RV: Factura Movistar', previ: 'Reenvio la factura…', t: 0.31, adj: [{ nom: 'Factura_Movistar.pdf', mateix: 'mov' }] },
  { de: ['Decathlon', 'news@info.decathlon.es'], ass: 'Novetats d\'hivern: el catàleg ja és aquí', previ: 'Descobreix el nostre catàleg', t: 0.36,
    adj: [{ nom: 'cataleg_hivern.pdf', cataleg: true }] },
  { de: ['Renfe', 'venta@renfe.es'], ass: 'Tu billete de tren', previ: 'Localizador ABC123. Tarjeta de embarque adjunta.', t: 0.42,
    adj: [{ nom: 'billete.pdf', bitllet: true }] },
  { de: ['CaixaBank', 'avisos@caixabank.com'], ass: 'Rebut domiciliat', previ: 'Us enviem el rebut del càrrec. Document protegit: la contrasenya és el vostre DNI.', t: 0.5,
    adj: [{ nom: 'rebut_protegit.pdf', f: { emissor: 'Assegurances Mútua', nif: 'G08012345', num: 'R-55821', lineas: [['Assegurança de la llar (quota)', 31.4]], iva: 0, idioma: 'ca' }, contrasenya: '1234' }] },
  { de: ['Amazon.es', 'auto-confirm@amazon.es'], ass: 'Tu factura de Amazon.es está disponible', previ: 'Puedes descargar tu factura desde Mi cuenta › Mis pedidos.', t: 0.55, adj: [] },
  { de: ['Vodafone', 'vodafone@comunicaciones.vodafone.es'], ass: 'Ya tienes tu nueva factura disponible', previ: 'Consulta y descarga tu factura en Mi Vodafone.', t: 0.6, adj: [] },
  { de: ['Restaurant Can Pep', 'canpep.restaurant@gmail.com'], ass: 'Factura sopar empresa', previ: 'Us adjunto la factura escanejada.', t: 0.66,
    adj: [{ nom: 'escaneig_0001.pdf', escanejada: true }] },
  { de: ['Hôtel du Port', 'reservation@hoteldupport.fr'], ass: 'Votre facture', previ: 'Merci pour votre séjour. Veuillez trouver ci-joint votre facture.', t: 0.72,
    adj: [{ nom: 'facture_F2026-311.pdf', f: { emissor: 'Hôtel du Port SARL', nif: 'FR40123456789', num: 'F2026-311', lineas: [['Chambre double (2 nuits)', 180], ['Petit-déjeuner x4', 48], ['Taxe de séjour', 4.4]], iva: 10, idioma: 'fr' } }] },
  { de: ['CloudSoft Ltd', 'billing@cloudsoft.io'], ass: 'Your invoice INV-10432', previ: 'Thanks for your business. Your invoice is attached.', t: 0.8,
    adj: [{ nom: 'Invoice-INV-10432.pdf', f: { emissor: 'CloudSoft Ltd', nif: 'IE3456789XH', num: 'INV-10432', lineas: [['Pro plan — monthly', 24], ['Extra storage 100 GB', 5]], iva: 21, idioma: 'en' } }] },
  { de: ['Impremta Gràfiques Vall', 'comandes@graficavall.cat'], ass: 'Factura i proves d\'impressió', previ: B, t: 0.88,
    adj: [{ nom: 'Factura_GV-2026-77.pdf', f: { emissor: 'Gràfiques Vall SCCL', nif: 'F25123456', num: 'GV-2026-77', lineas: [['Tríptics 1.000 u.', 210], ['Cartells A2 x50', 95], ['Disseny', 120]], iva: 21, idioma: 'ca' }, gran: true }] },
  { de: ['Reformes Bosch', 'pressupostos@reformesbosch.cat'], ass: 'Pressupost reforma bany', previ: 'Us adjuntem el pressupost que ens vau demanar.', t: 0.93,
    adj: [{ nom: 'pressupost_2026_14.pdf', pressupost: true }] },
];

const T = {
  es: { fact: 'FACTURA', num: 'Nº factura', data: 'Fecha de emisión', cli: 'Cliente', conc: 'Concepto', imp: 'Importe', base: 'Base imponible', iva: 'IVA', tot: 'TOTAL FACTURA', pag: 'Forma de pago: domiciliación bancaria' },
  ca: { fact: 'FACTURA', num: 'Núm. factura', data: 'Data', cli: 'Client', conc: 'Concepte', imp: 'Import', base: 'Base imposable', iva: 'IVA', tot: 'TOTAL FACTURA', pag: 'Forma de pagament: transferència' },
  fr: { fact: 'FACTURE', num: 'Numéro de facture', data: 'Date de facture', cli: 'Client', conc: 'Désignation', imp: 'Montant', base: 'Total HT', iva: 'TVA', tot: 'Total TTC', pag: 'Réglée par carte bancaire' },
  en: { fact: 'INVOICE', num: 'Invoice number', data: 'Invoice date', cli: 'Bill to', conc: 'Description', imp: 'Amount', base: 'Subtotal', iva: 'VAT', tot: 'Total due', pag: 'Paid by card' },
};
const fmt = (x, l) => (l === 'en' ? x.toFixed(2) : x.toFixed(2).replace('.', ',')) + ' €';
const fData = (d, l) => (l === 'en' ? d.toISOString().slice(0, 10) : `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`);
// Helvetica (WinAnsi) no té tots els caràcters: els substituïm
const net = (s) => String(s).replace(/[—–]/g, '-').replace(/›/g, '>').replace(/[^\x20-\x7E -ÿ€]/g, '');

async function pdfFactura(f, data, extra = {}) {
  const { PDFDocument, StandardFonts, rgb } = await lib();
  const doc = await PDFDocument.create();
  const pg = doc.addPage([595, 842]);
  const fn = await doc.embedFont(StandardFonts.Helvetica); const fb = await doc.embedFont(StandardFonts.HelveticaBold);
  const t = T[f.idioma || 'es'];
  const tx = (s, x, y, o = {}) => pg.drawText(net(s), { x, y, size: o.size || 10, font: o.b ? fb : fn, color: o.c || rgb(0.15, 0.15, 0.2) });
  pg.drawRectangle({ x: 0, y: 772, width: 595, height: 70, color: rgb(0.14, 0.2, 0.29) });
  tx(f.emissor, 40, 806, { size: 16, b: true, c: rgb(1, 1, 1) });
  tx(`NIF: ${f.nif}`, 40, 788, { size: 9, c: rgb(0.85, 0.85, 0.9) });
  tx(t.fact, 470, 800, { size: 18, b: true, c: rgb(1, 0.66, 0.18) });
  tx(`${t.num}: ${f.num}`, 40, 740, { b: true });
  tx(`${t.data}: ${fData(data, f.idioma)}`, 40, 724);
  tx(`${t.cli}: Xoriguer Serveis SL · NIF B66554433`, 40, 708);
  let y = 670;
  pg.drawLine({ start: { x: 40, y: y + 14 }, end: { x: 555, y: y + 14 }, thickness: 0.6, color: rgb(0.7, 0.7, 0.75) });
  tx(t.conc, 40, y, { b: true }); tx(t.imp, 480, y, { b: true }); y -= 22;
  let base = 0;
  for (const [c, v] of f.lineas) { tx(c, 40, y); tx(fmt(v, f.idioma), 480, y); base += v; y -= 18; }
  base = Math.round(base * 100) / 100;
  const iva = Math.round(base * f.iva) / 100; const total = Math.round((base + iva) * 100) / 100;
  y -= 14;
  pg.drawLine({ start: { x: 330, y: y + 14 }, end: { x: 555, y: y + 14 }, thickness: 0.6, color: rgb(0.7, 0.7, 0.75) });
  tx(t.base, 330, y); tx(fmt(base, f.idioma), 480, y); y -= 18;
  if (f.iva) { tx(`${t.iva} ${f.iva}%`, 330, y); tx(fmt(iva, f.idioma), 480, y); y -= 18; }
  tx(t.tot, 330, y, { b: true, size: 12 }); tx(fmt(total, f.idioma), 480, y, { b: true, size: 12 });
  tx(t.pag, 40, 120, { size: 9, c: rgb(0.4, 0.4, 0.45) });
  if (extra.gran) {
    // una foto pesada (com les factures amb logos o escanejades a molta resolució)
    const c = document.createElement('canvas'); c.width = 1800; c.height = 1300;
    const x = c.getContext('2d'); const im = x.createImageData(c.width, c.height);
    for (let i = 0; i < im.data.length; i += 4) { const v = (Math.random() * 255) | 0; im.data[i] = v; im.data[i + 1] = (v * 0.8) | 0; im.data[i + 2] = 200; im.data[i + 3] = 255; }
    x.putImageData(im, 0, 0);
    const jpg = await new Promise((r) => c.toBlob((b) => b.arrayBuffer().then(r), 'image/jpeg', 0.97));
    const img = await doc.embedJpg(jpg);
    const p2 = doc.addPage([595, 842]); p2.drawImage(img, { x: 40, y: 300, width: 515, height: 372 });
    p2.drawText(net('Proves d\'impressió'), { x: 40, y: 700, size: 14, font: fb });
  }
  if (extra.contrasenya) doc.encrypt({ userPassword: extra.contrasenya, ownerPassword: extra.contrasenya + 'x', permissions: { printing: 'highResolution' } });
  return { bytes: await doc.save(), total };
}

async function pdfText(linies, titol) {
  const { PDFDocument, StandardFonts, rgb } = await lib();
  const doc = await PDFDocument.create(); const pg = doc.addPage([595, 842]);
  const fn = await doc.embedFont(StandardFonts.Helvetica); const fb = await doc.embedFont(StandardFonts.HelveticaBold);
  pg.drawText(net(titol), { x: 40, y: 780, size: 22, font: fb, color: rgb(0.1, 0.3, 0.6) });
  let y = 740; for (const l of linies) { pg.drawText(net(l), { x: 40, y, size: 11, font: fn }); y -= 20; }
  return doc.save();
}
async function pdfEscanejat() {
  const { PDFDocument } = await lib();
  const c = document.createElement('canvas'); c.width = 620; c.height = 880; const x = c.getContext('2d');
  x.fillStyle = '#f3efe6'; x.fillRect(0, 0, 620, 880); x.fillStyle = '#333'; x.font = 'bold 30px serif'; x.fillText('Restaurant Can Pep', 40, 70);
  x.font = '18px serif'; ['FACTURA Nº 3391', 'Data: (escrita a mà)', '', '4 menús migdia ........ 72,00', 'Begudes ................ 14,50', 'IVA 10% ................. 8,65', 'TOTAL ................... 95,15 €']
    .forEach((l, i) => x.fillText(l, 40, 130 + i * 34));
  const png = await new Promise((r) => c.toBlob((b) => b.arrayBuffer().then(r), 'image/png'));
  const doc = await PDFDocument.create(); const pg = doc.addPage([595, 842]);
  const img = await doc.embedPng(png); pg.drawImage(img, { x: 0, y: 0, width: 595, height: 842 });
  return doc.save();
}

// ---------- estat de la demo ----------
let cache = { clau: '', msgs: [] };
async function genera(desde, fins) {
  const clau = desde.toISOString() + fins.toISOString();
  if (cache.clau === clau) return cache.msgs;
  const durada = Math.max(864e5, fins - desde - 864e5);
  const msgs = []; const iguals = {};
  for (const m of MODELS) {
    const data = new Date(desde.getTime() + durada * m.t + 9.5 * 3600e3);
    const msg = { id: uid(), assumpte: m.ass, previ: m.previ, data: data.toISOString(), de: { nom: m.de[0], adreca: m.de[1] }, webLink: 'https://outlook.live.com/mail/', ambAdjunts: m.adj.length > 0, adj: [] };
    for (const a of m.adj) {
      let bytes;
      if (a.mateix) bytes = iguals[a.mateix];
      else if (a.f) bytes = (await pdfFactura(a.f, data, a)).bytes;
      else if (a.cataleg) bytes = await pdfText(['Jaquetes, botes i tot el que necessites aquest hivern.', 'Fins al 30% de descompte en una selecció de productes.', 'Visita la teva botiga més propera.'], 'CATALEG HIVERN');
      else if (a.bitllet) bytes = await pdfText(['Tarjeta de embarque / Billete', 'Localizador: ABC123', 'Barcelona Sants -> Girona  ·  Coche 4  Plaza 7A', 'Importe 23,40 €'], 'RENFE - BILLETE');
      else if (a.pressupost) bytes = await pdfText(['PRESSUPOST núm. 2026/14', 'Reforma del bany: enderroc, fontaneria i rajola.', 'Base imposable 4.200,00 €   IVA 21% 882,00 €', 'Total pressupost 5.082,00 €   Validesa: 30 dies'], 'PRESSUPOST');
      else if (a.escanejada) bytes = await pdfEscanejat();
      if (a.id) iguals[a.id] = bytes;
      msg.adj.push({ id: uid(), nom: a.nom, tipus: 'application/pdf', mida: bytes.length, bytes });
    }
    msgs.push(msg);
  }
  cache = { clau, msgs };
  return msgs;
}
const sense = ({ adj, ...m }) => m;

export async function missatgesAmbAdjunts(desde, fins) {
  await espera(500);
  return (await genera(desde, fins)).filter((m) => m.adj.length).map(sense);
}
export async function missatgesSenseAdjunt(desde, fins) {
  await espera(300);
  return (await genera(desde, fins)).filter((m) => !m.adj.length).map(sense);
}
export async function adjunts(id) {
  const m = cache.msgs.find((x) => x.id === id);
  return (m?.adj || []).map(({ bytes, ...a }) => a);
}
export async function bytes(id, aid) {
  await espera(120);
  const a = cache.msgs.find((x) => x.id === id)?.adj.find((x) => x.id === aid);
  return a.bytes.slice();
}
export const enviats = [];
export async function envia(missatge, progres) {
  for (let i = 1; i <= 10; i++) { await espera(120); progres(i / 10); }
  enviats.push({ ...missatge, t: Date.now() });
}
