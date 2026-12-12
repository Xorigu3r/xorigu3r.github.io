// Xoriguer Futbol · catàleg d'exercicis (4 idiomes). L'entrenador en tria i passen a la biblioteca del club,
// on els pot canviar. Els de força són amb el pes del cos (adequats per a futbol base); els de recuperació de
// lesions, sempre amb el vistiplau del metge o del fisioterapeuta.
// [id, tipus, minuts, edat mínima, { ca: [nom, material, descripció], es: [...], fr: [...], en: [...] }]
(function () {
const X = [
// ---------------------------------------------------------------- escalfament
['es1', 'escalfament', 10, 6, {
  ca: ['Escalfament dinàmic', 'Cons', 'Carrera suau entre cons: genolls amunt, talons al cul, passos laterals, obrir i tancar malucs i acceleracions curtes.'],
  es: ['Calentamiento dinámico', 'Conos', 'Carrera suave entre conos: rodillas arriba, talones al glúteo, pasos laterales, abrir y cerrar cadera y aceleraciones cortas.'],
  fr: ['Échauffement dynamique', 'Plots', 'Course légère entre plots : montées de genoux, talons-fesses, pas chassés, ouverture et fermeture de hanche et accélérations courtes.'],
  en: ['Dynamic warm-up', 'Cones', 'Easy running between cones: high knees, heel flicks, side steps, hip openers and closers, and short accelerations.'] }],
['es2', 'escalfament', 10, 6, {
  ca: ['Atrapa la cua', 'Pitralls', 'Cada jugador porta un pitrall a la cintura. Cal robar-ne als altres sense perdre el propi. Rondes d\'un minut.'],
  es: ['Roba la cola', 'Petos', 'Cada jugador lleva un peto en la cintura. Hay que quitárselo a los demás sin perder el propio. Rondas de un minuto.'],
  fr: ['Attrape la queue', 'Chasubles', 'Chaque joueur a une chasuble à la ceinture. Il faut voler celles des autres sans perdre la sienne. Manches d\'une minute.'],
  en: ['Tail tag', 'Bibs', 'Each player tucks a bib into their waistband. Steal the others\' bibs without losing yours. One-minute rounds.'] }],
['es3', 'escalfament', 8, 8, {
  ca: ['Rondo d\'activació 5 contra 2', 'Pilotes, cons', 'Cercle de 10 m. Dos tocs. Qui perd la pilota entra al mig. Comenceu a ritme suau i aneu pujant.'],
  es: ['Rondo de activación 5 contra 2', 'Balones, conos', 'Círculo de 10 m. Dos toques. Quien pierde el balón entra al centro. Empezad suave y subid el ritmo.'],
  fr: ['Toro d\'activation 5 contre 2', 'Ballons, plots', 'Cercle de 10 m. Deux touches. Celui qui perd le ballon va au milieu. Commencez doucement puis accélérez.'],
  en: ['Activation rondo 5 v 2', 'Balls, cones', '10 m circle. Two touches. Whoever loses the ball goes in the middle. Start gently and build the tempo.'] }],
// ---------------------------------------------------------------- tècnica (entrenament)
['te1', 'tecnica', 12, 6, {
  ca: ['Conducció amb canvis de direcció', 'Pilotes, cons', 'Quadrat de 15 m. Conducció lliure; al xiulet, canvi de direcció amb l\'interior, l\'exterior o la planta.'],
  es: ['Conducción con cambios de dirección', 'Balones, conos', 'Cuadrado de 15 m. Conducción libre; al silbato, cambio de dirección con el interior, el exterior o la planta.'],
  fr: ['Conduite avec changements de direction', 'Ballons, plots', 'Carré de 15 m. Conduite libre ; au coup de sifflet, changement de direction intérieur, extérieur ou semelle.'],
  en: ['Dribbling with turns', 'Balls, cones', '15 m square. Free dribbling; on the whistle, turn using the inside, the outside or the sole.'] }],
['te2', 'tecnica', 12, 7, {
  ca: ['Passada en triangle', 'Pilotes, cons', 'Tres cons a 10 m. Passa i segueix la pilota. Control orientat amb la cama lluny del defensa imaginari.'],
  es: ['Pase en triángulo', 'Balones, conos', 'Tres conos a 10 m. Pasa y sigue el balón. Control orientado con la pierna lejos del defensa imaginario.'],
  fr: ['Passes en triangle', 'Ballons, plots', 'Trois plots à 10 m. Passe et suis ton ballon. Contrôle orienté du pied le plus éloigné du défenseur imaginaire.'],
  en: ['Triangle passing', 'Balls, cones', 'Three cones 10 m apart. Pass and follow. Open-body first touch with the foot away from an imaginary defender.'] }],
['te3', 'tecnica', 10, 6, {
  ca: ['Toc de pilota (malabars)', 'Pilotes', 'Cada jugador amb pilota: peu, cuixa i cap. Repte: superar el rècord propi. Els petits poden deixar botar la pilota.'],
  es: ['Toques (malabares)', 'Balones', 'Cada jugador con balón: pie, muslo y cabeza. Reto: superar su propio récord. Los pequeños pueden dejar botar el balón.'],
  fr: ['Jonglerie', 'Ballons', 'Chacun son ballon : pied, cuisse et tête. Défi : battre son propre record. Les plus jeunes peuvent laisser rebondir.'],
  en: ['Keepy-uppy', 'Balls', 'Each player with a ball: foot, thigh and head. Challenge: beat your own record. Younger players may let it bounce.'] }],
['te4', 'tecnica', 15, 8, {
  ca: ['1 contra 1 a porteries petites', 'Pilotes, porteries petites, cons', 'Camp de 15 × 10 m. L\'entrenador passa la pilota i surten dos jugadors. Regat, protecció i finalització.'],
  es: ['1 contra 1 a porterías pequeñas', 'Balones, porterías pequeñas, conos', 'Campo de 15 × 10 m. El entrenador pasa el balón y salen dos jugadores. Regate, protección y finalización.'],
  fr: ['1 contre 1 sur mini-buts', 'Ballons, mini-buts, plots', 'Terrain de 15 × 10 m. L\'éducateur passe le ballon et deux joueurs partent. Dribble, protection et finition.'],
  en: ['1 v 1 to small goals', 'Balls, small goals, cones', '15 × 10 m pitch. The coach plays a ball in and two players go. Dribbling, shielding and finishing.'] }],
['te5', 'tecnica', 12, 9, {
  ca: ['Centrades i rematades', 'Pilotes, porteria, cons', 'Un extrem condueix per la banda i centra; dos davanters ataquen el primer i el segon pal. Canvieu de banda.'],
  es: ['Centros y remates', 'Balones, portería, conos', 'Un extremo conduce por banda y centra; dos delanteros atacan el primer y el segundo palo. Cambiad de banda.'],
  fr: ['Centres et reprises', 'Ballons, but, plots', 'Un ailier conduit sur le côté et centre ; deux attaquants attaquent le premier et le second poteau. Changez de côté.'],
  en: ['Crossing and finishing', 'Balls, goal, cones', 'A winger dribbles down the flank and crosses; two strikers attack the near and far post. Switch sides.'] }],
['te6', 'tecnica', 10, 9, {
  ca: ['Joc de cap', 'Pilotes', 'Per parelles: un llança amb les mans, l\'altre remata de cap amb el front i els ulls oberts. Pilota tova per als petits.'],
  es: ['Juego de cabeza', 'Balones', 'Por parejas: uno lanza con las manos, el otro remata de cabeza con la frente y los ojos abiertos. Balón blando para los pequeños.'],
  fr: ['Jeu de tête', 'Ballons', 'Par deux : l\'un lance à la main, l\'autre reprend de la tête avec le front, les yeux ouverts. Ballon souple pour les petits.'],
  en: ['Heading practice', 'Balls', 'In pairs: one throws, the other heads with the forehead and eyes open. Use a soft ball for younger players.'] }],
// ---------------------------------------------------------------- tàctica
['ta1', 'tactica', 15, 9, {
  ca: ['Sortida de pilota des del porter', 'Pilotes, pitralls, porteria', 'Porter + 4 defenses contra 2 o 3 pressionadors. Obrir els centrals, oferir línia de passada i superar la primera pressió.'],
  es: ['Salida de balón desde el portero', 'Balones, petos, portería', 'Portero + 4 defensas contra 2 o 3 presionadores. Abrir centrales, ofrecer línea de pase y superar la primera presión.'],
  fr: ['Relance depuis le gardien', 'Ballons, chasubles, but', 'Gardien + 4 défenseurs contre 2 ou 3 joueurs au pressing. Écarter les centraux, offrir des solutions et passer la première ligne.'],
  en: ['Playing out from the keeper', 'Balls, bibs, goal', 'Keeper + 4 defenders against 2 or 3 pressers. Split the centre-backs, offer passing lanes and beat the first line.'] }],
['ta2', 'tactica', 15, 10, {
  ca: ['Pressió després de pèrdua', 'Pilotes, pitralls, cons', 'Joc de possessió 5 contra 5. Qui perd la pilota té 5 segons per recuperar-la: si ho aconsegueix, punt doble.'],
  es: ['Presión tras pérdida', 'Balones, petos, conos', 'Juego de posesión 5 contra 5. Quien pierde el balón tiene 5 segundos para recuperarlo: si lo consigue, punto doble.'],
  fr: ['Contre-pressing', 'Ballons, chasubles, plots', 'Conservation à 5 contre 5. L\'équipe qui perd le ballon a 5 secondes pour le récupérer : si elle y arrive, point double.'],
  en: ['Counter-press', 'Balls, bibs, cones', '5 v 5 possession game. The team that loses the ball has 5 seconds to win it back: if it does, double points.'] }],
['ta3', 'tactica', 15, 9, {
  ca: ['Línia defensiva: basculació', 'Cons, pilotes', 'Quatre defenses units per una corda imaginària. L\'entrenador mou la pilota per fora i la línia bascula, tanca i cobreix.'],
  es: ['Línea defensiva: basculación', 'Conos, balones', 'Cuatro defensas unidos por una cuerda imaginaria. El entrenador mueve el balón por fuera y la línea bascula, cierra y cubre.'],
  fr: ['Ligne défensive : coulissement', 'Plots, ballons', 'Quatre défenseurs reliés par une corde imaginaire. L\'éducateur déplace le ballon et la ligne coulisse, ferme et couvre.'],
  en: ['Back line shifting', 'Cones, balls', 'Four defenders joined by an imaginary rope. The coach moves the ball around and the line shifts, closes and covers.'] }],
['ta4', 'tactica', 15, 8, {
  ca: ['Atac per les bandes 2 contra 1', 'Pilotes, porteria, cons', 'Lateral i extrem contra un defensa a la banda: paret, desdoblament o conducció interior i centrada.'],
  es: ['Ataque por banda 2 contra 1', 'Balones, portería, conos', 'Lateral y extremo contra un defensa en la banda: pared, desdoblamiento o conducción interior y centro.'],
  fr: ['Attaque sur le côté 2 contre 1', 'Ballons, but, plots', 'Latéral et ailier contre un défenseur : une-deux, dédoublement ou repiquer dans l\'axe et centrer.'],
  en: ['Wide 2 v 1 attack', 'Balls, goal, cones', 'Full-back and winger against one defender: one-two, overlap, or cut inside and cross.'] }],
['ta5', 'tactica', 12, 10, {
  ca: ['Jugades a pilota aturada', 'Pilotes, porteria, pitralls', 'Córners i faltes: qui marca a qui, qui va al primer pal, qui es queda a fora. Dues jugades d\'atac assajades.'],
  es: ['Jugadas a balón parado', 'Balones, portería, petos', 'Córners y faltas: quién marca a quién, quién va al primer palo, quién se queda fuera. Dos jugadas de ataque ensayadas.'],
  fr: ['Coups de pied arrêtés', 'Ballons, but, chasubles', 'Corners et coups francs : qui marque qui, qui va au premier poteau, qui reste dehors. Deux combinaisons offensives.'],
  en: ['Set pieces', 'Balls, goal, bibs', 'Corners and free kicks: who marks whom, who takes the near post, who stays out. Two rehearsed attacking routines.'] }],
['ta6', 'tactica', 15, 10, {
  ca: ['Transició defensa-atac', 'Pilotes, pitralls, 2 porteries', '4 contra 4 + porters. En recuperar, cal arribar a porteria en menys de 8 segons. Qui ha perdut, replega ràpid.'],
  es: ['Transición defensa-ataque', 'Balones, petos, 2 porterías', '4 contra 4 + porteros. Al recuperar, hay que llegar a portería en menos de 8 segundos. Quien ha perdido, repliega rápido.'],
  fr: ['Transition défense-attaque', 'Ballons, chasubles, 2 buts', '4 contre 4 + gardiens. Après la récupération, il faut tirer en moins de 8 secondes. L\'équipe qui perd se replie vite.'],
  en: ['Defence-to-attack transition', 'Balls, bibs, 2 goals', '4 v 4 + keepers. After winning the ball, shoot within 8 seconds. The team that lost it drops back fast.'] }],
['ta7', 'tactica', 15, 8, {
  ca: ['Possessió amb comodins', 'Pilotes, pitralls, cons', '4 contra 4 amb 2 comodins que juguen amb qui té la pilota. 10 passades seguides = punt. Ocupar bé l\'espai.'],
  es: ['Posesión con comodines', 'Balones, petos, conos', '4 contra 4 con 2 comodines que juegan con quien tiene el balón. 10 pases seguidos = punto. Ocupar bien el espacio.'],
  fr: ['Conservation avec jokers', 'Ballons, chasubles, plots', '4 contre 4 avec 2 jokers qui jouent avec l\'équipe en possession. 10 passes de suite = un point. Bien occuper l\'espace.'],
  en: ['Possession with floaters', 'Balls, bibs, cones', '4 v 4 with 2 floaters who play for the team in possession. 10 passes in a row = a point. Use the space well.'] }],
// ---------------------------------------------------------------- força (amb el pes del cos)
['fo1', 'forca', 8, 10, {
  ca: ['Planxa i planxa lateral', 'Estores', 'Tres sèries de 20–30 s de planxa frontal i de cada costat. Cos recte, sense enfonsar els malucs.'],
  es: ['Plancha y plancha lateral', 'Esterillas', 'Tres series de 20–30 s de plancha frontal y de cada lado. Cuerpo recto, sin hundir la cadera.'],
  fr: ['Gainage frontal et latéral', 'Tapis', 'Trois séries de 20–30 s de gainage face et de chaque côté. Corps aligné, sans laisser tomber les hanches.'],
  en: ['Plank and side plank', 'Mats', 'Three sets of 20–30 s front plank and each side. Straight body, hips not sagging.'] }],
['fo2', 'forca', 8, 10, {
  ca: ['Esquats i gambades', '—', '3 × 10 esquats i 3 × 8 gambades per cama, lents i ben fets: genoll alineat amb el peu i esquena recta.'],
  es: ['Sentadillas y zancadas', '—', '3 × 10 sentadillas y 3 × 8 zancadas por pierna, lentas y bien hechas: rodilla alineada con el pie y espalda recta.'],
  fr: ['Squats et fentes', '—', '3 × 10 squats et 3 × 8 fentes par jambe, lents et propres : genou dans l\'axe du pied, dos droit.'],
  en: ['Squats and lunges', '—', '3 × 10 squats and 3 × 8 lunges per leg, slow and controlled: knee over the foot, straight back.'] }],
['fo3', 'forca', 6, 12, {
  ca: ['Nòrdic d\'isquiotibials', 'Estores', 'De genolls, un company subjecta els turmells. Baixar endavant tan lent com es pugui. 3 × 5. Prevé lesions d\'isquios.'],
  es: ['Nórdico de isquiotibiales', 'Esterillas', 'De rodillas, un compañero sujeta los tobillos. Bajar hacia delante lo más lento posible. 3 × 5. Previene lesiones de isquios.'],
  fr: ['Nordic ischio-jambiers', 'Tapis', 'À genoux, un partenaire tient les chevilles. Descendre vers l\'avant le plus lentement possible. 3 × 5. Prévient les blessures des ischios.'],
  en: ['Nordic hamstring curl', 'Mats', 'Kneeling, a partner holds the ankles. Lower forwards as slowly as possible. 3 × 5. Helps prevent hamstring injuries.'] }],
['fo4', 'forca', 8, 10, {
  ca: ['Copenhaguen (adductors)', 'Estores', 'Planxa lateral amb la cama de dalt recolzada en un company o un banc. 3 × 15–20 s per costat. Versió fàcil: amb el genoll.'],
  es: ['Copenhague (aductores)', 'Esterillas', 'Plancha lateral con la pierna de arriba apoyada en un compañero o un banco. 3 × 15–20 s por lado. Versión fácil: con la rodilla.'],
  fr: ['Copenhague (adducteurs)', 'Tapis', 'Gainage latéral, jambe du dessus posée sur un partenaire ou un banc. 3 × 15–20 s par côté. Version facile : appui sur le genou.'],
  en: ['Copenhagen (adductors)', 'Mats', 'Side plank with the top leg resting on a partner or bench. 3 × 15–20 s per side. Easier version: support at the knee.'] }],
['fo5', 'forca', 10, 11, {
  ca: ['Salts i aterratges', 'Cons, tanques baixes', 'Salts a peus junts i a una cama per sobre de tanques baixes. Aterrar suau, genolls cap enfora, mai cap a dins.'],
  es: ['Saltos y aterrizajes', 'Conos, vallas bajas', 'Saltos a pies juntos y a una pierna sobre vallas bajas. Aterrizar suave, rodillas hacia fuera, nunca hacia dentro.'],
  fr: ['Sauts et réceptions', 'Plots, petites haies', 'Sauts pieds joints et sur une jambe par-dessus de petites haies. Réception souple, genoux vers l\'extérieur, jamais vers l\'intérieur.'],
  en: ['Jumping and landing', 'Cones, low hurdles', 'Two-footed and single-leg hops over low hurdles. Land softly, knees out, never caving in.'] }],
['fo6', 'forca', 8, 10, {
  ca: ['Pont de glutis', 'Estores', 'Estirat d\'esquena, peus a terra: pujar el maluc i aguantar 2 s. 3 × 12; després, a una cama.'],
  es: ['Puente de glúteos', 'Esterillas', 'Tumbado boca arriba, pies en el suelo: subir la cadera y aguantar 2 s. 3 × 12; después, a una pierna.'],
  fr: ['Pont fessier', 'Tapis', 'Allongé sur le dos, pieds au sol : monter le bassin et tenir 2 s. 3 × 12 ; ensuite sur une jambe.'],
  en: ['Glute bridge', 'Mats', 'Lying on your back, feet flat: lift the hips and hold 2 s. 3 × 12; then single-leg.'] }],
['fo7', 'forca', 10, 12, {
  ca: ['Circuit de força', 'Estores, cons', '6 estacions de 30 s (esquats, flexions, planxa, gambades, pont, abdominals) amb 30 s de descans. Dues voltes.'],
  es: ['Circuito de fuerza', 'Esterillas, conos', '6 estaciones de 30 s (sentadillas, flexiones, plancha, zancadas, puente, abdominales) con 30 s de descanso. Dos vueltas.'],
  fr: ['Circuit de renforcement', 'Tapis, plots', '6 ateliers de 30 s (squats, pompes, gainage, fentes, pont, abdos) avec 30 s de repos. Deux tours.'],
  en: ['Strength circuit', 'Mats, cones', '6 stations of 30 s (squats, push-ups, plank, lunges, bridge, sit-ups) with 30 s rest. Two rounds.'] }],
// ---------------------------------------------------------------- resistència
['re1', 'resistencia', 12, 10, {
  ca: ['Intervals curts 15–15', 'Cons', '15 s corrent fort i 15 s caminant, 8 vegades. Descans de 3 min i una altra sèrie. Treballa la resistència de partit.'],
  es: ['Intervalos cortos 15–15', 'Conos', '15 s corriendo fuerte y 15 s caminando, 8 veces. Descanso de 3 min y otra serie. Trabaja la resistencia de partido.'],
  fr: ['Intermittent 15–15', 'Plots', '15 s de course rapide et 15 s de marche, 8 fois. 3 min de repos puis une autre série. Travaille l\'endurance de match.'],
  en: ['15–15 intervals', 'Cones', '15 s hard running and 15 s walking, 8 times. 3 min rest and another set. Builds match fitness.'] }],
['re2', 'resistencia', 15, 9, {
  ca: ['Partidet de 4 contra 4 per intervals', 'Pilotes, pitralls, porteries petites', '4 × 3 min a tota intensitat, amb 2 min de descans. Sempre amb pilota: és la millor resistència per a infants.'],
  es: ['Partidillo 4 contra 4 por intervalos', 'Balones, petos, porterías pequeñas', '4 × 3 min a tope, con 2 min de descanso. Siempre con balón: es la mejor resistencia para niños.'],
  fr: ['Match 4 contre 4 fractionné', 'Ballons, chasubles, mini-buts', '4 × 3 min à fond, 2 min de repos. Toujours avec ballon : la meilleure endurance pour les enfants.'],
  en: ['4 v 4 interval games', 'Balls, bibs, small goals', '4 × 3 min flat out, 2 min rest. Always with a ball: the best fitness work for kids.'] }],
['re3', 'resistencia', 12, 12, {
  ca: ['Navetes (anada i tornada)', 'Cons', 'Cons a 5, 10 i 15 m. Anar i tornar a cada con en 30 s. 6 repeticions amb 1 min de descans.'],
  es: ['Lanzaderas (ida y vuelta)', 'Conos', 'Conos a 5, 10 y 15 m. Ir y volver a cada cono en 30 s. 6 repeticiones con 1 min de descanso.'],
  fr: ['Navettes', 'Plots', 'Plots à 5, 10 et 15 m. Aller-retour à chaque plot en 30 s. 6 répétitions avec 1 min de repos.'],
  en: ['Shuttle runs', 'Cones', 'Cones at 5, 10 and 15 m. Out and back to each in 30 s. 6 reps with 1 min rest.'] }],
['re4', 'resistencia', 15, 9, {
  ca: ['Circuit amb pilota', 'Pilotes, cons, tanques baixes', 'Conducció, eslàlom, salts, passada i xut encadenats. Cada jugador fa 4 voltes; es pren el temps de la millor.'],
  es: ['Circuito con balón', 'Balones, conos, vallas bajas', 'Conducción, eslalon, saltos, pase y tiro encadenados. Cada jugador hace 4 vueltas; se toma el tiempo de la mejor.'],
  fr: ['Circuit avec ballon', 'Ballons, plots, petites haies', 'Conduite, slalom, sauts, passe et tir enchaînés. Chacun fait 4 tours ; on chronomètre le meilleur.'],
  en: ['Ball circuit', 'Balls, cones, low hurdles', 'Dribbling, slalom, hops, pass and shot in a row. Each player does 4 laps; time the best one.'] }],
['re5', 'resistencia', 20, 13, {
  ca: ['Carrera contínua amb canvis de ritme', 'Cons', '15–20 min al voltant del camp: rectes a ritme ràpid i corbes suaus. Han de poder parlar a les corbes.'],
  es: ['Carrera continua con cambios de ritmo', 'Conos', '15–20 min alrededor del campo: rectas a ritmo rápido y curvas suaves. Deben poder hablar en las curvas.'],
  fr: ['Footing avec changements de rythme', 'Plots', '15–20 min autour du terrain : lignes droites rapides et virages tranquilles. Ils doivent pouvoir parler dans les virages.'],
  en: ['Fartlek run', 'Cones', '15–20 min around the pitch: fast on the straights, easy on the bends. They should be able to talk on the bends.'] }],
['re6', 'resistencia', 10, 8, {
  ca: ['Relleus amb pilota', 'Pilotes, cons', 'Equips de 4. Conduir fins al con, tornar i passar al següent. Molts relleus curts amb poc descans.'],
  es: ['Relevos con balón', 'Balones, conos', 'Equipos de 4. Conducir hasta el cono, volver y pasar al siguiente. Muchos relevos cortos con poco descanso.'],
  fr: ['Relais avec ballon', 'Ballons, plots', 'Équipes de 4. Conduire jusqu\'au plot, revenir et passer au suivant. Beaucoup de relais courts, peu de repos.'],
  en: ['Ball relays', 'Balls, cones', 'Teams of 4. Dribble to the cone, back, and pass to the next. Many short relays, little rest.'] }],
// ---------------------------------------------------------------- recuperació de lesions (amb el vistiplau del metge o del fisio)
['rl1', 'recuperacio', 10, 10, {
  ca: ['Turmell: equilibri a una cama', 'Estora, coixí inestable', 'Després d\'un esquinç: 3 × 30 s a una cama, primer a terra i després sobre un coixí; amb els ulls tancats quan sigui fàcil.'],
  es: ['Tobillo: equilibrio a una pierna', 'Esterilla, cojín inestable', 'Tras un esguince: 3 × 30 s a una pierna, primero en el suelo y luego sobre un cojín; con ojos cerrados cuando sea fácil.'],
  fr: ['Cheville : équilibre sur une jambe', 'Tapis, coussin instable', 'Après une entorse : 3 × 30 s sur une jambe, d\'abord au sol puis sur un coussin ; les yeux fermés quand c\'est facile.'],
  en: ['Ankle: single-leg balance', 'Mat, wobble cushion', 'After a sprain: 3 × 30 s on one leg, first on the floor, then on a cushion; eyes closed once it\'s easy.'] }],
['rl2', 'recuperacio', 10, 10, {
  ca: ['Turmell: passades a una cama', 'Pilotes', 'Recolzat a la cama lesionada, rebre i tornar passades amb l\'altra. 3 × 1 min. Després, a l\'inrevés.'],
  es: ['Tobillo: pases a una pierna', 'Balones', 'Apoyado en la pierna lesionada, recibir y devolver pases con la otra. 3 × 1 min. Después, al revés.'],
  fr: ['Cheville : passes sur une jambe', 'Ballons', 'En appui sur la jambe blessée, recevoir et rendre des passes avec l\'autre. 3 × 1 min. Puis inverser.'],
  en: ['Ankle: single-leg passing', 'Balls', 'Standing on the injured leg, receive and return passes with the other. 3 × 1 min. Then swap.'] }],
['rl3', 'recuperacio', 10, 10, {
  ca: ['Genoll: esquat parcial i pas lateral', 'Goma elàstica', 'Esquats fins a 60° (3 × 12) i passos laterals amb una goma als genolls (3 × 10 per costat). Sense dolor.'],
  es: ['Rodilla: sentadilla parcial y paso lateral', 'Goma elástica', 'Sentadillas hasta 60° (3 × 12) y pasos laterales con una goma en las rodillas (3 × 10 por lado). Sin dolor.'],
  fr: ['Genou : demi-squat et pas latéraux', 'Élastique', 'Squats jusqu\'à 60° (3 × 12) et pas latéraux avec un élastique aux genoux (3 × 10 par côté). Sans douleur.'],
  en: ['Knee: partial squat and side steps', 'Resistance band', 'Squats to 60° (3 × 12) and side steps with a band at the knees (3 × 10 each way). Pain-free.'] }],
['rl4', 'recuperacio', 10, 10, {
  ca: ['Isquiotibials: pont i lliscaments', 'Estora, tovallola', 'Pont de glutis a dues cames i, quan no faci mal, lliscaments del taló amb una tovallola (3 × 8). Progressar a poc a poc.'],
  es: ['Isquiotibiales: puente y deslizamientos', 'Esterilla, toalla', 'Puente de glúteos a dos piernas y, cuando no duela, deslizamientos del talón con una toalla (3 × 8). Progresar poco a poco.'],
  fr: ['Ischios : pont et glissés', 'Tapis, serviette', 'Pont fessier sur deux jambes puis, sans douleur, glissés du talon sur une serviette (3 × 8). Progresser petit à petit.'],
  en: ['Hamstring: bridge and slides', 'Mat, towel', 'Two-leg glute bridge and, once pain-free, heel slides on a towel (3 × 8). Progress gradually.'] }],
['rl5', 'recuperacio', 15, 10, {
  ca: ['Tornada a córrer progressiva', 'Cons', 'Setmana 1: caminar 1 min + córrer 1 min (×8). Setmana 2: córrer 3 min + caminar 1 min. Si fa mal, un pas enrere.'],
  es: ['Vuelta a correr progresiva', 'Conos', 'Semana 1: caminar 1 min + correr 1 min (×8). Semana 2: correr 3 min + caminar 1 min. Si duele, un paso atrás.'],
  fr: ['Reprise progressive de la course', 'Plots', 'Semaine 1 : marcher 1 min + courir 1 min (×8). Semaine 2 : courir 3 min + marcher 1 min. En cas de douleur, revenir en arrière.'],
  en: ['Graded return to running', 'Cones', 'Week 1: walk 1 min + jog 1 min (×8). Week 2: jog 3 min + walk 1 min. If it hurts, step back.'] }],
['rl6', 'recuperacio', 15, 10, {
  ca: ['Tornada al camp: amb pilota sense contacte', 'Pilotes, cons', 'Conducció, passades i canvis de direcció suaus, sense rivals. Si no hi ha dolor en 2 sessions, s\'afegeix el contacte.'],
  es: ['Vuelta al campo: con balón sin contacto', 'Balones, conos', 'Conducción, pases y cambios de dirección suaves, sin rivales. Si no hay dolor en 2 sesiones, se añade el contacto.'],
  fr: ['Retour terrain : avec ballon sans contact', 'Ballons, plots', 'Conduite, passes et changements de direction doux, sans adversaire. Sans douleur pendant 2 séances, on ajoute le contact.'],
  en: ['Return to pitch: ball work, no contact', 'Balls, cones', 'Dribbling, passing and gentle turns with no opponents. Pain-free for 2 sessions, then add contact.'] }],
['rl7', 'recuperacio', 8, 10, {
  ca: ['Mobilitat i estiraments suaus', 'Estores', 'Mobilitat de turmell, maluc i esquena, i estiraments suaus de 20–30 s. Per als dies de descans actiu.'],
  es: ['Movilidad y estiramientos suaves', 'Esterillas', 'Movilidad de tobillo, cadera y espalda, y estiramientos suaves de 20–30 s. Para los días de descanso activo.'],
  fr: ['Mobilité et étirements doux', 'Tapis', 'Mobilité de cheville, hanche et dos, et étirements doux de 20–30 s. Pour les jours de repos actif.'],
  en: ['Mobility and gentle stretching', 'Mats', 'Ankle, hip and back mobility and gentle 20–30 s stretches. For active rest days.'] }],
// ---------------------------------------------------------------- partidet i tornada a la calma
['pa1', 'partidet', 20, 6, {
  ca: ['Partidet amb quatre porteries', 'Pilotes, pitralls, 4 porteries petites', 'Cada equip ataca dues porteries. Obliga a aixecar el cap i canviar el joc d\'orientació.'],
  es: ['Partidillo con cuatro porterías', 'Balones, petos, 4 porterías pequeñas', 'Cada equipo ataca dos porterías. Obliga a levantar la cabeza y cambiar la orientación del juego.'],
  fr: ['Match à quatre buts', 'Ballons, chasubles, 4 mini-buts', 'Chaque équipe attaque deux buts. Oblige à lever la tête et à renverser le jeu.'],
  en: ['Four-goal game', 'Balls, bibs, 4 small goals', 'Each team attacks two goals. Forces heads up and switching play.'] }],
['pa2', 'partidet', 20, 8, {
  ca: ['Partidet amb zones', 'Pilotes, pitralls, porteries, cons', 'Camp dividit en tres zones: cada jugador només pot estar a la seva. Treballa les línies i l\'ocupació de l\'espai.'],
  es: ['Partidillo por zonas', 'Balones, petos, porterías, conos', 'Campo dividido en tres zonas: cada jugador solo puede estar en la suya. Trabaja las líneas y la ocupación del espacio.'],
  fr: ['Match par zones', 'Ballons, chasubles, buts, plots', 'Terrain divisé en trois zones : chacun reste dans la sienne. Travaille les lignes et l\'occupation de l\'espace.'],
  en: ['Zoned game', 'Balls, bibs, goals, cones', 'Pitch split into three zones: each player stays in theirs. Works lines and use of space.'] }],
['ca1', 'calma', 8, 6, {
  ca: ['Tornada a la calma i xerrada', 'Estores', 'Caminar, respirar i estiraments suaus. Cada jugador diu una cosa que ha après i una que ha fet bé un company.'],
  es: ['Vuelta a la calma y charla', 'Esterillas', 'Caminar, respirar y estiramientos suaves. Cada jugador dice algo que ha aprendido y algo que ha hecho bien un compañero.'],
  fr: ['Retour au calme et échange', 'Tapis', 'Marcher, respirer et étirements doux. Chacun dit une chose apprise et une chose bien faite par un coéquipier.'],
  en: ['Cool-down and chat', 'Mats', 'Walk, breathe and stretch gently. Each player says one thing they learned and one thing a teammate did well.'] }],
];
const API = { llista: X };
if (typeof window !== 'undefined') window.XEXERCICIS = API;
if (typeof module !== 'undefined' && module.exports) module.exports = API;
})();
