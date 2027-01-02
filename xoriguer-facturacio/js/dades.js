// Dades de l'app: emissors, clients, productes, documents (factures, pressupostos, rectificatives) i comptadors.
// Tot es guarda a IndexedDB en un sol objecte (són poques dades: es llegeix a l'arrencada i es treballa en memòria).
// A l'escriptori, a més, cada canvi es copia a Documents\Xoriguer Facturació\copia-seguretat.json.
import { uid } from './util.js';

const NOM_DB = 'xoriguer-facturacio';
export const VERSIO_DADES = 1;

export const D = {
  versio: VERSIO_DADES,
  emissors: [],
  clients: [],
  productes: [],
  documents: [],
  comptadors: {},
  verifactu: { registres: [] },
};

let dbP = null;
function db() {
  dbP ||= new Promise((res, rej) => {
    const r = indexedDB.open(NOM_DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbP;
}
async function kv(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction('kv', mode);
    const r = fn(t.objectStore('kv'));
    t.oncomplete = () => res(r?.result);
    t.onerror = () => rej(t.error);
  });
}

const escoltes = new Set();
/** fn() es crida després de cada canvi desat (per refrescar vistes o fer la còpia de seguretat). */
export const enCanvi = (fn) => escoltes.add(fn);

export async function carrega() {
  let x = null;
  try { x = await kv('readonly', (s) => s.get('dades')); } catch (e) { console.warn('IndexedDB', e); }
  if (x && typeof x === 'object') posaTot(x);
  return D;
}

/** Substitueix totes les dades (còpia de seguretat restaurada). */
export function posaTot(x) {
  D.versio = VERSIO_DADES;
  D.emissors = Array.isArray(x.emissors) ? x.emissors : [];
  D.clients = Array.isArray(x.clients) ? x.clients : [];
  D.productes = Array.isArray(x.productes) ? x.productes : [];
  D.documents = Array.isArray(x.documents) ? x.documents : [];
  D.comptadors = x.comptadors && typeof x.comptadors === 'object' ? x.comptadors : {};
  D.verifactu = x.verifactu && Array.isArray(x.verifactu.registres) ? x.verifactu : { registres: [] };
  for (const e of D.emissors) normalitzaEmissor(e);
}

let tDesa = 0; let pendent = null;
/** Desa (amb un petit retard per agrupar canvis seguits). Retorna una promesa que es resol quan és a disc. */
export function desa() {
  clearTimeout(tDesa);
  pendent ||= {};
  pendent.p ||= new Promise((res, rej) => { pendent.res = res; pendent.rej = rej; });
  const p = pendent;
  tDesa = setTimeout(async () => {
    pendent = null;
    try {
      await kv('readwrite', (s) => s.put(JSON.parse(JSON.stringify(D)), 'dades'));
      p.res();
      for (const fn of escoltes) { try { fn(); } catch (e) { console.warn(e); } }
    } catch (e) { p.rej(e); }
  }, 150);
  return p.p;
}
/** Desa ja, sense esperar (abans de tancar). */
export function desaAra() { clearTimeout(tDesa); return kv('readwrite', (s) => s.put(JSON.parse(JSON.stringify(D)), 'dades')); }

export const copia = () => JSON.parse(JSON.stringify(D));

// ---------- emissors ----------
export const SERIE_DEFECTE = { factura: '{any}/{num}', pressupost: 'P{any}/{num}', rectificativa: 'R{any}/{num}' };
export function nouEmissor(x = {}) {
  return normalitzaEmissor({
    id: uid(), nom: '', nif: '', adreca: '', cp: '', poblacio: '', provincia: '', pais: '', telefon: '', email: '', web: '',
    iban: '', bizum: '', logo: '', color: '#1F4E79', peu: '', notes: '', ivaDefecte: 21, irpf: 0, diesVenciment: 0,
    digits: 4, qr: false, ...x,
  });
}
function normalitzaEmissor(e) {
  e.serie = { ...SERIE_DEFECTE, ...(e.serie || {}) };
  if (!e.digits) e.digits = 4;
  if (e.color == null || !/^#[0-9a-f]{6}$/i.test(e.color)) e.color = '#1F4E79';
  return e;
}
export const emissor = (id) => D.emissors.find((e) => e.id === id) || null;

// ---------- clients i productes ----------
export const nouClient = (x = {}) => ({ id: uid(), nom: '', nif: '', adreca: '', cp: '', poblacio: '', provincia: '', pais: '', departament: '', email: '', telefon: '', idioma: '', irpf: null, notes: '', ...x });
export const client = (id) => D.clients.find((c) => c.id === id) || null;
export const nouProducte = (x = {}) => ({ id: uid(), ref: '', nom: '', preu: 0, iva: 21, unitat: '', ...x });
export const producte = (id) => D.productes.find((p) => p.id === id) || null;

// ---------- documents ----------
export const TIPUS = ['factura', 'pressupost', 'rectificativa'];
export function nouDocument(x = {}) {
  return {
    id: uid(), tipus: 'factura', estat: 'esborrany', numero: '', any: 0, num: 0,
    data: avui(), venciment: '', emissorId: '', emissor: null, clientId: '', client: null,
    concepte: '', pagament: 'transferencia', idioma: '', linies: [], irpf: 0, notes: '',
    rectificaA: '', motiu: '', cobrada: '', enviat: [], creat: Date.now(), modificat: Date.now(), ...x,
  };
}
export const document_ = (id) => D.documents.find((d) => d.id === id) || null;
export function avui() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }

// ---------- numeració ----------
const clauComptador = (emissorId, tipus, any) => `${emissorId}|${tipus}|${any}`;
export function formataNumero(patro, any, num, digits = 4) {
  return String(patro || '{any}/{num}').replace(/\{any\}/g, String(any)).replace(/\{any2\}/g, String(any).slice(-2)).replace(/\{num\}/g, String(num).padStart(digits, '0'));
}
/** Número més alt fet servir (comptador o documents existents) per a aquest emissor, tipus i any. */
export function ultimNum(emissorId, tipus, any) {
  let n = D.comptadors[clauComptador(emissorId, tipus, any)] || 0;
  for (const d of D.documents) if (d.emissorId === emissorId && d.tipus === tipus && d.any === any && d.num > n && d.estat !== 'esborrany') n = d.num;
  return n;
}
export function seguentNumero(emissorId, tipus, any) {
  const e = emissor(emissorId);
  const num = ultimNum(emissorId, tipus, any) + 1;
  return { num, numero: formataNumero(e?.serie?.[tipus], any, num, e?.digits || 4) };
}
/** Assigna número definitiu a un document (quan s'emet). No deixa forats ni repeteix números. */
export function assignaNumero(doc) {
  const any = +String(doc.data).slice(0, 4) || new Date().getFullYear();
  let { num, numero } = seguentNumero(doc.emissorId, doc.tipus, any);
  const existeix = (n) => D.documents.some((d) => d !== doc && d.emissorId === doc.emissorId && d.numero === n && d.estat !== 'esborrany');
  while (existeix(numero)) { num++; numero = formataNumero(emissor(doc.emissorId)?.serie?.[doc.tipus], any, num, emissor(doc.emissorId)?.digits || 4); }
  doc.any = any; doc.num = num; doc.numero = numero;
  D.comptadors[clauComptador(doc.emissorId, doc.tipus, any)] = num;
}
/** Fixa el pròxim número (p. ex. per continuar la numeració d'un altre programa). */
export function posaProxim(emissorId, tipus, any, proxim) {
  D.comptadors[clauComptador(emissorId, tipus, any)] = Math.max(0, (+proxim || 1) - 1);
}
