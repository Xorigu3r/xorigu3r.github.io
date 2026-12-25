/* Xoriguer Senderisme — Grava i segueix: el motor de gravació és el d'Esport (natiu.js + servei natiu ServeiSortida a l'APK):
 * grava amb la pantalla apagada, avisa de veu i amb vibració si surts de la ruta, quilòmetres, arribada i seguretat (SMS).
 * Aquí: preparació, pantalla de gravació (mapa, dades, perfil, punts d'interès amb foto, avís de fosc) i desar. */
'use strict';

let mapaPrep = null, mapaG = null, GRAVA = { ruta: null };
const G = { actiu: false, punts: [], pois: [], info: {}, linia: null, jo: null, seguir: true, tPoll: null, avisFosc: false };

// ---------------- Preparació ----------------
function iniciaGrava() {
  omplSelectAct($('#g-act'), AJ.act);
  $('#g-veu').checked = !!AJ.veu; $('#g-pantalla').checked = !!AJ.pantalla; $('#g-estalvi').checked = !!AJ.estalvi;
  if (!mapaPrep) {
    mapaPrep = nouMapa('mapa-prep');
    const p = llegeix('darreraPos', null);
    mapaPrep.setView(p || [42.1, 1.8], p ? 15 : 8);
    mapaPrep._ruta = L.layerGroup().addTo(mapaPrep);
  }
  pintaRutaTriada();
  setTimeout(() => mapaPrep.invalidateSize(), 80);
  comencaPrep();
}
EN_VISTA['v-grava'] = iniciaGrava;
function pintaRutaTriada() {
  const r = GRAVA.ruta;
  $('#g-ruta-nom').textContent = r ? r.nom : T_('Cap: només gravar');
  $('#b-treu-ruta').hidden = !r;
  if (!mapaPrep) return;
  mapaPrep._ruta.clearLayers();
  if (r) { dibuixaRuta(mapaPrep._ruta, r.pts, { color: '#6FB7FF' }); const b = RUTA.caixa(r.pts); mapaPrep.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding: [20, 20] }); }
}
function triaRutaPerSeguir(r) { GRAVA.ruta = r; if (r && r.act) AJ.act = r.act; pintaRutaTriada(); }
let gpsBo = null;
function comencaPrep() {
  const xip = $('#gps-xip');
  xip.className = 'gps-xip busca'; $('#gps-txt').textContent = T_('Buscant GPS…'); gpsBo = null;
  ESP.iniciaGps((p) => {
    POS = { lat: p.lat, lon: p.lon, acc: p.acc, alt: p.alt, t: Date.now() };
    guarda('darreraPos', [p.lat, p.lon]);
    gpsBo = p.acc <= 25;
    xip.className = 'gps-xip ' + (gpsBo ? 'be' : 'busca');
    $('#gps-txt').textContent = gpsBo ? T_('GPS a punt (±{m} m)', { m: p.acc }) : T_('GPS feble (±{m} m)', { m: p.acc });
    if (!mapaPrep._jo) { mapaPrep._jo = L.marker([p.lat, p.lon], { icon: icJo(), interactive: false }).addTo(mapaPrep); if (!GRAVA.ruta) mapaPrep.setView([p.lat, p.lon], 15); }
    else mapaPrep._jo.setLatLng([p.lat, p.lon]);
  }).catch(() => { xip.className = 'gps-xip mal'; $('#gps-txt').textContent = T_('Sense GPS'); });
}
function aturaPrep() { ESP.aturaGps().catch(() => {}); }
$('#g-act').addEventListener('change', (e) => { AJ.act = e.target.value; desaAj(); });
$('#g-veu').addEventListener('change', (e) => { AJ.veu = e.target.checked; desaAj(); });
$('#g-pantalla').addEventListener('change', (e) => { AJ.pantalla = e.target.checked; if (AJ.pantalla) { AJ.estalvi = false; $('#g-estalvi').checked = false; } desaAj(); });
$('#g-estalvi').addEventListener('change', (e) => { AJ.estalvi = e.target.checked; if (AJ.estalvi) { AJ.pantalla = false; $('#g-pantalla').checked = false; } desaAj(); });

// ---------------- Configuració per al servei ----------------
function confGrava() {
  const a = RUTA.activitat(AJ.act), e = CALC.esport(a.esport), mi = MI();
  const c = {
    esport: a.esport, ambGps: true, autopausa: AJ.autopausa !== false, llindar: e.llindar || 0.3, circ: 2.1, factor: mi ? 1609.344 : 1000, unitat: uDist(), decimal: LL === 'en' ? '.' : ',',
    canal: T_('Ruta en curs'), titol: T_('Gravant · {a}', { a: T_(a.nom) }), titolPausa: T_('En pausa · {a}', { a: T_(a.nom) }), baro: true,
    veu: !!AJ.veu && AJ.veuCada > 0, veuCada: AJ.veuCada || 1, idioma: LL, estalvi: !!AJ.estalvi,
    plantilla: mi ? T_('Milla {d}. Temps {t}.') : T_('Quilòmetre {d}. Temps {t}.'), plantillaFc: '', pH: T_('hora|hores'), pM: T_('minut|minuts'), pS: T_('segon|segons'),
    txtAutoPausa: T_('Pausa automàtica'), txtRepren: T_('Continuem'),
    txtFora: T_('Compte, estàs fora de la ruta.'), txtTorna: T_('Tornes a ser a la ruta.'), txtArribat: T_('Has arribat al final de la ruta. Bona feina!'), txtForaCurt: T_('Fora de la ruta'),
    txtFalta: mi ? T_('Falten {d} milles.') : T_('Falten {d} quilòmetres.'),
    txtAlarma: T_('Fa estona que no et mous. Estàs bé? Si no respons, enviaré un avís amb la teva posició.'),
    txtAlarmaCaiguda: T_('Sembla que has caigut. Estàs bé? Si no respons, enviaré un avís amb la teva posició.'),
    txtCancelat: T_("D'acord, avís cancel·lat."), txtEnviat: T_("He enviat l'avís amb la teva posició."), txtNoEnviat: T_("No s'ha pogut enviar l'avís."),
    titolAlarma: T_('Estàs bé?'), textAlarma: T_("Si no respons, s'enviarà un SMS amb la teva posició."), txtEsticBe: T_('Estic bé'), canalAlarma: T_('Avís de seguretat'),
  };
  if (GRAVA.ruta) {
    const pts = RUTA.limita(GRAVA.ruta.pts, 3000).map((p) => [+p[0].toFixed(6), +p[1].toFixed(6)]);
    c.ruta = { id: GRAVA.ruta.id, nom: GRAVA.ruta.nom, pts };
  }
  const sg = AJ.seguretat || {};
  if (sg.telefons && (+sg.minuts || sg.caigudes)) c.seguretat = { telefons: sg.telefons, minuts: +sg.minuts || 0, caigudes: !!sg.caigudes, compte: 60,
    missatge: T_('Avís automàtic de Xoriguer Senderisme: potser he tingut un problema a la muntanya. La meva posició:') };
  return c;
}

// ---------------- Començar ----------------
async function comenca() {
  const p = await ESP.demanaPermisos(['ubicacio', 'notificacions']).catch(() => ({}));
  if (!p.ubicacio && !p.ubicacioAprox) {
    if (await confirma(T_("Sense permís d'ubicació no es pot gravar el recorregut. Vols obrir els permisos de l'app?"), T_('Obre els permisos'))) ESP.obreAjustosApp();
    return;
  }
  if (!(await ESP.gpsActiu().catch(() => true))) { if (await confirma(T_('El GPS està apagat. Vols activar-lo?'), T_('Obre els ajustos'))) ESP.obreAjustosGps(); return; }
  if (gpsBo === false && !(await confirma(T_('El senyal GPS encara és feble. Pots començar igualment: el recorregut es començarà a desar quan sigui bo.'), T_('Comença'), T_('Espera')))) return;
  aturaPrep();
  const conf = confGrava();
  guarda('gravant', { act: AJ.act, ruta: GRAVA.ruta ? { id: GRAVA.ruta.id, nom: GRAVA.ruta.nom, pts: GRAVA.ruta.pts, idRemot: GRAVA.ruta.idRemot || null } : null });
  guarda('poisActuals', []);
  try {
    const r = await ESP.comenca(conf);
    obreGravant(r, true);
    if (ESP.natiu) ESP.bateria().then((ok) => { if (!ok && !llegeix('avisBateria', false)) { guarda('avisBateria', true); confirma(T_('Perquè la gravació no es talli amb la pantalla apagada, és millor deixar que l\'app funcioni sense restriccions de bateria. Ho vols fer ara?'), T_('Sí'), T_('Ara no')).then((s) => s && ESP.demanaBateria()); } }).catch(() => {});
  } catch (err) { diu(T_("No s'ha pogut començar: {e}", { e: (err && err.message) || err }), 4000); }
}

// ---------------- Gravant ----------------
function obreGravant(r, nou) {
  const g = llegeix('gravant', {}) || {};
  Object.assign(G, { actiu: true, punts: [], info: {}, seguir: true, avisFosc: false, act: g.act || AJ.act, ruta: g.ruta || null, pois: llegeix('poisActuals', []) || [], directe: g.directe || null, directeT: 0,
    rutaOrig: null, horaTornar: g.horaTornar || 0, tornar15: false, tornarVist: false, eta: null, avisBat: false, batMostres: [] });
  if (G.directe) ESP.directe({ url: COM.directeUrl, id: G.directe.id, clau: G.directe.clau, cada: 60 }).catch(() => {});   // el servei es pot haver reiniciat
  $('#gravant').hidden = false; $('#peu').hidden = true; $('#cap').hidden = true;
  if (!mapaG) {
    mapaG = nouMapa('mapa-grava', { zoomControl: false });
    mapaG.on('dragstart', () => { G.seguir = false; });
  }
  mapaG.setView(r.darrer ? [r.darrer.lat, r.darrer.lon] : llegeix('darreraPos', [42, 1.8]), 16, { animate: false });
  for (const l of [G.capaRuta, G.linia, G.capaPois, G.jo]) if (l) { try { l.remove(); } catch (e) { /* */ } }
  G.capaRuta = L.layerGroup().addTo(mapaG);
  preparaRutaG();
  if (G.horaTornar > Date.now()) enviaHoraTornar();   // el servei es pot haver reiniciat
  G.linia = L.polyline([], { color: '#FFA82E', weight: 5 }).addTo(mapaG);
  G.capaPois = L.layerGroup().addTo(mapaG);
  pintaPoisG();
  G.jo = null;
  setTimeout(() => mapaG.invalidateSize(), 80);
  construeixCeles();
  absorbeix(r);
  if (AJ.pantalla) ESP.pantalla(true).catch(() => {});
  pintaGravant();
  clearInterval(G.tPoll); G.tPoll = setInterval(poll, AJ.estalvi ? 3000 : 1000);   // estalvi: la pantalla s'actualitza menys
  iniciaBateria();
  if (nou) history.pushState({ vista: 'gravant' }, '');
}
/** Ruta que segueixes (G.ruta): preparació, dibuix i fonts d'aigua. També quan canvia a mitja sortida («Torna a l'inici»). */
function preparaRutaG() {
  G.capaRuta.clearLayers();
  G.rutaPrep = null; darrerPerfilG = -1;
  if (G.ruta) {
    G.rutaPrep = CALC.preparaRuta(G.ruta.pts.map((p) => [p[0], p[1]]));
    G.rutaX = RUTA.xifres(G.ruta.pts, G.act, AJ.ritme);
    dibuixaRuta(G.capaRuta, G.ruta.pts, { color: '#6FB7FF', kms: true, d: G.rutaX.d });
  }
  // fonts d'aigua de la ruta que segueixes (no potables fora): «propera font» i avís de veu en apropar-t'hi
  G.fontsRuta = null; G.fontsDites = new Set();
  if (G.ruta && AJ.fonts !== false) {
    const rr = G.ruta;
    fontsRuta(rr.pts, G.rutaX.d).then((ff) => { if (G.ruta === rr) G.fontsRuta = (ff || []).filter((f) => f.potable !== false); }).catch(() => {});
  }
}

// ---------------- Bateria: quant en quedarà en arribar ----------------
async function iniciaBateria() {
  if (G.bateria !== undefined) return;
  G.bateria = null; G.batMostres = [];
  try { if (navigator.getBattery) G.bateria = await navigator.getBattery(); } catch (e) { /* sense dades de bateria */ }
}
/** { n (0-1), carrega, ritme (per ms), hores, arribada (0-1 en arribar, si segueixes una ruta) } segons la darrera hora. */
function bateriaG() {
  const b = G.bateria; if (!b) return null;
  const ara = Date.now(), n = b.level, m = G.batMostres;
  if (b.charging) { m.length = 0; return { n, carrega: true }; }
  if (!m.length || ara - m[m.length - 1][0] > 60000) m.push([ara, n]);
  while (m.length > 2 && ara - m[1][0] > 3600000) m.shift();
  const dt = ara - m[0][0], dn = m[0][1] - n;
  if (dt < 10 * 60000 || dn < 0.02) return { n };
  const ritme = dn / dt;
  return { n, ritme, hores: n / ritme / 3600000, arribada: G.eta ? n - ritme * (G.eta - ara) : null };
}
function pintaExtraG() {
  const parts = [], b = bateriaG();
  if (b) {
    let t = '🔋 ' + Math.round(b.n * 100) + ' %';
    if (b.carrega) t += ' · ' + T_('carregant');
    else if (b.arribada != null) t += ' · ' + T_('en arribar ~{n} %', { n: Math.max(0, Math.round(b.arribada * 100)) });
    else if (b.hores != null) t += ' · ' + T_('per a uns {t}', { t: fDur(b.hores * 60) });
    parts.push(t);
    const poca = b.arribada != null ? b.arribada < 0.1 : b.hores != null && b.hores < 1 && b.n < 0.25;
    if (poca && !G.avisBat) {
      G.avisBat = true;
      const t2 = (b.arribada != null ? T_('Compte: al ritme d\'ara, la bateria no arribarà al final de la ruta.') : T_('Compte: queda poca bateria.'))
        + (AJ.estalvi ? '' : ' ' + T_('Activa el mode estalvi i deixa que la pantalla s\'apagui.'));
      diu(t2, 7000); ESP.parla && ESP.parla(t2).catch(() => {});
    }
  }
  if (G.horaTornar) parts.push('⏰ ' + T_('Tornar a les {h}', { h: fHora(G.horaTornar) }));
  if (AJ.estalvi) parts.push('🍃 ' + T_('Estalvi'));
  const el = $('#g-extra');
  el.hidden = !parts.length;
  el.textContent = parts.join('   ');
  // hora de tornar (a l'APK la veu i la vibració les fa el servei, també amb la pantalla apagada)
  const h = G.horaTornar, ara = Date.now();
  if (h && !G.tornar15 && ara >= h - 15 * 60000 && ara < h) {
    G.tornar15 = true;
    const t = T_('D\'aquí a 15 minuts és l\'hora de tornar.');
    diu(t, 6000); if (!ESP.natiu && ESP.parla) ESP.parla(t).catch(() => {});
  }
  if (h && !G.tornarVist && ara >= h) {
    G.tornarVist = true; G.tornar15 = true;
    const t = T_('És l\'hora de tornar. Gira cua per arribar amb llum i amb forces.');
    if (!ESP.natiu && ESP.parla) ESP.parla(t).catch(() => {});
    confirma(t + ' ' + T_('Vols que et guiï de tornada a l\'inici pel camí que has fet?'), T_('↩ Torna a l\'inici'), T_('Continuo')).then((si) => { if (si) ACCIONS.gTornaFes(); });
  }
}
function enviaHoraTornar() {
  ESP.horaTornar(G.horaTornar || 0, T_('D\'aquí a 15 minuts és l\'hora de tornar.'), T_('És l\'hora de tornar. Gira cua per arribar amb llum i amb forces.')).catch(() => {});
}
function desaGravantG() {
  const g = llegeix('gravant', {}) || {};
  g.horaTornar = G.horaTornar || 0;
  g.ruta = G.ruta ? { id: G.ruta.id, nom: G.ruta.nom, pts: G.ruta.pts, idRemot: G.ruta.idRemot || null } : null;
  guarda('gravant', g);
}
function tancaGravant() {
  G.actiu = false; clearInterval(G.tPoll); G.tPoll = null;
  $('#gravant').hidden = true; $('#peu').hidden = false; $('#cap').hidden = false;
  ESP.pantalla(false).catch(() => {});
}
function absorbeix(r) {
  if (r.punts && r.punts.length) for (const p of r.punts) { G.punts.push(p); G.linia.addLatLng([p[1], p[2]]); }
  G.info = r;
}
/** Seguiment en directe al navegador (a l'APK ho fa el servei natiu, també amb la pantalla apagada). */
function enviaDirecte() {
  const d = G.info && G.info.darrer;
  if (!G.directe || ESP.natiu || !d || Date.now() - G.directeT < 60000) return;
  G.directeT = Date.now();
  COM.directePosa({ id: G.directe.id, clau: G.directe.clau, lat: d.lat, lon: d.lon, alt: d.alt, acc: d.acc }).catch(() => {});
}
async function aturaDirecte() {
  if (!G.directe) return;
  const x = G.directe; G.directe = null;
  const g = llegeix('gravant', {}) || {}; delete g.directe; guarda('gravant', g);
  await ESP.directe({}).catch(() => {});
  COM.directeTanca(x.id, x.clau).catch(() => {});
}
async function poll() {
  enviaDirecte();
  if (!G.actiu || document.hidden) return;
  try {
    const r = await ESP.estat(G.punts.length, 1e9, 1e9, 1e9);
    if (r.estat === 'atur' && !r.nPunts && !r.inici) { tancaGravant(); return; }
    if (r.nPunts < G.punts.length) { G.punts = []; G.linia.setLatLngs([]); absorbeix(await ESP.estat(0, 1e9, 1e9, 1e9)); } else absorbeix(r);
    pintaGravant();
  } catch (e) { /* */ }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && G.actiu) poll(); });

const CELS_G = () => (G.ruta
  ? [['temps', 'Temps en moviment', true], ['dist', 'Distància'], ['falta', 'Falta'], ['eta', 'Arribada'], ['desn', 'Desnivell +'], ['pfalta', 'Pujada que falta'], ['alt', 'Altitud']]
  : [['temps', 'Temps en moviment', true], ['dist', 'Distància'], ['desn', 'Desnivell +'], ['alt', 'Altitud'], ['ritme', 'Ritme mitjà'], ['hora', 'Hora'], ['posta', 'Posta de sol']]);
function construeixCeles() {
  $('#g-graella').innerHTML = CELS_G().map(([k, t, gran]) => `<div class="g-cel${gran ? ' gran' : ''}"><small>${esc(T_(t))}</small><b data-k="${k}">–</b></div>`).join('');
}
const posa = (k, v) => { const b = $(`#g-graella [data-k="${k}"]`); if (b) b.textContent = v; };
function desnivellG() {
  const alt = G.punts.filter((p) => p[3] != null && (p[4] == null || p[4] <= 30)).map((p) => p[3]);
  return RUTA.desnivells(RUTA.suavitza(alt, 3), 5).pos;
}
function pintaGravant() {
  const r = G.info || {}, d = r.darrer;
  const estat = r.estat === 'pausa' ? 'pausa' : r.autoPausat ? 'auto' : 'grava';
  $('#b-pausa').textContent = estat === 'pausa' ? '▶ ' + T_('Continua') : '⏸ ' + T_('Pausa');
  $('#b-acaba').hidden = estat !== 'pausa';
  $('#g-estat').textContent = estat === 'pausa' ? T_('En pausa') : estat === 'auto' ? T_('Aturat') : d && Date.now() - d.t < 15000 ? `● ${T_('Gravant')} · GPS ±${Math.round(d.acc)} m` : `● ${T_('Gravant')} · ${T_('sense GPS')}`;
  posa('temps', fCrono(r.moviment || 0));
  posa('dist', `${fDist(r.distancia || 0)} ${uDist()}`);
  const pos = desnivellG();
  posa('desn', `${fAlt(pos)} ${uAlt()}`);
  posa('alt', d && d.alt != null ? `${fAlt(d.alt)} ${uAlt()}` : '–');
  posa('hora', fHora(Date.now()));
  if (d) { const s = RUTA.sol(Date.now(), d.lat, d.lon); posa('posta', s ? fHora(s.posta) : '–'); }
  const km = (r.distancia || 0) / (MI() ? 1609.344 : 1000);
  posa('ritme', km > 0.2 ? fCrono((r.moviment || 0) / km) + '/' + uDist() : '–');
  if (d) {
    if (!G.jo) G.jo = L.marker([d.lat, d.lon], { icon: icJo(), interactive: false, zIndexOffset: 1000 }).addTo(mapaG); else G.jo.setLatLng([d.lat, d.lon]);
    if (G.seguir) mapaG.panTo([d.lat, d.lon], { animate: true });
  }
  // ruta: progrés, què falta, arribada, fora de ruta
  const ambRuta = !!G.rutaPrep;
  $('#g-ruta-prog').hidden = !ambRuta;
  if (ambRuta) {
    const tot = r.rutaTotal || G.rutaPrep.total, prog = r.progM != null ? r.progM : 0;
    $('#g-prog-barra').style.width = Math.min(100, prog / tot * 100) + '%';
    const falta = Math.max(0, tot - prog);
    posa('falta', `${fDist(falta)} ${uDist()}`);
    // temps que falta: MIDE del que queda, ajustat al teu ritme d'avui
    const x = G.rutaX, iA = RUTA.idxDist(x.d, prog);
    const resta = G.ruta.pts.slice(iA);
    const xr = resta.length > 1 ? RUTA.xifres(resta, G.act, AJ.ritme) : { min: 0 };
    let f = 1;
    if (prog > 1000 && r.moviment > 600000) { const fet = RUTA.xifres(G.ruta.pts.slice(0, iA + 1), G.act, AJ.ritme); if (fet.min > 0) f = Math.max(0.5, Math.min(2, r.moviment / 60000 / fet.min)); }
    const eta = Date.now() + xr.min * f * 60000;
    posa('eta', falta < 50 ? '✓' : fHora(eta));
    G.eta = falta < 50 ? null : eta;
    posa('pfalta', xr.pos != null ? `${fAlt(xr.pos || 0)} ${uAlt()}` : '–');
    // avís de fosc
    if (AJ.fosc !== false && !G.avisFosc && d && falta > 500) {
      const s = RUTA.sol(Date.now(), d.lat, d.lon);
      if (s && Date.now() < s.posta && eta > s.posta) {
        G.avisFosc = true;
        const t = T_('Compte: al ritme d\'ara arribaràs cap a les {h} i el sol es pon a les {p}.', { h: fHora(eta), p: fHora(s.posta) });
        diu(t, 6000); ESP.parla && ESP.parla(t).catch(() => {});
      }
    }
    const fora = !!r.fora;
    $('#g-fora').hidden = !fora;
    if (fora) $('#g-fora-m').textContent = r.foraM > 0 ? `${fAlt(r.foraM)} ${uAlt()}` : '';
    pintaPerfilG(prog);
    pintaFontG(prog, fora);
  } else { $('#g-fora').hidden = true; $('#g-perfil').hidden = true; $('#g-font').hidden = true; G.eta = null; }
  pintaExtraG();
  // alarma de seguretat
  const al = r.alarma != null && r.alarma >= 0;
  $('#g-alarma').hidden = !al;
  if (al) { $('#g-alarma-txt').textContent = r.motiuAlarma === 'caiguda' ? T_('Sembla que has caigut.') : T_('Fa estona que no et mous.'); $('#g-alarma-compte').textContent = r.alarma + ' s'; }
}
/** Propera font de la ruta (la que no consta seca) i avís de veu uns 250 m abans. */
function properaFontG(prog) {
  return (G.fontsRuta || []).find((f) => f.km > prog - 30 && (ESTAT_FONTS.get(f.id) || {}).estat !== 'seca');
}
function pintaFontG(prog, fora) {
  const f = properaFontG(prog), el = $('#g-font');
  el.hidden = !f;
  if (!f) return;
  const falta = Math.max(0, f.km - prog);
  el.textContent = falta < 60 ? T_('💧 Ets a la font: {n}', { n: f.nom || T_(MENA_FONT[f.mena]) })
    : T_('💧 Propera font: {d} {u} · {n}', { d: fDist(falta), u: uDist(), n: f.nom || T_(MENA_FONT[f.mena]) });
  if (!fora && falta > 0 && falta < 250 && !G.fontsDites.has(f.id)) {
    G.fontsDites.add(f.id);
    if (AJ.veu !== false) {
      const t = T_('D\'aquí a {m} metres hi ha una font.', { m: Math.round(falta / 50) * 50 || 50 });
      diu(t, 4000); ESP.parla && ESP.parla(t).catch(() => {});
    }
  }
}
let darrerPerfilG = -1;
function pintaPerfilG(prog) {
  if (!G.rutaX.teAlt) { $('#g-perfil').hidden = true; return; }
  if (Math.abs(prog - darrerPerfilG) < 30 && !$('#g-perfil').hidden) return;
  darrerPerfilG = prog;
  const pf = RUTA.perfil(G.ruta.pts, G.rutaX.d, { alt: 80, marca: prog, fDist: (m) => fDist(m), fAlt: (a) => (MI() ? a * 3.28084 : a) });
  $('#g-perfil').hidden = !pf;
  if (pf) $('#g-perfil').innerHTML = pf.svg;
}

// ---------------- Punts d'interès ----------------
let POI_NOU = null;
function obreModalPoi(lat, lon, ele) {
  POI_NOU = { id: 'p' + Date.now(), lat, lon, ele, tipus: 'foto', nom: '', desc: '', foto: null, t: Date.now() };
  $('#poi-tipus').innerHTML = RUTA.TIPUS_POI.map((t) => `<button data-tipus="${t.id}" class="${t.id === 'foto' ? 'actiu' : ''}"><span>${t.icona}</span>${esc(T_(t.nom))}</button>`).join('');
  $('#poi-nom').value = ''; $('#poi-desc').value = ''; $('#poi-foto-ok').hidden = true;
  obreModal('m-poi');
}
$('#poi-tipus').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tipus]'); if (!b || !POI_NOU) return;
  POI_NOU.tipus = b.dataset.tipus;
  $$('#poi-tipus button').forEach((x) => x.classList.toggle('actiu', x === b));
});
/** Redueix una foto (≤ 1600 px, JPEG): en passar pel canvas es perden les dades EXIF, també la ubicació. */
function redueixFoto(f, max = 1600) {
  return new Promise((ok, ko) => {
    const img = new Image(), u = URL.createObjectURL(f);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u);
      c.toBlob((b) => (b ? ok(b) : ko(new Error('foto'))), 'image/jpeg', 0.8);
    };
    img.onerror = () => { URL.revokeObjectURL(u); ko(new Error('foto')); };
    img.src = u;
  });
}
$('#poi-fitxer').addEventListener('change', async (e) => {
  const f = e.target.files[0]; if (!f || !POI_NOU) return;
  try { const b = await redueixFoto(f); const id = 'f' + Date.now(); await DB.posa('fotos', { id, blob: b }); POI_NOU.foto = id; $('#poi-foto-ok').hidden = false; }
  catch (err) { diu(T_('No s\'ha pogut llegir la foto.')); }
});
function pintaPoisG() {
  if (!G.capaPois) return;
  G.capaPois.clearLayers();
  for (const p of G.pois) G.capaPois.addLayer(L.marker([p.lat, p.lon], { icon: icPoi(p.tipus) }).bindPopup(() => popupPoi(p)));
}
Object.assign(ACCIONS, {
  poiFoto() { $('#poi-fitxer').value = ''; $('#poi-fitxer').click(); },
  poiDesa() {
    if (!POI_NOU) return;
    POI_NOU.nom = $('#poi-nom').value.trim(); POI_NOU.desc = $('#poi-desc').value.trim();
    G.pois.push(POI_NOU); guarda('poisActuals', G.pois); pintaPoisG();
    POI_NOU = null; tancaModal(); diu(T_('Punt desat'));
  },
  gPoi() {
    const d = G.info && G.info.darrer;
    if (!d) { diu(T_('Encara no hi ha posició GPS.')); return; }
    obreModalPoi(d.lat, d.lon, d.alt);
  },
});

// ---------------- Botons de la gravació ----------------
Object.assign(ACCIONS, {
  gCentra() { G.seguir = true; const d = G.info && G.info.darrer; if (d) mapaG.setView([d.lat, d.lon], Math.max(15, mapaG.getZoom())); },
  async gPausa() {
    const r = G.info.estat === 'pausa' ? await ESP.repren(true) : await ESP.pausa(true);
    Object.assign(G.info, { estat: r.estat, pauses: r.pauses }); pintaGravant();
  },
  async gAcaba() {
    if (!(await confirma(T_('Vols acabar la ruta?'), T_('Acaba'), T_('Encara no')))) return;
    const r = await ESP.atura().catch(() => null);
    if (!r) return;
    const pts = (r.punts || []).filter((p) => p[4] == null || p[4] <= 40).map((p) => [p[1], p[2], p[3]]);
    if (pts.length < 2) {
      if (await confirma(T_('No s\'ha gravat cap recorregut. La vols descartar?'), T_('Descarta'), T_('Continua gravant'))) { await aturaDirecte(); await ESP.allibera(); tancaGravant(); mostra('v-grava'); }
      else await ESP.continua();
      return;
    }
    aturaDirecte();
    const nom = await nomLloc(pts[0][0], pts[0][1]).catch(() => '');
    const ruta = {
      id: 'r' + r.inici, font: 'meva', origen: 'gravada', creada: r.inici, act: G.act, nom: nom ? T_('{a} per {l}', { a: T_(RUTA.activitat(G.act).nom), l: nom }) : T_(RUTA.activitat(G.act).nom),
      desc: '', pts, pois: G.pois.slice(), gravacio: { inici: r.inici, fi: Date.now(), moviment: r.moviment, m: r.distancia, punts: (r.punts || []).length }, seguida: (G.rutaOrig || G.ruta) ? (G.rutaOrig || G.ruta).id : null, seguidaRemot: (G.rutaOrig || G.ruta) ? (G.rutaOrig || G.ruta).idRemot : null,
    };
    obreDesa(ruta, 'gravada');
  },
  gMes() {
    llistaModal(T_('Opcions'), [
      ['gDirecte', '📡 ' + (G.directe ? T_('Comparteixes on ets en directe') : T_('Comparteix on ets en directe'))],
      ['gTorna', '↩ ' + T_('Torna a l\'inici pel mateix camí')],
      ['gHoraTornar', '⏰ ' + (G.horaTornar ? T_('Hora de tornar: {h}', { h: fHora(G.horaTornar) }) : T_('Hora de tornar'))],
      ['gEstalviTogg', '🍃 ' + (AJ.estalvi ? T_('Treu el mode estalvi de bateria') : T_('Mode estalvi de bateria'))],
      ['gVeuOnSoc', '🔊 ' + T_('Digues on sóc i què falta')],
      ['obreSos', '🆘 ' + T_('Emergència i coordenades')],
      ['gPantallaTogg', (AJ.pantalla ? '🌙 ' + T_('Deixa que la pantalla s\'apagui') : '☀️ ' + T_('Mantén la pantalla encesa'))],
      ['triaCapa', '🗺 ' + T_('Tipus de mapa')],
    ].map(([f, t]) => `<button class="fila-boto" data-fes="${f}">${esc(t)}</button>`).join(''));
  },
  gVeuOnSoc() {
    tancaModal();
    const r = G.info || {}, d = r.darrer;
    const parts = [T_('Portes {d} {u} en {t}.', { d: fDist(r.distancia || 0), u: uDist() === 'km' ? T_('quilòmetres') : T_('milles'), t: fDur((r.moviment || 0) / 60000) })];
    if (d && d.alt != null) parts.push(T_('Ets a {a} metres.', { a: Math.round(d.alt) }));
    if (G.rutaPrep && r.progM != null) parts.push(T_('Falten {d} {u}.', { d: fDist(Math.max(0, (r.rutaTotal || G.rutaPrep.total) - r.progM)), u: uDist() === 'km' ? T_('quilòmetres') : T_('milles') }));
    const fo = G.rutaPrep && r.progM != null ? properaFontG(r.progM) : null;
    if (fo) parts.push(T_('La propera font és a {d} {u}.', { d: fDist(Math.max(0, fo.km - r.progM)), u: uDist() === 'km' ? T_('quilòmetres') : T_('milles') }));
    const t = parts.join(' ');
    diu(t, 5000);
    if (ESP.parla) ESP.parla(t).catch(() => {});
  },
  async gDirecte() {
    tancaModal();
    if (G.directe) {
      llistaModal(T_('Comparteixes on ets en directe'), `<p class="suau petit">${esc(T_('Qui tingui l\'enllaç veu on ets fins que acabis la ruta.'))}</p>`
        + [['gDirecteEnllac', '🔗 ' + T_('Torna a enviar l\'enllaç')], ['gDirecteAtura', '⏹ ' + T_('Deixa de compartir')]].map(([f, t]) => `<button class="fila-boto" data-fes="${f}">${esc(t)}</button>`).join(''));
      return;
    }
    if (!(await confirma(T_('Es crearà un enllaç perquè la família o els amics vegin on ets en un mapa, actualitzat cada minut, fins que acabis la ruta (24 hores com a molt). Qui tingui l\'enllaç veurà la teva posició. Continuo?'), T_('Crea l\'enllaç'), T_('No')))) return;
    try {
      const c = jo(true);
      const j = await COM.directeObre(c.sobrenom || AJ.sobrenom || '');
      G.directe = { id: j.id, clau: j.clau };
      const g = llegeix('gravant', {}) || {}; g.directe = G.directe; guarda('gravant', g);
      await ESP.directe({ url: COM.directeUrl, id: j.id, clau: j.clau, cada: 60 }).catch(() => {});
      G.directeT = 0; enviaDirecte();
      ACCIONS.gDirecteEnllac();
    } catch (e) { diu(errText(e), 4000); }
  },
  gDirecteEnllac() {
    if (MODAL) tancaModal();
    if (!G.directe) return;
    comparteixText(T_('Segueix on sóc mentre camino: {u}', { u: 'https://xoriguer.dev/xoriguer-senderisme/directe.html#' + G.directe.id }), T_('On sóc'));
  },
  async gDirecteAtura() { tancaModal(); await aturaDirecte(); diu(T_('Ja no comparteixes on ets.')); },
  gPantallaTogg() {
    tancaModal(); AJ.pantalla = !AJ.pantalla;
    if (AJ.pantalla && AJ.estalvi) { AJ.estalvi = false; ESP.estalvi(false).catch(() => {}); clearInterval(G.tPoll); G.tPoll = setInterval(poll, 1000); }
    desaAj(); ESP.pantalla(AJ.pantalla).catch(() => {}); pintaExtraG();
  },
  gEstalviTogg() {
    tancaModal();
    AJ.estalvi = !AJ.estalvi;
    if (AJ.estalvi) { AJ.pantalla = false; ESP.pantalla(false).catch(() => {}); }
    desaAj();
    ESP.estalvi(AJ.estalvi).catch(() => {});
    clearInterval(G.tPoll); G.tPoll = setInterval(poll, AJ.estalvi ? 3000 : 1000);
    diu(AJ.estalvi ? T_('Mode estalvi: el GPS mira la posició menys sovint i la pantalla es pot apagar. El recorregut serà una mica menys detallat.') : T_('Mode estalvi tret.'), 5000);
    pintaExtraG();
  },
  gHoraTornar() {
    tancaModal();
    const r = G.info || {}, d = r.darrer, ara = Date.now();
    // proposta: tornar a temps d'arribar amb llum (el que has trigat fins ara + mitja hora de marge abans de la posta)
    let sug = ara + 2 * 3600000;
    const s = d ? RUTA.sol(ara, d.lat, d.lon) : null;
    if (s && s.posta > ara) sug = s.posta - (r.moviment || 0) - 30 * 60000;
    if (sug < ara + 20 * 60000) sug = ara + 60 * 60000;
    const v = G.horaTornar || Math.round(sug / 300000) * 300000;
    const hh = (t) => { const x = new Date(t); return String(x.getHours()).padStart(2, '0') + ':' + String(x.getMinutes()).padStart(2, '0'); };
    llistaModal(T_('Hora de tornar'), `<p class="suau petit">${esc(T_('Tria a quina hora has de girar cua, encara que no hagis arribat al cim. T\'avisaré 15 minuts abans i a l\'hora, amb veu i vibració, també amb la pantalla apagada.'))}</p>`
      + (s && s.posta > ara ? `<p class="suau petit">${esc(T_('Avui el sol es pon a les {p}. Fins ara has caminat {t}: tornar pel mateix camí et costarà més o menys el mateix.', { p: fHora(s.posta), t: fDur((r.moviment || 0) / 60000) }))}</p>` : '')
      + `<input type="time" id="g-hora-in" value="${hh(v)}" style="font-size:1.6rem;width:100%;margin:8px 0 12px">`
      + `<button class="primari ample" data-fes="gHoraDesa">${esc(T_('Desa l\'hora'))}</button>`
      + (G.horaTornar ? `<button class="fila-boto" data-fes="gHoraTreu">${esc(T_('Treu l\'hora de tornar'))}</button>` : ''));
  },
  gHoraDesa() {
    const v = ($('#g-hora-in').value || '').split(':');
    if (v.length < 2) return;
    const t = new Date(); t.setHours(+v[0], +v[1], 0, 0);
    if (t.getTime() <= Date.now() && t.getTime() + 864e5 - Date.now() < 12 * 3600000) t.setDate(t.getDate() + 1);   // passada la mitjanit
    if (t.getTime() <= Date.now()) { diu(T_('Aquesta hora ja ha passat.')); return; }
    tancaModal();
    G.horaTornar = t.getTime(); G.tornar15 = false; G.tornarVist = false;
    desaGravantG(); enviaHoraTornar(); pintaExtraG();
    diu(T_('D\'acord: a les {h} t\'avisaré que és l\'hora de tornar.', { h: fHora(G.horaTornar) }), 4000);
  },
  gHoraTreu() { tancaModal(); G.horaTornar = 0; desaGravantG(); enviaHoraTornar(); pintaExtraG(); },
  gTorna() { tancaModal(); ACCIONS.gTornaFes(true); },
  /** Torna a l'inici pel camí que has fet: la tornada passa a ser la ruta que segueixes (avís si te'n surts, què falta, arribada). */
  async gTornaFes(pregunta) {
    const pts = G.punts.filter((p) => p[4] == null || p[4] <= 30).map((p) => [p[1], p[2], p[3]]);
    const x = pts.length > 1 ? RUTA.xifres(pts) : null;
    if (!x || x.m < 100) { diu(T_('Encara no has fet prou camí per tornar enrere.')); return; }
    if (pregunta && !(await confirma(T_('Et guiaré fins a l\'inici pel camí que has fet ({d} {u}). Si te\'n surts, t\'avisaré.', { d: fDist(x.m), u: uDist() }), T_('↩ Torna a l\'inici'), T_('No')))) return;
    const rev = RUTA.limita(pts, 3000).slice().reverse();
    if (!G.rutaOrig) G.rutaOrig = G.ruta;
    if (G.horaTornar && G.horaTornar <= Date.now() + 15 * 60000) { G.horaTornar = 0; enviaHoraTornar(); }   // ja has girat cua
    G.ruta = { id: 'tornada', nom: T_('Tornada a l\'inici'), act: G.act, pts: rev };
    G.avisFosc = false;
    preparaRutaG();
    await ESP.posaRuta(rev.map((p) => [+p[0].toFixed(6), +p[1].toFixed(6)])).catch(() => {});
    desaGravantG();
    construeixCeles(); pintaGravant();
    const t = T_('D\'acord: et guio de tornada a l\'inici.');
    diu(t, 4000); ESP.parla && ESP.parla(t).catch(() => {});
  },
  async esticBe() { await ESP.esticBe().catch(() => {}); $('#g-alarma').hidden = true; },
  comenca,
  triaRutaSegueix() {
    DB.llista('rutes').then((rs) => {
      rs.sort((a, b) => (b.desadaEl || b.creada || 0) - (a.desadaEl || a.creada || 0));
      llistaModal(T_('Tria la ruta que vols seguir'), rs.length ? rs.map((r) => `<button class="fila-boto" data-fes="triaRutaId" data-id="${esc(r.id)}">${RUTA.activitat(r.act).icona} <span class="espai">${esc(r.nom)}</span></button>`).join('')
        : `<p class="suau">${esc(T_('Encara no tens rutes. Busca\'n una a «Descobreix», planifica-la o importa un GPX.'))}</p>`);
    });
  },
  async triaRutaId(b) { const r = await DB.agafa('rutes', b.dataset.id); tancaModal(); if (r) triaRutaPerSeguir(r); },
  treuRutaSegueix() { triaRutaPerSeguir(null); },
});

// ---------------- Desar (gravades, planificades, importades i editar) ----------------
let DESA = null;
function obreDesa(r, mode) {
  DESA = { r, mode };
  const x = RUTA.xifres(r.pts, r.act, AJ.ritme);
  const xf = (t, v, u) => `<div class="xifra"><small>${esc(t)}</small><b>${esc(v)}${u ? `<i>${esc(u)}</i>` : ''}</b></div>`;
  $('#desa-xifres').innerHTML = [xf(T_('Distància'), fDist(x.m), uDist()), x.teAlt ? xf(T_('Desnivell +'), fAlt(x.pos), uAlt()) : '',
    r.gravacio ? xf(T_('Temps en moviment'), fDur(r.gravacio.moviment / 60000)) : xf(T_('Durada estimada'), fDur(x.min)), (r.pois || []).length ? xf(T_('Punts d\'interès'), String(r.pois.length)) : ''].join('');
  $('#d-nom').value = r.nom || '';
  omplSelectAct($('#d-act'), r.act);
  omplSelectDific($('#d-dific'), r.dific || 0, 'Automàtica ({d})');
  $('#d-dific option[value="0"]').textContent = T_('Automàtica ({d})', { d: nomDific(x.dific) });
  $('#d-desc').value = r.desc || '';
  $('#d-publica').checked = !!r.idRemot;
  $('#d-publica').closest('label').hidden = false;
  $('.full-in h1', $('#desa')).textContent = mode === 'edita' ? T_('Edita la ruta') : T_('Desa la ruta');
  $('[data-fes="desaDescarta"]').textContent = mode === 'edita' ? T_('Cancel·la') : T_('Descarta');
  $('#desa').hidden = false;
  history.pushState({ vista: 'desa' }, '');
}
Object.assign(ACCIONS, {
  async desaDescarta() {
    const m = DESA && DESA.mode;
    if (m === 'gravada' && !(await confirma(T_('Segur que vols descartar la ruta gravada? Es perdrà.'), T_('Descarta-la'), T_('No')))) return;
    if (m === 'gravada') { for (const p of DESA.r.pois || []) if (p.foto) DB.treu('fotos', p.foto).catch(() => {}); await ESP.allibera(); tancaGravant(); guarda('poisActuals', []); }
    $('#desa').hidden = true; DESA = null;
    history.back();
    if (m === 'gravada') setTimeout(() => mostra('v-grava'), 50);
  },
  async desaRuta() {
    if (!DESA) return;
    const { r, mode } = DESA;
    r.nom = $('#d-nom').value.trim() || r.nom || T_('Ruta');
    r.act = $('#d-act').value; r.dific = +$('#d-dific').value || null; r.desc = $('#d-desc').value.trim();
    const publica = $('#d-publica').checked;
    await DB.posa('rutes', r);
    if (mode === 'gravada') { await ESP.allibera(); tancaGravant(); guarda('poisActuals', []); guarda('gravant', null); }
    if (mode === 'planificada') { PL.wps = []; PL.segs = []; desaPl(); if (capaPl) pintaPl(); }
    $('#desa').hidden = true; DESA = null;
    diu(T_('Ruta desada'));
    obreFitxa({ font: 'meva', id: r.id }, true);
    history.replaceState({ vista: 'v-fitxa' }, '');
    // després: altitud del terreny (la del GPS és poc precisa), «l'he feta» i publicar
    if (mode === 'gravada') {
      try { r.pts = await RUTA.omplAltitud(r.pts); r.altOk = true; await DB.posa('rutes', r); if (FITXA && FITXA.r.id === r.id) { FITXA.r = r; pintaFitxa(true); } } catch (e) { /* sense connexió */ }
      if (r.seguidaRemot) COM.feta(r.seguidaRemot).then(() => { const f = llegeix('fetes', {}); f[r.seguidaRemot] = Date.now(); guarda('fetes', f); }).catch(() => {});
    }
    if (publica && !(await comprovaRepetida(r))) diu(T_('No s\'ha publicat. La ruta és al mòbil i la pots publicar més tard des del menú de la fitxa.'), 5000);
    else if (publica) {
      diu(T_('Publicant…'), 8000);
      try { r.idRemot = await COM.publica(r); await DB.posa('rutes', r); diu(T_('Publicada. Gràcies per compartir-la!'), 3500); if (FITXA && FITXA.r.id === r.id) { FITXA.r = r; pintaFitxa(true); } }
      catch (e) { diu(errText(e) + ' ' + T_('La ruta s\'ha desat al mòbil; la pots publicar més tard des del menú de la fitxa.'), 6000); }
    } else if (!publica && r.idRemot && mode === 'edita') {
      if (await confirma(T_('Aquesta ruta està publicada. Vols treure-la de la comunitat?'), T_('Treu-la'), T_('Deixa-la publicada'))) { try { await COM.esborra(r.idRemot); r.idRemot = null; await DB.posa('rutes', r); } catch (e) { diu(errText(e), 4000); } }
      else { try { await COM.publica(r); } catch (e) { /* s'actualitzarà en un altre moment */ } }
    }
  },
});

// ---------------- Ruta que no es va acabar de desar ----------------
async function miraPendent() {
  const p = await ESP.pendent().catch(() => ({ hiHa: false }));
  if (p.grava) { const r = await ESP.estat(0, 1e9, 1e9, 1e9); obreGravant(r, true); return; }
  if (!p.hiHa) return;
  $('#avis-pendent').hidden = false;
  $('#pendent-info').textContent = T_('Començada el {d} a les {h} · {km} {u}', { d: dataCurta(p.inici), h: fHora(p.inici), km: fDist(p.distancia || 0), u: uDist() });
  mostra('v-grava');
}
Object.assign(ACCIONS, {
  async pendentContinua() { const r = await ESP.continua(); $('#avis-pendent').hidden = true; obreGravant(r, true); },
  async pendentDesa() { const r = await ESP.continua(); $('#avis-pendent').hidden = true; obreGravant(r, true); await ESP.pausa(false); ACCIONS.gAcaba(); },
  async pendentDescarta() {
    if (!(await confirma(T_('Segur que vols descartar la ruta gravada? Es perdrà.'), T_('Descarta-la'), T_('No')))) return;
    await ESP.allibera(); guarda('poisActuals', []); $('#avis-pendent').hidden = true;
  },
});
