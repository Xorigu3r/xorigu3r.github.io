/* Xoriguer Senderisme — arrencada: tradueix la pàgina, obre la pantalla inicial, enllaços (#r=…, #osm=…), ruta pendent,
 * actualitzacions de l'APK i, a la web, el treballador per obrir-la sense connexió. */
'use strict';
(function () {
  document.documentElement.lang = LL;
  I18N.tradueix(document.body);
  history.replaceState({ vista: 'v-descobreix' }, '');
  // enllaç compartit: #r=<id de la comunitat> o #osm=<id del sender>
  const h = new URLSearchParams(location.hash.slice(1));
  iniciaDescobreix();
  if (h.get('r')) obreFitxa({ font: 'com', id: h.get('r') });
  else if (h.get('osm') && /^\d+$/.test(h.get('osm'))) obreFitxa({ font: 'osm', id: +h.get('osm') });
  if (h.toString()) history.replaceState(history.state, '', location.pathname + location.search);
  miraPendent();
  if (window.XActualitza) window.XActualitza.inicia({ app: 'senderisme', versio: VERSIO });
  if (!ESP.natiu && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
