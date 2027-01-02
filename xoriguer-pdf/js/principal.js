// Xoriguer PDF — arrencada i connexió de la interfície.
import { E, on } from './estat.js';
import { $, T_, avis, llegeix, desa, dialeg, esc, mida, dataCurta, confirma } from './util.js';
import * as V from './visor.js';
import * as A from './anotacions.js';
import { obreDades, desaDocument, tancaDocument, bytesFinals, actualitzaTitol, recordaPagina, potDescartar, potTancarTot, algunModificat } from './document.js';
import { desfes, refes, botons } from './historial.js';
import { obrePanell, triaPanell, afegeixMarcador } from './panells.js';
import { obreOrganitzador, tancaOrganitzador, accio as accioPagines } from './pagines.js';
import { eina as eines, combina, imatgesAPdf, aplicaRedaccio, propietats } from './eines.js';
import { obreSignatura, obreSegells, insereixImatge } from './signatura.js';
import { GUIA } from './guia.js';
import { ESC, NATIU, PLATAFORMA, triaFitxers, recents, dadesRecent, esborraRecents, treuRecent, comparteix, potCompartir } from './plataforma.js';

export const VERSIO = '1.5.0';
const URL_VERSIONS = 'https://xoriguer.dev/versions/pdf/versio.json';
const WEB = 'https://xoriguer.dev/xoriguer-pdf/';

// ---------- idioma ----------
function aplicaIdioma() {
  const l = window.I18N.posa(llegeix('idioma', ''));
  document.documentElement.lang = l;
  window.I18N.tradueix(document.body);
}

// ---------- obrir ----------
async function obre() {
  const fs = await triaFitxers();
  if (fs[0]) await obreDades(fs[0].dades, fs[0]);
}
async function obreFitxersSistema(fitxers) {
  const pdfs = fitxers.filter((f) => /\.pdf$/i.test(f.nom) || f.tipus === 'application/pdf');
  const imgs = fitxers.filter((f) => /^image\//.test(f.tipus || '') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(f.nom));
  if (pdfs[0]) await obreDades(pdfs[0].dades, pdfs[0]);
  else if (imgs.length) avis(T_('Per convertir imatges a PDF fes servir «Imatges a PDF».'));
  else if (fitxers.length) avis(T_('Aquest fitxer no és un PDF.'));
}

// ---------- inici ----------
async function obreRecent(r) {
  const d = await dadesRecent(r);
  if (!d) { avis(T_('Aquest fitxer ja no es troba. Torna\'l a obrir.')); await treuRecent(r.id); pintaRecents(); return; }
  await obreDades(d, { nom: r.nom, cami: r.cami });
}
/** Estil «Full»: el darrer document, en gran, a dalt de tot. */
function pintaDarrer(r) {
  const b = $('full-darrer');
  b.innerHTML = `<span class="full-mini">${r?.mini ? `<img src="${esc(r.mini)}" alt="">` : 'PDF'}</span>
    <span class="full-txt">${r ? `<em>${esc(T_('Darrer document'))}</em>` : ''}<b>${esc(r ? r.nom.replace(/\.pdf$/i, '') : T_('Obre un PDF'))}</b><small>${esc(r ? dataCurta(r.t) : T_('Toca la rodona per triar-lo'))}</small></span>`;
  b.onclick = () => (r ? obreRecent(r) : obre());
}
async function pintaRecents() {
  const l = await recents();
  pintaDarrer(l[0]);
  $('recents').hidden = !l.length;
  const ul = $('llista-recents'); ul.innerHTML = '';
  for (const r of l) {
    const li = document.createElement('li');
    li.innerHTML = `<button class="rec-obre" type="button"><span class="rec-ico">${r.mini ? `<img src="${esc(r.mini)}" alt="">` : '<span>PDF</span>'}</span>
      <span class="rec-txt"><b>${esc(r.nom)}</b><small>${esc(dataCurta(r.t))}${r.mida ? ' · ' + mida(r.mida) : ''}</small></span></button>
      <button class="ic-boto" type="button" title="${esc(T_('Treu de la llista'))}"><svg class="ic"><use href="#i-tanca"/></svg></button>`;
    li.firstElementChild.onclick = () => obreRecent(r);
    li.lastElementChild.onclick = async () => { await treuRecent(r.id); pintaRecents(); };
    ul.appendChild(li);
  }
}

async function rapida(q) {
  if (q === 'combina') return combina();
  if (q === 'imatges') return imatgesAPdf();
  await obre();
  if (!E.doc) return;
  if (q === 'signa') { triaMode('signa'); obreSignatura('signatura'); } else if (q === 'protegeix') { triaMode('eines'); eines('protegeix'); } else if (q === 'comprimeix') { triaMode('eines'); eines('comprimeix'); } else if (q === 'organitza') triaMode('pagines');
}

// ---------- modes ----------
const EINA_MODE = { llegeix: 'selecciona-text', anota: 'selecciona', signa: 'selecciona', pagines: 'selecciona-text', eines: 'selecciona' };
function triaMode(m) {
  E.mode = m;
  document.querySelectorAll('#modes [data-mode]').forEach((b) => b.classList.toggle('activa', b.dataset.mode === m));
  document.querySelectorAll('.tira[data-tira]').forEach((t) => { t.hidden = t.dataset.tira !== m; });
  const vis = $('visor');
  ['llegeix', 'anota', 'signa', 'pagines', 'eines'].forEach((x) => vis.classList.toggle('mode-' + x, x === m));
  A.tancaEditor();
  A.posaEina(m === 'llegeix' && E.eina === 'ma' ? 'ma' : EINA_MODE[m]);
  if (m === 'pagines') obreOrganitzador(); else tancaOrganitzador();
  A.props();
}

// ---------- opcions ----------
async function opcions() {
  const l = llegeix('idioma', '');
  const html = `
    <label class="camp"><span>${T_('Idioma')}</span><select id="op-idioma">
      <option value="">${T_('El del sistema')}</option><option value="ca">Català</option><option value="es">Español</option><option value="fr">Français</option><option value="en">English</option></select></label>
    <label class="camp"><span>${T_('El teu nom (autor de les anotacions)')}</span><input id="op-autor" value="${esc(llegeix('autor', ''))}" autocomplete="name"></label>
    <label class="camp"><span>${T_('Velocitat de la lectura en veu alta')}</span><input id="op-veu" type="range" min="0.6" max="1.8" step="0.1" value="${llegeix('veuVelocitat', 1)}"></label>
    <label class="check"><input type="checkbox" id="op-gir" ${llegeix('giraFull', true) ? 'checked' : ''}> <span>${T_('Girar el full en passar pàgina (vista «Pàgina»)')}</span></label>
    <h3>${T_('Actualitzacions')}</h3>
    <p class="suau petit" data-no-t>Xoriguer PDF ${VERSIO} · ${esc(nomPlataforma())}</p>
    <button type="button" id="op-busca"><svg class="ic"><use href="#i-actualitza"/></svg> ${T_('Busca actualitzacions')}</button>
    <p id="op-versio-res" class="petit" style="min-height:1.2em"></p>
    <h3>${T_('Dades')}</h3>
    <button type="button" id="op-esborra" class="perill">${T_('Esborra les signatures i els recents desats')}</button>
    <h3>${T_('Quant a')}</h3>
    <p class="suau petit">${T_('Gratuït, sense anuncis i sense pujar res a Internet.')} © Xoriguer · <a href="${WEB}" target="_blank" rel="noopener">xoriguer.dev</a><br>
    ${T_('Fet amb')} <a href="vendor/pdfjs/LICENSE.txt" target="_blank">pdf.js</a> (Apache 2.0) ${T_('i')} <a href="vendor/pdf-lib-LICENSE.txt" target="_blank">pdf-lib</a> (MIT).</p>`;
  await dialeg({
    titol: T_('Opcions'), html, accions: [{ text: T_('Tanca'), valor: 'ok', primari: true }],
    enObrir: (cos) => {
      const s = cos.querySelector('#op-idioma'); s.value = l;
      s.onchange = () => { desa('idioma', s.value); location.reload(); };
      cos.querySelector('#op-autor').onchange = (e) => desa('autor', e.target.value.trim());
      cos.querySelector('#op-veu').onchange = (e) => desa('veuVelocitat', +e.target.value);
      cos.querySelector('#op-gir').onchange = (e) => desa('giraFull', e.target.checked);
      cos.querySelector('#op-busca').onclick = () => buscaActualitzacio(true);
      cos.querySelector('#op-esborra').onclick = async () => {
        if (!(await confirma(T_('Esborra dades'), T_('S\'esborraran les signatures, les inicials i la llista de recents d\'aquest aparell.'), T_('Esborra'), true))) return;
        ['signatures', 'inicials'].forEach((k) => desa(k, []));
        await esborraRecents(); pintaRecents(); avis(T_('Fet.'));
      };
    },
  });
}
function nomPlataforma() {
  return { windows: 'Windows', linux: 'Linux', mac: 'macOS', darwin: 'macOS', android: 'Android', ios: 'iOS', web: T_('web') }[PLATAFORMA] || PLATAFORMA;
}

async function guia() {
  const l = window.I18N.llengua;
  const seccions = GUIA[l] || GUIA.ca;
  const html = `<div class="guia" data-no-t>${seccions.map(([t, c], k) => `<details ${k === 0 ? 'open' : ''}><summary>${t}</summary>${c}</details>`).join('')}</div>`;
  await dialeg({ titol: T_("Guia d'ús"), html, ample: true, accions: [{ text: T_('Tanca'), valor: 'ok', primari: true }] });
}

// ---------- actualitzacions ----------
function versioMesNova(a, b) {
  const pa = String(a).split(/[.\s-]/).map((x) => parseInt(x, 10) || 0); const pb = String(b).split(/[.\s-]/).map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) { if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0); }
  return false;
}
async function buscaActualitzacio(manual) {
  const res = document.getElementById('op-versio-res');
  const diu = (t) => { if (res) res.textContent = t; else if (manual) avis(t); };
  // app d'Android: s'actualitza sense reinstal·lar (xoriguer-actualitza.js)
  if (NATIU && window.XActualitza?.natiu) { await window.XActualitza.comprova(manual, diu); return; }
  if (!ESC && !NATIU) {
    if (manual) {
      diu(T_("La web s'actualitza sola: quan l'obres amb connexió ja tens la darrera versió."));
      navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {});
    }
    return;
  }
  if (!manual) {
    const ult = llegeix('ultimaComprovacio', 0);
    if (Date.now() - ult < 20 * 3600e3) return;
  }
  desa('ultimaComprovacio', Date.now());
  diu(T_('Comprovant…'));
  try {
    const txt = ESC ? await ESC.busca(URL_VERSIONS) : await (await fetch(URL_VERSIONS, { cache: 'no-store' })).text();
    const j = JSON.parse(txt);
    const enllac = NATIU ? j.apk : PLATAFORMA === 'linux' ? (j.linux || j.url) : PLATAFORMA === 'mac' || PLATAFORMA === 'darwin' ? (j.mac || WEB) : j.url;
    if (!j.versio || !versioMesNova(j.versio, VERSIO) || !enllac) { diu(T_('Ja tens la darrera versió ({v}).', { v: VERSIO })); return; }
    if (!manual && llegeix('versioTancada', '') === j.versio) return;
    const v = await dialeg({
      titol: T_('Hi ha una versió nova'),
      html: `<p>${T_('Hi ha la versió {v} de Xoriguer PDF (tu tens la {a}).', { v: esc(j.versio), a: VERSIO })}</p><p class="suau petit">${T_('Baixa-la i instal·la-la per sobre: no es perd res.')}</p>`,
      accions: [{ text: T_('Més tard'), valor: 'tard' }, { text: T_('Baixa la versió nova'), valor: 'ok', primari: true }],
    });
    if (v === 'ok') { if (ESC) ESC.obreExtern(enllac); else window.open(enllac, '_blank'); } else desa('versioTancada', j.versio);
    diu(T_('Hi ha la versió {v}.', { v: j.versio }));
  } catch { diu(T_("No s'ha pogut comprovar. Tens connexió a Internet?")); }
}

// ---------- menú ⋯ ----------
function obreMenu(v) {
  const m = $('menu'); m.hidden = v === undefined ? !m.hidden : !v;
  m.querySelector('[data-menu=comparteix]').hidden = !potCompartir() && !ESC;
}
async function accioMenu(a) {
  obreMenu(false);
  if (a === 'desacom') return desaDocument(true);
  if (a === 'comparteix') { const b = await bytesFinals(); return comparteix(b, E.doc.nom).catch((e) => avis(String(e.message || e))); }
  if (a === 'imprimeix') return imprimeix();
  if (a === 'propietats') return propietats();
  if (a === 'guia') return guia();
  if (a === 'opcions') return opcions();
  if (a === 'tanca') { if (await tancaDocument()) pintaRecents(); }
}
async function imprimeix() {
  if (!E.doc) return;
  if (NATIU) { avis(T_('Al mòbil, comparteix el PDF amb l\'app d\'impressió.')); const b = await bytesFinals(); return comparteix(b, E.doc.nom); }
  V.imprimeix(await bytesFinals({ xifrat: false }));
}

// ---------- teclat ----------
function teclat(e) {
  const enCamp = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
  const ctrl = e.ctrlKey || e.metaKey; const k = e.key.toLowerCase();
  if (ctrl && k === 'o') { e.preventDefault(); obre(); return; }
  if (!E.doc) return;
  if (document.querySelector('dialog[open]')) return;
  if (ctrl && k === 's') { e.preventDefault(); desaDocument(e.shiftKey); return; }
  if (ctrl && k === 'p') { e.preventDefault(); imprimeix(); return; }
  if (ctrl && k === 'f') { e.preventDefault(); obreCerca(); return; }
  if (ctrl && (k === '=' || k === '+')) { e.preventDefault(); V.amplia(); return; }
  if (ctrl && (k === '-' || k === '_')) { e.preventDefault(); V.redueix(); return; }
  if (ctrl && k === '0') { e.preventDefault(); V.posaZoom('page-width'); return; }
  if (enCamp) return;
  if (ctrl && k === 'z' && !e.shiftKey) { e.preventDefault(); desfes(); return; }
  if (ctrl && (k === 'y' || (k === 'z' && e.shiftKey))) { e.preventDefault(); refes(); return; }
  if (e.key === 'F5' || (ctrl && k === 'l')) { e.preventDefault(); V.presenta(); return; }
  if (e.key === 'Escape') {
    if (V.enPresentacio()) { V.surtPresentacio(); return; }
    if (!$('menu').hidden) { obreMenu(false); return; }
    if (E.seleccio) { A.treuSeleccio(); return; }
    if (!$('barra-cerca').hidden) { V.tancaCerca(); return; }
    if (E.eina !== EINA_MODE[E.mode]) A.posaEina(EINA_MODE[E.mode]);
    return;
  }
  if ((e.key === 'Delete' || e.key === 'Backspace') && E.seleccio) { e.preventDefault(); A.esborra(E.seleccio); return; }
  if (V.enPresentacio()) {
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); V.seguent(); }
    if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); V.anterior(); }
    return;
  }
  if (e.key === 'Home') { e.preventDefault(); V.vesA(1); }
  if (e.key === 'End') { e.preventDefault(); V.vesA(E.doc.pdf.numPages); }
  const pagina = E.viewer.scrollMode === E.viewerMod.ScrollMode.PAGE || E.viewer.spreadMode !== 0;
  if (pagina && ['ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); V.seguent(); }
  if (pagina && ['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); V.anterior(); }
}

function obreCerca() {
  $('barra-cerca').hidden = false;
  const s = window.getSelection()?.toString().trim();
  if (s && s.length < 80) $('cerca-text').value = s;
  $('cerca-text').focus(); $('cerca-text').select();
  if ($('cerca-text').value) V.cerca('');
}

// ---------- arrossegar fitxers ----------
function iniciaArrossega() {
  let n = 0;
  const te = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
  window.addEventListener('dragenter', (e) => { if (!te(e)) return; e.preventDefault(); n++; $('cobertor-arrossega').hidden = false; });
  window.addEventListener('dragover', (e) => { if (te(e)) e.preventDefault(); });
  window.addEventListener('dragleave', () => { if (--n <= 0) { n = 0; $('cobertor-arrossega').hidden = true; } });
  window.addEventListener('drop', async (e) => {
    if (!te(e)) return;
    e.preventDefault(); n = 0; $('cobertor-arrossega').hidden = true;
    const out = [];
    for (const f of e.dataTransfer.files) out.push({ nom: f.name, tipus: f.type, dades: new Uint8Array(await f.arrayBuffer()), cami: ESC?.camiDe?.(f) || undefined });
    obreFitxersSistema(out);
  });
}

// ---------- lligams ----------
function lliga() {
  // inici
  $('zona-obrir').onclick = (e) => { e.preventDefault(); obre(); };
  $('zona-obrir').onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); obre(); } };
  $('b-obre-full').onclick = obre;
  document.querySelectorAll('[data-rapida]').forEach((b) => { b.onclick = () => rapida(b.dataset.rapida); });
  $('b-esborra-recents').onclick = async () => { await esborraRecents(); pintaRecents(); };
  $('b-guia-inici').onclick = guia; $('b-opcions-inici').onclick = opcions;

  // barra
  $('b-panell').onclick = () => obrePanell();
  $('b-inici').onclick = async () => { if (await tancaDocument()) pintaRecents(); };
  $('b-obre').onclick = obre;
  $('b-pestanya-nova').onclick = obre;
  $('b-cerca').onclick = () => ($('barra-cerca').hidden ? obreCerca() : V.tancaCerca());
  $('b-desfes').onclick = desfes; $('b-refes').onclick = refes;
  $('b-imprimeix').onclick = imprimeix;
  $('b-desa').onclick = () => desaDocument(false);
  $('b-menu').onclick = (e) => { e.stopPropagation(); obreMenu(); };
  document.querySelectorAll('[data-menu]').forEach((b) => { b.onclick = () => accioMenu(b.dataset.menu); });
  document.addEventListener('click', (e) => { if (!$('menu').hidden && !e.target.closest('#menu, #b-menu')) obreMenu(false); });

  // cerca
  let tCerca = 0;
  $('cerca-text').addEventListener('input', () => { clearTimeout(tCerca); tCerca = setTimeout(() => V.cerca(''), 250); });
  $('cerca-text').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); V.cerca('again', e.shiftKey); }
    if (e.key === 'Escape') { e.preventDefault(); V.tancaCerca(); }
  });
  $('cerca-seg').onclick = () => V.cerca('again', false); $('cerca-ant').onclick = () => V.cerca('again', true);
  ['cerca-maj', 'cerca-paraula', 'cerca-accents'].forEach((id) => { $(id).onchange = () => V.cerca(''); });
  $('cerca-tanca').onclick = V.tancaCerca;

  // modes i eines
  document.querySelectorAll('#modes [data-mode]').forEach((b) => { b.onclick = () => triaMode(b.dataset.mode); });
  document.querySelectorAll('.tira [data-eina]').forEach((b) => {
    b.onclick = () => { A.posaEina(E.eina === b.dataset.eina && b.dataset.eina !== EINA_MODE[E.mode] ? EINA_MODE[E.mode] : b.dataset.eina); };
  });
  document.querySelectorAll('[data-vista]').forEach((b) => { b.onclick = () => V.posaVista(b.dataset.vista); });
  const accions = {
    amplia: V.amplia, redueix: V.redueix, ajusta: () => V.posaZoom('page-width'), 'gira-vista': V.giraVista, tema: V.seguentTema, veu: V.llegeixVeu, presenta: V.presenta, marcador: afegeixMarcador,
    signatura: () => obreSignatura('signatura'), inicials: () => obreSignatura('inicials'), segell: obreSegells, imatge: insereixImatge,
  };
  document.querySelectorAll('[data-accio]').forEach((b) => { b.onclick = () => accions[b.dataset.accio]?.(); });
  document.querySelectorAll('[data-pag]').forEach((b) => { b.onclick = () => accioPagines(b.dataset.pag); });
  document.querySelectorAll('[data-eines]').forEach((b) => { b.onclick = () => eines(b.dataset.eines); });
  $('b-tapa-aplica').onclick = aplicaRedaccio;

  // propietats
  $('p-gruix').oninput = (e) => A.canviaProp('gruix', +e.target.value, true);
  $('p-gruix').onchange = (e) => A.canviaProp('gruix', +e.target.value);
  $('p-mida').oninput = (e) => A.canviaProp('mida', +e.target.value, true);
  $('p-mida').onchange = (e) => A.canviaProp('mida', +e.target.value);
  $('p-opac').oninput = (e) => A.canviaProp('opac', +e.target.value, true);
  $('p-opac').onchange = (e) => A.canviaProp('opac', +e.target.value);
  $('p-farcit').onchange = (e) => A.canviaProp('farcit', e.target.checked);
  $('b-anot-esborra').onclick = () => E.seleccio && A.esborra(E.seleccio);
  $('b-anot-comenta').onclick = () => E.seleccio && A.editaComentari(A.anotacio(E.seleccio));

  // panell
  document.querySelectorAll('#panell-tabs [data-panell]').forEach((b) => { b.onclick = () => triaPanell(b.dataset.panell); });
  $('b-afegeix-marcador').onclick = afegeixMarcador;

  // peu
  $('b-pag-ant').onclick = V.anterior; $('b-pag-seg').onclick = V.seguent;
  $('pag-num').onchange = (e) => V.vesA(+e.target.value);
  $('pag-num').onkeydown = (e) => { if (e.key === 'Enter') { V.vesA(+e.target.value); e.target.blur(); } };
  $('pag-num').onfocus = (e) => e.target.select();
  $('zoom-sel').onchange = (e) => V.posaZoom(e.target.value);
  $('b-zoom-mes').onclick = V.amplia; $('b-zoom-menys').onclick = V.redueix;
  $('b-completa').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());
  $('veu-pausa').onclick = V.pausaVeu; $('veu-atura').onclick = V.aturaVeu;

  document.addEventListener('keydown', teclat);
  iniciaArrossega();
  // mòbil: tanca el panell en tocar el document
  $('zona-doc').addEventListener('pointerdown', () => { if (matchMedia('(max-width: 760px)').matches && !$('panell').hidden) obrePanell(false); });
}

on('modificat', actualitzaTitol);
on('doc-obert', () => {
  triaMode('llegeix');
  V.posaVista(llegeix('vista', 'continu'));
  obrePanell(llegeix('panell', !matchMedia('(max-width: 760px)').matches));
  botons();
});
on('doc-recarregat', () => { actualitzaTitol(); A.redibuixa(); });
on('doc-canviat', () => { A.props(); if (E.mode === 'pagines') obreOrganitzador(); });
on('anots', () => A.props());

// ---------- integració amb el sistema ----------
function integraSistema() {
  // Escriptori: fitxers oberts amb doble clic o «Obre amb…», i avís en tancar amb canvis
  if (ESC) {
    ESC.onObre((fitxers) => obreFitxersSistema(fitxers.map((f) => ({ ...f, dades: new Uint8Array(f.dades) }))));
    ESC.onVolTancar?.(async () => { if (await potTancarTot()) { recordaPagina(); ESC.tanca(); } });
    ESC.llest();
  }
  // Android / iOS: «Obre amb…» i botó enrere
  if (NATIU) {
    const App = window.Capacitor.Plugins.App; const FS = window.Capacitor.Plugins.Filesystem;
    let peticioUrl = 0;
    const obreUrl = async (url) => {
      if (!url) return;
      const meva = ++peticioUrl;
      try {
        const r = await FS.readFile({ path: url });
        if (meva !== peticioUrl) return; // mentrestant s'ha demanat un altre PDF
        const bin = atob(r.data); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        const nom = decodeURIComponent(url.split('/').pop().split('?')[0]) || 'document.pdf';
        await obreDades(u8, { nom: /\.pdf$/i.test(nom) ? nom : nom + '.pdf' });
      } catch (e) { avis(T_("No s'ha pogut obrir el fitxer.")); console.warn(e); }
    };
    // L'URL d'arrencada pot ser la del PDF amb què es va obrir l'app la primera vegada (Android recrea l'activitat
    // amb la intent original i després envia la nova per appUrlOpen): si n'arriba una per appUrlOpen, guanya aquesta.
    let rebudaNova = false;
    App.addListener('appUrlOpen', (d) => { rebudaNova = true; obreUrl(d.url); });
    App.getLaunchUrl().then(async (d) => {
      if (!d?.url) return;
      await new Promise((r) => setTimeout(r, 800));
      if (!rebudaNova) obreUrl(d.url);
    }).catch(() => {});
    App.addListener('backButton', async () => {
      const d = document.querySelector('dialog[open]'); if (d) { d.close(); return; }
      if (!$('menu').hidden) { obreMenu(false); return; }
      if (V.enPresentacio()) { V.surtPresentacio(); return; }
      if (E.doc) { if (await tancaDocument()) pintaRecents(); return; }
      App.exitApp();
    });
    App.addListener('pause', () => recordaPagina());
  }
  // PWA: «Obre amb…» (file_handlers) i fitxers compartits (share_target)
  if ('launchQueue' in window) {
    window.launchQueue.setConsumer(async (p) => {
      const h = p.files?.[0]; if (!h) return;
      const f = await h.getFile();
      await obreDades(new Uint8Array(await f.arrayBuffer()), { nom: f.name, handle: h });
    });
  }
  if (new URLSearchParams(location.search).has('compartit')) {
    caches.open('xp-compartits').then(async (c) => {
      const ks = await c.keys();
      const out = [];
      for (const k of ks) { const r = await c.match(k); out.push({ nom: decodeURIComponent(r.headers.get('X-Nom') || 'document.pdf'), tipus: r.headers.get('Content-Type') || '', dades: new Uint8Array(await r.arrayBuffer()) }); await c.delete(k); }
      history.replaceState(null, '', location.pathname);
      obreFitxersSistema(out);
    }).catch(() => {});
  }
  window.addEventListener('beforeunload', (e) => { recordaPagina(); if (algunModificat() && !ESC) { e.preventDefault(); e.returnValue = ''; } });
  // instal·lar la PWA
  if (!ESC && !NATIU) {
    let prompt = null;
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; $('b-instal').hidden = false; });
    $('b-instal').onclick = async () => { if (!prompt) return; prompt.prompt(); await prompt.userChoice; prompt = null; $('b-instal').hidden = true; };
    if (!NATIU && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

// ---------- arrencada ----------
async function arrenca() {
  aplicaIdioma();
  $('versio-inici').textContent = `Xoriguer PDF ${VERSIO} · ${nomPlataforma()}`;
  lliga();
  V.posaTema(llegeix('tema', 'normal'));
  await V.iniciaMotor();
  pintaRecents();
  integraSistema();
  window.XActualitza?.inicia({ app: 'pdf', versio: VERSIO });
  setTimeout(() => buscaActualitzacio(false), 4000);
}
arrenca().catch((e) => { console.error(e); avis(String(e.message || e), 10000); });
window.__xp = { E, obreDades, desaDocument, bytesFinals }; // per a les proves

/** «Com el launcher Full»: l'estil i el color que hi té triats. Sense Full, o amb una APK que encara no ho sap mirar, l'opció no surt. */
async function miraFull() {
  let r = { hi: false };
  if (NATIU) try { r = await window.Capacitor.Plugins.LauncherFull.mira(); } catch (e) { if (e?.code !== 'UNIMPLEMENTED') return; }
  window.XTema?.full(r.hi ? r : null);
}
miraFull();
document.addEventListener('visibilitychange', () => { if (!document.hidden) miraFull(); });
