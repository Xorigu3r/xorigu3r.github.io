/* Xoriguer Senderisme — rutes: xifres (distància, desnivell, durada MIDE, dificultat), fitxers (GPX, KML, GeoJSON),
 * perfil d'altitud, miniatura i altitud des d'Open-Meteo. No depèn de la pantalla (es pot provar amb node). */
'use strict';
(function (g) {
  const R2 = Math.PI / 180;
  function dist(la1, lo1, la2, lo2) {
    const a = Math.sin((la2 - la1) * R2 / 2) ** 2 + Math.cos(la1 * R2) * Math.cos(la2 * R2) * Math.sin((lo2 - lo1) * R2 / 2) ** 2;
    return 12742000 * Math.asin(Math.min(1, Math.sqrt(a)));
  }

  // Activitats: velocitat relativa respecte a caminar (per la durada) i icona
  const ACTIVITATS = [
    { id: 'senderisme', icona: '🥾', nom: 'Senderisme', f: 1, esport: 'senderisme' },
    { id: 'passeig', icona: '🚶', nom: 'Passeig i amb nens', f: 1.15, esport: 'caminar' },
    { id: 'trail', icona: '🏃', nom: 'Córrer per muntanya', f: 0.55, esport: 'trail' },
    { id: 'btt', icona: '🚵', nom: 'BTT', f: 0.42, esport: 'btt' },
    { id: 'raquetes', icona: '❄️', nom: 'Raquetes de neu', f: 1.3, esport: 'senderisme' },
    { id: 'esqui', icona: '⛷️', nom: 'Esquí de muntanya', f: 0.85, esport: 'esquifons' },
    { id: 'alpinisme', icona: '🧗', nom: 'Alpinisme i vies ferrades', f: 1.35, esport: 'senderisme' },
  ];
  const ACT = Object.fromEntries(ACTIVITATS.map((a) => [a.id, a]));
  const activitat = (id) => ACT[id] || ACT.senderisme;
  const DIFICULTATS = ['', 'Fàcil', 'Moderada', 'Difícil', 'Molt difícil', 'Només experts'];

  /** Desnivell acumulat amb histèresi (el soroll del GPS no suma). */
  function desnivells(alt, llindar = 4) {
    let pos = 0, neg = 0, ref = null;
    for (const a of alt) {
      if (a == null || !isFinite(a)) continue;
      if (ref == null) { ref = a; continue; }
      const d = a - ref;
      if (d >= llindar) { pos += d; ref = a; } else if (d <= -llindar) { neg -= d; ref = a; }
    }
    return { pos: Math.round(pos), neg: Math.round(neg) };
  }

  /** Durada (minuts) pel mètode MIDE: 4 km/h en pla, 400 m/h de pujada, 600 m/h de baixada. */
  function duradaMide(m, pos, neg, factor = 1) {
    const th = m / 1000 / 4, tv = pos / 400 + neg / 600;
    return Math.round((Math.max(th, tv) + Math.min(th, tv) / 2) * 60 * factor);
  }
  /** Dificultat 1-5 segons l'esforç (km + desnivell/100) i l'activitat. */
  function dificultatAuto(m, pos, act) {
    const esf = m / 1000 + pos / 100;
    const e = act === 'btt' ? esf / 2.2 : act === 'trail' ? esf / 1.3 : act === 'passeig' ? esf * 1.2 : esf;
    return e < 10 ? 1 : e < 18 ? 2 : e < 28 ? 3 : e < 40 ? 4 : 5;
  }

  /** Totes les xifres d'una llista de punts [[lat, lon, ele]...]. */
  function xifres(pts, act = 'senderisme', factorRitme = 1) {
    const n = pts.length;
    let m = 0, amax = -Infinity, amin = Infinity, ambAlt = 0;
    const d = [0];
    for (let i = 1; i < n; i++) { m += dist(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]); d.push(m); }
    for (const p of pts) if (p[2] != null && isFinite(p[2])) { ambAlt++; if (p[2] > amax) amax = p[2]; if (p[2] < amin) amin = p[2]; }
    const alt = ambAlt > n * 0.5 ? suavitza(pts.map((p) => p[2])) : [];
    const { pos, neg } = alt.length ? desnivells(alt) : { pos: 0, neg: 0 };
    const tancada = n > 2 && m > 800 && dist(pts[0][0], pts[0][1], pts[n - 1][0], pts[n - 1][1]) < Math.max(150, m * 0.02);
    const anada = tancada && esAnadaTornada(pts, d, m);
    const circular = tancada && !anada;
    const f = activitat(act).f * factorRitme;
    return {
      m: Math.round(m), pos, neg, amax: ambAlt ? Math.round(amax) : null, amin: ambAlt ? Math.round(amin) : null, circular, anada,
      min: duradaMide(m, pos, neg, f), dific: dificultatAuto(m, pos, act), d, teAlt: ambAlt > n * 0.5,
    };
  }
  /** Ruta tancada que torna pel mateix camí: la major part de la segona meitat passa a prop (≤ 40 m) de la primera. */
  function esAnadaTornada(pts, d, m) {
    const mig = m / 2, cel = 0.0005, graella = new Map();
    const clau = (a, b) => Math.floor(a / cel) + ',' + Math.floor(b / cel);
    let i = 0;
    for (; i < pts.length && d[i] <= mig; i++) {
      const k = clau(pts[i][0], pts[i][1]);
      if (!graella.has(k)) graella.set(k, []);
      graella.get(k).push(pts[i]);
    }
    let prop = 0, total = 0;
    const pas = Math.max(1, Math.floor((pts.length - i) / 200));
    for (let j = i; j < pts.length; j += pas) {
      const p = pts[j], ky = Math.floor(p[0] / cel), kx = Math.floor(p[1] / cel);
      let ok = false;
      for (let a = -1; a <= 1 && !ok; a++) for (let b = -1; b <= 1 && !ok; b++) {
        for (const q of graella.get((ky + a) + ',' + (kx + b)) || []) if (dist(p[0], p[1], q[0], q[1]) < 40) { ok = true; break; }
      }
      total++; if (ok) prop++;
    }
    return total > 0 && prop / total > 0.7;
  }
  function suavitza(v, fin = 2) {
    const out = new Array(v.length);
    for (let i = 0; i < v.length; i++) {
      let s = 0, k = 0;
      for (let j = Math.max(0, i - fin); j <= Math.min(v.length - 1, i + fin); j++) if (v[j] != null && isFinite(v[j])) { s += v[j]; k++; }
      out[i] = k ? s / k : null;
    }
    return out;
  }
  function caixa(pts) {
    let a = 90, b = -90, c = 180, e = -180;
    for (const p of pts) { if (p[0] < a) a = p[0]; if (p[0] > b) b = p[0]; if (p[1] < c) c = p[1]; if (p[1] > e) e = p[1]; }
    return [a, c, b, e];   // sud, oest, nord, est
  }

  /** Douglas-Peucker (tol en metres), conserva l'altitud. */
  function simplifica(pts, tol = 5) {
    if (pts.length < 3) return pts.slice();
    const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
    const lat0 = pts[0][0] * R2, kx = 111320 * Math.cos(lat0), ky = 110540;
    const xy = pts.map((p) => [p[1] * kx, p[0] * ky]);
    const pila = [[0, pts.length - 1]];
    while (pila.length) {
      const [a, b] = pila.pop();
      let max = 0, idx = -1;
      const [x1, y1] = xy[a], [x2, y2] = xy[b], dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy;
      for (let i = a + 1; i < b; i++) {
        const [x, y] = xy[i];
        let t = L2 ? ((x - x1) * dx + (y - y1) * dy) / L2 : 0; t = Math.max(0, Math.min(1, t));
        const dd = Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
        if (dd > max) { max = dd; idx = i; }
      }
      if (max > tol && idx > 0) { keep[idx] = 1; pila.push([a, idx], [idx, b]); }
    }
    return pts.filter((_, i) => keep[i]);
  }
  /** Simplifica fins a tenir com a molt `max` punts. */
  function limita(pts, max = 3000) {
    let tol = 2, r = pts;
    while (r.length > max && tol < 200) { r = simplifica(pts, tol); tol *= 1.6; }
    return r;
  }

  // ---------------- Rutes repetides ----------------
  /** Part dels punts de `a` que són a menys de `tol` metres del recorregut `b` (0-1). a, b: [[lat, lon], ...] */
  function cobreix(a, b, tol) {
    const kx = 111320 * Math.cos(a[0][0] * Math.PI / 180), ky = 110540, t2 = tol * tol;
    let dins = 0;
    for (const p of a) {
      let ok = false;
      for (let i = 0; i < b.length - 1 && !ok; i++) {
        // distància del punt al segment (pla local)
        const ax = (b[i][1] - p[1]) * kx, ay = (b[i][0] - p[0]) * ky, bx = (b[i + 1][1] - p[1]) * kx, by = (b[i + 1][0] - p[0]) * ky;
        const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
        const t = l2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0;
        const x = ax + t * dx, y = ay + t * dy;
        if (x * x + y * y <= t2) ok = true;
      }
      if (b.length === 1) { const x = (b[0][1] - p[1]) * kx, y = (b[0][0] - p[0]) * ky; ok = x * x + y * y <= t2; }
      if (ok) dins++;
    }
    return a.length ? dins / a.length : 0;
  }
  /** Semblança de dos recorreguts (0-1): la part més petita que cadascun té a sobre de l'altre (a menys de `tol` m). */
  function semblanca(a, b, tol = 120) {
    if (!a || !b || a.length < 2 || b.length < 2) return 0;
    const A = limita(a, 60), B = limita(b, 60);
    return Math.min(cobreix(A, B, tol), cobreix(B, A, tol));
  }
  /** Són la mateixa ruta? Llargada semblant (±20 %) i el 85 % del recorregut a sobre de l'altre. */
  function repetida(a, ma, b, mb) {
    if (ma && mb && Math.abs(ma - mb) > 0.2 * Math.max(ma, mb)) return false;
    return semblanca(a, b) >= 0.85;
  }

  // ---------------- Fitxers ----------------
  const TIPUS_POI = [
    { id: 'font', icona: '💧', nom: 'Font' }, { id: 'refugi', icona: '🛖', nom: 'Refugi' }, { id: 'cim', icona: '⛰️', nom: 'Cim' },
    { id: 'mirador', icona: '👀', nom: 'Mirador' }, { id: 'cruilla', icona: '🔀', nom: 'Cruïlla' }, { id: 'perill', icona: '⚠️', nom: 'Perill' },
    { id: 'aparcament', icona: '🅿️', nom: 'Aparcament' }, { id: 'aigua', icona: '🏞️', nom: 'Llac o riu' }, { id: 'cova', icona: '🕳️', nom: 'Cova' },
    { id: 'patrimoni', icona: '🏛️', nom: 'Patrimoni' }, { id: 'menjar', icona: '🍽️', nom: 'On menjar' }, { id: 'foto', icona: '📷', nom: 'Foto' },
  ];
  const POI = Object.fromEntries(TIPUS_POI.map((t) => [t.id, t]));
  const tipusPoi = (id) => POI[id] || POI.foto;
  function tipusDeNom(s) {
    s = String(s || '').toLowerCase();
    const m = [['font', 'font'], ['spring', 'font'], ['water', 'font'], ['aigua', 'font'], ['fuente', 'font'], ['refug', 'refugi'], ['hut', 'refugi'], ['cabin', 'refugi'],
      ['cim', 'cim'], ['summit', 'cim'], ['peak', 'cim'], ['pic', 'cim'], ['tuc', 'cim'], ['mirador', 'mirador'], ['view', 'mirador'], ['park', 'aparcament'],
      ['aparca', 'aparcament'], ['perill', 'perill'], ['danger', 'perill'], ['peligro', 'perill'], ['cruïlla', 'cruilla'], ['cruce', 'cruilla'], ['junction', 'cruilla'],
      ['estany', 'aigua'], ['lake', 'aigua'], ['lago', 'aigua'], ['riu', 'aigua'], ['cova', 'cova'], ['cueva', 'cova'], ['cave', 'cova'], ['ermita', 'patrimoni'],
      ['església', 'patrimoni'], ['castell', 'patrimoni'], ['church', 'patrimoni'], ['restaur', 'menjar'], ['bar', 'menjar']];
    const x = m.find(([k]) => s.includes(k));
    return x ? x[1] : 'foto';
  }
  const num = (x) => (x == null || x === '' || isNaN(+x) ? null : +x);

  /** Llegeix GPX, KML o GeoJSON: { nom, desc, pts, pois } o null. */
  function llegeixFitxer(text, nomFitxer = '', DOMParserC) {
    const t = String(text).trim();
    if (t[0] === '{') return deGeojson(JSON.parse(t), nomFitxer);
    const doc = new (DOMParserC || DOMParser)().parseFromString(t, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) return null;
    const arrel = doc.documentElement && doc.documentElement.localName;
    return arrel === 'kml' ? deKml(doc, nomFitxer) : deGpx(doc, nomFitxer);
  }
  const txt = (el, nom) => { const x = el && el.getElementsByTagName(nom)[0]; return x ? x.textContent.trim() : ''; };
  function deGpx(doc, nomF) {
    let els = [...doc.getElementsByTagName('trkpt')];
    if (els.length < 2) els = [...doc.getElementsByTagName('rtept')];
    const pts = [];
    for (const e of els) {
      const la = num(e.getAttribute('lat')), lo = num(e.getAttribute('lon'));
      if (la == null || lo == null) continue;
      pts.push([la, lo, num(txt(e, 'ele'))]);
    }
    const pois = [...doc.getElementsByTagName('wpt')].map((w) => {
      const nom = txt(w, 'name'), tip = txt(w, 'type') || txt(w, 'sym');
      return { lat: num(w.getAttribute('lat')), lon: num(w.getAttribute('lon')), nom, desc: txt(w, 'desc') || txt(w, 'cmt'), tipus: POI[tip] ? tip : tipusDeNom(tip + ' ' + nom) };
    }).filter((p) => p.lat != null && p.lon != null);
    const trk = doc.getElementsByTagName('trk')[0] || doc.getElementsByTagName('rte')[0];
    const meta = doc.getElementsByTagName('metadata')[0];
    const nom = txt(trk, 'name') || txt(meta, 'name') || nomF.replace(/\.[^.]+$/, '');
    const desc = txt(trk, 'desc') || txt(meta, 'desc');
    const tipus = (txt(trk, 'type') || '').toLowerCase();
    return pts.length >= 2 ? { nom, desc, pts, pois, act: actDeText(tipus) } : null;
  }
  function deKml(doc, nomF) {
    const pts = [], pois = [];
    const coords = (s) => s.trim().split(/\s+/).map((c) => c.split(',').map(Number)).filter((c) => c.length >= 2 && !isNaN(c[0]) && !isNaN(c[1]));
    for (const ls of doc.getElementsByTagName('LineString')) for (const c of coords(txt(ls, 'coordinates'))) pts.push([c[1], c[0], c[2] != null && !isNaN(c[2]) ? c[2] : null]);
    if (pts.length < 2) {   // gx:Track
      for (const tr of doc.getElementsByTagNameNS('*', 'Track')) for (const c of tr.getElementsByTagNameNS('*', 'coord')) { const v = c.textContent.trim().split(/\s+/).map(Number); pts.push([v[1], v[0], isNaN(v[2]) ? null : v[2]]); }
    }
    for (const pm of doc.getElementsByTagName('Placemark')) {
      const p = pm.getElementsByTagName('Point')[0]; if (!p) continue;
      const c = coords(txt(p, 'coordinates'))[0]; if (!c) continue;
      const nom = txt(pm, 'name');
      pois.push({ lat: c[1], lon: c[0], nom, desc: txt(pm, 'description').replace(/<[^>]+>/g, ' ').trim(), tipus: tipusDeNom(nom) });
    }
    const nom = txt(doc.getElementsByTagName('Document')[0], 'name') || txt(doc.getElementsByTagName('Placemark')[0], 'name') || nomF.replace(/\.[^.]+$/, '');
    return pts.length >= 2 ? { nom, desc: '', pts, pois } : null;
  }
  function deGeojson(j, nomF) {
    const pts = [], pois = [];
    const feats = j.type === 'FeatureCollection' ? j.features : j.type === 'Feature' ? [j] : [{ geometry: j, properties: {} }];
    for (const f of feats || []) {
      const gm = f.geometry || {}, pr = f.properties || {};
      if (gm.type === 'LineString') for (const c of gm.coordinates) pts.push([c[1], c[0], c[2] ?? null]);
      else if (gm.type === 'MultiLineString') for (const l of gm.coordinates) for (const c of l) pts.push([c[1], c[0], c[2] ?? null]);
      else if (gm.type === 'Point') pois.push({ lat: gm.coordinates[1], lon: gm.coordinates[0], nom: pr.name || pr.nom || '', desc: pr.desc || pr.description || '', tipus: tipusDeNom(pr.name || pr.type) });
    }
    const nom = (feats && feats[0] && feats[0].properties && (feats[0].properties.name || feats[0].properties.nom)) || nomF.replace(/\.[^.]+$/, '');
    return pts.length >= 2 ? { nom, desc: '', pts, pois } : null;
  }
  function actDeText(s) {
    s = String(s || '').toLowerCase();
    if (/bik|bici|btt|mtb|cycl/.test(s)) return 'btt';
    if (/run|trail|córrer|correr|cursa/.test(s)) return 'trail';
    if (/snowshoe|raquet/.test(s)) return 'raquetes';
    if (/ski|esquí|esqui/.test(s)) return 'esqui';
    if (/climb|alpin|ferrat/.test(s)) return 'alpinisme';
    return 'senderisme';
  }
  const escXml = (s) => String(s == null ? '' : s).replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
  function aGpx(r) {
    const wpt = (r.pois || []).map((p) => `<wpt lat="${p.lat.toFixed(6)}" lon="${p.lon.toFixed(6)}">${p.ele != null ? `<ele>${Math.round(p.ele)}</ele>` : ''}<name>${escXml(p.nom || tipusPoi(p.tipus).nom)}</name>${p.desc ? `<desc>${escXml(p.desc)}</desc>` : ''}<type>${escXml(p.tipus)}</type></wpt>`).join('\n');
    const trk = r.pts.map((p) => `<trkpt lat="${p[0].toFixed(6)}" lon="${p[1].toFixed(6)}">${p[2] != null ? `<ele>${Math.round(p[2] * 10) / 10}</ele>` : ''}</trkpt>`).join('\n');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Xoriguer Senderisme" xmlns="http://www.topografix.com/GPX/1/1">\n<metadata><name>${escXml(r.nom)}</name>${r.desc ? `<desc>${escXml(r.desc)}</desc>` : ''}</metadata>\n${wpt}\n<trk><name>${escXml(r.nom)}</name><type>${escXml(r.act || 'senderisme')}</type><trkseg>\n${trk}\n</trkseg></trk>\n</gpx>\n`;
  }
  function aKml(r) {
    const pm = (r.pois || []).map((p) => `<Placemark><name>${escXml(p.nom || tipusPoi(p.tipus).nom)}</name>${p.desc ? `<description>${escXml(p.desc)}</description>` : ''}<Point><coordinates>${p.lon},${p.lat}</coordinates></Point></Placemark>`).join('\n');
    const c = r.pts.map((p) => `${p[1].toFixed(6)},${p[0].toFixed(6)}${p[2] != null ? ',' + Math.round(p[2]) : ''}`).join(' ');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${escXml(r.nom)}</name>\n<Style id="r"><LineStyle><color>ff2ea8ff</color><width>4</width></LineStyle></Style>\n<Placemark><name>${escXml(r.nom)}</name><styleUrl>#r</styleUrl><LineString><tessellate>1</tessellate><coordinates>${c}</coordinates></LineString></Placemark>\n${pm}\n</Document></kml>\n`;
  }

  // ---------------- Dibuixos ----------------
  /** Miniatura del recorregut (SVG). */
  function miniatura(pts, mida = 74) {
    if (!pts || pts.length < 2) return `<svg viewBox="0 0 ${mida} ${mida}"></svg>`;
    const [s, w, n, e] = caixa(pts), kx = Math.cos(((s + n) / 2) * R2);
    const dx = (e - w) * kx || 1e-6, dy = (n - s) || 1e-6, esc = (mida - 14) / Math.max(dx, dy);
    const ox = (mida - dx * esc) / 2, oy = (mida - dy * esc) / 2;
    const pas = Math.max(1, Math.floor(pts.length / 150));
    let d = '';
    for (let i = 0; i < pts.length; i += pas) d += (d ? 'L' : 'M') + (ox + (pts[i][1] - w) * kx * esc).toFixed(1) + ' ' + (oy + (n - pts[i][0]) * esc).toFixed(1);
    const u = pts[pts.length - 1]; d += 'L' + (ox + (u[1] - w) * kx * esc).toFixed(1) + ' ' + (oy + (n - u[0]) * esc).toFixed(1);
    const p0 = pts[0];
    return `<svg viewBox="0 0 ${mida} ${mida}" aria-hidden="true"><path d="${d}" fill="none" stroke="#FFA82E" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`
      + `<circle cx="${(ox + (p0[1] - w) * kx * esc).toFixed(1)}" cy="${(oy + (n - p0[0]) * esc).toFixed(1)}" r="3.4" fill="#4CC38A" stroke="#fff" stroke-width="1"/></svg>`;
  }
  /** Color segons el pendent (%). */
  function colorPendent(p) {
    const a = Math.abs(p);
    return a < 5 ? '#4CC38A' : a < 10 ? '#F2C94C' : a < 18 ? '#FFA82E' : a < 28 ? '#E5533D' : '#C77DFF';
  }
  /** Perfil d'altitud (SVG) acolorit per pendent. Retorna { svg, x2i } per moure un cursor. */
  function perfil(pts, d, opt = {}) {
    const W = 600, H = opt.alt || 150, PE = 34, PD = 6, PT = 8, PB = 18;
    const alt = suavitza(pts.map((p) => p[2]), 3);
    const val = alt.filter((a) => a != null);
    if (val.length < 2) return null;
    let a0 = Math.min(...val), a1 = Math.max(...val);
    const marge = Math.max(20, (a1 - a0) * 0.12); a0 = Math.floor((a0 - marge) / 10) * 10; a1 = Math.ceil((a1 + marge / 2) / 10) * 10;
    const tot = d[d.length - 1] || 1;
    const X = (m) => PE + (m / tot) * (W - PE - PD), Y = (a) => PT + (1 - (a - a0) / (a1 - a0)) * (H - PT - PB);
    // mostres cada ~tot/300 m
    const n = Math.min(opt.mostres || 110, pts.length), mos = [];
    for (let k = 0, i = 0; k <= n; k++) {
      const m = (k / n) * tot; while (i < d.length - 2 && d[i + 1] < m) i++;
      const f = d[i + 1] > d[i] ? (m - d[i]) / (d[i + 1] - d[i]) : 0;
      const ai = alt[i] ?? alt[i + 1], aj = alt[i + 1] ?? alt[i];
      mos.push([m, ai == null ? null : ai + f * ((aj ?? ai) - ai)]);
    }
    let trams = '';
    for (let k = 1; k < mos.length; k++) {
      const [m0, h0] = mos[k - 1], [m1, h1] = mos[k];
      if (h0 == null || h1 == null) continue;
      const a = mos[Math.max(0, k - 3)], b = mos[Math.min(mos.length - 1, k + 2)];   // pendent d'un tros més llarg: menys soroll
      const pend = b[0] > a[0] && a[1] != null && b[1] != null ? (b[1] - a[1]) / (b[0] - a[0]) * 100 : 0;
      trams += `<path d="M${X(m0).toFixed(1)} ${Y(h0).toFixed(1)}L${X(m1).toFixed(1)} ${Y(h1).toFixed(1)}L${X(m1).toFixed(1)} ${H - PB}L${X(m0).toFixed(1)} ${H - PB}Z" fill="${colorPendent(pend)}" fill-opacity=".85"/>`;
    }
    const linia = mos.filter((x) => x[1] != null).map((x, i) => (i ? 'L' : 'M') + X(x[0]).toFixed(1) + ' ' + Y(x[1]).toFixed(1)).join('');
    // eixos
    const pasA = niceStep((a1 - a0) / 3), pasD = niceStep(tot / 5 / 1000) * 1000;
    let eix = '';
    for (let a = Math.ceil(a0 / pasA) * pasA; a <= a1; a += pasA) eix += `<line x1="${PE}" x2="${W - PD}" y1="${Y(a).toFixed(1)}" y2="${Y(a).toFixed(1)}" stroke="#41506A" stroke-width="1"/><text x="${PE - 4}" y="${(Y(a) + 4).toFixed(1)}" fill="#B9B2A5" font-size="11" text-anchor="end">${Math.round(opt.fAlt ? opt.fAlt(a) : a)}</text>`;
    for (let m = pasD; m < tot; m += pasD) eix += `<text x="${X(m).toFixed(1)}" y="${H - 4}" fill="#B9B2A5" font-size="11" text-anchor="middle">${opt.fDist ? opt.fDist(m) : Math.round(m / 100) / 10}</text>`;
    const svg = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${eix}${trams}<path d="${linia}" fill="none" stroke="#F6EFE2" stroke-width="1.6"/>`
      + `<line class="p-cursor" x1="0" x2="0" y1="${PT}" y2="${H - PB}" stroke="#F6EFE2" stroke-width="1.5" stroke-dasharray="3 3" visibility="hidden"/>${opt.marca != null ? `<line x1="${X(opt.marca)}" x2="${X(opt.marca)}" y1="${PT}" y2="${H - PB}" stroke="#6FB7FF" stroke-width="2.5"/>` : ''}</svg>`;
    return { svg, W, PE, PD, tot, X, alt };
  }
  function niceStep(x) {
    const p = 10 ** Math.floor(Math.log10(Math.max(x, 1e-9))), f = x / p;
    return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p;
  }
  /** Índex del punt a la distància m. */
  function idxDist(d, m) { let a = 0, b = d.length - 1; while (a < b) { const c = (a + b) >> 1; if (d[c] < m) a = c + 1; else b = c; } return a; }

  /** Omple les altituds que falten amb el model del terreny (Open-Meteo, Copernicus 90 m). Mostreja ≤ 300 punts. */
  async function omplAltitud(pts, fx = fetch) {
    const n = pts.length; if (n < 2) return pts;
    const d = [0]; for (let i = 1; i < n; i++) d.push(d[i - 1] + dist(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]));
    const pas = Math.max(25, d[n - 1] / 300), idx = [0];
    for (let i = 1; i < n; i++) if (d[i] - d[idx[idx.length - 1]] >= pas) idx.push(i);
    if (idx[idx.length - 1] !== n - 1) idx.push(n - 1);
    const elev = [];
    for (let k = 0; k < idx.length; k += 100) {
      const tros = idx.slice(k, k + 100);
      const u = 'https://api.open-meteo.com/v1/elevation?latitude=' + tros.map((i) => pts[i][0].toFixed(5)).join(',') + '&longitude=' + tros.map((i) => pts[i][1].toFixed(5)).join(',');
      if (k) await new Promise((ok) => setTimeout(ok, 350));
      let r = await fx(u); if (r.status === 429) { await new Promise((ok) => setTimeout(ok, 4000)); r = await fx(u); }
      if (!r.ok) throw new Error('altitud ' + r.status);
      const j = await r.json(); if (!j.elevation || j.elevation.length !== tros.length) throw new Error('altitud');
      elev.push(...j.elevation);
    }
    const out = pts.map((p) => [p[0], p[1], p[2]]);
    for (let k = 0; k < idx.length - 1; k++) {
      const a = idx[k], b = idx[k + 1];
      for (let i = a; i <= b; i++) { const f = d[b] === d[a] ? 0 : (d[i] - d[a]) / (d[b] - d[a]); out[i][2] = Math.round((elev[k] + f * (elev[k + 1] - elev[k])) * 10) / 10; }
    }
    return out;
  }

  /** Sortida i posta del sol (hora local en ms) per a un dia i un lloc (algorisme de NOAA simplificat). */
  function sol(t, lat, lon) {
    const d = new Date(t); d.setHours(12, 0, 0, 0);
    const J = d.getTime() / 864e5 + 2440587.5, n = Math.round(J - 2451545.0 + 0.0008);
    const Js = n - lon / 360, M = (357.5291 + 0.98560028 * Js) % 360, C = 1.9148 * Math.sin(M * R2) + 0.02 * Math.sin(2 * M * R2) + 0.0003 * Math.sin(3 * M * R2);
    const lam = (M + C + 180 + 102.9372) % 360, Jt = 2451545.0 + Js + 0.0053 * Math.sin(M * R2) - 0.0069 * Math.sin(2 * lam * R2);
    const dec = Math.asin(Math.sin(lam * R2) * Math.sin(23.44 * R2));
    const cosw = (Math.sin(-0.833 * R2) - Math.sin(lat * R2) * Math.sin(dec)) / (Math.cos(lat * R2) * Math.cos(dec));
    if (cosw > 1 || cosw < -1) return null;
    const w = Math.acos(cosw) / R2;
    const aMs = (j) => (j - 2440587.5) * 864e5;
    return { surt: aMs(Jt - w / 360), posta: aMs(Jt + w / 360) };
  }

  /** Coordenades UTM (WGS84) per dir-les per telèfon. */
  function utm(lat, lon) {
    const zona = Math.floor((lon + 180) / 6) + 1, a = 6378137, f = 1 / 298.257223563, k0 = 0.9996;
    const e2 = f * (2 - f), ep2 = e2 / (1 - e2), lon0 = ((zona - 1) * 6 - 180 + 3) * R2, φ = lat * R2, λ = lon * R2;
    const N = a / Math.sqrt(1 - e2 * Math.sin(φ) ** 2), T = Math.tan(φ) ** 2, C = ep2 * Math.cos(φ) ** 2, A = Math.cos(φ) * (λ - lon0);
    const M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * φ - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * φ) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * φ) - (35 * e2 ** 3 / 3072) * Math.sin(6 * φ));
    const x = k0 * N * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep2) * A ** 5 / 120) + 500000;
    let y = k0 * (M + N * Math.tan(φ) * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24 + (61 - 58 * T + T * T + 600 * C - 330 * ep2) * A ** 6 / 720));
    if (lat < 0) y += 10000000;
    const lletres = 'CDEFGHJKLMNPQRSTUVWX', banda = lletres[Math.max(0, Math.min(19, Math.floor((lat + 80) / 8)))];
    return { zona, banda, x: Math.round(x), y: Math.round(y) };
  }

  g.RUTA = { dist, ACTIVITATS, activitat, DIFICULTATS, TIPUS_POI, tipusPoi, tipusDeNom, desnivells, duradaMide, dificultatAuto, xifres, suavitza, caixa,
    simplifica, limita, semblanca, repetida, llegeixFitxer, aGpx, aKml, actDeText, miniatura, perfil, colorPendent, idxDist, omplAltitud, sol, utm };
})(typeof window !== 'undefined' ? window : globalThis);
