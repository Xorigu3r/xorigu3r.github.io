// Editor de factures, pressupostos i rectificatives.
// Ràpid amb el teclat: client i productes es busquen escrivint (fletxes + Retorn), la quantitat al costat,
// i les línies es poden tocar directament. Les factures emeses queden bloquejades (es corregeixen amb una rectificativa).
import { $, T_, esc, avis, dialeg, confirma, euros, dataDia, progres } from './util.js';
import { D, desa, nouDocument, document_, emissor, client as clientDe, assignaNumero, seguentNumero, avui } from './dades.js';
import { totals, baseLinia, numero, eur, perc } from './calcul.js';
import { generaPdf, nomPdf, METODES } from './genera.js';
import { coincideix, pla, editaClient, editaProducte } from './fitxes.js';
import { vista, posaGuarda } from './nav.js';
import { ESC, desaFitxer, desaAuto, obreAmbSistema } from './plataforma.js';
import * as Visor from './visor.js';
import * as Correu from './correu.js';
import * as VF from './verifactu.js';
import { deB64 } from './util.js';

let doc = null; let brut = false; let desbloquejat = false;
const llengua = () => window.I18N?.llengua || 'ca';
export const NOMS_METODES = () => ({ transferencia: T_('Transferència bancària'), efectiu: T_('Efectiu'), targeta: T_('Targeta'), bizum: T_('Bizum'), domiciliacio: T_('Domiciliació bancària'), altres: T_('Altres') });
export const NOMS_TIPUS = () => ({ factura: T_('Factura'), pressupost: T_('Pressupost'), rectificativa: T_('Rectificativa') });
// Subcarpetes de Documents\Xoriguer Facturació: sempre amb el mateix nom, sigui quin sigui l'idioma de l'app.
export const CARPETES = () => ({ factura: 'Factures', pressupost: 'Pressupostos', rectificativa: 'Rectificatives' });
export const avuiMes = (dies, des = avui()) => { const [y, m, d] = des.split('-').map(Number); const x = new Date(y, m - 1, d + (+dies || 0)); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
export const esVencuda = (d) => d.estat === 'emesa' && d.tipus !== 'pressupost' && d.venciment && d.venciment < avui();
export function estatDe(d) {
  if (esVencuda(d)) return { k: 'vencuda', t: T_('Vençuda') };
  const n = { esborrany: T_('Esborrany'), emesa: d.tipus === 'pressupost' ? T_('Enviat') : T_('Pendent de cobrar'), cobrada: T_('Cobrada'), anullada: d.tipus === 'pressupost' ? T_('Rebutjat') : T_('Anul·lada'), acceptat: T_('Acceptat') };
  return { k: d.estat, t: n[d.estat] || d.estat };
}
/** Còpia de l'emissor per guardar dins del document (sense el logo, que es pren de l'emissor en fer el PDF). */
const fotoEmissor = (e) => { if (!e) return null; const { logo, ...r } = e; void logo; return JSON.parse(JSON.stringify(r)); };
const fotoClient = (c) => (c ? JSON.parse(JSON.stringify(c)) : null);
/** Document a punt per fer-ne el PDF (amb el logo de l'emissor). */
export const perPdf = (d) => ({ ...d, emissor: { ...(d.emissor || {}), logo: emissor(d.emissorId)?.logo || '' } });

// ================= obrir =================
export function nou(tipus = 'factura', ext = {}) {
  const e = D.emissors[0];
  if (!e) { avis(T_('Primer posa les dades de l\'emissor (pestanya Emissors).'), 5000); vista('emissors'); return; }
  doc = nouDocument({
    tipus, emissorId: e.id, emissor: fotoEmissor(e), idioma: llengua(), irpf: tipus === 'pressupost' ? 0 : +e.irpf || 0, notes: e.notes || '',
    venciment: e.diesVenciment ? avuiMes(e.diesVenciment) : '', ...ext,
  });
  brut = false; desbloquejat = false;
  pinta(); vista('editor');
  setTimeout(() => (doc.clientId ? $('ed-prod-cerca') : $('ed-client-cerca')).focus(), 60);
}
export function obre(id) {
  const d = document_(id); if (!d) return;
  doc = JSON.parse(JSON.stringify(d));
  brut = false; desbloquejat = false;
  pinta(); vista('editor');
}
const bloquejat = () => doc && doc.estat !== 'esborrany' && !desbloquejat;

// ================= pintar =================
function pinta() {
  const N = NOMS_TIPUS();
  const titol = doc.numero ? `${N[doc.tipus]} ${doc.numero}` : doc.tipus === 'pressupost' ? T_('Pressupost nou') : doc.tipus === 'rectificativa' ? T_('Rectificativa nova') : T_('Factura nova');
  $('ed-titol').textContent = titol;
  const est = estatDe(doc); $('ed-estat').className = 'etiq ' + est.k; $('ed-estat').textContent = est.t;
  $('ed-tipus').value = doc.tipus; $('ed-tipus-camp').hidden = doc.estat !== 'esborrany';
  $('ed-emissor').innerHTML = D.emissors.map((e) => `<option value="${esc(e.id)}">${esc(e.nom)}</option>`).join('');
  if (doc.emissorId && !D.emissors.some((e) => e.id === doc.emissorId)) $('ed-emissor').insertAdjacentHTML('beforeend', `<option value="${esc(doc.emissorId)}">${esc(doc.emissor?.nom || '?')}</option>`);
  $('ed-emissor').value = doc.emissorId;
  $('ed-pagament').innerHTML = METODES.map((m) => `<option value="${m}">${esc(NOMS_METODES()[m])}</option>`).join('');
  $('ed-pagament').value = doc.pagament || 'transferencia';
  $('ed-data').value = doc.data || ''; $('ed-venciment').value = doc.venciment || '';
  $('ed-venc-lbl').textContent = doc.tipus === 'pressupost' ? T_('Vàlid fins') : T_('Venciment');
  $('ed-concepte').value = doc.concepte || ''; $('ed-idioma').value = doc.idioma || 'ca';
  $('ed-irpf').value = +doc.irpf ? perc(doc.irpf, llengua()) : ''; $('ed-notes').value = doc.notes || '';
  $('ed-rect').hidden = doc.tipus !== 'rectificativa';
  $('ed-rectifica').value = doc.rectificaA || ''; $('ed-motiu').value = doc.motiu || '';
  $('ed-rect-llista').innerHTML = D.documents.filter((d) => d.tipus === 'factura' && d.estat !== 'esborrany' && d.emissorId === doc.emissorId).slice(-200).reverse()
    .map((d) => `<option value="${esc(d.numero)}">${esc(d.client?.nom || '')}</option>`).join('');
  $('ed-client-cerca').value = '';
  pintaClient(); pintaLinies(); pintaTotals(); pintaEstat();
}
function pintaEstat() {
  const b = bloquejat();
  document.querySelector('.editor').classList.toggle('bloquejat', b);
  document.querySelectorAll('.editor input, .editor select, .editor textarea').forEach((x) => { x.readOnly = b; if (x.tagName === 'SELECT') x.disabled = b; });
  $('ed-bloquejat').hidden = !b;
  if (b) $('ed-bloquejat-txt').textContent = doc.tipus === 'pressupost' ? T_('Aquest pressupost ja està fet.') : T_('Aquesta factura ja està emesa. Per corregir-la, el correcte és fer una rectificativa (menú ⋮).');
  const esb = doc.estat === 'esborrany';
  $('ed-desa').hidden = !esb && !desbloquejat;
  $('ed-emet').hidden = !esb;
  $('ed-emet-txt').textContent = doc.tipus === 'pressupost' ? T_('Fes el pressupost') : T_('Emet la factura');
  $('ed-pdf').hidden = esb; $('ed-envia').hidden = esb;
}
function pintaClient() {
  const c = doc.client;
  const box = $('ed-client-triat');
  $('ed-client-cerca').hidden = !!c;
  $('ed-client-nou').hidden = !!c;
  box.hidden = !c;
  if (!c) return;
  box.innerHTML = `<div><b>${esc(c.nom)}</b><br><span class="suau">${esc([c.nif, c.adreca, [c.cp, c.poblacio].filter(Boolean).join(' '), c.email].filter(Boolean).join(' · '))}</span></div>
    ${bloquejat() ? '' : `<button type="button" class="ic-boto" id="ed-client-edita" title="${esc(T_('Edita el client'))}"><svg class="ic"><use href="#i-llapis"/></svg></button>
    <button type="button" class="ic-boto" id="ed-client-treu" title="${esc(T_('Canvia de client'))}"><svg class="ic"><use href="#i-tanca"/></svg></button>`}`;
  const tr = $('ed-client-treu');
  if (tr) tr.onclick = () => { doc.client = null; doc.clientId = ''; marca(); pintaClient(); $('ed-client-cerca').focus(); };
  const ed = $('ed-client-edita');
  if (ed) ed.onclick = async () => { const cc = clientDe(doc.clientId); if (!cc) return; const r = await editaClient(cc); if (r) { posaClient(r, false); } };
}
function posaClient(c, defaults = true) {
  doc.clientId = c.id; doc.client = fotoClient(c);
  if (defaults) {
    const e = emissor(doc.emissorId);
    if (c.idioma) doc.idioma = c.idioma;
    if (doc.tipus !== 'pressupost') doc.irpf = c.irpf != null ? c.irpf : +e?.irpf || 0;
    $('ed-idioma').value = doc.idioma; $('ed-irpf').value = +doc.irpf ? perc(doc.irpf, llengua()) : '';
  }
  marca(); pintaClient(); pintaTotals();
}

const ivaTxt = (x) => perc(x, llengua());
/** Preu per a la casella: 2 decimals com a mínim (fins a 4), amb coma decimal (punt en anglès). */
const preuTxt = (x) => { let t = (+x || 0).toFixed(4).replace(/(\.\d\d\d?)0+$/, '$1').replace(/(\.\d\d)0$/, '$1'); return llengua() === 'en' ? t : t.replace('.', ','); };
function filaHtml(l, i) {
  const n = (x) => esc(llengua() === 'en' ? String(x ?? '') : String(x ?? '').replace('.', ','));
  return `<div class="tl-fila" data-i="${i}">
    <label><small>${esc(T_('Ref.'))}</small><input data-k="ref" value="${esc(l.ref)}" spellcheck="false"></label>
    <input data-k="desc" value="${esc(l.desc)}" placeholder="${esc(T_('Descripció'))}">
    <label><small>${esc(T_('Quant.'))}</small><input data-k="q" class="num" inputmode="decimal" value="${n(l.q)}"></label>
    <label><small>${esc(T_('Preu'))}</small><input data-k="preu" class="num" inputmode="decimal" value="${esc(preuTxt(l.preu))}"></label>
    <label><small>${esc(T_('Dte. %'))}</small><input data-k="dte" class="num" inputmode="decimal" value="${+l.dte ? n(l.dte) : ''}" placeholder="0"></label>
    <label class="tl-iva"><small>${esc(T_('IVA %'))}</small><input data-k="iva" class="num" inputmode="decimal" value="${ivaTxt(l.iva)}" list="llista-ives"></label>
    <div class="tl-imp" data-imp>${euros(eur(baseLinia(l)))}</div>
    <button type="button" class="ic-boto" data-treu title="${esc(T_('Treu la línia'))}"><svg class="ic"><use href="#i-paperera"/></svg></button>
  </div>`;
}
function pintaLinies(nova = -1) {
  const cont = $('ed-files');
  cont.innerHTML = doc.linies.length ? doc.linies.map(filaHtml).join('') + '<datalist id="llista-ives"><option value="21"><option value="10"><option value="4"><option value="0"></datalist>'
    : `<div class="tl-buit">${esc(T_('Encara no hi ha cap línia. Escriu a sota el producte o fes una línia lliure.'))}</div>`;
  if (nova >= 0) cont.querySelector(`[data-i="${nova}"]`)?.classList.add('nova');
  cont.querySelectorAll('.tl-fila').forEach((f) => {
    const i = +f.dataset.i;
    f.querySelectorAll('input[data-k]').forEach((inp) => {
      inp.oninput = () => {
        const k = inp.dataset.k; const l = doc.linies[i];
        l[k] = ['q', 'preu', 'dte', 'iva'].includes(k) ? numero(inp.value) : inp.value;
        f.querySelector('[data-imp]').textContent = euros(eur(baseLinia(l)));
        marca(); pintaTotals();
      };
      inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); $('ed-prod-cerca').focus(); } };
      if (inp.classList.contains('num')) inp.onfocus = () => setTimeout(() => inp.select(), 0);
    });
    f.querySelector('[data-treu]').onclick = () => { doc.linies.splice(i, 1); marca(); pintaLinies(); pintaTotals(); };
  });
  pintaEstat();
}
function pintaTotals() {
  const t = totals(doc); const L = llengua();
  const files = [[T_('Base imposable'), t.base]];
  for (const g of t.ivas) files.push([g.tipus ? `${T_('IVA')} ${perc(g.tipus, L)}%${t.ivas.length > 1 ? ` · ${T_('base')} ${euros(eur(g.base))}` : ''}` : T_('Exempt d\'IVA'), g.quota]);
  if (t.irpf) files.push([`${T_('Retenció IRPF')} ${perc(t.irpfPerc, L)}%`, -t.irpf]);
  $('ed-totals').innerHTML = files.map(([k, v]) => `<div class="t-fila"><span>${esc(k)}</span><b>${euros(eur(v))}</b></div>`).join('')
    + `<div class="t-total"><span>${esc(T_('Total'))}</span><b>${euros(eur(t.total))}</b></div>`;
  $('ed-total-barra').textContent = euros(eur(t.total));
  const n = doc.linies.length;
  $('ed-unitats').textContent = n ? T_('{n} línies · {u} unitats', { n, u: (+t.unitats.toFixed(3)).toLocaleString(L) }) : '';
}
const marca = () => { brut = true; };

// ================= suggeriments (client i productes) =================
function suggeridor(input, llista, { cerca, html, tria, extra }) {
  let opcions = []; let sel = 0;
  const tanca = () => { llista.hidden = true; };
  const pinta = () => {
    const q = input.value.trim();
    opcions = cerca(q);
    const ext = extra ? extra(q) : [];
    const totes = [...opcions.map((o) => ({ o })), ...ext.map((e) => ({ e }))];
    if (!q && !opcions.length) { tanca(); return; }
    if (!totes.length) { tanca(); return; }
    sel = Math.min(sel, totes.length - 1);
    llista.innerHTML = totes.map((x, i) => `<li data-i="${i}" class="${i === sel ? 'sel' : ''} ${x.e ? 'nou' : ''}">${x.o ? html(x.o) : `<span class="s-txt">${esc(x.e.text)}</span>`}</li>`).join('');
    llista.hidden = false;
    llista.querySelectorAll('li').forEach((li) => { li.onmousedown = (ev) => { ev.preventDefault(); tria2(totes[+li.dataset.i]); }; });
    llista._totes = totes;
  };
  const tria2 = (x) => { if (!x) return; tanca(); if (x.o) tria(x.o); else x.e.fes(); };
  input.addEventListener('input', () => { sel = 0; pinta(); });
  input.addEventListener('focus', () => { if (input.value.trim()) pinta(); });
  input.addEventListener('blur', () => setTimeout(tanca, 120));
  input.addEventListener('keydown', (e) => {
    const totes = llista._totes || [];
    if (e.key === 'ArrowDown' && !llista.hidden) { e.preventDefault(); sel = Math.min(sel + 1, totes.length - 1); pinta(); }
    else if (e.key === 'ArrowUp' && !llista.hidden) { e.preventDefault(); sel = Math.max(sel - 1, 0); pinta(); }
    else if (e.key === 'Escape') tanca();
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (!input.value.trim()) return;
      pinta(); tria2((llista._totes || [])[sel]);
    }
  });
}
function cercaClients(q) {
  if (!q) return [];
  return D.clients.filter((c) => coincideix(q, c.nom, c.nif, c.poblacio, c.departament)).sort((a, b) => a.nom.localeCompare(b.nom)).slice(0, 12);
}
/** «12 ev», «12x ev», «ev x12», «ev*12» → {q: 12, text: 'ev'} (la quantitat es pot escriure amb el producte). */
function separaQ(t) {
  const s = String(t || '').trim();
  let m = /^(\d+(?:[.,]\d+)?)\s*[x*×]?\s+(.+)$/i.exec(s) || /^(\d+(?:[.,]\d+)?)\s*[x*×]\s*(.+)$/i.exec(s);
  if (m) return { q: numero(m[1]), text: m[2].trim() };
  m = /^(.+?)\s+[x*×]\s*(\d+(?:[.,]\d+)?)$/i.exec(s) || /^(.+?)\s*[*×]\s*(\d+(?:[.,]\d+)?)$/i.exec(s);
  if (m) return { q: numero(m[2]), text: m[1].trim() };
  return { q: 0, text: s };
}
function cercaProductes(q0) {
  const q = separaQ(q0).text;
  if (!q) return [];
  const p = pla(q);
  const exactes = D.productes.filter((x) => pla(x.ref) === p);
  const resta = D.productes.filter((x) => !exactes.includes(x) && (pla(x.ref).startsWith(p) || coincideix(q, x.ref, x.nom)));
  resta.sort((a, b) => (pla(b.ref).startsWith(p) - pla(a.ref).startsWith(p)) || String(a.ref).localeCompare(String(b.ref), undefined, { numeric: true }));
  return [...exactes, ...resta].slice(0, 14);
}
function afegeixProducte(p) {
  const q = separaQ($('ed-prod-cerca').value).q || numero($('ed-prod-q').value) || 1;
  const ja = doc.linies.findIndex((l) => l.prodId === p.id && +l.preu === +p.preu && !+l.dte);
  let idx;
  if (ja >= 0) { doc.linies[ja].q = Math.round((+doc.linies[ja].q + q) * 1000) / 1000; idx = ja; }
  else { doc.linies.push({ prodId: p.id, ref: p.ref || '', desc: p.nom + (p.unitat ? ` (${p.unitat})` : ''), q, preu: +p.preu || 0, dte: 0, iva: +p.iva || 0 }); idx = doc.linies.length - 1; }
  $('ed-prod-cerca').value = ''; $('ed-prod-q').value = '1';
  marca(); pintaLinies(idx); pintaTotals();
  $('ed-prod-cerca').focus();
}
function liniaLliure(text0 = '') {
  const e = emissor(doc.emissorId);
  const { q: q2, text } = separaQ(text0);
  doc.linies.push({ ref: '', desc: text, q: q2 || numero($('ed-prod-q').value) || 1, preu: 0, dte: 0, iva: e?.ivaDefecte ?? 21 });
  $('ed-prod-cerca').value = ''; $('ed-prod-q').value = '1';
  marca(); pintaLinies(doc.linies.length - 1); pintaTotals();
  const f = $('ed-files').querySelector(`[data-i="${doc.linies.length - 1}"]`);
  (text ? f?.querySelector('[data-k=preu]') : f?.querySelector('[data-k=desc]'))?.focus();
}

// ================= desar i emetre =================
function refrescaFotos() {
  if (doc.estat !== 'esborrany') return;
  doc.emissor = fotoEmissor(emissor(doc.emissorId)) || doc.emissor;
  const c = clientDe(doc.clientId); if (c) doc.client = fotoClient(c);
}
async function desaDoc({ silenci = false } = {}) {
  refrescaFotos();
  doc.modificat = Date.now();
  const i = D.documents.findIndex((d) => d.id === doc.id);
  const copia = JSON.parse(JSON.stringify(doc));
  if (i >= 0) D.documents[i] = copia; else D.documents.push(copia);
  await desa(); brut = false;
  if (!silenci) avis(doc.estat === 'esborrany' ? T_('Esborrany desat.') : T_('Desat.'));
}
function valida() {
  if (!emissor(doc.emissorId)) return T_('Tria l\'emissor.');
  if (!doc.client?.nom) return T_('Tria el client.');
  if (!doc.data) return T_('Posa la data.');
  if (!doc.linies.length) return T_('Afegeix almenys una línia.');
  if (doc.linies.some((l) => !String(l.desc || '').trim())) return T_('Hi ha alguna línia sense descripció.');
  if (doc.tipus === 'factura' && doc.linies.some((l) => +l.q === 0)) return T_('Hi ha alguna línia amb quantitat 0.');
  if (doc.tipus === 'factura' && totals(doc).total < 0) return T_('El total és negatiu: per tornar diners fes una factura rectificativa.');
  if (doc.tipus === 'rectificativa' && !String(doc.rectificaA || '').trim()) return T_('Indica quina factura rectifica.');
  return '';
}
async function emet() {
  const err = valida();
  if (err) { avis(err, 4500); return; }
  if (doc.tipus !== 'pressupost' && !doc.client.nif
    && !(await confirma(T_('Client sense NIF'), T_('A les factures completes hi ha de constar el NIF del client. Vols emetre-la igualment?'), T_('Continua')))) return;
  const any = +doc.data.slice(0, 4);
  const { numero: previst } = seguentNumero(doc.emissorId, doc.tipus, any);
  // les factures han d'anar per ordre de data: avisem si n'hi ha una de posterior ja emesa
  if (doc.tipus !== 'pressupost') {
    const posterior = D.documents.find((d) => d.id !== doc.id && d.emissorId === doc.emissorId && d.tipus === doc.tipus && d.estat !== 'esborrany' && d.any === any && d.data > doc.data);
    if (posterior && !(await confirma(T_('Data anterior'), T_('Ja hi ha la {t} {n} del {d}, que és posterior. Les factures haurien d\'anar per ordre de data. Vols continuar igualment?', { t: NOMS_TIPUS()[doc.tipus].toLowerCase(), n: esc(posterior.numero), d: dataDia(posterior.data) }), T_('Continua')))) return;
  }
  const ok = await confirma(doc.tipus === 'pressupost' ? T_('Fer el pressupost') : T_('Emetre la factura'),
    T_('Tindrà el número <b>{n}</b> i ja no es podrà canviar. Total: <b>{t}</b>.', { n: esc(previst), t: euros(eur(totals(doc).total)) }), doc.tipus === 'pressupost' ? T_('Fes-lo') : T_('Emet-la'));
  if (!ok) return;
  refrescaFotos();
  assignaNumero(doc);
  doc.estat = 'emesa';
  try { await VF.registraAlta(doc); } catch (e) { console.error('VeriFactu', e); }
  if (doc.deP) { const p = document_(doc.deP); if (p) p.estat = 'acceptat'; }
  await desaDoc({ silenci: true });
  pinta();
  if (doc.vf) {
    VF.enviaPendents(window.__versio).then((r) => {
      if (r.errors || r.missatge) avis(T_("VeriFactu: no s'ha pogut enviar a l'AEAT ({e}). Es tornarà a provar.", { e: r.missatge }), 7000);
      else if (r.enviats) avis(T_("VeriFactu: enviada a l'AEAT."), 3500);
    });
  }
  await despresDEmetre();
}
async function despresDEmetre() {
  progres.obre(T_('Fent el PDF…'));
  let pdf; let on = null;
  try {
    pdf = await pdfDe(doc);
    if (ESC && window.__prefs?.().desaAuto !== false) on = await desaAuto(`${CARPETES()[doc.tipus]}/${doc.any}`, nomPdf(doc), pdf);
  } catch (e) { console.error(e); } finally { progres.tanca(); }
  const html = `<div class="emes-ok"><p>${esc(doc.tipus === 'pressupost' ? T_('Pressupost fet') : T_('Factura emesa'))}</p><div class="gran-num">${esc(doc.numero)}</div>
    <p><b>${esc(doc.client?.nom || '')}</b> · ${euros(eur(totals(doc).total))}</p>${on ? `<p class="suau petit">${esc(T_('PDF desat a:'))}<br><span class="ruta">${esc(on)}</span></p>` : ''}</div>`;
  const acc = [{ text: T_('Nova factura'), valor: 'nova' }];
  if (pdf) { acc.push({ text: ESC ? T_('Obre el PDF') : T_('Mira el PDF'), valor: 'pdf' }); acc.push({ text: T_('Envia-la'), valor: 'envia', primari: true }); }
  const v = await dialeg({ titol: T_('Fet!'), html, accions: acc });
  if (v === 'nova') { nou('factura'); return; }
  if (v === 'pdf') { if (ESC && on) obreAmbSistema(pdf, nomPdf(doc)); else mostraPdf(pdf); }
  if (v === 'envia') envia(pdf);
}

async function previa() {
  const err = !doc.linies.length ? T_('Afegeix almenys una línia.') : '';
  if (err) { avis(err); return; }
  progres.obre(T_('Fent el PDF…'));
  try { const d = perPdf(doc); if (doc.estat === 'esborrany') d.numero = T_('ESBORRANY'); const pdf = await generaPdf(d); progres.tanca(); mostraPdf(pdf, doc.estat === 'esborrany'); } catch (e) { progres.tanca(); console.error(e); avis(T_("No s'ha pogut fer el PDF: {e}", { e: e.message }), 6000); }
}
function mostraPdf(pdf, esborrany = false) {
  Visor.mostra(pdf, nomPdf(doc), esborrany ? null : () => desaFitxer(pdf, nomPdf(doc), 'application/pdf', CARPETES()[doc.tipus]));
}
/** PDF d'un document: l'original si és una factura importada de l'app antiga (és la que es va lliurar); si no, el que fa l'app. */
export async function pdfDe(d, { nou = false } = {}) {
  if (d.pdfOriginal && !nou) return deB64(d.pdfOriginal);
  return generaPdf(perPdf(d));
}
async function pdfDoc() {
  progres.obre(T_('Fent el PDF…'));
  try { const pdf = await pdfDe(doc); progres.tanca(); return pdf; } catch (e) { progres.tanca(); avis(T_("No s'ha pogut fer el PDF: {e}", { e: e.message }), 6000); return null; }
}
async function envia(pdf = null) {
  pdf ||= await pdfDoc(); if (!pdf) return;
  const r = await Correu.envia(doc, pdf);
  if (r) {
    doc.enviat = [...(doc.enviat || []), { a: r.a || '', t: Date.now(), via: r.via }];
    const o = document_(doc.id); if (o) o.enviat = doc.enviat;
    await desa();
  }
}

// ================= menú d'accions =================
function tancaMenus() { document.querySelectorAll('.menu-flotant').forEach((m) => m.remove()); }
export function menu(boto, d, { desdeLlista = false, enCanvi } = {}) {
  tancaMenus();
  const m = document.createElement('div'); m.className = 'menu-flotant';
  const it = [];
  const esF = d.tipus !== 'pressupost';
  if (desdeLlista) it.push(['obre', 'i-llapis', d.estat === 'esborrany' ? T_('Edita') : T_('Obre')]);
  if (d.estat !== 'esborrany') {
    it.push(['pdf', 'i-ull', d.pdfOriginal ? T_('Mira el PDF original') : T_('Mira el PDF')]);
    if (d.pdfOriginal) it.push(['pdfnou', 'i-ull', T_('Mira-la amb el disseny nou')]);
    it.push(['desa', 'i-baixa', T_('Desa el PDF')]); it.push(['envia', 'i-envia', T_('Envia per correu')]);
  }
  if (esF && esVencuda(d)) it.push(['recorda', 'i-rellotge', T_('Envia un recordatori de pagament')]);
  if (esF && d.estat === 'emesa') it.push(['cobrada', 'i-check', T_('Marca com a cobrada')]);
  if (esF && d.estat === 'cobrada') it.push(['pendent', 'i-desfes', T_('Torna a pendent de cobrar')]);
  if (!esF && d.estat === 'emesa') it.push(['factura', 'i-full', T_('Converteix en factura')]);
  if (!esF && d.estat === 'emesa') it.push(['rebutjat', 'i-tanca', T_('Marca com a rebutjat')]);
  it.push(['-']);
  it.push(['duplica', 'i-copia', T_('Duplica')]);
  if (d.tipus === 'factura' && d.estat !== 'anullada') it.push(['recurrent', 'i-actualitza', d.recurrent?.actiu ? T_('Factura recurrent: canvia-la') : T_('Repeteix-la cada mes, trimestre o any')]);
  if (d.tipus === 'factura' && ['emesa', 'cobrada'].includes(d.estat)) it.push(['rectifica', 'i-rectifica', T_('Fes una rectificativa')]);
  if (esF && d.estat === 'emesa') it.push(['anulla', 'i-tanca', T_('Anul·la')]);
  if (d.estat === 'esborrany' || (esUltim(d) && !d.vf)) it.push(['elimina', 'i-paperera', T_('Elimina'), 'perill']);
  m.innerHTML = it.map(([k, ic, t, cls]) => (k === '-' ? '<hr>' : `<button type="button" data-a="${k}" class="${cls || ''}"><svg class="ic"><use href="#${ic}"/></svg>${esc(t)}</button>`)).join('');
  document.body.appendChild(m);
  const r = boto.getBoundingClientRect();
  m.style.top = Math.min(r.bottom + 4, window.innerHeight - m.offsetHeight - 8) + 'px';
  m.style.left = Math.max(8, Math.min(r.right - m.offsetWidth, window.innerWidth - m.offsetWidth - 8)) + 'px';
  m.querySelectorAll('[data-a]').forEach((b) => { b.onclick = async () => { tancaMenus(); await accio(b.dataset.a, d); enCanvi?.(); }; });
}
function esUltim(d) {
  if (d.estat === 'esborrany') return true;
  const ult = D.documents.filter((x) => x.emissorId === d.emissorId && x.tipus === d.tipus && x.any === d.any && x.estat !== 'esborrany').reduce((m, x) => Math.max(m, x.num), 0);
  return d.num === ult;
}
async function accio(a, d0) {
  const d = document_(d0.id) || d0;
  const esObert = doc && doc.id === d.id && !$('v-editor').hidden;
  const actualitza = async () => { await desa(); if (esObert) { doc = JSON.parse(JSON.stringify(d)); pinta(); } };
  if (a === 'obre') return obre(d.id);
  if (a === 'pdf' || a === 'pdfnou' || a === 'desa' || a === 'envia' || a === 'recorda') {
    progres.obre(T_('Fent el PDF…'));
    let pdf; try { pdf = await pdfDe(d, { nou: a === 'pdfnou' }); } catch (e) { avis(e.message); return; } finally { progres.tanca(); }
    const sub = CARPETES()[d.tipus];
    if (a === 'pdfnou') return Visor.mostra(pdf, nomPdf(d), null);
    if (a === 'recorda') {
      const r = await Correu.envia(d, pdf, { recordatori: true });
      if (r) { d.recordatoris = [...(d.recordatoris || []), { a: r.a || '', t: Date.now() }]; await actualitza(); }
      return;
    }
    if (a === 'pdf') return Visor.mostra(pdf, nomPdf(d), () => desaFitxer(pdf, nomPdf(d), 'application/pdf', sub));
    if (a === 'desa') { const on = await desaFitxer(pdf, nomPdf(d), 'application/pdf', sub); if (on && ESC) avis(T_('Desat.')); return; }
    const r = await Correu.envia(d, pdf);
    if (r) { d.enviat = [...(d.enviat || []), { a: r.a || '', t: Date.now(), via: r.via }]; await actualitza(); }
    return;
  }
  if (a === 'cobrada') {
    const v = await dialeg({ titol: T_('Marca com a cobrada'), html: `<label class="camp"><span>${T_('Data de cobrament')}</span><input type="date" id="dc" value="${avui()}"></label>`,
      accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('Cobrada'), valor: 'ok', primari: true }], valida: (x, cos) => { d._dc = cos.querySelector('#dc').value || avui(); return true; } });
    if (v !== 'ok') return;
    d.estat = 'cobrada'; d.cobrada = d._dc; delete d._dc; await actualitza(); avis(T_('Marcada com a cobrada.')); return;
  }
  if (a === 'pendent') { d.estat = 'emesa'; d.cobrada = ''; await actualitza(); return; }
  if (a === 'rebutjat') { d.estat = 'anullada'; await actualitza(); return; }
  if (a === 'anulla') {
    if (!(await confirma(T_('Anul·la la factura'), T_('La factura {n} quedarà anul·lada (es conserva per no deixar forats a la numeració). Si ja l\'havies enviada al client, el correcte és fer una rectificativa.', { n: esc(d.numero) }), T_('Anul·la'), true))) return;
    d.estat = 'anullada';
    if (d.vf) { try { await VF.registraAnulacio(d); VF.enviaPendents(window.__versio); } catch (e) { console.error('VeriFactu', e); } }
    await actualitza(); return;
  }
  if (a === 'recurrent') { await configuraRecurrent(d); await actualitza(); return; }
  if (a === 'elimina') {
    const txt = d.estat === 'esborrany' ? T_('Segur que vols eliminar aquest esborrany?') : T_('És el darrer número ({n}): si l\'elimines, el pròxim document tornarà a fer servir aquest número. Segur?', { n: esc(d.numero) });
    if (!(await confirma(T_('Elimina'), txt, T_('Elimina'), true))) return;
    D.documents = D.documents.filter((x) => x.id !== d.id);
    if (d.estat !== 'esborrany') { const k = `${d.emissorId}|${d.tipus}|${d.any}`; if (D.comptadors[k] >= d.num) D.comptadors[k] = d.num - 1; }
    await desa(); avis(T_('Eliminat.'));
    if (esObert) { brut = false; vista('docs', { forca: true }); }
    return;
  }
  const base = { emissorId: d.emissorId, emissor: fotoEmissor(emissor(d.emissorId)) || d.emissor, clientId: d.clientId, client: fotoClient(clientDe(d.clientId)) || d.client,
    concepte: d.concepte, pagament: d.pagament, idioma: d.idioma, irpf: d.irpf, notes: d.notes, linies: JSON.parse(JSON.stringify(d.linies)) };
  const e = emissor(d.emissorId);
  const venc = e?.diesVenciment ? avuiMes(e.diesVenciment) : '';
  if (a === 'duplica') { nouAmb({ ...base, tipus: d.tipus, venciment: venc }); return; }
  if (a === 'factura') { nouAmb({ ...base, tipus: 'factura', venciment: venc, deP: d.id, concepte: d.concepte }); return; }
  if (a === 'rectifica') {
    nouAmb({ ...base, tipus: 'rectificativa', rectificaA: d.numero, concepte: T_('Rectificació de la factura {n}', { n: d.numero }), venciment: '',
      linies: base.linies.map((l) => ({ ...l, q: -(+l.q || 0) })), motiu: '' });
  }
}
async function nouAmb(ext) {
  if (!(await guardaEditor())) return;
  doc = nouDocument(ext); brut = true; desbloquejat = false;
  pinta(); vista('editor', { forca: true });
}

// ================= sortir sense perdre canvis =================
async function guardaEditor() {
  if (!brut || !doc) return true;
  const v = await dialeg({ titol: T_('Hi ha canvis sense desar'), html: `<p>${esc(T_('Vols desar-los abans de sortir?'))}</p>`,
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('No els desis'), valor: 'no' }, { text: T_('Desa'), valor: 'si', primari: true }] });
  if (v === 'si') { await desaDoc(); return true; }
  if (v === 'no') { brut = false; return true; }
  return false;
}
export const hiHaCanvis = () => brut && !$('v-editor').hidden;
export const desaSiCal = async () => { if (hiHaCanvis()) await desaDoc({ silenci: true }); };

// ================= lligams =================
export function lliga() {
  posaGuarda(guardaEditor);
  Visor.lliga();
  $('ed-enrere').onclick = () => vista('docs');
  $('ed-tipus').onchange = (e) => { doc.tipus = e.target.value; if (doc.tipus === 'pressupost') doc.irpf = doc.irpf || 0; marca(); pinta(); };
  $('ed-emissor').onchange = (e) => { doc.emissorId = e.target.value; doc.emissor = fotoEmissor(emissor(doc.emissorId)); marca(); };
  $('ed-data').onchange = (e) => { doc.data = e.target.value; marca(); };
  $('ed-venciment').onchange = (e) => { doc.venciment = e.target.value; marca(); };
  document.querySelectorAll('#ed-venc-rapid [data-d]').forEach((b) => { b.onclick = () => { doc.venciment = +b.dataset.d ? avuiMes(b.dataset.d, doc.data || avui()) : doc.data; $('ed-venciment').value = doc.venciment; marca(); }; });
  $('ed-pagament').onchange = (e) => { doc.pagament = e.target.value; marca(); };
  $('ed-concepte').oninput = (e) => { doc.concepte = e.target.value; marca(); };
  $('ed-idioma').onchange = (e) => { doc.idioma = e.target.value; marca(); };
  $('ed-irpf').oninput = (e) => { doc.irpf = numero(e.target.value); marca(); pintaTotals(); };
  $('ed-notes').oninput = (e) => { doc.notes = e.target.value; marca(); };
  $('ed-rectifica').oninput = (e) => { doc.rectificaA = e.target.value.trim(); marca(); };
  $('ed-motiu').oninput = (e) => { doc.motiu = e.target.value; marca(); };

  suggeridor($('ed-client-cerca'), $('ed-client-sug'), {
    cerca: cercaClients,
    html: (c) => `<span class="s-txt"><b>${esc(c.nom)}</b></span><span class="s-dreta">${esc([c.nif, c.poblacio].filter(Boolean).join(' · '))}</span>`,
    tria: (c) => { posaClient(c); setTimeout(() => $('ed-prod-cerca').focus(), 30); },
    extra: (q) => (q ? [{ text: T_('+ Client nou: «{n}»', { n: q }), fes: async () => { const c = await editaClient(null, { nom: q }); if (c) { posaClient(c); $('ed-prod-cerca').focus(); } } }] : []),
  });
  $('ed-client-nou').onclick = async () => { const c = await editaClient(null, { nom: $('ed-client-cerca').value.trim() }); if (c) posaClient(c); };

  suggeridor($('ed-prod-cerca'), $('ed-prod-sug'), {
    cerca: cercaProductes,
    html: (p) => `<span class="s-ref">${esc(p.ref || '·')}</span><span class="s-txt">${esc(p.nom)}</span><span class="s-dreta">${euros(p.preu)} · ${esc(perc(p.iva))}%</span>`,
    tria: afegeixProducte,
    extra: (q) => (q ? [
      { text: T_('+ Línia lliure: «{n}»', { n: separaQ(q).text }), fes: () => liniaLliure(q) },
      { text: T_('+ Desa «{n}» com a producte nou', { n: separaQ(q).text }), fes: async () => { const p = await editaProducte(null, { nom: separaQ(q).text }); if (p) afegeixProducte(p); } },
    ] : []),
  });
  $('ed-prod-q').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); $('ed-prod-cerca').focus(); } };
  $('ed-prod-q').onfocus = (e) => e.target.select();
  $('ed-linia-lliure').onclick = () => liniaLliure();

  $('ed-desa').onclick = () => desaDoc();
  $('ed-emet').onclick = emet;
  $('ed-previa').onclick = previa;
  $('ed-pdf').onclick = async () => { const pdf = await pdfDoc(); if (pdf) mostraPdf(pdf); };
  $('ed-envia').onclick = () => envia();
  $('ed-menu').onclick = (e) => { e.stopPropagation(); menu(e.currentTarget, doc); };
  $('ed-desbloqueja').onclick = async () => {
    if (!(await confirma(T_('Corregir una factura emesa'), T_('Si ja l\'has enviada al client, el correcte és fer una rectificativa. Corregeix-la només si és un error que encara no ha vist ningú. El número no canviarà.'), T_('Corregeix-la')))) return;
    desbloquejat = true; pinta();
  };
  document.addEventListener('click', (e) => { if (!e.target.closest('.menu-flotant')) tancaMenus(); });
  window.addEventListener('scroll', tancaMenus, { passive: true });
  document.addEventListener('keydown', (e) => {
    if ($('v-editor').hidden || document.querySelector('dialog[open]')) return;
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 's') { e.preventDefault(); if (!$('ed-desa').hidden) desaDoc(); }
    else if ((e.ctrlKey || e.metaKey) && k === 'p') { e.preventDefault(); previa(); }
    else if ((e.ctrlKey || e.metaKey) && k === 'enter') { e.preventDefault(); if (!$('ed-emet').hidden) emet(); }
  });
}
export const docObert = () => doc;

// ================= factures recurrents =================
export const NOMS_CADA = () => ({ mes: T_('Cada mes'), trimestre: T_('Cada trimestre'), any: T_('Cada any') });
export function sumaPeriode(iso, cada) {
  const [y, m, d] = iso.split('-').map(Number);
  const mesos = cada === 'any' ? 12 : cada === 'trimestre' ? 3 : 1;
  const x = new Date(y, m - 1 + mesos, 1);
  const dia = Math.min(d, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate());
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}
async function configuraRecurrent(d) {
  const r = d.recurrent || { actiu: true, cada: 'mes', proxima: sumaPeriode(d.data || avui(), 'mes') };
  const N = NOMS_CADA();
  const html = `<p class="suau petit">${esc(T_("L'app prepararà sola una còpia d'aquesta factura (com a esborrany, amb la data nova) quan arribi el dia. Només caldrà revisar-la i emetre-la."))}</p>
    <div class="dues"><label class="camp"><span>${T_('Cada quan')}</span><select id="rc-cada">${Object.entries(N).map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('')}</select></label>
    <label class="camp"><span>${T_('Pròxima factura')}</span><input type="date" id="rc-data" value="${esc(r.proxima)}"></label></div>`;
  const acc = [{ text: T_('Cancel·la'), valor: null }, { text: T_('Desa'), valor: 'ok', primari: true }];
  if (d.recurrent?.actiu) acc.unshift({ text: T_('Deixa de repetir-la'), valor: 'treu', perill: true });
  let nouR = null;
  const v = await dialeg({
    titol: T_('Factura recurrent'), html, accions: acc,
    enObrir: (cos) => { const c = cos.querySelector('#rc-cada'); c.value = r.cada; c.onchange = () => { cos.querySelector('#rc-data').value = sumaPeriode(d.data || avui(), c.value); }; },
    valida: (x, cos) => { nouR = { actiu: true, cada: cos.querySelector('#rc-cada').value, proxima: cos.querySelector('#rc-data').value || sumaPeriode(avui(), 'mes') }; return true; },
  });
  if (v === 'treu') { delete d.recurrent; avis(T_('Ja no es repetirà.')); }
  if (v === 'ok' && nouR) { d.recurrent = nouR; avis(T_('Es repetirà: {c}. Pròxima: {d}.', { c: N[nouR.cada].toLowerCase(), d: dataDia(nouR.proxima) })); }
}
/** Crea els esborranys de les factures recurrents que toquen. Retorna quants n'ha fet. */
export async function preparaRecurrents() {
  let n = 0; const hui = avui();
  for (const d of [...D.documents]) {
    const r = d.recurrent; if (!r?.actiu || !r.proxima) continue;
    let guard = 0;
    while (r.proxima <= hui && guard++ < 24) {
      const e = emissor(d.emissorId);
      const c = clientDe(d.clientId);
      D.documents.push(nouDocument({
        tipus: 'factura', emissorId: d.emissorId, emissor: fotoEmissor(e) || d.emissor, clientId: d.clientId, client: fotoClient(c) || d.client,
        concepte: d.concepte, pagament: d.pagament, idioma: d.idioma, irpf: d.irpf, notes: d.notes, linies: JSON.parse(JSON.stringify(d.linies)),
        data: r.proxima, venciment: e?.diesVenciment ? avuiMes(e.diesVenciment, r.proxima) : '', deRecurrent: d.id,
      }));
      r.proxima = sumaPeriode(r.proxima, r.cada); n++;
    }
  }
  if (n) await desa();
  return n;
}
export const menuAccio = (a, d) => accio(a, d);
