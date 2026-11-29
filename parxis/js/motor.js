/* Xoriguer Parxís · motor del joc (regles + IA). Sense DOM: es fa servir al navegador i a les proves de Node.
   Tauler de 68 caselles (1..68), 12 segurs, passadís de 7 caselles i meta.
   Colors (sentit antihorari): 0 groc, 1 blau, 2 vermell, 3 verd. Parelles: groc+vermell contra blau+verd (c % 2).
   Fitxa: d = -1 a casa, 0..63 al voltant (0 = la casella de sortida), 64..70 passadís, 71 meta. */
(function (root) {
  'use strict';
  const RING = 68, LAST = 63, META = 71;
  const EXIT = c => 5 + 17 * c;
  const ENTRY = c => c ? 17 * c : 68;
  const SAFE = new Set([5, 12, 17, 22, 29, 34, 39, 46, 51, 56, 63, 68]);
  const ringSq = (c, d) => (d < 0 || d > LAST) ? 0 : ((EXIT(c) - 1 + d) % RING) + 1;

  // ---------- atzar just: crypto (sense cap trampa ni «ajuda» a ningú) ----------
  let RNG = null;
  function die() {
    if (RNG) return 1 + Math.floor(RNG() * 6);
    const c = root.crypto || (typeof require === 'function' ? require('crypto').webcrypto : null);
    const b = new Uint8Array(1);
    for (;;) { c.getRandomValues(b); if (b[0] < 252) return 1 + (b[0] % 6); }   // sense biaix (252 = 6 × 42)
  }
  function setRng(f) { RNG = f; }

  const DEF = {
    daus: 1,          // 1 o 2 daus
    fitxes: 4,        // fitxes per color (2, 3 o 4)
    fora: false,      // comença amb una fitxa a la sortida
    set7: true,       // amb totes les fitxes fora de casa, el 6 compta 7
    tres6: true,      // tres sisos seguits: l'última fitxa moguda torna a casa
    barrera: true,    // amb un 6 s'ha d'obrir la barrera
    b20: 20,          // compte en menjar (0 = res)
    b10: 10,          // compte en arribar a la meta (0 = res)
    parelles: false,  // groc+vermell contra blau+verd
    menjaCompany: false,
    exacte: true      // a la meta s'hi entra amb el número exacte (sempre)
  };

  function newGame(cols, rules) {
    const R = Object.assign({}, DEF, rules || {});
    if (R.parelles && cols.length !== 4) R.parelles = false;
    const S = { cols: cols.slice().sort((a, b) => a - b), R, p: [[], [], [], []], a: [[], [], [], []], arr: 0,
      turn: -1, sixes: 0, last: null, pend: [], dice: [], over: false, win: null, fin: [], turnNo: 0,
      st: [0, 1, 2, 3].map(() => ({ tir: [0, 0, 0, 0, 0, 0], cap: 0, mort: 0, meta: 0, sis3: 0 })) };
    for (const c of S.cols) for (let i = 0; i < R.fitxes; i++) { S.p[c][i] = (R.fora && i === 0) ? 0 : -1; S.a[c][i] = 0; }
    S.turn = S.cols[0];
    return S;
  }
  const clone = S => JSON.parse(JSON.stringify(S));
  const team = (S, c) => S.R.parelles ? c % 2 : c;
  const ally = (S, c, e) => team(S, c) === team(S, e);
  const done = (S, c) => S.p[c].every(d => d === META);
  // qui mou: el mateix color o, en parelles, el company si ja té totes les fitxes a la meta
  function mover(S, c) { if (S.R.parelles && done(S, c)) { const m = (c + 2) % 4; if (!done(S, m)) return m; } return c; }

  function occ(S, s) {   // fitxes a la casella s del voltant: [[c,i],...]
    const o = [];
    for (const c of S.cols) S.p[c].forEach((d, i) => { if (d >= 0 && d <= LAST && ringSq(c, d) === s) o.push([c, i]); });
    return o;
  }
  const pasCount = (S, c, d) => S.p[c].filter(x => x === d).length;
  function isBarrier(S, c, d) {   // hi ha barrera on arribaria la fitxa de color c amb progrés d?
    if (d >= META) return false;
    if (d > LAST) return pasCount(S, c, d) >= 2;
    const o = occ(S, ringSq(c, d));
    return o.length >= 2 && o[0][0] === o[1][0];
  }
  function inBarrier(S, c, i) {
    const d = S.p[c][i];
    if (d < 0 || d >= META) return false;
    if (d > LAST) return pasCount(S, c, d) >= 2;
    const o = occ(S, ringSq(c, d));
    return o.length >= 2 && o.every(x => x[0] === c);
  }
  // on va la fitxa i de c amb v passos (null = no pot)
  function target(S, c, i, v) {
    const d = S.p[c][i];
    if (d < 0 || d >= META) return null;
    const nd = d + v;
    if (nd > META) return null;
    for (let t = d + 1; t < nd; t++) if (isBarrier(S, c, t)) return null;
    if (nd === META) return { to: META, cap: null };
    if (nd > LAST) return pasCount(S, c, nd) >= 2 ? null : { to: nd, cap: null };
    const s = ringSq(c, nd), o = occ(S, s);
    if (o.length >= 2) return null;
    if (o.length === 1) {
      const [e, j] = o[0];
      if (e === c) return { to: nd, cap: null };
      if (SAFE.has(s)) return { to: nd, cap: null };
      if (ally(S, c, e) && !S.R.menjaCompany) return null;
      return { to: nd, cap: { c: e, i: j } };
    }
    return { to: nd, cap: null };
  }
  function exitMove(S, c, i) {
    if (S.p[c][i] !== -1) return null;
    const o = occ(S, EXIT(c));
    if (o.length < 2) return { to: 0, cap: null };
    // sortida ocupada per dues fitxes: es menja l'última que hi ha arribat (que no sigui teva)
    const cand = o.filter(([e]) => e !== c && (!ally(S, c, e) || S.R.menjaCompany));
    if (!cand.length) return null;
    cand.sort((x, y) => S.a[y[0]][y[1]] - S.a[x[0]][x[1]]);
    return { to: 0, cap: { c: cand[0][0], i: cand[0][1] } };
  }

  // jugades possibles amb els valors pendents (S.pend = [{v, b}] ; b = compte de premi, no es pot fer servir per sortir)
  function legal(S, c) {
    const mc = mover(S, c), out = [];
    const home = S.p[mc].some(d => d === -1);
    S.pend.forEach((it, j) => {
      if (S.pend.findIndex(x => x.v === it.v && x.b === it.b) !== j) return;   // valors repetits: només un cop
      let ms = [];
      if (!it.b && it.v === 5 && home) {
        const seen = new Set();
        S.p[mc].forEach((d, i) => { if (d === -1 && !seen.has('h')) { const t = exitMove(S, mc, i); if (t) { seen.add('h'); ms.push({ c: mc, i, j: [j], v: 5, from: -1, to: 0, cap: t.cap, exit: true }); } } });
        if (ms.length) { out.push(...ms); return; }   // amb un 5 s'ha de sortir
      }
      S.p[mc].forEach((d, i) => {
        const t = target(S, mc, i, it.v);
        if (t) ms.push({ c: mc, i, j: [j], v: it.v, from: d, to: t.to, cap: t.cap });
      });
      if (!it.b && S.R.barrera && it.v >= 6 && ms.length) {   // amb un 6 (o 7) cal obrir barrera
        const br = ms.filter(m => inBarrier(S, mc, m.i));
        if (br.length) ms = br;
      }
      out.push(...ms);
    });
    // dos daus que sumen 5 (cap és un 5): es pot sortir fent servir tots dos
    if (S.R.daus === 2 && home) {
      const dj = S.pend.map((x, j) => [x, j]).filter(([x]) => !x.b);
      if (dj.length === 2 && dj[0][0].v + dj[1][0].v === 5 && dj[0][0].v !== 5 && dj[1][0].v !== 5) {
        const i = S.p[mc].indexOf(-1), t = exitMove(S, mc, i);
        if (t) out.push({ c: mc, i, j: [dj[0][1], dj[1][1]], v: 5, from: -1, to: 0, cap: t.cap, exit: true, sum: true });
      }
    }
    // la mateixa fitxa a la mateixa casella amb valors diferents: totes valen (s'escull el valor); fitxes iguals a casa: només una
    return out;
  }

  // ---------- tirar ----------
  // torna {vals, again, penalty:{c,i}|null}
  function roll(S, forced) {
    const c = S.turn, mc = mover(S, c);
    const vals = forced ? forced.slice() : (S.R.daus === 2 ? [die(), die()] : [die()]);
    vals.forEach(v => S.st[c].tir[v - 1]++);
    const dbl = S.R.daus === 2 ? vals[0] === vals[1] : vals[0] === 6;
    let penalty = null;
    if (dbl) S.sixes++;
    if (dbl && S.R.tres6 && S.sixes >= 3) {
      if (S.last && S.last.c === mc) {
        const d = S.p[S.last.c][S.last.i];
        if (d >= 0 && d <= LAST) { S.p[S.last.c][S.last.i] = -1; penalty = { c: S.last.c, i: S.last.i, from: d }; S.st[c].sis3++; }
      }
      S.dice = vals; S.pend = []; S.again = false;
      return { vals, again: false, penalty, tres: true };
    }
    const allOut = !S.p[mc].some(d => d === -1);
    S.dice = vals;
    S.pend = vals.map(v => ({ v: (v === 6 && S.R.set7 && allOut) ? 7 : v, b: 0 }));
    S.again = dbl;
    return { vals, again: dbl, penalty: null };
  }

  // aplica una jugada; torna esdeveniments
  function apply(S, m) {
    const ev = { t: 'move', c: m.c, i: m.i, from: m.from, to: m.to, cap: m.cap ? { c: m.cap.c, i: m.cap.i, d: S.p[m.cap.c][m.cap.i] } : null, v: m.v, by: S.turn };
    S.p[m.c][m.i] = m.to;
    S.a[m.c][m.i] = ++S.arr;
    S.last = { c: m.c, i: m.i };
    S.pend = S.pend.filter((x, j) => !m.j.includes(j));
    if (m.cap) {
      S.p[m.cap.c][m.cap.i] = -1;
      S.st[S.turn].cap++; S.st[m.cap.c].mort++;
      if (S.R.b20) S.pend.unshift({ v: S.R.b20, b: 1 });
    }
    if (m.to === META) {
      S.st[S.turn].meta++;
      if (S.R.b10 && !winner(S)) S.pend.unshift({ v: S.R.b10, b: 1 });
    }
    const w = winner(S);
    if (w !== null) { S.over = true; S.win = w; S.pend = []; ev.win = w; }
    return ev;
  }
  // guanyador: color (individual) o equip 0/1 (parelles) ; null si encara no
  function winner(S) {
    if (S.R.parelles) { for (const tm of [0, 1]) if (S.cols.filter(c => c % 2 === tm).every(c => done(S, c))) return tm; return null; }
    for (const c of S.cols) if (done(S, c)) return c;
    return null;
  }
  function nextTurn(S) {
    const k = S.cols.indexOf(S.turn);
    S.turn = S.cols[(k + 1) % S.cols.length];
    S.sixes = 0; S.last = null; S.pend = []; S.dice = []; S.again = false; S.turnNo++;
  }
  // progrés total d'un color (per ordenar la classificació)
  const progress = (S, c) => S.p[c].reduce((a, d) => a + (d < 0 ? 0 : d + 1), 0);

  // ---------- IA ----------
  const isOwn = (S, c, e) => ally(S, c, e);
  // perill que té una fitxa sola de color c a la casella s del voltant (probabilitat aproximada que la mengin)
  function danger(S, c, s, ignore) {
    if (!s || SAFE.has(s)) return 0;
    let r = 0;
    for (const e of S.cols) {
      if (isOwn(S, c, e) && !S.R.menjaCompany) continue;
      if (e === c) continue;
      const eAllOut = !S.p[e].some(d => d === -1);
      S.p[e].forEach((d, i) => {
        if (ignore && ignore.c === e && ignore.i === i) return;
        if (d < 0 || d > LAST) return;
        const dist = (s - ringSq(e, d) + RING) % RING;
        if (dist < 1 || d + dist > LAST) return;
        if (dist <= 6) r += (dist === 6 && eAllOut) ? 0.03 : 0.17;
        else if (dist === 7 && eAllOut) r += 0.17;
        else if (dist <= 12) r += 0.04;
        else if (dist === 20) r += 0.03;
      });
    }
    return Math.min(r, 0.9);
  }
  const W = { exp: 1.0, thr: 6, tapa: 10 };
  const worth = d => 14 + Math.max(0, d) * 0.55;
  // perill de totes les fitxes pròpies soles (per a «Difícil»)
  function exposure(S, c) {
    let r = 0;
    S.p[c].forEach((d, i) => { if (d >= 0 && d <= LAST && !inBarrier(S, c, i)) r += danger(S, c, ringSq(c, d)) * worth(d); });
    return r;
  }
  // amenaces: fitxes rivals soles a 1..6 davant d'alguna fitxa nostra (oportunitat de menjar al proper torn)
  function threats(S, c) {
    let r = 0;
    S.p[c].forEach(d => {
      if (d < 0 || d > LAST) return;
      for (let k = 1; k <= 7 && d + k <= LAST; k++) {
        const s = ringSq(c, d + k);
        if (SAFE.has(s)) continue;
        const o = occ(S, s);
        if (o.length === 1 && !isOwn(S, c, o[0][0])) r += k <= 6 ? 0.17 : 0.08;
      }
    });
    return Math.min(r, 1.5);
  }
  function evalMove(S, m, lvl) {
    const c = m.c, S2 = clone(S);
    apply(S2, m);
    let sc = 0;
    if (m.cap) sc += 55 + Math.max(0, S.p[m.cap.c][m.cap.i]) * 0.45;
    if (m.to === META) sc += 42;
    if (m.exit) sc += 32;
    if (m.from <= LAST && m.to > LAST && m.to < META) sc += 26;
    if (m.to > LAST && m.to < META) sc += 2;   // al passadís està segura
    const fromS = ringSq(c, m.from), toS = m.to <= LAST ? ringSq(c, m.to) : 0;
    if (lvl >= 2) {
      sc += (exposure(S, c) - exposure(S2, c)) * W.exp;
      sc += (threats(S2, c) - threats(S, c)) * W.thr;
      // fer barrera davant d'un rival que ve per darrere (el tapa)
      if (toS && inBarrier(S2, c, m.i)) sc += W.tapa * danger(S2, c, toS) ;
    } else {
      const before = (m.from >= 0 && m.from <= LAST && !inBarrier(S, c, m.i)) ? danger(S, c, fromS) * worth(m.from) : 0;
      const after = (toS && !inBarrier(S2, c, m.i)) ? danger(S2, c, toS) * worth(m.to) : 0;
      sc += (before - after) * 0.9;
    }
    if (toS && inBarrier(S2, c, m.i)) sc += 5;
    if (m.from >= 0 && inBarrier(S, c, m.i)) sc -= 4;
    if (toS && SAFE.has(toS)) sc += 3;
    sc += m.v * 0.12 + Math.max(0, m.to) * 0.03;
    // no deixar fitxes per entrar al passadís lluny de la meta (millor avançar la de davant)
    if (m.from > LAST) sc -= 1;
    return sc;
  }
  // ---------- Difícil: per a cada jugada, simula uns quants torns endavant (tothom juga com Normal) ----------
  // Fa servir els mateixos daus per a totes les jugades (comparació justa) i al final valora la posició.
  function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function posValue(S, c) {
    const v = x => S.p[x].reduce((a, d) => a + (d < 0 ? 0 : 18 + d + (d === META ? 12 : 0)), 0) - exposure(S, x) * 0.6;
    const me = S.R.parelles ? S.cols.filter(x => x % 2 === c % 2) : [c];
    const them = S.cols.filter(x => !me.includes(x));
    let r = me.reduce((a, x) => a + v(x), 0) / me.length - them.reduce((a, x) => a + v(x), 0) / Math.max(1, them.length);
    if (S.over) r += (S.R.parelles ? S.win === c % 2 : S.win === c) ? 500 : -150;
    return r;
  }
  function playTurnRest(S) {   // acaba el torn en curs (valors pendents i tornar a tirar)
    for (let g = 0; g < 40 && !S.over; g++) {
      while (S.pend.length && !S.over) { const ms = legal(S, S.turn); if (!ms.length) { S.pend = []; break; } apply(S, aiPick(S, ms, 1)); }
      if (S.over || !S.again) break;
      const r = roll(S); if (r.tres) break;
    }
  }
  const HARD = { K: 32, T: 12 };   // mesurat: guanya a Normal (62% amb 2 de 4 seients), ~18 ms per jugada al PC
  function aiHard(S, moves) {
    if (moves.length === 1) return moves[0];
    // jugades que acaben igual (mateixa fitxa i mateix lloc) només un cop
    const seen = new Set(), cand = moves.filter(m => { const k = m.c + ':' + m.from + ':' + m.to + ':' + m.j.join(); if (seen.has(k)) return false; seen.add(k); return true; });
    if (cand.length === 1) return cand[0];
    const c = S.turn, base = (Math.random() * 1e9) | 0, old = RNG;
    let best = null, bs = -1e9;
    for (const m of cand) {
      let tot = evalMove(S, m, 1) * 0.5;
      for (let k = 0; k < HARD.K; k++) {
        const S2 = clone(S);
        RNG = mulberry(base + k * 7919);
        apply(S2, m);
        playTurnRest(S2);
        for (let t = 0; t < HARD.T && !S2.over; t++) {
          nextTurn(S2); S2.sixes = 0;
          const r = roll(S2); if (!r.tres) playTurnRest(S2);
        }
        tot += posValue(S2, c) / HARD.K;
      }
      if (tot > bs) { bs = tot; best = m; }
    }
    RNG = old;
    return best;
  }

  // nivell: 0 fàcil, 1 normal, 2 difícil
  function aiPick(S, moves, lvl) {
    if (!moves.length) return null;
    if (lvl === 2) return aiHard(S, moves);
    if (lvl === 0 && Math.random() < 0.45) return moves[Math.floor(Math.random() * moves.length)];
    let best = null, bs = -1e9;
    for (const m of moves) { const s = evalMove(S, m, lvl) + Math.random() * 0.01; if (s > bs) { bs = s; best = m; } }
    return best;
  }
  // motiu de la pista (clau de text + paràmetre)
  function hintWhy(S, m) {
    if (m.cap) return 'pista_menja';
    if (m.to === META) return 'pista_meta';
    if (m.exit) return 'pista_surt';
    if (m.from <= LAST && m.to > LAST) return 'pista_passadis';
    const S2 = clone(S); apply(S2, m);
    if (m.to <= LAST && inBarrier(S2, m.c, m.i)) return 'pista_barrera';
    if (m.from >= 0 && m.from <= LAST && danger(S, m.c, ringSq(m.c, m.from)) > 0.15) return 'pista_fuig';
    if (m.to <= LAST && SAFE.has(ringSq(m.c, m.to))) return 'pista_segur';
    return 'pista_avanca';
  }

  // simula una partida sencera només amb IA (proves)
  function simulate(cols, rules, lvls, maxTurns) {
    const S = newGame(cols, rules);
    let n = 0;
    while (!S.over && n++ < (maxTurns || 5000)) {
      let again = true, guard = 0;
      while (again && !S.over && guard++ < 50) {
        const r = roll(S);
        again = r.again;
        if (r.tres) break;
        for (let g = 0; g < 30 && S.pend.length && !S.over; g++) {
          const ms = legal(S, S.turn);
          if (!ms.length) { S.pend = []; break; }
          apply(S, aiPick(S, ms, lvls[S.turn]));
        }
      }
      if (!S.over) nextTurn(S);
    }
    return S;
  }

  root.Parxis = { RING, LAST, META, EXIT, ENTRY, SAFE, ringSq, DEF, newGame, clone, team, ally, done, mover, occ, isBarrier, inBarrier,
    target, exitMove, legal, roll, apply, winner, nextTurn, progress, danger, evalMove, aiPick, hintWhy, simulate, setRng, die, W, HARD };
})(typeof window !== 'undefined' ? window : globalThis);
