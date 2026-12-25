/* Xoriguer Senderisme — pont (motor de gravació copiat d'Esport) amb el mòbil.
 * A l'APK: connector natiu XoriguerSenderisme (servei en primer pla que grava amb la pantalla apagada; sensors BLE:
 * pulsòmetre, velocitat/cadència i potència, diversos alhora).
 * Al navegador: GPS del navegador i Web Bluetooth (Chrome). Grava només amb la pantalla encesa. Serveix per provar-ho. */
'use strict';
(function (g) {
  const C = g.Capacitor;
  const natiu = !!(C && C.isNativePlatform && C.isNativePlatform());
  const P = natiu ? ((C.Plugins && C.Plugins.XoriguerSenderisme) || (C.registerPlugin && C.registerPlugin('XoriguerSenderisme'))) : null;

  const oients = new Set();
  const avisa = (i) => oients.forEach((f) => { try { f(i); } catch (e) { /* */ } });

  if (natiu) {
    P.addListener('sensors', avisa);
    const oientsAccio = new Set();
    P.addListener('accio', (e) => oientsAccio.forEach((f) => { try { f(e.accio); } catch (x) { /* */ } }));
    let gpsH = null, dispH = null, fiH = null;
    g.ESP = {
      natiu: true,
      permisos: () => P.permisos(),
      demanaPermisos: (quins) => P.demanaPermisos({ quins }),
      obreAjustosApp: () => P.obreAjustosApp(),
      gpsActiu: async () => (await P.gpsActiu()).actiu,
      obreAjustosGps: () => P.obreAjustosGps(),
      async iniciaGps(cb) {
        if (gpsH) { gpsH.remove(); gpsH = null; }
        gpsH = await P.addListener('gps', cb);
        await P.iniciaGps();
      },
      async aturaGps() { if (gpsH) { gpsH.remove(); gpsH = null; } await P.aturaGps(); },
      btActiu: () => P.btActiu(),
      activaBt: () => P.activaBt(),
      async cercaSensors(onDisp, onFi) {
        if (dispH) dispH.remove(); if (fiH) fiH.remove();
        dispH = await P.addListener('dispositiu', onDisp);
        fiH = await P.addListener('cercaFi', (e) => { if (dispH) dispH.remove(); if (fiH) fiH.remove(); dispH = fiH = null; onFi && onFi(e); });
        await P.cercaPulsometres({ segons: 12 });
      },
      aturaCerca: () => P.aturaCerca(),
      connectaSensor: (adreca, nom) => P.connectaSensor({ adreca, nom }),
      desconnectaSensor: (adreca) => P.desconnectaSensor({ adreca }),
      sensors: () => P.sensors(),
      roda: (circ) => P.roda({ circ }),
      onSensors: (f) => { oients.add(f); return () => oients.delete(f); },
      comenca: (conf) => P.comenca({ conf }),
      pausa: (diu) => P.pausa({ diu }),
      repren: (diu) => P.repren({ diu }),
      volta: (diu) => P.volta({ diu }),
      estat: (desP, desF, desS, desB) => P.estat({ desP, desF, desS, desB }),
      atura: () => P.atura(),
      allibera: () => P.allibera(),
      pendent: () => P.pendent(),
      continua: () => P.continua(),
      comparteix: (nom, text, mime, titol, base64) => P.comparteix({ nom, text, mime, titol, base64 }),
      bateria: async () => (await P.bateria()).lliure,
      demanaBateria: () => P.demanaBateria(),
      pantalla: (encesa) => P.pantalla({ encesa }),
      posaRuta: (pts) => P.posaRuta({ pts }),
      seguentPas: () => P.seguentPas(),
      esticBe: () => P.esticBe(),
      directe: (o) => P.directe(o || {}),
      horaTornar: (t, txt15, txt) => P.horaTornar({ t: t || 0, txt15: txt15 || '', txt: txt || '' }),
      estalvi: (estalvi) => P.estalvi({ estalvi: !!estalvi }),
      erg: (w) => P.erg({ w }),
      telefon: () => P.telefon(),
      provaSms: (telefons, text) => P.provaSms({ telefons, text }),
      giny: (o) => P.giny(o),
      accioInici: async () => (await P.accioInici()).accio,
      onAccio: (f) => { oientsAccio.add(f); },
      salutDesa: (s) => P.salutDesa({ s }),
      salutObre: () => P.salutObre(),
      parla: (text) => P.parla({ text }),
      pendentRodet: (g) => P.pendentRodet({ g }),
      obreUrl: (url) => P.obreUrl({ url }),
      stravaPuja: (o) => P.stravaPuja(o),
      copiaDesa: (o) => P.copiaDesa(o),
      copiaEstat: () => P.copiaEstat(),
      copiaTria: () => P.copiaTria(),
    };
    return;
  }

  // ===================== Navegador =====================
  const R = { estat: 'atur', autoPausat: false, esport: '', conf: {}, ambGps: true, inici: 0, moviment: 0, distancia: 0, nouSegment: true,
    darrer: null, darrerComptat: null, punts: [], fc: [], sen: [], revsRoda: 0, pauses: [], voltes: [], bar: [], pas: -1, pasMov0: 0, pasDist0: 0, rutaNova: null };
  // Guia (igual que ServeiSortida.java): entrenament per passos, objectius, ruta, corredor virtual i seguretat
  const GW = { passos: null, ruta: null, rutaI: -1, fora: false, nFora: 0, nDins: 0, foraM: -1, progM: 0, arribat: false, ref: null,
    estatObj: 0, foraDes: 0, darrerAvis: 0, velEma: -1, potUlt: [], alarmaFi: 0, motiu: '', enviat: false, ancora: null, ancoraT: 0, telefons: '', minuts: 0 };
  function parla(t) {
    if (!t || typeof speechSynthesis === 'undefined') return;
    try { const u = new SpeechSynthesisUtterance(t); u.lang = (R.conf && R.conf.idioma) || 'ca'; speechSynthesis.speak(u); } catch (e) { /* */ }
  }
  function vibra(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* */ } }
  const distAra = () => (R.revsRoda > 0 ? R.revsRoda * S.circ : R.distancia);
  function preparaGuia() {
    const c = R.conf || {}, g = c.guia;
    GW.passos = g && g.passos && g.passos.length ? g.passos : null;
    const pts = R.rutaNova || (c.ruta && c.ruta.pts);
    posaRutaW(pts);
    GW.ref = c.ref || null;
    const sg = c.seguretat || {};
    GW.telefons = (sg.telefons || '').trim(); GW.minuts = GW.telefons ? +sg.minuts || 0 : 0;
  }
  function posaRutaW(pts) {
    Object.assign(GW, { ruta: pts && pts.length > 1 ? CALC.preparaRuta(pts) : null, rutaI: -1, fora: false, nFora: 0, nDins: 0, foraM: -1, progM: 0, arribat: false });
  }
  function canviPas(i) { if (R.pas >= 0) R.voltes.push(Date.now()); R.pas = i; R.pasMov0 = R.moviment; R.pasDist0 = distAra(); }
  function anunciaPas(i) {
    const p = GW.passos[i]; if (!p) return;
    parla(p.txt); vibra([250, 120, 250, 120, 500]);
    GW.estatObj = 0; GW.foraDes = 0; GW.darrerAvis = Date.now();
    if (p.erg != null) S.erg = p.erg;
  }
  function seguentPas() {
    if (!GW.passos) return;
    const n = GW.passos.length, nou = R.pas + 1;
    if (nou > n) return;
    canviPas(nou);
    if (nou < n) anunciaPas(nou); else { parla(R.conf.txtFi); vibra([500, 200, 500]); S.erg = -1; }
  }
  function tempsRefW(x) { return GW.ref ? CALC.tempsRef(GW.ref, x) : null; }
  function guia(ara, bpm, pot) {
    if (!GW.passos) return;
    const n = GW.passos.length;
    if (R.pas < 0) { canviPas(0); anunciaPas(0); return; }
    if (R.pas >= n) return;
    const p = GW.passos[R.pas];
    const fi = (p.tipus === 'temps' && R.moviment - R.pasMov0 >= p.valor) || (p.tipus === 'dist' && distAra() - R.pasDist0 >= p.valor);
    if (fi) { seguentPas(); return; }
    const o = p.obj;
    if (!o || R.moviment - R.pasMov0 < 15000) { GW.estatObj = 0; return; }
    let v;
    if (o.k === 'fc') v = bpm || null;
    else if (o.k === 'pot') v = GW.potUlt.length && pot >= 0 ? GW.potUlt.reduce((a, b) => a + b, 0) / GW.potUlt.length : null;
    else v = GW.velEma;
    if (v == null || ((o.k === 'ritme' || o.k === 'vel') && v < 0.3)) { GW.estatObj = 0; return; }
    const e = o.min != null && v < o.min ? -1 : o.max != null && v > o.max ? 1 : 0;
    if (e !== GW.estatObj) { GW.estatObj = e; GW.foraDes = ara; }
    if (e && ara - GW.foraDes >= 12000 && ara - GW.darrerAvis >= 30000) {
      GW.darrerAvis = ara;
      const k = o.k === 'fc' ? (e < 0 ? 'txtFcBaixa' : 'txtFcAlta') : o.k === 'pot' ? (e < 0 ? 'txtPotBaixa' : 'txtPotAlta') : (e < 0 ? 'txtMesRapid' : 'txtMesLent');
      parla(R.conf[k]); vibra([120, 100, 120]);
    }
  }
  function seguixRuta(lat, lon, acc) {
    if (!GW.ruta || R.estat !== 'grava') return;
    const x = CALC.aRuta(GW.ruta, lat, lon, GW.rutaI >= 0 ? GW.rutaI : null);
    if (!x) return;
    GW.foraM = x.fora;
    if (x.fora < 80) { GW.rutaI = x.i; GW.progM = x.prog; }
    girsW();
    const ll = Math.min(80, Math.max(40, acc * 1.5));
    if (x.fora > ll) { GW.nFora++; GW.nDins = 0; if (!GW.fora && GW.nFora >= 4) { GW.fora = true; parla(R.conf.txtFora); vibra([400, 200, 400, 200, 400]); } }
    else if (x.fora < 25) { GW.nDins++; GW.nFora = 0; if (GW.fora && GW.nDins >= 2) { GW.fora = false; parla(R.conf.txtTorna); vibra(150); } }
    const fiR = GW.ruta.pts[GW.ruta.pts.length - 1];
    if (!GW.arribat && GW.progM > GW.ruta.total - 40 && GW.progM > GW.ruta.total * 0.6 && CALC.dist(lat, lon, fiR[0], fiR[1]) < 40) { GW.arribat = true; parla(R.conf.txtArribat); }
  }
  function girsW() {
    const g = (R.conf.ruta && !R.rutaNova && R.conf.ruta.girs) || null;
    if (!g || GW.fora) return;
    GW.girI = GW.girI || 0;
    while (GW.girI < g.length && GW.progM > g[GW.girI][0] + 15) { GW.girI++; GW.girAvis = GW.girAra = false; }
    if (GW.girI >= g.length) return;
    const d = g[GW.girI][0] - GW.progM, nom = (R.conf.girsNoms || {})[g[GW.girI][1]] || '';
    if (!GW.girAvis && d <= 220 && d > 60) { GW.girAvis = true; parla((R.conf.txtGir || '').replace('{d}', Math.max(50, Math.round(d / 50) * 50)).replace('{g}', nom)); }
    if (!GW.girAra && d <= 35) { GW.girAra = GW.girAvis = true; parla((R.conf.txtGirAra || '').replace('{g}', nom)); vibra([120, 80, 120]); }
  }
  function seguretat(ara) {
    if (!GW.telefons) return;
    const d = R.darrer;
    if (GW.alarmaFi) {
      if (GW.motiu === 'quiet' && d && GW.ancora && CALC.dist(d[1], d[2], GW.ancora[1], GW.ancora[2]) > 40) { esticBeW(); return; }
      if (ara >= GW.alarmaFi) { GW.alarmaFi = 0; GW.enviat = true; parla(R.conf.txtNoEnviat); }
      return;
    }
    if (GW.minuts > 0 && R.ambGps && d && ara - d[0] < 30000) {
      if (!GW.ancora || CALC.dist(d[1], d[2], GW.ancora[1], GW.ancora[2]) > 30) { GW.ancora = d.slice(); GW.ancoraT = ara; }
      else if (ara - GW.ancoraT > GW.minuts * 60000 && !GW.enviat) alarma('quiet');
    }
  }
  function alarma(m) { GW.motiu = m; GW.alarmaFi = Date.now() + ((R.conf.seguretat || {}).compte || 60) * 1000; parla(R.conf[m === 'caiguda' ? 'txtAlarmaCaiguda' : 'txtAlarma']); vibra([800, 300, 800]); }
  function esticBeW() { const hi = !!GW.alarmaFi; GW.alarmaFi = 0; GW.motiu = ''; GW.ancora = R.darrer ? R.darrer.slice() : null; GW.ancoraT = Date.now(); if (hi) parla(R.conf.txtCancelat); }
  function infoGuia(o) {
    o.objEstat = GW.estatObj; o.velEma = Math.round(Math.max(0, GW.velEma) * 100) / 100;
    if (GW.ruta) Object.assign(o, { fora: GW.fora, foraM: Math.round(GW.foraM), progM: Math.round(GW.progM), rutaTotal: Math.round(GW.ruta.total), arribat: GW.arribat });
    const gg = R.conf && R.conf.ruta && !R.rutaNova && R.conf.ruta.girs;
    if (gg && GW.girI < gg.length) { o.gir = gg[GW.girI || 0][1]; o.girD = Math.round(gg[GW.girI || 0][0] - GW.progM); }
    o.alarma = GW.alarmaFi ? Math.max(0, Math.floor((GW.alarmaFi - Date.now()) / 1000)) : -1;
    o.motiuAlarma = GW.motiu; o.enviat = GW.enviat;
  }
  let watch = null, tic = null, darrerTic = 0, quietDes = 0, gpsCb = null, gpsWatch = null, revsAnt = -1;
  let wakeLock = null;
  // Sensors (Web Bluetooth)
  const S = { conns: new Map(), bpm: 0, qFc: 0, vel: 0, qVel: 0, cad: 0, qCad: 0, pot: 0, qPot: 0, revsTotal: 0, circ: 2.105, erg: -1 };
  const fresc = (q) => Date.now() - q < 5000;
  const val = () => ({ bpm: fresc(S.qFc) ? S.bpm : 0, vel: fresc(S.qVel) ? S.vel : -1, cad: fresc(S.qCad) ? S.cad : -1, pot: fresc(S.qPot) ? S.pot : -1 });
  function info() {
    const v = val(), o = { llista: [...S.conns.values()].map((c) => ({ adreca: c.adreca, nom: c.nom, estat: c.estat, bateria: c.bateria, tipus: c.tipus.slice() })), bpm: v.bpm };
    if (v.vel >= 0) o.vel = Math.round(v.vel * 100) / 100;
    if (v.cad >= 0) o.cad = v.cad;
    if (v.pot >= 0) o.pot = v.pot;
    o.rodet = [...S.conns.values()].some((c) => (c.tipus || []).includes('ftms') && c.estat === 'connectat');
    o.erg = S.erg;
    return o;
  }
  const avisaS = () => avisa(info());

  function desa() { try { localStorage.setItem('xs.actual', JSON.stringify(R)); } catch (e) { /* */ } }

  function fix(p) {
    const c = p.coords, ara = Date.now();
    let vel = c.speed != null && !isNaN(c.speed) ? c.speed : -1;
    if (vel < 0 && R.darrer) { const dt = (ara - R.darrer[0]) / 1000; if (dt > 0.5 && dt < 10) vel = CALC.dist(R.darrer[1], R.darrer[2], c.latitude, c.longitude) / dt; }
    R.darrer = [ara, c.latitude, c.longitude, c.altitude != null ? c.altitude : null, c.accuracy || 99, vel];
    if (R.estat === 'grava' && (c.accuracy || 99) <= 40) seguixRuta(c.latitude, c.longitude, c.accuracy || 99);
    if (R.estat !== 'grava' || R.autoPausat || (c.accuracy || 99) > 40) return;
    const u = R.darrerComptat, nou = R.nouSegment || !u;
    const d = u ? CALC.dist(u[1], u[2], c.latitude, c.longitude) : 0;
    if (!nou && d < Math.max(2.5, c.accuracy * 0.35) && ara - u[0] < 15000) return;
    if (!nou) { if (d / Math.max(0.001, (ara - u[0]) / 1000) > 100) return; R.distancia += d; }
    const pt = [ara, c.latitude, c.longitude, c.altitude != null ? Math.round(c.altitude * 10) / 10 : null, Math.round(c.accuracy || 99), vel < 0 ? null : Math.round(vel * 100) / 100, nou ? 1 : 0];
    R.punts.push(pt); R.darrerComptat = pt; R.nouSegment = false;
  }

  function cadaSegon() {
    const ara = Date.now(), dt = Math.min(ara - darrerTic, 5000); darrerTic = ara;
    const grava = R.estat === 'grava';
    if (grava && !R.autoPausat) R.moviment += dt;
    const v = val();
    // la roda diu quiet però el GPS diu que et mous: mana el GPS (igual que ServeiSortida.rodaOGps)
    if (v.vel >= 0 && v.vel < 0.5 && R.darrer && ara - R.darrer[0] < 5000 && R.darrer[5] > 1.0 && R.darrer[4] <= 25) v.vel = -1;
    if (grava && v.bpm) R.fc.push([ara, v.bpm]);
    const dr = revsAnt < 0 ? 0 : S.revsTotal - revsAnt; revsAnt = S.revsTotal;
    if (grava && !R.autoPausat && dr > 0 && dr < 1000) R.revsRoda += dr;
    if (grava && !R.autoPausat && (v.vel >= 0 || v.cad >= 0 || v.pot >= 0)) R.sen.push([ara, v.vel >= 0 ? Math.round(v.vel * 100) / 100 : null, v.cad >= 0 ? v.cad : null, v.pot >= 0 ? v.pot : null]);
    if (grava && R.conf.autopausa && (R.ambGps || v.vel >= 0)) {
      const d = R.darrer, ll = R.conf.llindar || 0.8;
      const sp = v.vel >= 0 ? v.vel : d && ara - d[0] < 8000 && d[5] >= 0 ? d[5] : null;
      if (sp != null) {
        if (!R.autoPausat) {
          if (sp < ll) { if (!quietDes) quietDes = ara; else if (ara - quietDes >= 6000) { R.autoPausat = true; R.moviment = Math.max(0, R.moviment - (ara - quietDes)); R.pauses.push([quietDes, 0]); } } else quietDes = 0;
        } else if (sp > ll * 1.25) { R.autoPausat = false; quietDes = 0; const p = R.pauses[R.pauses.length - 1]; if (p && !p[1]) p[1] = ara; }
      }
    }
    if (v.vel >= 0) GW.velEma = v.vel;
    else if (R.darrer && ara - R.darrer[0] < 5000 && R.darrer[5] >= 0) GW.velEma = GW.velEma < 0 ? R.darrer[5] : GW.velEma * 0.8 + R.darrer[5] * 0.2;
    else if (!R.darrer || ara - R.darrer[0] > 8000) GW.velEma = 0;
    if (v.pot >= 0) { GW.potUlt.push(v.pot); if (GW.potUlt.length > 3) GW.potUlt.shift(); }
    if (grava && !R.autoPausat) guia(ara, v.bpm, v.pot);
    if (grava) seguretat(ara);
    if (grava && S.pressio && ara % 5000 < 1000) R.bar.push([ara, S.pressio]);
    if (ara % 10000 < 1000) desa();
  }

  function engega() {
    if (R.ambGps && navigator.geolocation && watch == null) watch = navigator.geolocation.watchPosition(fix, () => {}, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
    darrerTic = Date.now(); revsAnt = -1;
    preparaGuia();
    clearInterval(tic); tic = setInterval(cadaSegon, 1000);
    try { navigator.wakeLock && navigator.wakeLock.request('screen').then((w) => { wakeLock = w; }).catch(() => {}); } catch (e) { /* */ }
  }
  function para() {
    if (watch != null) navigator.geolocation.clearWatch(watch);
    watch = null; clearInterval(tic); tic = null;
    try { wakeLock && wakeLock.release(); } catch (e) { /* */ } wakeLock = null;
  }
  function estat(desP = 0, desF = 0, desS = 0, desB = 0) {
    const d = R.darrer;
    const o = {
      estat: R.estat, autoPausat: R.autoPausat, esport: R.esport, inici: R.inici, moviment: R.moviment, distancia: R.distancia, ambGps: R.ambGps,
      nPunts: R.punts.length, nFc: R.fc.length, nSen: R.sen.length, revsRoda: R.revsRoda,
      punts: R.punts.slice(desP), fc: R.fc.slice(desF), sen: R.sen.slice(desS), pauses: R.pauses.map((p) => p.slice()), voltes: R.voltes.slice(),
      darrer: d ? { t: d[0], lat: d[1], lon: d[2], alt: d[3], acc: d[4], vel: d[5] >= 0 ? d[5] : undefined } : null, conf: R.conf,
      nBar: R.bar.length, bar: R.bar.slice(desB), pas: R.pas, pasMov0: R.pasMov0, pasDist0: R.pasDist0, rutaNova: R.rutaNova,
    };
    infoGuia(o);
    return o;
  }

  // ---- Lectura de les dades dels sensors (igual que Sensors.java) ----
  function roda(c, r, t) {
    const ara = Date.now();
    if (c.revs >= 0) {
      const dr = r - c.revs, dt = (t - c.tRoda) & 0xffff;
      if (dr > 0 && dr < 200 && dt > 0) { S.vel = dr * S.circ / (dt / 1024); S.revsTotal += dr; c.canviRoda = ara; } else if (dr === 0 && ara - c.canviRoda > 3000) S.vel = 0;
      S.qVel = ara;
    }
    c.revs = r; c.tRoda = t;
  }
  function biela(c, r, t) {
    const ara = Date.now();
    if (c.crank >= 0) {
      const dr = (r - c.crank) & 0xffff, dt = (t - c.tCrank) & 0xffff;
      if (dr > 0 && dr < 20 && dt > 0) { const x = Math.round(dr * 60 / (dt / 1024)); if (x < 250) { S.cad = x; c.canviCrank = ara; } } else if (dr === 0 && ara - c.canviCrank > 3000) S.cad = 0;
      S.qCad = ara;
    }
    c.crank = r; c.tCrank = t;
  }
  const PARSE = {
    fc(c, v) { const f = v.getUint8(0); const b = f & 1 ? v.getUint16(1, true) : v.getUint8(1); if (b > 0 && b < 250) { S.bpm = b; S.qFc = Date.now(); } },
    csc(c, v) {
      const f = v.getUint8(0); let i = 1;
      if (f & 1 && v.byteLength >= i + 6) { roda(c, v.getUint32(i, true), v.getUint16(i + 4, true)); i += 6; }
      if (f & 2 && v.byteLength >= i + 4) biela(c, v.getUint16(i, true), v.getUint16(i + 2, true));
    },
    pot(c, v) {
      const f = v.getUint16(0, true), w = v.getInt16(2, true);
      if (w >= 0 && w < 3000) { S.pot = w; S.qPot = Date.now(); }
      let i = 4; if (f & 1) i += 1; if (f & 4) i += 2; if (f & 0x10) i += 6;
      if (f & 0x20 && v.byteLength >= i + 4) biela(c, v.getUint16(i, true), v.getUint16(i + 2, true));
    },
  };
  const SERVEIS = { fc: ['heart_rate', 'heart_rate_measurement'], csc: ['cycling_speed_and_cadence', 'csc_measurement'], pot: ['cycling_power', 'cycling_power_measurement'] };
  async function connectaWeb(dev) {
    let c = S.conns.get(dev.id);
    if (!c) { c = { adreca: dev.id, nom: dev.name || 'Sensor', estat: 'connectant', bateria: -1, tipus: [], dev, revs: -1, crank: -1, canviRoda: 0, canviCrank: 0 }; S.conns.set(dev.id, c); }
    c.estat = 'connectant'; avisaS();
    const srv = await dev.gatt.connect();
    c.tipus = [];
    for (const [k, [sv, ch]] of Object.entries(SERVEIS)) {
      try {
        const x = await (await srv.getPrimaryService(sv)).getCharacteristic(ch);
        x.addEventListener('characteristicvaluechanged', (e) => { PARSE[k](c, e.target.value); c.estat = 'connectat'; avisaS(); });
        await x.startNotifications();
        c.tipus.push(k);
      } catch (e) { /* aquest aparell no ho té */ }
    }
    c.estat = 'connectat'; avisaS();
    if (!dev._oient) {
      dev._oient = true;
      dev.addEventListener('gattserverdisconnected', () => { const k = S.conns.get(dev.id); if (k) { k.estat = 'perdut'; avisaS(); setTimeout(() => S.conns.has(dev.id) && connectaWeb(dev).catch(() => {}), 4000); } });
    }
    try { const b = await (await srv.getPrimaryService('battery_service')).getCharacteristic('battery_level'); c.bateria = (await b.readValue()).getUint8(0); avisaS(); } catch (e) { /* */ }
  }
  const DEVS = new Map();

  g.ESP = {
    natiu: false,
    async permisos() { return { ubicacio: true, bluetooth: !!navigator.bluetooth, notificacions: true }; },
    async demanaPermisos() { return this.permisos(); },
    async obreAjustosApp() {},
    gpsActiu: async () => !!navigator.geolocation,
    async obreAjustosGps() {},
    async iniciaGps(cb) {
      gpsCb = cb;
      if (navigator.geolocation && gpsWatch == null) gpsWatch = navigator.geolocation.watchPosition((p) => gpsCb && gpsCb({ lat: p.coords.latitude, lon: p.coords.longitude, acc: Math.round(p.coords.accuracy), alt: p.coords.altitude, t: Date.now() }), () => {}, { enableHighAccuracy: true });
    },
    async aturaGps() { if (gpsWatch != null) navigator.geolocation.clearWatch(gpsWatch); gpsWatch = null; gpsCb = null; },
    btActiu: async () => ({ hiEs: !!navigator.bluetooth, actiu: !!navigator.bluetooth }),
    async activaBt() {},
    async cercaSensors(onDisp, onFi) {
      if (!navigator.bluetooth) throw new Error('sense-bt');
      try {
        const dev = await navigator.bluetooth.requestDevice({ filters: [{ services: ['heart_rate'] }, { services: ['cycling_speed_and_cadence'] }, { services: ['cycling_power'] }],
          optionalServices: ['battery_service', 'heart_rate', 'cycling_speed_and_cadence', 'cycling_power'] });
        DEVS.set(dev.id, dev);
        onDisp({ adreca: dev.id, nom: dev.name || 'Sensor', fc: true, tipus: [], rssi: 0 });
      } finally { onFi && onFi({}); }
    },
    async aturaCerca() {},
    async connectaSensor(adreca, nom) {
      const dev = DEVS.get(adreca);
      if (!dev) { S.conns.set(adreca, { adreca, nom, estat: 'perdut', bateria: -1, tipus: [] }); avisaS(); return info(); }   // el navegador no recorda els aparells
      connectaWeb(dev).catch(() => { const c = S.conns.get(adreca); if (c) c.estat = 'perdut'; avisaS(); });
      return info();
    },
    async desconnectaSensor(adreca) {
      for (const [k, c] of [...S.conns]) if (!adreca || k === adreca) { S.conns.delete(k); try { c.dev && c.dev.gatt.disconnect(); } catch (e) { /* */ } }
      avisaS(); return info();
    },
    sensors: async () => info(),
    async roda(circ) { S.circ = circ; },
    onSensors: (f) => { oients.add(f); return () => oients.delete(f); },
    async comenca(conf) {
      Object.assign(R, { estat: 'grava', autoPausat: false, esport: conf.esport, conf, ambGps: conf.ambGps !== false, inici: Date.now(), moviment: 0, distancia: 0,
        nouSegment: true, darrerComptat: null, punts: [], fc: [], sen: [], revsRoda: 0, pauses: [], voltes: [], bar: [], pas: -1, pasMov0: 0, pasDist0: 0, rutaNova: null });
      Object.assign(GW, { enviat: false, alarmaFi: 0, ancora: null, ancoraT: 0, velEma: -1, potUlt: [], girI: 0, girAvis: false, girAra: false });
      if (conf.circ) S.circ = conf.circ;
      engega(); desa();
      return estat();
    },
    async pausa() { if (R.estat === 'grava') { const ara = Date.now(); if (R.autoPausat) { R.autoPausat = false; const p = R.pauses[R.pauses.length - 1]; if (p && !p[1]) p[1] = ara; } R.estat = 'pausa'; R.pauses.push([ara, 0]); desa(); } return estat(1e9, 1e9, 1e9); },
    async repren() { if (R.estat === 'pausa') { R.estat = 'grava'; R.nouSegment = true; const p = R.pauses[R.pauses.length - 1]; if (p && !p[1]) p[1] = Date.now(); desa(); } return estat(1e9, 1e9, 1e9); },
    async volta() { if (GW.passos && R.pas >= 0 && R.pas < GW.passos.length) { seguentPas(); return { pas: true }; } R.voltes.push(Date.now()); return {}; },
    estat: async (a, b, c, d) => estat(a, b, c, d),
    async atura() { para(); R.estat = 'atur'; desa(); return estat(); },
    async allibera() { para(); R.estat = 'atur'; R.punts = []; R.fc = []; R.sen = []; R.bar = []; R.revsRoda = 0; R.pas = -1; R.rutaNova = null; try { localStorage.removeItem('xs.actual'); } catch (e) { /* */ } },
    async pendent() {
      if (R.estat !== 'atur') return { hiHa: false, grava: true };
      let x = null; try { x = JSON.parse(localStorage.getItem('xs.actual') || 'null'); } catch (e) { /* */ }
      if (!x || !x.inici) return { hiHa: false };
      Object.assign(R, { sen: [], revsRoda: 0, bar: [], pas: -1, rutaNova: null }, x, { estat: 'pausa', autoPausat: false, nouSegment: true });
      return Object.assign(estat(), { hiHa: true });
    },
    async continua() { R.estat = 'pausa'; engega(); return estat(); },
    async comparteix(nom, text, mime, titol, base64) {
      const a = document.createElement('a');
      const dades = base64 ? Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)) : text;
      a.href = URL.createObjectURL(new Blob([dades], { type: mime || 'application/octet-stream' }));
      a.download = nom; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    },
    bateria: async () => true,
    async demanaBateria() {},
    async pantalla() {},
    async posaRuta(pts) { R.rutaNova = pts; posaRutaW(pts); },
    async seguentPas() { seguentPas(); },
    async esticBe() { esticBeW(); },
    async directe() { /* al navegador l'envia grava.js mentre la pàgina és oberta */ },
    async horaTornar() { /* al navegador ho mira grava.js */ },
    async estalvi() { /* al navegador no canvia res */ },
    async erg(w) { S.erg = w; avisaS(); return info(); },
    async telefon() { return { barometre: false, accelerometre: false, sms: false, salut: false, android: 0 }; },
    async provaSms() { return { ok: false }; },
    async giny() {},
    async accioInici() { return new URLSearchParams(location.search).get('accio') || ''; },
    onAccio() {},
    async salutDesa() { throw new Error('no-disponible'); },
    async salutObre() {},
    async parla(t) { parla(t); },
    async pendentRodet(g) { S.pendent = g; },
    async obreUrl(u) { window.open(u, '_blank'); },
    async stravaPuja() { throw new Error('android'); },
    // Proves: simula una posició o uns sensors
    _posicio(lat, lon, acc = 5, alt = null, vel = null) {
      const p = { coords: { latitude: lat, longitude: lon, accuracy: acc, altitude: alt, speed: vel } };
      fix(p); gpsCb && gpsCb({ lat, lon, acc, alt, t: Date.now() });
    },
    _puls(b) { this._sensor({ bpm: b }); },
    _pressio(hpa) { S.pressio = hpa; },
    _alarma(m) { alarma(m || 'quiet'); },
    _sensor(o) {
      const ara = Date.now();
      const tipus = [];
      if (o.bpm != null) { S.bpm = o.bpm; S.qFc = ara; tipus.push('fc'); }
      if (o.vel != null) { S.vel = o.vel; S.qVel = ara; S.revsTotal += Math.round(o.vel / S.circ); tipus.push('csc'); }
      if (o.cad != null) { S.cad = o.cad; S.qCad = ara; if (!tipus.includes('csc')) tipus.push('csc'); }
      if (o.pot != null) { S.pot = o.pot; S.qPot = ara; tipus.push('pot'); }
      if (o.rodet) tipus.push('ftms');
      for (const t of tipus) if (!S.conns.has('sim-' + t)) S.conns.set('sim-' + t, { adreca: 'sim-' + t, nom: { fc: 'Cinta simulada', csc: 'Sensor de roda simulat', pot: 'Potenciòmetre simulat', ftms: 'Rodet simulat' }[t], estat: 'connectat', bateria: 80, tipus: [t] });
      avisaS();
    },
    _R: R, _GW: GW,
  };
})(typeof window !== 'undefined' ? window : globalThis);
