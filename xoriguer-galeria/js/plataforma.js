// Xoriguer Galeria — plataforma: Android (connector XoriguerGaleria + /_xgaleria_/...) o demostració al navegador.
const C = window.Capacitor;
export const NATIU = !!(C && C.isNativePlatform && C.isNativePlatform());
const G = NATIU ? (C.Plugins?.XoriguerGaleria || C.registerPlugin?.('XoriguerGaleria')) : null;
export const APP = NATIU ? (C.Plugins?.App || C.registerPlugin?.('App')) : null;
export const tipus = NATIU ? 'android' : 'demo';
let SDK = 0;
export const sdk = () => SDK;
/** Android 11+: paperera del sistema (30 dies). A la demo també. */
export const tePaperera = () => !NATIU || SDK >= 30;

// format natiu d'una fila: [id, t, data, carpeta, nom, mida, w, h, durada, mod, mime]
function deFila(f) {
  return { id: f[0], t: f[1] ? 'v' : 'i', d: f[2], b: f[3], n: f[4], s: f[5], w: f[6], h: f[7], du: f[8], m: f[9], mi: f[10], k: (f[1] ? 'v' : 'i') + f[0] };
}
function deIndex(j) {
  SDK = j.sdk || SDK;
  const carpetes = new Map();
  for (const id in j.b) { const [nom, dir, rel] = j.b[id]; carpetes.set(id, { id, nom: nom || dir.split('/').pop() || '?', dir, rel }); }
  return { carpetes, items: j.f.map(deFila) };
}

export async function permis(demana = false, torna = false) {
  if (!NATIU) return { ok: true };
  return G.permis({ nomesMira: !demana, torna });
}

/** El que té triat el launcher Full: { hi, estil, color }. null si no ha respost (es queda el que hi havia). */
export async function launcherFull() {
  if (!NATIU) return { hi: false };
  try { return await G.launcherFull(); } catch (e) { return e?.code === 'UNIMPLEMENTED' ? { hi: false } : null; }
}

/** Índex de fotos. fresc=false: el darrer desat (instantani); true: torna a llegir MediaStore. Retorna {carpetes, items, text} o null. */
export async function index(fresc) {
  if (!NATIU) return demoIndex();
  try {
    if (fresc) await G.escaneja();
    const r = await fetch('/_xgaleria_/index.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return null;
    const text = await r.text();
    const ix = deIndex(JSON.parse(text));
    ix.text = text;
    return ix;
  } catch (e) {
    console.warn('index', e);
    return null;
  }
}

// ---------------- adreces de les imatges ----------------
const FORMATS_WEB = /^image\/(jpeg|jpg|png|webp|gif|bmp|avif|svg\+xml|x-icon)$/i;
// fotos substituïdes per una edició en aquesta sessió: les adreces canvien perquè el WebView no mostri la versió vella
const EDITADES = new Map();
export const marcaEditada = (it) => EDITADES.set(it.k, Date.now());
const e = (it) => (EDITADES.has(it.k) ? '&e=' + EDITADES.get(it.k) : '');
export function mini(it, px) {
  if (!NATIU) return it.url || demoSvg(it, px <= 300 ? 240 : 520);
  return `/_xgaleria_/mini/${it.id}?t=${it.t}&m=${px}&v=${it.m || 0}${e(it)}`;
}
export function orig(it) {
  if (!NATIU) return it.t === 'v' ? '' : it.url || demoSvg(it, 1600);
  return `/_xgaleria_/orig/${it.id}?t=${it.t}${e(it)}`;
}
/** URL per veure la foto sencera al visor: l'original si el WebView la sap mostrar i no és enorme; si no, descodificada. */
export function gran(it) {
  if (!NATIU) return it.url || demoSvg(it, 1600);
  const enorme = (it.w * it.h > 48e6) || it.s > 25e6;
  if (FORMATS_WEB.test(it.mi || '') && !enorme) return orig(it);
  return `/_xgaleria_/gran/${it.id}?m=${enorme ? 4096 : 3072}${e(it)}`;
}
/** URL de la foto per editar-la (a resolució completa si el WebView la sap llegir; si no, descodificada a JPEG). */
export function editable(it) {
  if (!NATIU) return it.url || demoSvg(it, 2400);
  if (FORMATS_WEB.test(it.mi || '') && !/gif|svg|icon/i.test(it.mi) && it.w * it.h <= 48e6) return orig(it);
  return `/_xgaleria_/gran/${it.id}?m=4096${e(it)}`;
}
/** Es pot sobreescriure l'original? Només JPEG i PNG (la resta, com HEIC, es desa com a còpia JPG). */
export const potSubstituir = (it) => /^image\/(jpe?g|png)$/i.test(it.mi || '');

/** Desa la foto editada (blob): mode 'copia' (foto nova al mateix àlbum) o 'substitueix'. Retorna {ok, id, cancelat}. */
export async function desaEdicio(it, blob, mode) {
  if (!NATIU) {
    const id = ++DEMO.seg;
    const url = URL.createObjectURL(blob);
    if (mode === 'copia') {
      const nom = it.n.replace(/(\.[^.]+)?$/, '_editada.jpg');
      DEMO.items.push({ ...it, id, k: 'i' + id, n: nom, url, mi: 'image/jpeg', s: blob.size, m: Math.floor(Date.now() / 1000) });
      return { ok: true, id };
    }
    const x = DEMO.items.find((y) => y.k === it.k);
    if (x) Object.assign(x, { url, s: blob.size, m: Math.floor(Date.now() / 1000) });
    return { ok: true, id: it.id };
  }
  // el pont de Capacitor passa text: la foto va en trossos de base64
  await G.desaInici();
  const TROS = 768 * 1024;
  for (let i = 0; i < blob.size; i += TROS) {
    const b64 = await new Promise((ok, ko) => {
      const r = new FileReader();
      r.onload = () => ok(String(r.result).split(',')[1] || '');
      r.onerror = ko;
      r.readAsDataURL(blob.slice(i, i + TROS));
    });
    await G.desaTros({ b64 });
  }
  try { return await G.desaFi({ item: { id: it.id, t: it.t }, mode, mime: blob.type }); } catch (e) { return { ok: false, msg: String(e.message || e) }; }
}

export const uriExtern = (u, foto) => (foto ? `/_xgaleria_/uri-gran?u=${encodeURIComponent(u)}` : `/_xgaleria_/uri?u=${encodeURIComponent(u)}`);

const it2 = (items) => items.map((x) => ({ id: x.id, t: x.t }));

// ---------------- operacions ----------------
export async function paperera(items, restaura = false) {
  if (!NATIU) return demoPaperera(items, restaura);
  try { return (await G.paperera({ items: it2(items), restaura })).ok; } catch { return false; }
}
export async function llistaPaperera() {
  if (!NATIU) return DEMO.paperera.map((x) => ({ ...x }));
  const r = await G.llistaPaperera();
  return JSON.parse(r.json || '[]').map((f) => ({ id: f[0], t: f[1] ? 'v' : 'i', n: f[2], exp: f[3], s: f[4], m: f[5], mi: f[6], k: (f[1] ? 'v' : 'i') + f[0], d: f[5] * 1000 }));
}
export async function buidaPaperera() {
  if (!NATIU) { DEMO.paperera = []; return true; }
  try { return (await G.buidaPaperera()).ok; } catch { return false; }
}
export async function elimina(items) {
  if (!NATIU) {
    const ks = new Set(items.map((x) => x.k));
    DEMO.items = DEMO.items.filter((x) => !ks.has(x.k));
    DEMO.paperera = DEMO.paperera.filter((x) => !ks.has(x.k));
    return true;
  }
  try { return (await G.elimina({ items: it2(items) })).ok; } catch { return false; }
}
/** desti = {rel, abs}. Retorna {ok, fets, errors}. */
export async function mou(items, desti, copia) {
  if (!NATIU) return demoMou(items, desti, copia);
  try { return await G.mou({ items: it2(items), rel: desti.rel || '', abs: desti.abs || '', copia: !!copia }); } catch (e) { return { ok: false, fets: 0, errors: items.length, msg: String(e.message || e) }; }
}
export async function reanomena(it, nom) {
  if (!NATIU) { const x = DEMO.items.find((y) => y.k === it.k); if (x) x.n = nom; return true; }
  try { return (await G.reanomena({ item: { id: it.id, t: it.t }, nom })).ok; } catch { return false; }
}
export async function comparteix(items, titol) {
  if (!NATIU) {
    if (navigator.share) try { await navigator.share({ title: items.map((x) => x.n).join(', ') }); } catch { /* cancel·lat */ }
    return;
  }
  return G.comparteix({ items: it2(items), titol });
}
/** accio: edita | utilitza | amb | mapa */
export async function obre(it, accio, extra = {}) {
  if (!NATIU) {
    if (accio === 'mapa') window.open(`https://www.openstreetmap.org/?mlat=${extra.lat}&mlon=${extra.lon}#map=15/${extra.lat}/${extra.lon}`, '_blank');
    return false;
  }
  try { await G.obre({ item: it && it.id != null ? { id: it.id, t: it.t } : undefined, uri: it?.uri, accio, ...extra }); return true; } catch { return false; }
}
export async function info(it) {
  if (!NATIU) return demoInfo(it);
  try { return await G.info(it.uri ? { uri: it.uri } : { item: { id: it.id, t: it.t } }); } catch { return {}; }
}
export function pantallaCompleta(si) { if (NATIU) G.pantallaCompleta({ si }).catch(() => {}); }
export async function inicial() { if (!NATIU) return null; try { const r = await G.inicial(); return r && r.uri ? r : null; } catch { return null; } }
export function onObre(fn) { if (NATIU) G.addListener('obre', fn); }
export function onCanvi(fn) { if (NATIU) G.addListener('canvi', fn); }
export async function midaMinis() { if (!NATIU) return 0; try { return (await G.midaMiniatures()).bytes; } catch { return 0; } }
export async function netejaMinis() { if (!NATIU) return 0; try { return (await G.netejaMiniatures()).bytes; } catch { return 0; } }

// =====================================================================
// Demostració al navegador: un mòbil fals amb ~700 fotos generades.
// =====================================================================
const DEMO = { items: null, carpetes: null, paperera: [], seg: 900000 };
const ALBUMS_DEMO = [
  ['c', 'Camera', '/storage/emulated/0/DCIM/Camera', 'DCIM/Camera/', 360],
  ['s', 'Screenshots', '/storage/emulated/0/Pictures/Screenshots', 'Pictures/Screenshots/', 55],
  ['w', 'WhatsApp Images', '/storage/emulated/0/Android/media/com.whatsapp/WhatsApp/Media/WhatsApp Images', 'Android/media/com.whatsapp/WhatsApp/Media/WhatsApp Images/', 110],
  ['m', 'Menorca 2025', '/storage/emulated/0/Pictures/Menorca 2025', 'Pictures/Menorca 2025/', 70],
  ['f', 'Família', '/storage/emulated/0/Pictures/Família', 'Pictures/Família/', 48],
  ['d', 'Download', '/storage/emulated/0/Download', 'Download/', 26],
  ['t', 'Telegram', '/storage/emulated/0/Pictures/Telegram', 'Pictures/Telegram/', 22],
];
function aleatori(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function demoCrea() {
  const r = aleatori(20261116);
  DEMO.carpetes = new Map(ALBUMS_DEMO.map(([id, nom, dir, rel]) => [id, { id, nom, dir, rel }]));
  const items = [];
  let id = 1000;
  const ara = Date.now();
  for (const [b, , , , n] of ALBUMS_DEMO) {
    for (let i = 0; i < n; i++) {
      // més fotos recents; algunes el mateix dia d'anys anteriors (records)
      let d;
      if (b === 'm') d = new Date(2025, 7, 3 + Math.floor(r() * 12), 9 + Math.floor(r() * 11), Math.floor(r() * 60)).getTime();
      else if (r() < 0.04) { const x = new Date(ara); x.setFullYear(x.getFullYear() - 1 - Math.floor(r() * 3)); x.setHours(10 + Math.floor(r() * 9)); d = x.getTime(); }
      else d = ara - Math.pow(r(), 2.2) * 3.2 * 365 * 864e5;
      const video = b !== 's' && r() < 0.08;
      const vertical = b === 's' || r() < 0.45;
      const w = b === 's' ? 1080 : vertical ? 3000 : 4000, h = b === 's' ? 2400 : vertical ? 4000 : 3000;
      const nom = b === 's' ? `Screenshot_${new Date(d).toISOString().slice(0, 10).replace(/-/g, '')}.png`
        : b === 'w' ? `IMG-${new Date(d).toISOString().slice(0, 10).replace(/-/g, '')}-WA${String(i).padStart(4, '0')}.jpg`
        : (video ? 'VID_' : 'IMG_') + new Date(d).toISOString().slice(0, 19).replace(/[-:T]/g, '').replace(/^(\d{8})/, '$1_') + (video ? '.mp4' : '.jpg');
      id++;
      items.push({ id, t: video ? 'v' : 'i', d, b, n: nom, s: Math.round((video ? 20e6 : 2.5e6) * (0.4 + r())), w: video ? 1920 : w, h: video ? 1080 : h,
        du: video ? Math.round(4000 + r() * 90000) : 0, m: Math.floor(d / 1000), mi: video ? 'video/mp4' : b === 's' ? 'image/png' : 'image/jpeg', k: (video ? 'v' : 'i') + id,
        hue: Math.floor(r() * 360), forma: Math.floor(r() * 4) });
    }
  }
  DEMO.items = items;
}
function demoIndex() {
  if (!DEMO.items) demoCrea();
  return new Promise((ok) => setTimeout(() => ok({ carpetes: DEMO.carpetes, items: DEMO.items.slice(), text: String(DEMO.items.length) + JSON.stringify(DEMO.items.map((x) => x.b + x.n).join()).length }), 30));
}
const svgCache = new Map();
function demoSvg(it, px) {
  const k = it.k + px;
  if (svgCache.has(k)) return svgCache.get(k);
  const h = it.hue ?? (it.id * 47) % 360;
  const ww = it.w >= it.h ? 400 : 300, hh = it.w >= it.h ? 300 : 400;
  const sc = it.b === 's';
  const cos = sc
    ? `<rect width="${ww}" height="${hh}" fill="hsl(${h},20%,92%)"/><rect y="0" width="${ww}" height="34" fill="hsl(${h},55%,45%)"/>` +
      [60, 110, 160, 210, 260, 310].map((y, i) => `<rect x="20" y="${y}" width="${ww - 40 - (i % 3) * 40}" height="30" rx="8" fill="hsl(${h},30%,${80 - i * 3}%)"/>`).join('')
    : `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${h},70%,72%)"/><stop offset="1" stop-color="hsl(${(h + 40) % 360},60%,55%)"/></linearGradient></defs>
       <rect width="${ww}" height="${hh}" fill="url(#g)"/>
       <circle cx="${ww * (0.2 + (it.forma % 3) * 0.28)}" cy="${hh * 0.28}" r="${ww * 0.09}" fill="hsl(${(h + 180) % 360},80%,92%)"/>
       <path d="M0 ${hh} L${ww * 0.3} ${hh * (0.45 + (it.forma % 2) * 0.1)} L${ww * 0.6} ${hh} Z" fill="hsl(${(h + 200) % 360},35%,32%)"/>
       <path d="M${ww * 0.35} ${hh} L${ww * 0.7} ${hh * 0.55} L${ww * 1.05} ${hh} Z" fill="hsl(${(h + 210) % 360},40%,24%)"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ww} ${hh}" width="${ww * px / 400}" height="${hh * px / 400}">${cos}</svg>`;
  const u = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  svgCache.set(k, u);
  return u;
}
function demoPaperera(items, restaura) {
  const ks = new Set(items.map((x) => x.k));
  if (restaura) {
    const tornen = DEMO.paperera.filter((x) => ks.has(x.k));
    DEMO.paperera = DEMO.paperera.filter((x) => !ks.has(x.k));
    DEMO.items.push(...tornen.map((x) => { const y = { ...x }; delete y.exp; return y; }));
  } else {
    const van = DEMO.items.filter((x) => ks.has(x.k));
    DEMO.items = DEMO.items.filter((x) => !ks.has(x.k));
    DEMO.paperera.push(...van.map((x) => ({ ...x, exp: Date.now() + 30 * 864e5 })));
  }
  return true;
}
function demoMou(items, desti, copia) {
  let b = [...DEMO.carpetes.values()].find((c) => c.rel === desti.rel);
  if (!b) {
    b = { id: 'n' + Date.now(), nom: desti.rel.replace(/\/$/, '').split('/').pop(), dir: '/storage/emulated/0/' + desti.rel.replace(/\/$/, ''), rel: desti.rel };
    DEMO.carpetes.set(b.id, b);
  }
  for (const it of items) {
    const x = DEMO.items.find((y) => y.k === it.k);
    if (!x) continue;
    if (copia) { const id = ++DEMO.seg; DEMO.items.push({ ...x, id, k: x.t + id, b: b.id }); } else x.b = b.id;
  }
  return { ok: true, fets: items.length, errors: 0 };
}
function demoInfo(it) {
  const c = DEMO.carpetes?.get(it.b);
  const o = { nom: it.n, mida: it.s, mime: it.mi, cami: c ? c.dir + '/' + it.n : it.n };
  if (it.t === 'v') return { ...o, durada: it.du, w: it.w, h: it.h };
  if (it.b === 'c' || it.b === 'm') Object.assign(o, { marca: 'Xiaomi', model: 'Mi 10T Lite', f: '1.89', exposicio: '0.004', iso: '100', focal: '4.7', w: it.w, h: it.h });
  if (it.b === 'm') Object.assign(o, { lat: 39.9496 + (it.id % 7) / 100, lon: 4.1104 - (it.id % 5) / 100 });
  return o;
}
