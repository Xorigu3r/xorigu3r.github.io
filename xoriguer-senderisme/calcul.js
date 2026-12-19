/* Xoriguer Esport — esports i càlculs purs (sense DOM): distància, temps en moviment, desnivell, ritmes,
 * parcials, zones de pulsacions, millors marques, calories, GPX. També es fa servir des de test.mjs (Node). */
'use strict';
(function (g) {
  // tipus: 'ritme' (min/km) o 'vel' (km/h). gps: si fa servir el GPS. llindar: velocitat (m/s) per sota de la qual hi ha autopausa.
  // met: equivalent metabòlic (calories sense pulsòmetre). nom: com es diu una sortida d'aquest esport (per al títol automàtic).
  const ESPORTS = [
    { id: 'correr', icona: '🏃', nom: 'Córrer', act: 'Cursa', tipus: 'ritme', gps: true, llindar: 0.9, met: 9.8, marques: true },
    { id: 'trail', icona: '⛰️', nom: 'Córrer per muntanya', act: 'Cursa per muntanya', tipus: 'ritme', gps: true, llindar: 0.6, met: 10.5, marques: true },
    { id: 'caminar', icona: '🚶', nom: 'Caminar', act: 'Caminada', tipus: 'ritme', gps: true, llindar: 0.4, met: 3.8 },
    { id: 'senderisme', icona: '🥾', nom: 'Senderisme', act: 'Excursió', tipus: 'ritme', gps: true, llindar: 0.3, met: 6.0 },
    { id: 'bici', bici: true, icona: '🚴', nom: 'Bicicleta de carretera', act: 'Sortida en bici', tipus: 'vel', gps: true, llindar: 0.9, met: 8.0 },
    { id: 'btt', bici: true, icona: '🚵', nom: 'Bicicleta de muntanya', act: 'Sortida en BTT', tipus: 'vel', gps: true, llindar: 0.8, met: 8.5 },
    { id: 'ebike', bici: true, icona: '⚡', nom: 'Bicicleta elèctrica', act: 'Sortida en bici elèctrica', tipus: 'vel', gps: true, llindar: 0.9, met: 4.5 },
    { id: 'patins', icona: '🛼', nom: 'Patinatge', act: 'Patinada', tipus: 'vel', gps: true, llindar: 1.0, met: 7.0 },
    { id: 'natacio', icona: '🏊', nom: 'Natació en aigües obertes', act: 'Nedada', tipus: 'ritme100', gps: true, llindar: 0.2, met: 7.0 },
    { id: 'caiac', icona: '🛶', nom: 'Caiac i rem', act: 'Sortida en caiac', tipus: 'vel', gps: true, llindar: 0.4, met: 5.0 },
    { id: 'esqui', icona: '⛷️', nom: 'Esquí', act: "Dia d'esquí", tipus: 'vel', gps: true, llindar: 0.8, met: 6.0 },
    { id: 'esquifons', icona: '🎿', nom: 'Esquí de fons i muntanya', act: 'Sortida amb esquís', tipus: 'ritme', gps: true, llindar: 0.4, met: 9.0 },
    { id: 'multiesport', multi: true, icona: '🔀', nom: 'Triatló i multiesport', act: 'Triatló', tipus: 'vel', gps: true, llindar: 0.3, met: 8.5 },
    { id: 'cinta', icona: '🏃‍♂️', nom: 'Cinta de córrer', act: 'Cinta', tipus: 'temps', gps: false, met: 9.0 },
    { id: 'gimnas', icona: '🏋️', nom: 'Gimnàs i força', act: 'Sessió de gimnàs', tipus: 'temps', gps: false, met: 5.0 },
    { id: 'interior', bici: true, icona: '🚲', nom: 'Bici estàtica', act: 'Bici estàtica', tipus: 'temps', gps: false, met: 7.0 },
    { id: 'altre', icona: '⭐', nom: 'Altres', act: 'Activitat', tipus: 'vel', gps: true, llindar: 0.5, met: 5.0 },
  ];
  const ESP = Object.fromEntries(ESPORTS.map((e) => [e.id, e]));
  const esport = (id) => ESP[id] || ESP.altre;

  // Distàncies de les millors marques (m)
  const MARQUES = [
    { d: 400, nom: '400 m' }, { d: 1000, nom: '1 km' }, { d: 1609.344, nom: '1 milla' }, { d: 5000, nom: '5 km' },
    { d: 10000, nom: '10 km' }, { d: 15000, nom: '15 km' }, { d: 21097.5, nom: 'Mitja marató' }, { d: 42195, nom: 'Marató' },
  ];

  // Millors marques en bici (m): el temps més ràpid en cada distància
  const MARQUES_BICI = [
    { d: 5000, nom: '5 km' }, { d: 10000, nom: '10 km' }, { d: 20000, nom: '20 km' }, { d: 40000, nom: '40 km' }, { d: 50000, nom: '50 km' },
    { d: 100000, nom: '100 km' }, { d: 160934.4, nom: '100 milles' }, { d: 200000, nom: '200 km' },
  ];

  // Millors potències (s)
  const MARQUES_POT = [{ s: 5, nom: '5 s' }, { s: 15, nom: '15 s' }, { s: 30, nom: '30 s' }, { s: 60, nom: '1 min' }, { s: 120, nom: '2 min' }, { s: 300, nom: '5 min' },
    { s: 600, nom: '10 min' }, { s: 1200, nom: '20 min' }, { s: 1800, nom: '30 min' }, { s: 3600, nom: '1 h' }];
  /** Zones de potència de Coggan: límits superiors de Z1..Z6 (Z7 per sobre). */
  function zonesPot(ftp) { return [0.55, 0.75, 0.90, 1.05, 1.20, 1.50].map((p) => Math.round(ftp * p)); }
  function zonaPot(w, lim) { let z = 1; for (const l of lim) if (w > l) z++; return z; }

  const R = 6371008.8;
  function dist(la1, lo1, la2, lo2) {
    const f1 = la1 * Math.PI / 180, f2 = la2 * Math.PI / 180, df = f2 - f1, dl = (lo2 - lo1) * Math.PI / 180;
    const a = Math.sin(df / 2) ** 2 + Math.cos(f1) * Math.cos(f2) * Math.sin(dl / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
  }

  /** Mitjana mòbil centrada (ignora els null). */
  function suavitza(v, fin) {
    const n = v.length, out = new Array(n);
    for (let i = 0; i < n; i++) {
      let s = 0, c = 0;
      for (let j = Math.max(0, i - fin); j <= Math.min(n - 1, i + fin); j++) if (v[j] != null) { s += v[j]; c++; }
      out[i] = c ? s / c : null;
    }
    return out;
  }

  /** Desnivell positiu i negatiu amb histèresi (ignora pujades i baixades més petites que `llindar` metres). */
  function desnivell(alt, llindar = 3) {
    let mes = 0, menys = 0, ref = null;
    for (const a of alt) {
      if (a == null) continue;
      if (ref == null) { ref = a; continue; }
      if (a - ref >= llindar) { mes += a - ref; ref = a; } else if (ref - a >= llindar) { menys += ref - a; ref = a; }
    }
    return { mes, menys };
  }

  /** Pulsacions a l'instant t (cerca binària a fc = [[t, bpm]...]); null si no n'hi ha a menys de 10 s. */
  function fcA(fc, t) {
    if (!fc || !fc.length) return null;
    let lo = 0, hi = fc.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (fc[m][0] < t) lo = m + 1; else hi = m; }
    let best = lo;
    if (lo > 0 && Math.abs(fc[lo - 1][0] - t) < Math.abs(fc[lo][0] - t)) best = lo - 1;
    return Math.abs(fc[best][0] - t) <= 10000 ? fc[best][1] : null;
  }

  /** Índex de la mostra de sensors més propera a t (sen = [[t, vel, cad, pot]...]); -1 si no n'hi ha a menys de tol ms. */
  function senIdx(sen, t, tol = 5000) {
    if (!sen || !sen.length) return -1;
    let lo = 0, hi = sen.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (sen[m][0] < t) lo = m + 1; else hi = m; }
    let b = lo;
    if (lo > 0 && Math.abs(sen[lo - 1][0] - t) < Math.abs(sen[lo][0] - t)) b = lo - 1;
    return Math.abs(sen[b][0] - t) <= tol ? b : -1;
  }
  /** Valor k (1 velocitat, 2 cadència, 3 potència) a l'instant t. */
  function senA(sen, t, k) { const i = senIdx(sen, t); return i < 0 ? null : sen[i][k]; }

  /** Xifres dels sensors de bici: cadència, potència (mitjana, màxima, normalitzada, treball, millors, zones) i velocitat màxima. */
  function analitzaSen(sen, perfil = {}) {
    const r = { teVel: false, teCad: false, tePot: false, cadMitjana: null, cadMax: null, potMitjana: null, potMax: null, potNP: null, treball: null,
      millorsPot: {}, tempsZonesPot: null, velSenMax: null, potSuau: null };
    if (!sen || !sen.length) return r;
    let sC = 0, nC = 0, mC = 0, sP = 0, nP = 0, mP = 0, kj = 0;
    const pot = [], vels = [];
    for (let i = 0; i < sen.length; i++) {
      const [t, v, c, p] = sen[i];
      const dt = i + 1 < sen.length ? Math.min(5000, sen[i + 1][0] - t) : 1000;
      if (v != null) { r.teVel = true; vels.push(v); }
      if (c != null) { r.teCad = true; if (c > 0) { sC += c; nC++; if (c > mC) mC = c; } }
      if (p != null) { r.tePot = true; sP += p; nP++; if (p > mP) mP = p; kj += p * dt / 1e6; pot.push(p); }
    }
    if (nC) { r.cadMitjana = Math.round(sC / nC); r.cadMax = mC; }
    if (vels.length >= 3) { let m = 0; for (let i = 1; i < vels.length - 1; i++) { const x = (vels[i - 1] + vels[i] + vels[i + 1]) / 3; if (x > m && x < 35) m = x; } r.velSenMax = m; }
    if (nP) {
      r.potMitjana = Math.round(sP / nP); r.potMax = mP; r.treball = Math.round(kj);
      // Potència normalitzada: mitjana mòbil de 30 s, a la quarta, mitjana, arrel quarta
      if (pot.length >= 30) {
        let acc = 0, s4 = 0, n4 = 0;
        for (let i = 0; i < pot.length; i++) {
          acc += pot[i]; if (i >= 30) acc -= pot[i - 30];
          if (i >= 29) { s4 += (acc / 30) ** 4; n4++; }
        }
        r.potNP = Math.round((s4 / n4) ** 0.25);
      }
      for (const m of MARQUES_POT) {
        if (pot.length < m.s) break;
        let acc = 0, best = 0;
        for (let i = 0; i < pot.length; i++) { acc += pot[i]; if (i >= m.s) acc -= pot[i - m.s]; if (i >= m.s - 1 && acc > best) best = acc; }
        r.millorsPot[m.s] = Math.round(best / m.s);
      }
      if (+perfil.ftp) {
        const lim = zonesPot(+perfil.ftp);
        r.tempsZonesPot = [0, 0, 0, 0, 0, 0, 0, 0];
        for (const p of pot) r.tempsZonesPot[zonaPot(p, lim)] += 1000;
      }
      // Potència suavitzada (10 s) per al gràfic, alineada amb sen
      r.potSuau = new Array(sen.length).fill(null);
      const q = []; let qs = 0;
      for (let i = 0; i < sen.length; i++) {
        const p = sen[i][3];
        if (p == null) continue;
        q.push(p); qs += p; if (q.length > 10) qs -= q.shift();
        r.potSuau[i] = qs / q.length;
      }
    }
    return r;
  }

  /** Temps (ms) que s'ha estat en pausa entre a i b. */
  function enPausa(pauses, a, b) {
    let s = 0;
    for (const [p0, p1raw] of pauses || []) {
      const p1 = p1raw || b;
      const x = Math.max(a, p0), y = Math.min(b, p1);
      if (y > x) s += y - x;
    }
    return s;
  }

  /** Zones: [límit inferior en bpm de Z1..Z5]. Karvonen si hi ha FC de repòs, si no % de la FC màxima. */
  function zones(fcMax, fcRep) {
    const pc = [0.5, 0.6, 0.7, 0.8, 0.9];
    return pc.map((p) => Math.round(fcRep ? fcRep + (fcMax - fcRep) * p : fcMax * p));
  }
  function zonaDe(bpm, lim) {
    if (!bpm) return 0;
    let z = 0;
    for (let i = 0; i < lim.length; i++) if (bpm >= lim[i]) z = i + 1;
    return z;
  }

  /** Calories: fórmula de Keytel amb pulsacions (si hi ha perfil), si no MET × pes × hores. */
  function calories(s, perfil, fcMitjana, treball) {
    const pes = +perfil.pes || 70, edat = +perfil.edat || 40, min = s.moviment / 60000;
    if (treball) return Math.round(treball);   // amb potenciòmetre: 1 kJ de treball ≈ 1 kcal gastada (rendiment del cos ~24 %)
    if (fcMitjana && perfil.pes && perfil.edat) {
      const k = perfil.sexe === 'd'
        ? (-20.4022 + 0.4472 * fcMitjana - 0.1263 * pes + 0.074 * edat)
        : (-55.0969 + 0.6309 * fcMitjana + 0.1988 * pes + 0.2017 * edat);
      const c = k / 4.184 * min;
      if (c > 0) return Math.round(c);
    }
    return Math.round(esport(s.esport).met * pes * min / 60);
  }

  /**
   * Analitza una sortida crua: {esport, inici, fi, moviment, punts: [[t, lat, lon, alt, acc, vel, nou]], fc: [[t, bpm]], pauses, voltes}
   * Retorna totes les xifres i les sèries per als gràfics.
   */
  function analitza(s, perfil = {}, opt = {}) {
    const P = (s.punts || []).filter((p) => p && (p[4] == null || p[4] <= 40));
    const n = P.length;
    const d = new Array(n).fill(0), tm = new Array(n).fill(0);
    for (let i = 1; i < n; i++) {
      const a = P[i - 1], b = P[i];
      const nou = b[6] === 1;
      d[i] = d[i - 1] + (nou ? 0 : dist(a[1], a[2], b[1], b[2]));
      let dt = b[0] - a[0];
      if (nou) dt = 0;
      else dt -= enPausa(s.pauses, a[0], b[0]);   // autopauses dins el tram
      tm[i] = tm[i - 1] + Math.max(0, dt);
    }
    let distancia = n ? d[n - 1] : 0, fontDist = 'gps';
    // Sensor de velocitat: la distància de la roda és més exacta. Amb GPS, s'escala el recorregut perquè hi quadri.
    const distRoda = s.revsRoda > 0 ? s.revsRoda * (s.circ || 2.105) : 0;
    if (distRoda > 50) {
      if (n > 1 && distancia > 50) {
        const f = distRoda / distancia;
        if (f > 0.8 && f < 1.25) { for (let i = 0; i < n; i++) d[i] *= f; distancia = distRoda; fontDist = 'roda'; }
      } else if (n < 2) { distancia = distRoda; fontDist = 'roda'; }
    }
    const SEN = analitzaSen(s.sen, perfil);
    const fi = s.fi || (n ? P[n - 1][0] : s.inici);
    const total = Math.max(0, fi - s.inici);
    let moviment = s.moviment || 0;
    if (!moviment) moviment = n > 1 ? tm[n - 1] : Math.max(0, total - enPausa(s.pauses, s.inici, fi));

    // Altitud: la del baròmetre (forma) ajustada al mapa d'elevacions o al GPS; si no, la del mapa d'elevacions; si no, la del GPS suavitzada.
    const dem = s.altDem && s.altDem.length === n ? s.altDem : null;
    const baro = altBaro(s.bar, P, dem);
    const fontAlt = baro ? 'baro' : dem ? 'dem' : 'gps';
    const altCrua = baro || dem || P.map((p) => p[3]);
    const alt = suavitza(altCrua, baro ? 2 : dem ? 1 : 4);
    const dn = desnivell(alt, baro ? 1.5 : dem ? 2 : 4);
    let altMax = null, altMin = null;
    for (const a of alt) if (a != null) { if (altMax == null || a > altMax) altMax = a; if (altMin == null || a < altMin) altMin = a; }

    // Velocitat suavitzada (finestra de ~10 s) per a la màxima i el gràfic
    const vel = new Array(n).fill(null);
    for (let i = 0, j0 = 0, j1 = 0; i < n; i++) {
      while (j0 < i && tm[i] - tm[j0] > 5000) j0++;
      while (j1 < n - 1 && tm[j1 + 1] - tm[i] <= 5000) j1++;
      const dd = d[j1] - d[j0], tt = (tm[j1] - tm[j0]) / 1000;
      vel[i] = tt >= 3 ? dd / tt : null;
    }
    let velMax = 0;
    for (const v of vel) if (v != null && v > velMax && v < 60) velMax = v;
    if (SEN.velSenMax) velMax = SEN.velSenMax;

    // Pulsacions
    const fc = s.fc || [];
    let fcSum = 0, fcN = 0, fcMax = 0;
    for (const [, b] of fc) { fcSum += b; fcN++; if (b > fcMax) fcMax = b; }
    const fcMitjana = fcN ? Math.round(fcSum / fcN) : null;
    let tempsZones = null;
    if (fcN && perfil.fcMax) {
      const lim = zones(+perfil.fcMax, +perfil.fcRep || 0);
      tempsZones = [0, 0, 0, 0, 0, 0];
      for (let i = 0; i < fc.length; i++) {
        const dt = i + 1 < fc.length ? Math.min(5000, fc[i + 1][0] - fc[i][0]) : 1000;
        tempsZones[zonaDe(fc[i][1], lim)] += dt;
      }
    }

    // Parcials (cada km o milla)
    const unitat = opt.unitat || 1000;
    const parcials = [];
    if (distancia >= unitat * 0.2) {
      let k = 1, i0 = 0, t0 = 0, a0 = alt[0];
      for (let i = 1; i < n; i++) {
        while (d[i] >= k * unitat) {
          const f = (k * unitat - d[i - 1]) / Math.max(1e-9, d[i] - d[i - 1]);
          const t = tm[i - 1] + f * (tm[i] - tm[i - 1]);
          const a = alt[i] != null && alt[i - 1] != null ? alt[i - 1] + f * (alt[i] - alt[i - 1]) : alt[i];
          parcials.push({ n: k, dist: unitat, temps: t - t0, desn: a != null && a0 != null ? a - a0 : null, fc: fcMitjanaEntre(fc, P[i0][0], P[i][0]) });
          t0 = t; a0 = a; i0 = i; k++;
        }
      }
      const resta = distancia - (k - 1) * unitat;
      if (resta >= unitat * 0.1 && n) {
        const a = alt[n - 1];
        parcials.push({ n: k, dist: resta, temps: tm[n - 1] - t0, desn: a != null && a0 != null ? a - a0 : null, fc: fcMitjanaEntre(fc, P[i0][0], P[n - 1][0]), parcial: true });
      }
    }

    // Voltes (botó «Volta»)
    const voltes = [];
    if (s.voltes && s.voltes.length) {
      const fites = [s.inici, ...s.voltes, fi];
      for (let v = 1; v < fites.length; v++) {
        const a = fites[v - 1], b = fites[v];
        const ia = idxTemps(P, a), ib = idxTemps(P, b);
        voltes.push({ n: v, temps: Math.max(0, b - a - enPausa(s.pauses, a, b)), dist: n ? d[ib] - d[ia] : 0, fc: fcMitjanaEntre(fc, a, b) });
      }
    }

    // Millors marques dins la sortida (a peu i en bici)
    const millorsDe = (llista) => {
      const out = {};
      for (const m of llista) {
        if (distancia < m.d) break;
        let best = Infinity, j = 0;
        for (let i = 0; i < n; i++) {
          while (j < n && d[j] - d[i] < m.d) j++;
          if (j >= n) break;
          const f = (d[i] + m.d - d[j - 1]) / Math.max(1e-9, d[j] - d[j - 1]);
          const t = tm[j - 1] + f * (tm[j] - tm[j - 1]) - tm[i];
          if (t > 0 && t < best) best = t;
        }
        if (best < Infinity) out[m.d] = Math.round(best);
      }
      return out;
    };
    const millors = esport(s.esport).marques || opt.totesMarques ? millorsDe(MARQUES) : {};
    const millorsBici = esport(s.esport).bici && n > 1 ? millorsDe(MARQUES_BICI) : {};

    // Sèries per als gràfics (màxim ~500 punts)
    const pas = Math.max(1, Math.ceil(n / 500));
    const serie = { d: [], t: [], alt: [], vel: [], fc: [], cad: [], pot: [], i: [] };
    for (let i = 0; i < n; i += pas) {
      serie.d.push(d[i]); serie.t.push(tm[i]); serie.alt.push(alt[i]); serie.fc.push(fcA(fc, P[i][0])); serie.i.push(i);
      const j = senIdx(s.sen, P[i][0]);
      serie.vel.push(j >= 0 && s.sen[j][1] != null ? s.sen[j][1] : vel[i]);
      serie.cad.push(j >= 0 ? s.sen[j][2] : null);
      serie.pot.push(j >= 0 && SEN.potSuau ? SEN.potSuau[j] : null);
    }
    // Sense GPS però amb sensors: gràfics per temps
    const serieSen = { t: [], vel: [], cad: [], pot: [] };
    if (n < 2 && s.sen && s.sen.length) {
      const ps = Math.max(1, Math.ceil(s.sen.length / 500));
      for (let i = 0; i < s.sen.length; i += ps) {
        const x = s.sen[i];
        serieSen.t.push(x[0] - s.inici - enPausa(s.pauses, s.inici, x[0])); serieSen.vel.push(x[1]); serieSen.cad.push(x[2]); serieSen.pot.push(SEN.potSuau ? SEN.potSuau[i] : x[3]);
      }
    }
    // Sense GPS: el gràfic de pulsacions va per temps
    const serieFc = { t: [], fc: [] };
    if (!n && fc.length) {
      const pf = Math.max(1, Math.ceil(fc.length / 500));
      for (let i = 0; i < fc.length; i += pf) { serieFc.t.push(fc[i][0] - s.inici - enPausa(s.pauses, s.inici, fc[i][0])); serieFc.fc.push(fc[i][1]); }
    }

    const r = {
      distancia, moviment, total, desnivellMes: dn.mes, desnivellMenys: dn.menys, altMax, altMin,
      velMitjana: moviment > 0 ? distancia / (moviment / 1000) : 0, velMax,
      fcMitjana, fcMax: fcN ? fcMax : null, tempsZones, parcials, voltes, millors, millorsBici, serie, serieFc, serieSen, fontDist,
      cadMitjana: SEN.cadMitjana, cadMax: SEN.cadMax, potMitjana: SEN.potMitjana, potMax: SEN.potMax, potNP: SEN.potNP, treball: SEN.treball,
      millorsPot: SEN.millorsPot, tempsZonesPot: SEN.tempsZonesPot, teVel: SEN.teVel, teCad: SEN.teCad, tePot: SEN.tePot,
      potKg: SEN.potMitjana && +perfil.pes ? SEN.potMitjana / +perfil.pes : null,
      punts: P, dist: d, tm, alt, fontAlt,
    };
    r.calories = calories({ esport: s.esport, moviment }, perfil, fcMitjana, SEN.treball);
    r.carrega = carrega(s, r, perfil);
    r.vo2 = vo2Fc(s, r, perfil);
    return r;
  }

  // ---------- Baròmetre ----------
  /** Altitud barimètrica per a cada punt (bar = [[t, hPa]...]), desplaçada perquè quadri amb el mapa d'elevacions o el GPS. null si no n'hi ha prou. */
  function altBaro(bar, P, dem) {
    if (!bar || bar.length < 20 || P.length < 10) return null;
    const hb = (p) => 44330.77 * (1 - Math.pow(p / 1013.25, 0.190263));
    const out = new Array(P.length).fill(null);
    let j = 0;
    for (let i = 0; i < P.length; i++) {
      const t = P[i][0];
      while (j < bar.length - 1 && bar[j + 1][0] <= t) j++;
      const a = bar[j], b = bar[Math.min(j + 1, bar.length - 1)];
      if (Math.abs(a[0] - t) > 60000 && Math.abs(b[0] - t) > 60000) continue;
      const f = b[0] > a[0] ? Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))) : 0;
      out[i] = hb(a[1] + f * (b[1] - a[1]));
    }
    const dif = [];
    for (let i = 0; i < P.length; i++) { const r = dem ? dem[i] : P[i][3]; if (r != null && out[i] != null) dif.push(r - out[i]); }
    if (dif.length < 5 || out.filter((x) => x != null).length < P.length * 0.8) return null;
    dif.sort((x, y) => x - y);
    const off = dif[dif.length >> 1];
    let prev = null;
    return out.map((x) => { if (x == null) return prev; prev = Math.round((x + off) * 10) / 10; return prev; });
  }

  // ---------- Càrrega d'entrenament, forma, VO₂ màx. ----------
  /** Càrrega d'una sortida en punts tipus TSS (100 ≈ una hora al llindar): potència > pulsacions (TRIMP) > esforç percebut > esport. */
  function carrega(s, a, perfil = {}) {
    const h = (a.moviment || 0) / 3600000;
    if (!h) return 0;
    const ftp = +perfil.ftp;
    if (a.potNP && ftp) { const IF = a.potNP / ftp; return Math.round(h * IF * IF * 100); }
    const fcMax = +perfil.fcMax, fcRep = +perfil.fcRep || 60, fc = s.fc || [];
    if (fcMax && fc.length > 30 && fcMax > fcRep + 20) {
      const k = perfil.sexe === 'd' ? 1.67 : 1.92;
      let trimp = 0;
      for (let i = 0; i < fc.length; i++) {
        const dt = (i + 1 < fc.length ? Math.min(5000, fc[i + 1][0] - fc[i][0]) : 1000) / 60000;
        const x = Math.max(0, Math.min(1.05, (fc[i][1] - fcRep) / (fcMax - fcRep)));
        trimp += dt * x * 0.64 * Math.exp(k * x);
      }
      const ref = 60 * 0.88 * 0.64 * Math.exp(k * 0.88);   // una hora al 88 % de la reserva
      return Math.round(trimp / ref * 100);
    }
    if (s.esforc) return Math.round(h * 60 * s.esforc / 4.2);   // RPE × minuts; 1 h a 7/10 ≈ 100
    const IF = { caminar: 0.55, senderisme: 0.65, ebike: 0.55, gimnas: 0.6, esqui: 0.6, caiac: 0.65 }[s.esport] || 0.72;
    return Math.round(h * IF * IF * 100);
  }

  /** VO₂ màx. estimat a partir d'una cursa amb pulsòmetre (equació de l'ACSM i % de la reserva de pulsacions). */
  function vo2Fc(s, a, perfil = {}) {
    if (!['correr', 'trail', 'cinta'].includes(s.esport) || !a.fcMitjana || a.moviment < 600000 || !a.distancia) return null;
    const fcMax = +perfil.fcMax, fcRep = +perfil.fcRep;
    if (!fcMax || !fcRep) return null;
    const v = a.velMitjana * 60, pend = a.distancia > 0 ? Math.min(0.15, (a.desnivellMes || 0) / a.distancia) : 0;
    const vo2 = 0.2 * v + 0.9 * v * pend * 0.5 + 3.5;
    const x = (a.fcMitjana - fcRep) / (fcMax - fcRep);
    if (x < 0.5 || x > 0.97) return null;
    const r = (vo2 - 3.5) / x + 3.5;
    return r > 20 && r < 90 ? Math.round(r * 10) / 10 : null;
  }

  /** VDOT de Daniels a partir d'un temps (ms) en una distància (m). */
  function vdot(d, ms) {
    const t = ms / 60000, v = d / t;
    if (!(t > 3.5) || !(v > 50)) return null;
    const vo2 = -4.60 + 0.182258 * v + 0.000104 * v * v;
    const pc = 0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t);
    return vo2 / pc;
  }
  /** Temps previst (ms) en una distància per a un VDOT. */
  function previsio(V, d) {
    let lo = d / 600 * 60000, hi = d / 40 * 60000;   // entre 600 i 40 m/min
    for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (vdot(d, m) > V) lo = m; else hi = m; }
    return Math.round((lo + hi) / 2);
  }
  /** El millor VDOT dels millors esforços (≥ 1,5 km) dels darrers `dies`. */
  function vdotDe(resums, ara = Date.now(), dies = 120) {
    let best = null;
    for (const r of resums) {
      if (!r.millors || r.inici < ara - dies * 864e5) continue;
      for (const [d, t] of Object.entries(r.millors)) {
        if (+d < 1500) continue;
        const v = vdot(+d, t);
        if (v && (!best || v > best.v)) best = { v, d: +d, t, id: r.id };
      }
    }
    return best;
  }

  const DIA = 864e5;
  function diaDe(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
  /** Forma (CTL, 42 dies), fatiga (ATL, 7 dies) i estat (TSB) dia a dia. Retorna els darrers `n` dies. */
  function forma(resums, n = 90, ara = Date.now()) {
    const avui = diaDe(ara);
    const carr = new Map();
    let primer = avui;
    for (const r of resums) { if (!r.carrega) continue; const d = diaDe(r.inici); carr.set(d, (carr.get(d) || 0) + r.carrega); if (d < primer) primer = d; }
    primer = Math.max(primer, avui - 400 * DIA);
    let ctl = 0, atl = 0;
    const out = [];
    for (let d = primer; d <= avui; d = diaDe(d + DIA * 1.5)) {
      const c = carr.get(d) || 0;
      const tsb = ctl - atl;    // l'estat d'avui és el d'abans d'entrenar
      ctl += (c - ctl) / 42; atl += (c - atl) / 7;
      out.push({ dia: d, carrega: c, ctl, atl, tsb });
    }
    return out.slice(-n);
  }
  /** Hores de recuperació recomanades després d'una sortida. */
  function recuperacio(carr, atl = 0, ctl = 0) {
    if (!carr) return 0;
    const h = carr * 0.45 * (1 + Math.max(0, atl - ctl) / 60) * (ctl > 0 ? Math.max(0.6, Math.min(1.4, 60 / Math.max(30, ctl))) : 1);
    return Math.round(Math.max(4, Math.min(96, h)));
  }

  // ---------- Entrenador: mira totes les sortides juntes i en treu consells ----------
  const GRUP_ENTR = { correr: 'peu', trail: 'peu', cinta: 'peu', bici: 'bici', btt: 'bici', interior: 'bici', ebike: 'bici' };
  const grupEntr = (e) => GRUP_ENTR[e] || e;
  /** 'fort' | 'mig' | 'suau' | null segons les zones de pulsacions, l'esforç o la càrrega per hora. */
  function intensitat(r) {
    const z = r.zonesFc, tot = z ? z.reduce((a, b) => a + b, 0) : 0;
    if (tot > 10 * 60000) {
      const fort = (z[4] + z[5]) / tot, suau = (z[0] + z[1] + z[2]) / tot;
      return fort >= 0.3 ? 'fort' : suau >= 0.7 ? 'suau' : 'mig';
    }
    if (r.esforc) return r.esforc >= 7 ? 'fort' : r.esforc <= 4 ? 'suau' : 'mig';
    const h = (r.moviment || 0) / 3600000;
    if (r.carrega && h > 0.25 && (r.potNP || r.fcMitjana)) { const x = r.carrega / h; return x >= 80 ? 'fort' : x <= 55 ? 'suau' : 'mig'; }
    return null;
  }
  /** Dues sortides fan el mateix recorregut? (sortida, punt del mig i distància) */
  function mateixaRuta(a, b) {
    const m = a.mini, n = b.mini;
    if (!m || !n || m.length < 4 || n.length < 4 || !a.distancia || !b.distancia) return false;
    if (Math.abs(a.distancia - b.distancia) > 0.12 * Math.max(a.distancia, b.distancia)) return false;
    if (dist(m[0][0], m[0][1], n[0][0], n[0][1]) > 400) return false;
    // tots els punts d'una a menys de 400 m de l'altra (en un sentit o l'altre)
    const prop = (p, q) => q.some((x) => dist(p[0], p[1], x[0], x[1]) < 400);
    const mostra = m.filter((_, i) => i % Math.max(1, Math.floor(m.length / 12)) === 0);
    return mostra.filter((p) => prop(p, n)).length >= mostra.length * 0.85;
  }
  /**
   * Consells a partir de totes les sortides: [{ id, nivell: 'alerta'|'consell'|'be', icona, txt, v, prio }]
   * txt és la clau en català (es tradueix a la interfície) i v les variables.
   */
  function entrenador(resums, ara = Date.now()) {
    const R = resums.filter((r) => r.inici <= ara && r.moviment > 5 * 60000).sort((a, b) => b.inici - a.inici);
    const out = [];
    const posa = (id, nivell, icona, txt, v, prio) => out.push({ id, nivell, icona, txt, v: v || {}, prio });
    if (R.length < 3) { posa('pocs', 'consell', '🌱', "Encara tinc poques sortides per conèixer-te. Quan en tinguis unes quantes més, et diré què pots millorar.", {}, 0); return out; }
    const dies = (n) => R.filter((r) => r.inici > ara - n * DIA);
    const darreres = dies(28);
    const h = (l) => l.reduce((s, r) => s + (r.moviment || 0), 0) / 3600000;

    // aturat
    const sense = Math.floor((ara - R[0].inici) / DIA);
    if (sense >= 10) posa('aturat', 'consell', '🛋', 'Fa {n} dies que no surts. Torna-hi a poc a poc: dues o tres sortides suaus abans de res fort.', { n: sense }, 70);

    // la mateixa volta, i a tope
    const g0 = grupEntr(R[0].esport), recents = dies(35).filter((r) => grupEntr(r.esport) === g0).slice(0, 8);
    if (recents.length >= 4) {
      const iguals = recents.filter((r) => mateixaRuta(r, recents[0]));
      const forts = iguals.filter((r) => intensitat(r) === 'fort').length;
      if (iguals.length >= 4 && forts >= Math.max(3, iguals.length * 0.6)) {
        posa('ruta-tope', 'alerta', '🔁', "Les darreres {n} sortides són la mateixa volta i gairebé totes a tope. Així el cos s'acostuma i deixes de millorar: fes-la un dia suau, un altre dia fes sèries curtes i, un cop per setmana, una de més llarga i tranquil·la.", { n: iguals.length }, 90);
      } else if (iguals.length >= 5) {
        posa('ruta', 'consell', '🗺', 'Les darreres {n} sortides són la mateixa volta. Canviar de recorregut (pujades, terreny, distància) fa treballar el cos d\'una altra manera. Prova una ruta circular nova a Rutes → 🔄.', { n: iguals.length }, 45);
      }
    }

    // intensitat de les darreres 4 setmanes
    const cls = darreres.map(intensitat).filter(Boolean);
    let tz = [0, 0, 0, 0, 0, 0];
    darreres.forEach((r) => { if (r.zonesFc) r.zonesFc.forEach((x, i) => { tz[i] += x; }); });
    const tzT = tz.reduce((a, b) => a + b, 0);
    if (tzT > 3 * 3600000) {
      const suau = (tz[0] + tz[1] + tz[2]) / tzT, mig = tz[3] / tzT;
      if (mig >= 0.35) posa('zona3', 'alerta', '🎯', "El {p} % del temps vas en zona 3: massa fort per ser suau i massa suau per millorar la velocitat. Els dies fàcils, ves més a poc a poc (zona 2), i els forts, fes-los forts de veritat.", { p: Math.round(mig * 100) }, 75);
      else if (suau < 0.6) posa('poc-suau', 'consell', '🐢', 'Només el {p} % del temps vas suau (zones 1–2). Els que milloren més fan prop del 80 % suau i el 20 % fort. Afegeix sortides tranquil·les on puguis parlar mentre vas.', { p: Math.round(suau * 100) }, 60);
      else if (suau > 0.92 && darreres.length >= 6) posa('tot-suau', 'consell', '⚡', 'Quasi tot el que fas és suau ({p} %). Per guanyar velocitat, posa-hi una sessió de sèries o de canvis de ritme cada setmana.', { p: Math.round(suau * 100) }, 40);
    } else if (cls.length >= 5) {
      const forts = cls.filter((x) => x === 'fort').length / cls.length;
      if (forts >= 0.7) posa('massa-fort', 'alerta', '🔥', "{p} de cada 10 sortides són fortes. Si cada dia vas a tope, no et recuperes i no avances: fes-ne com a molt 2 de fortes per setmana i la resta suaus.", { p: Math.round(forts * 10) }, 80);
      else if (forts === 0 && cls.length >= 6) posa('tot-suau', 'consell', '⚡', 'Quasi tot el que fas és suau ({p} %). Per guanyar velocitat, posa-hi una sessió de sèries o de canvis de ritme cada setmana.', { p: 100 }, 40);
    }

    // pujada de volum massa ràpida (temps en moviment)
    const set = h(dies(7)), abans = [1, 2, 3, 4].map((k) => h(R.filter((r) => r.inici <= ara - k * 7 * DIA && r.inici > ara - (k + 1) * 7 * DIA)));
    const mitja = abans.reduce((a, b) => a + b, 0) / 4;
    if (abans.filter((x) => x > 0).length >= 3 && mitja >= 1.5 && set > mitja * 1.4) {
      posa('volum', 'alerta', '📈', 'Aquesta setmana portes {a} h, i la mitjana de les 4 anteriors és de {b} h (+{p} %). Pujar tant de cop és la manera més fàcil de fer-se mal: no passis del 10–20 % més cada setmana.', { a: set.toFixed(1), b: mitja.toFixed(1), p: Math.round((set / mitja - 1) * 100) }, 85);
    }

    // forma i cansament
    const f = forma(R, 1, ara)[0];
    if (f && f.ctl > 15) {
      if (f.tsb < -30) posa('cansat', 'alerta', '😮‍💨', "Vas molt carregat (forma {t}). Els propers 2–3 dies, descansa o fes sortides molt suaus: és quan el cos assimila l'entrenament.", { t: Math.round(f.tsb) }, 95);
      else if (f.tsb > 15 && sense < 10) posa('fresc', 'be', '🚀', 'Estàs fresc i descansat (forma +{t}). És un bon moment per a una sortida forta, una prova o intentar una marca.', { t: Math.round(f.tsb) }, 30);
    }

    // dies seguits sense descans
    const D = new Set(R.map((r) => diaDe(r.inici)));
    let seguits = 0, d0 = diaDe(ara); if (!D.has(d0)) d0 = diaDe(d0 - DIA * 0.5);   // avui encara no compta en contra
    for (let d = d0; D.has(d); d = diaDe(d - DIA * 0.5)) seguits++;
    if (seguits >= 10) posa('descans', 'alerta', '🛌', 'Portes {n} dies seguits entrenant. El cos millora quan descansa: fes-ne almenys un de festa cada setmana.', { n: seguits }, 88);

    // sortida llarga
    const g = darreres.filter((r) => ['peu', 'bici'].includes(grupEntr(r.esport)));
    if (g.length >= 6) {
      const durs = R.filter((r) => ['peu', 'bici'].includes(grupEntr(r.esport))).slice(0, 40).map((r) => r.moviment).sort((a, b) => a - b);
      const med = durs[Math.floor(durs.length / 2)];
      const llarga = Math.max(med * 1.5, 75 * 60000);
      const darreraLl = R.find((r) => ['peu', 'bici'].includes(grupEntr(r.esport)) && r.moviment >= llarga);
      const setm = darreraLl ? Math.floor((ara - darreraLl.inici) / (7 * DIA)) : 99;
      if (setm >= 3) posa('llarga', 'consell', '🛣', setm >= 99 ? 'No has fet mai cap sortida llarga (més de {m} min). Una per setmana, tranquil·la, és el que més fa créixer la resistència.' : 'Fa {s} setmanes que no fas cap sortida llarga (més de {m} min). Una per setmana, tranquil·la, és el que més fa créixer la resistència.', { s: setm, m: Math.round(llarga / 60000 / 5) * 5 }, 55);
    }

    // eficiència: al mateix pols, més ràpid?
    for (const gr of ['peu', 'bici']) {
      const ef = (l) => { const x = l.filter((r) => grupEntr(r.esport) === gr && r.fcMitjana > 90 && r.distancia > 2000 && r.moviment > 15 * 60000 && (gr !== 'peu' || r.desnivell < r.distancia * 0.02) && intensitat(r) !== 'fort'); if (x.length < 3) return null; const v = x.map((r) => r.distancia / (r.moviment / 1000) / r.fcMitjana).sort((a, b) => a - b); return v[Math.floor(v.length / 2)]; };   // mediana: no la mou una sortida estranya
      const ara1 = ef(R.filter((r) => r.inici > ara - 30 * DIA)), abans1 = ef(R.filter((r) => r.inici <= ara - 60 * DIA && r.inici > ara - 120 * DIA));
      if (ara1 && abans1) {
        const p = Math.round((ara1 / abans1 - 1) * 100);
        if (Math.abs(p) > 25) continue;   // tant de canvi vol dir sortides de mena diferent, no millora real
        if (p >= 3) posa('millora-' + gr, 'be', '📊', gr === 'peu' ? 'Estàs millorant: amb les mateixes pulsacions corres un {p} % més ràpid que fa dos mesos.' : 'Estàs millorant: amb les mateixes pulsacions vas un {p} % més ràpid en bici que fa dos mesos.', { p }, 35);
        else if (p <= -5) posa('baixa-' + gr, 'consell', '📉', 'Amb les mateixes pulsacions vas un {p} % més lent que fa dos mesos. Pot ser cansament acumulat, calor o mal dormir: prova una setmana més suau.', { p: -p }, 50);
      }
    }

    // constància
    const setmanes = [0, 1, 2, 3].map((k) => R.filter((r) => r.inici <= ara - k * 7 * DIA && r.inici > ara - (k + 1) * 7 * DIA).length);
    if (setmanes.every((n) => n >= 3)) posa('constant', 'be', '💪', 'Fa 4 setmanes que surts 3 cops o més cada setmana. La constància és el que més compta: continua així.', {}, 20);

    // sense dades d'intensitat
    if (darreres.length >= 4 && cls.length < darreres.length / 2) posa('sense-fc', 'consell', '❤️', "No sé si vas fort o suau en moltes sortides. Fes servir un pulsòmetre o, en desar, posa l'esforç (1–10): així et podré aconsellar millor.", {}, 25);

    out.sort((a, b) => b.prio - a.prio);
    if (!out.some((x) => x.nivell !== 'be') ) posa('be', 'be', '✅', 'No veig res a corregir: barreges bé els dies suaus i els forts i vas augmentant a poc a poc. Continua així.', {}, 10);
    return out;
  }

  // ---------- Ratxes ----------
  function iniciSetmana(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }
  /** Setmanes i dies seguits amb alguna sortida: { setmanes, millorSetmanes, dies, millorDies } */
  function ratxes(resums, ara = Date.now()) {
    const S = new Set(resums.map((r) => iniciSetmana(r.inici))), D = new Set(resums.map((r) => diaDe(r.inici)));
    const seguides = (set, ara0, pas) => {
      let k = ara0; if (!set.has(k)) k = pas(k, -1);   // la d'ara encara no compta en contra
      let n = 0; while (set.has(k)) { n++; k = pas(k, -1); }
      return n;
    };
    // +3 dies / +12 h: evita els canvis d'hora d'estiu
    const pasS2 = (k, s) => iniciSetmana(k + s * 7 * DIA + 3 * DIA);
    const pasD2 = (k, s) => diaDe(k + s * DIA + 12 * 3600e3);
    const millor = (set, pas) => {
      const ks = [...set].sort((a, b) => a - b);
      let b = 0, c = 0, ant = null;
      for (const k of ks) { c = ant != null && pas(ant, 1) === k ? c + 1 : 1; ant = k; if (c > b) b = c; }
      return b;
    };
    return { setmanes: seguides(S, iniciSetmana(ara), pasS2), millorSetmanes: millor(S, pasS2), dies: seguides(D, diaDe(ara), pasD2), millorDies: millor(D, pasD2) };
  }

  // ---------- Rutes i segments ----------
  /** Distància (m) d'un punt a un tram a–b en un pla local. */
  function aTram(lat, lon, a, b) {
    const kx = Math.cos(lat * Math.PI / 180) * 111320, ky = 110540;
    const px = (lon - a[1]) * kx, py = (lat - a[0]) * ky, bx = (b[1] - a[1]) * kx, by = (b[0] - a[0]) * ky;
    const L = bx * bx + by * by;
    const t = L ? Math.max(0, Math.min(1, (px * bx + py * by) / L)) : 0;
    const ex = px - t * bx, ey = py - t * by;
    return { d: Math.sqrt(ex * ex + ey * ey), t };
  }
  /** Prepara una ruta [[lat, lon]...]: distància acumulada. */
  function preparaRuta(pts) {
    const d = [0];
    for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + dist(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]));
    return { pts, d, total: d[d.length - 1] || 0 };
  }
  /** On som respecte d'una ruta: { fora (m), prog (m recorreguts de la ruta), i (tram) }. Busca prop de `ih` si es dona. */
  function aRuta(R, lat, lon, ih) {
    const n = R.pts.length;
    if (n < 2) return null;
    let a = 0, b = n - 1;
    if (ih != null && ih >= 0) { a = Math.max(0, ih - 150); b = Math.min(n - 1, ih + 300); }
    let best = null;
    for (let i = a; i < b; i++) {
      const x = aTram(lat, lon, R.pts[i], R.pts[i + 1]);
      if (!best || x.d < best.fora) best = { fora: x.d, i, prog: R.d[i] + x.t * (R.d[i + 1] - R.d[i]) };
    }
    if (ih != null && best && best.fora > 60) { const g = aRuta(R, lat, lon, null); if (g && g.fora < best.fora) return g; }
    return best;
  }
  /** Busca el millor pas per un segment dins d'una sortida analitzada. Retorna { temps, i, j } o null. */

  // ---------- Lliga personal de segments ----------
  // Cada passada per un segment dona punts: 10 per passar-hi, +50 si és el teu millor temps, +25 a menys del 2 %, +10 a menys del 5 %.
  // Cada mes, si arribes a l'objectiu de la divisió, puges; si no arribes a un terç, baixes. Els mesos sense cap passada no compten.
  const LLIGA_OBJ = [null, 400, 280, 190, 120, 70, 40];     // índex = divisió (1 la millor, 6 la primera)
  const LLIGA_INICI = 6;
  function puntsPassada(t, millor) {
    if (millor == null) return { p: 10, tipus: 'primera' };
    if (t < millor) return { p: 60, tipus: 'marca' };
    if (t <= millor * 1.02) return { p: 35, tipus: 'prop' };
    if (t <= millor * 1.05) return { p: 20, tipus: 'bona' };
    return { p: 10, tipus: '' };
  }
  function ligaSegments(resums, ara = Date.now()) {
    const ord = (resums || []).filter((r) => r.segs && Object.keys(r.segs).length).sort((a, b) => a.inici - b.inici);
    const millor = {}, mesos = [];
    const clau = (t) => { const d = new Date(t); return d.getFullYear() * 12 + d.getMonth(); };
    let div = LLIGA_INICI, cur = null;
    const tanca = (m) => {
      const obj = LLIGA_OBJ[m.div];
      m.obj = obj;
      if (m.passades === 0) m.canvi = 0;
      else if (m.punts >= obj && m.div > 1) m.canvi = -1;          // puja (divisió més baixa = millor)
      else if (m.punts < obj / 3 && m.div < LLIGA_INICI) m.canvi = 1;
      else m.canvi = 0;
      div = m.div + m.canvi;
    };
    for (const r of ord) {
      const k = clau(r.inici);
      if (!cur || cur.k !== k) {
        if (cur) tanca(cur);
        // mesos sense cap sortida amb segments: queden com a descans
        if (cur) for (let x = cur.k + 1; x < k; x++) mesos.push({ k: x, div, punts: 0, passades: 0, marques: 0, obj: LLIGA_OBJ[div], canvi: 0, llista: [] });
        cur = { k, div, punts: 0, passades: 0, marques: 0, llista: [] };
        mesos.push(cur);
      }
      for (const [g, t] of Object.entries(r.segs)) {
        if (!(t > 0)) continue;
        const x = puntsPassada(t, millor[g]);
        cur.punts += x.p; cur.passades++; if (x.tipus === 'marca') cur.marques++;
        cur.llista.push({ g, t, id: r.id, inici: r.inici, p: x.p, tipus: x.tipus, abans: millor[g] == null ? null : millor[g] });
        if (millor[g] == null || t < millor[g]) millor[g] = t;
      }
    }
    const kAra = clau(ara);
    if (cur && cur.k < kAra) { tanca(cur); for (let x = cur.k + 1; x <= kAra; x++) mesos.push({ k: x, div, punts: 0, passades: 0, marques: 0, obj: LLIGA_OBJ[div], canvi: 0, llista: [] }); }
    if (!mesos.length) mesos.push({ k: kAra, div, punts: 0, passades: 0, marques: 0, obj: LLIGA_OBJ[div], canvi: 0, llista: [] });
    const actual = mesos[mesos.length - 1];
    actual.obj = LLIGA_OBJ[actual.div]; actual.enCurs = true; delete actual.canvi;
    for (const m of mesos) { m.any = Math.floor(m.k / 12); m.mes = m.k % 12; }
    return { mesos, actual, millor, millorDiv: Math.min(...mesos.map((m) => m.div)) };
  }

  function cercaSegment(seg, a) {
    const P = a.punts, n = P.length, sp = seg.pts;
    if (n < 2 || !sp || sp.length < 2) return null;
    const ini = sp[0], fi = sp[sp.length - 1];
    const mostres = sp.filter((_, k) => k % Math.max(1, Math.floor(sp.length / 20)) === 0);
    let best = null;
    for (let i = 0; i < n; i++) {
      if (dist(P[i][1], P[i][2], ini[0], ini[1]) > 25) continue;
      // el punt més proper a l'inici d'aquest pas
      let i0 = i, dmin = Infinity;
      while (i < n && dist(P[i][1], P[i][2], ini[0], ini[1]) <= 25) { const x = dist(P[i][1], P[i][2], ini[0], ini[1]); if (x < dmin) { dmin = x; i0 = i; } i++; }
      let j0 = -1, dj = Infinity;
      for (let j = i0 + 1; j < n && a.dist[j] - a.dist[i0] <= seg.dist * 1.3; j++) {
        const x = dist(P[j][1], P[j][2], fi[0], fi[1]);
        if (x <= 25 && x < dj) { dj = x; j0 = j; } else if (j0 >= 0 && x > 40) break;
      }
      if (j0 < 0) continue;
      const dd = a.dist[j0] - a.dist[i0];
      if (dd < seg.dist * 0.85 || dd > seg.dist * 1.2) continue;
      let ok = true;
      for (const m of mostres) {
        let prop = false;
        for (let k = i0; k <= j0 && !prop; k++) if (dist(P[k][1], P[k][2], m[0], m[1]) <= 40) prop = true;
        if (!prop) { ok = false; break; }
      }
      if (!ok) continue;
      const t = a.tm[j0] - a.tm[i0];
      if (t > 0 && (!best || t < best.temps)) best = { temps: Math.round(t), i: i0, j: j0 };
    }
    return best;
  }

  // ---------- Entrenaments ----------
  /** Converteix un entrenament ({escalfa, rep, treball, descans, refreda}) en una llista de passos. Cada tram: {tipus: 'temps'|'dist'|'obert', valor (ms o m), obj}. */
  function passosPla(e) {
    const out = [];
    const tram = (t, nom, extra) => { if (t && (t.tipus === 'obert' || +t.valor > 0)) out.push(Object.assign({ nom, tipus: t.tipus, valor: +t.valor || 0, obj: t.obj || null }, extra)); };
    if (!e) return out;
    if (e.passos) return e.passos.slice();
    tram(e.escalfa, 'Escalfament');
    const n = Math.max(1, +e.rep || 1);
    for (let k = 1; k <= n; k++) {
      tram(e.treball, 'Treball', { n: k, de: n });
      if (k < n || !e.refreda || !(+e.refreda.valor > 0 || e.refreda.tipus === 'obert')) tram(e.descans, 'Recuperació', { n: k, de: n });
    }
    tram(e.refreda, 'Refredament');
    return out;
  }
  /** Durada i distància aproximades d'un entrenament (velocitat de referència en m/s). */
  function duradaPla(passos, v = 3) {
    let t = 0, d = 0;
    for (const p of passos) { if (p.tipus === 'temps') { t += p.valor; d += p.valor / 1000 * v; } else if (p.tipus === 'dist') { d += p.valor; t += p.valor / v * 1000; } }
    return { t, d };
  }

  // ---------- Temps de referència (corredor virtual) ----------
  /** A partir d'una sortida analitzada: temps en moviment (ms) cada 50 m. */
  function referencia(a) {
    const d = [], t = [];
    if (!a || a.punts.length < 2) return null;
    let k = 0;
    for (let i = 0; i < a.punts.length; i++) while (a.dist[i] >= k * 50) { d.push(Math.round(k * 50)); t.push(Math.round(a.tm[i])); k++; }
    return { d, t, total: a.distancia, temps: a.moviment };
  }
  /** Temps de la referència a la distància x (interpolat). */
  function tempsRef(ref, x) {
    if (!ref || !ref.d.length) return null;
    if (ref.pas) return x / ref.pas * 1000;
    if (x >= ref.d[ref.d.length - 1]) return null;
    const k = Math.floor(x / 50), f = (x - k * 50) / 50;
    return ref.t[k] + f * ((ref.t[k + 1] || ref.t[k]) - ref.t[k]);
  }

  function idxTemps(P, t) {
    let lo = 0, hi = P.length - 1;
    if (hi < 0) return 0;
    while (lo < hi) { const m = (lo + hi) >> 1; if (P[m][0] < t) lo = m + 1; else hi = m; }
    return lo;
  }
  function fcMitjanaEntre(fc, a, b) {
    let s = 0, c = 0;
    for (const [t, v] of fc || []) if (t >= a && t <= b) { s += v; c++; }
    return c ? Math.round(s / c) : null;
  }

  /** Simplifica un recorregut (Douglas-Peucker en metres aproximats) per a les miniatures: [[lat, lon]...]. */
  function simplifica(pts, tol) {
    if (pts.length < 3) return pts.slice();
    const lat0 = pts[0][0] * Math.PI / 180, kx = Math.cos(lat0) * 111320, ky = 110540;
    const xy = pts.map((p) => [p[1] * kx, p[0] * ky]);
    const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
    const pila = [[0, pts.length - 1]];
    while (pila.length) {
      const [a, b] = pila.pop();
      let max = 0, idx = -1;
      const [x1, y1] = xy[a], [x2, y2] = xy[b], dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy || 1e-9;
      for (let i = a + 1; i < b; i++) {
        const t = Math.max(0, Math.min(1, ((xy[i][0] - x1) * dx + (xy[i][1] - y1) * dy) / L));
        const ex = x1 + t * dx - xy[i][0], ey = y1 + t * dy - xy[i][1], e = ex * ex + ey * ey;
        if (e > max) { max = e; idx = i; }
      }
      if (idx >= 0 && max > tol * tol) { keep[idx] = 1; pila.push([a, idx], [idx, b]); }
    }
    return pts.filter((_, i) => keep[i]);
  }

  /** Resum petit que es desa a part (llista, progrés i rècords sense haver de llegir tots els punts). */
  /** Trams d'una sortida multiesport (triatló...): els límits són les voltes. Transicions = 'T'. */
  const MULTI = {
    triatlo: { nom: 'Triatló', trams: ['natacio', 'T', 'bici', 'T', 'correr'] },
    duatlo: { nom: 'Duatló', trams: ['correr', 'T', 'bici', 'T', 'correr'] },
    aquatlo: { nom: 'Aquatló', trams: ['natacio', 'T', 'correr'] },
    cros: { nom: 'Triatló de cros', trams: ['natacio', 'T', 'btt', 'T', 'trail'] },
  };
  function tramsMulti(s, a) {
    if (!s.multi || !s.multi.trams) return null;
    const fi = s.fi || s.inici;
    const fites = [s.inici, ...(s.voltes || []).filter((t) => t > s.inici && t < fi), fi];
    const P = a.punts || [], D = a.dist || [];
    const out = [];
    for (let k = 1; k < fites.length; k++) {
      const t0 = fites[k - 1], t1 = fites[k];
      const ia = P.length ? idxTemps(P, t0) : 0, ib = P.length ? idxTemps(P, t1) : 0;
      const dist = P.length > 1 ? Math.max(0, (D[ib] || 0) - (D[ia] || 0)) : 0;
      const temps = Math.max(0, t1 - t0 - enPausa(s.pauses, t0, t1));
      out.push({ n: k, esport: s.multi.trams[k - 1] || 'altre', t0, t1, temps, dist, vel: temps > 0 ? dist / (temps / 1000) : 0, fc: fcMitjanaEntre(s.fc || [], t0, t1) });
    }
    return out;
  }

  function resum(s, a) {
    const pts = a.punts.map((p) => [p[1], p[2]]);
    let mini = simplifica(pts, Math.max(5, a.distancia / 400));
    if (mini.length > 120) mini = mini.filter((_, i) => i % Math.ceil(mini.length / 120) === 0 || i === mini.length - 1);
    return {
      id: s.id, esport: s.esport, titol: s.titol, inici: s.inici, fi: s.fi, notes: s.notes || '', esforc: s.esforc || null,
      multi: s.multi ? s.multi.tipus : null, trams: s.multi ? (tramsMulti(s, a) || []).map((x) => ({ e: x.esport, t: x.temps, d: Math.round(x.dist) })) : null,
      distancia: Math.round(a.distancia), moviment: a.moviment, total: a.total,
      desnivell: Math.round(a.desnivellMes), velMax: a.velMax, fcMitjana: a.fcMitjana, fcMax: a.fcMax,
      calories: a.calories, millors: a.millors, mini: mini.map((p) => [+p[0].toFixed(5), +p[1].toFixed(5)]),
      sensor: s.sensor || null,
      potMitjana: a.potMitjana, potNP: a.potNP, potMax: a.potMax, cadMitjana: a.cadMitjana, treball: a.treball, millorsPot: a.millorsPot,
      v: 4, millorsBici: a.millorsBici, zonesFc: a.tempsZones, altMax: a.altMax != null ? Math.round(a.altMax) : null, velMitjana: a.velMitjana,
      carrega: a.carrega, vo2: a.vo2, material: s.material || null, etiquetes: s.etiquetes && s.etiquetes.length ? s.etiquetes : null, segs: s.segs || null, temps: s.temps ? { t: s.temps.t, c: s.temps.c } : null,
      fotos: s.fotos ? s.fotos.length : 0, pla: s.pla ? s.pla.nom : null, colls: s.colls ? s.colls.map((c) => ({ n: c.n, e: c.e })) : null,
    };
  }

  // ---------- GPX ----------
  const xml = (s) => String(s).replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
  const GPX_TIPUS = { correr: 'running', trail: 'trail_running', caminar: 'walking', senderisme: 'hiking', bici: 'cycling', btt: 'mountain_biking',
    ebike: 'e_biking', patins: 'inline_skating', natacio: 'swimming', caiac: 'kayaking', esqui: 'alpine_skiing', esquifons: 'nordic_skiing' };

  function aGpx(s) {
    const P = s.punts || [], fc = s.fc || [];
    const alt = s.altDem && s.altDem.length === P.length ? s.altDem : null;
    let o = '<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Xoriguer Esport" xmlns="http://www.topografix.com/GPX/1/1"'
      + ' xmlns:gpxtpx="http://www.garmin.com/xmlschemas/TrackPointExtension/v1">\n'
      + `  <metadata><name>${xml(s.titol || '')}</name><time>${new Date(s.inici).toISOString()}</time></metadata>\n`
      + `  <trk><name>${xml(s.titol || '')}</name><type>${GPX_TIPUS[s.esport] || 'other'}</type>\n    <trkseg>\n`;
    P.forEach((p, i) => {
      if (i > 0 && p[6] === 1) o += '    </trkseg>\n    <trkseg>\n';
      const e = alt ? alt[i] : p[3];
      const b = fcA(fc, p[0]), c = senA(s.sen, p[0], 2), w = senA(s.sen, p[0], 3);
      const tpx = b || c != null ? `<gpxtpx:TrackPointExtension>${b ? `<gpxtpx:hr>${b}</gpxtpx:hr>` : ''}${c != null ? `<gpxtpx:cad>${c}</gpxtpx:cad>` : ''}</gpxtpx:TrackPointExtension>` : '';
      o += `      <trkpt lat="${p[1].toFixed(7)}" lon="${p[2].toFixed(7)}">${e != null ? `<ele>${(+e).toFixed(1)}</ele>` : ''}<time>${new Date(p[0]).toISOString()}</time>`
        + (tpx || w != null ? `<extensions>${w != null ? `<power>${w}</power>` : ''}${tpx}</extensions>` : '') + '</trkpt>\n';
    });
    o += '    </trkseg>\n  </trk>\n</gpx>\n';
    return o;
  }

  // ---------- FIT (Garmin Connect, Wahoo, TrainingPeaks...) ----------
  const FIT_EPOCA = 631065600000;
  // esport → [sport, sub_sport] del perfil FIT
  const FIT_ESPORT = { correr: [1, 0], trail: [1, 3], caminar: [11, 0], senderisme: [17, 0], bici: [2, 7], btt: [2, 8], ebike: [21, 0], patins: [30, 0],
    natacio: [5, 18], multiesport: [18, 0], T: [3, 0], caiac: [41, 0], esqui: [13, 0], esquifons: [12, 0], cinta: [1, 1], gimnas: [10, 20], interior: [2, 6], altre: [0, 0] };
  const FIT_CRC = [0x0000, 0xCC01, 0xD801, 0x1400, 0xF001, 0x3C00, 0x2800, 0xE401, 0xA001, 0x6C00, 0x7800, 0xB401, 0x5000, 0x9C01, 0x8801, 0x4400];
  function crcFit(bytes, ini = 0, fi = bytes.length, crc = 0) {
    for (let i = ini; i < fi; i++) {
      const b = bytes[i];
      let t = FIT_CRC[crc & 0xF]; crc = (crc >> 4) & 0x0FFF; crc = crc ^ t ^ FIT_CRC[b & 0xF];
      t = FIT_CRC[crc & 0xF]; crc = (crc >> 4) & 0x0FFF; crc = crc ^ t ^ FIT_CRC[(b >> 4) & 0xF];
    }
    return crc;
  }
  /**
   * Fitxer FIT d'activitat: file_id, events (inici, pauses, final), un «record» per punt (posició, altitud, distància, velocitat,
   * pulsacions, cadència, potència), voltes, sessió i activitat. `a` = analitza(s). opt.amaga(t) → true per no posar-hi la posició (zones privades).
   * Retorna un Uint8Array.
   */
  function aFit(s, a, opt = {}) {
    const B = [];
    const u8 = (x) => B.push(x & 0xff);
    const u16 = (x) => { u8(x); u8(x >>> 8); };
    const u32 = (x) => { u16(x & 0xffff); u16((x >>> 16) & 0xffff); };
    const T = { enum: [0x00, 1, 0xff, 0, 254], u8: [0x02, 1, 0xff, 0, 254], u16: [0x84, 2, 0xffff, 0, 65534], s32: [0x85, 4, 0x7fffffff, -2147483647, 2147483646],
      u32: [0x86, 4, 0xffffffff, 0, 4294967294], u32z: [0x8c, 4, 0, 1, 4294967295] };
    const defs = {};
    const defineix = (loc, glob, camps) => {
      u8(0x40 | loc); u8(0); u8(0); u16(glob); u8(camps.length);
      for (const [num, t] of camps) { u8(num); u8(T[t][1]); u8(T[t][0]); }
      defs[loc] = camps;
    };
    const escriu = (loc, vals) => {
      u8(loc);
      for (const [num, t] of defs[loc]) {
        const [, mida, inv, mn, mx] = T[t];
        let v = vals[num];
        v = v == null || !isFinite(v) ? inv : Math.max(mn, Math.min(mx, Math.round(v)));
        if (mida === 1) u8(v); else if (mida === 2) u16(v); else u32(v >>> 0);
      }
    };
    const ts = (t) => Math.max(0, Math.round((t - FIT_EPOCA) / 1000));
    const semi = (g) => g * 2147483648 / 180;
    const [sport, sub] = FIT_ESPORT[s.esport] || FIT_ESPORT.altre;
    const P = a.punts || [], D = a.dist || [], AL = a.alt || [], fc = s.fc || [], sen = s.sen || [];
    const inici = s.inici, fi = s.fi || inici + 1000;
    const amaga = opt.amaga || (() => false);

    // file_id
    defineix(0, 0, [[0, 'enum'], [1, 'u16'], [2, 'u16'], [3, 'u32z'], [4, 'u32']]);
    escriu(0, { 0: 4, 1: 255, 2: 1, 3: (Math.floor(inici / 1000) % 2147483647) || 1, 4: ts(inici) });
    // event: inici del cronòmetre
    defineix(1, 21, [[253, 'u32'], [0, 'enum'], [1, 'enum']]);
    escriu(1, { 253: ts(inici), 0: 0, 1: 0 });

    // records
    defineix(2, 20, [[253, 'u32'], [0, 's32'], [1, 's32'], [2, 'u16'], [3, 'u8'], [4, 'u8'], [5, 'u32'], [6, 'u16'], [7, 'u16']]);
    const pauses = (s.pauses || []).map((p) => [p[0], p[1] || fi]).sort((x, y) => x[0] - y[0]);
    let ip = 0, darrer = -1;
    const pausesFins = (t) => {
      while (ip < pauses.length && pauses[ip][0] <= t) {
        const [p0, p1] = pauses[ip++];
        escriu(1, { 253: ts(p0), 0: 0, 1: 4 });
        escriu(1, { 253: ts(Math.min(p1, fi)), 0: 0, 1: 0 });
      }
    };
    const record = (t, v) => {
      const k = ts(t);
      if (k <= darrer) return;
      pausesFins(t);
      darrer = k;
      v[253] = k;
      escriu(2, v);
    };
    const hrA = (t) => fcA(fc, t);
    if (P.length > 1) {
      for (let i = 0; i < P.length; i++) {
        const p = P[i], t = p[0], j = senIdx(sen, t);
        const vs = j >= 0 && sen[j][1] != null ? sen[j][1] : p[5] != null ? p[5]
          : i > 0 && t > P[i - 1][0] ? (D[i] - D[i - 1]) / ((t - P[i - 1][0]) / 1000) : null;
        const pos = !amaga(t);
        record(t, { 0: pos ? semi(p[1]) : null, 1: pos ? semi(p[2]) : null, 2: AL[i] != null ? (AL[i] + 500) * 5 : null, 3: hrA(t),
          4: j >= 0 ? sen[j][2] : null, 5: D[i] != null ? D[i] * 100 : null, 6: vs != null ? vs * 1000 : null, 7: j >= 0 ? sen[j][3] : null });
      }
    } else {
      // sense GPS: un record per lectura dels sensors (o de les pulsacions); distància amb la velocitat de la roda
      const base = sen.length ? sen.map((x) => x[0]) : fc.map((x) => x[0]);
      const dist = []; let acc = 0;
      base.forEach((t, i) => { const j = sen.length ? i : -1; if (i && j >= 0 && sen[j][1] != null) acc += sen[j][1] * Math.min(5, (t - base[i - 1]) / 1000); dist.push(acc); });
      const f = acc > 0 && a.distancia > 0 ? a.distancia / acc : acc > 0 ? 1 : 0;
      base.forEach((t, i) => {
        const j = sen.length ? i : -1;
        record(t, { 3: hrA(t), 4: j >= 0 ? sen[j][2] : null, 5: f ? dist[i] * f * 100 : null, 6: j >= 0 && sen[j][1] != null ? sen[j][1] * 1000 : null, 7: j >= 0 ? sen[j][3] : null });
      });
    }
    pausesFins(fi);
    escriu(1, { 253: ts(fi), 0: 0, 1: 4 });

    // voltes (una de sola si no n'hi ha)
    const fites = [inici, ...(s.voltes || []).filter((t) => t > inici && t < fi), fi];
    const nv = fites.length - 1;
    let pujaTot = 0, baixaTot = 0;
    for (let i = 1; i < AL.length; i++) if (AL[i] != null && AL[i - 1] != null) { const d = AL[i] - AL[i - 1]; if (d > 0) pujaTot += d; else baixaTot -= d; }
    const fPuja = pujaTot ? (a.desnivellMes || 0) / pujaTot : 0, fBaixa = baixaTot ? (a.desnivellMenys || 0) / baixaTot : 0;
    const finestra = (t0, t1) => {
      const r = { hrS: 0, hrN: 0, hrMax: 0, cadS: 0, cadN: 0, potS: 0, potN: 0, potMax: 0, velMax: 0, puja: 0, baixa: 0, d0: null, d1: null };
      for (const x of fc) if (x[0] >= t0 && x[0] <= t1) { r.hrS += x[1]; r.hrN++; r.hrMax = Math.max(r.hrMax, x[1]); }
      for (const x of sen) if (x[0] >= t0 && x[0] <= t1) {
        if (x[2] > 0) { r.cadS += x[2]; r.cadN++; }
        if (x[3] != null) { r.potS += x[3]; r.potN++; r.potMax = Math.max(r.potMax, x[3]); }
        if (x[1] != null) r.velMax = Math.max(r.velMax, x[1]);
      }
      for (let i = 0; i < P.length; i++) {
        if (P[i][0] < t0 || P[i][0] > t1) continue;
        if (r.d0 == null) r.d0 = D[i];
        r.d1 = D[i];
        if (P[i][5] != null) r.velMax = Math.max(r.velMax, P[i][5]);
        if (i && P[i - 1][0] >= t0 && AL[i] != null && AL[i - 1] != null) { const d = AL[i] - AL[i - 1]; if (d > 0) r.puja += d; else r.baixa -= d; }
      }
      return r;
    };
    defineix(3, 19, [[253, 'u32'], [254, 'u16'], [0, 'enum'], [1, 'enum'], [2, 'u32'], [7, 'u32'], [8, 'u32'], [9, 'u32'], [11, 'u16'], [13, 'u16'], [14, 'u16'],
      [15, 'u8'], [16, 'u8'], [17, 'u8'], [19, 'u16'], [20, 'u16'], [21, 'u16'], [22, 'u16'], [25, 'enum']]);
    for (let k = 0; k < nv; k++) {
      const t0 = fites[k], t1 = fites[k + 1], w = finestra(t0, t1), vo = a.voltes && a.voltes[k];
      const temps = nv === 1 ? a.moviment : vo ? vo.temps : t1 - t0 - enPausa(s.pauses, t0, t1);
      const dist = nv === 1 ? a.distancia : vo ? vo.dist : w.d1 != null ? w.d1 - w.d0 : 0;
      escriu(3, { 253: ts(t1), 254: k, 0: 9, 1: 1, 2: ts(t0), 7: t1 - t0, 8: temps, 9: dist * 100,
        11: a.calories && a.moviment ? a.calories * temps / a.moviment : null, 13: temps > 0 ? dist / (temps / 1000) * 1000 : null,
        14: w.velMax ? w.velMax * 1000 : null, 15: w.hrN ? w.hrS / w.hrN : null, 16: w.hrMax || null, 17: w.cadN ? w.cadS / w.cadN : null,
        19: w.potN ? w.potS / w.potN : null, 20: w.potN ? w.potMax : null, 21: nv === 1 ? a.desnivellMes : w.puja * fPuja, 22: nv === 1 ? a.desnivellMenys : w.baixa * fBaixa,
        25: s.multi && s.multi.trams && s.multi.trams[k] ? (FIT_ESPORT[s.multi.trams[k]] || FIT_ESPORT.altre)[0] : sport });
    }
    // sessió
    const p0 = P.find((p) => !amaga(p[0]));
    defineix(4, 18, [[253, 'u32'], [254, 'u16'], [0, 'enum'], [1, 'enum'], [2, 'u32'], [3, 's32'], [4, 's32'], [5, 'enum'], [6, 'enum'], [7, 'u32'], [8, 'u32'], [9, 'u32'],
      [11, 'u16'], [14, 'u16'], [15, 'u16'], [16, 'u8'], [17, 'u8'], [18, 'u8'], [20, 'u16'], [21, 'u16'], [22, 'u16'], [23, 'u16'], [25, 'u16'], [26, 'u16'], [34, 'u16']]);
    escriu(4, { 253: ts(fi), 254: 0, 0: 8, 1: 1, 2: ts(inici), 3: p0 ? semi(p0[1]) : null, 4: p0 ? semi(p0[2]) : null, 5: sport, 6: sub,
      7: fi - inici, 8: a.moviment, 9: a.distancia * 100, 11: a.calories, 14: a.velMitjana ? a.velMitjana * 1000 : null, 15: a.velMax ? a.velMax * 1000 : null,
      16: a.fcMitjana, 17: a.fcMax, 18: a.cadMitjana, 20: a.potMitjana, 21: a.potMax, 22: a.desnivellMes, 23: a.desnivellMenys, 25: 0, 26: nv, 34: a.potNP });
    // activitat
    defineix(5, 34, [[253, 'u32'], [0, 'u32'], [1, 'u16'], [2, 'enum'], [3, 'enum'], [4, 'enum'], [5, 'u32']]);
    const tz = opt.tzMin != null ? opt.tzMin : -new Date(fi).getTimezoneOffset();
    escriu(5, { 253: ts(fi), 0: a.moviment, 1: 1, 2: 0, 3: 26, 4: 1, 5: ts(fi) + tz * 60 });

    // capçalera i CRC
    const n = B.length, out = new Uint8Array(14 + n + 2);
    const H = [14, 0x10, 2093 & 0xff, 2093 >> 8, n & 0xff, (n >>> 8) & 0xff, (n >>> 16) & 0xff, (n >>> 24) & 0xff, 0x2E, 0x46, 0x49, 0x54];
    out.set(H, 0);
    const hc = crcFit(out, 0, 12); out[12] = hc & 0xff; out[13] = hc >> 8;
    out.set(B, 14);
    const c = crcFit(out, 0, 14 + n); out[14 + n] = c & 0xff; out[15 + n] = c >> 8;
    return out;
  }

  /** Llegeix un GPX (o TCX senzill) i retorna una sortida crua. */
  function deGpx(text, DOMParserC) {
    const doc = new (DOMParserC || DOMParser)().parseFromString(text, 'application/xml');
    const nom = (doc.querySelector('trk > name') || doc.querySelector('metadata > name') || doc.querySelector('Activity > Id') || {}).textContent || '';
    const tipus = ((doc.querySelector('trk > type') || {}).textContent || (doc.querySelector('Activity') || { getAttribute: () => '' }).getAttribute('Sport') || '').toLowerCase();
    const punts = [], fc = [], sen = [];
    const segs = doc.getElementsByTagName('trkseg');
    const llegeix = (pt, nou) => {
      const tEl = pt.getElementsByTagName('time')[0] || pt.getElementsByTagName('Time')[0];
      const t = tEl ? Date.parse(tEl.textContent) : NaN;
      let lat = pt.getAttribute && pt.getAttribute('lat'), lon = pt.getAttribute && pt.getAttribute('lon');
      if (lat == null) { const la = pt.getElementsByTagName('LatitudeDegrees')[0], lo = pt.getElementsByTagName('LongitudeDegrees')[0]; lat = la && la.textContent; lon = lo && lo.textContent; }
      const eEl = pt.getElementsByTagName('ele')[0] || pt.getElementsByTagName('AltitudeMeters')[0];
      let hrEl = null, cadEl = null, potEl = null;
      for (const el of pt.getElementsByTagName('*')) {
        if (!hrEl && (/(^|:)hr$/i.test(el.tagName) || el.tagName === 'Value' && el.parentNode && /HeartRateBpm/.test(el.parentNode.tagName))) hrEl = el;
        else if (!cadEl && /(^|:)(cad|Cadence)$/i.test(el.tagName)) cadEl = el;
        else if (!potEl && /(^|:)(power|Watts)$/i.test(el.tagName)) potEl = el;
      }
      if (isNaN(t)) return;
      if (lat != null && lon != null) punts.push([t, +lat, +lon, eEl ? +eEl.textContent : null, 5, null, nou ? 1 : 0]);
      if (hrEl && +hrEl.textContent > 0) fc.push([t, +hrEl.textContent]);
      if (cadEl || potEl) sen.push([t, null, cadEl ? Math.round(+cadEl.textContent) : null, potEl ? Math.round(+potEl.textContent) : null]);
    };
    if (segs.length) for (const sg of segs) { let pr = true; for (const pt of sg.getElementsByTagName('trkpt')) { llegeix(pt, pr); pr = false; } }
    else { let pr = true; for (const pt of doc.getElementsByTagName('Trackpoint')) { llegeix(pt, pr); pr = false; } }
    if (!punts.length && !fc.length) return null;
    punts.sort((a, b) => a[0] - b[0]);
    const inici = punts.length ? punts[0][0] : fc[0][0], fi = punts.length ? punts[punts.length - 1][0] : fc[fc.length - 1][0];
    const mapa = [['run', 'correr'], ['trail', 'trail'], ['walk', 'caminar'], ['hik', 'senderisme'], ['mountain', 'btt'], ['bik', 'bici'], ['cycl', 'bici'],
      ['swim', 'natacio'], ['kayak', 'caiac'], ['row', 'caiac'], ['ski', 'esqui'], ['skat', 'patins']];
    let esp = (mapa.find(([k]) => tipus.includes(k)) || [0, punts.length ? 'altre' : 'gimnas'])[1];
    if (sen.some((x) => x[3] != null) && !ESP[esp].bici) esp = punts.length ? 'bici' : 'interior';
    // Temps en moviment: sense les aturades de més de 10 s
    let mov = 0;
    for (let i = 1; i < punts.length; i++) {
      const dt = punts[i][0] - punts[i - 1][0];
      const dd = dist(punts[i - 1][1], punts[i - 1][2], punts[i][1], punts[i][2]);
      if (punts[i][6] !== 1 && !(dt > 10000 && dd / (dt / 1000) < 0.3)) mov += dt;
    }
    sen.sort((a, b) => a[0] - b[0]);
    return { esport: esp, titol: nom.trim(), inici, fi, moviment: mov || (fi - inici), punts, fc, sen, pauses: [], voltes: [], importada: true };
  }

  /** Llegeix una ruta d'un GPX (trkpt, rtept o wpt, amb hora o sense): { nom, pts: [[lat, lon, ele|null]...] } */
  function rutaDeGpx(text, DOMParserC) {
    const doc = new (DOMParserC || DOMParser)().parseFromString(text, 'application/xml');
    const nom = ((doc.querySelector('trk > name') || doc.querySelector('rte > name') || doc.querySelector('metadata > name') || {}).textContent || '').trim();
    let els = [...doc.getElementsByTagName('trkpt')];
    if (els.length < 2) els = [...doc.getElementsByTagName('rtept')];
    if (els.length < 2) els = [...doc.getElementsByTagName('Trackpoint')];
    const pts = [];
    for (const e of els) {
      let lat = e.getAttribute('lat'), lon = e.getAttribute('lon');
      if (lat == null) { const la = e.getElementsByTagName('LatitudeDegrees')[0], lo = e.getElementsByTagName('LongitudeDegrees')[0]; lat = la && la.textContent; lon = lo && lo.textContent; }
      if (lat == null || lon == null || isNaN(+lat) || isNaN(+lon)) continue;
      const el = e.getElementsByTagName('ele')[0] || e.getElementsByTagName('AltitudeMeters')[0];
      pts.push([+lat, +lon, el && !isNaN(+el.textContent) ? +el.textContent : null]);
    }
    return pts.length >= 2 ? { nom, pts } : null;
  }
  function rutaAGpx(r) {
    let o = '<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Xoriguer Esport" xmlns="http://www.topografix.com/GPX/1/1">\n'
      + `  <metadata><name>${xml(r.nom || '')}</name></metadata>\n  <trk><name>${xml(r.nom || '')}</name>\n    <trkseg>\n`;
    for (const p of r.pts) o += `      <trkpt lat="${(+p[0]).toFixed(6)}" lon="${(+p[1]).toFixed(6)}">${p[2] != null ? `<ele>${(+p[2]).toFixed(1)}</ele>` : ''}</trkpt>\n`;
    return o + '    </trkseg>\n  </trk>\n</gpx>\n';
  }

  // ---------- Pujades (coldetector) ----------
  /** Pujades d'un perfil (d i e en m): de mínim a màxim, amb ≥ minDesn m i ≥ minPend de pendent mitjà.
   * Les baixades de menys de 15 m no la tallen. Retorna [{ i0, i1, d0, d1, e0, e1, desn, llarg, pend }] */
  function pujades(d, e, minDesn = 50, minPend = 0.03) {
    const out = [], n = Math.min(d.length, e.length);
    let iMin = -1, iMax = -1;
    const tanca = () => {
      if (iMin < 0 || iMax <= iMin) return;
      let a = iMin;
      while (a < iMax && e[a + 1] != null && e[a + 1] - e[iMin] < 3) a++;     // treu el pla del principi
      const desn = e[iMax] - e[a], llarg = d[iMax] - d[a];
      if (desn >= minDesn && llarg > 0 && desn / llarg >= minPend) out.push({ i0: a, i1: iMax, d0: d[a], d1: d[iMax], e0: e[a], e1: e[iMax], desn, llarg, pend: desn / llarg });
    };
    for (let i = 0; i < n; i++) {
      if (e[i] == null) continue;
      if (iMin < 0) { iMin = iMax = i; continue; }
      if (e[i] > e[iMax]) iMax = i;
      if (iMax === iMin && e[i] < e[iMin]) { iMin = iMax = i; continue; }
      if (e[i] < e[iMin] && e[iMax] - e[iMin] < 15) { iMin = iMax = i; continue; }
      if (e[iMax] - e[i] > 15) { tanca(); iMin = iMax = i; }
    }
    tanca();
    return out;
  }
  /** Rumb (graus) de a cap a b. */
  function rumb(la1, lo1, la2, lo2) {
    const f1 = la1 * Math.PI / 180, f2 = la2 * Math.PI / 180, dl = (lo2 - lo1) * Math.PI / 180;
    const y = Math.sin(dl) * Math.cos(f2), x = Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }

  // ---------- Girs d'una ruta (navegació pas a pas sense dades de carrers) ----------
  /** Girs a partir de la forma del traçat: [[prog (m), codi]] amb codi R/L (gira), SR/SL (lleuger), HR/HL (fort), U (mitja volta).
   * No avisa de les ziga-zagues de muntanya (girs alterns a menys de 150 m) ni de les corbes llargues. */
  function girsDeRuta(pts) {
    const R = preparaRuta(pts.map((p) => [p[0], p[1]]));
    if (R.total < 100) return [];
    // punts cada 10 m
    const m = [], pas = 10;
    for (let x = 0, i = 0; x <= R.total; x += pas) {
      while (i < R.d.length - 2 && R.d[i + 1] < x) i++;
      const f = (x - R.d[i]) / Math.max(1e-9, R.d[i + 1] - R.d[i]);
      m.push([R.pts[i][0] + f * (R.pts[i + 1][0] - R.pts[i][0]), R.pts[i][1] + f * (R.pts[i + 1][1] - R.pts[i][1]), x]);
    }
    const ang = new Array(m.length).fill(0);
    for (let i = 3; i < m.length - 3; i++) {
      const a = rumb(m[i - 3][0], m[i - 3][1], m[i][0], m[i][1]), b = rumb(m[i][0], m[i][1], m[i + 3][0], m[i + 3][1]);
      ang[i] = ((b - a + 540) % 360) - 180;
    }
    let girs = [];
    for (let i = 4; i < m.length - 4; i++) {
      const v = Math.abs(ang[i]);
      if (v < 35 || v < Math.abs(ang[i - 1]) || v < Math.abs(ang[i + 1])) continue;
      // corba llarga (el canvi es reparteix en molts metres): no és un gir de cruïlla
      let cum = 0;
      for (let k = i - 8; k <= i + 8; k++) if (k > 0 && k < m.length && Math.sign(ang[k]) === Math.sign(ang[i])) cum += Math.abs(ang[k]) / 3;
      if (cum > v * 2.6 && v < 80) continue;
      girs.push({ d: m[i][2], a: ang[i] });
    }
    // un gir per lloc
    const net = [];
    for (const g of girs) { const u = net[net.length - 1]; if (u && g.d - u.d < 40) { if (Math.abs(g.a) > Math.abs(u.a)) net[net.length - 1] = g; } else net.push(g); }
    // ziga-zagues: girs de signe contrari a menys de 150 m
    const fora = new Set();
    for (let i = 1; i < net.length; i++) if (net[i].d - net[i - 1].d < 150 && Math.sign(net[i].a) !== Math.sign(net[i - 1].a) && Math.abs(net[i].a) > 60 && Math.abs(net[i - 1].a) > 60) { fora.add(i); fora.add(i - 1); }
    return net.filter((g, i) => !fora.has(i) && g.d > 30 && g.d < R.total - 20).map((g) => {
      const v = Math.abs(g.a), c = g.a > 0 ? 'R' : 'L';
      return [Math.round(g.d), v > 160 ? 'U' : v < 55 ? 'S' + c : v > 125 ? 'H' + c : c];
    });
  }

  // ---------- FIT (Garmin, Strava, Wahoo...) ----------
  /** Llegeix un fitxer FIT (ArrayBuffer) i en treu una sortida crua com deGpx. */
  function deFit(buf) {
    const v = new DataView(buf), n = v.byteLength;
    if (n < 14) return null;
    const hlen = v.getUint8(0);
    if (String.fromCharCode(v.getUint8(8), v.getUint8(9), v.getUint8(10), v.getUint8(11)) !== '.FIT') return null;
    const fi = Math.min(n, hlen + v.getUint32(4, true));
    const defs = {}, punts = [], fc = [], sen = [];
    let o = hlen, esportFit = null, darrerT = 0;
    const EPOCA = 631065600000;
    const llegeix = (tipus, mida, pos, le) => {
      const bt = tipus & 0x1f;
      if (bt === 0 || bt === 2 || bt === 10 || bt === 13) { const x = v.getUint8(pos); return x === 0xff ? null : x; }
      if (bt === 1) { const x = v.getInt8(pos); return x === 0x7f ? null : x; }
      if (bt === 3) { const x = v.getInt16(pos, le); return x === 0x7fff ? null : x; }
      if (bt === 4 || bt === 11) { const x = v.getUint16(pos, le); return x === 0xffff ? null : x; }
      if (bt === 5) { const x = v.getInt32(pos, le); return x === 0x7fffffff ? null : x; }
      if (bt === 6 || bt === 12) { const x = v.getUint32(pos, le); return x === 0xffffffff ? null : x; }
      return null;
    };
    while (o < fi) {
      const h = v.getUint8(o++);
      if (h & 0x80) {                       // capçalera comprimida (temps relatiu)
        const loc = (h >> 5) & 3, d = defs[loc]; if (!d) return null;
        const r = llegeixMissatge(d, o); o += d.mida;
        if (r) { r[253] = darrerT ? (darrerT & ~0x1f) + (h & 0x1f) + ((h & 0x1f) < (darrerT & 0x1f) ? 32 : 0) : null; tracta(d.glob, r); }
        continue;
      }
      const loc = h & 0x0f;
      if (h & 0x40) {                       // definició
        const le = v.getUint8(o + 1) === 0, glob = v.getUint16(o + 2, le), nc = v.getUint8(o + 4);
        o += 5;
        const camps = []; let mida = 0;
        for (let k = 0; k < nc; k++) { camps.push([v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2)]); mida += v.getUint8(o + 1); o += 3; }
        if (h & 0x20) { const nd = v.getUint8(o++); for (let k = 0; k < nd; k++) { mida += v.getUint8(o + 1); camps.push([-1, v.getUint8(o + 1), 0]); o += 3; } }
        defs[loc] = { le, glob, camps, mida };
      } else {
        const d = defs[loc]; if (!d) return null;
        const r = llegeixMissatge(d, o); o += d.mida;
        if (r) tracta(d.glob, r);
      }
    }
    function llegeixMissatge(d, pos) {
      if (pos + d.mida > n) return null;
      const r = {};
      for (const [num, mida, tipus] of d.camps) { if (num >= 0 && mida <= 4) r[num] = llegeix(tipus, mida, pos, d.le); pos += mida; }
      return r;
    }
    function tracta(glob, r) {
      if (r[253] != null) darrerT = r[253];
      if (glob === 12 || glob === 18) { if (r[5] != null && esportFit == null) esportFit = r[5]; if (glob === 12 && r[0] != null) esportFit = r[0]; }
      if (glob !== 20 || r[253] == null) return;
      const t = EPOCA + r[253] * 1000, k = 180 / 2147483648;
      const alt = r[78] != null ? r[78] / 5 - 500 : r[2] != null ? r[2] / 5 - 500 : null;
      const vel = r[73] != null ? r[73] / 1000 : r[6] != null ? r[6] / 1000 : null;
      if (r[0] != null && r[1] != null) punts.push([t, r[0] * k, r[1] * k, alt != null ? Math.round(alt * 10) / 10 : null, 5, vel, punts.length ? 0 : 1]);
      if (r[3] != null && r[3] > 0) fc.push([t, r[3]]);
      if (r[4] != null || r[7] != null) sen.push([t, null, r[4] != null ? r[4] : null, r[7] != null ? r[7] : null]);
    }
    if (!punts.length && !fc.length && !sen.length) return null;
    const tot = punts.concat(fc, sen).map((x) => x[0]);
    const inici = Math.min(...tot), fiT = Math.max(...tot);
    const ESP_FIT = { 1: 'correr', 2: 'bici', 5: 'natacio', 11: 'caminar', 17: 'senderisme', 13: 'esqui', 12: 'esquifons', 30: 'patins', 41: 'caiac', 10: 'gimnas', 21: 'ebike' };
    let esp = ESP_FIT[esportFit] || (sen.some((x) => x[3] != null) ? 'bici' : punts.length ? 'altre' : 'gimnas');
    if (!punts.length && esp === 'bici') esp = 'interior';
    if (!punts.length && esp === 'correr') esp = 'cinta';
    let mov = 0;
    for (let i = 1; i < punts.length; i++) {
      const dt = punts[i][0] - punts[i - 1][0], dd = dist(punts[i - 1][1], punts[i - 1][2], punts[i][1], punts[i][2]);
      if (!(dt > 10000 && dd / (dt / 1000) < 0.3)) mov += dt;
    }
    return { esport: esp, titol: '', inici, fi: fiT, moviment: mov || (fiT - inici), punts, fc, sen, pauses: [], voltes: [], importada: true };
  }

  // ---------- Zones de ritme ----------
  /** Límits (m/s) de les zones de ritme a partir del ritme de llindar (vL, m/s): inici de Z2..Z5.
   * Z1 recuperació (> 129 % del temps per km del llindar), Z2 suau (114–129 %), Z3 tempo (106–113 %), Z4 llindar (99–105 %), Z5 VO₂ (< 99 %). */
  function zonesRitme(vL) { return [vL / 1.29, vL / 1.14, vL / 1.06, vL / 0.99]; }
  const zonaRitme = (v, lim) => { let z = 1; for (const l of lim) if (v >= l) z++; return z; };
  /** Temps (ms) a cada zona de ritme d'una sortida analitzada: [_, Z1..Z5]. */
  function tempsZonesRitme(a, lim) {
    const out = [0, 0, 0, 0, 0, 0], n = a.punts.length;
    if (n < 3) return null;
    for (let i = 1; i < n; i++) {
      const dt = a.tm[i] - a.tm[i - 1];
      if (dt <= 0 || dt > 30000) continue;
      const k = Math.max(0, i - 5), v = (a.dist[i] - a.dist[k]) / Math.max(0.001, (a.tm[i] - a.tm[k]) / 1000);
      if (v < 0.3) continue;
      out[zonaRitme(v, lim)] += dt;
    }
    return out;
  }
  /** Ritme de llindar (m/s) a partir d'un VDOT: el que aguantaries una hora. */
  function velLlindar(V) {
    let lo = 5000, hi = 25000;
    for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (previsio(V, m) < 3600e3) lo = m; else hi = m; }
    return (lo + hi) / 2 / 3600;
  }

  // ---------- Ritme ajustat al desnivell (GAP) ----------
  /** Cost energètic de córrer amb pendent i (Minetti 2002), J/kg/m. En pla: 3,6. */
  function costPendent(i) { i = Math.max(-0.45, Math.min(0.45, i)); return 155.4 * i ** 5 - 30.4 * i ** 4 - 43.3 * i ** 3 + 46.3 * i ** 2 + 19.5 * i + 3.6; }
  /** Distància equivalent en pla acumulada (m) per a cada punt: d (m acumulats) i alt (m). Pendent mesurat en ±25 m. */
  function distEquivalent(d, alt) {
    const n = Math.min(d.length, alt.length), eq = n ? [0] : [];
    let a = 0, b = 0;
    for (let i = 1; i < n; i++) {
      while (a < i && d[i] - d[a] > 25) a++;
      if (b < i) b = i;
      while (b < n - 1 && d[b] - d[i] < 25) b++;
      let aa = a; while (aa < i && alt[aa] == null) aa++;
      let bb = b; while (bb > i && alt[bb] == null) bb--;
      const g = alt[aa] != null && alt[bb] != null && d[bb] - d[aa] > 5 ? (alt[bb] - alt[aa]) / (d[bb] - d[aa]) : 0;
      eq.push(eq[i - 1] + (d[i] - d[i - 1]) * costPendent(g) / 3.6);
    }
    return eq;
  }
  /** Categoria d'una pujada (com als grans tours): HC, 1, 2, 3, 4 o '' segons llargada (m) × pendent (%). */
  function categoriaPujada(llarg, pend) {
    const s = llarg * pend * 100;
    return s >= 80000 ? 'HC' : s >= 64000 ? '1' : s >= 32000 ? '2' : s >= 16000 ? '3' : s >= 8000 ? '4' : '';
  }
  /** Quins punts es poden ensenyar: fora de les zones privades ({lat, lon, r}) i a més de `marge` m de l'inici i del final. null = tots. */
  function mascaraPrivada(P, zones, marge) {
    zones = zones || []; marge = +marge || 0;
    if (!P.length || (!zones.length && !marge)) return null;
    const d = [0];
    for (let i = 1; i < P.length; i++) d.push(d[i - 1] + dist(P[i - 1][1], P[i - 1][2], P[i][1], P[i][2]));
    const tot = d[d.length - 1];
    return P.map((p, i) => d[i] >= marge && tot - d[i] >= marge && !zones.some((z) => dist(p[1], p[2], z.lat, z.lon) < z.r));
  }

  // ---------- Formats ----------
  function durada(ms, ambSegons = true) {
    const s = Math.round((ms || 0) / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
    if (h) return `${h}:${String(m).padStart(2, '0')}` + (ambSegons ? `:${String(ss).padStart(2, '0')}` : '');
    return `${m}:${String(ss).padStart(2, '0')}`;
  }
  /** Durada llarga per als totals: «12 h 05 min» */
  function duradaLlarga(ms) {
    const m = Math.round((ms || 0) / 60000), h = Math.floor(m / 60);
    return h ? `${h} h ${String(m % 60).padStart(2, '0')} min` : `${m} min`;
  }
  /** Ritme (s per unitat) a partir de m/s. */
  function ritme(v, unitat = 1000) {
    if (!v || v < 0.05) return '–:––';
    const s = Math.round(unitat / v);
    if (s >= 3600) return '–:––';
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  g.CALC = { entrenador, intensitat, mateixaRuta, MULTI, tramsMulti, ligaSegments, puntsPassada, LLIGA_OBJ, aFit, crcFit, costPendent, distEquivalent, categoriaPujada, mascaraPrivada, ESPORTS, esport, MARQUES, MARQUES_BICI, MARQUES_POT, zonesRitme, zonaRitme, tempsZonesRitme, velLlindar, zonesPot, zonaPot, analitzaSen, senA, senIdx, dist, suavitza, desnivell, fcA, enPausa, zones, zonaDe, calories, analitza, simplifica, resum, aGpx, deGpx, durada, duradaLlarga, ritme, idxTemps,
    rutaDeGpx, rutaAGpx, altBaro, carrega, vo2Fc, vdot, previsio, vdotDe, forma, recuperacio, ratxes, diaDe, iniciSetmana, aTram, preparaRuta, aRuta, cercaSegment, pujades, rumb, girsDeRuta, deFit, passosPla, duradaPla, referencia, tempsRef };
})(typeof window !== 'undefined' ? window : globalThis);
