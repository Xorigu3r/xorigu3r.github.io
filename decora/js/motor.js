/* Decora · Xoriguer · motor de distribució (sense DOM: window.Decora; a Node, module.exports).
   Tot en centímetres. Habitació rectangular de w (eix x) × l (eix y), amb l'origen a la cantonada de dalt a l'esquerra.
   Parets: 0 = dalt (y=0), 1 = dreta (x=w), 2 = baix (y=l), 3 = esquerra (x=0). «pos» = x a les parets 0 i 2, y a les 1 i 3.
   Moble: {x, y} = cantonada mínima del rectangle al terra; W = amplada (al llarg de la paret), D = fondària;
   f = paret on té l'esquena (el davant mira cap a l'interior). */
(function (root) {
'use strict';

/* ---------------- atzar amb llavor ---------------- */
function rng(seed) {
  let a = (seed >>> 0) || 1;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------- catàleg ----------------
   s: mides [W, D, etiqueta]; H alçada; z: zones d'ús (f davant, l esquerra, r dreta, b darrere) en cm;
   m: material (fusta, tela, blanc, metall, verd); p: preu aproximat [bàsic, mitjà, alt] en € per a la mida del mig;
   g: grup (guarda = emmagatzematge). */
const CAT = {
  llit2:    { n: 'Llit doble', s: [[150, 205, '140×190'], [160, 205, '150×190'], [170, 215, '160×200'], [190, 215, '180×200']], H: 100, z: { l: 55, r: 55, f: 50 }, m: 'tela', p: [260, 620, 1500] },
  llit1:    { n: 'Llit individual', s: [[100, 205, '90×190'], [115, 205, '105×190'], [145, 205, '135×190']], H: 90, z: { l: 60, r: 60, f: 40 }, m: 'tela', p: [150, 380, 900] },
  llitInf:  { n: 'Llit infantil', s: [[80, 150, '70×140'], [90, 170, '80×160'], [100, 205, '90×190']], H: 75, z: { l: 55, r: 55, f: 40 }, m: 'tela', p: [120, 300, 700] },
  tauleta:  { n: 'Tauleta de nit', s: [[40, 35], [45, 40], [50, 40]], H: 55, z: {}, m: 'fusta', p: [30, 90, 260] },
  armari:   { n: 'Armari', s: [[80, 55], [100, 60], [150, 60], [200, 60], [250, 60]], H: 220, z: { f: 70 }, zAlt: { f: 45 }, m: 'blanc', g: 'guarda', p: [180, 520, 1600] },
  comoda:   { n: 'Calaixera', s: [[80, 45], [100, 45], [120, 48]], H: 82, z: { f: 65 }, m: 'fusta', g: 'guarda', p: [90, 280, 800] },
  prestatge:{ n: 'Prestatgeria', s: [[60, 30], [80, 32], [120, 35]], H: 180, z: { f: 50 }, m: 'fusta', g: 'guarda', p: [50, 160, 600] },
  escriptori:{ n: 'Escriptori', s: [[80, 50], [100, 55], [120, 60], [140, 70]], H: 75, z: { f: 85 }, m: 'fusta', p: [70, 220, 700] },
  cadira:   { n: "Cadira d'escriptori", s: [[55, 55]], H: 95, z: {}, m: 'tela', p: [45, 150, 450] },
  sofa:     { n: 'Sofà', s: [[160, 88, '2 places'], [205, 92, '3 places'], [245, 95, '4 places']], H: 85, z: { f: 40 }, m: 'tela', p: [350, 900, 2400] },
  sofaLlit: { n: 'Sofà llit', s: [[150, 90, '2 places'], [190, 95, '3 places']], H: 85, z: { f: 110 }, m: 'tela', p: [300, 700, 1600] },
  butaca:   { n: 'Butaca', s: [[72, 78], [80, 85]], H: 95, z: { f: 50 }, m: 'tela', p: [110, 330, 950] },
  centre:   { n: 'Tauleta de centre', s: [[80, 50], [100, 55], [120, 60]], H: 42, z: {}, m: 'fusta', p: [40, 140, 480] },
  tv:       { n: 'Moble de TV', s: [[120, 40], [160, 40], [200, 42]], H: 50, z: { f: 60 }, m: 'fusta', g: 'guarda', p: [70, 230, 750] },
  tvPetit:  { n: 'Moble de TV', s: [[90, 35], [120, 40]], H: 55, z: { f: 50 }, m: 'fusta', p: [50, 160, 500] },
  taula:    { n: 'Taula de menjador', s: [[110, 75, '4 persones'], [150, 90, '6 persones'], [200, 100, '8 persones']], H: 75, z: { f: 75, b: 75, l: 70, r: 70 }, m: 'fusta', p: [120, 420, 1300] },
  taulaPetita:{ n: 'Taula per menjar', s: [[80, 80, '2-4 persones'], [110, 75, '4 persones']], H: 75, z: { f: 70, b: 70, l: 60, r: 60 }, m: 'fusta', p: [70, 230, 700] },
  cadiraM:  { n: 'Cadira', s: [[45, 50]], H: 85, z: {}, m: 'fusta', p: [25, 75, 220] },
  aparador: { n: 'Aparador', s: [[120, 42], [160, 45], [200, 45]], H: 85, z: { f: 60 }, m: 'fusta', g: 'guarda', p: [140, 420, 1300] },
  llum:     { n: 'Llum de peu', s: [[38, 38]], H: 165, z: {}, m: 'metall', p: [30, 110, 380] },
  planta:   { n: 'Planta gran', s: [[40, 40]], H: 115, z: {}, m: 'verd', p: [20, 55, 160] },
  caixa:    { n: 'Bagul de joguines', s: [[70, 40], [90, 45]], H: 50, z: { f: 50 }, m: 'fusta', g: 'guarda', p: [35, 100, 280] },
  banc:     { n: 'Banc de peu de llit', s: [[100, 40], [120, 40]], H: 46, z: {}, m: 'tela', g: 'guarda', p: [60, 190, 550] },
  joc:      { n: 'Zona de joc', s: [[130, 130], [160, 150]], H: 2, z: {}, m: 'tela', floor: true, p: [25, 70, 180] },
  esport:   { n: "Espai per fer exercici", s: [[100, 190]], H: 1, z: {}, m: 'tela', floor: true, p: [15, 35, 90] },
  catifa:   { n: 'Catifa', s: [[160, 230]], H: 1, z: {}, m: 'tela', rug: true, p: [40, 160, 600] },
  propi:    { n: 'Moble propi', s: [[100, 50]], H: 80, z: { f: 60 }, m: 'fusta', p: [0, 0, 0] },
  // vestidor
  penjar:   { n: 'Mòdul per penjar roba', s: [[50, 58], [75, 58], [100, 58]], H: 201, z: { f: 70 }, m: 'blanc', g: 'guarda', p: [60, 150, 420] },
  calaixos: { n: 'Mòdul de calaixos', s: [[50, 58], [75, 58], [100, 58]], H: 201, z: { f: 75 }, m: 'blanc', g: 'guarda', p: [90, 230, 600] },
  sabater:  { n: 'Sabater', s: [[60, 30], [80, 35], [100, 35]], H: 110, z: { f: 55 }, m: 'fusta', g: 'guarda', p: [40, 120, 350] },
  mirall:   { n: 'Mirall de cos sencer', s: [[50, 4], [70, 4]], H: 175, z: { f: 90 }, m: 'metall', p: [30, 90, 280] },
  puf:      { n: 'Puf per seure', s: [[45, 45], [60, 45]], H: 45, z: {}, m: 'tela', p: [30, 90, 250] },
  illa:     { n: 'Illa de calaixos', s: [[90, 50], [120, 60]], H: 90, z: { f: 70, b: 70, l: 60, r: 60 }, m: 'fusta', g: 'guarda', p: [180, 450, 1200] },
  // magatzem
  metall:   { n: 'Prestatgeria metàl·lica', s: [[75, 30], [90, 40], [120, 50]], H: 190, z: { f: 70 }, m: 'metall', g: 'guarda', p: [35, 80, 220] },
  escombres:{ n: "Armari d'escombres", s: [[60, 40], [60, 60]], H: 200, z: { f: 70 }, m: 'blanc', g: 'guarda', p: [80, 180, 450] },
  congelador:{ n: 'Congelador', s: [[60, 65]], H: 85, z: { f: 80 }, m: 'blanc', p: [250, 420, 700] },
  caixesM:  { n: 'Caixes apilables', s: [[60, 40]], H: 90, z: { f: 50 }, m: 'tela', g: 'guarda', p: [25, 60, 150] },
  // bany i lavabo (espais lliures segons les recomanacions habituals: 60-70 cm davant del vàter, 20 cm a cada costat)
  vater:    { n: 'Vàter', s: [[37, 60, 'compacte'], [38, 66], [40, 70]], H: 78, z: { f: 65, l: 20, r: 20 }, zs: true, moll: 'vater', m: 'blanc', p: [120, 260, 650] },
  bidet:    { n: 'Bidet', s: [[36, 54], [38, 56]], H: 40, z: { f: 60, l: 20, r: 20 }, zs: true, moll: 1, m: 'blanc', p: [90, 190, 450] },
  pica:     { n: 'Moble de lavabo', s: [[40, 30, 'de racó'], [45, 35, 'petit'], [60, 45], [80, 46], [100, 46], [120, 48, 'doble pica']], H: 85, z: { f: 70 }, zAlt: { f: 55 }, moll: 1, m: 'fusta', g: 'guarda', p: [110, 280, 750] },
  dutxa:    { n: 'Plat de dutxa', s: [[80, 80], [100, 70], [120, 80], [140, 80], [160, 90]], H: 200, z: { f: 60 }, moll: 1, humit: true, m: 'blanc', p: [180, 420, 1100] },
  banyera:  { n: 'Banyera', s: [[150, 70], [160, 70], [170, 75], [180, 80]], H: 56, z: { f: 60 }, moll: 1, m: 'blanc', p: [220, 480, 1300] },
  rentadora:{ n: 'Rentadora', s: [[60, 60]], H: 85, z: { f: 80 }, moll: 1, m: 'blanc', p: [300, 450, 750] },
  columna:  { n: 'Columna de bany', s: [[30, 30], [40, 35]], H: 170, z: { f: 50 }, m: 'fusta', g: 'guarda', p: [60, 150, 400] },
  // cuina: mòduls de 60 de fons amb taulell a 90; davant, 110 cm lliures (120 entre dues files: el pas recomanat), 100 si no hi cap
  picaC:    { n: 'Pica de cuina', s: [[60, 60], [80, 60], [100, 60, 'doble']], H: 90, z: { f: 110 }, zAlt: { f: 100 }, moll: 1, taulell: true, m: 'blanc', p: [180, 380, 900] },
  foc:      { n: 'Placa i forn', s: [[60, 60], [80, 60, '5 focs'], [90, 60, '5 focs']], H: 90, z: { f: 110 }, zAlt: { f: 100 }, taulell: true, m: 'blanc', p: [450, 900, 2200] },
  rentaplats:{ n: 'Rentaplats', s: [[45, 60], [60, 60]], H: 90, z: { f: 110 }, zAlt: { f: 100 }, moll: 1, taulell: true, m: 'blanc', p: [350, 550, 950] },
  baix:     { n: 'Moble baix', s: [[40, 60], [60, 60], [80, 60]], H: 90, z: { f: 110 }, zAlt: { f: 100 }, taulell: true, m: 'blanc', g: 'guarda', p: [90, 190, 450] },
  nevera:   { n: 'Nevera', s: [[60, 66, 'combi'], [70, 70], [91, 72, 'americana']], H: 190, z: { f: 100 }, m: 'blanc', p: [450, 750, 1600] },
  forn:     { n: 'Columna de forn', s: [[60, 60]], H: 210, z: { f: 100 }, m: 'blanc', g: 'guarda', p: [250, 450, 900] },
  rebost:   { n: 'Armari rebost', s: [[40, 60], [60, 60]], H: 210, z: { f: 100 }, m: 'blanc', g: 'guarda', p: [150, 300, 700] },
  illaC:    { n: 'Illa de cuina', s: [[120, 80], [150, 90], [180, 95]], H: 90, z: { f: 100, b: 100, l: 90, r: 90 }, taulell: true, m: 'blanc', g: 'guarda', p: [600, 1300, 3000] }
};
// mòduls de cuina (fan files seguides; en una cantonada un pot tocar la zona de davant de l'altre)
const CUI = ['picaC', 'foc', 'rentaplats', 'baix', 'nevera', 'forn', 'rebost'];
/* ---------------- mobles reals (mides de catàleg del fabricant, W×D×H en cm; p = preu aproximat en €) ----------------
   Mides de la web d'IKEA (novembre 2026); poden canviar: l'app diu que es comprovin abans de comprar.
   W = amplada total (llits: amb l'estructura), D = fondària total. */
const MODELS = {
  llit2: [{ n: 'IKEA TARVA 140×200', W: 148, D: 209, H: 92, p: 179 }, { n: 'IKEA MALM 140×200', W: 156, D: 209, H: 100, p: 229 },
    { n: 'IKEA MALM 160×200', W: 176, D: 209, H: 100, p: 259 }, { n: 'IKEA MALM 180×200', W: 196, D: 209, H: 100, p: 289 }],
  llit1: [{ n: 'IKEA MALM 90×200', W: 97, D: 209, H: 100, p: 179 }, { n: 'IKEA TARVA 90×200', W: 98, D: 209, H: 92, p: 129 }],
  tauleta: [{ n: 'IKEA KULLEN', W: 35, D: 40, H: 49, p: 25 }, { n: 'IKEA MALM', W: 40, D: 48, H: 55, p: 59 }, { n: 'IKEA HEMNES', W: 46, D: 35, H: 70, p: 79 }],
  armari: [{ n: 'IKEA KLEPPSTAD 2 portes', W: 79, D: 55, H: 176, p: 89 }, { n: 'IKEA PAX 100 cm', W: 100, D: 58, H: 201, p: 260 },
    { n: 'IKEA KLEPPSTAD 3 portes', W: 117, D: 55, H: 176, p: 149 }, { n: 'IKEA PAX 150 cm', W: 150, D: 58, H: 201, p: 410 },
    { n: 'IKEA PAX 200 cm', W: 200, D: 58, H: 201, p: 520 }, { n: 'IKEA PAX 250 cm', W: 250, D: 58, H: 201, p: 670 }],
  comoda: [{ n: 'IKEA MALM 3 calaixos', W: 80, D: 48, H: 78, p: 99 }, { n: 'IKEA KULLEN 6 calaixos', W: 140, D: 40, H: 72, p: 99 }, { n: 'IKEA MALM 6 calaixos', W: 160, D: 48, H: 78, p: 199 }],
  prestatge: [{ n: 'IKEA BILLY 40 cm', W: 40, D: 28, H: 202, p: 49 }, { n: 'IKEA KALLAX 1×4', W: 42, D: 39, H: 147, p: 49 },
    { n: 'IKEA KALLAX 2×4', W: 77, D: 39, H: 147, p: 79 }, { n: 'IKEA BILLY 80 cm', W: 80, D: 28, H: 202, p: 69 }, { n: 'IKEA KALLAX 4×4', W: 147, D: 39, H: 147, p: 159 }],
  escriptori: [{ n: 'IKEA MICKE 73 cm', W: 73, D: 50, H: 75, p: 59 }, { n: 'IKEA MICKE 105 cm', W: 105, D: 50, H: 75, p: 89 },
    { n: 'IKEA LAGKAPTEN 120 cm', W: 120, D: 60, H: 73, p: 75 }, { n: 'IKEA MALM 140 cm', W: 140, D: 65, H: 73, p: 149 }],
  sofa: [{ n: 'IKEA EKTORP 2 places', W: 179, D: 88, H: 88, p: 399 }, { n: 'IKEA KLIPPAN 2 places', W: 180, D: 88, H: 66, p: 299 },
    { n: 'IKEA KIVIK 2 places', W: 190, D: 95, H: 83, p: 549 }, { n: 'IKEA EKTORP 3 places', W: 218, D: 88, H: 88, p: 499 }, { n: 'IKEA KIVIK 3 places', W: 228, D: 95, H: 83, p: 699 }],
  butaca: [{ n: 'IKEA POÄNG', W: 68, D: 82, H: 100, p: 99 }, { n: 'IKEA STRANDMON', W: 82, D: 96, H: 101, p: 249 }],
  centre: [{ n: 'IKEA LACK 90 cm', W: 90, D: 55, H: 45, p: 30 }, { n: 'IKEA LACK 118 cm', W: 118, D: 78, H: 45, p: 50 }],
  tv: [{ n: 'IKEA LACK TV 160 cm', W: 160, D: 35, H: 36, p: 59 }, { n: 'IKEA BRIMNES TV 180 cm', W: 180, D: 41, H: 53, p: 129 }, { n: 'IKEA HEMNES TV 183 cm', W: 183, D: 47, H: 57, p: 229 }],
  tvPetit: [{ n: 'IKEA LACK TV 90 cm', W: 90, D: 26, H: 45, p: 25 }],
  taula: [{ n: 'IKEA MELLTORP 125 cm', W: 125, D: 75, H: 74, p: 59 }, { n: 'IKEA LISABO 140 cm', W: 140, D: 78, H: 74, p: 179 }, { n: 'IKEA EKEDALEN 120-180 cm', W: 120, D: 80, H: 75, p: 229 }],
  taulaPetita: [{ n: 'IKEA MELLTORP 75 cm', W: 75, D: 75, H: 74, p: 39 }, { n: 'IKEA MELLTORP 125 cm', W: 125, D: 75, H: 74, p: 59 }],
  aparador: [{ n: 'IKEA KALLAX 4×2', W: 147, D: 39, H: 77, p: 99 }],
  penjar: [{ n: 'IKEA PAX 50 cm (obert)', W: 50, D: 58, H: 201, p: 90 }, { n: 'IKEA PAX 75 cm (obert)', W: 75, D: 58, H: 201, p: 110 }, { n: 'IKEA PAX 100 cm (obert)', W: 100, D: 58, H: 201, p: 130 }],
  calaixos: [{ n: 'IKEA PAX 50 cm amb calaixos', W: 50, D: 58, H: 201, p: 200 }, { n: 'IKEA PAX 100 cm amb calaixos', W: 100, D: 58, H: 201, p: 300 }]
};
// peces que van connectades a l'aigua (es busquen a prop del desguàs)
const MOLL = Object.keys(CAT).filter(k => CAT[k].moll);
function sizesFor(real, k) {
  if (real && MODELS[k]) return MODELS[k].slice().sort((a, b) => a.W * a.D - b.W * b.D).map(m => [m.W, m.D, m.n, m.H, m.p]);
  return CAT[k].s;
}
// mobles propis: el tipus fa servir les regles d'aquest moble del catàleg
const PROPI_TIPUS = ['llit2', 'llit1', 'armari', 'comoda', 'prestatge', 'escriptori', 'sofa', 'butaca', 'tv', 'taula', 'aparador', 'propi'];

/* ---------------- tipus d'habitació ----------------
   base: el que sempre hi va; des: desitjos que es poden marcar (claus de DESIG). */
const DESIG = {
  treball: 'Espai per treballar', lectura: 'Racó de lectura', guarda: "Molt d'emmagatzematge", plantes: 'Plantes',
  tv: 'Mirar la TV', joc: 'Espai per jugar', sabates: 'Molt espai per a sabates', mirall: 'Mirall de cos sencer', seure: 'Lloc per seure',
  escombres: "Armari d'escombres", congelador: 'Congelador', convidats: 'Llit per a convidats', menjar: 'Taula per menjar', esport: 'Fer exercici o ioga',
  dutxa: 'Dutxa', banyera: 'Banyera', bidet: 'Bidet', rentadora: 'Rentadora', doble: 'Dues piques',
  rentaplats: 'Rentaplats', forn: 'Forn en columna', illaC: 'Illa'
};
const ROOMS = {
  dormitori:  { n: 'Dormitori doble', ic: '🛏️', des: ['treball', 'lectura', 'guarda', 'tv', 'plantes', 'esport'] },
  individual: { n: 'Dormitori individual', ic: '🛌', des: ['treball', 'lectura', 'guarda', 'tv', 'convidats', 'plantes', 'esport'] },
  infantil:   { n: 'Habitació infantil', ic: '🧸', des: ['joc', 'treball', 'lectura', 'guarda', 'plantes'] },
  sala:       { n: "Sala d'estar", ic: '🛋️', des: ['tv', 'lectura', 'guarda', 'menjar', 'treball', 'convidats', 'plantes', 'esport'] },
  menjador:   { n: 'Menjador', ic: '🍽️', des: ['guarda', 'lectura', 'tv', 'treball', 'plantes'] },
  despatx:    { n: 'Despatx', ic: '💻', des: ['guarda', 'lectura', 'convidats', 'plantes', 'esport'] },
  convidats:  { n: 'Habitació de convidats', ic: '🧳', des: ['treball', 'guarda', 'lectura', 'plantes', 'esport'] },
  vestidor:   { n: 'Vestidor', ic: '👗', des: ['guarda', 'sabates', 'mirall', 'seure'] },
  magatzem:   { n: 'Magatzem o traster', ic: '📦', des: ['guarda', 'escombres', 'congelador'] },
  bany:       { n: 'Bany complet', ic: '🛁', des: ['dutxa', 'banyera', 'bidet', 'rentadora', 'doble', 'guarda', 'plantes'] },
  lavabo:     { n: 'Lavabo (vàter i pica)', ic: '🚽', des: ['guarda', 'plantes'] },
  cuina:      { n: 'Cuina', ic: '🍳', des: ['rentaplats', 'forn', 'illaC', 'menjar', 'rentadora', 'guarda', 'plantes'] }
};
// valors per defecte quan obres un tipus d'habitació
const DES_DEF = { dormitori: ['plantes'], individual: ['treball'], infantil: ['joc'], sala: ['tv'], menjador: [], despatx: ['guarda'], convidats: ['treball'], vestidor: ['mirall'], magatzem: ['escombres'], bany: ['dutxa'], lavabo: [], cuina: ['rentaplats'] };

/* ---------------- estils i paletes ----------------
   Cada estil té 3 paletes (una per proposta). wall paret, acc paret d'accent, floor terra, wood fusta, tela, blanc (armaris), metall, det detall. */
const STYLES = {
  nordic: { n: 'Nòrdic', ic: '🌲', pal: [
    { n: 'Blanc trencat i roure', wall: '#F2EEE6', acc: '#C9D3CC', floor: '#D8BF9A', wood: '#C9A57A', tela: '#D9D4CC', blanc: '#F4F2EE', metall: '#2E2E2E', det: '#8FA89A' },
    { n: 'Gris perla i salvia', wall: '#E6E4DF', acc: '#A9B8A3', floor: '#CFB48F', wood: '#BF9B70', tela: '#B9BDB5', blanc: '#F1F0EC', metall: '#3A3A3A', det: '#6E8B74' },
    { n: 'Blau boira', wall: '#ECEEEE', acc: '#A7B9C6', floor: '#D2B990', wood: '#C4A27A', tela: '#C8CDD2', blanc: '#F3F3F1', metall: '#2F3439', det: '#5D7A92' }],
    tips: ['Fusta clara i teixits naturals (llana, lli).', 'Llum càlida de 2.700 K i diverses fonts de llum baixes.', 'Poques coses a la vista: guarda-ho tot en caixes.'] },
  mediterrani: { n: 'Mediterrani', ic: '☀️', pal: [
    { n: 'Calç i terracota', wall: '#F5EFE3', acc: '#D9A07B', floor: '#C98B63', wood: '#A8795A', tela: '#EDE3D1', blanc: '#F7F3EA', metall: '#5A4636', det: '#C2643F' },
    { n: 'Blanc i blau mar', wall: '#F6F3EC', acc: '#7FA6C4', floor: '#E2CDA8', wood: '#B38B62', tela: '#E9E4D8', blanc: '#FAF8F2', metall: '#38485A', det: '#2F6690' },
    { n: 'Sorra i oliva', wall: '#EFE6D4', acc: '#B7B37E', floor: '#D6B98D', wood: '#9C7651', tela: '#E3D8C3', blanc: '#F5F0E5', metall: '#4B4A36', det: '#7A7F3E' }],
    tips: ['Fibres naturals: jonc, vímet i lli.', 'Parets clares que reflecteixin la llum del sol.', 'Terracota i ceràmica feta a mà com a detalls.'] },
  industrial: { n: 'Industrial', ic: '🏭', pal: [
    { n: 'Ciment i cuir', wall: '#D9D6D1', acc: '#8C8781', floor: '#7A5A43', wood: '#6B4A33', tela: '#8E6446', blanc: '#CFCBC5', metall: '#232323', det: '#B5651D' },
    { n: 'Maó i acer', wall: '#E2DDD5', acc: '#A4573F', floor: '#5F4634', wood: '#7A563B', tela: '#5D6166', blanc: '#D6D2CB', metall: '#1F2124', det: '#C47A2C' },
    { n: 'Antracita i fusta', wall: '#D2D2CF', acc: '#4E5257', floor: '#8C6A4D', wood: '#8A6444', tela: '#6F7377', blanc: '#CBCAC6', metall: '#26282B', det: '#D08C3A' }],
    tips: ['Metall negre, fusta fosca i cuir.', 'Llums penjants amb bombeta vista.', 'Una paret d\'accent de color ciment o maó.'] },
  minimalista: { n: 'Minimalista', ic: '⬜', pal: [
    { n: 'Blanc pur', wall: '#F6F6F4', acc: '#E2E1DD', floor: '#D9CBB4', wood: '#D2BFA3', tela: '#E6E4E0', blanc: '#FBFBFA', metall: '#3B3B3B', det: '#9A9A96' },
    { n: 'Greige', wall: '#E9E5DF', acc: '#CFC8BE', floor: '#CDB89C', wood: '#BFA788', tela: '#D8D2C9', blanc: '#F3F1ED', metall: '#4A4744', det: '#8C857B' },
    { n: 'Blanc i negre', wall: '#F3F3F2', acc: '#C9C9C9', floor: '#BFB2A0', wood: '#2F2F2F', tela: '#DADADA', blanc: '#F8F8F8', metall: '#151515', det: '#6B6B6B' }],
    tips: ['Només els mobles que fan falta: deixa terra lliure.', 'Armaris sense tiradors i del color de la paret.', 'Un sol color de base i un únic detall.'] },
  japandi: { n: 'Japandi', ic: '🍵', pal: [
    { n: 'Paper i freixe', wall: '#EFE9DF', acc: '#C8B9A2', floor: '#C7AE8A', wood: '#B08D68', tela: '#D9CFBF', blanc: '#F2EEE6', metall: '#3B352F', det: '#6E7F5F' },
    { n: 'Argila', wall: '#E8DED2', acc: '#B9907A', floor: '#B8986F', wood: '#8F6E50', tela: '#CDBFAE', blanc: '#EEE8DF', metall: '#352E29', det: '#9A5B3F' },
    { n: 'Te verd', wall: '#ECE8DD', acc: '#AFB59A', floor: '#C2A57F', wood: '#9E7B57', tela: '#D3CDBB', blanc: '#F0ECE3', metall: '#2F302A', det: '#5F6B48' }],
    tips: ['Mobles baixos i de línies rectes.', 'Fusta, paper, lli i ceràmica: res de plàstic.', 'Llum indirecta i tènue.'] },
  boho: { n: 'Boho', ic: '🪴', pal: [
    { n: 'Terracota i mostassa', wall: '#F1E7D8', acc: '#C9774E', floor: '#B98B5F', wood: '#93653F', tela: '#D9B48A', blanc: '#F3ECE0', metall: '#5A3E2B', det: '#D4A02F' },
    { n: 'Rosa antic', wall: '#F2E6E0', acc: '#D3A193', floor: '#C29C74', wood: '#9B7350', tela: '#E2C7B6', blanc: '#F5EEE9', metall: '#5B4237', det: '#A35C4F' },
    { n: 'Jungla', wall: '#EEE8D9', acc: '#8BA27A', floor: '#B48E65', wood: '#8C6845', tela: '#D7C6A3', blanc: '#F2EDE2', metall: '#4C4130', det: '#4F7B47' }],
    tips: ['Moltes plantes i catifes amb dibuix.', 'Mescla de textures: vímet, macramé, coixins.', 'Llum càlida amb làmpades de fibra.'] },
  classic: { n: 'Clàssic', ic: '🏛️', pal: [
    { n: 'Crema i noguera', wall: '#F0E8DA', acc: '#C9B79A', floor: '#8E6845', wood: '#6E4B32', tela: '#D6C7AE', blanc: '#F2ECE1', metall: '#9C7A3C', det: '#7B2D2D' },
    { n: 'Verd anglès', wall: '#EAE6DA', acc: '#5E7461', floor: '#8A6442', wood: '#704C30', tela: '#C9BFA9', blanc: '#EFEAE0', metall: '#A0803F', det: '#2F4A39' },
    { n: 'Blau marí', wall: '#ECE9E2', acc: '#4F6382', floor: '#94704D', wood: '#6A4A31', tela: '#CDC6B8', blanc: '#F0EDE6', metall: '#A6884A', det: '#22324F' }],
    tips: ['Mobles amb motllures i fusta fosca.', 'Simetria: parelles de llums i tauletes.', 'Cortines llargues fins al terra.'] },
  modern: { n: 'Modern', ic: '✨', pal: [
    { n: 'Gris càlid i blau petroli', wall: '#ECEAE6', acc: '#3E6B75', floor: '#C3A887', wood: '#A6865F', tela: '#9EA3A6', blanc: '#F3F2EF', metall: '#2A2D30', det: '#E0A43A' },
    { n: 'Verd bosc', wall: '#EEECE7', acc: '#3F5B47', floor: '#BFA280', wood: '#9C7B55', tela: '#B6B2A8', blanc: '#F4F3EF', metall: '#262826', det: '#D98E5A' },
    { n: 'Teula i grafit', wall: '#EDE8E2', acc: '#B5654A', floor: '#B79A78', wood: '#8F6F4F', tela: '#7E8287', blanc: '#F3F0EB', metall: '#23262A', det: '#2F3A45' }],
    tips: ['Una paret d\'accent darrere el moble principal.', 'Línies netes i algun moble de color.', 'Tires LED indirectes al moble de TV o al capçal.'] }
};
// si l'usuari no tria estil: tres estils diferents segons l'habitació
const STYLE_AUTO = {
  dormitori: ['nordic', 'japandi', 'mediterrani'], individual: ['nordic', 'modern', 'industrial'], infantil: ['nordic', 'boho', 'mediterrani'],
  sala: ['nordic', 'modern', 'mediterrani'], menjador: ['mediterrani', 'nordic', 'classic'], despatx: ['minimalista', 'industrial', 'japandi'],
  convidats: ['nordic', 'japandi', 'boho'], vestidor: ['minimalista', 'nordic', 'classic'], magatzem: ['minimalista', 'industrial', 'nordic'],
  bany: ['mediterrani', 'minimalista', 'japandi'], lavabo: ['minimalista', 'nordic', 'mediterrani'],
  cuina: ['modern', 'nordic', 'mediterrani']
};

/* ---------------- propostes ----------------
   tres idees diferents: equilibrada, espaiosa (mobles més petits, més terra lliure), aprofitada (més emmagatzematge). */
const CONCEPTS = [
  { id: 'eq', n: 'Equilibrada', d: 'Tot el que has demanat, amb mides còmodes.', size: 0, free: 0.25, stor: 0.02, extra: false },
  { id: 'esp', n: 'Espaiosa', d: 'Mobles més petits i més terra lliure.', size: -1, free: 0.9, stor: 0, extra: false },
  { id: 'apr', n: 'Aprofitada', d: 'Més emmagatzematge i cada racó amb ús.', size: 1, free: 0.06, stor: 0.06, extra: true }
];

/* ---------------- geometria ---------------- */
const EPS = 0.5;
function ov(a, b) { return a.x < b.x + b.w - EPS && b.x < a.x + a.w - EPS && a.y < b.y + b.h - EPS && b.y < a.y + a.h - EPS; }
function inside(R, r) { return r.x >= -EPS && r.y >= -EPS && r.x + r.w <= R.w + EPS && r.y + r.h <= R.l + EPS; }
function wlen(R, k) { return k % 2 === 0 ? R.w : R.l; }
function rectWH(x, y, W, D, f) { return f % 2 === 0 ? { x, y, w: W, h: D } : { x, y, w: D, h: W }; }
// local (u al llarg, v cap endavant des de l'esquena) -> món
function L2W(it, u, v) {
  const { x, y, W, D, f } = it;
  switch (f) {
    case 0: return [x + u, y + v];
    case 1: return [x + D - v, y + u];
    case 2: return [x + W - u, y + D - v];
    default: return [x + v, y + W - u];
  }
}
function lrect(it, u1, v1, u2, v2) {
  const a = L2W(it, u1, v1), b = L2W(it, u2, v2);
  return { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(a[0] - b[0]), h: Math.abs(a[1] - b[1]) };
}
// moble recolzat a la paret k, a la posició s, separat g de la paret
function onWall(R, k, s, W, D, g) {
  g = g || 0;
  switch (k) {
    case 0: return { x: s, y: g, W, D, f: 0 };
    case 1: return { x: R.w - g - D, y: s, W, D, f: 1 };
    case 2: return { x: s, y: R.l - g - D, W, D, f: 2 };
    default: return { x: g, y: s, W, D, f: 3 };
  }
}
// rectangle d'una franja de paret [p1,p2] amb fondària d cap a dins
function wallBand(R, k, p1, p2, d) {
  switch (k) {
    case 0: return { x: p1, y: 0, w: p2 - p1, h: d };
    case 1: return { x: R.w - d, y: p1, w: d, h: p2 - p1 };
    case 2: return { x: p1, y: R.l - d, w: p2 - p1, h: d };
    default: return { x: 0, y: p1, w: d, h: p2 - p1 };
  }
}
function center(r) { return [r.x + r.w / 2, r.y + r.h / 2]; }
function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
// posició al llarg de la paret k d'un rectangle (interval)
function spanOn(k, r) { return k % 2 === 0 ? [r.x, r.x + r.w] : [r.y, r.y + r.h]; }
function spanOv(a, b) { return Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0])); }

/* ---------------- preparació de l'habitació ---------------- */
function prep(room) {
  const R = { w: +room.w || 300, l: +room.l || 300, h: +room.h || 250, doors: room.doors || [], wins: room.wins || [], rads: room.rads || [], obs: room.obs || [], opens: room.opens || [], aigua: room.aigua || [] };
  R.doorZ = []; R.winZ = []; R.radZ = []; R.solidObs = []; R.openZ = [];
  // costat obert (la resta de l'espai, sense paret): s'hi entra i no s'hi poden posar mobles alts
  for (const o of R.opens) R.openZ.push(Object.assign(wallBand(R, o.wall, o.pos, o.pos + o.width, 35), { open: o }));
  for (const d of R.doors) {
    const dep = d.open === 'in' || !d.open ? Math.max(d.width, 70) : 60;
    R.doorZ.push(Object.assign(wallBand(R, d.wall, d.pos - 8, d.pos + d.width + 8, dep), { door: d }));
  }
  for (const v of R.wins) {
    if ((v.sill || 0) <= 15) { // balconera: com una porta
      R.doorZ.push(Object.assign(wallBand(R, v.wall, v.pos - 5, v.pos + v.width + 5, 70), { door: v, balc: true }));
    }
    R.winZ.push(Object.assign(wallBand(R, v.wall, v.pos, v.pos + v.width, 55), { win: v }));
  }
  for (const r of R.rads) R.radZ.push(Object.assign(wallBand(R, r.wall, r.pos, r.pos + r.width, 22), { rad: r }));
  for (const o of R.obs) R.solidObs.push({ x: +o.x, y: +o.y, w: +o.w, h: +o.h });
  // punts d'aigua: els desguassos marcats a les parets i els baixants
  R.water = R.aigua.map(a => center(wallBand(R, a.wall, a.pos, a.pos + (a.width || 20), 1)))
    .concat(R.obs.filter(o => o.kind === 'baixant').map(o => [+o.x + o.w / 2, +o.y + o.h / 2]));
  return R;
}

/* ---------------- programa: què hi va en cada proposta ----------------
   slot: {id, k (catàleg), req, place: 'wall'|'free', pref (mida preferida), kids: [{k, rel, req}], rel (regla especial)} */
function program(type, wishes, concept, R, propis) {
  const W = new Set(wishes || []), C = concept, area = R.w * R.l / 10000, out = [];
  const sz = (k, mid) => { const n = CAT[k].s.length; return Math.max(0, Math.min(n - 1, mid + C.size)); };
  // si ja tens un moble d'aquest tipus (propi), no n'hi posem un altre
  const add = (o) => { if (!/^propi/.test(o.id) && (propis || []).some(p => p.tipus === o.k)) return o; out.push(o); return o; };
  const propi = (k) => (propis || []).some(p => p.tipus === k);
  const bedSize = area < 9 ? 0 : area < 12 ? 1 : area < 16 ? 2 : 3;

  // mobles propis primer (són obligatoris)
  (propis || []).forEach((p, i) => {
    const base = CAT[p.tipus] || CAT.propi;
    add({ id: 'propi' + i, k: p.tipus in CAT ? p.tipus : 'propi', req: true, place: p.tipus === 'taula' ? 'free' : 'wall', fixed: { W: +p.W, D: +p.D, H: +p.H || base.H }, own: p.nom || base.n,
      kids: p.tipus === 'llit2' ? [{ k: 'tauleta', rel: 'left' }, { k: 'tauleta', rel: 'right' }] : p.tipus === 'escriptori' ? [{ k: 'cadira', rel: 'chair' }] : p.tipus === 'taula' ? [{ k: 'cadiraM', rel: 'chairs' }] : [],
      rel: p.tipus === 'tv' ? 'face' : null });
  });

  if (type === 'dormitori') {
    if (!propi('llit2')) add({ id: 'llit', k: 'llit2', req: true, place: 'wall', pref: Math.max(0, Math.min(3, bedSize + C.size)), kids: [{ k: 'tauleta', rel: 'left' }, { k: 'tauleta', rel: 'right' }, { k: 'catifa', rel: 'rug' }].concat(C.extra ? [{ k: 'banc', rel: 'foot' }] : []) });
    if (!propi('armari')) add({ id: 'armari', k: 'armari', req: true, place: 'wall', pref: sz('armari', W.has('guarda') ? 2 : 1) });
    if (W.has('tv')) add({ id: 'tv', k: 'tvPetit', req: false, place: 'wall', pref: 0, rel: 'face', faceOf: 'llit' });
    if (W.has('treball')) add({ id: 'esc', k: 'escriptori', req: false, place: 'wall', pref: sz('escriptori', 3), kids: [{ k: 'cadira', rel: 'chair' }] });
    if (W.has('guarda') || C.extra) add({ id: 'comoda', k: 'comoda', req: false, place: 'wall', pref: sz('comoda', 1) });
    if (W.has('lectura')) add({ id: 'butaca', k: 'butaca', req: false, place: 'wall', pref: 0, kids: [{ k: 'llum', rel: 'side' }] });
    if (W.has('guarda') && C.extra) add({ id: 'prest', k: 'prestatge', req: false, place: 'wall', pref: 1 });
  } else if (type === 'individual' || type === 'infantil') {
    const bed = type === 'infantil' ? 'llitInf' : 'llit1';
    if (!propi('llit1')) add({ id: 'llit', k: bed, req: true, place: 'wall', pref: type === 'infantil' ? (area < 8 ? 1 : 2) : Math.max(0, Math.min(2, (area < 9 ? 0 : 1) + C.size)), kids: [{ k: 'tauleta', rel: 'side' }, { k: 'catifa', rel: 'rug' }], corner: true });
    if (!propi('armari')) add({ id: 'armari', k: 'armari', req: true, place: 'wall', pref: sz('armari', type === 'infantil' ? 0 : W.has('guarda') ? 2 : 1) });
    if (type === 'infantil' && (W.has('joc') || true)) add({ id: 'joc', k: 'joc', req: W.has('joc'), place: 'free', pref: C.size > 0 ? 1 : 0 });
    if (type === 'infantil') add({ id: 'caixa', k: 'caixa', req: false, place: 'wall', pref: 0 });
    if (W.has('treball') || (type === 'individual' && C.extra)) add({ id: 'esc', k: 'escriptori', req: W.has('treball'), place: 'wall', pref: sz('escriptori', type === 'infantil' ? 1 : 2), kids: [{ k: 'cadira', rel: 'chair' }] });
    if (W.has('convidats')) add({ id: 'llit2', k: 'llit1', req: false, place: 'wall', pref: 0, kids: [], corner: true });
    if (W.has('tv')) add({ id: 'tv', k: 'tvPetit', req: false, place: 'wall', pref: 0, rel: 'face', faceOf: 'llit' });
    if (W.has('guarda') || C.extra) add({ id: 'prest', k: 'prestatge', req: false, place: 'wall', pref: sz('prestatge', 1) });
    if (W.has('lectura')) add({ id: 'butaca', k: 'butaca', req: false, place: 'wall', pref: 0, kids: [{ k: 'llum', rel: 'side' }] });
    if (W.has('guarda') && C.extra) add({ id: 'comoda', k: 'comoda', req: false, place: 'wall', pref: 0 });
  } else if (type === 'sala') {
    const sk = W.has('convidats') ? 'sofaLlit' : 'sofa';
    if (!propi('sofa')) add({ id: 'sofa', k: sk, req: true, place: 'wall', pref: Math.max(0, Math.min(CAT[sk].s.length - 1, (area < 12 ? 0 : area < 20 ? 1 : 2) + C.size)), kids: [{ k: 'centre', rel: 'gap' }, { k: 'catifa', rel: 'rug' }], float: area >= 16 });
    if (W.has('tv') && !propi('tv')) add({ id: 'tv', k: 'tv', req: false, place: 'wall', pref: sz('tv', area < 14 ? 0 : 1), rel: 'face', faceOf: 'sofa' });
    if (W.has('menjar')) add({ id: 'taula', k: 'taulaPetita', req: false, place: 'free', pref: area < 18 ? 0 : 1, kids: [{ k: 'cadiraM', rel: 'chairs' }] });
    if (W.has('lectura') || C.extra) add({ id: 'butaca', k: 'butaca', req: W.has('lectura'), place: 'wall', pref: 0, kids: [{ k: 'llum', rel: 'side' }] });
    if (W.has('treball')) add({ id: 'esc', k: 'escriptori', req: false, place: 'wall', pref: 0, kids: [{ k: 'cadira', rel: 'chair' }] });
    if (W.has('guarda') || C.extra) add({ id: 'prest', k: 'prestatge', req: false, place: 'wall', pref: sz('prestatge', 1) });
    if (W.has('guarda')) add({ id: 'apar', k: 'aparador', req: false, place: 'wall', pref: sz('aparador', 1) });
  } else if (type === 'menjador') {
    if (!propi('taula')) add({ id: 'taula', k: 'taula', req: true, place: 'free', pref: Math.max(0, Math.min(2, (area < 11 ? 0 : area < 18 ? 1 : 2) + C.size)), kids: [{ k: 'cadiraM', rel: 'chairs' }, { k: 'catifa', rel: 'rug' }] });
    add({ id: 'apar', k: 'aparador', req: false, place: 'wall', pref: sz('aparador', 1) });
    if (W.has('tv')) add({ id: 'tv', k: 'tvPetit', req: false, place: 'wall', pref: 1 });
    if (W.has('guarda') || C.extra) add({ id: 'prest', k: 'prestatge', req: false, place: 'wall', pref: sz('prestatge', 1) });
    if (W.has('lectura')) add({ id: 'butaca', k: 'butaca', req: false, place: 'wall', pref: 0, kids: [{ k: 'llum', rel: 'side' }] });
    if (W.has('treball')) add({ id: 'esc', k: 'escriptori', req: false, place: 'wall', pref: 0, kids: [{ k: 'cadira', rel: 'chair' }] });
  } else if (type === 'despatx') {
    if (!propi('escriptori')) add({ id: 'esc', k: 'escriptori', req: true, place: 'wall', pref: sz('escriptori', 3), kids: [{ k: 'cadira', rel: 'chair' }] });
    add({ id: 'prest', k: 'prestatge', req: true, place: 'wall', pref: sz('prestatge', W.has('guarda') ? 2 : 1) });
    if (W.has('convidats')) add({ id: 'sofa', k: 'sofaLlit', req: false, place: 'wall', pref: 0, kids: [] });
    if (W.has('guarda') || C.extra) add({ id: 'comoda', k: 'comoda', req: false, place: 'wall', pref: sz('comoda', 1) });
    if (W.has('guarda') && C.extra) add({ id: 'prest2', k: 'prestatge', req: false, place: 'wall', pref: 1 });
    if (W.has('lectura')) add({ id: 'butaca', k: 'butaca', req: false, place: 'wall', pref: 0, kids: [{ k: 'llum', rel: 'side' }] });
  } else if (type === 'convidats') {
    add({ id: 'sofa', k: 'sofaLlit', req: true, place: 'wall', pref: Math.max(0, Math.min(1, (area < 9 ? 0 : 1) + C.size)), kids: [{ k: 'catifa', rel: 'rug' }] });
    add({ id: 'armari', k: 'armari', req: false, place: 'wall', pref: sz('armari', W.has('guarda') ? 1 : 0) });
    if (W.has('treball')) add({ id: 'esc', k: 'escriptori', req: false, place: 'wall', pref: sz('escriptori', 3), kids: [{ k: 'cadira', rel: 'chair' }] });
    if (W.has('guarda') || C.extra) add({ id: 'prest', k: 'prestatge', req: false, place: 'wall', pref: 1 });
    if (W.has('lectura')) add({ id: 'butaca', k: 'butaca', req: false, place: 'wall', pref: 0, kids: [{ k: 'llum', rel: 'side' }] });
  } else if (type === 'vestidor') {
    // mòduls seguits per les parets: tants com hi càpiguen (el primer és obligatori)
    const n = C.id === 'esp' ? 4 : C.id === 'eq' ? 6 : 9, more = W.has('guarda') ? 2 : 0;
    const seq = ['penjar', 'calaixos', 'penjar', 'penjar', 'calaixos', 'penjar', 'calaixos', 'penjar', 'penjar', 'calaixos', 'penjar'];
    for (let i = 0; i < n + more; i++) add({ id: 'mod' + i, k: seq[i % seq.length], req: i === 0, place: 'wall', pref: i % 3 === 2 ? 1 : 2, decor: i > 0 });
    add({ id: 'sabater', k: 'sabater', req: false, place: 'wall', pref: W.has('sabates') ? 2 : 1, decor: !W.has('sabates') });
    if (W.has('sabates')) add({ id: 'sabater2', k: 'sabater', req: false, place: 'wall', pref: 1, decor: true });
    if (W.has('mirall')) add({ id: 'mirall', k: 'mirall', req: false, place: 'wall', pref: 1 });
    if (C.extra && area >= 9) add({ id: 'illa', k: 'illa', req: false, place: 'free', pref: area >= 12 ? 1 : 0, decor: true });
    if (W.has('seure')) add({ id: 'puf', k: 'puf', req: false, place: 'free', pref: 0 });
    return out;
  } else if (type === 'magatzem') {
    if (W.has('escombres')) add({ id: 'escombres', k: 'escombres', req: true, place: 'wall', pref: 1 });
    if (W.has('congelador')) add({ id: 'congel', k: 'congelador', req: true, place: 'wall', pref: 0 });
    const n = (C.id === 'esp' ? 3 : C.id === 'eq' ? 5 : 8) + (W.has('guarda') ? 2 : 0);
    for (let i = 0; i < n; i++) add({ id: 'met' + i, k: 'metall', req: i === 0, place: 'wall', pref: C.id === 'apr' ? 2 : 1, decor: i > 0 });
    if (C.extra) for (let i = 0; i < 2; i++) add({ id: 'caixes' + i, k: 'caixesM', req: false, place: 'wall', pref: 0, decor: true });
    return out;
  } else if (type === 'bany' || type === 'lavabo') {
    const bany = type === 'bany';
    add({ id: 'vater', k: 'vater', req: true, place: 'wall', pref: Math.max(0, Math.min(2, (area < 3 ? 0 : 1) + C.size)) });
    const pp = bany ? (W.has('doble') ? 5 : area < 4 ? 2 : area < 6.5 ? 3 : 4) : (area < 2 ? 0 : 1);
    add({ id: 'pica', k: 'pica', req: true, place: 'wall', pref: Math.max(0, Math.min(5, pp + (W.has('doble') ? 0 : C.size))) });
    if (bany) {
      const vol = W.has('dutxa') || !W.has('banyera');
      if (W.has('banyera')) add({ id: 'banyera', k: 'banyera', req: true, place: 'wall', pref: Math.max(0, Math.min(3, (area < 5 ? 0 : area < 7 ? 1 : 2) + C.size)), corner: true });
      if (vol) add({ id: 'dutxa', k: 'dutxa', req: !W.has('banyera'), place: 'wall', pref: Math.max(0, Math.min(4, (area < 4 ? 0 : area < 6 ? 2 : 3) + C.size)), corner: true });
      if (W.has('bidet')) add({ id: 'bidet', k: 'bidet', req: false, place: 'wall', pref: 0 });
      if (W.has('rentadora')) add({ id: 'rentadora', k: 'rentadora', req: false, place: 'wall', pref: 0 });
    }
    if (W.has('guarda') || C.extra) add({ id: 'columna', k: 'columna', req: false, place: 'wall', pref: C.extra ? 1 : 0, decor: !W.has('guarda') });
    if (W.has('plantes') || (C.id !== 'esp' && area >= 5)) add({ id: 'planta0', k: 'planta', req: false, place: 'wall', pref: 0, decor: true });
    return out;
  } else if (type === 'cuina') {
    // pica, foc i nevera (el triangle de treball) i després la resta de la fila
    add({ id: 'pica', k: 'picaC', req: true, place: 'wall', pref: Math.max(0, Math.min(2, (area < 8 ? 1 : 2) + C.size)) });
    add({ id: 'foc', k: 'foc', req: true, place: 'wall', pref: Math.max(0, Math.min(2, (area < 9 ? 0 : 1) + C.size)) });
    add({ id: 'nevera', k: 'nevera', req: true, place: 'wall', pref: area >= 14 && C.extra ? 2 : area >= 10 && C.size >= 0 ? 1 : 0 });
    if (W.has('rentaplats')) add({ id: 'rentaplats', k: 'rentaplats', req: false, place: 'wall', pref: area < 6 ? 0 : 1 });
    if (W.has('forn')) add({ id: 'forn', k: 'forn', req: false, place: 'wall', pref: 0 });
    if (W.has('rentadora')) add({ id: 'rentadora', k: 'rentadora', req: false, place: 'wall', pref: 0 });
    if (W.has('guarda') || C.extra) add({ id: 'rebost', k: 'rebost', req: false, place: 'wall', pref: 1, decor: !W.has('guarda') });
    const nb = (C.id === 'esp' ? 2 : C.id === 'eq' ? 4 : 7) + (W.has('guarda') ? 2 : 0);
    for (let i = 0; i < nb; i++) add({ id: 'baix' + i, k: 'baix', req: false, place: 'wall', pref: i % 3 === 1 ? 2 : 1, decor: true });
    if (W.has('illaC')) add({ id: 'illa', k: 'illaC', req: false, place: 'free', pref: Math.max(0, Math.min(2, (area < 14 ? 0 : 1) + C.size)) });
    if (W.has('menjar')) add({ id: 'taula', k: 'taulaPetita', req: false, place: 'free', pref: 0, kids: [{ k: 'cadiraM', rel: 'chairs' }] });
    if (W.has('plantes')) add({ id: 'planta0', k: 'planta', req: false, place: 'wall', pref: 0, decor: true });
    return out;
  }
  if (W.has('esport')) add({ id: 'esport', k: 'esport', req: false, place: 'free', pref: 0 });
  // plantes: una sempre que hi càpiga (llevat de l'espaiosa si no les vol), dues més si les vol
  const np = (W.has('plantes') ? 2 : 0) + (C.id === 'esp' && !W.has('plantes') ? 0 : 1);
  for (let i = 0; i < np; i++) add({ id: 'planta' + i, k: 'planta', req: false, place: 'wall', pref: 0, decor: true });
  if (C.extra && type !== 'infantil' && !out.some(s => s.k === 'llum')) add({ id: 'llum', k: 'llum', req: false, place: 'wall', pref: 0, decor: true });
  return out;
}

/* ---------------- estat i comprovacions ---------------- */
function newState(R) { return { R, items: [], zones: [], miss: [], notes: [], score: 0 }; }

// el rectangle r (sòlid o de terra) hi cap? own = ids que no compten (el pare)
function fits(st, r, own, cand) {
  const R = st.R;
  if (!inside(R, r)) return false;
  for (const o of R.solidObs) if (ov(r, o)) return false;
  for (const z of R.doorZ) if (ov(r, z)) return false;
  for (const it of st.items) if (!it.rug && !own.includes(it.uid) && ov(r, it.r)) return false;
  const cui = cand && CUI.includes(cand.k);
  for (const z of st.zones) if (!own.includes(z.owner) && z.need && ov(r, z.r)) {
    if (cui && z.cui && z.f % 2 !== cand.f % 2) continue;   // cantonada de la cuina (L o U)
    return false;
  }
  return true;
}
// una zona d'ús és lliure? (pot tocar la zona de la porta: és pas)
function zoneFree(st, r, own) {
  const R = st.R;
  if (!inside(R, r)) return false;
  for (const o of R.solidObs) if (ov(r, o)) return false;
  for (const it of st.items) if (!it.rug && !it.floor && !own.includes(it.uid) && ov(r, it.r)) return false;
  return true;
}
// mode accessible: davant de cada moble hi ha de caber una cadira de rodes (90 cm)
function zAcc(R, z) { return R.access && z.f ? Object.assign({}, z, { f: Math.max(z.f, 90) }) : z; }
function zonesOf(it, z) {
  const out = [];
  if (z.f) out.push({ side: 'f', r: lrect(it, 0, it.D, it.W, it.D + z.f) });
  if (z.b) out.push({ side: 'b', r: lrect(it, 0, -z.b, it.W, 0) });
  if (z.l) out.push({ side: 'l', r: lrect(it, -z.l, 0, 0, it.D) });
  if (z.r) out.push({ side: 'r', r: lrect(it, it.W, 0, it.W + z.r, it.D) });
  return out;
}
function finestresDavant(R, r) { return R.winZ.filter(z => ov(r, z)); }

/* ---------------- puntuació de cada moble ---------------- */
// torna {s, why: [claus], warn: [claus]} o null si no és vàlid
function judge(st, slot, it, zs) {
  const R = st.R, k = slot.k, c = CAT[k], H = it.H;
  let s = 0; const why = [], warn = [];
  // finestres
  const fw = finestresDavant(R, it.r);
  for (const z of fw) {
    if (c.floor || c.rug) continue;
    const sill = z.win.sill == null ? 90 : z.win.sill;
    if (c.humit) { s -= 6; warn.push('w_dutxa_fin'); continue; }
    if (c.taulell && sill >= 85) { if (k === 'foc') { s -= 25; warn.push('w_foc_fin'); } continue; }   // dutxa sota la finestra: es fa, però cal vidre i ventilació
    if (H >= 110) return null;                         // armari o prestatgeria davant d'una finestra: no
    if (k === 'llit2' || k === 'llit1' || k === 'llitInf') { s -= 22; warn.push('w_llit_fin'); }
    else if (H > sill - 5) { s -= 8; warn.push('w_tapa_fin'); }
  }
  // costats oberts: res d'alt (taparia el pas i la vista); la resta, una mica pitjor que a una paret
  for (const z of R.openZ) if (ov(it.r, z) && !c.floor && !c.rug) {
    if (H >= 110) return null;
    s -= 3;
  }
  // radiadors
  for (const z of R.radZ) if (ov(it.r, z) && !c.floor) {
    const big = ['llit2', 'llit1', 'llitInf', 'armari', 'sofa', 'sofaLlit', 'comoda', 'prestatge', 'aparador', 'tv'].includes(k);
    s -= big ? 14 : 4; if (big) warn.push('w_rad');
  }
  // zones d'ús obligatòries (davant): han de ser lliures
  const own = [it.uid];
  let freeSides = 0, sides = 0;
  for (const z of zs) {
    const ok = zoneFree(st, z.r, own);
    if (z.side === 'l' || z.side === 'r') { sides++; if (ok) freeSides++; else if (c.zs) return null; continue; }
    if (!ok) {
      if (k === 'taula' || k === 'taulaPetita') { s -= 18; continue; }   // un costat de la taula contra la paret: es pot, però no és ideal
      return null;
    }
  }
  const [cx, cy] = center(it.r);
  const doorC = R.doors.map(d => center(wallBand(R, d.wall, d.pos, d.pos + d.width, 1)));
  const nearDoor = doorC.length ? Math.min(...doorC.map(p => dist(p, [cx, cy]))) : 999;

  if (R.access && (k === 'llit2' || k === 'llit1' || k === 'vater')) {
    const sd = k === 'vater' ? 80 : 90;
    if (!zoneFree(st, lrect(it, -sd, 0, 0, it.D), own) && !zoneFree(st, lrect(it, it.W, 0, it.W + sd, it.D), own)) return null;
    why.push(k === 'vater' ? 'r_acc_vater' : 'r_acc_llit');
  }
  if (k === 'llit2' || k === 'llit1' || k === 'llitInf') {
    const dbl = k === 'llit2';
    if (dbl) { s -= (sides - freeSides) * 24; if (freeSides === 2) { s += 6; why.push('r_llit_dos'); } }
    else {
      if (freeSides === 0) return null;
      if (freeSides === 1 && slot.corner) { s += 5; why.push('r_llit_raco'); }
    }
    const span = spanOn(it.f, it.r);
    const winBehind = R.wins.some(v => v.wall === it.f && spanOv([v.pos, v.pos + v.width], span) > 10);
    if (!winBehind) { s += 8; why.push('r_llit_capcal'); }
    const doorSide = R.doors.some(d => d.wall === it.f && Math.abs((d.pos + d.width / 2) - (span[0] + span[1]) / 2) < (span[1] - span[0]) / 2 + 60);
    if (doorSide) s -= 6;
    const opp = (it.f + 2) % 4;
    const doorFoot = R.doors.some(d => d.wall === opp && spanOv([d.pos, d.pos + d.width], span) > 20);
    if (doorFoot) s -= 4; else if (R.doors.length) { s += 2; }
    if (dbl) { const mid = wlen(R, it.f) / 2, bc = (span[0] + span[1]) / 2; if (Math.abs(mid - bc) < 25) { s += 4; why.push('r_llit_centre'); } }
  } else if (k === 'armari') {
    if (nearDoor < 170) { s += 6; why.push('r_armari_porta'); }
    if (!R.wins.some(v => v.wall === it.f)) s += 2;
    if (it.alt) { s -= 3; why.push('r_armari_corr'); }
  } else if (k === 'escriptori') {
    const sp = spanOn(it.f, it.r), dc = [cx, cy];
    let light = 0;
    for (const v of R.wins) {
      const wc = center(wallBand(R, v.wall, v.pos, v.pos + v.width, 1));
      if (v.wall === it.f && spanOv([v.pos, v.pos + v.width], sp) > 20) light = Math.max(light, 1);
      else if (v.wall !== it.f && v.wall !== (it.f + 2) % 4 && dist(wc, dc) < 230) light = 2;
      else if (v.wall === (it.f + 2) % 4 && light === 0) light = -1;
    }
    if (light === 2) { s += 12; why.push('r_esc_lateral'); }
    else if (light === 1) { s += 8; why.push('r_esc_davant'); }
    else if (light === -1) { s -= 6; warn.push('w_esc_esquena'); }
    const opp = (it.f + 2) % 4;
    if (R.doors.some(d => d.wall === opp)) s -= 2;
  } else if (k === 'sofa' || k === 'sofaLlit') {
    if (it.g > 0) { s -= 3; why.push('r_sofa_flota'); }
  } else if (k === 'tv' || k === 'tvPetit') {
    const ref = st.items.find(x => x.slot === slot.faceOf) || st.items.find(x => ['sofa', 'sofaLlit', 'llit2', 'llit1'].includes(x.k) && !x.parent);
    if (ref) {
      if (it.f !== (ref.f + 2) % 4) return null;           // ha de mirar el sofà (o el llit)
      const dd = it.f % 2 === 0 ? Math.abs(cy - center(ref.r)[1]) - (it.D + ref.D) / 2 : Math.abs(cx - center(ref.r)[0]) - (it.D + ref.D) / 2;
      const off = it.f % 2 === 0 ? Math.abs(cx - center(ref.r)[0]) : Math.abs(cy - center(ref.r)[1]);
      if (dd < 120) return null;
      s += 10 - Math.max(0, Math.abs(dd - 250) - 70) / 8 - off / 8;
      it.tvDist = Math.round(dd);
      // un pilar o una xemeneia entre el sofà i la pantalla: no
      const vr = viewRect(ref, it);
      if (vr && R.solidObs.some(o => ov(o, vr))) { s -= 35; warn.push('w_pilar_tv'); }
      if (off < 30) why.push('r_tv_mira');
    }
    const sp = spanOn(it.f, it.r);
    if (R.wins.some(v => v.wall === it.f && spanOv([v.pos, v.pos + v.width], [sp[0] - 30, sp[1] + 30]) > 0)) { s -= 12; warn.push('w_tv_fin'); }
  } else if (k === 'taula' || k === 'taulaPetita') {
    const d = dist([cx, cy], [R.w / 2, R.l / 2]);
    s -= d / 40;
    const nearWin = R.wins.some(v => dist(center(wallBand(R, v.wall, v.pos, v.pos + v.width, 1)), [cx, cy]) < 220);
    if (nearWin) { s += 4; why.push('r_taula_llum'); }
  } else if (k === 'butaca') {
    const nearWin = R.wins.some(v => dist(center(wallBand(R, v.wall, v.pos, v.pos + v.width, 1)), [cx, cy]) < 170);
    if (nearWin) { s += 8; why.push('r_butaca_llum'); }
    if (cornerDist(R, it.r) < 30) s += 3;
  } else if (k === 'planta') {
    if (cornerDist(R, it.r) < 15) s += 4;
    const nearWin = R.wins.some(v => dist(center(wallBand(R, v.wall, v.pos, v.pos + v.width, 1)), [cx, cy]) < 140);
    if (nearWin) { s += 7; why.push('r_planta_llum'); }
    // no dues plantes juntes
    if (st.items.some(x => x.k === 'planta' && dist(center(x.r), [cx, cy]) < 110)) return null;
    if (st.items.some(x => x.k === 'planta' && dist(center(x.r), [cx, cy]) < 200)) s -= 8;
  } else if (k === 'llum') {
    const sofa = st.items.find(x => x.k === 'sofa' || x.k === 'sofaLlit' || x.k === 'butaca');
    if (sofa) s += 8 - dist(center(sofa.r), [cx, cy]) / 30;
  } else if (k === 'joc' || k === 'esport') {
    s += 4 - dist([cx, cy], [R.w / 2, R.l / 2]) / 60;
    if (k === 'joc') why.push('r_joc');
  } else if (MODS.includes(k)) {
    // els mòduls del vestidor i les prestatgeries del magatzem, seguits i a la mateixa paret
    const tocs = st.items.filter(x => MODS.includes(x.k) && x.f === it.f && touch(x.r, it.r)).length;
    s += tocs ? 12 : cornerDist(R, it.r) < 5 ? 6 : 0;   // seguits, o començant per una cantonada
    if (k === 'calaixos' && st.items.some(x => x.k === 'calaixos' && touch(x.r, it.r))) s -= 4;   // millor alternats
    if (nearDoor < 120) s -= 4;
  } else if (k === 'mirall') {
    if (nearDoor < 160) s += 3;
    if (R.wins.some(v => dist(center(wallBand(R, v.wall, v.pos, v.pos + v.width, 1)), [cx, cy]) < 250)) { s += 4; why.push('r_mirall_llum'); }
  } else if (k === 'illa' || k === 'puf') {
    s += 3 - dist([cx, cy], [R.w / 2, R.l / 2]) / 50;
  } else if (k === 'vater' || k === 'bidet') {
    // el vàter, que no es vegi just en obrir la porta
    const opp = (it.f + 2) % 4, sp = spanOn(it.f, it.r);
    if (R.doors.some(d => d.wall === opp && spanOv([d.pos - 20, d.pos + d.width + 20], sp) > 0)) s -= 6;
    else if (k === 'vater') why.push('r_vater_porta');
    // el bidet, al costat del vàter
    if (k === 'bidet') { const v = st.items.find(x => x.k === 'vater'); if (v) { const dd = dist(center(v.r), [cx, cy]); s += v.f === it.f && dd < 110 ? 10 : -dd / 40; if (v.f === it.f && dd < 110) why.push('r_bidet'); } }
  } else if (k === 'dutxa' || k === 'banyera') {
    if (cornerDist(R, it.r) < 5) { s += 10; why.push(k === 'dutxa' ? 'r_dutxa_raco' : 'r_banyera_raco'); }
    if (k === 'banyera' && it.W >= wlen(R, it.f) - 12) { s += 8; why.push('r_banyera_paret'); }
    s += Math.min(8, nearDoor / 40);                     // millor lluny de la porta
  } else if (k === 'pica') {
    if (nearDoor < 200) s += 3;
    const sp = spanOn(it.f, it.r);
    if (R.wins.some(v => v.wall === it.f && spanOv([v.pos, v.pos + v.width], sp) > 20)) { s -= 4; warn.push('w_pica_fin'); }   // el mirall no hi cap
    else why.push('r_pica_mirall');
  } else if (k === 'columna') {
    const pc = st.items.find(x => x.k === 'pica');
    if (pc) s += 5 - dist(center(pc.r), [cx, cy]) / 40;
  } else if (CUI.includes(k) || k === 'illaC') {
    const cuis = st.items.filter(x => CUI.includes(x.k) && !x.parent);
    const pica = cuis.find(x => x.k === 'picaC'), foc = cuis.find(x => x.k === 'foc'), nev = cuis.find(x => x.k === 'nevera');
    const sameRun = cuis.filter(x => x.f === it.f && touch(x.r, it.r)).length, corner = cuis.some(x => x.f !== it.f && touch(x.r, it.r));
    if (k !== 'illaC') {
      s += sameRun ? 10 : corner ? 7 : cuis.length ? -8 : 0;   // tot en una fila seguida (lineal, L o U)
      if (it.alt) { s -= 4; warn.push('w_cuina_estreta'); }
    }
    if (k === 'picaC') {
      const sp = spanOn(it.f, it.r);
      if (R.wins.some(v => v.wall === it.f && (v.sill || 0) > 15 && spanOv([v.pos, v.pos + v.width], sp) > it.W * 0.5)) { s += 12; why.push('r_pica_fin'); }
    } else if (k === 'foc') {
      if (pica) {
        const g = gapR(pica.r, it.r);
        if (g < 40) { s -= 12; warn.push('w_foc_pica'); } else if (g <= 220) { s += 8; why.push('r_foc_pica'); } else s -= (g - 220) / 25;
      }
      if (cornerDist(R, it.r) < 25) { s -= 10; warn.push('w_foc_raco'); }
      if (nearDoor < 110) s -= 8;
      if (R.wins.some(v => v.wall === it.f)) { s += 3; why.push('r_foc_fum'); }
    } else if (k === 'nevera') {
      if (foc && gapR(foc.r, it.r) < 30) { s -= 32; warn.push('w_foc_nevera'); }
      if (pica && foc) {
        // triangle de treball: la suma dels tres costats entre 3,6 i 7,9 m, i cap costat de menys d'1,2 m
        const P = x => L2W(x, x.W / 2, x.D);
        const a = dist(P(pica), P(foc)), b = dist(P(foc), P(it)), cc = dist(P(it), P(pica)), sum = a + b + cc;
        if (sum >= 360 && sum <= 790) { s += 14; why.push('r_triangle'); it.tri = Math.round(sum); }
        else { s -= Math.min(16, (sum < 360 ? 360 - sum : sum - 790) / 15); if (sum > 790) warn.push('w_triangle'); }
        for (const l of [a, b, cc]) if (l < 110) s -= 4;
      }
      if (cornerDist(R, it.r) < 5 || nearDoor < 160) { s += 6; why.push('r_nevera_extrem'); }
      // millor a l'extrem de la fila: no entre dos mòduls baixos
      if (cuis.filter(x => x.f === it.f && touch(x.r, it.r)).length >= 2) s -= 6;
    } else if (k === 'rentaplats') {
      if (pica && touch(pica.r, it.r)) { s += 10; why.push('r_rentaplats'); } else s -= 6;
    } else if (k === 'forn' || k === 'rebost') {
      if (nev && touch(nev.r, it.r)) s += 6;               // les columnes, juntes
      if (cornerDist(R, it.r) < 5) s += 3;
    } else if (k === 'illaC') {
      s += 6 - dist([cx, cy], [R.w / 2, R.l / 2]) / 60;
      why.push('r_illa');
    }
  } else if (k === 'aparador' || k === 'comoda' || k === 'prestatge') {
    const tb = st.items.find(x => x.k === 'taula');
    if (k === 'aparador' && tb) s += 6 - dist(center(tb.r), [cx, cy]) / 50;
    if (cornerDist(R, it.r) < 10) s += 1;
  }
  // peces amb aigua: a prop del desguàs (si n'hi ha de marcat) i agrupades a les mateixes parets
  if (c.moll) {
    const back = L2W(it, it.W / 2, 0);
    if (R.water.length) {
      const dw = Math.min(...R.water.map(p => dist(p, back)));
      if (c.moll === 'vater') {
        if (dw < 110) { s += 14; why.push('r_vater_baixant'); }
        else { s -= Math.min(20, (dw - 110) / 15); if (dw > 250) warn.push('w_vater_lluny'); }
      } else s += Math.max(-6, 6 - dw / 60);
    }
    const molls = st.items.filter(x => CAT[x.k].moll && !x.parent);
    if (molls.some(x => x.f === it.f)) s += 4; else if (molls.length) s -= 2;
  }
  // res entre el sofà (o el llit) i la TV
  const vz = viewZone(st);
  if (vz && ov(it.r, vz) && !c.rug) { s -= c.floor ? 6 : 28; warn.push('w_tapa_tv'); }
  // a tots: millor no gaire a prop de la porta (excepte l'armari i decoració)
  if (nearDoor < 90 && !['armari', 'planta', 'llum'].includes(k) && !c.floor) s -= 3;
  return { s, why, warn };
}
const MODS = ['penjar', 'calaixos', 'sabater', 'metall', 'escombres', 'caixesM'];
// distància entre dos rectangles (0 si es toquen)
function gapR(a, b) {
  const dx = Math.max(0, a.x - (b.x + b.w), b.x - (a.x + a.w)), dy = Math.max(0, a.y - (b.y + b.h), b.y - (a.y + a.h));
  return Math.hypot(dx, dy);
}
function touch(a, b) { return a.x <= b.x + b.w + 2 && b.x <= a.x + a.w + 2 && a.y <= b.y + b.h + 2 && b.y <= a.y + a.h + 2; }
function cornerDist(R, r) {
  const cs = [[0, 0], [R.w, 0], [0, R.l], [R.w, R.l]];
  const ps = [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]];
  let m = 1e9; for (const c of cs) for (const p of ps) m = Math.min(m, dist(c, p)); return m;
}

// franja entre el seient i la pantalla (on no hi ha d'haver res)
function viewZone(st) {
  const tv = st.items.find(x => (x.k === 'tv' || x.k === 'tvPetit') && !x.parent);
  if (!tv) return null;
  const so = st.items.find(x => ['sofa', 'sofaLlit', 'llit2', 'llit1', 'llitInf'].includes(x.k) && !x.parent && x.f === (tv.f + 2) % 4);
  if (!so) return null;
  return viewRect(so, tv);
}
function viewRect(so, tv) {
  const a = so.r, b = tv.r;
  if (so.f % 2 === 0) {
    const x1 = Math.max(a.x, b.x - 20), x2 = Math.min(a.x + a.w, b.x + b.w + 20);
    const y1 = a.y < b.y ? a.y + a.h : b.y + b.h, y2 = a.y < b.y ? b.y : a.y;
    return x2 - x1 > 20 && y2 - y1 > 20 ? { x: x1, y: y1, w: x2 - x1, h: y2 - y1 } : null;
  }
  const y1 = Math.max(a.y, b.y - 20), y2 = Math.min(a.y + a.h, b.y + b.h + 20);
  const x1 = a.x < b.x ? a.x + a.w : b.x + b.w, x2 = a.x < b.x ? b.x : a.x;
  return x2 - x1 > 20 && y2 - y1 > 20 ? { x: x1, y: y1, w: x2 - x1, h: y2 - y1 } : null;
}

/* ---------------- fills (tauletes, cadires, catifa...) ---------------- */
function placeKids(st, slot, it, uidGen, rand) {
  const placed = [];
  for (const kd of slot.kids || []) {
    const c = CAT[kd.k];
    if (kd.rel === 'chairs') { placed.push(...chairsFor(st, it, uidGen)); continue; }
    if (kd.rel === 'rug' && st.R.access) continue;
    if (kd.rel === 'rug') { const r = rugFor(st, it); if (r) placed.push(push(st, Object.assign(r, { uid: uidGen(), k: 'catifa', H: 1, parent: it.uid, rug: true, slot: slot.id }))); continue; }
    let si = 0;
    const S = sizesFor(st.R.real, kd.k);
    const sizes = kd.k === 'tauleta' || kd.k === 'centre' ? S.map((_, i) => i).reverse() : [0];
    let done = false;
    for (si of sizes) {
      if (!S[si]) continue;
      const [cw, cd] = S[si];
      if (kd.rel === 'gap' && cw > it.W * 0.7 && si > 0) continue;   // la tauleta de centre, més estreta que el sofà
      let tries = [];
      if (kd.rel === 'left') tries = [lrect2(it, -cw - 2, 0, cw, cd, it.f)];
      else if (kd.rel === 'right') tries = [lrect2(it, it.W + 2, 0, cw, cd, it.f)];
      else if (kd.rel === 'side') tries = rand() < 0.5 ? [lrect2(it, it.W + 2, 0, cw, cd, it.f), lrect2(it, -cw - 2, 0, cw, cd, it.f)] : [lrect2(it, -cw - 2, 0, cw, cd, it.f), lrect2(it, it.W + 2, 0, cw, cd, it.f)];
      else if (kd.rel === 'chair') tries = [lrect2(it, (it.W - cw) / 2, it.D - 22, cw, cd, (it.f + 2) % 4)];
      else if (kd.rel === 'gap') tries = [lrect2(it, (it.W - cw) / 2, it.D + (st.R.access ? 95 : 40), cw, cd, it.f)]; else if (kd.rel === 'foot') tries = [lrect2(it, (it.W - cw) / 2, it.D + 2, cw, cd, it.f)];
      const tall = (S[si][3] || c.H) >= 110;
      for (const t of tries) {
        // un fill alt (llum de peu) tampoc no pot anar davant d'una finestra ni al costat obert
        if (tall && (st.R.winZ.some(z => ov(t.r, z)) || st.R.openZ.some(z => ov(t.r, z)))) continue;
        if (fits(st, t.r, [it.uid])) {
          placed.push(push(st, Object.assign(t, { uid: uidGen(), k: kd.k, H: S[si][3] || c.H, si, parent: it.uid, slot: slot.id })));
          done = true; break;
        }
      }
      if (done) break;
    }
  }
  return placed;
}
// fill situat en coordenades locals del pare (u, v) amb mides cw×cd i esquena a f
function lrect2(it, u, v, cw, cd, f) {
  const r = lrect(it, u, v, u + cw, v + cd);
  return { x: r.x, y: r.y, W: cw, D: cd, f, r };
}
function rugFor(st, it) {
  const R = st.R; let r;
  if (it.k === 'llit2' || it.k === 'llit1' || it.k === 'llitInf') r = lrect(it, -45, it.D * 0.4, it.W + 45, it.D + 45);
  else if (it.k === 'sofa' || it.k === 'sofaLlit') r = lrect(it, -15, it.D - 25, it.W + 15, it.D + 150);
  else r = { x: it.r.x - 60, y: it.r.y - 60, w: it.r.w + 120, h: it.r.h + 120 };
  // retallar a l'habitació amb 10 cm de marge
  const x1 = Math.max(10, r.x), y1 = Math.max(10, r.y), x2 = Math.min(R.w - 10, r.x + r.w), y2 = Math.min(R.l - 10, r.y + r.h);
  if (x2 - x1 < 80 || y2 - y1 < 60) return null;
  const rr = { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  return { x: rr.x, y: rr.y, W: rr.w, D: rr.h, f: 0, r: rr };
}
function chairsFor(st, it, uidGen) {
  const out = [], c = CAT.cadiraM, [cw, cd] = c.s[0];
  // costats llargs (local v<0: darrere; v>D: davant) i caps
  const n = Math.max(1, Math.floor(it.W / 58));
  const step = it.W / n;
  for (let i = 0; i < n; i++) {
    const u = step * i + (step - cw) / 2;
    for (const [v, f] of [[it.D - 15, it.f], [-cd + 15, (it.f + 2) % 4]]) {
      const t = lrect2(it, u, v, cw, cd, f);
      // la cadira del davant mira cap a la taula: esquena cap enfora
      t.f = v > 0 ? (it.f + 2) % 4 : it.f;
      if (fits(st, t.r, [it.uid])) out.push(push(st, Object.assign(t, { uid: uidGen(), k: 'cadiraM', H: c.H, parent: it.uid, slot: it.slot })));
    }
  }
  if (it.D >= 85) for (const [u, f] of [[-cd + 15, 1], [it.W - 15, 3]]) {
    const r = lrect(it, u, (it.D - cw) / 2, u + cd, (it.D - cw) / 2 + cw);
    const t = { x: r.x, y: r.y, W: cw, D: cd, f: ((it.f + f) % 4), r };
    if (fits(st, t.r, [it.uid])) out.push(push(st, Object.assign(t, { uid: uidGen(), k: 'cadiraM', H: c.H, parent: it.uid, slot: it.slot })));
  }
  return out;
}
function push(st, it) {
  if (!it.r) it.r = rectWH(it.x, it.y, it.W, it.D, it.f);
  it.rug = !!CAT[it.k].rug || it.rug; it.floor = !!CAT[it.k].floor;
  st.items.push(it);
  return it;
}

/* ---------------- candidats d'un slot ---------------- */
function candidates(st, slot, C, any) {
  const R = st.R, c = CAT[slot.k], out = [];
  const sizes = slot.fixed ? [[slot.fixed.W, slot.fixed.D, '']] : sizesFor(R.real, slot.k);
  // la mida preferida (índex al catàleg genèric) passada a la llista de models
  const pref = slot.fixed ? 0 : sizes === c.s ? (slot.pref || 0) : Math.round((slot.pref || 0) / Math.max(1, c.s.length - 1) * (sizes.length - 1));
  for (let si = 0; si < sizes.length; si++) {
    const [W, D] = sizes[si];
    // preferència de mida: la proposta escollida; sortir-ne costa
    const sizeCost = slot.fixed ? 0 : Math.abs(si - pref) * 5 + (si > pref ? 3 : 0);
    if (!slot.fixed && Math.abs(si - pref) > 2) continue;
    const zSets = [c.z].concat(c.zAlt ? [c.zAlt] : []).map(z => zAcc(R, z));
    const H = slot.fixed ? slot.fixed.H : sizes[si][3] || (slot.k === 'armari' && R.h < 235 ? 200 : c.H);
    if (slot.place === 'wall') {
      const gaps = slot.float ? [0, 90] : [0];
      for (let k = 0; k < 4; k++) {
        const len = wlen(R, k);
        if (W > len) continue;
        const step = len - W > 200 ? 10 : 5;
        const poss = [];
        for (let s = 0; s <= len - W + 0.01; s += step) poss.push(s);
        if (poss[poss.length - 1] < len - W - 0.5) poss.push(len - W);
        if (len - W > 0) poss.push((len - W) / 2);
        for (const g of gaps) for (const s of poss) {
          const it = onWall(R, k, s, W, D, g);
          it.r = rectWH(it.x, it.y, W, D, it.f);
          if (!fits(st, it.r, [], { k: slot.k, f: it.f })) continue;
          if (g > 0) {  // sofà enmig: darrere hi ha d'haver pas
            const back = lrect(it, 0, -g, W, 0);
            if (!zoneFree(st, back, [])) continue;
          }
          for (let zi = 0; zi < zSets.length; zi++) {
            const cand = Object.assign({}, it, { W, D, H, si, g, alt: zi > 0, k: slot.k });
            cand.uid = -1;
            const zs = zonesOf(cand, zSets[zi]);
            const j = judge(st, slot, cand, zs);
            if (!j) continue;
            out.push({ it: cand, zs, j, s: j.s - sizeCost - (zi > 0 ? 2 : 0) });
            if (any) return out;
            break;   // si les portes batents hi caben, no cal provar les corredisses
          }
        }
      }
    } else { // lliure (taula, zona de joc)
      for (const f of [0, 1]) {
        const rw = f === 0 ? W : D, rh = f === 0 ? D : W;
        const stp = R.w * R.l > 120000 ? 20 : R.w * R.l > 90000 ? 15 : 10;
        for (let x = 0; x <= R.w - rw + 0.01; x += stp) for (let y = 0; y <= R.l - rh + 0.01; y += stp) {
          const it = { x, y, W, D, f, r: { x, y, w: rw, h: rh } };
          if (!fits(st, it.r, [])) continue;
          const cand = Object.assign(it, { H, si, g: 0, k: slot.k, uid: -1 });
          const zs = zonesOf(cand, zAcc(R, c.z));
          const j = judge(st, slot, cand, zs);
          if (!j) continue;
          out.push({ it: cand, zs, j, s: j.s - sizeCost });
          if (any) return out;
        }
      }
    }
  }
  return out;
}

/* ---------------- circulació (pas de 60 cm des de la porta) ---------------- */
const G = 5;
function circulation(st) {
  const R = st.R, nx = Math.ceil(R.w / G) + 2, ny = Math.ceil(R.l / G) + 2;
  const blk = new Uint8Array(nx * ny);
  const idx = (i, j) => j * nx + i;
  // marc: paret (bloquejat) menys les portes
  for (let i = 0; i < nx; i++) { blk[idx(i, 0)] = 1; blk[idx(i, ny - 1)] = 1; }
  for (let j = 0; j < ny; j++) { blk[idx(0, j)] = 1; blk[idx(nx - 1, j)] = 1; }
  const seeds = [];
  const entr = R.doors.concat(R.opens), doorsAll = entr.concat(R.wins.filter(v => (v.sill || 0) <= 15));
  doorsAll.forEach((d, di) => {
    for (let p = d.pos + 5; p < d.pos + d.width - 4; p += G) {
      let i, j;
      if (d.wall === 0) { i = Math.floor(p / G) + 1; j = 0; } else if (d.wall === 2) { i = Math.floor(p / G) + 1; j = ny - 1; }
      else if (d.wall === 1) { i = nx - 1; j = Math.floor(p / G) + 1; } else { i = 0; j = Math.floor(p / G) + 1; }
      if (i >= 0 && i < nx && j >= 0 && j < ny) { blk[idx(i, j)] = 0; if (di < entr.length) seeds.push(idx(i, j)); }
    }
  });
  const solids = st.items.filter(it => !it.rug && !it.floor).map(it => it.r).concat(R.solidObs);
  for (const r of solids) {
    const i1 = Math.max(1, Math.floor(r.x / G) + 1), i2 = Math.min(nx - 2, Math.ceil((r.x + r.w) / G));
    const j1 = Math.max(1, Math.floor(r.y / G) + 1), j2 = Math.min(ny - 2, Math.ceil((r.y + r.h) / G));
    for (let j = j1; j <= j2; j++) for (let i = i1; i <= i2; i++) blk[idx(i, j)] = 1;
  }
  // transformada de distància (chamfer 3-4) en unitats de cel·la ×3
  const INF = 1e6, d = new Float32Array(nx * ny);
  for (let q = 0; q < d.length; q++) d[q] = blk[q] ? 0 : INF;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const q = idx(i, j); if (!d[q]) continue;
    let m = d[q];
    if (i > 0) m = Math.min(m, d[q - 1] + 3);
    if (j > 0) { m = Math.min(m, d[q - nx] + 3); if (i > 0) m = Math.min(m, d[q - nx - 1] + 4); if (i < nx - 1) m = Math.min(m, d[q - nx + 1] + 4); }
    d[q] = m;
  }
  for (let j = ny - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) {
    const q = idx(i, j); if (!d[q]) continue;
    let m = d[q];
    if (i < nx - 1) m = Math.min(m, d[q + 1] + 3);
    if (j < ny - 1) { m = Math.min(m, d[q + nx] + 3); if (i < nx - 1) m = Math.min(m, d[q + nx + 1] + 4); if (i > 0) m = Math.min(m, d[q + nx - 1] + 4); }
    d[q] = m;
  }
  // distància en cm des del centre de la cel·la fins a l'obstacle més proper ≈ (d/3)*G - G/2
  const cm = q => (d[q] / 3) * G - G / 2;
  function reach(minHalf) {
    const seen = new Uint8Array(nx * ny), qu = [], near = new Uint8Array(nx * ny), rr = Math.ceil(minHalf / G) + 1;
    for (const s0 of seeds) {
      const si = s0 % nx, sj = (s0 - si) / nx;
      for (let b = Math.max(0, sj - rr); b <= Math.min(ny - 1, sj + rr); b++) for (let a = Math.max(0, si - rr); a <= Math.min(nx - 1, si + rr); a++)
        if (Math.abs(si - a) + Math.abs(sj - b) <= rr) near[idx(a, b)] = 1;
    }
    for (const s0 of seeds) { seen[s0] = 1; qu.push(s0); }
    // les cel·les de la porta poden ser estretes; a partir d'aquí cal minHalf
    for (let h = 0; h < qu.length; h++) {
      const q = qu[h], i = q % nx, j = (q - i) / nx;
      const nb = [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]];
      for (const [a, b] of nb) {
        if (a < 0 || b < 0 || a >= nx || b >= ny) continue;
        const r = idx(a, b);
        if (seen[r] || blk[r]) continue;
        if (cm(r) < minHalf && !near[r]) continue;
        seen[r] = 1; qu.push(r);
      }
    }
    return seen;
  }
  const cellIn = (r, seen) => {
    const i1 = Math.floor(r.x / G) + 1, i2 = Math.ceil((r.x + r.w) / G), j1 = Math.floor(r.y / G) + 1, j2 = Math.ceil((r.y + r.h) / G);
    for (let j = Math.max(0, j1); j <= Math.min(ny - 1, j2); j++) for (let i = Math.max(0, i1); i <= Math.min(nx - 1, i2); i++) if (seen[idx(i, j)]) return true;
    return false;
  };
  const wide = R.access ? reach(44) : reach(29), narrow = R.access ? reach(39) : reach(22);
  // cercle de gir de 150 cm en algun lloc on s'arriba
  let gir = false;
  if (R.access) for (let q = 0; q < wide.length && !gir; q++) if (wide[q] && cm(q) >= 74) gir = true;
  const bad = [], tight = [];
  // cada moble principal ha de tenir accés a la seva zona d'ús (o a un costat del llit)
  for (const z of st.useZones || []) {
    if (cellIn(z.r, wide)) continue;
    if (cellIn(z.r, narrow)) tight.push(z.it); else bad.push(z.it);
  }
  let free = 0, tot = 0;
  for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { tot++; if (!blk[idx(i, j)]) free++; }
  // sense cap porta ni costat obert no es pot comprovar el pas
  if (!seeds.length) return { bad: [], tight: [], free: free / tot, noEntry: true, grid: { nx, ny, wide } };
  return { bad: uniq(bad), tight: uniq(tight), free: free / tot, gir, grid: { nx, ny, wide } };
}
function uniq(a) { return Array.from(new Set(a)); }

/* ---------------- generació d'una proposta ---------------- */
function build(R, slots, C, rand, temp, pins) {
  const st = newState(R);
  let uid = 1; const uidGen = () => uid++;
  st.useZones = [];
  for (let si = 0; si < slots.length; si++) {
    const slot = slots[si];
    let pick = null;
    const pin = pins && pins[slot.id];
    if (pin) {
      const c = CAT[slot.k];
      const SZ = sizesFor(R.real, slot.k);
      const sz = slot.fixed ? [slot.fixed.W, slot.fixed.D] : SZ[pin.si] || SZ[0];
      const it = { x: pin.x, y: pin.y, W: sz[0], D: sz[1], f: pin.f, si: pin.si || 0, g: 0, k: slot.k, H: slot.fixed ? slot.fixed.H : sz[3] || c.H, uid: -1 };
      it.r = rectWH(it.x, it.y, it.W, it.D, it.f);
      const zs = zonesOf(it, zAcc(R, c.z));
      const j = judge(st, slot, it, zs) || { s: -30, why: [], warn: ['w_no_cap_aqui'] };
      pick = { it, zs, j, s: j.s, pinned: true };
    } else {
      const cs = candidates(st, slot, C);
      if (!cs.length) { if (slot.req || !slot.decor) st.miss.push(slot); if (slot.req) st.score -= 60; continue; }
      cs.sort((a, b) => b.s - a.s);
      // ordre de prova: el millor o a l'atzar ponderat
      let order = cs.slice(0, 10);
      if (temp > 0) {
        const w = order.map(c => Math.exp((c.s - order[0].s) / temp) * (0.0001 + rand()));
        order = order.map((c, i) => [c, w[i]]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
      }
      // mirar endavant: que els obligatoris que falten encara hi càpiguen
      const later = slots.slice(si + 1).filter(x => x.req && !(pins && pins[x.id]));
      if (later.length) {
        const pool = order.concat(cs.slice(10, 40));
        for (const c of pool) {
          const tmp = Object.assign({}, c.it, { uid: 9999, slot: slot.id });
          st.items.push(tmp);
          const nz = c.zs.filter(z => z.side === 'f' || z.side === 'b').map(z => ({ owner: 9999, r: z.r, need: true, f: c.it.f, cui: CUI.includes(slot.k) }));
          st.zones.push(...nz);
          const ok = later.every(x => candidates(st, x, C, true).length > 0);
          st.items.pop(); st.zones.splice(st.zones.length - nz.length, nz.length);
          if (ok) { pick = c; break; }
        }
      }
      pick = pick || order[0];
    }
    const it = pick.it; it.uid = uidGen(); it.slot = slot.id; it.own = slot.own; it.why = pick.j.why; it.warn = pick.j.warn; it.pinned = !!pick.pinned;
    if (slot.fixed) it.fixed = true;
    push(st, it);
    for (const z of pick.zs) {
      const need = z.side === 'f' || z.side === 'b' || (CAT[slot.k].floor);
      st.zones.push({ owner: it.uid, r: z.r, need: need && zoneFree(st, z.r, [it.uid]), side: z.side, f: it.f, cui: CUI.includes(slot.k) });
    }
    // zona d'ús per a la circulació
    const fz = pick.zs.filter(z => z.side === 'f' || z.side === 'l' || z.side === 'r' || z.side === 'b');
    if (fz.length && !CAT[slot.k].floor) st.useZones.push({ it: it.uid, r: unionFree(st, fz, it) });
    st.score += pick.s;
    const kids = placeKids(st, slot, it, uidGen, rand);
    if (slot.k === 'llit2' && kids.filter(x => x.k === 'tauleta').length < 2) it.why = it.why.filter(w => w !== 'r_llit_centre');
    const want = (slot.kids || []).filter(k => k.rel !== 'chairs' && k.rel !== 'rug').length;
    const got = kids.filter(x => !x.rug && x.k !== 'cadiraM').length;
    st.score -= (want - got) * (slot.k === 'sofa' || slot.k === 'sofaLlit' ? 9 : 6);
    // un costat lliure del llit també és zona necessària (que no hi posin res)
      if (CAT[slot.k].zs) for (const z of pick.zs) if (z.side === 'l' || z.side === 'r') st.zones.push({ owner: it.uid, r: z.r, need: true, side: z.side });
      if (['llit2', 'llit1', 'llitInf'].includes(slot.k)) {
      const own = [it.uid].concat(kids.map(k => k.uid));
      const free = pick.zs.filter(z => (z.side === 'l' || z.side === 'r') && zoneFree(st, z.r, own));
      // llit doble: els dos costats; individual: n'hi ha prou amb un
      for (const z of (slot.k === 'llit2' ? free : free.slice(0, 1))) st.zones.push({ owner: it.uid, r: z.r, need: true, side: z.side });
    }
  }
  return st;
}
// per a la circulació n'hi ha prou que s'arribi a una de les zones (la del davant o un costat)
function unionFree(st, zs) {
  const f = zs.find(z => z.side === 'f') || zs[0];
  const all = zs.map(z => z.r);
  const x1 = Math.min(...all.map(r => r.x)), y1 = Math.min(...all.map(r => r.y));
  const x2 = Math.max(...all.map(r => r.x + r.w)), y2 = Math.max(...all.map(r => r.y + r.h));
  return zs.length > 1 ? { x: x1, y: y1, w: x2 - x1, h: y2 - y1 } : f.r;
}

function evaluate(st, C, slots) {
  const circ = circulation(st);
  let s = st.score;
  s -= circ.bad.length * 75 + circ.tight.length * 10;
  if (st.R.access && !circ.gir) s -= 40;
  s += circ.free * 100 * C.free;
  // emmagatzematge (volum en litres / 100)
  const stor = st.items.filter(it => CAT[it.k].g === 'guarda').reduce((a, it) => a + it.W * it.D * (it.H || 80) / 1000, 0);
  s += stor * C.stor / 10;
  // obligatoris que falten
  s -= st.miss.filter(m => m.req).length * 50 + st.miss.filter(m => !m.req && !m.decor).length * 12;
  st.circ = circ; st.total = s; st.stor = stor;
  return s;
}

/* ---------------- API ---------------- */
// req: {type, wishes:[], style ('auto' o clau), budget 0..2, propis:[{nom,tipus,W,D,H}]}; seed: llavor; pins: {conceptId: {slotId: {x,y,f,si}}}
// opts: {pins: {conceptId: {slotId: {x,y,f,si}}}, only: índex de la proposta a refer, prev: propostes actuals}
function generate(room, req, seed, opts) {
  opts = opts || {};
  const R = prep(room), pins = opts.pins, only = opts.only;
  R.real = !!req.real; R.access = !!req.access;
  const props = [];
  const styles = req.style && req.style !== 'auto' ? [req.style, req.style, req.style] : (STYLE_AUTO[req.type] || STYLE_AUTO.dormitori);
  CONCEPTS.forEach((C, ci) => {
    if (only != null && only !== ci) { props.push(opts.prev ? opts.prev[ci] : null); return; }
    const rand = rng((seed || 1) * 31 + ci * 977 + 1);
    let slots = program(req.type, req.wishes, C, R, req.propis);
    const skip = (req.skip && req.skip[C.id]) || [];
    slots = slots.filter(s => !skip.includes(s.id));
    for (const e of (req.extra && req.extra[C.id]) || []) {
      const free = e.k === 'taula' || e.k === 'taulaPetita' || e.k === 'joc' || e.k === 'esport';
      const kids = e.k === 'escriptori' ? [{ k: 'cadira', rel: 'chair' }] : e.k === 'taula' || e.k === 'taulaPetita' ? [{ k: 'cadiraM', rel: 'chairs' }] : e.k === 'llit2' ? [{ k: 'tauleta', rel: 'left' }, { k: 'tauleta', rel: 'right' }] : e.k === 'butaca' ? [{ k: 'llum', rel: 'side' }] : [];
      slots.push({ id: e.id, k: e.k, req: true, place: free ? 'free' : 'wall', pref: Math.floor((CAT[e.k].s.length - 1) / 2), kids, rel: e.k === 'tv' || e.k === 'tvPetit' ? 'face' : null, added: true });
    }
    const others = only != null && opts.prev ? opts.prev.filter((p, i) => i !== ci) : props;
    let best = null;
    const P = pins && pins[C.id];
    const runs = P ? 14 : 50;
    for (let r = 0; r < runs; r++) {
      const st = build(R, slots, C, rand, r === 0 ? 0 : 3 + rand() * 6, P);
      let s = evaluate(st, C, slots);
      const drop = st.circ.bad.map(u => st.items.find(i => i.uid === u)).filter(it => it && !(slots.find(sl => sl.id === it.slot) || {}).req && !it.pinned);
      if (drop.length) {
        const ids = new Set(drop.map(d => d.uid));
        st.items = st.items.filter(i => !ids.has(i.uid) && !ids.has(i.parent));
        st.useZones = st.useZones.filter(z => !ids.has(z.it));
        for (const d of drop) { const sl = slots.find(x => x.id === d.slot); if (sl && !sl.decor) st.miss.push(sl); }
        s = evaluate(st, C, slots);
      }
      // diversitat: que el moble principal no estigui igual que a les propostes anteriors
      const a = st.items[0];
      for (const p of others) if (p && a && p.items[0] && p.items[0].k === a.k) {
        const b = p.items[0];
        if (b.f === a.f && Math.abs(b.x - a.x) + Math.abs(b.y - a.y) < 60) s -= 14;
        else if (b.f === a.f) s -= 5;
      }
      if (!best || s > best.s) best = { st, s };
    }
    props.push(finish(R, best.st, C, ci, styles[ci], req));
  });
  return { R, props };
}

function finish(R, st, C, ci, styleK, req) {
  const S = STYLES[styleK] || STYLES.nordic;
  const pal = S.pal[req.style && req.style !== 'auto' ? ci : 0];
  const bud = req.budget == null ? 1 : req.budget;
  const items = st.items.map(it => {
    const c = CAT[it.k];
    const S = sizesFor(R.real, it.k), sz = !it.fixed && !it.rug && S[it.si || 0];
    const lab = sz && sz[2];
    return { uid: it.uid, k: it.k, slot: it.slot, parent: it.parent || 0, x: r1(it.x), y: r1(it.y), W: r1(it.W), D: r1(it.D), H: it.H || c.H, f: it.f, si: it.si || 0, g: it.g || 0,
      r: { x: r1(it.r.x), y: r1(it.r.y), w: r1(it.r.w), h: r1(it.r.h) }, lab: lab || '', own: it.own || '', alt: !!it.alt, rug: !!it.rug, floor: !!it.floor,
      why: it.why || [], warn: it.warn || [], tvDist: it.tvDist || it.tri, pinned: !!it.pinned, fixed: !!it.fixed, model: !!(sz && sz[4]), price: sz && sz[4] };
  });
  // llista de la compra (els mobles propis no)
  const buy = [];
  for (const it of items) {
    if (it.fixed) continue;
    const c = CAT[it.k];
    const mid = c.s[Math.floor((c.s.length - 1) / 2)];
    const area = (it.W * it.D) / (mid[0] * mid[1]);
    const price = it.price || Math.round(c.p[bud] * Math.pow(area, 0.55) / 5) * 5;
    const key = it.k + '|' + it.W + '|' + it.D + '|' + (it.alt ? 1 : 0);
    const ex = buy.find(b => b.key === key);
    if (ex) { ex.n++; ex.price += price; } else buy.push({ key, k: it.k, n: 1, W: it.W, D: it.D, H: it.H, lab: it.lab, alt: it.alt, price, model: it.model });
  }
  buy.push({ key: 'llumS', k: 'llumSostre', n: 1, price: [25, 90, 320][bud] });
  buy.push({ key: 'pintura', k: 'pintura', n: Math.max(1, Math.ceil((2 * (R.w + R.l) * R.h / 10000) * 2 / 10 / 4)), price: 0, m2: Math.round(2 * (R.w + R.l) * R.h / 10000) });
  const pint = buy[buy.length - 1]; pint.price = pint.n * [22, 38, 65][bud];
  const total = buy.reduce((a, b) => a + b.price, 0);
  // motius i avisos
  const why = [], warn = [];
  for (const it of items) for (const w of it.why) if (!why.some(x => x.k === w)) why.push({ k: w, it: it.k, tv: it.tvDist });
  for (const it of items) for (const w of it.warn) if (!warn.some(x => x.k === w && x.it === it.k)) warn.push({ k: w, it: it.k });
  for (const m of st.miss) warn.push({ k: m.req ? 'w_falta' : 'w_no_hi_cap', it: m.k, need: CAT[m.k].s[0] });
  const byUid = {}; items.forEach(i => byUid[i.uid] = i);
  for (const u of st.circ.bad) warn.push({ k: 'w_sense_pas', it: byUid[u] ? byUid[u].k : '' });
  if (st.circ.noEntry) warn.push({ k: 'w_sense_entrada', it: '' });
  if (R.access && !st.circ.gir && !st.circ.noEntry) warn.push({ k: 'w_sense_gir', it: '' });
  for (const u of st.circ.tight) warn.push({ k: 'w_pas_estret', it: byUid[u] ? byUid[u].k : '' });
  // paret d'accent: la de darrere del moble principal
  const main = items.find(i => !i.parent && ['llit2', 'llit1', 'llitInf', 'sofa', 'sofaLlit', 'escriptori', 'aparador', 'pica'].includes(i.k));
  return { concept: C.id, ci, style: styleK, pal, accWall: main ? main.f : -1, items, buy, total, why, warn,
    free: Math.round(st.circ.free * 100), pas: st.circ.noEntry ? 0 : !st.circ.bad.length ? (R.access ? (st.circ.tight.length ? 80 : 90) : (st.circ.tight.length ? 50 : 60)) : 0, gir: !!st.circ.gir, access: !!R.access, stor: Math.round(st.stor), score: Math.round(st.total) };
}
function r1(v) { return Math.round(v * 10) / 10; }

// comprovació d'una distribució editada a mà (no mou res): avisos de solapaments, portes i pas
function check(room, items, access) {
  const R = prep(room), st = newState(R);
  R.access = !!access;
  st.useZones = [];
  const errs = [];
  for (const it of items) {
    const c = CAT[it.k];
    const r = rectWH(it.x, it.y, it.W, it.D, it.f);
    const o = Object.assign({}, it, { r });
    if (!c.rug) {
      if (!inside(R, r)) errs.push({ uid: it.uid, k: 'e_fora' });
      else if (R.doorZ.some(z => ov(r, z))) errs.push({ uid: it.uid, k: 'e_porta' });
      else if (R.solidObs.some(z => ov(r, z)) || st.items.some(x => !x.rug && !x.floor && !c.floor && x.uid !== it.parent && x.parent !== it.uid && !(x.parent && x.parent === it.parent) && ov(r, x.r))) errs.push({ uid: it.uid, k: 'e_xoca' });
      else if (c.H >= 110 && R.winZ.some(z => ov(r, z))) errs.push({ uid: it.uid, k: 'e_finestra' });
    }
    st.items.push(o);
    if (!it.parent && !c.floor && !c.rug) {
      const zs = zonesOf(o, zAcc(R, c.z));
      if (zs.length) st.useZones.push({ it: it.uid, r: unionFree(st, zs) });
    }
  }
  const circ = circulation(st);
  for (const u of circ.bad) errs.push({ uid: u, k: 'w_sense_pas' });
  return { errs, free: Math.round(circ.free * 100), pas: !circ.bad.length ? (circ.tight.length ? 50 : 60) : 0 };
}

const API = { CUI, MOLL, MODELS, sizesFor, CAT, ROOMS, DESIG, DES_DEF, STYLES, STYLE_AUTO, CONCEPTS, PROPI_TIPUS, generate, check, prep, rectWH, onWall, wallBand, lrect, L2W, rng };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
root.Decora = API;
})(typeof window !== 'undefined' ? window : globalThis);
