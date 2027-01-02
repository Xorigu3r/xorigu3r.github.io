// Textures dibuixades (fusta, marbre i pissarra): cap imatge de fora. Colors de tauler i de peces.
export const TEMES = {
  fusta: { nom: 'Fusta', clar: ['#E3BE8A', '#B98A52'], fosc: ['#8A5632', '#553019'], marc: ['#6B4024', '#432512'], lletra: '#EBCFA2', mena: 'fusta', brill: .42 },
  marbre: { nom: 'Marbre', clar: ['#EFEAE0', '#C9C1B2'], fosc: ['#5F7F72', '#3B5A50'], marc: ['#7A6A5A', '#54483E'], lletra: '#F3EBDD', mena: 'marbre', brill: .2 },
  pissarra: { nom: 'Pissarra', clar: ['#D9D3C6', '#B4AD9F'], fosc: ['#53698C', '#3C4F6E'], marc: ['#34445E', '#27354A'], lletra: '#F6EFE2', mena: 'marbre', brill: .5 },
};
export const PECES = {
  classic: { nom: 'Boix i banús', b: '#EBCB97', n: '#4A3026', bf: '#B98F56', nf: '#23150F' },
  vermell: { nom: 'Boix i vermell', b: '#F0D6A8', n: '#9C2F20', bf: '#B98F56', nf: '#5A130C' },
  blau: { nom: 'Crema i blau', b: '#F3EBDC', n: '#34517F', bf: '#BDB19A', nf: '#1D2F4F' },
};
const atzar = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mescla = (a, b, t) => `rgb(${rgb(a).map((x, i) => Math.round(x + (rgb(b)[i] - x) * t)).join()})`;

export function llenc(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
/** Un tros de material de w × h; la veta va al llarg de x. */
export function material(w, h, [clar, fosc], mena, llavor = 1) {
  const c = llenc(w, h), g = c.getContext('2d'), r = atzar(llavor * 7919 + 13);
  g.fillStyle = mescla(clar, fosc, .28); g.fillRect(0, 0, w, h);
  if (mena === 'fusta') {
    const f1 = 1 + r() * 2, f2 = 3 + r() * 3, a1 = r() * 6, a2 = r() * 6;
    for (let y = -20; y < h + 20; y += 1.1) {
      const k = .5 + .5 * Math.sin(y / h * 26 + 3 * Math.sin(y / h * 7 + a1)), o = r();
      g.strokeStyle = o > .35 ? mescla(clar, fosc, k) : fosc; g.globalAlpha = .1 + r() * .3; g.lineWidth = .5 + r() * 1.7;
      g.beginPath();
      for (let x = 0; x <= w; x += w / 24) { const yy = y + Math.sin(x / w * f1 + a1) * h * .035 + Math.sin(x / w * f2 + a2) * h * .012; if (x) g.lineTo(x, yy); else g.moveTo(x, yy); }
      g.stroke();
    }
    g.globalAlpha = .22; g.strokeStyle = fosc; g.lineWidth = .8;   // porus
    for (let i = 0; i < w * h / 900; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4 + r() * 12, y + r() - .5); g.stroke(); }
  } else {
    for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, q = (.1 + r() * .3) * w, d = g.createRadialGradient(x, y, 0, x, y, q); d.addColorStop(0, r() > .5 ? clar : fosc); d.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = .16; g.fillStyle = d; g.fillRect(0, 0, w, h); }
    for (let i = 0; i < 9; i++) {
      g.globalAlpha = .1 + r() * .25; g.strokeStyle = r() > .4 ? clar : fosc; g.lineWidth = .6 + r() * 2;
      let x = r() * w, y = r() * h, an = r() * 6.28; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 40; k++) { an += (r() - .5) * .7; x += Math.cos(an) * w * .035; y += Math.sin(an) * h * .035; g.lineTo(x, y); } g.stroke();
    }
  }
  g.globalAlpha = 1; return c;
}
export const MARC = .5;   // amplada del marc, en caselles
/** Tauler vist des de dalt (amb el marc i les coordenades), blanques a baix. */
export function dibuixaTauler(n, fosca, tema, etiquetes, px = 1280) {
  const T = TEMES[tema] || TEMES.fusta, c = llenc(px, px), g = c.getContext('2d'), tot = n + 2 * MARC, u = px / tot, m = MARC * u, r = atzar(99);
  const marc = material(px, Math.ceil(m) + 2, T.marc, T.mena, 5);
  for (let k = 0; k < 4; k++) {   // quatre llistons a biaix
    g.save(); g.translate(px / 2, px / 2); g.rotate(k * Math.PI / 2); g.translate(-px / 2, -px / 2);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(px, 0); g.lineTo(px - m, m); g.lineTo(m, m); g.closePath(); g.clip(); g.drawImage(marc, 0, 0); g.restore();
  }
  const mc = material(1024, 1024, T.clar, T.mena, 21), mf = material(1024, 1024, T.fosc, T.mena, 22), q = 1024 - Math.ceil(u);
  for (let f = 0; f < n; f++) for (let k = 0; k < n; k++) {
    const x = m + k * u, y = m + (n - 1 - f) * u, dk = fosca(f * n + k);
    g.drawImage(dk ? mf : mc, r() * q, r() * q, u, u, x, y, u + .5, u + .5);
    g.fillStyle = r() > .5 ? '#fff' : '#201008'; g.globalAlpha = r() * .06; g.fillRect(x, y, u + .5, u + .5); g.globalAlpha = 1;
  }
  g.strokeStyle = T.lletra; g.globalAlpha = .75; g.lineWidth = px / 420; g.strokeRect(m - px / 200, m - px / 200, px - 2 * m + px / 100, px - 2 * m + px / 100); g.globalAlpha = 1;
  g.fillStyle = T.lletra; g.font = `700 ${Math.round(m * .5)}px Montserrat, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (etiquetes) for (let i = 0; i < n; i++) {
    const p = m + (i + .5) * u, l = 'abcdefghij'[i];
    for (const [t, x, y, a] of [[l, p, px - m * .46, 0], [l, p, m * .46, Math.PI], [i + 1, m * .46, px - p, 0], [i + 1, px - m * .46, px - p, Math.PI]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillText(t, 0, 0); g.restore(); }
  }
  return c;
}
