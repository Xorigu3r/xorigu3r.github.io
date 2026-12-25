// Xoriguer Textos · exportar amb un clic: pàgina web (un sol fitxer .html, amb índex i notes) i llibre electrònic (EPUB 3).
import { fragmentDe } from '../vendor/editor.js';
import { T_ } from './i18n.js';
import { $, avis, esc } from './util.js';
import * as PL from './plataforma.js';

let C = null; // { ed, S, obreDialeg, idiomaDoc }
export function iniciaExporta(ctx) { C = ctx; }

// ───────────── contingut net ─────────────
/** El document com a DOM net: canvis acceptats, sense comentaris, amb ids als títols, notes numerades i índexs fets. */
// els rètols del que es genera van en l'idioma del document, no en el de l'app
const ROTOLS = { ca: ['Índex', 'Notes'], es: ['Índice', 'Notas'], fr: ['Sommaire', 'Notes'], en: ['Contents', 'Notes'] };
const rotol = (i) => (ROTOLS[C.idiomaDoc()] || ROTOLS.ca)[i];

function documentNet() {
  const json = C.ed.getJSON();
  const notes = [], indexs = [];
  const recull = (n) => {
    if (n.type === 'nota') notes.push(n);
    if (n.type === 'index') indexs.push(n);
    (n.content || []).forEach(recull);
  };
  recull(json);
  const cos = document.createElement('div');
  cos.append(fragmentDe(C.ed, json));
  // control de canvis: s'accepten
  cos.querySelectorAll('del.rev-del, del[data-rev]').forEach((e) => e.remove());
  cos.querySelectorAll('ins.rev-ins, ins[data-rev]').forEach((e) => e.replaceWith(...e.childNodes));
  cos.querySelectorAll('span.com').forEach((e) => e.replaceWith(...e.childNodes));
  cos.querySelectorAll('span[data-opac]').forEach((e) => e.replaceWith(e.textContent));
  cos.querySelectorAll('div[data-opac-bloc]').forEach((e) => { if (e.textContent.trim()) { const p = document.createElement('p'); p.textContent = e.textContent; e.replaceWith(p); } else e.remove(); });
  cos.querySelectorAll('.salt-pagina, [data-salt], .camp-pag, [data-ooxml]:empty').forEach((e) => e.remove());
  cos.querySelectorAll('[data-ooxml]').forEach((e) => e.replaceWith(...e.childNodes));
  cos.querySelectorAll('[data-estil], [title]').forEach((e) => { e.removeAttribute('data-estil'); e.removeAttribute('title'); });
  // títols amb id
  const titols = [];
  cos.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach((h, i) => {
    if (!h.textContent.trim()) return;
    h.id = 'sec' + (i + 1);
    titols.push({ nivell: +h.tagName[1], text: h.textContent.trim(), id: h.id });
  });
  // índexs
  cos.querySelectorAll('div[data-index]').forEach((d, i) => {
    const nav = document.createElement('nav');
    nav.className = 'index';
    const ix = indexs[i]?.attrs || {};
    nav.innerHTML = `${ix.titol !== '' ? `<p class="index-titol">${esc(ix.titol || rotol(0))}</p>` : ''}<ol>${titols.filter((t) => t.nivell <= (ix.nivells || 3)).map((t) => `<li class="n${t.nivell}"><a href="#${t.id}">${esc(t.text)}</a></li>`).join('')}</ol>`;
    d.replaceWith(nav);
  });
  // notes
  let np = 0, nf = 0;
  const peu = [], fin = [];
  cos.querySelectorAll('sup.nota').forEach((s, i) => {
    const n = notes[i];
    const final = s.getAttribute('data-nota') === 'final';
    const num = final ? ++nf : ++np;
    const id = (final ? 'f' : 'n') + num;
    const etiqueta = final ? romans(num) : String(num);
    s.removeAttribute('data-nota');
    s.className = 'nota';
    s.innerHTML = `<a href="#${id}" id="r${id}">${etiqueta}</a>`;
    const c = document.createElement('div');
    try { c.append(fragmentDe(C.ed, { type: 'doc', content: n?.attrs?.contingut?.length ? n.attrs.contingut : [{ type: 'paragraph' }] })); } catch { /* res */ }
    (final ? fin : peu).push({ id, etiqueta, html: c.innerHTML });
  });
  const totes = [...peu, ...fin];
  if (totes.length) {
    const sec = document.createElement('section');
    sec.className = 'notes';
    sec.innerHTML = `<h2>${esc(rotol(1))}</h2><ol>${totes.map((x) => `<li id="${x.id}"><span class="num">${esc(x.etiqueta)}</span> ${x.html.replace(/<\/p>\s*$/, '')} <a href="#r${x.id}" class="torna">↩</a></li>`).join('')}</ol>`;
    cos.append(sec);
  }
  return { cos, titols };
}
function romans(n) { const r = ['', 'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x']; return r[n] || String(n); }

const titolDoc = () => {
  const h = C.ed.state.doc.firstChild;
  const t = h && h.type.name === 'heading' ? h.textContent.trim() : '';
  return t || C.S.nom.replace(/\.[^.]+$/, '');
};

const CSS = `body{margin:0;background:#FAF8F4;color:#222;font:18px/1.65 Georgia,"Times New Roman",serif}
main{max-width:720px;margin:0 auto;padding:48px 22px 80px}
h1,h2,h3,h4,h5,h6{font-family:"Segoe UI",system-ui,-apple-system,Roboto,sans-serif;line-height:1.25;color:#1E2A3B;margin:1.6em 0 .5em}
h1{font-size:2.1em}h2{font-size:1.55em}h3{font-size:1.25em}
a{color:#C2410C}img{max-width:100%;height:auto}
table{border-collapse:collapse;width:100%;margin:1em 0;font-size:.92em}td,th{border:1px solid #cfc8bb;padding:6px 8px;vertical-align:top}
blockquote{margin:1em 0;padding:.2em 1em;border-left:4px solid #FFA82E;color:#555}
pre,code{font-family:Consolas,monospace;font-size:.9em;background:#F0ECE4;border-radius:4px}pre{padding:12px;overflow:auto}
sup.nota a{text-decoration:none;font-weight:600}
nav.index{background:#F0ECE4;border-radius:10px;padding:14px 22px;margin:1.5em 0;font-family:"Segoe UI",system-ui,sans-serif;font-size:.95em}
nav.index ol{list-style:none;padding:0;margin:0}nav.index li{margin:.25em 0}nav.index .n2{padding-left:1.2em}nav.index .n3{padding-left:2.4em}
.index-titol{font-weight:700;margin:0 0 .4em}
section.notes{margin-top:3em;border-top:1px solid #cfc8bb;font-size:.85em}section.notes ol{list-style:none;padding:0}
section.notes li{margin:.5em 0}section.notes p{display:inline;margin:0}.num{font-weight:700;margin-right:.3em}.torna{text-decoration:none;margin-left:.3em}
footer{max-width:720px;margin:0 auto;padding:0 22px 40px;color:#8a8478;font:13px "Segoe UI",system-ui,sans-serif}
@media (prefers-color-scheme:dark){body{background:#1E2A3B;color:#E8E2D6}h1,h2,h3,h4,h5,h6{color:#F6EFE2}a{color:#FFA82E}nav.index,pre,code{background:#27354A}td,th{border-color:#41506A}blockquote{color:#B9B2A5}section.notes{border-color:#41506A}}`;

export function htmlWeb({ titol = titolDoc(), autor = '' } = {}) {
  const { cos, titols } = documentNet();
  const lang = C.idiomaDoc();
  const tocAuto = titols.length >= 4 && !cos.querySelector('nav.index');
  const toc = tocAuto ? `<nav class="index"><p class="index-titol">${esc(rotol(0))}</p><ol>${titols.filter((t) => t.nivell <= 3).map((t) => `<li class="n${t.nivell}"><a href="#${t.id}">${esc(t.text)}</a></li>`).join('')}</ol></nav>` : '';
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titol)}</title>
${autor ? `<meta name="author" content="${esc(autor)}">` : ''}
<meta name="generator" content="Xoriguer Textos">
<style>${CSS}</style>
</head>
<body>
<main>
${toc}
${cos.innerHTML}
</main>
<footer>${autor ? esc(autor) + ' · ' : ''}${esc(new Date().toLocaleDateString(lang))}</footer>
</body>
</html>
`;
}

// ───────────── EPUB 3 ─────────────
const XHTML_CSS = CSS.replace(/@media \(prefers-color-scheme:dark\)\{.*\}$/s, '').replace('body{margin:0;background:#FAF8F4;', 'body{margin:0;').replace('main{max-width:720px;margin:0 auto;padding:48px 22px 80px}', '');

function xhtml(titol, lang, cosXml) {
  return `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${lang}" lang="${lang}">
<head><meta charset="utf-8"/><title>${esc(titol)}</title><link rel="stylesheet" type="text/css" href="estil.css"/></head>
<body>
${cosXml}
</body>
</html>`;
}

/** Fa l'EPUB: un capítol per cada títol 1 (si n'hi ha), imatges a fitxers i índex de navegació. */
export function epub({ titol = titolDoc(), autor = '' } = {}) {
  const { cos } = documentNet();
  const lang = C.idiomaDoc();
  const fitxers = [];
  // imatges data: → fitxers
  let ni = 0;
  const imatges = [];
  cos.querySelectorAll('img').forEach((img) => {
    const m = /^data:(image\/(png|jpe?g|gif|svg\+xml|webp));base64,(.*)$/s.exec(img.getAttribute('src') || '');
    if (!m) { img.remove(); return; }
    const ext = { 'svg+xml': 'svg', jpeg: 'jpg' }[m[2]] || m[2];
    const nom = `imatges/img${++ni}.${ext}`;
    imatges.push({ nom, mime: m[1], dades: PL.deB64(m[3]) });
    img.setAttribute('src', nom);
    if (!img.getAttribute('alt')) img.setAttribute('alt', '');
    img.removeAttribute('width'); img.removeAttribute('height');
  });
  // capítols
  const caps = [];
  let actual = null;
  const nou = (t) => { actual = { titol: t, nodes: [] }; caps.push(actual); };
  for (const n of [...cos.childNodes]) {
    if (n.nodeType === 1 && n.tagName === 'H1') nou(n.textContent.trim() || titol);
    if (!actual) nou(titol);
    actual.nodes.push(n);
  }
  if (!caps.length) nou(titol);
  const ser = new XMLSerializer();
  const ids = new Map(); // id → fitxer, per arreglar els enllaços entre capítols
  caps.forEach((c, i) => { c.fitxer = `cap${String(i + 1).padStart(3, '0')}.xhtml`; c.nodes.forEach((n) => n.nodeType === 1 && [n, ...n.querySelectorAll('[id]')].forEach((e) => e.id && ids.set(e.id, c.fitxer))); });
  caps.forEach((c) => {
    c.nodes.forEach((n) => n.nodeType === 1 && n.querySelectorAll('a[href^="#"]').forEach((a) => {
      const id = a.getAttribute('href').slice(1);
      const f = ids.get(id);
      if (f && f !== c.fitxer) a.setAttribute('href', f + '#' + id);
    }));
    const xml = c.nodes.map((n) => ser.serializeToString(n).replace(/ xmlns="http:\/\/www\.w3\.org\/1999\/xhtml"/g, '')).join('\n');
    fitxers.push({ nom: 'OEBPS/' + c.fitxer, dades: xhtml(c.titol, lang, xml) });
  });
  const id = 'urn:uuid:' + (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36));
  const ara = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  const nav = xhtml(rotol(0), lang, `<nav epub:type="toc" id="toc"><h1>${esc(rotol(0))}</h1><ol>${caps.map((c) => `<li><a href="${c.fitxer}">${esc(c.titol)}</a></li>`).join('')}</ol></nav>`);
  const opf = `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id" xml:lang="${lang}">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="id">${id}</dc:identifier>
<dc:title>${esc(titol)}</dc:title>
<dc:language>${lang}</dc:language>
${autor ? `<dc:creator>${esc(autor)}</dc:creator>` : ''}
<meta property="dcterms:modified">${ara}</meta>
<meta name="generator" content="Xoriguer Textos"/>
</metadata>
<manifest>
<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
<item id="css" href="estil.css" media-type="text/css"/>
${caps.map((c, i) => `<item id="c${i + 1}" href="${c.fitxer}" media-type="application/xhtml+xml"/>`).join('\n')}
${imatges.map((m, i) => `<item id="i${i + 1}" href="${m.nom}" media-type="${m.mime}"/>`).join('\n')}
</manifest>
<spine>
${caps.map((c, i) => `<itemref idref="c${i + 1}"/>`).join('\n')}
</spine>
</package>`;
  return zip([
    { nom: 'mimetype', dades: 'application/epub+zip' },
    { nom: 'META-INF/container.xml', dades: '<?xml version="1.0" encoding="UTF-8"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>' },
    { nom: 'OEBPS/content.opf', dades: opf },
    { nom: 'OEBPS/nav.xhtml', dades: nav },
    { nom: 'OEBPS/estil.css', dades: XHTML_CSS },
    ...fitxers,
    ...imatges.map((m) => ({ nom: 'OEBPS/' + m.nom, dades: m.dades })),
  ]);
}

// ───────────── zip sense compressió (n'hi ha prou per a un EPUB; el «mimetype» ha d'anar primer i sense comprimir) ─────────────
const TAULA = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = TAULA[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
export function zip(entrades) {
  const enc = new TextEncoder();
  const d = new Date();
  const hora = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const dia = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  const parts = [], central = [];
  let off = 0;
  for (const e of entrades) {
    const nom = enc.encode(e.nom);
    const dades = typeof e.dades === 'string' ? enc.encode(e.dades) : e.dades;
    const crc = crc32(dades);
    const loc = new DataView(new ArrayBuffer(30));
    loc.setUint32(0, 0x04034b50, true); loc.setUint16(4, 20, true); loc.setUint16(6, 0x0800, true); loc.setUint16(8, 0, true);
    loc.setUint16(10, hora, true); loc.setUint16(12, dia, true); loc.setUint32(14, crc, true);
    loc.setUint32(18, dades.length, true); loc.setUint32(22, dades.length, true); loc.setUint16(26, nom.length, true); loc.setUint16(28, 0, true);
    parts.push(new Uint8Array(loc.buffer), nom, dades);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true); cen.setUint16(8, 0x0800, true); cen.setUint16(10, 0, true);
    cen.setUint16(12, hora, true); cen.setUint16(14, dia, true); cen.setUint32(16, crc, true); cen.setUint32(20, dades.length, true); cen.setUint32(24, dades.length, true);
    cen.setUint16(28, nom.length, true); cen.setUint32(42, off, true);
    central.push(new Uint8Array(cen.buffer), nom);
    off += 30 + nom.length + dades.length;
  }
  const midaC = central.reduce((a, b) => a + b.length, 0);
  const fi = new DataView(new ArrayBuffer(22));
  fi.setUint32(0, 0x06054b50, true); fi.setUint16(8, entrades.length, true); fi.setUint16(10, entrades.length, true);
  fi.setUint32(12, midaC, true); fi.setUint32(16, off, true);
  const tot = [...parts, ...central, new Uint8Array(fi.buffer)];
  const out = new Uint8Array(tot.reduce((a, b) => a + b.length, 0));
  let p = 0;
  for (const b of tot) { out.set(b, p); p += b.length; }
  return out;
}

// ───────────── diàleg ─────────────
export async function dialeg(tipus = 'epub') {
  const f = $('dlgForm');
  f.innerHTML = `<h3>${esc(T_('Exporta'))}</h3>
    <div class="formats exp-tipus">
      <button type="button" data-tipus="web" class="${tipus === 'web' ? 'actiu' : ''}"><b>${esc(T_('Pàgina web'))}</b><small>${esc(T_('Un sol fitxer .html, amb índex i notes, per penjar-lo o enviar-lo'))}</small></button>
      <button type="button" data-tipus="epub" class="${tipus === 'epub' ? 'actiu' : ''}"><b>${esc(T_('Llibre electrònic (EPUB)'))}</b><small>${esc(T_('Per llegir-lo en un lector de llibres, el mòbil o la tauleta. Cada títol 1 és un capítol.'))}</small></button>
    </div>
    <label>${esc(T_('Títol'))}<input type="text" id="expTitol" value="${esc(titolDoc())}"></label>
    <label>${esc(T_('Autor'))}<input type="text" id="expAutor" value="${esc(localStorage.getItem('xt.autor') || '')}"></label>
    <div class="botons"><button value="">${esc(T_('Cancel·la'))}</button><button value="ok" class="principal">${esc(T_('Exporta'))}</button></div>`;
  f.querySelector('.exp-tipus').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tipus]');
    if (!b) return;
    tipus = b.dataset.tipus;
    f.querySelectorAll('.exp-tipus button').forEach((x) => x.classList.toggle('actiu', x === b));
  });
  if ((await C.obreDialeg()) !== 'ok') return;
  const titol = $('expTitol').value.trim() || titolDoc();
  const autor = $('expAutor').value.trim();
  const base = (titol || 'document').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 80) || 'document';
  try {
    const dades = tipus === 'web' ? new TextEncoder().encode(htmlWeb({ titol, autor })) : epub({ titol, autor });
    const r = await PL.desaDoc(dades, base + (tipus === 'web' ? '.html' : '.epub'), { com: true });
    if (r && !PL.NATIU) avis(T_('Exportat: {0}', r.nom), 3000);
  } catch (e) { console.error(e); avis(T_("No s'ha pogut exportar.") + ' ' + (e.message || e), 6000); }
}
