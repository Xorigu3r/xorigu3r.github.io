// Xoriguer Futbol: avisos de privacitat (2.16.0), en 4 idiomes.
//  - XPRIV.app(lang): què fa l'app amb les dades (Xoriguer no en rep cap).
//  - XPRIV.club(lang, d): el que el club ha d'explicar a les famílies (el club és el responsable).
//    d = {nom, nif, adreca, telefon, correu, delegat: {nom, telefon, correu}}; els camps buits no surten.
//  - XPRIV.text(doc): el mateix en text pla, per copiar-lo.
// Cada document: {titol, intro?, seccions: [{h, p: [...], ul?: [...]}], peu}
(function () {
  'use strict';
  const ACTUALITZAT = '11/12/2026';
  const MAIL = ['etrempat', 'gmail.com'].join('@');
  const L = l => (['ca', 'es', 'fr', 'en'].includes(l) ? l : 'ca');

  const APP = {
    ca: {
      titol: 'Privacitat',
      intro: 'Xoriguer Futbol no té anuncis ni rastrejadors, no fa servir galetes i no cal fer-se cap compte a Xoriguer. Xoriguer no rep ni guarda les dades dels jugadors, de les famílies ni del club.',
      seccions: [
        { h: 'Sense club: tot queda en aquest aparell', p: ['Les dades es guarden només al navegador o a l\'app d\'aquest aparell, i ningú més les veu. Si esborres les dades del navegador o desinstal·les l\'app, es perden: fes còpies de tant en tant (Ajustos → Desa una còpia; van xifrades amb una contrasenya).'] },
        { h: 'Amb el club: xifrades, al servidor del club', p: [
          'Les dades es xifren a l\'aparell abans de sortir i es guarden al servidor del mateix club, al seu compte de Cloudflare. Ni Cloudflare ni Xoriguer les poden llegir.',
          'Cada persona només obre el que li toca: la junta, tot; els entrenadors, els seus equips; cada família, el seu fill o filla. Les dades bancàries i les dades privades dels jugadors només les obre la junta.',
          'Si es perd la contrasenya, no es pot recuperar: ningú, tampoc Xoriguer, té manera d\'obrir les dades sense ella.'] },
        { h: 'Qui en és el responsable', p: ['El club és el responsable de les dades dels seus jugadors i famílies. Per consultar-les, corregir-les o esborrar-les, adreceu-vos al club.'] },
        { h: 'Amb qui es connecta l\'app', ul: [
          'xoriguer.dev (i el mirall xorigu3r.github.io): per carregar l\'app i mirar si hi ha una versió nova. No s\'hi envia cap dada.',
          'El servidor del club, si en teniu. Si no respon (per exemple, els caps de setmana que LaLiga fa bloquejar Cloudflare), i el club té un pont al seu compte de Google (Google Apps Script) o a la seva web, l\'app hi arriba pel pont, que hi passa les dades xifrades tal qual: no les pot llegir ni en guarda res.',
          'fcf.cat: només quan ho demaneu (importar el club, la classificació...); l\'escut del club es carrega de fcf.cat si ve de la Federació.',
          'Avisos al mòbil: si els activeu, passen xifrats pel servei d\'avisos del navegador (Google, Mozilla o Apple), que no en pot llegir el contingut.',
          'Google Maps i WhatsApp: només si toqueu «Com arribar-hi» o compartiu un missatge.'],
          p: ['Com en qualsevol web, qui serveix les pàgines (GitHub), el servidor del club (Cloudflare) i el pont del club, si s\'hi passa, veuen l\'adreça IP de la connexió.'] },
        { h: 'Contacte', p: ['Xoriguer (Xavier Musté) · ' + MAIL] }],
      peu: 'Actualitzat el ' + ACTUALITZAT + '.',
    },
    es: {
      titol: 'Privacidad',
      intro: 'Xoriguer Futbol no tiene anuncios ni rastreadores, no usa cookies y no hace falta crearse ninguna cuenta en Xoriguer. Xoriguer no recibe ni guarda los datos de los jugadores, de las familias ni del club.',
      seccions: [
        { h: 'Sin club: todo queda en este dispositivo', p: ['Los datos se guardan solo en el navegador o en la app de este dispositivo, y nadie más los ve. Si borras los datos del navegador o desinstalas la app, se pierden: haz copias de vez en cuando (Ajustes → Guardar una copia; van cifradas con una contraseña).'] },
        { h: 'Con el club: cifrados, en el servidor del club', p: [
          'Los datos se cifran en el dispositivo antes de salir y se guardan en el servidor del propio club, en su cuenta de Cloudflare. Ni Cloudflare ni Xoriguer pueden leerlos.',
          'Cada persona solo abre lo que le corresponde: la junta, todo; los entrenadores, sus equipos; cada familia, su hijo o hija. Los datos bancarios y los datos privados de los jugadores solo los abre la junta.',
          'Si se pierde la contraseña, no se puede recuperar: nadie, tampoco Xoriguer, puede abrir los datos sin ella.'] },
        { h: 'Quién es el responsable', p: ['El club es el responsable de los datos de sus jugadores y familias. Para consultarlos, corregirlos o borrarlos, dirigíos al club.'] },
        { h: 'Con quién se conecta la app', ul: [
          'xoriguer.dev (y el espejo xorigu3r.github.io): para cargar la app y ver si hay una versión nueva. No se envía ningún dato.',
          'El servidor del club, si tenéis. Si no responde (por ejemplo, los fines de semana que LaLiga hace bloquear Cloudflare), y el club tiene un puente en su cuenta de Google (Google Apps Script) o en su web, la app llega a él por el puente, que pasa los datos cifrados tal cual: no puede leerlos ni guarda nada.',
          'fcf.cat: solo cuando lo pedís (importar el club, la clasificación...); el escudo del club se carga de fcf.cat si viene de la Federación.',
          'Avisos en el móvil: si los activáis, pasan cifrados por el servicio de avisos del navegador (Google, Mozilla o Apple), que no puede leer su contenido.',
          'Google Maps y WhatsApp: solo si tocáis «Cómo llegar» o compartís un mensaje.'],
          p: ['Como en cualquier web, quien sirve las páginas (GitHub), el servidor del club (Cloudflare) y el puente del club, si se pasa por él, ven la dirección IP de la conexión.'] },
        { h: 'Contacto', p: ['Xoriguer (Xavier Musté) · ' + MAIL] }],
      peu: 'Actualizado el ' + ACTUALITZAT + '.',
    },
    fr: {
      titol: 'Confidentialité',
      intro: 'Xoriguer Futbol n\'a ni publicité ni traceurs, n\'utilise pas de cookies et ne demande aucun compte Xoriguer. Xoriguer ne reçoit ni ne garde les données des joueurs, des familles ou du club.',
      seccions: [
        { h: 'Sans club : tout reste sur cet appareil', p: ['Les données sont gardées uniquement dans le navigateur ou l\'app de cet appareil, et personne d\'autre ne les voit. Si vous effacez les données du navigateur ou désinstallez l\'app, elles sont perdues : faites des copies de temps en temps (Réglages → Enregistrer une sauvegarde ; elles sont chiffrées avec un mot de passe).'] },
        { h: 'Avec le club : chiffrées, sur le serveur du club', p: [
          'Les données sont chiffrées sur l\'appareil avant de partir et gardées sur le serveur du club lui-même, dans son compte Cloudflare. Ni Cloudflare ni Xoriguer ne peuvent les lire.',
          'Chacun n\'ouvre que ce qui le concerne : le bureau, tout ; les entraîneurs, leurs équipes ; chaque famille, son enfant. Les données bancaires et les données privées des joueurs ne sont ouvertes que par le bureau.',
          'Un mot de passe perdu ne peut pas être récupéré : personne, pas même Xoriguer, ne peut ouvrir les données sans lui.'] },
        { h: 'Qui est responsable', p: ['Le club est responsable des données de ses joueurs et de leurs familles. Pour les consulter, les corriger ou les effacer, adressez-vous au club.'] },
        { h: 'Avec qui l\'app se connecte', ul: [
          'xoriguer.dev (et le miroir xorigu3r.github.io) : pour charger l\'app et voir s\'il y a une nouvelle version. Aucune donnée n\'y est envoyée.',
          'Le serveur du club, si vous en avez un. S\'il ne répond pas (par exemple, les week-ends où LaLiga fait bloquer Cloudflare), et que le club a un relais dans son compte Google (Google Apps Script) ou sur son site web, l\'app l\'atteint par ce relais, qui transmet les données chiffrées telles quelles : il ne peut pas les lire et n\'en garde rien.',
          'fcf.cat : seulement quand vous le demandez (importer le club, le classement...) ; l\'écusson du club est chargé depuis fcf.cat s\'il vient de la Fédération.',
          'Notifications sur le téléphone : si vous les activez, elles passent chiffrées par le service de notifications du navigateur (Google, Mozilla ou Apple), qui ne peut pas en lire le contenu.',
          'Google Maps et WhatsApp : seulement si vous touchez « Comment y aller » ou partagez un message.'],
          p: ['Comme pour tout site web, celui qui sert les pages (GitHub), le serveur du club (Cloudflare) et le relais du club, s\'il est utilisé, voient l\'adresse IP de la connexion.'] },
        { h: 'Contact', p: ['Xoriguer (Xavier Musté) · ' + MAIL] }],
      peu: 'Mis à jour le ' + ACTUALITZAT + '.',
    },
    en: {
      titol: 'Privacy',
      intro: 'Xoriguer Futbol has no ads or trackers, uses no cookies and needs no Xoriguer account. Xoriguer does not receive or keep any data about players, families or the club.',
      seccions: [
        { h: 'Without a club: everything stays on this device', p: ['Data is kept only in the browser or app on this device, and nobody else sees it. If you clear the browser data or uninstall the app, it is lost: make copies from time to time (Settings → Save a backup; they are encrypted with a password).'] },
        { h: 'With a club: encrypted, on the club\'s server', p: [
          'Data is encrypted on the device before it leaves and kept on the club\'s own server, in its Cloudflare account. Neither Cloudflare nor Xoriguer can read it.',
          'Each person only opens what concerns them: the board, everything; coaches, their teams; each family, their child. Bank details and players\' private data can only be opened by the board.',
          'A lost password cannot be recovered: nobody, Xoriguer included, can open the data without it.'] },
        { h: 'Who is responsible', p: ['The club is responsible for the data of its players and their families. To see, correct or delete it, contact the club.'] },
        { h: 'What the app connects to', ul: [
          'xoriguer.dev (and the mirror xorigu3r.github.io): to load the app and check for a new version. No data is sent.',
          'The club\'s server, if you have one. If it does not answer (for example, on weekends when LaLiga has Cloudflare blocked), and the club has a relay in its Google account (Google Apps Script) or on its website, the app reaches it through the relay, which passes the encrypted data on as it is: it cannot read it and keeps nothing.',
          'fcf.cat: only when you ask (importing the club, the league table...); the club badge is loaded from fcf.cat if it comes from the Federation.',
          'Phone notifications: if you turn them on, they travel encrypted through the browser\'s notification service (Google, Mozilla or Apple), which cannot read them.',
          'Google Maps and WhatsApp: only if you tap “How to get there” or share a message.'],
          p: ['As with any website, whoever serves the pages (GitHub), the club\'s server (Cloudflare) and the club\'s relay, when it is used, see the connection\'s IP address.'] },
        { h: 'Contact', p: ['Xoriguer (Xavier Musté) · ' + MAIL] }],
      peu: 'Updated on ' + ACTUALITZAT + '.',
    },
  };

  // el text del club: el club és el responsable; Xoriguer només fa el programa
  const CLUB = {
    ca: d => ({
      titol: 'Les vostres dades al club',
      seccions: [
        { h: 'Qui és el responsable', p: [responsable(d, 'NIF')] },
        { h: 'Per a què', p: ['Per organitzar l\'activitat esportiva del jugador o jugadora: inscripció, fitxa federativa, convocatòries, partits, entrenaments, quotes, comunicats i autoritzacions.'] },
        { h: 'Quines dades', p: ['Nom i data de naixement del jugador; dades de contacte de la família; els documents que demana la Federació; i, si les doneu, dades de salut (al·lèrgies, medicació), talles, foto, compte bancari per a les quotes i signatures d\'autoritzacions. Les dades de salut només serveixen per atendre bé el jugador.'] },
        { h: 'Per què les podem tractar', p: ['Per la inscripció al club (cal per fer l\'activitat) i pel vostre consentiment per a les dades de salut, les imatges i la domiciliació bancària. Podeu retirar un consentiment quan vulgueu.'] },
        { h: 'Qui les veu', p: ['La junta del club; els entrenadors, les del seu equip; i la Federació Catalana de Futbol, les necessàries per a la fitxa. Es guarden xifrades al servidor del club (a Cloudflare, que no les pot llegir) amb el programa Xoriguer Futbol, que tampoc no hi té accés. No es venen ni es fan servir per a publicitat.', ...(d.pont ? ['Si el servidor no respon (bloquejos de LaLiga a Cloudflare), les dades hi arriben pel pont del club, al seu compte de Google (Google Apps Script) o a la seva web: hi passen xifrades i no s\'hi guarden.'] : [])] },
        { h: 'Quant de temps', p: ['Mentre el jugador sigui al club i, després, només el temps que marqui la llei (per exemple, la comptabilitat).'] },
        { h: 'Els vostres drets', p: ['Podeu demanar veure-les, corregir-les, esborrar-les, limitar-ne l\'ús o endur-vos-les, i oposar-vos-hi, adreçant-vos al club' + (d.correu ? ' (' + d.correu + ')' : '') + '. Si no us atenen, podeu reclamar a l\'Agència Espanyola de Protecció de Dades (aepd.es).'] },
        ...(d.delegat && d.delegat.nom ? [{ h: 'Delegat o delegada de protecció', p: [contacte(d.delegat)] }] : [])],
    }),
    es: d => ({
      titol: 'Vuestros datos en el club',
      seccions: [
        { h: 'Quién es el responsable', p: [responsable(d, 'NIF')] },
        { h: 'Para qué', p: ['Para organizar la actividad deportiva del jugador o jugadora: inscripción, ficha federativa, convocatorias, partidos, entrenamientos, cuotas, comunicados y autorizaciones.'] },
        { h: 'Qué datos', p: ['Nombre y fecha de nacimiento del jugador; datos de contacto de la familia; los documentos que pide la Federación; y, si los dais, datos de salud (alergias, medicación), tallas, foto, cuenta bancaria para las cuotas y firmas de autorizaciones. Los datos de salud solo sirven para atender bien al jugador.'] },
        { h: 'Por qué podemos tratarlos', p: ['Por la inscripción en el club (es necesaria para hacer la actividad) y por vuestro consentimiento para los datos de salud, las imágenes y la domiciliación bancaria. Podéis retirar un consentimiento cuando queráis.'] },
        { h: 'Quién los ve', p: ['La junta del club; los entrenadores, los de su equipo; y la Federació Catalana de Futbol, los necesarios para la ficha. Se guardan cifrados en el servidor del club (en Cloudflare, que no puede leerlos) con el programa Xoriguer Futbol, que tampoco tiene acceso. No se venden ni se usan para publicidad.', ...(d.pont ? ['Si el servidor no responde (bloqueos de LaLiga a Cloudflare), los datos llegan por el puente del club, en su cuenta de Google (Google Apps Script) o en su web: pasan cifrados y no se guardan.'] : [])] },
        { h: 'Cuánto tiempo', p: ['Mientras el jugador esté en el club y, después, solo el tiempo que marque la ley (por ejemplo, la contabilidad).'] },
        { h: 'Vuestros derechos', p: ['Podéis pedir verlos, corregirlos, borrarlos, limitar su uso o llevároslos, y oponeros, dirigiéndoos al club' + (d.correu ? ' (' + d.correu + ')' : '') + '. Si no os atienden, podéis reclamar a la Agencia Española de Protección de Datos (aepd.es).'] },
        ...(d.delegat && d.delegat.nom ? [{ h: 'Delegado o delegada de protección', p: [contacte(d.delegat)] }] : [])],
    }),
    fr: d => ({
      titol: 'Vos données au club',
      seccions: [
        { h: 'Qui est responsable', p: [responsable(d, 'NIF')] },
        { h: 'Dans quel but', p: ['Pour organiser l\'activité sportive du joueur ou de la joueuse : inscription, licence, convocations, matchs, entraînements, cotisations, communiqués et autorisations.'] },
        { h: 'Quelles données', p: ['Nom et date de naissance du joueur ; coordonnées de la famille ; les documents demandés par la Fédération ; et, si vous les donnez, données de santé (allergies, traitements), tailles, photo, compte bancaire pour les cotisations et signatures d\'autorisations. Les données de santé servent uniquement à bien prendre soin du joueur.'] },
        { h: 'Sur quelle base', p: ['L\'inscription au club (nécessaire pour l\'activité) et votre consentement pour les données de santé, les images et le prélèvement bancaire. Vous pouvez retirer un consentement à tout moment.'] },
        { h: 'Qui les voit', p: ['Le bureau du club ; les entraîneurs, celles de leur équipe ; et la Fédération Catalane de Football, celles nécessaires à la licence. Elles sont gardées chiffrées sur le serveur du club (chez Cloudflare, qui ne peut pas les lire) avec le programme Xoriguer Futbol, qui n\'y a pas accès non plus. Elles ne sont ni vendues ni utilisées pour de la publicité.', ...(d.pont ? ['Si le serveur ne répond pas (blocages de LaLiga sur Cloudflare), les données passent par le relais du club, dans son compte Google (Google Apps Script) ou sur son site web : elles y transitent chiffrées et n\'y sont pas gardées.'] : [])] },
        { h: 'Combien de temps', p: ['Tant que le joueur est au club, puis seulement le temps exigé par la loi (par exemple la comptabilité).'] },
        { h: 'Vos droits', p: ['Vous pouvez demander à les voir, les corriger, les effacer, en limiter l\'usage ou les récupérer, et vous y opposer, en vous adressant au club' + (d.correu ? ' (' + d.correu + ')' : '') + '. Sans réponse, vous pouvez saisir l\'autorité de protection des données (en Espagne, l\'AEPD : aepd.es ; en France, la CNIL : cnil.fr).'] },
        ...(d.delegat && d.delegat.nom ? [{ h: 'Délégué ou déléguée à la protection', p: [contacte(d.delegat)] }] : [])],
    }),
    en: d => ({
      titol: 'Your data at the club',
      seccions: [
        { h: 'Who is responsible', p: [responsable(d, 'Tax ID')] },
        { h: 'What for', p: ['To organise the player\'s sporting activity: registration, federation licence, call-ups, matches, training, fees, notices and permissions.'] },
        { h: 'What data', p: ['The player\'s name and date of birth; the family\'s contact details; the documents the Federation asks for; and, if you give them, health data (allergies, medication), kit sizes, photo, bank account for fees and signed permissions. Health data is only used to look after the player properly.'] },
        { h: 'Legal basis', p: ['Membership of the club (needed for the activity) and your consent for health data, images and direct debit. You can withdraw a consent at any time.'] },
        { h: 'Who sees it', p: ['The club board; coaches, for their own team; and the Catalan Football Federation, what it needs for the licence. It is kept encrypted on the club\'s server (at Cloudflare, which cannot read it) using the Xoriguer Futbol app, which has no access either. It is never sold or used for advertising.', ...(d.pont ? ['If the server does not answer (LaLiga blocks on Cloudflare), data reaches it through the club\'s relay, in its Google account (Google Apps Script) or on its website: it passes encrypted and is not kept there.'] : [])] },
        { h: 'How long', p: ['While the player is at the club and, after that, only as long as the law requires (for example, for the accounts).'] },
        { h: 'Your rights', p: ['You can ask to see, correct, delete, restrict or take your data, or object to its use, by contacting the club' + (d.correu ? ' (' + d.correu + ')' : '') + '. If you get no answer, you can complain to the data protection authority (in Spain, the AEPD: aepd.es).'] },
        ...(d.delegat && d.delegat.nom ? [{ h: 'Child protection officer', p: [contacte(d.delegat)] }] : [])],
    }),
  };
  function responsable(d, nif) {
    return [d.nom || '—', d.nif ? nif + ' ' + d.nif : '', d.adreca || '', d.telefon || '', d.correu || ''].filter(Boolean).join(' · ');
  }
  const contacte = p => [p.nom, p.telefon, p.correu].filter(Boolean).join(' · ');

  function text(doc) {
    const r = [doc.titol, ''];
    if (doc.intro) r.push(doc.intro, '');
    for (const s of doc.seccions) {
      r.push(s.h.toUpperCase());
      for (const x of s.ul || []) r.push('- ' + x);
      for (const x of s.p || []) r.push(x);
      r.push('');
    }
    if (doc.peu) r.push(doc.peu);
    return r.join('\n').trim();
  }

  const XPRIV = { app: l => APP[L(l)], club: (l, d) => CLUB[L(l)](d || {}), text, MAIL, ACTUALITZAT };
  if (typeof module !== 'undefined' && module.exports) module.exports = XPRIV;
  else window.XPRIV = XPRIV;
})();
