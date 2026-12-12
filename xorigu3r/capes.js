// Llista de peces (capes) i arreglaments del 07/12/2026: textos en 4 idiomes (el codi és a app.js).
// El mateix fitxer és a l'editor del Karoo i al del Garmin.
(function () {
  const N = {
    ca: {
      capes_titol: 'Peces', capes_fons: 'Fons de pantalla', capes_cap: 'Encara no hi ha cap peça.',
      capes_amaga: "Amaga-la a l'editor (a l'aparell surt igual)", capes_bloca: 'Bloqueja-la: no s\'agafa en clicar la pantalla',
      capes_plega: 'Amaga la llista de peces', capes_obre: 'Mostra la llista de peces', capes_aqui: 'Peces aquí',
      capes_nota: "Clica una peça per triar-la, encara que en tingui d'altres a sobre. Arrossega-la amunt o avall per posar-la al davant o al darrere. Clicar dues vegades al mateix lloc de la pantalla tria la de sota; amb el botó dret surten totes les que hi ha.",
      nit_avis: 'En mode Nit, aquest color canvia les %n peces que de dia tenen aquest mateix color.',
      linies_nota: "La línia de la dreta i la de sota també són de la casella del costat: es canvien juntes.",
    },
    es: {
      capes_titol: 'Piezas', capes_fons: 'Fondo de pantalla', capes_cap: 'Aún no hay ninguna pieza.',
      capes_amaga: 'Ocultarla en el editor (en el aparato sale igual)', capes_bloca: 'Bloquearla: no se coge al hacer clic en la pantalla',
      capes_plega: 'Ocultar la lista de piezas', capes_obre: 'Mostrar la lista de piezas', capes_aqui: 'Piezas aquí',
      capes_nota: 'Haz clic en una pieza para elegirla, aunque tenga otras encima. Arrástrala arriba o abajo para ponerla delante o detrás. Hacer clic dos veces en el mismo sitio de la pantalla elige la de debajo; con el botón derecho salen todas las que hay.',
      nit_avis: 'En modo Noche, este color cambia las %n piezas que de día tienen este mismo color.',
      linies_nota: 'La línea de la derecha y la de abajo también son de la casilla de al lado: se cambian juntas.',
    },
    fr: {
      capes_titol: 'Pièces', capes_fons: "Fond d'écran", capes_cap: "Il n'y a encore aucune pièce.",
      capes_amaga: "La masquer dans l'éditeur (sur l'appareil elle s'affiche)", capes_bloca: "La verrouiller : on ne la prend pas en cliquant sur l'écran",
      capes_plega: 'Masquer la liste des pièces', capes_obre: 'Afficher la liste des pièces', capes_aqui: 'Pièces ici',
      capes_nota: "Cliquez sur une pièce pour la choisir, même si d'autres sont au-dessus. Faites-la glisser vers le haut ou le bas pour la mettre devant ou derrière. Cliquer deux fois au même endroit de l'écran choisit celle du dessous ; le clic droit les montre toutes.",
      nit_avis: 'En mode Nuit, cette couleur change les %n pièces qui ont cette même couleur le jour.',
      linies_nota: 'La ligne de droite et celle du bas appartiennent aussi à la case voisine : elles changent ensemble.',
    },
    en: {
      capes_titol: 'Pieces', capes_fons: 'Screen background', capes_cap: 'There are no pieces yet.',
      capes_amaga: 'Hide it in the editor (it still shows on the device)', capes_bloca: 'Lock it: clicking the screen does not pick it',
      capes_plega: 'Hide the list of pieces', capes_obre: 'Show the list of pieces', capes_aqui: 'Pieces here',
      capes_nota: 'Click a piece to pick it, even if others are on top of it. Drag it up or down to bring it forward or send it back. Clicking twice on the same spot of the screen picks the one below; right-click shows them all.',
      nit_avis: 'In Night mode, this colour changes the %n pieces that have this same colour by day.',
      linies_nota: 'The right and bottom lines also belong to the next cell: they change together.',
    },
  };
  for (const lg in N) { const T = window.TEXTOS[lg]; if (T) Object.assign(T, N[lg]); }
})();
