/* Xoriguer Gimnàs — vídeo d'una rutina per enviar-lo a algú (MP4, H.264, sense so).
 * La persona 3D fa cada exercici amb el compte enrere, les repeticions i els descansos escrits a la pantalla.
 * Amb WebCodecs (Chrome, Android, Edge) els fotogrames es fan tan de pressa com pot l'aparell i es desa un MP4 fet aquí mateix;
 * sense WebCodecs, es grava en temps real amb MediaRecorder. */
import './figura.js';

const AMPLE = 544, ALT = 720, FIG = 544, FPS = 20;   // múltiples de 16 (H.264)

// ---------------- MP4 (un sol fragment: ftyp + mdat + moov) ----------------
const u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const u16 = (n) => [(n >>> 8) & 255, n & 255];
const txt = (s) => [...s].map((c) => c.charCodeAt(0));
function caixa(tipus, ...parts) {
  const cos = parts.flat(Infinity);
  return [...u32(8 + cos.length), ...txt(tipus), ...cos];
}
const plena = (tipus, versio, flags, ...parts) => caixa(tipus, versio, (flags >> 16) & 255, (flags >> 8) & 255, flags & 255, ...parts);
function moov(mostres, descripcio, escala, delta) {
  const n = mostres.length, dur = n * delta, durMs = Math.round(dur * 1000 / escala);
  const matriu = [...u32(0x10000), ...u32(0), ...u32(0), ...u32(0), ...u32(0x10000), ...u32(0), ...u32(0), ...u32(0), ...u32(0x40000000)];
  const mvhd = plena('mvhd', 0, 0, u32(0), u32(0), u32(1000), u32(durMs), u32(0x10000), u16(0x100), u16(0), u32(0), u32(0), matriu, Array(24).fill(0), u32(2));
  const tkhd = plena('tkhd', 0, 3, u32(0), u32(0), u32(1), u32(0), u32(durMs), u32(0), u32(0), u16(0), u16(0), u16(0), u16(0), matriu, u32(AMPLE << 16), u32(ALT << 16));
  const mdhd = plena('mdhd', 0, 0, u32(0), u32(0), u32(escala), u32(dur), u16(0x55C4), u16(0));
  const hdlr = plena('hdlr', 0, 0, u32(0), txt('vide'), u32(0), u32(0), u32(0), txt('VideoHandler'), 0);
  const avc1 = caixa('avc1', Array(6).fill(0), u16(1), u16(0), u16(0), Array(12).fill(0), u16(AMPLE), u16(ALT), u32(0x480000), u32(0x480000), u32(0), u16(1),
    Array(32).fill(0), u16(0x18), u16(0xFFFF), caixa('avcC', [...descripcio]));
  const stsd = plena('stsd', 0, 0, u32(1), avc1);
  const stts = plena('stts', 0, 0, u32(1), u32(n), u32(delta));
  const claus = mostres.map((m, i) => (m.clau ? i + 1 : 0)).filter(Boolean);
  const stss = plena('stss', 0, 0, u32(claus.length), claus.map(u32));
  const stsc = plena('stsc', 0, 0, u32(1), u32(1), u32(n), u32(1));
  const stsz = plena('stsz', 0, 0, u32(0), u32(n), mostres.map((m) => u32(m.mida)));
  const stco = plena('stco', 0, 0, u32(1), u32(0));   // l'offset es posa després
  const stbl = caixa('stbl', stsd, stts, stss, stsc, stsz, stco);
  const minf = caixa('minf', plena('vmhd', 0, 1, u16(0), u16(0), u16(0), u16(0)), caixa('dinf', plena('dref', 0, 0, u32(1), plena('url ', 0, 1))), stbl);
  const trak = caixa('trak', tkhd, caixa('mdia', mdhd, hdlr, minf));
  return new Uint8Array(caixa('moov', mvhd, trak));
}
function mp4(mostres, descripcio) {
  const ftyp = new Uint8Array(caixa('ftyp', txt('isom'), u32(512), txt('isom'), txt('iso2'), txt('avc1'), txt('mp41')));
  const total = mostres.reduce((s, m) => s + m.mida, 0);
  const mdatCap = new Uint8Array([...u32(8 + total), ...txt('mdat')]);
  const m = moov(mostres, descripcio, FPS * 50, 50);
  // stco: on comença la primera mostra (just després de ftyp i de la capçalera de mdat)
  const pos = (() => { for (let i = m.length - 4; i > 0; i--) if (m[i] === 0x73 && m[i + 1] === 0x74 && m[i + 2] === 0x63 && m[i + 3] === 0x6F) return i; return -1; })();
  const off = ftyp.length + 8;
  m.set(u32(off), pos + 4 + 4 + 4);   // 'stco' + versió/flags + nombre d'entrades
  return new Blob([ftyp, mdatCap, ...mostres.map((x) => x.dades), m], { type: 'video/mp4' });
}

async function codec() {
  if (!('VideoEncoder' in window)) return null;
  for (const c of ['avc1.42001f', 'avc1.42e01f', 'avc1.4d001f', 'avc1.640028']) {
    const cfg = { codec: c, width: AMPLE, height: ALT, bitrate: 450000, framerate: FPS, avc: { format: 'avc' } };
    try { const r = await VideoEncoder.isConfigSupported(cfg); if (r.supported) return cfg; } catch (e) { /* */ }
  }
  return null;
}

// ---------------- Dibuix d'un fotograma ----------------
function embolcalla(x, t, max) {
  const out = []; let l = '';
  for (const w of String(t || '').split(/\s+/)) { const p = l ? l + ' ' + w : w; if (x.measureText(p).width <= max || !l) l = p; else { out.push(l); l = w; } }
  if (l) out.push(l); return out;
}
function pintaCapa(x, fig, e) {
  const g = x.createLinearGradient(0, 0, 0, ALT); g.addColorStop(0, '#24344A'); g.addColorStop(1, '#1A2533');
  x.fillStyle = g; x.fillRect(0, 0, AMPLE, ALT);
  if (fig) x.drawImage(fig, 0, 60, FIG, FIG);
  // dalt: fase i nom
  x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  x.fillStyle = e.color || '#FFA82E'; x.font = 'bold 20px sans-serif'; x.fillText(e.fase || '', AMPLE / 2, 30);
  x.fillStyle = '#F6EFE2'; x.font = 'bold 24px sans-serif';
  x.fillText(e.nom || '', AMPLE / 2, 58, AMPLE - 30);
  if (e.costat) { x.font = 'bold 17px sans-serif'; const w = x.measureText(e.costat).width + 22; x.fillStyle = 'rgba(39,53,74,0.92)'; x.fillRect(AMPLE - w - 12, 72, w, 30); x.fillStyle = '#F6EFE2'; x.fillText(e.costat, AMPLE - 12 - w / 2, 93); }
  // barra de progrés
  x.fillStyle = '#31405A'; x.fillRect(0, 0, AMPLE, 5); x.fillStyle = '#FFA82E'; x.fillRect(0, 0, AMPLE * (e.progres || 0), 5);
  // baix: compte i consell
  x.fillStyle = 'rgba(30,42,59,0.94)'; x.fillRect(0, 600, AMPLE, 120);
  if (e.compte != null) {
    x.fillStyle = '#F6EFE2'; x.font = 'bold 54px sans-serif'; x.textAlign = 'left';
    const c = String(e.compte); x.fillText(c, 22, 660);
    const w = x.measureText(c).width; x.font = '22px sans-serif'; x.fillStyle = '#B9B2A5'; x.fillText(e.de || '', 30 + w, 660);
  }
  x.textAlign = 'left'; x.fillStyle = '#B9B2A5'; x.font = '16px sans-serif';
  embolcalla(x, e.consell, AMPLE - 44).slice(0, 2).forEach((l, i) => x.fillText(l, 22, 688 + i * 20));
  x.fillStyle = 'rgba(246,239,226,0.45)'; x.font = '13px sans-serif'; x.textAlign = 'right'; x.fillText('Xoriguer Gimnàs', AMPLE - 14, 652);
}
function pintaTitol(x, linies, sub) {
  const g = x.createLinearGradient(0, 0, 0, ALT); g.addColorStop(0, '#24344A'); g.addColorStop(1, '#1A2533');
  x.fillStyle = g; x.fillRect(0, 0, AMPLE, ALT);
  x.textAlign = 'center'; x.fillStyle = '#FFA82E'; x.font = 'bold 22px sans-serif'; x.fillText('Xoriguer Gimnàs', AMPLE / 2, 250);
  x.fillStyle = '#F6EFE2'; x.font = 'bold 34px sans-serif';
  const ls = embolcalla(x, linies, AMPLE - 60); ls.forEach((l, i) => x.fillText(l, AMPLE / 2, 310 + i * 42));
  x.fillStyle = '#B9B2A5'; x.font = '20px sans-serif'; embolcalla(x, sub, AMPLE - 70).forEach((l, i) => x.fillText(l, AMPLE / 2, 330 + ls.length * 42 + i * 26));
}

/**
 * o: { passos, descans, ritme, cinta, model, titol, subtitol, final, T(clau, v), nom(p), consell(p, fase), ex(p), costat(p), quant(p),
 *      durada(seq), onProgres(fraccio), cancel() -> bool }
 * Retorna { blob, ext } o null si s'ha cancel·lat.
 */
export async function fesVideo(o) {
  const cv = document.createElement('canvas'); cv.width = AMPLE; cv.height = ALT;
  const x = cv.getContext('2d');
  const cf = document.createElement('canvas'); cf.style.cssText = `position:fixed;left:-4000px;top:0;width:${FIG}px;height:${FIG}px`; document.body.append(cf);
  const F = new window.Figura(cf, { ritme: o.ritme, model: o.model }); await F.llest; F.perVideo(FIG, FIG);
  // el guió: trams de temps amb què es veu a cada moment
  const trams = [{ tipus: 'titol', s: 3 }];
  o.passos.forEach((p, i) => {
    const ex = o.ex(p), cicle = o.durada(ex.seq) / o.ritme;
    trams.push({ tipus: 'prepara', p, i, s: p.canvi ? 3 : 5 });
    trams.push({ tipus: 'fes', p, i, s: ex.mode === 'temps' ? p.n : Math.ceil(p.n / (ex.repsVolta || 1)) * cicle, cicle });
    const seg = o.passos[i + 1];
    if (seg && !seg.canvi && o.descans > 0) trams.push({ tipus: 'descans', p: seg, i, s: o.descans });
  });
  trams.push({ tipus: 'final', s: 3 });
  const total = trams.reduce((s, t) => s + t.s, 0), nFot = Math.ceil(total * FPS);
  const cfg = await codec();
  let mostres = [], desc = null, error = null, enc = null, rec = null, trossos = [];
  if (cfg) {
    enc = new VideoEncoder({
      output: (ch, meta) => { if (meta && meta.decoderConfig && meta.decoderConfig.description) desc = new Uint8Array(meta.decoderConfig.description); const d = new Uint8Array(ch.byteLength); ch.copyTo(d); mostres.push({ dades: d, mida: d.byteLength, clau: ch.type === 'key' }); },
      error: (e) => { error = e; },
    });
    enc.configure(cfg);
  } else {
    const tipus = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
    if (!tipus) throw new Error('sense-video');
    rec = new MediaRecorder(cv.captureStream(FPS), { mimeType: tipus, videoBitsPerSecond: 450000 });
    rec.ondataavailable = (e) => { if (e.data.size) trossos.push(e.data); };
    rec.start(1000);
  }
  const t0real = performance.now();
  let k = 0, actual = null, tIni = 0;
  for (const tr of trams) { tr.ini = tIni; tIni += tr.s; }
  for (let f = 0; f < nFot; f++) {
    if (o.cancel()) { try { enc && enc.close(); rec && rec.stop(); } catch (e) { /* */ } F.tanca(); cf.remove(); return null; }
    if (error) throw error;
    const t = f / FPS;
    while (k < trams.length - 1 && t >= trams[k].ini + trams[k].s) k++;
    const tr = trams[k], dins = t - tr.ini, prog = t / total;
    if (tr.tipus === 'titol') pintaTitol(x, o.titol, o.subtitol);
    else if (tr.tipus === 'final') pintaTitol(x, o.final, o.titol);
    else {
      const ex = o.ex(tr.p);
      if (actual !== tr) { if (!actual || actual.p !== tr.p || tr.tipus !== 'fes') F.exercici(ex, o.cinta); actual = tr; }
      F.pintaA(dins * o.ritme);
      const e = { progres: prog, nom: o.nom(tr.p), costat: o.costat(tr.p), consell: o.consell(tr.p, tr.tipus) };
      if (tr.tipus === 'prepara') { e.fase = o.fase(tr.p, 'prepara'); e.compte = Math.ceil(tr.s - dins); e.de = o.T('s'); }
      else if (tr.tipus === 'descans') { e.fase = o.T('Descansa'); e.color = '#8EE0B8'; e.nom = o.T('Ara ve: {nom}', { nom: o.nom(tr.p) }); e.compte = Math.ceil(tr.s - dins); e.de = o.T('s'); }
      else if (ex.mode === 'temps') { e.fase = o.fase(tr.p, 'fes'); e.compte = Math.max(0, Math.ceil(tr.s - dins)); e.de = o.T('s'); }
      else { e.fase = o.fase(tr.p, 'fes'); e.compte = Math.min(tr.p.n, Math.floor(dins / tr.cicle) * (ex.repsVolta || 1)); e.de = '/ ' + tr.p.n; }
      pintaCapa(x, cf, e);
    }
    if (enc) {
      const vf = new VideoFrame(cv, { timestamp: Math.round(f * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
      enc.encode(vf, { keyFrame: f % (FPS * 2) === 0 }); vf.close();
      while (enc.encodeQueueSize > 4) await new Promise((r) => setTimeout(r, 4));
      if (f % 10 === 0) { o.onProgres(f / nFot); await new Promise((r) => setTimeout(r, 0)); }
    } else {
      // temps real: s'espera fins que toca el fotograma següent
      const espera = t0real + (f + 1) * 1000 / FPS - performance.now();
      if (f % 5 === 0) o.onProgres(f / nFot);
      if (espera > 0) await new Promise((r) => setTimeout(r, espera));
    }
  }
  F.tanca(); cf.remove();
  if (enc) {
    await enc.flush(); enc.close();
    if (error) throw error;
    if (!desc || !mostres.length) throw new Error('sense-video');
    o.onProgres(1);
    return { blob: mp4(mostres, desc), ext: 'mp4' };
  }
  await new Promise((r) => { rec.onstop = r; rec.stop(); });
  const tipus = rec.mimeType || 'video/webm';
  return { blob: new Blob(trossos, { type: tipus }), ext: tipus.includes('mp4') ? 'mp4' : 'webm' };
}
