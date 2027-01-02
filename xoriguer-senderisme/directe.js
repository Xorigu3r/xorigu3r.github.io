/* Xoriguer Senderisme — pàgina del seguiment en directe (directe.html#<id>): mapa amb la darrera posició i el recorregut,
 * s'actualitza cada 30 s. No cal l'app ni cap compte. */
'use strict';
(function () {
  const L4 = { ca: 0, es: 1, fr: 2, en: 3 };
  const lang = (navigator.language || 'ca').slice(0, 2);
  const k = L4[lang] != null ? L4[lang] : (lang === 'gl' || lang === 'eu' ? 1 : 3);
  const T = {
    titol: ['On és {n}', 'Dónde está {n}', 'Où est {n}', 'Where {n} is'],
    algu: ['la persona que camina', 'la persona que camina', 'la personne qui marche', 'the hiker'],
    ara: ['Posició de fa {m} min', 'Posición de hace {m} min', 'Position il y a {m} min', 'Position {m} min ago'],
    araMateix: ['Posició d’ara mateix', 'Posición de ahora mismo', 'Position actuelle', 'Current position'],
    encara: ['Encara no ha enviat cap posició. Espera un moment…', 'Aún no ha enviado ninguna posición. Espera un momento…', 'Aucune position pour l’instant. Patientez…', 'No position yet. Please wait…'],
    acabat: ['Ha acabat la ruta. Aquesta és la darrera posició.', 'Ha terminado la ruta. Esta es la última posición.', 'L’itinéraire est terminé. Voici la dernière position.', 'The route has finished. This is the last position.'],
    tancat: ['Ja ha acabat el viatge i ja no comparteix la posició.', 'Ya ha terminado el viaje y ya no comparte la posición.', 'Le trajet est terminé et la position n’est plus partagée.', 'The trip has ended and the position is no longer shared.'],
    noHiEs: ['Aquest enllaç ja no funciona (dura 24 hores).', 'Este enlace ya no funciona (dura 24 horas).', 'Ce lien ne fonctionne plus (il dure 24 heures).', 'This link no longer works (it lasts 24 hours).'],
    xarxa: ['No es pot connectar. Ho torno a provar…', 'No se puede conectar. Lo vuelvo a intentar…', 'Connexion impossible. Nouvel essai…', 'Cannot connect. Retrying…'],
    peu: ['S’actualitza sola cada 30 segons. Altitud: {a} m · precisió ±{p} m', 'Se actualiza sola cada 30 segundos. Altitud: {a} m · precisión ±{p} m', 'Mise à jour toutes les 30 secondes. Altitude : {a} m · précision ±{p} m', 'Updates every 30 seconds. Altitude: {a} m · accuracy ±{p} m'],
    vell: ['Fa més de 15 minuts que no arriba cap posició: potser no té cobertura.', 'Hace más de 15 minutos que no llega ninguna posición: quizá no tiene cobertura.', 'Aucune position depuis plus de 15 minutes : peut-être pas de réseau.', 'No position for over 15 minutes: there may be no signal.'],
    maps: ['Obre-ho a Google Maps', 'Ábrelo en Google Maps', 'Ouvrir dans Google Maps', 'Open in Google Maps'],
  };
  const t = (c, v = {}) => T[c][k].replace(/\{(\w+)\}/g, (_, x) => (v[x] != null ? v[x] : ''));
  document.documentElement.lang = ['ca', 'es', 'fr', 'en'][k];
  const id = (location.hash || '').slice(1).replace(/[^0-9a-z]/g, '');
  // proves en local, com l'app: localStorage xs.apiProves = '/__api/sender'
  const API = (location.hostname === 'localhost' && localStorage.getItem('xs.apiProves')) || 'https://api.xoriguer.dev/api/sender';
  const $ = (s) => document.getElementById(s);
  const mapa = L.map('mapa', { zoomControl: true }).setView([42, 1.8], 8);
  mapa.attributionControl.setPrefix('');
  L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', { maxZoom: 17, subdomains: 'abc', attribution: '© OpenTopoMap, © OpenStreetMap' }).addTo(mapa);
  const linia = L.polyline([], { color: '#FFA82E', weight: 5 }).addTo(mapa);
  let jo = null, primer = true;
  $('gmaps').textContent = t('maps');

  async function carrega() {
    if (!/^[0-9a-z]{16}$/.test(id)) { $('titol').textContent = t('noHiEs'); return; }
    let j;
    try {
      const r = await fetch(API + '/directe/' + id, { cache: 'no-store' });
      if (r.status === 404) { $('titol').textContent = t('noHiEs'); $('estat').textContent = ''; return; }
      j = await r.json();
    } catch (e) { $('estat').textContent = t('xarxa'); setTimeout(carrega, 30000); return; }
    $('titol').textContent = t('titol', { n: j.nom || t('algu') });
    document.title = $('titol').textContent;
    if (j.acabat && j.lat == null) {   // en acabar s'ha esborrat el recorregut (Mapes)
      $('estat').textContent = t('tancat'); $('peu').textContent = ''; $('gmaps').hidden = true; linia.setLatLngs([]);
      if (jo) { jo.remove(); jo = null; }
      return;
    }
    if (j.lat == null || !j.t) { $('estat').textContent = t('encara'); setTimeout(carrega, 30000); return; }
    const min = Math.max(0, Math.round((Date.now() - j.t) / 60000));
    $('estat').textContent = j.acabat ? t('acabat') : (min < 1 ? t('araMateix') : t('ara', { m: min })) + (min > 15 && !j.acabat ? ' · ' + t('vell') : '');
    $('peu').textContent = t('peu', { a: j.alt != null ? j.alt : '–', p: j.acc != null ? j.acc : '–' });
    linia.setLatLngs((j.pts || []).map((p) => [p[0], p[1]]));
    if (!jo) jo = L.marker([j.lat, j.lon], { icon: L.divIcon({ className: '', html: '<div class="jo"></div>', iconSize: [24, 24], iconAnchor: [12, 12] }) }).addTo(mapa);
    else jo.setLatLng([j.lat, j.lon]);
    if (primer) { mapa.setView([j.lat, j.lon], 15); primer = false; }
    const g = $('gmaps'); g.hidden = false; g.href = 'https://www.google.com/maps/search/?api=1&query=' + j.lat.toFixed(6) + ',' + j.lon.toFixed(6);
    if (!j.acabat) setTimeout(carrega, 30000);
  }
  carrega();
}());
