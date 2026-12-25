/* Xoriguer Senderisme — nucli: ajustos, ajudes, navegació entre pantalles, finestres i accions (data-fes). */
'use strict';
const VERSIO = '1.3.1';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function llegeix(k, def) { try { const v = localStorage.getItem('xs.' + k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } }
function guarda(k, v) { try { localStorage.setItem('xs.' + k, JSON.stringify(v)); } catch (e) { /* */ } }

// ---------------- Ajustos ----------------
const AJ = Object.assign({
  idioma: '', unitats: 'km', mapa: 'icgc', senders: true, puntsOsm: true, fonts: true, ritme: 1, veu: true, veuCada: 1, fosc: true, autopausa: true, pantalla: false,
  act: 'senderisme', seguretat: { telefons: '', minuts: 0, caigudes: false }, sobrenom: '',
  filtres: { dist: 60, desn: 3000, dific: 0, forma: '', origen: '' },
}, llegeix('ajustos', {}));
const desaAj = () => guarda('ajustos', AJ);
let LL = I18N.posa(AJ.idioma || localStorage.getItem('idioma') || '');
const T_ = (s, v) => I18N.t(s, v);

// ---------------- Números i unitats ----------------
const MI = () => AJ.unitats === 'mi';
function num(x, dec = 0) { return (x == null || !isFinite(x)) ? '–' : Number(x).toLocaleString(LL, { minimumFractionDigits: dec, maximumFractionDigits: dec }); }
const fDist = (m) => MI() ? num(m / 1609.344, m < 16093 ? 1 : 0) : num(m / 1000, m < 10000 ? 1 : m < 100000 ? 1 : 0);
const uDist = () => (MI() ? 'mi' : 'km');
const fAlt = (m) => num(MI() ? m * 3.28084 : m);
const uAlt = () => (MI() ? 'ft' : 'm');
function fDur(min) {
  if (min == null || !isFinite(min)) return '–';
  min = Math.round(min);
  const h = Math.floor(min / 60), m = min % 60;
  return h ? `${h} h ${String(m).padStart(2, '0')}` : `${m} min`;
}
function fCrono(ms) {
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0');
}
const fHora = (t) => new Date(t).toLocaleTimeString(LL, { hour: '2-digit', minute: '2-digit' });
const dataCurta = (t) => new Date(t).toLocaleDateString(LL, { day: 'numeric', month: 'short', year: 'numeric' });
const nomAct = (id) => T_(RUTA.activitat(id).nom);
const nomDific = (d) => T_(RUTA.DIFICULTATS[d] || '');

// ---------------- Avisos i finestres ----------------
let tAvis = null;
function diu(t, ms = 2600) { const a = $('#avis'); a.textContent = t; a.hidden = false; clearTimeout(tAvis); tAvis = setTimeout(() => { a.hidden = true; }, ms); }
function confirma(text, si = T_('Sí'), no = T_('No')) {
  return new Promise((ok) => {
    const m = $('#m-confirma');
    $('#conf-text').textContent = text; $('#conf-si').textContent = si; $('#conf-no').textContent = no;
    m.hidden = false;
    const fi = (r) => { m.hidden = true; $('#conf-si').onclick = $('#conf-no').onclick = null; ok(r); };
    $('#conf-si').onclick = () => fi(true); $('#conf-no').onclick = () => fi(false);
  });
}
let MODAL = null;
function obreModal(id) { if (MODAL) $('#' + MODAL).hidden = true; MODAL = id; $('#' + id).hidden = false; history.pushState({ modal: id }, ''); }
function tancaModal() { if (MODAL) history.back(); }
function llistaModal(titol, html) { $('#ml-titol').textContent = titol; $('#ml-cos').innerHTML = html; obreModal('m-llista'); }
document.addEventListener('click', (e) => { if (e.target.classList && e.target.classList.contains('modal') && MODAL) tancaModal(); });

// ---------------- Navegació ----------------
let VISTA = 'v-descobreix';
const EN_VISTA = {};   // funcions que es criden en entrar a cada pantalla
function mostra(id, senseHist) {
  const abans = VISTA;
  VISTA = id;
  $$('.vista').forEach((v) => v.classList.toggle('activa', v.id === id));
  $$('.peu button').forEach((b) => b.classList.toggle('actiu', b.dataset.vista === id));
  if (abans === 'v-grava' && id !== 'v-grava' && typeof aturaPrep === 'function') aturaPrep();
  if (!senseHist) history.pushState({ vista: id }, '');
  window.scrollTo(0, 0);
  if (EN_VISTA[id]) EN_VISTA[id]();
  for (const m of MAPES) setTimeout(() => m.invalidateSize(), 60);
}
window.addEventListener('popstate', (e) => {
  if (MODAL) { $('#' + MODAL).hidden = true; MODAL = null; return; }
  if (!$('#m-baixa').hidden) { $('#m-baixa').hidden = true; return; }
  if (!$('#desa').hidden) { history.pushState({ vista: 'desa' }, ''); return; }   // cal desar o descartar
  if (!$('#gravant').hidden) { history.pushState({ vista: 'gravant' }, ''); diu(T_('Estàs gravant: per sortir, acaba la ruta.')); return; }
  const v = (e.state && e.state.vista) || 'v-descobreix';
  mostra($('#' + v) ? v : 'v-descobreix', true);
});

// ---------------- Accions ----------------
const ACCIONS = {
  tancaModal,
  enrere() { history.back(); },
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-fes]');
  if (b && ACCIONS[b.dataset.fes]) { e.preventDefault(); ACCIONS[b.dataset.fes](b, e); return; }
  const v = e.target.closest('[data-vista]');
  if (v) { e.preventDefault(); mostra(v.dataset.vista); }
});

// ---------------- Fitxers: compartir i desar ----------------
/** Comparteix (mòbil) o baixa (ordinador) un fitxer de text. */
async function comparteixFitxer(nom, text, mime, titol) {
  if (ESP.natiu) { await ESP.comparteix(nom, text, mime, titol); return; }
  try {
    const f = new File([text], nom, { type: mime });
    if (navigator.canShare && navigator.canShare({ files: [f] }) && /Android|iPhone|iPad/i.test(navigator.userAgent)) { await navigator.share({ files: [f], title: titol }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: mime })); a.download = nom;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
async function comparteixText(text, titol) {
  if (ESP.natiu) { await ESP.comparteix('', text, 'text/plain', titol); return; }
  if (navigator.share) { try { await navigator.share({ text, title: titol }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text); diu(T_('Copiat')); } catch (e) { prompt(titol, text); }
}
const nomFitxer = (s) => (String(s || 'ruta').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '') || 'ruta').slice(0, 60);

// ---------------- Posició ----------------
let POS = null;   // { lat, lon, acc, alt, t }
function posicio(maxEdat = 60000) {
  if (POS && Date.now() - POS.t < maxEdat) return Promise.resolve(POS);
  return new Promise((ok, ko) => {
    if (!navigator.geolocation) { ko(new Error('gps')); return; }
    navigator.geolocation.getCurrentPosition((p) => {
      POS = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, alt: p.coords.altitude, t: Date.now() };
      guarda('darreraPos', [POS.lat, POS.lon]);
      ok(POS);
    }, ko, { enableHighAccuracy: true, maximumAge: maxEdat, timeout: 15000 });
  });
}

// ---------------- Ajustos (pantalla) ----------------
function omplSelectAct(sel, val) {
  sel.innerHTML = RUTA.ACTIVITATS.map((a) => `<option value="${a.id}">${a.icona} ${esc(T_(a.nom))}</option>`).join('');
  sel.value = val || 'senderisme';
}
function omplSelectDific(sel, val, buit) {
  sel.innerHTML = (buit ? `<option value="0">${esc(T_(buit))}</option>` : '') + [1, 2, 3, 4, 5].map((d) => `<option value="${d}">${esc(nomDific(d))}</option>`).join('');
  sel.value = String(val || 0);
}
function pintaAjustos() {
  $('#aj-idioma').value = AJ.idioma || '';
  $('#aj-unitats').value = AJ.unitats;
  $('#aj-mapa').innerHTML = Object.entries(CAPES).map(([id, c]) => `<option value="${id}">${esc(T_(c.nom))}</option>`).join('');
  $('#aj-mapa').value = capaActual();
  $('#aj-senders').checked = !!AJ.senders;
  $('#aj-auto-baixa').checked = AJ.autoBaixa !== false; $('#aj-auto-wifi').checked = AJ.autoWifi !== false;
  $('#aj-ritme').value = String(AJ.ritme || 1);
  $('#aj-veu').checked = !!AJ.veu;
  $('#aj-veu-cada').value = String(AJ.veuCada || 0);
  $('#aj-fosc').checked = AJ.fosc !== false;
  $('#aj-autopausa').checked = AJ.autopausa !== false;
  $('#aj-telefons').value = AJ.seguretat.telefons || '';
  $('#aj-quiet').value = String(AJ.seguretat.minuts || 0);
  $('#aj-caigudes').checked = !!AJ.seguretat.caigudes;
  $('#aj-versio').textContent = VERSIO;
  if (typeof pintaComunitatAjustos === 'function') pintaComunitatAjustos();
  pintaZones();
}
EN_VISTA['v-ajustos'] = pintaAjustos;
document.addEventListener('change', (e) => {
  const id = e.target.id; if (!id || !id.startsWith('aj-')) return;
  const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
  switch (id) {
    case 'aj-idioma': AJ.idioma = v; desaAj(); try { localStorage.setItem('idioma', v || ''); } catch (x) { /* */ } location.reload(); return;
    case 'aj-unitats': AJ.unitats = v; break;
    case 'aj-mapa': AJ.mapa = v; refrescaCapes(); break;
    case 'aj-senders': AJ.senders = v; refrescaCapes(); break;
    case 'aj-ritme': AJ.ritme = +v; break;
    case 'aj-veu': AJ.veu = v; break;
    case 'aj-veu-cada': AJ.veuCada = +v; break;
    case 'aj-fosc': AJ.fosc = v; break;
    case 'aj-autopausa': AJ.autopausa = v; break;
    case 'aj-auto-baixa': AJ.autoBaixa = v; break;
    case 'aj-auto-wifi': AJ.autoWifi = v; break;
    case 'aj-telefons': AJ.seguretat.telefons = v.trim(); break;
    case 'aj-quiet': AJ.seguretat.minuts = +v; break;
    case 'aj-caigudes': AJ.seguretat.caigudes = v; break;
    default: return;
  }
  desaAj();
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'capa-senders') { AJ.senders = e.target.checked; desaAj(); refrescaCapes(); }
  if (e.target.id === 'capa-punts') { AJ.puntsOsm = e.target.checked; desaAj(); refrescaCapes(); }
  if (e.target.id === 'capa-fonts') { AJ.fonts = e.target.checked; desaAj(); refrescaCapes(); }
});

// ---------------- Còpia de seguretat ----------------
function blobA64(b) { return new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); }); }
Object.assign(ACCIONS, {
  async copiaFes() {
    const rutes = await DB.llista('rutes'), fotos = [];
    for (const f of await DB.llista('fotos')) fotos.push({ id: f.id, dades: await blobA64(f.blob) });
    const o = { app: 'xoriguer-senderisme', versio: VERSIO, data: Date.now(), ajustos: AJ, rutes, fotos, comunitat: llegeix('comunitat', null) };
    await comparteixFitxer(`senderisme-copia-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(o), 'application/json', T_('Còpia de Xoriguer Senderisme'));
  },
  copiaRecupera() { $('#fitxer-copia').value = ''; $('#fitxer-copia').click(); },
  async buscaActualitzacio() {
    const d = (s) => { $('#act-estat').textContent = s; };
    if (window.XActualitza && window.XActualitza.natiu) { await window.XActualitza.comprova(true, d); return; }
    d(T_('A la web sempre tens la darrera versió ({v}).', { v: VERSIO }));
  },
});
$('#fitxer-copia').addEventListener('change', async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const o = JSON.parse(await f.text());
    if (o.app !== 'xoriguer-senderisme' || !Array.isArray(o.rutes)) throw new Error('format');
    if (!(await confirma(T_('Es recuperaran {n} rutes. Les que ja tens amb el mateix nom intern se substituiran. Continuo?', { n: o.rutes.length }), T_('Recupera'), T_('No')))) return;
    for (const r of o.rutes) if (r && r.id && Array.isArray(r.pts)) await DB.posa('rutes', r);
    for (const x of o.fotos || []) { if (!x || !x.id || !/^data:image\/(jpeg|png|webp);base64,/.test(x.dades || '')) continue; const b = await (await fetch(x.dades)).blob(); await DB.posa('fotos', { id: x.id, blob: b }); }
    if (o.comunitat && o.comunitat.secret && !llegeix('comunitat', null)) guarda('comunitat', o.comunitat);
    diu(T_('Còpia recuperada'));
    mostra('v-meves');
  } catch (err) { diu(T_('Aquest fitxer no és una còpia de Xoriguer Senderisme.'), 3500); }
});

// ---------------- SOS ----------------
Object.assign(ACCIONS, {
  async obreSos() {
    obreModal('m-sos');
    $('#sos-coords').textContent = T_('Buscant la teva posició…');
    try {
      const p = await posicio(30000), u = RUTA.utm(p.lat, p.lon);
      $('#sos-coords').innerHTML = `${p.lat.toFixed(5)}, ${p.lon.toFixed(5)}<br>UTM ${u.zona}${u.banda} ${u.x} ${u.y}<br>${esc(T_('Precisió'))} ±${Math.round(p.acc)} m${p.alt != null ? ` · ${esc(T_('Altitud'))} ${Math.round(p.alt)} m` : ''}`;
    } catch (e) { $('#sos-coords').textContent = T_('No es pot saber on ets: activa la ubicació.'); }
  },
  async sosComparteix() {
    try {
      const p = await posicio(30000);
      await comparteixText(T_('Necessito ajuda. Sóc aquí: {lat}, {lon} (±{acc} m) https://www.openstreetmap.org/?mlat={lat}&mlon={lon}#map=16/{lat}/{lon}', { lat: p.lat.toFixed(5), lon: p.lon.toFixed(5), acc: Math.round(p.acc) }), 'SOS');
    } catch (e) { diu(T_('No es pot saber on ets: activa la ubicació.')); }
  },
});
