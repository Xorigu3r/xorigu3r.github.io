/* Xoriguer Torns — lògica pura (sense DOM): dates, festius, patrons de rotació, quadrant, recomptes i .ics.
 * Dates com a text 'AAAA-MM-DD' (hora local), hores 'HH:MM'.
 *
 * Un quadrant (q):
 *   { id, nom, inici: 'AAAA-MM-DD' (dia 0 del cicle), cicle: [idTorn...], festiusFesta: bool,
 *     torns: [{ id, codi, nom, color, i, f, i2, f2, feina }],   // i2/f2: segon tram (torn partit)
 *     equips: [{ id, nom, desf }],                               // desf: dies de desfasament dins del cicle
 *     persones: [{ id, nom, equip, hores }],                     // equip '' = el quadrant es fa a mà; hores = hores l'any (conveni)
 *     minims: { idTorn: n }, locals: [{ dia, nom }],
 *     canvis: { 'idPersona|AAAA-MM-DD': { t?: idTorn, a?: idAbsencia, n?: nota } } }
 * Tipus d'absència (globals): [{ id, codi, nom, color, compta }]  // compta: les hores del torn que tocava compten com a fetes */
'use strict';
(function (g) {
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const data = (s) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
  const sumaDies = (s, n) => { const d = data(s); d.setDate(d.getDate() + n); return iso(d); };
  const difDies = (a, b) => Math.round((data(b) - data(a)) / 864e5);
  const diaSet = (s) => (data(s).getDay() + 6) % 7; // 0 = dilluns ... 6 = diumenge
  const minuts = (h) => { if (!h) return 0; const [a, b] = h.split(':').map(Number); return a * 60 + b; };
  const diesMes = (a, m) => new Date(a, m + 1, 0).getDate(); // m: 0-11
  const mod = (a, n) => ((a % n) + n) % n;
  const esData = (x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && !isNaN(data(x)) && iso(data(x)) === x;
  const esHora = (x) => typeof x === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(x);
  const esColor = (x) => typeof x === 'string' && /^#[0-9a-fA-F]{6}$/.test(x);
  /** Tots els dies de [desde, fins]. */
  function dies(desde, fins) { const o = []; for (let s = desde; s <= fins && o.length < 4000; s = sumaDies(s, 1)) o.push(s); return o; }
  const nouId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  /** Diumenge de Pasqua (algorisme de Butcher). */
  function pasqua(a) {
    const b = a % 19, c = Math.floor(a / 100), d = a % 100, e = Math.floor(c / 4), f = c % 4;
    const gg = Math.floor((c + 8) / 25), h = Math.floor((c - gg + 1) / 3);
    const i = (19 * b + c - e - h + 15) % 30, k = Math.floor(d / 4), l = d % 4;
    const m = (32 + 2 * f + 2 * k - i - l) % 7, n = Math.floor((b + 11 * i + 22 * m) / 451);
    const mes = Math.floor((i + m - 7 * n + 114) / 31), dia = ((i + m - 7 * n + 114) % 31) + 1;
    return `${a}-${pad(mes)}-${pad(dia)}`;
  }
  const cacheF = {};
  /** Festius oficials d'un any: { 'AAAA-MM-DD': nom }. tipus: 'cat' | 'esp' | ''. */
  function festiusAny(a, tipus) {
    if (!tipus) return {};
    const k = a + tipus;
    if (cacheF[k]) return cacheF[k];
    const p = pasqua(a), f = {};
    const posa = (md, nom) => { f[`${a}-${md}`] = nom; };
    posa('01-01', "Cap d'Any");
    posa('01-06', 'Reis');
    f[sumaDies(p, -2)] = 'Divendres Sant';
    if (tipus === 'cat') f[sumaDies(p, 1)] = 'Dilluns de Pasqua';
    posa('05-01', 'Festa del Treball');
    if (tipus === 'cat') posa('06-24', 'Sant Joan');
    posa('08-15', "L'Assumpció");
    if (tipus === 'cat') posa('09-11', 'Diada Nacional de Catalunya');
    posa('10-12', "Festa Nacional d'Espanya");
    posa('11-01', 'Tots Sants');
    posa('12-06', 'Dia de la Constitució');
    posa('12-08', 'La Immaculada');
    posa('12-25', 'Nadal');
    if (tipus === 'cat') posa('12-26', 'Sant Esteve');
    return (cacheF[k] = f);
  }
  /** Nom del festiu (oficial o local del quadrant) o null. */
  function festiu(q, dia, tipus) {
    const l = q && (q.locals || []).find((x) => x.dia === dia);
    if (l) return l.nom || 'Festa local';
    return festiusAny(+dia.slice(0, 4), tipus)[dia] || null;
  }

  // ---------------- Torns ----------------
  /** Minuts de feina d'un torn (els trams que passen la mitjanit sumen fins l'endemà). */
  function durada(t) {
    if (!t || !t.feina) return 0;
    const tram = (i, f) => { if (!esHora(i) || !esHora(f)) return 0; const a = minuts(i), b = minuts(f); return b > a ? b - a : b + 1440 - a; };
    return tram(t.i, t.f) + tram(t.i2, t.f2);
  }
  /** Torn de nit: passa la mitjanit, o comença a les 21 h o més tard, o abans de les 5 h. */
  function esNit(t) {
    if (!t || !t.feina || !esHora(t.i) || !esHora(t.f)) return false;
    const a = minuts(t.i), b = minuts(t.f);
    return b <= a || a >= 21 * 60 || a < 5 * 60;
  }
  const tornDe = (q, id) => (q.torns || []).find((t) => t.id === id) || null;
  const festaDe = (q) => (q.torns || []).find((t) => !t.feina) || null;

  // ---------------- Plantilles de patrons ----------------
  // Els noms van en català: l'app els tradueix en crear el quadrant. cicle: una lletra per dia (id del torn).
  const TORNS_BASE = {
    M: { codi: 'M', nom: 'Matí', color: '#FFC857', i: '06:00', f: '14:00', feina: true },
    T: { codi: 'T', nom: 'Tarda', color: '#FF8A3D', i: '14:00', f: '22:00', feina: true },
    N: { codi: 'N', nom: 'Nit', color: '#7C93FF', i: '22:00', f: '06:00', feina: true },
    D: { codi: 'D', nom: 'Dia (12 h)', color: '#FFB547', i: '07:00', f: '19:00', feina: true },
    X: { codi: 'N', nom: 'Nit (12 h)', color: '#7C93FF', i: '19:00', f: '07:00', feina: true },
    F: { codi: 'F', nom: 'Festa', color: '#3E8E6B', i: '', f: '', feina: false },
  };
  const PLANTILLES = [
    { id: '2t', nom: '2 torns (matí i tarda)', desc: 'De dilluns a divendres; cada setmana es canvia de torn.', cicle: 'MMMMMFFTTTTTFF', equips: 2, pas: 7, festiusFesta: true, dilluns: true },
    { id: '3t', nom: '3 torns (matí, tarda i nit)', desc: 'De dilluns a divendres; cada setmana es canvia de torn.', cicle: 'MMMMMFFTTTTTFFNNNNNFF', equips: 3, pas: 7, festiusFesta: true, dilluns: true },
    { id: '4t', nom: '4t torn (8 h)', desc: 'Tots els dies de l\'any, 4 equips: 2 matins, 2 tardes, 2 nits i 2 de festa.', cicle: 'MMTTNNFF', equips: 4, pas: 2, festiusFesta: false },
    { id: '4t12', nom: '4 equips de 12 h', desc: 'Tots els dies de l\'any: 2 dies, 2 nits i 4 de festa.', cicle: 'DDXXFFFF', equips: 4, pas: 2, festiusFesta: false },
    { id: '5t', nom: '5è torn', desc: 'Tots els dies de l\'any, 5 equips: 2 matins, 2 tardes, 2 nits i 4 de festa.', cicle: 'MMTTNNFFFF', equips: 5, pas: 2, festiusFesta: false },
    { id: 'setm', nom: 'Horari setmanal fix', desc: 'Cada setmana igual (comerç, oficina...). Canvia els dies al cicle.', cicle: 'MMMMMFF', equips: 1, pas: 0, festiusFesta: true, dilluns: true },
    { id: 'ma', nom: 'A mà (sense patró)', desc: 'L\'encarregat posa el torn de cada persona cada dia (hostaleria, botigues...).', cicle: '', equips: 0, pas: 0, festiusFesta: false },
  ];
  /** Quadrant nou a partir d'una plantilla. tr: funció per traduir els noms. */
  function nouQuadrant(idPlantilla, inici, nom, tr = (s) => s) {
    const p = PLANTILLES.find((x) => x.id === idPlantilla) || PLANTILLES[0];
    if (p.dilluns) inici = sumaDies(inici, -diaSet(inici));
    const lletres = [...new Set([...p.cicle, 'F', ...(p.cicle ? [] : ['M', 'T'])])];
    const torns = lletres.map((l) => Object.assign({ id: l }, TORNS_BASE[l], { nom: tr(TORNS_BASE[l].nom) }));
    const equips = [];
    for (let k = 0; k < p.equips; k++) equips.push({ id: 'e' + (k + 1), nom: p.equips === 1 ? tr('Tothom') : tr('Equip {e}').replace('{e}', String.fromCharCode(65 + k)), desf: p.cicle.length ? mod(-k * p.pas, p.cicle.length) : 0 });
    return { id: nouId(), nom: nom || tr(p.nom), plantilla: p.id, inici, cicle: [...p.cicle], festiusFesta: p.festiusFesta, torns, equips, persones: [], minims: {}, locals: [], canvis: {},
      funcions: [], minimsF: {}, descansH: 12, festesN: 6, festesEn: 28, limitAbs: null };
  }

  // ---------------- Quadrant ----------------
  /** Torn que toca pel patró (o null si la persona va a mà). */
  function tornPatro(q, pers, dia, tipusF) {
    if (!pers || !pers.equip || !q.cicle || !q.cicle.length) return null;
    const eq = (q.equips || []).find((e) => e.id === pers.equip);
    if (!eq) return null;
    const id = q.cicle[mod(difDies(q.inici, dia) - (eq.desf || 0), q.cicle.length)];
    const t = tornDe(q, id);
    if (t && t.feina && q.festiusFesta && festiu(q, dia, tipusF)) { const f = festaDe(q); return f ? f.id : id; }
    return t ? id : null;
  }
  /** La persona encara no hi treballa o ja no hi treballa (temporals: alta i baixa). */
  const fora = (pers, dia) => !!((pers.alta && dia < pers.alta) || (pers.baixa && dia > pers.baixa));
  /** Què té una persona un dia: { torn, abs, patro, canvi, nota, fora }. */
  function casella(q, pers, dia, tipusF) {
    if (fora(pers, dia)) return { torn: null, abs: null, patro: null, canvi: false, nota: '', fora: true };
    const patro = tornPatro(q, pers, dia, tipusF);
    const c = (q.canvis || {})[pers.id + '|' + dia];
    if (!c) return { torn: patro, abs: null, patro, canvi: false, nota: '' };
    if (c.a) return { torn: null, abs: c.a, patro, canvi: true, nota: c.n || '' };
    if (c.t) return { torn: c.t, abs: null, patro, canvi: c.t !== patro, nota: c.n || '' };
    return { torn: patro, abs: null, patro, canvi: false, nota: c.n || '' };
  }
  /** Posa (o treu) un canvi. v: { t } | { a } | null (com el patró). Conserva la nota si no se'n dona cap. */
  function posaCanvi(q, idPers, dia, v, nota) {
    q.canvis = q.canvis || {};
    const k = idPers + '|' + dia, vell = q.canvis[k] || {};
    const n = nota === undefined ? vell.n : nota;
    const nou = {};
    if (v && v.a) nou.a = v.a; else if (v && v.t) nou.t = v.t;
    if (n) nou.n = String(n).slice(0, 200);
    if (Object.keys(nou).length) q.canvis[k] = nou; else delete q.canvis[k];
  }
  /** Intercanvi dels torns de dues persones un dia. */
  function intercanvia(q, a, b, dia, tipusF) {
    const ca = casella(q, a, dia, tipusF), cb = casella(q, b, dia, tipusF);
    const val = (c) => (c.abs ? { a: c.abs } : c.torn ? { t: c.torn } : null);
    const va = val(ca), vb = val(cb);
    posaCanvi(q, a.id, dia, vb && vb.t && vb.t === ca.patro ? null : vb);
    posaCanvi(q, b.id, dia, va && va.t && va.t === cb.patro ? null : va);
  }
  /** Quanta gent hi ha a cada torn un dia: { idTorn: n }. */
  function cobertura(q, dia, tipusF) {
    const r = {};
    for (const p of q.persones || []) { const c = casella(q, p, dia, tipusF); if (c.torn) r[c.torn] = (r[c.torn] || 0) + 1; }
    return r;
  }
  /** Quanta gent de cada funció hi ha a cada torn un dia: { idTorn: { idFuncio: n } }. */
  function coberturaFuncions(q, dia, tipusF) {
    const r = {};
    for (const p of q.persones || []) {
      const c = casella(q, p, dia, tipusF);
      if (!c.torn) continue;
      const x = (r[c.torn] = r[c.torn] || {});
      for (const f of p.funcions || []) x[f] = (x[f] || 0) + 1;
    }
    return r;
  }
  /** Torns amb menys gent de la mínima: [{ torn, n, min, funcio? }]. */
  function mancances(q, dia, tipusF) {
    const cob = cobertura(q, dia, tipusF), o = [];
    // un torn de feina que el patró no fa servir aquell dia (festiu) no compta
    const salta = (t) => q.festiusFesta && t.feina && festiu(q, dia, tipusF) && !cob[t.id];
    for (const [id, min] of Object.entries(q.minims || {})) {
      const t = tornDe(q, id);
      if (!(min > 0) || !t || salta(t)) continue;
      if ((cob[id] || 0) < min) o.push({ torn: id, n: cob[id] || 0, min });
    }
    const mf = q.minimsF || {};
    if (Object.keys(mf).length) {
      const cf = coberturaFuncions(q, dia, tipusF);
      for (const [id, fs] of Object.entries(mf)) {
        const t = tornDe(q, id);
        if (!t || salta(t)) continue;
        for (const [f, min] of Object.entries(fs)) {
          if (!(min > 0) || !(q.funcions || []).some((x) => x.id === f)) continue;
          const n = (cf[id] || {})[f] || 0;
          if (n < min) o.push({ torn: id, funcio: f, n, min });
        }
      }
    }
    return o;
  }

  /** Minuts absoluts (des del dia 0) dels trams de feina d'una casella: [inici, fi] o null. */
  function interval(q, pers, dia, tipusF, base) {
    const c = casella(q, pers, dia, tipusF);
    const t = c.torn && tornDe(q, c.torn);
    if (!t || !t.feina || !esHora(t.i) || !esHora(t.f)) return null;
    const d0 = difDies(base, dia) * 1440, a = minuts(t.i);
    const dur = durada(t);
    // del començament del primer tram al final de l'últim
    let fi = a + dur;
    if (esHora(t.i2) && esHora(t.f2)) { const b = minuts(t.i2) >= a ? minuts(t.i2) : minuts(t.i2) + 1440; const f2 = minuts(t.f2) > minuts(t.i2) ? b + minuts(t.f2) - minuts(t.i2) : b + minuts(t.f2) + 1440 - minuts(t.i2); fi = f2; }
    return [d0 + a, d0 + fi];
  }
  /** Avisos de descans d'una persona: menys de `descansH` hores entre dos torns, o menys de `festesN` dies sense feina en
   *  `festesEn` dies (per defecte 6 en 28: el descans setmanal d'1,5 dies es pot acumular fins a 4 setmanes en treball a torns).
   *  Retorna [{ dia, tipus: 'hores' | 'setmana', h? }] (dia = el del torn que comença massa d'hora / el darrer de la quinzena). */
  function descansos(q, pers, desde, fins, tipusF) {
    const hores = q.descansH == null ? 12 : q.descansH, festes = q.festesN == null ? 6 : q.festesN, en = q.festesEn || 28;
    const o = [];
    if (!(hores > 0) && !(festes > 0)) return o;
    const ini = sumaDies(desde, -en), base = ini;
    const llista = dies(ini, fins);
    const iv = llista.map((d) => interval(q, pers, d, tipusF, base));
    if (hores > 0) {
      let ant = null;
      llista.forEach((d, i) => {
        if (!iv[i]) return;
        if (ant && d >= desde) { const gap = iv[i][0] - ant[1]; if (gap < hores * 60) o.push({ dia: d, tipus: 'hores', h: Math.max(0, Math.round(gap / 6) / 10) }); }
        ant = iv[i];
      });
    }
    if (festes > 0) {
      // dies sense cap torn de feina que hi comenci (les absències compten com a descans)
      const lliure = llista.map((d, i) => !iv[i] && !fora(pers, d));
      const actiu = llista.map((d) => !fora(pers, d));
      let darrerAvis = '';
      for (let i = en - 1; i < llista.length; i++) {
        const d = llista[i];
        if (d < desde) continue;
        if (actiu.slice(i - en + 1, i + 1).some((x) => !x)) continue;      // la persona no hi era tot el període
        const n = lliure.slice(i - en + 1, i + 1).filter(Boolean).length;
        if (n < festes && (!darrerAvis || difDies(darrerAvis, d) >= 7)) { o.push({ dia: d, tipus: 'setmana', n }); darrerAvis = d; }
      }
    }
    return o;
  }
  /** Massa gent d'absència alhora: q.limitAbs = { abs, n } (per equip; sense equip = tots junts).
   *  Retorna [{ equip, n, max }] per a un dia. */
  function excesAbs(q, dia, tipusF) {
    const l = q.limitAbs;
    if (!l || !l.abs || !(l.n > 0)) return [];
    const per = {};
    for (const p of q.persones || []) {
      const c = casella(q, p, dia, tipusF);
      if (c.abs === l.abs) per[p.equip || ''] = (per[p.equip || ''] || 0) + 1;
    }
    return Object.entries(per).filter(([, n]) => n > l.n).map(([equip, n]) => ({ equip, n, max: l.n }));
  }
  /** Bossa d'hores: hores que tocaria fer segons el conveni (prorratejades pels dies d'alta) i saldo mes a mes.
   *  Retorna [{ mes: 0-11, fet, toca, saldo (acumulat) }] en minuts, fins a `finsDia` (inclòs). */
  function bossa(q, pers, any, tipusF, absTipus, finsDia) {
    const o = [];
    if (!pers.hores) return o;
    const diesAny = (Date.UTC(any + 1, 0, 1) - Date.UTC(any, 0, 1)) / 864e5;
    let saldo = 0;
    for (let m = 0; m < 12; m++) {
      const a = `${any}-${pad(m + 1)}-01`;
      let b = `${any}-${pad(m + 1)}-${pad(diesMes(any, m))}`;
      if (finsDia && a > finsDia) break;
      if (finsDia && b > finsDia) b = finsDia;
      const r = recompte(q, pers, a, b, tipusF, absTipus);
      const actius = dies(a, b).filter((d) => !fora(pers, d)).length;
      const toca = Math.round(pers.hores * 60 * actius / diesAny);
      const fet = r.min + r.justif;
      saldo += fet - toca;
      o.push({ mes: m, fet, toca, saldo });
    }
    return o;
  }
  /** Recompte d'una persona entre dues dates (incloses). */
  function recompte(q, pers, desde, fins, tipusF, absTipus) {
    const r = { min: 0, justif: 0, dies: 0, nits: 0, capsSetm: 0, festius: 0, perTorn: {}, perAbs: {}, canvis: 0 };
    for (const dia of dies(desde, fins)) {
      const c = casella(q, pers, dia, tipusF);
      if (c.canvi) r.canvis++;
      if (c.abs) {
        r.perAbs[c.abs] = (r.perAbs[c.abs] || 0) + 1;
        const ta = (absTipus || []).find((x) => x.id === c.abs);
        if (ta && ta.compta) r.justif += durada(tornDe(q, c.patro));
        continue;
      }
      const t = tornDe(q, c.torn);
      if (!t) continue;
      r.perTorn[t.id] = (r.perTorn[t.id] || 0) + 1;
      if (!t.feina) continue;
      r.min += durada(t); r.dies++;
      if (esNit(t)) r.nits++;
      if (diaSet(dia) >= 5) r.capsSetm++;
      if (festiu(q, dia, tipusF)) r.festius++;
    }
    return r;
  }

  // ---------------- Dies sobrers ----------------
  /** Hores de l'any d'una persona comparades amb les del conveni (prorratejades pels dies d'alta).
   *  idDS: tipus d'absència dels dies sobrers. Retorna minuts: { fet, toca, dif, mitja, n, resta, posats } o null sense conveni.
   *  n > 0: dies sobrers que encara s'han de posar; n < 0: torns que falten per arribar a les hores. */
  function sobrers(q, pers, any, tipusF, absTipus, idDS) {
    if (!pers || !pers.hores) return null;
    const a = `${any}-01-01`, b = `${any}-12-31`;
    const r = recompte(q, pers, a, b, tipusF, absTipus);
    const diesAny = dies(a, b).length;
    const actius = dies(a, b).filter((d) => !fora(pers, d)).length;
    const toca = Math.round(pers.hores * 60 * actius / diesAny);
    const fet = r.min + r.justif, dif = fet - toca;
    const mitja = r.dies ? Math.round(r.min / r.dies) : 480;
    const n = dif >= 0 ? Math.floor(dif / mitja) : -Math.ceil(-dif / mitja);
    return { fet, toca, dif, mitja, n, resta: dif - n * mitja, posats: (r.perAbs[idDS] || 0) };
  }
  /** Proposa on posar n dies sobrers d'una persona entre desde i fins: repartits per l'any, en dies de feina
   *  que allarguen una festa, sense deixar cap torn per sota del mínim i amb poca gent de festa aquell dia. */
  function proposaSobrers(q, pers, n, desde, fins, tipusF) {
    if (n <= 0) return [];
    const cand = dies(desde, fins).filter((d) => {
      const c = casella(q, pers, d, tipusF);
      if (c.fora || c.abs || c.canvi) return false;
      const t = tornDe(q, c.torn);
      return t && t.feina;
    });
    if (!cand.length) return [];
    const esFesta = (d) => { const c = casella(q, pers, d, tipusF); if (c.fora) return false; if (c.abs) return true; const t = tornDe(q, c.torn); return !t || !t.feina; };
    const absents = (d) => (q.persones || []).filter((p) => p !== pers && casella(q, p, d, tipusF).abs).length;
    const triats = [];
    const tram = cand.length / n;
    for (let k = 0; k < n && k < cand.length; k++) {
      const grup = cand.slice(Math.floor(k * tram), Math.max(Math.floor((k + 1) * tram), Math.floor(k * tram) + 1));
      let millor = null, punts = -Infinity;
      for (const d of grup) {
        if (triats.includes(d)) continue;
        const c = casella(q, pers, d, tipusF);
        const min = (q.minims || {})[c.torn] || 0;
        const hi = cobertura(q, d, tipusF)[c.torn] || 0;
        let p = 0;
        if (min && hi - 1 < min) p -= 100;                    // deixaria el torn curt
        if (esFesta(sumaDies(d, -1)) || esFesta(sumaDies(d, 1))) p += 10;   // allarga una festa
        if (triats.includes(sumaDies(d, -1)) || triats.includes(sumaDies(d, 1))) p += 3;
        p -= absents(d) * 4;
        p -= Math.abs(grup.indexOf(d) - grup.length / 2) / grup.length;    // millor cap al mig del tram
        if (p > punts) { punts = p; millor = d; }
      }
      if (millor) triats.push(millor);
    }
    return triats.sort();
  }

  // ---------------- Comparador de sistemes ----------------
  /** Xifres d'un any per a cada equip d'un quadrant (sense canvis ni absències): hores, nits, caps de setmana...
   *  Retorna { equips, persones: [...], mitjana: {...} }. hores: hores del conveni (0 = sense). */
  function comparaSistema(q, any, tipusF, hores) {
    const qq = Object.assign({}, q, { canvis: {}, persones: (q.equips || []).map((e) => ({ id: 'c-' + e.id, nom: e.nom, equip: e.id, hores: hores || 0 })) });
    const a = `${any}-01-01`, b = `${any}-12-31`, llista = dies(a, b);
    const files = qq.persones.map((p) => {
      const r = recompte(qq, p, a, b, tipusF, []);
      let capsLliures = 0, ratxa = 0, maxRatxa = 0, dissDium = 0;
      const lliure = llista.map((d) => { const t = tornDe(qq, tornPatro(qq, p, d, tipusF)); return !t || !t.feina; });
      llista.forEach((d, i) => {
        if (lliure[i]) { ratxa++; maxRatxa = Math.max(maxRatxa, ratxa); } else ratxa = 0;
        if (diaSet(d) === 5 && i + 1 < llista.length && lliure[i] && lliure[i + 1]) capsLliures++;
        if (diaSet(d) >= 5 && !lliure[i]) dissDium++;
      });
      const s = hores ? sobrers(qq, p, any, tipusF, [], '') : null;
      return { min: r.min, dies: r.dies, nits: r.nits, festius: r.festius, capsLliures, dissDium, festa: llista.length - r.dies, maxRatxa,
        dif: s ? s.dif : 0, sobrers: s ? s.n : 0 };
    });
    const mitjana = {};
    if (files.length) for (const k of Object.keys(files[0])) mitjana[k] = files.reduce((x, f) => x + f[k], 0) / files.length;
    const rang = {};
    if (files.length) for (const k of Object.keys(files[0])) rang[k] = [Math.min(...files.map((f) => f[k])), Math.max(...files.map((f) => f[k]))];
    return { equips: files.length, persones: files, mitjana, rang };
  }

  // ---------------- Quan coincidim? ----------------
  /** Trams de feina [inici, fi) en minuts dins d'un dia (0-1440), comptant el torn de nit del dia anterior. */
  function tramsDia(q, pers, dia, tipusF) {
    const o = [];
    const afegeix = (d, despl) => {
      const c = casella(q, pers, d, tipusF);
      if (c.fora || c.abs) return;
      const t = tornDe(q, c.torn);
      if (!t || !t.feina) return;
      for (const [i, f] of [[t.i, t.f], [t.i2, t.f2]]) {
        if (!esHora(i) || !esHora(f)) continue;
        const a = minuts(i), b = minuts(f) > a ? minuts(f) : minuts(f) + 1440;
        const x = Math.max(0, a + despl), y = Math.min(1440, b + despl);
        if (y > x) o.push([x, y]);
      }
      if (despl === 0 && !esHora(t.i)) o.push([0, 1440]);    // torn sense hores: tot el dia
    };
    afegeix(sumaDies(dia, -1), -1440);
    afegeix(dia, 0);
    return o;
  }
  /** Com coincideixen unes quantes persones (de quadrants diferents) cada dia.
   *  llista: [{ q, p }]. Retorna [{ dia, tipus: 'festa' | 'vespre' | '' }]:
   *  festa = cap no té torn aquell dia (sortir de nit a les 6 h sí que compta com a festa); vespre = cap treballa de 16 a 23 h (qui entra de nit a les 22 h no té el vespre lliure). */
  function coincidencies(llista, desde, fins, tipusF) {
    const solapa = (trams, a, b) => trams.some(([x, y]) => x < b && y > a);
    const treballa = (q, p, dia) => { const c = casella(q, p, dia, tipusF); const t = !c.fora && !c.abs && tornDe(q, c.torn); return !!(t && t.feina); };
    return dies(desde, fins).map((dia) => {
      const tr = llista.map(({ q, p }) => tramsDia(q, p, dia, tipusF));
      if (llista.every(({ q, p }) => !treballa(q, p, dia)) && tr.every((t) => !solapa(t, 8 * 60, 22 * 60))) return { dia, tipus: 'festa' };
      if (tr.every((t) => !solapa(t, 16 * 60, 23 * 60))) return { dia, tipus: 'vespre' };
      return { dia, tipus: '' };
    });
  }
  /** Resum de les coincidències: dies de festa junts, caps de setmana sencers, vespres, ratxa més llarga i el proper dia. */
  function resumCoinc(cc, desDe) {
    let festa = 0, vespre = 0, caps = 0, ratxa = 0, max = 0, maxDesde = '', inici = '', proper = '', properV = '';
    cc.forEach((c, i) => {
      if (c.tipus === 'festa') { festa++; if (!ratxa) inici = c.dia; ratxa++; if (ratxa > max) { max = ratxa; maxDesde = inici; } } else ratxa = 0;
      if (c.tipus === 'vespre') vespre++;
      if (diaSet(c.dia) === 5 && c.tipus === 'festa' && cc[i + 1] && cc[i + 1].tipus === 'festa') caps++;
      if (desDe && c.dia >= desDe) {
        if (!proper && c.tipus === 'festa') proper = c.dia;
        if (!properV && c.tipus) properV = c.dia;
      }
    });
    return { festa, vespre, caps, max, maxDesde, proper, properV };
  }

  // ---------------- iCalendar (.ics) ----------------
  const escICS = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
  const plega = (l) => { const o = []; while (l.length > 74) { o.push(l.slice(0, 74)); l = ' ' + l.slice(74); } o.push(l); return o.join('\r\n'); };
  const dICS = (s) => s.replace(/-/g, '');
  const dtICS = (dia, hora) => `${dICS(dia)}T${hora.replace(':', '')}00`;
  /** Torns i absències d'una persona com a .ics. noms: { abs: id → nom }. Els dies de festa no hi surten. */
  function aICS(q, pers, desde, fins, tipusF, absTipus) {
    const ara = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Xoriguer//Torns//CA', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${escICS(q.nom + ' · ' + pers.nom)}`];
    const ev = (uid, linies) => { L.push('BEGIN:VEVENT', `UID:${uid}@xoriguer.torns`, `DTSTAMP:${ara}`, ...linies, 'END:VEVENT'); };
    for (const dia of dies(desde, fins)) {
      const c = casella(q, pers, dia, tipusF);
      const uid = `${q.id}-${pers.id}-${dICS(dia)}`;
      const desc = c.nota ? [`DESCRIPTION:${escICS(c.nota)}`] : [];
      if (c.abs) {
        const a = (absTipus || []).find((x) => x.id === c.abs);
        ev(uid, [`DTSTART;VALUE=DATE:${dICS(dia)}`, `DTEND;VALUE=DATE:${dICS(sumaDies(dia, 1))}`, `SUMMARY:${escICS(a ? a.nom : c.abs)}`, 'TRANSP:TRANSPARENT', ...desc]);
        continue;
      }
      const t = tornDe(q, c.torn);
      if (!t || !t.feina) continue;
      const trams = [[t.i, t.f], [t.i2, t.f2]].filter(([i, f]) => esHora(i) && esHora(f));
      trams.forEach(([i, f], k) => {
        const fi = minuts(f) > minuts(i) ? dia : sumaDies(dia, 1);
        ev(uid + (k ? '-2' : ''), [`DTSTART:${dtICS(dia, i)}`, `DTEND:${dtICS(fi, f)}`, `SUMMARY:${escICS(t.nom)}`, `CATEGORIES:${escICS(q.nom)}`, ...desc]);
      });
      if (!trams.length) ev(uid, [`DTSTART;VALUE=DATE:${dICS(dia)}`, `DTEND;VALUE=DATE:${dICS(sumaDies(dia, 1))}`, `SUMMARY:${escICS(t.nom)}`, ...desc]);
    }
    L.push('END:VCALENDAR');
    return L.map(plega).join('\r\n') + '\r\n';
  }

  // ---------------- Seguretat: dades que vénen d'un fitxer ----------------
  const txt = (x, n) => String(x ?? '').replace(/[\u0000-\u001f]/g, ' ').slice(0, n);
  const idOk = (x) => String(x ?? '').replace(/[^\w-]/g, '').slice(0, 40) || nouId();
  /** Deixa un quadrant amb forma vàlida (o null si no ho és gens). */
  function sanejaQuadrant(q) {
    if (!q || typeof q !== 'object') return null;
    const o = { id: idOk(q.id), nom: txt(q.nom, 60) || 'Quadrant', plantilla: txt(q.plantilla, 10), inici: esData(q.inici) ? q.inici : iso(new Date()),
      festiusFesta: !!q.festiusFesta, torns: [], equips: [], persones: [], minims: {}, locals: [], canvis: {}, funcions: [], minimsF: {},
      descansH: q.descansH == null ? 12 : Math.max(0, Math.min(24, +q.descansH || 0)), festesN: q.festesN == null ? 6 : Math.max(0, Math.min(28, Math.round(+q.festesN || 0))),
      festesEn: [7, 14, 28].includes(+q.festesEn) ? +q.festesEn : 28, limitAbs: null };
    for (const t of Array.isArray(q.torns) ? q.torns.slice(0, 60) : []) {
      if (!t || typeof t !== 'object') continue;
      o.torns.push({ id: idOk(t.id), codi: txt(t.codi, 3) || '?', nom: txt(t.nom, 40) || '?', color: esColor(t.color) ? t.color : '#B9B2A5',
        i: esHora(t.i) ? t.i : '', f: esHora(t.f) ? t.f : '', i2: esHora(t.i2) ? t.i2 : '', f2: esHora(t.f2) ? t.f2 : '', feina: !!t.feina });
    }
    if (!o.torns.length) return null;
    const ids = new Set(o.torns.map((t) => t.id));
    o.cicle = (Array.isArray(q.cicle) ? q.cicle : []).slice(0, 400).map(String).filter((x) => ids.has(x));
    for (const e of Array.isArray(q.equips) ? q.equips.slice(0, 30) : []) if (e && typeof e === 'object') o.equips.push({ id: idOk(e.id), nom: txt(e.nom, 30) || '?', desf: Number.isFinite(+e.desf) ? Math.round(+e.desf) % 1000 : 0 });
    const eqs = new Set(o.equips.map((e) => e.id));
    for (const f of Array.isArray(q.funcions) ? q.funcions.slice(0, 40) : []) if (f && typeof f === 'object') o.funcions.push({ id: idOk(f.id), nom: txt(f.nom, 30) || '?' });
    const fns = new Set(o.funcions.map((f) => f.id));
    for (const p of Array.isArray(q.persones) ? q.persones.slice(0, 500) : []) {
      if (!p || typeof p !== 'object') continue;
      o.persones.push({ id: idOk(p.id), nom: txt(p.nom, 50) || '?', equip: eqs.has(String(p.equip)) ? String(p.equip) : '', hores: Number.isFinite(+p.hores) && +p.hores > 0 ? Math.min(4000, +p.hores) : 0,
        funcions: (Array.isArray(p.funcions) ? p.funcions : []).map(String).filter((f) => fns.has(f)), tel: txt(p.tel, 30).replace(/[^\d+ ()-]/g, ''),
        alta: esData(p.alta) ? p.alta : '', baixa: esData(p.baixa) ? p.baixa : '' });
    }
    for (const [k, v] of Object.entries(q.minims && typeof q.minims === 'object' ? q.minims : {})) if (ids.has(k) && +v > 0) o.minims[k] = Math.min(99, Math.round(+v));
    for (const [k, v] of Object.entries(q.minimsF && typeof q.minimsF === 'object' ? q.minimsF : {})) {
      if (!ids.has(k) || !v || typeof v !== 'object') continue;
      for (const [f, n] of Object.entries(v)) if (fns.has(f) && +n > 0) (o.minimsF[k] = o.minimsF[k] || {})[f] = Math.min(99, Math.round(+n));
    }
    if (q.limitAbs && typeof q.limitAbs === 'object' && +q.limitAbs.n > 0) o.limitAbs = { abs: idOk(q.limitAbs.abs), n: Math.min(99, Math.round(+q.limitAbs.n)) };
    for (const l of Array.isArray(q.locals) ? q.locals.slice(0, 100) : []) if (l && esData(l.dia)) o.locals.push({ dia: l.dia, nom: txt(l.nom, 40) });
    const pers = new Set(o.persones.map((p) => p.id));
    let n = 0;
    for (const [k, v] of Object.entries(q.canvis && typeof q.canvis === 'object' ? q.canvis : {})) {
      if (++n > 200000) break;
      const [p, dia] = k.split('|');
      if (!pers.has(p) || !esData(dia) || !v || typeof v !== 'object') continue;
      const c = {};
      if (v.t && ids.has(String(v.t))) c.t = String(v.t); else if (v.a) c.a = idOk(v.a);
      if (v.n) c.n = txt(v.n, 200);
      if (Object.keys(c).length) o.canvis[k] = c;
    }
    return o;
  }

  // ---------------- Importar persones (CSV o Excel ja llegit a files) ----------------
  /** CSV → files de text. Endevina el separador (; , o tabulador) i entén les cometes. */
  function llegeixTaula(text) {
    text = String(text || '').replace(/^\uFEFF/, '');
    const primera = text.split(/\r?\n/)[0] || '';
    const sep = [';', '\t', ','].map((c) => [c, primera.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
    const files = [];
    let fila = [], cel = '', cometes = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (cometes) {
        if (ch === '"') { if (text[i + 1] === '"') { cel += '"'; i++; } else cometes = false; } else cel += ch;
      } else if (ch === '"') cometes = true;
      else if (ch === sep) { fila.push(cel); cel = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; fila.push(cel); files.push(fila); fila = []; cel = ''; }
      else cel += ch;
      if (files.length > 5000) break;
    }
    if (cel || fila.length) { fila.push(cel); files.push(fila); }
    return files.filter((f) => f.some((x) => String(x).trim()));
  }
  const normT = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const COLUMNES = {
    nom: /^(nom|nombre|name|nom i cognoms|nombre y apellidos|persona|treballador|trabajador|employee|salarie|nom complet|full name)$/,
    equip: /^(equip|equipo|team|equipe|grup|grupo|group)$/,
    funcions: /^(funcio|funcions|funcion|funciones|rol|role|roles|lloc|puesto|poste|categoria|category|function|functions|skills?)$/,
    hores: /^(hores|horas|hours|heures|hores any|horas ano|hores conveni|horas convenio)$/,
    alta: /^(alta|inici|inicio|start|debut|data alta|fecha alta|start date|entrada|des de|desde|from)$/,
    baixa: /^(baixa|baja|fi|fin|end|data baixa|fecha baja|end date|sortida|salida|fins|hasta|until)$/,
    tel: /^(tel|telefon|telefono|phone|mobil|movil|mobile|telephone)$/,
  };
  /** Data de cel·la: AAAA-MM-DD, DD/MM/AAAA, DD-MM-AAAA, DD.MM.AAAA o número de sèrie d'Excel. */
  function dataCela(x) {
    const s = String(x ?? '').trim();
    if (!s) return '';
    let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
    if (m) { const d = `${m[1]}-${pad(+m[2])}-${pad(+m[3])}`; return esData(d) ? d : ''; }
    m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/.exec(s);
    if (m) { const a = m[3].length === 2 ? 2000 + +m[3] : +m[3]; const d = `${a}-${pad(+m[2])}-${pad(+m[1])}`; return esData(d) ? d : ''; }
    if (/^\d{5}(\.\d+)?$/.test(s)) { const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(+s) * 864e5); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; }
    return '';
  }
  /** Files (de CSV o Excel) → { persones, funcionsNoves }. No toca el quadrant. Si no hi ha capçalera, la 1a columna és el nom. */
  function personesDeTaula(files, q) {
    if (!files.length) return { persones: [], funcionsNoves: [] };
    const cap = files[0].map(normT), col = {};
    cap.forEach((c, i) => { for (const [k, re] of Object.entries(COLUMNES)) if (col[k] == null && re.test(c)) col[k] = i; });
    const ambCap = col.nom != null;
    if (!ambCap) col.nom = 0;
    const funcions = (q.funcions || []).map((f) => ({ ...f })), noves = [];
    const funcioDe = (nom) => {
      const n = normT(nom); if (!n) return null;
      let f = funcions.find((x) => normT(x.nom) === n);
      if (!f) { f = { id: nouId() + funcions.length, nom: String(nom).trim().slice(0, 30) }; funcions.push(f); noves.push(f); }
      return f.id;
    };
    const equipDe = (v) => {
      const n = normT(v); if (!n) return '';
      const e = (q.equips || []).find((x) => normT(x.nom) === n || normT(x.nom).split(' ').pop() === n);
      return e ? e.id : '';
    };
    const persones = [];
    for (const f of files.slice(ambCap ? 1 : 0, 2001)) {
      const nom = String(f[col.nom] ?? '').trim().slice(0, 50);
      if (!nom) continue;
      const v = (k) => (col[k] == null ? '' : f[col[k]]);
      const hores = Math.round(+String(v('hores')).replace(',', '.') || 0);
      persones.push({
        nom, equip: equipDe(v('equip')),
        funcions: [...new Set(String(v('funcions') || '').split(/[,;/|+]/).map(funcioDe).filter(Boolean))],
        hores: hores > 0 && hores <= 4000 ? hores : 0,
        alta: dataCela(v('alta')), baixa: dataCela(v('baixa')),
        tel: String(v('tel') ?? '').replace(/[^\d+ ()-]/g, '').slice(0, 30),
      });
    }
    return { persones, funcionsNoves: noves };
  }

  g.TORNS = { pad, iso, data, sumaDies, difDies, diaSet, minuts, diesMes, dies, mod, esData, esHora, esColor, nouId, pasqua, festiusAny, festiu,
    durada, esNit, tornDe, festaDe, TORNS_BASE, PLANTILLES, nouQuadrant, tornPatro, casella, posaCanvi, intercanvia, cobertura, mancances,
    recompte, aICS, sanejaQuadrant, fora, coberturaFuncions, descansos, excesAbs, bossa, llegeixTaula, personesDeTaula,
    sobrers, proposaSobrers, comparaSistema, tramsDia, coincidencies, resumCoinc };
})(typeof window !== 'undefined' ? window : globalThis);
