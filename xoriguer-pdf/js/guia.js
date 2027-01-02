// Guia d'ús en quatre llengües. Cada secció: [títol, cos HTML].
const K = (s) => `<kbd>${s}</kbd>`;
export const GUIA = {
  ca: [
    ['📂 Primers passos', `<ul>
      <li><b>Obre un PDF</b>: toca la zona gran de l'inici, arrossega el fitxer a la finestra o, si tens l'app instal·lada, fes-hi doble clic (ordinador) o tria «Obre amb… Xoriguer PDF» (mòbil).</li>
      <li>Els últims documents surten a <b>Recents</b>. L'app recorda la pàgina on et vas quedar.</li>
      <li>A dalt hi ha cinc pestanyes: <b>Llegeix</b>, <b>Anota</b>, <b>Omple i signa</b>, <b>Pàgines</b> i <b>Eines</b>. Cada una mostra només els botons que necessites.</li></ul>`],
    ['📖 Llegir', `<ul>
      <li>Canvia de pàgina amb la roda del ratolí, les fletxes, ${K('Re Pàg')}/${K('Av Pàg')} o escrivint el número a baix.</li>
      <li><b>Zoom</b>: ${K('Ctrl')} + roda, pessic amb dos dits, els botons − i + o el menú (amplada de pàgina, pàgina sencera, mida real…).</li>
      <li><b>Vistes</b>: Continu, Pàgina a pàgina o Doble (com un llibre). A «Pàgina», llisca el dit de costat i el full es gira. <b>Gira</b> només canvia la vista; per girar de debò, fes-ho a Pàgines.</li>
      <li><b>Tema</b>: Normal, Sèpia (descansa la vista) o Nit (fons fosc per llegir a les fosques).</li>
      <li><b>Presentació</b> (${K('F5')}): pantalla completa, una pàgina cada cop. Avança amb les fletxes o fent clic; surt amb ${K('Esc')}.</li>
      <li><b>Veu alta</b>: llegeix el document des de la pàgina actual. La velocitat es canvia a Opcions.</li>
      <li>El botó ☰ obre el <b>panell lateral</b>: miniatures, índex, comentaris, els teus marcadors i els fitxers adjunts i capes del PDF.</li></ul>`],
    ['🔎 Cercar', `<p>Toca la lupa o prem ${K('Ctrl')}+${K('F')}. ${K('Retorn')} va al següent i ${K('Maj')}+${K('Retorn')} a l'anterior. Pots distingir majúscules, paraula sencera i accents.</p>`],
    ['🖍️ Anotar', `<ul>
      <li><b>Ressalta, Subratlla i Ratlla</b>: tria l'eina i selecciona el text amb el ratolí o el dit. En un document escanejat (sense text), arrossega un rectangle.</li>
      <li><b>Llapis</b>: dibuix lliure. <b>Rectangle, Cercle, Línia i Fletxa</b>: arrossega; amb ${K('Maj')} fas quadrats, cercles i angles de 45°.</li>
      <li><b>Text</b>: toca on el vols i escriu. ${K('Esc')} o tocar fora per acabar. Doble clic per tornar-lo a editar.</li>
      <li><b>Nota</b>: deixa una icona de comentari amb el text que vulguis.</li>
      <li>Amb <b>Selecciona</b> pots moure qualsevol anotació, canviar-ne la mida amb els quadradets, canviar-ne el color, el gruix i l'opacitat, afegir-hi un comentari o esborrar-la (${K('Supr')}).</li>
      <li><b>Goma</b>: toca una anotació per esborrar-la. Tot es pot desfer amb ${K('Ctrl')}+${K('Z')}.</li>
      <li>Les anotacions es desen com a anotacions PDF estàndard: es veuen a Adobe Acrobat, a Chrome, a Edge i a qualsevol lector.</li></ul>`],
    ['✍️ Omplir i signar', `<ul>
      <li>Si el PDF té <b>formulari</b>, toca els camps i escriu-hi directament.</li>
      <li><b>Signatura</b>: dibuixa-la, escriu el nom (tria la lletra que més t'agradi) o fes servir una foto de la teva signatura. Es pot recordar per a la propera vegada. Després toca on la vols i ajusta-la.</li>
      <li><b>Inicials</b>, <b>Marca ✓</b>, <b>Creu ✗</b>, <b>Punt ●</b>, <b>Data</b> d'avui, <b>Segell</b> (Aprovat, Rebut, Confidencial… o el teu) i <b>Imatge</b>.</li>
      <li>Per escriure en un formulari que no té camps, fes servir <b>Text</b>.</li></ul>`],
    ['📑 Pàgines', `<ul>
      <li>Toca les pàgines per triar-les (amb ${K('Maj')} en tries un tros seguit). Arrossega-les per canviar l'ordre.</li>
      <li><b>Gira</b>, <b>Esborra</b>, <b>Duplica</b>, <b>Extreu</b> (desa les triades en un PDF nou), insereix una pàgina <b>en blanc</b> o pàgines <b>d'un altre PDF o d'imatges</b>.</li>
      <li>Doble clic en una pàgina per obrir-la a la vista de lectura.</li></ul>`],
    ['🧰 Eines', `<ul>
      <li><b>Combina</b> diversos PDF i imatges en un de sol. <b>Divideix</b> cada N pàgines, per rangs o una per pàgina.</li>
      <li><b>Redueix la mida</b>: optimitza sense perdre qualitat, o comprimeix fort per enviar per correu.</li>
      <li><b>Contrasenya</b>: protegeix amb xifratge AES-256, amb restriccions d'imprimir o copiar si vols; també la pots treure.</li>
      <li><b>Marca d'aigua</b>, <b>Numera pàgines</b> i <b>Retalla marges</b>.</li>
      <li><b>Tapa (redacció)</b>: dibuixa rectangles sobre dades privades i toca «Aplica la redacció». El que hi ha a sota s'elimina de veritat, no només es tapa.</li>
      <li><b>Exporta</b> pàgines com a imatges PNG/JPG o tot el text en un .txt. <b>Aplana</b> les anotacions i els formularis. <b>Propietats</b>: informació del document i metadades.</li></ul>`],
    ['💾 Desar, compartir i imprimir', `<ul>
      <li><b>Desa</b> (${K('Ctrl')}+${K('S')}) guarda els canvis al mateix fitxer quan es pot; si no, et pregunta on. <b>Desa com…</b> (menú ⋯) sempre pregunta.</li>
      <li>Al mòbil, els documents es desen a <b>Documents/Xoriguer PDF</b>. Amb <b>Comparteix</b> l'envies per WhatsApp, correu…</li>
      <li><b>Imprimeix</b> (${K('Ctrl')}+${K('P')}) inclou les anotacions i el que has omplert.</li>
      <li>Si tanques amb canvis sense desar, l'app t'avisa.</li></ul>`],
    ['⌨️ Dreceres de teclat', `<ul>
      <li>${K('Ctrl')}+${K('O')} obre · ${K('Ctrl')}+${K('S')} desa · ${K('Ctrl')}+${K('Maj')}+${K('S')} desa com · ${K('Ctrl')}+${K('P')} imprimeix</li>
      <li>${K('Ctrl')}+${K('F')} cerca · ${K('Ctrl')}+${K('Z')} desfés · ${K('Ctrl')}+${K('Y')} refés · ${K('Supr')} esborra l'anotació triada</li>
      <li>${K('Ctrl')}+${K('+')} / ${K('Ctrl')}+${K('−')} zoom · ${K('Ctrl')}+${K('0')} amplada de pàgina · ${K('Inici')} / ${K('Fi')} primera i última pàgina</li>
      <li>${K('F5')} presentació · ${K('Esc')} cancel·la l'eina o surt</li></ul>`],
    ['📲 Instal·lar-la a tots els aparells', `<ul>
      <li><b>Windows</b>: baixa l'instal·lador de xoriguer.dev. Si Windows avisa («SmartScreen»), toca «Més informació → Executa igualment»: és perquè l'app encara no té firma de pagament.</li>
      <li><b>Linux</b>: AppImage (dona-li permís d'execució i obre-la) o paquet .deb.</li>
      <li><b>Android</b>: baixa l'APK i instal·la-la. Les versions noves s'instal·len per sobre sense perdre res.</li>
      <li><b>iPhone, iPad i Mac</b>: obre la web amb Safari i tria «Comparteix → Afegeix a la pantalla d'inici» (o «Afegeix al Dock» al Mac). Funciona sense connexió.</li>
      <li><b>Qualsevol ordinador</b> amb Chrome o Edge: obre la web i toca «Instal·la».</li></ul>`],
    ['⬆️ Actualitzacions', `<p>A <b>Opcions → Busca actualitzacions</b>. L'app d'ordinador i la d'Android també ho miren soles un cop al dia i t'avisen. La versió web s'actualitza sola.</p>`],
    ['🔒 Privacitat', `<p>Xoriguer PDF és gratuït, sense anuncis i sense comptes. Els documents <b>no surten mai del teu aparell</b>: tot es fa dins de l'app, fins i tot sense connexió.</p>`],
    ['❓ Preguntes', `<ul>
      <li><b>Puc canviar el text original del PDF?</b> No directament: pots tapar-lo (rectangle blanc farcit o redacció) i escriure-hi a sobre amb l'eina Text.</li>
      <li><b>Les signatures són signatures digitals amb certificat?</b> No: són signatures visuals, com signar un paper. Per a tràmits amb certificat digital fes servir AutoFirma o l'eina oficial.</li>
      <li><b>Un PDF escanejat no deixa seleccionar text.</b> És una imatge; pots ressaltar arrossegant un rectangle.</li></ul>`],
  ],
  es: [
    ['📂 Primeros pasos', `<ul>
      <li><b>Abre un PDF</b>: toca la zona grande del inicio, arrastra el archivo a la ventana o, si tienes la app instalada, haz doble clic (ordenador) o elige «Abrir con… Xoriguer PDF» (móvil).</li>
      <li>Los últimos documentos salen en <b>Recientes</b>. La app recuerda la página donde te quedaste.</li>
      <li>Arriba hay cinco pestañas: <b>Leer</b>, <b>Anotar</b>, <b>Rellenar y firmar</b>, <b>Páginas</b> y <b>Herramientas</b>. Cada una muestra solo los botones que necesitas.</li></ul>`],
    ['📖 Leer', `<ul>
      <li>Cambia de página con la rueda del ratón, las flechas, ${K('Re Pág')}/${K('Av Pág')} o escribiendo el número abajo.</li>
      <li><b>Zoom</b>: ${K('Ctrl')} + rueda, pellizco con dos dedos, los botones − y + o el menú (ancho de página, página entera, tamaño real…).</li>
      <li><b>Vistas</b>: Continua, Página a página o Doble (como un libro). En «Página», desliza el dedo de lado y la hoja se gira. <b>Girar</b> solo cambia la vista; para girar de verdad, hazlo en Páginas.</li>
      <li><b>Tema</b>: Normal, Sepia (descansa la vista) o Noche (fondo oscuro para leer a oscuras).</li>
      <li><b>Presentación</b> (${K('F5')}): pantalla completa, una página cada vez. Avanza con las flechas o haciendo clic; sal con ${K('Esc')}.</li>
      <li><b>Voz alta</b>: lee el documento desde la página actual. La velocidad se cambia en Opciones.</li>
      <li>El botón ☰ abre el <b>panel lateral</b>: miniaturas, índice, comentarios, tus marcadores y los archivos adjuntos y capas del PDF.</li></ul>`],
    ['🔎 Buscar', `<p>Toca la lupa o pulsa ${K('Ctrl')}+${K('F')}. ${K('Intro')} va al siguiente y ${K('Mayús')}+${K('Intro')} al anterior. Puedes distinguir mayúsculas, palabra completa y acentos.</p>`],
    ['🖍️ Anotar', `<ul>
      <li><b>Resaltar, Subrayar y Tachar</b>: elige la herramienta y selecciona el texto con el ratón o el dedo. En un documento escaneado (sin texto), arrastra un rectángulo.</li>
      <li><b>Lápiz</b>: dibujo libre. <b>Rectángulo, Círculo, Línea y Flecha</b>: arrastra; con ${K('Mayús')} haces cuadrados, círculos y ángulos de 45°.</li>
      <li><b>Texto</b>: toca donde lo quieres y escribe. ${K('Esc')} o tocar fuera para acabar. Doble clic para volver a editarlo.</li>
      <li><b>Nota</b>: deja un icono de comentario con el texto que quieras.</li>
      <li>Con <b>Seleccionar</b> puedes mover cualquier anotación, cambiar su tamaño con los cuadraditos, su color, grosor y opacidad, añadir un comentario o borrarla (${K('Supr')}).</li>
      <li><b>Goma</b>: toca una anotación para borrarla. Todo se puede deshacer con ${K('Ctrl')}+${K('Z')}.</li>
      <li>Las anotaciones se guardan como anotaciones PDF estándar: se ven en Adobe Acrobat, Chrome, Edge y cualquier lector.</li></ul>`],
    ['✍️ Rellenar y firmar', `<ul>
      <li>Si el PDF tiene <b>formulario</b>, toca los campos y escribe directamente.</li>
      <li><b>Firma</b>: dibújala, escribe el nombre (elige la letra que más te guste) o usa una foto de tu firma. Se puede recordar para la próxima vez. Luego toca donde la quieres y ajústala.</li>
      <li><b>Iniciales</b>, <b>Marca ✓</b>, <b>Cruz ✗</b>, <b>Punto ●</b>, <b>Fecha</b> de hoy, <b>Sello</b> (Aprobado, Recibido, Confidencial… o el tuyo) e <b>Imagen</b>.</li>
      <li>Para escribir en un formulario que no tiene campos, usa <b>Texto</b>.</li></ul>`],
    ['📑 Páginas', `<ul>
      <li>Toca las páginas para elegirlas (con ${K('Mayús')} eliges un tramo seguido). Arrástralas para cambiar el orden.</li>
      <li><b>Girar</b>, <b>Borrar</b>, <b>Duplicar</b>, <b>Extraer</b> (guarda las elegidas en un PDF nuevo), inserta una página <b>en blanco</b> o páginas <b>de otro PDF o de imágenes</b>.</li>
      <li>Doble clic en una página para abrirla en la vista de lectura.</li></ul>`],
    ['🧰 Herramientas', `<ul>
      <li><b>Combinar</b> varios PDF e imágenes en uno solo. <b>Dividir</b> cada N páginas, por rangos o una por página.</li>
      <li><b>Reducir tamaño</b>: optimiza sin perder calidad, o comprime fuerte para enviar por correo.</li>
      <li><b>Contraseña</b>: protege con cifrado AES-256, con restricciones de imprimir o copiar si quieres; también puedes quitarla.</li>
      <li><b>Marca de agua</b>, <b>Numerar páginas</b> y <b>Recortar márgenes</b>.</li>
      <li><b>Tapar (redacción)</b>: dibuja rectángulos sobre datos privados y toca «Aplicar la redacción». Lo que hay debajo se elimina de verdad, no solo se tapa.</li>
      <li><b>Exporta</b> páginas como imágenes PNG/JPG o todo el texto en un .txt. <b>Aplana</b> anotaciones y formularios. <b>Propiedades</b>: información del documento y metadatos.</li></ul>`],
    ['💾 Guardar, compartir e imprimir', `<ul>
      <li><b>Guardar</b> (${K('Ctrl')}+${K('S')}) guarda los cambios en el mismo archivo cuando se puede; si no, pregunta dónde. <b>Guardar como…</b> (menú ⋯) siempre pregunta.</li>
      <li>En el móvil, los documentos se guardan en <b>Documents/Xoriguer PDF</b>. Con <b>Compartir</b> lo envías por WhatsApp, correo…</li>
      <li><b>Imprimir</b> (${K('Ctrl')}+${K('P')}) incluye las anotaciones y lo que has rellenado.</li>
      <li>Si cierras con cambios sin guardar, la app te avisa.</li></ul>`],
    ['⌨️ Atajos de teclado', `<ul>
      <li>${K('Ctrl')}+${K('O')} abrir · ${K('Ctrl')}+${K('S')} guardar · ${K('Ctrl')}+${K('Mayús')}+${K('S')} guardar como · ${K('Ctrl')}+${K('P')} imprimir</li>
      <li>${K('Ctrl')}+${K('F')} buscar · ${K('Ctrl')}+${K('Z')} deshacer · ${K('Ctrl')}+${K('Y')} rehacer · ${K('Supr')} borra la anotación elegida</li>
      <li>${K('Ctrl')}+${K('+')} / ${K('Ctrl')}+${K('−')} zoom · ${K('Ctrl')}+${K('0')} ancho de página · ${K('Inicio')} / ${K('Fin')} primera y última página</li>
      <li>${K('F5')} presentación · ${K('Esc')} cancela la herramienta o sale</li></ul>`],
    ['📲 Instalarla en todos los dispositivos', `<ul>
      <li><b>Windows</b>: descarga el instalador de xoriguer.dev. Si Windows avisa («SmartScreen»), toca «Más información → Ejecutar de todas formas»: es porque la app aún no tiene firma de pago.</li>
      <li><b>Linux</b>: AppImage (dale permiso de ejecución y ábrela) o paquete .deb.</li>
      <li><b>Android</b>: descarga el APK e instálalo. Las versiones nuevas se instalan encima sin perder nada.</li>
      <li><b>iPhone, iPad y Mac</b>: abre la web con Safari y elige «Compartir → Añadir a pantalla de inicio» (o «Añadir al Dock» en el Mac). Funciona sin conexión.</li>
      <li><b>Cualquier ordenador</b> con Chrome o Edge: abre la web y toca «Instalar».</li></ul>`],
    ['⬆️ Actualizaciones', `<p>En <b>Opciones → Buscar actualizaciones</b>. La app de ordenador y la de Android también lo miran solas una vez al día y te avisan. La versión web se actualiza sola.</p>`],
    ['🔒 Privacidad', `<p>Xoriguer PDF es gratuito, sin anuncios y sin cuentas. Los documentos <b>nunca salen de tu dispositivo</b>: todo se hace dentro de la app, incluso sin conexión.</p>`],
    ['❓ Preguntas', `<ul>
      <li><b>¿Puedo cambiar el texto original del PDF?</b> No directamente: puedes taparlo (rectángulo blanco relleno o redacción) y escribir encima con la herramienta Texto.</li>
      <li><b>¿Las firmas son firmas digitales con certificado?</b> No: son firmas visuales, como firmar un papel. Para trámites con certificado digital usa AutoFirma o la herramienta oficial.</li>
      <li><b>Un PDF escaneado no deja seleccionar texto.</b> Es una imagen; puedes resaltar arrastrando un rectángulo.</li></ul>`],
  ],
  fr: [
    ['📂 Premiers pas', `<ul>
      <li><b>Ouvrez un PDF</b> : touchez la grande zone de l’accueil, glissez le fichier dans la fenêtre ou, si l’appli est installée, double-cliquez dessus (ordinateur) ou choisissez « Ouvrir avec… Xoriguer PDF » (mobile).</li>
      <li>Les derniers documents apparaissent dans <b>Récents</b>. L’appli se souvient de la page où vous vous êtes arrêté.</li>
      <li>En haut, cinq onglets : <b>Lire</b>, <b>Annoter</b>, <b>Remplir et signer</b>, <b>Pages</b> et <b>Outils</b>. Chacun n’affiche que les boutons utiles.</li></ul>`],
    ['📖 Lire', `<ul>
      <li>Changez de page avec la molette, les flèches, ${K('Pg préc')}/${K('Pg suiv')} ou en tapant le numéro en bas.</li>
      <li><b>Zoom</b> : ${K('Ctrl')} + molette, pincement à deux doigts, les boutons − et + ou le menu (largeur de page, page entière, taille réelle…).</li>
      <li><b>Affichages</b> : Continu, Page par page ou Double (comme un livre). En « Page », glissez le doigt sur le côté et la feuille se tourne. <b>Pivoter</b> ne change que l’affichage ; pour pivoter réellement, utilisez Pages.</li>
      <li><b>Thème</b> : Normal, Sépia (repose les yeux) ou Nuit (fond sombre pour lire dans le noir).</li>
      <li><b>Présentation</b> (${K('F5')}) : plein écran, une page à la fois. Avancez avec les flèches ou un clic ; quittez avec ${K('Échap')}.</li>
      <li><b>Lecture à voix haute</b> : lit le document à partir de la page actuelle. La vitesse se règle dans Options.</li>
      <li>Le bouton ☰ ouvre le <b>panneau latéral</b> : miniatures, sommaire, commentaires, vos signets, pièces jointes et calques du PDF.</li></ul>`],
    ['🔎 Rechercher', `<p>Touchez la loupe ou appuyez sur ${K('Ctrl')}+${K('F')}. ${K('Entrée')} passe au suivant et ${K('Maj')}+${K('Entrée')} au précédent. Vous pouvez respecter la casse, le mot entier et les accents.</p>`],
    ['🖍️ Annoter', `<ul>
      <li><b>Surligner, Souligner et Barrer</b> : choisissez l’outil et sélectionnez le texte à la souris ou au doigt. Dans un document scanné (sans texte), tracez un rectangle.</li>
      <li><b>Crayon</b> : dessin libre. <b>Rectangle, Cercle, Ligne et Flèche</b> : faites glisser ; avec ${K('Maj')} vous obtenez carrés, cercles et angles de 45°.</li>
      <li><b>Texte</b> : touchez l’endroit voulu et écrivez. ${K('Échap')} ou touchez ailleurs pour terminer. Double-clic pour le modifier.</li>
      <li><b>Note</b> : place une icône de commentaire avec le texte de votre choix.</li>
      <li>Avec <b>Sélectionner</b>, déplacez une annotation, redimensionnez-la avec les poignées, changez sa couleur, son épaisseur et son opacité, ajoutez un commentaire ou supprimez-la (${K('Suppr')}).</li>
      <li><b>Gomme</b> : touchez une annotation pour l’effacer. Tout peut être annulé avec ${K('Ctrl')}+${K('Z')}.</li>
      <li>Les annotations sont enregistrées comme annotations PDF standard : visibles dans Adobe Acrobat, Chrome, Edge et tout lecteur.</li></ul>`],
    ['✍️ Remplir et signer', `<ul>
      <li>Si le PDF contient un <b>formulaire</b>, touchez les champs et écrivez directement.</li>
      <li><b>Signature</b> : dessinez-la, tapez votre nom (choisissez l’écriture) ou utilisez une photo de votre signature. Elle peut être mémorisée. Touchez ensuite l’endroit voulu et ajustez-la.</li>
      <li><b>Initiales</b>, <b>Coche ✓</b>, <b>Croix ✗</b>, <b>Point ●</b>, <b>Date</b> du jour, <b>Tampon</b> (Approuvé, Reçu, Confidentiel… ou le vôtre) et <b>Image</b>.</li>
      <li>Pour écrire sur un formulaire sans champs, utilisez <b>Texte</b>.</li></ul>`],
    ['📑 Pages', `<ul>
      <li>Touchez les pages pour les choisir (avec ${K('Maj')} vous choisissez une série). Faites-les glisser pour changer l’ordre.</li>
      <li><b>Pivoter</b>, <b>Supprimer</b>, <b>Dupliquer</b>, <b>Extraire</b> (enregistre les pages choisies dans un nouveau PDF), insérer une page <b>blanche</b> ou des pages <b>d’un autre PDF ou d’images</b>.</li>
      <li>Double-clic sur une page pour l’ouvrir en lecture.</li></ul>`],
    ['🧰 Outils', `<ul>
      <li><b>Fusionner</b> plusieurs PDF et images en un seul. <b>Diviser</b> toutes les N pages, par plages ou une par page.</li>
      <li><b>Réduire la taille</b> : optimise sans perte, ou compresse fortement pour l’envoi par e-mail.</li>
      <li><b>Mot de passe</b> : protège avec un chiffrement AES-256, avec restrictions d’impression ou de copie si vous voulez ; vous pouvez aussi l’enlever.</li>
      <li><b>Filigrane</b>, <b>Numéroter les pages</b> et <b>Rogner les marges</b>.</li>
      <li><b>Masquer (caviardage)</b> : tracez des rectangles sur les données privées et touchez « Appliquer le caviardage ». Ce qui est dessous est réellement supprimé, pas seulement caché.</li>
      <li><b>Exporter</b> des pages en images PNG/JPG ou tout le texte en .txt. <b>Aplatir</b> annotations et formulaires. <b>Propriétés</b> : informations et métadonnées.</li></ul>`],
    ['💾 Enregistrer, partager et imprimer', `<ul>
      <li><b>Enregistrer</b> (${K('Ctrl')}+${K('S')}) écrit dans le même fichier quand c’est possible ; sinon, l’appli demande où. <b>Enregistrer sous…</b> (menu ⋯) demande toujours.</li>
      <li>Sur mobile, les documents vont dans <b>Documents/Xoriguer PDF</b>. Avec <b>Partager</b>, envoyez-le par WhatsApp, e-mail…</li>
      <li><b>Imprimer</b> (${K('Ctrl')}+${K('P')}) inclut les annotations et ce que vous avez rempli.</li>
      <li>Si vous fermez avec des modifications non enregistrées, l’appli vous prévient.</li></ul>`],
    ['⌨️ Raccourcis clavier', `<ul>
      <li>${K('Ctrl')}+${K('O')} ouvrir · ${K('Ctrl')}+${K('S')} enregistrer · ${K('Ctrl')}+${K('Maj')}+${K('S')} enregistrer sous · ${K('Ctrl')}+${K('P')} imprimer</li>
      <li>${K('Ctrl')}+${K('F')} rechercher · ${K('Ctrl')}+${K('Z')} annuler · ${K('Ctrl')}+${K('Y')} rétablir · ${K('Suppr')} supprime l’annotation choisie</li>
      <li>${K('Ctrl')}+${K('+')} / ${K('Ctrl')}+${K('−')} zoom · ${K('Ctrl')}+${K('0')} largeur de page · ${K('Début')} / ${K('Fin')} première et dernière page</li>
      <li>${K('F5')} présentation · ${K('Échap')} annule l’outil ou quitte</li></ul>`],
    ['📲 L’installer sur tous vos appareils', `<ul>
      <li><b>Windows</b> : téléchargez l’installeur sur xoriguer.dev. Si Windows avertit (« SmartScreen »), touchez « Informations complémentaires → Exécuter quand même » : l’appli n’a pas encore de signature payante.</li>
      <li><b>Linux</b> : AppImage (rendez-la exécutable et ouvrez-la) ou paquet .deb.</li>
      <li><b>Android</b> : téléchargez l’APK et installez-le. Les nouvelles versions s’installent par-dessus sans rien perdre.</li>
      <li><b>iPhone, iPad et Mac</b> : ouvrez le site avec Safari et choisissez « Partager → Sur l’écran d’accueil » (ou « Ajouter au Dock » sur Mac). Fonctionne hors connexion.</li>
      <li><b>Tout ordinateur</b> avec Chrome ou Edge : ouvrez le site et touchez « Installer ».</li></ul>`],
    ['⬆️ Mises à jour', `<p>Dans <b>Options → Rechercher des mises à jour</b>. Les applis ordinateur et Android vérifient aussi seules une fois par jour et vous préviennent. La version web se met à jour toute seule.</p>`],
    ['🔒 Confidentialité', `<p>Xoriguer PDF est gratuit, sans publicité et sans compte. Les documents <b>ne quittent jamais votre appareil</b> : tout se fait dans l’appli, même hors connexion.</p>`],
    ['❓ Questions', `<ul>
      <li><b>Puis-je modifier le texte original du PDF ?</b> Pas directement : vous pouvez le masquer (rectangle blanc rempli ou caviardage) et écrire par-dessus avec l’outil Texte.</li>
      <li><b>Les signatures sont-elles des signatures numériques avec certificat ?</b> Non : ce sont des signatures visuelles, comme sur papier. Pour les démarches avec certificat, utilisez l’outil officiel.</li>
      <li><b>Un PDF scanné ne permet pas de sélectionner le texte.</b> C’est une image ; vous pouvez surligner en traçant un rectangle.</li></ul>`],
  ],
  en: [
    ['📂 Getting started', `<ul>
      <li><b>Open a PDF</b>: tap the big area on the home screen, drag the file into the window or, if the app is installed, double-click it (computer) or choose “Open with… Xoriguer PDF” (phone).</li>
      <li>Your latest documents appear under <b>Recent</b>. The app remembers the page where you left off.</li>
      <li>At the top there are five tabs: <b>Read</b>, <b>Annotate</b>, <b>Fill &amp; sign</b>, <b>Pages</b> and <b>Tools</b>. Each one shows only the buttons you need.</li></ul>`],
    ['📖 Reading', `<ul>
      <li>Move between pages with the mouse wheel, the arrow keys, ${K('Page Up')}/${K('Page Down')} or by typing the number at the bottom.</li>
      <li><b>Zoom</b>: ${K('Ctrl')} + wheel, pinch with two fingers, the − and + buttons or the menu (page width, whole page, actual size…).</li>
      <li><b>Views</b>: Continuous, Single page or Two pages (like a book). In “Page” view, swipe sideways and the sheet turns. <b>Rotate</b> only changes the view; to really rotate pages, use Pages.</li>
      <li><b>Theme</b>: Normal, Sepia (easier on the eyes) or Night (dark background for reading in the dark).</li>
      <li><b>Presentation</b> (${K('F5')}): full screen, one page at a time. Move with the arrow keys or a click; exit with ${K('Esc')}.</li>
      <li><b>Read aloud</b>: reads the document from the current page. Change the speed in Options.</li>
      <li>The ☰ button opens the <b>side panel</b>: thumbnails, contents, comments, your bookmarks, and the PDF’s attachments and layers.</li></ul>`],
    ['🔎 Search', `<p>Tap the magnifier or press ${K('Ctrl')}+${K('F')}. ${K('Enter')} goes to the next match and ${K('Shift')}+${K('Enter')} to the previous one. You can match case, whole words and accents.</p>`],
    ['🖍️ Annotating', `<ul>
      <li><b>Highlight, Underline and Strike out</b>: pick the tool and select the text with the mouse or your finger. In a scanned document (no text), drag a rectangle.</li>
      <li><b>Pen</b>: free drawing. <b>Rectangle, Circle, Line and Arrow</b>: drag; hold ${K('Shift')} for squares, circles and 45° angles.</li>
      <li><b>Text</b>: tap where you want it and type. ${K('Esc')} or tap outside to finish. Double-click to edit it again.</li>
      <li><b>Note</b>: leaves a comment icon with any text you like.</li>
      <li>With <b>Select</b> you can move any annotation, resize it with the handles, change its colour, thickness and opacity, add a comment or delete it (${K('Del')}).</li>
      <li><b>Eraser</b>: tap an annotation to delete it. Everything can be undone with ${K('Ctrl')}+${K('Z')}.</li>
      <li>Annotations are saved as standard PDF annotations: they show in Adobe Acrobat, Chrome, Edge and any reader.</li></ul>`],
    ['✍️ Fill &amp; sign', `<ul>
      <li>If the PDF has a <b>form</b>, tap the fields and type directly.</li>
      <li><b>Signature</b>: draw it, type your name (choose the handwriting you like) or use a photo of your signature. It can be remembered for next time. Then tap where you want it and adjust it.</li>
      <li><b>Initials</b>, <b>Check ✓</b>, <b>Cross ✗</b>, <b>Dot ●</b>, today’s <b>Date</b>, <b>Stamp</b> (Approved, Received, Confidential… or your own) and <b>Image</b>.</li>
      <li>To write on a form without fields, use <b>Text</b>.</li></ul>`],
    ['📑 Pages', `<ul>
      <li>Tap pages to select them (hold ${K('Shift')} for a range). Drag them to change the order.</li>
      <li><b>Rotate</b>, <b>Delete</b>, <b>Duplicate</b>, <b>Extract</b> (saves the selected pages as a new PDF), insert a <b>blank</b> page or pages <b>from another PDF or images</b>.</li>
      <li>Double-click a page to open it in reading view.</li></ul>`],
    ['🧰 Tools', `<ul>
      <li><b>Merge</b> several PDFs and images into one. <b>Split</b> every N pages, by ranges or one per page.</li>
      <li><b>Reduce size</b>: optimise without losing quality, or compress hard to send by email.</li>
      <li><b>Password</b>: protect with AES-256 encryption, optionally restricting printing or copying; you can also remove it.</li>
      <li><b>Watermark</b>, <b>Number pages</b> and <b>Crop margins</b>.</li>
      <li><b>Redact</b>: draw rectangles over private data and tap “Apply redaction”. What is underneath is really removed, not just covered.</li>
      <li><b>Export</b> pages as PNG/JPG images or all the text as a .txt. <b>Flatten</b> annotations and forms. <b>Properties</b>: document information and metadata.</li></ul>`],
    ['💾 Saving, sharing and printing', `<ul>
      <li><b>Save</b> (${K('Ctrl')}+${K('S')}) writes to the same file when possible; otherwise it asks where. <b>Save as…</b> (⋯ menu) always asks.</li>
      <li>On phones, documents are saved to <b>Documents/Xoriguer PDF</b>. Use <b>Share</b> to send it by WhatsApp, email…</li>
      <li><b>Print</b> (${K('Ctrl')}+${K('P')}) includes your annotations and anything you filled in.</li>
      <li>If you close with unsaved changes, the app warns you.</li></ul>`],
    ['⌨️ Keyboard shortcuts', `<ul>
      <li>${K('Ctrl')}+${K('O')} open · ${K('Ctrl')}+${K('S')} save · ${K('Ctrl')}+${K('Shift')}+${K('S')} save as · ${K('Ctrl')}+${K('P')} print</li>
      <li>${K('Ctrl')}+${K('F')} search · ${K('Ctrl')}+${K('Z')} undo · ${K('Ctrl')}+${K('Y')} redo · ${K('Del')} deletes the selected annotation</li>
      <li>${K('Ctrl')}+${K('+')} / ${K('Ctrl')}+${K('−')} zoom · ${K('Ctrl')}+${K('0')} page width · ${K('Home')} / ${K('End')} first and last page</li>
      <li>${K('F5')} presentation · ${K('Esc')} cancels the tool or exits</li></ul>`],
    ['📲 Install it on all your devices', `<ul>
      <li><b>Windows</b>: download the installer from xoriguer.dev. If Windows warns you (“SmartScreen”), tap “More info → Run anyway”: the app doesn’t have a paid signature yet.</li>
      <li><b>Linux</b>: AppImage (make it executable and open it) or .deb package.</li>
      <li><b>Android</b>: download the APK and install it. New versions install over the old one without losing anything.</li>
      <li><b>iPhone, iPad and Mac</b>: open the website in Safari and choose “Share → Add to Home Screen” (or “Add to Dock” on a Mac). Works offline.</li>
      <li><b>Any computer</b> with Chrome or Edge: open the website and tap “Install”.</li></ul>`],
    ['⬆️ Updates', `<p>In <b>Options → Check for updates</b>. The desktop and Android apps also check once a day and tell you. The web version updates itself.</p>`],
    ['🔒 Privacy', `<p>Xoriguer PDF is free, with no ads and no accounts. Your documents <b>never leave your device</b>: everything happens inside the app, even offline.</p>`],
    ['❓ Questions', `<ul>
      <li><b>Can I change the PDF’s original text?</b> Not directly: you can cover it (filled white rectangle or redaction) and type on top with the Text tool.</li>
      <li><b>Are the signatures digital signatures with a certificate?</b> No: they are visual signatures, like signing on paper. For procedures that need a digital certificate, use the official tool.</li>
      <li><b>A scanned PDF doesn’t let me select text.</b> It’s an image; you can highlight by dragging a rectangle.</li></ul>`],
  ],
};
