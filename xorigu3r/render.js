// Dibuixa un disseny exactament com ho fa el camp de dades (XGView.mc).
// Les posicions van de 0 a 1000; es passen a píxels amb divisió entera, com al Garmin.
(function () {
  const TXT_REF = 'Temps km/h', NUM_REF = '0123456789';
  const FAM_T = '"Roboto Condensed", "Arial Narrow", sans-serif';
  const FAM_N = '"Roboto Condensed", "Arial Narrow", sans-serif';
  const mctx = document.createElement('canvas').getContext('2d');
  const calib = {};

  // Fonts del dispositiu: alçada real i mida CSS que dona la mateixa amplada
  function fontsDe(dev) {
    if (calib[dev.id]) return calib[dev.id];
    const r = [];
    for (let i = 0; i < 9; i++) {
      const m = dev.fm ? dev.fm[i] : null;
      const num = i >= 5;
      const h = m ? m.h : Math.round(dev.fonts[i] * (num ? 1.6 : 1.25));
      const pes = num ? '700 ' : '400 ';
      const fam = num ? FAM_N : FAM_T;
      let css = h * (num ? 0.85 : 0.78);
      const obj = m ? (num ? m.wd : m.wt) : 0;
      if (obj > 0) {
        mctx.font = pes + '100px ' + fam;
        const w100 = mctx.measureText(num ? NUM_REF : TXT_REF).width;
        if (w100 > 0) css = 100 * obj / w100;
      }
      r.push({ h, css: pes + css.toFixed(2) + 'px ' + fam });
    }
    calib[dev.id] = r;
    return r;
  }
  window.oblidaFonts = () => { for (const k in calib) delete calib[k]; };

  const T = (a, b) => Math.trunc(a * b / 1000);
  const ALF = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
  window.ALF_IMATGE = ALF;
  const gruix = (t, W) => Math.max(1, Math.trunc(t * W / 1000));
  const hex = c => '#' + c;
  const SEM = ['#22B14C', '#FFD200', '#FF8A00', '#F0281E'];
  const SEMF = p => SEM[Math.max(0, Math.min(3, Math.trunc(p * 4)))];
  // arc de Sant Martí (opció 512 dels arcs amb segments)
  const IRIS = ['#2E8BFF', '#00C8FF', '#00D69A', '#22B14C', '#B5E61D', '#FFD200', '#FF8A00', '#F0281E'];
  const IRISF = p => IRIS[Math.max(0, Math.min(7, Math.trunc(p * 8)))];

  function limits(d, ftp, fcm) {
    const dd = DADA[d]; if (!dd || !dd.z) return null;
    const z = ZONES[dd.z], ref = dd.z === 'p' ? ftp : fcm;
    if (z.fix) return z.pct;
    return z.pct.map((p, i) => (d === 24 || d === 25) ? i + 1.5 : (d === 26 || d === 27) ? p : p * ref / 100);
  }
  function colsZona(d) { const dd = DADA[d]; return dd && dd.z ? ZONES[dd.z].col : null; }

  function txt(d, v, dec) {
    if (d === 16) { const n = new Date(); return n.getHours() + ':' + String(n.getMinutes()).padStart(2, '0'); }
    if (v == null) return '--';
    if (typeof v === 'string') return v;
    if (DADA[d] && DADA[d].temps) {
      let s = Math.trunc(v); const sg = s < 0 ? '-' : (d === 128 ? '+' : ''); s = Math.abs(s);
      const h = Math.trunc(s / 3600), m = Math.trunc(s / 60) % 60, ss = s % 60;
      return sg + (h > 0 ? h + ':' + String(m).padStart(2, '0') + ':' + String(ss).padStart(2, '0') : m + ':' + String(ss).padStart(2, '0'));
    }
    if (dec <= 0) return String(Math.round(v));
    return v.toFixed(dec);
  }
  window.textDada = txt;

  function frac(v, mn, mx) {
    if (v == null || typeof v === 'string' || mx === mn) return 0;
    return Math.min(1, Math.max(0, (v - mn) / (mx - mn)));
  }
  // sense valor: es mostra la dada alternativa (e.d2)
  const buit = v => v == null || (typeof v === 'number' && isNaN(v));


  // ---------------------------------------------------------------- colors de nit
  // D.nit = { fons: 'RRGGBB', map: { colorDeDia: colorDeNit } }. L'Edge el fa servir sol quan es posa en mode nit.
  const esHex = c => /^[0-9A-F]{6}$/i.test(String(c || ''));
  // color segons el valor: «base>40:F0281E<10:2E8BFF» (la primera regla que es compleix; si no, el de base)
  const triaC = window.triaC = (c, v) => {
    // 1.31.0: també trams «=2~15:22B14C» (de 2 a 15, els dos inclosos; un extrem buit = sense límit)
    const m = /^([^<>=]*)((?:(?:[<>]-?[0-9.]+|=-?[0-9.]*~-?[0-9.]*):[0-9A-Fa-f]{6})+)$/.exec(c || ''); if (!m) return c;
    if (typeof v === 'number' && isFinite(v)) { const re = /(?:([<>])(-?[0-9.]+)|=(-?[0-9.]*)~(-?[0-9.]*)):([0-9A-Fa-f]{6})/g; let r; while ((r = re.exec(m[2]))) if (r[1] === '>' ? v > +r[2] : r[1] === '<' ? v < +r[2] : (r[3] === '' || v >= +r[3]) && (r[4] === '' || v <= +r[4])) return r[5]; }
    return m[1] || 'F';
  };
  const CAMPS_COLOR = { V: ['c'], T: ['c'], R: ['c'], O: ['c'], L: ['c'], A: ['c'], B: ['c'], G: ['c'], C: ['cf', 'c', 'ce', 'cl'] };
  window.colorsDe = D => {
    const s = new Set();
    for (const e of D.peces) for (const k of CAMPS_COLOR[e.t] || []) if (esHex(e[k])) s.add(e[k].toUpperCase());
    return [...s];
  };
  window.nitDe = D => {
    if (!D.nit) return D;
    const m = D.nit.map || {};
    const tr = c => esHex(c) && m[c.toUpperCase()] ? m[c.toUpperCase()] : c;
    // colors segons el valor («>40:F0281E»): també es passen a nit
    const trC = s => String(s).replace(/:([0-9A-Fa-f]{6})/g, (q, h) => ':' + (m[h.toUpperCase()] || h));
    return { fons: D.nit.fons || D.fons, peces: D.peces.map(e => {
      const o = Object.assign({}, e);
      for (const k of CAMPS_COLOR[e.t] || []) o[k] = tr(e[k]);
      if (e.cc) o.cc = trC(e.cc);
      return o;
    }) };
  };
  // 3 propostes fetes a partir dels colors de dia
  window.propostesNit = D => {
    const rgb = c => [0, 2, 4].map(i => parseInt(c.substr(i, 2), 16));
    const lum = c => { const [r, g, b] = rgb(c); return 0.299 * r + 0.587 * g + 0.114 * b; };
    const sat = c => { const v = rgb(c); return Math.max(...v) - Math.min(...v); };
    const hue = c => { const [r, g, b] = rgb(c).map(x => x / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
      if (!d) return 0; let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; };
    const clar = (c, k) => rgb(c).map(x => Math.round(x + (255 - x) * k).toString(16).padStart(2, '0')).join('').toUpperCase();
    const PI = '1E2A3B';
    const fonsDia = esHex(D.fons) ? D.fons.toUpperCase() : null;
    const cols = colorsDe(D); if (fonsDia && !cols.includes(fonsDia)) cols.push(fonsDia);
    const fa = (fn, fonsN) => {
      const map = {};
      for (const c of cols) { const n = c === fonsDia ? fonsN : fn(c); if (n !== c) map[c] = n; }
      return { fons: fonsN, map };
    };
    const fosc = c => {
      const L = lum(c);
      if (sat(c) < 60) return L > 200 ? '27354A' : L > 150 ? '41506A' : L > 90 ? '9AA3AE' : L > 40 ? 'D8D2C6' : 'F6EFE2';
      return L < 70 ? clar(c, 0.45) : c;
    };
    const vermell = c => {
      const L = lum(c);
      if (sat(c) < 60) return L > 200 ? '2A2433' : L > 150 ? '4A2A2A' : L > 90 ? '8A3A30' : L > 40 ? 'C8463A' : 'FF5A44';
      return L < 120 ? 'C8463A' : 'FF7A3A';
    };
    const contrast = c => {
      const L = lum(c);
      if (sat(c) < 60) return L > 200 ? '31405A' : L > 150 ? '55667F' : L > 40 ? 'FFFF00' : 'FFFFFF';
      const h = hue(c);
      return h < 20 || h >= 330 ? 'FF0000' : h < 45 ? 'FF8800' : h < 70 ? 'FFFF00' : h < 160 ? '00FF00' : h < 200 ? '00FFFF' : h < 260 ? '00AAFF' : 'FF00FF';
    };
    return [['fosc', fa(fosc, fonsDia && lum(fonsDia) < 90 ? fonsDia : PI)], ['vermell', fa(vermell, PI)], ['contrast', fa(contrast, PI)]];
  };

  window.dibuixaDisseny = function (ctx, D, dev, vals, op) {
    if (op.nit && D.nit) D = nitDe(D);
    if (D.peces.some(e => e.bg)) D = Object.assign({}, D, { peces: D.peces.filter(e => e.bg).concat(D.peces.filter(e => !e.bg)) });
    const W = op.W || dev.w, H = op.H || dev.h;
    const ftp = op.ftp || 250, fcm = op.fcm || 185;
    const fons = D.fons === 'A' || !D.fons ? (op.nit ? '#000000' : '#FFFFFF') : hex(D.fons);
    const rr = parseInt(fons.substr(1, 2), 16), gg = parseInt(fons.substr(3, 2), 16), bb = parseInt(fons.substr(5, 2), 16);
    const fosc = rr * 3 + gg * 6 + bb < 1100;
    const fg = fosc ? '#FFFFFF' : '#000000';
    const pista = fosc ? '#4A5566' : '#C8CCD2';
    const fonts = fontsDe(dev);
    const k = op.k || 1;
    ctx.save();
    ctx.setTransform(k, 0, 0, k, 0, 0);
    // rellotge rodó: només es veu el cercle (a mitja pantalla o un terç, la part de dalt del cercle)
    if (op.rodo) { ctx.clearRect(0, 0, W, H); ctx.beginPath(); ctx.arc(W / 2, W / 2, W / 2, 0, 2 * Math.PI); ctx.clip(); }
    ctx.fillStyle = fons; ctx.fillRect(0, 0, W, H);
    ctx.lineCap = 'butt';

    const colZ = (d, v) => {
      const l = limits(d, ftp, fcm); if (!l || v == null || typeof v === 'string') return fg;
      let i = 0; while (i < l.length && v >= l[i]) i++; return colsZona(d)[i];
    };
    // barreja un color '#RRGGBB' amb blanc (a = 255) o negre (a = 0): t de 0 a 100
    const mescla = (c, a, t) => '#' + [1, 3, 5].map(i => { const k = parseInt(c.substr(i, 2), 16); return Math.round(k + (a - k) * t / 100).toString(16).padStart(2, '0'); }).join('').toUpperCase();
    const clarDe = c => { const r = parseInt(c.substr(1, 2), 16), g = parseInt(c.substr(3, 2), 16), b = parseInt(c.substr(5, 2), 16); return r * 3 + g * 6 + b < 1100 ? mescla(c, 255, 22) : mescla(c, 0, 12); };
    const col = (c, d, v) => (c = triaC(c, v)) === 'F' ? fg : c === 'B' ? fons : c === 'Z' ? colZ(d, v) : hex(c);

    // les fonts de numeros del Garmin no tenen lletres: les marxes («50x17») van amb la x en una font de text mes petita
    const xifres = s => /^[0-9.:\-x]*$/.test(s);
    const amp1 = (s, f) => { ctx.font = fonts[f].css; return Math.round(ctx.measureText(s).width); };
    const amp = (s, f) => {
      if (f < 5 || !s.includes('x')) return amp1(s, f);
      const p = s.split('x'); return p.reduce((t, q) => t + amp1(q, f), 0) + (p.length - 1) * amp1('x', f - 4);
    };
    // dibuixa alineat a l'esquerra a (x, y), amb la x de les marxes en una font de text
    function pinta(s, x, y, f) {
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      if (f < 5 || !s.includes('x')) { ctx.font = fonts[f].css; ctx.fillText(s, x, y); return; }
      s.split('x').forEach((q, i) => {
        if (i) { ctx.font = fonts[f - 4].css; ctx.fillText('x', x, y); x += amp1('x', f - 4); }
        ctx.font = fonts[f].css; ctx.fillText(q, x, y); x += amp1(q, f);
      });
    }
    // la font mes gran que hi cap (-1 si no n'hi cap cap); els numeros, primer amb les fonts de numeros (gruixudes)
    function triaDe(s, w, h, de, fins) {
      let f = -1, millor = 0;
      for (let i = de; i < fins; i++) {
        let fh = fonts[i].h; if (i >= 5) fh = Math.trunc(fh * 80 / 100);
        if (fh <= h && fh > millor && amp(s, i) <= w) { millor = fh; f = i; }
      }
      return f;
    }
    function tria(s, w, h, fins) {
      if (fins === 9) { const f = triaDe(s, w, h, 5, 9); if (f >= 0) return f; fins = 5; }
      return triaDe(s, w, h, 0, fins);
    }
    // la font triada (mida fixa); si no hi cap, la de sota
    function triaFix(s, w, h, f) {
      while (f > 0) {
        const fh = f >= 5 ? Math.trunc(fonts[f].h * 80 / 100) : fonts[f].h;
        if (fh <= h && amp(s, f) <= w) return f;
        f = f === 5 ? 3 : f - 1;
      }
      return 0;
    }
    // mida fixa (V i T): 0 = la que hi cap; 1 XS, 3 S, 5 M, 7 L, 9 XL (els numeros, amb les fonts de numeros)
    const fontFixa = (s, m) => xifres(s) && m >= 3 ? Math.min(8, 5 + ((m - 3) >> 1)) : Math.max(0, Math.min(4, (m - 1) >> 1));
    function text(s, x, y, w, h, c, al, m) {
      const f = m ? fontFixa(s, m) : Math.max(0, tria(s, w, h, xifres(s) ? 9 : 5));
      ctx.fillStyle = c;
      const tw = amp(s, f);
      const jx = al === 'L' ? x : al === 'R' ? x + w - tw : x + Math.trunc((w - tw) / 2);
      pinta(s, jx, y + Math.trunc(h / 2) + 1, f);
    }

    function tros(cx, cy, r, a0, a1) {
      if (a1 - a0 < 1) return;
      ctx.beginPath();
      if (a1 - a0 >= 359) ctx.arc(cx, cy, r, 0, Math.PI * 2);
      else ctx.arc(cx, cy, r, (a0 - 90) * Math.PI / 180, (a1 - 90) * Math.PI / 180);
      ctx.stroke();
    }
    const punt = (cx, cy, r, a) => { const rad = a * Math.PI / 180; return [cx + r * Math.sin(rad), cy - r * Math.cos(rad)]; };
    const linia = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
    // 1.29.0: icones d'estat (igual que icona() del camp): 147 Bluetooth, 148 missatges, 149 GPS
    function icona(d, v, x, y, w, h, c) {
      const s = Math.min(w, h), cx = x + Math.trunc(w / 2), cy = y + Math.trunc(h / 2);
      const g = Math.max(1, Math.trunc(s / 10));
      ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = g; ctx.lineCap = 'round';
      if (d === 147) {
        const a = Math.trunc(s * 22 / 100), b = Math.trunc(s * 45 / 100);
        ctx.beginPath(); ctx.moveTo(cx - a, cy - a); ctx.lineTo(cx + a, cy + a); ctx.lineTo(cx, cy + b); ctx.lineTo(cx, cy - b); ctx.lineTo(cx + a, cy - a); ctx.lineTo(cx - a, cy + a); ctx.stroke();
        if (!v) linia(cx - b, cy + b, cx + b, cy - b);
      } else if (d === 148) {
        const ew = Math.trunc(s * 80 / 100), eh = Math.trunc(s * 56 / 100), ex = cx - Math.trunc(ew / 2), ey = cy - Math.trunc(eh / 2);
        ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex + ew, ey); ctx.lineTo(ex + ew, ey + eh); ctx.lineTo(ex, ey + eh); ctx.closePath(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(cx, cy + Math.trunc(eh / 8)); ctx.lineTo(ex + ew, ey); ctx.stroke();
        if (v > 0) {
          const r = Math.max(4, Math.trunc(s * 24 / 100)), bx = ex + ew, by = ey;
          ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fill();
          ctx.fillStyle = fons; ctx.font = 'bold ' + Math.max(7, Math.trunc(r * 1.4)) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(v > 9 ? '9+' : String(Math.round(v)), bx, by + 1);
          ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        }
      } else {
        const bw = Math.max(1, Math.trunc(s / 6)), gap = Math.max(1, Math.trunc(s / 12)), x0 = cx - Math.trunc((4 * bw + 3 * gap) / 2), y1 = cy + Math.trunc(s * 45 / 100);
        for (let i = 0; i < 4; i++) { const bh = Math.trunc(s * 9 * (i + 1) / 40); ctx.fillStyle = i < (v || 0) ? c : pista; ctx.fillRect(x0 + i * (bw + gap), y1 - bh, bw, bh); }
      }
      ctx.lineCap = 'butt';
    }

    for (let e of D.peces) {
      try {
        // dada alternativa: si la principal no te valor (sense potenciometre, sense ruta...), la de recanvi i el seu nom
        if (e.d2 != null && e.d != null && e.d !== 16 && buit(vals[e.d])) e = Object.assign({}, e, { d: e.d2, txt: e.txt2 != null ? e.txt2 : e.txt, u: e.u2 != null ? e.u2 : e.u });
        const v = e.d != null ? vals[e.d] : null;
        // 1.30.0: a les caselles, les regles poden canviar el fons (e.ccf) en lloc del valor
        if (e.cc) e = Object.assign({}, e, e.ccf && e.t === 'C' ? { cf: triaC(e.cf + e.cc, typeof v === 'number' ? v : null) } : { c: triaC(e.c + e.cc, typeof v === 'number' ? v : null) });
        const x = T(e.x, W), y = T(e.y, H), w = T(e.w, W), h = T(e.h, H);
        if (e.t === 'V' && ICONES[e.d]) {
          icona(e.d, v, x, y, w, h, col(e.c, e.d, v));
        } else if (e.t === 'V') {
          text(txt(e.d, v, e.dec), x, y, w, h, col(e.c, e.d, v), e.a, e.mv || 0);
        } else if (e.t === 'T') {
          text(e.txt || '', x, y, w, h, col(e.c), e.a, e.mv || 0);
        } else if (e.t === 'R') {
          const c = col(e.c), r = T(e.r || 0, W);
          if (!e.g) {
            ctx.fillStyle = c; ctx.beginPath();
            if (r > 0) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
            ctx.fill();
          } else {
            const g = gruix(e.g, W); ctx.strokeStyle = c; ctx.lineWidth = 1;
            for (let k = 0; k < g; k++) {
              ctx.beginPath();
              if (r > 0) ctx.roundRect(x + k + .5, y + k + .5, w - 2 * k - 1, h - 2 * k - 1, r); else ctx.rect(x + k + .5, y + k + .5, w - 2 * k - 1, h - 2 * k - 1);
              ctx.stroke();
            }
          }
        } else if (e.t === 'O') {
          const cx = x + Math.trunc(w / 2), cy = y + Math.trunc(h / 2), rd = Math.trunc(Math.min(w, h) / 2);
          const c = col(e.c), m = e.m || 0;
          if (m >= 1 && m <= 4) {
            // mitja rodona: 1 dalt, 2 baix, 3 esquerra, 4 dreta (omple la seva caixa)
            const hz = m <= 2, mx0 = x + Math.trunc(w / 2), my0 = y + Math.trunc(h / 2);
            const ox = hz ? mx0 : (m === 3 ? x + w : x), oy = hz ? (m === 1 ? y + h : y) : my0;
            const r2 = hz ? Math.min(Math.trunc(w / 2), h) : Math.min(w, Math.trunc(h / 2));
            const g = e.g ? gruix(e.g, W) : r2, a0 = [0, -90, 90, 180, 0][m];
            ctx.strokeStyle = c; ctx.lineWidth = g; tros(ox, oy, r2 - g / 2, a0, a0 + 180);
          } else if (!e.g) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx, cy, rd, 0, 7); ctx.fill(); }
          else { const g = gruix(e.g, W); ctx.strokeStyle = c; ctx.lineWidth = g; ctx.beginPath(); ctx.arc(cx, cy, rd - g / 2, 0, 7); ctx.stroke(); }
        } else if (e.t === 'L') {
          ctx.strokeStyle = col(e.c); ctx.lineWidth = gruix(e.g, W);
          linia(T(e.x, W), T(e.y, H), T(e.x2, W), T(e.y2, H));
        } else if (e.t === 'A') {
          const g = gruix(e.g, W);
          const cx = x + Math.trunc(w / 2), cy = y + Math.trunc(h / 2);
          const r = Math.trunc(Math.min(w, h) / 2) - Math.trunc(g / 2);
          if (r < 2) continue;
          const fr = frac(v, e.mn, e.mx), op = e.op || 0;
          const ns = (op & 16) ? 24 : 0, rod = (op & 32) && !ns && e.sw < 359, sem = !!(op & 64) && !dev.mono;
          const c = col(e.c, e.d, v);
          const rodona = (a, cc) => { const p = punt(cx, cy, r, a); ctx.fillStyle = cc; ctx.beginPath(); ctx.arc(p[0], p[1], Math.trunc(g / 2), 0, 7); ctx.fill(); };
          const segs = (fins, cc, sm) => {
            const pas = e.sw / 24, buit = pas * 0.28; fins = Math.min(24, fins);
            for (let i = 0; i < fins; i++) { ctx.strokeStyle = sm === 2 ? IRISF((i + .5) / 24) : sm ? SEMF((i + .5) / 24) : cc; tros(cx, cy, r, e.a0 + pas * i, e.a0 + pas * (i + 1) - buit); }
          };
          ctx.lineWidth = g;
          const lim = (op & 8) ? limits(e.d, ftp, fcm) : null;
          if (lim) {
            const cz = colsZona(e.d); let ini = e.mn;
            for (let i = 0; i <= lim.length; i++) {
              let fi = i < lim.length ? lim[i] : e.mx; if (fi > e.mx) fi = e.mx;
              if (fi > ini) { ctx.strokeStyle = cz[i]; tros(cx, cy, r, e.a0 + e.sw * frac(ini, e.mn, e.mx), e.a0 + e.sw * frac(fi, e.mn, e.mx)); ini = fi; }
            }
          } else if (op & 1) {
            if (ns) segs(24, pista, (op & 2) && !dev.mono ? ((op & 512) ? 2 : (op & 64) ? 1 : 0) : 0);
            else { ctx.strokeStyle = pista; tros(cx, cy, r, e.a0, e.a0 + e.sw); if (rod) { rodona(e.a0, pista); rodona(e.a0 + e.sw, pista); } }
          }
          ctx.lineWidth = g;
          if (!(op & 2) && !lim) {
            if (ns) segs(Math.trunc(fr * 24 + 0.5), c, sem ? 1 : ((op & 512) && !dev.mono ? 2 : 0));
            else if (sem) {
              for (let i = 0; i < 4; i++) { const p0 = i / 4, p1 = Math.min(fr, (i + 1) / 4); if (p1 > p0) { ctx.strokeStyle = SEM[i]; tros(cx, cy, r, e.a0 + e.sw * p0, e.a0 + e.sw * p1); } }
            } else { ctx.strokeStyle = c; tros(cx, cy, r, e.a0, e.a0 + e.sw * fr); }
            if (rod && fr > 0.005) { rodona(e.a0, sem ? SEM[0] : c); rodona(e.a0 + e.sw * fr, sem ? SEMF(fr - 0.001) : c); }
          }
          let ri = r - Math.trunc(g / 2);
          if (op & 4) {
            ctx.strokeStyle = fg;
            for (let i = 0; i <= 10; i++) {
              const a = e.a0 + e.sw * i / 10, gran = i % 5 === 0;
              ctx.lineWidth = gran || g > 10 ? 2 : 1;
              const p1 = punt(cx, cy, ri - 2, a), p2 = punt(cx, cy, ri - (gran ? Math.trunc(g / 2) + 7 : Math.trunc(g / 4) + 4), a);
              linia(p1[0], p1[1], p2[0], p2[1]);
            }
            ri = ri - Math.trunc(g / 2) - 7;
          }
          if ((op & 128) && r > 30) {
            ctx.fillStyle = fg; ctx.font = fonts[0].css; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            const rl = ri - fonts[0].h / 2 - 2;
            for (let i = 0; i <= 10; i += 2) {
              if (e.sw >= 359 && i === 10) break;
              const p = punt(cx, cy, rl, e.a0 + e.sw * i / 10);
              ctx.fillText(String(Math.round(e.mn + (e.mx - e.mn) * i / 10)), p[0], p[1] + 1);
            }
          }
          if (op & 256) {
            const md = { 0: 1, 3: 6, 4: 6, 5: 6, 8: 9, 11: 12 }[e.d];
            const mv = md != null ? vals[md] : null;
            if (mv != null) {
              const am = e.a0 + e.sw * frac(mv, e.mn, e.mx);
              const q1 = punt(cx, cy, r - Math.trunc(g / 2) - 3, am), q2 = punt(cx, cy, r + Math.trunc(g / 2) + 3, am);
              ctx.strokeStyle = fg; ctx.lineWidth = 3; linia(q1[0], q1[1], q2[0], q2[1]);
            }
          }
          if (op & 2) {
            const an = e.a0 + e.sw * fr, b = Math.max(3, Math.trunc(g / 4));
            const pt = punt(cx, cy, r - (lim || (op & 1) ? Math.trunc(g / 2) : 0), an);
            const p1 = punt(cx, cy, b, an + 90), p2 = punt(cx, cy, b, an - 90), pc = punt(cx, cy, Math.trunc(r / 6), an + 180);
            ctx.fillStyle = lim || c === pista ? fg : c;
            ctx.beginPath(); ctx.moveTo(pt[0], pt[1]); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(pc[0], pc[1]); ctx.lineTo(p2[0], p2[1]); ctx.closePath(); ctx.fill();
            ctx.beginPath(); ctx.arc(cx, cy, b + 3, 0, 7); ctx.fill();
            ctx.fillStyle = fons; ctx.beginPath(); ctx.arc(cx, cy, Math.trunc(b / 2) + 1, 0, 7); ctx.fill();
          }
        } else if (e.t === 'C') {
          // casella de dada: igual que cela() del camp
          let x0 = T(e.x, W), y0 = T(e.y, H), cw = T(e.x + e.w, W) - x0, chh = T(e.y + e.h, H) - y0;
          const s = txt(e.d, v, e.dec), fm = e.fm || 0;
          const ccx = x0 + Math.trunc(cw / 2), ccy = y0 + Math.trunc(chh / 2);
          const rc = Math.trunc(Math.min(cw, chh) / 2) - 2, rr = Math.trunc(Math.min(cw, chh) / 5);
          const forma = (dx) => { ctx.beginPath(); if (fm === 1) ctx.arc(ccx, ccy, rc - dx, 0, 7); else ctx.roundRect(x0 + 2 + dx, y0 + 2 + dx, cw - 4 - 2 * dx, chh - 4 - 2 * dx, rr); };
          let fonsC = fons;
          const omple = e.cf !== 'N' && !(e.cf === 'Z' && (v == null || typeof v === 'string'));
          // botó 3D: ombra a sota, vora clara a dalt, cos i una mica de brillantor
          const prof = fm === 3 ? Math.max(2, Math.trunc(Math.min(cw, chh) / 14)) : 0;
          if (fm === 3) {
            const base = omple ? col(e.cf, e.d, v) : clarDe(fons);
            const b = Math.max(1, Math.trunc(prof / 2)), r1 = Math.max(0, rr - b);
            const rr0 = (c, xx, yy, ww, hh, r) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(xx, yy, ww, hh, r); ctx.fill(); };
            rr0(mescla(base, 0, 55), x0 + 2, y0 + 2, cw - 4, chh - 4, rr);
            rr0(mescla(base, 255, 40), x0 + 2, y0 + 2, cw - 4, chh - 4 - prof, rr);
            rr0(base, x0 + 2 + b, y0 + 2 + b, cw - 4 - 2 * b, chh - 4 - prof - 2 * b, r1);
            rr0(mescla(base, 255, 12), x0 + 2 + b, y0 + 2 + b, cw - 4 - 2 * b, Math.trunc((chh - 4 - prof - 2 * b) * 45 / 100), r1);
            fonsC = base;
          } else if (omple) {
            fonsC = col(e.cf, e.d, v); ctx.fillStyle = fonsC;
            if (fm) { forma(0); ctx.fill(); } else ctx.fillRect(x0, y0, cw, chh);
          }
          const r2 = parseInt(fonsC.substr(1, 2), 16), g2 = parseInt(fonsC.substr(3, 2), 16), b2 = parseInt(fonsC.substr(5, 2), 16);
          const fgC = r2 * 3 + g2 * 6 + b2 < 1100 ? '#FFFFFF' : '#000000';
          const tc = e.c === 'F' ? fgC : col(e.c, e.d, v), ec = e.ce === 'F' ? fgC : col(e.ce);
          // 1.29.0: color propi de les línies (e.cl); sense, el del nom
          const lc = e.cl ? (e.cl === 'F' ? fgC : col(e.cl)) : ec;
          if (e.g > 0) {
            const g = gruix(e.g, W);
            if (!fm) { ctx.fillStyle = lc; if (x0 > 0) ctx.fillRect(x0, y0, g, chh); if (y0 > 0) ctx.fillRect(x0, y0, cw, g); }
            else { ctx.strokeStyle = lc; ctx.lineWidth = g; forma(g / 2); ctx.stroke(); }
          }
          // el text va dins del quadrat que hi cap
          if (fm === 1) { x0 = ccx - Math.trunc(rc * 85 / 100); y0 = ccy - Math.trunc(rc * 70 / 100); cw = Math.trunc(rc * 170 / 100); chh = Math.trunc(rc * 140 / 100); }
          else if (fm >= 2) { x0 = x0 + 2 + Math.trunc(rr / 4); y0 = y0 + 2; cw = cw - 4 - Math.trunc(rr / 2); chh = chh - 4 - prof; }
          const p = Math.max(2, Math.trunc(Math.min(cw, chh) / 16));
          let vy = y0 + p, vh = chh - 2 * p, lf = -1, bx = x0, bw = cw;
          const et = e.txt || '', un = e.u || '', pe = e.pe || 0;
          // nom: posicio (pe) 0 a dalt, 1 a baix, 2 a l'esquerra, 3 a la dreta, 4 cap
          if (et.length && pe !== 4) {
            // mida del nom: 0 = la que hi cap; XS..XL = fonts de text 0..4
            const fl = Math.min(4, (e.ml - 1) >> 1);
            if (pe <= 1) {
              let lh = Math.trunc(chh * 28 / 100);
              lf = e.ml ? triaFix(et, cw - 2 * p, Math.trunc(chh * 60 / 100), fl) : tria(et, cw - 2 * p, lh, 4);
              if (e.ml && lf >= 0) lh = fonts[lf].h + 2;
              if (lf >= 0) {
                vh = chh - lh - p;
                vy = pe ? y0 + Math.trunc(p / 2) : y0 + Math.trunc(p / 2) + lh;
                ctx.font = fonts[lf].css; ctx.fillStyle = ec; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(et, x0 + Math.trunc(cw / 2), (pe ? vy + vh : y0 + Math.trunc(p / 2)) + Math.trunc(lh / 2) + 1);
              }
            } else {
              // al costat: el nom fa una columna i el valor es centra a la resta
              lf = e.ml ? triaFix(et, Math.trunc(cw * 60 / 100), chh - 2 * p, fl) : tria(et, Math.trunc(cw * 40 / 100), Math.trunc(chh * 40 / 100), 4);
              if (lf >= 0) {
                const lw = amp(et, lf);
                bw = cw - lw - p; if (pe === 2) bx = x0 + lw + p;
                ctx.fillStyle = ec; pinta(et, pe === 2 ? x0 + p : x0 + cw - p - lw, vy + Math.trunc(vh / 2) + 1, lf);
              }
            }
          }
          const uf = vh > 110 ? 1 : 0;
          const uw = un.length ? amp(un, uf) + 3 : 0;
          // mida dels numeros: 0 = la que hi cap; S, M, L, XL = fonts de numeros 5..8 (els textos, fonts 1..4)
          const vf = e.mv ? triaFix(s, bw - 2 * p - uw, vh, xifres(s) ? Math.max(5, Math.min(8, 5 + ((e.mv - 3) >> 1))) : Math.min(4, (e.mv - 1) >> 1))
                          : Math.max(0, tria(s, bw - 2 * p - uw, vh, xifres(s) ? 9 : 5));
          const tw = amp(s, vf);
          const sx = bx + Math.trunc((bw - tw - uw) / 2), cy = vy + Math.trunc(vh / 2);
          ctx.fillStyle = tc;
          pinta(s, sx, cy + 1, vf);
          if (uw) {
            ctx.font = fonts[uf].css; ctx.fillStyle = ec;
            ctx.fillText(un, sx + tw + 3, cy + Math.trunc(fonts[vf].h * 30 / 100) - Math.trunc(fonts[uf].h * 25 / 100) + 1);
          }
        } else if (e.t === 'I') {
          // imatge de fons feta mosaic: trams de 2 caràcters (color, llargada - 1), com mosaic() del camp
          if (dev.mono) continue;
          const pal = String(e.pal || '').split(';'), q = String(e.q || ''), nc = e.cols, nf = e.rows;
          if (!(nc > 0 && nf > 0)) continue;
          let cc = 0, ff = 0;
          for (let i = 0; i + 1 < q.length && ff < nf; i += 2) {
            const ci = ALF.indexOf(q[i]), nn = ALF.indexOf(q[i + 1]) + 1;
            if (ci >= 0 && ci < pal.length) {
              const x0 = x + Math.trunc(cc * w / nc), y0 = y + Math.trunc(ff * h / nf);
              ctx.fillStyle = hex(pal[ci]); ctx.fillRect(x0, y0, x + Math.trunc((cc + nn) * w / nc) - x0, y + Math.trunc((ff + 1) * h / nf) - y0);
            }
            cc += nn; if (cc >= nc) { cc = 0; ff++; }
          }
        } else if (e.t === 'G') {
          // poligon: vertexs de 0 a 1000 dins de la seva caixa (com fillPolygon del camp)
          const q = e.pts || []; if (q.length < 6) continue;
          ctx.fillStyle = col(e.c); ctx.beginPath();
          for (let i = 0; i + 1 < q.length; i += 2) ctx.lineTo(x + Math.trunc(q[i] * w / 1000), y + Math.trunc(q[i + 1] * h / 1000));
          ctx.closePath(); ctx.fill();
        } else if (e.t === 'B') {
          const fr = frac(v, e.mn, e.mx);
          if (e.op & 1) { ctx.fillStyle = pista; ctx.fillRect(x, y, w, h); }
          ctx.fillStyle = col(e.c, e.d, v);
          if (e.dir === 1) { const hh = Math.trunc(h * fr); ctx.fillRect(x, y + h - hh, w, hh); }
          else ctx.fillRect(x, y, Math.trunc(w * fr), h);
        } else if (e.t === 'Z') {
          const cz = colsZona(e.d); if (!cz) continue;
          const n = cz.length, sep = Math.trunc(W / 100) + 1, sw = Math.trunc((w - sep * (n - 1)) / n);
          const l = limits(e.d, ftp, fcm);
          let act = -1; if (v != null) { act = 0; while (act < l.length && v >= l[act]) act++; }
          for (let i = 0; i < n; i++) {
            ctx.fillStyle = cz[i];
            const xx = x + i * (sw + sep);
            if (i === act) ctx.fillRect(xx, y, sw, h);
            else { const h3 = Math.trunc(h * 2 / 3); ctx.fillRect(xx, y + h3, sw, h - h3); }
          }
        }
      } catch (err) { console.warn(err); }
    }
    ctx.restore();
    if (dev.mono && op.mono !== false) {
      const im = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height), p = im.data;
      const b = fosc ? 0 : 255;
      for (let i = 0; i < p.length; i += 4) {
        const l = p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11;
        const v = Math.abs(l - b) > 40 ? 255 - b : b;
        p[i] = p[i + 1] = p[i + 2] = v;
      }
      ctx.putImageData(im, 0, 0);
    }
  };

  // ---------------------------------------------------------------- codi
  const net = s => String(s || '').replace(/[|,]/g, ' ').slice(0, 40);
  const n = x => Math.round(Number(x) || 0);
  // dada amb l'alternativa: «3/8» = potencia i, si no n'hi ha, FC
  const dA = e => e.d + (e.d2 != null ? '/' + e.d2 : '');
  window.codiDe = function (D) {
    const out = ['XG1,' + (D.fons || 'A')];
    // colors de nit: just despres de la capcalera (els camps de dades vells se la salten)
    if (D.nit) out.push(['N', esHex(D.nit.fons) ? D.nit.fons : (D.fons || 'A')].concat(Object.entries(D.nit.map || {}).filter(([a, b]) => esHex(a) && esHex(b) && a !== b).map(([a, b]) => a + '=' + b)).join(','));
    // fons de pantalla: les primeres n peces (els camps de dades se salten «F»)
    const nbg = D.peces.filter(e => e.bg).length;
    if (nbg) out.push('F,' + nbg);
    for (const e of D.peces.filter(e => e.bg).concat(D.peces.filter(e => !e.bg))) {
      switch (e.t) {
        case 'V': out.push(['V', dA(e), n(e.x), n(e.y), n(e.w), n(e.h), e.c + (e.cc || ''), e.a + (e.mv ? n(e.mv) : ''), n(e.dec)].join(',')); break;
        case 'T': out.push(['T', n(e.x), n(e.y), n(e.w), n(e.h), e.c, e.a + (e.mv ? n(e.mv) : ''), net(e.txt)].join(',')); break;
        case 'R': out.push(['R', n(e.x), n(e.y), n(e.w), n(e.h), e.c, n(e.g), n(e.r)].join(',')); break;
        case 'O': out.push(['O', n(e.x), n(e.y), n(e.w), n(e.h), e.c, n(e.g)].concat(e.m ? [n(e.m)] : []).join(',')); break;
        case 'L': out.push(['L', n(e.x), n(e.y), n(e.x2), n(e.y2), e.c, n(e.g)].join(',')); break;
        case 'A': out.push(['A', dA(e), n(e.x), n(e.y), n(e.w), n(e.h), n(e.mn), n(e.mx), n(e.a0), n(e.sw), n(e.g), e.c, n(e.op)].join(',')); break;
        case 'B': out.push(['B', dA(e), n(e.x), n(e.y), n(e.w), n(e.h), n(e.mn), n(e.mx), e.c, n(e.dir), n(e.op)].join(',')); break;
        case 'Z': out.push(['Z', e.d, n(e.x), n(e.y), n(e.w), n(e.h)].join(',')); break;
        case 'C': out.push(['C', dA(e), n(e.x), n(e.y), n(e.w), n(e.h), e.cf + (e.ccf ? e.cc || '' : ''), e.c + (e.ccf ? '' : e.cc || ''), e.ce + (e.cl ? '/' + e.cl : ''), n(e.g) % 100 + 100 * (e.fm || 0),
          n(e.dec) % 10 + 10 * (e.mv || 0) + 100 * (e.ml || 0) + 1000 * (e.pe || 0), net(e.u).replace(/~/g, '-').slice(0, 8) + (e.d2 != null && e.u2 != null ? '~' + net(e.u2).replace(/~/g, '-').slice(0, 8) : ''),
          net(e.txt).replace(/~/g, '-') + (e.d2 != null && e.txt2 != null ? '~' + net(e.txt2).replace(/~/g, '-') : '')].join(',')); break;
        case 'I': out.push(['I', n(e.x), n(e.y), n(e.w), n(e.h), n(e.cols), n(e.rows), e.pal, e.q].join(',')); break;
        case 'G': out.push(['G', n(e.x), n(e.y), n(e.w), n(e.h), e.c, (e.pts || []).map(v => Math.max(0, Math.min(1000, n(v)))).join(';')].join(',')); break;
      }
    }
    return out.join('|');
  };

  window.llegeixCodi = function (s) {
    s = String(s || '').trim();
    if (!/^XG1/.test(s)) return null;
    const parts = s.split('|'), cap = parts[0].split(',');
    const D = { fons: cap[1] || 'A', peces: [] };
    const N = v => { const k = parseInt(v, 10); return isNaN(k) ? 0 : k; };
    const alt = (e, v) => { const q = String(v || '').split('/'); if (q.length > 1 && q[1] !== '') e.d2 = N(q[1]); return e; };
    for (let i = 1; i < parts.length; i++) {
      const f = parts[i].split(','); let e = null;
      if (f[0] === 'F') { D.nbg = N(f[1]); continue; }
      if (f[0] === 'N') { D.nit = { fons: f[1] || 'A', map: {} }; f.slice(2).forEach(q => { const [x, y] = q.split('='); if (esHex(x) && esHex(y)) D.nit.map[x.toUpperCase()] = y.toUpperCase(); }); continue; }
      switch (f[0]) {
        case 'V': e = alt({ t: 'V', d: N(f[1]), x: N(f[2]), y: N(f[3]), w: N(f[4]), h: N(f[5]), c: f[6], a: (f[7] || 'C')[0], mv: N((f[7] || '').slice(1)), dec: N(f[8]) }, f[1]); break;
        case 'T': e = { t: 'T', x: N(f[1]), y: N(f[2]), w: N(f[3]), h: N(f[4]), c: f[5], a: (f[6] || 'C')[0], mv: N((f[6] || '').slice(1)), txt: f.slice(7).join(',') }; break;
        case 'R': e = { t: 'R', x: N(f[1]), y: N(f[2]), w: N(f[3]), h: N(f[4]), c: f[5], g: N(f[6]), r: N(f[7]) }; break;
        case 'O': e = { t: 'O', x: N(f[1]), y: N(f[2]), w: N(f[3]), h: N(f[4]), c: f[5], g: N(f[6]), m: N(f[7]) }; break;
        case 'L': e = { t: 'L', x: N(f[1]), y: N(f[2]), x2: N(f[3]), y2: N(f[4]), c: f[5], g: N(f[6]) }; break;
        case 'A': e = alt({ t: 'A', d: N(f[1]), x: N(f[2]), y: N(f[3]), w: N(f[4]), h: N(f[5]), mn: N(f[6]), mx: N(f[7]), a0: N(f[8]), sw: N(f[9]), g: N(f[10]), c: f[11], op: N(f[12]) }, f[1]); break;
        case 'B': e = alt({ t: 'B', d: N(f[1]), x: N(f[2]), y: N(f[3]), w: N(f[4]), h: N(f[5]), mn: N(f[6]), mx: N(f[7]), c: f[8], dir: N(f[9]), op: N(f[10]) }, f[1]); break;
        case 'Z': e = { t: 'Z', d: N(f[1]), x: N(f[2]), y: N(f[3]), w: N(f[4]), h: N(f[5]) }; break;
        case 'C': {
          const tt = f.slice(12).join(','), k = tt.indexOf('~'), q = N(f[10]);
          e = alt({ t: 'C', d: N(f[1]), x: N(f[2]), y: N(f[3]), w: N(f[4]), h: N(f[5]), cf: f[6], c: f[7], ce: (f[8] || 'F').split('/')[0], cl: (f[8] || '').split('/')[1] || undefined, g: N(f[9]) % 100, fm: Math.trunc(N(f[9]) / 100),
            dec: q % 10, mv: Math.trunc(q / 10) % 10, ml: Math.trunc(q / 100) % 10, u: (f[11] || '').split('~')[0], txt: k < 0 ? tt : tt.slice(0, k) }, f[1]);
          if (Math.trunc(q / 1000) % 10) e.pe = Math.trunc(q / 1000) % 10;
          if (k >= 0) e.txt2 = tt.slice(k + 1);
          if ((f[11] || '').includes('~')) e.u2 = f[11].slice(f[11].indexOf('~') + 1);
          break;
        }
        case 'I': e = { t: 'I', x: N(f[1]), y: N(f[2]), w: N(f[3]), h: N(f[4]), cols: N(f[5]), rows: N(f[6]), pal: f[7] || '', q: f.slice(8).join('') }; break;
        case 'G': e = { t: 'G', x: N(f[1]), y: N(f[2]), w: N(f[3]), h: N(f[4]), c: f[5] || 'F', pts: String(f[6] || '').split(';').filter(v => v !== '').map(N) }; break;
      }
      if (e && (e.t === 'V' || e.t === 'C') && /[<>=]/.test(e.c || '')) { const i = e.c.search(/[<>=]/); e.cc = e.c.slice(i); e.c = e.c.slice(0, i) || 'F'; }
      if (e && e.t === 'C' && /[<>=]/.test(e.cf || '')) { const i = e.cf.search(/[<>=]/); e.cc = e.cf.slice(i); e.cf = e.cf.slice(0, i) || 'N'; e.ccf = 1; }
      if (e) D.peces.push(e);
    }
    if (D.nbg) { D.peces.slice(0, D.nbg).forEach(e => e.bg = 1); delete D.nbg; }
    return D;
  };
})();
