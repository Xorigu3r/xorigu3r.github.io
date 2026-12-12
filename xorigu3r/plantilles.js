// Plantilles noves (26/11/2026): 10 pantalles modernes. Els noms de les caselles són en català
// i es tradueixen amb ETIQUETES quan es posa la plantilla (vegeu traduixPlantilla).
window.DISSENYS = [];
(function () {
const OR = 'FFA82E', CR = 'F6EFE2', SU = 'B9B2A5', TG = '27354A', PI = '1E2A3B';
const cela = (d, x, y, w, h, o) => Object.assign({ t: 'C', d, x, y, w, h, cf: 'N', c: 'F', ce: 'F', g: 4, dec: 0, u: '', txt: '', fm: 0 }, o);
window.DISSENYS.push(
  { nom: 'Velocímetre fosc', idea: 'Fons blau pissarra, rellotge de velocitat a dalt i quatre targetes. Els valors de pulsacions i potència canvien de color segons la zona.',
    D: { fons: PI, peces: [
      { t: 'A', d: 0, x: 60, y: 20, w: 880, h: 430, mn: 0, mx: 60, a0: -135, sw: 270, g: 55, c: OR, op: 37 },
      { t: 'V', d: 0, x: 270, y: 170, w: 460, h: 160, c: CR, a: 'C', dec: 1 },
      { t: 'T', x: 380, y: 340, w: 240, h: 55, c: SU, a: 'C', txt: 'km/h' },
      { t: 'Z', d: 4, x: 40, y: 452, w: 920, h: 24 },
      cela(8, 20, 495, 475, 245, { cf: TG, c: 'Z', ce: SU, g: 0, fm: 2, u: 'ppm', txt: 'Pulsacions' }),
      cela(4, 505, 495, 475, 245, { cf: TG, c: 'Z', ce: SU, g: 0, fm: 2, u: 'W', txt: 'Potència 3 s' }),
      cela(14, 20, 750, 475, 235, { cf: TG, c: CR, ce: SU, g: 0, fm: 2, txt: 'Temps' }),
      cela(13, 505, 750, 475, 235, { cf: TG, c: OR, ce: SU, g: 0, fm: 2, dec: 1, u: 'km', txt: 'Distància' }),
    ] } },
  { nom: 'Targetes de colors', idea: 'Targetes arrodonides plenes de color. Pulsacions i potència omplen la targeta amb el color de la zona: d’una ullada saps com vas.',
    D: { fons: 'A', peces: [
      cela(0, 15, 10, 970, 300, { cf: PI, c: 'FFFFFF', ce: SU, g: 0, fm: 2, dec: 1, u: 'km/h', txt: 'Velocitat' }),
      cela(8, 15, 322, 478, 255, { cf: 'Z', c: 'F', ce: 'F', g: 0, fm: 2, u: 'ppm', txt: 'Pulsacions' }),
      cela(3, 507, 322, 478, 255, { cf: 'Z', c: 'F', ce: 'F', g: 0, fm: 2, u: 'W', txt: 'Potència' }),
      cela(14, 15, 589, 970, 200, { cf: OR, c: PI, ce: PI, g: 0, fm: 2, txt: 'Temps' }),
      cela(13, 15, 801, 970, 189, { cf: TG, c: CR, ce: SU, g: 0, fm: 2, dec: 1, u: 'km', txt: 'Distància' }),
    ] } },
  { nom: 'Entrenament de potència', idea: 'Per a sèries: rellotge de potència amb els colors de les zones i agulla, franja de zones i les dades de la sèrie a sota.',
    D: { fons: 'A', peces: [
      { t: 'A', d: 4, x: 60, y: 10, w: 880, h: 500, mn: 0, mx: 640, a0: -120, sw: 240, g: 70, c: 'F', op: 10 },
      { t: 'V', d: 4, x: 250, y: 270, w: 500, h: 170, c: 'Z', a: 'C', dec: 0 },
      { t: 'T', x: 350, y: 435, w: 300, h: 50, c: 'F', a: 'C', txt: 'W 3s' },
      { t: 'Z', d: 4, x: 40, y: 520, w: 920, h: 34 },
      cela(26, 0, 580, 500, 210, { u: '%', txt: '% FTP' }),
      cela(8, 500, 580, 500, 210, { c: 'Z', u: 'ppm', txt: 'Pulsacions' }),
      cela(29, 0, 790, 500, 210, { txt: 'Temps volta' }),
      cela(31, 500, 790, 500, 210, { c: 'Z', u: 'W', txt: 'Potència volta' }),
    ] } },
  { nom: 'Muntanya', idea: 'Per pujar ports: el pendent ben gros amb la seva barra, i a sota VAM, altitud, desnivell, pulsacions, velocitat i distància.',
    D: { fons: 'A', peces: [
      cela(20, 0, 0, 1000, 290, { c: 'F2650F', g: 0, dec: 1, u: '%', txt: 'Pendent' }),
      { t: 'B', d: 20, x: 40, y: 292, w: 920, h: 40, mn: -5, mx: 15, c: OR, dir: 0, op: 1 },
      cela(79, 0, 355, 500, 215, { u: 'm/h', txt: 'VAM' }),
      cela(17, 500, 355, 500, 215, { u: 'm', txt: 'Altitud' }),
      cela(18, 0, 570, 500, 215, { u: 'm', txt: 'Desnivell +' }),
      cela(8, 500, 570, 500, 215, { c: 'Z', u: 'ppm', txt: 'Pulsacions' }),
      cela(0, 0, 785, 500, 215, { dec: 1, u: 'km/h', txt: 'Velocitat' }),
      cela(13, 500, 785, 500, 215, { dec: 1, u: 'km', txt: 'Distància' }),
    ] } },
  { nom: 'Mínima gran', idea: 'Poques dades i molt grosses, per llegir-les de reüll sense distreure’t. Línies taronja per separar.',
    D: { fons: 'A', peces: [
      cela(0, 0, 0, 1000, 380, { g: 0, dec: 1, u: 'km/h', txt: 'Velocitat' }),
      { t: 'L', x: 40, y: 390, x2: 960, y2: 390, c: OR, g: 8 },
      cela(14, 0, 405, 1000, 210, { g: 0, txt: 'Temps' }),
      { t: 'L', x: 40, y: 625, x2: 960, y2: 625, c: OR, g: 8 },
      cela(13, 0, 635, 1000, 200, { g: 0, dec: 1, u: 'km', txt: 'Distància' }),
      { t: 'L', x: 40, y: 845, x2: 960, y2: 845, c: OR, g: 8 },
      cela(8, 0, 855, 500, 145, { g: 0, c: 'Z', u: 'ppm', txt: 'Pulsacions' }),
      cela(11, 500, 855, 500, 145, { g: 0, u: 'rpm', txt: 'Cadència' }),
      { t: 'L', x: 500, y: 870, x2: 500, y2: 985, c: OR, g: 6 },
    ] } },
);
})();
// ---- 5 dissenys més, inspirats en les captures de l'usuari
(function () {
const OR = 'FFA82E', CR = 'F6EFE2', SU = 'B9B2A5', TG = '27354A', PI = '1E2A3B';
const BL = '2E8BFF', VR = 'F0281E', LI = 'A855F7', LN = '41506A';
const cela = (d, x, y, w, h, o) => Object.assign({ t: 'C', d, x, y, w, h, cf: 'N', c: 'F', ce: 'F', g: 4, dec: 0, u: '', txt: '', fm: 0 }, o);
// fila de l'estil «barres»: valor gros a l'esquerra i barres de mitjana i màxima a la dreta
function filaBarres(y, col, nom, u, ids, mn, mx, dec) {
  const [v, med, max] = ids, p = [];
  p.push({ t: 'R', x: 0, y: y + 25, w: 18, h: 150, c: col, g: 0, r: 0 });
  p.push({ t: 'T', x: 45, y: y + 8, w: 330, h: 40, c: SU, a: 'L', txt: nom });
  p.push({ t: 'V', d: v, x: 45, y: y + 55, w: 300, h: 125, c: col, a: 'L', dec });
  p.push({ t: 'T', x: 350, y: y + 130, w: 90, h: 45, c: SU, a: 'L', txt: u });
  // ARA: la barra del valor de l'instant (el número ja és el gros de l'esquerra)
  p.push({ t: 'T', x: 450, y: y + 10, w: 110, h: 44, c: col, a: 'L', txt: 'ARA' });
  p.push({ t: 'B', d: v, x: 575, y: y + 10, w: 405, h: 44, mn, mx, c: col, dir: 0, op: 1 });
  [['MITJ', med, 66], ['MÀX', max, 133]].forEach(([e, d, dy]) => {
    p.push({ t: 'T', x: 450, y: y + dy, w: 110, h: 30, c: SU, a: 'L', txt: e });
    p.push({ t: 'V', d, x: 450, y: y + dy + 30, w: 110, h: 34, c: CR, a: 'L', dec });
    p.push({ t: 'B', d, x: 575, y: y + dy + 8, w: 405, h: 44, mn, mx, c: col, dir: 0, op: 1 });
  });
  p.push({ t: 'L', x: 0, y: y + 200, x2: 1000, y2: y + 200, c: LN, g: 3 });
  return p;
}
window.DISSENYS.push(
  { nom: 'Velocímetre complet', idea: 'Com la primera captura: velocímetre amb números i marca de la mitjana, crono, i a sota un arc de pulsacions amb els colors de les zones.',
    D: { fons: 'A', peces: [
      { t: 'A', d: 0, x: 40, y: 10, w: 920, h: 400, mn: 0, mx: 70, a0: -120, sw: 240, g: 80, c: BL, op: 261 },
      { t: 'V', d: 21, x: 800, y: 5, w: 190, h: 45, c: 'F', a: 'R', dec: 0 },
      { t: 'T', x: 400, y: 120, w: 200, h: 45, c: 'F', a: 'C', txt: 'km/h' },
      { t: 'V', d: 0, x: 250, y: 170, w: 500, h: 150, c: 'F', a: 'C', dec: 1 },
      { t: 'V', d: 14, x: 300, y: 325, w: 400, h: 60, c: 'F', a: 'C', dec: 0 },
      cela(13, 0, 400, 333, 140, { g: 0, dec: 2, u: 'km', txt: 'Distància' }),
      cela(11, 333, 400, 334, 140, { g: 0, u: 'rpm', txt: 'Cadència' }),
      cela(16, 667, 400, 333, 140, { g: 0, txt: 'Hora' }),
      { t: 'Z', d: 8, x: 30, y: 555, w: 940, h: 30 },
      cela(27, 0, 600, 333, 190, { g: 0, u: '%', txt: '% FC màx' }),
      cela(8, 333, 600, 334, 190, { g: 0, c: 'Z', u: 'ppm', txt: 'Pulsacions' }),
      cela(9, 667, 600, 333, 190, { g: 0, u: 'ppm', txt: 'FC mitjana' }),
      { t: 'L', x: 30, y: 800, x2: 970, y2: 800, c: '9AA3AE', g: 3 },
      cela(20, 0, 810, 333, 190, { g: 0, dec: 1, u: '%', txt: 'Pendent' }),
      cela(17, 333, 810, 334, 190, { g: 0, u: 'm', txt: 'Altitud' }),
      cela(18, 667, 810, 333, 190, { g: 0, u: 'm', txt: 'Desnivell +' }),
    ] } },
  { nom: 'Leds', idea: 'Com la segona captura: potència a dalt, velocímetre de leds amb números, crono gros amb el Training Effect, i sis caselles a sota.',
    D: { fons: 'A', peces: [
      cela(4, 0, 0, 333, 130, { c: 'Z', u: 'W', txt: 'Potència 3 s' }),
      cela(6, 333, 0, 334, 130, { u: 'W', txt: 'Pot. mitjana' }),
      cela(7, 667, 0, 333, 130, { u: 'W', txt: 'Pot. màxima' }),
      { t: 'A', d: 0, x: 50, y: 150, w: 900, h: 430, mn: 0, mx: 64, a0: -120, sw: 240, g: 90, c: '22B14C', op: 145 },
      { t: 'T', x: 400, y: 290, w: 200, h: 45, c: 'F', a: 'C', txt: 'km/h' },
      { t: 'V', d: 0, x: 340, y: 350, w: 320, h: 110, c: 'F', a: 'C', dec: 1 },
      { t: 'L', x: 30, y: 485, x2: 970, y2: 485, c: '9AA3AE', g: 3 },
      { t: 'V', d: 14, x: 30, y: 495, w: 740, h: 120, c: 'F', a: 'C', dec: 0 },
      { t: 'R', x: 785, y: 520, w: 195, h: 75, c: 'F', g: 6, r: 45 },
      { t: 'V', d: 97, x: 800, y: 528, w: 165, h: 60, c: 'F', a: 'C', dec: 1 },
      { t: 'Z', d: 4, x: 30, y: 625, w: 940, h: 22 },
      cela(11, 0, 660, 333, 170, { u: 'rpm', txt: 'Cadència' }),
      cela(13, 333, 660, 334, 170, { dec: 2, u: 'km', txt: 'Distància' }),
      cela(8, 667, 660, 333, 170, { c: 'Z', u: 'ppm', txt: 'Pulsacions' }),
      cela(18, 0, 830, 333, 170, { u: 'm', txt: 'Desnivell +' }),
      cela(17, 333, 830, 334, 170, { u: 'm', txt: 'Altitud' }),
      cela(35, 667, 830, 333, 170, { u: 'kcal', txt: 'Calories' }),
    ] } },
  { nom: 'Speed+', idea: 'Com la tercera captura: velocitat amb la mitjana i la màxima al costat, potència amb barra, i a sota pendent, cadència, pulsacions, crono i marxes.',
    D: { fons: 'A', peces: [
      cela(0, 0, 0, 640, 210, { g: 0, c: VR, dec: 1, u: 'km/h', txt: 'Velocitat' }),
      cela(1, 640, 0, 360, 105, { g: 0, dec: 1, txt: 'Mitjana' }),
      cela(2, 640, 105, 360, 105, { g: 0, dec: 1, txt: 'Màxima' }),
      { t: 'L', x: 0, y: 215, x2: 1000, y2: 215, c: 'F', g: 4 },
      cela(4, 0, 220, 640, 170, { g: 0, c: 'Z', u: 'W', txt: 'Potència 3 s' }),
      { t: 'B', d: 4, x: 40, y: 395, w: 560, h: 35, mn: 0, mx: 640, c: 'Z', dir: 0, op: 1 },
      cela(6, 640, 220, 360, 110, { g: 0, u: 'W', txt: 'Mitjana' }),
      cela(7, 640, 330, 360, 110, { g: 0, u: 'W', txt: 'Màxima' }),
      { t: 'L', x: 0, y: 445, x2: 1000, y2: 445, c: 'F', g: 4 },
      cela(20, 0, 450, 333, 170, { g: 0, dec: 1, u: '%', txt: 'Pendent' }),
      cela(17, 333, 450, 334, 170, { g: 0, u: 'm', txt: 'Altitud' }),
      cela(18, 667, 450, 333, 170, { g: 0, u: 'm', txt: 'Desnivell +' }),
      cela(11, 0, 625, 500, 185, { u: 'rpm', txt: 'Cadència' }),
      cela(8, 500, 625, 500, 185, { c: 'Z', u: 'ppm', txt: 'Pulsacions' }),
      cela(14, 0, 810, 500, 190, { txt: 'Crono' }),
      cela(23, 500, 810, 500, 190, { txt: 'Marxes' }),
    ] } },
  { nom: 'Barres', idea: 'Com l’última captura: cada dada amb el seu color, el valor gros i, al costat, barres per comparar-la amb la mitjana i la màxima.',
    D: { fons: PI, peces: [
      ...filaBarres(0, LI, 'POTÈNCIA', 'W', [3, 6, 7], 0, 800, 0),
      ...filaBarres(205, VR, 'PULSACIONS', 'ppm', [8, 9, 10], 60, 200, 0),
      ...filaBarres(410, OR, 'CADÈNCIA', 'rpm', [11, 12, 51], 0, 130, 0),
      ...filaBarres(615, BL, 'VELOCITAT', 'km/h', [0, 1, 2], 0, 60, 1),
      cela(13, 0, 822, 500, 178, { g: 0, c: CR, ce: SU, dec: 2, u: 'km', txt: 'DISTÀNCIA' }),
      { t: 'L', x: 500, y: 840, x2: 500, y2: 985, c: LN, g: 4 },
      cela(14, 500, 822, 500, 178, { g: 0, c: CR, ce: SU, txt: 'TEMPS' }),
    ] } },
  { nom: 'Equalitzador', idea: 'Invent nou: la velocitat a dalt i quatre barres verticals com un equalitzador (potència, pulsacions, cadència i pendent) que pugen i baixen i canvien de color amb la zona.',
    D: { fons: PI, peces: [
      cela(0, 0, 0, 1000, 250, { g: 0, c: CR, ce: SU, dec: 1, u: 'km/h', txt: 'VELOCITAT' }),
      ...[[4, 0, 640, 'Z', 'W'], [8, 60, 200, 'Z', 'ppm'], [11, 0, 130, OR, 'rpm'], [20, -5, 15, '22B14C', '%']].flatMap(([d, mn, mx, c, u], i) => {
        const x = 40 + i * 240;
        return [
          { t: 'R', x: x - 10, y: 270, w: 200, h: 450, c: TG, g: 0, r: 30 },
          { t: 'B', d, x: x + 35, y: 295, w: 110, h: 400, mn, mx, c, dir: 1, op: 1 },
          { t: 'V', d, x: x - 15, y: 730, w: 210, h: 85, c, a: 'C', dec: d === 20 ? 1 : 0 },
          { t: 'T', x: x - 15, y: 812, w: 210, h: 40, c: SU, a: 'C', txt: u },
        ];
      }),
      { t: 'L', x: 30, y: 868, x2: 970, y2: 868, c: LN, g: 3 },
      cela(14, 0, 872, 500, 128, { g: 0, c: CR, ce: SU, txt: 'TEMPS' }),
      cela(13, 500, 872, 500, 128, { g: 0, c: OR, ce: SU, dec: 1, u: 'km', txt: 'DISTÀNCIA' }),
    ] } },
  { nom: 'Canvi electrònic', idea: 'Com la primera captura (Di2 / AXS): potència 3 s, les marxes amb el plat i els pinyons en columnes, la bateria del canvi, la velocitat, la distància i la combinació.',
    D: { fons: PI, peces: [
      cela(4, 0, 0, 1000, 200, { g: 0, c: CR, ce: SU, u: 'W', txt: 'Potència 3 s' }),
      { t: 'L', x: 0, y: 205, x2: 1000, y2: 205, c: LN, g: 4 },
      { t: 'T', x: 0, y: 212, w: 1000, h: 40, c: SU, a: 'C', txt: 'MARXES' },
      { t: 'V', d: 54, x: 25, y: 250, w: 130, h: 55, c: BL, a: 'L', dec: 0 },
      { t: 'V', d: 55, x: 830, y: 250, w: 145, h: 55, c: BL, a: 'R', dec: 0 },
      ...[90, 125].map((h, i) => ({ t: 'B', d: 54, x: 30 + i * 60, y: 435 - h, w: 45, h, mn: i, mx: i + 1, c: BL, dir: 1, op: 1 })),
      ...Array.from({ length: 12 }, (_, i) => { const h = 135 - i * 7; return { t: 'B', d: 55, x: 185 + i * 66, y: 435 - h, w: 50, h, mn: i, mx: i + 1, c: BL, dir: 1, op: 1 }; }),
      { t: 'L', x: 0, y: 455, x2: 1000, y2: 455, c: LN, g: 4 },
      { t: 'T', x: 0, y: 462, w: 1000, h: 40, c: SU, a: 'C', txt: 'BATERIA DEL CANVI' },
      { t: 'R', x: 250, y: 512, w: 330, h: 80, c: CR, g: 6, r: 0 },
      { t: 'R', x: 580, y: 532, w: 28, h: 40, c: CR, g: 0, r: 0 },
      { t: 'B', d: 56, x: 266, y: 528, w: 298, h: 48, mn: 0, mx: 100, c: '22B14C', dir: 0, op: 0 },
      { t: 'V', d: 56, x: 625, y: 507, w: 150, h: 90, c: CR, a: 'R', dec: 0 },
      { t: 'T', x: 785, y: 540, w: 70, h: 50, c: SU, a: 'L', txt: '%' },
      { t: 'L', x: 0, y: 612, x2: 1000, y2: 612, c: LN, g: 4 },
      cela(0, 0, 617, 1000, 200, { g: 0, c: CR, ce: SU, dec: 1, u: 'km/h', txt: 'Velocitat' }),
      { t: 'L', x: 0, y: 822, x2: 1000, y2: 822, c: LN, g: 4 },
      cela(13, 0, 826, 500, 174, { g: 0, c: CR, ce: SU, dec: 1, u: 'km', txt: 'Distància' }),
      { t: 'L', x: 500, y: 840, x2: 500, y2: 985, c: LN, g: 4 },
      cela(23, 500, 826, 500, 174, { g: 0, c: CR, ce: SU, txt: 'Combinació' }),
    ] } },
  { nom: 'Rellotges', idea: 'Com la foto de l’Edge: rellotge gros de velocitat amb el crono, una fila de dades, rellotge de pulsacions amb els colors de les zones i les dades de pujada a sota.',
    D: { fons: 'A', peces: [
      { t: 'A', d: 0, x: 40, y: 8, w: 920, h: 400, mn: 0, mx: 40, a0: -120, sw: 240, g: 60, c: '35A7E8', op: 389 },
      { t: 'V', d: 0, x: 340, y: 150, w: 320, h: 110, c: 'F', a: 'C', dec: 1 },
      { t: 'T', x: 400, y: 262, w: 200, h: 36, c: 'F', a: 'C', txt: 'km/h' },
      { t: 'V', d: 14, x: 350, y: 318, w: 300, h: 70, c: 'F', a: 'C', dec: 0 },
      { t: 'V', d: 21, x: 800, y: 4, w: 140, h: 44, c: 'F', a: 'R', dec: 0 },
      { t: 'T', x: 942, y: 8, w: 55, h: 38, c: 'F', a: 'L', txt: '%' },
      { t: 'L', x: 0, y: 410, x2: 1000, y2: 410, c: '9AA3AE', g: 3 },
      cela(13, 0, 412, 333, 140, { g: 0, dec: 2, u: 'km', txt: 'Distància' }),
      cela(11, 333, 412, 334, 140, { g: 0, u: 'rpm', txt: 'Cadència' }),
      cela(16, 667, 412, 333, 140, { g: 0, txt: 'Hora' }),
      { t: 'L', x: 0, y: 555, x2: 1000, y2: 555, c: '9AA3AE', g: 3 },
      { t: 'A', d: 8, x: 0, y: 568, w: 1000, h: 600, mn: 50, mx: 200, a0: -45, sw: 90, g: 40, c: 'Z', op: 133 },
      cela(27, 0, 718, 300, 120, { g: 0, c: 'Z', u: '%', txt: '% FC màx' }),
      { t: 'V', d: 8, x: 330, y: 705, w: 340, h: 130, c: 'Z', a: 'C', dec: 0 },
      cela(9, 700, 718, 300, 120, { g: 0, u: 'ppm', txt: 'FC mitjana' }),
      { t: 'L', x: 0, y: 840, x2: 1000, y2: 840, c: '9AA3AE', g: 3 },
      cela(20, 0, 842, 333, 158, { g: 0, dec: 0, u: '%', txt: 'Pendent' }),
      cela(17, 333, 842, 334, 158, { g: 0, u: 'm', txt: 'Altitud' }),
      cela(18, 667, 842, 333, 158, { g: 0, u: 'm', txt: 'Desnivell +' }),
    ] } },
);
})();

// ---- 6 idees noves (26/11/2026)
(function () {
const OR = 'FFA82E', CR = 'F6EFE2', SU = 'B9B2A5', TG = '27354A', PI = '1E2A3B';
const LI = 'A855F7', LN = '41506A', VE = '22B14C';
const cela = (d, x, y, w, h, o) => Object.assign({ t: 'C', d, x, y, w, h, cf: 'N', c: 'F', ce: 'F', g: 4, dec: 0, u: '', txt: '', fm: 0 }, o);
const fosca = (d, x, y, w, h, o) => cela(d, x, y, w, h, Object.assign({ g: 0, c: CR, ce: SU }, o));
const ratlla = y => ({ t: 'L', x: 0, y, x2: 1000, y2: y, c: LN, g: 4 });
const titol = (y, txt) => ({ t: 'T', x: 0, y, w: 1000, h: 42, c: SU, a: 'C', txt });
const fila3 = (y, txt, d, mx) => [
  { t: 'T', x: 30, y, w: 600, h: 42, c: SU, a: 'L', txt },
  { t: 'V', d: d[0], x: 30, y: y + 42, w: 450, h: 105, c: OR, a: 'L', dec: d[2] },
  { t: 'V', d: d[1], x: 520, y: y + 42, w: 450, h: 105, c: SU, a: 'R', dec: d[2] },
  { t: 'B', d: d[0], x: 30, y: y + 157, w: 940, h: 30, mn: 0, mx, c: OR, dir: 0, op: 1 },
  { t: 'B', d: d[1], x: 30, y: y + 192, w: 940, h: 22, mn: 0, mx, c: SU, dir: 0, op: 1 },
];
window.DISSENYS.push(
  { nom: 'Semàfor d’esforç', idea: 'Les caselles es pinten amb el color de la zona: es llegeix sense mirar els números.',
    D: { fons: PI, peces: [
      cela(4, 10, 10, 980, 420, { cf: 'Z', c: PI, ce: PI, g: 0, fm: 2, u: 'W', txt: 'Potència 3 s' }),
      cela(8, 10, 442, 980, 330, { cf: 'Z', c: PI, ce: PI, g: 0, fm: 2, u: 'ppm', txt: 'Pulsacions' }),
      cela(0, 10, 784, 980, 206, { cf: TG, c: CR, ce: SU, g: 0, fm: 2, dec: 1, u: 'km/h', txt: 'Velocitat' }),
    ] } },
  { nom: 'Contra la volta d’abans', idea: 'Cada dada de la volta d’ara (taronja) al costat de la d’abans (gris), amb barres per comparar-les.',
    D: { fons: PI, peces: [
      { t: 'T', x: 30, y: 12, w: 220, h: 60, c: OR, a: 'L', txt: 'VOLTA' },
      { t: 'V', d: 28, x: 250, y: 12, w: 150, h: 60, c: OR, a: 'L', dec: 0 },
      { t: 'T', x: 560, y: 22, w: 180, h: 45, c: OR, a: 'R', txt: 'ARA' },
      { t: 'T', x: 760, y: 22, w: 210, h: 45, c: SU, a: 'R', txt: 'ABANS' },
      ratlla(85),
      ...fila3(95, 'Temps volta', [29, 94, 0], 1800),
      ratlla(330),
      ...fila3(340, 'Distància volta', [30, 95, 2], 20),
      ratlla(575),
      ...fila3(585, 'Potència volta', [31, 96, 0], 500),
      ratlla(820),
      fosca(13, 0, 825, 500, 175, { dec: 1, u: 'km', txt: 'Distància' }),
      { t: 'L', x: 500, y: 845, x2: 500, y2: 985, c: LN, g: 4 },
      fosca(14, 500, 825, 500, 175, { txt: 'Temps' }),
    ] } },
  { nom: 'Port de muntanya', idea: 'Mitja rodona del pendent amb els colors del semàfor, el VAM gros i quant queda fins al cim.',
    D: { fons: 'A', peces: [
      { t: 'A', d: 20, x: 40, y: 10, w: 920, h: 560, mn: -5, mx: 20, a0: -90, sw: 180, g: 50, c: OR, op: 197 },
      { t: 'V', d: 20, x: 300, y: 150, w: 400, h: 120, c: 'F', a: 'C', dec: 1 },
      { t: 'T', x: 400, y: 270, w: 200, h: 40, c: 'F', a: 'C', txt: '%' },
      cela(79, 0, 315, 1000, 225, { g: 0, c: 'F2650F', u: 'm/h', txt: 'VAM' }),
      { t: 'L', x: 0, y: 545, x2: 1000, y2: 545, c: '9AA3AE', g: 3 },
      { t: 'T', x: 0, y: 552, w: 1000, h: 42, c: 'F2650F', a: 'C', txt: 'FINS AL CIM' },
      cela(86, 0, 595, 500, 205, { g: 0, u: 'm', txt: 'Desnivell' }),
      cela(83, 500, 595, 500, 205, { g: 0, dec: 1, u: 'km', txt: 'Distància' }),
      { t: 'L', x: 0, y: 808, x2: 1000, y2: 808, c: '9AA3AE', g: 3 },
      cela(8, 0, 812, 333, 188, { g: 0, c: 'Z', u: 'ppm', txt: 'Pulsacions' }),
      cela(4, 333, 812, 334, 188, { g: 0, c: 'Z', u: 'W', txt: 'Potència 3 s' }),
      cela(0, 667, 812, 333, 188, { g: 0, dec: 1, u: 'km/h', txt: 'Velocitat' }),
    ] } },
  { nom: 'Seguretat de nit', idea: 'El radar a dalt (cotxes, a quina distància i a quina velocitat), les llums i la seva bateria, i el temps que queda de sol.',
    D: { fons: PI, peces: [
      titol(5, 'RADAR'),
      { t: 'Z', d: 65, x: 30, y: 52, w: 940, h: 40 },
      fosca(62, 0, 100, 333, 200, { txt: 'Cotxes' }),
      fosca(63, 333, 100, 334, 200, { u: 'm', txt: 'Cotxe a' }),
      fosca(64, 667, 100, 333, 200, { u: 'km/h', txt: 'Vel. cotxe' }),
      { t: 'B', d: 63, x: 30, y: 308, w: 940, h: 30, mn: 0, mx: 140, c: OR, dir: 0, op: 1 },
      ratlla(355),
      titol(362, 'LLUMS'),
      fosca(58, 0, 405, 500, 165, { c: 'FFD200', txt: 'Davant' }),
      fosca(59, 500, 405, 500, 165, { c: 'F0281E', txt: 'Darrere' }),
      { t: 'B', d: 60, x: 30, y: 578, w: 940, h: 30, mn: 0, mx: 100, c: VE, dir: 0, op: 1 },
      ratlla(625),
      titol(632, 'Fins a la posta'),
      { t: 'V', d: 78, x: 200, y: 676, w: 600, h: 125, c: OR, a: 'C', dec: 0 },
      ratlla(810),
      fosca(0, 0, 815, 500, 185, { dec: 1, u: 'km/h', txt: 'Velocitat' }),
      { t: 'L', x: 500, y: 835, x2: 500, y2: 985, c: LN, g: 4 },
      fosca(13, 500, 815, 500, 185, { dec: 1, u: 'km', txt: 'Distància' }),
    ] } },
  { nom: 'Cabina d’avió', idea: 'Tres rellotges rodons amb agulla com els d’una cabina (potència i pulsacions amb zones, cadència), i a sota la velocitat gran.',
    D: { fons: PI, peces: [
      ...[[4, 0, 600, 14, 'W'], [8, 50, 200, 14, 'ppm'], [11, 0, 130, 7, 'rpm']].flatMap(([d, mn, mx, op, u], i) => {
        const x = 8 + i * 333;
        return [
          { t: 'O', x: x - 4, y: 6, w: 325, h: 268, c: LN, g: 3 },
          { t: 'A', d, x: x + 10, y: 18, w: 297, h: 244, mn, mx, a0: -135, sw: 270, g: 16, c: OR, op },
          { t: 'V', d, x, y: 280, w: 317, h: 80, c: d === 11 ? OR : 'Z', a: 'C', dec: 0 },
          { t: 'T', x, y: 358, w: 317, h: 36, c: SU, a: 'C', txt: u },
        ];
      }),
      ratlla(405),
      fosca(0, 0, 410, 1000, 330, { dec: 1, u: 'km/h', txt: 'Velocitat' }),
      ratlla(745),
      fosca(13, 0, 750, 500, 250, { dec: 1, u: 'km', txt: 'Distància' }),
      { t: 'L', x: 500, y: 770, x2: 500, y2: 985, c: LN, g: 4 },
      fosca(14, 500, 750, 500, 250, { txt: 'Temps' }),
    ] } },
  { nom: 'Pressupost d’energia', idea: 'Per a sortides llargues: l’energia gastada (kJ, calories, TSS) amb barres, l’IF i la NP, i la bateria de l’Edge amb els dies que li queden.',
    D: { fons: PI, peces: [
      titol(4, 'Energia'),
      { t: 'V', d: 43, x: 200, y: 48, w: 520, h: 160, c: OR, a: 'C', dec: 0 },
      { t: 'T', x: 730, y: 160, w: 90, h: 44, c: SU, a: 'L', txt: 'kJ' },
      { t: 'B', d: 43, x: 30, y: 218, w: 940, h: 36, mn: 0, mx: 3000, c: OR, dir: 0, op: 1 },
      fosca(35, 0, 268, 333, 170, { u: 'kcal', txt: 'Calories' }),
      fosca(42, 333, 268, 334, 170, { txt: 'TSS' }),
      fosca(40, 667, 268, 333, 170, { u: 'W', txt: 'NP' }),
      { t: 'B', d: 35, x: 30, y: 442, w: 273, h: 26, mn: 0, mx: 4000, c: 'F2650F', dir: 0, op: 1 },
      { t: 'B', d: 42, x: 363, y: 442, w: 274, h: 26, mn: 0, mx: 300, c: LI, dir: 0, op: 1 },
      { t: 'B', d: 40, x: 697, y: 442, w: 273, h: 26, mn: 0, mx: 400, c: '2E8BFF', dir: 0, op: 1 },
      ratlla(490),
      fosca(41, 0, 495, 333, 180, { dec: 2, txt: 'IF' }),
      fosca(14, 333, 495, 334, 180, { txt: 'Temps' }),
      fosca(98, 667, 495, 333, 180, { u: 'd', txt: 'Dies' }),
      ratlla(680),
      titol(688, 'BATERIA EDGE'),
      { t: 'R', x: 130, y: 745, w: 360, h: 100, c: CR, g: 6, r: 0 },
      { t: 'R', x: 490, y: 772, w: 28, h: 46, c: CR, g: 0, r: 0 },
      { t: 'B', d: 21, x: 148, y: 763, w: 324, h: 64, mn: 0, mx: 100, c: VE, dir: 0, op: 0 },
      { t: 'V', d: 21, x: 545, y: 735, w: 200, h: 120, c: CR, a: 'R', dec: 0 },
      { t: 'T', x: 750, y: 790, w: 60, h: 50, c: SU, a: 'L', txt: '%' },
      ratlla(870),
      fosca(0, 0, 875, 333, 125, { dec: 1, u: 'km/h', txt: 'Velocitat' }),
      fosca(13, 333, 875, 334, 125, { dec: 1, u: 'km', txt: 'Distància' }),
      fosca(16, 667, 875, 333, 125, { txt: 'Hora' }),
    ] } },
);
})();

// ---- 6 més (26/11/2026): les que faltaven i les més espectaculars
(function () {
const OR = 'FFA82E', CR = 'F6EFE2', SU = 'B9B2A5', TG = '27354A', PI = '1E2A3B';
const LN = '41506A', VE = '22B14C', VR = 'F0281E', BL = '2E8BFF', CE = '35A7E8';
const cela = (d, x, y, w, h, o) => Object.assign({ t: 'C', d, x, y, w, h, cf: 'N', c: 'F', ce: 'F', g: 4, dec: 0, u: '', txt: '', fm: 0 }, o);
const fosca = (d, x, y, w, h, o) => cela(d, x, y, w, h, Object.assign({ g: 0, c: CR, ce: SU }, o));
const ratlla = (y, c) => ({ t: 'L', x: 0, y, x2: 1000, y2: y, c: c || LN, g: 4 });
const titol = (y, txt, c) => ({ t: 'T', x: 0, y, w: 1000, h: 42, c: c || SU, a: 'C', txt });
const tall = (x, y1, y2, c) => ({ t: 'L', x, y: y1, x2: x, y2, c: c || LN, g: 4 });
const INK = '22301E', LCD = 'B7C59A';
window.DISSENYS.push(
  { nom: 'Anells', idea: 'Tres anells concèntrics com els d’activitat: potència (% FTP), pulsacions (% FC màx) i cadència, amb la velocitat al mig.',
    D: { fons: PI, peces: [
      { t: 'A', d: 26, x: 0, y: 5, w: 1000, h: 600, mn: 0, mx: 150, a0: -150, sw: 300, g: 60, c: OR, op: 33 },
      { t: 'A', d: 27, x: 100, y: 65, w: 800, h: 480, mn: 40, mx: 100, a0: -150, sw: 300, g: 60, c: VR, op: 33 },
      { t: 'A', d: 11, x: 200, y: 125, w: 600, h: 360, mn: 0, mx: 130, a0: -150, sw: 300, g: 60, c: CE, op: 33 },
      { t: 'V', d: 0, x: 280, y: 210, w: 440, h: 145, c: CR, a: 'C', dec: 1 },
      { t: 'T', x: 400, y: 355, w: 200, h: 40, c: SU, a: 'C', txt: 'km/h' },
      fosca(26, 0, 615, 333, 190, { c: OR, u: '%', txt: '% FTP' }),
      fosca(27, 333, 615, 334, 190, { c: VR, u: '%', txt: '% FC màx' }),
      fosca(11, 667, 615, 333, 190, { c: CE, u: 'rpm', txt: 'Cadència' }),
      ratlla(810),
      fosca(13, 0, 815, 500, 185, { dec: 1, u: 'km', txt: 'Distància' }),
      tall(500, 835, 985),
      fosca(14, 500, 815, 500, 185, { txt: 'Temps' }),
    ] } },
  { nom: 'Tacòmetre', idea: 'Com el tacòmetre d’un cotxe esportiu: la cadència fa de revolucions amb segments verd-groc-vermell, la velocitat al mig i el pinyó com la marxa del cotxe.',
    D: { fons: PI, peces: [
      { t: 'A', d: 11, x: 20, y: 10, w: 960, h: 560, mn: 0, mx: 150, a0: -135, sw: 270, g: 70, c: OR, op: 212 },
      { t: 'V', d: 0, x: 290, y: 185, w: 420, h: 150, c: CR, a: 'C', dec: 1 },
      { t: 'T', x: 400, y: 335, w: 200, h: 40, c: SU, a: 'C', txt: 'km/h' },
      { t: 'R', x: 410, y: 405, w: 180, h: 135, c: OR, g: 6, r: 20 },
      { t: 'V', d: 55, x: 425, y: 415, w: 150, h: 115, c: OR, a: 'C', dec: 0 },
      { t: 'Z', d: 4, x: 30, y: 585, w: 940, h: 45 },
      fosca(4, 0, 640, 500, 180, { c: 'Z', u: 'W', txt: 'Potència 3 s' }),
      tall(500, 655, 805),
      fosca(8, 500, 640, 500, 180, { c: 'Z', u: 'ppm', txt: 'Pulsacions' }),
      ratlla(825),
      fosca(13, 0, 830, 500, 170, { dec: 1, u: 'km', txt: 'Distància' }),
      tall(500, 845, 985),
      fosca(23, 500, 830, 500, 170, { txt: 'Combinació' }),
    ] } },
  { nom: 'Navegació', idea: 'La que faltava: quant queda fins al destí i a quina hora hi arribaràs, el proper punt de la ruta amb el seu nom, i un avís en vermell si surts de la ruta.',
    D: { fons: 'A', peces: [
      cela(34, 0, 0, 1000, 230, { g: 0, c: BL, dec: 1, u: 'km', txt: 'Fins al destí' }),
      cela(81, 0, 235, 500, 165, { g: 0, txt: 'Temps al destí' }),
      cela(82, 500, 235, 500, 165, { g: 0, txt: 'Arribada' }),
      ratlla(405, '9AA3AE'),
      titol(412, 'PROPER PUNT', 'F2650F'),
      { t: 'V', d: 84, x: 20, y: 455, w: 960, h: 95, c: 'F', a: 'C', dec: 0 },
      cela(83, 0, 552, 333, 170, { g: 0, dec: 1, u: 'km', txt: 'Distància' }),
      cela(86, 333, 552, 334, 170, { g: 0, u: 'm', txt: 'Desnivell' }),
      cela(85, 667, 552, 333, 170, { g: 0, u: 'm', txt: 'Altitud destí' }),
      ratlla(728, '9AA3AE'),
      cela(87, 0, 732, 333, 135, { g: 0, c: VR, u: 'm', txt: 'Fora de ruta' }),
      cela(88, 333, 732, 334, 135, { g: 0, txt: 'Rumb' }),
      cela(0, 667, 732, 333, 135, { g: 0, dec: 1, u: 'km/h', txt: 'Velocitat' }),
      ratlla(870, '9AA3AE'),
      cela(16, 0, 874, 333, 126, { g: 0, txt: 'Hora' }),
      cela(13, 333, 874, 334, 126, { g: 0, dec: 1, u: 'km', txt: 'Distància' }),
      cela(14, 667, 874, 333, 126, { g: 0, txt: 'Temps' }),
    ] } },
  { nom: 'Temps i vent', idea: 'La que faltava per a la meteo: temperatura, sensació, mínima i màxima, el vent i el vent de cara amb barres, la pluja i la humitat, el cel i el sol.',
    D: { fons: PI, peces: [
      fosca(66, 0, 0, 1000, 235, { c: OR, u: '°C', txt: 'Temperatura' }),
      fosca(70, 0, 240, 333, 150, { u: '°C', txt: 'Sensació' }),
      fosca(67, 333, 240, 334, 150, { c: CE, u: '°C', txt: 'Mínima' }),
      fosca(68, 667, 240, 333, 150, { c: VR, u: '°C', txt: 'Màxima' }),
      ratlla(395),
      fosca(71, 0, 400, 500, 160, { u: 'km/h', txt: 'Vent' }),
      fosca(72, 500, 400, 500, 160, { u: 'km/h', txt: 'Vent de cara' }),
      { t: 'B', d: 71, x: 30, y: 562, w: 440, h: 24, mn: 0, mx: 60, c: CE, dir: 0, op: 1 },
      { t: 'B', d: 72, x: 530, y: 562, w: 440, h: 24, mn: -40, mx: 40, c: VR, dir: 0, op: 1 },
      ratlla(600),
      fosca(73, 0, 605, 500, 160, { c: BL, u: '%', txt: 'Pluja' }),
      fosca(74, 500, 605, 500, 160, { u: '%', txt: 'Humitat' }),
      { t: 'B', d: 73, x: 30, y: 767, w: 440, h: 24, mn: 0, mx: 100, c: BL, dir: 0, op: 1 },
      { t: 'B', d: 74, x: 530, y: 767, w: 440, h: 24, mn: 0, mx: 100, c: CE, dir: 0, op: 1 },
      ratlla(805),
      fosca(75, 0, 808, 1000, 72, { txt: 'Cel' }),
      fosca(76, 0, 880, 500, 120, { c: 'FFD200', txt: 'Sortida del sol' }),
      fosca(77, 500, 880, 500, 120, { c: OR, txt: 'Posta' }),
    ] } },
  { nom: 'Retro LCD', idea: 'Invent: com una pantalla de cristall líquid antiga, verd clar i tinta fosca, amb el rellotge de velocitat fet de segments.',
    D: { fons: LCD, peces: [
      { t: 'A', d: 0, x: 60, y: 10, w: 880, h: 400, mn: 0, mx: 60, a0: -120, sw: 240, g: 55, c: INK, op: 20 },
      { t: 'V', d: 0, x: 270, y: 150, w: 460, h: 165, c: INK, a: 'C', dec: 1 },
      { t: 'T', x: 400, y: 318, w: 200, h: 40, c: INK, a: 'C', txt: 'km/h' },
      { t: 'R', x: 15, y: 405, w: 970, h: 585, c: INK, g: 6, r: 25 },
      cela(4, 15, 405, 485, 195, { c: INK, ce: INK, u: 'W', txt: 'Potència 3 s' }),
      cela(8, 500, 405, 485, 195, { c: INK, ce: INK, u: 'ppm', txt: 'Pulsacions' }),
      cela(11, 15, 600, 485, 195, { c: INK, ce: INK, u: 'rpm', txt: 'Cadència' }),
      cela(20, 500, 600, 485, 195, { c: INK, ce: INK, dec: 1, u: '%', txt: 'Pendent' }),
      cela(13, 15, 795, 485, 195, { c: INK, ce: INK, dec: 1, u: 'km', txt: 'Distància' }),
      cela(14, 500, 795, 485, 195, { c: INK, ce: INK, txt: 'Temps' }),
    ] } },
  { nom: 'Cor', idea: 'Tot de les pulsacions: un anell de segments que es pinta amb el color de la zona, la franja de zones i, a sota, % de FC màxima, zona, % de reserva, mitjana, màxima i temps a la zona.',
    D: { fons: PI, peces: [
      { t: 'A', d: 8, x: 100, y: 10, w: 800, h: 480, mn: 50, mx: 200, a0: 0, sw: 360, g: 70, c: 'Z', op: 17 },
      { t: 'V', d: 8, x: 300, y: 165, w: 400, h: 135, c: 'Z', a: 'C', dec: 0 },
      { t: 'T', x: 400, y: 300, w: 200, h: 40, c: SU, a: 'C', txt: 'ppm' },
      { t: 'Z', d: 8, x: 30, y: 505, w: 940, h: 40 },
      fosca(27, 0, 555, 333, 150, { c: 'Z', u: '%', txt: '% FC màx' }),
      fosca(25, 333, 555, 334, 150, { c: 'Z', txt: 'Zona' }),
      fosca(49, 667, 555, 333, 150, { u: '%', txt: '% FCR' }),
      ratlla(708),
      fosca(9, 0, 712, 333, 145, { u: 'ppm', txt: 'FC mitjana' }),
      fosca(10, 333, 712, 334, 145, { c: VR, u: 'ppm', txt: 'FC màxima' }),
      fosca(50, 667, 712, 333, 145, { txt: 'A la zona' }),
      ratlla(860),
      fosca(14, 0, 864, 500, 136, { txt: 'Temps' }),
      tall(500, 880, 985),
      fosca(13, 500, 864, 500, 136, { dec: 1, u: 'km', txt: 'Distància' }),
    ] } },
);
})();

// ---- 5 espectaculars més (26/11/2026), amb l'arc de Sant Martí (opció 512)
(function () {
const OR = 'FFA82E', CR = 'F6EFE2', SU = 'B9B2A5', PI = '1E2A3B';
const LN = '41506A', VE = '22B14C', VR = 'F0281E', CE = '35A7E8';
const IRIS = ['2E8BFF', '00C8FF', '00D69A', '22B14C', 'B5E61D', 'FFD200', 'FF8A00', 'F0281E'];
const cela = (d, x, y, w, h, o) => Object.assign({ t: 'C', d, x, y, w, h, cf: 'N', c: 'F', ce: 'F', g: 4, dec: 0, u: '', txt: '', fm: 0 }, o);
const fosca = (d, x, y, w, h, o) => cela(d, x, y, w, h, Object.assign({ g: 0, c: CR, ce: SU }, o));
const bloc = (d, x, y, w, h, cf, txt, u, dec) => cela(d, x, y, w, h, { cf, c: 'FFFFFF', ce: 'FFFFFF', g: 0, u: u || '', txt, dec: dec || 0 });
const neo = (d, x, y, w, h, c, txt, u, dec) => cela(d, x, y, w, h, { c, ce: c, g: 10, fm: 2, u: u || '', txt, dec: dec || 0 });
window.DISSENYS.push(
  { nom: 'Arc de Sant Martí', idea: 'Com la captura: rellotge de velocitat amb segments de blau a vermell i agulla, mitjana i màxima a dins, distància i crono en una caixa, bateria i GPS als costats i una graella de dades a sota.',
    D: { fons: PI, peces: [
      { t: 'V', d: 66, x: 10, y: 5, w: 210, h: 50, c: CR, a: 'L', dec: 0 },
      { t: 'T', x: 222, y: 15, w: 70, h: 34, c: SU, a: 'L', txt: '°C' },
      { t: 'R', x: 330, y: 4, w: 340, h: 56, c: LN, g: 3, r: 12 },
      { t: 'V', d: 16, x: 345, y: 9, w: 310, h: 46, c: CR, a: 'C', dec: 0 },
      { t: 'V', d: 71, x: 700, y: 5, w: 200, h: 50, c: CR, a: 'R', dec: 0 },
      { t: 'T', x: 905, y: 18, w: 90, h: 30, c: SU, a: 'L', txt: 'km/h' },
      { t: 'A', d: 0, x: 40, y: 70, w: 920, h: 520, mn: 0, mx: 90, a0: -135, sw: 270, g: 60, c: VR, op: 659 },
      { t: 'T', x: 300, y: 215, w: 160, h: 34, c: CE, a: 'C', txt: 'MITJ' },
      { t: 'V', d: 1, x: 300, y: 250, w: 160, h: 50, c: CR, a: 'C', dec: 1 },
      { t: 'T', x: 540, y: 215, w: 160, h: 34, c: VR, a: 'C', txt: 'MÀX' },
      { t: 'V', d: 2, x: 540, y: 250, w: 160, h: 50, c: CR, a: 'C', dec: 1 },
      { t: 'T', x: 420, y: 350, w: 160, h: 32, c: SU, a: 'C', txt: 'km/h' },
      { t: 'V', d: 0, x: 310, y: 382, w: 380, h: 120, c: CR, a: 'C', dec: 1 },
      { t: 'T', x: 5, y: 488, w: 100, h: 32, c: SU, a: 'C', txt: 'BAT' },
      { t: 'B', d: 21, x: 15, y: 520, w: 80, h: 200, mn: 0, mx: 100, c: VE, dir: 1, op: 1 },
      { t: 'T', x: 895, y: 488, w: 100, h: 32, c: SU, a: 'C', txt: 'GPS' },
      { t: 'B', d: 22, x: 905, y: 520, w: 80, h: 200, mn: 0, mx: 4, c: VE, dir: 1, op: 1 },
      { t: 'R', x: 110, y: 520, w: 780, h: 200, c: LN, g: 4, r: 25 },
      { t: 'V', d: 13, x: 130, y: 528, w: 640, h: 90, c: CR, a: 'C', dec: 2 },
      { t: 'T', x: 775, y: 570, w: 95, h: 40, c: SU, a: 'L', txt: 'km' },
      { t: 'V', d: 14, x: 130, y: 620, w: 740, h: 95, c: CR, a: 'C', dec: 0 },
      ...IRIS.map((c, i) => ({ t: 'R', x: 30 + i * 118, y: 730, w: 116, h: 20, c, g: 0, r: 0 })),
      cela(11, 0, 757, 333, 121, { c: CR, ce: SU, u: 'rpm', txt: 'Cadència' }),
      cela(8, 333, 757, 334, 121, { c: 'Z', ce: SU, u: 'ppm', txt: 'Pulsacions' }),
      cela(4, 667, 757, 333, 121, { c: 'Z', ce: SU, u: 'W', txt: 'Potència 3 s' }),
      cela(20, 0, 879, 333, 121, { c: CR, ce: SU, dec: 1, u: '%', txt: 'Pendent' }),
      cela(23, 333, 879, 334, 121, { c: CR, ce: SU, txt: 'Combinació' }),
      cela(18, 667, 879, 333, 121, { c: CR, ce: SU, u: 'm', txt: 'Desnivell +' }),
    ] } },
  { nom: 'Blocs de colors', idea: 'Com la segona captura: cada dada en un bloc ple d’un color viu i lletra blanca, la potència gran a dalt.',
    D: { fons: PI, peces: [
      bloc(4, 8, 8, 984, 300, 'D6336C', 'Potència 3 s', 'W'),
      bloc(8, 8, 316, 488, 220, '1C7ED6', 'Pulsacions', 'ppm'),
      bloc(29, 504, 316, 488, 220, '37475E', 'Temps volta'),
      bloc(11, 8, 544, 488, 220, '0CA678', 'Cadència', 'rpm'),
      bloc(31, 504, 544, 488, 220, '5F3DC4', 'Potència volta', 'W'),
      bloc(91, 8, 772, 488, 220, 'E8590C', 'En moviment'),
      bloc(13, 504, 772, 488, 220, '2F9E44', 'Distància', 'km', 1),
    ] } },
  { nom: 'Neó', idea: 'Invent: caselles arrodonides amb la vora i els números de colors de neó (cian, magenta, llima, groc...).',
    D: { fons: PI, peces: [
      neo(0, 10, 10, 980, 300, '00E5FF', 'Velocitat', 'km/h', 1),
      neo(4, 10, 320, 485, 220, 'FF3DCB', 'Potència 3 s', 'W'),
      neo(8, 505, 320, 485, 220, 'FF5470', 'Pulsacions', 'ppm'),
      neo(11, 10, 550, 485, 220, 'B6FF3B', 'Cadència', 'rpm'),
      neo(20, 505, 550, 485, 220, 'FFE53B', 'Pendent', '%', 1),
      neo(13, 10, 780, 485, 210, OR, 'Distància', 'km', 1),
      neo(14, 505, 780, 485, 210, 'C792EA', 'Temps'),
    ] } },
  { nom: 'Potència de colors', idea: 'Rellotge de potència gran amb segments de blau a vermell i agulla, la franja de zones i, a sota, NP, IF, % FTP, mitjana, màxima i kJ.',
    D: { fons: PI, peces: [
      { t: 'A', d: 4, x: 20, y: 10, w: 960, h: 600, mn: 0, mx: 600, a0: -135, sw: 270, g: 80, c: VR, op: 535 },
      { t: 'V', d: 4, x: 300, y: 370, w: 400, h: 125, c: CR, a: 'C', dec: 0 },
      { t: 'T', x: 450, y: 495, w: 100, h: 36, c: SU, a: 'C', txt: 'W' },
      { t: 'Z', d: 4, x: 30, y: 545, w: 940, h: 35 },
      fosca(40, 0, 590, 333, 135, { u: 'W', txt: 'NP' }),
      fosca(41, 333, 590, 334, 135, { dec: 2, txt: 'IF' }),
      fosca(26, 667, 590, 333, 135, { c: 'Z', u: '%', txt: '% FTP' }),
      fosca(6, 0, 730, 333, 135, { u: 'W', txt: 'Mitjana' }),
      fosca(7, 333, 730, 334, 135, { c: VR, u: 'W', txt: 'Màxima' }),
      fosca(43, 667, 730, 333, 135, { c: OR, u: 'kJ', txt: 'Energia' }),
      { t: 'L', x: 0, y: 868, x2: 1000, y2: 868, c: LN, g: 4 },
      fosca(14, 0, 872, 333, 128, { txt: 'Temps' }),
      fosca(13, 333, 872, 334, 128, { dec: 1, u: 'km', txt: 'Distància' }),
      fosca(0, 667, 872, 333, 128, { dec: 1, u: 'km/h', txt: 'Velocitat' }),
    ] } },
  { nom: 'Focus', idea: 'Una sola dada enorme, la velocitat, dins d’un anell de segments que s’omple de blau a vermell; a sota, el crono, la distància i les pulsacions.',
    D: { fons: PI, peces: [
      { t: 'A', d: 0, x: 20, y: 20, w: 960, h: 576, mn: 0, mx: 60, a0: -150, sw: 300, g: 45, c: VR, op: 529 },
      { t: 'V', d: 0, x: 200, y: 190, w: 600, h: 210, c: CR, a: 'C', dec: 1 },
      { t: 'T', x: 400, y: 400, w: 200, h: 42, c: SU, a: 'C', txt: 'km/h' },
      fosca(14, 0, 612, 1000, 190, { txt: 'Temps' }),
      { t: 'L', x: 0, y: 805, x2: 1000, y2: 805, c: LN, g: 4 },
      fosca(13, 0, 810, 500, 190, { dec: 1, u: 'km', txt: 'Distància' }),
      { t: 'L', x: 500, y: 830, x2: 500, y2: 985, c: LN, g: 4 },
      fosca(8, 500, 810, 500, 190, { c: 'Z', u: 'ppm', txt: 'Pulsacions' }),
    ] } },
);
})();

// ---- 6 més (26/11/2026): Brúixola, Mirall, Ple sol, Rodet, Llarga distància, Contrarellotge
(function () {
const OR = 'FFA82E', CR = 'F6EFE2', SU = 'B9B2A5', PI = '1E2A3B';
const LN = '41506A', VE = '22B14C', VR = 'F0281E', CE = '35A7E8';
const cela = (d, x, y, w, h, o) => Object.assign({ t: 'C', d, x, y, w, h, cf: 'N', c: 'F', ce: 'F', g: 4, dec: 0, u: '', txt: '', fm: 0 }, o);
const fosca = (d, x, y, w, h, o) => cela(d, x, y, w, h, Object.assign({ g: 0, c: CR, ce: SU }, o));
const ratlla = (y, c) => ({ t: 'L', x: 0, y, x2: 1000, y2: y, c: c || LN, g: 4 });
const tall = (x, y1, y2, c) => ({ t: 'L', x, y: y1, x2: x, y2, c: c || LN, g: 4 });
const lletra = (x, y, txt, c) => ({ t: 'T', x, y, w: 120, h: 50, c: c || SU, a: 'C', txt });
// tinta per a la de ple sol: negre pur sobre blanc, el màxim de contrast
const TI = '000000', TS = '41506A';
const sol = (d, y, h, o) => cela(d, 0, y, 1000, h, Object.assign({ g: 6, c: TI, ce: TS }, o));
window.DISSENYS.push(
  { nom: 'Brúixola', idea: 'Una brúixola de veritat: l’agulla assenyala cap on vas (rumb en graus), amb N, E, S i O; a sota el rumb, el vent, el vent de cara i cap on queda la sortida.',
    D: { fons: PI, peces: [
      { t: 'A', d: 99, x: 100, y: 20, w: 800, h: 480, mn: 0, mx: 360, a0: 0, sw: 360, g: 30, c: VR, op: 7 },
      lletra(440, 78, 'N', VR), lletra(440, 395, 'S'), lletra(700, 236, 'E'), lletra(180, 236, 'O'),
      fosca(88, 0, 510, 500, 170, { txt: 'Rumb' }),
      tall(500, 525, 665),
      fosca(99, 500, 510, 500, 170, { u: '°', txt: 'Graus' }),
      ratlla(685),
      fosca(71, 0, 690, 500, 150, { u: 'km/h', txt: 'Vent' }),
      fosca(72, 500, 690, 500, 150, { u: 'km/h', txt: 'Vent de cara' }),
      { t: 'B', d: 71, x: 30, y: 842, w: 440, h: 24, mn: 0, mx: 60, c: CE, dir: 0, op: 1 },
      { t: 'B', d: 72, x: 530, y: 842, w: 440, h: 24, mn: -40, mx: 40, c: VR, dir: 0, op: 1 },
      ratlla(880),
      fosca(90, 0, 884, 500, 116, { c: OR, txt: 'Cap a la sortida' }),
      fosca(0, 500, 884, 500, 116, { dec: 1, u: 'km/h', txt: 'Velocitat' }),
    ] } },
  { nom: 'Mirall', idea: 'Una rodona partida en dues meitats que pugen des de baix: a l’esquerra la potència i a la dreta les pulsacions, amb la cadència al mig.',
    D: { fons: PI, peces: [
      { t: 'A', d: 4, x: 20, y: 20, w: 960, h: 576, mn: 0, mx: 600, a0: -170, sw: 160, g: 45, c: OR, op: 23 },
      // la meitat dreta va de dalt a baix: amb el mínim i el màxim girats l'agulla puja des de baix
      { t: 'A', d: 8, x: 20, y: 20, w: 960, h: 576, mn: 200, mx: 60, a0: 10, sw: 160, g: 45, c: VR, op: 23 },
      { t: 'V', d: 4, x: 230, y: 150, w: 260, h: 105, c: OR, a: 'C', dec: 0 },
      { t: 'T', x: 300, y: 255, w: 120, h: 36, c: SU, a: 'C', txt: 'W' },
      { t: 'V', d: 8, x: 510, y: 150, w: 260, h: 105, c: VR, a: 'C', dec: 0 },
      { t: 'T', x: 580, y: 255, w: 120, h: 36, c: SU, a: 'C', txt: 'ppm' },
      { t: 'V', d: 11, x: 340, y: 345, w: 320, h: 105, c: CE, a: 'C', dec: 0 },
      { t: 'T', x: 420, y: 450, w: 160, h: 36, c: SU, a: 'C', txt: 'rpm' },
      fosca(26, 0, 610, 500, 190, { c: OR, u: '%', txt: '% FTP' }),
      tall(500, 625, 785),
      fosca(27, 500, 610, 500, 190, { c: VR, u: '%', txt: '% FC màx' }),
      ratlla(805),
      fosca(14, 0, 810, 500, 190, { txt: 'Temps' }),
      tall(500, 830, 985),
      fosca(13, 500, 810, 500, 190, { dec: 1, u: 'km', txt: 'Distància' }),
    ] } },
  { nom: 'Ple sol', idea: 'Per llegir-la amb el sol de cara a l’estiu: fons blanc, números negres enormes i només 4 dades.',
    D: { fons: 'FFFFFF', peces: [
      sol(0, 0, 250, { dec: 1, u: 'km/h', txt: 'Velocitat' }),
      sol(4, 250, 250, { u: 'W', txt: 'Potència 3 s' }),
      sol(8, 500, 250, { u: 'ppm', txt: 'Pulsacions' }),
      sol(14, 750, 250, { txt: 'Temps' }),
    ] } },
  { nom: 'Rodet', idea: 'Per entrenar a casa amb el rodet: sense velocitat ni GPS. Potència gran amb el color de la zona, % FTP, pulsacions, cadència, NP, IF, kJ i la volta.',
    D: { fons: PI, peces: [
      fosca(4, 0, 0, 1000, 280, { c: 'Z', u: 'W', txt: 'Potència 3 s' }),
      { t: 'Z', d: 4, x: 30, y: 285, w: 940, h: 35 },
      fosca(26, 0, 330, 333, 190, { c: 'Z', u: '%', txt: '% FTP' }),
      fosca(8, 333, 330, 334, 190, { c: 'Z', u: 'ppm', txt: 'Pulsacions' }),
      fosca(11, 667, 330, 333, 190, { c: CE, u: 'rpm', txt: 'Cadència' }),
      ratlla(525),
      fosca(40, 0, 530, 333, 170, { u: 'W', txt: 'NP' }),
      fosca(41, 333, 530, 334, 170, { dec: 2, txt: 'IF' }),
      fosca(43, 667, 530, 333, 170, { c: OR, u: 'kJ', txt: 'Energia' }),
      ratlla(705),
      fosca(29, 0, 710, 500, 145, { txt: 'Temps volta' }),
      tall(500, 725, 840),
      fosca(31, 500, 710, 500, 145, { u: 'W', txt: 'Potència volta' }),
      ratlla(860),
      fosca(14, 0, 864, 1000, 136, { txt: 'Temps' }),
    ] } },
  { nom: 'Llarga distància', idea: 'Per a les sortides de tot el dia: hora i hora d’arribada, distància, temps en moviment i mitjana, la bateria de l’Edge i la del canvi, i quant falta per a la posta.',
    D: { fons: PI, peces: [
      fosca(16, 0, 0, 500, 170, { txt: 'Hora' }),
      tall(500, 15, 155),
      fosca(82, 500, 0, 500, 170, { c: CE, txt: 'Arribada' }),
      ratlla(175),
      fosca(13, 0, 180, 1000, 205, { dec: 1, u: 'km', txt: 'Distància' }),
      ratlla(390),
      fosca(91, 0, 395, 500, 160, { txt: 'En moviment' }),
      tall(500, 410, 540),
      fosca(38, 500, 395, 500, 160, { dec: 1, u: 'km/h', txt: 'Mitjana' }),
      ratlla(560),
      fosca(21, 0, 565, 500, 165, { c: VE, u: '%', txt: 'Bateria' }),
      fosca(56, 500, 565, 500, 165, { c: VE, u: '%', txt: 'Bateria del canvi' }),
      { t: 'B', d: 21, x: 30, y: 735, w: 440, h: 30, mn: 0, mx: 100, c: VE, dir: 0, op: 1 },
      { t: 'B', d: 56, x: 530, y: 735, w: 440, h: 30, mn: 0, mx: 100, c: VE, dir: 0, op: 1 },
      ratlla(785),
      fosca(78, 0, 790, 500, 210, { c: OR, txt: 'Fins a la posta' }),
      tall(500, 805, 985),
      fosca(77, 500, 790, 500, 210, { c: OR, txt: 'Posta' }),
    ] } },
  { nom: 'Contrarellotge', idea: 'Cap baix i a fons: tres dades gegants (potència, velocitat mitjana i temps) i una barra de % FTP a sota per no passar-se.',
    D: { fons: PI, peces: [
      fosca(4, 0, 0, 1000, 320, { c: 'Z', u: 'W', txt: 'Potència 3 s' }),
      ratlla(325),
      fosca(1, 0, 330, 1000, 290, { dec: 1, u: 'km/h', txt: 'Velocitat mitjana' }),
      ratlla(625),
      fosca(14, 0, 630, 1000, 270, { txt: 'Temps' }),
      { t: 'T', x: 20, y: 912, w: 200, h: 34, c: SU, a: 'L', txt: '% FTP' },
      { t: 'B', d: 26, x: 20, y: 948, w: 960, h: 40, mn: 50, mx: 130, c: 'Z', dir: 0, op: 1 },
    ] } },
);
})();
// ---- 5 més (26/11/2026): Sol de colors, Dia ennuvolat, Volant de F1, Pantalla de zona, Marcador
// Les de sol i núvol fan servir colors purs de la pantalla de 64 colors (00/55/AA/FF), que no fan trama.
(function () {
const OR = 'FFA82E', CR = 'F6EFE2', SU = 'B9B2A5', PI = '1E2A3B';
const LN = '41506A', CE = '35A7E8';
const cela = (d, x, y, w, h, o) => Object.assign({ t: 'C', d, x, y, w, h, cf: 'N', c: 'F', ce: 'F', g: 4, dec: 0, u: '', txt: '', fm: 0 }, o);
const fosca = (d, x, y, w, h, o) => cela(d, x, y, w, h, Object.assign({ g: 0, c: CR, ce: SU }, o));
const ratlla = (y, c, g) => ({ t: 'L', x: 0, y, x2: 1000, y2: y, c: c || LN, g: g || 4 });
const tall = (x, y1, y2, c) => ({ t: 'L', x, y: y1, x2: x, y2, c: c || LN, g: 4 });
const bloc = (d, x, y, w, h, cf, txt, u, dec) => cela(d, x, y, w, h, { cf, c: 'F', ce: 'F', g: 0, u: u || '', txt, dec: dec || 0 });
const nuvol = (d, x, y, w, h, c, txt, u, dec) => fosca(d, x, y, w, h, { c, ce: 'FFFFFF', u: u || '', txt, dec: dec || 0 });
// llums de canvi del volant: s'encenen d'una en una amb el % de l'FTP (de 50 a 150)
const LLUM = ['00FF00', '00FF00', '00FF00', '00FF00', 'FFFF00', 'FFFF00', 'FFFF00', 'FF0000', 'FF0000', 'FF0000'];
const llums = LLUM.map((c, i) => ({ t: 'B', d: 26, x: 15 + i * 98, y: 10, w: 84, h: 70, mn: 50 + i * 10, mx: 60 + i * 10, c, dir: 1, op: 1 }));
const AM = 'FFAA00';
const caixa = (x, y, w, h) => ({ t: 'R', x, y, w, h, c: LN, g: 6, r: 10 });
const rotul = (x, y, w, txt) => ({ t: 'T', x, y, w, h: 40, c: SU, a: 'C', txt });
const xifra = (d, x, y, w, h, dec) => ({ t: 'V', d, x, y, w, h, c: AM, a: 'C', dec: dec || 0 });
window.DISSENYS.push(
  { nom: 'Sol de colors', idea: 'Per al sol fort: fons blanc i les dades dins de blocs de colors purs (blau, vermell, verd, groc, taronja), que la pantalla pinta nets i sense trama.',
    D: { fons: 'FFFFFF', peces: [
      bloc(0, 0, 0, 1000, 260, '0000FF', 'Velocitat', 'km/h', 1),
      bloc(4, 0, 268, 496, 240, 'FF0000', 'Potència 3 s', 'W'),
      bloc(8, 504, 268, 496, 240, '00AA00', 'Pulsacions', 'ppm'),
      bloc(11, 0, 516, 496, 240, 'FFFF00', 'Cadència', 'rpm'),
      bloc(20, 504, 516, 496, 240, 'FF5500', 'Pendent', '%', 1),
      cela(14, 0, 764, 1000, 236, { c: '000000', ce: '000000', g: 6, txt: 'Temps' }),
    ] } },
  { nom: 'Dia ennuvolat', idea: 'Per quan el cel és tapat i la pantalla es veu apagada: fons fosc i números gruixuts en groc, cian i blanc purs, els que més brillen amb poca llum. Només 5 dades.',
    D: { fons: PI, peces: [
      nuvol(0, 0, 0, 1000, 270, 'FFFF00', 'Velocitat', 'km/h', 1),
      ratlla(275, LN, 6),
      nuvol(4, 0, 280, 500, 245, '00FFFF', 'Potència 3 s', 'W'),
      tall(500, 295, 510),
      nuvol(8, 500, 280, 500, 245, 'FFFFFF', 'Pulsacions', 'ppm'),
      ratlla(530, LN, 6),
      nuvol(14, 0, 535, 1000, 235, 'FFFFFF', 'Temps'),
      ratlla(775, LN, 6),
      nuvol(13, 0, 780, 1000, 220, '00FF00', 'Distància', 'km', 1),
    ] } },
  { nom: 'Volant de F1', idea: 'Com el volant d’un Fórmula 1: a dalt 10 llums que s’encenen de verd a vermell amb la potència (% FTP), al mig el pinyó gegant com si fos la marxa, i al voltant velocitat, cadència, potència i pulsacions.',
    D: { fons: PI, peces: [
      ...llums,
      { t: 'R', x: 330, y: 105, w: 340, h: 300, c: OR, g: 6, r: 20 },
      { t: 'V', d: 55, x: 345, y: 120, w: 310, h: 270, c: OR, a: 'C', dec: 0 },
      { t: 'T', x: 330, y: 410, w: 340, h: 40, c: OR, a: 'C', txt: 'Marxa' },
      { t: 'V', d: 0, x: 10, y: 115, w: 310, h: 125, c: CR, a: 'C', dec: 1 },
      { t: 'T', x: 10, y: 240, w: 310, h: 36, c: SU, a: 'C', txt: 'km/h' },
      { t: 'V', d: 11, x: 680, y: 115, w: 310, h: 125, c: CE, a: 'C', dec: 0 },
      { t: 'T', x: 680, y: 240, w: 310, h: 36, c: SU, a: 'C', txt: 'rpm' },
      { t: 'V', d: 4, x: 10, y: 290, w: 310, h: 115, c: 'Z', a: 'C', dec: 0 },
      { t: 'T', x: 10, y: 405, w: 310, h: 36, c: SU, a: 'C', txt: 'W' },
      { t: 'V', d: 8, x: 680, y: 290, w: 310, h: 115, c: 'Z', a: 'C', dec: 0 },
      { t: 'T', x: 680, y: 405, w: 310, h: 36, c: SU, a: 'C', txt: 'ppm' },
      { t: 'Z', d: 4, x: 30, y: 465, w: 940, h: 35 },
      fosca(29, 0, 515, 500, 175, { txt: 'Temps volta' }),
      tall(500, 530, 675),
      fosca(31, 500, 515, 500, 175, { u: 'W', txt: 'Potència volta' }),
      ratlla(695),
      fosca(26, 0, 700, 333, 150, { c: 'Z', u: '%', txt: '% FTP' }),
      fosca(23, 333, 700, 334, 150, { txt: 'Combinació' }),
      fosca(20, 667, 700, 333, 150, { dec: 1, u: '%', txt: 'Pendent' }),
      ratlla(855),
      fosca(14, 0, 860, 500, 140, { txt: 'Temps' }),
      tall(500, 875, 985),
      fosca(13, 500, 860, 500, 140, { dec: 1, u: 'km', txt: 'Distància' }),
    ] } },
  { nom: 'Pantalla de zona', idea: 'Tota la meitat de dalt es pinta del color de la zona de potència, amb el número a sobre: d’un cop d’ull, sense llegir res, saps on vas. Les pulsacions també es pinten amb la seva zona.',
    D: { fons: PI, peces: [
      cela(4, 0, 0, 1000, 500, { cf: 'Z', c: 'F', ce: 'F', g: 0, u: 'W', txt: 'Potència 3 s' }),
      { t: 'Z', d: 4, x: 30, y: 512, w: 940, h: 40 },
      fosca(24, 0, 560, 333, 170, { c: 'Z', txt: 'Zona' }),
      fosca(26, 333, 560, 334, 170, { c: 'Z', u: '%', txt: '% FTP' }),
      fosca(6, 667, 560, 333, 170, { u: 'W', txt: 'Mitjana' }),
      ratlla(735),
      cela(8, 0, 740, 500, 135, { cf: 'Z', c: 'F', ce: 'F', g: 0, u: 'ppm', txt: 'Pulsacions' }),
      fosca(11, 500, 740, 500, 135, { u: 'rpm', txt: 'Cadència' }),
      ratlla(880),
      fosca(14, 0, 884, 500, 116, { txt: 'Temps' }),
      tall(500, 895, 990),
      fosca(13, 500, 884, 500, 116, { dec: 1, u: 'km', txt: 'Distància' }),
    ] } },
  { nom: 'Marcador', idea: 'Com el marcador d’un estadi: números gegants de color ambre dins de caixes, «ARA» contra «MITJANA» de la potència i de la velocitat, i el crono a sota.',
    D: { fons: PI, peces: [
      rotul(0, 5, 1000, 'POTÈNCIA'),
      caixa(15, 50, 475, 200), caixa(510, 50, 475, 200),
      xifra(4, 30, 65, 445, 170), xifra(6, 525, 65, 445, 170),
      rotul(15, 252, 475, 'ARA'), rotul(510, 252, 475, 'MITJANA'),
      rotul(0, 300, 1000, 'VELOCITAT'),
      caixa(15, 345, 475, 200), caixa(510, 345, 475, 200),
      xifra(0, 30, 360, 445, 170, 1), xifra(1, 525, 360, 445, 170, 1),
      rotul(15, 547, 475, 'ARA'), rotul(510, 547, 475, 'MITJANA'),
      rotul(0, 595, 1000, 'CRONO'),
      caixa(15, 640, 970, 230),
      xifra(14, 40, 655, 920, 200),
      fosca(13, 0, 878, 500, 122, { c: AM, dec: 1, u: 'km', txt: 'Distància' }),
      tall(500, 890, 990),
      fosca(8, 500, 878, 500, 122, { c: 'Z', u: 'ppm', txt: 'Pulsacions' }),
    ] } },
);
})();
// ---- Dos rellotges (27/11/2026): com la foto de l'usuari, fons blanc amb la velocitat i les pulsacions en arcs
(function () {
const TI = '000000', NO = '555555', BC = '00AAFF';
const clara = (d, x, y, w, h, o) => Object.assign({ t: 'C', d, x, y, w, h, cf: 'N', c: TI, ce: NO, g: 0, dec: 0, u: '', txt: '', fm: 0 }, o);
window.DISSENYS.push(
  { nom: 'Dos rellotges', idea: 'Fons blanc: a dalt el rellotge de velocitat (blau cel, amb números i la marca de la mitjana) i el crono; al mig distància, cadència i hora; a sota un arc ample de pulsacions amb els colors de les zones; i pendent, altitud i desnivell.',
    D: { fons: 'FFFFFF', peces: [
      { t: 'A', d: 0, x: 30, y: 20, w: 940, h: 560, mn: 0, mx: 90, a0: -120, sw: 240, g: 38, c: BC, op: 389 },
      { t: 'T', x: 790, y: 5, w: 200, h: 32, c: NO, a: 'R', txt: 'Bateria' },
      { t: 'V', d: 21, x: 790, y: 36, w: 200, h: 44, c: NO, a: 'R', dec: 0 },
      { t: 'V', d: 1, x: 250, y: 165, w: 170, h: 50, c: NO, a: 'C', dec: 1 },
      { t: 'T', x: 400, y: 190, w: 200, h: 40, c: NO, a: 'C', txt: 'km/h' },
      { t: 'V', d: 0, x: 270, y: 228, w: 460, h: 125, c: TI, a: 'C', dec: 1 },
      { t: 'V', d: 14, x: 300, y: 355, w: 400, h: 70, c: NO, a: 'C', dec: 0 },
      clara(13, 0, 455, 333, 150, { dec: 2, u: 'km', txt: 'Distància' }),
      clara(11, 333, 455, 334, 150, { u: 'rpm', txt: 'Cadència' }),
      clara(16, 667, 455, 333, 150, { txt: 'Hora' }),
      // arc ample de pulsacions: part d'una rodona gran amb el centre a sota de la pantalla
      { t: 'A', d: 8, x: -150, y: 615, w: 1300, h: 780, mn: 0, mx: 200, a0: -44, sw: 88, g: 24, c: BC, op: 136 },
      { t: 'A', d: 8, x: -150, y: 615, w: 1300, h: 780, mn: 0, mx: 200, a0: -44, sw: 88, g: 10, c: BC, op: 0 },
      clara(27, 0, 770, 333, 105, { u: '%', txt: '% FC màx', mv: 5, ml: 1 }),
      clara(8, 333, 700, 334, 175, { u: 'ppm', txt: 'Pulsacions' }),
      clara(9, 667, 770, 333, 105, { u: 'ppm', txt: 'FC mitjana', mv: 5, ml: 1 }),
      clara(20, 0, 875, 333, 125, { u: '%', txt: 'Pendent' }),
      clara(17, 333, 875, 334, 125, { u: 'm', txt: 'Altitud' }),
      clara(18, 667, 875, 333, 125, { u: 'm', txt: 'Desnivell +' }),
    ] } },
);
})();
// ---- Velocímetre clar (27/11/2026): com la segona foto de l'usuari, fons blanc i velocímetre de segments verd-vermell amb agulla
(function () {
const TI = '000000', NO = '555555', LI = '9AA3AE', AG = 'AA0000';
const clara = (d, x, y, w, h, o) => Object.assign({ t: 'C', d, x, y, w, h, cf: 'N', c: TI, ce: NO, g: 0, dec: 0, u: '', txt: '', fm: 0 }, o);
const vora = (d, x, y, w, h, o) => clara(d, x, y, w, h, Object.assign({ g: 3, ce: LI, ml: 1 }, o));
// cobertura del GPS: 4 barretes que s'encenen d'una en una (0-4)
const gps = [0, 1, 2, 3].map(i => ({ t: 'B', d: 22, x: 845 + i * 37, y: 70 - 14 - i * 12, w: 28, h: 14 + i * 12, mn: i, mx: i + 1, c: TI, dir: 1, op: 1 }));
window.DISSENYS.push(
  { nom: 'Velocímetre clar', idea: 'Fons blanc: a dalt bateria, hora i GPS; la potència de 3 s, l’actual i la màxima; un velocímetre de segments de verd a vermell amb agulla; el crono gran amb el Training Effect, la franja de zones i, a sota, cadència, distància, pulsacions, desnivells i altitud.',
    D: { fons: 'FFFFFF', peces: [
      clara(21, 0, 0, 300, 85, { u: '%', txt: 'Bateria', ml: 1 }),
      clara(16, 300, 0, 400, 85, { txt: 'Hora', ml: 1 }),
      { t: 'T', x: 840, y: 2, w: 155, h: 30, c: NO, a: 'C', txt: 'GPS' },
      ...gps,
      { t: 'L', x: 0, y: 88, x2: 1000, y2: 88, c: LI, g: 3 },
      vora(4, 0, 90, 333, 115, { u: 'W', txt: 'Potència 3 s' }),
      vora(3, 333, 90, 334, 115, { u: 'W', txt: 'Potència' }),
      vora(7, 667, 90, 333, 115, { u: 'W', txt: 'Potència màx' }),
      { t: 'A', d: 0, x: 60, y: 210, w: 880, h: 490, mn: 0, mx: 90, a0: -130, sw: 260, g: 30, c: AG, op: 211 },
      { t: 'T', x: 400, y: 370, w: 200, h: 40, c: NO, a: 'C', txt: 'km/h' },
      { t: 'V', d: 0, x: 330, y: 468, w: 340, h: 110, c: TI, a: 'C', dec: 1 },
      { t: 'R', x: 15, y: 612, w: 805, h: 112, c: TI, g: 4, r: 30 },
      { t: 'V', d: 14, x: 40, y: 619, w: 755, h: 98, c: TI, a: 'C', dec: 0 },
      { t: 'R', x: 832, y: 631, w: 153, h: 74, c: TI, g: 3, r: 30 },
      { t: 'T', x: 840, y: 649, w: 50, h: 38, c: NO, a: 'C', txt: 'TE' },
      { t: 'V', d: 97, x: 885, y: 641, w: 92, h: 56, c: TI, a: 'C', dec: 1 },
      { t: 'Z', d: 4, x: 0, y: 734, w: 1000, h: 24 },
      vora(11, 0, 764, 333, 118, { u: 'rpm', txt: 'Cadència' }),
      vora(13, 333, 764, 334, 118, { dec: 2, u: 'km', txt: 'Distància' }),
      vora(8, 667, 764, 333, 118, { u: 'ppm', txt: 'Pulsacions' }),
      vora(18, 0, 882, 333, 118, { u: 'm', txt: 'Desnivell +' }),
      vora(17, 333, 882, 334, 118, { u: 'm', txt: 'Altitud' }),
      vora(19, 667, 882, 333, 118, { u: 'm', txt: 'Desnivell -' }),
    ] } },
);
})();
// ---- Cinc rellotges (27/11/2026): com la tercera foto, velocitat gran al mig, potència i cadència als costats, mitjana i pulsacions a sota i targetes
(function () {
const CR = 'F6EFE2', SU = 'B9B2A5', PI = '1E2A3B', TG = '27354A', VR = 'F0281E', VE = '22B14C';
// rellotge amb agulla i el tram final vermell (un segon arc curt sempre ple: la bateria sempre és entre 0 i 1)
const rell = (d, x, y, w, h, mn, mx, a0, sw, g, op) => [
  { t: 'A', d, x, y, w, h, mn, mx, a0, sw, g, c: CR, op: op || 7 },
  { t: 'A', d: 21, x, y, w, h, mn: 0, mx: 1, a0: a0 + sw * 0.82, sw: sw * 0.18, g: Math.max(4, g / 3), c: VR, op: 0 },
];
const val = (d, x, y, w, h, dec) => ({ t: 'V', d, x, y, w, h, c: CR, a: 'C', dec: dec || 0 });
const txt = (x, y, w, h, t, c, a) => ({ t: 'T', x, y, w, h, c: c || SU, a: a || 'C', txt: t });
const targ = (x, y, w, h) => ({ t: 'R', x, y, w, h, c: TG, g: 0, r: 14 });
const cel = (d, x, y, w, h, o) => Object.assign({ t: 'C', d, x, y, w, h, cf: 'N', c: CR, ce: SU, g: 0, dec: 0, u: '', txt: '', fm: 0, ml: 1 }, o);
window.DISSENYS.push(
  { nom: 'Cinc rellotges', idea: 'Com un tauler de cotxe: la velocitat en un rellotge gran al mig, la potència i la cadència en dos de petits als costats, la mitjana i les pulsacions a sota, i dues files de targetes amb distància, desnivell, pendent, crono i velocitat màxima.',
    D: { fons: PI, peces: [
      val(16, 10, 5, 260, 75),
      { t: 'R', x: 830, y: 12, w: 150, h: 60, c: VE, g: 4, r: 10 },
      val(21, 840, 17, 130, 50),
      txt(10, 85, 300, 30, 'Plat', SU, 'L'), val(54, 10, 112, 120, 70),
      txt(690, 85, 300, 30, 'Pinyó', SU, 'R'), val(55, 870, 112, 120, 70),
      // petits dels costats (primer, perquè el gran quedi a sobre)
      ...rell(4, 0, 210, 300, 180, 0, 600, -160, 150, 14, 1),
      val(4, 30, 260, 170, 70), txt(30, 330, 170, 30, 'W', CR),
      txt(0, 400, 300, 30, 'Potència 3 s', SU, 'L'),
      ...rell(11, 700, 210, 300, 180, 0, 130, 10, 150, 14, 1),
      val(11, 800, 260, 170, 70), txt(800, 330, 170, 30, 'rpm', CR),
      txt(700, 400, 300, 30, 'Cadència', SU, 'R'),
      // gran de la velocitat
      ...rell(0, 165, 120, 670, 402, 0, 70, -140, 280, 22),
      val(0, 300, 330, 400, 125, 1), txt(400, 452, 200, 34, 'km/h', CR), txt(400, 486, 200, 28, 'Velocitat'),
      // mitjana i pulsacions
      ...rell(1, 90, 540, 320, 192, 0, 50, -135, 270, 10),
      val(1, 160, 648, 180, 62, 1), txt(160, 706, 180, 28, 'km/h', CR), txt(90, 734, 320, 28, 'Mitjana'),
      ...rell(8, 590, 540, 320, 192, 60, 200, -135, 270, 10),
      val(8, 660, 648, 180, 62), txt(660, 706, 180, 28, 'ppm', CR), txt(590, 734, 320, 28, 'Pulsacions'),
      // targetes
      targ(10, 768, 320, 112), targ(340, 768, 320, 112), targ(670, 768, 320, 112),
      cel(13, 10, 768, 320, 92, { dec: 1, txt: 'Distància km' }),
      { t: 'B', d: 13, x: 40, y: 858, w: 260, h: 12, mn: 0, mx: 100, c: SU, dir: 0, op: 1 },
      cel(18, 340, 768, 320, 92, { txt: 'Desnivell + m' }),
      { t: 'B', d: 18, x: 370, y: 858, w: 260, h: 12, mn: 0, mx: 2000, c: SU, dir: 0, op: 1 },
      cel(20, 670, 768, 320, 92, { dec: 1, txt: 'Pendent %' }),
      { t: 'B', d: 20, x: 700, y: 858, w: 260, h: 12, mn: 0, mx: 15, c: VR, dir: 0, op: 1 },
      targ(10, 890, 980, 100),
      cel(13, 10, 890, 326, 100, { dec: 1, txt: 'Distància km' }),
      { t: 'L', x: 336, y: 905, x2: 336, y2: 975, c: '41506A', g: 3 },
      cel(14, 336, 890, 328, 100, { txt: 'Crono' }),
      { t: 'L', x: 664, y: 905, x2: 664, y2: 975, c: '41506A', g: 3 },
      cel(2, 664, 890, 326, 100, { dec: 1, txt: 'Vel. màx km/h' }),
    ] } },  // bandes diagonals fosques amb una franja turquesa (fons fet amb linies gruixudes)
  { D: { fons: '141619', peces: [
      { t: 'L', bg: 1, x: -400, y: -59, x2: 1400, y2: 684, c: '2A2C30', g: 417 },
      { t: 'L', bg: 1, x: -400, y: 22, x2: 1400, y2: 765, c: '45484D', g: 8 },
      { t: 'L', bg: 1, x: -400, y: -303, x2: 1400, y2: 537, c: '0B0C0E', g: 83 },
      { t: 'L', bg: 1, x: -400, y: -336, x2: 1400, y2: 474, c: '33363A', g: 36 },
      { t: 'L', bg: 1, x: -400, y: -368, x2: 1400, y2: 442, c: '13A08F', g: 64 },
      { t: 'L', bg: 1, x: -400, y: -405, x2: 1400, y2: 381, c: '3A3D42', g: 47 },
      { t: 'L', bg: 1, x: -400, y: -455, x2: 1400, y2: 323, c: '0B0C0E', g: 31 },
      { t: 'L', bg: 1, x: -400, y: -489, x2: 1400, y2: 276, c: '2E3034', g: 42 },
      { t: 'C', d: 0, x: 0, y: 300, w: 1000, h: 260, cf: 'N', c: 'FFFFFF', ce: '13A08F', g: 0, fm: 0, dec: 1, mv: 9, ml: 0, u: 'km/h', txt: 'Velocitat' },
      { t: 'C', d: 3, x: 0, y: 560, w: 500, h: 220, cf: 'N', c: 'FFFFFF', ce: '13A08F', g: 0, fm: 0, dec: 0, mv: 0, ml: 0, u: 'W', txt: 'Potència' },
      { t: 'C', d: 8, x: 500, y: 560, w: 500, h: 220, cf: 'N', c: 'FFFFFF', ce: '13A08F', g: 0, fm: 0, dec: 0, mv: 0, ml: 0, u: 'ppm', txt: 'Pulsacions' },
      { t: 'C', d: 13, x: 0, y: 780, w: 500, h: 220, cf: 'N', c: 'FFFFFF', ce: '13A08F', g: 0, fm: 0, dec: 2, mv: 0, ml: 0, u: 'km', txt: 'Distància' },
      { t: 'C', d: 14, x: 500, y: 780, w: 500, h: 220, cf: 'N', c: 'FFFFFF', ce: '13A08F', g: 0, fm: 0, dec: 0, mv: 0, ml: 0, u: '', txt: 'Temps' },
    ] } },
  // mitja pantalla i un terç (1/12/2026): a l'Edge, el camp va en una pantalla de 2 o 3 camps (zona = % de l'alçada)
  { D: { fons: PI, zona: 50, peces: [
      cel(0, 0, 0, 500, 333, { g: 4, dec: 1, u: 'km/h', txt: 'Velocitat' }),
      cel(13, 500, 0, 500, 333, { g: 4, dec: 2, u: 'km', txt: 'Distància' }),
      cel(1, 0, 333, 500, 334, { g: 4, dec: 1, u: 'km/h', txt: 'Velocitat mitjana' }),
      cel(8, 500, 333, 500, 334, { g: 4, c: 'Z', u: 'ppm', txt: 'Pulsacions' }),
      cel(14, 0, 667, 500, 333, { g: 4, txt: 'Temps' }),
      cel(20, 500, 667, 500, 333, { g: 4, c: 'FFA82E', dec: 1, u: '%', txt: 'Pendent' }),
    ] } },
  { D: { fons: PI, zona: 50, peces: [
      cel(0, 15, 20, 478, 470, { cf: TG, c: CR, ce: SU, g: 0, fm: 3, dec: 1, u: 'km/h', txt: 'Velocitat' }),
      cel(4, 507, 20, 478, 470, { cf: TG, c: 'Z', ce: SU, g: 0, fm: 3, u: 'W', txt: 'Potència 3 s' }),
      cel(13, 15, 510, 478, 470, { cf: TG, c: CR, ce: SU, g: 0, fm: 3, dec: 1, u: 'km', txt: 'Distància' }),
      cel(8, 507, 510, 478, 470, { cf: TG, c: 'Z', ce: SU, g: 0, fm: 3, u: 'ppm', txt: 'Pulsacions' }),
    ] } },
  { D: { fons: PI, zona: 33, peces: [
      cel(0, 0, 0, 333, 1000, { ce: SU, dec: 1, u: 'km/h', txt: 'Velocitat' }),
      cel(4, 333, 0, 334, 1000, { cf: 'Z', c: 'F', ce: 'F', u: 'W', txt: 'Potència 3 s' }),
      cel(8, 667, 0, 333, 1000, { c: 'Z', ce: SU, u: 'ppm', txt: 'Pulsacions' }),
    ] } },
);
})();
// ---- rellotges rodons (6/12/2026): 20 esferes, tot dins del cercle i lluny dels cantons.
// Pensades per llegir-les d'un cop d'ull: poques dades grosses, o moltes en un sol camp
// (els rellotges només deixen posar uns 2 camps Connect IQ per activitat).
(function () {
const OR = 'FFA82E', CR = 'F6EFE2', SU = 'B9B2A5', TG = '27354A', PI = '1E2A3B', LI = '41506A';
const CY = '00D1FF', MG = 'FF4FA0', LM = 'B5E61D', GR = 'FFD200', VR = '22B14C', VM = 'F0281E';
const cela = (d, x, y, w, h, o) => Object.assign({ t: 'C', d, x, y, w, h, cf: 'N', c: CR, ce: SU, g: 0, dec: 0, u: '', txt: '', fm: 0 }, o);
const V = (d, x, y, w, h, c, dec) => ({ t: 'V', d, x, y, w, h, c, a: 'C', dec: dec || 0 });
const T = (txt, x, y, w, h, c) => ({ t: 'T', x, y, w, h, c, a: 'C', txt });
const A = (d, x, mn, mx, a0, sw, g, c, op) => ({ t: 'A', d, x, y: x, w: 1000 - 2 * x, h: 1000 - 2 * x, mn, mx, a0, sw, g, c, op });
const L = (x, y, x2, y2, c, g) => ({ t: 'L', x, y, x2, y2, c, g });
window.DISSENYS.push(
  // 1. velocímetre de bici
  { rod: true, D: { fons: PI, peces: [
      A(0, 30, 0, 60, -135, 270, 55, OR, 293),
      V(0, 220, 250, 560, 260, CR, 1), T('km/h', 380, 505, 240, 60, SU),
      cela(8, 120, 590, 380, 190, { c: 'Z', u: 'ppm', txt: 'Pulsacions' }),
      cela(13, 500, 590, 380, 190, { dec: 1, u: 'km', txt: 'Distància' }),
      V(14, 320, 790, 360, 110, OR),
    ] } },
  // 2. anell de pulsacions
  { rod: true, D: { fons: PI, peces: [
      A(8, 25, 90, 190, -150, 300, 60, 'Z', 41),
      V(8, 230, 230, 540, 300, 'Z'), T('ppm', 380, 520, 240, 60, SU),
      { t: 'Z', d: 8, x: 260, y: 600, w: 480, h: 34 },
      cela(14, 140, 660, 360, 180, { txt: 'Temps' }),
      cela(13, 500, 660, 360, 180, { dec: 1, u: 'km', txt: 'Distància' }),
    ] } },
  // 3. quatre dades en creu
  { rod: true, D: { fons: PI, peces: [
      cela(0, 220, 90, 560, 280, { dec: 1, u: 'km/h', txt: 'Velocitat' }),
      cela(8, 70, 380, 430, 260, { c: 'Z', u: 'ppm', txt: 'Pulsacions' }),
      cela(3, 500, 380, 430, 260, { c: 'Z', u: 'W', txt: 'Potència' }),
      cela(14, 220, 650, 560, 260, { c: OR, txt: 'Temps' }),
      L(70, 375, 930, 375, OR, 6), L(70, 645, 930, 645, OR, 6), L(500, 385, 500, 635, OR, 6),
    ] } },
  // 4. leds de potència
  { rod: true, D: { fons: PI, peces: [
      A(4, 25, 0, 400, -135, 270, 75, OR, 81),
      T('W 3s', 350, 165, 300, 60, SU), V(4, 220, 250, 560, 280, 'Z'),
      cela(0, 120, 570, 380, 200, { dec: 1, u: 'km/h', txt: 'Velocitat' }),
      cela(8, 500, 570, 380, 200, { c: 'Z', u: 'ppm', txt: 'Pulsacions' }),
      V(14, 320, 790, 360, 110, CR),
    ] } },
  // 5. ritme gran (córrer), amb un anell fi de pulsacions
  { rod: true, D: { fons: PI, peces: [
      A(8, 20, 90, 190, -140, 280, 28, 'Z', 41),
      T('RITME', 350, 115, 300, 55, SU), V(100, 120, 195, 760, 330, CR), T('/km', 400, 530, 200, 55, OR),
      L(150, 610, 850, 610, LI, 4),
      cela(13, 120, 620, 380, 200, { dec: 2, u: 'km', txt: 'Distància' }),
      cela(8, 500, 620, 380, 200, { c: 'Z', u: 'ppm', txt: 'Pulsacions' }),
      V(14, 330, 830, 340, 100, OR),
    ] } },
  // 6. mínima: tres dades gegants i cap nom
  { rod: true, D: { fons: PI, peces: [
      V(100, 150, 90, 700, 260, CR), L(120, 360, 880, 360, OR, 6),
      V(8, 80, 375, 840, 250, 'Z'), L(120, 640, 880, 640, OR, 6),
      V(14, 150, 655, 700, 250, CR),
    ] } },
  // 7. onze dades en un sol camp (com els camps «dotze dades» que més es baixen)
  { rod: true, D: { fons: PI, peces: [
      cela(14, 280, 70, 440, 140, { txt: 'Temps', pe: 4 }),
      cela(100, 80, 215, 280, 185, { c: OR, txt: 'Ritme', pe: 4 }), cela(8, 360, 215, 280, 185, { c: 'Z', txt: 'Pulsacions', pe: 4 }),
      cela(11, 640, 215, 280, 185, { txt: 'Cadència', pe: 4 }),
      cela(101, 30, 405, 330, 190, { txt: 'Ritme mitjà', pe: 4 }), cela(9, 360, 405, 280, 190, { txt: 'FC mitjana', pe: 4 }),
      cela(18, 640, 405, 330, 190, { txt: 'Desnivell +', pe: 4 }),
      cela(102, 80, 600, 280, 185, { c: OR, txt: 'Ritme volta', pe: 4 }), cela(28, 360, 600, 280, 185, { txt: 'Volta', pe: 4 }),
      cela(16, 640, 600, 280, 185, { txt: 'Hora', pe: 4 }),
      cela(13, 280, 790, 440, 140, { dec: 2, txt: 'Distància', pe: 4 }),
      L(150, 212, 850, 212, LI, 3), L(60, 402, 940, 402, LI, 3), L(60, 597, 940, 597, LI, 3), L(150, 787, 850, 787, LI, 3),
      L(360, 225, 360, 775, LI, 3), L(640, 225, 640, 775, LI, 3),
    ] } },
  // 8. zones de pulsacions
  { rod: true, D: { fons: PI, peces: [
      A(8, 25, 90, 190, -135, 270, 80, 'Z', 25),
      T('ZONA', 380, 190, 240, 50, SU), V(25, 400, 240, 200, 110, 'Z'),
      V(8, 200, 350, 600, 300, 'Z'), T('ppm', 400, 640, 200, 55, SU),
      cela(27, 230, 700, 270, 170, { u: '%', txt: '% FC màx' }),
      cela(14, 500, 700, 270, 170, { txt: 'Temps' }),
    ] } },
  // 9. neó
  { rod: true, D: { fons: PI, peces: [
      { t: 'O', x: 30, y: 30, w: 940, h: 940, c: CY, g: 6 }, { t: 'O', x: 60, y: 60, w: 880, h: 880, c: MG, g: 3 },
      T('RITME', 380, 140, 240, 50, CY), V(100, 250, 185, 500, 190, CY),
      T('PPM', 220, 400, 200, 45, MG), V(8, 160, 440, 330, 170, MG),
      T('KM', 580, 400, 200, 45, LM), V(13, 510, 440, 330, 170, LM, 2),
      V(14, 280, 660, 440, 150, GR), T('TEMPS', 380, 810, 240, 45, GR),
    ] } },
  // 10. cadència de cursa amb semàfor
  { rod: true, D: { fons: PI, peces: [
      A(11, 25, 140, 200, -135, 270, 70, OR, 81),
      T('Cadència', 330, 190, 340, 55, SU), V(11, 220, 250, 560, 270, CR), T('spm', 400, 515, 200, 55, OR),
      cela(100, 120, 590, 380, 190, { u: '/km', txt: 'Ritme' }),
      cela(8, 500, 590, 380, 190, { c: 'Z', u: 'ppm', txt: 'Pulsacions' }),
      V(14, 330, 800, 340, 100, OR),
    ] } },
  // 11. sèries: tot de la volta
  { rod: true, D: { fons: PI, peces: [
      { t: 'R', x: 0, y: 0, w: 1000, h: 230, c: OR, g: 0, r: 0 },
      T('VOLTA', 330, 45, 340, 55, PI), V(28, 400, 95, 200, 125, PI),
      cela(102, 60, 240, 880, 300, { u: '/km', txt: 'Ritme volta' }),
      cela(29, 80, 545, 420, 195, { txt: 'Temps volta' }),
      cela(30, 500, 545, 420, 195, { dec: 2, u: 'km', txt: 'Distància volta' }),
      cela(103, 200, 745, 600, 185, { c: OR, u: '/km', txt: 'Volta anterior' }),
      L(80, 540, 920, 540, LI, 4), L(500, 550, 500, 735, LI, 4), L(140, 742, 860, 742, LI, 4),
    ] } },
  // 12. muntanya i trail
  { rod: true, D: { fons: PI, peces: [
      T('Altitud', 330, 90, 340, 55, SU), V(17, 200, 140, 600, 220, CR), T('m', 450, 355, 100, 50, SU),
      cela(18, 70, 420, 430, 220, { c: OR, u: 'm', txt: 'Desnivell +' }),
      cela(20, 500, 420, 430, 220, { dec: 1, u: '%', txt: 'Pendent' }),
      { t: 'B', d: 20, x: 120, y: 650, w: 760, h: 40, mn: -15, mx: 15, c: OR, dir: 0, op: 1 },
      cela(8, 170, 710, 330, 200, { c: 'Z', u: 'ppm', txt: 'Pulsacions' }),
      cela(14, 500, 710, 330, 200, { txt: 'Temps' }),
    ] } },
  // 13. potència de bici amb agulla
  { rod: true, D: { fons: PI, peces: [
      A(26, 25, 0, 150, -135, 270, 60, 'Z', 41),
      T('W 3s', 380, 160, 240, 55, SU), V(4, 220, 240, 560, 280, 'Z'),
      { t: 'Z', d: 4, x: 260, y: 530, w: 480, h: 34 },
      cela(11, 120, 590, 380, 190, { u: 'rpm', txt: 'Cadència' }),
      cela(0, 500, 590, 380, 190, { dec: 1, u: 'km/h', txt: 'Velocitat' }),
      V(14, 330, 800, 340, 100, OR),
    ] } },
  // 14. ple sol: fons blanc i números negres
  { rod: true, D: { fons: 'FFFFFF', peces: [
      cela(100, 150, 80, 700, 290, { c: 'F', ce: '6B6B6B', u: '/km', txt: 'Ritme' }),
      L(60, 380, 940, 380, '000000', 8),
      cela(8, 60, 390, 440, 260, { c: 'F', ce: '6B6B6B', u: 'ppm', txt: 'Pulsacions' }),
      cela(13, 500, 390, 440, 260, { c: 'F', ce: '6B6B6B', dec: 2, u: 'km', txt: 'Distància' }),
      L(500, 390, 500, 650, '000000', 8), L(60, 655, 940, 655, '000000', 8),
      cela(14, 200, 665, 600, 260, { c: 'F', ce: '6B6B6B', txt: 'Temps' }),
    ] } },
  // 15. anells d'activitat
  { rod: true, D: { fons: PI, peces: [
      A(27, 25, 40, 100, 0, 360, 60, VM, 33),
      A(11, 105, 0, 200, 0, 360, 60, LM, 33),
      A(13, 185, 0, 10, 0, 360, 60, CY, 33),
      V(14, 290, 360, 420, 140, CR),
      V(100, 330, 520, 340, 110, OR), T('/km', 420, 625, 160, 45, SU),
    ] } },
  // 16. l'hora gran, com una esfera de rellotge
  { rod: true, D: { fons: PI, peces: [
      A(21, 30, 0, 100, -60, 120, 25, VR, 33),
      V(16, 180, 190, 640, 310, CR),
      cela(14, 170, 540, 330, 190, { c: OR, txt: 'Temps' }),
      cela(13, 500, 540, 330, 190, { dec: 2, u: 'km', txt: 'Distància' }),
      cela(8, 330, 740, 340, 180, { c: 'Z', u: 'ppm', txt: 'Pulsacions' }),
    ] } },
  // 17. llarga distància i ultra
  { rod: true, D: { fons: PI, peces: [
      cela(16, 280, 60, 440, 180, { txt: 'Hora' }),
      cela(13, 70, 250, 430, 230, { c: OR, dec: 1, u: 'km', txt: 'Distància' }),
      cela(15, 500, 250, 430, 230, { txt: 'Temps total' }),
      cela(101, 40, 485, 460, 225, { u: '/km', txt: 'Ritme mitjà' }),
      cela(18, 500, 485, 460, 225, { u: 'm', txt: 'Desnivell +' }),
      cela(35, 130, 715, 370, 200, { u: 'kcal', txt: 'Calories' }),
      cela(21, 500, 715, 370, 200, { u: '%', txt: 'Bateria' }),
      L(120, 245, 880, 245, LI, 3), L(40, 480, 960, 480, LI, 3), L(90, 712, 910, 712, LI, 3),
      L(500, 255, 500, 900, LI, 3),
    ] } },
  // 18. dues meitats de color
  { rod: true, D: { fons: PI, peces: [
      V(16, 330, 50, 340, 110, SU),
      cela(8, 0, 170, 500, 420, { cf: 'Z', c: 'F', ce: 'F', u: 'ppm', txt: 'Pulsacions', pe: 1 }),
      cela(100, 500, 170, 500, 420, { cf: '2E6BD6', c: 'FFFFFF', ce: 'FFFFFF', u: '/km', txt: 'Ritme', pe: 1 }),
      cela(14, 170, 620, 660, 280, { c: CR, ce: SU, txt: 'Temps' }),
    ] } },
  // 19. una sola dada enorme dins d'un anell de pulsacions
  { rod: true, D: { fons: PI, peces: [
      A(27, 15, 50, 100, 0, 360, 35, 'Z', 33),
      V(100, 100, 280, 800, 440, CR), T('/km', 400, 700, 200, 60, OR),
    ] } },
  // 20. sis targetes de bici
  { rod: true, D: { fons: PI, peces: [
      cela(0, 230, 70, 540, 250, { cf: TG, fm: 2, dec: 1, u: 'km/h', txt: 'Velocitat' }),
      cela(4, 70, 335, 425, 210, { cf: TG, fm: 2, c: 'Z', u: 'W', txt: 'Potència 3 s' }),
      cela(8, 505, 335, 425, 210, { cf: TG, fm: 2, c: 'Z', u: 'ppm', txt: 'Pulsacions' }),
      cela(11, 90, 555, 405, 210, { cf: TG, fm: 2, u: 'rpm', txt: 'Cadència' }),
      cela(13, 505, 555, 405, 210, { cf: TG, fm: 2, dec: 1, u: 'km', txt: 'Distància' }),
      cela(14, 230, 780, 540, 170, { cf: OR, c: PI, ce: PI, fm: 2, txt: 'Temps' }),
    ] } },
);
})();
// ---- esferes de rellotge (1.22.0, 06/12/2026): 7 analògiques i 8 digitals.
// Les agulles són arcs sense pista amb l'agulla (op 2) i les dades 104 (hora 0-12), 105 (minuts) i 106 (segons).
(function () {
const OR = 'FFA82E', CR = 'F6EFE2', SU = 'B9B2A5', TG = '27354A', PI = '1E2A3B', LI = '41506A', F3 = '31405A';
const CY = '00D1FF', MG = 'FF4FA0', LM = 'B5E61D', GR = 'FFD200', VM = 'F0281E', TA = 'F2650F';
const cela = (d, x, y, w, h, o) => Object.assign({ t: 'C', d, x, y, w, h, cf: 'N', c: CR, ce: SU, g: 0, dec: 0, u: '', txt: '', fm: 0 }, o);
const V = (d, x, y, w, h, c, dec) => ({ t: 'V', d, x, y, w, h, c, a: 'C', dec: dec || 0 });
const T = (txt, x, y, w, h, c) => ({ t: 'T', x, y, w, h, c, a: 'C', txt });
const A = (d, x, mn, mx, a0, sw, g, c, op) => ({ t: 'A', d, x, y: x, w: 1000 - 2 * x, h: 1000 - 2 * x, mn, mx, a0, sw, g, c, op });
const L = (x, y, x2, y2, c, g) => ({ t: 'L', x, y, x2, y2, c, g });
const O = (cx, cy, r, c, g) => ({ t: 'O', x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, c, g });
const R = (x, y, w, h, c, g, r) => ({ t: 'R', x, y, w, h, c, g: g || 0, r: r || 0 });
const P = (r, a) => [Math.round(500 + r * Math.sin(a * Math.PI / 180)), Math.round(500 - r * Math.cos(a * Math.PI / 180))];
// marques de les hores: les de 12, 3, 6 i 9 poden ser d'un altre color i més gruixudes
const marques = (r0, r1, c, g, cg, gg, n) => {
  const o = []; n = n || 12;
  for (let i = 0; i < n; i++) {
    const gran = i % (n / 4) === 0, a = i * 360 / n, p = P(r0, a), q = P(gran ? r1 - (r0 - r1) * 0.4 : r1, a);
    o.push(L(p[0], p[1], q[0], q[1], gran && cg ? cg : c, gran && gg ? gg : g));
  }
  return o;
};
// punts de les hores (cercles plens)
const punts = (r, rd, c, rg, cg) => [...Array(12)].map((_, i) => { const p = P(r, i * 30), gran = i % 3 === 0; return O(p[0], p[1], gran && rg ? rg : rd, gran && cg ? cg : c, 0); });
// números de les hores
const xifres = (r, h, c, quines) => (quines || [12, 3, 6, 9]).map(n => { const p = P(r, (n % 12) * 30), w = h * 1.5; return T(String(n), Math.round(p[0] - w / 2), Math.round(p[1] - h / 2), Math.round(w), h, c); });
// agulles: hora, minuts i segons (el segon, fi i a sobre)
const agulles = (ch, cm, cs, o) => {
  o = Object.assign({ rh: 220, rm: 100, rs: 80, gh: 120, gm: 64 }, o);
  const r = [A(104, o.rh, 0, 12, 0, 360, o.gh, ch, 2), A(105, o.rm, 0, 60, 0, 360, o.gm, cm, 2)];
  if (cs) r.push(A(106, o.rs, 0, 60, 0, 360, 14, cs, 2));
  return r;
};
window.DISSENYS.push(
  // A1. clàssic: marques, quatre xifres, ritme i pulsacions
  { rod: true, D: { fons: PI, peces: [
      O(500, 500, 485, LI, 6),
      ...marques(460, 390, CR, 8, OR, 16),
      ...xifres(315, 95, CR),
      cela(100, 340, 225, 320, 150, { c: OR, u: '/km', txt: 'Ritme' }),
      cela(8, 340, 620, 320, 150, { c: 'Z', u: 'ppm', txt: 'Pulsacions' }),
      ...agulles(CR, CR, OR),
    ] } },
  // A2. cronògraf: tres subesferes (ritme, distància i temps)
  { rod: true, D: { fons: PI, peces: [
      A(8, 15, 90, 190, 0, 360, 28, 'Z', 8),
      ...marques(445, 400, SU, 6, CR, 12),
      O(265, 500, 125, LI, 5), T('/km', 205, 405, 120, 45, SU), V(100, 160, 450, 210, 110, OR),
      O(735, 500, 125, LI, 5), T('km', 675, 405, 120, 45, SU), V(13, 630, 450, 210, 110, CR, 2),
      O(500, 735, 125, LI, 5), T('TEMPS', 425, 640, 150, 45, SU), V(14, 395, 685, 210, 110, CR),
      V(8, 410, 190, 180, 110, 'Z'),
      ...agulles(CR, CR, OR, { gh: 110, gm: 58 }),
    ] } },
  // A3. minimal: punts, finestreta de la data i agulles fines
  { rod: true, D: { fons: F3, peces: [
      ...punts(440, 9, SU, 16, OR),
      R(680, 455, 160, 90, PI, 0, 14), V(93, 690, 462, 140, 76, CR),
      V(109, 160, 462, 160, 76, SU),
      V(8, 400, 640, 200, 110, 'Z'),
      ...agulles(CR, CR, OR, { gh: 80, gm: 40, rh: 200, rm: 90 }),
    ] } },
  // A4. aviador: totes les xifres, triangle a les 12 i dades a sota
  { rod: true, D: { fons: TG, peces: [
      O(500, 500, 470, LI, 4),
      ...marques(475, 420, CR, 10),
      { t: 'G', x: 455, y: 30, w: 90, h: 80, c: OR, pts: [0, 0, 1000, 0, 500, 1000] },
      ...xifres(350, 85, CR, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]),
      cela(100, 360, 560, 280, 140, { c: OR, txt: 'Ritme' }),
      cela(13, 360, 270, 280, 130, { dec: 2, txt: 'Distància' }),
      ...agulles(CR, CR, GR, { gh: 130, gm: 72 }),
    ] } },
  // A5. cursa: bisell de pulsacions amb zones i agulla de les pulsacions
  { rod: true, D: { fons: PI, peces: [
      A(8, 15, 90, 190, -135, 270, 50, 'Z', 10),
      ...marques(410, 365, CR, 7, OR, 12),
      V(8, 400, 165, 200, 110, 'Z'),
      cela(100, 300, 560, 400, 170, { c: OR, u: '/km', txt: 'Ritme' }),
      V(14, 380, 760, 240, 90, CR),
      ...agulles(CR, CR, OR, { rh: 250, rm: 140, rs: 120 }),
    ] } },
  // A6. ple sol: esfera blanca, agulles negres i segons vermells
  { rod: true, D: { fons: 'FFFFFF', peces: [
      O(500, 500, 480, '000000', 8),
      ...marques(455, 395, '000000', 8, '000000', 18),
      ...xifres(320, 95, '000000'),
      cela(8, 340, 225, 320, 150, { c: '000000', ce: '6B6B6B', u: 'ppm', txt: 'Pulsacions' }),
      cela(13, 340, 620, 320, 150, { c: '000000', ce: '6B6B6B', dec: 2, u: 'km', txt: 'Distància' }),
      ...agulles('000000', '000000', VM),
    ] } },
  // A7. analògic i digital: agulles i l'hora en una caixa a sota
  { rod: true, D: { fons: PI, peces: [
      ...punts(450, 8, SU, 14, CR),
      V(109, 300, 175, 400, 90, OR),
      R(270, 600, 460, 170, TG, 0, 30), V(16, 290, 615, 420, 140, CR),
      cela(8, 140, 420, 220, 160, { c: 'Z', u: 'ppm', txt: 'Pulsacions' }),
      cela(13, 640, 420, 220, 160, { dec: 1, u: 'km', txt: 'Distància' }),
      ...agulles(CR, CR, OR, { rh: 250, rm: 130, rs: 110 }),
    ] } },
  // D1. digital gran: dia i data a dalt, hora i segons, passes, bateria i pulsacions
  { rod: true, D: { fons: PI, peces: [
      V(109, 250, 120, 250, 100, OR), V(93, 500, 120, 250, 100, CR),
      V(16, 90, 240, 740, 330, CR), V(106, 820, 300, 120, 100, OR),
      L(140, 600, 860, 600, LI, 4),
      cela(108, 110, 615, 290, 170, { txt: 'Passes' }),
      cela(8, 400, 615, 200, 170, { c: 'Z', txt: 'PPM' }),
      cela(21, 600, 615, 290, 170, { u: '%', txt: 'Bateria' }),
      V(14, 330, 800, 340, 100, OR),
    ] } },
  // D2. anell de segons: l'anell s'omple cada minut
  { rod: true, D: { fons: PI, peces: [
      A(106, 20, 0, 60, 0, 360, 32, OR, 17),
      V(109, 330, 150, 340, 80, SU),
      V(16, 140, 240, 720, 300, CR),
      cela(8, 140, 570, 360, 190, { c: 'Z', u: 'ppm', txt: 'Pulsacions' }),
      cela(100, 500, 570, 360, 190, { u: '/km', txt: 'Ritme' }),
      V(93, 380, 780, 240, 90, OR),
    ] } },
  // D3. LCD: fons verd clar i tinta fosca, com els rellotges digitals de sempre
  { rod: true, D: { fons: 'B7C9A0', peces: [
      R(120, 170, 760, 640, 'A9BC92', 0, 40),
      V(109, 160, 190, 300, 90, '27331F'), V(93, 540, 190, 300, 90, '27331F'),
      L(160, 290, 840, 290, '27331F', 5),
      V(16, 150, 300, 640, 300, '1D2618'), V(106, 790, 400, 100, 110, '27331F'),
      L(160, 610, 840, 610, '27331F', 5),
      cela(8, 160, 620, 340, 170, { c: '1D2618', ce: '3D4A33', u: 'ppm', txt: 'Pulsacions' }),
      cela(13, 500, 620, 340, 170, { c: '1D2618', ce: '3D4A33', dec: 2, u: 'km', txt: 'Distància' }),
    ] } },
  // D4. muntanya: altitud, baròmetre, desnivell i el sol
  { rod: true, D: { fons: PI, peces: [
      V(16, 330, 60, 340, 110, CR),
      T('Altitud', 330, 180, 340, 55, SU), V(17, 220, 230, 560, 220, CR), T('m', 460, 445, 80, 45, SU),
      cela(107, 70, 500, 430, 190, { c: OR, u: 'hPa', txt: 'Baròmetre' }),
      cela(18, 500, 500, 430, 190, { u: 'm', txt: 'Desnivell +' }),
      cela(76, 150, 700, 350, 180, { txt: 'Sortida del sol' }),
      cela(77, 500, 700, 350, 180, { txt: 'Posta' }),
      L(90, 495, 910, 495, LI, 3), L(500, 505, 500, 870, LI, 3),
    ] } },
  // D5. brúixola: l'agulla marca el rumb, amb N, E, S i O a la vora
  { rod: true, D: { fons: PI, peces: [
      O(500, 500, 470, LI, 6),
      ...marques(455, 420, SU, 4, CR, 8, 24),
      T('N', 450, 95, 100, 80, VM), T('E', 815, 460, 100, 80, CR), T('S', 450, 825, 100, 80, CR), T('O', 85, 460, 100, 80, CR),
      A(99, 60, 0, 360, 0, 360, 40, VM, 2),
      V(88, 380, 200, 240, 110, OR),
      cela(17, 200, 560, 300, 170, { u: 'm', txt: 'Altitud' }),
      cela(16, 500, 560, 300, 170, { txt: 'Hora' }),
      V(99, 400, 740, 200, 90, SU),
    ] } },
  // D6. córrer: hora petita, ritme gran, anell fi de segons i dades a sota
  { rod: true, D: { fons: PI, peces: [
      A(106, 12, 0, 60, 0, 360, 14, CR, 1),
      V(16, 360, 70, 280, 100, SU),
      T('RITME', 350, 175, 300, 55, OR), V(100, 140, 230, 720, 290, CR), T('/km', 420, 515, 160, 50, SU),
      { t: 'Z', d: 8, x: 200, y: 590, w: 600, h: 30 },
      cela(8, 110, 630, 260, 180, { c: 'Z', txt: 'PPM' }),
      cela(13, 370, 630, 260, 180, { dec: 2, txt: 'KM' }),
      cela(14, 630, 630, 260, 180, { txt: 'TEMPS' }),
      V(11, 400, 820, 200, 90, SU),
    ] } },
  // D7. anells del dia: passes, bateria i % de pulsacions al voltant de l'hora
  { rod: true, D: { fons: PI, peces: [
      A(108, 20, 0, 10000, 0, 360, 55, LM, 33),
      A(21, 95, 0, 100, 0, 360, 55, CY, 33),
      A(27, 170, 40, 100, 0, 360, 55, MG, 33),
      V(109, 380, 290, 240, 70, SU),
      V(16, 300, 360, 400, 180, CR),
      V(108, 350, 560, 300, 80, LM), V(93, 400, 650, 200, 60, SU),
    ] } },
  // D8. neó: l'hora en cian, el dia en magenta i les dades en llima i groc
  { rod: true, D: { fons: PI, peces: [
      O(500, 500, 470, CY, 6), O(500, 500, 440, MG, 3),
      V(109, 250, 140, 250, 90, MG), V(93, 500, 140, 250, 90, MG),
      V(16, 140, 240, 720, 280, CY),
      T('PPM', 200, 540, 200, 45, LM), V(8, 160, 585, 280, 150, LM),
      T('KM', 600, 540, 200, 45, GR), V(13, 560, 585, 280, 150, GR, 2),
      V(14, 340, 760, 320, 120, CR),
    ] } },
);
})();
(function () {
  const K = ['pl_vfosc', 'pl_targetes', 'pl_potencia', 'pl_muntanya', 'pl_gran', 'pl_complet', 'pl_leds', 'pl_speed', 'pl_barres', 'pl_equal', 'pl_canvi', 'pl_rellotges', 'pl_semafor', 'pl_volta', 'pl_port', 'pl_nit', 'pl_cabina', 'pl_energia', 'pl_anells', 'pl_taco', 'pl_nav', 'pl_meteo', 'pl_retro', 'pl_cor', 'pl_iris', 'pl_blocs', 'pl_neo', 'pl_potiris', 'pl_focus', 'pl_bruixola', 'pl_mirall', 'pl_sol', 'pl_rodet', 'pl_llarga', 'pl_crono', 'pl_solcol', 'pl_nuvol', 'pl_f1', 'pl_zona', 'pl_marcador', 'pl_dosrell', 'pl_velclar', 'pl_cinc', 'pl_bandes', 'pl_mitja6', 'pl_mitja4', 'pl_terc3', 'pl_r_vel', 'pl_r_cor', 'pl_r_quatre', 'pl_r_leds', 'pl_r_ritme', 'pl_r_minim', 'pl_r_dotze', 'pl_r_zones', 'pl_r_neo', 'pl_r_cad', 'pl_r_series', 'pl_r_trail', 'pl_r_pot', 'pl_r_sol', 'pl_r_anells', 'pl_r_hora', 'pl_r_ultra', 'pl_r_meitats', 'pl_r_focus', 'pl_r_targetes', 'pl_a_classic', 'pl_a_crono', 'pl_a_minim', 'pl_a_aviador', 'pl_a_cursa', 'pl_a_sol', 'pl_a_anadigi', 'pl_d_gran', 'pl_d_segons', 'pl_d_lcd', 'pl_d_muntanya', 'pl_d_bruixola', 'pl_d_correr', 'pl_d_anells', 'pl_d_neo'];
  DISSENYS.forEach((d, i) => PLANTILLES.push({ k: K[i], D: d.D, rod: !!d.rod }));
  delete window.DISSENYS;
  const E = {
    'Velocitat': ['Velocidad', 'Vitesse', 'Speed'], 'Pulsacions': ['Pulsaciones', 'Fréq. cardiaque', 'Heart rate'],
    'Potència': ['Potencia', 'Puissance', 'Power'], 'Potència 3 s': ['Potencia 3 s', 'Puissance 3 s', 'Power 3 s'],
    'Temps': ['Tiempo', 'Temps', 'Time'], 'Distància': ['Distancia', 'Distance', 'Distance'],
    'Temps volta': ['Tiempo vuelta', 'Temps du tour', 'Lap time'], 'Potència volta': ['Potencia vuelta', 'Puiss. du tour', 'Lap power'],
    'Pendent': ['Pendiente', 'Pente', 'Grade'], 'VAM': ['VAM', 'VAM', 'VAM'], 'Altitud': ['Altitud', 'Altitude', 'Elevation'],
    'Desnivell +': ['Desnivel +', 'Dénivelé +', 'Ascent'], 'Cadència': ['Cadencia', 'Cadence', 'Cadence'], 'Hora': ['Hora', 'Heure', 'Time of day'],
    '% FC màx': ['% FC máx', '% FC max', '% HR max'], 'FC mitjana': ['FC media', 'FC moyenne', 'Avg HR'],
    'Pot. mitjana': ['Pot. media', 'Puiss. moy.', 'Avg power'], 'Pot. màxima': ['Pot. máxima', 'Puiss. max', 'Max power'],
    'Calories': ['Calorías', 'Calories', 'Calories'], 'Mitjana': ['Media', 'Moyenne', 'Average'], 'Màxima': ['Máxima', 'Max', 'Max'],
    'Crono': ['Crono', 'Chrono', 'Timer'], 'Marxes': ['Marchas', 'Vitesses', 'Gears'], 'MITJ': ['MED', 'MOY', 'AVG'], 'MÀX': ['MÁX', 'MAX', 'MAX'],
    'ARA': ['AHORA', 'ACT', 'NOW'], 'Plat': ['Plato', 'Plateau', 'Chainring'], 'Pinyó': ['Piñón', 'Pignon', 'Sprocket'], 'Distància km': ['Distancia km', 'Distance km', 'Distance km'], 'Desnivell + m': ['Desnivel + m', 'Dénivelé + m', 'Ascent m'], 'Pendent %': ['Pendiente %', 'Pente %', 'Grade %'], 'Vel. màx km/h': ['Vel. máx km/h', 'Vit. max km/h', 'Max speed km/h'], 'Potència màx': ['Potencia máx', 'Puissance max', 'Max power'], 'Desnivell -': ['Desnivel -', 'Dénivelé -', 'Descent'], 'TE': ['TE', 'TE', 'TE'], 'W': ['W', 'W', 'W'], 'Marxa': ['Marcha', 'Rapport', 'Gear'], 'N': ['N', 'N', 'N'], 'E': ['E', 'E', 'E'], 'S': ['S', 'S', 'S'], 'O': ['O', 'O', 'W'], 'Graus': ['Grados', 'Degrés', 'Degrees'], 'Cap a la sortida': ['Hacia la salida', 'Vers le départ', 'To start'], 'Bateria': ['Batería', 'Batterie', 'Battery'], 'Velocitat mitjana': ['Velocidad media', 'Vitesse moyenne', 'Average speed'], 'En moviment': ['En movimiento', 'En mouvement', 'Moving'], 'BAT': ['BAT', 'BAT', 'BAT'], 'GPS': ['GPS', 'GPS', 'GPS'], '% FTP': ['% FTP', '% FTP', '% FTP'], 'Fins al destí': ['Hasta el destino', 'Jusqu’à l’arrivée', 'To destination'],
    'Temps al destí': ['Tiempo al destino', 'Temps restant', 'Time to dest.'], 'Arribada': ['Llegada', 'Arrivée', 'Arrival'],
    'PROPER PUNT': ['PRÓXIMO PUNTO', 'PROCHAIN POINT', 'NEXT POINT'], 'Fora de ruta': ['Fuera de ruta', 'Hors parcours', 'Off course'],
    'Rumb': ['Rumbo', 'Cap', 'Heading'], 'Altitud destí': ['Altitud destino', 'Altitude arrivée', 'Dest. elevation'], 'Temperatura': ['Temperatura', 'Température', 'Temperature'], 'Sensació': ['Sensación', 'Ressenti', 'Feels like'],
    'Mínima': ['Mínima', 'Min', 'Min'], 'Vent': ['Viento', 'Vent', 'Wind'], 'Vent de cara': ['Viento de cara', 'Vent de face', 'Headwind'],
    'Pluja': ['Lluvia', 'Pluie', 'Rain'], 'Humitat': ['Humedad', 'Humidité', 'Humidity'], 'Cel': ['Cielo', 'Ciel', 'Sky'],
    'Sortida del sol': ['Salida del sol', 'Lever du soleil', 'Sunrise'], 'Posta': ['Puesta', 'Coucher', 'Sunset'],
    'Zona': ['Zona', 'Zone', 'Zone'], '% FCR': ['% FCR', '% FCR', '% HRR'], 'FC màxima': ['FC máxima', 'FC max', 'Max HR'],
    'A la zona': ['En la zona', 'Dans la zone', 'In zone'], 'ABANS': ['ANTES', 'AVANT', 'BEFORE'], 'VOLTA': ['VUELTA', 'TOUR', 'LAP'],
    'Distància volta': ['Distancia vuelta', 'Distance du tour', 'Lap distance'], 'FINS AL CIM': ['HASTA LA CIMA', 'JUSQU’AU SOMMET', 'TO THE TOP'],
    'Desnivell': ['Desnivel', 'Dénivelé', 'Climb'], 'RADAR': ['RADAR', 'RADAR', 'RADAR'], 'Cotxes': ['Coches', 'Voitures', 'Cars'],
    'Cotxe a': ['Coche a', 'Voiture à', 'Car at'], 'Vel. cotxe': ['Vel. coche', 'Vit. voiture', 'Car speed'], 'LLUMS': ['LUCES', 'LUMIÈRES', 'LIGHTS'],
    'Davant': ['Delante', 'Avant', 'Front'], 'Darrere': ['Detrás', 'Arrière', 'Rear'], 'Fins a la posta': ['Hasta la puesta', 'Avant le coucher', 'To sunset'],
    'Energia': ['Energía', 'Énergie', 'Energy'], 'TSS': ['TSS', 'TSS', 'TSS'], 'IF': ['IF', 'IF', 'IF'], 'NP': ['NP', 'NP', 'NP'],
    'Dies': ['Días', 'Jours', 'Days'], 'BATERIA EDGE': ['BATERÍA EDGE', 'BATTERIE EDGE', 'EDGE BATTERY'], 'Bateria del canvi': ['Batería del cambio', 'Batterie transmission', 'Shifting battery'],
    'Combinació': ['Combinación', 'Combinaison', 'Gear combo'],
    'Potència 3 s ': ['Potencia 3 s', 'Puissance 3 s', 'Power 3 s'], 'W 3s': ['W 3s', 'W 3s', 'W 3s'],
    'Ritme': ['Ritmo', 'Allure', 'Pace'], 'RITME': ['RITMO', 'ALLURE', 'PACE'], 'Ritme mitjà': ['Ritmo medio', 'Allure moy.', 'Avg pace'],
    'Ritme volta': ['Ritmo vuelta', 'Allure du tour', 'Lap pace'], 'Volta anterior': ['Vuelta anterior', 'Tour précédent', 'Last lap'],
    'Volta': ['Vuelta', 'Tour', 'Lap'], 'Temps total': ['Tiempo total', 'Temps total', 'Elapsed time'], 'ZONA': ['ZONA', 'ZONE', 'ZONE'],
    'PPM': ['PPM', 'BPM', 'BPM'], 'KM': ['KM', 'KM', 'KM'], 'TEMPS': ['TIEMPO', 'TEMPS', 'TIME'],
    'Passes': ['Pasos', 'Pas', 'Steps'], 'Baròmetre': ['Barómetro', 'Baromètre', 'Barometer'],
  };
  const LG = { es: 0, fr: 1, en: 2 };
  // etiqueta d'una plantilla en qualsevol idioma -> la mateixa en l'idioma triat (null si no és de plantilla)
  const INV = {};
  for (const k in E) { const f = [k.trim(), ...E[k]]; f.forEach(t => { if (!(t in INV)) INV[t] = { f, maj: false }; }); }
  for (const k in E) { const f = [k.trim(), ...E[k]]; f.forEach(t => { const u = t.toUpperCase(); if (!(u in INV)) INV[u] = { f, maj: true }; }); }
  window.traduixEtiqueta = function (txt, lang) {
    const r = INV[txt]; if (!r) return null;
    const t = r.f[lang === 'ca' ? 0 : LG[lang] + 1]; if (t == null) return null;
    return r.maj ? t.toUpperCase() : t;
  };
  // copia del disseny amb els noms de les caselles en l'idioma triat (també els que van en majúscules)
  window.traduixPlantilla = function (D, lang) {
    const c = JSON.parse(JSON.stringify(D)), i = LG[lang];
    if (i == null) return c;
    for (const p of c.peces) {
      if (typeof p.txt !== 'string') continue;
      const maj = p.txt === p.txt.toUpperCase() && /[A-ZÀ-Ú]/.test(p.txt);
      const clau = maj ? Object.keys(E).find(k => k.toUpperCase() === p.txt) : p.txt;
      if (clau && E[clau]) p.txt = maj ? E[clau][i].toUpperCase() : E[clau][i];
    }
    return c;
  };
})();
