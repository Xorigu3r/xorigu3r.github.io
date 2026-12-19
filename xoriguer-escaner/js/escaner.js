// XORIGUER ESCÀNER · càmera: vídeo en directe, llanterna, zoom, canvi de càmera, requadre, diversos codis alhora.
// XE.escaner.engega({ video, capa, mira, opcions: () => ({...}), enLlegir: (resultats) => {} })
'use strict';
(function () {
const XE = window.XE = window.XE || {};

let flux = null, pista = null, actiu = false, pausat = false, ocupat = false, video = null, capa = null, mira = null;
let cfg = null, cameraId = '', cameres = [], bucle = 0, darreraCaixa = 0;
const llenc = document.createElement('canvas');
const ctxLl = llenc.getContext('2d', { willReadFrequently: true });

async function llistaCameres() {
  try {
    const d = await navigator.mediaDevices.enumerateDevices();
    cameres = d.filter(x => x.kind === 'videoinput');
  } catch (e) { cameres = []; }
  return cameres;
}

async function engega(o) {
  cfg = o;
  video = o.video; capa = o.capa; mira = o.mira;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('sense-camera');
  atura();
  const alt = +(o.opcions().resolucio || 1080);
  const vid = { width: { ideal: Math.round(alt * 16 / 9) }, height: { ideal: alt } };
  if (cameraId) vid.deviceId = { exact: cameraId }; else vid.facingMode = { ideal: 'environment' };
  try {
    flux = await navigator.mediaDevices.getUserMedia({ video: vid, audio: false });
  } catch (e) {
    if (cameraId && e.name === 'OverconstrainedError') { cameraId = ''; return engega(o); }
    throw e;
  }
  pista = flux.getVideoTracks()[0];
  const s = pista.getSettings ? pista.getSettings() : {};
  if (s.deviceId) cameraId = s.deviceId;
  // enfocament continu, si es pot
  try { await pista.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }); } catch (e) { /* res */ }
  video.srcObject = flux;
  video.setAttribute('playsinline', '');
  await video.play().catch(() => {});
  actiu = true; pausat = false;
  await llistaCameres();
  programa();
  return capacitats();
}

function capacitats() {
  const c = pista && pista.getCapabilities ? pista.getCapabilities() : {};
  const s = pista && pista.getSettings ? pista.getSettings() : {};
  return {
    llanterna: !!c.torch,
    zoom: c.zoom ? { min: c.zoom.min, max: c.zoom.max, pas: c.zoom.step || 0.1, ara: s.zoom || c.zoom.min } : null,
    cameres, cameraId,
    davant: s.facingMode === 'user',
  };
}

function atura() {
  actiu = false;
  cancelAnimationFrame(bucle); clearTimeout(bucle);
  if (flux) flux.getTracks().forEach(t => t.stop());
  flux = null; pista = null;
  if (video) video.srcObject = null;
  netejaCapa();
}

function pausa(p) { pausat = p; if (!p) programa(); }

async function llanterna(on) {
  if (!pista) return false;
  try { await pista.applyConstraints({ advanced: [{ torch: !!on }] }); return true; } catch (e) { return false; }
}
async function zoom(v) {
  if (!pista) return;
  try { await pista.applyConstraints({ advanced: [{ zoom: +v }] }); } catch (e) { /* res */ }
}
async function canviaCamera(id) {
  if (!cameres.length) await llistaCameres();
  if (!id) {
    const i = cameres.findIndex(c => c.deviceId === cameraId);
    id = cameres.length ? cameres[(i + 1) % cameres.length].deviceId : '';
  }
  cameraId = id;
  if (cfg) return engega(cfg);
}

function programa() {
  if (!actiu || pausat) return;
  clearTimeout(bucle);
  bucle = setTimeout(llegeixFotograma, 90);
}

// zona que es llegeix (en píxels del vídeo): tot o només el requadre
function zona(nomesRequadre) {
  const vw = video.videoWidth, vh = video.videoHeight;
  if (!nomesRequadre || !mira) return { x: 0, y: 0, w: vw, h: vh };
  const rv = video.getBoundingClientRect(), rm = mira.getBoundingClientRect();
  const esc = Math.max(rv.width / vw, rv.height / vh); // object-fit: cover
  const ox = (vw * esc - rv.width) / 2, oy = (vh * esc - rv.height) / 2;
  const x = Math.max(0, (rm.left - rv.left + ox) / esc), y = Math.max(0, (rm.top - rv.top + oy) / esc);
  return { x, y, w: Math.min(vw - x, rm.width / esc), h: Math.min(vh - y, rm.height / esc) };
}

async function llegeixFotograma() {
  if (!actiu || pausat || ocupat || !video.videoWidth) { programa(); return; }
  ocupat = true;
  try {
    const o = cfg.opcions();
    const z = zona(o.requadre);
    const maxc = o.fort ? 1600 : 1100;
    const k = Math.min(1, maxc / Math.max(z.w, z.h));
    llenc.width = Math.round(z.w * k); llenc.height = Math.round(z.h * k);
    ctxLl.drawImage(video, z.x, z.y, z.w, z.h, 0, 0, llenc.width, llenc.height);
    const img = ctxLl.getImageData(0, 0, llenc.width, llenc.height);
    const r = await XE.motor.llegeix(img, { formats: o.formats, fort: o.fort, invers: o.invers, max: o.multi ? 12 : 1 });
    if (r.length && actiu && !pausat) {
      dibuixaCaixes(r, z, k);
      cfg.enLlegir(r, { origen: 'camera', fotograma: () => fotograma() });
    } else if (Date.now() - darreraCaixa > 900) netejaCapa();
  } catch (e) { console.warn(e); }
  ocupat = false;
  programa();
}

function fotograma() {
  const c = document.createElement('canvas');
  const k = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
  c.width = Math.round(video.videoWidth * k); c.height = Math.round(video.videoHeight * k);
  c.getContext('2d').drawImage(video, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.7);
}

function netejaCapa() {
  if (!capa) return;
  const c = capa.getContext('2d');
  c.clearRect(0, 0, capa.width, capa.height);
}

function dibuixaCaixes(res, z, k) {
  darreraCaixa = Date.now();
  const rv = video.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  capa.width = rv.width * dpr; capa.height = rv.height * dpr;
  const c = capa.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, rv.width, rv.height);
  const vw = video.videoWidth, vh = video.videoHeight;
  const esc = Math.max(rv.width / vw, rv.height / vh);
  const ox = (vw * esc - rv.width) / 2, oy = (vh * esc - rv.height) / 2;
  const pt = p => [(z.x + p.x / k) * esc - ox, (z.y + p.y / k) * esc - oy];
  for (const r of res) {
    const p = r.position;
    if (!p) continue;
    const ps = [p.topLeft, p.topRight, p.bottomRight, p.bottomLeft].map(pt);
    c.beginPath();
    ps.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.lineWidth = 4; c.strokeStyle = '#FFA82E'; c.fillStyle = 'rgba(255,168,46,.18)';
    c.shadowColor = '#FFA82E'; c.shadowBlur = 12;
    c.fill(); c.stroke();
  }
}

XE.escaner = { engega, atura, pausa, llanterna, zoom, canviaCamera, llistaCameres, capacitats, get actiu() { return actiu; }, get pausat() { return pausat; } };
})();
