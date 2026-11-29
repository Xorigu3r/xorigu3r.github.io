// Diàlegs de les eines del mode «Eines» i de les eines ràpides de l'inici.
import { E, emet } from './estat.js';
import { $, T_, dialeg, avis, progres, esc, mida, rangs, nomSenseExt, confirma, llegeix } from './util.js';
import { aplicaABytes, bytesFinals, obreDades, actualitzaTitol } from './document.js';
import * as W from './escriptura.js';
import { triaFitxers, desaFitxer } from './plataforma.js';
import { renderitza, carregaPdf, OPCIONS_DOC, destrueix } from './visor.js';
import { guarda, modificat } from './historial.js';
import { recarrega } from './document.js';
import { posaEina } from './anotacions.js';

const total = () => E.doc?.pdf.numPages || 0;
const campRang = (id = 'rang') => `<label class="camp"><span>${T_('Pàgines')}</span>
  <input id="${id}" value="1-${total()}" placeholder="1-3, 5, 8-"><small>${T_('Exemple: 1-3, 5, 8- (totes: 1-{n})', { n: total() })}</small></label>`;
function llegeixRang(id = 'rang') {
  const r = rangs(document.getElementById(id).value, total());
  if (!r || !r.length) { avis(T_('Les pàgines no són correctes.')); return null; }
  return r;
}
const val = (id) => document.getElementById(id)?.value;
const num = (id) => parseFloat(String(val(id)).replace(',', '.'));
const marcat = (id) => !!document.getElementById(id)?.checked;

export async function eina(nom) {
  const f = { combina, divideix, comprimeix, protegeix, aigua, numera, retalla, imatges: exportaImatges, text: exportaText, aplana, metadades: propietats }[nom];
  if (f) await f();
}

// ---------- ZIP (sense compressió) per a les exportacions de diversos fitxers ----------
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
export function zip(fitxers) {
  const enc = new TextEncoder(); const parts = []; const centre = []; let off = 0;
  for (const { nom, dades } of fitxers) {
    const n = enc.encode(nom); const crc = crc32(dades);
    const loc = new DataView(new ArrayBuffer(30));
    loc.setUint32(0, 0x04034b50, true); loc.setUint16(4, 20, true); loc.setUint16(6, 0x0800, true);
    loc.setUint32(14, crc, true); loc.setUint32(18, dades.length, true); loc.setUint32(22, dades.length, true); loc.setUint16(26, n.length, true);
    parts.push(new Uint8Array(loc.buffer), n, dades);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true); cen.setUint16(8, 0x0800, true);
    cen.setUint32(16, crc, true); cen.setUint32(20, dades.length, true); cen.setUint32(24, dades.length, true); cen.setUint16(28, n.length, true);
    cen.setUint32(42, off, true);
    centre.push(new Uint8Array(cen.buffer), n);
    off += 30 + n.length + dades.length;
  }
  const midaC = centre.reduce((s, x) => s + x.length, 0);
  const fi = new DataView(new ArrayBuffer(22));
  fi.setUint32(0, 0x06054b50, true); fi.setUint16(8, fitxers.length, true); fi.setUint16(10, fitxers.length, true);
  fi.setUint32(12, midaC, true); fi.setUint32(16, off, true);
  return new Blob([...parts, ...centre, new Uint8Array(fi.buffer)], { type: 'application/zip' });
}

// ---------- combina ----------
export async function combina() {
  const items = [];
  if (E.doc) items.push({ nom: T_('{n} (obert ara)', { n: E.doc.nom }), actual: true });
  const pinta = (cos) => {
    const ul = cos.querySelector('#cb-llista'); ul.innerHTML = '';
    items.forEach((it, k) => {
      const li = document.createElement('li');
      li.innerHTML = `<svg class="ic"><use href="#${/\.pdf$/i.test(it.nom) || it.actual ? 'i-pdf' : 'i-imatge'}"/></svg><span>${esc(it.nom)}</span>
        <button class="ic-boto" type="button" data-a="amunt" title="${esc(T_('Amunt'))}"><svg class="ic"><use href="#i-amunt"/></svg></button>
        <button class="ic-boto" type="button" data-a="avall" title="${esc(T_('Avall'))}"><svg class="ic"><use href="#i-avall"/></svg></button>
        <button class="ic-boto" type="button" data-a="treu" title="${esc(T_('Treu'))}"><svg class="ic"><use href="#i-tanca"/></svg></button>`;
      li.querySelector('[data-a=amunt]').onclick = () => { if (k) { [items[k - 1], items[k]] = [items[k], items[k - 1]]; pinta(cos); } };
      li.querySelector('[data-a=avall]').onclick = () => { if (k < items.length - 1) { [items[k + 1], items[k]] = [items[k], items[k + 1]]; pinta(cos); } };
      li.querySelector('[data-a=treu]').onclick = () => { items.splice(k, 1); pinta(cos); };
      ul.appendChild(li);
    });
    cos.querySelector('#cb-buit').hidden = items.length > 0;
  };
  const v = await dialeg({
    titol: T_('Combina PDF i imatges'),
    html: `<p class="suau petit">${T_('Afegeix PDF o imatges i posa\'ls en ordre. Es crearà un document nou.')}</p>
      <ul class="llista-fitxers" id="cb-llista"></ul><p id="cb-buit" class="suau petit">${T_('Encara no hi ha cap fitxer.')}</p>
      <button type="button" id="cb-afegeix"><svg class="ic"><use href="#i-mes1"/></svg> ${T_('Afegeix fitxers')}</button>
      <label class="camp"><span>${T_('Mida de les pàgines de les imatges')}</span><select id="cb-mida"><option value="a4">A4</option><option value="imatge">${T_('La de cada imatge')}</option></select></label>`,
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('Combina'), valor: 'ok', primari: true }],
    enObrir: (cos) => {
      pinta(cos);
      cos.querySelector('#cb-afegeix').onclick = async () => {
        const fs = await triaFitxers({ multiples: true, accept: 'application/pdf,.pdf,image/*', imatges: true });
        items.push(...fs); pinta(cos);
      };
    },
    valida: () => { if (items.length < 1 || (items.length < 2 && items[0].actual)) { avis(T_('Afegeix almenys dos fitxers.')); return false; } return true; },
  });
  if (v !== 'ok') return;
  const midaImg = val('cb-mida') || 'a4';
  progres.obre(T_('Combinant…'));
  try {
    const nou = await W.nouDoc();
    for (let k = 0; k < items.length; k++) {
      const it = items[k];
      progres.posa(k / items.length, it.nom);
      if (it.actual || /\.pdf$/i.test(it.nom) || it.tipus === 'application/pdf') {
        const bytes = it.actual ? await bytesFinals({ xifrat: false }) : it.dades;
        const d = await W.carrega(bytes, it.actual ? E.doc.contrasenya : undefined);
        const pags = await nou.copyPages(d, d.getPageIndices());
        pags.forEach((p) => nou.addPage(p));
      } else {
        const img = await W.imatgeCompatible(it.dades, it.tipus || 'image/' + it.nom.split('.').pop());
        await W.paginaImatge(nou, img, null, midaImg);
      }
    }
    const bytes = await W.desaDoc(nou);
    progres.tanca();
    await obreDades(bytes, { nom: T_('Combinat') + '.pdf', nou: true });
    avis(T_('Document combinat: ara desa\'l on vulguis.'), 4000);
  } catch (e) { progres.tanca(); avis(T_('No s\'ha pogut combinar: {e}', { e: e.message })); }
}

export async function imatgesAPdf() {
  const fs = await triaFitxers({ multiples: true, accept: 'image/*', imatges: true });
  if (!fs.length) return;
  progres.obre(T_('Creant el PDF…'));
  try {
    const nou = await W.nouDoc();
    for (const f of fs) await W.paginaImatge(nou, await W.imatgeCompatible(f.dades, f.tipus || 'image/' + f.nom.split('.').pop()), null, 'a4');
    const bytes = await W.desaDoc(nou);
    progres.tanca();
    await obreDades(bytes, { nom: (fs.length === 1 ? nomSenseExt(fs[0].nom.replace(/\.\w+$/, '')) : T_('Imatges')) + '.pdf', nou: true });
  } catch (e) { progres.tanca(); avis(T_('No s\'ha pogut crear: {e}', { e: e.message })); }
}

// ---------- divideix ----------
async function divideix() {
  const v = await dialeg({
    titol: T_('Divideix el document'),
    html: `<div class="xips" id="dv-modes"><button type="button" class="xip activa" data-m="cada">${T_('Cada N pàgines')}</button><button type="button" class="xip" data-m="rangs">${T_('Per rangs')}</button><button type="button" class="xip" data-m="una">${T_('Una per pàgina')}</button></div>
      <label class="camp" id="dv-n-c"><span>${T_('Pàgines per fitxer')}</span><input id="dv-n" type="number" min="1" value="1"></label>
      <label class="camp" id="dv-r-c" hidden><span>${T_('Rangs (un fitxer per rang)')}</span><input id="dv-r" placeholder="1-3; 4-10; 11-"><small>${T_('Separa els rangs amb punt i coma.')}</small></label>
      <p class="suau petit">${T_('Si surten diversos fitxers, es desen junts en un ZIP.')}</p>`,
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('Divideix'), valor: 'ok', primari: true }],
    enObrir: (cos) => {
      cos.querySelectorAll('#dv-modes .xip').forEach((b) => {
        b.onclick = () => {
          cos.querySelectorAll('#dv-modes .xip').forEach((x) => x.classList.toggle('activa', x === b));
          cos.querySelector('#dv-n-c').hidden = b.dataset.m !== 'cada'; cos.querySelector('#dv-r-c').hidden = b.dataset.m !== 'rangs';
        };
      });
    },
  });
  if (v !== 'ok') return;
  const mode = document.querySelector('#dv-modes .activa').dataset.m;
  const n = total(); const grups = [];
  if (mode === 'rangs') {
    for (const tros of String(val('dv-r')).split(';').map((x) => x.trim()).filter(Boolean)) {
      const r = rangs(tros, n); if (!r || !r.length) { avis(T_('Rang incorrecte: {r}', { r: tros })); return; }
      grups.push(r);
    }
  } else {
    const k = mode === 'una' ? 1 : Math.max(1, Math.floor(num('dv-n')) || 1);
    for (let i = 0; i < n; i += k) grups.push(Array.from({ length: Math.min(k, n - i) }, (_, j) => i + j));
  }
  if (!grups.length) return;
  progres.obre(T_('Dividint…'));
  try {
    const bytes = await bytesFinals({ xifrat: false });
    const base = nomSenseExt(E.doc.nom); const fitxers = [];
    for (let g = 0; g < grups.length; g++) {
      progres.posa(g / grups.length);
      const d = await W.nouDeVarisPagines({ bytes, contrasenya: E.doc.contrasenya }, grups[g]);
      const r = grups[g]; const nom = `${base} ${r.length === 1 ? r[0] + 1 : `${r[0] + 1}-${r[r.length - 1] + 1}`}.pdf`;
      fitxers.push({ nom, dades: await W.desaDoc(d) });
    }
    progres.tanca();
    if (fitxers.length === 1) await desaFitxer(fitxers[0].dades, fitxers[0].nom, 'application/pdf');
    else await desaFitxer(zip(fitxers), `${base} (${T_('dividit')}).zip`, 'application/zip');
  } catch (e) { progres.tanca(); avis(T_('No s\'ha pogut dividir: {e}', { e: e.message })); }
}

// ---------- redueix la mida ----------
async function comprimeix() {
  const ara = E.doc.bytes.length;
  const v = await dialeg({
    titol: T_('Redueix la mida'),
    html: `<p>${T_('Mida actual: <b>{m}</b>', { m: mida(ara) })}</p>
      <label class="check"><input type="radio" name="cm" value="opt" checked> <span><b>${T_('Optimitza')}</b><small>${T_('Sense perdre qualitat. Treu duplicats i compacta l\'estructura.')}</small></span></label>
      <label class="check"><input type="radio" name="cm" value="150"> <span><b>${T_('Compressió mitjana')}</b><small>${T_('Pàgines com a imatge a 150 ppp. Bo per enviar per correu.')}</small></span></label>
      <label class="check"><input type="radio" name="cm" value="96"> <span><b>${T_('Compressió forta')}</b><small>${T_('Pàgines com a imatge a 96 ppp. La mida més petita.')}</small></span></label>
      <div class="avis-box">${T_('Amb la compressió mitjana o forta, el text deixa de ser seleccionable i els formularis queden fixos.')}</div>`,
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('Redueix'), valor: 'ok', primari: true }],
  });
  if (v !== 'ok') return;
  const mode = document.querySelector('input[name=cm]:checked').value;
  if (mode === 'opt') {
    const ok = await aplicaABytes(async () => {}, { titol: T_('Optimitzant…') });
    if (ok) {
      // aplicaABytes ja ha desat sense «object streams»: ho refem amb compactació
      const d = await W.carrega(E.doc.bytes, E.doc.contrasenya);
      const nous = await W.desaDoc(d, { objectes: true });
      if (nous.length < E.doc.bytes.length) await recarrega(nous);
      mostraResultat(ara, E.doc.bytes.length);
    }
    return;
  }
  const ppp = +mode;
  progres.obre(T_('Comprimint…'));
  try {
    const bytes = await bytesFinals({ xifrat: false });
    const r = await carregaPdf(bytes, null);
    const nou = await W.nouDoc();
    const n = r.pdf.numPages;
    for (let i = 0; i < n; i++) {
      progres.posa(i / n, T_('Pàgina {a} de {b}', { a: i + 1, b: n }));
      const c = await renderitza(r.pdf, i, { escala: ppp / 72 });
      const blob = await new Promise((res) => c.toBlob(res, 'image/jpeg', ppp > 100 ? 0.72 : 0.6));
      const im = await nou.embedJpg(new Uint8Array(await blob.arrayBuffer()));
      const w = c.width * 72 / ppp; const h = c.height * 72 / ppp;
      nou.addPage([w, h]).drawImage(im, { x: 0, y: 0, width: w, height: h });
    }
    destrueix(r.pdf);
    const out = await W.desaDoc(nou, { objectes: true });
    progres.tanca();
    if (out.length >= ara) { avis(T_('Aquest document ja és prou petit: no s\'ha pogut reduir més.'), 4500); return; }
    guarda(); E.anots = [];
    E.doc.bytes = out; await recarrega(out); emet('anots');
    mostraResultat(ara, out.length);
  } catch (e) { progres.tanca(); avis(T_('No s\'ha pogut comprimir: {e}', { e: e.message })); }
}
function mostraResultat(abans, despres) {
  const pct = Math.round((1 - despres / abans) * 100);
  avis(pct > 0 ? T_('De {a} a {b} (−{p} %). Desa el document per conservar-ho.', { a: mida(abans), b: mida(despres), p: pct }) : T_('No s\'ha pogut reduir més la mida.'), 6000);
}

// ---------- contrasenya ----------
async function protegeix() {
  if (E.doc.protegit) {
    const v = await dialeg({
      titol: T_('Contrasenya'),
      html: `<div class="ok-box">🔒 ${T_('Aquest document està protegit amb contrasenya.')}</div>`,
      accions: [{ text: T_('Tanca'), valor: null }, { text: T_('Treu la contrasenya'), valor: 'treu', perill: true }, { text: T_('Canvia-la'), valor: 'canvia', primari: true }],
    });
    if (v === 'treu') {
      E.doc.protegit = null; E.doc.protegitCanviat = true; modificat(true); actualitzaTitol();
      avis(T_('Contrasenya treta. Desa el document per aplicar-ho.'), 4500); return;
    }
    if (v !== 'canvia') return;
  }
  const v = await dialeg({
    titol: T_('Protegeix amb contrasenya'),
    html: `<label class="camp"><span>${T_('Contrasenya per obrir')}</span><input type="password" id="pw1" autocomplete="new-password"></label>
      <label class="camp"><span>${T_('Repeteix-la')}</span><input type="password" id="pw2" autocomplete="new-password"></label>
      <details class="targeta" style="margin-top:10px"><summary>${T_('Restriccions (opcional)')}</summary>
        <label class="check"><input type="checkbox" id="pr-imp" checked> <span>${T_('Permet imprimir')}</span></label>
        <label class="check"><input type="checkbox" id="pr-cop" checked> <span>${T_('Permet copiar el text')}</span></label>
        <label class="check"><input type="checkbox" id="pr-mod" checked> <span>${T_('Permet modificar')}</span></label>
        <label class="camp"><span>${T_('Contrasenya del propietari (per canviar les restriccions)')}</span><input type="password" id="pw-prop" autocomplete="new-password"></label>
      </details>
      <p class="suau petit">${T_('Xifratge AES de 256 bits. Si l\'oblides, no hi ha manera de recuperar-la.')}</p>`,
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('Protegeix'), valor: 'ok', primari: true }],
    valida: () => {
      const a = val('pw1'); const b = val('pw2');
      if (!a) { avis(T_('Escriu una contrasenya.')); return false; }
      if (a !== b) { avis(T_('Les dues contrasenyes no coincideixen.')); return false; }
      return true;
    },
  });
  if (v !== 'ok') return;
  E.doc.protegit = { usuari: val('pw1'), propietari: val('pw-prop') || val('pw1'), imprimir: marcat('pr-imp'), copiar: marcat('pr-cop'), modificar: marcat('pr-mod') };
  E.doc.protegitCanviat = true; modificat(true); actualitzaTitol();
  avis(T_('Llest: la contrasenya s\'aplica quan desis el document.'), 4500);
}

// ---------- marca d'aigua ----------
async function aigua() {
  const v = await dialeg({
    titol: T_("Marca d'aigua"),
    html: `<label class="camp"><span>${T_('Text')}</span><input id="ma-text" value="${esc(T_('CONFIDENCIAL'))}"></label>
      <div class="tres"><label class="camp"><span>${T_('Mida')}</span><input id="ma-mida" type="number" value="60" min="8" max="300"></label>
      <label class="camp"><span>${T_('Angle')}</span><select id="ma-angle"><option value="45">45°</option><option value="0">0°</option><option value="90">90°</option><option value="-45">−45°</option></select></label>
      <label class="camp"><span>${T_('Color')}</span><input id="ma-color" type="color" value="#C5221F"></label></div>
      <label class="camp"><span>${T_('Opacitat')}</span><input id="ma-opac" type="range" min="0.05" max="1" step="0.05" value="0.25"></label>
      ${campRang()}`,
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('Afegeix'), valor: 'ok', primari: true }],
  });
  if (v !== 'ok') return;
  const r = llegeixRang(); if (!r) return;
  const o = { text: val('ma-text') || ' ', mida: num('ma-mida') || 60, angle: num('ma-angle') || 0, color: val('ma-color'), opac: num('ma-opac') };
  await aplicaABytes((doc) => W.marcaAigua(doc, r, o), { titol: T_("Afegint la marca d'aigua…") });
}

// ---------- numera ----------
async function numera() {
  const v = await dialeg({
    titol: T_('Numera les pàgines'),
    html: `<label class="camp"><span>${T_('Format')}</span><select id="nm-format">
        <option value="{n}">1, 2, 3…</option><option value="${esc(T_('Pàgina {n}'))}">${esc(T_('Pàgina {n}'))}</option>
        <option value="${esc(T_('Pàgina {n} de {t}'))}">${esc(T_('Pàgina {n} de {t}'))}</option><option value="{n} / {t}">1 / 10</option><option value="- {n} -">- 1 -</option></select></label>
      <div class="dues"><label class="camp"><span>${T_('Posició')}</span><select id="nm-pos">
        <option value="baix-centre">${T_('A baix, al centre')}</option><option value="baix-dre">${T_('A baix, a la dreta')}</option><option value="baix-esq">${T_('A baix, a l\'esquerra')}</option>
        <option value="dalt-centre">${T_('A dalt, al centre')}</option><option value="dalt-dre">${T_('A dalt, a la dreta')}</option><option value="dalt-esq">${T_('A dalt, a l\'esquerra')}</option></select></label>
      <label class="camp"><span>${T_('Comença pel número')}</span><input id="nm-inici" type="number" value="1"></label></div>
      <div class="dues"><label class="camp"><span>${T_('Mida')}</span><input id="nm-mida" type="number" value="10" min="5" max="40"></label>
      <label class="camp"><span>${T_('Marge (punts)')}</span><input id="nm-marge" type="number" value="24" min="0" max="200"></label></div>
      ${campRang()}`,
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('Numera'), valor: 'ok', primari: true }],
  });
  if (v !== 'ok') return;
  const r = llegeixRang(); if (!r) return;
  const o = { format: val('nm-format'), posicio: val('nm-pos'), mida: num('nm-mida') || 10, marge: num('nm-marge') || 24, inici: Math.floor(num('nm-inici')) || 1, color: '#000000' };
  await aplicaABytes((doc) => W.numera(doc, r, o), { titol: T_('Numerant…') });
}

// ---------- retalla marges ----------
async function retalla() {
  const v = await dialeg({
    titol: T_('Retalla els marges'),
    html: `<p class="suau petit">${T_('Mil·límetres que es retallen de cada costat (es pot desfer).')}</p>
      <div class="dues"><label class="camp"><span>${T_('Esquerra')}</span><input id="rt-e" type="number" value="10" min="0"></label>
      <label class="camp"><span>${T_('Dreta')}</span><input id="rt-d" type="number" value="10" min="0"></label>
      <label class="camp"><span>${T_('A dalt')}</span><input id="rt-a" type="number" value="10" min="0"></label>
      <label class="camp"><span>${T_('A baix')}</span><input id="rt-b" type="number" value="10" min="0"></label></div>
      ${campRang()}`,
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('Retalla'), valor: 'ok', primari: true }],
  });
  if (v !== 'ok') return;
  const r = llegeixRang(); if (!r) return;
  const mm = (id) => (num(id) || 0) * 72 / 25.4;
  await aplicaABytes((doc) => W.retalla(doc, r, { esq: mm('rt-e'), dre: mm('rt-d'), dalt: mm('rt-a'), baix: mm('rt-b') }), { titol: T_('Retallant…') });
}

// ---------- tapa (redacció) ----------
export async function aplicaRedaccio() {
  const tapes = E.anots.filter((a) => a.tipus === 'tapa');
  if (!tapes.length) { avis(T_('Primer dibuixa rectangles sobre el que vols tapar.')); return; }
  const pags = [...new Set(tapes.map((a) => a.pag))].sort((a, b) => a - b);
  if (!(await confirma(T_('Aplica la redacció'), T_("Les {n} pàgines afectades es convertiran en imatge: el que hi ha sota els rectangles negres desapareix de veritat i el text d'aquestes pàgines ja no es podrà seleccionar.", { n: pags.length }), T_('Aplica')))) return;
  progres.obre(T_('Tapant…'));
  const ESC = 200 / 72;
  const imatges = new Map(); const vps = new Map();
  try {
    for (const i of pags) {
      const p = await E.doc.pdf.getPage(i + 1);
      const vp = p.getViewport({ scale: ESC, rotation: p.rotate });
      const vp1 = p.getViewport({ scale: 1, rotation: p.rotate });
      const c = await renderitza(E.doc.pdf, i, { escala: ESC, formularis: true });
      const ctx = c.getContext('2d'); ctx.fillStyle = '#000';
      for (const a of tapes.filter((t) => t.pag === i)) {
        const [ax, ay] = vp.convertToViewportPoint(a.rect[0], a.rect[1]); const [bx, by] = vp.convertToViewportPoint(a.rect[2], a.rect[3]);
        ctx.fillRect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay));
      }
      const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9));
      imatges.set(i, { bytes: new Uint8Array(await blob.arrayBuffer()), w: vp1.width, h: vp1.height });
      vps.set(i, vp1);
    }
  } catch (e) { progres.tanca(); avis(String(e.message || e)); return; }
  progres.tanca();
  // les altres anotacions d'aquestes pàgines passen a les coordenades de la pàgina nova (sense gir)
  const mouPunt = (vp1, x, y) => { const [vx, vy] = vp1.convertToViewportPoint(x, y); return [vx, vp1.height - vy]; };
  const mapaAnot = (a) => {
    const vp1 = vps.get(a.pag); if (!vp1) return a;
    const b = JSON.parse(JSON.stringify(a));
    const r2 = (r) => { const [x1, y1] = mouPunt(vp1, r[0], r[1]); const [x2, y2] = mouPunt(vp1, r[2], r[3]); return [Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2)]; };
    if (b.rect) b.rect = r2(b.rect);
    if (b.quads) b.quads = b.quads.map(r2);
    if (b.p) { const [x1, y1] = mouPunt(vp1, b.p[0], b.p[1]); const [x2, y2] = mouPunt(vp1, b.p[2], b.p[3]); b.p = [x1, y1, x2, y2]; }
    if (b.traços) b.traços = b.traços.map((t) => t.map(([x, y]) => mouPunt(vp1, x, y)));
    return b;
  };
  const ok = await aplicaABytes(async (doc) => {
    for (const i of pags) {
      const im = imatges.get(i);
      const jpg = await doc.embedJpg(im.bytes);
      const p = doc.insertPage(i, [im.w, im.h]);
      p.drawImage(jpg, { x: 0, y: 0, width: im.w, height: im.h });
      doc.removePage(i + 1);
    }
  }, { titol: T_('Tapant…'), mapa: (anots) => anots.filter((a) => a.tipus !== 'tapa').map(mapaAnot) });
  if (ok) { posaEina('selecciona'); avis(T_('Redacció aplicada. Desa el document per conservar-la.'), 4500); }
}

// ---------- exporta imatges ----------
async function exportaImatges() {
  const v = await dialeg({
    titol: T_('Exporta com a imatges'),
    html: `<div class="dues"><label class="camp"><span>${T_('Format')}</span><select id="ex-f"><option value="png">PNG</option><option value="jpg">JPG</option></select></label>
      <label class="camp"><span>${T_('Resolució')}</span><select id="ex-r"><option value="96">96 ppp</option><option value="150" selected>150 ppp</option><option value="300">300 ppp</option></select></label></div>
      ${campRang()}<p class="suau petit">${T_('Si són diverses pàgines, es desen juntes en un ZIP.')}</p>`,
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('Exporta'), valor: 'ok', primari: true }],
  });
  if (v !== 'ok') return;
  const r = llegeixRang(); if (!r) return;
  const f = val('ex-f'); const ppp = +val('ex-r');
  progres.obre(T_('Exportant…'));
  try {
    const bytes = await bytesFinals({ xifrat: false });
    const d = await carregaPdf(bytes, null);
    const base = nomSenseExt(E.doc.nom); const out = [];
    for (let k = 0; k < r.length; k++) {
      progres.posa(k / r.length, T_('Pàgina {a} de {b}', { a: r[k] + 1, b: total() }));
      const c = await renderitza(d.pdf, r[k], { escala: ppp / 72 });
      const blob = await new Promise((res) => c.toBlob(res, f === 'png' ? 'image/png' : 'image/jpeg', 0.92));
      out.push({ nom: `${base}-${String(r[k] + 1).padStart(3, '0')}.${f}`, dades: new Uint8Array(await blob.arrayBuffer()) });
    }
    destrueix(d.pdf);
    progres.tanca();
    if (out.length === 1) await desaFitxer(out[0].dades, out[0].nom, f === 'png' ? 'image/png' : 'image/jpeg');
    else await desaFitxer(zip(out), `${base} (${T_('imatges')}).zip`, 'application/zip');
  } catch (e) { progres.tanca(); avis(String(e.message || e)); }
}

// ---------- exporta text ----------
async function exportaText() {
  progres.obre(T_('Extraient el text…'));
  try {
    const n = total(); const parts = [];
    for (let i = 0; i < n; i++) {
      progres.posa(i / n);
      const p = await E.doc.pdf.getPage(i + 1);
      const tc = await p.getTextContent();
      let s = ''; for (const it of tc.items) s += it.str + (it.hasEOL ? '\n' : '');
      parts.push(`——— ${T_('Pàgina {n}', { n: i + 1 })} ———\n${s.trim()}\n`);
    }
    progres.tanca();
    const text = parts.join('\n');
    if (!text.replace(/———.*———/g, '').trim()) avis(T_('Aquest document no té text (potser és escanejat).'), 4500);
    await desaFitxer(new TextEncoder().encode('﻿' + text), nomSenseExt(E.doc.nom) + '.txt', 'text/plain');
  } catch (e) { progres.tanca(); avis(String(e.message || e)); }
}

// ---------- aplana ----------
async function aplana() {
  const v = await dialeg({
    titol: T_('Aplana'),
    html: `<p class="suau">${T_('Converteix les anotacions i els formularis en part fixa de la pàgina: ningú no els podrà moure ni canviar.')}</p>
      <label class="check"><input type="checkbox" id="ap-an" checked> <span>${T_('Les meves anotacions')}</span></label>
      <label class="check"><input type="checkbox" id="ap-fo" checked> <span>${T_('Els camps del formulari')}</span></label>`,
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('Aplana'), valor: 'ok', primari: true }],
  });
  if (v !== 'ok') return;
  const an = marcat('ap-an'); const fo = marcat('ap-fo');
  const anots = E.anots.filter((a) => a.tipus !== 'tapa');
  await aplicaABytes(async (doc) => {
    if (an && anots.length) await W.escriuAnotacions(doc, anots, { aplana: true });
    if (fo) W.aplanaFormulari(doc);
  }, { titol: T_('Aplanant…'), mapa: (l) => (an ? l.filter((a) => a.tipus === 'tapa') : l) });
}

// ---------- propietats i metadades ----------
export async function propietats() {
  const m = await E.doc.pdf.getMetadata().catch(() => ({ info: {} }));
  const info = m.info || {};
  const p1 = await E.doc.pdf.getPage(1);
  const [x1, y1, x2, y2] = p1.view; const wmm = Math.round((x2 - x1) * 25.4 / 72); const hmm = Math.round((y2 - y1) * 25.4 / 72);
  const data = (s) => { try { const d = E.pdfjs.PDFDateString.toDateObject(s); return d ? d.toLocaleString() : ''; } catch { return ''; } };
  const formulari = !!(await E.doc.pdf.getFieldObjects().catch(() => null));
  const fila = (k, v) => (v ? `<tr><td>${k}</td><td>${esc(v)}</td></tr>` : '');
  const v = await dialeg({
    titol: T_('Propietats del document'),
    html: `<table class="taula-prop">
        ${fila(T_('Fitxer'), E.doc.nom)}${fila(T_('Ubicació'), E.doc.cami)}${fila(T_('Mida'), mida(E.doc.original.length))}
        ${fila(T_('Pàgines'), String(total()))}${fila(T_('Mida de pàgina'), `${wmm} × ${hmm} mm`)}
        ${fila(T_('Versió de PDF'), info.PDFFormatVersion)}${fila(T_('Creat'), data(info.CreationDate))}${fila(T_('Modificat'), data(info.ModDate))}
        ${fila(T_('Aplicació'), info.Creator)}${fila(T_('Productor'), info.Producer)}
        ${fila(T_('Protegit'), E.doc.protegit ? T_('Sí, amb contrasenya') : T_('No'))}${fila(T_('Formulari'), formulari ? T_('Sí') : T_('No'))}
        ${fila(T_('Vista web ràpida'), info.IsLinearized ? T_('Sí') : T_('No'))}
      </table>
      <h3 style="margin-top:14px">${T_('Metadades')}</h3>
      <label class="camp"><span>${T_('Títol')}</span><input id="md-t" value="${esc(info.Title || '')}"></label>
      <div class="dues"><label class="camp"><span>${T_('Autor')}</span><input id="md-a" value="${esc(info.Author || '')}"></label>
      <label class="camp"><span>${T_('Assumpte')}</span><input id="md-s" value="${esc(info.Subject || '')}"></label></div>
      <label class="camp"><span>${T_('Paraules clau (separades per comes)')}</span><input id="md-k" value="${esc(info.Keywords || '')}"></label>`,
    accions: [{ text: T_('Esborra totes les metadades'), valor: 'neteja', perill: true }, { text: T_('Tanca'), valor: null }, { text: T_('Desa les metadades'), valor: 'ok', primari: true }],
  });
  if (v === 'ok') {
    const md = { titol: val('md-t'), autor: val('md-a'), assumpte: val('md-s'), paraules: val('md-k'), creador: info.Creator };
    await aplicaABytes((doc) => W.posaMetadades(doc, md), { titol: T_('Desant les metadades…') });
  } else if (v === 'neteja') {
    await aplicaABytes((doc) => W.posaMetadades(doc, { netejaTot: true }), { titol: T_('Esborrant les metadades…') });
    avis(T_('Metadades esborrades. Desa el document per conservar-ho.'));
  }
}
export const metadades = propietats;
export { OPCIONS_DOC, llegeix };
