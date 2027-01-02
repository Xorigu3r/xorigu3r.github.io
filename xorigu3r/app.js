// Xorigu3r: editor de pantalles per a Garmin Edge i rellotges rodons
(function () {
  const $ = s => document.querySelector(s);
  const ls = {
    get(k, d) { try { const v = localStorage.getItem('xgv.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('xgv.' + k, JSON.stringify(v)); } catch (e) { } },
  };
  const S = {
    D: null, dev: null, nit: false, sim: ls.get('sim', true), t: 0,
    ftp: ls.get('ftp', 250), fcm: ls.get('fcm', 185), graella: ls.get('graella', 2), imant: ls.get('imant', true),
    sel: new Set(), entra: null, hist: [], fut: [], lang: ls.get('lang', null), pestanya: 'caselles', z: 2, guies: [],
    estil: ls.get('estil', 0),
    nom: ls.get('nom', ''), regles: ls.get('regles', true), centre: ls.get('centre', false), quad: ls.get('quad', 0), rat: null,
  };
  let nouId = 1;
  const id = () => nouId++;
  const L = k => (TEXTOS[S.lang] && TEXTOS[S.lang][k]) || TEXTOS.ca[k] || k;
  const VERSIO = '1.34.0';

  // ---------------------------------------------------------------- idioma
  /* color de les regles i les miniatures segons l'estil (blau pissarra o grafit) */
  const cT = (c) => (document.documentElement.dataset.tema === 'grafit' ? { '#31405A': '#434B54', '#41506A': '#5A636D', '#B9B2A5': '#C3C9CF', '#1E2A3B': '#2B3036', '#F6EFE2': '#F5F6F7' }[c] || c : c);
  function triaIdioma() {
    if (!S.lang) {
      // català per defecte; francès o anglès si el sistema ho és
      const n = (navigator.language || 'ca').slice(0, 2);
      S.lang = n === 'fr' || n === 'en' ? n : 'ca';
    }
    $('#idioma').value = S.lang;
    document.documentElement.lang = S.lang;
    document.querySelectorAll('[data-t]').forEach(e => { if (e.tagName === 'OPTGROUP') e.label = L(e.dataset.t); else e.textContent = L(e.dataset.t); });
    document.querySelectorAll('[data-th]').forEach(e => e.innerHTML = L(e.dataset.th));
    document.querySelectorAll('[data-tt]').forEach(e => e.title = L(e.dataset.tt));
  }

  // ---------------------------------------------------------------- dispositius
  function omplDispositius() {
    const s = $('#dispositiu');
    s.innerHTML = '';
    // dos grups: Edge i rellotges rodons
    for (const [g, rod] of [['grup_edge', false], ['grup_rell', true]]) {
      const og = document.createElement('optgroup'); og.label = L(g); og.dataset.t = g;
      for (const d of DISPOSITIUS.filter(d => !!d.rod === rod)) {
        const o = document.createElement('option');
        o.value = d.id; o.textContent = d.nom + '  ·  ' + d.w + '×' + d.h;
        og.appendChild(o);
      }
      if (og.children.length) s.appendChild(og);
    }
    const id0 = ls.get('dev', 'edge1030');
    posaDev(DISPOSITIUS.find(d => d.id === id0) || DISPOSITIUS.find(d => d.id === 'edge1030') || DISPOSITIUS[0]);
    s.value = S.dev.id;
    omplZones();
  }
  function omplZones() {
    const z = $('#zona'); z.innerHTML = '';
    for (const v of ZONES) z.appendChild(el('option', { value: v, textContent: L('zona_' + v) }));
    z.value = (S.D && S.D.zona) || 100;
  }
  // mitja pantalla o un terç: a l'Edge el camp comparteix la pantalla amb camps de Garmin (S.D.zona = % de l'alçada)
  const ZONES = [100, 50, 33];
  const altZona = z => z && z < 100 ? Math.round(S.base.h * z / 100) : S.base.h;
  function posaDev(base) {
    S.base = base;
    const z = S.D && S.D.zona;
    S.dev = z && z < 100 ? Object.assign({}, base, { h: altZona(z), zona: z }) : base;
    const sz = document.getElementById('zona'); if (sz) sz.value = z || 100;
  }

  // ---------------------------------------------------------------- coordenades
  const W = () => S.dev.w, H = () => S.dev.h;
  const px = (u, M) => Math.trunc(u * M / 1000);
  const un = (p, M) => Math.max(-1000, Math.min(2000, Math.ceil(p * 1000 / M - 1e-9)));
  function caixa(e) {   // en píxels del dispositiu
    if (e.t === 'L') {
      const x1 = px(e.x, W()), y1 = px(e.y, H()), x2 = px(e.x2, W()), y2 = px(e.y2, H());
      const g = Math.max(3, px(e.g, W()));
      return { x: Math.min(x1, x2) - g / 2, y: Math.min(y1, y2) - g / 2, w: Math.abs(x2 - x1) + g, h: Math.abs(y2 - y1) + g };
    }
    if (e.t === 'C') { const x = px(e.x, W()), y = px(e.y, H()); return { x, y, w: px(e.x + e.w, W()) - x, h: px(e.y + e.h, H()) - y }; }
    return { x: px(e.x, W()), y: px(e.y, H()), w: px(e.w, W()), h: px(e.h, H()) };
  }
  function caixaDe(llista) {
    if (!llista.length) return null;
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
    for (const e of llista) { const k = caixa(e); a = Math.min(a, k.x); b = Math.min(b, k.y); c = Math.max(c, k.x + k.w); d = Math.max(d, k.y + k.h); }
    return { x: a, y: b, w: c - a, h: d - b };
  }
  const seleccionades = () => S.D.peces.filter(e => S.sel.has(e.id));

  // ---------------------------------------------------------------- historial
  function foto() { return JSON.stringify(S.D); }
  function canvi() {
    S.hist.push(foto()); if (S.hist.length > 150) S.hist.shift();
    S.fut = [];
    $('#bDesfes').disabled = false; $('#bRefes').disabled = true;   // al mòbil no hi ha Ctrl+Z: el botó s'activa de seguida
  }
  function desfes() { if (!S.hist.length) return; S.fut.push(foto()); S.D = JSON.parse(S.hist.pop()); posaDev(S.base); netejaSel(); tot(); }
  function refes() { if (!S.fut.length) return; S.hist.push(foto()); S.D = JSON.parse(S.fut.pop()); posaDev(S.base); netejaSel(); tot(); }
  function netejaSel() { const ids = new Set(S.D.peces.map(e => e.id)); S.sel = new Set([...S.sel].filter(i => ids.has(i))); }

  function carregaDisseny(D, guardaZona) {
    const z0 = S.D && S.D.zona;
    S.D = { fons: D.fons || 'A', peces: D.peces.map(e => Object.assign({}, e, { id: e.id || id() })) };
    if (D.nit) S.D.nit = JSON.parse(JSON.stringify(D.nit));
    const z = D.zona || (guardaZona ? z0 : 0);
    if (z && ZONES.includes(z) && z < 100) S.D.zona = z;
    if (S.base) posaDev(S.base);
    nouId = Math.max(nouId, ...S.D.peces.map(e => e.id + 1), 1);
    S.sel.clear(); S.entra = null;
  }

  // ---------------------------------------------------------------- dibuix
  const cv = $('#cv'), sobre = $('#sobre'), ctx = cv.getContext('2d'), sctx = sobre.getContext('2d');
  function mida() {
    const m = $('#marc').getBoundingClientRect();
    const marge = S.regles ? 130 : 70;   // amb regles cal lloc al voltant del marc
    const tp = marcTipus(), fm = tp && window.XG_APARELL ? XG_APARELL.mides(tp, W(), H()) : { w: W(), h: H() };
    const zf = Math.max(0.5, Math.min((m.width - marge) / fm.w, (m.height - marge) / fm.h, 4));
    const z = Math.max(0.25, Math.min(zf * (S.zu || 1), 16));
    S.z = z;
    // es dibuixa a la resolució de la finestra perquè es vegi nítid
    S.k = Math.min(6, Math.max(1, z * (window.devicePixelRatio || 1)));
    cv.width = Math.round(W() * S.k); cv.height = Math.round(H() * S.k);
    const cw = W() * z, ch = H() * z;
    for (const c of [cv, sobre]) { c.style.width = cw + 'px'; c.style.height = ch + 'px'; }
    posaVista(cw, ch);
    cv.classList.toggle('rod', !!S.dev.rod); cv.classList.toggle('rod-zona', !!(S.dev.rod && S.D && S.D.zona));
    const dpr = window.devicePixelRatio || 1;
    sobre.width = Math.round(cw * dpr); sobre.height = Math.round(ch * dpr);
    pinta();
  }

  // la vista es pot apropar (roda del ratolí) i moure (espai o botó del mig + arrossegar)
  S.zu = 1; S.pan = { x: 0, y: 0 }; S.marcAp = ls.get('marcAp', true);
  let aparell = null;
  // tipus de marc: 'edge', 'karoo', 'rod' (rellotge) o 'cap' (rellotge amb una zona: no es veu el cercle sencer)
  function marcTipus0() { return S.dev.rod && S.D && S.D.zona ? 'cap' : S.dev.karoo || S.dev.id === 'karoo' ? 'karoo' : S.dev.rod ? 'rod' : 'edge'; }
  function marcTipus() { const t = S.marcAp ? marcTipus0() : null; return t === 'cap' ? null : t; }
  function posaVista(cw, ch) {
    const tp = marcTipus(), m = tp && window.XG_APARELL ? XG_APARELL.mides(tp, cw, ch) : null;
    // la pantalla no va al mig de l'aparell (a sota hi ha més marc): es puja perquè l'aparell quedi centrat
    const dy = m ? Math.round(m.h / 2 - (m.sy + ch / 2)) : 0;
    cv.style.transform = sobre.style.transform = 'translate(' + Math.round(S.pan.x) + 'px,' + Math.round(S.pan.y - dy) + 'px)';
    if (!aparell) { aparell = document.createElement('canvas'); $('#marc').insertBefore(aparell, cv); }
    $('#marc').classList.toggle('amb-aparell', !!m);
    aparell.style.display = m ? '' : 'none';
    if (!m) { indicaZoom(); return; }
    const dpr = window.devicePixelRatio || 1, clau = [tp, Math.round(cw), Math.round(ch), dpr].join();
    aparell.className = 'aparell aparell-' + tp;
    if (aparell.dataset.clau !== clau) {
      aparell.dataset.clau = clau;
      aparell.width = Math.round(m.w * dpr); aparell.height = Math.round(m.h * dpr);
      aparell.style.width = m.w + 'px'; aparell.style.height = m.h + 'px';
      const g = aparell.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); XG_APARELL.dibuixa(g, tp, cw, ch);
    }
    aparell.style.transform = 'translate(' + Math.round(S.pan.x) + 'px,' + Math.round(S.pan.y) + 'px)';
    indicaZoom();
  }
  function fesZoom(f, cx, cy) {
    const zu0 = S.zu, zu = Math.max(0.5, Math.min(6, zu0 * f)); if (Math.abs(zu - zu0) < 1e-6) return;
    const r = cv.getBoundingClientRect(), mc = $('#marc').getBoundingClientRect(), k = zu / zu0;
    // es manté quiet el punt de sota el ratolí (o el centre)
    const px = cx == null ? mc.left + mc.width / 2 : cx, py = cy == null ? mc.top + mc.height / 2 : cy;
    S.pan.x += (px - (r.left + r.width / 2)) * (1 - k); S.pan.y += (py - (r.top + r.height / 2)) * (1 - k);
    S.zu = zu; if (Math.abs(zu - 1) < 0.01) { S.zu = 1; S.pan = { x: 0, y: 0 }; }
    mida();
  }
  function ajustaVista() { S.zu = 1; S.pan = { x: 0, y: 0 }; mida(); }
  let zoomN = null;
  function indicaZoom() { if (zoomN) zoomN.textContent = Math.round(S.zu * 100) + '%'; }
  (function () {
    const mc = $('#marc');
    mc.addEventListener('wheel', ev => { ev.preventDefault(); fesZoom(ev.deltaY < 0 ? 1.15 : 1 / 1.15, ev.clientX, ev.clientY); }, { passive: false });
    let espai = false, pa = null;
    const escriu = t => t && /INPUT|TEXTAREA|SELECT/.test(t.tagName);
    window.addEventListener('keydown', ev => { if (ev.code === 'Space' && !escriu(ev.target) && !ev.repeat) { espai = true; mc.classList.add('pot-moure'); if (ev.target === document.body) ev.preventDefault(); } });
    window.addEventListener('keyup', ev => { if (ev.code === 'Space') { espai = false; mc.classList.remove('pot-moure'); } });
    mc.addEventListener('mousedown', ev => {
      if (!(ev.button === 1 || (ev.button === 0 && espai))) return;
      ev.preventDefault(); ev.stopPropagation();
      pa = { x: ev.clientX, y: ev.clientY, p0: Object.assign({}, S.pan) }; mc.classList.add('movent');
    }, true);
    window.addEventListener('mousemove', ev => { if (!pa) return; S.pan = { x: pa.p0.x + ev.clientX - pa.x, y: pa.p0.y + ev.clientY - pa.y }; posaVista(parseFloat(cv.style.width), parseFloat(cv.style.height)); pintaRegles(); });
    window.addEventListener('mouseup', () => { if (pa) { pa = null; mc.classList.remove('movent'); } });
    // botons de zoom i del marc, al peu
    const vista = document.querySelector('.peu .vista');
    if (vista) {
      const xb = (txt, tt, f) => { const b = document.createElement('button'); b.className = 'xip'; b.textContent = txt; b.dataset.tt = tt; b.onclick = f; return b; };
      zoomN = document.createElement('span'); zoomN.className = 'zoom-n'; zoomN.dataset.tt = 'zoom_t';
      const zx = document.createElement('span'); zx.className = 'zoom-xips';
      zx.append(xb('−', 'zoom_menys', () => fesZoom(1 / 1.25)), zoomN, xb('+', 'zoom_mes', () => fesZoom(1.25)), xb('⤢', 'zoom_ajusta', ajustaVista));
      const bm = xb('▢ ', 'marc_ap_t', () => { S.marcAp = !S.marcAp; ls.set('marcAp', S.marcAp); bm.classList.toggle('on', S.marcAp); mida(); });
      const tm = document.createElement('span'); tm.dataset.t = 'marc_ap'; bm.appendChild(tm); bm.classList.toggle('on', S.marcAp);
      const bi = xb('🖼 ', 'img_t', () => XG_IMATGE({ D: visibles(), dev: S.dev, vals: valors(), ftp: S.ftp, fcm: S.fcm, nit: S.nit, tipus: marcTipus0(), nom: S.nom, W: W(), H: H() }));
      const ti = document.createElement('span'); ti.dataset.t = 'img_bt'; bi.appendChild(ti); bi.id = 'bImatge';
      vista.prepend(zx, bm, bi);
    }
  })();

  function valors() { return valorsSimulats(S.t, S.ftp, S.fcm); }
  // peces amagades a l'editor (ull de la llista de peces): no es dibuixen aqui, pero van igual al codi
  const visibles = () => S.prev ? S.prev : S.D.peces.some(e => e.amaga) ? Object.assign({}, S.D, { peces: S.D.peces.filter(e => !e.amaga) }) : S.D;
  // vista prèvia: en passar el ratolí per sobre d'una plantilla, distribució o fons es dibuixa sense aplicar-lo
  function previsual(D) {
    if ((S.prev || null) === (D || null)) return;
    S.prev = D || null; $('#marc').classList.toggle('previsual', !!D); pinta();
  }
  function pinta() {
    if (cv.classList.contains('rod') !== !!S.dev.rod || cv.classList.contains('rod-zona') !== !!(S.dev.rod && S.D.zona)) { mida(); return; }
    dibuixaDisseny(ctx, visibles(), S.dev, valors(), { nit: S.nit, ftp: S.ftp, fcm: S.fcm, k: S.k, rodo: S.dev.rod });
    pintaSobre();
  }

  function pintaSobre() {
    const dpr = window.devicePixelRatio || 1, z = S.z * dpr;
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.clearRect(0, 0, sobre.width, sobre.height);
    sctx.setTransform(z, 0, 0, z, 0, 0);
    const lw = 1 / z;
    // graella suau
    if (S.graella > 2 && arr && arr.mode) {
      sctx.strokeStyle = 'rgba(65,80,106,.35)'; sctx.lineWidth = lw;
      sctx.beginPath();
      for (let x = 0; x <= W(); x += S.graella) { sctx.moveTo(x, 0); sctx.lineTo(x, H()); }
      for (let y = 0; y <= H(); y += S.graella) { sctx.moveTo(0, y); sctx.lineTo(W(), y); }
      sctx.stroke();
    }
    // quadrícula triada a la barra «vista»
    if (S.quad) {
      const lv = linQuad(W()), lh = linQuad(H());
      sctx.strokeStyle = S.quad < 0 ? 'rgba(255,168,46,.55)' : 'rgba(120,140,170,.45)'; sctx.lineWidth = lw;
      sctx.setLineDash(S.quad < 0 ? [5 * lw, 4 * lw] : []);
      sctx.beginPath();
      for (const x of lv) { sctx.moveTo(x + .5 * lw, 0); sctx.lineTo(x + .5 * lw, H()); }
      for (const y of lh) { sctx.moveTo(0, y + .5 * lw); sctx.lineTo(W(), y + .5 * lw); }
      sctx.stroke(); sctx.setLineDash([]);
    }
    // línies del centre
    if (S.centre) {
      sctx.strokeStyle = 'rgba(255,79,160,.8)'; sctx.lineWidth = lw; sctx.setLineDash([6 * lw, 4 * lw]);
      const cx = Math.floor(W() / 2), cy = Math.floor(H() / 2);
      sctx.beginPath(); sctx.moveTo(cx + .5 * lw, 0); sctx.lineTo(cx + .5 * lw, H()); sctx.moveTo(0, cy + .5 * lw); sctx.lineTo(W(), cy + .5 * lw); sctx.stroke();
      sctx.setLineDash([]);
    }
    const sel = seleccionades();
    // la peça de la llista que té el ratolí a sobre
    const hv = S.hover != null && S.D.peces.find(e => e.id === S.hover);
    if (hv) { const k = caixa(hv); sctx.fillStyle = 'rgba(255,168,46,.18)'; sctx.fillRect(k.x, k.y, k.w, k.h); sctx.strokeStyle = '#FFD38A'; sctx.lineWidth = 2 * lw; sctx.strokeRect(k.x, k.y, k.w, k.h); }
    // contorn de cada peça seleccionada
    sctx.setLineDash([4 * lw, 3 * lw]);
    sctx.strokeStyle = '#FFA82E'; sctx.lineWidth = lw;
    for (const e of sel) { const k = caixa(e); sctx.strokeRect(k.x, k.y, k.w, k.h); }
    sctx.setLineDash([]);
    // caixa i nanses
    const k = caixaDe(sel);
    if (k) {
      sctx.strokeStyle = '#FFA82E'; sctx.lineWidth = 2 * lw;
      if (!(sel.length === 1 && sel[0].t === 'L')) sctx.strokeRect(k.x, k.y, k.w, k.h);
      for (const n of nanses().sort((a, b) => (a.rod ? 1 : 0) - (b.rod ? 1 : 0))) {   // els vertexs del poligon, a sobre
        sctx.fillStyle = '#FFFFFF'; sctx.strokeStyle = '#F2650F'; sctx.lineWidth = 2 * lw;
        const r = 5 / S.z;
        sctx.beginPath(); if (n.rod) { sctx.fillStyle = '#FFA82E'; sctx.arc(n.x, n.y, r, 0, 7); } else sctx.rect(n.x - r, n.y - r, 2 * r, 2 * r); sctx.fill(); sctx.stroke();
      }
    }
    // línia entre caselles que es pot arrossegar
    const dv = arr && arr.mode === 'div' ? arr.dv : sobreDiv;
    if (dv) {
      sctx.strokeStyle = '#FFA82E'; sctx.lineWidth = 3 * lw;
      const p = dv.v ? px(dv.pos, W()) : px(dv.pos, H());
      sctx.beginPath();
      if (dv.v) { sctx.moveTo(p, px(dv.a, H())); sctx.lineTo(p, px(dv.b, H())); } else { sctx.moveTo(px(dv.a, W()), p); sctx.lineTo(px(dv.b, W()), p); }
      sctx.stroke();
    }
    // guies de l'imant
    sctx.strokeStyle = '#FF4FA0'; sctx.lineWidth = lw;
    for (const g of S.guies) {
      sctx.beginPath();
      if (g.v != null) { sctx.moveTo(g.v + .5 / S.z, 0); sctx.lineTo(g.v + .5 / S.z, H()); } else { sctx.moveTo(0, g.h + .5 / S.z); sctx.lineTo(W(), g.h + .5 / S.z); }
      sctx.stroke();
    }
    // rectangle de selecció
    if (arr && arr.mode === 'marc') {
      const r = rectMarc();
      sctx.fillStyle = 'rgba(255,168,46,.12)'; sctx.fillRect(r.x, r.y, r.w, r.h);
      sctx.strokeStyle = '#FFA82E'; sctx.lineWidth = lw; sctx.strokeRect(r.x, r.y, r.w, r.h);
    }
    pintaRegles();
  }

  // ---------------------------------------------------------------- regles i quadrícula
  function linQuad(M) {   // posicions (px del dispositiu) de les línies de la quadrícula
    const r = [];
    if (S.quad > 0) for (let v = S.quad; v < M; v += S.quad) r.push(v);
    else if (S.quad < 0) for (let i = 1; i < -S.quad; i++) r.push(Math.round(i * M / -S.quad));
    return r;
  }
  const rg = $('#regles'), rctx = rg.getContext('2d');
  window.addEventListener('xoriguer-tema', () => pintaRegles());
  function pintaRegles() {
    const m = $('#marc').getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    const bw = Math.round(m.width * dpr), bh = Math.round(m.height * dpr);
    if (rg.width !== bw || rg.height !== bh) { rg.width = bw; rg.height = bh; }
    rctx.setTransform(1, 0, 0, 1, 0, 0); rctx.clearRect(0, 0, bw, bh);
    if (!S.regles) return;
    rctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const c = cv.getBoundingClientRect(), ox = c.left - m.left, oy = c.top - m.top, z = S.z;
    // separació de la pantalla i gruix de la regla; amb el marc de l'aparell, la regla va per fora del marc
    const ap = document.querySelector('#marc.amb-aparell canvas.aparell'), ar = ap && ap.style.display !== 'none' ? ap.getBoundingClientRect() : null;
    const T = 20, GH = ar ? Math.round(c.top - ar.top) + 6 : 24, GV = ar ? Math.round(c.left - ar.left) + 6 : 24;
    const k = caixaDe(seleccionades());
    // pas de les marques segons el zoom
    const menor = [1, 2, 5, 10, 20, 25, 50].find(s => s * z >= 5) || 50;
    const major = [10, 20, 25, 50, 100, 200].find(s => s * z >= 38 && s % menor === 0) || 200;
    rctx.font = '10px system-ui, "Segoe UI", sans-serif'; rctx.lineWidth = 1;
    const eix = (horitz) => {
      const G = horitz ? GH : GV;
      const M = horitz ? W() : H(), L0 = horitz ? ox : oy, llarg = M * z;
      // la regla es dibuixa en un sistema on «a» va al llarg i «b» cap a fora de la pantalla
      rctx.save();
      if (horitz) rctx.setTransform(dpr, 0, 0, dpr, dpr * L0, dpr * (oy - G));
      else rctx.setTransform(0, dpr, dpr, 0, dpr * (ox - G), dpr * L0);   // gira: a → y, b → x
      // fons
      rctx.fillStyle = cT('#31405A'); rctx.strokeStyle = cT('#41506A');
      rctx.beginPath(); rctx.rect(-0.5, -T + 0.5, llarg + 1, T - 1); rctx.fill(); rctx.stroke();
      // selecció
      if (k) { const a0 = (horitz ? k.x : k.y) * z, a1 = (horitz ? k.x + k.w : k.y + k.h) * z; rctx.fillStyle = 'rgba(255,168,46,.30)'; rctx.fillRect(a0, -T + 1, a1 - a0, T - 2); }
      // marques
      rctx.strokeStyle = '#8E98A8'; rctx.beginPath();
      for (let v = 0; v <= M; v += menor) {
        const a = Math.round(v * z) + 0.5, ll = v % major === 0 ? 9 : (v % (menor * 5) === 0 ? 6 : 3);
        rctx.moveTo(a, 0); rctx.lineTo(a, -ll);
      }
      rctx.stroke();
      // centre: marca taronja (fletxa cap a la pantalla)
      const mig = Math.floor(M / 2), am = mig * z;
      rctx.strokeStyle = '#FFA82E'; rctx.lineWidth = 2; rctx.beginPath(); rctx.moveTo(am, 0); rctx.lineTo(am, -T + 1); rctx.stroke(); rctx.lineWidth = 1;
      rctx.fillStyle = '#FFA82E'; rctx.beginPath(); rctx.moveTo(am - 5, 0); rctx.lineTo(am + 5, 0); rctx.lineTo(am, 6); rctx.closePath(); rctx.fill();
      rctx.restore();
      // els textos es posen amb una transformació pròpia perquè sempre es llegeixin bé
      // (a la regla vertical, girats 90° i de baix a dalt)
      const posa = (a, b) => horitz ? rctx.setTransform(dpr, 0, 0, dpr, dpr * (L0 + a), dpr * (oy - G + b))
        : rctx.setTransform(0, -dpr, dpr, 0, dpr * (ox - G + b), dpr * (L0 + a));
      rctx.textBaseline = 'middle';
      rctx.fillStyle = cT('#B9B2A5'); rctx.textAlign = 'left';
      for (let v = 0; v <= M; v += major) {
        if (Math.abs(v - mig) * z < 24 || (S.rat && Math.abs(v - (horitz ? S.rat.x : S.rat.y)) * z < 20)) continue;
        if (horitz) { posa(v * z + 3, -T + 7); rctx.fillText(String(v), 0, 0); }
        else { posa(v * z - 3, -T + 7); rctx.fillText(String(v), 0, 0); }
      }
      const etiqueta = (a, txt, fons) => {
        const w = rctx.measureText(txt).width + 8, h = 13;
        posa(a, -T / 2); rctx.fillStyle = fons; rctx.beginPath();
        if (rctx.roundRect) rctx.roundRect(-w / 2, -h / 2, w, h, 4); else rctx.rect(-w / 2, -h / 2, w, h);
        rctx.fill(); rctx.fillStyle = cT('#1E2A3B'); rctx.textAlign = 'center'; rctx.fillText(txt, 0, 0.5); rctx.textAlign = 'left';
      };
      etiqueta(am, String(mig), '#FFA82E');
      // punter
      if (S.rat) {
        const v = Math.floor(horitz ? S.rat.x : S.rat.y), ap = Math.round(v * z) + 0.5;
        rctx.strokeStyle = cT('#F6EFE2');
        if (horitz) rctx.setTransform(dpr, 0, 0, dpr, dpr * L0, dpr * (oy - G)); else rctx.setTransform(0, dpr, dpr, 0, dpr * (ox - G), dpr * L0);
        rctx.beginPath(); rctx.moveTo(ap, 0); rctx.lineTo(ap, -T); rctx.stroke();
        etiqueta(ap, String(v), cT('#F6EFE2'));
      }
    };
    eix(true); eix(false);
  }

  function nanses() {
    const sel = seleccionades();
    if (!sel.length) return [];
    if (sel.length === 1 && sel[0].t === 'L') {
      const e = sel[0];
      return [{ i: 'p1', x: px(e.x, W()), y: px(e.y, H()), c: 'move' }, { i: 'p2', x: px(e.x2, W()), y: px(e.y2, H()), c: 'move' }];
    }
    const k = caixaDe(sel), x0 = k.x, y0 = k.y, x1 = k.x + k.w, y1 = k.y + k.h, xm = (x0 + x1) / 2, ym = (y0 + y1) / 2;
    // poligon sol: una nansa rodona a cada vertex (es mouen dins de la seva caixa)
    const vx = [];
    if (sel.length === 1 && sel[0].t === 'G') {
      const q = sel[0].pts || [];
      for (let i = 0; i + 1 < q.length; i += 2) vx.push({ i: 'v' + i, x: k.x + q[i] * k.w / 1000, y: k.y + q[i + 1] * k.h / 1000, c: 'crosshair', rod: 1 });
    }
    return vx.concat([
      { i: 'nw', x: x0, y: y0, c: 'nwse-resize' }, { i: 'n', x: xm, y: y0, c: 'ns-resize' }, { i: 'ne', x: x1, y: y0, c: 'nesw-resize' },
      { i: 'e', x: x1, y: ym, c: 'ew-resize' }, { i: 'se', x: x1, y: y1, c: 'nwse-resize' }, { i: 's', x: xm, y: y1, c: 'ns-resize' },
      { i: 'sw', x: x0, y: y1, c: 'nesw-resize' }, { i: 'w', x: x0, y: ym, c: 'ew-resize' },
    ]);
  }

  // ---------------------------------------------------------------- ratolí
  let arr = null;   // arrossegament en curs
  function punt(ev) {
    const r = sobre.getBoundingClientRect();
    return { x: (ev.clientX - r.left) / S.z, y: (ev.clientY - r.top) / S.z };
  }
  // la peça de més amunt sota el punt (sense el fons, ni les bloquejades o amagades)
  function pecaA(p) { return pecesA(p)[0] || null; }
  function pecesA(p, totes) {
    const r = [];
    for (let i = S.D.peces.length - 1; i >= 0; i--) {
      const e = S.D.peces[i]; if (!totes && (e.bg || e.bloc || e.amaga)) continue;
      const k = caixa(e), m = 2 / S.z;
      if (p.x >= k.x - m && p.x <= k.x + k.w + m && p.y >= k.y - m && p.y <= k.y + k.h + m) r.push(e);
    }
    return r;
  }
  function nansaA(p) {
    const r = 7 / S.z;
    return nanses().find(n => Math.abs(n.x - p.x) <= r && Math.abs(n.y - p.y) <= r) || null;
  }
  function grupDe(e) { return e.grp && S.entra !== e.grp ? S.D.peces.filter(x => x.grp === e.grp) : [e]; }

  // ---- línies entre caselles: es busca una vora compartida per caselles dels dos costats
  let sobreDiv = null;
  function divisoriaA(p, sol) {
    const cel = S.D.peces.filter(e => e.t === 'C');
    if (cel.length < 2) return null;
    const tol = 5 / S.z;
    let millor = null;
    for (const v of [true, false]) {
      const pp = v ? p.x : p.y, M = v ? W() : H(), M2 = v ? H() : W(), q = un(v ? p.y : p.x, M2);
      const vores = new Set();
      cel.forEach(e => { vores.add(v ? e.x : e.y); vores.add(v ? e.x + e.w : e.y + e.h); });
      for (const pos of vores) {
        if (pos <= 2 || pos >= 998) continue;
        const dist = Math.abs(px(pos, M) - pp);
        if (dist > tol || (millor && dist >= millor.dist)) continue;
        const toca = (a, b) => Math.abs(a - b) <= 2;
        const abans = cel.filter(e => toca(v ? e.x + e.w : e.y + e.h, pos)), despres = cel.filter(e => toca(v ? e.x : e.y, pos));
        if (!abans.length || !despres.length) continue;
        // tram continu de la línia que conté el punter
        const trams = [...abans, ...despres].map(e => v ? [e.y, e.y + e.h] : [e.x, e.x + e.w]).sort((a, b) => a[0] - b[0]);
        let tram = null;
        for (const t of trams) {
          if (tram && t[0] <= tram[1] + 2) tram[1] = Math.max(tram[1], t[1]);
          else { if (tram && q >= tram[0] && q <= tram[1]) break; tram = [t[0], t[1]]; }
        }
        if (sol) { const k = [...abans, ...despres].map(e => v ? [e.y, e.y + e.h] : [e.x, e.x + e.w]).filter(t => q >= t[0] && q <= t[1]); tram = k.length ? [Math.max(...k.map(t => t[0])), Math.min(...k.map(t => t[1]))] : null; }
        if (!tram || q < tram[0] - 2 || q > tram[1] + 2) continue;
        const dins = e => { const a = v ? e.y : e.x, b = v ? e.y + e.h : e.x + e.w; return a >= tram[0] - 2 && b <= tram[1] + 2; };
        const A = abans.filter(dins), B = despres.filter(dins);
        if (!A.length || !B.length) continue;
        millor = { v, pos, a: tram[0], b: tram[1], A: A.map(e => e.id), B: B.map(e => e.id), dist };
      }
    }
    return millor;
  }
  function mouDivisoria(p, lliure) {
    const dv = arr.dv, v = dv.v, M = v ? W() : H();
    const A = arr.ini.filter(o => dv.A.includes(o.id)), B = arr.ini.filter(o => dv.B.includes(o.id));
    const min = Math.ceil(14 * 1000 / M);
    const lo = Math.max(...A.map(o => (v ? o.x : o.y) + min)), hi = Math.min(...B.map(o => (v ? o.x + o.w : o.y + o.h) - min));
    let pos = un(v ? p.x : p.y, M);
    S.guies = [];
    if (!lliure) {
      // s'enganxa a 1/2, 1/3, 1/4... i a les vores de les altres caselles
      const llocs = [250, 333, 500, 667, 750];
      S.D.peces.forEach(e => { if (e.t === 'C' && !dv.A.includes(e.id) && !dv.B.includes(e.id)) llocs.push(v ? e.x : e.y, v ? e.x + e.w : e.y + e.h); });
      const th = Math.ceil(6 / S.z * 1000 / M);
      let m = null; for (const l of llocs) if (Math.abs(l - pos) <= th && (m == null || Math.abs(l - pos) < Math.abs(m - pos))) m = l;
      if (m != null) { pos = m; S.guies.push(v ? { v: px(m, W()) } : { h: px(m, H()) }); }
    }
    pos = Math.max(lo, Math.min(hi, pos));
    for (const o of A) { const e = S.D.peces.find(x => x.id === o.id); if (v) e.w = pos - o.x; else e.h = pos - o.y; }
    for (const o of B) { const e = S.D.peces.find(x => x.id === o.id); if (v) { e.x = pos; e.w = o.x + o.w - pos; } else { e.y = pos; e.h = o.y + o.h - pos; } }
    dv.pos = pos;
  }

  sobre.addEventListener('mousedown', ev => {
    if (ev.button !== 0) return;
    const p = punt(ev);
    const n = nansaA(p);
    const dv = n ? null : divisoriaA(p, ev.ctrlKey);
    if (dv) {
      arr = { mode: 'div', dv, p0: p, ini: S.D.peces.filter(e => dv.A.includes(e.id) || dv.B.includes(e.id)).map(e => Object.assign({}, e)), fet: false };
      return;
    }
    if (n) {
      const sel = seleccionades();
      arr = { mode: n.i.startsWith('p') ? 'punt' : n.i.startsWith('v') ? 'vert' : 'mida', n: n.i, p0: p, ini: sel.map(e => Object.assign({}, e)), k0: caixaDe(sel), fet: false };
      return;
    }
    tancaMenuCapes();
    const fonsSel = seleccionades().find(x => { if (!x.bg || x.bloc || x.amaga) return false; const k = caixa(x), m = 2 / S.z; return p.x >= k.x - m && p.x <= k.x + k.w + m && p.y >= k.y - m && p.y <= k.y + k.h + m; });
    const e = fonsSel || pecaA(p);
    if (e) {
      const g = grupDe(e);
      // ja era la triada: si es clica sense moure, es tria la de sota (es va passant per totes les del punt)
      let seg = null;
      if (!ev.shiftKey && !ev.ctrlKey && S.sel.size && [...S.sel].every(i => g.some(x => x.id === i))) {
        const sota = pecesA(p).filter(x => !g.includes(x));
        const grups = new Set(); const llista = [];
        for (const x of sota) { const kk = x.grp && S.entra !== x.grp ? x.grp : 'u' + x.id; if (!grups.has(kk)) { grups.add(kk); llista.push(x); } }
        if (llista.length) seg = llista[0];
      }
      if (ev.shiftKey || ev.ctrlKey) {
        const ja = g.every(x => S.sel.has(x.id));
        g.forEach(x => ja ? S.sel.delete(x.id) : S.sel.add(x.id));
      } else if (!S.sel.has(e.id)) {
        S.sel = new Set(g.map(x => x.id));
      }
      if (e.grp !== S.entra) S.entra = null;
      const sel = seleccionades();
      arr = { mode: 'mou', p0: p, ini: sel.map(x => Object.assign({}, x)), k0: caixaDe(sel), fet: false, seg };
    } else {
      if (!ev.shiftKey) S.sel.clear();
      S.entra = null;
      arr = { mode: 'marc', p0: p, p1: p, ja: new Set(S.sel) };
    }
    props(); pintaSobre();
  });

  const paletaEl = $('.paleta');
  window.addEventListener('mousemove', ev => {
    const p = punt(ev);
    if (S.regles) {
      const dins = p.x >= 0 && p.x <= W() && p.y >= 0 && p.y <= H() && (!arr || !arr.aMeves);
      const nou = dins ? { x: p.x, y: p.y } : null;
      if (nou || S.rat) { S.rat = nou; if (!arr) pintaRegles(); }
    }
    if (!arr) {
      const n = nansaA(p);
      const dv = n ? null : divisoriaA(p, ev.ctrlKey);
      if ((dv && dv.a) !== (sobreDiv && sobreDiv.a) || (dv && dv.pos) !== (sobreDiv && sobreDiv.pos) || (dv && dv.v) !== (sobreDiv && sobreDiv.v)) { sobreDiv = dv; pintaSobre(); }
      sobre.style.cursor = n ? n.c : dv ? (dv.v ? 'col-resize' : 'row-resize') : (pecaA(p) ? 'move' : 'default');
      return;
    }
    if (arr.mode === 'marc') {
      arr.p1 = p;
      const r = rectMarc();
      S.sel = new Set(arr.ja);
      for (const e of S.D.peces) {
        if (e.bg || e.bloc || e.amaga) continue;
        const k = caixa(e);
        if (k.x < r.x + r.w && k.x + k.w > r.x && k.y < r.y + r.h && k.y + k.h > r.y) grupDe(e).forEach(x => S.sel.add(x.id));
      }
      pintaSobre();
      return;
    }
    let dx = p.x - arr.p0.x, dy = p.y - arr.p0.y;
    if (!arr.fet) { if (Math.abs(dx) + Math.abs(dy) < 2 / S.z) return; canvi(); arr.fet = true; if (arr.mode === 'mou') paletaEl.classList.add('pot'); }
    if (arr.mode === 'mou') {
      // si es porta a la columna de l'esquerra, es desarà a «Les meves» (i la peça torna al seu lloc)
      const sota = document.elementFromPoint(ev.clientX, ev.clientY);
      const aMeves = !!(sota && sota.closest('.paleta'));
      if (aMeves !== !!arr.aMeves) { arr.aMeves = aMeves; paletaEl.classList.toggle('rep', aMeves); document.body.style.cursor = aMeves ? 'copy' : ''; }
      if (aMeves) { S.guies = []; restaura(); pinta(); return; }
    }
    if (arr.mode === 'mou') mou(dx, dy, ev.altKey);
    else if (arr.mode === 'mida') redimensiona(p, ev.shiftKey, ev.altKey);
    else if (arr.mode === 'punt') mouPunt(p, ev.altKey);
    else if (arr.mode === 'vert') mouVertex(p);
    else if (arr.mode === 'div') mouDivisoria(p, ev.altKey);
    pinta(); propsValors();
  });

  window.addEventListener('mouseup', () => {
    if (!arr) return;
    let fet = arr.fet;
    const aMeves = arr.mode === 'mou' && arr.aMeves;
    if (arr.mode === 'div' && !fet) {
      // un clic sobre la línia selecciona la casella del punter
      const e = pecaA(arr.p0); if (e) S.sel = new Set([e.id]);
    }
    if (aMeves) { restaura(); S.hist.pop(); fet = false; }   // la pantalla queda igual
    if (arr.mode === 'mou' && !fet && arr.seg) { S.sel = new Set(grupDe(arr.seg).map(x => x.id)); if (arr.seg.grp !== S.entra) S.entra = null; }
    paletaEl.classList.remove('pot', 'rep'); document.body.style.cursor = '';
    arr = null; S.guies = [];
    if (fet) desa();
    props(); pinta();
    if (aMeves) desaMeva();
  });

  // pantalles tàctils (mòbil i tauleta, 07/12/2026): un dit = ratolí; dos dits = apropar i moure la vista
  (function () {
    let dits = null, toc = 0;
    const ratoli = (tipus, t, on) => (on || sobre).dispatchEvent(new MouseEvent(tipus, { clientX: t.clientX, clientY: t.clientY, button: 0, buttons: tipus === 'mouseup' ? 0 : 1, bubbles: true, cancelable: true }));
    const dist = ts => Math.hypot(ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY);
    const mig = ts => ({ x: (ts[0].clientX + ts[1].clientX) / 2, y: (ts[0].clientY + ts[1].clientY) / 2 });
    sobre.addEventListener('touchstart', ev => {
      ev.preventDefault();
      if (ev.touches.length === 1) {
        const t = ev.touches[0], ara = Date.now();
        ratoli('mousedown', t);
        if (ara - toc < 320) ratoli('dblclick', t);
        toc = ara; dits = null;
      } else if (ev.touches.length === 2) {
        ratoli('mouseup', ev.touches[0], window);
        dits = { d: dist(ev.touches), m: mig(ev.touches), p0: Object.assign({}, S.pan) };
      }
    }, { passive: false });
    sobre.addEventListener('touchmove', ev => {
      ev.preventDefault();
      if (ev.touches.length === 1 && !dits) ratoli('mousemove', ev.touches[0], window);
      else if (ev.touches.length === 2 && dits) {
        const d = dist(ev.touches), m = mig(ev.touches);
        if (Math.abs(d / dits.d - 1) > 0.04) { fesZoom(d / dits.d, m.x, m.y); dits.d = d; }
        S.pan.x += m.x - dits.m.x; S.pan.y += m.y - dits.m.y; dits.m = m;
        posaVista(parseFloat(cv.style.width), parseFloat(cv.style.height)); pintaRegles();
      }
    }, { passive: false });
    sobre.addEventListener('touchend', ev => {
      ev.preventDefault();
      if (!ev.touches.length) { if (!dits) ratoli('mouseup', ev.changedTouches[0], window); dits = null; }
    }, { passive: false });
  })();
  sobre.addEventListener('dblclick', ev => {
    const e = pecaA(punt(ev));
    if (e && e.grp) { S.entra = e.grp; S.sel = new Set([e.id]); props(); pintaSobre(); }
  });

  function rectMarc() {
    const a = arr.p0, b = arr.p1;
    return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) };
  }

  // imant: busca la vora o el centre més proper d'una altra peça o de la pantalla
  function dianes() {
    const v = [0, W() / 2, W(), ...linQuad(W())], h = [0, H() / 2, H(), ...linQuad(H())];
    for (const e of S.D.peces) {
      if (S.sel.has(e.id)) continue;
      const k = caixa(e);
      v.push(k.x, k.x + k.w / 2, k.x + k.w); h.push(k.y, k.y + k.h / 2, k.y + k.h);
    }
    return { v, h };
  }
  function iman(vals, llista) {   // retorna {d, a} el millor desplaçament
    const th = Math.max(2, 6 / S.z);
    let millor = null;
    for (const v of vals) for (const t of llista) {
      const d = t - v;
      if (Math.abs(d) <= th && (!millor || Math.abs(d) < Math.abs(millor.d))) millor = { d, a: t };
    }
    return millor;
  }
  const arrod = (v) => S.graella > 1 ? Math.round(v / S.graella) * S.graella : Math.round(v);

  function mou(dx, dy, lliure) {
    const k = arr.k0;
    let nx = k.x + dx, ny = k.y + dy;
    S.guies = [];
    if (S.imant && !lliure) {
      const t = dianes();
      const mv = iman([nx, nx + k.w / 2, nx + k.w], t.v);
      const mh = iman([ny, ny + k.h / 2, ny + k.h], t.h);
      if (mv) { nx += mv.d; S.guies.push({ v: mv.a }); } else nx = arrod(nx);
      if (mh) { ny += mh.d; S.guies.push({ h: mh.a }); } else ny = arrod(ny);
    } else { nx = Math.round(nx); ny = Math.round(ny); }
    // que no surti de la pantalla
    nx = Math.max(0, Math.min(W() - k.w, nx)); ny = Math.max(0, Math.min(H() - k.h, ny));
    const ddx = Math.round(nx - k.x), ddy = Math.round(ny - k.y);
    aplicaDesp(ddx, ddy);
  }
  function restaura() {   // torna les peces arrossegades al lloc exacte d'abans
    for (const o of arr.ini) { const e = S.D.peces.find(x => x.id === o.id); if (e) { e.x = o.x; e.y = o.y; if (e.t === 'L') { e.x2 = o.x2; e.y2 = o.y2; } } }
  }
  function aplicaDesp(ddx, ddy) {
    for (const o of arr.ini) {
      const e = S.D.peces.find(x => x.id === o.id); if (!e) continue;
      e.x = un(px(o.x, W()) + ddx, W()); e.y = un(px(o.y, H()) + ddy, H());
      if (e.t === 'L') { e.x2 = un(px(o.x2, W()) + ddx, W()); e.y2 = un(px(o.y2, H()) + ddy, H()); }
    }
  }

  function redimensiona(p, prop, lliure) {
    const k = arr.k0, n = arr.n;
    let x0 = k.x, y0 = k.y, x1 = k.x + k.w, y1 = k.y + k.h;
    S.guies = [];
    const t = S.imant && !lliure ? dianes() : null;
    const ajusta = (v, eix) => {
      if (t) { const m = iman([v], eix === 'v' ? t.v : t.h); if (m) { S.guies.push(eix === 'v' ? { v: m.a } : { h: m.a }); return m.a; } }
      return lliure ? Math.round(v) : arrod(v);
    };
    if (n.includes('w')) x0 = ajusta(p.x, 'v');
    if (n.includes('e')) x1 = ajusta(p.x, 'v');
    if (n.includes('n')) y0 = ajusta(p.y, 'h');
    if (n.includes('s')) y1 = ajusta(p.y, 'h');
    if (x1 - x0 < 4) { if (n.includes('w')) x0 = x1 - 4; else x1 = x0 + 4; }
    if (y1 - y0 < 4) { if (n.includes('n')) y0 = y1 - 4; else y1 = y0 + 4; }
    let sx = (x1 - x0) / k.w, sy = (y1 - y0) / k.h;
    if (prop && n.length === 2) {
      const s = Math.max(sx, sy); sx = sy = s;
      if (n.includes('w')) x0 = x1 - k.w * s; else x1 = x0 + k.w * s;
      if (n.includes('n')) y0 = y1 - k.h * s; else y1 = y0 + k.h * s;
    }
    for (const o of arr.ini) {
      const e = S.D.peces.find(x => x.id === o.id); if (!e) continue;
      const tx = v => x0 + (v - k.x) * sx, ty = v => y0 + (v - k.y) * sy;
      if (e.t === 'L') {
        e.x = un(Math.round(tx(px(o.x, W()))), W()); e.y = un(Math.round(ty(px(o.y, H()))), H());
        e.x2 = un(Math.round(tx(px(o.x2, W()))), W()); e.y2 = un(Math.round(ty(px(o.y2, H()))), H());
      } else {
        const ox = px(o.x, W()), oy = px(o.y, H()), ow = px(o.w, W()), oh = px(o.h, H());
        const nx = Math.round(tx(ox)), ny = Math.round(ty(oy));
        e.x = un(nx, W()); e.y = un(ny, H());
        e.w = un(Math.max(1, Math.round(tx(ox + ow)) - nx), W()); e.h = un(Math.max(1, Math.round(ty(oy + oh)) - ny), H());
      }
    }
  }

  // vertex del poligon: de 0 a 1000 dins de la seva caixa
  function mouVertex(p) {
    const e = S.D.peces.find(x => x.id === arr.ini[0].id), k = caixa(e), i = +arr.n.slice(1);
    if (!e.pts || k.w < 1 || k.h < 1) return;
    e.pts[i] = Math.max(0, Math.min(1000, Math.round((p.x - k.x) * 1000 / k.w)));
    e.pts[i + 1] = Math.max(0, Math.min(1000, Math.round((p.y - k.y) * 1000 / k.h)));
  }

  function mouPunt(p, lliure) {
    const e = S.D.peces.find(x => x.id === arr.ini[0].id);
    let x = p.x, y = p.y;
    S.guies = [];
    const t = S.imant && !lliure ? dianes() : null;
    const altre = arr.n === 'p1' ? { x: px(e.x2, W()), y: px(e.y2, H()) } : { x: px(e.x, W()), y: px(e.y, H()) };
    if (t) { t.v.push(altre.x); t.h.push(altre.y); }
    const mv = t && iman([x], t.v), mh = t && iman([y], t.h);
    x = mv ? (S.guies.push({ v: mv.a }), mv.a) : (lliure ? Math.round(x) : arrod(x));
    y = mh ? (S.guies.push({ h: mh.a }), mh.a) : (lliure ? Math.round(y) : arrod(y));
    if (arr.n === 'p1') { e.x = un(x, W()); e.y = un(y, H()); } else { e.x2 = un(x, W()); e.y2 = un(y, H()); }
  }

  // ---------------------------------------------------------------- teclat
  window.addEventListener('keydown', ev => {
    const tg = ev.target.tagName;
    if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT') return;
    if (!$('#mEnvia').hidden || !$('#mImporta').hidden || !$('#mOpcions').hidden || !$('#mNom').hidden || !$('#mDesa').hidden || !$('#mObre').hidden) { if (ev.key === 'Escape') tancaModals(); return; }
    const k = ev.key.toLowerCase(), c = ev.ctrlKey || ev.metaKey;
    if (c && k === 'z') { ev.preventDefault(); ev.shiftKey ? refes() : desfes(); return; }
    if (c && k === 'y') { ev.preventDefault(); refes(); return; }
    if (c && k === 'a') { ev.preventDefault(); S.sel = new Set(S.D.peces.map(e => e.id)); props(); pintaSobre(); return; }
    if (c && k === 'd') { ev.preventDefault(); duplica(); return; }
    if (c && k === 'c') { copia(); return; }
    if (c && k === 'v') { enganxa(); return; }
    if (c && k === 'g') { ev.preventDefault(); ev.shiftKey ? desagrupa() : agrupa(); return; }
    if (c && k === 's') { ev.preventDefault(); obreDesa(); return; }
    if (c && k === 'o') { ev.preventDefault(); obreLlista(); return; }
    if (k === 'delete' || k === 'backspace') { ev.preventDefault(); esborra(); return; }
    if (k === 'escape') { S.sel.clear(); S.entra = null; props(); pintaSobre(); return; }
    const fl = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
    if (fl && S.sel.size) {
      ev.preventDefault();
      const n = ev.shiftKey ? 10 : 1;
      if (!ev.repeat || !S._tecla) { canvi(); }
      S._tecla = true;
      arr = { ini: seleccionades().map(x => Object.assign({}, x)) };
      aplicaDesp(fl[0] * n, fl[1] * n);
      arr = null;
      pinta(); propsValors(); desa();
    }
  });
  window.addEventListener('keyup', () => { S._tecla = false; });

  // ---------------------------------------------------------------- accions
  function afegeix(peces, centre, nom) {
    canvi();
    const g = peces.length > 1 ? 'g' + id() : null;
    peces.forEach(e => { e.id = id(); if (g) e.grp = g; });
    S.D.peces.push(...peces);
    S.sel = new Set(peces.map(e => e.id)); S.entra = null;
    if (centre) {
      const k = caixaDe(peces);
      arr = { ini: peces.map(x => Object.assign({}, x)) };
      let dx = Math.round(centre.x - (k.x + k.w / 2)), dy = Math.round(centre.y - (k.y + k.h / 2));
      dx = Math.max(-k.x, Math.min(W() - k.x - k.w, dx)); dy = Math.max(-k.y, Math.min(H() - k.y - k.h, dy));
      aplicaDesp(dx, dy); arr = null;
    }
    tot();
  }
  // passa una peça feta (coordenades de caixa 0-1000) a la pantalla
  function situa(peces, mida) {
    const bw = mida[0], bh = mida[1];
    return peces.map(p => {
      const e = Object.assign({}, p);
      if (e.d === null) delete e.d;
      e.x = Math.round(p.x * bw / 1000); e.y = Math.round(p.y * bh / 1000);
      if (e.t === 'L') { e.x2 = Math.round(p.x2 * bw / 1000); e.y2 = Math.round(p.y2 * bh / 1000); }
      else { e.w = Math.max(4, Math.round(p.w * bw / 1000)); e.h = Math.max(4, Math.round(p.h * bh / 1000)); }
      return e;
    });
  }
  function duplica() {
    const sel = seleccionades(); if (!sel.length) return;
    const mapa = {};
    const cp = sel.map(e => { const c = JSON.parse(JSON.stringify(e)); if (c.grp) c.grp = mapa[c.grp] || (mapa[c.grp] = 'g' + id()); c.id = id(); return c; });
    canvi();
    arr = { ini: cp.map(x => Object.assign({}, x)) };
    S.D.peces.push(...cp); S.sel = new Set(cp.map(e => e.id));
    aplicaDesp(8, 8); arr = null;
    tot();
  }
  let porta = null;
  function copia() { const s = seleccionades(); if (s.length) porta = JSON.stringify(s); }
  function enganxa() {
    if (!porta) return;
    const mapa = {};
    const cp = JSON.parse(porta).map(c => { if (c.grp) c.grp = mapa[c.grp] || (mapa[c.grp] = 'g' + id()); c.id = id(); return c; });
    canvi(); S.D.peces.push(...cp); S.sel = new Set(cp.map(e => e.id));
    arr = { ini: cp.map(x => Object.assign({}, x)) }; aplicaDesp(8, 8); arr = null; tot();
  }
  function esborra() {
    if (!S.sel.size) return;
    canvi(); S.D.peces = S.D.peces.filter(e => !S.sel.has(e.id)); S.sel.clear(); tot();
  }
  function agrupa() {
    const s = seleccionades(); if (s.length < 2) return;
    canvi(); const g = 'g' + id(); s.forEach(e => e.grp = g); S.entra = null; tot();
  }
  function desagrupa() {
    const s = seleccionades(); if (!s.some(e => e.grp)) return;
    canvi(); s.forEach(e => delete e.grp); S.entra = null; tot();
  }
  // fons propi: qualsevol peça pot anar al fons (sota les dades) o tornar-ne
  function alFons() {
    const s = seleccionades(); if (!s.length) return;
    const treu = s.every(e => e.bg);
    canvi();
    const resta = S.D.peces.filter(e => !S.sel.has(e.id)), nb = resta.filter(e => e.bg).length;
    s.forEach(e => { if (treu) delete e.bg; else e.bg = 1; });
    S.D.peces = resta.filter(e => e.bg).concat(s, resta.filter(e => !e.bg));
    if (!treu) S.obreFons = true;
    tot();
  }
  const botoFons = s => boto(L(s.every(e => e.bg) ? 'fm_treu_fons' : 'fm_al_fons'), alFons);
  function ordre(davant) {
    const s = seleccionades(); if (!s.length) return;
    canvi();
    const resta = S.D.peces.filter(e => !S.sel.has(e.id));
    S.D.peces = davant ? resta.concat(s) : s.concat(resta);
    tot();
  }
  function alinea(com) {
    const s = seleccionades(); if (!s.length) return;
    const unic = s.length === 1 || s.every(e => e.grp && e.grp === s[0].grp);
    const k = unic ? { x: 0, y: 0, w: W(), h: H() } : caixaDe(s);
    canvi();
    // si és un grup, es mou sencer
    const blocs = unic ? [s] : agrupaPerGrup(s);
    if (com === 'rh' || com === 'rv') return reparteix(blocs, com === 'rh');
    for (const b of blocs) {
      const kb = caixaDe(b);
      let dx = 0, dy = 0;
      if (com === 'esq') dx = k.x - kb.x;
      if (com === 'cen') dx = Math.round(k.x + k.w / 2 - (kb.x + kb.w / 2));
      if (com === 'dre') dx = k.x + k.w - (kb.x + kb.w);
      if (com === 'dalt') dy = k.y - kb.y;
      if (com === 'mig') dy = Math.round(k.y + k.h / 2 - (kb.y + kb.h / 2));
      if (com === 'baix') dy = k.y + k.h - (kb.y + kb.h);
      arr = { ini: b.map(x => Object.assign({}, x)) }; aplicaDesp(Math.round(dx), Math.round(dy)); arr = null;
    }
    tot();
  }
  function agrupaPerGrup(s) {
    const m = new Map();
    for (const e of s) { const k = e.grp && S.entra !== e.grp ? e.grp : 'u' + e.id; if (!m.has(k)) m.set(k, []); m.get(k).push(e); }
    return [...m.values()];
  }
  function reparteix(blocs, horit) {
    if (blocs.length < 3) { tot(); return; }
    const ks = blocs.map(b => ({ b, k: caixaDe(b) })).sort((a, c) => horit ? a.k.x - c.k.x : a.k.y - c.k.y);
    const prim = ks[0].k, ult = ks[ks.length - 1].k;
    const total = ks.reduce((s, o) => s + (horit ? o.k.w : o.k.h), 0);
    const espai = ((horit ? ult.x + ult.w - prim.x : ult.y + ult.h - prim.y) - total) / (ks.length - 1);
    let pos = horit ? prim.x : prim.y;
    for (const o of ks) {
      const d = Math.round(pos - (horit ? o.k.x : o.k.y));
      arr = { ini: o.b.map(x => Object.assign({}, x)) }; aplicaDesp(horit ? d : 0, horit ? 0 : d); arr = null;
      pos += (horit ? o.k.w : o.k.h) + espai;
    }
    tot();
  }
  // ---- caselles
  function parteix(vertical) {
    const s = seleccionades().filter(e => e.t === 'C'); if (!s.length) return;
    canvi();
    const usades = new Set(S.D.peces.filter(e => e.t === 'C').map(e => e.d));
    const nou = [];
    for (const e of s) {
      const c = JSON.parse(JSON.stringify(e)); c.id = id(); delete c.grp;
      if (vertical) { const h1 = Math.round(e.h / 2); c.y = e.y + h1; c.h = e.h - h1; e.h = h1; }
      else { const w1 = Math.round(e.w / 2); c.x = e.x + w1; c.w = e.w - w1; e.w = w1; }
      const lliure = ORDRE_DADES.find(k => !usades.has(k));
      const d = DADA[lliure != null ? lliure : e.d]; usades.add(d.id);
      Object.assign(c, { d: d.id, dec: d.dec, u: d.u || '', txt: L(d.k) });
      if (c.cf === 'Z' && !d.z) c.cf = 'N';
      if (c.c === 'Z' && !d.z) c.c = 'F';
      S.D.peces.splice(S.D.peces.indexOf(e) + 1, 0, c); nou.push(c.id);
    }
    S.sel = new Set([...s.map(e => e.id), ...nou]);
    tot();
  }
  function uneix() {
    const s = seleccionades().filter(e => e.t === 'C'); if (s.length < 2) return;
    canvi();
    const x0 = Math.min(...s.map(e => e.x)), y0 = Math.min(...s.map(e => e.y));
    const x1 = Math.max(...s.map(e => e.x + e.w)), y1 = Math.max(...s.map(e => e.y + e.h));
    Object.assign(s[0], { x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
    const fora = new Set(s.slice(1).map(e => e.id));
    S.D.peces = S.D.peces.filter(e => !fora.has(e.id));
    S.sel = new Set([s[0].id]); tot();
  }
  function aplicaEstil(i) {
    const est = ESTILS[i]; S.estil = i; ls.set('estil', i);
    canvi();
    S.D.fons = est.fons;
    S.D.peces.forEach(e => {
      if (e.t !== 'C') return;
      const d = DADA[e.d], z = est.zones && d && d.z;
      Object.assign(e, { cf: z ? 'Z' : est.cf, c: z ? 'F' : est.c, ce: est.ce, g: est.g });
      if (est.fm) e.fm = est.fm; else if (e.fm === 3) e.fm = 0;
    });
    tot(); paleta();
  }
  // posa una dada a una casella (quan s'hi deixa anar una dada de la paleta)
  function posaDadaA(e, d) {
    canvi();
    const nomVell = DADA[e.d] ? L(DADA[e.d].k) : '';
    Object.assign(e, { d: d.id, dec: d.dec, u: d.u || '' });
    if (e.d2 === d.id) { delete e.d2; delete e.txt2; delete e.u2; }
    if (!e.txt || e.txt === nomVell) e.txt = L(d.k);
    if (e.cf === 'Z' && !d.z) e.cf = 'N';
    if (e.c === 'Z' && !d.z) e.c = 'F';
    if (ESTILS[S.estil] && ESTILS[S.estil].zones && d.z) { e.cf = 'Z'; e.c = 'F'; }
    S.sel = new Set([e.id]); tot();
  }

  // es demana el nom amb un diàleg propi: prompt() no funciona dins el programa de Windows (Electron)
  let mevaPendent = null;
  function desaMeva() {
    const s = seleccionades(); if (!s.length) return;
    const m = mevaDe(s);
    const amb = s.find(e => e.txt && String(e.txt).trim());
    const n = ls.get('meves', []).length + 1;
    mevaPendent = m;
    const c = miniatura(situaLocal(m.peces), m.mida), mm = $('#miniMeva');
    mm.getContext('2d').drawImage(c, 0, 0, mm.width, mm.height);
    const inp = $('#nomMeva');
    inp.value = s.length === 1 && amb ? String(amb.txt).trim().slice(0, 40) : L('peca_n') + ' ' + n;
    $('#mNom').hidden = false;
    setTimeout(() => { inp.focus(); inp.select(); }, 0);
  }
  function acceptaMeva() {
    const nom = $('#nomMeva').value.trim(); if (!nom || !mevaPendent) return;
    const m = ls.get('meves', []); m.push(Object.assign({ nom }, mevaPendent)); ls.set('meves', m);
    mevaPendent = null; tancaModals();
    S.pestanya = 'meves'; paleta();
  }
  function mevaDe(s) {
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
    for (const e of s) {
      const xs = e.t === 'L' ? [e.x, e.x2] : [e.x, e.x + e.w], ys = e.t === 'L' ? [e.y, e.y2] : [e.y, e.y + e.h];
      a = Math.min(a, ...xs); c = Math.max(c, ...xs); b = Math.min(b, ...ys); d = Math.max(d, ...ys);
    }
    const bw = Math.max(1, c - a), bh = Math.max(1, d - b);
    const peces = s.map(e => {
      const o = JSON.parse(JSON.stringify(e)); delete o.id; delete o.grp;
      o.x = Math.round((e.x - a) * 1000 / bw); o.y = Math.round((e.y - b) * 1000 / bh);
      if (e.t === 'L') { o.x2 = Math.round((e.x2 - a) * 1000 / bw); o.y2 = Math.round((e.y2 - b) * 1000 / bh); }
      else { o.w = Math.round(e.w * 1000 / bw); o.h = Math.round(e.h * 1000 / bh); }
      return o;
    });
    return { mida: [bw, bh], peces };
  }

  // ---------------------------------------------------------------- paleta
  function miniatura(peces, mida, plantilla, cm) {
    const CW = cm ? cm[0] : 200, CH = cm ? cm[1] : 160;
    const c = document.createElement('canvas');
    c.width = CW; c.height = CH;
    const g = c.getContext('2d');
    g.fillStyle = cm ? cT('#31405A') : '#FFFFFF'; g.fillRect(0, 0, CW, CH);
    const bw = plantilla ? (cm ? 240 : W()) : Math.max(8, px(mida[0], W())), bh = plantilla ? (cm ? 200 : (peces.zona ? altZona(peces.zona) : H())) : Math.max(8, px(mida[1] || 40, H()));
    const kk = Math.max(1, 2 * Math.min((CW - 16) / bw, (CH - 16) / bh));
    const off = document.createElement('canvas'); off.width = Math.round(bw * kk); off.height = Math.round(bh * kk);
    const D = plantilla ? peces : { fons: 'A', peces: peces };
    dibuixaDisseny(off.getContext('2d'), D, S.dev, valors(), { W: bw, H: bh, ftp: S.ftp, fcm: S.fcm, mono: false, k: kk, rodo: plantilla && !cm && S.dev.rod });
    const s = Math.min((CW - 16) / bw, (CH - 16) / bh), w = bw * s, h = bh * s;
    g.imageSmoothingQuality = 'high';
    g.drawImage(off, (CW - w) / 2, (CH - h) / 2, w, h);
    if (plantilla && !(S.dev.rod && !cm)) { g.strokeStyle = cT('#41506A'); g.strokeRect((CW - w) / 2 + .5, (CH - h) / 2 + .5, w - 1, h - 1); }
    return c;
  }
  function paleta() {
    document.querySelectorAll('.pestanyes button[data-p]').forEach(b => b.classList.toggle('on', b.dataset.p === S.pestanya));
    const ll = $('#llistaPeces'); ll.innerHTML = '';
    if (S.prev) previsual(null);
    const posa = (nom, canvas, fes, drag, treu, prev) => {
      const d = document.createElement('div'); d.className = 'peca'; d.draggable = !!drag;
      d.appendChild(canvas); d.appendChild(document.createTextNode(nom));
      d.addEventListener('click', ev => { if (ev.target.classList.contains('treu')) return; previsual(null); fes(null); });
      if (prev) { d.addEventListener('mouseenter', () => previsual(typeof prev === 'function' ? prev() : prev)); d.addEventListener('mouseleave', () => previsual(null)); }
      if (drag) d.addEventListener('dragstart', ev => { ev.dataTransfer.setData('text/plain', 'xgv'); ev.dataTransfer.effectAllowed = 'copy'; arrPaleta = fes; });
      if (treu) { const b = document.createElement('button'); b.className = 'treu'; b.textContent = '×'; b.onclick = treu; d.appendChild(b); }
      ll.appendChild(d);
    };
    const peca = p => posa(L(p.k), miniatura(situaLocal(p.fes(S.ftp, S.fcm, L)), p.mida), c => afegeix(situa(p.fes(S.ftp, S.fcm, L), p.mida), c || { x: W() / 2, y: H() / 2 }), true);
    $('#ajudaPaleta').textContent = L(S.pestanya === 'dades' ? 'ajuda_dades' : S.pestanya === 'caselles' ? 'ajuda_caselles' : S.pestanya === 'meves' ? 'ajuda_meves' : S.pestanya === 'fonsp' ? 'ajuda_fonsp' : 'ajuda_paleta');
    if (S.pestanya === 'caselles') {
      ll.appendChild(el('div', { className: 'cap-grup', textContent: L('estil') }));
      const es = el('div', { className: 'estils' });
      ESTILS.forEach((est, i) => {
        const mostra = { fons: est.fons, peces: [celaDe(DADA[0], { x: 0, y: 0, w: 1000, h: 500 }, est, L), celaDe(DADA[8], { x: 0, y: 500, w: 500, h: 500 }, est, L), celaDe(DADA[3], { x: 500, y: 500, w: 500, h: 500 }, est, L)] };
        const c = miniatura(mostra, null, true, [120, 96]);
        const b = el('button', { className: 'estil' + (S.estil === i ? ' on' : ''), title: L(est.k) }, [c, el('span', { textContent: L(est.k) })]);
        b.onclick = () => aplicaEstil(i);
        es.appendChild(b);
      });
      ll.appendChild(es);
      ll.appendChild(el('div', { className: 'cap-grup', textContent: L('distribucio') }));
      CASELLES.forEach(dist => {
        const D = fesCaselles(dist, ESTILS[S.estil] || ESTILS[0], L);
        posa(dist.n + ' · ' + (dist.k ? L(dist.k) : L(dist.n === 1 ? 'cas_1' : 'cas_n')), miniatura(D, null, true), () => {
          if (S.D.peces.length && !confirm(L('pl_avís'))) return;
          canvi(); carregaDisseny(D, true); tot();
        }, false, null, () => Object.assign({}, D, { zona: S.D.zona }));
      });
    }
    if (S.pestanya === 'dades') {
      const vs = valors(); let g0 = null;
      const sense = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const cerca = el('input', { type: 'search', className: 'cerca-dades', placeholder: L('cerca_dades'), value: S.cerca || '' });
      const buit = el('p', { className: 'cerca-buit', textContent: L('cerca_cap') });
      ll.appendChild(cerca);
      // amaga les dades que no hi coincideixen (també busca pel nom del grup) i els grups que queden buits
      const filtraDades = () => {
        const q = sense(cerca.value.trim()); S.cerca = cerca.value; let cap = null, n = 0, vists = 0;
        const tanca = () => { if (cap) cap.style.display = n ? '' : 'none'; };
        [...ll.children].forEach(x => {
          if (x === cerca || x === buit) return;
          if (x.classList.contains('cap-grup')) { tanca(); cap = x; n = 0; return; }
          const ok = !q || sense((cap ? cap.textContent : '') + ' ' + x.textContent).includes(q);
          x.style.display = ok ? '' : 'none'; if (ok) { n++; vists++; }
        });
        tanca(); buit.style.display = vists ? 'none' : '';
      };
      cerca.addEventListener('input', filtraDades);
      cerca.addEventListener('keydown', ev => { if (ev.key === 'Escape') { cerca.value = ''; filtraDades(); } });
      DADES.forEach(d => {
        if (d.g !== g0) { g0 = d.g; ll.appendChild(el('div', { className: 'cap-grup', textContent: L(d.g) })); }
        const etq = (L(d.k) + (d.u ? ' (' + d.u + ')' : '')).slice(0, 40);
        const fes = () => [
          { t: 'V', d: d.id, x: 0, y: 0, w: 1000, h: 720, c: d.z ? 'Z' : 'F', a: 'C', dec: d.dec },
          { t: 'T', x: 0, y: 730, w: 1000, h: 270, c: 'F', a: 'C', txt: etq } ];
        const posaDada = c => {
          const sota = c && pecaA(c);
          if (sota && sota.t === 'C') return posaDadaA(sota, d);
          afegeix([celaDe(d, { x: 0, y: 0, w: 500, h: 200 }, ESTILS[S.estil] || ESTILS[0], L)], c || { x: W() / 2, y: H() / 2 });
        };
        const pot = dadaPot(d, S.dev);
        const it = el('div', { className: 'dada' + (pot ? '' : ' no'), draggable: true, title: pot ? '' : L('no_disp') }, [
          el('span', {}, [L(d.k)]), el('b', {}, [textDada(d.id, vs[d.id], d.dec), d.u ? el('small', { textContent: d.u }) : null]) ]);
        it.addEventListener('click', () => posaDada(null));
        it.addEventListener('dragstart', ev => { ev.dataTransfer.setData('text/plain', 'xgv'); ev.dataTransfer.effectAllowed = 'copy'; arrPaleta = posaDada; });
        ll.appendChild(it);
      });
      ll.appendChild(buit); filtraDades();
    }
    if (S.pestanya === 'fetes') PECES_FETES.forEach(peca);
    if (S.pestanya === 'basiques') BASIQUES.forEach(peca);
    if (S.pestanya === 'plantilles') PLANTILLES.filter(p => S.dev.rod ? p.rod : !p.rod).concat(S.dev.rod ? PLANTILLES.filter(p => !p.rod) : []).forEach(p => {
      const D = dePlantilla(p), gran = noHiCap(D);
      posa(L(p.k), miniatura(D, null, true), () => {
        if (gran && !confirm(L('pl_no_cap'))) return;
        if (S.D.peces.length && !confirm(L('pl_avís'))) return;
        canvi(); carregaDisseny(dePlantilla(p), true); tot(); paleta();
      }, false, null, D);
      if (gran) { ll.lastChild.classList.add('no'); ll.lastChild.title = L('pl_no_cap'); }
    });
    if (S.pestanya === 'fonsp') FONS_TAB({ ll, el, L, S, ls, posa, miniatura, paleta, previsual, asp: () => W() / H(),
      aplica: f => {
        canvi();
        const nou = f.peces.map(e => Object.assign({ bg: 1 }, JSON.parse(JSON.stringify(e)), { id: id() }));
        S.D.peces = nou.concat(S.D.peces.filter(e => !e.bg));
        if (f.fons) S.D.fons = f.fons;
        S.sel.clear(); tot(); paleta();
      },
      afegeix: ps => {
        canvi();
        const nous = ps.map(e => Object.assign({}, e, { bg: 1, id: id() }));
        S.D.peces = S.D.peces.filter(e => e.bg).concat(nous, S.D.peces.filter(e => !e.bg));
        S.sel = new Set(nous.map(e => e.id)); S.entra = null; S.obreFons = true; tot(); paleta();
      } });
    if (S.pestanya === 'meves') {
      // primer les pantalles senceres desades amb «Desa», després les peces
      const nota = t => { const p = document.createElement('p'); p.className = 'nota'; p.textContent = t; p.style.gridColumn = 'span 2'; p.style.margin = '4px 2px'; ll.appendChild(p); };
      const pt = pantalles();
      ll.appendChild(el('div', { className: 'cap-grup', textContent: L('ob_titol') }));
      if (!pt.length) nota(L('ob_cap'));
      pt.forEach(p => {
        const im = el('img', { src: p.img || '', alt: '' });
        posa(p.nom, im, () => obrePantalla(p), false, () => esborraPantalla(p));
        ll.lastChild.classList.add('pant'); if (p.nom === S.nom) ll.lastChild.classList.add('actual');
      });
      ll.appendChild(el('div', { className: 'cap-grup', textContent: L('peces_meves') }));
      const m = ls.get('meves', []);
      if (!m.length) nota(L('cap_meva'));
      m.forEach((p, i) => posa(p.nom, miniatura(situaLocal(p.peces), p.mida), c => afegeix(situa(JSON.parse(JSON.stringify(p.peces)), p.mida), c || { x: W() / 2, y: H() / 2 }), true,
        () => { const mm = ls.get('meves', []); mm.splice(i, 1); ls.set('meves', mm); paleta(); }));
    }
  }
  const situaLocal = peces => peces.map(p => Object.assign({}, p, p.d === null ? { d: undefined } : {}));
  let arrPaleta = null;
  sobre.addEventListener('dragover', ev => { if (arrPaleta) { ev.preventDefault(); ev.dataTransfer.dropEffect = 'copy'; } });
  sobre.addEventListener('drop', ev => { ev.preventDefault(); if (arrPaleta) { arrPaleta(punt(ev)); arrPaleta = null; } });
  document.addEventListener('dragend', () => { arrPaleta = null; });

  // ---------------------------------------------------------------- propietats
  const P = $('#props');
  function el(tag, at, fills) {
    const e = document.createElement(tag);
    for (const k in at || {}) { if (k === 'on') for (const ev in at.on) e.addEventListener(ev, at.on[ev]); else if (k in e && k !== 'list') e[k] = at[k]; else e.setAttribute(k, at[k]); }
    (fills || []).forEach(f => f != null && e.appendChild(typeof f === 'string' ? document.createTextNode(f) : f));
    return e;
  }
  const grup = (titol, fills) => el('div', { className: 'grup' }, [titol ? el('label', { textContent: titol, style: 'margin-top:0;color:#F6EFE2;font-weight:600' }) : null, ...fills]);
  // seccions plegables de les propietats (es recorda quines s'han plegat)
  const plegats = ls.get('plegats', { pos: 1, alt: 1, et: 1 });
  const TIT_P = { pos: 'sec_pos', alt: 'sec_alt', et: 'et_titol', asp: 'sec_asp', nit: 'nit_titol', ali: 'alinea_sel' };
  const grupP = (k, fills) => {
    const g = el('div', { className: 'grup plegable' + (plegats[k] ? ' plegat' : '') });
    const cap = el('button', { className: 'cap-plega', textContent: L(TIT_P[k]) });
    cap.onclick = () => { plegats[k] = g.classList.toggle('plegat') ? 1 : 0; ls.set('plegats', plegats); };
    g.appendChild(cap); g.appendChild(el('div', { className: 'cos-plega' }, fills));
    return g;
  };
  const camp = (txt, input) => el('div', {}, [el('label', { textContent: txt }), input]);

  // canvia una propietat de la selecció
  let darrerCanvi = 0;
  function posa(k, v, totes) {
    const ara = Date.now();
    if (ara - darrerCanvi > 700) canvi();
    darrerCanvi = ara;
    (totes ? seleccionades() : seleccionades().slice(0, 1)).forEach(e => e[k] = v);
    pinta(); desa(); comptadors();
  }

  function num(e, k, eix, txt) {
    const M = eix === 'v' ? W : H;
    const i = el('input', { type: 'number', step: 1, value: px(e[k], M()) });
    i.dataset.k = k; i.dataset.eix = eix;
    i.addEventListener('input', () => { const v = parseInt(i.value, 10); if (!isNaN(v)) posa(k, k === 'w' || k === 'h' ? un(Math.max(1, v), M()) : un(v, M())); pintaSobre(); });
    return camp(txt, i);
  }
  function numSimple(e, k, txt, mn, mx, step) {
    const i = el('input', { type: 'number', value: e[k] ?? 0, step: step || 1 });
    if (mn != null) i.min = mn; if (mx != null) i.max = mx;
    i.addEventListener('input', () => { const v = parseFloat(i.value); if (!isNaN(v)) posa(k, Math.round(v)); });
    return camp(txt, i);
  }
  // caselles que tenen la vora esquerra o de dalt sobre la vora dreta o de sota d'aquesta (les línies d'entre totes dues)
  function veinesDe(e) {
    const t = (a, b) => Math.abs(a - b) <= 2, sol = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0) > 2;
    return S.D.peces.filter(x => x !== e && x.t === 'C' && !x.fm && (
      (t(x.x, e.x + e.w) && sol(x.y, x.y + x.h, e.y, e.y + e.h)) || (t(x.y, e.y + e.h) && sol(x.x, x.x + x.w, e.x, e.x + e.w))));
  }
  function lliscador(e, k, txt, mn, mx) {
    const out = el('span', { textContent: ' ' + (e[k] || 0) });
    const i = el('input', { type: 'range', min: mn, max: mx, value: e[k] || 0 });
    i.addEventListener('input', () => {
      out.textContent = ' ' + i.value; const v = parseInt(i.value, 10);
      posa(k, v);
      // casella: la línia de la dreta i la de sota les dibuixa la del costat; es canvien juntes perquè «0» les tregui totes
      if (k === 'g' && e.t === 'C' && !e.fm) { veinesDe(e).forEach(x => x.g = v); pinta(); desa(); }
    });
    return el('div', {}, [el('label', {}, [txt, out]), i]);
  }
  function segment(e, k, ops) {
    const d = el('div', { className: 'segment' });
    ops.forEach(([v, t]) => {
      const b = el('button', { textContent: t, className: (e[k] === undefined ? 0 : e[k]) === v ? 'on' : '' });
      b.onclick = () => { posa(k, v); d.querySelectorAll('button').forEach(x => x.classList.remove('on')); b.classList.add('on'); };
      d.appendChild(b);
    });
    return d;
  }
  function triaDada(e, nomes) {
    const s = el('select');
    const grups = {};
    DADES.filter(d => !nomes || nomes(d)).forEach(d => {
      if (!grups[d.g]) { grups[d.g] = el('optgroup', { label: L(d.g) }); s.appendChild(grups[d.g]); }
      grups[d.g].appendChild(el('option', { value: d.id, textContent: L(d.k) + (dadaPot(d, S.dev) ? '' : '  ·  ' + L('no_disp')) }));
    });
    s.value = e.d;
    s.addEventListener('change', () => {
      const d = DADA[+s.value];
      canvi(); darrerCanvi = Date.now();
      const sel = seleccionades()[0];
      sel.d = d.id;
      if (sel.t === 'C') { posaDadaA(sel, d); return; }
      if (sel.t === 'V') sel.dec = d.dec;
      if (sel.t === 'A' || sel.t === 'B') {
        sel.mn = d.mn; sel.mx = d.z === 'p' && d.id !== 24 && d.id !== 26 ? Math.round(S.ftp * 1.6 / 10) * 10 : d.z === 'f' && d.id !== 25 && d.id !== 27 ? S.fcm : d.mx;
      }
      if (sel.c === 'Z' && !d.z) sel.c = 'F';
      tot();
    });
    return camp(L('dada'), s);
  }
  const COLORS = ['FFFFFF', '000000', 'F6EFE2', 'FFA82E', 'F2650F', 'F0281E', 'FFD200', '22B14C', '2E8BFF', 'B040FF', '9AA3AE', '27354A'];
  function triaColor(e, k, ambZones, ambCap) {
    const d = el('div', { className: 'mostres' });
    const hx = c => /^[0-9A-F]{6}$/i.test(String(c || ''));
    const enNit = () => S.nit && S.D.nit && hx(e[k]);
    const val = () => enNit() ? (S.D.nit.map[e[k].toUpperCase()] || e[k]) : e[k];
    const posaNit = c => { if (!hx(c)) return false; canvi(); S.D.nit.map[e[k].toUpperCase()] = c.toUpperCase(); pinta(); desa(); return true; };
    // «Cap» (sense fons) a un botó 3D: el botó també es treu (si no, es pintava igual amb un color automàtic)
    const posaColor = c => {
      posa(k, c, true); e[k] = c;
      if (k === 'cf' && c === 'N' && seleccionades().some(x => x.fm === 3)) { seleccionades().forEach(x => { if (x.fm === 3) x.fm = 0; }); if (e.fm === 3) e.fm = 0; props(); pinta(); desa(); return; }
      marca();
    };
    const marca = () => d.querySelectorAll('.mostra').forEach(b => b.classList.toggle('on', b.dataset.c === val() || (b.dataset.c === '*' && val() && !COLORS.includes(val()) && !'FBZN'.includes(val()))));
    const boto = (c, estil, txt, tt) => {
      const b = el('button', { className: 'mostra' + (txt ? ' esp' : ''), title: tt || ('#' + c), textContent: txt || '' });
      b.dataset.c = c; if (estil) b.style.cssText = estil;
      b.onclick = () => { if (enNit() && posaNit(c)) { marca(); return; } posaColor(c); };
      d.appendChild(b);
    };
    if (ambCap) boto('N', '', L('cap'), L('cap'));
    else boto('F', '', 'Aa', L('c_text'));
    boto('B', '', '▢', L('c_fons'));
    if (ambZones) boto('Z', 'background:linear-gradient(90deg,#2E8BFF,#22B14C,#FFD200,#FF8A00,#F0281E);color:#1E2A3B', 'Z', L('c_zones'));
    COLORS.forEach(c => boto(c, 'background:#' + c));
    const ci = el('input', { type: 'color', value: /^[0-9A-F]{6}$/i.test(e[k]) ? '#' + e[k] : '#FFA82E' });
    const lb = el('label', { className: 'mostra esp', title: L('c_altre'), textContent: '…', style: 'display:flex;align-items:center;justify-content:center;margin:0;color:#F6EFE2' }, [ci]);
    lb.dataset.c = '*';
    ci.addEventListener('input', () => { const c = ci.value.slice(1).toUpperCase(); if (enNit() && posaNit(c)) { marca(); return; } posaColor(c); });
    d.appendChild(lb);
    marca();
    // de nit, un color canvia totes les peces que de dia en tenen el mateix: es diu quantes
    let w = d;
    if (enNit()) {
      const dia = e[k].toUpperCase(); let n = 0;
      S.D.peces.forEach(x => (CAMPS_COLOR_ED[x.t] || []).forEach(kk => { if (String(x[kk] || '').toUpperCase() === dia) n++; }));
      if (n > 1) w = el('div', {}, [d, el('p', { className: 'nota-nit', textContent: L('nit_avis').replace('%n', n) })]);
    }
    return ambCap !== undefined ? w : camp(L('color'), w);
  }
  function check(e, bit, txt) {
    const i = el('input', { type: 'checkbox', checked: !!(e.op & bit) });
    i.addEventListener('change', () => posa('op', i.checked ? (e.op | bit) : (e.op & ~bit)));
    return el('label', { className: 'check' }, [i, txt]);
  }
  const boto = (txt, f, cls) => el('button', { className: 'bot sec ' + (cls || ''), textContent: txt, onclick: f });

  // dada alternativa: es mostra quan la principal no te valor
  function triaAlt(e) {
    const s = el('select');
    s.appendChild(el('option', { value: '', textContent: L('cap') }));
    const grups = {};
    DADES.filter(d => d.id !== e.d && dadaPot(d, S.dev)).forEach(d => {
      if (!grups[d.g]) { grups[d.g] = el('optgroup', { label: L(d.g) }); s.appendChild(grups[d.g]); }
      grups[d.g].appendChild(el('option', { value: d.id, textContent: L(d.k) }));
    });
    s.value = e.d2 != null ? String(e.d2) : '';
    s.addEventListener('change', () => {
      canvi(); darrerCanvi = Date.now();
      const sel = seleccionades()[0];
      if (s.value === '') { delete sel.d2; delete sel.txt2; delete sel.u2; }
      else { const d = DADA[+s.value]; sel.d2 = d.id; if (sel.t === 'C') { sel.txt2 = sel.txt ? L(d.k).slice(0, 30) : ''; sel.u2 = sel.u ? (d.u || '').slice(0, 8) : ''; } }
      tot();
    });
    const f = [camp(L('alt_dada'), s)];
    if (e.t === 'C' && e.d2 != null) {
      const i = el('input', { type: 'text', value: e.txt2 != null ? e.txt2 : '', maxLength: 30 });
      i.addEventListener('input', () => posa('txt2', i.value.replace(/[|,~]/g, ' ')));
      const u = el('input', { type: 'text', value: e.u2 != null ? e.u2 : '', maxLength: 8 });
      u.addEventListener('input', () => posa('u2', u.value.replace(/[|,~]/g, ' ')));
      f.push(el('div', { className: 'dos' }, [camp(L('alt_nom'), i), camp(L('unitat'), u)]));
    }
    f.push(el('p', { className: 'nota', textContent: L('alt_nota') }));
    return el('div', {}, f);
  }
  // formes fetes del poligon (vertexs de 0 a 1000 dins de la caixa)
  const FORMES_G = [
    ['g_diag_e', [0, 0, 1000, 0, 600, 1000, 0, 1000]], ['g_diag_d', [400, 0, 1000, 0, 1000, 1000, 0, 1000]],
    ['g_tri', [500, 0, 1000, 1000, 0, 1000]], ['g_tri_r', [0, 0, 1000, 1000, 0, 1000]], ['g_paral', [250, 0, 1000, 0, 750, 1000, 0, 1000]],
    ['g_rombe', [500, 0, 1000, 500, 500, 1000, 0, 500]], ['g_fletxa', [0, 300, 600, 300, 600, 0, 1000, 500, 600, 1000, 600, 700, 0, 700]],
    ['g_xebro', [0, 0, 600, 0, 1000, 500, 600, 1000, 0, 1000, 400, 500]], ['g_hex', [250, 0, 750, 0, 1000, 500, 750, 1000, 250, 1000, 0, 500]],
  ];
  function formesG(e) {
    const d = el('div', { style: 'display:flex;flex-wrap:wrap;gap:4px' });
    FORMES_G.concat(window.FORMES_G_MES || []).forEach(([k, q]) => {
      const c = el('canvas', { width: 30, height: 22 }), x = c.getContext('2d');
      x.fillStyle = '#FFA82E'; x.beginPath(); for (let i = 0; i < q.length; i += 2) x.lineTo(1 + q[i] * 28 / 1000, 1 + q[i + 1] * 20 / 1000); x.closePath(); x.fill();
      const b = el('button', { className: 'mostra esp', title: L(k), style: 'width:38px;height:30px;padding:0;display:flex;align-items:center;justify-content:center' }, [c]);
      b.onclick = () => { canvi(); seleccionades()[0].pts = q.slice(); tot(); };
      d.appendChild(b);
    });
    return d;
  }
  // mes o menys vertexs (el Garmin en dibuixa fins a 64)
  function vertexs(e, mes) {
    canvi();
    const q = e.pts = (e.pts || []).slice();
    if (mes) { if (q.length < 64) { const n = q.length; q.push(Math.round((q[n - 2] + q[0]) / 2), Math.round((q[n - 1] + q[1]) / 2)); } }
    else if (q.length > 6) q.splice(-2, 2);
    tot();
  }
  const PE = () => [[0, '⬆ ' + L('pe_0')], [1, '⬇ ' + L('pe_1')], [2, '⬅ ' + L('pe_2')], [3, '➡ ' + L('pe_3')], [4, L('cap')]];

  function props() {
    capes();
    P.innerHTML = '';
    const sel = seleccionades();
    if (!sel.length) return propsPantalla();
    const multi = sel.length > 1 && !(sel.every(e => e.grp && e.grp === sel[0].grp) && false);
    if (multi) {
      const esGrup = sel.every(e => e.grp && e.grp === sel[0].grp);
      P.appendChild(el('h3', {}, [esGrup ? L('grup') + ' · ' + sel.length + ' ' + L('peces_n') : sel.length + ' ' + L('n_sel')]));
      if (esGrup) P.appendChild(el('p', { className: 'nota', textContent: L('grup_nota') }));
      P.appendChild(grupP('ali', [el('div', { className: 'botons' }, [
        boto('⇤ ' + L('a_esq'), () => alinea('esq')), boto('⇥ ' + L('a_dre'), () => alinea('dre')),
        boto('↔ ' + L('a_cen'), () => alinea('cen')), boto('↕ ' + L('a_mig'), () => alinea('mig')),
        boto('⤒ ' + L('a_dalt'), () => alinea('dalt')), boto('⤓ ' + L('a_baix'), () => alinea('baix')),
        boto('⋯ ' + L('reparteix'), () => alinea('rh')), boto('⋮ ' + L('reparteix'), () => alinea('rv')),
      ])]));
      // color per a tot
      const cels = sel.filter(e => e.t === 'C');
      if (cels.length >= 2) P.appendChild(grup(L('t_C'), [el('div', { className: 'botons' }, [boto('⬚ ' + L('uneix'), uneix), boto('⬌ ' + L('parteix_h'), () => parteix(false)), boto('⬍ ' + L('parteix_v'), () => parteix(true))]),
        el('label', { textContent: L('forma') }), el('div', { className: 'segment' }, [[0, '▭'], [1, '◯'], [2, '▢'], [3, '▣']].map(([v, t]) => el('button', { textContent: t, title: L('fm_' + v), onclick: () => { canvi(); cels.forEach(c => c.fm = v); tot(); } }))),
        el('label', { textContent: L('mida_num') }), el('div', { className: 'segment' }, [[0, L('mida_auto')], [3, 'S'], [5, 'M'], [7, 'L'], [9, 'XL']].map(([v, t]) => el('button', { textContent: t, onclick: () => { canvi(); cels.forEach(c => c.mv = v); tot(); } }))),
        el('label', { textContent: L('mida_nom') }), el('div', { className: 'segment' }, [[0, L('mida_auto')], [1, 'XS'], [3, 'S'], [5, 'M'], [7, 'L'], [9, 'XL']].map(([v, t]) => el('button', { textContent: t, onclick: () => { canvi(); cels.forEach(c => c.ml = v); tot(); } }))),
        el('label', { textContent: L('pe_titol') }), el('div', { className: 'segment' }, PE().map(([v, t]) => el('button', { textContent: t, onclick: () => { canvi(); cels.forEach(c => c.pe = v); tot(); } })))]));
      const colorables = sel.filter(e => e.c !== undefined);
      if (colorables.length) P.appendChild(grup(null, [triaColor(colorables[0], 'c', sel.every(e => e.d != null && DADA[e.d] && DADA[e.d].z))]));
      P.appendChild(grup(null, [el('div', { className: 'botons' }, [
        esGrup ? boto(L('desagrupa'), desagrupa) : boto(L('agrupa'), agrupa),
        boto(L('duplica'), duplica), boto(L('endavant'), () => ordre(true)), boto(L('enrere'), () => ordre(false)),
        botoFons(sel), boto(L('desa_meva'), desaMeva), boto(L('esborra'), esborra, 'perill'),
      ])]));
      if (sel.some(e => e.bg)) P.appendChild(el('p', { className: 'nota', textContent: L('fm_es_fons') }));
      return;
    }
    const e = sel[0];
    const dd = e.d != null ? DADA[e.d] : null;
    P.appendChild(el('h3', {}, [L('t_' + e.t), e.grp ? el('span', { className: 'etq', textContent: L('agrupa') }) : null]));
    if (e.t === 'L') {
      // gira la linia: la deixa horitzontal o vertical, amb el mateix centre i la mateixa llargada
      const gira = v => {
        canvi();
        const mx = (px(e.x, W()) + px(e.x2, W())) / 2, my = (px(e.y, H()) + px(e.y2, H())) / 2;
        const l = Math.max(10, Math.round(Math.hypot(px(e.x2, W()) - px(e.x, W()), px(e.y2, H()) - px(e.y, H()))));
        if (v) { e.x = e.x2 = un(mx, W()); e.y = un(my - l / 2, H()); e.y2 = un(my + l / 2, H()); }
        else { e.y = e.y2 = un(my, H()); e.x = un(mx - l / 2, W()); e.x2 = un(mx + l / 2, W()); }
        tot();
      };
      P.appendChild(grupP('pos', [el('div', { className: 'quatre' }, [num(e, 'x', 'v', 'X1'), num(e, 'y', 'h', 'Y1'), num(e, 'x2', 'v', 'X2'), num(e, 'y2', 'h', 'Y2')]),
        el('div', { className: 'botons' }, [boto('— ' + L('l_horitzontal'), () => gira(false)), boto('| ' + L('l_vertical'), () => gira(true))])]));
    }
    else P.appendChild(grupP('pos', [el('div', { className: 'quatre' }, [num(e, 'x', 'v', L('x')), num(e, 'y', 'h', L('y')), num(e, 'w', 'v', L('w')), num(e, 'h', 'h', L('h'))])]));

    const f = [];
    if (e.d != null && e.t !== 'Z') f.push(triaDada(e));
    if (e.t === 'Z') f.push(triaDada(e, d => !!d.z));
    if (e.t === 'G') {
      f.push(camp(L('forma'), formesG(e)));
      f.push(el('div', { className: 'botons' }, [boto('+ ' + L('g_mes'), () => vertexs(e, true)), boto('− ' + L('g_menys'), () => vertexs(e, false))]));
      f.push(el('p', { className: 'nota', textContent: L('g_nota') }));
    }
    if (e.t === 'T') {
      const i = el('input', { type: 'text', value: e.txt || '', maxLength: 40 });
      i.addEventListener('input', () => posa('txt', i.value.replace(/[|,]/g, ' ')));
      f.push(camp(L('text'), i));
    }
    if (e.t === 'C') {
      const i = el('input', { type: 'text', value: e.txt || '', maxLength: 30 });
      i.addEventListener('input', () => posa('txt', i.value.replace(/[|,]/g, ' ')));
      const u = el('input', { type: 'text', value: e.u || '', maxLength: 8 });
      u.addEventListener('input', () => posa('u', u.value.replace(/[|,]/g, ' ')));
      f.push(el('div', { className: 'dos' }, [camp(L('nom_dada'), i), camp(L('unitat'), u)]));
      if (dd && !dd.temps && !dd.txt) f.push(camp(L('dec'), segment(e, 'dec', [[0, '0'], [1, '0,0'], [2, '0,00']])));
      f.push(camp(L('c_cela'), triaColor(e, 'cf', !!(dd && dd.z), true)));
      f.push(camp(L('c_valor'), triaColor(e, 'c', !!(dd && dd.z), false)));
      f.push(...reglesColor(e, dd));
      f.push(camp(L('c_nom'), triaColor(e, 'ce', false, false)));
      // 1.29.0: color propi de les línies (sense triar, el mateix que el nom)
      f.push(camp(L('c_linies'), el('div', {}, [triaColor(e, 'cl', false, false),
        e.cl ? el('button', { className: 'xip', textContent: L('cl_com_nom'), on: { click: () => { canvi(); seleccionades().forEach(x => delete x.cl); delete e.cl; props(); tot(); } } }) : el('p', { className: 'nota', textContent: L('cl_nota') })])));
      f.push(...notaCt(e));
      f.push(camp(L('forma'), segment(e, 'fm', [[0, '▭ ' + L('fm_0')], [1, '◯ ' + L('fm_1')], [2, '▢ ' + L('fm_2')], [3, '▣ ' + L('fm_3')]])));
      f.push(el('div', { className: 'dos' }, [camp(L('mida_num'), segment(e, 'mv', [[0, L('mida_auto')], [3, 'S'], [5, 'M'], [7, 'L'], [9, 'XL']])), camp(L('mida_nom'), segment(e, 'ml', [[0, L('mida_auto')], [1, 'XS'], [3, 'S'], [5, 'M'], [7, 'L'], [9, 'XL']]))]));
      f.push(lliscador(e, 'g', L('linies') + ' (0 = ' + L('cap') + ')', 0, 20));
      if (!e.fm) f.push(el('p', { className: 'nota', textContent: L('linies_nota') }));
      P.appendChild(grupP('asp', f));
      P.appendChild(grupP('et', [camp(L('pe_titol'), segment(e, 'pe', PE()))]));
      P.appendChild(grupP('alt', [triaAlt(e)]));
      P.appendChild(grup(L('t_C'), [el('div', { className: 'botons' }, [boto('⬌ ' + L('parteix_h'), () => parteix(false)), boto('⬍ ' + L('parteix_v'), () => parteix(true))]),
        el('p', { className: 'nota', textContent: L('cas_nota') })]));
      P.appendChild(grup(null, [el('div', { className: 'botons' }, [boto(L('duplica'), duplica), boto(L('endavant'), () => ordre(true)), boto(L('esborra'), esborra, 'perill')])]));
      return;
    }
    if (e.c !== undefined) f.push(triaColor(e, 'c', !!(dd && dd.z)));
    if (e.t === 'V' || e.t === 'T') f.push(camp(L('alinea'), segment(e, 'a', [['L', '⇤'], ['C', '↔'], ['R', '⇥']])));
    if (e.t === 'V') f.push(camp(L('mida_lletra'), segment(e, 'mv', [[0, L('mida_auto')], [3, 'S'], [5, 'M'], [7, 'L'], [9, 'XL']])));
    if (e.t === 'T') f.push(camp(L('mida_lletra'), segment(e, 'mv', [[0, L('mida_auto')], [1, 'XS'], [3, 'S'], [5, 'M'], [7, 'L'], [9, 'XL']])));
    if (e.t === 'V' && dd && !dd.temps && !dd.txt) f.push(camp(L('dec'), segment(e, 'dec', [[0, '0'], [1, '0,0'], [2, '0,00']])));
    if (e.t === 'V') f.push(...reglesColor(e, dd));
    if (e.t === 'V' || e.t === 'T') f.push(...notaCt(e));
    if (e.t === 'R') { f.push(lliscador(e, 'g', L('gruix') + ' (0 = ' + L('ple') + ')', 0, 60)); f.push(lliscador(e, 'r', L('arrodonit'), 0, 150)); }
    if (e.t === 'O') f.push(camp(L('forma'), segment(e, 'm', [[0, '◯'], [1, '◠'], [2, '◡'], [3, '('], [4, ')']])));
    if (e.t === 'O' || e.t === 'L') f.push(lliscador(e, 'g', L('gruix') + (e.t === 'O' ? ' (0 = ' + L('ple') + ')' : ''), e.t === 'L' ? 1 : 0, 80));
    if (e.t === 'A' || e.t === 'B') f.push(el('div', { className: 'dos' }, [numSimple(e, 'mn', L('minim')), numSimple(e, 'mx', L('maxim'))]));
    if (e.t === 'A') {
      f.push(lliscador(e, 'g', L('gruix'), 4, 200));
      f.push(lliscador(e, 'a0', L('inici') + ' °', -180, 180));
      f.push(lliscador(e, 'sw', L('obertura') + ' °', 30, 360));
      f.push(check(e, 1, L('op_pista')), check(e, 2, L('op_agulla')), check(e, 4, L('op_marques')), check(e, 128, L('op_num')));
      f.push(check(e, 16, L('op_segs')), check(e, 32, L('op_rod')), check(e, 64, L('op_sem')), check(e, 512, L('op_iris')));
      if ([0, 3, 4, 5, 8, 11].includes(e.d)) f.push(check(e, 256, L('op_mit')));
      if (dd && dd.z) f.push(check(e, 8, L('op_zones')));
    }
    if (e.t === 'B') { f.push(camp(L('direccio'), segment(e, 'dir', [[0, L('horitz')], [1, L('vert')]]))); f.push(check(e, 1, L('op_pista'))); }
    P.appendChild(grupP('asp', f));
    if (e.t === 'V' || e.t === 'A' || e.t === 'B') P.appendChild(grupP('alt', [triaAlt(e)]));
    P.appendChild(grup(null, [el('div', { className: 'botons' }, [
      boto(L('duplica'), duplica), boto(L('desa_meva'), desaMeva),
      boto(L('endavant'), () => ordre(true)), boto(L('enrere'), () => ordre(false)), botoFons([e]),
      e.grp ? boto(L('desagrupa'), desagrupa) : null, boto(L('esborra'), esborra, 'perill'),
    ])]));
    if (e.bg) P.appendChild(el('p', { className: 'nota', textContent: L('fm_es_fons') }));
  }
  // actualitza X/Y/W/H mentre s'arrossega sense refer el panell
  function propsValors() {
    P.querySelectorAll('input[data-k]').forEach(i => {
      const e = seleccionades()[0]; if (!e || document.activeElement === i) return;
      i.value = px(e[i.dataset.k], i.dataset.eix === 'v' ? W() : H());
    });
  }


  // ---- colors de nit: 3 propostes a partir dels colors de dia; despres es retoquen amb els colors de cada peca
  function grupNit() {
    const g = [el('p', { className: 'nota', textContent: S.D.nit ? L('nit_nota') : L('nit_tria') })];
    const noms = { fosc: L('nit_fosc'), vermell: L('nit_vermell'), contrast: L('nit_contrast') };
    const fila = el('div', { className: 'nit-prop' });
    propostesNit(S.D).forEach(([k, n]) => {
      const c = el('canvas'); c.width = S.dev.w; c.height = S.dev.h;
      try { dibuixaDisseny(c.getContext('2d'), Object.assign({}, S.D, { nit: n }), S.dev, valors(), { nit: true, ftp: S.ftp, fcm: S.fcm, k: S.k, rodo: S.dev.rod }); } catch (err) { }
      const igual = S.D.nit && JSON.stringify(S.D.nit) === JSON.stringify(n);
      const b = el('button', { className: 'nit-op' + (igual ? ' on' : ''), title: noms[k] }, [c, el('span', { textContent: noms[k] })]);
      b.onclick = () => { canvi(); S.D.nit = JSON.parse(JSON.stringify(n)); tot(); pinta(); };
      fila.appendChild(b);
    });
    g.push(fila);
    if (S.D.nit) g.push(el('div', { className: 'botons' }, [boto(L('nit_treu'), () => { canvi(); delete S.D.nit; tot(); pinta(); })]));
    P.appendChild(grupP('nit', g));
  }

  function propsPantalla() {
    P.appendChild(el('h3', { textContent: L('pantalla') + ' · ' + S.dev.nom }));
    if (S.nit) grupNit();
    // en mode Nit (amb colors de nit), el fons que es tria es el de nit
    const ocN = S.nit && S.D.nit;
    const fv = () => ocN ? (S.D.nit.fons || 'A') : S.D.fons;
    const fs = c => { if (ocN) S.D.nit.fons = c; else S.D.fons = c; };
    const fons = el('div', { className: 'segment' });
    const fa = el('button', { textContent: L('fons_auto'), className: fv() === 'A' ? 'on' : '' });
    const fc = el('button', { textContent: L('fons_color'), className: fv() !== 'A' ? 'on' : '' });
    fa.onclick = () => { canvi(); fs('A'); tot(); pinta(); };
    fc.onclick = () => { canvi(); fs(fv() === 'A' ? '1E2A3B' : fv()); tot(); pinta(); };
    fons.append(fa, fc);
    const g = [camp(L('fons') + (ocN ? ' (' + L('nit_titol').toLowerCase() + ')' : ''), fons)];
    if (fv() !== 'A') {
      const d = el('div', { className: 'mostres' });
      ['FFFFFF', '000000', '1E2A3B', '27354A', 'F6EFE2', '0B3D2E', '3B1E1E'].forEach(c => {
        const b = el('button', { className: 'mostra' + (fv() === c ? ' on' : ''), style: 'background:#' + c, title: '#' + c });
        b.onclick = () => { canvi(); fs(c); tot(); pinta(); };
        d.appendChild(b);
      });
      const ci = el('input', { type: 'color', value: '#' + fv(), style: 'width:40px;height:28px;border:0;background:none' });
      ci.addEventListener('change', () => { canvi(); fs(ci.value.slice(1).toUpperCase()); tot(); pinta(); });
      d.appendChild(ci);
      g.push(d);
    }
    P.appendChild(grup(null, g));
    const ftp = el('input', { type: 'number', value: S.ftp, min: 50, max: 700 });
    ftp.addEventListener('input', () => { const v = +ftp.value; if (v >= 50) { S.ftp = v; ls.set('ftp', v); pinta(); } });
    const fcm = el('input', { type: 'number', value: S.fcm, min: 80, max: 230 });
    fcm.addEventListener('input', () => { const v = +fcm.value; if (v >= 80) { S.fcm = v; ls.set('fcm', v); pinta(); } });
    P.appendChild(grup(null, [el('div', { className: 'dos' }, [camp('FTP', ftp), camp(L('fcmax').split(' (')[0], fcm)]), el('p', { className: 'nota', textContent: L('zones_nota') })]));
    const gr = el('select');
    [[1, '1 px'], [2, '2 px'], [5, '5 px'], [10, '10 px']].forEach(([v, t]) => gr.appendChild(el('option', { value: v, textContent: t })));
    gr.value = S.graella;
    gr.addEventListener('change', () => { S.graella = +gr.value; ls.set('graella', S.graella); });
    const im = el('input', { type: 'checkbox', checked: S.imant });
    im.addEventListener('change', () => { S.imant = im.checked; ls.set('imant', S.imant); });
    P.appendChild(grup(null, [el('div', { className: 'dos' }, [camp(L('graella'), gr), el('div', {}, [el('label', { innerHTML: '&nbsp;' }), el('label', { className: 'check' }, [im, L('imant')])])])]));
    const cp = el('div', { id: 'comptadors' });
    P.appendChild(grup(null, [cp]));
    comptadors();
  }
  // plantilles noves: disseny en objecte amb els noms traduïts; les velles, en codi
  const dePlantilla = p => p.D ? traduixPlantilla(p.D, S.lang) : llegeixCodi(p.codi);
  // als Edge de 32 KB (520, 130, 130 Plus) el camp es queda sense memòria amb pantalles llargues
  // (provat al simulador: 363 caràcters hi caben, 575 no)
  function noHiCap(D) {
    if (S.dev.mem > 32768) return false;
    return codiDe(D).length > 450 || D.peces.reduce((n, e) => n + (e.t === 'C' ? 2 : 1), 0) > 25;
  }
  // el camp reduït dels Edge de 32 KB (camp/monkey.jungle, :petit) no dibuixa aquestes peces o opcions
  function noHiSon(D) {
    if (S.dev.mem > 32768) return [];
    const r = new Set();
    if (D.nit) r.add('nit');
    for (const e of D.peces) {
      if (e.t === 'G') r.add('pol');
      if (e.t === 'C' && e.fm === 3) r.add('b3d');
      if (e.t === 'C' && (e.pe === 2 || e.pe === 3)) r.add('costat');
      if (e.d2 != null && 'VABC'.includes(e.t)) r.add('alt');
      if (e.t === 'A' && (e.op & (16 | 32 | 64 | 128 | 256 | 512))) r.add('arc');
      if (e.t === 'O' && e.m >= 1 && e.m <= 4) r.add('mitja');
      if ('VABCZ'.includes(e.t) && (e.d >= 36 || (e.d2 != null && e.d2 >= 36))) r.add('dades');
    }
    return [...r];
  }
  const nomCt = e => e.t === 'T' ? '«' + (e.txt || '') + '»' : (e.t === 'C' && e.txt) || (DADA[e.d] ? L(DADA[e.d].k) : L('t_' + e.t));
  function notaCt(e) {
    const x = window.XG_CONTRAST ? XG_CONTRAST(S.D, S.nit).find(q => q.e.id === e.id) : null;
    return x ? [el('p', { className: 'avis', textContent: L('ct_peca').replace('%r', x.r.toFixed(1) + ':1') })] : [];
  }
  // colors segons el valor (07/12/2026): regles a e.cc, només per a dades amb números.
  // 1.31.0: cada regla és un tram «de X a Y» («=2~15:22B14C»); amb un sol extrem queda «>X» o «<Y» (com abans)
  function reglesColor(e, dd) {
    if (!dd || dd.temps || dd.txt) return [];
    const rs = [], re = /(?:([<>])(-?[0-9.]+)|=(-?[0-9.]*)~(-?[0-9.]*)):([0-9A-Fa-f]{6})/g; let r;
    while ((r = re.exec(e.cc || ''))) rs.push(r[1] === '>' ? [r[2], '', r[5].toUpperCase()] : r[1] === '<' ? ['', r[2], r[5].toUpperCase()] : [r[3], r[4], r[5].toUpperCase()]);
    const desaR = () => posa('cc', rs.filter(x => x[0] !== '' || x[1] !== '').map(x => (x[0] !== '' && x[1] !== '' ? '=' + x[0] + '~' + x[1] : x[0] !== '' ? '>' + x[0] : '<' + x[1]) + ':' + x[2]).join(''));
    const caixa = el('div', { className: 'regles-color' });
    const nombre = (x, k) => { const n = el('input', { type: 'number', value: x[k], step: 'any', placeholder: k ? '∞' : '−∞', on: { input: () => { if (n.value === '' || isFinite(+n.value)) { x[k] = n.value === '' ? '' : String(+n.value); desaR(); } } } }); return n; };
    const fes = () => {
      caixa.innerHTML = '';
      rs.forEach((x, i) => {
        const c = el('input', { type: 'color', value: '#' + x[2], on: { input: () => { x[2] = c.value.slice(1).toUpperCase(); desaR(); } } });
        caixa.appendChild(el('div', { className: 'regla-c' }, [el('span', { textContent: L('cc_de') }), nombre(x, 0), el('span', { textContent: L('cc_a') }), nombre(x, 1), c,
          el('button', { className: 'xip', textContent: '✕', title: L('cc_treu'), on: { click: () => { rs.splice(i, 1); desaR(); fes(); } } })]));
      });
      if (rs.length < 5) caixa.appendChild(el('button', { className: 'xip', textContent: L('cc_afegeix'), on: { click: () => {
        const mn = dd.mn || 0, mx = dd.mx || 100, p = v => String(Math.round(mn + (mx - mn) * v));
        const nous = [[p(0.7), String(mx), 'F0281E'], [p(0.4), p(0.7), 'FF8A00'], [String(mn), p(0.4), '2E8BFF'], ['', String(mn), '9AA3AE'], [String(mx), '', 'B040FF']];
        rs.push(nous[rs.length] || nous[0]); desaR(); fes(); } } }));
    };
    fes();
    // 1.30.0: a les caselles es pot triar què canvia de color, el número o el fons
    const que = e.t === 'C' ? camp(L('cc_que'), segment(e, 'ccf', [[0, L('cc_valor')], [1, L('cc_fons')]])) : null;
    return [el('div', { className: 'camp-cc' }, [el('label', { textContent: L('cc_titol') }), que, caixa, el('p', { className: 'nota', textContent: L('cc_nota') })])];
  }
  function comptadors() {
    const c = codiDe(S.D);
    const txt = S.D.peces.length + ' ' + L('peces_n') + ' · ' + c.length + ' ' + L('codi_n');
    $('#info').textContent = (S.nom ? '«' + S.nom + '» · ' : '') + S.dev.nom + ' · ' + S.dev.w + '×' + S.dev.h + ' px' + (S.D.zona ? ' (' + L('zona_' + S.D.zona) + ')' : '') + ' · ' + txt;
    const cp = $('#comptadors'); if (!cp) return;
    cp.innerHTML = '';
    cp.appendChild(el('div', { className: 'compta' }, [el('span', { textContent: S.D.peces.length + ' ' + L('peces_n') }), el('span', { textContent: c.length + ' ' + L('codi_n') })]));
    if (noHiCap(S.D)) cp.appendChild(el('div', { className: 'avis', textContent: L('mem_no') }));
    else if (S.dev.mem <= 32768) cp.appendChild(el('div', { className: 'nota', textContent: L('mem_avis') }));
    const nh = noHiSon(S.D);
    if (nh.length) cp.appendChild(el('div', { className: 'avis', textContent: L('nh_titol') + ' ' + nh.map(k => L('nh_' + k)).join(', ') + '.' }));
    const ct = window.XG_CONTRAST ? XG_CONTRAST(S.D, S.nit) : [];
    if (ct.length) cp.appendChild(el('div', { className: 'avis contrast' }, [L('ct_titol') + ' ', ...ct.map((x, i) => el('a', { href: '#', textContent: nomCt(x.e) + (i < ct.length - 1 ? ', ' : ''),
      on: { click: ev => { ev.preventDefault(); const e = S.D.peces.find(q => q.id === x.e.id); if (e) { triaCapa(e); pinta(); } } } }))]));
    if (S.dev.mono) cp.appendChild(el('div', { className: 'avis', textContent: L('mono_avis') }));
    if (S.dev.rod) cp.appendChild(el('div', { className: 'nota', textContent: L(S.D.zona ? 'rod_zona' : 'rod_nota') }));
    else if (S.D.zona) cp.appendChild(el('div', { className: 'nota', textContent: L('zona_nota') }));
  }

  // ---------------------------------------------------------------- fitxers i codi
  function desa() {
    ls.set('disseny', S.D);
  }
  // ---- «Les meves pantalles»: les pantalles es desen amb un nom en aquest ordinador
  const ESC_ = window.xgvEscriptori;
  let tempsAvis = 0;
  function avisFet(t) {
    const a = $('#avisFet'); a.textContent = t; a.hidden = false;
    clearTimeout(tempsAvis); tempsAvis = setTimeout(() => { a.hidden = true; }, 2600);
  }
  const ambNom = (k, n) => L(k).replace('%s', n);
  const pantalles = () => ls.get('pantalles', []);
  function nomNou() {
    const ja = new Set(pantalles().map(p => p.nom));
    let i = ja.size + 1; while (ja.has(L('dp_defecte') + ' ' + i)) i++;
    return L('dp_defecte') + ' ' + i;
  }
  function imatgePantalla(CW, CH) {   // miniatura de tota la pantalla amb la forma real de l'Edge
    const c = document.createElement('canvas'); c.width = CW; c.height = CH;
    const g = c.getContext('2d');
    const s = Math.min(CW / W(), CH / H()), kk = Math.max(1, s * 2);
    const off = document.createElement('canvas'); off.width = Math.round(W() * kk); off.height = Math.round(H() * kk);
    dibuixaDisseny(off.getContext('2d'), S.D, S.dev, valors(), { W: W(), H: H(), ftp: S.ftp, fcm: S.fcm, mono: false, k: kk, rodo: S.dev.rod });
    const w = W() * s, h = H() * s;
    g.imageSmoothingQuality = 'high'; g.drawImage(off, (CW - w) / 2, (CH - h) / 2, w, h);
    return c;
  }
  function obreDesa() {
    tancaModals();
    const c = imatgePantalla(200, 300), m = $('#miniDesa');
    const g = m.getContext('2d'); g.clearRect(0, 0, m.width, m.height); g.drawImage(c, 0, 0, m.width, m.height);
    const inp = $('#nomDesa'); inp.value = S.nom || nomNou();
    $('#mDesa').hidden = false;
    setTimeout(() => { inp.focus(); inp.select(); }, 0);
  }
  function desaLlista() {
    const nom = $('#nomDesa').value.trim(); if (!nom) { $('#nomDesa').focus(); return; }
    const ll = pantalles(), i = ll.findIndex(p => p.nom === nom);
    if (i >= 0 && nom !== S.nom && !confirm(ambNom('dp_ja', nom))) return;
    const img = imatgePantalla(120, 180).toDataURL('image/png');
    const p = { nom, dev: S.dev.id, quan: Date.now(), img, disseny: { fons: S.D.fons, peces: S.D.peces.map(e => { const o = Object.assign({}, e); delete o.id; return o; }), nit: S.D.nit, zona: S.D.zona } };
    if (i >= 0) ll.splice(i, 1);
    ll.unshift(p);   // la més nova primer
    ls.set('pantalles', ll);
    S.nom = nom; ls.set('nom', nom);
    tancaModals(); comptadors(); paleta(); avisFet(ambNom('dp_fet', nom));
  }
  function textFitxer() { return JSON.stringify({ app: 'xoriguer-visual', v: 1, nom: S.nom || '', dev: S.dev.id, disseny: { fons: S.D.fons, peces: S.D.peces, nit: S.D.nit, zona: S.D.zona }, codi: codiDe(S.D) }, null, 1); }
  async function desaFitxer() {
    const nom = ($('#nomDesa').value.trim() || S.nom || 'pantalla').replace(/[\\/:*?"<>|]+/g, '_');
    if (ESC_ && ESC_.desaFitxer) {   // programa de Windows: finestra «Desa com a» de Windows
      try { if (await ESC_.desaFitxer(nom + '.xgv', textFitxer())) { tancaModals(); avisFet(L('fitxer_fet')); } } catch (e) { alert(String(e && e.message || e)); }
      return;
    }
    const blob = new Blob([textFitxer()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nom + '.xgv';
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    tancaModals(); avisFet(L('fitxer_fet'));
  }
  function obrePantalla(p) {
    const dv = DISPOSITIUS.find(d => d.id === p.dev);
    canvi();
    if (dv && dv.id !== S.base.id) { posaDev(dv); ls.set('dev', dv.id); $('#dispositiu').value = dv.id; }
    carregaDisseny(p.disseny); S.nom = p.nom; ls.set('nom', p.nom);
    tancaModals(); tot(); paleta(); avisFet(ambNom('ob_obert', p.nom));
  }
  function esborraPantalla(p) {
    if (!confirm(ambNom('ob_esborra', p.nom))) return false;
    ls.set('pantalles', pantalles().filter(x => x.nom !== p.nom));
    if (S.nom === p.nom) { S.nom = ''; ls.set('nom', ''); comptadors(); }
    paleta(); return true;
  }
  function obreLlista() {
    tancaModals();
    const ll = pantalles(), box = $('#llistaPantalles'); box.innerHTML = '';
    $('#obNota').textContent = ll.length ? L('ob_nota') : '';
    if (!ll.length) box.appendChild(el('p', { className: 'nota', textContent: L('ob_cap') }));
    const fmt = t => { try { return new Date(t).toLocaleDateString(S.lang, { day: 'numeric', month: 'short' }) + ' ' + new Date(t).toLocaleTimeString(S.lang, { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
    ll.forEach(p => {
      const dv = DISPOSITIUS.find(d => d.id === p.dev);
      const treu = el('button', { className: 'treu', title: L('esborra'), textContent: '×' });
      const it = el('div', { className: 'pantalla' + (p.nom === S.nom ? ' actual' : '') }, [
        el('img', { src: p.img || '', alt: '' }), el('b', { textContent: p.nom, title: p.nom }),
        el('small', { textContent: (dv ? dv.nom : '') }), el('small', { textContent: fmt(p.quan) }), treu]);
      it.onclick = ev => { if (ev.target !== treu) obrePantalla(p); };
      treu.onclick = () => { if (esborraPantalla(p)) obreLlista(); };
      box.appendChild(it);
    });
    $('#mObre').hidden = false;
  }
  function obreText(t) {
    let D = null, codi = false;
    try { const j = JSON.parse(t); if (j && j.disseny) D = j.disseny; else if (j && j.peces) D = j; } catch (e) { D = llegeixCodi(t); codi = true; }
    if (!D) return false;
    canvi(); carregaDisseny(D, codi); tot(); return true;
  }
  $('#fitxer').addEventListener('change', ev => {
    const f = ev.target.files[0]; if (!f) return;
    f.text().then(t => {
      if (!obreText(t)) { alert(L('codi_dolent')); return; }
      let n = ''; try { n = JSON.parse(t).nom || ''; } catch (e) { }
      S.nom = String(n || f.name.replace(/\.[^.]+$/, '')).slice(0, 50); ls.set('nom', S.nom); comptadors();
    });
    ev.target.value = '';
  });

  function tancaModals() { $('#mEnvia').hidden = true; $('#mImporta').hidden = true; $('#mOpcions').hidden = true; $('#mNom').hidden = true; $('#mDesa').hidden = true; $('#mObre').hidden = true; }
  $('#bAcceptaNom').onclick = acceptaMeva;
  $('#nomMeva').addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); acceptaMeva(); } else if (ev.key === 'Escape') tancaModals(); });
  // barra «vista»: regles, línies del centre i quadrícula
  function vista() {
    $('#vRegles').classList.toggle('on', S.regles); $('#vCentre').classList.toggle('on', S.centre);
    $('#vQuad').value = String(S.quad); $('#vQuad').parentNode.classList.toggle('on', !!S.quad);
  }
  $('#vRegles').onclick = () => { S.regles = !S.regles; ls.set('regles', S.regles); vista(); mida(); };
  $('#vCentre').onclick = () => { S.centre = !S.centre; ls.set('centre', S.centre); vista(); pintaSobre(); };
  $('#vQuad').addEventListener('change', () => { S.quad = +$('#vQuad').value; ls.set('quad', S.quad); vista(); pintaSobre(); });
  vista();

  // ---------------------------------------------------------------- opcions: quant a, actualitzacions, guia
  const ESC = window.xgvEscriptori || null;   // programa de Windows (preload.js)
  function opPestanya(o) {
    document.querySelectorAll('.op-pest button').forEach(b => b.classList.toggle('on', b.dataset.o === o));
    document.querySelectorAll('.op-sec').forEach(s => s.hidden = s.dataset.o !== o);
  }
  document.querySelectorAll('.op-pest button').forEach(b => b.onclick = () => opPestanya(b.dataset.o));
  $('#bOpcions').onclick = async () => {
    $('#opActRes').textContent = '';
    let v = VERSIO;
    if (ESC) { try { v = await ESC.versio(); } catch (e) { } }
    $('#opVersio').textContent = 'v' + v + (ESC ? ' · Windows' : ' · web');
    opPestanya('quant');
    $('#mOpcions').hidden = false;
  };
  const mesNova = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
  $('#bMiraAct').onclick = async () => {
    const res = $('#opActRes'); res.textContent = L('op_act_mirant');
    try {
      let actual = VERSIO, nova = null;
      if (ESC) { actual = await ESC.versio(); nova = await ESC.mira(); }
      else { const r = await fetch('https://xoriguer.dev/versions/xorigu3r/versio.json?t=' + Date.now(), { cache: 'no-store' }); if (r.ok) nova = await r.json(); }
      if (!nova || !nova.versio) throw new Error('sense dades');
      res.innerHTML = '';
      if (!ESC) {
        res.appendChild(el('span', { textContent: L('op_act_web').replace('%s', nova.versio) + ' ' }));
        res.appendChild(el('a', { href: /^https:\/\//.test(nova.url || '') ? nova.url : 'https://xoriguer.dev/', textContent: L('op_act_baixa'), target: '_blank', rel: 'noopener' }));
      } else if (mesNova(nova.versio, actual)) {
        res.appendChild(el('span', { textContent: L('op_act_nova').replace('%s', nova.versio) + ' ' }));
        res.appendChild(el('button', { className: 'bot pri', textContent: L('op_act_baixa'), onclick: () => ESC.obre(nova.url) }));
      } else res.textContent = L('op_act_ok').replace('%s', actual);
    } catch (e) { res.textContent = L('op_act_err'); }
  };
  document.querySelectorAll('.modal .tanca').forEach(b => b.onclick = tancaModals);
  document.querySelectorAll('.modal').forEach(m => m.addEventListener('mousedown', ev => { if (ev.target === m) tancaModals(); }));
  // ---- Edge connectat per USB (només al programa de Windows)
  const nomPant = n => n > 1 ? 'Xorigu3r ' + n : 'Xorigu3r';
  // el nom el dona l'aparell USB: escapat abans d'anar a l'HTML
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function preparaUsb() {
    const pot = ESC && ESC.buscaEdge;
    $('#bBuscaEdge').hidden = !pot;
    $('#usbNota').innerHTML = pot ? L('usb_nota') + '<br>' + L('usb_varies') : L('usb_web');
    $('#usbRes').textContent = ''; $('#usbLlista').innerHTML = '';
  }
  $('#bBuscaEdge').onclick = async () => {
    const res = $('#usbRes'), ll = $('#usbLlista');
    res.textContent = L('usb_buscant'); ll.innerHTML = '';
    let edges = [];
    try { edges = await ESC.buscaEdge(); } catch (e) { }
    res.textContent = edges.length ? '' : L('usb_cap');
    for (const g of edges) {
      const dev = g.id && DISPOSITIUS.find(d => d.id === g.id);
      const fila = el('div', { className: 'edge' }, [el('span', {}, [el('b', { textContent: g.nom }), ' · ' + g.unitat + (dev ? '' : ' · ' + L('usb_noconec'))])]);
      if (dev) {
        // a quina de les 4 pantalles va (cada una és un camp a part: Xorigu3r, Xorigu3r 2...)
        const posades = g.posades || (g.posat ? [1] : []);
        const tria = el('select', { className: 'tria-pant', title: L('usb_pantalla') });
        for (let n = 1; n <= 4; n++) tria.appendChild(el('option', { value: n, textContent: nomPant(n) + (posades.includes(n) ? ' (' + L('usb_jahies') + ')' : '') }));
        tria.value = String(ls.get('pant', 1));
        tria.onchange = () => ls.set('pant', +tria.value);
        fila.appendChild(el('label', { className: 'suau', textContent: L('usb_pantalla') + ':' }));
        fila.appendChild(tria);
        const b = el('button', { className: 'bot pri', textContent: L('usb_posa') });
        b.onclick = async () => {
          b.disabled = true;
          try {
            const n = +tria.value;
            await ESC.posaEdge(g.unitat, { id: dev.id, n, codi: codiDe(S.D), ftp: S.ftp, fcmax: S.fcm, zonesEdge: 1 });
            fila.after(el('p', { className: 'ok', innerHTML: L('usb_fet').replace('%s', esc(g.nom)).replace('%n', nomPant(n)) }));
            if (!posades.includes(n)) { posades.push(n); tria.options[n - 1].textContent += ' (' + L('usb_jahies') + ')'; }
            b.disabled = false;
            if (S.dev.id !== dev.id) { posaDev(dev); $('#dispositiu').value = dev.id; ls.set('dev', dev.id); tot(); paleta(); }
          } catch (e) { fila.after(el('p', { className: 'err', textContent: L('usb_error') })); b.disabled = false; }
        };
        fila.appendChild(b);
      }
      ll.appendChild(fila);
    }
  };
  $('#bEnvia').onclick = () => {
    preparaUsb();
    const c = codiDe(S.D);
    $('#codiSortida').value = c; $('#codiMida').textContent = c.length + ' ' + L('codi_n') + ' · ' + S.D.peces.length + ' ' + L('peces_n');
    $('#bCopia').textContent = L('copia');
    $('#mEnvia').hidden = false;
  };
  $('#bCopia').onclick = async () => {
    const t = $('#codiSortida');
    try { await navigator.clipboard.writeText(t.value); } catch (e) { t.select(); document.execCommand('copy'); }
    $('#bCopia').textContent = L('copiat');
  };
  $('#bImporta').onclick = () => { $('#codiEntrada').value = ''; $('#errImporta').textContent = ''; $('#mImporta').hidden = false; $('#codiEntrada').focus(); };
  $('#bAcceptaImp').onclick = () => { if (obreText($('#codiEntrada').value)) tancaModals(); else $('#errImporta').textContent = L('codi_dolent'); };

  // ---------------------------------------------------------------- barra
  $('#dispositiu').addEventListener('change', ev => { posaDev(DISPOSITIUS.find(d => d.id === ev.target.value)); ls.set('dev', S.dev.id); tot(); paleta(); });
  $('#zona').addEventListener('change', ev => {
    canvi(); const z = +ev.target.value;
    if (z < 100) S.D.zona = z; else delete S.D.zona;
    posaDev(S.base); tot(); paleta();
  });
  // quan es canvia l'idioma, els noms que s'havien posat sols (dades, MITJANA...) també canvien
  function traduaixNoms(vell, nou) {
    const T0 = TEXTOS[vell] || {}, T1 = TEXTOS[nou] || {};
    const clau = {};
    for (const lg in TEXTOS) for (const k in TEXTOS[lg]) if (/^(d_|e_)/.test(k)) clau[TEXTOS[lg][k]] = k;
    let n = 0;
    const abans = foto();
    for (const e of S.D.peces) {
      if (!e.txt) continue;
      let k = null;
      if (e.t === 'C' && DADA[e.d]) { const dk = DADA[e.d].k; if (Object.keys(TEXTOS).some(lg => TEXTOS[lg][dk] === e.txt)) k = dk; }
      if (!k && clau[e.txt]) k = clau[e.txt];
      if (k && T1[k] && T1[k] !== e.txt) { e.txt = T1[k]; n++; }
      else if (!k && window.traduixEtiqueta) { const t = traduixEtiqueta(e.txt, nou); if (t && t !== e.txt) { e.txt = t; n++; } }
    }
    if (n) { S.hist.push(abans); S.fut = []; }
    return n;
  }
  $('#idioma').addEventListener('change', ev => { traduaixNoms(S.lang, ev.target.value); S.lang = ev.target.value; ls.set('lang', S.lang); triaIdioma(); omplZones(); tot(); paleta(); });
  $('#bDia').onclick = () => { S.nit = false; $('#bDia').classList.add('on'); $('#bNit').classList.remove('on'); tot(); pinta(); };
  $('#bNit').onclick = () => { S.nit = true; $('#bNit').classList.add('on'); $('#bDia').classList.remove('on'); if (!S.D.nit) S.sel.clear(); tot(); pinta(); };
  $('#bSimula').onclick = () => { S.sim = !S.sim; ls.set('sim', S.sim); $('#bSimula').classList.toggle('on', S.sim); if (S.sim) bucle(); };
  $('#bDesfes').onclick = desfes; $('#bRefes').onclick = refes;
  $('#bNou').onclick = () => { if (S.D.peces.length && !confirm(L('nou_avis'))) return; canvi(); carregaDisseny({ fons: 'A', peces: [] }, true); S.nom = ''; ls.set('nom', ''); tot(); };
  $('#bObre').onclick = obreLlista;
  $('#bDesa').onclick = obreDesa;
  $('#bObreFitxer').onclick = () => { tancaModals(); $('#fitxer').click(); };
  $('#bDesaLlista').onclick = desaLlista;
  $('#bDesaFitxer').onclick = desaFitxer;
  $('#nomDesa').addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); desaLlista(); } else if (ev.key === 'Escape') tancaModals(); });
  document.querySelectorAll('.pestanyes button[data-p]').forEach(b => b.onclick = () => { S.pestanya = b.dataset.p; paleta(); });

  // ---------------------------------------------------------------- llista de peces (capes)
  // Una fila per peça, la de més amunt primer. Clic: la tria (fins i tot el fons o una que en té d'altres a sobre);
  // ratolí a sobre: es ressalta a la pantalla; ull: amagada a l'editor; cadenat: no s'agafa en clicar la pantalla;
  // arrossegar: canvia l'ordre (davant / darrere). Els fons de pantalla van plegats a la seva secció.
  const CAMPS_COLOR_ED = { V: ['c'], T: ['c'], R: ['c'], O: ['c'], L: ['c'], A: ['c'], B: ['c'], H: ['c'], P: ['c'], I: ['c'], G: ['c'], C: ['cf', 'c', 'ce', 'cl'] };
  const ICO_CAPA = { V: '123', T: 'T', R: '▭', O: '◯', L: '╱', A: '◠', B: '▬', Z: '▤', C: '▦', H: '📈', P: '⛰', I: '★', G: '⬟', K: '🕐' };
  const capesEl = $('#capes'), cosEl = $('.cos');
  S.capes = ls.get('capes', true); S.obreFons = false;
  function nomPeca(e) {
    const dd = e.d != null && DADA[e.d] ? L(DADA[e.d].k) : '';
    const tipus = L('t_' + e.t);
    const det = e.t === 'T' ? (e.txt || '') : e.t === 'C' ? (e.txt || dd) : dd;
    return { nom: det || tipus, tipus: det ? tipus : '' };
  }
  function filaCapa(e, ambDrag) {
    const n = nomPeca(e);
    const f = el('div', { className: 'fila-capa' + (S.sel.has(e.id) ? ' on' : '') + (e.amaga ? ' amagada' : ''), draggable: !!ambDrag, title: n.nom + (n.tipus ? ' · ' + n.tipus : '') }, [
      el('span', { className: 'ico-capa', textContent: ICO_CAPA[e.t] || '•' }),
      el('span', { className: 'nom-capa' }, [n.nom + (e.grp ? ' ⛓' : ''), n.tipus ? el('small', { textContent: n.tipus }) : null]),
    ]);
    const bt = (txt, k, tt) => {
      const b = el('button', { className: 'bt-capa' + (e[k] ? ' actiu' : ''), textContent: txt, title: L(tt) });
      b.onclick = ev => { ev.stopPropagation(); const x = S.D.peces.find(q => q.id === e.id); if (!x) return; if (x[k]) delete x[k]; else x[k] = 1; if (k === 'amaga' && x.amaga) S.sel.delete(x.id); desa(); props(); pinta(); };
      return b;
    };
    f.appendChild(bt(e.amaga ? '◌' : '👁', 'amaga', 'capes_amaga'));
    f.appendChild(bt(e.bloc ? '🔒' : '🔓', 'bloc', 'capes_bloca'));
    f.addEventListener('mouseenter', () => { S.hover = e.id; pintaSobre(); });
    f.addEventListener('mouseleave', () => { if (S.hover === e.id) { S.hover = null; pintaSobre(); } });
    f.addEventListener('click', ev => triaCapa(e, ev.shiftKey || ev.ctrlKey));
    if (ambDrag) {
      f.addEventListener('dragstart', ev => { S.arrCapa = e.id; ev.dataTransfer.effectAllowed = 'move'; try { ev.dataTransfer.setData('text/plain', 'capa'); } catch (er) { } });
      f.addEventListener('dragend', () => { S.arrCapa = null; capesEl.querySelectorAll('.sobre,.sota').forEach(x => x.classList.remove('sobre', 'sota')); });
      f.addEventListener('dragover', ev => {
        const a = S.D.peces.find(q => q.id === S.arrCapa); if (!a || a === e) return;
        ev.preventDefault(); const r = f.getBoundingClientRect(), dalt = ev.clientY < r.top + r.height / 2;
        f.classList.toggle('sobre', dalt); f.classList.toggle('sota', !dalt);
      });
      f.addEventListener('dragleave', () => f.classList.remove('sobre', 'sota'));
      f.addEventListener('drop', ev => {
        ev.preventDefault();
        const a = S.D.peces.find(q => q.id === S.arrCapa); if (!a || a === e) return;
        const r = f.getBoundingClientRect(), dalt = ev.clientY < r.top + r.height / 2;
        canvi();
        const llista = S.D.peces.filter(q => q !== a), i = llista.indexOf(e);
        // la llista va de dalt (davant) a baix (darrere): «a sobre» de la fila vol dir més endavant a l'ordre de dibuix
        llista.splice(dalt ? i + 1 : i, 0, a);
        if (e.bg) a.bg = 1; else delete a.bg;
        S.D.peces = llista.filter(q => q.bg).concat(llista.filter(q => !q.bg)); S.arrCapa = null; tot();
      });
    }
    return f;
  }
  function triaCapa(e, afegeix) {
    if (e.amaga) { delete e.amaga; desa(); pinta(); }
    if (afegeix) { if (S.sel.has(e.id)) S.sel.delete(e.id); else S.sel.add(e.id); }
    else S.sel = new Set([e.id]);
    // una peça d'un grup es tria sola (com amb el doble clic)
    S.entra = e.grp && !afegeix ? e.grp : null;
    props(); pintaSobre();
  }
  function capes() {
    if (!capesEl) return;
    cosEl.classList.toggle('sense-capes', !S.capes);
    capesEl.innerHTML = '';
    const plega = el('button', { className: 'plega', textContent: S.capes ? '«' : '»', title: L(S.capes ? 'capes_plega' : 'capes_obre') });
    plega.onclick = () => { S.capes = !S.capes; ls.set('capes', S.capes); capes(); mida(); };
    capesEl.appendChild(el('div', { className: 'cap-capes' }, [el('b', { textContent: L('capes_titol') }), plega]));
    if (!S.capes) return;
    const davant = S.D.peces.filter(e => !e.bg).reverse(), fons = S.D.peces.filter(e => e.bg).reverse();
    if (!S.D.peces.length) capesEl.appendChild(el('p', { className: 'nota', textContent: L('capes_cap') }));
    davant.forEach(e => capesEl.appendChild(filaCapa(e, true)));
    if (S.D.peces.length) {
      const obre = S.obreFons || fons.some(e => S.sel.has(e.id));
      const s = el('div', { className: 'seccio-capa', textContent: (obre ? '▾ ' : '▸ ') + L('capes_fons') + ' · ' + fons.length });
      s.onclick = () => { S.obreFons = !obre; capes(); };
      // deixar-hi anar una peça l'envia al fons (a dalt de tot del fons)
      s.addEventListener('dragover', ev => { const a = S.D.peces.find(q => q.id === S.arrCapa); if (a && !a.bg) { ev.preventDefault(); s.classList.add('rep'); } });
      s.addEventListener('dragleave', () => s.classList.remove('rep'));
      s.addEventListener('drop', ev => {
        ev.preventDefault(); s.classList.remove('rep');
        const a = S.D.peces.find(q => q.id === S.arrCapa); if (!a || a.bg) return;
        canvi(); a.bg = 1; S.obreFons = true;
        const r = S.D.peces.filter(q => q !== a);
        S.D.peces = r.filter(q => q.bg).concat([a], r.filter(q => !q.bg)); S.arrCapa = null; tot();
      });
      capesEl.appendChild(s);
      if (obre) fons.forEach(e => capesEl.appendChild(filaCapa(e, true)));
    }
    if (S.D.peces.length) capesEl.appendChild(el('p', { className: 'nota', textContent: L('capes_nota') }));
  }
  // botó dret a la pantalla: totes les peces que hi ha sota el ratolí, fins i tot el fons
  let menuCapes = null;
  function tancaMenuCapes() { if (menuCapes) { menuCapes.remove(); menuCapes = null; S.hover = null; pintaSobre(); } }
  sobre.addEventListener('contextmenu', ev => {
    ev.preventDefault(); tancaMenuCapes();
    const ps = pecesA(punt(ev), true); if (!ps.length) return;
    menuCapes = el('div', { className: 'menu-capes' }, [el('b', { textContent: L('capes_aqui') })]);
    ps.forEach(e => { const f = filaCapa(e, false); f.querySelectorAll('.bt-capa').forEach(b => b.remove()); f.addEventListener('click', () => tancaMenuCapes()); menuCapes.appendChild(f); });
    document.body.appendChild(menuCapes);
    const r = menuCapes.getBoundingClientRect();
    menuCapes.style.left = Math.min(ev.clientX, window.innerWidth - r.width - 8) + 'px';
    menuCapes.style.top = Math.min(ev.clientY, window.innerHeight - r.height - 8) + 'px';
  });
  window.addEventListener('mousedown', ev => { if (menuCapes && !menuCapes.contains(ev.target)) tancaMenuCapes(); }, true);
  window.addEventListener('keydown', ev => { if (ev.key === 'Escape') tancaMenuCapes(); });

  function tot() {
    netejaSel(); mida(); props(); desa(); comptadors();
    $('#bDesfes').disabled = !S.hist.length; $('#bRefes').disabled = !S.fut.length;
  }
  const _canvi = canvi;
  let darrer = 0;
  function bucle(ts) {
    if (!S.sim) return;
    if (ts) { if (darrer) S.t += Math.min(0.1, (ts - darrer) / 1000); darrer = ts; }
    if (!arr) { dibuixaDisseny(ctx, visibles(), S.dev, valors(), { nit: S.nit, ftp: S.ftp, fcm: S.fcm, k: S.k }); }
    setTimeout(() => requestAnimationFrame(bucle), 120);
  }

  // ---------------------------------------------------------------- inici
  window.addEventListener('resize', mida);
  triaIdioma();
  omplDispositius();
  const guardat = ls.get('disseny', null);
  carregaDisseny(guardat && guardat.peces ? guardat : dePlantilla(PLANTILLES[0]));   // la 1a pot ser d'extres.js (sense codi)
  $('#bSimula').classList.toggle('on', S.sim);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { oblidaFonts(); tot(); paleta(); });
  tot(); paleta(); bucle();
  window.XGV = S;
})();
