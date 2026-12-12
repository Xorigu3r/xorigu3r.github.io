// XORIGUER ESCÀNER · interfície: escanejar (càmera, imatges, pantalla, lector USB), crear, historial, ajustos, Quant a i actualitzacions.
'use strict';
(function () {
const VERSIO = '1.0.10';
const XE = window.XE;
const T = window.T;
const C = XE.contingut;
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const CAP = window.Capacitor;
const ANDROID = !!(CAP && CAP.isNativePlatform && CAP.isNativePlatform());
const ESCRIPTORI = !!window.xeEscriptori;
const L = window.I18N.L;

function el(tag, at, ...fills) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(at || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'text') e.textContent = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on')) e[k] = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const f of fills.flat()) if (f !== null && f !== undefined && f !== false) e.append(f.nodeType ? f : String(f));
  return e;
}
let tAvis = 0;
function avis(text, ms = 2200) {
  const a = $('#avis');
  a.textContent = text; a.hidden = false;
  clearTimeout(tAvis); tAvis = setTimeout(() => { a.hidden = true; }, ms);
}
async function copia(text, quin) {
  try { await navigator.clipboard.writeText(text); }
  catch (e) {
    const t = el('textarea', { style: { position: 'fixed', opacity: '0' } }); t.value = text; document.body.append(t); t.select();
    try { document.execCommand('copy'); } catch (e2) { /* res */ } t.remove();
  }
  avis(quin ? T('Copiat: {q}', { q: quin }) : T('Copiat'));
}
function baixa(blob, nom) {
  const u = URL.createObjectURL(blob);
  const a = el('a', { href: u, download: nom });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 30000);
}
function obre(url) {
  // l'adreça pot venir d'un codi llegit o de la xarxa: només web, correu, telèfon i SMS (mai javascript:, data:, file:...)
  url = String(url || '');
  if (!/^(https?:\/\/|mailto:|tel:|sms:)/i.test(url)) return;
  if (ESCRIPTORI) { window.xeEscriptori.obre(url); return; }
  if (ANDROID) { location.href = url; return; }
  if (/^https?:/i.test(url)) window.open(url, '_blank', 'noopener');
  else location.href = url;
}
const potCompartir = () => !!navigator.share && !ESCRIPTORI;
async function comparteix(d) {
  try { await navigator.share(d); } catch (e) { if (e && e.name !== 'AbortError' && d.text) copia(d.text); }
}
const dataHora = t => new Date(t).toLocaleString(L, { dateStyle: 'medium', timeStyle: 'short' });
const csvCel = s => '"' + String(s ?? '').replace(/"/g, '""') + '"';
const ara = () => new Date().toISOString().slice(0, 16).replace('T', '_').replace(':', '-');

// ------------------------------------------------------------------ dades
const CLAU_AJ = 'xoriguer-escaner-ajustos', CLAU_H = 'xoriguer-escaner-historial';
const AJ_DEF = { so: true, vibra: true, copia: false, obre: false, producte: true, desa: true, duplicats: true, espera: '1500',
  requadre: false, fort: true, invers: true, engega: false, resolucio: '1080', formats: [], continu: false, multi: false, cameraId: '', versioAmagada: '' };
let AJ = { ...AJ_DEF };
let H = [];
try { AJ = { ...AJ_DEF, ...JSON.parse(localStorage.getItem(CLAU_AJ) || '{}') }; } catch (e) { /* res */ }
try { H = JSON.parse(localStorage.getItem(CLAU_H) || '[]'); } catch (e) { H = []; }
const desaAj = () => { try { localStorage.setItem(CLAU_AJ, JSON.stringify(AJ)); } catch (e) { /* res */ } };
let tDesaH = 0;
function desaH() {
  clearTimeout(tDesaH);
  tDesaH = setTimeout(() => {
    try { localStorage.setItem(CLAU_H, JSON.stringify(H)); }
    catch (e) { H = H.slice(0, Math.floor(H.length * 0.8)); try { localStorage.setItem(CLAU_H, JSON.stringify(H)); } catch (e2) { /* res */ } }
  }, 150);
}
const nouId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// imatges de les lectures (IndexedDB, només les 300 últimes)
const IDB = (() => {
  let db = null;
  const obre = () => db || (db = new Promise((ok, ko) => {
    const r = indexedDB.open('xoriguer-escaner', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('imatges');
    r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
  }));
  const tx = async (m, fn) => { const d = await obre(); return new Promise((ok, ko) => { const t = d.transaction('imatges', m); const r = fn(t.objectStore('imatges')); t.oncomplete = () => ok(r && r.result); t.onerror = () => ko(t.error); }); };
  return {
    posa: (k, v) => tx('readwrite', s => s.put(v, k)).catch(() => {}),
    agafa: k => tx('readonly', s => s.get(k)).catch(() => null),
    treu: k => tx('readwrite', s => s.delete(k)).catch(() => {}),
    buida: () => tx('readwrite', s => s.clear()).catch(() => {}),
  };
})();

// ------------------------------------------------------------------ pestanyes
function mostra(v) {
  $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  $$('.vista').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
  if (v !== 'escaneja' && XE.escaner.actiu) aturaCamera();
  if (v === 'historial') pintaHistorial();
  if (v === 'crea') refesCodi();
  window.scrollTo(0, 0);
}
$('#nav').onclick = e => { const b = e.target.closest('button'); if (b) mostra(b.dataset.v); };

// ------------------------------------------------------------------ so i vibració
let audio = null;
function xiulet(freq = 1760, dur = 0.12, retard = 0) {
  if (!AJ.so) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    const t0 = audio.currentTime + retard;
    o.type = freq < 600 ? 'square' : 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(freq < 600 ? 0.12 : 0.25, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(audio.destination); o.start(t0); o.stop(t0 + dur + 0.01);
  } catch (e) { /* res */ }
}
// so d'error (codi que no és a la llista): dos tons greus
function xiuletNo() { xiulet(330, 0.18); xiulet(260, 0.22, 0.2); if (AJ.vibra && navigator.vibrate) navigator.vibrate([80, 60, 160]); }
function avisLectura() {
  xiulet();
  if (AJ.vibra && navigator.vibrate) navigator.vibrate(70);
  const f = $('#flaix'); f.classList.add('on'); requestAnimationFrame(() => requestAnimationFrame(() => f.classList.remove('on')));
}

// ------------------------------------------------------------------ càmera
const visor = $('#visor');
function formatsLectura() { return AJ.formats && AJ.formats.length ? AJ.formats : []; }
const opcionsEscaner = () => ({ formats: formatsLectura(), fort: AJ.fort, invers: AJ.invers, multi: AJ.multi, requadre: AJ.requadre, resolucio: AJ.resolucio });

async function engegaCamera() {
  $('#visor-error').hidden = true;
  $('#b-engega').disabled = true;
  try {
    const cap = await XE.escaner.engega({ video: $('#video'), capa: $('#capa'), mira: $('#mira'), opcions: opcionsEscaner, enLlegir: llegit });
    visor.classList.add('viu'); visor.classList.remove('pausa');
    $('#visor-repos').hidden = true; $('#visor-barra').hidden = false;
    posaCapacitats(cap);
  } catch (e) {
    const m = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? T('No hi ha permís per fer servir la càmera. Dona-li permís a la configuració i torna-ho a provar.')
      : e && e.name === 'NotFoundError' ? T('No s\'ha trobat cap càmera. Pots llegir codis des d\'una imatge, de la pantalla o amb un lector USB.')
        : e && e.message === 'sense-camera' ? T('Aquest navegador no deixa fer servir la càmera (cal https).')
          : T('No s\'ha pogut engegar la càmera: {e}', { e: (e && (e.message || e.name)) || '' });
    $('#visor-error').textContent = m; $('#visor-error').hidden = false;
  }
  $('#b-engega').disabled = false;
}
function posaCapacitats(cap) {
  $('#b-llanterna').hidden = !cap.llanterna; $('#b-llanterna').classList.remove('on');
  $('#b-gira').hidden = cap.cameres.length < 2;
  const z = $('#visor-zoom');
  if (cap.zoom && cap.zoom.max > cap.zoom.min) {
    z.hidden = false; const r = $('#zoom');
    r.min = cap.zoom.min; r.max = Math.min(cap.zoom.max, 10); r.step = cap.zoom.pas; r.value = cap.zoom.ara;
  } else z.hidden = true;
  const s = $('#tria-camera');
  if (cap.cameres.length > 1) {
    s.hidden = false;
    s.replaceChildren(...cap.cameres.map((c, i) => el('option', { value: c.deviceId, 'data-no-t': '', selected: c.deviceId === cap.cameraId }, c.label || T('Càmera {n}', { n: i + 1 }))));
  } else s.hidden = true;
  AJ.cameraId = cap.cameraId; desaAj();
}
function aturaCamera() {
  XE.escaner.atura();
  visor.classList.remove('viu', 'pausa');
  $('#visor-repos').hidden = false; $('#visor-barra').hidden = true; $('#visor-zoom').hidden = true;
  $('#b-pausa').textContent = '⏸';
}
function pausaCamera(p) {
  XE.escaner.pausa(p);
  visor.classList.toggle('pausa', p);
  $('#b-pausa').textContent = p ? '▶' : '⏸';
  $('#b-pausa').title = p ? T('Continua') : T('Pausa');
}
$('#b-engega').onclick = engegaCamera;
$('#b-atura').onclick = aturaCamera;
$('#b-pausa').onclick = () => pausaCamera(!XE.escaner.pausat);
$('#b-gira').onclick = async () => { try { posaCapacitats(await XE.escaner.canviaCamera()); } catch (e) { avis(T('No s\'ha pogut canviar de càmera')); } };
$('#tria-camera').onchange = async e => { try { posaCapacitats(await XE.escaner.canviaCamera(e.target.value)); } catch (er) { /* res */ } };
$('#b-llanterna').onclick = async () => {
  const b = $('#b-llanterna'); const on = !b.classList.contains('on');
  if (await XE.escaner.llanterna(on)) b.classList.toggle('on', on); else avis(T('Aquesta càmera no té llanterna'));
};
$('#zoom').oninput = e => XE.escaner.zoom(e.target.value);
$('#mode-continu').checked = AJ.continu;
$('#mode-multi').checked = AJ.multi;
$('#mode-continu').onchange = e => { AJ.continu = e.target.checked; desaAj(); $('#sessio').hidden = !AJ.continu && !sessio.length; if (AJ.continu && XE.escaner.pausat) pausaCamera(false); };
$('#mode-multi').onchange = e => { AJ.multi = e.target.checked; desaAj(); };

// ------------------------------------------------------------------ lectures
let darrer = { text: '', t: 0 };
const sessio = []; // [{text, format, n, t}]

function llegit(res, info) {
  const ara_ = Date.now();
  const espera = AJ.continu ? Math.max(+AJ.espera, 600) : 0;
  const nous = res.filter(r => !(AJ.continu && r.text === darrer.text && ara_ - darrer.t < Math.max(espera, 2000)));
  if (!nous.length) return;
  if (AJ.continu && ara_ - darrer.t < Math.min(espera, 700)) return;
  darrer = { text: nous[nous.length - 1].text, t: ara_ };
  avisLectura();
  if (!AJ.continu) pausaCamera(true);
  processa(nous, info);
}

function processa(res, info = {}) {
  const entrades = res.map(r => desaLectura(r, info));
  comprovaLlista(entrades);
  if (AJ.continu && info.origen === 'camera') {
    for (const e of entrades) afegeixSessio(e);
    mostraResultats(entrades.slice(-1), { compacte: true });
  } else {
    mostraResultats(entrades);
  }
  const p = entrades[0];
  if (AJ.copia && p) copia(p.text);
  if (AJ.obre && p && entrades.length === 1) {
    const a = C.analitza(p.text, p.format);
    if (a.tipus === 'url' && a.avis && a.avis.nivell === 'ok') obre(a.dades.url);
  }
}

function desaLectura(r, info) {
  const e = desaLectura0(r, info);
  if (r.imatge) desaImatge(e, r.imatge, r.position);
  return e;
}
function desaLectura0(r, info) {
  const e = {
    id: nouId(), text: r.text, format: r.format || '', t: Date.now(), origen: info.origen || 'camera',
    ec: r.ecLevel || '', versio: r.version || '', sid: r.symbologyIdentifier || '', ct: r.contentType || '',
    orient: r.orientation || 0, inv: !!r.isInverted, mirall: !!r.isMirrored, bytes: r.bytes ? hex(r.bytes) : '',
    seq: r.sequenceSize > 0 ? `${r.sequenceIndex + 1}/${r.sequenceSize}` : '', cops: 1, fav: false, nota: '', pag: r.pagina ? (r.fitxer ? r.fitxer + ' · ' : '') + r.pagina : '',
  };
  if (!AJ.desa) { e.temporal = true; return e; }
  if (AJ.duplicats && H[0] && H[0].text === e.text && H[0].format === e.format) {
    H[0].cops = (H[0].cops || 1) + 1; H[0].t = e.t; desaH(); return H[0];
  }
  H.unshift(e);
  if (H.length > 10000) H.length = 10000;
  desaH();
  if (info.fotograma && !AJ.continu) {
    const img = info.fotograma();
    IDB.posa(e.id, img);
    e.foto = true;
    const vella = H[300];
    if (vella && vella.foto) { IDB.treu(vella.id); vella.foto = false; }
  }
  return e;
}
// imatge d'on s'ha llegit el codi (fitxer, enganxada, pantalla) i on era el codi dins seu (caixa en fraccions 0–1):
// a memòria per a aquesta sessió i, si es desa l'historial, a IndexedDB (reduïda a 1600 px) com les fotos de la càmera
const IMATGES = new Map();
function desaImatge(e, img, pos) {
  // es posa a memòria de seguida (la fitxa es dibuixa abans que acabi de desar-se); la caixa arriba quan se sap la mida
  const m = { img, caixa: null };
  delete e.textFoto;   // foto nova: el text s'ha de tornar a llegir
  m.llest = desaImatge2(e, img, pos, m);
  IMATGES.set(e.id, m);
}
async function desaImatge2(e, img, pos, m) {
  try {
    const b = await createImageBitmap(img);
    let caixa = null;
    if (pos && pos.topLeft) {
      const xs = [pos.topLeft.x, pos.topRight.x, pos.bottomLeft.x, pos.bottomRight.x], ys = [pos.topLeft.y, pos.topRight.y, pos.bottomLeft.y, pos.bottomRight.y];
      caixa = { x0: Math.min(...xs) / b.width, x1: Math.max(...xs) / b.width, y0: Math.min(...ys) / b.height, y1: Math.max(...ys) / b.height };
    }
    m.caixa = caixa;
    e.caixa = caixa;
    if (e.temporal || !AJ.desa) return;
    const k = Math.min(1, 1600 / Math.max(b.width, b.height));
    const c = document.createElement('canvas');
    c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
    await IDB.posa(e.id, c.toDataURL('image/jpeg', 0.85));
    e.foto = true;
    const vella = H[300];
    if (vella && vella.foto && vella.id !== e.id) { IDB.treu(vella.id); vella.foto = false; }
    desaH();
  } catch (err) { console.warn(err); }
}
// el text imprès al costat del codi (OCR): { text, inici } o null; es desa a e.textFoto perquè no calgui tornar-lo a llegir
async function textDeLaFoto(e) {
  if (e.textFoto !== undefined) return e.textFoto;
  const m = IMATGES.get(e.id);
  if (m) await m.llest;
  const img = m ? m.img : (e.foto ? await IDB.agafa(e.id) : null);
  if (!img) return null;
  const t = XE.ocr.textSobre(e.text, await XE.ocr.trossos(img, m ? m.caixa : e.caixa));
  e.textFoto = t;
  if (!e.temporal) desaH();
  return t;
}
function hex(b) { let s = ''; for (let i = 0; i < Math.min(b.length, 2048); i++) s += b[i].toString(16).padStart(2, '0') + ' '; return s.trim(); }

function mostraResultats(entrades, o = {}) {
  const r = $('#resultat');
  r.className = '';
  r.replaceChildren(...entrades.map(e => fitxa(e, { compacte: o.compacte, desDeEscaner: true })));
  if (window.innerWidth < 900 && !o.compacte) r.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// llista de la sessió (mode continu / inventari): quantitat editable, ubicació i nota; es desa (no es perd si es tanca l'app)
const CLAU_S = 'xoriguer-escaner-sessio';
try { sessio.push(...JSON.parse(localStorage.getItem(CLAU_S) || '[]')); } catch (e) { /* res */ }
const desaSessio = () => { try { localStorage.setItem(CLAU_S, JSON.stringify(sessio)); } catch (e) { /* res */ } };
let ubicacio = '';
try { ubicacio = localStorage.getItem('xoriguer-escaner-ubicacio') || ''; } catch (e) { /* res */ }
$('#sessio-ubic').value = ubicacio;
$('#sessio-ubic').oninput = e => { ubicacio = e.target.value.trim(); try { localStorage.setItem('xoriguer-escaner-ubicacio', ubicacio); } catch (er) { /* res */ } };
const totalSessio = () => sessio.reduce((a, s) => a + (+s.n || 0), 0);
function afegeixSessio(e) {
  const s = sessio.find(x => x.text === e.text && x.format === e.format && (x.ubic || '') === ubicacio);
  if (s) { s.n++; s.t = Date.now(); sessio.splice(sessio.indexOf(s), 1); sessio.unshift(s); }
  else sessio.unshift({ text: e.text, format: e.format, n: 1, t: Date.now(), id: e.id, ubic: ubicacio, nota: '' });
  pintaSessio();
}
function pintaSessio() {
  desaSessio();
  $('#sessio').hidden = !AJ.continu && !sessio.length;
  $('#sessio-n').textContent = totalSessio();
  $('#sessio-llista').replaceChildren(...sessio.map(s => {
    const a = C.analitza(s.text, s.format);
    const q = el('input', { type: 'number', min: '0', step: 'any', value: s.n, title: T('Quantitat'), 'aria-label': T('Quantitat') });
    q.onchange = () => {
      const v = parseFloat(String(q.value).replace(',', '.'));
      s.n = isNaN(v) ? 0 : v;
      if (s.n <= 0) { sessio.splice(sessio.indexOf(s), 1); pintaSessio(); } else { desaSessio(); $('#sessio-n').textContent = totalSessio(); }
    };
    const ub = el('input', { placeholder: T('📍 Ubicació'), value: s.ubic || '' });
    ub.onchange = () => { s.ubic = ub.value.trim(); desaSessio(); };
    const nt = el('input', { placeholder: T('📝 Nota'), value: s.nota || '' });
    nt.onchange = () => { s.nota = nt.value; desaSessio(); };
    const prod = H.find(h => h.id === s.id)?.prod;
    return el('div', { class: 'lc' },
      el('span', { class: 'ic' }, a.icona),
      el('div', { class: 'txt', onclick: () => obreDetall(H.find(h => h.id === s.id) || { ...s, id: s.id || nouId(), temporal: true }) },
        el('b', { 'data-no-t': '' }, s.text), el('small', { 'data-no-t': '' }, [prod?.nom, XE.motor.nomFormat(s.format), a.nomTipus].filter(Boolean).join(' · '))),
      el('div', { class: 'compte' },
        el('button', { title: T('Treu-ne un'), onclick: () => { s.n--; if (s.n <= 0) sessio.splice(sessio.indexOf(s), 1); pintaSessio(); } }, '−'),
        q,
        el('button', { title: T('Afegeix-ne un'), onclick: () => { s.n++; pintaSessio(); } }, '+')),
      el('div', { class: 'extra', style: { flexBasis: '100%' } }, ub, nt));
  }));
}
$('#sessio-csv').onclick = () => {
  const l = [[T('Codi'), T('Producte'), T('Format'), T('Quantitat'), T('Ubicació'), T('Nota'), T('Hora')].map(csvCel).join(';')];
  for (const s of [...sessio].reverse()) {
    const p = H.find(h => h.id === s.id)?.prod;
    l.push([s.text, p ? [p.nom, p.marca].filter(Boolean).join(' · ') : '', XE.motor.nomFormat(s.format), String(s.n).replace('.', ','), s.ubic || '', s.nota || '', dataHora(s.t)].map(csvCel).join(';'));
  }
  baixa(new Blob(['﻿' + l.join('\r\n')], { type: 'text/csv' }), `inventari_${ara()}.csv`);
};
$('#sessio-copia').onclick = () => copia([...sessio].reverse().map(s => [s.text, s.n, s.ubic || ''].join('\t').replace(/\t+$/, '')).join('\n'));
$('#sessio-buida').onclick = () => { if (confirm(T('Vols buidar la llista d\'aquesta sessió? (L\'historial no es toca.)'))) { sessio.length = 0; pintaSessio(); } };

// ------------------------------------------------------------------ comprovar amb una llista (Excel, CSV o text)
// LL = { nom, codis: [{c: codi, n: nom}], trobats: {codiNormalitzat: vegades}, fora: [codis llegits que no hi són] }
const CLAU_LL = 'xoriguer-escaner-llista';
let LL = null;
try { LL = JSON.parse(localStorage.getItem(CLAU_LL) || 'null'); } catch (e) { LL = null; }
const desaLL = () => { try { if (LL) localStorage.setItem(CLAU_LL, JSON.stringify(LL)); else localStorage.removeItem(CLAU_LL); } catch (e) { /* res */ } };
const normalitza = t => { const x = String(t || '').trim(); return /^\d+$/.test(x) ? x.replace(/^0+(?=\d)/, '') : x.toUpperCase(); };
let veredicte = null;
function comprovaLlista(entrades) {
  if (!LL) return;
  for (const e of entrades) {
    const k = normalitza(e.text);
    const it = LL.codis.find(x => normalitza(x.c) === k);
    if (it) {
      const ja = LL.trobats[k] || 0;
      LL.trobats[k] = ja + 1;
      veredicte = { tipus: ja ? 'rep' : 'si', text: e.text, nom: it.n, cops: ja + 1 };
    } else {
      if (!LL.fora.includes(e.text)) LL.fora.push(e.text);
      veredicte = { tipus: 'no', text: e.text };
      xiuletNo();
    }
  }
  desaLL(); pintaLlista();
}
function pintaLlista() {
  const c = $('#llista-comp');
  c.hidden = !LL;
  if (!LL) return;
  const total = LL.codis.length, fets = LL.codis.filter(x => LL.trobats[normalitza(x.c)]).length;
  const vd = veredicte ? el('div', { class: 'veredicte ' + veredicte.tipus },
    el('span', { class: 'gros' }, { si: '✅', no: '❌', rep: '🔁' }[veredicte.tipus]),
    el('div', {}, { si: T('És a la llista'), no: T('No és a la llista'), rep: T('Ja l\'havies llegit ({n} vegades)', { n: veredicte.cops }) }[veredicte.tipus],
      el('small', { 'data-no-t': '' }, [veredicte.nom, veredicte.text].filter(Boolean).join(' · ')))) : null;
  c.replaceChildren(
    el('div', { class: 'lcomp-cap' }, el('h3', {}, '✅ ' + T('Comprovació')), el('span', { class: 'etq t', 'data-no-t': '' }, LL.nom),
      el('div', { class: 'fila-dreta' },
        el('button', { class: 'b sec petit', onclick: veureLlista }, T('📋 Detall')),
        el('button', { class: 'b sec petit', onclick: exportaLlista }, T('⬇️ CSV')),
        el('button', { class: 'b sec petit', title: T('Tanca la llista'), onclick: () => { if (confirm(T('Vols tancar aquesta llista? Es perdrà el recompte.'))) { LL = null; veredicte = null; desaLL(); pintaLlista(); } } }, '✕'))),
    el('div', { class: 'barra-prog' }, el('i', { style: { width: (total ? fets / total * 100 : 0) + '%' } })),
    el('p', { class: 'progres' }, T('{a} de {b} trobats', { a: fets, b: total }) + ' · ' + T('falten {n}', { n: total - fets }) + (LL.fora.length ? ' · ' + T('{n} que no hi són', { n: LL.fora.length }) : '')),
    vd);
}
function veureLlista() {
  const falten = LL.codis.filter(x => !LL.trobats[normalitza(x.c)]);
  const fets = LL.codis.filter(x => LL.trobats[normalitza(x.c)]);
  const fila = (x, extra) => el('tr', {}, el('td', {}, x.c), el('td', {}, x.n || ''), el('td', {}, extra));
  const taula = files => el('div', { class: 'taula-prev', 'data-no-t': '' }, el('table', {}, el('tbody', {}, files)));
  obreModal(el('div', {}, el('h2', { 'data-no-t': '' }, '📋 ' + LL.nom),
    el('h3', {}, T('❌ Falten ({n})', { n: falten.length })), falten.length ? taula(falten.map(x => fila(x, ''))) : el('p', { class: 'ajuda' }, T('No en falta cap. 🎉')),
    el('h3', {}, T('✅ Trobats ({n})', { n: fets.length })), fets.length ? taula(fets.map(x => fila(x, '×' + LL.trobats[normalitza(x.c)]))) : el('p', { class: 'ajuda' }, '—'),
    LL.fora.length ? el('h3', {}, T('⚠️ Llegits que no són a la llista ({n})', { n: LL.fora.length })) : null,
    LL.fora.length ? taula(LL.fora.map(t => el('tr', {}, el('td', {}, t)))) : null,
    el('div', { class: 'botons' }, el('button', { class: 'b', onclick: exportaLlista }, T('⬇️ Exporta el resultat (CSV)')),
      el('button', { class: 'b sec', onclick: () => { LL.trobats = {}; LL.fora = []; veredicte = null; desaLL(); pintaLlista(); tancaModal(); } }, T('↺ Torna a començar')))));
}
function exportaLlista() {
  const l = [[T('Codi'), T('Nom'), T('Estat'), T('Vegades')].map(csvCel).join(';')];
  for (const x of LL.codis) { const v = LL.trobats[normalitza(x.c)] || 0; l.push([x.c, x.n || '', v ? T('Trobat') : T('Falta'), v].map(csvCel).join(';')); }
  for (const t of LL.fora) l.push([t, '', T('No és a la llista'), 1].map(csvCel).join(';'));
  baixa(new Blob(['﻿' + l.join('\r\n')], { type: 'text/csv' }), `comprovacio_${ara()}.csv`);
}
// finestra per triar un Excel/CSV i quines columnes fer servir -> fet([{c, n}], nomFitxer)
function triaTaula({ titol, ajuda, boto, fet }) {
  let files = [], nomFitxer = '';
  const zona = el('div', {});
  const enganxa = el('textarea', { rows: 4, placeholder: T('…o enganxa aquí la llista (un codi per línia, o copiat de l\'Excel)') });
  const entra = el('input', { type: 'file', accept: '.xlsx,.csv,.txt,.tsv,text/csv,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', hidden: true });
  const pinta = () => {
    if (!files.length) { zona.replaceChildren(); return; }
    const ncol = Math.max(...files.map(f => f.length));
    const lletra = i => String.fromCharCode(65 + (i % 26));
    const opcions = (sel, buida) => [buida ? el('option', { value: '-1' }, T('(cap)')) : null,
      ...Array.from({ length: ncol }, (_, i) => el('option', { value: i, selected: i === sel, 'data-no-t': '' }, lletra(i) + ' · ' + String(files[0][i] ?? '').slice(0, 30)))];
    // la columna del codi: la que té més xifres
    // (o la que es diu «Codi», «EAN», «SKU»…); la del nom, la que es diu «Nom», «Producte»…
    const TITOL_CODI = /^\s*(codi|code|c[oó]digo|ean|gtin|upc|sku|ref|barcode|isbn|n[uú]m)/i;
    const TITOL_NOM = /^\s*(nom|name|nombre|producte|product|producto|article|art[ií]culo|descrip|d[eé]sign|libell)/i;
    const puntua = i => files.slice(0, 50).filter(f => /^\s*\d{6,}\s*$/.test(f[i] || '')).length + (TITOL_CODI.test(files[0][i] || '') ? 1000 : 0);
    const cCodi = [...Array(ncol).keys()].sort((a, b) => puntua(b) - puntua(a))[0] || 0;
    const altres = [...Array(ncol).keys()].filter(i => i !== cCodi);
    const cNom = altres.find(i => TITOL_NOM.test(files[0][i] || '')) ?? (altres.length ? altres[0] : -1);
    const sCodi = el('select', {}, opcions(cCodi)), sNom = el('select', {}, opcions(cNom, true));
    const cap = el('input', { type: 'checkbox' });
    cap.checked = files.length > 1 && (TITOL_CODI.test(files[0][cCodi] || '') || TITOL_NOM.test(files[0][cNom] || '') ||
      (!/^\s*\d{6,}\s*$/.test(files[0][cCodi] || '') && puntua(cCodi) > 0));
    const prev = el('div', { class: 'taula-prev', 'data-no-t': '' }, el('table', {},
      el('thead', {}, el('tr', {}, Array.from({ length: ncol }, (_, i) => el('th', {}, lletra(i))))),
      el('tbody', {}, files.slice(0, 8).map(f => el('tr', {}, Array.from({ length: ncol }, (_, i) => el('td', {}, f[i] ?? '')))))));
    zona.replaceChildren(
      el('p', { class: 'ajuda petit' }, T('{n} files llegides de {f}', { n: files.length, f: nomFitxer })), prev,
      el('div', { class: 'fila' }, el('label', { class: 'mini' }, T('Columna del codi'), sCodi), el('label', { class: 'mini' }, T('Columna del nom (opcional)'), sNom)),
      el('label', { class: 'mini' }, cap, ' ' + T('La primera fila són títols')),
      el('div', { class: 'botons' }, el('button', { class: 'b', onclick: () => {
        const ic = +sCodi.value, inom = +sNom.value;
        const dades = (cap.checked ? files.slice(1) : files).map(f => ({ c: String(f[ic] ?? '').trim(), n: inom >= 0 ? String(f[inom] ?? '').trim() : '' })).filter(x => x.c);
        if (!dades.length) { avis(T('No hi ha cap codi a aquesta columna')); return; }
        fet(dades, nomFitxer);
      } }, boto)));
  };
  entra.onchange = async () => {
    const f = entra.files[0]; entra.value = '';
    if (!f) return;
    try { files = await XE.fitxers.llegeixTaula(f); nomFitxer = f.name; pinta(); }
    catch (e) { avis(e.message === 'xls' ? T('Desa l\'Excel com a .xlsx o .csv i torna-ho a provar') : T('No s\'ha pogut llegir el fitxer'), 4000); }
  };
  enganxa.oninput = () => { files = XE.fitxers.csv(enganxa.value); nomFitxer = T('text enganxat'); pinta(); };
  obreModal(el('div', {}, el('h2', {}, titol), el('p', { class: 'ajuda' }, ajuda),
    el('div', { class: 'botons' }, el('label', { class: 'b' }, T('📂 Tria un Excel o CSV'), entra)), enganxa, zona));
}
$('#b-llista').onclick = () => triaTaula({
  titol: T('✅ Comprova amb una llista'),
  ajuda: T('Carrega la llista de codis que hi ha d\'haver (Excel, CSV o enganxada). Després escaneja: l\'app et dirà si cada codi hi és i quins falten.'),
  boto: T('Comença a comprovar'),
  fet: (dades, nom) => {
    LL = { nom: nom.replace(/\.[^.]+$/, '') || T('Llista'), codis: dades, trobats: {}, fora: [] };
    veredicte = null; desaLL(); tancaModal(); pintaLlista(); mostra('escaneja');
    avis(T('Llista carregada: {n} codis', { n: dades.length }));
  },
});

// ------------------------------------------------------------------ fitxa d'un codi
function fitxa(e, o = {}) {
  const a = C.analitza(e.text, e.format);
  const f = el('article', { class: 'fitxa', style: { '--c': a.color } });
  const fav = el('button', { class: 'fitxa-fav' + (e.fav ? ' on' : ''), title: T('Favorit'), 'aria-label': T('Favorit'),
    onclick: () => { e.fav = !e.fav; fav.classList.toggle('on', e.fav); desaH(); pintaHistorialSiCal(); } }, '⭐');
  f.append(el('div', { class: 'fitxa-cap' },
    el('div', { class: 'fitxa-ic' }, a.icona),
    el('div', { class: 'fitxa-titol' },
      el('b', { 'data-no-t': '' }, a.nom),
      el('small', {}, [a.nomTipus, XE.motor.variant(e.format, e.sid, e.ct), e.cops > 1 ? T('{n} vegades', { n: e.cops }) : ''].filter(Boolean).join(' · '))),
    e.temporal ? null : fav));

  const gran = ['producte', 'llibre', 'revista'].includes(a.tipus);
  f.append(el('div', { class: 'fitxa-text' + (gran ? ' gran' : ''), 'data-no-t': '' }, a.tipus === 'json' ? a.dades.bonic : e.text));
  if (!o.compacte) { const q = quinCodi(e); if (q) f.append(q); }
  if (o.compacte) {
    f.append(el('div', { class: 'fitxa-accions' },
      el('button', { class: 'b sec petit', onclick: () => obreDetall(e) }, T('Obre la fitxa')),
      el('button', { class: 'b sec petit', onclick: () => copia(e.text) }, T('📋 Copia'))));
    return f;
  }

  if (a.avis) {
    const titol = { ok: T('✅ Sembla segur'), alerta: T('⚠️ Vés amb compte'), perill: T('⛔ Perill') }[a.avis.nivell];
    f.append(el('div', { class: 'avis-seg ' + a.avis.nivell }, el('b', {}, titol), el('ul', {}, a.avis.items.map(i => el('li', {}, i)))));
  }
  if (a.camps.length) {
    f.append(el('dl', { class: 'camps-llista', 'data-no-t': '' }, a.camps.flatMap(([k, v]) => [
      el('dt', {}, k), el('dd', {}, v), el('button', { class: 'cp', title: T('Copia'), onclick: () => copia(v, k) }, '⧉')])));
  }
  // producte
  const prod = el('div', {});
  f.append(prod);
  if (['producte', 'llibre', 'gs1'].includes(a.tipus) && (a.dades.gtin || a.dades.isbn) && !a.dades.intern) pintaProducte(e, a, prod, AJ.producte);

  f.append(el('div', { class: 'fitxa-accions' }, accions(e, a)));

  // detalls tècnics i nota
  const det = el('details', {}, el('summary', {}, T('Detalls tècnics')),
    el('dl', { class: 'camps-llista', 'data-no-t': '' }, [
      [T('Format'), XE.motor.nomFormat(e.format)], [T('Contingut'), e.ct], [T('Identificador'), e.sid], [T('Correcció d\'errors'), e.ec],
      [T('Versió / mida'), e.versio], [T('Orientació'), e.orient ? e.orient + '°' : ''], [T('Invertit (clar sobre fosc)'), e.inv ? T('Sí') : ''],
      [T('En mirall'), e.mirall ? T('Sí') : ''], [T('Seqüència'), e.seq], [T('PDF · pàgina'), e.pag], [T('Llargada'), T('{n} caràcters', { n: [...e.text].length })],
      [T('Llegit'), dataHora(e.t)], [T('Origen'), { camera: T('Càmera'), imatge: T('Imatge'), pantalla: T('Pantalla'), teclat: T('Lector USB'), pdf: 'PDF', escrit: T('Escrit a mà'), creat: T('Creat amb l\'app') }[e.origen] || e.origen],
      [T('Bytes (hex)'), e.bytes],
    ].filter(([, v]) => v).flatMap(([k, v]) => [el('dt', {}, k), el('dd', { style: k === T('Bytes (hex)') ? { fontFamily: 'monospace', fontSize: '.8rem' } : null }, v), el('span')])));
  f.append(det);
  if (e.foto) {
    const im = el('details', { class: 'fitxa-imatge' }, el('summary', {}, T('Foto de la lectura')));
    im.ontoggle = async () => { if (im.open && !im.querySelector('img')) { const d = await IDB.agafa(e.id); if (d) im.append(el('img', { src: d, alt: '' })); } };
    f.append(im);
  }
  if (!e.temporal) {
    const nota = el('textarea', { placeholder: T('Afegeix una nota…'), rows: 2 });
    nota.value = e.nota || '';
    nota.oninput = () => { e.nota = nota.value; desaH(); };
    f.append(el('details', { class: 'fitxa-nota', open: !!e.nota }, el('summary', {}, T('📝 Nota')), nota));
  }
  if (o.desDeEscaner && XE.escaner.actiu && XE.escaner.pausat) {
    f.append(el('div', { class: 'botons' }, el('button', { class: 'b gran', style: { width: '100%' }, onclick: () => pausaCamera(false) }, T('📷 Escaneja un altre codi'))));
  }
  return f;
}

// «Quin codi és»: nom de la simbologia, família, ús, norma i fonts tipogràfiques que la dibuixen
function quinCodi(e) {
  const i = XE.motor.info(e.format, e.sid, e.ct);
  if (!i) return null;
  const fonts = i.fonts.length
    ? el('ul', { class: 'fonts' }, i.fonts.map(nom => {
      const g = /\(Google Fonts\)$/.test(nom);
      const n = nom.replace(/ \(Google Fonts\)$/, '');
      return el('li', {}, el('span', { 'data-no-t': '' }, n), g ? ' ' : null,
        g ? el('a', { href: '#', onclick: ev => { ev.preventDefault(); obre('https://fonts.google.com/specimen/' + n.replace(/ /g, '+')); } }, T('(Google Fonts, gratuïta)')) : null);
    }))
    : el('span', { class: 'ajuda petit' }, T('Cap'));
  return el('div', { class: 'quin-codi' },
    el('div', { class: 'qc-cap' }, el('span', {}, '🏷️ ' + T('Quin codi és:')), el('b', { 'data-no-t': '' }, i.nom), el('span', { class: 'etq t' }, T(i.familia))),
    el('dl', { class: 'camps-llista qc' },
      el('dt', {}, T('Per a què serveix')), el('dd', {}, T(i.us)), el('span'),
      el('dt', {}, T('Norma')), el('dd', { 'data-no-t': '' }, i.norma), el('span'),
      el('dt', {}, T('Fonts per escriure\'l')), el('dd', {}, fonts), el('span')),
    i.nota ? el('p', { class: 'ajuda petit qc-nota' }, 'ℹ️ ' + T(i.nota)) : null,
    receptaExcel(e));
}

// «Com fer-lo a l'Excel»: text per a la font, font, fórmula i un .xlsx de mostra amb el codi llegit
function receptaExcel(e) {
  const r = XE.excel.recepta(e.format, e.sid, e.ct, e.text);
  const d = el('details', { class: 'qc-excel' }, el('summary', {}, T('📊 Com fer aquest codi a l\'Excel')));
  const botoTots = el('button', { class: 'b sec petit', onclick: () => baixaExcelTots() }, T('📊 Excel amb tots els tipus'));
  if (!r) {
    d.append(el('p', { class: 'ajuda petit' }, T('Aquest tipus de codi no es pot fer amb una fórmula de l\'Excel. Crea\'l a «Crea», baixa\'l en PNG i insereix-lo a l\'Excel com a imatge.')),
      el('div', { class: 'botons' }, botoTots));
    return d;
  }
  const formula = '=' + r.formula.replace(/\{A\}/g, 'A2');
  const formulaEs = '=' + XE.excel.aCastella(r.formula.replace(/\{A\}/g, 'A2'));
  const consell = el('p', { class: 'ajuda petit' }, T("Si el teu Excel és en un altre idioma, desa la fórmula en un Excel i obre'l: l'Excel tradueix la fórmula sol."));
  const linia = (etq, valor, mono) => [el('dt', {}, etq), el('dd', { 'data-no-t': '', class: mono ? 'mono' : null }, valor),
    el('button', { class: 'cp', title: T('Copia'), onclick: () => copia(valor, etq) }, '⧉')];
  if (r.metode === 'font') {
    d.append(el('dl', { class: 'camps-llista' },
      linia(T('Fórmula a B2 (amb el valor a A2)'), formula, true),
      linia(T('La mateixa, per a un Excel en castellà'), formulaEs, true),
      linia(T('Font de la cel·la B2'), r.font),
      r.noms.length > 1 ? linia(T('Altres noms de la mateixa font'), r.noms.slice(1).join(' · ')) : [],
      linia(T('Text que calcula la fórmula'), r.text, true)));
    d.append(el('p', { class: 'ajuda petit' }, T('Amb la font, aquest text es converteix en barres: no s\'hi veuen lletres. Els asteriscs o símbols són l\'inici i el final del codi.')));
    d.append(el('p', { class: 'ajuda petit' }, {
      asteriscs: T('Escriu el valor a A2, copia la fórmula a B2 i posa a B2 la font {f} a 28–36 punts. Els asteriscs són l\'inici i el final del codi. Funciona a qualsevol Excel.', { f: r.font }),
      control: T('Escriu el valor a A2, copia la fórmula a B2 i posa a B2 la font {f} a 28–36 punts. La fórmula calcula sola el caràcter de control. Cal l\'Excel de Microsoft 365 o 2021.', { f: r.font }),
      ean: T('Escriu el valor a A2, copia la fórmula a B2 i posa a B2 la font {f} a 48–72 punts. La fórmula tria les barres i, si poses 12 xifres, calcula el dígit de control. Cal l\'Excel de Microsoft 365 o 2021.', { f: r.font }),
    }[r.nota]));
    d.append(el('p', { class: 'ajuda petit' }, T('A l\'Excel de Microsoft 365 les fonts «Libre Barcode» ja hi són (les baixa sol la primera vegada). En altres versions, instal·la-les de Google Fonts.')));
  } else {
    d.append(el('dl', { class: 'camps-llista' },
      linia(T('Fórmula a B2 (amb el valor a A2)'), formula, true),
      linia(T('La mateixa, per a un Excel en castellà'), formulaEs, true)));
    d.append(el('p', { class: 'ajuda petit' }, T('Aquest tipus no té una font per a l\'Excel: la fórmula fa servir la funció IMAGE, que dibuixa el codi dins la cel·la. Cal l\'Excel de Microsoft 365 i connexió a Internet.')));
    d.append(el('p', { class: 'ajuda petit' }, '⚠️ ' + T('Per dibuixar-lo, l\'Excel envia el valor al servei gratuït bwip-js (bwipjs-api.metafloor.com). No ho facis servir amb dades privades.')));
  }
  // un sol .xlsx: B1 el text, B2 el codi (la fórmula), i a la dreta la imatge de com ha de quedar
  // el text que s'imprimeix a sobre pot ser diferent del codi (p. ex. el codi «LTP0002» amb el text «TP0002»):
  // si és el final del valor, a l'Excel es fa amb EXTRAE (i es recorda quants caràcters es treuen la propera vegada)
  // per defecte (ho va demanar l'usuari, 22/11/2026): si el codi comença per L (LTP0002), a sobre va sense la L (TP0002).
  // Si la persona ho canvia al camp, es recorda quants caràcters treu i mana sobre la norma.
  const treuDesat = (() => { try { const v = localStorage.getItem(CLAU_TREU); return v === null ? null : +v || 0; } catch (err) { return null; } })();
  const treuDefecte = treuDesat !== null ? treuDesat : (/^L[A-Z0-9]/i.test(e.text) ? 1 : 0);
  // si ja s'ha llegit el text imprès a la foto (OCR), mana aquest
  const textDefecte = e.textFoto ? e.textFoto.text : treuDefecte < e.text.length ? e.text.slice(treuDefecte) : e.text;
  const sobre = el('input', { type: 'text', value: textDefecte, 'data-no-t': '' });
  const desa = el('button', { class: 'b', onclick: async () => {
    desa.disabled = true;
    try {
      const text = sobre.value;
      const treu = text && e.text.endsWith(text) ? e.text.length - text.length : 0;
      if (text !== textDefecte && !(e.textFoto && text === e.textFoto.text) && (text === e.text || treu)) try { localStorage.setItem(CLAU_TREU, String(treu)); } catch (err) { /* res */ }
      baixa(XE.excel.etiqueta(e.text, r, textosEtiqueta(r), await pngEtiqueta(e, text), { text, treu }),
        `codi_${e.text.replace(/[^\w-]+/g, '_').slice(0, 30)}.xlsx`);
    } finally { desa.disabled = false; }
  } }, T('💾 Desa la fórmula en un Excel'));
  // les dues maneres de fer-ho quan el text de sobre no porta el principi del codi (la L sí que va a les barres)
  const opcions = el('div', { class: 'qc-opcions' });
  const mostraOpcions = () => {
    const text = sobre.value, treu = text && e.text.endsWith(text) ? e.text.length - text.length : 0;
    opcions.hidden = !treu;
    if (!treu) return;
    const p = e.text.slice(0, treu), fB1 = `MID(A2,${treu + 1},LEN(A2))`, fo2 = XE.excel.ambPrefix(r, p, 'A2');
    const f = (s) => el('code', { 'data-no-t': '' }, '=' + XE.excel.aCastella(s));
    opcions.replaceChildren(
      el('p', {}, el('b', {}, T('Opció 1')), ' · ', T('A2 = {v} (amb «{p}»)', { v: e.text, p })),
      el('p', {}, T('Text de sobre (B1):'), ' ', f(fB1)),
      el('p', {}, T('Barres (B2):'), ' ', f(r.formula.replace(/\{A\}/g, 'A2'))),
      el('p', {}, el('b', {}, T('Opció 2')), ' · ', T('A2 = {v} (sense «{p}»)', { v: text, p })),
      el('p', {}, T('Text de sobre (B1):'), ' ', f('A2')),
      el('p', {}, T('Barres (B2):'), ' ', f(fo2)),
      el('p', { class: 'ajuda petit' }, T('Fórmules per a l\'Excel en castellà. A totes dues, «{p}» va a les barres però no al text. L\'Excel que es desa porta les dues opcions.', { p })));
  };
  sobre.addEventListener('input', mostraOpcions);
  mostraOpcions();
  // si el codi s'ha llegit d'una foto, es llegeix també el text imprès al seu costat (OCR) i el camp agafa aquest text
  const estatFoto = el('p', { class: 'ajuda petit qc-foto' });
  estatFoto.hidden = true;
  let tocat = false, llegint = false;
  sobre.addEventListener('input', () => { tocat = true; });
  if (e.textFoto) { estatFoto.hidden = false; estatFoto.textContent = T('📷 Text llegit a la foto: {t}', { t: e.textFoto.text }); }
  else if (e.textFoto === undefined && (IMATGES.has(e.id) || e.foto)) {
    d.addEventListener('toggle', async () => {
      if (!d.open || llegint) return;
      llegint = true;
      estatFoto.hidden = false;
      estatFoto.textContent = T('🔍 Llegint el text imprès a la foto…');
      try {
        const t = await textDeLaFoto(e);
        if (t) {
          if (!tocat) { sobre.value = t.text; mostraOpcions(); }
          estatFoto.textContent = T('📷 Text llegit a la foto: {t}', { t: t.text });
        } else estatFoto.textContent = T('No s\'ha trobat el text del codi a la foto: revisa el camp.');
      } catch (err) { console.warn(err); estatFoto.textContent = T('No s\'ha pogut llegir el text de la foto.'); }
    });
  }
  d.insertBefore(el('div', {},
    el('div', { class: 'camp' }, el('label', {}, T('Text que s\'imprimeix a sobre del codi (esborra el que no hi ha de sortir)')), sobre, estatFoto),
    opcions,
    el('div', { class: 'botons' }, desa)), d.querySelector('dl').nextSibling);
  d.append(consell);
  d.append(el('div', { class: 'botons' },
    botoTots,
    r.metode === 'font' ? el('button', { class: 'b sec petit', onclick: () => obre('https://fonts.google.com/specimen/' + r.font.replace(/ /g, '+')) }, T('🔤 Baixa la font')) : null));
  return d;
}
function textosExcel() {
  return {
    full: T('Codis de barres'), valor: T('Valor'), codi: T('Codi de barres'), tipus: T('Tipus'), font: T('Font'), formula: T('Fórmula'),
    formulaEs: T('Fórmula (Excel en castellà)'),
    nota: T('Nota'), ambImatge: T('Funció IMAGE (Internet)'),
    peu: [T('Com funciona'),
      T('Canvia el valor de la columna A i el codi de la columna B es refà sol. Per fer-ne més, copia la fila cap avall.'),
      T('Fonts: a l\'Excel de Microsoft 365 les «Libre Barcode» ja hi són. En altres versions, instal·la-les de Google Fonts.'),
      T('Fórmules amb LET o SEQUENCE: cal l\'Excel de Microsoft 365 o 2021. La de Code 39 funciona a qualsevol Excel.'),
      T('Funció IMAGE: cal l\'Excel de Microsoft 365 i Internet; el valor s\'envia a bwipjs-api.metafloor.com per dibuixar el codi.'),
      T('Fet amb Xoriguer Escàner.')],
  };
}
function textosEtiqueta(r) {
  const font = r.metode === 'font';
  return {
    full: T('Etiqueta'), valor: T('Valor (canvia\'l aquí)'), aixi: T('Així ha de quedar en imprimir'),
    formula: T('Fórmula de B2'), formulaEs: T('Fórmula (Excel en castellà)'), font: T('Font de B2'),
    formulaB1: T('Fórmula de B1'), notaB1: T('El text de sobre és el valor sense els {n} primers caràcters.'),
    opcio1: T('↑ Opció 1: a A2 escrius el codi sencer (amb «{p}»). El text de sobre el treu; les barres el porten.'),
    opcio2: T('Opció 2: a la cel·la de sota escrius el codi sense «{p}». Les barres hi afegeixen «{p}»; el text de sobre no.'),
    formulaText: T('Fórmula del text'), formulaBarres: T('Fórmula de les barres'),
    textB2: T('Text que calcula la fórmula'),
    textB2Nota: T('Amb la font, aquest text es converteix en barres: no s\'hi veuen lletres. Els asteriscs o símbols són l\'inici i el final del codi.'),
    peu: [
      T('Toca la cel·la B2 per veure la fórmula. Escriu un altre valor a A2 i el codi es refà sol.'),
      font ? T('Si B2 surt amb lletres i no amb barres, aquest Excel no té la font {f}: posa-la a B2 o obre el fitxer amb l\'Excel de Microsoft 365 a l\'ordinador.', { f: r.font })
        : T('La funció IMAGE necessita l\'Excel de Microsoft 365 i Internet: el valor s\'envia a bwipjs-api.metafloor.com per dibuixar el codi.'),
      T('Només s\'imprimeixen B1 i B2 (el text i el codi). La imatge de la dreta és una mostra i no s\'imprimeix.'),
      T('Fet amb Xoriguer Escàner.')],
  };
}
// imatge de mostra: el text a dalt i el codi a sota, com una etiqueta (sense imatge si no es pot dibuixar)
const CLAU_TREU = 'xoriguer-escaner-excel-treu-text';   // (1.0.6 feia servir «-treu» i desava 0 sense voler: no es llegeix)
async function pngEtiqueta(e, text = e.text) {
  try {
    const d = await XE.generador.dibuixa(e.text, { format: e.format, gs1: e.ct === 'GS1', marge: true });
    const c = await XE.generador.aCanvas(d.svg, d.w, d.h, 600);
    const alt = Math.round(c.width * (XE.motor.es2D(e.format) ? 0.16 : 0.13));
    const f = document.createElement('canvas'); f.width = c.width + 40; f.height = c.height + alt + 40;
    const x = f.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, f.width, f.height);
    x.fillStyle = '#000'; x.textAlign = 'center'; x.textBaseline = 'middle';
    let mida = alt * 0.8; x.font = `${mida}px Calibri, Arial, sans-serif`;
    while (x.measureText(text).width > f.width - 30 && mida > 10) { mida -= 2; x.font = `${mida}px Calibri, Arial, sans-serif`; }
    x.fillText(text, f.width / 2, 20 + alt / 2);
    x.drawImage(c, 20, 20 + alt);
    const b = await new Promise(ok => f.toBlob(ok, 'image/png'));
    const k = 340 / f.width;   // mida a l'Excel (px)
    return { dades: new Uint8Array(await b.arrayBuffer()), w: 340, h: Math.round(f.height * k) };
  } catch (err) { return null; }
}
function baixaExcelTots() {
  baixa(XE.excel.xlsx(XE.excel.filesExemple(), textosExcel()), 'codis_de_barres_a_excel.xlsx');
}

function boto(text, fn, sec = true) { return el('button', { class: 'b' + (sec ? ' sec' : ''), onclick: fn }, text); }

function accions(e, a) {
  const d = a.dades, r = [];
  switch (a.tipus) {
    case 'url':
      r.push(boto(T('🌐 Obre l\'enllaç'), () => {
        if (a.avis && a.avis.nivell === 'perill' && !confirm(T('Aquest enllaç pot ser perillós. Segur que el vols obrir?') + '\n\n' + d.url)) return;
        obre(d.url);
      }, false));
      break;
    case 'factura': r.push(boto(T('🧾 Comprova la factura a Hisenda'), () => obre(e.text), false)); break;
    case 'wifi':
      if (d.clau) r.push(boto(T('🔑 Copia la contrasenya'), () => copia(d.clau, T('contrasenya')), false));
      r.push(boto(T('📶 Copia el nom de la xarxa'), () => copia(d.ssid)));
      break;
    case 'contacte': {
      r.push(boto(T('👤 Desa el contacte'), () => baixa(new Blob([vcfDe(e.text)], { type: 'text/vcard' }), (d.nom || 'contacte').replace(/[\\/:*?"<>|]/g, '') + '.vcf'), false));
      if (d.tel && d.tel[0]) r.push(boto(T('📞 Truca'), () => obre('tel:' + d.tel[0][0].replace(/[^\d+]/g, ''))));
      if (d.email && d.email[0]) r.push(boto(T('📧 Escriu-li'), () => obre('mailto:' + d.email[0])));
      break;
    }
    case 'correu': r.push(boto(T('📧 Escriu el correu'), () => obre('mailto:' + d.a + '?subject=' + encodeURIComponent(d.assumpte || '') + '&body=' + encodeURIComponent(d.cos || '')), false)); break;
    case 'tel': r.push(boto(T('📞 Truca'), () => obre('tel:' + d.num.replace(/[^\d+]/g, '')), false)); break;
    case 'sms': r.push(boto(T('💬 Envia l\'SMS'), () => obre('sms:' + d.num + (d.msg ? '?body=' + encodeURIComponent(d.msg) : '')), false)); break;
    case 'geo':
      if (d.lat !== undefined) {
        r.push(boto(T('🗺️ Obre al mapa'), () => obre(`https://www.openstreetmap.org/?mlat=${d.lat}&mlon=${d.lon}#map=17/${d.lat}/${d.lon}`), false));
        r.push(boto('Google Maps', () => obre(`https://www.google.com/maps/search/?api=1&query=${d.lat},${d.lon}`)));
      }
      break;
    case 'event': r.push(boto(T('📅 Afegeix al calendari'), () => baixa(new Blob([icsDe(e.text)], { type: 'text/calendar' }), 'esdeveniment.ics'), false)); break;
    case 'pagament':
      if (d.iban) r.push(boto(T('🏦 Copia l\'IBAN'), () => copia(d.iban, 'IBAN'), false));
      if (d.import) r.push(boto(T('💶 Copia l\'import'), () => copia(String(d.import).replace(/[A-Z]/g, ''))));
      break;
    case 'cripto': r.push(boto(T('🪙 Copia l\'adreça'), () => copia(d.adreca), false)); break;
    case 'producte': case 'llibre': case 'revista': case 'gs1': {
      const codi = d.isbn || d.gtin || e.text;
      r.push(boto(T('🔎 Busca a Internet'), () => obre('https://www.google.com/search?q=' + encodeURIComponent(codi)), false));
      if (a.tipus === 'llibre') r.push(boto('Open Library', () => obre('https://openlibrary.org/isbn/' + d.isbn)));
      else if (d.gtin) r.push(boto('Open Food Facts', () => obre('https://world.openfoodfacts.org/product/' + d.gtin.replace(/^0+(?=\d{13})/, ''))));
      break;
    }
    case 'text': case 'json': case 'otp': case 'app':
      if (a.tipus === 'text') r.push(boto(T('🔎 Busca a Internet'), () => obre('https://www.google.com/search?q=' + encodeURIComponent(e.text.slice(0, 300)))));
      break;
  }
  r.push(boto(T('📋 Copia'), () => copia(e.text)));
  if (potCompartir()) r.push(boto(T('📤 Comparteix'), () => comparteix({ text: e.text })));
  r.push(boto(T('✨ Crea\'n un codi'), () => { tancaModal(); creaAmb(e.text, e.format); }));
  if (!e.temporal && H.includes(e)) r.push(el('button', { class: 'b perill', onclick: () => { esborra([e.id]); tancaModal(); avis(T('Esborrat')); } }, T('🗑️ Esborra')));
  return r;
}
function vcfDe(t) { return /^MECARD:/i.test(t) ? mecardAVcard(t) : t; }
function mecardAVcard(t) {
  const a = C.analitza(t).dades;
  return ['BEGIN:VCARD', 'VERSION:3.0', 'FN:' + (a.nom || ''), ...(a.tel || []).map(x => 'TEL:' + x[0]), ...(a.email || []).map(x => 'EMAIL:' + x),
    ...(a.url || []).map(x => 'URL:' + x), ...(a.adr || []).map(x => 'ADR:;;' + x + ';;;;'), a.nota ? 'NOTE:' + a.nota : '', 'END:VCARD'].filter(Boolean).join('\r\n');
}
function icsDe(t) { return /BEGIN:VCALENDAR/i.test(t) ? t : 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Xoriguer//Escaner//CA\r\n' + t.replace(/\r?\n/g, '\r\n') + '\r\nEND:VCALENDAR'; }

// ------------------------------------------------------------------ informació del producte (Open Food Facts / Open Library)
async function pintaProducte(e, a, caixa, auto) {
  if (e.prod) { caixa.replaceChildren(fitxaProducte(e.prod)); return; }
  const busca = async () => {
    caixa.replaceChildren(el('p', { class: 'ajuda petit' }, T('Buscant el producte…')));
    try {
      e.prod = a.tipus === 'llibre' ? await llibre(a.dades.isbn) : await aliment(a.dades.gtin);
      if (e.prod) { desaH(); caixa.replaceChildren(fitxaProducte(e.prod)); }
      else caixa.replaceChildren(el('p', { class: 'ajuda petit' }, T('Aquest producte no és a la base de dades oberta. Prova «Busca a Internet».')));
    } catch (er) {
      caixa.replaceChildren(el('p', { class: 'ajuda petit' }, T('No s\'ha pogut buscar (sense connexió?).')));
    }
  };
  if (auto) busca();
  else caixa.replaceChildren(el('button', { class: 'b sec petit', onclick: busca }, T('🔎 Busca la informació del producte')));
}
async function aliment(gtin) {
  const codi = String(gtin).replace(/^0+(?=\d{8,13}$)/, '');
  const camps = 'product_name,product_name_' + L + ',brands,quantity,image_front_small_url,nutriscore_grade,nova_group,ecoscore_grade,categories,allergens_tags,ingredients_text_' + L + ',ingredients_text';
  for (const base of ['world.openfoodfacts.org', 'world.openbeautyfacts.org', 'world.openproductsfacts.org']) {
    const r = await fetch(`https://${base}/api/v2/product/${codi}.json?fields=${camps}`);
    if (!r.ok) continue;
    const j = await r.json();
    if (j.status !== 1 || !j.product) continue;
    const p = j.product;
    return { font: base.split('.')[1], nom: p['product_name_' + L] || p.product_name || '', marca: p.brands || '', qt: p.quantity || '', img: p.image_front_small_url || '',
      ns: p.nutriscore_grade || '', nova: p.nova_group || '', eco: p.ecoscore_grade || '', cat: (p.categories || '').split(',').slice(-1)[0].trim(),
      alergens: (p.allergens_tags || []).map(x => x.replace(/^\w+:/, '')).join(', '), ingr: (p['ingredients_text_' + L] || p.ingredients_text || '').slice(0, 400) };
  }
  return null;
}
async function llibre(isbn) {
  const r = await fetch(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`);
  const j = await r.json();
  const b = j['ISBN:' + isbn];
  if (!b) return null;
  return { font: 'openlibrary', nom: b.title + (b.subtitle ? ': ' + b.subtitle : ''), marca: (b.authors || []).map(x => x.name).join(', '),
    qt: [(b.publishers || []).map(x => x.name).join(', '), b.publish_date, b.number_of_pages ? b.number_of_pages + ' p.' : ''].filter(Boolean).join(' · '),
    img: b.cover ? (b.cover.medium || b.cover.small) : '' };
}
function fitxaProducte(p) {
  const notes = [];
  if (p.ns && /^[a-e]$/.test(p.ns)) notes.push(el('span', { class: 'nota-ns ns-' + p.ns, title: 'Nutri-Score' }, 'Nutri ' + p.ns.toUpperCase()));
  if (p.eco && /^[a-e]$/.test(p.eco)) notes.push(el('span', { class: 'nota-ns ns-' + p.eco, title: 'Eco-Score' }, 'Eco ' + p.eco.toUpperCase()));
  if (p.nova) notes.push(el('span', { class: 'nota-ns ns-' + 'abcd'[Math.min(3, p.nova - 1)], title: 'NOVA' }, 'NOVA ' + p.nova));
  return el('div', { class: 'producte' },
    p.img ? el('img', { src: p.img, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' }) : null,
    el('div', { 'data-no-t': '' },
      el('b', {}, p.nom || T('Sense nom')),
      p.marca ? el('small', {}, p.marca) : null,
      p.qt ? el('small', {}, p.qt) : null,
      p.cat ? el('small', {}, p.cat) : null,
      notes.length ? el('div', { class: 'notes' }, notes) : null,
      p.alergens ? el('small', {}, T('Al·lèrgens: {a}', { a: p.alergens })) : null,
      p.ingr ? el('details', {}, el('summary', {}, T('Ingredients')), el('small', {}, p.ingr)) : null,
      el('small', { style: { marginTop: '4px', opacity: '.7' } }, T('Font: {f} (dades obertes)', { f: { openfoodfacts: 'Open Food Facts', openbeautyfacts: 'Open Beauty Facts', openproductsfacts: 'Open Products Facts', openlibrary: 'Open Library' }[p.font] || p.font }))));
}

// ------------------------------------------------------------------ finestra
let enTancar = null;
function obreModal(cos, fnTanca) {
  $('#modal-cos').replaceChildren(cos);
  $('#modal').hidden = false;
  enTancar = fnTanca || null;
  $('#modal .modal-caixa').scrollTop = 0;
}
function tancaModal() {
  if ($('#modal').hidden) return;
  $('#modal').hidden = true; $('#modal-cos').replaceChildren();
  const f = enTancar; enTancar = null; if (f) f();
}
$('#modal-tanca').onclick = tancaModal;
$('#modal').onclick = e => { if (e.target.id === 'modal') tancaModal(); };
function obreDetall(e) { obreModal(fitxa(e), () => pintaHistorialSiCal()); }

// ------------------------------------------------------------------ imatges, enganxar, arrossegar, pantalla
async function llegeixImatges(fitxers, origen = 'imatge') {
  const tots = [];
  let pdf = false;
  for (const f of fitxers) {
    try {
      if (esPdf(f)) {
        pdf = true;
        avis(T('Llegint el PDF…'), 120000);
        await XE.fitxers.paginesPdf(f, async (img, n, total) => {
          avis(T('Llegint el PDF… pàgina {n} de {t}', { n, t: total }), 120000);
          const r = await XE.motor.llegeix(img, { formats: formatsLectura(), fort: true, invers: true, max: 40 });
          r.forEach(x => { x.pagina = n; x.fitxer = f.name; });
          tots.push(...r);
        });
      } else {
        const r = await XE.motor.llegeix(f, { formats: formatsLectura(), fort: true, invers: true, max: 20 });
        r.forEach(x => { x.imatge = f; });   // per llegir després el text imprès al costat del codi (ocr.js)
        tots.push(...r);
      }
    } catch (e) { console.warn(e); if (esPdf(f)) avis(T('No s\'ha pogut obrir el PDF (potser té contrasenya)'), 4000); }
  }
  if (!tots.length) { avis(pdf ? T('No s\'ha trobat cap codi al PDF') : T('No s\'ha trobat cap codi a la imatge'), 3000); return; }
  avisLectura();
  processa(tots, { origen: pdf ? 'pdf' : origen });
  avis(tots.length > 1 ? T('S\'han trobat {n} codis', { n: tots.length }) : T('S\'ha trobat 1 codi'));
}
const esPdf = f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '');
$('#llegeix-imatge').onchange = e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) llegeixImatges(f); };
$('#llegeix-pdf').onchange = e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) llegeixImatges(f); };
async function enganxa() {
  try {
    const items = await navigator.clipboard.read();
    const imatges = [];
    for (const it of items) { const t = it.types.find(x => x.startsWith('image/')); if (t) imatges.push(await it.getType(t)); }
    if (imatges.length) { llegeixImatges(imatges); return; }
    const txt = await navigator.clipboard.readText().catch(() => '');
    avis(txt ? T('Al porta-retalls hi ha text, no una imatge') : T('Al porta-retalls no hi ha cap imatge'), 3000);
  } catch (e) { avis(T('Prem Ctrl+V per enganxar la imatge'), 3000); }
}
$('#b-enganxa').onclick = enganxa;
document.addEventListener('paste', e => {
  if (e.target.closest && e.target.closest('input,textarea')) return;
  const f = [...(e.clipboardData?.files || [])].filter(x => x.type.startsWith('image/'));
  if (f.length) { e.preventDefault(); mostra('escaneja'); llegeixImatges(f); }
});
let profDeixa = 0;
document.addEventListener('dragenter', e => { if (e.dataTransfer?.types?.includes('Files')) { profDeixa++; visor.classList.add('zona-deixa'); } });
document.addEventListener('dragleave', () => { if (--profDeixa <= 0) { profDeixa = 0; visor.classList.remove('zona-deixa'); } });
document.addEventListener('dragover', e => { if (e.dataTransfer?.types?.includes('Files')) e.preventDefault(); });
document.addEventListener('drop', e => {
  profDeixa = 0; visor.classList.remove('zona-deixa');
  const f = [...(e.dataTransfer?.files || [])];
  if (!f.length) return;
  e.preventDefault();
  const json = f.find(x => /\.json$/i.test(x.name));
  if (json) { recupera(json); return; }
  const im = f.filter(x => x.type.startsWith('image/') || esPdf(x));
  if (im.length) { mostra('escaneja'); llegeixImatges(im); }
});

async function llegeixPantalla() {
  if (ESCRIPTORI) {
    avis(T('Llegint la pantalla…'), 1500);
    const pngs = await window.xeEscriptori.capturaPantalla();
    if (!pngs || !pngs.length) { avis(T('No s\'ha pogut capturar la pantalla')); return; }
    llegeixImatges(pngs.map(b => new Blob([b], { type: 'image/png' })), 'pantalla');
    return;
  }
  if (!navigator.mediaDevices?.getDisplayMedia) { avis(T('Aquest aparell no deixa capturar la pantalla')); return; }
  try {
    const s = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
    const v = el('video', { muted: true, playsinline: true });
    v.srcObject = s; await v.play();
    await new Promise(r => setTimeout(r, 350));
    const c = el('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0);
    s.getTracks().forEach(t => t.stop());
    const b = await new Promise(r => c.toBlob(r, 'image/png'));
    llegeixImatges([b], 'pantalla');
  } catch (e) { if (e.name !== 'NotAllowedError') avis(T('No s\'ha pogut capturar la pantalla')); }
}
$('#b-pantalla').onclick = llegeixPantalla;
if (ANDROID || (!ESCRIPTORI && !navigator.mediaDevices?.getDisplayMedia)) $('#b-pantalla').hidden = true;

// lector USB / Bluetooth (fa de teclat): cada codi acaba amb Intro
$('#b-teclat').onclick = () => {
  aturaCamera();
  const entrada = el('input', { autocomplete: 'off', spellcheck: 'false', placeholder: T('Llegeix un codi amb el lector…'), style: { fontSize: '1.2rem', fontFamily: 'monospace' } });
  const llista = el('div', { class: 'llista-compacta', style: { marginTop: '10px' } });
  const n = el('span', { class: 'etq t' }, '0');
  let comptador = 0;
  entrada.onkeydown = ev => {
    if (ev.key !== 'Enter') return;
    ev.preventDefault();
    const v = entrada.value.replace(/[\r\n]+$/, '');
    entrada.value = '';
    if (!v) return;
    avisLectura();
    const e = desaLectura({ text: v, format: endevinaFormat(v) }, { origen: 'teclat' });
    comprovaLlista([e]);
    afegeixSessio(e);
    comptador++; n.textContent = comptador;
    const a = C.analitza(e.text, e.format);
    llista.prepend(el('div', { class: 'lc' }, el('span', { class: 'ic' }, a.icona),
      el('div', { class: 'txt', onclick: () => obreDetall(e) }, el('b', { 'data-no-t': '' }, v), el('small', {}, a.nomTipus + ' · ' + new Date().toLocaleTimeString(L)))));
  };
  obreModal(el('div', {},
    el('h2', {}, T('⌨️ Lector USB o Bluetooth')),
    el('p', { class: 'ajuda' }, T('Connecta el lector (fa de teclat) i llegeix codis: cada un s\'afegeix a l\'historial i a la llista de la sessió. Mantén el cursor dins la casella.')),
    entrada, el('p', { class: 'ajuda petit' }, T('Llegits ara: '), n), llista), () => { $('#sessio').hidden = !sessio.length && !AJ.continu; });
  setTimeout(() => entrada.focus(), 50);
};
function endevinaFormat(v) {
  if (/^\d{13}$/.test(v)) return 'EAN13';
  if (/^\d{8}$/.test(v)) return 'EAN8';
  if (/^\d{12}$/.test(v)) return 'UPCA';
  if (/^\d{14}$/.test(v)) return 'ITF14';
  return '';
}
$('#b-escriu').onclick = () => {
  const entrada = el('textarea', { rows: 3, placeholder: T('Escriu o enganxa el codi (números, text o un enllaç)') });
  const fes = () => { const v = entrada.value.trim(); if (!v) return; tancaModal(); processa([{ text: v, format: endevinaFormat(v) }], { origen: 'escrit' }); };
  obreModal(el('div', {}, el('h2', {}, T('✍️ Escriu un codi')),
    el('p', { class: 'ajuda' }, T('Per quan el codi no es pot llegir: escriu els números de sota les barres i veuràs què és.')),
    entrada, el('div', { class: 'botons' }, el('button', { class: 'b', onclick: fes }, T('Analitza')))));
  entrada.onkeydown = ev => { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); fes(); } };
  setTimeout(() => entrada.focus(), 50);
};

// ------------------------------------------------------------------ CREA
const G = XE.generador;
$('#crea-form').addEventListener('submit', e => e.preventDefault());   // no s'envia mai: el codi es refà mentre escrius (Enter no recarrega)
const cr = { format: 'QRCode', plantilla: 'url', valors: {}, logo: '', svg: '', w: 0, h: 0, text: '' };
try { Object.assign(cr, JSON.parse(localStorage.getItem('xoriguer-escaner-crea') || '{}'), { svg: '' }); } catch (e) { /* res */ }
const desaCr = () => { try { const { svg, ...r } = cr; localStorage.setItem('xoriguer-escaner-crea', JSON.stringify(r)); } catch (e) { /* res */ } };
const infoFormat = f => XE.motor.CREA.find(x => x[0] === f) || XE.motor.CREA[0];

(function preparaFormats() {
  const s = $('#cr-format');
  const grups = {};
  for (const [id, nom, grup] of XE.motor.CREA) (grups[grup] = grups[grup] || []).push(el('option', { value: id, 'data-no-t': '' }, T(nom)));
  s.replaceChildren(...Object.entries(grups).map(([g, ops]) => el('optgroup', { label: T(g) }, ops)));
  s.value = cr.format;
  s.onchange = () => { cr.format = s.value; const tp = infoFormat(cr.format)[3]; if (tp !== 'text' && !(cr.plantilla === 'gs1' && potGs1())) cr.plantilla = tp === 'gs1' ? 'gs1' : 'text'; pintaCrea(); };
})();
const potGs1 = () => ['QRCode', 'DataMatrix', 'Code128', 'Aztec', 'DataBar', 'DataBarLtd', 'DataBarExp', 'RMQRCode'].includes(cr.format);

function pintaCrea() {
  const [, , , tipus, exemple] = infoFormat(cr.format);
  const ajudes = { num: T('Només xifres. El dígit de control es calcula sol si no el poses.'), ascii: T('Lletres sense accents, xifres i signes.'),
    gs1: T('Dades GS1: codi del producte, lot, caducitat…'), text: T('Qualsevol text: també accents i emojis.') };
  $('#cr-format-ajuda').textContent = ajudes[tipus];
  // plantilles
  let llista = [];
  if (tipus === 'text') llista = [...G.PER_FORMAT.text, ...(potGs1() ? ['gs1'] : [])];
  else if (tipus === 'ascii' && potGs1()) llista = ['text', 'gs1'];
  else if (tipus === 'gs1') llista = ['gs1'];
  if (!llista.includes(cr.plantilla)) cr.plantilla = llista[0] || 'text';
  $('#cr-plantilles-bloc').hidden = llista.length < 2;
  $('#cr-plantilles').replaceChildren(...llista.map(p => el('button', { type: 'button', class: 'xip' + (p === cr.plantilla ? ' on' : ''),
    onclick: () => { cr.plantilla = p; pintaCrea(); } }, G.PLANTILLES[p].ic + ' ' + T(G.PLANTILLES[p].nom))));
  // camps
  const pl = (tipus === 'num' || (tipus === 'ascii' && cr.plantilla === 'text')) ? null : G.PLANTILLES[cr.plantilla];
  const v = cr.valors[cr.plantilla + ':' + (pl ? '' : cr.format)] = cr.valors[cr.plantilla + ':' + (pl ? '' : cr.format)] || {};
  const caixa = el('div', { class: 'camps' });
  const defs = pl ? pl.camps : [['text', tipus === 'num' ? 'Xifres' : 'Text', 'text', { ph: exemple }]];
  for (const [id, et, tp, op = {}] of defs) {
    let inp;
    if (tp === 'area') inp = el('textarea', { rows: 3, placeholder: op.ph || (id === 'text' ? exemple : '') });
    else if (tp === 'select') inp = el('select', {}, op.op.map(([val, txt]) => el('option', { value: val }, T(txt))));
    else if (tp === 'check') { inp = el('input', { type: 'checkbox' }); inp.checked = !!v[id]; inp.onchange = () => { v[id] = inp.checked; refesCodi(); }; caixa.append(el('label', { class: 'mini camp' }, inp, ' ' + T(et))); continue; }
    else if (tp === 'boto') {
      caixa.append(el('div', { class: 'camp' }, el('button', { type: 'button', class: 'b sec petit', onclick: () => {
        if (!navigator.geolocation) { avis(T('No es pot saber la ubicació')); return; }
        navigator.geolocation.getCurrentPosition(p => { v.lat = p.coords.latitude.toFixed(6); v.lon = p.coords.longitude.toFixed(6); pintaCrea(); },
          () => avis(T('No es pot saber la ubicació')), { enableHighAccuracy: true, timeout: 15000 });
      } }, '📍 ' + T(et))));
      continue;
    } else inp = el('input', { type: tp === 'url' ? 'url' : tp === 'tel' ? 'tel' : tp === 'email' ? 'email' : tp === 'number' ? 'number' : tp === 'date' ? 'date' : tp === 'datetime-local' ? 'datetime-local' : 'text',
      placeholder: op.ph || '', inputmode: tipus === 'num' ? 'numeric' : null, step: tp === 'number' ? 'any' : null });
    if (v[id] === undefined && !pl) v[id] = '';
    inp.value = v[id] ?? (tp === 'select' ? op.op[0][0] : '');
    if (tp === 'select' && v[id] === undefined) v[id] = op.op[0][0];
    inp.oninput = inp.onchange = () => { v[id] = inp.value; refesCodi(); };
    caixa.append(el('div', { class: 'camp' + (op.mig ? ' mig' : '') }, el('label', {}, T(et)), inp));
  }
  $('#cr-camps').replaceChildren(caixa);
  // opcions segons el format
  const dosD = XE.motor.es2D(cr.format);
  $('#cr-forma-bloc').hidden = !['QRCode', 'RMQRCode', 'DataMatrix', 'Aztec', 'PDF417'].includes(cr.format);
  $('#cr-forma').closest('label').hidden = !['QRCode', 'RMQRCode', 'DataMatrix', 'Aztec'].includes(cr.format);
  const rodo = $('#cr-forma option[value=rodo]');
  rodo.disabled = cr.format !== 'QRCode';
  if (rodo.disabled && $('#cr-forma').value === 'rodo') $('#cr-forma').value = 'arrodonit';
  $('#cr-nivell-bloc').hidden = !['QRCode', 'MicroQRCode', 'RMQRCode', 'Aztec', 'PDF417'].includes(cr.format);
  $('#cr-logo-bloc').hidden = !['QRCode', 'Aztec', 'DataMatrix'].includes(cr.format);
  $('#cr-text').closest('label').hidden = dosD;
  desaCr();
  refesCodi();
}

function textCrea() {
  const [, , , tipus] = infoFormat(cr.format);
  const pl = (tipus === 'num' || (tipus === 'ascii' && cr.plantilla === 'text')) ? null : G.PLANTILLES[cr.plantilla];
  const v = cr.valors[cr.plantilla + ':' + (pl ? '' : cr.format)] || {};
  let t = pl ? pl.fes(v) : (v.text || '');
  if (tipus === 'num') t = t.replace(/[\s-]/g, '');
  // ISBN sense el dígit de control: s'hi afegeix (els EAN i UPC ja el calcula el motor)
  if (cr.format === 'ISBN' && /^97[89]\d{9}$/.test(t)) t += C.digitControl(t);
  return { text: t, gs1: !!(pl && pl.gs1) || tipus === 'gs1' };
}
function opcionsCrea() {
  return { format: cr.format, color: $('#cr-color').value, fons: $('#cr-fons').value, transparent: $('#cr-transparent').checked,
    forma: $('#cr-forma').value, nivell: $('#cr-nivell').value || (cr.logo ? 'H' : ''), logo: $('#cr-logo-bloc').hidden ? '' : cr.logo,
    text: $('#cr-text').checked && !XE.motor.es2D(cr.format), marge: $('#cr-marge').checked, gir: $('#cr-gir').value };
}
let tCrea = 0, nCrea = 0;
function refesCodi() {
  clearTimeout(tCrea);
  tCrea = setTimeout(async () => {
    const n = ++nCrea;
    const { text, gs1 } = textCrea();
    const info = $('#cr-info');
    if (!text) { $('#cr-buit').hidden = false; $('#cr-dibuix').replaceChildren(); cr.svg = ''; info.textContent = ''; info.className = 'codi-info'; botonsCrea(false); return; }
    const o = { ...opcionsCrea(), gs1 };
    try {
      const d = await G.dibuixa(text, o);
      if (n !== nCrea) return;
      Object.assign(cr, { svg: d.svg, w: d.w, h: d.h, text });
      $('#cr-dibuix').innerHTML = d.svg;
      const s = $('#cr-dibuix svg');
      s.removeAttribute('width'); s.removeAttribute('height');
      s.style.width = Math.min(340, Math.max(160, d.w * (XE.motor.es2D(cr.format) ? 8 : 2.2))) + 'px';
      if (!XE.motor.es2D(cr.format) && d.w / d.h > 6) s.style.width = '340px';
      $('#cr-buit').hidden = true;
      botonsCrea(true);
      if (cr.format === 'EAN5' || cr.format === 'EAN2') {
        info.className = 'codi-info'; info.textContent = T('És un complement: va enganxat a la dreta d\'un EAN-13 (revistes, llibres) i no es llegeix sol.');
        return;
      }
      info.className = 'codi-info'; info.textContent = T('Comprovant…');
      const c = await G.comprova(d.svg, d.w, d.h, cr.format, text);
      if (n !== nCrea) return;
      const mides = XE.motor.es2D(cr.format) && d.simbol ? ` · ${d.simbol.width}×${d.simbol.height} ${T('mòduls')}` : '';
      if (c.ok) {
        info.className = 'codi-info ok';
        const extra = c.igual ? '' : (/^\d+$/.test(text) && c.llegit.replace(/^0+/, '').startsWith(text.replace(/^0+/, '')) && c.llegit.length - text.length <= 2
          ? ' · ' + T('dígit de control: {d}', { d: c.llegit.slice(-1) }) : ' · ' + T('llegit: {t}', { t: c.llegit.slice(0, 40) }));
        info.textContent = T('✅ Es llegeix bé') + mides + extra;
      }
      else { info.className = 'codi-info mal'; info.textContent = T('⚠️ No es llegeix bé: prova més contrast o un logo més petit') + mides; }
    } catch (err) {
      if (n !== nCrea) return;
      $('#cr-dibuix').replaceChildren(); cr.svg = '';
      $('#cr-buit').hidden = false; botonsCrea(false);
      info.className = 'codi-info mal'; info.textContent = traduExError(String(err.message || err));
    }
  }, 180);
}
function traduExError(m) {
  if (/length|characters required|too long|Input too long|Data too long/i.test(m)) return T('❌ La llargada no és vàlida per a aquest tipus de codi.') + ' (' + m.replace(/^Error \d+: /, '').slice(0, 90) + ')';
  if (/Invalid character|invalid char|not valid/i.test(m)) return T('❌ Hi ha caràcters que aquest tipus de codi no admet.');
  if (/check digit/i.test(m)) return T('❌ El dígit de control no és correcte.');
  return T('❌ No es pot crear: {e}', { e: m.replace(/^Error \d+: /, '').slice(0, 120) });
}
function botonsCrea(on) { ['#cr-png', '#cr-svg', '#cr-copia', '#cr-comparteix', '#cr-imprimeix', '#cr-desa', '#et-imprimeix'].forEach(s => { $(s).disabled = !on; }); }
['#cr-color', '#cr-fons', '#cr-transparent', '#cr-forma', '#cr-nivell', '#cr-text', '#cr-marge', '#cr-gir'].forEach(s => { $(s).oninput = $(s).onchange = refesCodi; });
$('#cr-mida').oninput = () => { $('#cr-mida-v').textContent = $('#cr-mida').value + ' px'; };
$('#cr-mida-v').textContent = $('#cr-mida').value + ' px';
$('#cr-logo').onchange = e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    const im = new Image();
    im.onload = () => { // es redueix a 256 px perquè el SVG no pesi massa
      const k = Math.min(1, 256 / Math.max(im.width, im.height));
      const c = el('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      cr.logo = c.toDataURL('image/png'); $('#cr-logo-treu').hidden = false; refesCodi();
    };
    im.src = r.result;
  };
  r.readAsDataURL(f);
};
$('#cr-logo-treu').onclick = () => { cr.logo = ''; $('#cr-logo-treu').hidden = true; refesCodi(); };
const nomFitxer = () => (XE.motor.nomFormat(cr.format) + '_' + cr.text.slice(0, 30)).replace(/[^\w.-]+/g, '_');
async function pngCrea() { const c = await G.aCanvas(cr.svg, cr.w, cr.h, +$('#cr-mida').value); return new Promise(r => c.toBlob(r, 'image/png')); }
$('#cr-png').onclick = async () => baixa(await pngCrea(), nomFitxer() + '.png');
$('#cr-svg').onclick = () => baixa(new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n' + cr.svg.replace('<svg ', `<svg width="${cr.w * 4}" height="${cr.h * 4}" `)], { type: 'image/svg+xml' }), nomFitxer() + '.svg');
$('#cr-copia').onclick = async () => {
  try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngCrea() })]); avis(T('Imatge copiada')); }
  catch (e) { avis(T('No s\'ha pogut copiar la imatge')); }
};
$('#cr-comparteix').hidden = !potCompartir();
$('#cr-comparteix').onclick = async () => {
  const f = new File([await pngCrea()], nomFitxer() + '.png', { type: 'image/png' });
  comparteix({ files: [f], title: 'Xoriguer Escàner' });
};
function imprimeix(html) {
  const z = $('#impressio');
  z.innerHTML = html;
  setTimeout(() => { window.print(); setTimeout(() => { z.innerHTML = ''; }, 500); }, 80);
}
$('#cr-imprimeix').onclick = () => {
  const txt = XE.motor.es2D(cr.format) ? `<p>${esc(cr.text.length > 120 ? cr.text.slice(0, 120) + '…' : cr.text)}</p>` : '';
  imprimeix(`<div class="sol">${cr.svg}${txt}</div>`);
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
$('#cr-desa').onclick = () => {
  const e = { id: nouId(), text: cr.text, format: cr.format, t: Date.now(), origen: 'creat', cops: 1, fav: true, nota: '' };
  H.unshift(e); desaH(); avis(T('Desat a l\'historial (⭐ favorits)'));
};
$('#et-imprimeix').onclick = async () => {
  const cols = Math.max(1, Math.min(8, +$('#et-cols').value || 3)), files = Math.max(1, Math.min(20, +$('#et-files').value || 8));
  const serie = $('#et-serie').checked;
  const n = cols * files;
  let cel = [];
  if (serie) {
    const m = /^(.*?)(\d+)(\D*)$/.exec(cr.text);
    if (!m) { avis(T('Per fer una sèrie, el codi ha d\'acabar en un número'), 3500); return; }
    const o = { ...opcionsCrea(), gs1: textCrea().gs1 };
    for (let i = 0; i < n; i++) {
      const num = String(+m[2] + i).padStart(m[2].length, '0');
      try { cel.push((await G.dibuixa(m[1] + num + m[3], o)).svg); } catch (e) { cel.push(''); }
    }
  } else cel = Array(n).fill(cr.svg);
  imprimeix(`<div class="full" style="grid-template-columns:repeat(${cols},1fr)">${cel.map(s => `<div>${s}</div>`).join('')}</div>`);
};
function creaAmb(text, format) {
  const f = XE.motor.CREA.some(x => x[0] === format) ? format : (/^\d{13}$/.test(text) ? 'EAN13' : 'QRCode');
  cr.format = f; $('#cr-format').value = f;
  const tp = infoFormat(f)[3];
  if (tp === 'gs1' || (/^\(\d{2,4}\)/.test(text) && potGs1())) {
    cr.plantilla = 'text'; cr.format = f === 'QRCode' ? 'DataMatrix' : f; $('#cr-format').value = cr.format;
  } else cr.plantilla = 'text';
  cr.valors['text:' + (tp === 'num' || tp === 'ascii' ? cr.format : '')] = { text };
  mostra('crea');
  pintaCrea();
}

// ------------------------------------------------------------------ CREA'N MOLTS (des d'un Excel, CSV o llista enganxada)
// Fa servir el tipus de codi i l'aspecte triats a «Crea». Sortida: full d'etiquetes (amb el nom a sota) o ZIP amb PNG/SVG.
function valorLot(v) {
  const tipus = infoFormat(cr.format)[3];
  let t = String(v).trim();
  if (tipus === 'num') t = t.replace(/[\s-]/g, '');
  if (cr.format === 'ISBN' && /^97[89]\d{9}$/.test(t)) t += C.digitControl(t);
  return { text: t, gs1: tipus === 'gs1' || (/^\(\d{2,4}\)/.test(t) && potGs1()) };
}
async function generaLot(dades, progres) {
  const o = opcionsCrea();
  const bons = [], dolents = [];
  for (let i = 0; i < dades.length; i++) {
    const { text, gs1 } = valorLot(dades[i].c);
    try { const d = await G.dibuixa(text, { ...o, gs1 }); bons.push({ ...dades[i], text, d }); }
    catch (e) { dolents.push({ ...dades[i], error: traduExError(String(e.message || e)) }); }
    if (i % 10 === 0) { progres(i + 1, dades.length); await new Promise(r => setTimeout(r)); }
  }
  progres(dades.length, dades.length);
  return { bons, dolents };
}
const nomSegur = s => String(s).replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 60) || 'codi';
$('#b-lot').onclick = () => triaTaula({
  titol: T('📊 Crea molts codis d\'un Excel'),
  ajuda: T('Carrega un Excel o CSV amb una columna de codis (i, si vols, una altra amb el nom). Es fan amb el tipus de codi i l\'aspecte que tens triats ara a «Crea».'),
  boto: T('Continua'),
  fet: dades => {
    const prog = el('p', { class: 'progres' });
    const txt = el('input', { type: 'checkbox', checked: true });
    const cols = el('input', { type: 'number', min: 1, max: 8, value: $('#et-cols').value });
    const fil = el('input', { type: 'number', min: 1, max: 20, value: $('#et-files').value });
    const resultat = el('div', {});
    let cache = null;
    const prepara = async () => {
      if (cache) return cache;
      cache = await generaLot(dades, (a, b) => { prog.textContent = T('Fent els codis… {a} de {b}', { a, b }); });
      prog.textContent = T('{n} codis fets', { n: cache.bons.length }) + (cache.dolents.length ? ' · ' + T('{n} amb errors', { n: cache.dolents.length }) : '');
      if (cache.dolents.length) {
        resultat.replaceChildren(el('details', {}, el('summary', {}, T('⚠️ Veure els que no s\'han pogut fer ({n})', { n: cache.dolents.length })),
          el('div', { class: 'taula-prev', 'data-no-t': '' }, el('table', {}, el('tbody', {}, cache.dolents.map(x => el('tr', {}, el('td', {}, x.c), el('td', {}, x.n || ''), el('td', {}, x.error))))))));
      }
      return cache;
    };
    const fesZip = async svg => {
      const { bons } = await prepara();
      if (!bons.length) return;
      const fitxers = [], usats = new Set();
      for (let i = 0; i < bons.length; i++) {
        const b = bons[i];
        let nom = nomSegur(b.n || b.text);
        while (usats.has(nom)) nom += '_' + (i + 1);
        usats.add(nom);
        if (svg) fitxers.push({ nom: nom + '.svg', dades: new TextEncoder().encode('<?xml version="1.0" encoding="UTF-8"?>\n' + b.d.svg.replace('<svg ', `<svg width="${b.d.w * 4}" height="${b.d.h * 4}" `)) });
        else {
          const c = await G.aCanvas(b.d.svg, b.d.w, b.d.h, +$('#cr-mida').value);
          const bl = await new Promise(r => c.toBlob(r, 'image/png'));
          fitxers.push({ nom: nom + '.png', dades: new Uint8Array(await bl.arrayBuffer()) });
        }
        if (i % 10 === 0) { prog.textContent = T('Preparant el ZIP… {a} de {b}', { a: i + 1, b: bons.length }); await new Promise(r => setTimeout(r)); }
      }
      baixa(XE.fitxers.zip(fitxers), `codis_${XE.motor.nomFormat(cr.format).replace(/\W+/g, '')}_${ara()}.zip`);
      prog.textContent = T('{n} codis fets', { n: bons.length });
    };
    obreModal(el('div', {},
      el('h2', {}, T('📊 {n} codis per fer', { n: dades.length })),
      el('p', { class: 'ajuda' }, T('Tipus: {f}. Per canviar-lo o canviar els colors, tanca aquesta finestra i tria-ho a «Crea».', { f: XE.motor.nomFormat(cr.format) })),
      el('div', { class: 'taula-prev', 'data-no-t': '' }, el('table', {}, el('tbody', {}, dades.slice(0, 6).map(x => el('tr', {}, el('td', {}, x.c), el('td', {}, x.n || '')))))),
      el('h3', {}, T('🖨️ Full d\'etiquetes')),
      el('div', { class: 'fila' }, el('label', { class: 'mini' }, T('Columnes'), cols), el('label', { class: 'mini' }, T('Files'), fil),
        el('label', { class: 'mini' }, txt, ' ' + T('Nom a sota de cada codi'))),
      el('div', { class: 'botons' },
        el('button', { class: 'b', onclick: async () => {
          const { bons } = await prepara();
          if (!bons.length) return;
          const c = Math.max(1, Math.min(8, +cols.value || 3)), f = Math.max(1, Math.min(20, +fil.value || 8)), pag = c * f;
          const fulls = [];
          for (let i = 0; i < bons.length; i += pag) {
            fulls.push(`<div class="full" style="grid-template-columns:repeat(${c},1fr);${i ? 'break-before:page;page-break-before:always' : ''}">` +
              bons.slice(i, i + pag).map(b => `<div>${b.d.svg}${txt.checked && b.n ? `<small style="font:9pt sans-serif;display:block;text-align:center">${esc(b.n)}</small>` : ''}</div>`).join('') + '</div>');
          }
          imprimeix(fulls.join(''));
        } }, T('🖨️ Imprimeix les etiquetes')),
        el('button', { class: 'b sec', onclick: () => fesZip(false) }, T('🗜️ ZIP amb PNG')),
        el('button', { class: 'b sec', onclick: () => fesZip(true) }, T('🗜️ ZIP amb SVG'))),
      prog, resultat));
  },
});

// ------------------------------------------------------------------ BLOQUEIG AMB PIN
// Es desa {sal, hash} (SHA-256 del PIN + sal) a localStorage; el PIN mai es desa tal qual.
const CLAU_PIN = 'xoriguer-escaner-pin';
let PIN = null;
try { PIN = JSON.parse(localStorage.getItem(CLAU_PIN) || 'null'); } catch (e) { PIN = null; }
async function hashPin(pin, sal) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sal + ':' + pin));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
function pintaPin() {
  $('#pin-estat').textContent = PIN ? T('🔒 L\'app té PIN.') : T('Ara l\'app no té PIN.');
  $('#pin-posa').textContent = PIN ? T('🔁 Canvia el PIN') : T('🔒 Posa un PIN');
  $('#pin-treu').hidden = !PIN;
}
let intents = 0;
// demana el PIN actual en una finestra (prompt() no funciona a l'app de Windows) -> text o null
function demanaPin() {
  return new Promise(ok => {
    let fet = false;
    const i = el('input', { type: 'password', inputmode: 'numeric', autocomplete: 'off', maxlength: 12 });
    const acaba = v => { if (fet) return; fet = true; ok(v); tancaModal(); };
    i.onkeydown = e => { if (e.key === 'Enter') acaba(i.value); };
    obreModal(el('div', {}, el('h2', {}, T('Escriu el PIN actual')), i,
      el('div', { class: 'botons' }, el('button', { class: 'b', onclick: () => acaba(i.value) }, T('D\'acord')))), () => { if (!fet) { fet = true; ok(null); } });
    setTimeout(() => i.focus(), 50);
  });
}
function bloqueja() {
  if (!PIN) return;
  aturaCamera();
  $('#bloqueig').hidden = false;
  $('#pin-entra').value = ''; $('#pin-error').textContent = '';
  setTimeout(() => $('#pin-entra').focus(), 50);
}
async function provaPin() {
  const v = $('#pin-entra').value;
  if (!v) return;
  if (await hashPin(v, PIN.sal) === PIN.hash) { $('#bloqueig').hidden = true; intents = 0; return; }
  intents++;
  const c = $('.bloqueig-caixa'); c.classList.remove('mal'); void c.offsetWidth; c.classList.add('mal');
  $('#pin-error').textContent = T('PIN incorrecte') + (intents >= 3 ? ' · ' + T('espera {s} s', { s: intents * 2 }) : '');
  $('#pin-entra').value = '';
  if (intents >= 3) { $('#pin-obre').disabled = true; setTimeout(() => { $('#pin-obre').disabled = false; }, intents * 2000); }
}
$('#pin-obre').onclick = () => { if (!$('#pin-obre').disabled) provaPin(); };
$('#pin-entra').onkeydown = e => { if (e.key === 'Enter' && !$('#pin-obre').disabled) provaPin(); };
$('#pin-oblit').onclick = () => {
  if (!confirm(T('Si has oblidat el PIN, l\'única manera d\'entrar és esborrar l\'historial, la llista i la sessió d\'aquest aparell. Vols esborrar-ho tot i treure el PIN?'))) return;
  H = []; desaH(); IDB.buida(); sessio.length = 0; desaSessio(); LL = null; desaLL();
  PIN = null; try { localStorage.removeItem(CLAU_PIN); } catch (e) { /* res */ }
  $('#bloqueig').hidden = true; pintaSessio(); pintaLlista(); pintaPin(); avis(T('S\'ha esborrat tot i s\'ha tret el PIN'), 3500);
};
function demanaPinNou() {
  const a = el('input', { type: 'password', inputmode: 'numeric', autocomplete: 'new-password', placeholder: T('PIN nou (4 a 12 xifres)'), maxlength: 12 });
  const b = el('input', { type: 'password', inputmode: 'numeric', autocomplete: 'new-password', placeholder: T('Repeteix-lo'), maxlength: 12 });
  const err = el('p', { class: 'ajuda petit' });
  const desa = async () => {
    if (!/^\d{4,12}$/.test(a.value)) { err.textContent = T('El PIN ha de tenir de 4 a 12 xifres.'); return; }
    if (a.value !== b.value) { err.textContent = T('Els dos PIN no coincideixen.'); return; }
    const sal = [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join('');
    PIN = { sal, hash: await hashPin(a.value, sal) };
    try { localStorage.setItem(CLAU_PIN, JSON.stringify(PIN)); } catch (e) { /* res */ }
    tancaModal(); pintaPin(); avis(T('PIN desat. No l\'oblidis!'), 3000);
  };
  b.onkeydown = e => { if (e.key === 'Enter') desa(); };
  obreModal(el('div', {}, el('h2', {}, T('🔒 PIN')),
    el('p', { class: 'ajuda' }, T('Si l\'oblides, per entrar s\'haurà d\'esborrar l\'historial.')),
    a, el('div', { style: { height: '8px' } }), b, err,
    el('div', { class: 'botons' }, el('button', { class: 'b', onclick: desa }, T('Desa el PIN')))));
  setTimeout(() => a.focus(), 50);
}
$('#pin-posa').onclick = async () => {
  if (PIN) { // per canviar-lo, cal saber l'actual
    const v = await demanaPin();
    if (v === null) return;
    if (await hashPin(v, PIN.sal) !== PIN.hash) { avis(T('PIN incorrecte')); return; }
  }
  demanaPinNou();
};
$('#pin-treu').onclick = async () => {
  const v = await demanaPin();
  if (v === null) return;
  if (await hashPin(v, PIN.sal) !== PIN.hash) { avis(T('PIN incorrecte')); return; }
  PIN = null; try { localStorage.removeItem(CLAU_PIN); } catch (e) { /* res */ }
  pintaPin(); avis(T('PIN tret'));
};
// es torna a bloquejar si l'app ha estat amagada més de 2 minuts
let amagadaDes = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) amagadaDes = Date.now();
  else if (PIN && amagadaDes && Date.now() - amagadaDes > 120000) bloqueja();
});

// ------------------------------------------------------------------ HISTORIAL
const FILTRES = [['tots', 'Tots'], ['fav', '⭐ Favorits'], ['2d', 'QR i 2D'], ['barres', 'Codis de barres'], ['prod', '🛒 Productes'],
  ['url', '🔗 Enllaços'], ['creat', '✨ Creats']];
let filtre = 'tots', sel = null, limit = 200;
function passaFiltre(e) {
  if (filtre === 'tots') return true;
  if (filtre === 'fav') return e.fav;
  if (filtre === 'creat') return e.origen === 'creat';
  if (filtre === '2d') return XE.motor.es2D(e.format);
  if (filtre === 'barres') return e.format && !XE.motor.es2D(e.format);
  const t = C.analitza(e.text, e.format).tipus;
  if (filtre === 'prod') return ['producte', 'llibre', 'revista', 'gs1'].includes(t);
  if (filtre === 'url') return t === 'url';
  return true;
}
function llistaFiltrada() {
  const q = $('#h-cerca').value.trim().toLowerCase();
  let r = H.filter(e => passaFiltre(e) && (!q || e.text.toLowerCase().includes(q) || (e.nota || '').toLowerCase().includes(q) || (e.prod && (e.prod.nom + ' ' + e.prod.marca).toLowerCase().includes(q))));
  const o = $('#h-ordre').value;
  if (o === 'vell') r = r.slice().reverse();
  else if (o === 'az') r = r.slice().sort((a, b) => a.text.localeCompare(b.text, L));
  else if (o === 'cops') r = r.slice().sort((a, b) => (b.cops || 1) - (a.cops || 1));
  return r;
}
function pintaHistorial() {
  $('#h-filtres').replaceChildren(...FILTRES.map(([k, n]) => el('button', { class: 'xip' + (k === filtre ? ' on' : ''), onclick: () => { filtre = k; limit = 200; pintaHistorial(); } }, T(n))));
  const r = llistaFiltrada();
  $('#h-buit').hidden = r.length > 0;
  $('#h-buit').textContent = H.length ? T('No hi ha res que coincideixi.') : T('Encara no hi ha res. Els codis que llegeixis o creïs apareixeran aquí.');
  $('#v-historial').classList.toggle('sel-mode', !!sel);
  $('#h-llista').replaceChildren(...r.slice(0, limit).map(e => {
    const a = C.analitza(e.text, e.format);
    const titol = e.prod && e.prod.nom ? e.prod.nom : (a.tipus === 'text' ? e.text : a.nom);
    return el('div', { class: 'item' + (sel && sel.has(e.id) ? ' sel' : ''), style: { '--c': a.color },
      onclick: () => { if (sel) { sel.has(e.id) ? sel.delete(e.id) : sel.add(e.id); pintaHistorial(); } else obreDetall(e); } },
      el('div', { class: 'ic' }, a.icona),
      el('div', { class: 'txt', 'data-no-t': '' },
        el('b', {}, (e.fav ? '⭐ ' : '') + titol),
        el('small', {}, (a.tipus === 'text' ? '' : e.text.replace(/\s+/g, ' ').slice(0, 80) + ' · ') + XE.motor.nomFormat(e.format)),
        el('small', {}, dataHora(e.t) + (e.cops > 1 ? ' · ×' + e.cops : '') + (e.nota ? ' · 📝 ' + e.nota.slice(0, 40) : ''))),
      el('span', { class: 'marca' }, sel && sel.has(e.id) ? '☑️' : '⬜'));
  }));
  $('#h-mes').hidden = r.length <= limit;
  if (r.length > limit) {
    $('#h-mes').replaceChildren(T('Es mostren {a} de {b}. ', { a: limit, b: r.length }),
      el('button', { class: 'b sec petit', onclick: () => { limit += 500; pintaHistorial(); } }, T('Mostra\'n més')));
  }
  $('#h-barra-sel').hidden = !sel;
  if (sel) $('#h-sel-n').textContent = T('{n} seleccionats', { n: sel.size });
}
function pintaHistorialSiCal() { if ($('#v-historial').classList.contains('on')) pintaHistorial(); }
let tCerca = 0;
$('#h-cerca').oninput = () => { clearTimeout(tCerca); tCerca = setTimeout(() => { limit = 200; pintaHistorial(); }, 150); };
$('#h-ordre').onchange = pintaHistorial;
$('#h-selecciona').onclick = () => { sel = sel ? null : new Set(); pintaHistorial(); };
$('#h-sel-tanca').onclick = () => { sel = null; pintaHistorial(); };
$('#h-sel-tots').onclick = () => { const r = llistaFiltrada(); sel = sel.size === r.length ? new Set() : new Set(r.map(e => e.id)); pintaHistorial(); };
$('#h-sel-fav').onclick = () => { const tots = H.filter(e => sel.has(e.id)); const v = !tots.every(e => e.fav); tots.forEach(e => { e.fav = v; }); desaH(); pintaHistorial(); };
$('#h-sel-csv').onclick = () => exportaCsv(H.filter(e => sel.has(e.id)));
$('#h-sel-esborra').onclick = () => {
  if (!sel.size) return;
  if (!confirm(T('Vols esborrar {n} elements de l\'historial?', { n: sel.size }))) return;
  esborra([...sel]); sel = new Set(); pintaHistorial();
};
function esborra(ids) {
  const s = new Set(ids);
  for (const e of H) if (s.has(e.id) && e.foto) IDB.treu(e.id);
  H = H.filter(e => !s.has(e.id)); desaH(); pintaHistorialSiCal();
}
function exportaCsv(llista) {
  const l = [[T('Data'), T('Codi'), T('Format'), T('Tipus'), T('Producte'), T('Vegades'), T('Favorit'), T('Nota'), T('Origen')].map(csvCel).join(';')];
  for (const e of llista) {
    const a = C.analitza(e.text, e.format);
    l.push([dataHora(e.t), e.text, XE.motor.nomFormat(e.format), a.nomTipus, e.prod ? [e.prod.nom, e.prod.marca].filter(Boolean).join(' · ') : '', e.cops || 1, e.fav ? '⭐' : '', e.nota || '', e.origen].map(csvCel).join(';'));
  }
  baixa(new Blob(['﻿' + l.join('\r\n')], { type: 'text/csv' }), `historial_${ara()}.csv`);
}
$('#h-exporta').onclick = () => {
  const r = llistaFiltrada();
  obreModal(el('div', {}, el('h2', {}, T('⬇️ Exporta l\'historial')),
    el('p', { class: 'ajuda' }, T('{n} elements (amb el filtre i la cerca d\'ara).', { n: r.length })),
    el('div', { class: 'botons' },
      el('button', { class: 'b', onclick: () => { exportaCsv(r); tancaModal(); } }, T('📊 CSV (Excel)')),
      el('button', { class: 'b sec', onclick: () => { baixa(new Blob([r.map(e => e.text).join('\r\n')], { type: 'text/plain' }), `codis_${ara()}.txt`); tancaModal(); } }, T('📄 Text (un codi per línia)')),
      el('button', { class: 'b sec', onclick: () => { desaCopia(r); tancaModal(); } }, T('💾 Còpia (.json)')))));
};

// ------------------------------------------------------------------ AJUSTOS
$$('[data-aj]').forEach(i => {
  const k = i.dataset.aj;
  if (i.type === 'checkbox') { i.checked = !!AJ[k]; i.onchange = () => { AJ[k] = i.checked; desaAj(); }; }
  else { i.value = AJ[k]; i.onchange = () => { AJ[k] = i.value; desaAj(); }; }
});
function pintaFormats() {
  const tots = XE.motor.LECTURA.flatMap(([, f]) => f.map(x => x[0]));
  const actius = new Set(AJ.formats.length ? AJ.formats : tots);
  $('#aj-formats').replaceChildren(...XE.motor.LECTURA.flatMap(([g, f]) => [
    el('div', { class: 'grup' }, T(g)),
    ...f.map(([id, nom, det]) => {
      const c = el('input', { type: 'checkbox' }); c.checked = actius.has(id);
      c.onchange = () => {
        if (c.checked) actius.add(id); else actius.delete(id);
        if (!actius.size) { actius.add(id); c.checked = true; avis(T('N\'has de deixar almenys un')); }
        AJ.formats = actius.size === tots.length ? [] : [...actius]; desaAj();
      };
      return el('label', { title: det ? T(det) : null }, c, el('span', { 'data-no-t': '' }, nom));
    })]));
}
$('#aj-formats-tots').onclick = () => { AJ.formats = []; desaAj(); pintaFormats(); };
$('#aj-formats-botiga').onclick = () => { AJ.formats = ['EANUPC', 'DataBar', 'Code128', 'ITF']; desaAj(); pintaFormats(); };
$('#aj-formats-2d').onclick = () => { AJ.formats = ['QRCode', 'DataMatrix', 'Aztec', 'PDF417', 'MaxiCode']; desaAj(); pintaFormats(); };

async function desaCopia(llista) {
  const ll = llista || H;
  baixa(new Blob([JSON.stringify({ app: 'xoriguer-escaner', versio: 1, data: new Date().toISOString(), historial: ll.map(({ temporal, ...e }) => e) }, null, 1)], { type: 'application/json' }),
    `xoriguer-escaner_${ara()}.json`);
}
async function recupera(f) {
  try {
    const d = JSON.parse(await f.text());
    if (d.app !== 'xoriguer-escaner' || !Array.isArray(d.historial)) throw new Error('no');
    const ids = new Set(H.map(e => e.id));
    const nous = d.historial.filter(e => e && e.text && !ids.has(e.id)).map(e => ({ ...e, foto: false }));
    H = [...nous, ...H].sort((a, b) => b.t - a.t); desaH(); pintaHistorialSiCal();
    avis(T('Recuperats {n} codis', { n: nous.length }), 3000);
  } catch (e) { avis(T('Aquest fitxer no és una còpia de Xoriguer Escàner'), 3500); }
}
$('#aj-copia').onclick = () => desaCopia();
$('#aj-recupera').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) recupera(f); };
$('#aj-esborra').onclick = () => {
  if (!H.length) { avis(T('L\'historial ja és buit')); return; }
  if (!confirm(T('Vols esborrar tot l\'historial ({n} codis)? No es pot desfer.', { n: H.length }))) return;
  H = []; desaH(); IDB.buida(); avis(T('Historial esborrat'));
};

// ------------------------------------------------------------------ QUANT A
function quantA() {
  const plat = ANDROID ? 'Android' : ESCRIPTORI ? 'Windows' : T('Web');
  obreModal(el('div', { class: 'quant' },
    el('img', { src: 'icons/icon-192.png', alt: '' }),
    el('div', { html: $('.cap-rotul .xm-mot').outerHTML }),
    el('span', { class: 'xm-sub' }, T('Escàner')),
    el('p', {}, T('Versió {v}', { v: VERSIO }) + ' · ' + plat),
    el('p', {}, T('Lector i creador de codis de barres i codis QR: gratuït, sense anuncis i sense comptes.')),
    el('ul', { class: 'llista-q' },
      el('li', {}, el('b', {}, T('Llegeix més de 30 formats: ')), 'QR, Micro QR, rMQR, Data Matrix, Aztec, PDF417, MaxiCode, EAN-13/8, UPC-A/E, ISBN, GS1 DataBar, Code 128, Code 39, Code 93, Codabar, ITF, Telepen…'),
      el('li', {}, el('b', {}, T('Des de: ')), T('càmera (amb llanterna i zoom), imatges, el porta-retalls, la pantalla i lectors USB o Bluetooth.')),
      el('li', {}, el('b', {}, T('Entén el contingut: ')), T('enllaços (amb avís de seguretat), WiFi, contactes, esdeveniments, pagaments SEPA, productes amb país, llibres, lots i caducitats GS1.')),
      el('li', {}, el('b', {}, T('Crea codis: ')), T('29 formats, amb colors, punts rodons, logo, text a sota i fulls d\'etiquetes.')),
      el('li', {}, el('b', {}, T('Feina: ')), T("inventari amb quantitats i ubicacions, comprovació amb una llista d'Excel, codis dins de PDF, molts codis de cop des d'un Excel i bloqueig amb PIN.")),
      el('li', {}, el('b', {}, T('Privacitat: ')), T('la lectura es fa dins l\'aparell. Només es connecta a Internet si busques un producte (Open Food Facts, Open Library) o mires si hi ha versió nova.'))),
    el('div', { class: 'botons centre' },
      el('button', { class: 'b', onclick: () => { tancaModal(); miraVersio(true); } }, T('🔄 Busca actualitzacions')),
      el('button', { class: 'b sec', onclick: () => obre('https://xoriguer.dev/') }, T('🌐 Web de Xoriguer'))),
    el('div', { class: 'credits' },
      el('p', {}, T('Fet per Xoriguer, 2026.')),
      el('p', {}, T('Motor de lectura: ZXing-C++ (Apache 2.0) via zxing-wasm (MIT) i Zint (BSD). Tipus de lletra: Montserrat (OFL). Dades de productes: Open Food Facts (ODbL) i Open Library.')))));
}
$('#b-quant').onclick = quantA;
$('#aj-quant').onclick = quantA;

// ------------------------------------------------------------------ ACTUALITZACIONS
const URL_VERSIO = 'https://xoriguer.dev/versions/escaner/versio.json';
function comparaVersio(a, b) {
  const p = v => String(v).replace(/^v/i, '').split('.').map(x => parseInt(x, 10) || 0);
  const x = p(a), y = p(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0) ? 1 : -1;
  return 0;
}
async function miraVersio(manual) {
  const estat = $('#estat-versio');
  const b = $('#b-actualitza');
  const posa = s => { estat.textContent = s; if (manual && s) avis(s, 3500); };
  if (manual) { b.classList.add('gira'); estat.textContent = T('Buscant actualitzacions…'); }
  try {
    // app d'Android: s'actualitza sense reinstal·lar (xoriguer-actualitza.js)
    if (ANDROID && window.XActualitza?.natiu) { await window.XActualitza.comprova(manual, s => { if (s || manual) posa(s); }); return; }
    let d;
    try {
      if (ESCRIPTORI) d = await window.xeEscriptori.miraVersio(URL_VERSIO);
      else { const r = await fetch(URL_VERSIO + '?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); d = await r.json(); }
    } catch (e) {
      if (!ESCRIPTORI && !ANDROID && manual && 'serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) { await reg.update(); posa(T('S\'ha buscat la darrera versió de la web.')); return; }
      }
      if (manual) posa(T('No s\'ha pogut comprovar. Tens connexió a Internet?'));
      return;
    }
    if (!d || !d.versio || comparaVersio(d.versio, VERSIO) <= 0) { if (manual) posa(T('Ja tens la darrera versió ({v}).', { v: VERSIO })); return; }
    if (!ESCRIPTORI && !ANDROID) {
      // web: el service worker porta la versió nova; es recarrega
      const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
      if (reg) await reg.update().catch(() => {});
      if (manual || confirm(T('Hi ha la versió {v}. Vols carregar-la ara?', { v: d.versio }))) location.reload();
      return;
    }
    estat.textContent = T('Hi ha la versió {v}.', { v: d.versio });
    if (!manual && AJ.versioAmagada === d.versio) return;
    const enllac = d.url || 'https://xoriguer.dev/';
    const caixa = $('#versio-nova');
    caixa.replaceChildren(
      el('span', { style: { fontSize: '26px' } }, '🆕'),
      el('div', { class: 'txt' },
        el('b', {}, T('Hi ha una versió nova: {v}', { v: d.versio })),
        el('small', {}, (d.notes ? d.notes + ' · ' : '') + T('Tens la {v}. L\'historial es manté.', { v: VERSIO }))),
      el('button', { class: 'b', onclick: () => obre(enllac) }, T('⬇️ Baixa l\'instal·lador')),
      el('button', { class: 'tanca', title: T('Ara no'), onclick: () => { caixa.hidden = true; AJ.versioAmagada = d.versio; desaAj(); } }, '✕'));
    caixa.hidden = false;
    if (manual) { mostra('escaneja'); }
  } finally { b.classList.remove('gira'); }
}
$('#b-actualitza').onclick = () => miraVersio(true);
$('#aj-actualitza').onclick = () => miraVersio(true);

// ------------------------------------------------------------------ inici
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('#modal').hidden) tancaModal(); }
  if (e.key === ' ' && $('#v-escaneja').classList.contains('on') && XE.escaner.actiu && !e.target.closest('input,textarea,select,button')) { e.preventDefault(); pausaCamera(!XE.escaner.pausat); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden && XE.escaner.actiu) aturaCamera(); });
pintaFormats();
pintaCrea();
pintaSessio();
pintaLlista();
pintaPin();
if (PIN) bloqueja();
else if (AJ.engega) engegaCamera();
if (ANDROID) { window.XActualitza?.inicia({ app: 'escaner', versio: VERSIO }); }
if (ANDROID || ESCRIPTORI) setTimeout(() => miraVersio(false), 2500);
// funcionament sense connexió (només a la web publicada)
if ('serviceWorker' in navigator && location.protocol === 'https:' && !ANDROID && !ESCRIPTORI && location.hostname !== 'localhost') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
// «Obre amb…» / compartir una imatge cap a l'app (escriptori: arguments; web: share_target/launchQueue)
if (ESCRIPTORI && window.xeEscriptori.enObrir) window.xeEscriptori.enObrir(f => { mostra('escaneja'); llegeixImatges([new Blob([f.dades], { type: f.tipus })]); });
if ('launchQueue' in window) window.launchQueue.setConsumer(async p => { const f = await Promise.all((p.files || []).map(h => h.getFile())); if (f.length) llegeixImatges(f); });
window.XE.app = { VERSIO, mostra, processa, H: () => H };
})();
