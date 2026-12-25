// Xoriguer Textos · corrector ortogràfic sense connexió (català i castellà) amb diccionaris DAWG propis
// (www/dicc/*.dawg, fets amb eines/fer_diccionaris.py a partir de Softcatalà i RLA-ES).
// Francès i anglès: el corrector del sistema (spellcheck del navegador).

const DICCS = { ca: 'dicc/ca.dawg', es: 'dicc/es.dawg' };
const carregats = {}; // lang → Promise<Dicc>

class Dicc {
  constructor(buf) {
    const dv = new DataView(buf);
    if (String.fromCharCode(...new Uint8Array(buf, 0, 4)) !== 'XTD1') throw new Error('diccionari no vàlid');
    const n = dv.getUint32(4, true);
    this.alfa = [...new TextDecoder().decode(new Uint8Array(buf, 8, n))];
    this.idx = new Map(this.alfa.map((c, i) => [c, i]));
    const ini = 8 + n + ((4 - ((8 + n) % 4)) % 4);
    this.e = new Uint32Array(buf, ini, (buf.byteLength - ini) / 4);
  }
  te(w) {
    let e = 1;
    const cs = [...w];
    for (let k = 0; k < cs.length; k++) {
      const li = this.idx.get(cs[k]);
      if (li === undefined || e === 0) return false;
      let v;
      for (;;) {
        v = this.e[e];
        if ((v & 255) === li) break;
        if (v & 512) return false;
        e++;
      }
      if (k === cs.length - 1) return !!(v & 256);
      e = v >>> 10;
    }
    return false;
  }
  /** Paraules a distància d'edició ≤ max (Levenshtein amb transposicions), les més properes primer */
  properes(w, max = 2, limit = 8) {
    const obj = [...w.toLocaleLowerCase()];
    const n = obj.length;
    const res = [];
    const pla = (s) => s.normalize('NFD').replace(/\p{M}/gu, '');
    const objPla = pla(obj.join(''));
    const fila0 = Array.from({ length: n + 1 }, (_, i) => i);
    const camí = [];
    const visita = (e, ant, antant, prevCh) => {
      for (;; e++) {
        const v = this.e[e];
        const ch = this.alfa[v & 255];
        const chl = ch.toLocaleLowerCase();
        const fila = [ant[0] + 1];
        let millor = fila[0];
        for (let j = 1; j <= n; j++) {
          const cost = obj[j - 1] === chl ? 0 : (pla(obj[j - 1]) === pla(chl) ? 0.5 : 1);
          let x = Math.min(fila[j - 1] + 1, ant[j] + 1, ant[j - 1] + cost);
          if (antant && j > 1 && obj[j - 1] === prevCh && obj[j - 2] === chl) x = Math.min(x, antant[j - 2] + 1);
          fila.push(x);
          if (x < millor) millor = x;
        }
        camí.push(ch);
        if ((v & 256) && fila[n] <= max) res.push({ w: camí.join(''), d: fila[n] });
        const fill = v >>> 10;
        if (fill && millor <= max && res.length < 400) visita(fill, fila, ant, chl);
        camí.pop();
        if (v & 512) break;
      }
    };
    visita(1, fila0, null, '');
    // si s'ha escrit en minúscula, els noms propis van al darrere
    const min = w === w.toLocaleLowerCase();
    if (min) for (const x of res) if (x.w.charAt(0) !== x.w.charAt(0).toLocaleLowerCase()) x.d += 0.75;
    const vistes = new Set();
    return res
      .filter((x) => !/^[-'·]|[-'·]$/.test(x.w))
      .sort((a, b) => a.d - b.d || (pla(a.w.toLocaleLowerCase()) === objPla ? -1 : 0) - (pla(b.w.toLocaleLowerCase()) === objPla ? -1 : 0) || Math.abs(a.w.length - n) - Math.abs(b.w.length - n) || (a.w < b.w ? -1 : 1))
      .filter((x) => { const k = x.w.toLocaleLowerCase(); if (vistes.has(k)) return false; vistes.add(k); return true; })
      .slice(0, limit).map((x) => x.w);
  }
}

export const teDiccionari = (lang) => lang in DICCS;

export function carrega(lang) {
  if (!DICCS[lang]) return Promise.resolve(null);
  if (!carregats[lang]) {
    carregats[lang] = fetch(DICCS[lang]).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => new Dicc(b))
      .catch((e) => { console.warn('diccionari', lang, e); delete carregats[lang]; return null; });
  }
  return carregats[lang];
}

// paraules pròpies (afegides per l'usuari) i ignorades en aquesta sessió
const propies = new Set(JSON.parse(localStorage.getItem('xt.dicc') || '[]'));
const ignorades = new Set();
export function afegeix(w) { propies.add(w.toLocaleLowerCase()); localStorage.setItem('xt.dicc', JSON.stringify([...propies])); }
export function ignora(w) { ignorades.add(w.toLocaleLowerCase()); }
export const paraulesPropies = () => [...propies].sort();
export function treuPropia(w) { propies.delete(w); localStorage.setItem('xt.dicc', JSON.stringify([...propies])); }

const ELISIONS_CA = new Set(['l', 'd', 's', 'm', 'n', 't', 'qu', 'j']);

/** Comprova una paraula sencera tal com surt al text */
export function comprova(d, w, lang) {
  if (!d) return true;
  w = w.replace(/’/g, "'").replace(/ŀl/g, 'l·l').replace(/Ŀl/g, 'L·l');
  const lw = w.toLocaleLowerCase();
  if (propies.has(lw) || ignorades.has(lw)) return true;
  if (/\d/.test(w) || w.length < 2) return true;
  if (w === w.toLocaleUpperCase() && w.length <= 6) return true; // sigles
  const una = (x) => {
    if (!x) return true;
    if (d.te(x)) return true;
    const l = x.toLocaleLowerCase();
    if (d.te(l)) return true;
    // Majúscula inicial o tot en majúscules
    if (x === x.toLocaleUpperCase() && d.te(l.charAt(0).toLocaleUpperCase() + l.slice(1))) return true;
    return propies.has(l) || ignorades.has(l);
  };
  if (una(w)) return true;
  // paraules amb apòstrof i guionet: l'home, dóna-li, porta'l, d'en Pere, Salt-Girona...
  const trossos = w.split(/(['-])/);
  if (trossos.length === 1) return false;
  for (let i = 0; i < trossos.length; i += 2) {
    const t = trossos[i];
    if (!t) continue;
    const abans = trossos[i - 1], despres = trossos[i + 1];
    if (lang === 'ca' && despres === "'" && ELISIONS_CA.has(t.toLocaleLowerCase())) continue;
    if (lang === 'ca' && abans && (una(abans + t) || una(abans + t.toLocaleLowerCase()))) continue;
    if (!una(t)) return false;
  }
  return true;
}

// errors típics (com el REP de Hunspell): es proven abans que la distància d'edició
const REP = {
  ca: [['ch', 'tx'], ['ch', 'x'], ['tx', 'ch'], ['x', 'tx'], ['tx', 'x'], ['ñ', 'ny'], ['b', 'v'], ['v', 'b'], ['l.l', 'l·l'], ['ll', 'l·l'], ['l·l', 'll'],
    ['y', 'i'], ['j', 'g'], ['g', 'j'], ['ss', 's'], ['s', 'ss'], ['c', 'ç'], ['z', 's'], ['s', 'z'], ['ig', 'tx'], ['tx', 'ig'], ['ts', 'tz'], ['tz', 'ts'], ['h', ''], ['', 'h']],
  es: [['b', 'v'], ['v', 'b'], ['ll', 'y'], ['y', 'll'], ['j', 'g'], ['g', 'j'], ['s', 'c'], ['c', 's'], ['z', 's'], ['s', 'z'], ['z', 'c'], ['c', 'z'],
    ['x', 'cc'], ['cc', 'x'], ['h', ''], ['', 'h'], ['k', 'qu'], ['qu', 'k'], ['ny', 'ñ'], ['i', 'y'], ['rr', 'r'], ['r', 'rr']],
};
function propostesRep(d, w, lang) {
  const out = [];
  const lw = w.toLocaleLowerCase();
  for (const [de, a] of REP[lang] || []) {
    if (!de) { if (d.te(a + lw)) out.push(a + lw); continue; }
    for (let i = lw.indexOf(de); i >= 0; i = lw.indexOf(de, i + 1)) {
      const x = lw.slice(0, i) + a + lw.slice(i + de.length);
      if (d.te(x)) out.push(x);
    }
  }
  return out;
}

/** Suggeriments per a una paraula (amb la mateixa majúscula inicial) */
export function suggeriments(d, w, lang) {
  if (!d) return [];
  w = w.replace(/’/g, "'");
  let base = w;
  let prefix = '';
  if (lang === 'ca') {
    const m = /^((?:[ldsmnt]|qu)')(.+)$/i.exec(w);
    if (m) { prefix = m[1]; base = m[2]; }
  }
  const pla = (x) => x.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();
  const prop = d.properes(base, base.length <= 4 ? 1 : 2, 10);
  // primer les que només canvien d'accent, després els errors típics, i la resta
  const accent = prop.filter((x) => pla(x) === pla(base));
  const llista = [...new Set([...accent, ...propostesRep(d, base, lang), ...prop])].slice(0, 8);
  const maj = base.charAt(0) !== base.charAt(0).toLocaleLowerCase();
  const totMaj = base.length > 1 && base === base.toLocaleUpperCase();
  return llista.map((s) => prefix + (totMaj ? s.toLocaleUpperCase() : maj ? s.charAt(0).toLocaleUpperCase() + s.slice(1) : s));
}

/** Si la paraula és incorrecta i només hi ha una manera de posar-hi bé els accents, la torna corregida (per a l'autocorrecció) */
export function correccioAccent(d, w, lang) {
  if (!d || comprova(d, w, lang)) return null;
  if (w.length < 3 || /['’-]/.test(w)) return null;
  const pla = (x) => x.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();
  const lw = w.toLocaleLowerCase();
  const c = [...new Set(d.properes(lw, 1, 12).filter((x) => pla(x) === pla(lw) && x === x.toLocaleLowerCase()))];
  if (c.length !== 1) return null;
  const maj = w.charAt(0) !== lw.charAt(0);
  const totMaj = w === w.toLocaleUpperCase();
  return totMaj ? c[0].toLocaleUpperCase() : maj ? c[0].charAt(0).toLocaleUpperCase() + c[0].slice(1) : c[0];
}
