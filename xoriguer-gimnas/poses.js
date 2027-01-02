/* Xoriguer Gimnàs — postures de la figura (sense pantalla: també es fa servir a les proves).
 * Una postura és un objecte amb angles en graus. E = esquerra de la figura, D = dreta.
 *   arrel: [rx, ry, rz]   gir de tot el cos (rx +90 = de bocaterrosa amb el cap endavant, -90 = panxa amunt)
 *   lum, tor, cap: [flexió endavant, inclinació a l'esquerra, gir a l'esquerra]   (lumbar, dorsal, coll)
 *   eE/eD (espatlles): [flexió (braç endavant/amunt), separació, rotació externa]
 *   cE/cD (colzes): flexió          hE/hD (malucs): [flexió (cama endavant), separació, rotació externa]
 *   gE/gD (genolls): flexió         tE/tD (turmells): flexió dorsal (punta amunt)
 *   mE/mD (canells): [flexió (palmell cap a l'avantbraç), desviació cap al costat del polze]
 *   oE/oD (espatlla sencera, l'omòplat): [cm amunt, cm endavant]
 *   tocaEix: 'z'   el toca inclina el cos de costat en lloc d'endavant
 *   ignora: ['panxa']  grups que no compten per posar el cos a terra
 *   punta: 'E' | 'D'  aquell peu toca a terra només amb la punta (es calcula el turmell; l'alçada la dona l'altre peu)
 *   pla: els peus queden plans a terra (es calcula el turmell)      toca: [grup, grup] els dos grups toquen a terra
 *   anc: què no es mou de lloc ('peus', 'mans', 'cul', 'cap'...)    salt: metres enlaire     ma: 'puny' | 'oberta'  */
'use strict';
(function (g) {
  const CAMPS3 = ['arrel', 'lum', 'tor', 'cap', 'eE', 'eD', 'hE', 'hD', 'mE', 'mD', 'oE', 'oD'];
  const CAMPS1 = ['cE', 'cD', 'gE', 'gD', 'tE', 'tD', 'salt'];
  const DRET = {
    arrel: [0, 0, 0], lum: [0, 0, 0], tor: [0, 0, 0], cap: [0, 0, 0],
    eE: [2, 7, 0], eD: [2, 7, 0], cE: 10, cD: 10,
    hE: [0, 3, 0], hD: [0, 3, 0], gE: 2, gD: 2, tE: 0, tD: 0, salt: 0,
    mE: [0, 0], mD: [0, 0], oE: [0, 0], oD: [0, 0],
    pla: true, toca: null, anc: 'peus', punta: null,
  };
  // Mides de la figura (metres): les fa servir figura.js i el càlcul de cames.
  // (des del 16/12/2026, les del model «home» de Quaternius: així les postures es copien tal qual als ossos del model)
  const MIDES = { cuixa: 0.429, cama: 0.459, turmell: 0.086, braç: 0.251, avantbraç: 0.244, ma: 0.1, maluc: 0.114, espatlla: 0.212 };

  const copia = (p) => JSON.parse(JSON.stringify(p));
  /** Postura completa: la dreta amb els canvis de `c`. `sim` posa el mateix als dos costats. */
  function P(c = {}) {
    const p = copia(DRET);
    for (const [k, v] of Object.entries(c)) {
      if (k === 'e' || k === 'c' || k === 'h' || k === 'g' || k === 't' || k === 'm' || k === 'o') { p[k + 'E'] = copia(v); p[k + 'D'] = copia(v); } else p[k] = copia(v);
    }
    return p;
  }
  /** La mateixa postura amb els costats canviats (per als exercicis d'una cama o un braç). */
  function mira(p) {
    const q = copia(p);
    for (const k of ['e', 'c', 'h', 'g', 't', 'm', 'o']) { q[k + 'E'] = copia(p[k + 'D']); q[k + 'D'] = copia(p[k + 'E']); }
    for (const k of ['lum', 'tor', 'cap']) q[k] = [p[k][0], -p[k][1], -p[k][2]];
    q.arrel = [p.arrel[0], -p.arrel[1], -p.arrel[2]];
    if (q.toca) q.toca = q.toca.map(canvi);
    if (q.anc) q.anc = canvi(q.anc);
    if (q.punta) q.punta = canvi(q.punta);
    if (q.pla && q.pla !== true) q.pla = { E: p.pla.D, D: p.pla.E };
    return q;
  }
  const canvi = (s) => (s.endsWith('E') ? s.slice(0, -1) + 'D' : s.endsWith('D') ? s.slice(0, -1) + 'E' : s);
  /** Barreja entre dues postures (u de 0 a 1). Els camps que no són números agafen els de la més propera. */
  function barreja(a, b, u) {
    const r = u < 0.5 ? copia(a) : copia(b);
    for (const k of CAMPS3) r[k] = a[k].map((x, i) => x + (b[k][i] - x) * u);
    for (const k of CAMPS1) r[k] = a[k] + (b[k] - a[k]) * u;
    return r;
  }
  const suau = (u) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, u)));

  /** Angles de maluc i genoll perquè el turmell quedi `endavant` metres davant del maluc i `avall` metres per sota
   *  (en el pla del cos). Si no hi arriba, la cama queda estirada cap allà. */
  function cama(endavant, avall) {
    const a = MIDES.cuixa, b = MIDES.cama, d = Math.min(Math.hypot(endavant, avall), a + b - 1e-4);
    const dir = Math.atan2(endavant, avall) * 180 / Math.PI;                        // 0 = recte avall, + endavant
    const alfa = Math.acos((a * a + d * d - b * b) / (2 * a * d)) * 180 / Math.PI;    // angle cuixa–línia maluc-turmell
    const genoll = 180 - Math.acos((a * a + b * b - d * d) / (2 * a * b)) * 180 / Math.PI;
    return { h: dir + alfa, g: genoll };
  }

  /** Una seqüència és una llista de [postura, segons per arribar-hi, segons quiet]. Retorna la postura al temps t
   *  i quina volta és (per comptar repeticions). */
  function durada(seq) { return seq.reduce((s, x) => s + x[1] + (x[2] || 0), 0); }
  function aTemps(seq, t, lineal) {
    const T = durada(seq);
    if (seq.length === 1 || T <= 0) return { p: seq[0][0], volta: 0, fase: 0 };
    const volta = Math.floor(t / T);
    let r = t - volta * T;
    for (let i = 0; i < seq.length; i++) {
      const [p, mou, quiet = 0] = seq[i];
      const ant = seq[(i - 1 + seq.length) % seq.length][0];
      if (r < mou) return { p: barreja(ant, p, lineal ? r / mou : suau(r / mou)), volta, fase: i };
      r -= mou;
      if (r < quiet) return { p, volta, fase: i };
      r -= quiet;
    }
    return { p: seq[seq.length - 1][0], volta, fase: seq.length - 1 };
  }

  g.POSA = { DRET, MIDES, P, mira, barreja, suau, cama, durada, aTemps, copia };
})(typeof window !== 'undefined' ? window : globalThis);
