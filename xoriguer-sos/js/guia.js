// Xoriguer SOS — guia d'ús en 4 llengües (HTML per llengua; no passa per traduccions.js).
// {num} = número d'emergència configurat.

const G = {
  ca: `
<p>Xoriguer SOS és un <b>botó d'emergència</b>: si caus, et trobes malament o tens un accident, el mantens premut i l'app avisa per tu.</p>

<h3>1. Prepara-la (només el primer dia)</h3>
<ol>
  <li>Toca <b>Opcions</b> (a dalt a la dreta).</li>
  <li>A <b>Contactes d'emergència</b>, toca <b>Afegeix un contacte</b> i posa el nom i el telèfon d'algú de confiança: un fill, una filla, un veí… En pots posar tants com vulguis. El primer de la llista és el primer a qui es truca.</li>
  <li>Toca <b>Dona els permisos</b> i accepta tot el que et demani el telèfon (trucar, SMS i ubicació). Sense permisos, l'app no pot avisar sola.</li>
  <li>Omple <b>Les meves dades</b>: nom, grup sanguini, al·lèrgies, medicació… Els sanitaris ho podran veure a la «Fitxa mèdica».</li>
  <li>Toca <b>Fes una prova ara</b> per veure com funciona sense trucar a ningú.</li>
</ol>

<h3>2. Quan necessitis ajuda</h3>
<ol>
  <li><b>Mantén premut el botó vermell SOS</b>. Al voltant s'omple un cercle i compta els segons.</li>
  <li>Surt un <b>compte enrere</b> gran. Si l'has premut sense voler, toca <b>Cancel·la</b> i no passa res.</li>
  <li>En acabar el compte enrere, l'app:
    <ul>
      <li>envia un <b>SMS amb la teva ubicació</b> (un enllaç al mapa) a tots els contactes que en reben;</li>
      <li><b>truca al {num}</b> (o al primer contacte, si ho has triat així a Opcions).</li>
    </ul>
  </li>
</ol>
<p class="nota"><b>Important:</b> quan l'app truca al {num}, el telèfon mostra el número ja marcat i <b>cal prémer el botó verd</b> de trucar. És una norma d'Android i d'iPhone per evitar trucades falses al 112. Les trucades als contactes, a Android, surten soles.</p>

<h3>3. La pantalla d'emergència</h3>
<p>Mentre dura l'emergència veuràs què s'ha fet (ubicació, missatge, trucada) i botons grans per:</p>
<ul>
  <li><b>Trucar al {num}</b> o a cadascun dels contactes.</li>
  <li><b>Tornar a enviar la ubicació</b> (per exemple, si t'has mogut).</li>
  <li>Ensenyar la <b>Fitxa mèdica</b> als sanitaris.</li>
  <li><b>Fer sonar una sirena</b> perquè et sentin si ets a prop d'algú.</li>
  <li><b>Estic bé: avisa i acaba</b>: envia un missatge als contactes dient que ja estàs bé.</li>
</ul>

<h3>4. Opcions útils</h3>
<ul>
  <li><b>Segons que cal mantenir-lo premut</b>: 3 segons va bé per no activar-lo sense voler.</li>
  <li><b>Compte enrere</b>: temps per poder cancel·lar. Amb «Cap», avisa de seguida.</li>
  <li><b>Mode prova sempre activat</b>: per aprendre sense por; recorda de treure'l després.</li>
  <li><b>Botons de trucada ràpida</b>: a la pantalla principal, per trucar als contactes amb un toc.</li>
  <li><b>Idioma</b>: català, castellà, francès o anglès.</li>
  <li><b>Busca actualitzacions</b>: comprova si hi ha una versió nova.</li>
</ul>

<h3>5. Consells</h3>
<ul>
  <li>Posa l'app a la <b>pantalla d'inici</b>, ben a la vista.</li>
  <li>Porta el mòbil <b>carregat</b> i a sobre. Sense bateria ni cobertura, no pot avisar.</li>
  <li>Activa també l'<b>SOS del sistema</b>, que pot trucar al 112 sense tocar res més:
    a Android, <i>Configuració → Seguretat i emergència → SOS d'emergència</i> (prémer 5 cops el botó d'engegada);
    a l'iPhone, <i>Configuració → Emergència SOS</i> (mantenir premut el botó lateral i un de volum).</li>
  <li>Digues als teus contactes que <b>poden rebre un SMS de Xoriguer SOS</b> i què han de fer.</li>
  <li>Fes una prova de tant en tant amb el <b>mode prova</b>.</li>
</ul>

<h3>6. iPhone</h3>
<p>A l'iPhone, Xoriguer SOS s'obre des de Safari i s'hi afegeix a la pantalla d'inici (<i>Comparteix → Afegeix a la pantalla d'inici</i>). Apple no deixa que cap app truqui ni enviï missatges sola: el telèfon sempre demanarà confirmar la trucada i prémer «Envia» al missatge.</p>

<h3>7. Privadesa</h3>
<p>Gratuïta, sense anuncis i sense comptes. Les teves dades es queden al telèfon. Només s'envien els SMS als contactes que tu poses (amb el cost normal d'un SMS segons la teva tarifa).</p>
<p class="suau petit">Xoriguer SOS és una ajuda i no substitueix els serveis d'emergència. Si pots, truca directament al 112. Les trucades falses al 112 poden ser sancionades: fes servir el mode prova.</p>
`,

  es: `
<p>Xoriguer SOS es un <b>botón de emergencia</b>: si te caes, te encuentras mal o tienes un accidente, lo mantienes pulsado y la app avisa por ti.</p>

<h3>1. Prepárala (solo el primer día)</h3>
<ol>
  <li>Toca <b>Opciones</b> (arriba a la derecha).</li>
  <li>En <b>Contactos de emergencia</b>, toca <b>Añadir un contacto</b> y pon el nombre y el teléfono de alguien de confianza: un hijo, una hija, un vecino… Puedes poner tantos como quieras. El primero de la lista es el primero al que se llama.</li>
  <li>Toca <b>Dar los permisos</b> y acepta todo lo que pida el teléfono (llamar, SMS y ubicación). Sin permisos, la app no puede avisar sola.</li>
  <li>Rellena <b>Mis datos</b>: nombre, grupo sanguíneo, alergias, medicación… Los sanitarios podrán verlo en la «Ficha médica».</li>
  <li>Toca <b>Hacer una prueba ahora</b> para ver cómo funciona sin llamar a nadie.</li>
</ol>

<h3>2. Cuando necesites ayuda</h3>
<ol>
  <li><b>Mantén pulsado el botón rojo SOS</b>. Alrededor se llena un círculo y cuenta los segundos.</li>
  <li>Aparece una <b>cuenta atrás</b> grande. Si lo has pulsado sin querer, toca <b>Cancelar</b> y no pasa nada.</li>
  <li>Al acabar la cuenta atrás, la app:
    <ul>
      <li>envía un <b>SMS con tu ubicación</b> (un enlace al mapa) a todos los contactos que lo reciben;</li>
      <li><b>llama al {num}</b> (o al primer contacto, si lo has elegido así en Opciones).</li>
    </ul>
  </li>
</ol>
<p class="nota"><b>Importante:</b> cuando la app llama al {num}, el teléfono muestra el número ya marcado y <b>hay que pulsar el botón verde</b> de llamar. Es una norma de Android y de iPhone para evitar llamadas falsas al 112. Las llamadas a los contactos, en Android, salen solas.</p>

<h3>3. La pantalla de emergencia</h3>
<p>Mientras dura la emergencia verás qué se ha hecho (ubicación, mensaje, llamada) y botones grandes para:</p>
<ul>
  <li><b>Llamar al {num}</b> o a cada uno de los contactos.</li>
  <li><b>Volver a enviar la ubicación</b> (por ejemplo, si te has movido).</li>
  <li>Enseñar la <b>Ficha médica</b> a los sanitarios.</li>
  <li><b>Hacer sonar una sirena</b> para que te oigan si estás cerca de alguien.</li>
  <li><b>Estoy bien: avisar y terminar</b>: envía un mensaje a los contactos diciendo que ya estás bien.</li>
</ul>

<h3>4. Opciones útiles</h3>
<ul>
  <li><b>Segundos que hay que mantenerlo pulsado</b>: 3 segundos va bien para no activarlo sin querer.</li>
  <li><b>Cuenta atrás</b>: tiempo para poder cancelar. Con «Ninguna», avisa enseguida.</li>
  <li><b>Modo prueba siempre activado</b>: para aprender sin miedo; recuerda quitarlo después.</li>
  <li><b>Botones de llamada rápida</b>: en la pantalla principal, para llamar a los contactos con un toque.</li>
  <li><b>Idioma</b>: catalán, castellano, francés o inglés.</li>
  <li><b>Buscar actualizaciones</b>: comprueba si hay una versión nueva.</li>
</ul>

<h3>5. Consejos</h3>
<ul>
  <li>Pon la app en la <b>pantalla de inicio</b>, bien a la vista.</li>
  <li>Lleva el móvil <b>cargado</b> y encima. Sin batería ni cobertura, no puede avisar.</li>
  <li>Activa también el <b>SOS del sistema</b>, que puede llamar al 112 sin tocar nada más:
    en Android, <i>Ajustes → Seguridad y emergencia → SOS de emergencia</i> (pulsar 5 veces el botón de encendido);
    en iPhone, <i>Ajustes → Emergencia SOS</i> (mantener pulsado el botón lateral y uno de volumen).</li>
  <li>Di a tus contactos que <b>pueden recibir un SMS de Xoriguer SOS</b> y qué deben hacer.</li>
  <li>Haz una prueba de vez en cuando con el <b>modo prueba</b>.</li>
</ul>

<h3>6. iPhone</h3>
<p>En iPhone, Xoriguer SOS se abre desde Safari y se añade a la pantalla de inicio (<i>Compartir → Añadir a pantalla de inicio</i>). Apple no deja que ninguna app llame ni envíe mensajes sola: el teléfono siempre pedirá confirmar la llamada y pulsar «Enviar» en el mensaje.</p>

<h3>7. Privacidad</h3>
<p>Gratuita, sin anuncios y sin cuentas. Tus datos se quedan en el teléfono. Solo se envían los SMS a los contactos que tú pones (con el coste normal de un SMS según tu tarifa).</p>
<p class="suau petit">Xoriguer SOS es una ayuda y no sustituye a los servicios de emergencia. Si puedes, llama directamente al 112. Las llamadas falsas al 112 pueden ser sancionadas: usa el modo prueba.</p>
`,

  fr: `
<p>Xoriguer SOS est un <b>bouton d'urgence</b> : si vous tombez, vous sentez mal ou avez un accident, maintenez-le appuyé et l'application prévient pour vous.</p>

<h3>1. Préparez-la (seulement le premier jour)</h3>
<ol>
  <li>Touchez <b>Options</b> (en haut à droite).</li>
  <li>Dans <b>Contacts d'urgence</b>, touchez <b>Ajouter un contact</b> et indiquez le nom et le téléphone d'une personne de confiance : un fils, une fille, un voisin… Vous pouvez en mettre autant que vous voulez. Le premier de la liste est appelé en premier.</li>
  <li>Touchez <b>Accorder les autorisations</b> et acceptez tout ce que le téléphone demande (appeler, SMS et position). Sans autorisations, l'application ne peut pas prévenir toute seule.</li>
  <li>Remplissez <b>Mes données</b> : nom, groupe sanguin, allergies, médicaments… Les secours pourront le voir dans la « Fiche médicale ».</li>
  <li>Touchez <b>Faire un essai maintenant</b> pour voir comment elle fonctionne sans appeler personne.</li>
</ol>

<h3>2. Quand vous avez besoin d'aide</h3>
<ol>
  <li><b>Maintenez appuyé le bouton rouge SOS</b>. Un cercle se remplit autour et compte les secondes.</li>
  <li>Un grand <b>compte à rebours</b> apparaît. Si vous avez appuyé par erreur, touchez <b>Annuler</b> et rien ne se passe.</li>
  <li>À la fin du compte à rebours, l'application :
    <ul>
      <li>envoie un <b>SMS avec votre position</b> (un lien vers la carte) à tous les contacts qui en reçoivent ;</li>
      <li><b>appelle le {num}</b> (ou le premier contact, si vous l'avez choisi dans les Options).</li>
    </ul>
  </li>
</ol>
<p class="nota"><b>Important :</b> quand l'application appelle le {num}, le téléphone affiche le numéro déjà composé et <b>il faut appuyer sur le bouton vert</b> d'appel. C'est une règle d'Android et d'iPhone pour éviter les faux appels au 112. Les appels aux contacts, sur Android, partent tout seuls.</p>

<h3>3. L'écran d'urgence</h3>
<p>Pendant l'urgence, vous voyez ce qui a été fait (position, message, appel) et de grands boutons pour :</p>
<ul>
  <li><b>Appeler le {num}</b> ou chacun des contacts.</li>
  <li><b>Renvoyer la position</b> (par exemple, si vous vous êtes déplacé).</li>
  <li>Montrer la <b>Fiche médicale</b> aux secours.</li>
  <li><b>Faire sonner une sirène</b> pour qu'on vous entende si quelqu'un est près.</li>
  <li><b>Je vais bien : prévenir et terminer</b> : envoie un message aux contacts pour dire que tout va bien.</li>
</ul>

<h3>4. Options utiles</h3>
<ul>
  <li><b>Secondes d'appui</b> : 3 secondes évitent de l'activer par erreur.</li>
  <li><b>Compte à rebours</b> : temps pour pouvoir annuler. Avec « Aucun », l'alerte part tout de suite.</li>
  <li><b>Mode essai toujours activé</b> : pour apprendre sans crainte ; pensez à le désactiver ensuite.</li>
  <li><b>Boutons d'appel rapide</b> : sur l'écran principal, pour appeler les contacts d'un toucher.</li>
  <li><b>Langue</b> : catalan, espagnol, français ou anglais.</li>
  <li><b>Rechercher des mises à jour</b> : vérifie s'il y a une nouvelle version.</li>
</ul>

<h3>5. Conseils</h3>
<ul>
  <li>Placez l'application sur l'<b>écran d'accueil</b>, bien en vue.</li>
  <li>Gardez le téléphone <b>chargé</b> et sur vous. Sans batterie ni réseau, il ne peut pas prévenir.</li>
  <li>Activez aussi le <b>SOS du système</b>, qui peut appeler le 112 sans rien toucher d'autre :
    sur Android, <i>Paramètres → Sécurité et urgences → SOS d'urgence</i> (appuyer 5 fois sur le bouton marche) ;
    sur iPhone, <i>Réglages → Appel d'urgence</i> (maintenir le bouton latéral et un bouton de volume).</li>
  <li>Dites à vos contacts qu'<b>ils peuvent recevoir un SMS de Xoriguer SOS</b> et ce qu'ils doivent faire.</li>
  <li>Faites un essai de temps en temps avec le <b>mode essai</b>.</li>
</ul>

<h3>6. iPhone</h3>
<p>Sur iPhone, Xoriguer SOS s'ouvre dans Safari et s'ajoute à l'écran d'accueil (<i>Partager → Sur l'écran d'accueil</i>). Apple ne permet à aucune application d'appeler ou d'envoyer des messages toute seule : le téléphone demandera toujours de confirmer l'appel et d'appuyer sur « Envoyer ».</p>

<h3>7. Confidentialité</h3>
<p>Gratuite, sans publicité et sans compte. Vos données restent sur le téléphone. Seuls les SMS sont envoyés aux contacts que vous indiquez (au coût normal d'un SMS selon votre forfait).</p>
<p class="suau petit">Xoriguer SOS est une aide et ne remplace pas les services d'urgence. Si vous le pouvez, appelez directement le 112. Les faux appels au 112 peuvent être sanctionnés : utilisez le mode essai.</p>
`,

  en: `
<p>Xoriguer SOS is an <b>emergency button</b>: if you fall, feel unwell or have an accident, hold it down and the app raises the alarm for you.</p>

<h3>1. Set it up (only the first day)</h3>
<ol>
  <li>Tap <b>Options</b> (top right).</li>
  <li>Under <b>Emergency contacts</b>, tap <b>Add a contact</b> and enter the name and phone number of someone you trust: a son, a daughter, a neighbour… You can add as many as you like. The first one on the list is called first.</li>
  <li>Tap <b>Grant permissions</b> and accept everything the phone asks (calls, SMS and location). Without permissions the app cannot raise the alarm on its own.</li>
  <li>Fill in <b>My details</b>: name, blood type, allergies, medication… Paramedics can see it on the “Medical card”.</li>
  <li>Tap <b>Try it now</b> to see how it works without calling anyone.</li>
</ol>

<h3>2. When you need help</h3>
<ol>
  <li><b>Hold down the red SOS button</b>. A circle fills around it and counts the seconds.</li>
  <li>A big <b>countdown</b> appears. If you pressed it by mistake, tap <b>Cancel</b> and nothing happens.</li>
  <li>When the countdown ends, the app:
    <ul>
      <li>sends an <b>SMS with your location</b> (a map link) to every contact who receives messages;</li>
      <li><b>calls {num}</b> (or your first contact, if you chose that in Options).</li>
    </ul>
  </li>
</ol>
<p class="nota"><b>Important:</b> when the app calls {num}, the phone shows the number already dialled and <b>you must press the green call button</b>. This is an Android and iPhone rule to prevent false calls to 112. Calls to your contacts go through on their own on Android.</p>

<h3>3. The emergency screen</h3>
<p>While the emergency lasts you will see what has been done (location, message, call) and big buttons to:</p>
<ul>
  <li><b>Call {num}</b> or each of your contacts.</li>
  <li><b>Send the location again</b> (for example, if you have moved).</li>
  <li>Show the <b>Medical card</b> to paramedics.</li>
  <li><b>Sound a siren</b> so people nearby can hear you.</li>
  <li><b>I'm OK: notify and finish</b>: sends your contacts a message saying you are fine.</li>
</ul>

<h3>4. Useful options</h3>
<ul>
  <li><b>Seconds to hold it down</b>: 3 seconds helps avoid triggering it by mistake.</li>
  <li><b>Countdown</b>: time to cancel. With “None”, it raises the alarm straight away.</li>
  <li><b>Test mode always on</b>: to learn without worry; remember to turn it off afterwards.</li>
  <li><b>Quick call buttons</b>: on the main screen, to call your contacts with one tap.</li>
  <li><b>Language</b>: Catalan, Spanish, French or English.</li>
  <li><b>Check for updates</b>: checks whether a new version is available.</li>
</ul>

<h3>5. Tips</h3>
<ul>
  <li>Put the app on your <b>home screen</b>, where you can see it.</li>
  <li>Keep your phone <b>charged</b> and with you. Without battery or signal, it cannot raise the alarm.</li>
  <li>Also turn on the <b>system SOS</b>, which can call 112 without touching anything else:
    on Android, <i>Settings → Safety &amp; emergency → Emergency SOS</i> (press the power button 5 times);
    on iPhone, <i>Settings → Emergency SOS</i> (hold the side button and a volume button).</li>
  <li>Tell your contacts that <b>they may receive an SMS from Xoriguer SOS</b> and what to do.</li>
  <li>Try it every now and then with <b>test mode</b>.</li>
</ul>

<h3>6. iPhone</h3>
<p>On iPhone, Xoriguer SOS opens in Safari and is added to the home screen (<i>Share → Add to Home Screen</i>). Apple does not let any app call or send messages on its own: the phone will always ask you to confirm the call and tap “Send” on the message.</p>

<h3>7. Privacy</h3>
<p>Free, no ads and no accounts. Your data stays on your phone. Only the SMS messages are sent, to the contacts you choose (at the normal cost of an SMS on your plan).</p>
<p class="suau petit">Xoriguer SOS is an aid and does not replace the emergency services. If you can, call 112 directly. False calls to 112 can be fined: use test mode.</p>
`,
};

export function guiaHTML(llengua, { num = '112' } = {}) {
  return (G[llengua] || G.ca).replace(/\{num\}/g, num);
}
