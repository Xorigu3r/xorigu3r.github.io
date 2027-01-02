// Sons fets al moment (sense fitxers): cop de fusta, captura, rellotge i final.
let C = null; export const so = { on: true, vibra: true };
const ctx = () => { try { C ||= new (window.AudioContext || window.webkitAudioContext)(); if (C.state === 'suspended') C.resume(); return C; } catch { return null; } };
export const desperta = () => { if (so.on) ctx(); };
function cop(t, f, v, d = .09) {
  const c = ctx(); if (!c) return; const n = c.createBufferSource(), b = c.createBuffer(1, c.sampleRate * d, c.sampleRate), x = b.getChannelData(0);
  for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.exp(-i / x.length * 9);
  n.buffer = b; const q = c.createBiquadFilter(); q.type = 'bandpass'; q.frequency.value = f; q.Q.value = 2.2; const g = c.createGain(); g.gain.value = v * 3; n.connect(q).connect(g).connect(c.destination); n.start(t);
  const o = c.createOscillator(), h = c.createGain(); o.frequency.setValueAtTime(f * .42, t); o.frequency.exponentialRampToValueAtTime(f * .22, t + d); h.gain.setValueAtTime(v * .7, t); h.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(h).connect(c.destination); o.start(t); o.stop(t + d);
}
function nota(t, f, d, v = .12) { const c = ctx(); if (!c) return; const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(c.destination); o.start(t); o.stop(t + d); }
export function sona(q) {
  if (so.vibra && navigator.vibrate) { try { navigator.vibrate({ mou: 12, mata: [16, 30, 16], escac: [25, 40, 25], guanya: [40, 60, 40, 60, 90], perd: 150 }[q] || 0); } catch { /* no en té */ } }
  if (!so.on) return; const c = ctx(); if (!c) return; const t = c.currentTime + .005, k = .94 + Math.random() * .12;
  if (q === 'mou') cop(t, 760 * k, .5); else if (q === 'mata') { cop(t, 1150 * k, .45, .06); cop(t + .055, 640 * k, .6); }
  else if (q === 'escac') { nota(t + .05, 660, .16); nota(t + .15, 880, .22); } else if (q === 'tic') cop(t, 2300, .16, .03); else if (q === 'boto') cop(t, 420, .4, .06);
  else if (q === 'guanya') [523, 659, 784, 1047].forEach((f, i) => nota(t + i * .12, f, .4)); else if (q === 'perd') [440, 370, 294].forEach((f, i) => nota(t + i * .17, f, .4)); else if (q === 'taules') [523, 523].forEach((f, i) => nota(t + i * .2, f, .3)); else if (q === 'avis') nota(t, 740, .25);
}
