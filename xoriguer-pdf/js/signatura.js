// Signatura (dibuixada, escrita o imatge), inicials, segells i imatges.
import { $, T_, llegeix, desa, dialeg, esc, avis } from './util.js';
import { preparaImatge } from './anotacions.js';
import { triaFitxers } from './plataforma.js';

const COLORS_SIGNA = ['#0B1F66', '#000000', '#1F3BB3', '#B3261E'];
const FONTS_SIGNA = ['"Segoe Script", "Brush Script MT", "Lucida Handwriting", cursive', '"Lucida Handwriting", "Segoe Script", cursive',
  '"Brush Script MT", "Segoe Script", cursive', '"Ink Free", "Segoe Print", "Comic Sans MS", cursive'];

let tipus = 'signatura'; // o 'inicials'
let pestanya = 'dibuixa';
let color = COLORS_SIGNA[0];
let fontTriada = 0;
let traços = []; let actual = null;
let imatgeCarregada = null;

const llenc = () => $('signa-llenc');
const claveDesades = () => (tipus === 'inicials' ? 'inicials' : 'signatures');

export function obreSignatura(t = 'signatura') {
  tipus = t;
  $('signa-titol').textContent = t === 'inicials' ? T_('Les teves inicials') : T_('La teva signatura');
  $('signa-text').placeholder = t === 'inicials' ? T_('Escriu les teves inicials') : T_('Escriu el teu nom');
  neteja(); imatgeCarregada = null; $('signa-previa').hidden = true;
  pintaDesades(); pintaColors(); triaPestanya(pestanya);
  $('dlg-signa').showModal();
}

function pintaDesades() {
  const c = $('signa-desades'); c.innerHTML = '';
  const l = llegeix(claveDesades(), []);
  l.forEach((s, k) => {
    const d = document.createElement('div'); d.className = 'signa-desada';
    d.innerHTML = `<button type="button" style="all:unset;cursor:pointer;height:100%;display:block" title="${esc(T_('Fes servir aquesta'))}"><img src="${esc(s.src)}" alt=""></button><button class="esborra" type="button" title="${esc(T_('Oblida-la'))}">✕</button>`;
    d.firstElementChild.onclick = () => { $('dlg-signa').close(); preparaImatge(s.src, s.ratio, tipus === 'inicials' ? 70 : 160); };
    d.querySelector('.esborra').onclick = () => { l.splice(k, 1); desa(claveDesades(), l); pintaDesades(); };
    c.appendChild(d);
  });
}
function pintaColors() {
  const c = $('signa-colors'); c.innerHTML = '';
  for (const col of COLORS_SIGNA) {
    const b = document.createElement('button'); b.type = 'button';
    b.className = 'color' + (col === color ? ' activa' : ''); b.style.background = col;
    b.onclick = () => { color = col; pintaColors(); redibuixa(); pintaFonts(); };
    c.appendChild(b);
  }
}
function triaPestanya(p) {
  pestanya = p;
  document.querySelectorAll('#signa-tabs [data-st]').forEach((b) => b.classList.toggle('activa', b.dataset.st === p));
  document.querySelectorAll('[data-sp]').forEach((d) => { d.hidden = d.dataset.sp !== p; });
  $('signa-colors').hidden = p === 'imatge';
  if (p === 'escriu') pintaFonts();
}
document.querySelectorAll('#signa-tabs [data-st]').forEach((b) => { b.onclick = () => triaPestanya(b.dataset.st); });

// ---------- dibuixar ----------
function neteja() { traços = []; redibuixa(); }
function redibuixa() {
  const c = llenc(); const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#d9dee6'; ctx.lineWidth = 2; ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.moveTo(60, c.height * 0.75); ctx.lineTo(c.width - 60, c.height * 0.75); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const t of traços) traça(ctx, t);
}
function traça(ctx, t) {
  if (!t.length) return;
  if (t.length === 1) { ctx.beginPath(); ctx.fillStyle = color; ctx.arc(t[0][0], t[0][1], 3, 0, 7); ctx.fill(); return; }
  for (let i = 1; i < t.length; i++) {
    const [x0, y0, p0] = t[i - 1]; const [x1, y1, p1] = t[i];
    ctx.lineWidth = 3 + 5 * ((p0 + p1) / 2);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
}
const pt = (e) => { const c = llenc(); const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height, e.pressure && e.pointerType === 'pen' ? e.pressure : 0.5]; };
llenc().addEventListener('pointerdown', (e) => { e.preventDefault(); llenc().setPointerCapture(e.pointerId); actual = [pt(e)]; traços.push(actual); redibuixa(); });
llenc().addEventListener('pointermove', (e) => {
  if (!actual) return;
  const p = pt(e); const u = actual[actual.length - 1];
  if (Math.hypot(p[0] - u[0], p[1] - u[1]) < 2) return;
  actual.push(p); const ctx = llenc().getContext('2d'); ctx.strokeStyle = color; ctx.lineCap = 'round'; traça(ctx, actual.slice(-2));
});
const fi = () => { actual = null; };
llenc().addEventListener('pointerup', fi); llenc().addEventListener('pointercancel', fi);
$('signa-neteja').onclick = neteja;

// ---------- escriure ----------
function pintaFonts() {
  const c = $('signa-fonts'); c.innerHTML = '';
  const txt = $('signa-text').value || (tipus === 'inicials' ? 'A.B.' : T_('Signatura'));
  FONTS_SIGNA.forEach((f, k) => {
    const b = document.createElement('button'); b.type = 'button';
    b.className = k === fontTriada ? 'activa' : ''; b.style.fontFamily = f; b.style.color = color; b.textContent = txt;
    b.onclick = () => { fontTriada = k; pintaFonts(); };
    c.appendChild(b);
  });
}
$('signa-text').addEventListener('input', pintaFonts);

// ---------- imatge ----------
$('signa-fitxer').addEventListener('change', async (e) => {
  const f = e.target.files[0]; if (!f) return;
  const bmp = await createImageBitmap(f);
  const c = $('signa-previa'); const ctx = c.getContext('2d');
  const s = Math.min(1, 1600 / bmp.width);
  c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  // el fons blanc es torna transparent
  const d = ctx.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) {
    const m = Math.min(d.data[i], d.data[i + 1], d.data[i + 2]);
    if (m > 225) d.data[i + 3] = 0; else if (m > 190) d.data[i + 3] = Math.round(d.data[i + 3] * (225 - m) / 35);
  }
  ctx.putImageData(d, 0, 0);
  c.hidden = false; imatgeCarregada = c;
});

/** Retalla un canvas al contingut (píxels no transparents). */
function retallaCanvas(c, marge = 8) {
  const ctx = c.getContext('2d'); const { width: w, height: h } = c;
  const d = ctx.getImageData(0, 0, w, h).data;
  let x1 = w; let y1 = h; let x2 = -1; let y2 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 10) { if (x < x1) x1 = x; if (x > x2) x2 = x; if (y < y1) y1 = y; if (y > y2) y2 = y; }
  if (x2 < 0) return null;
  x1 = Math.max(0, x1 - marge); y1 = Math.max(0, y1 - marge); x2 = Math.min(w - 1, x2 + marge); y2 = Math.min(h - 1, y2 + marge);
  const o = document.createElement('canvas'); o.width = x2 - x1 + 1; o.height = y2 - y1 + 1;
  o.getContext('2d').drawImage(c, x1, y1, o.width, o.height, 0, 0, o.width, o.height);
  return o;
}

function resultat() {
  if (pestanya === 'dibuixa') {
    if (!traços.length) return null;
    const c = document.createElement('canvas'); c.width = llenc().width; c.height = llenc().height;
    const ctx = c.getContext('2d'); ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    traços.forEach((t) => traça(ctx, t));
    return retallaCanvas(c);
  }
  if (pestanya === 'escriu') {
    const txt = $('signa-text').value.trim(); if (!txt) return null;
    const c = document.createElement('canvas'); c.width = 2400; c.height = 500;
    const ctx = c.getContext('2d'); ctx.fillStyle = color; ctx.textBaseline = 'middle';
    let mida = 220; ctx.font = `${mida}px ${FONTS_SIGNA[fontTriada]}`;
    while (ctx.measureText(txt).width > c.width - 80 && mida > 40) { mida -= 10; ctx.font = `${mida}px ${FONTS_SIGNA[fontTriada]}`; }
    ctx.fillText(txt, 40, c.height / 2);
    return retallaCanvas(c, 12);
  }
  return imatgeCarregada ? retallaCanvas(imatgeCarregada, 4) : null;
}

$('signa-ok').onclick = () => {
  const c = resultat();
  if (!c) { avis(pestanya === 'imatge' ? T_('Tria una imatge.') : pestanya === 'escriu' ? T_('Escriu el nom.') : T_('Primer signa al requadre blanc.')); return; }
  const src = c.toDataURL('image/png'); const ratio = c.width / c.height;
  if ($('signa-desa').checked) {
    const l = llegeix(claveDesades(), []);
    l.unshift({ src, ratio }); desa(claveDesades(), l.slice(0, 6));
  }
  $('dlg-signa').close();
  preparaImatge(src, ratio, tipus === 'inicials' ? 70 : 160);
};
$('signa-cancel').onclick = () => $('dlg-signa').close();
$('signa-tanca').onclick = () => $('dlg-signa').close();

// ---------- segells ----------
const SEGELLS = () => [
  [T_('APROVAT'), '#1E8E3E'], [T_('REBUTJAT'), '#C5221F'], [T_('ESBORRANY'), '#1F3BB3'], [T_('CONFIDENCIAL'), '#C5221F'],
  [T_('REVISAT'), '#1F3BB3'], [T_('REBUT'), '#1E8E3E'], [T_('PAGAT'), '#1E8E3E'], [T_('URGENT'), '#C5221F'],
  [T_('CÒPIA'), '#5F6368'], [T_('FINAL'), '#1F3BB3'], [T_('NO APROVAT'), '#C5221F'], [T_('PER SIGNAR'), '#E37400'],
];
function segell(text, color, ambData) {
  const c = document.createElement('canvas'); const ctx = c.getContext('2d');
  const font = '800 120px "Segoe UI", Arial, sans-serif';
  ctx.font = font;
  const w = Math.max(ctx.measureText(text).width + 120, 520); const h = ambData ? 250 : 190;
  c.width = w; c.height = h;
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 14;
  const r = 34; ctx.beginPath(); ctx.roundRect(10, 10, w - 20, h - 20, r); ctx.stroke();
  ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(26, 26, w - 52, h - 52, r - 12); ctx.stroke();
  ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, ambData ? 104 : h / 2 + 4);
  if (ambData) {
    ctx.font = '600 44px "Segoe UI", Arial, sans-serif';
    ctx.fillText(new Date().toLocaleDateString(window.I18N?.llengua || 'ca', { day: '2-digit', month: '2-digit', year: 'numeric' }), w / 2, 190);
  }
  return c;
}
export async function obreSegells() {
  let ambData = llegeix('segellData', true);
  const v = await dialeg({
    titol: T_('Segell'),
    html: `<label class="check"><input type="checkbox" id="sg-data" ${ambData ? 'checked' : ''}> <span>${T_("Hi posa la data d'avui")}</span></label>
      <div class="segells" id="sg-llista"></div>
      <div class="dues"><label class="camp"><span>${T_('Segell personalitzat')}</span><input id="sg-text" maxlength="30" placeholder="${esc(T_('Escriu el text'))}"></label>
      <label class="camp"><span>${T_('Color')}</span><select id="sg-color"><option value="#C5221F">${T_('Vermell')}</option><option value="#1E8E3E">${T_('Verd')}</option><option value="#1F3BB3">${T_('Blau')}</option><option value="#5F6368">${T_('Gris')}</option></select></label></div>`,
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('Fes servir el personalitzat'), valor: 'pers', primari: true }],
    enObrir: (cos) => {
      const pinta = () => {
        const l = cos.querySelector('#sg-llista'); l.innerHTML = '';
        for (const [t, col] of SEGELLS()) {
          const b = document.createElement('button'); b.type = 'button';
          const c = segell(t, col, ambData);
          b.innerHTML = `<img src="${c.toDataURL()}" alt="${esc(t)}">`;
          b.onclick = () => { $('dlg').close(); preparaImatge(c.toDataURL('image/png'), c.width / c.height, ambData ? 150 : 140); };
          l.appendChild(b);
        }
      };
      cos.querySelector('#sg-data').onchange = (e) => { ambData = e.target.checked; desa('segellData', ambData); pinta(); };
      pinta();
    },
  });
  if (v === 'pers') {
    const t = document.getElementById('sg-text').value.trim().toUpperCase();
    if (!t) { avis(T_('Escriu el text del segell.')); return; }
    const c = segell(t, document.getElementById('sg-color').value, ambData);
    preparaImatge(c.toDataURL('image/png'), c.width / c.height, 150);
  }
}

// ---------- imatge ----------
export async function insereixImatge() {
  const fs = await triaFitxers({ accept: 'image/*', imatges: true });
  const f = fs[0]; if (!f) return;
  try {
    const bmp = await createImageBitmap(new Blob([f.dades], { type: f.tipus || 'image/png' }));
    const s = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    const ctx = c.getContext('2d'); ctx.drawImage(bmp, 0, 0, c.width, c.height);
    const jpeg = /jpe?g/i.test(f.tipus || f.nom);
    const src = c.toDataURL(jpeg ? 'image/jpeg' : 'image/png', 0.9);
    preparaImatge(src, c.width / c.height, 220);
  } catch { avis(T_('Aquesta imatge no es pot llegir.')); }
}
