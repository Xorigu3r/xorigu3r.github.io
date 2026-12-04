// Xoriguer Arxius — utilitats: format de mides i dates, tipus d'arxiu, escapament.
const I18N = window.I18N;
export const T_ = (s, v) => I18N.t(s, v);
export const $ = (id) => document.getElementById(id);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function mida(b) {
  b = Number(b) || 0;
  const u = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  while (b >= 1024 && i < u.length - 1) { b /= 1024; i++; }
  const nf = new Intl.NumberFormat(I18N.llengua, { maximumFractionDigits: i === 0 ? 0 : b < 10 ? 1 : 0 });
  return `${nf.format(b)} ${u[i]}`;
}

export function data(t, llarga = false) {
  if (!t) return '';
  const d = new Date(t), ara = new Date(), L = I18N.llengua;
  if (llarga) return new Intl.DateTimeFormat(L, { dateStyle: 'long', timeStyle: 'short' }).format(d);
  if (d.toDateString() === ara.toDateString()) return new Intl.DateTimeFormat(L, { hour: '2-digit', minute: '2-digit' }).format(d);
  if (d.getFullYear() === ara.getFullYear()) return new Intl.DateTimeFormat(L, { day: 'numeric', month: 'short' }).format(d);
  return new Intl.DateTimeFormat(L, { day: '2-digit', month: '2-digit', year: 'numeric' }).format(d);
}

export const nombre = (n) => new Intl.NumberFormat(I18N.llengua).format(n);
export const elements = (n) => (n === 1 ? T_('1 element') : T_('{n} elements', { n: nombre(n) }));

export function ext(nom) {
  const p = String(nom).lastIndexOf('.');
  return p <= 0 ? '' : nom.slice(p + 1).toLowerCase();
}
export function base(nom) {
  const p = String(nom).lastIndexOf('.');
  return p <= 0 ? nom : nom.slice(0, p);
}
/** Nom de la carpeta on s'extreu: «fotos.tar.gz» → «fotos» */
export const nomExtraccio = (nom) => nom.replace(/\.(tar\.(gz|bz2|xz)|tgz|tbz2?|txz|zip|rar|7z|tar|gz|bz2|xz)$/i, '') || nom;
export const pare = (cami) => cami.replace(/\/[^/]+\/?$/, '') || '/';
export const nomDe = (cami) => cami.replace(/\/+$/, '').split('/').pop();
export const uneix = (a, b) => a.replace(/\/+$/, '') + '/' + b;

const TIPUS = {
  imatge: 'jpg jpeg png gif webp bmp heic heif svg avif ico',
  video: 'mp4 mkv webm 3gp mov avi m4v ts mpg mpeg wmv',
  audio: 'mp3 m4a aac ogg oga opus wav flac amr mid midi wma',
  text: 'txt md log json xml csv tsv ini conf cfg yml yaml srt vtt js mjs css html htm sh bat py java kt c cpp h properties gradle toml sql rtf_txt',
  pdf: 'pdf',
  zip: 'zip',
  comprimit: 'rar 7z tar gz tgz bz2 xz tbz2 tbz txz',
  apk: 'apk apks xapk',
  doc: 'doc docx odt rtf pages',
  full: 'xls xlsx ods numbers',
  pres: 'ppt pptx odp key',
  llibre: 'epub mobi azw3 fb2',
  contacte: 'vcf ics',
};
const PER_EXT = {};
for (const [t, l] of Object.entries(TIPUS)) for (const e of l.split(' ')) PER_EXT[e] = t;
export function tipus(a) {
  if (a.dir) return 'carpeta';
  return PER_EXT[ext(a.nom)] || 'altres';
}
export const teMiniatura = (a) => ['imatge', 'video', 'audio', 'pdf', 'apk'].includes(tipus(a));

/** Comparació «natural» (foto2 < foto10) sense accents ni majúscules */
export function compara(a, b) { return String(a).localeCompare(String(b), I18N.llengua, { numeric: true, sensitivity: 'base' }); }

export function ordena(llista, per = 'nom', desc = false) {
  const k = desc ? -1 : 1;
  return [...llista].sort((a, b) => {
    if (a.dir !== b.dir) return a.dir ? -1 : 1;
    let r = 0;
    if (per === 'data') r = (a.mod || 0) - (b.mod || 0);
    else if (per === 'mida') r = a.dir ? (a.fills || 0) - (b.fills || 0) : (a.mida || 0) - (b.mida || 0);
    else if (per === 'tipus') r = compara(ext(a.nom), ext(b.nom));
    if (!r) r = compara(a.nom, b.nom);
    return r * k;
  });
}

/** Text sense accents ni majúscules, per cercar */
export const pla = (s) => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function vibra(ms = 18) { try { navigator.vibrate?.(ms); } catch { /* res */ } }
