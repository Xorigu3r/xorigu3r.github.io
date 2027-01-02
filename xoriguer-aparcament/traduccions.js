/* Traduccions de Xoriguer Aparcament: [català (clau), castellà, francès, anglès].
 * La clau ha de ser exactament el text català de l'HTML o d'app.js (els espais es compacten).
 * Per veure què falta: I18N.falten(document.body, 'en') a la consola. */
'use strict';
(function (g) {
  const F = [
    // ---------- Pàgina ----------
    ['On he aparcat el cotxe? Guarda la posició, troba el cotxe i controla el parquímetre.',
      '¿Dónde he aparcado el coche? Guarda la posición, encuentra el coche y controla el parquímetro.',
      'Où ai-je garé la voiture ? Enregistrez la position, retrouvez la voiture et surveillez le parcmètre.',
      'Where did I park? Save the spot, find your car and keep an eye on the parking meter.'],
    ['Falcó, cotxe i parquímetre', 'Halcón, coche y parquímetro', 'Faucon, voiture et parcmètre', 'Falcon, car and parking meter'],
    ['He aparcat aquí', 'He aparcado aquí', 'Je suis garé ici', 'I parked here'],
    ['Distància', 'Distancia', 'Distance', 'Distance'],
    ['Direcció', 'Dirección', 'Direction', 'Direction'],
    ['Aparcat', 'Aparcado', 'Garé à', 'Parked at'],
    ['🧭 Com hi arribo', '🧭 Cómo llego', '🧭 Itinéraire', '🧭 Directions'],
    ['Compartir', 'Compartir', 'Partager', 'Share'],
    ['📝 Nota i foto <span id="resum-nota" class="petit"></span>',
      '📝 Nota y foto <span id="resum-nota" class="petit"></span>',
      '📝 Note et photo <span id="resum-nota" class="petit"></span>',
      '📝 Note and photo <span id="resum-nota" class="petit"></span>'],
    ['Planta -2, plaça 47, columna blava…', 'Planta -2, plaza 47, columna azul…', 'Niveau -2, place 47, pilier bleu…', 'Level -2, space 47, blue pillar…'],
    ['📷 Foto', '📷 Foto', '📷 Photo', '📷 Photo'],
    ['Treure foto', 'Quitar foto', 'Retirer la photo', 'Remove photo'],
    ["Foto del lloc d'aparcament", 'Foto del lugar de aparcamiento', 'Photo de l’emplacement', 'Photo of the parking spot'],
    ['Parquímetre', 'Parquímetro', 'Parcmètre', 'Parking meter'],
    ['Sense tiquet', 'Sin tique', 'Pas de ticket', 'No ticket'],
    ['Hora de fi del tiquet', 'Hora de fin del tique', 'Heure de fin du ticket', 'Ticket end time'],
    ['Hora de fi', 'Hora de fin', 'Heure de fin', 'End time'],
    ['📅 Alarma al calendari', '📅 Alarma en el calendario', '📅 Alarme dans l’agenda', '📅 Calendar alarm'],
    ['Treure tiquet', 'Quitar tique', 'Retirer le ticket', 'Remove ticket'],
    ['✔ Ja tinc el cotxe', '✔ Ya tengo el coche', '✔ J’ai récupéré la voiture', '✔ Got my car back'],
    ['🕓 Historial', '🕓 Historial', '🕓 Historique', '🕓 History'],
    ['Idioma', 'Idioma', 'Langue', 'Language'],
    // ---------- GPS ----------
    ["No s'ha pogut desar (memòria plena?)", 'No se ha podido guardar (¿memoria llena?)', 'Impossible d’enregistrer (mémoire pleine ?)', 'Couldn’t save (storage full?)'],
    ['Aquest navegador no té GPS.', 'Este navegador no tiene GPS.', 'Ce navigateur n’a pas de GPS.', 'This browser has no GPS.'],
    ["No s'ha obtingut senyal GPS.", 'No se ha obtenido señal GPS.', 'Aucun signal GPS obtenu.', 'No GPS signal found.'],
    ["Cal donar permís d'ubicació a l'app.", 'Hay que dar permiso de ubicación a la app.', 'Vous devez autoriser l’accès à la position.', 'Please allow location access for the app.'],
    ['Ubicació no disponible.', 'Ubicación no disponible.', 'Position non disponible.', 'Location unavailable.'],
    ['El GPS ha trigat massa.', 'El GPS ha tardado demasiado.', 'Le GPS a mis trop de temps.', 'The GPS took too long.'],
    ['Buscant senyal GPS…', 'Buscando señal GPS…', 'Recherche du signal GPS…', 'Looking for GPS signal…'],
    ['Afinant posició… ±{n} m', 'Afinando posición… ±{n} m', 'Affinage de la position… ±{n} m', 'Refining position… ±{n} m'],
    ['🅿 Posició guardada!', '🅿 ¡Posición guardada!', '🅿 Position enregistrée !', '🅿 Spot saved!'],
    // ---------- Mapa ----------
    ['Arrossega per corregir', 'Arrastra para corregir', 'Faites glisser pour corriger', 'Drag to adjust'],
    ['Posició corregida', 'Posición corregida', 'Position corrigée', 'Position adjusted'],
    ['Precisió en guardar: ±{n} m', 'Precisión al guardar: ±{n} m', 'Précision à l’enregistrement : ±{n} m', 'Accuracy when saved: ±{n} m'],
    ['Posició ajustada a mà', 'Posición ajustada a mano', 'Position ajustée à la main', 'Position set by hand'],
    ['Hi ets!', '¡Ya estás!', 'Vous y êtes !', 'You’re there!'],
    // ---------- Compartir, nota i foto ----------
    ['El cotxe és aquí', 'El coche está aquí', 'La voiture est ici', 'The car is here'],
    ['On és el cotxe', 'Dónde está el coche', 'Où est la voiture', 'Where the car is'],
    ['Enllaç copiat', 'Enlace copiado', 'Lien copié', 'Link copied'],
    ["No s'ha pogut llegir la foto", 'No se ha podido leer la foto', 'Impossible de lire la photo', 'Couldn’t read the photo'],
    // ---------- Parquímetre ----------
    ['Tiquet fins a les {h}', 'Tique hasta las {h}', 'Ticket jusqu’à {h}', 'Ticket until {h}'],
    ["Tria la durada o l'hora de fi", 'Elige la duración o la hora de fin', 'Choisissez la durée ou l’heure de fin', 'Pick a duration or an end time'],
    ['EXPIRAT', 'CADUCADO', 'EXPIRÉ', 'EXPIRED'],
    ['Fa {n} min ({h})', 'Hace {n} min ({h})', 'Il y a {n} min ({h})', '{n} min ago ({h})'],
    ['Fins a les {h}', 'Hasta las {h}', 'Jusqu’à {h}', 'Until {h}'],
    ['Queden {n} minuts', 'Quedan {n} minutos', 'Plus que {n} minutes', '{n} minutes left'],
    ["El tiquet s'acaba a les {h}.", 'El tique se acaba a las {h}.', 'Le ticket expire à {h}.', 'The ticket runs out at {h}.'],
    ['Tiquet expirat!', '¡Tique caducado!', 'Ticket expiré !', 'Ticket expired!'],
    ["El temps del parquímetre s'ha acabat.", 'Se ha acabado el tiempo del parquímetro.', 'Le temps du parcmètre est écoulé.', 'Your parking meter time is up.'],
    ["🅿 S'acaba el parquímetre", '🅿 Se acaba el parquímetro', '🅿 Fin du parcmètre', '🅿 Parking meter running out'],
    // ---------- Opcions ----------
    ['Opcions', 'Opciones', 'Options', 'Options'],
    ['Fet', 'Listo', 'Terminé', 'Done'],
    // ---------- Recollir ----------
    ["Has recollit el cotxe? La posició passarà a l'historial.", '¿Has recogido el coche? La posición pasará al historial.', 'Avez-vous récupéré la voiture ? La position passera dans l’historique.', 'Have you picked up your car? The spot will move to the history.'],
  ];
  const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
  const TR = { es: {}, fr: {}, en: {} };
  for (const [ca, es, fr, en] of F) { const k = norm(ca); TR.es[k] = es; TR.fr[k] = fr; TR.en[k] = en; }
  g.TR = TR;
})(typeof window !== 'undefined' ? window : globalThis);
