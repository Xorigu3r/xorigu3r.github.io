// XORIGUER PÀDEL · lògica (sense interfície): calendari d'americanes, mexicanes i lligues, classificació,
// nivell (tipus Elo, transparent) i marcador de partit (15-30-40, punt d'or, tie-break, super tie-break).
// Es prova amb Node: node proves/prova.mjs
'use strict';
(function (arrel) {

// ------------------------------------------------------------------ atzar (amb llavor, per poder repetir)
function atzar(llavor) {
  let s = (llavor >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
function barreja(a, r) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const clau = (a, b) => (a < b ? a + '|' + b : b + '|' + a);

// ------------------------------------------------------------------ americana
// Cada ronda: descansen els que menys han descansat; els altres es reparteixen en parelles i partits
// buscant que ningú repeteixi company (pesa molt) ni rival (pesa menys).
function pistesUtils(n, pistes) { return Math.max(0, Math.min(pistes || 99, Math.floor(n / 4))); }
function rondesRecomanades(n, pistes) {
  const c = pistesUtils(n, pistes);
  if (!c) return 0;
  if (n === 4) return 3;                        // 4 jugadors: les 3 combinacions possibles
  if (n % 4 === 0 && c * 4 === n) return n - 1; // tothom juga amb tothom un cop
  return Math.min(n, 12);
}

function americana(ids, opc) {
  opc = opc || {};
  const n = ids.length, c = pistesUtils(n, opc.pistes);
  const R = opc.rondes || rondesRecomanades(n, opc.pistes);
  if (!c || !R) return [];
  const r = atzar(opc.llavor || 12345);
  let millor = null, millorCost = Infinity;
  const intents = 400;   // tants com càpiguen al límit de temps
  const grup = opc.grup || null;
  // límit de temps: abans podia trigar 10 s (12 jugadors) o més d'un minut (24) i penjava l'app; ens quedem amb el millor trobat
  const fi = Date.now() + (opc.temps || 1200);
  if (grup) {
    const nA = ids.filter(i => grup[i] === 'A').length;
    if (nA * 2 !== n || n % 2) return [];
  }
  for (let t = 0; t < intents; t++) {
    const res = americanaUn(ids, c, R, r, grup, fi, millorCost);
    if (res.cost < millorCost) { millor = res.rondes; millorCost = res.cost; if (!res.cost) break; }
    if (Date.now() > fi) break;
  }
  return millor;
}

// opc.grup {id: 'A'|'B'}: americana mixta, les parelles sempre són una persona de cada grup
function americanaUn(ids, c, R, r, grup, fi, limit) {
  const comp = new Map(), riv = new Map(), desc = new Map(ids.map(i => [i, 0]));
  const quants = (m, k) => m.get(k) || 0;
  const rondes = [];
  let total = 0;
  for (let ro = 0; ro < R; ro++) {
    // qui descansa: menys descansos fins ara (i, a igualtat, a l'atzar)
    let descansen, juguen;
    if (grup) {
      const d = (ids.length - 4 * c) / 2;
      const [A, B] = ['A', 'B'].map(g => barreja(ids.filter(i => grup[i] === g), r).sort((a, b) => desc.get(a) - desc.get(b)));
      descansen = [...A.slice(0, d), ...B.slice(0, d)];
      const jA = A.slice(d), jB = B.slice(d);
      juguen = jA.flatMap((a, i) => [a, jB[i]]);  // A, B, A, B...: cada parella (posicions 2k, 2k+1) és mixta
    } else {
      const ordre = barreja(ids, r).sort((a, b) => desc.get(a) - desc.get(b));
      descansen = ordre.slice(0, ids.length - 4 * c);
      juguen = ordre.slice(ids.length - 4 * c);
    }
    descansen.forEach(i => desc.set(i, desc.get(i) + 1));
    // cost d'un partit (posicions k..k+3) i de tota la ronda
    const costP = (p, k) => {
      const [a, b, x, y] = [p[k], p[k + 1], p[k + 2], p[k + 3]];
      return 1000 * (quants(comp, clau(a, b)) ** 2 + quants(comp, clau(x, y)) ** 2)   // repetir company és el pitjor
        + 10 * (quants(riv, clau(a, x)) ** 2 + quants(riv, clau(a, y)) ** 2 + quants(riv, clau(b, x)) ** 2 + quants(riv, clau(b, y)) ** 2);
    };
    const cost = p => { let s = 0; for (let k = 0; k < p.length; k += 4) s += costP(p, k); return s; };
    let best = juguen, bc = Infinity;
    const barrejaJ = () => {
      if (!grup) return barreja(juguen, r);
      const A = barreja(juguen.filter((_, i) => i % 2 === 0), r), B = barreja(juguen.filter((_, i) => i % 2 === 1), r);
      return A.flatMap((a, i) => [a, B[i]]);
    };
    for (let k = 0; k < 160; k++) {
      let p = barrejaJ(), pc = cost(p);
      // millora local: intercanvia dos jugadors mentre baixi el cost
      for (let millora = true, voltes = 0; millora && voltes < 6; voltes++) {
        millora = false;
        for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) {
          if ((i >> 1) === (j >> 1)) continue;
          if (grup && (i % 2) !== (j % 2)) continue;   // a la mixta només es canvien persones del mateix grup
          // només canvien els dos partits on són i i j (o un de sol)
          const mi = i - i % 4, mj = j - j % 4;
          const abans = costP(p, mi) + (mi !== mj ? costP(p, mj) : 0);
          [p[i], p[j]] = [p[j], p[i]];
          const nc = pc - abans + costP(p, mi) + (mi !== mj ? costP(p, mj) : 0);
          if (nc < pc) { pc = nc; millora = true; } else [p[i], p[j]] = [p[j], p[i]];
        }
      }
      if (pc < bc) { bc = pc; best = p.slice(); if (!pc) break; }
      if (k >= (p.length > 20 ? 1 : 7) && Date.now() > (fi || Infinity)) break;
    }
    total += bc;
    if (total >= (limit ?? Infinity)) return { rondes: null, cost: Infinity };   // ja és pitjor que el millor intent: plega
    const partits = [];
    for (let k = 0; k < best.length; k += 4) {
      const [a, b, x, y] = [best[k], best[k + 1], best[k + 2], best[k + 3]];
      comp.set(clau(a, b), quants(comp, clau(a, b)) + 1); comp.set(clau(x, y), quants(comp, clau(x, y)) + 1);
      for (const [u, v] of [[a, x], [a, y], [b, x], [b, y]]) riv.set(clau(u, v), quants(riv, clau(u, v)) + 1);
      partits.push({ pista: k / 4 + 1, a: [a, b], b: [x, y], pa: null, pb: null });
    }
    rondes.push({ partits, descansen });
  }
  // es valora també que els descansos estiguin repartits
  const d = [...desc.values()];
  total += 50 * (Math.max(...d) - Math.min(...d));
  return { rondes, cost: total };
}

// ------------------------------------------------------------------ mexicana
// La primera ronda es fa per nivell (o a l'atzar); les següents, per la classificació: de 4 en 4, 1r i 4t contra 2n i 3r.
function mexicanaRonda(ids, opc, rondesFetes, nivells) {
  opc = opc || {};
  const c = pistesUtils(ids.length, opc.pistes);
  if (!c) return null;
  rondesFetes = rondesFetes.filter(ro => !ro.fase);
  const r = atzar((opc.llavor || 777) + rondesFetes.length * 101);
  const desc = new Map(ids.map(i => [i, 0]));
  rondesFetes.forEach(ro => ro.descansen.forEach(i => { if (desc.has(i)) desc.set(i, desc.get(i) + 1); }));
  let ordre;
  if (!rondesFetes.length) {
    ordre = nivells ? barreja(ids, r).sort((a, b) => (nivells[b] || 0) - (nivells[a] || 0)) : barreja(ids, r);
  } else {
    const cl = classificacio(ids, rondesFetes, 'individual');
    ordre = cl.map(f => f.id);
  }
  // descansen els que menys han descansat (a igualtat, els de més avall de la classificació)
  const perDesc = ordre.map((id, i) => ({ id, i })).sort((a, b) => desc.get(a.id) - desc.get(b.id) || b.i - a.i);
  const nDesc = ids.length - 4 * c;
  const descansen = perDesc.slice(0, nDesc).map(o => o.id);
  const juguen = ordre.filter(id => !descansen.includes(id));
  const partits = [];
  for (let k = 0; k < juguen.length; k += 4) {
    const [p1, p2, p3, p4] = juguen.slice(k, k + 4);
    partits.push({ pista: k / 4 + 1, a: [p1, p4], b: [p2, p3], pa: null, pb: null });
  }
  return { partits, descansen };
}

// ------------------------------------------------------------------ rei de la pista
// Els guanyadors pugen una pista i els perdedors en baixen una (a la 1a es queden els guanyadors i a l'última els perdedors).
// A cada pista arriben dues parelles i es barregen: cadascú juga amb un de l'altra parella.
// Els qui descansaven entren per la pista de baix i descansen els de baix que menys han descansat.
function reiRonda(ids, opc, rondesFetes, nivells) {
  opc = opc || {};
  rondesFetes = rondesFetes.filter(ro => !ro.fase);
  if (!rondesFetes.length) return mexicanaRonda(ids, opc, [], nivells);
  const c = pistesUtils(ids.length, opc.pistes);
  if (!c) return null;
  const actiu = new Set(ids);
  const desc = new Map(ids.map(i => [i, 0]));
  rondesFetes.forEach(ro => ro.descansen.forEach(i => { if (desc.has(i)) desc.set(i, desc.get(i) + 1); }));
  const ant = rondesFetes[rondesFetes.length - 1];
  const pistes = ant.partits.slice().sort((x, y) => x.pista - y.pista);
  const grups = pistes.map(() => []);
  pistes.forEach((p, k) => {
    const guanyaB = +p.pb > +p.pa;
    const g = guanyaB ? p.b : p.a, q = guanyaB ? p.a : p.b;
    grups[Math.max(0, k - 1)].push(g);
    grups[Math.min(pistes.length - 1, k + 1)].push(q);
  });
  const cua = [];
  const posa = id => { if (actiu.has(id) && !cua.includes(id)) cua.push(id); };
  grups.forEach(([X, Y]) => [X[0], Y[0], X[1], Y[1]].forEach(posa));
  ant.descansen.forEach(posa);
  ids.forEach(posa);                              // els qui s'hi han afegit a mig torneig
  const nDesc = cua.length - 4 * c;
  const cua2 = cua.map((id, i) => ({ id, i }));
  const cand = cua2.slice(-Math.min(cua.length, 4 + nDesc)).sort((a, b) => desc.get(a.id) - desc.get(b.id) || b.i - a.i);
  const descansen = cand.slice(0, Math.max(0, nDesc)).map(o => o.id);
  const juguen = cua.filter(id => !descansen.includes(id));
  const partits = [];
  for (let k = 0; k + 3 < juguen.length && partits.length < c; k += 4) {
    const [p1, p2, p3, p4] = juguen.slice(k, k + 4);
    partits.push({ pista: k / 4 + 1, a: [p1, p2], b: [p3, p4], pa: null, pb: null });
  }
  return { partits, descansen };
}

// ------------------------------------------------------------------ fase final
// ordre: la classificació (ids o, a la lliga, parelles [x,y]). Individual: 1r i 4t contra 2n i 3r.
// Parelles: semifinals 1a-4a i 2a-3a (amb 4 o més) o final directa entre les dues primeres.
function faseFinal(ordre, mode) {
  const nou = (pista, a, b) => ({ pista, a: a.slice(), b: b.slice(), pa: null, pb: null });
  if (mode === 'parelles') {
    if (ordre.length >= 4) return { fase: 'semis', partits: [nou(1, ordre[0], ordre[3]), nou(2, ordre[1], ordre[2])], descansen: [] };
    if (ordre.length >= 2) return { fase: 'final', partits: [nou(1, ordre[0], ordre[1])], descansen: [] };
    return null;
  }
  if (ordre.length < 4) return null;
  const [p1, p2, p3, p4] = ordre;
  return { fase: 'final', partits: [nou(1, [p1, p4], [p2, p3])], descansen: [] };
}
const guanyadorPartit = p => (p.pa === null || p.pb === null || p.pa === '' || p.pb === '' || +p.pa === +p.pb ? null : +p.pa > +p.pb ? p.a : p.b);
function finalDeSemis(semis) {
  const [x, y] = semis.partits.map(guanyadorPartit);
  if (!x || !y) return null;
  return { fase: 'final', partits: [{ pista: 1, a: x.slice(), b: y.slice(), pa: null, pb: null }], descansen: [] };
}

// ------------------------------------------------------------------ parelles fixes (lliga de tots contra tots)
function lliga(parelles, opc) {
  opc = opc || {};
  const P = parelles.map((p, i) => i);
  if (P.length % 2) P.push(-1);                 // -1 = descansa
  const m = P.length, voltes = [];
  let roda = P.slice();
  for (let ro = 0; ro < m - 1; ro++) {
    const parts = [], desc = [];
    for (let k = 0; k < m / 2; k++) {
      const x = roda[k], y = roda[m - 1 - k];
      if (x < 0 || y < 0) desc.push(x < 0 ? y : x);
      else parts.push(ro % 2 ? [y, x] : [x, y]);
    }
    voltes.push({ parts, desc });
    roda = [roda[0], roda[m - 1], ...roda.slice(1, m - 1)];
  }
  // si hi ha més partits que pistes, una volta es fa en diverses rondes
  const c = Math.max(1, opc.pistes || 99), rondes = [];
  for (const v of voltes) {
    for (let k = 0; k < v.parts.length; k += c) {
      const tros = v.parts.slice(k, k + c);
      const juguen = new Set(tros.flat());
      rondes.push({
        partits: tros.map(([x, y], i) => ({ pista: i + 1, a: parelles[x].slice(), b: parelles[y].slice(), pa: null, pb: null })),
        descansen: parelles.map((p, i) => i).filter(i => !juguen.has(i)).flatMap(i => parelles[i]),
      });
    }
  }
  return rondes;
}

// ------------------------------------------------------------------ classificació
// mode 'individual': cada jugador suma els punts de la seva parella. mode 'parelles': per parella.
// opc.perPartit: ordena per mitjana de punts per partit (quan uns han jugat menys partits que els altres)
function classificacio(ids, rondes, mode, parelles, opc) {
  const files = new Map();
  const unitat = mode === 'parelles' ? parelles.map(p => p.join('+')) : ids.slice();
  unitat.forEach(id => files.set(id, { id, pj: 0, pg: 0, pe: 0, pp: 0, punts: 0, contra: 0 }));
  const de = equip => (mode === 'parelles' ? [equip.join('+')] : equip);
  for (const ro of rondes) if (!ro.fase) for (const p of ro.partits) {
    if (p.pa === null || p.pb === null || p.pa === '' || p.pb === '') continue;
    const pa = +p.pa, pb = +p.pb;
    for (const [eq, f, c] of [[p.a, pa, pb], [p.b, pb, pa]]) for (const id of de(eq)) {
      const fl = files.get(id);
      if (!fl) continue;
      fl.pj++; fl.punts += f; fl.contra += c;
      if (f > c) fl.pg++; else if (f === c) fl.pe++; else fl.pp++;
    }
  }
  const l = [...files.values()];
  l.forEach(f => { f.mitjana = f.pj ? f.punts / f.pj : 0; });
  const perPartit = opc && opc.perPartit;
  return l.sort((a, b) => (perPartit ? b.mitjana - a.mitjana : 0) || b.punts - a.punts || (b.punts - b.contra) - (a.punts - a.contra) || b.pg - a.pg || String(a.id).localeCompare(String(b.id)));
}

// ------------------------------------------------------------------ descansos: quants partits farà cadascú
// En R rondes amb c pistes i n jugadors, descansen n-4c per ronda. Si el total no es pot repartir igual,
// uns quants faran un partit menys. Retorna {menys: quants en faran un menys, partitsMax, igual: rondes properes on surt igual}.
function repartiment(n, c, R) {
  const d = n - 4 * c;
  if (d <= 0 || !R) return { menys: 0, partitsMax: R, igual: [] };
  const tot = R * d, resta = tot % n;
  const menys = resta ? resta : 0;
  const partitsMax = R - Math.floor(tot / n);
  const igual = [];
  for (let r = 1; r <= R + n; r++) if ((r * d) % n === 0 && r !== R) igual.push(r);
  igual.sort((x, y) => Math.abs(x - R) - Math.abs(y - R));
  return { menys, partitsMax, igual: igual.slice(0, 2).sort((x, y) => x - y) };
}

// ------------------------------------------------------------------ parelles equilibrades per a un partit de 4
// elo: {id: punts Elo}. Retorna les 3 maneres de fer parelles, de la més igualada a la menys, amb la probabilitat de guanyar de la parella a.
function parellesEquilibrades(ids, elo) {
  const [w, x, y, z] = ids;
  const v = id => elo[id] ?? nivellAElo(3);
  return [[[w, x], [y, z]], [[w, y], [x, z]], [[w, z], [x, y]]].map(([a, b]) => {
    const pa = esperat((v(a[0]) + v(a[1])) / 2, (v(b[0]) + v(b[1])) / 2);
    // la parella amb més opcions, a l'esquerra
    return pa >= 0.5 ? { a, b, pa } : { a: b, b: a, pa: 1 - pa };
  }).sort((p, q) => p.pa - q.pa);
}

// ------------------------------------------------------------------ simulador: quant canviaria el nivell (escala 1-7)
// pj: partits jugats de cadascú (els 10 primers compten més). Retorna {pa, siA:{id: canvi}, siB:{id: canvi}}
function simulaPartit(a, b, elo, pj) {
  const v = id => elo[id] ?? nivellAElo(3);
  const ea = esperat((v(a[0]) + v(a[1])) / 2, (v(b[0]) + v(b[1])) / 2);
  const K = id => ((pj && pj[id]) || 0) < 10 ? 32 : 20;
  const siA = {}, siB = {};
  for (const id of a) { siA[id] = K(id) * (1 - ea) / 200; siB[id] = -K(id) * ea / 200; }
  for (const id of b) { siA[id] = -K(id) * (1 - ea) / 200; siB[id] = K(id) * ea / 200; }
  return { pa: ea, siA, siB };
}

// ------------------------------------------------------------------ estadístiques (a partir dels partits del nivell)
// partits: [{a, b, fa, data}]. Guanya a si fa > 0,5. Retorna per jugador: pj, pg, pp, ratxa (+n seguides guanyades, −n perdudes), millorRatxa
function estadistiques(ids, partits) {
  const st = {};
  ids.forEach(id => { st[id] = { id, pj: 0, pg: 0, pp: 0, ratxa: 0, millorRatxa: 0 }; });
  const ord = partits.slice().sort((x, y) => (x.data || 0) - (y.data || 0) || (x.ordre || 0) - (y.ordre || 0));
  for (const p of ord) for (const [eq, f] of [[p.a, p.fa], [p.b, 1 - p.fa]]) for (const id of eq) {
    const s = st[id]; if (!s) continue;
    s.pj++;
    if (f > 0.5) { s.pg++; s.ratxa = s.ratxa > 0 ? s.ratxa + 1 : 1; s.millorRatxa = Math.max(s.millorRatxa, s.ratxa); }
    else if (f < 0.5) { s.pp++; s.ratxa = s.ratxa < 0 ? s.ratxa - 1 : -1; }
  }
  return ids.map(id => st[id]);
}
// x i y: com els va quan juguen l'un contra l'altre i quan juguen junts
function caraACara(x, y, partits) {
  const r = { contra: { pj: 0, gx: 0, gy: 0 }, junts: { pj: 0, pg: 0 } };
  for (const p of partits) {
    const ax = p.a.includes(x), bx = p.b.includes(x), ay = p.a.includes(y), by = p.b.includes(y);
    if (!(ax || bx) || !(ay || by)) continue;
    const fx = ax ? p.fa : 1 - p.fa;
    if ((ax && ay) || (bx && by)) { r.junts.pj++; if (fx > 0.5) r.junts.pg++; }
    else { r.contra.pj++; if (fx > 0.5) r.contra.gx++; else if (fx < 0.5) r.contra.gy++; }
  }
  return r;
}

// ------------------------------------------------------------------ resultat escrit a mà («6-4 3-6 10-8»)
// Retorna {sets:[[a,b]...], guanya:'a'|'b'|null}. Guanya qui té més sets (o, si empaten, més jocs).
function llegeixResultat(text) {
  const sets = [];
  const re = /(\d{1,2})\s*[-–:\/]\s*(\d{1,2})/g;
  for (let m; (m = re.exec(String(text || '')));) sets.push([+m[1], +m[2]]);
  if (!sets.length) return { sets, guanya: null };
  let sa = 0, sb = 0, ja = 0, jb = 0;
  for (const [a, b] of sets) { if (a > b) sa++; else if (b > a) sb++; ja += a; jb += b; }
  const guanya = sa !== sb ? (sa > sb ? 'a' : 'b') : ja !== jb ? (ja > jb ? 'a' : 'b') : null;
  return { sets, guanya };
}

// ------------------------------------------------------------------ nivell (Elo amb escala de pàdel 1-7)
// nivell = (punts - 400) / 200  ->  1000 punts = nivell 3. Equip = mitjana dels dos.
// esperat = 1 / (1 + 10^((rival - nosaltres) / 400)). Fet = proporció de punts (o 1/0 si és a sets).
// canvi = K × (fet - esperat). K = 32 els 10 primers partits del jugador, 20 després.
const nivellAElo = n => 400 + 200 * n;
const eloANivell = e => (e - 400) / 200;
function esperat(ra, rb) { return 1 / (1 + Math.pow(10, (rb - ra) / 400)); }

// partits: [{id, data, a:[id,id], b:[id,id], fa, fb}] amb fa+fb = 1 (fa = el que ha fet la parella a)
function calculaNivells(jugadors, partits) {
  const elo = new Map(), pj = new Map(), pg = new Map(), hist = new Map();
  jugadors.forEach(j => { elo.set(j.id, nivellAElo(j.nivellInicial ?? 3)); pj.set(j.id, 0); pg.set(j.id, 0); hist.set(j.id, []); });
  const detalls = [];
  const ordenats = partits.slice().sort((x, y) => (x.data || 0) - (y.data || 0) || (x.ordre || 0) - (y.ordre || 0));
  for (const p of ordenats) {
    if (![...p.a, ...p.b].every(id => elo.has(id))) continue;
    const ra = (elo.get(p.a[0]) + elo.get(p.a[1])) / 2, rb = (elo.get(p.b[0]) + elo.get(p.b[1])) / 2;
    const ea = esperat(ra, rb);
    const canvis = {};
    for (const [eq, e, f] of [[p.a, ea, p.fa], [p.b, 1 - ea, 1 - p.fa]]) for (const id of eq) {
      const K = pj.get(id) < 10 ? 32 : 20;
      const d = K * (f - e);
      canvis[id] = d;
    }
    for (const id in canvis) {
      elo.set(id, elo.get(id) + canvis[id]);
      pj.set(id, pj.get(id) + 1);
      const guanya = p.a.includes(id) ? p.fa > 0.5 : p.fa < 0.5;
      if (guanya) pg.set(id, pg.get(id) + 1);
      hist.get(id).push({ partit: p.id, d: canvis[id], elo: elo.get(id) });
    }
    detalls.push({ ...p, ra, rb, ea, canvis });
  }
  const res = {};
  for (const j of jugadors) res[j.id] = { elo: elo.get(j.id), nivell: eloANivell(elo.get(j.id)), pj: pj.get(j.id), pg: pg.get(j.id), hist: hist.get(j.id) };
  return { jugadors: res, partits: detalls };
}

// ------------------------------------------------------------------ marcador
// estat: { opc:{sets:1|3, puntOr, superTB}, sets:[{a,b,tb?,stb?}...], jocs:[a,b], punts:[a,b], tb:bool, serveix:0|1, acabat:null|0|1 }
function nouMarcador(opc) {
  return { opc: { sets: 3, puntOr: true, superTB: true, ...opc }, sets: [], jocs: [0, 0], punts: [0, 0], tb: false, serveix: 0, primerTB: 0, acabat: null };
}
const PUNTS = ['0', '15', '30', '40'];
function setsGuanyats(m) {
  const g = [0, 0];
  m.sets.forEach(s => { if (s.a > s.b) g[0]++; else g[1]++; });
  return g;
}
function esSuperTB(m) {
  const g = setsGuanyats(m), cal = Math.ceil(m.opc.sets / 2);
  return m.opc.sets > 1 && m.opc.superTB && g[0] === cal - 1 && g[1] === cal - 1;
}
function textPunts(m, k) {
  if (m.tb || esSuperTB(m)) return String(m.punts[k]);
  const [a, b] = m.punts, jo = k ? b : a, ell = k ? a : b;
  if (jo >= 3 && ell >= 3) {
    if (m.opc.puntOr) return '40';
    if (jo === ell) return '40';
    return jo > ell ? 'AD' : '40';
  }
  return PUNTS[Math.min(jo, 3)];
}
function puntOrEnJoc(m) {
  return m.opc.puntOr && !m.tb && !esSuperTB(m) && m.punts[0] === 3 && m.punts[1] === 3;
}
function punt(m0, k) {
  const m = JSON.parse(JSON.stringify(m0));
  if (m.acabat !== null) return m;
  const o = 1 - k;
  m.punts[k]++;
  const stb = esSuperTB(m);
  if (m.tb || stb) {
    const fins = stb ? 10 : 7;
    // servei al tie-break: canvia després del primer punt i després cada dos
    const tot = m.punts[0] + m.punts[1];
    if (tot % 2 === 1) m.serveix = 1 - m.serveix;
    if (m.punts[k] >= fins && m.punts[k] - m.punts[o] >= 2) {
      if (stb) {
        m.sets.push({ a: k ? 0 : 1, b: k ? 1 : 0, stb: [m.punts[0], m.punts[1]] });
      } else {
        m.jocs[k]++;
        m.sets.push({ a: m.jocs[0], b: m.jocs[1], tb: Math.min(m.punts[0], m.punts[1]) });
      }
      m.serveix = 1 - m.primerTB;
      tancaSet(m);
    }
    return m;
  }
  const [a, b] = m.punts, jo = k ? b : a, ell = k ? a : b;
  const guanyaJoc = m.opc.puntOr ? jo >= 4 : jo >= 4 && jo - ell >= 2;
  if (guanyaJoc) {
    m.punts = [0, 0];
    m.jocs[k]++;
    m.serveix = 1 - m.serveix;
    const [ja, jb] = m.jocs, mx = Math.max(ja, jb), mn = Math.min(ja, jb);
    if ((mx >= 6 && mx - mn >= 2) || mx === 7) {
      m.sets.push({ a: ja, b: jb });
      tancaSet(m);
    } else if (ja === 6 && jb === 6) {
      m.tb = true; m.primerTB = m.serveix;
    }
  } else if (!m.opc.puntOr && jo === 4 && ell === 4) {
    m.punts = [3, 3];                            // iguals: torna a 40-40
  }
  return m;
}
function tancaSet(m) {
  m.jocs = [0, 0]; m.punts = [0, 0]; m.tb = false; m.primerTB = m.serveix;
  const g = setsGuanyats(m), cal = Math.ceil(m.opc.sets / 2);
  if (g[0] >= cal) m.acabat = 0; else if (g[1] >= cal) m.acabat = 1;
}
function textResultat(m) {
  return m.sets.map(s => (s.stb ? `[${s.stb[0]}-${s.stb[1]}]` : `${s.a}-${s.b}` + (s.tb !== undefined ? `(${s.tb})` : ''))).join(' ');
}
// canvi de camp: als jocs senars de cada set (comptant el tie-break com a un joc) i, dins d'un tie-break, cada 6 punts
const jocsJugats = m => m.sets.reduce((s, x) => s + (x.stb ? 1 : x.a + x.b), 0) + m.jocs[0] + m.jocs[1];
function canviCamp(m0, m1) {
  if (m1.acabat !== null) return false;
  if (m1.sets.length === m0.sets.length && (m0.tb || esSuperTB(m0)) && (m1.tb || esSuperTB(m1))) {
    const t = m1.punts[0] + m1.punts[1];
    return t > 0 && t % 6 === 0;
  }
  const g1 = jocsJugats(m1);
  return g1 > jocsJugats(m0) && g1 % 2 === 1;
}
// què ha passat entre dos estats del marcador (per cantar-ho): 'partit' | 'set' | 'joc' | 'punt'
function quePassa(m0, m1) {
  if (m1.acabat !== null && m0.acabat === null) return 'partit';
  if (m1.sets.length > m0.sets.length) return 'set';
  if (m1.jocs[0] + m1.jocs[1] > m0.jocs[0] + m0.jocs[1]) return 'joc';
  return 'punt';
}

// proporció per al nivell: un partit a sets compta com a victòria (1) o derrota (0)
function fetMarcador(m) { return m.acabat === 0 ? 1 : m.acabat === 1 ? 0 : 0.5; }

// ================================================================== CLUB (socis, quotes, activitats)
const diaISO = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const dataDe = (dia, hora) => { const [a, m, d] = dia.split('-').map(Number); const [h, mi] = (hora || '00:00').split(':').map(Number); return new Date(a, m - 1, d, h || 0, mi || 0); };
// temporada d'una data: si comença al gener és l'any («2026»); si no, «2026-27» (de mesInici a mesInici-1)
function temporadaDe(data, mesInici) {
  const d = data instanceof Date ? data : new Date(data), mi = mesInici || 9;
  if (mi === 1) return String(d.getFullYear());
  const a = d.getMonth() + 1 >= mi ? d.getFullYear() : d.getFullYear() - 1;
  return a + '-' + String((a + 1) % 100).padStart(2, '0');
}
const quotaPagada = (j, temporada) => !!(j && j.soci && j.soci.quotes && j.soci.quotes[temporada]);
// resum de quotes dels socis actius: pagats, pendents i diners
function resumQuotes(jugadors, temporada, import_) {
  const socis = jugadors.filter(j => j.soci && !j.soci.baixa);
  const pagats = socis.filter(j => quotaPagada(j, temporada));
  const imp = +import_ || 0;
  const cobrat = pagats.reduce((s, j) => { const q = j.soci.quotes[temporada]; return s + (typeof q.import === 'number' && Number.isFinite(q.import) ? q.import : imp); }, 0);   // 0 € (soci exempt) és 0
  return { socis: socis.length, pagats: pagats.length, pendents: socis.length - pagats.length,
    cobrat, pendent: (socis.length - pagats.length) * imp, llistaPendents: socis.filter(j => !quotaPagada(j, temporada)).map(j => j.id) };
}
// dies d'una activitat entre dos dies (inclosos): un sol dia o cada setmana (fins a «finsDia» si n'hi ha), sense els dies anul·lats
function diesActivitat(a, des, fins) {
  if (!a.setmanal) return a.dia >= des && a.dia <= fins && !(a.anullats || []).includes(a.dia) ? [a.dia] : [];
  const out = [], fi = a.fins && a.fins < fins ? a.fins : fins;
  const d = dataDe(a.dia > des ? a.dia : des);
  if (a.dia <= des) { const w = dataDe(a.dia).getDay(); while (d.getDay() !== w) d.setDate(d.getDate() + 1); }
  for (let k = 0; k < 400; k++, d.setDate(d.getDate() + 7)) {
    const s = diaISO(d);
    if (s > fi) break;
    if (!(a.anullats || []).includes(s)) out.push(s);
  }
  return out;
}
// properes activitats: [{ a, dia }] ordenades per dia i hora
function properes(activitats, avui, dies, max) {
  const des = diaISO(avui || new Date()), f = new Date(dataDe(des)); f.setDate(f.getDate() + (dies || 60));
  const l = [];
  for (const a of activitats) for (const dia of diesActivitat(a, des, diaISO(f))) l.push({ a, dia });
  l.sort((x, y) => (x.dia + (x.a.hora || '')).localeCompare(y.dia + (y.a.hora || '')));
  return max ? l.slice(0, max) : l;
}
// assistència: qui ha vingut més a les activitats (per a la temporada o sempre)
// només els dies que ja han passat (fins a «fins», inclòs) i que no s'han anul·lat
function assistencia(activitats, ids, fins) {
  const n = Object.fromEntries(ids.map(id => [id, 0]));
  for (const a of activitats) for (const dia in a.apuntats || {}) {
    if ((fins && dia > fins) || (a.anullats || []).includes(dia)) continue;
    for (const id of a.apuntats[dia]) if (id in n) n[id]++;
  }
  return n;
}
// CSV amb «;» (com l'Excel en català) i protegit contra fórmules
function csv(files) {
  return '\uFEFF' + files.map(f => f.map(v => {
    const s = v === null || v === undefined ? '' : String(v);
    const t = /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
    return /[;"\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  }).join(';')).join('\r\n') + '\r\n';
}
function llegeixCsv(text) {
  const s = String(text || '').replace(/^\uFEFF/, '');
  // separador: ; o , segons quin surt més a la primera línia, sense comptar el que és entre cometes
  const l0 = s.split('\n')[0].replace(/"[^"]*"/g, '');
  const sep = (l0.match(/;/g) || []).length >= (l0.match(/,/g) || []).length ? ';' : ',';
  const files = []; let f = [], c = '', q = false, inici = true;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === '"') { if (s[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; continue; }
    if (ch === '"' && inici) { q = true; inici = false; continue; }   // una cometa només obre camp a l'inici
    if (ch === sep) { f.push(c); c = ''; inici = true; }
    else if (ch === '\n') { f.push(c.replace(/\r$/, '')); files.push(f); f = []; c = ''; inici = true; }
    else { c += ch; if (ch !== ' ' && ch !== '\t') inici = false; }
  }
  if (c || f.length) { f.push(c.replace(/\r$/, '')); files.push(f); }
  return files.filter(r => r.some(x => x.trim()));
}
// calendari .ics de les activitats del club (les setmanals amb RRULE)
const icsText = t => String(t || '').replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/([,;])/g, '\\$1');
const icsData = d => d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + 'T' + String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0') + '00';
function plega(l) {
  const b = new TextEncoder().encode(l);
  if (b.length <= 75) return l;
  const out = []; let i = 0, primer = true;
  while (i < b.length) {
    let n = primer ? 75 : 74;
    while (i + n < b.length && (b[i + n] & 0xC0) === 0x80) n--;
    out.push((primer ? '' : ' ') + new TextDecoder().decode(b.slice(i, i + n)));
    i += n; primer = false;
  }
  return out.join('\r\n');
}
function icsClub(nomCal, activitats) {
  const ara = icsData(new Date());
  const lin = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Xoriguer//Padel Club//CA', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + icsText(nomCal)];
  for (const a of activitats) {
    const ini = dataDe(a.dia, a.hora || '19:00'), fi = new Date(ini.getTime() + (a.minuts || 90) * 60000);
    lin.push('BEGIN:VEVENT', 'UID:' + a.id + '@padel.xoriguer.dev', 'DTSTAMP:' + ara, 'DTSTART:' + icsData(ini), 'DTEND:' + icsData(fi), 'SUMMARY:' + icsText(a.titol));
    if (a.setmanal) lin.push('RRULE:FREQ=WEEKLY' + (a.fins ? ';UNTIL=' + a.fins.replace(/-/g, '') + 'T235959' : ''));
    for (const x of a.anullats || []) lin.push('EXDATE:' + icsData(dataDe(x, a.hora || '19:00')));
    if (a.lloc) lin.push('LOCATION:' + icsText(a.lloc));
    if (a.nota) lin.push('DESCRIPTION:' + icsText(a.nota));
    lin.push('END:VEVENT');
  }
  lin.push('END:VCALENDAR');
  // cap salt de línia de veritat dins d'una línia (un id, «fins» o un \r sol d'una còpia afegirien camps)
  return lin.map(l => plega(l.replace(/[\r\n]+/g, ' '))).join('\r\n') + '\r\n';
}

const API = {
  diaISO, dataDe, temporadaDe, quotaPagada, resumQuotes, diesActivitat, properes, assistencia, csv, llegeixCsv, icsClub,
  atzar, barreja, americana, rondesRecomanades, pistesUtils, mexicanaRonda, reiRonda, lliga, classificacio, repartiment,
  faseFinal, finalDeSemis, guanyadorPartit,
  calculaNivells, nivellAElo, eloANivell, esperat, parellesEquilibrades, llegeixResultat, simulaPartit, estadistiques, caraACara,
  nouMarcador, punt, textPunts, puntOrEnJoc, setsGuanyats, esSuperTB, textResultat, fetMarcador, canviCamp, quePassa,
};
if (typeof module !== 'undefined' && module.exports) module.exports = API;
arrel.XPadel = API;
})(typeof window !== 'undefined' ? window : globalThis);
