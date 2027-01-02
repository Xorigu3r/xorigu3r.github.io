// =====================================================================================
//  PRODUCTES XORIGUER · la llista que mostra la pàgina de descàrregues
//
//  Per afegir un producte: copia un bloc { ... }, canvia'n les dades i posa la icona a img/.
//
//  - versio:  ruta del versio.json dins del repo Xorigu3r/xoriguer-versions (el mateix que fan servir
//             els programes per actualitzar-se). La pàgina en treu la versió, l'enllaç de l'instal·lador
//             de Windows i les notes. Si encara no existeix, el botó de Windows surt com «Aviat».
//  - windows: enllaç fix a l'instal·lador (només si NO hi ha versio.json; el versio.json té prioritat).
//             false = el producte no té versió de Windows (no surt el botó).
//  - web:     adreça de l'app web (PWA). Es pot obrir al navegador i instal·lar al mòbil.
//  - apk:     enllaç a l'APK d'Android (opcional). Si el versio.json porta "apk", té prioritat.
//  - webPC:   true = l'app web només és per a l'ordinador (al mòbil no surt el botó).
//  - beta:    true = surt l'etiqueta «Beta»; "proves" = «Beta · Fase de proves». (08/12/2026: només Pàdel i Futbol, que comencen.)
//  - salut:   true = surt l'avís «No substitueix el criteri mèdic».
//  - captures: llista de captures { f: "img/captures/nom", t: { ca, es, fr, en } } (peu de foto). Cal nom-<idioma>.webp i
//             nom-<idioma>-p.webp (miniatura). Surten a la fitxa del programa i s'amplien amb un clic.
//  - cat:     categoria (jocs, utils, cuina, clubs, esport, bicicleta, salut, cotxe, agricultura). Els noms i l'ordre són a CATEGORIES (index.html).
// =====================================================================================

// Enllaç de baixada directa del Google Drive (salta la pàgina de "no es pot analitzar")
const DRIVE = id => `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`;

window.PRODUCTES = [
  {
    id: "xorigu3r", cat: "bicicleta", nom: "Xorigu3r", icona: "img/xorigu3r.png",
    versio: "xorigu3r/versio.json",      // instal·lador de Windows (xoriguer.dev)
    web: "https://xoriguer.dev/xorigu3r/", webPC: true,   // l'editor web només a l'ordinador
    captures: [      // img/captures/<f>-<idioma>.webp (gran) i -p.webp (petita)
      { f: "img/captures/xorigu3r-1-plantilles", t: { ca: "47 plantilles per començar", es: "47 plantillas para empezar", fr: "47 modèles pour commencer", en: "47 templates to start from" } },
      { f: "img/captures/xorigu3r-2-botons", t: { ca: "Caselles i botons 3D: tria una dada per a cada casella", es: "Casillas y botones 3D: elige un dato para cada casilla", fr: "Cases et boutons 3D : une donnée par case", en: "Cells and 3D buttons: pick a data field for each cell" } },
      { f: "img/captures/xorigu3r-3-fons", t: { ca: "Fons sota les dades", es: "Fondos bajo los datos", fr: "Fonds sous les données", en: "Backgrounds under your data" } },
      { f: "img/captures/xorigu3r-4-mitja", t: { ca: "Mitja pantalla: l’altra meitat és per als camps de Garmin", es: "Media pantalla: la otra mitad es para los campos de Garmin", fr: "Demi-écran : l’autre moitié reste aux champs Garmin", en: "Half screen: the other half is for Garmin fields" } },
      { f: "img/captures/xorigu3r-5-edge", t: { ca: "Passa-ho a l’Edge pel cable USB o amb un codi", es: "Pásalo al Edge por cable USB o con un código", fr: "Envoyez-le à l’Edge par câble USB ou avec un code", en: "Send it to the Edge over USB or with a code" } },
    ],
    desc: {
      ca: "Dissenya les pantalles de dades del teu Garmin Edge arrossegant amb el ratolí: caselles com les del Garmin (de 1 a 12), caselles rodones, velocímetres, arcs i barres amb colors de zona, i passa-les a l'Edge amb el cable USB, sense la botiga. 102 dades: ritme, potència, NP i TSS, pulsacions amb les zones de l'Edge, marxes Di2/AXS, llums Varia, radar, meteo, sortida i posta del sol, navegació i volta anterior. Per als 23 Edge amb Connect IQ i, ara, 97 rellotges Garmin rodons (Forerunner, fēnix, Venu...), amb 20 esferes fetes, en 4 idiomes. Gratuït i sense anuncis. El camp per als rellotges i els Edge també és a la botiga Connect IQ de Garmin: cerca «Xorigu3r».",
      es: "Diseña las pantallas de datos de tu Garmin Edge arrastrando con el ratón: casillas como las del Garmin (de 1 a 12), casillas redondas, velocímetros, arcos y barras con colores de zona, y pásalas al Edge con el cable USB, sin la tienda. 102 datos: ritmo, potencia, NP y TSS, pulso con las zonas del Edge, marchas Di2/AXS, luces Varia, radar, meteo, salida y puesta del sol, navegación y vuelta anterior. Para los 23 Edge con Connect IQ y, ahora, 97 relojes Garmin redondos (Forerunner, fēnix, Venu...), con 20 esferas hechas, en 4 idiomas. Gratis y sin anuncios. El campo para relojes y Edge también está en la tienda Connect IQ de Garmin: busca «Xorigu3r».",
      fr: "Créez les écrans de données de votre Garmin Edge à la souris : des cases comme celles du Garmin (de 1 à 12), des cases rondes, des compteurs, des arcs et des barres aux couleurs des zones, puis envoyez-les à l’Edge avec le câble USB, sans la boutique. 102 données : allure, puissance, NP et TSS, cardio avec les zones de l’Edge, vitesses Di2/AXS, éclairage Varia, radar, météo, lever et coucher du soleil, navigation et tour précédent. Pour les 23 Edge compatibles Connect IQ et, désormais, 97 montres Garmin rondes (Forerunner, fēnix, Venu...), avec 20 cadrans prêts, en 4 langues. Gratuit et sans publicité. Le champ pour montres et Edge est aussi sur la boutique Connect IQ de Garmin : cherchez « Xorigu3r ».",
      en: "Design the data screens of your Garmin Edge by dragging with the mouse: cells like Garmin’s (1 to 12), round cells, speedometers, arcs and bars with zone colours, then send them to the Edge with the USB cable, no store needed. 102 data fields: pace, power, NP and TSS, heart rate with the Edge’s zones, Di2/AXS gears, Varia lights, radar, weather, sunrise and sunset, navigation and last lap. For all 23 Connect IQ Edge models and now 97 round Garmin watches (Forerunner, fēnix, Venu...), with 20 ready-made faces, in 4 languages. Free and ad-free. The field for watches and Edge devices is also on the Garmin Connect IQ Store: search for “Xorigu3r”.",
    },
  },
  {
    id: "coldetector", cat: "bicicleta", nom: "Xoriguer ColDetector", icona: "img/coldetector.png", beta: true,
    versio: "coldetector/versio.json",      // instal·lador de Windows (xoriguer.dev)
    captures: [      // img/captures/<f>-<idioma>.webp (gran) i -p.webp (petita)
      { f: "img/captures/coldetector-1-instal", t: { ca: "Connecta l’Edge, tria la zona i instal·la-la", es: "Conecta el Edge, elige la zona e instálala", fr: "Branchez l’Edge, choisissez la zone et installez-la", en: "Connect the Edge, pick the zone and install it" } },
      { f: "img/captures/coldetector-2-edge", t: { ca: "El coll que puges, amb el perfil i el que en queda", es: "El puerto que subes, con el perfil y lo que falta", fr: "Le col que vous grimpez, avec son profil et ce qu’il reste", en: "The climb you’re on, with its profile and what’s left" } },
      { f: "img/captures/coldetector-3-sense-ruta", t: { ca: "Sense carregar cap ruta", es: "Sin cargar ninguna ruta", fr: "Sans charger de parcours", en: "No route needed" } },
    ],
    desc: {
      ca: "Camp de dades per al Garmin Edge que reconeix sol el coll que comences a pujar i et mostra el nom, el perfil pintat per trams de pendent, els km i el desnivell que queden, la VAM i el temps fins al cim, i el teu rècord. Funciona SENSE carregar cap ruta: pedala per on vulguis. Més de 79.000 colls i pujades d’Espanya, França i Itàlia, en 16 zones (a l’Edge n’hi cap una; el programa de Windows la hi instal·la pel cable USB i reconeix el model sol). Els textos del camp surten en l’idioma de l’Edge (català, castellà, francès, italià o anglès). Per a 19 Edge: 520 Plus, 530, 820, 830, 840, 850, 540, 550, 1000, 1030 (i Plus i Bontrager), 1040, 1050, 1060, Explore 2, Explore 3 (i Plus) i MTB. Amb botó per tornar l’Edge a l’estat original. Gratuït i sense anuncis.",
      es: "Campo de datos para Garmin Edge que reconoce solo el puerto que empiezas a subir y te muestra el nombre, el perfil pintado por tramos de pendiente, los km y el desnivel que faltan, la VAM y el tiempo hasta la cima, y tu récord. Funciona SIN cargar ninguna ruta: pedalea por donde quieras. Más de 79.000 puertos y subidas de España, Francia e Italia, en 16 zonas (en el Edge cabe una; el programa de Windows la instala por cable USB y reconoce el modelo solo). Los textos del campo salen en el idioma del Edge (catalán, castellano, francés, italiano o inglés). Para 19 Edge: 520 Plus, 530, 820, 830, 840, 850, 540, 550, 1000, 1030 (y Plus y Bontrager), 1040, 1050, 1060, Explore 2, Explore 3 (y Plus) y MTB. Con botón para devolver el Edge al estado original. Gratis y sin anuncios.",
      fr: "Champ de données pour Garmin Edge qui reconnaît tout seul le col que vous commencez à grimper et affiche son nom, son profil coloré par pente, les km et le dénivelé restants, la VAM et le temps jusqu’au sommet, et votre record. Il fonctionne SANS charger de parcours : roulez où vous voulez. Plus de 79 000 cols et montées d’Espagne, de France et d’Italie, en 16 zones (l’Edge en contient une ; le programme Windows l’installe par câble USB et reconnaît le modèle tout seul). Les textes du champ s’affichent dans la langue de l’Edge (catalan, espagnol, français, italien ou anglais). Pour 19 Edge : 520 Plus, 530, 820, 830, 840, 850, 540, 550, 1000, 1030 (et Plus et Bontrager), 1040, 1050, 1060, Explore 2, Explore 3 (et Plus) et MTB. Avec un bouton pour remettre l’Edge à son état d’origine. Gratuit et sans publicité.",
      en: "Data field for Garmin Edge that recognises by itself the climb you start riding and shows its name, the profile coloured by gradient, the km and elevation left, VAM and time to the top, and your record. It works WITHOUT loading a route: ride wherever you like. Over 79,000 climbs in Spain, France and Italy, in 16 zones (one fits on the Edge; the Windows program installs it over USB and recognises the model by itself). The field’s labels follow the Edge’s language (Catalan, Spanish, French, Italian or English). For 19 Edge models: 520 Plus, 530, 820, 830, 840, 850, 540, 550, 1000, 1030 (plus Plus and Bontrager), 1040, 1050, 1060, Explore 2, Explore 3 (and Plus) and MTB. With a button to restore the Edge to its original state. Free and ad-free.",
    },
  },
  {
    id: "karoo", cat: "bicicleta", nom: "Xoriguer Karoo", icona: "img/karoo.png",
    versio: "karoo/versio.json",      // instal·lador de Windows (editor) + APK per al Karoo (xoriguer.dev)
    captures: [
      { f: "img/captures/karoo-1-plantilles", t: { ca: "47 plantilles per començar", es: "47 plantillas para empezar", fr: "47 modèles pour commencer", en: "47 templates to start from" } },
      { f: "img/captures/karoo-2-botons", t: { ca: "Caselles i botons 3D: tria una dada per a cada casella", es: "Casillas y botones 3D: elige un dato para cada casilla", fr: "Cases et boutons 3D : une donnée par case", en: "Cells and 3D buttons: pick a data field for each cell" } },
      { f: "img/captures/karoo-3-fons", t: { ca: "Fons sota les dades", es: "Fondos bajo los datos", fr: "Fonds sous les données", en: "Backgrounds under your data" } },
      { f: "img/captures/karoo-4-mitja", t: { ca: "Mitja pàgina: la resta és per a altres camps del Karoo", es: "Media página: el resto es para otros campos del Karoo", fr: "Demi-page : le reste pour d’autres champs du Karoo", en: "Half page: the rest is for other Karoo fields" } },
      { f: "img/captures/karoo-5-edge", t: { ca: "Passa-ho al Karoo amb un codi de 6 lletres", es: "Pásalo al Karoo con un código de 6 letras", fr: "Envoyez-le au Karoo avec un code de 6 lettres", en: "Send it to the Karoo with a 6-letter code" } },
    ],
    desc: {
      ca: "Dissenya les pantalles de dades del teu Hammerhead Karoo (2 i 3) a l'ordinador, arrossegant amb el ratolí: caselles, velocímetres, arcs i barres amb colors de zona, amb les mateixes plantilles que el Xorigu3r. Les passes al Karoo amb un codi de 6 lletres. L'APK és per al Karoo, no per al mòbil: al mòbil, comparteix-ne l'enllaç amb l'app Hammerhead Companion i s'hi instal·la sola. En 4 idiomes. Gratuït i sense anuncis.",
      es: "Diseña las pantallas de datos de tu Hammerhead Karoo (2 y 3) en el ordenador, arrastrando con el ratón: casillas, velocímetros, arcos y barras con colores de zona, con las mismas plantillas que Xorigu3r. Las pasas al Karoo con un código de 6 letras. El APK es para el Karoo, no para el móvil: en el móvil, comparte su enlace con la app Hammerhead Companion y se instala sola. En 4 idiomas. Gratis y sin anuncios.",
      fr: "Créez les écrans de données de votre Hammerhead Karoo (2 et 3) sur l’ordinateur, à la souris : cases, compteurs, arcs et barres aux couleurs des zones, avec les mêmes modèles que Xorigu3r. Vous les envoyez au Karoo avec un code de 6 lettres. L’APK est pour le Karoo, pas pour le téléphone : sur le téléphone, partagez son lien avec l’app Hammerhead Companion et elle s’installe toute seule. En 4 langues. Gratuit et sans publicité.",
      en: "Design the data screens of your Hammerhead Karoo (2 and 3) on your computer, by dragging with the mouse: cells, speedometers, arcs and bars with zone colours, with the same templates as Xorigu3r. Send them to the Karoo with a 6-letter code. The APK is for the Karoo, not for your phone: on your phone, share its link with the Hammerhead Companion app and it installs by itself. In 4 languages. Free and ad-free.",
    },
  },
  {
    id: "rumb", cat: "bicicleta", nom: "Rumb", icona: "img/rumb.png",
    versio: "rumb/versio.json",       // APK per al Karoo (xoriguer.dev); paquets de país a baixades.xoriguer.dev/rumb/
    desc: {
      ca: "Per al Hammerhead Karoo (2 i 3). Altitud que encerta: el camp «Altitud corregida» treu la deriva del baròmetre amb els teus punts coneguts, el relleu del país i la ruta que segueixes, i també es desa al FIT. Cerca d'adreces sense connexió: un carrer i número, un poble, una font o un cim, i hi vas. Paquets per país que es baixen des del Karoo: Espanya (amb Andorra i les Canàries), França i Itàlia. L'APK és per al Karoo: al mòbil, comparteix-ne l'enllaç amb l'app Hammerhead Companion. En 4 idiomes. Gratuït i sense anuncis.",
      es: "Para el Hammerhead Karoo (2 y 3). Altitud que acierta: el campo «Altitud corregida» quita la deriva del barómetro con tus puntos conocidos, el relieve del país y la ruta que sigues, y también se guarda en el FIT. Búsqueda de direcciones sin conexión: una calle y número, un pueblo, una fuente o una cima, y vas. Paquetes por país que se descargan desde el Karoo: España (con Andorra y Canarias), Francia e Italia. El APK es para el Karoo: en el móvil, comparte su enlace con la app Hammerhead Companion. En 4 idiomas. Gratis y sin anuncios.",
      fr: "Pour le Hammerhead Karoo (2 et 3). Une altitude juste : le champ « Altitude corrigée » supprime la dérive du baromètre grâce à vos points connus, au relief du pays et à votre itinéraire, et elle est aussi enregistrée dans le FIT. Recherche d’adresses hors connexion : une rue et un numéro, un village, une source ou un sommet, et vous y allez. Paquets par pays à télécharger depuis le Karoo : Espagne (avec Andorre et les Canaries), France et Italie. L’APK est pour le Karoo : sur le téléphone, partagez son lien avec l’app Hammerhead Companion. En 4 langues. Gratuit et sans publicité.",
      en: "For the Hammerhead Karoo (2 and 3). Altitude that is right: the “Corrected altitude” field removes barometer drift using your known points, the country’s terrain and the route you follow, and it is also saved to the FIT file. Offline address search: a street and number, a village, a spring or a summit, and ride there. Country packs you download from the Karoo: Spain (with Andorra and the Canaries), France and Italy. The APK is for the Karoo: on your phone, share its link with the Hammerhead Companion app. In 4 languages. Free and ad-free.",
    },
  },
  {
    id: "pressio", cat: "salut", nom: "XoriguerPressió", icona: "img/pressio.png", salut: true,
    versio: "pressio/versio.json",
    web: "https://xoriguer.dev/xoriguer-pressio/",
    apk: "https://xoriguer.dev/baixades/XoriguerPressio.apk",
    desc: {
      ca: "Registre de la pressió arterial: classificació, mitjana de 7 dies, gràfics i informe PDF per al metge.",
      es: "Registro de la presión arterial: clasificación, media de 7 días, gráficos e informe PDF para el médico.",
      fr: "Suivi de la tension artérielle : classification, moyenne sur 7 jours, graphiques et rapport PDF pour le médecin.",
      en: "Blood pressure log: classification, 7-day average, charts and a PDF report for your doctor.",
    },
  },
  {
    id: "botifarra", cat: "jocs", nom: "Botifarra", icona: "img/botifarra.png",
    versio: "botifarra/versio.json",
    web: "https://botifarra-d71cc.web.app/",
    windows: DRIVE("1dMCEtug-hVK0r7WnJFVdVk4IV46t7bUI"),
    apk: DRIVE("1vvD8kDXQgQ2vbpmtHIfql1yA_Dt6wL4x"),
    desc: {
      ca: "La botifarra de tota la vida: en solitari contra la IA o online amb amics.",
      es: "La botifarra de siempre: en solitario contra la IA u online con amigos.",
      fr: "La botifarra traditionnelle : en solo contre l’IA ou en ligne avec des amis.",
      en: "The classic Catalan card game: solo against the AI or online with friends.",
    },
  },
  {
    id: "domino", cat: "jocs", nom: "Dòmino", icona: "img/domino.png",
    versio: "domino/versio.json",      // instal·lador de Windows + APK (Release domino-v…)
    web: "https://xoriguer.dev/domino/",
    desc: {
      ca: "Dòmino per parelles: en solitari contra la IA o online amb amics.",
      es: "Dominó por parejas: en solitario contra la IA u online con amigos.",
      fr: "Dominos par équipes : en solo contre l’IA ou en ligne avec des amis.",
      en: "Partnership dominoes: solo against the AI or online with friends.",
    },
  },
  {
    id: "parxis", cat: "jocs", nom: "Parxís", icona: "img/parxis.png",
    versio: "parxis/versio.json",      // instal·lador de Windows, APK i Linux (AppImage/.deb) a xoriguer.dev (29/11/2026)
    web: "https://xoriguer.dev/parxis/",
    notaLinux: {
      ca: 'Linux: és un <b>AppImage</b>: dona-li permís d’execució i obre’l. Ubuntu/Debian: també el <a href="https://github.com/Xorigu3r/xorigu3r.github.io/releases/download/baixades/Parxis-Linux.deb">paquet .deb</a>.',
      es: 'Linux: es un <b>AppImage</b>: dale permiso de ejecución y ábrelo. Ubuntu/Debian: también el <a href="https://github.com/Xorigu3r/xorigu3r.github.io/releases/download/baixades/Parxis-Linux.deb">paquete .deb</a>.',
      fr: 'Linux : c’est un <b>AppImage</b> : rendez-le exécutable et ouvrez-le. Ubuntu/Debian : aussi le <a href="https://github.com/Xorigu3r/xorigu3r.github.io/releases/download/baixades/Parxis-Linux.deb">paquet .deb</a>.',
      en: 'Linux: it is an <b>AppImage</b>: make it executable and open it. Ubuntu/Debian: there is also a <a href="https://github.com/Xorigu3r/xorigu3r.github.io/releases/download/baixades/Parxis-Linux.deb">.deb package</a>.',
    },
    desc: {
      ca: "Parxís de sempre: contra la IA, amb amics al mateix mòbil o online amb un codi de sala. Sense anuncis i amb un dau just.",
      es: "El parchís de siempre: contra la IA, con amigos en el mismo móvil u online con un código de sala. Sin anuncios y con un dado justo.",
      fr: "Le parchís de toujours : contre l’IA, entre amis sur le même mobile ou en ligne avec un code de salle. Sans pub et avec un dé juste.",
      en: "Classic Parchís: against the AI, with friends on the same phone or online with a room code. No ads and a fair die.",
    },
  },
  {
    id: "escacs", cat: "jocs", nom: "Escacs i Dames", icona: "img/escacs.png",
    versio: "escacs/versio.json",      // APK d'Android + web (27/12/2026)
    windows: false,
    web: "https://xoriguer.dev/xoriguer-escacs/",
    desc: {
      ca: "Escacs i dames (espanyoles, internacionals, angleses i russes) amb tauler 3D: contra un bot de 8 nivells sense connexió, dos al mateix mòbil o en línia amb un amic o un rival a l'atzar, amb rellotge o sense. Anàlisi de les partides, més de 500 problemes i historial. Sense anuncis ni comptes.",
      es: "Ajedrez y damas (españolas, internacionales, inglesas y rusas) con tablero 3D: contra un bot de 8 niveles sin conexión, dos en el mismo móvil o en línea con un amigo o un rival al azar, con reloj o sin él. Análisis de las partidas, más de 500 problemas e historial. Sin anuncios ni cuentas.",
      fr: "Échecs et dames (espagnoles, internationales, anglaises et russes) avec plateau 3D : contre un bot à 8 niveaux hors connexion, à deux sur le même téléphone ou en ligne avec un ami ou un adversaire au hasard, avec ou sans pendule. Analyse des parties, plus de 500 problèmes et historique. Sans pub ni compte.",
      en: "Chess and draughts (Spanish, international, English and Russian) on a 3D board: against an 8-level bot offline, two players on one phone, or online with a friend or a random opponent, with or without a clock. Game analysis, more than 500 puzzles and history. No ads, no accounts.",
    },
  },
  {
    id: "paraules", cat: "jocs", nom: "Paraules", icona: "img/paraules.png",
    versio: "paraules/versio.json",    // instal·lador de Windows + APK (Release paraules-v…)
    web: "https://xoriguer.dev/paraules/",
    desc: {
      ca: "Joc de paraules creuades en català i castellà: contra la IA o online amb amics, per torns.",
      es: "Juego de palabras cruzadas en catalán y castellano: contra la IA u online con amigos, por turnos.",
      fr: "Jeu de mots croisés en catalan et en espagnol : contre l’IA ou en ligne avec des amis, au tour par tour.",
      en: "Crossword tile game in Catalan and Spanish: against the AI or online with friends, turn by turn.",
    },
  },
  {
    id: "decora", cat: "utils", nom: "Decora", icona: "img/decora.png",
    versio: "decora/versio.json",      // instal·lador de Windows, APK i Linux (AppImage/.deb) a xoriguer.dev (30/11/2026)
    web: "https://xoriguer.dev/decora/",
    notaLinux: {
      ca: 'Linux: és un <b>AppImage</b>: dona-li permís d’execució i obre’l. Ubuntu/Debian: també el <a href="https://github.com/Xorigu3r/xorigu3r.github.io/releases/download/baixades/Decora-Linux.deb">paquet .deb</a>.',
      es: 'Linux: es un <b>AppImage</b>: dale permiso de ejecución y ábrelo. Ubuntu/Debian: también el <a href="https://github.com/Xorigu3r/xorigu3r.github.io/releases/download/baixades/Decora-Linux.deb">paquete .deb</a>.',
      fr: 'Linux : c’est un <b>AppImage</b> : rendez-le exécutable et ouvrez-le. Ubuntu/Debian : aussi le <a href="https://github.com/Xorigu3r/xorigu3r.github.io/releases/download/baixades/Decora-Linux.deb">paquet .deb</a>.',
      en: 'Linux: it is an <b>AppImage</b>: make it executable and open it. Ubuntu/Debian: there is also a <a href="https://github.com/Xorigu3r/xorigu3r.github.io/releases/download/baixades/Decora-Linux.deb">.deb package</a>.',
    },
    desc: {
      ca: "Redecora una habitació: dona les mides, digues què vols i rep tres propostes que hi caben de debò, amb plànol, 3D, colors i llista de la compra amb mides (també amb models reals d’IKEA). Mous i gires els mobles com vulguis. Sense compte, sense anuncis i sense connexió.",
      es: "Redecora una habitación: da las medidas, di qué quieres y recibe tres propuestas que caben de verdad, con plano, 3D, colores y lista de la compra con medidas (también con modelos reales de IKEA). Mueve y gira los muebles a tu gusto. Sin cuenta, sin anuncios y sin conexión.",
      fr: "Redécorez une pièce : donnez les mesures, dites ce que vous voulez et recevez trois propositions qui rentrent vraiment, avec plan, 3D, couleurs et liste d’achats avec dimensions (aussi avec de vrais modèles IKEA). Déplacez et tournez les meubles à votre guise. Sans compte, sans publicité et sans connexion.",
      en: "Redecorate a room: enter the measurements, say what you want and get three designs that really fit, with a floor plan, 3D view, colours and a shopping list with sizes (real IKEA models too). Move and rotate furniture as you like. No account, no ads and no connection needed.",
    },
  },
  {
    id: "lectura", cat: "utils", nom: "Lectura · Xoriguer", icona: "img/lectura.png",
    versio: "lectura/versio.json",      // versió (i baixades) des de xoriguer.dev/versions
    // Windows: instal·lador MSI (a la Release també hi ha el ZIP portable). Codi: https://github.com/Xorigu3r/xoriguer-lectura
    windows: "https://github.com/Xorigu3r/xorigu3r.github.io/releases/download/baixades/LecturaXoriguer-Instalador.msi",
    apk: "https://xoriguer.dev/baixades/LecturaXoriguer.apk",
    desc: {
      ca: "Lector de llibres gratuït i de codi obert: EPUB, PDF, Kindle, Word, còmics… Llibres de domini públic per baixar, lectura en veu alta, diccionari, cites i notes.",
      es: "Lector de libros gratuito y de código abierto: EPUB, PDF, Kindle, Word, cómics… Libros de dominio público para descargar, lectura en voz alta, diccionario, citas y notas.",
      fr: "Liseuse gratuite et open source : EPUB, PDF, Kindle, Word, BD… Livres du domaine public à télécharger, lecture à voix haute, dictionnaire, citations et notes.",
      en: "Free, open-source ebook reader: EPUB, PDF, Kindle, Word, comics… Public-domain books to download, read-aloud, dictionary, highlights and notes.",
    },
  },
  {
    id: "plans", cat: "esport", nom: "XoriguerPlans", icona: "img/plans.png",
    versio: "Xoriguer/versio.json",
    web: "https://xoriguer.dev/plans/",
    apk: "https://xoriguer.dev/baixades/XoriguerAPPplans.apk",
    desc: {
      ca: "Plans d’entrenament personalitzats: sessions, rutes, estat de forma, Strava i Garmin.",
      es: "Planes de entrenamiento personalizados: sesiones, rutas, estado de forma, Strava y Garmin.",
      fr: "Plans d’entraînement personnalisés : séances, parcours, forme, Strava et Garmin.",
      en: "Personalised training plans: sessions, routes, fitness, Strava and Garmin.",
    },
  },
  {
    id: "acobert", cat: "bicicleta", nom: "Xoriguer Acobert", icona: "img/acobert.png",
    versio: "acobert/versio.json",
    desc: {
      ca: "Entrenament a casa amb rodet intel·ligent: sessions guiades, rutes virtuals i potència.",
      es: "Entrenamiento en casa con rodillo inteligente: sesiones guiadas, rutas virtuales y potencia.",
      fr: "Entraînement à la maison sur home-trainer connecté : séances guidées, parcours virtuels et puissance.",
      en: "Indoor training on a smart trainer: guided sessions, virtual routes and power.",
    },
  },
  {
    id: "club", cat: "clubs", nom: "Xoriguer Club", icona: "img/club.png", beta: true,
    versio: "club/versio.json",        // instal·lador de Windows + APK + web (xoriguer.dev/versions/club/), beta (12/12/2026)
    web: "https://xoriguer.dev/xoriguer-club/",
    desc: {
      ca: "L'app del club ciclista: calendari de sortides amb un recorregut per a cada grup de ritme, cap de grup i escombra, i el temps previst a l'hora de sortir (pluja, vent i ratxes). Rutes GPX o TCX amb mapa, perfil i port més dur. Socis amb llicència, quota i fitxa d'emergència, passar llista, classificació de quilòmetres i repte del mes, cotxes compartits, comandes d'equipació i el protocol de seguretat. Comparteix cada sortida al grup amb un enllaç o un QR. Per al mòbil i per a l'ordinador. Sense compte, sense anuncis i amb les dades a l'aparell.",
      es: "La app del club ciclista: calendario de salidas con un recorrido para cada grupo de ritmo, jefe de grupo y escoba, y el tiempo previsto a la hora de salir (lluvia, viento y rachas). Rutas GPX o TCX con mapa, perfil y puerto más duro. Socios con licencia, cuota y ficha de emergencia, pasar lista, clasificación de kilómetros y reto del mes, coches compartidos, pedidos de equipación y el protocolo de seguridad. Comparte cada salida en el grupo con un enlace o un QR. Para el móvil y para el ordenador. Sin cuenta, sin anuncios y con los datos en el dispositivo.",
      fr: "L'appli du club cycliste : calendrier des sorties avec un parcours pour chaque groupe de niveau, capitaine de route et serre-file, et la météo prévue à l'heure du départ (pluie, vent et rafales). Parcours GPX ou TCX avec carte, profil et col le plus dur. Membres avec licence, cotisation et fiche d'urgence, appel des présents, classement des kilomètres et défi du mois, covoiturage, commandes de tenues et protocole de sécurité. Partagez chaque sortie au groupe avec un lien ou un QR. Sur téléphone et sur ordinateur. Sans compte, sans publicité, avec les données sur l'appareil.",
      en: "The cycling club app: a ride calendar with a route for each pace group, ride leader and sweeper, and the forecast at start time (rain, wind and gusts). GPX or TCX routes with map, elevation profile and hardest climb. Members with licence, fee and emergency card, roll call, mileage standings and a monthly challenge, car sharing, kit orders and the safety protocol. Share every ride with the group by link or QR code. On your phone and your computer. No account, no ads, data stays on your device.",
    },
  },
  {
    id: "fit", cat: "bicicleta", nom: "Xoriguer FIT", icona: "img/fit.png",
    versio: "fit/versio.json",         // instal·lador de Windows + APK (xoriguer.dev/versions/fit/)
    web: "https://xoriguer.dev/xoriguer-fit/",
    desc: {
      ca: "Repara sortides corruptes (FIT, GPX, TCX, .zip...) i analitza-les: gràfica de W′bal, zones de potència i pulsacions, i ports.",
      es: "Repara salidas corruptas (FIT, GPX, TCX, .zip...) y analízalas: gráfica de W′bal, zonas de potencia y pulsaciones, y puertos.",
      fr: "Répare les sorties corrompues (FIT, GPX, TCX, .zip...) et analyse-les : courbe W′bal, zones de puissance et de fréquence cardiaque, et cols.",
      en: "Repairs corrupted rides (FIT, GPX, TCX, .zip...) and analyses them: W′bal chart, power and heart-rate zones, and climbs.",
    },
  },
  {
    id: "placardiac", cat: "salut", nom: "Pla Cardíac", icona: "img/placardiac.png", salut: true,
    versio: "placardiac/versio.json",
    web: "https://xoriguer.dev/pla-cardiac/",
    apk: "https://xoriguer.dev/baixades/XoriguerPlaCardiac.apk",
    desc: {
      ca: "Pla d’exercici per a la rehabilitació cardíaca, adaptat a les indicacions del cardiòleg.",
      es: "Plan de ejercicio para la rehabilitación cardíaca, adaptado a las indicaciones del cardiólogo.",
      fr: "Programme d’exercices de réadaptation cardiaque, adapté aux consignes du cardiologue.",
      en: "Cardiac rehabilitation exercise plan, adapted to your cardiologist’s instructions.",
    },
  },
  {
    id: "menjarsa", cat: "salut", nom: "Xoriguer · Menjar més sa", icona: "img/menjarsa.png", salut: true,
    versio: "menjarsa/versio.json",   // només porta l'APK (no hi ha versió de Windows)
    windows: false,
    web: "https://xoriguer.dev/menjar-sa/",
    desc: {
      ca: "Escaneja un aliment i et diu si és bo per a tu, segons el teu perfil de salut.",
      es: "Escanea un alimento y te dice si es bueno para ti, según tu perfil de salud.",
      fr: "Scannez un aliment et découvrez s’il vous convient, selon votre profil de santé.",
      en: "Scan a food and find out whether it suits you, based on your health profile.",
    },
  },
  {
    id: "gasolina", cat: "cotxe", nom: "Gasolina a prop", icona: "img/gasolina.png",
    versio: "gasolina/versio.json",      // versió (i baixades) des de xoriguer.dev/versions
    windows: false,                    // app web (PWA) + APK d'Android
    web: "https://xoriguer.dev/gasolina/",
    apk: "https://xoriguer.dev/baixades/XoriguerGasolina.apk",
    desc: {
      ca: "Les gasolineres més barates del teu voltant, amb preus oficials, i si val la pena desviar-se. Sense anuncis.",
      es: "Las gasolineras más baratas a tu alrededor, con precios oficiales, y si vale la pena desviarse. Sin anuncios.",
      fr: "Les stations les moins chères autour de vous, aux prix officiels, et si le détour vaut le coup. Sans publicité.",
      en: "The cheapest petrol stations around you, with official prices, and whether a detour is worth it. No ads.",
    },
  },
  {
    id: "aparcament", cat: "cotxe", nom: "Xoriguer Aparcament", icona: "img/aparcament.png",
    versio: "aparcament/versio.json",      // versió (i baixades) des de xoriguer.dev/versions
    windows: false,                    // app web (PWA) + APK d'Android
    web: "https://xoriguer.dev/xoriguer-aparcament/",
    apk: "https://xoriguer.dev/baixades/XoriguerAparcament.apk",
    desc: {
      ca: "On has aparcat el cotxe? Guarda la posició, torna-hi a peu i controla el temps del parquímetre.",
      es: "¿Dónde has aparcado el coche? Guarda la posición, vuelve a pie y controla el tiempo del parquímetro.",
      fr: "Où est garée ta voiture ? Enregistre la position, retrouve-la à pied et surveille le temps du parcmètre.",
      en: "Where did you park? Save the spot, walk back to it and keep track of the parking meter.",
    },
  },
  {
    id: "salut", cat: "salut", nom: "Xoriguer Salut", icona: "img/salut.png", salut: true,
    versio: "salut/versio.json",       // instal·lador de Windows (R2) + APK d'Android (xoriguer.dev)
    desc: {
      ca: "Desa els PDF de les teves analítiques, informes i receptes. Llegeix els valors de les analítiques (colesterol, glucosa, ferro, tiroide...), et diu quins surten alts o baixos i quin és el rang normal, i te’n mostra l’evolució amb gràfics. Explica les paraules tècniques dels informes i, amb un botó, prepara la pregunta perquè Claude t’ho expliqui amb paraules senzilles. Per a Android i Windows; tot es queda al teu aparell.",
      es: "Guarda los PDF de tus analíticas, informes y recetas. Lee los valores de las analíticas (colesterol, glucosa, hierro, tiroides...), te dice cuáles salen altos o bajos y cuál es el rango normal, y te muestra su evolución con gráficos. Explica las palabras técnicas de los informes y, con un botón, prepara la pregunta para que Claude te lo explique con palabras sencillas. Para Android y Windows; todo se queda en tu dispositivo.",
      fr: "Conservez les PDF de vos analyses, comptes rendus et ordonnances. L’app lit les valeurs des analyses (cholestérol, glucose, fer, thyroïde...), indique celles qui sont élevées ou basses et la norme, et en montre l’évolution en graphiques. Elle explique les mots techniques des comptes rendus et, d’un bouton, prépare la question pour que Claude vous l’explique simplement. Pour Android et Windows ; tout reste sur votre appareil.",
      en: "Keep the PDFs of your blood tests, medical reports and prescriptions. It reads the test values (cholesterol, glucose, iron, thyroid...), tells you which are high or low and what the normal range is, and charts how they change over time. It explains the technical words in reports and, with one button, prepares the question so Claude can explain it in plain words. For Android and Windows; everything stays on your device.",
    },
  },
  {
    id: "sos", cat: "salut", nom: "Xoriguer SOS", icona: "img/sos.png",
    windows: false,                    // app web (PWA, també per a iPhone) + APK d'Android (sos/versio.json)
    versio: "sos/versio.json",
    web: "https://xoriguer.dev/xoriguer-sos/",
    desc: {
      ca: "Botó d’emergència per a gent gran: mantén-lo premut i envia la teva ubicació per SMS als contactes i truca al 112. Compte enrere per cancel·lar, mode prova, fitxa mèdica i sirena. No substitueix els serveis d’emergència.",
      es: "Botón de emergencia para personas mayores: mantenlo pulsado y envía tu ubicación por SMS a los contactos y llama al 112. Cuenta atrás para cancelar, modo prueba, ficha médica y sirena. No sustituye a los servicios de emergencia.",
      fr: "Bouton d’urgence pour les personnes âgées : maintenez-le appuyé pour envoyer votre position par SMS à vos contacts et appeler le 112. Compte à rebours pour annuler, mode essai, fiche médicale et sirène. Ne remplace pas les services d’urgence.",
      en: "An emergency button for older people: hold it down to text your location to your contacts and call 112. Countdown to cancel, test mode, medical card and siren. Does not replace the emergency services.",
    },
  },
  {
    id: "radars", cat: "cotxe", nom: "Xoriguer Radars", icona: "img/radars.png",
    versio: "radars/versio.json",      // versió (i baixades) des de xoriguer.dev/versions
    windows: false,                    // app web (PWA) + APK d'Android
    web: "https://xoriguer.dev/xoriguer-radars/",
    apk: "https://xoriguer.dev/baixades/XoriguerRadars.apk",
    desc: {
      ca: "T’avisa per veu dels radars fixos i trams que tens al davant (DGT, Trànsit i França), també pel Bluetooth del cotxe i amb la pantalla apagada. Velocitat mitjana als trams, incidències de trànsit i mapa sense connexió.",
      es: "Te avisa por voz de los radares fijos y de tramo que tienes delante (DGT, Tráfico de Cataluña y Francia), también por el Bluetooth del coche y con la pantalla apagada. Velocidad media en tramos, incidencias de tráfico y mapa sin conexión.",
      fr: "Vous prévient à voix haute des radars fixes et tronçons devant vous (Espagne, Catalogne ; en France, zones de danger uniquement), aussi par le Bluetooth de la voiture et écran éteint. Vitesse moyenne, trafic et carte hors ligne.",
      en: "Spoken alerts for the fixed and average-speed cameras ahead of you (Spain, Catalonia, and danger zones in France), also over the car’s Bluetooth and with the screen off. Average-speed tracking, traffic incidents and offline maps.",
    },
  },
  {
    id: "mapes", cat: "cotxe", nom: "Xoriguer Mapes", icona: "img/mapes.png",
    versio: "mapes/versio.json",       // APK d'Android (14/12/2026; 79 MB, a baixades.xoriguer.dev) + web
    windows: false,
    web: "https://xoriguer.dev/xoriguer-mapes/",
    desc: {
      ca: "Navegador per al cotxe amb l'estil d'Apple Maps: rutes amb alternatives, veu en 6 idiomes, carrils i sortides, semàfors, radars, obres i retencions, evitar peatges, gasolineres amb el preu del dia i llocs a prop de la destinació. Ordres de veu amb «Ei Xoriguer», Android Auto, on has aparcat el cotxe i rutes i cerca sense connexió per a Espanya i Andorra. Sense anuncis ni compte.",
      es: "Navegador para el coche con el estilo de Apple Maps: rutas con alternativas, voz en 6 idiomas, carriles y salidas, semáforos, radares, obras y retenciones, evitar peajes, gasolineras con el precio del día y lugares cerca del destino. Órdenes de voz con «Ei Xoriguer», Android Auto, dónde has aparcado el coche y rutas y búsqueda sin conexión para España y Andorra. Sin anuncios ni cuenta.",
      fr: "Navigation pour la voiture dans le style d'Apple Plans : itinéraires avec alternatives, voix en 6 langues, voies et sorties, feux, radars, travaux et bouchons, éviter les péages, stations-service avec le prix du jour et lieux près de la destination. Commandes vocales avec « Ei Xoriguer », Android Auto, où vous êtes garé, et itinéraires et recherche hors ligne pour l'Espagne et l'Andorre. Sans publicité ni compte.",
      en: "Car navigation in the style of Apple Maps: routes with alternatives, voice in 6 languages, lanes and exits, traffic lights, speed cameras, roadworks and traffic jams, avoid tolls, fuel stations with today's price and places near your destination. Voice commands with \"Ei Xoriguer\", Android Auto, where you parked, and offline routes and search for Spain and Andorra. No ads, no account.",
    },
  },
  {
    id: "missatges", cat: "cotxe", nom: "Xoriguer Missatges", icona: "img/missatges.png",
    versio: "missatges/versio.json",   // APK d'Android (17/12/2026; 0,2 MB): codi a Xoriguer-Mapes/missatges
    windows: false,
    desc: {
      ca: "Llegeix en veu alta els missatges de WhatsApp, Telegram, Signal i SMS mentre condueixes, fa sonar les notes de veu de WhatsApp i et deixa contestar dictant (només envia si dius «sí»). S'engega sola quan el mòbil es connecta al Bluetooth del cotxe. Els missatges no surten del mòbil. Android 13 o més nou: després d'instal·lar-la, ves a Ajustos → Aplicacions → Missatges → ⋮ → «Permet la configuració restringida» per poder-li donar l'accés a les notificacions. Play Protect pot avisar que és una app desconeguda.",
      es: "Lee en voz alta los mensajes de WhatsApp, Telegram, Signal y SMS mientras conduces, reproduce las notas de voz de WhatsApp y te deja contestar dictando (solo envía si dices «sí»). Se activa sola cuando el móvil se conecta al Bluetooth del coche. Los mensajes no salen del móvil. Android 13 o más nuevo: después de instalarla, ve a Ajustes → Aplicaciones → Missatges → ⋮ → «Permitir ajustes restringidos» para poder darle el acceso a las notificaciones. Play Protect puede avisar de que es una app desconocida.",
      fr: "Lit à voix haute vos messages WhatsApp, Telegram, Signal et SMS pendant que vous conduisez, joue les messages vocaux WhatsApp et vous permet de répondre en dictant (n'envoie que si vous dites « oui »). Se lance toute seule quand le téléphone se connecte au Bluetooth de la voiture. Les messages ne quittent pas le téléphone. Android 13 ou plus récent : après l'installation, allez dans Paramètres → Applications → Missatges → ⋮ → « Autoriser les paramètres restreints » pour pouvoir lui donner l'accès aux notifications. Play Protect peut signaler une application inconnue.",
      en: "Reads your WhatsApp, Telegram, Signal and SMS messages aloud while you drive, plays WhatsApp voice notes and lets you reply by dictating (it only sends if you say \"yes\"). It starts by itself when the phone connects to the car's Bluetooth. Messages never leave the phone. Android 13 or newer: after installing it, go to Settings → Apps → Missatges → ⋮ → \"Allow restricted settings\" so you can give it notification access. Play Protect may warn that it's an unknown app.",
    },
  },
  {
    id: "soci", cat: "utils", nom: "Xoriguer Soci", icona: "img/soci.png",
    versio: "soci/versio.json",      // versió i APK (65 MB, a baixades.xoriguer.dev) des de xoriguer.dev/versions
    windows: false,                    // APK d'Android (la web només avisa amb la pàgina oberta)
    web: "https://xoriguer.dev/xoriguer-soci/",
    apk: "https://github.com/Xorigu3r/xoriguer-soci/releases/download/v1.2.1/XoriguerSoci.apk",
    desc: {
      ca: "Assistent de veu que t’avisa parlant: «hey soci, quan arribi al Mercadona compra llet», «recorda’m la pastilla cada dia a les 9 fins que ho faci». Li respons parlant («fet», «d’aquí 10 minuts»), canvies el que ja hi ha («mou el dentista a divendres»), «on he aparcat?», llistes per lloc, notes i calendari. «Hey soci» sense connexió. Sense comptes: res del que apuntes surt del mòbil (només es connecta per buscar actualitzacions).",
      es: "Asistente de voz que te avisa hablando: «hey soci, cuando llegue al Mercadona compra leche», «recuérdame la pastilla cada día a las 9 hasta que lo haga». Le respondes hablando («hecho», «dentro de 10 minutos»), cambias lo que ya hay («mueve el dentista al viernes»), «¿dónde he aparcado?», listas por lugar, notas y calendario. «Hey soci» sin conexión. Sin cuentas: nada de lo que apuntas sale del móvil (solo se conecta para buscar actualizaciones).",
      fr: "Assistant vocal qui vous prévient à voix haute : « hey soci, quand j’arrive chez Lidl, achète du lait », « rappelle-moi le médicament tous les jours à 9 h jusqu’à ce que je le fasse ». Vous lui répondez de vive voix (« fait », « dans 10 minutes »), modifiez ce qui existe (« déplace le dentiste à vendredi »), « où est ma voiture ? », listes par lieu, notes et calendrier. « Hey soci » hors connexion. Sans compte : rien de ce que vous notez ne quitte le téléphone (il se connecte seulement pour les mises à jour).",
      en: "A voice assistant that reminds you out loud: “hey soci, when I get to Tesco buy milk”, “remind me to take my pill every day at 9 and keep reminding me”. Reply by voice (“done”, “in 10 minutes”), change what’s there (“move the dentist to Friday”), “where did I park?”, lists by place, notes and calendar. Offline “hey soci”. No accounts: nothing you note leaves your phone (it only connects to check for updates).",
    },
  },
  {
    id: "notificacions", cat: "utils", nom: "Xoriguer Notificacions", icona: "img/notificacions.png",
    versio: "notificacions/versio.json",      // versió (i baixades) des de xoriguer.dev/versions
    windows: false,                    // APK d'Android (la web només ensenya l'app: no pot llegir notificacions)
    web: "https://xoriguer.dev/xoriguer-notificacions/",
    apk: "https://xoriguer.dev/baixades/XoriguerNotificacions.apk",
    desc: {
      ca: "Gestiona les notificacions del mòbil amb regles: ignora les que no vols, silencia les ràfegues de missatges, posposa-les en lots, alerta pròpia per a una persona, resposta automàtica, recordatori, alarma i mode secret. Desfer i historial. Res surt del mòbil (només es connecta per buscar actualitzacions).",
      es: "Gestiona las notificaciones del móvil con reglas: ignora las que no quieres, silencia las ráfagas de mensajes, posponlas en lotes, alerta propia para una persona, respuesta automática, recordatorio, alarma y modo secreto. Deshacer e historial. Nada sale del móvil (solo se conecta para buscar actualizaciones).",
      fr: "Gérez les notifications du téléphone avec des règles : ignorez celles que vous ne voulez pas, calmez les rafales de messages, recevez-les par lots, alerte propre pour une personne, réponse automatique, rappel, alarme et mode secret. Annuler et historique. Rien ne quitte le téléphone (il se connecte seulement pour les mises à jour).",
      en: "Manage your phone’s notifications with rules: ignore the ones you don’t want, quiet message bursts, batch them, custom alerts for a person, auto-reply, reminders, alarms and secret mode. Undo and history. Nothing leaves your phone (it only connects to check for updates).",
    },
  },
  {
    id: "onsoc", cat: "utils", nom: "Xoriguer On Sóc", icona: "img/onsoc.png",
    versio: "onsoc/versio.json",      // versió (i baixades) des de xoriguer.dev/versions
    windows: false,                    // app web (PWA, també per a iPhone) + APK d'Android
    web: "https://xoriguer.dev/xoriguer-onsoc/",
    apk: "https://xoriguer.dev/baixades/XoriguerOnSoc.apk",
    desc: {
      ca: "On és la família? Ubicació compartida i xifrada, avís quan arriben o surten d’un lloc, «acompanya’m» amb SOS automàtic, recorregut de 7 dies, fitxa mèdica i botó SOS. Sense comptes: només un codi de família.",
      es: "¿Dónde está la familia? Ubicación compartida y cifrada, aviso cuando llegan o salen de un lugar, «acompáñame» con SOS automático, recorrido de 7 días, ficha médica y botón SOS. Sin cuentas: solo un código de familia.",
      fr: "Où est la famille ? Position partagée et chiffrée, alerte quand ils arrivent ou quittent un lieu, « accompagne-moi » avec SOS automatique, trajet sur 7 jours, fiche médicale et bouton SOS. Sans compte : juste un code de famille.",
      en: "Where’s the family? Encrypted location sharing, alerts when they arrive at or leave a place, “walk me home” with automatic SOS, 7-day route history, medical card and an SOS button. No accounts: just a family code.",
    },
  },
  {
    id: "dvdusb", cat: "utils", nom: "Xoriguer DVD·USB", icona: "img/dvdusb.png",
    versio: "dvdusb/versio.json",       // instal·lador de Windows (xoriguer.dev)
    desc: {
      ca: "Passa la música d'un CD i el vídeo d'un DVD, Blu-ray o Vídeo CD a una carpeta o directament al USB, en tres passos. Noms i caràtules d'Internet, FLAC i MP3, MKV i MP4, rescat de fotos i vídeos de discos fets malbé i imatges ISO, BIN/CUE i NRG. Gratuït i sense anuncis.",
      es: "Pasa la música de un CD y el vídeo de un DVD, Blu-ray o Vídeo CD a una carpeta o directamente al USB, en tres pasos. Nombres y carátulas de Internet, FLAC y MP3, MKV y MP4, rescate de fotos y vídeos de discos dañados e imágenes ISO, BIN/CUE y NRG. Gratis y sin anuncios.",
      fr: "Copiez la musique d’un CD et la vidéo d’un DVD, Blu-ray ou Vidéo CD dans un dossier ou directement sur une clé USB, en trois étapes. Noms et pochettes depuis Internet, FLAC et MP3, MKV et MP4, récupération de photos et vidéos de disques abîmés et images ISO, BIN/CUE et NRG. Gratuit et sans publicité.",
      en: "Copy the music from a CD and the video from a DVD, Blu-ray or Video CD to a folder or straight to a USB drive, in three steps. Names and covers from the Internet, FLAC and MP3, MKV and MP4, photo and video rescue from damaged discs, and ISO, BIN/CUE and NRG images. Free and ad-free.",
    },
  },
  {
    id: "compactador", cat: "utils", nom: "Xoriguer Compactador", icona: "img/compactador.png",
    versio: "compactador/versio.json",      // versió (i baixades) des de xoriguer.dev/versions
    windows: "https://github.com/Xorigu3r/xorigu3r.github.io/releases/download/baixades/XoriguerCompactador-Instalador.exe",
    web: "https://xoriguer.dev/xoriguer-compactador/",
    apk: "https://xoriguer.dev/baixades/XoriguerCompactador.apk",
    desc: {
      ca: "Comprimeix i descomprimeix ZIP, RAR, 7Z, TAR, GZ, ISO i 40 formats més, amb contrasenya i en parts. Vista prèvia, prova i conversió. Gratuït, sense anuncis i sense Internet: res surt del teu aparell.",
      es: "Comprime y descomprime ZIP, RAR, 7Z, TAR, GZ, ISO y 40 formatos más, con contraseña y en partes. Vista previa, prueba y conversión. Gratis, sin anuncios y sin Internet: nada sale de tu dispositivo.",
      fr: "Compressez et décompressez ZIP, RAR, 7Z, TAR, GZ, ISO et 40 autres formats, avec mot de passe et en plusieurs parties. Aperçu, test et conversion. Gratuit, sans publicité et sans Internet : rien ne quitte votre appareil.",
      en: "Compress and extract ZIP, RAR, 7Z, TAR, GZ, ISO and 40 more formats, with passwords and split archives. Preview, test and convert. Free, no ads and no Internet: nothing leaves your device.",
    },
  },
  {
    id: "pdf", cat: "utils", nom: "Xoriguer PDF", icona: "img/pdf.png",
    versio: "pdf/versio.json",          // instal·lador de Windows, AppImage de Linux i APK (xoriguer.dev)
    web: "https://xoriguer.dev/xoriguer-pdf/",
    desc: {
      ca: "Lector i editor de PDF complet: ressalta, anota, omple formularis, signa, organitza pàgines, combina, divideix, redueix la mida, posa contrasenya i tapa dades. Gratuït, sense anuncis i sense Internet: res surt del teu aparell.",
      es: "Lector y editor de PDF completo: resalta, anota, rellena formularios, firma, organiza páginas, combina, divide, reduce el tamaño, pone contraseña y tapa datos. Gratis, sin anuncios y sin Internet: nada sale de tu dispositivo.",
      fr: "Lecteur et éditeur PDF complet : surlignez, annotez, remplissez des formulaires, signez, organisez les pages, fusionnez, divisez, réduisez la taille, protégez par mot de passe et caviardez. Gratuit, sans publicité et sans Internet : rien ne quitte votre appareil.",
      en: "A complete PDF reader and editor: highlight, annotate, fill in forms, sign, organise pages, merge, split, reduce size, add passwords and redact. Free, no ads and no Internet: nothing leaves your device.",
    },
    notaLinux: {
      ca: "Linux: AppImage (dona-li permís d’execució i obre-la). També hi ha el paquet .deb a xoriguer.dev.",
      es: "Linux: AppImage (dale permiso de ejecución y ábrela). También está el paquete .deb en xoriguer.dev.",
      fr: "Linux : AppImage (rendez-la exécutable et ouvrez-la). Le paquet .deb est aussi sur xoriguer.dev.",
      en: "Linux: AppImage (make it executable and open it). A .deb package is also available on xoriguer.dev.",
    },
  },
  {
    id: "excel", cat: "utils", nom: "Xoriguer Excel", icona: "img/excel.png",
    versio: "excel/versio.json",       // instal·lador de Windows + APK (xoriguer.dev)
    web: "https://xoriguer.dev/xoriguer-excel/",
    desc: {
      ca: "Full de càlcul àgil i molt ràpid: crea, obre i edita Excel (.xlsx, .xls, .xlsm, .xlsb), OpenDocument (.ods) i CSV. Més de 150 fórmules (també en català: SUMA, SI, CERCAV...), formats, diversos fulls, ordenar, cercar i omplir sèries. Obre fitxers enormes sense esperes. Gratuït, sense anuncis i sense Internet: res surt del teu aparell.",
      es: "Hoja de cálculo ágil y muy rápida: crea, abre y edita Excel (.xlsx, .xls, .xlsm, .xlsb), OpenDocument (.ods) y CSV. Más de 150 fórmulas (también en castellano: SUMA, SI, BUSCARV...), formatos, varias hojas, ordenar, buscar y rellenar series. Abre archivos enormes sin esperas. Gratis, sin anuncios y sin Internet: nada sale de tu dispositivo.",
      fr: "Tableur agile et très rapide : créez, ouvrez et modifiez des fichiers Excel (.xlsx, .xls, .xlsm, .xlsb), OpenDocument (.ods) et CSV. Plus de 150 formules (aussi en français : SOMME, SI, RECHERCHEV...), mise en forme, plusieurs feuilles, tri, recherche et séries. Ouvre les fichiers énormes sans attendre. Gratuit, sans publicité et sans Internet : rien ne quitte votre appareil.",
      en: "A fast, simple spreadsheet: create, open and edit Excel (.xlsx, .xls, .xlsm, .xlsb), OpenDocument (.ods) and CSV files. Over 150 formulas, formatting, multiple sheets, sorting, find and fill series. Opens huge files without waiting. Free, no ads and no Internet: nothing leaves your device.",
    },
  },
  {
    id: "facturacio", cat: "utils", nom: "Xoriguer Facturació", icona: "img/facturacio.png",
    versio: "facturacio/versio.json",     // instal·lador de Windows (xoriguer.dev)
    web: "https://xoriguer.dev/xoriguer-facturacio/",
    desc: {
      ca: "Fes factures i pressupostos en un moment: clients, productes, IVA per línia, descomptes i IRPF, PDF amb el teu logo, enviament per correu (també Hotmail), cobraments, factures recurrents, recordatoris i Excel per al gestor. VeriFactu preparat per activar-lo. Gratuït, sense anuncis i tot al teu ordinador.",
      es: "Haz facturas y presupuestos en un momento: clientes, productos, IVA por línea, descuentos e IRPF, PDF con tu logo, envío por correo (también Hotmail), cobros, facturas recurrentes, recordatorios y Excel para el gestor. VeriFactu preparado para activarlo. Gratis, sin anuncios y todo en tu ordenador.",
      fr: "Faites vos factures et devis en un instant : clients, produits, TVA par ligne, remises, PDF avec votre logo, envoi par e-mail (Hotmail aussi), encaissements, factures récurrentes, rappels et Excel pour le comptable. VeriFactu prêt à activer. Gratuit, sans publicité et tout sur votre ordinateur.",
      en: "Make invoices and quotes in no time: customers, products, VAT per line, discounts and IRPF, PDFs with your logo, e-mail sending (Hotmail too), payments, recurring invoices, reminders and Excel for your accountant. VeriFactu ready to turn on. Free, ad-free and all on your computer.",
    },
  },
  {
    id: "factures", cat: "utils", nom: "Xoriguer Factures", icona: "img/factures.png",
    versio: "factures/versio.json",     // instal·lador de Windows + APK (xoriguer.dev)
    web: "https://xoriguer.dev/xoriguer-factures/",
    desc: {
      ca: "Busca al teu Hotmail o Outlook.com les factures entre dues dates, en llegeix la data, l’emissor, el NIF, la base, l’IVA i el total, i les envia al gestor en PDF o en ZIP amb un full resum en Excel. Recordatori dels trimestres i fotos de tiquets. Gratuït i sense anuncis.",
      es: "Busca en tu Hotmail u Outlook.com las facturas entre dos fechas, lee la fecha, el emisor, el NIF, la base, el IVA y el total, y las envía al gestor en PDF o en ZIP con una hoja resumen en Excel. Recordatorio de los trimestres y fotos de tiques. Gratis y sin anuncios.",
      fr: "Cherche dans votre Hotmail ou Outlook.com les factures entre deux dates, en lit la date, l’émetteur, le n° fiscal, le HT, la TVA et le TTC, et les envoie à votre comptable en PDF ou en ZIP avec un récapitulatif Excel. Rappel des trimestres et photos de tickets. Gratuit et sans publicité.",
      en: "Finds the invoices in your Hotmail or Outlook.com between two dates, reads the date, issuer, tax ID, net, VAT and total, and sends them to your accountant as PDFs or a ZIP with an Excel summary. Quarterly reminders and receipt photos. Free and ad-free.",
    },
  },
  {
    id: "musica", cat: "utils", nom: "Xoriguer Música", icona: "img/musica.png",
    versio: "musica/versio.json",       // instal·lador de Windows + APK (xoriguer.dev)
    web: "https://xoriguer.dev/xoriguer-musica/",
    desc: {
      ca: "Reproductor de música senzill però complet: àlbums, artistes, carpetes i llistes, cua, aleatori, fosa entre cançons, equalitzador de 10 bandes, lletres sincronitzades, temporitzador per dormir i controls a la pantalla de bloqueig. Gratuït, sense anuncis i sense comptes.",
      es: "Reproductor de música sencillo pero completo: álbumes, artistas, carpetas y listas, cola, aleatorio, fundido entre canciones, ecualizador de 10 bandas, letras sincronizadas, temporizador para dormir y controles en la pantalla de bloqueo. Gratis, sin anuncios y sin cuentas.",
      fr: "Un lecteur de musique simple mais complet : albums, artistes, dossiers et playlists, file d’attente, aléatoire, fondu enchaîné, égaliseur 10 bandes, paroles synchronisées, minuterie de sommeil et commandes sur l’écran de verrouillage. Gratuit, sans publicité et sans compte.",
      en: "A simple yet complete music player: albums, artists, folders and playlists, queue, shuffle, crossfade, a 10-band equaliser, synced lyrics, a sleep timer and lock-screen controls. Free, no ads and no accounts.",
    },
  },
  {
    id: "arxius", cat: "utils", nom: "Xoriguer Arxius", icona: "img/arxius.png",
    windows: false,                    // APK d'Android (arxius/versio.json); la web és una demostració amb arxius d'exemple
    versio: "arxius/versio.json",
    web: "https://xoriguer.dev/xoriguer-arxius/",
    desc: {
      ca: "Explorador d’arxius per a Android: copia, mou, comprimeix (ZIP amb contrasenya, RAR, 7z), veu fotos, vídeos i textos, allibera espai, troba duplicats, carpeta segura xifrada i passa arxius a l’ordinador per wifi. Gratuït, sense anuncis i res surt del mòbil.",
      es: "Explorador de archivos para Android: copia, mueve, comprime (ZIP con contraseña, RAR, 7z), ve fotos, vídeos y textos, libera espacio, encuentra duplicados, carpeta segura cifrada y pasa archivos al ordenador por wifi. Gratis, sin anuncios y nada sale del móvil.",
      fr: "Explorateur de fichiers pour Android : copiez, déplacez, compressez (ZIP avec mot de passe, RAR, 7z), voyez photos, vidéos et textes, libérez de l’espace, trouvez les doublons, dossier sécurisé chiffré et transfert vers l’ordinateur par wifi. Gratuit, sans publicité, rien ne quitte le téléphone.",
      en: "A file explorer for Android: copy, move, compress (password ZIP, RAR, 7z), view photos, videos and text, free up space, find duplicates, an encrypted secure folder and Wi-Fi transfer to your computer. Free, no ads and nothing leaves your phone.",
    },
  },
  {
    id: "galeria", cat: "utils", nom: "Xoriguer Galeria", icona: "img/galeria.png",
    windows: false,                    // APK d'Android (galeria/versio.json); la web és una demostració amb fotos d'exemple
    versio: "galeria/versio.json",
    web: "https://xoriguer.dev/xoriguer-galeria/",
    desc: {
      ca: "Galeria de fotos i vídeos ràpida i ben organitzada: per dies i mesos, àlbums, preferides, records («avui fa un any»), editor (retallar, girar, ajustos i filtres), cerca, paperera, presentació, moure i copiar a àlbums, i la informació de cada foto amb el lloc al mapa. Gratuïta, sense anuncis i res surt del mòbil.",
      es: "Galería de fotos y vídeos rápida y bien organizada: por días y meses, álbumes, favoritas, recuerdos («hoy hace un año»), editor (recortar, girar, ajustes y filtros), búsqueda, papelera, presentación, mover y copiar a álbumes, y la información de cada foto con el lugar en el mapa. Gratis, sin anuncios y nada sale del móvil.",
      fr: "Une galerie de photos et vidéos rapide et bien organisée : par jour et par mois, albums, favoris, souvenirs (« il y a un an aujourd’hui »), éditeur (recadrer, pivoter, réglages et filtres), recherche, corbeille, diaporama, déplacer et copier vers des albums, et les infos de chaque photo avec le lieu sur la carte. Gratuite, sans publicité, rien ne quitte le téléphone.",
      en: "A fast, well-organised photo and video gallery: by day and month, albums, favourites, memories (“1 year ago today”), an editor (crop, rotate, adjustments and filters), search, bin, slideshow, move and copy to albums, and each photo’s details with its location on a map. Free, no ads and nothing leaves your phone.",
    },
  },
  {
    id: "trucades", cat: "utils", nom: "Xoriguer Trucades", icona: "img/trucades.png",
    windows: false,                    // APK d'Android (trucades/versio.json): telèfon predeterminat
    versio: "trucades/versio.json",
    desc: {
      ca: "Telèfon i contactes per substituir l’app de trucades del mòbil: teclat amb cerca de contactes, recents agrupades i perdudes, contactes (crear, editar, favorits), pantalla de trucada pròpia també amb el mòbil bloquejat, doble SIM, conferència i números bloquejats. Sense anuncis: res surt del mòbil.",
      es: "Teléfono y contactos para sustituir la app de llamadas del móvil: teclado con búsqueda de contactos, recientes agrupadas y perdidas, contactos (crear, editar, favoritos), pantalla de llamada propia también con el móvil bloqueado, doble SIM, conferencia y números bloqueados. Sin anuncios: nada sale del móvil.",
      fr: "Téléphone et contacts pour remplacer l’app d’appels du téléphone : clavier avec recherche de contacts, appels récents groupés et manqués, contacts (créer, modifier, favoris), écran d’appel propre même téléphone verrouillé, double SIM, conférence et numéros bloqués. Sans publicité : rien ne quitte le téléphone.",
      en: "Phone and contacts to replace your phone’s calling app: keypad with contact search, grouped recents and missed calls, contacts (create, edit, favourites), its own call screen even when the phone is locked, dual SIM, conference calls and blocked numbers. No ads: nothing leaves your phone.",
    },
  },
  {
    id: "caducitats", cat: "utils", nom: "Xoriguer Caducitats", icona: "img/caducitats.png",
    windows: false,                    // APK d'Android (caducitats/versio.json): avisos diaris amb el mòbil
    versio: "caducitats/versio.json",
    desc: {
      ca: "Perquè no se’t passi res de data: aliments de la nevera, medicaments, el DNI, el passaport, l’ITV, l’assegurança... Apunta quan caduca cada cosa i el mòbil t’avisa uns dies abans, cada dia a l’hora que triïs. Funciona sense Internet, en 4 idiomes, sense anuncis i res surt del mòbil.",
      es: "Para que no se te pase nada de fecha: alimentos de la nevera, medicamentos, el DNI, el pasaporte, la ITV, el seguro... Apunta cuándo caduca cada cosa y el móvil te avisa unos días antes, cada día a la hora que elijas. Funciona sin Internet, en 4 idiomas, sin anuncios y nada sale del móvil.",
      fr: "Pour ne plus rien laisser périmer : aliments du frigo, médicaments, carte d’identité, passeport, contrôle technique, assurance... Notez la date d’expiration de chaque chose et le téléphone vous prévient quelques jours avant, chaque jour à l’heure choisie. Fonctionne sans Internet, en 4 langues, sans publicité et rien ne quitte le téléphone.",
      en: "So nothing slips past its date: food in the fridge, medicines, your ID card, passport, MOT, insurance... Note when each thing expires and your phone reminds you a few days before, every day at the time you choose. Works offline, in 4 languages, with no ads, and nothing leaves your phone.",
    },
  },
  {
    id: "xoriweb", cat: "utils", nom: "XoriWeb", icona: "img/xoriweb.png",
    windows: false,                    // APK d'Android (xoriweb/versio.json; 92 MB, a baixades.xoriguer.dev)
    versio: "xoriweb/versio.json",
    desc: {
      ca: "Navegador web privat i segur amb el motor de Firefox: bloqueja rastrejadors i anuncis (i uBlock Origin amb un toc), protegeix l’empremta digital, només HTTPS, DNS xifrat, pestanyes privades, bloqueig amb empremta, traducció de pàgines dins el mòbil i barra a dalt o a baix. Sense telemetria, sense anuncis i sense comptes.",
      es: "Navegador web privado y seguro con el motor de Firefox: bloquea rastreadores y anuncios (y uBlock Origin con un toque), protege la huella digital, solo HTTPS, DNS cifrado, pestañas privadas, bloqueo con huella, traducción de páginas en el móvil y barra arriba o abajo. Sin telemetría, sin anuncios y sin cuentas.",
      fr: "Navigateur web privé et sûr avec le moteur de Firefox : bloque les traqueurs et les publicités (et uBlock Origin en un geste), protège contre l’empreinte numérique, HTTPS uniquement, DNS chiffré, onglets privés, verrouillage par empreinte, traduction des pages sur le téléphone et barre en haut ou en bas. Sans télémétrie, sans publicité et sans compte.",
      en: "A private, secure web browser built on the Firefox engine: blocks trackers and ads (plus uBlock Origin in one tap), fingerprinting protection, HTTPS-only, encrypted DNS, private tabs, fingerprint lock, on-device page translation and a top or bottom address bar. No telemetry, no ads and no accounts.",
    },
  },
  {
    id: "temps", cat: "utils", nom: "Xoriguer Temps", icona: "img/temps.png",
    windows: false,                    // APK d'Android (temps/versio.json)
    versio: "temps/versio.json",
    desc: {
      ca: "La previsió del temps clara i completa: ara, per hores i 16 dies, pluja dels pròxims minuts, consells pràctics, qualitat de l’aire i pol·len, radar de pluja animat i comparativa dels millors models (ECMWF, ICON, Météo-France, Met Office, GFS) amb índex de fiabilitat. Sense comptes ni anuncis.",
      es: "La previsión del tiempo clara y completa: ahora, por horas y 16 días, lluvia de los próximos minutos, consejos prácticos, calidad del aire y polen, radar de lluvia animado y comparativa de los mejores modelos (ECMWF, ICON, Météo-France, Met Office, GFS) con índice de fiabilidad. Sin cuentas ni anuncios.",
      fr: "La météo claire et complète : maintenant, heure par heure et sur 16 jours, pluie des prochaines minutes, conseils pratiques, qualité de l’air et pollen, radar de pluie animé et comparaison des meilleurs modèles (ECMWF, ICON, Météo-France, Met Office, GFS) avec indice de fiabilité. Sans compte ni publicité.",
      en: "A clear, complete weather forecast: now, hourly and 16 days, rain in the next minutes, practical tips, air quality and pollen, an animated rain radar and a comparison of the best models (ECMWF, ICON, Météo-France, Met Office, GFS) with a confidence rating. No accounts, no ads.",
    },
  },
  {
    id: "pages", cat: "agricultura", nom: "Xoriguer APàges", icona: "img/pages.png",
    versio: "pages/versio.json",        // instal·lador de Windows i APK d'Android (xoriguer.dev)
    desc: {
      ca: "El quadern del pagès: què toca sembrar, plantar i collir cada mes a Catalunya (litoral, interior i muntanya), si cal regar segons la pluja prevista i l’evaporació, quan és bon moment per tractar, avisos de glaçada i les llunes. Registre de finques, sembres amb rotació, collites, tractaments fitosanitaris (quadern de camp), despeses (taller, fitosanitaris, gasoil, sous...) i comptes per finca i per hectàrea, amb exportació a Excel. Sense comptes ni anuncis.",
      es: "El cuaderno del agricultor: qué toca sembrar, plantar y cosechar cada mes en Cataluña (litoral, interior y montaña), si hay que regar según la lluvia prevista y la evaporación, cuándo es buen momento para tratar, avisos de helada y las lunas. Registro de fincas, siembras con rotación, cosechas, tratamientos fitosanitarios (cuaderno de campo), gastos (taller, fitosanitarios, gasóleo, sueldos...) y cuentas por finca y por hectárea, con exportación a Excel. Sin cuentas ni anuncios.",
      fr: "Le carnet du paysan : quoi semer, planter et récolter chaque mois en Catalogne (littoral, intérieur et montagne), faut-il arroser selon la pluie prévue et l’évaporation, quand traiter, alertes de gel et phases de la lune. Registre des parcelles, semis avec rotation, récoltes, traitements phytosanitaires, dépenses (atelier, produits, gazole, salaires...) et comptes par parcelle et par hectare, export Excel. Sans compte ni publicité.",
      en: "The farmer’s notebook: what to sow, plant and harvest each month in Catalonia (coast, inland and mountains), whether to water based on forecast rain and evaporation, when it’s safe to spray, frost alerts and moon phases. Records of fields, plantings with crop rotation, harvests, plant-protection treatments (spray log), expenses (workshop, chemicals, diesel, wages...) and accounts per field and per hectare, with Excel export. No accounts, no ads.",
    },
  },
  {
    id: "calendari", cat: "utils", nom: "Xoriguer Calendari", icona: "img/calendari.png",
    windows: false,                    // APK d'Android (calendari/versio.json)
    versio: "calendari/versio.json",
    desc: {
      ca: "Calendari clar i complet: mes, setmana, dia i agenda; esdeveniments que es repeteixen com vulguis, avisos, resum del dia, calendaris de colors, festius de Catalunya, edat dels aniversaris, cerca, giny per a l’escriptori i importar o exportar .ics (Google Calendar, Outlook, iPhone). Sense comptes ni anuncis: tot queda al mòbil.",
      es: "Calendario claro y completo: mes, semana, día y agenda; eventos que se repiten como quieras, avisos, resumen del día, calendarios de colores, festivos de Cataluña, edad en los cumpleaños, búsqueda, widget para el escritorio e importar o exportar .ics (Google Calendar, Outlook, iPhone). Sin cuentas ni anuncios: todo queda en el móvil.",
      fr: "Un calendrier clair et complet : mois, semaine, jour et agenda ; événements répétés à votre guise, rappels, résumé du jour, calendriers en couleurs, jours fériés, âge pour les anniversaires, recherche, widget d’écran d’accueil et import ou export .ics (Google Agenda, Outlook, iPhone). Sans compte ni publicité : tout reste sur le téléphone.",
      en: "A clear, complete calendar: month, week, day and agenda views; events that repeat however you like, reminders, a daily summary, colour-coded calendars, public holidays, ages on birthdays, search, a home-screen widget and .ics import/export (Google Calendar, Outlook, iPhone). No accounts, no ads: everything stays on your phone.",
    },
  },
  {
    id: "padel", cat: "clubs", nom: "Xoriguer Pàdel", icona: "img/padel.png", beta: true,
    // instal·lador de Windows + APK d'Android + web (padel/versio.json)
    versio: "padel/versio.json",
    web: "https://xoriguer.dev/xoriguer-padel/",
    desc: {
      ca: "Pàdel entre amics i per al club: americanes (també mixtes), mexicanes, rei de la pista i lligues de parelles fixes, amb el calendari fet sol, descansos justos, canvis de jugadors i fase final. Marcador de partit amb punt d'or, tie-break i una veu que canta el resultat. Nivell de l'1 al 7 que explica per què puja o baixa, amb estadístiques i cara a cara. Comparteix el torneig amb un enllaç o un QR, o a la pantalla gran. Pestanya Club: socis, quotes per temporada, avisos, calendari de partides amb qui ve i botó per reservar pista a l'app de l'Ajuntament. Sense compte, sense anuncis i amb les dades a l'aparell.",
      es: "Pádel entre amigos y para el club: americanas (también mixtas), mexicanas, rey de la pista y ligas de parejas fijas, con el calendario hecho solo, descansos justos, cambios de jugadores y fase final. Marcador de partido con punto de oro, tie-break y una voz que canta el resultado. Nivel del 1 al 7 que explica por qué sube o baja, con estadísticas y cara a cara. Comparte el torneo con un enlace o un QR, o en la pantalla grande. Pestaña Club: socios, cuotas por temporada, avisos, calendario de partidos con quién viene y botón para reservar pista en la app del Ayuntamiento. Sin cuenta, sin anuncios y con los datos en el dispositivo.",
      fr: "Le padel entre amis et pour le club : américaines (aussi mixtes), mexicaines, roi du terrain et ligues de paires fixes, avec le calendrier fait tout seul, des repos équitables, des changements de joueurs et une phase finale. Tableau de score avec point en or, tie-break et une voix qui annonce le score. Niveau de 1 à 7 qui explique pourquoi il monte ou baisse, avec statistiques et face-à-face. Partagez le tournoi par lien ou QR, ou sur grand écran. Onglet Club : membres, cotisations par saison, annonces, calendrier des parties avec qui vient et un bouton pour réserver un terrain sur l'appli de la mairie. Sans compte, sans publicité, avec les données sur l'appareil.",
      en: "Padel with friends and for your club: Americano (mixed too), Mexicano, King of the Court and fixed-pair leagues, with the schedule made for you, fair rests, player changes and a final stage. Match scoreboard with golden point, tie-break and a voice that calls the score. A 1–7 level that explains why it goes up or down, with stats and head-to-head. Share the tournament by link or QR code, or on a big screen. Club tab: members, season fees, notices, a game calendar with who's coming and a button to book a court in the town council's app. No account, no ads, data stays on your device.",
    },
  },
  {
    id: "entrenador", cat: "clubs", nom: "Xoriguer Entrenador", icona: "img/entrenador.png",
    // l'app dels entrenadors d'un club amb Xoriguer Futbol (10/12/2026): APK d'Android + web (entrenador/versio.json)
    windows: false,
    versio: "entrenador/versio.json",
    web: "https://xoriguer.dev/xoriguer-futbol/entrenador/",
    desc: {
      ca: "L'app dels entrenadors d'un club que fa servir Xoriguer Futbol, com la PDA d'un cambrer: el mòbil es vincula al club escanejant el QR que dona la junta i l'entrenador només hi veu els seus equips. Convocatòries, partit en directe amb els minuts de cada jugador, resultats, targetes, assistència als entrenaments, classificació i estadístiques; tot arriba sol al club, i sense cobertura es desa al mòbil fins que n'hi torna a haver. Les dades que no li calen no hi són, es pot posar un PIN i, si el club li retira l'accés, el mòbil s'esborra sol. Sense anuncis.",
      es: "La app de los entrenadores de un club que usa Xoriguer Futbol, como la PDA de un camarero: el móvil se vincula al club escaneando el QR que da la junta y el entrenador solo ve sus equipos. Convocatorias, partido en directo con los minutos de cada jugador, resultados, tarjetas, asistencia a los entrenamientos, clasificación y estadísticas; todo llega solo al club, y sin cobertura se guarda en el móvil hasta que vuelve a haberla. Los datos que no necesita no están, se puede poner un PIN y, si el club le retira el acceso, el móvil se borra solo. Sin anuncios.",
      fr: "L'app des entraîneurs d'un club qui utilise Xoriguer Futbol, comme le terminal d'un serveur : le téléphone s'associe au club en scannant le QR donné par le bureau et l'entraîneur ne voit que ses équipes. Convocations, match en direct avec le temps de jeu de chaque joueur, scores, cartons, présence aux entraînements, classement et statistiques ; tout arrive tout seul au club, et sans réseau c'est gardé sur le téléphone jusqu'à son retour. Les données inutiles n'y sont pas, on peut mettre un code et, si le club retire l'accès, le téléphone s'efface tout seul. Sans publicité.",
      en: "The coaches' app for a club that uses Xoriguer Futbol, like a waiter's handheld: the phone links to the club by scanning the QR the board provides, and the coach only sees their own teams. Call-ups, live match with every player's minutes, scores, cards, training attendance, standings and stats; everything reaches the club by itself, and without signal it is kept on the phone until signal returns. Data the coach doesn't need isn't there, you can set a PIN and, if the club removes access, the phone erases itself. No ads.",
    },
  },
  {
    id: "futbol", cat: "clubs", nom: "Xoriguer Futbol", icona: "img/futbol.png",
    // instal·lador de Windows + APK d'Android + web (futbol/versio.json)
    versio: "futbol/versio.json",
    web: "https://xoriguer.dev/xoriguer-futbol/",
    desc: {
      ca: "Per a entrenadors i clubs de futbol base (tots els equips del club en una sola app): plantilla, calendari i convocatòries per enviar al grup de famílies, un pla de rotació que reparteix els minuts abans del partit i t'avisa quan toca cada canvi (el pots imprimir), amb rotació de posicions perquè tothom jugui de defensa, de mig i de davanter, partit en directe amb rellotge i el camp dibuixat amb els minuts de cada jugador. Sessions d'entrenament amb una biblioteca d'exercicis, el material i un cronòmetre que avisa a cada canvi. Informe de temporada per a cada família. Fotos dels jugadors, lesionats i sancionats fora de la convocatòria, targetes, historial contra cada rival i el calendari per afegir al mòbil. Gols, assistències, assistència als entrenaments, quotes i la temporada exportada a Excel. Gestió del club: fitxa del club amb l'escut, llicències i revisions mèdiques amb avisos de caducitat, quadrant de camps i vestidors que avisa si dos equips coincideixen, equipacions per talles, avaluacions trimestrals a l'informe i remeses SEPA per cobrar les quotes per domiciliació, amb rebuts i mandats per imprimir. Club sincronitzat (opcional): cada entrenador entra al seu equip amb el seu usuari i la junta ho veu tot al moment, amb l'historial de canvis; les dades van xifrades al servidor del mateix club (el seu compte gratuït de Cloudflare). Cada família rep un enllaç per veure les convocatòries del seu fill i dir si hi anirà, amb avisos al mòbil; inscripcions en línia amb domiciliació, calendari i resultats de la FCF i còpies de seguretat automàtiques. Per començar, el club s'omple amb les dades públiques de la FCF (equips, jugadors, cos tècnic, directiva, equipacions i horaris). Classificació del grup, comunicats amb confirmació de lectura, cotxes per als partits a fora, diversos fills al mateix mòbil, panell de la junta i pas de temporada amb un clic. Autoritzacions signades al mòbil, informe i calendari per a cada família, voluntaris per al bar i la taula, acta del partit, comptabilitat del club amb pressupost, i campus i tornejos amb places i llista d'espera. Per al mòbil i per a l'ordinador. Sense anuncis.",
      es: "Para entrenadores y clubes de fútbol base (todos los equipos del club en una sola app): plantilla, calendario y convocatorias para enviar al grupo de familias, un plan de rotación que reparte los minutos antes del partido y te avisa cuando toca cada cambio (lo puedes imprimir), con rotación de posiciones para que todos jueguen de defensa, de medio y de delantero, partido en directo con reloj y el campo dibujado con los minutos de cada jugador. Sesiones de entrenamiento con una biblioteca de ejercicios, el material y un cronómetro que avisa en cada cambio. Informe de temporada para cada familia. Fotos de los jugadores, lesionados y sancionados fuera de la convocatoria, tarjetas, historial contra cada rival y el calendario para añadir al móvil. Goles, asistencias, asistencia a los entrenamientos, cuotas y la temporada exportada a Excel. Gestión del club: ficha del club con el escudo, licencias y revisiones médicas con avisos de caducidad, cuadrante de campos y vestuarios que avisa si dos equipos coinciden, equipaciones por tallas, evaluaciones trimestrales en el informe y remesas SEPA para cobrar las cuotas por domiciliación, con recibos y mandatos para imprimir. Club sincronizado (opcional): cada entrenador entra en su equipo con su usuario y la junta lo ve todo al momento, con el historial de cambios; los datos van cifrados al servidor del propio club (su cuenta gratuita de Cloudflare). Cada familia recibe un enlace para ver las convocatorias de su hijo y decir si irá, con avisos en el móvil; inscripciones en línea con domiciliación, calendario y resultados de la FCF y copias de seguridad automáticas. Para empezar, el club se llena con los datos públicos de la FCF (equipos, jugadores, cuerpo técnico, junta, equipaciones y horarios). Clasificación del grupo, comunicados con confirmación de lectura, coches para los partidos fuera, varios hijos en el mismo móvil, panel de la junta y paso de temporada con un clic. Autorizaciones firmadas en el móvil, informe y calendario para cada familia, voluntarios para el bar y la mesa, acta del partido, contabilidad del club con presupuesto, y campus y torneos con plazas y lista de espera. Para el móvil y para el ordenador. Sin anuncios.",
      fr: "Pour les éducateurs et les clubs de foot jeunes (toutes les équipes du club dans une seule appli) : effectif, calendrier et convocations à envoyer au groupe des familles, un plan de rotation qui répartit le temps de jeu avant le match et vous prévient à chaque changement (imprimable), avec rotation des postes pour que chacun joue en défense, au milieu et en attaque, match en direct avec chrono et terrain dessiné avec le temps de jeu de chaque joueur. Séances d'entraînement avec une bibliothèque d'exercices, le matériel et un chrono qui prévient à chaque changement. Bilan de saison pour chaque famille. Photos des joueurs, blessés et suspendus hors convocation, cartons, historique contre chaque adversaire et calendrier à ajouter au téléphone. Buts, passes décisives, présence aux entraînements, cotisations et saison exportée vers Excel. Gestion du club : fiche du club avec le blason, licences et visites médicales avec alertes d'expiration, planning des terrains et vestiaires qui signale les chevauchements, équipements par taille, évaluations trimestrielles dans le bilan et remises SEPA pour prélever les cotisations, avec reçus et mandats à imprimer. Club synchronisé (en option) : chaque entraîneur accède à son équipe avec son utilisateur et le bureau voit tout en direct, avec l'historique des modifications ; les données sont chiffrées sur le serveur du club lui-même (son compte Cloudflare gratuit). Chaque famille reçoit un lien pour voir les convocations de son enfant et répondre, avec notifications ; inscriptions en ligne avec prélèvement, calendrier et résultats de la fédération catalane et sauvegardes automatiques. Pour démarrer, le club se remplit avec les données publiques de la fédération (équipes, joueurs, staff, comité, tenues et horaires). Classement du groupe, communiqués avec accusé de lecture, covoiturage pour les matchs à l'extérieur, plusieurs enfants sur le même téléphone, tableau de bord du comité et passage à la nouvelle saison en un clic. Autorisations signées sur le téléphone, bilan et calendrier pour chaque famille, bénévoles pour la buvette et la table de marque, feuille de match, comptabilité du club avec budget, et stages et tournois avec places et liste d'attente. Sur téléphone et sur ordinateur. Sans publicité.",
      en: "For grassroots football coaches and clubs (every team in the club in one app): squad, calendar and call-ups to send to the parents' group, a rotation plan that shares out the minutes before the match and tells you when each sub is due (printable), with position rotation so everyone plays in defence, midfield and attack, live match with a clock and the pitch drawn with every player's minutes. Training sessions with a drill library, equipment list and a timer that signals each change. A season report for each family. Player photos, injured and suspended players left out of the squad, cards, record against each opponent and a calendar to add to your phone. Goals, assists, training attendance, fees and the season exported to Excel. Club management: club profile with its crest, licences and medical checks with expiry alerts, a pitch and changing-room schedule that flags overlaps, kit by size, termly assessments in the report and SEPA direct-debit remittances to collect fees, with printable receipts and mandates. Synced club (optional): each coach logs in to their team with their own user and the board sees everything live, with a change log; data is stored encrypted on the club's own server (its free Cloudflare account). Each family gets a link to see their child's call-ups and reply, with phone notifications; online registration with direct debit, fixtures and results from the Catalan federation and automatic backups. To get started, the club fills itself with the federation's public data (teams, players, staff, board, kits and schedules). Group standings, announcements with read receipts, car-sharing for away matches, several children on one phone, a board dashboard and moving to a new season in one click. Signed permission slips on the phone, a report and calendar for each family, volunteers for the bar and the scorer's table, a match sheet, club accounts with a budget, and camps and tournaments with places and a waiting list. On your phone and your computer. No ads.",
    },
  },
  {
    id: "esport", cat: "esport", nom: "Xoriguer Esport", icona: "img/esport.png",
    windows: false,                    // APK d'Android (esport/versio.json)
    versio: "esport/versio.json",
    desc: {
      ca: "Registra les teves sortides de córrer, bici, caminar, muntanya, natació i més: GPS amb la pantalla apagada, mapa del recorregut, pulsòmetre i sensors de velocitat, cadència i potència Bluetooth, pantalles de dades com un ciclocomputador, coldetector, rutes amb navegació pas a pas, entrenaments per intervals, corredor virtual, segments, mapes sense connexió, forma i VO₂ màx., plans d'entrenament, objectius, avís de seguretat per SMS i exportació GPX. Sense comptes ni anuncis: tot queda al mòbil.",
      es: "Registra tus salidas de correr, bici, caminar, montaña, natación y más: GPS con la pantalla apagada, mapa del recorrido, pulsómetro y sensores de velocidad, cadencia y potencia Bluetooth, pantallas de datos como un ciclocomputador, detector de puertos, rutas con navegación paso a paso, entrenamientos por intervalos, corredor virtual, segmentos, mapas sin conexión, forma y VO₂ máx., planes de entrenamiento, objetivos, aviso de seguridad por SMS y exportación GPX. Sin cuentas ni anuncios: todo queda en el móvil.",
      fr: "Enregistrez vos sorties course, vélo, marche, montagne, natation et plus : GPS écran éteint, carte du parcours, capteurs Bluetooth de fréquence cardiaque, vitesse, cadence et puissance, écrans de données comme un compteur GPS, détecteur de cols, itinéraires avec guidage pas à pas, séances fractionnées, partenaire virtuel, segments, cartes hors connexion, forme et VO₂ max, plans d'entraînement, objectifs, alerte de sécurité par SMS et export GPX. Sans compte ni publicité : tout reste sur le téléphone.",
      en: "Record your runs, rides, walks, hikes, swims and more: GPS with the screen off, route map, Bluetooth heart rate, speed, cadence and power sensors, bike-computer style data screens, climb detector, routes with turn-by-turn navigation, interval workouts, virtual partner, segments, offline maps, fitness and VO₂ max, training plans, goals, SMS safety alerts and GPX export. No accounts, no ads: everything stays on your phone.",
    },
  },
  {
    id: "senderisme", cat: "esport", nom: "Xoriguer Senderisme", icona: "img/senderisme.png",
    versio: "senderisme/versio.json",   // APK d'Android (13/12/2026) + web
    windows: false,
    web: "https://xoriguer.dev/xoriguer-senderisme/",
    desc: {
      ca: "Rutes de muntanya com Wikiloc, però gratis i sense compte: descobreix els senders senyalitzats (GR, PR, SL) i les rutes de la comunitat de la zona, amb perfil d'altitud, durada estimada, dificultat i el temps. Segueix-les amb avís de veu si et surts del camí, mapes topogràfics de l'ICGC i l'IGN també sense connexió, i avís si es farà fosc abans d'arribar. Grava les teves rutes amb punts d'interès i fotos, planifica-les sobre el mapa pels camins i comparteix-les. Botó d'emergència amb les coordenades i avís per SMS si caus o no et mous.",
      es: "Rutas de montaña como Wikiloc, pero gratis y sin cuenta: descubre los senderos señalizados (GR, PR, SL) y las rutas de la comunidad de la zona, con perfil de altitud, duración estimada, dificultad y el tiempo. Síguelas con aviso de voz si te sales del camino, mapas topográficos del ICGC y el IGN también sin conexión, y aviso si se hará de noche antes de llegar. Graba tus rutas con puntos de interés y fotos, planifícalas sobre el mapa por los caminos y compártelas. Botón de emergencia con las coordenadas y aviso por SMS si te caes o no te mueves.",
      fr: "Des itinéraires de montagne comme Wikiloc, mais gratuits et sans compte : découvrez les sentiers balisés (GR, PR) et les itinéraires de la communauté autour de vous, avec profil, durée estimée, difficulté et météo. Suivez-les avec alerte vocale si vous quittez le chemin, cartes topographiques ICGC et IGN aussi hors ligne, et alerte s'il fera nuit avant l'arrivée. Enregistrez vos sorties avec points d'intérêt et photos, planifiez-les sur la carte en suivant les chemins et partagez-les. Bouton d'urgence avec les coordonnées et alerte par SMS en cas de chute ou d'immobilité.",
      en: "Mountain routes like Wikiloc, but free and with no account: discover waymarked trails (GR, PR, SL) and community routes nearby, with elevation profile, estimated time, difficulty and the weather. Follow them with a voice alert if you go off the path, ICGC and IGN topographic maps that also work offline, and a warning if it will get dark before you arrive. Record your routes with points of interest and photos, plan them on the map along real paths and share them. Emergency button with your coordinates and an SMS alert if you fall or stop moving.",
    },
  },
  {
    id: "gimnas", cat: "esport", nom: "Xoriguer Gimnàs", icona: "img/gimnas.png",
    versio: "gimnas/versio.json",   // instal·lador de Windows (Tauri, R2) + APK d'Android + web (17/12/2026)
    web: "https://xoriguer.dev/xoriguer-gimnas/",
    desc: {
      ca: "Un entrenador a casa: una persona en 3D et fa cada exercici perquè vegis com es fa, des de qualsevol angle, i una veu et guia amb el compte enrere, les repeticions i els descansos. Més de 100 exercicis d'escalfament, força amb cinta elàstica, a l'estoreta o amb una cadira, i estiraments, amb rutines a punt i les teves pròpies per parts (per exemple, escalfament, força i estiraments). S'adapta al que et costa, porta el compte dels dies que entrenes i funciona sense connexió. Sense comptes ni anuncis.",
      es: "Un entrenador en casa: una persona en 3D te hace cada ejercicio para que veas cómo se hace, desde cualquier ángulo, y una voz te guía con la cuenta atrás, las repeticiones y los descansos. Más de 100 ejercicios de calentamiento, fuerza con banda elástica, en esterilla o con una silla, y estiramientos, con rutinas preparadas y las tuyas propias por partes (por ejemplo, calentamiento, fuerza y estiramientos). Se adapta a lo que te cuesta, lleva la cuenta de los días que entrenas y funciona sin conexión. Sin cuentas ni anuncios.",
      fr: "Un coach à la maison : une personne en 3D montre chaque exercice pour que vous voyiez comment le faire, sous tous les angles, et une voix vous guide avec le compte à rebours, les répétitions et les pauses. Plus de 100 exercices d'échauffement, de renforcement avec bande élastique, sur tapis ou avec une chaise, et d'étirement, avec des routines prêtes et les vôtres par parties (par exemple échauffement, renforcement et étirements). Il s'adapte à votre ressenti, compte vos jours d'entraînement et fonctionne hors connexion. Sans compte ni publicité.",
      en: "A home coach: a 3D person shows you every exercise so you can see how it's done from any angle, and a voice guides you with the countdown, reps and rests. Over 100 warm-up, resistance-band, mat, chair and stretching exercises, with ready-made routines and your own built in parts (for example warm-up, strength and stretching). It adapts to how hard it felt, tracks the days you train and works offline. No accounts, no ads.",
    },
  },
  {
    id: "torns", cat: "utils", nom: "Xoriguer Torns", icona: "img/torns.png",
    versio: "torns/versio.json",   // instal·lador de Windows (Tauri) + APK d'Android + web (20/12/2026)
    web: "https://xoriguer.dev/xoriguer-torns/",
    desc: {
      ca: "Quadrant de torns per a empreses, magatzems, fàbriques, hospitals o hostaleria: 2, 3, 4 i 5 torns, 12 hores, horari fix o a mà, amb torns especials (partits, guàrdies, reforços) i absències. Avisa si falta gent en un torn o d'una funció (carretoner, cap de torn...), si algú no té prou descans entre torns i si hi ha massa gent de vacances. Recompte i bossa d'hores, temporals, importar la plantilla d'un Excel, full del dia i calendari de l'any per imprimir en quatre models. Cada treballador veu el seu torn al mòbil o al calendari. Sense comptes ni servidor: les dades es queden al teu aparell.",
      es: "Cuadrante de turnos para empresas, almacenes, fábricas, hospitales u hostelería: 2, 3, 4 y 5 turnos, 12 horas, horario fijo o a mano, con turnos especiales (partidos, guardias, refuerzos) y ausencias. Avisa si falta gente en un turno o de una función (carretillero, jefe de turno...), si alguien no tiene suficiente descanso entre turnos y si hay demasiada gente de vacaciones. Recuento y bolsa de horas, temporales, importar la plantilla de un Excel, hoja del día y calendario del año para imprimir en cuatro modelos. Cada trabajador ve su turno en el móvil o en el calendario. Sin cuentas ni servidor: los datos se quedan en tu aparato.",
      fr: "Planning des équipes pour entreprises, entrepôts, usines, hôpitaux ou restauration : 2x8, 3x8, 4x8, 5x8, 12 heures, horaire fixe ou à la main, avec postes spéciaux (coupés, astreintes, renforts) et absences. Alerte en cas de sous-effectif sur un poste ou une fonction (cariste, chef d'équipe...), de repos insuffisant entre deux postes ou de trop de personnes en congé. Total et compteur d'heures, intérimaires, import du personnel depuis Excel, feuille du jour et calendrier annuel à imprimer en quatre modèles. Chacun voit ses postes sur son téléphone ou dans son agenda. Sans compte ni serveur : les données restent sur votre appareil.",
      en: "Shift scheduling for businesses, warehouses, factories, hospitals or hospitality: 2, 3, 4 and 5-shift rotations, 12-hour shifts, fixed hours or by hand, with special shifts (split, on-call, extra cover) and absences. It warns about understaffed shifts or roles (forklift driver, shift lead...), too little rest between shifts and too many people on holiday at once. Hour totals and balance, temporary staff, import your staff from Excel, a daily sheet and a printable year calendar in four designs. Everyone sees their shifts on their phone or calendar. No accounts, no server: your data stays on your device.",
    },
  },
  {
    id: "textos", cat: "utils", nom: "Xoriguer Textos", icona: "img/textos.png",
    versio: "textos/versio.json",   // instal·lador de Windows (Tauri) + APK d'Android + web (20/12/2026)
    web: "https://xoriguer.dev/xoriguer-textos/",
    desc: {
      ca: "Processador de textos gratis i sense anuncis. Obre i desa documents de Word (.docx, .dotx, .docm), LibreOffice (.odt), RTF, Markdown i text, i conserva títols, llistes, taules, imatges, capçaleres i notes. Negreta, colors, lletres, alineació, enllaços, símbols i salts de pàgina; cerca i substitueix, recompte de paraules, zoom i mode fosc. Si l'app es tanca de cop, recupera el document. Imprimeix o desa en PDF. Sense comptes: els documents es queden al teu aparell.",
      es: "Procesador de textos gratis y sin anuncios. Abre y guarda documentos de Word (.docx, .dotx, .docm), LibreOffice (.odt), RTF, Markdown y texto, y conserva títulos, listas, tablas, imágenes, encabezados y notas. Negrita, colores, fuentes, alineación, enlaces, símbolos y saltos de página; buscar y reemplazar, recuento de palabras, zoom y modo oscuro. Si la app se cierra de golpe, recupera el documento. Imprime o guarda en PDF. Sin cuentas: los documentos se quedan en tu aparato.",
      fr: "Traitement de texte gratuit et sans publicité. Il ouvre et enregistre les documents Word (.docx, .dotx, .docm), LibreOffice (.odt), RTF, Markdown et texte, en gardant titres, listes, tableaux, images, en-têtes et notes. Gras, couleurs, polices, alignement, liens, symboles et sauts de page ; rechercher et remplacer, nombre de mots, zoom et mode sombre. Si l'appli se ferme brusquement, il récupère le document. Impression ou enregistrement en PDF. Sans compte : vos documents restent sur votre appareil.",
      en: "A free, ad-free word processor. It opens and saves Word (.docx, .dotx, .docm), LibreOffice (.odt), RTF, Markdown and text documents, keeping headings, lists, tables, images, headers and notes. Bold, colours, fonts, alignment, links, symbols and page breaks; find and replace, word count, zoom and dark mode. If the app closes suddenly, it recovers your document. Print or save to PDF. No accounts: your documents stay on your device.",
    },
  },
  {
    id: "cercador", cat: "utils", nom: "Xoriguer Cercador", icona: "img/cercador.png",
    versio: "cercador/versio.json",   // .exe portable (xoriguer.dev); codi: https://github.com/Xorigu3r/xoriguer-cercador
    desc: {
      ca: "Cerca fitxers per tipus en un disc dur (fotos, vídeos, música, documents, comprimits o les extensions que vulguis) i els copia a una carpeta, a un altre disc o a un pendrive. Mira diversos discos alhora (un disc sencer en pocs segons), filtra per anys i ordena les fotos i vídeos per any i mes segons quan es van fer (EXIF); omet les carpetes del sistema i els duplicats, i avisa si no hi ha espai o si el pendrive és FAT32. No cal instal·lar-lo.",
      es: "Busca archivos por tipo en un disco duro (fotos, vídeos, música, documentos, comprimidos o las extensiones que quieras) y los copia a una carpeta, a otro disco o a un pendrive. Mira varios discos a la vez (un disco entero en pocos segundos), filtra por años y ordena fotos y vídeos por año y mes según cuándo se hicieron (EXIF); omite las carpetas del sistema y los duplicados, y avisa si no hay espacio o si el pendrive es FAT32. No hace falta instalarlo.",
      fr: "Recherche des fichiers par type sur un disque dur (photos, vidéos, musique, documents, archives ou les extensions de votre choix) et les copie vers un dossier, un autre disque ou une clé USB. Parcourt plusieurs disques à la fois (un disque entier en quelques secondes), filtre par année et range photos et vidéos par année et mois selon leur date de prise de vue (EXIF) ; ignore les dossiers système et les doublons, et prévient s’il manque de place ou si la clé est en FAT32. Sans installation.",
      en: "Finds files by type on a hard drive (photos, videos, music, documents, archives or any extension you like) and copies them to a folder, another drive or a USB stick. Searches several drives at once (a whole drive in a few seconds), filters by year and sorts photos and videos by year and month by when they were taken (EXIF); skips system folders and duplicates, and warns if there isn’t enough space or the USB stick is FAT32. No installation needed.",
    },
  },
  {
    id: "pconfigurador", cat: "utils", nom: "Xoriguer PConfigurador", icona: "img/pconfigurador.png",
    versio: "pconfigurador/versio.json",   // .exe portable + AppImage de Linux + APK (xoriguer.dev); codi: https://github.com/Xorigu3r/xoriguer-pconfigurador
    web: "https://xoriguer.dev/xoriguer-pconfigurador/",
    desc: {
      ca: "Configurador de PC per pressupost: tria l’ús (gamer, streaming, oficina o navegar i correu) i quant vols gastar, i et munta un PC peça a peça compatible i equilibrat, sense colls d’ampolla. Preus reals d’Alternate i LDLC amb enllaç de compra, i pots canviar qualsevol peça. Sense anuncis ni enllaços d’afiliat.",
      es: "Configurador de PC por presupuesto: elige el uso (gaming, streaming, oficina o navegar y correo) y cuánto quieres gastar, y te monta un PC pieza a pieza compatible y equilibrado, sin cuellos de botella. Precios reales de Alternate y LDLC con enlace de compra, y puedes cambiar cualquier pieza. Sin anuncios ni enlaces de afiliado.",
      fr: "Configurateur de PC selon le budget : choisissez l’usage (gaming, streaming, bureautique ou navigation et e-mail) et combien vous voulez dépenser, et il monte un PC pièce par pièce compatible et équilibré, sans goulot d’étranglement. Prix réels d’Alternate et LDLC avec lien d’achat, et vous pouvez changer n’importe quelle pièce. Sans publicité ni liens d’affiliation.",
      en: "A budget PC builder: pick the use (gaming, streaming, office or browsing and email) and how much you want to spend, and it builds a compatible, balanced PC part by part, with no bottlenecks. Real prices from Alternate and LDLC with buy links, and you can swap any part. No ads and no affiliate links.",
    },
    notaLinux: {
      ca: "Linux: AppImage (dona-li permís d’execució i obre-la). A la web, sense preus en directe: fes servir l’app per tenir-los al dia.",
      es: "Linux: AppImage (dale permiso de ejecución y ábrela). En la web, sin precios en directo: usa la app para tenerlos al día.",
      fr: "Linux : AppImage (rendez-la exécutable et ouvrez-la). Sur le web, pas de prix en direct : utilisez l’appli pour les avoir à jour.",
      en: "Linux: AppImage (make it executable and open it). The web version has no live prices: use the app to keep them up to date.",
    },
  },
  {
    id: "gastro", cat: "cuina", nom: "Xoriguer Gastro", icona: "img/gastro.png",
    versio: "gastro/versio.json",       // Windows + APK (tauletes) + Linux (xoriguer.dev); codi: https://github.com/Xorigu3r/xoriguer-gastro
    notaLinux: {
      ca: "Linux (Ubuntu, Mint, Debian, Fedora…): descomprimeix-lo i obre <b>xoriguer-gastro</b> (o <b>instal-la.sh</b> per posar-lo al menú). Cal Python 3. A Debian, Ubuntu i Mint també hi ha el <a href=\"https://github.com/Xorigu3r/xorigu3r.github.io/releases/download/baixades/xoriguer-gastro_3.5_all.deb\" style=\"color:var(--or)\">paquet .deb</a>.",
      es: "Linux (Ubuntu, Mint, Debian, Fedora…): descomprímelo y abre <b>xoriguer-gastro</b> (o <b>instal-la.sh</b> para ponerlo en el menú). Necesita Python 3. Para Debian, Ubuntu y Mint también hay el <a href=\"https://github.com/Xorigu3r/xorigu3r.github.io/releases/download/baixades/xoriguer-gastro_3.5_all.deb\" style=\"color:var(--or)\">paquete .deb</a>.",
      fr: "Linux (Ubuntu, Mint, Debian, Fedora…) : décompressez-le et ouvrez <b>xoriguer-gastro</b> (ou <b>instal-la.sh</b> pour l’ajouter au menu). Python 3 requis. Pour Debian, Ubuntu et Mint, il existe aussi le <a href=\"https://github.com/Xorigu3r/xorigu3r.github.io/releases/download/baixades/xoriguer-gastro_3.5_all.deb\" style=\"color:var(--or)\">paquet .deb</a>.",
      en: "Linux (Ubuntu, Mint, Debian, Fedora…): extract it and open <b>xoriguer-gastro</b> (or run <b>instal-la.sh</b> to add it to the menu). Needs Python 3. For Debian, Ubuntu and Mint there’s also a <a href=\"https://github.com/Xorigu3r/xorigu3r.github.io/releases/download/baixades/xoriguer-gastro_3.5_all.deb\" style=\"color:var(--or)\">.deb package</a>.",
    },
    desc: {
      ca: "Escandalls i gestió de cuina per a bars i restaurants: cost de cada plat amb sub-receptes, al·lèrgens i nutrició, compres que actualitzen preus i estoc, inventari, comandes per WhatsApp, vendes, enginyeria de menú, food cost real, carta digital amb QR, menú del dia i APPCC. Base de 70 plats i 124 ingredients. Per a PC (Windows i Linux) i tauletes Android.",
      es: "Escandallos y gestión de cocina para bares y restaurantes: coste de cada plato con sub-recetas, alérgenos y nutrición, compras que actualizan precios y stock, inventario, pedidos por WhatsApp, ventas, ingeniería de menú, food cost real, carta digital con QR, menú del día y APPCC. Base de 70 platos y 124 ingredientes. Para PC (Windows y Linux) y tabletas Android.",
      fr: "Fiches de coût et gestion de cuisine pour bars et restaurants : coût de chaque plat avec sous-recettes, allergènes et nutrition, achats qui mettent à jour prix et stock, inventaire, commandes par WhatsApp, ventes, ingénierie de menu, food cost réel, carte numérique avec QR, menu du jour et HACCP. Base de 70 plats et 124 ingrédients. Pour PC (Windows et Linux) et tablettes Android.",
      en: "Recipe costing and kitchen management for bars and restaurants: cost per dish with sub-recipes, allergens and nutrition, purchases that update prices and stock, stocktakes, WhatsApp orders, sales, menu engineering, actual food cost, digital QR menu, set menus and HACCP. Library of 70 dishes and 124 ingredients. For PC (Windows and Linux) and Android tablets.",
    },
  },
  {
    id: "receptes", cat: "cuina", nom: "Xoriguer Receptes", icona: "img/receptes.png",
    versio: "receptes/versio.json",     // instal·lador de Windows + APK (xoriguer.dev); sense versió web
    desc: {
      ca: "Les teves receptes amb fotos, ingredients que s’ajusten a les racions, mode cuina pas a pas amb temporitzadors, menú de la setmana i llista de la compra. Importa receptes de webs o de text enganxat. Sense comptes ni anuncis: res surt del teu aparell.",
      es: "Tus recetas con fotos, ingredientes que se ajustan a las raciones, modo cocina paso a paso con temporizadores, menú de la semana y lista de la compra. Importa recetas de webs o de texto pegado. Sin cuentas ni anuncios: nada sale de tu dispositivo.",
      fr: "Vos recettes avec photos, ingrédients ajustés au nombre de portions, mode cuisine étape par étape avec minuteries, menu de la semaine et liste de courses. Importez des recettes depuis un site ou un texte collé. Sans compte ni publicité : rien ne quitte votre appareil.",
      en: "Your recipes with photos, ingredients that scale to the servings, step-by-step cook mode with timers, a weekly menu and a shopping list. Import recipes from websites or pasted text. No accounts, no ads: nothing leaves your device.",
    },
  },
  {
    id: "papers", cat: "utils", nom: "Xoriguer Papers", icona: "img/papers.png",
    versio: "papers/versio.json",      // versió (i baixades) des de xoriguer.dev/versions
    windows: false,                    // app web (PWA) + APK d'Android
    web: "https://xoriguer.dev/xoriguer-papers/",
    apk: "https://xoriguer.dev/baixades/XoriguerPapers.apk",
    desc: {
      ca: "Entén la teva nòmina línia a línia: comprova els càlculs, l’IRPF segons el model 145 i simula canvis. Tot al teu dispositiu.",
      es: "Entiende tu nómina línea a línea: comprueba los cálculos, el IRPF según el modelo 145 y simula cambios. Todo en tu dispositivo.",
      fr: "Comprenez votre fiche de paie ligne par ligne : vérifiez les calculs et l’impôt retenu, et simulez des changements. Tout reste sur votre appareil.",
      en: "Understand your Spanish payslip line by line: check the maths, the income-tax withholding and simulate changes. Everything stays on your device.",
    },
  },
  {
    id: "qr", cat: "utils", nom: "Xoriguer QR", icona: "img/qr.png",
    versio: "qr/versio.json",          // instal·lador de Windows + APK (Release qr-v…)
    web: "https://xoriguer.dev/xoriguer-qr/",
    desc: {
      ca: "Codis QR de la família: emergència i dades mèdiques (fons de pantalla i adhesiu), contactes, negoci, adreces, WiFi i contrasenyes xifrades. Amb el teu logo, estils i lector. Sense Internet: res surt de l’aparell.",
      es: "Códigos QR de la familia: emergencia y datos médicos (fondo de pantalla y adhesivo), contactos, negocio, direcciones, WiFi y contraseñas cifradas. Con tu logo, estilos y lector. Sin Internet: nada sale del dispositivo.",
      fr: "Codes QR pour la famille : urgence et données médicales (fond d’écran et autocollant), contacts, entreprise, adresses, WiFi et mots de passe chiffrés. Avec votre logo, des styles et un lecteur. Sans Internet : rien ne quitte l’appareil.",
      en: "QR codes for the family: emergency and medical info (lock-screen wallpaper and sticker), contacts, business, addresses, WiFi and encrypted passwords. With your own logo, styles and a scanner. No Internet: nothing leaves your device.",
    },
  },
  {
    id: "escaner", cat: "utils", nom: "Xoriguer Escàner", icona: "img/escaner.png",
    versio: "escaner/versio.json",     // instal·lador de Windows + APK (xoriguer.dev)
    web: "https://xoriguer.dev/xoriguer-escaner/",
    desc: {
      ca: "Lector i creador de codis de barres i QR: més de 30 formats amb la càmera, imatges, PDF, la pantalla o un lector USB. Et diu quin codi és, avisa dels enllaços perillosos i mostra la fitxa del producte (Nutri-Score, al·lèrgens). Inventari amb quantitats, comprovació amb una llista d’Excel, 29 tipus de codis per crear (també molts de cop des d’un Excel) i bloqueig amb PIN. Sense anuncis.",
      es: "Lector y creador de códigos de barras y QR: más de 30 formatos con la cámara, imágenes, PDF, la pantalla o un lector USB. Te dice qué código es, avisa de los enlaces peligrosos y muestra la ficha del producto (Nutri-Score, alérgenos). Inventario con cantidades, comprobación con una lista de Excel, 29 tipos de códigos para crear (también muchos a la vez desde un Excel) y bloqueo con PIN. Sin anuncios.",
      fr: "Lecteur et créateur de codes-barres et de QR codes : plus de 30 formats avec la caméra, des images, des PDF, l’écran ou un lecteur USB. Il indique le type de code, signale les liens dangereux et affiche la fiche du produit (Nutri-Score, allergènes). Inventaire avec quantités, vérification avec une liste Excel, 29 types de codes à créer (aussi en série depuis Excel) et verrouillage par code PIN. Sans publicité.",
      en: "Barcode and QR code reader and creator: over 30 formats from the camera, images, PDFs, the screen or a USB scanner. It tells you what kind of code it is, warns about dangerous links and shows product details (Nutri-Score, allergens). Stocktaking with quantities, checking against an Excel list, 29 code types to create (also in bulk from Excel) and PIN lock. No ads.",
    },
  },
  {
    id: "fotos", cat: "utils", nom: "Xoriguer Fotos", icona: "img/fotos.png",
    versio: "fotos/versio.json",      // instal·lador de Windows (xoriguer.dev); codi: https://github.com/Xorigu3r/xoriguer-fotos
    desc: {
      ca: "Visualitzador i editor de fotos ràpid per a Windows: miniatures instantànies i passar a la foto següent sense esperes. Obre també fotos de l’iPhone (HEIC) i RAW de càmera. Gira els JPEG sense perdre qualitat, retalla, ajusta llum, nivells i corbes, treu els ulls vermells i afegeix text o marca d’aigua. Compara fotos una al costat de l’altra, posa estrelles i etiquetes, filtra per càmera o data, troba duplicats, fa presentacions amb música i envia fotos per correu.",
      es: "Visor y editor de fotos rápido para Windows: miniaturas instantáneas y pasar a la foto siguiente sin esperas. Abre también fotos del iPhone (HEIC) y RAW de cámara. Gira los JPEG sin perder calidad, recorta, ajusta luz, niveles y curvas, quita los ojos rojos y añade texto o marca de agua. Compara fotos una al lado de otra, pon estrellas y etiquetas, filtra por cámara o fecha, encuentra duplicados, haz presentaciones con música y envía fotos por correo.",
      fr: "Visionneuse et éditeur de photos rapide pour Windows : vignettes instantanées et passage à la photo suivante sans attente. Ouvre aussi les photos d’iPhone (HEIC) et les RAW d’appareil photo. Pivote les JPEG sans perte, rogne, règle la lumière, les niveaux et les courbes, corrige les yeux rouges et ajoute un texte ou un filigrane. Compare des photos côte à côte, notes et mots-clés, filtre par appareil ou date, recherche des doublons, diaporamas en musique et envoi par e-mail.",
      en: "A fast photo viewer and editor for Windows: instant thumbnails and no waiting when you move to the next photo. It also opens iPhone photos (HEIC) and camera RAW files. Rotate JPEGs without quality loss, crop, adjust light, levels and curves, fix red eye and add text or a watermark. Compare photos side by side, add stars and tags, filter by camera or date, find duplicates, run slideshows with music and send photos by email.",
    },
  },
];
