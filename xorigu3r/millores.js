// Millores d'aspecte i d'usabilitat (07/12/2026): guia per començar, cercador de dades, vista prèvia,
// propietats plegables, zoom, marc de l'aparell, icones a les pestanyes i miniatures grans.
// Aquí hi ha els textos (4 idiomes), la guia i el botó de miniatures; la resta és a app.js.
// El mateix fitxer és a l'editor del Karoo i al del Garmin.
(function () {
  const N = {
    ca: {
      simula: 'Prova en moviment', cerca_dades: 'Busca una dada…', cerca_cap: 'Cap dada amb aquest nom.',
      sec_pos: 'Posició i mida', sec_alt: 'Alterna amb una altra dada', sec_asp: 'Aspecte',
      zoom_mes: 'Apropa', zoom_menys: 'Allunya', zoom_ajusta: 'Ajusta a la finestra', zoom_t: 'Roda del ratolí: zoom. Espai o botó del mig + arrossegar: mou la vista.',
      marc_ap: 'Marc', marc_ap_t: "Mostra el marc de l'aparell al voltant de la pantalla",
      mini_gran: 'Miniatures grans', mini_petit: 'Miniatures petites', previsual: 'Vista prèvia · clica per posar-la',
      dreceres_mes: ' · Roda: zoom · Espai+arrossegar: mou la vista',
      guia_bt: 'Guia per començar', guia_seg: 'Següent', guia_ant: 'Anterior', guia_tanca: 'Tanca la guia', guia_fi: 'Som-hi!',
      guia_1: "Tria el teu aparell. La pantalla de l'editor es posa a la seva mida i forma.",
      guia_2: "Aquí hi ha tot el que pots posar a la pantalla. Comença per «Caselles»: tria un estil i una distribució. A «Plantilles» i «Fons» n'hi ha de fetes.",
      guia_3: "Arrossega una dada d'aquesta llista fins a una casella de la pantalla per canviar-la. A la pestanya «Dades» hi ha un cercador. Si passes el ratolí per sobre d'una plantilla o d'un fons, el veuràs a la pantalla abans de posar-lo.",
      guia_4: "La teva pantalla. Arrossega les peces per moure-les, i les línies entre caselles per fer-les més grans o més petites. Les fletxes del teclat mouen la peça triada (amb Maj, de 10 en 10). La roda del ratolí fa zoom.",
      guia_5: "Totes les peces de la pantalla. Clica'n una per triar-la, encara que en tingui d'altres a sobre.",
      guia_6: 'Aquí canvies la peça triada: colors, mida de la lletra, la dada… Clica el títol d\'una secció per plegar-la o desplegar-la.',
      guia_7: "Quan t'agradi, aquest botó t'explica com passar la pantalla al teu aparell. Pots tornar a veure aquesta guia amb el botó «?».",
    },
    es: {
      simula: 'Prueba en movimiento', cerca_dades: 'Busca un dato…', cerca_cap: 'Ningún dato con este nombre.',
      sec_pos: 'Posición y tamaño', sec_alt: 'Alterna con otro dato', sec_asp: 'Aspecto',
      zoom_mes: 'Acercar', zoom_menys: 'Alejar', zoom_ajusta: 'Ajustar a la ventana', zoom_t: 'Rueda del ratón: zoom. Espacio o botón central + arrastrar: mueve la vista.',
      marc_ap: 'Marco', marc_ap_t: 'Muestra el marco del aparato alrededor de la pantalla',
      mini_gran: 'Miniaturas grandes', mini_petit: 'Miniaturas pequeñas', previsual: 'Vista previa · haz clic para ponerla',
      dreceres_mes: ' · Rueda: zoom · Espacio+arrastrar: mueve la vista',
      guia_bt: 'Guía para empezar', guia_seg: 'Siguiente', guia_ant: 'Anterior', guia_tanca: 'Cerrar la guía', guia_fi: '¡Vamos!',
      guia_1: 'Elige tu aparato. La pantalla del editor se pone a su tamaño y forma.',
      guia_2: 'Aquí está todo lo que puedes poner en la pantalla. Empieza por «Casillas»: elige un estilo y una distribución. En «Plantillas» y «Fondos» hay de hechas.',
      guia_3: 'Arrastra un dato de esta lista hasta una casilla de la pantalla para cambiarla. En la pestaña «Datos» hay un buscador. Si pasas el ratón por encima de una plantilla o de un fondo, lo verás en la pantalla antes de ponerlo.',
      guia_4: 'Tu pantalla. Arrastra las piezas para moverlas, y las líneas entre casillas para hacerlas más grandes o más pequeñas. Las flechas del teclado mueven la pieza elegida (con Mayús, de 10 en 10). La rueda del ratón hace zoom.',
      guia_5: 'Todas las piezas de la pantalla. Haz clic en una para elegirla, aunque tenga otras encima.',
      guia_6: 'Aquí cambias la pieza elegida: colores, tamaño de la letra, el dato… Haz clic en el título de una sección para plegarla o desplegarla.',
      guia_7: 'Cuando te guste, este botón te explica cómo pasar la pantalla a tu aparato. Puedes volver a ver esta guía con el botón «?».',
    },
    fr: {
      simula: 'Essai en mouvement', cerca_dades: 'Chercher une donnée…', cerca_cap: 'Aucune donnée avec ce nom.',
      sec_pos: 'Position et taille', sec_alt: 'Alterner avec une autre donnée', sec_asp: 'Apparence',
      zoom_mes: 'Zoom avant', zoom_menys: 'Zoom arrière', zoom_ajusta: 'Ajuster à la fenêtre', zoom_t: 'Molette : zoom. Espace ou bouton du milieu + glisser : déplacer la vue.',
      marc_ap: 'Cadre', marc_ap_t: "Afficher le cadre de l'appareil autour de l'écran",
      mini_gran: 'Grandes miniatures', mini_petit: 'Petites miniatures', previsual: 'Aperçu · cliquez pour l’appliquer',
      dreceres_mes: ' · Molette : zoom · Espace+glisser : déplacer la vue',
      guia_bt: 'Guide pour commencer', guia_seg: 'Suivant', guia_ant: 'Précédent', guia_tanca: 'Fermer le guide', guia_fi: "C'est parti !",
      guia_1: "Choisissez votre appareil. L'écran de l'éditeur prend sa taille et sa forme.",
      guia_2: "Voici tout ce que vous pouvez mettre à l'écran. Commencez par « Cases » : choisissez un style et une disposition. Dans « Modèles » et « Fonds », il y en a des tout faits.",
      guia_3: "Faites glisser une donnée de cette liste sur une case de l'écran pour la changer. L'onglet « Données » a un champ de recherche. Si vous survolez un modèle ou un fond, vous le verrez à l'écran avant de l'appliquer.",
      guia_4: "Votre écran. Faites glisser les pièces pour les déplacer, et les lignes entre les cases pour les agrandir ou les réduire. Les flèches du clavier déplacent la pièce choisie (avec Maj, de 10 en 10). La molette fait un zoom.",
      guia_5: "Toutes les pièces de l'écran. Cliquez sur l'une d'elles pour la choisir, même si d'autres sont dessus.",
      guia_6: "Ici, vous modifiez la pièce choisie : couleurs, taille du texte, donnée… Cliquez sur le titre d'une section pour la replier ou la déplier.",
      guia_7: "Quand l'écran vous plaît, ce bouton explique comment le mettre sur votre appareil. Vous pouvez revoir ce guide avec le bouton « ? ».",
    },
    en: {
      simula: 'Test ride', cerca_dades: 'Search data…', cerca_cap: 'No data with this name.',
      sec_pos: 'Position and size', sec_alt: 'Alternate with other data', sec_asp: 'Appearance',
      zoom_mes: 'Zoom in', zoom_menys: 'Zoom out', zoom_ajusta: 'Fit to window', zoom_t: 'Mouse wheel: zoom. Space or middle button + drag: move the view.',
      marc_ap: 'Frame', marc_ap_t: 'Show the device frame around the screen',
      mini_gran: 'Large thumbnails', mini_petit: 'Small thumbnails', previsual: 'Preview · click to apply',
      dreceres_mes: ' · Wheel: zoom · Space+drag: move the view',
      guia_bt: 'Getting started guide', guia_seg: 'Next', guia_ant: 'Back', guia_tanca: 'Close the guide', guia_fi: "Let's go!",
      guia_1: "Pick your device. The editor's screen takes its size and shape.",
      guia_2: 'Here is everything you can put on the screen. Start with «Cells»: pick a style and a layout. «Templates» and «Backgrounds» have ready-made ones.',
      guia_3: 'Drag a data item from this list onto a cell on the screen to change it. The «Data» tab has a search box. Hover over a template or a background to see it on the screen before applying it.',
      guia_4: 'Your screen. Drag pieces to move them, and the lines between cells to make them bigger or smaller. The arrow keys move the selected piece (with Shift, 10 at a time). The mouse wheel zooms.',
      guia_5: 'All the pieces on the screen. Click one to select it, even if others are on top of it.',
      guia_6: 'Here you change the selected piece: colours, text size, the data… Click a section title to fold or unfold it.',
      guia_7: 'When you like it, this button explains how to put the screen on your device. You can see this guide again with the «?» button.',
    },
  };
  for (const lg in N) {
    const T = window.TEXTOS && window.TEXTOS[lg]; if (!T) continue;
    const d = T.dreceres; Object.assign(T, N[lg]);
    if (d && d.indexOf(N[lg].dreceres_mes) < 0) T.dreceres = d + N[lg].dreceres_mes;
  }

  const ls = { get: (k, d) => { try { const v = localStorage.getItem('xgv.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
               set: (k, v) => { try { localStorage.setItem('xgv.' + k, JSON.stringify(v)); } catch (e) { } } };
  const L = k => { const lg = (document.getElementById('idioma') || {}).value || 'ca'; const T = window.TEXTOS || {}; return (T[lg] && T[lg][k]) || (T.ca && T.ca[k]) || k; };
  const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  // ---------------------------------------------------------------- guia per començar
  const PASSOS = [['#dispositiu', 'guia_1'], ['.pestanyes', 'guia_2'], ['#llistaPeces', 'guia_3'], ['#marc', 'guia_4'], ['#capes', 'guia_5'], ['#props', 'guia_6'], ['#bEnvia', 'guia_7']];
  let G = null;
  function tancaGuia() {
    if (!G) return; G.fons.remove(); G.forat.remove(); G.bomb.remove(); G = null;
    window.removeEventListener('resize', situa); ls.set('guia_feta', 1);
  }
  function situa() {
    if (!G) return;
    const [sel, k] = PASSOS[G.i];
    const t = document.querySelector(sel); const r = t ? t.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0, right: innerWidth / 2, bottom: innerHeight / 2 };
    const m = 6, f = G.forat.style;
    f.left = (r.left - m) + 'px'; f.top = (r.top - m) + 'px'; f.width = (r.width + 2 * m) + 'px'; f.height = (r.height + 2 * m) + 'px';
    const b = G.bomb;
    b.querySelector('.guia-n').textContent = (G.i + 1) + ' / ' + PASSOS.length;
    b.querySelector('.guia-txt').textContent = L(k);
    const ant = b.querySelector('.guia-ant'), seg = b.querySelector('.guia-seg');
    ant.textContent = L('guia_ant'); ant.style.visibility = G.i ? 'visible' : 'hidden';
    seg.textContent = L(G.i === PASSOS.length - 1 ? 'guia_fi' : 'guia_seg');
    b.querySelector('.guia-x').title = L('guia_tanca');
    // la bombolla va on hi ha més lloc: sota, a sobre, a la dreta o a l'esquerra
    const bw = 320, bh = b.offsetHeight || 170, gap = 14;
    let x, y;
    if (innerHeight - r.bottom > bh + gap + 10) { x = r.left; y = r.bottom + gap; }
    else if (r.top > bh + gap + 10) { x = r.left; y = r.top - bh - gap; }
    else if (innerWidth - r.right > bw + gap + 10) { x = r.right + gap; y = r.top; }
    else { x = r.left - bw - gap; y = r.top; }
    b.style.left = Math.max(10, Math.min(innerWidth - bw - 10, x)) + 'px';
    b.style.top = Math.max(10, Math.min(innerHeight - bh - 10, y)) + 'px';
  }
  function obreGuia() {
    tancaGuia();
    G = { i: 0, fons: mk('div', 'guia-fons'), forat: mk('div', 'guia-forat'), bomb: mk('div', 'guia-bombolla') };
    const cap = mk('div', 'guia-cap'); cap.appendChild(mk('span', 'guia-n')); const x = mk('button', 'guia-x', '×'); x.onclick = tancaGuia; cap.appendChild(x);
    const peu = mk('div', 'guia-peu'); const ant = mk('button', 'guia-ant fons-bt'), seg = mk('button', 'guia-seg fons-bt gran');
    ant.onclick = () => { if (G.i > 0) { G.i--; situa(); } };
    seg.onclick = () => { if (G.i < PASSOS.length - 1) { G.i++; situa(); } else tancaGuia(); };
    peu.appendChild(ant); peu.appendChild(seg);
    G.bomb.appendChild(cap); G.bomb.appendChild(mk('p', 'guia-txt')); G.bomb.appendChild(peu);
    G.fons.onclick = tancaGuia;
    document.body.appendChild(G.fons); document.body.appendChild(G.forat); document.body.appendChild(G.bomb);
    window.addEventListener('resize', situa);
    situa(); requestAnimationFrame(situa);
  }
  window.addEventListener('keydown', ev => {
    if (!G) return;
    if (ev.key === 'Escape') { tancaGuia(); ev.stopImmediatePropagation(); }
    else if (ev.key === 'ArrowRight' || ev.key === 'Enter') { G.bomb.querySelector('.guia-seg').click(); ev.preventDefault(); ev.stopImmediatePropagation(); }
    else if (ev.key === 'ArrowLeft') { G.bomb.querySelector('.guia-ant').click(); ev.preventDefault(); ev.stopImmediatePropagation(); }
  }, true);
  window.XG_GUIA = obreGuia;

  // ---------------------------------------------------------------- botons
  function textos() {
    const bg = document.getElementById('bGuia'); if (bg) bg.title = L('guia_bt');
    const bm = document.getElementById('bMini'); const ll = document.getElementById('llistaPeces');
    if (bm && ll) { const g = ll.classList.contains('gran'); bm.textContent = g ? '⊟' : '⊞'; bm.title = L(g ? 'mini_petit' : 'mini_gran'); }
    const mc = document.getElementById('marc'); if (mc) mc.dataset.prev = L('previsual');
  }
  window.addEventListener('load', () => {
    const op = document.getElementById('bOpcions');
    if (op && !document.getElementById('bGuia')) {
      const b = mk('button', 'bot sec ico', '?'); b.id = 'bGuia'; b.onclick = obreGuia; op.parentNode.insertBefore(b, op);
    }
    const ll = document.getElementById('llistaPeces'), aj = document.getElementById('ajudaPaleta');
    if (ll && aj && !document.getElementById('bMini')) {
      if (ls.get('mini_gran', false)) ll.classList.add('gran');
      const b = mk('button', 'mini-bt'); b.id = 'bMini';
      b.onclick = () => { const g = ll.classList.toggle('gran'); ls.set('mini_gran', g); textos(); };
      aj.parentNode.insertBefore(b, aj);
    }
    textos();
    const id = document.getElementById('idioma'); if (id) id.addEventListener('change', () => setTimeout(textos, 0));
    if (!ls.get('guia_feta', 0)) setTimeout(obreGuia, 900);
  });
})();
