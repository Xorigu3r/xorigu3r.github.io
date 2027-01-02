// Fons de pantalla propis (07/12/2026): crear-ne amb formes, degradats, patrons o a l'atzar,
// desar-los a «Els meus fons» i enviar qualsevol peça al fons. El mateix fitxer és a l'editor del Karoo i al del Garmin.
// Les peces de fons van en mil·lèsimes de la pantalla (0-1000), com les de FONS_PANTALLA.
(function () {
  const N = {
    ca: {
      ajuda_fonsp: "Fes-te el teu fons o tria'n un de fet. Va sota les dades: les caselles i les dades no es toquen. Si no t'agrada, Ctrl+Z el desfà.",
      fm_crea: 'Crea el teu fons', fm_degradat: 'Degradat', fm_patro: 'Patró', fm_posa: 'Posa',
      fm_dir_v: 'De dalt a baix', fm_dir_h: "D'esquerra a dreta", fm_dir_d: 'En diagonal', fm_dir_r: 'Rodó, des del centre',
      fm_p_h: 'Ratlles', fm_p_v: 'Ratlles verticals', fm_p_d: 'Ratlles en diagonal', fm_p_punts: 'Punts', fm_p_quad: 'Quadrícula', fm_p_ones: 'Ones', fm_p_tri: 'Triangles',
      fm_fi: 'Fi', fm_mitja: 'Mitjà', fm_gruixut: 'Gruixut', fm_pocs: 'Pocs', fm_molts: 'Molts',
      fm_c1: 'Color 1', fm_c2: 'Color 2', fm_c_fons: 'Color de fons', fm_c_dib: 'Color del dibuix',
      fm_sorpren: '🎲 Sorprèn-me', fm_sorpren_t: "Fa un fons abstracte a l'atzar. Cada clic en fa un de nou: quan te n'agradi un, retoca'l o desa'l.",
      fm_formes: 'Formes per al fons', fm_formes_nota: "Clica una forma i es posa al fons, sota les dades. Després la pots moure, fer més gran i canviar-ne el color. Qualsevol peça pot anar al fons amb el botó «Al fons».",
      fm_meus: 'Els meus fons', fm_meus_cap: "Encara no n'has desat cap.", fm_desa: 'Desa aquest fons', fm_meu: 'El meu fons', fm_buit: 'Aquesta pantalla encara no té fons per desar.',
      fm_fets: 'Fons fets', fm_massa: "Aquest fons té %n peces: l'aparell pot anar més lent. Prova'n un amb menys.",
      fm_al_fons: '⤓ Al fons', fm_treu_fons: '⤒ Treu del fons',
      fm_es_fons: "És una peça del fons: va sota les dades i, si no està triada, no s'agafa clicant la pantalla. La trobaràs a la llista de peces, a «Fons de pantalla».",
      fm_s_rodona: 'Rodona', fm_s_anella: 'Anella', fm_s_rect: 'Rectangle', fm_s_rectr: 'Rectangle arrodonit', fm_s_linia: 'Línia',
      fm_s_tri: 'Triangle', fm_s_diag: 'Diagonal', fm_s_hex: 'Hexàgon', fm_s_rombe: 'Rombe', g_estrella: 'Estrella', g_onada: 'Onada', g_llamp: 'Llamp',
    },
    es: {
      ajuda_fonsp: 'Hazte tu propio fondo o elige uno hecho. Va debajo de los datos: las casillas y los datos no se tocan. Si no te gusta, Ctrl+Z lo deshace.',
      fm_crea: 'Crea tu fondo', fm_degradat: 'Degradado', fm_patro: 'Patrón', fm_posa: 'Poner',
      fm_dir_v: 'De arriba abajo', fm_dir_h: 'De izquierda a derecha', fm_dir_d: 'En diagonal', fm_dir_r: 'Redondo, desde el centro',
      fm_p_h: 'Rayas', fm_p_v: 'Rayas verticales', fm_p_d: 'Rayas en diagonal', fm_p_punts: 'Puntos', fm_p_quad: 'Cuadrícula', fm_p_ones: 'Ondas', fm_p_tri: 'Triángulos',
      fm_fi: 'Fino', fm_mitja: 'Medio', fm_gruixut: 'Grueso', fm_pocs: 'Pocos', fm_molts: 'Muchos',
      fm_c1: 'Color 1', fm_c2: 'Color 2', fm_c_fons: 'Color de fondo', fm_c_dib: 'Color del dibujo',
      fm_sorpren: '🎲 Sorpréndeme', fm_sorpren_t: 'Crea un fondo abstracto al azar. Cada clic hace uno nuevo: cuando te guste uno, retócalo o guárdalo.',
      fm_formes: 'Formas para el fondo', fm_formes_nota: 'Haz clic en una forma y se pone en el fondo, debajo de los datos. Después puedes moverla, hacerla más grande y cambiarle el color. Cualquier pieza puede ir al fondo con el botón «Al fondo».',
      fm_meus: 'Mis fondos', fm_meus_cap: 'Aún no has guardado ninguno.', fm_desa: 'Guardar este fondo', fm_meu: 'Mi fondo', fm_buit: 'Esta pantalla aún no tiene fondo para guardar.',
      fm_fets: 'Fondos hechos', fm_massa: 'Este fondo tiene %n piezas: el aparato puede ir más lento. Prueba uno con menos.',
      fm_al_fons: '⤓ Al fondo', fm_treu_fons: '⤒ Quitar del fondo',
      fm_es_fons: 'Es una pieza del fondo: va debajo de los datos y, si no está elegida, no se coge al hacer clic en la pantalla. La encontrarás en la lista de piezas, en «Fondo de pantalla».',
      fm_s_rodona: 'Círculo', fm_s_anella: 'Anillo', fm_s_rect: 'Rectángulo', fm_s_rectr: 'Rectángulo redondeado', fm_s_linia: 'Línea',
      fm_s_tri: 'Triángulo', fm_s_diag: 'Diagonal', fm_s_hex: 'Hexágono', fm_s_rombe: 'Rombo', g_estrella: 'Estrella', g_onada: 'Ola', g_llamp: 'Rayo',
    },
    fr: {
      ajuda_fonsp: "Créez votre propre fond ou choisissez-en un tout fait. Il se place sous les données : les cases et les données ne bougent pas. S'il ne vous plaît pas, Ctrl+Z l'annule.",
      fm_crea: 'Créez votre fond', fm_degradat: 'Dégradé', fm_patro: 'Motif', fm_posa: 'Appliquer',
      fm_dir_v: 'De haut en bas', fm_dir_h: 'De gauche à droite', fm_dir_d: 'En diagonale', fm_dir_r: 'Rond, depuis le centre',
      fm_p_h: 'Rayures', fm_p_v: 'Rayures verticales', fm_p_d: 'Rayures en diagonale', fm_p_punts: 'Points', fm_p_quad: 'Quadrillage', fm_p_ones: 'Vagues', fm_p_tri: 'Triangles',
      fm_fi: 'Fin', fm_mitja: 'Moyen', fm_gruixut: 'Épais', fm_pocs: 'Peu', fm_molts: 'Beaucoup',
      fm_c1: 'Couleur 1', fm_c2: 'Couleur 2', fm_c_fons: 'Couleur du fond', fm_c_dib: 'Couleur du dessin',
      fm_sorpren: '🎲 Surprenez-moi', fm_sorpren_t: "Crée un fond abstrait au hasard. Chaque clic en fait un nouveau : quand il vous plaît, retouchez-le ou enregistrez-le.",
      fm_formes: 'Formes pour le fond', fm_formes_nota: "Cliquez sur une forme et elle se place dans le fond, sous les données. Ensuite, vous pouvez la déplacer, l'agrandir et changer sa couleur. N'importe quelle pièce peut aller dans le fond avec le bouton « Au fond ».",
      fm_meus: 'Mes fonds', fm_meus_cap: "Vous n'en avez encore enregistré aucun.", fm_desa: 'Enregistrer ce fond', fm_meu: 'Mon fond', fm_buit: "Cet écran n'a pas encore de fond à enregistrer.",
      fm_fets: 'Fonds tout faits', fm_massa: "Ce fond a %n pièces : l'appareil peut ralentir. Essayez-en un avec moins.",
      fm_al_fons: '⤓ Au fond', fm_treu_fons: '⤒ Retirer du fond',
      fm_es_fons: "C'est une pièce du fond : elle est sous les données et, si elle n'est pas choisie, un clic sur l'écran ne la prend pas. Vous la trouverez dans la liste des pièces, sous « Fond d'écran ».",
      fm_s_rodona: 'Cercle', fm_s_anella: 'Anneau', fm_s_rect: 'Rectangle', fm_s_rectr: 'Rectangle arrondi', fm_s_linia: 'Ligne',
      fm_s_tri: 'Triangle', fm_s_diag: 'Diagonale', fm_s_hex: 'Hexagone', fm_s_rombe: 'Losange', g_estrella: 'Étoile', g_onada: 'Vague', g_llamp: 'Éclair',
    },
    en: {
      ajuda_fonsp: "Make your own background or pick a ready-made one. It goes under the data: cells and data stay as they are. If you don't like it, Ctrl+Z undoes it.",
      fm_crea: 'Make your background', fm_degradat: 'Gradient', fm_patro: 'Pattern', fm_posa: 'Apply',
      fm_dir_v: 'Top to bottom', fm_dir_h: 'Left to right', fm_dir_d: 'Diagonal', fm_dir_r: 'Round, from the centre',
      fm_p_h: 'Stripes', fm_p_v: 'Vertical stripes', fm_p_d: 'Diagonal stripes', fm_p_punts: 'Dots', fm_p_quad: 'Grid', fm_p_ones: 'Waves', fm_p_tri: 'Triangles',
      fm_fi: 'Thin', fm_mitja: 'Medium', fm_gruixut: 'Thick', fm_pocs: 'Few', fm_molts: 'Many',
      fm_c1: 'Colour 1', fm_c2: 'Colour 2', fm_c_fons: 'Background colour', fm_c_dib: 'Pattern colour',
      fm_sorpren: '🎲 Surprise me', fm_sorpren_t: 'Makes a random abstract background. Every click makes a new one: when you like one, tweak it or save it.',
      fm_formes: 'Shapes for the background', fm_formes_nota: 'Click a shape and it goes into the background, under the data. Then you can move it, resize it and change its colour. Any piece can go into the background with the «To background» button.',
      fm_meus: 'My backgrounds', fm_meus_cap: "You haven't saved any yet.", fm_desa: 'Save this background', fm_meu: 'My background', fm_buit: 'This screen has no background to save yet.',
      fm_fets: 'Ready-made backgrounds', fm_massa: 'This background has %n pieces: the device may slow down. Try one with fewer.',
      fm_al_fons: '⤓ To background', fm_treu_fons: '⤒ Out of background',
      fm_es_fons: "This is a background piece: it sits under the data and, unless it is selected, clicking the screen doesn't pick it. You'll find it in the list of pieces, under «Screen background».",
      fm_s_rodona: 'Circle', fm_s_anella: 'Ring', fm_s_rect: 'Rectangle', fm_s_rectr: 'Rounded rectangle', fm_s_linia: 'Line',
      fm_s_tri: 'Triangle', fm_s_diag: 'Diagonal', fm_s_hex: 'Hexagon', fm_s_rombe: 'Diamond', g_estrella: 'Star', g_onada: 'Wave', g_llamp: 'Lightning',
    },
  };
  for (const lg in N) { const T = window.TEXTOS && window.TEXTOS[lg]; if (T) Object.assign(T, N[lg]); }

  // ---------------------------------------------------------------- formes
  const R = Math.round;
  const estrella = (() => { const q = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 200 : 500; q.push(R(500 + r * Math.cos(a)), R(500 + r * Math.sin(a) * 1.05 + 25)); } return q.map(v => Math.max(0, Math.min(1000, v))); })();
  const onada = (() => { const q = [0, 1000]; for (let i = 0; i <= 12; i++) q.push(R(i * 1000 / 12), R(380 - 300 * Math.sin(i * Math.PI / 6))); q.push(1000, 1000); return q; })();
  const llamp = [400, 0, 900, 0, 620, 400, 850, 400, 200, 1000, 400, 560, 150, 560];
  // formes noves per al polígon (s'afegeixen a les de l'app)
  window.FORMES_G_MES = [['g_estrella', estrella], ['g_onada', onada], ['g_llamp', llamp]];

  const POL = {
    fm_s_tri: [500, 0, 1000, 1000, 0, 1000], fm_s_diag: [0, 0, 1000, 0, 600, 1000, 0, 1000],
    fm_s_hex: [250, 0, 750, 0, 1000, 500, 750, 1000, 250, 1000, 0, 500], fm_s_rombe: [500, 0, 1000, 500, 500, 1000, 0, 500],
    g_estrella: estrella, g_onada: onada, g_llamp: llamp,
  };
  // asp = amplada / alçada de la pantalla: per fer rodones i quadrats de debò
  const quadrat = (asp, w) => { const h = Math.min(1000, R(w * asp)); return { x: R(500 - w / 2), y: R(500 - h / 2), w, h }; };
  const FORMES = [
    ['fm_s_rodona', a => [Object.assign({ t: 'O', c: 'FFA82E', g: 0 }, quadrat(a, 600))]],
    ['fm_s_anella', a => [Object.assign({ t: 'O', c: 'FFA82E', g: 40 }, quadrat(a, 700))]],
    ['fm_s_rect', () => [{ t: 'R', x: 150, y: 300, w: 700, h: 400, c: 'FFA82E', g: 0, r: 0 }]],
    ['fm_s_rectr', () => [{ t: 'R', x: 150, y: 300, w: 700, h: 400, c: 'FFA82E', g: 0, r: 80 }]],
    ['fm_s_linia', () => [{ t: 'L', x: -50, y: 900, x2: 1050, y2: 100, c: 'FFA82E', g: 40 }]],
  ].concat(Object.keys(POL).map(k => [k, a => [Object.assign({ t: 'G', c: 'FFA82E', pts: POL[k].slice() }, quadrat(a, 700))]]));

  // ---------------------------------------------------------------- colors
  const hx = c => [0, 2, 4].map(i => parseInt(c.substr(i, 2), 16));
  const aHex = v => v.map(x => Math.max(0, Math.min(255, R(x))).toString(16).padStart(2, '0')).join('').toUpperCase();
  const barreja = (a, b, t) => { const p = hx(a), q = hx(b); return aHex(p.map((v, i) => v + (q[i] - v) * t)); };
  const net = c => String(c || '').replace('#', '').toUpperCase();

  // ---------------------------------------------------------------- generadors
  function degradat(c1, c2, dir, asp) {
    const p = [];
    if (dir === 'v' || dir === 'h') {
      const n = 10;
      for (let i = 0; i < n; i++) {
        const c = barreja(c1, c2, i / (n - 1)), a = R(i * 1000 / n);
        p.push(dir === 'v' ? { t: 'R', x: 0, y: a, w: 1000, h: 101, c, g: 0, r: 0 } : { t: 'R', x: a, y: 0, w: 101, h: 1000, c, g: 0, r: 0 });
      }
    } else if (dir === 'd') {
      for (let i = 0; i < 8; i++) { const y = -700 + i * 225; p.push({ t: 'L', x: -400, y, x2: 1400, y2: y + 800, c: barreja(c1, c2, i / 7), g: 330 }); }
    } else {
      const n = 8;
      for (let i = 0; i < n; i++) p.push(Object.assign({ t: 'O', c: barreja(c1, c2, i / (n - 1)), g: 0 }, quadrat(asp, R(1700 * (1 - i / n)))));
    }
    return { fons: c1, peces: p };
  }
  function patro(tipus, cf, cd, gr, molts, asp) {
    const g = [4, 10, 24][gr] || 10, p = [];
    const L = (x, y, x2, y2) => p.push({ t: 'L', x: R(x), y: R(y), x2: R(x2), y2: R(y2), c: cd, g });
    if (tipus === 'h' || tipus === 'quad') { const n = molts ? 12 : 6; for (let i = 0; i < n; i++) { const y = (i + .5) * 1000 / n; L(-20, y, 1020, y); } }
    if (tipus === 'v' || tipus === 'quad') { const n = molts ? 9 : 5; for (let i = 0; i < n; i++) { const x = (i + .5) * 1000 / n; L(x, -20, x, 1020); } }
    if (tipus === 'd') { const n = molts ? 14 : 8; for (let i = 0; i < n; i++) { const x = -1000 + (i + .5) * 2000 / n; L(x, 1020, x + 1000, -20); } }
    if (tipus === 'punts') {
      const nc = molts ? 6 : 4, nf = molts ? 6 : 5, d = g * 3 + 20;
      for (let f = 0; f < nf; f++) for (let c = 0; c < nc; c++) {
        const cx = (c + (f % 2 ? .75 : .25)) * 1000 / nc, cy = (f + .5) * 1000 / nf, h = Math.min(1000, R(d * asp));
        p.push({ t: 'O', x: R(cx - d / 2), y: R(cy - h / 2), w: d, h, c: cd, g: 0 });
      }
    }
    if (tipus === 'ones') {
      const n = molts ? 7 : 4, hb = R(1000 / n * .7);
      const t = Math.min(600, R(g * 2 * asp * 1000 / hb));
      for (let k = 0; k < n; k++) {
        const top = [], bot = [];
        for (let i = 0; i <= 12; i++) { const x = R(i * 1000 / 12), y = R((1000 - t) * (1 - Math.sin(i * Math.PI / 3 + k)) / 2); top.push(x, y); bot.unshift(x, y + t); }
        // els punts de sota van al revés per tancar el polígon
        const b2 = []; for (let i = 0; i < bot.length; i += 2) b2.push(bot[i], bot[i + 1]);
        p.push({ t: 'G', x: -10, y: R(k * 1000 / n + (1000 / n - hb) / 2), w: 1020, h: hb, c: cd, pts: top.concat(b2) });
      }
    }
    if (tipus === 'tri') {
      const nc = molts ? 6 : 4, nf = molts ? 6 : 4, m = [40, 100, 180][gr] || 100;
      for (let f = 0; f < nf; f++) for (let c = 0; c < nc; c++) {
        const amunt = (f + c) % 2 === 0;
        p.push({ t: 'G', x: R(c * 1000 / nc), y: R(f * 1000 / nf), w: R(1000 / nc), h: R(1000 / nf), c: cd,
          pts: amunt ? [500, m, 1000 - m, 1000 - m, m, 1000 - m] : [m, m, 1000 - m, m, 500, 1000 - m] });
      }
    }
    return { fons: cf, peces: p };
  }
  // fons abstracte a l'atzar (es pot repetir amb la mateixa llavor)
  const PALETES = [
    ['1E2A3B', ['31405A', 'FFA82E', 'F2650F', '41506A']], ['0F2A2E', ['13A08F', '1FB6D9', 'F6EFE2', '0E4C63']],
    ['2B1B40', ['FF3D8B', '7A2E8C', 'FFA82E', '4E2560']], ['14324A', ['2E8BFF', '8FD3FF', 'F6EFE2', '1A5F93']],
    ['3A1F14', ['E5393A', 'FFA82E', 'FFD200', '7A2E22']], ['1C2F22', ['4E8A68', 'A6D96A', 'F6EFE2', '2B5340']],
    ['F2EDE4', ['E8771A', '2E8BFF', '27354A', 'D7D9DC']], ['27354A', ['6A3A98', 'A23C7C', 'FFA82E', '41506A']],
  ];
  function atzar(llavor, asp) {
    let s = llavor >>> 0;
    const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const en = (a, b) => a + rnd() * (b - a), un = v => v[Math.floor(rnd() * v.length)];
    const [fons, cols] = un(PALETES), p = [];
    const bombolles = n => { for (let i = 0; i < n; i++) { const d = R(en(200, 1100)); const q = quadrat(asp, d); q.x = R(en(-300, 1000) - d / 3); q.y = R(en(-300, 1000) - q.h / 3); p.push(Object.assign({ t: 'O', c: un(cols), g: rnd() < .45 ? R(en(8, 40)) : 0 }, q)); } };
    const bandes = n => { const pen = en(-.8, .8); for (let i = 0; i < n; i++) { const y = en(-300, 1300); p.push({ t: 'L', x: -400, y: R(y), x2: 1400, y2: R(y + pen * 1800), c: un(cols), g: R(en(20, 260)) }); } };
    const vidres = n => { for (let i = 0; i < n; i++) { const w = R(en(300, 900)), h = R(en(300, 900)); p.push({ t: 'G', x: R(en(-200, 900)), y: R(en(-200, 900)), w, h, c: un(cols), pts: [R(en(0, 1000)), 0, 1000, R(en(0, 1000)), R(en(0, 1000)), 1000].concat(rnd() < .4 ? [0, R(en(0, 1000))] : []) }); } };
    const ones = n => { for (let k = 0; k < n; k++) { const q = [0, 1000], f = en(0, 6), a = en(80, 300); for (let i = 0; i <= 12; i++) q.push(R(i * 1000 / 12), R(500 - a * Math.sin(i * Math.PI / en(3, 6) + f))); q.push(1000, 1000); const y = R(en(100, 800)); p.push({ t: 'G', x: -10, y, w: 1020, h: 1010 - y, c: un(cols), pts: q.map(v => Math.max(0, Math.min(1000, v))) }); } };
    const estil = Math.floor(rnd() * 5);
    if (estil === 0) bombolles(R(en(5, 9)));
    else if (estil === 1) bandes(R(en(3, 6)));
    else if (estil === 2) vidres(R(en(5, 9)));
    else if (estil === 3) { ones(R(en(2, 4))); bombolles(2); }
    else { bandes(2); bombolles(3); vidres(2); }
    return { fons, peces: p };
  }
  window.FONS_GEN = { degradat, patro, atzar, FORMES, PALETES };

  // ---------------------------------------------------------------- pestanya «Fons»
  // A: { ll, el, L, S, ls, posa, miniatura, aplica, afegeix, paleta, asp, ambMeu }
  const st = { c1: '27354A', c2: 'F2650F', dir: 'v', tipus: 'd', cf: '1E2A3B', cd: '41506A', gr: 1, molts: 0 };
  window.FONS_TAB = function (A) {
    const { ll, el, L, S } = A;
    const cap = t => ll.appendChild(el('div', { className: 'cap-grup', textContent: t }));
    const nota = (t, cls) => ll.appendChild(el('p', { className: cls || 'nota fons-ple', textContent: t }));
    const color = (k, tt) => { const i = el('input', { type: 'color', value: '#' + st[k], title: L(tt) }); i.oninput = () => { st[k] = net(i.value); }; return i; };
    const tria = (k, ops, num) => { const s = el('select', {}); ops.forEach(([v, t]) => { const o = el('option', { value: v, textContent: L(t) }); if (String(st[k]) === String(v)) o.selected = true; s.appendChild(o); }); s.onchange = () => { st[k] = num ? +s.value : s.value; }; return s; };
    const fila = fills => el('div', { className: 'fons-fila' }, fills);
    const bt = (t, f, cls) => el('button', { className: 'fons-bt' + (cls ? ' ' + cls : ''), textContent: t, onclick: f });
    // vista prèvia del que faria un botó «Posa» (la pantalla amb aquest fons)
    const amb = f => Object.assign({}, S.D, { fons: f.fons || S.D.fons, peces: f.peces.map(e => Object.assign({ bg: 1 }, e)).concat(S.D.peces.filter(e => !e.bg)) });
    const prev = (b, gen) => { if (!A.previsual) return b; b.addEventListener('mouseenter', () => A.previsual(amb(gen()))); b.addEventListener('mouseleave', () => A.previsual(null)); b.addEventListener('click', () => A.previsual(null), true); return b; };
    const caixa = (titol, fills) => ll.appendChild(el('div', { className: 'fons-crea' }, [el('b', { textContent: titol })].concat(fills)));

    // 1. crear
    cap(L('fm_crea'));
    caixa(L('fm_degradat'), [
      fila([color('c1', 'fm_c1'), color('c2', 'fm_c2'), tria('dir', [['v', 'fm_dir_v'], ['h', 'fm_dir_h'], ['d', 'fm_dir_d'], ['r', 'fm_dir_r']])]),
      prev(bt(L('fm_posa'), () => A.aplica(degradat(st.c1, st.c2, st.dir, A.asp()))), () => degradat(st.c1, st.c2, st.dir, A.asp())),
    ]);
    caixa(L('fm_patro'), [
      fila([tria('tipus', [['h', 'fm_p_h'], ['v', 'fm_p_v'], ['d', 'fm_p_d'], ['punts', 'fm_p_punts'], ['quad', 'fm_p_quad'], ['ones', 'fm_p_ones'], ['tri', 'fm_p_tri']])]),
      fila([color('cf', 'fm_c_fons'), color('cd', 'fm_c_dib'), tria('gr', [[0, 'fm_fi'], [1, 'fm_mitja'], [2, 'fm_gruixut']], true), tria('molts', [[0, 'fm_pocs'], [1, 'fm_molts']], true)]),
      prev(bt(L('fm_posa'), () => A.aplica(patro(st.tipus, st.cf, st.cd, st.gr, st.molts, A.asp()))), () => patro(st.tipus, st.cf, st.cd, st.gr, st.molts, A.asp())),
    ]);
    caixa(L('fm_sorpren').replace(/^\S+\s/, ''), [
      bt(L('fm_sorpren'), () => A.aplica(atzar(Date.now() ^ (Math.random() * 1e9), A.asp())), 'gran'),
      el('p', { className: 'nota', textContent: L('fm_sorpren_t') }),
    ]);
    const nbg = S.D.peces.filter(e => e.bg).length;
    if (nbg > 40) nota(L('fm_massa').replace('%n', nbg), 'avis fons-ple');

    // 2. formes
    cap(L('fm_formes'));
    const fs = el('div', { className: 'fons-formes fons-ple' });
    FORMES.forEach(([k, fes]) => {
      const c = el('canvas', { width: 34, height: 26 }), x = c.getContext('2d');
      dibuixaIcona(x, fes(34 / 26)[0], 34, 26);
      const b = el('button', { className: 'fons-forma', title: L(k) }, [c]);
      b.onclick = () => A.afegeix(fes(A.asp()));
      fs.appendChild(b);
    });
    ll.appendChild(fs);
    nota(L('fm_formes_nota'));

    // 3. els meus fons
    cap(L('fm_meus'));
    const meus = A.ls.get('fonsMeus', []);
    const actuals = S.D.peces.filter(e => e.bg);
    const inp = el('input', { type: 'text', className: 'fons-nom', value: L('fm_meu') + ' ' + (meus.length + 1), maxLength: 40 });
    const bd = bt(L('fm_desa'), () => {
      const m = A.ls.get('fonsMeus', []);
      const peces = S.D.peces.filter(e => e.bg).map(e => { const q = JSON.parse(JSON.stringify(e)); delete q.id; delete q.bg; delete q.grp; delete q.amaga; delete q.bloc; return q; });
      m.push({ nom: (inp.value || L('fm_meu')).trim().slice(0, 40), fons: S.D.fons, peces });
      A.ls.set('fonsMeus', m); A.paleta();
    });
    if (!actuals.length && (!S.D.fons || S.D.fons === 'A')) { bd.disabled = true; bd.title = L('fm_buit'); }
    ll.appendChild(el('div', { className: 'fons-crea' }, [fila([inp]), bd]));
    if (!meus.length) nota(L('fm_meus_cap'));
    meus.forEach((f, i) => mostra(A, f, f.nom, () => { const m = A.ls.get('fonsMeus', []); m.splice(i, 1); A.ls.set('fonsMeus', m); A.paleta(); }));

    // 4. fets
    cap(L('fm_fets'));
    (window.FONS_PANTALLA || []).forEach(f => mostra(A, f, L(f.k)));
  };
  // la miniatura és la teva pantalla amb aquest fons
  function mostra(A, f, nom, treu) {
    const resta = A.S.D.peces.filter(e => !e.bg);
    const D = { fons: f.fons || A.S.D.fons, peces: f.peces.map(e => Object.assign({ bg: 1 }, e)).concat(resta) };
    if (A.S.D.zona) D.zona = A.S.D.zona;
    A.posa(nom, A.miniatura(D, null, true), () => A.aplica(f), false, treu, D);
  }
  function dibuixaIcona(x, e, W, H) {
    x.fillStyle = x.strokeStyle = '#FFA82E';
    const X = v => v * W / 1000, Y = v => v * H / 1000;
    if (e.t === 'O') { x.beginPath(); x.ellipse(W / 2, H / 2, H / 2 - 2, H / 2 - 2, 0, 0, 7); if (e.g) { x.lineWidth = 3; x.stroke(); } else x.fill(); }
    else if (e.t === 'R') { x.beginPath(); if (e.r && x.roundRect) x.roundRect(X(e.x), Y(e.y), X(e.w), Y(e.h), 5); else x.rect(X(e.x), Y(e.y), X(e.w), Y(e.h)); x.fill(); }
    else if (e.t === 'L') { x.lineWidth = 3; x.beginPath(); x.moveTo(2, H - 3); x.lineTo(W - 2, 3); x.stroke(); }
    else if (e.t === 'G') { x.beginPath(); for (let i = 0; i < e.pts.length; i += 2) x.lineTo(3 + e.pts[i] * (W - 6) / 1000, 2 + e.pts[i + 1] * (H - 4) / 1000); x.closePath(); x.fill(); }
  }
})();
