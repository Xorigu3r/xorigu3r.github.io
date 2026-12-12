// Extres del 07/12/2026: marc de l'aparell com el de debò, desar la pantalla com a imatge (PNG), avís de contrast,
// colors segons el valor (textos), plantilles per esport. El mateix fitxer és a l'editor del Karoo i al del Garmin.
(function () {
  const N = {
    ca: {
      img_bt: 'Imatge', img_t: 'Desa la pantalla com a imatge (PNG), amb el marc de l\'aparell, per compartir-la',
      ct_titol: 'Es llegirà malament amb el sol:', ct_peca: 'Aquest text es llegirà malament amb el sol: hi ha poc contrast amb el fons (%r). Prova un color més clar o més fosc.',
      cc_titol: 'Color segons el valor', cc_nota: 'Tria de quin valor a quin valor (en les unitats que es veuen) i el color. Un extrem buit vol dir sense límit. Si dos trams es toquen, mana el primer.',
      cc_mes: 'més de', cc_menys: 'menys de', cc_afegeix: '+ Afegeix una regla', cc_treu: 'Treu la regla',
      cc_nh: 'els colors segons el valor',
      pl_e_tri: 'Esport · Triatló', pl_e_gravel: 'Esport · Gravel', pl_e_rodet: 'Esport · Rodets i Zwift', pl_e_btt: 'Esport · BTT de resistència', pl_e_llarga: 'Esport · Cicloturisme', pl_e_crono: 'Esport · Contrarellotge',
    },
    es: {
      img_bt: 'Imagen', img_t: 'Guarda la pantalla como imagen (PNG), con el marco del aparato, para compartirla',
      ct_titol: 'Se leerá mal con el sol:', ct_peca: 'Este texto se leerá mal con el sol: hay poco contraste con el fondo (%r). Prueba un color más claro o más oscuro.',
      cc_titol: 'Color según el valor', cc_nota: 'Elige de qué valor a qué valor (en las unidades que se ven) y el color. Un extremo vacío quiere decir sin límite. Si dos tramos se tocan, manda el primero.',
      cc_mes: 'más de', cc_menys: 'menos de', cc_afegeix: '+ Añadir una regla', cc_treu: 'Quitar la regla',
      cc_nh: 'los colores según el valor',
      pl_e_tri: 'Deporte · Triatlón', pl_e_gravel: 'Deporte · Gravel', pl_e_rodet: 'Deporte · Rodillo y Zwift', pl_e_btt: 'Deporte · BTT de resistencia', pl_e_llarga: 'Deporte · Cicloturismo', pl_e_crono: 'Deporte · Contrarreloj',
    },
    fr: {
      img_bt: 'Image', img_t: "Enregistrer l'écran en image (PNG), avec le cadre de l'appareil, pour le partager",
      ct_titol: 'Difficile à lire en plein soleil :', ct_peca: 'Ce texte sera difficile à lire en plein soleil : peu de contraste avec le fond (%r). Essayez une couleur plus claire ou plus foncée.',
      cc_titol: 'Couleur selon la valeur', cc_nota: 'Choisissez de quelle valeur à quelle valeur (dans les unités affichées) et la couleur. Une borne vide veut dire sans limite. Si deux tranches se touchent, la première l’emporte.',
      cc_mes: 'plus de', cc_menys: 'moins de', cc_afegeix: '+ Ajouter une règle', cc_treu: 'Supprimer la règle',
      cc_nh: 'les couleurs selon la valeur',
      pl_e_tri: 'Sport · Triathlon', pl_e_gravel: 'Sport · Gravel', pl_e_rodet: 'Sport · Home-trainer et Zwift', pl_e_btt: 'Sport · VTT d’endurance', pl_e_llarga: 'Sport · Cyclotourisme', pl_e_crono: 'Sport · Contre-la-montre',
    },
    en: {
      img_bt: 'Image', img_t: 'Save the screen as an image (PNG), with the device frame, to share it',
      ct_titol: 'Hard to read in sunlight:', ct_peca: 'This text will be hard to read in sunlight: low contrast with the background (%r). Try a lighter or darker colour.',
      cc_titol: 'Colour by value', cc_nota: 'Choose from which value to which value (in the units shown) and the colour. An empty end means no limit. If two ranges touch, the first one wins.',
      cc_mes: 'above', cc_menys: 'below', cc_afegeix: '+ Add a rule', cc_treu: 'Remove the rule',
      cc_nh: 'colours by value',
      pl_e_tri: 'Sport · Triathlon', pl_e_gravel: 'Sport · Gravel', pl_e_rodet: 'Sport · Indoor trainer & Zwift', pl_e_btt: 'Sport · MTB endurance', pl_e_llarga: 'Sport · Touring', pl_e_crono: 'Sport · Time trial',
    },
  };
  for (const lg in N) { const T = window.TEXTOS && window.TEXTOS[lg]; if (T) Object.assign(T, N[lg]); }

  // ---------------------------------------------------------------- marc de l'aparell
  // tipus: 'edge' (Edge: cos negre amb vora platejada i dos botons a sota), 'karoo' (cos negre allargat amb botons
  // de goma als costats) o 'rod' (rellotge rodó). Torna les mides del cos i on va la pantalla (en píxels CSS).
  function mides(tipus, sw, sh) {
    if (tipus === 'cap') return { w: sw, h: sh, sx: 0, sy: 0, rad: 0 };
    // p: el que sobresurten els botons dels costats
    if (tipus === 'rod') { const b = Math.round(sw * 0.16), p = Math.max(3, Math.round(sw * 0.035)); return { w: sw + 2 * b + 2 * p, h: sh + 2 * b, sx: b + p, sy: b, rad: (sw + 2 * b) / 2, p }; }
    if (tipus === 'karoo') { const s = Math.round(sw * 0.075), t = Math.round(sh * 0.07), b = Math.round(sh * 0.16), p = Math.max(3, Math.round(sw * 0.026)); return { w: sw + 2 * s + 2 * p, h: sh + t + b, sx: s + p, sy: t, rad: Math.round(sw * 0.13), p }; }
    const s = Math.round(sw * 0.115), t = Math.round(sh * 0.2), b = Math.round(sh * 0.36);
    return { w: sw + 2 * s, h: sh + t + b, sx: s, sy: t, rad: Math.round((sw + 2 * s) * 0.2) };
  }
  const arrod = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
  function boto(g, x, y, w, h, r, clar) {
    const gr = g.createLinearGradient(x, y, x, y + h);
    gr.addColorStop(0, clar ? '#E9ECF0' : '#626A76'); gr.addColorStop(1, clar ? '#9EA4AC' : '#2A2F36');
    arrod(g, x, y, w, h, r); g.fillStyle = gr; g.fill();
    g.strokeStyle = clar ? 'rgba(255,255,255,.7)' : 'rgba(255,255,255,.12)'; g.lineWidth = 1; g.stroke();
  }
  // dibuixa el cos a (0,0); la pantalla s'hi posa després a (sx, sy)
  function dibuixaAparell(g, tipus, sw, sh) {
    const m = mides(tipus, sw, sh), H = m.h; let W = m.w;
    if (tipus === 'cap') return m;
    g.save();
    if (tipus === 'rod') {
      const cx = W / 2, cy = H / 2, R = m.rad;
      // botons als costats (3 a l'esquerra, 2 a la dreta)
      [[-1, -0.5], [-1, 0], [-1, 0.5], [1, -0.4], [1, 0.4]].forEach(([s, a]) => {
        const bx = cx + s * R * Math.cos(a), by = cy + R * Math.sin(a) - R * 0.075, bw = m.p * 2.6;
        boto(g, s > 0 ? bx + m.p - bw : bx - m.p, by, bw, R * 0.15, m.p * 0.8, false);
      });
      let gr = g.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.2, cx, cy, R);
      gr.addColorStop(0, '#5A6270'); gr.addColorStop(0.7, '#2C3139'); gr.addColorStop(1, '#14171C');
      g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fillStyle = gr; g.fill();
      // bisell amb marques
      g.beginPath(); g.arc(cx, cy, R * 0.93, 0, 7); g.fillStyle = '#181B21'; g.fill();
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = Math.max(1, R * 0.008);
      for (let i = 0; i < 60; i++) { const a = i * Math.PI / 30, r1 = R * (i % 5 ? 0.9 : 0.87), r2 = R * 0.92; g.beginPath(); g.moveTo(cx + r1 * Math.cos(a), cy + r1 * Math.sin(a)); g.lineTo(cx + r2 * Math.cos(a), cy + r2 * Math.sin(a)); g.stroke(); }
      g.beginPath(); g.arc(cx, cy, sw / 2 + 2, 0, 7); g.fillStyle = '#000'; g.fill();
    } else if (tipus === 'karoo') {
      // botons de goma als dos costats
      const p = m.p, bw = p * 2.6, bh = H * 0.12;
      [0.16, 0.33].forEach(y => { boto(g, 0, H * y, bw, bh, p, false); boto(g, W - bw, H * y, bw, bh, p, false); });
      g.translate(p, 0);
      const W0 = W; W = W0 - 2 * p;
      let gr = g.createLinearGradient(0, 0, W, H);
      gr.addColorStop(0, '#2F333A'); gr.addColorStop(0.5, '#1B1E23'); gr.addColorStop(1, '#0F1115');
      arrod(g, 0, 0, W, H, m.rad); g.fillStyle = gr; g.fill();
      g.strokeStyle = '#4A505A'; g.lineWidth = Math.max(1.5, W * 0.006); g.stroke();
      // vidre negre al voltant de la pantalla, sensor de llum i un acabat mat a sota
      arrod(g, (m.sx - p) * 0.45, m.sy * 0.55, W - (m.sx - p) * 0.9, sh + m.sy * 0.9 + (H - sh - m.sy) * 0.15, m.rad * 0.6); g.fillStyle = '#0B0D10'; g.fill();
      g.beginPath(); g.arc(W / 2, m.sy * 0.5, Math.max(2, W * 0.008), 0, 7); g.fillStyle = '#2A3038'; g.fill();
      const bz = m.sy + sh + (H - m.sy - sh) * 0.62;
      g.fillStyle = 'rgba(255,255,255,.08)'; arrod(g, W * 0.32, bz, W * 0.36, Math.max(2, H * 0.006), 2); g.fill();
      g.translate(-p, 0); W = W0;
    } else {
      // Edge: cos negre brillant amb la vora platejada, i dos botons clars a sota
      let gr = g.createLinearGradient(0, 0, W, 0);
      gr.addColorStop(0, '#8D939B'); gr.addColorStop(0.5, '#F2F4F6'); gr.addColorStop(1, '#8D939B');
      arrod(g, 0, 0, W, H, m.rad); g.fillStyle = gr; g.fill();
      const v = Math.max(2, W * 0.022);
      gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, '#2B2F36'); gr.addColorStop(0.25, '#121418'); gr.addColorStop(1, '#0A0B0E');
      arrod(g, v, v, W - 2 * v, H - 2 * v, m.rad - v); g.fillStyle = gr; g.fill();
      // reflex de dalt
      gr = g.createLinearGradient(0, 0, 0, m.sy);
      gr.addColorStop(0, 'rgba(255,255,255,.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      arrod(g, v * 2, v * 2, W - 4 * v, m.sy * 0.8, m.rad - 2 * v); g.fillStyle = gr; g.fill();
      // botons
      const by = m.sy + sh + (H - m.sy - sh) * 0.62, bw = W * 0.3, bh = Math.max(6, (H - m.sy - sh) * 0.2);
      boto(g, W * 0.14, by, bw, bh, bh / 2, true); boto(g, W * 0.56, by, bw, bh, bh / 2, true);
      // tecles petites sobre els botons
      g.fillStyle = 'rgba(255,255,255,.35)';
      const ty = m.sy + sh + (H - m.sy - sh) * 0.34, tr = Math.max(1.5, W * 0.012);
      g.beginPath(); g.arc(W * 0.29, ty, tr, 0, 7); g.fill(); g.beginPath(); g.arc(W * 0.71, ty, tr, 0, 7); g.fill();
    }
    // vora negra de la pantalla
    g.fillStyle = '#000';
    if (tipus !== 'rod') { arrod(g, m.sx - 2, m.sy - 2, sw + 4, sh + 4, 4); g.fill(); }
    g.restore();
    return m;
  }
  window.XG_APARELL = { mides, dibuixa: dibuixaAparell };

  // ---------------------------------------------------------------- imatge (PNG)
  // A: { D, dev, vals, ftp, fcm, nit, tipus, nom, W, H }
  window.XG_IMATGE = function (A) {
    const k = Math.max(2, Math.min(4, Math.round(1100 / Math.max(A.W, A.H)))), sw = A.W * k, sh = A.H * k;
    const m = mides(A.tipus, sw, sh), marge = Math.round(m.w * 0.16), peu = Math.round(m.w * 0.12);
    const c = document.createElement('canvas'); c.width = m.w + 2 * marge; c.height = m.h + 2 * marge + peu;
    const g = c.getContext('2d');
    // fons blau pissarra amb un degradat suau
    const gr = g.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, '#24344A'); gr.addColorStop(1, '#1A2533');
    g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
    g.save(); g.translate(marge, marge);
    g.shadowColor = 'rgba(6,10,18,.55)'; g.shadowBlur = marge * 0.5; g.shadowOffsetY = marge * 0.15;
    g.fillStyle = '#000'; arrod(g, 0, 0, m.w, m.h, m.rad); if (A.tipus === 'rod') { g.beginPath(); g.arc(m.w / 2, m.h / 2, m.rad, 0, 7); } g.fill();
    g.shadowColor = 'transparent';
    dibuixaAparell(g, A.tipus, sw, sh);
    const p = document.createElement('canvas'); p.width = sw; p.height = sh;
    dibuixaDisseny(p.getContext('2d'), A.D, A.dev, A.vals, { W: A.W, H: A.H, k, nit: A.nit, ftp: A.ftp, fcm: A.fcm, rodo: A.tipus === 'rod' });
    g.save();
    if (A.tipus === 'rod') { g.beginPath(); g.arc(m.sx + sw / 2, m.sy + sh / 2, sw / 2, 0, 7); g.clip(); }
    g.drawImage(p, m.sx, m.sy); g.restore();
    // reflex del vidre
    const rv = g.createLinearGradient(m.sx, m.sy, m.sx + sw, m.sy + sh);
    rv.addColorStop(0, 'rgba(255,255,255,.07)'); rv.addColorStop(0.45, 'rgba(255,255,255,0)'); g.fillStyle = rv;
    if (A.tipus === 'rod') { g.beginPath(); g.arc(m.sx + sw / 2, m.sy + sh / 2, sw / 2, 0, 7); g.fill(); } else g.fillRect(m.sx, m.sy, sw, sh);
    g.restore();
    g.fillStyle = '#B9B2A5'; g.font = '600 ' + Math.round(peu * 0.32) + 'px system-ui, "Segoe UI", sans-serif'; g.textAlign = 'center';
    g.fillText((A.nom ? A.nom + '  ·  ' : '') + 'xoriguer.dev', c.width / 2, c.height - marge * 0.55 - peu * 0.25);
    c.toBlob(b => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(b);
      a.download = (A.nom || 'pantalla').replace(/[\\/:*?"<>|]+/g, '_') + '.png';
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    }, 'image/png');
  };

  // ---------------------------------------------------------------- contrast (WCAG): textos que es llegiran malament amb el sol
  const rgb = h => [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) / 255);
  const lum = h => { const [r, g, b] = rgb(h).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const esHex = c => /^[0-9A-F]{6}$/i.test(String(c || ''));
  const dins = (e, x, y) => x >= e.x && x <= e.x + e.w && y >= e.y && y <= e.y + e.h;
  // torna [{e, r}] amb les peces de text amb contrast < 3
  window.XG_CONTRAST = function (D, nit) {
    if (nit && D.nit && window.nitDe) D = nitDe(D);
    const fons = !D.fons || D.fons === 'A' ? (nit ? '000000' : 'FFFFFF') : D.fons;
    const fgDe = b => lum(b) < 0.18 ? 'FFFFFF' : '000000';
    const res = [], ps = D.peces.filter(e => !e.bg).concat([]), tots = D.peces.filter(e => e.bg).concat(ps);
    // el color de sota d'una peça: la figura plena de més amunt que en té el centre, o el fons de la pantalla
    const sota = (e, fins) => {
      const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
      for (let i = tots.indexOf(fins) - 1; i >= 0; i--) {
        const q = tots[i];
        if ((q.t === 'R' || q.t === 'O' || q.t === 'G') && !q.g && esHex(q.c) && dins(q, cx, cy)) return q.c;
        if (q.t === 'C' && esHex(q.cf) && dins(q, cx, cy)) return q.cf;
      }
      return fons;
    };
    for (const e of ps) {
      if (e.amaga) continue;
      if (e.t === 'V' || e.t === 'T') {
        const b = sota(e, e), c = e.c === 'F' ? fgDe(b) : e.c;
        if (esHex(b) && esHex(c)) { const r = ratio(b, c); if (r < 3) res.push({ e, r }); }
      } else if (e.t === 'C') {
        const b = esHex(e.cf) ? e.cf : sota(e, e);
        if (!esHex(b)) continue;
        let pit = 99;
        for (const c of [e.c, e.ce]) { const cc = c === 'F' ? fgDe(b) : c; if (esHex(cc)) pit = Math.min(pit, ratio(b, cc)); }
        if (pit < 3) res.push({ e, r: pit });
      }
    }
    return res;
  };

  // ---------------------------------------------------------------- plantilles per esport (Edge i Karoo: pantalla rectangular)
  const cela = (d, x, y, w, h, o) => Object.assign({ t: 'C', d, x, y, w, h, cf: 'N', c: 'F', ce: 'F', g: 4, dec: 0, u: '', txt: '', fm: 0 }, o);
  const TG = '27354A', PI = '1E2A3B', CR = 'F6EFE2', SU = 'B9B2A5', OR = 'FFA82E';
  const E = [
    ['pl_e_tri', { fons: PI, peces: [
      cela(4, 15, 15, 970, 300, { cf: TG, c: 'Z', ce: SU, g: 0, fm: 2, u: 'W', txt: 'Potència 3 s', mv: 9 }),
      cela(0, 15, 330, 480, 215, { cf: TG, c: CR, ce: SU, g: 0, fm: 2, dec: 1, u: 'km/h', txt: 'Velocitat' }),
      cela(11, 505, 330, 480, 215, { cf: TG, c: CR, cc: '<80:FFD200>105:F0281E', ce: SU, g: 0, fm: 2, u: 'rpm', txt: 'Cadència' }),
      cela(8, 15, 560, 480, 210, { cf: TG, c: 'Z', ce: SU, g: 0, fm: 2, u: 'ppm', txt: 'Pulsacions' }),
      cela(13, 505, 560, 480, 210, { cf: TG, c: OR, ce: SU, g: 0, fm: 2, dec: 1, u: 'km', txt: 'Distància' }),
      cela(14, 15, 785, 970, 200, { cf: TG, c: CR, ce: SU, g: 0, fm: 2, txt: 'Temps' }),
    ] }],
    ['pl_e_gravel', { fons: '2A2420', peces: [
      cela(0, 15, 15, 970, 330, { cf: '3B322A', c: 'F2C38A', ce: 'C9B8A0', g: 0, fm: 2, dec: 1, u: 'km/h', txt: 'Velocitat', mv: 9 }),
      cela(13, 15, 360, 480, 205, { cf: '3B322A', c: CR, ce: 'C9B8A0', g: 0, fm: 2, dec: 1, u: 'km', txt: 'Distància' }),
      cela(18, 505, 360, 480, 205, { cf: '3B322A', c: CR, ce: 'C9B8A0', g: 0, fm: 2, u: 'm', txt: 'Desnivell +' }),
      cela(20, 15, 580, 480, 205, { cf: '3B322A', c: CR, cc: '>8:F0281E>4:FFA82E', ce: 'C9B8A0', g: 0, fm: 2, dec: 1, u: '%', txt: 'Pendent' }),
      cela(14, 505, 580, 480, 205, { cf: '3B322A', c: CR, ce: 'C9B8A0', g: 0, fm: 2, txt: 'Temps' }),
      cela(16, 15, 800, 970, 185, { cf: '3B322A', c: 'F2C38A', ce: 'C9B8A0', g: 0, fm: 2, txt: 'Hora' }),
    ] }],
    ['pl_e_rodet', { fons: '161B2E', peces: [
      cela(4, 15, 15, 970, 380, { cf: '222A44', c: 'Z', ce: '9AA8D0', g: 0, fm: 2, u: 'W', txt: 'Potència 3 s', mv: 9 }),
      cela(8, 15, 410, 480, 280, { cf: '222A44', c: 'Z', ce: '9AA8D0', g: 0, fm: 2, u: 'ppm', txt: 'Pulsacions' }),
      cela(11, 505, 410, 480, 280, { cf: '222A44', c: CR, cc: '<75:FFD200>110:F0281E', ce: '9AA8D0', g: 0, fm: 2, u: 'rpm', txt: 'Cadència' }),
      cela(40, 15, 705, 480, 280, { cf: '222A44', c: CR, ce: '9AA8D0', g: 0, fm: 2, u: 'W', txt: 'NP' }),
      cela(14, 505, 705, 480, 280, { cf: '222A44', c: '7FD4FF', ce: '9AA8D0', g: 0, fm: 2, txt: 'Temps' }),
    ] }],
    ['pl_e_btt', { fons: '17241C', peces: [
      cela(14, 15, 15, 970, 300, { cf: '22342A', c: 'A6D96A', ce: 'B5C9B0', g: 0, fm: 2, txt: 'Temps', mv: 9 }),
      cela(13, 15, 330, 480, 215, { cf: '22342A', c: CR, ce: 'B5C9B0', g: 0, fm: 2, dec: 1, u: 'km', txt: 'Distància' }),
      cela(18, 505, 330, 480, 215, { cf: '22342A', c: CR, ce: 'B5C9B0', g: 0, fm: 2, u: 'm', txt: 'Desnivell +' }),
      cela(8, 15, 560, 480, 215, { cf: '22342A', c: 'Z', ce: 'B5C9B0', g: 0, fm: 2, u: 'ppm', txt: 'Pulsacions' }),
      cela(17, 505, 560, 480, 215, { cf: '22342A', c: CR, ce: 'B5C9B0', g: 0, fm: 2, u: 'm', txt: 'Altitud' }),
      cela(16, 15, 790, 480, 195, { cf: '22342A', c: CR, ce: 'B5C9B0', g: 0, fm: 2, txt: 'Hora' }),
      cela(66, 505, 790, 480, 195, { cf: '22342A', c: CR, cc: '>32:F0281E<3:7FD4FF', ce: 'B5C9B0', g: 0, fm: 2, u: '°C', txt: 'Temperatura' }),
    ] }],
    ['pl_e_llarga', { fons: 'F2EDE4', peces: [
      cela(13, 15, 15, 970, 300, { cf: 'FFFFFF', c: '27354A', ce: '6B7280', g: 0, fm: 2, dec: 1, u: 'km', txt: 'Distància', mv: 9 }),
      cela(14, 15, 330, 480, 215, { cf: 'FFFFFF', c: '27354A', ce: '6B7280', g: 0, fm: 2, txt: 'Temps' }),
      cela(0, 505, 330, 480, 215, { cf: 'FFFFFF', c: 'E8771A', ce: '6B7280', g: 0, fm: 2, dec: 1, u: 'km/h', txt: 'Velocitat' }),
      cela(16, 15, 560, 480, 215, { cf: 'FFFFFF', c: '27354A', ce: '6B7280', g: 0, fm: 2, txt: 'Hora' }),
      cela(18, 505, 560, 480, 215, { cf: 'FFFFFF', c: '27354A', ce: '6B7280', g: 0, fm: 2, u: 'm', txt: 'Desnivell +' }),
      cela(66, 15, 790, 970, 195, { cf: 'FFFFFF', c: '27354A', ce: '6B7280', g: 0, fm: 2, u: '°C', txt: 'Temperatura' }),
    ] }],
    ['pl_e_crono', { fons: '101820', peces: [
      cela(4, 15, 15, 970, 330, { cf: '1C2836', c: 'Z', ce: '9AA8B8', g: 0, fm: 2, u: 'W', txt: 'Potència 3 s', mv: 9 }),
      cela(0, 15, 360, 970, 260, { cf: '1C2836', c: CR, cc: '>45:22B14C<35:FFD200', ce: '9AA8B8', g: 0, fm: 2, dec: 1, u: 'km/h', txt: 'Velocitat', mv: 8 }),
      cela(14, 15, 635, 480, 350, { cf: '1C2836', c: CR, ce: '9AA8B8', g: 0, fm: 2, txt: 'Temps' }),
      cela(13, 505, 635, 480, 350, { cf: '1C2836', c: OR, ce: '9AA8B8', g: 0, fm: 2, dec: 1, u: 'km', txt: 'Distància' }),
    ] }],
  ];
  if (window.PLANTILLES) E.slice().reverse().forEach(([k, D]) => window.PLANTILLES.unshift({ k, D }));
})();
