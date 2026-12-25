// Xoriguer Facturació — arrencada, Inici, Documents, Opcions, còpies de seguretat i actualitzacions.
import { $, T_, esc, avis, llegeix, desa as desaPref, dialeg, confirma, progres, euros, dataDia, nomNet } from './util.js';
import { D, carrega, desa, enCanvi, avui, desaAra } from './dades.js';
import { totals, eur, perc } from './calcul.js';
import { ESC, NATIU, PLATAFORMA, P, obreExtern, triaFitxers, desaFitxer, desaVarios, desaSecret, llegeixSecret } from './plataforma.js';
import { generaPdf, nomPdf } from './genera.js';
import * as Nav from './nav.js';
import * as Fitxes from './fitxes.js';
import * as Editor from './editor.js';
import { estatDe, esVencuda, NOMS_TIPUS, CARPETES, perPdf } from './editor.js';
import * as Imp from './importa.js';
import * as Resum from './resum.js';
import { PLANTILLES, VARIABLES, SERVEIS, smtpConfig } from './correu.js';
import { carregaExemple } from './exemple.js';
import { GUIA } from './guia.js';
import * as VF from './verifactu.js';
import * as MS from './microsoft.js';
import { textPrimeraPagina } from './visor.js';
import { b64 } from './plataforma.js';

export const VERSIO = '1.2.1';
const URL_VERSIONS = 'https://xoriguer.dev/versions/facturacio/versio.json';
const WEB = 'https://xoriguer.dev/xoriguer-facturacio/';

const PREFS = { desaAuto: true, assumpte: '', cos: '' };
const prefs = () => ({ ...PREFS, ...llegeix('prefs', {}) });
const desaPrefs = (c) => desaPref('prefs', { ...llegeix('prefs', {}), ...c });
window.__prefs = prefs;
window.__versio = '1.1.0';

// ---------- idioma ----------
function aplicaIdioma() {
  const l = window.I18N.posa(llegeix('idioma', ''));
  document.documentElement.lang = l;
  window.I18N.tradueix(document.body);
  $('marca-sub').textContent = T_('FACTURACIÓ');
}

// ---------- períodes ----------
const pad = (n) => String(n).padStart(2, '0');
const trimestreDe = (iso) => Math.floor((+iso.slice(5, 7) - 1) / 3) + 1;
function rangPeriode(k) {
  const ara = new Date(); const y = ara.getFullYear(); const m = ara.getMonth() + 1;
  if (!k || k === 'tot') return ['0000-00-00', '9999-99-99'];
  if (k === 'mes') return [`${y}-${pad(m)}-01`, `${y}-${pad(m)}-31`];
  if (k === 'mes-1') { const d = new Date(y, m - 2, 1); return [`${d.getFullYear()}-${pad(d.getMonth() + 1)}-01`, `${d.getFullYear()}-${pad(d.getMonth() + 1)}-31`]; }
  let r = /^any-(\d{4})$/.exec(k); if (r) return [`${r[1]}-01-01`, `${r[1]}-12-31`];
  r = /^t(\d)-(\d{4})$/.exec(k); if (r) { const t = +r[1]; return [`${r[2]}-${pad(t * 3 - 2)}-01`, `${r[2]}-${pad(t * 3)}-31`]; }
  return ['0000-00-00', '9999-99-99'];
}
function nomPeriode(k) {
  if (!k || k === 'tot') return T_('Totes les dates');
  if (k === 'mes') return T_('Aquest mes'); if (k === 'mes-1') return T_('Mes passat');
  let r = /^any-(\d{4})$/.exec(k); if (r) return T_('Any {a}', { a: r[1] });
  r = /^t(\d)-(\d{4})$/.exec(k);
  if (r) {
    const t = +r[1]; const l = window.I18N.llengua;
    if (l === 'en') return `Q${t} ${r[2]}`;
    const ord = { ca: ['1r', '2n', '3r', '4t'], es: ['1.er', '2.º', '3.er', '4.º'], fr: ['1er', '2e', '3e', '4e'] }[l] || ['1r', '2n', '3r', '4t'];
    return `${ord[t - 1]} ${T_('trimestre')} ${r[2]}`;
  }
  return k;
}
function periodesDisponibles() {
  const ara = new Date(); const y = ara.getFullYear(); const t = trimestreDe(avui());
  const anys = new Set([y, ...D.documents.map((d) => +String(d.data).slice(0, 4)).filter(Boolean)]);
  const out = ['tot', 'mes', 'mes-1'];
  for (let i = 0; i < 6; i++) { let tt = t - i, yy = y; while (tt <= 0) { tt += 4; yy--; } out.push(`t${tt}-${yy}`); }
  for (const a of [...anys].sort((a2, b) => b - a2)) out.push(`any-${a}`);
  return out;
}
const dinsPeriode = (d, k) => { const [a, b] = rangPeriode(k); return d.data >= a && d.data <= b; };
const compta = (d) => d.tipus !== 'pressupost' && ['emesa', 'cobrada'].includes(d.estat);

// ================= INICI =================
function pintaAvisos() {
  const av = [];
  const rec = D.documents.filter((d) => d.deRecurrent && d.estat === 'esborrany');
  if (rec.length) av.push(`<div class="avis-box"><b>${esc(T_('Factures recurrents a punt: {n}', { n: rec.length }))}</b> · ${esc(T_("Són esborranys: revisa-les i emet-les."))} <button class="discret" data-av="rec">${esc(T_('Mira-les'))}</button></div>`);
  const vfErr = VF.pendents().filter((r) => r.estat === 'error');
  if (vfErr.length) av.push(`<div class="avis-box"><b>VeriFactu</b> · ${esc(T_("{n} registres no s'han pogut enviar a l'AEAT.", { n: vfErr.length }))} <span class="suau">${esc(vfErr[0].resposta || '')}</span> <button class="discret" data-av="vf">${esc(T_('Torna-ho a provar'))}</button></div>`);
  const venc = D.documents.filter(esVencuda).sort((a, b) => a.venciment.localeCompare(b.venciment));
  if (venc.length) {
    av.push(`<section class="targeta"><div class="fila-titol"><h2><svg class="ic"><use href="#i-rellotge"/></svg> ${esc(T_('Factures vençudes'))}</h2></div><ul class="llista-venc">${venc.slice(0, 6).map((d) => {
      const darrer = (d.recordatoris || []).slice(-1)[0];
      return `<li><div><b>${esc(d.numero)}</b> · ${esc(d.client?.nom || '')}<small>${esc(T_('Vençuda el {d}', { d: dataDia(d.venciment) }))}${darrer ? ' · ' + esc(T_('recordatori enviat el {d}', { d: dataDia(darrer.t) })) : ''}</small></div>
        <b>${euros(eur(totals(d).total))}</b><button data-recorda="${esc(d.id)}"><svg class="ic"><use href="#i-envia"/></svg> <span class="amaga-mobil">${esc(T_('Recorda-ho'))}</span></button><button class="discret" data-cobra="${esc(d.id)}" title="${esc(T_('Marca com a cobrada'))}"><svg class="ic"><use href="#i-check"/></svg></button></li>`;
    }).join('')}</ul></section>`);
  }
  const box = $('avisos-inici');
  box.innerHTML = av.join('');
  box.querySelector('[data-av=rec]')?.addEventListener('click', () => { Object.assign(F, { tipus: 'factures', estat: 'esborrany', periode: 'tot', q: '' }); Nav.vista('docs'); });
  box.querySelector('[data-av=vf]')?.addEventListener('click', async () => { const r = await VF.enviaPendents(VERSIO); avis(r.missatge || T_('Enviats: {n}', { n: r.enviats }), 6000); pintaInici(); });
  box.querySelectorAll('[data-recorda]').forEach((b) => { b.onclick = (e) => { const d = D.documents.find((x) => x.id === b.dataset.recorda); Editor.menuAccio('recorda', d).then(pintaInici); void e; }; });
  box.querySelectorAll('[data-cobra]').forEach((b) => { b.onclick = () => { const d = D.documents.find((x) => x.id === b.dataset.cobra); Editor.menuAccio('cobrada', d).then(pintaInici); }; });
}
function pintaInici() {
  $('benvinguda').hidden = D.emissors.length > 0;
  pintaAvisos();
  const fs = D.documents.filter(compta);
  const suma = (ll) => ll.reduce((s, d) => s + totals(d).total, 0);
  const y = new Date().getFullYear(); const t = trimestreDe(avui());
  const mes = fs.filter((d) => dinsPeriode(d, 'mes')); const tri = fs.filter((d) => dinsPeriode(d, `t${t}-${y}`)); const any = fs.filter((d) => dinsPeriode(d, `any-${y}`));
  const pend = fs.filter((d) => d.estat === 'emesa'); const venc = pend.filter(esVencuda);
  const press = D.documents.filter((d) => d.tipus === 'pressupost' && d.estat === 'emesa');
  const tile = (cls, k, titol, imp, sub) => `<button class="xifra ${cls}" data-filtre="${k}"><small>${esc(titol)}</small><b>${euros(eur(imp))}</b><span class="sub">${esc(sub)}</span></button>`;
  $('xifres').innerHTML = [
    tile('', 'mes', T_('Aquest mes'), suma(mes), T_('{n} factures', { n: mes.length })),
    tile('', `t${t}-${y}`, nomPeriode(`t${t}-${y}`), suma(tri), T_('{n} factures', { n: tri.length })),
    tile('', `any-${y}`, T_('Any {a}', { a: y }), suma(any), T_('{n} factures', { n: any.length })),
    tile(venc.length ? 'alerta' : pend.length ? '' : 'ok', 'pendent', T_('Pendent de cobrar'), suma(pend), venc.length ? T_('{n} vençudes', { n: venc.length }) : T_('{n} factures', { n: pend.length })),
    press.length ? tile('', 'pressupost', T_('Pressupostos oberts'), suma(press), T_('{n} pressupostos', { n: press.length })) : '',
  ].join('');
  $('xifres').querySelectorAll('[data-filtre]').forEach((b) => {
    b.onclick = () => {
      const k = b.dataset.filtre;
      if (k === 'pendent') Object.assign(F, { tipus: 'factures', estat: 'pendent', periode: 'tot' });
      else if (k === 'pressupost') Object.assign(F, { tipus: 'pressupost', estat: '', periode: 'tot' });
      else Object.assign(F, { tipus: 'factures', estat: '', periode: k });
      Nav.vista('docs');
    };
  });
  // IVA del trimestre
  const sel = $('sel-trimestre');
  const opts = periodesDisponibles().filter((k) => /^t\d/.test(k));
  if (!sel.options.length || sel.dataset.l !== window.I18N.llengua) { sel.innerHTML = opts.map((k) => `<option value="${k}">${esc(nomPeriode(k))}</option>`).join(''); sel.dataset.l = window.I18N.llengua; }
  pintaIvaTrimestre();
  // darrers
  const darrers = [...D.documents].sort((a, b) => (b.modificat || 0) - (a.modificat || 0)).slice(0, 6);
  pintaLlista($('darrers'), darrers);
  if (!darrers.length) $('darrers').innerHTML = `<li class="buit suau" style="display:block;cursor:default">${esc(T_('Encara no hi ha cap document.'))}</li>`;
}
function pintaIvaTrimestre() {
  const k = $('sel-trimestre').value; if (!k) return;
  const fs = D.documents.filter((d) => compta(d) && dinsPeriode(d, k));
  const g = new Map(); let irpf = 0, base = 0, total = 0;
  for (const d of fs) { const t = totals(d); base += t.base; total += t.total; irpf += t.irpf; for (const x of t.ivas) { const a = g.get(x.tipus) || { base: 0, quota: 0 }; a.base += x.base; a.quota += x.quota; g.set(x.tipus, a); } }
  const files = [...g.entries()].sort((a, b) => b[0] - a[0]);
  const quota = files.reduce((s, [, x]) => s + x.quota, 0);
  $('iva-trimestre').innerHTML = !fs.length ? `<p class="suau">${esc(T_('Cap factura emesa en aquest trimestre.'))}</p>`
    : `<table class="taula-iva"><tr><th>${esc(T_('Tipus'))}</th><th>${esc(T_('Base imposable'))}</th><th>${esc(T_('IVA repercutit'))}</th></tr>
      ${files.map(([ti, x]) => `<tr><td>${ti ? perc(ti) + ' %' : esc(T_('Exempt'))}</td><td>${euros(eur(x.base))}</td><td>${euros(eur(x.quota))}</td></tr>`).join('')}
      <tr class="tot"><td>${esc(T_('Total'))}</td><td>${euros(eur(base))}</td><td>${euros(eur(quota))}</td></tr></table>
      <p class="suau petit">${esc(T_('{n} factures · total facturat {t}', { n: fs.length, t: euros(eur(total)) }))}${irpf ? ' · ' + esc(T_('IRPF retingut {x}', { x: euros(eur(irpf)) })) : ''}</p>`;
}

// ================= DOCUMENTS =================
const F = { tipus: 'factures', estat: '', q: '', periode: `any-${new Date().getFullYear()}` };
function filtrats() {
  const q = F.q.trim();
  return D.documents.filter((d) => {
    if (F.tipus === 'factures' && d.tipus === 'pressupost') return false;
    if (F.tipus === 'pressupost' && d.tipus !== 'pressupost') return false;
    if (F.estat === 'esborrany' && d.estat !== 'esborrany') return false;
    if (F.estat === 'pendent' && !(d.estat === 'emesa')) return false;
    if (F.estat === 'vencuda' && !esVencuda(d)) return false;
    if (F.estat === 'cobrada' && !['cobrada', 'acceptat'].includes(d.estat)) return false;
    if (d.estat !== 'esborrany' && !dinsPeriode(d, F.periode)) return false;
    if (q && !Fitxes.coincideix(q, d.numero, d.client?.nom, d.client?.nif, d.concepte, eur(totals(d).total).toFixed(2), eur(totals(d).total).toFixed(2).replace('.', ','))) return false;
    return true;
  }).sort((a, b) => (a.estat === 'esborrany') - (b.estat === 'esborrany') ? (b.estat === 'esborrany') - (a.estat === 'esborrany') : (b.data || '').localeCompare(a.data || '') || (b.num || 0) - (a.num || 0));
}
function pintaLlista(ul, docs) {
  const N = NOMS_TIPUS();
  ul.innerHTML = docs.map((d) => {
    const est = estatDe(d); const t = totals(d);
    const num = d.numero ? esc(d.numero) : `<i class="suau">${esc(T_('Esborrany'))}</i>`;
    return `<li data-id="${esc(d.id)}"><div class="d-num">${num}<small>${esc(dataDia(d.data))}${d.tipus !== 'factura' ? ' · ' + esc(N[d.tipus]) : ''}</small></div>
      <div class="d-cli"><b>${esc(d.client?.nom || T_('(sense client)'))}</b><small>${esc(d.concepte || d.linies.map((l) => l.desc).filter(Boolean).slice(0, 3).join(', '))}</small></div>
      <div class="d-imp">${euros(eur(t.total))}<br><span class="etiq ${est.k}">${esc(est.t)}</span></div>
      <div class="d-acc"><button class="ic-boto" data-menu title="${esc(T_('Més accions'))}"><svg class="ic"><use href="#i-mes"/></svg></button></div></li>`;
  }).join('');
  ul.querySelectorAll('li[data-id]').forEach((li) => {
    const d = D.documents.find((x) => x.id === li.dataset.id);
    li.onclick = (e) => { if (e.target.closest('[data-menu]')) return; Editor.obre(d.id); };
    li.querySelector('[data-menu]').onclick = (e) => { e.stopPropagation(); Editor.menu(e.currentTarget, d, { desdeLlista: true, enCanvi: () => Nav.refresca() }); };
  });
}
function pintaDocs() {
  document.querySelectorAll('#f-tipus [data-t]').forEach((b) => b.classList.toggle('activa', b.dataset.t === F.tipus));
  document.querySelectorAll('#f-estat [data-e]').forEach((b) => b.classList.toggle('activa', b.dataset.e === F.estat));
  const sel = $('f-periode');
  sel.innerHTML = periodesDisponibles().map((k) => `<option value="${k}">${esc(nomPeriode(k))}</option>`).join('');
  sel.value = F.periode; if (sel.value !== F.periode) { F.periode = 'tot'; sel.value = 'tot'; }
  $('f-cerca').value = F.q;
  const ll = filtrats();
  pintaLlista($('llista-docs'), ll);
  $('docs-buit').hidden = ll.length > 0;
  const comptables = ll.filter((d) => d.estat !== 'esborrany' && d.estat !== 'anullada');
  const t = comptables.reduce((a, d) => { const x = totals(d); a.base += x.base; a.iva += x.iva; a.total += x.total; return a; }, { base: 0, iva: 0, total: 0 });
  $('resum-filtre').innerHTML = ll.length ? `<span>${esc(T_('{n} documents', { n: ll.length }))}</span><span>${esc(T_('Base'))}: <b>${euros(eur(t.base))}</b></span><span>${esc(T_('IVA'))}: <b>${euros(eur(t.iva))}</b></span><span>${esc(T_('Total'))}: <b>${euros(eur(t.total))}</b></span>` : '';
}
async function exporta(tipus) {
  const ll = filtrats().filter((d) => d.estat !== 'esborrany').sort((a, b) => (a.data || '').localeCompare(b.data || '') || (a.num || 0) - (b.num || 0));
  if (!ll.length) { avis(T_('No hi ha cap document emès amb aquests filtres.')); return; }
  const nomBase = nomNet(`${T_('Factures')} ${nomPeriode(F.periode)}`).replace(/\s+/g, '_');
  if (tipus === 'excel') { const x = await Resum.excel(ll, nomPeriode(F.periode)); await desaFitxer(x, nomBase + '.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); return; }
  if (tipus === 'csv') { await desaFitxer(Resum.csv(ll), nomBase + '.csv', 'text/csv'); return; }
  progres.obre(T_('Fent els PDF…'));
  try {
    const fitxers = [];
    for (let i = 0; i < ll.length; i++) { progres.posa(i / ll.length, `${i + 1} / ${ll.length}`); fitxers.push({ nom: nomPdf(ll[i]), dades: await Editor.pdfDe(ll[i]) }); }
    progres.tanca();
    const on = await desaVarios(nomBase, fitxers, nomBase + '.zip');
    if (on) avis(T_('Desats a {p}', { p: on }), 5000);
  } catch (e) { progres.tanca(); avis(e.message || String(e), 6000); }
}

// ================= IMPORTAR / CÒPIES =================
async function importaAntiga() {
  let fitxers = [];
  if (ESC?.buscaAntiga) {
    const r = await ESC.buscaAntiga();
    if (r?.fitxers?.length) {
      const v = await dialeg({ titol: T_("Importa de l'app antiga"), html: `<p>${esc(T_("He trobat les dades de l'app antiga a:"))}</p><p class="ruta">${esc(r.on)}</p>`,
        accions: [{ text: T_('Tria uns altres fitxers'), valor: 'altres' }, { text: T_('Fes servir aquestes'), valor: 'ok', primari: true }] });
      if (v === null) return;
      if (v === 'ok') fitxers = r.fitxers;
    }
  }
  if (!fitxers.length) {
    const ok = await dialeg({ titol: T_("Importa de l'app antiga"), html: `<p>${T_("Tria els fitxers <b>.json</b> de la carpeta <b>dades</b> de l'app antiga (clients.json, productes.json, emissors.json, factures.json) i, si el tens, <b>config.json</b> (el número de factura per on anaves). Pots triar-los tots alhora.")}</p>`,
      accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('Tria els fitxers'), valor: 'ok', primari: true }] });
    if (ok !== 'ok') return;
    fitxers = await triaFitxers({ accept: '.json,application/json', multiples: true });
    if (!fitxers.length) return;
  }
  const a = Imp.analitza(fitxers);
  if (a.copia) { await restauraCopia(a.copia); return; }
  const x = a.antiga;
  if (!x.clients && !x.productes && !x.emissors && !x.factures && !x.config) { avis(T_("No hi he trobat dades de l'app antiga."), 5000); return; }
  if (!x.emissors?.length && !D.emissors.length) { avis(T_("Primer cal l'emissor: tria també emissors.json, o crea'l a la pestanya Emissors."), 6000); return; }
  const r = Imp.afegeixAntiga(x, window.I18N.llengua);
  if (x.email && ESC) {
    desaPref('smtp', { servei: /gmail/i.test(x.email.servidor) ? 'gmail' : /outlook|hotmail|live/i.test(x.email.servidor) ? 'outlook' : 'altre', servidor: x.email.servidor, port: +x.email.port || 587,
      seguretat: +x.email.port === 465 ? 'ssl' : 'starttls', usuari: x.email.email || '', nom: x.email.nom_mostrar || '', copia: false });
    if (x.email.contrasenya) await desaSecret('smtp', x.email.contrasenya);
  }
  await desa();
  await dialeg({ titol: T_('Importació feta'), html: `<ul>
    <li>${esc(T_('Emissors: {n}', { n: r.emissors }))}</li><li>${esc(T_('Clients: {n}', { n: r.clients }))}</li><li>${esc(T_('Productes: {n}', { n: r.productes }))}</li>
    <li>${esc(T_('Factures: {n}', { n: r.factures }))}</li>${r.numero ? `<li>${esc(T_('Pròxima factura: {n}', { n: r.numero }))}</li>` : ''}</ul>
    <p class="suau petit">${esc(T_("Revisa les dades de l'emissor (IBAN, logo…) a la pestanya Emissors."))}</p>` });
  if (r.factures || D.documents.some((d) => d.importada && !d.pdfOriginal)) await importaPdfsAntics(true);
  Nav.vista('inici');
}
/** Llegeix els PDF de les factures de l'app antiga: en recupera les línies i els guarda amb cada factura. */
async function importaPdfsAntics(despresDeJson = false) {
  const v = await dialeg({ titol: T_('PDF de les factures antigues'), html: `<p>${T_("L'app antiga només guardava el total de cada factura. Si tries els PDF que feia, en llegiré totes les línies (productes, quantitats i preus) i guardaré el PDF original amb cada factura.")}</p>`,
    accions: [{ text: despresDeJson ? T_('Ara no') : T_('Cancel·la'), valor: null }, { text: T_('Tria els PDF'), valor: 'ok', primari: true }] });
  if (v !== 'ok') return;
  const fitxers = await triaFitxers({ accept: '.pdf,application/pdf', multiples: true });
  if (!fitxers.length) return;
  progres.obre(T_('Llegint els PDF…'));
  const pdfs = [];
  try {
    for (let i = 0; i < fitxers.length; i++) {
      progres.posa(i / fitxers.length, fitxers[i].nom);
      let llegida = null;
      try { llegida = Imp.llegeixPdfAntic(await textPrimeraPagina(fitxers[i].dades)); } catch (e) { console.warn(e); }
      pdfs.push({ nom: fitxers[i].nom, dades: fitxers[i].dades, llegida });
    }
  } finally { progres.tanca(); }
  const r = Imp.afegeixPdfsAntics(pdfs);
  await desa();
  await dialeg({ titol: T_('PDF importats'), html: `<ul><li>${esc(T_('Factures completades amb les línies: {n}', { n: r.completades }))}</li><li>${esc(T_('Factures noves: {n}', { n: r.noves }))}</li></ul>
    ${r.avisos.length ? `<p class="avis-box petit">${r.avisos.map(esc).join('<br>')}</p>` : `<p class="ok-box petit">${esc(T_('Tots els totals quadren amb els dels PDF.'))}</p>`}` });
  Nav.refresca();
}
async function copiaManual() {
  const j = JSON.stringify(Imp.copiaSeguretat(), null, 1);
  const on = await desaFitxer(new TextEncoder().encode(j), `xoriguer-facturacio-${avui()}.json`, 'application/json');
  if (on) { desaPref('ultimaCopia', Date.now()); if (ESC) avis(T_('Còpia desada.')); }
}
async function restauraCopia(c) {
  const n = (c.documents || []).length;
  if (!(await confirma(T_('Restaura la còpia'), T_('La còpia és del {d} i té {n} documents. <b>Substituirà totes les dades actuals</b> d\'aquest aparell. Continuar?', { d: dataDia(c.data), n }), T_('Restaura'), true))) return;
  Imp.restaura(c); await desa(); avis(T_('Còpia restaurada.')); Nav.vista('inici');
}
async function restauraTria() {
  const [f] = await triaFitxers({ accept: '.json,application/json', multiples: false });
  if (!f) return;
  const a = Imp.analitza([f]);
  if (!a.copia) { avis(T_('Aquest fitxer no és una còpia de seguretat de Xoriguer Facturació.'), 5000); return; }
  await restauraCopia(a.copia);
}
let tCopia = 0;
function copiaAutomatica() {
  if (!ESC?.copiaSeguretat) return;
  clearTimeout(tCopia);
  tCopia = setTimeout(() => ESC.copiaSeguretat(JSON.stringify(Imp.copiaSeguretat())).catch((e) => console.warn('còpia', e)), 3000);
}

// ================= OPCIONS =================
async function opcions() {
  const p = prefs(); const s = smtpConfig() || { servei: 'gmail', ...SERVEIS.gmail, usuari: '', nom: '', copia: true };
  const pl = PLANTILLES[window.I18N.llengua] || PLANTILLES.ca;
  const html = `<div class="opcions">
    <h3>${T_('Idioma')}</h3>
    <label class="camp"><select id="o-idioma"><option value="">${T_('El del sistema')}</option><option value="ca">Català</option><option value="es">Español</option><option value="fr">Français</option><option value="en">English</option></select></label>
    <small>${T_("Cada factura té el seu idioma (es tria a la factura o a la fitxa del client).")}</small>
    ${ESC ? `<h3>${T_('PDF')}</h3><label class="check"><input type="checkbox" id="o-auto" ${p.desaAuto ? 'checked' : ''}><span>${T_('En emetre, desa el PDF a Documents\\Xoriguer Facturació')}</span></label>
      <button type="button" id="o-carpeta"><svg class="ic"><use href="#i-carpeta"/></svg> ${T_('Obre la carpeta')}</button>` : ''}
    <h3>${T_('Correu')}</h3>
    ${ESC ? `<p class="suau petit">${T_("Per enviar les factures directament des de l'app, amb el PDF adjunt.")}</p>
      <label class="check"><input type="radio" name="o-met" value="microsoft"><span><b>${T_('Hotmail / Outlook.com (compte de Microsoft)')}</b> · ${T_('el més fàcil: només cal iniciar la sessió')}</span></label>
      <div id="o-ms" class="sub-opcio"></div>
      <label class="check"><input type="radio" name="o-met" value="smtp"><span><b>${T_('Un altre correu (Gmail, Yahoo…) amb SMTP')}</b></span></label>
      <details id="o-smtp" class="sub-opcio"><summary class="suau petit">${T_('Dades del servidor')}</summary>
      <p class="suau petit">${T_("Amb Gmail cal una «contrasenya d'aplicació» (no la normal).")}</p>
      <div class="dues"><label class="camp"><span>${T_('Servei')}</span><select id="o-servei">${Object.entries(SERVEIS).map(([k, v]) => `<option value="${k}">${esc(v.nom || T_('Altre'))}</option>`).join('')}</select></label>
      <label class="camp"><span>${T_('Nom del remitent')}</span><input id="o-snom" value="${esc(s.nom || D.emissors[0]?.nom || '')}"></label></div>
      <div class="dues"><label class="camp"><span>${T_('Adreça de correu')}</span><input id="o-susuari" type="email" value="${esc(s.usuari || '')}"></label>
      <label class="camp"><span>${T_('Contrasenya (d\'aplicació)')}</span><input id="o-spass" type="password" placeholder="${esc((await llegeixSecret('smtp')) ? '••••••••' : '')}" autocomplete="new-password"></label></div>
      <div class="tres"><label class="camp"><span>${T_('Servidor')}</span><input id="o-sserv" value="${esc(s.servidor || '')}" spellcheck="false"></label>
      <label class="camp"><span>${T_('Port')}</span><input id="o-sport" type="number" value="${+s.port || 587}"></label>
      <label class="camp"><span>${T_('Seguretat')}</span><select id="o-sseg"><option value="starttls">STARTTLS</option><option value="ssl">SSL/TLS</option></select></label></div>
      <label class="check"><input type="checkbox" id="o-scopia" ${s.copia !== false ? 'checked' : ''}><span>${T_("Envia'm una còpia de cada correu")}</span></label>
      <button type="button" id="o-sprova"><svg class="ic"><use href="#i-envia"/></svg> ${T_("Envia'm un correu de prova")}</button> <span id="o-sres" class="petit"></span></details>`
    : `<p class="suau petit">${NATIU ? T_("En enviar una factura s'obre el menú de compartir d'Android: tria Gmail, Outlook o el que facis servir i el PDF ja hi anirà adjunt.") : T_("En enviar una factura s'obre el menú de compartir (o el programa de correu). A l'app de Windows es pot configurar l'enviament directe.")}</p>`}
    <h3>${T_('Text del correu')}</h3>
    <label class="camp"><span>${T_('Assumpte')}</span><input id="o-ass" value="${esc(p.assumpte || pl.assumpte)}"></label>
    <label class="camp"><span>${T_('Text')}</span><textarea id="o-cos" rows="7">${esc(p.cos || pl.cos)}</textarea></label>
    <div class="vars" data-no-t>${VARIABLES.map((x) => `<button type="button" data-var="${x}">${x}</button>`).join('')}</div>
    <small>${T_("Si no el canvies, cada factura fa servir el text en el seu idioma.")}</small>
    <button type="button" id="o-restableix" class="discret">${T_('Torna al text original')}</button>

    ${ESC ? `<h3>VeriFactu</h3>
      <p class="suau petit">${T_("S'activa a cada emissor (pestanya Emissors). Per enviar els registres a l'AEAT cal el certificat digital (fitxer .p12 o .pfx) de qui factura.")}</p>
      <div class="fila-botons"><button type="button" id="o-vf-cert"><svg class="ic"><use href="#i-cadenat"/></svg> ${T_('Tria el certificat')}</button><span id="o-vf-cert-nom" class="suau petit" data-no-t></span></div>
      <div class="dues"><label class="camp"><span>${T_('Contrasenya del certificat')}</span><input id="o-vf-pass" type="password" autocomplete="new-password" placeholder="${esc((await llegeixSecret('vfPass')) ? '••••••••' : '')}"></label>
      <span class="camp"><span>&nbsp;</span><button type="button" id="o-vf-prova">${T_('Comprova el certificat')}</button></span></div>
      <p class="petit" id="o-vf-estat" data-no-t></p>
      <div class="fila-botons"><button type="button" id="o-vf-envia"><svg class="ic"><use href="#i-envia"/></svg> ${T_('Envia els pendents ara')}</button>
      <button type="button" id="o-vf-xml"><svg class="ic"><use href="#i-baixa"/></svg> ${T_('Desa els registres (XML)')}</button></div>
      <details class="sub-opcio"><summary class="suau petit">${T_('Fabricant del programa (surt als registres)')}</summary>
      <div class="dues"><label class="camp"><span>${T_('Nom')}</span><input id="o-vf-pnom" value="${esc(llegeix('vfProductor', {})?.nom || '')}" placeholder="${esc(D.emissors[0]?.nom || '')}"></label>
      <label class="camp"><span>${T_('NIF')}</span><input id="o-vf-pnif" value="${esc(llegeix('vfProductor', {})?.nif || '')}" placeholder="${esc(D.emissors[0]?.nif || '')}"></label></div></details>` : ''}

    <h3>${T_('Dades')}</h3>
    <div class="fila-botons">
      <button type="button" id="o-copia"><svg class="ic"><use href="#i-baixa"/></svg> ${T_('Fes una còpia de seguretat')}</button>
      <button type="button" id="o-restaura"><svg class="ic"><use href="#i-puja"/></svg> ${T_('Restaura una còpia')}</button>
      <button type="button" id="o-antiga"><svg class="ic"><use href="#i-puja"/></svg> ${T_("Importa de l'app antiga")}</button>
      <button type="button" id="o-antiga-pdf"><svg class="ic"><use href="#i-full"/></svg> ${T_('Importa els PDF de les factures antigues')}</button>
    </div>
    <small>${ESC ? T_("A més, cada dia que treballes se'n desa una còpia sola a Documents\\Xoriguer Facturació\\Còpies de seguretat.") : T_("Les dades són només en aquest aparell: fes-ne una còpia de tant en tant.")}${llegeix('ultimaCopia', 0) ? ' ' + T_('Última còpia manual: {d}.', { d: dataDia(llegeix('ultimaCopia', 0)) }) : ''}</small>

    <h3>${T_('Actualitzacions')}</h3>
    <p class="suau petit" data-no-t>Xoriguer Facturació ${VERSIO} · ${esc(nomPlataforma())}</p>
    <button type="button" id="o-busca"><svg class="ic"><use href="#i-actualitza"/></svg> ${T_('Busca actualitzacions')}</button>
    <p id="op-versio-res" class="petit" style="min-height:1.2em"></p>

    <h3>${T_('Quant a')}</h3>
    <p class="suau petit">${T_('Gratuït i sense anuncis. Totes les dades es queden al teu aparell.')} © Xoriguer · <a href="${WEB}" target="_blank" rel="noopener">xoriguer.dev</a><br>
    ${T_('Fet amb')} <a href="vendor/pdf-lib-LICENSE.txt" target="_blank">pdf-lib</a> (MIT), <a href="vendor/pdfjs/LICENSE.txt" target="_blank">pdf.js</a> (Apache 2.0) ${T_('i')} qrcode-generator (MIT).</p>
    <button type="button" id="o-esborra" class="perill">${T_("Esborra totes les dades de l'app")}</button>
  </div>`;
  const v = await dialeg({
    titol: T_('Opcions'), html, ample: true,
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('Desa'), valor: 'ok', primari: true }],
    enObrir: (cos) => {
      const q = (x) => cos.querySelector(x);
      q('#o-idioma').value = llegeix('idioma', '');
      if (ESC) {
        q('#o-servei').value = s.servei || 'gmail'; q('#o-sseg').value = s.seguretat || 'starttls';
        q('#o-servei').onchange = () => { const x = SERVEIS[q('#o-servei').value]; if (x.servidor) { q('#o-sserv').value = x.servidor; q('#o-sport').value = x.port; q('#o-sseg').value = x.seguretat; } };
        q('#o-carpeta').onclick = () => ESC.obreCarpeta('');
        // correu: Microsoft o SMTP
        const met = llegeix('correuMetode', 'microsoft');
        cos.querySelectorAll('[name=o-met]').forEach((r) => { r.checked = r.value === met; });
        const pintaMs = async () => {
          await MS.carrega();
          const c = MS.compte();
          q('#o-ms').innerHTML = c ? `<span>✓ ${esc(c.correu || c.nom)}</span> <button type="button" class="discret" id="o-ms-surt">${esc(T_('Tanca la sessió'))}</button>`
            : `<button type="button" id="o-ms-entra"><svg class="ic"><use href="#i-sobre"/></svg> ${esc(T_('Inicia la sessió amb Microsoft'))}</button>`;
          q('#o-ms-entra')?.addEventListener('click', async () => { try { await MS.iniciaSessio(); cos.querySelector('[name=o-met][value=microsoft]').checked = true; } catch (e) { avis(e.message || String(e), 6000); } pintaMs(); });
          q('#o-ms-surt')?.addEventListener('click', async () => { await MS.tancaSessio(); pintaMs(); });
        };
        pintaMs();
        if (met === 'smtp') q('#o-smtp').open = true;
        // VeriFactu
        const pintaVf = async () => {
          const c = await llegeixSecret('vfCert');
          q('#o-vf-cert-nom').textContent = c?.nom || T_('Cap certificat triat');
          const rr = (D.verifactu?.registres || []);
          const pend = rr.filter((r) => r.estat === 'pendent').length, err = rr.filter((r) => r.estat === 'error').length, ok = rr.filter((r) => r.estat === 'correcte').length;
          const actius = D.emissors.filter((e) => e.verifactu?.actiu).map((e) => `${e.nom} (${e.verifactu.entorn === 'real' ? T_('real') : T_('proves')})`);
          q('#o-vf-estat').textContent = (actius.length ? T_('Actiu a: {e}.', { e: actius.join(', ') }) : T_('Desactivat a tots els emissors.')) + ' ' + T_('Registres: {t} · enviats {o} · pendents {p} · amb error {e}.', { t: rr.length, o: ok, p: pend, e: err });
        };
        pintaVf();
        q('#o-vf-cert').onclick = async () => {
          const [f] = await triaFitxers({ accept: '.p12,.pfx,application/x-pkcs12', multiples: false });
          if (!f) return;
          await desaSecret('vfCert', { nom: f.nom, b64: b64(f.dades) }); pintaVf();
        };
        q('#o-vf-prova').onclick = async () => {
          const c = await llegeixSecret('vfCert'); if (!c) { avis(T_('Primer tria el certificat.')); return; }
          const pass = q('#o-vf-pass').value || (await llegeixSecret('vfPass')) || '';
          const r = await ESC.verifactuCertificat(c.b64, pass);
          q('#o-vf-estat').textContent = r.ok ? '✓ ' + T_('El certificat i la contrasenya són correctes.') : '✗ ' + T_('No es pot obrir el certificat: {e}', { e: r.error });
          if (r.ok && q('#o-vf-pass').value) await desaSecret('vfPass', q('#o-vf-pass').value);
        };
        q('#o-vf-envia').onclick = async () => {
          if (q('#o-vf-pass').value) await desaSecret('vfPass', q('#o-vf-pass').value);
          q('#o-vf-estat').textContent = T_('Enviant…');
          const r = await VF.enviaPendents(VERSIO);
          await pintaVf();
          q('#o-vf-estat').textContent += ' ' + (r.missatge || T_('Enviats: {n}', { n: r.enviats }));
        };
        q('#o-vf-xml').onclick = async () => {
          const rr = D.verifactu?.registres || [];
          if (!rr.length) { avis(T_('Encara no hi ha cap registre VeriFactu.')); return; }
          const grups = new Map(); for (const r of rr) { const k = r.nif + '|' + r.entorn; (grups.get(k) || grups.set(k, []).get(k)).push(r); }
          const fitxers = [...grups.values()].map((g) => ({ nom: `verifactu-${g[0].nif}-${g[0].entorn}.xml`, dades: new TextEncoder().encode(VF.xmlEnviament(g, VERSIO)) }));
          await desaVarios('VeriFactu', fitxers, 'verifactu.zip');
        };
        q('#o-sprova').onclick = async () => {
          const res = q('#o-sres'); res.textContent = T_('Enviant…'); res.className = 'petit';
          const pass = q('#o-spass').value || (await llegeixSecret('smtp')) || '';
          try {
            await ESC.enviaCorreu({ servidor: q('#o-sserv').value.trim(), port: +q('#o-sport').value, seguretat: q('#o-sseg').value, usuari: q('#o-susuari').value.trim(), contrasenya: pass, nom: q('#o-snom').value.trim(),
              a: q('#o-susuari').value.trim(), assumpte: T_('Prova de Xoriguer Facturació'), text: T_('Si llegeixes això, el correu està ben configurat.'), adjunts: [] });
            res.textContent = '✓ ' + T_('Enviat. Mira la safata d\'entrada.'); res.className = 'petit ok';
          } catch (e) { res.textContent = '✗ ' + (e.message || e); res.className = 'petit err'; }
        };
      }
      let ultim = q('#o-cos');
      [q('#o-cos'), q('#o-ass')].forEach((x) => x.addEventListener('focus', () => { ultim = x; }));
      cos.querySelectorAll('[data-var]').forEach((b) => { b.onclick = () => { const x = ultim; const i = x.selectionStart ?? x.value.length; x.value = x.value.slice(0, i) + b.dataset.var + x.value.slice(x.selectionEnd ?? i); x.focus(); }; });
      q('#o-restableix').onclick = () => { q('#o-ass').value = pl.assumpte; q('#o-cos').value = pl.cos; };
      q('#o-copia').onclick = copiaManual;
      q('#o-restaura').onclick = () => { $('dlg').close(); setTimeout(restauraTria, 60); };
      q('#o-antiga').onclick = () => { $('dlg').close(); setTimeout(importaAntiga, 60); };
      q('#o-antiga-pdf').onclick = () => { $('dlg').close(); setTimeout(() => importaPdfsAntics(false), 60); };
      q('#o-busca').onclick = () => buscaActualitzacio(true);
      q('#o-esborra').onclick = async () => {
        if (!(await confirma(T_('Esborra-ho tot'), T_("S'esborraran <b>totes</b> les factures, clients, productes i opcions d'aquest aparell. Fes abans una còpia de seguretat si les vols conservar."), T_('Esborra-ho tot'), true))) return;
        Imp.restaura({}); await desaAra();
        Object.keys(localStorage).filter((k) => k.startsWith('xfc.')).forEach((k) => localStorage.removeItem(k));
        location.reload();
      };
    },
    valida: async (val, cos) => {
      if (val !== 'ok') return true;
      const q = (x) => cos.querySelector(x);
      const ass = q('#o-ass').value.trim(), cosT = q('#o-cos').value;
      desaPrefs({ desaAuto: ESC ? q('#o-auto').checked : true, assumpte: ass === pl.assumpte ? '' : ass, cos: cosT === pl.cos ? '' : cosT });
      if (ESC) {
        desaPref('smtp', { servei: q('#o-servei').value, servidor: q('#o-sserv').value.trim(), port: +q('#o-sport').value || 587, seguretat: q('#o-sseg').value,
          usuari: q('#o-susuari').value.trim(), nom: q('#o-snom').value.trim(), copia: q('#o-scopia').checked });
        if (q('#o-spass').value) await desaSecret('smtp', q('#o-spass').value);
        desaPref('correuMetode', cos.querySelector('[name=o-met]:checked')?.value || 'microsoft');
        if (q('#o-vf-pass').value) await desaSecret('vfPass', q('#o-vf-pass').value);
        const pn = q('#o-vf-pnom').value.trim(), pf = q('#o-vf-pnif').value.trim().toUpperCase();
        desaPref('vfProductor', pn || pf ? { nom: pn, nif: pf } : null);
      }
      const l = q('#o-idioma').value;
      if (l !== llegeix('idioma', '')) { desaPref('idioma', l); await Editor.desaSiCal(); setTimeout(() => location.reload(), 50); }
      return true;
    },
  });
  if (v === 'ok') avis(T_('Opcions desades.'));
}
function nomPlataforma() {
  return { windows: 'Windows', linux: 'Linux', mac: 'macOS', android: 'Android', ios: 'iOS', web: T_('web') }[PLATAFORMA] || PLATAFORMA;
}
async function guia() {
  const seccions = GUIA[window.I18N.llengua] || GUIA.ca;
  const html = `<div class="guia" data-no-t>${seccions.map(([t, c], k) => `<details ${k < 2 ? 'open' : ''}><summary>${t}</summary>${c}</details>`).join('')}</div>`;
  await dialeg({ titol: T_("Guia d'ús"), html, ample: true, accions: [{ text: T_('Tanca'), valor: 'ok', primari: true }] });
}

// ---------- actualitzacions ----------
// «millores» del versio.json ({ca, es, fr, en}: text o llista de frases, les posa munta.py) en l'idioma de l'app
// (si no n'hi ha, en català); text pla, '' si no n'hi ha
function millores(j) {
  const m = j && j.millores;
  if (!m || typeof m !== 'object') return '';
  let v = m[(document.documentElement.lang || 'ca').slice(0, 2).toLowerCase()] || m.ca;
  if (Array.isArray(v)) v = v.filter((x) => typeof x === 'string' && x.trim()).map((x) => '• ' + x.trim()).join('\n');
  return typeof v === 'string' ? v.trim().slice(0, 1500) : '';
}
function versioMesNova(a, b) {
  const pa = String(a).split(/[.\s-]/).map((x) => parseInt(x, 10) || 0); const pb = String(b).split(/[.\s-]/).map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  return false;
}
async function buscaActualitzacio(manual) {
  const res = document.getElementById('op-versio-res');
  const diu = (t) => { if (res) res.textContent = t; else if (manual) avis(t); };
  if (NATIU && window.XActualitza?.natiu) { await window.XActualitza.comprova(manual, diu); return; }
  if (!ESC && !NATIU) {
    if (manual) { diu(T_("La web s'actualitza sola: quan l'obres amb connexió ja tens la darrera versió.")); navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {}); }
    return;
  }
  // automàtic: cada cop que s'obre l'app (i en tornar-hi si fa més d'una hora), un sol cop alhora.
  // (fins al 04/12/2026 era un cop cada 20 h i «Més tard» amagava aquella versió per sempre)
  if (!manual) {
    if (buscaActualitzacio.mirant || Date.now() - (buscaActualitzacio.darrera || 0) < 3600e3) return;
    buscaActualitzacio.darrera = Date.now();
  }
  buscaActualitzacio.mirant = true;
  diu(T_('Comprovant…'));
  try {
    // si xoriguer.dev no respon (bloqueig de LaLiga), el mirall de GitHub Pages
    let txt = null;
    for (const u of [URL_VERSIONS, URL_VERSIONS.replace('https://xoriguer.dev/', 'https://xorigu3r.github.io/')]) {
      try {
        if (ESC) txt = await Promise.race([ESC.busca(u), new Promise((_, n) => setTimeout(() => n(new Error('temps')), 8000))]);
        else {
          const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 8000);
          const r = await fetch(u, { cache: 'no-store', signal: ac.signal });
          clearTimeout(tm);
          if (!r.ok) throw new Error('HTTP ' + r.status);
          txt = await r.text();
        }
        break;
      } catch { /* el següent */ }
    }
    if (txt === null) throw new Error('sense resposta');
    const j = JSON.parse(txt);
    const enllac = NATIU ? j.apk : PLATAFORMA === 'linux' ? (j.linux || j.url) : j.url;
    if (!j.versio || !versioMesNova(j.versio, VERSIO) || !enllac) { diu(T_('Ja tens la darrera versió ({v}).', { v: VERSIO })); return; }
    const v = await dialeg({
      titol: T_('Hi ha una versió nova'),
      html: `<p>${T_('Hi ha la versió {v} de Xoriguer Facturació (tu tens la {a}).', { v: esc(j.versio), a: VERSIO })}</p><p class="suau petit">${T_('Baixa-la i instal·la-la per sobre: no es perd res.')}</p>`
        + (millores(j) ? `<p><b>${T_('Què hi ha de nou')}</b></p><p style="white-space:pre-line">${esc(millores(j))}</p>` : ''),
      accions: [{ text: T_('Més tard'), valor: 'tard' }, { text: T_('Baixa la versió nova'), valor: 'ok', primari: true }],
    });
    if (v === 'ok') obreExtern(enllac);   // «Més tard» només val fins que es torna a obrir l'app
    diu(T_('Hi ha la versió {v}.', { v: j.versio }));
  } catch { diu(T_("No s'ha pogut comprovar. Tens connexió a Internet?")); } finally { buscaActualitzacio.mirant = false; }
}

// ---------- lligams ----------
function lliga() {
  Nav.lliga(); Fitxes.lliga(); Editor.lliga();
  Nav.registra('inici', pintaInici); Nav.registra('docs', pintaDocs);
  $('b-guia').onclick = guia; $('b-opcions').onclick = opcions;
  $('b-nova-factura').onclick = () => Editor.nou('factura');
  $('b-nou-pressupost').onclick = () => Editor.nou('pressupost');
  $('b-rapid-client').onclick = () => Fitxes.editaClient();
  $('b-rapid-producte').onclick = () => Fitxes.editaProducte();
  $('b-veure-tots').onclick = () => { Object.assign(F, { tipus: 'tots', estat: '', periode: 'tot', q: '' }); Nav.vista('docs'); };
  $('b-benv-emissor').onclick = () => Fitxes.editaEmissor().then((e) => { if (e) Nav.vista('inici'); });
  $('b-benv-importa').onclick = importaAntiga;
  $('b-benv-exemple').onclick = async () => { carregaExemple(window.I18N.llengua); await desa(); Nav.vista('inici'); avis(T_("Dades d'exemple carregades. Les pots esborrar a Opcions.")); };
  $('sel-trimestre').onchange = pintaIvaTrimestre;
  document.querySelectorAll('#f-tipus [data-t]').forEach((b) => { b.onclick = () => { F.tipus = b.dataset.t; pintaDocs(); }; });
  document.querySelectorAll('#f-estat [data-e]').forEach((b) => { b.onclick = () => { F.estat = b.dataset.e; pintaDocs(); }; });
  $('f-periode').onchange = (e) => { F.periode = e.target.value; pintaDocs(); };
  $('f-cerca').oninput = (e) => { F.q = e.target.value; pintaDocs(); $('f-cerca').focus(); };
  $('b-docs-nou').onclick = () => Editor.nou(F.tipus === 'pressupost' ? 'pressupost' : 'factura');
  $('b-exp-excel').onclick = () => exporta('excel'); $('b-exp-csv').onclick = () => exporta('csv'); $('b-exp-pdfs').onclick = () => exporta('pdfs');
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]')) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') { e.preventDefault(); Editor.nou('factura'); }
  });
  enCanvi(() => { Nav.refresca(); copiaAutomatica(); });
}

function integraSistema() {
  if (NATIU) {
    P.App.addListener('backButton', () => {
      if (document.querySelector('.menu-flotant')) { document.querySelectorAll('.menu-flotant').forEach((m) => m.remove()); return; }
      const d = [...document.querySelectorAll('dialog[open]')].pop();
      if (d && d.id !== 'dlg-progres') { d.close(); return; }
      if (d) return;
      if (Nav.vistaActual() === 'editor') { Nav.vista('docs'); return; }
      if (Nav.vistaActual() !== 'inici') { Nav.vista('inici'); return; }
      P.App.exitApp();
    });
    P.App.addListener('pause', () => { Editor.desaSiCal(); });
  }
  if (!ESC && !NATIU) {
    let prompt = null;
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; $('b-instal').hidden = false; });
    $('b-instal').onclick = async () => { if (!prompt) return; prompt.prompt(); await prompt.userChoice; prompt = null; $('b-instal').hidden = true; };
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  window.addEventListener('beforeunload', (e) => { if (Editor.hiHaCanvis()) { e.preventDefault(); e.returnValue = ''; } });
}

// ---------- arrencada ----------
async function arrenca() {
  aplicaIdioma();
  $('versio').textContent = `Xoriguer Facturació ${VERSIO} · ${nomPlataforma()}`;
  await carrega();
  lliga();
  integraSistema();
  try { const n = await Editor.preparaRecurrents(); if (n) avis(T_('Factures recurrents a punt: {n}', { n }), 5000); } catch (e) { console.error(e); }
  Nav.vista('inici', { desplaca: false });
  if (ESC && VF.pendents().length) VF.enviaPendents(VERSIO).then(() => Nav.refresca()).catch(() => {});
  window.XActualitza?.inicia({ app: 'facturacio', versio: VERSIO });
  setTimeout(() => buscaActualitzacio(false), 4000);
  // en tornar a l'app: si fa més d'una hora que no ha mirat, torna a mirar
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') buscaActualitzacio(false); });
}
arrenca().catch((e) => { console.error(e); avis(String(e.message || e), 10000); });
window.__xfc = { D, Editor, Nav, F }; // per a les proves
void CARPETES;
