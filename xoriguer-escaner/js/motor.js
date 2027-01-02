// XORIGUER ESCÀNER · motor de lectura i creació: ZXing-C++ (zxing-wasm 3.1.7, vendor/zxing/). Tot local, sense Internet.
'use strict';
(function () {
const Z = window.ZXingWASM;
const XE = window.XE = window.XE || {};

const urlWasm = new URL('vendor/zxing/zxing_full.wasm', location.href).href;
let llest = null;
function prepara() {
  if (!llest) {
    llest = Promise.resolve(Z.prepareZXingModule({
      overrides: { locateFile: (p, pre) => (p.endsWith('.wasm') ? urlWasm : pre + p) },
      fireImmediately: true,
    }));
  }
  return llest;
}

// Famílies que es poden llegir (cada una inclou les seves variants)
const LECTURA = [
  ['2D', [
    ['QRCode', 'QR Code', 'QR, Micro QR i rMQR'],
    ['DataMatrix', 'Data Matrix', ''],
    ['Aztec', 'Aztec', ''],
    ['PDF417', 'PDF417', 'PDF417, Compact i Micro'],
    ['MaxiCode', 'MaxiCode', ''],
  ]],
  ['Botiga', [
    ['EANUPC', 'EAN / UPC / ISBN', 'EAN-13, EAN-8, UPC-A, UPC-E'],
    ['DataBar', 'GS1 DataBar', 'Omni, Limited, Expanded'],
  ]],
  ['Indústria', [
    ['Code128', 'Code 128', 'GS1-128 inclòs'],
    ['Code39', 'Code 39', 'Code 32, PZN'],
    ['Code93', 'Code 93', ''],
    ['Codabar', 'Codabar', ''],
    ['ITF', 'ITF', 'ITF-14'],
    ['Telepen', 'Telepen', ''],
    ['DXFilmEdge', 'DX Film Edge', ''],
  ]],
];

// Formats que es poden crear: [id, nom, grup, tipus de dades, exemple]
//   tipus: 'text' (qualsevol), 'num' (només xifres), 'ascii', 'gs1' (identificadors GS1 entre parèntesis)
const CREA = [
  ['QRCode', 'QR Code', '2D', 'text', 'https://xoriguer.dev'],
  ['MicroQRCode', 'Micro QR', '2D', 'text', '12345'],
  ['RMQRCode', 'rMQR (QR rectangular)', '2D', 'text', 'XORIGUER-2026'],
  ['DataMatrix', 'Data Matrix', '2D', 'text', 'Xoriguer'],
  ['Aztec', 'Aztec', '2D', 'text', 'Xoriguer'],
  ['PDF417', 'PDF417', '2D', 'text', 'Xoriguer Escàner'],
  ['CompactPDF417', 'Compact PDF417', '2D', 'text', 'Xoriguer'],
  ['MicroPDF417', 'MicroPDF417', '2D', 'text', 'Xoriguer'],
  ['MaxiCode', 'MaxiCode', '2D', 'text', 'Xoriguer'],
  ['EAN13', 'EAN-13', 'Botiga', 'num', '840123456789'],
  ['EAN8', 'EAN-8', 'Botiga', 'num', '8401234'],
  ['UPCA', 'UPC-A', 'Botiga', 'num', '03600029145'],
  ['UPCE', 'UPC-E', 'Botiga', 'num', '0123456'],
  ['ISBN', 'ISBN (llibres)', 'Botiga', 'num', '9788495293633'],
  ['EAN5', 'EAN-5 (complement)', 'Botiga', 'num', '52495'],
  ['EAN2', 'EAN-2 (complement)', 'Botiga', 'num', '05'],
  ['DataBar', 'GS1 DataBar', 'Botiga', 'gs1', '(01)08412345678905'],
  ['DataBarLtd', 'GS1 DataBar Limited', 'Botiga', 'gs1', '(01)08412345678905'],
  ['DataBarExp', 'GS1 DataBar Expanded', 'Botiga', 'gs1', '(01)08412345678905(17)271231(10)LOT42'],
  ['Code128', 'Code 128', 'Indústria', 'ascii', 'XORIGUER-001'],
  ['Code39', 'Code 39', 'Indústria', 'ascii', 'XORIGUER-39'],
  ['Code39Ext', 'Code 39 Extended', 'Indústria', 'ascii', 'Xoriguer 39'],
  ['Code93', 'Code 93', 'Indústria', 'ascii', 'XORIGUER-93'],
  ['Codabar', 'Codabar', 'Indústria', 'ascii', 'A40156B'],
  ['ITF', 'ITF (2 de 5 entrellaçat)', 'Indústria', 'num', '12345678'],
  ['ITF14', 'ITF-14 (caixes)', 'Indústria', 'num', '1840123456789'],
  ['Code32', 'Code 32 (farmàcia Itàlia)', 'Indústria', 'num', '01234567'],
  ['PZN', 'PZN (farmàcia Alemanya)', 'Indústria', 'num', '1234567'],
  ['Telepen', 'Telepen', 'Indústria', 'ascii', 'Xoriguer'],
];
const DOS_D = new Set(['QRCode', 'MicroQRCode', 'RMQRCode', 'DataMatrix', 'Aztec', 'PDF417', 'CompactPDF417', 'MicroPDF417', 'MaxiCode',
  'QRCodeModel1', 'QRCodeModel2', 'AztecCode', 'AztecRune']);

// noms bonics dels formats que torna el lector
const NOMS = {
  QRCode: 'QR Code', QRCodeModel1: 'QR Code (model 1)', QRCodeModel2: 'QR Code', MicroQRCode: 'Micro QR', RMQRCode: 'rMQR',
  DataMatrix: 'Data Matrix', Aztec: 'Aztec', AztecCode: 'Aztec', AztecRune: 'Aztec Rune', PDF417: 'PDF417', CompactPDF417: 'Compact PDF417',
  MicroPDF417: 'MicroPDF417', MaxiCode: 'MaxiCode', EAN13: 'EAN-13', EAN8: 'EAN-8', EAN5: 'EAN-5', EAN2: 'EAN-2', ISBN: 'ISBN', UPCA: 'UPC-A',
  UPCE: 'UPC-E', DataBar: 'GS1 DataBar', DataBarOmni: 'GS1 DataBar', DataBarStk: 'GS1 DataBar Stacked', DataBarStkOmni: 'GS1 DataBar Stacked Omni',
  DataBarLtd: 'GS1 DataBar Limited', DataBarExp: 'GS1 DataBar Expanded', DataBarExpStk: 'GS1 DataBar Expanded Stacked', Code128: 'Code 128',
  Code39: 'Code 39', Code39Std: 'Code 39', Code39Ext: 'Code 39 Extended', Code32: 'Code 32', PZN: 'PZN', Code93: 'Code 93', Codabar: 'Codabar',
  ITF: 'ITF', ITF14: 'ITF-14', Telepen: 'Telepen', TelepenAlpha: 'Telepen', TelepenNumeric: 'Telepen', DXFilmEdge: 'DX Film Edge',
};
const nomFormat = f => NOMS[f] || String(f || '');

// Fitxa de cada simbologia: [família, per a què es fa servir, norma, fonts tipogràfiques que el dibuixen, nota]
// (les fonts són el que es fa servir habitualment per escriure'l; una foto no diu quina font es va fer servir)
const L1 = 'Lineal (1D)', AP = 'Lineal apilat', M2 = '2D (matriu)';
const NOTA_CHK = 'Amb una font cal calcular abans el caràcter de control: escriure el text tal qual no dona un codi vàlid.';
const NOTA_IMG = 'No hi ha cap font tipogràfica: sempre es dibuixa com a imatge (com fa aquesta app).';
const FONTS_EAN = ['Libre Barcode EAN13 Text (Google Fonts)', 'EAN-13 de Grand Zebu', 'IDAutomation UPC/EAN'];
const INFO = {
  QRCode: [M2, 'Enllaços, WiFi, contactes, pagaments, entrades… El més habitual als mòbils.', 'ISO/IEC 18004', [], NOTA_IMG],
  MicroQRCode: [M2, 'Peces petites i components electrònics: hi cap poc text.', 'ISO/IEC 18004', [], NOTA_IMG],
  RMQRCode: [M2, 'QR rectangular per a llocs estrets (etiquetes, tubs).', 'ISO/IEC 23941', [], NOTA_IMG],
  QRCodeModel1: [M2, 'Versió antiga del QR (anterior al 2000).', 'ISO/IEC 18004', [], NOTA_IMG],
  DataMatrix: [M2, 'Peces industrials, medicaments (número de sèrie i caducitat), electrònica, correus.', 'ISO/IEC 16022', ['IDAutomation Data Matrix (amb el seu codificador)'], NOTA_IMG],
  Aztec: [M2, 'Bitllets de tren i d\'avió, targetes d\'embarcament.', 'ISO/IEC 24778', [], NOTA_IMG],
  AztecCode: [M2, 'Bitllets de tren i d\'avió, targetes d\'embarcament.', 'ISO/IEC 24778', [], NOTA_IMG],
  AztecRune: [M2, 'Marques petites d\'un sol byte.', 'ISO/IEC 24778', [], NOTA_IMG],
  PDF417: [AP, 'Carnets de conduir, DNI d\'alguns països, targetes d\'embarcament, enviaments.', 'ISO/IEC 15438', ['IDAutomation PDF417 (amb el seu codificador)'], NOTA_IMG],
  CompactPDF417: [AP, 'PDF417 més estret, per a etiquetes petites.', 'ISO/IEC 15438', [], NOTA_IMG],
  MicroPDF417: [AP, 'Versió petita del PDF417.', 'ISO/IEC 24728', [], NOTA_IMG],
  MaxiCode: [M2, 'Paquets d\'UPS (adreça i codi postal).', 'ISO/IEC 16023', [], NOTA_IMG],
  EAN13: [L1, 'Productes de botiga a tot el món (menys als EUA i Canadà, que fan servir UPC).', 'ISO/IEC 15420 · GS1', FONTS_EAN, NOTA_CHK],
  EAN8: [L1, 'Productes petits de botiga (xiclets, pintallavis).', 'ISO/IEC 15420 · GS1', FONTS_EAN, NOTA_CHK],
  UPCA: [L1, 'Productes de botiga als EUA i el Canadà.', 'ISO/IEC 15420 · GS1', ['Libre Barcode EAN13 Text (Google Fonts)', 'IDAutomation UPC/EAN'], NOTA_CHK],
  UPCE: [L1, 'Productes petits als EUA i el Canadà (UPC comprimit).', 'ISO/IEC 15420 · GS1', ['IDAutomation UPC/EAN'], NOTA_CHK],
  ISBN: [L1, 'Llibres (és un EAN-13 que comença per 978 o 979).', 'ISO 2108 · ISO/IEC 15420', FONTS_EAN, NOTA_CHK],
  EAN5: [L1, 'Complement d\'un EAN-13: preu recomanat dels llibres.', 'GS1', [], ''],
  EAN2: [L1, 'Complement d\'un EAN-13: número de la revista.', 'GS1', [], ''],
  DataBar: [L1, 'Fruita i verdura a pes, cupons, productes frescos.', 'ISO/IEC 24724 · GS1', [], NOTA_IMG],
  DataBarOmni: [L1, 'Fruita i verdura a pes, cupons, productes frescos.', 'ISO/IEC 24724 · GS1', [], NOTA_IMG],
  DataBarStk: [AP, 'Productes frescos petits (DataBar en dues files).', 'ISO/IEC 24724 · GS1', [], NOTA_IMG],
  DataBarStkOmni: [AP, 'Productes frescos petits (DataBar en dues files).', 'ISO/IEC 24724 · GS1', [], NOTA_IMG],
  DataBarLtd: [L1, 'Productes molt petits (medicaments, joies).', 'ISO/IEC 24724 · GS1', [], NOTA_IMG],
  DataBarExp: [L1, 'Productes frescos amb pes, preu, lot o caducitat.', 'ISO/IEC 24724 · GS1', [], NOTA_IMG],
  DataBarExpStk: [AP, 'Productes frescos amb pes, preu, lot o caducitat (en diverses files).', 'ISO/IEC 24724 · GS1', [], NOTA_IMG],
  Code128: [L1, 'Logística, enviaments, magatzems, etiquetes internes, carnets d\'empresa.', 'ISO/IEC 15417', ['Libre Barcode 128 (Google Fonts)', 'Libre Barcode 128 Text (Google Fonts)', 'IDAutomation Code 128'], NOTA_CHK],
  Code39: [L1, 'Indústria, automoció, defensa, carnets i inventaris antics.', 'ISO/IEC 16388', ['Libre Barcode 39 (Google Fonts)', 'Libre Barcode 39 Text (Google Fonts)', 'Free 3 of 9', 'IDAutomation Code 39'], 'Amb una font cal posar un asterisc al principi i al final: *TEXT*.'],
  Code39Std: [L1, 'Indústria, automoció, defensa, carnets i inventaris antics.', 'ISO/IEC 16388', ['Libre Barcode 39 (Google Fonts)', 'Libre Barcode 39 Text (Google Fonts)', 'Free 3 of 9', 'IDAutomation Code 39'], 'Amb una font cal posar un asterisc al principi i al final: *TEXT*.'],
  Code39Ext: [L1, 'Code 39 amb minúscules i tots els signes ASCII.', 'ISO/IEC 16388', ['Libre Barcode 39 Extended (Google Fonts)', 'Libre Barcode 39 Extended Text (Google Fonts)', 'Free 3 of 9 Extended'], 'Amb una font cal posar un asterisc al principi i al final: *TEXT*.'],
  Code32: [L1, 'Medicaments a Itàlia (codi AIC/Farmacode).', 'Ministeri de Salut d\'Itàlia', ['IDAutomation Code 39 (amb el codificador de Code 32)'], NOTA_CHK],
  PZN: [L1, 'Medicaments a Alemanya (Pharmazentralnummer).', 'IFA (Alemanya)', ['Fonts de Code 39 (amb el dígit de control PZN)'], NOTA_CHK],
  Code93: [L1, 'Correus del Canadà, electrònica, inventaris (més compacte que el Code 39).', 'AIM USS-93', ['IDAutomation Code 93'], NOTA_CHK],
  Codabar: [L1, 'Biblioteques, bancs de sang, laboratoris, albarans de missatgeria.', 'EN 798', ['IDAutomation Codabar', 'Codabar de Grand Zebu'], 'Comença i acaba amb una lletra A, B, C o D.'],
  ITF: [L1, 'Caixes i embalatges de cartró (només xifres, en parelles).', 'ISO/IEC 16390', ['IDAutomation Interleaved 2 of 5', 'Interleaved 2of5 de Grand Zebu'], NOTA_CHK],
  ITF14: [L1, 'Caixes de cartró amb el GTIN-14 de l\'agrupació de productes.', 'ISO/IEC 16390 · GS1', ['IDAutomation Interleaved 2 of 5'], NOTA_CHK],
  Telepen: [L1, 'Biblioteques i universitats al Regne Unit.', 'SB Electronic Systems', ['Telepen (SB Electronic Systems)'], NOTA_CHK],
  TelepenAlpha: [L1, 'Biblioteques i universitats al Regne Unit.', 'SB Electronic Systems', ['Telepen (SB Electronic Systems)'], NOTA_CHK],
  TelepenNumeric: [L1, 'Biblioteques i universitats al Regne Unit.', 'SB Electronic Systems', ['Telepen (SB Electronic Systems)'], NOTA_CHK],
  DXFilmEdge: [L1, 'Vora dels negatius de fotografia de 35 mm.', 'ISO 1007', [], NOTA_IMG],
};
// variant concreta a partir de l'identificador de simbologia (]C1 = GS1-128, ]d2 = GS1 DataMatrix…)
function variant(f, sid, ct) {
  const gs1 = ct === 'GS1' || /^\](C1|d2|Q3|e0|z[456])/.test(sid || '');
  if (gs1 && f === 'Code128') return 'GS1-128 (EAN-128)';
  if (gs1 && f === 'DataMatrix') return 'GS1 DataMatrix';
  if (gs1 && (f === 'QRCode' || f === 'QRCodeModel2')) return 'GS1 QR Code';
  if (gs1 && /^Aztec/.test(f)) return 'GS1 Aztec';
  if (/^\]E3/.test(sid || '') && f === 'EAN13') return 'EAN-13 + complement';
  if (/^\]C[0-4]/.test(sid || '') && f === 'Code128') return 'Code 128';
  return nomFormat(f);
}
function info(f, sid, ct) {
  const i = INFO[f];
  if (!i) return null;
  return { nom: variant(f, sid, ct), familia: i[0], us: i[1], norma: i[2], fonts: i[3], nota: i[4] };
}
const es2D = f => DOS_D.has(f);

async function llegeix(img, o = {}) {
  await prepara();
  const opcions = {
    formats: o.formats && o.formats.length ? o.formats : [],
    tryHarder: o.fort !== false,
    tryRotate: true,
    tryInvert: !!o.invers,
    tryDownscale: true,
    maxNumberOfSymbols: o.max || 1,
    textMode: 'HRI',
    eanAddOnSymbol: 'Read',
  };
  if (o.fort) { opcions.tryDenoise = true; }
  const r = await Z.readBarcodes(img, opcions);
  return r.filter(x => x.isValid && x.text !== undefined);
}

async function escriu(text, o = {}) {
  await prepara();
  const opc = {
    format: o.format || 'QRCode',
    scale: 1,
    withHRT: !!o.text,
    withQuietZones: o.marge !== false,
    rotate: +o.gir || 0,
  };
  const extres = [];
  if (o.nivell) extres.push('ecLevel=' + o.nivell);
  // DataBar Omni i Limited ja són GS1 sempre (no accepten l'opció)
  if (o.gs1 && !['DataBar', 'DataBarLtd'].includes(opc.format)) extres.push('gs1');
  if (extres.length) opc.options = extres.join(',');
  const r = await Z.writeBarcode(text, opc);
  if (r.error) throw new Error(r.error);
  return r;
}

prepara();
XE.motor = { prepara, llegeix, escriu, LECTURA, CREA, nomFormat, es2D, info, variant, INFO };
})();
