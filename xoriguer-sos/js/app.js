// Xoriguer SOS — botó d'emergència. Una sola web: PWA (iPhone i qualsevol navegador) i APK Android (Capacitor).
// A Android, el connector natiu «Emergencia» (EmergenciaPlugin.java) truca directament i envia SMS sense tocar res.
// Al navegador/iPhone es fan servir enllaços tel: i sms: (el sistema sempre demana confirmació: norma d'Apple).
import { guiaHTML } from './guia.js';

export const VERSIO = '1.0.2';
const URL_VERSIONS = 'https://xorigu3r.github.io/versions/sos/versio.json';
const URL_APK = 'https://xorigu3r.github.io/baixades/XoriguerSOS.apk';

const I18N = window.I18N;
const T_ = (s, v) => I18N.t(s, v);
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const CAP = window.Capacitor;
const NATIU = !!(CAP && CAP.isNativePlatform && CAP.isNativePlatform());
const EM = NATIU ? CAP.registerPlugin('Emergencia') : null;
const APP = NATIU ? CAP.Plugins.App : null;
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const ANDROID_WEB = !NATIU && /Android/i.test(navigator.userAgent);

// ---------------- configuració ----------------
const CLAU = 'xsos-config';
const PER_DEFECTE = {
  llengua: '', segons: 3, compte: 5, trucaA: '112', numEmergencia: '112', sms: true, incloureFitxa: false,
  so: true, vibra: true, rapids: true, prova: false, nom: '', missatge: '',
  contactes: [], fitxa: { sang: '', alergies: '', medicacio: '', malalties: '', altres: '' },
};
let C = carrega();
function carrega() {
  try {
    const j = JSON.parse(localStorage.getItem(CLAU) || '{}');
    return { ...PER_DEFECTE, ...j, fitxa: { ...PER_DEFECTE.fitxa, ...(j.fitxa || {}) }, contactes: Array.isArray(j.contactes) ? j.contactes : [] };
  } catch { return structuredClone(PER_DEFECTE); }
}
function desa() { try { localStorage.setItem(CLAU, JSON.stringify(C)); } catch { /* res */ } pinta(); }
const llegeix = (k, d) => { try { const v = localStorage.getItem('xsos-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } };
const guarda = (k, v) => { try { localStorage.setItem('xsos-' + k, JSON.stringify(v)); } catch { /* res */ } };

const ambSms = () => C.contactes.filter((c) => c.sms && c.tel);
const ambTrucada = () => C.contactes.filter((c) => c.truca && c.tel);
const nContactes = (n) => (n === 1 ? T_('1 contacte') : T_('{n} contactes', { n }));
const telNet = (t) => String(t || '').replace(/[^\d+*#]/g, '');

// ---------------- avisos i diàlegs ----------------
let tAvis = 0;
function avis(t, ms = 3200) {
  const a = $('avis'); a.textContent = t; a.hidden = false;
  clearTimeout(tAvis); tAvis = setTimeout(() => { a.hidden = true; }, ms);
}

let tancaDialeg = null;
/** Obre un diàleg. html: text HTML del cos; obert(cos): per enganxar-hi esdeveniments. Retorna el valor de l'acció triada. */
function dialeg({ titol, html = '', accions = [], obert }) {
  if (tancaDialeg) tancaDialeg(null);
  return new Promise((resol) => {
    $('dialeg-titol').textContent = titol;
    const cos = $('dialeg-cos'); cos.innerHTML = html; cos.scrollTop = 0;
    const peu = $('dialeg-peu'); peu.innerHTML = '';
    for (const a of accions) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = a.text;
      if (a.primari) b.className = 'primari'; if (a.perill) b.className = 'perill';
      b.onclick = () => tanca(a.valor); peu.append(b);
    }
    const tanca = (v) => { $('dialeg').hidden = true; tancaDialeg = null; resol(v); };
    tancaDialeg = tanca;
    $('dialeg-tanca').onclick = () => tanca(null);
    $('dialeg').hidden = false;
    if (obert) obert(cos, tanca);
  });
}
$('dialeg').addEventListener('click', (e) => { if (e.target.id === 'dialeg' && tancaDialeg) tancaDialeg(null); });

// ---------------- so i vibració ----------------
let ctxSo = null, sirena = null;
function ctx() { try { ctxSo = ctxSo || new (window.AudioContext || window.webkitAudioContext)(); if (ctxSo.state === 'suspended') ctxSo.resume(); } catch { ctxSo = null; } return ctxSo; }
function xiulet(freq = 880, dur = 0.18, vol = 0.35) {
  if (!C.so) return; const a = ctx(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(); o.type = 'square'; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
  o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur + 0.02);
}
function vibra(p) { if (C.vibra && navigator.vibrate) try { navigator.vibrate(p); } catch { /* res */ } }
function sirenaOnOff(on) {
  const b = $('a-sirena');
  if (sirena) { try { sirena.o.stop(); sirena.l.stop(); } catch { /* res */ } sirena = null; }
  b.classList.toggle('actiu', !!on);
  if (!on) return;
  const a = ctx(); if (!a) return;
  const o = a.createOscillator(), l = a.createOscillator(), lg = a.createGain(), g = a.createGain();
  o.type = 'sawtooth'; o.frequency.value = 900; l.frequency.value = 1.6; lg.gain.value = 350; g.gain.value = 0.5;
  l.connect(lg).connect(o.frequency); o.connect(g).connect(a.destination); o.start(); l.start();
  sirena = { o, l };
}

// ---------------- pantalla principal ----------------
function pinta() {
  I18N.posa(C.llengua); document.documentElement.lang = I18N.llengua;
  $('sos-segons').textContent = C.segons;
  $('avis-prova').hidden = !C.prova;
  $('avis-config').hidden = C.contactes.length > 0;
  const r = $('rapids-llista'); r.innerHTML = '';
  const tr = ambTrucada();
  $('rapids').hidden = !C.rapids || !tr.length;
  for (const c of tr.slice(0, 4)) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'rapid';
    b.innerHTML = `<svg class="ic"><use href="#i-telefon"/></svg><span>${esc(c.nom || c.tel)}</span>`;
    b.onclick = () => truca(c.tel, c.nom);
    r.append(b);
  }
  if (!NATIU) {
    $('avis-web').hidden = false;
    $('avis-web-text').innerHTML = IOS
      ? T_("A l'iPhone, el telèfon et demanarà confirmar la trucada i el missatge (és una norma d'Apple). Afegeix l'app a la pantalla d'inici: Safari → Comparteix → «Afegeix a la pantalla d'inici».")
      : ANDROID_WEB
        ? T_('Per trucar i enviar missatges automàticament, instal·la l\'app d\'Android: <a href="{url}">baixa l\'APK</a>.', { url: URL_APK })
        : T_('Aquesta app està pensada per al mòbil. Obre aquesta pàgina des del telèfon.');
  }
}

// ---------------- botó: mantenir premut ----------------
const sos = $('sos'), anell = $('anell'), LONG = 295.3;
let inici = 0, raf = 0, premut = false, ultimSeg = -1;
function comencaPrem(e) {
  if (premut || !$('compte').hidden || !$('activa').hidden) return;
  e.preventDefault(); premut = true; inici = performance.now(); ultimSeg = -1;
  try { if (e.pointerId != null) sos.setPointerCapture(e.pointerId); } catch { /* res */ }
  sos.classList.add('premut'); ctx(); vibra(30);
  const pas = () => {
    if (!premut) return;
    const t = (performance.now() - inici) / (C.segons * 1000);
    anell.style.strokeDashoffset = String(LONG * (1 - Math.min(1, t)));
    const queden = Math.ceil(C.segons * (1 - t));
    if (queden !== ultimSeg && queden > 0) { ultimSeg = queden; $('sos-sub').textContent = String(queden); if (t > 0.02) { xiulet(660, 0.08, 0.2); vibra(40); } }
    if (t >= 1) { deixa(); activaCompte(); return; }
    raf = requestAnimationFrame(pas);
  };
  raf = requestAnimationFrame(pas);
}
function deixa() {
  if (!premut) return; premut = false; cancelAnimationFrame(raf);
  sos.classList.remove('premut'); anell.style.strokeDashoffset = String(LONG); $('sos-sub').textContent = T_('Mantén premut');
}
sos.addEventListener('pointerdown', comencaPrem);
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) sos.addEventListener(ev, deixa);
sos.addEventListener('contextmenu', (e) => e.preventDefault());
sos.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) comencaPrem(e); });
sos.addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') deixa(); });
sos.addEventListener('click', (e) => { e.preventDefault(); if (!premut) avis(T_('Has de mantenir el botó premut {n} segons.', { n: C.segons })); });

// ---------------- compte enrere ----------------
let tCompte = 0, provaForcada = false;
const enProva = () => C.prova || provaForcada;
function descriuQueFara() {
  const p = [];
  if (C.sms && ambSms().length) p.push(T_('enviarà la teva ubicació a {c}', { c: nContactes(ambSms().length) }));
  if (C.trucaA === '112') p.push(T_('trucarà al {num}', { num: C.numEmergencia || '112' }));
  else if (C.trucaA === 'contacte' && ambTrucada()[0]) p.push(T_('trucarà a {nom}', { nom: ambTrucada()[0].nom || ambTrucada()[0].tel }));
  return p.length ? T_('Després {que}.', { que: p.join(' ' + T_('i') + ' ') }) : '';
}
function activaCompte() {
  vibra([200, 80, 200]);
  ubicacio = null; demanaUbicacio();
  if (!C.compte) { activa(); return; }
  let n = C.compte;
  $('compte-num').textContent = n; $('compte-que').textContent = descriuQueFara();
  $('compte-prova').hidden = !enProva();
  $('compte').hidden = false; xiulet(880);
  $('cancela').focus();
  tCompte = setInterval(() => {
    n--;
    if (n <= 0) { clearInterval(tCompte); $('compte').hidden = true; activa(); return; }
    $('compte-num').textContent = n; xiulet(n <= 2 ? 1175 : 880); vibra(120);
  }, 1000);
}
$('cancela').onclick = () => { clearInterval(tCompte); $('compte').hidden = true; provaForcada = false; avis(T_("Cancel·lat. No s'ha avisat ningú.")); };
$('ara').onclick = () => { clearInterval(tCompte); $('compte').hidden = true; activa(); };

// ---------------- ubicació ----------------
let ubicacio = null, promUbicacio = null, ubicacioAcabada = false;
function demanaUbicacio() {
  ubicacioAcabada = false;
  promUbicacio = new Promise((resol) => {
    let fet = false;
    const acaba = (u) => { if (fet) return; if (u) { fet = true; ubicacio = u; resol(u); } };
    const fi = setTimeout(() => { fet = true; resol(ubicacio); }, 25000);
    if (EM) EM.ubicacio().then((u) => { if (u && u.lat != null && !ubicacio) ubicacio = u; }).catch(() => {});
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (p) => { clearTimeout(fi); acaba({ lat: p.coords.latitude, lon: p.coords.longitude, prec: p.coords.accuracy }); },
        () => { clearTimeout(fi); fet = true; resol(ubicacio); },
        { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 });
    }
  });
  promUbicacio.then(() => { ubicacioAcabada = true; });
  return promUbicacio;
}
const enllacMapa = (u) => `https://maps.google.com/?q=${u.lat.toFixed(6)},${u.lon.toFixed(6)}`;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------- missatges i trucades ----------------
function textFitxa() {
  const f = C.fitxa, p = [];
  if (f.sang) p.push(T_('Grup sanguini: {v}', { v: f.sang }));
  if (f.alergies) p.push(T_('Al·lèrgies: {v}', { v: f.alergies }));
  if (f.medicacio) p.push(T_('Medicació: {v}', { v: f.medicacio }));
  if (f.malalties) p.push(T_('Malalties: {v}', { v: f.malalties }));
  if (f.altres) p.push(f.altres);
  return p.join('. ');
}
function textEmergencia(u) {
  let s = C.nom ? T_('EMERGÈNCIA: {nom} necessita ajuda.', { nom: C.nom }) : T_('EMERGÈNCIA: necessito ajuda.');
  if (u) s += ' ' + T_('Ubicació: {url}', { url: enllacMapa(u) }) + (u.prec ? ` (±${Math.round(u.prec)} m)` : '') + '.';
  else s += ' ' + T_("No s'ha pogut saber la ubicació.");
  if (C.missatge) s += ' ' + C.missatge;
  if (C.incloureFitxa && textFitxa()) s += ' ' + textFitxa() + '.';
  return s + ' (Xoriguer SOS)';
}
function textUbicacio(u) { return T_('Ubicació actualitzada: {url}', { url: enllacMapa(u) }) + (u.prec ? ` (±${Math.round(u.prec)} m)` : '') + ' (Xoriguer SOS)'; }
function textBe() { return (C.nom ? T_('{nom}: ja estic bé, gràcies. L\'avís queda resolt.', { nom: C.nom }) : T_("Ja estic bé, gràcies. L'avís queda resolt.")) + ' (Xoriguer SOS)'; }

/** Envia un SMS a tots els contactes que en reben. Retorna {ok, n, motiu}. */
async function enviaSms(text) {
  const nums = ambSms().map((c) => telNet(c.tel)).filter(Boolean);
  if (!nums.length) return { ok: false, n: 0, motiu: 'cap' };
  if (enProva()) { console.info('[PROVA] SMS a', nums, text); return { ok: true, n: nums.length, prova: true }; }
  if (EM) {
    try { const r = await EM.enviaSms({ numeros: nums, text }); return { ok: (r.enviats || 0) > 0, n: r.enviats || 0, motiu: r.error }; }
    catch (e) { return { ok: false, n: 0, motiu: String(e && e.message || e) }; }
  }
  // web: obre l'app de missatges amb el text escrit (cal prémer «Envia»)
  const sep = IOS ? '&' : '?';
  location.href = `sms:${IOS ? '/open?addresses=' + nums.join(',') : nums.join(',')}${sep}body=${encodeURIComponent(text)}`;
  return { ok: true, n: nums.length, web: true };
}
/** Truca a un número (directament a Android si hi ha permís; el 112 sempre passa pel marcador del sistema). */
async function truca(num, nom) {
  const n = telNet(num); if (!n) return false;
  if (enProva()) { avis(T_('PROVA: ara es trucaria a {qui}.', { qui: nom || n })); return true; }
  if (EM) {
    try { await EM.truca({ numero: n }); return true; }
    catch { location.href = 'tel:' + n; return true; }
  }
  location.href = 'tel:' + n; return true;
}

// ---------------- emergència activa ----------------
let smsInicialAmbUbicacio = false, emergenciaOberta = false;
function posaEstat(id, cls, text) { const li = $(id); li.className = cls; li.querySelector('span').textContent = text; }
async function activa() {
  emergenciaOberta = true;
  const prova = enProva();
  $('activa-prova').hidden = !prova;
  pintaBotonsActiva();
  $('activa').hidden = false; $('activa').scrollTop = 0;
  vibra([400, 150, 400]);
  posaEstat('e-lloc', 'fent', T_('Buscant la ubicació…'));
  posaEstat('e-sms', 'fent', C.sms && ambSms().length ? T_('Preparant el missatge…') : T_("No s'envia cap missatge."));
  if (!(C.sms && ambSms().length)) $('e-sms').className = 'mal';
  posaEstat('e-truca', 'fent', '…');

  if (!promUbicacio) demanaUbicacio();
  // espera la ubicació uns segons com a màxim (ja fa estona que es busca, des que s'ha acabat de prémer)
  await Promise.race([promUbicacio, espera(NATIU ? 5000 : 1500)]);
  pintaUbicacio();

  // 1) missatge amb la ubicació (a Android, abans de la trucada: un cop truca, l'app queda al fons)
  if (C.sms && ambSms().length && (NATIU || prova)) {
    const r = await enviaSms(textEmergencia(ubicacio));
    smsInicialAmbUbicacio = !!ubicacio;
    posaEstat('e-sms', r.ok ? 'ok' : 'mal', r.ok ? T_('Missatge enviat a {c}.', { c: nContactes(r.n) }) + (prova ? ' ' + T_('(prova)') : '')
      : T_("No s'ha pogut enviar el missatge. Revisa el permís de SMS a Opcions."));
    if (!ubicacio) promUbicacio.then(async (u) => { if (u && emergenciaOberta && !smsInicialAmbUbicacio) { smsInicialAmbUbicacio = true; pintaUbicacio(); await enviaSms(textUbicacio(u)); posaEstat('e-sms', 'ok', T_('Ubicació enviada als contactes.')); } });
  } else if (C.sms && ambSms().length) {
    posaEstat('e-sms', 'mal', T_('Toca «Torna a enviar la ubicació» per enviar el missatge.'));
  }

  // 2) trucada
  if (C.trucaA === '112') {
    const num = C.numEmergencia || '112';
    posaEstat('e-truca', 'ok', T_('Trucant al {num}. Si el telèfon t\'ho demana, prem el botó verd.', { num }));
    await truca(num, num);
  } else if (C.trucaA === 'contacte' && ambTrucada()[0]) {
    const c = ambTrucada()[0];
    posaEstat('e-truca', 'ok', T_('Trucant a {nom}…', { nom: c.nom || c.tel }));
    await truca(c.tel, c.nom);
  } else posaEstat('e-truca', 'mal', T_('No es fa cap trucada automàtica. Fes-la amb els botons.'));
  promUbicacio.then(() => setTimeout(pintaUbicacio, 0));
}
function pintaUbicacio() {
  if (ubicacio) posaEstat('e-lloc', 'ok', T_('Ubicació trobada (±{m} m).', { m: Math.round(ubicacio.prec || 0) }));
  else if (ubicacioAcabada) posaEstat('e-lloc', 'mal', T_("No s'ha pogut saber la ubicació."));
  else if (promUbicacio) posaEstat('e-lloc', 'fent', T_('Buscant la ubicació…'));
}
function pintaBotonsActiva() {
  const num = C.numEmergencia || '112';
  $('a-112-text').textContent = T_('Truca al {num}', { num });
  const d = $('a-contactes'); d.innerHTML = '';
  for (const c of ambTrucada()) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'a-contacte';
    b.innerHTML = `<svg class="ic"><use href="#i-telefon"/></svg> <span>${esc(T_('Truca a {nom}', { nom: c.nom || c.tel }))}</span>`;
    b.onclick = () => truca(c.tel, c.nom);
    d.append(b);
  }
  $('a-reenvia').hidden = !ambSms().length;
  $('a-fitxa').hidden = !textFitxa() && !C.nom;
}
$('a-112').onclick = () => truca(C.numEmergencia || '112', C.numEmergencia || '112');
$('a-reenvia').onclick = async () => {
  posaEstat('e-lloc', 'fent', T_('Buscant la ubicació…'));
  const u = await Promise.race([demanaUbicacio(), espera(12000)]);
  pintaUbicacio(); if (!u) posaEstat('e-lloc', 'mal', T_("No s'ha pogut saber la ubicació."));
  const r = await enviaSms(textEmergencia(ubicacio));
  if (NATIU || enProva()) posaEstat('e-sms', r.ok ? 'ok' : 'mal', r.ok ? T_('Missatge enviat a {c}.', { c: nContactes(r.n) }) + (enProva() ? ' ' + T_('(prova)') : '') : T_("No s'ha pogut enviar el missatge. Revisa el permís de SMS a Opcions."));
};
$('a-fitxa').onclick = () => mostraFitxa();
$('a-be').onclick = async () => {
  if (ambSms().length) {
    const v = await dialeg({ titol: T_('Estic bé'), html: `<p>${T_('S\'enviarà aquest missatge als teus contactes:')}</p><p class="suau">«${esc(textBe())}»</p>`,
      accions: [{ text: T_('Torna'), valor: null }, { text: T_('Envia i acaba'), valor: 'ok', primari: true }] });
    if (v !== 'ok') return;
    const r = await enviaSms(textBe());
    avis(r.ok ? T_('Avís enviat. Que vagi bé!') : T_("No s'ha pogut enviar el missatge."));
  }
  acabaEmergencia();
};
$('a-acaba').onclick = async () => {
  const v = await dialeg({ titol: T_('Acabar l\'emergència?'), html: `<p>${T_('Es tancarà la pantalla d\'emergència sense avisar ningú més.')}</p>`,
    accions: [{ text: T_('Torna'), valor: null }, { text: T_('Acaba'), valor: 'ok', primari: true }] });
  if (v === 'ok') acabaEmergencia();
};
function acabaEmergencia() { emergenciaOberta = false; provaForcada = false; promUbicacio = null; sirenaOnOff(false); $('activa').hidden = true; }

function htmlFitxa() {
  const f = C.fitxa, fila = (t, v) => (v ? `<dt>${esc(t)}</dt><dd>${esc(v)}</dd>` : '');
  return `<dl class="fitxa">${fila(T_('Nom'), C.nom)}${fila(T_('Grup sanguini'), f.sang)}${fila(T_('Al·lèrgies'), f.alergies)}${fila(T_('Medicació'), f.medicacio)}
    ${fila(T_('Malalties'), f.malalties)}${fila(T_('Altres informacions'), f.altres)}
    ${ambTrucada().length ? fila(T_('Contacte'), ambTrucada().map((c) => `${c.nom} ${c.tel}`).join('\n')) : ''}</dl>`;
}
function mostraFitxa() { dialeg({ titol: T_('Fitxa mèdica'), html: htmlFitxa(), accions: [{ text: T_('Tanca'), valor: null, primari: true }] }); }

$('a-sirena').onclick = () => sirenaOnOff(!sirena);

// ---------------- opcions ----------------
const tria = (nom, valors, actual, etiqueta = (v) => v) =>
  `<div class="botons-tria" data-tria="${nom}">${valors.map((v) => `<button type="button" data-v="${esc(v)}" class="${String(v) === String(actual) ? 'actiu' : ''}">${esc(etiqueta(v))}</button>`).join('')}</div>`;
const inter = (id, titol, sub, on) => `<label class="interruptor"><span>${titol}${sub ? `<small>${sub}</small>` : ''}</span><input type="checkbox" id="${id}" ${on ? 'checked' : ''}></label>`;

function htmlContactes() {
  if (!C.contactes.length) return `<p class="suau">${T_('Encara no hi ha cap contacte.')}</p>`;
  return C.contactes.map((c, i) => {
    const que = [c.sms ? T_('rep missatge') : '', c.truca ? T_('rep trucada') : ''].filter(Boolean).join(' · ') || T_('no rep res');
    return `<div class="contacte" data-i="${i}">
      <div><div class="contacte-nom">${i + 1}. ${esc(c.nom || '—')}</div><div class="contacte-tel">${esc(c.tel)}</div><div class="contacte-que">${esc(que)}</div></div>
      <div class="contacte-botons">
        <button type="button" class="ic-boto" data-acc="amunt" aria-label="${esc(T_('Puja'))}" ${i === 0 ? 'disabled' : ''}><svg class="ic"><use href="#i-amunt"/></svg></button>
        <button type="button" data-acc="edita">${T_('Edita')}</button>
      </div></div>`;
  }).join('');
}

async function obreOpcions() {
  const permisos = NATIU ? `<section class="seccio"><h3>${T_('Permisos del telèfon')}</h3>
      <p class="petit suau">${T_("Perquè l'app pugui trucar, enviar missatges i saber on ets sense haver de tocar res més.")}</p>
      <p id="op-permisos" class="petit"></p>
      <button type="button" id="op-demana-permisos">${T_('Dona els permisos')}</button></section>` : '';
  const f = C.fitxa;
  await dialeg({
    titol: T_('Opcions'),
    html: `
    <section class="seccio"><h3>${T_('Contactes d\'emergència')}</h3>
      <p class="petit suau">${T_('El primer de la llista és el primer a qui es truca. Fes servir la fletxa per canviar l\'ordre.')}</p>
      <div id="op-contactes">${htmlContactes()}</div>
      <button type="button" class="primari" id="op-afegeix"><svg class="ic"><use href="#i-afegeix"/></svg> ${T_('Afegeix un contacte')}</button>
    </section>
    <section class="seccio"><h3>${T_('Quan s\'activa l\'emergència')}</h3>
      <div class="camp"><span>${T_('Trucada automàtica')}</span>
        ${tria('trucaA', ['112', 'contacte', 'res'], C.trucaA, (v) => (v === '112' ? T_('Al {num}', { num: C.numEmergencia || '112' }) : v === 'contacte' ? T_('Al primer contacte') : T_('Cap')))}
        <small>${T_('Al {num} el telèfon sempre demana prémer el botó verd (és una norma d\'Android i d\'iPhone). Als contactes, a Android, la trucada surt sola.', { num: C.numEmergencia || '112' })}</small></div>
      ${inter('op-sms', T_('Envia un missatge amb la ubicació'), T_('Als contactes que tenen marcat «rep missatge». És un SMS normal.'), C.sms)}
      ${inter('op-incfitxa', T_('Afegeix la fitxa mèdica al missatge'), '', C.incloureFitxa)}
      <label class="camp"><span>${T_('Text afegit al missatge (opcional)')}</span><input type="text" id="op-missatge" value="${esc(C.missatge)}" placeholder="${esc(T_('Per exemple: Visc al 2n 1a. La clau és a cal veí.'))}"></label>
    </section>
    <section class="seccio"><h3>${T_('El botó')}</h3>
      <div class="camp"><span>${T_('Segons que cal mantenir-lo premut')}</span>${tria('segons', [1, 2, 3, 5], C.segons)}</div>
      <div class="camp"><span>${T_('Compte enrere per poder cancel·lar')}</span>${tria('compte', [0, 3, 5, 10], C.compte, (v) => (v ? T_('{n} s', { n: v }) : T_('Cap')))}
        <small>${T_('Temps per cancel·lar si l\'has premut sense voler.')}</small></div>
      ${inter('op-so', T_('So'), T_('Xiulets durant el compte enrere.'), C.so)}
      ${inter('op-vibra', T_('Vibració'), '', C.vibra)}
      ${inter('op-rapids', T_('Botons de trucada ràpida'), T_('A la pantalla principal, sota el botó SOS.'), C.rapids)}
    </section>
    <section class="seccio"><h3>${T_('Les meves dades')}</h3>
      <p class="petit suau">${T_('Es queden només al teu telèfon. Es mostren a la «Fitxa mèdica» per als sanitaris.')}</p>
      <label class="camp"><span>${T_('Nom')}</span><input type="text" id="op-nom" value="${esc(C.nom)}" autocomplete="name"></label>
      <label class="camp"><span>${T_('Grup sanguini')}</span><input type="text" id="op-sang" value="${esc(f.sang)}" placeholder="A+, O−…"></label>
      <label class="camp"><span>${T_('Al·lèrgies')}</span><input type="text" id="op-alergies" value="${esc(f.alergies)}"></label>
      <label class="camp"><span>${T_('Medicació')}</span><input type="text" id="op-medicacio" value="${esc(f.medicacio)}"></label>
      <label class="camp"><span>${T_('Malalties')}</span><input type="text" id="op-malalties" value="${esc(f.malalties)}"></label>
      <label class="camp"><span>${T_('Altres informacions')}</span><textarea id="op-altres">${esc(f.altres)}</textarea></label>
    </section>
    <section class="seccio"><h3>${T_('Número d\'emergència')}</h3>
      <label class="camp"><input type="tel" id="op-num" value="${esc(C.numEmergencia)}" inputmode="tel">
        <small>${T_('El 112 funciona a tota la Unió Europea, també sense cobertura de la teva companyia. Canvia\'l només si vius en un altre país.')}</small></label>
    </section>
    <section class="seccio"><h3>${T_('Mode prova')}</h3>
      ${inter('op-prova', T_('Mode prova sempre activat'), T_('No es truca ni s\'envia res de veritat. Ideal per aprendre a fer-la servir.'), C.prova)}
      <button type="button" id="op-fes-prova"><svg class="ic"><use href="#i-escut"/></svg> ${T_('Fes una prova ara')}</button>
    </section>
    ${permisos}
    <section class="seccio"><h3>${T_('Idioma')}</h3>
      <select id="op-llengua" data-no-t>
        <option value="">${T_('Automàtic (el del telèfon)')}</option>
        <option value="ca">Català</option><option value="es">Español</option><option value="fr">Français</option><option value="en">English</option>
      </select>
    </section>
    <section class="seccio"><h3>${T_('Actualitzacions')}</h3>
      <p class="suau petit" data-no-t>Xoriguer SOS ${VERSIO} · ${NATIU ? 'Android' : 'Web'}</p>
      <button type="button" id="op-busca"><svg class="ic"><use href="#i-actualitza"/></svg> ${T_('Busca actualitzacions')}</button>
      <p id="op-versio-res" class="petit" style="min-height:1.2em"></p>
    </section>
    <section class="seccio"><h3>${T_('Quant a')}</h3>
      <p class="petit">${T_('Xoriguer SOS és gratuïta, sense anuncis i sense comptes. Les teves dades no surten del telèfon: només s\'envien els missatges als contactes que tu poses.')}</p>
      <p class="petit suau">${T_('Important: és una ajuda, no un servei d\'emergències. Depèn de la bateria, la cobertura i els permisos del telèfon. Prova-la de tant en tant amb el mode prova. Si pots, truca directament al 112.')}</p>
    </section>`,
    accions: [{ text: T_('Fet'), valor: 'ok', primari: true }],
    obert: (cos, tanca) => {
      const q = (s) => cos.querySelector(s);
      q('#op-llengua').value = C.llengua || '';
      cos.querySelectorAll('[data-tria]').forEach((g) => g.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        const nom = g.dataset.tria, v = b.dataset.v;
        C[nom] = nom === 'trucaA' ? v : Number(v); desa();
        g.querySelectorAll('button').forEach((x) => x.classList.toggle('actiu', x === b));
      }));
      const lliga = (id, fes) => { const el = q(id); el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input', () => { fes(el.type === 'checkbox' ? el.checked : el.value); desa(); }); };
      lliga('#op-sms', (v) => { C.sms = v; });
      lliga('#op-incfitxa', (v) => { C.incloureFitxa = v; });
      lliga('#op-missatge', (v) => { C.missatge = v.trim(); });
      lliga('#op-so', (v) => { C.so = v; });
      lliga('#op-vibra', (v) => { C.vibra = v; if (v) vibra(80); });
      lliga('#op-rapids', (v) => { C.rapids = v; });
      lliga('#op-nom', (v) => { C.nom = v.trim(); });
      for (const k of ['sang', 'alergies', 'medicacio', 'malalties', 'altres']) lliga('#op-' + k, (v) => { C.fitxa[k] = v.trim(); });
      lliga('#op-num', (v) => { C.numEmergencia = telNet(v) || '112'; });
      lliga('#op-prova', (v) => { C.prova = v; });
      lliga('#op-llengua', (v) => { C.llengua = v; guarda('reobreOpcions', 1); setTimeout(() => location.reload(), 30); });
      q('#op-afegeix').onclick = () => { tanca('ok'); editaContacte(-1).then(obreOpcions); };
      q('#op-contactes').addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        const i = +b.closest('.contacte').dataset.i;
        if (b.dataset.acc === 'amunt' && i > 0) { [C.contactes[i - 1], C.contactes[i]] = [C.contactes[i], C.contactes[i - 1]]; desa(); q('#op-contactes').innerHTML = htmlContactes(); }
        if (b.dataset.acc === 'edita') { tanca('ok'); editaContacte(i).then(obreOpcions); }
      });
      q('#op-fes-prova').onclick = () => { tanca('ok'); provaForcada = true; avis(T_('Prova: mantén premut el botó SOS.'), 4000); };
      q('#op-busca').onclick = () => buscaActualitzacio(true);
      if (NATIU) {
        const pinta = (p) => { q('#op-permisos').innerHTML = estatPermisosHTML(p); };
        EM.estatPermisos().then(pinta).catch(() => {});
        q('#op-demana-permisos').onclick = async () => pinta(await demanaPermisos());
      }
    },
  });
}

// Els valors del formulari s'han de llegir abans que el diàleg es buidi: es fa amb un «capturador» als botons.
document.getElementById('dialeg-peu').addEventListener('click', (e) => {
  const cos = $('dialeg-cos'); if (!cos.querySelector('#c-tel')) return;
  if (!e.target.closest('button')) return;
  formContacte = { nom: cos.querySelector('#c-nom').value.trim(), tel: cos.querySelector('#c-tel').value.trim(),
    sms: cos.querySelector('#c-sms').checked, truca: cos.querySelector('#c-truca').checked };
}, true);
let formContacte = null;
/** Formulari d'un contacte (substitueix el diàleg d'opcions; en acabar es tornen a obrir). */
async function editaContacte(i) {
  const nou = i < 0, c = nou ? { nom: '', tel: '', sms: true, truca: true } : { ...C.contactes[i] };
  formContacte = null;
  const v = await dialeg({
    titol: nou ? T_('Contacte nou') : T_('Edita el contacte'),
    html: `<label class="camp"><span>${T_('Nom')}</span><input type="text" id="c-nom" value="${esc(c.nom)}" placeholder="${esc(T_('Per exemple: Maria (filla)'))}"></label>
      <label class="camp"><span>${T_('Telèfon')}</span><input type="tel" id="c-tel" value="${esc(c.tel)}" inputmode="tel" placeholder="600 000 000"></label>
      ${inter('c-sms', T_('Rep el missatge amb la ubicació'), '', c.sms)}
      ${inter('c-truca', T_('Es pot trucar'), T_('Surt com a botó a la pantalla d\'emergència i a la trucada ràpida.'), c.truca)}
      ${nou ? '' : `<p style="margin-top:14px"><button type="button" class="perill" id="c-esborra"><svg class="ic"><use href="#i-paperera"/></svg> ${T_('Esborra aquest contacte')}</button></p>`}`,
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('Desa'), valor: 'ok', primari: true }],
    obert: (cos, tanca) => {
      setTimeout(() => cos.querySelector('#c-nom').focus(), 50);
      const b = cos.querySelector('#c-esborra'); if (b) b.onclick = () => tanca('esborra');
    },
  });
  if (v === 'ok' && formContacte) {
    if (!telNet(formContacte.tel)) { avis(T_('Falta el número de telèfon.')); return editaContacte(i); }
    if (nou) C.contactes.push(formContacte); else C.contactes[i] = formContacte;
    desa();
  } else if (v === 'esborra') {
    const s = await dialeg({ titol: T_('Esborrar el contacte?'), html: `<p>${esc(c.nom || c.tel)}</p>`,
      accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('Esborra'), valor: 'ok', perill: true }] });
    if (s === 'ok') { C.contactes.splice(i, 1); desa(); }
  }
}

// ---------------- permisos (Android) ----------------
function estatPermisosHTML(p) {
  const fila = (ok, t) => `${ok ? '✅' : '⚠️'} ${esc(t)}`;
  return [fila(p.truca === 'granted', T_('Trucar')), fila(p.sms === 'granted', T_('Enviar SMS')), fila(p.ubicacio === 'granted', T_('Ubicació'))].join('<br>');
}
async function demanaPermisos() {
  try { return await EM.demanaPermisos(); } catch { return {}; }
}

// ---------------- guia ----------------
function obreGuia() {
  dialeg({ titol: T_("Guia d'ús"), html: `<div class="guia" data-no-t>${guiaHTML(I18N.llengua, { num: esc(C.numEmergencia || '112'), natiu: NATIU })}</div>`,
    accions: [{ text: T_('Tanca'), valor: null, primari: true }] });
}

// ---------------- benvinguda ----------------
async function benvinguda() {
  const v = await dialeg({
    titol: T_('Benvingut/da a Xoriguer SOS'),
    html: `<p>${T_('Quan necessitis ajuda, <b>mantén premut el botó vermell</b>. L\'app enviarà la teva ubicació als contactes i trucarà al {num}.', { num: esc(C.numEmergencia || '112') })}</p>
      <p>${T_('Abans, posa els contactes que vols que t\'ajudin (fills, veïns, amics) i dona els permisos que et demani el telèfon.')}</p>
      <p class="suau petit">${T_('Pots provar-la tant com vulguis amb el mode prova: no es truca ni s\'envia res.')}</p>`,
    accions: [{ text: T_('Més tard'), valor: null }, { text: T_('Configura ara'), valor: 'ok', primari: true }],
  });
  guarda('benvinguda', 1);
  if (v === 'ok') { if (NATIU) await demanaPermisos(); obreOpcions(); }
}

// ---------------- actualitzacions ----------------
function versioMesNova(a, b) {
  const pa = String(a).split(/[.\s-]/).map((x) => parseInt(x, 10) || 0), pb = String(b).split(/[.\s-]/).map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  return false;
}
async function buscaActualitzacio(manual) {
  const res = document.getElementById('op-versio-res');
  const diu = (t) => { if (res) res.textContent = t; else if (manual) avis(t); };
  // app d'Android: s'actualitza sense reinstal·lar (xoriguer-actualitza.js)
  if (window.XActualitza?.natiu) { await window.XActualitza.comprova(manual, diu); return; }
  if (!NATIU) {
    if (manual) { diu(T_("La web s'actualitza sola: quan l'obres amb connexió ja tens la darrera versió.")); navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {}); }
    return;
  }
  if (!manual && Date.now() - llegeix('ultimaComprovacio', 0) < 20 * 3600e3) return;
  guarda('ultimaComprovacio', Date.now());
  diu(T_('Comprovant…'));
  try {
    const j = await (await fetch(URL_VERSIONS, { cache: 'no-store' })).json();
    if (!j.versio || !j.apk || !versioMesNova(j.versio, VERSIO)) { diu(T_('Ja tens la darrera versió ({v}).', { v: VERSIO })); return; }
    if (!manual && llegeix('versioTancada', '') === j.versio) return;
    if (emergenciaOberta) return;
    const v = await dialeg({
      titol: T_('Hi ha una versió nova'),
      html: `<p>${T_('Hi ha la versió {v} de Xoriguer SOS (tu tens la {a}).', { v: esc(j.versio), a: VERSIO })}</p><p class="suau petit">${T_('Baixa-la i instal·la-la per sobre: no es perden els contactes ni les opcions.')}</p>`,
      accions: [{ text: T_('Més tard'), valor: 'tard' }, { text: T_('Baixa la versió nova'), valor: 'ok', primari: true }],
    });
    if (v === 'ok') window.open(j.apk, '_blank'); else guarda('versioTancada', j.versio);
    diu(T_('Hi ha la versió {v}.', { v: j.versio }));
  } catch { diu(T_("No s'ha pogut comprovar. Tens connexió a Internet?")); }
}

// ---------------- arrencada ----------------
$('b-opcions').onclick = obreOpcions;
$('b-guia').onclick = obreGuia;
$('avis-config').onclick = obreOpcions;
$('versio').textContent = `Xoriguer SOS ${VERSIO}`;

I18N.posa(C.llengua);
I18N.tradueix(document.body);
pinta();

if (APP) {
  APP.addListener('backButton', () => {
    if (!$('dialeg').hidden && tancaDialeg) { tancaDialeg(null); return; }
    if (!$('compte').hidden) { $('cancela').click(); return; }
    if (!$('activa').hidden) return;
    APP.minimizeApp ? APP.minimizeApp() : APP.exitApp();
  });
}
if (!NATIU && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
if (llegeix('reobreOpcions', 0)) { guarda('reobreOpcions', 0); setTimeout(obreOpcions, 50); }
else if (!llegeix('benvinguda', 0)) setTimeout(benvinguda, 400);
else { window.XActualitza?.inicia({ app: 'sos', versio: VERSIO }); setTimeout(() => buscaActualitzacio(false), 4000); }
