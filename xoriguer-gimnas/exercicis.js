/* Xoriguer Gimnàs — biblioteca d'exercicis. Cada exercici: postures (seq), cinta, textos [ca, es, fr, en].
 * seq: [[postura, segons per arribar-hi, segons quiet], ...] i torna a començar. Una volta = una repetició (o `repsVolta`).
 * mode 'reps' (repeticions) o 'temps' (segons). costats: es fa amb un costat i després amb l'altre (la figura es gira). */
'use strict';
(function (g) {
  const { P, cama } = g.POSA;
  /** Cama en el pla del cos, comptant que la pelvis està inclinada `incl` graus endavant. */
  const camaI = (endavant, avall, incl = 0) => { const c = cama(endavant, avall); return { h: c.h + incl, g: c.g }; };
  const dret = (c = {}) => P(c);
  const terra = (c = {}) => P({ pla: false, anc: null, ...c });
  /** Assegut a una cadira: cuixes horitzontals, genolls a 90° i peus plans a terra (la cadira es posa sota el cul). */
  const SEU = (c = {}) => P({ h: [88, 7, 0], g: 88, anc: 'cul', ...c });

  // ---- postures que es repeteixen ----
  const esquat = (fondo, braços) => {
    const incl = 8 + 22 * fondo;
    const h = 5 + 95 * fondo + incl * 0, gg = 5 + 100 * fondo;
    return dret({ arrel: [incl, 0, 0], lum: [6 * fondo, 0, 0], tor: [4 * fondo, 0, 0], cap: [-12 * fondo, 0, 0],
      h: [h + incl * 0.2, 9, 8], g: gg, ...braços });
  };
  const espatllesCinta = { eE: [58, 18, -10], eD: [58, 18, -10], cE: 138, cD: 138 };
  const quadrupedia = (c = {}) => terra({ arrel: [90, 0, 0], h: [90, 4, 0], g: 90, t: -75, e: [90, 6, 0], c: 0, toca: ['mans', 'genolls'], anc: 'genolls', ...c });

  const EX = [
    // ======================== ESCALFAMENT ========================
    {
      id: 'cercles-bracos', cat: 'escalfament', zona: 'espatlles', material: 'cap', mode: 'temps', segons: 30, lineal: true,
      nom: ['Cercles de braços', 'Círculos de brazos', 'Cercles de bras', 'Arm circles'],
      passos: ['Braços estirats als costats, a l\'altura de les espatlles. Fes cercles petits cap endavant i, a poc a poc, més grans.',
        'Brazos estirados a los lados, a la altura de los hombros. Haz círculos pequeños hacia delante y, poco a poco, más grandes.',
        'Bras tendus sur les côtés, à hauteur des épaules. Fais de petits cercles vers l\'avant, puis de plus en plus grands.',
        'Arms straight out to the sides at shoulder height. Make small forward circles, then gradually bigger ones.'],
      consell: ['Espatlles baixes, lluny de les orelles.', 'Hombros bajos, lejos de las orejas.', 'Épaules basses, loin des oreilles.', 'Keep your shoulders down, away from your ears.'],
      seq: [0, 90, 180, 270, 360].map((f, i) => [dret({ e: [f, 72, 0], c: 4, anc: 'peus' }), i ? 0.4 : 0.001, 0]),
      vista: { az: 20 },
    },
    {
      id: 'rotacio-tronc', cat: 'escalfament', zona: 'esquena', material: 'cap', mode: 'reps', reps: 10,
      nom: ['Rotacions de tronc', 'Rotaciones de tronco', 'Rotations du buste', 'Torso twists'],
      passos: ['Peus a l\'amplada dels malucs i mans davant del pit. Gira el tronc a un costat i a l\'altre sense moure els malucs.',
        'Pies al ancho de las caderas y manos delante del pecho. Gira el tronco a un lado y al otro sin mover las caderas.',
        'Pieds écartés de la largeur du bassin, mains devant la poitrine. Tourne le buste d\'un côté puis de l\'autre sans bouger le bassin.',
        'Feet hip-width apart, hands in front of your chest. Rotate your upper body side to side without moving your hips.'],
      consell: ['Segueix les mans amb la mirada.', 'Sigue las manos con la mirada.', 'Suis tes mains du regard.', 'Follow your hands with your eyes.'],
      seq: (() => {
        const b = { e: [72, 22, -82], c: 105, h: [0, 8, 0] };
        const mig = dret(b), esq = dret({ ...b, lum: [0, 0, 18], tor: [0, 0, 26], cap: [0, 0, 14] }), dre = g.POSA.mira(esq);
        return [[mig, 0.6], [esq, 0.9, 0.15], [mig, 0.8], [dre, 0.9, 0.15]];
      })(),
      vista: { az: 10, el: 22 },
    },
    {
      id: 'marxa', mini: 0, cat: 'escalfament', zona: 'cames', material: 'cap', mode: 'temps', segons: 40, repsVolta: 2,
      nom: ['Marxa amb genolls amunt', 'Marcha con rodillas arriba', 'Marche genoux hauts', 'High-knee march'],
      passos: ['Camina sense moure\'t del lloc pujant els genolls fins a l\'altura dels malucs. Mou els braços com si caminessis.',
        'Camina sin moverte del sitio subiendo las rodillas hasta la altura de las caderas. Mueve los brazos como si caminaras.',
        'Marche sur place en montant les genoux à hauteur des hanches. Balance les bras comme en marchant.',
        'March on the spot, lifting your knees to hip height. Swing your arms as if walking.'],
      consell: ['Esquena dreta i mira endavant.', 'Espalda recta y mira al frente.', 'Dos droit, regard devant.', 'Keep your back straight and look ahead.'],
      seq: (() => {
        const a = dret({ hE: [78, 4, 4], gE: 92, hD: [-2, 3, 0], gD: 3, eD: [42, 8, 0], cD: 85, eE: [-28, 8, 0], cE: 70, anc: 'cul' });
        const mig = dret({ e: [5, 8, 0], c: 60, anc: 'cul' });
        return [[a, 0.42, 0.06], [mig, 0.32], [g.POSA.mira(a), 0.42, 0.06], [mig, 0.32]];
      })(),
      vista: { az: 55 },
    },
    {
      id: 'salts-estrella', cat: 'escalfament', zona: 'tot', material: 'cap', mode: 'temps', segons: 30, nivell: 2,
      nom: ['Salts d\'estrella', 'Saltos de tijera', 'Jumping jacks', 'Jumping jacks'],
      passos: ['Salta obrint les cames i pujant els braços per sobre del cap. Torna a saltar per tancar.',
        'Salta abriendo las piernas y subiendo los brazos por encima de la cabeza. Vuelve a saltar para cerrar.',
        'Saute en écartant les jambes et en levant les bras au-dessus de la tête. Ressaute pour refermer.',
        'Jump your feet apart while raising your arms overhead. Jump again to bring them back together.'],
      consell: ['Aterra suau, amb els genolls una mica doblegats. Si et cal, fes-ho sense saltar, un peu i l\'altre.',
        'Aterriza suave, con las rodillas un poco flexionadas. Si lo necesitas, hazlo sin saltar, un pie y luego el otro.',
        'Atterris en douceur, genoux légèrement fléchis. Si besoin, fais-le sans sauter, un pied après l\'autre.',
        'Land softly with slightly bent knees. If you need to, do it without jumping, one foot at a time.'],
      seq: (() => {
        const tanca = dret({ e: [0, 8, 0], c: 8, h: [0, 2, 0], g: 12, anc: 'cul' });
        const aire = dret({ e: [0, 95, 0], c: 6, h: [0, 10, 0], g: 4, salt: 0.1, pla: { E: 25, D: 25 }, anc: 'cul' });
        const obre = dret({ e: [0, 168, 0], c: 6, h: [0, 17, 6], g: 12, anc: 'cul' });
        return [[aire, 0.17], [obre, 0.17], [aire, 0.17], [tanca, 0.17]];
      })(),
      vista: { az: 8 },
    },
    {
      id: 'cercles-cintura', cat: 'escalfament', zona: 'esquena', material: 'cap', mode: 'reps', reps: 8, lineal: true,
      nom: ['Cercles de cintura', 'Círculos de cintura', 'Cercles de la taille', 'Waist circles'],
      passos: ['Mans als malucs i peus una mica oberts. Fes cercles amples amb el tronc, primer cap a un costat i després cap a l\'altre.',
        'Manos en las caderas y pies un poco abiertos. Haz círculos amplios con el tronco, primero hacia un lado y luego hacia el otro.',
        'Mains sur les hanches, pieds un peu écartés. Fais de grands cercles avec le buste, d\'un côté puis de l\'autre.',
        'Hands on your hips, feet slightly apart. Make wide circles with your upper body, one way and then the other.'],
      consell: ['Moviment lent i sense forçar.', 'Movimiento lento y sin forzar.', 'Mouvement lent, sans forcer.', 'Move slowly, without forcing.'],
      seq: (() => {
        const b = { e: [-18, 40, -72], c: 92, h: [0, 9, 0] };
        return [[0, 1], [1, 0], [0, -1], [-1, 0], [0, 1]].map(([f, l], i) => [dret({ ...b, lum: [12 * f, 12 * l, 0], tor: [10 * f, 10 * l, 0], cap: [-4 * f, 0, 0] }), i ? 0.55 : 0.001]);
      })(),
      vista: { az: 35 },
    },
    {
      id: 'balanceig-cames', cat: 'escalfament', zona: 'cames', material: 'cap', mode: 'reps', reps: 12, costats: true,
      nom: ['Balanceig de cames', 'Balanceo de piernas', 'Balancier de jambe', 'Leg swings'],
      passos: ['Recolza\'t en una paret o una cadira si vols. Balanceja una cama endavant i enrere, relaxada, cada cop una mica més amunt.',
        'Apóyate en una pared o una silla si quieres. Balancea una pierna adelante y atrás, relajada, cada vez un poco más arriba.',
        'Appuie-toi à un mur ou une chaise si tu veux. Balance une jambe d\'avant en arrière, détendue, un peu plus haut à chaque fois.',
        'Hold a wall or chair if you like. Swing one leg forward and back, relaxed, a little higher each time.'],
      consell: ['El tronc no es mou: només la cama.', 'El tronco no se mueve: solo la pierna.', 'Le buste ne bouge pas : seulement la jambe.', 'Your upper body stays still: only the leg moves.'],
      seq: (() => {
        const b = { e: [8, 38, 0], c: 15, hD: [0, 4, 0], gD: 4, anc: 'peusD' };
        const davant = dret({ ...b, hE: [55, 3, 0], gE: 12, pla: { D: 0, E: -15 } }), darrere = dret({ ...b, hE: [-28, 3, 0], gE: 18, lum: [-4, 0, 0], pla: { D: 0, E: 20 } });
        return [[davant, 0.7], [darrere, 0.7]];
      })(),
      vista: { az: 80 },
    },
    {
      id: 'esquat-lent', cat: 'escalfament', zona: 'cames', material: 'cap', mode: 'reps', reps: 10,
      nom: ['Esquat lent', 'Sentadilla lenta', 'Squat lent', 'Slow squat'],
      passos: ['Peus a l\'amplada de les espatlles. Baixa com si t\'asseguessis en una cadira, amb els braços endavant, i torna a pujar.',
        'Pies al ancho de los hombros. Baja como si te sentaras en una silla, con los brazos al frente, y vuelve a subir.',
        'Pieds écartés de la largeur des épaules. Descends comme pour t\'asseoir sur une chaise, bras devant, puis remonte.',
        'Feet shoulder-width apart. Lower yourself as if sitting on a chair, arms forward, then stand back up.'],
      consell: ['Els genolls van en la mateixa direcció que les puntes dels peus.', 'Las rodillas van en la misma dirección que las puntas de los pies.', 'Les genoux vont dans la même direction que les pointes de pied.', 'Knees point the same way as your toes.'],
      seq: (() => {
        const dalt = esquat(0, { e: [10, 10, 0], c: 10 }), baix = esquat(0.85, { e: [88, 10, 0], c: 5 });
        return [[dalt, 1.1, 0.25], [baix, 1.6, 0.3]];
      })(),
      vista: { az: 62 },
    },

    // ---- Escalfament articular (de dalt a baix), demanat el 16/12/2026 ----
    {
      id: 'cercles-canells', cat: 'escalfament', zona: 'braços', material: 'cap', mode: 'temps', segons: 20, lineal: true, repsVolta: 6,
      nom: ['Cercles de canells', 'Círculos de muñecas', 'Cercles des poignets', 'Wrist circles'],
      passos: ['Colzes doblegats i mans davant teu, amb el puny tancat. Fes cercles amb els canells cap a la dreta i després cap a l\'esquerra.',
        'Codos doblados y manos delante, con el puño cerrado. Haz círculos con las muñecas hacia la derecha y luego hacia la izquierda.',
        'Coudes fléchis, mains devant toi, poings fermés. Fais des cercles avec les poignets vers la droite puis vers la gauche.',
        'Elbows bent, hands in front of you, fists closed. Circle your wrists to the right, then to the left.'],
      consell: ['Només es mouen les mans: els avantbraços queden quiets.', 'Solo se mueven las manos: los antebrazos quedan quietos.', 'Seules les mains bougent : les avant-bras restent immobiles.', 'Only your hands move: keep your forearms still.'],
      seq: (() => {
        const b = { e: [12, 14, 0], c: 82 }, s = [];
        for (const dir of [1, -1]) for (let v = 0; v < 3; v++) for (let i = 0; i < 8; i++) {
          const a = dir * i * Math.PI / 4;
          s.push([dret({ ...b, m: [38 * Math.cos(a), 32 * Math.sin(a)] }), 0.13]);
        }
        return s;
      })(),
      vista: { az: 35, el: 10, dist: 2.8, y: 1.15 },
    },
    {
      id: 'colzes', cat: 'escalfament', zona: 'braços', material: 'cap', mode: 'reps', reps: 12,
      nom: ['Doblegar colzes', 'Doblar codos', 'Flexion des coudes', 'Elbow bends'],
      passos: ['Braços enganxats al cos. Doblega els dos colzes alhora per pujar les mans cap a les espatlles i torna-les a baixar.',
        'Brazos pegados al cuerpo. Dobla los dos codos a la vez para subir las manos hacia los hombros y vuelve a bajarlas.',
        'Bras le long du corps. Plie les deux coudes en même temps pour monter les mains vers les épaules, puis redescends-les.',
        'Arms close to your body. Bend both elbows at the same time to bring your hands up to your shoulders, then lower them.'],
      consell: ['Els colzes no es mouen del costat del cos.', 'Los codos no se separan del cuerpo.', 'Les coudes restent collés au corps.', 'Keep your elbows by your sides.'],
      seq: [[dret({ e: [-4, 8, 0], c: 8 }), 0.6, 0.05], [dret({ e: [8, 8, 0], c: 138 }), 0.6, 0.05]],
      vista: { az: 40 },
    },
    {
      id: 'cap-si', cat: 'escalfament', zona: 'coll', material: 'cap', mode: 'reps', reps: 8,
      nom: ['Dir que sí amb el cap', 'Decir sí con la cabeza', 'Dire oui de la tête', 'Head nods'],
      passos: ['Dret i amb les espatlles relaxades. Baixa la barbeta cap al pit i després mira una mica amunt, a poc a poc.',
        'De pie y con los hombros relajados. Baja la barbilla hacia el pecho y luego mira un poco hacia arriba, despacio.',
        'Debout, épaules détendues. Descends le menton vers la poitrine puis regarde un peu vers le haut, lentement.',
        'Stand with relaxed shoulders. Lower your chin to your chest, then look up a little, slowly.'],
      consell: ['Sense tirar el cap enrere de cop.', 'Sin echar la cabeza atrás de golpe.', 'Sans jeter la tête en arrière.', 'Don\'t throw your head back.'],
      seq: [[dret({ cap: [32, 0, 0] }), 1.0, 0.15], [dret({ cap: [-22, 0, 0] }), 1.1, 0.15]],
      vista: { az: 70, el: 12, dist: 3.4 },
    },
    {
      id: 'cap-no', cat: 'escalfament', zona: 'coll', material: 'cap', mode: 'reps', reps: 8,
      nom: ['Dir que no amb el cap', 'Decir no con la cabeza', 'Dire non de la tête', 'Head turns'],
      passos: ['Dret i amb les espatlles quietes. Gira el cap per mirar per sobre d\'una espatlla i després de l\'altra.',
        'De pie y con los hombros quietos. Gira la cabeza para mirar por encima de un hombro y luego del otro.',
        'Debout, épaules immobiles. Tourne la tête pour regarder au-dessus d\'une épaule puis de l\'autre.',
        'Stand with your shoulders still. Turn your head to look over one shoulder, then the other.'],
      consell: ['Gira fins on puguis sense que faci mal.', 'Gira hasta donde puedas sin que duela.', 'Tourne aussi loin que possible sans douleur.', 'Turn only as far as is comfortable.'],
      seq: [[dret({ cap: [0, 0, 55] }), 1.0, 0.15], [dret({ cap: [0, 0, -55] }), 1.4, 0.15]],
      vista: { az: 15, el: 12, dist: 3.4 },
    },
    {
      id: 'espatlles-enrere', cat: 'escalfament', zona: 'espatlles', material: 'cap', mode: 'reps', reps: 10, lineal: true,
      nom: ['Rodar espatlles enrere', 'Rotar hombros hacia atrás', 'Rouler les épaules vers l\'arrière', 'Backward shoulder rolls'],
      passos: ['Braços relaxats. Puja les espatlles cap a les orelles, porta-les enrere, baixa-les i torna-les endavant, fent un cercle.',
        'Brazos relajados. Sube los hombros hacia las orejas, llévalos atrás, bájalos y vuelve adelante, haciendo un círculo.',
        'Bras détendus. Monte les épaules vers les oreilles, ramène-les en arrière, descends-les puis reviens devant, en faisant un cercle.',
        'Arms relaxed. Lift your shoulders to your ears, draw them back, lower them and bring them forward in a circle.'],
      consell: ['Cercles grans i lents.', 'Círculos grandes y lentos.', 'De grands cercles lents.', 'Big, slow circles.'],
      seq: Array.from({ length: 9 }, (_, i) => {
        const a = i * Math.PI / 4;
        return [dret({ o: [2.5 + 5 * Math.sin(a), 5 * Math.cos(a)], e: [3 - 8 * Math.cos(a), 7, 0], cap: [-3 * Math.cos(a), 0, 0] }), i ? 0.22 : 0.001];
      }),
      vista: { az: 62, el: 8, dist: 2.4, y: 1.25 },
    },
    {
      id: 'bracos-enrere', cat: 'escalfament', zona: 'espatlles', material: 'cap', mode: 'reps', reps: 10, lineal: true,
      nom: ['Molinet de braços enrere', 'Molinillo de brazos hacia atrás', 'Moulinets de bras vers l\'arrière', 'Backward arm circles'],
      passos: ['Braços estirats. Puja\'ls per davant, passa\'ls per sobre del cap i baixa\'ls per darrere, fent cercles grans.',
        'Brazos estirados. Súbelos por delante, pásalos por encima de la cabeza y bájalos por detrás, haciendo círculos grandes.',
        'Bras tendus. Monte-les par l\'avant, passe-les au-dessus de la tête et redescends-les par l\'arrière, en grands cercles.',
        'Arms straight. Raise them in front, take them over your head and down behind you in big circles.'],
      consell: ['Fes-ho a poc a poc i amb els braços relaxats.', 'Hazlo despacio y con los brazos relajados.', 'Lentement, bras détendus.', 'Go slowly with relaxed arms.'],
      seq: Array.from({ length: 9 }, (_, i) => {
        const f = i * 45, darrere = Math.max(0, -Math.sin(f * Math.PI / 180));
        return [dret({ e: [f, 12 + 30 * darrere, 0], c: 6 }), i ? 0.26 : 0.001];
      }),
      vista: { az: 75, el: 10 },
    },
    {
      id: 'genoll-ma', cat: 'escalfament', zona: 'cames', material: 'cap', mode: 'reps', reps: 12, repsVolta: 2,
      nom: ['Genoll amunt i toca\'l', 'Rodilla arriba y tócala', 'Genou levé et touche', 'Knee lift and touch'],
      passos: ['Puja un genoll doblegant la cama i toca\'l amb la mà del mateix costat. Baixa i fes-ho amb l\'altre.',
        'Sube una rodilla doblando la pierna y tócala con la mano del mismo lado. Baja y hazlo con la otra.',
        'Monte un genou en pliant la jambe et touche-le avec la main du même côté. Redescends et change de côté.',
        'Lift one knee, bending the leg, and touch it with the hand on the same side. Lower it and switch.'],
      consell: ['Esquena dreta: és el genoll el que puja a buscar la mà.', 'Espalda recta: es la rodilla la que sube a buscar la mano.', 'Dos droit : c\'est le genou qui monte vers la main.', 'Back straight: bring the knee up to your hand.'],
      seq: (() => {
        const a = dret({ hE: [100, 4, 6], gE: 100, eE: [32, 16, -40], cE: 60, eD: [-10, 10, 0], cD: 35, lum: [6, 0, 0], tor: [4, 0, 0], cap: [12, 0, 0], anc: 'cul' });
        const mig = dret({ e: [2, 9, 0], c: 25, anc: 'cul' });
        return [[a, 0.6, 0.15], [mig, 0.5], [g.POSA.mira(a), 0.6, 0.15], [mig, 0.5]];
      })(),
      vista: { az: 50 },
    },
    {
      id: 'cintura-cercles', cat: 'escalfament', zona: 'esquena', material: 'cap', mode: 'reps', reps: 8, lineal: true, repsVolta: 2,
      nom: ['Cercles de cintura amb els malucs', 'Círculos de cadera', 'Cercles du bassin', 'Hip circles'],
      passos: ['Mans a la cintura i genolls una mica doblegats. Dibuixa cercles amb els malucs cap a la dreta i després cap a l\'esquerra.',
        'Manos en la cintura y rodillas un poco dobladas. Dibuja círculos con las caderas hacia la derecha y luego hacia la izquierda.',
        'Mains sur les hanches, genoux légèrement fléchis. Dessine des cercles avec le bassin vers la droite puis vers la gauche.',
        'Hands on your waist, knees slightly bent. Draw circles with your hips to the right, then to the left.'],
      consell: ['El cap i les espatlles es mouen poc.', 'La cabeza y los hombros se mueven poco.', 'La tête et les épaules bougent peu.', 'Keep your head and shoulders fairly still.'],
      seq: (() => {
        const b = { e: [-18, 40, -72], c: 92 }, s = [];
        for (const dir of [1, -1]) for (let i = 0; i < 8; i++) {
          const a = dir * i * Math.PI / 4, x = 7 * Math.sin(a), z = 9 * Math.cos(a);
          s.push([dret({ ...b, arrel: [x * 0.4, 0, 0], lum: [-x * 0.3, -z * 0.3, 0], hE: [6 - x, 2 + z, 0], hD: [6 - x, 2 - z, 0], g: 10 }), 0.2]);
        }
        return s;
      })(),
      vista: { az: 30 },
    },
    {
      id: 'genolls-cercles', cat: 'escalfament', zona: 'cames', material: 'cap', mode: 'reps', reps: 8, lineal: true, repsVolta: 2,
      nom: ['Cercles de genolls', 'Círculos de rodillas', 'Cercles des genoux', 'Knee circles'],
      passos: ['Peus junts, genolls una mica doblegats i mans sobre els genolls. Fes cercles amb els genolls cap a fora i després cap a dins.',
        'Pies juntos, rodillas un poco dobladas y manos sobre las rodillas. Haz círculos con las rodillas hacia fuera y luego hacia dentro.',
        'Pieds joints, genoux légèrement fléchis, mains sur les genoux. Fais des cercles avec les genoux vers l\'extérieur puis vers l\'intérieur.',
        'Feet together, knees slightly bent, hands on your knees. Circle your knees outwards, then inwards.'],
      consell: ['Moviment suau, sense forçar els genolls.', 'Movimiento suave, sin forzar las rodillas.', 'Mouvement doux, sans forcer les genoux.', 'Move gently, without straining your knees.'],
      seq: (() => {
        const s = [];
        for (const dir of [1, -1]) for (let i = 0; i < 8; i++) {
          const a = dir * i * Math.PI / 4, c = Math.cos(a), sn = Math.sin(a);
          s.push([dret({ arrel: [45, 0, 0], lum: [25, 0, 0], tor: [15, 0, 0], cap: [-30, 0, 0],
            h: [70 + 8 * sn, 2 + 7 * c, 12 * c], g: 50 + 14 * sn, e: [30, -10, 0], c: 40, anc: 'peus' }), 0.22]);
        }
        return s;
      })(),
      vista: { az: 40, dist: 3.4, y: 0.6 },
    },
    {
      id: 'cercles-turmell', cat: 'escalfament', zona: 'cames', material: 'cap', mode: 'temps', segons: 20, lineal: true, costats: true, repsVolta: 6,
      nom: ['Cercles de turmell', 'Círculos de tobillo', 'Cercles de cheville', 'Ankle circles'],
      passos: ['Recolza la punta d\'un peu a terra i fes cercles amb el turmell cap a la dreta i després cap a l\'esquerra. Després, l\'altre peu.',
        'Apoya la punta de un pie en el suelo y haz círculos con el tobillo hacia la derecha y luego hacia la izquierda. Después, el otro pie.',
        'Pose la pointe d\'un pied au sol et fais des cercles avec la cheville vers la droite puis vers la gauche. Ensuite, l\'autre pied.',
        'Rest the toes of one foot on the floor and circle your ankle to the right, then to the left. Then the other foot.'],
      consell: ['El pes, a la cama de recolzament.', 'El peso, en la pierna de apoyo.', 'Le poids sur la jambe d\'appui.', 'Keep your weight on the standing leg.'],
      seq: (() => {
        const b = { e: [-18, 40, -72], c: 92 }, s = [];
        for (const dir of [1, -1]) for (let v = 0; v < 3; v++) for (let i = 0; i < 8; i++) {
          const a = dir * i * Math.PI / 4;
          s.push([dret({ ...b, hE: [20 + 6 * Math.cos(a), 5 + 6 * Math.sin(a), 8 * Math.sin(a)], gE: 48 + 6 * Math.cos(a), hD: [0, 3, 0], gD: 4,
            punta: 'E', pla: { D: 0 }, anc: 'peusD' }), 0.17]);
        }
        return s;
      })(),
      vista: { az: 55, el: 16, dist: 2.3, y: 0.45 },
    },

    // ======================== FORÇA ========================
    {
      id: 'esquat-cinta', cat: 'forca', zona: 'cames', material: 'cinta', mode: 'reps', reps: 12, nivell: 2,
      nom: ['Esquat amb cinta', 'Sentadilla con banda', 'Squat avec élastique', 'Band squat'],
      passos: ['Trepitja la cinta amb els dos peus i aguanta-la a l\'altura de les espatlles. Baixa fins que les cuixes quedin gairebé horitzontals i puja empenyent amb els talons.',
        'Pisa la banda con los dos pies y sujétala a la altura de los hombros. Baja hasta que los muslos queden casi horizontales y sube empujando con los talones.',
        'Place l\'élastique sous les deux pieds et tiens-le à hauteur des épaules. Descends jusqu\'à ce que les cuisses soient presque horizontales et remonte en poussant sur les talons.',
        'Stand on the band with both feet and hold it at shoulder height. Lower until your thighs are almost level, then push up through your heels.'],
      consell: ['Pit amunt i esquena recta tota l\'estona.', 'Pecho arriba y espalda recta todo el rato.', 'Poitrine haute et dos droit tout le temps.', 'Chest up and back straight the whole time.'],
      seq: [[esquat(0, espatllesCinta), 1.0, 0.2], [esquat(0.9, espatllesCinta), 1.6, 0.2]],
      cinta: { punts: ['maE', 'peuE', 'peuD', 'maD'], sota: true, folgat: 0.97 },
      vista: { az: 50 },
    },
    {
      id: 'rem-cinta', cat: 'forca', zona: 'esquena', material: 'cinta', ancora: true, mode: 'reps', reps: 12,
      nom: ['Rem amb cinta', 'Remo con banda', 'Rowing avec élastique', 'Band row'],
      passos: ['Lliga la cinta al pom d\'una porta tancada, a l\'altura del pit. Estira cap a tu portant els colzes enrere i junta les espatlles.',
        'Ata la banda al pomo de una puerta cerrada, a la altura del pecho. Tira hacia ti llevando los codos atrás y junta los omóplatos.',
        'Attache l\'élastique à la poignée d\'une porte fermée, à hauteur de poitrine. Tire vers toi en ramenant les coudes en arrière et serre les omoplates.',
        'Anchor the band to the handle of a closed door at chest height. Pull towards you, driving your elbows back and squeezing your shoulder blades.'],
      consell: ['No arronsis les espatlles ni tiris el cos enrere.', 'No encojas los hombros ni eches el cuerpo atrás.', 'Ne hausse pas les épaules et ne bascule pas en arrière.', 'Don\'t shrug or lean back.'],
      seq: (() => {
        const b = { h: [12, 6, 4], g: 16, arrel: [6, 0, 0], anc: 'peus' };
        return [[dret({ ...b, e: [80, 10, 0], c: 4 }), 1.3, 0.2], [dret({ ...b, e: [-12, 18, 0], c: 105, tor: [-6, 0, 0] }), 1.0, 0.4]];
      })(),
      cinta: { punts: ['maE', 'porta', 'maD'], folgat: 0.98 },
      porta: { z: 1.35, gir: 180, alt: 1.1 },
      vista: { az: 72, dist: 5 },
    },
    {
      id: 'press-pit-cinta', cat: 'forca', zona: 'pit', material: 'cinta', ancora: true, mode: 'reps', reps: 12,
      nom: ['Press de pit amb cinta', 'Press de pecho con banda', 'Développé poitrine avec élastique', 'Band chest press'],
      passos: ['D\'esquena a la porta, amb la cinta passada per darrere a l\'altura del pit. Empeny endavant fins a estirar els braços i torna a poc a poc.',
        'De espaldas a la puerta, con la banda pasada por detrás a la altura del pecho. Empuja hacia delante hasta estirar los brazos y vuelve despacio.',
        'Dos à la porte, l\'élastique passé derrière toi à hauteur de poitrine. Pousse devant jusqu\'à tendre les bras et reviens lentement.',
        'Stand with your back to the door, band behind you at chest height. Press forward until your arms are straight, then return slowly.'],
      consell: ['Un peu una mica endavant per no perdre l\'equilibri.', 'Un pie un poco adelantado para no perder el equilibrio.', 'Un pied un peu en avant pour garder l\'équilibre.', 'Put one foot slightly forward for balance.'],
      seq: (() => {
        const b = { hE: [16, 5, 6], gE: 14, hD: [-12, 5, 6], gD: 6, arrel: [6, 0, 0], anc: 'peus' };
        return [[dret({ ...b, e: [18, 62, 0], c: 105 }), 1.2, 0.2], [dret({ ...b, e: [86, 12, 0], c: 6 }), 1.0, 0.3]];
      })(),
      cinta: { punts: ['maE', 'porta', 'maD'], folgat: 0.9 },
      porta: { z: -1.0, alt: 1.25 },
      vista: { az: 65, dist: 5 },
    },
    {
      id: 'curl-cinta', cat: 'forca', zona: 'braços', material: 'cinta', mode: 'reps', reps: 12,
      nom: ['Curl de bíceps amb cinta', 'Curl de bíceps con banda', 'Curl biceps avec élastique', 'Band biceps curl'],
      passos: ['Trepitja la cinta i agafa-la amb els palmells endavant. Doblega els colzes per pujar les mans fins a les espatlles i baixa a poc a poc.',
        'Pisa la banda y sujétala con las palmas hacia delante. Dobla los codos para subir las manos hasta los hombros y baja despacio.',
        'Place l\'élastique sous les pieds, paumes vers l\'avant. Plie les coudes pour monter les mains aux épaules et redescends lentement.',
        'Stand on the band, palms facing forward. Bend your elbows to bring your hands to your shoulders, then lower slowly.'],
      consell: ['Colzes enganxats al cos: no es mouen.', 'Codos pegados al cuerpo: no se mueven.', 'Coudes collés au corps : ils ne bougent pas.', 'Keep your elbows by your sides: they don\'t move.'],
      seq: [[dret({ e: [4, 9, 0], c: 8, h: [0, 6, 0] }), 1.2, 0.2], [dret({ e: [10, 9, 0], c: 142, h: [0, 6, 0] }), 1.0, 0.2]],
      cinta: { punts: ['maE', 'peuE', 'peuD', 'maD'], sota: true, folgat: 0.98 },
      vista: { az: 40 },
    },
    {
      id: 'press-espatlles-cinta', cat: 'forca', zona: 'espatlles', material: 'cinta', mode: 'reps', reps: 10, nivell: 2,
      nom: ['Press d\'espatlles amb cinta', 'Press de hombros con banda', 'Développé épaules avec élastique', 'Band shoulder press'],
      passos: ['Trepitja la cinta i porta les mans a l\'altura de les espatlles. Empeny cap amunt fins a estirar els braços i baixa controlant.',
        'Pisa la banda y lleva las manos a la altura de los hombros. Empuja hacia arriba hasta estirar los brazos y baja controlando.',
        'Place l\'élastique sous les pieds et monte les mains à hauteur des épaules. Pousse vers le haut jusqu\'à tendre les bras et redescends en contrôlant.',
        'Stand on the band and bring your hands to shoulder height. Press up until your arms are straight, then lower with control.'],
      consell: ['Tensa l\'abdomen per no arquejar l\'esquena.', 'Aprieta el abdomen para no arquear la espalda.', 'Gaine les abdos pour ne pas cambrer le dos.', 'Brace your stomach so you don\'t arch your back.'],
      seq: [[dret({ e: [12, 78, 82], c: 100, h: [0, 7, 0] }), 1.2, 0.2], [dret({ e: [12, 165, 82], c: 8, h: [0, 7, 0] }), 1.0, 0.2]],
      cinta: { punts: ['maE', 'peuE', 'peuD', 'maD'], sota: true, folgat: 1.0 },
      vista: { az: 18, el: 6 },
    },
    {
      id: 'elevacions-laterals', cat: 'forca', zona: 'espatlles', material: 'cinta', mode: 'reps', reps: 12,
      nom: ['Elevacions laterals amb cinta', 'Elevaciones laterales con banda', 'Élévations latérales avec élastique', 'Band lateral raises'],
      passos: ['Trepitja la cinta i, amb els braços gairebé estirats, puja\'ls pels costats fins a l\'altura de les espatlles.',
        'Pisa la banda y, con los brazos casi estirados, súbelos por los lados hasta la altura de los hombros.',
        'Place l\'élastique sous les pieds et, bras presque tendus, monte-les sur les côtés jusqu\'à hauteur des épaules.',
        'Stand on the band and, with arms almost straight, raise them out to the sides to shoulder height.'],
      consell: ['No passis de l\'altura de les espatlles.', 'No pases de la altura de los hombros.', 'Ne dépasse pas la hauteur des épaules.', 'Don\'t go above shoulder height.'],
      seq: [[dret({ e: [6, 10, 0], c: 14, h: [0, 6, 0] }), 1.2, 0.15], [dret({ e: [10, 84, 0], c: 14, h: [0, 6, 0] }), 1.0, 0.3]],
      cinta: { punts: ['maE', 'peuE', 'peuD', 'maD'], sota: true, folgat: 0.98 },
      vista: { az: 10 },
    },
    {
      id: 'obertures-cinta', cat: 'forca', zona: 'esquena', material: 'cinta', mode: 'reps', reps: 15,
      nom: ['Obertures amb cinta', 'Aperturas con banda', 'Écartés avec élastique', 'Band pull-aparts'],
      passos: ['Aguanta la cinta davant teu amb els braços estirats a l\'altura de les espatlles. Obre els braços fins que la cinta et toqui el pit.',
        'Sujeta la banda delante de ti con los brazos estirados a la altura de los hombros. Abre los brazos hasta que la banda te toque el pecho.',
        'Tiens l\'élastique devant toi, bras tendus à hauteur des épaules. Ouvre les bras jusqu\'à ce que l\'élastique touche ta poitrine.',
        'Hold the band in front of you, arms straight at shoulder height. Pull your arms apart until the band touches your chest.'],
      consell: ['Junta les escàpules al final de cada obertura.', 'Junta los omóplatos al final de cada apertura.', 'Serre les omoplates à la fin de chaque écarté.', 'Squeeze your shoulder blades together at the end.'],
      seq: [[dret({ e: [88, 6, 0], c: 4, h: [0, 6, 0] }), 1.0, 0.15], [dret({ e: [88, 84, 0], c: 4, h: [0, 6, 0], tor: [-5, 0, 0] }), 1.0, 0.4]],
      cinta: { punts: ['maE', 'maD'], folgat: 1.0 },
      vista: { az: 28, el: 28 },
    },
    {
      id: 'pes-mort-cinta', cat: 'forca', zona: 'cames', material: 'cinta', mode: 'reps', reps: 12, nivell: 2,
      nom: ['Pes mort romanès amb cinta', 'Peso muerto rumano con banda', 'Soulevé de terre roumain avec élastique', 'Band Romanian deadlift'],
      passos: ['Trepitja la cinta amb els genolls una mica doblegats. Tira els malucs enrere i baixa les mans per davant de les cames amb l\'esquena recta. Puja empenyent els malucs endavant.',
        'Pisa la banda con las rodillas un poco flexionadas. Lleva las caderas atrás y baja las manos por delante de las piernas con la espalda recta. Sube empujando las caderas hacia delante.',
        'Place l\'élastique sous les pieds, genoux légèrement fléchis. Recule les hanches et descends les mains le long des jambes, dos droit. Remonte en poussant les hanches vers l\'avant.',
        'Stand on the band with soft knees. Push your hips back and lower your hands down the front of your legs with a straight back. Stand up by driving your hips forward.'],
      consell: ['L\'esquena no s\'arrodoneix mai.', 'La espalda no se redondea nunca.', 'Le dos ne s\'arrondit jamais.', 'Never round your back.'],
      seq: (() => {
        const dalt = dret({ e: [4, 6, 0], c: 6, h: [3, 6, 0], g: 10 });
        const baix = dret({ arrel: [58, 0, 0], h: [56, 6, 0], g: 20, e: [62, 6, 0], c: 4, cap: [-14, 0, 0] });
        return [[dalt, 1.2, 0.2], [baix, 1.6, 0.2]];
      })(),
      cinta: { punts: ['maE', 'peuE', 'peuD', 'maD'], sota: true, folgat: 0.98 },
      vista: { az: 78 },
    },
    {
      id: 'passes-laterals', cat: 'forca', zona: 'cames', material: 'cinta', mode: 'reps', reps: 12, repsVolta: 2,
      nom: ['Passes laterals amb cinta', 'Pasos laterales con banda', 'Pas chassés avec élastique', 'Banded side steps'],
      passos: ['Posa la cinta en rodó per sobre dels genolls. Mig ajupit, fes passes curtes cap al costat sense que els genolls s\'ajuntin.',
        'Pon la banda en círculo por encima de las rodillas. Medio agachado, da pasos cortos hacia el lado sin que las rodillas se junten.',
        'Place la mini-bande au-dessus des genoux. En demi-flexion, fais de petits pas sur le côté sans que les genoux se rapprochent.',
        'Put a loop band just above your knees. In a half squat, take short steps to the side without letting your knees cave in.'],
      consell: ['Mantén l\'alçada: no t\'aixequis entre passa i passa.', 'Mantén la altura: no te levantes entre paso y paso.', 'Garde la même hauteur : ne te relève pas entre les pas.', 'Stay low: don\'t stand up between steps.'],
      seq: (() => {
        const b = { arrel: [18, 0, 0], lum: [4, 0, 0], e: [40, 15, 0], c: 80, anc: 'cul' };
        const ample = dret({ ...b, hE: [52, 17, 6], hD: [52, 17, 6], g: 58 });
        const estret = dret({ ...b, hE: [52, 7, 6], hD: [52, 7, 6], g: 58 });
        const ampleE = dret({ ...b, hE: [56, 24, 6], gE: 62, hD: [50, 9, 6], gD: 56, pla: { E: 0, D: 0 } });
        return [[ample, 0.5, 0.1], [estret, 0.5, 0.1], [ampleE, 0.5, 0.1], [estret, 0.5, 0.1]];
      })(),
      cinta: { punts: ['cuixaFE', 'cuixaFD', 'cuixaRD', 'cuixaRE'], tancada: true, folgat: 1.0 },
      vista: { az: 18, el: 14 },
    },
    {
      id: 'triceps-cinta', cat: 'forca', zona: 'braços', material: 'cinta', mode: 'reps', reps: 12,
      nom: ['Extensió de tríceps amb cinta', 'Extensión de tríceps con banda', 'Extension triceps avec élastique', 'Band triceps extension'],
      passos: ['Trepitja la cinta amb el peu de darrere i passa-la per l\'esquena. Amb les mans darrere el cap, estira els braços cap amunt.',
        'Pisa la banda con el pie de atrás y pásala por la espalda. Con las manos detrás de la cabeza, estira los brazos hacia arriba.',
        'Place l\'élastique sous le pied arrière et fais-le passer dans ton dos. Mains derrière la tête, tends les bras vers le haut.',
        'Stand on the band with your back foot and run it up your back. With hands behind your head, straighten your arms upward.'],
      consell: ['Colzes a prop del cap, apuntant amunt.', 'Codos cerca de la cabeza, apuntando arriba.', 'Coudes près de la tête, pointés vers le haut.', 'Keep your elbows close to your head, pointing up.'],
      seq: (() => {
        const b = { hE: [-12, 5, 6], gE: 6, hD: [14, 5, 4], gD: 10, anc: 'peus' };
        return [[dret({ ...b, e: [168, 16, 25], c: 138, cap: [8, 0, 0] }), 1.2, 0.2], [dret({ ...b, e: [170, 12, 25], c: 10 }), 1.0, 0.2]];
      })(),
      cinta: { punts: ['maE', 'espatlles', 'lumbar', 'peuE'], folgat: 0.98 },
      vista: { az: 120, el: 8 },
    },
    {
      id: 'flexions', cat: 'forca', zona: 'pit', material: 'cap', mode: 'reps', reps: 10, nivell: 2, estoreta: true,
      nom: ['Flexions', 'Flexiones', 'Pompes', 'Push-ups'],
      passos: ['Mans a terra una mica més obertes que les espatlles i el cos recte del cap als peus. Baixa el pit a prop de terra i torna a pujar.',
        'Manos en el suelo un poco más abiertas que los hombros y el cuerpo recto de la cabeza a los pies. Baja el pecho cerca del suelo y vuelve a subir.',
        'Mains au sol un peu plus larges que les épaules, corps droit de la tête aux pieds. Descends la poitrine près du sol et remonte.',
        'Hands on the floor slightly wider than your shoulders, body straight from head to heels. Lower your chest close to the floor and push back up.'],
      consell: ['Més fàcil: amb els genolls a terra o amb les mans en una taula.', 'Más fácil: con las rodillas en el suelo o con las manos en una mesa.', 'Plus facile : genoux au sol ou mains sur une table.', 'Easier: knees on the floor, or hands on a table.'],
      seq: (() => {
        const b = { pla: false, h: [0, 4, 0], g: 0, t: -8, toca: ['mans', 'puntes'], anc: 'mans', cap: [-8, 0, 0] };
        return [[P({ ...b, arrel: [76, 0, 0], e: [94, 18, 0], c: 4 }), 1.0, 0.2], [P({ ...b, arrel: [84, 0, 0], e: [42, 55, 0], c: 72 }), 1.3, 0.15]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 75, el: 14 },
    },
    {
      id: 'pont-glutis', cat: 'forca', zona: 'cames', material: 'cap', mode: 'reps', reps: 12, estoreta: true,
      nom: ['Pont de glutis', 'Puente de glúteos', 'Pont fessier', 'Glute bridge'],
      passos: ['Estirat panxa amunt, genolls doblegats i peus a terra. Puja els malucs fins que el cos quedi recte de les espatlles als genolls i baixa a poc a poc.',
        'Tumbado boca arriba, rodillas flexionadas y pies en el suelo. Sube las caderas hasta que el cuerpo quede recto de los hombros a las rodillas y baja despacio.',
        'Allongé sur le dos, genoux pliés, pieds au sol. Monte les hanches jusqu\'à aligner épaules et genoux, puis redescends lentement.',
        'Lie on your back, knees bent, feet flat. Lift your hips until your body is straight from shoulders to knees, then lower slowly.'],
      consell: ['Estreny els glutis a dalt de tot.', 'Aprieta los glúteos arriba del todo.', 'Serre les fessiers en haut.', 'Squeeze your glutes at the top.'],
      seq: (() => {
        const b = { pla: true, e: [-4, 14, 0], c: 4, g: 95, toca: ['esquena', 'peus'], anc: 'peus' };
        return [[P({ ...b, arrel: [-90, 0, 0], h: [62, 7, 0] }), 1.2, 0.2], [P({ ...b, arrel: [-70, 0, 0], h: [6, 7, 0], toca: ['esquena', 'peus'] }), 1.0, 0.6]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 82, el: 14 },
    },
    {
      id: 'zancada', cat: 'forca', zona: 'cames', material: 'cap', mode: 'reps', reps: 10, costats: true,
      nom: ['Zancada estàtica', 'Zancada estática', 'Fente statique', 'Split squat'],
      passos: ['Un peu endavant i l\'altre enrere, recolzat a la punta. Baixa fins que el genoll de darrere gairebé toqui a terra i torna a pujar.',
        'Un pie adelante y el otro atrás, apoyado en la punta. Baja hasta que la rodilla de atrás casi toque el suelo y vuelve a subir.',
        'Un pied devant, l\'autre derrière sur la pointe. Descends jusqu\'à ce que le genou arrière frôle le sol et remonte.',
        'One foot forward, the other back on its toes. Lower until your back knee almost touches the floor, then rise again.'],
      consell: ['El genoll de davant no passa de la punta del peu.', 'La rodilla de delante no pasa de la punta del pie.', 'Le genou avant ne dépasse pas la pointe du pied.', 'Your front knee stays behind your toes.'],
      seq: (() => {
        const fa = camaI(0.3, 0.8), fd = camaI(-0.33, 0.77), ba = camaI(0.32, 0.5), bd = camaI(-0.32, 0.43);
        const b = { e: [-18, 40, -72], c: 92, anc: 'peus' };
        return [[dret({ ...b, hE: [fa.h, 4, 4], gE: fa.g, hD: [fd.h, 4, 0], gD: fd.g, pla: { E: 0, D: 30 } }), 1.1, 0.2],
          [dret({ ...b, hE: [ba.h, 4, 4], gE: ba.g, hD: [bd.h, 4, 0], gD: bd.g, pla: { E: 0, D: 42 } }), 1.4, 0.2]];
      })(),
      vista: { az: 80 },
    },
    {
      id: 'planxa', cat: 'forca', zona: 'core', material: 'cap', mode: 'temps', segons: 30, estoreta: true,
      nom: ['Planxa', 'Plancha', 'Gainage', 'Plank'],
      passos: ['Recolza els avantbraços i les puntes dels peus. Mantén el cos recte, del cap als talons, sense que el maluc caigui ni pugi.',
        'Apoya los antebrazos y las puntas de los pies. Mantén el cuerpo recto, de la cabeza a los talones, sin que la cadera caiga ni suba.',
        'Appuie-toi sur les avant-bras et la pointe des pieds. Garde le corps droit de la tête aux talons, sans que le bassin descende ni monte.',
        'Rest on your forearms and toes. Keep your body in a straight line from head to heels, hips neither sagging nor piking.'],
      consell: ['Respira tranquil·lament i tensa l\'abdomen.', 'Respira con calma y aprieta el abdomen.', 'Respire calmement et gaine les abdos.', 'Breathe calmly and brace your stomach.'],
      seq: (() => {
        const b = { arrel: [80, 0, 0], pla: false, e: [86, 12, -15], c: 92, h: [0, 4, 0], g: 0, t: -8, toca: ['avantbr', 'puntes'], anc: 'colzes', cap: [-10, 0, 0] };
        return [[P(b), 1.6], [P({ ...b, lum: [-2, 0, 0], tor: [2, 0, 0] }), 1.6]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 75, el: 12 },
    },
    {
      id: 'gos-aus', cat: 'forca', zona: 'core', material: 'cap', mode: 'reps', reps: 8, costats: true, estoreta: true,
      nom: ['Gos d\'aus', 'Perro de caza', 'Chien d\'arrêt', 'Bird dog'],
      passos: ['A quatre grapes, estira alhora un braç endavant i la cama contrària enrere. Aguanta dos segons i torna.',
        'A cuatro patas, estira a la vez un brazo hacia delante y la pierna contraria hacia atrás. Aguanta dos segundos y vuelve.',
        'À quatre pattes, tends en même temps un bras devant et la jambe opposée derrière. Tiens deux secondes et reviens.',
        'On all fours, reach one arm forward and the opposite leg back at the same time. Hold for two seconds and return.'],
      consell: ['L\'esquena no gira: com si portessis un got d\'aigua a sobre.', 'La espalda no gira: como si llevaras un vaso de agua encima.', 'Le dos ne tourne pas : comme si tu portais un verre d\'eau dessus.', 'Keep your back level, as if balancing a glass of water on it.'],
      seq: [[quadrupedia(), 1.0, 0.2], [quadrupedia({ eD: [170, 6, 0], hE: [-4, 4, 0], gE: 4, toca: ['mansE', 'genollsD'] }), 1.2, 1.6]],
      estoreta: { gir: 0 },
      vista: { az: 70, el: 14 },
    },

    // ======================== RECUPERACIÓ ========================
    {
      id: 'gat-vaca', cat: 'recuperacio', zona: 'esquena', material: 'cap', mode: 'reps', reps: 8, estoreta: true,
      nom: ['Gat i vaca', 'Gato y vaca', 'Chat et vache', 'Cat-cow'],
      passos: ['A quatre grapes. Arrodoneix l\'esquena cap amunt mirant-te el melic i després deixa-la caure mirant endavant. Segueix la respiració.',
        'A cuatro patas. Redondea la espalda hacia arriba mirándote el ombligo y después déjala caer mirando al frente. Sigue la respiración.',
        'À quatre pattes. Arrondis le dos vers le haut en regardant ton nombril, puis creuse-le en regardant devant. Suis ta respiration.',
        'On all fours. Round your back up, looking at your belly button, then let it sink as you look ahead. Move with your breath.'],
      consell: ['Treu l\'aire quan arrodoneixes, agafa\'l quan baixes.', 'Suelta el aire al redondear, cógelo al bajar.', 'Expire en arrondissant, inspire en creusant.', 'Breathe out as you round, breathe in as you sink.'],
      seq: [[quadrupedia({ lum: [18, 0, 0], tor: [16, 0, 0], cap: [16, 0, 0] }), 2.0, 0.4], [quadrupedia({ lum: [-16, 0, 0], tor: [-10, 0, 0], cap: [-30, 0, 0] }), 2.0, 0.4]],
      estoreta: { gir: 0 },
      vista: { az: 78, el: 12 },
    },
    {
      id: 'postura-nen', cat: 'recuperacio', zona: 'esquena', material: 'cap', mode: 'temps', segons: 40, estoreta: true,
      nom: ['Postura del nen', 'Postura del niño', 'Posture de l\'enfant', 'Child\'s pose'],
      passos: ['De genolls, seu sobre els talons i inclina\'t endavant fins a recolzar el front. Braços estirats endavant. Respira a poc a poc.',
        'De rodillas, siéntate sobre los talones e inclínate hacia delante hasta apoyar la frente. Brazos estirados al frente. Respira despacio.',
        'À genoux, assieds-toi sur les talons et penche-toi vers l\'avant jusqu\'à poser le front. Bras tendus devant. Respire lentement.',
        'Kneel, sit back on your heels and fold forward until your forehead rests down. Arms stretched forward. Breathe slowly.'],
      consell: ['Si et molesten els genolls, posa-hi un coixí.', 'Si te molestan las rodillas, ponte un cojín.', 'Si tes genoux gênent, mets un coussin.', 'If your knees complain, put a cushion under them.'],
      seq: (() => {
        const b = { pla: false, arrel: [100, 0, 0], h: [160, 10, 0], g: 150, t: -88, e: [186, 14, 0], c: 8, toca: ['cap', 'genolls'], anc: 'genolls' };
        return [[P({ ...b, lum: [4, 0, 0], tor: [2, 0, 0], cap: [-10, 0, 0] }), 2.2], [P({ ...b, lum: [6, 0, 0], tor: [4, 0, 0], cap: [-10, 0, 0], e: [184, 14, 0] }), 2.2]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 72, el: 12 },
    },
    {
      id: 'torsio-estirat', cat: 'recuperacio', zona: 'esquena', material: 'cap', mode: 'temps', segons: 30, costats: true, estoreta: true,
      nom: ['Torsió estirat', 'Torsión tumbado', 'Torsion allongée', 'Lying spinal twist'],
      passos: ['Panxa amunt amb els braços en creu i els genolls doblegats. Deixa caure els genolls cap a un costat i gira el cap cap a l\'altre.',
        'Boca arriba con los brazos en cruz y las rodillas flexionadas. Deja caer las rodillas hacia un lado y gira la cabeza hacia el otro.',
        'Sur le dos, bras en croix, genoux pliés. Laisse tomber les genoux d\'un côté et tourne la tête de l\'autre.',
        'On your back, arms out wide, knees bent. Let your knees drop to one side and turn your head the other way.'],
      consell: ['Les dues espatlles es queden a terra.', 'Los dos hombros se quedan en el suelo.', 'Les deux épaules restent au sol.', 'Keep both shoulders on the floor.'],
      seq: (() => {
        const b = { arrel: [-90, 0, 0], pla: false, e: [0, 88, 0], c: 6, g: 100, t: 10, anc: 'esquena', toca: null };
        const mig = P({ ...b, h: [80, 4, 0] });
        const gir = P({ ...b, lum: [0, 0, -30], hE: [78, 42, 30], hD: [86, -26, -20], cap: [0, 0, 35] });
        return [[mig, 1.4, 0.4], [gir, 2.2, 3]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 40, el: 38, dist: 4.2 },
    },
    {
      id: 'estirament-quadriceps', cat: 'recuperacio', zona: 'cames', material: 'cap', mode: 'temps', segons: 30, costats: true,
      nom: ['Estirament de quàdriceps', 'Estiramiento de cuádriceps', 'Étirement des quadriceps', 'Quad stretch'],
      passos: ['Dret, agafa\'t el peu per darrere i porta el taló cap al cul. Genolls junts i maluc una mica endavant.',
        'De pie, agárrate el pie por detrás y lleva el talón hacia el glúteo. Rodillas juntas y cadera un poco adelante.',
        'Debout, attrape ton pied derrière toi et ramène le talon vers les fesses. Genoux serrés, bassin légèrement en avant.',
        'Standing, hold your foot behind you and bring your heel towards your bottom. Knees together, hips slightly forward.'],
      consell: ['Recolza\'t en una paret si et costa mantenir l\'equilibri.', 'Apóyate en una pared si te cuesta mantener el equilibrio.', 'Appuie-toi à un mur si tu perds l\'équilibre.', 'Hold a wall if balancing is tricky.'],
      seq: (() => {
        const b = { hE: [-12, 0, 0], gE: 150, tE: -50, pla: { D: 0, E: null }, hD: [0, 3, 0], gD: 4, eE: [-38, 6, 0], cE: 18, eD: [8, 40, 0], cD: 12, anc: 'peusD' };
        return [[dret(b), 1.0], [dret({ ...b, hE: [-14, 0, 0], tor: [-2, 0, 0] }), 2.5]];
      })(),
      vista: { az: 95 },
    },
    {
      id: 'estirament-isquios', cat: 'recuperacio', zona: 'cames', material: 'cap', mode: 'temps', segons: 30, costats: true,
      nom: ['Estirament d\'isquiotibials', 'Estiramiento de isquiotibiales', 'Étirement des ischio-jambiers', 'Hamstring stretch'],
      passos: ['Posa un taló endavant amb la cama estirada i la punta amunt. Doblega l\'altre genoll i inclina el tronc endavant amb l\'esquena recta.',
        'Pon un talón delante con la pierna estirada y la punta hacia arriba. Flexiona la otra rodilla e inclina el tronco hacia delante con la espalda recta.',
        'Pose un talon devant, jambe tendue, pointe vers le haut. Plie l\'autre genou et penche le buste vers l\'avant, dos droit.',
        'Put one heel forward with the leg straight and toes up. Bend the other knee and lean forward with a straight back.'],
      consell: ['Has de notar estirar la part de darrere de la cuixa, no dolor.', 'Debes notar estirar la parte de atrás del muslo, no dolor.', 'Tu dois sentir l\'arrière de la cuisse s\'étirer, sans douleur.', 'You should feel a stretch behind the thigh, not pain.'],
      seq: (() => {
        const mk = (incl) => {
          const d = camaI(0.45, 0.725, incl), r = camaI(-0.06, 0.66, incl);
          return dret({ arrel: [incl, 0, 0], hE: [d.h, 2, 0], gE: d.g, tE: 25, hD: [r.h, 4, 4], gD: r.g, pla: { D: 0, E: null },
            e: [incl + 12, 12, 0], c: 35, cap: [-10, 0, 0], anc: 'peusD' });
        };
        return [[mk(28), 1.6], [mk(40), 2.4]];
      })(),
      vista: { az: 90 },
    },
    {
      id: 'estirament-bessons', cat: 'recuperacio', zona: 'cames', material: 'cap', mode: 'temps', segons: 30, costats: true,
      nom: ['Estirament de bessons', 'Estiramiento de gemelos', 'Étirement des mollets', 'Calf stretch'],
      passos: ['Mans a la paret, una cama endavant doblegada i l\'altra enrere estirada amb el taló a terra. Inclina\'t cap a la paret.',
        'Manos en la pared, una pierna adelante flexionada y la otra atrás estirada con el talón en el suelo. Inclínate hacia la pared.',
        'Mains au mur, une jambe devant fléchie, l\'autre derrière tendue, talon au sol. Penche-toi vers le mur.',
        'Hands on the wall, one leg forward and bent, the other straight behind with the heel down. Lean towards the wall.'],
      consell: ['El taló de darrere no s\'aixeca.', 'El talón de atrás no se levanta.', 'Le talon arrière ne décolle pas.', 'Keep your back heel down.'],
      seq: (() => {
        const mk = (incl, fon) => {
          const f = camaI(0.3, 0.74 - fon, incl), d = camaI(-0.5, 0.7 - fon, incl);
          return dret({ arrel: [incl, 0, 0], hE: [f.h, 4, 4], gE: f.g, hD: [d.h, 4, 4], gD: d.g, e: [incl + 72, 14, 0], c: 25, anc: 'peus' });
        };
        return [[mk(14, 0), 1.6], [mk(18, 0.04), 2.4]];
      })(),
      porta: { z: 1.02, gir: 180 },
      vista: { az: 92, dist: 5 },
    },
    {
      id: 'estirament-pit', cat: 'recuperacio', zona: 'pit', material: 'cap', mode: 'temps', segons: 30,
      nom: ['Obertura de pit', 'Apertura de pecho', 'Ouverture de la poitrine', 'Chest opener'],
      passos: ['Entrellaça les mans darrere l\'esquena, estira els braços i obre el pit mirant una mica amunt.',
        'Entrelaza las manos detrás de la espalda, estira los brazos y abre el pecho mirando un poco hacia arriba.',
        'Croise les doigts derrière le dos, tends les bras et ouvre la poitrine en regardant un peu vers le haut.',
        'Clasp your hands behind your back, straighten your arms and open your chest, looking slightly up.'],
      consell: ['Espatlles enrere i avall.', 'Hombros atrás y abajo.', 'Épaules en arrière et vers le bas.', 'Shoulders back and down.'],
      seq: [[dret({ e: [-26, 12, -20], c: 15 }), 1.4], [dret({ e: [-42, 8, -20], c: 8, tor: [-10, 0, 0], cap: [-14, 0, 0] }), 2.0, 2.5]],
      vista: { az: 140, el: 12 },
    },
    {
      id: 'estirament-coll', cat: 'recuperacio', zona: 'espatlles', material: 'cap', mode: 'temps', segons: 25, costats: true,
      nom: ['Estirament de coll', 'Estiramiento de cuello', 'Étirement du cou', 'Neck stretch'],
      passos: ['Inclina el cap cap a una espatlla, sense pujar-la, i deixa caure l\'altra mà avall. Respira tranquil·lament.',
        'Inclina la cabeza hacia un hombro, sin subirlo, y deja caer la otra mano hacia abajo. Respira tranquilamente.',
        'Penche la tête vers une épaule, sans la monter, et laisse descendre l\'autre main. Respire calmement.',
        'Tilt your head towards one shoulder without lifting it, and let the other hand reach down. Breathe calmly.'],
      consell: ['Suau: mai estiris el cap amb força.', 'Suave: nunca tires de la cabeza con fuerza.', 'En douceur : ne tire jamais fort sur la tête.', 'Gently: never pull your head hard.'],
      seq: [[dret({ cap: [0, 0, 0] }), 1.2], [dret({ cap: [4, 36, 0], eD: [4, 14, 0], cD: 4 }), 2.2, 3]],
      vista: { az: 14, y: 1.25, dist: 3 },
    },
    {
      id: 'rotacio-externa', cat: 'recuperacio', zona: 'espatlles', material: 'cinta', ancora: true, mode: 'reps', reps: 12, costats: true,
      nom: ['Rotació externa d\'espatlla', 'Rotación externa de hombro', 'Rotation externe d\'épaule', 'Shoulder external rotation'],
      passos: ['Cinta lligada a la porta, a l\'altura del colze, a l\'altre costat. Colze enganxat al cos i doblegat a 90°: obre l\'avantbraç cap enfora i torna a poc a poc.',
        'Banda atada a la puerta, a la altura del codo, al otro lado. Codo pegado al cuerpo y flexionado a 90°: abre el antebrazo hacia fuera y vuelve despacio.',
        'Élastique attaché à la porte, à hauteur du coude, du côté opposé. Coude collé au corps et plié à 90° : ouvre l\'avant-bras vers l\'extérieur et reviens lentement.',
        'Band anchored to the door at elbow height, on the other side. Elbow tucked in and bent to 90°: rotate your forearm outward and return slowly.'],
      consell: ['Un tovalló enrotllat sota el braç ajuda a no separar el colze.', 'Una toalla enrollada bajo el brazo ayuda a no separar el codo.', 'Une serviette roulée sous le bras aide à garder le coude collé.', 'A rolled towel under your arm helps keep the elbow in.'],
      seq: [[dret({ eE: [4, 10, -28], cE: 90, h: [0, 6, 0] }), 1.2, 0.2], [dret({ eE: [4, 10, 62], cE: 90, h: [0, 6, 0] }), 1.0, 0.3]],
      cinta: { punts: ['maE', 'porta'], folgat: 0.92 },
      porta: { x: -1.25, z: 0.32, gir: 90, alt: 0.98 },
      vista: { az: 18, el: 26, dist: 5 },
    },    // ---- Més força amb cinta (16/12/2026) ----
    {
      id: 'rem-vertical', cat: 'forca', zona: 'espatlles', material: 'cinta', mode: 'reps', reps: 12,
      nom: ['Rem vertical amb cinta', 'Remo al mentón con banda', 'Tirage menton avec élastique', 'Band upright row'],
      passos: ['Trepitja la cinta amb els dos peus i agafa-la amb les mans juntes davant les cuixes. Puja les mans fins al pit portant els colzes amunt i cap als costats, i baixa a poc a poc.',
        'Pisa la banda con los dos pies y cógela con las manos juntas delante de los muslos. Sube las manos hasta el pecho llevando los codos hacia arriba y a los lados, y baja despacio.',
        'Pose les deux pieds sur l\'élastique et tiens-le mains rapprochées devant les cuisses. Monte les mains jusqu\'à la poitrine en levant les coudes vers le haut et sur les côtés, puis redescends lentement.',
        'Stand on the band with both feet and hold it with your hands close together in front of your thighs. Pull your hands up to your chest, leading with your elbows up and out, then lower slowly.'],
      consell: ['Els colzes sempre més amunt que les mans, però no més amunt de les espatlles.', 'Los codos siempre más arriba que las manos, pero no por encima de los hombros.', 'Les coudes toujours plus hauts que les mains, mais pas au-dessus des épaules.', 'Elbows stay higher than your hands, but no higher than your shoulders.'],
      seq: [[dret({ e: [10, -10, -45], c: 10, h: [0, 6, 0] }), 1.2, 0.2], [dret({ e: [50, 40, -75], c: 130, h: [0, 6, 0] }), 1.0, 0.3]],
      cinta: { punts: ['maE', 'peuE', 'peuD', 'maD'], sota: true, folgat: 0.98 },
      vista: { az: 30 },
    },
    {
      id: 'rem-inclinat', cat: 'forca', zona: 'esquena', material: 'cinta', mode: 'reps', reps: 12, nivell: 2,
      nom: ['Rem inclinat amb cinta', 'Remo inclinado con banda', 'Rowing penché avec élastique', 'Band bent-over row'],
      passos: ['Trepitja la cinta, doblega una mica els genolls i inclina el tronc endavant amb l\'esquena recta. Estira les mans cap a la panxa portant els colzes enrere, i torna a baixar.',
        'Pisa la banda, dobla un poco las rodillas e inclina el tronco hacia delante con la espalda recta. Tira de las manos hacia el abdomen llevando los codos atrás, y vuelve a bajar.',
        'Pose les pieds sur l\'élastique, fléchis un peu les genoux et penche le buste en avant, dos droit. Tire les mains vers le ventre en ramenant les coudes en arrière, puis redescends.',
        'Stand on the band, bend your knees slightly and hinge forward with a straight back. Pull your hands towards your belly, driving your elbows back, then lower again.'],
      consell: ['Junta les espatlles al final de cada estirada.', 'Junta las escápulas al final de cada tirón.', 'Serre les omoplates à la fin de chaque tirage.', 'Squeeze your shoulder blades together at the top.'],
      seq: (() => {
        const b = { arrel: [48, 0, 0], h: [50, 6, 0], g: 22, cap: [-16, 0, 0] };
        return [[dret({ ...b, e: [50, 10, 0], c: 6 }), 1.2, 0.2], [dret({ ...b, e: [-6, 18, 0], c: 100 }), 1.0, 0.4]];
      })(),
      cinta: { punts: ['maE', 'peuE', 'peuD', 'maD'], sota: true, folgat: 0.98 },
      vista: { az: 80 },
    },
    {
      id: 'triceps-enrere', cat: 'forca', zona: 'braços', material: 'cinta', mode: 'reps', reps: 12,
      nom: ['Patada de tríceps amb cinta', 'Patada de tríceps con banda', 'Kickback triceps avec élastique', 'Band triceps kickback'],
      passos: ['Trepitja la cinta i inclina el tronc endavant. Amb els colzes enganxats al cos i doblegats, estira els braços cap enrere i torna a doblegar-los a poc a poc.',
        'Pisa la banda e inclina el tronco hacia delante. Con los codos pegados al cuerpo y doblados, estira los brazos hacia atrás y vuelve a doblarlos despacio.',
        'Pose les pieds sur l\'élastique et penche le buste en avant. Coudes collés au corps et pliés, tends les bras vers l\'arrière puis replie-les lentement.',
        'Stand on the band and hinge forward. With your elbows tucked in and bent, straighten your arms back, then bend them again slowly.'],
      consell: ['Només es mou l\'avantbraç: el colze no baixa.', 'Solo se mueve el antebrazo: el codo no baja.', 'Seul l\'avant-bras bouge : le coude ne descend pas.', 'Only your forearm moves; keep your elbow up.'],
      seq: (() => {
        const b = { arrel: [45, 0, 0], h: [47, 6, 0], g: 20, cap: [-16, 0, 0] };
        return [[dret({ ...b, e: [-62, 12, 0], c: 100 }), 1.1, 0.2], [dret({ ...b, e: [-68, 12, 0], c: 4 }), 0.9, 0.4]];
      })(),
      cinta: { punts: ['maE', 'peuE', 'peuD', 'maD'], sota: true, folgat: 0.98 },
      vista: { az: 85 },
    },
    {
      id: 'face-pull', cat: 'forca', zona: 'espatlles', material: 'cinta', ancora: true, mode: 'reps', reps: 12,
      nom: ['Estirada a la cara amb cinta', 'Face pull con banda', 'Face pull avec élastique', 'Band face pull'],
      passos: ['Lliga la cinta al capdamunt d\'una porta tancada. Agafa-la amb els braços estirats i estira cap a la cara, obrint els colzes amunt i cap als costats.',
        'Ata la banda en lo alto de una puerta cerrada. Cógela con los brazos estirados y tira hacia la cara, abriendo los codos hacia arriba y a los lados.',
        'Attache l\'élastique en haut d\'une porte fermée. Saisis-le bras tendus et tire vers ton visage en ouvrant les coudes vers le haut et sur les côtés.',
        'Anchor the band high on a closed door. Hold it with straight arms and pull towards your face, opening your elbows up and out.'],
      consell: ['Molt bo per a l\'esquena i les espatlles carregades.', 'Muy bueno para la espalda y los hombros cargados.', 'Excellent pour le haut du dos et les épaules raides.', 'Great for a stiff upper back and shoulders.'],
      seq: (() => {
        const b = { h: [12, 6, 4], g: 16, arrel: [4, 0, 0], anc: 'peus' };
        return [[dret({ ...b, e: [108, 10, 0], c: 4 }), 1.2, 0.2], [dret({ ...b, e: [120, 70, -75], c: 140, tor: [-4, 0, 0] }), 1.0, 0.4]];
      })(),
      cinta: { punts: ['maE', 'porta', 'maD'], folgat: 0.98 },
      porta: { z: 1.35, gir: 180, alt: 1.85 },
      vista: { az: 65, dist: 5 },
    },
    {
      id: 'pallof', cat: 'forca', zona: 'core', material: 'cinta', ancora: true, mode: 'reps', reps: 10, costats: true,
      nom: ['Press Pallof', 'Press Pallof', 'Presse Pallof', 'Pallof press'],
      passos: ['De costat a la porta, amb la cinta lligada a l\'altura del pit. Agafa-la amb les dues mans al pit i empeny endavant fins a estirar els braços, sense deixar que la cinta et giri.',
        'De lado a la puerta, con la banda atada a la altura del pecho. Cógela con las dos manos en el pecho y empuja hacia delante hasta estirar los brazos, sin dejar que la banda te gire.',
        'De profil par rapport à la porte, élastique attaché à hauteur de poitrine. Tiens-le à deux mains contre la poitrine et pousse devant toi jusqu\'à tendre les bras, sans laisser l\'élastique te faire tourner.',
        'Stand side-on to the door with the band at chest height. Hold it with both hands at your chest and press straight out until your arms are straight, without letting the band twist you.'],
      consell: ['Panxa ferma: el tronc no gira gens.', 'Abdomen firme: el tronco no gira nada.', 'Ventre gainé : le buste ne tourne pas.', 'Brace your core: your torso doesn\'t rotate at all.'],
      seq: (() => {
        const b = { h: [4, 9, 6], g: 12, arrel: [2, 0, 0], anc: 'peus' };
        return [[dret({ ...b, eE: [-10, -20, -30], cE: 110, eD: [-10, -20, -30], cD: 110 }), 1.0, 0.2],
          [dret({ ...b, eE: [70, -20, 15], cE: 10, eD: [70, -20, 15], cD: 10 }), 1.0, 1.0]];
      })(),
      cinta: { punts: ['maD', 'porta'], folgat: 0.92 },
      porta: { x: -1.3, z: 0.3, gir: 90, alt: 1.2 },
      vista: { az: 30, el: 18, dist: 5 },
    },
    {
      id: 'llenyataire', cat: 'forca', zona: 'core', material: 'cinta', ancora: true, mode: 'reps', reps: 10, costats: true, nivell: 2,
      nom: ['Llenyataire amb cinta', 'Leñador con banda', 'Bûcheron avec élastique', 'Band woodchop'],
      passos: ['Cinta lligada al capdamunt de la porta, a un costat. Amb les dues mans, estira-la en diagonal de dalt a baix fins al maluc contrari, girant el tronc. Torna a poc a poc.',
        'Banda atada en lo alto de la puerta, a un lado. Con las dos manos, tira en diagonal de arriba abajo hasta la cadera contraria, girando el tronco. Vuelve despacio.',
        'Élastique attaché en haut de la porte, sur le côté. À deux mains, tire en diagonale du haut vers la hanche opposée en tournant le buste. Reviens lentement.',
        'Anchor the band high on the door, to one side. With both hands, pull it diagonally down across your body to the opposite hip, rotating your torso. Return slowly.'],
      consell: ['Gira també el peu de darrere: el moviment surt dels malucs.', 'Gira también el pie de atrás: el movimiento sale de las caderas.', 'Pivote aussi le pied arrière : le mouvement part des hanches.', 'Pivot your back foot too: the move comes from your hips.'],
      seq: (() => {
        const b = { g: 18, anc: 'peus' };
        return [[dret({ ...b, hE: [4, 12, 0], hD: [4, 12, 0], lum: [0, -6, -18], tor: [0, -6, -22], eE: [130, -10, 30], cE: 10, eD: [130, -30, 30], cD: 10 }), 1.1, 0.2],
          [dret({ ...b, hE: [6, 12, 0], hD: [6, 12, 0], g: 28, lum: [8, 6, 18], tor: [6, 6, 24], eE: [50, -10, -15], cE: 10, eD: [50, -20, -45], cD: 10 }), 0.9, 0.3]];
      })(),
      cinta: { punts: ['maD', 'porta'], folgat: 0.95 },
      porta: { x: -1.3, z: 0.3, gir: 90, alt: 1.9 },
      vista: { az: 20, el: 14, dist: 5 },
    },
    {
      id: 'zancada-cinta', cat: 'forca', zona: 'cames', material: 'cinta', mode: 'reps', reps: 10, costats: true, nivell: 2,
      nom: ['Zancada amb cinta', 'Zancada con banda', 'Fente avec élastique', 'Band split squat'],
      passos: ['Trepitja la cinta amb el peu de davant i porta les mans a les espatlles. Baixa fins que el genoll de darrere gairebé toqui a terra i puja empenyent amb la cama de davant.',
        'Pisa la banda con el pie de delante y lleva las manos a los hombros. Baja hasta que la rodilla de atrás casi toque el suelo y sube empujando con la pierna de delante.',
        'Pose le pied avant sur l\'élastique et amène les mains aux épaules. Descends jusqu\'à ce que le genou arrière frôle le sol et remonte en poussant sur la jambe avant.',
        'Stand on the band with your front foot and bring your hands to your shoulders. Lower until your back knee nearly touches the floor, then drive up through your front leg.'],
      consell: ['El tronc recte i el pes a la cama de davant.', 'El tronco recto y el peso en la pierna de delante.', 'Buste droit, le poids sur la jambe avant.', 'Keep your torso upright and your weight on the front leg.'],
      seq: (() => {
        const fa = camaI(0.3, 0.8), fd = camaI(-0.33, 0.77), ba = camaI(0.32, 0.5), bd = camaI(-0.32, 0.43);
        const b = { ...espatllesCinta, anc: 'peus' };
        return [[dret({ ...b, hE: [fa.h, 4, 4], gE: fa.g, hD: [fd.h, 4, 0], gD: fd.g, pla: { E: 0, D: 30 } }), 1.1, 0.2],
          [dret({ ...b, hE: [ba.h, 4, 4], gE: ba.g, hD: [bd.h, 4, 0], gD: bd.g, pla: { E: 0, D: 42 } }), 1.4, 0.2]];
      })(),
      cinta: { punts: ['maE', 'peuE', 'maD'], sota: true, folgat: 0.98 },
      vista: { az: 80 },
    },
    {
      id: 'pont-cinta', cat: 'forca', zona: 'cames', material: 'cinta', mode: 'reps', reps: 15, estoreta: true,
      nom: ['Pont de glutis amb cinta', 'Puente de glúteos con banda', 'Pont fessier avec élastique', 'Banded glute bridge'],
      passos: ['Estirat d\'esquena amb la cinta en rodó per sobre dels genolls. Puja els malucs empenyent els genolls cap enfora contra la cinta, aguanta un segon i baixa.',
        'Tumbado boca arriba con la banda en círculo por encima de las rodillas. Sube las caderas empujando las rodillas hacia fuera contra la banda, aguanta un segundo y baja.',
        'Allongé sur le dos, élastique en boucle au-dessus des genoux. Monte le bassin en poussant les genoux vers l\'extérieur contre l\'élastique, tiens une seconde et redescends.',
        'Lie on your back with a loop band above your knees. Lift your hips while pushing your knees out against the band, hold for a second and lower.'],
      consell: ['Els genolls no s\'ajunten en cap moment.', 'Las rodillas no se juntan en ningún momento.', 'Les genoux ne se rapprochent jamais.', 'Never let your knees cave in.'],
      seq: (() => {
        const b = { pla: true, e: [-4, 14, 0], c: 4, g: 95, toca: ['esquena', 'peus'], anc: 'peus' };
        return [[P({ ...b, arrel: [-90, 0, 0], h: [62, 13, 0] }), 1.2, 0.2], [P({ ...b, arrel: [-70, 0, 0], h: [6, 15, 0] }), 1.0, 0.8]];
      })(),
      cinta: { punts: ['cuixaFE', 'cuixaFD', 'cuixaRD', 'cuixaRE'], tancada: true, folgat: 1.0 },
      estoreta: { gir: 0 },
      vista: { az: 70, el: 18 },
    },
    {
      id: 'patada-glutis', cat: 'forca', zona: 'cames', material: 'cinta', mode: 'reps', reps: 12, costats: true,
      nom: ['Patada enrere amb cinta', 'Patada atrás con banda', 'Kick arrière avec élastique', 'Banded kickback'],
      passos: ['Dret amb la cinta en rodó als turmells i les mans als malucs (o recolzades a la paret). Porta una cama estirada enrere contra la cinta i torna sense recolzar-la.',
        'De pie con la banda en círculo en los tobillos y las manos en las caderas (o apoyadas en la pared). Lleva una pierna estirada hacia atrás contra la banda y vuelve sin apoyarla.',
        'Debout, élastique en boucle aux chevilles, mains sur les hanches (ou contre un mur). Tends une jambe vers l\'arrière contre l\'élastique et reviens sans la poser.',
        'Stand with a loop band around your ankles and hands on your hips (or against a wall). Push one straight leg back against the band and return without putting it down.'],
      consell: ['No arquegis l\'esquena: el que treballa és el glutis.', 'No arquees la espalda: lo que trabaja es el glúteo.', 'Ne cambre pas le dos : c\'est le fessier qui travaille.', 'Don\'t arch your back; let your glutes do the work.'],
      seq: (() => {
        const b = { arrel: [8, 0, 0], e: [-18, 40, -72], c: 92, hE: [8, 5, 4], gE: 12, anc: 'peusE' };
        return [[dret({ ...b, hD: [6, 5, 4], gD: 10, tD: -20 }), 1.0, 0.1], [dret({ ...b, hD: [-30, 5, 4], gD: 6, tD: -30 }), 0.8, 0.4]];
      })(),
      cinta: { punts: ['turmFE', 'turmFD', 'turmRD', 'turmRE'], tancada: true, folgat: 1.0 },
      vista: { az: 80 },
    },
    {
      id: 'abduccio-cinta', cat: 'forca', zona: 'cames', material: 'cinta', mode: 'reps', reps: 12, costats: true,
      nom: ['Obertura de cama amb cinta', 'Apertura de pierna con banda', 'Abduction debout avec élastique', 'Banded standing abduction'],
      passos: ['Dret amb la cinta en rodó als turmells i les mans als malucs. Separa una cama estirada cap al costat contra la cinta i torna a poc a poc.',
        'De pie con la banda en círculo en los tobillos y las manos en las caderas. Separa una pierna estirada hacia el lado contra la banda y vuelve despacio.',
        'Debout, élastique en boucle aux chevilles, mains sur les hanches. Écarte une jambe tendue sur le côté contre l\'élastique et reviens lentement.',
        'Stand with a loop band around your ankles and hands on your hips. Lift one straight leg out to the side against the band and return slowly.'],
      consell: ['El tronc no s\'inclina cap a l\'altre costat.', 'El tronco no se inclina hacia el otro lado.', 'Le buste ne penche pas de l\'autre côté.', 'Don\'t lean your torso the other way.'],
      seq: (() => {
        const b = { e: [-18, 40, -72], c: 92, hE: [2, 4, 0], gE: 6, anc: 'peusE' };
        return [[dret({ ...b, hD: [2, 5, 0], gD: 4, tD: -15 }), 1.0, 0.1], [dret({ ...b, hD: [2, 32, 0], gD: 2, tD: -15, lum: [0, 4, 0] }), 0.8, 0.4]];
      })(),
      cinta: { punts: ['turmFE', 'turmFD', 'turmRD', 'turmRE'], tancada: true, folgat: 1.0 },
      vista: { az: 10 },
    },
    {
      id: 'almeja-cinta', cat: 'forca', zona: 'cames', material: 'cinta', mode: 'reps', reps: 12, costats: true, estoreta: true,
      nom: ['Almeja amb cinta', 'Almeja con banda', 'Clamshell avec élastique', 'Banded clamshell'],
      passos: ['Com l\'almeja, però amb la cinta en rodó per sobre dels genolls. Sense separar els peus, obre el genoll de dalt contra la cinta i tanca a poc a poc.',
        'Como la almeja, pero con la banda en círculo por encima de las rodillas. Sin separar los pies, abre la rodilla de arriba contra la banda y cierra despacio.',
        'Comme le clamshell, mais avec un élastique en boucle au-dessus des genoux. Sans décoller les pieds, ouvre le genou du dessus contre l\'élastique et referme lentement.',
        'Like the clamshell, but with a loop band above your knees. Keeping your feet together, open your top knee against the band and close it slowly.'],
      consell: ['Si costa massa, fes-la primer sense cinta.', 'Si cuesta demasiado, hazla primero sin banda.', 'Si c\'est trop dur, commence sans élastique.', 'If it\'s too hard, start without the band.'],
      seq: (() => {
        const b = { arrel: [0, 0, -90], pla: false, t: 0, eE: [172, 6, 0], cE: 20, cap: [0, -18, 0], eD: [30, 8, 0], cD: 20, hE: [48, 0, 0], gE: 95, anc: 'cul' };
        return [[P({ ...b, hD: [48, 0, 0], gD: 95 }), 1.0, 0.2], [P({ ...b, hD: [44, 28, 30], gD: 95 }), 1.0, 0.6]];
      })(),
      cinta: { punts: ['cuixaFE', 'cuixaFD', 'cuixaRD', 'cuixaRE'], tancada: true, folgat: 1.0 },
      estoreta: { gir: 90 },
      vista: { az: 0, el: 30 },
    },
    // ---- Estoreta (16/12/2026): abdominals, core i glutis a terra ----
    {
      id: 'abdominals', cat: 'forca', zona: 'core', material: 'cap', mode: 'reps', reps: 12, estoreta: true,
      nom: ['Abdominals', 'Abdominales', 'Crunchs', 'Crunches'],
      passos: ['Estirat d\'esquena amb els genolls doblegats i les mans creuades al pit. Aixeca el cap i les espatlles de terra traient l\'aire, i torna a baixar a poc a poc.',
        'Tumbado boca arriba con las rodillas dobladas y las manos cruzadas en el pecho. Levanta la cabeza y los hombros del suelo soltando el aire, y vuelve a bajar despacio.',
        'Allongé sur le dos, genoux pliés, mains croisées sur la poitrine. Décolle la tête et les épaules en expirant, puis redescends lentement.',
        'Lie on your back, knees bent, hands crossed on your chest. Lift your head and shoulders off the floor as you breathe out, then lower slowly.'],
      consell: ['La zona lumbar no es mou de terra.', 'La zona lumbar no se despega del suelo.', 'Le bas du dos reste au sol.', 'Keep your lower back on the floor.'],
      seq: (() => {
        const b = { pla: true, g: 95, h: [62, 7, 0], e: [30, -30, -60], c: 105, anc: 'peus' };
        return [[P({ ...b, arrel: [-90, 0, 0], toca: ['esquena', 'peus'] }), 1.1, 0.2],
          [P({ ...b, arrel: [-90, 0, 0], lum: [14, 0, 0], tor: [26, 0, 0], cap: [16, 0, 0], toca: ['cul', 'peus'] }), 0.9, 0.4]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 80, el: 14 },
    },
    {
      id: 'bicicleta', cat: 'forca', zona: 'core', material: 'cap', mode: 'reps', reps: 16, repsVolta: 2, nivell: 2, estoreta: true,
      nom: ['Bicicleta', 'Bicicleta', 'Bicyclette', 'Bicycle crunch'],
      passos: ['Estirat d\'esquena amb les mans al costat del cap. Porta un genoll cap al pit i gira el tronc per acostar-hi el colze contrari, mentre estires l\'altra cama. Canvia de costat.',
        'Tumbado boca arriba con las manos junto a la cabeza. Lleva una rodilla al pecho y gira el tronco para acercar el codo contrario, mientras estiras la otra pierna. Cambia de lado.',
        'Allongé sur le dos, mains près de la tête. Ramène un genou vers la poitrine et tourne le buste pour en approcher le coude opposé, en tendant l\'autre jambe. Change de côté.',
        'Lie on your back, hands by your head. Bring one knee to your chest and twist to bring the opposite elbow towards it while straightening the other leg. Switch sides.'],
      consell: ['No estiris el coll amb les mans: el que treballa és la panxa.', 'No tires del cuello con las manos: lo que trabaja es el abdomen.', 'Ne tire pas sur ta nuque : ce sont les abdos qui travaillent.', 'Don\'t pull on your neck: let your abs do the work.'],
      seq: (() => {
        const b = { arrel: [-90, 0, 0], pla: false, t: 10, e: [130, 40, -60], c: 120, lum: [12, 0, 0], cap: [14, 0, 0], anc: 'cul' };
        const a = P({ ...b, tor: [20, 0, 24], hE: [105, 5, 0], gE: 105, hD: [32, 4, 0], gD: 8 });
        return [[a, 0.7, 0.15], [g.POSA.mira(a), 0.7, 0.15]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 70, el: 22 },
    },
    {
      id: 'elevacio-cames', cat: 'forca', zona: 'core', material: 'cap', mode: 'reps', reps: 10, nivell: 2, estoreta: true,
      nom: ['Elevació de cames', 'Elevación de piernas', 'Relevés de jambes', 'Leg raises'],
      passos: ['Estirat d\'esquena amb els braços al costat del cos. Puja les cames estirades fins a la vertical i baixa-les a poc a poc, sense tocar a terra.',
        'Tumbado boca arriba con los brazos junto al cuerpo. Sube las piernas estiradas hasta la vertical y bájalas despacio, sin tocar el suelo.',
        'Allongé sur le dos, bras le long du corps. Monte les jambes tendues jusqu\'à la verticale puis redescends-les lentement, sans toucher le sol.',
        'Lie on your back, arms by your sides. Raise your straight legs to vertical, then lower them slowly without touching the floor.'],
      consell: ['Si et molesta l\'esquena, doblega una mica els genolls.', 'Si te molesta la espalda, dobla un poco las rodillas.', 'Si ton dos proteste, plie un peu les genoux.', 'If your back complains, bend your knees a little.'],
      seq: (() => {
        const b = { arrel: [-90, 0, 0], pla: false, t: 15, e: [6, 12, 0], c: 4, g: 4, anc: 'cul' };
        return [[P({ ...b, h: [10, 4, 0] }), 1.4, 0.2], [P({ ...b, h: [86, 4, 0] }), 1.1, 0.3]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 78, el: 14 },
    },
    {
      id: 'escarabat', cat: 'forca', zona: 'core', material: 'cap', mode: 'reps', reps: 10, repsVolta: 2, estoreta: true,
      nom: ['Escarabat mort', 'Bicho muerto', 'Dead bug', 'Dead bug'],
      passos: ['Estirat d\'esquena, braços amunt i genolls doblegats a 90 graus. Estira alhora un braç enrere i la cama contrària endavant, sense tocar a terra. Torna i canvia.',
        'Tumbado boca arriba, brazos arriba y rodillas dobladas a 90 grados. Estira a la vez un brazo hacia atrás y la pierna contraria hacia delante, sin tocar el suelo. Vuelve y cambia.',
        'Allongé sur le dos, bras tendus vers le plafond, genoux pliés à 90 degrés. Tends en même temps un bras vers l\'arrière et la jambe opposée vers l\'avant, sans toucher le sol. Reviens et change.',
        'Lie on your back, arms up and knees bent at 90 degrees. Reach one arm back and the opposite leg forward at the same time, without touching the floor. Return and switch.'],
      consell: ['L\'esquena sempre enganxada a terra.', 'La espalda siempre pegada al suelo.', 'Le dos reste collé au sol.', 'Keep your back pressed into the floor.'],
      seq: (() => {
        const b = { arrel: [-90, 0, 0], pla: false, t: 10, anc: 'esquena' };
        const mig = P({ ...b, e: [90, 12, 0], c: 4, h: [90, 6, 0], g: 90 });
        const a = P({ ...b, eD: [172, 12, 0], cD: 4, eE: [90, 12, 0], cE: 4, hE: [22, 6, 0], gE: 6, hD: [90, 6, 0], gD: 90 });
        return [[mig, 0.8, 0.1], [a, 1.1, 0.3], [mig, 0.9, 0.1], [g.POSA.mira(a), 1.1, 0.3]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 70, el: 20 },
    },
    {
      id: 'planxa-lateral', cat: 'forca', zona: 'core', material: 'cap', mode: 'temps', segons: 20, costats: true, nivell: 2, estoreta: true,
      nom: ['Planxa lateral', 'Plancha lateral', 'Planche latérale', 'Side plank'],
      passos: ['De costat, recolza l\'avantbraç sota l\'espatlla i els peus un sobre l\'altre. Aixeca els malucs fins que el cos quedi recte i aguanta.',
        'De lado, apoya el antebrazo bajo el hombro y los pies uno sobre el otro. Levanta las caderas hasta que el cuerpo quede recto y aguanta.',
        'Sur le côté, pose l\'avant-bras sous l\'épaule et les pieds l\'un sur l\'autre. Monte le bassin jusqu\'à ce que le corps soit droit et tiens.',
        'On your side, rest your forearm under your shoulder with your feet stacked. Lift your hips until your body is straight and hold.'],
      consell: ['Més fàcil: recolza els genolls en lloc dels peus.', 'Más fácil: apoya las rodillas en lugar de los pies.', 'Plus facile : appuie-toi sur les genoux au lieu des pieds.', 'Easier: rest on your knees instead of your feet.'],
      seq: (() => {
        const b = { pla: false, t: 0, h: [2, 2, 0], g: 2, eE: [0, 70, -30], cE: 90, anc: 'avantbr', tocaEix: 'z', toca: ['avantbr', 'peus'] };
        return [[P({ ...b, arrel: [0, 0, -70], eD: [-12, 30, -60], cD: 90, hE: [6, -6, 0], gE: 20 }), 1.4],
          [P({ ...b, arrel: [0, 0, -70], eD: [0, 165, 0], cD: 6 }), 1.4, 2.5]];
      })(),
      estoreta: { gir: 90 },
      vista: { az: 10, el: 12 },
    },
    {
      id: 'superman', cat: 'forca', zona: 'esquena', material: 'cap', mode: 'reps', reps: 10, estoreta: true,
      nom: ['Superman', 'Superman', 'Superman', 'Superman'],
      passos: ['Estirat de panxa amb els braços estirats endavant. Aixeca alhora els braços, el pit i les cames uns centímetres, aguanta un moment i baixa.',
        'Tumbado boca abajo con los brazos estirados hacia delante. Levanta a la vez los brazos, el pecho y las piernas unos centímetros, aguanta un momento y baja.',
        'Allongé sur le ventre, bras tendus devant. Soulève en même temps les bras, la poitrine et les jambes de quelques centimètres, tiens un instant et redescends.',
        'Lie face down with your arms stretched forward. Lift your arms, chest and legs a few centimetres at the same time, hold briefly and lower.'],
      consell: ['Mira a terra: el coll segueix la línia de l\'esquena.', 'Mira al suelo: el cuello sigue la línea de la espalda.', 'Regarde le sol : la nuque prolonge le dos.', 'Look at the floor: keep your neck in line with your back.'],
      seq: (() => {
        const b = { arrel: [90, 0, 0], pla: false, t: -80, g: 0, anc: 'panxa', ignora: ['puntes'] };
        return [[P({ ...b, e: [172, 20, 0], c: 6, h: [0, 5, 0] }), 1.0, 0.2],
          [P({ ...b, lum: [-14, 0, 0], tor: [-10, 0, 0], cap: [-8, 0, 0], e: [176, 22, 0], c: 4, h: [-16, 6, 0] }), 1.0, 1.2]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 75, el: 14 },
    },
    {
      id: 'muntanyenc', cat: 'forca', zona: 'core', material: 'cap', mode: 'temps', segons: 30, repsVolta: 2, nivell: 2, estoreta: true,
      nom: ['Escalador', 'Escalador', 'Grimpeur', 'Mountain climbers'],
      passos: ['En posició de flexió, amb els braços estirats. Porta un genoll cap al pit i torna enrere mentre portes l\'altre, a un ritme àgil.',
        'En posición de flexión, con los brazos estirados. Lleva una rodilla al pecho y vuelve atrás mientras llevas la otra, a un ritmo ágil.',
        'En position de pompe, bras tendus. Ramène un genou vers la poitrine puis repars en arrière pendant que l\'autre avance, à un rythme soutenu.',
        'In a push-up position with straight arms. Drive one knee to your chest and back as the other comes in, at a quick pace.'],
      consell: ['Els malucs a l\'altura de les espatlles: ni amunt ni avall.', 'Las caderas a la altura de los hombros: ni arriba ni abajo.', 'Le bassin à hauteur des épaules : ni trop haut, ni trop bas.', 'Keep your hips level with your shoulders.'],
      seq: (() => {
        const b = { pla: false, arrel: [74, 0, 0], e: [94, 16, 0], c: 4, t: -8, toca: ['mans', 'puntes'], anc: 'mans', cap: [-10, 0, 0] };
        const a = P({ ...b, hE: [92, 4, 0], gE: 105, tE: -20, hD: [0, 4, 0], gD: 2 });
        return [[a, 0.32], [g.POSA.mira(a), 0.32]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 72, el: 14 },
    },
    {
      id: 'almeja', cat: 'forca', zona: 'cames', material: 'cap', mode: 'reps', reps: 12, costats: true, estoreta: true,
      nom: ['Almeja', 'Almeja', 'Clamshell', 'Clamshell'],
      passos: ['Estirat de costat, amb els genolls doblegats i el cap sobre el braç. Sense separar els peus, obre el genoll de dalt i torna a tancar a poc a poc.',
        'Tumbado de lado, con las rodillas dobladas y la cabeza sobre el brazo. Sin separar los pies, abre la rodilla de arriba y vuelve a cerrar despacio.',
        'Allongé sur le côté, genoux pliés, tête posée sur le bras. Sans décoller les pieds, ouvre le genou du dessus puis referme lentement.',
        'Lie on your side, knees bent, head resting on your arm. Keeping your feet together, open your top knee and close it slowly.'],
      consell: ['El maluc de dalt no es tira enrere.', 'La cadera de arriba no se va hacia atrás.', 'La hanche du dessus ne bascule pas en arrière.', 'Don\'t let your top hip roll back.'],
      seq: (() => {
        const b = { arrel: [0, 0, -90], pla: false, t: 0, eE: [172, 6, 0], cE: 20, cap: [0, -18, 0], eD: [30, 8, 0], cD: 20, hE: [48, 0, 0], gE: 95, anc: 'cul' };
        return [[P({ ...b, hD: [48, 0, 0], gD: 95 }), 1.0, 0.2], [P({ ...b, hD: [44, 32, 34], gD: 95 }), 0.9, 0.5]];
      })(),
      estoreta: { gir: 90 },
      vista: { az: 0, el: 30 },
    },
    {
      id: 'cama-lateral', cat: 'forca', zona: 'cames', material: 'cap', mode: 'reps', reps: 12, costats: true, estoreta: true,
      nom: ['Elevació lateral de cama', 'Elevación lateral de pierna', 'Élévation latérale de jambe', 'Side-lying leg raise'],
      passos: ['Estirat de costat amb el cap sobre el braç i la cama de sota una mica doblegada. Puja la cama de dalt ben estirada i baixa-la a poc a poc.',
        'Tumbado de lado con la cabeza sobre el brazo y la pierna de abajo un poco doblada. Sube la pierna de arriba bien estirada y bájala despacio.',
        'Allongé sur le côté, tête sur le bras, jambe du dessous légèrement pliée. Monte la jambe du dessus bien tendue et redescends-la lentement.',
        'Lie on your side, head on your arm, bottom leg slightly bent. Raise your top leg, keeping it straight, and lower it slowly.'],
      consell: ['La punta del peu mira endavant, no amunt.', 'La punta del pie mira al frente, no hacia arriba.', 'La pointe du pied regarde devant, pas vers le haut.', 'Keep your toes pointing forward, not up.'],
      seq: (() => {
        const b = { arrel: [0, 0, -90], pla: false, t: 0, eE: [172, 6, 0], cE: 20, cap: [0, -18, 0], eD: [30, 8, 0], cD: 20, hE: [25, 0, 0], gE: 50, anc: 'cul' };
        return [[P({ ...b, hD: [4, 0, 0], gD: 2 }), 1.0, 0.2], [P({ ...b, hD: [2, 40, 0], gD: 2 }), 0.9, 0.4]];
      })(),
      estoreta: { gir: 90 },
      vista: { az: 0, el: 30 },
    },
    // ---- Recuperació (16/12/2026): respiració, estiraments drets i a terra ----
    {
      id: 'respiracio', cat: 'recuperacio', zona: 'tot', material: 'cap', mode: 'reps', reps: 6,
      nom: ['Respiració profunda', 'Respiración profunda', 'Respiration profonde', 'Deep breathing'],
      passos: ['Agafa aire pel nas mentre puges els braços pels costats fins a dalt. Deixa\'l anar a poc a poc per la boca mentre els baixes.',
        'Coge aire por la nariz mientras subes los brazos por los lados hasta arriba. Suéltalo despacio por la boca mientras los bajas.',
        'Inspire par le nez en montant les bras sur les côtés jusqu\'en haut. Expire lentement par la bouche en les redescendant.',
        'Breathe in through your nose as you raise your arms out to the sides and overhead. Breathe out slowly through your mouth as you lower them.'],
      consell: ['Treure l\'aire ha de durar més que agafar-lo.', 'Soltar el aire debe durar más que cogerlo.', 'L\'expiration dure plus longtemps que l\'inspiration.', 'Make the out-breath longer than the in-breath.'],
      seq: [[dret({ e: [0, 172, 0], c: 6, cap: [-8, 0, 0], tor: [-3, 0, 0] }), 3.0, 0.6], [dret({ e: [0, 8, 0], c: 8 }), 4.2, 0.4]],
      vista: { az: 12 },
    },
    {
      id: 'estirament-lateral', cat: 'recuperacio', zona: 'esquena', material: 'cap', mode: 'temps', segons: 25, costats: true,
      nom: ['Estirament lateral', 'Estiramiento lateral', 'Étirement latéral', 'Side stretch'],
      passos: ['Peus una mica oberts. Puja un braç per sobre del cap i inclina el tronc cap a l\'altre costat. Aguanta respirant.',
        'Pies un poco abiertos. Sube un brazo por encima de la cabeza e inclina el tronco hacia el otro lado. Aguanta respirando.',
        'Pieds légèrement écartés. Lève un bras au-dessus de la tête et incline le buste de l\'autre côté. Tiens en respirant.',
        'Feet slightly apart. Raise one arm overhead and lean your upper body to the other side. Hold and breathe.'],
      consell: ['No et tiris endavant: el tronc s\'inclina de costat.', 'No te eches hacia delante: el tronco se inclina de lado.', 'Ne pars pas en avant : le buste s\'incline sur le côté.', 'Don\'t lean forward: bend straight to the side.'],
      seq: (() => {
        const b = { eE: [172, 14, 0], cE: 25, eD: [-18, 40, -72], cD: 92, h: [0, 7, 0] };
        return [[dret(b), 1.2], [dret({ ...b, lum: [0, -16, 0], tor: [0, -18, 0], cap: [0, -6, 0], eE: [172, 30, 0] }), 2.2, 3]];
      })(),
      vista: { az: 8 },
    },
    {
      id: 'estirament-triceps', cat: 'recuperacio', zona: 'braços', material: 'cap', mode: 'temps', segons: 25, costats: true,
      nom: ['Estirament de tríceps', 'Estiramiento de tríceps', 'Étirement des triceps', 'Triceps stretch'],
      passos: ['Puja un braç, doblega el colze i deixa caure la mà darrere del cap. Amb l\'altra mà, empeny suaument el colze.',
        'Sube un brazo, dobla el codo y deja caer la mano detrás de la cabeza. Con la otra mano, empuja suavemente el codo.',
        'Lève un bras, plie le coude et laisse tomber la main derrière la tête. Avec l\'autre main, pousse doucement le coude.',
        'Raise one arm, bend the elbow and let your hand drop behind your head. Use the other hand to gently push the elbow.'],
      consell: ['El cap queda dret, sense tirar-lo endavant.', 'La cabeza se queda recta, sin echarla hacia delante.', 'Garde la tête droite, sans la pousser en avant.', 'Keep your head upright, not pushed forward.'],
      seq: (() => {
        const b = { h: [0, 6, 0] };
        return [[dret({ ...b, eE: [150, 10, 20], cE: 60 }), 1.2], [dret({ ...b, eE: [168, 8, 30], cE: 150, eD: [140, -20, -60], cD: 75 }), 1.8, 3]];
      })(),
      vista: { az: 130, el: 12 },
    },
    {
      id: 'estirament-espatlla', cat: 'recuperacio', zona: 'espatlles', material: 'cap', mode: 'temps', segons: 25, costats: true,
      nom: ['Braç creuat davant del pit', 'Brazo cruzado delante del pecho', 'Bras croisé devant la poitrine', 'Cross-body shoulder stretch'],
      passos: ['Porta un braç estirat per davant del pit cap a l\'altre costat i, amb l\'altra mà, apropa\'l al cos.',
        'Lleva un brazo estirado por delante del pecho hacia el otro lado y, con la otra mano, acércalo al cuerpo.',
        'Amène un bras tendu devant la poitrine vers l\'autre côté et, avec l\'autre main, rapproche-le du corps.',
        'Bring one straight arm across your chest and use the other hand to pull it gently towards you.'],
      consell: ['Espatlla baixa, sense pujar-la cap a l\'orella.', 'Hombro bajo, sin subirlo hacia la oreja.', 'Épaule basse, sans la remonter vers l\'oreille.', 'Keep the shoulder down, away from your ear.'],
      seq: (() => {
        const b = { h: [0, 6, 0] };
        return [[dret({ ...b, eE: [80, 0, 0], cE: 8 }), 1.2], [dret({ ...b, eE: [86, -42, 0], cE: 6, tor: [0, 0, 6], eD: [50, 20, -60], cD: 120 }), 1.6, 3]];
      })(),
      vista: { az: 30, el: 14 },
    },
    {
      id: 'esfinx', cat: 'recuperacio', zona: 'esquena', material: 'cap', mode: 'temps', segons: 30, estoreta: true,
      nom: ['Esfinx', 'Esfinge', 'Sphinx', 'Sphinx stretch'],
      passos: ['Estirat de panxa a terra, recolza els avantbraços sota les espatlles i aixeca el pit suaument. Els malucs no es mouen de terra.',
        'Tumbado boca abajo, apoya los antebrazos bajo los hombros y levanta el pecho suavemente. Las caderas no se separan del suelo.',
        'Allongé sur le ventre, pose les avant-bras sous les épaules et soulève doucement la poitrine. Le bassin reste au sol.',
        'Lie face down, rest your forearms under your shoulders and gently lift your chest. Keep your hips on the floor.'],
      consell: ['Si et molesta l\'esquena, puja menys.', 'Si te molesta la espalda, sube menos.', 'Si ton dos proteste, monte moins haut.', 'If your back complains, don\'t go as high.'],
      seq: (() => {
        const b = { arrel: [90, 0, 0], pla: false, h: [10, 5, 0], g: 0, t: -85, anc: 'cul', ignora: ['panxa', 'puntes'] };
        return [[P({ ...b, e: [150, 12, 0], c: 30, cap: [0, 0, 0], toca: ['pit', 'cuixes'] }), 1.4, 0.4],
          [P({ ...b, lum: [-24, 0, 0], tor: [-16, 0, 0], cap: [-12, 0, 0], e: [50, 20, 0], c: 90, toca: ['avantbr', 'cuixes'] }), 2.2, 4]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 75, el: 14 },
    },
    {
      id: 'genolls-pit', cat: 'recuperacio', zona: 'esquena', material: 'cap', mode: 'temps', segons: 30, estoreta: true,
      nom: ['Genolls al pit', 'Rodillas al pecho', 'Genoux contre la poitrine', 'Knees to chest'],
      passos: ['Estirat d\'esquena, porta els dos genolls cap al pit i abraça\'ls. Pots balancejar-te suaument d\'un costat a l\'altre.',
        'Tumbado boca arriba, lleva las dos rodillas al pecho y abrázalas. Puedes balancearte suavemente de un lado a otro.',
        'Allongé sur le dos, ramène les deux genoux contre la poitrine et serre-les. Tu peux te balancer doucement d\'un côté à l\'autre.',
        'Lie on your back, bring both knees to your chest and hug them. You can rock gently from side to side.'],
      consell: ['El cap i les espatlles relaxats a terra.', 'La cabeza y los hombros relajados en el suelo.', 'Tête et épaules détendues au sol.', 'Keep your head and shoulders relaxed on the floor.'],
      seq: (() => {
        const b = { arrel: [-90, 0, 0], pla: false, h: [100, 8, 0], g: 120, t: 10, e: [40, 0, 0], c: 15, anc: 'esquena' };
        return [[P({ ...b, arrel: [-90, 0, 6] }), 1.6], [P({ ...b, arrel: [-90, 0, -6] }), 1.6]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 70, el: 30 },
    },
    {
      id: 'genoll-pit', cat: 'recuperacio', zona: 'cames', material: 'cap', mode: 'temps', segons: 25, costats: true, estoreta: true,
      nom: ['Un genoll al pit', 'Una rodilla al pecho', 'Un genou contre la poitrine', 'Single knee to chest'],
      passos: ['Estirat d\'esquena amb una cama estirada a terra. Porta l\'altre genoll cap al pit i agafa\'l amb les dues mans.',
        'Tumbado boca arriba con una pierna estirada en el suelo. Lleva la otra rodilla al pecho y cógela con las dos manos.',
        'Allongé sur le dos, une jambe tendue au sol. Ramène l\'autre genou contre la poitrine et tiens-le à deux mains.',
        'Lie on your back with one leg straight on the floor. Bring the other knee to your chest and hold it with both hands.'],
      consell: ['La cama de terra queda estirada i relaxada.', 'La pierna del suelo se queda estirada y relajada.', 'La jambe au sol reste tendue et détendue.', 'Keep the leg on the floor straight and relaxed.'],
      seq: (() => {
        const b = { arrel: [-90, 0, 0], pla: false, hD: [0, 5, 0], gD: 2, tD: 10, tE: 10, anc: 'esquena' };
        return [[P({ ...b, hE: [70, 5, 0], gE: 90, e: [4, 12, 0], c: 6 }), 1.4],
          [P({ ...b, hE: [100, 6, 0], gE: 110, eE: [40, 0, 0], cE: 15, eD: [50, -30, 0], cD: 0 }), 1.6, 3]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 65, el: 30 },
    },
    {
      id: 'estirament-psoas', cat: 'recuperacio', zona: 'cames', material: 'cap', mode: 'temps', segons: 30, costats: true, estoreta: true,
      nom: ['Estirament de psoas', 'Estiramiento de psoas', 'Étirement du psoas', 'Hip flexor stretch'],
      passos: ['Un genoll a terra (amb un coixí si cal) i l\'altre peu al davant. Mans sobre el genoll del davant, porta els malucs endavant fins que notis l\'estirament a la cuixa de darrere.',
        'Una rodilla en el suelo (con un cojín si hace falta) y el otro pie delante. Manos sobre la rodilla de delante, lleva las caderas hacia delante hasta notar el estiramiento en el muslo de atrás.',
        'Un genou au sol (avec un coussin si besoin) et l\'autre pied devant. Mains sur le genou avant, avance le bassin jusqu\'à sentir l\'étirement dans la cuisse arrière.',
        'One knee on the floor (on a cushion if needed), the other foot in front. Hands on your front knee, push your hips forward until you feel the stretch in the back thigh.'],
      consell: ['Tronc dret i panxa una mica tensa.', 'Tronco recto y abdomen un poco apretado.', 'Buste droit, ventre légèrement gainé.', 'Upper body upright, tummy slightly tight.'],
      seq: (() => {
        const mk = (av, rer) => {
          const f = camaI(av, 0.27), r = { h: -rer, g: 71 - rer * 0.4 };   // genoll i dits del peu de darrere a terra
          return P({ pla: { E: 0 }, hE: [f.h, 5, 4], gE: f.g, hD: [r.h, 5, 0], gD: r.g, tD: -40, e: [15, -10, 0], c: 78, toca: ['genollsD', 'peusE'], anc: 'genollsD' });
        };
        return [[mk(0.3, 10), 1.4], [mk(0.38, 22), 2.2, 4]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 85, el: 10 },
    },
    // ---- Estiraments i força suau (16/12/2026): mans agafades, esglaó, taula, estoreta i cadira ----
    {
      id: 'lateral-mans', cat: 'recuperacio', zona: 'esquena', material: 'cap', mode: 'temps', segons: 20, costats: true,
      nom: ['Estirament lateral amb les mans agafades', 'Estiramiento lateral con las manos cogidas', 'Étirement latéral mains jointes', 'Side stretch with clasped hands'],
      passos: ['Puja els dos braços per sobre del cap i agafa\'t les mans. Inclina el tronc cap a un costat i aguanta respirant. Després, cap a l\'altre costat.',
        'Sube los dos brazos por encima de la cabeza y cógete las manos. Inclina el tronco hacia un lado y aguanta respirando. Después, hacia el otro lado.',
        'Lève les deux bras au-dessus de la tête et joins les mains. Incline le buste d\'un côté et tiens en respirant. Puis de l\'autre côté.',
        'Raise both arms overhead and clasp your hands. Lean your upper body to one side and hold, breathing. Then to the other side.'],
      consell: ['Els malucs no es mouen: només s\'inclina el tronc.', 'Las caderas no se mueven: solo se inclina el tronco.', 'Le bassin ne bouge pas : seul le buste s\'incline.', 'Keep your hips still: only your upper body leans.'],
      seq: (() => {
        const b = { e: [168, -22, 0], c: 22, h: [0, 7, 0] };
        return [[dret(b), 1.2], [dret({ ...b, lum: [0, -14, 0], tor: [0, -18, 0], cap: [0, -6, 0] }), 2.2, 3]];
      })(),
      vista: { az: 8 },
    },
    {
      id: 'respiracio-amunt', cat: 'recuperacio', zona: 'tot', material: 'cap', mode: 'reps', reps: 5,
      nom: ['Respiració amb les mans agafades', 'Respiración con las manos cogidas', 'Respiration mains jointes', 'Breathing with clasped hands'],
      passos: ['Agafa\'t les mans davant del cos. Puja els braços fins a dalt de tot mentre agafes aire fort pel nas. Deixa\'l anar a poc a poc per la boca mentre els baixes.',
        'Cógete las manos delante del cuerpo. Sube los brazos hasta arriba del todo mientras coges aire fuerte por la nariz. Suéltalo despacio por la boca mientras los bajas.',
        'Joins les mains devant toi. Monte les bras tout en haut en inspirant fort par le nez. Expire lentement par la bouche en les redescendant.',
        'Clasp your hands in front of you. Raise your arms all the way up as you take a big breath in through your nose. Let it out slowly through your mouth as you lower them.'],
      consell: ['Treure l\'aire ha de durar el doble que agafar-lo.', 'Soltar el aire debe durar el doble que cogerlo.', 'L\'expiration dure deux fois plus longtemps que l\'inspiration.', 'Breathe out for twice as long as you breathe in.'],
      seq: [[dret({ e: [168, -22, 0], c: 22, cap: [-10, 0, 0], tor: [-3, 0, 0] }), 3.0, 0.8], [dret({ e: [14, -26, 0], c: 14 }), 5.0, 0.6]],
      vista: { az: 30 },
    },
    {
      id: 'bessons-esglao', cat: 'recuperacio', zona: 'cames', material: 'cap', mode: 'temps', segons: 20, costats: true,
      nom: ['Bessons a l\'esglaó', 'Gemelos en el escalón', 'Mollets sur une marche', 'Calf stretch on a step'],
      passos: ['Posa la punta d\'un peu sobre un esglaó petit (o un llibre gruixut), amb el taló a terra i la cama estirada. Porta el cos endavant fins que notis l\'estirament al panxell.',
        'Pon la punta de un pie sobre un escalón pequeño (o un libro grueso), con el talón en el suelo y la pierna estirada. Lleva el cuerpo hacia delante hasta notar el estiramiento en la pantorrilla.',
        'Pose la pointe d\'un pied sur une petite marche (ou un gros livre), talon au sol et jambe tendue. Avance le corps jusqu\'à sentir l\'étirement dans le mollet.',
        'Put the ball of one foot on a small step (or a thick book), heel on the floor and leg straight. Lean forward until you feel the stretch in your calf.'],
      consell: ['El genoll de la cama de davant queda estirat. Recolza\'t en una paret si et cal.', 'La rodilla de la pierna de delante se queda estirada. Apóyate en una pared si lo necesitas.', 'Le genou de la jambe avant reste tendu. Appuie-toi à un mur si besoin.', 'Keep your front knee straight. Hold a wall if you need to.'],
      seq: (() => {
        const mk = (incl) => {
          const f = camaI(0.2, 0.83, incl), r = camaI(-0.1, 0.83, incl);
          return dret({ arrel: [incl, 0, 0], hE: [f.h, 3, 0], gE: f.g, hD: [r.h, 4, 4], gD: r.g, pla: { E: -32, D: 0 },
            e: [-25, 10, -20], c: 60, cap: [-8, 0, 0], anc: 'peusD' });
        };
        return [[mk(4), 1.4], [mk(12), 2.2, 3]];
      })(),
      esglao: { peu: 'E', alt: 0.07, postura: 1 },
      vista: { az: 80 },
    },
    {
      id: 'soli-esglao', cat: 'recuperacio', zona: 'cames', material: 'cap', mode: 'temps', segons: 20, costats: true,
      nom: ['Bessons a l\'esglaó amb el genoll doblegat', 'Gemelos en el escalón con la rodilla doblada', 'Mollets sur une marche, genou fléchi', 'Bent-knee calf stretch on a step'],
      passos: ['Com l\'anterior, amb la punta del peu sobre l\'esglaó i el taló a terra, però ara doblega una mica el genoll i porta\'l endavant. L\'estirament es nota més avall, a prop del turmell.',
        'Como el anterior, con la punta del pie sobre el escalón y el talón en el suelo, pero ahora dobla un poco la rodilla y llévala hacia delante. El estiramiento se nota más abajo, cerca del tobillo.',
        'Comme le précédent, pointe du pied sur la marche et talon au sol, mais plie un peu le genou et avance-le. L\'étirement se sent plus bas, près de la cheville.',
        'Like the previous one, ball of the foot on the step and heel down, but now bend your knee a little and push it forward. You\'ll feel the stretch lower down, near the ankle.'],
      consell: ['El taló no s\'aixeca de terra.', 'El talón no se levanta del suelo.', 'Le talon ne décolle pas du sol.', 'Keep your heel on the floor.'],
      seq: (() => {
        const mk = (incl, d) => {
          const f = camaI(0.24, 0.79 - d, incl), r = camaI(-0.12, 0.79 - d, incl);
          return dret({ arrel: [incl, 0, 0], hE: [f.h, 3, 0], gE: f.g, hD: [r.h, 4, 4], gD: r.g, pla: { E: -32, D: 0 },
            e: [-25, 10, -20], c: 60, cap: [-8, 0, 0], anc: 'peusD' });
        };
        return [[mk(6, 0), 1.4], [mk(10, 0.04), 2.2, 3]];
      })(),
      esglao: { peu: 'E', alt: 0.07, postura: 1 },
      vista: { az: 80 },
    },
    {
      id: 'estirament-taula', cat: 'recuperacio', zona: 'esquena', material: 'cap', mode: 'temps', segons: 30,
      nom: ['Estirament d\'esquena a la taula', 'Estiramiento de espalda en la mesa', 'Étirement du dos sur une table', 'Table back stretch'],
      passos: ['Recolza les dues mans a una taula amb els braços estirats. Fes un pas enrere i doblega\'t pels malucs fins que l\'esquena quedi plana, amb el cap entre els braços.',
        'Apoya las dos manos en una mesa con los brazos estirados. Da un paso atrás y dóblate por las caderas hasta que la espalda quede plana, con la cabeza entre los brazos.',
        'Pose les deux mains sur une table, bras tendus. Recule d\'un pas et penche-toi depuis les hanches jusqu\'à avoir le dos plat, la tête entre les bras.',
        'Rest both hands on a table with your arms straight. Step back and bend at the hips until your back is flat, with your head between your arms.'],
      consell: ['Si estira massa darrere les cames, doblega una mica els genolls.', 'Si tira demasiado detrás de las piernas, dobla un poco las rodillas.', 'Si ça tire trop derrière les jambes, plie un peu les genoux.', 'If the back of your legs feels too tight, bend your knees a little.'],
      seq: (() => {
        const mk = (incl, br) => dret({ arrel: [incl, 0, 0], h: [incl - 6, 7, 0], g: 6, e: [br, 10, 0], c: 4, cap: [-6, 0, 0], anc: 'peus' });
        return [[mk(98, 168), 1.6], [mk(100, 170), 2.4, 3]];
      })(),
      taula: { postura: 1 },
      vista: { az: 75, dist: 5 },
    },
    {
      id: 'genoll-ma-contraria', cat: 'forca', zona: 'core', material: 'cap', mode: 'reps', reps: 20, repsVolta: 2, estoreta: true,
      nom: ['Genoll contra la mà contrària', 'Rodilla contra la mano contraria', 'Genou contre la main opposée', 'Knee into opposite hand'],
      passos: ['Estirat panxa amunt amb els genolls doblegats. Puja un genoll i posa-hi la mà contrària. Empeny el genoll contra la mà i la mà contra el genoll uns segons, sense moure\'ls. Baixa i fes l\'altra cama. 10 cops cada cama.',
        'Tumbado boca arriba con las rodillas dobladas. Sube una rodilla y pon encima la mano contraria. Empuja la rodilla contra la mano y la mano contra la rodilla unos segundos, sin moverlas. Baja y haz la otra pierna. 10 veces cada pierna.',
        'Allongé sur le dos, genoux pliés. Monte un genou et pose dessus la main opposée. Pousse le genou contre la main et la main contre le genou quelques secondes, sans bouger. Redescends et fais l\'autre jambe. 10 fois chaque jambe.',
        'Lie on your back with your knees bent. Lift one knee and put the opposite hand on it. Push your knee into your hand and your hand into your knee for a few seconds, without moving. Lower and switch legs. 10 times each leg.'],
      consell: ['Treu l\'aire mentre empenys i no aguantis la respiració.', 'Suelta el aire mientras empujas y no aguantes la respiración.', 'Expire pendant que tu pousses, ne bloque pas ta respiration.', 'Breathe out as you push and don\'t hold your breath.'],
      seq: (() => {
        const b = { arrel: [-90, 0, 0], pla: true, g: 95, h: [62, 7, 0], e: [4, 12, 0], c: 6, toca: ['esquena', 'peus'], anc: 'esquena' };
        const rep = P(b);
        const a = P({ ...b, pla: { D: 0, E: null }, hE: [115, 4, 0], gE: 95, tE: -15, eD: [80, -40, 0], cD: 0, lum: [10, 0, 0], tor: [20, 0, 0], cap: [12, 0, 0], toca: ['esquena', 'peusD'] });
        return [[rep, 0.8, 0.2], [a, 0.9, 2.2], [rep, 0.8, 0.2], [g.POSA.mira(a), 0.9, 2.2]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 70, el: 24 },
    },
    {
      id: 'parabrises', cat: 'forca', zona: 'core', material: 'cap', mode: 'reps', reps: 12, repsVolta: 2, estoreta: true,
      nom: ['Eixugaparabrises', 'Limpiaparabrisas', 'Essuie-glace', 'Windscreen wipers'],
      passos: ['Estirat panxa amunt amb els genolls doblegats, les plantes dels peus a terra i els braços en creu. Deixa anar els genolls cap a un costat i després cap a l\'altre, com un eixugaparabrises.',
        'Tumbado boca arriba con las rodillas dobladas, las plantas de los pies en el suelo y los brazos en cruz. Deja ir las rodillas hacia un lado y después hacia el otro, como un limpiaparabrisas.',
        'Allongé sur le dos, genoux pliés, plantes des pieds au sol et bras en croix. Bascule les genoux d\'un côté puis de l\'autre, comme un essuie-glace.',
        'Lie on your back, knees bent, feet flat on the floor and arms out wide. Let your knees go to one side and then to the other, like a windscreen wiper.'],
      consell: ['Les espatlles es queden a terra. Fes-ho a poc a poc i només fins on et vagi bé.', 'Los hombros se quedan en el suelo. Hazlo despacio y solo hasta donde te vaya bien.', 'Les épaules restent au sol. Va doucement et seulement jusqu\'où c\'est confortable.', 'Keep your shoulders down. Go slowly and only as far as feels comfortable.'],
      seq: (() => {
        // peus plans a terra: els genolls cauen de costat (els malucs giren) i les espatlles es queden a terra
        const b = { arrel: [-90, 0, 0], pla: true, g: 95, e: [0, 85, 0], c: 6, toca: ['esquena', 'peus'], anc: 'esquena' };
        const mig = P({ ...b, h: [62, 7, 0] });
        const gir = P({ ...b, hE: [58, 52, 42], hD: [66, -34, -38], lum: [0, 0, -12], cap: [0, 0, 10] });
        return [[mig, 0.9, 0.1], [gir, 1.1, 0.4], [mig, 1.1, 0.1], [g.POSA.mira(gir), 1.1, 0.4]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 30, el: 40, dist: 4.2 },
    },
    {
      id: 'esquat-cadira', cat: 'forca', zona: 'cames', material: 'cap', mode: 'reps', reps: 10,
      nom: ['Esquat a la cadira', 'Sentadilla a la silla', 'Squat sur une chaise', 'Chair squat'],
      passos: ['Dret davant d\'una cadira, d\'esquena a ella. Baixa amb els braços endavant fins que el cul toqui el seient, sense deixar-t\'hi caure, i torna a pujar.',
        'De pie delante de una silla, de espaldas a ella. Baja con los brazos hacia delante hasta que el culo toque el asiento, sin dejarte caer, y vuelve a subir.',
        'Debout devant une chaise, dos à elle. Descends bras tendus devant toi jusqu\'à effleurer le siège avec les fesses, sans t\'y laisser tomber, puis remonte.',
        'Stand in front of a chair, facing away from it. Lower yourself with your arms forward until your bottom touches the seat, without dropping onto it, and stand back up.'],
      consell: ['La cadira ha d\'estar ben recolzada a la paret perquè no rellisqui.', 'La silla debe estar bien apoyada contra la pared para que no resbale.', 'Cale la chaise contre un mur pour qu\'elle ne glisse pas.', 'Put the chair against a wall so it can\'t slide.'],
      seq: (() => {
        const dalt = esquat(0, { e: [10, 10, 0], c: 10 }), baix = esquat(0.92, { e: [85, 10, 0], c: 5 });
        return [[dalt, 1.2, 0.3], [baix, 1.6, 0.6]];
      })(),
      cadira: { sota: true, postura: 1 },
      vista: { az: 65 },
    },
    {
      id: 'esquat-pausa', cat: 'forca', zona: 'cames', material: 'cap', mode: 'reps', reps: 8, nivell: 2,
      nom: ['Esquat amb pausa', 'Sentadilla con pausa', 'Squat avec pause', 'Pause squat'],
      passos: ['Peus a l\'amplada de les espatlles i braços endavant. Baixa a poc a poc, aguanta 3 segons a baix sense moure\'t i torna a pujar.',
        'Pies al ancho de los hombros y brazos al frente. Baja despacio, aguanta 3 segundos abajo sin moverte y vuelve a subir.',
        'Pieds écartés de la largeur des épaules, bras devant. Descends lentement, tiens 3 secondes en bas sans bouger, puis remonte.',
        'Feet shoulder-width apart, arms forward. Lower yourself slowly, hold for 3 seconds at the bottom without moving, then stand back up.'],
      consell: ['Respira mentre aguantes. Baixa només fins on puguis mantenir l\'esquena recta.', 'Respira mientras aguantas. Baja solo hasta donde puedas mantener la espalda recta.', 'Respire pendant que tu tiens. Ne descends que tant que ton dos reste droit.', 'Keep breathing while you hold. Only go as low as you can with a straight back.'],
      seq: (() => {
        const dalt = esquat(0, { e: [10, 10, 0], c: 10 }), baix = esquat(0.7, { e: [88, 10, 0], c: 5 });
        return [[dalt, 1.2, 0.3], [baix, 1.8, 3]];
      })(),
      vista: { az: 62 },
    },
    // ======== Més cinta i estoreta (17/12/2026): els exercicis habituals que encara no hi eren ========
    {
      id: 'rotacio-interna', cat: 'recuperacio', zona: 'espatlles', material: 'cinta', ancora: true, mode: 'reps', reps: 12, costats: true,
      nom: ['Rotació interna d\'espatlla', 'Rotación interna de hombro', 'Rotation interne de l\'épaule', 'Shoulder internal rotation'],
      passos: ['Cinta lligada a la porta, a l\'alçada del colze, del mateix costat del braç que treballa. Colze enganxat al cos i doblegat a 90°: porta la mà cap a la panxa i torna a poc a poc.',
        'Banda atada a la puerta, a la altura del codo, del mismo lado que el brazo que trabaja. Codo pegado al cuerpo y doblado a 90°: lleva la mano hacia la barriga y vuelve despacio.',
        'Élastique attaché à la porte, à hauteur du coude, du même côté que le bras qui travaille. Coude collé au corps et plié à 90° : ramène la main vers le ventre et reviens lentement.',
        'Band tied to the door at elbow height, on the same side as the working arm. Elbow tucked in and bent to 90°: bring your hand in to your belly and return slowly.'],
      consell: ['Un tovalló plegat entre el colze i el cos ajuda a no separar-lo.', 'Una toalla doblada entre el codo y el cuerpo ayuda a no separarlo.', 'Une serviette pliée entre le coude et le corps aide à le garder collé.', 'A folded towel between your elbow and body helps keep it tucked in.'],
      seq: [[dret({ eE: [4, 10, 55], cE: 90, h: [0, 6, 0] }), 1.2, 0.2], [dret({ eE: [4, 10, -45], cE: 90, h: [0, 6, 0] }), 1.0, 0.3]],
      cinta: { punts: ['maE', 'porta'], folgat: 0.92 },
      porta: { x: 1.25, z: 0.32, gir: -90, alt: 0.98 },
      vista: { az: 18, el: 26, dist: 5 },
    },
    {
      id: 'estirada-avall', cat: 'forca', zona: 'esquena', material: 'cinta', ancora: true, mode: 'reps', reps: 12,
      nom: ['Estirada avall', 'Jalón al pecho', 'Tirage vers le bas', 'Band pulldown'],
      passos: ['Cinta lligada a dalt de la porta. De cara a la porta, agafa els dos extrems amb els braços amunt. Estira avall portant els colzes cap als costats fins que les mans arribin a les espatlles.',
        'Banda atada arriba de la puerta. De cara a la puerta, coge los dos extremos con los brazos arriba. Tira hacia abajo llevando los codos hacia los lados hasta que las manos lleguen a los hombros.',
        'Élastique attaché en haut de la porte. Face à la porte, tiens les deux extrémités bras levés. Tire vers le bas en ramenant les coudes sur les côtés jusqu\'à ce que les mains arrivent aux épaules.',
        'Band tied to the top of the door. Facing the door, hold both ends with your arms up. Pull down, bringing your elbows out to the sides until your hands reach your shoulders.'],
      consell: ['Pit amunt i espatlles avall, lluny de les orelles.', 'Pecho arriba y hombros abajo, lejos de las orejas.', 'Poitrine haute, épaules basses, loin des oreilles.', 'Chest up, shoulders down and away from your ears.'],
      seq: [[dret({ e: [158, 16, 0], c: 6, h: [0, 6, 0] }), 1.2, 0.2], [dret({ e: [40, 62, -10], c: 128, h: [0, 6, 0], tor: [-6, 0, 0] }), 1.0, 0.4]],
      cinta: { punts: ['maE', 'porta', 'maD'], folgat: 0.98 },
      porta: { z: 0.75, gir: 180, alt: 2.02 },
      vista: { az: 60, el: 12, dist: 5 },
    },
    {
      id: 'elevacio-frontal', cat: 'forca', zona: 'espatlles', material: 'cinta', mode: 'reps', reps: 12,
      nom: ['Elevació frontal', 'Elevación frontal', 'Élévation frontale', 'Front raise'],
      passos: ['Trepitja la cinta amb els dos peus i agafa\'n els extrems. Puja els braços estirats per davant fins a l\'alçada de les espatlles i baixa a poc a poc.',
        'Pisa la banda con los dos pies y coge los extremos. Sube los brazos estirados por delante hasta la altura de los hombros y baja despacio.',
        'Marche sur l\'élastique avec les deux pieds et tiens les extrémités. Monte les bras tendus devant toi jusqu\'à hauteur des épaules et redescends lentement.',
        'Stand on the band with both feet and hold the ends. Raise your straight arms in front of you to shoulder height and lower slowly.'],
      consell: ['No et tiris enrere per pujar: el cos no es mou.', 'No te eches hacia atrás para subir: el cuerpo no se mueve.', 'Ne te penche pas en arrière : le corps ne bouge pas.', 'Don\'t lean back to lift: keep your body still.'],
      seq: [[dret({ e: [4, 9, 0], c: 8, h: [0, 6, 0] }), 1.2, 0.2], [dret({ e: [88, 9, 0], c: 6, h: [0, 6, 0] }), 1.1, 0.3]],
      cinta: { punts: ['maE', 'peuE', 'peuD', 'maD'], sota: true, folgat: 0.98 },
      vista: { az: 55 },
    },
    {
      id: 'elevacio-y', cat: 'forca', zona: 'espatlles', material: 'cinta', mode: 'reps', reps: 10,
      nom: ['Elevació en Y', 'Elevación en Y', 'Élévation en Y', 'Y raise'],
      passos: ['Trepitja la cinta amb els dos peus i agafa\'n els extrems creuats. Puja els braços estirats en diagonal, fent una Y per sobre del cap, i baixa a poc a poc.',
        'Pisa la banda con los dos pies y coge los extremos cruzados. Sube los brazos estirados en diagonal, haciendo una Y por encima de la cabeza, y baja despacio.',
        'Marche sur l\'élastique avec les deux pieds et tiens les extrémités croisées. Monte les bras tendus en diagonale, en formant un Y au-dessus de la tête, puis redescends lentement.',
        'Stand on the band with both feet and hold the ends crossed. Raise your straight arms diagonally into a Y above your head, then lower slowly.'],
      consell: ['Polzes amunt i espatlles baixes.', 'Pulgares hacia arriba y hombros bajos.', 'Pouces vers le haut, épaules basses.', 'Thumbs up and shoulders down.'],
      seq: [[dret({ e: [6, 12, 0], c: 8, h: [0, 6, 0] }), 1.2, 0.2], [dret({ e: [150, 42, 0], c: 6, h: [0, 6, 0] }), 1.2, 0.3]],
      cinta: { punts: ['maE', 'peuD', 'peuE', 'maD'], sota: true, folgat: 0.98 },
      vista: { az: 25 },
    },
    {
      id: 'encongiments', cat: 'forca', zona: 'espatlles', material: 'cinta', mode: 'reps', reps: 12,
      nom: ['Encongiments d\'espatlles', 'Encogimientos de hombros', 'Haussements d\'épaules', 'Shoulder shrugs'],
      passos: ['Trepitja la cinta amb els dos peus i agafa\'n els extrems amb els braços estirats. Puja les espatlles cap a les orelles, aguanta un segon i baixa-les a poc a poc.',
        'Pisa la banda con los dos pies y coge los extremos con los brazos estirados. Sube los hombros hacia las orejas, aguanta un segundo y bájalos despacio.',
        'Marche sur l\'élastique avec les deux pieds et tiens les extrémités bras tendus. Monte les épaules vers les oreilles, tiens une seconde et redescends-les lentement.',
        'Stand on the band with both feet and hold the ends with straight arms. Lift your shoulders to your ears, hold for a second and lower them slowly.'],
      consell: ['Els braços no es dobleguen: només pugen les espatlles.', 'Los brazos no se doblan: solo suben los hombros.', 'Les bras ne plient pas : seules les épaules montent.', 'Keep your arms straight: only your shoulders move.'],
      seq: [[dret({ e: [2, 9, 0], c: 6, h: [0, 6, 0] }), 0.9, 0.2], [dret({ e: [2, 9, 0], c: 6, o: [6, 0], h: [0, 6, 0] }), 0.8, 0.8]],
      cinta: { punts: ['maE', 'peuE', 'peuD', 'maD'], sota: true, folgat: 0.98 },
      vista: { az: 30 },
    },
    {
      id: 'diagonal-espatlla', cat: 'recuperacio', zona: 'espatlles', material: 'cinta', ancora: true, mode: 'reps', reps: 10, costats: true,
      nom: ['Diagonal d\'espatlla', 'Diagonal de hombro', 'Diagonale d\'épaule', 'Shoulder diagonal'],
      passos: ['Cinta lligada a baix de la porta, a l\'altre costat. Comença amb la mà davant del maluc contrari i estira en diagonal fins a dalt, com si treguessis una espasa. Torna a poc a poc.',
        'Banda atada abajo de la puerta, al otro lado. Empieza con la mano delante de la cadera contraria y tira en diagonal hasta arriba, como si sacaras una espada. Vuelve despacio.',
        'Élastique attaché en bas de la porte, de l\'autre côté. Commence la main devant la hanche opposée et tire en diagonale jusqu\'en haut, comme pour dégainer une épée. Reviens lentement.',
        'Band tied low on the door, on the other side. Start with your hand in front of the opposite hip and pull diagonally up and out, like drawing a sword. Return slowly.'],
      consell: ['Segueix la mà amb la mirada i no giris els malucs.', 'Sigue la mano con la mirada y no gires las caderas.', 'Suis la main du regard et ne tourne pas les hanches.', 'Follow your hand with your eyes and keep your hips still.'],
      seq: [[dret({ eE: [8, -30, -40], cE: 25, h: [0, 6, 0], cap: [12, 0, -14] }), 1.1, 0.2], [dret({ eE: [150, 52, 40], cE: 6, h: [0, 6, 0], cap: [-14, 0, 12] }), 1.3, 0.3]],
      cinta: { punts: ['maE', 'porta'], folgat: 0.92 },
      porta: { x: -1.2, z: 0.3, gir: 90, alt: 0.25 },
      vista: { az: 18, el: 16, dist: 5 },
    },
    {
      id: 'genoll-amunt-cinta', cat: 'forca', zona: 'cames', material: 'cinta', mode: 'reps', reps: 16, repsVolta: 2,
      nom: ['Genoll amunt amb cinta', 'Rodilla arriba con banda', 'Montée de genou avec élastique', 'Banded knee raise'],
      passos: ['Cinta en rodó al voltant dels dos peus. Mans a la cintura, puja un genoll fins a l\'alçada del maluc i baixa a poc a poc. Alterna les cames.',
        'Banda en círculo alrededor de los dos pies. Manos en la cintura, sube una rodilla hasta la altura de la cadera y baja despacio. Alterna las piernas.',
        'Élastique en boucle autour des deux pieds. Mains sur les hanches, monte un genou à hauteur de la hanche et redescends lentement. Alterne les jambes.',
        'Loop the band around both feet. Hands on hips, lift one knee to hip height and lower slowly. Alternate legs.'],
      consell: ['Tronc dret: no et tiris enrere. Recolza\'t en una cadira si cal.', 'Tronco recto: no te eches hacia atrás. Apóyate en una silla si hace falta.', 'Buste droit : ne te penche pas en arrière. Tiens une chaise si besoin.', 'Stay upright: don\'t lean back. Hold a chair if you need to.'],
      seq: (() => {
        const b = { e: [-25, 10, -20], c: 60 };
        const rep = dret({ ...b, h: [0, 5, 0] });
        const a = dret({ ...b, hE: [85, 4, 0], gE: 90, tE: -10, hD: [0, 4, 0], gD: 4, pla: { D: 0, E: null }, anc: 'peusD' });
        return [[rep, 0.8, 0.1], [a, 0.9, 0.3], [rep, 0.8, 0.1], [g.POSA.mira(a), 0.9, 0.3]];
      })(),
      cinta: { punts: ['turmFE', 'turmFD', 'turmRD', 'turmRE'], tancada: true, folgat: 1.0 },
      vista: { az: 55 },
    },
    {
      id: 'extensio-genoll', cat: 'forca', zona: 'cames', material: 'cinta', ancora: true, mode: 'reps', reps: 12, costats: true,
      nom: ['Extensió de genoll a la cadira', 'Extensión de rodilla en la silla', 'Extension du genou sur une chaise', 'Seated knee extension'],
      passos: ['Assegut en una cadira, amb la cinta lligada a la pota de darrere (o a baix de la porta) i al turmell. Estira el genoll fins que la cama quedi recta i baixa-la a poc a poc.',
        'Sentado en una silla, con la banda atada a la pata de atrás (o abajo de la puerta) y al tobillo. Estira la rodilla hasta que la pierna quede recta y bájala despacio.',
        'Assis sur une chaise, élastique attaché au pied arrière de la chaise (ou en bas de la porte) et à la cheville. Tends le genou jusqu\'à avoir la jambe droite, puis redescends lentement.',
        'Sitting on a chair, with the band tied to the back leg of the chair (or low on the door) and around your ankle. Straighten your knee until your leg is straight, then lower it slowly.'],
      consell: ['Aguanta un segon amb la cama recta i la punta del peu amunt.', 'Aguanta un segundo con la pierna recta y la punta del pie hacia arriba.', 'Tiens une seconde jambe tendue, pointe du pied vers le haut.', 'Hold for a second with your leg straight and toes pulled up.'],
      seq: (() => {
        const b = { h: [88, 7, 0], hD: [88, 7, 0], gD: 88, e: [10, 14, 0], c: 40, anc: 'peusD' };
        return [[P({ ...b, hE: [88, 7, 0], gE: 88, pla: true }), 1.1, 0.2], [P({ ...b, hE: [86, 7, 0], gE: 6, tE: 15, pla: { D: 0, E: null } }), 1.0, 0.8]];
      })(),
      cinta: { punts: ['turmRE', 'porta'], folgat: 0.95 },
      porta: { z: -0.9, gir: 0, alt: 0.15 },
      cadira: { sota: true, postura: 0 },
      vista: { az: 80, el: 14 },
    },
    {
      id: 'rem-assegut', cat: 'forca', zona: 'esquena', material: 'cinta', mode: 'reps', reps: 12, estoreta: true,
      nom: ['Rem assegut', 'Remo sentado', 'Rowing assis', 'Seated row'],
      passos: ['Assegut a terra amb les cames estirades, passa la cinta per sota les plantes dels peus i agafa\'n els extrems. Estira portant els colzes enrere, enganxats al cos, i torna a poc a poc.',
        'Sentado en el suelo con las piernas estiradas, pasa la banda por debajo de las plantas de los pies y coge los extremos. Tira llevando los codos hacia atrás, pegados al cuerpo, y vuelve despacio.',
        'Assis au sol jambes tendues, passe l\'élastique sous la plante des pieds et tiens les extrémités. Tire en ramenant les coudes en arrière, près du corps, puis reviens lentement.',
        'Sit on the floor with your legs straight, loop the band under the soles of your feet and hold the ends. Pull your elbows back close to your body, then return slowly.'],
      consell: ['Esquena dreta: si et costa, doblega una mica els genolls.', 'Espalda recta: si te cuesta, dobla un poco las rodillas.', 'Dos droit : si c\'est difficile, plie un peu les genoux.', 'Keep your back straight: bend your knees a little if you need to.'],
      seq: (() => {
        const b = { pla: false, h: [86, 6, 0], g: 8, t: 5, toca: ['cul', 'talons'], anc: 'cul' };
        return [[P({ ...b, e: [74, 10, 0], c: 4, tor: [6, 0, 0] }), 1.2, 0.2], [P({ ...b, e: [-14, 16, 0], c: 105, tor: [-4, 0, 0] }), 1.0, 0.4]];
      })(),
      cinta: { punts: ['maE', 'puntaE', 'puntaD', 'maD'], folgat: 0.98 },
      estoreta: { gir: 0 },
      vista: { az: 75, el: 16 },
    },
    {
      id: 'bessons-cinta', cat: 'forca', zona: 'cames', material: 'cinta', mode: 'reps', reps: 15, costats: true, estoreta: true,
      nom: ['Bessons amb cinta', 'Gemelos con banda', 'Mollets avec élastique', 'Banded calf press'],
      passos: ['Assegut a terra amb una cama estirada. Passa la cinta per la planta del peu i agafa-la amb les dues mans. Empeny la punta del peu endavant contra la cinta i torna a poc a poc.',
        'Sentado en el suelo con una pierna estirada. Pasa la banda por la planta del pie y cógela con las dos manos. Empuja la punta del pie hacia delante contra la banda y vuelve despacio.',
        'Assis au sol, une jambe tendue. Passe l\'élastique sous la plante du pied et tiens-le à deux mains. Pousse la pointe du pied vers l\'avant contre l\'élastique et reviens lentement.',
        'Sit on the floor with one leg straight. Loop the band around the sole of your foot and hold it with both hands. Point your toes forward against the band and return slowly.'],
      consell: ['Només es mou el turmell: el genoll queda quiet.', 'Solo se mueve el tobillo: la rodilla se queda quieta.', 'Seule la cheville bouge : le genou reste immobile.', 'Only your ankle moves: keep your knee still.'],
      seq: (() => {
        const b = { pla: false, hE: [86, 4, 0], gE: 4, hD: [86, 8, 0], gD: 4, tD: 5, e: [40, 14, 0], c: 70, tor: [4, 0, 0], toca: ['cul', 'talons'], anc: 'cul' };
        return [[P({ ...b, tE: 15 }), 1.0, 0.2], [P({ ...b, tE: -40 }), 0.9, 0.4]];
      })(),
      cinta: { punts: ['maE', 'puntaE', 'maD'], folgat: 0.98 },
      estoreta: { gir: 0 },
      vista: { az: 70, el: 16 },
    },
    {
      id: 'turmell-amunt', cat: 'recuperacio', zona: 'cames', material: 'cinta', ancora: true, mode: 'reps', reps: 15, costats: true, estoreta: true,
      nom: ['Punta del peu amunt amb cinta', 'Punta del pie arriba con banda', 'Pointe de pied vers le haut avec élastique', 'Banded ankle dorsiflexion'],
      passos: ['Assegut a terra amb les cames estirades. Cinta lligada davant teu, a baix de la porta (o a la pota d\'un moble), i passada per sobre del peu. Porta la punta del peu cap a tu i torna a poc a poc.',
        'Sentado en el suelo con las piernas estiradas. Banda atada delante de ti, abajo de la puerta (o a la pata de un mueble), y pasada por encima del pie. Lleva la punta del pie hacia ti y vuelve despacio.',
        'Assis au sol jambes tendues. Élastique attaché devant toi, en bas de la porte (ou au pied d\'un meuble), et passé sur le dessus du pied. Ramène la pointe du pied vers toi puis reviens lentement.',
        'Sit on the floor with your legs straight. Tie the band in front of you, low on the door (or to a furniture leg), and loop it over the top of your foot. Pull your toes towards you and return slowly.'],
      consell: ['Va bé per als turmells després d\'una torçada, quan ja no fa mal.', 'Va bien para los tobillos después de un esguince, cuando ya no duele.', 'Utile pour les chevilles après une entorse, quand ça ne fait plus mal.', 'Good for ankles after a sprain, once it no longer hurts.'],
      seq: (() => {
        const b = { pla: false, h: [86, 6, 0], g: 4, tD: 5, e: [-30, 20, 0], c: 10, toca: ['cul', 'talons'], anc: 'cul' };
        return [[P({ ...b, tE: -35 }), 1.0, 0.2], [P({ ...b, tE: 22 }), 0.9, 0.4]];
      })(),
      cinta: { punts: ['peuE', 'porta'], folgat: 0.95 },
      porta: { z: 1.75, gir: 180, alt: 0.1 },
      estoreta: { gir: 0 },
      vista: { az: 70, el: 18, dist: 5 },
    },
    {
      id: 'curl-isquios', cat: 'forca', zona: 'cames', material: 'cinta', ancora: true, mode: 'reps', reps: 12, costats: true, estoreta: true,
      nom: ['Curl d\'isquiotibials amb cinta', 'Curl de isquiotibiales con banda', 'Flexion des ischios avec élastique', 'Banded hamstring curl'],
      passos: ['Estirat de panxa a terra, amb la cinta lligada a baix de la porta (darrere dels peus) i al turmell. Doblega el genoll portant el taló cap al cul i torna a poc a poc.',
        'Tumbado boca abajo, con la banda atada abajo de la puerta (detrás de los pies) y al tobillo. Dobla la rodilla llevando el talón hacia el glúteo y vuelve despacio.',
        'Allongé sur le ventre, élastique attaché en bas de la porte (derrière les pieds) et à la cheville. Plie le genou en ramenant le talon vers les fesses, puis reviens lentement.',
        'Lie on your front with the band tied low on the door (behind your feet) and around your ankle. Bend your knee to bring your heel towards your bottom, then return slowly.'],
      consell: ['Els malucs no s\'aixequen de terra.', 'Las caderas no se levantan del suelo.', 'Les hanches restent au sol.', 'Keep your hips on the floor.'],
      seq: (() => {
        const b = { arrel: [90, 0, 0], pla: false, t: -70, h: [0, 5, 0], e: [160, 40, 0], c: 120, cap: [4, 0, 0], anc: 'panxa', ignora: ['puntes'] };
        return [[P({ ...b, gE: 4, gD: 4 }), 1.1, 0.2], [P({ ...b, gE: 105, tE: -20, gD: 4 }), 1.0, 0.4]];
      })(),
      cinta: { punts: ['turmRE', 'porta'], folgat: 0.95 },
      porta: { z: -1.95, gir: 0, alt: 0.12 },
      estoreta: { gir: 0 },
      vista: { az: 75, el: 16, dist: 5 },
    },
    {
      id: 'isquios-cinta', cat: 'recuperacio', zona: 'cames', material: 'cinta', mode: 'temps', segons: 30, costats: true, estoreta: true,
      nom: ['Estirament d\'isquiotibials amb cinta', 'Estiramiento de isquiotibiales con banda', 'Étirement des ischios avec élastique', 'Banded hamstring stretch'],
      passos: ['Estirat d\'esquena, passa la cinta per la planta d\'un peu i agafa-la amb les dues mans. Puja la cama estirada fins que notis l\'estirament a la part de darrere de la cuixa. L\'altra cama queda a terra.',
        'Tumbado boca arriba, pasa la banda por la planta de un pie y cógela con las dos manos. Sube la pierna estirada hasta notar el estiramiento en la parte de atrás del muslo. La otra pierna se queda en el suelo.',
        'Allongé sur le dos, passe l\'élastique sous la plante d\'un pied et tiens-le à deux mains. Monte la jambe tendue jusqu\'à sentir l\'étirement à l\'arrière de la cuisse. L\'autre jambe reste au sol.',
        'Lie on your back, loop the band around the sole of one foot and hold it with both hands. Raise your straight leg until you feel a stretch at the back of your thigh. Keep the other leg on the floor.'],
      consell: ['Relaxa les espatlles i respira: la cinta fa la feina.', 'Relaja los hombros y respira: la banda hace el trabajo.', 'Détends les épaules et respire : l\'élastique fait le travail.', 'Relax your shoulders and breathe: let the band do the work.'],
      seq: (() => {
        const b = { arrel: [-90, 0, 0], pla: false, hD: [0, 5, 0], gD: 2, tD: 10, tE: 10, gE: 4, e: [40, 12, 0], c: 70, anc: 'esquena' };
        return [[P({ ...b, hE: [62, 4, 0] }), 1.6], [P({ ...b, hE: [74, 4, 0], c: 55 }), 2.4, 3]];
      })(),
      cinta: { punts: ['maE', 'puntaE', 'maD'], folgat: 0.98 },
      estoreta: { gir: 0 },
      vista: { az: 70, el: 24 },
    },
    // ---- estoreta ----
    {
      id: 'flexions-genolls', cat: 'forca', zona: 'pit', material: 'cap', mode: 'reps', reps: 10, estoreta: true,
      nom: ['Flexions amb els genolls a terra', 'Flexiones con las rodillas en el suelo', 'Pompes sur les genoux', 'Knee push-ups'],
      passos: ['Mans a terra una mica més obertes que les espatlles i genolls a terra. Baixa el pit a poc a poc doblegant els colzes, amb el cos recte dels genolls al cap, i torna a pujar.',
        'Manos en el suelo un poco más abiertas que los hombros y rodillas en el suelo. Baja el pecho despacio doblando los codos, con el cuerpo recto de las rodillas a la cabeza, y vuelve a subir.',
        'Mains au sol un peu plus écartées que les épaules, genoux au sol. Descends la poitrine lentement en pliant les coudes, le corps droit des genoux à la tête, puis remonte.',
        'Hands on the floor slightly wider than your shoulders, knees down. Lower your chest slowly by bending your elbows, keeping a straight line from knees to head, then push back up.'],
      consell: ['És la versió fàcil de les flexions: quan en facis 15 seguides, prova les normals.', 'Es la versión fácil de las flexiones: cuando hagas 15 seguidas, prueba las normales.', 'C\'est la version facile des pompes : quand tu en fais 15 d\'affilée, essaie les normales.', 'This is the easy version of push-ups: once you can do 15 in a row, try regular ones.'],
      seq: (() => {
        const b = { pla: false, h: [0, 4, 0], g: 85, t: -40, toca: ['mans', 'genolls'], anc: 'mans', cap: [-8, 0, 0], ignora: ['puntes'] };
        return [[P({ ...b, arrel: [66, 0, 0], e: [90, 18, 0], c: 4 }), 1.0, 0.2], [P({ ...b, arrel: [78, 0, 0], e: [42, 55, 0], c: 75 }), 1.3, 0.15]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 75, el: 14 },
    },
    {
      id: 'planxa-toc', cat: 'forca', zona: 'core', material: 'cap', mode: 'reps', reps: 16, repsVolta: 2, nivell: 2, estoreta: true,
      nom: ['Planxa tocant-se les espatlles', 'Plancha tocándose los hombros', 'Planche avec touche d\'épaule', 'Plank shoulder taps'],
      passos: ['En posició de flexió, amb els braços estirats i els peus una mica oberts. Toca\'t una espatlla amb la mà contrària, torna-la a terra i canvia de mà.',
        'En posición de flexión, con los brazos estirados y los pies un poco abiertos. Tócate un hombro con la mano contraria, vuelve a apoyarla y cambia de mano.',
        'En position de pompe, bras tendus, pieds un peu écartés. Touche une épaule avec la main opposée, repose-la et change de main.',
        'In a push-up position with straight arms and feet slightly apart. Tap one shoulder with the opposite hand, put it back down and switch hands.'],
      consell: ['Que els malucs no es balancegin: panxa tensa.', 'Que las caderas no se balanceen: abdomen apretado.', 'Les hanches ne doivent pas se balancer : ventre gainé.', 'Don\'t let your hips sway: keep your tummy tight.'],
      seq: (() => {
        const b = { pla: false, h: [0, 9, 0], g: 0, t: -8, anc: 'peus', cap: [-8, 0, 0], arrel: [76, 0, 0] };
        const base = P({ ...b, e: [94, 18, 0], c: 4, toca: ['mans', 'puntes'] });
        const toc = P({ ...b, eD: [94, 18, 0], cD: 4, eE: [70, -52, 0], cE: 150, toca: ['mansD', 'puntes'] });
        return [[base, 0.6, 0.1], [toc, 0.6, 0.3], [base, 0.6, 0.1], [g.POSA.mira(toc), 0.6, 0.3]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 60, el: 18 },
    },
    {
      id: 'pont-una-cama', cat: 'forca', zona: 'cames', material: 'cap', mode: 'reps', reps: 10, costats: true, nivell: 2, estoreta: true,
      nom: ['Pont a una cama', 'Puente a una pierna', 'Pont sur une jambe', 'Single-leg glute bridge'],
      passos: ['Estirat d\'esquena amb un peu a terra i l\'altra cama estirada a l\'aire. Puja els malucs empenyent amb el taló de terra i baixa a poc a poc.',
        'Tumbado boca arriba con un pie en el suelo y la otra pierna estirada en el aire. Sube las caderas empujando con el talón del suelo y baja despacio.',
        'Allongé sur le dos, un pied au sol et l\'autre jambe tendue en l\'air. Monte les hanches en poussant sur le talon au sol, puis redescends lentement.',
        'Lie on your back with one foot on the floor and the other leg straight in the air. Lift your hips by pushing through your heel, then lower slowly.'],
      consell: ['Els dos malucs pugen igual, sense torçar-se.', 'Las dos caderas suben igual, sin torcerse.', 'Les deux hanches montent pareil, sans se tordre.', 'Keep both hips level as you lift.'],
      seq: (() => {
        const b = { pla: { D: 0, E: null }, e: [-4, 14, 0], c: 4, gD: 95, gE: 4, tE: 10, toca: ['esquena', 'peusD'], anc: 'peusD' };
        return [[P({ ...b, arrel: [-90, 0, 0], hD: [62, 7, 0], hE: [70, 5, 0] }), 1.2, 0.2], [P({ ...b, arrel: [-70, 0, 0], hD: [6, 7, 0], hE: [8, 5, 0] }), 1.0, 0.6]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 82, el: 14 },
    },
    {
      id: 'patada-ruc', cat: 'forca', zona: 'cames', material: 'cap', mode: 'reps', reps: 12, costats: true, estoreta: true,
      nom: ['Patada de quadrupèdia', 'Patada de cuadrupedia', 'Kick à quatre pattes', 'Donkey kick'],
      passos: ['De quatre grapes, mans sota les espatlles i genolls sota els malucs. Puja una cama enrere amb el genoll doblegat, com si volguessis tocar el sostre amb la planta del peu, i baixa.',
        'A cuatro patas, manos bajo los hombros y rodillas bajo las caderas. Sube una pierna hacia atrás con la rodilla doblada, como si quisieras tocar el techo con la planta del pie, y baja.',
        'À quatre pattes, mains sous les épaules et genoux sous les hanches. Monte une jambe vers l\'arrière genou plié, comme pour toucher le plafond avec la plante du pied, puis redescends.',
        'On all fours, hands under shoulders and knees under hips. Lift one leg back with the knee bent, as if pressing the sole of your foot to the ceiling, then lower.'],
      consell: ['L\'esquena no s\'arqueja: el moviment surt del gluti.', 'La espalda no se arquea: el movimiento sale del glúteo.', 'Le dos ne se creuse pas : le mouvement vient du fessier.', 'Don\'t arch your back: the movement comes from your glute.'],
      seq: [[quadrupedia(), 0.9, 0.2], [quadrupedia({ hE: [-4, 4, 0], gE: 90, tE: 10, toca: ['mans', 'genollsD'] }), 1.0, 0.4]],
      estoreta: { gir: 0 },
      vista: { az: 75, el: 14 },
    },
    {
      id: 'hidrant', cat: 'forca', zona: 'cames', material: 'cap', mode: 'reps', reps: 12, costats: true, estoreta: true,
      nom: ['Hidrant', 'Hidrante', 'Bouche d\'incendie', 'Fire hydrant'],
      passos: ['De quatre grapes. Sense estirar el genoll, obre una cama cap al costat fins que el genoll quedi a l\'alçada del maluc, i baixa a poc a poc.',
        'A cuatro patas. Sin estirar la rodilla, abre una pierna hacia el lado hasta que la rodilla quede a la altura de la cadera, y baja despacio.',
        'À quatre pattes. Sans tendre le genou, ouvre une jambe sur le côté jusqu\'à ce que le genou arrive à hauteur de la hanche, puis redescends lentement.',
        'On all fours. Keeping your knee bent, lift one leg out to the side until your knee is at hip height, then lower slowly.'],
      consell: ['El pes queda repartit i el tronc no es gira.', 'El peso queda repartido y el tronco no se gira.', 'Le poids reste réparti et le buste ne tourne pas.', 'Keep your weight even and don\'t twist your body.'],
      seq: [[quadrupedia(), 0.9, 0.2], [quadrupedia({ hE: [88, 62, 0], gE: 90, toca: ['mans', 'genollsD'] }), 1.0, 0.4]],
      estoreta: { gir: 0 },
      vista: { az: 165, el: 20 },
    },
    {
      id: 'gir-rus', cat: 'forca', zona: 'core', material: 'cap', mode: 'reps', reps: 16, repsVolta: 2, estoreta: true,
      nom: ['Gir rus', 'Giro ruso', 'Rotation russe', 'Russian twist'],
      passos: ['Assegut amb els genolls doblegats i els talons a terra. Tira el tronc una mica enrere amb l\'esquena recta i, amb les mans juntes, gira d\'un costat a l\'altre.',
        'Sentado con las rodillas dobladas y los talones en el suelo. Echa el tronco un poco hacia atrás con la espalda recta y, con las manos juntas, gira de un lado a otro.',
        'Assis genoux pliés, talons au sol. Penche le buste un peu en arrière, dos droit, et tourne d\'un côté à l\'autre, mains jointes.',
        'Sit with your knees bent and heels on the floor. Lean back a little with a straight back and, hands together, twist from side to side.'],
      consell: ['Gira el tronc, no només els braços.', 'Gira el tronco, no solo los brazos.', 'Tourne le buste, pas seulement les bras.', 'Turn your whole upper body, not just your arms.'],
      seq: (() => {
        const b = { arrel: [-32, 0, 0], h: [120, 8, 0], g: 95, pla: false, t: 5, e: [55, -24, 0], c: 55, toca: ['cul', 'talons'], anc: 'cul' };
        const a = P({ ...b, lum: [0, 0, 14], tor: [0, 0, 28], cap: [0, 0, 10] });
        return [[a, 0.8, 0.15], [g.POSA.mira(a), 0.8, 0.15]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 40, el: 22 },
    },
    {
      id: 'tisores', cat: 'forca', zona: 'core', material: 'cap', mode: 'temps', segons: 30, nivell: 2, estoreta: true,
      nom: ['Tisores', 'Tijeras', 'Ciseaux', 'Flutter kicks'],
      passos: ['Estirat d\'esquena amb les mans sota el cul. Aixeca una mica les cames estirades i mou-les amunt i avall alternant, com si nedessis.',
        'Tumbado boca arriba con las manos debajo del culo. Levanta un poco las piernas estiradas y muévelas arriba y abajo alternando, como si nadaras.',
        'Allongé sur le dos, mains sous les fesses. Décolle un peu les jambes tendues et bouge-les de haut en bas en alternant, comme pour nager.',
        'Lie on your back with your hands under your bottom. Lift your straight legs a little and kick them up and down alternately, like swimming.'],
      consell: ['La zona lumbar enganxada a terra. Com més amunt les cames, més fàcil.', 'La zona lumbar pegada al suelo. Cuanto más arriba las piernas, más fácil.', 'Le bas du dos reste collé au sol. Plus les jambes sont hautes, plus c\'est facile.', 'Keep your lower back on the floor. The higher your legs, the easier it is.'],
      seq: (() => {
        const b = { arrel: [-90, 0, 0], pla: false, t: -20, e: [-6, 12, 0], c: 6, g: 4, cap: [10, 0, 0], anc: 'cul' };
        const a = P({ ...b, hE: [42, 4, 0], hD: [18, 4, 0] });
        return [[a, 0.45], [g.POSA.mira(a), 0.45]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 78, el: 14 },
    },
    {
      id: 'abdominal-invers', cat: 'forca', zona: 'core', material: 'cap', mode: 'reps', reps: 12, estoreta: true,
      nom: ['Abdominal invers', 'Abdominal inverso', 'Crunch inversé', 'Reverse crunch'],
      passos: ['Estirat d\'esquena amb els braços a terra i les cames amunt, genolls doblegats. Porta els genolls cap al pit aixecant una mica el cul de terra, i torna a baixar a poc a poc.',
        'Tumbado boca arriba con los brazos en el suelo y las piernas arriba, rodillas dobladas. Lleva las rodillas hacia el pecho levantando un poco el culo del suelo, y vuelve a bajar despacio.',
        'Allongé sur le dos, bras au sol, jambes en l\'air genoux pliés. Ramène les genoux vers la poitrine en décollant un peu les fesses, puis redescends lentement.',
        'Lie on your back, arms on the floor, legs up with knees bent. Bring your knees to your chest, lifting your bottom slightly off the floor, then lower slowly.'],
      consell: ['No agafis impuls: puja i baixa controlant.', 'No cojas impulso: sube y baja controlando.', 'Ne prends pas d\'élan : monte et descends en contrôlant.', 'No swinging: lift and lower with control.'],
      seq: (() => {
        const b = { pla: false, t: 10, e: [-4, 14, 0], c: 4, g: 95, anc: 'esquena' };
        return [[P({ ...b, arrel: [-90, 0, 0], h: [90, 6, 0] }), 1.1, 0.2], [P({ ...b, arrel: [-118, 0, 0], lum: [22, 0, 0], tor: [6, 0, 0], h: [112, 6, 0] }), 1.0, 0.3]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 80, el: 16 },
    },
    {
      id: 'cama-recta', cat: 'forca', zona: 'cames', material: 'cap', mode: 'reps', reps: 10, costats: true, estoreta: true,
      nom: ['Elevació de cama recta', 'Elevación de pierna recta', 'Élévation de jambe tendue', 'Straight leg raise'],
      passos: ['Estirat d\'esquena amb un genoll doblegat i el peu a terra. Amb l\'altra cama ben estirada i la punta del peu amunt, puja-la fins a l\'alçada del genoll doblegat i baixa a poc a poc.',
        'Tumbado boca arriba con una rodilla doblada y el pie en el suelo. Con la otra pierna bien estirada y la punta del pie hacia arriba, súbela hasta la altura de la rodilla doblada y baja despacio.',
        'Allongé sur le dos, un genou plié pied au sol. L\'autre jambe bien tendue, pointe vers le haut : monte-la jusqu\'à hauteur du genou plié, puis redescends lentement.',
        'Lie on your back with one knee bent and that foot on the floor. Keeping the other leg straight with toes pulled up, raise it to the height of the bent knee and lower slowly.'],
      consell: ['Estreny la cuixa abans de pujar perquè el genoll no es doblegui.', 'Aprieta el muslo antes de subir para que la rodilla no se doble.', 'Contracte la cuisse avant de monter pour que le genou ne plie pas.', 'Tighten your thigh before lifting so your knee stays straight.'],
      seq: (() => {
        const b = { arrel: [-90, 0, 0], pla: { D: 0, E: null }, hD: [62, 7, 0], gD: 95, gE: 2, tE: 15, e: [-4, 14, 0], c: 4, toca: ['esquena', 'peusD'], anc: 'esquena' };
        return [[P({ ...b, hE: [2, 5, 0] }), 1.2, 0.2], [P({ ...b, hE: [42, 5, 0] }), 1.2, 0.6]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 75, el: 16 },
    },
    {
      id: 'barca', cat: 'forca', zona: 'core', material: 'cap', mode: 'temps', segons: 20, nivell: 2, estoreta: true,
      nom: ['Barca', 'Barca', 'Bateau', 'Boat hold'],
      passos: ['Assegut, tira el tronc enrere amb l\'esquena recta i aixeca els peus de terra amb els genolls doblegats. Braços estirats endavant. Aguanta en equilibri respirant.',
        'Sentado, echa el tronco hacia atrás con la espalda recta y levanta los pies del suelo con las rodillas dobladas. Brazos estirados hacia delante. Aguanta en equilibrio respirando.',
        'Assis, penche le buste en arrière dos droit et décolle les pieds, genoux pliés. Bras tendus devant. Tiens en équilibre en respirant.',
        'Sitting, lean back with a straight back and lift your feet off the floor with your knees bent. Arms straight out in front. Hold your balance and breathe.'],
      consell: ['Si costa, deixa les puntes dels peus tocant a terra.', 'Si cuesta, deja las puntas de los pies tocando el suelo.', 'Si c\'est trop dur, garde la pointe des pieds au sol.', 'If it\'s too hard, keep your toes touching the floor.'],
      seq: (() => {
        const b = { arrel: [-38, 0, 0], h: [116, 8, 0], g: 80, t: -10, pla: false, e: [62, 12, 0], c: 4, cap: [6, 0, 0], anc: 'cul' };
        return [[P(b), 1.6], [P({ ...b, arrel: [-40, 0, 0], h: [118, 8, 0] }), 1.6]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 78, el: 12 },
    },
    {
      id: 'adductor-costat', cat: 'forca', zona: 'cames', material: 'cap', mode: 'reps', reps: 12, costats: true, estoreta: true,
      nom: ['Elevació de la cama de sota', 'Elevación de la pierna de abajo', 'Élévation de la jambe du dessous', 'Inner thigh lift'],
      passos: ['Estirat de costat, amb la cama de dalt doblegada i el peu a terra davant del genoll de sota. Puja la cama de sota ben estirada uns pams i baixa a poc a poc.',
        'Tumbado de lado, con la pierna de arriba doblada y el pie en el suelo delante de la rodilla de abajo. Sube la pierna de abajo bien estirada unos palmos y baja despacio.',
        'Allongé sur le côté, jambe du dessus pliée, pied au sol devant le genou du dessous. Monte la jambe du dessous bien tendue de quelques centimètres et redescends lentement.',
        'Lie on your side with your top leg bent and that foot on the floor in front of your bottom knee. Lift your straight bottom leg a few inches and lower slowly.'],
      consell: ['Treballa la cara interna de la cuixa: no cal pujar gaire.', 'Trabaja la cara interna del muslo: no hace falta subir mucho.', 'Travaille l\'intérieur de la cuisse : inutile de monter haut.', 'Works the inner thigh: you don\'t need to lift high.'],
      seq: (() => {
        const b = { arrel: [0, 0, -90], pla: false, t: 0, eE: [172, 6, 0], cE: 20, cap: [0, -18, 0], eD: [60, -8, 0], cD: 70, hD: [72, -18, 0], gD: 90, tD: 0, anc: 'cul' };
        return [[P({ ...b, hE: [4, 0, 0], gE: 2 }), 1.0, 0.2], [P({ ...b, hE: [4, -26, 0], gE: 2 }), 0.9, 0.4]];
      })(),
      estoreta: { gir: 90 },
      vista: { az: 0, el: 30 },
    },
    {
      id: 'piriforme', cat: 'recuperacio', zona: 'cames', material: 'cap', mode: 'temps', segons: 30, costats: true, estoreta: true,
      nom: ['Estirament de gluti (figura del 4)', 'Estiramiento de glúteo (figura del 4)', 'Étirement du fessier (figure 4)', 'Figure-four glute stretch'],
      passos: ['Estirat d\'esquena amb els genolls doblegats. Posa el turmell d\'una cama sobre el genoll de l\'altra. Agafa la cuixa de baix amb les mans i porta-la cap al pit fins que notis l\'estirament al gluti.',
        'Tumbado boca arriba con las rodillas dobladas. Pon el tobillo de una pierna sobre la rodilla de la otra. Coge el muslo de abajo con las manos y llévalo hacia el pecho hasta notar el estiramiento en el glúteo.',
        'Allongé sur le dos, genoux pliés. Pose la cheville d\'une jambe sur le genou de l\'autre. Attrape la cuisse du dessous et ramène-la vers la poitrine jusqu\'à sentir l\'étirement dans le fessier.',
        'Lie on your back with knees bent. Rest one ankle on the opposite knee. Hold the lower thigh with your hands and draw it towards your chest until you feel the stretch in your glute.'],
      consell: ['El cap i les espatlles es queden relaxats a terra.', 'La cabeza y los hombros se quedan relajados en el suelo.', 'Tête et épaules restent détendues au sol.', 'Keep your head and shoulders relaxed on the floor.'],
      seq: (() => {
        const b = { arrel: [-90, 0, 0], pla: false, anc: 'esquena', tE: 5, tD: 5 };
        // el turmell de dalt queda sobre el genoll de l'altra cama; a la segona, les mans estiren la cuixa cap al pit
        return [[P({ ...b, hD: [62, 7, 0], gD: 95, pla: { D: 0, E: null }, hE: [106, 7, 60], gE: 110, e: [4, 14, 0], c: 6, toca: ['esquena', 'peusD'] }), 1.6],
          [P({ ...b, hD: [120, 6, 0], gD: 95, hE: [135, 14, 90], gE: 105, tor: [16, 0, 0], lum: [6, 0, 0], cap: [14, 0, 0], eE: [60, -40, 0], cE: 0, eD: [30, 0, 0], cD: 60 }), 2.2, 3]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 40, el: 32 },
    },
    {
      id: 'papallona', cat: 'recuperacio', zona: 'cames', material: 'cap', mode: 'temps', segons: 30, estoreta: true,
      nom: ['Papallona', 'Mariposa', 'Papillon', 'Butterfly stretch'],
      passos: ['Assegut a terra, ajunta les plantes dels peus i deixa caure els genolls cap als costats. Agafa\'t els peus i inclina el tronc endavant amb l\'esquena recta.',
        'Sentado en el suelo, junta las plantas de los pies y deja caer las rodillas hacia los lados. Cógete los pies e inclina el tronco hacia delante con la espalda recta.',
        'Assis au sol, colle les plantes de pieds et laisse tomber les genoux sur les côtés. Tiens tes pieds et penche le buste en avant, dos droit.',
        'Sit on the floor, bring the soles of your feet together and let your knees drop out to the sides. Hold your feet and lean forward with a straight back.'],
      consell: ['No empenyis els genolls: deixa que baixin sols.', 'No empujes las rodillas: deja que bajen solas.', 'Ne pousse pas sur les genoux : laisse-les descendre tout seuls.', 'Don\'t push your knees down: let them drop on their own.'],
      seq: (() => {
        const b = { pla: false, g: 125, t: 0, anc: 'cul' };
        return [[P({ ...b, arrel: [6, 0, 0], h: [62, 52, 58], e: [40, 8, 0], c: 30, cap: [4, 0, 0] }), 1.6], [P({ ...b, arrel: [22, 0, 0], h: [78, 52, 58], e: [52, 8, 0], c: 22, cap: [-8, 0, 0] }), 2.2, 3]];
      })(),
      estoreta: { gir: 0 },
      vista: { az: 30, el: 22 },
    },
    // ======================== ASSEGUTS A LA CADIRA (17/12/2026) ========================
    // Per a qui no pot estar gaire estona dret (gent gran, rehabilitació). La cadira es col·loca sota el cul (cadira.sota).
    {
      id: 'assegut-marxa', mini: 0, cat: 'escalfament', zona: 'cames', material: 'cap', mode: 'temps', segons: 40, repsVolta: 2, assegut: true,
      nom: ['Marxa asseguda', 'Marcha sentado', 'Marche assise', 'Seated march'],
      passos: ['Assegut a la part de davant de la cadira, amb l\'esquena dreta. Puja un genoll i després l\'altre, com si caminessis, i mou els braços.',
        'Sentado en la parte delantera de la silla, con la espalda recta. Sube una rodilla y luego la otra, como si caminaras, y mueve los brazos.',
        'Assis sur l\'avant de la chaise, le dos droit. Monte un genou puis l\'autre, comme en marchant, en balançant les bras.',
        'Sit near the front of the chair with your back straight. Lift one knee and then the other, as if walking, and swing your arms.'],
      consell: ['Respira tranquil: ha de ser un ritme que puguis mantenir parlant.', 'Respira tranquilo: debe ser un ritmo que puedas mantener hablando.', 'Respire calmement : un rythme qui te permet de parler.', 'Breathe easily: keep a pace you could talk at.'],
      seq: (() => {
        const a = SEU({ hE: [116, 7, 4], gE: 96, pla: { D: 0, E: null }, eD: [38, 8, 0], cD: 85, eE: [-22, 10, 0], cE: 70 });
        const mig = SEU({ e: [6, 10, 0], c: 60 });
        return [[a, 0.45, 0.08], [mig, 0.35], [g.POSA.mira(a), 0.45, 0.08], [mig, 0.35]];
      })(),
      cadira: { sota: true, postura: 1 },
      vista: { az: 60, el: 12 },
    },
    {
      id: 'assegut-bracos', cat: 'escalfament', zona: 'espatlles', material: 'cap', mode: 'reps', reps: 10, assegut: true,
      nom: ['Braços amunt asseguts', 'Brazos arriba sentado', 'Bras en l\'air assis', 'Seated arm raises'],
      passos: ['Assegut amb l\'esquena dreta i els peus a terra. Puja els dos braços per davant fins a dalt de tot i baixa\'ls a poc a poc.',
        'Sentado con la espalda recta y los pies en el suelo. Sube los dos brazos por delante hasta arriba del todo y bájalos despacio.',
        'Assis, dos droit et pieds au sol. Monte les deux bras par l\'avant jusqu\'en haut, puis redescends-les lentement.',
        'Sit with your back straight and feet on the floor. Raise both arms in front of you all the way up, then lower them slowly.'],
      consell: ['Agafa aire quan puges i treu-lo quan baixes.', 'Coge aire al subir y suéltalo al bajar.', 'Inspire en montant, expire en descendant.', 'Breathe in as you raise them and out as you lower them.'],
      seq: [[SEU({ e: [168, 14, 0], c: 10, cap: [-8, 0, 0] }), 1.4, 0.3], [SEU({ e: [8, 10, 0], c: 14 }), 1.4, 0.2]],
      cadira: { sota: true },
      vista: { az: 55, el: 10 },
    },
    {
      id: 'assegut-rotacio', cat: 'escalfament', zona: 'esquena', material: 'cap', mode: 'reps', reps: 10, assegut: true,
      nom: ['Gir de tronc assegut', 'Giro de tronco sentado', 'Rotation du buste assis', 'Seated torso twist'],
      passos: ['Assegut, peus a terra i mans davant del pit. Gira el tronc cap a un costat i cap a l\'altre sense moure els genolls.',
        'Sentado, pies en el suelo y manos delante del pecho. Gira el tronco hacia un lado y hacia el otro sin mover las rodillas.',
        'Assis, pieds au sol et mains devant la poitrine. Tourne le buste d\'un côté puis de l\'autre sans bouger les genoux.',
        'Sitting, feet on the floor and hands in front of your chest. Turn your upper body to one side and then the other without moving your knees.'],
      consell: ['Gira fins on et vagi bé, sense forçar.', 'Gira hasta donde te vaya bien, sin forzar.', 'Tourne jusqu\'où c\'est confortable, sans forcer.', 'Turn only as far as feels comfortable.'],
      seq: (() => {
        const b = { e: [72, 22, -82], c: 105 };
        const mig = SEU(b), esq = SEU({ ...b, lum: [0, 0, 16], tor: [0, 0, 24], cap: [0, 0, 14] });
        return [[mig, 0.6], [esq, 0.9, 0.15], [mig, 0.8], [g.POSA.mira(esq), 0.9, 0.15]];
      })(),
      cadira: { sota: true },
      vista: { az: 15, el: 24 },
    },
    {
      id: 'assegut-talons', cat: 'escalfament', zona: 'cames', material: 'cap', mode: 'reps', reps: 15, assegut: true,
      nom: ['Talons i puntes asseguts', 'Talones y puntas sentado', 'Talons et pointes assis', 'Seated heel and toe raises'],
      passos: ['Assegut amb els peus a terra. Aixeca els talons (et quedes de puntetes) i després aixeca les puntes (et quedes sobre els talons).',
        'Sentado con los pies en el suelo. Levanta los talones (te quedas de puntillas) y luego levanta las puntas (te quedas sobre los talones).',
        'Assis, pieds au sol. Lève les talons (sur la pointe des pieds), puis lève les pointes (sur les talons).',
        'Sit with your feet on the floor. Lift your heels (onto your toes), then lift your toes (onto your heels).'],
      consell: ['Va molt bé per a la circulació de les cames.', 'Va muy bien para la circulación de las piernas.', 'Excellent pour la circulation des jambes.', 'Great for the circulation in your legs.'],
      seq: [[SEU({ h: [96, 7, 0], g: 96, t: -32, pla: false }), 0.7, 0.2], [SEU({ h: [86, 7, 0], g: 84, t: 26, pla: false }), 0.8, 0.2]],
      cadira: { sota: true, postura: 1 },
      vista: { az: 75, el: 12, dist: 3.8 },
    },
    {
      id: 'assegut-boxa', cat: 'escalfament', zona: 'braços', material: 'cap', mode: 'temps', segons: 30, repsVolta: 2, assegut: true,
      nom: ['Cops de puny asseguts', 'Puñetazos sentado', 'Coups de poing assis', 'Seated punches'],
      passos: ['Assegut amb l\'esquena dreta. Fes cops de puny endavant, primer amb un braç i després amb l\'altre, a un ritme alegre.',
        'Sentado con la espalda recta. Da puñetazos hacia delante, primero con un brazo y luego con el otro, a un ritmo alegre.',
        'Assis, dos droit. Donne des coups de poing vers l\'avant, un bras puis l\'autre, à un rythme soutenu.',
        'Sit with your back straight. Punch forward with one arm and then the other, at a lively pace.'],
      consell: ['No bloquegis el colze del tot quan estires el braç.', 'No bloquees el codo del todo al estirar el brazo.', 'Ne verrouille pas complètement le coude.', 'Don\'t lock your elbow straight.'],
      seq: (() => {
        const a = SEU({ eE: [86, 4, -10], cE: 8, eD: [36, 26, -20], cD: 128, tor: [0, 0, -10] });
        return [[a, 0.32, 0.05], [g.POSA.mira(a), 0.32, 0.05]];
      })(),
      cadira: { sota: true },
      vista: { az: 40, el: 12 },
    },
    {
      id: 'assegut-genoll', cat: 'forca', zona: 'cames', material: 'cap', mode: 'reps', reps: 10, costats: true, assegut: true,
      nom: ['Estirar el genoll assegut', 'Estirar la rodilla sentado', 'Tendre le genou assis', 'Seated knee straightening'],
      passos: ['Assegut amb l\'esquena recolzada. Estira un genoll fins que la cama quedi recta, aguanta un segon i baixa-la a poc a poc. Després, l\'altra.',
        'Sentado con la espalda apoyada. Estira una rodilla hasta que la pierna quede recta, aguanta un segundo y bájala despacio. Luego, la otra.',
        'Assis, le dos contre le dossier. Tends un genou jusqu\'à avoir la jambe droite, tiens une seconde et redescends lentement. Puis l\'autre.',
        'Sit with your back against the chair. Straighten one knee until your leg is straight, hold for a second and lower it slowly. Then the other.'],
      consell: ['Punta del peu cap amunt quan la cama és recta.', 'Punta del pie hacia arriba cuando la pierna está recta.', 'Pointe du pied vers le haut, jambe tendue.', 'Pull your toes up when your leg is straight.'],
      seq: [[SEU({ hE: [88, 7, 0], gE: 88 }), 1.1, 0.2], [SEU({ hE: [86, 7, 0], gE: 6, tE: 15, pla: { D: 0, E: null } }), 1.0, 0.8]],
      cadira: { sota: true },
      vista: { az: 80, el: 14 },
    },
    {
      id: 'assegut-rem', cat: 'forca', zona: 'esquena', material: 'cinta', ancora: true, mode: 'reps', reps: 12, assegut: true,
      nom: ['Rem assegut a la cadira', 'Remo sentado en la silla', 'Rowing assis sur une chaise', 'Seated chair row'],
      passos: ['Lliga la cinta a la porta a l\'altura del pit, davant teu. Assegut, agafa-la amb els braços estirats i tira cap a tu portant els colzes enrere.',
        'Ata la banda a la puerta a la altura del pecho, delante de ti. Sentado, cógela con los brazos estirados y tira hacia ti llevando los codos atrás.',
        'Attache l\'élastique à la porte à hauteur de poitrine, devant toi. Assis, saisis-le bras tendus et tire vers toi en ramenant les coudes en arrière.',
        'Tie the band to the door at chest height, in front of you. Sitting, hold it with straight arms and pull towards you, bringing your elbows back.'],
      consell: ['Ajunta els omòplats al final i no encongeixis les espatlles.', 'Junta los omóplatos al final y no encojas los hombros.', 'Serre les omoplates à la fin, sans hausser les épaules.', 'Squeeze your shoulder blades together and keep your shoulders down.'],
      seq: [[SEU({ e: [78, 10, 0], c: 4, tor: [4, 0, 0] }), 1.3, 0.2], [SEU({ e: [-12, 18, 0], c: 105, tor: [-6, 0, 0] }), 1.0, 0.4]],
      cinta: { punts: ['maE', 'porta', 'maD'], folgat: 0.98 },
      porta: { z: 1.3, gir: 180, alt: 0.85 },
      cadira: { sota: true },
      vista: { az: 72, dist: 5 },
    },
    {
      id: 'assegut-press', cat: 'forca', zona: 'pit', material: 'cinta', mode: 'reps', reps: 12, assegut: true,
      nom: ['Press de pit assegut', 'Press de pecho sentado', 'Développé poitrine assis', 'Seated chest press'],
      passos: ['Passa la cinta per darrere l\'esquena, per sota dels braços, i agafa-la amb una mà a cada costat. Assegut, empeny les mans endavant fins a estirar els braços i torna a poc a poc.',
        'Pasa la banda por detrás de la espalda, por debajo de los brazos, y cógela con una mano a cada lado. Sentado, empuja las manos hacia delante hasta estirar los brazos y vuelve despacio.',
        'Passe l\'élastique dans ton dos, sous les bras, et tiens-le d\'une main de chaque côté. Assis, pousse les mains vers l\'avant jusqu\'à tendre les bras, puis reviens lentement.',
        'Run the band behind your back, under your arms, and hold one end in each hand. Sitting, push your hands forward until your arms are straight, then come back slowly.'],
      consell: ['No et separis del respatller: es mouen només els braços.', 'No te separes del respaldo: solo se mueven los brazos.', 'Reste contre le dossier : seuls les bras bougent.', 'Keep your back against the chair: only your arms move.'],
      seq: [[SEU({ e: [18, 62, 0], c: 105 }), 1.2, 0.2], [SEU({ e: [84, 12, 0], c: 6 }), 1.0, 0.3]],
      cinta: { punts: ['maE', 'espatlles', 'maD'], folgat: 0.95 },
      cadira: { sota: true },
      vista: { az: 50, el: 14 },
    },
    {
      id: 'assegut-espatlles', cat: 'forca', zona: 'espatlles', material: 'cinta', mode: 'reps', reps: 10, assegut: true,
      nom: ['Press d\'espatlles assegut', 'Press de hombros sentado', 'Développé épaules assis', 'Seated shoulder press'],
      passos: ['Assegut, trepitja la cinta amb els dos peus i agafa-la a l\'altura de les espatlles. Empeny les mans amunt fins a estirar els braços i baixa a poc a poc.',
        'Sentado, pisa la banda con los dos pies y cógela a la altura de los hombros. Empuja las manos hacia arriba hasta estirar los brazos y baja despacio.',
        'Assis, coince l\'élastique sous les deux pieds et tiens-le à hauteur des épaules. Pousse les mains vers le haut jusqu\'à tendre les bras, puis redescends lentement.',
        'Sitting, stand on the band with both feet and hold it at shoulder height. Push your hands up until your arms are straight, then lower them slowly.'],
      consell: ['Esquena recolzada i panxa una mica ferma.', 'Espalda apoyada y abdomen un poco firme.', 'Dos contre le dossier, ventre légèrement gainé.', 'Back against the chair and tummy gently tight.'],
      seq: [[SEU({ e: [30, 78, 0], c: 120 }), 1.1, 0.2], [SEU({ e: [168, 22, 0], c: 10 }), 1.1, 0.3]],
      cinta: { punts: ['maE', 'peuE', 'peuD', 'maD'], sota: true, folgat: 0.97 },
      cadira: { sota: true },
      vista: { az: 40, el: 10 },
    },
    {
      id: 'assegut-isquios', cat: 'recuperacio', zona: 'cames', material: 'cap', mode: 'temps', segons: 25, costats: true, assegut: true,
      nom: ['Estirament de cama assegut', 'Estiramiento de pierna sentado', 'Étirement de la jambe assis', 'Seated hamstring stretch'],
      passos: ['Assegut a la vora de la cadira, estira una cama endavant amb el taló a terra i la punta amunt. Inclina\'t endavant amb l\'esquena recta fins que notis com estira per darrere la cuixa.',
        'Sentado en el borde de la silla, estira una pierna hacia delante con el talón en el suelo y la punta hacia arriba. Inclínate hacia delante con la espalda recta hasta notar el estiramiento detrás del muslo.',
        'Assis au bord de la chaise, tends une jambe devant toi, talon au sol et pointe vers le haut. Penche-toi en avant, dos droit, jusqu\'à sentir l\'étirement derrière la cuisse.',
        'Sit on the edge of the chair and stretch one leg forward, heel on the floor and toes up. Lean forward with a straight back until you feel the stretch behind your thigh.'],
      consell: ['Estira suau, sense rebots.', 'Estira suave, sin rebotes.', 'Étire en douceur, sans à-coups.', 'Stretch gently, no bouncing.'],
      seq: [[SEU({ hE: [56, 8, 0], gE: 4, tE: 22, pla: { D: 0, E: null }, lum: [16, 0, 0], tor: [14, 0, 0], cap: [-8, 0, 0], e: [42, 12, 0], c: 14 }), 2.0, 2.0]],
      cadira: { sota: true },
      vista: { az: 80, el: 12 },
    },
    {
      id: 'assegut-lateral', cat: 'recuperacio', zona: 'esquena', material: 'cap', mode: 'temps', segons: 20, costats: true, assegut: true,
      nom: ['Estirament lateral assegut', 'Estiramiento lateral sentado', 'Étirement latéral assis', 'Seated side stretch'],
      passos: ['Assegut amb els peus a terra. Puja un braç per sobre del cap i inclina\'t cap a l\'altre costat. L\'altra mà descansa sobre la cadira.',
        'Sentado con los pies en el suelo. Sube un brazo por encima de la cabeza e inclínate hacia el otro lado. La otra mano descansa sobre la silla.',
        'Assis, pieds au sol. Monte un bras au-dessus de la tête et penche-toi de l\'autre côté. L\'autre main repose sur la chaise.',
        'Sit with your feet on the floor. Raise one arm over your head and lean to the other side. Rest your other hand on the chair.'],
      consell: ['Els dos glutis es queden recolzats a la cadira.', 'Los dos glúteos se quedan apoyados en la silla.', 'Les deux fessiers restent sur la chaise.', 'Keep both sides of your bottom on the chair.'],
      seq: [[SEU({ eD: [168, 12, 0], cD: 24, eE: [6, 22, 0], cE: 20, lum: [0, 10, 0], tor: [0, 16, 0], cap: [0, 6, 0] }), 2.0, 2.0]],
      cadira: { sota: true },
      vista: { az: 10, el: 12 },
    },
    {
      // 19/12/2026: cercles amb el colze doblegat (les puntes dels dits a les espatlles), com els demana l'usuari a l'escalfament
      id: 'colzes-cercles-enrere', cat: 'escalfament', zona: 'espatlles', material: 'cap', mode: 'reps', reps: 10, lineal: true,
      nom: ['Cercles de braços amb el colze doblegat, enrere', 'Círculos de brazos con el codo doblado, hacia atrás', 'Cercles de bras coudes pliés, vers l\'arrière', 'Bent-elbow arm circles, backward'],
      passos: ['Doblega els colzes i posa les puntes dels dits a les espatlles. Fes cercles amb els colzes: amunt per davant i avall per darrere.',
        'Dobla los codos y pon la punta de los dedos en los hombros. Haz círculos con los codos: arriba por delante y abajo por detrás.',
        'Plie les coudes et pose le bout des doigts sur les épaules. Fais des cercles avec les coudes : vers le haut par l\'avant et vers le bas par l\'arrière.',
        'Bend your elbows and put your fingertips on your shoulders. Circle your elbows: up in front and down behind.'],
      consell: ['Cercles grans i a poc a poc, sense aixecar les espatlles cap a les orelles.', 'Círculos grandes y despacio, sin subir los hombros hacia las orejas.',
        'De grands cercles lents, sans monter les épaules vers les oreilles.', 'Big, slow circles without shrugging your shoulders up to your ears.'],
      seq: Array.from({ length: 9 }, (_, i) => {
        const a = i * Math.PI / 4;
        return [dret({ e: [20 + 40 * Math.cos(a), 72 + 22 * Math.sin(a), 25], c: 162 }), i ? 0.24 : 0.001];
      }),
      vista: { az: 35, el: 10 },
    },
    // ======================== 19/12/2026: MÉS FORÇA SENSE MATERIAL ========================
    {
      id: 'esquat', cat: 'forca', zona: 'cames', material: 'cap', mode: 'reps', reps: 12,
      nom: ['Esquat', 'Sentadilla', 'Squat', 'Squat'],
      passos: ['Peus a l\'amplada de les espatlles. Baixa com si t\'asseguessis en una cadira, amb els braços endavant, i torna a pujar empenyent amb els talons.',
        'Pies a la anchura de los hombros. Baja como si te sentaras en una silla, con los brazos hacia delante, y vuelve a subir empujando con los talones.',
        'Pieds écartés de la largeur des épaules. Descends comme pour t\'asseoir sur une chaise, bras devant, puis remonte en poussant sur les talons.',
        'Feet shoulder-width apart. Sit back as if onto a chair with your arms forward, then push through your heels to stand up.'],
      consell: ['L\'esquena recta i els genolls en la direcció de les puntes dels peus.', 'La espalda recta y las rodillas en la dirección de las puntas de los pies.', 'Dos droit et genoux dans l\'axe des pointes de pieds.', 'Keep your back straight and your knees in line with your toes.'],
      seq: (() => {
        const dalt = esquat(0, { e: [10, 10, 0], c: 10 }), baix = esquat(0.75, { e: [88, 10, 0], c: 5 });
        return [[dalt, 1.1, 0.2], [baix, 1.3, 0.3]];
      })(),
      vista: { az: 62 },
    },
    {
      id: 'esquat-sumo', cat: 'forca', zona: 'cames', material: 'cap', mode: 'reps', reps: 12,
      nom: ['Esquat de sumo', 'Sentadilla sumo', 'Squat sumo', 'Sumo squat'],
      passos: ['Peus ben separats i puntes cap a fora. Baixa amb l\'esquena dreta i els genolls oberts, i torna a pujar.',
        'Pies bien separados y puntas hacia fuera. Baja con la espalda recta y las rodillas abiertas, y vuelve a subir.',
        'Pieds bien écartés, pointes vers l\'extérieur. Descends dos droit, genoux ouverts, puis remonte.',
        'Feet wide and toes turned out. Lower down with a straight back and knees pushed out, then stand up.'],
      consell: ['Treballa sobretot la part de dins de les cuixes i els glutis.', 'Trabaja sobre todo la parte interior de los muslos y los glúteos.', 'Travaille surtout l\'intérieur des cuisses et les fessiers.', 'It mainly works your inner thighs and glutes.'],
      seq: (() => {
        const mk = (f) => dret({ arrel: [4 + 10 * f, 0, 0], cap: [-6 * f, 0, 0], h: [6 + 72 * f, 24 + 6 * f, 30], g: 6 + 84 * f, e: [30, 12, -40], c: 95 });
        return [[mk(0), 1.1, 0.2], [mk(1), 1.3, 0.3]];
      })(),
      vista: { az: 25 },
    },
    {
      id: 'zancada-enrere', cat: 'forca', zona: 'cames', material: 'cap', mode: 'reps', reps: 10, costats: true,
      nom: ['Zancada enrere', 'Zancada hacia atrás', 'Fente arrière', 'Reverse lunge'],
      passos: ['Dret amb les mans a la cintura. Fes una passa llarga enrere i baixa fins que el genoll de darrere gairebé toqui a terra. Torna a ajuntar els peus.',
        'De pie con las manos en la cintura. Da un paso largo hacia atrás y baja hasta que la rodilla de detrás casi toque el suelo. Vuelve a juntar los pies.',
        'Debout, mains sur les hanches. Fais un grand pas en arrière et descends jusqu\'à ce que le genou arrière frôle le sol. Ramène le pied.',
        'Stand with your hands on your hips. Take a long step back and lower until your back knee nearly touches the floor. Bring your feet together again.'],
      consell: ['És més fàcil per als genolls que la zancada endavant.', 'Es más fácil para las rodillas que la zancada hacia delante.', 'C\'est plus doux pour les genoux que la fente avant.', 'It\'s easier on the knees than a forward lunge.'],
      seq: (() => {
        const b = { e: [-18, 40, -72], c: 92, anc: 'peusE' };
        const fa = camaI(0.32, 0.5), fd = camaI(-0.34, 0.43);
        return [[dret(b), 1.0, 0.2], [dret({ ...b, hE: [fa.h, 4, 4], gE: fa.g, hD: [fd.h, 4, 0], gD: fd.g, pla: { E: 0, D: 42 } }), 1.2, 0.2]];
      })(),
      vista: { az: 80 },
    },
    {
      id: 'puntetes', cat: 'forca', zona: 'cames', material: 'cap', mode: 'reps', reps: 15,
      nom: ['Puntetes', 'De puntillas', 'Montées sur pointes', 'Calf raises'],
      passos: ['Dret amb els peus junts. Puja de puntetes tan amunt com puguis, aguanta un segon i baixa a poc a poc.',
        'De pie con los pies juntos. Sube de puntillas tan alto como puedas, aguanta un segundo y baja poco a poco.',
        'Debout, pieds joints. Monte sur la pointe des pieds le plus haut possible, tiens une seconde et redescends lentement.',
        'Stand with your feet together. Rise up on your toes as high as you can, hold for a second and lower slowly.'],
      consell: ['Va bé per a la circulació de les cames.', 'Va bien para la circulación de las piernas.', 'C\'est bon pour la circulation des jambes.', 'Good for the circulation in your legs.'],
      seq: [[dret({ e: [2, 10, 0], c: 12 }), 0.9, 0.2], [dret({ e: [2, 10, 0], c: 12, pla: false, t: -45 }), 0.9, 0.8]],
      vista: { az: 80, el: 6 },
    },
    {
      id: 'cama-lateral-dret', cat: 'forca', zona: 'cames', material: 'cap', mode: 'reps', reps: 12, costats: true,
      nom: ['Cama al costat, dret', 'Pierna al lado, de pie', 'Jambe sur le côté, debout', 'Standing side leg raise'],
      passos: ['Dret amb les mans a la cintura. Aixeca una cama cap al costat sense girar el peu i baixa-la a poc a poc.',
        'De pie con las manos en la cintura. Levanta una pierna hacia el lado sin girar el pie y bájala poco a poco.',
        'Debout, mains sur les hanches. Lève une jambe sur le côté sans tourner le pied, puis redescends doucement.',
        'Stand with your hands on your hips. Lift one leg out to the side without turning your foot, then lower it slowly.'],
      consell: ['No inclinis el cos cap a l\'altre costat.', 'No inclines el cuerpo hacia el otro lado.', 'Ne penche pas le buste de l\'autre côté.', 'Don\'t lean your body to the other side.'],
      seq: (() => {
        const b = { e: [-18, 40, -72], c: 92, anc: 'peusD' };
        return [[dret(b), 1.0, 0.2], [dret({ ...b, hE: [2, 34, 0], gE: 4, lum: [0, -4, 0], pla: { D: 0, E: null } }), 0.9, 0.4]];
      })(),
      vista: { az: 10 },
    },
    {
      id: 'patada-enrere-dret', cat: 'forca', zona: 'cames', material: 'cap', mode: 'reps', reps: 12, costats: true,
      nom: ['Patada enrere, dret', 'Patada hacia atrás, de pie', 'Coup de pied arrière, debout', 'Standing kickback'],
      passos: ['Dret amb les mans a la cintura i el cos una mica endavant. Porta una cama estirada enrere, prement el gluti, i torna-la al seu lloc.',
        'De pie con las manos en la cintura y el cuerpo un poco hacia delante. Lleva una pierna estirada hacia atrás, apretando el glúteo, y vuelve.',
        'Debout, mains sur les hanches, buste un peu penché. Tends une jambe vers l\'arrière en serrant le fessier, puis reviens.',
        'Stand with your hands on your hips, leaning slightly forward. Push one straight leg back, squeezing your glute, then return.'],
      consell: ['No arquegis l\'esquena: el moviment és petit.', 'No arquees la espalda: el movimiento es pequeño.', 'Ne cambre pas le dos : le mouvement est petit.', 'Don\'t arch your back: it\'s a small movement.'],
      seq: (() => {
        const b = { e: [-18, 40, -72], c: 92, arrel: [10, 0, 0], hD: [10, 4, 0], gD: 4, anc: 'peusD' };
        return [[dret({ ...b, hE: [12, 4, 0], gE: 8 }), 1.0, 0.2], [dret({ ...b, hE: [-18, 4, 0], gE: 12, pla: { D: 0, E: null } }), 0.9, 0.4]];
      })(),
      vista: { az: 85 },
    },
    {
      id: 'genoll-colze', cat: 'forca', zona: 'core', material: 'cap', mode: 'reps', reps: 10, repsVolta: 2,
      nom: ['Genoll al colze, dret', 'Rodilla al codo, de pie', 'Genou au coude, debout', 'Standing knee to elbow'],
      passos: ['Dret amb les mans al clatell. Puja un genoll i porta-hi el colze contrari girant el tronc. Després, l\'altre costat.',
        'De pie con las manos en la nuca. Sube una rodilla y llévale el codo contrario girando el tronco. Después, el otro lado.',
        'Debout, mains derrière la tête. Monte un genou et amène le coude opposé en tournant le buste. Puis l\'autre côté.',
        'Stand with your hands behind your head. Lift one knee and bring the opposite elbow to it, twisting your trunk. Then switch sides.'],
      consell: ['Abdominals sense estirar-te a terra. No estiris el coll amb les mans.', 'Abdominales sin tumbarte en el suelo. No tires del cuello con las manos.', 'Des abdos sans aller au sol. Ne tire pas sur la nuque.', 'Abs without getting on the floor. Don\'t pull on your neck.'],
      seq: (() => {
        const b = { e: [130, 55, -60], c: 125, anc: 'peusD' };
        const mig = dret({ ...b, anc: 'peus' });
        const a = dret({ ...b, hE: [96, 4, 0], gE: 100, lum: [16, 0, 14], tor: [20, 0, 30], cap: [8, 0, 8], pla: { D: 0, E: null } });
        return [[mig, 0.6, 0.1], [a, 0.6, 0.2], [mig, 0.6, 0.1], [g.POSA.mira(a), 0.6, 0.2]];
      })(),
      vista: { az: 30 },
    },
    {
      id: 'boxa', cat: 'forca', zona: 'braços', material: 'cap', mode: 'temps', segons: 30, repsVolta: 2,
      nom: ['Cops de boxa a l\'aire', 'Golpes de boxeo al aire', 'Coups de boxe dans le vide', 'Shadow boxing'],
      passos: ['Cames una mica doblegades i punys davant la cara. Llança cops endavant, un braç i l\'altre, girant una mica el tronc.',
        'Piernas un poco dobladas y puños delante de la cara. Lanza golpes hacia delante, un brazo y el otro, girando un poco el tronco.',
        'Jambes légèrement fléchies, poings devant le visage. Lance des coups vers l\'avant, un bras puis l\'autre, en tournant un peu le buste.',
        'Knees slightly bent and fists in front of your face. Punch forward, one arm then the other, turning your trunk a little.'],
      consell: ['No estiris el colze del tot de cop. Respira a cada cop.', 'No estires el codo del todo de golpe. Respira en cada golpe.', 'Ne verrouille pas le coude d\'un coup. Respire à chaque coup.', 'Don\'t snap your elbow straight. Breathe out on each punch.'],
      seq: (() => {
        const a = dret({ eE: [86, 4, -10], cE: 8, eD: [36, 26, -20], cD: 128, tor: [0, 0, -12], h: [12, 9, 6], g: 16 });
        return [[a, 0.32, 0.05], [g.POSA.mira(a), 0.32, 0.05]];
      })(),
      vista: { az: 40 },
    },
    {
      id: 'equilibri', cat: 'forca', zona: 'cames', material: 'cap', mode: 'temps', segons: 20, costats: true,
      nom: ['Equilibri a una cama', 'Equilibrio a una pierna', 'Équilibre sur une jambe', 'Single-leg balance'],
      passos: ['Aixeca un genoll fins a l\'altura del maluc i aguanta l\'equilibri amb els braços oberts. Després, l\'altra cama.',
        'Levanta una rodilla hasta la altura de la cadera y aguanta el equilibrio con los brazos abiertos. Después, la otra pierna.',
        'Lève un genou à hauteur de hanche et garde l\'équilibre, bras ouverts. Puis l\'autre jambe.',
        'Lift one knee to hip height and hold your balance with your arms out. Then the other leg.'],
      consell: ['Fes-lo a prop d\'una paret o una cadira per si et cal agafar-te. Evita caigudes.', 'Hazlo cerca de una pared o una silla por si necesitas agarrarte. Evita caídas.', 'Fais-le près d\'un mur ou d\'une chaise au cas où. Ça aide à éviter les chutes.', 'Do it near a wall or a chair in case you need to hold on. It helps prevent falls.'],
      seq: (() => {
        const b = { e: [4, 70, 0], c: 10, hE: [72, 4, 0], gE: 88, anc: 'peusD', pla: { D: 0, E: null } };
        return [[dret(b), 1.0, 0.6], [dret({ ...b, e: [4, 76, 0], lum: [0, 2, 0] }), 1.6, 0.6], [dret({ ...b, lum: [0, -2, 0] }), 1.6, 0.6]];
      })(),
      vista: { az: 40 },
    },
    {
      id: 'bon-dia', cat: 'forca', zona: 'esquena', material: 'cap', mode: 'reps', reps: 10,
      nom: ['Bon dia (inclinar el tronc)', 'Buenos días (inclinar el tronco)', 'Good morning (bascule du buste)', 'Good morning'],
      passos: ['Mans al clatell i genolls una mica doblegats. Inclina el tronc endavant amb l\'esquena recta, portant el cul enrere, i torna a pujar.',
        'Manos en la nuca y rodillas un poco dobladas. Inclina el tronco hacia delante con la espalda recta, llevando el culo atrás, y vuelve a subir.',
        'Mains derrière la tête, genoux un peu fléchis. Bascule le buste en avant, dos droit, en poussant les fesses en arrière, puis remonte.',
        'Hands behind your head and knees slightly bent. Hinge forward with a straight back, pushing your hips back, then come back up.'],
      consell: ['Baixa només fins on puguis tenir l\'esquena recta. Enforteix la zona lumbar.', 'Baja solo hasta donde puedas mantener la espalda recta. Fortalece la zona lumbar.', 'Ne descends que tant que ton dos reste droit. Ça renforce le bas du dos.', 'Only go as low as you can keep your back straight. It strengthens your lower back.'],
      seq: (() => {
        const mk = (incl) => dret({ arrel: [incl, 0, 0], h: [incl + 4, 7, 0], g: 12, e: [130, 55, -60], c: 125, cap: [-incl / 5, 0, 0], anc: 'peus' });
        return [[mk(0), 1.1, 0.2], [mk(62), 1.3, 0.3]];
      })(),
      vista: { az: 85 },
    },
    // ======================== 19/12/2026: FORÇA AMB COSES DE CASA ========================
    {
      id: 'flexions-paret', cat: 'forca', zona: 'pit', material: 'cap', mode: 'reps', reps: 12,
      nom: ['Flexions a la paret', 'Flexiones en la pared', 'Pompes contre le mur', 'Wall push-ups'],
      passos: ['De cara a la paret, a una passa llarga. Mans a la paret a l\'altura del pit. Doblega els colzes fins que el nas gairebé toqui la paret i empeny per tornar.',
        'De cara a la pared, a un paso largo. Manos en la pared a la altura del pecho. Dobla los codos hasta que la nariz casi toque la pared y empuja para volver.',
        'Face au mur, à un grand pas. Mains au mur à hauteur de poitrine. Plie les coudes jusqu\'à ce que le nez frôle le mur, puis pousse.',
        'Face a wall, one long step away. Hands on the wall at chest height. Bend your elbows until your nose nearly touches the wall, then push back.'],
      consell: ['El cos recte com una taula, del cap als talons. Com més lluny els peus, més costa.', 'El cuerpo recto como una tabla, de la cabeza a los talones. Cuanto más lejos los pies, más cuesta.', 'Corps droit comme une planche, de la tête aux talons. Plus les pieds sont loin, plus c\'est dur.', 'Body straight as a plank from head to heels. The further your feet, the harder it is.'],
      seq: (() => {
        const mk = (incl, e, c) => dret({ arrel: [incl, 0, 0], h: [0, 5, 0], g: 2, e, c, cap: [-4, 0, 0], anc: 'peus' });
        return [[mk(16, [74, 14, 0], 4), 1.1, 0.2], [mk(21, [82, 48, 0], 84), 1.3, 0.2]];
      })(),
      paret: {},
      vista: { az: 88, dist: 4.8 },
    },
    {
      id: 'flexions-taula', cat: 'forca', zona: 'pit', material: 'cap', mode: 'reps', reps: 10, nivell: 2,
      nom: ['Flexions a la taula', 'Flexiones en la mesa', 'Pompes sur la table', 'Table push-ups'],
      passos: ['Mans a la vora d\'una taula ben estable i peus enrere, amb el cos recte. Baixa el pit cap a la taula doblegant els colzes i empeny per pujar.',
        'Manos en el borde de una mesa bien estable y pies atrás, con el cuerpo recto. Baja el pecho hacia la mesa doblando los codos y empuja para subir.',
        'Mains au bord d\'une table bien stable, pieds en arrière, corps droit. Descends la poitrine vers la table en pliant les coudes, puis pousse.',
        'Hands on the edge of a sturdy table, feet back and body straight. Lower your chest to the table by bending your elbows, then push up.'],
      consell: ['Més fàcil que a terra i més difícil que a la paret. La taula no ha de moure\'s.', 'Más fácil que en el suelo y más difícil que en la pared. La mesa no se debe mover.', 'Plus facile qu\'au sol, plus dur qu\'au mur. La table ne doit pas bouger.', 'Easier than on the floor, harder than against a wall. Make sure the table can\'t move.'],
      seq: (() => {
        const mk = (incl, e, c) => dret({ arrel: [incl, 0, 0], h: [0, 5, 0], g: 2, e, c, cap: [-8, 0, 0], anc: 'peus' });
        return [[mk(40, [94, 14, 0], 4), 1.1, 0.2], [mk(47, [86, 52, 0], 92), 1.3, 0.2]];
      })(),
      taula: { postura: 0, vora: 0.06 },
      vista: { az: 85, dist: 5 },
    },
    {
      id: 'fons-cadira', cat: 'forca', zona: 'braços', material: 'cap', mode: 'reps', reps: 10, nivell: 2,
      nom: ['Fons de tríceps a la cadira', 'Fondos de tríceps en la silla', 'Dips sur une chaise', 'Chair dips'],
      passos: ['D\'esquena a una cadira, mans a la vora del seient i peus endavant. Baixa el cul doblegant els colzes cap enrere i torna a pujar estirant els braços.',
        'De espaldas a una silla, manos en el borde del asiento y pies hacia delante. Baja el culo doblando los codos hacia atrás y vuelve a subir estirando los brazos.',
        'Dos à une chaise, mains au bord de l\'assise, pieds devant. Descends les fesses en pliant les coudes vers l\'arrière, puis remonte en tendant les bras.',
        'Back to a chair, hands on the edge of the seat and feet forward. Lower your hips by bending your elbows back, then push up by straightening your arms.'],
      consell: ['La cadira contra la paret. Si et molesta l\'espatlla, baixa menys.', 'La silla contra la pared. Si te molesta el hombro, baja menos.', 'Chaise contre le mur. Si l\'épaule gêne, descends moins.', 'Put the chair against a wall. If your shoulder hurts, don\'t go as low.'],
      seq: (() => {
        const dalt = dret({ h: [88, 8, 0], g: 88, e: [-16, 10, 0], c: 4, mE: [-70, 0], mD: [-70, 0], anc: 'peus' });
        const baix = dret({ h: [96, 8, 0], g: 118, e: [-58, 12, 0], c: 88, mE: [-70, 0], mD: [-70, 0], anc: 'peus' });
        return [[dalt, 1.1, 0.2], [baix, 1.3, 0.2]];
      })(),
      cadira: { mans: true, postura: 0 },
      vista: { az: 80, dist: 4.6 },
    },
    {
      id: 'cadira-paret', cat: 'forca', zona: 'cames', material: 'cap', mode: 'temps', segons: 30, nivell: 2,
      nom: ['Cadira a la paret', 'Sentadilla en la pared', 'Chaise contre le mur', 'Wall sit'],
      passos: ['Esquena recolzada a la paret. Baixa lliscant fins que els genolls facin un angle recte, com si seguessis en una cadira, i aguanta.',
        'Espalda apoyada en la pared. Baja deslizando hasta que las rodillas formen un ángulo recto, como si estuvieras sentado en una silla, y aguanta.',
        'Dos contre le mur. Glisse vers le bas jusqu\'à ce que les genoux fassent un angle droit, comme assis sur une chaise, et tiens.',
        'Lean your back against a wall. Slide down until your knees are at a right angle, as if sitting on a chair, and hold.'],
      consell: ['Si costa massa, no baixis tant. Respira tota l\'estona.', 'Si cuesta demasiado, no bajes tanto. Respira todo el rato.', 'Si c\'est trop dur, descends moins. Respire tout le temps.', 'If it\'s too hard, don\'t go as low. Keep breathing.'],
      seq: (() => {
        const mk = (cap) => dret({ h: [86, 9, 4], g: 86, e: [44, 10, 0], c: 40, cap: [cap, 0, 0], anc: 'peus' });
        return [[mk(0), 1.4, 1.2], [mk(-3), 1.4, 1.2]];
      })(),
      paret: { lloc: 'esquena' },
      vista: { az: 80, dist: 4.6 },
    },
    {
      id: 'puntetes-cadira', cat: 'forca', zona: 'cames', material: 'cap', mode: 'reps', reps: 15,
      nom: ['Puntetes agafat a la cadira', 'De puntillas agarrado a la silla', 'Pointes en tenant une chaise', 'Calf raises holding a chair'],
      passos: ['Dret darrere d\'una cadira, amb les mans al respatller. Puja de puntetes, aguanta un segon i baixa a poc a poc.',
        'De pie detrás de una silla, con las manos en el respaldo. Sube de puntillas, aguanta un segundo y baja poco a poco.',
        'Debout derrière une chaise, mains sur le dossier. Monte sur la pointe des pieds, tiens une seconde et redescends lentement.',
        'Stand behind a chair with your hands on the backrest. Rise onto your toes, hold for a second and lower slowly.'],
      consell: ['La cadira és només per l\'equilibri: no t\'hi pengis.', 'La silla es solo para el equilibrio: no te cuelgues de ella.', 'La chaise sert juste à l\'équilibre : ne t\'y suspends pas.', 'The chair is just for balance: don\'t lean your weight on it.'],
      seq: [[dret({ e: [24, 12, 0], c: 12 }), 0.9, 0.2], [dret({ e: [20, 12, 0], c: 22, pla: false, t: -45 }), 0.9, 0.8]],
      cadira: { respatller: true, postura: 0 },
      vista: { az: 75, el: 8 },
    },
    {
      id: 'cama-lateral-cadira', cat: 'forca', zona: 'cames', material: 'cap', mode: 'reps', reps: 12, costats: true,
      nom: ['Cama al costat agafat a la cadira', 'Pierna al lado agarrado a la silla', 'Jambe sur le côté avec une chaise', 'Side leg raise holding a chair'],
      passos: ['Dret darrere d\'una cadira, amb les mans al respatller. Aixeca una cama cap al costat, amb el peu mirant endavant, i baixa-la a poc a poc.',
        'De pie detrás de una silla, con las manos en el respaldo. Levanta una pierna hacia el lado, con el pie mirando hacia delante, y bájala poco a poco.',
        'Debout derrière une chaise, mains sur le dossier. Lève une jambe sur le côté, pied vers l\'avant, puis redescends doucement.',
        'Stand behind a chair with your hands on the backrest. Lift one leg to the side, foot facing forward, then lower it slowly.'],
      consell: ['Bo per als malucs i l\'equilibri. El tronc queda dret.', 'Bueno para las caderas y el equilibrio. El tronco se queda recto.', 'Bon pour les hanches et l\'équilibre. Le buste reste droit.', 'Good for your hips and balance. Keep your trunk upright.'],
      seq: (() => {
        const b = { e: [24, 12, 0], c: 12, anc: 'peusD' };
        return [[dret(b), 1.0, 0.2], [dret({ ...b, hE: [2, 34, 0], gE: 4, lum: [0, -4, 0], pla: { D: 0, E: null } }), 0.9, 0.4]];
      })(),
      cadira: { respatller: true, postura: 0 },
      vista: { az: 20 },
    },
    {
      id: 'curl-ampolles', cat: 'forca', zona: 'braços', material: 'cap', mode: 'reps', reps: 12, ampolles: true,
      nom: ['Bíceps amb ampolles d\'aigua', 'Bíceps con botellas de agua', 'Biceps avec des bouteilles d\'eau', 'Bicep curls with water bottles'],
      passos: ['Una ampolla plena a cada mà, braços avall i colzes enganxats al cos. Puja les ampolles doblegant els colzes i baixa-les a poc a poc.',
        'Una botella llena en cada mano, brazos abajo y codos pegados al cuerpo. Sube las botellas doblando los codos y bájalas poco a poco.',
        'Une bouteille pleine dans chaque main, bras le long du corps, coudes collés. Monte les bouteilles en pliant les coudes, puis redescends lentement.',
        'A full bottle in each hand, arms down and elbows close to your body. Curl the bottles up by bending your elbows, then lower slowly.'],
      consell: ['Ampolles de mig litre o d\'un litre, o bé paquets d\'arròs.', 'Botellas de medio litro o de un litro, o paquetes de arroz.', 'Des bouteilles d\'un demi-litre ou d\'un litre, ou des paquets de riz.', 'Half-litre or one-litre bottles, or bags of rice.'],
      seq: [[dret({ e: [4, 9, 0], c: 8, h: [0, 6, 0] }), 1.2, 0.2], [dret({ e: [10, 9, 0], c: 140, h: [0, 6, 0] }), 1.0, 0.2]],
      vista: { az: 60 },
    },
    {
      id: 'press-ampolles', cat: 'forca', zona: 'espatlles', material: 'cap', mode: 'reps', reps: 10, ampolles: true,
      nom: ['Press d\'espatlles amb ampolles', 'Press de hombros con botellas', 'Développé épaules avec des bouteilles', 'Shoulder press with bottles'],
      passos: ['Una ampolla a cada mà a l\'altura de les espatlles, colzes avall. Empeny les ampolles amunt fins a estirar els braços i baixa-les a poc a poc.',
        'Una botella en cada mano a la altura de los hombros, codos abajo. Empuja las botellas hacia arriba hasta estirar los brazos y bájalas poco a poco.',
        'Une bouteille dans chaque main à hauteur d\'épaules, coudes vers le bas. Pousse vers le haut jusqu\'à tendre les bras, puis redescends lentement.',
        'A bottle in each hand at shoulder height, elbows down. Press them up until your arms are straight, then lower slowly.'],
      consell: ['No arquegis l\'esquena: estreny la panxa.', 'No arquees la espalda: aprieta la barriga.', 'Ne cambre pas le dos : serre le ventre.', 'Don\'t arch your back: tighten your tummy.'],
      seq: [[dret({ e: [12, 78, 82], c: 100, h: [0, 7, 0] }), 1.2, 0.2], [dret({ e: [12, 165, 82], c: 8, h: [0, 7, 0] }), 1.0, 0.2]],
      vista: { az: 30 },
    },
    {
      id: 'elevacions-ampolles', cat: 'forca', zona: 'espatlles', material: 'cap', mode: 'reps', reps: 10, ampolles: true,
      nom: ['Elevacions laterals amb ampolles', 'Elevaciones laterales con botellas', 'Élévations latérales avec des bouteilles', 'Lateral raises with bottles'],
      passos: ['Una ampolla a cada mà, braços avall. Aixeca els braços pels costats fins a l\'altura de les espatlles, amb els colzes una mica doblegats, i baixa a poc a poc.',
        'Una botella en cada mano, brazos abajo. Levanta los brazos por los lados hasta la altura de los hombros, con los codos un poco doblados, y baja poco a poco.',
        'Une bouteille dans chaque main, bras le long du corps. Lève les bras sur les côtés jusqu\'à hauteur d\'épaules, coudes un peu fléchis, puis redescends.',
        'A bottle in each hand, arms down. Raise your arms out to the sides to shoulder height, elbows slightly bent, then lower slowly.'],
      consell: ['No pugis més amunt de les espatlles ni encongeixis el coll.', 'No subas más arriba de los hombros ni encojas el cuello.', 'Ne monte pas plus haut que les épaules et ne rentre pas le cou.', 'Don\'t go above shoulder height or shrug your neck.'],
      seq: [[dret({ e: [6, 10, 0], c: 14, h: [0, 6, 0] }), 1.2, 0.15], [dret({ e: [10, 84, 0], c: 14, h: [0, 6, 0] }), 1.0, 0.3]],
      vista: { az: 20 },
    },
    {
      id: 'rem-ampolles', cat: 'forca', zona: 'esquena', material: 'cap', mode: 'reps', reps: 12, ampolles: true,
      nom: ['Rem amb ampolles', 'Remo con botellas', 'Rowing avec des bouteilles', 'Bent-over row with bottles'],
      passos: ['Genolls una mica doblegats i tronc inclinat endavant amb l\'esquena recta. Puja les ampolles cap a la cintura, portant els colzes enrere, i baixa-les.',
        'Rodillas un poco dobladas y tronco inclinado hacia delante con la espalda recta. Sube las botellas hacia la cintura, llevando los codos atrás, y bájalas.',
        'Genoux un peu fléchis, buste penché en avant, dos droit. Monte les bouteilles vers la taille en tirant les coudes en arrière, puis redescends.',
        'Knees slightly bent and trunk leaning forward with a straight back. Pull the bottles to your waist, elbows back, then lower them.'],
      consell: ['Estreny les espatlles l\'una cap a l\'altra a dalt de tot.', 'Junta los omóplatos arriba del todo.', 'Serre les omoplates en haut du mouvement.', 'Squeeze your shoulder blades together at the top.'],
      seq: (() => {
        const b = { arrel: [48, 0, 0], h: [50, 6, 0], g: 22, cap: [-16, 0, 0] };
        return [[dret({ ...b, e: [50, 10, 0], c: 6 }), 1.2, 0.2], [dret({ ...b, e: [-6, 18, 0], c: 100 }), 1.0, 0.4]];
      })(),
      vista: { az: 80 },
    },
    // ======================== 19/12/2026: RECUPERACIÓ AMB COSES DE CASA ========================
    {
      id: 'pit-paret', cat: 'recuperacio', zona: 'pit', material: 'cap', mode: 'temps', segons: 25, costats: true,
      nom: ['Estirament de pit a la paret', 'Estiramiento de pecho en la pared', 'Étirement de la poitrine au mur', 'Wall chest stretch'],
      passos: ['De costat a la paret. Posa l\'avantbraç a la paret amb el colze a l\'altura de l\'espatlla i gira el cos cap a l\'altra banda fins que notis el pit estirat.',
        'De lado a la pared. Pon el antebrazo en la pared con el codo a la altura del hombro y gira el cuerpo hacia el otro lado hasta notar el pecho estirado.',
        'De côté contre le mur. Pose l\'avant-bras au mur, coude à hauteur d\'épaule, et tourne le corps de l\'autre côté jusqu\'à sentir la poitrine s\'étirer.',
        'Stand side-on to a wall. Put your forearm on the wall with your elbow at shoulder height and turn your body away until you feel your chest stretch.'],
      consell: ['També es pot fer al marc d\'una porta. No forcis l\'espatlla.', 'También se puede hacer en el marco de una puerta. No fuerces el hombro.', 'Ça marche aussi dans un encadrement de porte. Ne force pas l\'épaule.', 'You can also use a door frame. Don\'t force your shoulder.'],
      seq: (() => {
        const mk = (gir) => dret({ eE: [0, 88, 82], cE: 92, eD: [2, 10, 0], cD: 12, lum: [0, 0, -gir / 2], tor: [0, 0, -gir], cap: [0, 0, -gir / 2] });
        return [[mk(8), 1.4, 0.4], [mk(22), 1.8, 3]];
      })(),
      paret: { lloc: 'ma', ma: 'E' },
      vista: { az: -30 },
    },
    {
      id: 'pujar-esglao', cat: 'forca', zona: 'cames', material: 'cap', mode: 'reps', reps: 10, costats: true,
      nom: ['Pujar a l\'esglaó', 'Subir al escalón', 'Montée sur une marche', 'Step-ups'],
      passos: ['Davant d\'un esglaó baix o del primer graó de l\'escala. Posa-hi un peu sencer, puja empenyent amb aquella cama i aixeca l\'altre genoll. Baixa a poc a poc.',
        'Delante de un escalón bajo o del primer peldaño de la escalera. Pon un pie entero, sube empujando con esa pierna y levanta la otra rodilla. Baja poco a poco.',
        'Devant une marche basse ou la première marche de l\'escalier. Pose tout le pied dessus, monte en poussant sur cette jambe et lève l\'autre genou. Redescends lentement.',
        'Stand in front of a low step or the bottom stair. Put your whole foot on it, push up with that leg and lift the other knee. Step down slowly.'],
      consell: ['Agafa\'t a la barana o a la paret si et cal. Va molt bé per a les cames i l\'equilibri.', 'Agárrate a la barandilla o a la pared si lo necesitas. Va muy bien para las piernas y el equilibrio.', 'Tiens la rampe ou le mur si besoin. Excellent pour les jambes et l\'équilibre.', 'Hold the handrail or a wall if you need to. Great for your legs and balance.'],
      seq: (() => {
        const baix = dret({ e: [6, 10, 0], c: 30, lum: [6, 0, 0], hE: [52, 4, 0], gE: 74, hD: [0, 4, 0], gD: 2, pla: { E: 0, D: 0 }, anc: 'peusE' });
        const dalt = dret({ e: [10, 10, 0], c: 40, hE: [0, 4, 0], gE: 2, hD: [62, 4, 0], gD: 88, pla: { E: 0, D: null }, salt: 0.2, anc: 'peusE' });
        return [[baix, 1.1, 0.2], [dalt, 1.2, 0.3]];
      })(),
      esglao: { sobre: true, peu: 'E', alt: 0.2, postura: 0 },
      vista: { az: 80 },
    },
  ];

  /** El mateix cercle en sentit contrari (espatlles i braços cap endavant). */
  function alReves(id, nou) {
    const ex = EX.find((e) => e.id === id);
    const seq = ex.seq.slice().reverse().map(([p], i) => [p, i ? ex.seq[1][1] : 0.001]);
    EX.splice(EX.indexOf(ex) + 1, 0, { ...ex, ...nou, seq });
  }
  alReves('espatlles-enrere', {
    id: 'espatlles-endavant',
    nom: ['Rodar espatlles endavant', 'Rotar hombros hacia delante', 'Rouler les épaules vers l\'avant', 'Forward shoulder rolls'],
    passos: ['Braços relaxats. Puja les espatlles cap a les orelles, porta-les endavant, baixa-les i torna-les enrere, fent un cercle.',
      'Brazos relajados. Sube los hombros hacia las orejas, llévalos adelante, bájalos y vuelve atrás, haciendo un círculo.',
      'Bras détendus. Monte les épaules vers les oreilles, amène-les vers l\'avant, descends-les puis reviens en arrière, en faisant un cercle.',
      'Arms relaxed. Lift your shoulders to your ears, bring them forward, lower them and draw them back in a circle.'],
  });
  alReves('bracos-enrere', {
    id: 'bracos-endavant',
    nom: ['Molinet de braços endavant', 'Molinillo de brazos hacia delante', 'Moulinets de bras vers l\'avant', 'Forward arm circles'],
    passos: ['Braços estirats. Puja\'ls per darrere, passa\'ls per sobre del cap i baixa\'ls per davant, fent cercles grans.',
      'Brazos estirados. Súbelos por detrás, pásalos por encima de la cabeza y bájalos por delante, haciendo círculos grandes.',
      'Bras tendus. Monte-les par l\'arrière, passe-les au-dessus de la tête et redescends-les par l\'avant, en grands cercles.',
      'Arms straight. Raise them behind you, take them over your head and down in front in big circles.'],
  });

  alReves('colzes-cercles-enrere', {
    id: 'colzes-cercles-endavant',
    nom: ['Cercles de braços amb el colze doblegat, endavant', 'Círculos de brazos con el codo doblado, hacia delante', 'Cercles de bras coudes pliés, vers l\'avant', 'Bent-elbow arm circles, forward'],
    passos: ['Doblega els colzes i posa les puntes dels dits a les espatlles. Fes cercles amb els colzes: amunt per darrere i avall per davant.',
      'Dobla los codos y pon la punta de los dedos en los hombros. Haz círculos con los codos: arriba por detrás y abajo por delante.',
      'Plie les coudes et pose le bout des doigts sur les épaules. Fais des cercles avec les coudes : vers le haut par l\'arrière et vers le bas par l\'avant.',
      'Bend your elbows and put your fingertips on your shoulders. Circle your elbows: up behind and down in front.'],
  });

  const CAT = {
    escalfament: ['Escalfament', 'Calentamiento', 'Échauffement', 'Warm-up'],
    forca: ['Força', 'Fuerza', 'Renforcement', 'Strength'],
    recuperacio: ['Recuperació', 'Recuperación', 'Récupération', 'Recovery'],
  };
  const ZONES = {
    tot: ['Tot el cos', 'Todo el cuerpo', 'Tout le corps', 'Full body'], cames: ['Cames', 'Piernas', 'Jambes', 'Legs'],
    esquena: ['Esquena', 'Espalda', 'Dos', 'Back'], pit: ['Pit', 'Pecho', 'Poitrine', 'Chest'], espatlles: ['Espatlles', 'Hombros', 'Épaules', 'Shoulders'],
    'braços': ['Braços', 'Brazos', 'Bras', 'Arms'], core: ['Abdomen', 'Abdomen', 'Abdos', 'Core'], coll: ['Coll', 'Cuello', 'Cou', 'Neck'],
  };

  /** Versió de l'altre costat: postures girades i porta a l'altra banda. */
  function altreCostat(ex) {
    const q = { ...ex, seq: ex.seq.map(([p, a, b]) => [g.POSA.mira(p), a, b]) };
    if (ex.cinta) q.cinta = { ...ex.cinta, punts: ex.cinta.punts.map((n) => (/[ED]$/.test(n) ? n.slice(0, -1) + (n.endsWith('E') ? 'D' : 'E') : n)) };
    if (ex.porta) q.porta = { ...ex.porta, x: -(ex.porta.x || 0), gir: -(ex.porta.gir || 0), ancX: ex.porta.ancX != null ? -ex.porta.ancX : undefined };
    if (ex.vista) q.vista = { ...ex.vista, az: -(ex.vista.az ?? 30) };
    if (ex.esglao) q.esglao = { ...ex.esglao, peu: ex.esglao.peu === 'D' ? 'E' : 'D' };
    if (ex.paret && ex.paret.ma) q.paret = { ...ex.paret, ma: ex.paret.ma === 'D' ? 'E' : 'D' };
    return q;
  }

  g.EXERCICIS = EX;
  g.EX_PER_ID = Object.fromEntries(EX.map((e) => [e.id, e]));
  g.EX_CAT = CAT; g.EX_ZONES = ZONES; g.EX_ALTRE = altreCostat;
})(typeof window !== 'undefined' ? window : globalThis);
