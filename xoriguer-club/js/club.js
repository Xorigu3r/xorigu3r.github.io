// XORIGUER CLUB · lògica pura (sense interfície): rutes GPX/TCX, distàncies i desnivell, dificultat, temps previst,
// estat de llicències i quotes, estadístiques de la temporada, calendari .ics i enllaços compartits.
// Es prova amb Node (proves/prova.mjs): no toca el DOM.
'use strict';
(function (arrel) {

// ------------------------------------------------------------------ geometria
const R = 6371008.8;
const rad = g => g * Math.PI / 180;
function distancia(a, b) {   // metres entre [lat, lon] i [lat, lon] (haversine)
  const dLa = rad(b[0] - a[0]), dLo = rad(b[1] - a[1]);
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

// ------------------------------------------------------------------ llegir rutes (GPX, TCX)
// Torna [[lat, lon, ele|null], ...]. Es llegeix amb expressions regulars perquè funcioni igual a Node i al navegador.
function llegeixRuta(text) {
  const s = String(text || '');
  const punts = [];
  const num = v => { const n = parseFloat(v); return isFinite(n) ? n : null; };
  let nom = (s.match(/<name>\s*(?:<!\[CDATA\[)?([^<\]]{1,120})/i) || [])[1] || '';
  if (/<gpx[\s>]/i.test(s)) {
    // trkpt (traça) o, si no n'hi ha, rtept (ruta planificada)
    let re = /<trkpt\b([^>]*)>([\s\S]*?)<\/trkpt>|<trkpt\b([^>]*)\/>/gi;
    if (!/<trkpt\b/i.test(s)) re = /<rtept\b([^>]*)>([\s\S]*?)<\/rtept>|<rtept\b([^>]*)\/>/gi;
    for (let m; (m = re.exec(s));) {
      const at = m[1] || m[3] || '', cos = m[2] || '';
      const la = num((at.match(/lat\s*=\s*["']([^"']+)/i) || [])[1]), lo = num((at.match(/lon\s*=\s*["']([^"']+)/i) || [])[1]);
      if (la === null || lo === null || Math.abs(la) > 90 || Math.abs(lo) > 180) continue;
      punts.push([la, lo, num((cos.match(/<ele>([^<]+)<\/ele>/i) || [])[1])]);
    }
  } else if (/<TrainingCenterDatabase/i.test(s)) {
    const re = /<Trackpoint>([\s\S]*?)<\/Trackpoint>/gi;
    for (let m; (m = re.exec(s));) {
      const c = m[1];
      const la = num((c.match(/<LatitudeDegrees>([^<]+)/i) || [])[1]), lo = num((c.match(/<LongitudeDegrees>([^<]+)/i) || [])[1]);
      if (la === null || lo === null) continue;
      punts.push([la, lo, num((c.match(/<AltitudeMeters>([^<]+)/i) || [])[1])]);
    }
    nom = nom || (s.match(/<Id>([^<]{1,80})<\/Id>/i) || [])[1] || '';
  } else throw new Error('format');
  if (punts.length < 2) throw new Error('buida');
  return { nom: nom.trim(), punts };
}

// distància, desnivell (amb histèresi de 4 m perquè el soroll del GPS no infli la xifra), alçada màx. i mín.
function resumRuta(punts) {
  let m = 0, puja = 0, baixa = 0, max = -Infinity, min = Infinity, ref = null;
  const dist = [0];
  for (let i = 1; i < punts.length; i++) { m += distancia(punts[i - 1], punts[i]); dist.push(m); }
  for (const p of punts) {
    const e = p[2];
    if (e === null || e === undefined) continue;
    if (e > max) max = e; if (e < min) min = e;
    if (ref === null) { ref = e; continue; }
    if (e - ref >= 4) { puja += e - ref; ref = e; } else if (ref - e >= 4) { baixa += ref - e; ref = e; }
  }
  const tancada = punts.length > 2 && distancia(punts[0], punts[punts.length - 1]) < 600;
  return { km: m / 1000, desn: Math.round(puja), baixa: Math.round(baixa), max: isFinite(max) ? Math.round(max) : null,
    min: isFinite(min) ? Math.round(min) : null, dist, tancada };
}

// redueix els punts (com a mínim `pas` metres entre ells i com a molt `maxim`) i arrodoneix: per desar i compartir
function simplifica(punts, maxim, pas) {
  maxim = maxim || 2500; pas = pas || 20;
  let total = 0;
  for (let i = 1; i < punts.length; i++) total += distancia(punts[i - 1], punts[i]);
  pas = Math.max(pas, total / maxim);
  const r = [punts[0]];
  let acc = 0;
  for (let i = 1; i < punts.length - 1; i++) {
    acc += distancia(punts[i - 1], punts[i]);
    if (acc >= pas) { r.push(punts[i]); acc = 0; }
  }
  r.push(punts[punts.length - 1]);
  return r.map(p => [Math.round(p[0] * 1e5) / 1e5, Math.round(p[1] * 1e5) / 1e5, p[2] === null || p[2] === undefined ? null : Math.round(p[2])]);
}

// el port més dur: el tram de pujada continuada amb més metres (permet baixades de fins a 15 m)
function portMesDur(punts, dist) {
  let millor = null, ini = -1, minE = 0, maxE = 0, iMax = -1;
  for (let i = 0; i < punts.length; i++) {
    const e = punts[i][2];
    if (e === null || e === undefined) continue;
    if (ini < 0) { ini = i; minE = maxE = e; iMax = i; continue; }
    if (e > maxE) { maxE = e; iMax = i; }
    if (maxE - e > 15 || i === punts.length - 1) {
      const m = maxE - minE, km = (dist[iMax] - dist[ini]) / 1000;
      if (m >= 60 && km > 0.3 && m / (km * 10) >= 3 && (!millor || m > millor.m)) millor = { m: Math.round(m), km, pct: m / (km * 10), des: dist[ini] / 1000 };
      ini = i; minE = maxE = e; iMax = i;
    }
    if (e < minE) { minE = e; ini = i; maxE = e; iMax = i; }
  }
  return millor;
}

// modalitat de la ruta: un quilòmetre de gravel o de BTT costa més que un de carretera (factor per km, a calibrar)
const MODALITATS = { carretera: 1, gravel: 1.3, btt: 1.6 };
const factorModalitat = m => MODALITATS[m] || 1;
// dificultat: quilòmetres (amb el factor de la modalitat) + desnivell (1 punt cada 25 m de pujada)
const DIFICULTATS = [[70, 'Fàcil'], [110, 'Mitjana'], [160, 'Dura'], [Infinity, 'Molt dura']];
function dificultat(km, desn, modalitat) {
  const p = (km || 0) * factorModalitat(modalitat) + (desn || 0) / 25;
  const i = DIFICULTATS.findIndex(d => p < d[0]);
  return { punts: Math.round(p), nivell: i, nom: DIFICULTATS[i][1] };
}
// temps previst amb la mitjana en pla del grup (de carretera): en gravel o BTT es va més lent pel mateix factor;
// cada 1.000 m de pujada hi afegeix uns 40 minuts
function tempsPrevist(km, desn, mitjana, modalitat) {
  if (!km || !mitjana) return null;
  return km * factorModalitat(modalitat) / mitjana + (desn || 0) / 1000 * 0.66;   // hores
}

// ------------------------------------------------------------------ grups de la sortida
// «Reagrupaments a dalt dels ports» i «ningú torna sol» són de cada grup (D.grups: g.reagrupa, g.noDeixar); cada sortida
// en guarda una còpia per grup. Les sortides d'abans tenien un sol valor per a tota la sortida (s.noDeixar): es fa servir
// per a tots els seus grups.
function normaGrup(s, sg, G, quina) {
  if (sg && typeof sg[quina] === 'boolean') return sg[quina];
  if (s && typeof s.noDeixar === 'boolean') return s.noDeixar;
  if (G && typeof G[quina] === 'boolean') return G[quina];
  return true;
}

// ------------------------------------------------------------------ dates
const diaISO = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const dataDe = (dia, hora) => { const [a, m, d] = dia.split('-').map(Number); const [h, mi] = (hora || '00:00').split(':').map(Number); return new Date(a, m - 1, d, h || 0, mi || 0); };
function diesFins(dia, avui) {
  const a = avui || new Date();
  const x = dataDe(dia), y = new Date(a.getFullYear(), a.getMonth(), a.getDate());
  return Math.round((x - y) / 864e5);
}
// llicència: 'cap' | 'caducada' | 'aviat' (30 dies) | 'ok'
function estatLlicencia(soci, avui) {
  const c = soci && soci.llicencia && soci.llicencia.caduca;
  if (!c) return 'cap';
  const d = diesFins(c, avui);
  return d < 0 ? 'caducada' : d <= 30 ? 'aviat' : 'ok';
}
// quota: abans era «true»; ara {import, data, metode, mov} (mov: el moviment que se'n va fer a Comptes)
const quotaPagada = (soci, temporada) => !!(soci && soci.quotes && soci.quotes[temporada]);
function dadesQuota(soci, temporada) {
  const q = soci && soci.quotes && soci.quotes[temporada];
  if (!q) return null;
  return q === true ? { import: null, data: '', metode: '' } : { import: isFinite(q.import) && q.import !== null && q.import !== '' ? +q.import : null, data: q.data || '', metode: q.metode || '', mov: q.mov || '' };
}

// ------------------------------------------------------------------ temporada
// Cada club tria el mes en què comença (per defecte gener; molts clubs, setembre). La clau de la temporada és l'any en què
// comença ('2026'): amb el gener, la mateixa que abans (quotes, signatures i classificacions guardades per any).
// Amb el setembre, '2026' és la temporada 2026-27.
const mesNet = m => (Number.isInteger(+m) && +m >= 1 && +m <= 12 ? +m : 1);
function temporadaDe(dia, mesInici) {
  const m = mesNet(mesInici);
  const d = typeof dia === 'string' ? dataDe(dia) : (dia || new Date());
  const any = d.getFullYear();
  return String(d.getMonth() + 1 >= m ? any : any - 1);
}
function limitsTemporada(clau, mesInici) {
  const m = mesNet(mesInici), a = parseInt(clau, 10);
  const ini = a + '-' + String(m).padStart(2, '0') + '-01';
  const f = new Date(a + 1, m - 1, 0);   // el dia abans de començar la següent
  return { ini, fi: diaISO(f) };
}
const nomTemporada = (clau, mesInici) => (mesNet(mesInici) === 1 ? String(clau) : clau + '-' + String((parseInt(clau, 10) + 1) % 100).padStart(2, '0'));
const dinsTemporada = (dia, clau, mesInici) => { const l = limitsTemporada(clau, mesInici); return dia >= l.ini && dia <= l.fi; };
// quota pendent prou temps per avisar-ne: passats els dies de gràcia des de l'inici de la temporada (o des de l'alta)
function quotaVencuda(soci, clau, avui, mesInici, gracia) {
  if (!soci || soci.actiu === false || quotaPagada(soci, clau)) return false;
  const l = limitsTemporada(clau, mesInici);
  const des = soci.alta && soci.alta > l.ini ? soci.alta : l.ini;
  return -diesFins(des, avui) >= (gracia === undefined || gracia === null || gracia === '' ? 60 : +gracia);
}

// ------------------------------------------------------------------ llicències i tipus de soci
// tipus de llicència: fcc (activitat física / cicloturisme), fcc-comp (competició), rfec, altra (una altra federació),
// altreclub (tramitada per un altre club), targeta (Targeta Bici: no cobreix l'assistència sanitària ni les marxes), cap
const TIPUS_LLICENCIA = ['fcc', 'fcc-comp', 'rfec', 'altra', 'altreclub', 'targeta', 'cap'];
function tipusLlicencia(soci) {
  const l = (soci && soci.llicencia) || {};
  if (TIPUS_LLICENCIA.includes(l.tipus)) return l.tipus;
  // les d'abans: només hi havia el nom de la federació
  const f = String(l.federacio || '').toUpperCase();
  if (/RFEC/.test(f)) return 'rfec';
  if (/FCC/.test(f)) return 'fcc';
  return l.num || f ? 'altra' : '';
}
// els col·laboradors (no van en bici amb el club) i els que han triat «cap» no en necessiten
const necessitaLlicencia = soci => !!soci && soci.tipus !== 'collaborador' && tipusLlicencia(soci) !== 'cap';
// cobertura el dia de la sortida: 'ok' | 'targeta' (avís: no cobreix l'assistència ni les marxes) | 'no'
function cobertura(soci, dia) {
  if (!necessitaLlicencia(soci)) return soci && soci.tipus === 'collaborador' ? 'ok' : 'no';
  const c = soci.llicencia && soci.llicencia.caduca;
  if (!c || (dia ? c < dia : estatLlicencia(soci) === 'caducada')) return 'no';
  return tipusLlicencia(soci) === 'targeta' ? 'targeta' : 'ok';
}
// renovacions: la temporada que toca renovar (la següent si falta poc perquè comenci) i qui ja ho ha fet
function renovacions(D, avui, mesInici) {
  avui = avui || new Date();
  const ara = temporadaDe(avui, mesInici);
  const seg = String(+ara + 1), lseg = limitsTemporada(seg, mesInici);
  const objectiu = -diesFins(lseg.ini, avui) >= -31 ? seg : ara;   // a partir d'un mes abans, la següent
  const l = limitsTemporada(objectiu, mesInici);
  const actius = (D.socis || []).filter(s => s && s.actiu !== false && necessitaLlicencia(s));
  const fetes = actius.filter(s => s.llicencia && s.llicencia.caduca && s.llicencia.caduca >= l.fi);
  return { temporada: objectiu, fi: l.fi, fetes, pendents: actius.filter(s => !fetes.includes(s)),
    finestra: -diesFins(lseg.ini, avui) >= -31 || -diesFins(limitsTemporada(ara, mesInici).ini, avui) <= 45 };
}

// ------------------------------------------------------------------ menors
function edat(naixement, avui) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(naixement || '')) return null;
  const a = avui || new Date(), [y, m, d] = naixement.split('-').map(Number);
  let e = a.getFullYear() - y;
  if (a.getMonth() + 1 < m || (a.getMonth() + 1 === m && a.getDate() < d)) e--;
  return e >= 0 && e < 130 ? e : null;
}
const esMenor = (soci, avui) => { const e = edat(soci && soci.naixement, avui); return e !== null && e < 18; };
// per sota dels 14 anys, els consentiments (RGPD) els dona el tutor
const menor14 = (soci, avui) => { const e = edat(soci && soci.naixement, avui); return e !== null && e < 14; };

// ------------------------------------------------------------------ consentiments (protecció de dades)
// info: ha llegit la informació bàsica; salut: dades de salut; fotos: fotos i xarxes; ranq: sortir a la classificació
// Els que apunta el club (soci.consent[k] = {si, quan, per}) i els que dona el soci amb el seu enllaç
// ('cs:<soci>:<temporada>' = {info, salut, fotos, ranq, quan}): mana el més recent de cadascun.
const CONSENTIMENTS = ['info', 'salut', 'fotos', 'ranq'];
function consentiments(soci, resp) {
  const r = {};
  for (const k of CONSENTIMENTS) {
    const c = soci && soci.consent && soci.consent[k];
    r[k] = c && typeof c === 'object' ? { si: !!c.si, quan: +c.quan || 0, via: 'club', per: c.per || '' } : { si: false, quan: 0, via: '' };
  }
  if (soci && resp) {
    for (const [c, v] of Object.entries(resp)) {
      if (!c.startsWith('cs:' + soci.id + ':') || !v || typeof v !== 'object') continue;
      const q = +v.quan || 0;
      for (const k of CONSENTIMENTS) if (typeof v[k] === 'boolean' && q >= r[k].quan) r[k] = { si: v[k], quan: q, via: 'soci', tutor: typeof v.tutor === 'string' ? v.tutor.slice(0, 80) : '' };
    }
  }
  return r;
}
const consent = (soci, resp, k) => consentiments(soci, resp)[k].si;

// ------------------------------------------------------------------ assegurances
// pòlisses del club (D.club.polisses): [{id, nom, asseguradora, tel, num, correu, dies, protocol, llicencies: [tipus]}]
function polissaDe(polisses, tipus) {
  const ll = (polisses || []).filter(p => p && typeof p === 'object');
  return ll.find(p => Array.isArray(p.llicencies) && p.llicencies.includes(tipus)) || (ll.length === 1 && !(ll[0].llicencies || []).length ? ll[0] : null);
}
// dies que queden per comunicar un accident (termini de la pòlissa, per defecte 7): negatiu si ja ha passat
function diesPerComunicar(dia, termini, avui) {
  const t = +termini > 0 ? +termini : 7;
  return t - (-diesFins(dia, avui));
}

// ------------------------------------------------------------------ convidats i sortides de prova
// Cada sortida guarda els seus convidats (s.convidats: [{id, nom, tel, emergencia, cobertura, per, grup, vingut}]);
// el registre de la temporada els ajunta pel telèfon (o pel nom, si no en tenen).
const clauConvidat = c => { const t = String((c && c.tel) || '').replace(/\D/g, '').slice(-9); return t.length >= 6 ? 't' + t : 'n' + String((c && c.nom) || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' '); };
function registreConvidats(D, clau, mesInici, avui, limit) {
  const a = diaISO(avui || new Date()), per = new Map(), lim = +limit > 0 ? +limit : 3;
  for (const s of (D.sortides || []).filter(x => x && x.estat !== 'anullada' && dinsTemporada(x.dia, clau, mesInici)).sort((x, y) => x.dia.localeCompare(y.dia))) {
    for (const c of s.convidats || []) {
      if (!c || !c.nom) continue;
      // les sortides fetes compten si hi va venir; les que han de venir, si s'hi ha apuntat
      if (s.dia < a && c.vingut === false) continue;
      const k = clauConvidat(c);
      const x = per.get(k) || { clau: k, nom: c.nom, tel: c.tel || '', cobertura: c.cobertura || '', per: c.per || '', sortides: 0, dies: [] };
      x.sortides++; x.dies.push(s.dia); x.nom = c.nom; if (c.tel) x.tel = c.tel; if (c.cobertura) x.cobertura = c.cobertura; if (c.per) x.per = c.per;
      per.set(k, x);
    }
  }
  return [...per.values()].map(x => ({ ...x, alLimit: x.sortides >= lim, passat: x.sortides > lim })).sort((x, y) => y.sortides - x.sortides || x.nom.localeCompare(y.nom));
}
// quantes sortides de la temporada porta un convidat (sense comptar-ne una, si es diu)
function sortidesConvidat(D, c, clau, mesInici, avui, senseSortida) {
  const k = clauConvidat(c);
  const Dd = senseSortida ? { sortides: (D.sortides || []).filter(s => s.id !== senseSortida) } : D;
  const x = registreConvidats(Dd, clau, mesInici, avui).find(r => r.clau === k);
  return x ? x.sortides : 0;
}
// els convidats que diuen els socis des del seu enllaç ('rs:<soci>:<sortida>' amb conv: nombre i cn: nom opcional)
function convidatsSocis(s, resp) {
  const out = [];
  for (const [k, v] of Object.entries(resp || {})) {
    if (!k.startsWith('rs:') || !k.endsWith(':' + s.id) || !v || typeof v !== 'object' || !v.va) continue;
    const sid = k.split(':')[1], n = Number.isInteger(v.conv) ? Math.max(0, Math.min(5, v.conv)) : 0;
    if (!RE_ID.test(sid) || !n) continue;
    out.push({ soci: sid, grup: v.va, n, nom: typeof v.cn === 'string' ? v.cn.slice(0, 40) : '' });
  }
  return out;
}

// ------------------------------------------------------------------ estadístiques
// km de cada soci a la temporada: les sortides fetes on consta a l'assistència, amb els km del seu grup
function kmSortida(s, grupId) {
  const g = (s.grups || []).find(x => x.id === grupId) || (s.grups || [])[0];
  return g ? +g.km || 0 : 0;
}
function estadistiques(D, temporada, avui, mesInici) {
  const a = diaISO(avui || new Date());
  const fetes = D.sortides.filter(s => s.estat !== 'anullada' && s.dia <= a && dinsTemporada(String(s.dia), String(temporada), mesInici));
  const per = {};
  for (const soci of D.socis) per[soci.id] = { id: soci.id, km: 0, desn: 0, sortides: 0 };
  let kmClub = 0, assistencies = 0;
  for (const s of fetes) {
    for (const [id, grup] of Object.entries(s.assistencia || {})) {
      if (!per[id]) continue;
      const g = (s.grups || []).find(x => x.id === grup) || (s.grups || [])[0];
      const km = g ? +g.km || 0 : 0;
      per[id].km += km; per[id].desn += g ? +g.desn || 0 : 0; per[id].sortides++;
      kmClub += km; assistencies++;
    }
  }
  const ranquing = Object.values(per).filter(x => x.sortides).sort((x, y) => y.km - x.km || y.sortides - x.sortides);
  return { fetes: fetes.length, kmClub, assistencies, mitjana: fetes.length ? assistencies / fetes.length : 0, ranquing, per };
}
// km del club del mes (per al repte del mes)
function kmDelMes(D, any, mes) {
  const pre = any + '-' + String(mes).padStart(2, '0');
  let km = 0;
  for (const s of D.sortides) {
    if (s.estat === 'anullada' || !String(s.dia).startsWith(pre)) continue;
    for (const grup of Object.values(s.assistencia || {})) km += kmSortida(s, grup);
  }
  return km;
}

// ------------------------------------------------------------------ calendari (.ics)
const hashCurt = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
const icsText = t => String(t || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const icsData = d => d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + 'T' + String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0') + '00';
// plega les línies a 75 octets (RFC 5545)
function plega(l) {
  const b = new TextEncoder().encode(l);
  if (b.length <= 75) return l;
  const out = []; let i = 0, primer = true;
  while (i < b.length) {
    let n = primer ? 75 : 74;
    while (i + n < b.length && (b[i + n] & 0xC0) === 0x80) n--;
    out.push((primer ? '' : ' ') + new TextDecoder().decode(b.slice(i, i + n)));
    i += n; primer = false;
  }
  return out.join('\r\n');
}
// sortides: [{ id, dia, hora, titol, lloc, desc, hores }]
function ics(nomCal, sortides) {
  const ara = icsData(new Date());
  const lin = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Xoriguer//Club//CA', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + icsText(nomCal)];
  for (const s of sortides) {
    const ini = dataDe(s.dia, s.hora), fi = new Date(ini.getTime() + (s.hores || 3) * 3600e3);
    // l'identificador pot venir d'un enllaç compartit (#s=): només lletres i xifres (res de salts de línia ni camps nous)
    const uid = /^[a-z0-9]{1,24}$/.test(String(s.id)) ? s.id : 'x' + hashCurt(String(s.id));
    lin.push('BEGIN:VEVENT', 'UID:' + uid + '@club.xoriguer.dev', 'DTSTAMP:' + ara, 'DTSTART:' + icsData(ini), 'DTEND:' + icsData(fi),
      'SUMMARY:' + icsText(s.titol));
    if (s.lloc) lin.push('LOCATION:' + icsText(s.lloc));
    if (s.desc) lin.push('DESCRIPTION:' + icsText(s.desc));
    if (s.anullada) lin.push('STATUS:CANCELLED');
    lin.push('BEGIN:VALARM', 'TRIGGER:-PT12H', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsText(s.titol), 'END:VALARM', 'END:VEVENT');
  }
  lin.push('END:VCALENDAR');
  return lin.map(plega).join('\r\n') + '\r\n';
}

// ------------------------------------------------------------------ GPX per exportar una ruta
const xml = t => String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function gpx(nom, punts) {
  return '<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Xoriguer Club" xmlns="http://www.topografix.com/GPX/1/1">\n'
    + ' <metadata><name>' + xml(nom) + '</name></metadata>\n <trk><name>' + xml(nom) + '</name><trkseg>\n'
    + punts.map(p => '  <trkpt lat="' + p[0] + '" lon="' + p[1] + '">' + (p[2] === null || p[2] === undefined ? '' : '<ele>' + p[2] + '</ele>') + '</trkpt>').join('\n')
    + '\n </trkseg></trk>\n</gpx>\n';
}

// ------------------------------------------------------------------ CSV (socis): separador «;» com Excel en català
function csv(files) {
  return '\uFEFF' + files.map(f => f.map(v => {
    const s = v === null || v === undefined ? '' : String(v);
    // evita que Excel executi fórmules d'un camp (injecció CSV)
    const t = /^[=+\-@|\t\r]/.test(s.trimStart()) || /^[\t\r]/.test(s) ? "'" + s : s;
    return /[;"\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  }).join(';')).join('\r\n') + '\r\n';
}
function llegeixCsv(text) {
  const s = String(text || '').replace(/^\uFEFF/, '');
  const sep = (s.split('\n')[0].match(/;/g) || []).length >= (s.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  const files = []; let f = [], c = '', q = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === '"') { if (s[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; continue; }
    if (ch === '"') q = true;
    else if (ch === sep) { f.push(c); c = ''; }
    else if (ch === '\n') { f.push(c.replace(/\r$/, '')); files.push(f); f = []; c = ''; }
    else c += ch;
  }
  if (c || f.length) { f.push(c.replace(/\r$/, '')); files.push(f); }
  return files.filter(r => r.some(x => x.trim()));
}

// ------------------------------------------------------------------ temps (Open-Meteo): l'hora més propera a la sortida
const VENTS = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
const puntCardinal = g => VENTS[Math.round(((g % 360) + 360) % 360 / 45) % 8];
// codi WMO -> [icona, text]
function cel(codi) {
  if (codi === 0) return ['sol', 'Serè'];
  if (codi <= 2) return ['solnuvol', 'Poc ennuvolat'];
  if (codi === 3) return ['nuvol', 'Ennuvolat'];
  if (codi <= 48) return ['boira', 'Boira'];
  if (codi <= 57) return ['pluja', 'Plugim'];
  if (codi <= 67) return ['pluja', 'Pluja'];
  if (codi <= 77) return ['neu', 'Neu'];
  if (codi <= 82) return ['pluja', 'Ruixats'];
  if (codi <= 86) return ['neu', 'Neu'];
  return ['tempesta', 'Tempesta'];
}
// h = resposta d'Open-Meteo (hourly); torna les dades de l'hora de la sortida i de les 3 següents
function tempsALHora(h, dia, hora) {
  if (!h || !h.time) return null;
  const clau = dia + 'T' + String(hora || '09:00').slice(0, 2) + ':00';
  const i = h.time.indexOf(clau);
  if (i < 0) return null;
  const fins = Math.min(h.time.length, i + 4), tr = [];
  for (let k = i; k < fins; k++) tr.push(k);
  const max = (a) => Math.max(...tr.map(k => a[k] ?? 0));
  return {
    temp: Math.round(h.temperature_2m[i]), tempMax: Math.round(max(h.temperature_2m)),
    pluja: Math.round(max(h.precipitation_probability || [])), vent: Math.round(h.wind_speed_10m[i]), ratxa: Math.round(max(h.wind_gusts_10m || h.wind_speed_10m)),
    dir: h.wind_direction_10m[i], codi: h.weather_code[i],
  };
}
// avisos de seguretat segons el temps
function avisosTemps(t) {
  if (!t) return [];
  const a = [];
  if (t.pluja >= 60) a.push('Probabilitat alta de pluja: frena abans i vigila les línies blanques.');
  if (t.ratxa >= 45) a.push('Ratxes de vent fortes: atenció als avançaments i als ponts.');
  if (t.temp <= 3) a.push('Pot haver-hi gel a les zones d\'ombra.');
  if (t.tempMax >= 32) a.push('Calor: porta dos bidons i fes parada per beure.');
  return a;
}

// ------------------------------------------------------------------ compartir sense servidor
// el text es comprimeix (deflate-raw) i va en base64url dins de l'enllaç (#s=...). 'z' = comprimit, 'p' = pla.
const b64u = b => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const desb64u = s => { const t = atob(s.replace(/-/g, '+').replace(/_/g, '/')); const b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b; };
// max: com a molt tants octets de sortida (un enllaç petit no pot inflar-se fins a omplir la memòria)
async function flux(bytes, Classe, max) {
  const rd = new Blob([bytes]).stream().pipeThrough(new Classe('deflate-raw')).getReader();
  const trossos = []; let n = 0;
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    n += value.length;
    if (max && n > max) { try { await rd.cancel(); } catch (e) { /* res */ } throw new Error('massa-gran'); }
    trossos.push(value);
  }
  const o = new Uint8Array(n); let i = 0;
  for (const t of trossos) { o.set(t, i); i += t.length; }
  return o;
}
const MAX_ENLLAC = 200000, MAX_SORTIDA = 4e6;   // caràcters de l'enllaç i octets del JSON descomprimit
async function codifica(obj) {
  const b = new TextEncoder().encode(JSON.stringify(obj));
  if (typeof CompressionStream === 'function') return 'z' + b64u(await flux(b, CompressionStream));
  return 'p' + b64u(b);
}
async function descodifica(c) {
  c = String(c || '').replace(/^#?[a-z]=/, '');
  if (c.length > MAX_ENLLAC) throw new Error('massa-gran');
  const bytes = desb64u(c.slice(1));
  const txt = c[0] === 'z' ? await flux(bytes, DecompressionStream, MAX_SORTIDA) : bytes;
  return JSON.parse(new TextDecoder().decode(txt));
}

// ------------------------------------------------------------------ vent sobre el recorregut (1.3.0)
// El recorregut es talla en trams d'uns 2 km; cada tram té el rumb, el punt del mig i l'hora a què hi passa el grup
// (velocitat mitjana uniforme). El temps d'Open-Meteo es demana en pocs punts («zones»: una per quadre de 0,2°, com a
// molt 6, i el punt més alt amb la seva alçada), en una sola petició; cada tram fa servir la zona més propera i l'hora
// més propera. Vent de cara = velocitat × cos(direcció d'on ve − rumb): positiu, de cara; negatiu, d'esquena.
const graus = r => r * 180 / Math.PI;
function rumb(a, b) {
  const f1 = rad(a[0]), f2 = rad(b[0]), dl = rad(b[1] - a[1]);
  const y = Math.sin(dl) * Math.cos(f2), x = Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl);
  return (graus(Math.atan2(y, x)) + 360) % 360;
}
// trams del recorregut: [{d0, d1 (km), rumb, lat, lon, ele}]
function tramsRuta(punts, pasKm) {
  const pas = (pasKm || 2) * 1000, out = [];
  if (!Array.isArray(punts) || punts.length < 2) return out;
  let ini = 0, d = 0, d0 = 0;
  for (let i = 1; i < punts.length; i++) {
    d += distancia(punts[i - 1], punts[i]);
    if (d - d0 >= pas || i === punts.length - 1) {
      if (d - d0 < 1) { ini = i; d0 = d; continue; }
      const mig = punts[Math.floor((ini + i) / 2)];
      out.push({ d0: d0 / 1000, d1: d / 1000, rumb: rumb(punts[ini], punts[i]), lat: mig[0], lon: mig[1], ele: mig[2] ?? null });
      ini = i; d0 = d;
    }
  }
  return out;
}
// on cal demanar el temps: [{lat, lon, ele}] (la darrera és el punt més alt, amb cim: true i d en km)
function zonesVent(punts, maxim) {
  const zones = [], vistes = new Set();
  for (const t of tramsRuta(punts, 2)) {
    const k = Math.round(t.lat / 0.2) + ',' + Math.round(t.lon / 0.2);
    if (vistes.has(k)) continue;
    vistes.add(k); zones.push({ lat: +t.lat.toFixed(3), lon: +t.lon.toFixed(3), ele: t.ele === null ? null : Math.round(t.ele) });
  }
  // com a molt `maxim` (6): repartides al llarg del recorregut
  const max = maxim || 6, tria = zones.length <= max ? zones : Array.from({ length: max }, (_, i) => zones[Math.round(i * (zones.length - 1) / (max - 1))]);
  let ic = -1, dist = 0, dc = 0;
  for (let i = 0; i < (punts || []).length; i++) {
    if (i) dist += distancia(punts[i - 1], punts[i]);
    if (punts[i][2] !== null && punts[i][2] !== undefined && (ic < 0 || punts[i][2] > punts[ic][2])) { ic = i; dc = dist; }
  }
  if (ic >= 0) tria.push({ lat: +punts[ic][0].toFixed(3), lon: +punts[ic][1].toFixed(3), ele: Math.round(punts[ic][2]), cim: true, d: dc / 1000 });
  return tria;
}
// l'adreça d'Open-Meteo per a unes zones i un dia (i l'endemà, per si s'acaba tard)
function urlVent(zones, dia) {
  const f = (k, d) => zones.map(z => (+z[k]).toFixed(d)).join(',');
  const d2 = new Date(dataDe(dia).getTime() + 36 * 3600e3);
  const ele = zones.every(z => Number.isFinite(z.ele)) ? '&elevation=' + zones.map(z => z.ele).join(',') : '';
  return 'https://api.open-meteo.com/v1/forecast?latitude=' + f('lat', 3) + '&longitude=' + f('lon', 3) + ele
    + '&hourly=temperature_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m&timezone=auto&start_date=' + dia + '&end_date=' + diaISO(d2);
}
const clauHora = ms => { const d = new Date(ms + 30 * 60000); return diaISO(d) + 'T' + String(d.getHours()).padStart(2, '0') + ':00'; };
// dades d'una previsió (hourly) a una hora (ms): {vent, dir, ratxa, temp} o null
function horaPrev(h, ms) {
  if (!h || !Array.isArray(h.time)) return null;
  const i = h.time.indexOf(clauHora(ms));
  if (i < 0) return null;
  const n = (a) => (Array.isArray(a) && Number.isFinite(a[i]) ? a[i] : null);
  return { vent: n(h.wind_speed_10m), dir: n(h.wind_direction_10m), ratxa: n(h.wind_gusts_10m), temp: n(h.temperature_2m) };
}
const zonaPropera = (t, zones) => { let m = 0, md = Infinity; zones.forEach((z, i) => { if (z.cim) return; const d = distancia([t.lat, t.lon], [z.lat, z.lon]); if (d < md) { md = d; m = i; } }); return m; };
// trams amb el vent: opc = {inici (ms), kmh, zones, prev: [hourly per zona]}
function ventRecorregut(punts, opc) {
  const kmh = Math.max(5, +opc.kmh || 22), out = [];
  for (const t of tramsRuta(punts, 2)) {
    const ms = opc.inici + (t.d0 + t.d1) / 2 / kmh * 3600e3;
    const p = horaPrev((opc.prev || [])[zonaPropera(t, opc.zones || [])], ms);
    if (!p || p.vent === null || p.dir === null) { out.push({ ...t, ms, cara: null }); continue; }
    const cara = p.vent * Math.cos(rad(p.dir - t.rumb));
    out.push({ ...t, ms, vent: p.vent, dir: p.dir, ratxa: p.ratxa, cara: Math.round(cara * 10) / 10 });
  }
  return out;
}
// mitjana del vent de cara (ponderada pels km) entre dos punts quilomètrics
function caraEntre(trams, a, b) {
  let s = 0, n = 0;
  for (const t of trams) {
    if (t.cara === null) continue;
    const l = Math.max(0, Math.min(b, t.d1) - Math.max(a, t.d0));
    s += t.cara * l; n += l;
  }
  return n ? s / n : null;
}
// el tros seguit més llarg amb vent de cara fort (>= llindar km/h): {d0, d1, v} o null
function pitjorTram(trams, llindar) {
  let millor = null, cur = null;
  const tanca = () => { if (cur && (!millor || cur.d1 - cur.d0 > millor.d1 - millor.d0)) millor = cur; cur = null; };
  for (const t of trams) {
    if (t.cara !== null && t.cara >= llindar) {
      if (!cur) cur = { d0: t.d0, d1: t.d1, s: 0, n: 0 };
      cur.d1 = t.d1; cur.s += t.cara * (t.d1 - t.d0); cur.n += t.d1 - t.d0;
    } else tanca();
  }
  tanca();
  if (!millor || millor.d1 - millor.d0 < 4) return null;
  return { d0: Math.round(millor.d0), d1: Math.round(millor.d1), v: Math.round(millor.s / millor.n) };
}
// resum: {km, cara1, cara2 (mitjana de cada meitat), cara3 (de l'últim terç), tram (el pitjor), tipus, ratxa}
// tipus: 'cara-tornada' | 'cara-anada' | 'cara' | 'esquena-tornada' | 'fluix' | 'variable'
const LLINDAR_VENT = { tram: 12, meitat: 8, esquena: -6, fluix: 8, final: 10 };
function resumVent(trams) {
  const val = trams.filter(t => t.cara !== null);
  if (!val.length) return null;
  const km = trams[trams.length - 1].d1, L = LLINDAR_VENT;
  const cara1 = caraEntre(trams, 0, km / 2), cara2 = caraEntre(trams, km / 2, km), cara3 = caraEntre(trams, km * 2 / 3, km);
  const ventMax = Math.max(...val.map(t => t.vent || 0)), ratxa = Math.max(...val.map(t => t.ratxa || 0));
  const tram = pitjorTram(trams, L.tram);
  let tipus = 'variable';
  if (ventMax < L.fluix) tipus = 'fluix';
  else if (cara2 >= L.meitat && cara1 >= L.meitat) tipus = 'cara';
  else if (cara2 >= L.meitat) tipus = 'cara-tornada';
  else if (cara1 >= L.meitat && cara2 <= L.esquena) tipus = 'cara-anada';
  else if (cara2 <= L.esquena) tipus = 'esquena-tornada';
  else if (cara1 >= L.meitat) tipus = 'cara-anada';
  const r1 = x => Math.round(x * 10) / 10;
  return { km: r1(km), cara1: r1(cara1), cara2: r1(cara2), cara3: r1(cara3), tram, tipus, ventMax: Math.round(ventMax), ratxa: Math.round(ratxa) };
}
// circular: comença i acaba a menys de 2 km
const circular = punts => Array.isArray(punts) && punts.length > 2 && distancia(punts[0], punts[punts.length - 1]) < 2000;
// consell de roba per la temperatura més baixa (al punt més alt o a la sortida): '' | 'armilla' | 'manguitos' | 'hivern'
const consellRoba = t => (t === null || t === undefined || !Number.isFinite(t) ? '' : t <= 5 ? 'hivern' : t <= 11 ? 'manguitos' : t <= 16 ? 'armilla' : '');
// tot plegat: opc = {inici (ms), kmh, zones, prev}. Torna {trams, resum, revers (millor al revés) o null, cim, tempInici, roba}
function analitzaVent(punts, opc) {
  const trams = ventRecorregut(punts, opc), resum = resumVent(trams);
  if (!resum) return null;
  // al revés: en una volta, amb el mateix vent tot el dia, cada meitat té el mateix vent de cara en un sentit i en l'altre
  // (fan el mateix desplaçament); el que canvia és el final. Es proposa si l'últim terç té clarament menys vent de cara.
  let revers = null;
  if (circular(punts) && resum.cara3 >= LLINDAR_VENT.final) {
    const rr = resumVent(ventRecorregut([...punts].reverse(), opc));
    if (rr && resum.cara3 - rr.cara3 >= 8) revers = { cara3: rr.cara3, tipus: rr.tipus };
  }
  const zones = opc.zones || [], prev = opc.prev || [], ic = zones.findIndex(z => z.cim);
  const p0 = horaPrev(prev[0], opc.inici);
  let cim = null;
  if (ic >= 0) {
    const z = zones[ic], ms = opc.inici + z.d / Math.max(5, +opc.kmh || 22) * 3600e3, p = horaPrev(prev[ic], ms);
    if (p && p.temp !== null) cim = { ele: z.ele, d: Math.round(z.d), ms, temp: Math.round(p.temp) };
  }
  const tempInici = p0 && p0.temp !== null ? Math.round(p0.temp) : null;
  const mins = [tempInici, cim && cim.temp].filter(x => x !== null);
  return { trams, resum, revers, cim, tempInici, roba: consellRoba(mins.length ? Math.min(...mins) : null) };
}
// color de cada tram (franja): vent de cara fort, de cara, neutre, d'esquena
const colorVent = c => (c === null ? '#41506A' : c >= 15 ? '#E5484D' : c >= 7 ? '#FFA82E' : c > -7 ? '#8E99AA' : '#4CC38A');

// ------------------------------------------------------------------ qui s'apunta i qui vota (dades que poden venir dels socis)
// Les respostes dels socis (D.resp) arriben del servidor: no es pot fer confiança en cap valor. Per això els objectes
// no tenen prototip (una clau «__proto__» no fa res) i només compten grups i opcions que existeixen.
const RE_ID = /^[a-z0-9]{4,24}$/;
// qui s'hi ha apuntat: el que ha posat el club (s.apuntats) i el que han respost els socis ('rs:<soci>:<sortida>')
// grups: els identificadors de grup vàlids -> {soci: grup}
function apuntats(s, resp, grups) {
  const r = Object.create(null);
  const bo = g => typeof g === 'string' && g !== '' && (!grups || grups.includes(g));
  for (const [sid, g] of Object.entries((s && s.apuntats) || {})) if (typeof g === 'string' && g) r[sid] = g;
  for (const [k, v] of Object.entries(resp || {})) {
    if (!k.startsWith('rs:') || !k.endsWith(':' + s.id) || !v || typeof v !== 'object') continue;
    const sid = k.split(':')[1];
    if (!RE_ID.test(sid)) continue;
    if (bo(v.va)) r[sid] = v.va; else if (!v.va) delete r[sid];
  }
  return r;
}
// {grup: [noms]} per a la vista dels socis (nom(id) -> nom o '')
function perGrup(ap, nom) {
  const o = Object.create(null);
  for (const [sid, g] of Object.entries(ap || {})) { const n = nom(sid); if (n) (o[g] = o[g] || []).push(n); }
  for (const g in o) o[g].sort((x, y) => x.localeCompare(y));
  return o;
}
// els vots apuntats a mà per la junta: a D.club.vm (àmbit club). Els d'abans (e.manual, àmbit act, que el cap de grup
// podia tocar) només compten fins que un aparell de la junta els ha passat a D.club.vm (D.club.vmFet).
function votsManuals(D, e) {
  const club = (D && D.club) || {};
  const nous = (club.vm && club.vm[e.id]) || {};
  return club.vmFet ? nous : { ...(e.manual || {}), ...nous };
}
// {soci: opció}: els manuals i els dels socis ('vt:<soci>:<enquesta>'); només opcions que existeixen
function vots(e, resp, manual) {
  const v = Object.create(null), n = ((e && e.opcions) || []).length;
  const bo = op => Number.isInteger(op) && op >= 0 && op < n;
  for (const [sid, op] of Object.entries(manual || {})) if (RE_ID.test(sid) && bo(op)) v[sid] = op;
  for (const [k, x] of Object.entries(resp || {})) {
    if (!k.startsWith('vt:') || !k.endsWith(':' + e.id) || !x || typeof x !== 'object' || !bo(x.op)) continue;
    const sid = k.split(':')[1];
    if (RE_ID.test(sid)) v[sid] = x.op;
  }
  return v;
}
// el resultat: si l'enquesta s'ha tancat, el que es va congelar en tancar-la (D.club.tancades, àmbit club)
function resultats(D, e) {
  const t = D && D.club && D.club.tancades && D.club.tancades[e.id];
  const v = t && t.v ? vots(e, null, t.v) : vots(e, D && D.resp, votsManuals(D || {}, e));
  const n = (e.opcions || []).map(() => 0);
  for (const op of Object.values(v)) n[op]++;
  return { n, total: Object.keys(v).length, v, congelat: !!(t && t.v) };
}

// ------------------------------------------------------------------ PIN (SHA-256 amb sal)
async function hashPin(sal, pin) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sal + ':' + pin));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}

// ------------------------------------------------------------------ recordatoris que envia el servidor del club
// L'app calcula què cal recordar i quan; el servidor (versió 2) ho envia a l'hora encara que ningú no obri l'app.
// Mai noms, telèfons ni dades de salut al text: només el títol de la sortida o de l'enquesta, el dia i l'hora (i el temps).
// opc.textos: {vespra(s, temps), senseResposta(s), llicencia(caduca), llicenciesJunta(n), enquesta(e)} -> {titol, text}
// opc.temps(s) -> text curt del temps previst o ''. Torna [{id, quan, a, tipus, titol, text, p?, socis?, cond?}] (com a molt 200).
const RECORDATORIS = { vespra: 19, senseResposta: 12, llicencia: 10, enquesta: 18, diesLlicencia: 30, finsDies: 45 };
function recordatoris(D, ara, opc = {}) {
  const tx = opc.textos || {}, R = RECORDATORIS, out = [];
  const avui = diaISO(new Date(ara)), id = t => String(t).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 40);
  const a = (dia, dies, hora) => { const d = dataDe(dia); d.setDate(d.getDate() + dies); d.setHours(hora, 0, 0, 0); return d.getTime(); };
  const dins = q => q >= ara - 3600000 && q <= ara + R.finsDies * 86400000;
  const nets = x => ({ titol: String(x.titol || '').slice(0, 80), text: String(x.text || '').slice(0, 240) });
  const actius = (D.socis || []).filter(x => x && x.actiu !== false && /^[a-z0-9]{4,24}$/.test(x.id || ''));
  for (const s of (D.sortides || []).filter(x => x && x.dia >= avui && x.estat !== 'anullada' && /^[a-z0-9]{4,24}$/.test(x.id || '')).sort((x, y) => (x.dia + x.hora).localeCompare(y.dia + y.hora))) {
    const qv = a(s.dia, -1, R.vespra);
    if (dins(qv) && tx.vespra) out.push({ id: id('v' + s.id), quan: qv, a: 'tots', tipus: 'recordatori', ...nets(tx.vespra(s, opc.temps ? opc.temps(s) : '')), p: s.id });
    // «encara no has dit si vens»: els socis que el club no ha apuntat; el servidor treu els que ja han respost
    const club = s.apuntats || {};
    const socis = actius.filter(x => !(x.id in club)).map(x => x.id);
    const qr = a(s.dia, -1, R.senseResposta);
    if (dins(qr) && socis.length && tx.senseResposta) out.push({ id: id('r' + s.id), quan: qr, a: 'socis', tipus: 'recordatori', ...nets(tx.senseResposta(s)), p: s.id, socis, cond: 'sense-resposta' });
  }
  // llicències que caduquen d'aquí a 30 dies: al soci (sense el nom) i, en un sol avís per dia, a la junta
  const junta = new Map();
  for (const x of actius) {
    const c = x.llicencia && x.llicencia.caduca;
    if (!necessitaLlicencia(x)) continue;
    if (!c || !/^\d{4}-\d{2}-\d{2}$/.test(c)) continue;
    const q = a(c, -R.diesLlicencia, R.llicencia);
    if (!dins(q)) continue;
    if (tx.llicencia) out.push({ id: id('l' + x.id + c), quan: q, a: 'socis', tipus: 'llicencia', ...nets(tx.llicencia(c)), socis: [x.id] });
    junta.set(q, (junta.get(q) || 0) + 1);
  }
  if (tx.llicenciesJunta) for (const [q, n] of junta) out.push({ id: id('lj' + diaISO(new Date(q))), quan: q, a: 'junta', tipus: 'llicencia', ...nets(tx.llicenciesJunta(n)) });
  // enquestes que es tanquen demà: als que no han votat (ni el club els ha apuntat el vot a mà)
  for (const e of (D.enquestes || []).filter(x => x && !x.tancada && x.tanca && x.tanca >= avui && /^[a-z0-9]{4,24}$/.test(x.id || ''))) {
    const q = a(e.tanca, -1, R.enquesta);
    const man = votsManuals(D, e);
    const socis = actius.filter(x => !(x.id in man)).map(x => x.id);
    if (dins(q) && socis.length && tx.enquesta) out.push({ id: id('e' + e.id), quan: q, a: 'socis', tipus: 'enquesta', ...nets(tx.enquesta(e)), p: e.id, socis, cond: 'sense-vot' });
  }
  return out.filter(x => x.titol).sort((x, y) => x.quan - y.quan).slice(0, 200);
}

const API = { recordatoris, RECORDATORIS, distancia, llegeixRuta, resumRuta, simplifica, portMesDur, dificultat, DIFICULTATS, tempsPrevist, diaISO, dataDe, diesFins,
  MODALITATS, factorModalitat, normaGrup, dadesQuota, temporadaDe, limitsTemporada, nomTemporada, dinsTemporada, quotaVencuda,
  TIPUS_LLICENCIA, tipusLlicencia, necessitaLlicencia, cobertura, renovacions, edat, esMenor, menor14, CONSENTIMENTS, consentiments, consent,
  polissaDe, diesPerComunicar, clauConvidat, registreConvidats, sortidesConvidat, convidatsSocis,
  estatLlicencia, quotaPagada, estadistiques, kmSortida, kmDelMes, ics, gpx, csv, llegeixCsv, puntCardinal, cel, tempsALHora, avisosTemps,
  codifica, descodifica, hashPin, apuntats, perGrup, votsManuals, vots, resultats,
  rumb, tramsRuta, zonesVent, urlVent, horaPrev, ventRecorregut, caraEntre, pitjorTram, resumVent, circular, consellRoba, analitzaVent, colorVent, LLINDAR_VENT };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
arrel.XClub = API;
})(typeof window !== 'undefined' ? window : globalThis);
