// Xoriguer Arxius — accés als arxius.
// A l'app d'Android: el connector natiu «Arxius» (ArxiusPlugin.java).
// Al navegador: un mòbil de demostració a la memòria (per provar l'app; no toca res de l'ordinador).
const C = window.Capacitor;
export const NATIU = !!(C?.isNativePlatform?.() && C.getPlatform?.() === 'android');
const P = NATIU ? (C.Plugins?.Arxius || C.registerPlugin?.('Arxius')) : null;

// esdeveniments del connector: progres {op, fet, total, nom}, servidor {accio, nom, mida}, compartit {n}
const escoltes = { progres: [], servidor: [], compartit: [], obert: [] };
export function onEsdeveniment(nom, fn) { escoltes[nom].push(fn); return () => { escoltes[nom] = escoltes[nom].filter((f) => f !== fn); }; }
export const onProgres = (fn) => onEsdeveniment('progres', fn);
const emetA = (nom, p) => escoltes[nom].forEach((f) => { try { f(p); } catch { /* res */ } });
const emet = (p) => emetA('progres', p);
if (P) for (const nom of Object.keys(escoltes)) P.addListener(nom, (p) => emetA(nom, p));

/** URL que el WebView pot carregar directament (imatges, vídeo, música) */
export function urlDe(cami) {
  if (NATIU) return C.convertFileSrc(cami.split('/').map(encodeURIComponent).join('/'));
  return demo.url(cami);
}

// ======================================================================= natiu
const natiu = {
  estatPermis: () => P.estatPermis(),
  demanaPermis: () => P.demanaPermis(),
  unitats: () => P.unitats(),
  llista: (cami) => P.llista({ cami }),
  info: (cami, total = false) => P.info({ cami, total }),
  existeix: async (cami) => (await P.existeix({ cami })).existeix,
  creaCarpeta: (cami) => P.creaCarpeta({ cami }),
  reanomena: (cami, nom) => P.reanomena({ cami, nom }),
  llegeixText: (cami) => P.llegeixText({ cami }),
  escriuText: (cami, text) => P.escriuText({ cami, text }),
  copia: (origens, desti, mou, conflicte) => P.copia({ origens, desti, mou, conflicte }),
  aLaPaperera: (camins) => P.aLaPaperera({ camins }),
  esborra: (camins) => P.esborra({ camins }),
  paperera: () => P.paperera(),
  restaura: (camins) => P.restaura({ camins }),
  buidaPaperera: (camins = []) => P.buidaPaperera({ camins }),
  cerca: (cami, text, ocults) => P.cerca({ cami, text, ocults }),
  analitza: (cami) => P.analitza({ cami }),
  categoria: (tipus) => P.categoria({ tipus }),
  miniatura: (cami, mida) => P.miniatura({ cami, mida }),
  obre: (cami, o = {}) => P.obre({ cami, ...o }),
  teApp: async (paquet) => (await P.teApp({ paquet })).instal,
  comparteix: (camins) => P.comparteix({ camins }),
  comprimeix: (camins, desti, contrasenya = '') => P.comprimeix({ camins, desti, contrasenya: contrasenya || null }),
  llistaZip: (cami) => P.llistaZip({ cami }),
  descomprimeix: (cami, desti, contrasenya = '') => P.descomprimeix({ cami, desti, contrasenya: contrasenya || null }),
  cancela: () => P.cancela(),
  // eines
  neteja: () => P.neteja(),
  duplicats: (cami) => P.duplicats({ cami }),
  compartits: () => P.compartits(),
  descartaCompartits: () => P.descartaCompartits(),
  desaCompartits: (desti, nomText) => P.desaCompartits({ desti, nomText }),
  apps: (sistema) => P.apps({ sistema }),
  iconaApp: (paquet, mida) => P.iconaApp({ paquet, mida }),
  copiaApps: (paquets, desti) => P.copiaApps({ paquets, desti }),
  obreApp: (paquet) => P.obreApp({ paquet }),
  desinstalla: (paquet) => P.desinstalla({ paquet }),
  infoApp: (paquet) => P.infoApp({ paquet }),
  caixaEstat: () => P.caixaEstat(),
  caixaCrea: (pin) => P.caixaCrea({ pin }),
  caixaObre: (pin) => P.caixaObre({ pin }),
  caixaObreEmpremta: (t) => P.caixaObreEmpremta(t),
  caixaActivaEmpremta: (t) => P.caixaActivaEmpremta(t),
  caixaTreuEmpremta: () => P.caixaTreuEmpremta(),
  caixaCanviaPin: (nou) => P.caixaCanviaPin({ nou }),
  caixaTanca: () => P.caixaTanca(),
  caixaLlista: () => P.caixaLlista(),
  caixaAfegeix: (camins) => P.caixaAfegeix({ camins }),
  caixaTreu: (ids, desti) => P.caixaTreu({ ids, desti }),
  caixaMostra: (id) => P.caixaMostra({ id }),
  caixaEsborra: (ids) => P.caixaEsborra({ ids }),
  servidorInicia: (pagina, noms) => P.servidorInicia({ pagina, noms }),
  servidorAtura: () => P.servidorAtura(),
  caixaMiniatura: (id, mida) => P.caixaMiniatura({ id, mida }),
  obertAmb: () => P.obertAmb(),
  // «Tria un fitxer» per a altres apps
  modeTria: () => P.modeTria(),
  retornaTriats: (camins) => P.retornaTriats({ camins }),
  cancelaTria: () => P.cancelaTria(),
  altresLlocs: () => P.altresLlocs(),
  textosNotificacio: (textos) => P.textosNotificacio({ textos }),
  demanaNotificacions: () => P.demanaNotificacions(),
};

// ======================================================================= demostració
const ARREL = '/storage/emulated/0', SD = '/storage/1A2B-3C4D';
const ara = Date.now(), DIA = 864e5;
const err = (msg, code) => Object.assign(new Error(msg), { code });
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const COLORS = ['#FFA82E', '#4CC38A', '#5AA9E6', '#E5484D', '#B58CFF', '#F2650F'];

function svgFoto(n) {
  const c1 = COLORS[n % COLORS.length], c2 = COLORS[(n + 2) % COLORS.length];
  const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="800" height="600" fill="url(#g)"/><circle cx="${200 + n * 70}" cy="200" r="80" fill="#F6EFE2" opacity=".85"/><path d="M0 600 L260 330 L420 470 L560 360 L800 600Z" fill="#1E2A3B" opacity=".55"/></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
}

const demo = (() => {
  const nodes = new Map();   // cami → {nom, dir, mida, mod, text?, img?}
  const posa = (cami, o) => {
    const parts = cami.split('/');
    for (let i = 3; i < parts.length; i++) {
      const p = parts.slice(0, i).join('/');
      if (!nodes.has(p) && p.startsWith('/storage/')) nodes.set(p, { dir: true, mod: ara - 30 * DIA });
    }
    nodes.set(cami, { mod: ara - Math.random() * 90 * DIA, ...o });
  };
  posa(ARREL, { dir: true }); posa(SD, { dir: true });
  for (let i = 0; i < 9; i++) posa(`${ARREL}/DCIM/Camera/IMG_202611${String(i + 1).padStart(2, '0')}_1830${i}.jpg`, { mida: 2.1e6 + i * 3e5, mod: ara - i * DIA * 1.7, img: svgFoto(i) });
  posa(`${ARREL}/DCIM/Camera/VID_20261102_101500.mp4`, { mida: 48e6, mod: ara - 13 * DIA });
  posa(`${ARREL}/DCIM/Screenshots/Captura_20261114.png`, { mida: 410e3, mod: ara - DIA, img: svgFoto(4) });
  posa(`${ARREL}/Download/Factura llum novembre.pdf`, { mida: 182e3, mod: ara - 2 * DIA });
  posa(`${ARREL}/Download/XoriguerPDF.apk`, { mida: 7.9e6, mod: ara - 3 * 36e5 });
  posa(`${ARREL}/Download/fotos-festa.zip`, { mida: 15.3e6, mod: ara - 5 * DIA });
  posa(`${ARREL}/Download/llista de la compra.txt`, { mida: 64, mod: ara - 4 * 36e5, text: 'Pa\nLlet\nOus\nTomàquets\nOli d’oliva\n' });
  posa(`${ARREL}/Documents/Receptes/Coca de recapte.txt`, { mida: 412, text: 'Coca de recapte\n\n- Massa de pa\n- Pebrot i albergínia escalivats\n- Arengades\n\nForn a 200 °C uns 25 minuts.\n' });
  posa(`${ARREL}/Documents/Pressupost casa 2026.xlsx`, { mida: 24e3 });
  posa(`${ARREL}/Documents/Carta a l'ajuntament.docx`, { mida: 18e3 });
  posa(`${ARREL}/Documents/Contracte lloguer.pdf`, { mida: 1.2e6 });
  posa(`${ARREL}/Music/Havaneres/El meu avi.mp3`, { mida: 5.4e6 });
  posa(`${ARREL}/Music/Havaneres/La bella Lola.mp3`, { mida: 4.8e6 });
  posa(`${ARREL}/Movies/Vacances a Menorca.mp4`, { mida: 312e6 });
  posa(`${ARREL}/Pictures/Fons de pantalla/muntanya.jpg`, { mida: 1.8e6, img: svgFoto(2) });
  posa(`${ARREL}/WhatsApp/Media/WhatsApp Images/IMG-20261110-WA0003.jpg`, { mida: 160e3, img: svgFoto(5) });
  posa(`${ARREL}/WhatsApp/Media/WhatsApp Documents/Horaris.pdf`, { mida: 96e3 });
  posa(`${ARREL}/Android/data/.nomedia`, { mida: 0 });
  posa(`${ARREL}/.config/preferencies.json`, { mida: 120, text: '{\n  "tema": "blau"\n}\n' });
  posa(`${SD}/Fotos antigues/1998 Casament.jpg`, { mida: 3.3e6, img: svgFoto(1) });
  posa(`${SD}/Fotos antigues/2004 Sant Joan.jpg`, { mida: 2.9e6, img: svgFoto(3) });
  posa(`${SD}/Còpies/telefon-vell.zip`, { mida: 820e6 });
  // per provar les eines noves: duplicats, comprimits, contrasenyes i neteja
  posa(`${ARREL}/WhatsApp/Media/WhatsApp Images/Sent/IMG-20261102-WA0001.jpg`, { mida: 2.4e6, img: svgFoto(1), mod: ara - 10 * DIA });
  posa(`${ARREL}/Pictures/Còpia IMG_20261102.jpg`, { mida: 2.4e6, img: svgFoto(1), mod: ara - 9 * DIA });
  posa(`${ARREL}/WhatsApp/Media/WhatsApp Video/VID-20261101-WA0002.mp4`, { mida: 18.5e6, mod: ara - 14 * DIA });
  posa(`${ARREL}/WhatsApp/Media/WhatsApp Video/VID-20261020-WA0007.mp4`, { mida: 32e6, mod: ara - 26 * DIA });
  posa(`${ARREL}/WhatsApp/Media/WhatsApp Voice Notes/PTT-20261111-WA0004.opus`, { mida: 42e3, mod: ara - 4 * DIA });
  posa(`${ARREL}/Download/Copia de seguretat.7z`, { mida: 6.1e6, mod: ara - 120 * DIA });
  posa(`${ARREL}/Download/Partitures.rar`, { mida: 3.2e6, mod: ara - 140 * DIA });
  posa(`${ARREL}/Download/Documents privats.zip`, { mida: 1.1e6, mod: ara - 3 * DIA, pw: '1234', zip: ['DNI.pdf', 'Escriptures.pdf'] });
  posa(`${ARREL}/Download/Factura llum novembre (1).pdf`, { mida: 182e3, mod: ara - 1 * DIA });
  posa(`${ARREL}/DCIM/Screenshots/Captura_20260702.png`, { mida: 380e3, mod: ara - 130 * DIA, img: svgFoto(2) });
  posa(`${ARREL}/Documents/Carpeta buida`, { dir: true });

  const fills = (cami) => [...nodes.keys()].filter((k) => k !== cami && k.startsWith(cami + '/') && !k.slice(cami.length + 1).includes('/'));
  const fitxa = (cami) => {
    const n = nodes.get(cami), nom = cami.split('/').pop();
    return { nom, cami, dir: !!n.dir, mod: n.mod, ocult: nom.startsWith('.'), mida: n.dir ? 0 : n.mida || 0, fills: n.dir ? fills(cami).length : undefined };
  };
  const total = (cami) => [...nodes.keys()].filter((k) => k === cami || k.startsWith(cami + '/')).reduce((s, k) => s + (nodes.get(k).dir ? 0 : nodes.get(k).mida || 0), 0);
  const desc = (cami) => [...nodes.keys()].filter((k) => k === cami || k.startsWith(cami + '/'));
  const lliure = (dir, nom) => {
    if (!nodes.has(dir + '/' + nom)) return dir + '/' + nom;
    const p = nom.lastIndexOf('.'), b = p > 0 ? nom.slice(0, p) : nom, e = p > 0 ? nom.slice(p) : '';
    for (let i = 2; ; i++) if (!nodes.has(`${dir}/${b} (${i})${e}`)) return `${dir}/${b} (${i})${e}`;
  };
  const mouArbre = (de, a, copia) => {
    for (const k of desc(de)) {
      const n = nodes.get(k), nk = a + k.slice(de.length);
      nodes.set(nk, copia ? { ...n } : n);
      if (!copia) nodes.delete(k);
    }
  };
  let cancela = false;
  const progresSimulat = async (op, totalB, nom) => {
    const passos = 8;
    for (let i = 1; i <= passos; i++) { if (cancela) return false; await espera(70); emet({ op, fet: (totalB * i) / passos, total: totalB, nom }); }
    return true;
  };
  const PAP = ARREL + '/.Paperera Xoriguer';
  const indexPap = new Map();
  const caixa = { pin: '', oberta: false, arxius: new Map(), id: 0 };
  let obertPendent = typeof location !== 'undefined' && /[?&]obert/.test(location.search);
  // ?rebuts a l'adreça: simula que una altra app ha compartit arxius amb Xoriguer Arxius
  let rebuts = typeof location !== 'undefined' && /[?&]rebuts/.test(location.search)
    ? [{ nom: 'Entrades concert.pdf', mida: 240e3 }, { nom: 'Foto del sopar.jpg', mida: 1.9e6 }] : [];
  const APPS = [
    ['WhatsApp', 'com.whatsapp', '2.26.21', 98e6, '#25D366', 400], ['Xoriguer PDF', 'cat.xoriguer.pdf', '1.0.0', 7.9e6, '#E5484D', 2],
    ['Google Maps', 'com.google.android.apps.maps', '12.4', 152e6, '#4285F4', 700], ['Telegram', 'org.telegram.messenger', '11.2', 76e6, '#2AABEE', 300],
    ['Calculadora', 'com.android.calculator2', '9.0', 3e6, '#5A6B85', 900, true], ['Spotify', 'com.spotify.music', '9.0.12', 110e6, '#1DB954', 120],
  ].map(([nom, paquet, versio, mida, color, dies, sistema]) => ({ nom, paquet, versio, mida, color, instal: ara - dies * DIA, mod: ara - dies * DIA / 3, sistema: !!sistema, splits: paquet.includes('maps') ? 3 : 0 }));

  return {
    url: (cami) => nodes.get(cami)?.img || '',
    estatPermis: async () => ({ concedit: true, demo: true }),
    demanaPermis: async () => ({ concedit: true }),
    unitats: async () => ({
      unitats: [
        { cami: ARREL, nom: null, interna: true, extraible: false, total: 128e9, lliure: 41.6e9 },
        { cami: SD, nom: 'SD', interna: false, extraible: true, total: 64e9, lliure: 22.9e9 },
      ],
      descarregues: ARREL + '/Download',
    }),
    llista: async (cami) => {
      await espera(60);
      if (!nodes.has(cami)) throw err('No existeix', 'NO_EXISTEIX');
      return { cami, arxius: fills(cami).map(fitxa) };
    },
    info: async (cami, tot) => {
      if (!nodes.has(cami)) throw err('No existeix', 'NO_EXISTEIX');
      const f = fitxa(cami);
      if (tot && f.dir) { const d = desc(cami); f.mida = total(cami); f.nfitxers = d.filter((k) => !nodes.get(k).dir).length; f.ncarpetes = d.filter((k) => nodes.get(k).dir).length - 1; }
      return { ...f, existeix: true, llegible: true, escrivible: true };
    },
    existeix: async (cami) => nodes.has(cami),
    creaCarpeta: async (cami) => { if (nodes.has(cami)) throw err('Ja existeix', 'JA_EXISTEIX'); nodes.set(cami, { dir: true, mod: Date.now() }); return fitxa(cami); },
    reanomena: async (cami, nom) => {
      const nou = cami.replace(/[^/]+$/, nom);
      if (nodes.has(nou) && nou !== cami) throw err('Ja existeix', 'JA_EXISTEIX');
      mouArbre(cami, nou, false); return fitxa(nou);
    },
    llegeixText: async (cami) => ({ text: nodes.get(cami)?.text ?? '', tallat: false }),
    escriuText: async (cami, text) => {
      const n = nodes.get(cami) || {};
      nodes.set(cami, { ...n, text, mida: new Blob([text]).size, mod: Date.now() }); return fitxa(cami);
    },
    copia: async (origens, desti, mou, conflicte = 'reanomena') => {
      cancela = false;
      let fets = 0, saltats = 0;
      const tb = origens.reduce((s, o) => s + total(o), 0);
      if (!(await progresSimulat(mou ? 'mou' : 'copia', tb, origens[0]?.split('/').pop()))) return { fets, saltats, cancelat: true };
      for (const o of origens) {
        if (!nodes.has(o)) continue;
        if (desti === o || desti.startsWith(o + '/')) throw err("No es pot copiar una carpeta dins d'ella mateixa", 'DINS');
        const nom = o.split('/').pop(), mateix = o.replace(/\/[^/]+$/, '') === desti;
        if (mou && mateix) { saltats++; continue; }
        let d = desti + '/' + nom;
        if (nodes.has(d)) {
          if (conflicte === 'salta') { saltats++; continue; }
          if (conflicte === 'substitueix' && !mateix) desc(d).forEach((k) => nodes.delete(k)); else d = lliure(desti, nom);
        }
        mouArbre(o, d, !mou); fets++;
      }
      return { fets, saltats, cancelat: false };
    },
    aLaPaperera: async (camins) => {
      if (!nodes.has(PAP)) nodes.set(PAP, { dir: true, mod: Date.now() });
      let i = 0;
      for (const c of camins) {
        if (!nodes.has(c)) continue;
        if (c.startsWith(PAP + '/')) { desc(c).forEach((k) => nodes.delete(k)); continue; }
        const id = `${PAP}/${Date.now()}_${i++}`;
        indexPap.set(id, { orig: c, nom: c.split('/').pop(), t: Date.now(), mida: total(c) });
        mouArbre(c, id, false);
      }
      return { fets: i };
    },
    esborra: async (camins) => { for (const c of camins) desc(c).forEach((k) => nodes.delete(k)); return { fets: camins.length }; },
    paperera: async () => ({
      arxius: fills(PAP).filter((k) => !k.split('/').pop().startsWith('.')).map((k) => {
        const e = indexPap.get(k) || {};
        return { id: k, cami: k, nom: e.nom || k.split('/').pop(), orig: e.orig || '', t: e.t || nodes.get(k).mod, dir: !!nodes.get(k).dir, mida: e.mida || 0 };
      }),
    }),
    restaura: async (camins) => {
      for (const c of camins) {
        const e = indexPap.get(c); if (!e) continue;
        let d = e.orig; if (nodes.has(d)) d = lliure(d.replace(/\/[^/]+$/, ''), e.nom);
        mouArbre(c, d, false); indexPap.delete(c);
      }
      return { fets: camins.length };
    },
    buidaPaperera: async (camins = []) => {
      for (const k of fills(PAP)) if (!camins.length || camins.includes(k)) { desc(k).forEach((x) => nodes.delete(x)); indexPap.delete(k); }
      return { fets: true };
    },
    cerca: async (cami, text, ocults) => {
      await espera(300);
      const t = text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
      const r = [...nodes.keys()].filter((k) => k.startsWith(cami + '/')).filter((k) => {
        const rel = k.slice(cami.length + 1);
        if (!ocults && rel.split('/').some((p) => p.startsWith('.'))) return false;
        return k.split('/').pop().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().includes(t);
      });
      return { arxius: r.map(fitxa), mes: false };
    },
    analitza: async (cami) => {
      const fs = fills(cami);
      cancela = false;
      for (let i = 0; i < fs.length; i++) { await espera(40); if (cancela) return { cancelat: true, fills: [], grans: [], total: 0 }; emet({ op: 'analitza', fet: i + 1, total: fs.length, nom: fs[i].split('/').pop() }); }
      const f = fs.map((k) => ({ ...fitxa(k), mida: total(k), nfitxers: desc(k).filter((x) => !nodes.get(x).dir).length }));
      const grans = desc(cami).filter((k) => !nodes.get(k).dir).sort((a, b) => nodes.get(b).mida - nodes.get(a).mida).slice(0, 60).map(fitxa);
      return { cami, total: total(cami), fills: f, grans, cancelat: false };
    },
    categoria: async (tipus) => {
      const E = { imatges: /\.(jpe?g|png|gif|webp)$/i, videos: /\.(mp4|mkv|webm)$/i, musica: /\.(mp3|m4a|ogg|flac)$/i, apk: /\.apk$/i, zip: /\.(zip|rar|7z)$/i, documents: /\.(pdf|docx?|xlsx?|pptx?|txt|odt)$/i, recents: /\.[a-z0-9]+$/i };
      const r = [...nodes.keys()].filter((k) => !nodes.get(k).dir && E[tipus]?.test(k) && !k.includes('/.')).sort((a, b) => nodes.get(b).mod - nodes.get(a).mod);
      return { arxius: r.slice(0, tipus === 'recents' ? 50 : 500).map(fitxa) };
    },
    miniatura: async (cami) => { await espera(30); const s = nodes.get(cami)?.img; return s ? { src: s } : {}; },
    obre: async () => { throw err('Demo', 'DEMO'); },
    teApp: async () => false,
    comparteix: async () => { throw err('Demo', 'DEMO'); },
    comprimeix: async (camins, desti, pw) => {
      cancela = false;
      const tb = camins.reduce((s, o) => s + total(o), 0);
      if (!(await progresSimulat('comprimeix', tb, desti.split('/').pop()))) return { cancelat: true };
      const d = lliure(desti.replace(/\/[^/]+$/, ''), desti.split('/').pop());
      nodes.set(d, { mida: Math.round(tb * 0.7), mod: Date.now(), pw: pw || undefined, zip: camins.flatMap((c) => desc(c).map((k) => c.split('/').pop() + k.slice(c.length) + (nodes.get(k).dir ? '/' : ''))) });
      return fitxa(d);
    },
    llistaZip: async (cami) => {
      const n = nodes.get(cami);
      if (/\.rar$/i.test(cami) && /partitures/i.test(cami)) return { entrades: [{ nom: 'Partitures/Rossinyol.pdf', dir: false, mida: 1.4e6 }, { nom: 'Partitures/Muntanyes del Canigó.pdf', dir: false, mida: 2.1e6 }], total: 2, xifrat: false, tipus: 'rar' };
      const noms = n?.zip || ['festa/', 'festa/foto 1.jpg', 'festa/foto 2.jpg', 'festa/foto 3.jpg', 'festa/video.mp4', 'llegeix-me.txt'];
      return { entrades: noms.map((nom, i) => ({ nom, dir: nom.endsWith('/'), mida: nom.endsWith('/') ? 0 : 1e6 * (i + 1), comp: 7e5 * (i + 1), mod: n?.mod })), total: noms.length, xifrat: !!n?.pw };
    },
    descomprimeix: async (cami, desti, pw) => {
      cancela = false;
      const n = nodes.get(cami);
      if (n?.pw && !pw) throw err('Contrasenya', 'CONTRASENYA');
      if (n?.pw && pw !== n.pw) throw err('Contrasenya', 'CONTRASENYA_MALA');
      if (!(await progresSimulat('descomprimeix', nodes.get(cami)?.mida || 1e6, cami.split('/').pop()))) return { cancelat: true };
      const d = nodes.has(desti) ? lliure(desti.replace(/\/[^/]+$/, ''), desti.split('/').pop()) : desti;
      nodes.set(d, { dir: true, mod: Date.now() });
      for (const e of (await demo.llistaZip(cami)).entrades) {
        if (e.dir) nodes.set(`${d}/${e.nom.replace(/\/$/, '')}`, { dir: true, mod: Date.now() });
        else posa(`${d}/${e.nom}`, { mida: e.mida, mod: Date.now(), img: /\.jpg$/.test(e.nom) ? svgFoto(e.mida / 1e6) : undefined });
      }
      return { ...fitxa(d), cancelat: false };
    },
    cancela: async () => { cancela = true; },

    // ---------- eines ----------
    neteja: async () => {
      const arxius = [...nodes.keys()].filter((k) => k.startsWith(ARREL + '/') && !k.includes('/.'));
      cancela = false;
      for (let i = 0; i < 6; i++) { await espera(120); if (cancela) return { grups: [], cancelat: true }; emet({ op: 'neteja', fet: (i + 1) * 9, total: 0, nom: '' }); }
      const g = { wa_videos: [], wa_imatges: [], wa_veu: [], telegram: [], apk_instal: [], apk: [], captures: [], descarregues: [], grans: [], buides: [] };
      for (const k of arxius) {
        const n = nodes.get(k), edat = ara - n.mod;
        if (n.dir) { if (!fills(k).length && !k.includes('/Android')) g.buides.push(k); continue; }
        if (k.includes('/WhatsApp Video/')) g.wa_videos.push(k);
        else if (k.includes('/WhatsApp Images/')) g.wa_imatges.push(k);
        else if (k.includes('/WhatsApp Voice Notes/')) g.wa_veu.push(k);
        if (/\.apk$/i.test(k)) g[/XoriguerPDF/.test(k) ? 'apk_instal' : 'apk'].push(k);
        else if (k.includes('/Screenshots/') && edat > 30 * DIA) g.captures.push(k);
        else if (k.includes('/Download/') && edat > 90 * DIA) g.descarregues.push(k);
        if (n.mida > 100e6) g.grans.push(k);
      }
      return { grups: Object.entries(g).filter(([, l]) => l.length).map(([id, l]) => ({ id, n: l.length, mida: l.reduce((s, k) => s + (nodes.get(k).mida || 0), 0), arxius: l.map(fitxa).sort((a, b) => b.mida - a.mida) })) };
    },
    duplicats: async (cami) => {
      const fs = [...nodes.keys()].filter((k) => k.startsWith(cami + '/') && !nodes.get(k).dir && !k.includes('/.'));
      cancela = false;
      for (let i = 0; i < fs.length; i += 4) { await espera(25); if (cancela) return { grups: [], cancelat: true }; emet({ op: 'duplicats', fet: i, total: fs.length, nom: '' }); }
      const per = new Map();
      for (const k of fs) { const n = nodes.get(k); const c = `${n.mida}|${n.img || ''}`; if (!per.has(c)) per.set(c, []); per.get(c).push(k); }
      const grups = [...per.values()].filter((l) => l.length > 1).map((l) => ({ mida: nodes.get(l[0]).mida, arxius: l.map(fitxa).sort((a, b) => a.mod - b.mod) }));
      return { grups, sobra: grups.reduce((s, g) => s + g.mida * (g.arxius.length - 1), 0), revisats: fs.length };
    },
    compartits: async () => ({ arxius: rebuts }),
    descartaCompartits: async () => { rebuts = []; },
    desaCompartits: async (desti, nomText) => {
      await progresSimulat('copia', 1e6, rebuts[0]?.nom);
      const camins = rebuts.map((r) => { const c = lliure(desti, r.nom === 'text' ? nomText : r.nom); posa(c, { mida: r.mida, mod: Date.now(), text: r.text }); return c; });
      rebuts = [];
      return { camins, cancelat: false };
    },
    apps: async (sistema) => ({ apps: APPS.filter((a) => sistema || !a.sistema) }),
    iconaApp: async (paquet) => {
      const a = APPS.find((x) => x.paquet === paquet); if (!a) return {};
      const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="${a.color}"/><text x="24" y="32" font-family="sans-serif" font-size="22" font-weight="700" text-anchor="middle" fill="#fff">${a.nom[0]}</text></svg>`;
      return { src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s) };
    },
    copiaApps: async (paquets, desti) => {
      await progresSimulat('copia', 3e7, paquets[0]);
      for (const p of paquets) { const a = APPS.find((x) => x.paquet === p); posa(lliure(desti, `${a.nom} ${a.versio}.apk`), { mida: a.mida, mod: Date.now() }); }
      return { fets: paquets.length, cancelat: false };
    },
    obreApp: async () => { throw err('Demo', 'DEMO'); },
    desinstalla: async () => { throw err('Demo', 'DEMO'); },
    infoApp: async () => { throw err('Demo', 'DEMO'); },
    caixaEstat: async () => ({ configurada: !!caixa.pin, oberta: caixa.oberta, empremta: false, empremtaDisponible: false }),
    caixaCrea: async (pin) => { caixa.pin = pin; caixa.oberta = true; return demo.caixaEstat(); },
    caixaObre: async (pin) => { await espera(300); if (pin !== caixa.pin) throw err('PIN', 'PIN_INCORRECTE'); caixa.oberta = true; return demo.caixaEstat(); },
    caixaObreEmpremta: async () => { throw err('Sense', 'SENSE_EMPREMTA'); },
    caixaActivaEmpremta: async () => { throw err('Sense', 'SENSE_EMPREMTA'); },
    caixaTreuEmpremta: async () => demo.caixaEstat(),
    caixaCanviaPin: async (nou) => { caixa.pin = nou; },
    caixaTanca: async () => { caixa.oberta = false; },
    caixaLlista: async () => { if (!caixa.oberta) throw err('Tancada', 'TANCADA'); return { arxius: [...caixa.arxius.entries()].map(([id, e]) => ({ id, cami: 'caixa:' + id, ...e, dir: false })) }; },
    caixaAfegeix: async (camins) => {
      let n = 0;
      for (const c of camins) for (const k of desc(c)) {
        const x = nodes.get(k); if (x.dir) continue;
        caixa.arxius.set(String(++caixa.id), { nom: k.split('/').pop(), mida: x.mida, mod: x.mod, orig: k.replace(/\/[^/]+$/, ''), t: Date.now(), node: x }); n++;
      }
      await progresSimulat('caixa', 1e6, '');
      for (const c of camins) desc(c).forEach((k) => nodes.delete(k));
      return { fets: n, cancelat: false };
    },
    caixaTreu: async (ids, desti) => {
      for (const id of ids) { const e = caixa.arxius.get(id); if (!e) continue; nodes.set(lliure(desti, e.nom), e.node); caixa.arxius.delete(id); }
      return { fets: ids.length, cancelat: false };
    },
    caixaMostra: async (id) => { const e = caixa.arxius.get(id); const c = '/caixa-vista/' + e.nom; nodes.set(c, e.node); return fitxa(c); },
    caixaEsborra: async (ids) => { ids.forEach((id) => caixa.arxius.delete(id)); return { fets: ids.length }; },
    servidorInicia: async () => { await espera(300); return { url: 'http://192.168.1.34:8090/?k=demo42', ip: '192.168.1.34', port: 8090 }; },
    servidorAtura: async () => {},
    caixaMiniatura: async (id) => { const e = caixa.arxius.get(id); return e?.node?.img ? { src: e.node.img } : {}; },
    // ?obert a l'adreça: simula que una altra app demana obrir un ZIP amb Xoriguer Arxius
    obertAmb: async () => {
      if (!obertPendent) return {};
      obertPendent = false;
      const c = '/cache/obert/Fotos del viatge.zip';
      nodes.set(c, { mida: 4.2e6, mod: Date.now(), zip: ['Viatge/', 'Viatge/platja.jpg', 'Viatge/sopar.jpg'] });
      return { ...fitxa(c), temporal: true, hiHa: true };
    },
    // ?tria a l'adreça: simula que una altra app (Xoriguer Receptes) demana triar un fitxer
    modeTria: async () => ({ tria: /[?&]tria\b/.test(location.search), tipus: ['application/json'], multiple: false, app: 'Xoriguer Receptes' }),
    retornaTriats: async (camins) => { window.__triat = camins; },
    cancelaTria: async () => { window.__triat = null; },
    altresLlocs: async () => ({ triat: false }),
    textosNotificacio: async () => {},
    demanaNotificacions: async () => ({ concedit: true }),
  };
})();

export const fs = NATIU ? natiu : demo;
