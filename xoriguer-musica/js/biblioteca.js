// Xoriguer Música — biblioteca: cançons, àlbums, artistes, carpetes, llistes, preferides i estadístiques.
import { llegeix, desa, pla, compara, clauOrdre, T_ } from './util.js';

export const B = {
  cancons: [], perK: new Map(), albums: [], perAlbum: new Map(), artistes: [], perArtista: new Map(), carpetes: [], perCarpeta: new Map(),
  extres: new Map(),   // fitxers oberts que no són a la biblioteca
};
export const cerca = (k) => B.perK.get(k) || B.extres.get(k) || null;

// dades de la persona
export const U = {
  preferides: llegeix('preferides', {}),   // k -> data
  comptes: llegeix('comptes', {}),         // k -> vegades
  darrers: llegeix('darrers', {}),         // k -> data
  llistes: llegeix('llistes', []),         // [{id, nom, claus, creada, canviada}]
  amagades: llegeix('amagades', {}),       // k -> data (tretes de la biblioteca sense esborrar el fitxer)
};
let totes = [];   // la biblioteca sencera, amb les amagades
export const desaUsuari = (q) => desa(q, U[q]);

export const nomArtista = (s) => s || T_('Artista desconegut');
export const nomAlbum = (s) => s || T_('Sense àlbum');

export function posa(llista) {
  totes = llista;
  const cancons = llista.filter((c) => !U.amagades[c.k]);
  B.cancons = cancons;
  B.perK = new Map(cancons.map((c) => [c.k, c]));
  for (const c of cancons) c._q = pla(c.titol + ' ' + c.artista + ' ' + c.album + ' ' + (c.artistaAlbum || ''));
  // àlbums
  const al = new Map();
  for (const c of cancons) {
    let a = al.get(c.albumK);
    if (!a) al.set(c.albumK, (a = { k: c.albumK, nom: c.album, cancons: [], artistes: new Map(), any: 0, afegit: 0, artistaAlbum: c.artistaAlbum || '' }));
    a.cancons.push(c);
    if (c.artista) a.artistes.set(c.artista.toLowerCase(), c.artista);
    if (c.any > a.any) a.any = c.any;
    if (c.afegit > a.afegit) a.afegit = c.afegit;
    if (!a.car && (c.caratula || c.albumId >= 0)) a.car = c;
  }
  for (const a of al.values()) {
    a.artista = a.artistaAlbum || (a.artistes.size === 1 ? [...a.artistes.values()][0] : a.artistes.size ? T_('Diversos artistes') : '');
    a.car ||= a.cancons[0];
    a.cancons.sort((x, y) => (x.disc || 0) - (y.disc || 0) || (x.pista || 0) - (y.pista || 0) || compara(x.nom || x.titol, y.nom || y.titol));
    a.durada = a.cancons.reduce((s, c) => s + (c.durada || 0), 0);
    a._q = pla(a.nom + ' ' + a.artista);
  }
  B.albums = [...al.values()];
  B.perAlbum = al;
  // artistes (el de la cançó; si una cançó té «A, B», compta per a tots dos)
  const ar = new Map();
  for (const c of cancons) {
    const noms = new Set([c.artista || '']);
    if (c.artista && /,|;| feat\.? | ft\.? | & /i.test(c.artista)) for (const n of c.artista.split(/\s*(?:,|;| feat\.? | ft\.? | & )\s*/i)) if (n) noms.add(n);
    if (c.artistaAlbum) noms.add(c.artistaAlbum);
    for (const n of noms) {
      const k = n.toLowerCase();
      let a = ar.get(k);
      if (!a) ar.set(k, (a = { k, nom: n, cancons: [], albums: new Set() }));
      if (!a.cancons.includes(c)) a.cancons.push(c);
      if (c.album) a.albums.add(c.albumK);
      if (!a.car && (c.caratula || c.albumId >= 0)) a.car = c;
    }
  }
  // treu els «A, B» si ja hi ha A i B per separat
  for (const [k, a] of ar) {
    if (/,|;| feat\.? | ft\.? | & /i.test(a.nom) && a.nom.split(/\s*(?:,|;| feat\.? | ft\.? | & )\s*/i).every((n) => ar.has(n.toLowerCase()))) ar.delete(k);
  }
  for (const a of ar.values()) { a.car ||= a.cancons[0]; a._q = pla(a.nom); }
  B.artistes = [...ar.values()];
  B.perArtista = ar;
  // carpetes
  const ca = new Map();
  for (const c of cancons) {
    const k = c.carpeta || '';
    let f = ca.get(k);
    if (!f) ca.set(k, (f = { k, nom: (k.split(/[\\/]/).pop() || k || T_('Altres')), cami: k, cancons: [] }));
    f.cancons.push(c);
    if (!f.car && (c.caratula || c.albumId >= 0)) f.car = c;
  }
  for (const f of ca.values()) { f.car ||= f.cancons[0]; f.cancons.sort((x, y) => compara(x.nom || x.titol, y.nom || y.titol)); }
  B.carpetes = [...ca.values()].sort((x, y) => compara(x.nom, y.nom) || compara(x.cami, y.cami));
  B.perCarpeta = ca;
}

// ---------------- treure i eliminar ----------------
/** Treu de la biblioteca sense esborrar el fitxer (es pot desfer a Opcions). */
export function amaga(claus) {
  for (const k of claus) U.amagades[k] = Date.now();
  desaUsuari('amagades');
  posa(totes);
}
export function mostraAmagades() {
  U.amagades = {};
  desaUsuari('amagades');
  posa(totes);
}
export const nAmagades = () => Object.keys(U.amagades).length;
/** El fitxer ja no hi és: fora de la biblioteca, de les llistes i de les estadístiques. */
export function oblida(claus) {
  const fora = new Set(claus);
  for (const l of U.llistes) l.claus = l.claus.filter((k) => !fora.has(k));
  for (const k of claus) { delete U.preferides[k]; delete U.comptes[k]; delete U.darrers[k]; delete U.amagades[k]; B.extres.delete(k); }
  for (const q of ['llistes', 'preferides', 'comptes', 'darrers', 'amagades']) desaUsuari(q);
  posa(totes.filter((c) => !fora.has(c.k)));
}
export const totesLesCancons = () => totes;

// ---------------- ordenar ----------------
export const ORDRES_CANCONS = { titol: 'Títol', artista: 'Artista', album: 'Àlbum', afegit: 'Afegides fa poc', durada: 'Durada', escoltades: 'Més escoltades' };
export function ordenaCancons(llista, o) {
  const l = llista.slice();
  const f = {
    titol: (a, b) => compara(a.titol, b.titol),
    artista: (a, b) => compara(clauOrdre(a.artista), clauOrdre(b.artista)) || compara(a.album, b.album) || (a.disc - b.disc) || (a.pista - b.pista) || compara(a.titol, b.titol),
    album: (a, b) => compara(a.album, b.album) || (a.disc - b.disc) || (a.pista - b.pista) || compara(a.titol, b.titol),
    afegit: (a, b) => (b.afegit || 0) - (a.afegit || 0) || compara(a.titol, b.titol),
    durada: (a, b) => (b.durada || 0) - (a.durada || 0),
    escoltades: (a, b) => (U.comptes[b.k] || 0) - (U.comptes[a.k] || 0) || compara(a.titol, b.titol),
  }[o] || ((a, b) => compara(a.titol, b.titol));
  return l.sort(f);
}
export const ORDRES_ALBUMS = { nom: 'Nom', artista: 'Artista', any: 'Any', afegit: 'Afegits fa poc' };
export function ordenaAlbums(l, o) {
  const f = {
    nom: (a, b) => compara(a.nom, b.nom),
    artista: (a, b) => compara(clauOrdre(a.artista), clauOrdre(b.artista)) || (a.any - b.any) || compara(a.nom, b.nom),
    any: (a, b) => (b.any || 0) - (a.any || 0) || compara(a.nom, b.nom),
    afegit: (a, b) => (b.afegit || 0) - (a.afegit || 0),
  }[o] || ((a, b) => compara(a.nom, b.nom));
  return l.slice().sort(f);
}
export const ORDRES_ARTISTES = { nom: 'Nom', cancons: 'Nombre de cançons' };
export function ordenaArtistes(l, o) {
  return l.slice().sort(o === 'cancons' ? (a, b) => b.cancons.length - a.cancons.length || compara(a.nom, b.nom)
    : (a, b) => compara(clauOrdre(a.nom), clauOrdre(b.nom)));
}

// ---------------- cerca ----------------
export function busca(text) {
  const paraules = pla(text).split(/\s+/).filter(Boolean);
  const ok = (q) => paraules.every((p) => q.includes(p));
  if (!paraules.length) return null;
  const cancons = B.cancons.filter((c) => ok(c._q));
  const pes = (c) => (pla(c.titol).startsWith(paraules[0]) ? 0 : 1);
  cancons.sort((a, b) => pes(a) - pes(b) || compara(a.titol, b.titol));
  return {
    cancons,
    albums: B.albums.filter((a) => a.nom && ok(a._q)).slice(0, 12),
    artistes: B.artistes.filter((a) => a.nom && ok(a._q)).sort((a, b) => b.cancons.length - a.cancons.length).slice(0, 8),
  };
}

// ---------------- preferides i estadístiques ----------------
export const esPreferida = (k) => !!U.preferides[k];
export function alternaPreferida(k) {
  if (U.preferides[k]) delete U.preferides[k]; else U.preferides[k] = Date.now();
  desaUsuari('preferides');
  return !!U.preferides[k];
}
export function compta(c) {
  U.comptes[c.k] = (U.comptes[c.k] || 0) + 1;
  U.darrers[c.k] = Date.now();
  // que no creixi sense fi
  const ks = Object.keys(U.darrers);
  if (ks.length > 3000) { ks.sort((a, b) => U.darrers[a] - U.darrers[b]).slice(0, ks.length - 2500).forEach((k) => delete U.darrers[k]); }
  desaUsuari('comptes'); desaUsuari('darrers');
}

export const ESPECIALS = {
  preferides: { nom: 'Preferides', ic: 'cor-ple' },
  mes: { nom: 'Més escoltades', ic: 'puja' },
  recents: { nom: 'Escoltades fa poc', ic: 'rellotge' },
  noves: { nom: 'Afegides fa poc', ic: 'nou' },
};
export function especial(t) {
  if (t === 'preferides') return Object.keys(U.preferides).sort((a, b) => U.preferides[b] - U.preferides[a]).map(cerca).filter(Boolean);
  if (t === 'mes') return Object.keys(U.comptes).filter((k) => U.comptes[k] > 0).sort((a, b) => U.comptes[b] - U.comptes[a]).slice(0, 100).map(cerca).filter(Boolean);
  if (t === 'recents') return Object.keys(U.darrers).sort((a, b) => U.darrers[b] - U.darrers[a]).slice(0, 100).map(cerca).filter(Boolean);
  if (t === 'noves') return ordenaCancons(B.cancons, 'afegit').slice(0, 100);
  return [];
}

// ---------------- llistes ----------------
export const llista = (id) => U.llistes.find((l) => l.id === id);
export function creaLlista(nom, claus = []) {
  const l = { id: 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nom, claus: [...claus], creada: Date.now(), canviada: Date.now() };
  U.llistes.push(l);
  desaUsuari('llistes');
  return l;
}
export function afegeixALlista(id, claus) {
  const l = llista(id);
  if (!l) return 0;
  const ja = new Set(l.claus);
  const noves = claus.filter((k) => !ja.has(k));
  l.claus.push(...noves);
  l.canviada = Date.now();
  desaUsuari('llistes');
  return noves.length;
}
export function treuDeLlista(id, i) {
  const l = llista(id);
  if (!l) return;
  l.claus.splice(i, 1);
  l.canviada = Date.now();
  desaUsuari('llistes');
}
export function mouALlista(id, de, a) {
  const l = llista(id);
  if (!l) return;
  const [k] = l.claus.splice(de, 1);
  l.claus.splice(a, 0, k);
  l.canviada = Date.now();
  desaUsuari('llistes');
}
export function esborraLlista(id) {
  U.llistes = U.llistes.filter((l) => l.id !== id);
  desaUsuari('llistes');
}
export function reanomenaLlista(id, nom) {
  const l = llista(id);
  if (l) { l.nom = nom; l.canviada = Date.now(); desaUsuari('llistes'); }
}
export const canconsDeLlista = (l) => l.claus.map(cerca);
