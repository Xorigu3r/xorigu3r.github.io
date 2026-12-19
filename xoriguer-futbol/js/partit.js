// XORIGUER FUTBOL · lògica (sense interfície): rellotge del partit, minuts de cada jugador, canvis suggerits
// perquè tothom jugui semblant, gols i estadístiques de la temporada. Es prova amb Node: node proves/prova.mjs
'use strict';
(function (arrel) {

// ------------------------------------------------------------------ partit en directe
// p = { part, parts, minutsPart, corre: null|ms (quan s'ha engegat), temps: ms jugats de la part,
//       camp: [ids], minuts: {id: ms}, gols: [{t, part, qui, assist, rival}], acabat }
function nouPartit(opc) {
  return { part: 1, parts: opc.parts || 2, minutsPart: opc.minutsPart || 25, corre: null, temps: 0, tempsTotal: 0,
    camp: [], minuts: {}, entrades: {}, gols: [], canvis: [], acabat: false, comencat: false };
}
// passa a minuts el temps que ha corregut des de l'última vegada
function liquida(p, ara) {
  if (p.corre === null) return p;
  const d = Math.max(0, ara - p.corre);
  p.temps += d; p.tempsTotal += d;
  for (const id of p.camp) {
    p.minuts[id] = (p.minuts[id] || 0) + d;
    const lloc = p.posActual && p.posActual[id];
    if (lloc && d) { const m = (p.posMs = p.posMs || {})[id] = p.posMs[id] || {}; m[lloc] = (m[lloc] || 0) + d; }
  }
  p.corre = ara;
  return p;
}
function engega(p, ara) { if (p.corre === null && !p.acabat) { p.corre = ara; p.comencat = true; } return p; }
function para(p, ara) { liquida(p, ara); p.corre = null; return p; }
const enMarxa = p => p.corre !== null;
function tempsPart(p, ara) { return p.temps + (p.corre !== null ? Math.max(0, ara - p.corre) : 0); }
function minutsDe(p, id, ara) { return (p.minuts[id] || 0) + (p.corre !== null && p.camp.includes(id) ? Math.max(0, ara - p.corre) : 0); }
// minut de joc (comptant les parts anteriors), com es diu en un partit: 1, 2, ...
function minutJoc(p, ara) { return (p.part - 1) * p.minutsPart + Math.floor(tempsPart(p, ara) / 60000) + 1; }

function entra(p, id, ara) { liquida(p, ara); if (!p.camp.includes(id)) p.camp.push(id); return p; }
function surt(p, id, ara) { liquida(p, ara); p.camp = p.camp.filter(x => x !== id); return p; }
function canvi(p, fora, dins, ara) {
  liquida(p, ara);
  const i = p.camp.indexOf(fora);
  if (i >= 0) p.camp[i] = dins; else p.camp.push(dins);
  if (p.comencat) p.canvis.push({ part: p.part, min: minutJoc(p, ara), fora, dins });
  return p;
}
function seguentPart(p, ara) {
  para(p, ara);
  if (p.part >= p.parts) { p.acabat = true; return p; }
  p.part++; p.temps = 0;
  return p;
}
function gol(p, ara, dades) { p.gols.push({ min: minutJoc(p, ara), part: p.part, ...dades }); return p; }
// targeta groga o vermella; la segona groga és vermella. Qui és expulsat surt del camp i no hi pot tornar.
function targeta(p, ara, qui, color) {
  const t = (p.targetes = p.targetes || []);
  const segona = color === 'groga' && t.some(x => x.qui === qui && x.color === 'groga');
  t.push({ min: minutJoc(p, ara), part: p.part, qui, color, segona: segona || undefined });
  if (color === 'vermella' || segona) {
    p.expulsats = [...new Set([...(p.expulsats || []), qui])];
    if (p.camp.includes(qui)) surt(p, qui, ara);
    return true;
  }
  return false;
}
function marcador(p) {
  let n = 0, r = 0;
  for (const g of p.gols) { if (g.rival) r++; else n++; }
  return [n, r];
}

// ------------------------------------------------------------------ minuts justos
// Objectiu: que cada convocat jugui la mateixa part del temps. Amb N al camp i C convocats, cadascú hauria de jugar
// N/C del temps total. Proposa canvis: surt qui va més per sobre de l'objectiu, entra qui va més per sota.
function objectiu(p, convocats, ara, totalPrevist) {
  const C = convocats.length || 1, N = p.camp.length || 0;
  const jugat = p.tempsTotal + (p.corre !== null ? Math.max(0, ara - p.corre) : 0);
  const total = totalPrevist || p.parts * p.minutsPart * 60000;
  return { ara: jugat * N / C, final: total * N / C };
}
function suggeriments(p, convocats, ara, quants, porter) {
  const obj = objectiu(p, convocats, ara).ara;
  const banqueta = convocats.filter(id => !p.camp.includes(id)).map(id => ({ id, m: minutsDe(p, id, ara) })).sort((a, b) => a.m - b.m);
  const camp = p.camp.filter(id => id !== porter).map(id => ({ id, m: minutsDe(p, id, ara) })).sort((a, b) => b.m - a.m);
  const res = [];
  for (let k = 0; k < Math.min(quants || 3, banqueta.length, camp.length); k++) {
    const fora = camp[k], dins = banqueta[k];
    // només té sentit si qui surt porta clarament més minuts que qui entra (més de 2 minuts)
    if (fora.m - dins.m < 120000) break;
    res.push({ fora: fora.id, dins: dins.id, dif: fora.m - dins.m, sobre: fora.m - obj, sota: obj - dins.m });
  }
  return res;
}

// ------------------------------------------------------------------ posicions
// Línies del camp segons els jugadors de camp (sense el porter): futbol 7 -> 2-3-1, futbol 11 -> 4-4-2...
const FORMACIONS = { 1: [1], 2: [1, 1], 3: [1, 1, 1], 4: [2, 1, 1], 5: [2, 2, 1], 6: [2, 3, 1], 7: [3, 3, 1], 8: [3, 3, 2], 9: [3, 4, 2], 10: [4, 4, 2] };
function linies(k) {
  if (FORMACIONS[k]) return FORMACIONS[k].slice();
  const l = [Math.ceil(k * 0.4), 0, 0]; l[2] = Math.max(1, Math.floor(k * 0.2)); l[1] = k - l[0] - l[2];
  return l;
}
// quantes places hi ha de cada posició: {DEF, MIG, DAV}
function places(k) {
  const l = linies(k), noms = l.length === 1 ? ['MIG'] : l.length === 2 ? ['DEF', 'DAV'] : ['DEF', 'MIG', 'DAV'];
  const r = { DEF: 0, MIG: 0, DAV: 0 };
  l.forEach((n, i) => { r[noms[i]] += n; });
  return r;
}
// Reparteix les places entre els jugadors de camp.
//   previ: {id: pos} -> qui ja era al camp es queda on era (si encara hi ha lloc)
//   rota: true  -> cadascú va on menys ha jugat (comptes = minuts per posició, de la temporada i del pla)
//   rota: false -> cadascú a la seva posició habitual (pref), i la resta on quedi lloc
function assignaPosicions(camp, opc) {
  const o = opc || {}, lliures = places(camp.length), res = {};
  const pendents = [];
  for (const id of camp) {
    const p = o.previ && o.previ[id];
    if (p && p !== 'POR' && lliures[p] > 0) { res[id] = p; lliures[p]--; } else pendents.push(id);
  }
  const tipus = ['DEF', 'MIG', 'DAV'];
  if (o.rota) {
    // la parella (jugador, posició) on el jugador ha estat menys part del seu temps, una i altra vegada
    const c = id => (o.comptes && o.comptes[id]) || {};
    const tot = id => tipus.reduce((s, t) => s + (c(id)[t] || 0), 0);
    while (pendents.length) {
      let millor = null;
      for (const id of pendents) for (const t of tipus) {
        if (!lliures[t]) continue;
        const v = ((c(id)[t] || 0) + 1) / (tot(id) + 3);
        if (!millor || v < millor.v - 1e-9) millor = { id, t, v };
      }
      res[millor.id] = millor.t; lliures[millor.t]--; pendents.splice(pendents.indexOf(millor.id), 1);
    }
  } else {
    const resta = [];
    for (const id of pendents) {
      const t = o.pref && o.pref[id];
      if (t && lliures[t] > 0) { res[id] = t; lliures[t]--; } else resta.push(id);
    }
    for (const id of resta) { const t = tipus.find(x => lliures[x] > 0) || 'MIG'; res[id] = t; if (lliures[t]) lliures[t]--; }
  }
  return res;
}

// ------------------------------------------------------------------ pla de rotació
// Abans del partit: cada part es divideix en «blocs» iguals i, a cada bloc, juguen els qui porten menys minuts
// (si empaten, es queda qui ja era al camp: menys canvis). El porter no rota. Durant el partit es pot refer des d'ara
// amb els minuts reals (minuts0) i el camp d'ara (que es manté fins al final del bloc en joc).
// opc = { ids, porter, alCamp, parts, minutsPart, blocsPart, minuts0:{id:ms}, desDe:{part, ms}, campActual:[ids],
//         posicions: { rota, comptes:{id:{DEF,MIG,DAV}}, pref:{id:pos}, actual:{id:pos} } }
// -> [{ part, bloc, ini, fi (ms dins la part), camp:[ids], jugat, pos:{id:'POR'|'DEF'|'MIG'|'DAV'} }]
function planRotacio(opc) {
  const { ids, porter = null, alCamp, parts, minutsPart, blocsPart = 2 } = opc;
  const desDe = opc.desDe || { part: 1, ms: 0 };
  const acum = {};
  for (const id of ids) acum[id] = (opc.minuts0 && opc.minuts0[id]) || 0;
  const camps = ids.filter(id => id !== porter);
  const k = Math.max(0, Math.min(camps.length, alCamp - (porter && ids.includes(porter) ? 1 : 0)));
  const durPart = minutsPart * 60000, dur = durPart / blocsPart;
  let anterior = (opc.campActual || []).filter(id => ids.includes(id));
  const P = opc.posicions || {};
  const comptes = {};                       // minuts per posició: els de la temporada + els que dona aquest pla
  for (const id of ids) comptes[id] = { ...((P.comptes && P.comptes[id]) || {}) };
  let posAnt = P.actual || null, partAnt = desDe.part;
  const res = [];
  for (let part = 1; part <= parts; part++) {
    for (let b = 0; b < blocsPart; b++) {
      const ini = Math.round(b * dur), fi = Math.round((b + 1) * dur);
      if (part < desDe.part || (part === desDe.part && fi <= desDe.ms)) continue;
      const enCurs = part === desDe.part && ini < desDe.ms && desDe.ms > 0;
      let camp;
      if (enCurs) camp = anterior.slice();
      else {
        camp = camps.slice().sort((a, c) => (acum[a] - acum[c]) || (anterior.includes(c) - anterior.includes(a)) || (ids.indexOf(a) - ids.indexOf(c))).slice(0, k);
        if (porter && ids.includes(porter)) camp.unshift(porter);
      }
      const jugat = fi - (enCurs ? desDe.ms : ini);
      for (const id of camp) acum[id] = (acum[id] || 0) + jugat;
      // posicions: dins d'una part, qui continua es queda on era; a l'inici de cada part es tornen a repartir
      const fora = camp.filter(id => id !== porter);
      const pos = enCurs && P.actual ? { ...P.actual }
        : assignaPosicions(fora, { previ: partAnt === part ? posAnt : null, rota: P.rota, comptes, pref: P.pref || {} });
      if (porter && camp.includes(porter)) pos[porter] = 'POR';
      for (const id of camp) if (pos[id]) comptes[id][pos[id]] = (comptes[id][pos[id]] || 0) + jugat;
      res.push({ part, bloc: b, ini, fi, camp, jugat, pos });
      anterior = camp; posAnt = pos; partAnt = part;
    }
  }
  return res;
}
// el bloc del pla que toca ara (o null)
function blocActual(pla, p, ara) {
  const t = tempsPart(p, ara);
  return pla.find(b => b.part === p.part && t >= b.ini && t < b.fi) || pla.filter(b => b.part === p.part).pop() || null;
}
// canvis per passar del camp d'ara al del bloc: parelles {fora, dins}
function canvisPla(p, bloc) {
  if (!bloc) return [];
  const fora = p.camp.filter(id => !bloc.camp.includes(id)), dins = bloc.camp.filter(id => !p.camp.includes(id));
  return fora.slice(0, dins.length).map((f, i) => ({ fora: f, dins: dins[i] }));
}
// minuts que farà cadascú amb el pla (per ensenyar-lo abans d'acceptar-lo)
function minutsPla(pla, minuts0) {
  const m = { ...(minuts0 || {}) };
  for (const b of pla) for (const id of b.camp) m[id] = (m[id] || 0) + (b.jugat ?? b.fi - b.ini);
  return m;
}

// ------------------------------------------------------------------ temporada
// esdeveniments: [{tipus:'partit'|'entreno', convocats, assistencia:{id:'si'|'no'}, partit:{minuts, gols, parts, minutsPart, acabat}}]
function estadistiques(jugadors, esdeveniments) {
  const E = {};
  for (const j of jugadors) E[j.id] = { id: j.id, convocat: 0, jugats: 0, minuts: 0, possibles: 0, gols: 0, assist: 0, entrenos: 0, entrenosVinc: 0, pos: {}, grogues: 0, vermelles: 0 };
  for (const e of esdeveniments) {
    if (e.tipus === 'entreno') {
      const a = e.assistencia || {};
      if (!Object.keys(a).length) continue;
      for (const id in a) if (E[id]) { E[id].entrenos++; if (a[id] === 'si') E[id].entrenosVinc++; }
      continue;
    }
    const p = e.partit;
    if (!p || !p.comencat) continue;
    const durada = p.tempsTotal || p.parts * p.minutsPart * 60000;
    for (const id of e.convocats || []) {
      if (!E[id]) continue;
      E[id].convocat++; E[id].possibles += durada;
      const m = p.minuts[id] || 0;
      E[id].minuts += m;
      if (m > 0) E[id].jugats++;
    }
    for (const id in p.posMs || {}) {
      if (!E[id]) continue;
      for (const t in p.posMs[id]) E[id].pos[t] = (E[id].pos[t] || 0) + p.posMs[id][t];
    }
    for (const t of p.targetes || []) {
      if (!E[t.qui]) continue;
      if (t.color === 'groga') E[t.qui].grogues++;
      if (t.color === 'vermella' || t.segona) E[t.qui].vermelles++;
    }
    for (const g of p.gols || []) {
      if (g.rival) continue;
      if (g.qui && E[g.qui]) E[g.qui].gols++;
      if (g.assist && E[g.assist]) E[g.assist].assist++;
    }
  }
  return E;
}

const API = { nouPartit, liquida, engega, para, enMarxa, tempsPart, minutsDe, minutJoc, entra, surt, canvi, seguentPart, gol, targeta, marcador,
  objectiu, suggeriments, estadistiques, planRotacio, blocActual, canvisPla, minutsPla, linies, places, assignaPosicions };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
arrel.XFutbol = API;
})(typeof window !== 'undefined' ? window : globalThis);
