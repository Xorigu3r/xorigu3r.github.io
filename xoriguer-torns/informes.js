/* Xoriguer Torns — PDF del quadrant mensual i del calendari anual d'una persona (sense DOM).
 * o: { T (tradueix), tipusF, absTipus, nomMes(any, mes0) → 'gener 2027', lletraDia(i: 0=dl) → 'dl', primer (1 = dilluns, 0 = diumenge) } */
'use strict';
(function (g) {
  const TO = g.TORNS, P = g.PDF;
  const BLAU = '#1E2A3B', SUAU = '#6B7486', LINIA = '#C9CED8', CAPS = '#FFF1DC', FEST = '#FAD4CC', TARONJA = '#F2650F';
  const hores = (t) => (t.feina && t.i ? `${t.i}–${t.f}${t.i2 ? ` · ${t.i2}–${t.f2}` : ''}` : '');
  const absDe = (o, id) => (o.absTipus || []).find((a) => a.id === id);

  function capcalera(d, titol, sub, o) {
    d.rect(0, 0, d.amp, 6, TARONJA);
    d.text(28, 34, titol, { mida: 16, negreta: true, color: BLAU, max: d.amp - 220 });
    if (sub) d.text(28, 50, sub, { mida: 9.5, color: SUAU, max: d.amp - 220 });
    d.text(d.amp - 28, 34, 'XORIGUER TORNS', { mida: 9, negreta: true, color: TARONJA, alinea: 'dreta' });
    d.text(d.amp - 28, 48, o.T('Fet el {d}', { d: new Date().toLocaleDateString() }), { mida: 7.5, color: SUAU, alinea: 'dreta' });
  }
  /** Llegenda dels torns i absències que surten. Retorna la y on acaba. */
  function llegenda(d, x, y, ampMax, torns, abs) {
    const items = [...torns.map((t) => [t.codi, t.color, `${t.nom}${hores(t) ? ' ' + hores(t) : ''}`]), ...abs.map((a) => [a.codi, a.color, a.nom])];
    let cx = x;
    for (const [codi, color, nom] of items) {
      const w = 20 + d.amplada(nom, 7.5) + 14;
      if (cx + w > x + ampMax) { cx = x; y += 13; }
      d.rect(cx, y - 8, 16, 10, color);
      d.text(cx + 8, y, codi, { mida: 6.5, negreta: true, color: P.contrast(color), alinea: 'centre' });
      d.text(cx + 20, y, nom, { mida: 7.5, color: BLAU });
      cx += w;
    }
    return y + 14;
  }

  /** Quadrant d'un mes (A4 apaïsat): una fila per persona, una columna per dia. */
  function quadrantMes(q, any, mes, o) {
    const d = P.nou(842, 595);
    const n = TO.diesMes(any, mes), dies = [];
    for (let i = 1; i <= n; i++) dies.push(`${any}-${TO.pad(mes + 1)}-${TO.pad(i)}`);
    const pers = q.persones.length ? q.persones : [];
    const xNom = 28, ampNom = 118, x0 = xNom + ampNom, ampDia = (842 - 28 - x0) / n, hFila = 15;
    const minims = q.torns.filter((t) => q.minims && q.minims[t.id] > 0);
    const files = Math.max(1, Math.floor((595 - 92 - 70 - minims.length * hFila) / hFila));
    const usatsT = new Set(), usatsA = new Set();
    for (let p0 = 0; p0 < Math.max(1, pers.length); p0 += files) {
      d.pagina();
      capcalera(d, `${q.nom} · ${o.nomMes(any, mes)}`, o.T('Quadrant de torns'), o);
      let y = 70;
      // capçalera de dies
      for (let i = 0; i < n; i++) {
        const dia = dies[i], x = x0 + i * ampDia, cs = TO.diaSet(dia) >= 5, fe = TO.festiu(q, dia, o.tipusF);
        if (fe || cs) d.rect(x, y, ampDia, 22, fe ? FEST : CAPS);
        d.text(x + ampDia / 2, y + 9, o.lletraDia(TO.diaSet(dia)), { mida: 6, color: SUAU, alinea: 'centre' });
        d.text(x + ampDia / 2, y + 19, String(i + 1), { mida: 8, negreta: true, color: fe ? '#B3261E' : BLAU, alinea: 'centre' });
      }
      y += 24;
      for (const p of pers.slice(p0, p0 + files)) {
        const eq = q.equips.find((e) => e.id === p.equip);
        d.text(xNom + 2, y + 10.5, p.nom, { mida: 8, negreta: true, color: BLAU, max: eq ? ampNom - 30 : ampNom - 4 });
        if (eq) d.text(x0 - 3, y + 10.5, eq.nom, { mida: 6, color: SUAU, alinea: 'dreta', max: 28 });
        for (let i = 0; i < n; i++) {
          const c = TO.casella(q, p, dies[i], o.tipusF), x = x0 + i * ampDia;
          let color = null, codi = '';
          if (c.abs) { const a = absDe(o, c.abs); color = a ? a.color : '#999999'; codi = a ? a.codi : '?'; usatsA.add(c.abs); }
          else if (c.torn) { const t = TO.tornDe(q, c.torn); if (t) { color = t.color; codi = t.codi; usatsT.add(t.id); } }
          if (c.fora) d.rect(x + 0.6, y + 0.6, ampDia - 1.2, hFila - 1.2, '#E4E7EC');
          if (color) d.rect(x + 0.6, y + 0.6, ampDia - 1.2, hFila - 1.2, color);
          if (codi) d.text(x + ampDia / 2, y + 10.3, codi, { mida: codi.length > 2 ? 5.5 : 7, negreta: true, color: P.contrast(color), alinea: 'centre' });
          if (c.canvi) d.rect(x + ampDia - 3.6, y + 0.6, 3, 3, BLAU);
        }
        d.linia(xNom, y + hFila, 842 - 28, y + hFila, LINIA, 0.4);
        y += hFila;
      }
      // cobertura: gent a cada torn amb mínim
      if (minims.length) {
        y += 4;
        for (const t of minims) {
          d.text(xNom + 2, y + 10.5, `${t.codi} · ${o.T('mínim {n}', { n: q.minims[t.id] })}`, { mida: 7, color: SUAU, max: ampNom - 4 });
          for (let i = 0; i < n; i++) {
            const cob = TO.cobertura(q, dies[i], o.tipusF)[t.id] || 0, falta = TO.mancances(q, dies[i], o.tipusF).some((m) => m.torn === t.id && !m.funcio);
            const x = x0 + i * ampDia;
            if (falta) d.rect(x + 0.6, y + 0.6, ampDia - 1.2, hFila - 1.2, '#F6B7AC');
            d.text(x + ampDia / 2, y + 10.3, String(cob), { mida: 7, negreta: falta, color: falta ? '#B3261E' : SUAU, alinea: 'centre' });
          }
          y += hFila;
        }
      }
      for (let i = 0; i <= n; i++) d.linia(x0 + i * ampDia, 70, x0 + i * ampDia, y, LINIA, 0.3);
      llegenda(d, 28, Math.min(y + 18, 560), 842 - 56, q.torns.filter((t) => usatsT.has(t.id)), (o.absTipus || []).filter((a) => usatsA.has(a.id)));
    }
    return d.bytes();
  }

  /** Calendari d'un any per a una persona (A4 vertical): 12 mesos, el torn a cada dia, i el resum. */
  function calendariAny(q, pers, any, o) { const d = P.nou(595, 842); pintaClasic(d, q, pers, any, o); return d.bytes(); }
  function pintaClasic(d, q, pers, any, o) {
    d.pagina();
    const eq = q.equips.find((e) => e.id === pers.equip);
    capcalera(d, `${pers.nom} · ${any}`, `${q.nom}${eq ? ' · ' + eq.nom : ''}`, o);
    const cols = 3, mx = 28, gx = 14, ampM = (595 - 2 * mx - (cols - 1) * gx) / cols, cel = ampM / 7, altM = 16 + 10 + 6 * cel + 8;
    const usatsT = new Set(), usatsA = new Set();
    for (let m = 0; m < 12; m++) {
      const x = mx + (m % cols) * (ampM + gx), y = 66 + Math.floor(m / cols) * (altM + 6);
      d.text(x, y + 11, (o.nomMesCurt || o.nomMes)(any, m), { mida: 9.5, negreta: true, color: BLAU });
      for (let k = 0; k < 7; k++) d.text(x + k * cel + cel / 2, y + 23, o.lletraDia((k + (o.primer === 0 ? 6 : 0)) % 7), { mida: 5.5, color: SUAU, alinea: 'centre' });
      const primer = `${any}-${TO.pad(m + 1)}-01`;
      const des = (TO.diaSet(primer) - (o.primer === 0 ? 6 : 0) + 7) % 7;
      for (let i = 0; i < TO.diesMes(any, m); i++) {
        const dia = TO.sumaDies(primer, i), pos = des + i, cx = x + (pos % 7) * cel, cy = y + 26 + Math.floor(pos / 7) * cel;
        const c = TO.casella(q, pers, dia, o.tipusF);
        let color = null, codi = '';
        if (c.abs) { const a = absDe(o, c.abs); color = a ? a.color : '#999999'; codi = a ? a.codi : '?'; usatsA.add(c.abs); }
        else if (c.torn) { const t = TO.tornDe(q, c.torn); if (t) { color = t.color; codi = t.codi; usatsT.add(t.id); } }
        const fe = TO.festiu(q, dia, o.tipusF);
        d.rect(cx + 0.7, cy + 0.7, cel - 1.4, cel - 1.4, color || '#F2F3F6', fe ? '#D93025' : null, 0.8);
        const tc = color ? P.contrast(color) : BLAU;
        d.text(cx + cel / 2, cy + cel * 0.45, String(i + 1), { mida: 6.5, negreta: true, color: tc, alinea: 'centre' });
        if (codi) d.text(cx + cel / 2, cy + cel * 0.84, codi, { mida: 5, color: tc, alinea: 'centre' });
        if (c.canvi) d.rect(cx + cel - 3.5, cy + 0.7, 2.8, 2.8, BLAU);
      }
    }
    let y = 66 + 4 * (altM + 6) + 8;
    y = llegenda(d, 28, y, 595 - 56, q.torns.filter((t) => usatsT.has(t.id)), (o.absTipus || []).filter((a) => usatsA.has(a.id)));
    const r = TO.recompte(q, pers, `${any}-01-01`, `${any}-12-31`, o.tipusF, o.absTipus);
    const h = (min) => (Math.round(min / 6) / 10).toLocaleString();
    const parts = [o.T('{n} h de feina', { n: h(r.min) })];
    if (r.justif) parts.push(o.T('{n} h justificades', { n: h(r.justif) }));
    if (pers.hores) parts.push(o.T('Conveni: {n} h', { n: pers.hores }) + ` (${((r.min + r.justif) / 60 - pers.hores >= 0 ? '+' : '')}${h(r.min + r.justif - pers.hores * 60)} h)`);
    parts.push(o.T('{n} dies', { n: r.dies }), o.T('{n} nits', { n: r.nits }), o.T('{n} caps de setmana', { n: r.capsSetm }), o.T('{n} festius', { n: r.festius }));
    d.text(28, y + 8, parts.join(' · '), { mida: 8.5, color: BLAU, max: 595 - 56 });
  }

  /** Full del dia (A4): qui hi ha a cada torn, amb la funció, el telèfon i la nota; absències i avisos. */
  function fullDia(q, dia, o) {
    const d = P.nou(595, 842);
    const nomF = (id) => ((q.funcions || []).find((f) => f.id === id) || {}).nom || '';
    const perTorn = {}, absents = [];
    for (const p of q.persones) {
      const c = TO.casella(q, p, dia, o.tipusF);
      if (c.fora) continue;
      if (c.abs) absents.push({ p, c });
      else if (c.torn) (perTorn[c.torn] = perTorn[c.torn] || []).push({ p, c });
    }
    const torns = q.torns.filter((t) => t.feina && perTorn[t.id]).sort((a, b) => (a.i || '').localeCompare(b.i || ''));
    const manc = TO.mancances(q, dia, o.tipusF);
    let y = 0;
    const pag = () => { d.pagina(); capcalera(d, q.nom, `${o.T('Full del dia')} · ${o.diaLlarg(dia)}`, o); y = 74; };
    const lloc = (h) => { if (y + h > 842 - 40) pag(); };
    pag();
    const fe = TO.festiu(q, dia, o.tipusF);
    if (fe) { d.text(28, y, o.T(fe), { mida: 9, negreta: true, color: '#B3261E' }); y += 16; }
    const cols = [28, 190, 300, 420];   // nom, funció, telèfon, nota
    for (const t of torns) {
      const gent = perTorn[t.id].sort((a, b) => a.p.nom.localeCompare(b.p.nom));
      lloc(40);
      d.rect(28, y, 539, 20, t.color);
      const cc = P.contrast(t.color);
      d.text(36, y + 14, `${t.codi} · ${t.nom}${hores(t) ? '  ' + hores(t) : ''}`, { mida: 10.5, negreta: true, color: cc, max: 380 });
      const min = q.minims && q.minims[t.id];
      d.text(559, y + 14, (gent.length === 1 ? o.T('1 persona') : o.T('{n} persones', { n: gent.length })) + (min ? ` · ${o.T('mínim {n}', { n: min })}` : ''), { mida: 8.5, color: cc, alinea: 'dreta' });
      y += 32;
      for (const { p, c } of gent) {
        lloc(16);
        d.text(cols[0] + 4, y, p.nom, { mida: 9, negreta: true, color: BLAU, max: cols[1] - cols[0] - 8 });
        d.text(cols[1], y, (p.funcions || []).map(nomF).filter(Boolean).join(', '), { mida: 8, color: BLAU, max: cols[2] - cols[1] - 6 });
        d.text(cols[2], y, p.tel || '', { mida: 8, color: BLAU, max: cols[3] - cols[2] - 6 });
        d.text(cols[3], y, [c.canvi ? o.T('canvi') : '', c.nota].filter(Boolean).join(' · '), { mida: 7.5, color: SUAU, max: 567 - cols[3] });
        d.linia(28, y + 5, 567, y + 5, LINIA, 0.4);
        y += 15;
      }
      y += 8;
    }
    if (!torns.length) { d.text(28, y, o.T('Aquest dia no hi treballa ningú.'), { mida: 10, color: SUAU }); y += 20; }
    if (absents.length) {
      lloc(36);
      d.text(28, y + 4, o.T('Absències'), { mida: 11, negreta: true, color: BLAU }); y += 20;
      for (const { p, c } of absents.sort((a, b) => a.p.nom.localeCompare(b.p.nom))) {
        lloc(16);
        const a = absDe(o, c.abs) || { codi: '?', color: '#999999', nom: '?' };
        d.rect(32, y - 8, 16, 10, a.color);
        d.text(40, y, a.codi, { mida: 6.5, negreta: true, color: P.contrast(a.color), alinea: 'centre' });
        d.text(54, y, p.nom, { mida: 9, negreta: true, color: BLAU, max: 180 });
        d.text(cols[1], y, a.nom, { mida: 8, color: BLAU, max: 110 });
        d.text(cols[3], y, c.nota || '', { mida: 7.5, color: SUAU, max: 567 - cols[3] });
        y += 15;
      }
      y += 8;
    }
    if (manc.length) {
      lloc(36);
      d.text(28, y + 4, o.T('Falta gent'), { mida: 11, negreta: true, color: '#B3261E' }); y += 20;
      for (const m of manc) {
        lloc(16);
        const t = TO.tornDe(q, m.torn);
        d.text(32, y, `${t ? t.nom : '?'}${m.funcio ? ' · ' + nomF(m.funcio) : ''}: ${m.n}/${m.min}`, { mida: 9, color: '#B3261E' });
        y += 15;
      }
    }
    return d.bytes();
  }

  // ---------------- Altres models del calendari d'una persona ----------------
  /** Colors de capçalera que es poden triar. */
  const TEMES = { granat: '#9C3014', blau: '#1E2A3B', taronja: '#E8590C', verd: '#2E7D5B', lila: '#5B4B9A', gris: '#4A5568' };
  const VERMELL = '#E53935';
  /** Setmana ISO d'un dia 'AAAA-MM-DD'. */
  function setmanaISO(dia) {
    const [a, m, dd] = dia.split('-').map(Number);
    const t = new Date(Date.UTC(a, m - 1, dd));
    const dw = (t.getUTCDay() + 6) % 7;
    t.setUTCDate(t.getUTCDate() - dw + 3);
    const g1 = new Date(Date.UTC(t.getUTCFullYear(), 0, 4));
    return 1 + Math.round(((t - g1) / 864e5 - 3 + ((g1.getUTCDay() + 6) % 7)) / 7);
  }
  /** Què es pinta en un dia: { color, codi, nom, hores, nota, festiu, canvi, abs, torn }. */
  function info(q, pers, dia, o, usT, usA, blancFesta) {
    const c = TO.casella(q, pers, dia, o.tipusF);
    const r = { color: null, codi: '', nom: '', hores: '', nota: c.nota || '', festiu: TO.festiu(q, dia, o.tipusF), canvi: c.canvi, abs: !!c.abs, feina: false, fora: !!c.fora };
    if (c.abs) { const a = absDe(o, c.abs); Object.assign(r, { color: a ? a.color : '#999999', codi: a ? a.codi : '?', nom: a ? a.nom : '?' }); if (usA) usA.add(c.abs); }
    else if (c.torn) {
      const t = TO.tornDe(q, c.torn);
      if (t && blancFesta && !t.feina) r.codi = t.codi;                       // el dia de festa queda en blanc
      else if (t) { Object.assign(r, { color: t.color, codi: t.codi, nom: t.nom, hores: hores(t), feina: t.feina }); if (usT) usT.add(t.id); }
    }
    return r;
  }
  /** Llegenda amb caselles (torns, absències i festiu). */
  function llegendaCaixes(d, x, y, amp, q, o, usT, usA, ambFestiu) {
    const items = [...q.torns.filter((t) => usT.has(t.id)).map((t) => [t.color, `${t.nom}${hores(t) ? '  ' + hores(t) : ''}`]),
      ...(o.absTipus || []).filter((a) => usA.has(a.id)).map((a) => [a.color, a.nom])];
    if (ambFestiu) items.push([VERMELL, o.T('Festiu')]);
    let cx = x;
    for (const [color, nom] of items) {
      const w = 22 + d.amplada(nom, 8) + 18;
      if (cx + w > x + amp) { cx = x; y += 15; }
      d.rect(cx, y - 9, 16, 11, color, BLAU, 0.6);
      d.text(cx + 21, y, nom, { mida: 8, color: BLAU });
      cx += w;
    }
    return y + 16;
  }
  function resum(q, pers, any, o) {
    const r = TO.recompte(q, pers, `${any}-01-01`, `${any}-12-31`, o.tipusF, o.absTipus);
    const h = (min) => (Math.round(min / 6) / 10).toLocaleString();
    const parts = [o.T('{n} h de feina', { n: h(r.min) })];
    if (r.justif) parts.push(o.T('{n} h justificades', { n: h(r.justif) }));
    parts.push(o.T('{n} dies', { n: r.dies }), o.T('{n} nits', { n: r.nits }), o.T('{n} caps de setmana', { n: r.capsSetm }), o.T('{n} festius', { n: r.festius }));
    return parts.join(' · ');
  }
  const desplac = (dia, o) => (TO.diaSet(dia) - (o.primer === 0 ? 6 : 0) + 7) % 7;
  const lletres = (o) => [0, 1, 2, 3, 4, 5, 6].map((k) => o.lletraDia((k + (o.primer === 0 ? 6 : 0)) % 7));
  const esCapSetm = (dia) => TO.diaSet(dia) >= 5;

  /** Graella anual (A4 apaïsat, 4 × 3 mesos), com les plantilles de calendari d'Excel: el dia pintat del color del torn. */
  function graellaAny(d, q, pers, any, o, op) {
    const tema = TEMES[op.color] || TEMES.granat;
    d.pagina();
    const eq = q.equips.find((e) => e.id === pers.equip);
    d.rect(0, 0, 842, 40, tema);
    d.text(28, 27, String(any), { mida: 22, negreta: true, color: '#FFFFFF' });
    d.text(421, 26, pers.nom, { mida: 17, negreta: true, color: '#FFFFFF', alinea: 'centre', max: 420 });
    d.text(814, 20, 'XORIGUER TORNS', { mida: 7.5, negreta: true, color: '#FFFFFF', alinea: 'dreta' });
    d.text(814, 31, `${q.nom}${eq ? ' · ' + eq.nom : ''}`, { mida: 7, color: '#FFFFFF', alinea: 'dreta', max: 180 });
    const usT = new Set(), usA = new Set();
    const cols = 4, gx = 16, x0 = 28, ampM = (842 - 56 - (cols - 1) * gx) / cols, colS = op.setmanes ? 16 : 0;
    const cw = (ampM - colS) / 7, hCap = 16, hLl = 11, ch = 19, altM = hCap + hLl + 6 * ch + 2;
    const L = lletres(o);
    let hiHaFestius = false;
    for (let m = 0; m < 12; m++) {
      const x = x0 + (m % cols) * (ampM + gx), y = 52 + Math.floor(m / cols) * (altM + 14);
      d.rect(x, y, ampM, hCap, tema);
      d.text(x + ampM / 2, y + 11.5, o.nomMesCurt ? o.nomMesCurt(any, m) : o.nomMes(any, m), { mida: 9.5, negreta: true, color: '#FFFFFF', alinea: 'centre' });
      d.rect(x, y + hCap, ampM, hLl, '#F1F2F5');
      for (let k = 0; k < 7; k++) d.text(x + colS + k * cw + cw / 2, y + hCap + 8.3, L[k], { mida: 6.5, negreta: true, color: k >= 5 ? tema : BLAU, alinea: 'centre' });
      const primer = `${any}-${TO.pad(m + 1)}-01`, des = desplac(primer, o), n = TO.diesMes(any, m);
      const y0 = y + hCap + hLl;
      for (let i = 0; i < n; i++) {
        const dia = TO.sumaDies(primer, i), pos = des + i, cx = x + colS + (pos % 7) * cw, cy = y0 + Math.floor(pos / 7) * ch;
        if (op.setmanes && (pos % 7 === 0 || i === 0)) {
          d.rect(x + 1, cy + 1, colS - 3, ch - 2, '#D9DCE2');
          d.text(x + colS / 2 - 1, cy + ch / 2 + 2.6, String(setmanaISO(dia)), { mida: 6.5, negreta: true, color: BLAU, alinea: 'centre' });
        }
        const c = info(q, pers, dia, o, usT, usA, true);
        let fons = c.color;
        if (c.festiu) hiHaFestius = true;
        if (c.festiu && !c.feina && !c.abs) fons = VERMELL;
        if (fons) d.rect(cx + 0.8, cy + 0.8, cw - 1.6, ch - 1.6, fons);
        if (c.festiu && fons !== VERMELL) d.rect(cx + 0.8, cy + 0.8, cw - 1.6, ch - 1.6, null, VERMELL, 1.4);
        const tc = fons ? P.contrast(fons) : esCapSetm(dia) ? tema : BLAU;
        d.text(cx + cw / 2, cy + (op.codi && c.codi && fons ? ch * 0.5 : ch * 0.66), String(i + 1), { mida: 8.5, negreta: true, color: tc, alinea: 'centre' });
        if (op.codi && c.codi && fons) d.text(cx + cw / 2, cy + ch * 0.9, c.codi, { mida: 5.2, color: tc, alinea: 'centre' });
        if (c.canvi) d.rect(cx + cw - 4, cy + 1.2, 2.6, 2.6, BLAU);
      }
      d.rect(x, y, ampM, altM, null, BLAU, 0.9);
    }
    let y = 52 + 3 * (altM + 14) + 4;
    y = llegendaCaixes(d, 28, y, 842 - 56, q, o, usT, usA, hiHaFestius);
    d.text(28, Math.min(y + 4, 585), resum(q, pers, any, o), { mida: 8, color: SUAU, max: 842 - 56 });
  }

  /** Planning anual (A4 apaïsat): una fila per mes, una columna per dia (1-31). */
  function planningAny(d, q, pers, any, o, op) {
    const tema = TEMES[op.color] || TEMES.granat;
    d.pagina();
    const eq = q.equips.find((e) => e.id === pers.equip);
    capcalera(d, `${pers.nom} · ${any}`, `${o.T('Planning anual')} · ${q.nom}${eq ? ' · ' + eq.nom : ''}`, o);
    d.rect(0, 0, 842, 6, tema);
    const usT = new Set(), usA = new Set();
    const xNom = 28, ampNom = 62, ampRes = 52, x0 = xNom + ampNom, cw = (842 - 28 - ampRes - x0) / 31, ch = 31, y0 = 68;
    d.rect(xNom, y0, 842 - 56, 15, tema);
    for (let i = 0; i < 31; i++) d.text(x0 + i * cw + cw / 2, y0 + 10.5, String(i + 1), { mida: 7.5, negreta: true, color: '#FFFFFF', alinea: 'centre' });
    d.text(842 - 28 - ampRes / 2, y0 + 10.5, o.T('Hores'), { mida: 7, negreta: true, color: '#FFFFFF', alinea: 'centre' });
    let hiHaFestius = false;
    for (let m = 0; m < 12; m++) {
      const y = y0 + 15 + m * ch;
      if (m % 2) d.rect(xNom, y, 842 - 56, ch, '#F6F7F9');
      d.text(xNom + 4, y + ch / 2 + 3, o.nomMesCurt ? o.nomMesCurt(any, m) : o.nomMes(any, m), { mida: 9, negreta: true, color: tema, max: ampNom - 6 });
      const n = TO.diesMes(any, m);
      for (let i = 0; i < 31; i++) {
        const cx = x0 + i * cw;
        if (i >= n) { d.rect(cx + 0.6, y + 0.6, cw - 1.2, ch - 1.2, '#D9DCE2'); continue; }
        const dia = `${any}-${TO.pad(m + 1)}-${TO.pad(i + 1)}`, c = info(q, pers, dia, o, usT, usA);
        if (c.festiu) hiHaFestius = true;
        const fons = c.color || (esCapSetm(dia) ? '#ECEEF2' : '#FFFFFF');
        d.rect(cx + 0.6, y + 0.6, cw - 1.2, ch - 1.2, fons, c.festiu ? VERMELL : LINIA, c.festiu ? 1.4 : 0.4);
        const tc = c.color ? P.contrast(c.color) : SUAU;
        d.text(cx + cw / 2, y + 8, o.lletraDia(TO.diaSet(dia)), { mida: 5, color: esCapSetm(dia) && !c.color ? tema : tc, alinea: 'centre' });
        if (c.codi) d.text(cx + cw / 2, y + 21, c.codi, { mida: c.codi.length > 2 ? 6 : 8.5, negreta: true, color: tc, alinea: 'centre' });
        if (c.canvi) d.rect(cx + cw - 3.8, y + 1, 2.6, 2.6, BLAU);
      }
      const r = TO.recompte(q, pers, `${any}-${TO.pad(m + 1)}-01`, `${any}-${TO.pad(m + 1)}-${TO.pad(n)}`, o.tipusF, o.absTipus);
      d.text(842 - 28 - 6, y + ch / 2 + 3, `${(Math.round(r.min / 6) / 10).toLocaleString()} h`, { mida: 8, negreta: true, color: BLAU, alinea: 'dreta' });
    }
    let y = y0 + 15 + 12 * ch + 16;
    y = llegendaCaixes(d, 28, y, 842 - 56, q, o, usT, usA, hiHaFestius);
    d.text(28, Math.min(y + 4, 585), resum(q, pers, any, o), { mida: 8, color: SUAU, max: 842 - 56 });
  }

  /** Un mes per pàgina (A4 apaïsat), amb caselles grans: el torn, les hores i la nota de cada dia. */
  function mesAMes(d, q, pers, any, o, op) {
    const tema = TEMES[op.color] || TEMES.granat;
    const eq = q.equips.find((e) => e.id === pers.equip);
    const L = lletres(o);
    for (let m = 0; m < 12; m++) {
      d.pagina();
      const usT = new Set(), usA = new Set();
      d.rect(0, 0, 842, 44, tema);
      const nm = o.nomMesCurt ? o.nomMesCurt(any, m) : o.nomMes(any, m);
      d.text(28, 30, `${nm} ${any}`, { mida: 22, negreta: true, color: '#FFFFFF' });
      d.text(814, 22, pers.nom, { mida: 13, negreta: true, color: '#FFFFFF', alinea: 'dreta', max: 360 });
      d.text(814, 35, `${q.nom}${eq ? ' · ' + eq.nom : ''} · XORIGUER TORNS`, { mida: 7, color: '#FFFFFF', alinea: 'dreta', max: 360 });
      const primer = `${any}-${TO.pad(m + 1)}-01`, des = desplac(primer, o), n = TO.diesMes(any, m);
      const files = Math.ceil((des + n) / 7), x0 = 28, cw = (842 - 56) / 7, y0 = 56, hLl = 16, ch = Math.min(84, (595 - y0 - hLl - 52) / files);
      for (let k = 0; k < 7; k++) {
        d.rect(x0 + k * cw, y0, cw, hLl, '#F1F2F5', LINIA, 0.4);
        d.text(x0 + k * cw + cw / 2, y0 + 11, L[k].toUpperCase(), { mida: 8, negreta: true, color: k >= 5 ? tema : BLAU, alinea: 'centre' });
      }
      for (let pos = 0; pos < files * 7; pos++) {
        const cx = x0 + (pos % 7) * cw, cy = y0 + hLl + Math.floor(pos / 7) * ch, i = pos - des;
        if (i < 0 || i >= n) { d.rect(cx, cy, cw, ch, '#F6F7F9', LINIA, 0.4); continue; }
        const dia = TO.sumaDies(primer, i), c = info(q, pers, dia, o, usT, usA, true);
        d.rect(cx, cy, cw, ch, '#FFFFFF', LINIA, 0.4);
        if (c.color) d.rect(cx + 3, cy + 20, cw - 6, ch - 23, c.color);
        if (c.festiu) d.rect(cx + 0.8, cy + 0.8, cw - 1.6, ch - 1.6, null, VERMELL, 1.6);
        d.text(cx + 6, cy + 15, String(i + 1), { mida: 12, negreta: true, color: c.festiu ? VERMELL : esCapSetm(dia) ? tema : BLAU });
        if (c.festiu) d.text(cx + cw - 5, cy + 13, o.T(c.festiu), { mida: 5.8, color: VERMELL, alinea: 'dreta', max: cw - 34 });
        if (c.color) {
          const tc = P.contrast(c.color), mig = cy + 20 + (ch - 23) / 2;
          d.text(cx + cw / 2, mig + (c.hores ? -1 : 3), c.nom, { mida: 9.5, negreta: true, color: tc, alinea: 'centre', max: cw - 12 });
          if (c.hores) d.text(cx + cw / 2, mig + 10, c.hores, { mida: 7, color: tc, alinea: 'centre', max: cw - 12 });
          if (c.nota) d.text(cx + 6, cy + ch - 7, c.nota, { mida: 6, color: tc, max: cw - 12 });
        } else if (c.nota) d.text(cx + 6, cy + ch - 7, c.nota, { mida: 6, color: SUAU, max: cw - 12 });
      }
      llegendaCaixes(d, 28, y0 + hLl + files * ch + 20, 842 - 56, q, o, usT, usA, false);
    }
  }
  /** Calendari de l'any d'una persona (o de diverses, una darrere l'altra) amb el model triat: clasic | graella | planning | mes. */
  function calendari(q, pers, any, o, op = {}) {
    const llista = Array.isArray(pers) ? pers : [pers];
    const fes = { graella: graellaAny, planning: planningAny, mes: mesAMes }[op.model];
    const d = fes ? P.nou(842, 595) : P.nou(595, 842);
    for (const p of llista) { if (fes) fes(d, q, p, any, o, op); else pintaClasic(d, q, p, any, o); }
    return d.bytes();
  }

  /** Taula senzilla en un full A4 vertical (comparador de sistemes). cap: capçaleres de columna; files: [[text...]]. */
  function taulaPDF(titol, sub, cap, files, nota, o) {
    const d = P.nou(595, 842);
    d.pagina(); capcalera(d, titol, sub, o);
    const x0 = 28, amp = 539, c0 = 200, cw = (amp - c0) / Math.max(1, cap.length - 1);
    let y = 80;
    d.rect(x0, y, amp, 24, BLAU);
    cap.forEach((t, i) => { if (i) d.text(x0 + c0 + cw * (i - 1) + cw / 2, y + 15, t, { mida: 8.5, negreta: true, color: '#FFFFFF', alinea: 'centre', max: cw - 6 }); });
    y += 24;
    files.forEach((f, k) => {
      if (k % 2) d.rect(x0, y, amp, 22, '#F3F4F7');
      d.text(x0 + 6, y + 14, f[0], { mida: 8.5, negreta: true, color: BLAU, max: c0 - 10 });
      f.slice(1).forEach((t, i) => d.text(x0 + c0 + cw * i + cw / 2, y + 14, t, { mida: 8.5, color: BLAU, alinea: 'centre', max: cw - 6 }));
      d.linia(x0, y + 22, x0 + amp, y + 22, LINIA, 0.4);
      y += 22;
    });
    if (nota) d.text(x0, y + 18, nota, { mida: 7.5, color: SUAU, max: amp });
    return d.bytes();
  }

  g.INFORMES = { quadrantMes, calendariAny, fullDia, calendari, TEMES, setmanaISO, taulaPDF };
})(typeof window !== 'undefined' ? window : globalThis);
